// 防ぐ番の回復／待機と敵の攻撃を、同じ決着記録から「味方 → 敵」の順で表示する。
// 保存する記録が増えないこと、前の番と無関係な回復を拾わないことも確認する。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const file = path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-battle.jsx');
const text = fs.readFileSync(file, 'utf8'), start = text.indexOf('const beatQuestDefensePair ='), end = text.indexOf('\n};', start);
assert.ok(start >= 0 && end > start);
const pair = vm.runInNewContext(text.slice(start, end + 3) + '\nbeatQuestDefensePair;');
const members = [{ hp: 57, hpMax: 100 }, { hp: 80, hpMax: 100 }, { hp: 0, hpMax: 100 }];
const heal = { k: 'heal', tech: '癒しの調べ', sup: 'heal', i: 0, v: 25 };
const attack = { k: 'foe', pre: 'sup', h0: [85, 80, 0], p0: [60, 80, 0], vs: [28, 0, 0], v: 28 };
const battle = { members, log: [{ k: 'rest' }, heal, attack], over: 'lose' };
const before = JSON.stringify(battle), p = pair(battle);
assert.deepEqual(Array.from(p.lead.members, m => m.hp), [85, 80, 0]);
assert.deepEqual(p.lead.log.at(-1).h0, [60, 80, 0]); assert.deepEqual(p.lead.log.at(-1).h1, [85, 80, 0]);
assert.equal(p.lead.over, null); assert.equal(p.attack.over, 'lose');
assert.deepEqual(p.attack.log.at(-1).h0, [85, 80, 0]); assert.equal(p.attack.log.at(-1).p0, undefined);
assert.equal(p.attack.members, members); assert.equal(JSON.stringify(battle), before);
assert.equal(pair({ members, log: [heal, { ...attack, pre: '' }] }), null);
assert.equal(pair({ members, log: [heal, { ...attack, k: 'ally' }] }), null);
assert.equal(pair({ members, log: [heal] }), null); assert.equal(pair({ members, log: [] }), null);
const idle = { k: 'idle', v: 12, g: 10 };
assert.equal(pair({ members, log: [idle, { k: 'foe', pre: 'idle' }] }).lead.log.at(-1), idle);
assert.equal(pair({ members, log: [heal, { k: 'foe', pre: 'idle' }] }), null);
assert.equal(pair({ members, log: [idle, { k: 'foe', pre: 'sup' }] }), null);
const old = pair({ members, log: [heal, { k: 'foe', pre: 'sup' }] });
assert.equal(old.lead.members, members); assert.equal(old.lead.log.at(-1), heal);
console.log('OK 防ぐ番の表示順・回復前後・待機・前の番との切り分け・旧記録・記録無変更');
