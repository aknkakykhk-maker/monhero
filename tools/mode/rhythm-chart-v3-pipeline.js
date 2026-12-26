#!/usr/bin/env node
// 自動譜面制作V3 パイプライン: 音源解析 → 生成 → 自動修正 → 検証 → 遊べる形にする。
//
//   node tools/mode/rhythm-chart-v3-pipeline.js             # 通して結果を見るだけ
//   node tools/mode/rhythm-chart-v3-pipeline.js --write     # 設計資料(authoring/)を更新する
//   node tools/mode/rhythm-chart-v3-pipeline.js --release   # ランタイム(Monster Hero 候補v3)へ反映する
//   node tools/mode/rhythm-chart-v3-pipeline.js --reanalyze # 音源の解析からやり直す
//   node tools/mode/rhythm-chart-v3-pipeline.js --force     # 重い警告を承知のうえで押し切る
//   node tools/mode/rhythm-chart-v3-pipeline.js --track <曲id> --markers <マーカー名>
//   node tools/mode/rhythm-chart-v3-pipeline.js --release --from-authoring --track <曲id>  # 作り済みの書き出しから検証と書き込みだけ
//
// 曲は --track で切り替える。拍の基準（BPM・拍の頭）は音源解析の結果をそのまま使うので、
// 新しい曲のために rhythm-timing.js へ手で書き足す必要は無い。
//
// 【止まる条件】
//   ・「押せない」が1件でもある
//   ・難易度の順（ノーツ数）が崩れている
//   ・鳴っていない場所にノーツを置いている（音に乗る率が100%でない）
//   ・音源解析が「重い警告」を出している（テンポが途中で変わる・候補が拮抗している等）
// どれかに当たれば、ランタイムへは反映しない（終了コード1）。
// 重い警告は --force で押し切れるが、そのときは何を無視したかを必ず表示する。
//
// V1（正式候補v1）・V2（候補v2）の譜面には1バイトも触れない。書き換えるのは
// <monster-hero-v3-*-notes> マーカーの内側だけで、書き込む前後で他が変わっていないことを確かめる。
'use strict';
const {tempoWarpForChart}=require('./rhythm-chart-tempo-warp.js');
const {lowLagOf,isLowHit,warpShiftAt}=require('./rhythm-chart-low-lag.js');
const {playTuningForRevision}=require('./rhythm-chart-play-tuning.js');
const fs=require('fs');
const path=require('path');
const {spawnSync}=require('child_process');
const {criticalWarnings,formatWarnings}=require('./rhythm-audio-warnings.js');
const {SLIDE_EASE_CODES,FLICK_DIR_CODES}=require('./rhythm-runtime-notes.js');

const ROOT=path.resolve(__dirname,'..','..');
const arg=(name,fallback=null)=>{const i=process.argv.indexOf(name);return i>=0&&i+1<process.argv.length?process.argv[i+1]:fallback;};
const release=process.argv.includes('--release');
const write=release||process.argv.includes('--write');
const reanalyze=process.argv.includes('--reanalyze');
const force=process.argv.includes('--force');
// --from-authoring(2026-11-11 フメン3・公開中の譜面の作り直し): 生成〜手の仕上げを飛ばし、authoring にある書き出し(--write で作ったもの)から
//   検証と書き込みだけをする。重い生成を何曲も並べて回し(--write)、ランタイムへの書き込みだけを1曲ずつ順に行うため(同時に書くと上書きし合う)
const fromAuthoring=process.argv.includes('--from-authoring');
const trackId=arg('--track','monster_hero_theme');
const dashed=trackId.replace(/_/g,'-');
const DIFFICULTIES=['EASY','NORMAL','HARD','EXPERT','MASTER'];
// ランタイムの譜面を入れる場所（マーカー）の名前。曲ごとに別のマーカーを使う。
// Monster Hero だけは先に <monster-hero-v3-*-notes> で入れてあるので、その名前を保つ。
const markerPrefix=arg('--markers',trackId==='monster_hero_theme'?'monster-hero-v3':`${dashed}-v3`);
const RUNTIME=path.join(ROOT,'monster-hero/data/rhythm-mode.js');

