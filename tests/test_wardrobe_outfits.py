import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:errs.append(m.text))
        await pg.goto(GAME); await pg.wait_for_timeout(500)
        await pg.click('#btnNew'); await pg.wait_for_timeout(300)
        await pg.evaluate("window.__g.addItem('top_suit',1);window.__g.addItem('acc_shades',1);window.__g.addItem('hat_bucket',1);window.__g.addItem('shoes_gold',1)")
        await pg.keyboard.press('c'); await pg.wait_for_timeout(200)
        print(await pg.evaluate("[...document.querySelectorAll('#body button')].map(b=>b.textContent+':'+b.dataset.a).join(',')"))
        for nm in ['Black suit','Sunglasses','Bucket hat','Gold kicks']:
            r=await pg.evaluate("(nm)=>{const it=[...document.querySelectorAll('#body .item')].find(x=>x.textContent.includes(nm));if(it){it.querySelector('button').click();return 'clicked'}return 'none'}",nm)
            print(r, await pg.evaluate("JSON.stringify(window.__g.S.wear)"))
            await pg.wait_for_timeout(100)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='dressed.png',clip={'x':520,'y':260,'width':240,'height':220})
        for i,k in enumerate(['s','d','w']):
            await pg.keyboard.down(k); await pg.wait_for_timeout(260); await pg.screenshot(path=f'w{i}.png',clip={'x':560,'y':300,'width':160,'height':160}); await pg.keyboard.up(k)
        print(errs); await b.close()
asyncio.run(main())
