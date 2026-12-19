"""Story position by step id: every main-story step has a unique id, a save names the step it is on,
a save whose step number is wrong still loads at the named step, and an unknown id keeps the numbers."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        ev=pg.evaluate
        # 1. Ids: one per step, unique across the whole story, made of lower-case letters, digits and dashes.
        ids=await ev("STORY.flatMap(c=>c.steps.map(s=>s.id))")
        assert len(ids)>=70 and all(isinstance(i,str) and i for i in ids), ids
        dup=sorted({i for i in ids if ids.count(i)>1}); assert not dup, f'story step ids used twice: {dup}'
        import re
        bad=[i for i in ids if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',i)]; assert not bad, bad
        assert await ev("STORY.every((c,ch)=>c.steps.every((s,st)=>{const a=storyFind(s.id);return a[0]===ch&&a[1]===st}))")
        assert await ev("storyFind('no-such-step')") is None
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await ev('window.__g.csEnd()'); await pg.wait_for_timeout(400); await ev('window.__g.closeModal()')
        # 2. The save text names the current step; the state in play does not carry the id.
        await ev("S.story={ch:5,st:2}")
        r=await ev("[JSON.parse(stateText()).story, STORY[5].steps[2].id, S.story]")
        assert r[0]=={'ch':5,'st':2,'id':r[1]} and 'id' not in r[2], r
        # 3. A save with the right id and a deliberately wrong step (and chapter) loads at the named step.
        r=await ev("""(()=>{const o=JSON.parse(stateText());const id=STORY[5].steps[2].id;
          const a=fromSave({...o,story:{ch:5,st:0,id}}).story, b=fromSave({...o,story:{ch:2,st:4,id}}).story;return [a,b]})()""")
        assert r==[{'ch':5,'st':2},{'ch':5,'st':2}], r
        # 4. An id that no longer exists falls back to the chapter and step numbers.
        r=await ev("(()=>{const o=JSON.parse(stateText());return fromSave({...o,story:{ch:3,st:1,id:'a-step-that-was-removed'}}).story})()")
        assert r=={'ch':3,'st':1}, r
        # 5. A step added later needs no bookkeeping: insert one before the current step, and the save follows.
        r=await ev("""(()=>{S.story={ch:4,st:1};const t=stateText(), was=STORY[4].steps[1].t;
          STORY[4].steps.unshift({t:'A brand new step',id:'a-brand-new-step',d:'',need:'manual',chk:()=>false});
          const s=fromSave(JSON.parse(t));const now=STORY[s.story.ch].steps[s.story.st].t;STORY[4].steps.shift();return [was,now,s.story]})()""")
        assert r[0]==r[1] and r[2]=={'ch':4,'st':2}, r
        # 6. Saves from before ids (no story.id) still use the step-insert table.
        r=await ev("""(()=>{const o=JSON.parse(stateText());o.story={ch:5,st:3};o.storyV=2;const i=STORY[5].steps.findIndex(x=>x.t==='Down payment');
          return [fromSave(o).story.st, i<=3?4:3]})()""")
        assert r[0]==r[1], r
        # 7. A real save and reload keeps the step, and a finished story (no current step) saves without an id.
        await ev("S.story={ch:6,st:1};save()")
        assert json.loads(await ev("localStorage.getItem('g2g_save')"))['story']['id']==await ev("STORY[6].steps[1].id")
        await ev("S.story={ch:STORY.length,st:0}")
        assert 'id' not in json.loads(await ev("stateText()"))['story']
        assert not errs, errs
        print('PASS test_story_step_ids:',len(ids),'steps')
        await b.close()
asyncio.run(main())
