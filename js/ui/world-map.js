'use strict';
// ---------- WORLD MAP ----------
// The town drawn small, with each district tinted by whether you've been there, and markers on top.
// The district art is drawn once onto a backing canvas; markers animate over it while the map is open.
// Hover (or tap) a marker for its name. Click a key chip to hide or show that kind of marker.
let WM = null;
const WM_HIDE = {};
// Markers that stand on a map pin (the rest are round or square badges)
const WM_TALL = { goal: 1, quest: 1, family: 1, home: 1, own: 1, sale: 1 };
const WM_KEYS = [
  ['you', 'You'],
  ['goal', 'Current objective'],
  ['quest', 'Story or quest'],
  ['family', 'Family'],
  ['home', 'Your alley'],
  ['own', 'Your property'],
  ['sale', 'For sale'],
  ['shop', 'Shop'],
  ['bus', 'Bus stop'],
  ['ferry', 'Ferry'],
  ['stash', 'Your stash'],
  ['plants', 'Plants ready'],
  ['car', 'Your car'],
  ['buyer', 'Buyer'],
  ['cop', 'Cop'],
];
// Kinds the key can switch off (the rest are always worth seeing)
const WM_TOGGLE = { shop: 1, bus: 1, ferry: 1, stash: 1, plants: 1, buyer: 1, cop: 1, sale: 1 };
const WM_COL = {
  you: '#e8402e',
  goal: '#f2b630',
  quest: '#f2b630',
  family: '#ef7a8a',
  home: '#3f9a48',
  own: '#3f9a48',
  sale: '#a88456',
  shop: '#d07a2e',
  bus: '#3a78d0',
  ferry: '#2f9ab8',
  stash: '#8a58c8',
  plants: '#3f9a3a',
  car: '#d04646',
  buyer: '#46b04a',
  cop: '#4a7cff',
};
const WM_INK = '#140e18';

