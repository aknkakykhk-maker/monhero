#!/usr/bin/env node
// 新しい作り方で、1曲ぶんの見本の譜面(5難易度)を1つの命令で作る(2026-12-22・見本の段階)。
//
//   node tools/mode/chart-make-v2.js --track <曲> --work <作業フォルダ> --stems-home <setup.sh で用意した場所> [--settings '{"MASTER だけの設定など":…}'] [--move auto|0〜2] [--style rock|electro|ballad|folk|cute|pop] [--from <段>]
//
// 段: stems(楽器ごとに分ける) → merge(解析へ書き足す) → make(作る・自動修正・句の動きの置き直し・手の仕上げを、量の曲線3通りで) → review(数字)
// 書き出しは作業フォルダだけ。ゲームのデータ・配信中の譜面・既存の解析には何も書かない。先に、いつもの解析(rhythm-audio-analyze-v3.js・layers)が要る。
'use strict';
const fs=require('fs'),path=require('path');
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
//   どの強さが合うかは曲と難易度で違うので、CURVES の3通りを作って、難易度ごとに良い方を選ぶ(選び方は pick。数字は picked.json に残る)
// 「盛り上がりの曲線の強さ-場面の量の強弱」。弱い組は、低い難易度がサビだけ急に難しくならないため
const CURVES=['0.4-0.3','1.2-0.4','1.2-1','1.8-1'];
const withCurve=key=>{const [CURVE,SCENE]=key.split('-').map(Number);const own=settings?JSON.parse(settings):{};if(own.refDensity||song.refDensity)return own;
  const analysis=JSON.parse(fs.readFileSync(path.join(inDir,`${dashed}-v3-audio.json`),'utf8')),bars=analysis.structure.bars,curve=[];
  const scenes=analysis.scenes,{faceAt}=require('./rhythm-chart-scenes.js'),step=4;
  for(let i=0;i<bars.length;i+=step){const g=bars.slice(i,i+step),e=g.reduce((s,b)=>s+b.intensity,0)/g.length;curve.push([g[0].startMs,g[g.length-1].endMs,Math.round(100*Math.max(.3,1-CURVE/2+CURVE*e))/10]);}
  // 場面の見立てが静かでも、実際に音が大きい小節は量を減らさない(大きい前奏を Aメロと見て薄くしていた)。落ちサビだけは決めたとおり減らす
  const order=bars.map(b=>b.intensity).sort((x,y)=>x-y),loud=b=>{const e=bars.find(x=>x.bar===b);return e?order.filter(v=>v<e.intensity).length/Math.max(1,order.length-1):.5;};
  const sceneRates=scenes?Object.fromEntries(Object.keys(scenes.byBar).map(b=>{const f=faceAt(scenes,b),cut=f.rate<1&&f.scene!=='drop'?1-loud(Number(b)):1;return [b,Math.round(100*(1+SCENE*(f.rate-1)*cut))/100];})):undefined;
  return {sceneRates,refDensity:curve,refDensityDifficulties:['EASY','NORMAL','HARD','EXPERT','MASTER'],...own};};
const node=process.execPath;
// 1通りぶん: 作る → 自動修正 → 句の動きで置き直す → 手の仕上げ
const variant=(k,dir)=>[
  ['generate',[T('rhythm-chart-v3-generate.js'),'--track',track,'--input-dir',inDir,'--output-dir',dir,'--write','--flow','--chain-slide','--chain-shapes','all','--song-settings',JSON.stringify(withCurve(k))]],
  ['faces',[T('rhythm-chart-scenes.js'),'--track',track,'--dir',dir,'--analysis',inDir]],
  // 自動修正は「押せない所が残った」ときも 1 で終わる。残りは手の仕上げが直すので、最後の点検で見る
  ['fix',[T('rhythm-chart-v2-step7-autofix.js'),'--track',track,'--source','v3','--input-dir',dir,'--output-dir',dir,'--write'],true],
  ['lanes',[T('rhythm-chart-phrase-lanes.js'),'--track',track,'--dir',dir,'--analysis',inDir,'--move',arg('--move','auto'),'--write']],
  ['finish',[T('rhythm-chart-flow-fix.js'),'--track',track,'--dir',dir,'--mode','must','--write']]];
