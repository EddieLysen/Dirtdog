'use strict';
// ---------- bank ----------
// The Bank app: savings (needs the Burner phone) and, from Chapter 11, the offshore account.
function bankMenu() {
  const B = S.bank,
    sav = (S.gear.phone || 0) >= 1;
  // money moved between pocket and savings: logged as a transfer, so payday doesn't count it as spent or earned
  const move = (f) => () => {
    const c0 = S.clean;
    f();
    led('xfer', S.clean - c0);
    bankMenu();
  };
  let offHtml = '';
  if (offOpen()) {
    const O = off();
    offHtml = `<div class="lbl" style="margin-top:14px">Offshore · Bayside Trust</div><p>Wired cash ${fmt(Math.floor(O.cash))} · In stock ${fmt(Math.round(offPort()))} · Clean, ready to send home <b class="up">${fmt(Math.floor(O.clean))}</b></p><p class="k">Wire dirty cash out, buy stock with it, sell, and it comes home clean.</p>`;
  }
  openModal(
    'Westbank Mobile',
    (sav
      ? `<p style="font-size:22px;font-weight:900">Savings: ${fmt(Math.floor(B.bal))}</p><p class="k">Clean money only. Earns ${+(BAL.bankRate * 100).toFixed(2)}% interest every day and can't be seized in a bust. Interest earned so far: ${fmt(Math.floor(B.earned))}.</p><p>Clean cash on hand: ${fmt(S.clean)}</p>`
      : `<p class="k">A savings account needs a Burner phone (Logan's).</p>`) + offHtml,
    (sav
      ? [
          {
            l: 'Deposit $500',
            dis: S.clean < 500,
            f: move(() => {
              S.clean -= 500;
              B.bal += 500;
            }),
          },
          {
            l: 'Deposit all',
            dis: S.clean < 1,
            f: move(() => {
              B.bal += S.clean;
              S.clean = 0;
            }),
          },
          {
            l: 'Withdraw $500',
            dis: B.bal < 500,
            f: move(() => {
              B.bal -= 500;
              S.clean += 500;
            }),
          },
          {
            l: 'Withdraw all',
            dis: B.bal < 1,
            f: move(() => {
              S.clean += Math.floor(B.bal);
              B.bal -= Math.floor(B.bal);
            }),
          },
        ]
      : []
    )
      .concat(
        offOpen()
          ? [
              {
                l: 'Offshore account',
                f: () => {
                  phoneExit();
                  offMenu();
                },
              },
            ]
          : [],
      )
      .concat([{ l: 'Back', f: phoneMenu }]),
  );
}
onMorning(() => bankDay(), 150);
function bankDay() {
  if (S.bank && S.bank.bal > 0) {
    const i = S.bank.bal * BAL.bankRate;
    S.bank.bal += i;
    S.bank.earned += i;
  }
}
