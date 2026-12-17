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
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev(f"{G}.px=30*16;{G}.py=20*16;{W}.addItem('bag_kush',10);{G}.demand={{'down:kush':0.7}};{W}.npcs.push({{type:'buyer',x:{G}.px+10,y:{G}.py,tx:{G}.px+10,ty:{G}.py,spd:0,want:'kush',price:40,dist:'down',look:{{skin:'#e0a982',hair:'#222',style:'short',top:'#4a8a5a',ts:'tee',pants:'#333',shoes:'#fff',id:'hb'}},face:1,dir:'down',life:999}})")
        await pg.wait_for_timeout(400); print(await pg.inner_text('#prompt')); await pg.keyboard.press('e'); await pg.wait_for_timeout(300); await pg.screenshot(path='q_buyer.png')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(300); await pg.screenshot(path='q_haggle.png')
        await ev(f"{G}.xp.grow=99999;{W}.journal('skills')"); await pg.wait_for_timeout(300); await pg.screenshot(path='q_skills.png')
        print('errs',errs); await b.close()
asyncio.run(main())
