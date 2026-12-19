'use strict';
// ---------- TUTORIAL ----------
const alleyPlants = () => S.plants.alley.map((p, i) => ({ p, i })).filter((o) => o.p);
const potPx = (i) => {
  const [x, y] = HOME.pots[i];
  return [x * T + 8, y * T + 6];
};
// The tutorial is the first fifteen minutes: move, meet the dog, pick the plant somebody left,
// sell it, plant your own, get home for dinner, sleep. Menus and maps wait until day two.
// Every step asks for one thing in a sentence or two (tests hold each to 30 words) and names the key.
// Anything that can wait is left to the moment it matters, or to the Journal's Guide tab.
const TUT_V = 2;
// While the tutorial runs (days 1 and 2 only) the screen stays quiet: the card, the story objective and
// the HUD. The featured job's crate, the goal bar, new-item cards and the key hints wait for tutRelease().
const tutQuiet = () => !!(S && S.tut && S.tut.on && S.day <= 2);
// One arrow at a time: the tutorial's own arrow wins. The story marker only shows while the tutorial
// is waiting for dinner time, when the objective on the right is the thing to do.
const tutNavOff = () => tutQuiet() && (S.tut.i !== 6 || hr() >= 17);
// Jenn's dinner text arrives with the dinner step (or 25 seconds in, without the tutorial).
function dinnerText() {
  if (!S || S.flags.dinTxt || S.day > 1) return;
  S.flags.dinTxt = true;
  toast(
    'Jenn texts: "Dinner\'s at 6. Nathan made you something." Home is at the south end of Fifth Street.',
    'lvl',
  );
}
// Hand over what was held back, once the tutorial is finished, skipped or left open past day 2.
// They come back one at a time, not all at once: the screen first, the crate a few seconds later, then
// any new-item cards.
let tutEndAt = 0;
function tutRelease() {
  if (!S || tutQuiet()) {
    tutEndAt = 0;
    return;
  }
  const now = performance.now();
  if (!tutEndAt) tutEndAt = now;
  if (now - tutEndAt < 6000) return;
  if (S.flags.tutCrate) {
    const r = S.flags.tutCrate;
    delete S.flags.tutCrate;
    giveCrate(r, 'Featured job done.');
  }
  if (now - tutEndAt < 12000) return;
  if (typeof newQ !== 'undefined' && newQ.length && !newShowing) nextNewCard();
}
const tutBuyer = () => {
  const b = npcs
    .filter((n) => n.type === 'buyer' && !n.done && !n.want.startsWith('hd_'))
    .sort((a, c) => Math.hypot(a.x - S.px, a.y - S.py) - Math.hypot(c.x - S.px, c.y - S.py))[0];
  return b ? [b.x, b.y - 14] : null;
};
const TUT = [
  {
    t: 'Look around',
    d: 'Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys.',
    chk: () => S.tut.moved > 40,
  },
  {
    t: 'You have company',
    d: 'Walk up to the dog and press <kbd>E</kbd>.',
    chk: () => S.tut.dog || S.flags.strayDone || !strayHere(),
    tg: () => (strayHere() ? [STRAY.x, STRAY.y - 10] : null),
  },
  {
    t: 'Somebody left you a plant',
    d: 'The bushy plant in the cracked pot is ready. Walk up to it and press <kbd>E</kbd> to pick it.',
    chk: () => stt('harvested') >= 1 || !S.plants.alley.some((p) => p && p.left),
    tg: () => {
      const i = S.plants.alley.findIndex((p) => p && p.left);
      return i < 0 ? null : potPx(i);
    },
  },
  {
    t: 'Make your first sale',
    d: 'Follow the arrow to the person with a green <b>$</b> bubble and press <kbd>E</kbd> to sell.',
    chk: () => stt('sold') >= 1,
    tg: tutBuyer,
  },
  {
    t: 'Now grow your own',
    d: 'Press <kbd>2</kbd> to hold your seeds. Then walk up to each empty pot and press <kbd>E</kbd>.',
    chk: () => stt('planted') >= 2,
    tg: () => {
      const i = [0, 1].find((i) => !S.plants.alley[i]);
      return i == null ? null : potPx(i);
    },
  },
  {
    t: 'Water them',
    d: 'Press <kbd>1</kbd> to hold the watering can, then press <kbd>E</kbd> at each pot. Plants only grow on days they get water.',
    chk: () => alleyPlants().length > 0 && alleyPlants().every((o) => o.p.w),
    tg: () => {
      const o = alleyPlants().find((o) => !o.p.w);
      return o ? potPx(o.i) : null;
    },
  },
  {
    t: 'Be home for dinner',
    d: 'Dinner at home is from 5pm to 9pm, and an arrow will lead you there. Until then, work on the objective on the right.',
    chk: () => (S.home.dinners || 0) >= 1 || S.day >= 2,
    // the arrow home waits for dinner time; until then the story marker leads (tutNavOff)
    tg: () => {
      const b = hr() >= 17 ? navBuilding('home') : null;
      return b ? [b.x, b.y] : null;
    },
  },
  {
    t: 'Get some rest',
    d: 'Go back to your dumpster in the alley and press <kbd>E</kbd> to sleep. Be in bed before 2am.',
    chk: () => S.day >= 2,
    tg: () => [HOME.shelter.x * T + 18, HOME.shelter.y * T + 20],
  },
  {
    t: 'Watch your Heat',
    d: 'Every sale adds <b>Heat</b> (top left), and at high Heat the cops notice you. Sleeping cools it off.',
    ack: true,
  },
  {
    t: "You're on your own",
    d: 'Water your plants every morning. If you get stuck, press <kbd>J</kbd> and open the <b>Guide</b> tab.',
    ack: true,
  },
];
function tutStart() {
  S.tut = { on: true, i: 0, moved: 0, j: false, m: false, v: TUT_V };
  save();
}
function tutSkip() {
  if (S.tut) S.tut.on = false;
  $('tut').style.display = 'none';
  toast('Tutorial skipped. The Guide is always in the Journal (J).');
}
let tutSig = '',
  tutLX = null,
  tutLY = null;
