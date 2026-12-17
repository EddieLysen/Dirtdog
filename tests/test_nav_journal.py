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
        # rewards pill when there's a crate, and it opens the achievements page
        await ev(f"{S}.crates={{common:1,rare:0,epic:0,legendary:0}};NAV.rwT=0"); await pg.wait_for_timeout(300)
        assert await ev("getComputedStyle(document.getElementById('navRw')).display")=='flex'
        await pg.click('#navRw'); await pg.wait_for_timeout(200)
        assert 'Crates' in await pg.inner_text('#body')
        # sidebar: groups, badges, the active tab
        assert await pg.locator('#foot .jr-g').count()==4
        assert await pg.locator('#foot button.on', has_text='Achievements').count()==1
        assert await pg.locator('#foot .jr-b.hot').count()>=1
        await pg.locator('#foot button',has_text='Skills').click(); await pg.wait_for_timeout(150)
        assert await pg.locator('#foot button.on', has_text='Skills').count()==1
        await ev(f"{g}.closeModal()")
        assert not await ev("document.getElementById('modal').classList.contains('jr')")
        # a level-up celebrates
        await ev(f"{S}.xp.fish=0;{g}.closeModal()")
        await ev(f"gainXP('fish',400)"); await pg.wait_for_timeout(200)
        assert await ev("document.getElementById('cel').className")=='show'
        assert 'LEVEL' in await pg.inner_text('#cel')
        await pg.screenshot(path='nav_celebrate.png')
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
