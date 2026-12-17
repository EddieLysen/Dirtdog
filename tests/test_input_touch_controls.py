"""Touch controls on a phone held sideways: joystick, Use, Menu/Phone/Bag,
the collapsed HUD strip and its full-screen sheet, the close button for menus,
press-and-hold item cards, and the turn-your-phone card in portrait."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
SHOT=os.environ.get('SHOTS')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(**p.devices['iPhone 13 landscape']); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        async def shot(n):
            if SHOT: await pg.screenshot(path=os.path.join(SHOT,n+'.png'))
        await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
        g='window.__g'; ev=pg.evaluate
        assert 'phone' in await ev("document.body.className")
        await shot('t0title')
        await pg.tap('#btnNew'); await pg.wait_for_timeout(600); await ev(f'{g}.csEnd();{g}.closeModal()'); await pg.wait_for_timeout(500)
        cls=await ev("document.body.className"); assert 't-play' in cls,cls
        for sel in ['#tStick','#tUse','#tMenu','#tPhone','#tBag','#tStrip']:
            assert await pg.is_visible(sel),sel
        for sel in ['#hud','#quests','#help','#tClose']:
            assert not await pg.is_visible(sel),sel
        # nothing overlaps: hotbar sits between the stick and Use
        r=await ev("Object.fromEntries(['tStick','tUse','hotbar','tBtns'].map(i=>{const r=document.getElementById(i).getBoundingClientRect();return [i,[r.left,r.top,r.right,r.bottom]]}))")
        assert r['hotbar'][0]>=r['tStick'][2] and r['hotbar'][2]<=r['tUse'][0],r
        assert r['tBtns'][3]<=r['tUse'][1],r
        await shot('t1play')
        # joystick walks the player
        x0=await ev(f"{g}.S.px")
        await ev("""(()=>{const s=document.getElementById('tStick'),r=s.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
          const P=(t,x)=>s.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:x,clientY:cy,bubbles:true,cancelable:true}));
          P('pointerdown',cx);P('pointermove',cx+r.width*0.4);})()""")
        assert await ev(f"{g}.PAD.x")>0.5
        await pg.wait_for_timeout(600)
        await ev("""(()=>{const s=document.getElementById('tStick');s.dispatchEvent(new PointerEvent('pointerup',{pointerId:7,bubbles:true}))})()""")
        assert await ev(f"{g}.PAD.x")==0
        x1=await ev(f"{g}.S.px"); assert x1>x0+10,(x0,x1)
        # HUD strip opens the full HUD and pauses the game
        await pg.tap('#tStrip'); await pg.wait_for_timeout(200)
        assert await pg.is_visible('#hud') and await pg.is_visible('#quests') and await pg.is_visible('#tSheetX')
        m0=await ev(f"{g}.S.min"); await pg.wait_for_timeout(800); assert await ev(f"{g}.S.min")==m0
        await shot('t2hud')
        await pg.tap('#tSheetX'); await pg.wait_for_timeout(200); assert not await pg.is_visible('#hud')
        # Bag opens the backpack; the × closes it
        await pg.tap('#tBag'); await pg.wait_for_timeout(300)
        assert await pg.is_visible('#modal') and await pg.is_visible('#tClose')
        await shot('t3bag')
        # keyboard wording is reworded for touch, and menu buttons drop their 1. 2. key numbers
        assert not (await pg.inner_text('#foot')).startswith('1.')
        assert await ev(f"{g}.tw('Hold it and press E by a pot.')")=='Hold it and tap <b>Use</b> by a pot.'
        assert 'joystick' in await ev(f"{g}.tw('Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys.')")
        # press and hold an item for its card
        await ev("""(()=>{const el=document.querySelector('#body [data-id]');const r=el.getBoundingClientRect();
          const t=new Touch({identifier:1,target:el,clientX:r.left+10,clientY:r.top+10});
          el.dispatchEvent(new TouchEvent('touchstart',{touches:[t],targetTouches:[t],changedTouches:[t],bubbles:true}));})()""")
        await pg.wait_for_timeout(700); assert await pg.is_visible('#tip')
        await shot('t4tip')
        await pg.tap('#tClose'); await pg.wait_for_timeout(200); assert not await pg.is_visible('#modal')
        # Menu opens the pause menu; Phone opens the phone
        await pg.tap('#tMenu'); await pg.wait_for_timeout(200); assert 'Paused' in await pg.inner_text('#mt')
        await pg.tap('#tClose'); await pg.wait_for_timeout(200)
        await pg.tap('#tPhone'); await pg.wait_for_timeout(400); assert await pg.is_visible("#phone")
        await shot('t5phone')
        await pg.tap('#tClose'); await pg.wait_for_timeout(300); assert not await pg.is_visible("#phone")
        # Use interacts (same as E): hold sets the reel flag
        await ev("""document.getElementById('tUse').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))""")
        assert await ev(f"{g}.PAD.hold")
        await ev("""document.getElementById('tUse').dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))""")
        assert not await ev(f"{g}.PAD.hold")
        await ev(f"{g}.closeModal()")
        # roulette: tap places a chip, press and hold takes it back; controls stay on screen
        await ev(f"{g}.S.chips=500;{g}.casinoRL()"); await pg.wait_for_timeout(600)
        bx=await ev("(()=>{const r=document.getElementById('tblc').getBoundingClientRect();return [r.left+r.width*0.5,r.top+r.height*0.45]})()")
        onT=lambda: ev("document.getElementById('tblbar').innerText.match(/On table \\$(\\d+)/)[1]")
        await pg.touchscreen.tap(*bx); await pg.wait_for_timeout(300); assert await onT()=='25'
        await ev(f"""(()=>{{const el=document.getElementById('tblc');const t=new Touch({{identifier:3,target:el,clientX:{bx[0]},clientY:{bx[1]}}});
          el.dispatchEvent(new TouchEvent('touchstart',{{touches:[t],targetTouches:[t],changedTouches:[t],bubbles:true}}));}})()""")
        await pg.wait_for_timeout(700); assert await onT()=='0'
        r=await ev("(()=>{const a=document.getElementById('tblc').getBoundingClientRect(),b=document.getElementById('tblbar').getBoundingClientRect();return [a.right,b.left,b.right,innerWidth]})()")
        assert r[0]<=r[1] and r[2]<=r[3],r
        await shot('t5table')
        await ev(f"{g}.act('back')"); await pg.wait_for_timeout(300)
        await ev(f"{g}.closeModal()")
        # lockpick on touch: the bar and Pick fire on finger-down, and the hint says so
        # zone 2.2 covers the whole bar wherever the gold zone lands (zone 1 missed when the marker sat at the far edge)
        await ev("window.__lk=null;" + f"lockGame({{title:'Lock',text:'A lock.',pins:1,zone:2.2,misses:0}},(ok)=>window.__lk=ok)")
        await pg.wait_for_timeout(200)
        assert 'Tap Pick' in await pg.inner_text('#body')
        await ev("document.getElementById('lk').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true}))")
        await pg.wait_for_timeout(600); assert await ev("window.__lk")==True
        await ev(f"{g}.closeModal()")
        # portrait: turn-your-phone card, game paused
        # (the first tap asked for full screen; leave it so the viewport can turn)
        await ev("document.fullscreenElement&&document.exitFullscreen()"); await pg.wait_for_timeout(300)
        await pg.set_viewport_size({'width':390,'height':664}); await pg.wait_for_timeout(300)
        assert await pg.is_visible('#tRotate')
        m0=await ev(f"{g}.S.min"); await pg.wait_for_timeout(800); assert await ev(f"{g}.S.min")==m0
        await shot('t6portrait')
        await pg.set_viewport_size({'width':750,'height':342}); await pg.wait_for_timeout(300)
        assert not await pg.is_visible('#tRotate')
        print('ok'); print('errs',errs); await b.close()
asyncio.run(main())
