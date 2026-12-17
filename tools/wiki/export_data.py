import asyncio,sys,json
import os
HERE=os.path.dirname(os.path.abspath(__file__))
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto('file://'+os.path.join(HERE,'..','..','index.html')); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate("window.__g.csEnd();window.__g.closeModal()")
        d=await pg.evaluate("window.__g.wikiData()")
        json.dump(d,open(os.path.join(HERE,'data.json'),'w'))
        print('errs',errs,len(json.dumps(d)))
        await b.close()
asyncio.run(main())
