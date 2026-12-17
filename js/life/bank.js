'use strict';
// ---------- bank ----------
function bankMenu() {
  const B = S.bank || (S.bank = { bal: 0, earned: 0 });
  openModal(
    'Westbank Mobile',
    `<p style="font-size:22px;font-weight:900">Savings: ${fmt(Math.floor(B.bal))}</p><p class="k">Clean money only. Earns 0.1% interest every day and can't be seized in a bust. Interest earned so far: ${fmt(Math.floor(B.earned))}.</p><p>Clean cash on hand: ${fmt(S.clean)}</p>`,
    [
      {
        l: 'Deposit $500',
        dis: S.clean < 500,
        f: () => {
          S.clean -= 500;
          B.bal += 500;
          bankMenu();
        },
      },
      {
        l: 'Deposit all',
        dis: S.clean < 1,
        f: () => {
          B.bal += S.clean;
          S.clean = 0;
          bankMenu();
        },
      },
      {
        l: 'Withdraw $500',
        dis: B.bal < 500,
        f: () => {
          B.bal -= 500;
          S.clean += 500;
          bankMenu();
        },
      },
      {
        l: 'Withdraw all',
        dis: B.bal < 1,
        f: () => {
          S.clean += Math.floor(B.bal);
          B.bal -= Math.floor(B.bal);
          bankMenu();
        },
      },
      { l: 'Back', f: phoneMenu },
    ],
  );
}
function bankDay() {
  if (S.bank && S.bank.bal > 0) {
    const i = S.bank.bal * 0.001;
    S.bank.bal += i;
    S.bank.earned += i;
  }
}
