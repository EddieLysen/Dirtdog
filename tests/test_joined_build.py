"""Joined deploy build: tools/deploy/join_scripts.py joins the linked scripts into js/game.js
(as the deploy does), the joined page loads with no page errors, a new game starts, only
cloud.js and game.js are linked, and the dev tools still find the build's ?v=. The join
script also refuses a missing or non-strict file."""
import asyncio, sys, os, re, shutil, subprocess, tempfile
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, ROOT
from playwright.async_api import async_playwright
JOIN = os.path.join(ROOT, 'tools', 'deploy', 'join_scripts.py')

def site_copy(d):
    shutil.copy(os.path.join(ROOT, 'index.html'), d)
    for n in ['css', 'js', 'icons']:
        shutil.copytree(os.path.join(ROOT, n), os.path.join(d, n))
    for n in ['manifest.webmanifest', 'sw.js']:
        shutil.copy(os.path.join(ROOT, n), d)
    os.symlink(os.path.join(ROOT, 'audio'), os.path.join(d, 'audio'))  # big, and only read

def join(d):
    return subprocess.run([sys.executable, JOIN, d], capture_output=True, text=True)

async def main():
    tmp = tempfile.mkdtemp(prefix='dd_joined_')
    try:
        site = os.path.join(tmp, 'site'); os.mkdir(site); site_copy(site)
        linked = re.findall(r'<script src="(js/[^"]+)"', open(os.path.join(site, 'index.html')).read())
        r = join(site); print(r.stdout.strip()); assert r.returncode == 0, r.stderr
        html = open(os.path.join(site, 'index.html')).read()
        tags = re.findall(r'<script src="([^"]+)"', html)
        assert tags == ['js/core/cloud.js', 'js/game.js'], tags
        game = open(os.path.join(site, 'js', 'game.js')).read()
        assert game.startswith("'use strict';\n") and game.count("\n'use strict';") == 0
        for s in linked[1:]:
            assert '// ---- ' + s + ' ----\n' in game, s
            assert os.path.isfile(os.path.join(site, s)), s  # the original files stay in the site
        # the deploy's cache-busting step, as in deploy-pages.yml
        html = re.sub(r'(href="css/[^"?]+\.css|src="js/[^"?]+\.js)"', r'\1?v=testbld"', html)
        open(os.path.join(site, 'index.html'), 'w').write(html)
        url = 'file://' + os.path.join(site, 'index.html')
        async with async_playwright() as p:
            b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 800})
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            await setup(pg); await pg.goto(url + '?dev=1'); await pg.wait_for_timeout(900)
            assert await pg.evaluate("typeof window.__g==='object'")
            # dev tools load with the build's ?v=, found from the game.js tag
            assert await pg.evaluate("window.__devVersion") == '?v=testbld'
            await pg.wait_for_function("!!window.__dev", timeout=5000)
            # a new game starts
            await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
            assert await pg.evaluate("!!window.__g.S && window.__g.S.day>=1")
            await pg.wait_for_timeout(600)
            await b.close()
        print('errs', errs)
        assert not errs, errs
        # refusals: a missing file, a non-strict file after strict ones, a second run
        for case in ['missing', 'loose', 'again']:
            d = os.path.join(tmp, case); os.mkdir(d)
            shutil.copy(os.path.join(ROOT, 'index.html'), d); shutil.copytree(os.path.join(ROOT, 'js'), os.path.join(d, 'js'))
            last = os.path.join(d, linked[-1])
            if case == 'missing': os.remove(last)
            if case == 'loose': open(last, 'w').write('var loose = 1;\n')
            if case == 'again': assert join(d).returncode == 0
            before = open(os.path.join(d, 'index.html')).read()
            r = join(d); print(case, r.returncode, r.stderr.strip())
            assert r.returncode != 0 and open(os.path.join(d, 'index.html')).read() == before, case
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print('joined build ok')
asyncio.run(main())
