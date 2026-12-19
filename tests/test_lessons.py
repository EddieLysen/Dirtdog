"""Showing you the ropes: people you have met explain one part of the screen or one place the first time it
matters. Off during automated tests unless asked for; waits for the speaker to be met; pauses the game and
lights the thing up; one key moves on; a gap between lessons and a daily cap; an errand pins a route arrow that
clears on arrival; door lines play once; "Skip the tips" ends them; saves past the opening never get them."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.closeModal();if({S}.tut){S}.tut.on=false")
        tick="(()=>{lsnT=1;lsnLast=-1e9;lessonTick();return LSN?LSN.L.id:null})()"
        # off under automation unless asked; every lesson has a speaker and a short line
        assert await ev(f"{S}.flags.op1=1;{S}.flags.op2=1;"+tick) is None
        assert await ev("LESSONS.every(l=>l.id&&l.who&&l.say&&l.say.split(' ').length<=45&&typeof l.ok==='function')")
        assert await ev("new Set(LESSONS.map(l=>l.id)).size===LESSONS.length")
        await ev("window.__lessonsOn=true")
        # nobody met yet: nothing is said
        await ev(f"{S}.flags.op1=0;{S}.flags.op2=0"); assert await ev(tick) is None
        # Rosa met: she explains the hotbar; the game is paused and the hotbar is the lit box
        await ev(f"{S}.flags.op1=1"); assert await ev(tick)=='hotbar'
        await pg.wait_for_timeout(250)
        assert await ev("getComputedStyle(document.getElementById('lsn')).display")=='block' and 'ROSA' in (await pg.inner_text('#lsnWho')).upper()
        hole=await ev("(()=>{const r=document.getElementById('lsnHole').getBoundingClientRect(),h=document.getElementById('hotbar').getBoundingClientRect();return Math.abs(r.left-h.left)<12&&Math.abs(r.width-h.width)<30})()"); assert hole
        m0=await ev(f"{S}.min"); await pg.wait_for_timeout(500); assert await ev(f"{S}.min")==m0, 'paused while a lesson is up'
        # keys do not leak through; E moves on
        await ev("LSN.t0=0"); await pg.keyboard.press('j'); assert await ev("!!LSN") and not await ev("modalOpen")
        await pg.keyboard.press('e'); assert await ev("LSN===null") and await ev("getComputedStyle(document.getElementById('lsn')).display")=='none'
        await pg.wait_for_timeout(300); assert await ev(f"{S}.min")>m0, 'the game runs again'
        # a real gap before the next one, then the next that applies; a daily cap
        assert await ev("(()=>{lsnT=1;lessonTick();return LSN})()") is None
        await ev(f"{S}.flags.op2=1;{S}.stats.sold=1"); assert await ev(tick)=='money'
        await ev("LSN.t0=0;lessonDone()"); await ev(f"{S}.learn.n=4;{S}.heat=30"); assert await ev(tick) is None
        await ev(f"{S}.learn.n=0"); assert await ev(tick)=='heat'; await ev("LSN.t0=0;lessonDone()")
        assert await ev(f"Object.keys({S}.learn.seen).length")==3
        # an errand: after the energy lesson the route arrow points at Boone's, and arriving clears it
        await ev(f"{S}.learn.seen.goal=1;{S}.energy=50"); assert await ev(tick)=='energy'
        await ev("LSN.t0=0;lessonDone()"); assert await ev("NAV.pin&&NAV.pin.errand&&NAV.pin.kind")=='Errand' and await ev(f"{S}.learn.go.b")=='rico'
        await ev("NAV.t=0"); await pg.wait_for_timeout(500); assert 'Boone' in await pg.inner_text('#navL') and 'ERRAND' in (await pg.inner_text('#navK')).upper()
        await ev(f"(()=>{{const b=buildings.find(x=>x.kind==='rico');{S}.px=b.door.x*16+8;{S}.py=(b.door.y+1)*16+4}})()"); await pg.wait_for_timeout(700)
        assert await ev("NAV.pin===null") and await ev(f"{S}.learn.go===null")
        # at the door the owner says what the place is for, once
        assert await ev(tick)=='d_rico' and 'BOONE' in (await pg.inner_text('#lsnWho')).upper()
        await ev("LSN.t0=0;lessonDone()"); assert await ev(tick)!='d_rico'
        if await ev("!!LSN"): await ev("LSN.t0=0;lessonDone()")
        # the people behind the counters have faces too
        assert await ev("['Boone','Megan','Logan','Adel','Jeret','Michael','Cashier'].every(n=>lsnPortrait(n).includes('<img'))")
        assert await ev("LESSONS.filter(l=>l.door).every(l=>lsnPortrait(l.who).includes('<img'))")
        # the swap for a different household still applies to the lines
        assert await ev("typeof gx==='function'")
        # Skip the tips ends them for good and drops any errand
        await ev(f"{S}.learn.seen={{a:1,b:1,c:1}};{S}.learn.n=0;{S}.texts=[{{from:'x',msg:'y'}}];{S}.px=10*16;{S}.py=12*16"); await pg.wait_for_timeout(300)
        assert await ev(tick) is not None
        await pg.wait_for_timeout(200); await pg.click('#lsnSkip'); assert await ev(f"{S}.learn.done===true&&LSN===null")
        assert await ev(tick) is None
        # saves: a new game starts with lessons on; a save past the opening from before them gets none; ours round-trips
        assert await ev("newState().learn.done===false")
        assert await ev("(()=>{const j=JSON.parse(JSON.stringify(window.__g.S));delete j.learn;j.day=9;return fromSave(j).learn.done===true})()")
        assert await ev("(()=>{const j=JSON.parse(JSON.stringify(window.__g.S));delete j.learn;j.day=2;const s=fromSave(j);return s.learn.done===false&&typeof s.learn.seen==='object'})()")
        await b.close()
        # touch screens: the panels are one strip and three buttons, so the lit box and the wording follow
        ctx=await (b2:=await p.chromium.launch()).new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); ev=pg.evaluate
        await ev(f"{g}.closeModal();window.__lessonsOn=true;if({S}.tut){S}.tut.on=false;{S}.flags.op1=1;{S}.flags.op2=1;{S}.stats.sold=1;{S}.learn.seen.hotbar=1"); await pg.wait_for_timeout(400)
        assert await ev("(()=>{lsnT=1;lsnLast=-1e9;lessonTick();return LSN?LSN.L.id:null})()")=='money', 'the money lesson is given on a phone'
        await pg.wait_for_timeout(300)
        fit=await ev("(()=>{const c=document.getElementById('lsnCard').getBoundingClientRect(),h=document.getElementById('lsnHole').getBoundingClientRect(),s=document.getElementById('tStrip').getBoundingClientRect();return {in:c.left>=0&&c.top>=0&&c.right<=innerWidth&&c.bottom<=innerHeight,strip:Math.abs(h.left-s.left)<12&&h.width>40,clear:c.right<h.left||c.left>h.right||c.bottom<h.top||c.top>h.bottom}})()")
        assert fit['in'] and fit['strip'] and fit['clear'], fit
        await ev("LSN.t0=0"); await pg.tap('#lsnOk'); assert await ev("LSN===null")
        for lid,el,word in [('phone','tPhone','Tap Phone'),('pack','tBag','Tap Bag'),('heat','tStrip','up top')]:
            await ev(f"lessonShow(LESSONS.find(l=>l.id==='{lid}'))"); await pg.wait_for_timeout(250)
            assert word in await pg.inner_text('#lsnSay'), lid
            assert await ev(f"(()=>{{const h=document.getElementById('lsnHole').getBoundingClientRect(),s=document.getElementById('{el}').getBoundingClientRect();return Math.abs(h.left-s.left)<12&&h.width>20}})()"), lid
            assert 'Press' not in await pg.inner_text('#lsnSay')
            await ev("LSN.t0=0;lessonDone()")
        assert not errs, errs
        await b2.close(); print('ok lessons')
asyncio.run(main())
