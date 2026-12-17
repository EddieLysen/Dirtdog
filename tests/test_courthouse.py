"""Courthouse: summons on court day, the courtroom with Judge Holloway, community service in the park, the clerk, missing court."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        async def click_until(rx, n=14):
            for _ in range(n):
                if await ev(f"[...document.querySelectorAll('#foot button')].some(b=>/{rx}/.test(b.textContent))"): return True
                await ev("document.querySelector('#foot button')&&document.querySelector('#foot button').click()"); await pg.wait_for_timeout(150)
            return False
        # the courthouse stands on Fifth Street
        assert await ev("buildings.some(b=>b.kind==='court'&&b.name==='COURTHOUSE')")
        # a case due today: the summons, then the courtroom
        await ev(f"{S}.case={{day:{S}.day,sev:2,parts:[['Base',1],['Prior',1]],raw:2,lawyer:false}};{S}.dirty=2000;{S}.clean=0;{g}.courtSummons()"); await pg.wait_for_timeout(200)
        assert 'Court date' in await pg.inner_text('#mt')
        await pg.click("#foot button:has-text('Head to court')",force=True); await pg.wait_for_timeout(700)
        assert await ev(f"{S}.scene")=='court'
        assert await click_until('community service')
        await pg.screenshot(path='court_hearing.png')
        await pg.click("#foot button:has-text('community service')",force=True); await pg.wait_for_timeout(300)
        await click_until('xxx',4)
        cs=await ev(f"{S}.cserv"); assert cs and cs['need']==8 and not await ev(f"{S}.case"),cs
        assert await ev(f"{S}.record")==1
        await ev(f"{g}.closeModal()"); await pg.screenshot(path='court_room.png')
        # bag the trash in the park
        await ev(f"{S}.scene='town';{S}.energy=100;for(let i=0;i<8;i++){g}.servicePick(i)"); await pg.wait_for_timeout(200)
        assert await ev(f"!{S}.cserv") and await ev(f"{S}.stats.service")==1
        # trash shows in the park while a sentence is open
        await ev(f"{g}.startService(5,2);{S}.px=30*16;{S}.py=20*16;{S}.min=12*60"); await pg.wait_for_timeout(600)
        await pg.screenshot(path='court_service.png')
        # skipping community service -> warrant
        await ev(f"{S}.day={S}.cserv.due+1"); await pg.wait_for_timeout(900)
        assert await ev(f"!{S}.cserv") and await ev(f"{S}.warrant>{S}.day")
        # the clerk clears the warrant if you turn yourself in
        await ev(f"{S}.clean=5000;{g}.clerkMenu()"); await pg.click("#foot button:has-text('Turn yourself in')",force=True); await pg.wait_for_timeout(200)
        assert not await ev(f"{S}.warrant>{S}.day")
        # missing court after 4pm issues a warrant
        await ev(f"{g}.closeModal();{S}.scene='town';{S}.case={{day:{S}.day,sev:1,parts:[['Base',1]],raw:1,lawyer:false}};{S}.min=17*60"); await pg.wait_for_timeout(900)
        assert await ev(f"!{S}.case") and await ev(f"{S}.warrant>{S}.day")
        # sealing a prior needs a good path
        await ev(f"{S}.record=2;{S}.clean=100000;{S}.karma=20;{g}.clerkMenu()"); await pg.click("#foot button:has-text('Seal a prior')",force=True); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.record")==1
        print('errs',errs); await b.close()
asyncio.run(main())
