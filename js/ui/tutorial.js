'use strict';
// ---------- TUTORIAL ----------
const alleyPlants = () => S.plants.alley.map((p, i) => ({ p, i })).filter((o) => o.p);
const potPx = (i) => {
  const [x, y] = HOME.pots[i];
  return [x * T + 8, y * T + 6];
};
// The tutorial is the first fifteen minutes: move, meet the dog, pick the plant somebody left,
// sell it, plant your own, get home for dinner, sleep. Menus and maps wait until day two.
const TUT_V = 2;
const tutBuyer = () => {
  const b = npcs
    .filter((n) => n.type === 'buyer' && !n.done && !n.want.startsWith('hd_'))
    .sort((a, c) => Math.hypot(a.x - S.px, a.y - S.py) - Math.hypot(c.x - S.px, c.y - S.py))[0];
  return b ? [b.x, b.y - 14] : null;
};
const TUT = [
  {
    t: 'Look around',
    d: 'Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys. This alley is home for now.',
    chk: () => S.tut.moved > 40,
  },
  {
    t: 'You have company',
    d: 'The dog from last night is still here. Walk up to him and press <kbd>E</kbd>.',
    chk: () => S.tut.dog || S.flags.strayDone || !strayHere(),
    tg: () => (strayHere() ? [STRAY.x, STRAY.y - 10] : null),
  },
  {
    t: 'Somebody left you a plant',
    d: "The plant in the cracked pot is full and bushy. That means it's ready. Walk up and press <kbd>E</kbd> to harvest it.",
    chk: () => stt('harvested') >= 1 || !S.plants.alley.some((p) => p && p.left),
    tg: () => {
      const i = S.plants.alley.findIndex((p) => p && p.left);
      return i < 0 ? null : potPx(i);
    },
  },
  {
    t: 'Make your first sale',
    d: 'Somebody with a green <b>$</b> bubble wants what you are holding. Follow the arrow, walk up and press <kbd>E</kbd>. Try <b>Haggle</b> for a better price.',
    chk: () => stt('sold') >= 1,
    tg: tutBuyer,
  },
  {
    t: 'Now grow your own',
    d: 'Press <kbd>2</kbd> to hold your Kush seeds (the hotbar is at the bottom). Walk up to an empty pot and press <kbd>E</kbd>. Plant both.',
    chk: () => stt('planted') >= 2,
    tg: () => {
      const i = [0, 1].find((i) => !S.plants.alley[i]);
      return i == null ? null : potPx(i);
    },
  },
  {
    t: 'Water them',
    d: 'Press <kbd>1</kbd> to hold the watering can, stand next to each pot and press <kbd>E</kbd>. Plants only grow on days they get water. Kush takes 3 watered days.',
    chk: () => alleyPlants().length > 0 && alleyPlants().every((o) => o.p.w),
    tg: () => {
      const o = alleyPlants().find((o) => !o.p.w);
      return o ? potPx(o.i) : null;
    },
  },
  {
    t: 'Be home for dinner',
    d: 'Jenn and Nathan are at the south end of Fifth Street. Dinner is between 5pm and 9pm: follow the arrow, go inside and sit down. Until then, sell what you have left or take a job from the board by the park.',
    chk: () => (S.home.dinners || 0) >= 1 || S.day >= 2,
    tg: () => {
      const b = navBuilding('home');
      return b ? [b.x, b.y] : null;
    },
  },
  {
    t: 'Get some rest',
    d: "Go back to your shelter in the alley and press <kbd>E</kbd> to sleep. Sleeping refills energy and starts a new day. If you're still out at 2am you pass out and someone steals 25% of your dirty cash.",
    chk: () => S.day >= 2,
    tg: () => [HOME.shelter.x * T + 18, HOME.shelter.y * T + 20],
  },
  {
    t: 'Heat and dirty money',
    d: "Every sale adds <b>Heat</b> (top left). Cops in blue notice you when it's high. Lie low and sleep to cool off. Your cash is <b>dirty</b>: properties and stocks need <b>clean</b> money, which you get by washing it later on.",
    ack: true,
  },
  {
    t: "You're on your own",
    d: 'Water every morning. Your goals are on the right, the Journal is <kbd>J</kbd> and the map is <kbd>M</kbd>. If you get stuck, the <b>Guide</b> tab in the Journal explains everything.',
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
    toast(`Tutorial: ${st.t} ✓`, 'good');
    st = TUT[S.tut.i];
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
    `<p style="font-size:18px">First time playing? The tutorial walks you through your first day: the dog, your first harvest and sale, planting your own, and getting home for dinner.</p><p class="k">It shows up as a small card on the left with an arrow pointing where to go. You can skip it any time.</p>`,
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
