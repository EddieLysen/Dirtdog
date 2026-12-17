"""Running: Shift makes you faster, costs energy, stops below 15 energy; movement eases in and out."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g.S'
        async def dist(run,ms=700):
            await pg.evaluate(f"{g}.px=30*16;{g}.py=22*16;{g}.energy=100"); await pg.wait_for_timeout(150)
            x0=await pg.evaluate(f"{g}.px")
            if run: await pg.keyboard.down('Shift')
            await pg.keyboard.down('d'); await pg.wait_for_timeout(ms); await pg.keyboard.up('d')
            if run: await pg.keyboard.up('Shift')
            await pg.wait_for_timeout(300)
            return (await pg.evaluate(f"{g}.px"))-x0,await pg.evaluate(f"{g}.energy")
        w,ew=await dist(False); r,er=await dist(True)
        print('walk',w,ew,'run',r,er)
        assert r>w*1.3,(w,r)
        assert er<100,er
        await pg.evaluate(f"{g}.px=30*16;{g}.py=22*16;{g}.energy=10"); await pg.wait_for_timeout(100)
        await pg.keyboard.down('Shift'); await pg.keyboard.down('d'); await pg.wait_for_timeout(500); await pg.keyboard.up('d'); await pg.keyboard.up('Shift')
        e=await pg.evaluate(f"{g}.energy"); assert e==10,e
        await pg.screenshot(path='t49.png')
        print('errs',errs); await b.close()
asyncio.run(main())
