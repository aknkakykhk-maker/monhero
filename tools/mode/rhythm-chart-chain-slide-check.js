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
//   7. 形の語彙(Rev.48): 既定は切・形ごとの入り切り・形の決まり(長さ 0.3〜1秒・動く区間は急・区間の短さ・半レーン・道の中)・時間でとなりの形が違う・手の決まり
//   8. ゲームに入っている全譜面の CHAIN SLIDE で、始まり→節→終わりの間が16分の2つ分より空かない(白いノーツの抜け・r1223-163)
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

// 7. 形の語彙(Rev.48・rhythm-chart-chain-shapes.js)
{
  const SH=require('./rhythm-chart-chain-shapes.js');
  const src=read('rhythm-chart-v3-generate.js');
  ok('形の語彙は既定は切(--chain-shapes か曲の一覧の chainShapes のときだけ)',/let CHAIN_SHAPES=process\.argv\.includes\('--no-chain-shapes'\)\?null:/.test(src)&&/if\(entry&&entry\.chainShapes&&/.test(src)&&/shapes:CHAIN_SHAPES\}\)/.test(src));
  ok('形を渡さなければ Rev.47 の道を通る(形の印が付かない)',CS.applyChainSlides([],JSON.parse(read('authoring/datte-sukidamon-v3-audio.json')),{difficulty:'MASTER'}).placed.every(p=>!p.shape));
  const onIds=SH.CHAIN_SHAPE_CATALOG.filter(x=>x.on).map(x=>x.id);
  ok('chainShapes:true は入りの形だけ・並びは書いた形だけ',JSON.stringify(SH.chainShapesOption(true))===JSON.stringify(onIds)&&JSON.stringify(SH.chainShapesOption(['zigzag','nope']))==='["zigzag"]'&&SH.chainShapesOption([])===null);
  const reg=JSON.parse(read('authoring/rhythm-song-registry.json')).songs||{};
  ok('曲の一覧の chainShapes は true か形の id の並び',Object.values(reg).filter(e=>e&&e.chainShapes!==undefined).every(e=>e.chainShapes===true||(Array.isArray(e.chainShapes)&&e.chainShapes.every(id=>SH.SHAPE_BY_ID[id]))));
  const seen=new Set();
  const toRt=(C,n)=>{const ms=g=>Math.round(C.timing.beatZeroMs+g*C.gridMs);
    const o={type:n.type,timeMs:ms(n.grid),lane:n.lane,subLane:n.subLane,subLaneWidth:n.subLaneWidth};
    if(n.type==='HOLD'||n.type==='SLIDE')o.endTimeMs=ms(n.grid+n.durationGrids);
    if(n.type==='SLIDE')o.slidePoints=n.slidePoints.map(p=>({timeMs:ms(p.grid),lane:p.lane,subLaneWidth:p.subLaneWidth}));
    return o;};
  for(const [songId,dashed] of TRACKS){
    const file=path.join(__dirname,'authoring',`${dashed}-v3-audio.json`);if(!fs.existsSync(file))continue;
    const audio=JSON.parse(fs.readFileSync(file,'utf8')),C=CS.contextOf(audio),bad=[],counts={};
    for(const d of D_ORDER){
      const a=CS.applyChainSlides([],audio,{difficulty:d,shapes:onIds}),b=CS.applyChainSlides([],audio,{difficulty:d,shapes:onIds});
      if(JSON.stringify(a)!==JSON.stringify(b))bad.push(`${d} 毎回同じでない`);
      counts[d]=a.placed.length;
      if(['HARD'].includes(d)&&a.placed.some(p=>p.shape!=='line'))bad.push('HARD に折れのある形');
      const allowed=new Set(SH.shapesFor(onIds,d));
      const byTime=[...a.placed].sort((x,y)=>x.grid-y.grid);
      byTime.forEach((p,i)=>{seen.add(p.shape);if(!allowed.has(p.shape))bad.push(`${d} 使えない形 ${p.shape}`);if(i&&byTime[i-1].shape===p.shape)bad.push(`${d} 同じ形が続く ${p.shape}`);});
      for(const p of a.placed){
        const mine=a.notes.filter(n=>n.chainShape===p.shape&&n.grid===p.grid);
        const need=p.shape==='line'?CS.NORMAL_SPEED[d]+.25:CS.NORMAL_SPEED[d];
        const probs=SH.shapeProblems(mine,{D:d,gridMs:C.gridMs,need,cap:CS.CHAIN_MAX_SPEED[d]*.9,steep:p.shape==='mirror'?.7:1,wave:p.shape==='wave'});
        if(probs.length)bad.push(`${d} ${p.shape} ${probs[0]}`);
        if(p.shape==='mirror'){const [l,r]=mine;if(!r||l.slidePoints.some((q,i)=>Math.abs(q.lane+.5-(6-(r.slidePoints[i].lane+.5)))>1e-9))bad.push(`${d} 鏡が左右で写しでない`);}
      }
      const rt=a.notes.map(n=>toRt(C,n));
      if(rt.length){const rules=H.analyze(rt),hit=Object.entries(rules).filter(([,v])=>v.length);
        if(hit.length)bad.push(`${d} 手の決まり ${hit.map(([k,v])=>`${k} ${v.length}`).join(' ')}`);
        if(H.onHeldBand(rt).some(x=>x.blocked))bad.push(`${d} 押さえている帯の中`);}
    }
    ok(`${songId}: 形の語彙 — EASY・NORMAL 0本・HARD は1本の斜めだけ・形の決まり・散らす・手の決まり`,!bad.length&&counts.EASY===0&&counts.NORMAL===0,bad.slice(0,4).join(' / ')||JSON.stringify(counts));
  }
  const missing=SH.CHAIN_SHAPE_CATALOG.filter(x=>x.on).map(x=>x.id).filter(id=>{
    // 形を1つだけ入れたときに、3曲のどこかで作れる
    for(const [,dashed] of TRACKS){const audio=JSON.parse(read(`authoring/${dashed}-v3-audio.json`));
      for(const d of ['EXPERT','MASTER','HELL'])if(CS.applyChainSlides([],audio,{difficulty:d,shapes:[id]}).placed.some(p=>p.shape===id))return false;}
    return true;});
  ok('入りの形はどれも3曲のどこかで作れる',!missing.length,missing.join(','));
}