function wmRound(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}
// A small padlock, drawn so it looks the same everywhere (emoji vary by device)
function wmLock(g, x, y, s) {
  g.lineWidth = s * 0.22;
  g.strokeStyle = '#e8dcc0';
  g.beginPath();
  g.arc(x, y - s * 0.15, s * 0.36, Math.PI, 0);
  g.stroke();
  g.fillStyle = '#e8dcc0';
  wmRound(g, x - s * 0.55, y - s * 0.15, s * 1.1, s * 0.85, s * 0.14);
  g.fill();
  g.fillStyle = WM_INK;
  g.fillRect(x - s * 0.07, y + s * 0.08, s * 0.14, s * 0.32);
}
// The glyph inside a marker
function wmGlyph(g, kind, x, y, r, txt) {
  g.fillStyle = '#fff';
  g.strokeStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const font = (px) => (g.font = `800 ${Math.round(px)}px 'Pixelify Sans', system-ui, sans-serif`);
  if (kind === 'home' || kind === 'own' || kind === 'sale') {
    const s = r * 0.62;
    g.beginPath();
    g.moveTo(x, y - s);
    g.lineTo(x + s, y - s * 0.05);
    g.lineTo(x + s * 0.7, y - s * 0.05);
    g.lineTo(x + s * 0.7, y + s * 0.8);
    g.lineTo(x - s * 0.7, y + s * 0.8);
    g.lineTo(x - s * 0.7, y - s * 0.05);
    g.lineTo(x - s, y - s * 0.05);
    g.closePath();
    g.fill();
    if (kind === 'sale') {
      g.fillStyle = WM_COL.sale;
      font(r * 0.9);
      g.fillText('$', x, y + s * 0.3);
    }
    return;
  }
  if (kind === 'family') {
    const s = r * 0.5;
    g.beginPath();
    g.moveTo(x, y + s * 0.95);
    g.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.7, y - s * 1.3, x, y - s * 0.45);
    g.bezierCurveTo(x + s * 0.7, y - s * 1.3, x + s * 1.6, y - s * 0.2, x, y + s * 0.95);
    g.fill();
    return;
  }
  if (kind === 'shop') {
    const s = r * 0.55;
    g.fillRect(x - s, y - s * 0.55, s * 2, s * 0.5);
    g.fillRect(x - s * 0.8, y, s * 1.6, s * 0.75);
    return;
  }
  const t =
    txt != null
      ? txt
      : { goal: '!', quest: '!', bus: 'B', ferry: 'F', car: 'C', buyer: '$', cop: '' }[kind] || '';
  if (!t) return;
  font(r * (String(t).length > 2 ? 0.95 : 1.25));
  g.fillText(t, x, y + r * 0.08);
}
// One marker: a map pin for the kinds in WM_TALL, a badge for the rest
function wmMarker(g, kind, x, y, r, txt, t = 0) {
  const col = WM_COL[kind] || '#888';
  const tall = !!WM_TALL[kind];
  if (kind === 'goal' || kind === 'quest') {
    // a pulse ring spreading from the spot
    const ph = (t * (kind === 'goal' ? 0.9 : 0.6)) % 1;
    g.strokeStyle = col;
    g.globalAlpha = (1 - ph) * (kind === 'goal' ? 0.9 : 0.55);
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(x, y, r * (0.6 + ph * 2.2), r * (0.6 + ph * 2.2) * (tall ? 0.45 : 1), 0, 0, 7);
    g.stroke();
    g.globalAlpha = 1;
  }
  if (tall) {
    const bob = kind === 'goal' || kind === 'quest' ? Math.sin(t * 5) * r * 0.18 : 0,
      cy = y - r * 1.55 + bob;
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath();
    g.ellipse(x, y, r * 0.55, r * 0.22, 0, 0, 7);
    g.fill();
    for (const [c, k] of [
      [WM_INK, 1.6],
      [col, 0],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.arc(x, cy, r + k, Math.PI * 0.78, Math.PI * 2.22);
      g.lineTo(x, y + bob - 1 + k * 0.8);
      g.closePath();
      g.fill();
    }
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.beginPath();
    g.arc(x - r * 0.3, cy - r * 0.35, r * 0.38, 0, 7);
    g.fill();
    wmGlyph(g, kind, x, cy, r, txt);
    return;
  }
  const sq = kind === 'bus' || kind === 'ferry' || kind === 'car' || kind === 'stash' || kind === 'plants';
  g.fillStyle = WM_INK;
  if (sq) {
    wmRound(g, x - r - 1.5, y - r - 1.5, r * 2 + 3, r * 2 + 3, r * 0.55);
    g.fill();
    g.fillStyle = col;
    wmRound(g, x - r, y - r, r * 2, r * 2, r * 0.45);
    g.fill();
  } else {
    g.beginPath();
    g.arc(x, y, r + 1.5, 0, 7);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  }
  wmGlyph(g, kind, x, y, r, txt);
}
// The player: a pulsing ring around a dot, with a YOU tag
function wmYou(g, x, y, t) {
  const ph = (t * 1.1) % 1;
  g.strokeStyle = WM_COL.you;
  g.lineWidth = 2.5;
  g.globalAlpha = 1 - ph;
  g.beginPath();
  g.arc(x, y, 6 + ph * 14, 0, 7);
  g.stroke();
  g.globalAlpha = 1;
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(x, y, 8, 0, 7);
  g.fill();
  g.fillStyle = WM_COL.you;
  g.beginPath();
  g.arc(x, y, 5.5, 0, 7);
  g.fill();
  wmPlate(g, 'YOU', x, y < 34 ? y + 22 : y - 22, WM_COL.you, '#fff');
}
// A text plate (labels for districts, the objective and you)
function wmPlate(g, txt, x, y, bg, fg, px = 11) {
  g.font = `800 ${px}px 'Pixelify Sans', system-ui, sans-serif`;
  const w = g.measureText(txt).width + px * 0.9,
    h = px + 6;
  g.fillStyle = WM_INK;
  wmRound(g, x - w / 2 - 1.5, y - h / 2 - 1.5, w + 3, h + 3, 5);
  g.fill();
  g.fillStyle = bg;
  wmRound(g, x - w / 2, y - h / 2, w, h, 4);
  g.fill();
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(txt, x, y + 0.5);
  return w;
}

function worldMap() {
  if (S.tut) S.tut.m = true;
  // Short screens (phones held sideways): the key sits in a column beside the map, so both fit
  const side = innerHeight < 500,
    W = Math.round(
      side ? Math.min(1100, innerWidth - 260) : Math.min(1120, Math.min(1180, innerWidth * 0.97) - 56),
    ),
    sc = W / WW,
    H = Math.round(WH * sc);
  const here = S.scene === 'town' ? districtAt(S.px, S.py) : wmInDistrict();
  openModal(
    'Map of Port Paloma',
    `<div class="wm-top${side ? ' side' : ''}"><div class="wm-stage" style="width:${W}px;height:${H}px"><canvas id="wm" width="${W}" height="${H}"></canvas><div id="wmTip" class="wm-tip"></div></div>
   <div class="wm-side"><div id="wmGoal" class="wm-goal"></div><div id="wmKey" class="wm-key"></div></div></div>
   <div class="wm-dists">${DISTRICTS.map((d) => {
     const open = distOpen(d),
       vis = S.visited[d.id],
       me = here && here.id === d.id;
     const st = me
       ? '<span class="wm-st here">You are here</span>'
       : vis
         ? '<span class="wm-st vis">Visited</span>'
         : open
           ? '<span class="wm-st open">Open</span>'
           : '<span class="wm-st lock">Locked</span>';
     return `<div class="wm-d${open ? '' : ' locked'}" style="--dc:${d.col}"><div><b>${d.name}</b> <span class="k">${d.sub}</span> ${st}</div><span class="k">${distBlurb(d, open)}</span></div>`;
   }).join('')}</div>`,
    [{ l: 'Close', f: closeModal }],
  );
  panelOpen = true;
  const c = $('wm'),
    g = c.getContext('2d');
  // backing canvas: town art plus district tints, borders and names, drawn once
  const bg = document.createElement('canvas');
  bg.width = W;
  bg.height = H;
  wmDrawDistricts(bg.getContext('2d'), sc, here);
  // markers grow and shrink a little with the map, so they stay in proportion on phones and big screens
  WM = { c, g, bg, sc, here, k: Math.min(1.2, Math.max(0.75, W / 760)), marks: [], goal: null, hover: null };
  wmCollect();
  wmKey();
  const tip = $('wmTip');
  const pick = (e) => {
    const r = c.getBoundingClientRect(),
      mx = ((e.clientX - r.left) * c.width) / r.width,
      my = ((e.clientY - r.top) * c.height) / r.height;
    let best = null,
      bd = 14 * 14;
    for (const m of WM.marks) {
      if (WM_HIDE[m.kind] || !m.label) continue;
      const hy = m.tall ? m.y - m.r * 1.55 : m.y,
        d2 = (m.x - mx) ** 2 + (hy - my) ** 2;
      if (d2 < bd) ((bd = d2), (best = m));
    }
    let txt = best && best.label;
    if (!best) {
      const d = districtAt(mx / sc, my / sc);
      if (d && mx >= 0 && my >= 0 && mx < c.width && my < c.height)
        txt = `<b>${d.name}</b>${distOpen(d) ? (S.visited[d.id] ? '' : ' · not visited yet') : ' · 🔒 ' + (distBlurb(d, false) || 'Locked')}`;
    } else txt = `<b>${txt}</b>${best.sub ? '<br>' + best.sub : ''}`;
    WM.hover = best;
    if (!txt) return (tip.style.display = 'none');
    tip.innerHTML = txt;
    tip.style.display = 'block';
    const tx = Math.min(Math.max(mx, 70), c.width - 70);
    tip.style.left = (tx * r.width) / c.width + 'px';
    tip.style.top = (my * r.height) / c.height + 'px';
    tip.classList.toggle('below', my < 60);
  };
  c.onpointermove = pick;
  c.onpointerdown = pick;
  c.onpointerleave = () => {
    tip.style.display = 'none';
    WM.hover = null;
  };
  const t0 = performance.now();
  const frame = (now) => {
    if (!WM || WM.c !== c || !c.isConnected || !modalOpen) return;
    wmFrame((now - t0) / 1000);
    requestAnimationFrame(frame);
  };
  wmFrame(0);
  requestAnimationFrame(frame);
}
// Which district an interior's door is in
function wmInDistrict() {
  const d = INTERIORS[S.scene];
  return d && d.town ? districtAt(d.town.x * T, d.town.y * T) : null;
}
function wmDrawDistricts(g, sc, here) {
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, 0, 0, WW, WH, 0, 0, g.canvas.width, g.canvas.height);
  g.drawImage(canopy, 0, 0, WW, WH, 0, 0, g.canvas.width, g.canvas.height);
  const box = (d) => [d.x * T * sc, d.y * T * sc, d.w * T * sc, d.h * T * sc];
  // tints first, so borders and names sit on top of all of them
  for (const d of DISTRICTS) {
    const [x, y, w, h] = box(d),
      open = distOpen(d);
    if (S.visited[d.id]) continue;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.fillStyle = open ? 'rgba(24,18,34,.5)' : 'rgba(12,9,18,.8)';
    g.fillRect(x, y, w, h);
    if (!open) {
      g.strokeStyle = 'rgba(255,255,255,.05)';
      g.lineWidth = 4;
      for (let k = -h; k < w; k += 12) {
        g.beginPath();
        g.moveTo(x + k, y + h);
        g.lineTo(x + k + h, y);
        g.stroke();
      }
    }
    g.restore();
  }
  for (const d of DISTRICTS) {
    const [x, y, w, h] = box(d),
      me = here && here.id === d.id;
    g.strokeStyle = 'rgba(10,8,14,.7)';
    g.lineWidth = 3;
    g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    g.strokeStyle = d.col;
    g.globalAlpha = me ? 1 : S.visited[d.id] ? 0.75 : 0.4;
    g.lineWidth = me ? 3 : 1.5;
    g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
    g.globalAlpha = 1;
  }
  for (const d of DISTRICTS) {
    const [x, y, w, h] = box(d),
      open = distOpen(d),
      vis = S.visited[d.id];
    const px = Math.round(Math.min(14, Math.max(7, w / (d.name.length * 0.82))));
    const ly = y + 6 + px / 2 + (d.id === 'harbor' ? h * 0.08 : 0);
    wmPlate(
      g,
      d.name.toUpperCase(),
      x + w / 2,
      ly,
      vis ? 'rgba(20,14,26,.85)' : 'rgba(20,14,26,.7)',
      vis ? d.col : '#a89cb4',
      px,
    );
    if (!open) {
      const cy = y + h / 2 + 4;
      g.fillStyle = 'rgba(20,14,26,.85)';
      g.beginPath();
      g.arc(x + w / 2, cy, 13, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(232,220,192,.35)';
      g.lineWidth = 1.5;
      g.stroke();
      wmLock(g, x + w / 2, cy + 1, 13);
    } else if (!vis) {
      g.font = "800 12px 'Pixelify Sans', system-ui, sans-serif";
      g.fillStyle = 'rgba(220,210,235,.7)';
      g.textAlign = 'center';
      g.fillText('UNEXPLORED', x + w / 2, y + h / 2);
    }
  }
}
// Every marker on the map, most important last so it draws on top
function wmCollect() {
  const { sc } = WM,
    marks = (WM.marks = []);
  const seen = (px, py) => S.visited[districtAt(px, py).id];
  const add = (kind, px, py, r, label, extra = {}) => {
    const tall = !!WM_TALL[kind];
    marks.push({ kind, x: px * sc, y: py * sc, r: r * WM.k, label, tall, ...extra });
  };
  for (const b of BUS) if (seen(b.x * T, b.y * T)) add('bus', b.x * T + 8, b.y * T, 6, 'Bus stop');
  if (typeof FERRY !== 'undefined')
    for (const f of FERRY) if (seen(f.x * T, f.y * T)) add('ferry', f.x * T + 8, f.y * T, 6, 'Ferry');
  for (const b of buildings)
    if (b.door && seen(b.door.x * T, b.door.y * T)) {
      const x = b.door.x * T + 8,
        y = b.door.y * T + 16,
        nm = typeof navTitle === 'function' ? navTitle(b.name) : b.name;
      if (b.kind === 'prop')
        add(S.props[b.prop] ? 'own' : 'sale', x, y, 7.5, nm, { sub: S.props[b.prop] ? 'Yours' : 'For sale' });
      else if (b.kind === 'home') {
        if (S.flags.movedIn) add('own', x, y, 7.5, 'Home', { sub: 'Where your family lives' });
      } else add('shop', x, y, 5.5, nm);
    }
  add('home', HOME.shelter.x * T + 16, HOME.shelter.y * T + 16, 7.5, 'Your alley', {
    sub: 'Your dumpster and stash',
  });
  for (const sp of stashSpots()) {
    if (!sp.pos || sp.k === 'car') continue;
    const ready = sp.plants ? sp.plants.ready : 0;
    if (sp.count || sp.cash)
      add('stash', sp.pos.x, sp.pos.y - 18, 8.5, sp.name, {
        txt: String(sp.count || '$'),
        sub: (sp.count ? sp.count + ' items' : '') + (sp.cash ? (sp.count ? ' · ' : '') + '$' + sp.cash : ''),
      });
    else if (ready)
      add('plants', sp.pos.x, sp.pos.y - 18, 8.5, sp.name, {
        txt: String(ready),
        sub: ready + ' ready to harvest',
      });
  }
  if (S.car && S.car.px != null && myCar())
    add('car', S.car.px, S.car.py, 8.5, 'Your car', { sub: myCar().name || '' });
  if (S.gear.phone >= 2)
    for (const n of npcs) if (n.type === 'buyer' && !n.done) add('buyer', n.x, n.y, 4.5, 'Buyer');
  if (hasT('t_scanner')) for (const n of npcs) if (n.type === 'cop') add('cop', n.x, n.y, 4.5, 'Cop');
  // story and quest targets
  const goal = typeof navTarget === 'function' ? navTarget() : null;
  WM.goal = goal;
  const tg = [];
  const stp = curStep();
  if (stp && stp.talk) tg.push(stp.talk);
  if (S.family.owed > 0) tg.push('jess');
  for (const q of S.active)
    if (q.type === 'deliver') tg.push(q.who);
    else if (q.type === 'bringfish') tg.push('pete');
  const near = (px, py) => goal && goal.x != null && Math.abs(goal.x - px) < 24 && Math.abs(goal.y - py) < 24;
  const fam = [56 * T + 8, 38 * T];
  if (stp && (stp.talk === 'jenn' || stp.talk === 'nathan')) {
    if (!near(...fam)) add('quest', ...fam, 8.5, 'Family', { sub: 'They want to see you' });
  } else if (!S.flags.movedIn) add('family', ...fam, 8, 'Family', { sub: 'Where your family is staying' });
  for (const k of new Set(tg)) {
    const c = CONTACTS[k];
    if (c && c.x != null && !near(c.x * T + 8, c.y * T + 8))
      add('quest', c.x * T + 8, c.y * T + 8, 8.5, c.name, { sub: 'Has something for you' });
  }
  if (S.flags.crateReady && !S.flags.crate && !S.flags.crateDone && !near(101 * T + 8, 42 * T + 8))
    add('quest', 101 * T + 8, 42 * T + 8, 8.5, 'The crate', { sub: 'Waiting at the docks' });
  if (S.flags.crate && !near(CONTACTS.sly.x * T + 8, CONTACTS.sly.y * T + 8))
    add('quest', CONTACTS.sly.x * T + 8, CONTACTS.sly.y * T + 8, 8.5, CONTACTS.sly.name, {
      sub: 'Bring him the crate',
    });
  if (goal && goal.x != null)
    add('goal', goal.x, goal.y, 11, goal.place || 'Objective', { sub: goal.label || '' });
  // the side panel card naming the objective
  const box = $('wmGoal');
  if (box)
    box.innerHTML = goal
      ? `<small>${goal.kind || 'Story'}</small><b>${goal.label || ''}</b>${goal.place ? `<span>📍 ${goal.place}${goal.x != null ? ' · ' + wmDist(goal) : ''}</span>` : ''}`
      : '<small>No objective</small><b>Explore, earn and grow.</b>';
}
function wmPlayer() {
  if (S.scene === 'town') return { x: S.px, y: S.py };
  const d = INTERIORS[S.scene];
  return d && d.town ? { x: d.town.x * T + 8, y: d.town.y * T } : null;
}
function wmDist(p) {
  const me = wmPlayer();
  if (!me) return '';
  const tiles = Math.hypot(p.x - me.x, p.y - me.y) / T;
  return tiles < 6 ? 'right here' : Math.round(tiles) + ' steps away';
}
function wmFrame(t) {
  const { g, bg, sc } = WM;
  g.clearRect(0, 0, bg.width, bg.height);
  g.drawImage(bg, 0, 0);
  const me = wmPlayer();
  const goal = WM.marks.find((m) => m.kind === 'goal');
  // a marching dotted line from you to the objective
  if (me && goal) {
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(20,14,24,.65)';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(me.x * sc, me.y * sc);
    g.lineTo(goal.x, goal.y);
    g.stroke();
    g.strokeStyle = WM_COL.goal;
    g.lineWidth = 2.5;
    g.setLineDash([2, 7]);
    g.lineDashOffset = -t * 18;
    g.stroke();
    g.restore();
  }
  for (const m of WM.marks) {
    if (WM_HIDE[m.kind]) continue;
    const big = WM.hover === m ? 1.3 : 1;
    wmMarker(g, m.kind, m.x, m.y, m.r * big, m.txt, t + (m.x % 7) * 0.13);
  }
  if (goal && !WM_HIDE.goal) {
    const lbl = goal.label.length > 26 ? goal.label.slice(0, 25) + '…' : goal.label;
    const yy = goal.y - (goal.tall ? goal.r * 3.4 : goal.r + 14) + Math.sin(t * 5) * 1.5;
    wmPlate(
      g,
      lbl.toUpperCase(),
      Math.min(Math.max(goal.x, 70), bg.width - 70),
      Math.max(yy, 12),
      WM_COL.goal,
      WM_INK,
      10,
    );
  }
  if (me) wmYou(g, me.x * sc, me.y * sc, t);
}
// The key: one chip per kind that is on the map now, with its count; some can be switched off
function wmKey() {
  const el = $('wmKey');
  if (!el) return;
  const n = {};
  for (const m of WM.marks) n[m.kind] = (n[m.kind] || 0) + 1;
  n.you = 1;
  const ico = (kind) => {
    const cv = document.createElement('canvas'),
      d = 2;
    cv.width = cv.height = 26 * d;
    const g = cv.getContext('2d');
    g.scale(d, d);
    if (kind === 'you') {
      g.fillStyle = '#fff';
      g.beginPath();
      g.arc(13, 13, 8.5, 0, 7);
      g.fill();
      g.fillStyle = WM_COL.you;
      g.beginPath();
      g.arc(13, 13, 4.8, 0, 7);
      g.fill();
    } else {
      const tall = !!WM_TALL[kind];
      wmMarker(
        g,
        kind,
        13,
        tall ? 22 : 13,
        tall ? 6.5 : 7,
        kind === 'stash' ? '3' : kind === 'plants' ? '2' : null,
        0.95,
      );
    }
    return cv.toDataURL();
  };
  el.innerHTML = WM_KEYS.filter(([k]) => n[k])
    .map(
      ([k, l]) =>
        `<button type="button" class="wm-chip${WM_HIDE[k] ? ' off' : ''}${WM_TOGGLE[k] ? '' : ' fixed'}" data-k="${k}" ${WM_TOGGLE[k] ? 'title="Click to hide or show"' : ''}><img src="${ico(k)}" alt=""><span>${l}</span>${n[k] > 1 ? `<i>${n[k]}</i>` : ''}</button>`,
    )
    .join('');
  for (const b of el.querySelectorAll('.wm-chip')) {
    const k = b.dataset.k;
    if (!WM_TOGGLE[k]) continue;
    b.onclick = () => {
      WM_HIDE[k] = !WM_HIDE[k];
      b.classList.toggle('off', !!WM_HIDE[k]);
      if (typeof sfx === 'function') sfx('click');
    };
  }
}
function distBlurb(d, open) {
  const b = {
    down: "Home turf. Boone's, Logan's, Megan's, Adel's Exchange, the Tidewater casino and Sterling's pier.",
    flats:
      'Rundown and quiet. A free vacant-lot garden, Sly the fence (Cred gear) and the Trap House. Cheap buyers, few cops.',
    hill: 'Gated old money. Buyers pay 50% more and love Velvet Violet, but security is tight. The Boutique and the Mansion.',
    harbor: 'Containers and cranes. Captain Ines, deep-sea fish (swordfish, sharks) and the Carbon rod.',
    canyon:
      'Pine forest and a cold river. River fish, a hidden clearing to grow in, Ranger Cole and a riverside cabin. Almost no cops.',
    rail: 'Boxcars, rust and graffiti. The Chop Shop pays the best for stolen goods, and something loud happens at The Pit after dark.',
    board:
      "Neon, gulls and a Ferris wheel. Teal's Tavern (drinks, pool, darts, rumors), the Neon Alley Arcade and a pier over the ocean. East along the coast highway from Pinewood.",
    mesa: 'Dust, cacti and a cracked runway. Hangar 3 deals in things that fly in low, and the Route 9 Diner has the best pie in the county.',
    bay: 'An island of yachts and old money. The Yacht Club and the Paloma Resort. Only reachable by ferry from the Harbor pier.',
  }[d.id];
  if (open) return b;
  return (
    {
      hill: 'Needs: ' + GATE_INFO.hill.need,
      harbor: 'Needs: ' + GATE_INFO.harbor.need,
      canyon: 'Needs: ' + GATE_INFO.canyon.need,
    }[d.id] || b
  );
}
