"""Randomness streams: live play stays on Math.random, and a seed gives each system (weather, buyers, cops, loot, market, fishing, crime) its own repeatable rolls that don't shift when another system rolls more."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(900)
        ev=pg.evaluate
        # live play is unseeded: every stream reads Math.random
        assert await ev("rngSeed")==None
        assert await ev("(()=>{const m=Math.random;Math.random=()=>0.25;const r=[rnd(),rnd('cops'),rnd('fishing'),pick([1,2,3,4],'loot')];Math.random=m;return r})()")==[0.25,0.25,0.25,2]
        # same seed, same rolls, per stream
        roll="(()=>['weather','buyers','cops','loot','market','fishing','crime','misc'].map(k=>[0,1,2,3,4].map(()=>rnd(k))))()"
        a=await ev(f"seedRng(42),{roll}"); b2=await ev(f"seedRng(42),{roll}")
        assert a==b2, 'same seed must repeat'
        assert all(0<=x<1 for s in a for x in s)
        assert len({tuple(s) for s in a})==len(a), 'streams must differ'
        c=await ev(f"seedRng(43),{roll}"); assert c!=a
        # extra rolls in one stream don't move another
        f1=await ev("seedRng(7),[rnd('fishing'),rnd('fishing')]")
        f2=await ev("seedRng(7),rnd('cops'),rnd('cops'),rnd('cops'),[rnd('fishing'),rnd('fishing')]")
        assert f1==f2
        # Math.random is untouched by the seed, and unseeding goes back to it
        assert await ev("seedRng(5),Math.random()!==Math.random()")
        assert await ev("seedRng(null),(()=>{const m=Math.random;Math.random=()=>0.5;const r=rnd('crime');Math.random=m;return r})()")==0.5
        assert not errs, errs
        await b.close()
        print('PASS rng streams')
asyncio.run(main())
