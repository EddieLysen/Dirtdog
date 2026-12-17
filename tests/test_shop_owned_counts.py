"""Shops: item cards (icon, name, price, "N in bag"), groups, locked and owned cards, number keys buy, the phone
and phone-landscape layouts; footer buttons can still show a count."""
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
        card=lambda t: f"[...document.querySelectorAll('#body .sc')].find(b=>b.textContent.includes('{t}'))"
        # Boone's: cards with icons and the backpack count; locked cards show why and can't be bought
        await ev(f"{S}.dirty=500;removeItem('drink',99);addItem('drink',10)")
        await ev("booneMenu()"); await pg.wait_for_timeout(200)
        assert await ev("document.getElementById('modal').classList.contains('shopm')")
        assert await pg.locator('#body .sc img.ic').count()==await pg.locator('#body .sc').count()
        assert await ev(f"{card('Energy drink')}.querySelector('.have').textContent")=='10 in bag'
        assert await ev(f"{card('Groceries')}.querySelector('.have.none').textContent")=='0 in bag'
        assert await ev(f"{card('Narcan')}.disabled && !!{card('Narcan')}.querySelector('.sc-lock')")
        assert await ev(f"!{card('Narcan')}.querySelector('.have')")
        assert [h.upper() for h in await pg.locator('#body .shop-h').all_inner_texts()]==['GROW','EVERYDAY','BEHIND THE COUNTER']
        await pg.screenshot(path='shop_boone.png')
        # buying updates the count right away
        await ev(f"{card('Energy drink')}.click()"); await pg.wait_for_timeout(150)
        assert await ev(f"{card('Energy drink')}.querySelector('.have').textContent")=='11 in bag'
        # number keys buy the numbered card (1 = Alley Kush seeds)
        n0=await ev("countItem('seed_kush')"); await pg.keyboard.press('1'); await pg.wait_for_timeout(150)
        assert await ev("countItem('seed_kush')")==n0+1
        # can't afford: the price turns red and the card is disabled
        await ev(f"{S}.dirty=0;{S}.clean=0;booneMenu()"); await pg.wait_for_timeout(100)
        assert await ev(f"{card('Fertilizer')}.disabled && !!{card('Fertilizer')}.querySelector('.sc-p.broke')")
        await ev(f"{g}.closeModal()")
        # closing a shop drops the wide layout
        assert not await ev("document.getElementById('modal').classList.contains('shopm')")
        # Sterling's bait, Logan's owned tools, the other shops all use cards
        await ev(f"{S}.dirty=5000;addItem('bait',10);peteMenu()"); await pg.wait_for_timeout(200)
        assert await ev(f"{card('Worms')}.querySelector('.have').textContent")=='10 in bag'
        await ev(f"{g}.closeModal();addItem('crowbar',1);pawnMenu()"); await pg.wait_for_timeout(200)
        assert await ev(f"{card('Crowbar')}.disabled && !!{card('Crowbar')}.querySelector('.sc-own')")
        for m in ['furnMenu()','threadsMenu()','slyMenu()','inesMenu()','boutiqueMenu()']:
            await ev(f"{g}.closeModal();{m}"); await pg.wait_for_timeout(150)
            assert await pg.locator('#body .sc').count()>0, m
        await ev(f"{g}.closeModal()")
        # footer buttons can still carry a count
        await ev("openModal('T','',[{l:'Energy drink',have:'drink',f(){}},closeBtn])")
        assert await ev("document.querySelector('#foot button .have').textContent")=='11 in bag'
        await ev(f"{g}.closeModal()")
        # the in-game phone draws menus itself
        html=await ev("phoneOn=true;booneMenu();const h=document.getElementById('phone').innerHTML;closeModal();h")
        assert '11 in bag' in html and 'class="sc' in html, html[:300]
        assert not errs, errs
        await b.close()
        # phone landscape: cards fit side by side, no descriptions, nothing wider than the screen
        b=await p.chromium.launch(); c=await b.new_context(**p.devices['iPhone SE landscape']); pg=await c.new_page()
        await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        await pg.evaluate("booneMenu()"); await pg.wait_for_timeout(200)
        r=await pg.evaluate("[...document.querySelectorAll('#body .sc')].slice(0,3).map(e=>e.getBoundingClientRect()).map(r=>[r.left,r.top,r.right])")
        assert r[0][1]==r[1][1] and r[1][1]==r[2][1], r     # three across
        assert max(x[2] for x in r)<=568, r
        assert await pg.evaluate("getComputedStyle(document.querySelector('#body .sc small')).display")=='none'
        assert not await pg.locator('#body .sc-k').count()   # no key numbers on touch
        await pg.screenshot(path='shop_boone_phone.png')
        await b.close()
asyncio.run(main())
