"""Guest play on the hosted game: start without signing in, nothing is saved, signing in mid-game keeps the game (and asks when the account already has one). Uses the fake Cloud from test_save_cloud."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from test_save_cloud import FAKE
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("window.claude={use:async n=>null}"); await pg.add_init_script(FAKE)
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(600)
        vis=lambda: pg.evaluate("['btnSignIn','btnGuest','btnNew','btnLoad'].filter(i=>getComputedStyle(document.getElementById(i)).display!=='none').join(',')")
        fake=lambda: pg.evaluate("JSON.parse(localStorage.getItem('__fake')||'{}')")
        assert await vis()=='btnSignIn,btnGuest', await vis()
        # a guest starts playing straight away; saving writes nothing anywhere
        await pg.click('#btnGuest'); await pg.wait_for_timeout(600)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        assert await ev("GUEST") and await pg.locator('#guestChip').count()==1
        await ev(f"{g}.closeModal();{S}.day=4;{S}.dirty=777"); r=await ev("save()"); assert r is False
        d=await fake(); assert not d.get('main') and not d.get('writes') and await ev("localStorage.getItem('g2g_save')") is None
        await pg.screenshot(path='guest_chip.png')
        # signing in mid-game keeps this game and saves it
        await pg.click('#guestChip'); await pg.wait_for_timeout(200); assert "isn't being saved" in await pg.inner_text('#body')
        await pg.locator('#foot button', has_text='Sign in and save').click(); await pg.wait_for_timeout(500)
        assert not await ev("GUEST") and await pg.locator('#guestChip').count()==0
        d=await fake(); assert d['user'] and json.loads(d['main']['data'])['dirty']==777 and d['main']['day']==4
        # after a reload the title offers Continue with that game
        await pg.reload(); await pg.wait_for_timeout(700); assert await vis()=='btnNew,btnLoad', await vis()
        # an account that already has a game: the guest picks which one to keep, the other becomes the backup
        await ev("Cloud.signOut()"); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('#btnGuest'); await pg.wait_for_timeout(600)
        await ev(f"{g}.closeModal();{S}.day=2;{S}.dirty=55;guestSignIn()"); await pg.wait_for_timeout(500)
        t=await pg.inner_text('#modal'); assert 'Day 4' in t and 'Day 2' in t, t
        await pg.screenshot(path='guest_pick.png')
        await pg.locator('#foot button', has_text='Keep playing this one').click(); await pg.wait_for_timeout(400)
        d=await fake(); assert json.loads(d['main']['data'])['dirty']==55 and json.loads(d['prev']['data'])['dirty']==777
        # a redirect sign-in reloads the page: the guest game comes back from the tab's session storage
        await ev("Cloud.signOut()"); await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('#btnGuest'); await pg.wait_for_timeout(600)
        await ev(f"{g}.closeModal();{S}.day=6;{S}.dirty=66;guestStash();Cloud.signIn()"); await pg.reload(); await pg.wait_for_timeout(900)
        t=await pg.inner_text('#modal'); assert 'Day 6' in t and await ev(f"{S}.dirty")==66, t
        await pg.locator('#foot button', has_text='Load my saved game').click(); await pg.wait_for_timeout(900)
        d=await fake(); assert json.loads(d['main']['data'])['dirty']==55 and json.loads(d['prev']['data'])['dirty']==66
        assert await vis()=='btnNew,btnLoad'
        assert errs==[],errs
        print('ok'); await b.close()
if __name__=='__main__': asyncio.run(main())
