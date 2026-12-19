// Read two text hunks from disk and apply the exact diff to strings. No files are modified.
'use strict';
const fs=require('node:fs'), assert=require('node:assert/strict');
const parts=['13-bgm-and-rhythm-settings.jsx','30-rhythm-play.jsx'];
const patch=fs.readFileSync(__dirname+'/log.patch','utf8').trimEnd().split(/^--- a\//m).slice(1);
assert.equal(patch.length,2);
function source(index,changed=false){
  const filename='monster-hero/src/parts/'+parts[index];
  let text=fs.readFileSync(filename,'utf8');
  if(changed){
    assert(patch[index].startsWith(filename+'\n'));
    for(const h of patch[index].trimEnd().split(/^@@ .+ @@\n/m).slice(1)){
      const lines=h.replace(/\n$/,'').split('\n');
      const keep=prefix=>lines.filter(x=>x[0]!==prefix).map(x=>x.slice(1)).join('\n');
      assert.equal(text.split(keep('+')).length,2);
      text=text.replace(keep('+'),()=>keep('-'));
    }
  }
  return text;
}
function helpers(changed){
  const text=source(0,changed);
  return text.slice(text.indexOf('const RHYTHM_LIVE_LOG_SECTIONS ='),text.indexOf('// ===== ラッキーラッシュ'));
}
module.exports={source,helpers};
