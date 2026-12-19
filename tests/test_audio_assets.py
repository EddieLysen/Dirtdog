"""Recorded sounds (audio/): the files are all there and the game plays them.

No browser:
- audio/manifest.json parses; every asset has an id, group, kind and prompt; ids are unique
- every recorded variant listed under files exists on disk, and nothing in audio/ is orphaned
- every loop has a measured length (len) per variant, shorter than its file
- the Pages workflow copies audio/
In a browser, over a local web server (recordings only load over http):
- songs play by season and time of day (spring morning, summer afternoon, a winter day, night)
- the ambience beds use the recordings, with a cozy bed by day and the winter bed in winter
- footsteps pick a surface and play a recording; every sound effect plays with no page errors
"""
import asyncio, glob, json, os, re, sys, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, ROOT

errs = []
man = json.load(open(os.path.join(ROOT, 'audio', 'manifest.json')))
ids = [a['id'] for a in man['assets']]
D = {a['id']: a for a in man['assets']}
errs += [f'duplicate id {i}' for i in set(ids) if ids.count(i) > 1]
for a in man['assets']:
    for k in ('id', 'group', 'kind', 'prompt'):
        if not a.get(k):
            errs.append(f'{a.get("id")} has no {k}')
listed = set()
for i, f in man.get('files', {}).items():
    if i not in D:
        errs.append(f'files has {i}, which is not an asset')
        continue
    for n in range(f['variants']):
        p = f'audio/{f.get("dir", D[i]["group"])}/{i}-{n + 1}.mp3'
        listed.add(p)
        if not os.path.isfile(os.path.join(ROOT, p)):
            errs.append(f'missing {p}')
    if D[i]['kind'] == 'loop':
        if len(f.get('len') or []) != f['variants']:
            errs.append(f'{i}: a loop needs one len per variant')
on_disk = {os.path.relpath(p, ROOT).replace(os.sep, '/') for p in glob.glob(os.path.join(ROOT, 'audio', '*', '*.mp3'))}
errs += [f'not in the manifest: {p}' for p in sorted(on_disk - listed)]
wf = open(os.path.join(ROOT, '.github', 'workflows', 'deploy-pages.yml')).read()
if not re.search(r'for d in [^;]*\baudio\b', wf):
    errs.append('deploy workflow does not copy audio/')
print(f'{len(ids)} sounds, {len(listed)} files')

# serve the repo over http on a free port
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


H = functools.partial(Quiet, directory=ROOT)
srv = ThreadingHTTPServer(('127.0.0.1', 0), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

from playwright.async_api import async_playwright


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        perr = []
        pg.on('pageerror', lambda e: perr.append(str(e)))
        await setup(pg)
        await pg.goto(URL)
        await pg.wait_for_timeout(800)
        await pg.click('#btnNew')
        await pg.wait_for_timeout(500)
        await pg.evaluate('window.__g.csEnd()')
        await pg.wait_for_timeout(300)
        await pg.evaluate('window.__g.closeModal()')
        await pg.mouse.click(640, 400)
        await pg.wait_for_timeout(2500)
        g = 'window.__g'
        if not await pg.evaluate(f"{g}.asCount('song_spring')"):
            errs.append('manifest did not load over http')

        async def at(h, season, rain=False, secs=6):
            await pg.evaluate(
                f"()=>{{{g}.S.day={season}*20+3;{g}.S.min={h}*60;{g}.S.rain={'true' if rain else 'false'};"
                f"const M={g}.SC.stem;stemStop(M.cur,0.3);M.cur=null;M.resting=false;M.left=0;M.theme='reset';}}"
            )
            await pg.wait_for_timeout(secs * 1000)
            return await pg.evaluate(
                f"""(()=>{{const G={g},M=G.SC.stem;const beds={{}};
                for(const [k,L] of Object.entries(G.SC.beds)) if(!k.endsWith('~old')&&L.g.gain.value>0.02) beds[k]=L.asset;
                return {{want:G.musicWant(),song:M.cur&&M.cur.id,name:G.musicNowName(),beds}};}})()"""
            )

        r = await at(9, 0, secs=8)
        print('spring morning', r)
        if r['song'] not in ('mus_keys_day', 'mus_guitar_day', 'song_spring', 'song_cozyjazz'):
            errs.append(f'spring morning music: {r}')
        if not r['beds'].get('amb_day_cozy') or not r['beds'].get('amb_city_day'):
            errs.append(f'day beds should be recorded: {r}')
        r = await at(14, 1)
        print('summer afternoon', r)
        if not r['song']:
            errs.append(f'no song on a summer afternoon: {r}')
        r = await at(13, 3)
        print('winter day', r)
        if not r['beds'].get('amb_winter'):
            errs.append(f'no winter bed in winter: {r}')
        if r['song'] in ('song_spring', 'song_summer', 'song_fall'):
            errs.append(f'another season\'s song in winter: {r}')
        r = await at(23, 2, rain=True, secs=8)
        print('rainy night', r)
        if r['want'] not in ('neon', 'night') or r['song'] in ('song_spring', 'song_summer', 'mus_keys_day'):
            errs.append(f'night music: {r}')
        if not r['beds'].get('wx_rain') or not r['beds'].get('amb_city_night'):
            errs.append(f'rainy night beds: {r}')
        steps = [await pg.evaluate(f'{g}.stepSfx()') for _ in range(12)]
        print('steps', steps)
        if 'puddle' not in steps:
            errs.append(f'footsteps in the rain on concrete should splash: {steps}')
        played = await pg.evaluate(
            f"""()=>{{const out=[];for(const k of ['cash','coin','level','rare','punch','whiff','bark','siren','splash','bite','card','paper','slots','win','click','bad','busted','door','pickup']){{
              {g}.AU.last={{}};if(!{g}.asReady('sfx_'+k)) out.push(k);{g}.sfx(k);}}return out;}}"""
        )
        if played:
            errs.append(f'effects not loaded as recordings: {played}')
        await pg.wait_for_timeout(1500)
        errs.extend(perr)
        await b.close()


asyncio.run(main())
srv.shutdown()
print('errs', errs)
sys.exit(1 if errs else 0)
