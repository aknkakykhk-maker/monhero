#!/usr/bin/env node
// 公開前に試した記録を、公開した版で捨てる所(社長 r1226-150)を確かめる。画面は使わない。
//   node tools/mode/beat-quest-tried-drop-check.js
// 見ること: 公開した後の本体に、前の名前の書き残しが無い / 印が切・名前を置き換えていない・保存を止めている間は何も捨てない / 捨てるのは決めた27個だけ・捨て終えたら専用の印を付けて二度と捨てない / 公開の後の記録・設定・ほかの遊びは1文字も変わらない /
//   途中で止まっても次で終わる・2回目は何もしない / 古いセーブを戻した時・前の版の窓が書き戻した時も、公開の後の記録が残る / 残すと決めた物(専用の音量など)は残る / 1行の知らせは、試した人の相棒選びの前だけ
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '..', '..'), P = path.join(ROOT, 'monster-hero/src/parts');
const all = fs.readdirSync(P).filter((f) => f.endsWith('.jsx')).map((f) => fs.readFileSync(path.join(P, f), 'utf8')).join('\n');
const cut = (a, b) => { const i = all.indexOf(a), j = all.indexOf(b, i); assert(i >= 0 && j > i, a); return all.slice(i, j); };
const block = cut('const BEAT_QUEST_TRIED_NAMES', 'if (typeof window !== \'undefined\' && typeof document !== \'undefined\' && typeof setTimeout');
const NAMES = vm.runInNewContext(`${cut('const BEAT_QUEST_TRIED_NAMES', 'const beatQuestTriedKey')};BEAT_QUEST_TRIED_NAMES`);
const old = (n) => ['mh_beat', 'quest', n].join('_'), DONE = ['mh_beat', 'quest', 'tried_drop_v1'].join('_'), MARK = { [DONE]: '{"v":1}' }, now = (n) => ['mh_beat', 'quest', 'open', n].join('_');
let ng = 0; const ok = (t, f) => { try { f(); console.log('OK ' + t); } catch (e) { ng++; console.log(`NG ${t} — ${String(e.message).split('\n').slice(0, 6).join(' ')}`); } };

// いま読み書きしているキー(本体の定義から読む)。renamed … kokai.py で置き換えた形
const live = (renamed) => { const defs = [...all.matchAll(/^const (BEAT_QUEST_[A-Z_]+_KEY) = '(mh_beat_quest_[a-z0-9_]+)';/gm)].filter((m) => m[2] !== DONE).map((m) => [m[1], m[2].replace('mh_beat_quest_open_', 'mh_beat_quest_')]);
  const f = (k) => { const n = k.slice('mh_beat_quest_'.length); return renamed && NAMES.includes(n) ? now(n) : k; };
  const bag = [.../const BEAT_QUEST_GEAR_BAG_KEYS = Object\.freeze\(\{([^}]*)\}/.exec(all)[1].matchAll(/(\w+): '([a-z0-9_]+)'/g)].map((m) => [m[1], f(m[2].replace('mh_beat_quest_open_', 'mh_beat_quest_'))]);
  return { defs: defs.map(([a, k]) => [a, f(k)]), bag }; };
const boot = (disk, { release = true, renamed = true, blocked = false, failAt = 0, markFails = false } = {}) => {
  const L = live(renamed), save = cut('const BEAT_QUEST_SAVE_KEYS', '\n'); let n = 0;
  const ls = { getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), removeItem: (k) => { n += 1; if (failAt && n >= failAt) throw new Error('止まった'); delete disk[k]; }, setItem: () => { throw new Error('書いてはいけない'); } };
  const c = { window: { localStorage: ls }, isStorageWriteBlocked: () => blocked, storeSet: (k, v) => { assert.equal(k, DONE, '専用の印のほかは書いてはいけない'); assert(!NAMES.some((n) => Object.hasOwn(disk, old(n))), '捨て終える前に印を付けた'); if (!markFails) disk[k] = JSON.stringify(v); }, JSON, Object, Array };
  vm.createContext(c); vm.runInContext(`const BEAT_QUEST_RELEASE = ${release};${L.defs.map(([a, k]) => `const ${a} = '${k}';`).join('')}const BEAT_QUEST_GEAR_BAG_KEYS = ${JSON.stringify({ ...Object.fromEntries(L.bag) })};${save}${block};this.Z = { drop: beatQuestTriedDrop, tell: beatQuestTriedTell, live: beatQuestLiveKeys };`, c); return c.Z; };
