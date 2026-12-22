'use strict';
// ===================== CRAPLESS CRAPS TABLE =====================
const CPN = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
const CPLACE = { 2: 5.5, 12: 5.5, 3: 2.75, 11: 2.75, 4: 1.8, 10: 1.8, 5: 1.4, 9: 1.4, 6: 7 / 6, 8: 7 / 6 };
const CTRUE = { 2: 6, 12: 6, 3: 3, 11: 3, 4: 2, 10: 2, 5: 1.5, 9: 1.5, 6: 1.2, 8: 1.2 };
const CPROPS = [
  { k: 'any7', l: 'ANY 7', pay: 4, hit: (a, b, s) => s === 7 },
  { k: 'yo', l: 'YO 11', pay: 15, hit: (a, b, s) => s === 11 },
  { k: 'aces', l: 'ACES 2', pay: 30, hit: (a, b, s) => s === 2 },
  { k: 'box', l: 'BOXCARS 12', pay: 30, hit: (a, b, s) => s === 12 },
  { k: 'craps', l: 'ANY CRAPS 2·3·12', pay: 7, hit: (a, b, s) => s === 2 || s === 3 || s === 12 },
];
const CHARD = [
  { k: 'h4', n: 4, pay: 7 },
  { k: 'h6', n: 6, pay: 9 },
  { k: 'h8', n: 8, pay: 9 },
  { k: 'h10', n: 10, pay: 7 },
];
let CR = null;
const CRX = 150,
  CRW = 660,
  CBOX = CRW / 10;
function crInit() {
  if (!CR)
    CR = {
      chip: 5,
      point: null,
      pass: 0,
      odds: 0,
      come: 0,
      comeP: {},
      place: {},
      field: 0,
      props: {},
      hard: {},
      fire: 0,
      firePts: [],
      dice: [3, 4],
      roll: null,
      log: [],
      shooter: { rolls: 0, pts: 0 },
      bestShooter: 0,
      sess: 0,
      streak: 0,
      keepProps: true,
      msg: 'Click the felt to bet. Pass line first. Space rolls.',
    };
  CR.roll = null;
}
// Chips go on the felt with crWager. Player XP for them is paid when the dice roll (crRollStart),
// so putting a bet up and pulling it back down earns nothing.
function crWager(n) {
  S.chips -= n;
  S.today.wagered += n;
  CR.xpOwed = (CR.xpOwed || 0) + n;
}
function crRefund(n) {
  S.chips += n;
  S.today.wagered -= n;
  CR.xpOwed = Math.max(0, (CR.xpOwed || 0) - n);
}
const crOnTable = () =>
  CR.pass +
  CR.odds +
  CR.come +
  CR.field +
  Object.values(CR.comeP).reduce((a, c) => a + c, 0) +
  Object.values(CR.place).reduce((a, b) => a + b, 0) +
  Object.values(CR.props).reduce((a, b) => a + b, 0) +
  Object.values(CR.hard).reduce((a, b) => a + b, 0) +
  CR.fire;
