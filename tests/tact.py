"""Input actions: act() names drive the game the same way the keyboard does,
and the touch pad (PAD) moves the player. Touch controls will build on this."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; ev=pg.evaluate
        vis=lambda: ev("getComputedStyle(document.getElementById('modal')).display!=='none'")
        # hotbar
        await ev(f"{g}.act('slot',4)"); assert await ev(f"{g}.S.hot")==4
        await ev(f"{g}.act('slotStep',1)"); assert await ev(f"{g}.S.hot")==5
        await ev(f"{g}.act('slotStep',-1);{g}.act('slotStep',-1)"); assert await ev(f"{g}.S.hot")==3
        # keyboard and act agree: backpack opens, back closes
        await ev(f"{g}.act('backpack')"); await pg.wait_for_timeout(150); assert await vis()
        await ev(f"{g}.act('back')"); await pg.wait_for_timeout(150); assert not await vis()
        await pg.keyboard.press('i'); await pg.wait_for_timeout(150); assert await vis()
        await pg.keyboard.press('i'); await pg.wait_for_timeout(150); assert not await vis()
        await pg.keyboard.press('3'); assert await ev(f"{g}.S.hot")==2
        # back with nothing open = pause menu
        await ev(f"{g}.act('back')"); await pg.wait_for_timeout(150); assert await vis(); await ev(f"{g}.closeModal()")
        # movement: keyboard and the touch pad both walk
        x0=await ev(f"{g}.S.px")
        await pg.keyboard.down('d'); await pg.wait_for_timeout(500); await pg.keyboard.up('d'); await pg.wait_for_timeout(300)
        x1=await ev(f"{g}.S.px"); assert x1!=x0,(x0,x1)
        mv=await ev(f"{g}.PAD.x=-1;{g}.moveInput()"); assert mv['x']==-1,mv
        await pg.wait_for_timeout(500); await ev(f"{g}.PAD.x=0"); await pg.wait_for_timeout(300)
        x2=await ev(f"{g}.S.px"); assert x2<x1,(x1,x2)
        # the pad clears when a menu opens
        await ev(f"{g}.PAD.y=1;{g}.act('journal')"); await pg.wait_for_timeout(150)
        assert await ev(f"{g}.PAD.y")==0; assert await vis()
        await ev(f"{g}.act('journal')"); await pg.wait_for_timeout(150); assert not await vis()
        print('ok'); print('errs',errs); await b.close()
asyncio.run(main())
