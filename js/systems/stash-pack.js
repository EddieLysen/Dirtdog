'use strict';
// ---------- STASH PACKING: falling blocks ----------
// Pack product into hidden spots before a run. Each cleared line hides PK_PER_LINE bags for the rest of the day,
// so a failed cop stop doesn't find them. S.pack = { day, cap, lines }.
const PK_W = 10,
  PK_H = 18,
  PK_CELL = 14,
  PK_TIME = 90,
  PK_PER_LINE = 4,
  PK_PERFECT = 10;
const PK_SHAPES = [
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ],
  [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ],
];
const PK_COL = ['#1f6f8f', '#2f7a2a', '#a8307a', '#c98a4a', '#b5601c', '#7a7a8a', '#d8c040'];
let PK = null;
const packCap = () => (S.pack && S.pack.day === S.day ? S.pack.cap : 0);
function packMenu() {
  const cap = packCap();
  openModal(
    'Pack for a run',
    `<p>Bags drop into the hidden compartment. Clear lines to pack them tight. Every line hides ${PK_PER_LINE} bags for the rest of today, and an empty board after a clear hides ${PK_PERFECT} more.</p>
     <p class="k">If a cop stop goes bad, he only finds what didn't fit. You have ${PK_TIME} seconds, and it drops faster as your rank goes up. Takes 30 minutes of game time.</p>
     <p class="k">Controls: A/D or arrows to move, W or Up to rotate, S or Down to drop faster, Space to slam it down. Esc stops early.</p>
     ${cap ? `<p><b>Packed today: hides ${cap} bags.</b> Playing again replaces it only if you do better.</p>` : ''}`,
    [
      {
        l: 'Start packing',
        f: () => {
          closeModal();
          packStart();
        },
      },
      closeBtn,
    ],
  );
}
function pkNew() {
  const s = Math.floor(rnd() * PK_SHAPES.length);
  return { s, c: PK_SHAPES[s].map((p) => [...p]), x: 3, y: 0 };
}
const pkFits = (c, x, y) =>
  c.every(([a, b]) => {
    const X = a + x,
      Y = b + y;
    return X >= 0 && X < PK_W && Y < PK_H && (Y < 0 || !PK.board[Y][X]);
  });