const J = JSON.stringify;
// 公開前の旧27件とは別に、新しい道具と同じ回の控えはどちらも残す。無限回廊とビートアタックの記録(公開の後に生まれた名前・受け取ったごほうびと送った順位の印)も残す。順位と隊を、最後に送った中身の控え(record_rank・visit_sent)も、公開の後に生まれた名前なので残す(遊んだ記録ではなく、無くてももう1度送るだけ)。
const OTHER = { mh_beat_quest_items_v1: '{"banana":2}', mh_beat_quest_open_item_run_v1: '{"seed":77}', mh_beat_quest_open_item_set_v1: '{"v":1,"charm":"hikari"}', mh_beat_quest_open_mugen_v1: '{"v":1,"best":12,"sent":12}', mh_beat_quest_open_attack_v1: '{"v":1,"best":345,"tier":2}', mh_beat_quest_play_v1: '{"fx":"short"}', mh_beat_quest_wear_see_v1: '{"v":1,"all":["head"]}', mh_beat_quest_wield_see_v1: '{"all":true}', mh_beat_quest_rank_v1: '{"best":1}', mh_beat_quest_record_rank_v1: '{"v":1,"season":"s"}', mh_beat_quest_visit_sent_v1: '{"v":1,"sum":"x"}', mh_beat_quest_volume_v1: '{"v":1,"own":true}', mh_beat_quest_preview_proto: '1', mh_beat_quest_party_v1: '{"old":1}', mh_beat_quest_gear_v1: '{}', mh_gear_common_v1: '{"items":[1]}', mh_masu_mons: '[1]', mh_rhythm_best_v1: '{}', mh_gold: '5', lmf_x: '1', lmf_beat_quest_guide_v1: '1' };
const tried = () => Object.fromEntries(NAMES.map((n) => [old(n), n === 'story_v2' ? J({ v: 1, started: [1, 2], cleared: [1] }) : J({ before: n })]));
const opened = () => Object.fromEntries(NAMES.map((n) => [now(n), n === 'starter_v2' ? J({ v: 1, pick: 'Tiger' }) : J({ after: n })]));

ok('捨てる名前は27個で、重なりが無い', () => { assert.equal(NAMES.length, 27); assert.equal(new Set(NAMES).size, 27); });
// 消す時に組み立てる名前が、本体がいま読み書きする名前と1つも重ならない(公開の後に足した記録は、名前に open_ が付くので当たらない)
ok('捨てる処理が消す名前は、いま本体にある名前と1つも重ならない', () => { const lit = new Set([...all.matchAll(/'(mh_beat_quest_[a-z0-9_]+)'/g)].map((m) => m[1])); assert(lit.has(now('mugen_v1')) && lit.has(now('attack_v1'))); assert.equal(NAMES.map(old).filter((k) => lit.has(k)).join(' '), ''); });
ok('捨てる名前は、進みの記録の全部(残すと決めた物のほかに、残る記録が無い)', () => {
  const keep = ['items_v1', 'item_run_v1', 'item_set_v1', 'play_v1', 'wield_see_v1', 'wear_see_v1', 'rank_v1', 'preview_proto', 'gear_v1', 'loadout_v1', 'gear_book_v1', 'mats_v1', 'volume_v1', 'tried_drop_v1', 'mugen_v1', 'attack_v1', 'record_rank_v1', 'visit_sent_v1'];
  for (const k of keep) assert(!NAMES.includes(k), k);
  const used = [...new Set([...all.matchAll(/'mh_beat_quest_(?:open_)?([a-z0-9_]+)'/g)].map((m) => m[1]))].filter((n) => !keep.includes(n));
  assert.deepEqual(used.sort(), [...NAMES].sort()); });
// 公開の前に切った枝が後から入ると、前の名前を直に書いた行が混ざり、そこへ書いた記録は次に開いた時に捨てられる。上の数え方は前と後の名前を同じ物として見るので、ここで分けて見る
const leftover = (src) => [...new Set(src.match(new RegExp(`mh_beat_quest_(?:${NAMES.join('|')})(?:_v1)?(?![A-Za-z0-9_])`, 'g')) || [])];
const released = /^const BEAT_QUEST_RELEASE = true;/m.test(all);
ok(`公開の印が真なら、本体に前の名前が1つも無い(いまは${released ? '真' : '切'})`, () => { if (released) assert.equal(leftover(all).join(' '), '');
  for (const n of NAMES) { assert.deepEqual(leftover(`'${old(n)}' '${now(n)}' mh_corrupt_${now(n)}_v1`), [old(n)]); assert.deepEqual(leftover(`mh_corrupt_${old(n)}_v1`), [`${old(n)}_v1`]); } });
