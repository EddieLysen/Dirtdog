# Sim metrics and baseline report

Measures headless games run by the sim harness (`tools/sim/harness.js`) and turns many runs into one
report. Nothing here edits the game: `probe.js` wraps game functions from outside, through the
harness's `ev()`.

## What gets recorded

`recorder.attach(h, {dir, stallDays, meta})` puts `probe.js` into a booted game and writes into `dir`:

- `events.ndjson`: one event per line. `story` (a step done), `arrest`, `raid`, `overdose`, `fight`,
  `case` (a court case opened), `fine`, `court` (heard or skipped), `buy` (props, pots, clothes,
  `buyOne` gear). Each has `d` (day) and `m` (minute of the day).
- `days.ndjson`: one row per game day, taken just before `endDay()`: chapter and step, dirty, clean,
  net worth, heat, rep, cred, energy, drip, rank, skill levels, record, props, the day's income and
  spending by the game's own ledger keys (`inc`, `exp`), items gained and sales.
- `run.json`: seed, persona, start, how the run ended (`ending`, `stall`, `days` cap, `error`),
  final step, speed.
- `stall-dN.json` when a run makes no story progress for `stallDays` days (default 30) or throws:
  `__dev.exportState()` (load it with `__dev.importState`) and the last 500 events and bot actions.

Hooked: `storyAdvance`, `led` (the day ledger), `pay`, `addItem`, `sell`, `bust0`, `courtCase`,
`payFine`, `courtSkip`, `buyOne`, `odEvent` (overdoses), `toast` (overnight raids on the vacant lot), `update` and `endDay`. Fights,
overdoses, purchases and court results are also read from counter and possession changes, so a code
path that skips the hooked function is still counted. `run.json` lists any hook that went missing.

## Running a baseline

```
cd tools/sim && npm ci && cd ../..
node tools/sim/metrics/run.js --seeds 1-10 --personas aggressive,conservative,casual \
     --starts fresh,flats,harbor,pinewood,hillcrest,kingpin,act2,boardwalk,finale --days 150 --jobs 4 --out sim-out/baseline
node tools/sim/report/build.js sim-out/baseline --start fresh
```

`--starts` takes `fresh` (a new game) or any `__dev` scenario name, so later chapters get measured
even when an early step stalls; a scenario run's first step and chapter are partial and don't count as
times. Each game is `tools/sim/play.js` (the playtest bot's day loop), unchanged: the runner only wraps
the harness's `boot()` to put the recorder in just before day 1. Minigames are played by
`tools/sim/agents` at `--skill weak|median|strong` (default median) when that folder exists; `--agents
off` uses `play.js`'s own players instead. A run stops at an ending, after `--days`, or after `--stall`
days (default 30) on one step.

## The report

`tools/sim/report/build.js <runs folder> [--start <scenario>] [--out <folder>]` writes
`report.html` and CSVs: `runs.csv`, `steps.csv` (days on each step per run), `chapters.csv`,
`bands.csv` (cash and heat p10, p50, p90 per persona per day) and `gates.csv` (days at the $5k,
$25k, $100k, $90k mansion, drip and Chemist gates). Build one report per start: mixing starts blurs
the day-by-day bands. It also writes `targets.csv` and prints each chapter's median days against the tuning plan's bands in `report/targets.json` (and the median ending day), flagging any out of band. `tests/test_sim_report.py` checks the numbers on two fake runs.
