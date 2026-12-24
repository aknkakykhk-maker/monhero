#!/usr/bin/env node
// 配信用の Tailwind CSS を作る。
//
//   node tools/build-tailwind.js            … 中身が変わっていれば作り直す
//   node tools/build-tailwind.js --force    … 必ず作り直す
//   node tools/build-tailwind.js --check    … 作らず、いまの tailwind.css が最新かだけ見る
//   → monster-hero/tailwind.css
//
// 【なぜ要るか】
// 以前は index.html が https://cdn.tailwindcss.com を読み、**ブラウザの中でCSSを作っていた**
// (docs/refactor/TECH_DEBT_AUDIT.md TD-13)。起動のたびに
// 「スクリプトを取りに行く → ソースを走査する → CSSを組み立てる」の3つが走り、
// CDNが落ちれば見た目が全部崩れる。作っておけば1ファイル読むだけで済む。
//
// 切り替えられることは事前に数えて確かめた(欠けるクラス0件・111KB)。
// 調査の記録は docs/refactor/TAILWIND_STATIC_REPORT.md。
//
// 【landscape: の差し替えについて】
// 自前で画面を回しているとき(端末が向きの指定を受け付けない端末のための逃げ道)は、
// 端末そのものは縦のままなので @media (orientation: landscape) が成立せず、
// landscape: がひとつも効かない。横長の器に縦持ち用の並びが入って一覧がほぼ消える。
// ★Tailwind 3.4 は landscape: を最初から持っていて、addVariant で同じ名前を足しても
//   **無視される**(@media の規則しか出ない)。静的化してからずっと、回したときの規則が
//   1つも出ていなかった(2026-09-26・ユーザー報告「縦横画面で変えたら表示がえぐい」)。
//   そこで、作ったCSSの @media (orientation:landscape) の中身を、
//   [data-mh-view-rotation=true] の下にもう一度書き写す(withRotationCopy)。
//
// 【古くなっていないかの見張り方】
// tailwindcss は optionalDependencies なので CI(npm ci --omit=optional)には入らない。
// CI では作り直せないので、**元になった中身の指紋をCSSの1行目へ書いておき**、
// それが今のソースと一致するかだけを見る(node tools/build.js --check が呼ぶ)。
// 指紋からは「毎回必ず変わるもの」を外してある。外さないと、中身が1文字も変わっていなくても
// ビルドのたびに作り直すことになる(7秒かかる)。外しているのは次の2つ。
//   ・BUILD_DATE の値(ビルドのたびに変わる。Tailwind のクラス名ではない)
//   ・?v=<ハッシュ> のキャッシュキー(絵や音源を差し替えると変わる。これもクラス名ではない)
//   ・game-system.jsx の先頭にある generated-sha256(BUILD_DATE を打ち直すだけでも変わる)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');
const { withHalloweenTheme } = require('./theme/halloween-theme-css');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'monster-hero', 'tailwind.css');
const WORK = path.join(__dirname, '.tailwind-build');
const CONFIG = path.join(WORK, 'config.js');
const INPUT = path.join(WORK, 'input.css');
const BIN = path.join(ROOT, 'tools', 'node_modules', '.bin', 'tailwindcss');
const MARK = 'tailwind-source';

// Tailwind が走査する対象。index.html は自前CSSしか使っていないので入れない
const GAME_SYSTEM = path.join(ROOT, 'monster-hero', 'src', 'game-system.jsx');
const DATA_DIR = path.join(ROOT, 'monster-hero', 'data');
// 更新履歴とヘルプを分けた写し(tools/split-late-text.js)は材料に数えない。中身は元の changelog.js・help.js と同じで、
// 写しは CSS より後に作るので、数えると、まっさらな所で組み立てた時に CSS がいつも「古い」になる(2026-12-24 #10728)
const LATE_COPIES = ['changelog-list.js', 'changelog-body.js', 'help-list.js', 'help-body.js'];

