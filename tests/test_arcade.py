"""Arcade: Star Swarm and Maze Muncher play, score, game over, tickets, best scores, prize counter."""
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
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        # Star Swarm
        await ev(f"{S}.dirty=100;{g}.arcadePlay('swarm')"); await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(1800)
        # sweep and fire until something is hit (slow CI machines can need more than one pass)
        await pg.keyboard.down(' ')
        for i in range(30):
            await pg.keyboard.down('a' if i%2 else 'd'); await pg.wait_for_timeout(500); await pg.keyboard.up('a' if i%2 else 'd')
            if i>=9 and await ev(f"{g}.ARC.score")>0: break
        await pg.keyboard.up(' ')
        sc=await ev(f"{g}.ARC.score"); print('swarm score',sc); assert sc>0
        await pg.screenshot(path='t56_swarm.png')
        await ev(f"{g}.ARC.lives=0;{g}.ARC.ship.dead=0.01"); await pg.wait_for_timeout(400)
        assert await ev(f"{g}.ARC.over")
        fin=await ev(f"{g}.ARC.score"); assert fin>=sc
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        assert await ev(f"!{g}.ARC")
        assert await ev(f"{S}.stats.swarmBest")==fin
        # Maze Muncher
        await ev(f"{g}.arcadePlay('maze')"); await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(1900)
        for i,k in enumerate(['ArrowLeft','ArrowUp','ArrowRight','ArrowDown','ArrowLeft','ArrowUp']*3):
            await pg.keyboard.press(k); await pg.wait_for_timeout(700)
            if i>=5 and await ev(f"{g}.ARC.score")>0: break
        sc2=await ev(f"{g}.ARC.score"); print('maze score',sc2); assert sc2>0
        await pg.screenshot(path='t56_maze.png')
        # eat a power pellet and a ghost path does not crash; then quit with Esc
        await ev(f"{g}.ARC.fright=5"); await pg.wait_for_timeout(1200)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
        assert await ev(f"!{g}.ARC") and await ev(f"{S}.stats.mazeBest")>0
        assert await ev(f"{S}.lb.maze.length")>=1
        # tickets and the prize counter
        await ev(f"{S}.tickets=200"); await ev(f"{g}.prizeMenu()"); await pg.click("#foot button:has-text('Mystery crate')"); await pg.wait_for_timeout(200)
        assert await ev(f"{S}.crates.rare")>=1
        print('errs',errs); await b.close()
asyncio.run(main())
