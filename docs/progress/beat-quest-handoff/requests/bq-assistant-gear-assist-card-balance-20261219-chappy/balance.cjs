'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const curve=[1,1.22,1.46,1.72,2.01,2.32,2.66,3.01,3.40,3.81];
const rarity=['N','U','R','L'], bonus=[1,1.03,1.06,1.09];
const bands={
  aid:[1,1,2,2,2,3,3,4,4,5],
  copy:[null,5,5,6,6,7,7,8,8,9],
  guard:[null,null,null,null,12,13,14,15,16,17],
  watch:[null,null,null,null,null,5,6,7,8,9],
  cheer:[3,3,4,4,4,5,5,6,6,7],
  reboot:[15,15,17,17,19,20,22,23,25,27]
};
const specs=[
 ['mua-bunny-ears','みゅあのうさみみ',1,'charm',[28,0,0],'aid',null],
 ['soland-tablet','ソランドのタブレット',1,'charm',[0,8,0],'reboot',null],
 ['soracido-tablet','ソラシドのタブレット',2,'charm',[12,0,9],'copy',null],
 ['kyuko-boombox','きゅうこのラジカセ',5,'inst',[22,17,0],'guard',null],
 ['erubin-oil','えるびんのオイル',6,'charm',[42,0,16],'watch',null],
 ['kiki-ribbon','ききのリボン',1,'charm',[0,0,0],'cheer',[6,8,10,12]]
];
const rows=specs.flatMap(([id,name,start,slot,seed,fx,kiki])=>Array.from({length:11-start},(_,i)=>i+start)
 .flatMap(rank=>rarity.map((ra,j)=>{
  const scale=curve[rank-1]/curve[start-1];
  const ref=kiki?[0,Math.round(kiki[j]*scale),0]:seed.map(n=>n?Math.round(n*scale):0);
  const out=ref.map(n=>n?Math.round(n*1.10*(kiki?1:bonus[j])):0);
  return {id,name,start,slot,rank,rarity:ra,baseHp:ref[0],baseAtk:ref[1],baseDef:ref[2],resolvedHp:out[0],resolvedAtk:out[1],resolvedDef:out[2],effect:fx,rankEffect:bands[fx][rank-1]};
 })));
assert.equal(rows.length,200);
for(const [id,,, ,,,old] of specs){
 for(let r=1;r<=10;r++){
  const list=rows.filter(x=>x.id===id&&x.rank===r);
  if(!list.length) continue;
  assert.equal(list.length,4);
  assert.equal(new Set(list.map(x=>x.rankEffect)).size,1);
  for(const k of ['resolvedHp','resolvedAtk','resolvedDef']) for(let j=1;j<4;j++) assert(list[j][k]>=list[j-1][k]);
  if(!old) for(const v of list) for(const key of ['Hp','Atk','Def']){const raw=v['base'+key]; const upper=Math.ceil(raw*1.10*1.09); assert(v['resolved'+key]<=upper); }
 }
}
const cols=Object.keys(rows[0]);
fs.writeFileSync(process.argv[2],[cols,...rows.map(r=>cols.map(k=>r[k]))].map(r=>r.join(',')).join('\n')+'\n');
console.log('200 rows, six items, four rarities where eligible, no duplicated x1.10; legacy Kiki does not receive normal rarity scaling twice.');
