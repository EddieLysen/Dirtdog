"""Run every browser test against index.html and report pass/fail.

    pip install -r tests/requirements.txt && playwright install chromium
    python tests/run_all.py            # all tests
    python tests/run_all.py t38 tmig   # just these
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
names = args or sorted([os.path.basename(f)[:-3] for f in glob.glob(os.path.join(HERE, 't*.py'))], key=lambda n: (len(n), n))

def run(n):
    t0 = time.time()
    try:
        r = subprocess.run([sys.executable, os.path.join(HERE, n + '.py')], cwd=shots, capture_output=True, text=True, timeout=240)
        out = r.stdout + r.stderr
        ok = r.returncode == 0 and 'Traceback' not in out and not re.search(r"errs \[.+\]|errors \[.+\]", out)
    except subprocess.TimeoutExpired:
        ok, out = False, 'timed out'
    line = f"{'PASS' if ok else 'FAIL'}  {n:6} {time.time()-t0:5.1f}s" + ('' if ok else '  ' + (out.strip().splitlines() or ['?'])[-1][:150])
    print(line, flush=True)
    return n, ok, out

# Start the slowest tests first so they don't hold up the end of the run.
SLOW = ['t29', 't30', 't41', 't28', 't18', 't23', 't6']
order = sorted(names, key=lambda n: SLOW.index(n) if n in SLOW else len(SLOW))
t_start = time.time()
with ThreadPoolExecutor(max_workers=max(1, jobs)) as ex:
    results = list(ex.map(run, order))
failed = [(n, out) for n, ok, out in results if not ok]
for n, out in failed:
    print(f"\n----- {n} output -----\n" + '\n'.join(out.strip().splitlines()[-25:]))
print(f"\n{len(names)-len(failed)}/{len(names)} passed in {time.time()-t_start:.0f}s ({jobs} at a time)")
sys.exit(1 if failed else 0)
