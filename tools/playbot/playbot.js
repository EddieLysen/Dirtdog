'use strict';
// Dirtdogs playtest bot (browser side). tools/playbot/playbot.py injects this into a game opened
// with ?dev=1 through window.__devBridge, so it runs in the game's own global scope and uses the
// game's own code (interact(), buyerMenu(), storyCheck(), endDay() ...). It is never shipped.
// Everything is on window.__ap. See tools/playbot/README.md.
(()=>{
const A=window.__ap={log:[],stuck:[]};
// How this bot plays. playbot.py --persona picks one (see README).
A.PERSONAS={
  // steady: sells a little, stops when heat is noticeable, home for dinner every night, safe board jobs
  conservative:{support:1,sellPass:2,heatStop:25,dinner:1,skipSell:0,skipWater:0,buyFast:false,bed:21,jobs:['lowheat','water','deliver']},
  // fast money: sells everything it can until heat is high, never goes home, buys upgrades at once
  aggressive:{support:0,sellPass:6,heatStop:70,dinner:0,skipSell:0,skipWater:0,buyFast:true,bed:23,jobs:['deliver','lowheat','water']},
  // imperfect: misses some sales and waterings, home about half the nights, stays up late
  casual:{support:0.6,sellPass:3,heatStop:45,dinner:0.5,skipSell:0.3,skipWater:0.25,buyFast:false,bed:24,jobs:null},
};
A.cfg=A.PERSONAS.aggressive;
const L=m=>A.log.push('d'+S.day+' '+Math.floor(S.min/60)+':'+String(Math.floor(S.min%60)).padStart(2,'0')+' '+m);
const vis=()=>{const m=document.getElementById('modal');return m&&getComputedStyle(m).display!=='none'};
const btn=(re)=>[...document.querySelectorAll('#foot button, #modal button')].find(b=>re.test(b.innerText)&&!b.disabled);
const slot=id=>S.inv.findIndex(s=>s&&s.id===id);
const tick=(sec)=>{for(let i=0;i<sec/0.5;i++)update(0.5);};
A.tick=tick;A.btn=btn;
A.step=()=>{ const s=curStep(); return s?s.t:null; };
A.dialog=()=>{let n=0;while(vis()&&n++<12){const b=btn(/Got it|Next|Continue|OK|Close|Leave|Done|Back/i);if(!b){break;}b.click();}if(vis())closeModal();};
A.tp=(x,y)=>{S.scene='town';S.px=x;S.py=y;};
A.talk=(id)=>{const n=npcs.find(n=>n.type==='contact'&&n.id===id);if(!n)return 'no npc';A.tp(n.x-8,n.y+4);if(vis())closeModal();interact();const t=document.getElementById('modal').innerText.slice(0,60);A.dialog();return t;};
// How many plants of each special crop the current step needs growing (the rest of the pots earn money).
A.needs=()=>{const st=A.step(),n={};const chem=lvl('chem');
  if(st==='Snow Leaf')n.coca=1;
  if(st==='The back room'&&A.total('raw_leaf')<5)n.coca=2;
  if(st==='Red Poppy')n.poppy=2;
  if(st==='Black Tar'){if(A.total('raw_pod')<4)n.poppy=2;if(chem<2&&A.total('raw_leaf')<5)n.coca=2;}
  if(st==='Blue Glass'&&chem<3&&A.total('raw_leaf')<5)n.coca=2;
  if(st==='Pink Lace'&&A.total('raw_pod')<2)n.poppy=1;
  if(st==='Velvet Violet'||st==='High society')n.violet=6;
  if(st==='The whole menu'){for(const k of ['kush','glue','violet'])if(!sIn('soldBy',k))n[k]=1;if(!sIn('soldBy','hd_tar')&&A.total('raw_pod')<4)n.poppy=2;if(!sIn('soldBy','hd_pink')&&A.total('raw_pod')<2)n.poppy=1;}
  if(st==='Sticky fingers'||st==='Glue moves')n.glue=3;
  // Chemist levels gate Black Tar (2), Blue Glass (3) and Pink Lace (4): about 25 XP a batch, so grow leaves to cook
  const target={'Black Tar':2,'Blue Glass':3,'Pink Lace':4}[st]||0;
  if(chem<target)n.coca=Math.max(n.coca||0,6);
  else if(typeof unl==='function'&&unl('white')&&st!=='Snow Leaf')n.coca=Math.max(n.coca||0,3);   // White Line is good money too
  return n;};
// what you own of something, stashes included, and a way to bring it back to the backpack
A.total=(id)=>countItem(id)+Object.values(S.chests||{}).reduce((a,c)=>a+(c||[]).reduce((x,q)=>x+(q&&q.id===id?q.n:0),0),0);
A.fetch=(id)=>{for(const k in S.chests)(S.chests[k]||[]).forEach((q,i)=>{if(q&&q.id===id&&A.room()){const left=addItem(id,q.n);if(left>0)q.n=left;else S.chests[k][i]=null;}});return countItem(id);};
A.growing=(k)=>S.plants.alley.concat(S.plants.lot||[],S.plants.clear||[]).filter(p=>p&&p.strain===k).length;
A.nextCrop=()=>{const n=A.needs(),poor=S.dirty+S.clean<300&&A.growing('glue')+A.growing('kush')+A.growing('violet')<2;if(!poor)for(const k in n)if(strainOK(k)&&A.growing(k)<n[k])return k;
  return ['violet','glue','kush'].find(k=>strainOK(k));};
// keep one backpack slot free: move the biggest stack of something you are not about to use to the alley stash
A.room=()=>{const N=invSize();if(S.inv.slice(0,N).some(s=>!s))return true;const keep=/^(can|seed_|bag_|hd_|groceries|crate|spray|narcan|labkit)/;const i=S.inv.slice(0,N).findIndex(s=>s&&!keep.test(s.id));if(i<0)return false;const it=S.inv[i];S.inv[i]=null;addItem(it.id,it.n,S.chests.alley,36);return true;};
A.wantLab=()=>{const st=A.step(),chem=lvl('chem'),has=(id,n)=>A.total(id)>=n&&A.fetch(id)>=n;if(S.energy<12)return null;
  if(st==='The back room')return has('raw_leaf',5)?'white':null;
  if(st==='Black Tar')return chem>=2&&has('raw_pod',4)?'tar':has('raw_leaf',5)?'white':null;
  if(st==='Blue Glass')return chem>=3&&has('labkit',1)?'blue':has('raw_pod',4)&&chem>=2?'tar':has('raw_leaf',5)?'white':null;
  if(st==='Pink Lace')return chem>=4&&has('raw_pod',2)&&has('labkit',1)?'pink':chem>=3&&has('labkit',1)?'blue':null;
  // otherwise turn what is on hand into product to sell
  return has('raw_leaf',5)?'white':chem>=2&&has('raw_pod',4)?'tar':null;};
A.labIndex=(k)=>hardOpen().indexOf(k);
A.tend=()=>{
  const lazy=A.lazyDay===S.day;
  const beds=[[HOME.pots,S.plants.alley,S.potsOwned]];
  if(S.visited.flats)beds.push([LOT_POTS,S.plants.lot,LOT_POTS.length]);
  if(S.unlock.canyon)beds.push([CLEAR_POTS,S.plants.clear,CLEAR_POTS.length]);
  for(const [pots,arr,n] of beds) pots.forEach(([tx,ty],k)=>{ if(k>=n)return; const p=arr[k]; A.tp(tx*T+8,ty*T+20);
    const hold=id=>{const i=slot(id);if(i>=0)S.hot=i;return i>=0};
    if(!p){const k=A.nextCrop();if(k){if(countItem('seed_'+k)<1){const c=Math.round(STRAINS[k].seed*seedMult());if(S.dirty+S.clean>=c+20)A.buy('seed_'+k,c);}if(hold('seed_'+k)){interact();A.did.plant++;}}}
    else if(p.pest){if(countItem('spray')<1&&S.dirty+S.clean>=ITEMS.spray.p+10)A.buy('spray',ITEMS.spray.p);if(hold('spray'))interact();}
    else if(p.days>=growDays(p.strain)){interact();A.did.harvest++;}
    else if(!p.w&&!lazy){if(hold('can'))interact();}
  });
};
A.sell=(max=6,want)=>{let n=0;if(S.heat>=A.cfg.heatStop)return 0;if(Math.random()<A.cfg.skipSell)return 0;for(const b of npcs.filter(x=>x.type==='buyer')){
  const w=b.want==='any'?null:b.want; if(w&&countItem(itemOf(w))<1)continue; if(want==='here'){const sp=A.spot();if(sp&&districtAt(b.x,b.y).id!==districtAt(sp[0],sp[1]).id)continue;}else if(want&&w!==want&&b.want!=='any')continue;
  if(npcs.some(c=>c.type==='cop'&&Math.hypot(c.x-b.x,c.y-b.y)<T*7))continue;
  A.tp(b.x-8,b.y+2);buyerMenu(b);const s=btn(/Sell 3/)||btn(/Sell 1/);if(s){s.click();n++;}else closeModal();if(n>=max)break;}return n;};
A.spot=()=>{const st=A.step();const at=id=>{const n=npcs.find(n=>n.type==='contact'&&n.id===id);return n?[n.x-24,n.y+20]:null};
  if(st==='Corner of the Flats'||st==='Rough trade'||st==='Vacant lot')return at('dre');
  if(st==='High society')return gateOpen('hill')?at('vic'):null;
  return null;};
A.board=(type)=>{A.tp(BOARD.x*T+8,(BOARD.y+1)*T+4);interact();let idx=S.board.findIndex(q=>!type||q.type===type);if(!type&&A.cfg.jobs){for(const t of A.cfg.jobs){const i=S.board.findIndex(q=>q.type===t);if(i>=0){idx=i;break;}}}const el=document.querySelectorAll('.qnote')[idx];if(el&&!el.disabled){el.click();return S.board[idx]?S.board[idx].title:'?';}closeModal();return 'none';};
A.buy=(id,c)=>{ if(!A.room())return false; if(S.dirty+S.clean<c)return false; if(addItem(id,1)>0)return false; pay(c); return true;};
})();
(()=>{
const A=window.__ap;
const L=A.L=(m)=>A.log.push('d'+S.day+' '+Math.floor(S.min/60)+':'+String(Math.floor(S.min%60)).padStart(2,'0')+' '+m);
const wealth=()=>S.dirty+S.clean;
const slot=id=>S.inv.findIndex(s=>s&&s.id===id);
A.morning=()=>{
  const st=A.step();
  A.did={plant:0,harvest:0,buy:[]};
  A.lazyDay=Math.random()<A.cfg.skipWater?S.day:0;
  A.dined=false;
  if(S.potsOwned<S.potsMax&&wealth()>=(A.cfg.buyFast?120:250)&&st!=='Tools of the trade'){pay(50);S.potsOwned++;L('pot');A.did.buy.push('pot');}
  if(countItem('groceries')<2&&wealth()>=60)A.buy('groceries',4);
  // child support: pay Jess in person, through the game's own menu, if this persona does
  if(S.family.owed>0&&wealth()>=S.family.owed+250&&Math.random()<A.cfg.support){const n=npcs.find(n=>n.type==='contact'&&n.id==='jess');if(n)A.tp(n.x-8,n.y+4);jessMenu();const b=A.btn(/Pay \$/);if(b){b.click();L('paid support');A.did.buy.push('support');}closeModal();}
  if(stt('laundered')>=300&&S.day%2===0&&S.dirty>=600&&A.cfg.support>0){const amt=Math.min(1000,Math.floor(S.dirty/200)*100);buyChips(amt);wager(Math.ceil(amt*0.35));cashOut();closeModal();L('laundered '+amt+' (shortcut)');}
  for(const id of ['hd_pink','hd_blue','hd_tar','hd_white','bag_violet','bag_glue','bag_kush'])if(A.total(id)>countItem(id))A.fetch(id);
  A.tend();
  // a slow day: nothing to pick or sell, so take the day labor shift if it is offered (not the aggressive persona)
  if(typeof slowDay==='function'&&slowDay()&&laborOpen()&&A.cfg.support>0&&S.laborDay!==S.day&&S.energy>=30){laborMenu();const b=A.btn(/Work the shift/);if(b){b.click();A.did.labor=1;L('day labor');}closeModal();}
  // board
  if(S.active.length<2&&S.board.length){const r=A.board(S.active.some(q=>q.type==='water')?'lowheat':undefined);L('board '+r);}
};
A.hooks=()=>{
  const st=A.step(); let r;
  if(st==='Vacant lot'&&!S.visited.flats){A.tp(LOT_POTS[0][0]*T+8,LOT_POTS[0][1]*T+20);A.tick(2);r='walked into the Flats: '+!!S.visited.flats;}
  else if(st==='Big Mo')r=A.talk('mo');
  else if(st==="Mo's connect")r=A.talk('mo');
  else if(st==="Rosa's lesson")r=A.talk('rosa');
  else if(st==='Meet Dre'||st==='Dock pass')r=A.talk('dre');
  else if(st==='Meet the Fence'||st==='Word from Sly')r=A.talk('sly');
  else if(st==='Be ready'&&countItem('narcan')<1&&wealth()>=ITEMS.narcan.p+20){r=A.buy('narcan',ITEMS.narcan.p)?'bought narcan':'no room for narcan';}
  else if(st==='Port authority'||st==='The trail')r=A.talk('ines');
  else if(st==='Night shipment'){
    if(S.flags.crateReady&&!S.flags.crate&&!S.flags.crateDone){A.room();A.tp(101*T+8,42*T+12);interact();A.dialog();r='picked up the crate: '+(countItem('crate')>0);}
    else if(S.flags.crate&&countItem('crate')>0)r=A.talk('sly');}
  else if((st==='Blue Glass'||st==='Pink Lace')&&countItem('labkit')<1&&wealth()>=260){r=A.buy('labkit',200)?'bought a lab kit':'no room for a lab kit';}
  else if(st==='The ranger'||st==='An invitation')r=A.talk('cole');
  else if(st==='Dress the part'){
    // buy the best-looking piece you can afford for each slot until the gate lets you in (6 drip)
    if(drip()<6){for(const slot of ['top','pants','shoes','hat','acc']){if(drip()>=6)break;const cur=S.wear[slot]&&WEAR[S.wear[slot]]?WEAR[S.wear[slot]].style:0;
      const opt=Object.keys(WEAR).filter(k=>WEAR[k].slot===slot&&!WEAR[k].crate&&WEAR[k].style>cur&&WEAR[k].p>0&&WEAR[k].p<=wealth()-200).sort((a,b)=>WEAR[b].style/WEAR[b].p-WEAR[a].style/WEAR[a].p)[0];
      if(opt&&pay(WEAR[opt].p)){S.wear[slot]=opt;A.did.buy.push(WEAR[opt].name);r='bought '+WEAR[opt].name+', drip '+drip();}}}
    else if(gateOpen('hill')){const d=DISTRICTS.find(d=>d.id==='hill');A.tp((d.x+d.w/2)*T,(d.y+d.h/2)*T);A.tick(2);r='through the gate: '+!!S.visited.hill;}}
  else if(st==='Victoria'||st==='Something stronger')r=A.talk('vic');
  else if(st==='Kingpin'&&!S.props.mansion&&S.clean>=PROPS.mansion.cost){S.clean-=PROPS.mansion.cost;S.props.mansion=true;A.did.buy.push('Hillcrest Mansion');r='bought the mansion';}
  else if(st==='Tell Jenn'||st==='The talk'){S.scene=homeScene();familyMenu('jenn');r='talked to Jenn';A.dialog();S.scene='town';}
  else if(st==='Moving day'||st==='The championship'){S.scene=homeScene();familyMenu('nathan');r='talked to Nathan';A.dialog();S.scene='town';}
  else if(st==='Meet Teal'||st==="Somebody's asking"||st==='Word on the boardwalk'||st==='Follow the money'||st==='The invitation')r=A.talk('teal');
  else if(st==='Find the leak')r=A.talk('dutch');
  else if(st==='Wings')r=A.talk('rook');
  else if(st==='A front'&&!S.props.laundry&&S.clean>=PROPS.laundry.cost){S.clean-=PROPS.laundry.cost;S.props.laundry=true;A.did.buy.push("Jeret's Laundry");r='bought the laundry';}
  else if(st==='Tools of the trade'&&wealth()>=180){pay(180);S.gear.shoes=1;r='bought shoes';A.did.buy.push('running shoes');}
  else if(st==='Off the street'&&S.clean>=400&&!S.room){S.clean-=400;S.room=true;r='motel';A.did.buy.push('motel room');}
  else if(st==='Wash it'&&S.dirty>=300){const d0=S.dirty;buyChips(300);wager(100);S.chips+=0;cashOut();closeModal();r='laundered 300 (shortcut), clean now '+S.clean;}
  if(r)L('hook '+st+': '+r);
  return r;
};
A.day=()=>{
  const d0=S.day;let steps=0,sold=0,e0=0;
  const rec={d:d0,step0:A.step(),q0:stt('quests')};
  const goHome=Math.random()<A.cfg.dinner;
  A.morning();
  while(S.day===d0&&steps<2000){
    steps++;A.tick(1.4);
    if(typeof CS!=='undefined'&&CS){try{csEnd();}catch(e){}}
    const m=document.getElementById('modal');if(m&&getComputedStyle(m).display!=='none')A.dialog();
    const h=S.min/60;
    if(steps%4===0&&h>=7&&h<21){
      if(S.energy<35&&countItem('groceries')>0){S.hot=slot('groceries');eatHeld();}
      {const sp=A.spot();if(sp&&districtAt(S.px,S.py).id!==districtAt(sp[0],sp[1]).id)A.tp(sp[0],sp[1]);}
      sold+=A.sell(A.cfg.sellPass,A.spot()?'here':undefined);
      A.hooks();
    }
    if(steps%12===0)A.tend();
    try{storyCheck();}catch(e){}
    // dinner at home between 5 and 9 on the nights this persona goes
    if(goHome&&!A.dined&&h>=17.2&&h<20.5&&S.flags.metFamily!==false&&!flAway()){
      A.dined=true;const px=S.px,py=S.py;S.scene='home';try{familyMenu('jenn');const b=A.btn(/Family dinner/);if(b)b.click();}catch(e){}
      A.dialog();if(typeof CS!=='undefined'&&CS){try{csEnd();}catch(e){}}A.dialog();S.scene='town';S.px=px;S.py=py;
    }
    if(h>=A.cfg.bed||h<4){
      // the day's ledger is cleared at bedtime, so read it first
      const led=(S.dlog&&S.dlog.led)||{};rec.rev=0;rec.exp=0;for(const k in led){if(led[k]>0)rec.rev+=led[k];else rec.exp-=led[k];}
      rec.jobsOpen=S.board.length;
      endDay(S.room?'motel':'shelter');break;}
  }
  rec.step1=A.step();rec.dirty=Math.round(S.dirty);rec.clean=Math.round(S.clean);rec.sold=sold;rec.heat=Math.round(S.heat);rec.rep=S.rep;rec.e=Math.round(S.energy);
  rec.net=netWorth();rec.love=Math.round(S.home.love);rec.sus=Math.round((S.fl&&S.fl.sus)||0);rec.away=flAway();rec.ch=S.story.ch+1;rec.quests=stt('quests')-rec.q0;rec.harv=A.did.harvest;rec.buys=A.did.buy;rec.dined=A.dined;
  rec.labor=!!A.did.labor;rec.idle=!sold&&!A.did.harvest&&!rec.quests&&!A.did.labor&&rec.step1===rec.step0;
  return rec;
};
})();

