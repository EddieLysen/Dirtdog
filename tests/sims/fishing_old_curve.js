const rnd=Math.random,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function bot(h,react,bp,barH,bv){const seen=h[Math.max(0,h.length-1-Math.round(react*60))];return seen>bp+barH/2+(bv>0?6:-6);}
function sim(d,barH,react){const H=100,dt=1/60;let bp=0,bv=0,fy=H*.3,fv=0,ft=H*.5,fn=.8,prog=.3,t=0,h=[];
 for(let i=0;i<60*40;i++){t+=dt;h.push(fy);const hold=bot(h,react,bp,barH,bv);
  bv+=(hold?420:-360)*dt;bv-=bv*1.2*dt;bv=clamp(bv,-160,160);bp+=bv*dt;if(bp<0){bp=0;bv=bv<-40?-bv*.25:0;}if(bp>H-barH){bp=H-barH;bv=Math.min(0,bv);}
  fn-=dt;if(fn<=0){const span=H*(0.3+d*0.13);ft=clamp(fy+(rnd()-.5)*2*span,4,H-4);fn=(1.3-d*0.17)*(.6+rnd()*.8)*(rnd()<.4?.65:1);}
  const k=6+d*2.4;fv+=(ft-fy)*k*dt-fv*3*dt;const vm=40+d*17;fv=clamp(fv,-vm,vm);fy=clamp(fy+fv*dt,0,H);
  const ins=fy>=bp-2&&fy<=bp+barH+2;prog+=(ins?.33:-(.16+d*.03))*dt;if(prog>=1)return 1;if(prog<=0)return 0;}return 0;}
const ST=[['start',1,0],['Lv3 fiber',3,7],['Lv5 carbon',5,13],['Lv8 king',8,20],['Lv10 tourn',10,22]];
for(const react of [.25,.35]){console.log('react',react);for(const [lab,lv,rb] of ST){const o=[];for(let d=1;d<=5;d++){const bar=26+lv*3+rb;let w=0;for(let k=0;k<400;k++)w+=sim(d,bar,react);o.push((w/4).toFixed(0));}console.log(lab.padEnd(12),'bar',26+lv*3+rb,o.join(' '));}}
