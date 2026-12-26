# 再測定の記録

**手元の隔離環境専用**。3案と基準のリポジトリを同じ親の下に置き、各 tools/ でロックされた依存物を入れる。外部接続のある状態でゲームを起動しない。以降は Linux の `unshare -Urn bash` 内で `ip link set lo up` したシェルが前提。Chromium の実行ファイルは /usr/bin/chromium。各枝で `MH_SITE_SOURCE_DATE_EPOCH=1798239526 node tools/build.js`。版の時刻は比較のため基準の配信コミットに固定した。

以下の measure.cjs と集計用の2ファイルを親に保存する。親に空の raw/ を作る。ファイルのある試行は飛ばすので、再計測は別の空のディレクトリで行う。report/ にCSVを書き出す。APIトークン、個人の保存内容は不要。

```bash
# 親に monhero（基準）と p1・p2・p3 がある例
mkdir raw
for i in 1 2 3; do
  (cd monhero && node ../measure.cjs v0 boot "$i")
  for n in 1 2 3; do
    (cd "p$n" && node ../measure.cjs "v$n" boot "$i")
  done
done
(cd monhero && node ../measure.cjs base full 3 390)
(cd monhero && node ../measure.cjs base full 3 844)
python3 spec.py
```

起動は各巡でブラウザを開き直す。1巡の順は縦通常、縦¼、横通常、横¼。初回の基準版周回で横のサクセスに案内が重なって戻れなかったため、その失敗は採用せず、縦は実タップ、横だけ戻るボタンの click() 呼出にして3回完走した。下記のコードで外部ネットワークが無いことを確認し、ゲームのパスだけを配信した。最終計測の60回はすべてこの手順で完走した。

## measure.cjs

