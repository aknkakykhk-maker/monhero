const B=require('./grow.js');const fs=require('fs');const load=nm=>[0,6,8,12,16,18,24].flatMap(s=>{try{return JSON.parse(fs.readFileSync(`/tmp/w4/P_${nm}_${s}.json`));}catch(_){return [];}});
const ns=[10,11,15,20,30,31,40,41,50,60,70,80,81,90,100,110,120];const S=load('s60');const rec=n=>B.med(S.map(p=>p.snap[n].f));
console.log('推奨',ns.map(n=>n+':'+rec(n)).join(' '));
for(const nm of process.argv.slice(2)){const P=load(nm);if(!P.length)continue;console.log(nm.padEnd(5),P.length+'人',ns.map(n=>`${n}:${(B.avg(P.map(p=>p.snap[n].f))/rec(n)).toFixed(2)}(${Math.round(B.avg(P.map(p=>p.snap[n].lv)))})`).join(' '));}
for(const n of [20,30,60,80,100,120]){const g=k=>B.avg(S.map(p=>p.snap[n][k])).toFixed(1);console.log(n,'Lv',g('lv'),'武器ランク',g('tier'),'+',g('plus'),'重',g('dup'),'エピック以上',g('hi'),'伝説',g('L'),'防具ランク',g('gT'),'+',g('gP'),'重',g('gD'),'品',g('gN'));}
