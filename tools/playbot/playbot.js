'use strict';
// Dirtdogs playtest bot (browser side). tools/playbot/playbot.py injects this into a game opened
// with ?dev=1 through window.__devBridge, so it runs in the game's own global scope and uses the
// game's own code (interact(), buyerMenu(), storyCheck(), endDay() ...). It is never shipped.
// Everything is on window.__ap. See tools/playbot/README.md.
(()=>{
const A=window.__ap={log:[],stuck:[]};
const L=m=>A.log.push('d'+S.day+' '+Math.floor(S.min/60)+':'+String(Math.floor(S.min%60)).padStart(2,'0')+' '+m);
const vis=()=>{const m=document.getElementById('modal');return m&&getComputedStyle(m).display!=='none'};
const btn=(re)=>[...document.querySelectorAll('#foot button, #modal button')].find(b=>re.test(b.innerText)&&!b.disabled);
const slot=id=>S.inv.findIndex(s=>s&&s.id===id);
const tick=(sec)=>{for(let i=0;i<sec/0.5;i++)update(0.5);};
A.tick=tick;
A.step=()=>{ const s=curStep(); return s?s.t:null; };
A.dialog=()=>{let n=0;while(vis()&&n++<12){const b=btn(/Got it|Next|Continue|OK|Close|Leave|Done|Back/i);if(!b){break;}b.click();}if(vis())closeModal();};
A.tp=(x,y)=>{S.scene='town';S.px=x;S.py=y;};
A.talk=(id)=>{const n=npcs.find(n=>n.type==='contact'&&n.id===id);if(!n)return 'no npc';A.tp(n.x-8,n.y+4);if(vis())closeModal();interact();const t=document.getElementById('modal').innerText.slice(0,60);A.dialog();return t;};
A.tend=()=>{
  HOME.pots.forEach(([tx,ty],k)=>{ if(k>=S.potsOwned)return; const p=S.plants.alley[k]; A.tp(tx*T+8,ty*T+20);
    const hold=id=>{const i=slot(id);if(i>=0)S.hot=i;return i>=0};
    if(!p){const sd=['seed_violet','seed_glue','seed_kush'].find(s=>slot(s)>=0&&strainOK(s.slice(5)));if(sd){hold(sd);interact();}}
    else if(p.pest){hold('spray');interact();}
    else if(p.days>=growDays(p.strain)){interact();}
    else if(!p.w){if(hold('can'))interact();}
  });
};
A.sell=(max=6,want)=>{let n=0;for(const b of npcs.filter(x=>x.type==='buyer')){
  const w=b.want==='any'?null:b.want; if(w&&countItem(itemOf(w))<1)continue; if(want&&w!==want&&b.want!=='any')continue;
  if(npcs.some(c=>c.type==='cop'&&Math.hypot(c.x-b.x,c.y-b.y)<T*7))continue;
  A.tp(b.x-8,b.y+2);buyerMenu(b);const s=btn(/Sell 3/)||btn(/Sell 1/);if(s){s.click();n++;}else closeModal();if(n>=max)break;}return n;};
A.board=(type)=>{A.tp(BOARD.x*T+8,(BOARD.y+1)*T+4);interact();const idx=S.board.findIndex(q=>!type||q.type===type);const el=document.querySelectorAll('.qnote')[idx];if(el&&!el.disabled){el.click();return S.board[idx]?S.board[idx].title:'?';}closeModal();return 'none';};
A.buy=(id,c)=>{ if(!pay(c))return false; addItem(id,1); return true;};
})();
(()=>{
const A=window.__ap;
const L=A.L=(m)=>A.log.push('d'+S.day+' '+Math.floor(S.min/60)+':'+String(Math.floor(S.min%60)).padStart(2,'0')+' '+m);
const wealth=()=>S.dirty+S.clean;
const slot=id=>S.inv.findIndex(s=>s&&s.id===id);
A.morning=()=>{
  const st=A.step();
  // keep seeds stocked for all pots; pick best unlocked strain affordable
  const empty=S.plants.alley.slice(0,S.potsOwned).filter(p=>!p).length;
  const ks=SKEYS.filter(k=>strainOK(k)&&!STRAINS[k].hard);
  let best=ks.includes('glue')&&(st==='Sticky fingers'||S.stats.soldBy&&0||true)?'glue':'kush';
  if(!ks.includes('glue'))best='kush';
  let have=SKEYS.reduce((a,k)=>a+countItem('seed_'+k),0), need=empty-have;
  const c=Math.round(STRAINS[best].seed*seedMult());
  while(need>0&&wealth()>=c+30){pay(c);addItem('seed_'+best,1);need--;L('seed '+best+' $'+c);}
  if(S.potsOwned<S.potsMax&&wealth()>=250&&st!=='Tools of the trade'){pay(50);S.potsOwned++;L('pot');}
  if(countItem('groceries')<2&&wealth()>=60){pay(8);addItem('groceries',2);}
  A.tend();
  // board
  if(S.active.length<2&&S.board.length){const r=A.board(S.active.some(q=>q.type==='water')?'lowheat':undefined);L('board '+r);}
};
A.hooks=()=>{
  const st=A.step(); let r;
  if(st==='Big Mo')r=A.talk('mo');
  else if(st==="Mo's connect")r=A.talk('mo');
  else if(st==="Rosa's lesson")r=A.talk('rosa');
  else if(st==='Meet Dre'||st==='Dock pass')r=A.talk('dre');
  else if(st==='Meet the Fence')r=A.talk('sly');
  else if(st==='Tools of the trade'&&wealth()>=180){pay(180);S.gear.shoes=1;r='bought shoes';}
  else if(st==='Off the street'&&S.clean>=400&&!S.room){S.clean-=400;S.room=true;r='motel';}
  else if(st==='Wash it'&&S.dirty>=300){const d0=S.dirty;buyChips(300);wager(100);S.chips+=0;cashOut();closeModal();r='laundered 300 (shortcut), clean now '+S.clean;}
  if(r)L('hook '+st+': '+r);
  return r;
};
A.day=()=>{
  const d0=S.day;let steps=0,sold=0,e0=0;
  const rec={d:d0,step0:A.step()};
  A.morning();
  while(S.day===d0&&steps<2000){
    steps++;A.tick(1.4);
    if(typeof CS!=='undefined'&&CS){try{csEnd();}catch(e){}}
    const m=document.getElementById('modal');if(m&&getComputedStyle(m).display!=='none')A.dialog();
    const h=S.min/60;
    if(steps%4===0&&h>=7&&h<21){
      if(S.energy<35&&countItem('groceries')>0){S.hot=slot('groceries');eatHeld();}
      sold+=A.sell(3);
      A.hooks();
    }
    if(steps%12===0)A.tend();
    try{storyCheck();}catch(e){}
    if(h>=21||h<4){endDay('shelter');break;}
  }
  rec.step1=A.step();rec.dirty=Math.round(S.dirty);rec.clean=Math.round(S.clean);rec.sold=sold;rec.heat=Math.round(S.heat);rec.rep=S.rep;rec.e=Math.round(S.energy);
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
