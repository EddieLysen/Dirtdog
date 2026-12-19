"""One achievements list: medals pay crates, cash, Cred, XP and items the moment they are earned; old challenges
and collections are achievements; the quest board's featured job pays a crate; the Rewards tab; payday; no mastery."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"document.getElementById('toasts').style.display='none';if({S}.tut){S}.tut.on=false")
        # ----- the list is well formed: one entry per id and per stat name, a reward for every tier -----
        A=await ev("ACH.map(a=>({id:a.id,n:a.n,t:achT(a),rw:a.rw.length,txt:a.rw.map(r=>achRwTxt(r))}))")
        assert len({a['id'] for a in A})==len(A) and len({a['n'] for a in A})==len(A)
        for a in A:
            assert a['rw']==len(a['t'])>=1 and a['t']==sorted(a['t']) and len(set(a['t']))==len(a['t']), a
            assert all(x and 'undefined' not in x for x in a['txt']), a
        for old in ['CHALS','CH_REW','checkChallenges','BS_TYPES','bigScore','masteryStars','masteryPrice','scrapMenu','giveKey']:
            assert await ev(f"typeof {old}")=='undefined', old
        # ----- a medal pays everything for its tier at once -----
        c0=await ev(f"({{clean:{S}.clean,cred:{S}.cred,xp:{S}.xp.grow}})")
        await ev(f"{S}.stats.harvested=12"); await pg.wait_for_timeout(1200)
        assert await ev(f"{S}.ach.grow")==1 and await ev(f"{S}.crates.common")==1
        assert await ev(f"{S}.clean")==c0['clean']+100 and await ev(f"{S}.cred")==c0['cred']+1 and await ev(f"{S}.xp.grow")>=c0['xp']+40
        # the next tier is the old challenge reward: cash and the gloves, and it is paid once
        await ev(f"{S}.stats.harvested=45"); await pg.wait_for_timeout(1200)
        assert await ev(f"{S}.ach.grow")==2 and await ev("countItem('t_gloves')")==1 and await ev(f"{S}.clean")==c0['clean']+500
        await pg.wait_for_timeout(600); assert await ev(f"{S}.ach.grow")==2 and await ev(f"{S}.clean")==c0['clean']+500
        # the rod tier
        await ev(f"{S}.ach.fish=3;{S}.stats.fished=200"); await pg.wait_for_timeout(1200)
        assert await ev(f"{S}.ach.fish")==4 and await ev(f"{S}.gear.rod")==3 and await ev("countItem('rod')")==1
        # ----- a collection is an achievement: done when the set is complete, and it still gives its trophy -----
        await ev(f"FISH.forEach(f=>{S}.stats.species[f.id]=1);{S}.ach.species=5;{S}.ach.collect=4"); await pg.wait_for_timeout(1200)
        assert await ev(f"{S}.ach.c_fish")==1 and await ev("countItem('t_trophy')")==1
        await pg.wait_for_timeout(600); assert await ev("countItem('t_trophy')")==1
        # ----- the banner and the log -----
        L=await ev(f"{S}.celLog.filter(e=>e.k==='ach').map(e=>e.kicker+'|'+e.title+'|'+e.list.join(','))")
        assert any('ACHIEVEMENT · I|Green Thumb|Common crate, $100 clean, 1 Cred, 40 Grower XP' in x for x in L), L
        assert any(x.startswith('ACHIEVEMENT|Every Fish|Angler Trophy') for x in L), L
        # ----- the featured job: one note a day, it pays a crate on top, better as your rank grows -----
        await ev(f"{S}.celLog=[];{g}.genBoard()")
        f=await ev(f"{S}.board.filter(q=>q.feat)"); assert len(f)==1 and f[0]['rw']['crate']=='common', f
        await ev(f"{S}.rep=2000;{g}.genBoard()"); assert await ev(f"{S}.board.find(q=>q.feat).rw.crate")=='epic'
        await ev(f"{S}.rep=0;{g}.genBoard();boardMenu()"); await pg.wait_for_timeout(200)
        assert await pg.locator('.qnote.feat').count()==1 and 'featured job' in (await pg.inner_text('.qnote.feat')).lower() and 'Common crate' in await pg.inner_text('.qnote.feat .stamp')
        n0=await ev(f"{S}.crates.common"); q0=await ev(f"{S}.stats.quests")
        await ev(f"{g}.closeModal();(()=>{{const q={S}.board.find(q=>q.feat);baseline(q);{S}.active.push(q);completeQuest(q)}})()")
        assert await ev(f"{S}.crates.common")==n0+1 and await ev(f"{S}.stats.featured")==1 and await ev(f"{S}.stats.quests")==q0+1
        # an ordinary job pays no crate
        await ev(f"(()=>{{const q={S}.board.find(q=>!q.feat);baseline(q);{S}.active.push(q);completeQuest(q)}})()")
        assert await ev(f"{S}.crates.common")==n0+1 and await ev(f"{S}.stats.featured")==1
        # the HUD has no big score row
        assert 'big score' not in (await pg.inner_text('#quests')).lower()
        # ----- Journal → Rewards: crates on top, then achievements, then the loot found -----
        await ev(f"{g}.journal('rewards')"); await pg.wait_for_timeout(300); t=await pg.inner_text('#body')
        tl=t.lower(); assert tl.index('crates')<tl.index('achievements ·')<tl.index('green thumb')<tl.index('loot found'), t[:200]
        for x in ['Perfect Form','Every Fish','Front Page','Collector']: assert x in t, x
        assert 'Mastery' not in t and 'Scrap' not in t and 'Challenge' not in t
        assert await pg.locator('#foot button',has_text='Rewards').count()==1
        for gone in ['Challenges','Crates','Achievements','Collection','Trophy case']:
            assert await pg.locator('#foot button',has_text=gone).count()==0, gone
        assert await pg.locator('.ach-set .cic').count()>20
        # fits a phone: nothing in the tab is wider than the journal body
        await pg.set_viewport_size({'width':390,'height':800}); await ev(f"{g}.journal('rewards')"); await pg.wait_for_timeout(300)
        assert await ev("(()=>{const b=document.getElementById('body');return b.scrollWidth<=b.clientWidth+1})()")
        await pg.set_viewport_size({'width':1280,'height':800})
        # ----- mastery is gone; from chapter 8 product sells for BAL.lateSaleBonus more -----
        await ev(f"{g}.closeModal();{S}.trink=[null,null,null];{S}.story.ch=6;{S}.xp.fish=3000+1500*30"); p6=await ev("priceRaw()")
        await ev(f"{S}.xp.grow=3000+1500*30"); assert await ev("priceRaw()")==p6
        await ev(f"{S}.story.ch=7"); assert abs(await ev("priceRaw()")/p6-(1+await ev("BAL.lateSaleBonus")))<1e-9 and await ev("BAL.lateSaleBonus")==0.08
        # ----- completion can still reach 100 (the two path medals are not needed) -----
        await ev(f"{S}.story.ch=0;ACH.forEach(a=>{S}.ach[a.id]=a.path?0:achT(a).length)")
        parts=await ev("progressParts()"); a=[x for x in parts if x['k']=='Achievements'][0]
        assert a['d']==a['t']>0 and sum(x['w'] for x in parts)==100, parts
        assert not any(x['k'] in ('Challenges',) for x in parts)
        # ----- payday -----
        await ev(f"{g}.paydayModal({{day:3,dirty:420,clean:-50,sold:12,fished:3,xp:180,ach:2}})"); await pg.wait_for_timeout(200)
        assert 'Payday' in await pg.inner_text('#mt') and 'featured job' in await pg.inner_text('#body') and 'big score' not in (await pg.inner_text('#body')).lower()
        # a new day starts the ledger again without the big score
        await ev(f"{g}.closeModal();{S}.day+=1"); await pg.wait_for_timeout(900)
        assert await ev(f"{S}.dlog.day")==await ev(f"{S}.day") and await ev(f"{S}.bs===undefined")
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
