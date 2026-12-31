#!/usr/bin/env node
// node tools/mode/beat-quest-wear-off-check.js
// 印が切なら本体に入らず、仮に読み込んで装備を一式渡しても画像・部品に触れず元の1枚を返す。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../../monster-hero');
const parts = path.join(root, 'src/parts');
const file = '39-beat-quest-wear.jsx';
const manifest = JSON.parse(fs.readFileSync(path.join(parts, 'parts.json'), 'utf8'));
assert(!manifest.parts.some(p => (p.file || p) === file), '撮影用の部品が配信対象に入っています');
const source = fs.readFileSync(path.join(parts, file), 'utf8');
const { on, wear, layers } = vm.runInNewContext(source + '\n({ on: BEAT_QUEST_WEAR_ON, wear: beatQuestWear, layers: beatQuestWearLayers })');
assert.equal(on, false);
const gear = new Proxy({}, { get() { assert.fail('切の間に装備を読んでいます'); } });
for (const [sp, name] of Object.entries({ Mocchi: 'mocchi.png', Tiger: 'tiger.PNG', Suezo: 'suezo.png' })) {
  const base = fs.readFileSync(path.join(root, 'images/monsters', name));
  const before = Buffer.from(base);
  const result = wear(sp, base, gear, gear);
  assert.equal(layers(sp, base, gear, gear), null);
  assert.equal(result, base);
  assert.deepEqual(result, before);
  console.log('OK', sp, '印が切なら元絵と全バイト一致・追加描画なし');
}
