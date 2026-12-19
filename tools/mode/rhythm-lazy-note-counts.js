#!/usr/bin/env node
// モンヒロビートの譜面のノーツの数を前もって数え、data/rhythm-mode.js の <lazy-note-counts> の間へ表として書く
// (2026-12-19 軽量化の案2・コーデックス2の調べ)。
//
// ・起動のとき、組み立てを待つ譜面(mhLazyNotes)のノーツの数(totalNotes)は、仮の部品で譜面を走らせて数えていた(約670回)。
//   表があれば、その数をそのまま使う(rhythm-mode.js の mhLazyNotesPreset)
// ・譜面そのものは1文字も変えない。表は「書いた順の数の並び」だけ
// ・node tools/build.js が毎回これを走らせて書き直す(新曲を足す道具に数を書かせなくてよい)。
//   --check は書き直さずに、表が今の譜面と合っているかだけを見る(build.js --check・CI)
// ・数は2通りで確かめる: 仮の部品で走らせた長さ(起動のときと同じ数え方)と、本当に組み立てた長さ
//
//   node tools/mode/rhythm-lazy-note-counts.js           表を書き直す
//   node tools/mode/rhythm-lazy-note-counts.js --check   合っているかだけ見る
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const DATA = path.join(__dirname, '..', '..', 'monster-hero', 'data', 'rhythm-mode.js');
const BEGIN = '// <lazy-note-counts>';
const END = '// </lazy-note-counts>';
const PER_LINE = 40;

// 表の所を「表なし」の呼び出しに替えて走らせる(今の表の中身に左右されずに数える)
function countsOf(text, a, b) {
  const probe = text.slice(0, a) + 'mhLazyNotesPreset(null);' + text.slice(b + END.length);
  const ctx = vm.createContext({});
  vm.runInContext(probe + '\n;globalThis.__mhLazyCounts={at:mhLazyNotesPresetAt,all:mhLazyNotesAll,zero:mhLazyNotesZero};', ctx, { filename: 'rhythm-mode.js' });
  const { at, all, zero } = ctx.__mhLazyCounts;
  if (!(at >= 0)) throw new Error('data/rhythm-mode.js で mhLazyNotesPreset が呼ばれていません');
  const counts = [];
  for (let i = 0; i < at; i++) {
    const z = all[i];
    const n = z.build(...z.parts.map(() => zero)).length;
    const real = z.build(...z.parts).length;
    if (n !== real) throw new Error(`${i}本目の譜面: 仮の部品で数えた数(${n})と組み立てた数(${real})が違います`);
    counts.push(n);
  }
  return { counts, at, total: all.length };
}

function blockOf(counts) {
  const lines = [];
  for (let i = 0; i < counts.length; i += PER_LINE) lines.push(counts.slice(i, i + PER_LINE).join(','));
  return `${BEGIN}\n// 上に書いた譜面(mhLazyNotes)のノーツの数を、書いた順に並べた表。tools/mode/rhythm-lazy-note-counts.js が作る(手で書かない)\n`
    + `mhLazyNotesPreset([\n${lines.join(',\n')}\n]);\n${END}`;
}

function run({ check = false } = {}) {
  const text = fs.readFileSync(DATA, 'utf8');
  const a = text.indexOf(BEGIN), b = text.indexOf(END);
  if (a < 0 || b < a) return { ok: false, reason: 'data/rhythm-mode.js に <lazy-note-counts> の間がありません' };
  let r;
  try { r = countsOf(text, a, b); } catch (e) { return { ok: false, reason: e.message }; }
  const block = blockOf(r.counts);
  const current = text.slice(a, b + END.length);
  if (check) {
    if (current !== block) return { ok: false, reason: 'data/rhythm-mode.js のノーツの数の表(<lazy-note-counts>)が今の譜面と合っていません' };
    return { ok: true, changed: false, size: r.counts.length, after: r.total - r.at };
  }
  if (current !== block) fs.writeFileSync(DATA, text.slice(0, a) + block + text.slice(b + END.length));
  return { ok: true, changed: current !== block, size: r.counts.length, after: r.total - r.at };
}

module.exports = { run, BEGIN, END };

if (require.main === module) {
  const r = run({ check: process.argv.includes('--check') });
  if (!r.ok) { console.error(`NG: ${r.reason}。node tools/build.js を実行してください`); process.exit(1); }
  console.log(`OK: 譜面のノーツの数の表 ${r.size}本${r.changed ? '(書き直しました)' : ''}${r.after ? ` / 表より後に書いた譜面 ${r.after}本はその場で数える` : ''}`);
}
