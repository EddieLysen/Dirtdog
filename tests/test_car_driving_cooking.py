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
        await pg.click('#btnNew'); await pg.wait_for_timeout(800)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev(f"{W}.closeModal();{G}.car={{id:'gt',px:null,py:null}};{G}.chests.car=[];")
        await ev(f"{G}.px=20*16+8;{G}.py=13*16+8")
        x0=await ev(f"{G}.px");await pg.keyboard.down('d'); await pg.wait_for_timeout(500); await pg.keyboard.up('d');x1=await ev(f"{G}.px"); print('walk',x1-x0)
        await pg.keyboard.press('v'); x0=await ev(f"{G}.px");await pg.keyboard.down('d'); await pg.wait_for_timeout(500); await pg.keyboard.up('d');x1=await ev(f"{G}.px"); print('drive',x1-x0,await ev(f"{G}.driving"))
        await pg.screenshot(path='l_drive2.png')
        await ev(f"{G}.addItem&&0;{W}.addItem('groceries',3);{W}.addItem('fish_tuna',1);{W}.cookMenu()")
        await ev("[...document.querySelectorAll('#body button.mini')].find(b=>!b.disabled&&b.textContent==='Cook').click()"); await pg.wait_for_timeout(200)
        await pg.keyboard.down(' '); await pg.wait_for_timeout(1500); await pg.keyboard.up(' '); await pg.wait_for_timeout(5000)
        print('after cook',await ev(f"{G}.inv.filter(Boolean).map(s=>s.id+':'+s.n).join(',')"))
        await ev(f"{W}.closeModal()")
        print('errs',errs); await b.close()
asyncio.run(main())
