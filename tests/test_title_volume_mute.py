"""Title screen volume: speaker button mutes and unmutes, slider sets the master volume, the
setting is kept across reloads and shows in the Sound menu, and a tap on a phone starts the audio."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
g='window.__g'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # Desktop
        pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        assert await pg.is_visible('#titleVol .volBtn'),'no volume control on the title screen'
        assert await pg.evaluate(f"[{g}.AU.set.vol,{g}.AU.set.mute]")==[0.8,False]
        assert await pg.input_value('#titleVol .volRange')=='80'
        await pg.click('#titleVol .volBtn'); await pg.wait_for_timeout(300)
        assert await pg.evaluate(f"{g}.AU.on"),'clicking the speaker did not start audio'
        assert await pg.evaluate(f"{g}.AU.set.mute")==True,'speaker click did not mute'
        assert await pg.input_value('#titleVol .volRange')=='0'
        assert await pg.get_attribute('#titleVol .volBtn','title')=='Unmute'
        await pg.wait_for_timeout(400)
        assert await pg.evaluate(f"{g}.AU.master.gain.value")<0.01,'master still audible when muted'
        await pg.click('#titleVol .volBtn'); await pg.wait_for_timeout(500)
        assert await pg.evaluate(f"{g}.AU.set.mute")==False,'second click did not unmute'
        assert abs(await pg.evaluate(f"{g}.AU.master.gain.value")-0.8)<0.05
        # slider sets volume; dragging to zero counts as muted, and the speaker brings it back
        await pg.fill('#titleVol .volRange','35'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"[{g}.AU.set.vol,{g}.AU.set.mute]")==[0.35,False]
        await pg.fill('#titleVol .volRange','0'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"{g}.AU.set.mute")==True
        await pg.click('#titleVol .volBtn'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"[{g}.AU.set.vol,{g}.AU.set.mute]")==[0.8,False]
        await pg.fill('#titleVol .volRange','35'); await pg.click('#titleVol .volBtn'); await pg.wait_for_timeout(200)
        # kept across a reload
        await pg.reload(); await pg.wait_for_timeout(800)
        assert await pg.evaluate(f"[{g}.AU.set.vol,{g}.AU.set.mute]")==[0.35,True],'volume not kept'
        assert await pg.get_attribute('#titleVol .volBtn','title')=='Unmute'
        # same control in the in-game Sound menu, in sync
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate(f'{g}.csEnd()'); await pg.wait_for_timeout(300); await pg.evaluate(f'{g}.closeModal()')
        await pg.evaluate(f"{g}.soundMenu()"); await pg.wait_for_timeout(200)
        await pg.click('#body .volBtn'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"{g}.AU.set.mute")==False
        assert await pg.input_value('#body .volRange')=='35'
        assert errs==[],errs
        await pg.close()
        # Phone (landscape, touch): a tap must start the audio
        ctx=await b.new_context(viewport={'width':844,'height':390},is_mobile=True,has_touch=True,device_scale_factor=1)
        pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        box=await pg.locator('#titleVol').bounding_box()
        assert box and box['x']+box['width']<=844 and box['y']>=0,('volume control off screen',box)
        await pg.tap('#title h1'); await pg.wait_for_timeout(400)
        st=await pg.evaluate(f"[{g}.AU.on,{g}.AU.ctx&&{g}.AU.ctx.state]")
        assert st==[True,'running'],('audio did not start on tap',st)
        await pg.tap('#titleVol .volBtn'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"{g}.AU.set.mute")==True,'tap on speaker did not mute'
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
