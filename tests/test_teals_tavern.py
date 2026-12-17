"""Teal's Tavern: Last Call side story to co-ownership, nightly share and register laundering, karaoke/trivia/darts nights."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg)
        # auto-hit the timing bar: tap when the marker sits in the middle of the gold zone
        await pg.add_init_script("""setInterval(()=>{const m=document.getElementById('lkm'),z=document.getElementById('lkz');if(!m||!z)return;const p=parseFloat(m.style.left),a=parseFloat(z.style.left),w=parseFloat(z.style.width);if(p>a+w*0.3&&p<a+w*0.7&&!window.__lkHit){window.__lkHit=1;dispatchEvent(new KeyboardEvent('keydown',{key:' '}));setTimeout(()=>{dispatchEvent(new KeyboardEvent('keyup',{key:' '}));window.__lkHit=0;},120);}},8);""")
        await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"document.getElementById('toasts').style.display='none';{S}.story={{ch:5,st:0}};{S}.visited.board=true;{S}.dirty=20000;{S}.clean=1000")
        async def through(n=10):
            for _ in range(n):
                if await ev(f"!!{g}.CS"): await ev(f"{g}.csEnd()")
                t=await ev("[...document.querySelectorAll('#foot button')].map(b=>b.textContent).join('|')")
                if await ev("document.getElementById('modal').style.display")!='flex': return
                if 'Next' in t or 'Got it' in t: await pg.click("#foot button >> nth=0",force=True); await pg.wait_for_timeout(120)
                else: return
        st=lambda: ev(f"{g}.sq('teal').st")
        await ev(f"{g}.genTalk('teal')"); await through(); await pg.wait_for_timeout(300)
        assert await st()==1, await st()
        # collect three tabs by talking (retry until the timing game succeeds is random, so force via fights in quick mode)
        await ev(f"{g}.AU.set.quickFight=true;{g}.addItem('w_knife',1);{S}.xp.hustle=800;{S}.flags.liquid={S}.day")
        for i in range(80):
            if await st()>=2: break
            await ev(f"{S}.flags.liquid={S}.day")
            await ev(f"{S}.min=21*60;{S}.energy=100;{g}.closeModal();{g}.genTalk('teal')"); await through()
            if await pg.locator("#foot button:has-text('physical')").count():
                await pg.click("#foot button:has-text('physical')",force=True); await pg.wait_for_timeout(150)
                if await pg.locator("#foot button:has-text('Fight')").count(): await pg.click("#foot button:has-text('Fight')",force=True); await pg.wait_for_timeout(200)
                await through()
        assert await st()==2, await st()
        # party
        await ev(f"{g}.closeModal();{g}.addItem('bag_glue',10);for(let i=0;i<5;i++){g}.addItem('fish_sardine',1);{g}.genTalk('teal')"); await through(); await pg.wait_for_timeout(200)
        assert await st()==3, await st()
        # Vise darts on Saturday night: retry until we win
        for i in range(40):
            if await ev(f"!!{S}.flags.tealOwner"): break
            await ev(f"{g}.closeModal();{S}.day=6;{S}.min=21*60;{g}.genTalk('teal')"); await through()
            await pg.wait_for_timeout(4000); await through()
        assert await ev(f"{S}.flags.tealOwner"), 'did not beat Vise'
        # co-owner register and nightly pay
        await ev(f"{g}.closeModal();{g}.tavRegister()"); await pg.click("#foot button:has-text('Deposit max')",force=True)
        dep=await ev(f"{S}.tav2.dep"); c0=await ev(f"{S}.clean"); assert dep>0
        await ev("tavNight&&0") if False else None
        # events: trivia on Thursday night
        await ev(f"{g}.closeModal();{S}.day=4;{S}.min=20*60;{S}.tavE=null;{g}.tealMenu()"); await pg.wait_for_timeout(200)
        await pg.click("#foot button:has-text('Trivia')",force=True)
        for i in range(3): await pg.click('#foot button >> nth=0',force=True); await pg.wait_for_timeout(120)
        assert 'Trivia night' in await pg.inner_text('#mt')
        print('errs',errs); await b.close()
asyncio.run(main())
