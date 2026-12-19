import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)+str(e.stack)[:300]))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(1500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        print('cs',await ev(f"{W}.CS&&{W}.CS.id")); await pg.screenshot(path='c_intro0.png')
        await pg.wait_for_timeout(2500); await pg.screenshot(path='c_intro1.png')
        await pg.keyboard.press(' '); await pg.wait_for_timeout(1500); await pg.screenshot(path='c_intro2.png')
        for i in range(12):
            await pg.keyboard.press(' '); await pg.wait_for_timeout(250)
            if await ev(f"{W}.CS&&{W}.CS.si")==2: break
        await pg.wait_for_timeout(1800); await pg.screenshot(path='c_intro3.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(600)
        print('after intro modal',await pg.inner_text('#mt'))
        await ev(f"{W}.closeModal();{G}.gear.phone=2;{G}.texts=[{{from:'Jenn',msg:'Dinner at 7.',day:1,t:400}},{{from:'Tino',msg:'On my way boss',day:1,t:420}}];{G}.unread=2;{G}.clean=900000;{G}.dirty=90000")
        await pg.keyboard.press('p'); await pg.wait_for_timeout(300); await pg.screenshot(path='p_home.png')
        await ev("document.querySelector('[data-app=Messages]').click()"); await pg.wait_for_timeout(200); await pg.screenshot(path='p_texts.png')
        await ev("document.querySelector('.ph-thr').click()"); await pg.wait_for_timeout(200); await pg.screenshot(path='p_thread.png')
        await ev("document.querySelector('.ph-back').click()");await ev("document.querySelector('.ph-back').click()")
        await ev("document.querySelector('[data-app=Garage]').click()"); await pg.wait_for_timeout(200); await pg.screenshot(path='p_garage.png')
        await ev(f"for(const k in {G}.xp){G}.xp[k]=99999;{G}.story.ch=6;{G}.stats.racesWon=9")
        await ev("document.querySelector('.ph-back').click()");await ev("document.querySelector('[data-app=Garage]').click()")
        await ev("[...document.querySelectorAll('.ph-cnt button.mini')].find(b=>b.textContent==='Buy'&&!b.disabled).click()"); await pg.wait_for_timeout(1500)
        print('cs car',await ev(f"{W}.CS&&{W}.CS.id")); await pg.screenshot(path='c_car.png'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('p'); await ev("document.querySelector('[data-app=Garage]').click()")
        btns=await ev("[...document.querySelectorAll('.ph-cnt .car-row')].map(r=>r.innerText.replace(/\\n/g,' ')).join(' || ')"); print('garage',btns[:900])
        # buy tempesta
        await ev("[...document.querySelectorAll('.ph-cnt .car-row')].find(r=>/Tempesta/.test(r.innerText)).querySelector('button').click()"); await pg.wait_for_timeout(2200)
        print('cs ex',await ev(f"{W}.CS&&{W}.CS.id")); await pg.screenshot(path='c_exotic.png'); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('p'); await ev("document.querySelector('[data-app=Garage]').click()"); await pg.wait_for_timeout(200); await pg.screenshot(path='p_garage2.png')
        await pg.keyboard.press('Escape')
        await ev(f"{G}.px=20*16+8;{G}.py=13*16+8"); await pg.keyboard.press('v'); await pg.keyboard.down('d'); await pg.wait_for_timeout(300); await pg.keyboard.up('d'); await pg.screenshot(path='c_drive.png')
        print('drip',await ev(f"{G}.driving"))
        await pg.keyboard.press('v')
        # bust cutscene
        await ev(f"{W}.addItem('bag_kush',1);{W}.bust()"); await pg.wait_for_timeout(1800); await pg.screenshot(path='c_bust.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300); print('bust modal',await pg.inner_text('#mt'))
        await ev(f"{W}.closeModal();{W}.csPlay('ch6')"); await pg.wait_for_timeout(3800); await pg.screenshot(path='c_ch6.png'); await pg.keyboard.press('Escape')
        await ev(f"{W}.csPlay('heist')"); await pg.wait_for_timeout(2500); await pg.screenshot(path='c_heist.png'); await pg.keyboard.press('Escape')
        await ev(f"{G}.side.duke.path='burn';{W}.csPlay('duke')"); await pg.wait_for_timeout(2000); await pg.screenshot(path='c_duke.png'); await pg.keyboard.press('Escape')
        await pg.keyboard.press('p'); await ev("document.querySelector('[data-app=Memories]').click()"); await pg.wait_for_timeout(200); await pg.screenshot(path='p_mem.png')
        await pg.keyboard.press('Escape')
        print('errs',errs); await b.close()
asyncio.run(main())
