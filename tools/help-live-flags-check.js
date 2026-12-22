#!/usr/bin/env node
// 公開中の機能のヘルプ・更新履歴が、一覧から抜けていないか(2026-12-22 総点検22番)。
//
//   node tools/help-live-flags-check.js
//
// ヘルプ(HELP_GUIDE)と更新履歴(CHANGELOG_ENTRIES)の一覧は、読み込みの途中で1回だけ作る。
// 公開の印(RELEASE_FLAGS)があとの部品を呼んで決める形だと、その時はまだ読めず「公開前」になり、
// 公開しているのに頁が出ない。ここでは、読み込みが終わったあとの印でもう1度ふるい、同じ物が並んでいるかを比べる。
// 落ちたら: 印の元を前の部品(10-core・17-release)へ置く(例: RHYTHM_DUNGEON_NOTICE_RELEASE)。
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const m = require('./harness').loadDyeModule();

const read = (f) => fs.readFileSync(path.join(__dirname, '..', 'monster-hero', f), 'utf8');
const ctx = vm.createContext({ window: {} });
const HELP = vm.runInContext(`${read('data/help.js')}\nHELP_CATEGORIES`, ctx);
const LOG = vm.runInContext(`${read('data/changelog.js')}\nCHANGELOG`, ctx);
const ng = [];
const live = m.releasedForPlayers;

let blocks = 0;
HELP.filter(live).forEach((cat) => {
  const shownCat = m.HELP_GUIDE.find((c) => c.id === cat.id);
  (cat.topics || []).filter(live).forEach((topic) => {
    const shown = shownCat && (shownCat.topics || []).find((t) => t.id === topic.id);
    if (!shown) { ng.push(`ヘルプの頁が出ていない: ${cat.id} / ${topic.title}(${topic.releaseFlag || cat.releaseFlag || topic.unreleasedFlag})`); return; }
    const want = (topic.blocks || []).filter(live);
    blocks += want.length;
    if ((shown.blocks || []).length !== want.length) {
      const flags = [...new Set((topic.blocks || []).map((b) => b.releaseFlag || b.unreleasedFlag).filter(Boolean))].join('・');
      ng.push(`ヘルプの節の数が違う: ${topic.title} — 出ている ${(shown.blocks || []).length} / 公開中 ${want.length}(印: ${flags})`);
    }
  });
});
const now = Date.now();
const wantLog = LOG.filter((e) => m.changelogForPlayers(e, now));
const shownLog = new Set(m.CHANGELOG_ENTRIES.map((e) => `${e.date} ${e.title}`));
wantLog.filter((e) => !shownLog.has(`${e.date} ${e.title}`)).forEach((e) => ng.push(`更新履歴が出ていない: ${e.date} ${e.title}(${e.releaseFlag})`));
if (m.CHANGELOG_ENTRIES.length > wantLog.length) ng.push(`公開前の更新履歴が出ている: 出ている ${m.CHANGELOG_ENTRIES.length} / 公開中 ${wantLog.length}`);

if (ng.length) { ng.forEach((x) => console.log(`NG: ${x}`)); process.exit(1); }
console.log(`OK: 公開中のヘルプの節 ${blocks} 個・更新履歴 ${wantLog.length} 件が、どれも一覧に出ている`);
process.exit(0);
