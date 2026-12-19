'use strict';
// Checks the async rewrite of the bot (transform.js) without a browser: it parses, leaves nothing it cannot
// wait for, makes the moving and clicking functions async, keeps the read-only helpers synchronous, and
// rewrites a small sample the expected way.
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { transform } = require('./transform');

const ROOT = path.resolve(__dirname, '..', '..');
const srcs = [fs.readFileSync(path.join(ROOT, 'tools', 'playbot', 'playbot.js'), 'utf8')];
const planner = path.join(ROOT, 'tools', 'sim', 'planner.js');
if (fs.existsSync(planner)) srcs.push(fs.readFileSync(planner, 'utf8'));
const r = transform(srcs);
assert.deepStrictEqual(r.warnings, [], 'transform warnings');
for (const c of r.code) new Function(c); // parses
for (const n of ['tp', 'tick', 'day', 'morning', 'hooks', 'tend', 'sell', 'talk', 'dialog'])
  assert(r.asyncNames.includes(n), n + ' should be async');
for (const n of ['step', 'needs', 'total', 'nextCrop', 'spot', 'btn', 'scan'])
  assert(!r.asyncNames.includes(n), n + ' should stay synchronous');

const s = transform([
  `(()=>{const A=window.__ap={};const vis=()=>true;
A.go=(x)=>{A.tp(x,1);interact();};
A.all=(l)=>{l.forEach(x=>{A.go(x);});const b=document.querySelector('b');b.click();return vis();};
A.pure=()=>[1,2].find(v=>v>1);})();`,
]);
assert.deepStrictEqual(s.warnings, []);
const c = s.code[0];
assert(c.includes('A.go=async (x)=>{(await A.tp(x,1));(await __uib.use());}'), c);
assert(c.includes('(await __uib.each(l, async x=>{(await A.go(x));}))'), c);
assert(c.includes('(await __uib.click(b))'), c);
assert(c.includes('A.pure=()=>[1,2].find(v=>v>1)'), c);
console.log(`uibot selftest ok: ${r.asyncNames.length} async bot functions (${r.asyncNames.join(' ')})`);
