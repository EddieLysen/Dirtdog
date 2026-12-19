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
        await pg.goto(GAME); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='y_title.png')
        await pg.click('#btnNew'); await pg.wait_for_timeout(600)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev(f"{G}.dirty=48320;{G}.clean=12650;{G}.cred=7;{G}.heat=35;window.__g.addItem('seed_kush',14);window.__g.addItem('w_bat',1)")
        await pg.wait_for_timeout(500); await pg.screenshot(path='y_hud.png')
        await ev(f"{W}.journal('rewards')"); await pg.wait_for_timeout(300); await pg.screenshot(path='y_journal.png')
        await ev("document.querySelector('#foot button:last-child').click()")
        await ev(f"{G}.story={{ch:3,st:0}};{W}.slyMenu()"); await pg.wait_for_timeout(300); await pg.screenshot(path='y_sly.png')
        await ev("document.querySelector('#foot button:last-child').click()")
        await ev(f"{G}.px=52*16+8;{G}.py=25*16+6;{G}.min=14*60"); await pg.wait_for_timeout(300); await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='y_casino.png')
        await pg.keyboard.press('m'); await pg.wait_for_timeout(300)
        print('errs',errs); await b.close()
asyncio.run(main())
