"""Phone held sideways (iPhone SE and iPhone 13): the arcade has tap controls and a Quit button,
fights have a Run button and no keyboard line, the character creator shows its choices on the
first screen, all 12 hotbar slots show between the stick and Use, every phone app fits the phone,
the map key sits beside the map, menu notifications stay in the title bar, and the fishing meter
stays clear of the status strip and the buttons."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

RECT = "(s)=>{const e=typeof s==='string'?document.querySelector(s):s;const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]}"
ALL = "(s)=>[...document.querySelectorAll(s)].map(e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]})"


def inside(a, b, pad=1):
    return a[0] >= b[0] - pad and a[1] >= b[1] - pad and a[2] <= b[2] + pad and a[3] <= b[3] + pad


def apart(a, b):
    return a[2] <= b[0] or b[2] <= a[0] or a[3] <= b[1] or b[3] <= a[1]


async def check(p, dev):
    b = await p.chromium.launch()
    ctx = await b.new_context(**p.devices[dev])
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await setup(pg)
    await pg.goto(GAME)
    await pg.wait_for_function('window.__g&&document.getElementById("btnNew")')
    await pg.wait_for_timeout(300)
    ev = pg.evaluate
    vw, vh = await ev('innerWidth'), await ev('innerHeight')
    await ev("document.getElementById('btnNew').click()")
    await pg.wait_for_function('window.__g.S&&window.__g.S.day>=1')
    await pg.wait_for_timeout(1200)  # let the new-game popups open first
    # character creator: Man/Woman and the first quick looks show without scrolling
    await ev('__g.csEnd();__g.closeModal();__g.creator(true)')
    await pg.wait_for_selector('.cre-opts .cre-pre')
    cre = await ev(RECT, '.cre-opts .cre-pre')
    assert cre[3] <= vh - 60 and cre[0] > 0, (dev, 'creator choices below the fold', cre, vh)
    await ev('__g.closeModal()')
    await pg.wait_for_timeout(400)
    # hotbar: all 12 slots on screen, between the stick and Use
    slots = await ev(ALL, '#hotbar .slot')
    st, use = await ev(RECT, '#tStick'), await ev(RECT, '#tUse')
    assert len(slots) == 12
    for s in slots:
        assert inside(s, [st[2], 0, use[0], vh]), (dev, 'hotbar slot hidden or under a control', s, st, use)
    # phone apps all inside the phone screen
    await ev('__g.phoneMenu()')
    await pg.wait_for_selector('.ph-grid .ph-ic')
    await pg.wait_for_timeout(400)
    scr = await ev(RECT, '.ph-scr')
    for r in await ev(ALL, '.ph-grid .ph-ic'):
        assert inside(r, scr), (dev, 'phone app clipped', r, scr)
    # map: the key beside the map, all on the first screen
    await ev('__g.closeModal();worldMap()')
    await pg.wait_for_selector('.wm-key span')
    await pg.wait_for_timeout(300)
    for r in await ev(ALL, '.wm-key span'):
        assert r[3] <= vh - 50, (dev, 'map key cut off', r)
    # notification in a menu stays in the title bar, clear of the title and the ×
    await ev("__g.closeModal();booneMenu();toast('Fifth Street')")
    await pg.wait_for_selector('#toasts .toast')
    await pg.wait_for_function("[...document.querySelectorAll('#toasts .toast')].every(e=>e.getAnimations().every(a=>a.playState!=='running'))", timeout=3000)
    t, mt, x = (await ev(ALL, '#toasts .toast'))[-1], await ev(RECT, '#mt'), await ev(RECT, '#tClose')
    assert t[1] >= mt[1] and t[3] <= mt[3] and t[2] <= x[0], (dev, 'menu notification outside the title bar', t, mt, x)
    # fight: tap buttons include Run, no keyboard line
    await ev("__g.closeModal();window.__brawlTest=true;__g.fight({name:'Mugger',diff:0.15,line:'x',rob:true},r=>window.__res=r)")
    await pg.wait_for_timeout(300)
    assert 'Esc' not in await pg.inner_text('#body')
    await pg.click('#foot button >> nth=0')
    await pg.wait_for_function('window.__g.PO')
    run = pg.locator('#brw .porun')
    assert await run.is_visible()
    assert await ev("document.getElementById('brh').textContent") == ''
    for r in await ev(ALL, '#brw .pob button'):
        assert inside(r, [0, 0, vw, vh]), (dev, 'fight button off screen', r)
    await ev("window.__g.PO.freeze=99")
    await ev("Math.random=()=>0")
    await ev("document.querySelector('#brw .porun').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
    assert await ev("window.__g.PO.res") == 'ran'
    await ev("window.__g.poEnd()")
    await pg.wait_for_timeout(200)
    # arcade: tap arrows steer, Quit leaves, the game closes
    await ev("__g.closeModal();__g.S.dirty=50;__g.arcadePlay('maze')")
    await pg.wait_for_timeout(200)
    assert 'WASD' not in await pg.inner_text('#body')
    await pg.click("#foot button:has-text('Insert')")
    await pg.wait_for_timeout(300)
    for r in await ev(ALL, '#arc button'):
        assert inside(r, [0, 0, vw, vh]) and r[2] - r[0] >= 40, (dev, 'arcade button off screen or tiny', r)
    cv = await ev(RECT, '#arcc')
    assert inside(cv, [0, 0, vw, vh]), (dev, 'arcade screen off the phone', cv)
    await ev("document.querySelector('#arc [data-d=l]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
    assert await ev('window.__g.ARC.mz.want') == 'l'
    await pg.click("#arc [data-a=quit]")
    await pg.wait_for_timeout(200)
    assert await ev("getComputedStyle(document.getElementById('arc')).display") == 'none'
    assert await ev('!window.__g.ARC')
    # star swarm: Fire held down fires
    await ev("__g.arcadePlay('swarm')")
    await pg.click("#foot button:has-text('Insert')")
    await pg.wait_for_timeout(200)
    await ev("document.querySelector('#arc .fire').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
    assert await ev("window.__g.ARC.keys[' ']") is True
    await ev("document.querySelector('#arc .fire').dispatchEvent(new PointerEvent('pointerup',{bubbles:true}))")
    assert await ev("window.__g.ARC.keys[' ']") is False
    await pg.click("#arc [data-a=quit]")
    await pg.wait_for_timeout(200)
    # fishing: the meter sits below the status strip; the hotbar and the New item card step aside
    await ev("__g.S.energy=100;addItem('rod',1);__g.S.px=40*16;__g.S.py=58*16;__g.startFishing({x:__g.S.px,y:__g.S.py+40,pool:'ocean'});__g.fishing.t=0.05")
    await pg.wait_for_function("__g.fishing&&__g.fishing.phase==='bite'", timeout=8000)
    await ev('__g.fishPress()')
    await pg.wait_for_function("__g.fishing&&__g.fishing.phase==='game'", timeout=8000)
    await pg.wait_for_timeout(150)
    assert await ev("getComputedStyle(document.getElementById('hotbar')).visibility") == 'hidden'
    assert 'Reel' in await pg.inner_text('#prompt')
    await pg.screenshot(path=f'phone_fix_fish_{dev.split()[1]}.png')
    assert errs == [], errs
    await b.close()


async def main():
    async with async_playwright() as p:
        await asyncio.gather(check(p, 'iPhone SE landscape'), check(p, 'iPhone 13 landscape'))


asyncio.run(main())
