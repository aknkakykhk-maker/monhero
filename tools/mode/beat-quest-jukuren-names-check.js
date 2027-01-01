#!/usr/bin/env node
// 武器の熟練の技の名前(39-beat-quest-jukuren.jsx の BEAT_QUEST_JUKUREN_NAMES)の決まりを見る。保存・通信なし。
//   node tools/mode/beat-quest-jukuren-names-check.js                … 抜け・長さ(9字まで)・武器が見えない名前・今ある技と同じ名前・似すぎる名前を数える(1つでもあれば赤)
//   node tools/mode/beat-quest-jukuren-names-check.js --md <ファイル> … 社長に見せる一覧(md)を書く
'use strict';
const fs = require('node:fs'), path = require('node:path'), ROOT = path.resolve(__dirname, '../..'), { Q } = require('./beat-quest-port-run');
const MAX = 9, N = Q.BEAT_QUEST_JUKUREN_NAMES, K = Q.BEAT_QUEST_JUKUREN_KINDS, SP = { Mocchi: 'モッチー', Tiger: 'ライガー', Suezo: 'スエゾー' }, bad = [];
// その武器が見える字。どれか1つは名前に入れる
const SIGN = { stick: 'ばち|太鼓', hammer: '槌|づち', bell: '鈴|すず', gauntlet: '手甲', axe: '斧|まき割り', sword: '剣', chakram: '輪', flute: '笛', spear: '槍', greatsword: '大剣', cannon: '砲', knuckle: '拳|こぶし|げんこつ', claw: '爪', katana: '刀|居合', dagger: '短剣|懐刀', scythe: '鎌', flag: '旗', whip: '鞭', tome: '本|魔導書', staff: '杖', baton: 'タクト|指揮|マエストロ', fan: '扇|うちわ', mirror: '鏡' };
// 本体と資料のデータに書かれた文字の全部(自分の表は除く)。ほかの種族・普段の技・EX・合体技・伝説の技・モンスターサクセスの技まで、まとめて見られる
const dir = (d, re) => fs.readdirSync(path.join(ROOT, d)).filter((f) => re.test(f)).map((f) => path.join(d, f));
const read = (f) => { const s = fs.readFileSync(path.join(ROOT, f), 'utf8'); return f.endsWith('39-beat-quest-jukuren.jsx') ? s.replace(/const BEAT_QUEST_JUKUREN_NAMES = [\s\S]*?\n\}\)/, '') : s; };
const names28 = 'docs/progress/beat-quest-names28-2027-01-01/names.txt', files = [...dir('monster-hero/src/parts', /\.jsx$/), ...dir('monster-hero/data', /\.js$/), ...(fs.existsSync(path.join(ROOT, names28)) ? [names28] : [])], text = files.map(read);
const old = new Map(); const put = (n, from) => { if (typeof n === 'string' && n.length > 1 && !old.has(n)) old.set(n, from); };
for (const [sp, T] of Object.entries(Q.BEAT_QUEST_ARM_TRIAL)) for (const S of Object.values(T)) for (const x of S) if (Array.isArray(x)) put(x[0], sp);
for (const [sp, x] of Object.entries(Q.BEAT_QUEST_EX)) put(x.name, sp + 'のEX'); for (const x of Q.BEAT_QUEST_COMBOS) put(x.name, '合体技');
const pair = (s) => { const t = s.replace(/[のをでがにも]/g, ''); return new Set([...t].slice(1).map((c, i) => t[i] + c)); }, near = (a, b) => { const A = pair(a), B = pair(b); let n = 0; for (const x of A) if (B.has(x)) n++; return n / Math.max(1, A.size + B.size - n); };
const all = [];
for (const sp of Object.keys(SP)) { const want = Q.BEAT_QUEST_ARM_CAN[sp], have = Object.keys(N[sp] || {});
  for (const f of want) if (!have.includes(f)) bad.push(`${SP[sp]}の${K[f].name}: 名前が無い`); for (const f of have) if (!want.includes(f)) bad.push(`${SP[sp]}の${f}: 使えない武器`);
  for (const f of have) { if (N[sp][f].length !== 5) bad.push(`${SP[sp]}の${f}: ${N[sp][f].length}個`); N[sp][f].forEach((n, i) => all.push({ sp, f, rank: i + 1, n })); } }
const same = (a, b) => a.sp === b.sp && a.f === b.f;
all.forEach((x, i) => { const at = `${SP[x.sp]}の${K[x.f].name} ランク${x.rank}「${x.n}」`;
  if ([...x.n].length > MAX) bad.push(`${at}: ${[...x.n].length}字`); if (!new RegExp(SIGN[x.f]).test(x.n)) bad.push(`${at}: 武器が見えない`);
  files.forEach((f, k) => { if (x.rank === 5 && f.endsWith('39-beat-quest-bout.jsx') && Q.BEAT_QUEST_BOUT_OWN[x.sp][1].includes(x.n) && text[k].split(x.n).length === 2) return; /* ランク5の自分の動きの名簿に、1回だけ出るのは正しい */ if (text[k].includes(x.n)) bad.push(`${at}: ${f} にもう有る`); });
  for (const [n, from] of old) if (near(x.n, n) >= 0.5) bad.push(`${at}: ${from}「${n}」と似ている`);
  for (const y of all.slice(i + 1)) if (x.n === y.n || near(x.n, y.n) >= (same(x, y) ? 0.6 : 0.5)) bad.push(`${at}: ${SP[y.sp]}の${K[y.f].name}「${y.n}」と似ている`); });
const md = process.argv.indexOf('--md'); if (md > 0) fs.writeFileSync(path.resolve(process.argv[md + 1]), `# 武器の熟練の技の名前(案)

モッチー・ライガー・スエゾーが使える武器39組 × 技ランク1〜5 = ${all.length}個。**案**(社長が見るまで仮)。覚える熟練度: ランク1 = Lv.5・2 = Lv.15・3 = Lv.30・4 = Lv.50・5 = Lv.100。

- 先に見てほしいのは、ランク1〜3の${all.filter((x) => x.rank <= 3).length}個(体験版で届く所)。ランク4・5は${all.filter((x) => x.rank > 3).length}個
- 決まり: その種族とその武器が見える / ${MAX}字まで(今ある技の最長と同じ) / 今ある技・EX・合体技・ほかのモンスターの技と同じ名前は0個(機械で見た)
- 調子: モッチーは、おもちとお花見でやわらかく / ライガーは、狼・氷・雷で短く / スエゾーは、目玉とベロと、とぼけた悪知恵
${Object.keys(SP).map((sp) => `\n## ${SP[sp]}\n\n| 武器 | ランク1 | ランク2 | ランク3 | ランク4 | ランク5 |\n| --- | --- | --- | --- | --- | --- |\n${Object.entries(N[sp]).map(([f, l]) => `| ${K[f].name} | ${l.join(' | ')} |`).join('\n')}\n`).join('')}`);
if (bad.length) { console.error(bad.join('\n')); console.error(`\nNG: ${bad.length}件`); process.exitCode = 1; } else console.log(`OK: ${all.length}個の名前に、抜け・重なり・似すぎ・長すぎなし(比べた技 ${old.size}個と、本体の文字の全部)`);
