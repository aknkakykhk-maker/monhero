#!/usr/bin/env node
// 画面の文に、漢字で書ける語がひらがなで入っていないかを見る(2026-11-14 社長「漢字使えるのは漢字にして」。錠 ui-kanji・追跡表 r1114-089)
//   node tools/ui/ui-kanji-check.js            … 見る(当たりがあれば NG)
//   node tools/ui/ui-kanji-check.js --list     … 当たりを全部出す
//   node tools/ui/ui-kanji-check.js --fix <ファイル> … そのファイルの当たりを表のとおり置き換える(置き換えたあと差分を目で見ること)
// 表: tools/ui/ui-kanji-words.js(ひらがな → 漢字。ひらがなのままにする語は KEEP に理由つき)
// 見ないもの: 台詞・お話(台詞の部品の長い文、「」や語尾のある文、お話の台本・助手の台詞集)、出した更新履歴、
//   識別子・保存キー・data-* の値・比べる値、戦術カードの段(保存値)。探し方は ui-kanji-scan.js
// ★字を変えたら、tools を grep して、古い字で画面を探している検査を同じ PR で直す(2026-11-14 #6230 で取りこぼし、#6267 で直した)。
//   ボタンを押して閉じる・進む所は、古い字と新しい字の両方を拾う形にする(例: (?:分|わ)かった・(?:始|はじ)める)。ソースの注記の字で探している所は変えない
// 置き換えを部品ごとに進めているあいだは、まだの部品を PENDING に書いて見送る(済んだら消す)。
'use strict';
const path = require('path');
const { scanFile, applyFile, targetFiles } = require('./ui-kanji-scan.js');

// まだ置き換えていない部品(r1114-089 で部品ごとに PR を分けて進めている。済んだら消す)
const PENDING = [];

const NAME_PENDING = /^$/; // 見送る物の名前(いまは無い)

const args = process.argv.slice(2);
if (args[0] === '--fix') {
  const rel = args[1];
  if (!rel) { console.log('使い方: --fix <ファイル>'); process.exit(1); }
  const n = applyFile(rel, null, { skipName: (h) => NAME_PENDING.test(h) });
  console.log(`${rel}: ${n} か所を置き換えた`);
  process.exit(0);
}
const list = args.includes('--list');
const found = [];
// 従来の全曲版は targetFiles の外。移した共通部分・生成した一覧には、元の案内4件と
// CSS コメント1件の原文が1回ずつ残ることと、新たな当たりがないことの両方を求める。
const rhythmText = [
  ['えらんで','おつかれさま。あとは曲をえらんで遊んでみてください。'],
  ['はじめて','はじめての HELL は「'],
  ['はじめて','はじめての人向け。TAPが中心で、押す場所も大きく動きません。'],
  ['いちばん','空中のノーツが入る、いちばん上の難易度。その曲の MASTER をクリアすると開きます。'],
  ['わかる','d471ef6a1b4372ea'],
];
const common = 'tools/mode/song-files/common.txt';
for (const f of [...targetFiles(),common]) {
  if (PENDING.some(re => re.test(f))) continue;
  const hits = scanFile(f);
  const rhythm = f === common || f === 'monster-hero/data/rhythm-list.js';
  const actual = [];
  for (const it of hits) {
    for (const h of it.hits) {
      if (NAME_PENDING.test(h.h)) continue;
      if (rhythm) {
        const text = it.text.length < 100 ? it.text : require('node:crypto').createHash('sha256').update(it.text).digest('hex').slice(0,16);
        actual.push([h.h,text]);
      } else found.push(`${f.replace('monster-hero/', '')}:${it.line} 「${h.h}」→「${h.k}」 … ${it.text.replace(/\s+/g, ' ').slice(Math.max(0, h.at - 8), h.at + h.h.length + 8)}`);
    }
  }
  if (rhythm && JSON.stringify(actual) !== JSON.stringify(rhythmText)) {
    found.push(f + ' 元の案内・CSSの表記と違います ' + JSON.stringify(actual));
  }
}
if (found.length) {
  console.log(`NG: 画面の文に、漢字で書ける語がひらがなで ${found.length} か所(表: tools/ui/ui-kanji-words.js)`);
  for (const s of (list ? found : found.slice(0, 15))) console.log('  ' + s);
  if (!list && found.length > 15) console.log(`  …ほか ${found.length - 15} か所(--list で全部)`);
  console.log('  直し方: 漢字にする。台詞・名前で直さない物なら ui-kanji-scan.js の EXCEPT か ui-kanji-words.js の KEEP に理由つきで足す');
  process.exit(1);
}
console.log('OK: 画面の文に、表のひらがなの語は無い');
