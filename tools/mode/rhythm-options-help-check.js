#!/usr/bin/env node
// モンヒロビートの新しい設定の画面(42-refresh-f-options.jsx)と、ヘルプの説明の名前がそろっているかを見る。
//
//   node tools/mode/rhythm-options-help-check.js
//
// 【なぜ要るか】2026-12-23 新しい設定の画面で56個の項目の名前を変えたのに、ヘルプは前の画面の名前とタブのまま、
//   だれの直す予定にも入っていなかった(公開の前の日に、お知らせの下書きを見ていて見つかった)。
// 見る物:
//   ① ヘルプの「モンヒロビートの設定でできること」の表が、最初の画面の8つ・棚の名前・棚の中の項目と、名前も並びも同じ
//   ② 公開した形のヘルプ(モンヒロビートの頁)に、前の画面にしか無い名前やタブの名前が出てこない
//   ③ 公開の印が切の間は、前の画面の説明(4つのタブ)がそのまま出る
// 項目の名前を変えた・足した時は、help.js の rhythm-options の表(印 rhythmHudLook の方)も直す。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : ` — ${detail}`}`); if (!ok) failed++; };

// 画面の側: 棚と最初の画面の名前
const src = read('monster-hero/src/parts/42-refresh-f-options.jsx');
const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`${from} が見つからない`); return src.slice(a, b); };
const screen = [['最初の画面', [...cut('const RBTO_TOP', '\n]);').matchAll(/\{ id: '\w+', name: '([^']+)'/g)].map((m) => m[1])],
  ...[...cut('const RBTO_SHELVES', '\n]);').matchAll(/\{ id: '\w+', name: '([^']+)', items: \[([\s\S]*?)\] \},/g)].map((m) => [m[1], [...m[2].matchAll(/\['[^']+', '([^']+)'\]/g)].map((x) => x[1])])];

// ヘルプの側: 公開した形と、今の形
const ctx = vm.createContext({ console });
vm.runInContext(`${read('monster-hero/data/help.js')}\n;globalThis.out = { cats: HELP_CATEGORIES, plain: helpBlockPlainText };`, ctx, { filename: 'help.js' });
const { loadReleaseFlags } = require('../build-assistant-chat-digest.js');
const now = loadReleaseFlags(), day = { ...now };
for (const k of ['homeRefresh', 'rhythmHudLook', 'rhythmLight', 'rhythmSceneLight', 'rhythmClearView', 'rhythmSingularity']) day[k] = true;
const before = { ...now }; for (const k of ['homeRefresh', 'rhythmHudLook']) before[k] = false;
const shown = (x, f) => (!x.releaseFlag || f[x.releaseFlag] === true) && (!x.unreleasedFlag || f[x.unreleasedFlag] !== true);
const topics = (f) => ctx.out.cats.filter((c) => shown(c, f)).flatMap((c) => (c.topics || []).filter((t) => shown(t, f))).map((t) => ({ id: t.id, blocks: (t.blocks || []).filter((b) => shown(b, f)) }));
const page = (f, id) => { const t = topics(f).find((x) => x.id === id); if (!t) throw new Error(`ヘルプに ${id} が無い`); return t; };

// 表の1行「A／B（C・D／E）／F」から、かっこの外の名前だけを取る
const names = (text) => { let depth = 0, word = '', out = []; for (const c of text) { if (c === '（') depth++; if (!depth && c === '。') break; if (!depth && c === '／') { out.push(word); word = ''; } else if (!depth) word += c; if (c === '）') depth--; } return [...out, word].map((x) => x.trim()).filter(Boolean); };
const table = page(day, 'rhythm-options').blocks.filter((b) => b.t === 'kv');
check('① 公開した形の設定の頁に、表が1つだけある', table.length === 1, `${table.length}個`);
const rows = (table[0] || { rows: [] }).rows;
check('① 表の見出しが、最初の画面と棚の名前・並びと同じ', JSON.stringify(rows.map((r) => r[0])) === JSON.stringify(screen.map((s) => s[0])), `ヘルプ ${rows.map((r) => r[0]).join('・')} / 画面 ${screen.map((s) => s[0]).join('・')}`);
for (const [shelf, items] of screen) {
  const row = rows.find((r) => r[0] === shelf), got = row ? names(row[1]) : [];
  check(`① 「${shelf}」の ${items.length} 項目が、名前も並びも画面と同じ`, JSON.stringify(got) === JSON.stringify(items), `ヘルプに足りない: ${items.filter((x) => !got.includes(x)).join('・') || 'なし'} / 画面に無い: ${got.filter((x) => !items.includes(x)).join('・') || 'なし'}`);
}

// 前の画面にしか無い名前。鑑賞のオプションは名前を変えていない(描画方式・視点演出)ので、その話の段落は見ない
const OLD = ['レーンカバー', '描画方式', '視点演出', '演出量', '軽量モード', 'ライブ背景', '盛り上がりの光', 'コンボの節目', '見た目のおまかせ', 'タイミング調整', '自己ベスト比', 'ライフ表示の大きさ', 'タップ時の振動', 'BGM音量', 'タップ音量', 'ノーツサイズ', '判定文字表示', '「軽さ・演出」', '「表示」タブ', '「演奏」タブ', '「音」タブ', '見てみる ▶'];
const left = [];
for (const t of topics(day).filter((x) => /^rhythm/.test(x.id))) for (const b of t.blocks) {
  const text = `${b.title || ''} ${b.t === 'data' ? '' : ctx.out.plain(b)}`;
  if (/鑑賞のオプション|鑑賞の描画方式/.test(text) || ['項目の探し方', '名前が変わった設定'].includes(b.title)) continue;
  for (const w of OLD) if (text.includes(w)) left.push(`${t.id}「${(b.title || text).slice(0, 18)}」に ${w}`);
}
check('② 公開した形のモンヒロビートの頁に、前の画面にしか無い名前が出てこない', left.length === 0, left.slice(0, 8).join(' / '));
if (now.homeRefresh !== true) check('③ 印が切の間は、前の画面の説明(4つのタブ)が出る', page(before, 'rhythm-options').blocks.some((b) => /上のタブで「演奏」「表示」「音」「軽さ・演出」の4つ/.test(b.text || '')) && !page(before, 'rhythm-options').blocks.some((b) => b.title === '項目の探し方'));
console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
process.exit(failed ? 1 : 0);
