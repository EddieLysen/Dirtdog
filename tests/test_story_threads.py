"""Story threads: the watcher's scenes (by chapter, two of them reading your record), one family scene per chapter, and the three-step contact stories with their perks."""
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
        # every scene has pages and nothing is due in chapter 1
        assert await ev("BEATS.every(b=>b.pages.length>=2&&b.title)") and await ev("BEATS.filter(b=>b.who!=='w').length")==11
        assert await ev("beatDue()") is None
        # chapter 2: the first family scene plays by itself while you walk around, once
        await ev(f"{S}.story.ch=1;{S}.day=3;{S}.min=12*60;{S}.flags.metFamily=true;window.__beatsOn=true")
        await pg.wait_for_function("document.body.classList.contains('scn-on')",timeout=8000)
        assert 'Twenty dollars' in await pg.inner_text('#modal'); await pg.screenshot(path='story_family.png')
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(250)
        assert await ev(f"{S}.beats.f1")==3 and await ev("beatDue()") is None   # one a day
        await ev("window.__beatsOn=false")
        # the watcher shows up from chapter 3; her scenes come by chapter and two of them read your record
        await ev(f"{S}.story.ch=2;{S}.day=4"); bid=await ev("beatDue().id"); assert bid=='w1', bid
        await ev("beatPlay(BEATS.find(b=>b.id==='w1'))"); await pg.wait_for_timeout(200)
        assert 'woman in the suit' in await pg.inner_text('#modal'); await pg.screenshot(path='story_watcher.png')
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(250)
        await ev(f"{S}.beats.w1=4;{S}.day=5"); assert await ev("beatDue().id")=='f2'
        line=lambda id,i: ev(f"BEATS.find(b=>b.id==='{id}').pages[{i}]()")
        await ev(f"{S}.record=0"); assert 'shakes his head' in await line('w3',1) and 'jacket' in await line('w4',2)
        await ev(f"{S}.record=1"); assert 'points in your direction' in await line('w3',1) and 'jacket' in await line('w4',2)
        await ev(f"{S}.record=2"); assert 'Agent Hollis' in await line('w4',2)
        await ev(f"{S}.record=0")
        await ev("journal('story')"); await pg.wait_for_timeout(150); body=await pg.inner_text('#body'); await ev(f"{g}.closeModal()")
        assert 'file on you' not in body and 'Your path: Gray Area' in body and '(0)' not in body, 'the journal shows the path name only'
        # contact story: locked until earned, then talk, hand over, choose; perk applies
        assert not await ev("cstWants('mo')")
        await ev(f"{S}.stats.sold=50"); assert await ev("cstWants('mo')") and not await ev("cstWants('rosa')")
        w0=await ev("Math.round(STRAINS.kush.base*1.6*priceMult())")
        await ev("contactMenu({id:'mo'})"); await pg.wait_for_timeout(200); assert "Mo's Nephew" in await pg.inner_text('#modal')
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(250)
        assert await ev(f"{S}.cst.active")=='mo' and await ev(f"{S}.cst.st.mo")==1
        await ev(f"{S}.stats.harvested=30"); assert not await ev("cstWants('rosa')")   # one at a time
        await ev(f"{S}.dirty=2000;contactMenu({{id:'mo'}})"); await pg.wait_for_timeout(200)
        await pg.locator('#foot button', has_text='Hand over').click(); await pg.wait_for_timeout(200)
        for i in range(2): await pg.keyboard.press('1'); await pg.wait_for_timeout(250)
        assert await ev(f"{S}.dirty")==500 and await ev(f"{S}.cst.st.mo")==2
        await ev("contactMenu({id:'mo'})"); await pg.wait_for_timeout(200); assert 'tomorrow' in await pg.inner_text('#modal'); await pg.keyboard.press('1'); await pg.wait_for_timeout(200)
        k0=await ev(f"{S}.karma"); await ev(f"{S}.day++;contactMenu({{id:'mo'}})"); await pg.wait_for_timeout(200); await pg.screenshot(path='story_contact.png')
        await pg.locator('#foot button', has_text='school').click(); await pg.wait_for_timeout(200); await pg.keyboard.press('1'); await pg.wait_for_timeout(300)
        assert await ev("cstPerk('mo')") and await ev(f"{S}.karma")==k0+2 and await ev(f"{S}.cst.active") is None
        assert await ev("cstWants('rosa')")
        await ev("journal('story','side')"); await pg.wait_for_timeout(150); t=(await pg.inner_text('#body')).lower(); assert 'contact stories' in t and 'deliveries pay 15% more' in t, t[-400:]
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
