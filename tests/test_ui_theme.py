"""UI look: neon noir by default, parchment from the pause menu, kept after a reload; the generated theme is current."""
import asyncio,sys,os,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
async def main():
    # css/theme-noir.css must match what the generator makes from the current CSS
    before=open(os.path.join(ROOT,'css/theme-noir.css')).read()
    subprocess.run([sys.executable,os.path.join(ROOT,'tools/theme/gen_noir.py')],check=True,capture_output=True)
    after=open(os.path.join(ROOT,'css/theme-noir.css')).read()
    assert before==after,'css/theme-noir.css is out of date: run python tools/theme/gen_noir.py'
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; ev=pg.evaluate
        assert await ev("document.body.classList.contains('noir')")
        bg=await ev("getComputedStyle(document.getElementById('hud')).backgroundImage")
        assert '23, 16, 38' in bg or '26, 18, 41' in bg, bg
        # timing bars (pickpocket, locks, cooking heat) keep a gold zone and a white marker in noir
        await ev("lockGame({title:'Pick',text:'x',pins:3},()=>{})"); await pg.wait_for_timeout(100)
        z=await ev("getComputedStyle(document.getElementById('lkz')).backgroundImage")
        m=await ev("getComputedStyle(document.getElementById('lkm')).backgroundColor")
        assert '255, 223, 138' in z, z
        assert m=='rgb(255, 255, 255)', m
        await ev(f"{g}.closeModal()"); await pg.wait_for_timeout(100)
        await ev(f"{g}.pauseMenu('settings')"); await pg.locator(".pm-row", has_text='Look').locator("button:has-text('Parchment')").click(); await pg.wait_for_timeout(100)
        assert not await ev("document.body.classList.contains('noir')")
        assert await pg.locator(".pm-row", has_text='Look').locator("button.on").inner_text()=='Parchment'
        await pg.reload(); await pg.wait_for_timeout(900)
        assert not await ev("document.body.classList.contains('noir')")
        await ev(f"{g}.AU.set.theme='noir';applyTheme()")
        assert await ev("document.body.classList.contains('noir')")
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
