import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        G="window.__g.S"
        await pg.evaluate(f"{G}.px=52*16;{G}.py=20*16;{G}.min=12*60"); await pg.wait_for_timeout(300); await pg.screenshot(path='m1.png',clip={'x':340,'y':150,'width':600,'height':300})
        await pg.evaluate(f"{G}.min=22*60"); await pg.wait_for_timeout(400); await pg.screenshot(path='m2.png',clip={'x':340,'y':150,'width':600,'height':300})
        await pg.evaluate(f"{G}.min=12*60;{G}.px=8*16;{G}.py=22*16"); await pg.wait_for_timeout(300); await pg.screenshot(path='m3.png',clip={'x':100,'y':150,'width':700,'height':400})
        await b.close()
asyncio.run(main())
