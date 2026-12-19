"""Cloud saves: sign-in gate, moving an old browser save into the account,
the pick-one prompt, saving to the cloud, and pausing when another device takes over.
A save identical to the last one the cloud confirmed is not sent again.
Runs against a fake window.Cloud (same methods as the real one in index.html),
so it needs no network or Firebase project."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
# Fake Cloud: keeps the "server" in localStorage under __fake so it survives reloads.
FAKE = """
(()=>{const K='__fake',db=()=>JSON.parse(localStorage.getItem(K)||'{}'),put=d=>localStorage.setItem(K,JSON.stringify(d));
let user=null,locked=false;
const C={enabled:true,env:'test',get user(){return user;},get locked(){return locked;},onTakeover:null,onConflict:null,onStatus:null,
 init:async()=>{user=db().user||null;return user;},
 signIn:async()=>{const d=db();d.user={uid:'u1',email:'player@example.com'};put(d);user=d.user;return user;},
 signOut:async()=>{const d=db();delete d.user;put(d);user=null;},
 load:async()=>{const d=db();return {save:d.main?d.main.data:null,day:d.main?d.main.day:0,ui:d.ui||null};},
 save:async(text,day)=>{if(locked)return false;const d=db();d.main={data:text,day,rev:((d.main&&d.main.rev)||0)+1};d.writes=(d.writes||0)+1;put(d);if(C.onStatus)C.onStatus('saved');return true;},
 backup:async(text,day)=>{const d=db();d.prev={data:text,day};put(d);},
 saveUI:ui=>{const d=db();d.ui=ui;put(d);},
 deleteAll:async()=>{const d=db();delete d.main;delete d.prev;delete d.ui;put(d);},
 takeover:()=>{locked=true;if(C.onStatus)C.onStatus('paused');C.onTakeover();}};
window.Cloud=C;})();
"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.add_init_script("window.claude={use:async n=>null}"); await pg.add_init_script(FAKE)
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(600)
        vis=lambda: pg.evaluate("['btnSignIn','btnNew','btnLoad'].filter(i=>getComputedStyle(document.getElementById(i)).display!=='none').join(',')")
        v=await vis(); print('signed out shows',v); assert v=='btnSignIn',v
        # An old browser save from before cloud saves.
        # Build a real pre-cloud save: start a local-mode game in a second page without the fake
        pg2=await b.new_page(); await pg2.add_init_script("window.claude={use:async n=>null}"); await setup(pg2); await pg2.goto(GAME); await pg2.wait_for_timeout(600)
        await pg2.click('#btnNew'); await pg2.wait_for_timeout(400)
        old=await pg2.evaluate("window.__g.S.day=9;window.__g.S.dirty=909;JSON.stringify(window.__g.S)"); await pg2.close()
        await pg.evaluate("t=>{localStorage.clear();localStorage.setItem('g2g_save',t);localStorage.setItem('g2g_ui',JSON.stringify({q:true}))}",old)
        await pg.reload(); await pg.wait_for_timeout(600)
        await pg.click('#btnSignIn'); await pg.wait_for_timeout(500)
        v=await vis(); print('signed in shows',v); assert v=='btnNew,btnLoad',v
        st=await pg.evaluate("({fake:JSON.parse(localStorage.getItem('__fake')),old:localStorage.getItem('g2g_save'),ui:localStorage.getItem('g2g_ui')})")
        print('imported day',st['fake']['main']['day'],'local cleared',st['old'] is None and st['ui'] is None,'ui moved',st['fake'].get('ui'))
        assert st['fake']['main']['day']==9 and st['old'] is None and st['fake'].get('ui')=={'q':True}
        print('acct',await pg.inner_text('#acct'))
        await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        print('loaded',await pg.evaluate("[window.__g.S.day,window.__g.S.dirty]"))
        await pg.evaluate("window.__g.closeModal();window.__g.S.dirty=1234;window.__g.save()"); await pg.wait_for_timeout(200)
        d=await pg.evaluate("JSON.parse(JSON.parse(localStorage.getItem('__fake')).main.data).dirty"); print('cloud dirty',d); assert d==1234
        assert await pg.evaluate("localStorage.getItem('g2g_save')") is None, 'wrote localStorage in cloud mode'
        # Saving again with nothing changed since the cloud confirmed the last save sends nothing; a change does.
        # (the checks run inside one script call, so the game clock doesn't move between the saves)
        r=await pg.evaluate("""(async()=>{const g=window.__g,w=()=>JSON.parse(localStorage.getItem('__fake')).writes;
          await g.save();const w0=w();const ok=await g.save();const same=w()-w0;
          g.S.dirty=1235;await g.save();const changed=w()-w0;
          g.S.dirty=1234;await g.save();const back=w()-w0;return {ok,same,changed,back}})()""")
        assert r=={'ok':True,'same':0,'changed':1,'back':2}, r
        d=await pg.evaluate("JSON.parse(JSON.parse(localStorage.getItem('__fake')).main.data).dirty"); assert d==1234
        print('status',await pg.inner_text('#cloudSt'))
        # Another device takes over: modal, and saves stop.
        await pg.evaluate("Cloud.takeover()"); await pg.wait_for_timeout(200)
        print('takeover modal',await pg.inner_text('#mt'))
        await pg.evaluate("window.__g.S.dirty=5;window.__g.save()"); await pg.wait_for_timeout(100)
        d=await pg.evaluate("JSON.parse(JSON.parse(localStorage.getItem('__fake')).main.data).dirty"); assert d==1234,d
        # Both a cloud save and an old browser save: the player picks one.
        await pg.evaluate("t=>{const o=JSON.parse(t);o.day=3;localStorage.setItem('g2g_save',JSON.stringify(o));}",old)
        await pg.reload(); await pg.wait_for_timeout(700)
        print('picker',await pg.inner_text('#mt'),'|',await pg.inner_text('#foot'))
        await pg.evaluate("[...document.querySelectorAll('#foot button')].find(b=>/This browser/.test(b.textContent)).click()"); await pg.wait_for_timeout(300)
        f=await pg.evaluate("JSON.parse(localStorage.getItem('__fake'))")
        print('picked day',f['main']['day'],'backup day',f['prev']['day']); assert f['main']['day']==3 and f['prev']['day']==9
        v=await vis(); assert v=='btnNew,btnLoad',v
        # Sign out hides the game again.
        await pg.evaluate("[...document.querySelectorAll('#acct a')].find(a=>a.textContent==='Sign out').click()"); await pg.wait_for_timeout(200)
        v=await vis(); print('after sign out',v); assert v=='btnSignIn',v
        # A load the server refuses shows why instead of hanging on "Loading your game…".
        pg3=await b.new_page(); await pg3.add_init_script("window.claude={use:async n=>null}"); await pg3.add_init_script(FAKE)
        await pg3.add_init_script("Cloud.load=async()=>{throw Object.assign(new Error('denied'),{code:'permission-denied'})}")
        await setup(pg3); await pg3.goto(GAME); await pg3.wait_for_timeout(600)
        await pg3.click('#btnSignIn'); await pg3.wait_for_timeout(400)
        t=await pg3.inner_text('#acct'); print('refused load',t); assert 'refused' in t and 'Loading' not in t,t
        await pg3.close()
        print('errs',errs); await b.close()
if __name__=="__main__": asyncio.run(main())
