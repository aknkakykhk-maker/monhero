// 技名の言葉と、当てた動きの食い違いを探す(息なのに叩く・剣なのに体当たり、など)。 node name-check.js
'use strict'; const fs = require('fs'), path = require('path'), { FOES } = require('./foe'), M = require('./motions');
// [名前の言葉, 合う動き]。上から順に、はじめに当たった行で見る
const RULE = [
  [/しっぽキック|尻尾/, ['tail', 'kick']], [/息吹|の息|熱い息|吐息|ブレス/, ['breath', 'mist']], [/ビーム|レーザー|光線|レイ$|レイ[^ドジ]?$|メーム/, ['ray', 'light2', 'glare', 'party', 'bbeam']], [/熱視線|にらみ|眼光|魔眼/, ['glare']],
  [/キャノン|大砲|砲$|弾$|ミサイル|バレット|ロケット/, ['cannon', 'needle', 'party', 'flurry', 'kiss']], [/斬|剣よ|ブレード|スラッシュ|一閃|まっぷたつ|の刃|ソード|雷神剣|風神剣|一文字/, ['slash', 'square', 'bcross', 'flurry', 'claw']],
  [/キック|蹴|延髄/, ['kick', 'airroll', 'tail', 'judo']], [/パンチ|拳(?!銃)|掌|ビンタ|はり手|張り手|アッパー|ブロー|なぐ|殴/, ['punch', 'onetwo', 'flurry', 'tail', 'lick', 'bfist', 'cannon', 'charge']], [/かみつ|牙(?!き)|食う|ばくり/, ['bite', 'claw', 'slash', 'flurry']],
  [/ひっかき|爪|クロー|かぎづめ/, ['claw', 'bclaw', 'punch', 'cannon']], [/つき$|突き|くしざし|槍|スピア|ランス/, ['lance', 'flurry', 'judo', 'charge']], [/体当たり|突進|タックル/, ['charge']], [/プレス|ぺったん|つぶ/, ['squash', 'topple']], [/投げ(?!キ)/, ['judo', 'card', 'party', 'bite']],
  [/歌|うた|子守|雄叫び|遠ぼえ|口笛|ソナタ|カノン$|アリア/, ['sing', 'roar', 'heal', 'cannon']], [/ウェーブ|大波|津波|うねり|ハリケーン|タイフーン|ブリザード|吹雪|嵐|旋風|リバー/, ['storm', 'party', 'rain']], [/雷(?!狼)|サンダー|ライトニング/, ['zap', 'slash', 'breath', 'glare', 'party', 'bbeam', 'sing', 'onetwo', 'cannon', 'lance', 'spinner']], [/キッス/, ['kiss', 'bubble', 'party']], [/毒煙|ミスト|霧/, ['mist', 'bubble']], [/針|ニードル/, ['needle']],
];
const L = []; for (const id in FOES) for (const t in FOES[id]) { const [n, rk] = FOES[id][t]; if (n && !['charge', 'pierceCharge'].includes(t)) L.push([`モンバト ${id} ${t}`, n, rk]); } for (const n in M.OF) if (!/^[a-zA-Z0-9]+$/.test(n)) { const k = M.recipeOf(n, false); if (k) L.push(['味方', n, k]); }
const f = path.join(__dirname, '../../../docs/progress/battle-fx-boost-20261222/bq-moves.tsv'); fs.readFileSync(f, 'utf8').trim().split('\n').slice(1).forEach((l) => { const c = l.split('\t'); L.push([`ビークエ ${c[1]}`, c[2], c[7]]); });
const out = new Map(); for (const [w, n, k] of L) { const r = RULE.find(([re]) => re.test(n)); if (r && !r[1].includes(k)) { const key = `${n} … ${k}`; (out.get(key) || out.set(key, []).get(key)).push(w); } } console.log(`見た技 ${L.length}・言葉と動きが合わない ${out.size}`); for (const [k, w] of out) console.log(k, `(${[...new Set(w)].slice(0, 3).join('/')})`);
