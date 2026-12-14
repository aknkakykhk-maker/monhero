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
// 種類(攻撃以外だけ書く)。名前: [種類, 理由の一言]。同じ名前のわざを持つ種族どうしは同じ種類(名前ごと)
const KIND = {
  桜吹雪: ['debuff', '花びらで目をくらませる'], 枝垂れ桜: ['heal', '桜の下でひと休み'], 火の粉吹雪: ['debuff', '火の粉で目をくらませる'],
  合掌: ['guard', '手を合わせて身を固める'],
  おなら: ['debuff', 'においで敵がひるむ'], 大放屁: ['debuff', 'もっと強いにおいで弱らせる'], フラフラダンス: ['debuff', '踊って敵をふらつかせる'],
  ヒールレイド: ['heal', '名前のとおり癒しの光'], なげキッス: ['debuff', 'キスで敵の気をそらす'], ディープキッス: ['debuff', '深いキスで敵を骨抜きに'],
  ハミング: ['guts', '鼻歌で気持ちを上げる'], ヒールソング: ['heal', '癒しの歌'], アンコールキッス: ['buff', 'アンコールで味方をもう一度盛り上げる'],
  エクリプスキッス: ['debuff', '闇のキスで弱らせる'], デュアルキッス: ['debuff', '2つのキスで敵を惑わせる'], セイクリッドレイ: ['heal', '聖なる光で癒す'], ダイスキライライ: ['debuff', '好き嫌いで敵を混乱させる'],
  ツバはき: ['debuff', 'ツバで動きをにぶらせる'], なめる: ['debuff', 'なめて敵をひるませる'], テレポート: ['guard', '消えて攻撃をかわす'], 歌う: ['debuff', '歌で眠らせる'], 超歌う: ['debuff', 'もっと強い歌で眠らせる'],
  冷気弾: ['debuff', '冷気で動きを止める'], ライジングブースト: ['buff', '力を高める'],
  サケビ声: ['debuff', '叫び声でひるませる'], 超おんぱ: ['debuff', '音波で弱らせる'], ファームアルファ: ['guard', '固い形に変わる'], フォームガンマ: ['guard', '固い形に変わる'],
  花粉: ['debuff', '花粉でくしゃみ'], キンプン: ['debuff', '金粉で目をくらませる'], 雑草魂: ['guts', '踏まれても立ち上がる気合い'], クリスマスツリー: ['buff', '飾りの光で味方を励ます'],
  ミラージュシフト: ['guard', '分身でかわす'],
  終わりなき祈りよ響け: ['heal', '祈りで癒す'], 白き誓い切なる願い: ['buff', '誓いで味方を強くする'], 神光よ汚れを祓え: ['heal', '汚れを祓って癒す'], 祈れ輪廻の環よ: ['heal', '祈りで癒す'],
  聖夜の鐘を鳴響け: ['buff', '鐘で味方を奮い立たせる'], 今こそ真なる目醒め: ['buff', '目醒めて力を引き出す'], 聖光よ奇跡を灯せ: ['heal', '奇跡の光で癒す'], 天の慈悲を示されよ: ['heal', '慈悲で癒す'], 我が瞳の真理を見よ: ['debuff', '瞳で敵を見すくめる'],
  ブラッドミスト: ['debuff', '霧で弱らせる'], ジングルベル: ['buff', '鈴の音で味方を励ます'], プレゼントキッス: ['heal', '贈り物のキスで癒す'], アクアキッス: ['heal', '水のキスで癒す'], アクアドーム: ['guard', '水の壁で守る'], メリークリスマス: ['buff', 'お祝いで味方を盛り上げる'],
  グリーンライト: ['heal', '緑の光で癒す'], ぴろぴろ舌: ['debuff', '舌でからかってひるませる'], コスモフルーツ: ['heal', '果物で元気を取り戻す'], オーロラハック: ['debuff', 'オーロラで敵を惑わせる'], ライスシャワー: ['buff', 'お祝いで味方を盛り上げる'], メニーウィング: ['buff', '羽で味方を軽くする'],
  メロディタクトライト: ['buff', 'タクトの光で味方をそろえる'], ドリームパワー: ['buff', '夢の力で強くする'], メロメロハート: ['debuff', 'ハートで敵を骨抜きに'], ピアノワルツ: ['heal', 'やさしいワルツで癒す'], メロディタクト: ['buff', '指揮で味方をそろえる'], スウィートパレード: ['buff', 'パレードで盛り上げる'], キャンディレイン: ['heal', 'あめの雨で元気に'],
  ダークパワー: ['buff', '闇の力で強くする'], 夢くいウィング: ['debuff', '夢を食べて弱らせる'],
  ノクターン: ['debuff', '夜の曲で眠らせる'], ムーンライトヴェール: ['guard', '月の光の幕で守る'], ルミナスオーロラ: ['heal', '光のオーロラで癒す'],
  ララバイノクターン: ['debuff', '子守歌で眠らせる'], スウィートドリーム: ['heal', '甘い夢で癒す'], ドリーミィパレード: ['buff', 'パレードで盛り上げる'],
  ゆうわく: ['debuff', '誘惑で敵の気をそらす'], なめろう: ['guts', '好物を食べて元気'], 陽炎: ['guard', 'かげろうで身を隠す'], 求愛: ['debuff', '求愛で敵の気をそらす'], 織姫のくちづけ: ['heal', 'くちづけで癒す'],
  びっくり: ['debuff', '驚かせてひるませる'], グランドイリュージョン: ['debuff', '大きな幻で惑わせる'], すてきステッキ: ['buff', '魔法のステッキで味方を強くする'], スリーセブン: ['guts', '大当たりで元気'], Woフォーチュン: ['heal', '幸運で癒す'],
};
// 新しく作ったわざ(攻撃以外が少ない子・タイプで役を縛らない形のために)。どこに入れるか(武器の形のわざ・添えのわざ・技表)は社長が選ぶ
const NEW = {
  Eiki: [['花鎮めの舞', 'buff', '桜の舞で味方の力をそろえる']],
  KenshiMocchi: [['もち心の構え', 'guard', '剣を立てて身を固める']],
  Golem: [['苔むす休息', 'heal', '岩に苔が生えるほどじっと休んで体力を戻す']],
  Zan: [['影走りの息つぎ', 'guts', '影に隠れて息を整える']],
  Mocchi: [['もちもち応援', 'buff', 'もちもちの声で味方を励ます']],
  Tiger: [['たてがみの威嚇', 'debuff', 'たてがみを逆立てて敵をすくませる']],
};
// 段 → ランク(案R1: 今の譜面の段と同じ。通常の流れ 1・2→1 / 3・4→2 / 5・6→3 / 7・8→4 / 9→5、固有の流れ 1〜3→3 / 4〜6→4 / 7〜9→5)
const rankOf = (flow, s) => (flow === 'u' ? (s <= 3 ? 3 : s <= 6 ? 4 : 5) : Math.min(5, Math.ceil(s / 2)));
// 名前の家族(頭の 大・超・メガ・ギガ・テラ などを外した語が同じわざ)
const PRE = ['超炎', '超蒼炎', '超', '大', 'メガ', 'ギガ', 'テラ', 'コズミック', 'コズミッグ', 'ビッグ', 'ダブル', 'トリプル', 'ドリル'];
const stem = (n) => { let x = n; for (const p of PRE) if (x.startsWith(p) && x.length > p.length + 1) { x = x.slice(p.length); break; } return x; };
const lines = [], viol = [], sums = [], fixes = [];
lines.push('# ビートクエストの武器のわざ: 種類とランクの下書き(2026-12-14)', '', '社長に見せる下書き。まだ本体には入れていない。作り直し: `node tools/mode/beat-quest-tech-kind-draft.js --out <このファイル>`', '',
  '- 種類: 攻撃 / 回復 / 強化 / 弱体 / 守り / ガッツ。名前と中身から1本ずつ決めた。同じ名前のわざを持つ子(プラントとオボロゲソウなど)は同じ種類',
  '- ランク: 案R1(段から・今の譜面の段と同じ)。名前の家族(レイ→メガレイ→ギガレイ など)で上がらない所だけ1つ上げた(↑)。( ) は今の技表(モンヒロサクセスのランク)で同じ名前のわざのランク', '- ☆ = 新しく作ったわざ', '');
