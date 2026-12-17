import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)+str(e.stack)[:300]))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev(f"{W}.closeModal();{G}.xp.fish=99999;{G}.story.ch=6;for(const k in {G}.xp){G}.xp[k]=99999;{W}.addItem('rod',1);{W}.addItem('bait_squid',20)")
        slot=await ev(f"{G}.inv.findIndex(s=>s&&s.id==='rod')"); await ev(f"{G}.hot={slot}")
        res={}
        for rod in [0,2,4]:
            await ev(f"{G}.gear.rod={rod}")
            seen={}
            for i in range(25):
                await ev(f"{G}.px=29*16+8;{G}.py=45*16+8;{G}.min=22*60;{G}.energy=100;{W}.startFishing({{x:29*16+8,y:47*16+8,pool:'ocean'}})")
                await ev(f"{W}.fishing.phase='bite';{W}.fishPress()")
                f=await ev(f"{W}.fishing?{W}.fishing.fish.id+':'+{W}.fishing.fish.diff+':'+Math.round({W}.fishing.barH):'none'")
                k=f.split(':')[0]; seen[k]=f
                if rod==4 and i==24 or (rod==4 and int(f.split(':')[1] if f!='none' else 0)>=6 and 'shot' not in res):
                    res['shot']=1; await pg.wait_for_timeout(250); await pg.keyboard.down(' '); await pg.wait_for_timeout(900); await pg.screenshot(path='f_game.png'); await pg.keyboard.up(' ')
                await ev(f"{W}.fishing=null")
            print('rod',rod,sorted(set(seen.values()),key=lambda x:(x+':0:0').split(':')[1]))
        await ev(f"{G}.inv.fill(null);"+"".join(f"{W}.addItem('fish_{i}',1);" for i in ['batray','puffer','opah','oarfish','coelacanth','koi','gar','sailfish']))
        await pg.wait_for_timeout(300); await pg.screenshot(path='f_inv.png',clip={'x':330,'y':700,'width':620,'height':100})
        print('errs',errs); await b.close()
asyncio.run(main())
