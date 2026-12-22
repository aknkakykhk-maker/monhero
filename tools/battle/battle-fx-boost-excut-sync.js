#!/usr/bin/env node
// EXスキルのカットイン(32個)を、見本(枝 claude/battle-fx-boost-proto の tools/battle/fx-boost/excut.js・excut-shows.js)から本体へ取り込む。見本が変わったら、もう一度回すだけ
//   node tools/battle/battle-fx-boost-excut-sync.js <見本の fx-boost を取り出したフォルダ>
//   ★ボスの必殺技用(BOSS)は社長の返事待ちなので取り込まない
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), DIR = process.argv[2];
const need = (ok, why) => { if (!ok) { console.error('NG:', why); process.exit(1); } };
need(DIR && fs.existsSync(path.join(DIR, 'excut.js')) && fs.existsSync(path.join(DIR, 'excut-shows.js')), '見本のフォルダを渡してください');
let shows = fs.readFileSync(path.join(DIR, 'excut-shows.js'), 'utf8'), cut = fs.readFileSync(path.join(DIR, 'excut.js'), 'utf8');
const swap = (s, a, b, what) => { need(s.split(a).length === 2, `${what} が見つかりません`); return s.replace(a, () => b); };
const drop = (s, a, b, what) => { const i = s.indexOf(a), j = s.indexOf(b, i); need(i > 0 && j > i, `${what} が見つかりません`); return s.slice(0, i) + s.slice(j); };
shows = drop(shows, '  // ===== ほかのボスの必殺技', '  // 描く細かさ', 'ボスの見せ場'); shows = shows.replace(/^ {2}Object\.assign\(SE, \{ spin:.*\n/m, '');
shows = swap(shows, '(() => {\n', 'const BATTLE_FX_BOOST_EX = (() => {\n', '見せ場の始まり'); shows = swap(shows, 'window.FXExShows = { X, HELP, MAP, BOSS };', 'return { X, HELP, MAP };', '見せ場の終わり');
cut = drop(cut, '    // ボスの必殺技(画面いっぱい', '    draw(t) {', 'ボスの描き方'); cut = swap(cut, 'if (this.o.boss) return this.boss(t); ', '', 'ボスの分かれ道'); cut = cut.replace(/^ {2}FXExCut\.BOSS = .*\n/m, '');
cut = swap(cut, '(() => {\n', 'const BattleFxBoostExFilm = (() => {\n', '部品の始まり'); cut = swap(cut, 'window.FXExCut = FXExCut;', 'return FXExCut;', '部品の終わり'); cut = swap(cut, '= window.FXExShows;', '= BATTLE_FX_BOOST_EX;', '見せ場の受け取り');
need(!/window\.|BOSS/.test(shows + cut), '見本の置き場所(window.)か、ボスの物に頼る行が残っています');
const se = [...new Set([...shows.matchAll(/\[\d+, '([a-z0-9-]+)', [\d.]+\]/g)].map((m) => m[1]))]; for (const k of se) need(fs.existsSync(path.join(ROOT, `monster-hero/audio/se-${k}.mp3`)), `音 se-${k}.mp3 が本体にありません`);
fs.writeFileSync(path.join(ROOT, 'monster-hero/src/parts/24-battle-fx-boost-excut.jsx'), `// ★手で直さない(見本から取り込む: node tools/battle/battle-fx-boost-excut-sync.js <見本のフォルダ>)。直すのは見本の側(バトル部 エンシュツくん)
//   台帳 r1222-007。社長 2026-12-22「全部入れる」(EXスキル32個)。出す側は 24-battle-fx-boost-excutin.jsx
${shows}${cut}`);
console.log(`見せ場 ${(shows.match(/^ {2}X\.[a-z]+ = /gm) || []).length} 個・音 ${se.length} 種類`);