// 設定の本文には**絶対パスを書かない**。書くとリポジトリの置き場所ごとに指紋が変わり、
// CI(/home/runner/work/…)と手元(/home/user/…)で食い違って「古い」と誤判定する
// (実際に GitHub Actions でだけ build.js --check が落ちた)。
// 置き場所は設定ファイル自身の位置(tools/.tailwind-build/)から数える。
const CONFIG_SOURCE = `const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
module.exports = {
  content: [path.join(ROOT, 'monster-hero', 'src', 'game-system.jsx'),
            path.join(ROOT, 'monster-hero', 'data', '*.js'),
            '!' + path.join(ROOT, 'monster-hero', 'data', '{changelog,help}-{list,body}.js')],
  theme: { extend: {} },
  // landscape: は Tailwind が最初から持っている(@media (orientation: landscape))。
  // 自前で回したとき用の写しは build-tailwind.js の withRotationCopy が足す(rotation-copy v2)
  // 画面テーマ「ハロウィン」の色の置き換えは tools/theme/halloween-theme-css.js が足す(halloween-theme v1)
  plugins: [],
};
`;

// ビルドのたびに必ず変わる値を落とす。ここに残すと中身が同じでも指紋だけが動く
const normalize = (text) => text
  .replace(/const BUILD_DATE = "[^"]*";/g, 'const BUILD_DATE = "";')
  .replace(/\?v=[0-9a-f]{6,}/g, '?v=')
  // game-system.jsx の先頭には parts の連結ハッシュが書いてある。BUILD_DATE を打ち直すだけでも変わる
  .replace(/generated-sha256:\s*[0-9a-f]+/g, 'generated-sha256:');

function contentFiles() {
  const files = [GAME_SYSTEM];
  for (const name of fs.readdirSync(DATA_DIR).filter((n) => n.endsWith('.js') && !LATE_COPIES.includes(n)).sort()) {
    files.push(path.join(DATA_DIR, name));
  }
  return files;
}

function fingerprint() {
  const h = crypto.createHash('sha256');
  h.update(CONFIG_SOURCE);
  // ハロウィンの色の置き換え規則も tailwind.css の一部。ここを直したら作り直す（指紋に入れないと古いまま残る）
  h.update(fs.readFileSync(path.join(__dirname, 'theme', 'halloween-theme-css.js'), 'utf8'));
  // 回したとき用の写し方も同じ(2026-12-22)
  h.update([rotatedCondition, rotatedRules, withoutRotatedPortrait, withRotationCopy].map(String).join(''));
  for (const file of contentFiles()) {
    h.update(path.basename(file));
    h.update(normalize(fs.readFileSync(file, 'utf8')));
  }
  return h.digest('hex').slice(0, 16);
}

function embeddedFingerprint() {
  if (!fs.existsSync(OUT)) return null;
  const head = fs.readFileSync(OUT, 'utf8').slice(0, 200);
  const m = head.match(new RegExp(`${MARK}:\\s*([0-9a-f]+)`));
  return m ? m[1] : null;
}

