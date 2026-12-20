// 現在の配信用ツリーは読取専用とし、空の作業場所で同じ物を作る。
// node tools/site-proof-trial.js /tmp/monhero-site-1 （未作成の場所）
'use strict';
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {source, generated} = require('./site-proof');
const root = path.resolve(__dirname, '..');
const input = process.argv[2];
assert.ok(input,'空の作業場所を指定してください');
const trial = path.resolve(input);
assert.ok(!fs.existsSync(trial) && !trial.startsWith(root+'/'),'リポジトリの外の新しい場所を指定してください');
const site = path.join(trial,'src');
fs.mkdirSync(trial);
fs.mkdirSync(site);
const expected = path.join(trial,'expected.json');
const call = (cwd,...args) => execFileSync(process.execPath,args,{cwd,stdio:'inherit'});
const here = (...args) => call(root,...args);
const there = (...args) => call(site,...args);
const stamp = JSON.parse(fs.readFileSync(path.join(root,'monster-hero/version.json'),'utf8')).build;
// ここで組み立てる版は、履歴から独立に確定した時刻と一致させる。
require('./site-release').verifyInputs();
assert.match(stamp, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
process.env.MH_SITE_SOURCE_DATE_EPOCH = String(Date.parse(stamp.replace(' ','T')+':00+09:00')/1000);
here('tools/build.js','--check');
here('tools/site-proof.js','record',expected);
const list = execFileSync('git',['ls-files','-z','--','index.html','monster-hero','tools','supabase'],{
  cwd:root,encoding:'utf8',maxBuffer:32<<20
}).split('\0').filter(Boolean);
const included = new Set();
for (const name of new Set(list)) {
  assert.ok(!generated(name),'配信物が記録されています '+name);
  if (name.startsWith('tools/') && !/\.(?:[cm]?js|json|txt|py|css|html)$/.test(name)) continue;
  const to = path.join(site,name);
  fs.mkdirSync(path.dirname(to),{recursive:true});
  fs.copyFileSync(path.join(root,name),to);
  included.add(name);
}
const original = JSON.parse(fs.readFileSync(expected,'utf8'));
const omitted = Object.keys(original.files).filter(f=>!included.has(f));
assert.equal(omitted.length,original.count);
assert.ok(omitted.every(generated),'編集元が不足しています');
console.log('持ち込まない生成物',omitted.length);
fs.symlinkSync(path.join(root,'tools/node_modules'),path.join(site,'tools/node_modules'),'dir');
const html = fs.readFileSync(path.join(root,'monster-hero/index.html'),'utf8');
assert.ok(source(html)===fs.readFileSync(path.join(site,'tools/site-source.html'),'utf8'),'HTMLの編集元が違います');
there('tools/site-proof.js','build');
there('tools/site-proof.js','compare',expected);
for (const check of ['compiled-runtime','boot-flow','render-error']) {
  const out = execFileSync(process.execPath,['tools/'+check+'-check.js'],{cwd:site,encoding:'utf8'});
  console.log(out.trim());
  assert.ok(out.includes('OK')&&!out.includes('SKIP')&&!out.includes('NG:'),check);
}
// 一部欠落で合格してしまわないことを、試験用の配信物だけで確かめる。
const v = path.join(site,'monster-hero/version.json');
fs.renameSync(v,v+'.bak');
try {
  const r = require('node:child_process').spawnSync(process.execPath,['tools/site-proof.js','compare',expected],
    {cwd:site,encoding:'utf8'});
  assert.ok(r.status===1 && r.stderr.includes('追加・消失・内容違い') && r.stderr.includes('version.json'));
  console.log('OK: 配信物の欠落を検出');
} finally { fs.renameSync(v+'.bak',v); }

// 一致を確認できた回だけ、比較した版と件数を PR の実行結果に残す。
const {files, bytes, count, derived} = JSON.parse(fs.readFileSync(expected,'utf8'));
const sha = execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const line = '配信版の全件一致 ' + sha + '（' + stamp + ' 日本時間）\n\n' +
  Object.keys(files).length + ' ファイル、' + bytes + ' バイト。生成物 ' + count + ' ファイル、' + derived +
  ' バイトを取り除いてから再生成し、パス・サイズ・SHA-256 を照合しました。\n';
console.log(line);
if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, line);
