import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{G}.clean=50000;{G}.min=11*60;{G}.day=2;{G}.xp.player=900")
        await ev("window.__g.netMenu()"); await pg.wait_for_timeout(300); await pg.screenshot(path='s_list.png')
        await ev("[...document.querySelectorAll('#body button.mini')][6].click()"); await pg.wait_for_timeout(300)
        await ev("[...document.querySelectorAll('#foot button')].find(b=>b.textContent.includes('Buy 10')||b.textContent.includes('Buy 5')).click()"); await pg.wait_for_timeout(200)
        await pg.screenshot(path='s_detail.png')
        print(await pg.inner_text('#body'))
        for d in range(8):
            await ev(f"{W}.endDay('shelter')"); await pg.wait_for_timeout(200); await ev("document.querySelectorAll('#foot button').forEach(b=>b.click())")
        print('news',await ev(f"JSON.stringify({G}.news.slice(0,6))"))
        print('lv',await ev("JSON.stringify(Object.keys(window.__g.S.xp).map(k=>k+':'+window.__g.S.xp[k]))"))
        print('errs',errs); await b.close()
asyncio.run(main())
