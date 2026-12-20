'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const root=process.argv[2]||'more',out=process.argv[3]||'bundle',rows=[],details={};
const mean=xs=>xs.reduce((a,b)=>a+b,0)/xs.length;
const mid=xs=>{const a=xs.slice().sort((a,b)=>a-b);return (a[5]+a[6])/2};
for(const w of [320,390,844]){
 const q=details[w]=JSON.parse(fs.readFileSync(path.join(root,String(w),'mounts.json'),'utf8'));
 assert.equal(q.runs.length,12);
 const sets=['current','standard','proposed'].map(key=>q.runs.map(r=>mean(r[key].seq.map(y=>y[1]))));
 const [a,b,c]=sets;
 const win=(x,y)=>x.filter((v,i)=>v<y[i]).length;
 rows.push('| '+[w,...sets.map(x=>mid(x).toFixed(1)),win(c,a),win(c,b)].join(' | ')+' |');
}
const md=['# 図鑑を開く時間の追試','',
 '初回の比較で縦と横で結果が分かれたので、7部位203枚を開く操作だけを取り出し、測る順を入れ替えて確認しました。数値は配置計算までのミリ秒です。','',
 '| 幅 | 現在 | 案から行の指定を除く | 提出した案 | 提出した案が現在より短い組 | 行の指定ありの方が短い組 |',
 '|---|---|---|---|---|---|',...rows,'',
 '現在と案に加え、試作の色見本に対してだけブラウザ上で行の指定を元の auto に戻した画面を用意。3通りを測る順の全6パターンを2周します。各12回の平均を12組取り、組ごとの平均の中央値を表示しました。3画面×3条件×12組×12回、合計1,296回。毎回ボタン203枚を確認し、各組の3画面で色見本の高さ、行の大きさ、スクロール領域の高さの一致を確かめました。','',
 'この表は図鑑を開き直したときのばらつきの検討用です。写真、音、照合、ほかの操作を含む[本計測](./times.md)はこの追試と混ぜずに載せています。','',
 '[追試の記録](./mounts.json) ／ [検査用のコード](./mounts.cjs) ／ [実行環境](./README.md)',''];
fs.writeFileSync(path.join(out,'mounts.json'),JSON.stringify(details,null,1)+'\n');fs.writeFileSync(path.join(out,'mounts.md'),md.join('\n'));
if(path.resolve(__dirname)!==path.resolve(out))fs.copyFileSync(path.join(__dirname,'mounts.cjs'),path.join(out,'mounts.cjs'));
console.log(rows.join('\n'));
