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
CWD = os.getcwd()  # tests/fonts.py changes the folder on import, so output paths are resolved against this
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'tests'))
from fonts import setup, GAME
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))


async def fish(pg, ev, x=10, y=41, done="stt('fished')"):
    """Catch one fish with real casts: hold the rod at the pier, wait for a bite, keep the fish in the bar."""
    await ev("(()=>{if(!countItem('rod'))window.__ap.fetch('rod');if(!countItem('rod')){if(!S.gear.rod)pay(25);addItem('rod',1);}addItem('bait',3);S.hot=S.inv.findIndex(s=>s&&s.id==='rod');S.scene='town';S.px=%d*16+8;S.py=%d*16+8;})()" % (x, y))
    n0 = await ev(done)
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
        if await ev(done) != n0: return True
    return False


async def hold_game(pg):
    """Play the hold game (the lab bench, Rook's flying run): hold Space while the marker is left of the
    middle of the green zone, let go when it is right of it."""
    held = False
    # the game runs on real frames, so on a busy machine 7 game seconds can take far longer: wait it out
    for _ in range(4000):
        st = await pg.evaluate("(()=>{const z=document.getElementById('hgz'),m=document.getElementById('hgm');if(!z||!m)return null;return [parseFloat(z.style.left)||0,parseFloat(z.style.width)||0,parseFloat(m.style.left)||0]})()")
        if not st: break
        want = st[2] < st[0] + st[1] / 2
        if want and not held: await pg.keyboard.down('Space'); held = True
        elif not want and held: await pg.keyboard.up('Space'); held = False
        await pg.wait_for_timeout(25)
    if held: await pg.keyboard.up('Space')


async def lab(pg, ev, key):
    """Cook one batch at Sly's back-room bench by really playing the hold game: hold Space while the marker
    is left of the green zone's middle, let go when it is right of it."""
    await ev("(()=>{closeModal();const n=npcs.find(n=>n.type==='contact'&&n.id==='sly');if(n){S.scene='town';S.px=n.x-8;S.py=n.y+4;}labMenu(true);})()")
    await pg.wait_for_timeout(250)
    idx = await ev(f"window.__ap.labIndex({json.dumps(key)})")
    ok = await pg.evaluate("(i)=>{const b=document.querySelector('#body button[data-a=\"'+i+'\"]');if(b&&!b.disabled){b.click();return true}return false}", idx)
    if not ok:
        await ev('closeModal()'); return False
    await hold_game(pg)
    await pg.wait_for_timeout(300); await ev('closeModal()')
    return True


async def lock_agent(pg):
    """Play the game's timing bar: click each time the marker is inside the zone (checked every frame in the page)."""


async def bout_only(pg, ev):
    """Fight the bout that is being offered: press the game's own Fight button, then let the in-page fighter
    read the other man's tells and answer with the game's move function."""
    for _ in range(8):   # the other man's line first, then the Fight button
        if await ev("typeof PO!=='undefined'&&!!PO"): break
        await pg.evaluate("(()=>{const all=[...document.querySelectorAll('#foot button')].filter(b=>!b.disabled);const b=all.find(b=>/Fight \\(/.test(b.innerText))||all.find(b=>/Next|Continue/.test(b.innerText));if(b)b.click()})()")
        await pg.wait_for_timeout(350)
    if not await ev("typeof PO!=='undefined'&&!!PO"): return False
    r = await ev('window.__ap.fightAgent()')
    if r == 'timeout': await ev('PO=null')
    await pg.wait_for_timeout(700)
    return r


async def bout(pg, ev):
    """A bout, then click through whatever is said afterwards."""
    r = await bout_only(pg, ev)
    for _ in range(5):
        await ev('window.__ap.dialog()'); await pg.wait_for_timeout(200)
    return r


async def outing(pg, ev, kind):
    """The two family outings that are minigames: catch with Nathan (the timing bar) and the fishing lesson
    (two real catches while he watches)."""
    n0 = await ev("stt('famOutings')")
    if not await ev('window.__ap.outingStart()'):
        await ev('window.__ap.outDay=S.day'); return False
    if kind == 'catch':
        if await ev('window.__ap.catchSpot()'): await lock_agent(pg)
        await pg.wait_for_timeout(400)
    else:
        for _ in range(3):
            if await ev("stt('famOutings')") > n0: break
            await fish(pg, ev)
    return await ev('window.__ap.outingEnd()') > n0


