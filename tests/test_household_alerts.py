"""Man/woman and husband/wife swap the story's words everywhere (scenes, popups, alerts, texts, cutscenes); every cutscene plays without an error; the HUD comes back after the pause menu; early banners wait for Got it; the Journal has a Crates tab."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
P='\\u2063';O='\\u2062';G='\\u2061'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.closeModal()")
        line=f"'She{P} hands her{O} her{P} keys. \"Dad{G}!\" Mom{P} says hi to my husband{G}.'"
        # default household: words unchanged, tags gone
        assert await ev(f"gx({line})")=='She hands her her keys. "Dad!" Mom says hi to my husband.'
        # a woman with a husband
        await ev(f"{S}.sex='f';{S}.mate={{sex:'m',look:1}};setNames('Eddie','Nathan')")
        assert await ev(f"gx({line})")=='He hands him his keys. "Mom!" Dad says hi to my wife.'
        assert await ev("JENN.id")=='mate_h1' and await ev("JENN.style")=='slick'
        # two dads, two moms
        await ev(f"{S}.sex='m'"); assert await ev(f"gx('Dad{G} Mom{P}')")=='Dad Pop'
        await ev(f"{S}.sex='f';{S}.mate.sex='f'"); assert await ev(f"gx('Dad{G} Mom{P} she{P}')")=='Mom Mama she'
        await ev(f"{S}.mate.sex='m'")
        # alerts, texts, popups and scenes all swap, with the partner's name
        await ev(f"sms('Jenn','Jenn kept your plate. She{P} is waiting.')"); await pg.wait_for_timeout(700)
        t=await pg.inner_text('#toasts'); assert 'Eddie kept your plate. He is waiting.' in t, t
        await ev(f"openModal('Jenn','<p>Jenn folds her{P} arms. Tell her{O} the truth.</p>',[{{l:'Tell her{O}',f:closeModal}}])"); await pg.wait_for_timeout(700)
        t=await pg.inner_text('#modal'); assert 'Eddie folds his arms. Tell him the truth.' in t and 'Tell him' in t and 'Jenn' not in t, t
        await ev(f"{g}.closeModal()")
        # no tag characters are left anywhere in the story text once shown
        n=await ev("(()=>{let bad=0;for(const b of BEATS){for(const k of ['text','title'])if(typeof b[k]==='string'&&/[\\u2061-\\u2063]/.test(gx(b[k])))bad++}return bad})()"); assert n==0
        # the creator offers both choices and the husband designs
        await ev("creator(true)"); await pg.wait_for_timeout(300); t=await pg.inner_text('#modal')
        for w in ['Man','Woman','Wife','Husband','Flannel dad','High Ponytail','Red Long']: assert w in t, w
        assert 'Facial hair' not in t
        await pg.screenshot(path='creator_household.png'); await ev(f"{g}.closeModal()")
        # picking Woman flips the partner to a husband (stock name Eddie); Man flips it back to a wife
        await ev(f"{S}.sex='m';{S}.mate={{sex:'f',look:0}};setNames('Jenn','Nathan');creator(true)"); await pg.wait_for_timeout(300)
        await pg.click('#modal button.mini:text-is("Woman")'); await pg.wait_for_timeout(200)
        assert await pg.input_value('#nmP')=='Eddie' and 'Husband' in await pg.inner_text('.cre-names')
        await pg.click('#modal button:has-text("Start your story")'); await pg.wait_for_timeout(300)
        assert await ev(f"{S}.sex")=='f' and await ev(f"{S}.mate.sex")=='m'
        assert await ev(f"gx('my wife{P}')")=='my husband'
        await ev(f"{g}.closeModal();creator(true)"); await pg.wait_for_timeout(300)
        await pg.click('#modal button.mini:text-is("Man")'); await pg.wait_for_timeout(200)
        assert await pg.input_value('#nmP')=='Jenn'
        await ev(f"{g}.closeModal();{S}.sex='f';{S}.mate={{sex:'m',look:1}};setNames('Eddie','Nathan')")
        # every cutscene plays through without an error (the intro's car shot used to crash and lose its text)
        ids=await ev("Object.keys(CUTS)")
        for cid in ids:
            await ev(f"CUTS.zz_{cid}=CUTS['{cid}'];csPlay('zz_{cid}',null,true)")
            for _ in range(60):
                if not await ev("!!CS"): break
                await pg.wait_for_timeout(60)
                await ev("CS&&(csNext(),csNext())")
            assert not await ev("!!CS"), cid
            assert errs==[], (cid,errs)
        # for a real player nothing moves on by itself: title cards and lines wait for a click
        await ev("window.__beatsOn=true;CUTS.zw=CUTS.intro;csPlay('zw',null,true)"); await pg.wait_for_timeout(4500)
        assert await ev("CS.si")==0 and await ev("document.getElementById('csHint').classList.contains('go')")
        await ev("csNext()"); await pg.wait_for_timeout(6500)
        assert await ev("CS.si")==1 and await ev("CS.li")==0 and await ev("CS.typed")==await ev("CS.shots[1].lines[0][1].length")
        await ev("csNext()"); await pg.wait_for_timeout(300); assert await ev("CS.li")==1
        await ev("csEnd();window.__beatsOn=false")
        await ev(f"{g}.closeModal();modalOpen=false")
        # the HUD comes back after the pause menu
        await ev("pauseMenu()"); await pg.wait_for_timeout(200); assert await ev("document.body.classList.contains('scn-on')")
        await ev(f"{g}.closeModal()"); assert not await ev("document.body.classList.contains('scn-on')")
        assert await ev("getComputedStyle(document.getElementById('hud')).opacity")!='0'
        # early banners wait for Got it; later ones time out on their own
        await ev(f"{S}.popSeen=0;celLevel('grow',2)"); await pg.wait_for_timeout(600)
        assert await ev("document.getElementById('cel').classList.contains('stay')")
        await pg.click('.cel-ok'); await pg.wait_for_timeout(500); assert await ev(f"{S}.popSeen")==1 and not await ev("document.getElementById('cel').classList.contains('show')")
        await ev(f"{S}.popSeen=10;celLevel('grow',3)"); await pg.wait_for_timeout(600); assert not await ev("document.getElementById('cel').classList.contains('stay')")
        await ev("celClear()")
        # someone already playing is not treated as new
        assert await ev("fromSave({day:9,xp:{}}).popSeen")==99
        # Journal → Crates
        await ev(f"crState();{S}.crates.rare=2;journal('crates')"); await pg.wait_for_timeout(300); t=await pg.inner_text('#modal')
        assert 'Where crates come from' in t and 'ready to open' in t
        await ev("journal('ach')"); await pg.wait_for_timeout(200); assert 'tap one to see' not in await pg.inner_text('#body')
        # bedtime: a full explanation the first night, then reminders
        await ev(f"{g}.closeModal();window.__beatsOn=true;{S}.flags.bedTip=false;{S}.dirty=400;bedtimeWarn(22)"); await pg.wait_for_timeout(200)
        t=await pg.inner_text('#modal'); assert 'The day ends at 2am' in t and '$100' in t and await ev(f"{S}.flags.bedTip"), t
        await ev(f"{g}.closeModal()")
        for h,w in [(22,'10pm'),(0,'Midnight'),(1,'lose $100')]:
            await ev(f"NOTES.length=0;bedtimeWarn({h})"); assert w in await ev("NOTES.map(n=>n.msg).join('|')"), w
        # Nathan's drawing: given at the first dinner, kept, then framed at the house on the hill
        await ev(f"{g}.closeModal();{S}.flags.opDinner=0;{S}.flags.drawing='';openingDinner()")
        assert await ev(f"{S}.flags.drawing")=='kept' and await ev("countItem('nathan_drawing')")==1 and await ev("ITEMS.nathan_drawing.p")==0 and await ev("ITEMS.drawing.type")=='trinket'
        assert not await ev("drawingCanHang()")
        await ev(f"{S}.scene='mansion'"); assert await ev("drawingCanHang()")
        l0=await ev(f"{S}.home.love"); await ev("drawingHang()"); await pg.wait_for_timeout(300)
        assert await ev(f"{S}.flags.drawing")=='framed' and await ev("countItem('nathan_drawing')")==0 and 'Over the fireplace' in await pg.inner_text('#modal')
        assert await ev(f"{S}.home.love")>=min(100,l0+10)
        await ev(f"{g}.closeModal();{S}.scene='town'")
        # an old save that already had the first dinner is owed the drawing
        assert await ev("fromSave({day:9,xp:{},flags:{opDinner:1}}).flags.drawing")=='owed'
        # a staging save where Nathan's drawing had Mia's id: his comes back under its own id, hers is kept only if she gave one
        r=await ev("(()=>{const s=fromSave({day:9,xp:{},flags:{opDinner:1,drawing:'kept'},family:{drawing:false},inv:[{id:'drawing',n:2}]});return [s.flags.drawing,s.inv.filter(x=>x&&x.id==='drawing').length]})()"); assert r==['owed',0], r
        r=await ev("(()=>{const s=fromSave({day:9,xp:{},flags:{opDinner:1,drawing:'kept'},family:{drawing:true},inv:[{id:'drawing',n:2}]});return [s.flags.drawing,s.inv.find(x=>x&&x.id==='drawing').n]})()"); assert r==['owed',1], r
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
