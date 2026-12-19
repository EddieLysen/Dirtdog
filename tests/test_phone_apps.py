"""The phone has 13 apps: Messages (texts and alerts in one app, one badge), Bank (with the offshore account from Chapter 11), no Journal app. J and the pause menu still open the Journal, and the Guide opens from the phone and from Help."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':760})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"if(CS)csEnd();{g}.closeModal();document.getElementById('toasts').style.display='none'"); await pg.wait_for_timeout(300)
        # thirteen apps, every one of them drawn; the merged and removed ones are gone
        apps=await ev("Object.keys(APPS)"); assert len(apps)==13 and sorted(apps)==sorted(await ev("PH_GRID.concat(PH_DOCK)")), apps
        for gone in ['Texts','Alerts','Offshore','Journal']: assert gone not in apps
        await pg.keyboard.press('p'); await pg.wait_for_timeout(200)
        assert await pg.locator('#phScreen [data-app]').count()==13
        # one badge: unread texts plus missed alerts
        await ev(f"phoneExit();sms('Logan','Burner phones are in. Come by.');sms('Rosa','Water them.');notesUnseen=3;phoneMenu()"); await pg.wait_for_timeout(150)
        n=await ev(f"{S}.unread"); assert n>=2
        assert await pg.inner_text('[data-app=Messages] em')==str(n+3)
        # Messages opens on the texts; the other section shows what is waiting there; each section clears its own count
        await pg.click('[data-app=Messages]'); await pg.wait_for_timeout(150); t=await pg.inner_text('#phScreen')
        assert 'Logan' in t and 'Rosa' in t and await pg.inner_text('.ph-seg button.on')=='Texts' and await pg.inner_text('.ph-seg button:not(.on) em')=='3'
        assert await ev(f"{S}.unread")==0 and await ev("notesUnseen")==3
        await pg.locator('.ph-seg button', has_text='Alerts').click(); await pg.wait_for_timeout(150); t=await pg.inner_text('#phScreen')
        assert 'Logan: Burner phones are in' in t and await ev("notesUnseen")==0 and await pg.locator('.ph-seg em').count()==0
        # an alert about a text opens its thread, and Back returns to Messages
        await pg.locator('button.ph-note', has_text='Logan').first.click(); await pg.wait_for_timeout(150)
        assert 'Burner phones are in' in await pg.inner_text('.ph-chat')
        await pg.click('.ph-back'); await pg.wait_for_timeout(150); assert await pg.locator('.ph-seg').count()==1
        await pg.click('.ph-back'); await pg.wait_for_timeout(150); assert await pg.locator('[data-app=Messages] em').count()==0
        # only alerts waiting: Messages opens on them
        await ev("notesUnseen=2;messagesApp()"); await pg.wait_for_timeout(150); assert await pg.inner_text('.ph-seg button.on')=='Alerts'
        # the Guide app, and the same guide under Help in the pause menu; the Journal has no Guide tab
        await ev("phoneMenu()"); await pg.click('[data-app=Guide]'); await pg.wait_for_timeout(200)
        assert not await ev("phoneOn") and 'Your first week' in await pg.inner_text('#body'); await ev(f"{g}.closeModal()")
        await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200); await pg.locator('#foot button', has_text='Help').click(); await pg.wait_for_timeout(150)
        await pg.locator('#body button', has_text='How to play').click(); await pg.wait_for_timeout(200)
        assert 'Your first week' in await pg.inner_text('#body') and 'Messages</b> holds your texts' in await pg.inner_html('#body'); await ev(f"{g}.closeModal()")
        # the Journal: J, and the pause menu (which is what the Menu button opens on a touch screen)
        await pg.keyboard.press('j'); await pg.wait_for_timeout(200)
        assert await ev("document.getElementById('modal').classList.contains('jr')") and await pg.locator('#foot button', has_text='Guide').count()==0
        await ev(f"{g}.closeModal()"); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
        await pg.locator('#foot button', has_text='Journal').click(); await pg.wait_for_timeout(200)
        assert await ev("document.getElementById('modal').classList.contains('jr')")
        # everything the twelve old tabs showed is on the six: sections with jump buttons that scroll to them
        t=(await pg.inner_text('#body')).lower(); assert all(x in t for x in ['main story','side stories','contact stories','your path']), t[:300]
        await ev("journal('skills')"); await pg.wait_for_timeout(150); t=(await pg.inner_text('#body')).lower()
        assert all(x in t for x in ['progress','overall completion','skills','unlocks','gear','trinkets','wear up to 3 trinkets',"tool upgrades are at logan's pawn"]), t[:300]
        await pg.locator('.jr-jump button', has_text='Trinkets').click(); await pg.wait_for_timeout(150)
        top=await ev("(()=>{const e=document.getElementById('jr-trink').getBoundingClientRect(),b=document.getElementById('body').getBoundingClientRect();return [e.top-b.top,b.height]})()")
        assert 0<=top[0]<top[1]*0.6, top
        await ev("journal('skills','gear')"); await pg.wait_for_timeout(150)
        top=await ev("(()=>{const e=document.getElementById('jr-gear').getBoundingClientRect(),b=document.getElementById('body').getBoundingClientRect();return [e.top-b.top,b.height]})()")
        assert 0<=top[0]<top[1]*0.6, top
        await ev("journal('nope')"); await pg.wait_for_timeout(100); assert await pg.locator('#foot button.on', has_text='Story').count()==1   # an old tab name lands on Story
        await ev(f"{g}.closeModal()")
        # the path shows by name only: no karma number in a toast or on the two path achievements
        await ev("document.getElementById('toasts').style.display='';document.getElementById('toasts').innerHTML='';addKarma(2);addKarma(-3)"); await pg.wait_for_timeout(150)
        t=await pg.inner_text('#toasts'); assert 'Your path leans good.' in t and 'Your path leans ruthless.' in t and '2' not in t and '3' not in t, t
        await ev(f"{S}.karma=7;journal('rewards')"); await pg.wait_for_timeout(200); t=await pg.inner_text('#body')
        assert 'Make good choices in the story · Reward' in t and 'Make ruthless choices in the story · Reward' in t and '7 / 10' not in t, t[-600:]
        assert errs==[], errs
        print('ok'); await b.close()
asyncio.run(main())
