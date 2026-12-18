"""Fixes from the 2026-12-18 whole-game review: blackjack can't settle a round twice or deal to a busted hand,
craps pays Player XP only for bets that roll, hands bets back when you leave and resolves come bets on the
come-out, the 2am pass-out can't be jumped and passing out away from a bed costs like the street, the quest
board never takes a 4th or duplicate quest and pulls notes past their deadline, the water job counts every pot,
the margin call really covers shorts, paying court debt costs the cash, and a "big win" is 25x everywhere."""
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

        # ----- blackjack: Stand or Hit in the pause after a bust does nothing -----
        r=await ev("""(async()=>{
          S.chips=1000; tblOpen('bj'); BJS.phase='bet'; BJS.bets=[0,100,100];
          // pops from the end: h1, h2, dealer up, h1, h2, hole, then the hit
          BJS.shoe=BJS.shoe.slice(0,60).concat(['10♠','10♥','9♦','K♣','6♦','8♠','10♣'].reverse());
          await bjDeal();            // hand 1: 20, hand 2: 16, dealer 9 + 8
          bjKey('s');                // stand on 20
          bjKey('h'); await tsleep(320);  // hand 2 busts
          bjKey('s'); bjKey('h');    // both land in the bust pause
          await tsleep(3000);
          const out={chips:S.chips, cards:BJS.hands.map(h=>h.cards.length), res:BJS.hands.map(h=>h.res), sess:BJS.sess};
          tblClose(); closeModal(); return out})()""")
        print('blackjack',r)
        assert r['chips']==1000, r   # +100 on the 20, -100 on the bust: settled once
        assert r['cards']==[2,3] and r['res']==['WIN','BUST'], r
        assert r['sess']['w']+r['sess']['l']+r['sess']['p']==1, r

        # ----- craps: no XP for chips that never roll -----
        x0=await ev("S.chips=5000; tblOpen('cr'); S.xp.player")
        await ev("for(let i=0;i<50;i++){CR.chip=500; crAcross(); crPullAll();}")
        assert await ev("S.xp.player")==x0 and await ev("S.chips")==5000
        await ev("CR.chip=100; crAcross(); CR.point=6; crRollStart()"); await pg.wait_for_timeout(1400)
        assert await ev("S.xp.player")>x0, 'a bet that rolls still earns XP'
        # leaving brings every bet that can come down back to your chips
        await ev("CR.point=null; CR.pass=0; CR.odds=0; CR.comeP={}; CR.fire=0; CR.shooter={rolls:0,pts:0}")
        await ev("CR.chip=25; crWager(100); CR.place[6]=(CR.place[6]||0)+100; crWager(50); CR.hard.h8=50")
        await ev("crKey('escape')")
        assert await ev("!TB"), 'table closed'
        assert await ev("CR.place[6]||0")==0 and await ev("crOnTable()")==0
        # a come bet on a number stops you leaving and resolves on the come-out
        await ev("closeModal(); tblOpen('cr'); S.chips=1000; CR.point=null; CR.comeP={8:50}")
        await ev("crKey('escape')"); assert await ev("!!TB"), 'come bet keeps you at the table'
        c0=await ev("S.chips")
        await ev("CR.roll={a:3,b:4,t0:0}; crResolve()")
        assert await ev("Object.keys(CR.comeP).length")==0 and await ev("S.chips")==c0, 'seven on the come-out loses come bets'
        await ev("CR.point=null; CR.comeP={8:50}; CR.roll={a:5,b:3,t0:0}; crResolve()")
        assert await ev("S.chips")==c0+100, 'its number on the come-out pays even money'
        await ev("CR.point=null; CR.pass=0; crKey('escape'); closeModal()")
        # big win: 25x on one bet; a big $ win from a big bet doesn't count
        j0=await ev("S.stats.jackpots")
        await ev("tblOpen('cr'); S.chips=5000; CR.point=null; CR.field=600; CR.roll={a:6,b:6,t0:0}; crResolve()")
        assert await ev("S.stats.jackpots")==j0, 'a $1,800 field win is not a 25x win'
        await ev("CR.field=0; CR.props={box:10}; CR.roll={a:6,b:6,t0:0}; crResolve()")
        assert await ev("S.stats.jackpots")==j0+1, 'boxcars at 30:1 is'
        await ev("CR.props={}; CR.point=null; tblClose(); closeModal()")

        # ----- the 2am pass-out can't be jumped over -----
        await ev("S.scene='town'; S.px=4*16+8; S.py=9*16+8")
        d0=await ev("S.day")
        await ev("S._passed=false; S.min=90; S.min+=RIDE_MIN; update(0.016)")
        assert await ev("S.day")==d0+1, 'a ride from 1:30 to 2:15 still ends the day'
        # passing out in a building with no bed of yours is the street rules: wake in the alley, cash lifted
        # (other overnight events can move cash, so check the energy a pass-out leaves you with)
        await ev("closeModal(); S.energy=40; S._passed=false; S.scene='tavern'; S.min=2*60; update(0.016)")
        r=await ev("[S.day, S.scene, S.energy]"); print('tavern pass-out',r)
        assert r==[d0+2,'town',50], r
        # in your own bed it's a normal night
        await ev("closeModal(); S.props.apt=true; S.scene='apt'; S.energy=40; S._passed=false; S.min=2*60+30; update(0.016)")
        r=await ev("[S.day, S.scene, S.energy]"); print('apartment',r)
        assert r==[d0+3,'apt',100], r
        await ev("closeModal(); S.scene='town'")

        # ----- quest board: fast clicks never give a 4th or duplicate quest -----
        await ev("S.active=[]; S.day=5; S.min=8*60; genBoard(); boardMenu()")
        await ev("""(()=>{const n=i=>document.querySelector('.qnote[data-a="'+i+'"]');
          const a=[n(0),n(1),n(2)]; a[0].click(); a[0].click(); a[1].click(); a[2].click(); a[2].click();})()""")
        await pg.wait_for_timeout(500)
        assert await ev("S.active.length")<=3 and await ev("new Set(S.active).size")==await ev("S.active.length")
        # a note past its deadline comes down, and a taken one fails after the clock jumps past it
        await ev("closeModal(); S.active=[]; S.board=[{type:'water',n:1,title:'Morning routine',short:'x',rw:{dirty:30},xp:['grow',20],dl:720,id:1}]; S.min=13*60; boardMenu()")
        assert await ev("S.board.length")==0
        await ev("closeModal(); S.min=11*60; const q={type:'deliver',who:'mo',st:'kush',n:1,title:'D',short:'x',rw:{dirty:5},xp:['hustle',1],dl:21*60,id:2}; baseline(q); S.active=[q]; S.min=60; checkQuests()")
        assert await ev("S.active.length")==0, 'a 9pm delivery has failed by 1am'
        # the water job counts pots everywhere, not only the alley, apartment and warehouse
        await ev("S.plants.farm[0]={strain:'kush',days:1,w:false}; for(const k in S.plants) for(const p of S.plants[k]) if(p&&k!=='farm') p.w=true")
        assert await ev("qProg({type:'water'})[0]")==0
        await ev("S.plants.farm[0].w=true"); assert await ev("qProg({type:'water'})[0]")==1

        # ----- margin call covers shorts with clean cash, then savings -----
        r=await ev("""(()=>{for(const k in S.xp) S.xp[k]=99999; S.story.ch=STORY.length-1;
          const o=S.stocks.find(x=>!['Bonds','Index fund'].includes(SDEF(x.s).sec));
          if(lvl('player')<5) return 'lvl '+lvl('player');
          S.shares={}; S.basis={}; S.clean=Math.round(o.p*100); S.bank={bal:1e6,earned:0}; trade(o,-100);
          o.p*=4; overnightStocks(); return [S.shares[o.s], S.clean>=0, S.bank.bal<1e6]})()""")
        print('margin',r)
        assert r==[0,True,True], r
        # trade never leaves a half-done order
        r=await ev("""(()=>{const o=S.stocks.find(x=>!['Bonds','Index fund'].includes(SDEF(x.s).sec));
          S.shares={}; S.basis={}; S.clean=o.p*100; trade(o,-10); S.clean=o.p*15; const c=S.clean; trade(o,20);
          return [S.shares[o.s], S.clean===c]})()""")
        assert r==[-10,True], r

        # ----- paying court debt in the Lawyer app costs the cash -----
        await ev("S.case=null; S.courtDebt=500.4; S.clean=1000; lawyerMenu()")
        await ev("document.querySelector('.sevbox.debt button').click()")
        assert await ev("S.courtDebt")==0 and await ev("S.clean")==500
        await ev("closeModal()")

        # ----- roulette counts a big win at 25x -----
        assert 'tot * 25' in await ev("rlResolve.toString()")
        print('errs',errs); await b.close()
asyncio.run(main())
