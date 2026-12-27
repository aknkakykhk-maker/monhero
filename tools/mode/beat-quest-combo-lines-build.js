#!/usr/bin/env node
// 合体技の台詞の部品(monster-hero/src/parts/39-beat-quest-combo-lines.jsx)を、台詞の資料 docs/spec/BEAT_QUEST_COMBO_LINES.md から作る。文は資料だけを直す。
//   node tools/mode/beat-quest-combo-lines-build.js [ほかの資料.md …]
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const P = path.resolve(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(P, '39-beat-quest-combo.jsx'), 'utf8') + '\nthis.C = BEAT_QUEST_COMBOS;', ctx);
const byName = new Map(ctx.C.map((c) => [c.name, c])), out = {}, bad = [];
// 声の名前 → 組の何番目の子か(1体で2つ以上の声を持つ子は、声の名前も持つ)。'' … しぐさの文 / '*' … みんなで
const SP = { モッチー: 'Mocchi', 剣士モッチー: 'KenshiMocchi', ミタラシ: 'Mitarashi', ライガー: 'Tiger', ハム: 'Ham', スエゾー: 'Suezo', ゴーレム: 'Golem', ピクシー: 'Pixie', ミーア: 'Mia', パンドラ: 'Pandora', 天使のパンドラ: 'Pandora', 悪魔のパンドラ: 'Pandora', スネグーラチカ: 'Snegurochka', ウンディーネ: 'Undine', ヤオビクニ: 'Yaobikuni', モノリス: 'Monol', ザン: 'Zan', エイキ: 'Eiki', アーク: 'Ark', イブリース: 'Iblis', フロリエル: 'Floriel', オボロゲソウ: 'Oboro', プラント: 'Plant', ユグ: 'Yggdrasil', ドラシル: 'Yggdrasil', メルホイップ: 'MelWhip', ゴースト: 'Ghost', スプーキー: 'Spooky', イルミネ: 'Illumine', ドリーミィ: 'Dreamy', キュービ: 'Kyubi', オリヒメ: 'Orihime' };
const MULTI = new Set(['天使のパンドラ', '悪魔のパンドラ', 'ユグ', 'ドラシル']);
const parse = (text, c) => { // 「だれ「文」」と(しぐさ)の並び
  const rows = []; let s = text.trim();
  while (s) {
    let m = /^[((]([^))]*)[))]\s*/.exec(s);
    if (m) { rows.push(['', m[1]]); s = s.slice(m[0].length); continue; }
    m = /^([^「((]+)「([^「」]*(?:「[^」]*」[^「」]*)*)」\s*/.exec(s);
    if (!m) { bad.push(`${c.name}: ${s.slice(0, 40)}`); break; }
    const who = m[1].trim(); if (/^[23]体$/.test(who)) rows.push(['*', m[2]]);
    else { const k = c.sps.indexOf(SP[who]); if (k < 0) bad.push(`${c.name}: だれ ${who}`); rows.push(MULTI.has(who) ? [k, m[2], who] : [k, m[2]]); }
    s = s.slice(m[0].length);
  }
  return rows;
};
const FILES = process.argv.length > 2 ? process.argv.slice(2) : [path.resolve(__dirname, '..', '..', 'docs', 'spec', 'BEAT_QUEST_COMBO_LINES.md')];
for (const f of FILES) for (const part of fs.readFileSync(f, 'utf8').split(/^### /m).slice(1)) {
  const name = (/「(.+?)」/.exec(part.split('\n')[0]) || [])[1], c = byName.get(name); if (!c) { bad.push(`名前が表に無い: ${part.split('\n')[0]}`); continue; }
  const first = [...part.matchAll(/^- (.+)$/gm)].flatMap((m) => parse(m[1], c)), short = (/^短い: (.+)$/m.exec(part) || ['', ''])[1].split(/(?<=[」))])\//).filter(Boolean).map((x) => parse(x, c));
  if (!first.length || !short.length) bad.push(`文が足りない: ${name}`); if (out[c.id]) bad.push(`2つある: ${name}`); out[c.id] = JSON.parse(JSON.stringify([first, short]).split(c.name).join('{名}')); // 名前は 39-beat-quest-combo.jsx の表だけに置く
}
for (const c of ctx.C) if (!out[c.id]) bad.push(`台詞が無い: ${c.id} ${c.name}`);
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
const body = ctx.C.map((c) => `  ${c.id}: ${JSON.stringify(out[c.id])},`).join('\n');
fs.writeFileSync(path.join(P, '39-beat-quest-combo-lines.jsx'), `// ── ビートクエストの合体技の台詞(社長 r1223-282〜321)。tools/mode/beat-quest-combo-lines-build.js が資料から作る。ここは直さない ──
// 印: [初めて編み出す時の全部, 2回目からの短い版のならび(どれか1つだけ出す)]。1行 [だれ, 文({名} は合体技の名前), 声の名前]。だれ … 組の何番目の子か / '' しぐさの文 / '*' みんなで
const BEAT_QUEST_COMBO_LINES = Object.freeze({\n${body}\n});\n`);
console.log(`${ctx.C.length}組`);
