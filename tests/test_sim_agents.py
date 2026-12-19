"""The sim's minigame agents (tools/sim/agents) play the lock bar, hold bar, fishing, fights and crates
against the real game in Node at weak, median and strong skill: no crash, no page error, no minigame left on
screen, and a strong agent never does worse than a weak one."""
import os, sys, shutil, subprocess
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SIM = os.path.join(ROOT, 'tools', 'sim')
node = shutil.which('node')
assert node, 'Node.js 20+ is needed for tools/sim (https://nodejs.org)'
if not os.path.isdir(os.path.join(SIM, 'node_modules')):
    subprocess.run([shutil.which('npm') or 'npm', 'ci', '--no-audit', '--no-fund'], cwd=SIM, check=True, shell=os.name == 'nt')
r = subprocess.run([node, os.path.join(SIM, 'agents', 'selftest.js'), '--n', '6'],
                   cwd=ROOT, capture_output=True, text=True, encoding='utf-8', timeout=300)
print(r.stdout.strip()); print(r.stderr.strip()[-3000:])
assert r.returncode == 0, r.returncode
assert 'lock' in r.stdout and 'fight' in r.stdout and 'fishing' in r.stdout, r.stdout
print('agents ok')