function tutTick() {
  const el = $('tut');
  const quiet = tutQuiet();
  if (document.body.classList.contains('tutq') !== quiet) document.body.classList.toggle('tutq', quiet);
  if (quiet) tutEndAt = 0;
  else tutRelease();
  if (!S.tut || !S.tut.on) {
    if (el.style.display !== 'none') el.style.display = 'none';
    return;
  }
  if (tutLX != null) S.tut.moved += Math.hypot(S.px - tutLX, S.py - tutLY);
  tutLX = S.px;
  tutLY = S.py;
  let st = TUT[S.tut.i];
  while (st && !st.ack && st.chk()) {
    S.tut.i++;
    // the card moving on is the message: a chime, not one more toast on the pile
    sfx('coin');
    st = TUT[S.tut.i];
    if (S.tut.i === 6) dinnerText();
  }
  if (!st) {
    S.tut.on = false;
    S.dirty += 30;
    toast("Tutorial complete! Here's $30 to get you going.", 'lvl');
    el.style.display = 'none';
    save();
    return;
  }
  const sig = S.tut.i + '|' + !!UI.tut + '|' + !!UI.all + '|' + !!UI.hud;
  if (sig === tutSig) return;
  tutSig = sig;
  if (UI.all) {
    el.style.display = 'none';
    return;
  }
  el.style.display = 'block';
  el.classList.toggle('min', !!UI.tut);
  el.style.top = (UI.hud ? 60 : 300) + 'px';
  if (UI.tut) {
    el.innerHTML = `<button id="tutOpen" class="tmin">▸ Tutorial ${S.tut.i + 1}/${TUT.length}: ${st.t}</button>`;
    $('tutOpen').onclick = () => {
      UI.tut = false;
      uiSave();
    };
    return;
  }
  el.innerHTML = `<button id="tutMin" class="tog" style="position:absolute;right:8px;top:8px">–</button><div class="lbl" style="color:var(--cyan)">Tutorial · ${S.tut.i + 1} of ${TUT.length}</div><div class="tt">${st.t}</div><div class="td">${tw(st.d)}</div>
   <div class="tdots">${TUT.map((_, i) => `<i class="${i < S.tut.i ? 'on' : i === S.tut.i ? 'cur' : ''}"></i>`).join('')}</div>
   <div class="tbtn">${st.ack ? '<button id="tutNext">Got it</button>' : ''}<button id="tutSkip" class="ghost">Skip tutorial</button></div>`;
  if (st.ack)
    $('tutNext').onclick = () => {
      S.tut.i++;
      tutSig = '';
      tutTick();
    };
  $('tutSkip').onclick = tutSkip;
  $('tutMin').onclick = () => {
    UI.tut = true;
    uiSave();
  };
}
function tutArrow(ox, oy) {
  if (!S.tut || !S.tut.on || S.scene !== 'town') return;
  const st = TUT[S.tut.i];
  if (!st || !st.tg) return;
  const t = st.tg();
  if (!t) return;
  const sx = (t[0] - ox) * SCALE,
    sy = (t[1] - oy) * SCALE,
    b = Math.sin(anim * 6) * 6;
  ctx.save();
  ctx.fillStyle = '#ffd24a';
  ctx.strokeStyle = '#2a160c';
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  if (sx > 20 && sy > 40 && sx < cv.width - 20 && sy < cv.height - 20) {
    ctx.translate(sx, sy - (36 * SCALE) / 3 + b);
    ctx.beginPath();
    ctx.moveTo(0, 18);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-6, 0);
    ctx.lineTo(-6, -16);
    ctx.lineTo(6, -16);
    ctx.lineTo(6, 0);
    ctx.lineTo(14, 0);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  } else {
    const cx = cv.width / 2,
      cy = cv.height / 2,
      a = Math.atan2(sy - cy, sx - cx),
      r = Math.min(cv.width, cv.height) / 2 - 90;
    ctx.translate(cx + Math.cos(a) * (r + b), cy + Math.sin(a) * (r + b));
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(20, 0);
    ctx.lineTo(-10, -14);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-10, 14);
    ctx.closePath();
    ctx.stroke();
    ctx.fill();
  }
  ctx.restore();
}
function tutOffer() {
  openModal(
    'Welcome to Fifth Street',
    `<p style="font-size:18px">First time playing? The tutorial walks you through your first day, one step at a time.</p><p class="k">A card on the left says what to do and an arrow shows where. You can skip it any time.</p>`,
    [
      {
        l: 'Start the tutorial',
        f: () => {
          closeModal();
          tutStart();
        },
      },
      {
        l: "I know what I'm doing",
        f: () => {
          closeModal();
          toast('Your pots are in the alley. Press 2 to hold your seeds, walk up to a pot and press E.');
        },
      },
    ],
  );
}
