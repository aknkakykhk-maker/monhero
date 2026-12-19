'use strict';
// 読み取るのは main のソース3つと隣の差分だけ。追加の依存、実機、通信、DB、ゲームの保存領域は不要。
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict'), vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(process.argv[2]||'.','monster-hero',name),'utf8');
const play=read('src/parts/30-rhythm-play.jsx'), core=read('src/parts/10-core.jsx'), data=read('data/rhythm-mode.js');
const patch=fs.readFileSync(path.join(__dirname,'life.patch'),'utf8');
const lines=play.split('\n');
let n=0;
for(const chunk of patch.trimEnd().split(/^@@ /m).slice(1)){
  const [header,...edits]=chunk.split('\n');
  const [,a,b,c,d]=header.match(/^-(\d+),(\d+) \+(\d+),(\d+) @@/).map(Number);
  if(edits.at(-1)==='')edits.pop();
  const before=edits.filter(x=>x[0]!=='+').map(x=>x.slice(1)),after=edits.filter(x=>x[0]!=='-').map(x=>x.slice(1));
  assert.equal(c,a+n);assert.equal(before.length,b);assert.equal(after.length,d);
  assert.deepEqual(lines.slice(c-1,c-1+b),before,'main の該当箇所が異なる');
  lines.splice(c-1,b,...after);n+=d-b;
}
assert(n>0);
const variant=lines.join('\n');
const get=(s,re)=>{const m=s.match(re);assert(m,String(re));return m[0]};
const size=get(data,/const rhythmJsonbSizeEstimate=value=>\{[\s\S]*?const rhythmTouchDiagFitStats=[\s\S]*?\n\};/);
const trail=get(core,/const MH_SCREEN_TRAIL_KEY=[\s\S]*?\n\}\)\(\);/);
const readRecord=s=>get(s,/const rhythmTouchDiagRecord=[\s\S]*?\n\};/);
const record=readRecord(variant);
assert.equal(record.replace('    diag=rhythmLifeForPost(diag);\n',''),readRecord(play));
assert(variant.includes('if(touchDiag)void rhythmTouchDiagRecord(touchDiag);'));
assert(variant.includes('if(run._touchLife)rhythmLifeFrame(run._touchLife,frameNowMs);'));
assert(variant.includes('if(touchDiag)rhythmLifeRemember(touchDiag,run,dungeonRef.current);'));
assert(variant.includes('return rhythmLifeObserve(()=>runRef.current,window,document);'));
assert(variant.includes('if(!debugPlay&&!tutorial&&!calibrating&&typeof document!==\'undefined\')rhythmLifeBegin(runRef.current,document);'));
const mockTarget=()=>{
  const listeners=new Map();
  return {
    addEventListener:(k,f)=>{assert(!listeners.has(k));listeners.set(k,f)},
    removeEventListener:(k,f)=>{assert.equal(listeners.get(k),f);listeners.delete(k)},
    count:()=>listeners.size,
    fire(type,target=this){listeners.get(type)?.({type,target,message:'DO_NOT_RECORD',reason:'DO_NOT_RECORD'})}
  };
};
const clone=obj=>JSON.parse(JSON.stringify(obj));
function make(s,after){
  const saved=[],sent=[],ticks={now:0};
  const context={Date:{now:()=>ticks.now},setTimeout:()=>1,
    storeGet:async()=>Array.from({length:20},(_,i)=>({i})),
    storeSet:async(k,v)=>saved.push(clone({k,v})),
    RHYTHM_DEMO_SONG_IDS:['demo'],rhythmPlayLogDeviceKey:async()=>'fake',
    sbSendRhythmTouchDiag:async row=>{sent.push(clone(row));return true}};
  const snippet=[get(s,/const RHYTHM_TOUCH_DIAG_KEY=[^\n]*\n[^\n]*\n[^\n]*/),size,trail,
    after?get(s,/const rhythmLifeBegin=[\s\S]*?const rhythmLifeForPost=[\s\S]*?\n\};/):'',
    readRecord(s),
    'this.api={est:rhythmJsonbSizeEstimate,record:rhythmTouchDiagRecord,trail:MH_SCREEN_TRAIL,'+
      (after?'begin:rhythmLifeBegin,frame:rhythmLifeFrame,observe:rhythmLifeObserve,layout:rhythmLifeLayout,remember:rhythmLifeRemember':'')+'};'].join('\n');
  vm.runInNewContext(snippet,context,{timeout:1000});
  return {...context.api,saved,sent,ticks};
}
async function main(){
  const before=make(play,false),after=make(variant,true),win=mockTarget(),doc=mockTarget();
  doc.visibilityState='visible';
  let run={};
  const off=after.observe(()=>run,win,doc);
  assert.equal(win.count(),4);assert.equal(doc.count(),1);
  after.begin(run,doc);
  const frame=t=>after.frame(run._touchLife,t);
  const vis=v=>{doc.visibilityState=v;doc.fire('visibilitychange')};
  after.trail.push('play','start:demo');
  frame(0);frame(999);frame(1999);frame(3500);
  vis('hidden');frame(6000);vis('visible');frame(9500);
  win.fire('pagehide');frame(10900);win.fire('pageshow');frame(13000);
  after.layout(run,false,false);after.layout(run,false,true);
  run.paused=true;after.layout(run,true,false);win.fire('error');win.fire('unhandledrejection');
  run.paused=false;after.begin(run,doc);frame(16000);
  win.fire('error',{});win.fire('error');win.fire('unhandledrejection');
  run.finished=true;win.fire('error');win.fire('unhandledrejection');win.fire('pagehide');
  assert.equal(after.saved.length+after.sent.length,0);
  console.log('OK: 演奏中の停止・背景・例外だけでは保存0回、送信0回。終了処理に進めなければここまで。');
  after.ticks.now=before.ticks.now=17540;
  const example=()=>({platform:'ios',standalone:true,song_id:'demo',difficulty:'EASY',note_count:100,
    stats:{inputs:100,mon:[{i:1}],frame:{n:123},scr:clone(after.trail.compact(after.trail.sinceLast('play','start')))}});
  const sample=example(),original=clone(sample);
  after.remember(sample,run,{quest:{}});
  await before.record(sample);await after.record(sample);
  assert.deepEqual(after.saved,before.saved);assert.deepEqual(sample,original);
  assert.equal(after.saved[0].k,'mh_rhythm_touch_diag_v1');assert.equal(after.saved[0].v.length,20);
  const row=after.sent[0],old=before.sent[0],copy=clone(row),line=copy.stats.scr.pop();
  assert.equal(line,'17.5:life1:g2,m1501,h1,p1,e1,u1,r1,q2');
  assert.deepEqual(copy,old);
  assert(!JSON.stringify(row).includes('DO_NOT_RECORD'));
  console.log('OK: '+line+'  999ms除外、1000ms以上2回。背景・pagehide・ポーズをまたぐ空白は除外。');
  console.log('OK: 保存キー・直近20件・保存内容一致。送信先の代役が受け取った列・既存の値も一致。');
  console.log('模擬 stats の JSONB 見積もり '+after.est(old.stats)+' → '+after.est(row.stats)+' B。JSON の差 '+(Buffer.byteLength(JSON.stringify(row))-Buffer.byteLength(JSON.stringify(old)))+' B。');
  const unchanged=async(d,doRemember=true)=>{
    if(doRemember)after.remember(d,run);
    const start=after.sent.length,previous=before.sent.length;
    await before.record(d);await after.record(d);
    assert.deepEqual(after.sent.slice(start),before.sent.slice(previous));
    assert.deepEqual(after.saved.at(-1),before.saved.at(-1));
  };
  await unchanged(example(),false);
  await unchanged({...example(),stats:{kind:'report'}});
  await unchanged({...example(),stats:{kind:'stray'}});
  const count=after.sent.length;
  await unchanged({...example(),song_id:'private'});assert.equal(after.sent.length,count);
  const edge=example();edge.stats.pad='';
  while(after.est(edge.stats)<7600)edge.stats.pad+='x'.repeat(7600-after.est(edge.stats));
  assert.equal(after.est(edge.stats),7600);await unchanged(edge);
  assert(!after.sent.at(-1).stats.trim);
  edge.stats.pad+='x'.repeat(64);await unchanged(edge);
  console.log('OK: 既存の直接呼出、報告、公開外は既存通り。7600 B では追加を断念、超過時も元と同じ項目を残す。');
  run={};after.begin(run,doc);
  const fresh=example();after.remember(fresh,run);await after.record(fresh);
  assert.match(after.sent.at(-1).stats.scr.at(-1),/:life1:g0,m0,h0,p0,e0,u0,r0,q0$/);
  for(let t=0;t<=110;t++){frame(t*70000);win.fire('error')}
  const capped=example();after.remember(capped,run,{});await after.record(capped);
  assert.match(after.sent.at(-1).stats.scr.at(-1),/:life1:g99,m60000,h0,p0,e99,u0,r0,q1$/);
  off();assert.equal(win.count()+doc.count(),0);
  for(let i=0;i<6;i++)after.trail.push('gl','x'.repeat(80));
  const full=example();assert(full.stats.scr.length<10);
  assert(full.stats.scr.join('').length+line.length>400);await unchanged(full);
  after.trail.push('play','start:demo');
  for(let i=0;i<9;i++)after.trail.push('vis','visible');
  const ten=example();assert.equal(ten.stats.scr.length,10);await unchanged(ten);
  for(let i=0;i<22;i++)after.trail.push('vis','hidden');
  const gone=example();assert.equal(gone.stats.scr.length,0);await unchanged(gone);
  console.log('OK: 向きの変化1回・区分3種類。次曲でゼロに戻る。上限99回・60000ms、監視解除、400文字・10件の上限、開始記録の消失を確認。');
  console.log('通信なし。既存の保存・送信関数はメモリ内の代役のみ。');
}
main().catch(err=>{console.error(err);process.exitCode=1});