const runTool=(tool,args)=>spawnSync(process.execPath,[path.join(ROOT,'tools/mode',tool),'--track',trackId,...args],
  {cwd:ROOT,encoding:'utf8',maxBuffer:64*1024*1024});
const step=(label,tool,args)=>{
  const started=Date.now();
  const result=runTool(tool,args);
  if(result.status!==0){
    console.log(`✗ ${label} が失敗しました`);
    console.log((result.stdout||'').split('\n').slice(-12).join('\n'));
    console.log((result.stderr||'').trim());
    process.exit(1);
  }
  console.log(`✓ ${label}  (${((Date.now()-started)/1000).toFixed(1)}秒)`);
  for(const line of (result.stdout||'').trim().split('\n'))if(line.trim())console.log(`    ${line}`);
  return result;
};

console.log(`自動譜面制作V3 パイプライン（${trackId}）`);
console.log(write?(release?'書き出し: 設計資料 + ランタイム（Monster Hero 候補v3）\n':'書き出し: 設計資料のみ\n')
  :'書き出し: なし（--write / --release で書き出します）\n');

const audioFile=path.join(ROOT,`tools/mode/authoring/${dashed}-v3-audio.json`);
if(fromAuthoring&&!write){console.error('--from-authoring は --write か --release と一緒に使う');process.exit(1);}
if(fromAuthoring)console.log('✓ 生成〜手の仕上げは飛ばす(--from-authoring・authoring の書き出しを使う)');
else{
if(reanalyze||!fs.existsSync(audioFile))step('音源解析（音の種類・高さ・伸び）','rhythm-audio-analyze-v3.js',['--write']);
else console.log(`✓ 音源解析は既にある（やり直すなら --reanalyze）  ${path.relative(ROOT,audioFile)}`);
// Rev.9〜: 主役の追跡が使う音の層の解析(<曲>-v3-layers.json)。無い・いまの解析ファイルと合わないときだけ作る
//   (既存の解析ファイルは読むだけ。層の解析は別のファイル)
{
  {
    const layersFile=path.join(ROOT,`tools/mode/authoring/${dashed}-v3-layers.json`);
    const audioSha=fs.existsSync(audioFile)?require('crypto').createHash('sha256').update(fs.readFileSync(audioFile)).digest('hex'):null;
    let fresh=false;
    try{fresh=JSON.parse(fs.readFileSync(layersFile,'utf8')).basedOn.sha256===audioSha;}catch{}
    if(!fresh&&write)step('音の層の解析（打楽器と音程楽器を分ける・主役の追跡の材料）','rhythm-audio-layers-v3.js',['--write']);
    else if(!fresh)console.log('… 音の層の解析が無い（--write のときだけ作る。無いあいだ主役の追跡は効かない）');
    else console.log(`✓ 音の層の解析は既にある  ${path.relative(ROOT,layersFile)}`);
  }
}
step('生成（音の種類・高さ・形の語彙から組み立てる）','rhythm-chart-v3-generate.js',write?['--write']:[]);
// Rev.12〜: 区間の差し替え(段5)。候補を数本作り、関門(押せない配置が無い・品質の6軸が下がらない・気になり点が減る)を
//   通った難易度だけ、生成した譜面を区間ごとに良い候補で継ぎ合わせる。Rev.12 より前の曲では何もしない(道具の側で見る)
if(write)step('区間の差し替え（悪い区間だけ別の候補に替える）','rhythm-chart-v3-splice.js',['--apply']);
if(write)step('自動修正（押せない・忙しい配置をレーンだけ直す）','rhythm-chart-v2-step7-autofix.js',['--source','v3','--write']);
// Rev.37〜(2026-11-11): 手の仕上げ。横持ちの親指で押せない所・押さえている帯の中のノーツを、位置だけ動かして直す(時刻・種類・ノーツ数は変えない)。
//   EXPERT・MASTER は交差・真ん中越えなどの「いやらしい形」も減らし、いちばん盛り上がる区切りの交差は見せ場として残す(2026-11-11 社長の決定 A)。
//   曲の一覧の handFinish('must' / 'keep-climax' / 'smooth')で曲ごとに変えられる
if(write)step('手の仕上げ（押せない・帯の中を位置だけで直す。EXPERT・MASTER はいやらしい形も減らす）','rhythm-chart-flow-fix.js',['--write']);
}

