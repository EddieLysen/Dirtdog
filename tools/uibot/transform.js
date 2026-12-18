'use strict';
// Turns the playtest bot's page code (tools/playbot/playbot.js, tools/sim/planner.js) into an async version
// that can wait for real input, without changing those files.
//
// The bot is written as plain synchronous calls: A.tp(x, y) jumps the player somewhere, interact() uses what
// is in front of them, b.click() presses a button, A.tick(sec) runs the game forward. In a real browser a
// page function cannot stop and wait for a key press or a walk, so this rewrites the source as it loads:
//   - every bot function that (directly or through other bot functions) moves, waits, uses or clicks becomes
//     `async`, and every call to such a function is awaited
//   - interact()       -> await __uib.use()       (a real E key press)
//   - someButton.click() -> await __uib.click(el) (a real mouse click on it)
//   - list.forEach(fn) with an async fn -> await __uib.each(list, fn) (one at a time, in order)
// Functions that only read the game (A.step, A.needs, A.total ...) stay synchronous, so the array callbacks
// that use them keep working. transform() reports anything it cannot make async (an async call inside a
// callback it does not know how to wait for) in `warnings`; selftest.js fails on any.
const acorn = require('acorn');

const SEED = ['tp', 'tick']; // bot functions the UI bot replaces with real walking and real waiting

function walk(node, fn, parent) {
  if (!node || typeof node.type !== 'string') return;
  fn(node, parent);
  for (const k in node) {
    if (k === 'start' || k === 'end' || k === 'type') continue;
    const v = node[k];
    if (Array.isArray(v)) v.forEach((c) => walk(c, fn, node));
    else if (v && typeof v.type === 'string') walk(v, fn, node);
  }
}

const isFn = (n) => n && /^(ArrowFunctionExpression|FunctionExpression|FunctionDeclaration)$/.test(n.type);

// Walk a function's own body, not the bodies of functions nested in it.
function own(fnNode, fn) {
  const visit = (node, parent) => {
    if (!node || typeof node.type !== 'string') return;
    if (node !== fnNode && isFn(node)) {
      fn(node, parent);
      return;
    }
    fn(node, parent);
    for (const k in node) {
      if (k === 'start' || k === 'end' || k === 'type') continue;
      const v = node[k];
      if (Array.isArray(v)) v.forEach((c) => visit(c, node));
      else if (v && typeof v.type === 'string') visit(v, node);
    }
  };
  for (const p of fnNode.params) visit(p, fnNode);
  visit(fnNode.body, fnNode);
}

/**
 * @param {string[]} sources  page scripts, in load order (they share names, like the page does)
 * @returns {{ code: string[], asyncNames: string[], warnings: string[] }}
 */
function transform(sources) {
  const asts = sources.map((src) => acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' }));
  // name -> function nodes; alias -> name (const sell0 = A.sell)
  const named = new Map(),
    alias = new Map(),
    nameOf = new Map(),
    fns = [],
    srcOf = new Map();
  const addName = (name, f) => {
    if (!named.has(name)) named.set(name, []);
    named.get(name).push(f);
    nameOf.set(f, name);
  };
  asts.forEach((ast, si) =>
    walk(ast, (n) => {
      if (isFn(n)) {
        fns.push(n);
        srcOf.set(n, si);
      }
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed && isFn(n.right))
        addName(n.left.property.name, n.right);
      if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') {
        if (isFn(n.init)) addName(n.id.name, n.init);
        else if (n.init && n.init.type === 'MemberExpression' && !n.init.computed) alias.set(n.id.name, n.init.property.name);
      }
      if ((n.type === 'FunctionDeclaration' || n.type === 'FunctionExpression') && n.id) addName(n.id.name, n);
    }),
  );

  const asyncNames = new Set(SEED);
  const asyncFns = new Set();
  const calleeName = (c) => {
    if (c.type === 'Identifier') return alias.get(c.name) || c.name;
    if (c.type === 'MemberExpression' && !c.computed && c.object.type === 'Identifier' && c.object.name === 'A')
      return c.property.name;
    return null;
  };
  // what kind of waiting a call needs: 'use', 'click', 'each', 'call', or null
  const callKind = (call) => {
    const c = call.callee;
    if (c.type === 'Identifier' && c.name === 'interact' && !call.arguments.length) return 'use';
    if (c.type === 'MemberExpression' && !c.computed && c.property.name === 'click' && !call.arguments.length)
      return 'click';
    if (
      c.type === 'MemberExpression' &&
      !c.computed &&
      c.property.name === 'forEach' &&
      isFn(call.arguments[0]) &&
      asyncFns.has(call.arguments[0])
    )
      return 'each';
    const nm = calleeName(c);
    if (nm && asyncNames.has(nm) && named.has(nm)) return 'call';
    if (nm && SEED.includes(nm)) return 'call';
    return null;
  };
  const needsAsync = (f) => {
    let yes = false;
    own(f, (n) => {
      if (n.type === 'CallExpression' && callKind(n)) yes = true;
    });
    return yes;
  };
  for (let changed = true; changed; ) {
    changed = false;
    for (const f of fns) {
      if (asyncFns.has(f) || !needsAsync(f)) continue;
      asyncFns.add(f);
      changed = true;
      const nm = nameOf.get(f);
      if (nm) asyncNames.add(nm);
    }
  }

  const warnings = [];
  const code = sources.map((src, si) => {
    const edits = []; // [pos, endPos, text, order]
    const ins = (pos, text, order) => edits.push([pos, pos, text, order]);
    const rep = (a, b, text) => edits.push([a, b, text, 0]);
    walk(asts[si], (n) => {
      if (isFn(n) && asyncFns.has(n)) {
        if (n.async) return;
        ins(n.start, 'async ', 1);
      }
    });
    // every call that needs waiting, in the function that contains it
    for (const f of fns) {
      if (srcOf.get(f) !== si) continue;
      own(f, (n) => {
        if (n.type !== 'CallExpression') return;
        const k = callKind(n);
        if (!k) return;
        if (!asyncFns.has(f)) {
          warnings.push(`async call in a callback that cannot wait: ${sources[si].slice(n.start, Math.min(n.end, n.start + 60))}`);
          return;
        }
        if (k === 'use') return rep(n.start, n.end, '(await __uib.use())');
        if (k === 'click') {
          ins(n.start, '(await __uib.click(', 1);
          rep(n.callee.object.end, n.end, '))');
          return;
        }
        if (k === 'each') {
          ins(n.start, '(await __uib.each(', 1);
          rep(n.callee.object.end, n.arguments[0].start, ', ');
          ins(n.end, ')', -1);
          return;
        }
        ins(n.start, '(await ', 1);
        ins(n.end, ')', -1);
      });
    }
    // apply from the end; at one position, closers (order -1) go before replacements and openers
    edits.sort((a, b) => b[0] - a[0] || b[1] - a[1] || a[3] - b[3]);
    let out = sources[si];
    for (const [a, b, text] of edits) out = out.slice(0, a) + text + out.slice(b);
    return out;
  });
  return { code, asyncNames: [...asyncNames].sort(), warnings };
}

module.exports = { transform };
