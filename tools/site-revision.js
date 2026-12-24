// 旧版は記録済みの配信物を読む。移行後はそのコミットの入力・道具・日時で別に作る。
// 画面の撮り比べ、差分での検査選び、夜間の比較、公開の確認が同じ版を参照する。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync,spawnSync} = require('node:child_process');
const clock = require('./site-time');
const {generated,fixed,fixedFor} = require('./site-proof');
const root = path.resolve(__dirname,'..');
const output = path.join(__dirname,'out','site-revisions');
const runtime = ['index.html','monster-hero'];
const list = s => s.toString().split('\0').filter(Boolean);
const git = (args,opts) => execFileSync('git',args,{cwd:root,maxBuffer:256<<20,...opts});
const read = (dir,f) => fs.readFileSync(path.join(dir,f));
const sum = data => createHash('sha256').update(data).digest('hex');
const revisions = new Map();

// 通信が一度切れただけで台ごと落とさない(2026-12-22 #10567: HTTP2 の異常で、検査を1本も回さないうちに落ちた)。
// 3回とも駄目なら、今までどおり最後のエラーで止まる
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,ms);
function retrying(run,waits = [5000,15000],sleep = pause) {
  for (let i = 0; ; i++) {
    try { return run(); } catch (e) {
      if (i >= waits.length) throw e;
      console.error(`取り寄せに失敗(${i+1}回目)。${waits[i]/1000}秒待って取り直します: ${String(e.message).split('\n')[0]}`);
      sleep(waits[i]);
    }
  }
}
// インデックスを共有せず、配信に必要なファイルだけ取り出す。作業中の画像などを上書きしない。
function checkout(sha,dir,index) {
  const env = {...process.env,GIT_INDEX_FILE:index};
  git(['read-tree',sha],{env});
  const entries = list(git(['ls-files','-sz','--',...runtime,'tools','supabase'],{env}));
  const files = [];
  for (const row of entries) {
    const name = row.slice(row.indexOf('\t')+1);
    if (name.startsWith('tools/') && !/\.(?:[cm]?js|json|txt|py|css|html)$/.test(name)) continue;
    assert.match(row,/^100(?:644|755) [a-f0-9]+ 0\t/,'通常ファイルでない入力 '+name);
    files.push(name);
  }
  // 手元に無い中身は、ここで GitHub から取り寄せる。書きかけが残っていても -f で上から書き直す
  retrying(() => git(['checkout-index','-f','--prefix='+dir+path.sep,'--stdin','-z'],{env,input:files.join('\0')+'\0'}));
  return files;
}
// 同じ機械で続けて2つの版を作るとき、中身が同じ段だけ前の結果を使う(変換は中身・設定・Babel の版の鍵、CSS は元の中身の指紋で引く)。
// 使うのは PR の検査の台だけ。build と site-compare は今までどおり毎回いちから作って全件を照合する。
const transforms = path.join(__dirname,'out','transform-shared');
function buildVerified(sha,dir,share) {
  const env = {...process.env,MH_SITE_SOURCE_DATE_EPOCH:String(clock.at(sha)),...(share && {MH_TRANSFORM_CACHE_DIR:transforms})};
  execFileSync(process.execPath,['tools/site-proof.js','build'],{cwd:dir,env,stdio:['ignore','pipe','inherit']});
}
function buildAt(sha,dir,index) {
  const names = checkout(sha,dir,index);
  const tools = path.join(dir,'tools');
  if (read(dir,'tools/package-lock.json').equals(read(root,'tools/package-lock.json'))) {
    fs.symlinkSync(path.join(root,'tools/node_modules'),path.join(tools,'node_modules'),'junction');
  } else {
    execFileSync('npm',['ci','--omit=optional','--ignore-scripts','--no-audit','--no-fund'],{cwd:tools});
  }
  const now = findPrepared(), near = now && same(sha,now.sha,generators) && now;
  if (near) {
    const css = 'monster-hero/tailwind.css';
    // 指紋が違えば build.js が作り直す
    fs.copyFileSync(path.join(near.dir,css),path.join(dir,css));
  }
  buildVerified(sha,dir,!!near);
  // 古い版を作るときも、編集元が書き換わっていたら比較に使わない。
  git(['--work-tree='+dir,'diff','--exit-code','--quiet',sha,'--',...clock.inputs],{
    env:{...process.env,GIT_INDEX_FILE:index}
  });
  return names;
}
function generatedFiles(dir) {
  const chunks = fs.readdirSync(path.join(dir,'monster-hero/game')).map(f=>'monster-hero/game/'+f);
  assert.ok(chunks.length && chunks.every(generated),'分割したJSの一覧が不正です');
  return [...fixedFor(dir),...chunks].sort();
}
const manifest = 'generated.json';
// この台で最初に作った版(prepareChecks)。--for-checks のあとの別のプロセスからも控えの印で見つける。
const marker = path.join(output,'prepared');
const generators = ['tools/build.js','tools/build-tailwind.js','tools/theme','tools/harness.js','tools/package.json','tools/package-lock.json'];
let prepared = null;
function findPrepared() {
  if (prepared || !fs.existsSync(marker)) return prepared;
  const sha = fs.readFileSync(marker,'utf8').trim();
  if (sha!==clock.commit('HEAD') || !fs.existsSync(path.join(output,sha))) return null;
  return prepared = {sha,dir:path.join(output,sha)};
}
const changedIn = (a,b,files) => list(git(['diff','--no-renames','--name-only','-z',a,b,'--',...files]));
const same = (a,b,files) => !changedIn(a,b,files).length;
// 組み立てから名前でたどれる道具。検査や部の道具だけを直した変更で、比べる元を作り直さないために使う。
// 広めに数える: コメント以外の文字列に名前が出てくる道具は、呼ばれるかどうかを調べず全部「使う」とみなす。
const code = /\.(?:[cm]?js|py)$/;
let tools = null;
function buildTools() {
  if (tools) return tools;
  const byName = new Map();
  for (const f of list(git(['ls-files','-z','--','tools',':!tools/art-sources']))) {
    if (!code.test(f)) continue;
    for (const key of [path.basename(f),path.basename(f).replace(code,'')]) byName.set(key,[...(byName.get(key)||[]),f]);
  }
  tools = new Set();
  const next = ['tools/build.js','tools/site-proof.js'];
  while (next.length) {
    const f = next.pop();
    if (tools.has(f) || !fs.existsSync(path.join(root,f))) continue;
    tools.add(f);
    const text = read(root,f).toString().replace(/^\s*(?:\/\/|\*|#).*$/gm,'');
    for (const m of text.matchAll(/['"`/]([\w.-]+)(?=['"`])/g)) next.push(...(byName.get(m[1])||[]));
  }
  return tools;
}
// 道具のコードでなければ(JSON・HTML など)、いつも「使う」とみなす
const matters = f => !(f.startsWith('tools/') && code.test(f)) || buildTools().has(f);
// 組み立てに使う物(編集元・道具・時刻)が全部同じなら、できあがる物も同じ。文書だけ・検査だけの変更はここで済む。
const sources = [...runtime,'tools','supabase'];
const identical = (a,b) => !changedIn(a,b,sources).some(matters) && clock.at(a)===clock.at(b);
const markPrepared = sha => fs.writeFileSync(marker,sha+'\n');
function reusable(sha) {
  const now = findPrepared();
  return now && identical(sha,now.sha) ? now : null;
}
// 別の場所で再現した版と、取り出した直後の検査用の版は同じ手順で控えを残す。
// 出力とは独立したコピー。検査があとで出力を変えても基点に影響しない。
function remember(sha,dir,names) {
  const dest = path.join(output,sha);
  fs.mkdirSync(output,{recursive:true});
  const stage = fs.mkdtempSync(path.join(output,'stage-'));
  try {
    const files = {};
    for (const f of generatedFiles(dir)) {
      if (names.has(f)) continue; // 例: 曲別化する前の全曲版は正本
      const data = read(dir,f);
      files[f] = sum(data);
      fs.mkdirSync(path.dirname(path.join(stage,f)),{recursive:true});
      fs.writeFileSync(path.join(stage,f),data);
    }
    fs.writeFileSync(path.join(stage,manifest),JSON.stringify({sha,files}));
    try { fs.renameSync(stage,dest); }
    catch (e) { if (!['ENOTEMPTY','EEXIST'].includes(e.code)) throw e; }
  } finally { fs.rmSync(stage,{recursive:true,force:true}); }
}
function snapshot(sha) {
  let dest = path.join(output,sha), made = sha;
  const now = fs.existsSync(dest) ? null : reusable(sha);
  if (now) {
    dest = now.dir; made = now.sha;
    console.log('比べる元は組み立ての材料が全部同じなので、今の版の控えを使います',sha);
  } else if (!fs.existsSync(dest)) {
    const temp = fs.mkdtempSync(path.join(os.tmpdir(),'mh-inputs-'));
    try {
      const dir = path.join(temp,'src');
      fs.mkdirSync(dir);
      const names = new Set(buildAt(sha,dir,path.join(temp,'index')));
      remember(sha,dir,names);
    } finally { fs.rmSync(temp,{recursive:true,force:true}); }
  }
  const data = JSON.parse(read(dest,manifest));
  assert.equal(data.sha,made,'基点の版が違います');
  for (const [f,hash] of Object.entries(data.files)) {
    assert.ok(generated(f),'不正な生成物名 '+f);
    assert.equal(sum(read(dest,f)),hash,'基点の生成物の破損 '+f);
  }
  return {dir:dest,files:new Set(Object.keys(data.files))};
}
function revision(ref) {
  const sha = clock.commit(ref);
  if (revisions.has(sha)) return revisions.get(sha);
  const tracked = new Set(list(git(['ls-tree','-rz','--name-only',sha,'--',...runtime])));
  const previous = clock.tracked(sha,clock.template) ? snapshot(sha) : {files:new Set()};
  const has = f => tracked.has(f) || previous.files.has(f);
  const get = f => {
    if (previous.files.has(f)) return read(previous.dir,f);
    if (tracked.has(f)) return git(['show',sha+':'+f]);
    return false;
  };
  const split = clock.tracked(sha,'tools/mode/song-files/build.js'), late = clock.tracked(sha,'tools/split-late-text.js');
  for (const f of fixed) {
    if (!split && f==='monster-hero/data/rhythm-list.js') continue;
    if (!late && /\/(?:changelog|help)-(?:list|body)\.js$/.test(f)) continue;
    assert.ok(has(f),'基点に配信ファイルがありません '+f+' '+sha);
  }
  const html = get('monster-hero/index.html').toString();
  const line = html.match(/^var GAME_CHUNKS = (\[.*\]);$/m);
  if (previous.files.size) assert.ok(line,'基点に分割したJSの表がありません');
  if (line) for (const [chunk] of JSON.parse(line[1])) assert.ok(has('monster-hero/'+chunk),'基点の分割JSの不足 '+chunk);
  const result = {sha,get,has,tracked,files:previous.files};
  revisions.set(sha,result);
  return result;
}
// 手書き部分と、作ったあとの実際の差の和集合。旧方式の追跡解除だけは画面の変更ではない。
function differences(ref,otherRef) {
  const base = revision(ref);
  const other = otherRef ? revision(otherRef) : null;
  const changed = new Set([
    ...list(git(['diff','--no-renames','--name-only','-z',base.sha,...(other ? [other.sha] : []),'--',...runtime])),
    ...(other ? [] : list(git(['ls-files','--others','--exclude-standard','-z','--',...runtime])))
  ]);
  const outputs = rev => [...rev.files,...[...rev.tracked].filter(generated)];
  const both = new Set([...outputs(base),...(other ? outputs(other) : generatedFiles(root))]);
  for (const f of both) {
    const old = base.get(f);
    const now = other ? other.get(f) : fs.existsSync(path.join(root,f)) && read(root,f);
    if (old && now && old.equals(now)) changed.delete(f);
    else changed.add(f);
  }
  return [...changed].sort();
}
function diffLines(ref,f) {
  assert.ok(generated(f),'自動生成したファイルだけを指定してください');
  const prev = revision(ref).get(f);
  if (!prev || !fs.existsSync(path.join(root,f))) return null;
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'mh-compare-'));
  try {
    const before = path.join(temp,'before');
    fs.writeFileSync(before,prev);
    const r = spawnSync('git',['diff','--no-index','--no-color','-U0','--',before,f],
      {cwd:root,encoding:'utf8',maxBuffer:64<<20});
    assert.ok(r.status===0 || r.status===1,'生成物の差分を取得できません '+f);
    return r.stdout.split('\n');
  } finally { fs.rmSync(temp,{recursive:true,force:true}); }
}
function readAt(ref,f) {
  const sha=clock.commit(ref);
  if (clock.tracked(sha,f)) return git(['show',sha+':'+f]);
  const data = revision(sha).get(f);
  if (!data) throw Error('比較元にありません '+sha+' '+f);
  return data;
}
// 装飾の検査は style 要素だけを読む。本文は編集元と同じことを組み立て時にも確かめる。
function htmlSourceAt(ref) {
  const sha = clock.commit(ref);
  const file = clock.tracked(sha,clock.template) ? clock.template : 'monster-hero/index.html';
  return git(['show',sha+':'+file]).toString();
}
// 広い検査のまっさらな作業場所専用。普段の作業中の内容は控えに昇格させない。
function prepareChecks() {
  const sha = clock.commit('HEAD');
  const input = [...runtime,'tools','supabase'];
  const clean = () => {
    assert.equal(clock.commit('HEAD'),sha,'組み立て中に先端が変わりました');
    git(['diff','--exit-code','--quiet',sha,'--',...input]);
    assert.equal(git(['ls-files','--others','--exclude-standard','-z','--',...input]).length,0,'未記録の入力があります');
  };
  clean();
  assert.ok(clock.tracked(sha,clock.template),'移行前の版です');
  assert.ok(!fs.existsSync(path.join(output,sha)),'既に控えがあります');
  assert.ok([...fixed,'monster-hero/game'].every(f=>!fs.existsSync(path.join(root,f))),'前の出力が残っています');
  buildVerified(sha,root,true); // 編集元からの生成と正規ビルドの照合
  require('./site-release').verifyInputs();
  clean();
  remember(sha,root,new Set());
  markPrepared(sha);
  console.log('検査前の配信物を比較用にも保管',sha);
}
// 本体の変換か CSS が変わる変更では、今の版の控えを待っても使い回せない。そのときだけ、今の版と同時に比べる元を1から作り始める。
//   node tools/site-revision.js early <比べる元>   (compiled-check.yml の広い検査の台が、組み立てと並べて呼ぶ)
const heavy = f => /^monster-hero\/(?:src|data|rhythm-charts)\//.test(f) || f.startsWith('tools/mode/song-files/') ||
  generators.some(g=>f===g || f.startsWith(g+'/'));
function early(ref) {
  const sha = clock.commit(ref), found = changedIn(sha,clock.commit('HEAD'),sources).find(heavy);
  console.log(found ? '比べる元を同時に作ります('+found+' など)' : '比べる元は、今の版ができてから使い回します');
  if (found) revision(sha);
  return !!found;
}
module.exports = {retrying,prepareChecks,reusable,identical,markPrepared,buildTools,early,revision,differences,generatedFiles,diffLines,readAt,htmlSourceAt};
if (require.main===module && process.argv[2]==='early') early(process.argv[3]);
