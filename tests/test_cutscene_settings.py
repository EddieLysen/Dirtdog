"""Cutscenes: Skip button, the all / story only / off setting, skipped scenes still marked seen, Memories replays them."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.closeModal()")
        # (the test setup ends the intro by itself) play a scene and end it with the Skip button
        await ev(f"{g}.csPlay('bust',()=>{{}})"); await pg.wait_for_timeout(300)
        assert await ev(f"!!{g}.CS")
        await pg.screenshot(path='cs_skip.png')
        await pg.click('#csSkip'); await pg.wait_for_timeout(300)
        assert await ev(f"!{g}.CS")
        await ev(f"{g}.closeModal()")
        # story only: a car scene is skipped but marked seen; a chapter scene still plays
        await ev(f"{g}.AU.set.cutscenes='story'"); await ev(f"{g}.csPlay('car',()=>window.__done=1)"); await pg.wait_for_timeout(200)
        assert await ev(f"!{g}.CS") and await ev("window.__done===1") and await ev(f"{S}.cs.car===true")
        await ev(f"{g}.csWant('ch1')"); await pg.wait_for_timeout(700)
        assert await ev(f"!!{g}.CS&&{g}.CS.id==='ch1'")
        await pg.click('#csSkip'); await pg.wait_for_timeout(200)
        # off: chapter scenes are skipped too
        await ev(f"{g}.AU.set.cutscenes='off'"); await ev(f"{g}.csWant('ch2')"); await pg.wait_for_timeout(700)
        assert await ev(f"!{g}.CS") and await ev(f"{S}.cs.ch2===true")
        # Memories still replays a skipped scene
        await ev(f"{g}.csPlay('ch2',()=>{{}},true)"); await pg.wait_for_timeout(200)
        assert await ev(f"!!{g}.CS"); await pg.click('#csSkip')
        # pause menu settings: All / Story / Off
        await ev(f"{g}.AU.set.cutscenes='all';{g}.pauseMenu()"); await pg.click("#foot button:has-text('Settings')"); await pg.wait_for_timeout(150)
        await pg.locator(".pm-row", has_text='Cutscenes').locator("button:has-text('Story')").click(); await pg.wait_for_timeout(150)
        assert await ev(f"{g}.csMode()")=='story'
        print('errs',errs); await b.close()
asyncio.run(main())
