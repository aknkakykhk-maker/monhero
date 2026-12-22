// 配信対象が変われば時刻も進める。配信物を外した初回だけは全件が旧方式と一致すること。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {execFileSync,spawn} = require('node:child_process');
const {generated,source,digest} = require('./site-proof');
const {revision,differences,generatedFiles,identical,markPrepared} = require('./site-revision');
const clock = require('./site-time');
const root = path.resolve(__dirname,'..');
const read = f => fs.readFileSync(path.join(root,f),'utf8');
const git = (...args) => execFileSync('git',args,{cwd:root,encoding:'utf8',maxBuffer:64<<20});
function verifyInputs() {
  const tracked = git('ls-files','-z','--','monster-hero','index.html').split('\0').filter(Boolean);
  const unexpected = tracked.filter(generated);
  assert.equal(unexpected.length,0,'生成物が記録されています '+unexpected.slice(0,5).join(' / '));
  assert.ok(git('ls-files','--',clock.template).trim(),'手書きHTMLがありません');
  // 未登録の素材が混ざると、普段の git diff だけでは見つからない。
  // 公開しない物(src・読まれない debug の JSON)は、配信の一覧と同じく数えない
  const {unpublished} = require('./site-proof');
  const expected = new Set([...tracked,...generatedFiles(root)].filter(f=>!unpublished(f)));
  const actual = require('./site-proof').listSite(root);
  const extra = actual.filter(f=>!expected.delete(f));
  assert.ok(!expected.size && !extra.length,'配信の過不足 '+[...expected,...extra].slice(0,8).join(' / '));
  git('diff','--exit-code','--quiet','HEAD','--','index.html','monster-hero','tools','supabase');
  const stamp = JSON.parse(read(clock.version)).build;
  const html = read('monster-hero/index.html');
  assert.equal(stamp,clock.asJst(clock.at('HEAD')),'配信用の版と履歴が違います');
  assert.ok(html.includes("window.__mhBuildDate = '"+stamp+"';"),'HTMLの版が違います');
  assert.ok(source(html)===read(clock.template),'手書きHTMLが一致しません');
  return stamp;
}
function verifyBase(base,stamp) {
  const old = revision(base);
  const before = JSON.parse(old.get(clock.version).toString()).build;
  const changed = differences(old.sha);
  if (!clock.tracked(old.sha,clock.template)) {
    assert.ok(!changed.length,'旧方式の配信物と違います '+changed.slice(0,8).join(' / '));
  } else if (changed.some(f=>f!==clock.version)) {
    assert.ok(stamp>before,'配信対象を変えたのに版が進んでいません '+before+' → '+stamp);
  } else {
    assert.equal(stamp,before,'配信内容が同じなのに版が違います');
  }
  console.log('配信の変更',changed.length,'件 / 更新のお知らせ',before,'→',stamp);
}
// 今の版・別の場所でもう一度作った今の版・比べる元を、同時に1から作る(順番に作ると CSS と変換を3回待つ)。
// どれも控えを使わない独立した組み立て。2回の今の版が1バイトでも違えば止める。
async function build(file,base) {
  const node = (...args) => new Promise((done,fail)=>spawn(process.execPath,args,{cwd:root,stdio:'inherit'})
    .on('error',fail).on('exit',code=>code===0 ? done() : fail(Error('組み立てに失敗 '+args.slice(0,2).join(' ')))));
  const again = ref => node('-e',"require('./tools/site-revision').revision(process.argv[1])",ref);
  // 組み立ての材料も時刻も比べる元と全部同じ(文書だけなど)なら、比べる元は作らず、別の場所で作った今の版を使う
  const head = clock.commit('HEAD'), old = clock.commit(base), copy = identical(old,head);
  const all = await Promise.allSettled([node('tools/build.js','--from-parts'),again(head),...(copy ? [] : [again(old)])]);
  for (const r of all) if (r.status==='rejected') throw r.reason;
  if (copy) markPrepared(head);
  await record(file,base);
  sameTwice();
}
function sameTwice() {
  const second = revision('HEAD'), names = generatedFiles(root);
  assert.deepEqual([...second.files].sort(),names,'2回の組み立てで、できたファイルの一覧が違います');
  const bad = names.filter(f=>!second.get(f).equals(fs.readFileSync(path.join(root,f))));
  assert.ok(names.length && !bad.length,'2回の組み立てで内容が違います '+bad.slice(0,8).join(' / '));
  console.log('OK: 別の場所で1から作り直した今の版と、生成物',names.length,'件が全部一致');
}
async function record(file,base) {
  const stamp = verifyInputs();
  if (base) verifyBase(base,stamp);
  const table = await digest(root);
  fs.writeFileSync(file,JSON.stringify(table)+'\n',{flag:'wx'});
  console.log('版',stamp,'/ 配信',Object.keys(table.files).length,'件 / 生成物',table.count,'件');
}
module.exports = {verifyInputs,verifyBase,record,build,sameTwice};
if (require.main===module) (process.argv[2]==='build' ? build(...process.argv.slice(3)) : record(...process.argv.slice(2))).catch(e=>{console.error(e);process.exitCode=1;});
