#!/usr/bin/env node
// 譜面を作る道具の CHAIN SLIDE(rhythm-chart-chain-slide.js・MHB CHART ENGINE Rev.47)を見張る。
//
//   node tools/mode/rhythm-chart-chain-slide-check.js
//
// 見ること:
//   1. 既定は切: 生成器は曲の一覧に chainSlide を書いた曲か --chain-slide のときだけ置く(書いていない曲は1音も変わらない)
//   2. ゲームとそろっている: 横の速さの上限はゲームの RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED と同じ。節の時刻はゲームの
//      rhythmChainSlideNodeTimes で出す(書き出しの3か所: 公開の道・配信データの書き戻し・HELL)
//   3. 量: EASY・NORMAL には置かない。HARD は1本まで。EXPERT 以上で見せ場(難易度が上がるほど減らない)
//   4. 形: 地上・長さ 0.3〜0.5 秒・横の速さは普通のスライドの上限より速く、CHAIN SLIDE の上限の9割以下・道の中。同じ解析からは毎回同じ
//   5. 聞かせ所: 置いた所はサビの頭・細かい言葉の並び・盛り上がりのどれか。CHAIN SLIDE だけの譜面で手の決まり・押さえている帯の中が0件
//   6. 書き戻しで節が落ちない(rhythm-runtime-notes.js の runtimeRow が nodeMs を書く)
'use strict';
const fs=require('fs'),path=require('path');
const CS=require('./rhythm-chart-chain-slide.js');
const {chainNodeTimes,runtimeOf}=require('./rhythm-chain-slide-nodes.js');
const H=require('./rhythm-chart-hand-rules.js');
const R0=require('./rhythm-runtime-notes.js');
let ng=0;const ok=(name,cond,detail='')=>{console.log(`${cond?'OK':'NG'}: ${name}${detail?' — '+detail:''}`);if(!cond)ng++;};
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');

