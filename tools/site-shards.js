// 4台が独立に作った配信物の全件照合。検査の結果の合算は wide-checks-merge.js が別に行う。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
function compare(dir,n) {
  const names = fs.readdirSync(dir).filter(f=>f.endsWith('.site')).sort();
  assert.deepEqual(names,Array.from({length:n},(_,i)=>'site-'+(i+1)+'.site').sort(),'各台の照合表が必要です');
  let expected;
  for (const name of names) {
    const table = fs.readFileSync(path.join(dir,name));
    const {files,count,bytes} = JSON.parse(table);
    assert.ok(count>0 && bytes>0 && files['index.html'] && files['monster-hero/version.json'] &&
      files['monster-hero/index.html'] && files['monster-hero/asset-manifest.json'],'配信一覧の不足 '+name);
    if (expected) assert.ok(expected.equals(table),'配信物の差があります '+name);
    else expected=table;
  }
  console.log('配信一覧 '+n+'台が一致',createHash('sha256').update(expected).digest('hex'));
}
module.exports={compare};
if (require.main===module) compare(process.argv[2],4);
