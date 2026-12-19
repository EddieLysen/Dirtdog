# Casino sweep

The casino as its own economy. `sweep.js` boots the real game with the headless harness (`../harness.js`), gives the player a pile of chips, and plays each table and machine for thousands of rounds with a fixed, sensible strategy. It reports payback, variance, time per $100 wagered, how long washing a day at the cage takes and what it costs, and player XP per hour. It is report-only: nothing in the game is changed or sped up.

```bash
npm ci --prefix tools/sim                                   # once
node tools/sim/casino/sweep.js                              # every game, 3 seeds, ~15 min on 4 cores
node tools/sim/casino/sweep.js --games bj,cr --rounds 20000 --seeds 1,2,3,4 -j 4
node tools/sim/casino/sweep.js --quick --seeds 1            # a twentieth of the rounds, a smoke test
```

Output goes to `runs/casino/` (git-ignored, `--out` to change): `casino.md` (tables to read), `casino.csv` (one row per game and strategy) and `casino.json` (everything, including the cage rules read from the game).

## How it plays

- `agents.js` is loaded into the game's scope. Each agent opens its table with `tblOpen()` and plays it through the game's own key handlers (`bjKey`, `rlKey`, `crKey`, `slKey`, `dlKey`) or functions (`slSpin` for the classic machine), so the payouts, animations and timers are the game's. Strategies:
  - Blackjack: basic strategy for 2 decks, dealer stands on 17, double after split; never insurance. One spot.
  - Roulette: one even-money bet (red), or one straight-up number.
  - Crapless craps: pass line only; pass line with max (5x) odds; or place 6 and 8. A round is one roll.
  - Classic slots: 1 coin or 3 coins (max bet). Tidewater Riches: $1 a line or $25 a line (max, for the progressive). Dirt Dog Link: $25 or $500 (max). A slot round is a paid spin plus any free spins, Hold & Spin or free games it starts.
- Time is the game's own clock (fake timers): spins, deals and dice take as long as on screen. On top of that every input a player makes (a key or click) costs `--think` seconds (default 0.6). Game time does not pass in the casino (the world pauses behind a menu), so all of this is real time.
- The tables use `crypto.getRandomValues`; the sweep seeds it, so a seed gives the same run. Every game and bet size uses the same seeds, so the $5 and $100 arms of one game see the same cards and spins.
- XP is the player XP the game actually gives (`wager()` gives `max(1, round(bet / 25))` per bet; craps pays it per roll for chips put up).

## Reading it

- Payback = chips back / chips wagered. `±95%` is the normal-approximation interval; slots with rare jackpots need many more rounds than tables to pin down.
- Washing: a day's `cageLimit()` of dirty chips needs `washReq()` of it wagered before cashing out clean, then the cage keeps `BAL.casinoFee`. Cost = fee + (1 - payback) x washReq. Minutes = washReq x limit / wager per hour.
- Targets to compare with: `/channel_private/casino.md` in the project notes (slots about 89-91%, Dirt Dog Link test band 84-97%), `tests/sims/slots_rtp.js` (classic machine model) and `dlSim()` in `js/casino/dirt-link.js`. The report prints the classic machine's exact payback from its reel weights and the game's own `dlSim()` beside the measured numbers.
