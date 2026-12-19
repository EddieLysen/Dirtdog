"""The lab board job (only offered when you can cook a batch with what you carry, counts real batches, pays cash
and Chemist XP) and the softer missed-dinner suspicion (2 a night instead of 3)."""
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
        find="(()=>{for(let i=0;i<400;i++){genBoard();const d=window.__g.S.board.find(x=>x.type==='cook');if(d)return d}return null})()"
        # never offered before the lab opens, or with nothing to cook
        assert await ev("labCanCook()")==0 and await ev(find) is None
        await ev(f"{S}.day=10")   # past the first-week job rules
        await ev(f"{S}.story.ch=2;{S}.story.st=3"); 
        if not await ev("hardOpen().includes('white')"): await ev(f"{S}.story.ch=3;{S}.story.st=0")
        assert await ev("hardOpen().includes('white')"), 'test setup: White Line should be open'
        assert await ev("labCanCook()")==0 and await ev(find) is None
        await ev(f"{g}.addItem('raw_leaf',10)"); assert await ev("labCanCook()")==2
        q=await ev(find); assert q and q['n'] in (1,2) and q['rw']['dirty']>=q['n']*60 and q['xp']==['chem',20] and 'lab bench' in q['short'], q
        # progress counts real batches from the bench
        await ev(f"{S}.active=[];(()=>{{const q={find};baseline(q);window.__g.S.active.push(q);}})()")
        assert await ev(f"qProg({S}.active[0])[0]")==0
        await ev(f"{S}.stats.batches=({S}.stats.batches||0)+{S}.active[0].n"); assert await ev(f"(()=>{{const p=qProg({S}.active[0]);return p[0]>=p[1]}})()")
        assert 'batches' in await ev("holdGame.toString()+labMenu.toString()"), 'the bench counts batches'
        # a missed dinner (no bed at home yet) is BAL.missedDinner 2, which costs half that in family bond
        assert await ev("BAL.missedDinner")==2
        await ev(f"{S}.flags.metFamily=true;{S}.home.love=50;{S}.heat=0;{S}.fl.flags.layLow=0;{S}.home.dinner=0")
        if not await ev("H_dinner()"):
            await ev("flNight('shelter')"); assert await ev(f"{S}.home.love")==49, await ev(f"{S}.home.love")
        assert not errs, errs
        await b.close(); print('ok lab job and home')
asyncio.run(main())
