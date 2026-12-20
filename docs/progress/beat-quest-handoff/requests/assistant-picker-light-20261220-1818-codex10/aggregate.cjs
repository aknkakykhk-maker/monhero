'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const root=path.resolve(process.argv[2]||'actual'),out=path.resolve(process.argv[3]||'bundle');
const modes=['wear','dex','tab'],sizes=[320,390,844],names={wear:'助手の着替え',dex:'図鑑（7部位）',tab:'マスモン（1部位）'};
const labels={mount:'開く',switch:'みゅあ・ききの切替',lock:'未所持の服の説明',alpha:'濃さ60・65%の切替',color:'赤と青の切替'};
const scenes={'wear-default':'着替えの入口','wear-master':'解放の条件','wear-changed':'ハロウィンの魔女を着用','dex-default':'図鑑のフロリエル（変身後）','dex-blue':'図鑑で①を青、濃さ56%','dex-region7':'①をカスタム、⑦を紫、濃さ35%','tab-default':'マスモンの染色','tab-before3':'変身前の③を赤に変更','tab-blue':'変身後の①を青、濃さ56%'};
const pick=(w,version,mode)=>JSON.parse(fs.readFileSync(path.join(root,String(w),version+'-'+mode+'.json')));
const median=a=>{a=a.slice().sort((a,b)=>a-b);const i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2};
const r=x=>Number(x.toFixed(3)),fmt=x=>Number(x).toFixed(1),mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const table={},sounds={},trace={},summary={},details={},positions={},sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const headings=Object.entries(scenes).map(([scene,title])=>[title,...sizes.map(w=>'['+w+' 現在](./'+w+'/before-'+scene+'.png)・[案](./'+w+'/after-'+scene+'.png)')]);
for(const w of sizes){
 const dest=path.join(out,String(w));fs.mkdirSync(dest,{recursive:true});
 const audio=sounds[w]={},spots=positions[w]={},numbers=details[w]={};
 for(const mode of modes){
  const a=pick(w,'before',mode),b=pick(w,'after',mode);
  assert(!a.prototype&&b.prototype);
  assert.equal(a.browser,b.browser);assert.equal(a.screens.length,3);
  for(const q of [a,b]){
   assert.deepEqual(q.storage,q.after);assert.deepEqual(q.errors,[]);assert.deepEqual(q.exceptions,[]);
   assert.equal(q.stats.length,8);
   for(const sample of q.stats)for(const list of Object.values(sample))assert.equal(list.length,12);
  }
  assert.deepEqual(a.storage,b.storage);assert.deepEqual(a.steps,b.steps);assert.deepEqual(a.screens,b.screens);
  for(const {name,text,...sound} of a.screens){
    assert.ok(scenes[name]);assert.deepEqual(sound.volume.gamePct,{bgm:38,se:54});
    const photos=['before','after'].map(version=>fs.readFileSync(path.join(root,String(w),version+'-'+name+'.png')));
    if(!photos[0].equals(photos[1]))console.log('DIFF',w,name);
    assert.ok(photos[0].equals(photos[1]),'photos '+w+' '+name);
    audio[name]={before:sound,after:b.screens.map(({name:ns,text,...rest})=>({ns,rest})).find(x=>x.ns===name).rest};
    spots[name]={before:sha(photos[0]),after:sha(photos[1]),text};
    for(const [i,v] of ['before','after'].entries())fs.copyFileSync(path.join(root,String(w),v+'-'+name+'.png'),path.join(dest,v+'-'+name+'.png'));
  }
  numbers[mode]={chromium:a.browser,width:w,height:a.H,steps:a.steps,storage:a.storage,traceBefore:a.trace,traceAfter:b.trace,framesBefore:a.frames,framesAfter:b.frames,before:a.stats,after:b.stats};
  for(const task of a.info.tasks){
    const id=mode+'-'+task;
    if(!table[id])table[id]={mode,task,result:{}};
    const summarize=q=>{
      const blocks=[0,1].map(field=>q.stats.map(s=>mean(s[task].map(v=>v[field]))));
      const stats=blocks.map(g=>({median:r(median(g)),min:r(Math.min(...g)),max:r(Math.max(...g)),blockMeans:g.map(r)}));
      const trace=Object.fromEntries(Object.entries(q.trace[task]).map(([k,v])=>[k,v/2]));
      return {javascript:stats[0],layout:stats[1],trace}
    };
    const before=summarize(a),after=summarize(b),wins=before.layout.blockMeans.filter((v,i)=>v>after.layout.blockMeans[i]).length;
    const row=table[id].result[w]={before,after,wins,delta:r(before.layout.median-after.layout.median)};
    if(mode!=='wear')assert.equal(after.trace.palette,task==='mount'?a.info.count:task==='alpha'?0:29);
    if(mode==='wear')assert.equal(after.trace.costume,task==='lock'?0:4);
  }
 }
}
const ts=Object.values(table);for(const entry of ts)entry.delta=median(Object.values(entry.result).map(v=>v.delta));
ts.sort((a,b)=>b.delta-a.delta);
const line=row=>'| '+row.join(' | ')+' |',header=xs=>[line(xs),line(xs.map(()=> '---'))],shots=[];
const change=(b,a)=>fmt(b)+' → '+fmt(a);
const md=['# 操作時間と作り直す札の枚数','','各12回の平均を8組ずつ取り、組ごとの平均の中央値をミリ秒で示します。現在 → 試作の順です。速くなった組は同じ順番の8組のうち試作が短かった数です。値が近いときや速くなった組が少ないときは効果を断定できません。','','## 画面の配置計算までの時間','','3サイズの短縮時間の中央値が大きい順。開く時はボタンを押す直前からで、絵が読み終わるまでは含めません。','','...'];
const rows=[];
for(const {mode,task,result,delta} of ts){
 const k=mode==='wear'?'costume':'palette',common=result[390];
 const counts=common.before.trace[k]+' → '+common.after.trace[k];
 const row=[names[mode],labels[task],counts,...sizes.map(w=>change(result[w].before.layout.median,result[w].after.layout.median)),sizes.map(w=>result[w].wins).join('・')];
 rows.push(row);console.log(row.join('  '));
}
md.pop();md.push(...header(['画面','操作','作り直す札','幅320','縦390','横844','速くなった組（各8組）']),...rows.map(line),'','## JavaScriptの更新とばらつき','','下の範囲は配置計算まで含む各組平均の最小値と最大値です。','',...header(['画面','操作','幅','JavaScriptだけ','配置までの範囲・現在','同・試作','React要素（個）']));
for(const {mode,task,result} of ts)for(const w of sizes){
 const {before:a,after:b}=result[w];
 const spread=x=>fmt(x.layout.min)+'～'+fmt(x.layout.max);
 md.push(line([names[mode],labels[task],w,change(a.javascript.median,b.javascript.median),spread(a),spread(b),a.trace.elements+' → '+b.trace.elements]));
}
md.push('','## 図鑑を開いた直後の確認','','1組につき5回、閉じる・開くのたびに2回ずつ画面の更新を待ちました。7部位が並び、最初の部位の色ボタンに高さがあることを毎回確認しました。時刻は各組平均の中央値、単位はミリ秒です。右4列は閉じる操作も含めた往復1回分です。','',...header(['画面','開いて2回目の更新まで','配置計算','スタイル再計算','スクリプト','処理全体']));
for(const w of sizes){
 const {framesBefore,framesAfter}=details[w].dex;
 for(const frames of [framesBefore,framesAfter]){
  assert.equal(frames.length,8);assert(frames.every(x=>x.pairs===5&&x.elapsed.length===5));
 }
 const results=['elapsed','layout','style','script','task'].map(key=>{
  const v=[framesBefore,framesAfter].map(frames=>median(frames.map(f=>key==='elapsed'?mean(f.elapsed):f[key])));
  return change(...v);
 });
 md.push(line([w,...results]));console.log('frames',w,...results);
}
md.push('','[計算の内訳](./summary.json)　／　[全試行と操作記録](./samples.json)　／　[測り方](./README.md)','');
shots.push('# 同じ操作をしたときの全画面','','PNGそのものを前後で照合。全27組で全バイトが同じです。写真の切り出しや重ね合わせはしていません。','',...header(['場面','幅320×568','縦390×844','横844×390']),...headings.map(line),'','[照合した検証値と表示文](./photos.json)　／　[音量と曲名](./levels.json)','');
const write=(n,body)=>fs.writeFileSync(path.join(out,n),typeof body==='string'?body:JSON.stringify(body,null,1)+'\n');
write('summary.json',ts);write('samples.json',details);write('levels.json',sounds);write('photos.json',positions);write('photos.md',shots.join('\n'));write('times.md',md.join('\n'));
