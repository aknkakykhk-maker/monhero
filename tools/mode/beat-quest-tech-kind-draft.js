#!/usr/bin/env node
// ビートクエストの武器のわざ(通常の流れ9段・固有の流れ9段 × 30種)の「種類」と「ランク1〜5」の下書きを作る(社長 12/14・台帳「わざの種類はわざごと」「わざのランク」)。
//   node tools/mode/beat-quest-tech-kind-draft.js [--out docs/progress/beat-quest-tech-kind-2026-12-14/DRAFT.md]
// 種類は下の KIND の表(1本ずつ手で決めた物・書いていないわざは攻撃)。ランクは段から(案R1)と、名前の家族(レイ→メガレイ→ギガレイ…)で下がる所を出す。
// 本体には触れない(下書きを社長に見せてから表を本体へ入れる)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : '';
const ctx = {}; vm.createContext(ctx);
const ally = read('monster-hero/data/ally-monsters.js');
const imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
vm.runInContext(`${imgs.map((n) => `var ${n}='${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\nthis.H=HERO_ATK_NAMES;this.A=ALL_PLAYER_MONSTERS;this.T=ASSISTANT_MASMON_TECHS;`, ctx);
const NAME = { atk: '攻撃', heal: '回復', buff: '強化', debuff: '弱体', guard: '守り', guts: 'ガッツ' };
// 種類と新しく作ったわざの表は本体(39-beat-quest-turn.jsx の BEAT_QUEST_TECH_KINDS・BEAT_QUEST_NEW_TECHS)から読む(表を二重に持たない)
const turnSrc = read('monster-hero/src/parts/39-beat-quest-turn.jsx');
const pick = (name) => { const a = turnSrc.indexOf(`const ${name} = Object.freeze(`); const b = turnSrc.indexOf('});', a); return vm.runInNewContext(`(${turnSrc.slice(a + `const ${name} = Object.freeze(`.length, b + 1)})`); };
const KIND = pick('BEAT_QUEST_TECH_KINDS'), NEW = pick('BEAT_QUEST_NEW_TECHS');
// 段 → ランク(案R1: 今の譜面の段と同じ。通常の流れ 1・2→1 / 3・4→2 / 5・6→3 / 7・8→4 / 9→5、固有の流れ 1〜3→3 / 4〜6→4 / 7〜9→5)
const rankOf = (flow, s) => (flow === 'u' ? (s <= 3 ? 3 : s <= 6 ? 4 : 5) : Math.min(5, Math.ceil(s / 2)));
// 名前の家族(頭の 大・超・メガ・ギガ・テラ などを外した語が同じわざ)
const PRE = ['超炎', '超蒼炎', '超', '大', 'メガ', 'ギガ', 'テラ', 'コズミック', 'コズミッグ', 'ビッグ', 'ダブル', 'トリプル', 'ドリル'];
const stem = (n) => { let x = n; for (const p of PRE) if (x.startsWith(p) && x.length > p.length + 1) { x = x.slice(p.length); break; } return x; };
const lines = [], viol = [], sums = [], fixes = [];
lines.push('# ビートクエストの武器のわざ: 種類とランクの下書き(2026-12-14)', '', '社長に見せる下書き。まだ本体には入れていない。作り直し: `node tools/mode/beat-quest-tech-kind-draft.js --out <このファイル>`', '',
  '- 種類: 攻撃 / 回復 / 強化 / 弱体 / 守り / ガッツ。名前と中身から1本ずつ決めた。同じ名前のわざを持つ子(プラントとオボロゲソウなど)は同じ種類',
  '- ランク: 案R1(段から・今の譜面の段と同じ)。名前の家族(レイ→メガレイ→ギガレイ など)で上がらない所だけ1つ上げ、同じ流れで後ろの段が下がらないようにそろえた(↑)。( ) は今の技表(モンヒロサクセスのランク)で同じ名前のわざのランク', '- ☆ = 新しく作ったわざ', '');
const tableRows = [];
for (const sp of Object.keys(ctx.H)) {
  const u = ctx.A[sp] && ctx.A[sp].unique; if (!u || !Array.isArray(u.names) || ctx.H[sp].length < 9) continue;
  const tr = {}; for (const t of ctx.T.species[sp] || []) tr[t.name] = t.rank;
  const rows = [...ctx.H[sp].slice(0, 9).map((n, i) => ['n', i + 1, n]), ...u.names.slice(0, 9).map((n, i) => ['u', i + 1, n])];
  const cnt = { atk: 0, heal: 0, buff: 0, debuff: 0, guard: 0, guts: 0 };
  // 名前の家族(頭の 大・超・メガ・ギガ… を外した語が同じわざ)は、段の順(通常 1〜9 → 固有 1〜9)に必ずランクが上がるように、上がらない所だけ上げる(5まで)
  const rk = rows.map(([flow, s2]) => rankOf(flow, s2)), up = rows.map(() => false);
  const fam = {}; rows.forEach(([, , n], i) => { (fam[stem(n)] = fam[stem(n)] || []).push(i); });
  // 本体(39-beat-quest-weapon.jsx の beatQuestWeaponRankOf)と同じ: 家族で上げる → 同じ流れで後ろの段が下がらないようにそろえる、を変わらなくなるまで
  for (let loop = 0, moved = true; moved && loop < 20; loop++) {
    moved = false;
    for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) { const a = list[j - 1], b = list[j]; if (rk[b] <= rk[a] && rk[a] < 5) { rk[b] = rk[a] + 1; up[b] = true; moved = true; } }
    for (const o of [0, 9]) for (let i = o + 1; i < o + 9; i++) if (rk[i] < rk[i - 1]) { rk[i] = rk[i - 1]; up[i] = true; moved = true; }
  }
  for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) if (rk[list[j]] <= rk[list[j - 1]]) viol.push(`${ctx.A[sp].name}: ${rows[list[j - 1]][2]}(${rk[list[j - 1]]}) → ${rows[list[j]][2]}(5 で止まる)`);
  const body = rows.map(([flow, s2, n], i) => { const k = KIND[n] ? KIND[n][0] : 'atk'; cnt[k]++; if (up[i]) fixes.push(`${ctx.A[sp].name}: ${n} ${rankOf(flow, s2)}→${rk[i]}`); return `| ${flow === 'n' ? '通常' : '固有'} ${s2} | ${n} | ${rk[i]}${up[i] ? '↑' : ''}${tr[n] ? `(${tr[n]})` : ''} | ${NAME[k]} | ${KIND[n] ? KIND[n][1] : ''} |`; });
  for (const [n, k, why] of NEW[sp] || []) { cnt[k]++; body.push(`| ☆ | ${n} | — | ${NAME[k]} | ${why} |`); }
  const sum = Object.entries(cnt).filter(([, v]) => v).map(([k, v]) => `${NAME[k]}${v}`).join('・');
  sums.push(`| ${ctx.A[sp].name} | ${sum} |`);
  tableRows.push('', `## ${ctx.A[sp].name}(${sum})`, '', '| 流れ 段 | わざ | ランク | 種類 | 理由 |', '| --- | --- | --- | --- | --- |', ...body);
}
lines.push('## モンスターごとの内訳', '', '| モンスター | 種類の内訳 |', '| --- | --- |', ...sums, '');
lines.push('## 名前の家族で上げた所(↑)', '', ...(fixes.length ? fixes.map((v) => `- ${v}`) : ['- なし']), '', '## 上げられない所(5で止まる)', '', ...(viol.length ? viol.map((v) => `- ${v}`) : ['- なし']), '');
lines.push(...tableRows, '');
const text = lines.join('\n');
if (OUT) fs.writeFileSync(path.resolve(ROOT, OUT), text); else process.stdout.write(text);
console.error(`種族 ${sums.length}・上げた所 ${fixes.length}・5で止まる所 ${viol.length}`);
