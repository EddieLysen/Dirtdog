"""Shop menus show how many of each item you already carry ("3 in bag"), on footer buttons, item rows and the phone."""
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
        btn=lambda t: f"[...document.querySelectorAll('#foot button')].find(b=>b.textContent.includes('{t}'))"
        # Boone's: each unlocked item shows the backpack count, locked ones don't
        await ev(f"{S}.dirty=500;removeItem('drink',99);addItem('drink',10)")
        await ev("booneMenu()"); await pg.wait_for_timeout(200)
        assert await ev(f"{btn('Energy drink')}.querySelector('.have').textContent")=='10 in bag'
        assert await ev(f"{btn('Groceries')}.querySelector('.have.none').textContent")=='0 in bag'
        assert await ev(f"!{btn('Narcan')}.querySelector('.have')")
        await pg.screenshot(path='shop_counts_boone.png')
        # buying updates the count right away
        await ev(f"{btn('Energy drink')}.click()"); await pg.wait_for_timeout(150)
        assert await ev(f"{btn('Energy drink')}.querySelector('.have').textContent")=='11 in bag'
        await ev(f"{g}.closeModal()")
        # Sterling's bait
        await ev("addItem('bait',10)"); await ev("peteMenu()"); await pg.wait_for_timeout(200)
        assert await ev(f"{btn('Worms')}.querySelector('.have').textContent")=='10 in bag'
        await ev(f"{g}.closeModal()")
        # row shops: furniture and clothes
        await ev("furnMenu()"); await pg.wait_for_timeout(200)
        assert await pg.locator('#body .item .have').count()==await ev("Object.keys(FURN).length")
        await ev(f"{g}.closeModal();threadsMenu()"); await pg.wait_for_timeout(200)
        assert await pg.locator('#body .item .have').count()>3
        await ev(f"{g}.closeModal()")
        # the phone draws menu buttons itself
        html=await ev("phoneOn=true;booneMenu();const h=document.getElementById('phone').innerHTML;closeModal();h")
        assert '11 in bag' in html, html[:300]
        assert not errs, errs
        await b.close()
asyncio.run(main())
