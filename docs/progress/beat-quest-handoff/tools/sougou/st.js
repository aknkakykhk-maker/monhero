const T='/tmp/claude-0/s/522633182774/scratchpad/ch2x/tools/mode/';const A=require(T+'beat-quest-port-new-arms');const {journey}=require(T+'beat-quest-port-journey');const {fight}=require(T+'beat-quest-port-run');
const o={};for(const p of['Mocchi','Tiger','Suezo'])journey(p,{...A.planFor('direct'),measureFrom:1,measure:(s,q,st)=>fight(s,{...q,observe:b=>{const f=b.foe;if(f.kind==='boss'){const r=o[q.no]=o[q.no]||{n:0,name:f.name,hp:0,atk:0,def:0,spd:0};if(!r['d'+p]){r['d'+p]=1;r.n++;r.hp+=f.hpMax;r.atk+=Math.max(f.pow,f.wise);r.def+=f.tough;r.spd+=f.speed}}}},st)},0);
for(const k in o){const r=o[k];for(const x of['hp','atk','def','spd'])r[x]/=r.n}
// 攻撃の段は、開戦の時の数字(港のボスは技ごとの補正の前)
console.log(JSON.stringify(o));
