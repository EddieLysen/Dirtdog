import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page()
        pg.on('pageerror',lambda e:print('ERR',e.stack[:600]))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800); await b.close()
asyncio.run(main())