const run=(cmd,args)=>new Promise(done=>{const c=require('child_process').spawn(cmd,args,{cwd:ROOT});let out='';c.stdout.on('data',d=>out+=d);c.stderr.on('data',d=>out+=d);c.on('error',e=>done({status:1,out:out+e}));c.on('close',status=>done({status,out}));});
const fail=(label,out,log)=>{console.error(`✗ ${label}で止まった。記録: ${log}\n${String(out).trim().split('\n').slice(-6).join('\n')}`);process.exit(1);};
const DIFFS=['EASY','NORMAL','HARD','EXPERT','MASTER'],fixedName=d=>`${dashed}-v3-fixed-${d.toLowerCase()}.json`;
const makeAll=async()=>{
  await Promise.all(CURVES.map(async k=>{const dir=path.join(work,'variants',String(k));fs.mkdirSync(dir,{recursive:true});let log='';
    for(const [id,args,soft] of variant(k,dir)){const r=await run(node,args);log+=`== ${id}\n${r.out}`;const file=path.join(work,`${dashed}.make-${k}.log`);fs.writeFileSync(file,log);if(r.status!==0&&!soft)fail(`譜面を作る(${id}・強さ${k})`,r.out,file);}}));
  const {loadAuthoring,measureChart}=require('./rhythm-chart-review.js'),picked={};
  for(const d of DIFFS){const rows=CURVES.map((k,rankOfCurve)=>{const L=loadAuthoring(track,{dir:path.join(work,'variants',String(k)),difficulties:[d]}),m=measureChart(L.charts[d],L.audio,{difficulty:d});
      const bad=(m.impossible||0)+(m.heldBand||0)+(m.monsters===4?0:1);
      // 押せない所などがあれば選ばない。次に盛り上がりとの合い方。届きにくい所・交差・跳びは100ノーツあたりで少し引き、差が小さければ弱い曲線を採る
      return {k,score:Math.round(((m.energyCorr||0)-.03*(m.reach+2*m.cross+.3*m.jump)/m.notes*100-.01*rankOfCurve-10*bad)*1000)/1000,energy:m.energyCorr,reach:m.reach,cross:m.cross,jump:m.jump,notes:m.notes,level:m.level};});
    // 低い段は易しいまま: いちばん易しい組より上がった Lv. の分を引く(EASY〜HARD は重く、EXPERT・MASTER は軽く)
    const low=Math.min(...rows.map(r=>r.level)),lv=d==='MASTER'?.006:d==='EXPERT'?.012:.04;for(const r of rows)r.score=Math.round((r.score-lv*(r.level-low))*1000)/1000;
    rows.sort((x,y)=>y.score-x.score);
    picked[d]={curve:rows[0].k,tried:rows};fs.copyFileSync(path.join(work,'variants',rows[0].k,fixedName(d)),path.join(outDir,fixedName(d)));}
  fs.writeFileSync(path.join(work,'picked.json'),JSON.stringify(picked,null,1));
  console.log('選んだ曲線の強さ: '+DIFFS.map(d=>`${d} ${picked[d].curve}(合い方 ${picked[d].tried[0].energy})`).join(' / '));};
const STEPS=[
  ['stems','楽器ごとに分ける',()=>{if(!home)throw new Error('--stems-home が要る(tools/mode/stems/setup.sh で用意)');return [path.join(home,'venv/bin/python'),[T('stems/stems.py'),'--audio',path.join(ROOT,song.audio),'--out',stems,'--work',path.join(work,'stems',dashed),'--pitch-model',path.join(home,'bp/basic_pitch/saved_models/icassp_2022/nmp.onnx')]];}],
  ['merge','解析へ書き足す',()=>[node,[T('stems/merge.js'),'--track',track,'--stems',stems,'--out',inDir,...(arg('--style')?['--style',arg('--style')]:[])]]],
  ['make','譜面を3通り作って選ぶ',null],
  ['review','数字を出す',()=>[node,[T('rhythm-chart-yardstick.js'),'--stems',path.dirname(stems),'--dir',outDir,'--tracks',track,'--difficulty',DIFFS.join(',')],true]]];
const from=arg('--from','stems'),at=STEPS.findIndex(s=>s[0]===from);if(at<0){console.error(`段の名前: ${STEPS.map(s=>s[0]).join(' / ')}`);process.exit(1);}
(async()=>{
const all=Date.now();
for(const [id,label,make] of STEPS.slice(at)){const t=Date.now();
  if(!make)await makeAll();
  else{const [cmd,args,show]=make(),r=await run(cmd,args),log=path.join(work,`${dashed}.${id}.log`);fs.writeFileSync(log,r.out);if(r.status!==0)fail(label,r.out,log);if(show)console.log(r.out.trim());}
  console.log(`✓ ${label} ${((Date.now()-t)/1000).toFixed(0)}秒`);}
const {loadAuthoring,measureChart}=require('./rhythm-chart-review.js'),{charts,audio}=loadAuthoring(track,{dir:outDir});let bad=0;
for(const [d,c] of Object.entries(charts)){const m=measureChart(c,audio,{difficulty:d});if(m.impossible||m.heldBand||m.monsters!==4){bad++;console.log(`直す所 ${d}: 押せない ${m.impossible}・帯の中 ${m.heldBand}・モンスター ${m.monsters}個`);}}
console.log(`全部で ${((Date.now()-all)/1000).toFixed(0)}秒・${bad?`直す所のある譜面 ${bad}`:'押せない所・帯の中は0、モンスターは4個ずつ'}。譜面: ${outDir}`);
})().catch(e=>{console.error(e.stack||e);process.exit(1);});
