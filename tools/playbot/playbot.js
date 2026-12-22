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
// Shortcut for a wash: bet the amount the cage asks for at a table and get back what a careful player
// gets on average (blackjack basic strategy, about 97% payback; see the casino sweep), not nothing.
// It takes the game time of $100 hands at the blackjack table (BAL.casinoMin.bj a hand), as a player's would.
A.play=(n)=>{wager(n,'bj');S.chips+=Math.round(n*0.97);spendMinutes(Math.ceil(n/100)*BAL.casinoMin.bj);};
A.dialog=()=>{let n=0;while(vis()&&n++<12){const b=btn(/Got it|Next|Continue|OK|Close|Leave|Done|Back/i);if(!b){break;}b.click();}if(vis())closeModal();};
A.tp=(x,y)=>{S.scene='town';S.px=x;S.py=y;};
A.talk=(id)=>{const n=npcs.find(n=>n.type==='contact'&&n.id===id);if(!n)return null;A.tp(n.x-8,n.y+4);if(vis())closeModal();interact();const t=document.getElementById('modal').innerText.slice(0,60);A.dialog();return t;};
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
A.fetch=(id)=>{const run=new Set((S.crew||[]).filter(c=>c.role==='runner').map(c=>S.chests[c.where]?c.where:'alley'));for(const k in S.chests)(S.chests[k]||[]).forEach((q,i)=>{if(run.has(k)&&/^(bag_|hd_)/.test(id)&&countItem(id)>0)return;if(q&&q.id===id&&A.room()){const left=addItem(id,q.n);if(left>0)q.n=left;else S.chests[k][i]=null;}});return countItem(id);};
A.growing=(k)=>S.plants.alley.concat(S.plants.lot||[],S.plants.clear||[]).filter(p=>p&&p.strain===k).length;
A.nextCrop=()=>{const n=A.needs(),poor=S.dirty+S.clean<300&&A.growing('glue')+A.growing('kush')+A.growing('violet')<2;if(!poor)for(const k in n)if(strainOK(k)&&A.growing(k)<n[k])return k;
  return ['violet','glue','kush'].find(k=>strainOK(k));};
// keep one backpack slot free: move the biggest stack of something you are not about to use to the alley stash
A.room=()=>{const N=invSize();if(S.inv.slice(0,N).some(s=>!s))return true;const keep=/^(can|seed_|bag_|hd_|groceries|crate|spray|narcan|labkit|rod|bait)/;const i=S.inv.slice(0,N).findIndex(s=>s&&!keep.test(s.id));if(i<0)return false;const it=S.inv[i];S.inv[i]=null;addItem(it.id,it.n,S.chests.alley,36);return true;};
A.wantLab=()=>{const st=A.step(),chem=lvl('chem'),has=(id,n)=>A.total(id)>=n&&A.fetch(id)>=n;if(S.energy<12)return null;
  if(st==='The back room')return has('raw_leaf',5)?'white':null;
  if(st==='Black Tar')return chem>=2&&has('raw_pod',4)?'tar':has('raw_leaf',5)?'white':null;
  if(st==='Blue Glass')return chem>=3&&has('labkit',1)?'blue':has('raw_pod',4)&&chem>=2?'tar':has('raw_leaf',5)?'white':null;
  if(st==='Pink Lace')return chem>=4&&has('raw_pod',2)&&has('labkit',1)?'pink':chem>=3&&has('labkit',1)?'blue':null;
  if(st==='The whole menu'){if(!sIn('soldBy','hd_blue')&&A.total('hd_blue')<1&&has('labkit',1))return 'blue';if(!sIn('soldBy','hd_pink')&&A.total('hd_pink')<1&&has('raw_pod',2)&&has('labkit',1))return 'pink';if(!sIn('soldBy','hd_tar')&&A.total('hd_tar')<1&&has('raw_pod',4))return 'tar';}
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
  // grow rooms you own: step inside and work the pots the same way
  const px=S.px,py=S.py;
  for(const k of ['apt','trap','wh','mansion']){ if(!S.props[k]||!INTERIORS[k]||!INTERIORS[k].pots.length||!S.plants[k])continue; S.scene=k;
    INTERIORS[k].pots.forEach(([tx,ty],i)=>{const p=S.plants[k][i]; S.px=tx*T+8;S.py=ty*T+20;
      const hold=id=>{const j=slot(id);if(j>=0)S.hot=j;return j>=0};
      if(!p){const c=A.nextCrop();if(c){if(countItem('seed_'+c)<1){const cost=Math.round(STRAINS[c].seed*seedMult());if(S.dirty+S.clean>=cost+20)A.buy('seed_'+c,cost);}if(hold('seed_'+c)){interact();A.did.plant++;}}}
      else if(p.pest){if(hold('spray'))interact();}
      else if(p.days>=growDays(p.strain)){interact();A.did.harvest++;}
      else if(!p.w&&!lazy){if(hold('can'))interact();}
    });}
  S.scene='town';S.px=px;S.py=py;
};
A.sell=(max=6,want)=>{let n=0;if((A.step()==='Lay low'||A.step()==='Cold case')&&S.heat>=8)return 0;if(S.heat>=Math.max(A.cfg.heatStop+(A.step()==='Rough trade'?20:0),(typeof heatFloor==='function'&&heatFloor()?heatFloor()+10:0)))return 0;if(Math.random()<A.cfg.skipSell)return 0;for(const b of npcs.filter(x=>x.type==='buyer')){
  const w=b.want==='any'?null:b.want; if(w&&countItem(itemOf(w))<1)continue; if(want==='here'){const sp=A.spot();if(sp&&districtAt(b.x,b.y).id!==districtAt(sp[0],sp[1]).id)continue;}else if(want&&w!==want&&b.want!=='any')continue;
  if(npcs.some(c=>c.type==='cop'&&Math.hypot(c.x-b.x,c.y-b.y)<T*7))continue;
  A.tp(b.x-8,b.y+2);buyerMenu(b);const s=btn(/Sell [35]\b/)||btn(/Sell 1\b/);if(s){s.click();n++;}else closeModal();if(n>=max)break;}return n;};
