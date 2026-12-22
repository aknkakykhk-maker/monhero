#!/usr/bin/env node
// 新しい作り方で、1曲ぶんの見本の譜面(5難易度)を1つの命令で作る(2026-12-22・見本の段階)。
//
//   node tools/mode/chart-make-v2.js --track <曲> --work <作業フォルダ> --stems-home <setup.sh で用意した場所> [--settings '{"MASTER だけの設定など":…}'] [--move auto|0〜2] [--from <段>]
//
// 段: stems(楽器ごとに分ける) → merge(解析へ書き足す) → generate(作る) → fix(自動修正) → lanes(句の動きで置き直す) → finish(手の仕上げ) → review(数字)
// 書き出しは作業フォルダだけ。ゲームのデータ・配信中の譜面・既存の解析には何も書かない。先に、いつもの解析(rhythm-audio-analyze-v3.js・layers)が要る。
'use strict';
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');
const arg=(n,f=null)=>{const i=process.argv.indexOf(n);return i>=0?process.argv[i+1]:f;};
const ROOT=path.resolve(__dirname,'..','..'),track=arg('--track'),work=path.resolve(arg('--work','')),home=arg('--stems-home');
if(!track||!arg('--work')){console.error('--track と --work を付ける');process.exit(1);}
if(work.startsWith(path.join(ROOT,'tools/mode/authoring'))||work.startsWith(path.join(ROOT,'monster-hero'))){console.error('作業フォルダは、解析の置き場所とゲームの外にする(配信中の物を上書きしない)');process.exit(1);}
const dashed=track.replace(/_/g,'-'),T=f=>path.join(__dirname,f),inDir=path.join(work,'analysis'),outDir=path.join(work,'charts'),stems=path.join(work,'stems',`${dashed}-v4-stems.json`);
const song=JSON.parse(fs.readFileSync(path.join(__dirname,'authoring/rhythm-song-registry.json'),'utf8')).songs[track];
if(!song){console.error(`曲の一覧に無い: ${track}`);process.exit(1);}
for(const d of [inDir,outDir,path.dirname(stems)])fs.mkdirSync(d,{recursive:true});
const settings=arg('--settings');if(settings)JSON.parse(settings);
// 盛り上がりに合わせて量を配る。もとの解析の小節の盛り上がりから4小節ずつの曲線を作り、生成器の「量の曲線」(refDensity)へ渡す。
//   3曲で試して、MASTER の盛り上がりと量の合い方が 0.61→0.67・0.66→0.69・0.46→0.65 になった(2026-12-22)。人が refDensity を渡したときはそちらを使う
const CURVE=1.2;
const withCurve=()=>{const own=settings?JSON.parse(settings):{};if(own.refDensity||song.refDensity)return own;
  const bars=JSON.parse(fs.readFileSync(path.join(inDir,`${dashed}-v3-audio.json`),'utf8')).structure.bars,curve=[];
  for(let i=0;i<bars.length;i+=4){const g=bars.slice(i,i+4),e=g.reduce((s,b)=>s+b.intensity,0)/g.length;curve.push([g[0].startMs,g[g.length-1].endMs,Math.round(100*(1-CURVE/2+CURVE*e))/10]);}
  return {refDensity:curve,refDensityDifficulties:['HARD','EXPERT','MASTER'],...own};};
const node=process.execPath,STEPS=[
  ['stems','楽器ごとに分ける',()=>{if(!home)throw new Error('--stems-home が要る(tools/mode/stems/setup.sh で用意)');return [path.join(home,'venv/bin/python'),[T('stems/stems.py'),'--audio',path.join(ROOT,song.audio),'--out',stems,'--work',path.join(work,'stems',dashed),'--pitch-model',path.join(home,'bp/basic_pitch/saved_models/icassp_2022/nmp.onnx')]];}],
  ['merge','解析へ書き足す',()=>[node,[T('stems/merge.js'),'--track',track,'--stems',stems,'--out',inDir]]],
  ['generate','譜面を作る',()=>[node,[T('rhythm-chart-v3-generate.js'),'--track',track,'--input-dir',inDir,'--output-dir',outDir,'--write','--flow','--chain-slide','--chain-shapes','all','--song-settings',JSON.stringify(withCurve())]]],
  // 自動修正は「押せない所が残った」ときも 1 で終わる。残りは手の仕上げが直すので、最後の点検で見る
  ['fix','自動修正',()=>[node,[T('rhythm-chart-v2-step7-autofix.js'),'--track',track,'--source','v3','--input-dir',outDir,'--output-dir',outDir,'--write'],true]],
  ['lanes','句の動きで置き直す',()=>[node,[T('rhythm-chart-phrase-lanes.js'),'--track',track,'--dir',outDir,'--analysis',inDir,'--move',arg('--move','auto'),'--write'],false,true]],
  ['finish','手の仕上げ',()=>[node,[T('rhythm-chart-flow-fix.js'),'--track',track,'--dir',outDir,'--mode','must','--write']]],
  ['review','数字を出す',()=>[node,[T('rhythm-chart-yardstick.js'),'--stems',path.dirname(stems),'--dir',outDir,'--tracks',track,'--difficulty','EASY,NORMAL,HARD,EXPERT,MASTER'],false,true]]];
const from=arg('--from','stems'),at=STEPS.findIndex(s=>s[0]===from);if(at<0){console.error(`段の名前: ${STEPS.map(s=>s[0]).join(' / ')}`);process.exit(1);}
const all=Date.now();
for(const [id,label,make] of STEPS.slice(at)){const t=Date.now(),[cmd,args,soft,show]=make(),r=spawnSync(cmd,args,{cwd:ROOT,encoding:'utf8',maxBuffer:64*1024*1024});
  fs.writeFileSync(path.join(work,`${dashed}.${id}.log`),(r.stdout||'')+(r.stderr||''));
  if(r.error||(r.status!==0&&!soft)){console.error(`✗ ${label}で止まった。記録: ${path.join(work,`${dashed}.${id}.log`)}\n${String(r.error||r.stderr||r.stdout).trim().split('\n').slice(-6).join('\n')}`);process.exit(1);}
  console.log(`✓ ${label} ${((Date.now()-t)/1000).toFixed(0)}秒`);if(show)console.log(r.stdout.trim());}
const {loadAuthoring,measureChart}=require('./rhythm-chart-review.js'),{charts,audio}=loadAuthoring(track,{dir:outDir});let bad=0;
for(const [d,c] of Object.entries(charts)){const m=measureChart(c,audio,{difficulty:d});if(m.impossible||m.heldBand||m.monsters!==4){bad++;console.log(`直す所 ${d}: 押せない ${m.impossible}・帯の中 ${m.heldBand}・モンスター ${m.monsters}個`);}}
console.log(`全部で ${((Date.now()-all)/1000).toFixed(0)}秒・${bad?`直す所のある譜面 ${bad}`:'押せない所・帯の中は0、モンスターは4個ずつ'}。譜面: ${outDir}`);
