#!/usr/bin/env node
// EXスキルのカットイン(32個)を、見本(枝 claude/battle-fx-boost-proto の tools/battle/fx-boost/excut.js・excut-shows.js)から本体へ取り込む。見本が変わったら、もう一度回すだけ
//   node tools/battle/battle-fx-boost-excut-sync.js <見本の fx-boost を取り出したフォルダ> [音の表だけ別のフォルダ]
//   ★社長OKの新しい音(se-ex-◯・se-boss-◯)は、公開の PR まで本体の audio/ に入れない決まり(配信が始まるため)。それまでは仮の音の表のフォルダを2つ目に渡す
//   出す物: 24-battle-fx-boost-excut.jsx(見せ場と描く部品。ボス13体の必殺技の映像も入る)と 24-battle-fx-boost-sounds.jsx(音の表。音を替える時は見本の fx-sounds.js を直して取り込む)
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '../..'), DIR = process.argv[2], SND = process.argv[3] || DIR, crypto = require('crypto');
const need = (ok, why) => { if (!ok) { console.error('NG:', why); process.exit(1); } };
need(DIR && fs.existsSync(path.join(DIR, 'excut.js')) && fs.existsSync(path.join(DIR, 'excut-shows.js')), '見本のフォルダを渡してください');
let shows = fs.readFileSync(path.join(DIR, 'excut-shows.js'), 'utf8'), cut = fs.readFileSync(path.join(DIR, 'excut.js'), 'utf8');
const swap = (s, a, b, what) => { need(s.split(a).length === 2, `${what} が見つかりません`); return s.replace(a, () => b); };
shows = swap(shows, '(() => {\n', 'const BATTLE_FX_BOOST_EX = (() => {\n', '見せ場の始まり'); need(/window\.FXExShows = \{.*\};/.test(shows), '見せ場の終わり'); const cap = /CAP: (\{[^}]*\})/.exec(shows); need(cap, '引き伸ばしの上限(CAP)'); shows = shows.replace(/window\.FXExShows = \{.*\};/, () => `return { X, HELP, MAP, BOSS, CAP: ${cap[1]} };`);
cut = swap(cut, '(() => {\n', 'const BattleFxBoostExFilm = (() => {\n', '部品の始まり'); cut = swap(cut, 'window.FXExCut = FXExCut;', 'return FXExCut;', '部品の終わり'); cut = swap(cut, '= window.FXExShows;', '= BATTLE_FX_BOOST_EX;', '見せ場の受け取り');
// ボスの大きい絵(寄りと全身で使う)。版を付けて表に書く
const ART = path.join(ROOT, 'monster-hero/images/fx/battle/boss'), arts = fs.readdirSync(path.join(DIR, 'boss-art')).filter((f) => f.endsWith('.webp')).sort(); fs.rmSync(ART, { recursive: true, force: true }); fs.mkdirSync(ART, { recursive: true });
const artOf = arts.map((f) => { const b = fs.readFileSync(path.join(DIR, 'boss-art', f)); fs.writeFileSync(path.join(ART, f), b); return `  '${f.slice(0, -5)}': 'images/fx/battle/boss/${f}?v=${crypto.createHash('md5').update(b).digest('hex').slice(0, 12)}',`; });
// 軽い描き方で始める時は手前の面(WebGL)を作らず、途中で替わった時は手放す(メモリ)
cut = swap(cut, 'this.B = this.gl(mk(document.createElement(\'canvas\'), true), o.boss ? .7 : .6, c, tt);', 'const bc = mk(document.createElement(\'canvas\'), true); if (!o.eco && !FXExCut.weak) this.B = this.gl(bc, o.boss ? .7 : .6, c, tt);', '手前の面');
cut = swap(cut, 'mk(cut(1440))', 'mk(cut(o.eco || FXExCut.weak ? 960 : 1440))', '細かい体の大きさ'); // 軽い描き方の端末では、重ねる体の絵を小さめに持つ
cut = swap(cut, 'c.height = Math.round(this.H * .6); }', 'c.height = Math.round(this.H * .6); if (this.B) { const e = this.B.g.getExtension(\'WEBGL_lose_context\'); if (e) e.loseContext(); this.B.g.canvas.width = this.B.g.canvas.height = 1; this.B = null; } }', '軽い描き方への切り替え');
cut = cut.replace(/([^.\w])getComputedStyle\(/g, '$1window.getComputedStyle(');
need(!/window\.(?!getComputedStyle)/.test(shows + cut), '見本の置き場所(window.)に頼る行が残っています');
let snd = fs.readFileSync(path.join(SND, 'fx-sounds.js'), 'utf8'); snd = swap(snd, '(() => {\n', 'const BATTLE_FX_BOOST_SOUNDS = (() => {\n', '音の表の始まり'); snd = swap(snd, "if (typeof module !== 'undefined' && module.exports) module.exports = T; else window.FXSounds = T;", 'return T;', '音の表の終わり');
const se = [...new Set([...snd.matchAll(/\[\d+, '([a-z0-9-]+)', [\d.]+\]/g)].map((m) => m[1]))]; need(se.length > 10, '音の表が読めません'); for (const k of se) need(fs.existsSync(path.join(ROOT, `monster-hero/audio/${k}.mp3`)), `音 ${k}.mp3 が本体にありません`);
fs.writeFileSync(path.join(ROOT, 'monster-hero/src/parts/24-battle-fx-boost-sounds.jsx'), `// ★手で直さない(見本の fx-sounds.js から取り込む: node tools/battle/battle-fx-boost-excut-sync.js <見本のフォルダ>)\n${snd}`);
fs.writeFileSync(path.join(ROOT, 'monster-hero/src/parts/24-battle-fx-boost-excut.jsx'), `// ★手で直さない(見本から取り込む: node tools/battle/battle-fx-boost-excut-sync.js <見本のフォルダ>)。直すのは見本の側(バトル部 エンシュツくん)
//   台帳 r1222-007。社長 2026-12-22「全部入れる」(EXスキル32個)。出す側は 24-battle-fx-boost-excutin.jsx
// 敵の大きい絵(元の絵から切って縮めた物)。無い敵は、いま出ている絵を使う
const BATTLE_FX_BOOST_BOSS_ART = Object.freeze({
${artOf.join('\n')}
});
${shows}${cut}`);
console.log(`見せ場 ${(shows.match(/^ {2}X\.[a-z]+ = /gm) || []).length} 個・音 ${se.length} 種類`);
