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
const ctx = { console, BEAT_QUEST_ARMS_KEY: 'mh_beat_quest_open_weapons_v3', BEAT_QUEST_ARM_WIELD_KEY: 'mh_beat_quest_open_wield_v3', BEAT_QUEST_COMBO_KEY: 'mh_beat_quest_open_combo_v1', BEAT_QUEST_FARM_KEY: 'mh_beat_quest_open_farm_v1', BEAT_QUEST_STORY_EQUIP_KEY: 'mh_beat_quest_open_story_equip_v1', BEAT_QUEST_STARTER_KEY: 'mh_beat_quest_open_starter_v2', BEAT_QUEST_PARTY_KEY: 'mh_beat_quest_open_party_v2', BEAT_QUEST_BEST_KEY: 'mh_beat_quest_open_best_v2', BEAT_QUEST_RANK_KEY: 'mh_beat_quest_rank_v1', BEAT_QUEST_WEAPONS_KEY: 'mh_beat_quest_open_weapons_v2', BEAT_QUEST_WIELD_KEY: 'mh_beat_quest_open_wield_v2', BEAT_QUEST_WIELD_SUB_KEY: 'mh_beat_quest_open_wield_sub_v2' };
vm.createContext(ctx);
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${T}\n${U.slice(a, b)}\nthis.Q={BEAT_QUEST_TX_KEY,BEAT_QUEST_SAVE_KEYS,beatQuestSaveKeys,beatQuestSaveReplay,BEAT_QUEST_GEAR_KEY,BEAT_QUEST_MATS_KEY,BEAT_QUEST_LOADOUT_KEY,beatQuestItemScore,beatQuestAutoEquip,beatQuestNormalizeGear,BEAT_QUEST_GEAR_BASES};`, ctx);
// 2つのキーの確定の試しは、表にある2つ(隊・自己ベスト)で回す(12/17 から装備の4つは専用の袋へ書き、この表には無い)
const Q = ctx.Q, TX = Q.BEAT_QUEST_TX_KEY, GK = Q.BEAT_QUEST_PARTY_KEY || ctx.BEAT_QUEST_PARTY_KEY, MK = ctx.BEAT_QUEST_BEST_KEY, LK = Q.BEAT_QUEST_LOADOUT_KEY;
// にせの保存。fail(key, 何回目の書き込みか) が真なら書けない。crashAt 回目の書き込みの前で落ちる(投げる)
const mkIo = (init = {}, { fail = () => false, crashAt = 0, throwOn = '' } = {}) => {
  const disk = JSON.parse(JSON.stringify(init)); let n = 0; const log = [];
  return { disk, log, get: async (k, d) => (k in disk && disk[k] !== null ? JSON.parse(JSON.stringify(disk[k])) : d),
    set: async (k, v) => { n++; if (crashAt && n >= crashAt) throw new Error('crash'); if (k === throwOn) throw new Error('boom'); if (fail(k, n)) return false; disk[k] = JSON.parse(JSON.stringify(v)); log.push(k); return true; } };
};
const g0 = { items: [{ uid: 'a', base: 'plain_sword' }, { uid: 'b', base: 'plain_charm' }] }, g1 = { items: [{ uid: 'a', base: 'plain_sword' }] }, m0 = { shard: 5 }, m1 = { shard: 7 };
const writes = [[GK, g1, g0], [MK, m1, m0]], same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
(async () => {
  ok('保存のキー: 新しい印は mh_beat_quest_open_tx_v2・進みのキーは _v2(12/17 全員1から)・装備の4つは専用の袋へ書くので表に無い・ランキング用の記録は _v1 のまま', TX === 'mh_beat_quest_open_tx_v2' && same(Object.values(Q.BEAT_QUEST_SAVE_KEYS).sort(), ['mh_beat_quest_open_best_v2', 'mh_beat_quest_open_party_v2', 'mh_beat_quest_rank_v1', 'mh_beat_quest_open_starter_v2', 'mh_beat_quest_open_story_equip_v1', 'mh_beat_quest_open_tavern_v2', 'mh_beat_quest_open_train_daily_v1', 'mh_beat_quest_open_ui_v2', 'mh_beat_quest_open_weapons_v2', 'mh_beat_quest_open_weekly_v2', 'mh_beat_quest_open_wield_sub_v2', 'mh_beat_quest_open_wield_v2', 'mh_beat_quest_open_weapons_v3', 'mh_beat_quest_open_wield_v3', 'mh_beat_quest_open_combo_v1', 'mh_beat_quest_open_farm_v1', 'mh_beat_quest_open_story_v2'].sort()));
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
  ok('保存の窓口: 読む物(readAll)と書く物(BEAT_QUEST_SAVE_KEYS)が同じキー(足したキーを表に入れ忘れると、書かれないまま画面だけ進む)', same([...S.slice(S.indexOf('const readAll'), S.indexOf('return {')).matchAll(/(?:storeGet|beatGearStrictGet|beatGearArmorStrictGet|beatQuestEntryGet|beatQuestTrainDailyRead|beatQuestReadStoryEquipRaw)\((BEAT_QUEST_[A-Z_]+_KEY)/g)].map((m) => m[1]).sort(), [...U.slice(a, b).match(/BEAT_QUEST_SAVE_KEYS = Object\.freeze\(\{(.*)\}\);/)[1].matchAll(/(BEAT_QUEST_[A-Z_]+_KEY)/g)].map((m) => m[1]).sort()));
  // 12/18 酒場(#10160): 酒場の名簿は「壊れていたら投げる」読み方、最初の相棒と隊は「取れなければ再読込」の読み方で読む(既定値で上書きしない)
  { const R = S.slice(S.indexOf('const readAll'), S.indexOf('return {'));
    ok('保存の窓口: 酒場の名簿は beatGearArmorStrictGet・最初の相棒と隊は beatQuestEntryGet で読む(読めない時に空の名簿・相棒選びからにしない)', /beatGearArmorStrictGet\(BEAT_QUEST_TAVERN_KEY\)/.test(R) && /beatQuestEntryGet\(BEAT_QUEST_STARTER_KEY\)/.test(R) && /beatQuestEntryGet\(BEAT_QUEST_PARTY_KEY\)/.test(R) && /catch \(err\) \{ if \(tavernRecovered\) throw err; tavernBroken=true; \}/.test(R)); }
  ok('保存の窓口: 更新は確定の部品を通し、書けなければ状態を変えない', /if \(!\(await saveKeys\(writes, io, bagMove\)\)\) \{ emit\(\); return false; \}\s*state = \{ \.\.\.state, \.\.\.patch \}/.test(S) && /const saveKeys = async \(writes, io, bagMove\) => \{.*ok = await beatQuestSaveKeys\(writes, io, bagMove\); return ok;/.test(S) && !/await storeSet\(/.test(S));
  ok('保存の窓口: 1つの失敗で列を止めない(update・load の列に catch がある)', /beatQuestAlone\(refresh\)\)\.catch\(\(\) => \{ if \(state\.entryRead === 'reading'\)/.test(S) && /chain = chain\.then\(\(\) => beatQuestAlone\(async \(\) => \{/.test(S) && /\}\)\)\.catch\(\(\) => false\);\s*return chain;/.test(S));
  ok('保存の窓口: 読めていない時は「読めた」にしない(既定のままの状態を保存へ書かない)', /try \{ state = await readAll\(\); loaded = true; \} catch/.test(S) && /if \(!loaded\) \{ state = await readAll\(\); loaded = true; \}/.test(S) && /await beatQuestSaveReplay\(io\);/.test(S));
  // 強さの物差し(並べ替えの「強さ」と「おすすめで付ける」は同じ beatQuestItemScore)
  const sc = Q.beatQuestItemScore;
  ok('強さの物差し: 強化・進化・刻印で上がる・レア度が先・知らない土台は −1', sc({ base: 'plain_sword', plus: 5 }) > sc({ base: 'plain_sword' }) && sc({ base: 'plain_sword', star: 2 }) > sc({ base: 'plain_sword' }) && sc({ base: 'plain_sword', insc: [{ id: 'atk', v: 10 }] }) > sc({ base: 'plain_sword' }) && sc({ base: 'combo_gauntlet' }) > sc({ base: 'plain_sword', plus: 10, star: 3, insc: [{ id: 'atk', v: 25 }] }) && sc({ base: 'nope' }) === -1 && sc(null) === -1);
  ok('強さの物差し: 並べ替えとおすすめが同じ関数を使う', /v: sort === 'new' \? 0 : beatQuestItemScore\(it\) \}\)\);/.test(G) && /sort === 'power'\) list\.sort\(\(x, y\) => y\.v - x\.v \|\| y\.i - x\.i\)/.test(G) && /const scoreOf = beatQuestItemScore;/.test(T));
  { const gear = Q.beatQuestNormalizeGear({ items: [{ uid: 'p', base: 'plain_sword', plus: 3 }, { uid: 'q', base: 'plain_sword', insc: [{ id: 'atk', v: 20 }] }] });
    ok('おすすめで付ける: 刻印の強い物を選ぶ(前は刻印を見ていなかった)', Q.beatQuestAutoEquip({}, gear, 'Mocchi').Mocchi.weapon === 'q'); }
  ok('賭けの指輪の説明は、足し算の形(+15%)で書く', Q.BEAT_QUEST_GEAR_BASES.find((x) => x.id === 'gamble_ring').gain === '成績95%以上：ダメージ +15%' && Q.BEAT_QUEST_GEAR_BASES.find((x) => x.id === 'gamble_ring').cost === '95%未満：ダメージ −12%' && !/×1\.15'/.test(T.slice(T.indexOf('BEAT_QUEST_GEAR_BASES'), T.indexOf('BEAT_QUEST_GEAR_BY_ID'))));
  // 段3(ミハリ 12/14): 武器の3つは「読めない時は投げる」読み方で読み、投げたら書かない印(wok=false)。本物の storeGet と同じ「既定値を返す」形 + getItem が投げる localStorage で確かめる
{ const D = read('monster-hero/src/parts/80-screen-rhythm-dungeon.jsx');
  const strict = D.slice(D.indexOf('const BEAT_GEAR_NONE'), D.indexOf('const beatGearStrictIo'));
  const line = (U.match(/    let wReadOk = true;[^\n]*\n    const \[wRaw, wieldRaw, subRaw\] = [^\n]*\n/) || [''])[0];
  ok('段3 読む: 武器の3つは beatGearStrictGet で読む', /beatGearStrictGet\(BEAT_QUEST_WEAPONS_KEY, null\)\.catch\(wFail\)/.test(line) && /beatGearStrictGet\(BEAT_QUEST_WIELD_KEY, null\)\.catch\(wFail\)/.test(line) && /beatGearStrictGet\(BEAT_QUEST_WIELD_SUB_KEY, null\)\.catch\(wFail\)/.test(line));
  const run = (lsBroken) => {
    const c2 = { BEAT_QUEST_WEAPONS_KEY: 'mh_beat_quest_open_weapons_v2', BEAT_QUEST_WIELD_KEY: 'mh_beat_quest_open_wield_v2', BEAT_QUEST_WIELD_SUB_KEY: 'mh_beat_quest_open_wield_sub_v2',
      window: { localStorage: { getItem: () => { if (lsBroken) throw new Error('読めない'); return null; } } },
      storeGet: async (k, def) => { try { const raw = c2.window.localStorage.getItem(k); return raw !== null ? JSON.parse(raw) : def; } catch (_) { return def; } } }; // 本物と同じく例外を出さない
    vm.createContext(c2);
    return vm.runInContext(`${strict}\n(async () => { ${line} return wReadOk; })()`, c2);
  };
  Promise.all([run(true), run(false)]).then(([broken, fine]) => {
    ok('段3 読む: localStorage が読めない端末では wok を下ろす(書かない)・無いだけなら書いてよい', broken === false && fine === true, `${broken}/${fine}`);
    // 12/17 体験版の再開・全員1から(社長「みんな最初からで1からのスタート」「ダンジョンの共通の装備はビークエでは使わせない」)
    { const P = 'monster-hero/src/parts/', all = fs.readdirSync(path.join(ROOT, P)).filter((f) => f.endsWith('.jsx')).map((f) => read(P + f)).join('\n');
      const D = read(P + '80-screen-rhythm-dungeon.jsx'), GU = read(P + '39-beat-quest-gear-ui.jsx');
      const PRE = Q.BEAT_QUEST_SAVE_KEYS.party.replace(/party_v2$/, ''); // 公開の後は mh_beat_quest_open_(kokai.py が替える)
      const prog = ['party', 'best', 'story', 'tutorial', 'starter', 'weapons', 'wield', 'wield_sub', 'ui', 'weekly', 'tx'];
      ok('全員1から: 進みのキー11個は _v2 で定義し、_v1 の名前を本体が書かない', prog.every((k) => all.includes(`'${PRE}${k}_v2'`) && !all.includes(`'mh_beat_quest_${k}_v1'`)), prog.filter((k) => !all.includes(`'${PRE}${k}_v2'`)).join(' '));
      ok('全員1から: ランキングの控えは mh_beat_quest_rank_v1 のまま(送信・点の式は変えない)', /const BEAT_QUEST_RANK_KEY = 'mh_beat_quest_rank_v1';/.test(U));
      ok('全員1から: 装備は専用の袋(共通の袋と同じ形・別のキー・写しをしない)', /let BEAT_QUEST_GEAR_BAG = beatGearMakeBag\(BEAT_QUEST_GEAR_BAG_KEYS, true\);/.test(D) && /BEAT_QUEST_GEAR_BAG\.retire\(\);[\s\S]*?BEAT_QUEST_GEAR_BAG = beatGearMakeBag\(BEAT_QUEST_GEAR_BAG_KEYS, true\);/.test(read(P + '39-beat-quest-slots.jsx')) && /const BEAT_QUEST_GEAR_BAG_KEYS = Object\.freeze\(/.test(D) && /const BEAT_GEAR_COMMON = beatGearMakeBag\(\{ gear: BEAT_GEAR_COMMON_KEY, loadout: BEAT_GEAR_COMMON_LOADOUT_KEY, codex: BEAT_GEAR_COMMON_CODEX_KEY \}, false\)/.test(D)
        && /gear: 'mh_beat_quest_open_bag_v2', loadout: 'mh_beat_quest_open_bag_loadout_v2', codex: 'mh_beat_quest_open_bag_book_v2', armor: BEAT_QUEST_ARMOR_META_KEY \}/.test(D) && /if \(own\) \{ c = \(await readCommon\(\)\)\.state; return c; \}/.test(D));
      ok('全員1から: ビートクエストの画面・戦い・装備の画面は共通の袋(BEAT_GEAR_COMMON)を読まない・書かない', !/BEAT_GEAR_COMMON\b/.test(U.replace(/^\s*\/\/.*$/gm, '')) && !/BEAT_GEAR_COMMON\b/.test(GU.replace(/^\s*\/\/.*$/gm, '')));
      ok('全員1から: 前の装備のキー(_gear_v1・_loadout_v1・_gear_book_v1・_mats_v1)を画面の窓口が読まない・書かない', !/storeGet\(BEAT_QUEST_(GEAR|LOADOUT|CODEX|MATS)_KEY/.test(U) && !/(gear|loadout|codex|mats): BEAT_QUEST_(GEAR|LOADOUT|CODEX|MATS)_KEY/.test(U));
      ok('全員1から: 袋が読めない時は「読めた」にしない(前のキーへ戻らない)・袋が無いのに装備を書かない', /throw new Error\('beat quest bag unreadable'\)/.test(U) && /if \(!common && GC_FIELDS\.some\(\(f\) => f in patch\)\) \{ emit\(\); return false; \}/.test(U));
      ok('全員1から: 一度きりの写しをしない(前のキーを新しいキーへ写す処理が無い)', !/mh_beat_quest_[a-z_]+_v1['"][^\n]*_v2/.test(all)); }
    console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
  });
}
})();
