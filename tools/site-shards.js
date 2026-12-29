// どの台も独立に作った配信物の全件照合。検査の結果の合算は wide-checks-merge.js が別に行う。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
function compare(dir,n) {
  const names = fs.readdirSync(dir).filter(f=>f.endsWith('.site')).sort();
  assert.deepEqual(names,Array.from({length:n},(_,i)=>'site-'+(i+1)+'.site').sort(),'各台の照合表が必要です');
  let expected, first;
  for (const name of names) {
    const table = fs.readFileSync(path.join(dir,name));
    const data = JSON.parse(table);
    const {files,count,bytes} = data;
    assert.ok(count>0 && bytes>0 && files && files['index.html'] && files['monster-hero/version.json'] &&
      files['monster-hero/index.html'] && files['monster-hero/asset-manifest.json'],'配信一覧の不足 '+name);
    if (expected) assert.ok(expected.equals(table),'配信物の差があります '+name);
    else { expected=table; first=data; }
  }
  // 全台が同じ内容なので、各行の形式と合計は一度だけ確かめる。
  const {files,count,bytes,derived} = first;
  assert.ok(Number.isSafeInteger(count) && count<=Object.keys(files).length &&
    Number.isSafeInteger(derived) && derived>0 && derived<=bytes,'配信一覧の生成物の件数または容量が不正です');
  let total=0;
  for (const [file,row] of Object.entries(files)) {
    assert.ok(Array.isArray(row) && row.length===2 && Number.isSafeInteger(row[0]) && row[0]>=0 &&
      typeof row[1]==='string' && /^[a-f0-9]{64}$/.test(row[1]),'配信一覧の大きさまたは照合値が不正です '+file);
    total+=row[0];
  }
  assert.ok(Number.isSafeInteger(bytes) && total===bytes,'配信一覧の合計容量が一致しません');
  console.log('配信一覧 '+n+'台が一致',createHash('sha256').update(expected).digest('hex'));
}
// 休みの台(文書だけの変更)は照合表を出さない。何台回したかは、台の結果の印から決める
function running(dir,total) {
  const idle = fs.readdirSync(dir).filter(f=>/^wide-checks-shard-\d+\.json$/.test(f))
    .map(f=>JSON.parse(fs.readFileSync(path.join(dir,f))).idle).filter(Boolean);
  assert.ok(idle.length<total,'照合する台がありません');
  assert.ok(idle.every(x=>x.of===total-idle.length),'休みの台の印が合いません');
  return total-idle.length;
}
module.exports={compare,running};
if (require.main===module) {
  // 休みを含む台の数は必ず渡す(PR は10・夜は4)。決め打ちにすると、増えた台の照合表を見落とす
  const [dir,total]=process.argv.slice(2);
  assert.ok(/^[1-9]\d*$/.test(total||''),'台の数が要ります: node tools/site-shards.js <台ごとの結果の場所> <台の数>');
  compare(dir,running(dir,Number(total)));
}
