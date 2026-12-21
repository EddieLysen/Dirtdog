"""Casino play takes game time: every round moves the clock BAL.casinoMin[game] game minutes (a blackjack hand,
a roulette spin, a craps roll, a slot spin, free spins too) and a cash-out at the cage BAL.casinoMin.cage.
The jump runs each hour's work on the way (spendMinutes in js/core/time.js), the table shows the time, and at
2am nothing new starts: the player is walked off the floor and the day ends (passed out, no bed). A round
already paid for (free spins, a craps bet that has to roll out) still plays after 2am. The minutes are on the
Admin page."""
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
        await ev("closeModal();document.getElementById('toasts').style.display='none'")
        m = await ev("BAL.casinoMin")
        need(m == {'bj': 2, 'rl': 2, 'cr': 1, 'sl': 0.5, 'dl': 0.5, 'cage': 5}, f'casino minutes changed: {m}')

        # blackjack: one hand moves the clock 2 minutes, and the table shows the time
        await ev("S.chips=5000;S.min=20*60;window.__g.casino()"); await pg.wait_for_timeout(300)
        await ev("window.__t.BJS.bets=[100,0,0];bjDeal()"); await pg.wait_for_timeout(300)
        need(abs(await ev("S.min") - (20 * 60 + 2)) < 1e-6, f'a blackjack hand should take 2 min: {await ev("S.min")}')
        need(await pg.inner_text('#tblclk') == '8:02pm', f'table clock: {await pg.inner_text("#tblclk")}')
        await ev("tblClose(false)")

        # roulette and the slots through their own start functions
        await ev("S.min=20*60;window.__g.casinoRL()"); await pg.wait_for_timeout(200)
        await ev("window.__t.RL.bets={red:{l:'Red',pay:1,amt:25,nums:[1,3]}};rlStartSpin()")
        need(abs(await ev("S.min") - (20 * 60 + 2)) < 1e-6, f'a roulette spin should take 2 min: {await ev("S.min")}')
        await pg.wait_for_timeout(8500); await ev("tblClose(false)")
        await ev("S.min=20*60;window.__g.casinoSL()"); await pg.wait_for_timeout(200)
        await pg.keyboard.press(' '); await pg.wait_for_timeout(100)
        need(abs(await ev("S.min") - (20 * 60 + 0.5)) < 1e-6, f'a slot spin should take half a minute: {await ev("S.min")}')
        await pg.wait_for_timeout(3500); await ev("tblClose(false)")

        # a long session passes hours: each one cools heat and runs the hour hooks; midnight wraps
        await ev("S.min=23*60+30;S.heat=40;window.__hrs=[];onHour((h)=>window.__hrs.push(h),9999)")
        await ev("spendMinutes(120)")
        need(90 <= await ev("S.min") < 91, f'clock should read 1:30am: {await ev("S.min")}')  # the map's clock runs too
        need(await ev("window.__hrs") == [0, 1], f'hour hooks: {await ev("window.__hrs")}')
        need(await ev("S.heat") < 40, 'heat should cool as the hours pass')

        # cashing out at the cage takes 5 minutes
        await ev("S.min=21*60;S.chips=100;cashOut()")
        need(abs(await ev("S.min") - (21 * 60 + 5)) < 1e-6, f'cash out should take 5 min: {await ev("S.min")}')
        await ev("closeModal()")

        # 2am: the spin that reaches it still plays, then nothing new starts and the day ends
        day = await ev("S.day")
        await ev("S.chips=5000;S.min=119.8;window.__g.casinoSL()"); await pg.wait_for_timeout(200)
        await pg.keyboard.press(' '); await pg.wait_for_timeout(100)
        need(await ev("S.min") == 120, f'the clock should stop at 2am: {await ev("S.min")}')
        need(await ev("!!window.__t.SL.spin"), 'the spin that reached 2am should play')
        await pg.wait_for_timeout(3500)
        chips = await ev("S.chips")
        await pg.keyboard.press(' '); await pg.wait_for_timeout(100)
        need(await ev("S.chips") == chips, 'no chips should be taken after 2am')
        need(await ev("window.__t.TB") is None, 'the table should close at last call')
        await pg.wait_for_timeout(800)
        need(await ev("S.day") == day + 1, f'the day should end after last call: day {await ev("S.day")}')

        # a round already paid for plays after 2am; a new one does not
        # (one evaluate, so the map's frame loop can't end the day in between)
        r = await ev("S.min=120;MV.passed=false;[casinoClock('cr',true),S.min,casinoClock('cr',false)]")
        need(r[0] is True, 'a working craps bet should still roll after 2am')
        need(r[1] == 120, 'no time passes after 2am')
        need(r[2] is False, 'a new round should not start after 2am')
        await pg.wait_for_timeout(500); await ev("closeModal()")

        # the Admin page explains every casino minute
        paths = await ev("tuneList().map(r=>r.path)")
        for k in ['bj', 'rl', 'cr', 'sl', 'dl', 'cage']:
            need(f'BAL.casinoMin.{k}' in paths, f'BAL.casinoMin.{k} not tunable')
            need(await ev(f"tuneInfo('BAL.casinoMin.{k}').sec==='wash'"), f'BAL.casinoMin.{k} has no Admin page help')
        await b.close()
        need(not errs, f'page errors: {errs}')
        if bad:
            print('FAIL', bad); sys.exit(1)
        print('ok casino game time')

asyncio.run(main())
