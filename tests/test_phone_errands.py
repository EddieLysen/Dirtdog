"""Phone Errands app: bills, contacts (text a regular), rideshare, crew drops and pickups, stash overview."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        await ev(f"{S}.dirty=5000;{S}.clean=2000;{S}.flags.metFamily=true")
        # the app is on the phone
        await ev(f"{g}.phoneMenu()"); await pg.wait_for_timeout(300)
        assert await pg.locator("text=Errands").count()>=1
        await pg.screenshot(path='errands_phone.png')
        await ev(f"{g}.closeModal();window.phoneExit&&phoneExit()")
        await ev(f"{g}.errandsApp()"); await pg.wait_for_timeout(150)
        assert await pg.locator('#body .item').count()==6
        # bills: Jess and court debt
        await ev(f"{S}.family.owed=300;{S}.family.due={S}.day+2;{S}.courtDebt=400;{g}.billsMenu()"); await pg.wait_for_timeout(100)
        await pg.click("#body button:has-text('Pay $300')"); await pg.wait_for_timeout(100)
        await pg.click("#body button:has-text('Pay $400')"); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.family.owed")==0 and await ev(f"{S}.courtDebt")==0
        l0=await ev(f"{S}.home.love"); await pg.click("#body button:has-text('Pay $200')"); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.home.love")>l0 and await ev(f"{S}.clean")==1800
        # contacts: a 3-star regular comes when texted, once a day
        await ev(f"{g}.closeModal();{S}.scene='town';{S}.px=30*16;{S}.py=22*16;npcs.length=0")
        rid=await ev(f"(()=>{{const id={g}.regPick('down');{S}.regs[id].deals=9;return id}})()")
        await ev(f"{g}.contactsMenu()"); await pg.wait_for_timeout(100)
        await pg.screenshot(path='errands_contacts.png')
        await pg.click("#body button:has-text('Text')"); await pg.wait_for_timeout(100)
        assert await ev(f"npcs.some(n=>n.type==='buyer'&&n.reg==='{rid}')")
        await ev(f"{g}.contactsMenu()"); assert await pg.locator("#body button:has-text('Text')").is_disabled()
        # rideshare
        await ev(f"{g}.closeModal();{S}.visited.flats=true"); d0=await ev(f"{S}.dirty+{S}.clean"); m0=await ev(f"{S}.min")
        await ev(f"{g}.rideTo('flats')")
        assert await ev(f"districtAt({S}.px,{S}.py).id")=='flats' and await ev(f"{S}.min")-m0>=45 and await ev(f"{S}.stats.rides")==1
        # crew drop: bags go out tonight, cash comes back tomorrow
        await ev(f"{S}.crew=[{{name:'Tino',role:'runner',wage:80,loyal:80}}];{g}.addItem('bag_kush',14);{S}.heat=0")
        await ev(f"Math.random=()=>0.5;{g}.crewDrop({S}.crew[0])")
        assert await ev("countItem('bag_kush')")==4 and await ev(f"{S}.drops.length")==1
        dd=await ev(f"{S}.dirty"); await ev(f"{S}.day++;{g}.dropsMorning()")
        assert await ev(f"{S}.dirty")>dd and await ev(f"{S}.drops.length")==0
        # pickup brings product from a stash
        await ev(f"{S}.chests.alley[0]={{id:'bag_kush',n:7}};{g}.crewPickup({S}.crew[0],'alley','Alley stash')")
        assert await ev("countItem('bag_kush')")==11 and await ev(f"!{S}.chests.alley[0]")
        # stash overview
        await ev(f"{g}.closeModal();{S}.chests.alley[1]={{id:'bag_kush',n:3}};{g}.stashView()"); await pg.wait_for_timeout(100)
        assert 'alley stash' in (await pg.inner_text('#body')).lower()
        await pg.screenshot(path='errands_stash.png')
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