```js
if (Object.values(require('os').networkInterfaces()).flat().some(i=>!i.internal))
 throw Error('外部ネットワークを切り、ループバックだけの環境で実行してください')
function observe() {
 const intervals=new Map(),frames=[], raf=requestAnimationFrame.bind(window), old=setInterval,clear=clearInterval
 let prev=0
 const at=()=>performance.now()
 window.probe={frames,steps:[],snapshot:()=>({t:at(),runs:[...intervals.values()].map(x=>({...x})),animations:document.getAnimations().filter(a=>a.playState==='running').map(a=>a.animationName||a.transitionProperty||'?'),audio:[...document.querySelectorAll('audio,video')].filter(a=>!a.paused).length})}
 window.setInterval=function(fn,ms,...args){
  const stat={ms,at:at(),site:new Error().stack.split('\n').slice(2,4).join(' ').replaceAll(/http:\/\/127.0.0.1:8765\/monster-hero\/|\?v=[a-z\d]+/g,''),n:0}
  let id=old(typeof fn==='function'?function(...a){stat.n++;return fn.apply(this,a)}:fn,ms,...args)
  intervals.set(id,stat);return id
 }
 window.clearInterval=window.clearTimeout=function(i){intervals.delete(i);return clear(i)}
 const tick=()=>{let t=at();if(prev)frames.push([prev,t]);prev=t;raf(tick)}
 raf(tick)
 for(let e of ['pointerdown','click'])addEventListener(e,ev=>probe.steps.push([at(),e,ev.target.closest('button')?.ariaLabel||ev.target.innerText?.slice(0,16)]),true)
}
async function profiler(page,c){
 const ev=[]
 c.on('Tracing.dataCollected',r=>{for(let e of r.value)if(e.ph==='X'&&e.dur>=400||e.name==='light-origin')ev.push(e)})
 await c.send('Tracing.start',{categories:'devtools.timeline,blink.user_timing,v8.execute,disabled-by-default-devtools.timeline',transferMode:'ReportEvents'})
 return async()=>{
  let {frames,steps,sync}=await page.evaluate(()=>({frames:probe.frames,steps:probe.steps,sync:performance.mark('light-origin').startTime}))
  const end=new Promise(r=>c.once('Tracing.tracingComplete',r))
  await c.send('Tracing.end');await end
  let m=ev.find(e=>e.name==='light-origin'),offset=m.ts/1000-sync
  const slices=ev.filter(e=>e.pid===m.pid&&e.tid===m.tid&&e.dur>=1000&&/^(EvaluateScript|FunctionCall|Layout|PrePaint|Paint|UpdateLayoutTree|ParseHTML|V8\.GC.*|MajorGC|MinorGC|v8\.compile|EventDispatch|RunMicrotasks|FireAnimationFrame|TimerFire|Decode Image)$/.test(e.name)).map(e=>{
   const a=e.args.data||{},name=e.name+(a.type?' '+a.type:'')+(a.url?' '+a.url.split('/').pop().split('?')[0]+' '+(a.functionName||'?')+':'+a.lineNumber+':'+a.columnNumber:'')
   return [e.ts/1000-offset,e.dur/1000,name]
  })
  return {steps,frames:frames.filter(([a,b])=>b-a>17).map(([a,b])=>[a,b,slices.filter(([t,d])=>t<b&&t+d>a).map(([t,d,k])=>[Math.min(t+d,b)-Math.max(t,a),k,t]).sort((x,y)=>y[0]-x[0]).slice(0,16)])}
 }
}
const fs=require('fs'),http=require('http'),path=require('path')
const dir=process.cwd(), lib=s=>require(dir+'/tools/'+s)
const {passBoot}=lib('boot/pass-boot'),{prepareVeteran}=lib('playbot/lib/seeds')
const {chromium}=lib('node_modules/playwright')
const server=http.createServer((req,res)=>{
 let f=path.resolve(dir,'.'+decodeURIComponent(req.url.split('?')[0]))
 if(f.endsWith('/game-system.compiled.js')) console.log('本体のHTTP要求',req.method)
 if(f===path.join(dir,'monster-hero')) f+='/index.html'
 if(!f.startsWith(dir+'/monster-hero/')||!fs.existsSync(f)){res.writeHead(404);return res.end()}
 let s=fs.statSync(f)
 if(s.isDirectory()) {f+='/index.html';s=fs.statSync(f)}
 let ext=f.split('.').pop()
 res.writeHead(200,{'Content-Length':s.size,'Content-Type':({html:'text/html; charset=utf-8',js:'text/javascript',css:'text/css',json:'application/json',webp:'image/webp',png:'image/png',jpg:'image/jpeg',svg:'image/svg+xml',mp3:'audio/mpeg',m4a:'audio/mp4',ogg:'audio/ogg',woff2:'font/woff2',mp4:'video/mp4'})[ext]||'application/octet-stream','Cache-Control':'public,max-age=600'})
 fs.createReadStream(f).pipe(res)
})
const home=()=>{
 const b=document.querySelector('button[aria-label="モンヒロビート"]')
 if(!b||b.disabled||document.querySelector('.mhb,[data-boot-door-opening],#loading'))return false
 const r=b.getBoundingClientRect()
 return !!(r.width&&b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)))
}
const view=()=>({t:performance.now(),txt:document.body.innerText.slice(0,250),buttons:Array.from(document.querySelectorAll('button')).filter(b=>b.offsetWidth).map(b=>b.ariaLabel||b.innerText.slice(0,14)).slice(0,26)})
const sleep=t=>new Promise(r=>setTimeout(r,t))
async function run(browser,w,rate,mode){
 const page=await browser.newPage({viewport:{width:w,height:w===390?844:390},serviceWorkers:'block',timezoneId:'Asia/Tokyo',locale:'ja-JP',hasTouch:true,isMobile:true})
 const c=await page.context().newCDPSession(page)
 await c.send('Emulation.setCPUThrottlingRate',{rate})
 await prepareVeteran({page,BOT_NAME:'計測'})
 await page.addInitScript(lib('boot/quiet-boot-seed').quietBootSeed())
 await page.addInitScript(()=>{
  localStorage.setItem('mh_monsuc_beta_v1',JSON.stringify({v:1,seen:{open:1}}))
  localStorage.setItem('mh_assistant_life_guide_seen_v1','true')
  performance.setResourceTimingBufferSize(3000)
 })
 page.on('pageerror',e=>console.log('ERR',e.message.slice(0,130)))
 page.setDefaultTimeout(12000)
 try{
 const data={w,rate,mode,points:{},stages:{},errors:[]}
 page.on('pageerror',e=>data.errors.push(e.message.slice(0,120)))
 await page.addInitScript(observe)
 const finish=mode==='full'?await profiler(page,c):null
 const perf=async()=>await page.evaluate(()=>performance.now())
 async function sample(k){
   const before=await page.evaluate(()=>probe.snapshot())
   await sleep(750)
   const after=await page.evaluate(()=>probe.snapshot())
   data.stages['GC'+k]=await perf()
   await c.send('HeapProfiler.collectGarbage')
   const heap=await c.send('Runtime.getHeapUsage')
   const dom=await c.send('Memory.getDOMCounters')
   data.points[k]={before,after,heap,dom,held:await page.evaluate(()=>MEM_HELD.list()),audio:await page.evaluate(()=>Audio_.diagnose())}
 }
 await page.goto('http://127.0.0.1:8765/monster-hero/',{waitUntil:'commit'})
 await passBoot(page,{timeout:30000})
 await page.waitForFunction(home)
 data.ready=await perf()
 data.stages.home=data.ready
 data.steps=await page.evaluate(()=>probe.steps)
 await sleep(mode==='boot'?1450:400)
 data.resources=await page.evaluate(()=>[...performance.getEntriesByType('navigation'),...performance.getEntriesByType('resource')].filter(e=>e.name.startsWith(location.origin)).map(e=>[new URL(e.name).pathname.slice(14)||'index.html',e.transferSize,e.encodedBodySize,e.startTime,e.responseEnd,e.initiatorType]))
 if(mode==='full'||mode==='walk')await sample('home')
 if(mode==='full'||mode==='walk'){
 for(let [k,name,sel] of [['beat','モンヒロビート','button[aria-label^="ソロライブ"]'],['success','モンヒロサクセス','[data-msx-view="home"]'],['life','助手ライフ','[data-assistant-life-close]'],['card','MFバトルカード','[data-card-top]']]){
  data.stages[k]=await perf()
  await page.locator('button[aria-label^="'+name+'"]').first().click()
  await page.locator(sel).first().waitFor()
  data[k]=await perf()
  await sleep(400)
  await sample(k)
  data.stages[k+'Back']=await perf()
  if(k==='success'&&w===844){data.portraitHint=await page.locator('[data-msx-portrait-only]').first().isVisible();await page.locator('button.bk[data-mh-back]').first().evaluate(b=>b.click())}
  else if(k==='life')await page.locator(sel).first().click()
  else await page.getByRole('button',{name:/^(← HOMEへ戻る|戻る|もどる|HOMEへ|ホームへ|HOME|←|トップへ戻る|HOMEへ戻る|ホームへ戻る)$/}).first().click()
  await page.waitForFunction(home)
  data[k+'Back']=await perf()
  await sleep(400)
  await sample(k+'Back')
 }}
 if(finish)data.trace=await finish()
 return data
 }catch(e){console.log(String(e).slice(0,500),await page.evaluate(view));throw e}finally{await page.close()}
}
const [prefix='base',mode='full',count='3',width='0',rate='0']=process.argv.slice(2)
server.listen(8765,'127.0.0.1',async()=>{
 let browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
 try{
 for(let i=1;i<=+count;i++)for(let w of +width?[+width]:[390,844])for(let r of +rate?[+rate]:[1,4]){
  const f='../raw/'+[prefix,w,r,i].join('-')+'.json'
  if(fs.existsSync(f))continue
  console.log(new Date(),f)
  try{
   let x=await run(browser,w,r,mode)
   console.log(x.ready,x.steps,x.errors)
   fs.writeFileSync(f,JSON.stringify(x))
  }catch(e){process.exitCode=1;console.error(String(e).slice(0,200));break}
 }
 }finally{await browser.close();server.close()}
})

```

