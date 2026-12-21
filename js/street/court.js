'use strict';
// ---------- court ----------
// The one heat floor. Your criminal record sets it (BAL.recordFloor), and trouble that has the police
// looking for you right now (a warrant, probation, an overdose death) raises it for a few days through
// S.heatFloor { min, until }. Everything that holds heat up goes through here.
function heatFloor() {
  const rec = Math.min(BAL.recordFloor.cap, BAL.recordFloor.per * (S.record || 0));
  // a save from before the record held heat up keeps its heat until it next climbs past the floor
  if (S.recGrace && S.heat >= rec) S.recGrace = false;
  const wanted = S.heatFloor && S.day <= S.heatFloor.until ? S.heatFloor.min : 0;
  return Math.max(wanted, S.recGrace ? 0 : rec);
}
// Why heat won't drop, for the HUD and the Lawyer app. Empty when nothing holds it up.
function heatWhy() {
  const f = heatFloor();
  if (!f) return '';
  const wanted = S.heatFloor && S.day <= S.heatFloor.until && S.heatFloor.min >= f;
  return wanted
    ? `Wanted: heat won't drop below ${f} until Day ${S.heatFloor.until + 1}`
    : `Record: heat won't drop below ${f}`;
}
function courtCase(hard, weap) {
  const prev = S.case;
  const parts = [['Base charge', 1]];
  if (hard) parts.push(['Hard product', 2]);
  if (weap) parts.push(['Weapon', 1]);
  if (S.record) parts.push([`Priors (${S.record})`, Math.min(BAL.priorsCap, S.record)]);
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
const lawFee = (C) => BAL.lawyerPerSev * C.sev,
  DEBT_MAX = 6000;
function lawyerMenu() {
  const C = S.case,
    D = Math.round(S.courtDebt || 0),
    acts = [];
  const por = `<img class="por" alt="" src="${charSprite({ id: 'mv', skin: '#c98a6a', hair: '#1a1210', style: 'long', top: '#2a2a3a', ts: 'jacket', inner: '#f3ead8', pants: '#2a2a3a', shoes: '#1a1418' }, 'down', 0).toDataURL()}">`;
  let h = `<div class="dlg">${por}<div><p style="font-size:17px;margin:0">${C ? (C.lawyer ? '"Be on time. I\'ve reviewed the case. We\'ll talk before the hearing."' : '"Let\'s go over what you\'re facing."') : '"No open cases. Good."'}</p></div></div>`;
  if (C) {
    const fine = BAL.finePerSev * C.sev,
      o0 = trialOdds(C, false),
      o1 = trialOdds(C, true),
      od = C.lawyer ? o1 : o0;
    h += `<div class="sevbox"><p><b>Court date: Day ${C.day}</b> (${C.day - S.day <= 0 ? 'today' : `in ${C.day - S.day} day${C.day - S.day > 1 ? 's' : ''}`}) · severity <b>${C.sev} of 7</b></p>${sevMeter(C.sev)}
     <table class="brk">${C.parts.map((x) => `<tr><td>${x[0]}</td><td>+${x[1]}</td></tr>`).join('')}${C.raw > 7 ? `<tr><td>Capped at</td><td>7</td></tr>` : ''}</table></div>
     <p style="margin-top:12px"><b>Trial odds: ${Math.round(od.v * 100)}%</b>${C.lawyer ? '' : ` (with Marisol: ${Math.round(o1.v * 100)}%)`}</p>
     <table class="brk">${od.parts.map((x) => `<tr><td>${x[0]}</td><td>${x[1] > 0 ? '+' : ''}${x[1]}%</td></tr>`).join('')}<tr><td class="k">Always between</td><td class="k">5–85%</td></tr></table>
     <p style="margin-top:12px"><b>Your choices on court day</b></p>
     <table class="brk ch"><tr><td><b>Plead guilty</b></td><td>${fmt(fine)} fine · 7 days probation · +1 prior</td></tr>
     <tr><td><b>Go to trial</b></td><td>Win: walk free, +rep. Lose: ${fmt(fine * 2)} fine · +1 prior · ${C.sev >= 4 ? '2 days in county' : '10 bags of park trash within 2 days'}</td></tr>${C.sev <= 4 ? `<tr><td><b>Plead guilty, ask for service</b></td><td>${fmt(Math.round(fine / 2))} fine · 8 bags of park trash within 2 days · 5 days probation · +1 prior</td></tr>` : ''}
     <tr><td><b>Skip court</b></td><td>7-day warrant · heat stays 45+ · next bust +2</td></tr></table>`;
    if (!C.lawyer) {
      const fee = lawFee(C),
        cr = Math.round(fee * BAL.lawyerCredit);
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
  if (heatWhy())
    h += `<p class="k">${heatWhy()}. Each conviction on your record holds heat ${BAL.recordFloor.per} higher (up to ${BAL.recordFloor.cap}); the courthouse clerk can seal one.</p>`;
  if (D > 0) {
    acts.push(() => {
      const pay = Math.min(D, S.clean);
      if (!pay) return toast('No clean cash to pay with.', 'bad');
      S.clean -= pay;
      led('court', -pay);
      // paying the shown amount clears it, cents included
      S.courtDebt = pay >= D ? 0 : S.courtDebt - pay;
      toast(`Paid ${fmt(pay)}.`, 'good');
      lawyerMenu();
    });
    h += `<div class="sevbox debt"><p><b>Court debt: ${fmt(D)}</b></p><p class="k">Grows ${Math.round(BAL.courtDebt.grow * 100)}% a day. Every morning the court takes ${Math.round(BAL.courtDebt.take * 100)}% of your cash and savings (clean cash first, savings last) until it's paid. While you owe, any new bust gets +1 severity.</p><div class="ph-btns"><button data-a="${acts.length - 1}" ${S.clean < 1 ? 'disabled' : ''}>Pay ${fmt(Math.min(D, S.clean))} clean now</button></div></div>`;
  }
  h += `<details class="howto"><summary>How court works</summary><p>Every bust sets a court date 4 days later. Severity runs 1 to 7: base charge 1, hard product +2, a weapon +1, each prior conviction +1 (up to +3), an open warrant +2, probation +2, unpaid court debt +1, and a second bust before court stacks on the first.</p><p>Fines are ${fmt(BAL.finePerSev)} × severity (${fmt(BAL.finePerSev * 2)} × severity if you lose at trial). Marisol costs ${fmt(BAL.lawyerPerSev)} × severity, or 25% more on credit. Fines come out of clean cash, then dirty, then savings. Anything you can't cover becomes court debt.</p><p>Priors only go up when you're found guilty. Winning a trial or skipping court doesn't add one.</p></details>`;
  openModal('Marisol Vega, Attorney', h, [{ l: 'Back', f: phoneMenu }], acts);
}
onMorning(() => courtDay(), 200);
function courtDay() {
  const C = S.case;
  if (!C || S.day < C.day || C.heard) return;
  if (S.day > C.day && C.summoned) return courtSkip();
  if (S.day > C.day) C.day = S.day;
  setTimeout(() => courtSummons(), 1500);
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
onMorning(() => debtDay(), 160);
function debtDay() {
  if (!(S.courtDebt > 0)) return;
  // The court takes BAL.courtDebt.take of your cash on hand and in savings (clean first, savings last), never
  // your last BAL.courtDebt.floor dollars. What's still owed grows every day, unless everything you have,
  // money behind the brick included, is under that floor. (It used to grow only on days it collected, so
  // money kept in the bank froze the debt.)
  const bank = (S.bank && S.bank.bal) || 0,
    cash = S.clean + S.dirty + bank,
    take = Math.min(
      S.courtDebt,
      Math.max(0, Math.floor(Math.min(cash * BAL.courtDebt.take, cash - BAL.courtDebt.floor))),
    );
  if (take > 0) {
    led('court', -take);
    let left = take;
    const a = Math.min(S.clean, left);
    S.clean -= a;
    left -= a;
    const b = Math.min(S.dirty, left);
    S.dirty -= b;
    left -= b;
    if (left > 0) S.bank.bal -= left;
  }
  S.courtDebt -= take;
  if (cash + (S.stashCash || 0) >= BAL.courtDebt.floor) S.courtDebt *= 1 + BAL.courtDebt.grow;
  if (S.courtDebt < 1) {
    S.courtDebt = 0;
    setTimeout(() => toast('Court debt paid off.', 'good'), 2600);
  } else
    setTimeout(
      () =>
        toast(
          take > 0
            ? `The court took ${fmt(take)}. Still owed: ${fmt(Math.round(S.courtDebt))}.`
            : `The court found nothing to take today. Still owed: ${fmt(Math.round(S.courtDebt))}. Day labor in Errands pays clean.`,
          'bad',
        ),
      2600,
    );
}