// --- 検証 ---
const sourceKind=write?'v3fixed':'v3';
const verify=runTool('rhythm-chart-v2-step6-playability.js',['--source',sourceKind]);
console.log(`\n${verify.status===0?'✓':'✗'} 両手の指のシミュレート`);
for(const line of (verify.stdout||'').trim().split('\n'))if(/ノーツ|×/.test(line))console.log(`    ${line.trim()}`);

const chartFile=difficulty=>path.join(ROOT,
  `tools/mode/authoring/${dashed}-v3-${write?'fixed':'chart'}-${difficulty.toLowerCase()}.json`);
const charts={};
for(const difficulty of DIFFICULTIES){
  const file=chartFile(difficulty);
  if(!fs.existsSync(file)){console.log(`✗ ${difficulty} の譜面がありません: ${path.relative(ROOT,file)}`);process.exit(1);}
  charts[difficulty]=JSON.parse(fs.readFileSync(file,'utf8'));
}
const audio=JSON.parse(fs.readFileSync(audioFile,'utf8'));
// 拍の基準は解析結果のものをそのまま使う。人が monster-hero/data/rhythm-timing.js へ
// 登録した値があれば、解析の段で既にそちらが採用されている（source が registered になる）。
// ここで rhythm-timing.js を直接読むと、登録の無い新しい曲では動かせなくなる。
const timing=audio.timing;
const gridMs=timing.gridMs||timing.beatMs/timing.subdivisionsPerBeat;
// Rev.21: テンポの揺れ(rhythm-chart-tempo-warp.js)。揺れに合わせる曲だけ、書き出す時刻に揺れを足す(それ以外は0)
const warp=tempoWarpForChart(charts[DIFFICULTIES[0]],audio);
const gridTimeMs=grid=>Math.round(timing.beatZeroMs+grid*gridMs+warp.at(grid));
if(warp.active)console.log(`テンポの揺れに合わせて時刻を書く(${warp.version==='curve'?'Rev.28 の拍のずれの曲線':warp.version==='splice'?'Rev.26 のつなぎ目':'Rev.21'}): ${warp.reason}`);
// 鳴っている場所の格子。Rev.21 の揺れに合わせる曲では、生成器と同じく打点から揺れを引いて格子に乗せ直した所も数える
// (揺れの分だけ隣の格子へ移る打点がある。2026-09-29、これを数えずに SIX ÉTERNEL Remix(ビート版)を止めていた)
// Rev.17 の低音の遅れも同じ(2026-11-11 LAMIA)。生成器は低音の強い一発を遅れの分だけ早めて格子へ置き直すので、その格子も数える
// (遅れが16分の半分を超える曲では隣の格子へ移る。数えないと、音に合わせて置いたノーツを「鳴っていない」と止めていた)
const chartLowLagMs=(()=>{const tuning=playTuningForRevision(charts[DIFFICULTIES[0]].chartRevision);return tuning.lowLagFactor>0?lowLagOf(audio,{beatZeroMs:timing.beatZeroMs,gridMs},warp).lagMs*tuning.lowLagFactor:0;})();
const onsetGrids=new Set(audio.onsets.flatMap(onset=>{
  const grids=[onset.grid];
  const T={beatZeroMs:timing.beatZeroMs,gridMs};
  if(warp.active)grids.push(Math.round((onset.timeMs-warpShiftAt(onset.timeMs,T,warp)-timing.beatZeroMs)/gridMs));
  if(chartLowLagMs&&isLowHit(onset))grids.push(Math.round((onset.timeMs-chartLowLagMs-warpShiftAt(onset.timeMs-chartLowLagMs,T,warp)-timing.beatZeroMs)/gridMs));
  return grids;
}));

// 低音補正とテンポ補正が重なるときも、生成器が実際に選んだ格子と照合する。
if(chartLowLagMs&&warp.active){
  for(const o of require('./rhythm-chart-v3-onsets.js').alignOnsets(audio,chartLowLagMs,warp))onsetGrids.add(o.grid);
}