## table.py

```python
import json,sys,os,statistics,collections,glob
from statistics import median as med
def read(prefix,w,r):
 a=[json.load(open(f)) for f in sorted(glob.glob(f'raw/{prefix}-{w}-{r}-*.json'))]
 return a
def resources(run):
 d=collections.defaultdict(lambda:[0,0,0,0,0])
 for f,t,b,s,e,kind in run['resources']:
  if e>run['ready'] or not e: continue
  z=d[f]
  z[0]+=b if t else 0
  z[1]+=e-s
  z[2]+=int(t>0)
  z[3]+=1
  z[4]=max(z[4],e)
 return d
def metric(run):
 d=resources(run)
 return [round(run['ready']),round(sum(z[0] for z in d.values())/1024),sum(z[2] for z in d.values()),len(d)]
def mid(xs):return [med(v) for v in zip(*xs)]
cases=[(w,r) for w in (390,844) for r in (1,4)]

```

## spec.py

```python
from table import *
import csv,re,pathlib
P=pathlib.Path('report')
P.mkdir(exist_ok=True)
files=[]
def csvout(name,h):
 f=(P/name).open('w',encoding='utf-8-sig')
 files.append(f)
 writer=csv.writer(f,lineterminator='\n')
 writer.writerow(h.split())
 return writer.writerow
def grp(f):
 if f.endswith('.js'):return 'データ' if f.startswith('data/') else 'スクリプト'
 if f.lower().endswith(('.ogg','.m4a','.wav','.mp3','.aac')):return '音'
 if f.lower().endswith(('.png','.jpg','.jpeg','.webp','.gif','.svg','.avif','.ico')):return '絵'
 return 'その他'
def metrics(x):
 d=resources(x)
 gs=d['game-system.compiled.js']
 ptr=[t for t,k,n in x['steps'] if k=='pointerdown']
 return [round(x['ready']),sum(z[0] for z in d.values()),sum(z[2] for z in d.values()),gs[0],gs[2],*[sum(z[0] for f,z in d.items() if grp(f)==kind) for kind in ['スクリプト','データ','絵','音','その他']],*[round(t) for t in ptr[:2]]]
def resourceRows(xs):
 ds=[resources(x)for x in xs]
 out=[]
 for f in set().union(*ds):
  rows=[d.get(f,[0]*5) for d in ds]
  out.append([grp(f),f,*[round(q,1) for q in mid(rows)],sum(r[0]>0 for r in rows)])
 return sorted(out,key=lambda y:(-y[2],y[1]))
def memory(x,k):
 y=x['points'][k]
 held=lambda key:round(sum(z['mb'] for z in y['held'] if z['name'].startswith(key)),1)
 d=y['dom']; h=y['heap']
 active=sum(a['n']>next((b['n'] for b in y['before']['runs'] if b['at']==a['at'] and b['site']==a['site']),0)for a in y['after']['runs'])
 return [round(h['usedSize']/1048576,2),round((h['usedSize']-x['points']['home']['heap']['usedSize'])/1048576,2),held('握る絵'),held('音・'),held('音・効果音'),d['nodes'],d['jsEventListeners'],len(y['after']['runs']),active,len(y['after']['animations']),round(y['after']['t']-y['before']['t'])]
def timer(x,k):
 y=x['points'][k]
 return {int(re.search(r'compiled.js:(\d+)',e['site'])[1]):[e['ms'],e['n']] for e in y['after']['runs'] if 'compiled.js:' in e['site']}
labels={'home':'HOME','beat':'ビート','success':'サクセス','life':'助手ライフ','card':'MFバトルカード'}
labels.update({k+'Back':v+'→HOME'for k,v in list(labels.items())if k!='home'})
labels['boot']='HOME起動'
def name(k):
 return labels.get(k,k)
def heavy(x):
 stages=list(x['stages'].items())
 res=collections.defaultdict(lambda:(0,0))
 for a,b,ev in x['trace']['frames']:
  if any(k.startswith('GC') and a<ts<=b for k,ts in stages):continue
  for d,n,t in ev:
   if not n.startswith(('EvaluateScript ','FunctionCall ','Layout','PrePaint','Paint','UpdateLayoutTree','Decode Image','v8.compile')):continue
   if n.startswith('FunctionCall ') and '.js ' not in n:continue
   stage=next((k for k,ts in reversed(stages) if ts<=t),'boot')
   if stage.startswith('GC'):continue
   key=(stage,n)
   res[key]=max(res[key],(d,b-a))
 return res
def top10(xs,stage=None):
 samples=[heavy(x)for x in xs]
 out=[]
 for k in set.intersection(*(set(s) for s in samples)):
  if stage and k[0]!=stage:continue
  rows=[s[k]for s in samples]
  out.append([*k,*[round(q,1)for q in mid(rows)],*[round(row[0],1)for row in rows]])
 return sorted(out,key=lambda r:(-r[2],r[0],r[1]))[:10]
def cond(w,r):return ('縦' if w==390 else '横')+('通常' if r==1 else '¼')
def allcsv():
 runs=csvout('runs.csv','版 条件 回 HOME操作可ms 本文B 実受信件数 本体B 本体受信回数 スクリプトB データB 絵B 音B その他B 初回押下ms 開始押下ms 操作可1秒後までの絵B')
 res=csvout('resources.csv','条件 分類 パス 本文B 所要ms合計 実受信回数 完了件数 最終完了ms 受信した試行数')
 mem=csvout('memory.csv','条件 区間 回 JS使用MiB HOME差MiB 保持絵推計MiB 保持音推計MiB 内効果音MiB DOM数 リスナー数 interval登録数 観測中発火した登録数 動作中animation数 観測窓ms')
 timers=csvout('intervals.csv','条件 区間 基準版compiled行 指定間隔ms 観測中の発火数中央値 登録が残った試行数 同じ行の登録数中央値')
 long=csvout('frames.csv','条件 順位 区間 イベントと位置 処理ms中央値 コマ間隔ms中央値 処理ms1 処理ms2 処理ms3')
 screen=csvout('frames-by-screen.csv','条件 区間 順位 イベントと位置 処理ms中央値 コマ間隔ms中央値 処理ms1 処理ms2 処理ms3')
 for w,r in cases:
  key=cond(w,r)
  for p in ('v0','v1','v2','v3','base'):
   xs=read(p,w,r)
   if len(xs)!=3:continue
   assert not any(x['errors']for x in xs)
   for j,x in enumerate(xs):
    runs([p,key,j+1,*metrics(x),metrics(dict(x,ready=x['ready']+1000))[7] if p!='base' else ''])
   if p=='v0':
    for row in resourceRows(xs):res([key,*row])
   if p!='base':continue
   for k in xs[0]['points']:
    rows=[memory(x,k) for x in xs]
    for i,row in enumerate(rows):mem([key,name(k),i+1,*row])
    mem([key,name(k),'中央値',*mid(rows)])
    ats=set().union(*(set(timer(x,k))for x in xs))
    for line in sorted(ats):
     def ticks(x):
      p=x['points'][k]
      counts=[]
      for a in p['after']['runs']:
       if ('compiled.js:'+str(line)+':') in a['site']:
        counts.append(a['n']-next((b['n']for b in p['before']['runs'] if a['site']==b['site']and a['at']==b['at']),0))
      return counts
     timers([key,name(k),line,next(timer(x,k)[line][0] for x in xs if line in timer(x,k)),med(sum(ticks(x))for x in xs),sum(line in timer(x,k)for x in xs),med(len(ticks(x))for x in xs)])
   for j,(k,n,*vals) in enumerate(top10(xs)):long([key,j+1,name(k),n,*vals])
   for stage in ['boot',*xs[0]['points']]:
    for j,(k,n,*vals) in enumerate(top10(xs,stage)):screen([key,name(k),j+1,n,*vals])
 for f in files:f.close()
if __name__=='__main__':allcsv()

```
