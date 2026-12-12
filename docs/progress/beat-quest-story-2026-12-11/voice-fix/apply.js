// 第1章台本の口調の直し(rewrites.json)を ch1-script.md へ当て、前後の一覧 before-after.md を作る。
// 使い方: node docs/progress/beat-quest-story-2026-12-11/voice-fix/apply.js [--check]
//   --check: 台本に「直した後」が入っているかだけ確かめる(当てない・行番号は見出しの書き換えでずれるので、台本全体から探す)
// キーの行番号は、直す前の第3稿のもの(当てたあとは見出しに3行足したので、いまの台本とは3行ずれる)
const fs = require('fs'); const path = require('path');
const dir = __dirname; const SCRIPT = path.join(dir, '..', 'ch1-script.md');
const map = JSON.parse(fs.readFileSync(path.join(dir, 'rewrites.json'), 'utf8')); delete map._;
const NAMES = { mua:'みゅあ', kiki:'きき', atsu:'あつ', dra:'ドラ', momosuke:'ももすけ', sorashido:'ソラシド', issa:'イッサ博士', mochimaru:'もちまる', kuroba:'黒羽', takt:'タクト' };
const L = fs.readFileSync(SCRIPT, 'utf8').split('\n');
const check = process.argv.includes('--check');
let bad = 0; const rows = [];
for (const [no, [who, before, after]] of Object.entries(map)) {
  const i = Number(no) - 1; const line = L[i] || '';
  let ep = ''; for (let k = i; k >= 0; k--) { const m = L[k].match(/^## (.+)/); if (m) { ep = m[1].replace(/\(.*$/, ''); break; } }
  rows.push(`| ${NAMES[who] || who} | ${ep} | ${before} | ${after} |`);
  if (check) { if (!L.some(l => l.includes(`who:'${who}'`) && l.includes(`t:'${after}'`))) { console.log(`NG ${no}: 直した後が入っていない`); bad++; } continue; }
  if (!line.includes(`who:'${who}'`)) { console.log(`NG ${no}: 話し手が違う`); bad++; continue; }
  if (!line.includes(`t:'${before}'`)) { console.log(`NG ${no}: 直す前の文が見つからない`); bad++; continue; }
  L[i] = line.replace(`t:'${before}'`, `t:'${after}'`);
}
if (bad) { console.log(`NG ${bad}件`); process.exit(1); }
if (!check) {
  fs.writeFileSync(SCRIPT, L.join('\n'));
  const md = ['# 第1章 台本の口調の直し 前と後', '', `直した行: ${rows.length}本(行の順)。正本と、ずれの一覧は [README.md](README.md)。`, '',
    '| キャラ | 話 | 前 | 後 |', '| --- | --- | --- | --- |', ...rows, ''].join('\n');
  fs.writeFileSync(path.join(dir, 'before-after.md'), md);
}
console.log(`OK ${rows.length}本`);
