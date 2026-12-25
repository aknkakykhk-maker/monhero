#!/usr/bin/env node
// チャッピー(外部AI)に絵を作らせるプロンプトが、3つの決まりを満たしているかを見る。
// 台帳 r1126-115 追記36 の追記3(2026-11-29 社長「忘れないようなちゃんとルール化しといて」)。
//  ① 手本はリポジトリの GitHub リンクで書き、チャッピー自身に開いて見させる(添付させない)
//  ② できた絵は、受け取り専用の枝 art/inbox の received/ 配下へ(2026-12-25 r1223-661。main へ直接は入れさせない)、縮めずにコミットさせる(置き場所・ファイル名・コミットのリンク)
//  ③ 最後に、クロードへの引き継ぎ文を書かせ、リポジトリの置き場所へコミットさせる(社長に貼り直してもらわない・r1223-602)
// 対象: docs/progress 配下の .md の、``` で囲んだ頼み文のうち「作って/描いてください」と「PNG/画像/イラスト」を含むもの。
// 決まりより前に作った資料は OLD に並べて見逃す(新しく足した資料は必ず満たす)。
// コミット先が main のままの前の頼み文は MAIN_OLD(資料 → 本数)の分だけ、コミット先だけを見逃す。ほかの決まりは今までどおり見る。
// 使い方: node tools/art/chappy-prompt-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const BASE = path.join(ROOT, 'docs', 'progress');
const OLD = new Set(require('./chappy-prompt-old.json'));
const MAIN_OLD = require('./chappy-prompt-main-old.json');
const TO_MAIN = /main ブランチへ追加してコミット/;
const NEED = [
  ['① 手本の GitHub リンク', /https:\/\/github\.com\/aknkakykhk-maker\/monhero\/blob\/main\//],
  ['② art/inbox へコミットさせる', /art\/inbox ブランチへ追加してコミット/],
  ['② main や、ほかのブランチへは入れない', /main や、ほかのブランチへは入れない/],
  ['② 置き場所', /置き場所[:：]\s*tools\/art-sources\/[^\s]*received\//],
  ['② コミットのリンクを見せる', /コミットのリンク/],
  ['③ クロードへの引き継ぎ', /クロードへの引き継ぎ/],
];
function walk(d, out) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name.endsWith('.md')) out.push(p);
  }
  return out;
}
const bad = [];
let seen = 0;
const listOld = process.argv.includes('--list-old');
const failingFiles = new Set();
for (const f of walk(BASE, [])) {
  const rel = path.relative(ROOT, f).split(path.sep).join('/');
  const s = fs.readFileSync(f, 'utf8');
  const blocks = s.split('```').filter((_, i) => i % 2 === 1);
  let toMain = 0;
  blocks.forEach((b, i) => {
    if (!/(作って|描いて)ください/.test(b) || !/(PNG|画像|イラスト)/.test(b)) return; // 「描いてください」「画像」だけの頼み文も見る(2026-11-30 社長「毎回同じこと言わせないで」)
    seen++;
    const main = TO_MAIN.test(b);
    const old = main && ++toMain <= (MAIN_OLD[rel] || 0); // 前の資料に新しい頼み文を足しても、本数を超えた分は落ちる
    const miss = NEED.filter(([n, re]) => !re.test(b) && !(old && /art\/inbox|ほかのブランチ/.test(n))).map(([n]) => n);
    if (main && !old) miss.push('② main へ直接コミットさせない書き方');
    // ④ 切り抜いて使う絵(人物・影絵・アイコン)は背景を透過させる(2026-12-01 社長「つぎから透過させるプロンプトにしたほうがいいよ」)。背景画・ポスターは対象外
    if (/(影絵|切り抜|立ち絵|アイコン)/.test(b) && !/(背景画|ポスター|ジャケット)/.test(b) && !/透過/.test(b)) miss.push('④ 背景は透過');
    if (!miss.length) return;
    failingFiles.add(rel);
    if (!OLD.has(rel)) bad.push(`${rel} の ${i + 1} つめの頼み文: ${miss.join(' / ')} が無い`);
  });
}
if (listOld) { console.log(JSON.stringify([...failingFiles].sort(), null, 2)); process.exit(0); }
if (bad.length) {
  console.log(`NG チャッピー用プロンプトの決まり(手本のリンク・art/inbox へコミット・クロードへの引き継ぎ文をリポジトリへ置く)を満たさない頼み文 ${bad.length} 件`);
  bad.slice(0, 20).forEach((x) => console.log('  ' + x));
  console.log('  決まり: .claude/skills/monhero-image-generation/SKILL.md「チャッピーに絵を頼むプロンプト」');
  process.exit(1);
}
console.log(`OK チャッピー用プロンプト ${seen} 件を見た(決まりより前の資料 ${OLD.size} 本は見逃し)`);
