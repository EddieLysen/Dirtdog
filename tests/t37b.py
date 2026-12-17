import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)+str(e.stack)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev("document.querySelector('#foot button:last-child').click()")
        await ev(f"{G}.xp.fish=200;{W}.addItem('crabpot',1);{W}.addItem('bait',5)")
        slot=await ev(f"{G}.inv.findIndex(s=>s&&s.id==='crabpot')"); print('slot',slot); await ev(f"{G}.hot={slot}")
        for (x,y) in [(29,45),(20,41),(39,41)]:
            await ev(f"{G}.px={x}*16+8;{G}.py={y}*16+8"); await pg.wait_for_timeout(300); print(x,y,await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200)
        print('pots',await ev(f"JSON.stringify({G}.cpots)"))
        await ev(f"{W}.endDay('shelter')"); await pg.wait_for_timeout(300)
        print('pots2',await ev(f"JSON.stringify({G}.cpots)"))
        await ev(f"document.querySelectorAll('#foot button').forEach(b=>b.click());{G}.px=39*16+8;{G}.py=41*16+8"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='fi_pot.png'); print(await pg.inner_text('#prompt')); await pg.keyboard.press('e'); await pg.wait_for_timeout(200)
        print('inv',await ev(f"{G}.inv.filter(Boolean).map(s=>s.id+':'+s.n).join(',')"))
        print('errs',errs); await b.close()
asyncio.run(main())
