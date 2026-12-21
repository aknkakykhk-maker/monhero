// 旧方式の作業枝で実行。原稿の三者統合案だけを新しい場所に出す。作業枝と順番表は変更しない。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync,spawnSync} = require('node:child_process');
const assert = require('node:assert/strict');
const {migrationSources} = require('./site-proof');
const git = (...args) => execFileSync('git',args,{encoding:'utf8',maxBuffer:8<<20});
const sha = ref => git('rev-parse','--verify','--end-of-options',ref+'^{commit}').trim();
const old = ref => git('show',ref+':monster-hero/index.html');
function propose(main='origin/main') {
  const head = sha('HEAD'), incoming = sha(main);
  const base = git('merge-base',head,incoming).trim();
  const template = 'tools/site-source.html';
  assert.ok(!git('ls-tree',head,'--',template),'移行済みの枝です');
  assert.ok(!git('status','--porcelain'),'先に未記録の変更を確認してください');
  const inputs = [...migrationSources(old(head),old(base)),git('show',incoming+':'+template)];
  fs.mkdirSync('tools/out',{recursive:true});
  const dir=fs.mkdtempSync('tools/out/site-migrate-');
  const paths = ['作業枝','共通の版','取り込み先'].map((name,i)=>{
    const file=path.join(dir,name+'.html');
    fs.writeFileSync(file,inputs[i]);
    return file;
  });
  const result = spawnSync('git',['merge-file','-p','--diff3',...paths],{encoding:'utf8',maxBuffer:8<<20});
  assert.ok(result.status!==null && result.status>=0 && result.status<=127,'HTMLの統合に失敗しました');
  fs.writeFileSync(path.join(dir,'site-source.html'),result.stdout);
  console.log('作業枝',head,'共通の版',base,'取り込み先',incoming);
  console.log('原稿の統合案',dir+'/site-source.html','競合',result.status,'か所。変更を照合してから移してください');
  return result.status===0;
}
module.exports={propose};
if (require.main===module && !propose(process.argv[2])) process.exitCode=1;
