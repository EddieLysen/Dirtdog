import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
SP=[(10,24,'adel'),(48,11,'jeret'),(48,41,'megan')]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        for x,y,n in SP:
            for hh in [13,22]:
                await pg.evaluate(f"const S=window.__g.S;S.px={x}*16+8;S.py={y}*16+8;S.min={hh}*60;document.getElementById('toasts').style.display='none'"); await pg.wait_for_timeout(250)
                await pg.screenshot(path=f'r_{n}{hh}.png',clip={'x':0,'y':120,'width':700,'height':420})
        print('errs',errs); await b.close()
asyncio.run(main())
