"""Casino tables on a phone held sideways (iPhone SE, the smallest, and iPhone 13).
Each table's control column fits without scrolling and talks about taps, not keys or
right-clicks. Roulette: a tap places a chip, holding takes one back, and sliding a finger
names the bet under it in big letters and places it where the finger lifts. Craps: a tap
on the pass line bets, and Pull all returns every bet but the contract bets. Blackjack and slots play a round by tapping."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
SHOTS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots')
async def check(p,dev):
    b=await p.chromium.launch()
    ctx=await b.new_context(**p.devices[dev]); pg=await ctx.new_page()
    errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
    await setup(pg); await pg.goto(GAME+'?touch=1'); await pg.wait_for_timeout(900)
    ev=pg.evaluate; g='window.__g'; tag=dev.replace(' ','_')
    await ev("document.getElementById('btnNew').click()"); await pg.wait_for_timeout(600)
    await ev(f"{g}.csEnd();{g}.closeModal();{g}.S.chips=5000;document.getElementById('toasts').style.display='none'")
    cdp=await ctx.new_cdp_session(pg)
    async def touch(kind,pts=None):
        await cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':pts or []})
    async def canvas():
        return await ev("(()=>{const r=document.getElementById('tblc').getBoundingClientRect();return [r.left,r.top,r.width/960]})()")
    async def bar_ok(name):
        fit=await ev("(()=>{const b=document.getElementById('tblbar');return [b.scrollHeight,b.clientHeight]})()")
        assert fit[0]<=fit[1]+1, (dev,name,'control column scrolls',fit)
        t=await pg.inner_text('#tblbar')
        for w in ['Space','right-click','Right-click','Click','click']: assert w not in t, (dev,name,w,t)
    tot="Object.values(window.__t.RL.bets).reduce((a,b)=>a+b.amt,0)"

    # roulette
    await ev(f'{g}.casinoRL()'); await pg.wait_for_timeout(500); await bar_ok('roulette')
    c=await canvas(); S=lambda X,Y:(c[0]+X*c[2],c[1]+Y*c[2])
    x,y=S(400+38*3,70+62*3)
    await pg.touchscreen.tap(x,y); await pg.wait_for_timeout(150)
    await pg.touchscreen.tap(x,y); await pg.wait_for_timeout(150)
    assert await ev(tot)==50, await ev(tot)
    await touch('touchStart',[{'x':x,'y':y}]); await pg.wait_for_timeout(700); await touch('touchEnd'); await pg.wait_for_timeout(300)
    assert await ev(tot)==25, ('hold should take a chip back',await ev(tot))
    # slide from one number to another: named while down, placed where it lifts
    a=S(400+38*1.5+38*2,70+31); z=S(400+38*1.5+38*8,70+31)
    await touch('touchStart',[{'x':a[0],'y':a[1]}]); await pg.wait_for_timeout(100)
    for i in range(1,9):
        await touch('touchMove',[{'x':a[0]+(z[0]-a[0])*i/8,'y':a[1]}]); await pg.wait_for_timeout(30)
    assert await ev("window.__t.TB.aim===true&&!!window.__t.TB.mouse"), 'no aim while the finger is down'
    await pg.screenshot(path=os.path.join(SHOTS,f'casino_phone_{tag}_aim.png'))
    want=await ev("(()=>{const m=window.__t.TB.mouse;return window.__t.rlBetAt(m[0],m[1]).k})()")
    await touch('touchEnd'); await pg.wait_for_timeout(400)
    bets=await ev("JSON.stringify(Object.fromEntries(Object.entries(window.__t.RL.bets).map(([k,v])=>[k,v.amt])))")
    assert f'"{want}":25' in bets and await ev(tot)==50, ('slide should bet once where it lifts',want,bets)
    assert await ev("!window.__t.TB.aim&&!window.__t.TB.mouse"), 'aim label stuck after lifting'
    await pg.tap('#tblbar button.main'); await pg.wait_for_timeout(9000); await bar_ok('roulette after spin')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)

    # craps: tap the pass line, roll
    await ev(f'{g}.casinoCR()'); await pg.wait_for_timeout(500); await bar_ok('craps')
    c=await canvas(); await pg.touchscreen.tap(c[0]+700*c[2],c[1]+275*c[2]); await pg.wait_for_timeout(200)
    assert await ev("window.__t.CR.pass")>0, 'tap on the pass line should bet' 
    await pg.tap('#tblbar button.main'); await pg.wait_for_timeout(2500); await bar_ok('craps after roll')
    # pull all bets down: everything returns except contract bets (pass after a point, travelled come bets)
    before=await ev(f"{g}.S.chips")
    await ev("(()=>{const C=window.__t.CR;C.point=6;C.pass=25;C.comeP={8:10};C.odds=50;C.come=5;C.field=5;C.place={5:10,9:10};C.props={any7:5};C.hard={h6:5};C.fire=5;C.shooter.rolls=3})()")
    await ev("window.__t.crPullAll()")
    left=await ev("(()=>{const C=window.__t.CR;return [C.pass,C.comeP[8],C.odds,C.come,C.field,Object.keys(C.place).length,Object.keys(C.props).length,Object.keys(C.hard).length,C.fire]})()")
    assert left==[25,10,0,0,0,0,0,0,5], ('pull all left the wrong bets up',left)
    assert await ev(f"{g}.S.chips")==before+90, 'pulled bets should come back as chips'
    await bar_ok('craps after pull all')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)

    # blackjack: bet a spot, deal, stand
    await ev(f'{g}.casino()'); await pg.wait_for_timeout(500); await bar_ok('blackjack')
    c=await canvas(); await pg.touchscreen.tap(c[0]+480*c[2],c[1]+492*c[2]); await pg.wait_for_timeout(200)
    await pg.tap('#tblbar button.main'); await pg.wait_for_timeout(2500); await bar_ok('blackjack dealt')
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)

    # slots: spin
    await ev(f'{g}.casinoSL()'); await pg.wait_for_timeout(500); await bar_ok('slots')
    await pg.tap('#tblbar button.main'); await pg.wait_for_timeout(3000)
    await bar_ok('slots after spin')
    await pg.screenshot(path=os.path.join(SHOTS,f'casino_phone_{tag}_slots.png'))
    assert errs==[], errs
    await b.close()
async def main():
    os.makedirs(SHOTS,exist_ok=True)
    async with async_playwright() as p:
        for d in ['iPhone SE landscape','iPhone 13 landscape']: await check(p,d)
    print('ok')
asyncio.run(main())
