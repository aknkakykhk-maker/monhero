// Reproduce from a clean checkout. The deterministic clock is not a frame-rate benchmark.
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const base=fs.readFileSync('monster-hero/src/parts/30-rhythm-play.jsx','utf8'),trial=require('./variant.cjs')(base);
const hunk=fs.readFileSync(__dirname+'/number.patch','utf8').trimEnd().split('\n').slice(3);
const text=prefix=>hunk.filter(l=>l.startsWith(prefix)||l.startsWith(' ')).map(l=>l.slice(1)).join('\n');
assert(base.replace(text('-'),text('+'))===trial,'Trial differs from number.patch');
const extract=(s,name)=>s.split('\n').find(line=>line.startsWith('const '+name+'='));
function replay(src,score,prev,skipAt=Infinity) {
  const start=src.indexOf('const valueAt=(item,t)=>',src.indexOf('const resultCountIdRaw='));
  assert(start>0);
  const draw=src.slice(start,src.indexOf('const finish=',start));
  const env={};
  vm.runInNewContext(['RHYTHM_RESULT_COUNT','rhythmCountEase','rhythmCountEaseSoft','rhythmBestDiffText'].map(name=>extract(src,name)).join('\n')+
    ';this.T=RHYTHM_RESULT_COUNT;this.ease=rhythmCountEase;this.soft=rhythmCountEaseSoft;this.rhythmBestDiffText=rhythmBestDiffText;',env);
  const T=env.T;
  const ops={numberEvaluations:0,changedTexts:0,reachedWrites:0};
  function element(value=''){return {get textContent(){return value},set textContent(text){value=text;ops.changedTexts++}};}
  function item(to,at,ms,plain=true) {
    const ease=plain?env.soft:env.ease;
    return {el:element(plain?String(to):to.toLocaleString()),to,at,ms,plain,ease(t){ops.numberEvaluations++;return ease(t)}};
  }
  let reached=score>=prev?'1':'0',record=false;
  const diff=prev?Object.assign(element(env.rhythmBestDiffText(score,prev)),{dataset:{get reached(){return reached},set reached(x){reached=x;ops.reachedWrites++}}}):null;
  const fill=prev?{style:{}}:null;
  const items=[item(score,T.scoreAt,T.scoreMs,false),...[31,60,27,15,10,4,0].map((v,i)=>item(v,T.rowAt+i*T.rowStep,T.rowMs)),item(66,T.comboAt,T.comboMs)];
  Object.assign(env,{items,prev,score,fill,diff,gaugeMax:Math.max(1,Math.max(score,prev)*1.004),wait:score>prev?{removeAttribute(){record=true}}:null});
  vm.runInNewContext('let over=false;'+draw+'\nthis.paint=draw;',env);
  const log=[];
  function frame(t){
    env.paint(t);
    log.push([t,items.map(i=>i.el.textContent),fill?.style.transform,diff?.textContent,reached,record]);
  }
  frame(0);
  for(let i=0;i<=Math.round(T.endAt*60/1000)&&i*1000/60<=skipAt;i++){
    // Restore the pre-animation React value while the displayed slot is fixed.
    if(i===5||i===183)items[1].el.textContent='changed';
    frame(i*1000/60);
  }
  frame(1e9);
  assert.equal(log.at(-1)[1][0],score.toLocaleString());
  return {log,ops};
}
for(const [score,prev,skip] of [[923456,800000],[710000,780000],[780000,780000],[835000,0],[0,0],[923456,800000,70],[835000,0,1500]]){
  const a=replay(base,score,prev,skip),b=replay(trial,score,prev,skip);
  assert.deepEqual(b.log,a.log);assert.equal(a.ops.changedTexts,b.ops.changedTexts);
  assert(b.ops.numberEvaluations<a.ops.numberEvaluations);
  if(prev)assert(b.ops.reachedWrites<a.ops.reachedWrites);
  console.log(JSON.stringify({score,prev,skip,steps:a.log.length,before:a.ops,after:b.ops}));
}
console.log('All compared numbers, best-score label, fill, reached and record state match.');
