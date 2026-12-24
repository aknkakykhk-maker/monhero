// 台本の案から SCRIPT-11-13.md・PLAN.md と、社長が読むページ page/index.html を作る。 node docs/progress/beat-quest-ch2-story-2026-12-24/make.js
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..'), S1 = require('./script-11-13.js'), S = [...S1, ...require('./script-14-20.js')], D = require('./data.js');
const src = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
const pull = (n) => { // 今の台本を、データの文字列から取り出す
  const i = src.indexOf(`const ${n} `); let j = src.indexOf('=', i) + 1; while (/\s/.test(src[j])) j++;
  let d = 0, q = '', k = j;
  for (; k < src.length; k++) { const c = src[k]; if (q) { if (c === '\\') k++; else if (c === q) q = ''; continue; } if (`'"\``.includes(c)) { q = c; continue; } if (c === '/' && src[k + 1] === '/') { k = src.indexOf('\n', k); continue; } if ('[{('.includes(c)) d++; if (']})'.includes(c) && !--d) break; }
  return new Function(`return (${src.slice(j, k + 1)})`)();
};
const flat = (x) => (Array.isArray(x) ? x.flatMap(flat) : x && typeof x === 'object' ? (x.t || x.fxText ? [x] : Object.values(x).flatMap(flat)) : []);
const c1 = pull('BEAT_QUEST_STORY_CH1'), c2 = pull('BEAT_QUEST_STORY_CH2');
const old = new Set(flat(c2).map((x) => x.t).filter(Boolean)), pct = (c) => { const a = flat(c); return Math.round(100 * a.filter((x) => !x.t).length / a.length); };
const ep11 = c2.episodes.find((e) => e.no === 1 || e.no === 11), before = S[0].scenes.slice(0, S[0].scenes.findIndex((s) => s.fight));
const val = { old11: flat(c2.out0).length + flat(ep11.start).length, new11: before.reduce((n, s) => n + s.lines.length, 0), band1: pct(c1), band2: pct(c2) };
const fill = (t) => t.replace(/\{(old11|new11|band1|band2)\}/g, (_, k) => val[k]);
const isOld = (l) => old.has(l[1]);
const count = (e) => { const L = e.scenes.flatMap((s) => s.lines || []); return { all: L.length, keep: L.filter(isOld).length }; };
const book = (from, to) => { const id = `${from}-${to}`, md = [`# 第${from}〜${to}話の台本(全文)`, '', `\`make.js\` が作る。直す時は \`script-${id}.js\` を直す。「そのまま」は、台詞が今の台本と1字も変わらない行(地の文は変わっていることがある)。〔 〕は地の文。形は社長 OK(r1223-447)・**本体には入れていない。**`, ''];
for (const e of S.filter((x) => x.no >= from && x.no <= to)) {
  const c = count(e); md.push(`## 第${e.no}話 ${e.title}(${c.all}ページ・うち台詞がそのまま ${c.keep})`, '');
  for (const s of e.scenes) {
    if (s.fight) { md.push(`**★ ${s.fight}** — ${s.how}`, ''); continue; }
    md.push(`### ${s.h}`, `場面の作り: ${s.how}`, '', '| 話す人 | 文 | |', '|---|---|---|', ...s.lines.map((l) => `| ${l[0]} | ${l[2] ? `〔${l[2]}〕 ` : ''}${l[1]} | ${isOld(l) ? 'そのまま' : ''} |`), '');
  }
}
fs.writeFileSync(path.join(__dirname, `SCRIPT-${id}.md`), md.join('\n')); }; book(11, 13); book(14, 20);
const T = (h, rows) => [`| ${h.join(' | ')} |`, `|${h.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), ''];
fs.writeFileSync(path.join(__dirname, 'PLAN.md'), ['# 第2章のお話を、第1章と同じ質へ(案)', '', '`make.js` が `data.js` から作る。台本の全文は [`SCRIPT-11-13.md`](SCRIPT-11-13.md) と [`SCRIPT-14-20.md`](SCRIPT-14-20.md)。形は社長 OK(r1223-447・448)。**本体には入れていない。**', '',
  '## 今の第2章', ...T(['話', '題', '話の中身', '敵と終わり', '加わる仲間'], D.now), '## 第1章から続く約束・謎・笑い', ...T(['種類', '何', '出た所', '拾い方の案'], D.loose),
  '## 弱い所と直し方', ...T(['弱い所', '今', '直し方'], D.weak.map((r) => r.map(fill))), '敵の癖・専用武器・渡す武器の表は [`FOR-NUMBERS.md`](FOR-NUMBERS.md)。戦いの間にお話をはさむ作り足しは [`BETWEEN-BATTLES.md`](BETWEEN-BATTLES.md)。', '',
  '## 決まった事', ...D.done.map((a) => `- **${a[0]}**: ${a[1]}`), '',
  '## 気をつける事', '- 7本の武器には、第1章の落とし物で先に手に入る種類もある。お話で渡すのは初めてだが、持っている人には2本目になる。', '- 新しい癖の数字は、まだ計算していない。', '- 第3章の宿の歌に「今日、高いとこ裏返んなかったね」がある。第13話で裏返らなくなるので、入れる時にこの1行も直す。', '- 第3章の始まりの「宛名」などは、今のままつながる。', '- 歌姫ミーアの話し方は、今の台本の、やわらかい言い方のまま。口調の表(VOICES.md)のミーアはマスモンのほうで、明るく人なつこい。', '- 第2章を直しても、第3章の始まり(バルカの背中・後ろを向いたままのあつ)へは、そのままつながる。', ''].join('\n'));
fs.writeFileSync(path.join(__dirname, 'FOR-NUMBERS.md'), ['# 第2章の敵の癖・専用武器・渡す武器(数字を合わせる人へ)', '', '`make.js` が作る。「何が起きるか」だけの表。形は社長 OK(r1223-447)。**数字はどれも仮で、計算していない。** ミーアは戦いに出ない(r1223-448)。', '',
  '## 敵の癖', '名前と動きは、お話の中でその敵がしている事から決めた。割合を変えるのは自由。動きそのものを変える時は、台本の「ボスの前」の台詞も直すので知らせてほしい。', '', ...T(['話', '敵', '戦うわけ', '癖', '何が起きるか', '前もって見える物', '解き方'], D.quirk),
  '## ボス専用武器10本', '元の武器の役割はそのまま、一押しを1つ足す。第1章の10本と、元の種類は重ならない。', '', ...T(['話', '名前', '元', '一押し', '遊び方'], D.uniq),
  '## お話で渡す7本を、隊のだれかが使えるか', '相棒30体(フロリエルを除く)+ 決まった仲間2体で数えた(`who-can.js`)。使える武器の表は案(`FIT.md`・12/24 19時)。確定したら数え直す。', '', ...T(['話', '武器', 'だれも使えない隊', '代わりの1本(案)'], D.alt), '- 代わりの1本なら、どの隊でも、だれかが使える。', '- 弓は半分より多い隊で使えない。第1章で渡した12本も、同じ数え方で見たほうがよい。', '- 第17・19・20話は武器を渡さない。', ''].join('\n'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), nm = (s) => esc(s).replace(/\{name\}/g, '<i>勇者の名前</i>').replace(/\{pick\}/g, '<i>相棒</i>');
const tab = (h, rows) => `<table class="stack"><thead><tr>${h.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => `<td data-l="${h[i]}">${nm(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const ep = (e) => `<section class="ep" id="ep${e.no}"><div class="top"><div><h2>第${e.no}話 ${e.title}</h2><p>${count(e).all}ページ。3回の戦いの間に、お話をはさみます。</p></div><figure><img src="img/${e.no}.webp" alt="${e.foe}"><figcaption>${e.foe}</figcaption></figure></div>${(() => { const q = D.quirk.find((x) => x[0] === e.no); return `<dl><dt>戦うわけ</dt><dd>${q[2]}</dd><dt>癖「${q[3]}」</dt><dd>${q[4]}</dd><dt>解き方</dt><dd>${q[6]}</dd></dl>`; })()}${e.scenes.map((s) => (s.fight ? `<p class="fight"><b>${s.fight}</b>${s.how}</p>` : `<h3>${s.h}</h3><p class="how">${s.how}</p>${s.lines.map((l) => (l[0] === '(知らせ)' || l[0] === '(地の文)' ? `<p class="note">${nm(l[1])}</p>` : `<div class="ln">${l[2] ? `<p class="sc">${nm(l[2])}</p>` : ''}<b>${l[0]}</b><p>${nm(l[1])}</p></div>`)).join('')}`)).join('')}</section>`;
const html = fs.readFileSync(path.join(__dirname, 'page.tpl.html'), 'utf8').replace(/<!--(\w+)-->/g, (_, k) => ({
  done: D.done.map((a) => `<li><h3>${a[0]}</h3><p>${a[1].replace(/\(r1223.*?\)/, '')}</p></li>`).join(''),
  weak: D.weak.map((r) => `<div><h3>${r[0]}</h3><p>${fill(r[1])}</p><p class="fix">${fill(r[2])}</p></div>`).join(''),
  eps: S.map(ep).join(''),
  uniq: tab(['話', '名前', '元の武器', '一押し', '遊び方'], D.uniq), loose: tab(['種類', '何', '出た所', '拾い方の案'], D.loose), now: tab(['話', '題', '話の中身', '敵と終わり', '加わる仲間'], D.now),
}[k] || ''));
fs.mkdirSync(path.join(__dirname, 'page'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'page/index.html'), html);
console.log(val, S.map((e) => [e.no, count(e)]));
// 口調の見張り: ききの「です・ます」、あつの文末、決まりの言葉
for (const e of S) for (const s of e.scenes) for (const l of s.lines || []) {
  const bad = (l[0] === 'きき' && /です|ます/.test(l[1])) || (l[0] === 'あつ' && !/(笑|！|？|…|♪|〜ン！)$/.test(l[1])) || (l[0] === 'もちまる' && !/っちー/.test(l[1])) || /札|俺ん(?!ち)/.test(l[1] + (l[2] || '')) || (l[1] + (l[2] || '')).length > 110;
  if (bad) console.log('見直す', e.no, l);
}
