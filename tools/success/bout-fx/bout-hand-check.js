#!/usr/bin/env node
// 剣を手に持つ技で、体が左右に裏返って持ち手が入れ替わって見える時間が無いかを、時刻ごとに数える(社長 12/23「最後持ちて変わってた？」)
//   node tools/success/bout-fx/bout-hand-check.js        手の並び(R・L)がある技は 0ms でなければ NG。ほかの技は --all で、裏返っている長さを出すだけ
'use strict'; const fs = require('fs'), path = require('path'), D = path.resolve(__dirname, '../../../monster-hero/data/bout-moves'); let bad = 0, n = 0;
// 振り付けの v(横へくるっと回る)だけを読む。書かなかった所は前のまま
const keys = (k) => { let v = 0; return k.split('|').map((g) => { const w = g.trim().split(/\s+/); w.slice(1).forEach((x) => { if (/^v-?[\d.]/.test(x)) v = Number(x.slice(1)); }); return { t: Number(w[0]), v, e: w.find((x) => /^[iols]$/.test(x)) || 's' }; }); };
const flipped = (k) => { const L = keys(k); let ms = 0; for (let i = 0; i < L.length - 1; i++) { const a = L[i], b = L[i + 1]; for (let t = a.t; t < b.t; t++) { const u = (t - a.t) / (b.t - a.t), e = b.e === 'i' ? u ** 3 : b.e === 'o' ? 1 - (1 - u) ** 3 : b.e === 'l' ? u : u * u * (3 - 2 * u); if (Math.cos((a.v + (b.v - a.v) * e) * Math.PI * 2) < 0) ms++; } } return ms; };
for (const f of fs.readdirSync(D).filter((x) => x.endsWith('.js'))) { const src = fs.readFileSync(path.join(D, f), 'utf8'), at = [...src.matchAll(/^ {2}(?:'([^'\n]+)'|([^\s:'/]+)): \{/gm)]; at.forEach((m, i) => { const body = src.slice(m.index, i + 1 < at.length ? at[i + 1].index : src.length), k = /\bk: '([^']+)'/.exec(body); if (!k) return; const ms = flipped(k[1]), hold = /^\s+R: \[\[/m.test(body); if (hold) { n++; if (ms) { bad++; console.log(`NG ${f} ${m[1] || m[2]}: 剣を持ったまま ${ms}ms 裏返っている`); } } else if (ms && process.argv.includes('--all')) console.log(`   ${f} ${m[1] || m[2]}: ${ms}ms(手に持つ物が無いかは絵で確かめる)`); }); }
const k = fs.readFileSync(path.join(D, 'kenshi.js'), 'utf8'); if (!/p\.sx = Math\.max\(0\.4, Math\.abs\(/.test(k)) { bad++; console.log('NG kenshi.js: 体と二刀を描く所(kenshiTwin)の、裏返しを止める直しが無い'); }
if (!/sx: Math\.max\(0\.3, Math\.abs\(/.test(fs.readFileSync(path.join(D, 'eiki.js'), 'utf8'))) { bad++; console.log('NG eiki.js: 詠姫の体を描く所(eikiMe)の、裏返しを止める直しが無い'); }
if (!n) { bad++; console.log('NG 剣を持つ技が1つも読めていない'); } console.log(bad ? `NG ${bad}` : `OK 剣を持つ ${n} 技とも、持ち手は始めから終わりまで変わらない`); process.exit(bad ? 1 : 0);
