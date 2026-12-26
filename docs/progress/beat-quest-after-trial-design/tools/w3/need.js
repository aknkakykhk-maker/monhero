// 9割勝つのに要る比(総合力÷推奨)。章の終わりの話で
const W=require('./world.js');const {build,run,sc,lvFor,reseed}=W;const [,,n0,k0,p0]=process.argv;const n=Number(n0),K=Number(k0),P=Number(p0),b=sc(n),plv=Math.round(n*.62+3);const out=[];
for(const r of [.6,.8,.95]){const f=ra=>{const x=K/Math.min(1,ra/.85)**P;const set=build({n,lv:lvFor(n,ra),plv,perks:true});reseed(Math.round(ra*1000));return run(set,{hp:b.hp*x,atk:b.atk*x},r,14,12,[0,1,2]).win;};let lo=.25,hi=1.5;for(let i=0;i<6;i++){const m=(lo+hi)/2;if(f(m)>=.9)hi=m;else lo=m;}out.push(`${r*100}%:${((lo+hi)/2).toFixed(2)}`);}
console.log(n,`K${K} P${P}`,out.join(' '));
