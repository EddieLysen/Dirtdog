import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("window.claude={use:async n=>null}")
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__g.S.day=31;window.__g.S.dirty=4321;localStorage.setItem('g2g_save',JSON.stringify(window.__g.S))")
        await pg.reload(); await pg.wait_for_timeout(800)
        await pg.click('#btnExp'); await pg.wait_for_timeout(400); print('modal',await pg.inner_text('#mt'))
        code=await pg.evaluate("document.getElementById('saveCode').value"); print('code len',len(code))
        await pg.evaluate("window.__g.closeModal();localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(800)
        await pg.click('#btnImp'); await pg.wait_for_timeout(300); await pg.fill('#impCode',code)
        await pg.evaluate("[...document.querySelectorAll('#foot button')].find(b=>/pasted/.test(b.textContent)).click()"); await pg.wait_for_timeout(300)
        print('modal2',await pg.inner_text('#mt'))
        await pg.click('#foot button'); await pg.wait_for_timeout(1200)
        await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        print('restored',await pg.evaluate("JSON.stringify([window.__g.S.day,window.__g.S.dirty])"))
        print('errs',errs); await b.close()
asyncio.run(main())
