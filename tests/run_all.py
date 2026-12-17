"""Run every browser test against index.html and report pass/fail.

    pip install playwright && playwright install chromium
    python tests/run_all.py            # all tests
    python tests/run_all.py t38 tmig   # just these

A test passes when it finishes without a Python error and reports no page errors.
Screenshots land in tests/shots/ (git-ignored).
"""
import os, sys, subprocess, re, glob, time
HERE = os.path.dirname(os.path.abspath(__file__))
shots = os.path.join(HERE, 'shots'); os.makedirs(shots, exist_ok=True)
names = sys.argv[1:] or sorted([os.path.basename(f)[:-3] for f in glob.glob(os.path.join(HERE, 't*.py'))], key=lambda n: (len(n), n))
bad = 0
for n in names:
    t0 = time.time()
    try:
        r = subprocess.run([sys.executable, os.path.join(HERE, n + '.py')], cwd=shots, capture_output=True, text=True, timeout=240)
        out = r.stdout + r.stderr
        ok = r.returncode == 0 and 'Traceback' not in out and not re.search(r"errs \[.+\]|errors \[.+\]", out)
    except subprocess.TimeoutExpired:
        ok, out = False, 'timed out'
    bad += not ok
    print(f"{'PASS' if ok else 'FAIL'}  {n:6} {time.time()-t0:5.1f}s" + ('' if ok else '  ' + (out.strip().splitlines() or ['?'])[-1][:150]))
print(f"\n{len(names)-bad}/{len(names)} passed")
sys.exit(1 if bad else 0)
