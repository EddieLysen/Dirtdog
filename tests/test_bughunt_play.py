"""Fixes from the 2026-12-21 play bug hunt: Ines's crate can't be trashed and comes back if it was, losing a
trial runs the two county nights through endDay(), the family home has a couch to sleep on, the motel can be
checked out of and its first week is a real week, court debt grows only on what's left, Sly takes the crate
before any story talk, the court and dinner texts match the rules, "Corner of the Flats" counts from when it
starts, and Teal's rumor lasts BAL.rumorMin."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
# Replace talk() so scenes and dialogs can be clicked through from the page: lastTalk holds the open one.
GRAB="""window.__talk0=window.__talk0||talk; window.lastTalk=null; talk=(o)=>{lastTalk=o};
  window.pickTalk=(re)=>{const o=lastTalk; const c=o.choices.find(c=>re.test(c.l)); lastTalk=null; c.f(); return o};"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)+(e.stack or '')))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        ev=pg.evaluate
        await ev("closeModal(); if(CS)csEnd(); closeModal(); document.getElementById('toasts').style.display='none'")

        # ----- 1. the crate can't be trashed; a lost crate comes back (morning and old saves) -----
        r=await ev("""(()=>{S.inv[5]={id:'crate',n:1}; pickSlot=5; invMenu();
          const btn=[...document.querySelectorAll('#foot button')].find(x=>/Trash/.test(x.textContent));
          const out={dis:btn.disabled}; S.inv[5]={id:'nathan_drawing',n:1}; pickSlot=5; invMenu();
          out.keep=[...document.querySelectorAll('#foot button')].find(x=>/Trash/.test(x.textContent)).disabled;
          S.inv[5]={id:'seed_kush',n:1}; pickSlot=5; invMenu();
          out.glue=[...document.querySelectorAll('#foot button')].find(x=>/Trash/.test(x.textContent)).disabled;
          pickSlot=null; S.inv[5]=null; closeModal(); return out})()""")
        assert r['dis'] and r['keep'] and not r['glue'], r
        r=await ev("""(()=>{S.flags.crateReady=true; S.flags.crate=true; S.flags.crateDone=false;
          S.chests.alley[3]={id:'crate',n:1}; const kept=crateLost(S); S.chests.alley[3]=null;
          const lost=crateLost(S);
          const sv=JSON.parse(JSON.stringify(S)); const s2=fromSave(sv);
          endDay('alley'); closeModal();
          return {kept, lost, mig:s2.flags.crate, morning:S.flags.crate}})()""")
        assert r=={'kept':False,'lost':True,'mig':False,'morning':False}, r
        await ev("S.flags.crateReady=false")

        # ----- 8. Sly takes the crate before any contact-story talk -----
        r=await ev(GRAB+"""(()=>{addItem('crate',1); S.flags.crate=true; const d0=S.dirty;
          cstTalk=((f)=>{window.__cst=f; return ()=>{throw new Error('story talk first')}})(cstTalk);
          contactMenu({id:'sly'}); const said=lastTalk.text; pickTalk(/Got it|Next/);
          while(lastTalk) pickTalk(/Got it|Next/);
          cstTalk=window.__cst; talk=__talk0;
          return {said, done:S.flags.crateDone, crate:countItem('crate'), cash:S.dirty-d0}})()""")
        assert 'crate' in r['said'] and r['done'] and r['crate']==0 and r['cash']==400, r
        await ev("closeModal()")

        # ----- 2. two days in county run two real nights -----
        r=await ev(GRAB+"""(()=>{closeModal(); S.day=14; S.min=10*60; S.room=true; S.roomPaid=0; S.clean=5000;
          S.props.laundry=true; S.laundry.dep=1000;
          const nights=[]; const keep=DAY_HOOKS.night.slice(); onNight((w)=>nights.push(w+S.day),999);
          const C={day:14,sev:5,raw:5,parts:[['x',5]]}; S.case=C;
          const to=trialOdds; trialOdds=()=>({v:0,parts:[]});
          hearingChoice(C); pickTalk(/Go to trial/);
          while(lastTalk) pickTalk(/Got it|Next/);
          trialOdds=to; talk=__talk0; DAY_HOOKS.night.length=0; DAY_HOOKS.night.push(...keep);
          return {day:S.day, nights, dep:S.laundry.dep, clean:S.clean, scene:S.scene,
            at:[Math.round((S.px-8)/T),Math.round((S.py-8)/T)], rent:motelRent()}})()""")
        print('county',r)
        assert r['day']==16 and r['nights']==['jail14','jail15'], r
        assert r['dep']==0, 'the laundry ran'
        assert r['scene']=='town' and r['at']==[25,38], r
        await ev("closeModal()")

        # ----- 3. the family home's couch ends the day at home -----
        await ev("closeModal(); goInside('home'); closeModal(); lockModal=false; S.px=HOME_COUCH.x; S.py=HOME_COUCH.y; S.min=22*60; S.energy=10")
        d0=await ev("S.day")
        lbl=await ev("(getInteractable()||{}).label")
        assert lbl=='Sleep on the couch', lbl
        await ev("closeModal(); getInteractable().fn()")
        btn=await ev("[...document.querySelectorAll('#foot button')].map(x=>x.textContent)")
        assert any('Sleep until morning' in x for x in btn), btn
        await ev("[...document.querySelectorAll('#foot button')].find(x=>/Sleep until morning/.test(x.textContent)).click()")
        await pg.wait_for_timeout(300)
        r=await ev("({day:S.day, scene:S.scene, e:S.energy})")
        assert r['day']==d0+1 and r['scene']=='home' and r['e']>=85, r
        await ev("closeModal(); leaveInside()")

        # ----- 5/6. motel: first week is a week; check out stops rent -----
        r=await ev("""(()=>{closeModal(); S.room=false; S.day=7; S.min=12*60; S.clean=5000; motelMenu(); window.__ft=document.getElementById("foot").textContent;
          [...document.querySelectorAll('#foot button')].find(x=>/Rent a room/.test(x.textContent)).click();
          const paid=S.roomPaid, c0=S.clean;
          endDay('motel'); closeModal(); const mon1=c0-S.clean;  // day 8, a Monday inside the first week
          for(let i=0;i<6;i++){endDay('motel'); closeModal();}  // to day 14
          const c1=S.clean; endDay('motel'); closeModal(); const mon2=c1-S.clean;  // day 15
          return {paid, mon1, mon2, rent:motelRent(), day:S.day}})()""")
        print('motel',r)
        assert r['paid']==13 and r['mon1']==0 and r['mon2']==r['rent'] and r['day']==15, r
        r=await ev("""(()=>{closeModal(); goInside('motel'); S.chests.motel[0]={id:'seed_kush',n:1}; motelCheckOut();
          const blocked=S.room; S.chests.motel[0]=null; closeModal(); motelCheckOut();
          [...document.querySelectorAll('#foot button')].find(x=>/\\d\\. Check out$/.test(x.textContent)).click();
          const out={blocked, room:S.room, scene:S.scene}; S.day=21; S.clean=5000; endDay('alley'); closeModal();
          out.charged=5000-S.clean; return out})()""")
        print('checkout',r)
        assert r['blocked'] and not r['room'] and r['scene']=='town' and r['charged']==0, r

        # ----- 7. court debt: a debt the cash covers is paid off in one morning -----
        r=await ev("(()=>{closeModal(); S.courtDebt=500; S.clean=5000; S.dirty=0; debtDay(); const a=S.courtDebt; S.courtDebt=1000; S.clean=1150; S.dirty=0; debtDay(); return [a, S.courtDebt]})()")
        # second case: takes 25% of 1150 = 287, the rest 713 grows 2%
        assert r[0]==0 and abs(r[1]-(1000-287)*1.02)<0.01, r

        # ----- 9/10. texts -----
        r=await ev("""(()=>{const src=String(hearingChoice); S.case={day:S.day+3,sev:3,raw:3,parts:[['x',3]]};
          lawyerMenu(); const h=document.body.innerHTML; closeModal(); S.case=null;
          return {judge:/counts double/.test(src), park:/10 bags of park trash/.test(h), svc:/ask for service/.test(h),
            lose:/lose the day/.test(h), din:/before 9/.test(String(dinnerText))}})()""")
        assert not r['judge'] and r['park'] and r['svc'] and not r['lose'] and r['din'], r

        # ----- 12. Corner of the Flats counts from when the step starts -----
        r=await ev("""(()=>{const step=STORY.flatMap(c=>c.steps).find(x=>x.t==='Corner of the Flats');
          S.stats.soldIn=S.stats.soldIn||{}; S.stats.soldIn.flats=40; delete S.flags.flats0;
          const old=step.chk(); step.onStart(); const fresh=step.chk(); S.stats.soldIn.flats=52; const later=step.chk();
          return {old, fresh, later}})()""")
        assert r=={'old':True,'fresh':False,'later':True}, r

        # ----- extra: Teal's rumor lasts BAL.rumorMin -----
        assert await ev("BAL.rumorMin")==300
        src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','world','expansion.js')).read()
        assert 'nowAbs() + BAL.rumorMin' in src and 'Three hours, tops' not in src
        await ev("talk=__talk0; 0")

        assert not errs, errs[:3]
        print('PASS test_bughunt_play')
        await b.close()
asyncio.run(main())