async def pick_pocket(pg, ev):
    """Pick one pocket for real: start the game's own pickpocket on a nearby passer-by, then click the lock
    bar each time the marker is inside the zone (checked every frame in the page)."""
    ok = await ev("(()=>{closeModal();const n=npcs.find(n=>n.type==='civ'&&!n.done&&MARKS[n.mark||'local'].lv<=lvl('thief'));if(!n)return false;S.scene='town';S.px=n.x-8;S.py=n.y+2;pickpocket(n);return !!document.getElementById('lk')})()")
    if not ok: return False
    await lock_agent(pg)
    await pg.wait_for_timeout(300); await ev('closeModal()')
    return True


async def pick_pocket(pg, ev):
    """Pick one pocket for real: start the game's own pickpocket on a nearby passer-by, then click the lock
    bar each time the marker is inside the zone (checked every frame in the page)."""
    ok = await ev("(()=>{closeModal();const n=npcs.find(n=>n.type==='civ'&&!n.done&&MARKS[n.mark||'local'].lv<=lvl('thief'));if(!n)return false;S.scene='town';S.px=n.x-8;S.py=n.y+2;pickpocket(n);return !!document.getElementById('lk')})()")
    if not ok: return False
    await pg.evaluate("""() => new Promise((res) => { let n = 0, cool = 0; (function f() {
        const z = document.getElementById('lkz'), m = document.getElementById('lkm'), lk = document.getElementById('lk');
        if (!z || !m || !lk || n++ > 3000) return res();
        const a = parseFloat(z.style.left), w = parseFloat(z.style.width), x = parseFloat(m.style.left);
        if (cool > 0) cool--; else if (x > a + w * 0.3 && x < a + w * 0.7) { (lk.onpointerdown || lk.onclick || (() => {}))({ preventDefault() {} }); cool = 12; }
        requestAnimationFrame(f); })(); })""")
    await pg.wait_for_timeout(300); await ev('closeModal()')
    return True


async def pit(pg, ev):
    """Fight at The Pit for real: sign up through the game's own menus, then let the in-page fighter read the
    other man's tells and answer with the game's move function. Up to three fights a night."""
    wins0 = await ev("stt('pitWins')")
    if await ev("window.__ap.step()") == 'Junior':
        # the story fight: Moose's talk leads straight into it, and the winner decides what happens to Junior
        await ev("(()=>{closeModal();pitMenu();window.__ap.adv(/Fight \\(/);})()"); await pg.wait_for_timeout(200)
        await bout_only(pg, ev)
        await pg.wait_for_timeout(600)
        return await ev("window.__ap.juniorPick()")
    for _ in range(3):
        await ev("(()=>{closeModal();if(typeof CS!=='undefined'&&CS)csEnd();pitMenu();})()"); await pg.wait_for_timeout(250)
        for _ in range(6):   # story talk first, then the ladder
            if await pg.evaluate("!!document.querySelector('#foot button') && /Fight /.test(document.getElementById('foot').innerText)"): break
            await ev('window.__ap.dialog()'); await ev("pitMenu()"); await pg.wait_for_timeout(200)
        ok = await pg.evaluate("(()=>{const b=[...document.querySelectorAll('#foot button')].find(b=>/Fight [A-Z]/.test(b.innerText)&&!b.disabled);if(b){b.click();return true}return false})()")
        if not ok: break
        await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(100)
        if not await bout(pg, ev): await ev('window.__ap.dialog()')
    return await ev("stt('pitWins')") - wins0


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


