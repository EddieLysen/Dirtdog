const rnd=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function bot(h,react,bp,barH,bv){const seen=h[Math.max(0,h.length-1-Math.round(react*60))];return seen>bp+barH/2+(bv>0?6:-6);}
const P={hx:.3,sp:.1,fi:.13,kk:2,vv:12,b0:24,bl:1.6,bd:2,g:.32,gd:.06,l0:.13,l1:.04,tr:.3,td:.55,...JSON.parse(process.argv[2]||'{}')};
function sim(d,barH,react,line,smart){const H=100,dt=1/60,dm=d<=5?d:5+(d-5)*P.hx;let bp=0,bv=0,fy=H*.3,fv=0,ft=H*.5,fn=.8,prog=d>=5?.25:.3,t=0,h=[],ten=0;
 for(let i=0;i<60*45;i++){t+=dt;h.push(fy);let hold=bot(h,react,bp,barH,bv);if(smart&&ten>0.7)hold=false;
  bv+=(hold?420:-360)*dt;bv-=bv*1.2*dt;bv=clamp(bv,-160,160);bp+=bv*dt;if(bp<0){bp=0;bv=bv<-40?-bv*.25:0;}if(bp>H-barH){bp=H-barH;bv=Math.min(0,bv);}
  fn-=dt;if(fn<=0){const span=H*(0.3+dm*P.sp);ft=clamp(fy+(rnd()-.5)*2*span,4,H-4);fn=(1.3-dm*P.fi)*(.6+rnd()*.8)*(rnd()<.4?.65:1);}
  const k=6+dm*P.kk;fv+=(ft-fy)*k*dt-fv*3*dt;const vm=40+dm*P.vv;fv=clamp(fv,-vm,vm);fy=clamp(fy+fv*dt,0,H);
  const ins=fy>=bp-2&&fy<=bp+barH+2;
  if(d>=4){if(hold&&fv<-30)ten+=(d-3)*P.tr/line*dt;else ten-=P.td*dt;ten=clamp(ten,0,1);if(ten>=1)return[0,1];}
  prog+=(ins?P.g*(1-(d-1)*P.gd):-(P.l0+d*P.l1))*dt;if(prog>=1)return[1,0];if(prog<=0)return[0,0];}return[0,0];}
const N=500;
const ST=[['start Lv1 bamboo',1,0,1.0],['Lv3 fiberglass',3,1,1.15],['Lv5 carbon',5,2,1.3],['Lv8 kingfisher',8,3,1.45],['Lv10 tournament',10,4,1.6]];
for(const react of [.25,.35]){console.log('react',react);for(const [lab,lv,rb,line] of ST){const out=[];let barS='';for(let d=1;d<=7;d++){const bar=Math.max(14,P.b0+lv*P.bl+rb-(d-1)*P.bd);if(d===1)barS=bar.toFixed(0);let w=0,sn=0;for(let k=0;k<N;k++){const r=sim(d,bar,react,line,true);w+=r[0];sn+=r[1];}out.push(`${(w/N*100).toFixed(0)}${sn?'('+(sn/N*100).toFixed(0)+')':''}`);}console.log(lab.padEnd(18),'bar',barS.padEnd(3),out.join('  '));}}
