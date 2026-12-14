#!/usr/bin/env node
// ビートクエストのわざの「追加の効果」の下書き(社長 12/14・台帳 r1213-001 追記43・追跡表 r1214-044)。
//   node tools/mode/beat-quest-tech-effect-draft.js [--out docs/progress/beat-quest-tech-effects-2026-12-14] [--sample]
// 自身のわざ(技表)と武器のわざ(通常の流れ9段・固有の流れ9段)の全部に、効果を「並び順つきで3つ」決める。
//   自身のわざは1つ目だけ。武器のわざはレア度で 1つ目から数を増やす(ふつう1・レア2・エピック2・伝説3 = 案)。
//   1つ目 … 名前から(下の NAME_RULES を上から見て最初に当たった物)。当たらなければ種類・型から
//   2つ目 … 種類(回復・強化…)・型(精密・会心…)から
//   3つ目 … モンスターの個性(SPECIES)
//   同じ効果が2回にならないよう、重なったら次の候補(FALLBACK)へ進む。同じ名前のわざはどの子でも同じ1つ目・2つ目になる
// 本体には触れない(下書きを社長に見せてから本体へ入れる)。--out に TABLE.md(全種の表)と effects.json(止め絵の差し込み用)を書く
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : '';
const ctx = {}; vm.createContext(ctx);
const ally = read('monster-hero/data/ally-monsters.js');
const imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
vm.runInContext(`${imgs.map((n) => `var ${n}='${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\nthis.H=HERO_ATK_NAMES;this.A=ALL_PLAYER_MONSTERS;this.T=ASSISTANT_MASMON_TECHS;`, ctx);
// 効果の表・付け方・種類の表は本体(39-beat-quest-turn.jsx の BEAT_QUEST_TECH_FX など)から読む(二重に持たない・社長 12/14 r1213-001 追記46)
vm.runInContext(`${read('monster-hero/src/parts/39-beat-quest-turn.jsx')}
this.B = { BEAT_QUEST_TECH_COST, BEAT_QUEST_TECH_KINDS, BEAT_QUEST_TECH_FX, BEAT_QUEST_FX_SPECIES, BEAT_QUEST_FX_BY_ROLE, BEAT_QUEST_FX_BY_SORT, BEAT_QUEST_FX_RARITY, BEAT_QUEST_NEW_TECHS, beatQuestFxOfNamed, beatQuestFxOfRole };`, ctx);
const B = ctx.B;
const KIND = B.BEAT_QUEST_TECH_KINDS;
const KIND_NAME = { atk: '攻撃', heal: '回復', buff: '強化', debuff: '弱体', guard: '守り', guts: 'ガッツ' };
const HABIT_NAME = { sure: '精密', crit: '会心', heavy: '重撃', drain: '弱体', eco: '省エネ' };
const FX = B.BEAT_QUEST_TECH_FX, SPECIES = B.BEAT_QUEST_FX_SPECIES, ROLE_FX = B.BEAT_QUEST_FX_BY_ROLE, SORT_FX = B.BEAT_QUEST_FX_BY_SORT, NEW_T = B.BEAT_QUEST_NEW_TECHS;
const RARITY_NAME = { N: 'ふつう', U: 'レア', R: 'エピック', L: '伝説' };
const RARITY = Object.fromEntries(Object.entries(B.BEAT_QUEST_FX_RARITY).map(([k, r]) => [k, { name: RARITY_NAME[k], n: r.n, mul: r.mul }]));
const weaponSrc = read('monster-hero/src/parts/39-beat-quest-weapon.jsx');
const FORMS = [...weaponSrc.matchAll(/id: '(\w+)', name: '([^']+)', n: \d, u: \d, freq: '\w+', f: Object\.freeze\(\{ name: '([^']+)', habit: '(\w+)', role: '(\w+)' \}\)/g)].map((m) => ({ id: m[1], form: m[2], name: m[3], habit: m[4], role: m[5] }));
const EXTRAS = [...weaponSrc.matchAll(/\{ id: '(\w+)', name: '([^']+)', habit: '(\w+)', role: '(\w+)' \}/g)].map((m) => ({ id: m[1], name: m[2], habit: m[3], role: m[4] }));
// わざ1つの効果の並び(3つ)。[効果, 決め方, 理由](本体の beatQuestFxOfNamed)
const effectsOf = (sp, name, habit) => B.beatQuestFxOfNamed(sp, name, habit);
const roleFx = (sp, first, habit, kindSort) => B.beatQuestFxOfRole(sp, first, habit, kindSort);
const numOf = (fx, mastery = 0, mul = 1) => { const F = FX[fx]; const v = F.v[0] + ((F.v[1] - F.v[0]) * mastery) / 5; return Math.round(v * mul * 10) / 10; };

// ── 全部のわざ ──
const rows = []; // { sp, mon, from, name, habit, kind, fx: [...] }
const seenName = new Map();
for (const sp of Object.keys(ctx.H)) {
  const A = ctx.A[sp]; const u = A && A.unique; if (!u) continue;
  const selfT = ctx.T.species[sp] || [];
  const selfHabit = Object.fromEntries(selfT.map((t) => [t.name, t.habit]));
  // 武器のわざの型: 本体は通常の流れ = 形の型・固有の流れ = 会心。下書きでは同じ名前の自身のわざの型で見る(無ければ 通常 = 精密・固有 = 会心)
  const wNames = [...ctx.H[sp].slice(0, 9).map((n, i) => ['通常', i + 1, n, selfHabit[n] || 'sure']), ...u.names.slice(0, 9).map((n, i) => ['固有', i + 1, n, selfHabit[n] || 'crit'])];
  for (const [flow, s, n, h] of wNames) rows.push({ sp, mon: A.name, from: `武器 ${flow}${s}`, name: n, habit: h, kind: KIND[n] ? KIND[n][0] : 'atk', fx: effectsOf(sp, n, h) });
  const wset = new Set(wNames.map((x) => x[2]));
  for (const t of selfT) rows.push({ sp, mon: A.name, from: wset.has(t.name) ? '自身(武器にまとまる)' : `自身 ランク${t.rank}`, name: t.name, habit: t.habit, kind: KIND[t.name] ? KIND[t.name][0] : 'atk', fx: effectsOf(sp, t.name, t.habit) });
}
// 形のわざ・添えのわざ・新しく作ったわざ(どの子でも同じ。3つ目は子の個性)
const roleRows = [];
for (const f of FORMS) roleRows.push({ from: `形のわざ(${f.form})`, name: f.name, first: ROLE_FX[f.role] || 'defDown', habit: f.habit, role: f.role });
for (const x of EXTRAS) roleRows.push({ from: '添えのわざ', name: x.name, first: ROLE_FX[x.role] || 'defDown', habit: x.habit, role: x.role });
for (const r of rows) { const k = r.name; if (!seenName.has(k)) seenName.set(k, r.fx[0][0]); }

// 集計
const cnt1 = {}, cntAll = {};
for (const r of rows) { cnt1[r.fx[0][0]] = (cnt1[r.fx[0][0]] || 0) + 1; for (const f of r.fx) cntAll[f[0]] = (cntAll[f[0]] || 0) + 1; }
const howCnt = { 名前: 0, 種類: 0, 型: 0 };
for (const r of rows) { const h = r.fx[0][1]; if (h.startsWith('名前')) howCnt.名前++; else if (h.startsWith('種類')) howCnt.種類++; else howCnt.型++; }

const lines = [];
lines.push('# ビートクエストのわざの追加の効果: 全部の表(下書き・2026-12-14)', '',
  '社長に見せる下書き。まだ本体には入れていない。作り直し: `node tools/mode/beat-quest-tech-effect-draft.js --out docs/progress/beat-quest-tech-effects-2026-12-14`', '',
  '- 1つ目 = 自身のわざに付く効果(武器のわざは どのレア度でも付く)。2つ目 = レア・エピックから。3つ目 = 伝説だけ',
  '- 決め方: 名前 / 種類 / 型 / 個性(モンスターごと)。「→重なりで次」は同じ効果が2回にならないよう次の候補にした所',
  '- 武器の通常の流れの型は、同じ名前の自身のわざの型(無ければ精密として見た)。本体では武器の形の型になるので、2つ目は形で変わることがある', '',
  `わざ ${rows.length}(同じ名前を数え直すと ${seenName.size} 種)。1つ目の決め方: 名前 ${howCnt.名前}・種類 ${howCnt.種類}・型 ${howCnt.型}`, '',
  '## 効果ごとの数', '', '| 効果 | 1つ目に付く数 | 3つまでに出る数 |', '| --- | --- | --- |',
  ...Object.keys(FX).map((k) => `| ${FX[k].name} | ${cnt1[k] || 0} | ${cntAll[k] || 0} |`), '');
let lastSp = '';
for (const r of rows) {
  if (r.sp !== lastSp) { lastSp = r.sp; lines.push('', `## ${r.mon}(個性: ${FX[SPECIES[r.sp][0]].name}・${SPECIES[r.sp][1]})`, '', '| どこの | わざ | 種類・型 | 1つ目(自身・全部) | 2つ目(レア〜) | 3つ目(伝説) |', '| --- | --- | --- | --- | --- | --- |'); }
  const c = (f) => `${FX[f[0]].name}(${f[1]}${f[2] ? `・${f[2]}` : ''})`;
  lines.push(`| ${r.from} | ${r.name} | ${KIND_NAME[r.kind]}・${HABIT_NAME[r.habit] || '—'} | ${c(r.fx[0])} | ${c(r.fx[1])} | ${c(r.fx[2])} |`);
}
// 止め絵の差し込み用: 名前 → 3つの効果(どの子でも同じ名前は1つ目・2つ目が同じ。3つ目は子で変わるので sp ごと)
const json = { fx: Object.fromEntries(Object.entries(FX).map(([k, f]) => [k, { name: f.name, s: f.s, side: f.side, v: f.v, u: f.u, turns: f.turns, text: f.text }])), rarity: RARITY, bySp: {} };
for (const r of rows) { (json.bySp[r.sp] = json.bySp[r.sp] || {})[r.name] = r.fx.map((f) => f[0]); }
for (const sp of Object.keys(json.bySp)) {
  for (const r of roleRows) json.bySp[sp][r.name] = roleFx(sp, r.first, r.habit, ['heal', 'guts', 'cheer', 'guard', 'hold'].includes(r.role) ? 'sup' : 'atk');
  for (const [n, k] of NEW_T[sp] || []) json.bySp[sp][n] = roleFx(sp, SORT_FX[k] || 'atkUp', 'sure', k === 'debuff' ? 'atk' : 'sup');
}
lines.push('', '## 武器の形のわざ・添えのわざ(どの子でも1つ目・2つ目は同じ。3つ目は子の個性)', '', '| どこの | わざ | 型 | 1つ目 | 2つ目 |', '| --- | --- | --- | --- | --- |',
  ...roleRows.map((r) => { const f = roleFx('', r.first, r.habit, ['heal', 'guts', 'cheer', 'guard', 'hold'].includes(r.role) ? 'sup' : 'atk'); return `| ${r.from} | ${r.name} | ${HABIT_NAME[r.habit]} | ${FX[f[0]].name} | ${FX[f[1]].name} |`; }),
  '', '## 新しく作ったわざ(その子の形のわざ)', '', '| モンスター | わざ | 種類 | 1つ目 | 2つ目 | 3つ目 |', '| --- | --- | --- | --- | --- | --- |',
  ...Object.entries(NEW_T).flatMap(([sp, l]) => l.map(([n, k]) => { const f = json.bySp[sp] && json.bySp[sp][n]; return f ? `| ${ctx.A[sp].name} | ${n} | ${KIND_NAME[k]} | ${f.map((x) => FX[x].name).join(' | ')} |` : ''; })).filter(Boolean));
if (OUT) {
  fs.mkdirSync(path.resolve(ROOT, OUT), { recursive: true });
  fs.writeFileSync(path.resolve(ROOT, OUT, 'TABLE.md'), `${lines.join('\n')}\n`);
  fs.writeFileSync(path.resolve(ROOT, OUT, 'effects.json'), `${JSON.stringify(json)}\n`);
}
if (args.includes('--sample') || !OUT) {
  const want = ['Mocchi:モッチ砲', 'Mocchi:超モッチ砲', 'Mitarashi:超蒼炎モッチ砲', 'Golem:合掌', 'Golem:隕石落とし', 'Ham:おなら', 'Ham:デンプシーロール', 'Pixie:ギガサンダー', 'Mia:ヒールソング', 'Suezo:テレポート',
    'Tiger:氷雷突殺', 'Monol:トリオビーム∞', 'Plant:捕食', 'Zan:ミラージュシフト', 'Eiki:絶影桜華乱舞', 'KenshiMocchi:スターバースト・ストリーム', 'Ark:神光よ汚れを祓え', 'Snegurochka:アイスコフィン', 'Kyubi:狐火', 'Kuromy:夢くいウィング', 'Ghost:スリーセブン', 'Orihime:求愛'];
  for (const w of want) { const [sp, n] = w.split(':'); const r = rows.find((x) => x.sp === sp && x.name === n && x.from.startsWith('武器')) || rows.find((x) => x.sp === sp && x.name === n); if (!r) { console.log(`見つからない: ${w}`); continue; }
    console.log(`| ${r.mon} | ${r.name} | ${KIND_NAME[r.kind]}・${HABIT_NAME[r.habit] || '—'} | ${r.fx.map((f) => `${FX[f[0]].name}(${f[2] || f[1]})`).join(' / ')} |`); }
}
console.error(`わざ ${rows.length}・名前 ${seenName.size} 種・1つ目の決め方 名前 ${howCnt.名前}/種類 ${howCnt.種類}/型 ${howCnt.型}`);
console.error(Object.keys(FX).map((k) => `${FX[k].name} ${cnt1[k] || 0}`).join('・'));

// ── 使うガッツ(社長 12/14・台帳 r1213-001 追記45「消費ガッツのバランスは威力もそうなんだけど効果も含めて」・追記44 で戻りは5) ──
//   今: max(8, 技表 guts × 1.5)・省エネは半分
//   案: 威力の分 max(6, guts × 本体の BEAT_QUEST_TECH_COST.mul) + 効果の分 Σ(重み × (1 + 0.1 × 熟練) × レア度の倍率)・省エネは全部を半分・上限 95(満タンからなら必ず撃てる)
const GW = Object.fromEntries(Object.entries(FX).map(([k, f]) => [k, f.w])); // 本体の BEAT_QUEST_TECH_FX の w
const G = { max: 100, regen: 5, rest: 45, rounds: 4, cap: 95, filler: 10 };
const costNow = (guts, habit) => { const g = Math.max(8, Math.round(guts * 1.5)); return habit === 'eco' ? Math.round(g / 2) : g; };
const TC = B.BEAT_QUEST_TECH_COST;
const costNew = (guts, habit, fx, mastery = 0, mul = 1) => { let g = Math.max(TC.min, Math.round(guts * TC.mul)) + fx.reduce((n, f) => n + GW[f] * (1 + 0.1 * mastery) * mul, 0); g = Math.min(G.cap, Math.round(g)); return habit === 'eco' ? Math.round(g / 2) : g; };
// ボス戦(4ラウンド・1ラウンドに1回動く)で、そのわざを何回撃てるか。rest … ためるを使う(使わない時は、撃てない番は安いわざ filler を使う)
const usesIn = (c, rest) => { const go = (k, g) => { if (k >= G.rounds) return 0; const nx = (v) => Math.min(G.max, v + (k < G.rounds - 1 ? G.regen : 0)); let best = 0;
  if (g >= c) best = Math.max(best, 1 + go(k + 1, nx(g - c)));
  best = Math.max(best, rest ? go(k + 1, nx(Math.min(G.max, g + G.rest))) : go(k + 1, nx(Math.max(0, g - G.filler)))); return best; }; return go(0, G.max); };
const W_POWER = [0, 8, 14, 24, 36, 53], W_GUTS = [0, 14, 20, 26, 34, 44];
const wDan = (flow, s) => (flow === '固有' ? (s <= 3 ? 3 : s <= 6 ? 4 : 5) : Math.min(5, Math.ceil(s / 2)));
const wFirst = (flow, dan) => { for (let s = 1; s <= 9; s++) if (wDan(flow, s) === dan) return s; return 1; };
const gutsRows = [];
for (const r of rows) {
  if (!r.from.startsWith('武器')) continue;
  const m = /武器 (通常|固有)(\d)/.exec(r.from); const flow = m[1], s = Number(m[2]), dan = wDan(flow, s);
  const wPow = Math.round(W_POWER[dan] * (1 + 0.1 * (s - wFirst(flow, dan))));
  const own = (ctx.T.species[r.sp] || []).find((t) => t.name === r.name);
  const useOwn = own && own.power > wPow; // 追記42: 自身版の威力を使うときはガッツも自身版
  const guts = useOwn ? own.guts : W_GUTS[dan], habit = useOwn ? own.habit : (flow === '固有' ? 'crit' : r.habit);
  gutsRows.push({ sp: r.sp, mon: r.mon, name: r.name, power: useOwn ? own.power : wPow, guts, habit, fx: r.fx.map((f) => f[0]), selfGuts: own ? own.guts : null, selfHabit: own ? own.habit : null });
}
const gl = [];
gl.push('# 使うガッツの案(効果も含めて・下書き・2026-12-14)', '', '社長「消費ガッツのバランスは威力もそうなんだけど効果も含めてバランス取ったほうがいいよ」(台帳 r1213-001 追記45)。戻りは追記44 の5の前提。作り直しは DRAFT.md と同じ命令。', '',
  '## 前提', '', `- ガッツは最大 ${G.max}・戦いの始めは満タン・ラウンドごとに +${G.regen}・「ためる」で +${G.rest}(その番は攻撃しない)・ボス戦は ${G.rounds} ラウンド(1ラウンドに1回動く)`,
  '- 「撃てる回数」はボス戦の4回の番で、そのわざを最大何回撃てるか(ためるを使う = 撃たない番はためる / 使わない = 撃たない番はガッツ10の安いわざ)', '',
  '## 式', '', '- 今: 使うガッツ = max(8, 技表の guts × 1.5)。省エネは半分',
  `- 案: 使うガッツ = **威力の分** max(${TC.min}, guts × ${TC.mul.toFixed(1)}) + **効果の分** Σ(効果の重み × (1 + 0.1 × 熟練) × レア度の倍率)。省エネは全部を半分。**上限 ${G.cap}**(満タンからなら必ず撃てる)`,
  '- 威力の分を ×1.5 → ×1.2 に下げた分を、効果の分に回した形(効果1つの自身のわざは今とほぼ同じ・効果3つの伝説は重くなる)',
  '- **12/14 直し**: 威力の分を ×1.2 → ×1.0(第10話の山場を成績50%で遊ぶと勝つ割合が 13% → 53%・窓口の判断 案A・台帳 r1213-001 追記48)。下の数字は ×1.0 で作り直した物', '',
  '## 効果ごとのガッツの重み(熟練0・熟練5 は ×1.5)', '', '| 効果 | 重み | 考え方 |', '| --- | --- | --- |',
  ...Object.keys(GW).map((k) => `| ${FX[k].name} | ${GW[k]} | ${{ atkUp: '味方全員・2ラウンドで一番大きい', regen: '味方全員・3ラウンド', defUp: '味方全員', burn: '3ラウンド続くダメージ', guts: '戻る量より軽く(差し引きで得)', taunt: 'かばう役の小さな手当て', stealth: '小さな手当て', first: '番の順だけ', slow: '番の順だけ・ボスに効かない', crit: '会心が出やすいだけ' }[k] || 'ダメージか敵の弱りに直接効く'} |`), '');
const sample = ['Mocchi:モッチ砲', 'Mocchi:超モッチ砲', 'Mitarashi:超蒼炎モッチ砲', 'Golem:合掌', 'Golem:隕石落とし', 'Ham:おなら', 'Ham:デンプシーロール', 'Pixie:ギガサンダー', 'Mia:ヒールソング', 'Suezo:テレポート',
  'Tiger:氷雷突殺', 'Monol:トリオビーム∞', 'Plant:捕食', 'Zan:ミラージュシフト', 'Eiki:絶影桜華乱舞', 'KenshiMocchi:スターバースト・ストリーム', 'Ark:神光よ汚れを祓え', 'Snegurochka:アイスコフィン', 'Kyubi:狐火', 'Kuromy:夢くいウィング', 'Ghost:スリーセブン', 'Orihime:求愛'];
const sampleLines = ['| モンスター | わざ | 威力 | 今のガッツ(撃てる回数 ためる有/無) | 自身のわざ(効果1) 新 | 武器 ふつう(効果1) 新 | 武器 伝説(効果3・熟練0) 新(撃てる回数) | 武器 伝説 熟練5 新 |', '| --- | --- | --- | --- | --- | --- | --- | --- |'];
for (const w of sample) { const [sp, n] = w.split(':'); const g = gutsRows.find((x) => x.sp === sp && x.name === n); if (!g) continue;
  const now = costNow(g.guts, g.habit), self = g.selfGuts != null ? costNew(g.selfGuts, g.selfHabit, g.fx.slice(0, 1)) : null;
  const n1 = costNew(g.guts, g.habit, g.fx.slice(0, 1)), l0 = costNew(g.guts, g.habit, g.fx, 0, 1.25), l5 = costNew(g.guts, g.habit, g.fx, 5, 1.25);
  sampleLines.push(`| ${g.mon} | ${g.name} | ${g.power} | ${now}(${usesIn(now, true)}/${usesIn(now, false)}) | ${self == null ? '—' : self} | ${n1} | ${l0}(${usesIn(l0, true)}/${usesIn(l0, false)}) | ${l5} |`); }
gl.push('## 代表の「今 → 新しい」', '', '武器のわざの数字(同じ名前の自身のわざの方が強いときは自身版の威力とガッツ・追記42)。「自身のわざ」は同じ名前の自身のわざを効果1つで付けたとき', '', ...sampleLines, '');
// 撃てる回数の目安(ガッツごと)
gl.push('## ボス戦で撃てる回数の目安(4ラウンド・戻り5)', '', '| 使うガッツ | ためるを使う | 使わない(撃たない番は安いわざ) |', '| --- | --- | --- |', ...[20, 30, 40, 50, 60, 70, 80, 95].map((c) => `| ${c} | ${usesIn(c, true)}回 | ${usesIn(c, false)}回 |`), '',
  '- 戻りが20のときは、70 のわざでも ためる無しで2回撃てた。戻り5では 60 以上のわざはボス戦で ためる無しだと1回・ためるを挟んで2回。「大技はここぞの1回」になる', '');
// 全体の分布
const dist = (arr) => { const s = [...arr].sort((a, b) => a - b); const q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))]; return `最小 ${s[0]}・1/4 ${q(0.25)}・中 ${q(0.5)}・3/4 ${q(0.75)}・最大 ${s[s.length - 1]}`; };
gl.push('## 武器のわざ 540 の分布', '', `- 今: ${dist(gutsRows.map((g) => costNow(g.guts, g.habit)))}`, `- 案 ふつう(効果1): ${dist(gutsRows.map((g) => costNew(g.guts, g.habit, g.fx.slice(0, 1))))}`,
  `- 案 伝説(効果3・熟練0): ${dist(gutsRows.map((g) => costNew(g.guts, g.habit, g.fx, 0, 1.25)))}`, `- 案 伝説(効果3・熟練5): ${dist(gutsRows.map((g) => costNew(g.guts, g.habit, g.fx, 5, 1.25)))}`,
  `- 上限 ${G.cap} で止まるわざ(伝説・熟練5): ${gutsRows.filter((g) => costNew(g.guts, g.habit, g.fx, 5, 1.25) >= G.cap).length}`, '');
if (OUT) fs.writeFileSync(path.resolve(ROOT, OUT, 'GUTS.md'), `${gl.join('\n')}\n`);
if (args.includes('--guts')) console.log(gl.join('\n'));
