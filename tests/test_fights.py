"""Fights: read the tell, dodge/duck/block (hold S), counter while he's open; moving guards (Q/E head, Z/C body), the belly,
★ button, he reads a habit, he gets heated; stars, knockdowns, styles, run, quick option."""
import asyncio,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from fonts import setup, GAME
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(); pg=await b.new_page(viewport={'width':1280,'height':800})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await setup(pg); await pg.add_init_script("window.__brawlTest=true"); await pg.goto(GAME); await pg.wait_for_timeout(900)
        await pg.click('#btnNew'); await pg.wait_for_timeout(500); await pg.evaluate('window.__g.csEnd()'); await pg.wait_for_timeout(400); await pg.evaluate('window.__g.closeModal()')
        g='window.__g'; S=g+'.S'; P=g+'.PO'; ev=pg.evaluate
        await ev("document.getElementById('toasts').style.display='none'")
        # styles: every one has moves whose cues have an answer, and names map to the right style
        assert await ev(f"Object.values({g}.PO_STYLES).every(s=>s.moves.length>=3&&s.moves.every(m=>m.hits.every(h=>PO_AVOID[h[0]])))")
        assert await ev(f"{g}.poStyleFor({{name:'Mugger',diff:.15}})")=='swinger'
        assert await ev(f"{g}.poStyleFor({{name:'Nicky Snorlax',diff:.7}})")=='nicky'
        assert await ev(f"{g}.poStyleFor({{name:'Viper crew',diff:.3}})")=='slasher'
        # the Pit: ten named fighters, five headliners with their own style and a signature move
        assert await ev("PIT_CARD.length")==10 and await ev("PIT.join()===PIT_CARD.map(c=>c.name).join()")
        assert await ev("PIT_CARD.filter(c=>c.head).length")==5
        assert await ev("PIT_CARD.every(c=>PO_STYLES[c.style]&&c.look&&c.nick&&c.line)")
        assert await ev("PIT_CARD.filter(c=>c.head).every(c=>PO_STYLES[c.style].moves.some(m=>m.sig&&m.name===c.sig)&&FT_BUILD[PO_STYLES[c.style].build])")
        start=lambda name,diff,extra='': f"window.__res=null;{g}.fight({{name:'{name}',diff:{diff},line:'x'{extra}}},r=>window.__res=r)"
        # The fight runs on its own clock (frames are capped at 50 ms), so under CI load it falls behind
        # the wall clock. Wait on fight state, never a fixed time; for timing reads, pause the fight clock
        # (PO.freeze) while the tell is set up and the key goes in.
        until=lambda js,timeout=20000: pg.wait_for_function(js,timeout=timeout)
        live=f"{P}&&!{P}.res&&{P}.msgT<=0.6&&!({P}.freeze>0)"
        ready=lambda: until(f"{live}&&!{P}.p.act")
        tell=lambda cue,t=0.5: f"(()=>{{const B={P};B.e.move={{name:'t',hits:[['{cue}',0.5,10,1.5]]}};B.e.hi=0;B.e.state='tell';B.e.t={t};B.e.tellT=0.5;}})()"
        async def read(setup,key):
            await ev(f"{P}.freeze=99;"+setup); await pg.keyboard.press(key); await ev(f"{P}.freeze=0")
        await ev(start('Mugger',0.15,',rob:true')); await pg.wait_for_timeout(200)
        await pg.click('#foot button >> nth=0'); await ready()
        assert await ev(f"!!{P}") and await ev(f"{P}.style")=='swinger'
        # punching a raised guard is blocked and costs stamina (force the guard to hold)
        await ev(f"Math.random=()=>0.01;{P}.e.state='idle';{P}.e.t=9;{P}.e.gz='low';{P}.e.gt=99"); hp=await ev(f"{P}.e.hp")
        await pg.keyboard.press('z'); await until(f"{P}.p.hitDone")
        assert await ev(f"{P}.e.hp")==hp and await ev(f"{P}.p.st")<100
        # a left hook: getting hit hurts...
        await ready(); h0=await ev(f"{P}.p.hp"); await ev(tell('L')); await pg.screenshot(path='fight_tell.png')
        await until(f"{P}.p.hp<{h0}")
        # ...holding S blocks a jab and takes a fifth...
        await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.p.stun=0"); await ready(); h1=await ev(f"{P}.p.hp")
        await ev(f"{P}.freeze=99;"+tell('J',0.3)); await pg.keyboard.down('s'); await ev(f"{P}.freeze=0")
        await until(f"{P}.e.state!='tell'"); await pg.keyboard.up('s')
        lost=h1-await ev(f"{P}.p.hp"); assert 0<lost<=4, lost
        # ...slipping the wrong way gets you hit, the right way opens him up
        await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.p.stun=0"); await ready(); h2=await ev(f"{P}.p.hp")
        await read(tell('L',0.2),'a'); await until(f"{P}.p.hp<{h2}")
        await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.p.stun=0;{P}.p.act=null"); await ready(); h3=await ev(f"{P}.p.hp")
        await read(tell('L',0.2),'d'); await until(f"{P}.e.state!='tell'")
        assert await ev(f"{P}.p.hp")==h3 and await ev(f"{P}.e.state")=='open'
        await pg.screenshot(path='fight_open.png')
        # his guard: body shots get past a high guard, W+punch goes to the head and is caught by it
        await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.e.gz='high';{P}.e.gt=99;{P}.p.act=null;{P}.p.st=100;{P}.p.gas=0"); await ready()
        e0=await ev(f"{P}.e.hp"); await pg.keyboard.press('z'); await until(f"{P}.p.hitDone")
        assert await ev(f"{P}.e.hp")<e0 and await ev(f"{P}.p.aim")=='body'
        await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.e.gz='high';{P}.e.gt=99"); await ready()
        e0=await ev(f"{P}.e.hp"); await pg.keyboard.press('q'); await until(f"{P}.p.hitDone")
        assert await ev(f"{P}.e.hp")==e0 and await ev(f"{P}.p.aim")=='head'
        # a punch that lands past the guard makes him answer quickly
        assert await ev(f"{P}.e.t")<=9
        # head hook (E) is a head shot; the ★ button spends a star
        await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.e.gz='low';{P}.e.gt=99;{P}.p.act=null;{P}.p.st=100"); await ready()
        await pg.keyboard.press('e'); assert await ev(f"{P}.p.act")=='hook' and await ev(f"{P}.p.aim")=='head'
        await ev(f"{P}.p.act=null;{P}.e.state='idle';{P}.e.t=9;{P}.e.hp=999;{P}.p.stars=1;{P}.p.st=100"); await ready()
        await pg.wait_for_function("document.querySelector('#brw .pob-star').classList.contains('on')")
        await ev("document.querySelector('#brw .pob-star').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
        assert await ev(f"{P}.p.act")=='star' and await ev(f"{P}.p.stars")==0
        await until(f"{P}.e.hp<999")
        # the touch grid: BODY HOOK is a body shot
        await ev(f"{P}.p.act=null;{P}.e.state='idle';{P}.e.t=9;{P}.p.st=100"); await ready()
        await ev("document.querySelector('#brw .pob-p button[data-k=hook][data-aim=body]').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))")
        assert await ev(f"{P}.p.act")=='hook' and await ev(f"{P}.p.aim")=='body'
        await ev(f"{P}.p.act=null")
        # lean on one dodge and he reads it: a fake from the side you go to, then the real one
        await ready(); await ev(f"{P}.adapt=1;{P}.p.hist=['left','left','left','left'];{P}.e.state='idle';{P}.e.t=0")
        await until(f"{P}.e.state=='tell'"); assert await ev(f"{P}.e.move.read&&{P}.e.move.feint&&{P}.e.move.hits[1][0]=='L'")
        assert await ev(f"{P}.reads")==1 and await ev(f"{P}.p.hist.length")==0
        await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.e.move=null;{P}.p.stun=0;{P}.p.hp={P}.p.max")
        # hurt below 40%, he gets heated: quicker
        await ready(); sp=await ev(f"{P}.speed"); await ev(f"{P}.e.state='open';{P}.e.t=3;{P}.e.hp={P}.e.max*0.41;{P}.e.rage=false")
        await pg.keyboard.press('c'); await until(f"{P}.e.rage"); assert await ev(f"{P}.speed")<sp
        await ev(f"{P}.e.hp={P}.e.max;{P}.e.state='idle';{P}.e.t=9")
        # counter while he's open
        await ready(); await ev(f"{P}.e.state='open';{P}.e.t=3"); e0=await ev(f"{P}.e.hp"); await pg.keyboard.press('c')
        await until(f"{P}.e.hp<{e0}")
        # a clothesline must be ducked
        await ready(); await ev(f"{P}.e.state='idle';{P}.e.t=9"); h4=await ev(f"{P}.p.hp")
        await read(tell('H',0.2),'s'); await until(f"{P}.e.state!='tell'")
        assert await ev(f"{P}.p.hp")==h4 and await ev(f"{P}.e.state")=='open'
        # a cheap shot on a taunt earns a star; the star punch spends it
        await ready(); await ev(f"{P}.e.state='taunt';{P}.e.t=2"); await pg.keyboard.press('z'); await until(f"{P}.p.stars==1")
        await ready(); await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.e.hp=999"); await pg.keyboard.press(' ')
        await until(f"{P}.e.hp<999"); assert await ev(f"{P}.p.stars")==0
        # out of stamina: gassed, can't punch
        await ready(); await ev(f"{P}.p.st=1;{P}.e.state='idle';{P}.e.t=9"); await pg.keyboard.press('c')
        assert await ev(f"{P}.p.gas")>0
        # knockout wins
        await ev(f"{P}.p.gas=0;{P}.p.st=100"); await ready(); await ev(f"{P}.e.state='open';{P}.e.t=3;{P}.e.hp=1")
        await pg.keyboard.press('z'); await until(f"{P}.res=='win'")
        await until(f"{P}.over>1.25"); await pg.keyboard.press('Enter')
        await until(f"window.__res=='win'&&!{P}")
        # a boss gets back up faster before he stays down
        await ev(start('Nicky Snorlax',0.7,',run:false')); await pg.click('#foot button >> nth=0'); await ready()
        assert await ev(f"{P}.e.maxKd")==3; sp=await ev(f"{P}.speed")
        await ev(f"{P}.e.state='open';{P}.e.t=3;{P}.e.hp=1"); await pg.keyboard.press('z')
        await until(f"{P}.e.state=='down'"); assert not await ev(f"{P}.res")
        await until(f"{P}.speed<{sp}")
        assert await ev(f"{P}.e.hp")>0
        await pg.screenshot(path='fight_boss.png')
        # the belly turns body shots away while he's set; the head is the way in
        await ready(); await ev(f"{P}.e.state='idle';{P}.e.t=9;{P}.p.st=100;{P}.p.gas=0"); e0=await ev(f"{P}.e.hp")
        await ev("Math.random=()=>0.99"); await pg.keyboard.press('z'); await until(f"{P}.p.hitDone")
        assert await ev(f"{P}.e.hp")==e0 and await ev(f"{P}.G.belly")
        # losing
        await ready(); await ev(f"{P}.p.hp=1;{P}.p.stun=0;{P}.msgT=0"); await ev(tell('C'))
        await until(f"{P}.res=='lose'")
        await until(f"{P}.over>1.25"); await pg.keyboard.press('Enter')
        await until("window.__res=='lose'")
        # running
        await ev(f"{S}.gear.shoes=2;"+start('Mugger',0.1,',rob:true')); await pg.click('#foot button >> nth=0'); await ready()
        for _ in range(12):
            if await ev(f"{P}.res"): break
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(100)
        await until(f"{P}.over>1.25"); await pg.keyboard.press('Enter'); await until("window.__res")
        assert await ev("window.__res") in ('ran','lose')
        # quick fights still resolve instantly
        await ev(f"{g}.AU.set.quickFight=true;"+start('Mugger',0.1,',rob:true')); await pg.click('#foot button >> nth=0'); await until("window.__res")
        assert await ev("window.__res") in ('win','lose') and await ev(f"!{P}")
        assert errs==[],errs
        print('ok'); await b.close()
asyncio.run(main())
