#!/usr/bin/env node
// 第40話の山場の敵ヒノトリ(見た目 BqPhoenix)の技を、資料の段から作る(2026-12-19 社長「ヒノトリの技性能を参考にバランスはうまくとって」)。
//   材料: docs/reference/line-mf/monster-skill-data/monster-skills-by-blood/14_ヒノトリ.json の共通技16(固有技・版2は使わない)
//   段 → 数字: 資料と技表(assistant-masmon-techs.js)の両方にある技(442)で、段ごとの中央値。消費ガッツは資料のまま
//   型: tools/assistant/techs2/tech-habit.js の applyHabit(ほかの子と同じ決め方)
//   釣り合い: いまのイブリースの技(rank の上限 1〜5 で選ばれる5つ)と、1回の攻撃の総ダメージ(威力 × 当たる数)の平均がそろうよう、rank ごとの倍率を威力に掛ける
//   使い方: node docs/progress/beat-quest-hinotori-techs-2026-12-19/make.js   … 39-beat-quest-turn.jsx へ貼る行と比べた表を出す
'use strict';
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', '..', '..');
const T = new Function(fs.readFileSync(path.join(root, 'monster-hero/data/assistant-masmon-techs.js'), 'utf8') + ';return ASSISTANT_MASMON_TECHS;')();
const { applyHabit } = require(path.join(root, 'tools/assistant/techs2/tech-habit.js'));
const dir = path.join(root, 'docs/reference/line-mf/monster-skill-data/monster-skills-by-blood');
const res = {};
for (const f of fs.readdirSync(dir)) for (const s of JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).skills) if (s.version === 1 && !res[s.skillId]) res[s.skillId] = s;
const KEY = { power: 'damage', hit: 'accuracy', crit: 'critical', gd: 'gutsDown' };
const acc = {}; for (const k of Object.keys(KEY)) acc[k] = {};
for (const L of Object.values(T.species)) for (const t of L) { const s = res[t.id]; if (!s) continue; for (const k of Object.keys(KEY)) (acc[k][s[KEY[k]]] = acc[k][s[KEY[k]]] || []).push(t[k]); }
const med = (a) => { a = [...a].sort((x, y) => x - y); return a[a.length >> 1]; };
const ORD = ['G', 'F', 'E', 'D', 'D+', 'C', 'C+', 'B', 'B+', 'A', 'A+', 'S', 'S+', 'SS'];
const val = (k, g) => { let i = ORD.indexOf(g); while (i >= 0 && !acc[k][ORD[i]]) i--; return med(acc[k][ORD[Math.max(0, i)]]); };
const DIST = { 零: 0, 近: 1, 中: 2, 遠: 3 };
const src = JSON.parse(fs.readFileSync(path.join(dir, '14_ヒノトリ.json'), 'utf8')).skills.filter((s) => s.version === 1 && !s.unique);
const base = src.map((s, i) => ({ id: `bq-phoenix-${String(i + 1).padStart(2, '0')}`, name: s.name, kind: s.skillType === 'ちから' ? 'pow' : 'wise', dist: [DIST[s.range]],
  power: val('power', s.damage), hit: val('hit', s.accuracy), guts: s.guts, crit: val('crit', s.critical), gd: val('gd', s.gutsDown), rank: Math.min(5, s.rank) }));
const habit = applyHabit({ BqPhoenix: base }).BqPhoenix;
const targets = (t) => (t.kind === 'wise' || t.dist.includes(3) ? 3 : 1);
const pick = (L, mr) => [...L].filter((t) => t.rank <= mr).sort((a, b) => a.rank - b.rank || a.power - b.power).slice(-5);
const total = (L) => L.reduce((n, t) => n + t.power * targets(t), 0) / L.length;
// rank ごとに倍率を決める(上限1から順に、その rank の技にだけ掛けて、その上限で選ばれる5つの平均総ダメージをイブリースにそろえる)
const out = habit.map((t) => ({ ...t }));
const muls = {};
for (const mr of [1, 2, 3, 4, 5]) {
  const want = total(pick(T.species.Iblis, mr));
  let lo = 0.3, hi = 3;
  for (let it = 0; it < 40; it++) {
    const m = (lo + hi) / 2;
    const trial = out.map((t, i) => (t.rank === mr ? { ...t, power: Math.max(1, Math.min(70, Math.round(habit[i].power * m))) } : t));
    if (total(pick(trial, mr)) < want) lo = m; else hi = m;
  }
  muls[mr] = (lo + hi) / 2;
  out.forEach((t, i) => { if (t.rank === mr) t.power = Math.max(1, Math.min(70, Math.round(habit[i].power * muls[mr]))); });
}
console.log(`rank ごとの威力の倍率 ${Object.entries(muls).map(([r, m]) => `${r}:${m.toFixed(2)}`).join(' ')}`);
for (const mr of [1, 2, 3, 4, 5]) {
  const a = pick(T.species.Iblis, mr), b = pick(out, mr);
  console.log(`rank上限${mr}: イブリース 平均総ダメ ${total(a).toFixed(1)} / ヒノトリ ${total(b).toFixed(1)}  [${b.map((t) => t.name).join('・')}]`);
}
console.log('\n  BqPhoenix: Object.freeze([');
for (const t of out) console.log(`    Object.freeze({ id: '${t.id}', name: '${t.name}', kind: '${t.kind}', dist: [${t.dist}], power: ${t.power}, hit: ${t.hit}, guts: ${t.guts}, crit: ${t.crit}, gd: ${t.gd}, rank: ${t.rank}, habit: '${t.habit}' }),`);
console.log('  ]),');
