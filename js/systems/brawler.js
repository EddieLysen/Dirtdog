'use strict';
// Real-time brawler used by fight(): move, jab, heavy, block, dodge, run.
const quickFights = () =>
  AU.set.quickFight !== undefined ? !!AU.set.quickFight : navigator.webdriver && !window.__brawlTest;
let BR = null;
function brawl(en, c, w, done) {
  const W = 320,
    H = 180;
  let el = $('brw');
  if (!el) {
    el = document.createElement('div');
    el.id = 'brw';
    el.innerHTML = '<div class="arcbox"><canvas id="brc"></canvas><div class="arch" id="brh"></div></div>';
    document.body.appendChild(el);
  }
  const cv = $('brc');
  cv.width = W;
  cv.height = H;
  el.style.display = 'flex';
  modalOpen = true;
  for (const k in keys) keys[k] = false;
  $('brh').textContent =
    `A/D move · J/Space jab · K heavy · L/Shift block · S dodge${en.run !== false ? ' · Esc run' : ''}`;
  const pMax = 100 + lvl('hustle') * 6,
    eMax = Math.round(70 + en.diff * 170);
  BR = {
    en,
    c,
    w,
    done,
    W,
    H,
    g: usePixelText(cv.getContext('2d')),
    keys: {},
    t: 0,
    last: performance.now(),
    shake: 0,
    parts: [],
    nums: [],
    over: 0,
    res: null,
    p: {
      x: 90,
      hp: pMax,
      max: pMax,
      st: 100,
      act: null,
      at: 0,
      face: 1,
      inv: 0,
      hit: 0,
      combo: 0,
      lastJab: -9,
      block: false,
      wd: 0,
      moving: false,
    },
    e: {
      x: 230,
      hp: eMax,
      max: eMax,
      st: 100,
      act: null,
      at: 0,
      face: -1,
      inv: 0,
      hit: 0,
      think: 0.8,
      block: false,
      wd: 0,
      moving: false,
      L: en.look || randLook(false),
    },
    pdm: 0.75 + c * 0.9 + (w.p - 0.5) * 0.08,
    edm: 0.55 + (1 - c) * 1.25 + en.diff * 0.4,
    msg: 'FIGHT!',
    msgT: 1,
  };
  BR.g.imageSmoothingEnabled = false;
  BR.kd = (e) => {
    const k = e.key.toLowerCase();
    BR.keys[k] = true;
    if (k === 'escape' && en.run !== false && !BR.res) brRun();
    if (BR.res && BR.over > 1.2 && (k === 'enter' || k === ' ' || k === 'e')) brEnd();
    if (!e.repeat) {
      if (k === 'j' || k === ' ') brAtk(BR.p, 'jab');
      if (k === 'k') brAtk(BR.p, 'heavy');
      if (k === 's') brDodge(BR.p);
    }
    e.preventDefault();
    e.stopPropagation();
  };
  BR.ku = (e) => {
    BR && (BR.keys[e.key.toLowerCase()] = false);
    e.stopPropagation();
  };
  addEventListener('keydown', BR.kd, true);
  addEventListener('keyup', BR.ku, true);
  const loop = (now) => {
    if (!BR) return;
    const dt = Math.min(0.05, (now - BR.last) / 1000);
    BR.last = now;
    BR.t += dt;
    if (BR.msgT > 0) BR.msgT -= dt;
    if (!BR.res && BR.msgT < 0.5) brTick(dt);
    else if (BR.res) BR.over += dt;
    brDraw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const ATK = {
  jab: { wind: 0.09, act: 0.1, rec: 0.16, dmg: 8, st: 9, reach: 34, kb: 6 },
  heavy: { wind: 0.38, act: 0.12, rec: 0.32, dmg: 19, st: 22, reach: 40, kb: 26 },
  dodge: { wind: 0, act: 0.3, rec: 0.12, st: 22 },
};
function brAtk(f, kind) {
  if (!BR || BR.res || f.act || f.hit > 0 || f.st < ATK[kind].st * 0.5) return;
  f.act = kind;
  f.at = 0;
  f.st -= ATK[kind].st;
  f.done = false;
  if (f === BR.p && kind === 'jab') {
    f.combo = BR.t - f.lastJab < 0.55 ? f.combo + 1 : 1;
    f.lastJab = BR.t;
  }
  sfx('whiff');
}
function brDodge(f) {
  if (!BR || BR.res || f.act || f.st < 12) return;
  f.act = 'dodge';
  f.at = 0;
  f.st -= ATK.dodge.st;
  f.inv = 0.32;
}
function brHit(a, b, kind, mult) {
  const A = ATK[kind];
  if (Math.abs(a.x - b.x) > A.reach + 4 || Math.sign(b.x - a.x) !== a.face) return;
  if (b.inv > 0) {
    BR.nums.push({ x: b.x, y: 60, t: 0.6, txt: 'MISS', c: '#c8c8d8' });
    return;
  }
  let dmg = A.dmg * mult * (a === BR.p && kind === 'jab' && a.combo >= 3 ? 1.6 : 1) * (0.9 + rnd() * 0.2);
  if (b.block && b.st > 0) {
    dmg *= kind === 'heavy' ? 0.45 : 0.15;
    b.st -= kind === 'heavy' ? 18 : 8;
    BR.nums.push({ x: b.x, y: 58, t: 0.6, txt: 'BLOCK', c: '#9ad0ff' });
    sfx('click');
  } else {
    b.hit = kind === 'heavy' ? 0.32 : 0.16;
    b.act = null;
    BR.shake = kind === 'heavy' ? 7 : 3;
    sfx('punch');
    for (let i = 0; i < 8; i++)
      BR.parts.push({
        x: b.x,
        y: 95 + rnd() * 20,
        vx: (rnd() - 0.5) * 120 + a.face * 50,
        vy: -rnd() * 90,
        t: 0.4,
        c: kind === 'heavy' ? '#ffd23a' : '#fff',
      });
  }
  dmg = Math.max(1, Math.round(dmg));
  b.hp = Math.max(0, b.hp - dmg);
  b.x += a.face * A.kb * (b.block ? 0.3 : 1);
  BR.nums.push({
    x: b.x,
    y: 66,
    t: 0.8,
    txt: (a === BR.p && kind === 'jab' && a.combo >= 3 ? 'COMBO ' : '') + dmg,
    c: a === BR.p ? '#ffd23a' : '#ff6a5a',
  });
  if (a === BR.p && kind === 'jab' && a.combo >= 3) a.combo = 0;
}
function brFighter(f, o, dt, mult) {
  f.inv = Math.max(0, f.inv - dt);
  f.hit = Math.max(0, f.hit - dt);
  f.st = Math.min(100, f.st + (f.block ? 6 : 18) * dt);
  f.face = o.x > f.x ? 1 : -1;
  if (f.act) {
    f.at += dt;
    const A = ATK[f.act];
    if (f.act === 'dodge') {
      f.x -= f.face * 150 * dt;
    } else if (!f.done && f.at >= A.wind) {
      f.done = true;
      brHit(f, o, f.act, mult);
    }
    if (f.at >= A.wind + A.act + A.rec) f.act = null;
  }
  f.x = clamp(f.x, 24, BR.W - 24);
}
function brTick(dt) {
  const B = BR,
    p = B.p,
    e = B.e,
    K = B.keys;
  // player
  p.block = !!(K.l || K.shift) && !p.act && p.st > 0;
  const mv = (K.d || K.arrowright ? 1 : 0) - (K.a || K.arrowleft ? 1 : 0);
  p.moving = false;
  if (!p.act && p.hit <= 0 && mv) {
    const sp = p.block ? 40 : 95;
    const nx = p.x + mv * sp * dt;
    if (
      Math.abs(nx - e.x) > 22 ||
      (Math.sign(e.x - nx) === Math.sign(e.x - p.x) && Math.abs(nx - e.x) > Math.abs(p.x - e.x))
    ) {
      p.x = nx;
      p.moving = true;
      p.wd += sp * dt;
    }
  }
  brFighter(p, e, dt, B.pdm);
  // enemy AI
  const d = Math.abs(e.x - p.x),
    diff = B.en.diff;
  e.think -= dt;
  e.moving = false;
  if (!e.act && e.hit <= 0) {
    if (p.act && p.act !== 'dodge' && !p.done && d < 46 && rnd() < dt * (2 + diff * 9)) e.block = true;
    else if (e.think < 0.1) e.block = false;
    if (e.think <= 0) {
      e.think = 0.25 + rnd() * (0.7 - diff * 0.6);
      e.block = false;
      if (d > 34) {
        e.plan = 'close';
      } else {
        const r = rnd();
        e.plan =
          r < 0.45 + diff * 0.3 ? (r < 0.12 + diff * 0.25 ? 'heavy' : 'jab') : r < 0.8 ? 'back' : 'wait';
      }
      if (e.st < 20) e.plan = 'back';
    }
    if (e.plan === 'close' && d > 30) {
      e.x += Math.sign(p.x - e.x) * (70 + diff * 50) * dt;
      e.moving = true;
      e.wd += 80 * dt;
    } else if (e.plan === 'back' && d < 80) {
      e.x -= Math.sign(p.x - e.x) * 55 * dt;
      e.moving = true;
      e.wd += 55 * dt;
    } else if ((e.plan === 'jab' || e.plan === 'heavy') && d <= 40) {
      brAtk(e, e.plan);
      e.plan = 'wait';
    }
  }
  brFighter(e, p, dt, B.edm);
  for (const q of B.parts) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += 300 * dt;
    q.t -= dt;
  }
  B.parts = B.parts.filter((q) => q.t > 0);
  for (const n of B.nums) {
    n.y -= 30 * dt;
    n.t -= dt;
  }
  B.nums = B.nums.filter((n) => n.t > 0);
  B.shake = Math.max(0, B.shake - dt * 30);
  if (e.hp <= 0) {
    B.res = 'win';
    B.msg = 'KNOCKOUT!';
    B.msgT = 9;
    sfx('win');
  } else if (p.hp <= 0) {
    B.res = 'lose';
    B.msg = 'YOU GOT DROPPED';
    B.msgT = 9;
    sfx('busted');
  }
}
function brRun() {
  const rc = clamp(0.35 + 0.15 * (S.gear.shoes || 0), 0, 0.8);
  if (rnd() < rc) {
    BR.res = 'ran';
    BR.msg = 'YOU GOT AWAY';
    BR.msgT = 9;
  } else {
    BR.p.hp = Math.max(0, BR.p.hp - 15);
    BR.nums.push({ x: BR.p.x, y: 60, t: 0.8, txt: 'CAUGHT', c: '#ff6a5a' });
    if (BR.p.hp <= 0) {
      BR.res = 'lose';
      BR.msg = 'YOU GOT DROPPED';
      BR.msgT = 9;
    }
  }
}
function brEnd() {
  const B = BR;
  if (!B) return;
  removeEventListener('keydown', B.kd, true);
  removeEventListener('keyup', B.ku, true);
  BR = null;
  $('brw').style.display = 'none';
  modalOpen = false;
  S.stats.brawls = (S.stats.brawls || 0) + 1;
  if (B.res === 'win' && B.p.hp >= B.p.max * 0.8) S.stats.flawless = (S.stats.flawless || 0) + 1;
  B.done(B.res);
}
function brDraw() {
  const B = BR,
    g = B.g,
    W = B.W,
    H = B.H;
  const sx = B.shake ? (rnd() - 0.5) * B.shake : 0,
    sy = B.shake ? (rnd() - 0.5) * B.shake : 0;
  g.save();
  g.translate(sx, sy);
  const pit = /Pit|Junior|Moose|Pete|Lou|Mailman|Knuckles|Iron|Hector|Turbo|Mama|Reverend/.test(B.en.name);
  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, pit ? '#1a0c10' : '#0e1020');
  gr.addColorStop(1, pit ? '#3a1a14' : '#2a2430');
  g.fillStyle = gr;
  g.fillRect(-10, -10, W + 20, H + 20);
  if (pit) {
    for (let i = 0; i < 26; i++) {
      const x = i * 13 - 4,
        y = 70 + Math.sin(i * 1.7 + B.t * 6 * (i % 3 ? 1 : 0)) * 2;
      g.fillStyle = i % 2 ? '#2a1418' : '#24101a';
      g.beginPath();
      g.arc(x, y, 7, 0, 7);
      g.fill();
      g.fillRect(x - 7, y, 14, 30);
    }
    g.fillStyle = '#6a3a1a';
    g.fillRect(0, 118, W, 4);
  } else {
    g.fillStyle = '#1a1826';
    for (let i = 0; i < 6; i++) g.fillRect(i * 58, 20, 44, 90);
    g.fillStyle = '#ffd27a33';
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++)
        if ((i + j) % 3) g.fillRect(i * 58 + 6 + j * 9, 30 + ((i * j) % 3) * 20, 5, 7);
  }
  g.fillStyle = pit ? '#4a2a1a' : '#3a3440';
  g.fillRect(0, 128, W, H - 128);
  g.fillStyle = 'rgba(0,0,0,.25)';
  for (let x = 0; x < W; x += 16) g.fillRect(x, 128, 1, H);
  const drawF = (f, L) => {
    const fr = f.moving ? [1, 0, 2, 0][Math.floor(f.wd / 8) % 4] : 0,
      spr = charSprite(L, 'side', fr),
      sc = 3,
      lean = f.act && f.act !== 'dodge' ? (f.done && f.at < ATK[f.act].wind + ATK[f.act].act ? 6 : -3) : 0,
      y = 128 - 26 * sc + 4;
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.beginPath();
    g.ellipse(f.x, 130, 18, 4, 0, 0, 7);
    g.fill();
    g.save();
    g.translate(Math.round(f.x + f.face * lean), y);
    if (f.face < 0) g.scale(-1, 1);
    if (f.inv > 0) g.globalAlpha = 0.5;
    if (f.hit > 0) g.filter = 'brightness(2.2)';
    g.drawImage(spr, -9 * sc, 0, 18 * sc, 28 * sc);
    g.filter = 'none';
    if (f.act && f.act !== 'dodge' && f.done && f.at < ATK[f.act].wind + ATK[f.act].act) {
      g.fillStyle = L.skin || '#e0a982';
      g.fillRect(8, 40, f.act === 'heavy' ? 22 : 16, 8);
      g.fillStyle = '#1a100c';
      g.fillRect(8 + (f.act === 'heavy' ? 20 : 14), 39, 4, 10);
    }
    if (f.block) {
      g.fillStyle = '#9ad0ff';
      g.globalAlpha = 0.45;
      g.fillRect(10, 18, 8, 40);
    }
    g.restore();
    if (f === B.e && f.act && !f.done) {
      g.fillStyle = f.act === 'heavy' ? '#ff4a3a' : '#ffd23a';
      g.font = 'bold 16px monospace';
      g.textAlign = 'center';
      g.fillText('!', f.x, y - 4);
    }
  };
  drawF(B.e, B.e.L);
  drawF(B.p, playerLook());
  for (const q of B.parts) {
    g.globalAlpha = Math.max(0, q.t * 2.5);
    g.fillStyle = q.c;
    g.fillRect(q.x, q.y, 2, 2);
  }
  g.globalAlpha = 1;
  g.font = 'bold 11px monospace';
  g.textAlign = 'center';
  for (const n of B.nums) {
    g.globalAlpha = Math.min(1, n.t * 2);
    g.fillStyle = '#1a100c';
    g.fillText(n.txt, n.x + 1, n.y + 1);
    g.fillStyle = n.c;
    g.fillText(n.txt, n.x, n.y);
  }
  g.globalAlpha = 1;
  g.restore();
  const bar = (x, y, w, v, c, al) => {
    g.fillStyle = '#1a100c';
    g.fillRect(x - 1, y - 1, w + 2, 8);
    g.fillStyle = '#3a2a2a';
    g.fillRect(x, y, w, 6);
    g.fillStyle = c;
    const ww = w * clamp(v, 0, 1);
    g.fillRect(al === 'r' ? x + w - ww : x, y, ww, 6);
  };
  bar(8, 8, 120, B.p.hp / B.p.max, '#5ac05a');
  bar(8, 17, 80, B.p.st / 100, '#ffd23a');
  bar(W - 128, 8, 120, B.e.hp / B.e.max, '#e84a3a', 'r');
  bar(W - 88, 17, 80, B.e.st / 100, '#ffd23a', 'r');
  g.fillStyle = '#fff';
  g.font = 'bold 9px monospace';
  g.textAlign = 'left';
  g.fillText('YOU', 10, 36);
  g.textAlign = 'right';
  g.fillText(B.en.name.toUpperCase().slice(0, 22), W - 10, 36);
  if (B.p.combo >= 2 && BR.t - B.p.lastJab < 0.55) {
    g.textAlign = 'left';
    g.fillStyle = '#ffd23a';
    g.fillText(`COMBO x${B.p.combo}`, 10, 48);
  }
  if (B.msgT > 0) {
    g.textAlign = 'center';
    g.font = 'bold 22px monospace';
    g.fillStyle = '#1a100c';
    g.fillText(B.msg, W / 2 + 2, H / 2 - 8);
    g.fillStyle = B.res === 'lose' ? '#ff5a4a' : '#ffd23a';
    g.fillText(B.msg, W / 2, H / 2 - 10);
  }
  if (B.res && B.over > 1.2) {
    g.font = 'bold 10px monospace';
    g.fillStyle = '#fff';
    g.textAlign = 'center';
    g.fillText('Press ENTER', W / 2, H / 2 + 10);
  }
}
