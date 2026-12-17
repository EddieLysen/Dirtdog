"""Stash packing: falling blocks, lines hide bags for the day, a bad cop stop only finds what didn't fit."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        # reachable from a stash
        await ev(f"{g}.goInside('apt');window.chestMenu('alley','Alley stash')"); await pg.wait_for_timeout(150)
        await pg.click("#foot button:has-text('Pack for a run')",force=True); await pg.wait_for_timeout(150)
        assert 'Pack for a run' in await pg.inner_text('#mt')
        await pg.click("#foot button:has-text('Start packing')",force=True); await pg.wait_for_timeout(300)
        assert await ev(f"!!{g}.PK")
        # play: real keys move, rotate and slam pieces
        for k in ['ArrowLeft','ArrowUp','ArrowRight','ArrowRight',' ','a','w',' ','d','d','d',' ']:
            await pg.keyboard.press(k); await pg.wait_for_timeout(60)
        filled=await ev(f"{g}.PK.board.flat().filter(Boolean).length"); assert filled>=8,filled
        # fill the bottom two rows except one column, then drop an I piece vertically into it
        await ev(f"(()=>{{const P={g}.PK;for(let y=16;y<18;y++)for(let x=0;x<10;x++)P.board[y][x]=x===9?0:3;P.board[15]=Array(10).fill(0);P.board[14]=Array(10).fill(0);for(let y=0;y<14;y++)P.board[y]=Array(10).fill(0);P.cur={{s:0,c:[[0,0],[0,1],[0,2],[0,3]],x:9,y:0}};}})()")
        await pg.keyboard.press(' '); await pg.wait_for_timeout(100)
        assert await ev(f"{g}.PK.lines")==2
        await pg.screenshot(path='stash_pack.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='stash_pack_end.png')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(200)
        assert await ev(f"!{g}.PK") and 'Packed' in await pg.inner_text('#mt')
        assert await ev(f"{g}.packCap()")==8
        # a bad stop with less than the cap carried: nothing found
        await ev(f"{g}.closeModal();{S}.heat=10;{g}.addItem('bag_kush',6)")
        assert await ev(f"{g}.packHolds()")
        # over the cap: sometimes found
        await ev(f"{g}.addItem('bag_kush',40)")
        r=await ev(f"(()=>{{let n=0;for(let i=0;i<200;i++)n+={g}.packHolds()?1:0;return n}})()"); assert 0<r<200,r
        # next day it's gone
        await ev(f"{S}.day++"); assert await ev(f"{g}.packCap()")==0
        # a weaker pack later doesn't replace a better one
        await ev(f"{S}.pack={{day:{S}.day,cap:20,lines:5}};{g}.packStart()"); await pg.wait_for_timeout(100)
        await ev(f"{g}.pkEnd('quit');{g}.pkClose()"); assert await ev(f"{g}.packCap()")==20
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
