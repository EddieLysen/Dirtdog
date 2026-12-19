'use strict';
// ---------- FISHING ----------
let fishing = null;
function startFishing(w) {
  sfx('splash');
  if (!useEnergy(2)) return;
  const bt = baitPick();
  if (bt) removeItem(bt, 1);
  const bait = !!bt;
  const dx = w.x - S.px,
    dy = w.y - S.py,
    l = Math.hypot(dx, dy) || 1;
  let bx = S.px + (dx / l) * 40,
    by = S.py + (dy / l) * 40;
  if (![7, 11].includes(at(Math.floor(bx / T), Math.floor(by / T)))) {
    bx = w.x;
    by = w.y;
  }
  S.dir = Math.abs(dx) > Math.abs(dy) ? 'side' : dy < 0 ? 'up' : 'down';
  S.face = dx < 0 ? -1 : 1;
  const sp = spotAt(bx, by);
  fishing = {
    phase: 'wait',
    bait: bt,
    spot: sp,
    t:
      (1.5 + rnd('fishing') * 4) *
      (bait ? 0.5 : 1) *
      (sp ? 0.5 : 1) *
      (S.gear.rod ? 0.8 : 1) *
      (hasT('t_lure') ? 0.5 : 1) *
      (hasT('t_hook') ? 0.75 : 1),
    bx,
    by,
    pool: w.pool,
  };
}
function pickFish(poolName, bt, sp) {
  const h = S.min / 60,
    night = h >= 19 || h < 6,
    day = !night,
    lv = lvl('fish');
  const rod = RODS[S.gear.rod || 0];
  // your very first catch is always something your rod can land
  const first = stt('fished') < 1;
  if (!first && rnd('fishing') < Math.max(0.02, 0.12 - lv * 0.01 - (S.gear.rod || 0) * 0.015))
    return { trash: pick(['trash_can', 'trash_boot', 'driftwood']) };
  const all = FISH.filter(
    (f) =>
      f.pool.includes(poolName || 'ocean') &&
      (!f.night || night) &&
      (!f.day || day) &&
      (!f.rain || S.rain) &&
      (!f.minLv || lv >= f.minLv),
  );
  const pool = all.filter((f) => f.diff <= rod.tier);
  const big = all.filter((f) => f.diff > rod.tier);
  if (!first && pool.length && big.length && rnd('fishing') < (0.07 * big.length) / (1 + big.length * 0.5))
    return { snap: pick(big) };
  const rare =
    (lv >= 3 ? 1.8 : 1) * (hasT('t_foot') ? 2 : 1) * (hasT('t_hat') ? 1.4 : 1) * rod.luck * (sp ? 2 : 1);
  const W = pool.map(
    (f) =>
      seasonFishMult(f) *
      f.w *
      (f.diff >= 3 ? rare : f.diff <= 1 ? Math.max(0.4, 1 - (S.gear.rod || 0) * 0.15) : 1) *
      baitMult(bt, f),
  );
  let r = rnd('fishing') * W.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= W[i];
    if (r < 0) return pool[i];
  }
  return pool[0];
}
function fishPress() {
  if (!fishing) return;
  if (fishing.phase === 'wait') {
    endFishing('You reel in. Nothing.');
    return;
  }
  if (fishing.phase === 'bite') {
    const f = pickFish(fishing.pool, fishing.bait, fishing.spot);
    if (f.trash) {
      giveItem(f.trash, 1);
      endFishing(`You pulled up a ${ITEMS[f.trash].name}.`);
      gainXP('fish', 1);
      return;
    }
    if (f.snap) {
      endFishing(
        `Something ${'★'.repeat(f.snap.diff)} huge hit the line and snapped it clean. Your ${RODS[S.gear.rod || 0].name} only holds ${'★'.repeat(RODS[S.gear.rod || 0].tier)} fish.`,
      );
      return;
    }
    const rod = RODS[S.gear.rod || 0],
      H = 100,
      barH = Math.max(14, 24 + lvl('fish') * 1.1 + rod.bar + (hasT('t_hook') ? 3 : 0) - (f.diff - 1) * 1.2);
    const tr = rnd('fishing') < 0.16 * (hasT('t_foot') ? 1.5 : 1) * (hasT('t_hat') ? 1.3 : 1);
    setTimeout(() => {
      if (fishing && fishing.phase === 'game') toast(`Something on the line ${BEH_TXT[fishBeh(f)]}...`);
    }, 10);
    fishing = {
      ...fishing,
      phase: 'game',
      fish: f,
      beh: fishBeh(f),
      H,
      barH,
      bp: 0,
      bv: 0,
      fy: H * 0.3,
      fv: 0,
      ft: H * 0.5,
      fnext: 0.8,
      prog: f.diff >= 5 ? 0.25 : 0.3,
      t: 0,
      perfect: true,
      ten: 0,
      line: rod.line,
      tr: tr
        ? { at: 1 + rnd('fishing') * 2.5, y: 15 + rnd('fishing') * (H - 30), p: 0, got: false, on: false }
        : null,
    };
  }
}
function endFishing(msg) {
  fishing = null;
  if (msg) toast(msg);
}
function updateFishing(dt) {
  const F = fishing;
  if (F.phase === 'wait') {
    F.t -= dt;
    if (F.t <= 0) {
      F.phase = 'bite';
      F.t = 1.0;
    }
    return;
  }
  if (F.phase === 'bite' && !F.hinted) {
    F.hinted = true;
  }
  if (F.phase === 'bite') {
    F.t -= dt;
    if (F.t <= 0) endFishing('It got away. Press E faster when you see the !');
    return;
  }
  if (F.phase === 'game') {
    const hold = holdInput(),
      f = F.fish,
      d = f.diff,
      dm = d <= 5 ? d : 5 + (d - 5) * 0.12;
    F.t += dt;
    // bar: smooth lift vs gravity with drag
    F.bv += (hold ? 420 : -360) * dt;
    F.bv -= F.bv * 1.2 * dt;
    F.bv = clamp(F.bv, -160, 160);
    F.bp += F.bv * dt;
    if (F.bp < 0) {
      F.bp = 0;
      F.bv = F.bv < -40 ? -F.bv * 0.25 : 0;
    }
    if (F.bp > F.H - F.barH) {
      F.bp = F.H - F.barH;
      F.bv = Math.min(0, F.bv);
    }
    // fish: picks a new spot now and then, swims there smoothly (harder fish dart more)
    F.fnext -= dt;
    if (F.fnext <= 0) {
      const B = F.beh;
      let span = F.H * (0.3 + dm * 0.1) * (B === 'darter' ? 1.25 : B === 'smooth' ? 0.8 : 1);
      F.ft = clamp(F.fy + (rnd('fishing') - 0.5) * 2 * span, 4, F.H - 4);
      if (B === 'sinker')
        F.ft =
          rnd('fishing') < 0.2 ? F.H * (0.5 + rnd('fishing') * 0.4) : F.H * (0.05 + rnd('fishing') * 0.4);
      if (B === 'floater')
        F.ft =
          rnd('fishing') < 0.2 ? F.H * (0.05 + rnd('fishing') * 0.25) : F.H * (0.55 + rnd('fishing') * 0.4);
      F.fnext = (1.3 - dm * 0.13) * (0.6 + rnd('fishing') * 0.8) * (B === 'darter' ? 0.65 : 1);
    }
    const k = 6 + dm * 2;
    F.fv += (F.ft - F.fy) * k * dt - F.fv * 3 * dt;
    F.fv = clamp(F.fv, -(40 + dm * 12), 40 + dm * 12);
    F.fy = clamp(F.fy + F.fv * dt, 0, F.H);
    const inside = F.fy >= F.bp - 2 && F.fy <= F.bp + F.barH + 2;
    if (!inside && F.t > 0.6) F.perfect = false;
    F.prog += (inside ? 0.3 * (1 - (d - 1) * 0.05) : -(0.13 + d * 0.025)) * dt;
    if (d >= 4) {
      if (hold && F.fv < -30) F.ten += (((d - 3) * 0.3) / F.line) * dt;
      else F.ten -= 0.55 * dt;
      F.ten = clamp(F.ten, 0, 1);
      if (F.ten >= 1) {
        endFishing(`SNAP! The ${f.name} ran and broke your line. Ease off when the line turns red.`);
        S.stats.snaps = (S.stats.snaps || 0) + 1;
        return;
      }
    }
    // treasure
    const T2 = F.tr;
    if (T2 && !T2.got && F.t >= T2.at) {
      T2.on = true;
      const over = T2.y >= F.bp && T2.y <= F.bp + F.barH;
      T2.p = clamp(T2.p + (over ? 0.55 : -0.15) * dt, 0, 1);
      if (T2.p >= 1) {
        T2.got = true;
        T2.on = false;
        toast('Treasure hooked! Land the fish to keep it.', 'good');
      }
    }
    if (F.prog >= 1) {
      if (F.spot) {
        F.spot.left--;
        if (F.spot.left <= 0)
          setTimeout(() => toast('The fish here scattered. Look for bubbles somewhere else.'), 900);
      }
      const id = 'fish_' + f.id,
        leg = LEGENDS.includes(f.id),
        pl = F.pool || 'ocean';
      giveItem(id, 1);
      if (!leg && lvl('fish') >= 4 && rnd('fishing') < 0.1) {
        giveItem(id, 1);
        S.stats.fished++;
        setTimeout(() => toast('Double catch! A second one came up with it.', 'good'), 400);
      }
      S.stats.fished++;
      if (rnd('fishing') < 0.04) giveCrate('common', 'It came up on your line.');
      famFishHook();
      S.stats.fishIn[pl] = (S.stats.fishIn[pl] || 0) + 1;
      const nw = !S.stats.species[f.id];
      S.stats.species[f.id] = (S.stats.species[f.id] || 0) + 1;
      // size + records
      const r = rnd('fishing'),
        tier = F.perfect
          ? Math.min(3, r < 0.55 ? 1 : r < 0.88 ? 2 : 3)
          : r < 0.35
            ? 0
            : r < 0.8
              ? 1
              : r < 0.94
                ? 2
                : 3;
      const SZ = ['Small', 'Average', 'Big', 'Trophy'];
      const wt = +(
        (f.len || 10) *
        0.09 *
        (0.55 + tier * 0.32 + rnd('fishing') * 0.25) *
        (leg ? 6 : 1)
      ).toFixed(1);
      S.fishRec = S.fishRec || {};
      const rec = !S.fishRec[f.id] || wt > S.fishRec[f.id];
      if (rec) S.fishRec[f.id] = wt;
      let xp =
        (5 + d * 4 + (leg ? 100 : 0)) * (F.perfect ? 1.5 : 1) * (tier === 3 ? 2 : tier === 2 ? 1.4 : 1);
      gainXP('fish', Math.round(xp));
      if (leg) S.cred += 2;
      let extra = [];
      if (F.perfect) {
        S.stats.perfectFish = (S.stats.perfectFish || 0) + 1;
        extra.push('Perfect catch! +50% XP');
      }
      if (tier === 3) {
        const b = Math.round(ITEMS[id].p * 2 * fishChMult());
        S.dirty += b;
        led('fish', b);
        S.stats.trophies = (S.stats.trophies || 0) + 1;
        extra.push(`Trophy! Sterling pays ${fmt(b)} for the photo`);
      }
      if (T2 && T2.got) extra.push('Treasure: ' + fishTreasure());
      endFishing(
        `Caught a ${SZ[tier]} ${f.name} (${wt} lb)!` +
          (rec && S.stats.species[f.id] > 1 ? ' New personal record!' : '') +
          (nw ? ' New species!' : '') +
          (leg ? ' A LEGEND! +2 Cred' : ''),
      );
      extra.forEach((m, i) => setTimeout(() => toast(m, 'good'), 500 + i * 500));
    } else if (F.prog <= 0)
      endFishing(`The ${f.name} broke free.${T2 && T2.got ? ' The treasure sank with it.' : ''}`);
  }
}
function fishTreasure() {
  const r = rnd('fishing');
  if (r < 0.3) {
    const n = 5 + Math.floor(rnd('fishing') * 6);
    giveItem('bait', n);
    return `${n} bait`;
  }
  if (r < 0.55) {
    const c = 40 + Math.floor(rnd('fishing') * 160);
    S.dirty += c;
    return `a soggy wallet with ${fmt(c)}`;
  }
  if (r < 0.72) {
    giveItem('fert', 2);
    return '2 bags of fertilizer';
  }
  if (r < 0.92) {
    const id = pick(['l_watch', 'l_ring', 'l_coin', 'l_phone']);
    giveItem(id, 1);
    return `a ${ITEMS[id].name}`;
  }
  const c = 300 + Math.floor(rnd('fishing') * 500);
  S.clean += c;
  S.stats.chests = (S.stats.chests || 0) + 1;
  return `an old lockbox with ${fmt(c)} in clean bills`;
}
function drawFishing(ox, oy) {
  const F = fishing,
    px = S.px - ox,
    py = S.py - oy;
  // line & bobber
  const tipx = px + (S.dir === 'side' ? S.face * 10 : 4),
    tipy = py - 20;
  const bx = F.bx - ox,
    by =
      F.by - oy + (F.phase === 'bite' ? Math.round(Math.sin(anim * 30) * 2) : Math.round(Math.sin(anim * 3)));
  vx.strokeStyle = 'rgba(240,240,240,.8)';
  vx.lineWidth = 1;
  vx.beginPath();
  vx.moveTo(tipx, tipy);
  vx.quadraticCurveTo((tipx + bx) / 2, Math.max(tipy, by) + 8, bx, by);
  vx.stroke();
  vx.fillStyle = '#140c14';
  vx.fillRect(Math.round(bx) - 2, Math.round(by) - 2, 5, 5);
  vx.fillStyle = '#e83a3a';
  vx.fillRect(Math.round(bx) - 1, Math.round(by) - 1, 3, 2);
  vx.fillStyle = '#fff';
  vx.fillRect(Math.round(bx) - 1, Math.round(by) + 1, 3, 1);
  vx.fillStyle = 'rgba(200,230,255,.5)';
  vx.fillRect(Math.round(bx) - 4, Math.round(by) + 3, 9, 1);
  if (F.phase === 'bite') bubble(px, py - 44, '!', '#e03a3a');
  if (F.phase === 'game') {
    // On a phone the meter sits left of the player (the buttons are on the right) and, if it's taller than
    // the room between the status strip and the bottom controls, it's drawn smaller. Only the picture
    // shrinks: the bar, the fish and their speeds are the same game.
    const x = Math.round(TOUCH ? px - 52 : px + 22),
      y = Math.round(py - F.H - 10),
      top = Math.ceil((TOUCH ? 58 : 8) / SCALE) + 1,
      room = TOUCH ? (innerHeight - 58 - 96) / SCALE : 1e9,
      k = Math.min(1, room / (F.H + 26));
    vx.save();
    vx.translate(x, Math.max(top, k < 1 ? top : y - 14));
    vx.scale(k, k);
    vx.translate(-x, -(y - 14));
    vx.fillStyle = '#140c14';
    vx.fillRect(x - 3, y - 3, 34, F.H + 6);
    vx.fillStyle = '#c9935a';
    vx.fillRect(x - 2, y - 2, 32, F.H + 4);
    vx.fillStyle = '#3a6a98';
    vx.fillRect(x, y, 18, F.H);
    for (let k = 0; k < F.H; k += 8) vx.fillRect(x, y + k, 18, 1);
    vx.fillStyle = '#2a5a88';
    for (let k = 4; k < F.H; k += 8) vx.fillRect(x, y + k, 18, 1);
    const bTop = y + F.H - F.bp - F.barH;
    vx.fillStyle = '#5ad05a';
    vx.fillRect(x + 1, bTop, 16, F.barH);
    vx.fillStyle = '#8af08a';
    vx.fillRect(x + 1, bTop, 16, 2);
    vx.fillStyle = '#3aa03a';
    vx.fillRect(x + 1, bTop + F.barH - 2, 16, 2);
    const fyy = y + F.H - F.fy;
    const f = F.fish;
    vx.fillStyle = '#140c14';
    vx.fillRect(x + 3, fyy - 4, 12, 8);
    vx.fillStyle = f.c[0];
    vx.fillRect(x + 4, fyy - 3, 9, 6);
    vx.fillStyle = f.c[1];
    vx.fillRect(x + 5, fyy, 7, 2);
    vx.fillStyle = f.c[2];
    vx.fillRect(x + 2, fyy - 2, 2, 4);
    vx.fillStyle = '#fff';
    vx.fillRect(x + 11, fyy - 2, 1, 1);
    if (F.tr && F.tr.on) {
      const ty = Math.round(y + F.H - F.tr.y);
      vx.fillStyle = '#140c14';
      vx.fillRect(x + 4, ty - 4, 10, 8);
      vx.fillStyle = '#a8703a';
      vx.fillRect(x + 5, ty - 3, 8, 6);
      vx.fillStyle = '#e8c040';
      vx.fillRect(x + 5, ty - 1, 8, 1);
      vx.fillRect(x + 8, ty - 1, 2, 3);
      vx.fillStyle = '#c9935a';
      vx.fillRect(x - 10, y - 1, 7, F.H + 2);
      vx.fillStyle = '#140c14';
      vx.fillRect(x - 9, y, 5, F.H);
      const tp = Math.round(F.H * F.tr.p);
      vx.fillStyle = '#e8c040';
      vx.fillRect(x - 8, y + F.H - tp, 3, tp);
    }
    if (F.perfect && F.t > 0.6) {
      vx.fillStyle = '#ffe08a';
      vx.fillRect(x + 21, y - 6, 6, 3);
    }
    vx.fillStyle = '#140c14';
    vx.fillRect(x - 3, y - 14, 34, 7);
    vx.fillStyle = '#f3ead8';
    vx.fillRect(x - 2, y - 13, 32, 5);
    vx.fillStyle = f.exotic || LEGENDS.includes(f.id) ? '#c040e0' : '#e8a020';
    for (let i = 0; i < f.diff; i++) vx.fillRect(x - 1 + i * 4.4, y - 12, 3, 3);
    if (f.diff >= 4) {
      const tw = Math.round(30 * F.ten);
      vx.fillStyle = '#140c14';
      vx.fillRect(x - 3, y + F.H + 4, 34, 6);
      vx.fillStyle = '#3a2a2a';
      vx.fillRect(x - 2, y + F.H + 5, 32, 4);
      vx.fillStyle =
        F.ten > 0.7
          ? Math.floor(anim * 10) % 2
            ? '#ff3a2a'
            : '#ffe0d0'
          : F.ten > 0.4
            ? '#f0a040'
            : '#8ad06a';
      vx.fillRect(x - 1, y + F.H + 6, tw, 2);
    }
    vx.fillStyle = '#1a100c';
    vx.fillRect(x + 21, y, 6, F.H);
    const ph = Math.round(F.H * clamp(F.prog, 0, 1));
    vx.fillStyle = F.prog > 0.6 ? '#5ad05a' : F.prog > 0.3 ? '#f5c66a' : '#e05a3a';
    vx.fillRect(x + 22, y + F.H - ph, 4, ph);
    vx.restore();
  }
}
