'use strict';
// Page-side casino agents. Loaded into the game's scope by sweep.js (harness boot({scripts})).
// Each agent plays one game through the game's own functions and key handlers, the way a player
// would press keys, with a fixed sensible strategy. It never changes odds, pays or timings.
//
//   __cas[kind].setup(opts)  opens the table and sets the bet
//   __cas[kind].act()        one step: 'wait' (animation or timer running), 'press' (did one input),
//                            or 'end' (a round finished; the next act() starts the next one)
(function () {
  // ---------- blackjack basic strategy: 2 decks, dealer stands on soft 17, DAS, no surrender ----------
  const up = (c) => cval(c); // 2..11
  function bjMove(cs, d, can) {
    const v = hval(cs);
    const pair = cs.length === 2 && cval(cs[0]) === cval(cs[1]);
    if (pair && can.split) {
      const p = cval(cs[0]);
      const sp =
        p === 11 ||
        p === 8 ||
        (p === 9 && d !== 7 && d !== 10 && d !== 11) ||
        (p === 7 && d <= 7) ||
        (p === 6 && d <= 6) ||
        (p === 4 && (d === 5 || d === 6)) ||
        ((p === 2 || p === 3) && d <= 7);
      if (sp) return 'p';
    }
    const dbl = (ok) => (ok ? (can.double ? 'd' : null) : null);
    if (v.soft && v.t <= 21) {
      const t = v.t;
      if (t >= 19) return 's';
      if (t === 18) return dbl(d >= 3 && d <= 6) || (d >= 9 ? 'h' : 's');
      if (t === 17) return dbl(d >= 3 && d <= 6) || 'h';
      if (t === 15 || t === 16) return dbl(d >= 4 && d <= 6) || 'h';
      if (t === 13 || t === 14) return dbl(d >= 5 && d <= 6) || 'h';
      return 'h';
    }
    const t = v.t;
    if (t >= 17) return 's';
    if (t >= 13) return d <= 6 ? 's' : 'h';
    if (t === 12) return d >= 4 && d <= 6 ? 's' : 'h';
    if (t === 11) return dbl(true) || 'h';
    if (t === 10) return dbl(d <= 9) || 'h';
    if (t === 9) return dbl(d >= 3 && d <= 6) || 'h';
    if (t === 8) return dbl(d === 5 || d === 6) || 'h';
    return 'h';
  }
  const bj = {
    setup(o) {
      if (!TB || TB.kind !== 'bj') tblOpen('bj');
      BJS.bets = [0, o.bet, 0];
      BJS.lastBets = [0, o.bet, 0];
    },
    act() {
      if (BJS.busy) return 'wait';
      const p = BJS.phase;
      if (p === 'done') {
        if (!bj.ended) return (bj.ended = true), 'end';
        bj.ended = false;
        bjKey(' '); // rebet
        bjKey(' '); // deal
        return 'press';
      }
      if (p === 'bet') {
        bjKey(' ');
        return 'press';
      }
      if (p === 'ins') {
        bjKey('n');
        return 'press';
      }
      if (p === 'play') {
        const h = BJS.hands[BJS.cur];
        if (!h || h.done) return 'wait';
        bjKey(bjMove(hc(h), up(BJS.dealer[0].c), bjCan()));
        return 'press';
      }
      return 'wait'; // deal, peek, dealer
    },
  };

  // ---------- roulette: one even-money bet (red) or one straight-up number ----------
  const rl = {
    setup(o) {
      if (!TB || TB.kind !== 'rl') tblOpen('rl');
      rl.o = o;
    },
    bets() {
      const o = rl.o;
      if (o.strat === 'straight') return { n17: { k: 'n17', nums: ['17'], pay: 35, l: '17', amt: o.bet } };
      const reds = [...REDS].map(String);
      return { o2: { k: 'o2', nums: reds, pay: 1, l: 'RED', amt: o.bet } };
    },
    act() {
      if (RL.spin) return 'wait';
      if (rl.pending) return (rl.pending = false), 'end';
      RL.bets = rl.bets();
      rlKey(' ');
      rl.pending = true;
      return 'press';
    },
  };

  // ---------- crapless craps: pass line, optionally with max (5x) odds; or place 6 and 8 ----------
  // One round = one roll of the dice.
  const cr = {
    setup(o) {
      if (!TB || TB.kind !== 'cr') tblOpen('cr');
      cr.o = o;
      cr.handle = 0;
    },
    act() {
      if (CR.roll) return 'wait';
      if (cr.pending) {
        const b = cr.before,
          s = CR.dice[0] + CR.dice[1];
        if (!b.point ? s === 7 : s === b.point || s === 7) cr.handle += b.pass + (b.point ? b.odds : 0);
        if (b.point) for (const n in b.place) if (b.place[n] && (+n === s || s === 7)) cr.handle += b.place[n];
        cr.pending = false;
        return 'end';
      }
      const o = cr.o;
      if (o.strat === 'place68') {
        // place $6-unit bets on 6 and 8 once a point is set; pass line to get a point going
        if (!CR.point && !CR.pass) {
          crWager(o.bet);
          CR.pass += o.bet;
        }
        if (CR.point)
          for (const n of [6, 8])
            if (!CR.place[n] && n !== CR.point) {
              crWager(o.bet);
              CR.place[n] = o.bet;
            }
      } else {
        if (!CR.point && !CR.pass) {
          crWager(o.bet);
          CR.pass += o.bet;
        }
        if (o.strat === 'odds' && CR.point && CR.pass && CR.odds < CR.pass * 5) crKey('o');
      }
      // Count the money each roll settles (won or lost). A pass or place bet that wins stays up and rides,
      // and the game's own wager total (S.today.wagered) only counts it when it is put down.
      const before = { point: CR.point, pass: CR.pass, odds: CR.odds, place: Object.assign({}, CR.place) };
      crKey(' ');
      cr.pending = true;
      cr.before = before;
      return 'press';
    },
  };

  // ---------- Tidewater Riches (5 reels, 20 lines). One round = a paid spin plus any free spins ----------
  const tw = {
    setup(o) {
      if (!TB || TB.kind !== 'sl') tblOpen('sl');
      SL.li = SL_BETS.indexOf(o.bet);
      if (SL.li < 0) throw new Error('Tidewater line bet must be one of ' + SL_BETS);
    },
    act() {
      if (SL.spin || SL.fs > 0) return 'wait';
      if (SL.celebrate && performance.now() - SL.celebrate.t0 < 1500) return 'wait';
      if (tw.pending) return (tw.pending = false), 'end';
      slKey(' ');
      tw.pending = true;
      return 'press';
    },
  };

  // ---------- Dirt Dog Link. One round = a paid spin plus any Hold & Spin and free games ----------
  const dl = {
    setup(o) {
      if (!TB || TB.kind !== 'dl') tblOpen('dl');
      DL.bi = DL_BETS.indexOf(o.bet);
      if (DL.bi < 0) throw new Error('Dirt Dog Link bet must be one of ' + DL_BETS);
      dl.feat = { hs: 0, fg: 0, stall: 0 };
    },
    act() {
      if (DL.hs && !DL.hs.go) {
        dl.feat.hs++;
        dlKey(' ');
        return 'press';
      }
      const celebrating = DL.celebrate && performance.now() - DL.celebrate.t0 < 1500;
      if (DL.fsReady && !DL.hs && !celebrating) {
        dl.feat.fg++;
        dlKey(' ');
        return 'press';
      }
      // Free games that sit still for 3 s (a start tap the game swallowed) get another tap, and are counted
      if (DL.fs > 0 && !DL.spin && !DL.hs && !DL.fsReady && !celebrating) {
        dl.idle = dl.idle || performance.now();
        if (performance.now() - dl.idle > 3000) {
          dl.idle = 0;
          dl.feat.stall++;
          dlKey(' ');
          return 'press';
        }
      } else dl.idle = 0;
      if (DL.spin || DL.hs || DL.fs > 0 || DL.wait || DL.fsReady) return 'wait';
      if (DL.celebrate && performance.now() - DL.celebrate.t0 < 1500) return 'wait';
      if (dl.pending) return (dl.pending = false), 'end';
      dlKey(' ');
      dl.pending = true;
      return 'press';
    },
  };

  // ---------- Classic slots (3 reels, no animation): one press = one spin ----------
  const cs = {
    setup(o) {
      sl_coins(o.bet);
    },
    act() {
      if (cs.pending) return (cs.pending = false), 'end';
      slSpin();
      cs.pending = true;
      return 'press';
    },
  };
  function sl_coins(bet) {
    if (![5, 10, 15].includes(bet)) throw new Error('Classic slots bet is $5, $10 or $15 (1-3 coins)');
    // `sl` is the classic machine's state (a top-level let in js/casino/classic-slots.js)
    sl.coins = bet / 5;
  }

  window.__cas = { bj, rl, cr, sl: tw, dl, cs };
})();
