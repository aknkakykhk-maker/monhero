'use strict'
// node compare.cjs <元の作業ツリー> <変更した2ファイルを置いたディレクトリ>
// 一覧・絞り込み・選択と札の引数を比較する。数値の式と絵は実画面の試験が別にある。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [baseArg,afterArg]=process.argv.slice(2)
if(!baseArg||!afterArg)throw Error('node compare.cjs <root> <proposed-parts>')
const root=path.resolve(baseArg), game=path.join(root,'monster-hero'),parts=path.join(game,'src/parts')
const read=f=>fs.readFileSync(f,'utf8'),get=f=>read(path.join(parts,f))
const lib=x=>require(path.join(root,'tools/node_modules',x))
const babel=lib('@babel/core'),jsx=lib('@babel/plugin-transform-react-jsx')
function compile(code){
 return babel.transformSync(code,{sourceType:'script',configFile:false,babelrc:false,comments:false,plugins:[[jsx,{runtime:'classic'}]]}).code
}
function block(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+a.length);assert.ok(i>=0&&j>i,a);return s.slice(i,j)}
const raw=get('60-app.jsx'),trial=read(path.join(afterArg,'60-app.jsx'))
const alg=get('11-masu-progression.jsx')
const rules=read(path.join(game,'data/lineages.js'))+'\n'+block(alg,'const UNKNOWN_LINEAGE =','const monsterCategoryOf =')+'\n'+block(alg,'const donationDiamondValue =','const donationPsycheValue =')
const options=block(raw,'const MONSTER_SORT_OPTIONS =','const buildUnifiedMonsterEntries =')
const {keys,flags}=Function(options+'\nreturn {keys:MONSTER_SORT_OPTIONS.map(v=>v.key),flags:MONSTER_DISPLAY_OPTIONS.map(v=>v.key)}')()
assert.equal(keys.length,9);assert.equal(flags.length,5)
const seeded=['Mocchi','Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mia','Pandora']
const db=Object.fromEntries(seeded.map((id,i)=>[id,Object.freeze({id,name:'ベース'+(i%5),power:50*(i%4),iconUrl:id+'.png'})]))
const mons=Array.from({length:20},(_,i)=>Object.freeze({
 id:'spec'+i,baseId:seeded[i%10],name:i%3?'いっしょ':'ゆきだるま'+i,level:i%4+5,power:i%2?50:0,
 distAptPoints:i%3===0?7:0,levelCap:50,rebirthCount:i%3===1?2:0,soulRankStage:i%6,
 transcendPoints:i%4?i:0,transcended:i%2===0,fusionHistory:i%5?[{}]:[],colors:i%4?[]:['#bfeb22']
}))
const stubs={
 ALL_PLAYER_MONSTERS:db,
 React:{createElement:(type,props,...kids)=>[type,props,...kids],Fragment:'fragment'},
 monsterPowerOf:v=>v.power,masuPowerOf:v=>v.power,masuBondLevelInfo:v=>({level:v.level}),
 normalizeMasuProgression:v=>({...v}),monsterSmallIconUrl:v=>v.id+'.small.png',
 formatMonsterPower:v=>String(v),monsterArtFitStyle:(id,style)=>style,
 getMasuColors:m=>m.colors||[],isMasuLocked:(a,id)=>a.includes(String(id))
}
for(const k of ['Heart','DyedMonsterImage','RebirthStars','TranscendenceBadge','SoulRankAura'])stubs[k]=k
function runtime(source,proposed){
 const old=block(raw,"{gameState==='ROSTER'&&(","{gameState==='OWNED_MONSTERS'&&(")
 const drawn=old.split('{renderMonsterCardBody({').slice(1).map(x=>'renderMonsterCardBody({'+x.split('})}')[0]+'})')
 assert.equal(drawn.length,2)
 const fromProposal=source.match(/\{(rosterBodies\.get\([^\n]+?\) \|\| renderRosterBody\(e\))\}/g)
 const fromCurrent='e=>{const m=e.base,masu=e.masu,base=e.base;return e.type==="base" ? '+drawn[0]+' : '+drawn[1]+';}'
 const view=proposed?'e=>('+fromProposal[0].slice(1,-1)+')':fromCurrent
 if(proposed){assert.equal(fromProposal.length,2);assert.equal(fromProposal[0],fromProposal[1])}
 const body=block(source,'const MONSTER_CARD_CLASS =','const getDistAptitude =')
 const data=block(source,'const buildUnifiedMonsterEntries =','const renderMonsterSortFilterBar =')
 const snippet=compile(body+'\n'+data+'\nconst draw='+view+';')
 const names=Object.keys(stubs)
 const fn=Function(...names,rules+'\nreturn (inputs,useMemo)=>{const {masuMons,unlockedMonsterIds,monsterRosterIds,draftMonsterRoster,monsterSortKey,monsterSortDir,monsterDisplayFlags,monsterLineageFilter,lockedMasuIds,rebirthLockedMasuIds,gameState,rosterTab}=inputs;\n'+snippet+'\nreturn {draft:unifiedMonsterEntriesDraft,single:unifiedMonsterEntriesSingleType,draw,card:renderMonsterCardBody}}')(...Object.values(stubs))
 const slots=[]
 return q=>{
   let cur=0
   return fn(q,(f,deps)=>{
     const prev=slots[cur]
     if(!prev||prev.deps.length!==deps.length||deps.some((d,i)=>!Object.is(d,prev.deps[i])))slots[cur]={deps,value:f()}
     return slots[cur++].value
   })
 }
}
const oldUI=runtime(raw,false),newUI=runtime(trial,true)
const fixed=Object.freeze(['masu:spec0','Suezo','Tiger','masu:spec2'])
const sets=[fixed,Object.freeze(['Mocchi','masu:spec1','masu:spec10']),Object.freeze([])]
const data={unlockedMonsterIds:Object.freeze([...seeded,'Missing']),masuMons:Object.freeze([...mons,{id:'stale',baseId:'Missing'}]),
 monsterRosterIds:fixed,lockedMasuIds:['spec2'],rebirthLockedMasuIds:['spec2','spec1'],gameState:'ROSTER',rosterTab:'monster'}
