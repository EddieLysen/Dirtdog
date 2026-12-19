'use strict';
// ---------- COOKING MINIGAME: chop, heat, season ----------
// Three short steps set a dish's quality (1-5 stars). Quality scales energy and buffs; 4+ stars adds a portion,
// 5 stars makes the gold version. One game sets the quality for a whole batch.
const SPICES = ['Garlic', 'Lime', 'Chili', 'Cumin', 'Old Bay', 'Butter', 'Cilantro', 'Paprika'];
const RECIPES = {
  meal_grill: { sp: ['Garlic', 'Lime', 'Butter'], beats: 4, zone: 0.2 },
  meal_tacos: { sp: ['Lime', 'Chili', 'Cilantro'], beats: 6, zone: 0.17 },
  meal_boil: { sp: ['Old Bay', 'Garlic', 'Butter'], beats: 6, zone: 0.15 },
  meal_stew: { sp: ['Paprika', 'Cumin', 'Garlic'], beats: 7, zone: 0.15 },
  meal_bar: { sp: ['Butter', 'Cumin', 'Lime'], beats: 4, zone: 0.22 },
  dinner: { sp: ['Garlic', 'Paprika', 'Chili'], beats: 6, zone: 0.17 },
};
for (const k in MEALS) {
  const M = MEALS[k],
    I = ITEMS[k];
  ITEMS[k + '_gold'] = {
    ...I,
    name: 'Gold ' + M.name,
    energy: M.energy + 20,
    bm: M.bm ? +(M.bm + 0.1).toFixed(2) : undefined,
    desc: `A perfect ${M.name.toLowerCase()}. +${M.energy + 20} energy${M.buff ? ` and +${Math.round((M.bm - 0.9) * 100)}% ${SKILLS[M.buff].name} XP for the rest of the day` : ''}. Hold it and press E to eat.`,
  };
}
let CG = null;
const cgStars = (sc) => clamp(Math.round(1 + 4 * sc), 1, 5);
const starStr = (n) => '★'.repeat(n) + '☆'.repeat(5 - n);
function cgKeys(on) {
  if (on) {
    CG.kd = (e) => {
      const k = e.key.toLowerCase();
      if (!CG) return;
      if (k === ' ' || k === 'e') {
        e.preventDefault();
        e.stopPropagation();
        cgPress();
      } else if (CG.step === 2 && /^[1-8]$/.test(k)) {
        e.preventDefault();
        e.stopPropagation();
        cgSpice(+k - 1);
      }
    };
    addEventListener('keydown', CG.kd, true);
  } else if (CG && CG.kd) removeEventListener('keydown', CG.kd, true);
}
function cookGame(rk, title, done) {
  const R = RECIPES[rk] || RECIPES.meal_grill;
  CG = { R, title, done, step: 0, scores: [], t0: 0, hits: 0, beat: 0, picks: [], over: false };
  cgKeys(true);
  cgChop();
}
// Step 1: tap on the beat as the ring closes.
const CG_BEAT = 0.75,
  CG_WIN = 0.12;
