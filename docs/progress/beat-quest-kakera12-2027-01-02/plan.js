'use strict';
const B=require('./base.json'), V={N:1,U:3,R:8,L:20}, KN={arm:'武器',armor:'防具',acc:'アクセ'}, KS=Object.keys(KN), RS=['N','U','R','L'];
// 1戦でもらえる数(1種類ごと。3種類とも同じ数・その場所の多い種類だけ2倍)
const PLACE=[
 ['第1〜3話・はじまりの門',{minion:{N:2},boss:{N:5,U:1},train:{N:19,U:2}}],
 ['第4〜6話・風車/麦畑',{minion:{N:2,U:.1},boss:{N:3,U:2},train:{N:16,U:4}}],
 ['第7〜9話・洞窟',{minion:{N:2,U:.2},boss:{N:2,U:2,R:.3},train:{N:14,U:5,R:.5}}],
 ['第10話',{minion:{N:2,U:.2},boss:{N:2,U:2,R:.5,L:.03}}],
 ['第2章(港)',{minion:{N:1,U:1,R:.05},boss:{N:1,U:3,R:1,L:.05},train:{N:10,U:8,R:2,L:.2}}],
 ['第3章(島)',{minion:{N:1,U:1.5,R:.1},boss:{N:1,U:3,R:2,L:.15},train:{N:6,U:9,R:4,L:.5}}]];
const MELT={arm:{N:4,U:3,R:2,L:2},armor:{N:2,U:2,R:1,L:1},acc:{N:2,U:2,R:1,L:1}}, OLD={arm:{N:4,U:8,R:16,L:30},armor:{N:2,U:4,R:8,L:15}}; OLD.acc=OLD.armor;
const val=(o)=>Object.entries(o).reduce((s,[k,v])=>s+V[k]*v,0), say=(x)=>x>=10?String(Math.round(x)):x.toFixed(1);
console.log('場所 | 手下 | ボス | 修行 (価値。今は 2・8・25)'); for(const [n,p] of PLACE) console.log(n,'|',['minion','boss','train'].map(k=>p[k]?val(p[k]).toFixed(1):'—').join(' | '));
const D=PLACE[2][1], out={};
for(const [play,b] of Object.entries(B)){
  const old=b.pickTrain+b.minion+b.boss+KS.reduce((s,k)=>s+RS.reduce((q,r)=>q+b[k][r]*OLD[k][r],0),0);
  const cnt={N:0,U:0,R:0,L:0}; for(const [k,n] of [['minion',b.minionN],['boss',b.bossN],['train',b.trainN]]) for(const r of RS) cnt[r]+=(D[k][r]||0)*n;
  const base=val(cnt), melt=Object.fromEntries(KS.map(k=>[k,RS.reduce((q,r)=>q+b[k][r]*MELT[k][r]*V[r],0)]));
  const days=(need)=>{ let lo=0,hi=1e5; for(let i=0;i<80;i++){const T=(lo+hi)/2; const x=KS.reduce((s,k)=>s+Math.max(0,(need[k]/T-melt[k])/base-1),0); const ok=x<=1&&KS.every(k=>(need[k]/T-melt[k])/base-1<=1); if(ok)hi=T;else lo=T;} return hi; };
  console.log(`\n■${play} 今 ${Math.round(old)}個/日 → 新(価値) 素の1種類 ${Math.round(base)}・分解`,Object.fromEntries(KS.map(k=>[KN[k],Math.round(melt[k])])),'1種類あたりの数',Object.fromEntries(RS.map(r=>[r,+cnt[r].toFixed(1)])));
  console.log('  1日の価値(多い種類を3つ均等に回った時)',KS.map(k=>KN[k]+Math.round(base*4/3+melt[k])).join(' '),'/ その種類だけを狙った時',KS.map(k=>KN[k]+Math.round(base*2+melt[k])).join(' '),'/ 全く狙わない時',KS.map(k=>KN[k]+Math.round(base+melt[k])).join(' '));
  for(const [nm,n] of [['1そろい(1・1・1)',[1,1,1]],['1体分(4・1・3)',[4,1,3]],['武器1つだけ',[1,0,0]],['防具1つだけ',[0,1,0]],['アクセ1つだけ',[0,0,1]]]) console.log('  '+nm.padEnd(12),[40,55,70,100].map(t=>{const c=t*(t+1),need={arm:n[0]*c,armor:n[1]*c,acc:n[2]*c},o=c*(n[0]+n[1]+n[2])/old,w=days(need);return `+${t} ${say(o)}→${say(w)}日(${(o/w).toFixed(1)}倍)`;}).join(' | '));
}
