// 敵の倍率 x を動かして、勝つ割合が5割・9割になる所を探す
const B=require('./bat.js');const {load,eq,story,reseed,avg}=B;const SC=require('./scale2.js');const [,,n0,r0,nm]=process.argv;const n=Number(n0),r=Number(r0),rec=SC.rec(n),b=SC.sc(n);const l=load(nm).map(p=>p.snap[n]).sort((a,c)=>a.f-c.f);
const w=(x,R=12)=>{reseed(n*31+Math.round(x*100));let c=0;for(let i=0;i<R;i++)c+=story(eq(l[Math.floor((i+.5)*l.length/R)]),{hp:b.hp*x,atk:b.atk*x},r,10).win?1:0;return c/R;};
const find=t=>{let lo=.7,hi=5;for(let i=0;i<5;i++){const m=Math.sqrt(lo*hi);if(w(m)>=t)lo=m;else hi=m;}return Math.sqrt(lo*hi);};
const ra=avg(l,z=>z.f)/rec,x9=find(.9),x5=find(.5);console.log(`${n} ${nm} 比${ra.toFixed(2)} 9割:${x9.toFixed(2)} 5割:${x5.toFixed(2)}  線.85でPに要る数 ${ra<.85?(Math.log(x5)/Math.log(.85/ra)).toFixed(1):'-'}  線.9 ${ra<.9?(Math.log(x5)/Math.log(.9/ra)).toFixed(1):'-'} 線.95 ${ra<.95?(Math.log(x5)/Math.log(.95/ra)).toFixed(1):'-'}`);
