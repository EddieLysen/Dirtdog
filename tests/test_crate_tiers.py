"""Crate loot gets better with rarity: the trinket ladder, perks on worn Epic and Legendary clothes changing real
sale prices, crew wages, run energy and heat cooling, perk text in crate contents, results, wardrobe and item
cards, and cash prizes that never overlap between tiers."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
SHOTS=os.path.join(os.path.dirname(os.path.abspath(__file__)),'shots')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':900})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500)
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none'")
        near=lambda a,b: abs(a-b)<1e-9
        # ----- the trinket ladder: every tier beats the one below, and the text states the real number -----
        N=await ev(f"{g}.NEWT")
        assert N['t_brass']['fx']=={'fight':0.05} and N['t_paw']['fx']=={'xp_hustle':0.1}
        for k,sk in [('t_shears','xp_grow'),('t_mlure','xp_fish'),('t_dice','xp_player'),('t_skel','xp_thief'),('t_beaker','xp_chem')]:
            assert N[k]['rar']=='epic' and N[k]['fx']=={sk:0.15} and N[k]['d'].startswith('+15%'), N[k]
        assert N['t_clip']['fx']=={'price':0.1} and '10%' in N['t_clip']['d']
        assert N['t_wings']['fx']=={'fight':0.12,'price':0.08} and '+12%' in N['t_wings']['d'] and '+8%' in N['t_wings']['d']
        assert N['t_crown']['fx']=={'xp':0.12} and '+12%' in N['t_crown']['d']
        assert N['t_halo']['fx']=={'heat':0.5}
        best=lambda r,f: max([t['fx'].get(f,0) for t in N.values() if t['rar']==r]+[0])
        assert best('legendary','price')>0 and best('legendary','fight')>best('rare','fight')
        assert max(v for t in N.values() if t['rar']=='epic' for v in t['fx'].values())>max(v for t in N.values() if t['rar']=='rare' for v in t['fx'].values())
        # trinkets really apply: XP and sale price
        await ev(f"{S}.trink=[null,null,null];{S}.xp.grow=0;gainXP('grow',100)"); x0=await ev(f"{S}.xp.grow")
        await ev(f"{S}.trink=['t_shears',null,null];{S}.xp.grow=0;gainXP('grow',100)"); x1=await ev(f"{S}.xp.grow")
        assert round(x1/x0,2)==1.15, (x0,x1)
        await ev(f"{S}.trink=['t_crown',null,null];{S}.xp.grow=0;gainXP('grow',100)"); x2=await ev(f"{S}.xp.grow")
        assert round(x2/x0,2)==1.12, (x0,x2)
        await ev(f"{S}.trink=[null,null,null]"); p0=await ev("priceRaw()")
        await ev(f"{S}.trink=['t_clip',null,null]"); assert near(await ev("priceRaw()")/p0,1.1)
        await ev(f"{S}.trink=['t_clip','t_wings',null]"); assert near(await ev("priceRaw()")/p0,1.18)
        await ev(f"{S}.trink=[null,null,null]")
        # ----- clothes: Common and Rare are looks only, every Epic and Legendary piece has a perk -----
        W=await ev("WEAR")
        for k,w in W.items():
            if w.get('crate') in ('epic','legendary'): assert w.get('perk'), k
            else: assert not w.get('perk'), k
        epic=[k for k,w in W.items() if w.get('crate')=='epic']; assert len(epic)==4
        assert all(W[k]['perk']=={'price':0.02} for k in epic)
        assert W['top_dogfather']['perk']=={'wage':0.1} and W['shoes_diamond']['perk']=={'run':0.2} and W['hat_crown_cap']['perk']=={'heat':0.15}
        # sale price: +2% for each Epic piece worn, outside the drip cap, and gone when it comes off
        wear0=await ev(f"JSON.stringify({S}.wear)")
        base=f"{S}.wear=JSON.parse({wear0!r});"
        await ev(base); d0=await ev("dripBonus()"); p0=await ev("priceRaw()")
        await ev(base+f"{S}.wear.top='top_snake'"); d1=await ev("dripBonus()")
        assert near(await ev("wearFx('price')"),0.02)
        assert near(await ev("priceRaw()")/p0, 1.02*(1+d1)/(1+d0))
        await ev(base+f"{S}.wear.top='top_snake';{S}.wear.shoes='shoes_chrome';{S}.wear.hat='hat_gold_bucket';{S}.wear.pants='pants_white'")
        assert near(await ev("wearFx('price')"),0.08) and await ev("dripBonus()")==0.15
        assert near(await ev("priceRaw()")/p0, 1.08*1.15/(1+d0))
        # only worn pieces count: in the backpack it does nothing
        await ev(base+f"{g}.addItem('top_snake',1)"); assert await ev("wearFx('price')")==0 and near(await ev("priceRaw()"),p0)
        # crew wages: the Dogfather coat takes a tenth off
        await ev(base+f"{S}.rep=2000"); w0=await ev("crewWage({wage:200})"); assert w0>=200
        await ev(f"{S}.wear.top='top_dogfather'"); w1=await ev("crewWage({wage:200})")
        assert w1==round(w0*0.9/5)*5 and w1<w0, (w0,w1)
        await ev(f"{S}.crew=[{{name:'T',role:'grower',wage:200,loyal:80,where:'alley'}}];{S}.dirty=10000;{S}.clean=0;crewDay()")
        assert await ev(f"{S}.dirty")==10000-w1
        await ev(f"{S}.crew=[];{S}.rep=0")
        # heat: the Kingpin cap cools 15% faster on the real hourly tick, and stacks with the Halo Pin
        tick="(()=>{const S=__g.S;S.heatFloor=null;S.heat=50;S.min=10*60+59.9;update(0.1);return 50-S.heat})()"
        await ev(base); h0=await ev(tick); assert near(h0,0.6), h0
        await ev(f"{S}.wear.hat='hat_crown_cap'"); assert near(await ev("wearFx('heat')"),0.15)
        h1=await ev(tick); assert near(h1/h0,1.15), (h0,h1)
        await ev(f"{S}.trink=['t_halo',null,null]"); h2=await ev(tick); assert near(h2/h0,1.65), (h0,h2)
        await ev(f"{S}.trink=[null,null,null]")
        # running: Diamond-sole kicks drain a fifth less energy over the same real update steps
        run="""(()=>{const S=__g.S,px=S.px,py=S.py;let best=0;
          for(const d of [[1,0],[-1,0],[0,1],[0,-1]]){S.px=px;S.py=py;MV.vx=MV.vy=0;S.energy=100;S.min=12*60;
            PAD.x=d[0];PAD.y=d[1];PAD.run=true;
            for(let i=0;i<20;i++)update(0.05);
            best=Math.max(best,100-S.energy)}
          padClear();S.px=px;S.py=py;MV.vx=MV.vy=0;S.energy=100;return best})()"""
        await ev(base+f"{g}.closeModal()"); r0=await ev(run); assert r0>0.2, r0
        await ev(f"{S}.wear.shoes='shoes_diamond'"); assert near(await ev("wearFx('run')"),0.2)
        r1=await ev(run); assert abs(r1/r0-0.8)<1e-6, (r0,r1)
        await ev(base)
        # ----- you can see it: item cards, wardrobe, crate contents, the pull result -----
        assert 'Crew wages cost 10% less while worn' in await ev("ITEMS.top_dogfather.desc")
        assert '+2% sale prices while worn' in await ev("wearPerkTxt('pants_white')") and await ev("wearPerkTxt('top_teal_bomber')")==''
        await ev(f"{g}.addItem('top_dogfather',1);{g}.addItem('t_crown',1);wardrobe()"); await pg.wait_for_timeout(150)
        t=await pg.inner_text('#body')
        assert 'crew wages cost 10% less while worn' in t and 'Legendary' in t and '+12% XP in every skill' in t, t
        await ev(f"{S}.wear.top='top_snake';wardrobe()"); await pg.wait_for_timeout(100)
        assert 'Worn perks' in await pg.inner_text('#body')
        await ev(base+f"{g}.closeModal();{S}.crates={{common:0,rare:0,epic:1,legendary:2,street:0}};crateInfo('epic')"); await pg.wait_for_timeout(200)
        t=await pg.inner_text('#body')
        for x in ['crew wages cost 10% less while worn','running drains 20% less energy while worn','heat cools 15% faster while worn','+2% sale prices while worn','All product sells for 10% more','+12% fight odds and +8% sale prices','+12% XP in every skill','+15% Grower XP','Legendary','Epic']:
            assert x in t, x
        assert await pg.locator('.crt-li').count()==await ev(f"{g}.CR_POOL.rare.length+{g}.CR_POOL.epic.length+{g}.CR_POOL.legendary.length")
        assert await pg.locator('.crt-li.own').count()>=1
        os.makedirs(SHOTS,exist_ok=True); await pg.screenshot(path=os.path.join(SHOTS,'crate_tiers.png'))
        # a Common crate lists the lower tiers too, with plain drip for Common pieces
        await ev("crateInfo('common')"); await pg.wait_for_timeout(100)
        assert 'Shoes · +2 drip' in await pg.inner_text('#body')
        # the pull result names the tier and the perk
        await ev(f"{g}.closeModal();{S}.cfound={{}};window.__mr=Math.random;Math.random=()=>0.0001;{g}.openCrate('legendary')"); await pg.wait_for_timeout(700)
        t=await pg.inner_text('#body'); assert 'LEGENDARY' in t and 'while worn' in t, t
        await pg.screenshot(path=os.path.join(SHOTS,'crate_tiers_result.png'))
        await ev("Math.random=window.__mr")
        res=await ev(f"{g}.crGrant('shoes_chrome',1)"); assert '+2% sale prices while worn' in res['sub'] and res['r']=='epic'
        await ev(f"{g}.closeModal()")
        # ----- cash prizes: each tier's lowest payout beats the tier below's highest, early and late -----
        for setupjs in [f"{S}.rep=0;{S}.story.ch=0;{S}.xp.hustle=0", f"{S}.rep=2000;{S}.story.ch=6;{S}.xp.hustle=3000"]:
            await ev(setupjs)
            lo={};hi={}
            for r in ['common','rare','epic','legendary']:
                lo[r]=await ev(f"(()=>{{const m=Math.random;Math.random=()=>0;const v=crateCash('{r}');Math.random=m;return v}})()")
                hi[r]=await ev(f"(()=>{{const m=Math.random;Math.random=()=>0.999999;const v=crateCash('{r}');Math.random=m;return v}})()")
            assert hi['common']<lo['rare'] and hi['rare']<lo['epic'] and hi['epic']<lo['legendary'], (lo,hi)
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
