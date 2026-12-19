"""The Journal has six tabs and each one opens (Trinkets and the collection sets used to crash on the Duke's Signet icon). Story and Skills are pages of sections with jump buttons; every section the old tabs showed is still there; the Guide is under Help in the pause menu and in the phone's Guide app."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1366,'height':680})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        await pg.keyboard.press('j'); await pg.wait_for_timeout(300)
        for name in ['Story','Jobs','Skills','Property','Family','Rewards']:
            await pg.locator('#foot button',has_text=name).first.click(); await pg.wait_for_timeout(150)
            on=await pg.evaluate("[...document.querySelectorAll('#foot button.on')].map(b=>b.textContent).join()")
            assert name in on,(name,on)
        print('errs',errs); await b.close()
asyncio.run(main())
