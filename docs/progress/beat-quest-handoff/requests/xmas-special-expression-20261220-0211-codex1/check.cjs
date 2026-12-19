'use strict'
// node check.cjs <未適用のmonster-hero> <表情だけを適用した79-xmas-special.jsx> <任意の結果JSON>
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const game=path.resolve(process.argv[2]),deps=path.resolve(game,'../tools/node_modules')
const babel=require(path.join(deps,'@babel/core')),jsx=require(path.join(deps,'@babel/plugin-transform-react-jsx'))
const read=file=>fs.readFileSync(file,'utf8')
const hash=v=>crypto.createHash('sha256').update(v).digest('hex')
const source=read(process.argv[3]),original=read(path.join(game,'src/parts/79-xmas-special.jsx'))
const text=read(path.join(game,'data/xmas-special-2026.json')),story=JSON.parse(text)
const lib=read(path.join(game,'data/assistants.js'))
const table=JSON.parse(read(path.join(__dirname,'data/expect.json')))
assert.equal(table.length,4282)
const prefix=original.split('function XmasIllustration(')[0]
const end=original.slice(original.indexOf('function useXmasSpecialSound('))
assert(source.startsWith(prefix)&&source.endsWith(end)&&prefix.length>1000&&end.length>440)
const slice=(code,a,b)=>{
 const first=code.indexOf(a),last=code.indexOf(b,first+a.length)
 assert.ok(first>=0&&last>first,a);return code.slice(first,last)
}
const fragment=Symbol()
const React={Fragment:fragment,createElement:(type,props,...children)=>typeof type==='function'?type(props):{type,props:props||{},children}}
const setup=[...['ASSISTANT_WEBP_ART_RE','assistantArtFile','ASSISTANT_STAND_EXPRESSIONS','ASSISTANT_FULLBODY_VIEW'].map(n=>slice(lib,'const '+n+' =','\n')),slice(lib,'const ASSISTANT_FULLBODY_EXPRESSIONS =','\n});')+'\n});',slice(lib,'const assistantFullBodyImageOf =','\n};')+'\n};',slice(prefix,'const xmasArtFiles =','const xmasSpecialSe ='),slice(prefix,'const xmasCuts =','const XmasSpecial =')].join('\n')
const make=string=>{
 const ctx=vm.createContext({React})
 const part=string.slice(prefix.length,-end.length)
 const code=babel.transformSync(part,{configFile:false,babelrc:false,sourceType:'script',plugins:[[jsx,{runtime:'classic'}]],comments:false}).code
 vm.runInContext(setup+'\n'+code+'\nthis.out={XmasIllustration,xmasArt,xmasCuts,xmasVisible}',ctx)
 return ctx.out
}
const a=make(original),b=make(source)
const images=node=>{
 if(!node||typeof node!=='object')return []
 return node.type==='img'?[node.props]:node.children.flatMap(images)
}
const render=(lib,n,i,hide)=>{
 const [body,who,scene]=story[n-1][1][i]
 const cg=lib.xmasCuts[n]?.find(([start,stop])=>i>=start&&i<=stop)?.[2]
 return images(lib.XmasIllustration({n,i,body,who,scene,cg,hide}))
}
const layers=q=>{
 const face=({eyesShut:['sleep','worry'],inPain:['sleep','weak'],peek:['sleep','worry']})[q.face]||[q.face]
 return [q.path,...[q.bracelet?'bracelet':'',q.rabbit,...face].filter(Boolean).map(b.xmasArt)].filter(Boolean)
}
const want=new Map(table.map(q=>[q.ep+'-'+q.line,q]))
assert.equal(want.size,4282)
const seen=new Set(),assets=new Set(),casts=new Set(),allArt=new Set(),groups={},ids=new Set()
let controls=0,band=0,gesture=0,changed=0,added=0,oldBands=0,otherSleep=0,cs=0,force=0
const eq=(p,q)=>assert.equal(JSON.stringify(p),JSON.stringify(q))
for(const q of table){
 const n=q.ep,i=q.line,code=n+'-'+i,body=story[n-1][1][i][0]
 for(const hide of [false,true]){
  const old=render(a,n,i,hide),imgs=render(b,n,i,hide),img=imgs.map(v=>v.src)
  assert(old.length&&imgs.length)
  assert(old[0].src&&imgs[0].src)
  eq(old[0],imgs[0])
  if(q.cg){eq(imgs,old);assert.equal(img.length,1);assert.equal(img[0],b.xmasArt(q.cg));allArt.add(q.cg)}
  else assert.deepEqual(img.slice(1),layers(q),code)
  const oldBand=old.filter(t=>t.src===a.xmasArt('bracelet')).length
  const newBand=imgs.filter(t=>t.src===b.xmasArt('bracelet')).length
  if(!hide)oldBands+=oldBand
  // 第7話5は話者のない「みゅあの歓声」を新たに表示する。ほかは同じ位置で付け外しする。
  assert.equal(newBand,oldBand+Number(code==='7-5'),code)
  if(code==='7-5')assert.ok(q.gesture&&q.actor==='mua'&&q.santa&&q.expr==='excited'&&oldBand===0)
  assert.equal(!!newBand,!!q.bracelet,code)
  const form=src=>/\/(halo|flowers|sword|bouquet|armed|bare)\.webp$/.test(src)
  assert.deepEqual(img.filter(form),old.map(x=>x.src).filter(form))
  if(q.bracelet){
   const [x,y,r]=q.bracelet
   eq(imgs.find(t=>t.src===b.xmasArt('bracelet')).style,{width:q.santa?'10%':'9%',height:'auto',left:x+'%',top:y+'%',transform:'translate(-50%,-50%) rotate('+r+'deg)'})
  }
  if(['eyesShut','inPain','peek'].includes(q.face)){
   assert(imgs.at(-1).style.clipPath.includes('47.5%'))
   if(q.face==='peek')assert.equal(imgs.at(-2).style.clipPath,'inset(0 50% 0 0)')
  }
  if(q.actor==='issa')assert.equal(q.path,old[1].src)
  if(q.actor&&q.actor!=='issa'&&!q.gesture){
    assert(old[1].src.includes('/'+q.actor+(q.santa&&q.actor!=='dra'?'_santa':'')),code)
  }
  if(!q.path)assert(!img.some(p=>p.includes('images/assistant/')||p.includes('issa-hakase')))
  img.forEach(src=>{assert(src);assets.add(src)})
  controls++
 }
 if(q.cg)cs++
 if(q.path)casts.add(q.path)
 if(q.bracelet)band++
 if(q.gesture)gesture++
 if(q.face!==q.before)changed++
 if(q.before==='sleep'&&q.face!=='sleep')otherSleep++
 if(q.face==='sleep'&&q.before!=='sleep')added++
 if(['eyesShut','inPain','peek'].includes(q.face))force++
 if(q.actor)ids.add(q.actor)
 if(q.rabbit)groups[q.rabbit]=(groups[q.rabbit]||0)+1
 seen.add(code)
}
for(const src of assets){const p=path.join(game,src);assert.ok(fs.existsSync(p)&&fs.statSync(p).isFile(),src)}
assert.equal(oldBands,257)
const distinctEyes=['4-184','4-185','4-209','4-210','4-211','4-334','4-335','8-130','8-131','8-132','8-133','8-134','8-135','8-136','8-248','8-280','8-281','8-282','11-12','11-13']
assert.deepEqual(table.filter(v=>['eyesShut','inPain','peek'].includes(v.face)).map(v=>v.ep+'-'+v.line),distinctEyes)
assert.deepEqual([seen.size,band,gesture,allArt.size,cs,force],[4282,258,3,18,231,distinctEyes.length])
for(const [code,face] of Object.entries({'4-184':'eyesShut','4-186':'worry','4-209':'eyesShut','4-211':'peek','4-212':'worry','4-334':'inPain','4-336':'weak','4-361':'sleep','5-280':'','7-4':'joy','8-116':'weak','8-132':'eyesShut','8-249':'weak','8-264':'weak','11-332':'sleep','12-140':'sleep','12-141':'weak','12-147':'joy','14-32':''}))assert.equal(want.get(code).face,face,code)
const modes=[]
for(const last of [0,13])for(const thoughts of [false,true]){
 let visible=0,returns=0,continuations=0
 for(const [index,[title,rows]] of story.entries()){
  const n=index+1;const valid=rows.map((row,i)=>i).filter(i=>b.xmasVisible(rows[i],n,{last,thoughts}))
  eq(valid,rows.map((row,i)=>i).filter(i=>a.xmasVisible(rows[i],n,{last,thoughts})))
  for(const forward of [true,false]){
   for(const i of forward?valid:[...valid].reverse()){
    const q=want.get(n+'-'+i),row=render(b,n,i,false).map(t=>t.src)
    if(q.cg)assert.deepEqual(row,[b.xmasArt(q.cg)])
    else assert.deepEqual(row.slice(1),layers(q))
    if(forward)visible++;else returns++
   }
  }
  // 各保存段落から開き直した場合を直前の状態を使わずに確認。
  for(let i=0;i<rows.length;i++){
   let j=i
   while(j<rows.length-1&&!b.xmasVisible(rows[j],n,{last,thoughts}))j++
   assert.equal(j,valid.find(q=>q>=i)??rows.length-1)
   const q=want.get(n+'-'+j),row=render(b,n,j,false).map(t=>t.src)
   if(!q.cg)assert.deepEqual(row.slice(1),layers(q))
   continuations++
  }
 }
 assert.equal(visible,returns);modes.push({last,thoughts,visible,returns,continuations})
}
assert.deepEqual(modes.map(m=>m.visible),[4235,4275,4235,4282])
const audit={before:hash(original),after:hash(source),story:hash(text),images:assets.size,paths:casts.size,actors:[...ids],rows:seen.size,renderings:controls,illustrations:cs,stills:allArt.size,band,oldBands,gesture,changed,otherSleep,added,force,groups,modes,passed:true}
console.log('PASS',JSON.stringify(audit))
if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify(audit,null,2)+'\n')
