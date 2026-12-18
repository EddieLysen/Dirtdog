"""Dirty-money squeeze fixes and the Rosa/Earl payoff: Jeret's Laundry takes up to half its price in dirty cash
(and the pinned goal counts that), the casino's 20% wager rule starts at Player 2, Gutter Glue is $75 and keeps a
clear step over Kush, and Rosa tells you about Earl once after the unknown number's text."""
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
        await ev(f"{g}.closeModal();if({S}.tut){S}.tut.on=false")
        # Glue: $75, and Kush earns clearly less per pot per day (about 75%), Violet clearly more
        assert await ev("STRAINS.glue.base")==75
        r=await ev("(()=>{const f=(k,u)=>(u*STRAINS[k].base-STRAINS[k].seed)/STRAINS[k].days;return [f('kush',4),f('glue',3.5),f('violet',3.5)]})()")
        assert r[0]<0.8*r[1] and r[1]<r[2], r
        # laundry: $9,000, half may be dirty; other property stays clean-only
        await ev(f"{S}.props.laundry=false;{S}.clean=4500;{S}.dirty=6000")
        assert await ev("propSplit('laundry')")=={'dirty':4500,'clean':4500,'ok':True}
        assert (await ev("propSplit('apt')"))['dirty']==0
        assert await ev("goalMoney({k:'prop',id:'laundry',cost:9000,clean:true})")==9000
        await ev(f"{S}.clean=1000"); assert await ev("goalMoney({k:'prop',id:'laundry',cost:9000,clean:true})")==5500
        await ev(f"{S}.clean=4499"); await ev("propMenu('laundry')")
        assert 'dirty cash' in await pg.inner_text('#modal')
        assert await ev("[...document.querySelectorAll('#foot button')].find(b=>/Buy it/.test(b.innerText)).disabled")
        await ev(f"{g}.closeModal();{S}.clean=4600;{S}.cs=Object.assign({S}.cs||{{}},{{prop:1}});propMenu('laundry')")
        # read the state in the same call as the click, so nothing that runs later (toasts, rewards, the clock) can move it
        got=await ev(f"(()=>{{[...document.querySelectorAll('#foot button')].find(b=>/Buy it/.test(b.innerText)).click();return [{S}.props.laundry,{S}.clean,{S}.dirty]}})()")
        assert got==[True,100,1500], got
        await ev(f"if(window.__g.S.scene!=='town')leaveInside();{g}.closeModal()")
        # casino wager rule: 30% at Player 1, 20% from Player 2
        await ev(f"{S}.xp.player=0"); lv1=await ev("[lvl('player'),washReq()]")
        await ev(f"{S}.xp.player=XPL[2]"); lv2=await ev("[lvl('player'),washReq()]")
        assert lv2[0]==2 and lv2[1]==0.2 and (lv1[0]>=2 or lv1[1]==0.3), (lv1,lv2)
        # Rosa and Earl: nothing before the text; once after it; plain lines after that
        await ev(f"{S}.flags.opDinner=0;{S}.flags.earlTold=0")
        rosa="{id:'rosa'}"
        await ev(f"contactMenu({rosa})"); assert 'eleven years' not in await pg.inner_text('#modal'); await ev(f"{g}.closeModal()")
        await ev(f"{S}.flags.opDinner=1;contactMenu({rosa})")
        seen=[]
        for i in range(8):
            seen.append(await pg.inner_text('#modal'))
            nb=await ev("(()=>{const b=[...document.querySelectorAll('#foot button')].find(b=>/Next|Got it/.test(b.innerText));if(b){b.click();return 1}return 0})()")
            await pg.wait_for_timeout(150)
            if not nb: break
        txt=' '.join(seen); assert 'Earl' in txt and 'Nicky' in txt and 'March' in txt, txt[:300]
        assert await ev(f"!!{S}.flags.earlTold")
        await ev(f"{g}.closeModal();contactMenu({rosa})"); assert 'eleven years' not in await pg.inner_text('#modal')
        await ev(f"{g}.closeModal()")
        assert not errs, errs
        await b.close()
        print('PASS test_dirty_money_earl')
asyncio.run(main())
