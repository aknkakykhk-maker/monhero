#!/usr/bin/env node
// 体験版の形(BEAT_QUEST_TRIAL・社長 12/25 r1223-633〜642)を、動かして確かめる。ブラウザは使わない(数秒)。
//   ① ランキング: 公開の印を入れても、体験版の間は送らない・読みに行かない(通信の回数を数える)。抜け道(__mhBeatQuestFull)でも開かない
//   ② 番人の石・覚醒の魂: 公開の印を入れても渡さない。公開中の無限回廊が終わっても、保存の窓口を呼ばない
//   ③ 3体: 相棒を選ぶ画面は3体だけ。前に別の子を選んだ記録は、今までどおり読める
//   ④ 酒場は並びの入れ替えだけ・使える子のいない武器(弓)は落ちない・作れない・合体技の一覧は4つ
//   ⑤ ラッシュ・今週のボス・覚醒の押す側が断る ⑥ 本番へ引き継ぐ保存キーの名前が変わっていない ⑦ 終わりの文が、画面・ヘルプ・更新履歴で同じ
//   印を偽にすれば全部入りに戻る事も、同じ場面で見る。node tools/mode/beat-quest-trial-check.js
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8'), part = (n) => read(`monster-hero/src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert(i >= 0 && j > i, '見つからない: ' + a); return s.slice(i, j); }, plain = (x) => JSON.parse(JSON.stringify(x));
const quest = part('39-beat-quest'), turn = part('39-beat-quest-turn'), screen = part('80-screen-rhythm-quest'), starter = part('39-beat-quest-starter');
const ally = read('monster-hero/data/ally-monsters.js'), names = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
let n = 0; const ok = (name, fn) => Promise.resolve().then(fn).then(() => { n++; console.log('OK ' + name); }, (e) => { console.log('NG ' + name + ' — ' + String((e && e.message) || e).split('\n')[0]); process.exitCode = 1; });
assert(/^const BEAT_QUEST_TRIAL = (true|false);$/m.test(quest), '体験版の印の形が変わった');
const flag = (src, name, on) => { const re = new RegExp(`^const ${name} = (?:true|false);`, 'm'); assert(re.test(src), name); return src.replace(re, `const ${name} = ${on};`); };
const questAs = (release, trial) => flag(flag(quest, 'BEAT_QUEST_RELEASE', release), 'BEAT_QUEST_TRIAL', trial);

