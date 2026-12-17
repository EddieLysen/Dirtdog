'use strict';
// ---------- TUTORIAL ----------
const alleyPlants = () => S.plants.alley.map((p, i) => ({ p, i })).filter((o) => o.p);
const potPx = (i) => {
  const [x, y] = HOME.pots[i];
  return [x * T + 8, y * T + 6];
};
const TUT = [
  {
    t: 'Look around',
    d: 'Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys. This alley is home for now.',
    chk: () => S.tut.moved > 40,
  },
  {
    t: 'Grab your seeds',
    d: 'Your hotbar is at the bottom of the screen. Press <kbd>2</kbd> to hold your Kush seeds, or click the slot.',
    chk: () => (held() && held().id.startsWith('seed_')) || stt('planted') >= 1,
  },
  {
    t: 'Plant both pots',
    d: 'Walk up to one of the cracked pots (follow the arrow) and press <kbd>E</kbd>. Plant both of them.',
    chk: () => stt('planted') >= 2,
    tg: () => {
      const i = [0, 1].find((i) => !S.plants.alley[i]);
      return i == null ? null : potPx(i);
    },
  },
  {
    t: 'Water them',
    d: 'Press <kbd>1</kbd> to hold the watering can, stand next to each pot and press <kbd>E</kbd>. Plants only grow on days they get water.',
    chk: () => alleyPlants().length > 0 && alleyPlants().every((o) => o.p.w),
    tg: () => {
      const o = alleyPlants().find((o) => !o.p.w);
      return o ? potPx(o.i) : null;
    },
  },
  {
    t: 'Check your goals',
    d: 'Press <kbd>J</kbd> to open the Journal: story, side stories, skills, progress and a full Guide. The panel on the right always shows your next goal.',
    chk: () => S.tut.j,
  },
  {
    t: 'Open the map',
    d: 'Press <kbd>M</kbd>. Fifth Street is your neighborhood. New districts open as the story moves on.',
    chk: () => S.tut.m,
  },
  {
    t: 'Take a job',
    d: 'Follow the arrow to the quest board by the park fountain and press <kbd>E</kbd>. Take any job. Jobs pay cash and XP.',
    chk: () => S.active.length > 0 || stt('quests') > 0,
    tg: () => [BOARD.x * T + 8, BOARD.y * T + 10],
  },
  {
    t: 'Get some rest',
    d: "Go back to your shelter in the alley and press <kbd>E</kbd> to sleep. Sleeping refills energy and starts a new day. If you're still out at 2am you pass out and someone steals 25% of your dirty cash.",
    chk: () => S.day >= 2,
    tg: () => [HOME.shelter.x * T + 18, HOME.shelter.y * T + 20],
  },
  {
    t: 'Morning routine',
    d: "New day, so water every plant again. Do this each morning until they're ready.",
    chk: () => stt('harvested') > 0 || (alleyPlants().length > 0 && alleyPlants().every((o) => o.p.w)),
    tg: () => {
      const o = alleyPlants().find((o) => !o.p.w);
      return o ? potPx(o.i) : null;
    },
  },
  {
    t: 'Harvest',
    d: 'Kush takes 3 watered days. Keep watering and sleeping. When a plant is full and bushy, the prompt says <b>Harvest</b>. Press <kbd>E</kbd>. If you see bugs, press <kbd>E</kbd> to deal with them first.',
    chk: () => stt('harvested') >= 1,
    tg: () => {
      const o =
        alleyPlants().find((o) => o.p.days >= growDays(o.p.strain)) || alleyPlants().find((o) => !o.p.w);
      return o ? potPx(o.i) : null;
    },
  },
  {
    t: 'Make a sale',
    d: 'Buyers with a green <b>$</b> bubble come out in the afternoon and evening on sidewalks and in the park. Walk up and press <kbd>E</kbd>. Try <b>Haggle</b> for a better price.',
    chk: () => stt('sold') >= 1,
    tg: () => {
      const b = npcs
        .filter((n) => n.type === 'buyer' && !n.done && !n.want.startsWith('hd_'))
        .sort((a, c) => Math.hypot(a.x - S.px, a.y - S.py) - Math.hypot(c.x - S.px, c.y - S.py))[0];
      return b ? [b.x, b.y - 14] : null;
    },
  },
  {
    t: 'Heat and dirty money',
    d: "Every sale adds <b>Heat</b> (top left). Cops in blue notice you when it's high. Lie low and sleep to cool off. Your cash is <b>dirty</b>: properties and stocks need <b>clean</b> money. Wash it at the Tidewater Casino cage or a laundromat.",
    ack: true,
  },
  {
    t: "You're on your own",
    d: 'Follow the goals on the right. If you get stuck, the <b>Guide</b> tab in the Journal (<kbd>J</kbd>) explains everything. Good luck out there.',
    ack: true,
  },
];
function tutStart() {
  S.tut = { on: true, i: 0, moved: 0, j: false, m: false };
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
    `<p style="font-size:18px">First time playing? The tutorial walks you through your first couple of days: planting, watering, jobs, sleeping and your first sale.</p><p class="k">It shows up as a small card on the left with an arrow pointing where to go. You can skip it any time.</p>`,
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
