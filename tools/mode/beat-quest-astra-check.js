#!/usr/bin/env node
// アストラ(外の AI)から届いたビートクエストの装備の土台の案(第2〜12章)を、取り込む前に確かめる(台帳 r1211-038 追記3)。
//   node tools/mode/beat-quest-astra-check.js [--all]
// 見ること: 数(章ごと・部位ごと)/ id の形と重なり(第1章の40個・本体の表とも)/ 名前の重なり・長さ(枠の札に1行で入るか)/
//   章の題が設計書 §C-2 の舞台と合うか / 見た目の文に色と素材の語があるか(こちらで絵を描くため)/ 数字を書いていないか
// 出すのは要約と、問題の大きい順の上位だけ(--all で全部)。読むだけで、何も書き換えない
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const ALL = process.argv.includes('--all');
const SRC = 'docs/progress/beat-quest-astra-2026-12-12/received/gear-bases-ch2-12.md';
const NAME_MAX = 7; // 装備の画面の枠の札(320 幅・10px)に1行で入る字数。第1章の40個のいちばん長い名前も 7字
const SLOTS = ['武器', 'お守り', '飾り', '楽器'];
const STAGES = { 2: '港町 ミナトーン', 3: '宝箱の島', 4: '炎の山', 5: '迷いの森', 6: '砂の楽市', 7: '雷の峠', 8: 'からくりの町', 9: '霧の墓所', 10: '夜の城', 11: '黒い楽団の本拠', 12: '天空の舞台' };
const WANT = (ch) => (ch === 12 ? 20 : 24);

