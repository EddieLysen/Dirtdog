"""Late-chapter businesses (Errands → Businesses): car wash, police scanner, Boardwalk stall, export contracts, the family business and the city's cut."""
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
        buy=lambda t: pg.locator('#body .item', has_text=t).locator('button').click()
        # early on everything is locked and nothing happens overnight
        await ev("bizMenu()"); await pg.wait_for_timeout(150)
        assert (await pg.inner_text('#body')).count('Opens in Chapter')==7 and await pg.locator('#body button').count()==0
        d0=await ev(f"{S}.dirty"); await ev("bizDay()"); assert await ev(f"{S}.dirty")==d0
        # every late chapter advertises its unlock on the payout screen
        assert await ev("[7,8,9,10,11,12].every(i=>STORY[i].perk)")
        # chapter 8: the car wash cleans cash overnight
        await ev(f"{S}.story.ch=7;{S}.clean=30000;{S}.dirty=5000;bizMenu()"); await pg.wait_for_timeout(150)
        await buy('Car Wash'); await pg.wait_for_timeout(150)
        assert await ev(f"{S}.biz.wash") and await ev(f"{S}.clean")==0
        await ev("bizDay()"); assert await ev(f"{S}.dirty")==2000 and await ev(f"{S}.clean")==2640
        # chapter 9: scanner slows suspicion
        await ev(f"{S}.story.ch=8;{S}.dirty=4000;bizMenu()"); await pg.wait_for_timeout(150); await buy('scanner'); await pg.wait_for_timeout(150)
        assert await ev("scannerOn()") and await ev(f"{S}.dirty")==0
        # chapter 10: the stall sells what you stock, 8 a night
        await ev(f"{S}.story.ch=9;{S}.dirty=15000;bizMenu()"); await pg.wait_for_timeout(150); await buy('stall'); await pg.wait_for_timeout(150)
        await ev(f"{g}.addItem('bag_kush',10);bizMenu()"); await pg.wait_for_timeout(150); await buy('stall'); await pg.wait_for_timeout(150)
        assert await ev(f"{S}.biz.stock.bag_kush")==10 and await ev("countItem('bag_kush')")==0
        await ev(f"{S}.biz.wash=false;{S}.dirty=0;bizDay()")
        assert await ev(f"{S}.biz.stock.bag_kush")==2 and await ev(f"{S}.dirty")>8*30*0.85
        # chapter 11: an export contract arrives and pays clean at the airfield
        await ev(f"{S}.story.ch=10;{S}.biz.expLast=-9;{S}.biz.stock={{}};bizDay()")
        E=await ev(f"{S}.biz.exp"); assert E and E['n']>=20 and E['pay']>0, E
        await ev(f"{g}.addItem('{E['item']}',{E['n']});{S}.clean=0;bizMenu()"); await pg.wait_for_timeout(150)
        assert await pg.locator('#body .item', has_text='Export').locator('button').is_disabled()   # not at the airfield
        await ev(f"(()=>{{const d=DIST.mesa;{S}.scene='town';{S}.px=(d.x+d.w/2)*16;{S}.py=(d.y+d.h/2)*16}})();bizMenu()"); await pg.wait_for_timeout(150)
        await pg.screenshot(path='biz_hub.png'); await buy('Export'); await pg.wait_for_timeout(200)
        c=await ev(f"{S}.clean"); assert E['pay']<=c<E['pay']+5000 and await ev(f"{S}.biz.exp") is None, c   # challenge payouts can add a little
        # chapter 12: Nathan names the family business; it pays clean every day
        await ev(f"{S}.story.ch=11;{S}.clean=40000;{S}.flags.metFamily=true;bizMenu()"); await pg.wait_for_timeout(150); await buy('family business'); await pg.wait_for_timeout(250)
        assert 'What do we call it' in await pg.inner_text('#modal'); await pg.screenshot(path='biz_name.png')
        await pg.keyboard.press('1'); await pg.wait_for_timeout(250)
        r=await ev(f"[{S}.biz.fam,{S}.clean]"); assert r[0]=="Nathan's Bait & Tackle" and r[1]<5000, r   # challenge payouts can add a little
        c0=await ev(f"{S}.clean"); await ev(f"{S}.biz.expLast={S}.day;bizDay()"); assert await ev(f"{S}.clean")==c0+500
        # chapter 13: the city's cut
        await ev(f"{S}.story.ch=12;{S}.dirty=0;{S}.visited={{down:true,flats:true,harbor:true}};bizDay()")
        assert await ev(f"{S}.dirty")==1200
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
