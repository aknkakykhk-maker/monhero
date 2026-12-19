#!/usr/bin/env node
// 手の流れを狙う配置(2026-10-21 社長「新しい譜面から流れを狙う」)の決まりを見張る。
//
//   node tools/mode/rhythm-chart-flow-check.js
//
// ① 既定は切: 指定も曲の一覧の flowPlacement も無ければ、--no-flow を付けたときと1バイトも同じ譜面になる(公開中の曲は作り直さない・⑩-2)
// ② --flow を付けると効く(同じ曲で譜面が変わり、流れの割合が下がらない)
// ③ 曲の一覧(rhythm-song-registry.json)で、流れの配置より前(Rev.31 以下)の曲に flowPlacement を書いていない(書くのは新曲だけ)
// ④ 数え方は rhythm-chart-flow-report.js と生成器で同じ区切り(半拍以内・1.6レーン・3.5レーン)
// ⑤ Rev.32 以上で作った曲(新曲)は flowPlacement:true を書いている(書き忘れると流れを狙わない譜面になっても止まらなかった・2026-12-03)
// ⑥ 公開中の新曲(flowPlacement:true)の EXPERT・MASTER は、流れの割合が下限以上・跳びの割合が上限以下
//    (社長の決めごと「新しい譜面は流れで押せる配置にする(例外はあってよい)」。それまでは点検の表に数字が出るだけだった)。
//    下限・上限は 2026-12-03 の公開中80曲の幅(流れ EXPERT 最小0.686・MASTER 最小0.768、跳び 最大0.074)から少し余裕をとった値。
//    流れを狙わない曲(Rev.31 以下)は EXPERT 0.525・MASTER 0.592・跳び0.161 まで下がるので、狙い忘れはここで止まる。
//    社長が例外にした曲は FLOW_EXCEPTIONS に理由と一緒に書く
'use strict';
const fs=require('fs'),path=require('path');
const {generate,flowStats}=require('./rhythm-chart-flow-report.js');
let failed=0;
const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?` — ${detail}`:''}`);if(!cond)failed++;};
const gen=fs.readFileSync(path.join(__dirname,'rhythm-chart-v3-generate.js'),'utf8');
ok('既定は切(--flow か曲の一覧の flowPlacement:true のときだけ効く)',/let FLOW_ON=process\.argv\.includes\('--flow'\)&&!process\.argv\.includes\('--no-flow'\);/.test(gen)
  &&/entry&&entry\.flowPlacement===true&&!process\.argv\.includes\('--no-flow'\)\)FLOW_ON=true/.test(gen));
ok('流れの費用は FLOW_ON のときだけ足す',/const flow=FLOW_ON&&!attempt\.fromMemory&&!attempt\.fromCopy\?flowCostFor\(placed,trial\):0;/.test(gen));
const registry=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring','rhythm-song-registry.json'),'utf8'));
// 曲の一覧は {songs:{<音源のid>:{...}}} の形
const songs=registry&&registry.songs&&typeof registry.songs==='object'?registry.songs:{};
const flagged=Object.entries(songs).filter(([,e])=>e&&e.flowPlacement===true).map(([id])=>id);
ok('曲の一覧を読めた',Object.keys(songs).length>10,`${Object.keys(songs).length}曲`);
// 流れの配置より前の曲 = Rev.31 以下で作った曲(2026-10-21 に流れの配置を足したとき、公開中の曲はどれも Rev.31 以下だった)。
// 新曲は Rev.32 以上で作るので、公開したあともここには入らない
const FLOW_FIRST_REVISION=32;
const older=new Set(Object.entries(songs).filter(([,e])=>!(Number(e&&e.chartRevision)>=FLOW_FIRST_REVISION)).map(([id])=>id));
ok('前からある曲(Rev.31 以下)には flowPlacement を書いていない(書くのは新曲だけ)',flagged.filter(id=>older.has(id)).length===0,flagged.join(' ')||'なし');
// ⑤ 新曲の書き忘れ
const FLOW_EXCEPTIONS={};// { <音源のid>: '理由(社長の決めごとの日付)' }
const newer=Object.entries(songs).filter(([id,e])=>Number(e&&e.chartRevision)>=FLOW_FIRST_REVISION&&!FLOW_EXCEPTIONS[id]);
const forgot=newer.filter(([,e])=>e.flowPlacement!==true).map(([id])=>id);
ok(`Rev.${FLOW_FIRST_REVISION} 以上の曲(新曲)は flowPlacement:true を書いている`,forgot.length===0,forgot.join(' ')||`${newer.length}曲`);
// ⑥ 公開中の新曲の流れ(公開している譜面をそのまま測る・書き込みなし・約10秒)
{const FLOW_MIN={EXPERT:.65,MASTER:.72},JUMP_MAX=.09;
  const R=require('./rhythm-chart-review.js');const bad=[];let measured=0;
  for(const [id] of newer){let L;try{L=R.loadReleased(id,{difficulties:['EXPERT','MASTER']});}catch(e){continue;}// まだ公開していない曲は飛ばす
    for(const d of ['EXPERT','MASTER']){const c=L.charts[d];if(!c)continue;const m=R.measureChart(c,L.audio,{formula:L.formula,difficulty:d});measured++;
      if(!(m.flowRatio>=FLOW_MIN[d]))bad.push(`${id} ${d} 流れ${m.flowRatio}(下限${FLOW_MIN[d]})`);
      if(!(m.jumpRate<=JUMP_MAX))bad.push(`${id} ${d} 跳び${m.jumpRate}(上限${JUMP_MAX})`);}}
  ok(`公開中の新曲の EXPERT・MASTER は流れで押せる(流れ EXPERT≥${FLOW_MIN.EXPERT}・MASTER≥${FLOW_MIN.MASTER}・跳び≤${JUMP_MAX})`,measured>0&&bad.length===0,bad.slice(0,8).join(' / ')||`${measured}譜面`);}
// ①② 実際に作って比べる(短い曲の HARD・書き込みなし)
// toriko は Rev.38 で flowPlacement:true。未指定の曲と指定済みの曲の両方を検査する。
const track='toriko',diff='HARD';
for(const [id,enabled] of [['only_my_railgun',false],[track,true]]){
  const configured=generate(id,diff,0,enabled);
  const defaultRun=(()=>{const os=require('os'),{spawnSync}=require('child_process');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'mh-flow-'));
    const r=spawnSync(process.execPath,[path.join(__dirname,'rhythm-chart-v3-generate.js'),'--track',id,'--difficulty',diff,'--output-dir',dir,'--write'],{encoding:'utf8',maxBuffer:64*1024*1024});
    const text=r.status===0?fs.readFileSync(path.join(dir,`${id.replace(/_/g,'-')}-v3-chart-${diff.toLowerCase()}.json`),'utf8'):'';fs.rmSync(dir,{recursive:true,force:true});return text?JSON.parse(text):null;})();
  ok(`曲の一覧の指定どおり、引数なしは ${enabled?'--flow':'--no-flow'} と1バイトも同じ(${id} ${diff})`,
    !!defaultRun&&!!songs[id]&&(songs[id].flowPlacement===true)===enabled&&JSON.stringify(defaultRun.notes)===JSON.stringify(configured.notes),
    defaultRun?`${defaultRun.notes.length}ノーツ`:'作れなかった');
}
const flowed=generate(track,'MASTER',0,true),flowOff=generate(track,'MASTER',0,false);
const a=flowStats(flowOff.notes,4),b=flowStats(flowed.notes,4);
ok(`--flow を付けると譜面が変わり、流れの割合が下がらない(${track} MASTER)`,JSON.stringify(flowed.notes)!==JSON.stringify(flowOff.notes)&&b.flowRatio>=a.flowRatio,`流れ ${(a.flowRatio*100).toFixed(1)}% → ${(b.flowRatio*100).toFixed(1)}%・跳び ${a.jump} → ${b.jump}`);
ok('数え方の区切りが生成器と同じ(半拍以内・1.6レーン・3.5レーン)',/FLOW_FAST_GRIDS=BEAT\/2/.test(gen)&&/Math\.abs\(d\)<=1\.6/.test(gen)&&/Math\.abs\(d\)<=3\.5/.test(gen));
console.log(failed?`\n${failed}件 NG`:'\nすべてOK');process.exit(failed?1:0);
