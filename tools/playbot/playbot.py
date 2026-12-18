"""Play the real game with a bot, fast, and report how it went.

    python tools/playbot/playbot.py                    # 30 days from a new game
    python tools/playbot/playbot.py --days 60 --seed 3
    python tools/playbot/playbot.py --until "Meet Dre" # stop when that story step is reached
    python tools/playbot/playbot.py --json out.json    # also save the day-by-day table

The bot reads the current story step, does what a player would (pick, sell, plant, water, board jobs,
talk to people, buy gear, fish, rent the motel) and sleeps each night. It steps the game's own update
loop with the screen idle, so a day takes seconds instead of minutes. Steps it has no handler for are
reported as STUCK (add a handler in playbot.js). Known shortcuts are listed in README.md.
"""
import os, sys, json, argparse, asyncio
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tests'))
from fonts import setup, GAME
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))


async def fish(pg, ev):
    """Catch one fish with real casts: hold the rod at the pier, wait for a bite, keep the fish in the bar."""
    await ev("(()=>{if(!countItem('rod')&&!S.gear.rod){pay(25);addItem('rod',1);}addItem('bait',3);S.hot=S.inv.findIndex(s=>s&&s.id==='rod');S.scene='town';S.px=10*16+8;S.py=41*16+8;})()")
    await pg.wait_for_timeout(300)
    for _ in range(8):
        for _ in range(8):
            await ev('closeModal()'); await pg.wait_for_timeout(120)
            if not await ev('modalOpen'): break
        await ev('interact()'); await pg.wait_for_timeout(100)
        ph = None
        for _ in range(120):
            ph = await pg.evaluate('window.__g.fishing&&window.__g.fishing.phase')
            if ph == 'bite': break
            await pg.wait_for_timeout(100)
        if ph != 'bite': continue
        await ev('fishPress()'); await pg.wait_for_timeout(300)
        for _ in range(400):
            st = await pg.evaluate('(()=>{const f=window.__g.fishing;return f?[f.phase,f.fy,f.by,f.barH]:null})()')
            if not st or st[0] != 'game': break
            if st[1] > st[2] + st[3] / 2: await pg.keyboard.down('Space')
            else: await pg.keyboard.up('Space')
            await pg.wait_for_timeout(30)
        await pg.keyboard.up('Space'); await pg.wait_for_timeout(300)
        if await ev("stt('fished')"): return True
    return False


SCREENS = [('hud', None), ('backpack', 'i'), ('journal', 'j'), ('wardrobe', 'c'), ('map', 'm'), ('phone', 'p')]


async def ui_pass(pg, ev, tag, shots):
    """Open each main screen, scan it, and screenshot the ones with problems. Returns {screen: [issues]}."""
    found = {}
    for name, key in SCREENS:
        await ev('closeModal()')
        if key:
            await pg.keyboard.press(key); await pg.wait_for_timeout(350)
        bad = await ev('window.__ap.scan()')
        if bad:
            found[name] = bad
            await pg.screenshot(path=os.path.join(shots, f'playbot_{tag}_{name}.png'))
        if key:
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(120)
        await ev('closeModal()')
    return found


async def play(days=30, seed=None, until=None, stuck_days=10, viewport=(1280, 760), ui=False, touch=False, persona='aggressive'):
    rows, errs = [], []
    shots = os.path.join(HERE, '..', '..', 'tests', 'shots'); os.makedirs(shots, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': viewport[0], 'height': viewport[1]})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME + '?dev=1' + ('&touch=1' if touch else '')); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        ev = lambda s: pg.evaluate('window.__devBridge(' + json.dumps(s) + ')')
        await pg.evaluate("[...document.querySelectorAll('#foot button')].find(b=>/know what/i.test(b.innerText))?.click()")
        await pg.wait_for_timeout(300)
        await ev(open(os.path.join(HERE, 'playbot.js'), encoding='utf-8').read())
        await ev(f"window.__ap.cfg=window.__ap.PERSONAS[{json.dumps(persona)}]")
        if seed is not None: await pg.evaluate(f"window.__devBridge('__dev.seed&&__dev.seed({int(seed)})')")
        same, last = 0, None
        for _ in range(days):
            r = await ev('window.__ap.day()')
            r['errors'] = len(errs)
            rows.append(r)
            if ui and (r['step1'] != r['step0'] or len(rows) == 1):
                r['ui'] = await ui_pass(pg, ev, f"d{r['d']}", shots)
            if r['step1'] == 'Gone fishing' and not await ev("stt('fished')"): await fish(pg, ev)
            same = same + 1 if r['step1'] == last else 0
            last = r['step1']
            if same >= stuck_days: r['stuck'] = True; break
            if r['step1'] is None or (until and until == r['step1']): break
        log = await ev('window.__ap.log.slice(-40)')
        await b.close()
    return rows, errs, log


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--days', type=int, default=30)
    ap.add_argument('--seed', type=int)
    ap.add_argument('--until', help='stop when this story step becomes current')
    ap.add_argument('--stuck-days', type=int, default=10, help='report STUCK after this many days on one step')
    ap.add_argument('--ui', action='store_true', help='scan and screenshot every main screen at each new story step')
    ap.add_argument('--phone', action='store_true', help='with --ui: 844x390 touch layout')
    ap.add_argument('--json', help='write the rows to this file')
    ap.add_argument('--persona', choices=['conservative', 'aggressive', 'casual'], default='aggressive', help='how the bot plays')
    a = ap.parse_args()
    rows, errs, log = asyncio.run(play(a.days, a.seed, a.until, a.stuck_days, (844, 390) if a.phone else (1280, 760), a.ui, a.phone, a.persona))
    print('day  step reached                    dirty  clean    net   rev   exp  heat  rep  love sold')
    prev = None
    for r in rows:
        mark = '*' if r['step1'] != prev else ' '
        print(f"{r['d']:>3} {mark} {str(r['step1'])[:30]:<30} {r['dirty']:>6} {r['clean']:>6} {r.get('net',0):>6} {r.get('rev',0):>5} {r.get('exp',0):>5} {r['heat']:>5} {r['rep']:>4} {r.get('love',0):>5} {r['sold']:>4}" + (' idle' if r.get('idle') else '') + (' AWAY' if r.get('away') else '') + (' ' + ','.join(r['buys']) if r.get('buys') else ''))
        prev = r['step1']
    for r in rows:
        for scr, bad in (r.get('ui') or {}).items():
            print(f"UI day {r['d']} {scr}: " + '; '.join(bad[:4]) + (f' (+{len(bad) - 4} more)' if len(bad) > 4 else ''))
    if rows and rows[-1].get('stuck'): print(f"STUCK on '{rows[-1]['step1']}' for {a.stuck_days}+ days")
    if errs: print('PAGE ERRORS:', *errs[:5], sep='\n  ')
    if a.json: json.dump({'rows': rows, 'errors': errs, 'log': log}, open(a.json, 'w'), indent=1)
    return 1 if errs else 0


if __name__ == '__main__':
    sys.exit(main())
