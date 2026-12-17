import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(accept_downloads=True); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('dialog',lambda d:asyncio.ensure_future(d.accept()))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        await pg.evaluate("window.__g.S.day=9;window.__g.S.dirty=777;localStorage.setItem('g2g_save',JSON.stringify(window.__g.S))")
        await pg.reload(); await pg.wait_for_timeout(800)
        async with pg.expect_download() as dl: await pg.click('#btnExp')
        d=await dl.value; path=await d.path(); print('download',d.suggested_filename)
        await pg.click('#btnNew'); await pg.wait_for_timeout(300); print(await pg.inner_text('#body'))
        await pg.evaluate("localStorage.clear()"); await pg.reload(); await pg.wait_for_timeout(800)
        await pg.set_input_files('#impFile',path); await pg.wait_for_timeout(500); print('modal',await pg.inner_text('#mt')); await pg.click('#foot button'); await pg.wait_for_timeout(1200)
        await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        print('restored',await pg.evaluate("JSON.stringify([window.__g.S.day,window.__g.S.dirty])"))
        print('errs',errs); await b.close()
asyncio.run(main())
