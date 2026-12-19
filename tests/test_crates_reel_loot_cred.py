"""Crates: one per rarity, the reel, an item or cash by the rarity's odds, an item you already have pays Cred,
drop lists, open all, the loot found list in Journal → Rewards, and the missing items for Cred at Sly's."""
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
        # there are four crates and nothing else to keep track of: no keys, Scrap, luck counters or sets
        assert await ev("CR_KS")==['common','rare','epic','legendary'] and sorted(await ev("Object.keys(CRATE_ODDS)"))==sorted(['common','rare','epic','legendary'])
        for k in ['keys','scrap','pity','csets']: assert await ev(f"{S}.{k}===undefined"), k
        # Journal → Rewards shows the crates first; tapping one shows what's inside with odds
        await ev(f"{S}.crates={{common:3,rare:1,epic:0,legendary:0}};{g}.journal('rewards')"); await pg.wait_for_timeout(150)
        assert await pg.locator('.crtile').count()==4
        await pg.click("[data-crate='common']"); await pg.wait_for_timeout(150)
        body=await pg.inner_text('#body'); assert '60%' in body and 'Scrap' not in body, body[:300]
        # open: the reel plays, then the result
        await ev("window.__crateSlow=true"); await pg.click("#foot button:has-text('Open') >> nth=0"); await pg.wait_for_timeout(1500)
        assert await ev("getComputedStyle(document.getElementById('crt')).display")=='flex'
        assert await pg.locator('#crtStrip .crt-t').count()==44
        await pg.keyboard.press(' '); await pg.wait_for_timeout(2300)   # skip lands it
        assert 'Nice' in await pg.inner_text('#foot'); assert await ev(f"{S}.crates.common")==2
        await ev(f"window.__crateSlow=false;{g}.closeModal()")
        # open all: summary, everything spent
        assert await ev(f"{g}.cratesOpenable()")==3
        await ev(f"{g}.openAllCrates()"); await pg.wait_for_timeout(1500)
        assert 'Opened 3 crates' in await pg.inner_text('#mt'), await pg.inner_text('#mt')
        assert await ev(f"{g}.cratesOpenable()")==0
        await ev(f"{g}.closeModal()")
        # the odds are the whole rule: a low roll in a Common crate is a Common pull however many came before
        await ev(f"window.__mr=Math.random;Math.random=()=>0.01;{S}.crates.common=12")
        for _ in range(12): await ev(f"crTake('common')")
        await ev(f"{S}.crates.common=1;{g}.openCrate('common')"); await pg.wait_for_timeout(600)
        assert 'Common' in await pg.inner_text('#mt'), await pg.inner_text('#mt')
        await ev(f"{g}.closeModal();Math.random=window.__mr")
        # a new item goes in your backpack once; pull it again and it pays Cred, the same amount every time
        await ev(f"delete {S}.cfound.top_teal_bomber;removeItem('top_teal_bomber',9)")
        r=await ev(f"{g}.crGrant('top_teal_bomber')"); assert r['isNew'] and await ev("countItem('top_teal_bomber')")==1
        assert 'q' not in r and await ev(f"{S}.cfound.top_teal_bomber")==1
        c0=await ev(f"{S}.cred"); r=await ev(f"{g}.crGrant('top_teal_bomber')")
        assert r['dupe'] and r['cred']==await ev(f"{g}.CRED_DUPE.rare") and await ev(f"{S}.cred")==c0+r['cred']
        assert await ev("countItem('top_teal_bomber')")==1
        # clothes have one drip number: what the wardrobe table says
        d0=await ev("drip()"); await ev("equip('top_teal_bomber')"); assert await ev("dripOf('top_teal_bomber')")==await ev("WEAR.top_teal_bomber.style")
        # the loot found list: found and not found, nothing else
        await ev(f"{g}.journal('rewards')"); await pg.wait_for_timeout(150)
        t=await pg.inner_text('#body'); assert 'loot found' in t.lower() and 'set complete' not in t.lower() and 'Beat-up' not in t
        assert await pg.locator('.crt-case .crt-t.miss').count()>0 and await pg.locator('.crt-case .crt-t:not(.miss)').count()>=1
        # Sly sells the exact item you are missing for Cred; Logan no longer trades Scrap
        await ev(f"{g}.closeModal();pawnMenu()"); await pg.wait_for_timeout(150); assert 'Scrap' not in await pg.inner_text('#modal')
        await ev(f"{S}.cred=40;slyMenu()"); await pg.wait_for_timeout(150)
        await pg.click("#foot button:has-text('Crate items for Cred')"); await pg.wait_for_timeout(150)
        miss=await ev(f"{g}.CR_POOL.legendary.find(id=>!{S}.cfound[id])"); name=await ev(f"ITEMS['{miss}'].name")
        assert await pg.locator('#body .sc',has_text='Teal bomber').count()==0   # already found: not for sale
        await pg.locator('#body .sc',has_text=name).first.click(); await pg.wait_for_timeout(150)
        assert await ev(f"!!{S}.cfound['{miss}']") and await ev(f"{S}.cred")==40-await ev(f"{g}.LOOT_CRED.legendary") and await ev(f"countItem('{miss}')")==1
        assert await pg.locator('#body .sc',has_text=name).count()==0
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
