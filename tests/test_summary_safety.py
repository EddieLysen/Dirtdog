"""Bedtime summary (income by source, net, net worth, what's coming up) and the safety nets: the court leaves you $150, crew cover two bad days, day labor when nearly broke."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(700)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none'")
        # the ledger collects named sources through the day
        await pg.wait_for_function('window.__g.S.dlog&&window.__g.S.dlog.led',timeout=8000)
        await ev("led('sales',300);led('jobs',120);led('crew',-80);led('rent',-200)")
        await ev(f"{S}.pin={{k:'prop',id:'apt',lv:0,ready:false}};{S}.courtDebt=400")
        await ev(f"paydayModal({{day:3,dirty:260,clean:-150,sold:9,fished:0,xp:40,ach:0,bs:null,led:{{...{S}.dlog.led}}}})"); await pg.wait_for_timeout(200)
        t=await pg.inner_text('#body')
        for w in ['Street sales','Jobs and orders','Crew','Rent','Everything else','Net for the day','+$110','Net worth',"Michael's Apartments",'Court debt: $400']: assert w in t, (w,t)
        assert '-$30' in t   # 110 net - (300+120-80-200) = -30 unexplained
        await pg.screenshot(path='summary.png'); await ev(f"{g}.closeModal()")
        # the court takes a quarter, never your last $150, only what is left grows, and the debt doesn't grow when it can't collect
        await ev(f"{S}.courtDebt=1000;{S}.clean=1000;{S}.dirty=0;debtDay()")
        assert await ev(f"{S}.clean")==750 and abs(await ev(f"{S}.courtDebt")-765)<0.01
        await ev(f"{S}.courtDebt=1000;{S}.clean=160;{S}.dirty=0;debtDay()")
        assert await ev(f"{S}.clean")==150 and abs(await ev(f"{S}.courtDebt")-1009.8)<0.01
        await ev(f"{S}.courtDebt=1000;{S}.clean=90;{S}.dirty=0;debtDay()")
        assert await ev(f"{S}.clean")==90 and await ev(f"{S}.courtDebt")==1000
        # unpaid crew: two cheap days, then it costs
        await ev(f"{S}.courtDebt=0;{S}.crew=[{{name:'T',role:'lookout',wage:40,loyal:60,where:'alley'}}];{S}.clean=0;{S}.dirty=0")
        seq=[]
        for i in range(3): await ev("crewDay()"); seq.append(await ev(f"{S}.crew[0].loyal"))
        assert seq==[55,50,35], seq
        await ev(f"{S}.dirty=500;crewDay()"); assert await ev(f"{S}.crew[0].iou")==0
        # day labor shows only when nearly broke, pays clean once a day
        await ev(f"{S}.crew=[];{S}.dirty=20;{S}.clean=0;{S}.min=10*60;{S}.energy=100;errandsApp()"); await pg.wait_for_timeout(150)
        assert 'Day labor' in await pg.inner_text('#body')
        await ev("laborMenu()"); await pg.wait_for_timeout(150); await pg.locator('#foot button', has_text='Work the shift').click(); await pg.wait_for_timeout(150)
        assert await ev(f"{S}.clean")==90 and 14*60<=await ev(f"{S}.min")<14*60+15 and 60<await ev(f"{S}.energy")<=70
        await ev("laborMenu()"); await pg.wait_for_timeout(150); assert await pg.locator('#foot button', has_text='Already worked').is_disabled(); await ev(f"{g}.closeModal()")
        await ev(f"{S}.clean=5000;errandsApp()"); await pg.wait_for_timeout(150); assert 'Day labor' not in await pg.inner_text('#body')
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
