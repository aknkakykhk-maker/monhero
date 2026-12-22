// 配信の版、切替時のHTMLの取り込み案、4台の照合を小さな使い捨てのリポジトリで検査する。
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const {source,migrationSources}=require('./site-proof');
const {compare}=require('./site-shards');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'mh-site-test-'));
const dir=path.join(temp,'repo');
const run=(args,opts={})=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:'pipe',...opts}).trim();
const name=f=>path.join(dir,f);
const write=(f,data)=>fs.writeFileSync(name(f),data);
const commit=(title,time)=>{
  run(['add','-A']);
  const env={...process.env,GIT_COMMITTER_DATE:time+' +0900',GIT_AUTHOR_DATE:time+' +0900'};
  run(['commit','-qm',title],{env});
  return run(['rev-parse','HEAD']);
};
const html=[
  '  var SIZES = {"a":1}; /* BOOT_SIZES */',
  "var GAME_BUILD = '012345abcdef';",
  "window.__mhBuildDate = '2026-12-20 04:30';",
  'var GAME_CHUNKS = [["a"]];',
  '<script id="mh-rhythm-counts">1</script>',
  '<script src="data/abc.js?v=0123456789ab"></script>',
  '<style>body{color:white}</style>'
].join('\n');
try {
  fs.mkdirSync(name('monster-hero'),{recursive:true});
  fs.mkdirSync(name('tools'));
  run(['init','-q']);
  run(['config','user.name','試験']);
  run(['config','user.email','test@example.invalid']);
  write('monster-hero/index.html',html);
  write('monster-hero/version.json','{"build":"2026-12-20 04:30"}');
  write('monster-hero/input.js','1');
  write('index.html','入口');
  const start=1797800000;
  const old=commit('移行前',start);
  fs.copyFileSync(path.join(__dirname,'site-time.js'),name('tools/site-time.js'));
  fs.mkdirSync(name('tools/image'),{recursive:true});
  for (const file of ['site-proof.js','site-revision.js','image/unpublished-art.js']) fs.copyFileSync(path.join(__dirname,file),name('tools/'+file));
  const clock=require(name('tools/site-time'));
  const {htmlSourceAt,prepareChecks}=require(name('tools/site-revision'));
  assert.equal(htmlSourceAt(old),html);
  assert.throws(()=>source(html.replace('>1</script>','><style>html{}</style></script>')),/装飾/);
  const template=source(html);
  assert.ok(template.includes('color:white') && !template.includes('012345'));
  const legacy=html.replace('\n<script id="mh-rhythm-counts">1</script>','');
  const earlier=legacy.replace('var GAME_CHUNKS = [["a"]];','');
  assert.deepEqual(migrationSources(earlier,earlier),[earlier,earlier]);
  assert.deepEqual(migrationSources(legacy.replace('white','blue'),legacy),
    [template.replace('white','blue'),template]);
  assert.throws(()=>source(legacy),/印が不明/);
  assert.throws(()=>migrationSources(legacy,html),/印が不明/);
  assert.throws(()=>migrationSources(earlier,legacy),/印が不明/);
  assert.throws(()=>source(html+html));
  assert.throws(()=>source(html.replace('GAME_CHUNKS','?')));
  assert.throws(()=>clock.fromStamp('2026-02-31 13:00'));
  write(clock.template,template);
  fs.unlinkSync(name('monster-hero/index.html'));
  fs.unlinkSync(name('monster-hero/version.json'));
  const moved=commit('移行',start+300);
  assert.equal(clock.asJst(clock.at(old)),'2026-12-20 04:30');
  assert.equal(clock.at(moved),clock.at(old));
  assert.equal(htmlSourceAt(moved),template);
  write('tools/doc.md','資料');
  assert.equal(clock.at(commit('資料',start+450)),clock.at(old));
  write('monster-hero/input.js','2');
  const shipped=commit('データ',start+600);
  assert.equal(clock.at(shipped),start+600);
  write('tools/doc.md','別の資料');
  assert.equal(clock.at(commit('資料のみ',start+700)),start+600);
  fs.mkdirSync(name('tools/theme'));
  write('tools/theme/halloween-theme-css.js','色の変換');
  assert.equal(clock.at(commit('テーマだけ',start+730)),start+730);
  write('tools/build-tailwind.js','設定');
  assert.equal(clock.at(commit('CSS設定だけ',start+750)),start+750);
  write('tools/other-check.js','検査');
  assert.equal(clock.at(commit('検査だけ',start+780)),start+750);
  write(clock.template,template.replace('white','blue'));
  assert.equal(clock.at(commit('HTML',start+800)),start+800);
  write('index.html','別の入口');
  const head=commit('入口',start+900);
  assert.equal(clock.at(head),start+900);
  assert.equal(htmlSourceAt(head),template.replace('white','blue'));
  assert.equal(htmlSourceAt(old),html);
  assert.throws(()=>htmlSourceAt('unknown'));
  assert.throws(()=>clock.at('unknown'));
  const shallow=path.join(temp,'shallow');
  run(['clone','-q','--depth=1',require('node:url').pathToFileURL(dir).href,shallow]);
  assert.throws(()=>require(path.join(shallow,clock.template,'../site-time.js')).at('HEAD'),/浅い取得/);
  // 検査台で最初に作る控えには、作業中の入力も前に作った出力も混ぜない。
  write('monster-hero/input.js','3');
  assert.throws(prepareChecks,/git diff/);
  write('monster-hero/input.js','2');
  write('tools/extra.js','未記録');
  assert.throws(prepareChecks,/未記録の入力/);
  fs.unlinkSync(name('tools/extra.js'));
  write('.gitignore','/monster-hero/version.json\n/tools/out/\n');
  write(clock.version,'以前の配信');
  assert.throws(prepareChecks,/前の出力/);
  fs.unlinkSync(name(clock.version));
  fs.mkdirSync(name('tools/out/site-revisions/'+head),{recursive:true});
  assert.throws(prepareChecks,/既に控え/);
  // 比べる元の使い回しは、組み立てに使う物が1つも違わないときだけ。印の版が今の先端と違えば使わない。
  const revisionFile=name('tools/site-revision.js');
  const reuse=sha=>JSON.parse(execFileSync(process.execPath,['-e','console.log(JSON.stringify(require('+
    JSON.stringify(revisionFile)+').reusable('+JSON.stringify(sha)+')))'],{cwd:dir,encoding:'utf8'}));
  const prepare=sha=>{
    fs.mkdirSync(name('tools/out/site-revisions/'+sha),{recursive:true});
    write('tools/out/site-revisions/prepared',sha+'\n');
  };
  assert.equal(reuse(head),null);
  write('memo.md','文書だけ');
  const memo=commit('文書だけ',start+1000);
  prepare(memo);
  assert.equal(reuse(head).sha,memo);
  write('tools/other-check.js','検査を直す');
  const tool=commit('道具を直す',start+1100);
  assert.equal(reuse(head),null,'古い印');
  prepare(tool);
  assert.equal(reuse(memo).sha,tool,'組み立てが使わない検査だけの違い');
  // 組み立てからたどれる道具(間に別の道具をはさんでも)・道具のデータの違いでは使わない
  write('tools/build.js',"require('./part.js')");
  write('tools/part.js',"require('./deep')");
  write('tools/deep.js','1');
  write('tools/data.json','1');
  const linked=commit('組み立ての道具',start+1110);
  prepare(linked);
  assert.equal(reuse(tool),null,'組み立てる道具の違い');
  write('tools/deep.js','2');
  const deep=commit('奥の道具',start+1120);
  prepare(deep);
  assert.equal(reuse(linked),null,'奥の道具の違い');
  write('tools/data.json','2');
  const data=commit('道具のデータ',start+1130);
  prepare(data);
  assert.equal(reuse(deep),null,'道具のデータの違い');
  write('monster-hero/input.js','4');
  const input=commit('データを直す',start+1200);
  prepare(input);
  assert.equal(reuse(data),null,'編集元の違い');
  // 中身を元に戻しても、版の時刻が違えば使わない
  write('monster-hero/input.js','2');
  const back=commit('戻す',start+1300);
  prepare(back);
  assert.equal(reuse(data),null,'時刻の違い');
  const hash='0'.repeat(64);
  const table=JSON.stringify({count:3,bytes:9,derived:8,files:{'index.html':[1,hash],'monster-hero/version.json':[2,hash],
    'monster-hero/index.html':[3,hash],'monster-hero/asset-manifest.json':[3,hash]}});
  for(let i=1;i<=3;i++) write('site-'+i+'.site',table);
  assert.throws(()=>compare(dir,4),/各台/);
  write('site-4.site',table);
  compare(dir,4);
  write('site-2.site',table.replace('"bytes":9','"bytes":8'));
  assert.throws(()=>compare(dir,4),/配信物の差/);
  write('site-2.site','{}');
  assert.throws(()=>compare(dir,4),/配信一覧/);
  // 全台が同じ壊れた表を出しても、一致だけで通さない。
  for (const broken of [
    table.replace(hash,''),
    table.replace('[1,','[-1,'),
    table.replace('"bytes":9','"bytes":8'),
    table.replace('"derived":8','"derived":10'),
    table.replace('"count":3','"count":5')
  ]) {
    for(let i=1;i<=4;i++) write('site-'+i+'.site',broken);
    assert.throws(()=>compare(dir,4),/配信一覧/);
  }
  // 取り寄せの通信が切れたら取り直す。3回とも駄目なら、隠さずに最後のエラーで止まる(2026-12-22 #10567)
  {
    const {retrying}=require('./site-revision');
    const waits=[],log=console.error; let n=0;
    console.error=()=>{};
    try {
      assert.equal(retrying(()=>{ if(++n<3) throw Error('HTTP2'); return 'ok'; },[5,15],ms=>waits.push(ms)),'ok');
      assert.deepEqual(waits,[5,15]); n=0;
      assert.throws(()=>retrying(()=>{ n++; throw Error('HTTP2 '+n); },[5,15],()=>{}),/HTTP2 3/);
      assert.equal(n,3);
    } finally { console.error=log; }
  }
  console.log('OK: 取り寄せの取り直し、更新時刻、浅い取得、手書きHTML、配信照合の欠落・不一致');
} finally {
  fs.rmSync(temp,{recursive:true,force:true});
}
