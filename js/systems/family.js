'use strict';
// ---------- FAMILY ----------
const supportAmt = () => 100 + 50 * rankIdx() + 50 * rankIdx() * rankIdx();
function familyDay() {
  const F = S.family;
  if (S.day >= F.next) {
    F.owed += supportAmt();
    F.due = S.day + 3;
    F.next = S.day + 7;
    F.warned = false;
    setTimeout(
      () =>
        toast(
          `Jess texts: "Mia's support is due. ${fmt(F.owed)} by Day ${F.due}. Don't make me call anybody." Pay her in person: she is ${CONTACTS.jess.spot || 'on Fifth Street'}. Miss it and the county gets involved: heat +25.`,
          'bad',
        ),
      1200,
    );
  } else if (F.owed > 0 && S.day === F.due)
    setTimeout(
      () =>
        toast(
          `Jess texts: "Today. ${fmt(F.owed)}. I mean it." Last day to pay her before the county opens a case (heat +25).`,
          'bad',
        ),
      1200,
    );
  if (F.owed > 0 && S.day > F.due) {
    F.strikes++;
    F.rel = Math.max(0, F.rel - 20);
    const fee = Math.round(F.owed * 0.1);
    F.owed += fee;
    F.due = S.day + 3;
    S.heat = clamp(S.heat + 25, 0, 100);
    S.heatFloor = {
      until: Math.max(S.day + 2, (S.heatFloor && S.heatFloor.until) || 0),
      min: Math.max(30, (S.heatFloor && S.heatFloor.min) || 0),
    };
    S.news.unshift(
      `Day ${S.day}: County child support office opens enforcement case. Police asked to locate a non-paying parent.`,
    );
    setTimeout(
      () =>
        openModal(
          'Jess called the cops',
          `<p>You missed Mia's support. Jess filed with child support enforcement and gave the police your description and where you hang out.</p><p class="k">Heat +25, and it won't drop below 30 for 2 days. A ${fmt(fee)} late fee was added. You now owe ${fmt(F.owed)}, due Day ${F.due}.</p>`,
          [closeBtn],
        ),
      1400,
    );
  }
}
function jessMenu() {
  const F = S.family,
    amt = F.owed,
    late = amt > 0 && S.day >= F.due;
  const mood =
    F.rel >= 80
      ? 'Jess actually smiles when she sees you.'
      : F.rel >= 50
        ? 'Jess nods. Mia waves at you from behind her leg.'
        : F.rel >= 20
          ? 'Jess crosses her arms. "What."'
          : "Jess won't even look at you.";
  const btns = [];
  if (amt > 0)
    btns.push({
      l: `Pay ${fmt(amt)} support`,
      dis: S.dirty + S.clean < amt,
      f: () => {
        if (!pay(amt)) return;
        led('family', -amt);
        earnRep('home', 3, 4);
        F.owed = 0;
        F.paid = (F.paid || 0) + 1;
        F.rel = Math.min(100, F.rel + (late ? 6 : 12));
        toast("You paid Mia's support. Jess texts a thumbs up.", 'good');
        checkDrawing();
        jessMenu();
      },
    });
  btns.push({
    l: 'Give $100 extra for Mia',
    dis: S.dirty + S.clean < 100,
    f: () => {
      pay(100);
      F.rel = Math.min(100, F.rel + 8);
      toast('"...Thanks. She needs new shoes."', 'good');
      checkDrawing();
      jessMenu();
    },
  });
  btns.push({
    l: 'Spend the afternoon with Mia (2 hrs)',
    dis: F.visitDay === S.day || F.rel < 20,
    f: () => {
      F.visitDay = S.day;
      S.min += 120;
      F.rel = Math.min(100, F.rel + (amt > 0 ? 2 : 6));
      S.energy = Math.min(100, S.energy + 15);
      S.heat = clamp(S.heat - 5, 0, 100);
      closeModal();
      openModal(
        'Mia',
        `<p style="font-size:18px">${pick(['You push Mia on the swings until she yells "higher" for the hundredth time.', 'Mia shows you every single rock she found today. You act amazed by all of them.', 'You split a popsicle on the stoop. She gets most of it on her shirt.', 'Mia teaches you a hand-clap game. You are terrible at it. She loves that.'])}</p><p class="k">+15 energy, heat -5. Jess warms up a little.</p>`,
        [
          {
            l: 'Bye, Mia',
            f: () => {
              closeModal();
              checkDrawing();
            },
          },
        ],
      );
    },
  });
  btns.push(closeBtn);
  openModal(
    'Jess',
    `<p>${mood}</p><p>Support: ${amt > 0 ? `<b style="color:var(--red)">${fmt(amt)} owed, due Day ${F.due}</b>${late ? ' (today or overdue)' : ''}` : '<b style="color:var(--green)">paid up</b>'} <span class="k">· ${fmt(supportAmt())} every week, more as your rank grows</span></p>
   <div class="lbl">Jess trusts you</div>${bar(F.rel, 'linear-gradient(#ff9ad8,#c84a9a)')}<p class="k">Miss a payment and she calls the police (heat +25). Pay on time and visit Mia to build trust.${F.strikes ? ` Times she has reported you: ${F.strikes}.` : ''}</p>`,
    btns,
  );
}
function checkDrawing() {
  const F = S.family;
  if (F.rel >= 90 && !F.drawing) {
    F.drawing = true;
    giveItem('drawing', 1);
    setTimeout(
      () => toast("Mia made you a drawing. You got Mia's Drawing (+10% XP when equipped).", 'lvl'),
      400,
    );
  }
}
