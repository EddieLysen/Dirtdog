"""Admin tools: dev tools load only for whitelisted Google accounts (on the live site only with ?dev=1),
admin games save to the sandbox slot (never the real save), snapshots are shared through Cloud, a player's save can be
loaded read-only, and every Dev panel tab opens and works.
Runs against a fake window.Cloud with the same methods as js/core/cloud.js, so no network."""
import asyncio, sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

FAKE = """
(()=>{const K='__fake',db=()=>JSON.parse(localStorage.getItem(K)||'{}'),put=d=>localStorage.setItem(K,JSON.stringify(d));
let user=null,locked=false,slot='main',admin=null;
const C={enabled:true,env:window.__env||'test',get user(){return user;},get locked(){return locked;},get slot(){return slot;},onTakeover:null,onConflict:null,onStatus:null,
 init:async()=>{user=db().user||null;return user;},
 signIn:async()=>{const d=db();d.user={uid:'u1',email:window.__email||'rusty@example.com'};put(d);user=d.user;return user;},
 signOut:async()=>{const d=db();delete d.user;put(d);user=null;},
 load:async()=>{const d=db();return {save:d.main?d.main.data:null,day:d.main?d.main.day:0,ui:null};},
 save:async(text,day)=>{const d=db();d[slot]={data:text,day};put(d);return true;},
 backup:async(text,day)=>{const d=db();d.prev={data:text,day};put(d);},
 saveUI:()=>{},deleteAll:async()=>{},
 isAdmin:async()=>{if(admin!==null)return admin;const d=db();return admin=!!(user&&(d.admins||[]).includes(user.email));},
 useSandbox:()=>{if(!admin)return false;slot='sandbox';return true;},
 dev:{snapList:async()=>Object.entries(db().snaps||{}).map(([id,v])=>({id,...v,data:undefined})),
  snapGet:async id=>(db().snaps||{})[id]||null,
  snapPut:async(id,o)=>{const d=db();d.snaps=d.snaps||{};d.snaps[id]={...o,by:user.email};put(d);},
  snapDel:async id=>{const d=db();delete d.snaps[id];put(d);},
  playerSave:async(who)=>{const p=(db().players||{})[who];return p?{uid:'p9',data:p}:null;}}};
window.Cloud=C;})();
"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errs = []
        bad = []
        def need(c, m):
            if not c: bad.append(m)

        async def page(email, admins, env='test', query=''):
            pg = await b.new_page(viewport={'width': 1280, 'height': 860})
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.add_init_script("window.claude={use:async n=>null}")
            await pg.add_init_script(f"window.__email={json.dumps(email)}")
            await pg.add_init_script(f"window.__env={json.dumps(env)}")
            await pg.add_init_script(FAKE)
            await setup(pg)
            await pg.goto(GAME + query); await pg.wait_for_timeout(500)
            await pg.evaluate(f"localStorage.setItem('__fake',JSON.stringify({{admins:{json.dumps(admins)}}}))")
            await pg.click('#btnSignIn'); await pg.mouse.move(5,5); await pg.wait_for_timeout(900)
            return pg

        # A player who isn't on the whitelist never gets the tools.
        pg = await page('player@example.com', ['rusty@example.com'])
        need(await pg.evaluate("typeof window.__dev") == 'undefined', 'non-admin got dev tools')
        need(await pg.evaluate("!document.getElementById('devBadge')"), 'non-admin sees DEV badge')
        await pg.close()

        # On the live site an admin plays like everyone else: no tools, badge or sandbox...
        pg = await page('rusty@example.com', ['rusty@example.com'], env='live')
        need(await pg.evaluate("typeof window.__dev") == 'undefined', 'live admin got dev tools without ?dev=1')
        need(await pg.evaluate("!document.getElementById('devBadge')"), 'live admin sees DEV badge without ?dev=1')
        need(await pg.evaluate("Cloud.slot") == 'main', 'live admin not on the main save slot')
        await pg.close()
        # ...unless the address has ?dev=1.
        pg = await page('rusty@example.com', ['rusty@example.com'], env='live', query='?dev=1')
        need(await pg.evaluate("devWanted('live')") is True, 'devWanted ignores ?dev=1 on live')
        need(await pg.evaluate("typeof window.__dev") == 'object', 'live admin with ?dev=1 got no dev tools')
        await pg.close()

        # On staging an admin gets them right after sign-in, with no ?dev=1.
        pg = await page('rusty@example.com', ['rusty@example.com', 'eddie@example.com'])
        ev = pg.evaluate
        need(await ev("typeof window.__dev") == 'object', 'admin did not get dev tools')
        need(await ev("!!document.getElementById('devBadge')"), 'admin has no DEV badge')

        # The admin's real game, then a scenario: the real save must not change.
        await pg.click('#btnNew'); await pg.wait_for_timeout(400)
        await ev("window.__g.csEnd&&window.__g.csEnd();window.__g.closeModal();window.__g.S.dirty=777;window.__g.save()")
        real = await ev("JSON.parse(JSON.parse(localStorage.getItem('__fake')).main.data).dirty")
        need(real == 777, f'real save not written first ({real})')
        r = await ev("__dev.load('harbor')")
        need(r['ok'], f'admin load: {r}')
        f = await ev("JSON.parse(localStorage.getItem('__fake'))")
        need(json.loads(f['main']['data'])['dirty'] == 777, 'scenario overwrote the real save')
        need('sandbox' in f and json.loads(f['sandbox']['data'])['story']['ch'] == 3, 'scenario did not save to the sandbox')
        need(await ev("Cloud.slot") == 'sandbox', 'Cloud not switched to sandbox')

        # Shared snapshots go through Cloud.
        await ev("__dev.snap('Before Ines')")
        f = await ev("JSON.parse(localStorage.getItem('__fake'))")
        need('before-ines' in f.get('snaps', {}) and f['snaps']['before-ines']['by'] == 'rusty@example.com', 'snapshot not in cloud')
        await ev("__dev.load('fresh')")
        r = await ev("__dev.restore('Before Ines')")
        need(r['ok'] and await ev("window.__g.S.story.ch===3"), f'cloud restore: {r}')
        lst = await ev("__dev.snaps()")
        need('before-ines' in lst, f'snap list: {lst}')

        # A player's save, read-only, into the sandbox.
        pl = await ev("(()=>{const s=JSON.parse(__dev.exportState());s.day=41;s.dirty=4141;return JSON.stringify(s);})()")
        await ev("t=>{const d=JSON.parse(localStorage.getItem('__fake'));d.players={'kid@example.com':t};localStorage.setItem('__fake',JSON.stringify(d));}", pl)
        r = await ev("__dev.player('kid@example.com')")
        need(r['ok'] and await ev("window.__g.S.dirty===4141"), f'player load: {r}')
        f = await ev("JSON.parse(localStorage.getItem('__fake'))")
        need(json.loads(f['main']['data'])['dirty'] == 777, 'player load overwrote the real save')

        # The Dev panel: backtick opens it, every tab renders, buttons work.
        await pg.keyboard.press('`'); await pg.wait_for_timeout(200)
        need(await ev("document.getElementById('devPanel').classList.contains('open')"), 'backtick did not open the panel')
        tabs = await ev("[...document.querySelectorAll('#devPanel nav button')].map(b=>b.textContent)")
        print('tabs', tabs)
        for t in tabs:
            await ev(f"[...document.querySelectorAll('#devPanel nav button')].find(b=>b.textContent==='{t}').click()")
            await pg.wait_for_timeout(150)
            need(await ev("document.querySelector('#devPanel main').innerHTML.length>50"), f'tab {t} is empty')
            if t == 'Snapshots': await pg.wait_for_timeout(200)
        await ev("__dev.panel.tab('Start')")
        await ev("document.querySelector('#devPanel [data-x=\"sc:pinewood\"]').click()"); await pg.wait_for_timeout(300)
        need(await ev("window.__g.S.story.ch===4"), 'panel scenario button did nothing')
        await ev("__dev.panel.tab('Skills')")
        await pg.fill('#dSk_fish', '6'); await ev("document.querySelector('#devPanel [data-x=\"sk:fish\"]').click()"); await pg.wait_for_timeout(100)
        need(await ev("window.__devBridge('lvl')('fish')===6"), 'panel skill button did nothing')
        # Typing in the panel must not move the player.
        x0 = await ev("window.__g.S.px")
        await pg.focus('#dSk_fish'); await pg.keyboard.down('d'); await pg.wait_for_timeout(300); await pg.keyboard.up('d')
        need(await ev("window.__g.S.px") == x0, 'typing in the panel moved the player')
        await ev("__dev.panel.tab('Story')")
        await pg.select_option('#dCh', '5'); await ev("document.querySelector('#devPanel [data-x=\"story\"]').click()"); await pg.wait_for_timeout(100)
        need(await ev("window.__g.S.story.ch===5"), 'panel story jump did nothing')
        await ev("__dev.panel.tab('State')")
        await pg.fill('#dPath', 'home'); await ev("document.querySelector('#devPanel [data-x=\"read\"]').click()")
        need('love' in await pg.input_value('#dJson'), 'state read did not show home')
        need('DEV STATE' in await pg.inner_text('#devBadge'), 'badge does not say DEV STATE')
        await pg.screenshot(path='dev_panel.png')
        await ev("__dev.panel.close()")

        print('problems', bad)
        print('errs', errs)
        await b.close()
        if bad: raise SystemExit(1)
asyncio.run(main())
