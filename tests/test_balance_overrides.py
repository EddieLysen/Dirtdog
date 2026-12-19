"""Balance overrides (js/data/tuning.js): Firestore config overrides the code's defaults at boot, bad or unknown
keys are refused, and the Dev panel's Balance tab saves a new revision, logs it, and loads an old one back.
Runs against a fake window.Cloud (no network); tests/cloud-emu checks the real Firestore rules."""
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

FAKE = """
(()=>{let user=null,admin=true;const cfg={dev:%s,live:{overrides:{},rev:0}},log={dev:[],live:[]};
window.__cfg=cfg;window.__log=log;
window.Cloud={enabled:true,env:'dev',config:null,get user(){return user;},locked:false,slot:'main',
 init:async()=>{window.Cloud.config=JSON.parse(JSON.stringify(cfg.dev));return null;},
 signIn:async()=>(user={uid:'u1',email:'rusty@example.com'}),signOut:async()=>{user=null;},
 load:async()=>({save:null,day:0,ui:null}),save:async()=>true,backup:async()=>{},saveUI:()=>{},deleteAll:async()=>{},
 isAdmin:async()=>admin,useSandbox:()=>true,
 dev:{snapList:async()=>[],snapGet:async()=>null,snapPut:async()=>{},snapDel:async()=>{},playerSave:async()=>null,
  configGet:async w=>JSON.parse(JSON.stringify(cfg[w])),
  configPut:async(w,overrides,rev,note,changed)=>{if(rev!==cfg[w].rev+1)throw Object.assign(new Error('stale'),{code:'permission-denied'});
   cfg[w]={overrides,rev,by:user.email,note};log[w].unshift({overrides,rev,by:user.email,note,changed});},
  configLog:async w=>log[w]}};})();
"""
START = {'overrides': {'BAL.casinoFee': 0.2, 'STRAINS.kush.base': 40, 'BAL.kushYield': [3, 3, 4, 4],
                       'BAL.nope': 1, 'BAL.layLow.cash': 'lots', 'STRAINS.kush.name': 7, 'BAL.missedDinner': -1},
         'rev': 3, 'by': 'eddie@example.com'}


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs, bad = [], []
        def need(c, m):
            if not c: bad.append(m)

        # No cloud (file://): defaults, nothing applied.
        pg = await b.new_page()
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(400)
        ev = pg.evaluate
        need(await ev("BAL.casinoFee===0.12 && STRAINS.kush.base===35"), 'defaults changed without cloud')
        need(await ev("Object.keys(TUNE.applied).length===0"), 'something applied without cloud')
        paths = await ev("tuneList().map(r=>r.path)")
        for want in ['BAL.casinoFee', 'BAL.deliveryMult', 'BAL.kushYield', 'BAL.layLow.cash', 'STRAINS.kush.base', 'STRAINS.glue.seed']:
            need(want in paths, f'{want} not tunable')
        need('BAL.heatBands' not in paths and 'STRAINS.kush.name' not in paths, 'non-number settings listed')
        await pg.close()

        # Cloud config at boot: good keys apply before any game, bad ones are refused and leave the default.
        pg = await b.new_page(viewport={'width': 1280, 'height': 860})
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(FAKE % json.dumps(START))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(500)
        ev = pg.evaluate
        need(await ev("BAL.casinoFee===0.2 && casinoFee(100)===20"), 'casinoFee override not applied')
        need(await ev("STRAINS.kush.base===40"), 'strain price override not applied')
        need(await ev("JSON.stringify(BAL.kushYield)==='[3,3,4,4]'"), 'array override not applied')
        need(await ev("TUNE.rev===3"), 'rev not recorded')
        refused = await ev("TUNE.refused")
        need(set(refused) == {'BAL.nope', 'BAL.layLow.cash', 'STRAINS.kush.name', 'BAL.missedDinner'}, f'refused: {refused}')
        need(await ev("BAL.layLow.cash===25 && BAL.missedDinner===2 && STRAINS.kush.name==='Alley Kush'"), 'refused key changed a value')
        need(await ev("tuneDefault('BAL.casinoFee')===0.12"), 'defaults snapshot was overridden')

        # The Balance tab: shows the doc, saves a new rev with a log entry, rolls back.
        await pg.click('#btnSignIn'); await pg.mouse.move(5, 5); await pg.wait_for_timeout(500)
        await ev("devTools()"); await pg.wait_for_timeout(800)
        await ev("__dev.panel.tab('Balance')"); await pg.wait_for_timeout(300)
        need(await ev("document.querySelector('[data-p=\"BAL.casinoFee\"]').value") == '0.2', 'tab did not show override')
        need('Not in this build' in await ev("document.querySelector('#dBalRows').textContent"), 'stale keys not flagged')
        need(await ev("document.querySelector('[data-p=\"BAL.missedDinner\"]').style.borderColor") != '', 'bad stored value not marked')
        # A known key with a bad stored value must be fixed (here: cleared) before saving.
        await pg.fill('[data-p="BAL.layLow.cash"]', '')
        await pg.fill('[data-p="BAL.missedDinner"]', '')
        await pg.fill('[data-p="BAL.casinoFee"]', '0.15')
        await pg.fill('[data-p="STRAINS.kush.base"]', '')
        await pg.fill('[data-p="BAL.deliveryMult"]', '1.3')
        await pg.fill('#dBalNote', 'test change')
        await pg.click('[data-x="balSave"]'); await pg.wait_for_timeout(300)
        doc = await ev("__cfg.dev")
        need(doc['rev'] == 4, f'rev not bumped: {doc}')
        ov = doc['overrides']
        need(ov.get('BAL.casinoFee') == 0.15 and ov.get('BAL.deliveryMult') == 1.3, f'saved wrong values: {ov}')
        need('STRAINS.kush.base' not in ov, 'cleared box still saved')
        need(ov.get('BAL.nope') == 1, 'unknown key from a newer build was dropped')
        lg = await ev("__log.dev")
        need(len(lg) == 1 and set(lg[0]['changed']) == {'BAL.casinoFee', 'BAL.deliveryMult', 'STRAINS.kush.base', 'BAL.layLow.cash', 'BAL.missedDinner'}, f'log: {lg}')
        need(await ev("BAL.casinoFee===0.2"), 'save changed the running game (should wait for reload)')
        # A bad value is refused before anything is written.
        await pg.fill('[data-p="BAL.casinoFee"]', 'abc')
        await pg.click('[data-x="balSave"]'); await pg.wait_for_timeout(200)
        need(await ev("__cfg.dev.rev") == 4, 'bad value was saved')
        need('needs a number' in await ev("document.querySelector('#devPanel footer').textContent"), 'bad value not explained')
        # Roll back: load the log entry into the boxes, then save.
        await ev("__log.dev.push({overrides:{'BAL.casinoFee':0.1},rev:1,by:'x',changed:['BAL.casinoFee']})")
        await ev("__dev.panel.tab('Balance')"); await pg.wait_for_timeout(300)
        await pg.click('[data-x="balRev:1"]'); await pg.wait_for_timeout(100)
        await pg.click('[data-x="balSave"]'); await pg.wait_for_timeout(300)
        doc = await ev("__cfg.dev")
        need(doc['rev'] == 5 and doc['overrides'].get('BAL.casinoFee') == 0.1 and 'BAL.deliveryMult' not in doc['overrides'], f'rollback: {doc}')
        need('Roll back to rev 1' in (doc.get('note') or ''), 'rollback note missing')
        # Live: opening config/live and filling it from dev.
        await pg.select_option('#dBalEnv', 'live'); await pg.click('[data-x="balEnv"]'); await pg.wait_for_timeout(300)
        await pg.click('[data-x="balCopy"]'); await pg.wait_for_timeout(200)
        await pg.click('[data-x="balSave"]'); await pg.wait_for_timeout(300)
        need(await ev("__cfg.live.rev===1 && __cfg.live.overrides['BAL.casinoFee']===0.1"), 'fill from dev + save to live failed')
        await pg.screenshot(path='dev_balance.png')
        await pg.close()

        print('problems', bad)
        print('errs', errs)
        await b.close()
        if bad or errs: raise SystemExit(1)
asyncio.run(main())
