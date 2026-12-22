'use strict';
// The Port Paloma Courthouse: court dates happen in a real courtroom with Judge Holloway,
// the clerk handles court debt and record clean-up, and community service is an actual job.
const CS_SPOTS = [
  [22, 16],
  [24, 18],
  [26, 23],
  [33, 16],
  [36, 18],
  [38, 22],
  [34, 24],
  [23, 21],
  [37, 16],
  [29, 24],
  [31, 16],
  [22, 24],
];

// --- the morning summons (keeps the "Court date" title the dev tools look for) ---
function courtSummons() {
  const C = S.case;
  if (!C) return;
  C.summoned = true;
  if (phoneOn) phoneExit();
  openModal(
    'Court date',
    `<p style="font-size:18px">Today is your court date. Department 12, the Port Paloma Courthouse on Fifth Street, between <b>9am and 4pm</b>.</p>${sevMeter(C.sev)}<p class="k">Severity ${C.sev} of 7. ${C.lawyer ? 'Marisol will meet you on the steps.' : 'No lawyer: a public defender gets five minutes with your file.'} Don't show up by 4pm and a bench warrant goes out.</p>`,
    [
      {
        l: 'Head to court now',
        f: () => {
          closeModal();
          goCourt(true);
        },
      },
      {
        l: "I'll go later today",
        f: () => {
          closeModal();
          toast('Court is on Fifth Street, south of the park. Doors close at 4pm.', 'bad');
        },
      },
      {
        l: 'Skip court',
        f: () => {
          closeModal();
          courtSkip();
        },
      },
    ],
  );
  lockModal = true;
}
function goCourt(fromSummons) {
  if (S.driving) {
    S.driving = false;
    S.car.px = S.px;
    S.car.py = S.py;
  }
  if (fromSummons && hr() < 9) S.min = Math.floor(S.min / 1440) * 1440 + 9 * 60;
  goInside('court');
  if (S.case && S.day >= S.case.day && !S.case.heard)
    setTimeout(
      () =>
        dialog(
          'Deputy Ruiz',
          ['"All rise. Department 12 is now in session."', '"You\'re up. Approach the bench."'],
          0,
          () => courtHearing(),
        ),
      400,
    );
}
function courtSkip() {
  if (S.case) S.case.heard = true;
  S.case = null;
  S.warrant = S.day + 7;
  S.heatFloor = { until: S.day + 7, min: 45 };
  addKarma(-2);
  toast('Bench warrant issued. Cops are looking for you.', 'bad');
}
onTick(() => courtTick(), 80);
// every half second: closing time on court day
function courtTick() {
  const C = S.case;
  if (!C || C.heard) return;
  // reminders: a text the day before, then noon and 3pm on the day
  if (S.day === C.day - 1 && !C.remDay && hr() >= 9) {
    C.remDay = true;
    sms(
      'Court clerk',
      'Reminder: your hearing is TOMORROW. Department 12, the courthouse on Fifth Street, 9am to 4pm. Miss it and a warrant goes out: a week of heat that will not drop.',
      'bad',
    );
  }
  if (S.day < C.day) return;
  if (S.day === C.day && S.scene !== 'court') {
    if (hr() >= 12 && !C.remNoon) {
      C.remNoon = true;
      toast('Court today. The courthouse on Fifth Street closes at 4pm.', 'bad');
    }
    if (hr() >= 15 && !C.rem3) {
      C.rem3 = true;
      toast('One hour left to get to court. Miss it and a warrant goes out.', 'bad');
      sms('Court clerk', 'Department 12 closes at 4pm. You are not checked in.', 'bad');
    }
  }
  // a case from an older save that never got its summons: hold the hearing today instead
  if (S.day > C.day && !C.summoned) {
    C.day = S.day;
    if (!modalOpen) courtSummons();
    return;
  }
  if (S.day > C.day || hr() >= 16) {
    if (S.scene === 'court') return;
    toast('You missed your court date.', 'bad');
    courtSkip();
  }
}
function judgeOpening(C) {
  const r = S.record || 0,
    k = S.karma || 0;
  const first =
    r === 0
      ? '"First time before me? Alright. Let\'s begin."'
      : r < 3
        ? '"Mr. Clerk, we\'ve seen this defendant before."'
        : r < 6
          ? `"${r} priors. You\'re starting to feel like furniture in here."`
          : '"We\'re seeing rather a lot of you lately."';
  const mood =
    k >= 25
      ? '"I\'ve read the letters submitted on your behalf."'
      : k <= -25
        ? '"I will decide this case on the evidence before me."'
        : C.sev >= 5
          ? '"This is serious, and I need you to treat it that way."'
          : '"Let\'s not waste each other\'s morning."';
  const law = C.lawyer
    ? '"Good morning, Ms. Marisol."'
    : '"Counsel, have you had a chance to review the file?"';
  return [
    'Judge Margaret Holloway looks at you over half-moon glasses. The courtroom smells like floor wax and old coffee.',
    first,
    mood,
    law,
  ];
}
function courtHearing() {
  const C = S.case;
  if (!C || S.day < C.day)
    return dialog('Judge Holloway', ['"You\'re not on my docket today. Go home."'], 0, () => {});
  if (C.heard) return dialog('Judge Holloway', ['"We\'re done here. Next case."'], 0, () => {});
  dialog('Judge Holloway', judgeOpening(C), 0, () => hearingChoice(C));
}
function hearingChoice(C) {
  const odds = trialOdds(C, C.lawyer).v,
    fine = BAL.finePerSev * C.sev,
    svc = C.sev <= 4;
  talk({
    style: 'scene',
    look: LK_JUDGE,
    name: 'Judge Holloway',
    tag: 'DEPARTMENT 12',
    title: 'How do you plead?',
    meter: { label: `How serious: ${C.sev} of 7`, v: (C.sev / 7) * 100 },
    text: `<p>"How do you plead?"</p><p class="k">A bust on probation adds 2 to its charges. Probation holds your heat at 20 or more (15 with community service).</p>`,
    choices: [
      {
        l: 'Plead guilty',
        fx: [
          [fmt(fine) + ' fine', 'dn'],
          ['7 days probation', 'wa'],
        ],
        f: () => {
          closeModal();
          C.heard = true;
          S.case = null;
          payFine(fine);
          S.probation = S.day + 7;
          S.heatFloor = { until: S.day + 7, min: 20 };
          S.record = (S.record || 0) + 1;
          dialog(
            'Judge Holloway',
            ['"Guilty plea accepted. Seven days probation. Don\'t make me regret it."'],
            0,
            () => toast('Guilty plea. Probation for 7 days.', 'bad'),
          );
        },
      },
      ...(svc
        ? [
            {
              l: 'Guilty, ask for community service',
              fx: [
                [fmt(Math.round(fine / 2)) + ' fine', 'dn'],
                ['8 bags of park trash in 2 days', 'wa'],
                ['5 days probation', 'wa'],
              ],
              f: () => {
                closeModal();
                C.heard = true;
                S.case = null;
                payFine(Math.round(fine / 2));
                S.probation = S.day + 5;
                S.heatFloor = { until: S.day + 5, min: 15 };
                S.record = (S.record || 0) + 1;
                startService(8, 2);
                dialog(
                  'Judge Holloway',
                  [
                    '"Fine. You\'ll clean up the park on Fifth. Eight bags. Two days."',
                    '"Deputy Ruiz will know if you don\'t."',
                  ],
                  0,
                  () => {},
                );
              },
            },
          ]
        : []),
      {
        l: `Go to trial (${Math.round(odds * 100)}%)`,
        fx: [
          [Math.round(odds * 100) + '% you walk', 'up'],
          [`Lose: ${fmt(fine * 2)}${C.sev >= 4 ? ' + 2 days in county' : ' + 10 bags of service'}`, 'dn'],
        ],
        f: () => {
          closeModal();
          C.heard = true;
          S.case = null;
          if (rnd() < odds) {
            addRep(5);
            S.stats.trialsWon = (S.stats.trialsWon || 0) + 1;
            dialog(
              'Judge Holloway',
              [
                'The jury foreman stands up. "Not guilty."',
                'Judge Holloway sighs. "You\'re free to go. Don\'t come back."',
              ],
              0,
              () => toast('NOT GUILTY. You walk out into the sunshine.', 'lvl'),
            );
          } else {
            payFine(fine * 2);
            S.record = (S.record || 0) + 1;
            if (C.sev >= 4) {
              dialog('Judge Holloway', ['"Guilty. Two days in county. Bailiff."'], 0, () => {
                toast('Guilty. Two days in county.', 'bad');
                // Two real nights, so rent, interest, debt, wages, plants and the rest all run.
                endDay('jail');
                endDay('jail');
                S.scene = 'town';
                S.px = COURT_TOWN0.x * T + 8;
                S.py = COURT_TOWN0.y * T + 8;
                save();
              });
            } else {
              startService(10, 2);
              dialog(
                'Judge Holloway',
                ['"Guilty. Ten bags of trash out of the Fifth Street park, two days. Next case."'],
                0,
                () => toast('Guilty. Community service: 10 bags in the park.', 'bad'),
              );
            }
          }
        },
      },
    ],
  });
  lockModal = true;
}
// --- community service: real trash in the park ---
function startService(n, days) {
  const spots = [...CS_SPOTS].sort(() => rnd() - 0.5).slice(0, n);
  S.cserv = { need: n, done: 0, due: S.day + days, spots };
  if (S.case) S.case = null;
}
onTick(() => serviceTick(), 90);
function serviceTick() {
  const c = S.cserv;
  if (!c) return;
  if (S.day > c.due) {
    S.cserv = null;
    S.warrant = S.day + 5;
    S.heatFloor = { until: S.day + 5, min: 40 };
    payFine(500);
    toast('You skipped community service. $500 fine and a warrant.', 'bad');
  }
}
function servicePick(i) {
  const c = S.cserv;
  if (!c || !c.spots[i]) return;
  if (!useEnergy(3)) return;
  c.spots[i] = null;
  c.done++;
  S.min += 10;
  sfx('paper');
  if (c.done >= c.need) {
    S.cserv = null;
    S.stats.service = (S.stats.service || 0) + 1;
    addKarma(2);
    toast('Community service done. Deputy Ruiz signs your sheet.', 'lvl');
  } else toast(`Bag ${c.done} of ${c.need}.`, 'good');
}
function serviceDraw(ents, ox, oy) {
  const c = S.cserv;
  if (!c || S.scene !== 'town') return;
  c.spots.forEach((p, i) => {
    if (!p) return;
    const x = p[0] * T + 8,
      y = p[1] * T + 10;
    ents.push({
      y,
      f: () => {
        const X = Math.round(x - ox),
          Y = Math.round(y - oy);
        vx.fillStyle = 'rgba(0,0,0,.3)';
        vx.fillRect(X - 6, Y + 3, 12, 3);
        vx.fillStyle = '#2a2a2e';
        vx.fillRect(X - 5, Y - 7, 10, 10);
        vx.fillStyle = '#3a3a40';
        vx.fillRect(X - 4, Y - 6, 3, 8);
        vx.fillStyle = '#e8c040';
        vx.fillRect(X - 1, Y - 9, 2, 3);
        if (Math.floor(anim * 2) % 2) bubble(X, Y - 14, '!', '#e0a020');
      },
    });
  });
}
function serviceInteract(consider) {
  const c = S.cserv;
  if (!c || S.scene !== 'town') return;
  c.spots.forEach((p, i) => {
    if (p)
      consider(p[0] * T + 8, p[1] * T + 10, `Bag the trash (${c.done}/${c.need})`, () => servicePick(i), 16);
  });
}
function serviceRow() {
  const c = S.cserv;
  if (!c) return '';
  return {
    t: 'Community service',
    d: `Bag trash in the Fifth Street park: ${c.done}/${c.need}. Due by the end of day ${c.due}.`,
  };
}
// --- the clerk: debt, records, schedule ---
function clerkMenu() {
  const C = S.case,
    exp = (S.record || 0) > 0,
    cost = 15000 * (S.record || 1);
  openModal(
    "Clerk's window",
    `<p>A woman behind bulletproof glass doesn't look up from her crossword. "Number?"</p><p class="k">
      ${C ? `Your court date: <b>Day ${C.day}</b>, severity ${C.sev}. ` : 'No open case. '}
      ${S.cserv ? `Community service: ${S.cserv.done}/${S.cserv.need} bags, due day ${S.cserv.due}. ` : ''}
      ${S.warrant && S.day < S.warrant ? '<b style="color:var(--red)">There is a warrant out for you.</b> ' : ''}
      Priors on record: <b>${S.record || 0}</b>. Court debt: <b>${fmt(Math.round(S.courtDebt || 0))}</b>.</p>
      <p class="k">Record clean-up: petition to seal one prior (${fmt(cost)} clean). The judge only signs if you've kept your nose clean (your path has to be Good Heart or better).</p>`,
    [
      {
        l: 'Pay court debt (clean)',
        dis: !(S.courtDebt > 0) || S.clean < 1,
        f: () => {
          const a = Math.min(S.clean, Math.ceil(S.courtDebt));
          S.clean -= a;
          S.courtDebt = Math.max(0, S.courtDebt - a);
          toast(`Paid ${fmt(a)} toward court debt.`, 'good');
          clerkMenu();
        },
      },
      {
        l: S.warrant && S.day < S.warrant ? 'Turn yourself in (clears the warrant)' : 'Turn yourself in',
        dis: !(S.warrant && S.day < S.warrant),
        f: () => {
          closeModal();
          S.warrant = 0;
          S.heatFloor = null;
          S.heat = Math.max(0, S.heat - 20);
          payFine(750);
          addKarma(2);
          toast('Warrant cleared. $750 fine. Judge Holloway noted that you came in on your own.', 'good');
        },
      },
      {
        l: `Seal a prior (${fmt(cost)})`,
        dis: !exp || S.clean < cost || (S.karma || 0) < 15,
        f: () => {
          S.clean -= cost;
          S.record = Math.max(0, (S.record || 0) - 1);
          S.stats.sealed = (S.stats.sealed || 0) + 1;
          toast('Judge Holloway signs the petition. One prior sealed.', 'lvl');
          clerkMenu();
        },
      },
      closeBtn,
    ],
  );
}
function enterCourt() {
  const h = hr();
  if (h < 8 || h >= 18) return toast('The courthouse is open 8am to 6pm.');
  goCourt(false);
}
