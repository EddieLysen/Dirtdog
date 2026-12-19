"""Notifications on a phone held sideways (iPhone SE and iPhone 13): small, under the status
strip on the right, never more than 2, clear of the strip, buttons, stick and hotbar.
Repeats count up (x3) instead of stacking. One pushed off early lights a dot on the Phone
button. Tapping a text opens its thread; a sideways swipe dismisses. In a menu only one
slim line shows, in the title bar left of the × (clear of the title and the buttons). The phone's Alerts app lists them all. Desktop keeps the
centred stack of 3 and has the Alerts app too."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
SHOTS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots')
RECTS="""(sel)=>[...document.querySelectorAll(sel)].filter(e=>e.offsetParent!==null||getComputedStyle(e).position==='fixed').map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}).filter(r=>r[2]>r[0]&&r[3]>r[1])"""
def overlap(a,b): return a[0]<b[2]-1 and b[0]<a[2]-1 and a[1]<b[3]-1 and b[1]<a[3]-1
async def start(pg):
    await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
    await pg.evaluate("document.getElementById('btnNew').click()"); await pg.wait_for_timeout(600)
    await pg.evaluate("window.__g.csEnd();window.__g.closeModal()"); await pg.wait_for_timeout(600)
async def phone(p,dev):
    b=await p.chromium.launch(); ctx=await b.new_context(**p.devices[dev]); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await start(pg); ev=pg.evaluate; tag=dev.replace(' ','_')
    vis=lambda: ev("[...document.querySelectorAll('#toasts .toast')].filter(e=>getComputedStyle(e).display!=='none').length")
    await ev("""toast('Sold 3 bags of Glimmer for $120.','good');toast('Lucky: Fishing level 4! Bigger fish bite more often at the pier.','lvl');
      toast('Too hot to deal here. Cops are watching the corner.','bad');sms('Megan','Hey, come by the shop after dark, I have something for you. Bring cash.')""")
    await pg.wait_for_timeout(300)
    assert await vis()==2, ('at most 2 on a phone', await vis())
    await pg.screenshot(path=os.path.join(SHOTS,f'toasts_phone_{tag}.png'))
    vw,vh=await ev('[innerWidth,innerHeight]')
    ts=await ev(RECTS,'#toasts .toast')
    for t in ts:
        assert t[0]>=0 and t[1]>=0 and t[2]<=vw and t[3]<=vh, (dev,'off screen',t)
        assert t[2]-t[0]<=290, (dev,'too wide',t)
        for sel in ['#tStrip','#tBtns button','#tStick','#hotbar']:
            for r in await ev(RECTS,sel): assert not overlap(t,r), (dev,'covers',sel,t,r)
    assert await ev("document.getElementById('tPhone').classList.contains('dot')"), 'missed notifications should dot the Phone button'
    # repeats count up on one notification
    await ev("toast('Not enough cash.','bad');toast('Not enough cash.','bad');toast('Not enough cash.','bad')"); await pg.wait_for_timeout(200)
    assert await ev("[...document.querySelectorAll('#toasts .toast')].filter(e=>e.dataset.m==='Not enough cash.').length")==1
    assert '×3' in await ev("document.querySelector('#toasts .toast:last-child').innerText")
    # swipe sideways dismisses without opening anything
    r=(await ev(RECTS,'#toasts .toast:last-child'))[0]; y=(r[1]+r[3])/2
    await pg.mouse.move(r[0]+20,y); await pg.mouse.down(); await pg.mouse.move(r[0]+120,y,steps=6); await pg.mouse.up(); await pg.wait_for_timeout(200)
    assert await ev("![...document.querySelectorAll('#toasts .toast')].some(e=>e.dataset.m==='Not enough cash.')"), 'swipe should dismiss'
    assert not await ev("phoneOn")
    # tapping a text opens its thread
    await ev("sms('Logan','Burner phones are in. Come by.')"); await pg.wait_for_timeout(200)
    await pg.tap('#toasts .toast:last-child'); await pg.wait_for_timeout(400)
    assert await ev("phoneOn"), 'tap should open the phone'
    assert 'Burner phones are in' in await pg.inner_text('#phScreen')
    # the Alerts app lists everything and clears the dot
    await ev("messagesApp('alerts')"); await pg.wait_for_timeout(300)
    txt=await pg.inner_text('#phScreen')
    for m in ['Sold 3 bags','Fishing level 4','Too hot to deal','Megan: Hey','Not enough cash.','×3']: assert m in txt, (m,txt)
    assert await ev("notesUnseen")==0
    await ev("messagesApp('texts')"); await pg.wait_for_timeout(200)
    assert not await ev("document.getElementById('tPhone').classList.contains('dot')"), 'dot should clear once texts and alerts are read'
    await ev("messagesApp('alerts')"); await pg.wait_for_timeout(200)
    await pg.screenshot(path=os.path.join(SHOTS,f'toasts_phone_{tag}_alerts.png'))
    # in a menu: one slim line in the title bar, between the title and the ×
    await ev("closeModal();window.__g.journal('story')"); await pg.wait_for_timeout(300)
    await ev("toast('One','good');toast('Two','good');toast('Three, which is a much longer notification that would wrap onto more lines than one','good')"); await pg.wait_for_timeout(300)
    assert await vis()==1, ('one at a time in a menu', await vis())
    # let the toast's pop-in finish (it starts 6px lower), or a slow runner measures it mid-slide
    await pg.wait_for_function("[...document.querySelectorAll('#toasts .toast')].every(e=>e.getAnimations().every(a=>a.playState!=='running'))", timeout=3000)
    t=[x for x in await ev(RECTS,'#toasts .toast') ][-1]
    mt=(await ev(RECTS,'#mt'))[0]; x=(await ev(RECTS,'#tClose'))[0]
    tr=await ev("(()=>{const r=document.createRange();r.selectNodeContents(document.getElementById('mt').firstChild);return r.getBoundingClientRect().right})()")
    assert t[1]>=mt[1] and t[3]<=mt[3] and t[3]-t[1]<40, (dev,'menu notification should be one line in the title bar',t,mt)
    assert t[2]<=x[0] and t[0]>=tr, (dev,'menu notification covers the title or the ×',t,tr,x)
    await pg.screenshot(path=os.path.join(SHOTS,f'toasts_phone_{tag}_menu.png'))
    assert errs==[], errs
    await b.close()
async def desktop(p):
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
    await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
    await pg.evaluate("toast('A','good');toast('B','bad');toast('C','lvl');toast('D')"); await pg.wait_for_timeout(200)
    assert await pg.evaluate("document.querySelectorAll('#toasts .toast').length")==3
    r=await pg.evaluate("(()=>{const r=document.getElementById('toasts').getBoundingClientRect();return [r.left+r.width/2,r.bottom]})()")
    assert abs(r[0]-640)<4 and r[1]>500, ('desktop stack moved',r)
    await pg.evaluate("phoneMenu();messagesApp('alerts')"); await pg.wait_for_timeout(300)
    t=await pg.inner_text('#phScreen')
    assert all(m in t for m in 'ABCD'), t
    assert errs==[], errs
    await b.close()
async def main():
    os.makedirs(SHOTS,exist_ok=True)
    async with async_playwright() as p:
        for d in ['iPhone SE landscape','iPhone 13 landscape']: await phone(p,d)
        await desktop(p)
    print('ok')
asyncio.run(main())
