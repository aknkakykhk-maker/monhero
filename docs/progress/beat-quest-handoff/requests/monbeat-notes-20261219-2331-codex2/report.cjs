'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=file=>JSON.parse(fs.readFileSync(path.join(__dirname,file+'.json')));
const all=['base','ring','prism'],widths=[390,844,320];
const groups={dense:'連打と同時押し',chain:'長押しとCHAIN SLIDE',sky:'地上から空中へ',pressed:'2本を長押し中',touch:'地上と空中をタップ中'};
const s=read('bench'),table=['# Canvas 2D 描画命令の比較','',
'各欄は現在、①星環、②星晶の順です。回数が少ないほど、JavaScript から Canvas に絵を描くよう頼む回数が減ります。1回にかかる時間は命令によって異なります。','',
'## 演奏写真と同じ1コマ','',
'同じ演奏の描画を止め、判定・コンボの画像、位置、大きさ、透け方を含めて再描画。初回欄には、試作のノーツや押下の光を別の板に描いておく分も含みます。現行の絵と共通部品は演奏中に準備済みです。2回目と3回目は各命令の回数が一致しました。最初の数字を押すと記録を開けます。','',
'| 画面 | 場面 | 現在 | ① | ② | 初回　現在 / ① / ② |','|---|---|---:|---:|---:|---|'];
const totals=[0,0,0];
for(const w of widths){
 for(const [key,label] of Object.entries(groups)){
  const file='screens/'+key+'-'+w,d=read(file);
  assert(d.labels.length&&d.hud&&d.canvas===2*w&&d.trace.length);
  assert(d.geo['judgment-line']&&d.geo['judgment-display']&&d.geo['combo-box']);
  if(key==='chain'||key==='pressed'){
   assert(d.trace.some(n=>n.time===22763&&n.type==='HOLD'&&n.end===23672));
   assert(d.trace.some(n=>n.time===22763&&n.type==='SLIDE'&&n.end===23672&&n.nodes>=6&&n.endFlick));
  }
  if(key==='pressed')assert.equal(d.trace.filter(n=>n.pressed).length,2);
  if(key==='sky')assert(d.trace.some(n=>n.inAir&&n.segments>=100));
  if(key==='touch'){
   assert(d.trace.some(n=>n.sky>0&&n.flick==='left'));
   assert(d.trace.some(n=>n.sky>0&&n.type==='TAP'));
   for(const skin of ['ring','prism']){
    assert.equal(d.measure[skin].a.laneLights,1);
    assert.equal(d.measure[skin].a.skyLights,1);
   }
  }
  const warm=[],first=[];
  for(const [i,skin] of all.entries()){
   const {first:c,a,b}=d.measure[skin];
   for(const x of [c,a,b])assert.deepEqual(x.positions,d.geo);
   assert.deepEqual(a.counts,b.counts);
   assert(a.counts.total>0);
   warm.push(a.counts.total);first.push(c.counts.total);totals[i]+=a.counts.total;
  }
  table.push('| '+w+' | '+label+' | ['+warm[0]+']('+file+'.json) | '+warm.slice(1).join(' | ')+' | '+first.join(' / ')+' |');
 }
}
table.push('','タップの光は指を置いた範囲をレーンの奥へ延ばします。長押しとスライドの追従中はその光を消す現行の規則を守り、押しているノーツの両端を光らせます。','',
'## 種類別の見本1個','',
'2回目の回数を表示。種類ごとの初回は [縦390](screens/types-390.json)・[横844](screens/types-844.json)・[幅320](screens/types-320.json) にあります。見本を上から順に描くため、初回でも上の行で作った絵が使える場合があります。','',
'| 見本 | 現在 | ① | ② |','|---|---:|---:|---:|');
const examples=widths.map(w=>read('screens/types-'+w));
assert.equal(Object.keys(examples[0]).length,20);
for(const [id,row] of Object.entries(examples[0])){
 const warm=all.map(k=>row[k].warm);
 for(const x of examples)assert.deepEqual(all.map(k=>x[id][k].warm),warm);
 table.push('| '+row.name+' | '+warm.join(' | ')+' |');
}
table.push('','## HELLの同じ8秒間を480時点で描く','',
'「MŪ：偽りの凱歌」の22.567秒以上30.567秒未満に始まる80個、タップ79個とフリック1個。1/60秒刻みで同じ位置を先に算出し、押す時刻を過ぎたノーツを除外。縦390、速度6（2,150 ms）、判定線中央は上から '+s.hit+' px。全80個、延べ'+s.heads.toLocaleString('en-US')+'個を描きました。','',
'| 方式 | 描画命令数 | 現在からの削減 | 命令を出す時間の中央値 | 最小〜最大 |','|---|---:|---:|---:|---:|');
for(const [i,k] of all.entries()){
 const {calls,medianMs,min,max}=s.summary[k];
 assert.equal(calls,s.calls[k].total);
 table.push('| '+['現在','① 星環','② 星晶'][i]+' | '+calls.toLocaleString('en-US')+' | '+(i?(100*(1-calls/s.summary.base.calls)).toFixed(1)+'%':'—')+' | '+medianMs+' ms | '+min+'〜'+max+' ms |');
}
table.push('','[計測コード](bench.cjs)・[全試行](bench.json)。各方式を1回ずつ描いて絵を準備。3方式の全6通りの順番でそれぞれ6回、480時点分の begin、drawNote、end を呼ぶ区間を計測。呼び出し数は時間計測のあとで別に記録しました。背景、レーン、判定の文字、合成終了待ち、入力、音声は対象外です。コマ間隔やiPhoneの遅延には換算できません。','',
'全表で数えたのは drawImage、fill、stroke、fillRect、strokeRect、clearRect、fillText、strokeText、putImageData の9種です。パスの頂点数、色の設定、CSS、SVG、GPU側の処理は含みません。');
console.log('15 scenes',totals,'20 swatches x 3 widths, HUD and gameplay geometry OK');
fs.writeFileSync(path.join(__dirname,'counts.md'),table.join('\n')+'\n');
