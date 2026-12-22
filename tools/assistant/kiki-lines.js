// ききの台詞だけを、データとソースの文字列から取り出す(kiki-tone-check.js が使う)。
//
// 見つけ方は4つ: ① { who:'kiki', … } / { w:"kiki", … } ② kiki: [ … ]・kiki: { … }・kiki: '…'
//              ③ addAssistantLinePack({ assistantId:'kiki', … })
//              ④ ['kiki', '表情', '台詞'](2人の会話の組)
// ②③の中にほかの助手の who があれば、その台詞は除く。台詞でない項目(題・場面の説明など)も除く。
'use strict';
const NOT_LINE = new Set(['title', 'fxText', 'desc', 'speech', 'note', 'name', 'id', 'k', 'e', 'spot', 'role', 'label', 'tone', 'why', 'sub', 'lead']);
const isWord = (c) => /[\w$]/.test(c || '');

function kikiLines(src) {
  const out = [];
  const stack = [{ open: '', who: null, key: null, pend: [] }];
  const top = () => stack[stack.length - 1];
  let i = 0; let key = null; let last = null; // last: 直前の文字列(キーかもしれない)
  const settle = (frame) => { // 閉じた時に、その中の台詞の話し手を決める
    const owner = frame.who || (frame.key === 'kiki' ? 'kiki' : null);
    if (owner) { if (owner === 'kiki') out.push(...frame.pend); return; }
    if (stack.length) top().pend.push(...frame.pend);
  };
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '/' && src[i - 1] !== ':') { while (i < src.length && src[i] !== '\n') i += 1; continue; }
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
    if (c === "'" || c === '"') {
      let j = i + 1;
      while (j < src.length && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
      if (src[j] !== c) { i += 1; continue; }
      const s = { start: i + 1, end: j, text: src.slice(i + 1, j) };
      i = j + 1;
      if (/^\s*:/.test(src.slice(i, i + 4)) && /[{,]\s*$/.test(src.slice(Math.max(0, s.start - 40), s.start - 1))) { key = s.text; last = null; i = src.indexOf(':', i) + 1; continue; }
      last = s;
      // ④ [ の直後の助手の名前は、その組の話し手
      if (top().open === '[' && /\[\s*$/.test(src.slice(Math.max(0, s.start - 20), s.start - 1)) && /^(kiki|mua|momosuke|dra|atsu|sorashido|erubin|kyuko)$/.test(s.text) && /^\s*,\s*['"][a-z]+['"]\s*,/.test(src.slice(i, i + 40))) { top().who = s.text; continue; }
      if (key === 'who' || key === 'w' || key === 'assistantId') { if (/^\w+$/.test(s.text)) top().who = s.text; } else if (!NOT_LINE.has(key) && /[ぁ-ん]/.test(s.text)) {
        if (key === 'kiki') out.push(s); else if (!/^(mua|momosuke|dra|atsu|sorashido|erubin|kyuko)$/.test(key || '')) top().pend.push(s);
      }
      continue;
    }
    if (c === '{' || c === '[' || c === '(') { stack.push({ open: c, who: null, key: c === '(' ? null : key, pend: [] }); if (c === '{') key = null; i += 1; continue; }
    if (c === '}' || c === ']' || c === ')') {
      if (stack.length > 1) { const f = stack.pop(); if (/^(mua|momosuke|dra|atsu|sorashido|erubin|kyuko)$/.test(f.key || '') && !f.who) f.who = f.key; settle(f); }
      key = null; i += 1; continue;
    }
    if (c === ',') { if (top().open === '{') key = null; i += 1; continue; }
    if (c === ';') { key = null; i += 1; continue; }
    if (isWord(c) && !isWord(src[i - 1])) {
      let j = i; while (isWord(src[j])) j += 1;
      const m = /^\s*:(?!:)/.exec(src.slice(j, j + 6));
      if (m && /[{,]\s*(?:\/\/[^\n]*\s*)*$/.test(src.slice(Math.max(0, i - 200), i))) { key = src.slice(i, j); i = j + m[0].length; continue; }
      i = j; continue;
    }
    i += 1;
  }
  while (stack.length > 1) settle(stack.pop());
  return out.sort((a, b) => a.start - b.start);
}
// 『』「」の中(人の言葉・題・読み上げ)は見ない
const POLITE = /です|(?<=[いきしちにひみりえけせてねべめれげぜじびぎ])ます/g;
const quoted = (t) => t.replace(/『[^』]*』|「[^「」]*」/g, (q) => '＿'.repeat(q.length));
const politeAt = (t) => [...quoted(t).matchAll(POLITE)].map((m) => m.index);
module.exports = { kikiLines, politeAt };
