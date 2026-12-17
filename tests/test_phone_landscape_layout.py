"""Phone held sideways at the smallest size (568x320) and a common one (750x342):
the title screen buttons show without scrolling, menus keep their title bar and
× in view, the full HUD gives goals a usable width, and casino table buttons
don't show keyboard hints turned into words."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def check(p,dev):
    b=await p.chromium.launch()
    ctx=await b.new_context(**p.devices[dev]); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
    ev=pg.evaluate; g='window.__g'
    vh=await ev('innerHeight')
    rect=lambda sel: ev(f"(()=>{{const r=document.querySelector('{sel}').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}})()")
    # title: New game button fully on screen with no scrolling
    r=await rect('#btnNew'); assert r[3]<=vh, (dev,'title button below the fold',r,vh)
    await ev("document.getElementById('btnNew').click()"); await pg.wait_for_timeout(600)
    await ev(f'{g}.csEnd();{g}.closeModal()'); await pg.wait_for_timeout(400)
    # a long menu scrolled down, then another menu: it opens at the top
    await ev(f"{g}.journal()"); await pg.wait_for_timeout(300)
    await ev("document.getElementById('box').scrollTop=999"); await pg.wait_for_timeout(100)
    await ev(f"{g}.closeModal();{g}.pauseMenu()"); await pg.wait_for_timeout(300)
    assert await ev("document.getElementById('box').scrollTop")==0
    # the title bar stays in view and the × sits inside it
    await ev("document.getElementById('box').scrollTop=999"); await pg.wait_for_timeout(100)
    h=await rect('#mt'); x=await rect('#tClose'); bx=await rect('#box')
    assert h[1]>=bx[1]-1 and h[1]<40, (dev,'title bar scrolled away',h,bx)
    assert x[1]>=h[1]-2 and x[3]<=h[3]+2 and x[2]<=bx[2], (dev,'× outside the title bar',x,h,bx)
    assert bx[3]<=vh, (dev,'menu taller than the screen',bx,vh)
    await ev(f'{g}.closeModal()'); await pg.wait_for_timeout(300)
    # full HUD: goals panel is wide enough to read
    await pg.tap('#tStrip'); await pg.wait_for_timeout(300)
    q=await rect('#quests'); assert q[2]-q[0]>=250, (dev,'goals squeezed',q)
    await pg.tap('#tSheetX'); await pg.wait_for_timeout(200)
    # blackjack bar: plain Clear and Deal buttons
    await ev(f'{g}.casino()'); await pg.wait_for_timeout(500)
    t=await pg.inner_text('#tblbar'); assert 'Menu' not in t and 'Wardrobe' not in t, t
    assert errs==[], errs
    await b.close()
async def main():
    async with async_playwright() as p:
        for d in ['iPhone SE landscape','iPhone 13 landscape']: await check(p,d)
    print('ok')
asyncio.run(main())
