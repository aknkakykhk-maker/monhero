#!/usr/bin/env node
// 公開前に試した記録を、公開した版で捨てる所(社長 r1226-150)を確かめる。画面は使わない。
//   node tools/mode/beat-quest-tried-drop-check.js
// 見ること: 公開した後の本体に、前の名前の書き残しが無い / 印が切・名前を置き換えていない・保存を止めている間は何も捨てない / 捨てるのは決めた24個だけ / 公開の後の記録・設定・ほかの遊びは1文字も変わらない /
//   途中で止まっても次で終わる・2回目は何もしない / 古いセーブを戻した時・前の版の窓が書き戻した時も、公開の後の記録が残る / 1行の知らせは、試した人の相棒選びの前だけ
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('assert/strict');
const ROOT = path.resolve(__dirname, '..', '..'), P = path.join(ROOT, 'monster-hero/src/parts');
const all = fs.readdirSync(P).filter((f) => f.endsWith('.jsx')).map((f) => fs.readFileSync(path.join(P, f), 'utf8')).join('\n');
const cut = (a, b) => { const i = all.indexOf(a), j = all.indexOf(b, i); assert(i >= 0 && j > i, a); return all.slice(i, j); };
const block = cut('const BEAT_QUEST_TRIED_NAMES', 'if (typeof window !== \'undefined\' && typeof document !== \'undefined\' && typeof setTimeout');
const NAMES = vm.runInNewContext(`${cut('const BEAT_QUEST_TRIED_NAMES', 'const beatQuestTriedKey')};BEAT_QUEST_TRIED_NAMES`);
const old = (n) => ['mh_beat', 'quest', n].join('_'), now = (n) => ['mh_beat', 'quest', 'open', n].join('_');
let ng = 0; const ok = (t, f) => { try { f(); console.log('OK ' + t); } catch (e) { ng++; console.log(`NG ${t} — ${String(e.message).split('\n').slice(0, 6).join(' ')}`); } };

// いま読み書きしているキー(本体の定義から読む)。renamed … kokai.py で置き換えた形
const live = (renamed) => { const defs = [...all.matchAll(/^const (BEAT_QUEST_[A-Z_]+_KEY) = '(mh_beat_quest_[a-z0-9_]+)';/gm)].map((m) => [m[1], m[2].replace('mh_beat_quest_open_', 'mh_beat_quest_')]);
  const f = (k) => { const n = k.slice('mh_beat_quest_'.length); return renamed && NAMES.includes(n) ? now(n) : k; };
  const bag = [.../const BEAT_QUEST_GEAR_BAG_KEYS = Object\.freeze\(\{([^}]*)\}/.exec(all)[1].matchAll(/(\w+): '([a-z0-9_]+)'/g)].map((m) => [m[1], f(m[2].replace('mh_beat_quest_open_', 'mh_beat_quest_'))]);
  return { defs: defs.map(([a, k]) => [a, f(k)]), bag }; };
const boot = (disk, { release = true, renamed = true, blocked = false, failAt = 0 } = {}) => {
  const L = live(renamed), save = cut('const BEAT_QUEST_SAVE_KEYS', '\n'); let n = 0;
  const ls = { getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), removeItem: (k) => { n += 1; if (failAt && n >= failAt) throw new Error('止まった'); delete disk[k]; }, setItem: () => { throw new Error('書いてはいけない'); } };
  const c = { window: { localStorage: ls }, isStorageWriteBlocked: () => blocked, JSON, Object, Array };
  vm.createContext(c); vm.runInContext(`const BEAT_QUEST_RELEASE = ${release};${L.defs.map(([a, k]) => `const ${a} = '${k}';`).join('')}const BEAT_QUEST_GEAR_BAG_KEYS = ${JSON.stringify({ ...Object.fromEntries(L.bag) })};${save}${block};this.Z = { drop: beatQuestTriedDrop, tell: beatQuestTriedTell, live: beatQuestLiveKeys };`, c); return c.Z; };
const J = JSON.stringify;
const OTHER = { mh_beat_quest_play_v1: '{"fx":"short"}', mh_beat_quest_wield_see_v1: '{"all":true}', mh_beat_quest_rank_v1: '{"best":1}', mh_beat_quest_preview_proto: '1', mh_beat_quest_party_v1: '{"old":1}', mh_beat_quest_gear_v1: '{}', mh_gear_common_v1: '{"items":[1]}', mh_masu_mons: '[1]', mh_rhythm_best_v1: '{}', mh_gold: '5', lmf_x: '1' };
const tried = () => Object.fromEntries(NAMES.map((n) => [old(n), n === 'story_v2' ? J({ v: 1, started: [1, 2], cleared: [1] }) : J({ before: n })]));
const opened = () => Object.fromEntries(NAMES.map((n) => [now(n), n === 'starter_v2' ? J({ v: 1, pick: 'Tiger' }) : J({ after: n })]));

ok('捨てる名前は24個で、重なりが無い', () => { assert.equal(NAMES.length, 24); assert.equal(new Set(NAMES).size, 24); });
ok('捨てる名前は、進みの記録の全部(残すと決めた物のほかに、残る記録が無い)', () => {
  const keep = ['play_v1', 'wield_see_v1', 'rank_v1', 'preview_proto', 'gear_v1', 'loadout_v1', 'gear_book_v1', 'mats_v1'];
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
ok('試した人: 伝えるまでは物語の控え1つだけ残り、相棒を決めたら無くなる。ほかの保存は同じ', () => { const d = { ...tried(), ...OTHER }, z = boot(d); assert.equal(z.tell(), true); assert.equal(z.drop(), 23); assert.deepEqual(d, { ...OTHER, [old('story_v2')]: tried()[old('story_v2')] }); assert.equal(z.tell(), true); assert.equal(z.drop(true), 1); assert.deepEqual(d, OTHER); assert.equal(z.tell(), false); assert.equal(z.drop(), 0); });
ok('もともと記録が無い人: 何も起きない・知らせない', () => { const d = { ...OTHER }, z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 0); assert.equal(z.drop(true), 0); assert.deepEqual(d, OTHER); });
ok('公開の後に始めた記録だけの人: 1文字も変わらない', () => { const d = { ...opened(), ...OTHER }, z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 0); assert.equal(z.drop(true), 0); assert.deepEqual(d, { ...opened(), ...OTHER }); });
ok('公開の後の記録がある所へ、古いセーブが戻った・前の版の窓が書き戻した時: 前の物だけ捨て、知らせない', () => { const d = { ...opened(), ...OTHER, ...tried() }, z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 24); assert.deepEqual(d, { ...opened(), ...OTHER }); });
ok('途中のどこで止まっても、公開の後の記録は同じで、次に開いた時に終わる', () => { for (let i = 1; i <= 24; i++) { const d = { ...opened(), ...tried() }; boot(d, { failAt: i }).drop(); for (const [k, v] of Object.entries(opened())) assert.equal(d[k], v); boot(d).drop(); assert.deepEqual(d, opened()); } });
ok('壊れた中身でも止まらない', () => { const d = Object.fromEntries(NAMES.map((n) => [old(n), '{'])), z = boot(d); assert.equal(z.tell(), false); assert.equal(z.drop(), 24); assert.deepEqual(d, {}); });
ok('保存を書かない(消すだけ)・頭の文字でまとめて消さない', () => { assert(!/setItem|storeSet|startsWith|Object\.keys\(/.test(block)); });
ok('捨てる関数を呼ぶのは、起動の後と、相棒を決めた時だけ', () => assert.equal((all.match(/beatQuestTriedDrop\(/g) || []).length, 2));
console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