async def play(days=30, seed=None, until=None, stuck_days=10, viewport=(1280, 760), ui=False, touch=False, persona='aggressive', load=None, save=None, progress=None, scenario=None):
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
        if scenario:
            # development aid: start from one of the dev panel's scenarios to work on a late handler (not a natural run)
            await pg.evaluate('(n)=>window.__dev.load(n)', scenario); await pg.wait_for_timeout(400)
        if load:
            # development aid: continue from a state an earlier run saved (not a natural playthrough)
            await pg.evaluate('(j)=>window.__dev.importState(j)', open(load, encoding='utf-8').read()); await pg.wait_for_timeout(400)
        await ev(f"window.__ap.cfg=window.__ap.PERSONAS[{json.dumps(persona)}]")
        if seed is not None: await pg.evaluate(f"window.__devBridge('__dev.seed&&__dev.seed({int(seed)})')")
        same, last = 0, None
        for _ in range(days):
            r = await ev('window.__ap.day()')
            for _ in range(6):   # the page hands over for the real minigames, then carries on with the same day
                why = r.get('pause')
                if not why: break
                if why == 'pit': done = {'pitWins': await pit(pg, ev)}
                elif why == 'fight': done = {'fight': await bout(pg, ev)}
                elif why == 'hold':
                    await hold_game(pg); await pg.wait_for_timeout(400); await ev('window.__ap.dialog()'); done = {'flew': True}
                else: done = {'outing': [why, await outing(pg, ev, why)]}
                r = await ev('window.__ap.day(1)'); r.update(done)
            r['errors'] = len(errs)
            rows.append(r)
            if progress:   # keep the table and the state on disk as the run goes, so a long run can be watched or cut short
                json.dump({'rows': rows, 'errors': errs}, open(progress, 'w'))
                if save and len(rows) % 10 == 0: open(save, 'w', encoding='utf-8').write(await pg.evaluate('window.__dev.exportState()'))
            if ui and (r['step1'] != r['step0'] or len(rows) == 1):
                r['ui'] = await ui_pass(pg, ev, f"d{r['d']}", shots)
            if r['step1'] == 'Gone fishing' and not await ev("stt('fished')"): await fish(pg, ev)
            r['lab'] = []
            for _ in range(3):   # up to three batches a day, energy allowing
                k = await ev('window.__ap.wantLab()')
                if not k or not await lab(pg, ev, k): break
                r['lab'].append(k)
            if r['step1'] == 'Deep water': r['fish'] = await fish(pg, ev, 66, 51, "sIn('fishIn','harbor')")
            # skills past level 4 need every other skill at 1+, so a player who never stole is capped: learn it
            if await ev("Object.keys(SKILLS).some(k=>capOf(k))&&rawLvl('thief')<1&&S.energy>=10"):
                r['picks'] = 0
                await ev("closeModal();S.scene='town';S.px=20*16;S.py=12*16;window.__ap.tick(25)")   # stand on Fifth Street until people walk by
                for _ in range(6):
                    if await ev("rawLvl('thief')>=1"): break
                    if await pick_pocket(pg, ev): r['picks'] += 1
            if r['step1'] == 'River run':
                for _ in range(3):
                    if await ev("sIn('fishIn','river')") >= 3: break
                    await fish(pg, ev, 147, 1, "sIn('fishIn','river')")
            same = same + 1 if r['step1'] == last else 0
            last = r['step1']
            if same >= stuck_days: r['stuck'] = True; break
            if r.get('ending'): break
            if r['step1'] is None or (until and until == r['step1']): break
        log = await ev('window.__ap.log.slice(-40)')
        if save: open(save, 'w', encoding='utf-8').write(await pg.evaluate('window.__dev.exportState()'))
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
    ap.add_argument('--load', help='start from a state file written by --save (for developing handlers; not a natural run)')
    ap.add_argument('--scenario', help='start from a dev scenario such as boardwalk (for developing handlers; not a natural run)')
    ap.add_argument('--save', help='write the final game state to this file')
    ap.add_argument('--persona', choices=['conservative', 'aggressive', 'casual'], default='aggressive', help='how the bot plays')
    a = ap.parse_args()
    for k in ('json', 'save', 'load'):
        if getattr(a, k): setattr(a, k, os.path.join(CWD, getattr(a, k)))
    rows, errs, log = asyncio.run(play(a.days, a.seed, a.until, a.stuck_days, (844, 390) if a.phone else (1280, 760), a.ui, a.phone, a.persona, a.load, a.save, a.json, a.scenario))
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
