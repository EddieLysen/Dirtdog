"""New farm and item art: pots, plants, water drop, chest, pickpocket mask, slot icons with rarity frames."""
import asyncio, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg = await b.new_page(viewport={'width': 1280, 'height': 800})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(1000)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.keyboard.press('2'); await pg.wait_for_timeout(200)
        ev = lambda j: pg.evaluate(j)
        r = await ev("""(()=>{
          const out={};
          for (const st of Object.keys(STRAINS)) for (let s=0;s<5;s++){const c=plantSprite(st,s); if(c.width!==24||c.height!==30) out.bad=(out.bad||'')+st+s;}
          out.pot=[potSprite(false,false).width,potSprite(true,true).height];
          out.chest=chestSprite().width;
          out.mask=maskBubble('#b06aff').width;
          out.slot=slotIcon('can').startsWith('data:image');
          out.rar=itemRar('top_dogfather')!=='' && itemRar('can')==='';
          return out;})()""")
        print(r)
        assert 'bad' not in r, r
        assert r['pot'] == [24, 40] and r['chest'] == 18 and r['mask'] == 20 and r['slot'] and r['rar'], r
        # a full alley of pots at every stage draws with no errors, upgraded and not
        await ev("""(()=>{const S=window.__g.S;S.potsOwned=8;S.plants.alley=['kush','glue','violet','poppy','coca','kush','glue','violet']
          .map((s,i)=>({strain:s,days:i,w:i%2}));S.px=9*16+8;S.py=10*16+8;S.inv[3]={id:'top_dogfather',n:1};})()""")
        await pg.wait_for_timeout(400)
        await ev("window.__g.S.gear.pots=true"); await pg.wait_for_timeout(300)
        await pg.keyboard.press('i'); await pg.wait_for_timeout(300)
        big = await ev("document.querySelectorAll('#modal img.ic.big').length")
        assert big >= 2, big
        await pg.screenshot(path='look_farm.png')
        print('errs', errs); await b.close()

asyncio.run(main())
