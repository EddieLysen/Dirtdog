"""The headless playtest harness (tools/sim) boots the real game in Node, plays a few days with the bot,
throws no page errors, makes story progress, and plays the same game twice for the same seed. selftest.js
checks the action API: menus seen as choices, and walking that costs game time."""
import os, sys, json, shutil, subprocess, tempfile
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SIM = os.path.join(ROOT, 'tools', 'sim')
node = shutil.which('node')
assert node, 'Node.js 20+ is needed for tools/sim (https://nodejs.org)'
if not os.path.isdir(os.path.join(SIM, 'node_modules')):
    subprocess.run([shutil.which('npm') or 'npm', 'ci', '--no-audit', '--no-fund'], cwd=SIM, check=True, shell=os.name == 'nt')
out = tempfile.mkdtemp()

def run(tag):
    f = os.path.join(out, tag + '.json')
    r = subprocess.run([node, os.path.join(SIM, 'run.js'), '--days', '6', '--seed', '4', '--quiet', '--json', f],
                       cwd=ROOT, capture_output=True, text=True, encoding='utf-8', timeout=180)
    print(r.stdout.strip()); print(r.stderr.strip()[-2000:])
    assert r.returncode == 0, r.returncode
    return json.load(open(f, encoding='utf-8'))

a, b = run('a'), run('b')
assert not a['errors'], a['errors']
assert len(a['rows']) == 6, len(a['rows'])
steps = {r['step1'] for r in a['rows']}
assert steps - {'Pick the plant'}, steps
assert max(r['dirty'] + r['clean'] for r in a['rows']) > 40, a['rows'][-1]
assert a['summary']['hash'] == b['summary']['hash'], (a['summary']['hash'], b['summary']['hash'])
r = subprocess.run([node, os.path.join(SIM, 'selftest.js')], cwd=ROOT, capture_output=True, text=True, encoding='utf-8', timeout=120)
print(r.stdout.strip(), r.stderr.strip()[-2000:])
assert r.returncode == 0, 'selftest failed'
print('sim ok', a['summary']['hash'], sorted(s for s in steps if s))
