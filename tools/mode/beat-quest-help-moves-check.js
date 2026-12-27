#!/usr/bin/env node
// ビートクエストの「味方を助ける武器の技」(社長 r1226-269・272)の動きが、名前と武器の種類から正しく引けるかを見る
//   引く表 = 39-beat-quest-bout.jsx の BEAT_QUEST_BOUT_HELP / 動き = data/bout-moves/beat-quest-help*.js
//   node tools/mode/beat-quest-help-moves-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), R = path.resolve(__dirname, '../..'), rd = (f) => fs.readFileSync(path.join(R, 'monster-hero', f), 'utf8');
let ng = 0; const ok = (n, v, note = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${v || !note ? '' : ` (${note})`}`); };
// ---- 引き方 ----
const src = rd('src/parts/39-beat-quest-bout.jsx'), cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error(`見つからない: ${a}`); return src.slice(i, j); };
const c = { console, window: {}, Path2D: class {}, MSX_FX_FAMILY: { Tiger: 'tiger', Mocchi: 'mocchi', Suezo: 'suezo' }, BEAT_QUEST_BOUT_NEAR: {}, BEAT_QUEST_BOUT_LEND: {}, BEAT_QUEST_FOE_OWN: new Set(), beatQuestTechsOf: () => [], beatQuestFxBaseTech: () => '' }; vm.createContext(c);
vm.runInContext(`${cut('const BEAT_QUEST_BOUT_OWN', '// 敵の技と、ボスの体の部品')}\n${cut('const beatQuestBoutMoveOf = ', '// この1手を舞台で描けるか')}\nthis.Z = { HELP: BEAT_QUEST_BOUT_HELP, OWN: BEAT_QUEST_BOUT_OWN, of: beatQuestBoutMoveOf, file: beatQuestBoutOwnFile };`, c);
const { HELP, OWN, of, file } = c.Z, name = (...a) => (of(...a) || [])[1], sps = Object.keys(HELP);
ok('3体の、鈴・扇・笛に動きがある', sps.join() === 'Tiger,Mocchi,Suezo' && sps.every((s) => ['bell', 'fan', 'flute'].every((f) => HELP[s][f])));
const each = sps.flatMap((s) => Object.entries(HELP[s]).map(([f, n]) => [s, f, n, `bq:${s}・${n}・助`]));
ok('名前どおりなら、威力が残っていても助ける動き', each.every(([s, f, n, w]) => name(s, n, false, null, { form: f, power: 12 }) === w && name(s, n, false, null, { form: f, power: 0 }) === w));
ok('武器の品や装備ランクで増えた名前でも、同じ種類の動きが出る', each.every(([s, f, , w]) => name(s, 'まだ無い新しい名前', false, null, { form: f, power: 12 }) === w));
ok('攻撃と同じ名前でも、敵への威力が0なら助ける動き(宵闇ざくらの笛・超歌う など)', name('Mocchi', '宵闇ざくら', false, null, { form: 'flute', power: 0 }) === 'bq:Mocchi・枝垂れ桜・助' && name('Suezo', '歌う', false, null, { form: 'flute', power: 0 }) === 'bq:Suezo・目覚めの歌・助');
ok('攻撃の名前で威力があれば、攻撃のまま', name('Mocchi', '枝垂ざくら', false, null, { form: 'flute', power: 12 }) === 'bq:Mocchi・枝垂ざくら' && name('Suezo', '歌う', false, null, { form: 'flute', power: 12 }) === 'bq:Suezo・歌う' && name('Tiger', '終狼咆哮', false, null, { form: 'bell', power: 8 }) === 'bq:Tiger・終狼咆哮');
ok('武器でない技・敵の技・ほかの種類の武器は、助ける動きにならない', !/・助$/.test(name('Mocchi', '枝垂れ桜', false, null, null)) && !/・助$/.test(name('Mocchi', '枝垂れ桜', true, null, { form: 'flute', power: 0 }) || '') && !/・助$/.test(name('Mocchi', '桜もちの宴', false, null, { form: 'sword', power: 0 })));
ok('大しっぽ割りは、敵に当てる技', name('Suezo', '大しっぽ割り', false, null, { form: 'axe', power: 24 }) === 'bq:Suezo・大しっぽ割り' && file(of('Suezo', '大しっぽ割り', false, null, { form: 'axe', power: 24 })) === OWN.Suezo[0]);
// ---- 動きの中身 ----
const P = 'src/parts/56-monsuc-boutfx-', v = { window: {}, Path2D: class {}, console }; v.globalThis = v; vm.createContext(v);
vm.runInContext(`${['gl', 'tex', 'techs', 'show', 'moves'].map((k) => rd(`${P}${k}.jsx`)).join('\n')};globalThis.MV = MSX_FX_MOVES; globalThis.TX = MSX_FX_TEX;`, v);
const run = (f) => vm.runInContext(rd(`data/bout-moves/${f}.js`), v); ['common', 'tiger', 'mocchi', 'suezo', 'beat-quest-foes', 'beat-quest-kit', 'beat-quest-tiger', 'beat-quest-mocchi', 'beat-quest-suezo', 'beat-quest-help', 'beat-quest-help-mocchi', 'beat-quest-help-suezo'].forEach(run);
const B = v.MV.bqfoe, rows = each.map(([s, , n, w]) => [`${s}/${n}`, B[w]]), bad = (f) => rows.filter(([, r]) => !r || !f(r)).map(([n]) => n).join('・');
ok('表の全部に、動きの行がある', !bad(() => true), bad(() => true));
ok('敵には当てない(当たりの時刻が無い)・仲間3体ぶんの届く時刻がある', !bad((r) => r.m.length === 0 && typeof r.help === 'function' && r.reach.length === 3 && r.reach.every(Number.isFinite)), bad((r) => r.m.length === 0 && r.reach.length === 3));
ok('長さは1.5秒まで(当たりの合図から)', !bad((r) => r.len >= 900 && r.len <= 1500), bad((r) => r.len >= 900 && r.len <= 1500));
const se = [...rows, ['Suezo/大しっぽ割り', B['bq:Suezo・大しっぽ割り']]].flatMap(([n, r]) => (r.se || []).filter(([m, f]) => r.marks[m] == null || !fs.existsSync(path.join(R, `monster-hero/audio/se-${f}.mp3`))).map((x) => `${n} ${x[0]} ${x[1]}`)); ok('音の時刻の名前と、音のファイルがある', !se.length, se.join(' / '));
const baked = /^(bqm(ll|lr|al|ar|body|side|wl|wr|turn|back|open)|bqs([FU]_\w+|Tail|TailL|TongueH?|Eye))$|^bkP_/ /* 体を焼いた時にできる絵 */, tex = rows.flatMap(([n, r]) => r.p.flatMap((p) => p.t || []).filter((k) => !v.TX[k] && !baked.test(k)).map((k) => `${n} ${k}`)); ok('使う絵の名前が、どこかで作られている', !tex.length, tex.join(' / '));
ok('スエゾーの技で、しっぽをのばさない・canvas の filter を使わない', ['beat-quest-help', 'beat-quest-help-mocchi', 'beat-quest-help-suezo'].every((f) => !/\.filter\s*=|\blong\s*:/.test(rd(`data/bout-moves/${f}.js`))));
console.log(ng ? `★NG ${ng}件` : '全部OK'); process.exit(ng ? 1 : 0);
