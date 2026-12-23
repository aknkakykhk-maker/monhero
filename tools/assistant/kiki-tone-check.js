// ききの口調を見張る(2026-12-22)。
//
//   node tools/assistant/kiki-tone-check.js
//
// 2026-12-22・社長「ききはそもそもでつとかまつは言うけどまちたとかそういう赤ちゃん言葉ではない」。
// ききが崩すのは「です→でつ」「ます→まつ」だけ。ほかはふつうの丁寧語(ました・でした・ください・ません・ましょう)。
//
// 同じ日の窓口の決め: ききの台詞に、ふつうの「です」「ます」も残さない(「でつ」「まつ」にそろえる)。
// こちらはほかの助手がふつうに言う言葉なので、ききの台詞だけを kiki-lines.js で取り出して見る。
// 社長「です、ますは絶対にでつ、まつになるよ」。例外は、ほかの人の言葉や手紙を読み上げる所だけ(下の QUOTES に1つずつ挙げる)。
//
// ゲームに出る文(data・src/parts・中継役)と、台本の元(事件簿・モンヒロサクセス)のどこにも、赤ちゃん言葉が無いかを見る。
// ほかの助手もこの言い方はしないので、話し手では分けない。「立ちまつ」「待ちまつ」は「立ちます」の形なので対象外。
// 曲名「全部必殺技でつ」・歌詞は、もともとこの言い方を含まない。過去の更新履歴は見ない。
'use strict';
const fs = require('fs');
const path = require('path');
const { kikiLines, politeAt } = require('./kiki-lines');

const ROOT = path.join(__dirname, '..', '..');
const BABY = /まちた|まつた|でちた|でつた|くだちゃい|くだしゃい|くだたい|まてん|まちぇん|ませんでつ|ましたでつ|まちょう|でちょう(?=[。！？?!♪ねか'"]|$)|わたちたち/;
// ききの台詞ではない物(理由つき)
const ALLOW = [
  '残念でちた。勇者より', // みゅあの読む、宝箱のいたずら書き(お話の小道具)
];
// ききが読み上げる、ほかの人の言葉・手紙の文(「です・ます」のままでよい)
const QUOTES = [
  'たくさん育てて、たくさん演奏してくれて、ありがとうございます』', // レジェンドブリーダーの手紙
  'レジェンドブリーダー優待パスをお贈りします』',
  'たくさんの曲を、たくさん鳴らしてくれて、ありがとうございます』', // ビートマスターの手紙
  'ビートマスター優待券をお贈りします』',
  '「代わります」って書いた紙', // ビートクエスト: 置き手紙
  '『夜になったら、ちゃんと話します』って', // 事件簿: 白瀬の言葉
];
const files = [];
const walk = (dir, ok) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).forEach((e) => {
  const p = `${dir}/${e.name}`;
  if (e.isDirectory()) walk(p, ok);
  else if (ok(p)) files.push(p);
});
walk('monster-hero/data', (p) => /\.(js|json)$/.test(p) && !/changelog\.js$/.test(p));
walk('monster-hero/src/parts', (p) => /\.jsx$/.test(p));
walk('supabase/functions', (p) => /\.(js|ts)$/.test(p));
walk('docs/progress/player-raise/script', (p) => /\.js$/.test(p));
files.push('docs/progress/event-xmas-2026/SCRIPT.md');
fs.readdirSync(path.join(ROOT, 'docs/progress/event-xmas-2026/arcs')).filter((n) => n.endsWith('.md')).forEach((n) => files.push(`docs/progress/event-xmas-2026/arcs/${n}`));

const ng = [];
let seen = 0;
let lines = 0;
files.forEach((f) => {
  const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
  if (/\.jsx?$/.test(f) && !f.startsWith('supabase/')) {
    kikiLines(src).forEach((l) => {
      lines += 1;
      if (/ましょ(?!う)/.test(l.text)) ng.push(`${f}:${src.slice(0, l.start).split('\n').length} 「${l.text.slice(0, 40)}」(ましょ→ましょう)`);
      if (politeAt(QUOTES.reduce((s, q) => s.split(q).join(''), l.text)).length) ng.push(`${f}:${src.slice(0, l.start).split('\n').length} 「${l.text.slice(0, 40)}」(です→でつ・ます→まつ)`);
    });
  }
  src.split('\n').forEach((line, i) => {
    if (/でつ|まつ/.test(line)) seen += 1;
    let text = ALLOW.reduce((s, a) => s.split(a).join(''), line);
    if (/^\s*(\/\/|\*)/.test(text)) return;
    // 決まりを書いた行(speech・中継役の決まり)は、だめな例として「まちた」を挙げている
    text = text.replace(/(「まちた」|「くだちゃい」)+(のような|などの)赤ちゃん言葉/g, '');
    const m = BABY.exec(text);
    if (m) ng.push(`${f}:${i + 1} 「…${text.slice(Math.max(0, m.index - 18), m.index + m[0].length + 6)}…」`);
  });
});
if (seen < 300) ng.push(`ききの台詞が読めていない(でつ・まつ の行が ${seen})`);
if (lines < 3000) ng.push(`ききの台詞を取り出せていない(${lines} 行)`);
if (ng.length) {
  ng.slice(0, 20).forEach((x) => console.log(`NG: ${x}`));
  console.log(`NG ${ng.length}件: ききは「です→でつ」「ます→まつ」。ほかはふつうの丁寧語(ました・でした・ください・ません・ましょう)に直す`);
  process.exit(1);
}
console.log(`OK: ききの赤ちゃん言葉なし(${files.length} ファイル・ききの台詞 ${lines})`);
