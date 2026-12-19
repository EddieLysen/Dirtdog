"""The tutorial: ten short steps, one action each, on a quiet screen. Also the first four Chapter 1 objectives and what they pay."""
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
        # every step: at most 30 words in at most two sentences, and the steps you act on name a key
        steps=await ev("TUT.map(s=>({t:s.t,d:s.d,ack:!!s.ack}))"); assert len(steps)==10 and await ev("TUT_V")==2
        import re
        for i,st in enumerate(steps):
            txt=re.sub(r'</kbd><kbd>',' ',st['d']); txt=re.sub(r'<[^>]+>','',txt)
            assert len(txt.split())<=30, (st['t'],len(txt.split()))
            assert len(re.findall(r'[.?!](?:\\s|$)',txt))<=2, st
            if i not in (6,8): assert '<kbd>' in st['d'], st
        # the first four objectives: one plain sentence each, and a reward that says what it is for
        obj=await ev("STORY[0].steps.slice(0,4).map(s=>({t:s.t,d:s.d}))")
        for o in obj:
            assert len(o['d'].split())<=25 and o['d'].count('.')==1 and o['d'].endswith('.') and len(o['t'].split())<=4, o
        assert [o['t'] for o in obj]==['Pick the plant','Sell 3 bags','Plant your seeds','Do a board job'] and await ev("STORY[0].steps.length")==5
        # old saves still land on the same steps
        assert await ev("fromSave({day:3,xp:{},inv:[],story:{ch:0,st:2}}).story.st")==await ev("STORY[0].steps.findIndex(s=>s.t==='Sell 3 bags')")
        # while it runs: no key list, no story bar next to the tutorial's own arrow, no rewards pill
        vis="(id)=>{const e=document.getElementById(id);return !!e&&getComputedStyle(e).display!=='none'}"
        assert await ev("tutQuiet()")
        assert not await ev(f"({vis})('help')") and not await ev(f"({vis})('navBar')") and not await ev(f"({vis})('navRw')")
        assert await ev("document.querySelectorAll('#quests .q').length")==1
        await pg.keyboard.down('d'); await pg.wait_for_timeout(900); await pg.keyboard.up('d'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('2'); await pg.wait_for_timeout(300)
        # a finished step moves the card on without another toast
        assert await ev(f"{G}.tut.i")>=1 and 'Tutorial:' not in await pg.inner_text('#toasts')
        # rewards: nothing but the job pays cash, each one is an item for the next step, and the cash total went down
        d0=await ev(f"{G}.dirty"); inv0=await ev("['bag_kush','seed_kush'].map(x=>countItem(x))"); out=[]
        for i in range(4):
            out.append(await ev(f"(()=>{{const b={G}.dirty,r=STORY[0].steps[{i}].rw();return [r,{G}.dirty-b]}})()"))
        assert [o[1] for o in out]==[0,0,0,30], out
        assert await ev("['bag_kush','seed_kush'].map(x=>countItem(x))")==[inv0[0]+1,inv0[1]+1]
        assert all(':' in o[0] for o in out) and 'sell' in out[0][0] and 'seed' in out[1][0] and 'Energy' in out[2][0] and 'seeds' in out[3][0], out
        await ev(f"{G}.dirty={d0};{G}.rep-=5;removeItem('bag_kush',1);removeItem('seed_kush',1)")
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t3.png')
        # plant both via direct state
        await ev(f"{G}.plants.alley[0]={{strain:'kush',days:0,w:false}};{G}.plants.alley[1]={{strain:'kush',days:0,w:false}};{G}.stats.planted=2"); await pg.wait_for_timeout(300)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t4.png')
        await ev(f"{G}.plants.alley.forEach(p=>p&&(p.w=true))"); await pg.wait_for_timeout(200)
        await pg.keyboard.press('j'); await pg.wait_for_timeout(300); await pg.screenshot(path='u_journal.png'); await pg.keyboard.press('Escape')
        await pg.keyboard.press('m'); await pg.wait_for_timeout(300); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t7.png')
        await ev(f"{G}.stats.quests=1"); await pg.wait_for_timeout(300)
        # dinner step before 5pm: no arrow home yet, the story bar leads; from 5pm the tutorial's arrow takes over
        await ev(f"{G}.tut.dog=true;{G}.stats.harvested=1;{G}.plants.alley[2]=null;{G}.potsOwned=2;{G}.stats.sold=1"); await pg.wait_for_timeout(400)
        assert await ev(f"{G}.tut.i")==6 and await ev("TUT[6].tg()") is None and not await ev("tutNavOff()") and await ev(f"{G}.flags.dinTxt")
        m0=await ev(f"{G}.min"); await ev(f"{G}.min=18*60"); assert await ev("TUT[6].tg()") and await ev("tutNavOff()"); await ev(f"{G}.min={m0}")
        # a featured job finished during the tutorial: it counts now, the crate waits; pinning a goal says nothing yet
        await ev(f"(()=>{{genBoard();const q={G}.board.find(q=>q.feat);baseline(q);{G}.active.push(q);completeQuest(q)}})()")
        assert await ev(f"{G}.stats.featured")==1 and await ev(f"{G}.flags.tutCrate")=='common' and not await ev(f"({G}.crates||{{}}).common")
        await ev("document.getElementById('toasts').innerHTML='';goalSet(goalTargets().find(x=>x.k==='gear'&&x.id==='bag'))")
        assert await ev(f"{G}.pin.id")=='bag' and 'Pinned' not in await pg.inner_text('#toasts')
        assert not await ev(f"({vis})('goalPin')")
        await ev("newItemCard('fert')"); await pg.wait_for_timeout(200)
        assert not await ev(f"({vis})('newcard')") and await ev("newQ.includes('fert')")
        await ev(f"{W}.endDay('shelter')"); await pg.wait_for_timeout(1500)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])"))
        await ev("document.querySelectorAll('#foot button').forEach(b=>b.click())")
        await ev(f"{G}.plants.alley.forEach(p=>p&&(p.w=true))"); await pg.wait_for_timeout(300)
        await ev(f"{G}.stats.harvested=1;{G}.stats.sold=1"); await pg.wait_for_timeout(300)
        print('step',await ev(f"JSON.stringify([{G}.tut,{G}.plants.alley.slice(0,2),{G}.hot,{G}.active.length,{G}.day])")); await pg.screenshot(path='u_t12.png')
        await ev("document.getElementById('tutNext').click()"); await pg.wait_for_timeout(200)
        await ev("document.getElementById('tutNext').click()"); await pg.wait_for_timeout(400)
        print('done',await ev(f"JSON.stringify({G}.tut)"),await ev(f"{G}.dirty"))
        # finished: $30, and everything that was held back arrives
        assert not await ev(f"{G}.tut.on") and not await ev("tutQuiet()")
        # ...one thing at a time: the screen first, the crate after 6 seconds, new-item cards after 12
        await pg.wait_for_timeout(1500)
        assert await ev(f"{G}.flags.tutCrate")=='common' and not await ev(f"({vis})('newcard')") and not await ev("document.body.classList.contains('tutq')")
        await ev("tutEndAt=performance.now()-7000"); await pg.wait_for_timeout(700)
        assert await ev(f"{G}.crates.common")==1 and not await ev(f"{G}.flags.tutCrate") and not await ev(f"({vis})('newcard')")
        await ev("tutEndAt=performance.now()-13000"); await pg.wait_for_timeout(700)
        assert await ev(f"({vis})('newcard')")
        assert await ev(f"{G}.crates.common")==1 and not await ev(f"{G}.flags.tutCrate") and await ev(f"({vis})('goalPin')") and not await ev("document.body.classList.contains('tutq')")
        print('errs',errs); await b.close()
asyncio.run(main())
