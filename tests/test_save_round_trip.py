"""Save round trip: a save from this build reloads unchanged, defaults merge at every depth,
and the game saves when the tab is hidden or closed."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        ev=pg.evaluate
        # A busy late-game state: money, story, skills, property, items everywhere, texts, stocks.
        await ev("""(()=>{const g=window.__g,S=g.S;S.day=88;S.dirty=51234;S.clean=203400;S.rep=950;S.cred=30;S.story={ch:5,st:1};
          Object.assign(S.xp,{grow:3200,hustle:2500,player:900,fish:1900,thief:400,chem:300});
          for(const k in S.props)S.props[k]=true;for(const k in S.unlock)S.unlock[k]=true;
          S.stats.species={sardine:20,tuna:4};S.home.got={bike:true};S.side.vipers.st=3;S.side.vipers.beat=['a','b'];
          for(let i=0;i<30;i++)g.addItem(i%2?'fish_tuna':'seed_kush',3);
          S.chests.wh[5]={id:'l_ring',n:2};S.plants.wh[2]={k:'kush',g:3};S.shares={GCR:40};S.basis={GCR:400};
          S.case={sev:3,raw:3,parts:[['x',3]]};})()""")
        # 1. A save written by this build loads back to the same state (after one normalising load).
        r=await ev("""(()=>{const t0=JSON.stringify(window.__g.S);const a=JSON.stringify(fromSave(JSON.parse(t0)));
          const b=JSON.stringify(fromSave(JSON.parse(a)));
          const diff=(x,y,p='')=>{if(JSON.stringify(x)===JSON.stringify(y))return[];if(typeof x!=='object'||typeof y!=='object'||!x||!y||Array.isArray(x)!==Array.isArray(y))return[p];
            return [...new Set([...Object.keys(x),...Object.keys(y)])].flatMap(k=>diff(x[k],y[k],p+'.'+k));};
          return {stable:a===b,firstLoad:diff(JSON.parse(t0),JSON.parse(a)).slice(0,20),len:t0.length};})()""")
        assert r['stable'], 'loading a save twice changes it'
        # Loading marks owned items as seen (the ring went into a chest without addItem); nothing else may change.
        assert [d for d in r['firstLoad'] if not d.startswith('.seen.')]==[], f"a fresh save changed on load: {r['firstLoad']}"
        print('round trip ok, save bytes',r['len'])
        # 2. Defaults fill in at any depth; saved values, arrays and nulls win.
        m=await ev("""(()=>{const d={a:1,o:{x:1,deep:{y:2,z:3}},arr:[1,2],n:{q:1}};
          mergeDefaults(d,{o:{deep:{y:9}},arr:[7],n:null,extra:5});return d;})()""")
        assert m=={'a':1,'o':{'x':1,'deep':{'y':9,'z':3}},'arr':[7],'n':None,'extra':5},m
        f=await ev("""(()=>{const o=JSON.parse(JSON.stringify(window.__g.S));delete o.side.heist.k;delete o.home.got;delete o.home.dinners;
          const s=fromSave(o);return [s.side.heist.k,s.home.got,s.home.dinners,s.side.vipers.beat,s.stats.species.tuna];})()""")
        assert f==[0,{},0,['a','b'],4],f
        # 3. Leaving the page saves; nothing is written when nothing changed.
        await ev("window.__g.S.day=91")
        await ev("dispatchEvent(new Event('pagehide'))")
        t=await ev("localStorage.getItem('g2g_save')"); assert t and json.loads(t)['day']==91,'pagehide did not save'
        await ev("window.__saves=0;const o=localStorage.setItem.bind(localStorage);localStorage.setItem=(k,v)=>{if(k==='g2g_save')window.__saves++;o(k,v)}")
        # Two in a row (pagehide follows visibilitychange): the second finds nothing new to save.
        await ev("window.__g.S.day=93;dispatchEvent(new Event('pagehide'));dispatchEvent(new Event('pagehide'))")
        assert await ev("window.__saves")==1,'saved again with no change'
        await ev("window.__g.S.day=92;Object.defineProperty(document,'visibilityState',{value:'hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'))")
        assert json.loads(await ev("localStorage.getItem('g2g_save')"))['day']==92,'hiding the tab did not save'
        # A save written by something else (an import, another tab) is not overwritten on the way out.
        await ev("localStorage.setItem('g2g_save',JSON.stringify({...window.__g.S,day:500}));window.__g.S.day=94;dispatchEvent(new Event('pagehide'))")
        assert json.loads(await ev("localStorage.getItem('g2g_save')"))['day']==500,'overwrote a save written elsewhere'
        assert not errs, errs
        print('PASS test_save_round_trip')
        await b.close()
asyncio.run(main())
