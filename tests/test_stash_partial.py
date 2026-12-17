"""Stash partial amounts: pick how many each click moves between backpack and stash (All, Half, 1..20, or a typed number),
and hide or take part of your dirty cash behind the alley brick."""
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
        await ev(f"{S}.inv[5]={{id:'bag_kush',n:99}};{S}.chests.alley=Array(36).fill(null);window.chestMenu('alley','Alley stash')")
        await pg.wait_for_timeout(150)
        cnt=lambda: ev(f"[window.countItem('bag_kush'),window.countItem('bag_kush',{S}.chests.alley,36)]")
        # typed amount: keep 20, stash 79. Digits must go into the box, not press menu buttons.
        await pg.click('#chestAmt'); await pg.keyboard.type('79'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(150)
        assert 'Alley stash' in await pg.inner_text('#mt')
        assert await pg.input_value('#chestAmt')=='79'
        await pg.click('#body .slot[data-s="5"]',force=True); await pg.wait_for_timeout(150)
        assert await cnt()==[20,79], await cnt()
        # preset 5 takes five back out
        await pg.click('[data-amt="5"]',force=True); await pg.wait_for_timeout(100)
        await pg.click('#body .slot[data-c="0"]',force=True); await pg.wait_for_timeout(150)
        assert await cnt()==[25,74], await cnt()
        # half rounds up
        await pg.click('[data-amt="half"]',force=True); await pg.wait_for_timeout(100)
        await pg.click('#body .slot[data-s="5"]',force=True); await pg.wait_for_timeout(150)
        assert await cnt()==[12,87], await cnt()
        await pg.screenshot(path='stash_partial.png')
        # all still moves the whole stack
        await pg.click('[data-amt="0"]',force=True); await pg.wait_for_timeout(100)
        await pg.click('#body .slot[data-s="5"]',force=True); await pg.wait_for_timeout(150)
        assert await cnt()==[0,99], await cnt()
        # an amount bigger than the stack just moves the stack
        await pg.click('[data-amt="20"]',force=True); await pg.wait_for_timeout(100)
        await ev(f"{S}.inv[6]={{id:'bag_kush',n:3}};window.chestMenu('alley','Alley stash')"); await pg.wait_for_timeout(100)
        await pg.click('#body .slot[data-s="6"]',force=True); await pg.wait_for_timeout(150)
        assert await cnt()==[0,102], await cnt()
        # dirty cash: shown on the menu, hide and take part of it
        await ev(f"{S}.dirty=1250;{S}.stashCash=0;window.chestMenu('alley','Alley stash')"); await pg.wait_for_timeout(100)
        body=await pg.inner_text('#body'); assert 'On you $1,250' in body and 'Behind the brick $0' in body, body
        assert await pg.is_disabled('#cashTake')
        await pg.click('[data-camt="500"]',force=True); await pg.wait_for_timeout(100)
        assert await pg.inner_text('#cashHide')=='Hide $500'
        await pg.click('#cashHide'); await pg.wait_for_timeout(100)
        assert await ev(f"[{S}.dirty,{S}.stashCash]")==[750,500]
        await pg.click('#cashAmt'); await pg.keyboard.type('120'); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(100)
        await pg.click('#cashTake'); await pg.wait_for_timeout(100)
        assert await ev(f"[{S}.dirty,{S}.stashCash]")==[870,380]
        await pg.click('[data-camt="0"]',force=True); await pg.wait_for_timeout(100)
        await pg.click('#cashHide'); await pg.wait_for_timeout(100)
        assert await ev(f"[{S}.dirty,{S}.stashCash]")==[0,1250]
        assert await pg.is_disabled('#cashHide')
        await pg.screenshot(path='stash_cash.png')
        # car trunk has no cash card, and the chest styling doesn't leak into other menus
        await ev(f"{S}.chests.car=[];window.chestMenu('car','Trunk')"); await pg.wait_for_timeout(100)
        assert not await ev("!!document.getElementById('cashHide')")
        await ev(f"{g}.closeModal();window.invMenu()"); await pg.wait_for_timeout(100)
        assert not await ev("document.getElementById('modal').classList.contains('chest')")
        assert not errs, errs
        await b.close(); print('stash partial OK')
asyncio.run(main())
