"""Story steps added after the layout settled (STEP_ADDS in js/data/game-data.js): an old save keeps its place.
A storyV 2 save that was at Kingpin is still at Kingpin after the "Down payment" step was added before it,
one before it doesn't move, and a new game starts on the current storyV."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs, bad = [], []
        pg = await b.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(400)
        await pg.click('#btnNew'); await pg.wait_for_timeout(300)
        r = await pg.evaluate("""(()=>{const ki=STORY[5].steps.findIndex(x=>x.t==='Kingpin'),di=STORY[5].steps.findIndex(x=>x.t==='Down payment');
          const base=JSON.parse(JSON.stringify(S));const at=(v,st)=>{const o=JSON.parse(JSON.stringify(base));o.story={ch:5,st};o.storyV=v;const n=fromSave(o)||S;return STORY[5].steps[n.story.st].t;};
          return {di,ki,kingpin:at(2,ki-1),before:at(2,di-1),now:at(STORY_V,di),v:newState().storyV,cur:STORY_V};})()""")
        if r['di'] < 0 or r['ki'] != r['di'] + 1: bad.append(f'step order: {r}')
        if r['kingpin'] != 'Kingpin': bad.append(f'old Kingpin save moved: {r}')
        if r['before'] != STORY_BEFORE: bad.append(f'old save before the new step moved: {r}')
        if r['now'] != 'Down payment': bad.append(f'current save moved: {r}')
        if r['v'] != r['cur']: bad.append(f'new game storyV: {r}')
        await b.close()
        if errs: bad.append(f'page errors: {errs}')
        if bad:
            print('FAIL', bad); sys.exit(1)
        print('ok story step adds')

STORY_BEFORE = 'The whole menu'
asyncio.run(main())
