import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':860})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)+str(e.stack)[:200]))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev(f"{W}.closeModal();{G}.cs.bust=true;{G}.record=3;{G}.warrant={G}.day+5;{G}.clean=500;{G}.dirty=300")
        await ev(f"{W}.addItem('hd_white',2);{W}.addItem('w_knife',1);{W}.bust()"); await pg.wait_for_timeout(300)
        print('case',await ev(f"JSON.stringify({G}.case)"))
        await pg.screenshot(path='law_bust.png')
        await ev(f"{W}.closeModal();{W}.phoneMenu();document.querySelector('[data-app=Lawyer]').click()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='law1.png')
        await ev("document.querySelector('.ph-cnt').scrollTop=400"); await pg.wait_for_timeout(150); await pg.screenshot(path='law1b.png')
        # retain on credit
        await ev("[...document.querySelectorAll('.ph-btns button')].find(b=>/credit/.test(b.textContent)).click()"); await pg.wait_for_timeout(200)
        print('debt',await ev(f"{G}.courtDebt"),'lawyer',await ev(f"{G}.case.lawyer"))
        await ev(f"{W}.closeModal()")
        # court day: lose trial with no money -> debt
        await ev(f"{G}.clean=0;{G}.dirty=0;{G}.bank.bal=0;Math.random=()=>0.99;{G}.case.day={G}.day+1;{W}.endDay('shelter')"); await pg.wait_for_timeout(2300)
        print('court',await pg.inner_text('#mt'))
        # the summons sends you to the courthouse; the bailiff calls you up, then the judge hears the case
        await ev("[...document.querySelectorAll('#foot button')].find(b=>/Head to court/.test(b.textContent)).click()"); await pg.wait_for_timeout(700)
        for _ in range(12):
            if await ev("[...document.querySelectorAll('#foot button')].some(b=>/trial/.test(b.textContent))"): break
            await ev("document.querySelector('#foot button')&&document.querySelector('#foot button').click()"); await pg.wait_for_timeout(150)
        await ev("[...document.querySelectorAll('#foot button')].find(b=>/trial/.test(b.textContent)).click()"); await pg.wait_for_timeout(300)
        for _ in range(4):
            await ev("document.querySelector('#foot button')&&document.querySelector('#foot button').click()"); await pg.wait_for_timeout(150)
        print('debt after trial',await ev(f"Math.round({G}.courtDebt)"),'record',await ev(f"{G}.record"),'day',await ev(f"{G}.day"))
        await ev(f"{G}.clean=10000;{W}.endDay('shelter')"); await pg.wait_for_timeout(2900)
        print('after morning garnish clean',await ev(f"{G}.clean"),'debt',await ev(f"Math.round({G}.courtDebt)"))
        await ev(f"{W}.closeModal();{W}.phoneMenu()"); await pg.wait_for_timeout(200); await pg.screenshot(path='law_home.png')
        await ev("document.querySelector('[data-app=Lawyer]').click()"); await pg.wait_for_timeout(200); await pg.screenshot(path='law2.png')
        print('errs',errs); await b.close()
asyncio.run(main())
