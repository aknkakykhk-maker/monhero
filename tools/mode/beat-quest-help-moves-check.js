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
vm.runInContext(`${rd('src/parts/39-beat-quest-arm-moves.jsx')}\nthis.armName = beatQuestArmMoveName;`, c);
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
// 本物の名前の表と系統を通す。別の武器の動き、同じ名前の攻撃、装備ランクの境目を含む。
const moves = [
  ...each.map(([sp, form, n]) => [sp, form, 1, n]),
  ['Mocchi', 'flute', 2, '桜もちの宴'], ['Mocchi', 'bell', 2, '桜もちの宴'], ['Mocchi', 'gauntlet', 2, '桜の花守り'],
  ['Tiger', 'gauntlet', 2, 'たてがみの守り'], ['Tiger', 'bell', 2, '奮い立つ咆哮'],
  ['Suezo', 'tome', 2, '見切りの目'], ['Suezo', 'flute', 2, '目覚めの歌'], ['Suezo', 'bell', 2, '癒しのまなざし'],
  ['Suezo', 'sword', 2, '大べろガード', 18],
];
const ranks = Array.from({ length: 11 }, (_, i) => i + 1);
const miss = moves.flatMap(([sp, form, line, n, power = 0]) => ranks.map((tier) => {
  const tech = c.armName(sp, form, tier, line), v = of(sp, tech, false, null, { form, line, power });
  return v && v[1] === `bq:${sp}・${n}・助` && file(v) === 'beat-quest-help' ? '' : `${sp}/${form}/${tier} ${tech}`;
})).filter(Boolean);
ok('武器と系統が違っても、名前の表に対応する助ける動きが出る', !miss.length, miss.join('・'));
ok('斧と大槌の第2系統は大しっぽ割り', ranks.every((tier) => ['axe', 'hammer'].every((form) => {
  const line = form === 'axe' ? 1 : 2;
  return name('Suezo', c.armName('Suezo', form, tier, line), false, null, { form, line, power: 20 }) === 'bq:Suezo・大しっぽ割り';
})));
ok('攻撃の系統は助ける動きに変わらない', ranks.every((tier) => [
  ['Suezo', 'fan', 2], ['Suezo', 'sword', 1], ['Suezo', 'sword', 3], ['Suezo', 'tome', 1], ['Tiger', 'gauntlet', 1],
].every(([sp, form, line]) => !/・助$/.test(name(sp, c.armName(sp, form, tier, line), false, null, { form, line, power: 15 })) )));
// 実際の武器から、助ける技の全系統を拾う。攻撃との取り違えと、将来の追加忘れを検出する。
vm.runInContext(`${rd('src/parts/39-beat-quest-weapon.jsx')}\n${rd('src/parts/39-beat-quest-arm.jsx')}\nthis.arm = beatQuestArmTech; this.guard = beatQuestArmGuardTech; this.forms = BEAT_QUEST_WEAPON_FORMS;`, c);
const arms = sps.flatMap((sp) => c.forms.flatMap(({ id: form }) => [1, 2, 3].flatMap((line) => ranks.map((tier) => {
  const t = c.arm({ uid: 'a', form, line, tier, rarity: 'N', plus: 0, dup: 0 }, sp);
  return t && (t.line || 1) === line ? t : null;
})).filter(Boolean)));
const helps = arms.filter((t) => t.help), fail = arms.filter((t) => {
  const move = name(t.by, t.name, false, null, t), expected = moves.find(([sp, f, l]) => sp === t.by && f === t.form && l === (t.line || 1));
  return t.help && (!c.guard(t) || t.power !== 0 || !expected) || (expected ? move !== `bq:${t.by}・${expected[3]}・助` : /・助$/.test(move));
});
ok('実際の武器で、味方専用の技はすべて威力0・防ぐ番にも選べる。攻撃と取り違えない', helps.length === moves.filter((m) => !m[4]).length * ranks.length && !fail.length, fail.map((t) => t.name).join('・'));
// 防ぐ番は、敵に当てられる直前のライフへ戻してから、助ける技の見た目だけを作る。
const battle = rd('src/parts/39-beat-quest-battle.jsx'), life = rd('src/parts/39-beat-quest-life-plate.jsx');
vm.runInContext(`${battle.slice(battle.indexOf('const beatQuestGuardHelp ='), battle.indexOf('const BeatQuestScene ='))}
${life.slice(life.indexOf('const beatQuestLifeRows ='), life.indexOf('const BeatQuestLifePlates ='))}
${life.slice(life.indexOf('const beatQuestLifePlay ='), life.indexOf('const BEAT_QUEST_LIFE_CSS ='))}
${cut('const BEAT_QUEST_GUARD_HELP_MS =', 'const BEAT_QUEST_BOUT_LEAD =')}
${cut('const BEAT_QUEST_BOUT_MARU =', '// 絵のまわりの空きと、並べた時の大きさ')}
this.view = beatQuestGuardHelp; this.rows = beatQuestLifeRows; this.play = beatQuestLifePlay; this.bout = beatQuestBoutOf; this.duration = BEAT_QUEST_GUARD_HELP_MS;`, c);
Object.assign(c, { msxFxEngine() {}, ALL_PLAYER_MONSTERS: Object.fromEntries(sps.map((sp) => [sp, {}])), beatQuestFxOf: (b, l) => ({ sp: b.members[l.i].sp, tech: l.tech }), beatQuestSceneKo: () => false, beatQuestAuraPick: () => null, beatQuestFoeImg: () => '' });
const prep = (t) => {
  const act = { k: 'heal', sup: 'arm', i: 2, tech: t.name, id: t.id, rate: 90, v: 40, rise: 1 };
  const foe = { k: 'foe', pre: 'sup', p0: [0, 0, 40], h0: [0, 20, 60], h1: [0, 0, 0] };
  return { foe: {}, over: 'lose', log: [act, foe], members: ['Mocchi', 'Tiger', t.by].map((sp, i) => ({ sp, hp: 0, hpMax: 100, wt: i === 2 ? { [t.id]: t } : {} })) };
};
ok('防ぐ番は0.8秒以内。行動する位置が先頭以外でも、復活前後と敵の攻撃後を分け、戦闘記録を変えない', c.duration > 0 && c.duration <= 800 && helps.every((t) => {
  const b = prep(t), before = JSON.stringify(b), v = c.view(b), last = v.log.at(-1), x = c.bout(v, last), p = c.rows(v, last);
  return !v.over && last.beforeFoe && last.help && last.v === 0 && x.crew.join() === '2,1' && x.risen === 'A1' && !p[0].on && p[1].from === 0 && p[1].to === 20 && p[2].from === 40 && p[2].to === 60 && before === JSON.stringify(b);
}));
ok('防ぐ番で、通常の敵の技・ほかの行動に助ける動きを足さない', arms.filter((t) => !t.help).every((t) => !c.view(prep(t))) && !c.view({ log: [{ k: 'foe' }] }));
// 防いだ時に見せ終えた分は、続く敵の攻撃で再び増やさない。まだ見せていない時は元の動き。
const turn = rd('src/parts/39-beat-quest-turn.jsx');
vm.runInContext([battle, turn].flatMap((s) => s.split('\n').filter((l) => /^const beatQuest(SceneKey|HurtOf|HpBefore) =/.test(l))).join('\n') + '\nthis.key = beatQuestSceneKey;', c);
const seen = c.BEAT_QUEST_CHARGE_SEEN = { key: '' }, guard = prep(helps[0]), foe = guard.log.at(-1);
foe.target = 'all'; foe.vs = [0, 20, 60];
const pending = c.rows(guard, foe);
seen.key = c.key(guard);
const shown = c.rows(guard, foe);
ok('防いで回復した後に同じ数字を二度出さず、倒れたままの仲間を被弾に含めない', pending.every((r, i) => r.pre === foe.p0[i])
  && shown.every((r, i) => r.pre === r.from && r.from === foe.h0[i] && r.to === foe.h1[i] && r.on === (i !== 0)));
