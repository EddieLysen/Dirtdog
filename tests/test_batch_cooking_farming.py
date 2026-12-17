"""Scale: batch cooking (x3/x5/x10 with bench upgrades), plant-a-row and harvest-all, the Mesa farm."""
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
        # batch cooking: Chemist 2 -> up to 3 at once
        await ev(f"()=>{{const s={S};s.story={{ch:3,st:0}};s.xp.chem=160;s.lab=true;s.props.wh=true;s.energy=100;for(const [it,nn] of {g}.HARD.white.recipe){g}.addItem(it,nn*4);{g}.goInside('wh');}}"); await pg.wait_for_timeout(300)
        await ev(f"{g}.labMenu(false)"); await pg.wait_for_timeout(200)
        txt=await pg.inner_text('#body'); assert 'Cooks 3 batches' in txt,txt[:400]
        await pg.click("#body button:has-text('Cook ×3')"); await pg.wait_for_timeout(9000)
        made=await ev(f"{S}.stats.madeBy.white"); assert made==3,made
        # bench upgrades
        await ev(f"{g}.closeModal();{S}.clean=100000;{S}.cred=20;{S}.xp.chem=900"); await ev(f"{g}.labMenu(false)"); await pg.click("#foot button:has-text('lab rig')",force=True); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.labTier")==1
        await ev(f"for(const k in {S}.xp){S}.xp[k]=600;{S}.xp.chem=1300;{S}.story={{ch:5,st:0}}"); await ev(f"{g}.labMenu(false)"); await pg.click("#foot button:has-text('industrial still')",force=True); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.labTier")==2
        await ev(f"{g}.closeModal();{g}.goInside('home')"); await ev(f"{S}.scene='town'")
        # plant a row and harvest everything (Grower 3)
        await ev(f"()=>{{const s={S};s.xp.grow=320;s.potsOwned=8;s.plants.alley=Array(8).fill(null);s.inv[0]={{id:'seed_kush',n:6}};s.hot=0;s.energy=100;{g}.potAct('alley',0,{g}.HOME.pots,s.plants.alley);}}")
        n=await ev(f"{S}.plants.alley.filter(Boolean).length"); assert n==8,n  # 6 + the 2 starter seeds
        await ev(f"()=>{{const s={S};for(const q of s.plants.alley)if(q){{q.days=9;q.pest=false;}}{g}.potAct('alley',0,{g}.HOME.pots,s.plants.alley);}}")
        n=await ev(f"{S}.plants.alley.filter(Boolean).length"); assert n==0,n
        # the farm
        await ev(f"{S}.unlock.mesa=true;{S}.clean=70000;{S}.xp.grow=900;{g}.farmMenu()"); await pg.click('#foot button >> nth=0',force=True); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.flags.farm")
        assert await ev(f"{g}.potSets().some(x=>x[0]==='farm'&&x[1].length===24)")
        await ev(f"{S}.px=220*16;{S}.py=52*16"); await pg.wait_for_timeout(500); await pg.screenshot(path='t58_farm.png')
        print('errs',errs); await b.close()
asyncio.run(main())
