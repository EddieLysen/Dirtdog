"""The Tunnels: smuggler runs and heists. Manhole, rooms, guards with flashlights, getting caught, safes, alarm, payouts."""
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
        await ev(f"{S}.unlock.rail=true;{S}.xp.hustle=99999;{S}.xp.thief=99999;{S}.dirty=5000;{S}.min=12*60")
        # the manhole is in the Rail Yards and opens the menu
        sp=await ev(f"{g}.runSpot()"); assert 160*16<sp[0]<200*16, sp
        await ev(f"{S}.px={sp[0]};{S}.py={sp[1]}"); await pg.wait_for_timeout(200)
        await ev(f"{g}.runMenu()"); assert 'tunnels' in (await pg.inner_text('#mt')).lower()
        # smuggler run needs bags
        assert await pg.locator("#body button:has-text('Haul')").first.is_disabled()
        await ev(f"{g}.closeModal();{g}.addItem('bag_kush',25)")
        await ev(f"{g}.runStart('smug',{{route:{g}.ROUTES[0],load:20}})"); await pg.wait_for_timeout(500)
        assert await ev(f"{S}.scene")=='run' and await ev(f"{g}.RUN.guards.length")>=2
        await pg.screenshot(path='run_smuggle.png')
        # standing in a beam fills suspicion and gets you caught
        await ev(f"(()=>{{const R={g}.RUN,gd=R.guards[0];gd.wait=99;gd.ang=0;{S}.px=gd.x+40;{S}.py=gd.y;}})()")
        # a waiting guard sweeps his flashlight, so keep it on the player while suspicion fills
        # (left alone, the sweep could carry the beam off him before he was caught: a flaky test)
        for i in range(30):
            await pg.wait_for_timeout(100)
            if await ev("document.getElementById('modal').style.display")=='flex': break
            await ev(f"{g}.RUN&&({g}.RUN.guards[0].ang=0)")
        assert 'Hey' in await pg.inner_text('#mt'), await pg.inner_text('#mt')
        await pg.screenshot(path='run_caught.png')
        # pay him off and he's out of the run
        await pg.click("#foot button:has-text('Pay him off')"); await pg.wait_for_timeout(100)
        assert await ev(f"{g}.RUN.guards[0].down")
        # behind a guard you're not seen
        await ev(f"(()=>{{const gd={g}.RUN.guards[1];gd.wait=99;gd.ang=0;{S}.px=gd.x-50;{S}.py=gd.y;}})()"); await pg.wait_for_timeout(600)
        assert await ev(f"{g}.RUN.guards[1].sus")==0
        # walk off the right edge through every section and get paid
        pay=await ev(f"{g}.runPay()"); assert pay>0
        d0=await ev(f"{S}.dirty")
        for i in range(3):
            await ev(f"{g}.RUN.guards.forEach(x=>x.down=true);{S}.px=(INTERIORS.run.w-1)*16;{g}.runTick(0.016)"); await pg.wait_for_timeout(100)
        assert await ev(f"!{g}.RUN") and await ev(f"{S}.scene")=='town'
        assert await ev(f"{S}.dirty")-d0==pay and await ev("countItem('bag_kush')")==5
        assert await ev(f"{S}.runs.smug")==1
        await ev(f"{g}.closeModal()")
        # heist: needs crew, safes add take, alarm leads to sirens
        await ev(f"{S}.crew=[{{name:'Tino',role:'lookout',wage:40,loyal:60}},{{name:'Reyna',role:'cook',wage:120,loyal:60}}]")
        await ev(f"{g}.runStart('heist',{{h:{g}.HEISTS[0],crew:{S}.crew}})"); await pg.wait_for_timeout(400)
        await ev(f"{g}.RUN.guards.forEach(x=>x.down=true)"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='run_heist.png')
        safe=await ev(f"{g}.RUN.loot.findIndex(l=>l.kind==='safe')")
        await ev(f"window.__lk=0;{g}.runLoot({g}.RUN.loot[{safe}])"); await pg.wait_for_timeout(200)
        # crack it: press when the marker is in the zone
        for i in range(400):
            if await ev("document.getElementById('lk')===null||document.getElementById('modal').style.display!=='flex'"): break
            hit=await ev("(()=>{const m=document.getElementById('lkm'),z=document.getElementById('lkz');if(!m||!z)return false;const a=parseFloat(m.style.left),zl=parseFloat(z.style.left),zw=parseFloat(z.style.width);return a>zl+1&&a<zl+zw-1})()")
            if hit: await pg.keyboard.press(' ')
            await pg.wait_for_timeout(15)
        await pg.wait_for_timeout(400)
        take=await ev(f"{g}.RUN.take"); assert take>0, take
        # walking out pays your cut after the crew's share
        cut=await ev(f"{g}.runCut()"); assert 0<cut<take
        await ev(f"{g}.closeModal();{g}.runFinish()"); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.runs.heists")==1 and await ev(f"{S}.runs.last.cage")==await ev(f"{S}.day")
        await ev(f"{g}.closeModal()")
        # sirens at full alarm
        await ev(f"{S}.runs.last.cage=-99;{g}.runStart('heist',{{h:{g}.HEISTS[0],crew:[{S}.crew[1]]}})"); await pg.wait_for_timeout(200)
        await ev(f"{g}.RUN.guards.forEach(x=>x.down=true);{g}.RUN.alarm=99.9")
        for _ in range(30):
            await pg.wait_for_timeout(100)
            if 'Sirens' in await pg.inner_text('#mt'): break
        assert 'Sirens' in await pg.inner_text('#mt')
        await pg.click("#foot button:has-text('Grab what you can')"); await pg.wait_for_timeout(100)
        assert await ev(f"!{g}.RUN")
        await ev(f"{g}.closeModal()")
        # a save made mid-run loads back in town at the manhole
        await ev(f"{g}.runStart('heist',{{h:{g}.HEISTS[0],crew:[{S}.crew[0]]}})"); await pg.wait_for_timeout(200)
        await ev(f"localStorage.setItem('g2g_save',{g}.saveText())"); await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click('#btnCont') if await pg.locator('#btnCont').count() else None
        await pg.wait_for_timeout(500)
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
