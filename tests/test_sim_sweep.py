"""Sim sweeps (tools/sim/sweep.js): --set overrides land in the game and are recorded per run, two arms play
the same seed side by side, a rerun with the same --out skips finished runs, and the A/B report
(tools/sim/report/ab.js) pairs runs and gets the difference and its bootstrap interval right on known numbers."""
import os, sys, json, shutil, subprocess, tempfile, csv
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SIM = os.path.join(ROOT, 'tools', 'sim')
node = shutil.which('node')
assert node, 'Node.js 20+ is needed for tools/sim (https://nodejs.org)'
if not os.path.isdir(os.path.join(SIM, 'node_modules')):
    subprocess.run([shutil.which('npm') or 'npm', 'ci', '--no-audit', '--no-fund'], cwd=SIM, check=True, shell=os.name == 'nt')
errs = []

# 1. a real two-arm sweep: 1 seed, 3 days, the override recorded with its before and after values
out = tempfile.mkdtemp(prefix='sweep')
cmd = [node, os.path.join(SIM, 'sweep.js'), '--arm', 'kush60: STRAINS.kush.base=60', '--seeds', '5', '--days', '3',
       '-j', '2', '--teleport', '--out', out]
r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', timeout=200)
print(r.stdout.strip()[-1500:], r.stderr.strip()[-1500:])
if r.returncode != 0:
    errs.append(f'sweep exit {r.returncode}')
else:
    k = json.load(open(os.path.join(out, 'kush60', 'aggressive-seed5.json'), encoding='utf-8'))['summary']
    b = json.load(open(os.path.join(out, 'base', 'aggressive-seed5.json'), encoding='utf-8'))['summary']
    if k.get('sets') != [{'set': 'STRAINS.kush.base=60', 'path': 'STRAINS.kush.base', 'before': 35, 'after': 60}]:
        errs.append(f"kush60 sets: {k.get('sets')}")
    if 'sets' in b:
        errs.append('base arm should have no sets')
    if k['days'] != 3 or b['days'] != 3:
        errs.append(f"days {k['days']} {b['days']}")
    if not os.path.isfile(os.path.join(out, 'ab.html')):
        errs.append('no ab.html')
    r2 = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding='utf-8', timeout=60)
    if '2 already done, skipped' not in r2.stdout:
        errs.append('rerun did not skip finished runs: ' + r2.stdout.strip()[-300:])

# a typo in a path stops the run instead of quietly changing nothing
r = subprocess.run([node, os.path.join(SIM, 'run.js'), '--days', '1', '--quiet', '--set', 'STRAINS.nope.base=1'], cwd=ROOT,
                   capture_output=True, text=True, encoding='utf-8', timeout=120)
if r.returncode == 0 or 'does not exist' not in r.stderr:
    errs.append('a bad --set path should fail: ' + r.stderr.strip()[-300:])

# 2. the A/B numbers on fake runs: arm B is 2 days slower in chapter 2 on every pair and $100 richer on day 2
fake = tempfile.mkdtemp(prefix='ab')
json.dump({'arms': [{'name': 'A', 'sets': [], 'dir': 'A'}, {'name': 'B', 'sets': ['X=1'], 'dir': 'B'}], 'seeds': [1, 2, 3],
           'personas': ['casual'], 'days': 9, 'planner': True, 'moneyDays': [2]}, open(os.path.join(fake, 'sweep.json'), 'w'))
for arm, extra, cash in (('A', 0, 0), ('B', 2, 100)):
    os.makedirs(os.path.join(fake, arm))
    for seed in (1, 2, 3):
        ch2 = 3 + seed + extra
        rows = [{'d': 1, 'ch': 1, 'dirty': 10, 'clean': 0}, {'d': 2, 'ch': 2, 'dirty': 50 * seed + cash, 'clean': 0}]
        rows += [{'d': 3 + i, 'ch': 2, 'dirty': 0, 'clean': 0} for i in range(ch2 - 1)]
        rows += [{'d': 3 + ch2, 'ch': 3, 'dirty': 0, 'clean': 0}]
        stuck = arm == 'B' and seed == 3
        json.dump({'summary': {'stuck': stuck}, 'rows': rows}, open(os.path.join(fake, arm, f'casual-seed{seed}.json'), 'w'))
r = subprocess.run([node, os.path.join(SIM, 'report', 'ab.js'), fake], capture_output=True, text=True, encoding='utf-8')
if r.returncode != 0:
    errs.append('ab.js failed: ' + r.stderr[-300:])
else:
    got = {row['measure']: row for row in csv.DictReader(open(os.path.join(fake, 'ab.csv'), encoding='utf-8')) if row['persona'] == 'all'}
    d = got['days.ch2']
    if (d['pairs'], d['control_mean'], d['arm_mean'], d['diff'], d['ci_lo'], d['ci_hi'], d['clear']) != ('3', '5', '7', '2', '2', '2', '1'):
        errs.append(f'days.ch2 {d}')
    c = got['cash.d2']
    if (c['diff'], c['clear']) != ('100', '1'):
        errs.append(f'cash.d2 {c}')
    s = got['stuck']
    if abs(float(s['diff']) - 1 / 3) > 1e-3 or s['clear'] != '0':
        errs.append(f'stuck {s}')
    if 'Days in chapter 2' not in open(os.path.join(fake, 'ab.html'), encoding='utf-8').read():
        errs.append('ab.html is missing the chapter row')
print('errs', errs)
sys.exit(1 if errs else 0)
