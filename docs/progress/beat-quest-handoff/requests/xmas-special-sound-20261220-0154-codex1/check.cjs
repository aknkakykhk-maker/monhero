'use strict'
// 実際の割り当てとフックを単独で動かす。音そのものを再生するブラウザー確認は別途行う。
// node check.cjs <元のmonster-hero> <音のパッチ適用後の79-xmas-special.jsx> [確認記録.json]
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path')
const dir=process.argv[2]||'monster-hero'
const read=p=>fs.readFileSync(p,'utf8')
const sha=s=>crypto.createHash('sha256').update(s).digest('hex')
const base=read(path.join(dir,'src/parts/79-xmas-special.jsx'))
const script=read(path.join(dir,'data/xmas-special-2026.json')),book=JSON.parse(script)
const src=read(process.argv[3]||'monster-hero/src/parts/79-xmas-special.jsx')
const code=src.slice(src.indexOf('// 事件簿と同じく'))
assert(src.startsWith(base.split('function useXmasSpecialSound(')[0])&&code.includes('function useXmasSpecialSound('))
const part=(from,to)=>base.slice(base.indexOf(from),base.indexOf(to,base.indexOf(from)))
const prereqs=part('const xmasSpecialSe','function xmasRestore')+part('function xmasVisible','function xmasForm')
const allowed=new Set(['nv_snowfall','original_profile','original_prep','melo_erfolg_piano','original_battle','original_home','melo_sparkling_pink_overture','melo_dullahan_clockwork_alt','senjou_no_shippuu','makutsu_no_senritsu'])
const expected=JSON.parse(read(path.join(__dirname,'data/expect.json'))),byRow=new Map(expected.map(v=>[v.ep+'-'+v.line,v]))
const hits=new Set(),tunes=new Set(),fx=new Set(),scenes=[],stops=[]
const allSource=['13-bgm-and-rhythm-settings','79-screen-xmas-novel'].map(p=>read(path.join(dir,'src/parts/'+p+'.jsx'))).join('\n')
for (const k of allowed){
 const t=allSource.split('\n').find(s=>s.includes("'"+k+"'")&&s.includes("src:")&&s.includes("audio/bgm-"))
 assert(t,k)
 const m=t.match(/src:\s*'([^']+)'/)
 assert(m&&fs.existsSync(path.join(dir,m[1])),k)
}
const g={vis:new Set(),hidden:false,max:0,called:0,n:0,nulls:0,empty:0,tagged:0,requests:0,plays:0,stopped:0,back:0,reenter:0,repeat:0}
let key,ptr,hooks,txn,jobs=[],seActive=new Set(),delayed=[],lastFx
const store={useRef:init=>{const i=ptr++;return hooks[i]??={current:init}},useEffect:(fn,deps)=>{
 const i=ptr++,p=hooks[i]
 if(!p||deps.some((d,j)=>d!==p.deps[j]))txn.push({i,fn,deps,p})
},document:{get hidden(){return g.hidden},addEventListener:(n,f)=>{assert.equal(n,'visibilitychange');g.vis.add(f)},removeEventListener:(n,f)=>{assert.equal(n,'visibilitychange');assert.ok(g.vis.delete(f))}},
Audio_:{currentBgmKey:()=>key,playBGM:k=>{assert.equal(k,'from-event');key=k;return Promise.resolve()},
stopBGM:()=>{key=null},fadeOutBGM:ms=>{assert.equal(ms,1200);key=null;return Promise.resolve()},
fadeToBGM:(k,ms)=>{assert.equal(ms,700);assert(allowed.has(k),k);tunes.add(k);key=k;g.requests++;return Promise.resolve()},
fgPlaySeFile:(file,opts)=>{
 assert.equal(typeof opts.wanted,'function');assert(opts.wanted()&&!g.hidden)
 assert(!seActive.size,'SE overlaps');g.called++
 assert(fs.existsSync(path.join(dir,file)),file);fx.add(file)
 const e={file,db:opts.db}, voice={stop(t){assert.equal(t,0);assert(seActive.delete(e));g.stopped++}}
 if(g.delay){return new Promise(resolve=>delayed.push(mode=>{
    assert(!opts.wanted())
    if(mode==='ignore') {resolve(null);return}
    seActive.add(e);resolve(voice)
 }))}
 seActive.add(e);lastFx=e;g.plays++
 return Promise.resolve(voice)
}}}
vm.createContext(store)
vm.runInContext(prereqs+'\n'+code+'\nthis.expose={useXmasSpecialSound,xmasVisible,xmasSpecialBgm,xmasSpecialFx,xmasSpecialSe}',store)
const {useXmasSpecialSound:hook,xmasVisible,xmasSpecialBgm,xmasSpecialFx,xmasSpecialSe}=store.expose
const line=async(reading,n,i)=>{
 const v=book[n-1][1][i];ptr=0;txn=[];hook(reading,v[3],v[4],n-1,i)
 for(const t of txn)t.p?.close?.()
 for(const t of txn)hooks[t.i]={deps:t.deps,close:t.fn()}
 await Promise.resolve();await Promise.resolve()
 const expected=byRow.get(n+'-'+i)
 assert.equal(key||'silence',reading?expected.bgm:'silence',n+' '+i)
 const e=reading&&!g.delay?expected.se:''
 const show=e&&!g.hidden
 assert.equal(seActive.size,show?1:0,n+' '+i)
 assert(g.vis.size<=1)
 if(show){assert.equal(lastFx.file,e);assert.equal(lastFx.db,expected.db);assert(!v[4]||xmasSpecialSe[v[4]]===e)}
}
const enter=async n=>{key=n%2?'from-event':null;hooks=[];await line(false,n,0);assert(!key)}
const leave=async n=>{for(const v of hooks)v.close?.();hooks=[];await Promise.resolve();assert.equal(key,n%2?'from-event':null);assert(!g.vis.size&&!seActive.size)}
;(async()=>{
 const modes=[]
 for(const last of [0,13])for(const thoughts of [false,true]){
  const mode={last,thoughts,shown:0,fx:0,episodes:[]}
  for(let n=1;n<=book.length;n++){
   const a=book[n-1][1]
   const lines=a.flatMap((r,i)=>xmasVisible(r,n,{last,thoughts})?[i]:[])
   mode.shown+=lines.length;mode.episodes.push(lines.length)
   const changes=xmasSpecialBgm[n]
   assert.equal(changes[0][0],0)
   assert(changes.every(([i,k],j)=>lines.includes(i)&&(!j||(changes[j-1][0]<i&&changes[j-1][1]!==k))))
   for(const i of Object.keys(xmasSpecialFx[n]))assert(lines.includes(+i))
   await enter(n)
   for(const i of lines){
    await line(true,n,i)
    const k=n+'-'+i,exp=byRow.get(k)
    if(n===12&&i>=35&&i<59)assert(!key&&!seActive.size)
    if(n===4&&((i>=257&&i<263)||(i>=284&&i<310)||i>=324))assert(!key)
    if(n===7&&i>=122&&i<=155)assert.equal(key,'nv_snowfall')
    if(n===7&&i===192||n===12&&i===120)assert.equal(key,'melo_erfolg_piano')
    if(exp.se)mode.fx++
    if(!hits.has(k)){
     hits.add(k)
     if(a[i][4])g.tagged++
     if(i===0||a[i-1][2]!==a[i][2])scenes.push([n,i])
     if(!key)g.nulls++
     if(!key&&!exp.se)g.empty++
    }
    const req=g.requests,calls=g.called
    await line(true,n,i)
    assert.equal(req,g.requests);assert.equal(calls,g.called);g.repeat++
   }
   for(const i of lines.slice().reverse()){await line(true,n,i);g.back++}
   await line(false,n,0);await leave(n)
  }
  assert.equal(mode.fx,68);modes.push(mode)
 }
 assert.equal(hits.size,4282);assert.equal(scenes.length,87);assert.deepEqual(tunes,allowed)
 assert.equal(g.tagged,7);assert.equal(fx.size,20)
 for(const v of expected){
  await enter(v.ep);await line(true,v.ep,v.line);await leave(v.ep);g.reenter++
 }
 for(const v of expected.filter(x=>x.se)){
  for(const mode of ['ignore','late']){
   g.delay=true;await enter(v.ep);await line(true,v.ep,v.line)
   assert.equal(delayed.length,1)
   if(mode==='late')await line(false,v.ep,0)
   await leave(v.ep)
   delayed.shift()(mode);await Promise.resolve();await Promise.resolve()
   assert.equal(seActive.size,0)
  }
  g.delay=false
  await enter(v.ep);await line(true,v.ep,v.line)
  g.hidden=true;g.vis.forEach(f=>f());assert(!seActive.size)
  g.hidden=false;g.vis.forEach(f=>f());assert(!seActive.size)
  await leave(v.ep)
 }
 const record={check:'Hook + synthetic player. No browser or decoder in this test.',before:sha(base),after:sha(src),data:sha(script),modes,scenes:scenes.length,rows:hits.size,musicOff:g.nulls,completeSilence:g.empty,fxOriginal:g.tagged,revisited:g.back,resume:g.reenter,sameRow:g.repeat,lateOrCancelled:2*modes[0].fx,hidden:modes[0].fx,tracks:[...tunes],files:[...fx],passed:true}
 if(process.argv[4])fs.writeFileSync(process.argv[4],JSON.stringify(record,null,2)+'\n')
 console.log('PASS',JSON.stringify([record.scenes,record.rows,modes.map(z=>z.shown),record.musicOff,record.completeSilence,record.revisited,record.resume,record.sameRow,record.lateOrCancelled,record.hidden]))
})().catch(e=>{console.error(e);process.exitCode=1})
