"""Goals and prizes fit where you are: big scores and board jobs never ask for more than you could do today, and crate cash is sized from a day's income."""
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
        # day one: one ready plant, so 3 bags are possible
        assert await ev("readyPlants()")==1 and await ev("canSellToday()")==3
        # day two with nothing in hand and nothing ready: no goal that needs product, a casino, stocks or a rod
        await ev(f"{S}.day=2;{S}.plants.alley=[{{strain:'kush',days:1,w:false,f:false}},{{strain:'kush',days:1,w:false,f:false}},null,null,null,null,null,null];{S}.potsOwned=2")
        # (the cracked pot is gone, so story step 1 pays out its bag of Kush: hand it back)
        await ev("storyCheck();removeItem('bag_kush',countItem('bag_kush'))")
        assert await ev("canSellToday()")==0
        kinds=set(); jobs=set()
        for i in range(40):
            await ev(f"{S}.board=[];{g}.genBoard();bsNewDay()")
            kinds.add(await ev(f"{S}.bs.k")); jobs|=set(await ev(f"{S}.board.map(q=>q.type)"))
            assert await ev(f"{S}.board.length")>=1
        assert kinds<= {'quests'}, kinds
        assert jobs<= {'water','lowheat'}, jobs
        # with 5 bags and one plant ready: targets stay inside what you have
        await ev(f"{g}.addItem('bag_kush',5);{S}.plants.alley[0].days=9")
        assert await ev("canSellToday()")==8
        for i in range(40):
            await ev(f"{S}.board=[];{g}.genBoard();bsNewDay()")
            bs=await ev(f"{S}.bs")
            if bs['k']=='sell': assert 2<=bs['target']<=6, bs
            if bs['k']=='harvest': assert bs['target']==1, bs
            for q in await ev(f"{S}.board"):
                if q['type']=='sell': assert q['n']<=6, q
                if q['type']=='harvest': assert q['n']==1, q
                if q['type']=='deliver': assert q['n']<=8, q
        # crate cash follows a day's income: small early, large late, never the old flat amounts
        d0=await ev("dayIncome()"); assert d0==140, d0
        for i in range(20):
            c=await ev("crateCash('common')"); assert 40<=c<=85, c
        assert await ev("crateCash('legendary')")==550
        await ev(f"{S}.rep=2000;{S}.story.ch=6;{S}.xp.hustle=3000")
        d1=await ev("dayIncome()"); assert d1>10000, d1
        c=await ev("crateCash('common')"); assert 0.29*d1<=c<=0.61*d1, (c,d1)
        assert await ev("crateCash('epic')")>await ev("crateCash('rare')")*1.2
        # opening a street crate early pays early money
        await ev(f"{S}.rep=0;{S}.story.ch=0;{S}.xp.hustle=0;{S}.dirty=0;{S}.clean=0;Math.random=()=>0.99")
        r=await ev("crCash('common')"); assert await ev(f"{S}.dirty")<=85 and 'dirty' in r['name'], r
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