const tableRows = [];
for (const sp of Object.keys(ctx.H)) {
  const u = ctx.A[sp] && ctx.A[sp].unique; if (!u || !Array.isArray(u.names) || ctx.H[sp].length < 9) continue;
  const tr = {}; for (const t of ctx.T.species[sp] || []) tr[t.name] = t.rank;
  const rows = [...ctx.H[sp].slice(0, 9).map((n, i) => ['n', i + 1, n]), ...u.names.slice(0, 9).map((n, i) => ['u', i + 1, n])];
  const cnt = { atk: 0, heal: 0, buff: 0, debuff: 0, guard: 0, guts: 0 };
  // 名前の家族(頭の 大・超・メガ・ギガ… を外した語が同じわざ)は、段の順(通常 1〜9 → 固有 1〜9)に必ずランクが上がるように、上がらない所だけ上げる(5まで)
  const rk = rows.map(([flow, s2]) => rankOf(flow, s2)), up = rows.map(() => false);
  const fam = {}; rows.forEach(([, , n], i) => { (fam[stem(n)] = fam[stem(n)] || []).push(i); });
  for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) {
    const a = list[j - 1], b = list[j];
    if (rk[b] <= rk[a]) { if (rk[a] >= 5) viol.push(`${ctx.A[sp].name}: ${rows[a][2]}(${rk[a]}) → ${rows[b][2]}(5 で止まる)`); else { rk[b] = rk[a] + 1; up[b] = true; } }
  }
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
