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
        await pg.screenshot(path='u0.png')
        await pg.click('#btnNew'); await pg.wait_for_timeout(600)
        G="window.__g.S"
        await pg.evaluate(f"{G}.px=17*16;{G}.py=6*16"); await pg.wait_for_timeout(300); await pg.screenshot(path='u1.png')
        await pg.evaluate(f"{G}.px=52*16;{G}.py=27*16;{G}.dirty=1234;{G}.chips=300"); await pg.wait_for_timeout(300); await pg.screenshot(path='u2.png')
        await pg.evaluate(f"{G}.min=22*60"); await pg.wait_for_timeout(500); await pg.screenshot(path='u3.png')
        await pg.evaluate(f"{G}.min=12*60;{G}.px=12*16+8;{G}.py=24*16+6"); await pg.wait_for_timeout(200)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300); await pg.screenshot(path='u4.png'); await pg.keyboard.press('Escape')
        await pg.keyboard.press('j'); await pg.wait_for_timeout(200); await pg.keyboard.press('3'); await pg.wait_for_timeout(200); await pg.screenshot(path='u5.png')
        print(errs); await b.close()
asyncio.run(main())
