"""Act II: chapters 8-13 play through, good/bad choices move karma, the Pit ladder, Rook's runs, and an ending."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"document.getElementById('toasts').style.display='none';{S}.story={{ch:7,st:0}};Object.assign({S}.unlock,{{harbor:true,canyon:true,hill:true}});{S}.dirty=50000;{S}.min=12*60")
        async def step(): return await ev(f"[{S}.story.ch,{S}.story.st]")
        async def through(n=10):
            for _ in range(n):
                if await ev(f"!!{g}.CS"): await ev(f"{g}.csEnd()")
                t=await ev("[...document.querySelectorAll('#foot button')].map(b=>b.textContent).join('|')")
                if await ev("document.getElementById('modal').style.display")!='flex': return
                if "Next" in t or "Got it" in t: await pg.click("#foot button >> nth=0",force=True); await pg.wait_for_timeout(120)
                else: return
        async def settle(): await pg.wait_for_timeout(800); await ev(f"{g}.CS&&{g}.csEnd()"); await pg.wait_for_timeout(200)
        # Chapter 8
        await ev(f"{g}.tealMenu()"); await through(); await settle(); assert await step()==[7,1]
        await ev(f"{S}.clean=30000;{S}.props.laundry=true"); await settle(); await settle()
        await ev(f"{S}.stats.frenzySold=({S}.flags.a2frenzy0||0)+10"); await settle()
        await ev(f"{g}.tealMenu()"); await through(); await settle(); assert await step()==[8,0],await step()
        # Chapter 9
        await ev(f"{S}.stats.coolDays=({S}.flags.a2cool0||0)+3;{S}.stats.spaDays=1"); await settle(); await settle()
        await ev(f"{g}.chopMenu()"); await through(); await settle()
        await ev(f"{g}.chopMenu()"); await through(); await pg.click("#foot button:has-text('bus ticket')",force=True); await settle()
        assert await ev(f"{S}.karma")==15
        await ev(f"{S}.stats.coolDays=({S}.flags.a2cool1||0)+4"); await settle()   # Cold case
        await ev(f"{g}.tealMenu()"); await through(); await settle(); assert await step()==[9,0],await step()
        # Chapter 10
        await ev(f"{S}.min=22*60;{g}.pitMenu()"); await through(); await settle()
        await ev(f"{S}.stats.pitWins=({S}.flags.a2pit0||0)+3"); await settle()
        await ev(f"{S}.stats.soldIn.board=({S}.flags.a2board0||0)+30"); await settle()
        assert await step()==[9,3],await step()
        # The ladder's first fight shows "Fight (5%)", so pin the roll to a win (rnd() reads Math.random) while each fight resolves.
        for i in range(25):
            await ev(f"{S}.min=22*60;{S}.energy=100;{S}.flags.liquid={S}.day;{g}.closeModal();{g}.pitMenu()"); await through()
            if await pg.locator("#foot button:has-text('Fight')").count():
                await ev("window.__rand=Math.random;Math.random=()=>0")
                try: await pg.click("#foot button:has-text('Fight')",force=True)
                finally: await ev("Math.random=window.__rand")
                await pg.wait_for_timeout(200)
            if await pg.locator("#foot button:has-text('message')").count(): await pg.click("#foot button:has-text('message')",force=True); break
        else: raise AssertionError('never reached the Pit message after 25 fights')
        await settle(); assert await step()==[10,0],await step()
        # Pit ladder works on its own too
        await ev(f"{S}.min=22*60;{g}.closeModal();{g}.pitMenu()"); await pg.wait_for_timeout(150); assert 'The Pit' in await pg.inner_text('#mt'); await ev(f"{g}.closeModal()")
        # Chapter 11
        await ev(f"{S}.min=12*60;{g}.tealMenu()"); await through(); await settle()
        await ev(f"{S}.flags.yachtIn=true;{S}.stats.soldIn.bay=8"); await settle(); await settle()
        await ev(f"{g}.hangarMenu()"); await through(); await pg.wait_for_timeout(9000); await settle()
        await ev(f"{S}.clean=120000"); await settle()
        assert await step()==[11,0],await step()
        assert await ev(f"{S}.flags.rookMet")
        # Chapter 12
        await ev(f"{g}.familyMenu('jenn')"); await through(); await settle()
        await ev(f"{S}.stats.famOutings=({S}.flags.a2fam0||0)+4"); await settle()
        await ev(f"{S}.day=6;{S}.min=10*60;{g}.familyMenu('nathan')"); await through(); await settle()
        await ev(f"{S}.stats.cruises=1"); await settle(); assert await step()==[12,0],await step()
        # Chapter 13: the sit-down and the family ending
        await ev(f"{S}.min=12*60;{g}.tealMenu()"); await through(); await settle()
        await ev(f"{S}.min=21*60;{S}.home.love=90;{g}.resortMenu()"); await through()
        await pg.click("#foot button:has-text('Walk away')",force=True); await pg.wait_for_timeout(1800)
        assert await ev(f"{S}.flags.ending")=='vanish'
        assert await ev(f"{S}.story.ch")==13
        await pg.screenshot(path='t53_end.png')
        await ev(f"{g}.closeModal();{g}.journal('story')"); await pg.wait_for_timeout(200); t=await pg.inner_text('#body'); assert 'Your path' in t
        print('errs',errs); await b.close()
asyncio.run(main())
