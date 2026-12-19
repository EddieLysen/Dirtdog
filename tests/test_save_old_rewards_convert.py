"""An old save's challenges, collections, big score, Scrap, keys and street crates convert to the one
achievements list, plain crates and Cred, and nothing already paid is paid again."""
import asyncio,sys,os,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
OLD={
 # medals (3 tiers each) and challenges (4 tiers each) as the old build kept them
 'ach':{'grow':2,'fish':3,'sell':1,'species':1,'pit':2,'streak':2,'master':2,'launder':0,'picks':1,'props':3},
 'chal':{'harv':3,'fished':4,'sold':1,'species':2,'perfish':2,'burg':1,'won':1,'wash':2,'pick':3,'props':4,'sides':3},
 'collect':{'fish':True,'weap':True},
 'bs':{'day':9,'k':'sell','target':5,'base':0,'done':True,'streak':8},'bsBest':8,
 'crates':{'common':1,'rare':2,'epic':0,'legendary':0,'street':3},
 'keys':2,'scrap':42,'pity':{'e':4,'l':20},'csets':{'common':True},
 'cfound':{'top_teal_bomber':4,'shoes_green':1,'t_brass':1},
 'cred':5,
}
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        # build an old-shape save: a real state with the new marker removed and the old fields put back
        await ev(f"""(()=>{{const o=JSON.parse(JSON.stringify({S}));delete o.rwV;Object.assign(o,{json.dumps(OLD)});
          o.day=9;if(o.tut)o.tut.on=false;o.clean=1000;o.inv[5]={{id:'t_trophy',n:1}};
          Object.assign(o.stats,{{harvested:160,fished:520,sold:30,laundered:12000,picks:70,perfectFish:20,chipsWon:900,cars:6}});
          o.stats.species={{bass:1,perch:1,trout:1,tuna:1,salmon:1,eel:1,squid:1,herring:1,halibut:1,catfish:1}};
          o.xp.fish=3000+1500*5;
          localStorage.setItem('g2g_save',JSON.stringify(o));}})()""")
        await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none'")
        s=await ev(f"JSON.parse(JSON.stringify({S}))")
        a=s['ach']
        # merged lists: every tier at or under the furthest goal already paid counts as done
        assert a['grow']==4, a     # medal II (100) and challenge III (150): 10, 40, 100, 150
        assert a['fish']==6, a     # medal III (400) and challenge IV (500): all six
        assert a['sell']==1, a     # 25 from both
        assert a['species']==2, a  # medal I (5) and challenge II (10)
        assert a['launder']==3, a  # challenge II (10,000): 1,000, 5,000, 10,000
        assert a['picks']==4, a    # challenge III (60) and medal I (10): 5, 10, 20, 60
        assert a['props']==4, a
        # challenges that became their own achievement keep their tier; untouched medals keep theirs
        assert a['perfish']==2 and a['burg']==1 and a['won']==1 and a['sides']==3 and a['pit']==2 and a['streak']==2, a
        # claimed collections are done; mastery's medal is gone
        assert a['c_fish']==1 and a['c_weap']==1 and 'c_loot' not in a and 'master' not in a, a
        # old fields are gone from the loaded game
        for k in ['chal','collect','bs','bsBest','keys','scrap','pity','csets']: assert k not in s, k
        assert s['rwV']==1 and s['stats']['featured']==8
        # crates: street ones are Common now; Scrap became Cred at 4 to 1 (42 -> 11, rounded)
        assert s['crates']=={'common':4,'rare':2,'epic':0,'legendary':0} or (s['crates']['common']==4 and s['crates']['rare']==2 and 'street' not in s['crates']), s['crates']
        assert s['cred']==5+11, s['cred']
        assert s['cfound']['top_teal_bomber']==1 and s['cfound']['shoes_green']==1
        # nothing is paid twice: let the game tick with stats far past every goal that was already paid
        snap=lambda s:(s['clean'],s['cred'],sum(s['crates'].values()),json.dumps(s['ach'],sort_keys=True))
        await pg.wait_for_timeout(2500)
        s2=await ev(f"JSON.parse(JSON.stringify({S}))")
        assert snap(s2)==snap(s), (snap(s),snap(s2))
        assert await ev("countItem('t_trophy')")==1 and await ev("countItem('t_lure')")==0 and await ev("countItem('t_gloves')")==0 and await ev("countItem('w_knucks')")==0
        # what was not yet paid still pays: the next harvest goal (400) is the old challenge's last tier
        await ev(f"{S}.stats.harvested=400"); await pg.wait_for_timeout(1200)
        assert await ev(f"{S}.ach.grow")==5 and await ev(f"{S}.clean")==s['clean']+5000
        # the Rewards tab shows it all as done, and mastery no longer changes prices
        await ev(f"{g}.journal('rewards')"); await pg.wait_for_timeout(300)
        assert 'Every Fish' in await pg.inner_text('#body')
        row=pg.locator('#body .item',has_text='Salt in the Veins'); assert 'Done' in await row.inner_text()
        # a save made now loads again unchanged (the conversion runs once)
        await ev(f"{g}.closeModal();{S}.cred=77;{g}.save()"); await pg.reload(); await pg.wait_for_timeout(900)
        await pg.click('#btnLoad'); await pg.wait_for_timeout(600)
        assert await ev(f"{S}.cred")==77 and await ev(f"{S}.ach.grow")==5 and await ev(f"{S}.ach.fish")==6
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