function crZone(X, Y) {
  if (X >= CRX && X < CRX + CRW && Y >= 58 && Y < 140) {
    const n = CPN[Math.floor((X - CRX) / CBOX)];
    return {
      k: 'place',
      n,
      l: `Place ${n} · pays ${CPLACE[n] === 7 / 6 ? '7:6' : CPLACE[n] === 5.5 ? '11:2' : CPLACE[n] === 2.75 ? '11:4' : CPLACE[n] === 1.8 ? '9:5' : '7:5'}`,
    };
  }
  if (X >= CRX && X < CRX + CRW && Y >= 144 && Y < 192) return { k: 'come', l: 'Come · 1:1' };
  if (X >= CRX && X < CRX + CRW && Y >= 196 && Y < 250)
    return { k: 'field', l: 'Field · one roll · 2 pays 2:1, 12 pays 3:1' };
  if (X >= CRX && X < CRX + CRW && Y >= 254 && Y < 296) return { k: 'pass', l: 'Pass line · 1:1' };
  if (X >= CRX && X < CRX + CRW && Y >= 298 && Y < 330)
    return {
      k: 'odds',
      l: `Pass odds · true odds, up to 5x${CR.point ? ` · ${CTRUE[CR.point] === 1.2 ? '6:5' : CTRUE[CR.point] === 1.5 ? '3:2' : CTRUE[CR.point] + ':1'}` : ''}`,
    };
  if (X >= 826 && X < 944 && Y >= 58 && Y < 170) {
    const i = (Y < 114 ? 0 : 2) + (X < 885 ? 0 : 1);
    const h = CHARD[i];
    return { k: 'hard', h, l: `Hard ${h.n} · ${h.pay}:1` };
  }
  if (X >= 826 && X < 944 && Y >= 174 && Y < 330) {
    const i = Math.min(4, Math.floor((Y - 174) / 31.2));
    const p = CPROPS[i];
    return { k: 'prop', p, l: `${p.l} · one roll · ${p.pay}:1` };
  }
  if (X >= 16 && X < 136 && Y >= 58 && Y < 170)
    return { k: 'fire', l: 'Fire bet · 4 points 24:1, 5 points 249:1, 6+ points 999:1' };
  return null;
}
function crBet(X, Y, remove) {
  if (CR.roll) return;
  const z = crZone(X, Y);
  if (!z) return;
  const c = CR.chip;
  const take = (get, set, allowed = true) => {
    if (!allowed) return toast("That bet can't come down now.", 'bad');
    const v = get();
    const d = Math.min(v, c);
    if (!d) return;
    set(v - d);
    crRefund(d);
    tblBar();
  };
  if (remove) {
    if (z.k === 'place')
      take(
        () => CR.place[z.n] || 0,
        (v) => {
          CR.place[z.n] = v;
        },
      );
    else if (z.k === 'field')
      take(
        () => CR.field,
        (v) => (CR.field = v),
      );
    else if (z.k === 'prop')
      take(
        () => CR.props[z.p.k] || 0,
        (v) => (CR.props[z.p.k] = v),
      );
    else if (z.k === 'hard')
      take(
        () => CR.hard[z.h.k] || 0,
        (v) => (CR.hard[z.h.k] = v),
      );
    else if (z.k === 'odds')
      take(
        () => CR.odds,
        (v) => (CR.odds = v),
      );
    else if (z.k === 'pass')
      take(
        () => CR.pass,
        (v) => (CR.pass = v),
        !CR.point,
      );
    else if (z.k === 'come')
      take(
        () => CR.come,
        (v) => (CR.come = v),
      );
    else if (z.k === 'fire')
      take(
        () => CR.fire,
        (v) => (CR.fire = v),
        CR.shooter.rolls === 0,
      );
    return;
  }
  if (S.chips < c) return toast('Not enough chips. Buy more at the cage.', 'bad');
  if (z.k === 'pass' && CR.point) return toast('Pass line only goes up on the come-out. Try Come.', 'bad');
  if (z.k === 'odds') {
    if (!CR.point || !CR.pass) return toast('Odds need a pass bet and a point.', 'bad');
    if (CR.odds + c > CR.pass * 5) return toast('Max odds is 5x your pass bet.', 'bad');
  }
  if (z.k === 'come' && !CR.point)
    return toast('Come bets work after the point is set. Use the pass line.', 'bad');
  if (z.k === 'fire' && CR.shooter.rolls > 0)
    return toast("Fire bet goes up before a new shooter's first roll.", 'bad');
  if (crOnTable() + c > 10000) return toast('Table max is $10,000 in action.', 'bad');
  crWager(c);
  if (z.k === 'place') CR.place[z.n] = (CR.place[z.n] || 0) + c;
  else if (z.k === 'field') CR.field += c;
  else if (z.k === 'prop') CR.props[z.p.k] = (CR.props[z.p.k] || 0) + c;
  else if (z.k === 'hard') CR.hard[z.h.k] = (CR.hard[z.h.k] || 0) + c;
  else if (z.k === 'odds') CR.odds += c;
  else if (z.k === 'pass') CR.pass += c;
  else if (z.k === 'come') CR.come += c;
  else if (z.k === 'fire') CR.fire += c;
  CR.msg = z.l;
  tblBar();
}
function crMaxOdds() {
  if (!CR.point || !CR.pass || CR.roll) return;
  let add = CR.pass * 5 - CR.odds;
  add = Math.min(add, S.chips);
  if (add <= 0) return;
  crWager(add);
  CR.odds += add;
  tblBar();
}
function crPress() {
  if (CR.roll) return;
  let n = 0;
  for (const k in CR.place) {
    const v = CR.place[k];
    if (v && S.chips >= v) {
      crWager(v);
      CR.place[k] = v * 2;
      n++;
    }
  }
  if (n) toast(`Pressed ${n} place bet${n > 1 ? 's' : ''}.`);
  tblBar();
}
function crAcross() {
  if (CR.roll) return;
  const nums = CPN.filter((n) => n !== CR.point);
  let cost = nums.length * CR.chip;
  if (S.chips < cost) return toast('Not enough chips to go across.', 'bad');
  for (const n of nums) {
    crWager(CR.chip);
    CR.place[n] = (CR.place[n] || 0) + CR.chip;
  }
  CR.msg = `Across: ${fmt(cost)} on every number.`;
  tblBar();
}
// Pull every bet that can come down back to the rack. Contract bets stay up:
// the pass line once a point is set, come bets that already moved to a number,
// and the fire bet once the shooter has rolled.
const crPullable = () =>
  CR.odds +
  CR.come +
  CR.field +
  (CR.point ? 0 : CR.pass) +
  (CR.shooter.rolls === 0 ? CR.fire : 0) +
  Object.values(CR.place).reduce((a, b) => a + b, 0) +
  Object.values(CR.props).reduce((a, b) => a + b, 0) +
  Object.values(CR.hard).reduce((a, b) => a + b, 0);
