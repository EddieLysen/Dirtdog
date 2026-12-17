import os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        G="window.__g.S"
        # plant using hotbar
        await pg.keyboard.press('2')
        await pg.evaluate(f"{G}.px=8*16+8;{G}.py=7*16+2")
        await pg.wait_for_timeout(150); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(100)
        await pg.keyboard.press('1'); await pg.wait_for_timeout(150); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(100)
        await pg.screenshot(path='h_hotbar.png')
        # inventory
        await pg.keyboard.press('i'); await pg.wait_for_timeout(200); await pg.screenshot(path='h_inv.png'); await pg.keyboard.press('Escape')
        # fishing
        await pg.evaluate("window.__g.addItem('rod',1);window.__g.addItem('bait',5)")
        await pg.keyboard.press('3'); await pg.evaluate(f"{G}.px=29*16+8;{G}.py=47*16+12;{G}.dir='down'")
        await pg.wait_for_timeout(200); print('prompt',await pg.inner_text('#prompt'))
        await pg.screenshot(path='h_pier.png')
        await pg.evaluate(f"{G}.px=10*16+8;{G}.py=41*16+8"); await pg.wait_for_timeout(200); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(100)
        # wait for bite
        for i in range(80):
            ph=await pg.evaluate("window.__g.fishing&&window.__g.fishing.phase")
            if ph=='bite': break
            await pg.wait_for_timeout(100)
        print('phase',ph); await pg.keyboard.press('e'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='h_fish.png')
        # auto-play: hold when bar below fish
        for i in range(150):
            st=await pg.evaluate("(()=>{const f=window.__g.fishing;return f?[f.phase,f.fy,f.by,f.barH,f.prog]:null})()")
            if not st or st[0]!='game': break
            if st[1]>st[2]+st[3]/2: await pg.keyboard.down('Space')
            else: await pg.keyboard.up('Space')
            await pg.wait_for_timeout(30)
        await pg.keyboard.up('Space')
        print('fished',await pg.evaluate(f"{G}.stats.fished"), await pg.inner_text('#toasts'))
        # property
        await pg.evaluate(f"{G}.clean=50000;{G}.px=12*16+8;{G}.py=4*16+6"); await pg.wait_for_timeout(200); print('prompt',await pg.inner_text('#prompt'))
        await pg.keyboard.press('e'); await pg.wait_for_timeout(100); await pg.keyboard.press('1'); await pg.wait_for_timeout(400)
        print('scene',await pg.evaluate(f"{G}.scene"))
        await pg.screenshot(path='h_apt.png')
        await pg.keyboard.down('s'); await pg.wait_for_timeout(1500); await pg.keyboard.up('s')
        print('scene after walking down',await pg.evaluate(f"{G}.scene"))
        await pg.evaluate("window.__g.S.props.wh=true;window.__g.S.props.laundry=true;window.__g.goInside('wh')"); await pg.wait_for_timeout(300); await pg.screenshot(path='h_wh.png')
        await pg.evaluate("window.__g.goInside('laundry')"); await pg.wait_for_timeout(300); await pg.screenshot(path='h_laundry.png')
        await pg.evaluate("window.__g.S.room=true;window.__g.goInside('motel')"); await pg.wait_for_timeout(300); await pg.screenshot(path='h_motel.png')
        await pg.evaluate("window.__g.endDay('motel')"); await pg.wait_for_timeout(300)
        print('after sleep scene',await pg.evaluate(f"{G}.scene+' '+{G}.day"))
        print('errors',errs); await b.close()
asyncio.run(main())
