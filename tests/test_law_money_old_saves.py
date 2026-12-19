"""Law and money after the simplification: heat has one floor (your record, or a warrant/probation for a few
days) and the HUD says why heat won't drop; stocks are buy and sell only on 7 tickers; and an old save loads
with its case file dropped, shorts bought back, removed tickers sold and prices rounded, with no heat jump."""
import asyncio,sys,os,json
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
        await ev("if(CS)csEnd(); closeModal(); if(S.tut)S.tut.on=false; document.getElementById('toasts').style.display='none'")

        # ----- one heat floor -----
        assert await ev("BAL.recordFloor.cap")<20, 'a record floor of 20 would block the "end days with heat under 20" steps'
        assert await ev("S.record=0;S.heatFloor=null;heatFloor()")==0 and await ev("heatWhy()")==''
        assert await ev("S.record=2;heatFloor()")==10 and await ev("S.record=9;heatFloor()")==await ev("BAL.recordFloor.cap")
        await ev("S.record=2;S.heat=0;S.min=12*60;update(0.01)"); assert await ev("S.heat")==10, 'the record did not hold heat up'
        assert await ev("heatWhy()")=="Record: heat won't drop below 10"
        await ev("renderHUD&&renderHUD()") if await ev("typeof renderHUD==='function'") else None
        await pg.wait_for_timeout(700)
        assert "Record: heat won't drop below 10" in await pg.inner_text('#hud'), 'the HUD does not say why heat is stuck'
        # a warrant or probation raises the same floor for a few days, then the record is what is left
        await ev("S.heatFloor={until:S.day+2,min:45};update(0.01)")
        assert await ev("S.heat")==45 and 'Wanted' in await ev("heatWhy()") and await ev("heatFloor()")==45
        await ev("S.day+=3;S.heat=12"); assert await ev("heatFloor()")==10
        # sleeping cannot cool below it either
        await ev("S.heat=11;S.scene='town';endDay('alley')"); await pg.wait_for_timeout(300); await ev("closeModal()")
        assert await ev("S.heat")==10, await ev("S.heat")
        # sealing a prior lowers it
        await ev("S.record=1"); assert await ev("heatFloor()")==5
        # the journal shows the path, not the karma number, and no case file
        await ev("S.karma=20;journal('story')"); await pg.wait_for_timeout(150); body=await pg.inner_text('#body'); await ev("closeModal()")
        assert 'Your path: Good Heart' in body and '+20' not in body and 'file on you' not in body, body[:200]

        # ----- stocks: 7 tickers, every tier unlocks something, buy and sell only -----
        assert await ev("STOCKS2.map(d=>d.s).join()")=='TBIL,PPX,HCRE,GCR,TWG,GRNL,PCOIN'
        assert await ev("[...new Set(STOCKS2.map(d=>d.tier))].join()")=='0,1,2,3,4'
        assert await ev("Object.keys(SEC_NEWS).every(k=>STOCKS2.some(d=>d.sec===k))"), 'sector news for a sector nobody trades'
        await ev("for(const k in S.xp)S.xp[k]=99999;S.clean=1e6;stocksSync();S.day=3;S.min=10*60;stockDetail('GCR')"); await pg.wait_for_timeout(200)
        foot=await pg.inner_text('#foot'); assert 'Short' not in foot and 'Cover' not in foot and 'Sell all' in foot, foot
        await ev("closeModal();for(let i=0;i<200;i++)stepStocks(0.006);overnightStocks()")
        cents=lambda: ev("S.stocks.every(o=>o.hist.concat(o.intra).every(v=>Math.round(v*100)===+(v*100).toFixed(6))&&Math.round(o.p*1e4)===+(o.p*1e4).toFixed(4))")
        assert await cents(), await ev("JSON.stringify(S.stocks.map(o=>[o.p,o.hist.slice(-2),o.intra.slice(-2)]))")
        assert await ev("S.stocks.find(o=>o.s==='TBIL').p")!=100, 'rounding froze the Treasury fund'

        # ----- the casino floor has no Classic slots -----
        await ev("casinoMenu()"); await pg.wait_for_timeout(150); assert 'Classic' not in await pg.inner_text('#body'); await ev("closeModal()")
        assert await ev("typeof slView")=='undefined' and await ev("typeof SL_SYM")=='undefined' and await ev("typeof slEval")=='function'

        # ----- an old save -----
        r=await ev("""(()=>{const o=JSON.parse(JSON.stringify(S));
          delete o.recGrace; o.caseFile=80; o.record=3; o.heat=2; o.heatFloor=null; o.clean=1000; o.bank={bal:5000,earned:0};
          o.stats.stockGain=0; o.stats.shorts=2;
          const mk=(s,p)=>({s,p,open:p,hist:[p*1.0123456789,p/3],intra:[p*1.000001234],earn:9});
          o.stocks=[mk('TBIL',100.123456789),mk('PPX',300),mk('NMBS',120.5),mk('VLTA',80),mk('GCR',60),mk('SNPH',10)];
          o.shares={PPX:2,NMBS:10,VLTA:-20,GCR:-5,SNPH:0}; o.basis={PPX:500,NMBS:1000,VLTA:2000,GCR:250,SNPH:0};
          o.off={wires:[],cash:10,clean:20,sh:{NMBS:4,GCR:3},basis:{NMBS:400,GCR:150},held:{NMBS:1,GCR:1},wk:-1,out:0,intro:true};
          const s=fromSave(o); const again=fromSave(JSON.parse(JSON.stringify(s)));
          return {case:'caseFile' in s, grace:s.recGrace, heat:s.heat, clean:s.clean, bank:s.bank.bal, shares:s.shares, basis:s.basis,
            syms:s.stocks.map(x=>x.s).join(), tbil:s.stocks[0].p, hist:s.stocks[0].hist.slice(0,2), ppxHist:s.stocks[1].hist.length,
            off:s.off, gain:s.stats.stockGain, shorts:'shorts' in s.stats, stable:JSON.stringify(s)===JSON.stringify(again)}})()""")
        assert r['case'] is False and r['shorts'] is False and r['stable'], r
        # NMBS sold: +1205. VLTA short 20 @80 costs 1600, GCR short 5 @60 costs 300: 1000+1205-1900 = 305
        assert abs(r['clean']-305)<1e-6 and r['bank']==5000, r
        assert r['shares']=={'PPX':2} and r['basis']=={'PPX':500}, r['shares']
        assert r['syms']=='TBIL,PPX,GCR' and r['tbil']==100.1235 and r['hist']==[101.36,33.37] and r['ppxHist']==2, r
        assert r['off']['sh']=={'GCR':3} and abs(r['off']['clean']-(20+4*120.5))<1e-6 and r['off']['cash']==10 and 'NMBS' not in r['off']['held'], r['off']
        # realized: NMBS +205, VLTA 2000-1600, GCR 250-300, offshore NMBS 482-400
        assert abs(r['gain']-(205+400-50+82))<1e-6, r['gain']
        # the tickers the save never had come back the first time the market is looked at, in table order
        assert await ev("""(()=>{const o=JSON.parse(JSON.stringify(S));o.stocks=o.stocks.filter(x=>x.s==='GCR'||x.s==='TBIL').reverse();const keep=o.stocks[0].hist.join();
          S=fromSave(o);stocksSync();return S.stocks.map(x=>x.s).join()==='TBIL,PPX,HCRE,GCR,TWG,GRNL,PCOIN'&&S.stocks[3].hist.join()===keep})()"""), 'saved price history was not kept'
        # heat was 2 with three priors: no jump on load, and the floor starts once heat has climbed past it
        assert r['grace'] is True and r['heat']==2
        await ev("""(()=>{const o=JSON.parse(JSON.stringify(S));delete o.recGrace;o.record=3;o.heat=2;o.heatFloor=null;S=fromSave(o);S.min=12*60;update(0.01)})()""")
        assert await ev("S.heat")<=2 and await ev("heatFloor()")==0, 'heat jumped on load'
        await ev("S.heat=40;update(0.01);S.heat=0;update(0.01)"); assert await ev("S.heat")==15 and await ev("S.recGrace")==False
        # a short too big for the cash on hand takes savings next and never goes below zero
        r=await ev("""(()=>{const o=JSON.parse(JSON.stringify(S));o.clean=100;o.bank={bal:300,earned:0};
          o.stocks=[{s:'GCR',p:50,open:50,hist:[50],intra:[50],earn:9}];o.shares={GCR:-10};o.basis={GCR:500};
          const s=fromSave(o);return [s.clean,s.bank.bal,s.shares.GCR||0]})()""")
        assert r==[0,0,0], r
        assert not errs, errs
        print('PASS test_law_money_old_saves')
        await b.close()
asyncio.run(main())
