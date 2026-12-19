// 立ち絵の登録を何回読むか。速度の試験とは分け、メモリ上でだけ数える。
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const repo=path.resolve(process.argv[2]);
const read=p=>fs.readFileSync(path.join(repo,'monster-hero',p),'utf8');
const part=f=>read('src/parts/'+f+'.jsx');
const pick=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i);return s.slice(i,j)};
const base=['data/images/images-ally.js','data/ally-monsters.js','data/lineages.js'].map(read);
const evalCase=(art,icons)=>{
  const artwork=pick(art,'const MONSTER_ART_SCALE_MAX_W =','const monsterArtUrlNeedsContain =');
  const logic=pick(icons,'const dexIconArtScale =','const DexMonsterIcon =');
  const script=[...base,pick(part('11-masu-progression'),'const UNKNOWN_LINEAGE =','// ==================== 総合力'),
    'let reads=0;',artwork.replaceAll('_artPathOf(mon.imgUrl)', '(reads++, _artPathOf(mon.imgUrl))'),logic,
    `const unlocked=dexMonsterList().map(m=>m.id).filter((_,i)=>i%2===0);
    const list=dexScreenEntries(unlocked);
    const render=ms=>{
      reads=0;
      const idsByPath=ms.length>=4 && typeof monsterArtIdsByPath==='function'?monsterArtIdsByPath():null;
      const values=ms.map(m=>dexIconArtScale(m.iconUrl||m.imgUrl||'',false,idsByPath));
      return {reads, n:ms.length, values};
    };
    const all=render(list);
    const filters=dexScreenMainLineages().map(f=>({lineage:f.id,...render(list.filter(m=>dexEntryLineageOf(m).main.id===f.id))}));
    const miss=render([{imgUrl:'images/missing'},{imgUrl:''}]);
    const first=list.find((m,i)=>all.values[i]&&ALL_PLAYER_MONSTERS[m.id]);
    if(!first) throw Error('重複の検査には拡大する絵が必要です');
    const key=first.imgUrl.split('?')[0]+'?var=1';
    const duplicate={...first,id:'duplicate',imgUrl:key,iconUrl:key};
    ALL_PLAYER_MONSTERS.duplicate=duplicate;
    const both=render([first,duplicate]);
    if(!both.values[0]||JSON.stringify(both.values[0])!==JSON.stringify(both.values[1]))throw Error('同じ絵を使う種があるときに先頭が選ばれません');
    delete ALL_PLAYER_MONSTERS.duplicate;
    const again=render(list);
    JSON.stringify({all,filters,miss,both,again})`
  ].join('\n');
  const result=JSON.parse(vm.runInNewContext(script));
  assert.deepEqual(result.all.values,result.again.values);
  return result;
};
const art=part('15-dye-and-art'),icons=part('20-market-notices-help');
const b=evalCase(art,icons);
// 比較用のファイルはメモリ上で作る。元ファイルや保存データは変更しない。
const patch=fs.readFileSync(path.join(__dirname,'list.patch'),'utf8');
function changed(s,file){
 const lines=s.split('\n');
 const scope=patch.split('+++ b/monster-hero/src/parts/'+file+'.jsx\n')[1].split('\n--- a/')[0];
 for(const [,i,body] of Array.from(scope.matchAll(/^@@ -(\d+),\d+ .*?@@.*?\n([\s\S]*?)(?=\n@@|$(?![\s\S]))/gm)).reverse()){
   const h=body.replace(/\n$/,'').split('\n');
   const from=h.filter(l=>!l.startsWith('+')).map(l=>l.slice(1)),to=h.filter(l=>!l.startsWith('-')).map(l=>l.slice(1));
   assert.deepEqual(lines.slice(i-1,i-1+from.length),from);
   lines.splice(i-1,from.length,...to);
 }
 return lines.join('\n');
}
const a=evalCase(changed(art,'15-dye-and-art'),changed(icons,'20-market-notices-help'));
function result(old,fresh){
 assert.deepEqual(old.values,fresh.values);
 return {lineage:old.lineage,n:old.n,before:old.reads,after:fresh.reads};
}
const all=result(b.all,a.all);
const lineages=b.filters.map((r,i)=>result(r,a.filters[i]));
result(b.miss,a.miss);result(b.both,a.both);
assert(all.before>all.after);
console.log(JSON.stringify({all,lineages},null,2));