// 8. ゲームに入っている全譜面の CHAIN SLIDE に、白いノーツの抜けが無い(2026-12-23 r1223-163・社長「チェインは全部チェインにしてほしい」)
//   Beyond the Falling Sky(short ver.)で、頭の 0.31〜0.47 秒に節が無く、群青の帯だけに見えていた。節を探し始める拍が、拍の表のずれ(最大753ms)より手前へ戻っていなかった。
//   節の時刻をゲームの関数と突き合わせるだけでは、関数そのものの抜けに気づけない。ここでは関数を使わず、間の広さだけを測る
{
  const vm=require('vm'),ctx={console};vm.createContext(ctx);
  vm.runInContext(`${fs.readFileSync(R0.RUNTIME,'utf8')}\nglobalThis.__x={RHYTHM_SONGS,RHYTHM_HELL_CHARTS,rhythmSongBeatGrid,rhythmChainSlideNodeTimes,rhythmComboTickTimes};`,ctx);
  const X=ctx.__x;
  // 節どうし・帯の始まり/終わりと節の間の、いちばん広い所(ms)
  const widest=n=>{const a=[n.timeMs,...[...(n.nodeMs||[])].sort((x,y)=>x-y),n.endTimeMs];let m=0;for(let i=1;i<a.length;i++)m=Math.max(m,a[i]-a[i-1]);return m;};
  // 許す広さ: その曲の16分の2つ分(16分が70msより詰まる速い曲は、節が8分になるので8分の2つ分)。拍の表の丸めに2ms
  const limitOf=grid=>{let step=grid?grid.beatMs/4:125;while(step<70)step*=2;return step*2+2;};
  const bad=[];let count=0;
  for(const s of X.RHYTHM_SONGS){
    const list=Object.entries(s.difficulties||{});if(X.RHYTHM_HELL_CHARTS[s.songId])list.push(['HELL',X.RHYTHM_HELL_CHARTS[s.songId]]);
    for(const [d,ch] of list)for(const n of (ch&&ch.notes)||[]){if(!Array.isArray(n.nodeMs))continue;count++;
      const w=widest(n),lim=limitOf(X.rhythmSongBeatGrid(s.songId));if(w>lim)bad.push(`${s.songId}/${d} ${n.timeMs} 間 ${w}ms(${Math.round(lim)}msまで)`);}
  }
  ok(`全譜面の CHAIN SLIDE ${count}本: 始まり→節→終わりの間が、どこも16分の2つ分まで`,count>0&&!bad.length,bad.slice(0,8).join(' / '));
  ok('この測り方は、頭の節が抜けた帯(直す前の HELL 88.92秒)を見つける',widest({timeMs:88924,endTimeMs:89700,nodeMs:[89390,89467,89545,89623]})>limitOf({beatMs:309.87}));
  // 拍の表のずれが大きくても、関数が頭から節・刻みを出す(曲線・つなぎ目とも)
  for(const [name,grid] of [['曲線',{beatMs:310,zeroMs:0,splices:[],curve:[[0,900],[200000,900]]}],['つなぎ目',{beatMs:310,zeroMs:0,splices:[[1000,900]],curve:[]}]]){
    const n={type:'SLIDE',timeMs:90000,endTimeMs:90900},nodeMs=[...X.rhythmChainSlideNodeTimes(n,grid)];
    ok(`拍の表のずれが900msでも頭から節を置く(${name})`,nodeMs.length>=9&&widest({...n,nodeMs})<=limitOf(grid),JSON.stringify(nodeMs));
    const ticks=[...X.rhythmComboTickTimes({...n,endTimeMs:91500},grid,'MASTER')];
    ok(`拍の表のずれが900msでも頭から刻みを置く(${name})`,ticks.length>=8&&ticks[0]-n.timeMs<=155+40,JSON.stringify(ticks));
  }
}

console.log(ng?`\n${ng}件NG`:'\nすべてOK');
process.exit(ng?1:0);
