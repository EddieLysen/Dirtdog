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
        await ev(f"{G}.min=10*60;{G}.day=2;{W}.goInside('home')"); await pg.wait_for_timeout(300)
        await ev(f"{W}.familyMenu('jenn')"); await pg.wait_for_timeout(300); await pg.screenshot(path='f_menu.png')
        print(await pg.inner_text('#foot'))
        await ev("[...document.querySelectorAll('#foot button')].find(b=>b.textContent.includes(\"Today's plan\")).click()"); await pg.wait_for_timeout(300)
        print(await pg.inner_text('#body'))
        await ev("document.querySelector('#foot button').click()"); await pg.wait_for_timeout(500)
        print('fam',await ev(f"JSON.stringify({G}.fam)"),await ev(f"{G}.scene"))
        # walk a bit
        await pg.keyboard.down('a'); await pg.wait_for_timeout(1200); await pg.keyboard.up('a'); await pg.keyboard.down('w'); await pg.wait_for_timeout(800); await pg.keyboard.up('w')
        await pg.wait_for_timeout(500); await pg.screenshot(path='f_walk.png')
        # try selling
        await ev(f"{W}.addItem('bag_kush',3)")
        print('quests',await pg.inner_text('#quests'))
        m=await ev(f"{G}.fam.mission.id"); print('mission',m)
        tg={'pier':(29,46.5),'catch':(28,18),'stroll':(29,46.5),'canyon':(135,23)}
        if m in tg:
            x,y=tg[m]; await ev(f"{G}.min=18.5*60;{G}.px={x}*16+8;{G}.py={y}*16+8"); await pg.wait_for_timeout(800); await pg.screenshot(path='f_done.png')
            for i in range(6): await pg.keyboard.press('1'); await pg.wait_for_timeout(150)
        print('fam2',await ev(f"JSON.stringify([{G}.fam,{G}.home.love])"))
        await ev(f"{G}.min=21*60+5"); await pg.wait_for_timeout(500)
        print('fam3',await ev(f"JSON.stringify({G}.fam)"))
        print('errs',errs); await b.close()
asyncio.run(main())
