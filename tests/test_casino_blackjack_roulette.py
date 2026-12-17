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
        await pg.evaluate("window.__g.S.chips=5000;document.getElementById('toasts').style.display='none'")
        await pg.evaluate("tblOpen&&0") if False else None
        await pg.evaluate("window.__g.casino()")
        await pg.wait_for_timeout(400)
        await pg.screenshot(path='x_bjbet.png')
        # click spots 1 and 3
        box=await pg.eval_on_selector('#tblc','e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.width/960]}')
        for sx in [250,710]:
            await pg.mouse.click(box[0]+sx*box[2],box[1]+492*box[2]); await pg.wait_for_timeout(100)
        await pg.keyboard.press(' '); await pg.wait_for_timeout(2500); await pg.screenshot(path='x_bjplay.png')
        for i in range(6):
            await pg.keyboard.press('n'); await pg.keyboard.press('s'); await pg.wait_for_timeout(700)
        await pg.wait_for_timeout(2500); await pg.screenshot(path='x_bjdone.png')
        print('bj',await pg.evaluate("JSON.stringify([window.__t.BJS.phase,window.__t.BJS.hands.map(h=>[h.cards.map(o=>o.c),h.res,h.net]),window.__t.BJS.dealer.map(o=>o.c),window.__g.S.chips])"))
        for r in range(5):
            await pg.keyboard.press(' '); await pg.wait_for_timeout(300); await pg.keyboard.press(' '); await pg.wait_for_timeout(2000)
            for i in range(6): await pg.keyboard.press('n'); await pg.keyboard.press('h' if r%2 else 's'); await pg.wait_for_timeout(500)
            await pg.wait_for_timeout(2500)
        print('bj',await pg.evaluate("JSON.stringify([window.__t.BJS.phase,window.__t.BJS.sess,window.__t.BJS.streak,window.__t.BJS.hist])"))
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__g.casinoRL()"); await pg.wait_for_timeout(400)
        for (X,Y) in [(400+38+38*5+19,70+31),(400+38+38*6,70+31),(400+38*3,70+62*3),(400+38+38*2*2+38,70+62*4.5),(400+38+38*4+38*2,70+62*3.5)]:
            await pg.mouse.click(box[0]+X*box[2],box[1]+Y*box[2]); await pg.wait_for_timeout(80)
        await pg.mouse.move(box[0]+(400+38+38*3)*box[2],box[1]+(70+62)*box[2]); await pg.wait_for_timeout(200)
        await pg.screenshot(path='x_rlbet.png')
        print('rl bets',await pg.evaluate("JSON.stringify(Object.values(window.__t.RL.bets).map(b=>[b.l,b.pay,b.amt,b.nums.length]))"))
        await pg.keyboard.press(' '); await pg.wait_for_timeout(3000); await pg.screenshot(path='x_rlspin.png'); await pg.wait_for_timeout(5500)
        await pg.screenshot(path='x_rldone.png')
        print('rl',await pg.evaluate("JSON.stringify([window.__t.RL.last,window.__t.RL.msg,window.__t.RL.streak,window.__g.S.chips])"))
        print('errs',errs); await b.close()
asyncio.run(main())
