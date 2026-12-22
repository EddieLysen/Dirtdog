"""Fixes from the 2026-12-21 UI bug hunt. Level-up and medal banners hide while you fish, a key presses Got it,
only the burst holds back first-day tips, and on a phone the docked banner is a slim strip clear of the buttons
and hotbar. A first-day tip waits for the morning Payday. The Guide has real touch text for Controls and Fights,
and tw() leaves bare keys in key lists alone. The parchment hotbar fits two rows on an iPhone SE. Craps and
roulette on a phone fold their controls into a rail so the felt is bigger. Shop cards show their whole text on
hover or a press and hold. Parchment gets darker rarity, badge and locked-perk colours. The Journal says Done
after the last chapter, notifications wait out cutscenes, a pet's big find waits for a menu to close, Spin
with no bets says just Spin, and the fishing hint sits in the prompt instead of under the notifications."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright


def lum(c):
    c = [int(x) / 255 for x in c.replace('rgba(', '').replace('rgb(', '').replace(')', '').split(',')[:3]]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def contrast(a, b):
    la, lb = sorted([lum(a), lum(b)], reverse=True)
    return (la + 0.05) / (lb + 0.05)


async def desktop(b):
    pg = await b.new_page(viewport={'width': 1280, 'height': 720})
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await setup(pg)
    await pg.goto(GAME + '?dev=1')
    await pg.wait_for_timeout(900)
    ev = pg.evaluate
    await ev("__dev.load('pinewood'); closeModal()")
    await pg.wait_for_timeout(500)
    await ev("celClear()")
    await pg.wait_for_timeout(500)

    # ----- banners: hidden while fishing, Enter presses Got it, only the burst blocks tips -----
    await ev("celLevel('fish',2)")
    await pg.wait_for_timeout(300)
    assert await ev("lsnBusy()"), 'the burst holds back first-day tips'
    await ev("S.gear.rod=S.gear.rod||1; startFishing({x:S.px+40,y:S.py,pool:'ocean'}); fishing.phase='bite'; fishPress()")
    await pg.wait_for_timeout(300)
    assert await ev("fishing&&fishing.phase==='game'")
    assert await ev("document.getElementById('cel').style.visibility")=='hidden', 'banner hides over the catch meter'
    p = await ev("document.getElementById('prompt').textContent")
    assert 'Hold E, Space or the mouse' in p, p
    await ev("endFishing()")
    await pg.wait_for_timeout(4500)
    assert await ev("CEL&&CEL.dock&&!CEL.done"), 'banner docked and waiting'
    assert not await ev("lsnBusy()"), 'a docked banner does not hold back tips'
    await pg.keyboard.press('Enter')
    assert await ev("!CEL||CEL.done"), 'Enter presses Got it'
    await pg.wait_for_timeout(400)

    # digits in the title use the round face
    await ev("celClear()")
    await pg.wait_for_timeout(500)
    await ev("celLevel('grow',3)")
    await pg.wait_for_timeout(200)
    r=await ev("(()=>{const e=document.querySelector('#cel .cel-t .cel-n');return e?e.textContent:JSON.stringify([modalOpen,CEL,CEL_Q.length,document.querySelector('#cel .cel-t')&&document.querySelector('#cel .cel-t').innerHTML])})()"); assert r=='3', r
    await ev("celClear()")
    await pg.wait_for_timeout(400)

    # ----- Payday comes before a first-day tip -----
    await ev("paydayQueue('town')")
    assert await ev("paydayWait&&lsnBusy()"), 'tips wait while a Payday is queued'
    await pg.wait_for_timeout(900)
    assert await ev("!paydayWait&&modalOpen"), 'Payday opened'
    await ev("closeModal()")

    # ----- Guide: the real fight keys on a keyboard -----
    g = await ev("GUIDE.find(e=>e[0]==='Fights')[1]")
    for k in ['<kbd>Q</kbd>', '<kbd>Z</kbd>', '<kbd>C</kbd>']:
        assert k in g, k
    assert '<kbd>L</kbd>' not in g and '<kbd>K</kbd>' not in g

    # ----- shop cards: the whole description on hover -----
    await ev("pawnMenu()")
    await pg.wait_for_timeout(300)
    n = await ev("document.querySelectorAll('button.sc[data-tipt]').length")
    assert n >= 5, n
    burner = pg.locator('button.sc[data-tipt]', has_text='Burner phone')
    await burner.hover()
    await pg.wait_for_timeout(200)
    t = await ev("document.getElementById('tip').innerText")
    assert 'Burner phone' in t and await ev("document.getElementById('tip').style.display")=='block', t
    assert 'Bank' in t or len(t) > 60, t  # the part the card cut off ("Adds Bank and Crew...")
    await ev("closeModal()")

    # ----- roulette: no "Spin $0" -----
    await ev("S.chips=5000; tblOpen('rl')")
    await pg.wait_for_timeout(300)
    lab = await ev("[...document.querySelectorAll('#tblbar button.main')].map(b=>b.textContent).join('|')")
    assert 'Spin $0' not in lab and 'Spin' in lab, lab
    await ev("tblClose(false); closeModal()")

    # ----- parchment colours -----
    await ev("AU.set.theme='parchment'; applyTheme()")
    assert await ev("rarText('rare')") != await ev("RAR.rare.c")
    await ev("__dev.load('postgame'); closeModal(); journal('story')")
    await pg.wait_for_timeout(300)
    badge = await ev("(()=>{const e=document.querySelector('.jr-b.info');return [e.textContent,getComputedStyle(e).color]})()")
    assert badge[0] == 'Done', badge
    assert contrast(badge[1], 'rgb(234,208,154)') >= 4.5, badge
    await ev("journal('rewards')")
    await pg.wait_for_timeout(300)
    body = await ev("document.getElementById('body').innerText")
    assert "don't count toward Completion" in body
    await ev("closeModal(); AU.set.theme='noir'; applyTheme()")

    # ----- notifications wait out a cutscene -----
    held = await ev("""(()=>{devQuietUntil=0; const id=Object.keys(CUTS)[0]; csPlay(id); toast('held for later'); const n=[...document.querySelectorAll('#toasts > div')].some(t=>t.textContent.includes('held for later')); csEnd(); const m=[...document.querySelectorAll('#toasts > div')].some(t=>t.textContent.includes('held for later')); return [n,m]})()""")
    assert held == [False, True], held

    # ----- a pet's big find waits for an open menu -----
    await ev("closeModal(); openModal('x','y',[]); flashFind('LEGENDARY','x','#fff')")
    assert await ev("!document.querySelector('.findflash')"), 'flash waits behind the menu'
    await ev("closeModal()")
    # the flash re-checks every 500 ms and lasts 1.6 s, so wait for it rather than sleep a fixed time
    await pg.wait_for_function("!!document.querySelector('.findflash')", timeout=3000)

    assert errs == [], errs
    await pg.close()


async def phone(b, theme):
    ctx = await b.new_context(viewport={'width': 568, 'height': 320}, has_touch=True)
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await setup(pg)
    await pg.goto(GAME + '?dev=1&touch=1')
    await pg.wait_for_timeout(900)
    ev = pg.evaluate
    await ev(f"AU.set.theme='{theme}'; applyTheme(); __dev.load('pinewood'); closeModal()")
    await pg.wait_for_timeout(500)
    await ev("celClear()")
    await pg.wait_for_timeout(500)
    box = lambda s: ev(f"(()=>{{const r=document.querySelector('{s}').getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}})()")
    hit = lambda a, c: a[0] < c[2] and c[0] < a[2] and a[1] < c[3] and c[1] < a[3]

    # ----- hotbar: two rows in both themes -----
    hb = await box('#hotbar')
    assert hb[3] - hb[1] < 100, ('hotbar wraps to 3 rows', theme, hb)

    # ----- docked banner: a slim strip clear of the buttons and hotbar -----
    await ev("celLevel('fish',2)")
    await pg.wait_for_timeout(4800)
    assert await ev("CEL&&CEL.dock")
    c = await box('#cel .cel-in')
    assert c[3] - c[1] <= 56, ('docked strip too tall', c)
    for s in ['#tBtns', '#hotbar', '#tStick']:
        assert not hit(c, await box(s)), (s, c)
    await ev("celClear()")
    await pg.wait_for_timeout(400)

    # ----- Guide: touch words, no key lists turned to nonsense -----
    await ev("guideModal(); document.querySelectorAll('.guide details').forEach(d=>d.open=true)")
    t = await ev("document.querySelector('.guide').innerText")
    for bad in ['Journal jab', 'Use, Use', 'hotbar slot 1–', 'Shift', 'number keys', 'or the mouse']:
        assert bad not in t, (bad, theme)
    for good in ['Joystick', 'HEAD JAB', 'hold Reel']:
        assert good in t, good
    await ev("closeModal()")
    assert await ev("tw('<kbd>J</kbd> jab')") == '<kbd>J</kbd> jab'
    assert 'Menu' in await ev("tw('press J')")

    # ----- craps and roulette: the felt gets the width, the rail fits -----
    for k in ['cr', 'rl']:
        await ev(f"S.chips=5000; tblOpen('{k}')")
        await pg.wait_for_timeout(300)
        w = await ev("document.getElementById('tblc').getBoundingClientRect().width")
        assert w > 420, (k, w)
        fit = await ev("(()=>{const b=document.getElementById('tblbar');return [b.scrollHeight,b.clientHeight]})()")
        assert fit[0] <= fit[1] + 1, (k, 'rail scrolls', fit)
        assert await ev("getComputedStyle(document.querySelector('#tblbar button.main:not(.tchip)')).display") != 'none'
        await pg.tap('#tblbar .tmore')
        await pg.wait_for_timeout(150)
        assert await ev("document.getElementById('tbl').classList.contains('rail-open')")
        w2 = await ev("document.getElementById('tblc').getBoundingClientRect().width")
        assert abs(w2 - w) < 1, 'the felt stays put when the panel slides open'
        await pg.tap('#tblbar .tmore')
        await ev("tblClose(false); closeModal()")

    # ----- tap targets and the hold-to-read shop hint -----
    await ev("pawnMenu()")
    await pg.wait_for_timeout(200)
    assert 'Hold an item' in await ev("document.querySelector('.shop-cash').innerText")
    await ev("closeModal(); openModal('t','<button class=\"mini\">x</button>',[])")
    assert await ev("document.querySelector('#body button.mini').getBoundingClientRect().height") >= 36
    await ev("closeModal()")

    # ----- fishing hint under the status strip, not under the stick -----
    await ev("S.gear.rod=S.gear.rod||1; startFishing({x:S.px+40,y:S.py,pool:'ocean'}); fishing.phase='bite'; fishPress()")
    await pg.wait_for_timeout(400)
    pr = await box('#prompt')
    assert not hit(pr, await box('#tStick')), ('fishing hint under the stick', pr)
    await ev("endFishing()")

    assert errs == [], errs
    await ctx.close()


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await desktop(b)
        for th in ['parchment', 'noir']:
            await phone(b, th)
        await b.close()
    print('ok')


asyncio.run(main())
