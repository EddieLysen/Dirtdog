import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
SOLVER="""window.__solve=setInterval(()=>{const m=document.getElementById('lkm'),z=document.getElementById('lkz');if(!m||!z)return;
const p=parseFloat(m.style.left),a=parseFloat(z.style.left),w=parseFloat(z.style.width);if(p>a+w*0.3&&p<a+w*0.7){if(!window.__cool||performance.now()-window.__cool>250){window.__cool=performance.now();dispatchEvent(new KeyboardEvent('keydown',{key:' '}));}}},4);"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1200)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        G="window.__g.S"; W="window.__g"; ev=lambda js: pg.evaluate(js)
        await ev(SOLVER)
        await ev(f"{G}.story={{ch:3,st:0}};{G}.side.heist={{st:4,k:3}};{G}.min=60")
        await ev(f"{W}.heistRun()"); await pg.wait_for_timeout(9000)
        print('heist',await ev(f"JSON.stringify([{G}.dirty,{G}.side.heist,{G}.trink,{G}.inv.filter(Boolean).map(s=>s.id)])"))
        await pg.screenshot(path='g_heistdone.png'); await ev("document.querySelector('#foot button').click()")
        # vipers flow
        await ev(f"{G}.side.vipers={{st:1,beat:[]}};{G}.unlock.harbor=true;{G}.px=68*16;{G}.py=11*16+8;{G}.min=14*60"); await pg.wait_for_timeout(900)
        print('vipers',await ev(f"{W}.npcs.filter(n=>n.type==='side').map(n=>n.key+'@'+Math.round(n.x/16)+','+Math.round(n.y/16)).join(' ')"))
        await pg.screenshot(path='g_vipers.png')
        # rex & kane spots
        await ev(f"{G}.side.candy={{st:1}};{G}.side.vipers={{st:2,beat:[0,1,2]}};{G}.min=23*60;{G}.px=90*16;{G}.py=45*16"); await pg.wait_for_timeout(900)
        print('night',await ev(f"{W}.npcs.filter(n=>n.type==='side').map(n=>n.key+'@'+Math.round(n.x/16)+','+Math.round(n.y/16)).join(' ')"))
        await ev(f"{G}.px=101*16+8;{G}.py=44*16+20"); await pg.wait_for_timeout(500); await pg.screenshot(path='g_kane.png'); print('prompt',await pg.inner_text('#prompt'))
        # burglary
        await ev(f"{W}.addItem('crowbar',1);{G}.unlock.hill=true;{G}.px=105.5*16+8;{G}.py=20*16+14"); await pg.wait_for_timeout(500); print('prompt',await pg.inner_text('#prompt'))
        await pg.screenshot(path='g_house.png')
        await pg.keyboard.press('e'); await pg.wait_for_timeout(6000)
        print('burg',await ev(f"JSON.stringify([{G}.stats.burgs,{G}.heat,{G}.inv.filter(Boolean).map(s=>s.id)])"),await pg.inner_text('#body'))
        await ev("document.querySelector('#foot button').click()")
        await ev(f"{W}.slyMenu()"); await pg.wait_for_timeout(200); await pg.screenshot(path='g_sly2.png')
        print('errs',errs)
        await b.close()
asyncio.run(main())
