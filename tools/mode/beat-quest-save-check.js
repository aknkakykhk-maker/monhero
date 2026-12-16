#!/usr/bin/env node
// ビートクエストの保存の確定(複数のキーを1つの印でまとめて確定)と、装備の強さの物差しを見張る(2026-12-12・アストラの外からの目 5・10)。
//   node tools/mode/beat-quest-save-check.js
// 本体の関数を読み込んで、にせの保存(書けない・途中で落ちる)で回す。本物の保存・Supabase には触れない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const U = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx'), T = read('monster-hero/src/parts/39-beat-quest-turn.jsx'), G = read('monster-hero/src/parts/39-beat-quest-gear-ui.jsx');
const a = U.indexOf('const BEAT_QUEST_TX_KEY'), b = U.indexOf('// ── 保存の窓口');
ok('保存の確定の部品が本体にある', a > 0 && b > a);
const ctx = { console, BEAT_QUEST_STARTER_KEY: 'mh_beat_quest_starter_v1', BEAT_QUEST_PARTY_KEY: 'mh_beat_quest_party_v1', BEAT_QUEST_BEST_KEY: 'mh_beat_quest_best_v1', BEAT_QUEST_RANK_KEY: 'mh_beat_quest_rank_v1', BEAT_QUEST_WEAPONS_KEY: 'mh_beat_quest_weapons_v1', BEAT_QUEST_WIELD_KEY: 'mh_beat_quest_wield_v1', BEAT_QUEST_WIELD_SUB_KEY: 'mh_beat_quest_wield_sub_v1' };
vm.createContext(ctx);
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${T}\n${U.slice(a, b)}\nthis.Q={BEAT_QUEST_TX_KEY,BEAT_QUEST_SAVE_KEYS,beatQuestSaveKeys,beatQuestSaveReplay,BEAT_QUEST_GEAR_KEY,BEAT_QUEST_MATS_KEY,BEAT_QUEST_LOADOUT_KEY,beatQuestItemScore,beatQuestItemPowerScore,beatQuestItemRarityOf,BEAT_QUEST_RARITY_RANK,beatQuestAutoEquip,beatQuestNormalizeGear,BEAT_QUEST_GEAR_BASES};`, ctx);
const Q = ctx.Q, TX = Q.BEAT_QUEST_TX_KEY, GK = Q.BEAT_QUEST_GEAR_KEY, MK = Q.BEAT_QUEST_MATS_KEY, LK = Q.BEAT_QUEST_LOADOUT_KEY;
// にせの保存。fail(key, 何回目の書き込みか) が真なら書けない。crashAt 回目の書き込みの前で落ちる(投げる)
const mkIo = (init = {}, { fail = () => false, crashAt = 0, throwOn = '' } = {}) => {
  const disk = JSON.parse(JSON.stringify(init)); let n = 0; const log = [];
  return { disk, log, get: async (k, d) => (k in disk && disk[k] !== null ? JSON.parse(JSON.stringify(disk[k])) : d),
    set: async (k, v) => { n++; if (crashAt && n >= crashAt) throw new Error('crash'); if (k === throwOn) throw new Error('boom'); if (fail(k, n)) return false; disk[k] = JSON.parse(JSON.stringify(v)); log.push(k); return true; } };
};
const g0 = { items: [{ uid: 'a', base: 'plain_sword' }, { uid: 'b', base: 'plain_charm' }] }, g1 = { items: [{ uid: 'a', base: 'plain_sword' }] }, m0 = { shard: 5 }, m1 = { shard: 7 };
const writes = [[GK, g1, g0], [MK, m1, m0]], same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
(async () => {
  ok('保存のキー: 新しい印は mh_beat_quest_tx_v1・今までのキー(装備まわり7つ + ランキング用の記録 + 週ごとの覚醒の素材 + 専用武器の3つ・段3 + 最初の相棒 12/14)の名前は変わらない', TX === 'mh_beat_quest_tx_v1' && same(Object.values(Q.BEAT_QUEST_SAVE_KEYS).sort(), ['mh_beat_quest_best_v1', 'mh_beat_quest_gear_book_v1', 'mh_beat_quest_gear_v1', 'mh_beat_quest_loadout_v1', 'mh_beat_quest_mats_v1', 'mh_beat_quest_party_v1', 'mh_beat_quest_rank_v1', 'mh_beat_quest_starter_v1', 'mh_beat_quest_ui_v1', 'mh_beat_quest_weapons_v1', 'mh_beat_quest_weekly_v1', 'mh_beat_quest_wield_sub_v1', 'mh_beat_quest_wield_v1']));
  { const io = mkIo({ [GK]: g0, [MK]: m0 }); const r = await Q.beatQuestSaveKeys(writes, io);
    ok('2つのキー: 全部書けたら true・両方が新しい値・印は消える', r === true && same(io.disk[GK], g1) && same(io.disk[MK], m1) && io.disk[TX] === null && io.log[0] === TX); }
  { const io = mkIo({ [GK]: g0, [MK]: m0 }, { fail: (k) => k === MK }); const r = await Q.beatQuestSaveKeys(writes, io);
    ok('2つのキー: 2つ目が書けなければ false・1つ目は前の値へ戻る(装備だけ消えてかけらが増えない、にならない)', r === false && same(io.disk[GK], g0) && same(io.disk[MK], m0) && io.disk[TX] === null); }
  { const io = mkIo({ [GK]: g0, [MK]: m0 }, { throwOn: MK }); const r = await Q.beatQuestSaveKeys(writes, io);
    ok('2つのキー: 書き込みが投げても false で戻る(外へ投げない)', r === false && same(io.disk[GK], g0) && same(io.disk[MK], m0)); }
  { const io = mkIo({ [GK]: g0, [MK]: m0 }, { fail: (k) => k === TX }); const r = await Q.beatQuestSaveKeys(writes, io);
    ok('2つのキー: 印が書けなければ何も書かない', r === false && same(io.disk[GK], g0) && same(io.disk[MK], m0)); }
  for (const at of [2, 3, 4]) { // 印を書いた後・1つ目の後・2つ目の後(印を消す前)で落ちる
    const io = mkIo({ [GK]: g0, [MK]: m0 }, { crashAt: at }); let threw = false; try { await Q.beatQuestSaveKeys(writes, io); } catch (_) { threw = true; }
    const io2 = mkIo(io.disk); const re = await Q.beatQuestSaveReplay(io2);
    ok(`途中で落ちる(${at}回目の書き込みの前): 次に読む時に印から書き切り、両方が新しい値になる`, !threw && re === true && same(io2.disk[GK], g1) && same(io2.disk[MK], m1) && io2.disk[TX] === null, `落ちた直後 ${same(io.disk[GK], g1) ? '装備 新' : '装備 前'}・${same(io.disk[MK], m1) ? 'かけら 新' : 'かけら 前'}`); }
  { const io = mkIo({ [GK]: g0, [MK]: m0 }, { crashAt: 1 }); await Q.beatQuestSaveKeys(writes, io); const io2 = mkIo(io.disk);
    ok('途中で落ちる(印を書く前): 何も変わらない・読む時も何もしない', (await Q.beatQuestSaveReplay(io2)) === false && same(io2.disk[GK], g0) && same(io2.disk[MK], m0)); }
  { const io = mkIo({ [GK]: g0 }); const r = await Q.beatQuestSaveKeys([[GK, g1, g0]], io);
    const io2 = mkIo({ [GK]: g0 }, { fail: () => true }); const r2 = await Q.beatQuestSaveKeys([[GK, g1, g0]], io2);
    ok('1つのキー: 印は使わない・書けなければ false', r === true && same(io.disk[GK], g1) && !(TX in io.disk) && r2 === false && same(io2.disk[GK], g0) && (await Q.beatQuestSaveKeys([], io)) === true); }
  { const bad = [null, 'x', [], { v: 2, set: { [GK]: g1 } }, { v: 1 }, { v: 1, set: [] }, { v: 1, set: 'x' }]; let all = true;
    for (const t of bad) { const io = mkIo({ [GK]: g0, [TX]: t }); if ((await Q.beatQuestSaveReplay(io)) !== false || !same(io.disk[GK], g0)) all = false; }
    const io = mkIo({ [GK]: g0, [TX]: { v: 1, set: { [GK]: g1, mh_save_other: { x: 1 }, mh_breeder_name: 'x' } } }); const r = await Q.beatQuestSaveReplay(io);
    ok('印の読み直し: 壊れた印・知らない版は何もしない・ビートクエストの外のキーは書かない', all && r === true && same(io.disk[GK], g1) && !('mh_save_other' in io.disk) && !('mh_breeder_name' in io.disk)); }
  { const io = mkIo({ [GK]: g0, [TX]: { v: 1, set: { [GK]: g1, [MK]: m1 } } }, { fail: (k) => k === MK }); const r = await Q.beatQuestSaveReplay(io);
    ok('印の読み直し: 書き切れなければ印を残す(次にもう一度)', r === false && io.disk[TX] && io.disk[TX].v === 1); }
  // 保存の窓口: 1つの失敗で後ろの更新を止めない・書けなかった更新は状態に入れない・読めていない時は既定値を書かない
  const S = U.slice(b, U.indexOf('const useBeatQuestStore'));
  ok('保存の窓口: 読む物(readAll)と書く物(BEAT_QUEST_SAVE_KEYS)が同じキー(足したキーを表に入れ忘れると、書かれないまま画面だけ進む)', same([...S.slice(S.indexOf('const readAll'), S.indexOf('return {')).matchAll(/(?:storeGet|beatGearStrictGet)\((BEAT_QUEST_[A-Z_]+_KEY)/g)].map((m) => m[1]).sort(), [...U.slice(a, b).match(/BEAT_QUEST_SAVE_KEYS = Object\.freeze\(\{([^}]*)\}/)[1].matchAll(/(BEAT_QUEST_[A-Z_]+_KEY)/g)].map((m) => m[1]).sort()));
  ok('保存の窓口: 更新は確定の部品を通し、書けなければ状態を変えない', /if \(!\(await beatQuestSaveKeys\(writes, io\)\)\) \{ (?:if \(gcPrev\) await BEAT_GEAR_COMMON\.restore\(gcPrev, gcAfter\); )?emit\(\); return false; \}\s*state = \{ \.\.\.state, \.\.\.patch \}/.test(S) && !/await storeSet\(/.test(S));
  ok('保存の窓口: 1つの失敗で列を止めない(update・load の列に catch がある)', (S.match(/\}\)\.catch\(\(\) => (false|\{\})\)/g) || []).length >= 2);
  ok('保存の窓口: 読めていない時は「読めた」にしない(既定のままの状態を保存へ書かない)', /try \{ state = await readAll\(\); loaded = true; \} catch/.test(S) && /if \(!loaded\) \{ state = await readAll\(\); loaded = true; \}/.test(S) && /await beatQuestSaveReplay\(io\);/.test(S));
  // 保存の検査はそのまま。装備の並べ替えと従来おすすめの基準を別々に見張る。
  const sc = Q.beatQuestItemScore;
  ok('強さの物差し: 強化・進化・刻印で上がる・レア度が先・知らない土台は −1', sc({ base: 'plain_sword', plus: 5 }) > sc({ base: 'plain_sword' }) && sc({ base: 'plain_sword', star: 2 }) > sc({ base: 'plain_sword' }) && sc({ base: 'plain_sword', insc: [{ id: 'atk', v: 10 }] }) > sc({ base: 'plain_sword' }) && sc({ base: 'combo_gauntlet' }) > sc({ base: 'plain_sword', plus: 10, star: 3, insc: [{ id: 'atk', v: 25 }] }) && sc({ base: 'nope' }) === -1 && sc(null) === -1);
  const sortFrom = G.indexOf('const bqgSorted ='), sortTo = G.indexOf('// 装備の詳細', sortFrom);
  if (sortFrom < 0 || sortTo <= sortFrom) throw Error('装備の並べ替えの本体がない');
  const sortItems = vm.runInContext(G.slice(sortFrom, sortTo) + '\nbqgSorted', vm.createContext({
    beatQuestItemPowerScore: Q.beatQuestItemPowerScore, beatQuestItemScore: Q.beatQuestItemScore,
    BEAT_QUEST_RARITY_RANK: Q.BEAT_QUEST_RARITY_RANK, BEAT_QUEST_GEAR_BY_ID: Q.BEAT_QUEST_GEAR_BY_ID, bqgRealRarity: Q.beatQuestItemRarityOf,
  }));
  const weak = { uid: 'rare', base: 'leather_vest', rarity: 'L', armorTier: 1 };
  const strong = { uid: 'strong', base: 'leather_vest', rarity: 'N', armorTier: 6 };
  const recent = { ...strong, uid: 'recent' }, stale = { ...strong, uid: 'stale' };
  ok('強さ: 同系の装備なら性能の高い方を先にする。レア度順では高レアが先',
    Q.beatQuestItemPowerScore(strong, true) > Q.beatQuestItemPowerScore(weak, true)
    && sortItems([strong, weak], 'power')[0] === strong && sortItems([weak, strong], 'power')[0] === strong
    && sortItems([weak, strong], 'rarity')[0] === weak && sortItems([weak, strong], 'new')[0] === strong);
  ok('強さ: 同じ性能とレア度の品は新しい方を先にする',
    sortItems([stale, recent], 'power')[0] === recent && sortItems([recent, stale], 'power')[0] === stale);
  ok('従来のおすすめは保存互換の評価を引き続き使う', /const scoreOf = beatQuestItemScore;/.test(T));
  { const gear = Q.beatQuestNormalizeGear({ items: [{ uid: 'p', base: 'plain_sword', plus: 3 }, { uid: 'q', base: 'plain_sword', insc: [{ id: 'atk', v: 20 }] }] });
    ok('おすすめで付ける: 刻印の強い物を選ぶ(前は刻印を見ていなかった)', Q.beatQuestAutoEquip({}, gear, 'Mocchi').Mocchi.weapon === 'q'); }
  ok('賭けの指輪の説明は、足し算の形(+15%)で書く', Q.BEAT_QUEST_GEAR_BASES.find((x) => x.id === 'gamble_ring').gain === '成績95%以上でダメージ +15%' && Q.BEAT_QUEST_GEAR_BASES.find((x) => x.id === 'gamble_ring').cost === '未満はダメージ −12%' && !/×1\.15'/.test(T.slice(T.indexOf('BEAT_QUEST_GEAR_BASES'), T.indexOf('BEAT_QUEST_GEAR_BY_ID'))));
  // 段3(ミハリ 12/14): 武器の3つは「読めない時は投げる」読み方で読み、投げたら書かない印(wok=false)。本物の storeGet と同じ「既定値を返す」形 + getItem が投げる localStorage で確かめる
{ const D = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
  const strict = D.slice(D.indexOf('const BEAT_GEAR_NONE'), D.indexOf('const beatGearStrictIo'));
  const line = (U.match(/    let wReadOk = true;[^\n]*\n    const \[wRaw, wieldRaw, subRaw\] = [^\n]*\n/) || [''])[0];
  ok('段3 読む: 武器の3つは beatGearStrictGet で読む', /beatGearStrictGet\(BEAT_QUEST_WEAPONS_KEY, null\)\.catch\(wFail\)/.test(line) && /beatGearStrictGet\(BEAT_QUEST_WIELD_KEY, null\)\.catch\(wFail\)/.test(line) && /beatGearStrictGet\(BEAT_QUEST_WIELD_SUB_KEY, null\)\.catch\(wFail\)/.test(line));
  const run = (lsBroken) => {
    const c2 = { BEAT_QUEST_WEAPONS_KEY: 'mh_beat_quest_weapons_v1', BEAT_QUEST_WIELD_KEY: 'mh_beat_quest_wield_v1', BEAT_QUEST_WIELD_SUB_KEY: 'mh_beat_quest_wield_sub_v1',
      window: { localStorage: { getItem: () => { if (lsBroken) throw new Error('読めない'); return null; } } },
      storeGet: async (k, def) => { try { const raw = c2.window.localStorage.getItem(k); return raw !== null ? JSON.parse(raw) : def; } catch (_) { return def; } } }; // 本物と同じく例外を出さない
    vm.createContext(c2);
    return vm.runInContext(`${strict}\n(async () => { ${line} return wReadOk; })()`, c2);
  };
  Promise.all([run(true), run(false)]).then(([broken, fine]) => {
    ok('段3 読む: localStorage が読めない端末では wok を下ろす(書かない)・無いだけなら書いてよい', broken === false && fine === true, `${broken}/${fine}`);
    console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
  });
}
})();
