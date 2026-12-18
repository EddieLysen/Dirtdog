"""Pet traits: every breed has its own small perk, dogs' work while walking with you, unhappy pets give nothing, best friends give half again as much."""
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
        await ev(f"{g}.closeModal();document.getElementById('toasts').style.display='none'")
        # every breed of every animal has a trait, and they are all different
        assert await ev("Object.values(PET_TYPES).every(t=>t.coats.every(c=>PET_TRAIT[c[0]]))")
        assert await ev("new Set(Object.values(PET_TRAIT).map(t=>t.k)).size")==17   # 16 breeds plus the retired black lab
        # the chihuahua replaced the black lab; a lab somebody already owns keeps working
        assert await ev("PET_TYPES.dog.coats.map(c=>c[0]).includes('Chihuahua')") and not await ev("PET_TYPES.dog.coats.map(c=>c[0]).includes('Black lab')")
        assert await ev("PET_TRAIT.Chihuahua.k")=='mug' and await ev("petTrait({coat:'Black lab'}).n")=='Retriever'
        assert await ev("petSprite({kind:'dog',coat:'Chihuahua',c1:'#d9a566',c2:'#f4e2c4'},0).width")>=16
        mk=lambda kind,ci: f"(()=>{{const p=newPet('{kind}',{ci},'T');p.bond=50;p.fed={S}.day;{S}.pets.push(p);return {S}.pets.length-1}})()"
        # the mutt raises prices only while it walks with you
        p0=await ev("priceRaw()"); i=await ev(mk('dog',0)); assert await ev("priceRaw()")==p0
        await ev(f"{S}.petOut={i}"); assert abs(await ev("priceRaw()")/p0-1.04)<1e-6
        # hungry or distant pets give nothing; best friends give half again as much
        await ev(f"{S}.pets[{i}].fed=-5"); assert await ev("petFx('price')")==0
        await ev(f"{S}.pets[{i}].fed={S}.day;{S}.pets[{i}].bond=85"); assert abs(await ev("petFx('price')")-0.06)<1e-9
        # home pets: tuxedo cat adds drip, parrot and rabbit add XP in their skill
        d0=await ev("drip()"); await ev(mk('cat',1)); assert await ev("drip()")==d0+2
        await ev(mk('parrot',1)); await ev(f"{S}.xp.fish=0;gainXP('fish',100)"); assert await ev(f"{S}.xp.fish")==108
        await ev(f"{S}.xp.grow=0;gainXP('grow',100)"); assert await ev(f"{S}.xp.grow")==100
        # the corgi brings family bond home every night
        await ev(f"{S}.pets=[];{S}.petOut=-1"); await ev(mk('dog',4)); l0=await ev(f"{S}.home.love"); await ev("petNight()")
        assert await ev(f"{S}.home.love")>=l0+2
        # the pet card names the trait
        await ev("petMenu(0)"); await pg.wait_for_timeout(200); assert 'Crowd favorite' in await pg.inner_text('#body'); await pg.screenshot(path='pet_trait.png')
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
