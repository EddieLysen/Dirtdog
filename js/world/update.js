'use strict';
// ---------- UPDATE ----------
let last = performance.now(),
  stockAcc = 0,
  anim = 0,
  checkAcc = 0;
function dirOf(dx, dy) {
  return Math.abs(dx) > Math.abs(dy) ? 'side' : dy < 0 ? 'up' : 'down';
}
function update(dt) {
  anim += dt;
  const prevH = Math.floor(S.min / 60);
  S.min += dt / 0.35;
  if (marketOpen()) {
    stockAcc += dt;
    if (stockAcc > 3) {
      stockAcc = 0;
      stepStocks(3 / 0.35 / 1440);
      S.stats.portPeak = Math.max(S.stats.portPeak, portValue());
    }
  }
  if (S.min >= 24 * 60) S.min -= 24 * 60;
  if (Math.floor(S.min / 60) !== prevH) {
    S.heat = clamp(
      S.heat -
        0.6 *
          (hasT('t_ghost') ? 2 : 1) *
          (S.flags.ending === 'legit' ? 2 : 1) *
          (1 + trFx('heat') + wearFx('heat')),
      0,
      100,
    );
    maybeMugger();
    bedtimeWarn(Math.floor(S.min / 60));
  }
  // 2am ends the day. Anything between 2am and 6am counts, so a ride or a cook that jumps
  // the clock past 2:00 can't skip it. Only a bed of your own (or the family home) is a real
  // night; anywhere else you pass out and wake in the alley with lighter pockets.
  if (S.min >= 2 * 60 && S.min < 6 * 60 && !S._passed) {
    S._passed = true;
    closeModal();
    const d = INTERIORS[S.scene];
    endDay(S.scene !== 'town' && d && (d.bed || S.scene === 'home') ? S.scene : 'passout');
    return;
  }
  if (S.min >= 6 * 60) S._passed = false;
  if (S.heatFloor && S.day <= S.heatFloor.until) S.heat = Math.max(S.heat, S.heatFloor.min);
  checkAcc += dt;
  if (checkAcc > 0.5) {
    checkAcc = 0;
    checkQuests();
    checkChallenges();
    storyCheck();
    sideCheck();
    syncSide();
    expSync();
    hookTick();
    if (S.scene === 'town') {
      const d = districtAt(S.px, S.py);
      if (S._dist !== d.id) {
        S._dist = d.id;
        if (!S.visited[d.id]) {
          S.visited[d.id] = true;
          toast(`Discovered ${d.name} · ${d.sub}`, 'lvl');
          gainXP('hustle', 20);
        } else toast(`${d.name}`);
      }
    }
  }
  if (fishing) {
    updateFishing(dt);
    S.moving = false;
  } else {
    const mv = moveInput();
    let dx = mv.x,
      dy = mv.y;
    const driving = S.driving && S.scene === 'town' && myCar();
    const wantRun = !driving && runInput() && (dx || dy);
    if (wantRun && S.energy < 15 && !MV.tiredWarn) {
      MV.tiredWarn = true;
      toast('Too tired to run. Eat something or get some sleep.', 'bad');
    }
    if (!wantRun) MV.tiredWarn = false;
    MV.run = wantRun && S.energy >= 15;
    const base = driving
      ? 62 * myCar().spd * 1.45
      : 62 * (S.energy < 15 ? 0.6 : 1) * [1, 1.25, 1.45][S.gear.shoes || 0] * (MV.run ? 1.6 : 1) * runSpeed();
    // Keys give full speed in any direction; the touch stick can ask for less
    const l = Math.hypot(dx, dy) || 1,
      pace = Math.min(1, l),
      tvx = (dx / l) * base * pace,
      tvy = (dy / l) * base * pace,
      acc = dx || dy ? (driving ? 6 : 16) : driving ? 5 : 22;
    MV.vx += (tvx - MV.vx) * Math.min(1, dt * acc);
    MV.vy += (tvy - MV.vy) * Math.min(1, dt * acc);
    if (!(dx || dy) && Math.hypot(MV.vx, MV.vy) < 4) {
      MV.vx = 0;
      MV.vy = 0;
    }
    if (MV.vx || MV.vy) {
      const nx = S.px + MV.vx * dt,
        ny = S.py + MV.vy * dt;
      const ox0 = S.px,
        oy0 = S.py;
      if (boxFree(nx, S.py)) S.px = nx;
      else MV.vx *= 0.2;
      if (boxFree(S.px, ny)) S.py = ny;
      else MV.vy *= 0.2;
      if (dx) S.face = dx;
      if (dx || dy) {
        if (dx && dy) {
          if (!(S.dir === 'side' || S.dir === (dy < 0 ? 'up' : 'down'))) S.dir = 'side';
        } else S.dir = dirOf(dx, dy);
      }
      const mv = Math.hypot(S.px - ox0, S.py - oy0);
      S.wd = (S.wd || 0) + mv * (MV.run ? 0.8 : 1);
      S.moving = mv > 0.01;
      if (MV.run && S.moving) {
        S.energy = Math.max(0, S.energy - restCost(dt * 0.5) * (1 - petFx('run')) * (1 - wearFx('run')));
        MV.dust -= dt;
        if (MV.dust <= 0) {
          MV.dust = 0.09;
          MV.puffs.push({ x: S.px - (S.face || 1) * 4 + (rnd() - 0.5) * 4, y: S.py + 5, t: 0, sc: S.scene });
        }
      }
      if (S.moving && !driving) {
        MV.step += mv;
        if (MV.step > (MV.run ? 22 : 18)) {
          MV.step = 0;
          typeof sfx === 'function' && sfx('step');
        }
      }
    } else S.moving = false;
    if (S.scene !== 'town') {
      const d = INTERIORS[S.scene];
      if (S.py > d.h * T + 1) {
        leaveInside();
      }
    }
  }
  runTick(dt);
  S.px = clamp(S.px, 6, WW - 6);
  S.py = clamp(S.py, 6, WH - 6);
  // town npcs
  const h = S.min / 60,
    evening = h >= 16 || h < 3;
  // day one always has a couple of buyers out, so the first sale isn't a long wait
  const wantBuyers =
    Math.max((evening ? 4 : 1) + Math.min(4, rankIdx()), S.day === 1 && stt('sold') < 3 ? 2 : 0) +
    festCrowd().buyers;
  if (npcs.filter((n) => n.type === 'buyer').length < wantBuyers && rnd('buyers') < dt * 0.5) spawnBuyer();
  const cd = curDist();
  const wantCops =
    Math.round((2 + Math.floor(S.heat / 25) + (evening ? 1 : 0)) * cd.cop * (S.taskforce >= S.day ? 2 : 1)) +
    festCrowd().cops;
  npcs = npcs.filter(
    (n) =>
      n.type === 'contact' ||
      n.type === 'kid' ||
      n.type === 'side' ||
      n.chase ||
      Math.hypot(n.x - S.px, n.y - S.py) < 40 * T,
  );
  const copCap = S.day === 1 ? (stt('sold') < 1 ? 0 : 1) : 99;
  if (
    npcs.filter((n) => n.type === 'cop' && !n.chase).length < Math.min(wantCops, copCap) &&
    rnd('cops') < dt * 0.2
  )
    spawnCop();
  const inTown = S.scene === 'town';
  famTick(dt);
  petFollowTick(dt);
  petHomeTick(dt);
  if (
    inTown &&
    h >= 8 &&
    h < 23 &&
    npcs.filter((n) => n.type === 'civ').length < 3 + festCrowd().civ &&
    rnd() < dt * (festCrowd().civ ? 1.2 : 0.3)
  )
    spawnCiv();
  for (const n of npcs) {
    if (n.type === 'kid') {
      n.face = S.px < n.x ? -1 : 1;
      n.bob = Math.sin(anim * 4);
      continue;
    }
    if (n.type === 'side') {
      n.dir = 'down';
      n.face = S.px < n.x ? -1 : 1;
      continue;
    }
    if (n.type === 'mugger') {
      n.tx = S.px;
      n.ty = S.py;
      n.life -= dt;
      if (!inTown) n.life = 0;
      else if (Math.hypot(n.x - S.px, n.y - S.py) < 12 && !modalOpen) {
        n.life = 0;
        mugEvent(n);
        continue;
      }
    }
    if (n.type === 'contact') {
      n.dir =
        inTown && Math.abs(S.px - n.x) < 40 && Math.abs(S.py - n.y) < 40
          ? Math.abs(S.px - n.x) > Math.abs(S.py - n.y)
            ? 'side'
            : S.py < n.y
              ? 'up'
              : 'down'
          : 'down';
      n.face = S.px < n.x ? -1 : 1;
      continue;
    }
    if (n.chase) {
      if (!inTown) {
        n.chase = 0;
      } else {
        n.tx = S.px;
        n.ty = S.py;
        n.chase -= dt;
      }
      if (n.chase <= 0) S.stats.escapes = (S.stats.escapes || 0) + 1;
    }
    const ddx = n.tx - n.x,
      ddy = n.ty - n.y,
      d = Math.hypot(ddx, ddy);
    if (d < 3) {
      n.moving = false;
      n.wait = (n.wait || 0) - dt;
      if (n.wait <= 0) {
        const p =
          n.type === 'cop'
            ? randomSpot([1, 2, 9, 14], n.x, n.y, 10)
            : randomSpot([0, 1, 5, 6, 8, 9, 13, 14], n.x, n.y, 4);
        if (p) {
          n.tx = p[0];
          n.ty = p[1];
        }
        n.wait = n.type === 'civ' ? 3 + rnd() * 4 : 1 + rnd() * 3;
      }
    } else {
      const nx = n.x + (ddx / d) * n.spd * dt,
        ny = n.y + (ddy / d) * n.spd * dt;
      if (townFree(nx, ny) || n.chase || n.ghost) {
        n.wd = (n.wd || 0) + Math.hypot(nx - n.x, ny - n.y);
        n.x = nx;
        n.y = ny;
        n.moving = true;
      } else {
        n.tx = n.x;
        n.ty = n.y;
      }
      n.face = ddx >= 0 ? 1 : -1;
      n.dir = dirOf(ddx, ddy);
    }
    if (n.type === 'buyer' || n.type === 'civ') n.life -= dt;
    if (n.type === 'cop' && inTown) {
      n.cool -= dt;
      const pd = Math.hypot(n.x - S.px, n.y - S.py);
      if (n.chase && pd < 10 && !(S.driving && myCar() && myCar().armor)) {
        bust();
        return;
      }
      if (
        !n.chase &&
        copSuspicion(n, dt, pd, productTotal() > 0 && !(S.driving && myCar() && myCar().armor)) &&
        n.cool <= 0
      ) {
        n.cool = 2;
        n.sus = 0;
        if (
          rnd('cops') <
          (S.heat / 100) *
            0.35 *
            (lvl('hustle') >= 3 ? 0.75 : 1) *
            (hasT('t_scanner') ? 0.8 : 1) *
            (hardTotal() > 0 ? 1.5 : 1) *
            (hasT('t_pager') ? 0.85 : 1)
        ) {
          if (rnd('cops') < 0.55 && !modalOpen) {
            n.cool = 40;
            if (fishing) fishing = null;
            copStop(n);
          } else {
            toast('"Hey! You. Stop right there."', 'bad');
            n.chase = 6 * (hasT('t_pager') ? 0.8 : 1);
            n.spd = [50, 46, 42][S.gear.shoes || 0];
            if (fishing) fishing = null;
          }
        }
      }
    }
  }
  for (const n of npcs)
    if (n.chase !== undefined && n.chase <= 0) {
      n.chase = undefined;
      n.spd = 28;
    }
  npcs = npcs.filter(
    (n) => !((n.type === 'buyer' || n.type === 'civ' || n.type === 'mugger') && n.life <= 0),
  );
}

