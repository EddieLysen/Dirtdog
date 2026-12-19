"""December 2026 balance pass: Kush price and yield, the first-delivery premium, Lay Low pay, the casino's 12% fee on dirty money (once, never on clean chips, no negative balances), heat band names, the first fish, staged warnings before Jenn leaves, renamed duplicate objectives and the 2am note on the sleep prompt."""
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
        await ev(f"{g}.closeModal();if({S}.tut){S}.tut.on=false")
        # Kush: $35, $15 seed, 3 days, 3 to 5 bags averaging 4; other strains still 3 or 4
        assert await ev("[STRAINS.kush.base,STRAINS.kush.seed,STRAINS.kush.days]")==[35,15,3]
        ys=await ev("Array.from({length:4000},()=>baseYield('kush'))"); assert min(ys)==3 and max(ys)==5 and 3.9<sum(ys)/len(ys)<4.1
        gs=await ev("Array.from({length:2000},()=>baseYield('glue'))"); assert set(gs)=={3,4}
        # Kush still earns less per pot per day than the next strain
        assert await ev("(4*STRAINS.kush.base-STRAINS.kush.seed)/STRAINS.kush.days < (3.5*STRAINS.glue.base-STRAINS.glue.seed)/STRAINS.glue.days")
        # board: the first delivery is the $145 premium and says so; the next pays about street price plus 20%
        await ev(f"{g}.addItem('bag_kush',8);{S}.flags.firstDelivery=false")
        q=await ev("(()=>{for(let i=0;i<300;i++){genBoard();const d=window.__g.S.board.find(x=>x.type==='deliver'&&x.st==='kush');if(d)return {rw:d.rw.dirty,n:d.n,short:d.short,first:d.first}}return null})()")
        assert q and q['rw']==145 and q['n']==3 and q['first'] and 'First-job bonus' in q['short'], q
        await ev(f"{S}.flags.firstDelivery=true")
        q2=await ev("(()=>{for(let i=0;i<300;i++){genBoard();const d=window.__g.S.board.find(x=>x.type==='deliver'&&x.st==='kush');if(d)return {rw:d.rw.dirty,n:d.n,first:!!d.first}}return null})()")
        assert q2 and not q2['first'] and abs(q2['rw']-q2['n']*35*1.2*await ev("priceMult()"))<=5, q2
        ll=await ev("(()=>{for(let i=0;i<400;i++){genBoard();const d=window.__g.S.board.find(x=>x.type==='lowheat');if(d)return d.rw}return null})()")
        assert ll and ll['dirty']==25 and ll['rep']==3, ll
        # casino: 12% of the dirty part only, charged once at cash-out
        await ev(f"{S}.dirty=1000;{S}.clean=500;{S}.chips=0;{S}.dirtyChipsOut=0;{S}.today.dirtyChips=0;{S}.today.cageDirty=0;{S}.today.wagered=9999")
        await ev("buyChips(200)"); await ev(f"{S}.clean-=100;{S}.chips+=100")       # 200 dirty + 100 clean in chips
        tot0=await ev(f"{S}.dirty+{S}.clean+{S}.chips"); assert 'house fee' in await pg.inner_text('#modal')
        await ev("cashOut()"); assert await ev(f"[{S}.dirty,{S}.clean,{S}.chips]")==[800,400+300-24,0]
        assert await ev(f"{S}.dirty+{S}.clean+{S}.chips")==tot0-24
        c0=await ev(f"{S}.clean"); await ev("cashOut()"); assert await ev(f"{S}.clean")==c0     # nothing left to charge twice
        await ev(f"{S}.clean-=100;{S}.chips+=100;cashOut()"); assert await ev(f"{S}.clean")==c0  # clean chips: no fee
        assert await ev(f"{S}.dirty>=0&&{S}.clean>=0&&{S}.chips>=0&&{S}.dirtyChipsOut>=0")
        await ev(f"{g}.closeModal()")
        # heat bands: names, a notice on crossing, HUD label
        assert await ev("[0,24,25,49,50,74,75,89,90,100].map(h=>heatBand(h)[1])")==['Low Profile','Low Profile','Noticeable','Noticeable','Under Suspicion','Under Suspicion','High Risk','High Risk','Critical','Critical']
        await ev(f"{S}.heat=10;heatWatch();NOTES.length=0;{S}.heat=55;heatWatch()"); assert 'Under Suspicion' in await ev("NOTES.map(n=>n.msg).join('|')")
        await ev(f"NOTES.length=0;{S}.heat=66;heatWatch()"); assert 'Heat +11' in await ev("NOTES.map(n=>n.msg).join('|')")
        await pg.wait_for_timeout(700); assert 'under suspicion' in (await pg.inner_text('#hud')).lower()
        await ev(f"{S}.heat=0;heatWatch()")
        # the first fish is never trash and never snaps the line
        await ev(f"{S}.stats.fished=0"); r=await ev("Array.from({length:600},()=>pickFish('ocean')).filter(f=>!f||f.trash||f.snap).length"); assert r==0
        await ev(f"{S}.stats.fished=5"); assert await ev("Array.from({length:3000},()=>pickFish('ocean')).some(f=>f&&(f.trash||f.snap))")
        # Jenn warns three times, days apart (FL_WARN_GAP), before she leaves; getting better resets it
        await ev(f"{S}.flags.metFamily=true;{S}.home.love=3;{S}.fl.warn=0;{S}.fl.warnDay=0;{S}.fl.away=0;{S}.texts=[]")
        seen=[]
        for d in range(3):
            await ev(f"{S}.day+=FL_WARN_GAP;flMorning()"); assert not await ev("flAway()"), d
            n1=await ev(f"{S}.texts.length"); await ev(f"{S}.day+=1;flMorning();{S}.day-=1"); assert await ev(f"{S}.texts.length")==n1 and not await ev("flAway()")   # the next step waits FL_WARN_GAP days
            seen.append(await ev(f"{S}.texts[0].msg"))
        assert 'coming home tonight' in seen[0] and 'wait up' in seen[1] and 'on my own' in seen[2], seen
        n=await ev(f"{S}.texts.length"); await ev("flWarn();flAfter()"); assert await ev(f"{S}.texts.length")==n   # never the same line twice
        await ev(f"{S}.day+=FL_WARN_GAP;flMorning()"); await pg.wait_for_timeout(100); assert await ev("flAway()")
        await ev(f"{S}.fl.away=0;{S}.home.love=60;{S}.fl.warn=3;flWarn()"); assert await ev(f"{S}.fl.warn")==0
        await pg.wait_for_timeout(2200); await ev(f"{g}.closeModal()")
        # renamed duplicates; the originals and the old-save table are untouched
        ts=await ev("STORY.flatMap(c=>c.steps.map(s=>s.t))")
        assert ts.count('Clean books')==1 and ts.count('Be there')==1 and 'Balance the books' in ts and 'Make time for home' in ts
        assert await ev("OLD_STEPS[3].includes('Clean books')&&OLD_STEPS[6].includes('Be there')")
        # sleep prompt says 2am
        await ev("sleepMenu()"); await pg.wait_for_timeout(200); assert 'Be in bed by 2am' in await pg.inner_text('#modal')
        await ev(f"{g}.closeModal()")
        # staggered start: Earl's young plant is ready on day 3 if watered, and its pot goes with it
        n=await ev("(()=>{const s=newState();return [s.potsOwned,s.plants.alley[2].left2,s.plants.alley[2].days,s.plants.alley[3].left,growDays('kush')]})()")
        assert n[0]==4 and n[1] and n[3] and n[2]+2==n[4], n
        # week one: every board has a job that needs nothing (water or lay low)
        for d in range(2,8):
            for _ in range(15):
                await ev(f"{S}.day={d};genBoard()"); assert await ev(f"{S}.board.some(q=>['water','lowheat'].includes(q.type))"), d
        # the board tells active, done and failed apart in words
        await ev(f"{S}.day=3;{S}.heat=0;genBoard();{S}.active=[];{S}.jobLog=[]")
        await ev(f"(()=>{{const S=window.__g.S;const q=S.board[0];baseline(q);S.active.push(q);S.board=S.board.slice(1);jobLog({{title:'Old delivery'}},'done');jobLog({{title:'Lay low'}},'failed','too much heat')}})()")
        await ev("boardMenu()"); await pg.wait_for_timeout(300); t=(await pg.inner_text('#modal')).lower()
        assert '● active' in t and '✓ done' in t and '✕ failed' in t and 'too much heat' in t, t
        await pg.screenshot(path='board_states.png'); await ev(f"{g}.closeModal()")
        # Jeret's Laundry keeps 6% (3% at Player 5), less than the casino
        await ev(f"{S}.xp.player=0"); assert await ev("laundryFee()")==0.06 and await ev("laundryFee()<BAL.casinoFee")
        await ev(f"{S}.props.laundry=true;{S}.laundry.dep=1000;{S}.clean=0"); await ev(f"{g}.endDay('shelter')"); await pg.wait_for_timeout(600)
        assert await ev(f"{S}.clean")>=940 and await ev(f"{S}.laundry.dep")==0, await ev(f"{S}.clean")
        # a slow day (nothing to pick, nothing to sell) is named, with ways to earn, and opens day labor early on
        await ev(f"{g}.closeModal();{S}.day=4;{S}.story.ch=0;{S}.dirty=900;{S}.clean=0;{S}.inv.forEach((s,i)=>{{if(s&&s.id.startsWith('bag_'))window.__g.S.inv[i]=null}});{S}.plants.alley=[{{strain:'kush',days:0,w:true,f:false}},{{strain:'kush',days:0,w:true,f:false}},null,null,null,null,null,null];{S}.potsOwned=2")
        assert await ev("slowDay()") and await ev("laborOpen()") and await ev("loopAdvice().t")=='A slow day'
        assert 'day labor' in await ev("slowDayWays().join('|')")
        await ev("NOTES.length=0;slowDayNote()"); await pg.wait_for_function("NOTES.map(n=>n.msg).join('|').includes('Nothing to pick today')", timeout=15000)   # the note comes 4.2s later; slow machines need slack
        await ev(f"{g}.addItem('bag_kush',2)"); assert not await ev("slowDay()") and not await ev("laborOpen()")   # $900 and product: no labor
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
