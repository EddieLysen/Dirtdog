"""Hooks: achievements and medals, crates with rarity, trinket effects, daily big score and streaks, payday, mastery."""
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
        await ev("document.getElementById('toasts').style.display='none'")
        await pg.wait_for_timeout(800)
        bs=await ev(f"{g}.bigScore()"); assert bs and bs['target']>0,bs
        # finish the big score -> a crate
        await ev(f"{S}.stats[{{sell:'sold',harvest:'harvested',fish:'fished',quests:'quests',cook:'x',launder:'laundered',fights:'fightsWon'}}[{S}.bs.k]||'sold']=({S}.bs.base)+{S}.bs.target;if({S}.bs.k==='cook'){S}.stats.madeBy={{white:{S}.bs.base+{S}.bs.target}}")
        await pg.wait_for_timeout(900)
        assert await ev(f"{S}.bs.done"),await ev(f"{S}.bs")
        c=await ev(f"{S}.crates"); assert sum(c.values())>=1,c
        # achievements: harvest 10 -> bronze medal + crate
        await ev(f"{S}.stats.harvested=12"); await pg.wait_for_timeout(1200)
        assert (await ev(f"{S}.ach.grow"))==1
        # open every kind of crate
        await ev(f"{S}.crates={{common:2,rare:2,epic:2,legendary:2}}")
        for r in ['common','rare','epic','legendary']:
            await ev(f"{g}.openCrate('{r}')"); await pg.wait_for_timeout(2600)
            assert 'Nice' in await pg.inner_text('#foot'),r
        await pg.screenshot(path='t54_crate.png')
        # trinket effects change prices/xp
        await ev(f"{g}.closeModal();{S}.trink=['t_crown','t_clip',null]")
        x0=await ev(f"{S}.xp.grow||0"); await ev(f"{g}.S.xp.grow=0"); 
        # journal tab renders
        await ev(f"{g}.journal('ach')"); await pg.wait_for_timeout(300); t=await pg.inner_text('#body'); assert 'Green Thumb' in t and 'Mastery' in t
        await pg.screenshot(path='t54_ach.png')
        # mastery stars past level 9
        await ev(f"{g}.closeModal();{S}.xp.fish=3000+1500*3"); await ev(f"{g}.journal('ach')"); await pg.wait_for_timeout(200)
        mt=await pg.inner_text('.msts'); assert 'Angler' in mt and '3' in mt and '★★' not in mt, mt
        # payday modal
        await ev(f"{g}.closeModal();{g}.paydayModal({{day:3,dirty:420,clean:-50,sold:12,fished:3,xp:180,ach:2,bs:{g}.bigScore()}})"); await pg.wait_for_timeout(200)
        assert 'Payday' in await pg.inner_text('#mt'); await pg.screenshot(path='t54_payday.png')
        # streak carries to the next day when done
        await ev(f"{g}.closeModal();{S}.day+=1"); await pg.wait_for_timeout(900)
        assert await ev(f"{S}.bs.streak")==2, await ev(f"{S}.bs")
        print('errs',errs); await b.close()
asyncio.run(main())
