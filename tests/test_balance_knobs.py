"""Balance knobs in BAL (js/data/balance.js) that later tuning PRs change: the mansion price, rank thresholds,
bust take, fines, rep caps and runner rep. Each is listed for the Admin page, and changing it changes the game
value that reads it (PROPS.mansion.cost, RANKS, earnRep caps)."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

KNOBS = ['BAL.mansionCost', 'BAL.rankRep', 'BAL.repCaps.home', 'BAL.repCaps.crew', 'BAL.runnerRep',
         'BAL.bustTake', 'BAL.bustHardExtra', 'BAL.finePerSev', 'BAL.lawyerPerSev', 'BAL.priorsCap']


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs, bad = [], []
        def need(c, m):
            if not c: bad.append(m)
        pg = await b.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(400)
        ev = pg.evaluate
        paths = await ev("tuneList().map(r=>r.path)")
        for k in KNOBS:
            need(k in paths, f'{k} not tunable')
        # defaults (phase 1 tuning: mansion 70k, Kingpin 1,200 rep, Street Boss for High society)
        need(await ev("PROPS.mansion.cost===70000 && JSON.stringify(RANKS.map(r=>r[0]))==='[0,30,100,250,600,1200]' && BAL.highSocietyRank===4"), 'defaults changed')
        need('Kingpin' in (await ev("JSON.stringify(RANKS)")), 'RANKS no longer serialises')
        # overrides flow through
        r = await ev("""(()=>{applyTuning({'BAL.mansionCost':70000,'BAL.rankRep':[0,30,100,250,600,1000],'BAL.repCaps.crew':5,'BAL.runnerRep':0.5});
          return {cost:PROPS.mansion.cost, king:RANKS[5][0], refused:Object.keys(TUNE.refused)};})()""")
        need(r['cost'] == 70000, f'mansion cost did not follow BAL: {r}')
        need(r['king'] == 1000, f'rank threshold did not follow BAL: {r}')
        need(not r['refused'], f'refused: {r}')
        # earnRep uses the BAL cap for its source
        await pg.click('#btnNew'); await pg.wait_for_timeout(300)
        r = await ev("""(()=>{S.repCap=null;const r0=S.rep;const g=earnRep('crew',9,0);return {g,d:S.rep-r0};})()""")
        need(r['g'] == 5 and r['d'] == 5, f'crew rep cap from BAL not used: {r}')
        await b.close()
        need(not errs, f'page errors: {errs}')
        if bad:
            print('FAIL', bad); sys.exit(1)
        print('ok balance knobs')

asyncio.run(main())
