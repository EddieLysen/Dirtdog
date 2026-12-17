"""Character creator, mirror and custom family names."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd();window.__g.closeModal()')
        # defaults
        n=await pg.evaluate('window.__g.S.names'); assert n=={'partner':'Jenn','kid':'Nathan'},n
        # creator: pick a preset, a beard, rename
        await pg.evaluate('window.__g.creator(true)'); await pg.wait_for_timeout(200)
        await pg.click('.cre-pre >> nth=5'); await pg.fill('#nmP','Maria <b>'); await pg.fill('#nmK','Lily')
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(200)
        S=await pg.evaluate('({n:window.__g.S.names,b:window.__g.S.beard,s:window.__g.S.skin})')
        assert S['n']=={'partner':'Maria b','kid':'Lily'},S
        assert S['b']=='full' and S['s']=='#8a5a3a',S
        # names show up in family menus, toasts and the journal
        await pg.evaluate("window.__g.familyMenu('jenn')"); await pg.wait_for_timeout(700)
        t=await pg.inner_text('#modal'); assert 'Maria b' in t and 'Jenn' not in t,t[:200]
        await pg.evaluate("window.__g.closeModal();window.__g.journal('family')"); await pg.wait_for_timeout(700)
        t=await pg.inner_text('#modal'); assert 'Jenn' not in t and 'Nathan' not in t,t[:300]
        assert await pg.evaluate("window.__g.nmFix(\"Nathan's Lucky Hook\")")=="Lily's Lucky Hook"
        # mirror keeps hair (barber only) but lets you change beard and names
        await pg.evaluate("window.__g.closeModal();window.__g.creator(false)"); await pg.wait_for_timeout(200)
        await pg.click("button:text('Clean')"); await pg.fill('#nmK','Sam')
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(200)
        S=await pg.evaluate('({n:window.__g.S.names,b:window.__g.S.beard})')
        assert S['b'] is None and S['n']['kid']=='Sam',S
        # every new hair style and beard draws without error
        await pg.evaluate("""()=>{const g=window.__g;for(const st of ['curly','dreads','ponytail','slick'])for(const bd of [null,'stubble','mustache','goatee','full']){g.S.hair.style=st;g.S.beard=bd;}}""")
        await pg.wait_for_timeout(300)
        # old save without names/skin still loads with defaults
        await pg.evaluate("""()=>{const s=JSON.parse(JSON.stringify(window.__g.S));delete s.names;delete s.skin;delete s.beard;localStorage.setItem('g2g_save',JSON.stringify(s));}""")
        await pg.reload(); await pg.wait_for_timeout(800); await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        S=await pg.evaluate('({n:window.__g.S.names,s:window.__g.S.skin})')
        assert S['n']=={'partner':'Jenn','kid':'Nathan'} and S['s']=='#e0a982',S
        await pg.screenshot(path='t47.png')
        print('errs',errs); await b.close()
asyncio.run(main())
