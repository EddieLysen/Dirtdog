"""Casino menu: the floor of table cards (cage first and full width, then the seven games and a closed Pai Gow),
number keys pick cards then Leave, the cage's washing meters, buying chips from the cage's chip cards, and the
phone-landscape layout keeping every card inside the menu. Classic slots fits the menu, and each table gets
its own felt and chip-shaped bet buttons."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def desktop(p):
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
    await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
    g='window.__g'; S=g+'.S'; ev=pg.evaluate
    await ev("document.getElementById('toasts').style.display='none'")
    await ev(f"{S}.dirty=5000;{S}.clean=300;{S}.chips=0;{S}.today.cageDirty=0;{S}.today.dirtyChips=0;{S}.today.wagered=0")
    await ev("casinoMenu()"); await pg.wait_for_timeout(200)
    assert await ev("document.getElementById('modal').classList.contains('casm')")
    names=await pg.locator('#body .ct .ct-t > b').all_inner_texts()
    assert names==['Cashier cage','Blackjack','Roulette','Crapless craps','Tidewater Riches','Classic slots','Dirt Dog Link','Pai Gow'], names
    assert await pg.locator('#body .ct img.ic').count()==8
    assert await ev("document.querySelector('#body .ct-pg').disabled")
    # the cage card spans the floor; the game cards sit three across under it
    w=lambda s: ev(f"document.querySelector('{s}').getBoundingClientRect().width")
    assert await w('#body .ct-cage')>2.5*await w('#body .ct-bj')
    assert 'Jackpot $25,000' in await pg.inner_text('#body .ct-sl')
    assert [k.strip() for k in await pg.locator('#body .ct-k').all_inner_texts()]==[str(i) for i in range(1,9)]
    assert (await pg.inner_text('#foot button')).startswith('9.')
    await pg.screenshot(path='casino_floor.png')
    # 2 opens blackjack; leaving the table comes back to the floor
    await pg.keyboard.press('2'); await pg.wait_for_timeout(300)
    assert await ev("document.getElementById('tbl').style.display")=='flex'
    await ev("tblClose()"); await pg.wait_for_timeout(200)
    assert await pg.locator('#body .ct').count()==8
    # 1 opens the cage: chip cards buy, the meter fills, Back returns
    await pg.keyboard.press('1'); await pg.wait_for_timeout(200)
    assert await pg.inner_text('#mt')=='Cashier cage'
    assert await pg.locator('#body .chipb').count()==4
    await pg.locator('#body .chipb',has_text='200').click(); await pg.wait_for_timeout(150)
    assert await ev(f"{S}.chips")==200 and await ev(f"{S}.dirty")==4800
    assert '$200 /' in await pg.inner_text('#body .cage-ms')
    await pg.keyboard.press('4'); await pg.wait_for_timeout(150)   # $100 clean
    assert await ev(f"{S}.chips")==300 and await ev(f"{S}.clean")==200
    await ev(f"{S}.dirty=10"); await ev("cageMenu()"); await pg.wait_for_timeout(100)
    assert await ev("[...document.querySelectorAll('#body .chipb')].slice(0,3).every(b=>b.disabled)")
    await pg.screenshot(path='casino_cage.png')
    await pg.click("#foot button:has-text('Back')"); await pg.wait_for_timeout(150)
    assert await pg.inner_text('#mt')=='Tidewater Casino'
    assert '$300 in chips' in await pg.inner_text('#body .ct-cage')
    await pg.keyboard.press('9'); await pg.wait_for_timeout(150)
    assert await ev("document.getElementById('modal').style.display")=='none'
    assert errs==[], errs
    await b.close()
async def phone(p,dev):
    b=await p.chromium.launch(); ctx=await b.new_context(**p.devices[dev]); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
    g='window.__g'; ev=pg.evaluate
    await ev("document.getElementById('btnNew').click()"); await pg.wait_for_timeout(600)
    await ev(f'{g}.csEnd();{g}.closeModal()'); await pg.wait_for_timeout(300)
    inside="""(()=>{const bx=document.getElementById('box').getBoundingClientRect();
      return [...document.querySelectorAll('#body .ct')].every(e=>{const r=e.getBoundingClientRect();return r.left>=bx.left&&r.right<=bx.right})})()"""
    for menu in ['casinoMenu()','cageMenu()']:
        await ev(menu); await pg.wait_for_timeout(250)
        assert await ev(inside), (dev,menu,'card wider than the menu')
        assert await pg.locator('#body .ct-k').count()==0   # no key hints on touch
        assert await ev("document.getElementById('box').scrollWidth<=document.getElementById('box').clientWidth+1")
        await pg.screenshot(path=f"casino_phone_{dev.split()[1]}_{menu[:4]}.png")
    # classic slots: the cabinet and pay table sit side by side inside the menu
    await ev('slView()'); await pg.wait_for_timeout(250)
    assert await ev("document.getElementById('modal').classList.contains('casm')")
    assert await ev("document.getElementById('box').scrollWidth<=document.getElementById('box').clientWidth+1"), (dev,'classic slots too wide')
    # the tables: felt matching the floor card, bet sizes drawn as chips in the felt's colors
    for k,fn in [('bj','casino'),('rl','casinoRL'),('cr','casinoCR'),('sl','casinoSL')]:
        await ev(f'{g}.closeModal();{g}.{fn}()'); await pg.wait_for_timeout(300)
        assert await ev("document.getElementById('tbl').dataset.k")==k
        chips=await ev("[...document.querySelectorAll('#tblbar .tchip')].map(e=>e.style.getPropertyValue('--chip'))")
        assert (len(chips)>=4)==(k!='sl'), (k,chips)
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(250)
    assert errs==[], errs
    await b.close()
async def main():
    async with async_playwright() as p:
        await desktop(p)
        for d in ['iPhone SE landscape','iPhone 13 landscape']: await phone(p,d)
    print('ok')
asyncio.run(main())