ok('いま読み書きしているキーの一覧に、捨てる名前の相手が全部入っている(重なりの見張りに漏れが無い)', () => { const L = boot({}).live(); assert.equal(NAMES.filter((n) => !L.includes(now(n))).join(' '), ''); });
ok('印が切なら、何も捨てない・知らせない', () => { const d = { ...tried(), ...OTHER }, z = boot(d, { release: false }); assert.equal(z.drop(), 0); assert.equal(z.drop(true), 0); assert.equal(z.tell(), false); assert.deepEqual(d, { ...tried(), ...OTHER }); });
ok('名前を置き換えずに印だけ真にした時は、何も捨てない(遊んでいる記録を消さない)', () => { const d = { ...tried(), ...OTHER }, z = boot(d, { renamed: false }); assert.equal(z.drop(true), 0); assert.equal(z.tell(), false); assert.deepEqual(d, { ...tried(), ...OTHER }); });
ok('保存を止めている間は、何も捨てない', () => { const d = tried(), z = boot(d, { blocked: true }); assert.equal(z.drop(true), 0); assert.deepEqual(d, tried()); });
ok('試した人: 伝えるまでは物語の控え1つだけ残り、相棒を決めたら無くなる。ほかの保存は同じ', () => { const d = { ...tried(), ...OTHER }, z = boot(d); assert.equal(z.tell(), true); assert.equal(z.drop(), 26); assert.deepEqual(d, { ...OTHER, [old('story_v2')]: tried()[old('story_v2')] }); assert.equal(z.tell(), true); assert.equal(z.drop(true), 1); assert.deepEqual(d, { ...OTHER, ...MARK }); assert.equal(z.tell(), false); assert.equal(z.drop(), 0); });
ok('捨てるのは1回だけ: 印が付いた後は、公開の後の記録も、戻ってきた前の名前の物も、何度開いても同じ', () => { const d = { ...tried(), ...OTHER }; boot(d).drop(true); Object.assign(d, opened(), tried()); const was = { ...d }; for (let i = 0; i < 3; i++) { const z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 0); assert.equal(z.drop(true), 0); } assert.deepEqual(d, was); });
ok('印が書けなかった時も、捨てる物はもう無く、公開の後の記録は残る', () => { const d = { ...opened(), ...OTHER, ...tried() }; boot(d, { markFails: true }).drop(); assert.deepEqual(d, { ...opened(), ...OTHER }); boot(d).drop(); assert.deepEqual(d, { ...opened(), ...OTHER }); });
ok('もともと記録が無い人: 何も起きない・知らせない', () => { const d = { ...OTHER }, z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 0); assert.equal(z.drop(true), 0); assert.deepEqual(d, OTHER); });
// 持ち物の121個目から(gearMore)は、名前を増やさず、周回の記録 farm_v1 の中にある(39-beat-quest-farm.jsx の beatQuestGearSplit)
ok('袋に入りきらない品(gearMore): 前に試した周回の記録を捨てても、公開の後の品は残る。「最初からやり直す」では、袋と一緒に消える', () => { const more = J({ v: 1, shard: 5, owed: [], gearMore: [{ at: 120, it: { uid: 'bqa-x', base: 'wood_shield' } }] }), d = { ...opened(), [now('farm_v1')]: more, ...tried() }; boot(d).drop(); assert.equal(d[now('farm_v1')], more); assert(!Object.hasOwn(d, old('farm_v1')));
  const reset = vm.runInNewContext(`${cut('const BEAT_QUEST_RESET_KEYS', 'const beatQuestResetSave')};BEAT_QUEST_RESET_KEYS`); for (const n of ['bag_v2', 'bag_armor_v2', 'farm_v1']) assert(reset.includes(now(n)), n); assert(!/'mh_[a-z0-9_]*gear_?more/i.test(all)); });
ok('公開の後に始めた記録だけの人: 1文字も変わらない', () => { const d = { ...opened(), ...OTHER }, z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 0); assert.equal(z.drop(true), 0); assert.deepEqual(d, { ...opened(), ...OTHER }); });
ok('公開の後の記録がある所へ、古いセーブが戻った・前の版の窓が書き戻した時: 前の物だけ捨て、知らせない', () => { const d = { ...opened(), ...OTHER, ...tried() }, z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 27); assert.deepEqual(d, { ...opened(), ...OTHER, ...MARK }); });
ok('途中のどこで止まっても、公開の後の記録は同じで、次に開いた時に終わる', () => { for (let i = 1; i <= 27; i++) { const d = { ...opened(), ...tried() }; boot(d, { failAt: i }).drop(); for (const [k, v] of Object.entries(opened())) assert.equal(d[k], v); assert(!Object.hasOwn(d, DONE), '途中なのに印が付いた'); boot(d).drop(); assert.deepEqual(d, { ...opened(), ...MARK }); } });
ok('壊れた中身でも止まらない', () => { const d = Object.fromEntries(NAMES.map((n) => [old(n), '{'])), z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 27); assert.deepEqual(d, MARK); });
ok('書くのは専用の印1つだけ・頭の文字でまとめて消さない', () => { assert(!/setItem|startsWith|Object\.keys\(/.test(block)); assert.deepEqual(block.match(/storeSet\([^,]*,/g), ['storeSet(BEAT_QUEST_TRIED_DONE_KEY,']); });
ok('捨てる関数を呼ぶのは、起動の後と、相棒を決めた時だけ', () => assert.equal((all.match(/beatQuestTriedDrop\(/g) || []).length, 2));
console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