// 作ったCSSの @media (orientation:landscape){…} の中の規則を、
// [data-mh-view-rotation=true] の下へ書き写して、その @media のすぐ後ろへ置く。
// 位置を同じにするのは、@media 版と同じく「ふだんのクラスより後ろ」で勝たせるため。
const ROTATION_SCOPE = '[data-mh-view-rotation=true]';
// 丸かっこの外にあるカンマで分ける(:is(a,b) の中のカンマでは切らない)
function splitSelectors(text) {
  const out = []; let depth = 0, from = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (c === ',' && depth === 0) { out.push(text.slice(from, i)); from = i + 1; }
  }
  out.push(text.slice(from));
  return out.map((sel) => sel.trim()).filter(Boolean);
}
// 中身を「セレクタ{宣言}」の並びとして読み、[data-mh-view-rotation=true] の下へ写す。
// 入れ子の @ 規則(例: landscape:[@media(max-height:440px)]:… が作る @media)は、その中身を同じように写して、同じ @ 規則で包む。
// ★2026-11-07 まで、入れ子が1つでもあると、そのかたまり全部を写さずに捨てていた(return null)。
//   横画面のクラスに入れ子の @media が1つ足されただけで、回したとき用の規則が数百件まとめて消え、
//   iPhone の「🔄 横」で画面がいっせいに崩れた(社長「モンビーの画面ひどくなってる」)。
function blockEnd(text, open) {
  let depth = 1, j = open + 1;
  for (; j < text.length && depth > 0; j++) {
    if (text[j] === '{') depth++;
    else if (text[j] === '}') depth--;
  }
  return j; // 閉じかっこの次
}
// 回した画面の高さは端末の幅・幅は端末の高さ。画面の大きさの条件は、縦横を入れ替えて写す(2026-12-22)。
// それまで @media(max-height:440px) などは端末の縦の長さで見ていて、「低い画面では隠す・詰める」が回した画面で効かなかった
// (ビートランクの窓の「閉じる」が画面の外へ出て押せなかった・社長「縦横ボタンで横にした画面の不具合が多い」)
const rotatedCondition = (head) => head.replace(/\b(min|max)-(height|width)\b/g, (_, m, k) => `${m}-${k === 'height' ? 'width' : 'height'}`);
function rotatedRules(body) {
  const rules = []; let i = 0;
  while (i < body.length) {
    const open = body.indexOf('{', i);
    if (open < 0) break;
    const selector = body.slice(i, open);
    if (selector.trim().startsWith('@')) {
      const end = blockEnd(body, open);
      const inner = rotatedRules(body.slice(open + 1, end - 1));
      if (inner) rules.push(`${rotatedCondition(selector.trim())}{${inner}}`);
      i = end;
      continue;
    }
    const close = body.indexOf('}', open);
    if (close < 0) break;
    const decls = body.slice(open + 1, close);
    rules.push(`${splitSelectors(selector).map((sel) => `${ROTATION_SCOPE} ${sel}`).join(',')}{${decls}}`);
    i = close + 1;
  }
  return rules.join('');
}
// 縦向きの条件(portrait:)は、端末が縦のまま絵を回している間も成り立ってしまう。回した器の中では効かないようにする(2026-12-22)。
// :where で包むので、強さ(どちらの指定が勝つか)は変わらない。疑似要素(::before など)は後ろに残す
function withoutRotatedPortrait(css) {
  const head = /@media ?\(orientation:\s*portrait\)[^{]*\{/g; let out = '', last = 0, m;
  const outside = `:where(:not(${ROTATION_SCOPE} *))`;
  while ((m = head.exec(css))) {
    const open = m.index + m[0].length - 1, end = blockEnd(css, open);
    const body = css.slice(open + 1, end - 1);
    out += css.slice(last, open + 1) + body.replace(/([^{}]+)(\{[^{}]*\})/g, (_, sel, decl) => splitSelectors(sel).map((x) => {
      const p = x.search(/::(?:before|after|placeholder|marker|-)/); return p < 0 ? x + outside : x.slice(0, p) + outside + x.slice(p);
    }).join(',') + decl) + '}';
    last = end; head.lastIndex = end;
  }
  return out + css.slice(last);
}
function withRotationCopy(css) {
  // ① 横向きの条件(landscape:) ② 画面の高さだけの条件([@media(max-height:480px)]: など) ③ その2つを合わせた条件
  const head = /@media ?(?:\(orientation:\s*landscape\)|(?:\(orientation:\s*landscape\) and )?(\((?:max|min)-height:\s*[\d.]+px\)))\{/g;
  let out = '', last = 0, m, copied = 0;
  while ((m = head.exec(css))) {
    let depth = 1, j = m.index + m[0].length;
    for (; j < css.length && depth > 0; j++) {
      if (css[j] === '{') depth++;
      else if (css[j] === '}') depth--;
    }
    const body = css.slice(m.index + m[0].length, j - 1);
    const rules = rotatedRules(body);
    const copy = rules && m[1] ? `@media ${rotatedCondition(m[1])}{${rules}}` : rules;
    out += css.slice(last, j);
    if (copy) { out += copy; if (!m[1]) copied++; }
    last = j;
    head.lastIndex = j;
  }
  out += css.slice(last);
  if (!copied) throw new Error('@media (orientation:landscape) が見つからず、回したとき用の規則を作れませんでした');
  return out;
}

// 作り直す。tailwindcss が入っていないときは null を返す(呼び出し側が判断する)
function generate(fp) {
  if (!fs.existsSync(BIN)) return null;
  fs.mkdirSync(WORK, { recursive: true });
  fs.writeFileSync(CONFIG, CONFIG_SOURCE);
  fs.writeFileSync(INPUT, '@tailwind base;\n@tailwind components;\n@tailwind utilities;\n');
  execFileSync(BIN, ['-c', CONFIG, '-i', INPUT, '-o', OUT, '--minify'], { stdio: ['ignore', 'ignore', 'inherit'] });
  const css = withHalloweenTheme(withRotationCopy(withoutRotatedPortrait(fs.readFileSync(OUT, 'utf8'))));
  fs.writeFileSync(OUT, `/*! ${MARK}: ${fp} — tools/build-tailwind.js が作った生成物。直接編集しないこと */\n${css}`);
  return fs.statSync(OUT).size;
}

// build.js から呼ぶ。中身が変わっていなければ何もしない
function buildTailwindIfNeeded() {
  const fp = fingerprint();
  if (embeddedFingerprint() === fp) return { changed: false, fingerprint: fp };
  const size = generate(fp);
  if (size === null) return { changed: false, fingerprint: fp, missingTool: true, stale: true };
  return { changed: true, fingerprint: fp, size };
}

// build.js --materialize --force から呼ぶ。指紋が合っていても必ず作り直す(CI が「作った物 = 記録済み」を確かめるため)
function buildTailwindForce() {
  const fp = fingerprint();
  const size = generate(fp);
  if (size === null) return { changed: false, fingerprint: fp, missingTool: true };
  return { changed: true, fingerprint: fp, size };
}

// build.js --check と CI から呼ぶ。作り直さずに古くないかだけ見る
function checkTailwind() {
  if (!fs.existsSync(OUT)) return { ok: false, reason: 'monster-hero/tailwind.css がありません' };
  const fp = fingerprint();
  const embedded = embeddedFingerprint();
  if (!embedded) return { ok: false, reason: 'tailwind.css に元の中身の指紋がありません' };
  if (embedded !== fp) return { ok: false, reason: `tailwind.css が古いです(css=${embedded} / いまのソース=${fp})` };
  return { ok: true, fingerprint: fp };
}

module.exports = { buildTailwindIfNeeded, buildTailwindForce, checkTailwind, fingerprint, withRotationCopy, OUT, CONFIG_SOURCE };

if (require.main === module) {
  if (process.argv.includes('--check')) {
    const r = checkTailwind();
    console.log(r.ok ? `OK: tailwind.css は最新です(${r.fingerprint})` : `NG: ${r.reason}`);
    if (!r.ok) console.log('   node tools/build.js を実行してください');
    process.exit(r.ok ? 0 : 1);
  }
  const force = process.argv.includes('--force');
  const fp = fingerprint();
  if (!force && embeddedFingerprint() === fp) {
    console.log(`変更なし: monster-hero/tailwind.css は最新です(${fp})`);
    process.exit(0);
  }
  const size = generate(fp);
  if (size === null) {
    console.error('NG: tailwindcss が入っていません(cd tools && npm install で入ります)');
    process.exit(1);
  }
  console.log(`書き出しました: monster-hero/tailwind.css (${Math.round(size / 1024)} KB / ${fp})`);
  console.log('このあと node tools/build.js を通して、index.html のキャッシュキーを更新すること');
}
