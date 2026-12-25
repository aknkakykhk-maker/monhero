// BUILD_DATE(index.html の window.__mhBuildDate)と version.json を「今の日本時間」に揃え、data/*.js・tailwind.css・画像のキャッシュキーを中身のハッシュに合わせる。
// 本体JSのキャッシュキー(index.html の GAME_BUILD)は、本体を書き出したあとに stamp-game-build.js が中身のハッシュで打つ
// (2026-10-27 まではここで時刻を打っていた)。
// CHANGELOGはユーザー向け更新だけの正本とし、デバッグ・内部修正では自動更新しない。
//
//   node stamp-version.js            … 現在時刻(JST)で更新する
//   node stamp-version.js --print    … 更新せず、いま打たれる値だけ表示する
//
// バナー用のbuild番号は全出荷で進める一方、更新履歴は必要な変更だけ別途編集する。
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { REPO_ROOT } = require('./harness');

// JSTの「YYYY-MM-DD HH:MM」を作る(実行環境のタイムゾーンに依存しないよう明示的に変換する)
function nowJst() {
  // 配信版の照合では入力の時刻を再現する。指定のない通常のビルドは実行時刻を使う。
  const epoch = process.env.MH_SITE_SOURCE_DATE_EPOCH;
  if (epoch !== undefined && !/^[1-9]\d*$/.test(epoch)) throw Error('配信時刻が不正です');
  const date = epoch === undefined ? new Date() : new Date(Number(epoch) * 1000);
  const p = new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Asia/Tokyo', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(date).reduce((a, x) => (a[x.type] = x.value, a), {});
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}`;
}

const stamp = nowJst();

if (process.argv.includes('--print')) {
  console.log(stamp);
  process.exit(0);
}

const indexPath = path.join(REPO_ROOT, 'monster-hero', 'index.html');
const index = fs.readFileSync(indexPath, 'utf8');
// 画面に出す版の日時は、本体ではなく index.html の window.__mhBuildDate に打つ(2026-10-27 速さ部)。
// 本体の中に書くと、ビルドのたびに本体の中身が変わり、本体のキャッシュキー(中身のハッシュ)も毎回変わるため
const BUILD_DATE_LINE = /window\.__mhBuildDate = '[^']*';/;
if (!BUILD_DATE_LINE.test(index)) {
  console.error('NG: index.html の window.__mhBuildDate が見つかりませんでした');
  process.exit(1);
}
let replacedIndex = index.replace(BUILD_DATE_LINE, `window.__mhBuildDate = '${stamp}';`);
fs.writeFileSync(path.join(REPO_ROOT, 'monster-hero', 'version.json'), `{"build": "${stamp}"}\n`);

// data/*.js のキャッシュキー(?v=)を中身のハッシュに合わせる。
// 本体(game-system.compiled.js)はGAME_BUILDで更新されるが、データ側は手書きの固定値だったため、
// data/breeder.js だけ古いままブラウザに残り「本体は新しいのにデータが古い」状態で
// 参照エラー → 画面が真っ暗、という不具合が起きた。
// 中身が変わったファイルだけキーが変わるので、変えていないファイルは再ダウンロードされない。
// 更新履歴とヘルプを、起動で読む一覧と、開いた時に読む本文に分ける(鍵を測るより前に作る)
const lateText = require('./split-late-text');
lateText.run();
const dataKeys = [];
replacedIndex = replacedIndex.replace(/(<script src="(data\/[^"?]+\.js)\?v=)[^"]*(")/g, (match, head, relPath, tail) => {
  const filePath = path.join(REPO_ROOT, 'monster-hero', relPath);
  if (!fs.existsSync(filePath)) {
    console.error(`NG: index.html が参照している ${relPath} が見つかりませんでした`);
    process.exit(1);
  }
  const hash = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').slice(0, 12);
  dataKeys.push(`${relPath}=${hash}`);
  return `${head}${hash}${tail}`;
});
// ★拾うのは <script src="data/…"> の形だけ(site-proof.js・merge-main.js も同じ)。src の前に別の印を書くと鍵が固定のままになり、古い中身が端末に残る(2026-12-25)
const dataTags = (replacedIndex.match(/src="data\/[^"?]+\.js\?v=/g) || []).length;
if (dataTags !== dataKeys.length) {
  console.error(`NG: data/*.js の読み込み ${dataTags} 件のうち ${dataKeys.length} 件しか鍵を打てませんでした(tools/site-source.html は <script src=\"data/…\" の順で書いてください)`);
  process.exit(1);
}
if (dataKeys.length === 0) {
  console.error('NG: index.html に data/*.js の読み込みが見つかりませんでした');
  process.exit(1);
}

// 見た目のCSS(tailwind.css)のキャッシュキーも、data/*.js とまったく同じ仕組みで打つ。
// これは tools/build-tailwind.js が作る生成物で、クラスを1つ足すと中身が変わる。
// キーが同じままだと、端末に残った古いCSSが使われて「足したクラスだけ効かない」になる。
let tailwindKey = null;
replacedIndex = replacedIndex.replace(/(<link rel="stylesheet" href="(tailwind\.css)\?v=)[^"]*(")/, (match, head, relPath, tail) => {
  const filePath = path.join(REPO_ROOT, 'monster-hero', relPath);
  if (!fs.existsSync(filePath)) {
    console.error(`NG: index.html が参照している ${relPath} が見つかりませんでした（node tools/build-tailwind.js で作れます）`);
    process.exit(1);
  }
  tailwindKey = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').slice(0, 12);
  return `${head}${tailwindKey}${tail}`;
});
if (!tailwindKey) {
  console.error('NG: index.html に tailwind.css の読み込みが見つかりませんでした');
  process.exit(1);
}

fs.writeFileSync(indexPath, replacedIndex);

// 画像(images/*.png)のキャッシュキー(?v=)も中身のハッシュに合わせる。
// 絵を差し替えてもファイル名は同じなので、キーが無いとブラウザに残った古い絵が
// そのまま表示され続けてしまう。中身が変わった画像だけキーが変わる。
// data/*.js のハッシュを計算するより前に行うと、ここで書き換えた内容が
// 上のキーへ反映されないため、必ず後に置くこと(下で data/*.js を測り直す)。
const IMAGE_HOST_FILES = [
  'data/images/images-ally.js',
  'data/images/images-enemy.js',
  'data/breeder.js',
  // 曲えらびのジャケット(images/song-art/…)もここから参照している
  'data/rhythm-mode.js',
  'data/rhythm-list.js',
  // イベントの告知画像(images/events/…)
  'data/rhythm-event.js',
  'data/changelog.js',
  // 覚醒ムーの必殺技ムービー(movies/…mp4)。敵データの specialMovie から参照している
  // (HELL の説明の動画 movies/hell-guide-*.mp4・.webm は data/rhythm-mode.js の RHYTHM_HELL_GUIDE_VIDEOS から)
  'data/enemy-monsters.js',
  // モンヒロサクセスのアイテムの絵(images/success/items/…)。まだ index.html からは読まれない
  'data/success-items.js',
  // モンヒロサクセスの景色(images/success/scenes/…)。まだ index.html からは読まれない
  'data/success-scenes.js',
  // 起動の読み込み画面の歩くモッチー(BOOT_MOCCHI_WALK)。本体やデータより先に取るので index.html に直に書いている(2026-12-10 r1210-002)
  'index.html',
];
let imageCount = 0, imageChanged = 0;
for (const rel of IMAGE_HOST_FILES) {
  const hostPath = path.join(REPO_ROOT, 'monster-hero', rel);
  if (!fs.existsSync(hostPath)) continue;
  const before = fs.readFileSync(hostPath, 'utf8');
  const after = require('./image/stamp-host')(before, rel, () => imageCount++);
  if (after !== before) { fs.writeFileSync(hostPath, after); imageChanged++; }
}

// 画像のキーを書き換えたぶん data/*.js の中身も変わるので、index.html 側のキーを測り直す
if (imageChanged) {
  lateText.run();
  const index2 = fs.readFileSync(indexPath, 'utf8');
  const redone = index2.replace(/(<script src="(data\/[^"?]+\.js)\?v=)[^"]*(")/g, (match, head, relPath, tail) => {
    const filePath = path.join(REPO_ROOT, 'monster-hero', relPath);
    const hash = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex').slice(0, 12);
    const i = dataKeys.findIndex(k => k.startsWith(relPath + '='));
    if (i >= 0) dataKeys[i] = `${relPath}=${hash}`;
    return `${head}${hash}${tail}`;
  });
  fs.writeFileSync(indexPath, redone);
}

// 起動の画面「円盤石の扉」の印。新しいホームの印と同じ値を index.html へ打つ(印を2か所で持たない・2026-12-23)
{
  const door = require('./boot/boot-door-flag').readFlag(REPO_ROOT); // 宣言が見つからない時は、ここで組み立てが止まる
  const html = fs.readFileSync(indexPath, 'utf8'), next = html.replace(/^var BOOT_DOOR_RELEASE = (?:true|false);$/m, `var BOOT_DOOR_RELEASE = ${door};`);
  if (!/^var BOOT_DOOR_RELEASE = /m.test(html)) throw new Error('index.html に BOOT_DOOR_RELEASE の行がありません');
  if (next !== html) fs.writeFileSync(indexPath, next);
}
console.log(`BUILD_DATE、version.json を ${stamp} に更新しました（CHANGELOGは変更しません）`);
console.log(`data/*.js のキャッシュキー: ${dataKeys.join(' / ')}`);
console.log(`tailwind.css のキャッシュキー: ${tailwindKey}`);
console.log(`画像のキャッシュキー: ${imageCount}枚`);