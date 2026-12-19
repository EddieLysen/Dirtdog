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
        await pg.click('#btnNew'); await pg.wait_for_timeout(600)
        await pg.evaluate("const S=window.__g.S;S.story={ch:3,st:1};S.props.apt=true;S.visited.flats=true;S.ach.sell=2")
        await pg.wait_for_timeout(500); await pg.screenshot(path='z_hud.png')
        await pg.evaluate("window.__g.journal('skills','prog')"); await pg.wait_for_timeout(300); await pg.screenshot(path='z_prog.png')
        print('errs',errs); await b.close()
asyncio.run(main())
