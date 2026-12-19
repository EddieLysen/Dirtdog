"""Offshore account (Chapter 11): wire dirty cash out, it lands 2 nights later less the fee, buy stock, hold overnight, sell, send home clean under the weekly cap."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none'")
        # locked before Chapter 11: no wire, no phone icon, nothing overnight
        assert await ev("offOpen()") is False
        await ev(f"{S}.dirty=200000"); assert await ev("offWire(5000)") is False and await ev(f"{S}.dirty")==200000
        await ev("offNight()"); assert await ev(f"{S}.off.intro") is False
        # (the offshore account is a section of the Bank app, which needs a Burner phone until then)
        await ev("phoneMenu()"); assert await pg.locator('[data-app=Offshore]').count()==0 and await pg.locator('.ph-ic.lock[data-app=Bank]').count()==1; await ev("phoneExit()")
        # Chapter 11: Rook texts, the Bank app opens with the offshore account in it
        await ev(f"{S}.story.ch=10;{S}.day=1;{S}.min=10*60;offNight()"); assert await ev(f"{S}.off.intro")
        await ev("phoneMenu()"); assert await pg.locator('[data-app=Offshore]').count()==0 and await pg.locator('.ph-ic.lock[data-app=Bank]').count()==0
        await pg.click('[data-app=Bank]'); await pg.wait_for_timeout(150); t=await pg.inner_text('#phScreen')
        assert 'bayside trust' in t.lower() and 'needs a Burner phone' in t and 'Deposit' not in t, t   # no burner: no savings, but the offshore section is there
        await pg.locator('#phScreen button', has_text='Offshore account').click(); await pg.wait_for_timeout(150)
        assert not await ev("phoneOn") and 'Offshore account' in await pg.inner_text('#mt') and 'Wire' in await pg.inner_text('#foot'); await ev(f"{g}.closeModal()")
        # with a Burner phone the same app has savings and the offshore section
        await ev(f"{S}.gear.phone=1;phoneMenu();bankMenu()"); await pg.wait_for_timeout(150); t=await pg.inner_text('#phScreen')
        assert 'Savings' in t and 'Deposit all' in t and 'bayside trust' in t.lower() and 'Offshore account' in t, t
        await ev(f"phoneExit();{S}.gear.phone=0")
        assert await ev("offWire(500)") is False   # under the minimum
        assert await ev("offWire(100000)") and await ev(f"{S}.dirty")==100000
        l0=await ev(f"{S}.stats.laundered||0")
        await ev(f"{S}.day=2;offNight()"); assert await ev(f"{S}.off.cash")==0   # one night is not enough
        await ev(f"{S}.day=3;offNight()")
        assert await ev(f"{S}.off.cash")==95000 and await ev(f"{S}.off.wires.length")==0
        assert await ev(f"{S}.stats.laundered")==l0+100000
        # wired cash can't go straight home, and the Treasury fund isn't offered
        assert await ev("offHome(1000)") is False and await ev(f"{S}.clean")==0
        assert await ev("offTrade('TBIL',10)") is False
        # buy, can't sell the same day, sell next day for clean
        await ev(f"{S}.min=10*60"); p0=await ev(f"{S}.stocks.find(o=>o.s==='PPX').p")
        assert await ev("offTrade('PPX',100)")
        assert abs(await ev(f"{S}.off.cash")-(95000-100*p0))<0.01
        assert await ev("offTrade('PPX',-100)") is False and await ev(f"{S}.off.sh.PPX")==100
        await ev(f"{S}.day=4;{S}.min=10*60;{S}.stocks.find(o=>o.s==='PPX').p={p0}*1.1")
        assert await ev("offTrade('PPX',-100)") and not await ev(f"{S}.off.sh.PPX")
        assert abs(await ev(f"{S}.off.clean")-100*p0*1.1)<0.01
        # market closed: no trading
        await ev(f"{S}.min=20*60"); assert await ev("offTrade('PPX',1)") is False
        # weekly cap: 50k + 10k per Player level
        cap=await ev("offCap()"); assert cap==50000+10000*await ev("lvl('player')")
        await ev(f"{S}.off.clean=200000"); c0=await ev(f"{S}.clean")
        # compare against the cash before the wire: the clock can pay a little in between on a slow machine
        ok=await ev("offHome(1e9)"); got=await ev(f"{S}.clean")-c0; left=await ev("offLeft()")
        assert ok and got==cap and left==0, (ok, got, cap, left, c0)
        assert await ev("offHome(1000)") is False
        await ev(f"{S}.day=8"); assert await ev("offLeft()")==cap   # new week
        # the menus render, in the hub and on their own
        await ev("bizMenu()"); await pg.wait_for_timeout(150)
        assert 'Offshore account' in await pg.inner_text('#body')
        await ev(f"{S}.min=10*60;offMenu()"); await pg.wait_for_timeout(150)
        assert 'Bayside Trust' in await pg.inner_text('#modal'); await pg.screenshot(path='offshore.png')
        await ev("offDetail('GCR')"); await pg.wait_for_timeout(150); assert 'GCR' in await pg.inner_text('#modal')
        # old saves without S.off still load and get an empty account
        await ev(f"delete {S}.off"); assert await ev("off().cash")==0
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
