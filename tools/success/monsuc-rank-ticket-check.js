#!/usr/bin/env node
// ランクアップ画面と賞品一覧の修行チケットは、チケット運の分も含む実際の増加数に合わせる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, load, sliceConst } = require('./load');
const { SUC } = load();
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/56-monhero-success-r3-cup.jsx'), 'utf8');
const diff = vm.runInNewContext(sliceConst(src, 'msxR3Diff') + '\nmsxR3Diff', { MSX_STATS: SUC.KEYS });
const expr = src.match(/data-msx-r3-upticket>[^<]*?\+\{([^{}]+)\}/);
assert.ok(expr, 'ランクアップの枚数の表示が見つからない');
const shown = vm.runInNewContext('(d) => (' + expr[1] + ')', { SUC });
let normal = 0;
let bonus = 0;
for (let i = 1; i <= 24; i++) {
  const team = [{ kind: 'raised', species: 'Tiger', assists: [{ id: 'ticket', n: 10 }] }];
  const base = SUC.newRun({ id: 'ticket-' + i, species: 'Mocchi', aid: 'mua', team });
  const s = { ...base, turn: 24, debutWon: true, log: { ...base.log, wins: 2 }, fameTotal: SUC.rankNeedG(3) - 1 };
  s.fameRank = SUC.rankStepOf(s);
  const cup = SUC.cupsOf(s).find(c => c.entry.ok);
  const battle = SUC.endTurn(SUC.act(s, { kind: 'cup', id: cup.id }).state).state;
  const { state, out } = SUC.settle(battle, true);
  assert.ok(out.rankUp, '昇格していない');
  const d = diff(battle, state);
  assert.equal(shown(d), state.tickets - battle.tickets, '修行チケットの表示が増えた枚数と違う');
  if (out.ticketLuck) bonus++; else normal++;
}
assert.ok(bonus && normal, '通常時とチケット運が働いた時の両方が必要');
console.log('✓ 昇格時の修行チケットの表示と実際の枚数が一致');
