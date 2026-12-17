"""File layout check (no browser).

- every css/ and js/ file that index.html links exists
- every file in css/ and js/ is linked from index.html (nothing orphaned), except js/dev/:
  the admin tools, which js/test-hook.js loads on demand so players never download them
- each js file starts with 'use strict' (except cloud.js, see NOT_STRICT)
- the Pages workflow copies css/ and js/, so the live site gets them
"""
import os, re, glob, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
html = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
linked = re.findall(r'<link rel="stylesheet" href="(css/[^"]+)">', html) + re.findall(r'<script src="(js/[^"]+)"></script>', html)
on_disk = sorted(os.path.relpath(p, ROOT).replace(os.sep, '/') for d in ('css', 'js') for p in glob.glob(os.path.join(ROOT, d, '**', '*.*'), recursive=True))
errs = []
errs += [f'missing {p}' for p in linked if not os.path.isfile(os.path.join(ROOT, p))]
ON_DEMAND = [p for p in on_disk if p.startswith('js/dev/')]
errs += [f'not linked from index.html: {p}' for p in on_disk if p not in linked and p not in ON_DEMAND]
errs += [f'js/dev/ file is linked, so every player would download it: {p}' for p in ON_DEMAND if p in linked]
errs += [f'linked twice: {p}' for p in set(linked) if linked.count(p) > 1]
# js/core/cloud.js is a self-contained, non-strict IIFE moved verbatim from its own <script>.
NOT_STRICT = {'js/core/cloud.js'}
errs += [f"no 'use strict' at top: {p}" for p in linked + ON_DEMAND if p.endswith('.js') and p not in NOT_STRICT and os.path.isfile(os.path.join(ROOT, p))
         and not open(os.path.join(ROOT, p)).read().lstrip().startswith("'use strict'")]
if '<script>' in html or '<style>' in html:
    errs.append('index.html has inline <script> or <style>; put it in js/ or css/')
wf = open(os.path.join(ROOT, '.github', 'workflows', 'deploy-pages.yml')).read()
if not re.search(r'for d in css js', wf):
    errs.append('deploy workflow does not copy css/ and js/')
print(f'{len(linked)} files linked')
print('errs', errs)
sys.exit(1 if errs else 0)
