"""Map expansion: Rail Yards, Boardwalk, Mesa, Bayside Island, ferry, Teal's Tavern and the new shops."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; ev=pg.evaluate
        ids=await ev(f"{g}.DISTRICTS.map(d=>d.id)"); assert all(i in ids for i in ['rail','board','mesa','bay']),ids
        # gates stay shut early on
        await ev(f"{g}.S.story={{ch:0,st:0}}"); await pg.wait_for_timeout(700)
        assert not await ev(f"{g}.S.unlock.rail")
        # unlocks follow the story
        await ev(f"{g}.S.story={{ch:6,st:0}};Object.assign({g}.S.unlock,{{harbor:true,canyon:true,hill:true}})"); await pg.wait_for_timeout(800)
        u=await ev(f"{g}.S.unlock"); assert u['rail'] and u['mesa'] and u['bay'],u
        # walk into each district and see the name
        for d,x,y in [('rail',178,20),('board',172,49),('mesa',214,30),('bay',105,80)]:
            await ev(f"{g}.S.px={x}*16+8;{g}.S.py={y}*16+8")
            # districts are checked every 0.5 s of game time, which runs slower than the clock on a busy runner
            try: await pg.wait_for_function(f"{g}.S.visited.{d}", timeout=5000)
            except Exception: pass
            assert await ev(f"{g}.S.visited.{d}"),d
        # ferry both ways
        await ev(f"{g}.S.dirty=5000;{g}.S.clean=5000;{g}.S.min=12*60;{g}.ferryMenu({g}.FERRY[0])"); await pg.wait_for_timeout(200)
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(300)
        assert await ev(f"Math.floor({g}.S.py/16)")>=66
        await ev(f"{g}.ferryMenu({g}.FERRY[1])"); await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(300)
        assert await ev(f"Math.floor({g}.S.py/16)")<60
        # Teal's Tavern: enter, drink, rumor -> frenzy
        await ev(f"{g}.S.px=175*16+8;{g}.S.py=52*16+8"); await pg.wait_for_timeout(300); await pg.keyboard.press('e'); await pg.wait_for_timeout(500)
        assert await ev(f"{g}.S.scene")=='tavern'
        await ev(f"{g}.tealMenu()"); await pg.click("#foot button:has-text('House ale')"); await pg.wait_for_timeout(200)
        await pg.click("#foot button:has-text('Any rumors')"); await pg.wait_for_timeout(200)
        for _ in range(3):
            if await pg.locator("#foot button:has-text('Got it')").count(): break
            await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(150)
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(200)
        f=await ev(f"{g}.S.frenzy"); assert f and f['d'],f
        await pg.screenshot(path='t52_tavern.png')
        await ev(f"{g}.jukebox()"); await pg.click("#foot button:has-text('Gritty trap')"); assert await ev(f"{g}.AU.juke")=='trap'
        await ev(f"{g}.poolGame()"); await pg.wait_for_timeout(100); await ev(f"{g}.closeModal()")
        # shops
        for fn in ['dinerMenu','chopMenu','resortMenu','yachtMenu','pitMenu','hangarMenu','prizeMenu']:
            await ev(f"{g}.{fn}()"); await pg.wait_for_timeout(80); await ev(f"{g}.closeModal()")
        await ev(f"{g}.resortMenu()"); await pg.click('#foot button >> nth=0'); assert await ev(f"{g}.S.energy")==100
        # map shows the new districts
        await ev(f"{g}.closeModal()"); await pg.keyboard.press('m'); await pg.wait_for_timeout(400); await pg.screenshot(path='t52_map.png')
        # old saves without the new unlock keys
        await ev(f"()=>{{const s=JSON.parse(JSON.stringify({g}.S));s.unlock={{harbor:true,canyon:false,hill:false}};s.scene='town';localStorage.setItem('g2g_save',JSON.stringify(s));}}")
        await pg.reload(); await pg.wait_for_timeout(900); await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        u=await ev(f"{g}.S.unlock"); assert 'rail' in u and 'bay' in u,u
        print('errs',errs); await b.close()
asyncio.run(main())
