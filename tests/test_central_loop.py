"""The central loop: the advisor names the bottleneck, every path builds rep (capped per day), a good or bad home changes tomorrow, and a cooked meal can go to crew, family dinner or the stall."""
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
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none';{S}.flags.metFamily=true")
        adv=lambda: ev("loopAdvice().t")
        # 1. the advisor: first applicable limit wins
        assert 'rep to Corner Kid' in await adv()
        await ev(f"{S}.day=5;{S}.plants.alley=[null,null,null,null,null,null,null,null];{S}.potsOwned=2"); assert await adv()=='Empty pots earn nothing'
        await ev(f"{g}.addItem('bag_kush',40)"); assert 'more than you can sell' in await adv()
        await ev(f"{S}.dirty=9000;{S}.clean=100"); assert await adv()=='Dirty cash is piling up'
        await ev(f"{S}.home.love=10"); assert await adv()=='Home is slipping'
        await ev(f"{S}.heat=70"); assert await adv()=='Heat is holding you back'
        await ev("journal('skills','prog')"); await pg.wait_for_timeout(200); t=await pg.inner_text('#body'); assert 'holding you back' in t.lower() and 'Heat is holding you back' in t
        await pg.screenshot(path='loop_advice.png'); await ev(f"{g}.closeModal();{S}.heat=0;{S}.home.love=50;{S}.dirty=0;{S}.clean=0")
        # 2. rep from other paths, capped per day
        r0=await ev(f"{S}.rep"); assert await ev("earnRep('fish',4,6)")==4 and await ev("earnRep('fish',4,6)")==2 and await ev("earnRep('fish',4,6)")==0
        assert await ev(f"{S}.rep")==r0+6
        await ev(f"{S}.day=6"); await pg.wait_for_function("window.__g.S.dlog&&window.__g.S.dlog.day===6"); await ev(f"{g}.closeModal()"); assert await ev("earnRep('fish',1,6)")==1   # new day, new cap
        await ev(f"{g}.addItem('fish_herring',6);sellFish('Sterling')"); assert await ev(f"{S}.repCap.fish")>1
        assert 'fishing +' in await ev(f"repLine({S}.dlog.rep)")
        # 3. home changes tomorrow
        # one rested state: your own bed, and a good bond or a comfortable place; a low bond or passing out is a rough night
        await ev(f"{S}.flags.metFamily=true;{S}.home.love=70;{S}.heat=20;restNight('home')"); assert await ev("restK()")=='good' and await ev(f"{S}.heat")==20
        x0=await ev(f"{S}.xp.fish||0"); await ev("gainXP('fish',100)"); assert await ev(f"{S}.xp.fish")-x0==110   # +10% XP
        await ev(f"{S}.energy=100;useEnergy(10)"); assert abs(await ev(f"{S}.energy")-91.5)<0.01
        await ev("restNight('shelter')"); assert await ev("restK()") is None   # not your own bed
        await ev(f"{S}.home.love=10;restNight('home')"); assert await ev("restK()")=='bad'
        await ev(f"{S}.energy=100;useEnergy(10)"); assert abs(await ev(f"{S}.energy")-88.5)<0.01
        await ev(f"{S}.home.love=40;restNight('home')"); assert await ev("restK()") is None
        await ev("restNight('passout')"); assert await ev("restK()")=='bad'
        await ev(f"{S}.decor.home=[{{id:'f_table',x:1,y:1}},{{id:'f_table',x:4,y:1}},{{id:'f_table',x:7,y:1}},{{id:'f_table',x:1,y:4}}];restNight('home')"); assert await ev("comfortOf('home')")==12 and await ev("restK()")=='good'
        assert 'Rested' in await ev("restLine()"); await ev(f"{S}.decor.home=[];restNight('home')"); assert await ev("restLine()")==''
        # 4. a meal for the crew: loyalty up, a fed runner moves 2 more
        await ev(f"{S}.crew=[{{name:'T',role:'runner',wage:80,loyal:50,where:'alley'}}];{g}.addItem('meal_grill',3)")
        await ev(f"feedCrew({S}.crew[0])"); assert await ev(f"{S}.crew[0].loyal")==58 and await ev("countItem('meal_grill')")==2
        await ev(f"feedCrew({S}.crew[0])"); assert await ev("countItem('meal_grill')")==2   # once a day
        await ev(f"{S}.chests.alley[0]={{id:'bag_kush',n:20}};{S}.dirty=5000;crewDay()"); assert await ev(f"{S}.chests.alley[0].n")==12
        # ...to the dinner table: extra bond
        l0=await ev(f"{S}.home.love"); msg=await ev("dinnerMeal()"); assert 'cooked yourself' in msg and await ev(f"{S}.home.love")==l0+3 and await ev("countItem('meal_grill')")==1
        # ...or the stall: plates sell for clean money
        await ev(f"{S}.story.ch=9;{S}.biz.stall=true;{S}.biz.stock={{meal_grill:1}};{S}.clean=0;bizDay()")
        assert await ev(f"{S}.clean")==await ev("mealPrice('meal_grill')") and await ev(f"{S}.biz.stock.meal_grill") is None
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
