"""Dirt Dog Link slot: opens from the casino floor, a paid spin takes the bet and grows the progressives, the
simulated payback stays in the house's range, Hold & Spin locks coins and pays them (and the GRAND for all 15),
jackpots scale with the bet, you can't walk away mid-feature, and the bar fits a phone in landscape."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def desktop(p):
    b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
    await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
    S='window.__g.S'; ev=pg.evaluate; DL='window.__t.DL'
    await ev(f"document.getElementById('toasts').style.display='none';{S}.chips=20000")
    assert await ev(f"JSON.stringify({S}.ddl)")=='{"major":50000,"grand":250000}'
    # the floor card opens the machine
    await ev("casinoMenu()"); await pg.wait_for_timeout(200)
    assert 'Grand $250,000' in await pg.inner_text('#body .ct-dl')
    await pg.click('#body .ct-dl'); await pg.wait_for_timeout(400)
    assert await ev("window.__t.TB.kind")=='dl'
    await pg.screenshot(path='dl_idle.png')
    # a paid spin: the bet comes off, the progressives grow, the reels settle
    await pg.keyboard.press('ArrowUp')
    assert await ev("dlBet()")==50
    await pg.keyboard.press(' '); await pg.wait_for_timeout(100)
    assert await ev(f"!!{DL}.spin") and await ev(f"{S}.today.wagered")==50
    assert await ev(f"{S}.ddl.major")==50005
    await pg.wait_for_timeout(1900)
    assert await ev(f"!{DL}.spin")
    # payback over many simulated spins sits around 90%, Hold & Spin about 1 in 165
    r=await ev("dlSim(200000)")
    assert 0.84<r['rtp']<0.97, r
    assert 1/240<r['hs']<1/110, r
    assert 1/300<r['fg']<1/130, r
    # MINI/MINOR are fixed multiples; MAJOR/GRAND pay the bet's share of the max-bet meter
    assert await ev("dlCoinAmt('minor',100,{})")==2500
    assert await ev("dlCoinAmt('major',100,{major:50000})")==10000
    # a Hold & Spin that lands waits for the player's tap before it plays
    await ev(f"{DL}.auto=true")
    await ev(f"""(()=>{{const D={DL};const g=[['paw','paw','A'],['paw','K','Q'],['paw','J','T'],['paw','A','K'],['paw','Q','J']];
      const v=g.map(c=>c.map(k=>k==='paw'?1:null));D.spin={{t0:0,g,vals:v,free:false,bet:25,stops:[0,0,0,0,0]}};dlResolve()}})()""")
    assert await ev(f"{DL}.hs && {DL}.hs.go===false") and await ev(f"{DL}.auto")==False
    await pg.wait_for_timeout(1600)
    assert await ev(f"!{DL}.hs.spin && {DL}.hs.left===3"), 'bonus started on its own'
    assert 'Start Hold & Spin' in await pg.inner_text('#tblbar')
    await pg.screenshot(path='dl_hs_ready.png')
    await pg.keyboard.press(' '); await pg.wait_for_timeout(200)
    assert await ev(f"!!{DL}.hs.spin")
    for _ in range(80):
        if await ev(f"!{DL}.hs"): break
        await pg.wait_for_timeout(500)
    await pg.wait_for_timeout(3300)
    # let the bonus finish paying out before the next spin is staged (a fixed wait was not always enough)
    await pg.wait_for_function(f"!{DL}.hs && !{DL}.spin", timeout=20000); await pg.wait_for_timeout(600)
    # three bowls: free games wait for a tap, then play themselves
    await ev(f"""(()=>{{const D={DL};const g=[['A','K','Q'],['bowl','K','Q'],['J','bowl','T'],['A','Q','bowl'],['K','J','T']];
      D.spin={{t0:0,g,vals:g.map(c=>c.map(()=>null)),free:false,bet:25,stops:[0,0,0,0,0]}};dlResolve()}})()""")
    await pg.wait_for_function(f"{DL}.fsReady && {DL}.fs===6", timeout=20000)
    await pg.wait_for_timeout(1500)
    assert await ev(f"{DL}.fs===6 && !{DL}.spin"), 'free games started on their own'
    assert 'Start free games' in await pg.inner_text('#tblbar')
    await pg.keyboard.press(' '); await pg.wait_for_timeout(200)
    assert await ev(f"!{DL}.fsReady && {DL}.fs===5")
    for _ in range(150):   # free games can retrigger, and the checks machine is slow
        if await ev(f"{DL}.fs===0 && !{DL}.spin && !{DL}.hs"): break
        # a Hold & Spin landed during the free games waits for a tap, like any other
        if await ev("dlReady()"): await pg.keyboard.press(' ')
        await pg.wait_for_timeout(500)
    assert await ev(f"{DL}.fs===0")
    await pg.wait_for_timeout(3000)
    # auto spin is a switch: on until turned off
    w0=await ev(f"{S}.today.wagered")
    await pg.keyboard.press('a')
    # two auto spins take about 5 s, longer on a busy checks machine: wait for the bets, not a fixed time
    for _ in range(40):
        await pg.wait_for_timeout(500)
        if await ev(f"{S}.today.wagered")-w0>=2*25 or await ev(f"!!{DL}.hs || {DL}.fsReady || !!{DL}.celebrate"): break
    assert await ev(f"{DL}.auto") or await ev(f"!!{DL}.hs || {DL}.fsReady || !!{DL}.celebrate")
    assert await ev(f"{S}.today.wagered")-w0>=2*25 or await ev(f"!!{DL}.hs || {DL}.fsReady || !!{DL}.celebrate")
    assert 'Auto: On' in await pg.inner_text('#tblbar') or not await ev(f"{DL}.auto")
    await pg.keyboard.press('a'); await pg.wait_for_timeout(100)
    assert await ev(f"{DL}.auto")==False
    for _ in range(40):
        if await ev(f"!{DL}.spin"): break
        await pg.wait_for_timeout(250)
    if await ev(f"!!{DL}.hs"): await ev(f"{DL}.hs.go=true;dlHsEnd()")
    if await ev(f"{DL}.fsReady"): await ev(f"{DL}.fsReady=false;{DL}.fs=0;{DL}.fsTot=0")
    await pg.wait_for_timeout(3300)
    # Hold & Spin with six coins: respins run on their own, then the coins pay
    await ev(f"""(()=>{{const D={DL};D.bi=0;const c=Array(15).fill(null);[0,2,4,7,9,13].forEach(i=>c[i]={{v:2}});
      D.hs={{cells:c,left:3,bet:25,spin:null,free:false,go:true}};window._c0={S}.chips;dlHsSpin()}})()""")
    await pg.wait_for_timeout(300)
    assert await ev(f"!!{DL}.hs.spin")
    await pg.screenshot(path='dl_hold_spin.png')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
    assert await ev("window.__t.TB && window.__t.TB.kind")=='dl', 'left mid-feature'
    for _ in range(80):
        if await ev(f"!{DL}.hs"): break
        await pg.wait_for_timeout(500)
    assert await ev(f"!{DL}.hs")
    assert await ev(f"{S}.chips-window._c0")>=6*2*25
    assert 'Hold & Spin paid' in await ev(f"{DL}.msg")
    await pg.wait_for_timeout(3300)
    # all 15 filled: every coin plus the GRAND, and the GRAND meter resets
    j0=await ev(f"{S}.stats.jackpots")
    await ev(f"{S}.ddl.grand=300000;window._c0={S}.chips;{DL}.hs={{cells:Array.from({{length:15}},()=>({{v:1}})),left:2,bet:25,spin:null,free:false}};dlHsEnd()")
    assert await ev(f"{S}.chips-window._c0")==15*25+300000*25//500
    assert await ev(f"{S}.ddl.grand")==250000 and await ev(f"{S}.stats.jackpots")==j0+1
    assert await ev(f"{DL}.celebrate.kind")=='GRAND'
    await pg.wait_for_timeout(500); await pg.screenshot(path='dl_grand.png')
    await pg.wait_for_timeout(3000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    assert await ev("!window.__t.TB")
    assert errs==[], errs
    await b.close()
async def phone(p,dev):
    b=await p.chromium.launch(); ctx=await b.new_context(**p.devices[dev]); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
    g='window.__g'; ev=pg.evaluate
    await ev("document.getElementById('btnNew').click()"); await pg.wait_for_timeout(600)
    await ev(f'{g}.csEnd();{g}.closeModal();{g}.S.chips=5000'); await pg.wait_for_timeout(300)
    await ev(f'{g}.casinoDL()'); await pg.wait_for_timeout(500)
    assert await ev("(()=>{const e=document.getElementById('tblbar');return e.scrollWidth<=e.clientWidth+1})()"), 'bar overflows'
    assert await ev("[...document.querySelectorAll('#tblbar button')].every(b=>{const r=b.getBoundingClientRect();return r.right<=innerWidth+1&&r.bottom<=innerHeight+1})")
    await pg.locator('#tblbar button.main').click(); await pg.wait_for_timeout(2000)
    assert await ev(f"{g}.S.today.wagered")==25
    await pg.screenshot(path=f"dl_phone_{dev.split()[1]}.png")
    assert errs==[], errs
    await b.close()
async def main():
    async with async_playwright() as p:
        await desktop(p)
        for d in ['iPhone SE landscape','iPhone 13 landscape']: await phone(p,d)
    print('ok')
asyncio.run(main())
