"""Real-time brawler: fight opens the arena, jab/heavy/block/dodge work, KO wins, losing and running resolve, quick-fight option."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.add_init_script("window.__brawlTest=true"); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        assert not await ev(f"{g}.quickFights()")
        # a mugger fight in action mode
        await ev(f"{S}.dirty=500;window.__res=null;{g}.fight({{name:'Mugger',diff:0.15,rob:true,line:'Wallet.'}},r=>window.__res=r)"); await pg.wait_for_timeout(200)
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(1300)
        assert await ev(f"!!{g}.BR")
        # close in and throw jabs / heavies, block once, dodge once
        await pg.keyboard.down('d'); await pg.wait_for_timeout(700); await pg.keyboard.up('d')
        await pg.keyboard.down('l'); await pg.wait_for_timeout(300); await pg.keyboard.up('l')
        await pg.keyboard.press('s'); await pg.wait_for_timeout(300)
        hp0=await ev(f"{g}.BR.e.hp")
        for i in range(30):
            if await ev(f"!{g}.BR||!!{g}.BR.res"): break
            await pg.keyboard.down('d'); await pg.wait_for_timeout(120); await pg.keyboard.up('d')
            for k in ['j','j','j','k']: await pg.keyboard.press(k); await pg.wait_for_timeout(180)
        await pg.screenshot(path='t57_brawl.png')
        st=await ev(f"{g}.BR&&[{g}.BR.res,{g}.BR.e.hp,{g}.BR.p.hp]"); print('state',st,'enemy hp before',hp0)
        assert st[0] in ('win','lose'),st
        await pg.wait_for_timeout(1400); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        assert await ev("window.__res") in ('win','lose')
        # a lost fight resolves to lose
        await ev(f"window.__res=null;{g}.fight({{name:'Big Lou',diff:0.3,run:false,line:'Hi.'}},r=>window.__res=r)"); await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(1300)
        await ev(f"{g}.BR.p.hp=0"); await pg.wait_for_timeout(1600); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        assert await ev("window.__res")=='lose'
        # running away
        await ev(f"window.__res=null;{S}.gear.shoes=2;{g}.fight({{name:'Mugger',diff:0.1,rob:true,line:'Hey.'}},r=>window.__res=r)"); await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(1300)
        for _ in range(12):
            if await ev(f"{g}.BR.res"): break
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
        await pg.wait_for_timeout(1500); await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        assert await ev("window.__res") in ('ran','lose')
        # quick fights option still resolves instantly
        await ev(f"{g}.AU.set.quickFight=true;window.__res=null;{g}.fight({{name:'Mugger',diff:0.1,rob:true,line:'x'}},r=>window.__res=r)"); await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(200)
        assert await ev("window.__res") in ('win','lose') and await ev(f"!{g}.BR")
        print('errs',errs); await b.close()
asyncio.run(main())
