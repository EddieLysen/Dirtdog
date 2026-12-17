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
        await pg.click('#btnHow'); await pg.wait_for_timeout(300); await pg.screenshot(path='u_guide.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.click('#btnNew'); await pg.wait_for_timeout(700); await pg.screenshot(path='u_offer.png')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(400)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await pg.screenshot(path='u_t1.png')
        await pg.keyboard.down('d'); await pg.wait_for_timeout(900); await pg.keyboard.up('d'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('2'); await pg.wait_for_timeout(300)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t3.png')
        # plant both via direct state
        await ev(f"{G}.plants.alley[0]={{strain:'kush',days:0,w:false}};{G}.plants.alley[1]={{strain:'kush',days:0,w:false}};{G}.stats.planted=2"); await pg.wait_for_timeout(300)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t4.png')
        await ev(f"{G}.plants.alley.forEach(p=>p&&(p.w=true))"); await pg.wait_for_timeout(200)
        await pg.keyboard.press('j'); await pg.wait_for_timeout(300); await pg.screenshot(path='u_journal.png'); await pg.keyboard.press('Escape')
        await pg.keyboard.press('m'); await pg.wait_for_timeout(300); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t7.png')
        await ev(f"{G}.stats.quests=1"); await pg.wait_for_timeout(300)
        await ev(f"{W}.endDay('shelter')"); await pg.wait_for_timeout(1500)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])"))
        await ev("document.querySelectorAll('#foot button').forEach(b=>b.click())")
        await ev(f"{G}.plants.alley.forEach(p=>p&&(p.w=true))"); await pg.wait_for_timeout(300)
        await ev(f"{G}.stats.harvested=1;{G}.stats.sold=1"); await pg.wait_for_timeout(300)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t12.png')
        await ev("document.getElementById('tutNext').click()"); await pg.wait_for_timeout(200)
        await ev("document.getElementById('tutNext').click()"); await pg.wait_for_timeout(400)
        print('done',await ev(f"JSON.stringify({G}.tut)"),await ev(f"{G}.dirty"))
        print('errs',errs); await b.close()
asyncio.run(main())
