"""Heat thresholds (BAL.heatAt): the heat where lot raids, family worry, patrols on a sale, and the dinner
penalty kick in. Defaults line up with the named heat tiers (50 for Under Suspicion); an override moves the
threshold the game reads; each one has Admin page help."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

KEYS = ['lotRaid', 'family', 'patrol', 'homeHot']


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs, bad = [], []
        def need(c, m):
            if not c: bad.append(m)
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(600)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        ev = pg.evaluate
        await ev("closeModal();if(S.tut)S.tut.on=false")
        paths = await ev("tuneList().map(r=>r.path)")
        for k in KEYS:
            need(f'BAL.heatAt.{k}' in paths, f'{k} not tunable')
            need(await ev(f"tuneInfo('BAL.heatAt.{k}').sec==='heat'"), f'{k} has no Admin page help')
        # loop advice follows homeHot
        need(await ev("JSON.stringify(BAL.heatAt)") == '{"lotRaid":50,"family":50,"patrol":50,"homeHot":50}', 'defaults changed')
        need(await ev("Object.values(BAL.heatAt).every(v=>BAL.heatBands.some(b=>b[0]===v))"), 'a threshold is not on a tier edge')
        await ev("S.heat=45")
        need(await ev("loopAdvice().t") != 'Heat is holding you back', 'advice fired below the default 50')
        await ev("BAL.heatAt.homeHot=40")
        need(await ev("loopAdvice().t") == 'Heat is holding you back', 'advice ignores BAL.heatAt.homeHot')
        await b.close()
        need(not errs, f'page errors: {errs}')
        if bad:
            print('FAIL', bad); sys.exit(1)
        print('ok heat tiers')

asyncio.run(main())
