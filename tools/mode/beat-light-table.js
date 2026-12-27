// 同じ条件にそろえた前後の表。結果ディレクトリを1つ渡し、標準出力を保存する。
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const dir=process.argv[2];
const data=fs.readdirSync(dir).filter(f=>/^\d+\.json$/.test(f)).map(f=>JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));
assert(data.length);
const sum=a=>a.reduce((s,x)=>s+x,0);
const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
const fmt=x=>String(+x.toFixed(3));
function line(info,k){
  const rows=info.rows.map(pair=>pair[k]);
  const med=fn=>median(rows.map(fn));
  const dist=key=>[med(a=>a[key][0]),med(a=>a[key][1]),Math.max(...rows.map(a=>a[key][2]))].map(fmt).join(' / ');
  const frames=sum(rows.map(r=>r.frames));
  const draws=sum(rows.map(r=>sum(Object.entries(r.draws).filter(([n])=>n!=='clear'&&n!=='clearRect').map(([,v])=>v))));
  const calls=fmt(draws/frames);
  const heap=fmt(Math.max(...rows.flatMap(a=>a.heapMiB)));
  const gc=[sum(rows.map(a=>a.gc[0])),sum(rows.map(a=>a.gc[1])),Math.max(...rows.map(a=>a.gc[2]))].map(fmt).join(' / ');
  const size=[med(a=>a.attachedPx),med(a=>a.livePx)].join(' / ');
  return [dist('interval'),dist('work'),calls,size,heap,gc,fmt(sum(rows.map(a=>a.taskMs))/frames)].join(' | ');
}
const samples=new Map();
const pair=data[0].rows[0].length===2;
console.log('| 条件 | 版 | 合図の間隔 ms | 処理 ms | 描画/コマ | 面 px | ヒープ MiB | GC | タスク ms/コマ |');
console.log('|---|---|---|---|---:|---|---:|---|---:|');
const weight=a=>median(a.rows.map(([r])=>r.interval[1]));
for(const info of data.sort((a,b)=>weight(b)-weight(a))){
  const i=info.index;
  assert.equal(info.rows[0].length,pair?2:1);
  assert.deepEqual(info.photos[0],info.photos.at(-1));
  if(pair)assert(info.rows.length>=5);
  for(const row of info.rows){
    assert.equal(row[0].time,row.at(-1).time);
    assert.equal(row[0].judgments,row.at(-1).judgments);
    for(const [fn,n] of row[0].self||[]){
      if(/^(?:\(program\)|\(idle\)|匿名|V\.frame|c\.port1\.onmessage|postMessage)@/.test(fn))continue;
      samples.set(fn,(samples.get(fn)||0)+n);
    }
  }
  console.log('| '+i+' | 前 | '+line(info,0)+' |');
  if(pair)console.log('| '+i+' | 後 | '+line(info,1)+' |');
}
if(samples.size){
  console.log('\n| 関数と行 | 自己サンプル数 |\n|---|---:|');
  for(const [fn,n] of [...samples].sort((a,b)=>b[1]-a[1]).slice(0,10)){
    console.log('| `'+fn+'` | '+n+' |');
  }
}
