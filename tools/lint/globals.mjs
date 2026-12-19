// Every game script is a classic <script>, so all of their top-level names share one global scope.
// This reads index.html for the script list and each file for the names it declares at the top
// level. eslint.config.mjs uses the list so `no-undef` knows which names exist; run on its own
// (`node tools/lint/globals.mjs`) it fails when two files declare the same name.
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as espree from 'espree';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// The scripts index.html links, in load order, then the admin tools js/test-hook.js loads on demand.
export function scriptFiles() {
  const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
  const linked = [...html.matchAll(/<script src="(js\/[^"?]+)"/g)].map((m) => m[1]);
  const dev = readdirSync(join(ROOT, 'js', 'dev'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => 'js/dev/' + f);
  return [...linked, ...dev.filter((f) => !linked.includes(f))];
}

function patternNames(p, out) {
  if (!p) return;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern')
    for (const q of p.properties) patternNames(q.type === 'RestElement' ? q.argument : q.value, out);
  else if (p.type === 'ArrayPattern') for (const q of p.elements) patternNames(q, out);
  else if (p.type === 'AssignmentPattern') patternNames(p.left, out);
  else if (p.type === 'RestElement') patternNames(p.argument, out);
}

// Top-level names one file declares: [{ name, kind: 'function' | 'const' | 'let' | 'var' | 'class', line }]
export function topLevel(file) {
  const src = readFileSync(join(ROOT, file), 'utf8');
  const ast = espree.parse(src, { ecmaVersion: 'latest', sourceType: 'script', loc: true });
  const out = [];
  for (const n of ast.body) {
    if (n.type === 'FunctionDeclaration') out.push({ name: n.id.name, kind: 'function', line: n.loc.start.line });
    else if (n.type === 'ClassDeclaration') out.push({ name: n.id.name, kind: 'class', line: n.loc.start.line });
    else if (n.type === 'VariableDeclaration')
      for (const d of n.declarations) {
        const names = [];
        patternNames(d.id, names);
        for (const name of names) out.push({ name, kind: n.kind, line: d.loc.start.line });
      }
  }
  return out;
}

// name -> [{ file, kind, line }] across every script
export function allGlobals() {
  const map = new Map();
  for (const file of scriptFiles())
    for (const d of topLevel(file)) {
      if (!map.has(d.name)) map.set(d.name, []);
      map.get(d.name).push({ file, kind: d.kind, line: d.line });
    }
  return map;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dupes = [...allGlobals()].filter(([, where]) => new Set(where.map((w) => w.file)).size > 1);
  for (const [name, where] of dupes)
    console.log(`${name} is declared in more than one file: ${where.map((w) => `${w.file}:${w.line} (${w.kind})`).join(', ')}`);
  console.log(`${allGlobals().size} global names in ${scriptFiles().length} scripts, ${dupes.length} declared twice`);
  process.exit(dupes.length ? 1 : 0);
}
