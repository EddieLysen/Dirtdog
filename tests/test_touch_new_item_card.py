"""The New item card on a phone held sideways (iPhone SE and iPhone 13): fully on screen, with its title and close button
showing, clear of the status strip, the Menu/Phone/Bag buttons, the stick and the hotbar. The close button dismisses it."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
RECT="(sel)=>{const e=document.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}"
def overlap(a,b): return a[0]<b[2]-1 and b[0]<a[2]-1 and a[1]<b[3]-1 and b[1]<a[3]-1
async def main():
    async with async_playwright() as p:
        for dev in ['iPhone SE landscape','iPhone 13 landscape']:
            b=await p.chromium.launch(); ctx=await b.new_context(**p.devices[dev]); pg=await ctx.new_page()
            errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
            await setup(pg); await pg.goto(GAME+'?touch=1&dev=1'); await pg.wait_for_timeout(900)
            await pg.evaluate("document.getElementById('btnNew').click()"); await pg.wait_for_timeout(600)
            await pg.evaluate("window.__g.csEnd();window.__g.closeModal()"); await pg.wait_for_timeout(400)
            ev=pg.evaluate
            await ev("window.__devBridge('(()=>{if(S.tut)S.tut.on=false;newQ.push(\"bag_kush\");newShowing=false;nextNewCard()})()')")
            await pg.wait_for_timeout(300)
            shown=await ev("getComputedStyle(document.getElementById('newcard')).display")
            assert shown=='block', (dev,'card not showing',shown)
            vw,vh=await ev('[innerWidth,innerHeight]')
            card=await ev(RECT,'#newcard'); x=await ev(RECT,'#ncx'); lbl=await ev(RECT,'#newcard .lbl')
            assert card[0]>=0 and card[1]>=0 and card[2]<=vw and card[3]<=vh, (dev,'card off screen',card,vw,vh)
            assert x[1]>=card[1]-1 and x[3]<=card[3]+1 and lbl[1]>=card[1]-1, (dev,'title or close button outside the card',x,lbl,card)
            for sel in ['#tMenu','#tPhone','#tBag','#tc','#tStrip','#hotbar','#toasts .toast']:
                for i in range(0,1):
                    r=await ev(RECT,sel)
                    if r and r[2]>r[0] and r[3]>r[1]: assert not overlap(card,r), (dev,'card overlaps',sel,card,r)
            await pg.screenshot(path=f"touch_new_card_{dev.replace(' ','_')}.png")
            await ev("document.getElementById('ncx').click()"); await pg.wait_for_timeout(200)
            assert await ev("getComputedStyle(document.getElementById('newcard')).display")=='none', (dev,'close button did not dismiss')
            assert not errs, errs
            await b.close()
        print('new item card ok')
asyncio.run(main())
