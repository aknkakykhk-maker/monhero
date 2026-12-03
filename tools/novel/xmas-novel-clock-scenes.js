// 事件簿で時計の音を鳴らす所の一覧と検査(r1129 社長「ずっと時計のカチカチ音なってるのが気になる。ストーリー上ひつようなとこだけにしたほうがいい」)。
//   node tools/novel/xmas-novel-clock-scenes.js          … 検査だけ
//   node tools/novel/xmas-novel-clock-scenes.js --write  … docs/progress/event-xmas-2026/CLOCK-SCENES.md を書き直す
// 79-screen-xmas-novel.jsx の xmasNovelClockAt(背景が柱時計 / 時計の音・時計に触れる文の行から数行)を台本の全行に当て、
//   ① 時計を鳴らす行が全体の半分より少ない(ずっと鳴らしていない) ② 時計つきの環境音の行き先が 14-audio.jsx の層の表にある ③ 題の画面で時計を鳴らさない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const P = path.join(ROOT, 'monster-hero/src/parts');
let ng = 0;
const check = (name, ok, extra) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${extra}` : ''}`); if (!ok) ng += 1; };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(P, '79-xmas-novel-script.jsx'), 'utf8') + ';this.S = XMAS_NOVEL_SCRIPT;', ctx);
const src = fs.readFileSync(path.join(P, '79-screen-xmas-novel.jsx'), 'utf8');
const piece = (name, endMark) => {
  const i = src.indexOf(`const ${name} =`); if (i < 0) throw new Error(`見つからない: ${name}`);
  const e = src.indexOf('\n', i); const line = src.slice(i, e).trim(); if (line.endsWith(');') || line.endsWith(';') && !line.endsWith('{;')) if (!line.endsWith('{')) return src.slice(i, e + 1);
  const j = src.indexOf(endMark, i); return src.slice(i, j + endMark.length);
};
vm.runInContext([
  piece('XMAS_NOVEL_BG_SHIFT', '\n});'), piece('XMAS_NOVEL_CLOCK_SPAN', ';'), piece('XMAS_NOVEL_CLOCK_SE', ';'), piece('XMAS_NOVEL_CLOCK_TEXT', ';'), piece('XMAS_NOVEL_BELL_SE', ';'),
  piece('xmasNovelClockRowsCache', ';'), piece('xmasNovelClockRows', '\n};'), piece('xmasNovelClockAt', '\n};'),
  piece('XMAS_NOVEL_AMBIENT_WITH_CLOCK', '\n});'), piece('xmasNovelSceneBgName', '\n};'),
  'this.f = { xmasNovelClockAt, xmasNovelSceneBgName, XMAS_NOVEL_AMBIENT_WITH_CLOCK };',
].join('\n'), ctx);
const { xmasNovelClockAt, xmasNovelSceneBgName, XMAS_NOVEL_AMBIENT_WITH_CLOCK } = ctx.f;
const audio = fs.readFileSync(path.join(P, '14-audio.jsx'), 'utf8');
const m = audio.match(/const NV_AMB_LAYERS = \{([\s\S]*?)\n\s*\};/);
const kinds = new Set(m ? [...m[1].matchAll(/(\w+):\s*\[/g)].map((x) => x[1]) : []);
const layersOf = (k) => { const r = m && m[1].match(new RegExp(`\\b${k}:\\s*\\[([^\\]]*)\\]`)); return r ? r[1] : ''; };
let all = 0, on = 0; const rowsOut = []; let offScenes = 0;
ctx.S.scenes.forEach((sc) => {
  if (sc.outside) return;
  const rows = sc.rows || []; const spans = []; let start = -1;
  rows.forEach((r, i) => {
    all += 1; const hit = xmasNovelClockAt(sc, i, xmasNovelSceneBgName(sc, i)); if (hit) on += 1;
    if (hit && start < 0) start = i; if ((!hit || i === rows.length - 1) && start >= 0) { const end = hit ? i : i - 1; spans.push(`${rows[start].id}〜${rows[end].id}`); start = -1; }
  });
  if (spans.length) rowsOut.push(`| ${sc.id} | ${sc.title || ''} | ${/柱時計/.test(sc.bg || '') ? '柱時計の前(場面まるごと)' : spans.join('・')} |`); else offScenes += 1;
});
check('時計を鳴らす行が全体の半分より少ない', on * 2 < all, `${on} / ${all} 行`);
const bad = Object.values(XMAS_NOVEL_AMBIENT_WITH_CLOCK).filter((k) => !kinds.has(k) || !/'clock-?'/.test(layersOf(k)));
check('時計つきの環境音が層の表にあり、時計の層を持つ', !bad.length, bad.join(' ') || undefined);
const plain = Object.keys(XMAS_NOVEL_AMBIENT_WITH_CLOCK).filter((k) => /'clock-?'/.test(layersOf(k)));
check('館の中の環境音(時計なし)に時計の層が無い', !plain.length, plain.join(' ') || undefined);
check('題の画面で時計を鳴らさない', !/mode === 'title' \? 'clock'/.test(src));
if (process.argv.includes('--write')) {
  const out = path.join(ROOT, 'docs/progress/event-xmas-2026/CLOCK-SCENES.md');
  fs.writeFileSync(out, `# 事件簿で時計の音を鳴らす所(r1129)

社長「ずっと時計のカチカチ音なってるのが気になる。これは常にならしてるの？ストーリー上ひつようなとこだけにしたほうがいい」。
生成物(作り直し: \`node tools/novel/xmas-novel-clock-scenes.js --write\`)。決め方は \`79-screen-xmas-novel.jsx\` の \`xmasNovelClockAt\`。

## 外した所

- 起動画面(題の画面): 前は柱時計のチク・タク → 壁の向こうの吹雪だけ
- 館の中の環境音(ホール・夜のホール・暖炉わき): 前はいつも時計の層 → 下の所だけ
- 選ぶのを待つ間の振り子: 前はどの選択でも → 下の所で選ぶ時だけ

## 鳴らす所

背景が柱時計の前の場面はまるごと。ほかは、時計の音(鐘・時計・ねじ・時を打つ・振り子)の行か、時計に触れる文(柱時計・振り子・ねじを巻く・時を打つ)の行から ${5} 行先まで。
館の中(ホール・夜のホール・暖炉わき)では環境音に時計の層が入り、どこでも選ぶのを待つ間の振り子が鳴る。入りは 1.5 秒・抜けは 1.2 秒かけて静かに。

時計を鳴らす行: ${on} / ${all} 行(${Math.round(on / all * 100)}%)。時計を一度も鳴らさない場面: ${offScenes}。

| 場面 | 題 | 鳴らす行 |
| --- | --- | --- |
${rowsOut.join('\n')}
`);
  console.log('書いた:', path.relative(ROOT, out));
}
if (ng) { console.log(`NG ${ng} 件`); process.exit(1); }
console.log('OK: 事件簿の時計の音は意味のある所だけ');
