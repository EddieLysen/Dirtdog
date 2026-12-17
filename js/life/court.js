'use strict';
// ---------- court ----------
function courtCase(hard, weap) {
  S.record = S.record || 0;
  const prev = S.case;
  const parts = [['Base charge', 1]];
  if (hard) parts.push(['Hard product', 2]);
  if (weap) parts.push(['Weapon', 1]);
  if (S.record) parts.push([`Priors (${S.record})`, Math.min(3, S.record)]);
  if (S.warrant && S.day <= S.warrant) parts.push(['Open warrant', 2]);
  if (S.probation && S.day <= S.probation) parts.push(['Probation violation', 2]);
  if ((S.courtDebt || 0) > 0) parts.push(['Unpaid court debt', 1]);
  if (prev)
    parts.push([
      'Busted before your last court date',
      Math.max(1, prev.sev - parts.reduce((a, x) => a + x[1], 0) + 1),
    ]);
  const raw = parts.reduce((a, x) => a + x[1], 0),
    sev = Math.min(7, raw);
  S.case = { day: S.day + 4, sev, raw, parts, lawyer: prev ? prev.lawyer : false };
  return sev;
}
function sevMeter(v) {
  return `<div class="sevm">${[1, 2, 3, 4, 5, 6, 7].map((n) => `<i class="${n <= v ? 'on' : ''}" style="--c:${['#8ad06a', '#b8d04a', '#e8c040', '#f0a040', '#e87a3a', '#e0502a', '#c02a2a'][n - 1]}"></i>`).join('')}</div>`;
}
function trialOdds(C, law) {
  const parts = [['Starting odds', 25]];
  if (law) parts.push(['Marisol Vega', 40]);
  if (C.sev > 1) parts.push([`Severity ${C.sev}`, -7 * (C.sev - 1)]);
  if (S.record) parts.push([`${S.record} prior conviction${S.record > 1 ? 's' : ''}`, -4 * S.record]);
  if (hasT('t_ring')) parts.push(['Lucky ring', 5]);
  const v = clamp(
    parts.reduce((a, x) => a + x[1], 0),
    5,
    85,
  );
  return { v: v / 100, parts };
}
const lawFee = (C) => 400 * C.sev,
  DEBT_MAX = 6000;
