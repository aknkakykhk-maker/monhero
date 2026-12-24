// 台本の案から SCRIPT-11-13.md・PLAN.md と、社長が読むページ page/index.html を作る。 node docs/progress/beat-quest-ch2-story-2026-12-24/make.js
'use strict';
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '../../..'), S = require('./script-11-13.js'), D = require('./data.js');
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
const md = ['# 第11〜13話の台本の案(全文)', '', '`make.js` が作る。直す時は `script-11-13.js` を直す。「そのまま」は、台詞が今の台本と1字も変わらない行(地の文は変わっていることがある)。〔 〕は地の文。**社長の OK 待ち・本体には入れていない。**', ''];
for (const e of S) {
  const c = count(e); md.push(`## 第${e.no}話 ${e.title}(${c.all}ページ・うち台詞がそのまま ${c.keep})`, '');
  for (const s of e.scenes) {
    if (s.fight) { md.push(`**★ ${s.fight}** — ${s.how}`, ''); continue; }
    md.push(`### ${s.h}`, `場面の作り: ${s.how}`, '', '| 話す人 | 文 | |', '|---|---|---|', ...s.lines.map((l) => `| ${l[0]} | ${l[2] ? `〔${l[2]}〕 ` : ''}${l[1]} | ${isOld(l) ? 'そのまま' : ''} |`), '');
  }
}
fs.writeFileSync(path.join(__dirname, 'SCRIPT-11-13.md'), md.join('\n'));
const T = (h, rows) => [`| ${h.join(' | ')} |`, `|${h.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.join(' | ')} |`), ''];
fs.writeFileSync(path.join(__dirname, 'PLAN.md'), ['# 第2章のお話を、第1章と同じ質へ(案)', '', '`make.js` が `data.js` から作る。台本の全文は [`SCRIPT-11-13.md`](SCRIPT-11-13.md)。**社長の OK 待ち・本体には入れていない。**', '',
  '## 今の第2章', ...T(['話', '題', '話の中身', '敵と終わり', '加わる仲間'], D.now), '## 第1章から続く約束・謎・笑い', ...T(['種類', '何', '出た所', '拾い方の案'], D.loose),
  '## 弱い所と直し方', ...T(['弱い所', '今', '直し方'], D.weak.map((r) => r.map(fill))), '## 第11〜13話の敵の癖(案)', ...T(['話', '敵', 'わけ', '癖', '中身', '解く武器'], D.quirk13),
  '## 第14〜20話の流れ(案)', ...D.rest.flatMap((r) => [`### 第${r[0]}話 ${r[1]}`, ...r[2].map((x) => `- ${x}`), `- 癖: ${r[3]}`, `- 武器: ${r[4]}(${r[5]})`, '']),
  '## ボス専用武器10本(案・数字は仮で、計算していない)', '第1章の10本と合わせて、20種の武器に1本ずつになる。', '', ...T(['話', '名前', '元', '一押し', '遊び方'], D.uniq),
  '## 社長に選んでもらう事', ...D.asks.flatMap((a) => [`- **${a[0]}** ${a[1]} → ${a[2].join(' / ')}`]), '',
  '## 気をつける事', '- 今の仕組みで戦いの間にお話を流せるのは第1話だけ(`mid` は1か所)。第11話からも流すには、小さな作り足しが要る。', '- 7本の武器には、第1章の落とし物で先に手に入る種類もある。お話で渡すのは初めてだが、持っている人には2本目になる。', '- 新しい癖の数字は、まだ計算していない。', '- 歌姫ミーアの話し方は、今の台本の、やわらかい言い方のまま。口調の表(VOICES.md)のミーアはマスモンのほうで、明るく人なつこい。', '- 第2章を直しても、第3章の始まり(バルカの背中・後ろを向いたままのあつ)へは、そのままつながる。', ''].join('\n'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), nm = (s) => esc(s).replace(/\{name\}/g, '<i>勇者の名前</i>').replace(/\{pick\}/g, '<i>相棒</i>');
const tab = (h, rows) => `<table class="stack"><thead><tr>${h.map((x) => `<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((x, i) => `<td data-l="${h[i]}">${nm(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const ep = (e) => `<section class="ep" id="ep${e.no}"><div class="top"><div><h2>第${e.no}話 ${e.title}</h2><p>${count(e).all}ページ。3回の戦いの間に、お話をはさみます。</p></div><figure><img src="img/${e.no}.webp" alt="${e.foe}"><figcaption>${e.foe}</figcaption></figure></div>${(() => { const q = D.quirk13.find((x) => x[0] === e.no); return `<dl><dt>戦うわけ</dt><dd>${q[2]}</dd><dt>癖「${q[3]}」</dt><dd>${q[4]}</dd><dt>もらう武器</dt><dd>${q[5]}</dd></dl>`; })()}${e.scenes.map((s) => (s.fight ? `<p class="fight"><b>${s.fight}</b>${s.how}</p>` : `<h3>${s.h}</h3><p class="how">${s.how}</p>${s.lines.map((l) => (l[0] === '(知らせ)' || l[0] === '(地の文)' ? `<p class="note">${nm(l[1])}</p>` : `<div class="ln">${l[2] ? `<p class="sc">${nm(l[2])}</p>` : ''}<b>${l[0]}</b><p>${nm(l[1])}</p></div>`)).join('')}`)).join('')}</section>`;
const html = fs.readFileSync(path.join(__dirname, 'page.tpl.html'), 'utf8').replace(/<!--(\w+)-->/g, (_, k) => ({
  asks: D.asks.map((a, i) => `<li><h3>${i + 1}. ${a[0]}</h3><p>${a[1]}</p><ul>${a[2].map((x) => `<li>${x}</li>`).join('')}</ul></li>`).join(''),
  weak: D.weak.map((r) => `<div><h3>${r[0]}</h3><p>${fill(r[1])}</p><p class="fix">${fill(r[2])}</p></div>`).join(''),
  eps: S.map(ep).join(''), rest: D.rest.map((r) => `<article><h3>第${r[0]}話 ${r[1]}</h3>${r[2].map((x) => `<p>${nm(x)}</p>`).join('')}<dl><dt>敵の癖</dt><dd>${r[3]}</dd><dt>武器</dt><dd>${r[4]}。${nm(r[5])}</dd></dl></article>`).join(''),
  uniq: tab(['話', '名前', '元の武器', '一押し', '遊び方'], D.uniq), loose: tab(['種類', '何', '出た所', '拾い方の案'], D.loose), now: tab(['話', '題', '話の中身', '敵と終わり', '加わる仲間'], D.now),
}[k] || ''));
fs.mkdirSync(path.join(__dirname, 'page'), { recursive: true }); fs.writeFileSync(path.join(__dirname, 'page/index.html'), html);
console.log(val, S.map((e) => [e.no, count(e)]));
// 口調の見張り: ききの「です・ます」、あつの文末、決まりの言葉
for (const e of S) for (const s of e.scenes) for (const l of s.lines || []) {
  const bad = (l[0] === 'きき' && /です|ます/.test(l[1])) || (l[0] === 'あつ' && !/(笑|！|？|…|♪|〜ン！)$/.test(l[1])) || (l[0] === 'もちまる' && !/っちー/.test(l[1])) || /札|俺ん(?!ち)/.test(l[1] + (l[2] || '')) || (l[1] + (l[2] || '')).length > 110;
  if (bad) console.log('見直す', e.no, l);
}
