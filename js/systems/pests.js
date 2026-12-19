'use strict';
// ---------- PESTS ----------
ITEMS.spray = {
  name: 'Bug spray',
  type: 'safety',
  desc: 'Kills pests on a plant instantly. Or pick them off by hand.',
  p: 0,
};
onMorning(() => pestNight(), 120);
function pestNight() {
  if (lvl('grow') >= 10) return;
  const base = 0.05 * (lvl('grow') >= 3 ? 0.5 : 1) * (1 - petFx('pests'));
  const killed = [];
  for (const loc in S.plants)
    S.plants[loc].forEach((p, i, arr) => {
      if (!p) return;
      if (p.pest) {
        p.pd = (p.pd || 0) + 1;
        if (p.pd >= 3) {
          arr[i] = null;
          killed.push(STRAINS[p.strain].name);
        }
        return;
      }
      const out = ['alley', 'lot', 'clear', 'farm'].includes(loc);
      if (rnd() < base * (out ? 1.6 : 0.6)) {
        p.pest = true;
        p.pd = 0;
        p.hadPest = true;
      }
    });
  const n = Object.values(S.plants)
    .flat()
    .filter((p) => p && p.pest).length;
  if (killed.length)
    setTimeout(
      () => toast(`Bugs killed your ${killed.join(', ')}. Treat infested plants within 3 days.`, 'bad'),
      1200,
    );
  else if (n)
    setTimeout(
      () =>
        toast(`${n} plant${n > 1 ? 's have' : ' has'} bugs. They stop growing until you treat them.`, 'bad'),
      1200,
    );
}
function treatPest(p) {
  if (countItem('spray')) {
    removeItem('spray', 1);
    p.pest = false;
    p.pd = 0;
    S.stats.pestsFixed = (S.stats.pestsFixed || 0) + 1;
    toast('Sprayed. The bugs are gone.', 'good');
    return;
  }
  if (!useEnergy(3)) return;
  lockGame(
    {
      title: 'Pick off the bugs',
      text: 'No spray. Pinch them off one at a time without tearing the leaves.',
      pins: 3,
      speed: 1.0,
      zone: 0.15,
      misses: 1,
    },
    (ok, ab) => {
      if (ab) return;
      if (ok) {
        p.pest = false;
        p.pd = 0;
        S.stats.pestsFixed = (S.stats.pestsFixed || 0) + 1;
        gainXP('grow', 6);
        toast('Got every last one.', 'good');
      } else toast("You tore some leaves and missed a few. Try again, or buy bug spray at Boone's.", 'bad');
    },
  );
}
