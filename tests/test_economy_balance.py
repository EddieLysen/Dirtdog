"""Economy balance: each product pays a bit more per pot-day than the last, stacked sale bonuses soft-cap at 3x, and wages, support, rent and board jobs grow with rank and chapter."""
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
        g='window.__g'; S=g+'.S'; ev=pg.evaluate
        # money per pot per day at base price, 5 units a plant, lab kits paid for
        ppd=await ev("""(()=>{const kit=200,U=5,o={};
          for(const k of ['kush','glue','violet']) o[k]=U*STRAINS[k].base/STRAINS[k].days;
          const hard=(k,raw,days)=>{const h=HARD[k];const need=(h.recipe.find(r=>r[0]===raw)||[0,0])[1];const kits=(h.recipe.find(r=>r[0]==='labkit')||[0,0])[1];const batches=U/need;return (batches*h.make*h.base-batches*kits*kit)/days};
          o.white=hard('white','raw_leaf',STRAINS.coca.days);o.tar=hard('tar','raw_pod',STRAINS.poppy.days);o.pink=hard('pink','raw_pod',STRAINS.poppy.days);return o})()""")
        print({k:round(v) for k,v in ppd.items()})
        assert ppd['kush']<ppd['glue']<ppd['white']<ppd['tar'], ppd
        assert ppd['violet']<ppd['tar']<ppd['pink'], ppd
        assert ppd['pink']<2.2*ppd['violet'], ppd   # top product is the best, not 4x the rest
        # a lab kit is a real cost: Blue Glass clears less than a Velvet Violet plant
        kit=200
        assert await ev("HARD.blue.make*HARD.blue.base")-kit < 5*await ev("STRAINS.violet.base")
        # soft cap
        assert await ev("priceSoft(2.5)")==2.5 and await ev("priceSoft(3)")==3 and await ev("priceSoft(5)")==4
        await ev(f"{S}.rep=2000;{S}.xp.hustle=3000;{S}.xp.grow=30000;{S}.xp.fish=30000;{S}.xp.player=30000;{S}.xp.thief=30000;{S}.xp.chem=30000;{S}.story.ch=6")
        raw,m=await ev("priceRaw()"),await ev("priceMult()")
        assert raw>2.5 and abs(m-await ev('priceSoft(priceRaw())'))<1e-9, (raw,m)
        # costs grow with rank
        await ev(f"{S}.rep=0"); w0=await ev("crewWage({wage:80})"); s0=await ev("supportAmt()"); r0=await ev("motelRent()")
        await ev(f"{S}.rep=2000"); w5=await ev("crewWage({wage:80})"); s5=await ev("supportAmt()"); r5=await ev("motelRent()")
        assert (w0,s0,r0)==(80,100,200) and (w5,s5,r5)==(280,1600,700), (w0,s0,r0,w5,s5,r5)
        await ev(f"{S}.crew=[{{name:'T',role:'runner',wage:80,loyal:80,where:'alley'}}];{S}.dirty=1000;{S}.clean=0;crewDay()")
        assert await ev(f"{S}.dirty")<=720
        # board jobs: flat rewards scale with the chapter
        async def flat(ch):
            await ev(f"{S}.story.ch={ch}")
            out=[]
            for i in range(12):
                await ev(f"{S}.board=[];{g}.genBoard()")
                out+=await ev(f"{S}.board.filter(q=>q.type==='water').map(q=>q.rw.dirty)")
            return set(out)
        assert await flat(0)<={30}; late=await flat(6); want=round(30*(1+6*await ev('BAL.jobGrowth'))/5)*5; assert late<={want} , (late,want)
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
