'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const curve = [1, 1.22, 1.46, 1.72, 2.01, 2.32, 2.66, 3.01, 3.40, 3.81];
const rarities = ['N', 'U', 'R', 'L'];
const rarityNames = ['ふつう','レア','エピック','伝説'];
const specs = [
  { id:'mua-bunny-ears', name:'みゅあのうさみみ', start:1, firstEpisode:1, unlock:'みゅあ登場後の最初の装備報酬', slot:'charm', role:'体力特化', stats:{hpFlat:[30,34,38,42]} },
  { id:'soland-tablet', name:'ソランドのタブレット', start:1, firstEpisode:1, unlock:'通常装備の初回解放直後・本人登場条件なし', slot:'charm', role:'攻撃特化', stats:{atkFlat:[7,9,11,13]} },
  { id:'soracido-tablet', name:'ソラシドのタブレット', start:2, firstEpisode:14, unlock:'第14話クリア後', slot:'charm', role:'防御重視', stats:{defFlat:[10,12,14,16],hpFlat:[8,10,12,14]} },
  { id:'kyuko-boombox', name:'きゅうこのラジカセ', start:5, firstEpisode:42, unlock:'第42話クリア後', slot:'inst', role:'攻撃と体力', stats:{atkFlat:[17,20,23,26],hpFlat:[22,25,28,31]} },
  { id:'erubin-oil', name:'えるびんのオイル', start:6, firstEpisode:53, unlock:'第53話の初登場後・正式台本と要照合', slot:'charm', role:'体力と防御', stats:{hpFlat:[42,47,52,57],defFlat:[16,18,20,22]} },
];
const effects = {
  'mua-bunny-ears': {name:'うさぎの踏ん張り', unit:'% 最大HP', value:r=>Math.min(8,4+Math.floor((r-1)/2))},
  'soland-tablet': {name:'ノイズの追撃', unit:'% ダメージ・上限つき', value:r=>Math.min(6,3+Math.floor((r-1)/3)), cap:r=>12+2*(r-1)},
  'soracido-tablet': {name:'先読みメモ', unit:'% 軽減', value:r=>Math.min(9,5+Math.floor((r-2)/2))},
  'kyuko-boombox': {name:'録音のサビ', unit:'ガッツ', value:r=>r>=9?2:1},
  'erubin-oil': {name:'ひとさじの潤滑', unit:'追加行動数・合計4上限', value:r=>r===10?2:1},
};
const entries = specs.flatMap(({id,name,start,firstEpisode,unlock,slot,role,stats}) =>
  Array.from({length:11-start},(_,i)=>i+start).flatMap(rank =>
    rarities.map((rarity,i)=>({
      id, baseId:`${id.replaceAll('-','_')}_${rarity.toLowerCase()}`,
      name, role, slot, firstEpisode, unlock, rank, rarity, rarityName:rarityNames[i],
      specialName:effects[id].name, specialPower:effects[id].value(rank), specialUnit:effects[id].unit, specialCap:effects[id].cap?.(rank)??'',
      art:`assets/${id}-t${String(rank).padStart(2,'0')}.webp`,
      ...Object.fromEntries(Object.entries(stats).map(([key,vals])=>[key,Math.round(vals[i]*curve[rank-1]/curve[start-1])])),
    }))
  )
);
assert.equal(new Set(entries.map(x=>x.art)).size,40);
assert.equal(new Set(entries.map(x=>x.baseId)).size,20);
assert.equal(entries.length,160);
for(const s of specs) {
  const r=entries.filter(x=>x.id===s.id);
  assert.equal(Math.min(...r.map(x=>x.rank)),s.start);
  assert.equal(Math.max(...r.map(x=>x.rank)),10);
  for(let rk=s.start;rk<=10;rk++) {
    const slice=r.filter(x=>x.rank===rk);
    assert.deepEqual(slice.map(x=>x.rarity),rarities);
    assert.equal(new Set(slice.map(x=>x.art)).size,1);
    assert.equal(new Set(slice.map(x=>x.specialPower)).size,1);
    for(const k of Object.keys(s.stats)) for(let i=1;i<slice.length;i++) assert(slice[i][k]>slice[i-1][k]);
  }
  for(const ra of rarities) for(const k of Object.keys(s.stats)) {
    const list=r.filter(x=>x.rarity===ra);
    for(let i=1;i<list.length;i++) assert(list[i][k]>=list[i-1][k]);
  }
}
const cols=['id','baseId','name','role','slot','firstEpisode','unlock','rank','rarity','rarityName','hpFlat','atkFlat','defFlat','specialName','specialPower','specialUnit','specialCap','art'];
const csv=[cols,...entries.map(r=>cols.map(k=>r[k]??0))].map(r=>r.join(',')).join('\n')+'\n';
if(process.argv[2]) fs.writeFileSync(process.argv[2],csv);
console.log('5品・20レア度別の土台・40アイコン・160組。初出、レア4種、同じ位の画像共有、数字の増加を確認。');
for(const s of specs) console.log(s.name,s.start,'→10',JSON.stringify(entries.filter(x=>x.id===s.id && (x.rank===s.start||x.rank===10) && x.rarity==='L').map(x=>[x.rank,x.hpFlat||0,x.atkFlat||0,x.defFlat||0])));
