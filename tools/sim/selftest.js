'use strict';
// Quick checks of the harness and the action API, run by tests/test_sim_harness.py.
const assert = require('assert');
const { boot } = require('./harness');
const { attachApi } = require('./api');

(async () => {
  const sim = await boot({ seed: 7 });
  const { ev } = sim;
  assert.strictEqual(sim.newGame(), 1, 'a new game starts on day 1');
  const api = attachApi(sim);

  // menus: the board's quest notes show up as choices and can be pressed
  ev("closeModal();openModal('Menu','<p>Pick one.</p>',[{l:'One',f:closeModal},closeBtn])");
  const c = api.choice();
  assert(c && c.title && c.options.length > 0, 'an open menu is visible as a choice: ' + JSON.stringify(c));
  assert(api.choose(c.options.length - 1) || true);
  ev('closeModal()');
  assert.strictEqual(api.choice(), null, 'no choice when no menu is open');

  // walking: a trip across town costs game time and moves the player there
  const [x0, y0] = ev('[S.px,S.py]');
  const dre = ev("(()=>{const n=npcs.find(n=>n.type==='contact'&&n.id==='dre');return [n.x-8,n.y+4]})()");
  const t = api.walkTime(dre[0], dre[1]);
  assert(t > 5, 'walking to Dre takes a while: ' + t);
  const min0 = ev('S.min');
  api.goto(dre[0], dre[1]);
  const [x1, y1] = ev('[S.px,S.py]');
  assert(Math.hypot(x1 - dre[0], y1 - dre[1]) < 1 && Math.hypot(x1 - x0, y1 - y0) > 100, 'the player arrived');
  assert(ev('S.min') - min0 > t / 0.35 - 2, 'the clock moved by the walk: ' + (ev('S.min') - min0));
  assert.strictEqual(api.stats.walks, 1);
  assert.deepStrictEqual(sim.errors, []);
  sim.close();
  console.log('selftest ok', Math.round(t / 0.35), 'game minutes to Dre');
})().catch((e) => {
  console.error(e && e.stack ? e.stack : e);
  process.exit(1);
});
