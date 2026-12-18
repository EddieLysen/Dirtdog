"""Touch stick pace: a small push walks slowly, most of the way walks at full
speed without running, and only dragging past the ring runs (lit ring, 1.6x).
Running holds until the thumb comes back inside the ring, so a thumb near
the edge doesn't flicker between walking and running. Keyboard walking speed
is unchanged."""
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
        await pg.tap('#btnNew'); await pg.wait_for_timeout(600); await ev(f'{g}.csEnd();{g}.closeModal()'); await pg.wait_for_timeout(400)
        push="""(f)=>{const s=document.getElementById('tStick'),r=s.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
          const P=(t,x)=>s.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:x,clientY:cy,bubbles:true,cancelable:true}));
          P('pointerdown',cx);P('pointermove',cx+r.width/2*f);return [window.__g.PAD.x,window.__g.PAD.run,s.classList.contains('run')]}"""
        up="document.getElementById('tStick').dispatchEvent(new PointerEvent('pointerup',{pointerId:7,bubbles:true}))"
        # stick mapping
        x,run,lit=await ev(f"({push})(0.1)"); assert x==0 and not run, (x,run)
        await ev(up)
        x,run,lit=await ev(f"({push})(0.3)"); assert 0.3<x<0.6 and not run and not lit, x
        await ev(up)
        x,run,lit=await ev(f"({push})(0.9)"); assert abs(x-1)<1e-6 and not run, x
        await ev(up)
        x,run,lit=await ev(f"({push})(1.0)"); assert not run, 'edge of the ring should still walk'
        await ev(up)
        x,run,lit=await ev(f"({push})(1.5)"); assert abs(x-1)<1e-6 and run and lit, (x,run,lit)
        # no flicker: easing back to the edge keeps running, inside the ring walks
        move="""(f)=>{const s=document.getElementById('tStick'),r=s.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
          s.dispatchEvent(new PointerEvent('pointermove',{pointerId:7,clientX:cx+r.width/2*f,clientY:cy,bubbles:true,cancelable:true}));
          return [window.__g.PAD.run,s.classList.contains('run')]}"""
        assert await ev(f"({move})(1.05)")==[True,True]
        assert await ev(f"({move})(0.8)")==[False,False]
        assert await ev(f"({move})(1.1)")==[False,False], 'should need to go past the ring again'
        assert await ev(f"({move})(1.3)")==[True,True]
        await ev(up)
        assert await ev(f"{g}.PAD.x")==0 and not await ev(f"{g}.PAD.run")
        assert not await ev("document.getElementById('tStick').classList.contains('run')")
        # game speed: half push is slower than a full push, which is slower than running
        x0=await ev(f"{g}.S.px"); y0=await ev(f"{g}.S.py")
        async def go(f):
            await ev(f"{g}.S.px={x0};{g}.S.py={y0};{g}.S.energy=100"); await pg.wait_for_timeout(50)
            await ev(f"({push})({f})"); await pg.wait_for_timeout(600)
            d=await ev(f"{g}.S.px")-x0; await ev(up); await pg.wait_for_timeout(300); return d
        slow,walk,runD=await go(0.3),await go(0.9),await go(1.5)
        assert 0<slow<walk*0.75 and walk*1.3<runD, (slow,walk,runD)
        assert errs==[], errs
        await b.close()
    print('ok')
asyncio.run(main())
