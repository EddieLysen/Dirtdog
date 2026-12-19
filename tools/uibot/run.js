'use strict';
// Full-UI playtest bot: plays the real game in Chromium, at real speed, through real keys and clicks.
// Same bot brain as tools/sim (tools/playbot/playbot.js + tools/sim/planner.js), loaded into the page by
// transform.js so it can wait for input; walking, using, clicking and the minigames are real input (page.js,
// bridge.js). See README.md.
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { transform } = require('./transform');
const { playAgent, clickText, evIn, agentsAvailable } = require('./bridge');

const ROOT = path.resolve(__dirname, '..', '..');
const BOT = path.join(ROOT, 'tools', 'playbot', 'playbot.js');
const PLANNER = path.join(ROOT, 'tools', 'sim', 'planner.js');
const PAGE = path.join(__dirname, 'page.js');
const T = 16;

const HELP = `Usage: node tools/uibot/run.js [options]
  --days N          game days to play (default 1)
  --seed N          seed the game's dice (__dev.seed), default 1
  --persona P       aggressive | conservative | casual (default aggressive)
  --skill S         minigame skill band: weak | median | strong (default median)
  --load FILE       start from a saved state (tools/sim run.js --save, or a stall snapshot)
  --chapter N       start from the snapshot for chapter N in --snapshots (ch<N>*.json), else the dev
                    panel's scenario for that chapter (1, 3-8, 10, 13)
  --snapshots DIR   where --chapter looks (default tools/uibot/snapshots)
  --scenario NAME   start from a dev panel scenario (__dev.load)
  --until STEP      stop once this story step is reached
  --stuck-days N    stop after N days on one step (default 10)
  --out DIR         where to write (default tools/uibot/out/<persona>-seed<N>-<time>)
  --headed          show the browser window (default headless)
  --video           record a video of the run (out/video/)
  --trace           record a Playwright trace per game day (out/trace-d<N>.zip; large)
  --ui              at each new story step, open each main screen and flag overflow (out/shots/ui-*)
  --no-shots        no screenshot at each new story step
  --no-planner      the bot alone, without the goal layer that reads each step's need
  --save            write out/state.json after every day
  --viewport WxH    window size (default 1280x760)
  --game URL        the page to play (default the index.html in this checkout)`;

function parseArgs(argv) {
  const a = {
    days: 1,
    seed: 1,
    persona: 'aggressive',
    skill: 'median',
    stuckDays: 10,
    shots: true,
    viewport: '1280x760',
  };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i],
      v = () => argv[++i];
    if (k === '--days') a.days = +v();
    else if (k === '--seed') a.seed = +v();
    else if (k === '--persona') a.persona = v();
    else if (k === '--skill') a.skill = v();
    else if (k === '--load') a.load = v();
    else if (k === '--chapter') a.chapter = +v();
    else if (k === '--snapshots') a.snapshots = v();
    else if (k === '--scenario') a.scenario = v();
    else if (k === '--until') a.until = v();
    else if (k === '--stuck-days') a.stuckDays = +v();
    else if (k === '--out') a.out = v();
    else if (k === '--headed') a.headed = true;
    else if (k === '--video') a.video = true;
    else if (k === '--trace') a.trace = true;
    else if (k === '--ui') a.ui = true;
    else if (k === '--no-shots') a.shots = false;
    else if (k === '--no-planner') a.noPlanner = true;
    else if (k === '--save') a.save = true;
    else if (k === '--viewport') a.viewport = v();
    else if (k === '--game') a.game = v();
    else if (k === '-h' || k === '--help') {
      console.log(HELP);
      process.exit(0);
    } else throw new Error('unknown option ' + k + '\n' + HELP);
  }
  return a;
}

// The dev panel's scenario for each chapter start (js/dev/dev.js), used by --chapter when there is no snapshot
const CHAPTER_SCENARIO = {
  1: 'fresh',
  3: 'flats',
  4: 'harbor',
  5: 'pinewood',
  6: 'hillcrest',
  7: 'kingpin',
  8: 'act2',
  10: 'boardwalk',
  13: 'finale',
};

/** Where chapter N starts: a snapshot file (ch4.json, ch04.json, ch4-anything.json ...) or a dev scenario. */
function chapterStart(dir, n) {
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')) : [];
  const f = files.find((f) => new RegExp(`^ch0*${n}(\\D|$)`).test(f));
  if (f) return { load: path.join(dir, f) };
  if (CHAPTER_SCENARIO[n]) return { scenario: CHAPTER_SCENARIO[n] };
  throw new Error(
    `no snapshot for chapter ${n} in ${dir} (have: ${files.join(', ') || 'none'}) and no dev scenario for it`,
  );
}

