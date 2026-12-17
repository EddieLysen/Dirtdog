"""Run every browser test against index.html and report pass/fail.

    pip install -r tests/requirements.txt && playwright install chromium
    python tests/run_all.py            # all tests
    python tests/run_all.py pets save_ # just tests whose names contain these
    python tests/run_all.py -j 1       # one at a time (default: one per CPU core, at most 4)

A test passes when it finishes without a Python error and reports no page errors.
Screenshots land in tests/shots/ (git-ignored).
Tests run side by side because most of their time is spent in fixed waits, not CPU.
"""
import os, sys, subprocess, re, glob, time
from concurrent.futures import ThreadPoolExecutor
HERE = os.path.dirname(os.path.abspath(__file__))
shots = os.path.join(HERE, 'shots'); os.makedirs(shots, exist_ok=True)
args = sys.argv[1:]
jobs = min(os.cpu_count() or 1, 4)
if '-j' in args:
    i = args.index('-j'); jobs = int(args[i + 1]); del args[i:i + 2]
jobs = int(os.environ.get('TEST_JOBS', jobs))
every = sorted(os.path.basename(f)[:-3] for f in glob.glob(os.path.join(HERE, 'test_*.py')))
names = [n for n in every if any(a in n for a in args)] if args else every
if not names:
    sys.exit(f"No test name contains {' or '.join(args)}. Tests: tests/test_*.py")

def run(n):
    t0 = time.time()
    try:
        r = subprocess.run([sys.executable, os.path.join(HERE, n + '.py')], cwd=shots, capture_output=True, text=True, encoding='utf-8', errors='replace', timeout=240,
                           env={**os.environ, 'PYTHONUTF8': '1'})  # UTF-8 on Windows too, for emoji in game text
        out = r.stdout + r.stderr
        ok = r.returncode == 0 and 'Traceback' not in out and not re.search(r"errs \[.+\]|errors \[.+\]", out)
    except subprocess.TimeoutExpired:
        ok, out = False, 'timed out'
    line = f"{'PASS' if ok else 'FAIL'}  {n[5:]:32} {time.time()-t0:5.1f}s" + ('' if ok else '  ' + (out.strip().splitlines() or ['?'])[-1][:150])
    print(line, flush=True)
    return n, ok, out

# Start the slowest tests first so they don't hold up the end of the run.
SLOW = ['test_casino_blackjack_roulette', 'test_casino_craps_slots', 'test_cutscenes_garage', 'test_pickpocket_and_fishing',
        'test_side_heist_vipers_burglary', 'test_rosa_pests_stops_pete', 'test_first_day_loop']
order = sorted(names, key=lambda n: SLOW.index(n) if n in SLOW else len(SLOW))
t_start = time.time()
with ThreadPoolExecutor(max_workers=max(1, jobs)) as ex:
    results = list(ex.map(run, order))
failed = [(n, out) for n, ok, out in results if not ok]
for n, out in failed:
    print(f"\n----- {n} output -----\n" + '\n'.join(out.strip().splitlines()[-25:]))
print(f"\n{len(names)-len(failed)}/{len(names)} passed in {time.time()-t_start:.0f}s ({jobs} at a time)")
sys.exit(1 if failed else 0)
