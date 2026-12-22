// rules.tsv の1行ずつについて、「いまの場所」に「ことば」が本当にあるかを確かめ、TABLE.md を作る。
//   node docs/progress/rules-renew-20261222/check.js
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const out = ['# 決まりの表(2026-12-22 の一新)', '', '1行に1つ。`rules.tsv` から作った(`node docs/progress/rules-renew-20261222/check.js`)。「残す・まとめる・変える・足す・聞く」の行は、いまの場所にことばがあることを確かめてある。', ''];
let bad = 0; const n = {};
for (const l of fs.readFileSync(path.join(__dirname, 'rules.tsv'), 'utf8').split('\n')) {
  if (!l || l.startsWith('# ')) continue;
  if (l.startsWith('## ')) { out.push('', l, '', '| 決まり | 前の場所 | 判定 | 理由・変えた中身 | 見張り | いまの場所 |', '| --- | --- | --- | --- | --- | --- |'); continue; }
  const c = l.split('\t');
  if (c.length !== 7) { bad++; console.error(`NG: 列が ${c.length} 個: ${l.slice(0, 60)}`); continue; }
  n[c[2]] = (n[c[2]] || 0) + 1;
  if (c[5] === '—' ? c[2] !== 'やめる' : !fs.readFileSync(path.join(ROOT, c[5]), 'utf8').includes(c[6])) { bad++; console.error(`NG: ${c[0]} → ${c[5]} に「${c[6]}」が無い`); }
  out.push(`| ${c.slice(0, 6).join(' | ')} |`);
}
fs.writeFileSync(path.join(__dirname, 'TABLE.md'), out.join('\n') + '\n');
console.log(`${bad ? 'NG' : 'OK'}: ${Object.values(n).reduce((a, b) => a + b, 0)} 行 ${Object.entries(n).map(([k, v]) => `${k} ${v}`).join('・')} / 見つからない ${bad}`);
process.exit(bad ? 1 : 0);
