// 装備こみの本番計算。node full.js 表 修行 人数 [成績] [周回]
const S=require('./std.js');const {life,base,need2,need,at,RAR}=S;const fs=require('fs');
const [,,tab,per,N,rate='.8',lap='0']=process.argv;
const lvOf=nd=>{const c=[0,0];return e=>{let l=1;for(;;){if(c[l+1]===undefined)c[l+1]=(c[l]||0)+nd(l);if(e<c[l+1]||l>400)return l;l++;}};};
const c1=L=>Math.round(base(L)*(L<=10?1:1+1.5*Math.sqrt((L-10)/10)));
const K=[1,2,3,3.5,4,4.5,5,6,7,8,9.5,11],g=n=>K[Math.min(11,Math.ceil(n/10)-1)];
const O={now:{},nowold:{},a:{expNeed:lvOf(c1)},b:{gain:g,trainGain:(t)=>Math.max(1,g(t)/2)},d:{expNeed:lvOf(c1),trainGain:(t)=>t<=10?1:t>=20?.5:1-.05*(t-10)},c:{gap:(l,n)=>Math.max(1,1+.15*(n-l))}}[tab.replace('S','')];if(tab.includes('S')){const o=O.trainGain||((t,n)=>O.gain?O.gain(n):1);O.trainGain=(t,n)=>o(t,n)*4/3;}
const A=[];for(let n=5;n<=120;n+=5)A.push(n);const res=[];
for(let k=0;k<Number(N);k++)res.push(life({per:Number(per),rate:Number(rate),lap:Number(lap),sd:k+1,at:A,recNeed:tab==='nowold'?need:need2,...O}));
const avg=f=>res.reduce((a,r)=>a+f(r),0)/res.length;const T={};
for(const n of A){const w=(r,f)=>{const l=Object.values(r[n].arms);return l.reduce((a,x)=>a+f(x),0)/l.length;},G=r=>r[n].wear.flatMap(y=>[y.armor,...y.acc]).filter(Boolean),gv=(r,f)=>{const l=G(r);return l.length?l.reduce((a,x)=>a+f(x),0)/l.length:0;};
 T[n]={lv:avg(r=>r[n].lv),f:avg(r=>r[n].f),f0:avg(r=>r[n].f0),lo:Math.min(...res.map(r=>r[n].f)),hi:Math.max(...res.map(r=>r[n].f)),tier:avg(r=>w(r,x=>x.tier)),plus:avg(r=>w(r,x=>x.plus)),dup:avg(r=>w(r,x=>x.dup)),R:avg(r=>w(r,x=>'RL'.includes(x.rarity)?1:0)),gN:avg(r=>G(r).length),gT:avg(r=>gv(r,x=>x.armorTier)),gP:avg(r=>gv(r,x=>x.plus||0)),old:need(n,3),nw:need2(n)};}
fs.writeFileSync(`F_${tab}_${per}_${rate}_${lap}.json`,JSON.stringify(T));
console.log(`${tab} 修行${per} 成績${rate} 周回${lap}`,[10,20,30,40,50,60,70,80,90,100,110,120].map(n=>`${n}:${T[n].lv.toFixed(0)}(${(T[n].f/T[n].nw).toFixed(2)})`).join(' '));
