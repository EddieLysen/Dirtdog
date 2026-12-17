'use strict';
// ---------- COP STOPS ----------
const COPQ = [
  [
    '"Where you headed tonight?"',
    ['"Just heading home, officer."', '"Why, you writing a book?"', '"Nowhere. I mean, somewhere. Why?"'],
  ],
  [
    '"You live around here?"',
    ['"Few blocks that way. Fifth Street."', '"Do you?"', '"Kind of. Sometimes. It depends."'],
  ],
  [
    '"What\'s in your pockets?"',
    ['"Keys, phone. Long day."', '"None of your business."', '"Pockets? Oh. Nothing. Lint."'],
  ],
  ['"You been drinking?"', ['"No sir. Just tired."', '"Not yet."', '"Define drinking."']],
  [
    '"Seen anything weird around here?"',
    ['"Quiet night, far as I can tell."', '"Just you."', '"No! Why? Did something happen?"'],
  ],
  ['"Got ID on you?"', ['"Sure, here you go."', '"Am I being detained?"', '"It\'s, uh, at my cousin\'s."']],
  [
    '"Why\'d you look away when you saw me?"',
    ['"Didn\'t mean to. Long day."', '"Didn\'t want to see your face."', '"I wasn\'t! Was I?"'],
  ],
];
function copStop(n) {
  if (famOut()) {
    toast(`The officer sees ${famWho()} with you and waves you on.`, 'good');
    return;
  }
  const qs = COPQ.slice()
    .sort(() => rnd() - 0.5)
    .slice(0, 3);
  let calm = 0,
    i = 0;
  const need = lvl('hustle') >= 6 ? 1 : 2;
  const ask = () => {
    const [q, ans] = qs[i];
    const order = [0, 1, 2].sort(() => rnd() - 0.5);
    talk({
      style: 'scene',
      look: n.look,
      name: 'Officer',
      tag: `STOPPED · QUESTION ${i + 1} OF 3`,
      title: 'Stopped by a cop',
      meter: {
        label: `Stay calm: ${calm} of ${need} calm answer${need > 1 ? 's' : ''}`,
        v: (calm / need) * 100,
      },
      text: `<p>${q}</p><p class="k">${productTotal() ? (packCap() ? `You're carrying product. ${Math.min(packCap(), productTotal())} bags are packed out of sight.` : "You're carrying product.") : "You're clean right now."}</p>`,
      choices: order.map((o) => ({
        l: ans[o].replace(/"/g, ''),
        f: () => {
          if (o === 0) calm++;
          i++;
          closeModal();
          if (i < 3) ask();
          else end();
        },
      })),
    });
    lockModal = true;
  };
  const end = () => {
    S.stats.stops = (S.stats.stops || 0) + 1;
    if (calm >= need) {
      S.stats.stopsPassed = (S.stats.stopsPassed || 0) + 1;
      gainXP('hustle', 10);
      S.heat = clamp(S.heat + 2, 0, 100);
      toast('"Alright. Get out of here." You keep walking.', 'good');
    } else if (productTotal() > 0 && packHolds()) {
      S.heat = clamp(S.heat + 6, 0, 100);
      toast('He pats you down and checks your bag. The packing holds. He finds nothing. Heat +6.', 'good');
    } else if (productTotal() > 0) {
      bust();
    } else {
      S.heat = clamp(S.heat + 5, 0, 100);
      toast('He pats you down and finds nothing. Heat +5.', 'bad');
    }
  };
  ask();
}
