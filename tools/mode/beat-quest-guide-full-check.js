#!/usr/bin/env node
// ビートクエストの、本公開で開く遊びの案内(39-beat-quest-guide-full.jsx・r1226-855)を見張る。ブラウザなし・1秒。
//   node tools/mode/beat-quest-guide-full-check.js
//   体験版の形では1つも出ない / 今までの案内と id が重ならない / 指す物がコードにある / 文が短い / 使わない言葉が無い / 遊び方の3項目も体験版では出ない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), P = path.resolve(__dirname, '../../monster-hero/src/parts');
const read = (f) => fs.readFileSync(path.join(P, f), 'utf8'), full = read('39-beat-quest-guide-full.jsx'), guide = read('39-beat-quest-guide.jsx'), howto = read('39-beat-quest-howto.jsx');
let ng = 0; const ok = (n, c, d = '') => { if (!c) ng++; console.log(`${c ? 'OK' : 'NG'} ${n}${!c && d ? `: ${d}` : ''}`); };
const q = read('39-beat-quest.jsx'), aw = /const BEAT_QUEST_AWAKE = (Object\.freeze\(\{[\s\S]*?\n\}\));/.exec(q)[1];
const c = vm.createContext({ trial: true }); vm.runInContext(`const BEAT_QUEST_AWAKE = ${aw}; const BEAT_QUEST_BOSS_ROUNDS = 4; const BEAT_QUEST_TUTORIAL_STEPS = [{ id: 'x' }]; const beatQuestTrialForm = () => trial;\n${full}\nglobalThis.out = { steps: BEAT_QUEST_GUIDE_FULL_STEPS, get: beatQuestGuideSteps, base: BEAT_QUEST_TUTORIAL_STEPS };`, c);
const { steps, get, base } = c.out, text = (s) => (typeof s.t === 'function' ? s.t({}) : s.t);
ok('体験版の形では、今までの案内だけ(同じ物を返す)', get() === base); c.trial = false; ok('本公開の形では、今までの案内の後ろに足す', get().length === steps.length + 1 && get()[0] === base[0]);
const old = new Set([...guide.matchAll(/^ {2}\{ id: '([^']+)'/gm)].map((m) => m[1])), ids = steps.map((s) => s.id);
ok('id が重ならず、保存できる形', new Set(ids).size === ids.length && ids.every((id) => !old.has(id) && /^[a-z0-9-]{1,24}$/.test(id)), ids.filter((id) => old.has(id)).join());
ok('どれも、押すか読むかのどちらか1つ', steps.every((s) => !!s.tap !== !!s.read));
const src = fs.readdirSync(P).filter((f) => /^(39-beat-quest|80-screen-rhythm-quest)/.test(f) && f !== '39-beat-quest-guide-full.jsx').map(read).join('\n');
const miss = steps.flatMap((s) => [...s.sel.matchAll(/\[(data-[a-z-]+)|\.(mhbq-[a-z-]+)/g)].map((m) => m[1] || m[2]).filter((k) => !src.includes(k)).map((k) => `${s.id} ${k}`)); ok('指す物が画面の側にある', !miss.length, miss.join(' / '));
ok('文は45字まで・1つの切れ目は12字まで', steps.every((s) => text(s).replace(/\|/g, '').length <= 45 && text(s).split('|').every((w) => w.length <= 12)), steps.filter((s) => text(s).replace(/\|/g, '').length > 45 || text(s).split('|').some((w) => w.length > 12)).map((s) => s.id).join());
ok('使わない言葉(札・子)が無い', steps.every((s) => !/札|子/.test(text(s))));
ok('案内の見回りは、どちらも今の形の表を使う', (guide.match(/beatQuestGuideSteps\(\)/g) || []).length === 2);
ok('遊び方の足した項目は、体験版では出さない', (howto.match(/full: true/g) || []).length === 3 && howto.includes("v.id === 'weekly' || v.id === 'awake' ? weeklyOn : !v.full || !beatQuestTrialForm()"));
process.exit(ng ? 1 : 0);
