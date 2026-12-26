// 1マス: 話・成績・条件 → 比と、物語の1話を通して勝つ割合・番
const B=require('./bat.js');const {load,eq,story,reseed,avg}=B;const R=require('./rule.js');const [,,n0,r0,nm,reps='20',low='',side='both']=process.argv;const n=Number(n0),r=Number(r0),b=R.sc(n),k=R.K(n);
let l=load(nm).map(p=>p.snap[n]).filter(Boolean).sort((a,c)=>a.f-c.f);if(low)l=l.slice(0,Math.max(2,Math.round(l.length*Number(low))));reseed(n*37+Math.round(r*100)+nm.length);const o=[];
for(let i=0;i<Number(reps);i++){const sn=l[Math.floor((i+.5)*l.length/Number(reps))%l.length],x=k/R.g(sn.f/R.rec(n));o.push(story(eq(sn),{hp:b.hp*(side==='take'?k:x),atk:b.atk*(side==='deal'?k:x)},r,10));}
const w=o.filter(z=>z.win);console.log(JSON.stringify({n,r,nm,low,side,ra:+(avg(l,z=>z.f)/R.rec(n)).toFixed(3),win:w.length/o.length,boss:+avg(w,z=>z.out[2].n).toFixed(1),all:+avg(w,z=>z.n).toFixed(1),left:+avg(w,z=>z.left).toFixed(2)}));
