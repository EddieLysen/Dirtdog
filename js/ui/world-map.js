'use strict';
// ---------- WORLD MAP ----------
function worldMap() {
  if (S.tut) S.tut.m = true;
  // Short screens (phones held sideways): the key sits in a column beside the map, so both fit
  const side = innerHeight < 500,
    W = side ? Math.min(760, innerWidth - 230) : Math.min(760, innerWidth * 0.9 - 80),
    sc = W / WW,
    H = Math.round(WH * sc);
  openModal(
    'Map of Port Paloma',
    `<div class="wm-top${side ? ' side' : ''}"><canvas id="wm" width="${Math.round(W)}" height="${H}" style="width:${Math.round(W)}px;height:${H}px;border:3px solid var(--wood2);border-radius:6px;display:block;image-rendering:auto;flex:none"></canvas>
   <div class="wm-key" style="display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:10px;font-size:14px">
   <span><b style="color:#d22a1e">●</b> You</span><span><b style="color:#2a6ac0">■</b> Bus stop</span><span><b style="color:#b5601c">■</b> Shop</span><span><b style="color:#2f7a2a">⌂</b> Your property</span><span><b style="color:#8a6440">⌂</b> For sale</span><span><b style="color:#e0a020">!</b> Story or quest</span><span><b style="color:#7a4ab0">▣</b> Your stash (items in it)</span>${S.car && S.car.px != null ? '<span><b style="color:#c03a3a">C</b> Your car</span>' : ''}${S.gear.phone >= 2 ? '<span><b style="color:#3a9a3a">$</b> Buyer</span>' : ''}${hasT('t_scanner') ? '<span><b style="color:#3d6dff">●</b> Cop</span>' : ''}</div></div>
   <div style="margin-top:10px">${DISTRICTS.map((d) => {
     const open = distOpen(d),
       vis = S.visited[d.id];
     return `<div class="item" style="padding:6px 0"><div><b style="color:${open ? 'var(--wood2)' : 'var(--dim)'}">${d.name}</b> <span class="k">· ${d.sub}</span> ${vis ? '<span class="up">VISITED</span>' : open ? '<span style="color:var(--amber);font-weight:600">OPEN</span>' : '<span class="down">LOCKED</span>'}<br><span class="k">${distBlurb(d, open)}</span></div></div>`;
   }).join('')}</div>`,
    [{ l: 'Close', f: closeModal }],
  );
  panelOpen = true;
  const c = $('wm'),
    g = c.getContext('2d');
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  g.drawImage(base, 0, 0, WW, WH, 0, 0, c.width, c.height);
  g.drawImage(canopy, 0, 0, WW, WH, 0, 0, c.width, c.height);
  for (const d of DISTRICTS) {
    const x = d.x * T * sc,
      y = d.y * T * sc,
      w = d.w * T * sc,
      h = d.h * T * sc;
    const open = distOpen(d),
      vis = S.visited[d.id];
    if (!vis) {
      g.fillStyle = open ? 'rgba(30,20,40,.55)' : 'rgba(15,10,20,.82)';
      g.fillRect(x, y, w, h);
    }
    g.strokeStyle = d.col;
    g.lineWidth = 2;
    g.setLineDash([6, 4]);
    g.strokeRect(x + 1, y + 1, w - 2, h - 2);
    g.setLineDash([]);
    const lx = x + w / 2,
      ly = y + (d.id === 'down' ? h * 0.12 : d.id === 'harbor' ? h * 0.2 : h * 0.12);
    g.font = `700 ${Math.round(Math.min(Math.max(11, 16 * sc * 3), w / (d.name.length * 0.78)))}px 'Pixelify Sans', sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    g.lineWidth = 4;
    g.strokeStyle = '#1a100c';
    g.strokeText(d.name.toUpperCase(), lx, ly);
    g.fillStyle = vis ? d.col : '#c8b8a0';
    g.fillText(d.name.toUpperCase(), lx, ly);
    if (!open) {
      g.font = `700 ${Math.max(18, Math.round(24 * sc * 3))}px 'Pixelify Sans', sans-serif`;
      g.fillStyle = '#e8d8b0';
      g.fillText('🔒', lx, y + h / 2);
    }
  }
  const dot = (px, py, col, r = 4, txt) => {
    const x = px * sc,
      y = py * sc;
    g.fillStyle = '#1a100c';
    g.beginPath();
    g.arc(x, y, r + 1.5, 0, 7);
    g.fill();
    g.fillStyle = col;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    if (txt) {
      g.font = '700 10px Pixelify Sans, sans-serif';
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(txt, x, y + 0.5);
    }
  };
  const vis = (px, py) => S.visited[districtAt(px, py).id];
  for (const b of BUS) if (vis(b.x * T, b.y * T)) dot(b.x * T + 8, b.y * T, '#2a6ac0', 5, 'B');
  for (const b of buildings)
    if (b.door && vis(b.door.x * T, b.door.y * T)) {
      const x = b.door.x * T + 8,
        y = b.door.y * T + 16;
      if (b.kind === 'prop') dot(x, y, S.props[b.prop] ? '#2f7a2a' : '#8a6440', 5, '⌂');
      else dot(x, y, '#b5601c', 4);
    }
  dot(HOME.shelter.x * T + 16, HOME.shelter.y * T + 16, '#2f7a2a', 5, '⌂');
  // Stashes holding something get a tag with how many items, so you can see where your stuff is
  const tag = (px, py, txt, col) => {
    g.font = '700 11px Pixelify Sans, sans-serif';
    const w = Math.max(16, g.measureText(txt).width + 8),
      x = px * sc - w / 2,
      y = py * sc - 24;
    g.fillStyle = '#1a100c';
    g.fillRect(x - 1.5, y - 1.5, w + 3, 17);
    g.fillStyle = col;
    g.fillRect(x, y, w, 14);
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(txt, x + w / 2, y + 7.5);
  };
  for (const sp of stashSpots()) {
    if (!sp.pos || sp.k === 'car') continue;
    const ready = sp.plants ? sp.plants.ready : 0;
    if (sp.count || sp.cash) tag(sp.pos.x, sp.pos.y, '▣ ' + (sp.count || '$'), '#7a4ab0');
    else if (ready) tag(sp.pos.x, sp.pos.y, '✿ ' + ready, '#3a8a2a');
  }
  if (S.car && S.car.px != null && myCar()) dot(S.car.px, S.car.py, '#c03a3a', 6, 'C');
  const stp = curStep();
  const targets = [];
  if (stp && stp.talk) targets.push(stp.talk);
  if (S.family.owed > 0) targets.push('jess');
  {
    const s2 = curStep();
    if (s2 && (s2.talk === 'jenn' || s2.talk === 'nathan')) dot(56 * T + 8, 38 * T, '#e0a020', 6, '!');
  }
  if (!S.flags.movedIn) dot(56 * T + 8, 38 * T, '#e0903a', 6, '♥');
  for (const q of S.active)
    if (q.type === 'deliver') targets.push(q.who);
    else if (q.type === 'bringfish') targets.push('pete');
  for (const k of targets) {
    const c = CONTACTS[k];
    if (c) dot(c.x * T + 8, c.y * T + 8, '#e0a020', 6, '!');
  }
  if (S.flags.crateReady && !S.flags.crate && !S.flags.crateDone)
    dot(101 * T + 8, 42 * T + 8, '#e0a020', 6, '!');
  if (S.flags.crate) dot(CONTACTS.sly.x * T + 8, CONTACTS.sly.y * T + 8, '#e0a020', 6, '!');
  if (S.gear.phone >= 2) for (const n of npcs) if (n.type === 'buyer' && !n.done) dot(n.x, n.y, '#3a9a3a', 3);
  if (hasT('t_scanner')) for (const n of npcs) if (n.type === 'cop') dot(n.x, n.y, '#3d6dff', 3);
  if (S.scene === 'town') {
    const t = Date.now() / 300;
    dot(S.px, S.py, '#d22a1e', 5 + Math.sin(t));
  } else {
    const d = INTERIORS[S.scene];
    dot(d.town.x * T + 8, d.town.y * T, '#d22a1e', 6);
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
