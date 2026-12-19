"""Old saves from when the tutorial was its own system: a save part-way through it carries on at the same first-day lesson with the earlier ones marked seen; finished, skipped and older-tutorial saves get no first-day lessons; a held featured crate keeps waiting under its new name."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        g='window.__g'; ev=pg.evaluate
        await ev(f"if(CS)csEnd();{g}.closeModal()")
        await ev("window.__base=JSON.stringify(window.__g.S)"); base="JSON.parse(window.__base)"
        # mid-tutorial on step 5 (index 4), dog met, a crate held back
        s=await ev(f"(()=>{{const o={base};o.day=1;o.tut={{on:true,i:4,moved:300,j:false,m:false,v:2,dog:true}};o.flags.tutCrate='rare';o.learn={{seen:{{hotbar:1}},done:false,go:null,goDay:0,day:1,n:1}};const s=fromSave(o);return {{tut:s.tut===undefined,learn:s.learn,flags:s.flags}}}})()")
        assert s['tut'] and s['learn']['f']==4 and s['learn']['dog'] is True, s
        assert sorted(s['learn']['seen'])==['f_dog','f_move','f_pick','f_sell','hotbar'], s['learn']['seen']
        assert s['flags'].get('firstCrate')=='rare' and 'tutCrate' not in s['flags'], s['flags']
        # ...and it plays on from there: the card for step 5 comes up, nothing earlier replays
        await ev(f"(()=>{{const o={base};o.day=1;o.tut={{on:true,i:4,moved:300,v:2,dog:true}};S=fromSave(o);window.__lessonsOn=true;lsnLast=-1e9}})()")
        assert await ev("(()=>{lessonTick();return LSN?LSN.L.id:null})()")=='f_plant'
        assert await ev("lsnQuiet()")
        await ev("LSN.t0=0;lessonDone();NAV.t=0"); assert await ev("navTarget().label")=='Now grow your own'
        # a save on the last read-only card finishes cleanly
        r=await ev(f"(()=>{{const o={base};o.day=2;o.tut={{on:true,i:9,v:2}};S=fromSave(o);const d=S.dirty;lessonTick();LSN.t0=0;const id=LSN.L.id;lessonDone();lessonTick();return [id,S.learn.f,S.dirty-d,LSN]}})()")
        assert r==['f_own',10,30,None], r
        # finished, skipped, never started, the older tutorial, and a step number past the end: no first-day lessons
        for tut in ['{on:false,i:10,v:2}','{on:false,i:3,v:2}','undefined','{on:true,i:5}','{on:true,i:5,v:1}']:
            s=await ev(f"(()=>{{const o={base};o.tut={tut};const s=fromSave(o);return [s.tut===undefined,s.learn.f===undefined||s.learn.f<0,Object.keys(s.learn.seen).filter(k=>k.startsWith('f_')).length]}})()")
            assert s==[True,True,0], (tut,s)
        s=await ev(f"(()=>{{const o={base};o.tut={{on:true,i:99,v:2}};return fromSave(o).learn.f}})()"); assert s==10, s
        # a save from before the lessons existed, past day 3: still no tips at all
        s=await ev(f"(()=>{{const o={base};o.day=9;delete o.learn;o.tut={{on:true,i:2,v:2}};const s=fromSave(o);return [s.learn.done,s.learn.f]}})()"); assert s==[True,2], s
        await ev(f"(()=>{{const o={base};o.day=9;delete o.learn;o.tut={{on:true,i:2,v:2}};S=fromSave(o)}})()")
        assert await ev("(()=>{lessonTick();return LSN})()") is None and not await ev("lsnQuiet()") and await ev("lsnFirstNav()") is None
        assert errs==[], errs
        print('ok'); await b.close()
asyncio.run(main())