// 1
{
  const src=read('rhythm-chart-v3-generate.js');
  ok('生成器の既定は切(--chain-slide を付けたときだけ)',/let CHAIN_SLIDE_ON=process\.argv\.includes\('--chain-slide'\)/.test(src));
  ok('曲の一覧の chainSlide を書いた曲だけ入る',/if\(entry&&entry\.chainSlide&&!process\.argv\.includes\('--no-chain-slide'\)/.test(src));
  ok('置くのは CHAIN_SLIDE_ON のときだけ',/if\(CHAIN_SLIDE_ON\)\{\s*const \{applyChainSlides\}/.test(src));
  const reg=JSON.parse(read('authoring/rhythm-song-registry.json')).songs||{};
  const using=Object.entries(reg).filter(([,e])=>e&&e.chainSlide).map(([id])=>id);
  ok('chainSlide の値は true か難易度の並び',using.every(id=>reg[id].chainSlide===true||(Array.isArray(reg[id].chainSlide)&&reg[id].chainSlide.every(d=>CS.CHAIN_RULES[String(d).toUpperCase()]!==undefined))));
  console.log(`  chainSlide を書いた曲: ${using.length?using.join(', '):'なし'}`);
}
// 2
const rt=runtimeOf();
{
  ok('横の速さの上限がゲームと同じ',JSON.stringify(CS.CHAIN_MAX_SPEED)===JSON.stringify({...rt.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED}),JSON.stringify(rt.RHYTHM_CHAIN_SLIDE_MAX_LANE_SPEED));
  const pipe=read('rhythm-chart-v3-pipeline.js'),hell=read('rhythm-hell-mix.js');
  ok('公開の道は chainSlide の帯に節の時刻を書く',/note\.chainSlide===true\)return `s\(/.test(pipe)&&/chainNodeTimes\(chainSongId/.test(pipe));
  ok('HELL は CHAIN SLIDE を地上のまま節つきで書く',/if\(n\.chainSlide===true\)\{sl\.chain=true;sl\.nodes=chainNodeTimes/.test(hell)&&/if\(n\.k==='s'&&n\.chain\)\{n\.profile='ground';n\.fixed=true;continue;\}/.test(hell)
    &&/'\$\{n\.hand\}',\$\{JSON\.stringify\(n\.nodes\)\}\)`/.test(hell));
}
// 3・4・5
const TRACKS=[['datte_sukidamon','datte-sukidamon'],['emerald_rush','emerald-rush'],['matane_no_atode','matane-no-atode']];
const D_ORDER=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
for(const [songId,dashed] of TRACKS){
  const file=path.join(__dirname,'authoring',`${dashed}-v3-audio.json`);if(!fs.existsSync(file))continue;
  const audio=JSON.parse(fs.readFileSync(file,'utf8')),C=CS.contextOf(audio);
  const ms=g=>Math.round(C.timing.beatZeroMs+g*C.gridMs);
  const counts={},bad=[],kinds=new Set();
  for(const d of D_ORDER){
    const a=CS.applyChainSlides([],audio,{difficulty:d}),b=CS.applyChainSlides([],audio,{difficulty:d});
    if(JSON.stringify(a)!==JSON.stringify(b))bad.push(`${d} 毎回同じでない`);
    counts[d]=a.placed.length;
    const chains=a.notes.filter(n=>n.chainSlide);
    if(chains.length!==a.placed.length)bad.push(`${d} 置いた数と帯の数が違う`);
    for(const p of a.placed)kinds.add(p.kind);
    const runtime=[];
    for(const n of chains){
      const len=n.durationGrids*C.gridMs,pts=n.slidePoints;
      if(len<CS.MIN_MS-1||len>CS.MAX_MS+1)bad.push(`${d} ${(ms(n.grid)/1000).toFixed(2)}秒 長さ ${Math.round(len)}ms`);
      let top=0;for(let i=1;i<pts.length;i++)top=Math.max(top,Math.abs(pts[i].lane-pts[i-1].lane)/((pts[i].grid-pts[i-1].grid)*C.gridMs/1000));
      const whole=Math.abs(pts[pts.length-1].lane-pts[0].lane)/(len/1000);
      if(top>CS.CHAIN_MAX_SPEED[d]*.9+1e-6||whole<CS.NORMAL_SPEED[d])bad.push(`${d} ${(ms(n.grid)/1000).toFixed(2)}秒 横の速さ ${whole.toFixed(1)}(区間の最大 ${top.toFixed(1)})`);
      if(pts.some(p=>p.lane+.5-n.subLaneWidth/4<-1e-6||p.lane+.5+n.subLaneWidth/4>6+1e-6))bad.push(`${d} ${(ms(n.grid)/1000).toFixed(2)}秒 道の外`);
      const o={type:'SLIDE',timeMs:ms(n.grid),endTimeMs:ms(n.grid+n.durationGrids),lane:pts[0].lane,subLane:n.subLane,subLaneWidth:n.subLaneWidth,
        slidePoints:pts.map(p=>({timeMs:ms(p.grid),lane:p.lane,subLaneWidth:p.subLaneWidth}))};
      o.nodeMs=chainNodeTimes(songId,o.timeMs,o.endTimeMs);
      if(!o.nodeMs.length)bad.push(`${d} ${(o.timeMs/1000).toFixed(2)}秒 節が無い`);
      runtime.push(o);
    }
    if(runtime.length){
      const rules=H.analyze(runtime),hit=Object.entries(rules).filter(([,v])=>v.length);
      if(hit.length)bad.push(`${d} 手の決まり ${hit.map(([k,v])=>`${k} ${v.length}`).join(' ')}`);
      if(H.onHeldBand(runtime).some(x=>x.blocked))bad.push(`${d} 押さえている帯の中`);
    }
  }
  ok(`${songId}: EASY・NORMAL は0本・HARD は1本まで`,counts.EASY===0&&counts.NORMAL===0&&counts.HARD<=1,JSON.stringify(counts));
  ok(`${songId}: EXPERT 以上で見せ場(EXPERT≧1・難易度が上がるほど減らない)`,counts.EXPERT>=1&&counts.MASTER>=counts.EXPERT&&counts.HELL>=counts.MASTER,JSON.stringify(counts));
  ok(`${songId}: 形(地上・0.3〜0.5秒・急・道の中・毎回同じ)と手の決まり`,!bad.length,bad.slice(0,4).join(' / '));
  ok(`${songId}: 置いた所は聞かせ所(サビの頭・言葉の並び・盛り上がり)`,[...kinds].every(k=>['chorus_head','word_run','climax'].includes(k)),[...kinds].join(','));
}
// 型(参考の型)の CHAIN SLIDE と合わせて上限を超えない
{
  const audio=JSON.parse(read('authoring/datte-sukidamon-v3-audio.json'));
  const fake=[{type:'SLIDE',grid:4000,durationGrids:6,slidePoints:[{grid:4000,lane:2,subLaneWidth:3},{grid:4006,lane:0,subLaneWidth:3}],chainSlide:true,refShape:true}];
  const rule=CS.CHAIN_RULES.HARD;
  ok('参考の型の CHAIN SLIDE も本数に数える(HARD の上限1本が埋まっていれば置かない)',rule.max===1&&CS.applyChainSlides(fake,audio,{difficulty:'HARD'}).placed.length===0);
  ok('難易度の並びを書いた曲は、書いた難易度だけ',CS.applyChainSlides([],audio,{difficulty:'MASTER',difficulties:['EXPERT']}).placed.length===0
    &&CS.applyChainSlides([],audio,{difficulty:'EXPERT',difficulties:['EXPERT']}).placed.length>0);
}
// 6
{
  const n={type:'SLIDE',timeMs:1000,endTimeMs:1400,slidePoints:[{timeMs:1000,lane:4,subLaneWidth:3},{timeMs:1400,lane:0,subLaneWidth:3}],nodeMs:[1072,1144,1216,1288]};
  ok('書き戻しで節が落ちない',R0.runtimeRow(n)==='s(1000,1400,[[1000,4,3],[1400,0,3]],0,[1072,1144,1216,1288])',R0.runtimeRow(n));
  const plain={...n};delete plain.nodeMs;
  ok('節の無い帯の書き方は今までどおり',R0.runtimeRow(plain)==='s(1000,1400,[[1000,4,3],[1400,0,3]])',R0.runtimeRow(plain));
}

console.log(ng?`\n${ng}件NG`:'\nすべてOK');
process.exit(ng?1:0);
