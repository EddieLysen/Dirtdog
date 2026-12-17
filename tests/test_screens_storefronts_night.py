import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
SPOTS=[(25,10,'boone'),(40,10,'motel'),(52,15,'casino'),(13,25,'logan'),(84,10,'sly'),(120,26,'boutique'),(48,40,'threads')]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        await pg.evaluate("const S=window.__g.S;S.unlock.harbor=S.unlock.hill=S.unlock.canyon=true;S.min=22*60;S.rain=false")
        for x,y,n in SPOTS[:int(sys.argv[1]) if len(sys.argv)>1 else 9]:
            await pg.evaluate(f"const S=window.__g.S;S.px={x}*16+8;S.py={y}*16+8;S.min=22*60;S.rain=false;document.getElementById('toasts').style.display='none'"); await pg.wait_for_timeout(250)
            await pg.screenshot(path=f'n_{n}.png')
        await b.close()
asyncio.run(main())