A.spot=()=>{const st=A.step();const at=id=>{const n=npcs.find(n=>n.type==='contact'&&n.id===id);return n?[n.x-24,n.y+20]:null};
  if(st==='Corner of the Flats'||st==='Rough trade'||st==='Vacant lot')return at('dre');
  if(st==='High society')return gateOpen('hill')?at('vic'):null;
  if(st==='Rumor mill'&&S.frenzy&&S.frenzy.until>nowAbs())return A.dspot(S.frenzy.d);
  if(st==='Boardwalk business')return A.dspot('board');
  if(st==='Island clientele'&&S.unlock.bay)return A.dspot('bay');
  return null;};
// somewhere to stand in a district: next to its contact, or outside a building's door
A.dspot=(id)=>{const who={core:'mo',flats:'dre',harbor:'ines',pine:'cole',hill:'vic',board:'teal',rail:'dutch',mesa:'rook'}[id];const n=who&&npcs.find(n=>n.type==='contact'&&n.id===who);
  if(n&&districtAt(n.x,n.y).id===id)return [n.x-24,n.y+20];
  const bl=buildings.find(b=>b.door&&districtAt(b.door.x*T,(b.door.y+1)*T).id===id);return bl?[bl.door.x*T+8,(bl.door.y+1)*T+8]:null;};
