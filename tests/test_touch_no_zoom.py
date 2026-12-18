"""Touch screens never zoom the page: the viewport forbids scaling, taps use
touch-action: manipulation (no double-tap zoom, no tap delay) while the stick,
game canvas and hotbar keep their own settings, iOS pinch gestures and
two-finger moves are cancelled, and a fast double tap on the $1,000 chip at the
cashier cage buys twice without zooming."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(**p.devices['iPhone 13 landscape']); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
        ev=pg.evaluate; g='window.__g'
        vp=await ev("document.querySelector('meta[name=viewport]').content")
        assert 'maximum-scale=1' in vp and 'user-scalable=no' in vp, vp
        await pg.tap('#btnNew'); await pg.wait_for_timeout(600); await ev(f'{g}.csEnd();{g}.closeModal()'); await pg.wait_for_timeout(400)
        ta=lambda sel: ev(f"getComputedStyle(document.querySelector('{sel}')).touchAction")
        assert await ta('body')=='manipulation'
        assert await ta('#c')=='none'
        assert await ta('#tStick')=='none'
        assert await ta('#tMenu')=='none'
        assert await ta('#hotbar')=='pan-x'
        # iOS pinch (gesturestart) and two-finger moves are cancelled; one finger is left alone
        assert await ev("!document.dispatchEvent(new Event('gesturestart',{cancelable:true}))")
        two="""(n)=>{const el=document.getElementById('c');const ts=[...Array(n)].map((_,i)=>new Touch({identifier:i,target:el,clientX:100+i*50,clientY:100}));
          return !el.dispatchEvent(new TouchEvent('touchmove',{touches:ts,targetTouches:ts,changedTouches:ts,bubbles:true,cancelable:true}))}"""
        assert await ev(f"({two})(2)")
        assert not await ev(f"({two})(1)")
        # fast double tap on the $1,000 chip buys twice and the page stays at 100%
        await ev(f"{g}.S.dirty=5000;{g}.S.chips=0;cageMenu()"); await pg.wait_for_timeout(300)
        btn=pg.locator('#body .chipb', has_text='1K')
        await btn.tap(); await pg.wait_for_timeout(120); await btn.tap(); await pg.wait_for_timeout(400)
        assert await ev(f"{g}.S.chips")==2000, await ev(f"{g}.S.chips")
        assert await ev("visualViewport.scale")==1
        assert await ta('#foot button')=='manipulation'
        assert errs==[], errs
        await b.close()
    print('ok')
asyncio.run(main())
