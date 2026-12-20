'use strict';
// 画面の効果音の値を切り替える。保存の書き換えはしない。
module.exports=async({page,dir,fs,path,check,errors,W,H})=>{
 const result=await page.evaluate(async()=>{
  const tones=[54,30,100,20,54,100],trace=[],save=()=>localStorage.getItem('mh_se_volume'),before=save();
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const se='audio/se-xmas-bell-toll-omen.mp3';
  const bell=()=>Audio_.fgPlaySeFile(se,{db:-9,bqStory:true}),front=()=>Audio_.nvSynthOut('bqSe');
  const sample=async(kind,ms=660)=>{
    const xs=[],t0=performance.now();
    do{ xs.push(['bqSe','bqAmb','se','amb'].map(k=>Audio_.nvMeter(k)||0));await wait(40) }while(performance.now()-t0<ms);
    const peak=xs[0].map((_,i)=>Math.max(...xs.map(x=>x[i])));
    const row={kind,enabled:Audio_.isEnabled(),setting:Audio_.uiSeVolume(),peak,ticks:xs.length};
    trace.push(row);return row;
  };
  await Audio_.nvAmbient('bq0Room');await wait(2100);
  for(const v of tones){
    Audio_.setUiSeVolume(v);await wait(340);
    const c=await bell();await sample('鳴り始め',980);
    Audio_.setUiSeVolume(0);await wait(340);await sample('鳴っている途中に0');c?.stop(0);
    const silenced=await bell(),glass=await front();await Audio_.fgSe.nvRustle({bqStory:true});
    const r=await sample('音量0のまま次の音を指示');r.blocked=!silenced&&!glass;silenced?.stop(0);
  }
  Audio_.setUiSeVolume(54);await wait(330);
  const c=await bell();await sample('全体消音の直前',900);
  await Audio_.setEnabled(false);await wait(450);await sample('全体消音中');
  c?.stop(0);await Audio_.setEnabled(true);await wait(1800);await sample('全体消音を解除');
  await Audio_.nvAmbient('none');await wait(300);await sample('部屋を出る');
  return {tones,before,after:save(),trace};
 });
 fs.writeFileSync(path.join(dir,'limits.json'),JSON.stringify({W,H,result,errors},null,1)+'\n');
 const xs=result.trace;
 check('目盛りを6回切り替え、毎回効果音と環境音が出ている',result.tones.every((v,i)=>xs[3*i].setting===v&&xs[3*i].peak[0]>0&&xs[3*i].peak[1]>0));
 check('途中で0にすると毎回すべて0',result.tones.every((_,i)=>xs[3*i+1].setting===0&&xs[3*i+1].peak.every(a=>a===0)));
 check('0で次の音を指示しても再生しない',result.tones.every((_,i)=>xs[3*i+2].blocked&&xs[3*i+2].peak.every(a=>a===0)));
 check('全体消音で鐘と風が止まり、解除後は風だけ再開。退出で止まる',xs.at(-4).peak[0]>0&&xs.at(-3).peak.every(a=>a===0)&&xs.at(-2).peak[1]>0&&xs.at(-2).peak[0]===0&&xs.at(-1).peak.every(a=>a===0));
 check('戦闘用の出力、保存値、例外',xs.every(x=>x.peak[2]===0&&x.peak[3]===0)&&result.before===result.after&&errors.length===0);
};
