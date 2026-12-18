"""Crates: the reel, real items with quality, duplicates to Scrap, bad-luck protection, keys and street crates,
drop lists, open all, the trophy case and set rewards, Scrap trade at Logan's, old saves."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        # every pool has items and each is a real item with an icon
        pools=await ev(f"{g}.CR_POOL"); assert all(len(pools[r])>=4 for r in pools), pools
        assert await ev(f"Object.values({g}.CR_POOL).flat().every(id=>ITEMS[id]&&icon(id).length>50)")
        # the journal shows crates; tapping one shows what's inside with odds
        await ev(f"{S}.crates={{common:3,rare:1,epic:0,legendary:0,street:1}};{g}.journal('crates')"); await pg.wait_for_timeout(150)
        await pg.click("[data-crate='common']"); await pg.wait_for_timeout(150)
        body=await pg.inner_text('#body'); assert '60%' in body and 'Bad-luck protection' in body, body[:200]
        await pg.screenshot(path='crate_info.png')
        # open: the reel plays, then the result
        await ev("window.__crateSlow=true"); await pg.click("#foot button:has-text('Open') >> nth=0"); await pg.wait_for_timeout(1500)
        assert await ev("getComputedStyle(document.getElementById('crt')).display")=='flex'
        assert await pg.locator('#crtStrip .crt-t').count()==44
        await pg.screenshot(path='crate_reel.png')
        await pg.keyboard.press(' '); await pg.wait_for_timeout(2300)   # skip lands it
        assert 'Nice' in await pg.inner_text('#foot'); assert await ev(f"{S}.crates.common")==2
        await pg.screenshot(path='crate_result.png')
        await ev(f"window.__crateSlow=false;{g}.closeModal()")
        # a street crate needs a key
        await ev(f"{S}.keys=0;{g}.openCrate('street')"); assert await ev(f"{S}.crates.street")==1
        await ev(f"{g}.giveKey(1,'')"); assert await ev(f"{g}.cratesOpenable()")==4
        # open all: summary, everything spent
        await ev(f"{g}.openAllCrates()"); await pg.wait_for_timeout(1500)
        assert 'Opened 4 crates' in await pg.inner_text('#mt'), await pg.inner_text('#mt')
        assert await ev(f"{g}.cratesOpenable()")==0 and await ev(f"{S}.keys")==0
        await ev(f"{g}.closeModal()")
        # bad-luck protection: 10 commons in a row guarantee an Epic or better
        await ev(f"{S}.pity={{e:9,l:0}};Math.random=()=>0.01;{S}.crates.common=1;{g}.openCrate('common')"); await pg.wait_for_timeout(600)
        assert 'Epic' in await pg.inner_text('#mt'), await pg.inner_text('#mt')
        assert await ev(f"{S}.pity.e")==0
        await ev(f"{g}.closeModal();{S}.pity={{e:0,l:39}};{S}.crates.common=1;{g}.openCrate('common')"); await pg.wait_for_timeout(600)
        assert 'Legendary' in await pg.inner_text('#mt')
        await ev(f"{g}.closeModal()")
        # quality, better copies and duplicates
        await ev(f"delete {S}.cfound.top_teal_bomber;removeItem('top_teal_bomber',9);Math.random=()=>0.5")
        r=await ev(f"{g}.crGrant('top_teal_bomber',1)"); assert r['isNew'] and await ev("countItem('top_teal_bomber')")==1
        r=await ev(f"{g}.crGrant('top_teal_bomber',3)"); assert r.get('up') and await ev(f"{S}.cfound.top_teal_bomber")==4
        sc=await ev(f"{S}.scrap"); r=await ev(f"{g}.crGrant('top_teal_bomber',0)"); assert r['dupe'] and await ev(f"{S}.scrap")==sc+5
        assert await ev("countItem('top_teal_bomber')")==1
        # a Gold piece adds drip when worn
        d0=await ev("drip()"); await ev("equip('top_teal_bomber')"); assert await ev("drip()")>=d0+4+3-1, (d0, await ev("drip()"))
        # trophy case and a set reward
        await ev(f"{g}.CR_POOL.common.forEach(id=>{g}.crGrant(id,1))"); c0=await ev(f"{S}.crates.rare")
        await ev(f"{S}.crates.rare++;{g}.openCrate('rare')"); await pg.wait_for_timeout(600)
        assert await ev(f"{S}.csets.common")==True and await ev(f"{S}.crates.rare")==c0+1
        await ev(f"{g}.journal('case')"); await pg.wait_for_timeout(150)
        assert 'set complete' in (await pg.inner_text('#body')).lower() and await pg.locator('.crt-t.miss').count()>0
        await pg.screenshot(path='crate_case.png')
        # Scrap trade at Logan's: key, trade up, buy a missing item
        await ev(f"{S}.scrap=200;{S}.crates.common=1;{g}.scrapMenu()"); await pg.wait_for_timeout(150)
        k0=await ev(f"{S}.keys"); await pg.locator('#body .item',has_text='Crate key').locator('button').click(); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.keys")==k0+1 and await ev(f"{S}.scrap")==192
        await pg.locator('#body .item',has_text='Common crate →').locator('button').click(); await pg.wait_for_timeout(100)
        assert await ev(f"{S}.crates.common")==0
        miss=await ev(f"{g}.CR_POOL.legendary.find(id=>!{S}.cfound[id])")
        await pg.locator('#body .item',has_text=await ev(f"ITEMS['{miss}'].name")).locator('button').click(); await pg.wait_for_timeout(100)
        assert await ev(f"!!{S}.cfound['{miss}']") and await ev(f"{S}.scrap")==192-10-120
        # an old save without the new fields loads, and old trinkets count as found
        await ev(f"(()=>{{const o=JSON.parse(JSON.stringify({S}));for(const k of ['keys','scrap','pity','cfound','csets'])delete o[k];delete o.crates.street;o.trink=['t_brass',null,null];localStorage.setItem('g2g_save',JSON.stringify(o));}})()")
        await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        await ev(f"{g}.closeModal();{g}.journal('case')"); await pg.wait_for_timeout(150)
        assert await ev(f"{S}.cfound.t_brass")==1 and await ev(f"{S}.pity.e")==0
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
