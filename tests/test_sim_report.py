"""Sim report builder (no browser): tools/sim/report/build.js turns run folders into CSVs and report.html.

Builds two tiny fake runs (one that moves through the $5k gate, one that stalls on it), then checks the
days-per-step, gate, stuck-rate and band numbers in the CSVs and that the page lists the stall.
"""
import json, os, subprocess, sys, tempfile, csv
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
errs = []
tmp = tempfile.mkdtemp(prefix='simrep')


def run_dir(rid, persona, how, rows, events):
    d = os.path.join(tmp, rid); os.makedirs(d)
    last = rows[-1]
    json.dump({'id': rid, 'seed': 1, 'persona': persona, 'start': 'fresh', 'how': how, 'days': len(rows), 'lastDay': last['day'],
               'ch': last['ch'], 'step': last['step'], 'stuckFor': 2, 'msPerDay': 80}, open(os.path.join(d, 'run.json'), 'w'))
    open(os.path.join(d, 'days.ndjson'), 'w').write(''.join(json.dumps(r) + '\n' for r in rows))
    open(os.path.join(d, 'events.ndjson'), 'w').write(''.join(json.dumps(e) + '\n' for e in events))


def row(day, step, cash, heat, ch=4):
    return {'day': day, 'ch': ch, 'st': 0, 'step': step, 'cash': cash, 'heat': heat}


# a: 3 days on Clean books, then 1 on Night shipment; b: stalls on Clean books
run_dir('a', 'aggressive', 'days', [row(1, 'Clean books', 100, 10), row(2, 'Clean books', 200, 20), row(3, 'Clean books', 300, 30), row(4, 'Night shipment', 400, 40)],
        [{'t': 'story', 'd': 4, 'ch': 4, 'step': 'Clean books'}, {'t': 'arrest', 'd': 2}])
run_dir('b', 'aggressive', 'stall', [row(1, 'Clean books', 0, 0), row(2, 'Clean books', 0, 0)], [])
r = subprocess.run(['node', os.path.join(ROOT, 'tools', 'sim', 'report', 'build.js'), tmp], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip())
out = os.path.join(tmp, 'report')
if r.returncode != 0:
    errs.append('build.js failed: ' + r.stderr.strip()[-300:])
else:
    rd = lambda f: list(csv.DictReader(open(os.path.join(out, f), encoding='utf-8')))
    steps = {(s['run'], s['step']): s for s in rd('steps.csv')}
    if steps[('a', 'Clean books')]['days'] != '3' or steps[('a', 'Clean books')]['done'] != '1':
        errs.append(f"run a Clean books: {steps[('a', 'Clean books')]}")
    if steps[('b', 'Clean books')]['done'] != '0':
        errs.append('run b should still be on Clean books')
    gates = [g for g in rd('gates.csv') if g['gate'] == 'clean5k']
    if sorted((g['run'], g['days'], g['done']) for g in gates) != [('a', '3', '1'), ('b', '2', '0')]:
        errs.append(f'gates.csv clean5k: {gates}')
    bands = rd('bands.csv')
    if bands[0]['day'] != '1' or bands[0]['runs'] != '2' or float(bands[0]['cash_p50']) != 50:
        errs.append(f'bands day 1: {bands[0]}')
    if len(bands) != 4 or bands[3]['runs'] != '1':
        errs.append(f'bands should run 4 days, last with 1 run: {len(bands)}')
    page = open(os.path.join(out, 'report.html'), encoding='utf-8').read()
    for want in ['Stuck rate</span><b>50%', 'Ch 4 · Clean books', '$5k clean', 'Arrests per 100 days']:
        if want not in page:
            errs.append('report.html is missing ' + want)
print('errs', errs)
sys.exit(1 if errs else 0)
