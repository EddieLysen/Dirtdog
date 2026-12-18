"""Navigation bar and marker, rewards pill, level-up/achievement celebrations, and the grouped journal sidebar."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME+'?dev=1'); await pg.wait_for_timeout(900)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("__dev.load('flats',{seed:5})"); await pg.wait_for_timeout(400)
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none'"); await pg.wait_for_timeout(600)
        # the bar names the step and a place, the marker points at it
        t=await ev(f"{g}.navTarget()"); assert t and t.get('x') is not None, t
        assert await ev("getComputedStyle(document.getElementById('navBar')).display")=='flex'
        assert t['label'] in await pg.inner_text('#navBar')
        assert ' m' in await pg.inner_text('#navD')
        assert await ev("document.getElementById('navMark').style.display")=='block'
        # far away: the marker sits on the edge, pointing
        await ev(f"{S}.px=2*16;{S}.py=60*16"); await pg.wait_for_timeout(400)
        assert await ev("document.getElementById('navMark').className")=='edge'
        # inside a building, it points at the way out
        await ev(f"{g}.goInside('apt')"); await pg.wait_for_timeout(1300)
        assert 'Head outside' in await pg.inner_text('#navBar')
        # hidden while a menu is open
        await ev(f"{g}.journal('story')"); await pg.wait_for_timeout(200)
        assert await ev("getComputedStyle(document.getElementById('navBar')).display")=='none'
        await ev(f"{g}.closeModal()")
        # rewards pill when there's a crate, and it opens the Crates tab
        await ev(f"{S}.crates={{common:1,rare:0,epic:0,legendary:0}};NAV.rwT=0"); await pg.wait_for_timeout(300)
        assert await ev("getComputedStyle(document.getElementById('navRw')).display")=='flex'
        await pg.click('#navRw'); await pg.wait_for_timeout(200)
        assert 'Where crates come from' in await pg.inner_text('#body')
        # sidebar: groups, badges, the active tab
        assert await pg.locator('#foot .jr-g').count()==4
        assert await pg.locator('#foot button.on', has_text='Crates').count()==1
        assert await pg.locator('#foot .jr-b.hot').count()>=1
        await pg.locator('#foot button',has_text='Skills').click(); await pg.wait_for_timeout(150)
        assert await pg.locator('#foot button.on', has_text='Skills').count()==1
        await ev(f"{g}.closeModal()")
        assert not await ev("document.getElementById('modal').classList.contains('jr')")
        # a level-up celebrates
        await ev(f"{S}.xp.fish=0;{g}.closeModal()")
        await ev(f"gainXP('fish',400)"); await pg.wait_for_timeout(200)
        assert (await ev("document.getElementById('cel').className")).startswith('show')
        assert 'LEVEL' in await pg.inner_text('#cel')
        await pg.screenshot(path='nav_celebrate.png')
        # it says what you got and is saved in Journal -> Unlocks
        assert 'YOU GOT' in await pg.inner_text('#cel')
        log=await ev(f"JSON.stringify({S}.celLog[0])")
        assert '"LEVEL' in log and '"seen":false' in log, log
        await ev("journal('unlk')"); await pg.wait_for_timeout(150)
        assert 'LEVEL' in await pg.inner_text('#modal #body')
        assert await ev(f"{S}.celLog[0].seen")
        assert not await ev("document.getElementById('cel').classList.contains('show')") or await ev("document.getElementById('cel').style.visibility")=='hidden'
        await ev(f"{g}.closeModal()")
        # the Collection badge only counts sets that are complete and unclaimed
        assert await ev("collReady()")==0
        c0=await ev("COLL[0].ids()"); await ev(f"COLL[0].ids().forEach(id=>{S}.seen[id]=1)")
        assert await ev("collReady()")==1, await ev("collReady()")
        # colour roles on the dark theme: dirty cash is gold, red is a true red, lit wanted stars are gold
        await ev(f"AU.set.theme='noir';applyTheme();{S}.heat=40"); await pg.wait_for_timeout(700)
        assert await ev("getComputedStyle(document.querySelector('#hud .money')).color")=='rgb(255, 199, 107)'
        assert (await ev("getComputedStyle(document.body).getPropertyValue('--red')")).strip()=='#f15b64'
        assert await ev("document.querySelectorAll('#hud .cdot').length")==2
        assert await ev("(()=>{const i=document.querySelector('#hud .stars i.on');return i&&getComputedStyle(i).color})()")=='rgb(255, 199, 107)'
        # mastery: one star per skill with a number, not a row of stars
        await ev(f"{S}.xp.grow=3000+1500*10"); await ev("journal('ach')"); await pg.wait_for_timeout(150)
        mt=await pg.inner_text('.msts'); assert 'Grower' in mt and '10' in mt, mt
        assert await ev("document.querySelectorAll('.mst i').length")==await ev("Object.keys(SKILLS).length")
        await ev(f"{g}.closeModal()")
        # timing bars keep the gold zone and white marker on the dark theme
        await ev("AU.set.theme='noir';applyTheme();lockGame({title:'t',text:'t',pins:2,speed:1,zone:.2,misses:0},()=>{})"); await pg.wait_for_timeout(200)
        assert 'rgb(255, 22' in await ev("getComputedStyle(document.getElementById('lkz')).backgroundImage")
        assert await ev("getComputedStyle(document.getElementById('lkm')).backgroundColor")=='rgb(255, 255, 255)'
        await ev(f"{g}.closeModal()")
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
