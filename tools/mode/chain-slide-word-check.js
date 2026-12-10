#!/usr/bin/env node
// CHAIN SLIDE の白いノーツを、画面に出る文で「節」と呼んでいないかを見る(2026-12-10 社長「節って単語出すつもりなの？」・「普通に他と同じ判定の1つだよ」)。
// 白いノーツは、ほかのノーツと同じ判定の1つとして普通の言葉で書く。コードの中の名前(nodeMs など)・コメントはそのままでよい。
// 見る所: ヘルプ(data/help.js)・あそびかた練習とノーツ図鑑(data/rhythm-mode.js)・助手の台詞(data/assistants.js)・
//         モンヒロビートの画面の部品(src/parts の 13・28・29・30・33・58・73・80 のモンヒロビートのもの)の、コメントを除いた文字列。
// 更新履歴(data/changelog.js)も見る(2026-12-10 窓口「更新履歴も含めて」。前の文も言い換え、既読の印は seenAliases で残した)。季節・小節・節目・節約・調節などの別の語は数えない。
//   node tools/mode/chain-slide-word-check.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const MH = path.join(ROOT, 'monster-hero');
const FILES = [
  'data/help.js', 'data/rhythm-mode.js', 'data/assistants.js', 'data/changelog.js',
  ...fs.readdirSync(path.join(MH, 'src/parts'))
    .filter((f) => /^(13-bgm-and-rhythm-settings|28-rhythm-|29-rhythm-|30-rhythm-|33-rhythm-|58-screen-rhythm|73-screen-rhythm|80-screen-rhythm-)/.test(f) && f.endsWith('.jsx'))
    .map((f) => `src/parts/${f}`),
];
// 「節」を使う別の語(ノーツの呼び名ではない)
const OTHER_WORDS = /季節|小節|節目|節約|調節|関節|節分|節度|節穴|一節|1節|ひと節|節電/g;
// コメントを外す(文字列の中の // は残す。粗いが、画面の文に // は出てこない)
const stripComments = (src) => src
  .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (m, p) => p);
let found = 0;
for (const rel of FILES) {
  const file = path.join(MH, rel);
  if (!fs.existsSync(file)) continue;
  const lines = stripComments(fs.readFileSync(file, 'utf8')).split('\n');
  lines.forEach((line, i) => {
    const text = line.replace(OTHER_WORDS, '');
    if (!text.includes('節')) return;
    const at = text.indexOf('節');
    console.log(`NG: ${rel}:${i + 1} 「…${text.slice(Math.max(0, at - 25), at + 15).trim()}…」`);
    found++;
  });
}
if (found) {
  console.log(`NG: 画面に出る文に「節」が ${found} か所。CHAIN SLIDE の白いノーツは、ほかのノーツと同じ言い方(「白いノーツ」「判定ラインで取る」)で書く`);
  process.exit(1);
}
console.log(`OK: 画面に出る文に「節」は無い(${FILES.length} ファイル・季節・小節・節目などの別の語は除く)`);
