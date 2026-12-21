"""Fixes from the 2026-12-21 code read: money paid overnight (Jeret's Laundry, businesses, crew, court debt)
lands in the next payday instead of vanishing; savings deposits and offshore wires aren't counted as losses;
a crate item is never lost to a full backpack (the crate stays shut, Sly won't take the Cred); Sly's shop and
the Kingfisher rod count items kept in any chest; the stock chart has its own random stream; balance numbers
that lived in code (bank interest, court debt, crate Cred, runners, muggings...) are in BAL and tunable."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        ev=pg.evaluate
        await ev("closeModal(); if(CS)csEnd(); closeModal(); document.getElementById('toasts').style.display='none'")

        # ----- 1. payday: what's paid overnight shows up in the next day's payday, under its own rows -----
        await ev("paydayModal=(x)=>{window.__pd=x}")
        r=await ev("""(()=>{hookTick(); S.dlog.led.sales=500; S.earnLog=[];
          S.props.laundry=true; S.laundry.dep=1000; S.courtDebt=1000; S.clean=2000; S.dirty=0;
          endDay('alley'); closeModal();
          return {day:S.day, logDay:S.dlog.day, led:{...S.dlog.led}, base:S.dlog.clean, clean:S.clean, earn:S.earnLog.slice()}})()""")
        print('overnight', r)
        assert r['logDay']==r['day'], r                  # bedtime started the new day's ledger
        assert r['led'].get('court',0)<0, r              # court's morning take is in it
        assert r['base']==2000, r                        # baseline taken before laundry and the court
        assert r['earn']==[500], r                       # bust cap still gets the finished day's sales
        await pg.wait_for_timeout(1200); await ev("closeModal()")
        # the next payday carries the laundry money and the court take
        await ev("window.__pd=null; paydayQueue('alley')"); await pg.wait_for_timeout(1200)
        pd=await ev("window.__pd"); print('payday', pd)
        assert pd and pd['led'].get('court',0)<0, pd
        assert pd['clean']>=r['clean']-2000>0, pd   # Jeret's payout and the court take, net (a medal may add more)

        # ----- 3. moving money to savings or offshore isn't a loss -----
        await ev("hookTick(); S.dlog.led={}; S.clean=S.dlog.clean; S.dirty=S.dlog.dirty")
        await ev("S.gear.phone=1; S.clean+=1000; S.dlog.clean+=1000; bankMenu()"); await pg.wait_for_timeout(150)
        await pg.click("#foot button:has-text('Deposit $500')"); await pg.wait_for_timeout(100)
        assert await ev("S.dlog.led.xfer")==-500
        await ev("closeModal()")
        html=await ev("""(()=>{const L=S.dlog, x={day:L.day,dirty:S.dirty-L.dirty,clean:S.clean-L.clean,sold:0,fished:0,xp:0,ach:0,led:{...L.led},rep:{}};
          return x})()""")
        assert html['clean']==-500 and html['led']['xfer']==-500, html

        # ----- 2. crates: full backpack and chest keep the crate shut; Sly won't take Cred -----
        await ev("closeModal(); S.scene='town'; for(let i=0;i<invSize();i++)S.inv[i]={id:'w_bat',n:1}; for(let i=0;i<36;i++)S.chests.alley[i]={id:'w_bat',n:1}")
        assert await ev("roomFor()")==False
        assert await ev("S.crates.common=2; crCanOpen('common')")==False
        await ev("openCrate('common')"); assert await ev("S.crates.common")==2
        miss=await ev("CR_POOL.legendary.find(id=>!S.cfound[id])")
        c0=await ev("S.cred")
        res=await ev(f"crGrant('{miss}')")
        assert not await ev(f"!!S.cfound['{miss}']") and await ev("S.cred")==c0+res['cred'], res
        await ev("S.cred=100; slyLootMenu()"); await pg.wait_for_timeout(150)
        name=await ev(f"ITEMS['{miss}'].name")
        await pg.locator('#body .sc',has_text=name).first.click(); await pg.wait_for_timeout(150)
        assert await ev("S.cred")==100 and not await ev(f"!!S.cfound['{miss}']")
        # with room, the crate opens again
        await ev("closeModal(); S.inv[3]=null"); assert await ev("roomFor() && crCanOpen('common')")

        # ----- 4. Sly's trinkets and the Kingfisher rod see every chest -----
        await ev("for(let i=0;i<invSize();i++)S.inv[i]=null; for(let i=0;i<36;i++)S.chests.alley[i]=null")
        tk=await ev("Object.keys(TRINKETS).find(k=>TRINKETS[k].cred && !hasT(k))")
        await ev(f"S.chests.apt=S.chests.apt||[]; S.chests.apt[0]={{id:'{tk}',n:1}}; S.cred=500; slyMenu()"); await pg.wait_for_timeout(150)
        card=pg.locator('#body .sc',has_text=await ev(f"TRINKETS['{tk}'].name")).first
        assert await card.is_disabled() and 'owned' in (await card.get_attribute('class'))   # shown as owned, can't buy twice
        assert await ev("S.cred")==500 and await ev(f"countOwned('{tk}')")==1
        await ev("closeModal(); S.chests.apt[1]={id:'rod',n:1}; achGive(['ROD3'])")
        assert await ev("countOwned('rod')")==1 and await ev("S.gear.rod")==3

        # ----- 5. the moved balance numbers are in BAL, tunable, and keep their values -----
        bal=await ev("BAL")
        assert bal['bankRate']==0.001 and bal['courtDebt']=={'grow':0.02,'take':0.25,'floor':150} and bal['lawyerCredit']==1.25
        assert bal['crateDupeCred']==[1,2,4,10] and bal['slyLootCred']==[3,6,12,30] and bal['crateItemChance']==[0.45,0.5,0.6,0.7]
        assert await ev("CRED_DUPE.rare===2 && LOOT_CRED.legendary===30 && CR_ITEM_CHANCE.epic===0.6")
        await ev("BAL.slyLootCred=[3,6,12,99]"); assert await ev("LOOT_CRED.legendary")==99; await ev("BAL.slyLootCred=[3,6,12,30]")
        paths=await ev("tuneList().map(r=>r.path)")
        for k in ['BAL.bankRate','BAL.courtDebt.take','BAL.runner.cut','BAL.mugLost','BAL.slyLootCred','BAL.farmCost','BAL.tealOwner.base']:
            assert k in paths and await ev(f"!!(tuneInfo('{k}')&&tuneInfo('{k}').what)"), k
        # court debt with the BAL numbers: 25% of $1,000 cash (no savings), then 2% growth on the rest
        await ev("S.courtDebt=1000; S.clean=1000; S.dirty=0; S.bank.bal=0; debtDay()")
        assert await ev("S.clean")==750 and abs(await ev("S.courtDebt")-765)<0.01

        # ----- 6. the stock chart draws from its own stream -----
        src=await ev("String(stepStocks)"); assert 'Math.random' not in src and "rnd('chart')" in src

        # ----- Admin page lists each section once -----
        assert await ev("TUNE_SECTIONS.map(s=>s[0]).length===new Set(TUNE_SECTIONS.map(s=>s[0])).size")
        assert errs==[],errs
        print('PASS test_bughunt_code'); await b.close()
asyncio.run(main())