// --- 音源解析の警告 ---
// テンポを取り違えたまま出来た譜面は、遊ぶ人には「ゲームが壊れている」ようにしか見えない。
// 曲は今後も増えるので、あやしいまま黙って通すことだけは無いようにする。
const warnings=Array.isArray(audio.warnings)?audio.warnings:[];
const critical=criticalWarnings(warnings);
if(warnings.length){
  console.log('\n--- 音源解析からの注意 ---');
  for(const line of formatWarnings(warnings))console.log(`  ${line}`);
}

const problems=[];
if(critical.length&&!force){
  problems.push(`音源解析が重い警告を出している（${critical.map(warning=>warning.code).join(' / ')}）`);
}
if(verify.status!==0)problems.push('「押せない」配置が残っている');
for(let i=1;i<DIFFICULTIES.length;i++){
  const previous=charts[DIFFICULTIES[i-1]].notes.length,current=charts[DIFFICULTIES[i]].notes.length;
  if(current<=previous)problems.push(`難易度の順が崩れている（${DIFFICULTIES[i-1]} ${previous} → ${DIFFICULTIES[i]} ${current}）`);
}
for(const difficulty of DIFFICULTIES){
  const notes=charts[difficulty].notes;
  const off=notes.filter(note=>!onsetGrids.has(note.grid)&&!note.chord);
  if(off.length)problems.push(`${difficulty}: 鳴っていない場所へ置いたノーツが${off.length}件ある`);
}

// --- 品質レポート(6つの軸) ---
// 押せる(ゲート)・音・読める・流れ・飽きない・難易度なり。1つの点数にまとめない。
// 書き出すと authoring/<曲>-v3-quality.json に残るので、次に作り直したときに前と比べられる。
{
  const quality=runTool('rhythm-chart-quality-report.js',['--source',sourceKind,...(write?['--write']:[])]);
  console.log(`\n${quality.status===0?'✓':'✗'} 品質レポート（押せる / 音 / 読める / 流れ / 飽きない / 難易度）`);
  for(const line of (quality.stdout||'').trim().split('\n'))if(line.trim()&&!/^■/.test(line))console.log(`    ${line.trim()}`);
  if(quality.status!==0)problems.push('品質レポートのゲート（押せない0件）を通っていない');
}
// --- 仮想プレイヤー(2026-09-28・報告だけ。止める条件には入れない) ---
// 人の反応のくせと手のモデルで譜面を遊ばせ、ミスの見込みと、いちばんつまずく区間を出す(rhythm-virtual-player.js)
if(write){
  const played=runTool('rhythm-virtual-player.js',[]);
  console.log(`\n${played.status===0?'✓':'!'} 仮想プレイヤー（ミスの見込み・押す時刻のばらつき・いちばんつまずく区間）`);
  for(const line of (played.stdout||'').trim().split('\n').slice(1))if(line.trim())console.log(`    ${line.trim()}`);
}

console.log('\n--- 出荷してよいか ---');
if(problems.length){
  for(const problem of problems)console.log(`  ✗ ${problem}`);
  console.log('\n問題があるのでランタイムへは反映しません。');
  if(critical.length&&!force){
    console.log('（テンポなどを人が確かめたうえで押し切るなら --force、');
    console.log('  正しい値が分かっているなら monster-hero/data/rhythm-timing.js へ登録するか');
    console.log('  rhythm-audio-analyze-v3.js に --bpm / --beat-zero を渡してください）');
  }
  process.exit(1);
}
console.log('  ✓ 「押せない」0件');
console.log(`  ✓ 難易度の順を守っている (${DIFFICULTIES.map(d=>`${d} ${charts[d].notes.length}`).join(' < ')})`);
console.log('  ✓ すべてのノーツが実際に鳴っている場所に乗っている');
if(critical.length&&force){
  console.log(`  ! --force なので重い警告を無視しました（${critical.map(warning=>warning.code).join(' / ')}）`);
}else if(!critical.length){
  console.log('  ✓ 音源解析からの重い警告は無し');
}

