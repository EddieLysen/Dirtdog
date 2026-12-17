"""Dev tools (js/dev/dev.js): every scenario loads clean, survives nights and a save round-trip,
the story can be walked end to end, levers do what they say, and seeds make runs repeatable."""
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 860})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e) + str(e.stack)[:200]))
        bad = []
        def need(cond, msg):
            if not cond: bad.append(msg)

        # The tools never load without ?dev=1.
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(500)
        need(await pg.evaluate('typeof window.__dev') == 'undefined', 'dev tools loaded without ?dev=1')

        await pg.goto(GAME + '?dev=1'); await pg.wait_for_timeout(600)
        ev = lambda j: pg.evaluate(j)
        need(await ev('typeof window.__dev') == 'object', 'dev tools did not load with ?dev=1')
        names = list((await ev('__dev.scenarios()')).keys())
        print('scenarios', names)

        # Every scenario: loads with no problems, sleeps 3 nights, round-trips, still clean.
        for n in names:
            r = await ev(f"__dev.load('{n}',{{seed:5}})")
            need(r['ok'], f'{n} load: {r}')
            s = await ev(f"__dev.sleep(3)")
            need(s['ok'], f'{n} sleep: {s}')
            await ev("window.__g.closeModal()")
            rt = await ev("__dev.importState(__dev.exportState())")
            need(rt['ok'], f'{n} round-trip: {rt}')
            need(await ev("window.__g.S.dev&&window.__g.S.dev.touched===true"), f'{n}: save not marked as dev-touched')
            print(n, r['at'], 'day', s['day'])
        await pg.wait_for_timeout(400)

        # Scenario facts.
        await ev("__dev.load('hillcrest')")
        G = 'window.__g.S'
        need(await ev(f"{G}.unlock.hill&&{G}.unlock.canyon&&{G}.unlock.harbor"), 'hillcrest: regions not unlocked')
        need(await ev(f"{G}.clean>=90000"), 'hillcrest: cannot afford the mansion')
        await ev("__dev.load('postgame')")
        need(await ev(f"{G}.story.ch===window.__devBridge('STORY').length&&{G}.flags.movedIn===true&&!!{G}.flags.ending"), 'postgame: story not complete')
        await ev("__dev.load('finale',{karma:40})")
        need(await ev(f"{G}.story.ch===12&&{G}.karma===40"), 'finale: wrong chapter or karma')
        await ev("__dev.load('busted')")
        need(await ev(f"{G}.case&&{G}.case.day==={G}.day+1"), 'busted: no court date tomorrow')
        s = await ev("__dev.sleep(5)")
        need(s.get('stopped') == 'court date' and s['slept'] == 1, f'busted: sleep did not stop at court {s}')
        await pg.wait_for_timeout(1800)
        need('Court date' in await pg.inner_text('#mt'), 'busted: court modal did not open')
        await ev("window.__g.closeModal()")

        # Story walk: every step from the start to the end, invariants clean at each.
        await ev("__dev.load('fresh')")
        walk = await ev("""(()=>{const out=[];const ST=window.__devBridge('STORY');
          for(let c=0;c<ST.length;c++)for(let s=0;s<ST[c].steps.length;s++){if(c===0&&s===0)continue;const r=__dev.story(c,s);if(!r.ok)out.push([c,s,r.problems]);}
          const e=__dev.story(ST.length);if(!e.ok)out.push(['end',e.problems]);return out;})()""")
        need(walk == [], f'story walk problems: {walk}')

        # Levers.
        await ev("__dev.load('fresh')")
        r = await ev("__dev.skill('fish',7)")
        need(r['levels']['fish'] == 7 or 'warn' in r, f'skill: {r}')
        r = await ev("__dev.skill('fish',9,{ignoreCaps:true})")
        need(r['levels']['fish'] == 9, f'skill ignoreCaps: {r}')
        r = await ev("__dev.festival('Harvest Fair')")
        need(r['season'] == 'Fall', f'festival: {r}')
        need(await ev("window.__g.seasonName()==='Fall'"), 'festival: wrong season')
        r = await ev("__dev.money({clean:1234,bank:50})")
        need(r['clean'] == 1234 and r['bank'] == 50, f'money: {r}')
        await ev("__dev.plant('alley','kush',2);__dev.grow()")
        need(await ev(f"{G}.plants.alley.filter(p=>p&&p.days>=2).length===2"), 'grow: plants not ready')
        try:
            await ev("__dev.load('harbor');__dev.story(0,0)"); need(False, 'story went backward')
        except Exception:
            pass

        # Snapshots.
        await ev("__dev.load('harbor');__dev.snap('t')")
        await ev("__dev.load('fresh')")
        r = await ev("__dev.restore('t')")
        need(r['ok'] and await ev(f"{G}.story.ch===3"), f'snapshot restore: {r}')
        await ev("__dev.dropSnap('t')")

        # Seeds make sleeping repeatable.
        a = await ev("__dev.load('harbor',{seed:42});__dev.sleep(10);JSON.stringify([window.__g.S.stocks.map(s=>s.p),window.__g.S.rain,window.__g.S.board])")
        b2 = await ev("__dev.load('harbor',{seed:42});__dev.sleep(10);JSON.stringify([window.__g.S.stocks.map(s=>s.p),window.__g.S.rain,window.__g.S.board])")
        need(a == b2, 'same seed gave different results')
        await ev("__dev.seed(null)")

        await pg.wait_for_timeout(3500)
        await pg.screenshot(path='dev_harbor.png')
        print('problems', bad)
        print('errs', errs)
        await b.close()
        if bad: raise SystemExit(1)
asyncio.run(main())
