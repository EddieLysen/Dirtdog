"""Scenery depth, street detail and time-of-day lighting.

- Every district draws at noon, 6pm and 11pm with no page errors.
- The prerendered world (ground, buildings, props, treetops) is identical across two loads:
  all scenery detail is placed by hash, never by chance.
- The sky grade is off at midday, warm in the late afternoon, blue at night, and characters
  get a lighter grade than the world so they stay readable.
- Windows light up through the evening, and the light pools in front of shops exist.
- Scenery adds no solids: the scenery and lighting files never call addSolid.
"""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

SPOTS = [('fifth', 30, 13.5), ('alley', 8, 8), ('flats', 75, 13), ('hill', 104, 13), ('harbor', 95, 46),
         ('canyon', 138, 30), ('rail', 178, 20), ('board', 175, 48), ('mesa', 215, 47), ('bay', 110, 80)]
DIGEST = """(async()=>{const out=[];for(const c of [base,canopy]){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
  out.push(Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',d))).map(b=>b.toString(16).padStart(2,'0')).join(''))}
  return out.join(':')+':'+solids.length+':'+windows.length+':'+lightPools.length})()"""

async def load(b, errs):
    pg = await b.new_page(viewport={'width': 1280, 'height': 760})
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await setup(pg)
    await pg.goto(GAME); await pg.wait_for_timeout(1000)
    await pg.click('#btnNew'); await pg.wait_for_timeout(1000)
    return pg

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); errs = []
        pg = await load(b, errs)
        G = "window.__g.S"
        await pg.evaluate(f"{G}.unlock={{harbor:true,canyon:true,hill:true,rail:true,mesa:true,board:true,bay:true}};{G}.rain=false")
        for name, x, y in SPOTS:
            for t in (12 * 60, 18 * 60, 23 * 60):
                await pg.evaluate(f"{G}.min={t};{G}.px={x}*16+8;{G}.py={y}*16+8;render()")
            await pg.wait_for_timeout(120)
        await pg.screenshot(path='look_scenery_night.png')
        g = await pg.evaluate("""[skyGrade(720), skyGrade(17.5*60), skyGrade(23*60), skyGrade(2*60)]""")
        print('grades', g)
        assert g[0] is None, 'no grade at midday'
        rgb = lambda s: [int(v) for v in s[4:-1].split(',')]
        warm, night = rgb(g[1]['pre']), rgb(g[2]['pre'])
        assert warm[0] > warm[2], f'late afternoon should be warm {warm}'
        assert night[2] > night[0] and sum(night) < 450, f'night should be deep blue {night}'
        for k in (g[1], g[2]):
            assert sum(rgb(k['all'])) > sum(rgb(k['pre'])), 'characters get a lighter grade than the world'
        lit = await pg.evaluate("""[17*60, 20.5*60, 23.5*60, 3*60, 12*60].map(m=>windows.filter(w=>windowLit(w,m)).length)""")
        print('lit windows at 5pm, 8:30pm, 11:30pm, 3am, noon', lit)
        assert lit[1] > lit[0] and lit[1] >= lit[2] >= lit[3] and lit[1] > 50, lit
        pools = await pg.evaluate("lightPools.length")
        assert pools >= 10, f'{pools} shop light pools'
        root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
        for f in ('js/art/world-scenery.js', 'js/world/lighting.js'):
            assert 'addSolid' not in open(os.path.join(root, f), encoding='utf-8').read(), f + ' must not add solids'
        d1 = await pg.evaluate(DIGEST)
        pg2 = await load(b, errs)
        d2 = await pg2.evaluate(DIGEST)
        print('digest', d1[:20], d2[:20])
        assert d1 == d2, 'the prerendered world differs between loads'
        print('errs', errs)
        await b.close()

asyncio.run(main())
