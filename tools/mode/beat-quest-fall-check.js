#!/usr/bin/env node
// 仲間が倒れた時の演出(39-beat-quest-fall.jsx・N32)と、第2話の「色の抜けた草原」(N34)の決まりを、計算だけで見張る。ブラウザは使わない。
//   node tools/mode/beat-quest-fall-check.js
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), ROOT = path.resolve(__dirname, '..', '..'), P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); if (i < 0 || j < 0) throw Error(`見つからない: ${a}`); return src.slice(i, j); };
const stage = P('56-monsuc-boutfx-stage.jsx'), battle = P('39-beat-quest-battle.jsx'), screen = P('80-screen-rhythm-quest.jsx'), bout = P('39-beat-quest-bout.jsx'), fall = P('39-beat-quest-fall.jsx');
const ctx = vm.createContext({ Math, Object, Number, Array, len: 'full', beatQuestMonName: (sp) => ({ Mocchi: 'モッチー', Suezo: 'スエゾー', Tiger: 'ライガー' })[sp] });
vm.runInContext(`const beatQuestFxLen = () => len; const msxCl = (v) => Math.max(0, Math.min(1, v)), msxPr = (t, a, d) => msxCl((t - a) / d), msxHop = (t, a, d) => { const u = msxPr(t, a, d); return u > 0 && u < 1 ? Math.sin(Math.PI * u) : 0; }, msxI3 = (u) => u * u * u;
${cut(fall, 'const BEAT_QUEST_FALL_T', '// 字と音。')}
${cut(battle, 'const BEAT_QUEST_PALE = ', 'const beatQuestStoryBattleBgStyle')}
this.Q = { beatQuestFallPlan, beatQuestFallText, beatQuestFallPose, BEAT_QUEST_PALE, beatQuestPaleOf, beatQuestPaleRun };`, ctx);
const Q = ctx.Q, M = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp })), plan = (h0, h1, k = 'foe', b = {}) => Q.beatQuestFallPlan({ members: M, ...b }, { k, h0, h1 });
ok('倒れた仲間だけを出す(この番で0になった仲間。前から倒れていた仲間は出さない)', JSON.stringify(plan([5, 9, 5], [0, 4, 0]).who) === '[0,2]' && JSON.stringify(plan([0, 9, 5], [0, 4, 0]).who) === '[2]');
ok('だれも倒れない番・味方の番・記録が足りない時は、何もしない', [plan([5, 9, 5], [1, 4, 2]), plan([5, 9, 5], [0, 0, 0], 'ally'), Q.beatQuestFallPlan({ members: M }, { k: 'foe' }), Q.beatQuestFallPlan(null, null)].every((v) => v === null));
ok('字: 名前を並べる。全員の時は「全員 倒れた」', Q.beatQuestFallText({ members: M }, plan([5, 9, 5], [0, 4, 0])) === 'モッチー・スエゾーは倒れた' && Q.beatQuestFallText({ members: M }, plan([5, 9, 5], [0, 0, 0])) === '全員 倒れた' && Q.beatQuestFallText({ members: [M[0]] }, Q.beatQuestFallPlan({ members: [M[0]] }, { k: 'foe', h0: [5], h1: [0] })) === 'モッチーは倒れた');
{ ctx.len = 'short'; const s = plan([5, 9, 5], [0, 4, 0]); ctx.len = 'full'; const f = plan([5, 9, 5], [0, 4, 0]), lap = plan([5, 9, 5], [0, 4, 0], 'foe', { run: { lap: 1 } }); ok('演出「短く」と周回では、場面を延ばす長さが短い', s.len < f.len && lap.len === s.len && s.say + 260 < s.len && f.say + 260 < f.len, `ふつう ${f.len}ms・短く ${s.len}ms`); }
{ const p = { x: 3, y: -2, r: 0.1 }, a = Q.beatQuestFallPose(p, 0, 120, 200), z = Q.beatQuestFallPose(p, 900, 120, 200), e = Q.beatQuestFallPose(p, 900, 120, 40); ok('姿勢: 始まる前は今の姿勢のまま。終わりは横たわり、画面の左の端で切れない', a === p && Math.abs(z.r + 1.42) < 1e-6 && z.dim > 0.4 && [z, e].every((v) => ['x', 'y', 'r', 'sx', 'sy', 'dim', 'tip'].every((k) => Number.isFinite(v[k]))) && 40 + e.x - e.tip >= 120 * 0.52); }
ok('舞台: 倒れる姿勢は、外から渡された時だけ(サクセスの試合は通らない)', /const tip9 = opt\.tip \|\| null;/.test(stage) && /tip: x\.ally \? null :/.test(bout) && fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter((f) => /\.jsx$/.test(f) && f !== '39-beat-quest-bout.jsx' && /msxFxEngine\(/.test(P(f))).every((f) => !/\btip: \(|\btip: x/.test(P(f))));
// 第2話の背景
const run = (over, kind = 'boss', seed = 7, more = {}) => ({ over, foe: { kind }, run: { story: 2, seed, ...more } }), pale = (b, back) => Q.beatQuestPaleOf(b, back);
Q.BEAT_QUEST_PALE.now = true; const first = [pale(run(null)), pale(run('win', 'minion')), pale(run('win')), pale(run('win'), true), pale(run('lose'))]; Q.BEAT_QUEST_PALE.now = false; const saved = [pale(run('win')), pale(run('win'), true), Q.beatQuestPaleRun(run('win'))], later = [pale(run(null, 'boss', 8)), pale(run('win', 'boss', 8)), Q.beatQuestPaleRun(run('win', 'boss', 8))];
ok('第2話の初めて: 勝つまで(最後の1撃の舞台も)色が抜けていて、結果の画面で戻る', JSON.stringify(first) === '[true,true,true,false,true]' && JSON.stringify(saved) === '[true,false,true]', JSON.stringify([first, saved]));
ok('第2話の2回目から・修行・今週のボス・ほかの話は、初めから色付き', later.every((v) => v === false) && (() => { Q.BEAT_QUEST_PALE.now = true; const r = [pale(run(null, 'boss', 9, { train: 1 })), pale(run(null, 'boss', 9, { cond: 1 })), pale({ foe: { kind: 'boss' }, run: { story: 3, seed: 9 } }), pale(null)]; Q.BEAT_QUEST_PALE.now = false; return r.every((v) => v === false); })());
ok('色の抜けた草原の絵がある・記録を読む書くたびに覚え直す・結果の画面だけが色を戻す', fs.existsSync(path.join(ROOT, 'monster-hero', Q.BEAT_QUEST_PALE.src)) && /beatQuestArmReachNote = \(p\) => \{ if \(p\) \{[^}]*BEAT_QUEST_PALE\.now = /.test(screen) && (screen.match(/beatQuestStoryBattleBgStyle\(b, true\)/g) || []).length === 1 && !/beatQuestStoryBattleBgStyle\(b, true\)/.test(battle + bout));
console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
