#!/usr/bin/env node
// モンサク: ふだんの出来事・助手の日々の全部の話・全部の答え(成功・失敗とも)で、選んだ後の場面が、選ぶ前と違う行を指すか。
//   2027-01-01: 成功と失敗で分かれる4話(大つぶの雨・力自慢・先輩・行商人の木の実)で、選んだ後も選ぶ前の絵のままだった(ミハリ75)。
//   計算の芯で本当に選び、画面(56-monhero-success-main.jsx の MsxEvent)と同じ並びの結果の名前を、画面と同じ関数(msxDayPick・msxDayOf)に通す
//   使い方: node tools/success/monsuc-day-pick-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'); const { load } = require('./load');
const ROOT = path.join(__dirname, '..', '..'), PARTS = path.join(ROOT, 'monster-hero', 'src', 'parts'); const { SUC } = load();
let fail = 0, pass = 0; const ok = (c, m) => { if (c) pass += 1; else { fail += 1; console.log(`NG: ${m}`); } };
// 表と、行を選ぶ2つの関数だけを取り出す(描く所は読まない)
const src = fs.readFileSync(path.join(PARTS, '56-monsuc-daily.jsx'), 'utf8'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error(`${a} が見つからない`); return src.slice(i, j + b.length); };
const T = vm.runInNewContext(`const MsxCarePic = () => null;\n${cut('const MSX_DAY = Object.freeze({', '\n});')}\n${cut('const msxDayOf = ', '\n')}\n${cut('const msxDayPick = ', '\n')}\n({ MSX_DAY, msxDayOf, msxDayPick })`);
// 画面が結果の名前を並べる所。ここの並びが変わったら、下の names も直す
const LINE = 'scenes: [r.out.next || (view && view.id ? `${view.id}.res` : null), r.out.scene].filter(Boolean)';
ok(fs.readFileSync(path.join(PARTS, '56-monhero-success-main.jsx'), 'utf8').includes(LINE), `MsxEvent が結果の名前を並べる所が変わっている(この検査の names も同じ並びに直す): ${LINE}`);
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'], stats = Object.fromEntries(K.map((k) => [k, 400]));
const mate = (sp, i) => ({ kind: 'raised', species: sp, name: `仲間${i}`, stats, lv: 30, loy: 70, pop: 40 });
const base = (n, aid) => ({ ...SUC.newRun({ id: `day-${n}`, species: 'Mocchi', aid, team: ['Golem', 'Pixie', 'Tiger', 'Golem', 'Undine', 'Kyubi'].map(mate), aidBondLv: 4, rankBeta4: true, aidSkill2: true, aidSkill3: true }), turn: 18, debutWon: true, stats, hp: 60, stress: 40, pop: 70, fame: 9000 });
const tail = (d) => JSON.stringify(d), seen = new Set();
for (const [id, d] of Object.entries(T.MSX_DAY)) {
  ok(Array.isArray(d.q), `${id}: 選ぶ前(q)の行が無い`); const aid = (/^scn\.(\w+)\.uq/.exec(id) || [])[1] || 'mua', kinds = {}; let view = null;
  for (let n = 0; n < 60; n++) {
    let s = base(n, aid); s = SUC.events.open(s, 'start').state; s.ev.pend = { id, slot: 'start', turn: s.turn, ...(/^ev\.team/.test(id) ? { cheer: 0, cheer2: 1 } : {}), ...(/^ev\.goal\.(done|miss)/.test(id) ? { goal: 'star', gkey: 'junior' } : {}) };
    const o = SUC.events.open(s, 'start'); view = o.out && o.out.ev; if (!view || view.id !== id) { view = null; break; }
    const cs = view.choices.length ? view.choices.map((x) => x.c) : [null]; let split = false;
    for (const c of cs) {
      const r = SUC.events.pick(o.state, c); if (!r.out || !r.out.ok) { ok(false, `${id}: 答え ${c} を選べない(${r.out && r.out.why})`); continue; }
      const names = [r.out.next || `${id}.res`, r.out.scene].filter(Boolean), k = `${c || 'z'}${r.out.res === 'ok' || r.out.res === 'ng' ? `:${r.out.res}` : ''}`; if (/:/.test(k)) split = true; if (kinds[k]) continue;
      const key = T.msxDayPick(id, names), row = T.msxDayOf(id, key); kinds[k] = tail(row); seen.add(`${id} ${k}`);
      if (/^ev\.goal\.(done|miss)$/.test(id)) { ok(!!row, `${id}: 結果の行が無い`); continue; } // 目標の結果は、選ぶ所の無い知らせ1枚
      ok(!!row && tail(row) !== tail(d.q), `${id} の ${k}: 選んだ後も、選ぶ前の場面のまま(結果の名前 ${names.join(' / ')} → ${key})`);
    }
    const need = cs.flatMap((c) => (kinds[`${c}:ok`] || kinds[`${c}:ng`] ? [`${c}:ok`, `${c}:ng`] : [])); if (!split || need.every((k) => kinds[k])) break;
  }
  ok(!!view, `${id}: この話を開けない(名前の書きまちがいか、無くなった話)`);
  for (const c of ['a', 'b', 'c']) if (kinds[`${c}:ok`] || kinds[`${c}:ng`]) ok(kinds[`${c}:ok`] && kinds[`${c}:ng`] && kinds[`${c}:ok`] !== kinds[`${c}:ng`], `${id} の ${c}: 成功と失敗が同じ場面(または片方が出ない)`);
  // 書いたのに使われない行を残さない
  const used = new Set([tail(d.q), ...Object.values(kinds)]); for (const [k, row] of Object.entries(d)) ok(used.has(tail(row)), `${id}: ${k} の行が、どの答えでも使われない`);
}
console.log(fail ? `\n${fail}件のNGがあります` : `OK monsuc-day-pick-check: ${Object.keys(T.MSX_DAY).length}話・答え${seen.size}通り(成功・失敗とも)で、選んだ後の場面が替わる(確かめ ${pass}件)`); process.exit(fail ? 1 : 0);
