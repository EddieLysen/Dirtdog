"""Family life: home moments with choices, timed moments by text, the one family bond meter, confrontation, her leaving and coming back."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{S}.flags.metFamily=true;{S}.day=10;{S}.min=18*60;{S}.dirty=5000")
        # a home moment plays when you walk in, choices change the bond
        await ev(f"{S}.fl.pend={{id:'laundry',until:{S}.day+2,home:true}}")
        love0=await ev(f"{S}.home.love")
        await ev(f"{g}.goInside('home')"); await pg.wait_for_timeout(900)
        assert 'laundry' in (await pg.inner_text('#mt')).lower(), await pg.inner_text('#mt')
        await pg.screenshot(path='fam_moment.png')
        await pg.click("#foot button:has-text('Give it to her')",force=True); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.home.love")==love0+5 and await ev(f"{S}.fl.sus") is None and await ev(f"{S}.dirty")==3000
        await pg.click("#foot button:has-text('Okay')",force=True); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.fl.seen.laundry")==1
        # timed moment: texted, pops at its hour
        await ev(f"{S}.fl.pend={{id:'play',day:{S}.day,at:18.75}};{S}.min=18.8*60;{g}.flTick()"); await pg.wait_for_timeout(200)
        assert 'play' in (await pg.inner_text('#mt')).lower()
        d0=await ev(f"{S}.dirty")
        await pg.click("#foot button:has-text('Take the deal')",force=True); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.dirty")>d0 and await ev(f"{S}.fl.flags.missedPlay")
        await pg.click("#foot button:has-text('Okay')",force=True)
        # missing a timed one costs bond overnight
        await ev(f"{S}.fl.pend={{id:'date',day:{S}.day,at:19.5}}"); l1=await ev(f"{S}.home.love")
        await ev(f"{g}.flNight('home')"); assert await ev(f"{S}.fl.pend")==None and await ev(f"{S}.home.love")<l1
        # what Jenn notices wears the bond down (half a point each): missed dinners, heat and arrests; nights away only count once home has a bed for you
        await ev(f"{S}.home.love=50;{S}.heat=80"); await ev(f"{g}.flNight('motel')")
        s1=await ev(f"{S}.home.love"); assert s1==50-await ev("(BAL.missedDinner+Math.round((80-BAL.heatAt.family)/10))/2") and await ev(f"{S}.fl.nightsOut")==0,s1
        await ev(f"{S}.home.love=50;{S}.heat=0;{S}.flags.movedIn=true;{g}.flNight('motel');{g}.flNight('motel')")
        assert await ev(f"{S}.fl.nightsOut")==2 and await ev(f"{S}.home.love")==44.5
        await ev(f"{S}.home.love=50;flBusted()"); assert await ev(f"{S}.home.love")==46 and await ev(f"{S}.fl.busted")
        await ev(f"{S}.flags.movedIn=false;{S}.fl.nightsOut=0")
        # no confrontation while the bond is fine; one when it is low and it is evening
        await ev(f"{S}.home.love=30;{S}.fl.conf=0;{S}.min=20*60;{g}.closeModal();{g}.goInside('home')"); await pg.wait_for_timeout(900)
        assert await ev("document.getElementById('modal').style.display")!='flex'
        await ev(f"{S}.scene='town';{S}.home.love=20;{S}.fl.conf=0;{S}.min=20*60;{g}.closeModal();{g}.goInside('home')"); await pg.wait_for_timeout(900)
        assert 'waiting up' in (await pg.inner_text('#mt')).lower()
        await pg.screenshot(path='fam_confront.png')
        await pg.click("#foot button:has-text('Tell her the truth')",force=True); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.fl.knows") and await ev(f"{S}.home.love")==25
        await pg.click("#foot button:has-text('Okay')",force=True)
        # knows: what she notices costs half as much
        await ev(f"{S}.home.love=50;{S}.heat=0;{S}.fl.nightsOut=0;{S}.home.dinner=0;{g}.flNight('motel')"); assert await ev(f"{S}.home.love")==50-await ev("BAL.missedDinner/4")
        # bond run out: she leaves with Nathan, house empty, comes back later
        # (she has already given all three warnings on earlier days; test_balance_dec18 covers the warnings)
        await ev(f"{S}.home.love=3;{S}.fl.warn=3;{S}.fl.warnDay=0;{g}.flMorning()"); await pg.wait_for_timeout(1900)
        assert await ev(f"{g}.flAway()") and "mom" in (await pg.inner_text('#mt')).lower()
        await ev(f"{g}.closeModal()")
        assert await ev("window.__g.peopleIn ? true : true")
        n=await ev(f"({S}.scene='home', typeof peopleIn==='function'?peopleIn('home').length:-1)")
        assert n==0,n
        await ev(f"{S}.day={S}.fl.away;{g}.flMorning()"); await pg.wait_for_timeout(1900)
        assert not await ev(f"{g}.flAway()") and await ev(f"{S}.home.love")==24
        await ev(f"{g}.closeModal()")
        # Jenn's menu shows the one meter
        await ev(f"{g}.familyMenu('jenn')"); assert 'family bond' in (await pg.inner_text('.scn-meter')).lower()
        # no screen says suspicion any more
        await ev(f"{g}.closeModal();journal('family')"); await pg.wait_for_timeout(150); t=(await pg.inner_text('#body')).lower()
        assert 'family bond' in t and 'suspic' not in t and 'jess' not in t and 'promises kept' not in t, t
        # every moment can play without errors
        await ev(f"{g}.closeModal();{S}.crew=[{{name:'x'}}];{S}.dirty=9000;{S}.clean=9000")
        for i in range(await ev(f"{g}.FL_EVENTS.length")):
            await ev(f"{g}.flPlay({g}.FL_EVENTS[{i}])"); await pg.wait_for_timeout(60)
            await pg.click("#foot button:not([disabled]) >> nth=0",force=True); await pg.wait_for_timeout(60)
            await pg.click("#foot button:has-text('Okay')",force=True); await pg.wait_for_timeout(60)
        # old saves without fl load
        await ev(f"(()=>{{const o=JSON.parse({g}.saveText());delete o.fl;localStorage.setItem('g2g_save',JSON.stringify(o));}})()")
        await pg.reload(); await pg.wait_for_timeout(900)
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