// 出荷判定と切り離した目安。月蝕のために音符を足したり、配置を変えたりしない。
const {measureEclipse,eclipseSummary}=require('./rhythm-eclipse-report.js');
function reportEclipse(runtime,song){
  const {toRuntimeChart}=require('./rhythm-chart-review.js');
  console.log('月蝕の傾きと視点演出の目安（'+(song?song.songId+'・反映後':'下書き')+'、横844×390、判定ラインは下から20%）');
  for(const d of DIFFICULTIES){
    const chart=song?song.difficulties[d]:toRuntimeChart(charts[d],audio);
    console.log('  '+d.padEnd(7)+' '+eclipseSummary(measureEclipse(runtime,chart,song?.playDurationMs)));
  }
}
if(!release){
  reportEclipse(require('./rhythm-chart-level.js').loadRuntimeSongs());
  console.log(write?'\n（--release を付けると、ランタイム（Monster Hero 候補v3）へ反映します）'
    :'\n（--write で設計資料、--release でランタイムまで反映します）');
  process.exit(0);
}

// --- 遊べる形にする ---
// 譜面1行の書き方はV1・V2と同じヘルパー（t / h / f / s）を使う。
const runtimeRow=note=>{
  const timeMs=gridTimeMs(note.grid);
  const endFlick=note.endFlick===true?',1':'';
  if(note.type==='SLIDE'){
    // 4つ目は曲線の番号(1=in・2=out・3=inout。Rev.3)。直線の点は今までどおり3つだけ書く
    const points=note.slidePoints.map(p=>{const ease=SLIDE_EASE_CODES.indexOf(p.ease);return `[${gridTimeMs(p.grid)},${p.lane},${p.subLaneWidth}${ease>0?`,${ease}`:''}]`;}).join(',');
    const endMs=gridTimeMs(note.grid+note.durationGrids);
    // CHAIN SLIDE(Rev.47・rhythm-chart-chain-slide.js / 参考の型の chain_*): 5つ目に節の時刻。置き方はゲームの rhythmChainSlideNodeTimes と同じ
    if(note.chainSlide===true)return `s(${timeMs},${endMs},[${points}],${note.endFlick===true?1:0},${JSON.stringify(chainNodeTimes(chainSongId,timeMs,endMs,chainRuntimeSource))})`;
    return `s(${timeMs},${endMs},[${points}]${endFlick})`;
  }
  if(note.type==='HOLD'){
    const taper=Array.isArray(note.holdPoints)&&note.holdPoints.length>=2
      ?`,[${note.holdPoints.map(point=>`[${gridTimeMs(point.grid)},${point.subLane},${point.subLaneWidth}]`).join(',')}]`
      :'';
    const flickArg=taper?(note.endFlick===true?',1':',0'):endFlick;
    return `h(${timeMs},${note.subLane},${note.subLaneWidth},${gridTimeMs(note.grid+note.durationGrids)}${flickArg}${taper})`;
  }
  // 4つ目は横フリックの向き(1=左・2=右。Rev.4のMASTER)。向きの無いFLICKは今までどおり3つだけ書く
  if(note.type==='FLICK'){const dir=FLICK_DIR_CODES.indexOf(note.flickDir);return `f(${timeMs},${note.subLane},${note.subLaneWidth}${dir>0?`,${dir}`:''})`;}
  return `t(${timeMs},${note.subLane},${note.subLaneWidth},${note.monsterSlot||0})`;
};
// ★書いた行に座標の欠けが残っていないか、ここで必ず見る。
//   HOLD/TAP/FLICKは subLane、SLIDEは中継点ごとの lane と subLaneWidth を読むので、
//   生成側がレーン単位の値を lane へ入れただけだと `undefined` がそのまま文字列になる。
//   実際に h(…,undefined,…) と [時刻,レーン,undefined] を公開してしまった
//   （2026-09-13・作り直した15曲でHOLD20件・SLIDEの中継点46点）。
//   譜面を書き出す道は --write も --release もここを通るので、1か所で止められる。
const assertRow=(row,note)=>{
  if(!/undefined|NaN|null/.test(row))return row;
  console.error(`✗ 譜面の行に座標の欠けがあります: ${row}`);
  console.error(`  もとのノーツ: ${JSON.stringify(note)}`);
  console.error('  HOLD/TAP/FLICKは subLane（5レーンの譜面はサブレーン0〜9、6レーンは0〜11）、SLIDEは中継点の lane と subLaneWidth が要ります。');
  process.exit(1);
};

