'use strict';
// ---------- SKILL PERKS ----------
const PERKS = {
  grow: [
    [2, '+1 bag per harvest'],
    [3, 'Bugs show up half as often'],
    [4, 'Plants finish 1 day sooner'],
    [5, "Outdoor plots can't be raided by cops"],
    [6, '+1 bag per harvest'],
    [7, 'Seeds 20% off'],
    [8, '25% chance to get a seed back on harvest'],
    [9, '+1 bag per harvest'],
    [10, 'Master Grower: +1 bag and no bugs, ever'],
  ],
  hustle: [
    [1, '+5% sale price per level'],
    [1, 'Wider haggle window every level'],
    [3, 'Cops notice you less'],
    [4, 'Flooded markets recover twice as fast'],
    [5, 'Sell up to 5 at once'],
    [6, 'Cop stops: only 1 calm answer needed'],
    [7, 'Sales make half the heat'],
    [8, 'Undercover cops have a tell (red $)'],
    [9, '+5% odds in fights'],
    [10, 'Legend: +50% rep from everything'],
  ],
  player: [
    [1, '+$500 cage limit per level'],
    [2, 'Cashier needs less play to wash'],
    [3, 'Count cards at blackjack'],
    [5, "Jeret's Laundry fee drops to 5%"],
    [6, 'Comps: the casino pays back part of what it expects to win from you, each morning'],
    [8, '+$2,000 cage limit'],
    [10, 'High Roller: comps double'],
  ],
  thief: [
    [0, 'Pickpocket locals'],
    [2, 'Pickpocket tourists'],
    [3, 'Break into parked cars (needs a lockpick set)'],
    [4, 'Pickpocket businessmen'],
    [5, 'Burglarize Hillcrest homes (needs a crowbar)'],
    [6, 'Wider sweet spot on every lock'],
    [7, 'Marks get wary half as fast'],
    [8, 'Failed jobs make half the heat'],
    [10, 'Master thief: +25% cash from every job'],
  ],
  chem: [
    [0, 'Cook White Line'],
    [2, 'Cook Black Tar'],
    [3, 'Cook Blue Glass'],
    [4, 'Cook Pink Lace'],
    [5, 'Fumes make half the heat'],
    [6, '+1 unit from every batch'],
    [7, 'Wider green zone when cooking'],
    [9, 'Another +1 unit per batch'],
    [10, 'Master chemist: perfect cooks give +2'],
  ],
  fish: [
    [1, 'Slightly bigger catch bar every level'],
    [3, 'Rare fish bite more often'],
    [4, '10% chance to land a second fish'],
    [5, 'The Kingfish can bite'],
    [6, 'Old Gus can bite'],
    [7, 'The Blue Ghost can bite'],
    [8, 'Fish sell for 20% more'],
    [10, 'Fish restore 50% more energy'],
  ],
};
function skillsTab() {
  return (
    Object.keys(SKILLS)
      .map((k) => {
        const l = lvl(k),
          x = S.xp[k] || 0,
          a = XPL[l],
          b = XPL[l + 1];
        return `<div class="item" style="display:block"><div style="display:flex;justify-content:space-between;align-items:baseline"><b style="color:var(--amber);font-size:18px">${SKILLS[k].name} · Lv ${l}</b><span class="k">${l >= 10 ? 'MAX' : capOf(k) ? `${x} XP banked` : `${x - a} / ${b - a} XP to Lv ${l + 1}`}</span></div>${bar(l >= 10 ? 100 : capOf(k) ? 100 : ((x - a) / (b - a)) * 100, capOf(k) ? 'linear-gradient(#ffb05a,#e0702a)' : 'linear-gradient(#9ae86a,#4fa832)')}${capOf(k) ? `<div class="k" style="color:var(--red);font-weight:800">${capTxt(k)}</div>` : ''}
   <div class="perks">${PERKS[k].map(([lv, t]) => `<div class="${l >= lv ? 'on' : ''}"><span>${l >= lv ? '✓' : 'Lv ' + lv}</span>${t}</div>`).join('')}</div></div>`;
      })
      .join('') +
    `<p class="k" style="margin-top:10px"><b>Skill caps:</b> going past Lv 4 needs every other skill at Lv 1 and Chapter 2. Past Lv 6 needs every other skill at Lv 3 and Chapter 4. Past Lv 8 needs every other skill at Lv 5 and Chapter 6. XP keeps banking while you're capped.</p><p class="k" style="margin-top:10px">Grower: plant, harvest, treat bugs. Chemist: cook on a lab bench. Hustler: sell, haggle, fight, talk your way out of stops. Thief: pickpocket, cars, burglary. Player: casino and stocks. Angler: fishing.</p>`
  );
}
