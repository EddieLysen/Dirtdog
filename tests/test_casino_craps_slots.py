import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        await pg.evaluate("window.__g.S.chips=20000;document.getElementById('toasts').style.display='none'")
        await pg.evaluate("window.__g.casinoCR()"); await pg.wait_for_timeout(400)
        box=await pg.eval_on_selector('#tblc','e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width/960]}')
        cl=lambda X,Y,btn='left': pg.mouse.click(box[0]+X*box[2],box[1]+Y*box[2],button=btn)
        await pg.keyboard.press('3')
        await cl(300,275); await cl(500,222); await cl(850,190); await cl(850,80); await cl(70,100)
        await pg.mouse.move(box[0]+600*box[2],box[1]+100*box[2]); await pg.wait_for_timeout(200)
        await pg.screenshot(path='y_cr1.png')
        for i in range(12):
            await pg.keyboard.press(' '); await pg.wait_for_timeout(1400)
            if i==1:
                await pg.keyboard.press('o'); await pg.keyboard.press('a'); await pg.wait_for_timeout(100)
            if i==2: await pg.screenshot(path='y_cr2.png')
        print('cr',await pg.evaluate("JSON.stringify([window.__t.CR.log,window.__t.CR.point,window.__t.CR.sess,window.__g.S.chips,window.__t.CR.msg])"))
        await pg.evaluate("window.__t.CR.point=null;window.__t.CR.pass=0;window.__t.CR.roll=null")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__g.casinoSL()"); await pg.wait_for_timeout(400)
        await pg.screenshot(path='y_sl0.png')
        await pg.keyboard.press(' '); await pg.wait_for_timeout(900); await pg.screenshot(path='y_slspin.png'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='y_sl1.png')
        # force a big win display
        await pg.evaluate("const SL=window.__t.SL;SL.celebrate={kind:'MEGA WIN',amt:24000,t0:performance.now()-1700}"); await pg.wait_for_timeout(100); await pg.screenshot(path='y_slbig.png')
        await pg.wait_for_timeout(2000)
        for i in range(15):
            await pg.keyboard.press(' '); await pg.wait_for_timeout(2000)
        print('sl',await pg.evaluate("JSON.stringify([window.__t.SL.sess,window.__g.S.chips,window.__g.S.jp,window.__t.SL.msg])"))
        print('errs',errs); await b.close()
asyncio.run(main())
