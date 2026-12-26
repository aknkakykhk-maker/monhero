// くじで組んだ隊の総当たり(一部)。支える武器の本数と勝率・いちばん強い隊の勝率
const P=require('./pvp.js');const {match,build,Q,reseed,avg}=P;const o=JSON.parse(process.argv[2]),q=Number(process.argv[3]||.8),part=Number(process.argv[4]||0);
const C=Q.BEAT_QUEST_ARM_CAN,SP=Object.keys(C),SUP=['bell','flute','baton','fan','tome','whip','stick','gauntlet'];const NT=Number(process.env.NT||28);let z=Number(process.env.SD||77);const r=()=>{z=(z*1664525+1013904223)>>>0;return z/4294967296;};
const L=[];for(let k=0;k<NT;k++){const sps=[];while(sps.length<3){const s=SP[Math.floor(r()*SP.length)];if(!sps.includes(s))sps.push(s);}const forms=sps.map(s=>{const l=C[s].filter(f=>f!=='chakram').slice(),x=[];while(x.length<4)x.push(l.splice(Math.floor(r()*l.length),1)[0]);return x;});L.push({sps,forms,s:forms.flat().filter(f=>SUP.includes(f)).length,w:0,n:0,rd:[]});}
reseed(5+part);const set=t=>build({n:60,lv:60,perks:true,sps:t.sps,forms:t.forms});
for(let a=0;a<NT;a++)for(let b=a+1;b<NT;b++){if((a*NT+b)%4!==part)continue;for(let k=0;k<1;k++){const m=match(set(L[a]),set(L[b]),q,q,o);L[a].n++;L[b].n++;L[a].w+=m.w===0?1:m.w<0?.5:0;L[b].w+=m.w===1?1:m.w<0?.5:0;L[a].rd.push(m.r);}}
require('fs').writeFileSync(process.argv[5]+part,JSON.stringify(L));
