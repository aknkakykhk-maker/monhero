// 開始、ポーズ、再開、結果と連続演奏。計時と画像の読み戻しは別にする。
// node tools/mode/beat-light-scenes.js 出力先 基準ルート 比較ルート
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {open,mount,probe,advance,bot,capture,lifetime,launch,hash}=require('./beat-light');
const {STEP_INIT}=require('./lib/rhythm-play-session');

async function play(browser,root,out,w,h){
  const player=await open(browser,root,w,h);
  const {context,page,errors}=player;
  try{
    player.cdp=await context.newCDPSession(page);
    await page.evaluate(probe);
    await page.evaluate(STEP_INIT);
    const data={};
    async function shot(key){
      const photo=await capture(player,out,key);
      const memory=await lifetime(player);
      const state=await page.evaluate(()=>{
        const hooks=window.__mhTestHooks;
        const run=hooks.__mhPerfRun();
        return {paused:run.paused,counts:run.counts,combo:run.maxCombo,
          time:Math.round(run.audio.songTimeMs()),score:window.beatResult?.score,
          results:hooks.rhythmNoteResults()};
      });
      state.results=hash(JSON.stringify(state.results));
      data[key]={photo,memory,state};
      assert.deepEqual(errors,[]);
      console.error(w,key,state.time,memory.px,memory.resources.deleted,memory.renderer);
    }
    const full=!!process.env.LONG;
    const count=full?3:1;
    for(let j=0;j<count;j++){
      if(j){
        await page.evaluate(async()=>{
          const v=window.__mhStep;
          window.beatRoot.render(null);
          for(let i=0;i<5;i++)await v.frame(100);
          window.playing=false;
          window.beatResult=null;
          window.__botRect=null;
          window.__mhStep.seed=12345;
        });
      }
      const cfg={id:'almagest',diff:'HELL',style:'ECLIPSE',view:true,preset:full?'STANDARD':'FULL'};
      const info=await mount(page,cfg);
      await page.evaluate(async()=>{
        const v=window.__mhStep;
        for(let i=0;i<45&&!window.playing;i++){
          await v.frame(250);
          v.song=0;
          await new Promise(v.real.raf);
        }
        if(!window.playing)throw Error('演奏が始まりません');
      });
      await bot(page);
      await advance(page,12);
      await shot(j+'-start');
      if(!full){
        await advance(page,120);
        const t=await page.evaluate(async()=>{
          const v=window.__mhStep;
          document.querySelector('[data-rhythm-pause]').click();
          await v.frame(0);await v.frame(0);
          if(!window.__mhTestHooks.__mhPerfRun().paused)throw Error('一時停止できません');
          return v.song;
        });
        await shot(j+'-pause');
        await page.evaluate(async()=>{
          const v=window.__mhStep,t=v.song;
          document.querySelector('[data-rhythm-pause-resume]').click();
          for(let i=0;i<30&&window.__mhTestHooks.__mhPerfRun().paused;i++){
            v.song=t-250;
            await v.frame(250);
          }
          if(window.__mhTestHooks.__mhPerfRun().paused)throw Error('再開できません');
        });
        await advance(page,12);
        await shot(j+'-resume');
        assert.equal(data[j+'-resume'].state.time,Math.round(t+200));
        await page.evaluate(end=>{
          const r=window.__mhTestHooks.__mhPerfRun(),v=window.__mhStep;
          v.song=end-900;
          r.notes.forEach(n=>{if(n.timeMs<v.song){n.done=true;n._rhythmCanvasSettled=true;}});
          r._stageNoteIndex=r.notes.findIndex(n=>!n.done);
          if(r._stageNoteIndex<0)r._stageNoteIndex=r.notes.length;
        },info.durationMs);
      }else{
        for(let sec=0;sec<Math.floor(info.durationMs/1000)-1;sec++){
          await advance(page,60);
          if(sec===51||sec===92)await shot(j+'-'+sec);
        }
      }
      await advance(page,120);
      await page.evaluate(async()=>{
        const v=window.__mhStep;
        for(let i=0;i<36;i++){await v.frame(250);if(i%6===0)await new Promise(v.real.raf);}
        if(!document.querySelector('[data-rhythm-result-actions]'))throw Error('結果に到達していません '+document.body.innerText.slice(0,100));
      });
      await shot(j+'-result');
      assert(!data[j+'-result'].memory.active);
    }
    fs.writeFileSync(path.join(out,'scenes.json'),JSON.stringify(data,null,2)+'\n');
    return data;
  }finally{await context.close();}
}
(async()=>{
  const [out,...roots]=process.argv.slice(2);
  assert(out&&roots.length);
  const browser=await launch();
  try{
    for(const size of (process.env.SIZES||'390x844,844x390,320x568').split(',')){
      const [w,h]=size.split('x').map(Number);
      for(let i=0;i<Number(process.env.REPEAT||1);i++){
        const pair=[];
        for(const k of roots.keys()){
          const n=i%2?roots.length-1-k:k;
          pair[n]=await play(browser,roots[n],path.join(out,size+'-'+i+'-'+n),w,h);
        }
        for(const key of Object.keys(pair[0])){
          assert.deepEqual(pair[0][key].state,pair.at(-1)[key].state,'判定差 '+key);
          assert.deepEqual(pair[0][key].photo,pair.at(-1)[key].photo,'画素差 '+key);
        }
      }
    }
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
