"""Versioning and patch notes: package.json, CHANGELOG.md and the generated
patch notes agree; the title screen shows the version; the patch notes open
from the title screen and the pause menu; the deploy publishes them."""
import asyncio,sys,os,json,re,shutil,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, ROOT
from playwright.async_api import async_playwright
ver=json.load(open(os.path.join(ROOT,'package.json')))['version']
js=open(os.path.join(ROOT,'js','data','patch-notes.js')).read()
assert f'const GAME_VERSION = "{ver}";' in js, 'js/data/patch-notes.js is stale: run node tools/release/sync.mjs'
cl=open(os.path.join(ROOT,'CHANGELOG.md')).read()
assert re.search(r'^## '+re.escape(ver)+r'\b',cl,re.M), f'CHANGELOG.md has no entry for {ver}'
assert os.path.isfile(os.path.join(ROOT,'patch-notes','index.html'))
cfg=json.load(open(os.path.join(ROOT,'.changeset','config.json')))
assert cfg['baseBranch']=='dev' and cfg['privatePackages']['version'], cfg
wf=open(os.path.join(ROOT,'.github','workflows','deploy-pages.yml')).read()
assert 'patch-notes' in wf and 'gh release create' in wf, 'deploy workflow must publish patch notes and make the release'
if shutil.which('node'):  # the generated files match CHANGELOG.md exactly
    r=subprocess.run(['node',os.path.join(ROOT,'tools','release','sync.mjs'),'--check'],capture_output=True,text=True)
    assert r.returncode==0, r.stderr
    r=subprocess.run(['node',os.path.join(ROOT,'tools','release','sync.mjs'),'--notes',ver],capture_output=True,text=True)
    assert r.returncode==0 and r.stdout.strip().startswith(('- ','###')), r.stdout+r.stderr
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        t=await pg.text_content('#ver')
        assert t.startswith('v'+ver) and 'Patch notes' in t, t
        await pg.click('#ver a'); await pg.wait_for_timeout(200)
        assert (await pg.text_content('#mt')).startswith('Patch notes'), await pg.text_content('#mt')
        n=await pg.evaluate("document.querySelectorAll('#body .pn').length")
        assert n==await pg.evaluate("PATCH_NOTES.length") and n>=1, n
        assert ver in await pg.text_content('#body .pn h3')
        await pg.screenshot(path='trelease_title.png')
        await pg.click("#foot button:has-text('Close')"); await pg.wait_for_timeout(150)
        # in game: pause menu -> Patch notes -> Back returns to the pause menu
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        await pg.evaluate("window.__g.csEnd&&window.__g.csEnd()"); await pg.wait_for_timeout(300)
        await pg.evaluate("closeModal();pauseMenu()"); await pg.wait_for_timeout(150)
        await pg.click("#foot button:has-text('Help')"); await pg.wait_for_timeout(150)
        await pg.click("#body button:has-text('Patch notes')"); await pg.wait_for_timeout(150)
        assert (await pg.text_content('#mt')).startswith('Patch notes')
        await pg.click("#foot button:has-text('Back')"); await pg.wait_for_timeout(150)
        assert await pg.text_content('#mt')=='Paused'
        # the standalone page
        await pg.goto('file://'+os.path.join(ROOT,'patch-notes','index.html')); await pg.wait_for_timeout(200)
        assert await pg.locator(f'section[id="v{ver}"]').count()==1
        print('errs',errs); await b.close()
asyncio.run(main())
