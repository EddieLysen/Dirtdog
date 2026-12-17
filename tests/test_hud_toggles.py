import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.keyboard.press('1'); await pg.wait_for_timeout(400)
        await pg.evaluate("document.getElementById('toasts').style.display='none'")
        await pg.screenshot(path='v_full.png')
        await pg.click('#hudTog'); await pg.click('#qTog'); await pg.click('#tutMin'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='v_min.png')
        await pg.keyboard.press('h'); await pg.wait_for_timeout(300); await pg.screenshot(path='v_none.png')
        await pg.keyboard.press('h'); await pg.click('#hudTog'); await pg.click('#qTog'); await pg.click('#tutOpen'); await pg.wait_for_timeout(300)
        print('errs',errs); await b.close()
asyncio.run(main())
