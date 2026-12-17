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
        await pg.goto(GAME); await pg.wait_for_timeout(1200)
        await pg.screenshot(path='f_title.png')
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        G="window.__g.S"
        await pg.evaluate(f"{G}.px=56*16+8;{G}.py=39*16;{G}.min=18*60"); await pg.wait_for_timeout(400); await pg.screenshot(path='f_house.png')
        print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(400)
        print('scene',await pg.evaluate(f"{G}.scene"))
        await pg.evaluate(f"{G}.px=8.5*16+8;{G}.py=4.6*16+8"); await pg.wait_for_timeout(300); await pg.screenshot(path='f_inside.png'); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300); await pg.screenshot(path='f_jenn.png')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(300); await pg.screenshot(path='f_dinner.png'); await pg.keyboard.press('1')
        await pg.evaluate(f"window.__g.addItem('rod',1);{G}.min=12*60;{G}.px=3.2*16+8;{G}.py=7.4*16+8"); await pg.wait_for_timeout(300); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300); await pg.screenshot(path='f_nathan.png')
        await pg.keyboard.press('2'); await pg.wait_for_timeout(300); await pg.keyboard.press('1'); await pg.wait_for_timeout(200)
        print('home',await pg.evaluate(f"JSON.stringify({G}.home)"))
        # story ch7
        await pg.evaluate(f"{G}.story={{ch:6,st:0}};{G}.home.love=79"); await pg.wait_for_timeout(200)
        await pg.evaluate(f"{G}.px=8.5*16+8;{G}.py=4.6*16+8"); await pg.wait_for_timeout(200)
        print('pre',await pg.inner_text('#prompt'),await pg.evaluate("document.getElementById('modal').style.display"))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200)
        print('mt',await pg.inner_text('#mt'),await pg.inner_text('#body'))
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(150)
        print('st after jenn',await pg.evaluate(f"JSON.stringify({G}.story)"))
        await pg.evaluate(f"{G}.home.love=85"); await pg.wait_for_timeout(800)
        await pg.evaluate(f"{G}.px=3.2*16+8;{G}.py=7.4*16+8"); await pg.wait_for_timeout(200)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(200)
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(1000); await pg.screenshot(path='f_epilogue.png')
        print('story',await pg.evaluate(f"JSON.stringify({G}.story)+' moved '+{G}.flags.movedIn+' keepsakes '+JSON.stringify({G}.home.got)"))
        await pg.keyboard.press('1')
        await pg.evaluate(f"{G}.props.mansion=true;window.__g.goInside('mansion')"); await pg.wait_for_timeout(400); await pg.screenshot(path='f_mansion.png')
        print('errors',errs); await b.close()
asyncio.run(main())
