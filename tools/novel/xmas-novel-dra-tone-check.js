#!/usr/bin/env node
// 事件簿の台本のドラの口調の見張り(2026-12-02 社長「ドラの喋り方がなんかへん。『見つけたの、おで』みたいな『〜なの』の女口調はさすがにおかしい」)。
//   口調の正本は monster-hero/data/assistants.js の「ドラ・全画面の基本セリフ」の前のコメント
//   (一人称「おで」・標準語のくだけた男性口調「〜だよ」「〜だ」「〜んだ」・「〜なんよ」は使わない)。
//   本編の会話・告知は tools/assistant/dra-tone-check.js が見ている。ここは事件簿の台本
//   (docs/progress/event-xmas-2026/SCRIPT.md と arcs/*.md。亡霊ルートも含む)のドラの台詞だけを見る。
//
//   ① 女口調の語尾: 文の終わりの「〜の」(拭いたの。起きないの。いるの。)・「〜のよ」「〜かしら」「〜わよ」「〜わね」・「〜でしょ」
//   ② 「〜の、おで」の倒置(見つけたの、おで)
//   ③ 「〜んよ」(そうなんよ)
//   正しい例外は EXCEPT に「行id・理由」で書く。
//
//   node tools/novel/xmas-novel-dra-tone-check.js
const fs = require('fs');
const path = require('path');

const DIR = path.resolve(__dirname, '../../docs/progress/event-xmas-2026');
// 行id → 理由(1件ずつ理由を書く)
const EXCEPT = {
};

// 動詞・形容詞・「ない」で終わる所の後ろの「の」だけを女口調とみなす(「黒い、フードの」「今の！」のような名詞の「の」は除く)
const RULES = [
  ['① 文の終わりの「〜の」', /(?:[たいるうくすつぬむぶぐ]|てる|ない)の(?=[。！？!?…」]|$)/],
  ['① 「〜のよ」「〜かしら」「〜わよ」「〜わね」', /のよ(?![うりく])|かしら|わよ(?!う)|(?<![こかさい])わね/],
  ['① 「〜でしょ」', /でしょ(?!う)/],
  ['② 「〜の、おで」の倒置', /の、おで(?![のにはがもを])/],
  ['③ 「〜んよ」', /んよ(?!う)/],
];

const files = ['SCRIPT.md', ...fs.readdirSync(path.join(DIR, 'arcs')).filter((f) => /\.md$/.test(f) && f !== 'README.md').sort().map((f) => `arcs/${f}`)];
const ng = []; let lines = 0; const used = new Set();
for (const rel of files) {
  fs.readFileSync(path.join(DIR, rel), 'utf8').split('\n').forEach((line, i) => {
    if (!/^\|/.test(line)) return;
    const cells = line.replace(/^\|/, '').replace(/\|\s*$/, '').split('|').map((c) => c.trim());
    if (cells.length < 4 || cells[1] !== 'ドラ') return;
    lines++;
    // ト書き()（）・〔〕・引いた言葉『』は除く
    const text = cells.slice(3).join('|').replace(/『[^』]*』/g, '').replace(/[(（][^()（）]*[)）]/g, '').replace(/〔[^〕]*〕/g, '');
    for (const [name, re] of RULES) {
      const m = text.match(re);
      if (!m) continue;
      if (EXCEPT[cells[0]]) { used.add(cells[0]); continue; }
      ng.push(`NG ${rel}:${i + 1} [${cells[0]}] ${name}「${text.slice(Math.max(0, m.index - 8), m.index + m[0].length + 2)}」`);
    }
  });
}
for (const id of Object.keys(EXCEPT)) if (!used.has(id)) ng.push(`NG 例外の表に、もう当たらない行がある: [${id}]`);
for (const n of ng) console.log(n);
console.log(`事件簿のドラの口調: 台詞 ${lines} 行 → ${ng.length ? `NG ${ng.length} 件` : 'OK(女口調の語尾・「〜の、おで」・「〜んよ」なし)'}`);
process.exit(ng.length ? 1 : 0);
