"""Old saves and home life: Jenn's suspicion folds into the one family bond without anyone being left on load,
Jess and Mia are gone (support forgiven, Mia's Drawing removed everywhere, her promise cancelled), and the old
"well rested" day becomes the one rested state."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
OLD="""{day:30,min:600,xp:{},inv:[{id:'drawing',n:1},{id:'nathan_drawing',n:1},{id:'can',n:1}],
  chests:{alley:[{id:'drawing',n:1},{id:'bag_kush',n:3}]},trink:['drawing','t_hook',null],
  flags:{metFamily:true,opDinner:1,drawing:'kept'},
  home:{love:LOVE,lastSeen:29,dinner:0,dinners:4,got:{}},
  family:{rel:95,owed:450,due:31,next:34,strikes:2,visitDay:0,drawing:true,paid:3},
  fl:{sus:SUS,warn:WARN,warnDay:28,knows:false,away:AWAY,left:0,next:31,pend:null,seen:{mia:1},flags:{},lies:0,conf:0,nightsOut:0},
  prom:{cur:{id:'mia',day:30,st:'yes'},last:30,lastId:'mia',kept:2,broken:1,mem:{mia:{kept:true,day:20,used:false},jenn:{kept:false,day:25,used:false}}},
  restedFor:RESTED,rest:null,case:{day:33,sev:2,parts:[]},heat:55}"""
def old(love=40,sus=0,warn=0,away=0,rested=0):
    return OLD.replace('LOVE',str(love)).replace('SUS',str(sus)).replace('WARN',str(warn)).replace('AWAY',str(away)).replace('RESTED',str(rested))
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(600); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        load=lambda src: ev(f"(()=>{{const s=fromSave({src});return s}})()")
        # a new game has none of the removed fields
        n=await ev("newState()"); assert 'family' not in n and 'restedFor' not in n and 'sus' not in n['fl'] and 'kept' not in n['prom'], n['prom']
        # Jess and Mia: S.family is dropped, the drawing leaves the backpack, chests and trinket slots, her promise is cancelled
        s=await load(old())
        assert 'family' not in s and 'restedFor' not in s
        ids=[x['id'] for x in s['inv'] if x]+[x['id'] for c in s['chests'].values() for x in c if x]
        assert 'drawing' not in ids and 'nathan_drawing' in ids and 'bag_kush' in ids and 'can' in ids, ids
        assert s['trink']==[None,'t_hook',None], s['trink']
        assert s['flags']['drawing']=='kept'   # Nathan's drawing is untouched
        P=s['prom']; assert P['cur'] is None and 'lastId' not in P and 'mia' not in P['mem'] and 'kept' not in P and 'broken' not in P, P
        assert P['mem']['jenn']=={'kept':False,'day':25,'used':False}   # what Jenn remembers stays
        assert s['case']['day']==33 and s['heat']==55   # an open court case and heat are left alone
        # suspicion folds into the bond: love - 0.3 x suspicion...
        s=await load(old(love=80,sus=40)); assert s['home']['love']==68 and 'sus' not in s['fl'], s['home']
        s=await load(old(love=40,sus=0)); assert s['home']['love']==40
        # ...but never under the level that matches how far her warnings had got
        for sus,warn,want in [(20,0,31),(45,1,21),(60,2,11),(80,3,6),(100,3,6)]:
            s=await load(old(love=5,sus=sus,warn=warn)); assert s['home']['love']==want and s['fl']['warn']==warn, (sus,s['home'],s['fl'])
        # nobody is left on load: even the worst old save gets a morning without her leaving
        r=await ev(f"(()=>{{const keep=S;S=fromSave({old(love=0,sus=100,warn=3)});S.day++;flMorning();const out=[flAway(),S.home.love,S.fl.warn];S=keep;return out}})()")
        assert r==[False,6,3], r
        # a family already at her mom's stays there and comes back on the same day
        r=await ev(f"(()=>{{const keep=S;S=fromSave({old(love=2,sus=90,warn=0,away=32)});const a=[flAway(),S.fl.away];S.day=32;flMorning();const out=a.concat([flAway(),S.home.love]);S=keep;return out}})()")
        assert r==[True,32,False,24], r
        # "well rested" today becomes the one rested state; a stale day does not
        s=await load(old(rested=30)); assert s['rest']=={'day':30,'k':'good'}, s['rest']
        s=await load(old(rested=12)); assert s['rest'] is None
        # the whole thing loads and plays from storage
        await ev(f"localStorage.setItem('g2g_save',JSON.stringify({old(love=30,sus=70,warn=2,rested=30)}))")
        await pg.reload(); await pg.wait_for_timeout(1200); await pg.click('#btnLoad'); await pg.wait_for_timeout(1200)
        assert await ev(f"{S}.day")==30 and await ev(f"{S}.home.love")==11 and await ev("restK()")=='good'
        await ev(f"{g}.closeModal();journal('family')"); await pg.wait_for_timeout(200); t=await pg.inner_text('#body')
        assert 'family bond' in t.lower() and 'Jess' not in t and 'uspicion' not in t and 'Rested' in t, t
        await ev(f"{g}.closeModal();{g}.endDay('shelter')"); await pg.wait_for_timeout(2500)
        assert await ev(f"{S}.day")==31 and not await ev("flAway()")
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
