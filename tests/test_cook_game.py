"""Cooking minigame: chop on the beat, stop the heat, season from memory; stars set portions and gold dishes; batches."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
PLAY_PERFECT = """async()=>{const g=window.__g;
 const wait=ms=>new Promise(r=>setTimeout(r,ms));
 // chop: press right on each beat
 const C=g.CG;const n=C.R.beats;
 for(let i=0;i<n;i++){const at=C.t0+(i+1)*750;const d=at-performance.now();if(d>0)await wait(d);g.CG&&document.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));await wait(20);}
 while(g.CG&&g.CG.step!==1)await wait(30);
 g.CG.v=(g.CG.zone[0]+g.CG.zone[1])/2;g.CG.spd=0;
 document.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));
 while(g.CG&&g.CG.step!==2)await wait(30);
 await wait(200);
 for(const s of g.CG.R.sp){const i=g.CG.opts.indexOf(s);document.dispatchEvent(new KeyboardEvent('keydown',{key:String(i+1),bubbles:true}));await wait(40);}
 while(g.CG)await wait(30);
}"""
PLAY_BAD = """async()=>{const g=window.__g;const wait=ms=>new Promise(r=>setTimeout(r,ms));
 while(g.CG&&g.CG.step!==1)await wait(50);
 const z=g.CG.zone;g.CG.v=z[0]>0.5?0:1;g.CG.spd=0;
 document.dispatchEvent(new KeyboardEvent('keydown',{key:' ',bubbles:true}));
 while(g.CG&&g.CG.step!==2)await wait(30);
 const wrong=g.CG.opts.map((s,i)=>[s,i]).filter(([s])=>!g.CG.R.sp.includes(s)).slice(0,3);
 for(const [s,i] of wrong){document.dispatchEvent(new KeyboardEvent('keydown',{key:String(i+1),bubbles:true}));await wait(40);}
 while(g.CG)await wait(30);
}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{g}.addItem('groceries',12);{g}.addItem('fish_sardine',4)")
        assert await ev(f"{g}.mealSets('meal_tacos')")==4
        await ev(f"{g}.cookMenu()"); await pg.wait_for_timeout(100)
        assert await pg.locator("#body button:has-text('Cook ×4')").count()>=1
        # perfect batch of 3 tacos -> gold, extra portions
        await ev(f"{g}.cookIt('meal_tacos',3)"); await pg.wait_for_timeout(400)
        await pg.screenshot(path='cook_chop.png')
        await ev(PLAY_PERFECT); await pg.wait_for_timeout(200)
        await pg.screenshot(path='cook_done.png')
        assert await ev(f"countItem('meal_tacos_gold')")==6, await ev(f"countItem('meal_tacos_gold')")
        assert await ev(f"{g}.mealSets('meal_tacos')")==1
        assert '★★★★★' in await pg.inner_text('#body')
        # a bad cook: no extra, not gold
        await ev(f"{g}.closeModal();{g}.cookIt('meal_bar',1)"); await pg.wait_for_timeout(200)
        await ev(PLAY_BAD); await pg.wait_for_timeout(200)
        assert await ev(f"countItem('meal_bar')")==2 and await ev(f"countItem('meal_bar_gold')")==0
        # heat step and season step screenshots
        await ev(f"{g}.closeModal();{g}.cookGame('meal_boil','Cooking Seafood boil',()=>{{}})"); await pg.wait_for_timeout(5300)
        await pg.screenshot(path='cook_heat.png')
        await ev(f"{g}.CG.v=0.5;document.dispatchEvent(new KeyboardEvent('keydown',{{key:' '}}))"); await pg.wait_for_timeout(1000)
        await pg.screenshot(path='cook_season.png')
        await ev("(async()=>{const g=window.__g;while(g.CG)await new Promise(r=>setTimeout(r,100));})()")
        # gold tacos eat with a stronger buff
        assert await ev(f"ITEMS.meal_tacos_gold.bm")>await ev(f"ITEMS.meal_tacos.bm")
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
