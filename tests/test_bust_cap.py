"""Bust cap (BAL.bustCapDays, 1 day by default): a bust takes its usual share of carried dirty cash, but no more
than a few days of recent dirty income (S.earnLog, the last 7 days of street and crew sales), never below
BAL.bustCapMin. Also checks that the day rollover fills S.earnLog, that the bust screen reports the whole
amount taken (hard-product extra included), and that the arrest knobs are on the Admin page."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright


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
        # off: 60%, 30% with the vest, +30% of the rest with hard product
        need(await ev("BAL.bustCapDays") == 1, 'default cap should be 1 day')
        await ev("BAL.bustCapDays=0")
        need(await ev("bustTakeOf(10000,false,false)") == 6000, 'plain take changed')
        need(await ev("bustTakeOf(10000,true,false)") == 3000, 'vest take changed')
        need(await ev("bustTakeOf(10000,false,true)") == 7200, 'hard-product take changed')
        # on: capped at days x recent income, with a floor
        await ev("BAL.bustCapDays=3;S.earnLog=[1000,1000,2000,2000,1000,1000,0]")   # average 1142.86
        need(await ev("bustTakeOf(10000,false,false)") == 3429, f'cap not applied: {await ev("bustTakeOf(10000,false,false)")}')
        need(await ev("bustTakeOf(2000,false,false)") == 1200, 'cap should not raise a small take')
        await ev("S.earnLog=[]")
        need(await ev("bustTakeOf(10000,false,false)") == 500, 'floor (bustCapMin) not used with no income')
        need(await ev("bustTakeOf(300,false,false)") == 180, 'floor should not take more than the share')
        # day rollover books yesterday's street and crew sales
        await ev("S.earnLog=[1,2,3,4,5,6,7];S.dlog={day:S.day-1,led:{sales:900,crew:150,jobs:400}};S.bs=S.bs||{};S.bs.day=-1;hookTick()")
        log = await ev("S.earnLog")
        need(log == [2, 3, 4, 5, 6, 7, 1050], f'earnLog not updated: {log}')
        # the bust screen names the full amount, hard-product extra included
        await ev("BAL.bustCapDays=0;S.dirty=1000;addItem('hd_'+HKEYS[0],1)")
        hard = await ev("hardTotal()>0")
        need(hard, 'could not give hard product')
        await ev("bust0()"); await pg.wait_for_timeout(300)
        txt = await pg.inner_text('#modal')
        want = '$720' if hard else '$600'
        need(want in txt, f'bust screen should say {want}: {txt[:200]}')
        need(await ev("S.dirty") == (280 if hard else 400), 'wrong cash left after the bust')
        # court fines: $200 a point of severity (was $300), shown in the Lawyer app
        await ev("closeModal();S.case={day:S.day+3,sev:3,parts:[['Base charge',3]],raw:3,lawyer:false};lawyerMenu()"); await pg.wait_for_timeout(200)
        need('$600 fine' in await pg.inner_text('#modal'), 'Lawyer app should show a $600 fine at severity 3')
        await ev("closeModal()")
        # Admin page lists and explains the arrest knobs
        paths = await ev("tuneList().map(r=>r.path)")
        for k in ['BAL.bustCapDays', 'BAL.bustCapMin', 'BAL.finePerSev', 'BAL.priorsCap']:
            need(k in paths, f'{k} not tunable')
            need(await ev(f"tuneInfo('{k}').sec==='law'"), f'{k} has no Admin page help')
        await b.close()
        need(not errs, f'page errors: {errs}')
        if bad:
            print('FAIL', bad); sys.exit(1)
        print('ok bust cap')

asyncio.run(main())
