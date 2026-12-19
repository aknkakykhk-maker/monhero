'use strict'
// node legacy.cjs 5e1a6f4a 4d45b766 差分適用先
// 5e1a6f4a の共通袋に実際に入る品と、同版の書込結果を渡す。専用袋と旧共通袋のキーを混同しない。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),vm=require('node:vm')
const [old,base,trial]=process.argv.slice(2)
function load(dir,disk) {
 const read=file=>fs.readFileSync(path.join(dir,'monster-hero',file),'utf8')
 const parts=['39-rhythm-dungeon','39-beat-quest-turn','39-beat-quest-weapon','39-beat-gear-common'].map(x=>read('src/parts/'+x+'.jsx'))
 const d=read('src/parts/80-screen-rhythm-dungeon.jsx')
 const writes=[]
 const code=[read('data/assistant-masmon-techs.js'),...parts,d.slice(d.indexOf('const BEAT_GEAR_NONE'),d.indexOf('// 保存の窓口。読み書きは1本')),
  '({BEAT_GEAR_COMMON,BEAT_QUEST_GEAR_BY_ID,beatQuestNormalizeGear,beatQuestItemFx,beatGearCommonFx,beatGearPlayFx})'].join('\n;\n')
 const q=vm.runInNewContext(code,{console,window:{localStorage:{getItem:k=>disk[k]||null}},storeGet:async(k,v)=>Object.hasOwn(disk,k)?JSON.parse(disk[k]):v,storeSet:async(k,v)=>{writes.push(k);disk[k]=JSON.stringify(v);return true}})
 return {...q,writes}
}
;(async()=>{
 const disk={mh_gear_common_migrated_v1:'{"v":1}'}
 const a=load(old,disk),items=Object.values(a.BEAT_QUEST_GEAR_BY_ID).map((b,i)=>({from:'quest',uid:'old'+i,base:b.id,plus:i%11,star:1+i%3,rarity:b.rarity,lock:true,insc:[{id:'hp',v:15}]}))
 assert(await a.BEAT_GEAR_COMMON.ready())
 const saved=await a.BEAT_GEAR_COMMON.apply(c=>({gear:{items,mats:{...c.mats,shard:32}},loadout:c.loadout,codex:c.codex}))
 assert.equal(saved.gear.items.length,items.length)
 async function probe(dir){
  const g=load(dir,{...disk}), c=await g.BEAT_GEAR_COMMON.ready()
  assert.equal(c.gear.items.length,items.length)
  assert.equal(g.writes.length,0)
  return JSON.stringify([c,g.beatQuestNormalizeGear({items}),c.gear.items.map(x=>[g.beatQuestItemFx(x),g.beatGearPlayFx(x)])])
 }
 assert.equal(await probe(trial),await probe(base))
 console.log('OK 5e1a6f4a で共通袋を保存、旧品'+items.length+'件を変更前と差分で読み、装備・固定値・演奏が一致、読込時の書込なし')
})().catch(e=>{console.error(e);process.exitCode=1})
