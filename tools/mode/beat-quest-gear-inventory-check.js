#!/usr/bin/env node
// 2種類の袋を1つの画面で絞り込んでページに分ける。ゲームの持ち物や保存には書かない。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const s = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/39-beat-quest-gear-ui.jsx'), 'utf8');
const a = s.indexOf('const BQG_W_RANK'), b = s.indexOf('// 専用武器の札', a);
assert(a >= 0 && b > a);
const { BQG_INV_PAGE, bqgInventoryPageOf: page, bqgInventoryWeaponHit: hit, bqgWeaponsInventorySort: sort } = vm.runInNewContext(
  s.slice(a, b) + '\n;({ BQG_INV_PAGE, bqgInventoryPageOf, bqgInventoryWeaponHit, bqgWeaponsInventorySort })',
  { bqgAdventureWeaponFx: (w) => w.fixtureFx || {} },
);
const ws = Array.from({length: 517}, (_, i) => ({ uid: 'w' + i }));
const gs = Array.from({length: 483}, (_, i) => ({ uid: 'g' + i }));
let flattened = [];
for (let p = 0; p < 21; p++) {
  const r = page(p, ws, gs);
  assert.equal(r.count, 1000);
  assert.equal(r.pages, 21);
  assert(r.showG.length + r.showW.length <= BQG_INV_PAGE);
  flattened.push(...r.showW, ...r.showG);
}
assert.equal(flattened.length, 1000);
assert.deepEqual(flattened.map((x) => x.uid), [...ws,...gs].map((x) => x.uid));
assert.equal(page(-1, [], []).page, 0);
assert.equal(page(100, ws, gs).page, 20);
assert.equal(page(10, ws, gs).showW.length, 37);
assert.equal(page(10, ws, gs).showG.length, 11);
const old = { uid:'a', form:'sword', sp:'Mocchi', rarity:'R', plus:0, fixtureFx:{atkFlat:18,atk:0.08} };
const mid = { uid:'b', form:'staff', sp:'Pixie', rarity:'U', plus:3, fixtureFx:{atkFlat:68,atk:0.06}, insc:[{id:'atk'}] };
const fresh = { uid:'c', form:'sword', sp:'Tiger', rarity:'N', plus:0, fixtureFx:{atkFlat:6,atk:0.04}, lock:true };
const items = [old,mid,fresh];
const ids = (x) => [...x].map(w=>w.uid).join('');
assert.equal(ids(sort(items,'new')), 'cba');
assert.equal(ids(sort(items,'rarity')), 'abc');
assert.equal(ids(sort(items,'power')), 'bac');
assert.equal(ids(items), 'abc');
const base={rar:[],insc:[],free:false,fresh:false,open:false,form:'',bearer:''};
const select=(f,worn=new Set())=>ids(items.filter((w)=>hit({...base,...f},w,worn)));
assert.equal(select({ form:'sword' }), 'ac');
assert.equal(select({ form:'sword', bearer:'Tiger' }), 'c');
assert.equal(select({ form:'sword', bearer:'Pixie' }), '');
assert.equal(select({ bearer:'Pixie', rar:['U'], insc:['atk'] }), 'b');
assert.equal(select({ free:true, open:true },new Set(['a'])), 'b');
assert.equal(select({ fresh:true }), '');
console.log('OK 1,000品を48件ずつ、欠け・重複なし。並べ替え3方式、武器種・持ち主・既存条件の組み合わせ');
