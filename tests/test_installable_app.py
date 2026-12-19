"""Installable app: manifest and icons load, the service worker registers over
http, the game opens again with no network, and recorded sounds are cached apart from the build."""
import asyncio,sys,os,threading,http.server,functools,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, ROOT
from playwright.async_api import async_playwright
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
async def main():
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=ROOT))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{srv.server_address[1]}/'
    m=json.load(open(os.path.join(ROOT,'manifest.webmanifest')))
    for ic in m['icons']: assert os.path.isfile(os.path.join(ROOT,ic['src'])),ic
    assert m['orientation']=='landscape' and m['start_url']=='./'
    async with async_playwright() as p:
        b=await p.chromium.launch(); ctx=await b.new_context(); pg=await ctx.new_page()
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(base+'index.html'); await pg.wait_for_timeout(800)
        assert await pg.evaluate("document.querySelector('link[rel=manifest]').href.endsWith('manifest.webmanifest')")
        await pg.evaluate("navigator.serviceWorker.ready.then(()=>1)")
        await pg.reload(); await pg.wait_for_timeout(800)
        assert await pg.evaluate("!!navigator.serviceWorker.controller")
        assert await pg.evaluate("caches.keys().then(k=>k.some(n=>n.startsWith('dirtdogs-/')))")
        # no network: the game still opens from the cache
        await ctx.set_offline(True)
        await pg.reload(); await pg.wait_for_timeout(1200)
        assert await pg.is_visible('#btnNew')
        assert await pg.evaluate("typeof window.__g==='object'")
        await ctx.set_offline(False)
        # recorded sounds go in a cache of their own that isn't named after the build, so it outlives an update;
        # a new revision of a sound replaces the old copy
        snd='audio/ui/sfx_bad-1.mp3'
        r=await pg.evaluate("""async (snd)=>{const keys=async()=>{const c=await caches.open('dirtdogs-/-audio-v1');return (await c.keys()).map(q=>q.url.split('/audio/')[1])};
          const inBuild=async()=>{for(const n of await caches.keys())if(!n.endsWith('audio-v1')&&(await (await caches.open(n)).keys()).some(q=>q.url.includes('.mp3')))return true;return false};
          await (await fetch(snd+'?v=1')).arrayBuffer();await new Promise(r=>setTimeout(r,300));const a=await keys();
          await (await fetch(snd+'?v=2')).arrayBuffer();await new Promise(r=>setTimeout(r,300));const b=await keys();
          return {a,b,inBuild:await inBuild(),names:await caches.keys()}}""",snd)
        tail=snd.split('audio/')[1]
        assert r['a']==[tail+'?v=1'] and r['b']==[tail+'?v=2'] and not r['inBuild'], r
        # the install button stays hidden until the browser offers an install
        assert not await pg.is_visible('#btnInstall')
        print('ok'); print('errs',errs); await b.close()
    srv.shutdown()
asyncio.run(main())
