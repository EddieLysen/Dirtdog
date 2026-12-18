"""Pause menu Start over: asks first, backs up the current game, and new games seed every stock in the market."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        # a fresh game already holds every ticker the market lists (no stale 6-stock list)
        n=await ev(f"{S}.stocks.length"); assert n==await ev(f"{g}.newState().stocks.length")
        syms=await ev(f"{S}.stocks.map(o=>o.s).join()"); assert 'TBIL' in syms and 'PPX' in syms,syms
        await ev(f"{S}.day=9;{S}.clean=4321;{g}.save()")
        # Start over opens a confirm instead of wiping the run
        await ev(f"{g}.pauseMenu()"); await pg.click("#foot button:has-text('Save & quit')"); await pg.wait_for_timeout(150)
        await pg.click("#body button:has-text('Start over')"); await pg.wait_for_timeout(200)
        assert 'Start over?' in await pg.inner_text('#mt')
        assert await ev(f"{S}.day")==9
        # Cancel goes back to the pause menu with the game untouched
        await pg.click("#foot button:has-text('Cancel')"); await pg.wait_for_timeout(200)
        assert await pg.inner_text('#mt')=='Paused'
        assert await ev(f"{S}.day")==9
        # Confirming backs up the old game, then starts fresh
        await pg.click("#body button:has-text('Start over')"); await pg.wait_for_timeout(200)
        await pg.click("#foot button:has-text('Start a new game')"); await pg.wait_for_timeout(600)
        await ev('window.__g.csEnd()'); await pg.wait_for_timeout(300)
        bk=await ev("localStorage.getItem('g2g_save_backup')"); assert bk,'no backup'
        o=json.loads(bk); assert o['day']==9 and o['clean']==4321,(o['day'],o['clean'])
        assert await ev(f"{S}.day")==1
        print('errs',errs); await b.close()
asyncio.run(main())
