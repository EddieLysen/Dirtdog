import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1500)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        G="window.__g.S"
        async def tp(x,y,name,t=12*60):
            await pg.evaluate(f"{G}.min={t};{G}.px={x}*16+8;{G}.py={y}*16+8"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'd_{name}.png'); print(name,'prompt:',await pg.inner_text('#prompt'))
        await tp(80,26,'flats')
        await tp(89,13,'hillgate')
        await pg.evaluate(f"{G}.unlock={{harbor:true,canyon:true,hill:true}};{G}.trink=['t_watch','t_rollie',null]")
        await tp(100,20,'hill')
        await tp(120,36,'golf')
        await tp(100,46,'harbor')
        await tp(68,50,'cranes')
        await tp(138,30,'canyon')
        await tp(153,12,'clear')
        await tp(140,44,'camp',22*60)
        await tp(145,30,'river')
        print('visited',await pg.evaluate(f"JSON.stringify({G}.visited)"))
        await pg.keyboard.press('m'); await pg.wait_for_timeout(500); await pg.screenshot(path='d_map.png'); await pg.keyboard.press('Escape')
        await pg.keyboard.press('j'); await pg.wait_for_timeout(300); await pg.screenshot(path='d_story.png'); await pg.keyboard.press('Escape')
        # interiors
        for k in ['trap','cabin','mansion']:
            await pg.evaluate(f"{G}.props.{k}=true;window.__g.goInside('{k}')"); await pg.wait_for_timeout(400); await pg.screenshot(path=f'd_in_{k}.png')
            await pg.evaluate(f"{G}.scene='town'")
        # story talk with Mo: set to step 4 ch0
        await pg.evaluate(f"{G}.story={{ch:0,st:4}};{G}.px=6*16+8;{G}.py=26.5*16+8"); await pg.wait_for_timeout(300)
        print('prompt mo',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200); await pg.screenshot(path='d_dialog.png')
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(150)
        print('story',await pg.evaluate(f"JSON.stringify({G}.story)+' cred '+{G}.cred"))
        # fishing river pool
        await pg.evaluate(f"window.__g.addItem('rod',1);{G}.hot=2;{G}.px=143*16+8;{G}.py=30*16+8"); await pg.wait_for_timeout(300)
        print('river prompt',await pg.inner_text('#prompt'))
        print('errors',errs); await b.close()
asyncio.run(main())