// The day ends at 2am whether you are in bed or not. Say so before it happens: a full explanation the
// first night, then short reminders at 10pm, midnight and 1am.
function bedtimeWarn(h) {
  if (S.scene !== 'town' && h !== 22) return;
  const lose = fmt(Math.floor(S.dirty * 0.25));
  if (h === 22 && !S.flags.bedTip) {
    S.flags.bedTip = true;
    const quiet = typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn;
    if (!modalOpen && !quiet)
      return openModal(
        'It is getting late',
        `<p>The day ends at <b>2am</b>. Be in bed before then: your dumpster in the alley, or any place you own.</p>
         <p><b>If you are still on the street at 2am you pass out.</b> Someone goes through your pockets and takes a quarter of your dirty cash (right now that would be ${lose}), and you wake up with half your energy.</p>
         <p class="k">Sleeping in a bed refills your energy, grows your plants and starts the next day. You will get a reminder at 10pm, midnight and 1am.</p>`,
        [{ l: 'Got it', f: closeModal }],
      );
  }
  if (h === 22) toast('10pm. The day ends at 2am. Start heading to bed.', '');
  else if (h === 0) toast('Midnight. Two hours until you pass out on the street.', 'bad');
  else if (h === 1) toast(`1am. Get to bed now, or you pass out at 2am and lose ${lose}.`, 'bad');
}