function crPullAll() {
  if (CR.roll) return;
  const back = crPullable();
  if (!back) return;
  CR.odds = CR.come = CR.field = 0;
  if (!CR.point) CR.pass = 0;
  if (CR.shooter.rolls === 0) CR.fire = 0;
  CR.place = {};
  CR.props = {};
  CR.hard = {};
  crRefund(back);
  const left = crOnTable();
  CR.msg = `Pulled ${fmt(back)} down.${left ? ` ${fmt(left)} in contract bets stays up.` : ''}`;
  tblBar();
}
function crRollStart() {
  if (CR.roll) return;
  if (!crOnTable()) return toast('Put a bet down first.', 'bad');
  // A bet that can't come down (a pass bet on a point, come bets) still rolls out after 2am, but alone:
  // everything else comes back down first, so nothing new is played after last call.
  if (pastLastCall() && crContract()) crPullAll();
  if (!casinoClock('cr', !!crContract())) return;
  // chips put down since the last roll are played now: XP, comps and the cage's play-before-cash-out count
  if (CR.xpOwed) {
    gainXP('player', Math.max(1, Math.round(CR.xpOwed / 25)));
    S.today.theo += CR.xpOwed * BAL.compEdge.cr;
    S.wash.owe = Math.max(0, S.wash.owe - CR.xpOwed);
  }
  CR.xpOwed = 0;
  const a = 1 + crand(6),
    b = 1 + crand(6);
  CR.roll = { t0: performance.now(), a, b };
  CR.msg = 'Dice are out...';
  tblBar();
  setTimeout(crResolve, 1150);
}
function crResolve() {
  if (!CR || !CR.roll) return;
  const { a, b } = CR.roll;
  const s = a + b;
  CR.dice = [a, b];
  CR.roll = null;
  CR.log.unshift(s);
  CR.log = CR.log.slice(0, 20);
  CR.shooter.rolls++;
  let win = 0,
    lose = 0,
    big = false; // a single bet came back 25x or more (the board's "big win")
  const out = [];
  const pay = (amt, stake, label) => {
    S.chips += amt + stake;
    win += amt;
    out.push(`${label} +${fmt(amt)}`);
  };
  const lost = (amt, label) => {
    if (amt) {
      lose += amt;
    }
  };
  // one-roll bets: a win pays and the bet stays up; a loss re-bets automatically if "keep" is on
  const oneRoll = (amt, hit, mult, label, set) => {
    if (!amt) return;
    if (hit) {
      pay(amt * mult, 0, label);
      if (mult + 1 >= 25) big = true;
    } else {
      lost(amt);
      if (CR.keepProps && S.chips >= amt) {
        crWager(amt);
      } else set(0);
    }
  };
  oneRoll(
    CR.field,
    [2, 3, 4, 9, 10, 11, 12].includes(s),
    s === 2 ? 2 : s === 12 ? 3 : 1,
    'Field',
    (v) => (CR.field = v),
  );
  for (const p of CPROPS)
    oneRoll(
      CR.props[p.k] || 0,
      p.hit(a, b, s),
      p.pay,
      p.l.split(' ').slice(0, 2).join(' '),
      (v) => (CR.props[p.k] = v),
    );
  // hardways
  for (const h of CHARD) {
    const v = CR.hard[h.k];
    if (!v) continue;
    if (s === 7) {
      lost(v);
      CR.hard[h.k] = 0;
    } else if (s === h.n) {
      if (a === b) pay(v * h.pay, 0, `Hard ${h.n}`);
      else {
        lost(v);
        CR.hard[h.k] = 0;
      }
    }
  }
  // come bets on a number work on every roll, the come-out included: 7 loses them, their number wins
  for (const n in CR.comeP) {
    const v = CR.comeP[n];
    if (!v) continue;
    if (s === 7) {
      lost(v);
      delete CR.comeP[n];
    } else if (+n === s) {
      pay(v, v, `Come ${n}`);
      delete CR.comeP[n];
    }
  }
  if (CR.come) {
    if (s === 7) pay(CR.come, CR.come, 'Come');
    else {
      CR.comeP[s] = (CR.comeP[s] || 0) + CR.come;
    }
    CR.come = 0;
  }
  // place
  if (CR.point) {
    for (const n of CPN) {
      const v = CR.place[n];
      if (!v) continue;
      if (s === 7) {
        lost(v);
        CR.place[n] = 0;
      } else if (n === s) pay(Math.floor(v * CPLACE[n]), 0, `Place ${n}`);
    }
  }
  // pass line
  let note = '';
  if (!CR.point) {
    if (s === 7) {
      if (CR.pass) pay(CR.pass, 0, 'Pass');
      note = 'Seven on the come-out. Pass wins.';
    } else {
      CR.point = s;
      note = `The point is ${s}.`;
    }
  } else if (s === CR.point) {
    if (CR.pass) {
      pay(CR.pass, 0, 'Pass');
    }
    if (CR.odds) {
      pay(Math.floor(CR.odds * CTRUE[s]), CR.odds, 'Odds');
      CR.odds = 0;
    }
    CR.shooter.pts++;
    if (!CR.firePts.includes(s)) CR.firePts.push(s);
    note = `Winner! Point ${s} made. ${CR.firePts.length >= 3 ? 'The shooter is hot. ' : ''}`;
    CR.point = null;
  } else if (s === 7) {
    lost(CR.pass + CR.odds);
    note = 'Seven out. Line away.';
    if (CR.fire) {
      const f = CR.firePts.length;
      const m = f >= 6 ? 999 : f === 5 ? 249 : f === 4 ? 24 : 0;
      if (m) pay(CR.fire * m, CR.fire, 'FIRE BET');
      if (m + 1 >= 25) big = true;
      else lost(CR.fire);
      CR.fire = 0;
    }
    CR.bestShooter = Math.max(CR.bestShooter, CR.shooter.rolls);
    if (CR.shooter.rolls >= 15) toast(`That shooter rolled ${CR.shooter.rolls} times!`, 'lvl');
    CR.pass = 0;
    CR.odds = 0;
    CR.point = null;
    CR.firePts = [];
    CR.shooter = { rolls: 0, pts: 0 };
  } else note = `${s}. Point is still ${CR.point}.`;
  if (win > 0) S.stats.chipsWon += win;
  const net = win - lose;
  CR.sess += net;
  if (net > 0) CR.streak = CR.streak > 0 ? CR.streak + 1 : 1;
  else if (net < 0) CR.streak = CR.streak < 0 ? CR.streak - 1 : -1;
  if (big) S.stats.jackpots++;
  CR.result = { s, net, t0: performance.now(), out };
  CR.msg = `${note} ${out.length ? out.join(' · ') : ''}`.trim();
  tblBar();
}
// Bets that can't come down until they resolve: the pass line on a point, come bets on a number,
// and a fire bet once its shooter has rolled. While any is up you stay at the table.
function crContract() {
  if (CR.point && CR.pass) return 'Your pass bet is working. Finish the point first.';
  if (Object.values(CR.comeP).some(Boolean)) return 'Your come bets are working. Roll them out first.';
  if (CR.fire && CR.shooter.rolls > 0) return 'Your fire bet rides until this shooter sevens out.';
  return '';
}
// Leave the table: anything still up that can come down goes back to your chips first
function crLeave() {
  if (CR.roll) return;
  const why = crContract();
  if (why) return toast(why);
  crPullAll();
  tblClose();
}
function crKey(k) {
  if (k === 'escape') return crLeave();
  if (CR.roll) return;
  if (k === ' ' || k === 'enter') crRollStart();
  const m = { 1: 1, 2: 5, 3: 25, 4: 100, 5: 500 };
  if (m[k]) {
    CR.chip = m[k];
    tblBar();
  }
  if (k === 'o') crMaxOdds();
  if (k === 'p') crPress();
  if (k === 'a') crAcross();
  if (k === 'd') crPullAll();
}
function crBarHTML() {
  const acts = [];
  const btn = (l, f, dis, main, kb) => {
    acts.push(f);
    return `<button data-t="${acts.length - 1}" class="tb${main ? ' main' : ''}" ${dis ? 'disabled' : ''}>${l}${kb ? `<kbd>${kb}</kbd>` : ''}</button>`;
  };
  const r = !!CR.roll;
  let mid = [1, 5, 25, 100, 500]
    .map((v, i) =>
      btn(
        `$${v}`,
        () => {
          CR.chip = v;
          tblBar();
        },
        r,
        CR.chip === v,
        String(i + 1),
      ),
    )
    .join('');
  mid +=
    btn('Max odds', crMaxOdds, r || !CR.point || !CR.pass || CR.odds >= CR.pass * 5, false, 'O') +
    btn('Across', crAcross, r, false, 'A') +
    btn('Press', crPress, r || !Object.values(CR.place).some(Boolean), false, 'P') +
    btn('Pull all', crPullAll, r || !crPullable(), false, 'D') +
    btn(`Roll`, crRollStart, r || !crOnTable(), true, 'Space');
  const st =
    CR.streak > 0
      ? `<b style="color:#ffd77a">${CR.streak} winning rolls</b>`
      : CR.streak < 0
        ? `${-CR.streak} cold rolls`
        : 'Even';
  const html = `<div class="tl"><div class="tt">Crapless craps</div><div class="ts">${CR.msg}</div></div><div class="tm">${mid}</div>
   <div class="tr"><div class="tt">Chips ${fmt(S.chips)} · In action ${fmt(crOnTable())}</div><div class="ts">${st} · shooter ${CR.shooter.rolls} rolls · session ${CR.sess >= 0 ? '+' : ''}${fmt(CR.sess)}</div></div>
   ${r || crContract() ? '' : `<button data-t="${acts.push(crLeave) - 1}" class="tx" title="Leave table">✕</button>`}`;
  return { html, acts };
}
function drawDie(x, X, Y, v, sz, rot = 0) {
  x.save();
  x.translate(X, Y);
  x.rotate(rot);
  tpx(x, -sz / 2 - 3, -sz / 2 - 3, sz + 6, sz + 6, '#140c14');
  tpx(x, -sz / 2, -sz / 2, sz, sz, '#c8302a');
  tpx(x, -sz / 2, -sz / 2, sz, 4, '#e8504a');
  const d = sz * 0.28,
    pp = [
      [],
      [[0, 0]],
      [
        [-1, -1],
        [1, 1],
      ],
      [
        [-1, -1],
        [0, 0],
        [1, 1],
      ],
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ],
      [
        [-1, -1],
        [1, -1],
        [0, 0],
        [-1, 1],
        [1, 1],
      ],
      [
        [-1, -1],
        [1, -1],
        [-1, 0],
        [1, 0],
        [-1, 1],
        [1, 1],
      ],
    ][v];
  x.fillStyle = '#fbf6ea';
  for (const [i, j] of pp) {
    x.beginPath();
    x.arc(i * d, j * d, sz * 0.09, 0, 7);
    x.fill();
  }
  x.restore();
}
function crDrawScene(x, now) {
  tpx(x, 0, 0, TW, TH, '#0b060e');
  tpx(x, 6, 6, TW - 12, TH - 12, '#3a2010');
  tpx(x, 14, 14, TW - 28, TH - 28, '#7a4a24');
  tpx(x, 22, 22, TW - 44, TH - 44, '#1a5a34');
  x.fillStyle = '#22683e';
  for (let j = 28; j < TH - 26; j += 15)
    for (let i = 28 + (j % 30 ? 0 : 7); i < TW - 26; i += 15) x.fillRect(i, j, 3, 3);
  const line = '#f3e6b8',
    gold = '#e8c86a';
  const box = (X, Y, W, H) => {
    x.strokeStyle = line;
    x.lineWidth = 2;
    x.strokeRect(X, Y, W, H);
  };
  const hov = TB.mouse && !CR.roll ? crZone(TB.mouse[0], TB.mouse[1]) : null;
  const hl = (X, Y, W, H, on) => {
    if (on) {
      x.fillStyle = 'rgba(255,215,122,.16)';
      x.fillRect(X, Y, W, H);
    }
  };
  // place numbers
  CPN.forEach((n, i) => {
    const X = CRX + i * CBOX;
    hl(X, 58, CBOX, 82, hov && hov.k === 'place' && hov.n === n);
    box(X, 58, CBOX, 82);
    tText(
      x,
      String(n),
      X + CBOX / 2,
      92,
      30,
      [4, 5, 6, 8, 9, 10].includes(n) ? line : gold,
      'center',
      'Nunito',
      900,
    );
    tText(
      x,
      CPLACE[n] === 7 / 6
        ? '7:6'
        : CPLACE[n] === 5.5
          ? '11:2'
          : CPLACE[n] === 2.75
            ? '11:4'
            : CPLACE[n] === 1.8
              ? '9:5'
              : '7:5',
      X + CBOX / 2,
      122,
      11,
      '#cfe8d0',
      'center',
      'Nunito',
      800,
    );
    if (CR.point === n) {
      x.fillStyle = '#140c14';
      x.beginPath();
      x.arc(X + CBOX / 2, 70, 12, 0, 7);
      x.fill();
      x.fillStyle = '#fbf6ea';
      x.beginPath();
      x.arc(X + CBOX / 2, 70, 10, 0, 7);
      x.fill();
      tText(x, 'ON', X + CBOX / 2, 70, 9, '#140c14');
    }
    if (CR.place[n]) drawChipStack(x, X + CBOX / 2, 132, CR.place[n], 0.7);
    if (CR.comeP[n]) drawChipStack(x, X + 16, 108, CR.comeP[n], 0.6);
  });
  if (!CR.point) {
    x.fillStyle = '#140c14';
    x.beginPath();
    x.arc(CRX - 26, 80, 14, 0, 7);
    x.fill();
    x.fillStyle = '#1a1418';
    x.beginPath();
    x.arc(CRX - 26, 80, 12, 0, 7);
    x.fill();
    tText(x, 'OFF', CRX - 26, 80, 9, '#fbf6ea');
  }
  hl(CRX, 144, CRW, 48, hov && hov.k === 'come');
  box(CRX, 144, CRW, 48);
  tText(x, 'COME', CRX + CRW / 2, 168, 28, '#c8302a', 'center', 'Nunito', 900);
  if (CR.come) drawChipStack(x, CRX + CRW / 2 + 90, 172, CR.come, 0.8);
  hl(CRX, 196, CRW, 54, hov && hov.k === 'field');
  box(CRX, 196, CRW, 54);
  tText(x, 'FIELD', CRX + 70, 223, 24, gold, 'center', 'Pixelify Sans', 700);
  tText(x, '2   3   4   9   10   11   12', CRX + CRW / 2 + 40, 218, 20, line, 'center', 'Nunito', 900);
  tText(x, '2 PAYS DOUBLE · 12 PAYS TRIPLE', CRX + CRW / 2 + 40, 239, 11, '#cfe8d0', 'center', 'Nunito', 800);
  if (CR.field) drawChipStack(x, CRX + CRW - 40, 232, CR.field, 0.8);
  hl(CRX, 254, CRW, 42, hov && hov.k === 'pass');
  box(CRX, 254, CRW, 42);
  tText(x, 'PASS LINE', CRX + CRW / 2, 275, 26, line, 'center', 'Pixelify Sans', 700);
  if (CR.pass) drawChipStack(x, CRX + CRW / 2 - 130, 282, CR.pass, 0.8);
  hl(CRX, 298, CRW, 32, hov && hov.k === 'odds');
  x.setLineDash([6, 4]);
  box(CRX, 298, CRW, 32);
  x.setLineDash([]);
  tText(x, 'PASS ODDS · TRUE ODDS · 5X', CRX + CRW / 2, 314, 13, '#cfe8d0', 'center', 'Nunito', 800);
  if (CR.odds) drawChipStack(x, CRX + CRW / 2 - 130, 320, CR.odds, 0.75);
  // hardways + props
  tText(x, 'HARDWAYS', 885, 50, 11, gold, 'center', 'Nunito', 900);
  CHARD.forEach((h, i) => {
    const X = 826 + (i % 2) * 59,
      Y = 58 + Math.floor(i / 2) * 56;
    hl(X, Y, 59, 56, hov && hov.k === 'hard' && hov.h.k === h.k);
    box(X, Y, 59, 56);
    drawDie(x, X + 18, Y + 22, h.n / 2, 16);
    drawDie(x, X + 40, Y + 22, h.n / 2, 16);
    tText(x, `${h.pay}:1`, X + 29, Y + 46, 11, line);
    if (CR.hard[h.k]) drawChipStack(x, X + 48, Y + 48, CR.hard[h.k], 0.55);
  });
  CPROPS.forEach((p, i) => {
    const Y = 174 + i * 31.2;
    hl(826, Y, 118, 31, hov && hov.k === 'prop' && hov.p.k === p.k);
    box(826, Y, 118, 31);
    tText(x, p.l.replace(' 2·3·12', ''), 836, Y + 16, 11, i === 0 ? '#ff7a6a' : line, 'left', 'Nunito', 900);
    tText(x, `${p.pay}:1`, 936, Y + 16, 11, gold, 'right', 'Nunito', 900);
    if (CR.props[p.k]) drawChipStack(x, 905, Y + 20, CR.props[p.k], 0.5);
  });
  // fire bet
  hl(16, 58, 120, 112, hov && hov.k === 'fire');
  box(16, 58, 120, 112);
  tText(x, 'FIRE BET', 76, 74, 16, '#ff9a4a', 'center', 'Pixelify Sans', 700);
  [
    [4, '24:1'],
    [5, '249:1'],
    [6, '999:1'],
  ].forEach(([n, p], i) => tText(x, `${n} pts ${p}`, 76, 96 + i * 16, 11, line, 'center', 'Nunito', 800));
  CR.firePts.forEach((n, i) => {
    const X = 26 + (i % 5) * 22,
      Y = 150 + Math.floor(i / 5) * 14;
    x.fillStyle = `rgba(255,${120 + 40 * Math.sin(now / 150 + i)},40,1)`;
    x.beginPath();
    x.arc(X + 8, Y, 8, 0, 7);
    x.fill();
    tText(x, String(n), X + 8, Y + 1, 9, '#140c14');
  });
  if (CR.fire) drawChipStack(x, 116, 150, CR.fire, 0.55);
  // throw area
  tpx(x, 22, 338, TW - 44, 150, '#164e2e');
  tText(x, 'History', 40, 352, 12, gold, 'left', 'Nunito', 900);
  CR.log
    .slice(0, 18)
    .forEach((n, i) =>
      tText(x, String(n), 110 + i * 30, 352, 15, n === 7 ? '#ff7a6a' : '#fbf2dc', 'center', 'Nunito', 900),
    );
  let a = CR.dice[0],
    b = CR.dice[1],
    X1 = 440,
    X2 = 520,
    Y = 420,
    r1 = 0.2,
    r2 = -0.15;
  if (CR.roll) {
    const t = Math.min(1, (now - CR.roll.t0) / 1100);
    const e = 1 - Math.pow(1 - t, 2);
    X1 = 60 + 380 * e;
    X2 = 90 + 430 * e;
    Y = 470 - Math.abs(Math.sin(t * Math.PI * 3)) * 60 * (1 - t);
    r1 = t * 14;
    r2 = -t * 12;
    if (t < 0.92) {
      a = 1 + Math.floor((now / 60) % 6);
      b = 1 + Math.floor((now / 70 + 3) % 6);
    } else {
      a = CR.roll.a;
      b = CR.roll.b;
    }
  }
  drawDie(x, X1, Y, a, 44, r1);
  drawDie(x, X2, Y + 8, b, 44, r2);
  if (!CR.roll && CR.result && now - CR.result.t0 < 2500) {
    const t = Math.min(1, (now - CR.result.t0) / 200);
    x.globalAlpha = t;
    tText(
      x,
      String(CR.result.s),
      640,
      420,
      46,
      CR.result.s === 7 ? '#ff7a6a' : '#ffd77a',
      'center',
      'Pixelify Sans',
      700,
      ['#140c14', 8],
    );
    if (CR.result.net)
      tText(
        x,
        CR.result.net > 0 ? `+${fmt(CR.result.net)}` : `−${fmt(-CR.result.net)}`,
        760,
        420,
        26,
        CR.result.net > 0 ? '#7ae86a' : '#ff9a8a',
        'center',
        'Pixelify Sans',
        700,
        ['#140c14', 6],
      );
    x.globalAlpha = 1;
  }
  tText(
    x,
    `Shooter: ${CR.shooter.rolls} rolls · ${CR.shooter.pts} points`,
    TW - 40,
    472,
    13,
    '#cfe8d0',
    'right',
    'Nunito',
    800,
  );
  if (CR.firePts.length >= 3 || CR.shooter.rolls >= 10)
    tText(x, 'HOT SHOOTER', TW - 40, 452, 16, '#ff9a4a', 'right', 'Pixelify Sans', 700, ['#140c14', 5]);
  if (hov) tblHoverLabel(x, hov.l);
  // The fine print is too small to read on a phone; the bar's messages cover it there
  if (!PHONE)
    tText(
      x,
      tw(
        'Crapless: 7 wins on the come-out, any other number is the point · Click to bet, right-click to take down · One-roll bets stay up and re-bet themselves',
      ),
      TW / 2,
      TH - 14,
      10,
      '#cfe8d0',
      'center',
      'Nunito',
      700,
    );
}
