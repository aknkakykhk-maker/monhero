const P=require('./pv1.js');const {match,build,avg,reseed}=P;const o={PV:1.6,RMAX:8,order:'sim',CAPH:.5,FXV:.5,only:['defUp','atkDown']};const part=Number(process.argv[2]),N=Number(process.argv[3]||44);
const L=JSON.parse(process.argv[4]);const S=Object.entries(L).filter((_,i)=>i%4===part);
const plain=(plv=60)=>build({n:60,lv:60,perks:true,plv});
for(const [k,v] of S){const out=[];for(const q of [.6,.8,.95]){reseed(31);const l=[];for(let i=0;i<N;i++)l.push(match(build({n:60,lv:60,perks:true,legend:v.leg||[],plv:v.plv||60}),plain(v.plv2||60),q,q,o));out.push(Math.round(avg(l,x=>x.w===0?1:x.w<0?.5:0)*100)+'%');}console.log(k.padEnd(10),out.join(' / '));}
