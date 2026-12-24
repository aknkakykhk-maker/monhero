// 生成物を記録しない配信の検証。編集元と版の時刻は入力、配るファイルと照合表は出力。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {execFileSync} = require('node:child_process');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const game = 'monster-hero/';
const template = path.join(__dirname, 'site-source.html');
const html = game + 'index.html';
const chunks = /^monster-hero\/game\/\d{2}-[a-z0-9-]+\.js$/;
const outputs = [
  'src/game-system.jsx', 'game-system.compiled.js', 'tailwind.css', 'version.json',
  'index.html', 'asset-manifest.json', 'data/assistant-chat-digest.json'
];
const lateFiles = ['data/changelog-list.js','data/changelog-body.js','data/help-list.js','data/help-body.js'];
function fixedFor(dir) {
  const extra = fs.existsSync(path.join(dir,'tools/mode/song-files/build.js'))
    ? ['data/rhythm-mode.js','data/rhythm-list.js'] : [];
  // 更新履歴とヘルプを分けた物(2026-12-24 から)
  const late = fs.existsSync(path.join(dir,'tools/split-late-text.js')) ? lateFiles : [];
  return [...outputs,...extra,...late].map(f=>game+f);
}
const fixed = fixedFor(root);
const generated = name => chunks.test(name) || fixed.includes(name);
// 公開しない物(ゲームが読まない・2026-12-21 公開物が GitHub Pages の上限 1GB を超えていた)。
// monster-hero/src/ は編集元(配るのは変換済みの JS)。debug/ の JSON はデバッグの道具が読む3件だけを配る(rhythm-chart-authoring-ui.js・rhythm-review-mode.js)
const DEBUG_PUBLISHED = new Set(['atsu-cup-theme-easy-draft.json','atsu-cup-theme-easy-formal-candidate-v1.json','atsu-cup-theme-easy-formal-candidate-v2-review.json'].map(f=>game+'debug/'+f));
// 助手の全身画の原本のうち、画面には縮小版を出す服の分も配らない(決まりは tools/image/unpublished-art.js・2026-12-22)
const {isUnpublishedArt} = require('./image/unpublished-art');
const unpublished = name => name.startsWith(game+'src/') || (name.startsWith(game) && isUnpublishedArt(name.slice(game.length))) ||
  (name.startsWith(game+'debug/') && name.endsWith('.json') && !DEBUG_PUBLISHED.has(name));
