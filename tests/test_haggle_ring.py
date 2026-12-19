"""Buyer deal card and the haggle ring: buyer types (stable for regulars), the deal card's portrait, price and
patience, the ring's Take button locked until a hit, a clean three-hit sweep pays the full bonus, running out of
patience means 10% off, and Back off returns to the deal card with the haggle still unused."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

LOOK = "{skin:'#e0a982',hair:'#222',style:'short',top:'#4a8a5a',ts:'tee',pants:'#333',shoes:'#fff',id:'hb'}"


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        W = 'window.__g'; S = W + '.S'; ev = lambda j: pg.evaluate(j)
        await ev(f"{W}.closeModal();{W}.addItem('bag_kush',10)")
        # every buyer type is valid, a regular always gets the same one
        assert await ev("(()=>{const a=buyerType({reg:'r7'}).name,c=buyerType({reg:'r7'}).name;return a===c})()")
        ks = await ev("(()=>{const s=new Set();for(let i=0;i<200;i++)s.add(buyerType({want:'kush'}).name);return [...s].sort()})()")
        assert set(ks) <= {'Easygoing', 'Jittery', 'Cheapskate', 'Hard-nosed'} and len(ks) >= 3, ks

        mk = f"window.__b={{type:'buyer',x:{S}.px+10,y:{S}.py,want:'kush',price:40,dist:'down',bt:'easy',look:{LOOK}}};{W}.buyerMenu(window.__b)"
        await ev(mk); await pg.wait_for_timeout(300)
        assert await ev("$('modal').classList.contains('dealm')")
        assert await ev("!!document.querySelector('#dlPor canvas')"), 'portrait drawn'
        t = await pg.inner_text('#body')
        assert 'Easygoing' in t and '$40' in t and 'Patience' in t, t
        assert await ev("document.querySelectorAll('.dl-pat i.on').length") == 2
        await pg.screenshot(path='q_deal.png')

        # open the ring: Take is locked, Back off returns with the haggle unused
        await pg.click("#foot button:has-text('Haggle')"); await pg.wait_for_timeout(300)
        assert await ev("!!$('hgC') && lockModal")
        assert await ev("$('foot').querySelectorAll('button')[1].disabled")
        await pg.screenshot(path='q_ring.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        assert await ev("window.__b.hag==null && !lockModal && $('modal').classList.contains('dealm')")

        # three clean hits: stop the needle on the green each time by pinning the clock between frames
        h0 = await ev(f"{S}.stats.haggles||0")
        await pg.click("#foot button:has-text('Haggle')"); await pg.wait_for_timeout(200)
        # drive hits through the real handler: wait for the needle to sit in the zone, then press
        for _ in range(400):
            if not await ev("!!$('hgC')"): break
            if await ev("window.__hgIn()"): await pg.keyboard.press('e'); await pg.wait_for_timeout(120)
            await pg.wait_for_timeout(5)
        await pg.wait_for_timeout(500)
        hag = await ev("window.__b.hag")
        assert hag is not None, 'haggle finished'
        assert hag > 1.2, hag
        assert await ev(f"({S}.stats.haggles||0)>{h0}")
        await pg.screenshot(path='q_ring_done.png')

        # missing until patience runs out: 10% off
        await ev(f"{W}.closeModal();window.__b.hag=null;window.__b.bt='tough';{W}.buyerMenu(window.__b)"); await pg.wait_for_timeout(200)
        await pg.click("#foot button:has-text('Haggle')"); await pg.wait_for_timeout(200)
        for _ in range(60):
            if not await ev("!!$('hgC')"): break
            if not await ev("window.__hgIn()"): await pg.keyboard.press('e')
            await pg.wait_for_timeout(20)
        await pg.wait_for_timeout(500)
        assert await ev("window.__b.hag") == 0.9
        assert 'blown' in (await pg.inner_text('#body'))
        assert await ev("$('foot').querySelectorAll('button')[0].disabled"), 'one haggle per buyer'
        print('PASS haggle ring'); print('errs', errs); await b.close()

asyncio.run(main())
