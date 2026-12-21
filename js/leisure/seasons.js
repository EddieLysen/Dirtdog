'use strict';
// ---------- seasons ----------
const SEASONS = ['Spring', 'Summer', 'Fall', 'Winter'];
const seasonI = () => Math.floor((S.day - 1) / 20) % 4,
  seasonDay = () => ((S.day - 1) % 20) + 1,
  seasonName = () => SEASONS[seasonI()];
const FEST = [
  {
    s: 0,
    d: 7,
    n: 'Opening Day',
    t: "Nathan's Little League opener at the park. Be there between 10am and 1pm, and sleep at home tonight for a big family bond boost.",
  },
  { s: 1, d: 14, n: 'Boardwalk Festival', t: 'Crowds everywhere: product sells for 20% more today.' },
  { s: 2, d: 14, n: 'Harvest Fair', t: 'Sterling pays +25% for every fish you sell today.' },
  { s: 3, d: 18, n: 'Holiday Eve', t: 'Go home tonight. Jenn and Nathan have something for you.' },
];
const festToday = () => FEST.find((f) => f.s === seasonI() && f.d === seasonDay());
function seasonRain() {
  return [0.35, 0.08, 0.25, 0.42][seasonI()];
}
function seasonFishMult(f) {
  const s = seasonI(),
    id = f.id;
  const pref = [
    /perch|bass|trout|smallmouth|koi|dorado/,
    /tuna|mackerel|sardine|anchovy|marlin|sword|shark|mahi|sailfish|yellowtail|bluefin|lionfish/,
    /salmon|trout|sturgeon|catfish|steelhead|gar|opah/,
    /herring|halibut|eel|squid|oarfish|seabass|pike|coelacanth|batray/,
  ][s];
  return pref.test(id) ? 1.7 : 1;
}
onMorning(() => seasonMorning(), 230);
function seasonMorning() {
  const f = festToday();
  if (f) setTimeout(() => toast(`${f.n} today! ${f.t}`, 'lvl'), 1800);
  if (seasonDay() === 1)
    setTimeout(
      () =>
        toast(
          `${seasonName()} has arrived.${seasonI() === 3 ? ' Outdoor plants grow slower in the cold.' : seasonI() === 1 ? ' Tourists flood the boardwalk.' : ''}`,
          'lvl',
        ),
      1500,
    );
}
let FX = [];
function drawSeasonFX() {
  const s = seasonI();
  if (S.scene !== 'town' || s === 1) return;
  const n = s === 3 ? 70 : s === 2 ? 26 : 18;
  while (FX.length < n)
    FX.push({
      x: Math.random() * VW,
      y: Math.random() * VH,
      v: 10 + Math.random() * 20,
      w: Math.random() * 6,
    });
  const col = s === 3 ? '#ffffff' : s === 2 ? ['#e8903a', '#c8602a', '#e8c040'] : ['#ffc8e0', '#ffe0f0'];
  // the speeds below were tuned per frame at 60 frames a second; k keeps them the same at any frame rate
  const k = frameDt * 60;
  for (const p of FX) {
    p.y += p.v * 0.016 * k;
    p.x += (Math.sin(anim * 1.5 + p.w) * 0.3 + (s === 2 ? 0.25 : 0)) * k;
    if (p.y > VH) {
      p.y = -2;
      p.x = Math.random() * VW;
    }
    if (p.x > VW) p.x = 0;
    vx.fillStyle = Array.isArray(col) ? col[Math.floor(p.w) % col.length] : col;
    const big = p.w > 3;
    vx.fillRect(Math.round(p.x), Math.round(p.y), s === 3 ? (big ? 2 : 1) : 2, s === 3 ? (big ? 2 : 1) : 1);
  }
  if (s === 3) {
    vx.fillStyle = 'rgba(230,240,255,.08)';
    vx.fillRect(0, 0, VW, VH);
  }
  if (s === 2) {
    vx.fillStyle = 'rgba(255,170,80,.05)';
    vx.fillRect(0, 0, VW, VH);
  }
}
