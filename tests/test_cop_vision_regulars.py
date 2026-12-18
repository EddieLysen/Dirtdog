"""Cop sight cones and suspicion, wanted stars, regular buyers who remember you."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew')
        # the welcome card opens a beat after New Game (later under CI load); close it once it's up, or it
        # pauses the game and fails the checks below
        await pg.wait_for_function("modalOpen",timeout=20000); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{S}.px=30*16;{S}.py=22*16;{S}.min=12*60;npcs.length=0")
        # a cop facing right sees what's in front, not what's behind, but feels you right up close
        await ev("window.__cop={type:'cop',x:26*16,y:22*16,tx:26*16,ty:22*16,spd:0,cool:0,face:1,dir:'side',look:randLook(true)}")
        assert await ev(f"{g}.copSees(window.__cop,Math.hypot(window.__cop.x-{S}.px,window.__cop.y-{S}.py))")
        await ev("window.__cop.face=-1")
        assert not await ev(f"{g}.copSees(window.__cop,Math.hypot(window.__cop.x-{S}.px,window.__cop.y-{S}.py))")
        await ev(f"{S}.px=window.__cop.x+16")
        assert await ev(f"{g}.copSees(window.__cop,Math.hypot(window.__cop.x-{S}.px,window.__cop.y-{S}.py))")
        # behind a cop while holding: suspicion never fills. He joins with a long wait so he never picks
        # a new spot to walk to (that turns him around), and no other patrols spawn. Wait on the game's own
        # clock (anim), not wall time, so CI load can't skew it.
        await ev(f"{S}.px=30*16;{g}.addItem('bag_kush',3);{S}.heat=100;window.__cop.face=-1;window.__cop.tx=window.__cop.x;window.__cop.ty=window.__cop.y;window.__cop.wait=1e9;window.__cop.dir='side';window.__spawnCop=spawnCop;spawnCop=()=>{{}};npcs.push(window.__cop)")
        t0=await ev("anim"); await pg.wait_for_function(f"anim>{t0}+1.8",timeout=20000)
        assert await ev("!(window.__cop.sus>0.5)") and await ev(f"!window.__cop.chase") and await ev("document.getElementById('modal').style.display")!='flex'
        # step into the cone: suspicion builds, then the stop or chase roll happens
        await ev(f"window.__cop.tx={S}.px-40;window.__cop.ty=window.__cop.y;window.__cop.spd=6;Math.random=()=>0.1")
        await pg.wait_for_function("window.__cop.sus>0.2",timeout=20000); await pg.screenshot(path='cop_cone.png')
        await pg.wait_for_function("!!window.__cop.chase||document.getElementById('modal').style.display==='flex'",timeout=20000)
        await ev("spawnCop=window.__spawnCop")
        # wanted stars
        await ev(f"{g}.closeModal();npcs.length=0;{S}.heat=60;{S}.warrant=0")
        assert await ev(f"{g}.wantedStars()")==2
        await ev(f"{S}.warrant={S}.day+3"); assert await ev(f"{g}.wantedStars()")==3
        # regulars: deals build trust and price
        await ev(f"{S}.warrant=0;{S}.heat=0;Math.random=()=>0.3")
        await ev(f"()=>{{const id={g}.regPick('down');const r={S}.regs[id];window.__b={{type:'buyer',x:{S}.px+20,y:{S}.py,tx:{S}.px+20,ty:{S}.py,spd:0,want:'kush',price:30,dist:'down',reg:id,look:r.look,face:1,dir:'down',life:999}};npcs.push(window.__b);}}")
        await ev(f"{g}.addItem('bag_kush',10)")
        for i in range(3):
            await ev(f"window.__b.done=false;{g}.buyerMenu(window.__b)"); await pg.wait_for_timeout(100)
            await pg.click("#foot button:has-text('Sell 1')",force=True); await pg.wait_for_timeout(100)
        r=await ev(f"{S}.regs[window.__b.reg]"); assert r['deals']==3,r
        await ev(f"window.__b.done=false;window.__b.hag=null;{g}.buyerMenu(window.__b)"); await pg.wait_for_timeout(100)
        assert '★' in await pg.inner_text('#mt'),await pg.inner_text('#mt')
        await pg.screenshot(path='regular.png')
        # haggle then walk off -> burned; make it right
        await ev(f"window.__b.hag=0.9;{g}.closeModal();{g}.buyerMenu(window.__b)"); await pg.click("#foot button:has-text('Walk away')",force=True)
        assert await ev(f"{S}.regs[window.__b.reg].burned")=='walk'
        await ev(f"{S}.dirty=500;{g}.buyerMenu(window.__b)"); assert 'won' in (await pg.inner_text('#body'))
        await pg.click("#foot button:has-text('Make it right')",force=True); await pg.wait_for_timeout(100)
        assert not await ev(f"{S}.regs[window.__b.reg].burned")
        print('errs',errs); await b.close()
asyncio.run(main())