function lawyerMenu() {
  const C = S.case,
    D = Math.round(S.courtDebt || 0),
    acts = [];
  const por = `<img class="por" alt="" src="${charSprite({ id: 'mv', skin: '#c98a6a', hair: '#1a1210', style: 'long', top: '#2a2a3a', ts: 'jacket', inner: '#f3ead8', pants: '#2a2a3a', shoes: '#1a1418' }, 'down', 0).toDataURL()}">`;
  let h = `<div class="dlg">${por}<div><p style="font-size:17px;margin:0">${C ? (C.lawyer ? '"I\'m on your case. Show up on time and let me talk."' : "\"You've got a court date. Let's look at what you're facing.\"") : '"No open cases. Let\'s keep it that way."'}</p></div></div>`;
  if (C) {
    const fine = 300 * C.sev,
      o0 = trialOdds(C, false),
      o1 = trialOdds(C, true),
      od = C.lawyer ? o1 : o0;
    h += `<div class="sevbox"><p><b>Court date: Day ${C.day}</b> (${C.day - S.day <= 0 ? 'today' : `in ${C.day - S.day} day${C.day - S.day > 1 ? 's' : ''}`}) · severity <b>${C.sev} of 7</b></p>${sevMeter(C.sev)}
     <table class="brk">${C.parts.map((x) => `<tr><td>${x[0]}</td><td>+${x[1]}</td></tr>`).join('')}${C.raw > 7 ? `<tr><td>Capped at</td><td>7</td></tr>` : ''}</table></div>
     <p style="margin-top:12px"><b>Trial odds: ${Math.round(od.v * 100)}%</b>${C.lawyer ? '' : ` (with Marisol: ${Math.round(o1.v * 100)}%)`}</p>
     <table class="brk">${od.parts.map((x) => `<tr><td>${x[0]}</td><td>${x[1] > 0 ? '+' : ''}${x[1]}%</td></tr>`).join('')}<tr><td class="k">Always between</td><td class="k">5–85%</td></tr></table>
     <p style="margin-top:12px"><b>Your choices on court day</b></p>
     <table class="brk ch"><tr><td><b>Plead guilty</b></td><td>${fmt(fine)} fine · 7 days probation · +1 prior</td></tr>
     <tr><td><b>Go to trial</b></td><td>Win: walk free, +rep. Lose: ${fmt(fine * 2)} fine · +1 prior · ${C.sev >= 4 ? '2 days in county' : 'community service (lose the day)'}</td></tr>
     <tr><td><b>Skip court</b></td><td>7-day warrant · heat stays 45+ · next bust +2</td></tr></table>`;
    if (!C.lawyer) {
      const fee = lawFee(C),
        cr = Math.round(fee * 1.25);
      acts.push(() => {
        if (S.clean < fee) return;
        S.clean -= fee;
        C.lawyer = true;
        toast('Marisol is on your case.', 'good');
        lawyerMenu();
      });
      acts.push(() => {
        if (D + cr > DEBT_MAX)
          return toast(`Marisol won\'t carry more than ${fmt(DEBT_MAX)} of debt.`, 'bad');
        S.courtDebt = D + cr;
        C.lawyer = true;
        toast(`Marisol is on your case. ${fmt(cr)} added to your debt.`, 'good');
        lawyerMenu();
      });
      h += `<div class="ph-btns"><button data-a="0" ${S.clean < fee ? 'disabled' : ''}>Retain her · ${fmt(fee)} clean now</button><button data-a="1" ${D + cr > DEBT_MAX ? 'disabled' : ''}>Retain on credit · ${fmt(cr)} added to debt</button></div>`;
    }
  }
  h += `<p style="margin-top:14px"><b>Record:</b> ${S.record || 0} prior conviction${S.record === 1 ? '' : 's'}${S.probation && S.day <= S.probation ? ` · on probation until Day ${S.probation}` : ''}${S.warrant && S.day <= S.warrant ? ` · <span style="color:#c0402a">warrant until Day ${S.warrant}</span>` : ''}</p>`;
  if (D > 0) {
    acts.push(() => {
      const pay = Math.min(D, S.clean);
      if (!pay) return toast('No clean cash to pay with.', 'bad');
      S.courtDebt -= pay;
      toast(`Paid ${fmt(pay)}.`, 'good');
      lawyerMenu();
    });
    h += `<div class="sevbox debt"><p><b>Court debt: ${fmt(D)}</b></p><p class="k">Grows 2% a day. Every morning the court takes a quarter of your cash on hand (clean first) until it's paid. While you owe, any new bust gets +1 severity.</p><div class="ph-btns"><button data-a="${acts.length - 1}" ${S.clean < 1 ? 'disabled' : ''}>Pay ${fmt(Math.min(D, S.clean))} clean now</button></div></div>`;
  }
  h += `<details class="howto"><summary>How court works</summary><p>Every bust sets a court date 4 days later. Severity runs 1 to 7: base charge 1, hard product +2, a weapon +1, each prior conviction +1 (up to +3), an open warrant +2, probation +2, unpaid court debt +1, and a second bust before court stacks on the first.</p><p>Fines are $300 × severity ($600 × severity if you lose at trial). Marisol costs $400 × severity, or 25% more on credit. Fines come out of clean cash, then dirty, then savings. Anything you can't cover becomes court debt.</p><p>Priors only go up when you're found guilty. Winning a trial or skipping court doesn't add one.</p></details>`;
  openModal('Marisol Vega, Attorney', h, [{ l: 'Back', f: phoneMenu }], acts);
}
function courtDay() {
  const C = S.case;
  if (!C || S.day < C.day) return;
  S.case = null;
  const odds = trialOdds(C, C.lawyer).v;
  const fine = 300 * C.sev;
  setTimeout(() => {
    if (phoneOn) phoneExit();
    openModal(
      'Court date',
      `<p style="font-size:18px">Department 12. The judge looks at you over her glasses.</p><p>Severity ${C.sev} of 7. ${C.lawyer ? 'Marisol stands next to you.' : 'A public defender reads your file for the first time.'}</p>${sevMeter(C.sev)}<p class="k">Plead guilty: ${fmt(fine)} fine and 7 days probation (heat stays at 20+, a bust on probation counts double). Trial: ${Math.round(odds * 100)}% chance to walk; lose and it's ${fmt(fine * 2)}${C.sev >= 4 ? ' plus 2 days in county' : ' plus community service'}. Skip: a warrant for 7 days.</p>`,
      [
        {
          l: 'Plead guilty',
          f: () => {
            closeModal();
            payFine(fine);
            S.probation = S.day + 7;
            S.heatFloor = { until: S.day + 7, min: 20 };
            S.record = (S.record || 0) + 1;
            toast('Guilty plea. Probation for 7 days.', 'bad');
          },
        },
        {
          l: `Go to trial (${Math.round(odds * 100)}%)`,
          f: () => {
            closeModal();
            if (rnd() < odds) {
              toast('NOT GUILTY. You walk out into the sunshine.', 'lvl');
              addRep(5);
            } else {
              payFine(fine * 2);
              S.record = (S.record || 0) + 1;
              if (C.sev >= 4) {
                toast('Guilty. Two days in county.', 'bad');
                S.day += 2;
                S.energy = 60;
              } else {
                toast('Guilty. Community service eats your whole day.', 'bad');
                S.min = Math.max(S.min, 17 * 60);
                S.energy = Math.max(0, S.energy - 40);
              }
            }
          },
        },
        {
          l: 'Skip court',
          f: () => {
            closeModal();
            S.warrant = S.day + 7;
            S.heatFloor = { until: S.day + 7, min: 45 };
            toast('Bench warrant issued. Cops are looking for you.', 'bad');
          },
        },
      ],
    );
    lockModal = true;
  }, 1500);
}
function payFine(f) {
  let left = f;
  const a = Math.min(S.clean, left);
  S.clean -= a;
  left -= a;
  const b = Math.min(S.dirty, left);
  S.dirty -= b;
  left -= b;
  if (left > 0 && S.bank) {
    const c = Math.min(S.bank.bal, left);
    S.bank.bal -= c;
    left -= c;
  }
  if (left > 0) {
    left = Math.round(left);
    S.courtDebt = (S.courtDebt || 0) + left;
    setTimeout(() => toast(`You couldn't cover ${fmt(left)}. It's now court debt (Lawyer app).`, 'bad'), 600);
  }
}
function debtDay() {
  if (!(S.courtDebt > 0)) return;
  S.courtDebt *= 1.02;
  const take = Math.min(S.courtDebt, Math.max(0, Math.floor((S.clean + S.dirty) * 0.25)));
  if (take > 0) {
    const a = Math.min(S.clean, take);
    S.clean -= a;
    S.dirty -= take - a;
    S.courtDebt -= take;
  }
  if (S.courtDebt < 1) {
    S.courtDebt = 0;
    setTimeout(() => toast('Court debt paid off.', 'good'), 2600);
  } else
    setTimeout(
      () => toast(`The court took ${fmt(take)}. Still owed: ${fmt(Math.round(S.courtDebt))}.`, 'bad'),
      2600,
    );
}
