"""Dev panel: every button on every tab runs without an error, and every Events button
visibly does its thing (a cop stop, a mugging, an overdose, a court summons, a payday card,
a loot crate, the quest board, a rival hit, a replayed cutscene)."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

# Buttons whose inputs need filling before they can work, and buttons skipped here because
# another test covers them (scenario buttons load a whole new game; tools_dev_scenarios).
FILL = {
    'give': [('#dItem', 'fert')],
    'write': [('#dPath', 'heat'), ('#dJson', '12')],
    'snap': [('#dSnap', 'panel-test')],
    'imp': [],
}
SKIP = {'end', 'pl:main', 'pl:prev'}


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 860})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        bad = []
        def need(c, m):
            if not c: bad.append(m)
        await setup(pg); await pg.goto(GAME + '?dev=1'); await pg.wait_for_timeout(700)
        ev = pg.evaluate
        G = 'window.__g'
        async def reset():
            await ev(f"{G}.CS&&{G}.csEnd();{G}.closeModal()")
            await pg.wait_for_timeout(80)
            await ev(f"{G}.CS&&{G}.csEnd();{G}.closeModal()")
        async def modal():
            return await ev("document.getElementById('modal').style.display==='flex'?document.getElementById('mt').textContent:''")
        async def click(x):
            return await ev(f"(()=>{{const b=document.querySelector('#devPanel main [data-x=\"{x}\"]');if(!b)return false;b.click();return true;}})()")
        async def footer():
            return await ev("[document.querySelector('#devPanel footer').className,document.querySelector('#devPanel footer').textContent]")

        await ev("__dev.load('harbor',{seed:3})")

        # Every non-event button on every tab: no error in the footer, no page error.
        for tab in ['Start', 'Story', 'Skills', 'Stuff', 'Time', 'State', 'Snapshots']:
            await ev(f"__dev.panel.tab('{tab}')"); await pg.wait_for_timeout(150)
            xs = await ev("[...document.querySelectorAll('#devPanel main [data-x]')].map(b=>b.dataset.x)")
            for x in xs:
                if x in SKIP or (x.startswith('sc:') and x != 'sc:fresh') or x.startswith('load:') or x.startswith('del:'):
                    continue
                await reset(); await ev(f"__dev.panel.tab('{tab}')"); await pg.wait_for_timeout(60)
                if x == 'imp':
                    await ev("__dev.panel.tab('Snapshots')")
                    await ev("document.querySelector('#devPanel [data-x=\"exp\"]').click()"); await pg.wait_for_timeout(100)
                for sel, v in FILL.get(x, []):
                    await pg.fill(sel, v)
                e0 = len(errs)
                need(await click(x), f'{tab}: button {x} missing')
                await pg.wait_for_timeout(250)
                cls, txt = await footer()
                need(cls != 'err', f'{tab}: {x} failed: {txt[:120]}')
                need(len(errs) == e0, f'{tab}: {x} page error {errs[e0:]}')
                if x == 'sc:fresh':
                    await ev("__dev.load('harbor',{seed:3})")
        await ev("__dev.dropSnap('panel-test')")

        # Events: each one must show its result, not just say "Fired".
        async def fire(k):
            await reset()
            await ev("__dev.panel.tab('Events')"); await pg.wait_for_timeout(80)
            e0 = len(errs)
            need(await click('ev:' + k), f'event button {k} missing')
            await pg.wait_for_timeout(300)
            cls, txt = await footer()
            need(cls != 'err', f'event {k} failed: {txt[:120]}')
            need(len(errs) == e0, f'event {k} page error {errs[e0:]}')
            need(not await ev("document.getElementById('devPanel').classList.contains('open')"), f'event {k}: panel stayed open')

        await fire('copStop'); need('Stopped' in await modal(), f'copStop: no stop ({await modal()!r})')
        await fire('mugging'); need('Mugger' in await modal(), f'mugging: no fight ({await modal()!r})')
        await fire('overdose'); need('Overdose' in await modal(), f'overdose: no overdose ({await modal()!r})')
        await fire('bust'); need(await ev(f"!!({G}.CS&&{G}.CS.id==='bust')") or 'BUSTED' in await modal(), 'bust: no bust')
        await pg.wait_for_timeout(100); await reset()
        need(await ev(f"!!{G}.S.case"), 'bust: no court case opened')
        await fire('courtToday'); await pg.wait_for_timeout(1700)
        need('Court date' in await modal(), f'courtToday: no summons ({await modal()!r})')
        await fire('payday'); await pg.wait_for_timeout(700)
        need('Payday' in await modal(), f'payday: no card ({await modal()!r})')
        n0 = await ev(f"({G}.S.crates&&{G}.S.crates.rare)||0")
        await fire('crate'); need(await ev(f"{G}.S.crates.rare") == n0 + 1, 'crate: no rare crate')
        await fire('questBoard'); need('Quest board' in await modal(), f'questBoard: board not open ({await modal()!r})')
        t0 = await ev(f"({G}.S.texts||[]).length")
        await ev(f"{G}.S.side.duke.st=-1")
        await fire('rivalHit')
        need(await ev(f"{G}.S.texts.length>{t0}||{G}.S.texts.length===40"), 'rivalHit: no message from the rival crew')
        need(await ev(f"{G}.S.side.duke.st>=0"), 'rivalHit: rival quest not started')
        d0 = await ev(f"{G}.S.day")
        await fire('nextMorning'); need(await ev(f"{G}.S.day") == d0 + 1, 'nextMorning: day did not advance')

        # Cutscenes replay even when already seen.
        await reset()
        await ev(f"{G}.S.cs.prop=true;__dev.panel.tab('Events')"); await pg.wait_for_timeout(80)
        await pg.select_option('#dCut', 'prop'); await click('cut'); await pg.wait_for_timeout(200)
        need(await ev(f"!!({G}.CS&&{G}.CS.id==='prop')"), 'cutscene: seen cutscene did not replay')
        await reset()

        # Fill bag with product: every slot of the biggest bag full of 99s, only the chosen kind,
        # existing product stacks topped up, nothing else in the bag touched.
        await ev(f"__dev.gear('bag',2);{G}.S.inv.fill(null);{G}.S.inv[0]={{id:'hd_white',n:5}};{G}.S.inv[1]={{id:'fert',n:3}}")
        await ev("__dev.panel.tab('Stuff')"); await pg.wait_for_timeout(80)
        await pg.select_option('#dFill', 'hard'); need(await click('fill'), 'fill bag button missing'); await pg.wait_for_timeout(100)
        inv = await ev(f"{G}.S.inv.slice(0,36)")
        need(inv[1] == {'id': 'fert', 'n': 3}, f'fill bag touched other items: {inv[1]}')
        prod = [x for i, x in enumerate(inv) if i != 1]
        need(all(x and x['id'].startswith('hd_') and x['n'] == 99 for x in prod), f'fill bag hard: {prod}')
        need(len(set(x['id'] for x in prod)) > 1, 'fill bag used only one kind')
        await ev(f"{G}.S.inv.fill(null)")
        r = await ev("__dev.fillBag('weed')")
        need(r['ok'] and r['added'] == 36 * 99, f'fillBag weed: {r}')
        need(all(x['id'].startswith('bag_') for x in (await ev(f"{G}.S.inv.slice(0,36)"))), 'fillBag weed put in hard product')
        try:
            await ev("__dev.fillBag('nope')"); need(False, 'fillBag with a bad kind did not throw')
        except Exception:
            pass
        await reset()

        # The scripted API lists the same events and rejects unknown ones.
        names = list((await ev("__dev.events()")).keys())
        need(set(['copStop', 'mugging', 'overdose', 'bust', 'courtToday', 'payday', 'crate', 'questBoard', 'rivalHit', 'nextMorning']) <= set(names), f'events: {names}')
        try:
            await ev("__dev.event('nope')"); need(False, 'unknown event did not throw')
        except Exception:
            pass

        print('problems', bad)
        print('errs', errs)
        await b.close()
        if bad: raise SystemExit(1)
asyncio.run(main())
