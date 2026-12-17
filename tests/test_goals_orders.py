"""Pinned goal chip, chapter payout screen, laundry upgrades and big orders from regulars."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none'")
        # pin a goal from the journal: the chip tracks it
        await ev("journal('prog')"); await pg.wait_for_timeout(200)
        await pg.click('#goalPick'); await pg.wait_for_timeout(200)
        assert "Michael's Apartments" in await pg.inner_text('#body')
        await ev(f"{S}.clean=1000;goalSet(goalTargets().find(t=>t.id==='apt'));{g}.closeModal()"); await pg.wait_for_function("document.getElementById('goalPin')&&document.getElementById('goalPin').innerText.includes('to go')",timeout=5000)
        chip=await pg.inner_text('#goalPin'); assert "Michael's Apartments" in chip and '$2,500 clean to go' in chip, chip
        await pg.screenshot(path='goal_chip.png')
        await ev(f"{S}.clean=4000"); await pg.wait_for_function("window.__g.S.pin&&window.__g.S.pin.ready",timeout=5000)
        assert 'Ready to buy' in await pg.inner_text('#goalPin') and await ev(f"{S}.pin.ready")
        await ev(f"{S}.props.apt=true"); await pg.wait_for_function("!window.__g.S.pin&&document.getElementById('cel')&&document.getElementById('cel').innerText.includes('GOAL REACHED')",timeout=5000)
        assert await ev(f"{S}.pin")is None and 'GOAL REACHED' in await pg.inner_text('#cel')
        await pg.wait_for_timeout(300)
        # chapter payout: cash, cred, a key, and what's next
        k0=await ev(f"{S}.keys"); await ev(f"{S}.story.st=STORY[0].steps.length-1;storyAdvance()"); await pg.wait_for_timeout(300)
        assert await ev(f"{S}.story.ch")==1 and await ev(f"{S}.keys")==k0+1
        log=await ev(f"JSON.stringify({S}.celLog.find(e=>e.k==='ch'))"); assert 'CHAPTER 1 COMPLETE' in log and 'crate key' in log and 'Gutter Glue' in log, log
        # laundry upgrades cost dirty cash and raise the nightly cap
        c0=await ev("laundryCap()"); await ev(f"{S}.dirty=20000;laundryMenu()"); await pg.wait_for_timeout(200)
        await pg.locator('#foot button', has_text='Upgrade').click(); await pg.wait_for_timeout(200)
        assert await ev("laundryCap()")==c0+1500 and await ev(f"{S}.dirty")==8000
        await ev(f"{g}.closeModal()")
        # big order: a trusted regular texts, handing it over pays and builds trust
        await ev(f"{S}.rep=120;{S}.regs={{down_0:{{name:'Lefty Ray',dist:'down',look:{{}},deals:9,burned:false,met:1}}}};{S}.bulkLast=-5")
        for i in range(60):
            if await ev(f"!!{S}.bulk"): break
            await ev("bulkDay()")
        B=await ev(f"{S}.bulk"); assert B and B['reg']=='down_0' and B['n']>=12, B
        await ev(f"{g}.addItem('{B['item']}',{B['n']});{S}.scene='town';{S}.px=30*16;{S}.py=20*16;{S}.dirty=0;bulkMenu()"); await pg.wait_for_timeout(200)
        await pg.screenshot(path='goal_bulk.png')
        await pg.locator('#foot button', has_text='Hand over').click(); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.dirty")==B['pay'] and await ev(f"{S}.regs.down_0.deals")==11 and await ev(f"{S}.bulk") is None
        # a missed order costs trust
        await ev(f"{S}.bulk={{reg:'down_0',item:'bag_kush',n:5,pay:100,due:{S}.day-1}};bulkDay()")
        assert await ev(f"{S}.regs.down_0.deals")==8 and await ev(f"{S}.bulk") is None
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