let cases=0,bodies=0,standalone=0,casen=0
function compare(q,extra=false){
 const a=oldUI(q),b=newUI(q)
 for(const k of ['draft','single'])assert.equal(JSON.stringify(a[k]),JSON.stringify(b[k]),'row order / data '+k+' '+cases)
 if(q.gameState==='ROSTER'&&q.rosterTab==='monster'){
   a.draft.forEach((e,i)=>{
     assert.equal(JSON.stringify(a.draw(e)),JSON.stringify(b.draw(b.draft[i])),'card '+i+' '+cases)
     bodies++
   })
 }
 if(extra)for(const e of a.single){
   const arg={base:e.base,masu:e.masu,nameBand:true,big:true}
   const prev=a.card(arg)
   assert.equal(JSON.stringify(prev),JSON.stringify(b.card({...arg,listEntry:e})))
   assert.equal(JSON.stringify(prev),JSON.stringify(b.card(arg)))
   for(const mon of [null,{power:135}])assert.equal(JSON.stringify(a.card({...arg,mon,info:null})),JSON.stringify(b.card({...arg,mon,listEntry:e,info:null})))
   standalone+=4
 }
 cases++
}
let q
for(const monsterSortKey of keys)for(const monsterSortDir of ['asc','desc'])for(let mask=0;mask<32;mask++){
 const monsterDisplayFlags=Object.freeze(Object.fromEntries(flags.map((key,k)=>[key,!!(mask&(1<<k))])))
 for(const monsterLineageFilter of ['all','mocchi','pixie','none'])for(const draftMonsterRoster of sets){
   q={...data,monsterSortKey,monsterSortDir,monsterDisplayFlags,monsterLineageFilter,draftMonsterRoster}
   compare(q)
 }
}
const combinations=cases
q={...q,monsterSortKey:'active',monsterLineageFilter:'all',draftMonsterRoster:fixed}
const next=changes=>{q={...q,...changes};compare(q,true);casen++}
next({});next({lockedMasuIds:[]});next({rebirthLockedMasuIds:[]});next({lockedMasuIds:['spec1','spec2']})
next({draftMonsterRoster:sets[1]});next({monsterRosterIds:sets[1]});next({rosterTab:'teaching'});next({gameState:'HOME'})
next({gameState:'ROSTER',rosterTab:'monster'});next({masuMons:mons.map(m=>({...m,level:25,name:'改名',power:777,soulRankStage:5,transcended:true,levelCap:100,colors:['#0033ff']}))})
next({unlockedMonsterIds:[]});next({masuMons:[]});next({unlockedMonsterIds:seeded});next({masuMons:mons})
next({monsterDisplayFlags:{active:true}});next({draftMonsterRoster:sets[0]});next({draftMonsterRoster:[]})
assert.equal(combinations,6912)
console.log(JSON.stringify({sortKeys:keys.length,directions:2,flagCombinations:32,lineageCases:4,draftCases:3,combinations,changes:casen,cases,bodies,standalone},null,2))
