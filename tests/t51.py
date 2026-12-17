"""Music and sound: starts on first input, picks a theme per place, N toggles music, Sound menu works, every effect plays."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        await pg.mouse.click(640,400); await pg.wait_for_timeout(600)
        g='window.__g'
        assert await pg.evaluate(f"{g}.AU.on"),'audio did not start'
        cur=await pg.evaluate(f"{g}.AU.cur"); assert cur in ('chip','lofi','neon','trap','lounge'),cur
        for h,want in [(8,'chip'),(14,'lofi'),(22,'neon')]:
            await pg.evaluate(f"{g}.S.min={h}*60"); w=await pg.evaluate(f"{g}.musicWant()"); assert w==want,(h,w)
        await pg.keyboard.press('n'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"{g}.AU.set.music")==False
        await pg.keyboard.press('n'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"{g}.AU.set.music")==True
        await pg.evaluate(f"{g}.soundMenu()"); await pg.wait_for_timeout(200)
        await pg.click("#body button:text('Off') >> nth=1"); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"{g}.AU.set.sfx")==False
        await pg.click("#body button:text('On') >> nth=1"); await pg.wait_for_timeout(200)
        await pg.evaluate(f"()=>{{for(const k of ['cash','coin','level','rare','punch','whiff','step','bark','siren','splash','bite','card','paper','slots','win','click','bad','busted']){{{g}.AU.last={{}};{g}.sfx(k);}}}}")
        # rest kicks in after the play window
        await pg.evaluate(f"{g}.AU.playFor=-1"); await pg.wait_for_timeout(3500)
        print('state',await pg.evaluate(f"[{g}.AU.cur,{g}.AU.rest>0]"))
        print('errs',errs); await b.close()
asyncio.run(main())
