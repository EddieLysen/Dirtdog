import asyncio,sys,base64
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1200)
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        G="window.__g.S"
        await pg.evaluate(f"""(()=>{{const S={G};S.unlock.hard=true;S.potsOwned=8;S.dirty=20000;S.clean=20000;
          const st=['coca','poppy','coca','poppy','kush','coca','poppy','glue'];for(let i=0;i<8;i++)S.plants.alley[i]={{strain:st[i],days:[0,1,3,4,6,6,5,2][i],w:true,f:false}};
          S.px=9*16+8;S.py=10*16;}})()""")
        await pg.wait_for_timeout(400); await pg.screenshot(path='h_plants.png',clip={'x':380,'y':160,'width':520,'height':300})
        # harvest coca at pot 5 (8,8)
        await pg.evaluate(f"{G}.px=8*16+8;{G}.py=8*16+12"); await pg.wait_for_timeout(200); print(await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(150)
        await pg.evaluate(f"{G}.px=10*16+8;{G}.py=8*16+12"); await pg.wait_for_timeout(200); await pg.keyboard.press('e'); await pg.wait_for_timeout(150)
        print('inv',await pg.evaluate(f"JSON.stringify({G}.inv.filter(Boolean))"))
        # trap + lab
        await pg.evaluate(f"{G}.props.trap=true;{G}.lab=true;window.__g.addItem('labkit',2);window.__g.addItem('raw_pod',6);window.__g.goInside('trap')"); await pg.wait_for_timeout(300)
        await pg.evaluate(f"{G}.px=4.2*16+18;{G}.py=5.4*16+26"); await pg.wait_for_timeout(200); print('lab prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200); await pg.screenshot(path='h_lab.png')
        for i in range(4):
            await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#body button')].find(x=>!x.disabled);if(b)b.click();})()"); await pg.wait_for_timeout(100)
        await pg.keyboard.press('Escape')
        print('inv2',await pg.evaluate(f"JSON.stringify({G}.inv.filter(Boolean))"))
        await pg.evaluate(f"{G}.scene='town';{G}.px=72*16;{G}.py=22*16;{G}.min=20*60"); await pg.wait_for_timeout(300)
        # force hard buyer adjacent with OD 100%
        await pg.evaluate("""(()=>{const g=window.__g;for(const k in g.HARD)g.HARD[k].od=1;g.npcs.push({type:'buyer',x:g.S.px+10,y:g.S.py,tx:g.S.px+10,ty:g.S.py,spd:0,want:'hd_tar',price:200,dist:'flats',look:{id:'tb',skin:'#e0a982',hair:'#333',style:'short',top:'#666',ts:'tee',pants:'#333',shoes:'#eee'},face:1,dir:'down',life:999});})()""")
        await pg.wait_for_timeout(200); print('buyer prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200); await pg.screenshot(path='h_buyer.png'); await pg.keyboard.press('1'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='h_od.png')
        await pg.keyboard.press('Escape'); await pg.keyboard.press('3'); await pg.wait_for_timeout(300); await pg.screenshot(path='h_od2.png'); await pg.keyboard.press('Escape')
        print('heat',await pg.evaluate(f"{G}.heat+' '+JSON.stringify({G}.heatFloor)+' deaths '+{G}.stats.odDeaths"))
        # family
        await pg.evaluate("window.__g.endDay('shelter')"); await pg.wait_for_timeout(200)
        await pg.evaluate("window.__g.endDay('shelter')"); await pg.wait_for_timeout(1600)
        print('family',await pg.evaluate(f"JSON.stringify({G}.family)+' day '+{G}.day"))
        await pg.keyboard.press('Escape')
        for i in range(4): await pg.evaluate("window.__g.endDay('shelter')"); await pg.wait_for_timeout(100)
        await pg.wait_for_timeout(1600); await pg.screenshot(path='h_report.png')
        print('family2',await pg.evaluate(f"JSON.stringify({G}.family)+' heat '+{G}.heat+' day '+{G}.day"))
        await pg.keyboard.press('Escape')
        await pg.evaluate(f"{G}.px=55.4*16+8;{G}.py=11*16+4;{G}.min=12*60"); await pg.wait_for_timeout(300); print('jess prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200); await pg.screenshot(path='h_jess.png')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(200)
        print('family3',await pg.evaluate(f"JSON.stringify({G}.family)"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200); await pg.screenshot(path='h_jessnpc.png',clip={'x':500,'y':240,'width':280,'height':220})
        print('errors',errs); await b.close()
asyncio.run(main())
