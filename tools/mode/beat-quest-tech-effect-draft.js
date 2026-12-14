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
// 種類の表は本体から読む(二重に持たない)
const turnSrc = read('monster-hero/src/parts/39-beat-quest-turn.jsx');
const pick = (name) => { const a = turnSrc.indexOf(`const ${name} = Object.freeze(`); const b = turnSrc.indexOf('});', a); return vm.runInNewContext(`(${turnSrc.slice(a + `const ${name} = Object.freeze(`.length, b + 1)})`); };
const KIND = pick('BEAT_QUEST_TECH_KINDS');
const KIND_NAME = { atk: '攻撃', heal: '回復', buff: '強化', debuff: '弱体', guard: '守り', guts: 'ガッツ' };
const HABIT_NAME = { sure: '精密', crit: '会心', heavy: '重撃', drain: '弱体', eco: '省エネ' };

// ── ① 効果の一覧。v … [熟練0, 熟練5] の仮の数字 / turns … 続くラウンド(0 はその場だけ)/ side … foe(敵にかかる)・ally(味方)・self(自分) ──
const FX = {
  atkDown: { name: '攻撃ダウン', s: '攻↓', side: 'foe', v: [10, 20], u: '%', turns: 2, text: '敵の与えるダメージが減る' },
  defDown: { name: '防御ダウン', s: '防↓', side: 'foe', v: [10, 20], u: '%', turns: 2, text: '敵の受けるダメージが増える' },
  burn: { name: '火傷', s: '火傷', side: 'foe', v: [8, 15], u: '%', turns: 3, text: 'ラウンドの終わりに、当てたダメージの一部を敵に与える' },
  para: { name: '麻痺', s: '麻痺', side: 'foe', v: [10, 20], u: '%', turns: 1, text: '敵の番が最後に回り、攻撃も弱まる' },
  slow: { name: '鈍足', s: '鈍足', side: 'foe', v: [10, 30], u: '', turns: 2, text: '敵の素早さが下がる' },
  pierce: { name: '防御無視', s: '貫通', side: 'self', v: [20, 40], u: '%', turns: 0, text: '敵の防御の一部を無視する' },
  multi: { name: '連撃', s: '連撃', side: 'self', v: [10, 20], u: '%', turns: 0, text: '2回に分けて当たり、合計が増える' },
  crit: { name: '会心アップ', s: '会心', side: 'self', v: [10, 20], u: 'ポイント', turns: 0, text: '会心になりやすい' },
  drain: { name: '吸収', s: '吸収', side: 'self', v: [8, 15], u: '%', turns: 0, text: '与えたダメージの一部で体力が戻る' },
  first: { name: '先制', s: '先制', side: 'self', v: [10, 30], u: '', turns: 2, text: '素早さが上がり、先に動ける' },
  atkUp: { name: '攻撃アップ', s: '攻↑', side: 'ally', v: [10, 20], u: '%', turns: 2, text: '味方全員の与えるダメージが増える' },
  defUp: { name: '防御アップ', s: '防↑', side: 'ally', v: [10, 20], u: '%', turns: 2, text: '味方全員の受けるダメージが減る' },
  guts: { name: 'ガッツ回復', s: 'ガッツ', side: 'self', v: [8, 16], u: '', turns: 0, text: '自分のガッツが戻る' },
  regen: { name: '自然回復', s: '回復', side: 'ally', v: [3, 6], u: '%', turns: 3, text: 'ラウンドの終わりに、味方全員の体力が戻る' },
  taunt: { name: '挑発', s: '挑発', side: 'self', v: [20, 35], u: '', turns: 0, text: '敵に狙われやすくなる(仲間をかばう)' },
  stealth: { name: '隠れ身', s: '隠れ', side: 'self', v: [20, 35], u: '', turns: 0, text: '敵に狙われにくくなる' },
};
// 名前から(上から見て最初に当たった物)。[正規表現, 効果, 理由]
const NAME_RULES = [
  [/桜吹雪|さくら吹雪|花吹雪|火の粉吹雪|キンプン|花粉/, 'atkDown', '舞う物で目をくらませる'],
  [/歌う|ララバイ|子守|ノクターン|眠|夢くい/, 'para', '眠らせて動きを止める'],
  [/炎|火|フレア|ブレイズ|煉獄|熱視線|聖火|クリムゾン|緋|バーン/, 'burn', '火で焼く'],
  [/サンダー|雷|ライトニング|プラズマ|スタナー|ビート/, 'para', '雷で痺れさせる'],
  [/アイス|氷|冷気|ブリザード|コフィン|ホワイト|雪|クリスタル|フリーズ/, 'slow', '冷たさで動きを鈍らせる'],
  [/ヒール|癒|祈|慈悲|奇跡|ミツ|フルーツ|ケーキ|苺|クッキー|キャンディ|グリーンライト|コスモ/, 'regen', '元気が戻る'],
  [/守|ガード|ウォール|ドーム|シールド|盾|ヴェール|合掌|フォーム|ファーム|構え/, 'defUp', '身を固めて守る'],
  [/陽炎|ミラージュ|^影|シャドウ|イリュージョン|テレポート|瞬間移動|神域移動|霞|ミスト/, 'stealth', '姿を消す・紛れる'],
  [/ゆうわく|求愛|ぴろぴろ|ベロ|メロメロ|ダイスキ|なげキッス/, 'taunt', '敵の気を引きつける'],
  [/キス|キッス|くちづけ|捕食|食う|かみつき|吸|ブラッド|ヴェノム|ぺろ|なめ/, 'drain', '吸い取る・食べる'],
  [/魂|気合|ガッツ|なめろう|スリーセブン|フォーチュン|コイン|ハミング|運命/, 'guts', '気持ちが上がる'],
  [/歌|ソング|メロディ|ライブ|ワルツ|ベル|鐘|ファンファーレ|パレード|アンコール|タクト|音符|ハーモニー|誓い|目醒め|ブースト|パワー|ステッキ|ツリー|クリスマス|シャワー/, 'atkUp', '味方を盛り上げる'],
  [/叫|おんぱ|おんば|咆哮|サケビ|びっくり|ドクロ|威嚇|ボイス|おなら|放屁|屁|花粉|キンプン|ツバ|タン|おとしもの|暗けい|フラフラ|オーロラハック|裁き|断罪|真理/, 'atkDown', 'ひるませて弱らせる'],
  [/連|ダブル|トリプル|ツイン|デュアル|2連|3連|乱れ|マシンガン|ワンツー|ワン・ツー|コンビネーション|グリンネーション|千|六華|乱舞|ストリーム|チェイン|ロール|5|双|ダンス|ラッシュ|∞/, 'multi', '何度も当たる'],
  [/突進|たいあたり|体当たり|瞬|ソニック|石火|リープ|ドライブ|空中|飛び|翔|ジャンプ/, 'first', '素早く飛び込む'],
  [/刺|針|ドリル|貫|穿|アロー|ショット|バレット|レイ|ビーム|光線|突き|ナイフ|荊/, 'pierce', '守りを貫く'],
  [/斬|刃|閃|爪|クロウ|牙|ブレード|ソード|エッジ|居合|ひっかき|スラント|クロス|ストライク|裂/, 'crit', '鋭い一撃'],
  [/岩|隕石|メテオ|落とし|落下|プレス|たおれこみ|大玉|転がし|地震|ハンマー|ボム|爆|バスター|砲|破壊|ノヴァ|バン|ビッグ|噴|揺らせ|水爆|スタンプ/, 'defDown', '重さで守りを崩す'],
];
// 2つ目: 種類・型から(重なったら FALLBACK の順に次へ)
const BY_KIND = { heal: 'regen', buff: 'atkUp', debuff: 'atkDown', guard: 'taunt', guts: 'first' };
const BY_HABIT = { sure: 'pierce', crit: 'crit', heavy: 'defDown', drain: 'atkDown', eco: 'guts' };
const FALLBACK = { atk: ['defDown', 'crit', 'atkDown', 'pierce', 'guts', 'first', 'drain'], sup: ['defUp', 'guts', 'regen', 'atkUp', 'first', 'stealth', 'atkDown'] };
// 3つ目: モンスターの個性(一言の理由つき)
const SPECIES = {
  Mocchi: ['atkUp', 'みんなを元気づけるもち', 'guts', 'もちもちの粘り'], Golem: ['taunt', '大きな体で仲間をかばう', 'defUp', '岩の体'], Ham: ['multi', '拳法の連続技', 'first', '身軽な拳法家'],
  Pixie: ['para', '雷の妖精', 'pierce', '光線で貫く'], Mia: ['atkUp', '歌で盛り上げるアイドル', 'regen', '歌で癒す'], Pandora: ['drain', '天使と悪魔の両方の力を吸う', 'defDown', '光と闇で崩す'],
  Suezo: ['taunt', '大きな目で敵の気を引く', 'stealth', 'テレポートで消える'], Tiger: ['first', '素早い狼', 'crit', '鋭い牙'], Monol: ['defUp', '固い板の体', 'taunt', '大きな板で引きつける'],
  Oboro: ['drain', '食べて力にする花', 'atkDown', '花粉で弱らせる'], Plant: ['regen', '植物の生命力', 'drain', '根で吸い上げる'], Zan: ['stealth', '影に消える', 'crit', '影からの一撃'],
  Eiki: ['multi', '舞うように斬る剣士', 'crit', '桜の一閃'], Mitarashi: ['burn', '焼いた炎のもち', 'atkUp', 'みんなを元気づけるもち'], KenshiMocchi: ['crit', '剣の腕前', 'multi', '連続の剣技'],
  Ark: ['regen', '聖なる祈り', 'defUp', '聖なる守り'], Iblis: ['atkDown', '闇の力で弱らせる', 'drain', '闇が力を吸う'], Snegurochka: ['slow', '雪の娘', 'defUp', '氷の守り'],
  Undine: ['defUp', '水の守り', 'regen', '水の癒し'], Yaobikuni: ['regen', '不老の人魚', 'drain', '命を分けてもらう'], Yggdrasil: ['regen', '世界樹の命', 'guts', '大樹の力'],
  MelWhip: ['guts', '甘い物で元気', 'regen', 'お菓子で元気が戻る'], Melody: ['atkUp', 'メロディで盛り上げる', 'regen', 'やさしい調べ'], Kuromy: ['atkDown', '悪夢で弱らせる', 'para', '悪夢で動けなくする'],
  Illumine: ['pierce', '武器の達人', 'crit', '鋭い技'], Dreamy: ['para', '子守歌で眠らせる', 'regen', '甘い夢'], Kyubi: ['burn', '狐火', 'stealth', '化かして紛れる'],
  Orihime: ['taunt', '惹きつける織姫', 'regen', 'くちづけで癒す'], Ghost: ['crit', '運試しの大当たり', 'guts', '当たりで元気'], Spooky: ['atkDown', 'おどかしてひるませる', 'crit', '運試しの大当たり'],
};
// ③ レア度ごとの数(案)と数字の倍率(エピック・伝説は ×1.25)
const RARITY = { N: { name: 'ふつう', n: 1, mul: 1 }, U: { name: 'レア', n: 2, mul: 1 }, R: { name: 'エピック', n: 2, mul: 1.25 }, L: { name: '伝説', n: 3, mul: 1.25 } };

// 武器の形のわざ(20)・添えのわざ(4)・新しく作ったわざ(6)。役目(role)と型から [1つ目, 2つ目, 3つ目]。設計 §14-2 の「形で1つ決まっている」を1つ目にした
const ROLE_FX = { sure: 'pierce', eco: 'multi', tap: 'multi', guts: 'guts', heal: 'regen', outer: 'pierce', streak: 'multi', first: 'first', hold: 'defUp', heavy: 'defDown', all: 'defDown', stall: 'slow', cheer: 'atkUp', crit: 'crit', flick: 'crit', twice: 'multi', element: 'pierce', drain: 'drain', guard: 'defUp' };
const weaponSrc = read('monster-hero/src/parts/39-beat-quest-weapon.jsx');
const FORMS = [...weaponSrc.matchAll(/id: '(\w+)', name: '([^']+)', n: \d, u: \d, freq: '\w+', f: Object\.freeze\(\{ name: '([^']+)', habit: '(\w+)', role: '(\w+)' \}\)/g)].map((m) => ({ id: m[1], form: m[2], name: m[3], habit: m[4], role: m[5] }));
const EXTRAS = [...weaponSrc.matchAll(/\{ id: '(\w+)', name: '([^']+)', habit: '(\w+)', role: '(\w+)' \}/g)].map((m) => ({ id: m[1], name: m[2], habit: m[3], role: m[4] }));
const NEW_T = pick('BEAT_QUEST_NEW_TECHS');
const SORT_FX = { buff: 'atkUp', guard: 'defUp', heal: 'regen', guts: 'guts', debuff: 'atkDown' };
const nameRule = (n) => { for (const [re, fx, why] of NAME_RULES) if (re.test(n)) return [fx, why]; return null; };
// わざ1つの効果の並び(3つ)。[効果, 決め方, 理由]
const effectsOf = (sp, name, habit) => {
  const kind = KIND[name] ? KIND[name][0] : 'atk', out = [], fb = FALLBACK[kind === 'atk' || kind === 'debuff' ? 'atk' : 'sup'];
  const has = (f) => out.some((x) => x[0] === f);
  // 重なったら次の候補(種類に合う並び)。理由は「重なりで次」
  const push = (fx, how, why) => { if (!has(fx)) { out.push([fx, how, why]); return; } const f = fb.find((x) => !has(x)); out.push([f, `${how}が重なり→次`, '']); };
  const nr = nameRule(name);
  const second = kind !== 'atk' ? [BY_KIND[kind], `種類「${KIND_NAME[kind]}」`, KIND[name][1]] : [BY_HABIT[habit] || 'defDown', `型「${HABIT_NAME[habit] || '—'}」`, ''];
  if (nr) { push(nr[0], '名前', nr[1]); push(second[0], second[1], second[2]); }
  else { push(second[0], second[1], second[2]); push(kind !== 'atk' && BY_HABIT[habit] ? BY_HABIT[habit] : fb[0], kind !== 'atk' ? `型「${HABIT_NAME[habit] || '—'}」` : '型の次', ''); }
  const S = SPECIES[sp] || ['defDown', '', 'crit', ''];
  if (!has(S[0])) out.push([S[0], '個性', S[1]]); else push(S[2], '個性', S[3]);
  return out;
};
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
const roleFx = (sp, first, habit, kindSort) => { const out = [first]; const add = (f) => { const fb = FALLBACK[kindSort === 'atk' ? 'atk' : 'sup']; out.push(out.includes(f) ? fb.find((x) => !out.includes(x)) : f); };
  add(kindSort === 'sup' ? FALLBACK.sup.find((x) => !out.includes(x)) : BY_HABIT[habit] || 'defDown'); const S = SPECIES[sp] || ['defDown', '', 'crit', '']; add(out.includes(S[0]) ? S[2] : S[0]); return out; };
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
//   案: 威力の分 max(6, guts × 1.2) + 効果の分 Σ(重み × (1 + 0.1 × 熟練) × レア度の倍率)・省エネは全部を半分・上限 95(満タンからなら必ず撃てる)
const GW = { atkDown: 6, defDown: 6, burn: 7, para: 6, slow: 4, pierce: 5, multi: 6, crit: 4, drain: 5, first: 3, atkUp: 8, defUp: 7, guts: 4, regen: 8, taunt: 2, stealth: 2 };
const G = { max: 100, regen: 5, rest: 45, rounds: 4, cap: 95, filler: 10 };
const costNow = (guts, habit) => { const g = Math.max(8, Math.round(guts * 1.5)); return habit === 'eco' ? Math.round(g / 2) : g; };
const costNew = (guts, habit, fx, mastery = 0, mul = 1) => { let g = Math.max(6, Math.round(guts * 1.2)) + fx.reduce((n, f) => n + GW[f] * (1 + 0.1 * mastery) * mul, 0); g = Math.min(G.cap, Math.round(g)); return habit === 'eco' ? Math.round(g / 2) : g; };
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
  `- 案: 使うガッツ = **威力の分** max(6, guts × 1.2) + **効果の分** Σ(効果の重み × (1 + 0.1 × 熟練) × レア度の倍率)。省エネは全部を半分。**上限 ${G.cap}**(満タンからなら必ず撃てる)`,
  '- 威力の分を ×1.5 → ×1.2 に下げた分を、効果の分に回した形(効果1つの自身のわざは今とほぼ同じ・効果3つの伝説は重くなる)', '',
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
