"""Lint check (no browser): `npm run lint`.

- ESLint (eslint.config.mjs) finds names that are not defined in any game script, names declared
  twice in one file, duplicate object keys and unreachable code
- tools/lint/globals.mjs fails when two scripts declare the same top-level name (they share one
  global scope, so the second file would not load)
- the check itself works: a made-up name in a script is reported

Needs `npm ci` at the repo root once.
"""
import os, subprocess, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
NPX = 'npx.cmd' if os.name == 'nt' else 'npx'
NPM = 'npm.cmd' if os.name == 'nt' else 'npm'
errs = []
if not os.path.isdir(os.path.join(ROOT, 'node_modules', 'eslint')):
    print('errs', ['ESLint is not installed: run `npm ci` at the repo root'])
    sys.exit(1)
r = subprocess.run([NPM, 'run', '--silent', 'lint'], cwd=ROOT, capture_output=True, text=True)
print(r.stdout[-4000:])
if r.returncode:
    errs.append('npm run lint failed:\n' + (r.stdout + r.stderr)[-3000:])
# a name nothing declares must be reported
bad = subprocess.run([NPX, 'eslint', '--stdin', '--stdin-filename', 'js/systems/zz-lint-probe.js'],
                     cwd=ROOT, input="'use strict';\nnotARealGameFunction(S.day);\n", capture_output=True, text=True)
if bad.returncode == 0 or 'notARealGameFunction' not in bad.stdout:
    errs.append('lint did not report an undefined name')
print('errs', errs)
sys.exit(1 if errs else 0)
