"""Festival days: decorations and crowds where it's held, the quest panel line, Opening Day's first pitch (kept or missed, and remembered), and the news the day before."""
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
        # every festival has a zone; an ordinary day has no festival and no crowd
        assert await ev("FEST.every(f=>FEST_ZONE[f.n])") and await ev("festZone()") is None and await ev("festCrowd().civ")==0
        # the day before, the news says so
        await ev(f"{S}.day=6;{S}.texts=[];festNight(false,false)"); assert 'Opening Day is tomorrow' in await ev(f"{S}.texts[0].msg")
        # Opening Day (Spring 7): standing in the park you get the crowd, the panel line, and decorations draw without error
        await ev(f"{S}.day=7;{S}.min=9*60;{S}.scene='town';{S}.px=22*16;{S}.py=21*16"); await pg.wait_for_timeout(900)
        assert await ev("festHere()") and await ev("festCrowd()")=={'civ':6,'buyers':2,'cops':1}
        assert 'first pitch' in await ev("festRow().d")
        await pg.wait_for_function("npcs.filter(n=>n.type==='civ').length>=4",timeout=20000)   # more than the usual 3
        await pg.screenshot(path='festival_park.png')
        # away from the park there is no crowd
        await ev(f"{S}.px=56*16;{S}.py=40*16"); assert not await ev("festHere()")
        # being at the park between 10 and 1 is the first pitch: bond up, remembered as kept
        l0=await ev(f"{S}.home.love"); await ev(f"{S}.px=22*16;{S}.py=21*16;{S}.min=10.5*60")
        await pg.wait_for_function("window.__g.S.flags.pitch7===true",timeout=8000)
        assert await ev(f"{S}.home.love")>=l0+8 and await ev(f"{S}.prom.mem.nathan.kept") and 'You were there' in await ev("festRow().d")
        # missing it is remembered too, and the next scene with Nathan opens with it
        await ev(f"{S}.prom.mem={{}};{S}.day=8"); l1=await ev(f"{S}.home.love"); await ev("festNight(true,false)")
        assert await ev(f"{S}.home.love")==l1-5 and await ev(f"{S}.prom.mem.nathan.kept") is False
        await ev("beatPlay(BEATS.find(b=>b.id==='f1'))"); await pg.wait_for_timeout(250); assert 'You said you would be there' in await pg.inner_text('#modal')
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
