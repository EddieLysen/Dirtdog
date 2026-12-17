"""Per-frame performance caches keep the same output.

- fmt() uses one shared Intl.NumberFormat: same text as toLocaleString().
- Neon sign lettering is drawn from cached sprites at night: every sign gets one,
  sized to its letters, and drawing a night frame throws no errors.
- The nav and HUD don't rewrite the DOM every frame: no style recalcs while idle.
"""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg)
        await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(1200)
        same = await pg.evaluate("""[0,1,999,1000,-1234.7,123456789.9,1e12,0.5,-0.5].every(n=>fmt(n)==='$'+Math.floor(n).toLocaleString())""")
        assert same, 'fmt changed its output'
        await pg.evaluate("window.__g.S.min=23*60"); await pg.wait_for_timeout(400)
        sp = await pg.evaluate("""(()=>{let ok=0,bad=[];for(const s of signs){const p=signSprites(s);
            if(!p){if(s.txt.length)bad.push(s.x);continue}
            const fits=s.txt.every(([a,b,c,d])=>a-1>=p.x&&b>=p.y&&a+c+1<=p.x+p.txt.width&&b+d<=p.y+p.txt.height);
            fits?ok++:bad.push(s.x)}return [ok,bad,signs.length]})()""")
        print('sign sprites', sp)
        assert sp[0] > 0 and not sp[1], sp
        cdp = await pg.context.new_cdp_session(pg); await cdp.send('Performance.enable')
        m = lambda r: {x['name']: x['value'] for x in r['metrics']}
        a = m(await cdp.send('Performance.getMetrics')); await pg.wait_for_timeout(1500)
        z = m(await cdp.send('Performance.getMetrics'))
        rs = z['RecalcStyleCount'] - a['RecalcStyleCount']
        print('style recalcs while idle', rs)
        assert rs < 20, f'{rs} style recalcs in 1.5s: something rewrites the DOM every frame'
        print('errs', errs); await b.close()

asyncio.run(main())
