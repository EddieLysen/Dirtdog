import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd();window.__g.closeModal()')
        for d in [1,20,21,40,41,60,61,80,81,94,98]:
            await pg.evaluate(f"window.__g.S.day={d}"); await pg.wait_for_timeout(120)
            print(d,(await pg.inner_text('#clock')).split('\n')[0])
        print('errs',errs); await b.close()
asyncio.run(main())