function cgChop() {
  CG.step = 0;
  CG.hits = 0;
  CG.beat = 0;
  CG.judged = {};
  openModal(
    CG.title,
    `<div class="cg"><div class="cgst"><b>1 · Chop</b><span>2 · Heat</span><span>3 · Season</span></div>
     <div class="cgchop"><div class="cgring" id="cgr"></div><div class="cgdot" id="cgd"><img class="ic" alt="" src="${icon('groceries')}" style="width:40px;height:40px"></div></div>
     <p class="cgm" id="cgm">Tap when the ring hits the board. ${CG.R.beats} chops.</p>
     <div class="cgbeats" id="cgb">${'<i></i>'.repeat(CG.R.beats)}</div></div>`,
    [{ l: TOUCH ? 'Chop' : 'Chop (Space)', f: () => cgPress() }],
  );
  lockModal = true;
  CG.t0 = performance.now() + 600;
  const loop = (now) => {
    if (!CG || CG.step !== 0) return;
    const t = (now - CG.t0) / 1000,
      i = Math.floor(t / CG_BEAT),
      ph = t / CG_BEAT - i;
    const r = $('cgr');
    if (r) r.style.transform = `scale(${t < 0 ? 2 : 1 + (1 - ph) * 1.2})`;
    if (r) r.style.opacity = t < 0 ? 0.2 : 1;
    if (t > (CG.beat + 1) * CG_BEAT + CG_WIN) {
      if (!CG.judged[CG.beat]) cgMark(CG.beat, false);
      CG.beat++;
      if (CG.beat >= CG.R.beats) return cgNext(CG.hits / CG.R.beats);
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function cgMark(i, ok) {
  const b = $('cgb');
  if (b && b.children[i]) b.children[i].className = ok ? 'ok' : 'no';
}
function cgPress() {
  if (!CG) return;
  if (CG.step === 0) {
    const t = (performance.now() - CG.t0) / 1000;
    if (t < 0) return;
    const i = Math.round(t / CG_BEAT),
      off = Math.abs(t - i * CG_BEAT);
    // the beat lands at the end of each ring, i.e. at (i)*CG_BEAT for beat i-1
    const bi = i - 1;
    if (bi < 0 || bi >= CG.R.beats || CG.judged[bi]) return;
    CG.judged[bi] = true;
    const ok = off <= CG_WIN;
    if (ok) CG.hits++;
    cgMark(bi, ok);
    sfx(ok ? 'coin' : 'click');
    const m = $('cgm');
    if (m) m.textContent = ok ? (off < CG_WIN / 2 ? 'Perfect!' : 'Good') : 'Off beat';
  } else if (CG.step === 1) cgHeatStop();
}
// Step 2: stop the needle in the green.
function cgHeat() {
  CG.step = 1;
  const z = CG.R.zone,
    zs = 0.15 + rnd() * (0.7 - z);
  CG.zone = [zs, zs + z];
  CG.v = 0;
  CG.dir = 1;
  CG.spd = 0.9 + rnd() * 0.3;
  openModal(
    CG.title,
    `<div class="cg"><div class="cgst"><span>1 · Chop</span><b>2 · Heat</b><span>3 · Season</span></div>
     <div class="lockbar" id="cgh"><div class="lkzone" style="left:${zs * 100}%;width:${z * 100}%;background:linear-gradient(#a8f07a,#4fa832)"></div><div class="lkmark" id="cgn"></div></div>
     <p class="cgm" id="cgm">Stop the heat in the green. One shot.</p></div>`,
    [{ l: TOUCH ? 'Stop' : 'Stop (Space)', f: () => cgPress() }],
  );
  lockModal = true;
  let last = performance.now();
  const loop = (now) => {
    if (!CG || CG.step !== 1) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    CG.v += CG.dir * CG.spd * dt;
    if (CG.v > 1) ((CG.v = 1), (CG.dir = -1));
    if (CG.v < 0) ((CG.v = 0), (CG.dir = 1));
    const n = $('cgn');
    if (n) n.style.left = CG.v * 100 + '%';
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function cgHeatStop() {
  const [a, b] = CG.zone,
    mid = (a + b) / 2,
    half = (b - a) / 2,
    d = Math.abs(CG.v - mid);
  const sc = d <= half ? 1 - (d / half) * 0.3 : Math.max(0, 0.5 - (d - half) * 2);
  CG.step = -1;
  sfx(sc >= 0.7 ? 'coin' : 'click');
  const m = $('cgm');
  if (m)
    m.textContent = sc >= 0.9 ? 'Perfect heat!' : sc >= 0.7 ? 'Good' : sc > 0.2 ? 'A little off' : 'Burnt';
  setTimeout(() => cgNext(sc), 500);
}
// Step 3: a quick look at the recipe card, then pick the three right seasonings.
function cgSeason() {
  CG.step = 2;
  CG.picks = [];
  CG.opts = SPICES.slice()
    .sort(() => rnd() - 0.5)
    .slice(0, 6);
  for (const s of CG.R.sp)
    if (!CG.opts.includes(s)) CG.opts[CG.opts.findIndex((o) => !CG.R.sp.includes(o))] = s;
  openModal(
    CG.title,
    `<div class="cg"><div class="cgst"><span>1 · Chop</span><span>2 · Heat</span><b>3 · Season</b></div>
     <div class="cgcard" id="cgc">Recipe: <b>${CG.R.sp.join(' · ')}</b></div>
     <p class="cgm" id="cgm">Remember it. Pick the three (keys 1-6).</p></div>`,
    CG.opts.map((s, i) => ({ l: s, f: () => cgSpice(i) })),
  );
  lockModal = true;
  CG.hide = setTimeout(() => {
    const c = $('cgc');
    if (c) c.innerHTML = 'Recipe: <b>? · ? · ?</b>';
  }, 1600);
  CG.left = setTimeout(() => CG && CG.step === 2 && cgSeasonEnd(), 7000);
}
function cgSpice(i) {
  if (!CG || CG.step !== 2 || i >= CG.opts.length) return;
  const s = CG.opts[i];
  if (CG.picks.includes(s)) return;
  CG.picks.push(s);
  const b = document.querySelectorAll('#foot button')[i];
  if (b) {
    b.disabled = true;
    b.style.background = CG.R.sp.includes(s)
      ? 'linear-gradient(#8fd06a,#2f7a2a)'
      : 'linear-gradient(#e86a5a,#b4322a)';
  }
  sfx(CG.R.sp.includes(s) ? 'coin' : 'click');
  if (CG.picks.length >= 3) cgSeasonEnd();
}
function cgSeasonEnd() {
  clearTimeout(CG.hide);
  clearTimeout(CG.left);
  const right = CG.picks.filter((s) => CG.R.sp.includes(s)).length;
  CG.step = -1;
  setTimeout(() => cgNext(right / 3), 350);
}
function cgNext(sc) {
  if (!CG) return;
  CG.scores.push(clamp(sc, 0, 1));
  if (CG.scores.length === 1) return cgHeat();
  if (CG.scores.length === 2) return cgSeason();
  const avg = CG.scores.reduce((a, b) => a + b, 0) / 3,
    st = cgStars(avg),
    done = CG.done;
  cgKeys(false);
  CG = null;
  lockModal = false;
  S.stats.cookStars = Math.max(stt('cookStars'), st);
  if (st === 5) S.stats.goldDishes = stt('goldDishes') + 1;
  done(st, avg);
}
// How a finished batch comes out.
function mealResult(k, stars, sets) {
  const M = MEALS[k],
    per = (M.make || 1) + (stars >= 4 ? 1 : 0),
    id = stars === 5 ? k + '_gold' : k;
  return { id, n: per * sets, per };
}
