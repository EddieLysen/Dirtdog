"""Stash finder: the Backpack's Stashes screen lists every stash with its district, "Show the way" points the
nav arrow at it, the map tags stashes that hold items, and item cards say where the rest is stashed."""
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
        # stuff in the alley, a Trap House full of bags, a ready plant at the lot and a parked car
        await ev(f"""{S}.chests.alley[0]={{id:'bag_kush',n:3}};{S}.stashCash=250;
          {S}.props.trap=true;{S}.chests.trap[4]={{id:'bag_kush',n:12}};
          {S}.visited.flats=true;{S}.plants.lot[0]={{strain:'kush',days:99,w:true}};
          {S}.garage=['{await ev("CARS[0].id")}'];{S}.car={{id:CARS[0].id,px:40*16,py:30*16}};{S}.chests.car=emptyInv(36);{S}.chests.car[0]={{id:'bag_kush',n:4}}""")
        spots=await ev(f"{g}.stashSpots().map(s=>[s.k,s.count,s.dist,s.plants&&s.plants.ready])")
        ks={s[0]:s for s in spots}
        assert set(['alley','trap','lot','car'])<=set(ks), spots
        assert ks['trap'][1]==12 and ks['trap'][2], spots
        assert ks['lot'][3]==1, spots
        assert 'apt' not in ks, 'unowned properties are left out'
        assert await ev(f"JSON.stringify({g}.stashWhere('bag_kush'))")=='[["Trap House",12],["Car trunk",4],["Alley stash",3]]'
        # Backpack -> Stashes
        await ev(f"{g}.addItem('bag_kush',2);{S}.hot=0;pickSlot=null;invMenu()"); await pg.wait_for_timeout(100)
        await pg.click("#foot button:has-text('Stashes')"); await pg.wait_for_timeout(150)
        assert await pg.inner_text('#mt')=='Stashes'
        body=await pg.inner_text('#body')
        for t in ['Alley stash','Trap House','Vacant lot garden','Car trunk','1 ready','$250']: assert t in body,(t,body)
        assert 'Parked · ' in body
        await pg.screenshot(path='stash_finder.png')
        # By item: one card per item with where it's kept; empty spots fold into chips
        await pg.click("#foot button:has-text('By item')"); await pg.wait_for_timeout(100)
        it=await pg.locator('.st-it',has_text='Alley Kush').inner_text()
        assert '×19' in it and 'Trap House' in it and 'Car trunk' in it, it
        await pg.click("#foot button:has-text('By place')"); await pg.wait_for_timeout(100)
        assert await pg.locator('.st-chip').count()==0, 'no empty spots in this setup'
        # Show the way points the arrow at the Trap House, and clears once you're there
        await pg.locator('.st-card',has_text='Trap House').locator("button:has-text('Go')").click()
        await pg.wait_for_timeout(100)
        t=await ev(f"{g}.navTarget()")
        assert t['kind']=='Stash' and t['place']=='Trap House', t
        await ev(f"const d=INTERIORS.trap.town;{S}.px=d.x*16+8;{S}.py=d.y*16+12"); await pg.wait_for_timeout(600)
        assert (await ev(f"{g}.navTarget()") or {}).get('kind')!='Stash'
        # backpack item text and the hover card say where the rest is
        slot=await ev("S.inv.findIndex(s=>s&&s.id==='bag_kush')")
        await ev(f"pickSlot={slot};invMenu()"); await pg.wait_for_timeout(100)
        assert '12 at Trap House' in await pg.inner_text('#body')
        assert '4 in the trunk' in await ev("itemInfoText('bag_kush',2)")
        await ev("closeModal()")
        # the phone's Check the stash is the same screen
        await ev(f"{g}.stashView()"); await pg.wait_for_timeout(100)
        assert 'Trap House' in await pg.inner_text('#body')
        await ev("closeModal()")
        # the map draws its stash tags
        await ev("worldMap()"); await pg.wait_for_timeout(200)
        assert 'Your stash' in await pg.inner_text('#body')
        await pg.screenshot(path='stash_finder_map.png')
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