let runtimeSource=fs.readFileSync(RUNTIME,'utf8');
// CHAIN SLIDE の節の時刻を出すときの曲(拍の表 RHYTHM_SONG_BEATS の行)。公開中の曲の表に無ければ trackId のまま
const {chainNodeTimes}=require('./rhythm-chain-slide-nodes.js'),chainRuntimeSource=runtimeSource;
const chainSongId=(Object.entries(require('./rhythm-runtime-notes.js').RELEASED_TRACKS||{}).find(([,track])=>track===trackId)||[trackId])[0];
// V1・V2のマーカーの中身を覚えておき、書き込む前に「巻き添えで変えていないか」を確かめる
// いま書き込むマーカー以外の**すべての譜面マーカー**を控える。
// 名前を並べて持つ方式だと、曲を足したときにここへ書き足し忘れて、
// 「ほかの曲の譜面を巻き添えで壊しても気づかない」状態になる。
const OWN_MARKERS=new Set(DIFFICULTIES.map(difficulty=>`${markerPrefix}-${difficulty.toLowerCase()}`));
const snapshot=source=>{
  const out=[];
  for(const match of source.matchAll(/\/\/ <([a-z0-9-]+)-notes>/g)){
    const name=match[1];
    if(OWN_MARKERS.has(name))continue;
    const begin=`// <${name}-notes>`;
    const end=`// </${name}-notes>`;
    const b=source.indexOf(begin),e=source.indexOf(end);
    out.push(`${name}:${b<0||e<b?'':source.slice(b,e)}`);
  }
  return out;
};
const before=snapshot(runtimeSource);

