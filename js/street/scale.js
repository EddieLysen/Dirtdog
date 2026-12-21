'use strict';
// Batch cooking size and the Mesa farm.
function labBatch(remote) {
  if (remote) return 1;
  const t = S.labTier || 0;
  return t >= 2 ? 10 : t >= 1 ? 5 : lvl('chem') >= 2 ? 3 : 1;
}
function farmMenu() {
  if (S.flags.farm)
    return toast(
      'Your farm: 24 plots. Plant with seeds in hand. Rain waters them; a watering can covers rows.',
    );
  openModal(
    'Mesa farmland · FOR SALE',
    `<p>Twenty-four plots of flat, sunbaked dirt behind the diner. A hand-painted sign: <b>FOR SALE BY OWNER. NO QUESTIONS.</b></p><p class="k">Your biggest grow: 24 outdoor plots, few cops out here. $60,000 clean and Grower 5.</p>`,
    [
      {
        l: `Buy the farm (${fmt(BAL.farmCost)} clean)`,
        dis: S.clean < BAL.farmCost || lvl('grow') < 5,
        f: () => {
          S.clean -= BAL.farmCost;
          S.flags.farm = true;
          closeModal();
          toast('You own 24 plots of Mesa farmland.', 'lvl');
        },
      },
      closeBtn,
    ],
  );
}
