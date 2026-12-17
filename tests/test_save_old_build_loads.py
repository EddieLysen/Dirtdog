import asyncio,sys,json,re
import os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME, OLD_BUILD
from playwright.async_api import async_playwright
import subprocess,time,atexit
ROOT=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
_srv=subprocess.Popen([sys.executable,'-m','http.server','8765','--directory',ROOT],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);atexit.register(_srv.terminate);time.sleep(1)
B='http://localhost:8765/'
KEYS="['day','dirty','clean','rep','cred','story','xp','props','gear','stats','trink','home','potsOwned','unlock','side','shares','wear','chips']"
async def comp(pg):
    t=await pg.evaluate("document.body.innerText");m=re.search(r'COMPLETION\s*([\d.]+)%',t,re.I);return m.group(1) if m else '?'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(viewport={'width':1280,'height':800}); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await setup(pg); await pg.goto(B+'tests/fixtures/old_build.html'); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(800)
        await pg.evaluate("document.querySelectorAll('#foot button').forEach(b=>{if(/No|Skip|Close|Leave|later/i.test(b.textContent))b.click()})")
        G='window.__g.S'
        await pg.evaluate(f"""(()=>{{const S={G};S.day=73;S.dirty=48200;S.clean=212500;S.rep=900;S.cred=24;S.story={{ch:5,st:2}};
          S.xp.grow=3000;S.xp.hustle=2400;S.xp.player=900;S.xp.thief=60;S.xp.chem=0;S.xp.fish=1800;S.props.apt=true;S.props.laundry=true;S.props.trap=true;S.props.wh=true;S.unlock.harbor=true;S.unlock.canyon=true;S.unlock.hill=true;
          S.gear.rod=2;S.gear.can=3;S.gear.shoes=2;S.gear.phone=2;S.potsOwned=8;S.stats.fished=310;S.stats.species={{sardine:20,tuna:4,sturgeon:1,kingfish:1}};S.stats.sold=900;S.stats.harvested=420;
          S.trink=['t_coin','t_hat',null];S.home.love=88;S.shares={{GCR:40}};
          for(const s of ['candy','vipers'])S.side[s].st=9;
          window.__g.addItem('fish_tuna',3);window.__g.addItem('l_ring',2);}})()""")
        await pg.evaluate("window.__g.endDay('apt')"); await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelectorAll('#foot button').forEach(b=>b.click())")
        before=json.loads(await pg.evaluate(f"JSON.stringify(Object.fromEntries({KEYS}.map(k=>[k,{G}[k]])))"))
        inv_before=await pg.evaluate(f"{G}.inv.filter(Boolean).map(s=>s.id+':'+s.n).join(',')")
        c1=await comp(pg); print('OLD build completion',c1,'day',before['day'],'inv',inv_before)
        raw_len=await pg.evaluate("localStorage.getItem('g2g_save').length"); print('save bytes',raw_len)
        # ---- open the NEW build at the same address
        await pg.goto(B+'index.html'); await pg.wait_for_timeout(900)
        print('title buttons',(await pg.inner_text('#title'))[:160].replace('\n',' | '))
        await pg.click('#btnLoad'); await pg.wait_for_timeout(1200)
        after=json.loads(await pg.evaluate(f"JSON.stringify(Object.fromEntries({KEYS}.map(k=>[k,{G}[k]])))"))
        inv_after=await pg.evaluate(f"{G}.inv.filter(Boolean).map(s=>s.id+':'+s.n).join(',')")
        diffs=[]
        def walk(a,b,path=''):
            if isinstance(a,dict):
                for k in a: 
                    if k not in b: diffs.append(path+'/'+k+' MISSING')
                    else: walk(a[k],b[k],path+'/'+k)
            elif a!=b: diffs.append(f"{path}: {a} -> {b}")
        walk(before,after)
        print('changed fields:',diffs[:20]); print('inv same:',inv_before==inv_after, inv_after)
        print('NEW build completion',await comp(pg),'season',(await pg.inner_text('#clock')).split('\n')[0])
        print('levels',await pg.evaluate("['grow','hustle','player','thief','chem','fish'].map(k=>k+':'+window.__g.S.xp[k]).join(' ')"),await pg.evaluate("document.querySelector('#hud')?document.querySelector('#hud').innerText.replace(/\\n/g,' '):''"))
        print('backup kept:',await pg.evaluate("!!localStorage.getItem('g2g_save_backup')"))
        # play a bit
        await pg.keyboard.press('p'); await pg.wait_for_timeout(300); await pg.keyboard.press('Escape')
        await pg.evaluate("window.__g.endDay('apt')"); await pg.wait_for_timeout(2500)
        await pg.evaluate("window.__g.closeModal()")
        print('after a day: day',await pg.evaluate(f"{G}.day"),'clean',await pg.evaluate(f"{G}.clean"))
        await pg.screenshot(path='mig.png')
        print('errs',errs); await b.close()
asyncio.run(main())