(async () => {
  // ①② 印の組み合わせごとに、通信と保存の窓口が呼ばれた回数を数える
  const net = async (release, trial, full = false) => {
    const calls = [], saves = []; const ctx = vm.createContext({ console, AbortController, setTimeout, clearTimeout, WeakSet, SUPABASE_URL: 'https://test.invalid', SB_HEADERS: {}, storeGet: async () => 'なまえ', masmonPvpSelf: async () => ({ owner: 'o', key: 'k' }), ...(full ? { __mhBeatQuestFull: true } : {}),
      fetch: async (url) => { calls.push(String(url)); return { ok: true, json: async () => [] }; }, BEAT_QUEST_STORE: { get: () => ({ rank: { week: W.v, bossId: 'golem', best: 900, sent: 0, party: ['Mocchi'] } }), update: async (f) => { saves.push(f); return true; } } }); const W = { v: '' };
    vm.runInContext([questAs(release, trial), cut(turn, 'const beatQuestAwakeMatsOn =', '\n'), 'const beatQuestEndlessKeeperOk = (l) => !!l;', cut(screen, 'const BEAT_QUEST_RANK_TIMEOUT_MS', '// 戦いを終えたとき(本体の onComplete から)'), cut(screen, 'const BEAT_QUEST_KEEPER_GOT', 'const BeatQuestKeeperNote'),
      'this.z={on:beatQuestRankOn,put:beatQuestRankPut,flush:beatQuestRankFlush,retry:beatQuestRankRetryOnce,get:beatQuestRankFetch,awake:beatQuestAwakeMatsOn,keeper:beatQuestEndlessKeeper,week:beatQuestWeekKey}'].join('\n'), ctx);
    const z = ctx.z; W.v = z.week(); await z.put({ kind: 'boss', score: 10, bossId: 'golem', party: ['Mocchi'] }); await z.flush(); await z.retry(); await z.get('boss', W.v); await z.get('depth', 'all'); await new Promise((r) => setTimeout(r, 0));
    const rank = calls.length; saves.length = 0; await z.keeper({ course: 'endless', cleared: 99 }); return { on: z.on(), rank, awake: z.awake(), keeper: saves.length };
  };
  const shut = { on: false, rank: 0, awake: false, keeper: 0 };
  await ok('公開の印を入れた体験版: ランキングの送信も読み込みも0回・番人の石を渡さない', async () => assert.deepEqual(await net(true, true), shut));
  await ok('公開の印を入れた体験版: 全部入りを見る抜け道でも開かない', async () => assert.deepEqual(await net(true, true, true), shut));
  await ok('公開の前: 体験版でも全部入りでも送らない・渡さない', async () => { assert.deepEqual(await net(false, true), shut); const f = await net(false, false); assert.deepEqual([f.on, f.awake, f.keeper], [false, false, 0]); });
  await ok('体験版の印を外した公開: 送信・読み込み・番人の石が動く(上の確かめが空振りでない)', async () => { const r = await net(true, false); assert(r.on && r.awake && r.rank >= 4 && r.keeper === 1, JSON.stringify(r)); });
  await ok('無限回廊の結果の1行も、同じ印で出し分ける', () => assert(/endless && typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn\(\) \? <BeatQuestKeeperNote/.test(part('80-screen-rhythm-dungeon'))));

  // ③〜⑤ 計算の側を、体験版と全部入りの2つで動かす
  const boot = (trial) => { const ctx = vm.createContext({ console });
    vm.runInContext([names.map((x) => `var ${x}='${x}';`).join('\n'), ally, read('monster-hero/data/assistant-masmon-techs.js'), questAs(true, trial), ...['39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-ex', '39-beat-quest-combo'].map(part),
      cut(starter, 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), cut(screen, 'const beatQuestWieldSpOf = ', 'const beatQuestWield = '), cut(screen, 'const beatQuestPartySwap = ', 'const useBeatQuestTavern = '), cut(part('39-beat-quest-ex-ui'), 'const beatQuestComboShown =', 'const BeatQuestComboList ='),
      'let ups=[];const BEAT_QUEST_STORE={update:async(f)=>{const r=f({party:{members:[]},mats:{}});ups.push(r);return !!r;},get:()=>({farmOk:true})};', cut(screen, 'const beatQuestAwakenMember = ', '// 限界突破(同じ土台').replace('beatQuestAwaken(', 'AWAKEN('), 'const AWAKEN=()=>({party:{},mats:{},aw:1}),beatQuestOpen=()=>true;', cut(part('39-beat-quest-rush-ui'), 'const BEAT_QUEST_RUSH_GO =', '// 景色:'),
      'BEAT_QUEST_RUSH_GO.open=(no)=>{ups.push(no);};const beatQuestStoryLoad=async()=>({cleared:[1,2,3]}),beatQuestStoryBossOf=()=>({}),getMasuColors=()=>[];',
      'this.z={offer:beatQuestStarterOffer,all:beatQuestStarterChoices,norm:beatQuestNormalizeStarter,mates:beatQuestStarterMatesOf,forms:beatQuestFarmForms,roll:beatQuestFarmRoll,lap:beatQuestLapRoll,rng:beatQuestRng,craft:beatQuestCraft,spots:BEAT_QUEST_FARM_SPOTS,move:beatQuestTavernMove,party:beatQuestNormalizeParty,shown:beatQuestComboShown,combos:BEAT_QUEST_COMBOS,awaken:beatQuestAwakenMember,rush:beatQuestRushBegin,ups,can:beatQuestArmCan}'].join('\n'), ctx); return ctx.z; };
  const T = boot(true), F = boot(false), TEAM = ['Mocchi', 'Tiger', 'Suezo'];
  await ok('相棒を選ぶ画面は3体だけ。全部入りは全部', () => { assert.deepEqual(plain(T.offer()), TEAM); assert.deepEqual(plain(F.offer()), plain(F.all())); assert(F.all().length >= 31); });
  await ok('前に別の子を選んだ記録も、体験版で読める(読めない扱いにしない)', () => { for (const pick of F.all()) assert.deepEqual(plain(T.norm({ v: 1, pick, joined: [] })), { v: 1, pick, joined: [] }); });
  await ok('だれを選んでも、残りの2体が仲間になる', () => { for (const sp of TEAM) assert.deepEqual([sp, ...plain(T.mates(sp))].sort(), TEAM.slice().sort()); });
  await ok('落ちる武器: 使える子のいない種類(弓)だけが出ない', () => {
    const all = plain(F.forms('', 10)), few = plain(T.forms('', 10)); assert.deepEqual(all.filter((f) => !few.includes(f)), ['bow']); for (const f of few) assert(TEAM.some((sp) => T.can(sp, f)), f);
    const rnd = T.rng(77), got = new Set(); for (const no of [1, 4, 7, 10]) assert(!plain(T.forms('', no)).includes('bow')); for (const s of Object.keys(T.spots)) assert(T.forms(s, 1).length && !plain(T.forms(s, 1)).includes('bow'));
    for (let i = 0; i < 4000; i++) for (const w of [...T.roll({ kind: 'boss', no: 1 + (i % 10) }, rnd).arms, ...T.lap({ kind: 'boss', no: 1 + (i % 10), mul: 3 }, rnd).arms]) got.add(w.form); assert(!got.has('bow') && got.size === few.length, [...got].join());
  });
  const rich = { armOk: true, farmOk: true, mats: { shard: 9999 }, arms: { v: 1, items: [], keep: [] }, farm: { shard: 9999, bagUsed: 0, mats: Object.fromEntries(['grass', 'note', 'straw', 'vane', 'stone', 'skin', 'rock'].map((k) => [k, 999])) } };
  await ok('弓は作れない(全部入りでは作れる)。ほかの種類は作れる', () => { assert.equal(T.craft(rich, 'bow', 'N', 'x'), null); assert(F.craft(rich, 'bow', 'N', 'x')); for (const f of T.forms('', 10)) assert(T.craft(rich, f, 'N', 'x'), f); });
  const S = (z) => ({ starter: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, party: z.party({ members: TEAM.map((sp, i) => ({ sp, exp: 100 + i })) }), wok: true, tavern: null, tavernBroken: false, wield: {}, wsub: {}, weapons: { v: 1, items: [] }, loadout: {} }), story = { cleared: [1, 2, 3] };
  await ok('酒場: 3体の並びは入れ替わる(経験値はその子のまま)', () => { const r = T.move(S(T), story, [], 0, 'Suezo', 'Mocchi'); assert.deepEqual(plain(r.party.members.map((m) => [m.sp, m.exp])), [['Suezo', 102], ['Tiger', 101], ['Mocchi', 100]]); });
  await ok('酒場: 隊の外の子・戦利品の武器からの仲間入りは断る(全部入りでは入る)', () => { const own = [{ sp: 'Golem', from: 'i1' }]; assert.equal(T.move(S(T), story, own, 0, 'm:i1', 'Mocchi'), null); assert(F.move(S(F), story, own, 0, 'm:i1', 'Mocchi')); assert.equal(T.move(S(T), story, own, 0, 'Suezo', 'Mocchi', { uid: 'w', sp: 'Suezo' }), null); });
  await ok('合体技の一覧: 3体で出せる d01・d02・d05・t01 だけ', () => { assert.deepEqual(plain(T.shown().map((c) => c.id)).sort(), ['d01', 'd02', 'd05', 't01']); assert.equal(F.shown().length, F.combos.length); });
  await ok('覚醒・ラッシュ: 押す側も断る(全部入りでは動く)', async () => { assert.equal(await T.awaken('Mocchi'), false); assert.equal(await T.rush(1), false); assert(T.ups.every((x) => !x)); assert.equal(await F.awaken('Mocchi'), true); assert.equal(await F.rush(1), true); });
  await ok('今週のボス: 始める関数の頭で断る', () => assert(/const beatQuestTurnBegin = \(tier, ch = 1\) => BEAT_QUEST_STORE\.update\(\(s\) => \{\n  if \(beatQuestTrialForm\(\)\) return null;/.test(screen)));

  // ⑥ 引き継ぐ物の保存キー。名前が変わると、本番で持ち物が消えて見える
  const every = fs.readdirSync(path.join(ROOT, 'monster-hero/src/parts')).filter((f) => /beat-quest|rhythm-(quest|dungeon)|beat-gear/.test(f)).map((f) => read('monster-hero/src/parts/' + f)).join('\n');
  await ok('本番へ引き継ぐ物の保存キーの名前が今のまま(資料にも書いてある)', () => { const doc = read('docs/spec/BEAT_QUEST_TRIAL.md'); for (const k of ['mh_beat_quest_open_weapons_v3', 'mh_beat_quest_open_farm_v1', 'mh_beat_quest_open_combo_v1']) { assert(every.includes(`'${k}'`), k); assert(doc.includes(k), '資料に無い ' + k); } const bag = [...new Set(every.match(/mh_beat_quest_(?:open_)?bag_(?:[a-z_]+_)?v2/g) || [])]; assert(bag.length >= 1, '装備の袋'); for (const k of bag) assert(doc.includes(k), '資料に無い ' + k); });
  await ok('体験版の間は、体験版だけの保存キーを作らない', () => assert(!/mh_beat_quest_trial/.test(every)));
  // ⑦ 引き継ぎの文は1つ。ヘルプと更新履歴も同じ文
  await ok('引き継ぎの文が、画面・ヘルプ・更新履歴で同じ', () => { const e = vm.runInNewContext(cut(quest, 'const BEAT_QUEST_TRIAL_END', ';\n').replace('const BEAT_QUEST_TRIAL_END =', '') ); assert(e.carry); for (const f of ['help', 'changelog']) assert(read(`monster-hero/data/${f}.js`).includes(e.carry), f); });
  console.log(process.exitCode ? 'NG があります' : `全部OK(${n}件)`);
})();
