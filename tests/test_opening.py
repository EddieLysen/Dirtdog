"""The first fifteen minutes: live title scene, the leftover plant and its cracked pot, buyers on day one, the stray on day one, Rosa and Lil Dee's scenes, the pinned first goal and the first-dinner cutscene."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(1200)
        # the title shows the alley, not paragraphs of text
        t=await pg.inner_text('#title'); assert 'home for dinner' in t and 'cracked pots' not in t, t
        px=await pg.evaluate("(()=>{const c=document.getElementById('titleBg'),d=c.getContext('2d').getImageData(0,0,320,180).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]+d[i+1]+d[i+2];return s})()")
        assert px>100000, px
        await pg.screenshot(path='opening_title.png')
        await pg.click('#btnNew'); await pg.wait_for_timeout(600)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.csEnd&&{g}.csEnd();{g}.closeModal();document.getElementById('toasts').style.display='none'")
        # a third, cracked pot with a plant ready to pick
        assert await ev(f"{S}.potsOwned")==4 and await ev(f"{S}.plants.alley[3].left") and await ev(f"{S}.plants.alley[2].left2") and await ev("CUTS.intro().some(s=>s.actors&&s.actors.some(a=>a.pet))")
        # harvesting it gives bags, finishes nothing early, and the pot is gone
        await ev(f"(()=>{{const p=HOME.pots[3];{S}.scene='town';{S}.px=p[0]*16+8;{S}.py=p[1]*16+20}})()"); await pg.wait_for_timeout(300)
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300)
        # (story step 1 pays one more bag: something to sell on the next step)
        await ev("storyCheck()"); bags=await ev("countItem('bag_kush')"); assert bags>=4 and await ev(f"{S}.dirty")==40, bags
        assert await ev(f"{S}.potsOwned")==3 and await ev(f"{S}.plants.alley[3]") is None and await ev(f"{S}.plants.alley[2].left2") and await ev(f"{S}.flags.opPlant")
        # day one keeps two buyers out; the first sale goal is 3 bags
        assert await ev("STORY[0].steps[1].chk.toString().includes('>= 3')")
        # the story opens on the plant, the tutorial is the first day, and day one can't be failed
        assert await ev("STORY[0].steps[0].t")=="Pick the plant" and await ev("TUT.length")==10 and await ev("TUT[2].t")=='Somebody left you a plant'
        assert await ev(f"{S}.bs.target")==1 and await ev(f"{S}.board.every(q=>['deliver','water','lowheat'].includes(q.type))")
        assert await ev("hudSkills().length")<=1
        # the stray is there on day one and takes the sandwich
        await ev(f"{S}.min=9*60"); assert await ev("strayHere()")
        await ev("strayMenu()"); await pg.wait_for_timeout(200); assert 'half sandwich' in await pg.inner_text('#foot'); await ev(f"{g}.closeModal()")
        # Rosa notices, hands over fertilizer
        await ev("window.__beatsOn=true"); await pg.wait_for_timeout(1500)
        assert not await ev("document.body.classList.contains('scn-on')")   # she waits until you have watered
        await ev(f"{S}.flags.opWater=true"); await pg.wait_for_function("document.body.classList.contains('scn-on')",timeout=8000)
        assert "Earl's plant" in await pg.inner_text('#modal'); await pg.screenshot(path='opening_rosa.png')
        f0=await ev("countItem('fert')")
        for i in range(3): await pg.keyboard.press('1'); await pg.wait_for_timeout(250)
        assert await ev("countItem('fert')")==f0+1
        # after the first sale Dee asks for credit; fronting pays double the next morning and pins the backpack
        await ev(f"{S}.stats.sold=1"); await pg.wait_for_function("document.getElementById('modal').innerText.includes('On credit')",timeout=8000)
        await pg.keyboard.press('1'); await pg.wait_for_timeout(250); await pg.screenshot(path='opening_dee.png')
        await pg.locator('#foot button', has_text='Front him').click(); await pg.wait_for_timeout(250); await pg.keyboard.press('1'); await pg.wait_for_timeout(300)
        assert await ev("countItem('bag_kush')")==bags-2 and await ev(f"{S}.flags.opFront")==1 and await ev(f"{S}.pin.id")=='bag'
        d0=await ev(f"{S}.dirty"); await ev(f"{S}.day=2;openingDay()"); assert await ev(f"{S}.dirty")==d0+140 and await ev(f"{S}.flags.opFront")==0
        # the first dinner queues its cutscene once
        assert await ev("CUTS.dinner1().length")==3
        await ev("openingDinner()"); assert await ev("csQ.includes('dinner1')") or await ev("!!CS")
        # old saves never get the leftover plant
        assert await ev("fromSave({day:9,xp:{},inv:[],plants:{alley:[null,null,null,null,null,null,null,null]},potsOwned:2}).potsOwned")==2
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