// 舞台を使わない時の構えでも、攻撃の音を鳴らさない。回復の時はライフの変化に合わせる。
vm.runInContext(battle.slice(battle.indexOf('const beatQuestSceneSe ='), battle.indexOf('const BeatQuestSceneArt =')) + '\nthis.sceneSe = beatQuestSceneSe;', c);
ok('軽い表示の音も味方用で、構えの頂点に1回だけ鳴る', [true, false].every((beforeFoe) => [true, false].every((gain) => {
  const se = c.sceneSe({ k: 'ally', help: true, beforeFoe, h0: [20], h1: [gain ? 40 : 20] });
  return se.length === 1 && se[0].at === (beforeFoe ? 330 : 1350) && se[0].src === (gain ? 'audio/se-cb-heal.mp3' : 'audio/se-mb-p-bell.mp3')
    && fs.existsSync(path.join(R, 'monster-hero', se[0].src));
})));
// 時計と表示先だけを置き換え、実際のライフの処理で時刻・最後の値・途中で飛ばす場合を調べる。
const timing = (skip) => {
  const b = c.view(prep(helps[0])), jobs = [], bars = [], signs = [], values = [];
  let now = 0;
  c.setTimeout = (f, t) => { const job = { f, t }; jobs.push(job); return job; };
  c.clearTimeout = (job) => { job.off = true; };
  const box = { querySelector(sel) {
    const i = Number(sel.match(/"(\d+)"/)[1]);
    const num = { set textContent(v) { values[i] = [+v, now]; } };
    const cur = { animate(frames, opt) {
      const bar = bars[i] = { start: now, end: now + opt.duration, widths: frames.map((f) => f.width).join() };
      return { cancel() { bar.stopped = true; } };
    } };
    return { classList: { add(k) { if (k === 'done') signs[i] = now; } }, querySelector: (k) => k === '.cur' ? cur : k === '.now' ? num : null };
  } };
  const stop = c.play({ querySelector: () => box }, b, b.log.at(-1), { hit: 210, end: c.duration, steps: { 2: [[0, 1]], 1: [[185, 1]] } });
  for (const job of jobs.sort((a, b) => a.t - b.t)) {
    now = job.t;
    if (skip && now > 210) { stop(); stop(); }
    if (!job.off) job.f();
  }
  if (skip) return bars[2]?.stopped && !bars[1] && !values.length && signs[2] === 210 && !signs[1];
  return !bars[0] && signs[2] === 210 && signs[1] === 395 && bars[2]?.widths === '40%,60%' && bars[1]?.widths === '0%,20%'
    && [1, 2].every((i) => bars[i].start === signs[i] && bars[i].end < c.duration && values[i][0] === b.members[i].hp && values[i][1] === bars[i].end);
};
ok('光の届く順に数字と棒が同時に動き、防ぐ番のうちに回復し終わる', timing(false));
ok('回復の途中で連打しても、動きも続きの数字も残らない', timing(true));
// 題の帯の下で回り、仲間の顔の前を手が横切らない場所に着地する。待ち絵と舞台が同じ配置を使う。
const aura = rd('src/parts/39-beat-quest-aura.jsx'), start = aura.indexOf('const beatQuestAuraPlace =');
vm.runInContext(`${aura.slice(start, aura.indexOf('\n};', start) + 3)}
${cut('const beatQuestBoutPlace =', '// 全体攻撃: 左に3体')}this.place = beatQuestBoutPlace;`, c);
const screens = [[844, 390], [568, 320], [390, 664], [375, 553], [844, 390, 47, 21], [390, 664, 0, 34, 44], [375, 553, 0, 34, 44]];
const room = screens.every(([W, H, edge = 0, bottom = 0, top = 0]) => {
  const g = { team: true, help: true, spin: true, A: { w: 90, h: 140 }, B: { w: 170, h: 200 }, M: [{ w: 160, h: 125 }, { w: 110, h: 130 }] };
  const p = c.place(W, H, g, true, true, { left: edge, right: edge, bottom, textTop: 96 + top });
  return p.G <= H - bottom - (W > H ? 60 : 150) && p.B + p.hB * 0.425 <= W - edge
    && (W <= H || (p.G - p.hA * 1.8 >= 52 && p.all.every((m) => Math.abs(m.x - p.A) > (W - 2 * edge) * 0.16)))
    && (W > H ? p.all[0].x - p.A > (W - 2 * edge) * 0.20 : p.all.every((m) => m.y < -p.hA * 1.5 && p.G + m.y - m.h > 164 && p.G + m.y - 1.36 * m.h >= 96 + top + 57))
    && p.all.every((m) => m.x - m.h * g.M[Number(m.id[1]) - 1].w / g.M[Number(m.id[1]) - 1].h / 2 > edge);
});
ok('3体で助ける時は、横と縦で画面の端・技名・ライフをよける', room);
// 縦の大しっぽ割り。幅が狭い相手では回転する頭、広い相手では押し戻された敵、背の高い相手では刃の分の空きが要る。
const tall = screens.filter(([w, h]) => w < h);
const axeRoom = tall.every(([W, H, , , top = 0]) => [0.45, 0.8, 1.2, 1.7].every((w) => {
  const g = { axe: true, A: { w: 76, h: 100, tall: 53 }, B: { w: 100 * w, h: 100, tall: 64 } };
  const p = c.place(W, H, g, false, true, { textTop: top + 96 });
  return p.G - 2.3 * p.hA > top + 96 && p.hA < W * 0.34 && p.B + w * p.hB / 2 < W * 0.83;
}));
ok('縦の大しっぽ割りは、回る頭と刃と跳ね返った相手の分を空ける', axeRoom);
// 同じ動きを使う手甲と剣もある。実際の技から、数字が出る組だけを拾って横の下端まで測る。
const footRoom = ranks.every((tier) => [['axe', 1], ['hammer', 2], ['sword', 2], ['gauntlet', 1]].every(([form, line]) => {
  const t = c.arm({ uid: 'a', form, line, tier, rarity: 'N', plus: 0, dup: 0 }, 'Suezo'), b = prep(t);
  b.members.forEach((m) => { m.hp = 50; });
  const x = c.bout(b, { k: 'ally', i: 2, tech: t.name, id: t.id, help: !!t.help }), team = form === 'sword' || form === 'gauntlet';
  if (!x || x.foot !== (form !== 'gauntlet') || !!x.crew.length !== team) return false;
  const g = { team, cover: team, help: team, foot: x.foot, axe: !team, A: { w: 76, h: 100, tall: 53 }, B: { w: 114, h: 100, tall: 64 }, M: team ? [{ w: 160, h: 125 }, { w: 110, h: 130 }] : [] };
  return screens.filter(([w, h]) => w > h).every(([W, H, edge = 0, bottom = 0]) => {
    const p = c.place(W, H, g, true, true, { left: edge, right: edge, bottom });
    const end = c.place(W, H, { ...g, ko: true }, true, true, { left: edge, right: edge, bottom });
    return p.G > H * 0.6 && p.G + bottom + (x.foot ? H * 0.23 : 62) <= H && p.G - p.hB > 47
      && (!g.axe || (p.G - 1.74 * p.hA > 62 && end.G - 1.84 * end.hA > 62 && p.G - 1.17 * p.hB > 57
        && p.G + 0.36 * p.hA < H * 0.82 - bottom));
  });
}));
ok('横の剣・斧・大槌は足もとに会心と数字が入り、手甲はライフの分だけ空ける', footRoom);
// ---- 動きの中身 ----
const P = 'src/parts/56-monsuc-boutfx-', v = { window: {}, Path2D: class {}, console }; v.globalThis = v; vm.createContext(v);
vm.runInContext(`${['gl', 'tex', 'techs', 'show', 'moves'].map((k) => rd(`${P}${k}.jsx`)).join('\n')};globalThis.MV = MSX_FX_MOVES; globalThis.TX = MSX_FX_TEX;`, v);
const run = (f) => vm.runInContext(rd(`data/bout-moves/${f}.js`), v); ['common', 'tiger', 'mocchi', 'suezo', 'beat-quest-foes', 'beat-quest-kit', 'beat-quest-tiger', 'beat-quest-mocchi', 'beat-quest-suezo', 'beat-quest-help', 'beat-quest-help-mocchi', 'beat-quest-help-suezo'].forEach(run);
const B = v.MV.bqfoe, rows = each.map(([s, , n, w]) => [`${s}/${n}`, B[w]]), bad = (f) => rows.filter(([, r]) => !r || !f(r)).map(([n]) => n).join('・');
vm.runInContext(`${cut('const beatQuestBoutNumScale =', '// 縦画面の数字の場所')}this.scale = beatQuestBoutNumScale;`, c);
const axeRow = B['bq:Suezo・大しっぽ割り'], tongueRow = B['bq:Suezo・大べろガード・助'];
const feet = [axeRow.numV, axeRow.numVArm.axe, axeRow.numVArm.hammer, tongueRow.numV, tongueRow.numVArm.sword];
ok('斧・大槌・剣の会心の数字は、ふくらむ時もふちと影まで縦の画面に入る', feet.every((nv) => tall.every(([W, H, , bottom = 0]) => {
  const h = H - bottom, size = Math.min(W * 0.36, h * nv[2]), body = size * 0.9, box = body + size * 0.15;
  const k = c.scale(h, nv[1], box, body);
  return k > 1 && h * nv[1] + (box / 2 + body * 0.14) * k <= h - 3;
})));
// 大べろガードでは、舌を出す時の上くちびるだけを重ねる。3体とも武器を持つ時に、使わない顔で絵の面を埋めて舌を落とさない。
// 実際の振り付けを通し、とどめで元の顔へ戻る時も含めて、必要な絵を調べる。
const wall = B['bq:Suezo・大べろガード・助'].p[0], used = new Set(), kit = vm.runInContext('BQ_FX_KIT', v), body = kit.suezo;
const visit = (c, s, p) => { used.add(`bqsF_${p.face}`); };
kit.suezo = { ...body, HOLD9: () => null, doll: visit, tongue: (c, s, p) => { used.add('bqsTongue'); used.add(`bqsU_${p.face}`); } };
const stage = { W: 568, H: 320, G: 258, ax: 170, ah: 112, tx: 460, d: 1, hit: 640, pose: () => ({}) };
for (const fin of [false, true]) for (let q = -580; q < 1100; q += 5) wall.f({ size: () => null, strip() {} }, { ...stage, fin }, q);
kit.suezo = body;
const faces = wall.t.filter((k) => /^bqs[FU]_|^bqsTongue/.test(k));
ok('大べろガードは舌と付け根の絵をすべて持ち、重ねない顔は読み込まない', used.has('bqsTongue') && used.has('bqsU_open') && faces.length === used.size && faces.every((k) => used.has(k)), [...used].join(' '));
ok('表の全部に、動きの行がある', !bad(() => true), bad(() => true));
ok('敵には当てない(当たりの時刻が無い)・仲間3体ぶんの届く時刻がある', !bad((r) => r.m.length === 0 && typeof r.help === 'function' && r.reach.length === 3 && r.reach.every(Number.isFinite)), bad((r) => r.m.length === 0 && r.reach.length === 3));
ok('長さは1.5秒まで(当たりの合図から)', !bad((r) => r.len >= 900 && r.len <= 1500), bad((r) => r.len >= 900 && r.len <= 1500));
const se = [...rows, ['Suezo/大しっぽ割り', B['bq:Suezo・大しっぽ割り']]].flatMap(([n, r]) => (r.se || []).filter(([m, f]) => r.marks[m] == null || !fs.existsSync(path.join(R, `monster-hero/audio/se-${f}.mp3`))).map((x) => `${n} ${x[0]} ${x[1]}`)); ok('音の時刻の名前と、音のファイルがある', !se.length, se.join(' / '));
const baked = /^(bqm(ll|lr|al|ar|body|side|wl|wr|turn|back|open)|bqs([FU]_\w+|Tail|TailL|TongueH?|Eye))$|^bkP_/ /* 体を焼いた時にできる絵 */, tex = rows.flatMap(([n, r]) => r.p.flatMap((p) => p.t || []).filter((k) => !v.TX[k] && !baked.test(k)).map((k) => `${n} ${k}`)); ok('使う絵の名前が、どこかで作られている', !tex.length, tex.join(' / '));
ok('スエゾーの技で、しっぽをのばさない・canvas の filter を使わない', ['beat-quest-help', 'beat-quest-help-mocchi', 'beat-quest-help-suezo'].every((f) => !/\.filter\s*=|\blong\s*:/.test(rd(`data/bout-moves/${f}.js`))));
// 上44・下34を空けた小さい縦画面。字が出始めに膨らんでも、上のライフより下に2行とも収まる。
const labels = [], textTop = 140;
v.beatQuestAuraTex = () => {};
v.beatQuestAuraWord = (k) => { v.TX[k] = [240, 60]; return k; };
v.beatQuestAuraKit = { seen: () => [8, 367, 550], word: (c, id, x, y, h, t, d, r, o) => labels.push([id, y - h * o.from / 2, y + h / 2]) };
const layer = kit.help.team({ tex: [], reach: [0, 90, 180], end: 1200, wordUp: 0.85 })({ aura: { ids: ['regen', 'teamGuts'] } }, { textTop });
layer.front({}, { W: 375, H: 553, G: 365, sd: 'A0', od: 'B', mates: ['A1', 'A2'], t: 480, show: { at: (t) => t },
  at: (id) => ({ x: { A0: 105, A1: 51, A2: 165, B: 299 }[id], y: id === 'A2' ? 260 : id === 'A1' ? 267 : 365, w: 60, h: id === 'A0' ? 63 : 56, p: {} }) });
ok('回復とガッツの効果名を敵のライフと仲間の顔の間に2行で出せる', labels.length === 2 && labels[0][1] >= textTop - 0.01 && labels[1][2] < 260 - 56);
console.log(ng ? `★NG ${ng}件` : '全部OK'); process.exit(ng ? 1 : 0);
