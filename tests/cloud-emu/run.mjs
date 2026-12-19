// Drives js/core/cloud.js against the Firebase emulators (see README.md).
// cloud.js loads the SDK from gstatic in the browser; here it is patched to use the npm
// package, an in-memory cache, and a fresh Firebase app per simulated device.
import { readFileSync, writeFileSync, rmSync } from 'fs';
import { fileURLToPath } from 'url';
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
let src = readFileSync(here('../../js/core/cloud.js'), 'utf8');
const patch = (a, b) => {
  if (!src.includes(a)) throw new Error('cloud.js changed; update run.mjs: ' + a);
  src = src.replace(a, b);
};
for (const [f, m] of [['app', 'app'], ['auth', 'auth'], ['firestore', 'firestore']])
  patch(`import(SDK + 'firebase-${f}.js')`, `import('firebase/${m}')`);
patch('F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() })', 'F.memoryLocalCache()');
patch("projectId: 'gutter-glory-9fab9'", "projectId: 'demo-g2g'");
patch('window.Cloud =\n  window.Cloud ||', 'window.Cloud =');
patch('app.initializeApp(cfg)', 'app.initializeApp(cfg, String(Math.random()))');
writeFileSync(here('cloud.gen.mjs'), src + '\nexport default window.Cloud;\n');
process.on('exit', () => rmSync(here('cloud.gen.mjs'), { force: true }));

globalThis.window = globalThis;
globalThis.addEventListener = () => {};
let n = 0;
const P = 'http://127.0.0.1:8080/v1/projects/demo-g2g/databases/(default)/documents/';
const own = { Authorization: 'Bearer owner', 'Content-Type': 'application/json' };
async function mk(path, sub = 'u1') {
  globalThis.location = { pathname: path, protocol: 'http:', hostname: 'localhost' };
  window.__fbEmu = { auth: 'http://127.0.0.1:9099', fs: 8080, google: { sub, email: sub + '@x.com', email_verified: true } };
  const C = (await import('./cloud.gen.mjs?' + ++n)).default;
  if (!C.enabled) throw new Error('not enabled');
  C.log = [];
  C.onTakeover = () => C.log.push('takeover');
  C.onConflict = () => C.log.push('conflict');
  C.onError = (w) => C.log.push('error:' + w);
  await C.init(); await C.signIn(); await C.load();
  return C;
}
const raw = async (p) => (await fetch(P + p, { headers: own })).json();
const setRev = (p, rev) => fetch(P + p + '?updateMask.fieldPaths=rev', { method: 'PATCH', headers: own, body: JSON.stringify({ fields: { rev: { integerValue: String(rev) } } }) });
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await fetch('http://127.0.0.1:8080/emulator/v1/projects/demo-g2g/databases/(default)/documents', { method: 'DELETE' });
await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-g2g/accounts', { method: 'DELETE' });
const A = await mk('/Dirtdog/dev/');
ok(A.env === 'dev', 'env dev');
for (let i = 1; i <= 3; i++) ok(await A.save(JSON.stringify({ day: i }), i), 'save ' + i);
let uid = A.user.uid;
let d = await raw(`dev_players/${uid}/saves/main`);
ok(d.fields.rev.integerValue === '3', 'dev save at dev_players rev 3');
ok((await raw(`players/${uid}/saves/main`)).error, 'nothing written to live players/');

// conflict: another device's save reached the server (rev jumps to 10)
await setRev(`dev_players/${uid}/saves/main`, 10);
ok((await A.save('{"day":4}', 4)) === false, 'refused save returns false');
ok(A.log.includes('conflict') && A.locked, 'conflict locks: ' + A.log);
d = await raw(`dev_players/${uid}/saves/prev`);
ok(d.fields && d.fields.data.stringValue === '{"day":4}', 'losing save kept as backup');

