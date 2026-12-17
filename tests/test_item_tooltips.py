import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        await pg.evaluate("document.getElementById('toasts').style.display='none';window.__g.addItem('l_laptop',1);window.__g.addItem('t_pager',1);window.__g.addItem('w_bat',1);window.__g.addItem('fish_sardine',2)")
        await pg.wait_for_timeout(500); await pg.screenshot(path='i_new.png')
        el=await pg.query_selector('#hotbar [data-id="l_laptop"]'); bb=await el.bounding_box()
        await pg.mouse.move(bb['x']+20,bb['y']+20); await pg.wait_for_timeout(200); await pg.screenshot(path='i_tip.png')
        for iid in ['t_pager','w_bat','fish_sardine','seed_kush','can']:
            el=await pg.query_selector(f'#hotbar [data-id="{iid}"]')
            if el:
                bb=await el.bounding_box(); await pg.mouse.move(bb['x']+20,bb['y']+20); await pg.wait_for_timeout(150); print(iid,'|',(await pg.inner_text('#tip'))[:160].replace('\n',' / '))
        await pg.keyboard.press('i'); await pg.wait_for_timeout(300)
        el=await pg.query_selector('#body [data-id="t_pager"]'); bb=await el.bounding_box(); await pg.mouse.move(bb['x']+20,bb['y']+20); await pg.wait_for_timeout(200); await pg.screenshot(path='i_inv.png')
        print('errs',errs); await b.close()
asyncio.run(main())
