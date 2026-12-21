"""A contact story never blocks story or board-job hand-ins: Sly takes Ines's crate, and a contact takes a board delivery you can fill, while his own story waits on something you don't have (it used to soft-lock Night shipment until you found 3 phones)."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(1200)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600)
        g='window.__g'; ev=pg.evaluate
        await ev(f"{g}.csEnd&&{g}.csEnd();{g}.closeModal();document.getElementById('toasts').style.display='none'")
        # Sly's contact story is on "Fill the window" (3 phones) and you have none
        await ev("S.cst.active='sly';S.cst.st.sly=1;S.cst.day=0")
        assert await ev("cstWants('sly')") and await ev("countItem('l_phone')")==0
        sly="npcs.find(n=>n.type==='contact'&&n.id==='sly')"
        assert await ev(f"!!{sly}")
        # the story crate still goes to him
        await ev("S.flags.crateReady=true;S.flags.crate=true;addItem('crate',1)")
        d0=await ev("S.dirty")
        await ev(f"contactMenu({sly})"); await pg.wait_for_timeout(200)
        assert await ev("S.flags.crateDone") and await ev("countItem('crate')")==0, 'crate blocked by the contact story'
        await ev("closeModal()")
        # a board delivery you can fill comes first too; one you can't fill leaves his story in charge
        await ev("S.active=[{type:'deliver',who:'sly',st:'kush',n:2,rw:{dirty:60},title:'Delivery for Sly',short:'x',xp:['hustle',5]}];removeItem('bag_kush',99)")
        await ev(f"contactMenu({sly})"); await pg.wait_for_timeout(200)
        assert 'Hand over 2' not in await pg.inner_text('#foot'), 'delivery shown with no bags'
        await ev("closeModal()"); await ev("addItem('bag_kush',2)")
        await ev(f"contactMenu({sly})"); await pg.wait_for_timeout(200)
        assert 'Hand over 2' in await pg.inner_text('#foot')
        await ev("closeModal()")
        assert not errs, errs
        await b.close(); print('ok')
asyncio.run(main())