// 第1章の40個(一覧の資料)と、本体の見た目の表の id
const ch1 = [...read('docs/progress/beat-quest-gear-ui-2026-12-12/GEAR-BASES.md').matchAll(/^\|\s*\d+\s*\|\s*`([a-z_0-9]+)`\s*\|\s*([^|]+?)\s*\|/gm)].map((m) => ({ id: m[1], name: m[2] }));
const ui = read('monster-hero/src/parts/39-beat-quest-gear-ui.jsx');
const looks = ui.slice(ui.indexOf('const BEAT_QUEST_GEAR_LOOKS'), ui.indexOf('const bqgShape'));
const codeIds = new Set([...looks.matchAll(/([a-z_0-9]+):\s*\[/g)].map((m) => m[1]));

const rows = []; const heads = {};
for (const line of read(SRC).split('\n')) {
  const h = line.match(/^##\s*第(\d+)章[\s　]+(.+?)\s*$/); if (h) { heads[Number(h[1])] = h[2].trim(); continue; }
  const m = line.match(/^\|\s*第(\d+)章\s*\|\s*([^|]+?)\s*\|\s*`([^`]*)`\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*$/);
  if (m) rows.push({ ch: Number(m[1]), slot: m[2], id: m[3], name: m[4], look: m[5], note: m[6] });
}

// 長い名前の直し(窓口の OK・2026-12-12): 届いた資料(received/)はそのまま残し、取り込む時の名前はこの表で読み替える
const FIXES = JSON.parse(read('docs/progress/beat-quest-astra-2026-12-12/NAME-FIXES.json'));
let fixed = 0; rows.forEach((r) => { if (FIXES[r.id]) { r.name0 = r.name; r.name = FIXES[r.id]; fixed++; } });
const issues = []; // { w: 重さ(大きいほど先), t: 文 }
const add = (w, t) => issues.push({ w, t });
const dup = (list, key) => { const seen = new Map(), out = []; for (const x of list) { const k = key(x); if (seen.has(k)) out.push([seen.get(k), x]); else seen.set(k, x); } return out; };

// 数
const byCh = {}; rows.forEach((r) => { (byCh[r.ch] = byCh[r.ch] || []).push(r); });
for (let ch = 2; ch <= 12; ch++) {
  const list = byCh[ch] || [];
  if (list.length !== WANT(ch)) add(90, `第${ch}章の数が ${list.length}(頼んだのは ${WANT(ch)})`);
  const per = SLOTS.map((s) => list.filter((r) => r.slot === s).length);
  if (Math.max(...per) - Math.min(...per) > 1) add(60, `第${ch}章の部位の数が偏る(武器・お守り・飾り・楽器 = ${per.join('・')})`);
  if (heads[ch] !== STAGES[ch]) add(40, `第${ch}章の題「${heads[ch] || '無い'}」が設計書の舞台「${STAGES[ch]}」と違う`);
}
rows.filter((r) => !SLOTS.includes(r.slot)).forEach((r) => add(80, `知らない部位「${r.slot}」: ${r.id}`));
// id
rows.filter((r) => !/^[a-z]+(_[a-z]+)*$/.test(r.id)).forEach((r) => add(85, `id の形が違う(英小文字と _ だけ): ${r.id}`));
dup(rows, (r) => r.id).forEach(([a, b]) => add(100, `id が案の中で重なる: ${a.id}(第${a.ch}章 ${a.name} / 第${b.ch}章 ${b.name})`));
const ch1Ids = new Set(ch1.map((x) => x.id)), ch1Names = new Set(ch1.map((x) => x.name));
rows.filter((r) => ch1Ids.has(r.id) || codeIds.has(r.id)).forEach((r) => add(100, `id が第1章・本体の物と重なる: ${r.id}(第${r.ch}章 ${r.name})`));
// 名前
dup(rows, (r) => r.name).forEach(([a, b]) => add(95, `名前が案の中で重なる: ${a.name}(${a.id} / ${b.id})`));
rows.filter((r) => ch1Names.has(r.name)).forEach((r) => add(95, `名前が第1章の物と重なる: ${r.name}(${r.id})`));
const long = rows.filter((r) => [...r.name].length > NAME_MAX);
long.forEach((r) => add(30 + [...r.name].length, `名前が ${[...r.name].length}字(枠の札は ${NAME_MAX}字まで): ${r.name}(第${r.ch}章 ${r.id})`));
// 見た目・ひとこと
const COLOR = /白|黒|赤|青|緑|黄|紫|桃|橙|金|銀|紺|藍|茶|灰|水色|銅|真鍮|透明|虹|朱|翠|琥珀|象牙|乳白|鉛|錆|煤|墨|銀|群青|瑠璃|紅|蒼|碧|鈍色|飴色|肌色|クリーム|ピンク|オレンジ|ガラス/;
rows.filter((r) => !COLOR.test(r.look)).forEach((r) => add(20, `見た目に色・素材の語が無い(絵を描く手がかりが弱い): ${r.name}「${r.look}」`));
rows.filter((r) => /[0-9０-９]+\s*[%％]|[+＋]\s*[0-9０-９]/.test(`${r.look}${r.note}`)).forEach((r) => add(70, `数字を書いている(数字はこちらで決める): ${r.name}「${r.note}」`));
// ひとこと(遊び方)が部位の役と合うか: 楽器は叩き方、の語を見る
const INST = /長押し|フリック|タップ|同時|叩|連打|外側|内側|レーン|譜面|リズム|拍|短打|押/;
rows.filter((r) => r.slot === '楽器' && !INST.test(r.note)).forEach((r) => add(25, `楽器なのに「叩き方」の語が無い: ${r.name}「${r.note}」`));

Object.keys(FIXES).filter((id) => !rows.some((r) => r.id === id)).forEach((id) => add(70, `名前の直しの表に、案に無い id がある: ${id}`));
// 資料②(伝説24・セット12): 土台の id が案(第1章の40 + 第2〜12章の260)にある・伝説の部位が土台と同じ・セットは同じ章の違う部位の3品
{
  const src2 = read('docs/progress/beat-quest-astra-2026-12-12/received/inscriptions-legends-sets.md');
  const ch1Slot = new Map(); { let slot = ''; for (const line of read('docs/progress/beat-quest-gear-ui-2026-12-12/GEAR-BASES.md').split('\n')) { const h = line.match(/^#+\s*.*?(武器|お守り|飾り|楽器)/); if (h) slot = h[1]; const m = line.match(/^\|\s*\d+\s*\|\s*`([a-z_0-9]+)`/); if (m) ch1Slot.set(m[1], slot); } }
  const slotOf = (id) => { const r = rows.find((x) => x.id === id); return r ? { ch: r.ch, slot: r.slot } : ch1Slot.has(id) ? { ch: 1, slot: ch1Slot.get(id) } : null; };
  const legends = [...src2.matchAll(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*(武器|お守り|飾り|楽器)・[^|]*?（`([a-z_]+)`）\s*\|/gm)].map((m) => ({ ch: Number(m[1]), name: m[2], slot: m[3], id: m[4] }));
  const sets = [...src2.matchAll(/^\|\s*(\d+)\s*\|\s*([^|]+?)\s*\|\s*`([a-z_]+)`・`([a-z_]+)`・`([a-z_]+)`\s*\|/gm)].map((m) => ({ ch: Number(m[1]), name: m[2], ids: [m[3], m[4], m[5]] }));
  if (legends.length !== 24) add(90, `資料②の伝説の数が ${legends.length}(頼んだのは 24)`);
  if (sets.length !== 12) add(90, `資料②のセットの数が ${sets.length}(頼んだのは 12)`);
  for (const l of legends) { const b = slotOf(l.id); if (!b) add(85, `資料②の伝説「${l.name}」の土台 ${l.id} が案に無い`); else if (b.slot && b.slot !== l.slot) add(75, `資料②の伝説「${l.name}」の部位(${l.slot})が土台 ${l.id}(${b.slot})と違う`); else if (b.ch !== l.ch) add(65, `資料②の伝説「${l.name}」の章(${l.ch})が土台 ${l.id}(第${b.ch}章)と違う`); }
  dup(legends, (l) => l.id).forEach(([a, b]) => add(75, `資料②の伝説が同じ土台を2回使う: ${a.id}(${a.name} / ${b.name})`));
  for (const st of sets) { const bs = st.ids.map(slotOf); if (bs.some((b) => !b)) { add(85, `資料②のセット「${st.name}」の土台が案に無い: ${st.ids.filter((_, i) => !bs[i]).join('・')}`); continue; } if (new Set(bs.map((b) => b.slot)).size !== 3 && bs.every((b) => b.slot)) add(75, `資料②のセット「${st.name}」の3品の部位が重なる(${bs.map((b) => b.slot).join('・')})`); if (bs.some((b) => b.ch !== st.ch)) add(65, `資料②のセット「${st.name}」に違う章の土台が混じる(第${bs.map((b) => b.ch).join('・')}章)`); }
  var part2 = `資料②: 伝説 ${legends.length}・セット ${sets.length}(土台の id・部位・章を案と突き合わせた)`;
}
issues.sort((a, b) => b.w - a.w);
const per = SLOTS.map((s) => `${s} ${rows.filter((r) => r.slot === s).length}`).join('・');
const lens = {}; rows.forEach((r) => { const n = [...r.name].length; lens[n] = (lens[n] || 0) + 1; });
console.log(`読んだ行: ${rows.length}(頼んだのは 260)/ ${per}`);
console.log(`第1章の一覧: ${ch1.length} 個・本体の見た目の表: ${codeIds.size} 個`);
console.log(`名前を短くした物: ${fixed}(NAME-FIXES.json)`); console.log(part2);
console.log(`名前の字数: ${Object.keys(lens).sort((a, b) => a - b).map((n) => `${n}字 ${lens[n]}`).join('・')}`);
const hard = issues.filter((x) => x.w >= 60).length;
console.log(`指摘: ${issues.length} 件(取り込む前に直す物 ${hard}・気をつける物 ${issues.length - hard})`);
(ALL ? issues : issues.slice(0, 12)).forEach((x) => console.log(`  [${x.w >= 60 ? '直す' : '注意'}] ${x.t}`));
if (!ALL && issues.length > 12) console.log(`  … ほか ${issues.length - 12} 件(--all で全部)`);
process.exit(hard ? 1 : 0);