// ---- UI scan: what looks wrong on the screen that is open right now ----
(() => {
  const A = window.__ap;
  A.scan = () => {
    const W = innerWidth,
      H = innerHeight,
      bad = [];
    const name = (el) =>
      el.tagName.toLowerCase() +
      (el.id ? '#' + el.id : '') +
      (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/)[0] : '');
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('canvas, svg')) continue;
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      // anything inside a hidden ancestor reports a zero box, so skip empty boxes
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      if (el.closest('[aria-hidden="true"]')) continue;
      if (r.right > W + 2 || r.left < -2 || r.bottom > H + 2 || r.top < -2) {
        // a scrolling panel is allowed to be taller than the screen
        let p = el.parentElement,
          scrolls = false;
        while (p && p !== document.body) {
          const o = getComputedStyle(p).overflowY;
          if (o === 'auto' || o === 'scroll' || getComputedStyle(p).overflow === 'hidden') scrolls = true;
          p = p.parentElement;
        }
        if (!scrolls) bad.push(`off-screen ${name(el)} ${Math.round(r.left)},${Math.round(r.top)},${Math.round(r.right)},${Math.round(r.bottom)}`);
      }
      if (
        el.children.length === 0 &&
        el.innerText &&
        el.scrollWidth > el.clientWidth + 3 &&
        cs.overflowX !== 'visible'
      )
        bad.push(`clipped-text ${name(el)} "${el.innerText.trim().slice(0, 30)}"`);
    }
    return [...new Set(bad)].slice(0, 15);
  };
})();
