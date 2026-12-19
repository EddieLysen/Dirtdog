"""Fixes for what the playtest bot found: the family plan rotates once Pinewood adds a seventh outing, court dates
come with reminders (a text the day before, noon and 3pm on the day), "Sharpen up" names the skills holding the
level-5 cap, and slow-day labor is capped at three shifts a week (being nearly broke still always opens it)."""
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
        # family plans: with Pinewood open (7 plans) and without (6), a week shows more than two different plans
        plans="(()=>{const S=window.__g.S,d=S.day,o=[];S.fam=S.fam||{};S.fam.lastM=null;for(let i=0;i<7;i++){S.day=d+i;o.push(famToday().id);}S.day=d;return o})()"
        await ev(f"{S}.unlock.canyon=true"); w7=await ev(plans); assert len(set(w7))==7, w7
        await ev(f"{S}.unlock.canyon=false"); w6=await ev(plans); assert len(set(w6))==6, w6
        # court: the day before, a text; on the day, noon and 3pm warnings; none once you are in the courtroom
        n0=await ev(f"({S}.texts||[]).length")
        await ev(f"{S}.case={{day:{S}.day+1,sev:2,raw:2,parts:[['x',2]],lawyer:false,summoned:true}};{S}.min=Math.floor({S}.min/1440)*1440+10*60;courtTick();courtTick()")
        assert await ev(f"{S}.case.remDay===true") and await ev(f"({S}.texts||[]).length")==n0+1, 'one text the day before'
        assert 'TOMORROW' in await ev(f"{S}.texts[{S}.texts.length-1].msg||{S}.texts[{S}.texts.length-1].t||JSON.stringify({S}.texts[{S}.texts.length-1])")
        await ev(f"{S}.case.day={S}.day;{S}.min=Math.floor({S}.min/1440)*1440+11*60;courtTick()"); assert not await ev(f"!!{S}.case.remNoon")
        await ev(f"{S}.min=Math.floor({S}.min/1440)*1440+12.1*60;courtTick();courtTick()"); assert await ev(f"{S}.case.remNoon===true&&!{S}.case.rem3")
        await ev(f"{S}.min=Math.floor({S}.min/1440)*1440+15.1*60;courtTick()"); assert await ev(f"{S}.case.rem3===true")
        assert await ev(f"!!{S}.case&&!{S}.warrant"), 'reminders alone do not issue a warrant'
        await ev(f"{S}.min=Math.floor({S}.min/1440)*1440+16.1*60;courtTick()"); assert await ev(f"{S}.case===null&&{S}.warrant>0&&{S}.heatFloor.min===45"), 'the penalty is unchanged'
        await ev(f"{S}.warrant=0;{S}.heatFloor=null;{S}.heat=0")
        # Sharpen up: names the skills still at 0, and goes back to the plain line once none are
        d=await ev("STORY.flatMap(c=>c.steps).find(s=>s.t==='Sharpen up').d")
        assert d.startswith('Reach level 5 in any skill.') and 'Still at 0' in d and 'Thief' in d, d
        await ev("Object.keys(SKILLS).forEach(k=>window.__g.S.xp[k]=Math.max(window.__g.S.xp[k]||0,60))")
        d2=await ev("STORY.flatMap(c=>c.steps).find(s=>s.t==='Sharpen up').d"); assert d2=='Reach level 5 in any skill.', d2
        # day labor: three slow-day shifts a week, a fresh three the next week, and always open when nearly broke
        await ev(f"{S}.clean=2000;{S}.dirty=0;{S}.story.ch=0;{S}.laborWk={{wk:Math.floor(({S}.day-1)/7),n:0}}")
        # make it a real slow day: day 2 or later, no product on you and nothing ready to pick (cleared again before
        # each check, because opening rewards can still be arriving)
        slow=f"(()=>{{const S=window.__g.S;S.day=Math.max(S.day,3);S.inv=S.inv.map(q=>q&&PRODUCT_IDS.includes(q.id)?null:q);for(const k in S.plants)S.plants[k]=(S.plants[k]||[]).map(()=>null);return slowDay()}})()"
        assert await ev(slow), 'test setup: should be a slow day'
        await ev(f"{S}.laborWk={{wk:Math.floor(({S}.day-1)/7),n:0}}")
        for i in range(3):
            assert await ev(slow) and await ev("laborOpen()"), i
            await ev(f"{S}.laborDay=0;{S}.energy=100;{S}.min=Math.floor({S}.min/1440)*1440+9*60;laborMenu()")
            assert f'{i} of 3' in await pg.inner_text('#modal')
            await ev("[...document.querySelectorAll('#foot button')].find(b=>/Work the shift/.test(b.innerText)).click()")
        assert await ev(slow) and await ev(f"{S}.laborWk.n")==3 and not await ev("laborOpen()")
        await ev(f"{S}.day+=7"); assert await ev(slow) and await ev("laborOpen()") and await ev(f"{S}.laborWk.n")==0
        await ev(f"{S}.laborWk.n=3;{S}.clean=100;{S}.dirty=0"); assert await ev("laborOpen()"), 'nearly broke always opens it'
        await ev(f"{S}.laborDay=0;{S}.energy=100;laborMenu()"); await ev("[...document.querySelectorAll('#foot button')].find(b=>/Work the shift/.test(b.innerText)).click()")
        assert await ev(f"{S}.laborWk.n")==3, 'a broke shift does not use up a slow-day shift'
        # an old save without the counter loads
        assert await ev("(()=>{const j=JSON.parse(JSON.stringify(window.__g.S));delete j.laborWk;const s=fromSave(j);return s.laborWk&&s.laborWk.n===0})()")
        assert not errs, errs
        await b.close(); print('ok bot findings')
asyncio.run(main())
