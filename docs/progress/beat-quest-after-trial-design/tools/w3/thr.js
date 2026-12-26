// 敵を何倍まで強くしても勝てるか(勝率50%と90%の所)。敵の倍率は、ライフと攻撃の両方に掛ける
const W=require('./world.js');const {build,run,sc,lvFor,reseed}=W;const [,,n0,ratio,plv,part]=process.argv;const n=Number(n0);
const KIT={'素':{},'EX':{ex:[0,1,2]},'EX+アビリティ':{ex:[0,1,2],perks:true},'EX+アビリティ+伝説3':{ex:[0,1,2],perks:true,legend:[[0,3,'wave7'],[1,3,'bolt7'],[2,3,'bareS7']]}};
const L=lvFor(n,Number(ratio)),b=sc(n);
for(const [nm,k] of Object.entries(KIT).filter((_,i)=>i%2===Number(part))){const set=build({n,lv:L,plv:Number(plv),perks:k.perks,legend:k.legend||[]});const o=[];for(const r of [.6,.8,.95]){const f=x=>{reseed(Math.round(x*100)+7);return run(set,{hp:b.hp*x,atk:b.atk*x},r,12,12,k.ex||null).win;};const find=g=>{let lo=.3,hi=5;for(let i=0;i<6;i++){const m=Math.sqrt(lo*hi);if(f(m)>=g)lo=m;else hi=m;}return Math.sqrt(lo*hi);};o.push(`${r*100}%: 半分${find(.5).toFixed(2)} 9割${find(.9).toFixed(2)}`);}console.log(`第${n}話 比${ratio} Lv${L} ${nm.padEnd(12)}`,o.join(' | '));}
