import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
SOLVER="""window.__ls=setInterval(()=>{const m=document.getElementById('lkm'),z=document.getElementById('lkz');if(!m||!z)return;
const p=parseFloat(m.style.left),a=parseFloat(z.style.left),w=parseFloat(z.style.width);if(p>a+w*0.3&&p<a+w*0.7){if(!window.__cool||performance.now()-window.__cool>250){window.__cool=performance.now();dispatchEvent(new KeyboardEvent('keydown',{key:' '}));}}},4);"""
FISHBOT="""window.__fb=setInterval(()=>{const F=window.__g.fishing;if(!F||F.phase!=='game')return;const want=F.fy>F.bp+F.barH/2;
if(want!==window.__fh){window.__fh=want;dispatchEvent(new KeyboardEvent(want?'keydown':'keyup',{key:' '}));}},30);"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{G}.min=13*60;{G}.px=30*16;{G}.py=20*16;{G}.energy=100")
        for mk,dx in [('local',-30),('tourist',0),('suit',30)]:
            await ev(f"{W}.npcs.push({{type:'civ',mark:'{mk}',x:{G}.px+{dx},y:{G}.py-20,tx:{G}.px+{dx},ty:{G}.py-20,spd:0,look:{{skin:'#e0a982',hair:'#222',style:'short',top:'#4a8a5a',ts:'tee',pants:'#333',shoes:'#fff',id:'c{mk}'}},face:1,dir:'down',life:999}})")
        await pg.wait_for_timeout(400); await pg.screenshot(path='w_civs.png',clip={'x':440,'y':200,'width':400,'height':300})
        await ev(f"{G}.px+=30;{G}.py-=8"); await pg.wait_for_timeout(300); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400); await pg.screenshot(path='w_pick.png')
        await ev(SOLVER); await pg.wait_for_timeout(6000)
        print('pick',await ev(f"JSON.stringify([{G}.stats.picks,{G}.dirty,{G}.heat,{G}.inv.filter(Boolean).map(s=>s.id)])"))
        await ev("clearInterval(window.__ls)")
        # fishing
        await ev(FISHBOT)
        res=[]
        for i in range(6):
            await ev(f"{W}.addItem('rod',1);{G}.energy=100;{G}.px=40*16;{G}.py=58*16;window.__g.startFishing({{x:{G}.px,y:{G}.py+40,pool:'ocean'}})")
            await ev(f"window.__g.fishing.t=0.1"); await pg.wait_for_timeout(300)
            await ev("window.__g.fishPress()"); await pg.wait_for_timeout(200)
            if i==0: await pg.wait_for_timeout(1500); await pg.screenshot(path='w_fish.png')
            for k in range(60):
                f=await ev("!!window.__g.fishing")
                if not f: break
                await pg.wait_for_timeout(250)
        print('fish',await ev(f"JSON.stringify([{G}.stats.fished,{G}.stats.perfectFish,{G}.stats.trophies,{G}.fishRec])"))
        print('errs',errs); await b.close()
asyncio.run(main())
