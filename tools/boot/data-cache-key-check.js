const TOOLS_DIR = require('path').join(__dirname, '..'); // tools/ 直下。分類フォルダから見た1つ上
// index.html が読み込む data/*.js のキャッシュキー(?v=)が、いまのファイルの中身と一致しているかを確認する。
//
// 背景: 本体(game-system.compiled.js)のキャッシュキーはGAME_BUILDで毎回更新されるが、
// data/*.js のキーは手書きの固定値だった。data/breeder.js に新しい定義を足しても
// キーが変わらないため、ブラウザは古いbreeder.jsを使い続け、
// 「本体は新しいのにデータが古い」状態で参照エラー → 画面が真っ暗になった。
// tools/stamp-version.js が中身のハッシュへ揃えるようになったので、ここで出荷前に検証する。
// あわせて __mhBoot の BOOT_SIZES も実ファイルと一致することを確認し、
// dataファイルだけ変更して正規ビルドを通し忘れた状態を配信前に止める。
const fs = require('fs');
const crypto = require('crypto');
const path = require('path');

const root = path.resolve(TOOLS_DIR, '..');
const indexPath = path.join(root, 'monster-hero/index.html');
const index = fs.readFileSync(indexPath, 'utf8');
const source = fs.readFileSync(path.join(root, 'monster-hero/src/game-system.jsx'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

const sizesMatch = index.match(/var SIZES = (\{.*?\}); \/\* BOOT_SIZES \*\//);
check('index.htmlにBOOT_SIZESがある', !!sizesMatch);
const bootSizes = sizesMatch ? JSON.parse(sizesMatch[1]) : {};

const tags = [...index.matchAll(/<script src="(data\/[^"?]+\.js)\?v=([^"]*)"/g)];
check('index.htmlがdata/*.jsを読み込んでいる', tags.length > 0, `${tags.length}件`);

for (const [, relPath, key] of tags) {
  const filePath = path.join(root, 'monster-hero', relPath);
  const exists = fs.existsSync(filePath);
  if (!exists) { check(`${relPath} が存在する`, false); continue; }
  const bytes = fs.readFileSync(filePath);
  const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  check(`${relPath} のキャッシュキーが中身と一致`, key === hash, key === hash ? key : `index=${key} / 実際=${hash}`);
  check(`${relPath} のBOOT_SIZESが実サイズと一致`, bootSizes[relPath] === bytes.length,
    bootSizes[relPath] === bytes.length ? `${bytes.length} bytes` : `index=${bootSizes[relPath]} / 実際=${bytes.length}`);
}

// ★鍵が固定のままだと、端末の控え(sw.js の mh-code-v1。鍵が同じなら中身を見ずに返す)がずっと古い中身を返す。
//   <script data-～ src="data/…"> のように src の前へ印を書いた1本(控えを戻す部品)が、これで2か月近く古いままだった(2026-12-25)。
//   HTML の書き方によらず data/ の読み込みを全部数え、端末に控える一覧(asset-manifest.json の core)も、1つずつ中身と比べる。
{
  const all = [...index.matchAll(/<script\b[^>]*\bsrc="(data\/[^"?]+\.js)[^"]*"/g)].map((m) => m[1]);
  const seen = new Set(tags.map((m) => m[1]));
  check('index.html の data/*.js は、1つ残らず鍵を打つ対象になっている', all.length === tags.length, all.filter((f) => !seen.has(f)).join('・') || `${all.length}件`);
  const files = JSON.parse(fs.readFileSync(path.join(root, 'monster-hero/asset-manifest.json'), 'utf8')).files;
  // vendor/ は版の番号(18)を鍵にしている。中身を替える時は番号も替える
  const core = Object.entries(files).filter(([f, e]) => e.pack === 'core' && !f.startsWith('vendor/'));
  const old = core.filter(([f, e]) => crypto.createHash('sha256').update(fs.readFileSync(path.join(root, 'monster-hero', f))).digest('hex').slice(0, 12) !== e.v).map(([f, e]) => `${f}(${e.v})`);
  check('端末に控える本体とデータの鍵が、どれも中身と一致', core.length > 0 && old.length === 0, old.join('・') || `${core.length}件`);
}

// 見た目のCSS(tailwind.css)も data/*.js とまったく同じ扱いにする。
// これは tools/build-tailwind.js の生成物で、クラスを1つ足すと中身が変わる。
// キーが同じままだと端末に残った古いCSSが使われ、「足したクラスだけ効かない」画面になる。
// あわせて、外部CDN(cdn.tailwindcss.com)へ戻っていないことも見る。戻ると
// 起動のたびにブラウザの中でCSSを組み立てることになり、CDNが落ちれば見た目が全部崩れる
{
  const m = index.match(/<link rel="stylesheet" href="(tailwind\.css)\?v=([^"]*)"/);
  check('index.htmlが tailwind.css を読み込んでいる', !!m);
  if (m) {
    const cssPath = path.join(root, 'monster-hero', m[1]);
    const exists = fs.existsSync(cssPath);
    check(`${m[1]} が存在する`, exists);
    if (exists) {
      const bytes = fs.readFileSync(cssPath);
      const hash = crypto.createHash('sha256').update(bytes).digest('hex').slice(0, 12);
      check(`${m[1]} のキャッシュキーが中身と一致`, m[2] === hash, m[2] === hash ? hash : `index=${m[2]} / 実際=${hash}`);
      check(`${m[1]} のBOOT_SIZESが実サイズと一致`, bootSizes[m[1]] === bytes.length,
        bootSizes[m[1]] === bytes.length ? `${bytes.length} bytes` : `index=${bootSizes[m[1]]} / 実際=${bytes.length}`);
    }
  }
  check('Tailwind を外部CDNから読み直していない', !index.includes('cdn.tailwindcss.com'));
  const buildTailwind = require(path.join(root, 'tools', 'build-tailwind'));
  const tw = buildTailwind.checkTailwind();
  check('tailwind.css がいまのソースから作られている', tw.ok, tw.ok ? tw.fingerprint : tw.reason);
  // 指紋は Tailwind の設定の本文も混ぜて作る。そこへ絶対パスが入ると、リポジトリの
  // 置き場所ごとに指紋が変わり、CI(/home/runner/work/…)と手元(/home/user/…)で
  // 食い違って「古い」と誤判定する(実際に GitHub Actions でだけ落ちた)
  check('Tailwind の設定に絶対パスが入っていない(置き場所で指紋が変わらない)',
    !buildTailwind.CONFIG_SOURCE.includes(root), buildTailwind.CONFIG_SOURCE.includes(root) ? `設定に ${root} が入っている` : '');
}

check('本体JSはGAME_BUILDでキャッシュを更新する', /game-system\.compiled\.js\?v=' \+ GAME_BUILD/.test(index));
// 先読み(__mhBoot.prefetch)も同じ GAME_BUILD を使う(ずれると同じ本体を2回取る)
check('本体JSの先読みも同じGAME_BUILDを使う', /prefetch\('game-system\.compiled\.js', 'game-system\.compiled\.js\?v=' \+ GAME_BUILD[,)]/.test(index));
// GAME_BUILD は本体の中身のハッシュ(2026-10-27 から。時刻だと中身が同じでも版が変わり、事前ダウンロードにためた物が使えない)
{
  const r = require(path.join(root, 'tools/stamp-game-build.js')).checkGameBuild();
  check('GAME_BUILDが本体の中身のハッシュと一致', r.ok, r.ok ? r.value : r.reason);
}
check('stamp-version.jsが中身のハッシュでキーを打つ', fs.readFileSync(path.join(root, 'tools/stamp-version.js'), 'utf8').includes("createHash('sha256')"));

// 万一データ側が古いままでも画面が真っ暗にならないよう、参照側で既定値へ落とす
check('未定義でも落ちないように参照している',
  source.includes("const SKIP_TICKETS = (typeof SKIP_TICKET_BY_DIFFICULTY !== 'undefined' && SKIP_TICKET_BY_DIFFICULTY) || {};"));
// 生の名前を使ってよいのは、既定値へ落とすこの1行だけ
const rawUses = source.split('\n').filter(line => line.includes('SKIP_TICKET_BY_DIFFICULTY') && !line.includes('const SKIP_TICKETS ='));
check('画面側は直接SKIP_TICKET_BY_DIFFICULTYを参照しない', rawUses.length === 0, rawUses.join(' / '));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);