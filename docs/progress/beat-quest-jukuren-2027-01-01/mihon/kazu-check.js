// kinds-20.js の「文」の数と「測る時の数」が同じかを見る: node docs/progress/beat-quest-jukuren-2027-01-01/mihon/kazu-check.js
//   見る物: ① 測る時の数が、同じ行の文に出ているか ② 「旧 → 新」の旧が、それより前の Lv. で覚えた数と同じか ③ 30個の並びと、同じ名前が無いか
'use strict';
const K = require('./kinds-20.js'), J = require('./kinds.js'), bad = [];
const WORD = { '半分': [.5], '4分の1': [.25], '3分の1': [.333, .334], '3分の2': [.667], '4分の3': [.75], '2割': [.2], '3割': [.3], '4割': [.4], '6割': [.6], '7割': [.7], '2割半': [.25], '2倍': [2], '倍': [2], '必ず': [999] };
const nums = (t) => { const o = new Set([...t.matchAll(/(\d+(?:\.\d+)?)/g)].map((m) => Number(m[1]))); for (const [w, v] of Object.entries(WORD)) if (t.includes(w)) v.forEach((x) => o.add(x)); return o; }, has = (S, v) => [v, v * 100].some((x) => [...S].some((y) => Math.abs(x - y) < 1e-6));
for (const [id, k] of Object.entries(K)) { const seen = new Set(), names = new Set();
  for (const [lv, name, say, p] of k.list) { if (names.has(name)) bad.push(`${k.name} ${lv}「${name}」: 同じ名前が2つ`); names.add(name); if (p === 'g') continue;
    const S = nums(say); for (const [q, v] of Object.entries(p)) if (v !== 1 && v !== 0 && !['use', 'pull'].includes(q) && !has(S, v)) bad.push(`${k.name} ${lv}「${name}」: ${q} = ${v} が文に無い — ${say}`);
    for (const m of say.matchAll(/(\d+(?:\.\d+)?)(%?|つ|枚|本|こ) → /g)) { const v = Number(m[1]); if (!seen.has(v)) bad.push(`${k.name} ${lv}「${name}」: 前の数 ${m[0]}が、前の行に無い`); } S.forEach((v) => seen.add(v)); }
  const n = J.KINDS[id].list.length; if (n !== 30) bad.push(`${k.name}: ${n}個`); if (k.ranks.length !== 5 || k.trial[2].length !== 3) bad.push(`${k.name}: 技か試練の数`); }
console.log(bad.length ? bad.join('\n') : `文と数は同じ(${Object.keys(K).length}種類)`); process.exitCode = bad.length ? 1 : 0;