// drift: rev on this device ran ahead of the server
const B = await mk('/Dirtdog/dev/');
await wait(300);
ok(A.log.includes('conflict'), 'A stays locked');
await setRev(`dev_players/${uid}/saves/main`, 5); // server now behind B's rev 10
ok((await B.save('{"day":7}', 7)) === true, 'drifted save retried and succeeded');
d = await raw(`dev_players/${uid}/saves/main`);
ok(d.fields.rev.integerValue === '6' && d.fields.data.stringValue === '{"day":7}', 'server has rev 6 with the newest save');
ok(!B.locked && B.log.length === 0, 'no false conflict: ' + B.log);

// a save the rules refuse (too big): reported, not a conflict, next save works
ok((await B.save('x'.repeat(900001), 8)) === false, 'oversize refused');
ok(B.log.join() === 'error:refused' && !B.locked, 'reported as error, not locked: ' + B.log);
ok((await B.save('{"day":9}', 9)) === true, 'next save works');
ok((await raw(`dev_players/${uid}/saves/main`)).fields.rev.integerValue === '7', 'rev 7');

// several queued refusals at once: one check, no false conflict
await setRev(`dev_players/${uid}/saves/main`, 2)
const rs = await Promise.all([B.save('{"day":10}', 10), B.save('{"day":11}', 11), B.save('{"day":12}', 12)]);
d = await raw(`dev_players/${uid}/saves/main`);
ok(!B.locked && d.fields.data.stringValue === '{"day":12}', 'burst after drift ends on newest save: ' + rs + ' ' + B.log);

// live copy writes to players/
const L = await mk('/Dirtdog/', 'u2');
ok(L.env === 'live', 'env live');
ok(await L.save('{"day":1}', 1), 'live save');
ok((await raw(`players/${L.user.uid}/saves/main`)).fields, 'live save in players/');
ok((await raw(`dev_players/${L.user.uid}/saves/main`)).error, 'live save not in dev_players/');
// a player can't read another player's save
for (const p of [`dev_players/${uid}/saves/main`, `players/${L.user.uid}/saves/main`]) ok((await fetch(P + p)).status === 403, 'signed-out read refused: ' + p);

// balance overrides: anyone reads config/{env}, only admins write, rev goes up by one, log is write-once
const put = (p, fields) => fetch(P + p, { method: 'PATCH', headers: own, body: JSON.stringify({ fields }) });
await put('admins/adm@x.com', { ok: { booleanValue: true } });
const M = await mk('/Dirtdog/dev/', 'adm');
ok((await M.isAdmin()) === true, 'admin recognised');
ok((await M.dev.configGet('dev')).rev === 0, 'no config yet: rev 0');
await M.dev.configPut('dev', { 'BAL.casinoFee': 0.1 }, 1, 'first', ['BAL.casinoFee']);
let cg = await M.dev.configGet('dev');
ok(cg.rev === 1 && cg.overrides['BAL.casinoFee'] === 0.1 && cg.by === 'adm@x.com', 'admin wrote config/dev rev 1');
let bad = await M.dev.configPut('dev', {}, 1, 'stale').then(() => 'ok', (e) => e.code);
ok(bad === 'permission-denied', 'stale rev refused: ' + bad);
await M.dev.configPut('dev', { 'BAL.casinoFee': 0.11, 'STRAINS.kush.base': 40 }, 2, 'second');
ok((await M.dev.configLog('dev')).map((x) => x.rev).join() === '2,1', 'log has both revs');
const N = await mk('/Dirtdog/dev/', 'plain');
ok(N.config && N.config.rev === 2 && N.config.overrides['STRAINS.kush.base'] === 40, 'player read config at init');
bad = await N.dev.configPut('dev', {}, 3, 'x').then(() => 'ok', (e) => e.code);
ok(bad === 'permission-denied', 'non-admin write refused: ' + bad);
bad = await N.dev.configLog('dev').then(() => 'ok', (e) => e.code);
ok(bad === 'permission-denied', 'non-admin log read refused: ' + bad);
ok((await fetch(P + 'config/dev')).status === 200, 'signed-out read of config/dev allowed');
ok((await fetch(P + 'config/other')).status === 403, 'other config docs refused');
process.exit(process.exitCode || 0);
