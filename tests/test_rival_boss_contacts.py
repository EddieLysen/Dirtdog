import asyncio,sys
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)+str(e.stack)[:300]))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(500)
        G="window.__g.S";W="window.__g";ev=lambda j:pg.evaluate(j)
        await ev(f"{W}.closeModal();{G}.story.ch=5;{G}.xp.player=3000;{G}.dirty=20000;{G}.visited.flats=true")
        n=await ev(f"{W}.npcs.filter(n=>n.type==='contact').map(n=>n.id).join()"); print('contacts',n)
        await ev(f"{G}.min=14*60;const s={W}.npcs.find(n=>n.id==='sly');if(s){{{G}.px=s.x;{G}.py=s.y+10}}")
        await pg.wait_for_timeout(300); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300); print('mt',await pg.inner_text('#mt'),(await pg.inner_text('#foot')).replace('\n',' '))
        for i in range(8):
            await ev("const b=[...document.querySelectorAll('#foot button')].find(b=>/Snorlax|Duke|Next|Continue|›|…/.test(b.textContent))||document.querySelector('#foot button');b&&b.click()"); await pg.wait_for_timeout(150)
        await ev(f"{W}.closeModal()")
        print('duke',await ev(f"JSON.stringify({G}.side.duke)"))
        await ev(f"{G}.side.duke.found=[0,1,2]"); await pg.wait_for_timeout(1500)
        print('duke2',await ev(f"JSON.stringify({G}.side.duke)"))
        await ev(f"{W}.journal('story','side')"); await pg.wait_for_timeout(200); await pg.screenshot(path='l_journal.png')
        print('errs',errs); await b.close()
asyncio.run(main())
