import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
FISHBOT="""window.__fb=setInterval(()=>{const F=window.__g.fishing;if(!F||F.phase!=='game')return;const want=F.fy>F.bp+F.barH/2;
if(want!==window.__fh){window.__fh=want;dispatchEvent(new KeyboardEvent(want?'keydown':'keyup',{key:' '}));}},30);"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await pg.wait_for_timeout(400);await ev("document.querySelector('#foot button:last-child')&&document.querySelector('#foot button:last-child').click();document.getElementById('toasts').style.display='none'")
        await ev(f"{G}.xp.fish=200;{G}.dirty=1000;{W}.addItem('rod',1)")
        # sterling menu
        await ev(f"{G}.px=29*16+8;{G}.py=46.5*16"); await pg.wait_for_timeout(300)
        await ev('window.__g.peteMenu()'); await pg.wait_for_timeout(300); await pg.screenshot(path='fi_sterling.png'); print(await pg.inner_text('#foot'))
        await ev("[...document.querySelectorAll('#foot button')].find(b=>b.textContent.includes('Crab pot')).click()"); await pg.wait_for_timeout(200)
        await ev("[...document.querySelectorAll('#foot button')].find(b=>b.textContent.includes('Shrimp')).click()"); await pg.wait_for_timeout(200)
        await ev("document.querySelector('#foot button:last-child').click()")
        # spots
        print('spots',await ev(f"JSON.stringify({G}.fspots)"))
        sp=await ev(f"JSON.stringify({G}.fspots.list[0])")
        import json; sp=json.loads(sp)
        await ev(f"{W}.startFishing({{x:{sp['x']}*16+8,y:{sp['y']}*16+8,pool:'{sp['pool']}'}})"); await pg.wait_for_timeout(100)
        print('fishing',await ev("JSON.stringify({b:window.__g.fishing.bait,s:!!window.__g.fishing.spot})"))
        await ev(FISHBOT)
        await ev("window.__g.fishing.t=0.1"); await pg.wait_for_timeout(300); await ev("window.__g.fishPress()"); await pg.wait_for_timeout(200)
        print('beh',await ev("window.__g.fishing&&window.__g.fishing.beh"))
        for k in range(60):
            if not await ev("!!window.__g.fishing"): break
            await pg.wait_for_timeout(250)
        await ev("window.__g.fishing=null")
        await pg.evaluate("(()=>{const f=window.__g;})()")
        # crab pot: drop near water
        slot=await ev(f"{G}.inv.findIndex(s=>s&&s.id==='crabpot')"); await ev(f"{G}.hot={slot}")
        await ev(f"{G}.px=29*16+8;{G}.py=45*16+8"); await pg.wait_for_timeout(300); pr=await pg.inner_text('#prompt'); print('prompt',pr)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200)
        print('pots',await ev(f"JSON.stringify({G}.cpots)"))
        await ev(f"{W}.endDay('shelter')"); await pg.wait_for_timeout(300); await ev("document.querySelectorAll('#foot button').forEach(b=>b.click())")
        print('pots2',await ev(f"JSON.stringify({G}.cpots)"))
        print('errs',errs); await b.close()
asyncio.run(main())
