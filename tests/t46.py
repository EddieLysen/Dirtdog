import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd();window.__g.closeModal()')
        await pg.evaluate("const S=window.__g.S;S.case={day:S.day+3,sev:8,lawyer:false};delete S.courtDebt;localStorage.setItem('g2g_save',JSON.stringify(S))")
        await pg.reload(); await pg.wait_for_timeout(800); await pg.click('#btnLoad'); await pg.wait_for_timeout(800)
        await pg.evaluate("window.__g.lawyerMenu()"); await pg.wait_for_timeout(200)
        print((await pg.inner_text('#body'))[:260].replace('\n',' | ')); print('errs',errs); await b.close()
asyncio.run(main())
