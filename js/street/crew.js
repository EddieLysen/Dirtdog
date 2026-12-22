'use strict';
// ---------- crew ----------
const CREW_ROLES = {
  lookout: {
    name: 'Lookout',
    wage: 40,
    req: { hustle: 2 },
    d: 'Watches the corners. Heat cools 50% faster and cops notice you less.',
  },
  grower: {
    name: 'Grower',
    wage: 60,
    req: { hustle: 3, grow: 3 },
    d: "Works one of your grow spots every morning: waters, harvests into that spot's chest and replants from seeds in it.",
  },
  runner: {
    name: 'Runner',
    wage: 80,
    req: { hustle: 4 },
    d: 'Sells up to 6 bags a day from a stash chest you pick, at 75% street price. Builds your name a little (rep for every 2 bags, capped each day). Adds a little heat, and can get arrested.',
  },
  cook: {
    name: 'Cook',
    wage: 120,
    req: { hustle: 4, chem: 3 },
    d: 'Runs one batch a day on your lab bench (Trap House or Warehouse) from ingredients in that chest.',
  },
};
const CNAMES = [
  'Tino',
  'Reyna',
  'Marcus',
  'Lil Pete',
  'Kiki',
  'Dante',
  'Ruby',
  'Hector',
  'Shay',
  'Bones',
  'Luz',
  'Ty',
];
const crewMax = () => 1 + rankIdx();
const growLocs = () => [
  ['alley', 'Your alley'],
  ...['apt', 'trap', 'wh', 'cabin', 'mansion'].filter((k) => S.props[k]).map((k) => [k, PROPS[k].name]),
  ...(S.visited.flats ? [['lot', 'Flats lot']] : []),
  ...(S.unlock.canyon ? [['clear', 'Pinewood clearing']] : []),
];
const chestLocs = () => [
  ['alley', 'Alley stash'],
  ...Object.keys(S.chests)
    .filter((k) => k !== 'alley' && (S.props[k] || (k === 'motel' && S.room)))
    .map((k) => [k, PROPS[k] ? PROPS[k].name : 'Motel room']),
];
function crewMenu() {
  const acts = [];
  const cur =
    S.crew
      .map((c, i) => {
        acts.push(() => {
          if (S.dirty + S.clean < 200) return toast('Need $200.', 'bad');
          pay(200);
          c.loyal = Math.min(100, c.loyal + 15);
          toast(`${c.name} appreciates it.`, 'good');
          crewMenu();
        });
        const b1 = acts.length - 1;
        acts.push(() => {
          S.crew.splice(i, 1);
          toast(`You let ${c.name} go.`);
          crewMenu();
        });
        const b2 = acts.length - 1;
        acts.push(() => {
          feedCrew(c);
          crewMenu();
        });
        const b3 = acts.length - 1;
        const opts =
          c.role === 'grower'
            ? growLocs()
            : c.role === 'runner' || c.role === 'cook'
              ? c.role === 'cook'
                ? [
                    ['trap', 'Trap House'],
                    ['wh', 'Warehouse'],
                  ].filter(([k]) => S.props[k])
                : chestLocs()
              : [];
        let sel = '';
        if (opts.length) {
          acts.push(() => {
            const j = opts.findIndex((o) => o[0] === c.where);
            c.where = opts[(j + 1) % opts.length][0];
            crewMenu();
          });
          sel = `<button class="mini" data-a="${acts.length - 1}">At: ${(opts.find((o) => o[0] === c.where) || [0, 'pick'])[1]}</button>`;
        }
        return `<div class="item"><div><b>${c.name}</b> · ${CREW_ROLES[c.role].name} <span class="k">· ${fmt(crewWage(c))}/day · loyalty ${Math.round(c.loyal)}${c.last ? ` · ${c.last}` : ''}</span>${bar(c.loyal, c.loyal < 35 ? 'linear-gradient(#ff7a5a,#d0301e)' : 'linear-gradient(#9ae86a,#4fa832)')}</div><div style="display:flex;gap:4px;flex-wrap:wrap">${sel}<button class="mini" data-a="${b1}">Bonus $200</button>${bestMeal() && c.fed !== S.day ? `<button class="mini" data-a="${b3}">Bring a meal</button>` : ''}<button class="mini" data-a="${b2}">Fire</button></div></div>`;
      })
      .join('') || '<p class="k">No crew yet.</p>';
  const hire = Object.keys(CREW_ROLES)
    .map((r) => {
      const R = CREW_ROLES[r],
        ok = crossOK(R.req) && S.crew.length < crewMax();
      acts.push(() => {
        const nm = pick(CNAMES.filter((n) => !S.crew.some((c) => c.name === n)));
        const def =
          r === 'grower'
            ? 'alley'
            : r === 'runner'
              ? 'alley'
              : r === 'cook'
                ? S.props.trap
                  ? 'trap'
                  : 'wh'
                : null;
        S.crew.push({ name: nm, role: r, wage: R.wage, loyal: 60, where: def, hired: S.day });
        sms(nm, `Alright, I'm in. ${R.name} reporting for work.`, 'good');
        crewMenu();
      });
      return `<div class="item"><div><b>${R.name}</b> <span class="k">· ${fmt(crewWage(R))}/day · needs ${crossTxt(R.req)}</span><br><span class="k">${R.d}</span></div><button class="mini" data-a="${acts.length - 1}" ${ok ? '' : 'disabled'}>Hire</button></div>`;
    })
    .join('');
  openModal(
    'Crew',
    `<p class="k">Crew size ${S.crew.length}/${crewMax()} (grows with your rank). Wages come out of dirty cash every morning, then clean. Unpaid crew lose loyalty; disloyal crew skim, quit or talk to cops.</p>${cur}<p style="margin-top:12px"><b>Hire</b></p>${hire}`,
    [{ l: 'Back', f: phoneMenu }],
    acts,
  );
}
// Wages grow with your rank: a Kingpin's crew expects Kingpin money.
const wageMult = () => (1 + 0.5 * rankIdx()) * (cstPerk('dre') ? 0.85 : 1);
// The Dogfather coat (a worn perk) takes a tenth off.
const crewWage = (c) => Math.round((c.wage * wageMult() * (1 - wearFx('wage'))) / 5) * 5;
onMorning(() => crewDay(), 180);
function crewDay() {
  if (!S.crew || !S.crew.length) return;
  const rep = [];
  for (const c of [...S.crew]) {
    const w = crewWage(c);
    if (S.dirty + S.clean >= w) {
      led('crew', -w);
      c.iou = 0;
    }
    if (S.dirty >= w) S.dirty -= w;
    else if (S.dirty + S.clean >= w) {
      S.clean -= w - S.dirty;
      S.dirty = 0;
    } else {
      // a crew that likes you covers for a couple of bad days before it starts to cost you
      c.iou = (c.iou || 0) + 1;
      c.loyal -= c.iou <= 2 ? 5 : 15;
      rep.push(`${c.name} wasn't paid`);
      continue;
    }
    c.loyal = Math.min(100, c.loyal + 2);
    const skim = c.loyal < 40 && rnd() < 0.35;
    if (c.loyal < 20) {
      if (rnd() < 0.12) {
        S.heat = clamp(S.heat + 25, 0, 100);
        S.crew = S.crew.filter((x) => x !== c);
        sms('Unknown', `${c.name} talked to the cops about you. Heat +25.`, 'bad');
        continue;
      }
      if (rnd() < 0.25) {
        S.crew = S.crew.filter((x) => x !== c);
        sms(c.name, "I'm done. Find somebody else.", 'bad');
        continue;
      }
    }
    if (c.role === 'grower') {
      const arr = S.plants[c.where];
      if (!arr) continue;
      const ch = S.chests[c.where] || S.chests.alley;
      let h = 0,
        pl = 0;
      arr.forEach((p, i) => {
        if (p && p.days >= growDays(p.strain)) {
          const n = 2 + (lvl('grow') >= 2 ? 1 : 0);
          const st = STRAINS[p.strain];
          const out = st.hard ? st.raw : 'bag_' + p.strain;
          let got = skim ? n - 1 : n;
          addItem(out, got, ch, 36);
          arr[i] = null;
          h++;
          S.stats.harvested++;
        }
      });
      arr.forEach((p, i) => {
        if (!p) {
          const sd = ch.find((s) => s && s.id.startsWith('seed_'));
          if (sd) {
            const k = sd.id.slice(5);
            removeItem(sd.id, 1, ch, 36);
            arr[i] = { strain: k, days: 0, w: true };
            pl++;
          }
        } else p.w = true;
      });
      c.last = `harvested ${h}, planted ${pl}`;
      gainXP('grow', h * 3);
    }
    if (c.role === 'runner') {
      const ch = S.chests[c.where] || S.chests.alley;
      let sold = 0,
        cash = 0;
      for (const s of ch) {
        const cap = BAL.runner.bags + (c.fed === S.day - 1 || c.fed === S.day ? BAL.runner.fedBags : 0);
        if (!s || sold >= cap) continue;
        const isHard = s.id.startsWith('hd_');
        if (!(s.id.startsWith('bag_') || (isHard && lvl('hustle') >= 6))) continue;
        const n = Math.min(s.n, cap - sold);
        const k = s.id.replace('bag_', '').replace('hd_', '');
        const base = isHard ? HARD[k].price || 200 : STRAINS[k].base;
        cash += Math.round(base * BAL.runner.cut * n * priceMult());
        s.n -= n;
        sold += n;
      }
      for (let i = 0; i < ch.length; i++) if (ch[i] && ch[i].n <= 0) ch[i] = null;
      if (sold) {
        if (rnd() < S.heat / BAL.runner.bust) {
          S.crew = S.crew.filter((x) => x !== c);
          S.heat = clamp(S.heat + 10, 0, 100);
          sms('Unknown', `${c.name} got picked up by the cops with ${sold} bags. Heat +10.`, 'bad');
          continue;
        }
        const kept = skim ? Math.round(cash * 0.25) : 0;
        S.dirty += cash - kept;
        led('crew', cash - kept);
        S.stats.sold += sold;
        S.heat = clamp(S.heat + 2, 0, 100);
        c.last = `sold ${sold} for ${fmt(cash - kept)}${kept ? ' (short)' : ''}`;
        gainXP('hustle', sold * 2);
        if (BAL.runnerRep > 0) earnRep('crew', Math.round(sold * BAL.runnerRep), BAL.repCaps.crew);
      } else c.last = 'nothing to sell';
    }
    if (c.role === 'cook') {
      const ch = S.chests[c.where];
      if (!ch || !S.lab) {
        c.last = 'no lab';
        continue;
      }
      let done = false;
      for (const k of hardOpen()) {
        const h = HARD[k];
        if (h.recipe.every(([it, nn]) => ch.reduce((a, s) => a + (s && s.id === it ? s.n : 0), 0) >= nn)) {
          for (const [it, nn] of h.recipe) removeItem(it, nn, ch, 36);
          addItem('hd_' + k, skim ? h.make - 1 : h.make, ch, 36);
          c.last = `cooked ${h.name}`;
          done = true;
          if (h.fumes) S.heat = clamp(S.heat + 3, 0, 100);
          break;
        }
      }
      if (!done) c.last = 'no ingredients';
    }
    if (c.role === 'lookout') c.last = 'watching';
  }
  if (rep.length) setTimeout(() => toast(rep.join(', ') + '. Loyalty dropping.', 'bad'), 2000);
}
const hasLookout = () => S.crew && S.crew.some((c) => c.role === 'lookout');
