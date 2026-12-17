const W={blank:28,cherry:4,b1:11,b2:9,b3:6,seven:4,dia:2};const tot=64;
const syms=Object.keys(W);
function pay(a,b,c){const s=[a,b,c];
 if(s.every(x=>x==='dia'))return 500;
 if(s.every(x=>x==='seven'))return 150;
 if(s.every(x=>x==='b3'))return 40;
 if(s.every(x=>x==='b2'))return 25;
 if(s.every(x=>x==='b1'))return 10;
 if(s.every(x=>x==='cherry'))return 30;
 if(s.every(x=>['b1','b2','b3'].includes(x)))return 5;
 const ch=s.filter(x=>x==='cherry').length;if(ch===2)return 5;if(ch===1)return 2;return 0;}
let r=0,hit=0;for(const a of syms)for(const b of syms)for(const c of syms){const p=W[a]*W[b]*W[c]/tot**3;const v=pay(a,b,c);r+=p*v;if(v)hit+=p;}
console.log('RTP',r.toFixed(4),'hit',hit.toFixed(3));
