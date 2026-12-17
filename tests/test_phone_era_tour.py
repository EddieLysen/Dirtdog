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
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await pg.wait_for_timeout(600);await ev("document.querySelector('#foot button:last-child').click()")
        close="window.__g.closeModal()"
        # phone
        await pg.keyboard.press('p'); await pg.wait_for_timeout(300); await pg.screenshot(path='l_phone.png')
        print('phone', (await pg.inner_text('#phScreen'))[:200].replace('\n',' | '));await ev(close)
        await ev(f"{G}.gear.phone=2;{G}.clean=60000;{G}.dirty=20000;{G}.xp.hustle=5000;{G}.xp.player=3000;{G}.xp.grow=3000;{G}.xp.thief=2000;{G}.story.ch=5")
        print('lv',await ev(f"['hustle','player','grow','thief'].map(k=>k+window.__g.S.xp[k]).join()"))
        # bank
        await ev(f"{W}.bankMenu()"); await ev("[...document.querySelectorAll('#foot button')].find(b=>/Deposit \\$500/.test(b.textContent)).click()")
        print('bank',await ev(f"{G}.bank.bal"))
        # delivery
        await ev(f"{W}.deliveryMenu()"); await ev("document.querySelector('#body button.mini').click()")
        print('orders',await ev(f"JSON.stringify({G}.orders)"))
        # crew
        await ev(f"{W}.crewMenu()"); await pg.wait_for_timeout(100); await pg.screenshot(path='l_crew.png')
        await ev("[...document.querySelectorAll('#body button.mini')].filter(b=>b.textContent==='Hire'&&!b.disabled).forEach((b,i)=>{if(i<2)b.click()})")
        await ev(f"{W}.crewMenu()");await ev("[...document.querySelectorAll('#body button.mini')].filter(b=>b.textContent==='Hire'&&!b.disabled).slice(0,1).forEach(b=>b.click())")
        print('crew',await ev(f"JSON.stringify({G}.crew)"))
        # put product in alley chest for runner and seeds for grower
        await ev(f"{W}.addItem('bag_kush',5,{G}.chests.alley,36);{W}.addItem('seed_kush',3,{G}.chests.alley,36)")
        # car
        await ev(f"{W}.carMenu()"); await ev("[...document.querySelectorAll('#body button.mini')].find(b=>b.textContent==='Buy'&&!b.disabled).click()")
        await pg.wait_for_timeout(300);await ev("window.__g.csEnd()")
        print('car',await ev(f"JSON.stringify({G}.car)"),await ev(f"{G}.clean"))
        await ev(close); await pg.wait_for_timeout(100)
        await ev(f"{G}.scene='town';{G}.px=60*16+8;{G}.py=20*16+8")
        await pg.keyboard.press('v'); await pg.wait_for_timeout(100); print('driving',await ev(f"{G}.driving"))
        x0=await ev(f"{G}.px"); await pg.keyboard.down('d'); await pg.wait_for_timeout(600); await pg.keyboard.up('d'); x1=await ev(f"{G}.px"); print('moved',x1-x0)
        await pg.screenshot(path='l_drive.png')
        await pg.keyboard.press('v'); print('parked',await ev(f"JSON.stringify({G}.car)"))
        await pg.wait_for_timeout(200); print('prompt',await pg.inner_text('#prompt'))
        # race at night
        await ev(f"{G}.min=22*60;{W}.syncSide()"); print('dez',await ev(f"{W}.npcs.some(n=>n.key==='dez')"))
        await ev(f"{W}.raceMenu()"); await pg.wait_for_timeout(100); await pg.screenshot(path='l_race.png'); await ev(close)
        # cooking
        await ev(f"{W}.addItem('groceries',5);{W}.addItem('fish_perch',2)")
        await ev(f"{W}.cookMenu()"); await pg.wait_for_timeout(100); await pg.screenshot(path='l_cook.png')
        print('cook body',(await pg.inner_text('#body'))[:300].replace('\n',' | '))
        await ev(close)
        # bust -> court
        await ev(close);await ev(f"{W}.addItem('bag_kush',2);{W}.bust()"); await pg.wait_for_timeout(300);await ev("window.__g.csEnd()");await pg.wait_for_timeout(300); print('bust',(await pg.inner_text('#body'))[:400].replace('\n',' | '))
        print('case',await ev(f"JSON.stringify({G}.case)"))
        await ev("document.querySelector('#foot button').click()"); await pg.wait_for_timeout(300)
        print('after day',await ev(f"{G}.day"),'inv groc',await ev(f"{G}.inv.filter(Boolean).map(s=>s.id+':'+s.n).join(',')"))
        print('crew after',await ev(f"JSON.stringify({G}.crew.map(c=>c.name+':'+c.last))"))
        await ev(f"{G}.min=10*60;{W}.lawyerMenu()"); await pg.wait_for_timeout(100); await pg.screenshot(path='l_law.png')
        await ev("[...document.querySelectorAll('button')].find(b=>/Retain her/.test(b.textContent)).click()")
        for i in range(6):
            if await ev(f"{G}.day>={G}.case.day"): break
            await ev(f"{W}.closeModal();{W}.endDay('shelter')"); await pg.wait_for_timeout(200)
        await pg.wait_for_timeout(1800); print('court modal',(await pg.inner_text('#mt')),(await pg.inner_text('#body'))[:200].replace('\n',' '))
        await pg.screenshot(path='l_court.png')
        # the summons sends you to the courthouse, where the judge asks for a plea
        await ev("[...document.querySelectorAll('#foot button')].find(b=>/Head to court/.test(b.textContent)).click()"); await pg.wait_for_timeout(700)
        for _ in range(12):
            if await ev("[...document.querySelectorAll('#foot button')].some(b=>/^\\d*\\.? ?Plead guilty$/.test(b.textContent.trim())||/Plead/.test(b.textContent))"): break
            await ev("document.querySelector('#foot button')&&document.querySelector('#foot button').click()"); await pg.wait_for_timeout(150)
        await ev("[...document.querySelectorAll('#foot button')].find(b=>/Plead/.test(b.textContent)).click()"); await pg.wait_for_timeout(200)
        for _ in range(3):
            await ev("document.querySelector('#foot button')&&document.querySelector('#foot button').click()"); await pg.wait_for_timeout(150)
        print('record',await ev(f"{G}.record"),await ev(f"{G}.probation"))
        # seasons
        await ev(f"{G}.day=86;{W}.calendarApp()"); print('cal',(await pg.inner_text('#body'))[:200].replace('\n',' '))
        await ev(close); await ev(f"{G}.scene='town';{G}.min=12*60"); await pg.wait_for_timeout(400); await pg.screenshot(path='l_winter.png')
        print('clock',await pg.inner_text('#clock'))
        # duke
        await ev(f"{G}.side.duke.st=0;{W}.dukeNight()"); print('texts',await ev(f"{G}.texts.length"))
        await ev(f"{G}.side.duke.st=1;{G}.side.duke.found=[];{G}.min=22*60;{G}.px=110*16+8;{G}.py=51*16+8"); await pg.wait_for_timeout(300); print('duke prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('p'); await pg.wait_for_timeout(200); await pg.screenshot(path='l_phone2.png')
        await ev(close)
        print('errs',errs); await b.close()
asyncio.run(main())