function source(input) {
  return normalize(input,true);
}
// 移行前の2つの版だけを比べる。変更がない場合は、現在の印がまだ無い古いHTMLもそのまま統合できる。
function migrationSources(head,base) {
  if (head===base) return [head,base];
  const pair=[head,base];
  // 曲数の埋め込みを始める前の版。片方だけ印がない場合は通常どおり止める。
  const counts=pair.some(html=>html.includes('mh-rhythm-counts'));
  return pair.map(html=>normalize(html,counts));
}
function normalize(input,counts) {
  function replaceOne(text, re, replacement) {
    assert.equal((text.match(re) || []).length, 1, 'HTML の印が不明です ' + re);
    return text.replace(re, replacement);
  }
  let text = replaceOne(input, /^  var SIZES = \{[^\n]*\}; \/\* BOOT_SIZES \*\/$/gm,
    '  var SIZES = {}; /* BOOT_SIZES */');
  text = replaceOne(text, /^var GAME_CHUNKS = \[.*\];$/gm, 'var GAME_CHUNKS = [];');
  text = replaceOne(text, /^var GAME_BUILD = '[a-f0-9]{12}';$/gm, "var GAME_BUILD = '000000000000';");
  text = replaceOne(text, /^window\.__mhBuildDate = '\d{4}-\d\d-\d\d \d\d:\d\d';$/gm,
    "window.__mhBuildDate = '0000-00-00 00:00';");
  // 起動の扉の印(新しいホームの印から打つ)。印の無い古い版もあるので、有るときだけ戻す
  text = text.replace(/^var BOOT_DOOR_RELEASE = (?:true|false);$/gm, 'var BOOT_DOOR_RELEASE = false;');
  if (counts) text = replaceOne(text, /\n<script id="mh-rhythm-counts">[\s\S]*?<\/script>/g, '');
  text = text.replace(/(<script src="data\/[^"?]+\.js\?v=|<link rel="stylesheet" href="tailwind\.css\?v=)[0-9a-f]{12}"/g,
    (_, prefix) => prefix + '000000000000"');
  const styles = html => html.match(/<style[^>]*>[\s\S]*?<\/style>/g);
  assert.deepEqual(styles(text),styles(input),'編集元と配信するHTMLの装飾が違います');
  return text;
}
function listSite(dir) {
  function walk(rel) {
    return fs.readdirSync(path.join(dir,rel), {withFileTypes:true}).flatMap(d => {
      const name = rel + d.name;
      assert.ok(d.isDirectory() || d.isFile(), '通常ファイルかディレクトリに限ります ' + name);
      return d.isDirectory() ? walk(name + '/') : [name];
    });
  }
  return ['index.html', ...walk(game)].filter(name => !unpublished(name)).sort();
}
async function digest(dir) {
  const files = {};
  let bytes = 0, derived = 0, count = 0;
  for (const name of listSite(dir)) {
    const file = path.join(dir,name), size = fs.statSync(file).size;
    const hash = createHash('sha256');
    for await (const data of fs.createReadStream(file)) hash.update(data);
    files[name] = [size,hash.digest('hex')];
    bytes += size;
    if (generated(name)) { derived += size; count++; }
  }
  return { bytes, derived, count, files };
}
const read = file => fs.readFileSync(file,'utf8');
const run = args => execFileSync(process.execPath, args, {cwd:root, stdio:'inherit'});
function build() {
  const epoch = process.env.MH_SITE_SOURCE_DATE_EPOCH;
  assert.ok(/^[1-9]\d*$/.test(epoch), '版の時刻を秒で指定してください');
  const date = new Date(Number(epoch)*1000);
  const jst = new Date(date.valueOf()+9*3600000).toISOString().slice(0,16).replace('T',' ');
  run(['tools/build.js','--from-parts']);
  run(['tools/build.js','--check']);
  assert.equal(source(read(html)),read(template),'手書きHTMLと生成部分の切り分けが違います');
  assert.equal(JSON.parse(read(game+'version.json')).build,jst,'配信用の版が違います');
  assert.ok(read(html).includes("window.__mhBuildDate = '"+jst+"';"),'更新のお知らせの版が違います');
}
async function main([task,file,dir='.']) {
  assert.equal(process.cwd(),root,'リポジトリの最上位で実行してください');
  if (task==='build') return build();
  // 配る物だけを配信先へ写す(公開の手順が使う)。一覧は照合表と同じ listSite
  if (task==='stage') {
    assert.ok(file && !fs.existsSync(path.resolve(file)),'まだ無い配信先を指定してください');
    for (const name of listSite(root)) { const to = path.join(path.resolve(file),name); fs.mkdirSync(path.dirname(to),{recursive:true}); fs.copyFileSync(path.join(root,name),to); }
    console.log('配る物を写しました',listSite(root).length,'件');
    return;
  }
  if (task==='template') {
    run(['tools/build.js','--check']);
    fs.writeFileSync(template,source(read(html)),{flag:'wx'});
    return;
  }
  if (!['record','compare'].includes(task)||!file) throw Error('template / build / stage 配信先 / record 照合表 / compare 照合表 [配信先]');
  const actual = await digest(dir);
  if (task==='record') fs.writeFileSync(file,JSON.stringify(actual)+'\n',{flag:'wx'});
  if (task==='compare') {
    const old = JSON.parse(read(file));
    const names = new Set([...Object.keys(old.files),...Object.keys(actual.files)]);
    const diff = [...names].filter(f=>JSON.stringify(old.files[f])!==JSON.stringify(actual.files[f]));
    if (diff.length) throw Error('追加・消失・内容違い '+diff.length+' 件 '+diff.slice(0,12).join(' / '));
    for (const key of ['bytes','derived','count']) assert.equal(actual[key],old[key],'照合表の集計が違います '+key);
  }
  console.log('照合表',createHash('sha256').update(JSON.stringify(actual)).digest('hex'));
  console.log('対象',Object.keys(actual.files).length,'件',actual.bytes,'バイト / 生成物',actual.count,'件',actual.derived,'バイト');
}
module.exports = {source, migrationSources, generated, digest, fixed, fixedFor, chunks, listSite, unpublished, DEBUG_PUBLISHED};
if (require.main === module) main(process.argv.slice(2)).catch(e=>{console.error(e);process.exitCode=1;});
