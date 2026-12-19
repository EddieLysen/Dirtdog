"""The first-day lessons (the old tutorial, now part of the one lessons system): ten short steps in order, one action each, on a quiet screen; the bar at the top points at the step once its card is read; Skip the tips ends them. Also the first four Chapter 1 objectives and what they pay."""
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
        await pg.evaluate("window.__lessonsOn=true")
        await pg.click('#btnNew'); await pg.wait_for_timeout(700); await pg.screenshot(path='u_offer.png')
        assert 'Show me the ropes' in await pg.inner_text('#foot')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(400)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        # there is one teaching system: no tutorial card, no tutorial state
        assert await ev("typeof TUT==='undefined'&&typeof tutTick==='undefined'&&!document.getElementById('tut')") and await ev(f"{G}.tut===undefined")
        # every step: at most 30 words in at most two sentences, and the steps you act on name a key
        steps=await ev("FIRST.map(s=>({id:s.id,t:s.t,d:s.say,dt:s.sayT||'',ack:!!s.ack}))"); assert len(steps)==10
        assert [s['id'] for s in steps]==['f_move','f_dog','f_pick','f_sell','f_plant','f_water','f_dinner','f_sleep','f_heat','f_own'], steps
        assert await ev("LESSONS.slice(0,10).every(l=>l.first)"), 'first-day steps lead the list'
        import re
        for i,st in enumerate(steps):
            for d in (st['d'],st['dt']):
                txt=re.sub(r'</kbd><kbd>',' ',d); txt=re.sub(r'<[^>]+>','',txt)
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
        vis="(id)=>{const e=document.getElementById(id);return !!e&&getComputedStyle(e).display!=='none'}"
        cur="(()=>LSN?LSN.L.id:null)()"
        tick="(()=>{lessonTick();return LSN?LSN.L.id:null})()"
        ok="(()=>{if(LSN){LSN.t0=0;lessonDone()}})()"
        # the first card: a numbered step with its title, and Skip the tips from the start
        await pg.wait_for_timeout(700); assert await ev(tick)=='f_move', await ev(f"JSON.stringify({G}.learn)")
        assert 'First day · 1 of 10' in await pg.text_content('#lsnWho') and 'Look around' in await pg.inner_text('#lsnSay')
        assert await ev(f"({vis})('lsnSkip')") and not await ev(f"({vis})('lsnPor')")
        await pg.screenshot(path='u_t1.png')
        # while they run: no key list, no rewards pill, one objective
        assert await ev("lsnQuiet()") and await ev("document.body.classList.contains('lsnq')")
        assert not await ev(f"({vis})('help')") and not await ev(f"({vis})('navRw')")
        assert await ev("document.querySelectorAll('#quests .q').length")==1
        # once the card is read, the bar at the top names the step
        await ev(ok); await ev("NAV.t=0"); await pg.wait_for_timeout(300)
        assert await ev("navTarget().kind")=='First day' and 'Look around' in await pg.inner_text('#navBar') and await ev(f"({vis})('navBar')")
        await pg.keyboard.down('d'); await pg.wait_for_timeout(1300); await pg.keyboard.up('d'); await pg.wait_for_timeout(300)
        # a finished step moves on to the next card without another toast
        assert await ev(tick)=='f_dog' and await ev(f"{G}.learn.f")==1 and 'Tutorial' not in await pg.inner_text('#toasts')
        assert await ev(f"{G}.learn.seen.f_move") and await ev(f"{G}.learn.n||0")==0, 'first-day cards do not use up the daily lesson allowance'
        await ev(ok); await ev("NAV.t=0"); await pg.wait_for_timeout(200)
        t=await ev("navTarget()"); assert t['first'] and t.get('x') is not None and t['label']=='You have company', t
        assert await ev(f"({vis})('navMark')"), 'the marker points at the dog'
        # meeting the dog is enough
        await ev("strayMenu()"); await pg.wait_for_timeout(200); await ev(f"{W}.closeModal()")
        assert await ev(tick)=='f_pick'; await ev(ok)
        # rewards: nothing but the job pays cash, each one is an item for the next step, and the cash total went down
        d0=await ev(f"{G}.dirty"); inv0=await ev("['bag_kush','seed_kush'].map(x=>countItem(x))"); out=[]
        for i in range(4):
            out.append(await ev(f"(()=>{{const b={G}.dirty,r=STORY[0].steps[{i}].rw();return [r,{G}.dirty-b]}})()"))
        assert [o[1] for o in out]==[0,0,0,30], out
        assert await ev("['bag_kush','seed_kush'].map(x=>countItem(x))")==[inv0[0]+1,inv0[1]+1]
        assert all(':' in o[0] for o in out) and 'sell' in out[0][0] and 'seed' in out[1][0] and 'Energy' in out[2][0] and 'seeds' in out[3][0], out
        await ev(f"{G}.dirty={d0};{G}.rep-=5;removeItem('bag_kush',1);removeItem('seed_kush',1)")
        # pick, sell, plant and water (set directly): each finished step is skipped, the dinner step comes up with Jenn's text
        await ev(f"{G}.stats.harvested=1;{G}.plants.alley[2]=null;{G}.potsOwned=2;{G}.stats.sold=1")
        await ev(f"{G}.plants.alley[0]={{strain:'kush',days:0,w:false}};{G}.plants.alley[1]={{strain:'kush',days:0,w:false}};{G}.stats.planted=2")
        assert await ev(tick)=='f_water' and await ev(f"{G}.learn.f")==5; await ev(ok)
        await ev(f"{G}.plants.alley.forEach(p=>p&&(p.w=true))")
        await pg.keyboard.press('j'); await pg.wait_for_timeout(300); await pg.screenshot(path='u_journal.png'); await pg.keyboard.press('Escape')
        await pg.keyboard.press('m'); await pg.wait_for_timeout(300); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        assert await ev(tick)=='f_dinner' and await ev(f"{G}.learn.f")==6 and await ev(f"{G}.flags.dinTxt"); await ev(ok)
        # dinner step before 5pm: the story objective leads; from 5pm the bar points home
        assert await ev("lsnFirstNav()") is None and await ev("navTarget().kind")=='Story'
        m0=await ev(f"{G}.min"); await ev(f"{G}.min=18*60"); t=await ev("navTarget()"); assert t['kind']=='First day' and t.get('x') is not None, t
        await ev(f"{G}.min={m0}")
        # a featured job finished on the quiet first day: it counts now, the crate waits; pinning a goal says nothing yet
        await ev(f"(()=>{{genBoard();const q={G}.board.find(q=>q.feat);baseline(q);{G}.active.push(q);completeQuest(q)}})()")
        assert await ev(f"{G}.stats.featured")==1 and await ev(f"{G}.flags.firstCrate")=='common' and not await ev(f"({G}.crates||{{}}).common")
        await ev("document.getElementById('toasts').innerHTML='';goalSet(goalTargets().find(x=>x.k==='gear'&&x.id==='bag'))")
        assert await ev(f"{G}.pin.id")=='bag' and 'Pinned' not in await pg.inner_text('#toasts')
        assert not await ev(f"({vis})('goalPin')")
        await ev("newItemCard('fert')"); await pg.wait_for_timeout(200)
        assert not await ev(f"({vis})('newcard')") and await ev("newQ.includes('fert')")
        # sleep: the next morning brings the two cards you only have to read
        await ev(f"{W}.endDay('shelter')"); await pg.wait_for_timeout(1500)
        await ev("document.querySelectorAll('#foot button').forEach(b=>b.click())"); await pg.wait_for_timeout(300)
        await ev(f"if(CS)csEnd();{W}.closeModal()"); await pg.wait_for_timeout(300)
        assert await ev(f"{G}.day")==2 and await ev(tick)=='f_heat', await ev(f"JSON.stringify([{G}.learn,{G}.scene,modalOpen])")
        await pg.screenshot(path='u_t12.png')
        assert await ev("lsnAt(LSN.L)") is not None, 'the Heat card lights the Heat bar'
        d1=await ev(f"{G}.dirty")
        await pg.evaluate("LSN.t0=0"); await pg.click('#lsnOk'); await pg.wait_for_timeout(100)
        assert await ev(tick)=='f_own' and 'Help' in await pg.inner_text('#lsnSay')
        await pg.evaluate("LSN.t0=0"); await pg.click('#lsnOk'); await pg.wait_for_timeout(100)
        assert await ev(tick) is None
        # finished: $30, and everything that was held back arrives
        assert await ev(f"{G}.learn.f")==10 and await ev(f"{G}.dirty")==d1+30 and not await ev("lsnQuiet()")
        assert await ev("lsnFirstNav()") is None
        # ...one thing at a time: the screen first, the crate after 6 seconds, new-item cards after 12
        await pg.wait_for_timeout(1500)
        assert await ev(f"{G}.flags.firstCrate")=='common' and not await ev(f"({vis})('newcard')") and not await ev("document.body.classList.contains('lsnq')")
        await ev("lsnEndAt=performance.now()-7000"); await pg.wait_for_timeout(700)
        assert await ev(f"{G}.crates.common")==1 and not await ev(f"{G}.flags.firstCrate") and not await ev(f"({vis})('newcard')")
        await ev("lsnEndAt=performance.now()-13000"); await pg.wait_for_timeout(700)
        assert await ev(f"({vis})('newcard')")
        assert await ev(f"{G}.crates.common")==1 and not await ev(f"{G}.flags.firstCrate") and await ev(f"({vis})('goalPin')") and not await ev("document.body.classList.contains('lsnq')")
        await ev("document.getElementById('newcard').style.display='none';newShowing=false;newQ.length=0")
        # Help -> First-day tips starts them again from the top; Skip the tips ends every tip for good
        await ev(f"{W}.pauseMenu('help')"); await pg.wait_for_timeout(200)
        await pg.locator('#body button', has_text='First-day tips').click(); await pg.wait_for_timeout(300)
        assert await ev(f"{G}.learn.f")==0 and not await ev(f"{G}.learn.done")
        assert await ev(tick)=='f_move'
        await pg.click('#lsnSkip'); await pg.wait_for_timeout(200)
        assert await ev(f"{G}.learn.done") and await ev(cur) is None and not await ev("lsnQuiet()") and await ev(tick) is None
        assert 'Guide app' in await pg.inner_text('#toasts')
        # without __lessonsOn a bot never sees them, and its screen is never quiet
        await ev(f"{G}.learn.done=false;{G}.day=1;window.__lessonsOn=false")
        assert await ev(tick) is None and not await ev("lsnQuiet()") and await ev("lsnFirstNav()") is None
        assert errs==[], errs
        print('errs',errs); await b.close()
asyncio.run(main())
