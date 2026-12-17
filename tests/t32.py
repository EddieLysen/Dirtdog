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
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{G}.dirty=20000;{W}.pawnMenu()"); await pg.wait_for_timeout(200)
        await ev("[...document.querySelectorAll('#foot button')].find(b=>b.textContent.includes('Furniture')).click()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='h_shop.png')
        for nm in ['Sofa','TV stand','Woven rug','Aquarium','Arcade','Floor lamp','Potted fern','Neon sign']:
            await ev(f"[...document.querySelectorAll('#body .item')].find(d=>d.textContent.includes('{nm}')).querySelector('button').click()"); await pg.wait_for_timeout(80)
        await ev("document.querySelector('#foot button:last-child').click()")
        await ev(f"{G}.min=14*60;{G}.props.mansion=true;{W}.goInside('mansion')"); await pg.wait_for_timeout(300)
        inv=await ev(f"{G}.inv.map((s,i)=>s?i+':'+s.id:'').filter(Boolean).join(' ')"); print(inv)
        # place each furniture by selecting slot and moving around
        spots=[(4,5,'up'),(8,5,'up'),(5,7,'down'),(13,5,'up'),(16,5,'up'),(3,9,'down'),(17,9,'down'),(12,8,'down')]
        slots=[int(x.split(':')[0]) for x in inv.split() if ':f_' in x]
        for (tx,ty,d),sl in zip(spots,slots):
            await ev(f"{G}.hot={sl};{G}.px={tx}*16+8;{G}.py={ty}*16+10;{G}.dir='{d}';{G}.face=-1"); await pg.wait_for_timeout(120)
            pr=await pg.inner_text('#prompt'); await pg.keyboard.press('e'); await pg.wait_for_timeout(120); print(sl,pr)
        await ev(f"{G}.hot=0;{G}.px=10*16+8;{G}.py=8*16+8"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='h_room.png')
        print('decor',await ev(f"JSON.stringify({G}.decor)"))
        print('errs',errs); await b.close()
asyncio.run(main())
