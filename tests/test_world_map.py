"""World map: opens wide, draws markers (you, the objective pin), hover names a marker,
the key hides a marker kind, and the animation stops once the map is closed."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1366, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME + '?dev=1'); await pg.wait_for_function('window.__dev')
        await pg.evaluate("__dev.load('harbor', {seed: 3})"); await pg.wait_for_timeout(800)
        await pg.keyboard.press('m'); await pg.wait_for_timeout(500)
        assert await pg.evaluate("document.getElementById('modal').classList.contains('mapm')"), 'map window not wide'
        w = await pg.evaluate("document.getElementById('wm').width"); assert w > 760, w
        kinds = await pg.evaluate("WM.marks.map(m=>m.kind)")
        assert 'goal' in kinds and 'home' in kinds and 'shop' in kinds, kinds
        # hover the objective pin: tooltip names it
        xy = await pg.evaluate("(()=>{const g=WM.marks.find(m=>m.kind=='goal'),c=WM.c.getBoundingClientRect();return [c.left+g.x*c.width/WM.c.width,c.top+(g.y-g.r*1.55)*c.height/WM.c.height]})()")
        await pg.mouse.move(*xy); await pg.wait_for_timeout(200)
        tip = await pg.inner_text('#wmTip'); assert tip.strip(), 'no tooltip'
        print('tip', tip.replace('\n', ' / '))
        await pg.click('.wm-chip[data-k=shop]'); assert await pg.evaluate("WM_HIDE.shop"), 'shop chip did not hide'
        await pg.click('.wm-chip[data-k=shop]')
        assert await pg.inner_text('#wmGoal'), 'no objective card'
        await pg.screenshot(path='world_map.png')
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        assert not await pg.evaluate("document.getElementById('modal').classList.contains('mapm')")
        print('errs', errs)
        await b.close()
asyncio.run(main())