A.board=(type)=>{A.tp(BOARD.x*T+8,(BOARD.y+1)*T+4);interact();let idx=S.board.findIndex(q=>!type||q.type===type);if(!type&&A.cfg.jobs){for(const t of A.cfg.jobs){const i=S.board.findIndex(q=>q.type===t);if(i>=0){idx=i;break;}}}const el=document.querySelectorAll('.qnote')[idx];if(el&&!el.disabled){el.click();return S.board[idx]?S.board[idx].title:'?';}closeModal();return 'none';};
A.buy=(id,c)=>{ if(!A.room())return false; if(S.dirty+S.clean<c)return false; if(addItem(id,1)>0)return false; pay(c); return true;};
})();
(()=>{
const A=window.__ap;
const vis=()=>{const m=document.getElementById('modal');return m&&getComputedStyle(m).display!=='none'};
const L=A.L=(m)=>A.log.push('d'+S.day+' '+Math.floor(S.min/60)+':'+String(Math.floor(S.min%60)).padStart(2,'0')+' '+m);
const wealth=()=>S.dirty+S.clean;
const slot=id=>S.inv.findIndex(s=>s&&s.id===id);
A.morning=()=>{
  const st=A.step();
  A.did={plant:0,harvest:0,buy:[]};
  A.lazyDay=Math.random()<A.cfg.skipWater?S.day:0;
  A.dined=false;A.pitDay=0;
  if(S.potsOwned<S.potsMax&&wealth()>=(A.cfg.buyFast?120:250)&&st!=='Tools of the trade'){pay(50);S.potsOwned++;L('pot');A.did.buy.push('pot');}
  if(countItem('groceries')<2&&wealth()>=60)A.buy('groceries',4);
  try{A.expand();}catch(e){L('expand error '+e.message);}
  if(stt('laundered')>=300&&S.dirty>=600){const amt=Math.min(cageLimit(),Math.floor((S.dirty-200)/100)*100);if(amt>=300){buyChips(amt);A.play(Math.ceil(amt*washReq()));cashOut();closeModal();L('laundered '+amt+' at the cage (shortcut)');}}
  if(!S.props.laundry&&S.story.ch>=2&&S.clean>=PROPS.laundry.cost+1500){S.clean-=PROPS.laundry.cost;S.props.laundry=true;A.did.buy.push("Jeret's Laundry");L('bought the laundry');}
  if(S.props.laundry){const nu=LAUNDRY_UP[S.laundry.up||0];if(nu&&S.dirty>=nu[1]+2000){S.dirty-=nu[1];S.laundry.up=(S.laundry.up||0)+1;A.did.buy.push('laundry upgrade');}
    const a=Math.min(S.dirty-100,laundryCap()-S.laundry.dep);if(a>0){S.dirty-=a;S.laundry.dep+=a;}}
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
  else if((st==='Blue Glass'||st==='Pink Lace'||(st==='The whole menu'&&(!sIn('soldBy','hd_blue')&&A.total('hd_blue')<1||!sIn('soldBy','hd_pink')&&A.total('hd_pink')<1)))&&countItem('labkit')<1&&wealth()>=260){r=A.buy('labkit',200)?'bought a lab kit':'no room for a lab kit';}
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
  else if(st==='Wash it'&&S.dirty>=300){const d0=S.dirty;buyChips(300);A.play(100);cashOut();closeModal();r='laundered 300 (shortcut), clean now '+S.clean;}
  else if(st==='Rumor mill'&&!(S.frenzy&&S.frenzy.until>nowAbs())&&hr()>=11&&hr()<19&&!(S.tav&&S.tav.day===S.day&&S.tav.rumor)){if(vis())closeModal();tealMenu();const b=A.btn(/Any rumors/);if(b){b.click();A.dialog();r='rumor: '+(S.frenzy&&S.frenzy.d);}closeModal();}
  else if(st==='Low profile, high thread count'&&S.unlock.bay&&S.clean>=365&&S.flags.spaDay!==S.day){S.clean-=15;resortMenu();const b=A.btn(/Spa day/);if(b){b.click();r='spa day';}A.dialog();}
  else if(st==='The rat'){if(vis())closeModal();storyTalk(curStep().talk);A.adv(/bus ticket|fake shipment|example/);
    const want=A.cfg.heatStop>=70?[/example/]:A.cfg.support>=1?[/bus ticket/,/fake shipment/]:[/fake shipment/,/bus ticket/];let b=null;for(const w of want){const x=A.btn(w);if(x&&!x.disabled){b=x;break;}}
    if(b){r='Benny: '+b.innerText.slice(0,30);const fi=/example/.test(b.innerText);b.click();if(fi)A.wantFight=true;else A.dialog();}}
  else if(st==='Members only'){
    if(drip()<10){for(const slot of ['top','pants','shoes','hat','acc']){if(drip()>=10)break;const cur=S.wear[slot]&&WEAR[S.wear[slot]]?WEAR[S.wear[slot]].style:0;
      const opt=Object.keys(WEAR).filter(k=>WEAR[k].slot===slot&&!WEAR[k].crate&&WEAR[k].style>cur&&WEAR[k].p>0&&WEAR[k].p<=wealth()-500).sort((a,b)=>WEAR[b].style-WEAR[a].style)[0];
      if(opt&&pay(WEAR[opt].p)){S.wear[slot]=opt;A.did.buy.push(WEAR[opt].name);r='bought '+WEAR[opt].name+', drip '+drip();}}}
    else if(S.unlock.bay){pay(15);yachtMenu();closeModal();r='seated: '+!!S.flags.yachtIn;}}
  else if(st==='Sunset'&&S.unlock.bay&&hr()>=17.1&&hr()<20.5&&S.clean>=615){S.clean-=15;yachtMenu();const b=A.btn(/Sunset cruise/);if(b&&!b.disabled){b.click();r='sunset cruise';}A.dialog();}
  else if(st==='The sit-down'&&S.unlock.bay&&(hr()>=20||hr()<1)){A.sitFrom=A.sitFrom||S.day;A.sitDays=S.day-A.sitFrom;if(vis())closeModal();resortMenu();A.adv(/Walk away|Take the crown|go legit/);
    const want=A.cfg.heatStop>=70?[/Take the crown/]:A.cfg.support<1?(S.clean>=250000||A.sitDays>150?[/go legit/,/Walk away with/,/Take the crown/]:[/go legit/]):[/Walk away with/,/go legit/,/Take the crown/];let b=null;for(const w of want){const x=A.btn(w);if(x&&!x.disabled){b=x;break;}}
    if(b){r='ending: '+b.innerText.slice(0,28);A.endPick=b.innerText;const fi=/crown/.test(b.innerText);b.click();if(fi)A.wantFight=true;}}
  else if((st==='Make time for home'||(st==='Be there'&&S.home.love<80))&&A.outDay!==S.day){r=A.outing();}
  if(!r){const stp=curStep();if(stp&&stp.talk&&!['The rat','Junior','The sit-down'].includes(stp.t)&&!(stp.talk==='teal'&&hr()<11)&&!(stp.when&&!stp.when())){if(npcs.some(n=>n.type==='contact'&&n.id===stp.talk))r=A.talk(stp.talk);else{if(vis())closeModal();storyTalk(stp.talk);let n=0;while(vis()&&!document.getElementById('hgz')&&n++<14){const b=A.btn(/Got it|Next|Continue|OK|Close|Leave|Done|Back/i)||[...document.querySelectorAll('#foot button')].find(b=>!b.disabled);if(!b)break;b.click();}r='story talk with '+stp.talk;}}}
  if(document.getElementById('hgz'))A.wantFight='hold';
  if(r)L('hook '+st+': '+r);
  return r;
};
// day(resume): playbot.py takes over for the real minigames (a fight, catch with Nathan, a fishing lesson) and
// then calls day(1) to carry on with the same day.
A.day=(resume)=>{
  const P=resume&&A.paused;A.paused=null;
  const d0=S.day;let steps=0,sold=P?P.sold:0,e0=0;
  const rec=P?P.rec:{d:d0,step0:A.step(),q0:stt('quests')};delete rec.pause;
  const goHome=P?P.goHome:Math.random()<A.cfg.dinner;
  const pause=(why)=>{rec.pause=why;A.paused={rec,sold,goHome};return rec;};
  const bed=()=>{const hs=homeScene();return INTERIORS[hs]&&INTERIORS[hs].bed&&!flAway()?hs:S.room?'motel':'shelter';};
  if(!P)A.morning();
  while(S.day===d0&&steps<2000){
    steps++;A.tick(1.4);
    if(typeof CS!=='undefined'&&CS){try{csEnd();}catch(e){}}
    A.court();
    const m=document.getElementById('modal');if(m&&getComputedStyle(m).display!=='none')A.dialog();
    const h=S.min/60;
    if(steps%4===0&&h>=7&&h<21){
      if(S.energy<35&&countItem('groceries')>0){S.hot=slot('groceries');eatHeld();}
      {const sp=A.spot();if(sp&&districtAt(S.px,S.py).id!==districtAt(sp[0],sp[1]).id)A.tp(sp[0],sp[1]);}
      sold+=A.sell(A.cfg.sellPass,A.spot()?'here':undefined);
      A.hooks();
      if(A.wantFight){const w=A.wantFight===true?'fight':A.wantFight;A.wantFight=false;return pause(w);}
      if(h>=8.3&&h<17&&A.outingKind())return pause(A.outingKind());
      if(A.runDay!==S.day&&S.flags.rookMet){A.runDay=S.day;if(A.wantRun())return pause('hold');}
    }
    if(steps%12===0)A.tend();
    try{storyCheck();}catch(e){}
    // dinner at home between 5 and 9 on the nights this persona goes
    if(goHome&&!A.dined&&h>=17.2&&h<20.5&&S.flags.metFamily!==false&&!flAway()){
      A.dined=true;const px=S.px,py=S.py;S.scene='home';try{familyMenu('jenn');const b=A.btn(/Family dinner/);if(b)b.click();}catch(e){}
      A.dialog();if(typeof CS!=='undefined'&&CS){try{csEnd();}catch(e){}}A.dialog();S.scene='town';S.px=px;S.py=py;
    }
    const late=(()=>{const stp=curStep();return stp&&stp.when&&!stp.when()&&h<23.5;})();
    if(steps%4===0&&h>=21){A.hooks();if(A.wantFight){const w=A.wantFight===true?'fight':A.wantFight;A.wantFight=false;return pause(w);}}
    // the Pit only opens at 9pm: stay up, hand over to playbot.py for the fights, and sleep afterwards
    if(['Make a name','Junior','Moose'].includes(A.step())&&h>=21.2&&h<23.8&&!A.pitDay){A.pitDay=S.day;return pause('pit');}
    if((h>=A.cfg.bed&&!late&&!(['Make a name','Junior','Moose'].includes(A.step())&&h<21.2))||h<4){
      // the day's ledger, less what last night's businesses and crew already put in it (counted on yesterday's row);
      // 'xfer' is money moved to savings or offshore, not spent
      const led=(S.dlog&&S.dlog.led)||{},ln=(A.nightLed&&S.dlog&&A.nightLed.day===S.dlog.day&&A.nightLed.led)||{},day={};for(const k in led)if(k!=='xfer')day[k]=(led[k]||0)-(ln[k]||0);
      rec.rev=0;rec.exp=0;for(const k in day){if(day[k]>0)rec.rev+=day[k];else rec.exp-=day[k];}
      rec.jobsOpen=S.board.length;
      endDay(bed());
      // bedtime starts the new day's ledger, so wages, court debt, rent and business pay charged overnight are in it
      const led1=(S.dlog&&S.dlog.led)||{};A.nightLed={day:S.dlog&&S.dlog.day,led:Object.assign({},led1)};rec.night=0;for(const k in led1)if(k!=='xfer'&&led1[k]<0)rec.night-=led1[k];rec.exp+=rec.night;
      // money in by ledger key (sales, jobs, fish, biz, crew...), the night's businesses and crew included
      rec.inc={};for(const k in day)if(day[k]>0)rec.inc[k]=day[k];for(const k in led1)if(k!=='xfer'&&led1[k]>0)rec.inc[k]=(rec.inc[k]||0)+led1[k];
      break;}
  }
  rec.step1=A.step();rec.dirty=Math.round(S.dirty);rec.clean=Math.round(S.clean);rec.sold=sold;rec.heat=Math.round(S.heat);rec.rep=S.rep;rec.e=Math.round(S.energy);
  rec.net=netWorth();rec.love=Math.round(S.home.love);rec.away=flAway();rec.ch=S.story.ch+1;rec.quests=stt('quests')-rec.q0;rec.harv=A.did.harvest;rec.buys=A.did.buy;rec.dined=A.dined;
  if(S.flags.ending)rec.ending=S.flags.ending;rec.labor=!!A.did.labor;if(A.did.court)rec.court=A.did.court;rec.idle=!sold&&!A.did.harvest&&!rec.quests&&!A.did.labor&&rec.step1===rec.step0;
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

(()=>{const A=window.__ap;
A.fightAgent=()=>new Promise((res)=>{let n=0,answered=-1;(function f(){
  if(typeof PO==='undefined'||!PO||n++>20000)return res(PO?'timeout':'done');
  const e=PO.e,p=PO.p;
  if(PO.res){if(PO.over>1.3){const r=PO.res;poEnd();return res(r);}return requestAnimationFrame(f);}
  if(!PO.res&&e&&p&&!p.act&&p.stun<=0){
    if(e.state==='tell'&&e.move){const cue=e.move.hits[e.hi][0],key=e.hi+':'+e.move.name;
      // start the slip or duck so its safe window covers the moment the punch lands
      if(e.t<=0.26&&answered!==key){const ok=PO_AVOID[cue]||{};poAct(ok.duck?'duck':ok.left?'left':'right');answered=key;}
    }else if(e.state==='open'||e.state==='taunt'){answered=-1;
      if(p.gas<=0){if(p.stars>0)poAct('star');else if(p.st>30)poAct('hook');else if(p.st>12)poAct('jab');}
    }else answered=-1;
  }
  requestAnimationFrame(f);})();});
})();

(()=>{const A=window.__ap;const vis=()=>{const m=document.getElementById('modal');return m&&getComputedStyle(m).display!=='none'};
// Family outings. The walk-somewhere and buy-something plans are done here; playing catch and the fishing
// lesson are real minigames, so playbot.py does those (outingKind tells it which).
// click through a conversation until a choice shows up, without closing the choice
A.adv=(re)=>{let n=0;while(vis()&&!A.btn(re)&&n++<20){const b=A.btn(/Got it|Next|Continue|OK/i);if(!b)break;b.click();}return !!A.btn(re);};
// A court date: go (the summons' own "Head to court now"), hear the judge and plead. Skipping it means a
// bench warrant and a week of heat that cannot drop, so every persona turns up.
A.court=()=>{const C=S.case;if(!C||C.heard||S.day<C.day||A.courtDay===S.day||hr()>=15.5)return;A.courtDay=S.day;
  lockModal=false;if(vis())closeModal();if(hr()<9)S.min=Math.floor(S.min/1440)*1440+9*60;goInside('court');courtHearing();A.adv(/Plead guilty|Go to trial/);
  const b=(A.cfg.heatStop>=70&&A.btn(/Go to trial/))||A.btn(/^\s*\d*\.?\s*Plead guilty/)||A.btn(/Plead guilty/);const pick=b?b.innerText.replace(/^\s*\d+\s*/,'').split('\n')[0].slice(0,24):'none';if(b)b.click();A.dialog();A.dialog();
  if(S.scene!=='town'){try{leaveInside();}catch(e){S.scene='town';}}A.log.push('d'+S.day+' court: '+pick+', record '+(S.record||0));A.did.court=pick;};
A.juniorPick=()=>{const b=A.cfg.heatStop>=70?A.btn(/never comes back/):A.btn(/Send him home/);if(!b)return 'lost to Junior';const t=b.innerText.replace(/^\s*\d+\s*/,'').slice(0,30);b.click();A.dialog();return t;};
A.outingKind=()=>{const st=A.step();if(!(st==='Make time for home'||(st==='Be there'&&S.home.love<80))||A.outDay===S.day||flAway()||!S.flags.metFamily)return null;
  const t=famToday();return t.game==='catch'?'catch':t.fish?'lesson':null;};
A.outingStart=()=>{if(vis())closeModal();const px=S.px,py=S.py;S.scene=homeScene();familyMenu('jenn');let b=A.btn(/Today's plan/);if(!b){closeModal();S.scene='town';return false;}b.click();b=A.btn(/Let's go/);if(!b){closeModal();S.scene='town';return false;}b.click();if(vis())closeModal();S.scene='town';return !!famMissionCur();};
A.outingEnd=()=>{A.dialog();if(famOut()){S.scene=homeScene();familyMenu('jenn');const b=A.btn(/Head back inside/);if(b)b.click();closeModal();S.scene='town';}A.outDay=S.day;return stt('famOutings');};
A.outing=()=>{if(flAway()||!S.flags.metFamily||hr()<8.2||hr()>=19.5)return null;const t=famToday();if(t.game==='catch'||t.fish)return null;
  if(t.ok&&!t.ok())return null;const n0=stt('famOutings');if(!A.outingStart()){A.outDay=S.day;return 'no family plan today';}
  if(t.at){A.tp(t.at[0]*T+8,t.at[1]*T+8);A.tick(3);}else if(t.kind){famEnterHook(t.kind);}
  A.dialog();A.tick(1);A.dialog();A.outingEnd();return 'outing '+t.t+': '+(stt('famOutings')>n0);};
A.catchSpot=()=>{const c=famMissionCur();if(!c||!c.def.at)return false;A.tp(c.def.at[0]*T+8,c.def.at[1]*T+8);A.tick(2);return !!document.getElementById('lk');};
// real fights, not the quick roll the game uses for automated browsers
try{AU.set.quickFight=false;}catch(e){}
})();

(()=>{const A=window.__ap;const vis=()=>{const m=document.getElementById('modal');return m&&getComputedStyle(m).display!=='none'};
// Growing the operation the way a player does: buy grow rooms with clean money, hire a lookout and runners,
// keep the runners' chest stocked, and fly Rook's run once it is on offer.
A.expand=()=>{
  const st=A.step(),L=A.L;
  const target={'Clean books':5000,'Balance the books':25000,'Kingpin':90000,'Paper trail':100000}[st]||0;
  const open={apt:true,trap:!!S.visited.flats,wh:!!S.visited.harbor};
  for(const id of ['apt','trap','wh']){ if(S.props[id]||!open[id])continue; const c=PROPS[id].cost;
    // do not spend the money a story step is waiting on once it is in reach
    if(target&&S.clean>=target*0.55)break;
    if(S.clean>=c+1200){const px=S.px,py=S.py;if(vis())closeModal();propMenu(id);const b=A.btn(/Buy it/);if(b){b.click();try{if(typeof CS!=='undefined'&&CS)csEnd();}catch(e){}A.did.buy.push(PROPS[id].name);L('bought '+PROPS[id].name);}
      if(vis())closeModal();S.scene='town';S.px=px;S.py=py;}
    break;}
  // crew: a lookout first, then runners, while a week of wages is covered
  S.crew=S.crew||[];
  const hire=(role)=>{if(S.crew.length>=crewMax()||!crossOK(CREW_ROLES[role].req))return false;if(S.dirty+S.clean<crewWage(CREW_ROLES[role])*7+600)return false;
    if(vis())closeModal();crewMenu();const it=[...document.querySelectorAll('#body .item')].find(e=>e.innerText.trim().startsWith(CREW_ROLES[role].name)&&e.querySelector('button'));const b=it&&[...it.querySelectorAll('button')].find(x=>/Hire/.test(x.innerText)&&!x.disabled);
    if(b){b.click();A.did.buy.push('hired '+role);L('hired a '+role);}closeModal();return !!b;};
  if(!S.crew.some(c=>c.role==='lookout'))hire('lookout');
  else if(S.crew.filter(c=>c.role==='runner').length<2&&A.stock()>=12&&!(A.firedDay&&S.day-A.firedDay<10))hire('runner');
  // stock the runners' chest with what the story does not need today (they sell bags, six each a day)
  for(const c of S.crew.filter(c=>c.role==='runner')){c._idle=c.last==='nothing to sell'?(c._idle||0)+(c._seen===S.day?0:1):0;c._seen=S.day;
    if(c._idle>=2){if(vis())closeModal();crewMenu();const it=[...document.querySelectorAll('#body .item')].find(e=>e.innerText.trim().startsWith(c.name+' · '+CREW_ROLES.runner.name));const b=it&&[...it.querySelectorAll('button')].find(x=>/Fire/.test(x.innerText));if(b){b.click();A.dialog&&A.dialog();A.firedDay=S.day;A.did.buy.push('fired '+c.name);L('fired idle runner '+c.name);}if(vis())closeModal();}}
  const runners=S.crew.filter(c=>c.role==='runner');
  if(runners.length){const ch=S.chests[runners[0].where]||S.chests.alley;let have=ch.reduce((a,q)=>a+(q&&q.id.startsWith('bag_')?q.n:0),0);const want=runners.length*8;
    for(const q of S.inv.slice(0,invSize())){if(have>=want)break;if(!q||!q.id.startsWith('bag_'))continue;const keep=A.keep?A.keep(q.id):3;const n=Math.min(q.n-keep,want-have);if(n<=0)continue;
      const left=addItem(q.id,n,ch,36);const moved=n-left;if(moved>0){removeItem(q.id,moved);have+=moved;}}}
};
A.stock=()=>S.inv.slice(0,invSize()).reduce((a,q)=>a+(q&&q.id.startsWith('bag_')?q.n:0),0);
// Rook's daily run, once she is flying for you (playbot.py plays the hold game)
A.wantRun=()=>{if(!S.flags.rookMet||S.flags.rookDay===S.day||hr()<9||hr()>=18||S.heat>60)return false;if(vis())closeModal();rookMenu();const heavy=A.cfg.heatStop>=70&&A.btn(/Heavy run \(pays/);const b=heavy||A.btn(/Small run/);if(!b){closeModal();return false;}b.click();return !!document.getElementById('hgz');};
})();