function pkRotate() {
  const p = PK.cur;
  if (p.s === 1) return;
  const r = p.c.map(([a, b]) => [-b, a]);
  const mx = Math.min(...r.map((q) => q[0])),
    my = Math.min(...r.map((q) => q[1]));
  const n = r.map(([a, b]) => [a - mx, b - my]);
  for (const k of [0, -1, 1, -2, 2])
    if (pkFits(n, p.x + k, p.y)) {
      p.c = n;
      p.x += k;
      return;
    }
}
function pkMove(dx) {
  if (pkFits(PK.cur.c, PK.cur.x + dx, PK.cur.y)) PK.cur.x += dx;
}
function pkLock() {
  const p = PK.cur;
  for (const [a, b] of p.c) {
    if (p.y + b < 0) return pkEnd('top');
    PK.board[p.y + b][p.x + a] = p.s + 1;
  }
  let cl = 0;
  for (let y = PK_H - 1; y >= 0; y--)
    if (PK.board[y].every(Boolean)) {
      PK.board.splice(y, 1);
      PK.board.unshift(Array(PK_W).fill(0));
      cl++;
      y++;
    }
  if (cl) {
    PK.lines += cl;
    PK.flash = 0.25;
    sfx(cl >= 4 ? 'level' : 'coin');
    if (PK.board.every((r) => r.every((v) => !v))) {
      PK.perfect++;
      PK.msg = 'PERFECT PACK';
      PK.msgT = 1.2;
    } else if (cl >= 4) {
      PK.msg = 'TIGHT!';
      PK.msgT = 1;
    }
  }
  PK.cur = PK.next;
  PK.next = pkNew();
  if (!pkFits(PK.cur.c, PK.cur.x, PK.cur.y)) pkEnd('top');
}
function pkDrop() {
  if (pkFits(PK.cur.c, PK.cur.x, PK.cur.y + 1)) PK.cur.y++;
  else pkLock();
}
// Seconds per row: faster with rank and with every few lines.
const pkSpeed = () => Math.max(0.09, 0.7 - rankIdx() * 0.06 - Math.floor(PK.lines / 4) * 0.05);
function packStart() {
  let el = $('pk');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pk';
    el.innerHTML =
      '<div class="arcbox"><canvas id="pkc"></canvas><div class="pkb"><button data-k="l">◀</button><button data-k="r">▶</button><button data-k="u">⟳</button><button data-k="d">▼</button><button data-k="h">Slam</button></div><div class="arch">Esc stops early</div></div>';
    document.body.appendChild(el);
    el.querySelectorAll('.pkb button').forEach(
      (b) =>
        (b.onclick = () => {
          if (!PK || PK.over) return;
          const k = b.dataset.k;
          if (k === 'l') pkMove(-1);
          else if (k === 'r') pkMove(1);
          else if (k === 'u') pkRotate();
          else if (k === 'd') pkDrop();
          else pkHard();
        }),
    );
  }
  const c = $('pkc');
  c.onclick = () => PK && PK.over && pkClose();
  c.width = PK_W * PK_CELL + 92;
  c.height = PK_H * PK_CELL + 8;
  el.style.display = 'flex';
  modalOpen = true;
  for (const k in keys) keys[k] = false;
  PK = {
    g: usePixelText(c.getContext('2d')),
    board: Array.from({ length: PK_H }, () => Array(PK_W).fill(0)),
    cur: pkNew(),
    next: pkNew(),
    lines: 0,
    perfect: 0,
    t: PK_TIME,
    fall: 0,
    over: false,
    flash: 0,
    msg: 'PACK IT',
    msgT: 1,
    soft: false,
    last: performance.now(),
  };
  PK.kd = (e) => {
    const k = e.key.toLowerCase();
    e.preventDefault();
    e.stopPropagation();
    if (!PK) return;
    if (k === 'escape') return pkEnd('quit');
    if (PK.over) {
      if (k === 'enter' || k === ' ' || k === 'e') pkClose();
      return;
    }
    if (k === 'a' || k === 'arrowleft') pkMove(-1);
    else if (k === 'd' || k === 'arrowright') pkMove(1);
    else if (k === 'w' || k === 'arrowup') pkRotate();
    else if (k === 's' || k === 'arrowdown') PK.soft = true;
    else if (k === ' ') pkHard();
  };
  PK.ku = (e) => {
    const k = e.key.toLowerCase();
    if (PK && (k === 's' || k === 'arrowdown')) PK.soft = false;
    e.stopPropagation();
  };
  addEventListener('keydown', PK.kd, true);
  addEventListener('keyup', PK.ku, true);
  const loop = (now) => {
    if (!PK) return;
    const dt = Math.min(0.05, (now - PK.last) / 1000);
    PK.last = now;
    if (!PK.over) {
      if (PK.msgT > 0) PK.msgT -= dt;
      PK.flash = Math.max(0, PK.flash - dt);
      PK.t -= dt;
      if (PK.t <= 0) pkEnd('time');
      PK.fall += dt;
      const sp = PK.soft ? 0.04 : pkSpeed();
      while (!PK.over && PK.fall >= sp) {
        PK.fall -= sp;
        pkDrop();
      }
    }
    pkDraw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function pkHard() {
  while (pkFits(PK.cur.c, PK.cur.x, PK.cur.y + 1)) PK.cur.y++;
  pkLock();
}
const pkCapOf = () => PK.lines * PK_PER_LINE + PK.perfect * PK_PERFECT;
function pkEnd(why) {
  if (!PK || PK.over) return;
  PK.over = why;
  const cap = pkCapOf();
  S.min += 30;
  S.stats.packLines = Math.max(stt('packLines'), PK.lines);
  if (cap > packCap()) S.pack = { day: S.day, cap, lines: PK.lines };
  if (PK.lines) gainXP('hustle', 4 * PK.lines);
}
function pkClose() {
  if (!PK) return;
  removeEventListener('keydown', PK.kd, true);
  removeEventListener('keyup', PK.ku, true);
  $('pk').style.display = 'none';
  const cap = pkCapOf(),
    lines = PK.lines;
  PK = null;
  modalOpen = false;
  openModal(
    'Packed',
    `<p>${lines ? `${lines} line${lines > 1 ? 's' : ''} packed tight.` : 'Nothing packed. It all just rattles around in there.'}</p><p><b>Hidden today: ${packCap()} bags.</b>${cap < packCap() ? ' <span class="k">(you did better earlier today)</span>' : ''}</p><p class="k">You're carrying ${productTotal()} bags right now. If a stop goes bad, the cop only finds what's over the hidden amount.</p>`,
    [closeBtn],
  );
}
function pkDraw() {
  const g = PK.g,
    C = PK_CELL,
    W = PK_W * C;
  g.fillStyle = '#05040c';
  g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  g.fillStyle = '#2a1a10';
  g.fillRect(2, 2, W + 4, PK_H * C + 4);
  g.fillStyle = '#1a100a';
  g.fillRect(4, 4, W, PK_H * C);
  g.fillStyle = '#22160e';
  for (let x = 1; x < PK_W; x++) g.fillRect(4 + x * C - 1, 4, 1, PK_H * C);
  for (let y = 1; y < PK_H; y++) g.fillRect(4, 4 + y * C - 1, W, 1);
  const cell = (x, y, v, a) => {
    g.globalAlpha = a || 1;
    g.fillStyle = PK_COL[v - 1];
    g.fillRect(4 + x * C, 4 + y * C, C - 1, C - 1);
    g.fillStyle = 'rgba(255,255,255,.28)';
    g.fillRect(4 + x * C, 4 + y * C, C - 1, 2);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.fillRect(4 + x * C, 4 + y * C + C - 3, C - 1, 2);
    g.globalAlpha = 1;
  };
  for (let y = 0; y < PK_H; y++)
    for (let x = 0; x < PK_W; x++) if (PK.board[y][x]) cell(x, y, PK.board[y][x]);
  if (!PK.over) {
    const p = PK.cur;
    let gy = p.y;
    while (pkFits(p.c, p.x, gy + 1)) gy++;
    for (const [a, b] of p.c) if (gy + b >= 0) cell(p.x + a, gy + b, p.s + 1, 0.22);
    for (const [a, b] of p.c) if (p.y + b >= 0) cell(p.x + a, p.y + b, p.s + 1);
  }
  if (PK.flash) {
    g.fillStyle = `rgba(255,240,200,${PK.flash * 2})`;
    g.fillRect(4, 4, W, PK_H * C);
  }
  const sx = W + 14;
  g.textAlign = 'left';
  g.fillStyle = '#c98a4a';
  g.font = 'bold 9px monospace';
  g.fillText('NEXT', sx, 14);
  for (const [a, b] of PK.next.c) {
    g.fillStyle = PK_COL[PK.next.s];
    g.fillRect(sx + a * 9, 20 + b * 9, 8, 8);
  }
  const lab = (t, v, y, col) => {
    g.fillStyle = '#c98a4a';
    g.font = 'bold 9px monospace';
    g.fillText(t, sx, y);
    g.fillStyle = col || '#ffd58a';
    g.font = 'bold 14px monospace';
    g.fillText(v, sx, y + 15);
  };
  lab('TIME', Math.max(0, Math.ceil(PK.t)) + 's', 64, PK.t < 15 ? '#e86a5a' : '#ffd58a');
  lab('LINES', String(PK.lines), 102);
  lab('HIDES', pkCapOf() + ' bags', 140, '#8fd06a');
  lab('HOLDING', String(productTotal()), 178, productTotal() > pkCapOf() ? '#e86a5a' : '#8fd06a');
  g.textAlign = 'center';
  if (PK.msgT > 0 && !PK.over) {
    g.fillStyle = '#ffd58a';
    g.font = 'bold 13px monospace';
    g.fillText(PK.msg, 4 + W / 2, 4 + (PK_H * C) / 2);
  }
  if (PK.over) {
    g.fillStyle = 'rgba(5,4,12,.8)';
    g.fillRect(4, 4, W, PK_H * C);
    g.fillStyle = '#ffd58a';
    g.font = 'bold 13px monospace';
    g.fillText(
      PK.over === 'top' ? 'NO MORE ROOM' : PK.over === 'time' ? "TIME'S UP" : 'DONE',
      4 + W / 2,
      110,
    );
    g.fillStyle = '#8fd06a';
    g.fillText(`HIDES ${pkCapOf()}`, 4 + W / 2, 132);
    g.fillStyle = '#c98a4a';
    g.font = 'bold 9px monospace';
    g.fillText('ENTER / TAP TO CLOSE', 4 + W / 2, 156);
  }
}
// A failed cop stop: what the packing keeps hidden. Returns true when nothing is found.
function packHolds() {
  const tot = productTotal(),
    cap = packCap();
  if (!cap || !tot) return false;
  if (tot <= cap) return true;
  return rnd() < cap / tot;
}
function packRow() {
  const c = packCap();
  return c
    ? { t: 'Packed tight', d: `Hidden compartment holds ${c} bags today. You're carrying ${productTotal()}.` }
    : null;
}
