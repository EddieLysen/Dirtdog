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
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        await pg.evaluate("const s=JSON.parse(JSON.stringify(window.__g.S));delete s.side;delete s.seen;delete s.collect;delete s.hit;s.story={ch:2,st:3};delete s.storyV;localStorage.setItem('g2g_save',JSON.stringify(s));location.reload()");await pg.wait_for_timeout(1500)
        await pg.wait_for_timeout(1200)
        await pg.click('#btnLoad'); await pg.wait_for_timeout(1500)
        print(await pg.evaluate("JSON.stringify([window.__g.S.side,Object.keys(window.__g.S.seen).length])"))
        print(await pg.inner_text('#quests'))
        print('errs',errs); await b.close()
asyncio.run(main())
