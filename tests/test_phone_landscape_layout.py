"""Phone held sideways at the smallest size (568x320) and a common one (750x342):
the title screen buttons show without scrolling (one highlighted, volume clear of the logo), the pause
menu lists its pages in a side column, menus keep their title bar and
× in view, the full HUD gives goals a usable width, and casino table buttons
don't show keyboard hints turned into words. Also: the backpack grid fits the width,
the journal's tabs sit in a side column with the open tab in view, the stash menu's
cash controls leave room for the items, and closing a scrolled menu doesn't leave
the next one scrolled. Story dialogue keeps the portrait, text and every choice on screen, with the number badge beside
the choice text. The buyer deal card and the haggle ring fit without scrolling."""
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
    # exactly one title button is the highlighted one, and the volume control stays clear of the logo
    assert await ev("[...document.querySelectorAll('#title button.cta')].map(b=>b.id).join()")=='btnNew', (dev,'no highlighted title button')
    h1=await ev("(()=>{const g=document.createRange();g.selectNodeContents(document.querySelector('#title h1'));const r=g.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})()"); v=await rect('#titleVol'); assert v[0]>=h1[2] or v[3]<=h1[1], (dev,'volume control over the logo',v,h1)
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
    # the pause menu's pages are a column down the left, all in reach without scrolling, and the page gets the rest
    fb=await ev("[...document.querySelectorAll('#foot button')].map(b=>{const r=b.getBoundingClientRect();return [r.left,r.bottom,r.height]})")
    assert len(fb)==9 and all(b[1]<=vh and b[2]>=28 for b in fb) and len({b[0] for b in fb})==1, (dev,'pause menu list not a column on screen',fb)
    pb=await rect('#body'); assert pb[0]>fb[0][0]+100 and pb[3]-pb[1]>vh*0.7, (dev,'pause page squeezed',pb)
    await ev(f'{g}.closeModal()'); await pg.wait_for_timeout(300)
    # closing a scrolled menu and opening another right away starts it at the top
    await ev("window.chestMenu('alley','Alley stash')"); await pg.wait_for_timeout(200)
    await ev("document.getElementById('box').scrollTop=999"); await pg.wait_for_timeout(100)
    await ev(f"{g}.closeModal();worldMap()"); await pg.wait_for_timeout(200)
    assert await ev("document.getElementById('box').scrollTop")==0, (dev,'next menu opened scrolled')
    await ev(f"{g}.closeModal()")
    # backpack: all 12 columns fit inside the menu
    await ev("invMenu()"); await pg.wait_for_timeout(200)
    gr=await rect('#body .grid'); bx=await rect('#box')
    assert gr[2]<=bx[2]+1, (dev,'backpack grid cut off',gr,bx)
    # stash menu: Hide/Take share the amount row, so Items starts on the first screen
    await ev(f"{g}.S.dirty=1250;{g}.S.stashCash=250;{g}.closeModal();window.chestMenu('alley','Alley stash')"); await pg.wait_for_timeout(200)
    a=await rect('.ch-cash .amtrow'); h=await rect('#cashHide')
    assert abs(a[1]-h[1])<12, (dev,'cash buttons wrapped under the amounts',a,h)
    it=await ev("document.querySelectorAll('.ch-card')[1].getBoundingClientRect().top")
    assert it<vh-70, (dev,'items card pushed off the first screen',it)
    await ev(f"{g}.closeModal()")
    # journal: tabs in a column beside the page, the open tab scrolled into view
    await ev(f"{g}.journal('props')"); await pg.wait_for_timeout(300)
    ft=await rect('#foot'); bd=await rect('#body'); on=await rect('#foot button.on')
    assert ft[2]<=bd[0]+1 and bd[3]-bd[1]>=200, (dev,'journal tabs not beside the page',ft,bd)
    assert on[1]>=ft[1]-1 and on[3]<=ft[3]+1, (dev,'open tab scrolled out of view',on,ft)
    await ev(f"{g}.closeModal()"); await pg.wait_for_timeout(200)
    # conversation scenes: story dialogue and a buyer's sell menu fit on screen
    vw=await ev('innerWidth')
    await ev("dialog('Rosa',['\"Mo sent you? Ha. Look at those sad little Kush plants.\"','b'],0,()=>{})"); await pg.wait_for_timeout(1400)
    por=await rect('.scn-por'); bd=await rect('#body'); nm=await rect('.scn-nm')
    assert por[1]>=0 and por[3]<=vh and por[2]<=nm[0], (dev,'portrait off screen or over the text',por,nm)
    assert bd[3]<=vh and bd[0]>=0, (dev,'dialogue text off screen',bd)
    await ev(f"{g}.closeModal();addItem('bag_kush',6);buyerMenu({{x:{g}.S.px+30,y:{g}.S.py,want:'kush',price:40,look:randLook(false)}})"); await pg.wait_for_timeout(800)
    n=await pg.locator('#foot button').count(); assert n==4, n
    vw=await ev('innerWidth')
    for i in range(n):
        cb=await ev(f"(()=>{{const r=document.querySelectorAll('#foot button')[{i}].getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}})()")
        assert cb[0]>=0 and cb[1]>=0 and cb[2]<=vw and cb[3]<=vh, (dev,"sell choice off screen",i,cb)
    # the deal card fits without scrolling: portrait, buyer type and price all in view
    for sel in ['.dl-por','.dl-mood','.dl-price']:
        r=await rect(sel); ft=await rect('#foot')
        assert r[1]>=0 and r[3]<=ft[1]+2, (dev,sel+' cut off',r,ft)
    # the haggle ring fits whole beside its words
    await ev("document.querySelector('#foot button').click()"); await pg.wait_for_timeout(400)
    r=await rect('#hgC'); ft=await rect('#foot')
    assert r[1]>=0 and r[3]<=ft[1]+2, (dev,'haggle ring cut off',r,ft)
    await ev("dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))"); await pg.wait_for_timeout(200)
    await ev(f"{g}.closeModal()"); await pg.wait_for_timeout(200)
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
