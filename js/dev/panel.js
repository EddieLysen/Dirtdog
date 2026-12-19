'use strict';
// Dirtdogs Dev panel: a point-and-click face for window.__dev (js/dev/dev.js).
// Press ` (backtick) or click the DEV badge to open it. Every button calls one __dev
// command and shows its result at the bottom, so anything done here can be scripted too.
(() => {
  'use strict';
  const D = window.__dev,
    B = window.__devBridge;
  if (!D || !B || document.getElementById('devPanel')) return;
  const g = (n) => B(n);

  const css = `
#devBadge{position:fixed;left:8px;bottom:8px;z-index:9998;font:700 12px/1 monospace;padding:6px 8px;border-radius:6px;background:#1a1418;color:#5ff2ff;border:1px solid #5ff2ff;cursor:pointer;opacity:.85}
#devBadge.touched{color:#ff5a5a;border-color:#ff5a5a}
body.t-modal #devBadge{left:auto;right:8px;right:max(8px,env(safe-area-inset-right))}
body.touch #devPanel{width:min(400px,calc(100vw - 16px))}
body.touch #devPanel nav button{padding:6px 9px;font-size:13px}
#devPanel{position:fixed;top:8px;right:8px;bottom:8px;width:400px;z-index:9999;display:none;flex-direction:column;background:#16121a;color:#e8e0d0;border:1px solid #5ff2ff;border-radius:10px;font:13px/1.35 system-ui,sans-serif;box-shadow:0 8px 30px #000a}
#devPanel.open{display:flex}
#devPanel header{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #333}
#devPanel header b{color:#5ff2ff;font-family:monospace}
#devPanel header span{flex:1;color:#aaa;font-size:12px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#devPanel nav{display:flex;flex-wrap:wrap;gap:4px;padding:6px 10px;border-bottom:1px solid #333}
#devPanel nav button{background:#241e2a;color:#ccc;border:1px solid #3a3440;border-radius:5px;padding:3px 7px;cursor:pointer;font-size:12px}
#devPanel nav button.on{background:#5ff2ff;color:#111;border-color:#5ff2ff}
#devPanel main{flex:1;overflow:auto;padding:8px 10px}
#devPanel h4{margin:10px 0 4px;color:#ffb347;font-size:12px;text-transform:uppercase;letter-spacing:.05em}
#devPanel .row{display:flex;gap:6px;align-items:center;margin:4px 0;flex-wrap:wrap}
#devPanel .row label{min-width:70px;color:#bbb}
#devPanel input,#devPanel select,#devPanel textarea{background:#0e0b10;color:#eee;border:1px solid #444;border-radius:4px;padding:3px 5px;font:12px monospace}
#devPanel input[type=number]{width:80px}
#devPanel textarea{width:100%;height:160px;box-sizing:border-box}
#devPanel button.go{background:#2a6a5a;color:#fff;border:0;border-radius:4px;padding:4px 9px;cursor:pointer;font-size:12px}
#devPanel button.go:hover{background:#3a8a74}
#devPanel button.bad{background:#7a2a2a}
#devPanel .sc{display:block;width:100%;text-align:left;margin:4px 0;background:#241e2a;color:#eee;border:1px solid #3a3440;border-radius:6px;padding:6px 8px;cursor:pointer}
#devPanel .sc b{color:#5ff2ff}
#devPanel .sc small{display:block;color:#aaa}
#devPanel .k{color:#999;font-size:12px}
#devPanel footer{border-top:1px solid #333;padding:6px 10px;max-height:150px;overflow:auto;font:11px/1.35 monospace;white-space:pre-wrap;color:#9fe}
#devPanel footer.err{color:#ff8a8a}`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);

  const badge = document.createElement('div');
  badge.id = 'devBadge';
  badge.textContent = 'DEV';
  badge.title = 'Dev panel (`)';
  document.body.appendChild(badge);
  const P = document.createElement('div');
  P.id = 'devPanel';
  P.innerHTML = `<header><b>DEV</b><span id="devWhere"></span><button class="go" data-x="close">✕</button></header><nav></nav><main></main><footer>Ready. Every button here is a __dev command; try __dev.help() in the console.</footer>`;
  document.body.appendChild(P);
  // Keys typed in the panel must not move the player or trigger hotkeys.
  for (const t of ['keydown', 'keyup', 'keypress'])
    P.addEventListener(t, (e) => {
      if (e.key !== '`' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT')
        e.stopPropagation();
    });
  const nav = P.querySelector('nav'),
    main = P.querySelector('main'),
    foot = P.querySelector('footer');

  const esc = (t) =>
    String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const opts = (list, sel) =>
    list
      .map((x) => {
        const [v, l] = Array.isArray(x) ? x : [x, x];
        return `<option value="${esc(v)}"${v === sel ? ' selected' : ''}>${esc(l)}</option>`;
      })
      .join('');
  const val = (id) => {
    const el = P.querySelector('#' + id);
    return el.type === 'checkbox' ? el.checked : el.type === 'number' ? Number(el.value) : el.value;
  };
  function show(r, err) {
    foot.className = err ? 'err' : '';
    foot.textContent = typeof r === 'string' ? r : JSON.stringify(r, null, 1);
    refresh();
  }
  // Runs one __dev command and shows its result. Returns false if it failed.
  async function run(f) {
    try {
      show(await f());
      return true;
    } catch (e) {
      show(e.message || String(e), true);
      return false;
    }
  }

  // Tabs: each returns its HTML and a map of button actions.
  const TABS = {
    Start() {
      const sc = D.scenarios();
      return [
        `<p class="k">Start a fresh character in a scenario. Signed-in admins play these in a sandbox slot; reload to get back to your real save.</p>
    <div class="row"><label>Seed</label><input id="dSeed" type="number" placeholder="random"><span class="k">same seed, same results</span></div>
    ${Object.entries(sc)
      .map(([k, d]) => `<button class="sc" data-x="sc:${k}"><b>${k}</b><small>${esc(d)}</small></button>`)
      .join('')}`,
        {
          sc: (k) =>
            run(() => {
              const sd = P.querySelector('#dSeed').value;
              return D.load(k, sd === '' ? {} : { seed: Number(sd) });
            }),
        },
      ];
    },
    Story() {
      const STORY = g('STORY'),
        s = g('S');
      const chs = STORY.map((c, i) => [String(i), `${i + 1}. ${c.t}`]);
      const ci = s ? Math.min(s.story.ch, STORY.length - 1) : 0;
      return [
        `<p class="k">${esc(D.where())}. The story only moves forward; every step's reward and unlock is applied.</p>
    <div class="row"><label>Chapter</label><select id="dCh">${opts(chs, String(ci))}</select></div>
    <div class="row"><label>Step</label><select id="dSt">${opts(STORY[ci].steps.map((x, i) => [String(i), `${i + 1}. ${x.t}`]))}</select><button class="go" data-x="story">Go</button></div>
    <div class="row"><button class="go" data-x="end">Finish the story</button></div>
    <h4>Act II path</h4>
    <div class="row"><label>Karma</label><input id="dKarma" type="number" min="-100" max="100" value="${s ? s.karma || 0 : 0}"><button class="go" data-x="karma">Set</button><span class="k">+40 saint, -40 ruthless</span></div>
    <div class="row"><label>Ending</label><select id="dEnd">${opts(Object.keys(g('ENDINGS')))}</select><button class="go" data-x="ending">Set</button></div>
    <h4>Side stories</h4>
    ${Object.entries(g('SIDE'))
      .map(
        ([k, q]) =>
          `<div class="row"><label>${esc(k)}</label><select id="dSide_${k}">${opts([['-1', 'not started'], ...q.steps.map((x, i) => [String(i), `${i + 1}. ${x.t}`]), ['done', 'done']], String(s && s.side[k] ? s.side[k].st : -1))}</select><button class="go" data-x="side:${k}">Set</button></div>`,
      )
      .join('')}`,
        {
          story: () => run(() => D.story(+val('dCh'), +val('dSt'))),
          end: () => run(() => D.story(STORY.length)),
          karma: () => run(() => D.karma(val('dKarma'))),
          ending: () => run(() => D.ending(val('dEnd'))),
          side: (k) =>
            run(() => {
              const v = val('dSide_' + k);
              return D.side(k, v === 'done' ? 'done' : +v);
            }),
        },
        (el) => {
          el.querySelector('#dCh').onchange = (e) => {
            el.querySelector('#dSt').innerHTML = opts(
              STORY[+e.target.value].steps.map((x, i) => [String(i), `${i + 1}. ${x.t}`]),
            );
          };
        },
      ];
    },
    Skills() {
      const SK = g('SKILLS'),
        lvl = g('lvl');
      return [
        `<p class="k">Sets XP to the level. Caps need other skills and a chapter: other skills are raised to fit, or tick "ignore caps".</p>
    ${Object.keys(SK)
      .map(
        (k) =>
          `<div class="row"><label>${esc(SK[k].name)}</label><input id="dSk_${k}" type="number" min="0" max="10" value="${g('S') ? lvl(k) : 0}"><button class="go" data-x="sk:${k}">Set</button></div>`,
      )
      .join('')}
    <div class="row"><label>All skills</label><input id="dSkAll" type="number" min="0" max="10" value="8"><button class="go" data-x="sk:all">Set</button></div>
    <div class="row"><label><input id="dCaps" type="checkbox"> ignore caps</label></div>`,
        {
          sk: (k) =>
            run(() => D.skill(k, val(k === 'all' ? 'dSkAll' : 'dSk_' + k), { ignoreCaps: val('dCaps') })),
        },
      ];
    },
    Stuff() {
      const s = g('S') || { bank: {} },
        num = (id, l, v) =>
          `<div class="row"><label>${l}</label><input id="${id}" type="number" value="${Math.round(v || 0)}"></div>`;
      return [
        `<h4>Money</h4>${num('dDirty', 'Dirty', s.dirty)}${num('dClean', 'Clean', s.clean)}${num('dBank', 'Bank', s.bank.bal)}${num('dChips', 'Chips', s.chips)}${num('dCred', 'Cred', s.cred)}
    <div class="row"><button class="go" data-x="money">Apply money</button></div>
    <div class="row"><label>Rank</label><select id="dRank">${opts(
      g('RANKS').map((r) => r[1]),
      g('S') ? g('RANKS')[g('rankIdx')()][1] : '',
    )}</select><button class="go" data-x="rank">Set</button></div>
    <h4>Items</h4><div class="row"><input id="dItem" list="dItems" placeholder="item id" style="width:170px"><input id="dQty" type="number" value="10"><button class="go" data-x="give">Give</button></div>
    <div class="row"><label>Fill bag</label><select id="dFill">${opts([
      ['all', 'All product'],
      ['weed', 'Weed'],
      ['hard', 'Hard'],
    ])}</select><button class="go" data-x="fill">Fill bag with product</button></div>
    <datalist id="dItems">${opts(Object.keys(g('ITEMS')).map((k) => [k, g('ITEMS')[k].name]))}</datalist>
    <h4>Places and gear</h4><div class="row"><select id="dProp">${opts(['motel', ...Object.keys(g('PROPS'))])}</select><button class="go" data-x="own">Own</button></div>
    <div class="row"><select id="dGear">${opts(Object.keys(s.gear || {}))}</select><input id="dGearLv" type="number" value="2"><button class="go" data-x="gear">Set gear</button></div>
    <div class="row"><select id="dCar">${opts(g('CARS').map((c) => [c.id, c.name]))}</select><button class="go" data-x="car">Get car</button></div>
    <div class="row"><select id="dCrew">${opts(Object.keys(g('CREW_ROLES')))}</select><button class="go" data-x="crew">Hire</button>
      <select id="dPet">${opts(Object.keys(g('PET_TYPES')))}</select><button class="go" data-x="pet">Adopt</button></div>
    <div class="row"><select id="dTrink" style="width:200px">${opts(Object.keys(g('TRINKETS')).map((k) => [k, g('TRINKETS')[k].name]))}</select><button class="go" data-x="trinket">Equip</button></div>
    <div class="row"><label>Drip</label><input id="dDrip" type="number" value="6"><button class="go" data-x="drip">Dress up</button></div>
    <h4>Family</h4><div class="row"><label>Bond</label><input id="dLove" type="number" value="${s.home ? s.home.love : 40}"><label><input id="dMoved" type="checkbox"${s.flags && s.flags.movedIn ? ' checked' : ''}> moved in</label><button class="go" data-x="family">Set</button></div>
    <h4>Law</h4>${num('dHeat', 'Heat', s.heat)}${num('dRecord', 'Record', s.record)}
    <div class="row"><label>Court in</label><input id="dCourt" type="number" value="1"><label>severity</label><input id="dSev" type="number" value="3"><button class="go" data-x="court">Book court</button></div>
    ${num('dDebt', 'Court debt', s.courtDebt)}<div class="row"><button class="go" data-x="law">Apply heat, record, debt</button></div>`,
        {
          money: () =>
            run(() =>
              D.money({
                dirty: val('dDirty'),
                clean: val('dClean'),
                bank: val('dBank'),
                chips: val('dChips'),
                cred: val('dCred'),
              }),
            ),
          rank: () => run(() => D.rank(val('dRank'))),
          give: () => run(() => D.give(val('dItem'), val('dQty'))),
          fill: () => run(() => D.fillBag(val('dFill'))),
          own: () => run(() => D.own(val('dProp'))),
          gear: () => run(() => D.gear(val('dGear'), val('dGearLv'))),
          car: () => run(() => D.car(val('dCar'))),
          crew: () => run(() => D.crew(val('dCrew'))),
          pet: () => run(() => D.pet(val('dPet'))),
          trinket: () => run(() => D.trinket(val('dTrink'))),
          drip: () => run(() => D.drip(val('dDrip'))),
          family: () => run(() => D.family({ love: val('dLove'), movedIn: val('dMoved') })),
          court: () => run(() => D.law({ courtIn: val('dCourt'), sev: val('dSev') })),
          law: () => run(() => D.law({ heat: val('dHeat'), record: val('dRecord'), debt: val('dDebt') })),
        },
      ];
    },
    Time() {
      const s = g('S');
      return [
        `<p class="k">Day ${s ? s.day : '-'}, ${s ? g('seasonName')() : ''}. Sleeping runs real nights (rent, growth, court, texts) and stops at a court date. Jumping only moves the calendar.</p>
    <div class="row"><label>Sleep</label><input id="dSleep" type="number" value="7"><button class="go" data-x="sleep">nights</button></div>
    <div class="row"><label>Jump to day</label><input id="dDay" type="number" value="${s ? s.day + 20 : 1}"><button class="go" data-x="day">Jump</button></div>
    <div class="row"><label>Season</label><select id="dSeason">${opts(g('SEASONS'))}</select><input id="dSeasonDay" type="number" value="1"><button class="go" data-x="season">Jump</button></div>
    <div class="row"><label>Festival</label><select id="dFest">${opts(g('FEST').map((f) => f.n))}</select><button class="go" data-x="fest">Jump</button></div>
    <div class="row"><label>Clock</label><input id="dClock" type="number" value="20" step="0.5"><button class="go" data-x="clock">Set hour</button></div>
    <h4>Plants</h4><div class="row"><select id="dLoc">${opts(Object.keys(s ? s.plants : {}))}</select><select id="dStrain">${opts(Object.keys(g('STRAINS')).filter((k) => !g('STRAINS')[k].hard))}</select><button class="go" data-x="plant">Plant</button><button class="go" data-x="grow">Grow all now</button></div>
    <h4>Randomness</h4><div class="row"><input id="dSeed2" type="number" value="42"><button class="go" data-x="seed">Seed</button><button class="go" data-x="unseed">Back to random</button></div>`,
        {
          sleep: () => run(() => D.sleep(val('dSleep'))),
          day: () => run(() => D.day(val('dDay'))),
          season: () => run(() => D.season(val('dSeason'), val('dSeasonDay'))),
          fest: () => run(() => D.festival(val('dFest'))),
          clock: () => run(() => D.clock(val('dClock'))),
          plant: () => run(() => D.plant(val('dLoc'), val('dStrain'))),
          grow: () => run(() => D.grow()),
          seed: () => run(() => D.seed(val('dSeed2'))),
          unseed: () => run(() => D.seed(null)),
        },
      ];
    },
    Events() {
      const E = D.events(),
        cuts = Object.keys(g('CUTS'));
      // The panel closes after an event fires so you can play it; it stays open on an error.
      const fire = async (f) => {
        if (await run(f)) close();
      };
      return [
        `<p class="k">Fire things that normally wait on luck, a timer or an NPC. Each one sets up what it needs first. The panel closes so you can play it.</p>
    ${Object.entries(E)
      .map(
        ([k, d]) => `<button class="sc" data-x="ev:${k}"><b>${esc(k)}</b><small>${esc(d)}</small></button>`,
      )
      .join('')}
    <h4>Cutscenes</h4><div class="row"><select id="dCut">${opts(cuts)}</select><button class="go" data-x="cut">Play</button><span class="k">replays even if seen</span></div>`,
        {
          ev: (k) => fire(() => D.event(k)),
          cut: () => fire(() => D.cutscene(val('dCut'))),
        },
      ];
    },
    State() {
      return [
        `<p class="k">Read or replace any part of the save. Path like <code>home</code>, <code>story</code> or <code>side.duke</code>; empty for everything.</p>
    <div class="row"><input id="dPath" placeholder="path" style="width:200px"><button class="go" data-x="read">Read</button><button class="go" data-x="write">Write</button><button class="go" data-x="check">Check save</button></div>
    <textarea id="dJson" spellcheck="false"></textarea>`,
        {
          read: () =>
            run(() => {
              const v = at(val('dPath'));
              P.querySelector('#dJson').value = JSON.stringify(v, null, 1);
              return `Read ${val('dPath') || 'everything'}.`;
            }),
          write: () =>
            run(() => {
              const path = val('dPath').trim(),
                v = JSON.parse(val('dJson'));
              if (!path) return D.importState(v, 'edit all');
              const ks = path.split('.'),
                last = ks.pop(),
                o = ks.length ? at(ks.join('.')) : g('S');
              o[last] = v;
              D.mark && D.mark('edit ' + path);
              return { did: 'edit ' + path, problems: D.check() };
            }),
          check: () =>
            run(() => {
              const p = D.check();
              return p.length ? { problems: p } : 'No problems found.';
            }),
        },
      ];
    },
    Snapshots() {
      const cloud = !!(window.Cloud && Cloud.enabled && Cloud.user);
      return [
        `<p class="k">${cloud ? 'Shared with every admin through Firestore.' : 'Kept in this browser.'} A snapshot is a named copy of the whole save.</p>
    <div class="row"><input id="dSnap" placeholder="name, e.g. before-duke" style="width:200px"><button class="go" data-x="snap">Save current</button></div>
    <div id="dSnaps" class="k">Loading…</div>
    <h4>Export / import</h4><div class="row"><button class="go" data-x="exp">Export to box</button><button class="go" data-x="imp">Load from box</button></div><textarea id="dBox" spellcheck="false" placeholder="save JSON"></textarea>`,
        {
          snap: () =>
            run(async () => {
              if (!val('dSnap').trim()) throw new Error('Give the snapshot a name first.');
              const r = await D.snap(val('dSnap'));
              paint();
              return r;
            }),
          load: (id) => run(() => D.restore(id)),
          del: (id) =>
            run(async () => {
              const r = await D.dropSnap(id);
              paint();
              return r;
            }),
          exp: () =>
            run(() => {
              P.querySelector('#dBox').value = D.exportState();
              return 'Exported.';
            }),
          imp: () => run(() => D.importState(val('dBox'), 'import box')),
        },
        (el) => {
          D.snaps().then(
            (l) => {
              const box = el.querySelector('#dSnaps');
              if (!box) return;
              const e = Object.entries(l);
              box.innerHTML = e.length
                ? e
                    .map(
                      ([id, d]) =>
                        `<div class="row"><span style="flex:1">${esc(d)}</span><button class="go" data-x="load:${esc(id)}">Load</button><button class="go bad" data-x="del:${esc(id)}">✕</button></div>`,
                    )
                    .join('')
                : 'No snapshots yet.';
            },
            (e) => {
              const box = el.querySelector('#dSnaps');
              if (box) box.textContent = e.message;
            },
          );
        },
      ];
    },
    Players() {
      const cloud = !!(window.Cloud && Cloud.enabled && Cloud.user);
      return [
        cloud
          ? `<p class="k">Load any player's save, read-only, into your sandbox to reproduce a bug. Their save is never changed.</p>
    <div class="row"><input id="dWho" placeholder="player's Google email or uid" style="width:230px"></div>
    <div class="row"><button class="go" data-x="pl:main">Load their save</button><button class="go" data-x="pl:prev">Load their backup</button></div>`
          : '<p class="k">Sign in with an admin Google account (on the live site or /dev/) to load player saves.</p>',
        { pl: (w) => run(() => D.player(val('dWho'), w)) },
      ];
    },
    // Balance overrides (js/data/tuning.js): edit config/{dev|live} in Firestore. Defaults stay in code;
    // a blank box means the default. Players pick up a saved change the next time they load the game.
    Balance() {
      const C = window.Cloud,
        cloud = !!(C && C.enabled && C.user && C.dev && C.dev.configGet);
      if (!cloud)
        return [
          '<p class="k">Sign in with an admin Google account (on the live site or /dev/) to tune balance values.</p>',
          {},
        ];
      if (!bal.env) bal.env = C.env === 'live' ? 'live' : 'dev';
      const list = g('tuneList')(),
        T = g('TUNE');
      const read = () => {
        const out = {},
          errs = [];
        for (const r of list) {
          const el = P.querySelector(`[data-p="${r.path}"]`);
          const t = el ? el.value.trim() : '';
          if (t === '') continue;
          let v;
          try {
            v = JSON.parse(t);
          } catch (e) {
            v = t;
          }
          const why = g('tuneProblem')(r.path, v);
          if (why) errs.push(`${r.path}: ${why}`);
          else if (JSON.stringify(v) !== JSON.stringify(r.def)) out[r.path] = v;
        }
        if (errs.length) throw new Error(errs.join('\n'));
        return out;
      };
      const fill = (ov) => {
        for (const el of P.querySelectorAll('[data-p]')) {
          const v = ov[el.dataset.p];
          el.value = v === undefined ? '' : JSON.stringify(v);
          el.closest('.row').style.background = v === undefined ? '' : '#2a2410';
          el.style.borderColor = v !== undefined && g('tuneProblem')(el.dataset.p, v) ? '#ff5a5a' : '';
        }
      };
      const load = async () => {
        const box = P.querySelector('#dBalRows');
        if (!box) return;
        bal.doc = await C.dev.configGet(bal.env);
        const ov = bal.doc.overrides || {};
        const known = new Set(list.map((r) => r.path));
        const stale = Object.keys(ov).filter((k) => !known.has(k));
        let grp = '';
        box.innerHTML =
          `<p class="k">config/${bal.env}: rev ${bal.doc.rev || 0}${bal.doc.by ? ' by ' + esc(bal.doc.by) : ''}${bal.doc.note ? ' · ' + esc(bal.doc.note) : ''}</p>` +
          (stale.length
            ? `<p class="k" style="color:#ff8a8a">Not in this build (kept, but ignored): ${esc(stale.join(', '))}</p>`
            : '') +
          list
            .map((r) => {
              const h = r.group !== grp ? `<h4>${esc((grp = r.group))}</h4>` : '';
              const name = r.path
                .split('.')
                .slice(r.group === 'Balance' ? 1 : 2)
                .join('.');
              return `${h}<div class="row"><label style="min-width:110px" title="${esc(r.path)}">${esc(name)}</label><input data-p="${esc(r.path)}" style="width:110px" placeholder="${esc(JSON.stringify(r.def))}"><span class="k">default ${esc(JSON.stringify(r.def))}</span></div>`;
            })
            .join('');
        fill(ov);
        bal.stale = Object.fromEntries(stale.map((k) => [k, ov[k]]));
        C.dev.configLog(bal.env).then(
          (l) => {
            bal.log = l;
            const lb = P.querySelector('#dBalLog');
            if (lb)
              lb.innerHTML = l.length
                ? l
                    .map(
                      (x, i) =>
                        `<div class="row"><span style="flex:1"><b>rev ${x.rev}</b> ${esc(x.by || '')}${x.note ? ': ' + esc(x.note) : ''}<br><span class="k">${esc((x.changed || []).join(', ') || 'no changes listed')}</span></span><button class="go" data-x="balRev:${i}">Load</button></div>`,
                    )
                    .join('')
                : 'No changes yet.';
          },
          (e) => {
            const lb = P.querySelector('#dBalLog');
            if (lb) lb.textContent = e.message;
          },
        );
      };
      const applied = Object.keys(T.applied || {}).length;
      return [
        `<p class="k">Overrides for the game's balance numbers, stored in Firestore. Defaults stay in code; leave a box blank for the default. Paths match the sim's --set (hover a name). Players get a change the next time they load the game.</p>
    <p class="k">This page loaded rev ${T.rev || 0} of config/${esc(C.env)} with ${applied} override${applied === 1 ? '' : 's'}${Object.keys(T.refused || {}).length ? ', refused: ' + esc(Object.keys(T.refused).join(', ')) : ''}.</p>
    <div class="row"><label>Edit</label><select id="dBalEnv">${opts(
      [
        ['dev', 'config/dev (staging)'],
        ['live', 'config/live (players!)'],
      ],
      bal.env,
    )}</select><button class="go" data-x="balEnv">Open</button>${bal.env === 'live' ? '<button class="go" data-x="balCopy">Fill from dev</button>' : ''}</div>
    <div id="dBalRows" class="k">Loading…</div>
    <h4>Save</h4>
    <div class="row"><input id="dBalNote" placeholder="what and why, e.g. kush 35 to 40 per sim sweep" style="width:100%"></div>
    <div class="row"><button class="go${bal.env === 'live' ? ' bad' : ''}" data-x="balSave">Save to config/${bal.env}</button><button class="go" data-x="balClear">Clear all boxes</button></div>
    <h4>History</h4><p class="k">Load an old revision into the boxes, then Save to roll back to it.</p><div id="dBalLog" class="k">Loading…</div>`,
        {
          balEnv: () => {
            bal.env = val('dBalEnv');
            paint();
          },
          balClear: () => (fill({}), show('Cleared. Save to go back to the defaults.')),
          balCopy: () =>
            run(async () => {
              const d = await C.dev.configGet('dev');
              fill(d.overrides || {});
              return `Filled with config/dev rev ${d.rev || 0}. Check it, then Save to push it to live.`;
            }),
          balRev: (i) =>
            run(() => {
              const x = bal.log[+i];
              fill(x.overrides || {});
              P.querySelector('#dBalNote').value = 'Roll back to rev ' + x.rev;
              return `Loaded rev ${x.rev} into the boxes. Save to make it current.`;
            }),
          balSave: () =>
            run(async () => {
              const ov = { ...bal.stale, ...read() },
                old = (bal.doc && bal.doc.overrides) || {};
              const changed = [...new Set([...Object.keys(ov), ...Object.keys(old)])].filter(
                (k) => JSON.stringify(ov[k]) !== JSON.stringify(old[k]),
              );
              if (!changed.length) return 'Nothing changed.';
              const rev = ((bal.doc && bal.doc.rev) || 0) + 1;
              await C.dev.configPut(bal.env, ov, rev, val('dBalNote'), changed);
              P.querySelector('#dBalNote').value = '';
              await load();
              return `Saved config/${bal.env} rev ${rev}: ${changed.join(', ')}. Reload to play with it.`;
            }),
        },
        () =>
          load().catch((e) => {
            const box = P.querySelector('#dBalRows');
            if (box) box.textContent = e.message;
          }),
      ];
    },
  };
  function at(path) {
    let o = g('S');
    if (!path) return o;
    for (const k of path.split('.')) o = o == null ? undefined : o[k];
    return o;
  }

  let tab = 'Start',
    acts = {};
  const bal = { env: '', doc: null, log: [], stale: {} };
  function paint() {
    const [html, a, after] = TABS[tab]();
    acts = a;
    main.innerHTML = html;
    if (after) after(main);
    nav.innerHTML = Object.keys(TABS)
      .map((t) => `<button class="${t === tab ? 'on' : ''}" data-t="${t}">${t}</button>`)
      .join('');
    refresh();
  }
  function refresh() {
    const s = g('S');
    P.querySelector('#devWhere').textContent = s ? `Day ${s.day} · ${D.where()}` : 'No game running';
    badge.classList.toggle('touched', !!(s && s.dev && s.dev.touched));
    badge.textContent = s && s.dev && s.dev.touched ? 'DEV STATE' : 'DEV';
  }
  P.addEventListener('click', (e) => {
    const t = e.target.closest('[data-t]');
    if (t) {
      tab = t.dataset.t;
      paint();
      return;
    }
    const b = e.target.closest('[data-x]');
    if (!b) return;
    const x = b.dataset.x;
    if (x === 'close') return close();
    const i = x.indexOf(':'),
      k = i < 0 ? x : x.slice(0, i),
      arg = i < 0 ? undefined : x.slice(i + 1);
    if (acts[k]) acts[k](arg);
  });
  function open() {
    P.classList.add('open');
    paint();
  }
  function close() {
    P.classList.remove('open');
  }
  function toggle() {
    P.classList.contains('open') ? close() : open();
  }
  badge.onclick = toggle;
  addEventListener(
    'keydown',
    (e) => {
      if (e.key === '`' && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) {
        e.preventDefault();
        e.stopPropagation();
        toggle();
      }
    },
    true,
  );
  setInterval(refresh, 1500);
  D.panel = {
    open,
    close,
    toggle,
    tab: (t) => {
      tab = t;
      open();
    },
  };
})();
