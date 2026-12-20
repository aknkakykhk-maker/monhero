'use strict';
// 同じモンヒロビート画面の上で、第0章の場面を切り替える。第1〜6章は回想の画面が使う関数で開く。
module.exports=async({page,dir,fs,path,check,errors,W,H})=>{
 const base=await page.evaluate(()=>{
  const pro=BEAT_QUEST_STORY_PROLOGUE_ID;
  const script=beatQuestLiveStoryOf(pro).script;
  // 試験用のページ内に限って第6章まで読めるようにする。本体の公開範囲と保存値を変更しない。
  const trialLimit=beatQuestLastChapter();
  window.__mhBeatQuestAllChapters=true;
  const memories=[];
  for(let c=1;c<=6;c++)for(let ep=1;ep<=10;ep++)for(const part of ['start','end']){
   const id='bq_ch'+c+'_ep'+ep+'_'+part;
   const rows=beatQuestLiveStoryOf(id)?.script??[];
   rows.forEach((l,step)=>{if(l.bq0Se?.length)memories.push({id,step,cue:l.bq0Se,holdMs:l.holdMs||0})});
  }
  return {pro,trialLimit,first:script.findIndex(x=>x.fxText?.startsWith('第0章')),memories,stored:localStorage.getItem('mh_se_volume'),setting:Audio_.uiSeVolume(),quiet:Audio_.isBackgroundSeQuiet()};
 });
 const trace=[],file=path.join(dir,'routes.json');
 const write=()=>fs.writeFileSync(file,JSON.stringify({W,H,base,trace,errors},null,1)+'\n');write();
 check('初期値と第1〜6章の音の合図',base.setting===54&&base.memories.length>=2);
 const ns='[data-event-story]';
 const click=()=>page.evaluate(()=>document.querySelector('[data-story-buttons] button:last-child')?.click());
 const seek=async(id,k,restart=true)=>{
  if(restart)await page.evaluate(id=>window.mhBeatQuestPlayStory(id),id);
  await page.waitForFunction(id=>document.querySelector('[data-event-story]')?.dataset.eventStory===id,id,{timeout:4500});
  for(let i=0;i<115;i++){
   const step=await page.evaluate(()=>Number(document.querySelector('[data-event-story]')?.dataset.storyStep));
   if(step===k)return;
   if(step>k||!Number.isFinite(step))throw Error('飛び越し '+id+' #'+step+' / '+k);
   await click();await page.waitForTimeout(72);
  }
  throw Error('到達せず '+id+' #'+k);
 };
 const read=async(name,ms=1250)=>{
  const data=await page.evaluate(async ms=>{
   const link=Audio_.isEnabled()?await Audio_.nvSynthOut('bqSe'):null;
   const endpoint=()=>link?[link.ctx.currentTime,link.out.gain?.value,link.ctx.state]:null;
   const started=endpoint(),output=[];
   const meters=['se','amb','bqSe','bqAmb'],start=performance.now(),samples=[];
   do{
     output.push(readOut().filter(x=>!x.main).map(v=>v.rms).reduce((a,b)=>Math.max(a,b),0));
     samples.push(meters.map(k=>Audio_.nvMeter(k)));
     await new Promise(r=>setTimeout(r,38));
   }while(performance.now()-start<ms);
   const max=rows=>Object.fromEntries(meters.map((k,i)=>[k,Math.max(...rows.map(row=>row[i]||0))]));
   const n=document.querySelector('[data-event-story]');
   return {started,ended: endpoint(),first:samples[0],last:samples.at(-1),count:samples.length,peakAtOutput:Math.max(...output),endAtOutput:Math.max(...output.slice(-4)),id:n?.dataset.eventStory,step:Number(n?.dataset.storyStep),setting:Audio_.uiSeVolume(),saved:localStorage.getItem('mh_se_volume'),se:Audio_.diagnose().seVolumePct,enabled:Audio_.isEnabled(),quiet:Audio_.isBackgroundSeQuiet(),ambient:Audio_.novelOutLevels().ambient.kind,peak:max(samples),end:max(samples.slice(-4))};
  },ms);
  trace.push({name,...data});write();console.log(name,data.id,data.step,data.peak);
  return data;
 };
 await page.evaluate(()=>Audio_.setBackgroundSeQuiet(true));
 await seek(base.pro,base.first+1,false);
 const early=await read('町と窓',3800);
 check('裏の戦闘音を止める印があるまま町の風と窓を出力',early.quiet&&early.peak.bqSe>0&&early.peak.bqAmb>0&&early.peak.se===0);
 const block=await page.evaluate(async()=>await Audio_.playSeFile('audio/se-xmas-door-creak.mp3')===null);
 check('戦闘用の同じファイルは再生を拒む',block);
 await page.evaluate(()=>Audio_.setUiSeVolume(0));await page.waitForTimeout(260);
 await seek(base.pro,base.first+5,false);
 const mute=await read('画面の効果音を0');
 check('超省エネと同じ音量0では、鐘と風がともに消える',mute.setting===0&&mute.peak.bqAmb===0&&mute.peak.bqSe===0);
 await page.evaluate(()=>Audio_.setUiSeVolume(54));await page.waitForTimeout(240);await click();await page.waitForTimeout(130);
 const on=await read('戻して戸をたたく');
 check('目盛りを戻すと戸と部屋の風が鳴る',on.setting===54&&on.peak.bqSe>0&&on.peak.bqAmb>0);
 await page.evaluate(async()=>{await Audio_.setEnabled(false);await Audio_.fgPlaySeFile('audio/se-xmas-door-creak.mp3',{bqStory:true})});
 const off=await read('全体の消音',790);
 check('全体の消音が効く',!off.enabled&&off.end.bqSe===0&&off.end.bqAmb===0);
 await page.evaluate(()=>Audio_.setEnabled(true));await page.waitForTimeout(650);
 const resume=await read('消音を解除',800);
 check('解除で環境音が戻る',resume.enabled&&resume.end.bqAmb>0);
 for(const x of base.memories){
   await seek(x.id,x.step);
   const a=await read(x.cue.join('・'),1590);
   check(x.id+' 表の回想だけ出力。前の部屋の風は止まる',a.peak.bqSe>0&&a.peak.se===0&&a.peak.amb===0&&a.end.bqAmb===0&&a.ambient==='none');
   if(x.holdMs)await page.waitForTimeout(Math.max(0,x.holdMs-1590+170));
   await seek(x.id,x.step+1,false);await page.waitForTimeout(160);
   const b=await read('次の行',700);
   check('次の行に回想の音を残さない',b.step!==x.step&&b.end.bqSe===0);
 }
 await seek(base.pro,base.first+1);
 await page.waitForTimeout(160);
 await page.evaluate(()=>document.querySelector('[data-story-buttons] button:first-child')?.click());await page.waitForTimeout(350);
 const skip=await read('窓と足音の間でスキップ',1250);
 check('スキップ後には第0章の足音と風が残らない',skip.end.bqAmb===0&&skip.end.bqSe===0&&skip.ambient==='none');
 await page.evaluate(q=>{Audio_.setBackgroundSeQuiet(q);delete window.__mhBeatQuestAllChapters},base.quiet);
 check('効果音の保存値は変わらず、通常の戦闘音と環境音は全て0',trace.every(t=>t.saved===base.stored&&t.se===0&&t.peak.se===0&&t.peak.amb===0));
 check('実行時エラー0件',errors.length===0);
};
