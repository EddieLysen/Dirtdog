'use strict';
// ---------- NAVIGATION: where to go next, and rewards waiting ----------
// A bar at the top names the next objective and how far it is. A marker floats over the target when it's on
// screen, and sits on the screen edge pointing the way when it isn't. A pill above the hotbar says when there's
// something to collect.
let NAV = { t: 0, tgt: null, sig: '' };
const NAV_WORDS = [
  [
    /quest board|board by the park/i,
    () => ({ x: BOARD.x * T + 11, y: BOARD.y * T + 12, place: 'Quest board' }),
  ],
  [
    /your alley|alley stash|your pots|your shelter|your dumpster/i,
    () => ({ x: HOME.shelter.x * T + 18, y: HOME.shelter.y * T + 22, place: 'Your alley' }),
  ],
  [/\bteal\b|teal's/i, () => navBuilding('tavern')],
  [/courthouse|court date/i, () => navBuilding('court')],
  [/arcade/i, () => navBuilding('arcade')],
  [
    /tunnels|manhole/i,
    () => (S.unlock.rail ? { x: runSpot()[0], y: runSpot()[1], place: 'Rail Yards manhole' } : null),
  ],
];
// A building by its kind or by a word of its sign.
function navBuilding(kindOrName) {
  const b = buildings.find(
    (b) =>
      b.door &&
      (b.kind === kindOrName ||
        (b.name &&
          b.name
            .toLowerCase()
            .replace(/[^a-z' ]/g, '')
            .includes(kindOrName.toLowerCase()))),
  );
  return b ? { x: b.door.x * T + 8, y: (b.door.y + 1) * T + 6, place: navTitle(b.name) } : null;
}
const navTitle = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (m) => m.toUpperCase());
const navName = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9' ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
function navFromText(txt) {
  if (!txt) return null;
  for (const [rx, f] of NAV_WORDS) if (rx.test(txt)) return f();
  const t = navName(txt);
  // gates
  for (const id in GATE_INFO)
    if (t.includes(navName(GATE_INFO[id].name))) {
      const gt = GATES.find((g) => g.id === id);
      if (gt) return { x: (gt.x + gt.w / 2) * T, y: (gt.y + gt.h / 2) * T, place: GATE_INFO[id].name };
    }
  const bpos = (b) => ({ x: b.door.x * T + 8, y: (b.door.y + 1) * T + 6, place: navTitle(b.name) });
  // a building named in full, or by its first two words
  for (const b of buildings) {
    if (!b.door || !b.name) continue;
    const n = navName(b.name),
      two = n.split(' ').slice(0, 2).join(' ');
    if (t.includes(n) || (two.length > 6 && t.includes(two))) return bpos(b);
  }
  for (const d of DISTRICTS)
    if (d.id !== 'down' && t.includes(navName(d.name.replace(/^The /, '')))) {
      const [x, y] = findWalk(Math.floor(d.x + d.w / 2), Math.floor(d.y + d.h / 2));
      return { x, y, place: d.name };
    }
  for (const b of buildings) {
    if (!b.door || !b.name) continue;
    const first = navName(b.name).split(' ')[0];
    if (first.length > 4 && new RegExp('\\b' + first + '\\b').test(t)) return bpos(b);
  }
  return null;
}
function navFromTalk(id) {
  const c = CONTACTS[id];
  if (c && c.x != null) return { x: c.x * T + 8, y: c.y * T + 8, place: c.name };
  if (id === 'jenn' || id === 'nathan') return navBuilding('home');
  return null;
}
// The objective to point at: a first-day step, a pinned place, the story, then the side story.
function navTarget() {
  // a first-day step comes before everything else
  const f = lsnFirstNav();
  if (f) return f;
  // A stash picked with "Show the way" wins until you get there
  if (NAV.pin) return { ...NAV.pin, kind: NAV.pin.kind || 'Stash', pin: true };
  const cands = [];
  const s = typeof curStep === 'function' ? curStep() : null;
  if (s) cands.push({ kind: 'Story', s });
  const sd = typeof sideCurrent === 'function' ? sideCurrent() : null;
  if (sd) cands.push({ kind: sd.q.t, s: sd.s });
  for (const c of cands) {
    const p = (c.s.talk && navFromTalk(c.s.talk)) || navFromText(c.s.d) || navFromText(c.s.t);
    if (p) return { ...p, label: c.s.t, kind: c.kind };
  }
  return s ? { label: s.t, kind: 'Story' } : null;
}
const navRewards = () => {
  if ((NAV.rwT = (NAV.rwT || 0) - 1) > 0) return NAV.rw;
  NAV.rwT = 60;
  NAV.rw = cratesOpenable();
  return NAV.rw;
};
function navEls() {
  if ($('navBar')) return;
  document.body.insertAdjacentHTML(
    'beforeend',
    '<div id="navBar" class="pnl"><span class="nv-i">▶</span><div><small id="navK"></small><b id="navL"></b></div><span id="navD" class="nv-d"></span></div><div id="navMark"><div class="nv-a"></div><span id="navMN"></span></div><button id="navRw" type="button"><span class="nv-b nv-key">J</span><b id="navRn"></b><small>Press J or click here</small></button>',
  );
  $('navRw').onclick = () => journal('rewards');
}
// Every frame: place the bar, marker and rewards pill.
function navFrame() {
  if (!S || $('title').style.display !== 'none') return;
  navEls();
  const bar = $('navBar'),
    mk = $('navMark'),
    rw = $('navRw');
  const hide = modalOpen || UI.all || UI.nonav || CS || (typeof RUN !== 'undefined' && RUN) || fishing;
  // on the quiet first day, rewards and the goal bar wait (js/systems/lessons.js)
  const tq = lsnQuiet(),
    navOff = hide;
  NAV.t -= 1;
  if (NAV.t <= 0) {
    NAV.t = 20;
    NAV.tgt = navTarget();
  }
  const g = NAV.tgt;
  bar.style.display = navOff || !g ? 'none' : 'flex';
  goalFrame(hide || tq);
  const n = tq ? 0 : navRewards();
  rw.style.display = hide || !n || TOUCH ? 'none' : 'flex';
  if (TOUCH && $('tMenu')) $('tMenu').classList.toggle('rw', !!n);
  setText($('navRn'), `${n} crate${n > 1 ? 's' : ''} to open`);
  if (navOff || !g) {
    mk.style.display = 'none';
    return;
  }
  // inside somewhere: point at the way out, unless this is the place
  let tx = g.x,
    ty = g.y,
    place = g.place,
    here = false;
  if (S.scene !== 'town' && tx != null) {
    const d = INTERIORS[S.scene];
    const atTarget = d && d.town && Math.hypot(d.town.x * T + 8 - tx, d.town.y * T + 10 - ty) < 3 * T;
    if (atTarget) here = true;
    else {
      tx = d.exit * T + 8;
      ty = d.h * T;
      place = 'Head outside';
    }
  }
  const dist = tx == null ? null : Math.round(Math.hypot(tx - S.px, ty - S.py) / T);
  if (NAV.pin && g.pin && (here || dist < 2)) {
    const errand = NAV.pin.errand;
    NAV.pin = null;
    NAV.t = 0;
    if (errand) lessonArrive();
    else toast(`You're at your ${g.place.toLowerCase()}.`);
  }
  const sig = g.kind + g.label + place + dist;
  if (sig !== NAV.sig) {
    NAV.sig = sig;
    $('navK').textContent = `${g.kind} · next`;
    $('navL').textContent = g.label + (place && !here ? ` · ${place}` : '');
    $('navD').textContent = here ? 'here' : dist == null ? '' : `${Math.max(1, dist * 2)} m`;
    $('navD').style.display = dist == null && !here ? 'none' : '';
  }
  // (a first-day marker stays on its target however close you are)
  if (tx == null || here || (dist < 2 && !g.first)) {
    mk.style.display = 'none';
    return;
  }
  const [sx, sy] = worldToScreen(tx, ty - 28);
  const pad = 46,
    on = sx > pad && sx < innerWidth - pad && sy > 90 && sy < innerHeight - 120;
  mk.style.display = 'block';
  if (on) {
    mk.className = 'on';
    mk.style.left = sx + 'px';
    mk.style.top = sy + 'px';
    mk.style.setProperty('--r', '90deg');
    setText($('navMN'), '');
  } else {
    const [px, py] = worldToScreen(S.px, S.py);
    const a = Math.atan2(sy - py, sx - px);
    const cx = innerWidth / 2,
      cy = innerHeight / 2,
      hw = cx - pad,
      hh = cy - 110;
    const k = Math.min(Math.abs(hw / (Math.cos(a) || 1e-6)), Math.abs(hh / (Math.sin(a) || 1e-6)));
    mk.className = 'edge';
    mk.style.left = cx + Math.cos(a) * k + 'px';
    mk.style.top = cy + 10 + Math.sin(a) * k + 'px';
    mk.style.setProperty('--r', (a * 180) / Math.PI + 'deg');
    setText($('navMN'), place || '');
    $('navMN').style.transform =
      `translateX(${Math.cos(a) > 0.3 ? '-90%' : Math.cos(a) < -0.3 ? '-10%' : '-50%'})`;
  }
  // Keep the marker off the New item card (it sits above it and would hide the card's ×)
  const nc = $('newcard');
  if (nc && nc.getClientRects().length && getComputedStyle(nc).visibility !== 'hidden') {
    const r = nc.getBoundingClientRect(),
      mx = parseFloat(mk.style.left),
      my = parseFloat(mk.style.top);
    if (mx > r.left - 34 && mx < r.right + 34 && my > r.top - 34 && my < r.bottom + 34)
      mk.style.left = r.right + 40 + 'px';
  }
}