const SCREENS = [
  ['hud', null],
  ['backpack', 'i'],
  ['journal', 'j'],
  ['wardrobe', 'c'],
  ['map', 'm'],
  ['phone', 'p'],
];
const slug = (s) =>
  String(s || 'none')
    .replace(/[^a-z0-9]+/gi, '-')
    .slice(0, 40);

// Skip the intro cutscene, as the tests do (tests/fonts.py)
const SKIP_INTRO =
  "setInterval(()=>{try{const g=window.__g;if(g&&g.CS&&g.CS.id==='intro')g.csEnd();}catch(e){}},40);";

async function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.chapter != null)
    Object.assign(a, chapterStart(a.snapshots || path.join(__dirname, 'snapshots'), a.chapter));
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const out = path.resolve(a.out || path.join(__dirname, 'out', `${a.persona}-seed${a.seed}-${stamp}`));
  const shots = path.join(out, 'shots');
  fs.mkdirSync(shots, { recursive: true });
  const [vw, vh] = a.viewport.split('x').map(Number);
  if (!agentsAvailable())
    console.warn(
      'tools/sim/agents is missing (PR 126): minigames will be skipped until it is in this checkout',
    );

  // a covered, minimized or unfocused window must keep running at full speed: Chromium otherwise slows its
  // timers and stops drawing frames, and the game (which runs on frames) stops with it
  const browser = await chromium.launch({
    headless: !a.headed,
    args: [
      '--disable-background-timer-throttling',
      '--disable-backgrounding-occluded-windows',
      '--disable-renderer-backgrounding',
      '--disable-features=CalculateNativeWinOcclusion',
    ],
  });
  const context = await browser.newContext({
    viewport: { width: vw, height: vh },
    recordVideo: a.video ? { dir: path.join(out, 'video'), size: { width: vw, height: vh } } : undefined,
  });
  if (a.trace) await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();
  await page.addInitScript(SKIP_INTRO);
  const errors = [];
  page.on('pageerror', (e) =>
    errors.push(String(e && e.stack ? e.stack.split('\n').slice(0, 3).join(' | ') : e)),
  );
  const ev = (src) => evIn(page, src);

  // ---------- real input for the page (page.js calls window.__uibInput) ----------
  let held = [];
  let newStep = null;
  await page.exposeFunction('__uibInput', async (o) => {
    if (o.op === 'keys') {
      for (const k of held) if (!o.down.includes(k)) await page.keyboard.up(k);
      for (const k of o.down) if (!held.includes(k)) await page.keyboard.down(k);
      held = o.down;
      return true;
    }
    if (o.op === 'press') {
      await page.keyboard.press(o.key);
      return true;
    }
    if (o.op === 'click') {
      try {
        await page.click(o.sel, { timeout: 1500 });
        return true;
      } catch (e) {
        return false;
      }
    }
    if (o.op === 'step') {
      newStep = o.step;
      console.log(`  new step: ${o.step}`);
      if (a.shots) {
        const d = await ev('S.day').catch(() => 0);
        await page.screenshot({ path: path.join(shots, `d${d}-${slug(o.step)}.png`) }).catch(() => {});
      }
      return true;
    }
    return false;
  });

  const game = a.game || pathToFileURL(path.join(ROOT, 'index.html')).href;
  await page.goto(game + (game.includes('?') ? '&' : '?') + 'dev=1');
  await page.waitForTimeout(800);
  await page.click('#btnNew');
  await page.waitForTimeout(500);
  await clickText(page, /know what/i);
  await page.waitForTimeout(300);

  // the bot brain, made async so it can wait for real input, then the input layer
  const srcs = [fs.readFileSync(BOT, 'utf8')];
  if (!a.noPlanner && fs.existsSync(PLANNER)) srcs.push(fs.readFileSync(PLANNER, 'utf8'));
  const tr = transform(srcs);
  if (tr.warnings.length) console.warn('transform warnings:\n  ' + tr.warnings.join('\n  '));
  for (const c of tr.code) await ev(c);
  await ev(fs.readFileSync(PAGE, 'utf8'));
  if (a.scenario) {
    await page.evaluate((n) => window.__dev.load(n), a.scenario);
    await page.waitForTimeout(400);
  }
  if (a.load) {
    await page.evaluate((j) => window.__dev.importState(j), fs.readFileSync(a.load, 'utf8'));
    await page.waitForTimeout(400);
  }
  await ev(`window.__ap.cfg=window.__ap.PERSONAS[${JSON.stringify(a.persona)}]`);
  await ev(`__dev.seed&&__dev.seed(${a.seed | 0})`);

  // ---------- minigames: walk there for real, then an agent plays it with real keys ----------
  let agentN = 0;
  const agent = async (g, extra = {}) => {
    if (!agentsAvailable()) return { error: 'no agents' };
    let r;
    try {
      r = await playAgent(page, g, { skill: a.skill, seed: `${a.seed}:${agentN++}`, ...extra });
    } catch (e) {
      r = { error: String(e.message).split('\n')[0] };
    }
    // every minigame and how it went, with where the player stood, to find a minigame the bot keeps failing
    const at = await ev(
      "'d'+S.day+' '+Math.floor(S.min%1440/60)+'h '+S.scene+' '+Math.round(S.px/16)+','+Math.round(S.py/16)",
    ).catch(() => '');
    fs.appendFileSync(path.join(out, 'minigames.log'), `${at} ${g} ${JSON.stringify(r)}\n`);
    return r;
  };
  const wait = (ms) => page.waitForTimeout(ms);
  const closeMenus = async () => {
    for (let i = 0; i < 8 && (await ev('modalOpen')); i++) {
      await page.keyboard.press('Escape');
      await wait(150);
      if (await ev('modalOpen&&!lockModal')) await ev('closeModal()');
    }
  };
  // hold an item the way a player does: its hotbar number key, if it is on the hotbar
  const holdItem = async (id) => {
    const i = await ev(`S.inv.findIndex(s=>s&&s.id===${JSON.stringify(id)})`);
    if (i < 0) return false;
    const key = await ev(`KB[${i}]`);
    if (key && i < (await ev('KB.length'))) await page.keyboard.press(key);
    else await ev(`S.hot=${i}`);
    return true;
  };

  async function fish(x = 10, y = 41, done = "stt('fished')") {
    await ev(
      "(()=>{closeModal();if(!countItem('rod'))window.__ap.fetch('rod');if(!countItem('rod')){if(!S.gear.rod)pay(25);addItem('rod',1);}if(countItem('bait')<3)addItem('bait',3);})()",
    );
    await closeMenus(); // a menu open on the way (the morning recap) would eat the walk and the number key
    await ev(`window.__ap.tp(${x}*16+8,${y}*16+8)`);
    await closeMenus();
    await holdItem('rod');
    const n0 = await ev(done);
    for (let cast = 0; cast < 8; cast++) {
      await closeMenus();
      let r = await agent('fishing');
      for (let i = 0; i < 3 && r.outcome === 'interrupted'; i++) {
        await closeMenus();
        r = await agent('fishing', { cast: false });
      }
      if (r.error) return false;
      await wait(300);
      if ((await ev(done)) !== n0) return true;
    }
    return false;
  }

  async function lab(key) {
    await ev(
      "(async()=>{closeModal();const n=npcs.find(n=>n.type==='contact'&&n.id==='sly');if(n)await window.__ap.tp(n.x-8,n.y+4);})()",
    );
    await ev('labMenu(true)');
    await wait(250);
    const idx = await ev(`window.__ap.labIndex(${JSON.stringify(key)})`);
    const sel = `#body button[data-a="${idx}"]:enabled`;
    if (!(await page.locator(sel).count())) {
      await ev('closeModal()');
      return false;
    }
    await page
      .click(sel, { timeout: 1500 })
      .catch(() => page.evaluate((s) => document.querySelector(s).click(), sel));
    const r = await agent('hold');
    await wait(300);
    await ev('closeModal()');
    return !r.error;
  }

  async function pickPocket() {
    const where = await ev(
      "(()=>{const n=npcs.find(n=>n.type==='civ'&&!n.done&&MARKS[n.mark||'local'].lv<=lvl('thief'));return n?[npcs.indexOf(n),n.x,n.y]:null})()",
    );
    if (!where) return false;
    await closeMenus();
    await ev(`window.__ap.tp(${where[1] - 8},${where[2] + 2})`);
    // marks keep walking: pick the one in front of you (the menu shortcut, as the sim does)
    const ok = await ev(
      `(()=>{const n=npcs[${where[0]}];if(!n||n.done)return false;pickpocket(n);return lockModal&&!!document.getElementById('lk')})()`,
    );
    if (!ok) return false;
    await agent('lock');
    await wait(300);
    await ev('closeModal()');
    return true;
  }

  async function boutOnly() {
    for (let i = 0; i < 8; i++) {
      if (await ev("typeof PO!=='undefined'&&!!PO")) break;
      (await clickText(page, /Fight \(/)) || (await clickText(page, /Next|Continue/));
      await wait(350);
    }
    if (!(await ev("typeof PO!=='undefined'&&!!PO"))) return false;
    const r = await agent('fight');
    if (r.result === 'timeout') await ev('PO=null');
    await wait(700);
    return r.result || r.error;
  }
  async function bout() {
    const r = await boutOnly();
    for (let i = 0; i < 5; i++) {
      await ev('window.__ap.dialog()');
      await wait(200);
    }
    return r;
  }
  async function pit() {
    const wins0 = await ev("stt('pitWins')");
    if ((await ev('window.__ap.step()')) === 'Junior') {
      await ev('(async()=>{closeModal();pitMenu();await window.__ap.adv(/Fight \\(/);})()');
      await wait(200);
      await boutOnly();
      await wait(600);
      return ev('window.__ap.juniorPick()');
    }
    const fightOffered = () =>
      ev(
        "!!document.querySelector('#foot button')&&/Fight /.test(document.getElementById('foot').textContent)",
      );
    for (let i = 0; i < 3; i++) {
      await ev("(()=>{closeModal();if(typeof CS!=='undefined'&&CS)csEnd();pitMenu();})()");
      await wait(250);
      for (let j = 0; j < 6; j++) {
        if (await fightOffered()) break;
        await ev('window.__ap.dialog()');
        await ev('pitMenu()');
        await wait(200);
      }
      if (!(await clickText(page, /Fight [A-Z]/))) break;
      await wait(400);
      if (!(await bout())) await ev('window.__ap.dialog()');
    }
    return (await ev("stt('pitWins')")) - wins0;
  }
  async function outing(kind) {
    const n0 = await ev("stt('famOutings')");
    if (!(await ev('window.__ap.outingStart()'))) {
      await ev('window.__ap.outDay=S.day');
      return false;
    }
    if (kind === 'catch') {
      if (await ev('window.__ap.catchSpot()')) await agent('lock');
      await wait(400);
    } else {
      for (let i = 0; i < 3; i++) {
        if ((await ev("stt('famOutings')")) > n0) break;
        await fish();
      }
    }
    return (await ev('window.__ap.outingEnd()')) > n0;
  }

  async function uiPass(tag) {
    const found = {};
    for (const [name, key] of SCREENS) {
      await ev('closeModal()');
      if (key) {
        await page.keyboard.press(key);
        await wait(350);
      }
      const bad = await ev('window.__ap.scan()');
      if (bad && bad.length) {
        found[name] = bad;
        await page.screenshot({ path: path.join(shots, `ui-${tag}-${name}.png`) });
      }
      if (key) {
        await page.keyboard.press('Escape');
        await wait(120);
      }
      await ev('closeModal()');
    }
    return found;
  }

  // ---------- the day loop (as tools/sim/play.js) ----------
  const rows = [];
  const ndjson = path.join(out, 'rows.ndjson');
  fs.writeFileSync(ndjson, '');
  const t0 = Date.now();
  let same = 0,
    logN = 0,
    last,
    prevSt = { walkedSec: 0, walks: 0, noPath: 0, stuck: 0, clickMiss: 0 };
  console.log(`playing ${a.days} day(s), ${a.persona}, seed ${a.seed}, ${a.skill} minigames -> ${out}`);
  // a line a minute while a day plays, so a quiet stretch (waiting for buyers, walking) doesn't look stuck
  const beat = setInterval(async () => {
    const h = await ev(
      "(()=>{const m=Math.floor(S.min%1440);return 'd'+S.day+' '+Math.floor(m/60)+':'+String(m%60).padStart(2,'0')+' '+(window.__ap.step()||'')+'  $'+Math.round(S.dirty)+' dirty  '+(modalOpen?'menu: '+(document.getElementById('mt')||{}).textContent:'')})()",
    ).catch(() => null);
    if (h) console.log('  ' + h);
  }, 60000);
  try {
    for (let d = 0; d < a.days; d++) {
      const td = Date.now();
      if (a.trace && d > 0) await context.tracing.startChunk();
      let r = await ev('window.__ap.day()');
      for (let i = 0; i < 6; i++) {
        const why = r.pause;
        if (!why) break;
        let done;
        if (why === 'pit') done = { pitWins: await pit() };
        else if (why === 'fight') done = { fight: await bout() };
        else if (why === 'hold') {
          done = { flew: await agent('hold') };
          await wait(400);
          await ev('window.__ap.dialog()');
        } else done = { outing: [why, await outing(why)] };
        r = await ev('window.__ap.day(1)');
        Object.assign(r, done);
      }
      r.errors = errors.length;
      if (r.step1 === 'Gone fishing' && !(await ev("stt('fished')"))) await fish();
      r.lab = [];
      for (let i = 0; i < 3; i++) {
        const k = await ev('window.__ap.wantLab()');
        if (!k || !(await lab(k))) break;
        r.lab.push(k);
      }
      if (r.step1 === 'Deep water') r.fish = await fish(66, 51, "sIn('fishIn','harbor')");
      // skills past level 4 need every other skill at 1+, so a player who never stole is capped: learn it
      if (await ev("Object.keys(SKILLS).some(k=>capOf(k))&&rawLvl('thief')<1&&S.energy>=10")) {
        r.picks = 0;
        await ev(`(async()=>{closeModal();await window.__ap.tp(20*${T},12*${T});})()`);
        await wait(25 * 1000 * 0.35); // stand on Fifth Street until people walk by
        for (let i = 0; i < 6; i++) {
          if (await ev("rawLvl('thief')>=1")) break;
          if (await pickPocket()) r.picks++;
        }
      }
      if (r.step1 === 'River run') {
        for (let i = 0; i < 3; i++) {
          if ((await ev("sIn('fishIn','river')")) >= 3) break;
          await fish(147, 1, "sIn('fishIn','river')");
        }
      }
      if (a.ui && (r.step1 !== r.step0 || rows.length === 0)) r.ui = await uiPass(`d${r.d}`);
      const st = await ev('window.__uib.stats');
      r.pct = await ev("typeof completion==='function'?+completion().toFixed(1):null"); // the game's own Completion %
      r.realSec = Math.round((Date.now() - td) / 1000);
      // this day's share of the walking and clicking counters
      r.walkSec = Math.round(st.walkedSec - prevSt.walkedSec);
      r.walks = st.walks - prevSt.walks;
      r.noPath = st.noPath - prevSt.noPath;
      r.stuckWalks = st.stuck - prevSt.stuck;
      r.clickMiss = st.clickMiss - prevSt.clickMiss;
      prevSt = st;
      rows.push(r);
      fs.appendFileSync(ndjson, JSON.stringify(r) + '\n');
      // the bot's own log for the day (what it tried and why), as it goes
      const lines = await ev(`window.__ap.log.slice(${logN})`);
      logN += lines.length;
      fs.appendFileSync(path.join(out, 'bot.log'), lines.map((l) => l + '\n').join(''));
      if (a.trace) await context.tracing.stopChunk({ path: path.join(out, `trace-d${r.d}.zip`) });
      if (a.save)
        fs.writeFileSync(path.join(out, 'state.json'), await page.evaluate(() => window.__dev.exportState()));
      console.log(
        `day ${r.d}: ${r.step0} -> ${r.step1}  ${r.pct}%  dirty ${r.dirty} clean ${r.clean} heat ${r.heat} sold ${r.sold}  ${r.realSec}s real, walked ${r.walkSec}s` +
          (r.pause ? ' (left paused: ' + r.pause + ')' : '') +
          (errors.length ? `  ${errors.length} page errors` : ''),
      );
      same = r.step1 === last ? same + 1 : 0;
      last = r.step1;
      if (same >= a.stuckDays) {
        r.stuck = true;
        break;
      }
      if (r.ending || r.step1 == null || (a.until && a.until === r.step1)) break;
    }
  } finally {
    clearInterval(beat);
    const log = await ev('window.__ap.log.slice(-60)').catch(() => []);
    const ms = Date.now() - t0;
    let sum = null;
    try {
      sum = require('../sim/run.js').summary({ rows, errors }, a, ms);
    } catch (e) {}
    if (sum) sum.realSecPerDay = rows.length ? Math.round(ms / 1000 / rows.length) : 0;
    fs.writeFileSync(
      path.join(out, 'run.json'),
      JSON.stringify({ summary: sum, rows, errors, log, newStep }, null, 1),
    );
    if (a.trace) await context.tracing.stop().catch(() => {});
    await context.close();
    await browser.close();
    console.log(`done: ${rows.length} day(s), ${errors.length} page errors, ${out}`);
  }
  return errors.length ? 1 : 0;
}

if (require.main === module)
  main().then(
    (c) => process.exit(c),
    (e) => {
      console.error(e && e.stack ? e.stack : e);
      process.exit(1);
    },
  );

module.exports = { parseArgs, chapterStart };