console.log('\n--- 遊べる形にする ---');
for(const difficulty of DIFFICULTIES){
  const chart=charts[difficulty];
  const out=path.join(ROOT,`monster-hero/debug/${dashed}-${difficulty.toLowerCase()}-formal-candidate-v3.json`);
  fs.writeFileSync(out,JSON.stringify({...chart,candidateVersion:3,status:'V3_PIPELINE_CANDIDATE'},null,1)+'\n');
  const begin=`// <${markerPrefix}-${difficulty.toLowerCase()}-notes>`;
  const end=`// </${markerPrefix}-${difficulty.toLowerCase()}-notes>`;
  const b=runtimeSource.indexOf(begin),e=runtimeSource.indexOf(end);
  if(b<0||e<b){
    console.error(`✗ rhythm-mode.js に ${begin} … ${end} がありません。`);
    console.error('  新しい曲をランタイムへ入れるときは、先に rhythm-mode.js へ空のマーカーと曲の登録を足してください。');
    console.error('  （--markers <名前> で使うマーカー名を変えられます）');
    process.exit(1);
  }
  const rows=[...chart.notes].sort((a,b2)=>a.grid-b2.grid)
    .map(note=>assertRow(runtimeRow(note),note));
  const lines=[];
  for(let i=0;i<rows.length;i+=4)lines.push('  '+rows.slice(i,i+4).join(',')+',');
  runtimeSource=`${runtimeSource.slice(0,b+begin.length)}\n${lines.join('\n')}\n${runtimeSource.slice(e)}`;
  // 道のレーン数を、その譜面を束ねている mhChart(レベル,ノーツ,長さ,レーン数) の4つ目へ書く。
  // 6レーン(Rev.5)の譜面は 6、5レーンの譜面は書かない(本体が道の真ん中へ寄せて使う)。
  // マーカーのすぐ上の「const ◯◯Notes=mhLazyNotes((t,h,f,s)=>[」(古い形は mhLazyNotes 無し)から名前を拾い、その名前の mhChart だけを直す
  {
    const head=runtimeSource.slice(0,runtimeSource.indexOf(begin));
    const found=[...head.matchAll(/const ([A-Za-z0-9_]+)=(?:mhLazyNotes)?\(\(t,h,f,s\)=>\[\s*$/gm)].pop();
    const name=found&&found[1];
    const laneCount=Number(chart.laneCount)===6?6:5;
    const pattern=name?new RegExp(`mhChart\\((\\d+),${name},([A-Za-z0-9_]+)(?:,\\d+)?\\)`,'g'):null;
    const uses=pattern?(runtimeSource.match(pattern)||[]).length:0;
    if(uses!==1){
      console.error(`✗ ${begin} の譜面を束ねる mhChart(…,${name||'?'},…) が${uses}か所見つかりました(1か所のはず)。`);
      console.error('  レーン数を書けないので中止します。');
      process.exit(1);
    }
    runtimeSource=runtimeSource.replace(pattern,(_,level,duration)=>`mhChart(${level},${name},${duration}${laneCount===6?',6':''})`);
  }
  console.log(`  ${difficulty}: ${chart.notes.length}ノーツ（${Number(chart.laneCount)===6?6:5}レーン）  → ${path.relative(ROOT,out)}`);
}
const after=snapshot(runtimeSource);
if(before.some((text,i)=>text!==after[i])){
  console.error('✗ ほかの譜面（v1 / 候補v2 / 候補v3）まで書き換えようとしました。中止します。');
  process.exit(1);
}
fs.writeFileSync(RUNTIME,runtimeSource);
console.log(`  ランタイム: ${path.relative(ROOT,RUNTIME)}（<${markerPrefix}-*-notes> の内側だけ）`);
// --- 配信データの物差しで最後にもう一度そろえる ---
// 配信データを測る側(rhythm-runtime-notes.js / rhythm-overlap-reach-check.js)は、叩くノーツにも
// 「中心からわずかしか狙えない」物差し(heldSpan)を使う。設計側(rhythm-hand-model.js)は叩くノーツに
// 幅の中を使わせるので、設計側で押せる配置が配信側では「指が入らない」と出ることがある。
// これまでは公開のあとに人が rhythm-overlap-reach-fix.js を手で回していた(回し忘れると検査が落ちる)。
// ここで自動で回す。動かすのはレーンだけで、外すノーツは件数として出る。
// 直すのはこの曲だけ(--song)。公開中のほかの曲の譜面には触らない(tools/mode/CLAUDE.md ⑩-2)。
// 2026-10-11 まで --song を付けずに呼んでいて、新曲を作るたびに Sheriruth の譜面まで書き換えていた。
// まだ公開中の曲の表(RELEASED_TRACKS)に載っていない曲は、配信データの物差しの対象外なので回さない
{
  const {RELEASED_TRACKS}=require('./rhythm-runtime-notes.js');
  const songIds=Object.entries(RELEASED_TRACKS||{}).filter(([,track])=>track===trackId).map(([id])=>id);
  const fix=songIds.length?spawnSync(process.execPath,[path.join(ROOT,'tools/mode/rhythm-overlap-reach-fix.js'),'--write','--song',songIds.join(',')],
    {cwd:ROOT,encoding:'utf8',maxBuffer:64*1024*1024}):{status:0,stdout:`${trackId} はまだ公開中の曲の表に無いので、配信データの物差しでそろえるのは公開のときに回す`};
  const summary=(fix.stdout||'').trim().split('\n').filter(line=>/押せない重なり|マーカー|直しました|書き換え|公開中の曲の表/.test(line));
  console.log(`  ${fix.status===0?'✓':'✗'} 配信データの物差しでそろえる（rhythm-overlap-reach-fix.js --write --song・この曲だけ）`);
  for(const line of summary)console.log(`    ${line.trim()}`);
  if(fix.status!==0){console.error((fix.stderr||fix.stdout||'').trim().split('\n').slice(-5).join('\n'));process.exit(1);}
  // 後処理で動いたノーツも含め、書き込み後のゲームデータを読み直す。
  const runtime=require('./rhythm-chart-level.js').loadRuntimeSongs();
  const songs=runtime.RHYTHM_SONGS.filter(s=>songIds.includes(s.songId));
  if(songs.length)for(const song of songs)reportEclipse(runtime,song);
  else reportEclipse(runtime);
}
console.log(`\n遊べる形にしました。デバッグ画面の曲選択に ${trackId} の曲が出ます。`);
console.log('※ この後は node tools/build.js を実行してください（配信用JSへ反映するため）。');
