// 第2章の台本(ch2-script.md)の全台詞を、話し手ごとの口調の決まりと1行ずつ突き合わせる(2026-12-12)。
//   node docs/progress/beat-quest-story-2026-12-11/voice-check-ch2.js [--ch1 | --ch3]
// 決まり: docs/spec/ASSISTANT_MUA_VOICE.md・docs/progress/assistant-peer/VOICE.md・ch2-script.md の「書式と決まり」
const fs = require('fs'); const path = require('path');
const F = path.join(__dirname, process.argv.includes('--ch1') ? 'ch1-script.md' : process.argv.includes('--ch3') ? 'ch3-script.md' : 'ch2-script.md');
const L = fs.readFileSync(F, 'utf8').split('\n');
const rows = [];
L.forEach((l, i) => { const w = l.match(/who:'(\w+)'/); const t = l.match(/(?<![A-Za-z])t:'([^']*)'/); if (w && t) rows.push({ no: i + 1, who: w[1], t: t[1] }); });
const KAO = /[(（][^)）]{1,12}[)）]/g;
const RULES = {
  mua: [[/じゃん(?!け)|まじ(?![めなり])/, '「じゃん」「まじ」は崩して書く'], [/(^|[^ぁ-ん])(私|わたし|僕|俺)/, '一人称はあたし'], [/でつ|まつ[。！？]|おで/, 'ほかの助手の口ぐせ']],
  kiki: [[/わたし/, '一人称は「私」'], [/くだちゃい/, '「くだちゃい」は出しすぎ'], [/(だよ|だね|してよ)[。！？]?$/, 'タメ口にしない']],
  atsu: [[/おれ|僕|わたし/, '一人称は「俺」'], [/(です|ます)[。！？笑]*$/, '敬語は使わない'], [/[^笑！？!?…♪)ｗw]$/, '文末は「笑」か記号']],
  dra: [[/(^|[^お])(俺|僕|私)/, '一人称は「おで」'], [/ほんま|やで|とる[。！]|とんだ/, '関西弁にしない']],
  momosuke: [[/あたし|(^|[^ぁ-ん])私/, '一人称は「もも」']],
  sorashido: [[/僕|俺|わたし/, '一人称は「自分」']],
  takt: [[/(^|[^く])(私|僕|俺)/, '一人称は「わたくし」']],
  issa: [[/ねじ/, '「ネジ」とカタカナで'], [/(^|[^ぁ-ん])(私|俺)/, '一人称は「ぼく」']],
};
const all = { ' ': [/'|\\/, '半角の \' と \\ を使わない'] };
const out = []; const per = {};
for (const r of rows) {
  const p = per[r.who] = per[r.who] || { n: 0, ng: 0, deco: 0, djan: 0, madi: 0, detsu: 0, kao2: 0 };
  p.n++;
  const probs = [];
  for (const [re, msg] of (RULES[r.who] || [])) if (re.test(r.t)) probs.push(msg);
  if ((r.t.match(KAO) || []).filter((k) => /[・ω´`°∀▽ロ]/.test(k)).length > 1) probs.push('顔文字は1本に1つまで');
  if (r.who === 'mua') { if (/ｗ|♪|〜|✨|💦|🤣|👍|👏|‼️/.test(r.t)) p.deco++; if (/ぢゃん/.test(r.t)) p.djan++; if (/まぢ/.test(r.t)) p.madi++; }
  if (r.who === 'kiki') { if (/でつ|まつ|まちた/.test(r.t)) p.detsu++; if (/♪/.test(r.t)) p.deco++; }
  if (r.t.length > 70) probs.push(`長い(${r.t.length}字)`);
  if (probs.length) { p.ng++; out.push(`${r.no}行 ${r.who}「${r.t}」 — ${probs.join('・')}`); }
}
const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '—');
console.log(`台詞 ${rows.length}本`);
for (const [w, p] of Object.entries(per)) {
  const extra = w === 'mua' ? ` ぢゃん ${p.djan}(${pct(p.djan, p.n)})・まぢ ${p.madi}・飾り ${p.deco}(${pct(p.deco, p.n)})` : w === 'kiki' ? ` でつ/まつ ${p.detsu}(${pct(p.detsu, p.n)})・♪ ${p.deco}` : '';
  console.log(`${w}: ${p.n}本・決まりに当たる ${p.ng}本${extra}`);
}
const mua = per.mua; const kiki = per.kiki;
const warn = [];
if (mua && (mua.djan / mua.n > 0.25)) warn.push('みゅあの「ぢゃん」が多い(ゲームは1割ほど)');
if (mua && (mua.deco / mua.n < 0.15 || mua.deco / mua.n > 0.6)) warn.push('みゅあの飾り(ｗ・♪・伸ばし・絵文字)の割合が外れている');
if (kiki && (kiki.detsu / kiki.n > 0.85)) warn.push('ききの「でつ」「まつ」が毎行になっている');
out.forEach((x) => console.log('NG ' + x)); warn.forEach((x) => console.log('注意 ' + x));
console.log(out.length || warn.length ? `NG ${out.length}・注意 ${warn.length}` : 'すべてOK');
process.exit(out.length ? 1 : 0);
