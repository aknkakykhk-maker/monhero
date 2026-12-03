#!/usr/bin/env node
// テンポの自動判定(rhythm-audio-tempo-v3.js の estimateTempo)が、曲の一覧のテンポにどれだけ当たるかを数える(2026-12-03)。
//
//   node tools/mode/rhythm-tempo-truth-report.js              # 当たりの数(初回は全曲の音を読むので約10分。2回目からは数十秒)
//   node tools/mode/rhythm-tempo-truth-report.js --miss       # 外れた曲を1行ずつ
//   node tools/mode/rhythm-tempo-truth-report.js --tempo <別の rhythm-audio-tempo-v3.js>   # 直した写しと比べる
//   node tools/mode/rhythm-tempo-truth-report.js --cache <フォルダ>   # 読んだ音の置き場所(既定は OS の一時フォルダ)
//
// 【なぜ要るか】社長 2026-12-03「譜面生成ツールの強化」。新曲のたびにテンポの自動判定が外れ、人が候補を比べて --bpm で決め直していた
//   (曲の一覧104曲のうち65曲が人の決めた値)。直すたびに「前より良いか」を数字で言えるよう、曲の一覧を正解表にして数える。
// 【正解表】曲の一覧(authoring/rhythm-song-registry.json)の analyzedTiming.bpm。人が決めた値(command・registered)と、
//   自動のまま採った値(detected)の両方。±1% 以内を当たりとする。
// 【読むだけ】曲の一覧・解析ファイル・譜面は何も書き換えない(既存の解析は作り直さない・tools/mode/CLAUDE.md ⑩-2)。
//   音から作った材料(打点らしさの波)だけを一時フォルダへ置き、音源の指紋(sha256)が同じなら使い回す。
// 【2026-12-03 の数字】直す前 74/104(71%)・人が決めた曲 37/67 → 直したあと 80/104(77%)・46/67(自動のまま採った曲は 37→34)。
//   直したのは「全部の候補を詰める(1段目も細かく)」「上限 300 BPM」「好む速さ 125→145」。
//   好む速さは、この表の当たりと、作った音の8本(rhythm-audio-general-check.js)を1本も外さないことの両方で選んだ。
//   もっと当たる値(165 で 84/104)もあったが、作った音の3拍子120を4拍子で読むので採らなかった。
'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const ROOT=path.resolve(__dirname,'../..');
const args=process.argv.slice(2),argOf=(n,d=null)=>{const i=args.indexOf(n);return i>=0&&i+1<args.length?args[i+1]:d;};
const tempoFile=path.resolve(argOf('--tempo',path.join(__dirname,'rhythm-audio-tempo-v3.js')));
const cacheDir=path.resolve(argOf('--cache',path.join(os.tmpdir(),'mh-tempo-truth-cache')));
const T=require(tempoFile);
const registry=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring','rhythm-song-registry.json'),'utf8')).songs||{};

const f32=b=>new Float32Array(new Uint8Array(Buffer.from(b,'base64')).buffer);
const b64=a=>Buffer.from(new Float32Array(a).buffer).toString('base64');
// 判定に要る材料だけを置く(打点らしさの波・テンポ用の波・帯ごとの大きさ)
const loadFeatures=async(id,entry)=>{
  const audio=path.join(ROOT,entry.audio);if(!fs.existsSync(audio))return null;
  const sha=crypto.createHash('sha256').update(fs.readFileSync(audio)).digest('hex');
  const file=path.join(cacheDir,`${id}-${sha.slice(0,16)}.json`);
  let j;
  if(fs.existsSync(file))j=JSON.parse(fs.readFileSync(file,'utf8'));
  else{
    const {audioFeatures}=require('./rhythm-audio-features-v3.js');
    const cwd=process.cwd();process.chdir(ROOT);
    const x=await audioFeatures(entry.audio);process.chdir(cwd);
    j={frames:x.frames,frameMs:x.frameMs,durationMs:x.durationMs,contrastRadius:x.contrastRadius,fftSize:x.fftSize,sampleRate:x.sampleRate,
      envelope:b64(x.envelope),pulse:b64(x.pulse),levelIsArr:Array.isArray(x.level),level:Array.isArray(x.level)?x.level.map(b64):b64(x.level)};
    fs.mkdirSync(cacheDir,{recursive:true});fs.writeFileSync(file,JSON.stringify(j));
    process.stderr.write(`読んだ: ${id}\n`);
  }
  const half=j.fftSize/2/j.sampleRate*1000;
  return {frames:j.frames,frameMs:j.frameMs,durationMs:j.durationMs,contrastRadius:j.contrastRadius,
    envelope:f32(j.envelope),pulse:f32(j.pulse),level:j.levelIsArr?j.level.map(f32):f32(j.level),
    frameToMs:f=>f*j.frameMs+half,msToFrame:ms=>Math.round((ms-half)/j.frameMs)};
};

(async()=>{
  const rows=[];
  for(const [id,entry] of Object.entries(registry)){
    const truth=entry&&entry.analyzedTiming&&Number(entry.analyzedTiming.bpm);
    if(!entry.audio||!Number.isFinite(truth))continue;
    const features=await loadFeatures(id,entry);if(!features)continue;
    const r=T.estimateTempo(features);const bpm=r?r.bpm:0;
    const near=v=>Math.abs(v/truth-1)<.01;
    rows.push({id,source:entry.analyzedTiming.source||'',truth,bpm:Math.round(bpm*100)/100,ratio:Math.round(bpm/truth*1000)/1000,
      hit:near(bpm),inCandidates:!!r&&(r.candidates||[]).some(c=>near(c.bpm))});
  }
  const count=f=>rows.filter(f).length,pct=(a,b)=>`${a}/${b}(${b?Math.round(a/b*100):0}%)`;
  const human=r=>r.source!=='detected';
  console.log(`テンポの自動判定の当たり(±1%): 全体 ${pct(count(r=>r.hit),rows.length)}`
    +` ・人が決めた曲 ${pct(count(r=>r.hit&&human(r)),count(human))}`
    +` ・自動のまま採った曲 ${pct(count(r=>r.hit&&!human(r)),count(r=>!human(r)))}`
    +` ・上位4候補に正解 ${pct(count(r=>r.inCandidates),rows.length)}`);
  if(args.includes('--miss'))for(const r of rows.filter(r=>!r.hit))
    console.log(`  ${r.id}\t${r.source}\t正解 ${r.truth}\t判定 ${r.bpm}\t比 ${r.ratio}${r.inCandidates?'\t(候補には在る)':''}`);
  process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
