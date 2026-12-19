"""Promises: a family member asks, yes makes it a promise, keeping or breaking it is settled overnight and remembered in the next family scene; keeping the next one makes it right."""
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
        # nothing on day 1; from day 2 an ask is set up, at most every third day
        await ev("promDay(1)"); assert await ev(f"{S}.prom.cur") is None
        await ev("Math.random=()=>0.01;promDay(2)"); c=await ev(f"{S}.prom.cur"); assert c and c['st']=='ask' and c['id']=='dinner', c
        # the text arrives while you're out; saying yes makes it a promise and shows in the quest panel
        await ev(f"{S}.day=2;{S}.min=10*60;window.__beatsOn=true"); await pg.wait_for_function("document.getElementById('modal').innerText.includes('Promise')",timeout=9000)
        await pg.screenshot(path='promise_ask.png'); await ev("window.__beatsOn=false")
        await pg.locator('#foot button', has_text="I'll be there").click(); await pg.wait_for_timeout(250)
        assert await ev(f"{S}.prom.cur.st")=='yes' and 'dinner' in await ev("promRow().d")
        # broken: bond drops, it is remembered, and the next family scene opens with it
        l0=await ev(f"{S}.home.love"); await ev(f"{S}.day=3;promDay(3)")
        assert await ev(f"{S}.home.love")==l0-9 and await ev(f"{S}.prom.mem.jenn.kept")is False
        await ev("beatPlay(BEATS.find(b=>b.id==='f2'))"); await pg.wait_for_timeout(250)
        assert 'You said six. Next time, call me.' in await pg.inner_text('#modal'); await pg.screenshot(path='promise_memory.png')
        for i in range(4): await pg.keyboard.press('1'); await pg.wait_for_timeout(220)
        assert await ev("promMemory('jenn')") is None   # said once
        # keeping the next one with her makes it right (+8 instead of +5)
        await ev(f"{S}.prom.cur={{id:'dinner',day:5,st:'yes'}};{S}.home.dinner=5;{S}.day=6"); l1=await ev(f"{S}.home.love"); await ev("promDay(6)")
        assert await ev(f"{S}.home.love")==l1+8 and await ev(f"{S}.prom.mem.jenn.kept")
        # declining costs almost nothing and is not remembered as broken
        await ev(f"{S}.prom.cur={{id:'catch',day:6,st:'ask'}};promAsk()"); await pg.wait_for_timeout(200)
        await pg.locator('#foot button', has_text="can't promise").click(); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.prom.cur") is None and await ev(f"{S}.prom.mem.nathan") is None
        await ev("journal('family')"); await pg.wait_for_timeout(150); assert 'Promises kept' not in await pg.inner_text('#body')   # no tally: the bond is the score
        assert await ev("PROMS.map(p=>p.who).sort().join()")=='jenn,nathan'
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
