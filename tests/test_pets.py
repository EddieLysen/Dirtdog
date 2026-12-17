"""Pets: the alley stray, adoption, care, companion finds, nightly upkeep."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.goto(GAME); await pg.wait_for_timeout(800)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd();window.__g.closeModal()')
        g='window.__g'
        # stray shows up from day 2 in the alley
        await pg.evaluate(f"{g}.S.day=2;{g}.S.min=10*60;{g}.S.px=7*16+4;{g}.S.py=11*16+20;{g}.addItem('groceries',1)")
        await pg.wait_for_timeout(300)
        lbl=await pg.evaluate(f"({g}.getInteractable()||{{}}).label"); assert lbl=='A scruffy stray dog',lbl
        await pg.keyboard.press('e'); await pg.wait_for_timeout(300)
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(300)
        for _ in range(4):
            if await pg.locator('#petNm').count(): break
            await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(250)
        await pg.fill('#petNm','Rocket'); await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(300)
        S=await pg.evaluate(f"({{pets:{g}.S.pets,out:{g}.S.petOut}})")
        assert len(S['pets'])==1 and S['pets'][0]['name']=='Rocket' and S['out']==0,S
        # walking around: the dog follows and sometimes finds things
        await pg.evaluate(f"{g}.closeModal()")
        for i in range(3):
            await pg.keyboard.down('d'); await pg.wait_for_timeout(900); await pg.keyboard.up('d')
            await pg.keyboard.down('a'); await pg.wait_for_timeout(900); await pg.keyboard.up('a')
        await pg.screenshot(path='t48_walk.png')
        # adopt a cat from the phone app
        await pg.evaluate(f"{g}.S.dirty=5000;{g}.S.paws={{day:{g}.S.day,list:[{{k:'cat',c:0,n:'Mochi'}}]}};{g}.phoneMenu()"); await pg.wait_for_timeout(200)
        await pg.evaluate("window.__g.pawsApp()"); await pg.wait_for_timeout(300)
        await pg.click("button:text('Adopt')"); await pg.wait_for_timeout(300)
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(300)
        n=await pg.evaluate(f"{g}.S.pets.length"); assert n==2,n
        # at home: pets wander and can be fed/petted
        await pg.evaluate(f"{g}.closeModal();{g}.S.min=12*60;{g}.goInside('home');{g}.addItem('petfood',2)"); await pg.wait_for_timeout(800)
        await pg.evaluate("window.__g.petMenu(1)"); await pg.wait_for_timeout(200)
        await pg.click('#foot button >> nth=0'); await pg.wait_for_timeout(200)
        await pg.click('#foot button >> nth=1'); await pg.wait_for_timeout(200)
        S=await pg.evaluate(f"{g}.S.pets[1]"); assert S['fed']==await pg.evaluate(f"{g}.S.day") and S['bond']>25,S
        await pg.screenshot(path='t48_home.png')
        # nightly: unfed pets cost family bond, fed ones raise it
        await pg.evaluate(f"{g}.S.pets[0].fed={g}.S.day-3")
        love=await pg.evaluate(f"{g}.S.home.love")
        await pg.evaluate(f"{g}.closeModal();window.__g.petNight()")
        love2=await pg.evaluate(f"{g}.S.home.love"); assert love2==love-1,(love,love2)  # happy cat +1, hungry dog -2
        # every pet sprite draws
        await pg.evaluate("""()=>{const g=window.__g;for(const k in g.PET_TYPES)g.PET_TYPES[k].coats.forEach((c,i)=>{const p=g.newPet(k,i);for(const f of [0,1,2])g.petSprite(p,f);});}""")
        # finds: force a few
        await pg.evaluate("()=>{for(let i=0;i<20;i++)window.__g.petFind(window.__g.S.pets[0]);}")
        print('errs',errs); await b.close()
asyncio.run(main())
