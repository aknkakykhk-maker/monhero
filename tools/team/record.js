#!/usr/bin/env node
// 窓口: 社長の決めごとを台帳へ1行で足す(番号・日付・形を機械でそろえる)。送るのは溜めてから node tools/ctx.js ship --ledger で1回。
//
//   node tools/ctx.js record "開発部(育成完了の画面・社長 02:32「はみ出し」): ボタンの字をそろえる"   … 新しい番号で足す(r<月日>-<次の番号>)
//   node tools/ctx.js record --add r1205-034 "進め方(質問の出し方・社長「…」): 本文に A・B・C・D"     … その番号の「追記N」で足す
//   node tools/ctx.js record --next                                                                   … 次の番号だけ見る
//
// 【なぜあるか】(2026-12-05 台帳 r1205-046)
// 台帳を手で書くと、表の形(| で始まる行)で書いて追跡表に取り込まれない(#8830 → #8831 で書き直し)・番号が重なる、が起きた。
// また1行足すたびに 枝 → 送る → PR → マージ をしていて、12/5 は PR 112 本のうち 37 本が台帳だけだった。
// この道具は手元のファイルに足すだけ。追跡表への取り込み・検査・公開は ship --ledger がまとめてやる。
// 新しい会話を作る前(その会話が決めごとを読む)と、見回りのたびに ship --ledger を1回打てば足りる。
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, today } = require('./lib');

const FILE = path.join(ROOT, 'docs', 'rules', 'PRESIDENT_DECISIONS.md');

// その日の次の番号(r1205-047)。text は台帳の全文
function nextId(text, day) {
  const pre = `r${day.slice(5, 7)}${day.slice(8, 10)}-`;
  let max = 0;
  for (const m of text.matchAll(new RegExp(pre + '(\\d{3})', 'g'))) max = Math.max(max, Number(m[1]));
  return pre + String(max + 1).padStart(3, '0');
}
// その番号の次の追記の数
function nextAppend(text, id) {
  let max = 0;
  for (const m of text.matchAll(new RegExp(id + ' 追記(\\d+)', 'g'))) max = Math.max(max, Number(m[1]));
  return max + 1;
}
// 足す1行を作る。形が悪ければ理由を投げる
function buildLine(text, body, { day, add } = {}) {
  const b = String(body || '').trim();
  if (!b) throw new Error('本文がありません');
  if (/\n/.test(b)) throw new Error('1行で書く(改行を入れない)');
  if (/^\s*\|/.test(b) || /\|\s*---/.test(b)) throw new Error('表の形では書かない(追跡表に取り込まれない)。「部(場面・社長の言葉): 決めたこと」の1行で');
  if (/^(<{7}|={7}|>{7})/.test(b)) throw new Error('ぶつかりの印が入っています');
  if (/^- ?20\d\d-\d\d-\d\d|^r\d{4}-\d{3}/.test(b)) throw new Error('日付と番号は道具が付けます(本文は「部(…): …」から)');
  if (!/^[^\s(（:：]{1,24}[((（]/.test(b) && !/^(窓口の)?進め方[::]/.test(b)) throw new Error('頭は「<部>(場面・社長の言葉): 」か「進め方: 」で始める(追跡表が部を読み取る)');
  if (add && !new RegExp(add + '(?!\\d)').test(text)) throw new Error(`${add} が台帳にありません`);
  const id = add ? `${add} 追記${nextAppend(text, add)}` : nextId(text, day);
  return { id, line: `- ${day} ${id} ${b}` };
}

function main() {
  const argv = process.argv.slice(2);
  const text = fs.readFileSync(FILE, 'utf8');
  const day = today();
  if (argv.includes('--next')) { console.log(nextId(text, day)); return; }
  const i = argv.indexOf('--add');
  const add = i >= 0 ? argv[i + 1] : '';
  const body = argv.filter((a, k) => !a.startsWith('--') && (i < 0 || k !== i + 1)).join(' ');
  let r;
  try { r = buildLine(text, body, { day, add }); } catch (e) { console.error('NG: ' + e.message); process.exit(1); }
  fs.writeFileSync(FILE, text.replace(/\n*$/, '\n') + r.line + '\n');
  console.log(`台帳に足しました: ${r.id}`);
  if (/^(窓口の)?進め方[::]|\s進め方[((:：]/.test(body)) console.log('※進め方の決めごと: 同じ PR で docs/rules/DECISIONS_NOW.md の行を書き換える(新しい話なら1行足す)。括弧に番号 ' + r.id + ' を入れる。道具やフックで守れるなら錠も(docs/rules/DECISION_LOCKS.md)');
  console.log('送るのは溜めてから: node tools/ctx.js ship --ledger(追跡表への取り込み・検査・公開をまとめてやる。新しい会話を作る前には必ず)');
}

if (require.main === module) main();
module.exports = { nextId, nextAppend, buildLine };
