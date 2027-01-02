// ── ビートクエストの、じっと立つ姿の待機の動き(社長 r1226-850「立ち絵が止まってるから少し待機モーションほしいね」) ──
// 出す所は BeatQuestAnchoredBodyImage(39-beat-quest-body-place.jsx)の1か所だけ。見せるだけで、保存・戦いの計算には触らない
//   息 … 足もとを止めて、体・武器・装備を1枚のまま、ごく少し伸び縮みさせる。装備を着けた姿が出たら、止まった形からゆっくり始まる
//   揺れ … 尻尾・耳・羽・花と、体の後ろのマントを、付け根を軸に少しだけ揺らす。先にいつもの1枚を出し、見えている間に裏で切り分けて、できたら重ねた絵(<bq-idle>)と入れ替える。揺れは止まった姿から、ゆっくり始まる
// いつもの1枚の <img> は、場所と大きさの元としてそのまま残す(入れ替えた後は visibility だけ隠す)。影などの filter は重ねた絵の全体に1度だけ掛けるので、継ぎ目に影は出ない
// 動かすのは transform だけ(Web Animations)。芯の置き場と大きさは translate・scale の個別の指定なので、ぶつからない
// 止める時: 画面の外・上に窓が重なった時・画面を閉じている時・端末の「動きを減らす」・設定の「待機中の動き」が止める・場面の側に動きがある絵(戦い・跳ねる所)
const BEAT_QUEST_STAND_IDLE = 'B'; // '' 止める / 'A' 息だけ / 'B' 息と揺れ(窓口が B に決めた)
const BEAT_QUEST_IDLE_READY = Object.freeze(['Mocchi', 'Tiger', 'Suezo']); // 動きができて、社長の OK が出た種族だけを動かす。ほかは止まったまま(切り分けもしない)
const beatQuestIdleMode = (sp) => (typeof window !== 'undefined' && typeof window.__mhBqIdle === 'string' ? window.__mhBqIdle /* 道具で見る時は、全部の種族 */ : BEAT_QUEST_IDLE_READY.includes(sp) ? BEAT_QUEST_STAND_IDLE : '');
// 1体の動きは、BEAT_QUEST_IDLE_T の長さの1本のくり返しにまとめる: 息(n 回)+ 体重移動 + 1回のしぐさ(社長 r1226-867「待機モーション地味だね」)。並びの3体は3分の1ずつずらすので、しぐさは同時にならない
//   動きを足し合わせる(composite)形にしないわけ … 一度でも足し合わせると、済んだ後も毎コマ画面の計算が残る
// 型は本編の待機(MONSTER_IDLE_RIGS の body)と同じ分け方。n 息の回数 / sx・sy 吸った時の横・縦の伸び(体の大きさに対して) / sway 体重移動(足もとを止めて、上だけ左右へ。度) / wob 息の後のぷるん / lift 宙に浮く子の上下 / act しぐさ
const BEAT_QUEST_IDLE_T = 10200;
const BEAT_QUEST_IDLE_KINDS = Object.freeze({
  jelly: { n: 4, sx: -0.03, sy: 0.055, sway: 1.4, wob: 0.006, act: 'hop' }, breathe: { n: 3, sx: 0.014, sy: 0.048, sway: 1.5, act: 'shake' }, hop: { n: 4, sx: -0.032, sy: 0.052, sway: 1.2, wob: 0.014, act: 'tilt' },
  slab: { n: 2, sx: 0, sy: 0.00001 /* 0 にすると割り算ができない */, sway: 0.5, lift: 0.03, act: 'rock' }, // 板(モノリス)。伸び縮みさせない
  heavy: { n: 2, sx: 0.016, sy: 0.034, sway: 1.5, act: 'stomp' }, sway: { n: 3, sx: 0.006, sy: 0.034, sway: 2.2, act: 'stretch' }, hover: { n: 3, sx: 0.008, sy: 0.03, sway: 1.2, lift: 0.035, act: 'rise' }, glide: { n: 3, sx: 0.008, sy: 0.032, sway: 1.5, lift: 0.03, act: 'rise' }, drift: { n: 2, sx: 0.004, sy: 0.02, sway: 1.3, lift: 0.035, act: 'tilt' }, swim: { n: 3, sx: -0.01, sy: 0.03, sway: 2, lift: 0.03, act: 'stretch' },
});
// しぐさ。[進み(0〜1), 値] の点をなめらかにつなぐ。ms 長さ / y 跳ねる高さ / sy 縦の伸び(横は sx。書かなければ逆へ 0.6倍) / rot 傾き / skew 上だけ左右へ / tail 部位の揺れを何倍にするか
const BEAT_QUEST_IDLE_ACTS = Object.freeze({
  hop: { ms: 1250, y: [[0, 0], [0.22, 0], [0.43, 0.11], [0.64, 0], [1, 0]], sy: [[0, 0], [0.18, -0.11], [0.33, 0.08], [0.5, 0.02], [0.63, 0.04], [0.71, -0.14], [0.84, 0.06], [0.93, -0.02], [1, 0]] },
  shake: { ms: 1400, sy: [[0, 0], [0.16, -0.045], [0.3, -0.02], [0.74, -0.015], [0.87, 0.045], [1, 0]], rot: (u) => 1.6 * Math.sin(u * Math.PI * 2 * 6.5 + 0.9) * Math.sin(Math.PI * Math.max(0, Math.min(1, (u - 0.14) / 0.64))), skew: (u) => 5.4 * Math.sin(u * Math.PI * 2 * 6.5) * Math.sin(Math.PI * Math.max(0, Math.min(1, (u - 0.14) / 0.64))) ** 0.7, tail: [[0, 1], [0.2, 1.3], [0.8, 1.45], [1, 1]] },
  tilt: { ms: 1500, rot: [[0, 0], [0.1, -2], [0.32, 11], [0.56, 11.5], [0.74, -4.5], [0.87, 1.4], [1, 0]], sy: [[0, 0], [0.3, -0.03], [0.56, -0.04], [0.74, 0.1], [0.86, -0.04], [1, 0]] },
  stomp: { ms: 1500, sy: [[0, 0], [0.3, 0.04], [0.5, 0.05], [0.62, -0.05], [0.75, 0.012], [1, 0]], skew: [[0, 0], [0.3, 1.6], [0.5, 1.8], [0.62, 0], [1, 0]], sx: [[0, 0], [0.5, 0.012], [0.62, 0.02], [1, 0]] },
  rock: { ms: 1900, rot: [[0, 0], [0.22, -3.5], [0.5, 3], [0.74, -1.2], [1, 0]], y: [[0, 0], [0.3, 0.02], [0.6, 0.015], [1, 0]] },
  stretch: { ms: 1500, sy: [[0, 0], [0.2, -0.04], [0.5, 0.07], [0.68, 0.06], [0.84, -0.02], [1, 0]], rot: [[0, 0], [0.5, 3], [0.68, -3], [1, 0]], tail: [[0, 1], [0.5, 1.4], [1, 1]] },
  rise: { ms: 1500, y: [[0, 0], [0.2, -0.01], [0.5, 0.06], [0.68, 0.055], [1, 0]], sy: [[0, 0], [0.2, -0.03], [0.5, 0.03], [1, 0]], sx: [[0, 0], [0.5, 0.02], [1, 0]], tail: [[0, 1], [0.35, 1.5], [0.7, 1.4], [1, 1]] },
});
const BEAT_QUEST_IDLE_KIND_OF = Object.freeze({ Mitarashi: 'jelly', Monol: 'slab' }); // 本編と違う型にする子
const beatQuestIdleKind = (sp) => { const r = typeof MONSTER_IDLE_RIGS === 'object' && Object.hasOwn(MONSTER_IDLE_RIGS, sp) ? MONSTER_IDLE_RIGS[sp] : null; return BEAT_QUEST_IDLE_KINDS[BEAT_QUEST_IDLE_KIND_OF[sp] || (r ? r.body : 'breathe')] || BEAT_QUEST_IDLE_KINDS.breathe; };
// ── 足を止めて立つ子(四つ足など)の動き。社長 r1226-870「ライガーだけ違和感」 ──
// 1枚のまま伸び縮みさせると、足がゴムに見える。体を横の帯に分け、feet より下は止めたまま、胸 → 首 → 頭の順に、下の帯の続きへ少しずつ動きを足す(帯の境目は、いつもつながる)
//   数字は、どれも絵(正方形)の中の割合。x 首の芯 / feet 止める足の上のはし / chest 胸の上のはし / chin あごの下(ここから上は形を変えず、頭として動く。くわえた武器も頭と同じ動き)
//   tail しっぽの節。付け根から先へ、曲がる所の点を並べる(節の境目は、しっぽの向きと直角に切る。節ごとに少しずつ遅れて曲がる)
//   s 動きの型(BEAT_QUEST_IDLE_STANDS)/ cut: false 部位(腕など)は切り分けない
// 手で武器を持つ子の頭は回さない(頭の横にある武器や手が、体から離れるため)。横ずれと上下だけなら、同じ高さの物は、いっしょに動く
const BEAT_QUEST_IDLE_SPINES = Object.freeze({
  Tiger: { s: 'beast', x: 0.5, feet: 0.645, chest: 0.545, chin: 0.452, tail: [[0.655, 0.56], [0.69, 0.567], [0.725, 0.565], [0.76, 0.555], [0.795, 0.537], [0.83, 0.513], [0.865, 0.483], [0.9, 0.45]] },
  Golem: { s: 'heavy', x: 0.5, feet: 0.66, chest: 0.36, chin: 0.25, cut: false }, // 腕を切り分けて揺らすと、肩の境目に段が見える
  Ham: { s: 'stand', x: 0.5, feet: 0.82, chest: 0.62, chin: 0.47 }, Pixie: { s: 'stand', x: 0.5, feet: 0.64, chest: 0.42, chin: 0.325 }, Mia: { s: 'stand', x: 0.5, feet: 0.66, chest: 0.43, chin: 0.3 }, Pandora: { s: 'stand', x: 0.5, feet: 0.68, chest: 0.43, chin: 0.32 },
  Kyubi: { s: 'stand', x: 0.52, feet: 0.74, chest: 0.43, chin: 0.33 }, Orihime: { s: 'stand', x: 0.5, feet: 0.76, chest: 0.45, chin: 0.33 }, Eiki: { s: 'stand', x: 0.5, feet: 0.74, chest: 0.4, chin: 0.2 },
  Zan: { s: 'stand', x: 0.5, feet: 0.66, chest: 0.44, chin: 0.28 }, Illumine: { s: 'stand', x: 0.5, feet: 0.74, chest: 0.42, chin: 0.33 }, Dreamy: { s: 'stand', x: 0.47, feet: 0.76, chest: 0.45, chin: 0.27 },
  Undine: { s: 'swim', x: 0.5, feet: 0.8, chest: 0.42, chin: 0.255 }, Snegurochka: { s: 'swim', x: 0.5, feet: 0.8, chest: 0.46, chin: 0.285 }, Yaobikuni: { s: 'swim', x: 0.5, feet: 0.8, chest: 0.42, chin: 0.24 },
  MelWhip: { s: 'ride', x: 0.52, feet: 0.7, chest: 0.5, chin: 0.37 }, Yggdrasil: { s: 'ride', x: 0.5, feet: 0.6, chest: 0.47, chin: 0.37 }, Melody: { s: 'ride', x: 0.5, feet: 0.86, chest: 0.66, chin: 0.5 }, Kuromy: { s: 'ride', x: 0.52, feet: 0.86, chest: 0.68, chin: 0.56 }, // 乗り物・ケーキ・いちごの下の方は止める
});
const beatQuestIdleSpine = (sp) => (!beatQuestPuppetOf(sp) && Object.hasOwn(BEAT_QUEST_IDLE_SPINES, sp) ? BEAT_QUEST_IDLE_SPINES[sp] : null);
// n 息の回数・lift 頭の上がる高さ(絵の中の割合)・wide 胸の横のふくらみ・late 頭が胸に遅れる時間(くり返しの中の割合) / lean ゆっくりした体重移動(胸と首の傾き。度)・nod 首のかしげ(度) / bars 胸と首の帯の数
// しぐさ … ms 長さ・shake 首を左右に2回ふる時の傾き(度)・slide 首の横ずれ(度)・deep 深呼吸(lift の何倍、さらに上がるか) / carry 切り分けた部位を、体の帯に付いて動かす
const BEAT_QUEST_IDLE_STANDS = Object.freeze({
  // しっぽ: tail 先の振れ(度)・m 1周の往復(4回 = 1往復2.55秒)・lag 節ごとの遅れ・swing 振れの大きさ(首をふる間は控え、済んでから1回大きく。その後は止まる間)
  beast: { n: 3, lift: 0, wide: 0, /* 胸と首は伸び縮みさせない(社長 r1226-875) */ late: 0.018, lean: 2.6, nod: 0.8, bars: [3, 5], shake: 6.4, slide: 11, deep: 0, ms: 1600, tail: 32, m: 4, lag: 0.0062, swing: [[0, 0.04], [0.09, 0.5], [0.22, 0.55], [0.34, 0.4], [0.47, 0.5], [0.55, 0.2], [0.63, 0.25], [0.7, 1], [0.8, 1], [0.9, 0.05], [1, 0.04]] },
  stand: { n: 3, lift: 0.012, wide: 0.007, late: 0.014, lean: 2, nod: 0, bars: [3, 2], shake: 0, slide: 9, deep: 1.1, ms: 1900 },
  heavy: { n: 2, lift: 0.012, wide: 0.007, late: 0.02, lean: 1.7, nod: 0, bars: [3, 2], shake: 0, slide: 5, deep: 1.2, ms: 2300 },
  swim: { n: 3, lift: 0.012, wide: 0.004, late: 0.03, lean: 3, nod: 0, bars: [4, 2], shake: 0, slide: 8, deep: 1, ms: 1900 },
  ride: { n: 3, lift: 0.012, wide: 0.006, late: 0.02, lean: 2.4, nod: 0, bars: [3, 2], shake: 0, slide: 7, deep: 1, ms: 1900 },
});
// t(0〜1)の形。lift 持ち上がり(0〜1。深呼吸はその上) / lean 体重移動 / turn 首の傾き(度) / slide 首の横ずれ(度)
const beatQuestIdleStandAt = (S, t0, side) => {
  const t = ((t0 % 1) + 1) % 1, pi = Math.PI * 2, ph = t * S.n % 1, u = (t - BEAT_QUEST_IDLE_ACT_AT) * BEAT_QUEST_IDLE_T / S.ms, on = u > 0 && u < 1, w = on ? Math.sin(Math.PI * u) ** 0.6 * Math.sin(u * pi * 2) : 0, calm = on && S.deep ? Math.max(0, 1 - Math.sin(Math.PI * u) * 1.5) : 1;
  return { lift: (ph < 0.44 ? beatQuestIdleTween([[0, 0], [1, 1]], ph / 0.44) : beatQuestIdleTween([[0, 1], [1, 0]], (ph - 0.44) / 0.56)) * calm + (on && S.deep ? S.deep * beatQuestIdleTween([[0, 0], [0.2, -0.5], [0.5, 1.9], [0.68, 1.8], [0.9, -0.15], [1, 0]], u) : 0), lean: S.lean * Math.sin(t * pi) * side, turn: (S.nod * Math.sin(t * pi * 2 + 0.6) + S.shake * w) * side, slide: S.slide * w * side };
};
const beatQuestIdleTailAt = (S, t0) => { const t = ((t0 % 1) + 1) % 1, v = Math.sin((t - 0.63) * S.m * Math.PI * 2) * beatQuestIdleTween(S.swing, t); return -S.tail * (v > 0 ? v : v * 0.6); }; // 上へ大きく、下へは控えめに
// つながった帯の形。P 曲がる所の点(先へ向かう順)・M 帯ごとの { rot 傾き, skew 横ずれ, sx, sy }。帯の先のはしは、次の帯の根もとになる
const beatQuestIdleChain = (P, M, to = null) => { const out = [], r = Math.PI / 180; let [x, y] = P[0]; for (let i = 0; i < M.length; i++) { const { rot = 0, skew = 0, sx = 1, sy = 1 } = M[i], p = P[i]; if (to) to.push([x, y]); out.push(`translate(${(x - p[0]).toFixed(2)}px,${(y - p[1]).toFixed(2)}px) rotate(${rot.toFixed(3)}deg) skewX(${skew.toFixed(3)}deg) scale(${sx.toFixed(4)},${sy.toFixed(4)})`); if (!P[i + 1]) break; const a = (P[i + 1][0] - p[0]) * sx, b = (P[i + 1][1] - p[1]) * sy, q = a + Math.tan(skew * r) * b, c = Math.cos(rot * r), s = Math.sin(rot * r); x += q * c - b * s; y += q * s + b * c; } return out; };
// 体の帯。下から順に、胸・首・頭1本。P … 帯の下のはし(絵の画素)・unit 絵の1辺
const beatQuestIdleBody = (sp, at) => { const Q = beatQuestIdleSpine(sp); if (!Q) return null; const S = BEAT_QUEST_IDLE_STANDS[Q.s], [c, n] = S.bars, y = []; for (let i = 0; i < c; i++) y.push(Q.feet + (Q.chest - Q.feet) * i / c); for (let i = 0; i <= n; i++) y.push(Q.chest + (Q.chin - Q.chest) * i / n); const P = y.map((v) => at(Q.x, v)), unit = at(1, 0)[0] - at(0, 0)[0], rad = Math.PI / 180; return { S, P, unit, tail: !!Q.tail, side: (P[0][1] - P[c + n][1]) * Math.tan(S.lean * rad) + (P[c][1] - P[c + n][1]) * 0.7 * Math.tan(S.slide * rad) + 0.3 * unit * Math.sin(S.shake * rad) /* 頭が横へ動く、いちばん大きい量 */ }; };
// 全部の帯の形を、くり返しの全部の所で。fy・fx 枠までの空きが足りない時に、上・横の動きを小さくする倍率。戻り値の go(x, y) … 絵の中のその高さの物が、体に付いて動く量(部位の付け根に使う)
const beatQuestIdleBodyKeys = (B, side, fx, fy) => {
  const S = B.S, [c, n] = S.bars, all = B.P.map(() => []), hc = B.P[0][1] - B.P[c][1], hn = B.P[c][1] - B.P[c + n][1], L = S.lift * B.unit * fy, moves = [];
  for (let k = 0; k <= BEAT_QUEST_IDLE_KEYS; k++) {
    const t = k / BEAT_QUEST_IDLE_KEYS, now = beatQuestIdleStandAt(S, t, side), late = beatQuestIdleStandAt(S, t - S.late, side), up = now.lift * L * 0.85, top = late.lift * L;
    const M = B.P.map((_, i) => { if (i < c) { const f = (i + 1) / c; return { skew: -now.lean * fx * f, rot: 0, sx: 1 + S.wide * now.lift * f, sy: 1 + up * (2 * (i + 0.5) / c / c) * c / hc }; } const j = i - c, f = Math.min(1, (j + 1) / (n + 1)), q = beatQuestIdleStandAt(S, t - S.late * f, side); return { rot: q.turn * fx * f * f * (3 - 2 * f), skew: i < c + n ? -(now.lean + q.slide * Math.sin(Math.PI * (j + 0.5) / n)) * fx : 0, sx: 1 + S.wide * now.lift * (1 - f), sy: i < c + n ? 1 + (top - up) / hn : 1 }; });
    const to = []; beatQuestIdleChain(B.P, M, to).forEach((v, i) => all[i].push({ transform: v })); moves.push([M, to]);
  }
  all.go = (x, y) => { let i = -1; while (i < B.P.length - 1 && B.P[i + 1][1] >= y) i++; return moves.map(([M, to]) => { if (i < 0) return [0, 0]; const { rot, skew, sx, sy } = M[i], r = Math.PI / 180, a = (x - B.P[i][0]) * sx, b = (y - B.P[i][1]) * sy, q = a + Math.tan(skew * r) * b, C = Math.cos(rot * r), D = Math.sin(rot * r); return [to[i][0] + q * C - b * D - x, to[i][1] + q * D + b * C - y]; }); };
  return all;
};
const beatQuestIdleTailKeys = (S, P, fx) => { const n = P.length, w = P.map((_, i) => 0.8 + i), sum = w.reduce((a, b) => a + b, 0), all = P.map(() => []); for (let k = 0; k <= BEAT_QUEST_IDLE_KEYS; k++) { let rot = 0; const M = P.map((_, i) => { const a = beatQuestIdleTailAt(S, k / BEAT_QUEST_IDLE_KEYS - i * S.lag) * w[i] / sum; return { rot: (rot += a > 0 ? a * fx : a) }; }); beatQuestIdleChain(P, M).forEach((v, i) => all[i].push({ transform: v })); } return n ? all : []; };
const beatQuestIdleTween = (pts, u, none = 0) => { if (!pts) return none; if (typeof pts === 'function') return pts(u); let i = 1; while (i < pts.length - 1 && pts[i][0] < u) i++; const [a, p] = pts[i - 1], [b, q] = pts[i], v = Math.max(0, Math.min(1, (u - a) / (b - a || 1))); return p + (q - p) * v * v * (3 - 2 * v); };
const BEAT_QUEST_IDLE_ACT_AT = 0.5; // くり返しの中の、しぐさが始まる所
// t(0〜1)の形 → [上へ, 上だけ左右へ(度), 傾き(度), 横の伸び, 縦の伸び, 部位の揺れの倍率]。side しぐさの向き(1・-1。枠の内側へ傾ける)
const beatQuestIdlePose = (K, t, side) => {
  const A = BEAT_QUEST_IDLE_ACTS[K.act], u = (t - BEAT_QUEST_IDLE_ACT_AT) * BEAT_QUEST_IDLE_T / A.ms, on = u > 0 && u < 1, calm = on ? Math.max(0, 1 - Math.sin(Math.PI * u) * 1.6) : 1, ph = t * K.n % 1, pi = Math.PI * 2;
  const in9 = ph < 0.42 ? beatQuestIdleTween([[0, 0], [1, 1]], ph / 0.42) : beatQuestIdleTween([[0, 1], [1, 0]], (ph - 0.42) / 0.58), wob = K.wob ? K.wob * Math.sin(ph * pi * 3) * Math.sin(ph * Math.PI) : 0, b = (in9 * K.sy + wob) * calm, k = K.sx / K.sy;
  const sy = on ? beatQuestIdleTween(A.sy, u) : 0, sx = on ? (A.sx ? beatQuestIdleTween(A.sx, u) : -0.6 * sy) : 0;
  return [(K.lift ? K.lift * (0.5 - 0.5 * Math.cos(t * K.n * pi)) * calm : 0) + (on ? beatQuestIdleTween(A.y, u) : 0), (K.sway * Math.sin(t * pi * 2) * calm + (on ? beatQuestIdleTween(A.skew, u) : 0)) * side, (on ? beatQuestIdleTween(A.rot, u) : 0) * side, 1 + b * k + sx, 1 + b + sy, on ? beatQuestIdleTween(A.tail, u, 1) : 1];
};
const BEAT_QUEST_IDLE_KEYS = 200; // 1本のくり返しを、いくつの形で書くか(およそ50ms に1つ。間は画面がなめらかにつなぐ)
const BEAT_QUEST_IDLE_SWING = Object.freeze({ wag: 1.85, swing: 1.3, swingIn: 1.3, flapL: 1, flapR: 1, twitch: 1.2, bob: 1.6, cape: 1 }); // 本編の戦いの待機の、何倍に揺らすか
const BEAT_QUEST_IDLE_CALM = Object.freeze({ Ham: 0.65, Spooky: 0.55, Kuromy: 0.5 }); // 大きく揺らすと、切り分けの境目が輪郭に1px ほどの段になって見える子は、さらに小さく

// ── 絵の切り分け(見えている姿の分だけ・1枚につき1度) ──
// beatQuestBakeArt が、焼いた絵の URL ごとに作り方(make)を置いていく。体の後ろの装備(マント)がある時だけ、もう1度同じ絵を作り、後ろを分けて受け取る。無ければ、出ている絵からそのまま切り分ける
const beatQuestIdleBox = new Map(); // いつもの1枚の URL → { sp, side 体の絵の1辺, art ふだんの立ち絵か, rear 体の後ろの装備があるか, make, job 切り分けの約束, cut, refs 出ている数, gone 控えから外れた }
const beatQuestIdleHas = (sp) => { const r = typeof monsterIdleRigOf === 'function' ? monsterIdleRigOf(sp) : null; return !!(r && r.parts.length) || !!beatQuestPuppetOf(sp); }; // 揺らす部位がある種族か
const beatQuestIdleKeep = (url, o) => { beatQuestIdleBox.set(url, { ...o, job: null, cut: null, refs: 0, gone: false }); };
const beatQuestIdleFree = (o) => { const c = o.cut; o.cut = null; o.job = null; if (c) for (const u of [c.body, ...c.parts.map((q) => q.url)]) try { URL.revokeObjectURL(u); } catch (_) { /* もう無い */ } };
const beatQuestIdleDrop = (url) => { const o = beatQuestIdleBox.get(url); if (!o) return; beatQuestIdleBox.delete(url); o.gone = true; if (!o.refs) beatQuestIdleFree(o); }; // 出ている間は、絵を消さない
const BEAT_QUEST_IDLE_N = 192; // 重なりを調べる小さな面の1辺
// 体だけの絵(1辺 side)を、装備を着けた絵(1辺 W)の中の場所へ置いた、小さな写し
const beatQuestIdleSmall = (cv, W, side) => { const n = BEAT_QUEST_IDLE_N, c = document.createElement('canvas'), p = (W - side) / 2, k = n / W; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); if (side) g.drawImage(cv, p * k, p * 2 * k, side * k, side * k); else g.drawImage(cv, 0, 0, n, n); return c; };
const beatQuestIdleRead = (c) => { const n = c.width, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, n, n).data; c.width = 0; return d; };
const beatQuestIdleGap = (a, b, i) => Math.abs(a[i + 3] - b[i + 3]) + (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2])) * Math.min(a[i + 3], b[i + 3]) / 255;
// front 体と手前の装備・武器 / back 体の後ろの装備(無ければ null) / plain 装備の無い体の小さな写し(無ければ null)
// 戻り値 … { body 切り分けた後の体の URL, W 絵の1辺, parts [{ url, x, y, w, h 絵の中の四角, o 付け根(四角の中), … }] }(どれも絵の画素)。揺らす物が無ければ null
// 絵をひらくのは、画面を止めない所で先に済ませる(写す時に初めてひらくと、その分だけ画面が止まる)
const beatQuestIdleImg = async (u) => { const im = u ? await msxFxLoadImg(u) : null; if (im && im.decode) await im.decode().catch(() => {}); return im; };
const beatQuestIdleRest = () => new Promise((ok) => setTimeout(ok, 16)); // 1つ済むごとに、画面へ手を返す
// 大きい1枚を写す仕事は、上と下に分けて、間で画面へ手を返す
const beatQuestIdleLay = async (g, im) => { const { width: W, height: H } = g.canvas, h = Math.ceil(H / 2); for (const y of [0, h]) { g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); g.drawImage(im, 0, 0); g.restore(); await beatQuestIdleRest(); } };
const beatQuestIdleCut = async ({ sp, side, art, bare }, front, back, plain, held = null) => {
  const rig = art && typeof monsterIdleRigOf === 'function' ? monsterIdleRigOf(sp) : null, W = front.width, H = front.height, p = (W - side) / 2; const Q = art ? beatQuestIdleSpine(sp) : null, doll = art && !!beatQuestPuppetOf(sp); let list = rig && !doll && !(Q && Q.cut === false) ? rig.parts : []; if (!list.length && !back && !Q && !doll) return null;
  const masks = doll && !beatQuestPuppetOf(sp).parts.some((q) => q.m !== undefined) ? [] : await Promise.all([rig && rig.bodyMask, ...(doll ? rig.parts : list).map((q) => q.mask)].map(beatQuestIdleImg)); if (list.length && masks.some((m) => !m)) { if (!back && !Q) return null; list = []; }
  const d = (art && typeof monsterArtScaleOf === 'function' && monsterArtScaleOf(sp, ALL_PLAYER_MONSTERS[sp].imgUrl, 'object-contain', null)) || { scale: 1, tx: 0, ty: 0 };
  // マスクは「正方形の枠に contain で置いた絵」の場所。焼いた絵では、体の四角(左右 p・上 2p の空きの内側)に当たる
  const at = (x, y) => [p + (0.5 + d.tx + (x - 0.5) * d.scale) * side, p * 2 + (0.5 + d.ty + (y - 0.5) * d.scale) * side], cv = (n = 0) => { const c = document.createElement('canvas'); c.width = n || W; c.height = n || H; return [c, c.getContext('2d')]; };
  const put = (g, m) => { const k = Math.min(1 / m.naturalWidth, 1 / m.naturalHeight), w = m.naturalWidth * k, h = m.naturalHeight * k, [x, y] = at((1 - w) / 2, (1 - h) / 2); g.drawImage(m, x, y, w * side * d.scale, h * side * d.scale); };
  const box = (c) => { const n = 96, a = (() => { const s = document.createElement('canvas'); s.width = s.height = n; s.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0, n, n); return beatQuestIdleRead(s); })(); let l = n, t = n, r = 0, b = 0; for (let i = 0; i < n * n; i++) if (a[i * 4 + 3] > 2) { const X = i % n, Y = (i / n) | 0; if (X < l) l = X; if (X >= r) r = X + 1; if (Y < t) t = Y; if (Y >= b) b = Y + 1; } return r > l ? [Math.max(0, l - 2) / n, Math.max(0, t - 2) / n, Math.min(n, r + 2) / n, Math.min(n, b + 2) / n] : null; };
  const out = async (c, o, more) => { const b = box(c); if (!b) return null; const [l, t, r, q] = [Math.round(b[0] * W), Math.round(b[1] * H), Math.round(b[2] * W), Math.round(b[3] * H)], k = document.createElement('canvas'); k.width = r - l; k.height = q - t; k.getContext('2d').drawImage(c, -l, -t); const url = await beatQuestCanvasUrl(k); return url ? { url, x: l, y: t, w: r - l, h: q - t, o: [o[0] - l, o[1] - t], ...more } : null; };
  // しっぽを、P の点で向きと直角に切り、節を横に並べた1枚にする。となりの節とは over だけ重ねる。bits … 節ごとの { x, y 絵の中の左上, w, at 並べた絵の中の左はし }
  const slice = async (c, o, P, more) => {
    const b = box(c); if (!b) return null; const [L, T, R, D] = [Math.round(b[0] * W), Math.round(b[1] * H), Math.round(b[2] * W), Math.round(b[3] * H)], over = (at(1, 0)[0] - at(0, 0)[0]) * 0.008, n = P.length, far = W * 2;
    const cut9 = P.map((p, i) => { const a = P[Math.max(0, i - 1)], e = P[Math.min(n - 1, i + 1)], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1; return [p[0], p[1], (e[0] - a[0]) / l, (e[1] - a[1]) / l]; }), xs = ([x, y, c9, s9], d) => [T, D].map((v) => x + (d - (v - y) * s9) / c9);
    const bits = P.map((_, i) => { const x0 = i ? Math.max(L, Math.floor(Math.min(...xs(cut9[i], -over)))) : L, x1 = i < n - 1 ? Math.min(R, Math.ceil(Math.max(...xs(cut9[i + 1], over)))) : R; return { x: x0, y: T, w: Math.max(1, x1 - x0) }; }); let wide = 0; for (const q of bits) { q.at = wide; wide += q.w + 2; }
    const k = document.createElement('canvas'), g = k.getContext('2d'); k.width = wide; k.height = D - T; bits.forEach((q, i) => { g.save(); g.beginPath(); g.rect(q.at, 0, q.w, D - T); g.clip(); g.translate(q.at - q.x, -T); const half = ([x, y, c9, s9], d, way) => { g.save(); g.translate(x, y); g.transform(c9, s9, -s9, c9, 0, 0); g.beginPath(); g.rect(way > 0 ? d : d - far, -far, far, far * 2); g.restore(); g.clip(); }; if (i) half(cut9[i], -over, 1); if (i < n - 1) half(cut9[i + 1], over, -1); g.drawImage(c, 0, 0); g.restore(); });
    const url = await beatQuestCanvasUrl(k); return url ? { url, x: L, y: T, w: wide, h: D - T, o, tail: P, bits, ...more } : null;
  };
  // 装備・武器・持ち上げた腕が掛かっている部位は、一緒に切ると装備が割れる。体の後ろにある部位(しっぽ・羽・耳)は、装備の無い体の絵から切り、掛かっている装備は体の側へ残す(under)。腕や髪など、ほかの部位は揺らさない
  const gear = plain ? (() => { const a = beatQuestIdleRead(beatQuestIdleSmall(front, W, 0)), b = beatQuestIdleRead(plain), g = new Uint8Array(a.length / 4); for (let i = 0; i < g.length; i++) g[i] = beatQuestIdleGap(a, b, i * 4) > 90 ? 1 : 0; return g; })() : null;
  const worn = (m) => { if (!gear) return false; const n = BEAT_QUEST_IDLE_N, [c, g] = cv(n); g.scale(n / W, n / H); put(g, m); const a = beatQuestIdleRead(c); let all = 0, hit = 0; for (let i = 0; i < gear.length; i++) if (a[i * 4 + 3] > 60) { all++; if (gear[i]) hit++; } return hit > Math.max(3, all * 0.012) ? hit / all : 0; };
  let under = null; const underOf = async () => { // { body 装備の無い体(同じ場所) , gear 装備だけの形 }
    if (under || !bare) return under; const b = await bare(); if (!b) return null; await rest(); const [bc, bg] = cv(), [gc, gg] = cv(); bg.drawImage(b, p, p * 2, side, side); b.width = 0; await rest(); const h = Math.ceil(H / 4);
    for (let y = 0; y < H; y += h) { const n = Math.min(h, H - y), A = front.getContext('2d').getImageData(0, y, W, n), B = bg.getImageData(0, y, W, n).data, d = A.data; for (let i = 0; i < d.length; i += 4) { const v = beatQuestIdleGap(d, B, i); d[i + 3] = v > 90 ? 255 : v > 40 ? Math.round((v - 40) * 5.1) : 0; } gg.putImageData(A, 0, y); await rest(); }
    return (under = { body: bc, gear: gc }); };
  const rest = beatQuestIdleRest; await rest();
  if (doll) { // 種族ごとの操り人形(39-beat-quest-idle-puppet.jsx)。腕は、武器を持って形が変わっている時は切り分けない
    // 部位の切れ目を、装備・武器がまたいでいる時も切り分けない(動くと、装備が2つに割れて見えるため)。またぐ … 切れ目の内と外の、となり合う点の両方に装備がある所
    const moved = (P, arm) => { if (!gear) return false; if (!Array.isArray(P)) return worn(P) > 0; const n = BEAT_QUEST_IDLE_N, [c, g] = cv(n); g.scale(n / W, n / H); beatQuestPuppetPath(g, P); g.fill(); const a = beatQuestIdleRead(c), on = (i) => a[i * 4 + 3] > 127; let all = 0, hit = 0, cross = 0; for (let i = 0; i < gear.length; i++) { if (on(i) && plain[i * 4 + 3] > 60) { all++; if (gear[i]) hit++; } if (gear[i]) for (const j of [i + 1, i + n]) if (j < gear.length && gear[j] && on(i) !== on(j)) cross++; } return cross > 3 || (arm && all > 0 && hit / all > 0.4); };
    const u9 = gear ? await underOf() : null, d9 = await beatQuestPuppetCut(sp, front, at, { rest, back, masks: masks.length ? { body: masks[0], parts: masks.slice(1), put } : null, skip: moved, bare: u9 && u9.body }), size = [d9.cv.width, d9.cv.height] /* URL にすると面が空になるので、先に読む */, url = await beatQuestCanvasUrl(d9.cv); if (u9) u9.body.width = u9.gear.width = 0; return url ? { body: url, W, parts: [], doll: { ...d9, cv: null, size } } : null;
  }
  const parts = [], [hole, hg] = cv(); // hole … 体から抜く所(部位だけの所。付け根の重なりは体にも残す)
  if (back) { const b = box(back); if (b) { const q = await out(back, [W / 2, (b[1] + (b[3] - b[1]) * 0.12) * H], { anim: 'cape', dur: 1700, delay: 0, layer: 'back' }); if (q) parts.push(q); } }
  for (const [i, q] of list.entries()) {
    const m = masks[i + 1], hit = worn(m), deep = hit > 0; if (deep && (hit > 0.6 || q.layer !== 'back' || !/^(wag|flapL|flapR|twitch)$/.test(q.anim) || !await underOf())) continue; await rest(); const [c, g] = cv(); put(g, m); await rest(); { const [e, x] = cv(); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'destination-out'; put(x, masks[0]); if (deep) x.drawImage(under.gear, 0, 0); hg.drawImage(e, 0, 0); e.width = 0; }
    await rest(); g.globalCompositeOperation = 'source-in'; await beatQuestIdleLay(g, deep ? under.body : front); const o = /(-?[\d.]+)%\s+(-?[\d.]+)%/.exec(q.origin), O = at(+o[1] / 100, +o[2] / 100), P = Q && Q.tail && q.anim === 'wag' ? Q.tail.map((v9) => at(...v9)) : null, v = await (P ? slice(c, O, P, { anim: q.anim, layer: q.layer }) : out(c, O, { anim: q.anim, amp: q.amp * (BEAT_QUEST_IDLE_CALM[sp] || 1), dur: q.dur, delay: q.delay, layer: q.layer })); c.width = 0; if (v) parts.push(v); await rest();
  }
  if (under) under.body.width = under.gear.width = 0; if (held) { const q = await out(held, [0, 0], { anim: 'held', layer: 'held' }); if (q) parts.push(q); await rest(); } if (!parts.length && !Q) { hole.width = 0; return null; }
  const [c, g] = cv(); await beatQuestIdleLay(g, front); g.globalCompositeOperation = 'destination-out'; await beatQuestIdleLay(g, hole); hole.width = 0;
  const spine = Q ? beatQuestIdleBody(sp, at) : null; if (spine) { // 帯ごとに、絵のある幅だけを出す(透明な余白まで描かせない)。xs[0] は止める足もと
    const N = 128, v = document.createElement('canvas'); v.width = v.height = N; v.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0, N, N); const a = beatQuestIdleRead(v), y = [W, ...spine.P.map((q) => q[1]), 0].map((q) => q / W * N);
    spine.xs = y.slice(0, -1).map((low, i) => { let l = N, r = 0; for (let Y = Math.max(0, Math.floor(y[i + 1]) - 3); Y < Math.min(N, Math.ceil(low) + 3); Y++) for (let X = 0; X < N; X++) if (a[(Y * N + X) * 4 + 3] > 1) { if (X < l) l = X; if (X >= r) r = X + 1; } return r > l ? [Math.max(0, Math.floor((l - 2) / N * W)), Math.min(W, Math.ceil((r + 2) / N * W))] : [0, 2]; });
  }
  const body = await beatQuestCanvasUrl(c); if (!body) { parts.forEach((q) => URL.revokeObjectURL(q.url)); return null; }
  return { body, W, parts, spine };
};
// 切り分けを頼む。絵を焼く列が空いてから、その後ろで1枚ずつ(先に出す絵を待たせない)。始める時に、どこにも出ていなければ(refs が0)やめる。頼んだ画面が閉じても、同じ絵がほかの画面に出ていれば続ける
const beatQuestIdleAsk = (url) => {
  const o = beatQuestIdleBox.get(url); if (!o) return Promise.resolve(null); if (o.job) return o.job;
  if (!o.rear && !(o.art && (beatQuestIdleHas(o.sp) || beatQuestIdleSpine(o.sp)))) return (o.job = Promise.resolve(null)); // 揺らす物が無い(モッチー・スエゾーなど)。息だけ
  const job = (async () => {
    for (let q = null; q !== beatQuestArtQueue;) { q = beatQuestArtQueue; await q; await new Promise((ok) => setTimeout(ok, 60)); }
    if (o.refs < 1) { o.job = null; return null; }
    const split = { back: null, plain: null, ...(o.art && (beatQuestIdleSpine(o.sp) || 0).s === 'beast' ? { held: null } : null) }; let front = null;
    const run = async () => {
      const shown = await beatQuestIdleImg(url), rest = beatQuestIdleRest; if (!shown) return null;
      if (!o.rear && !(o.armed && 'held' in split)) { front = document.createElement('canvas'); front.width = front.height = shown.naturalWidth; await beatQuestIdleLay(front.getContext('2d'), shown); split.plain = o.plain; o.plain = null; await rest(); return beatQuestIdleCut(o, front, null, split.plain); }
      front = await o.make(split); if (!front) return null; await rest();
      // 後から読めた装備などで、いま出ている絵と違う物ができた時は使わない(入れ替わる時に、姿が変わって見えるため)
      if (front.width !== shown.naturalWidth) return null; const s = beatQuestIdleSmall(front, front.width, 0), g = s.getContext('2d'); if (split.back) { g.globalCompositeOperation = 'destination-over'; g.drawImage(split.back, 0, 0, s.width, s.height); g.globalCompositeOperation = 'source-over'; } if (split.held) g.drawImage(split.held, 0, 0, s.width, s.height); const a = beatQuestIdleRead(s), c = document.createElement('canvas'); c.width = c.height = front.width; c.getContext('2d').drawImage(shown, 0, 0); /* 縮め方をそろえるため、1度同じ大きさの面へ写す */ const b = beatQuestIdleRead(beatQuestIdleSmall(c, c.width, 0)); c.width = 0; await rest(); let off = 0; for (let i = 0; i < a.length; i += 4) if (beatQuestIdleGap(a, b, i) > 120) off++; if (off > 12) return null;
      return beatQuestIdleCut(o, front, split.back, split.plain, split.held);
    }, turn = beatQuestArtQueue.then(run).catch(() => null); beatQuestArtQueue = turn.then(() => {}, () => {});
    const cut = await turn; for (const c of [front, split.back, split.plain, split.held]) if (c && c.width) c.width = 0;
    o.cut = cut; if (o.gone && !o.refs) { beatQuestIdleFree(o); return null; } return cut;
  })();
  o.job = job; return job;
};
const beatQuestIdleOpen = (cut) => Promise.all([cut.body, ...cut.parts.map((q) => q.url)].map((u) => { const im = new Image(); im.src = u; return im.decode ? im.decode().catch(() => {}) : null; }));

// ── 動かす ──
let beatQuestIdleStillAt = -1e9, beatQuestIdleStillWas = false; // 見張りの時計から何度も呼ばれるので、設定は0.8秒に1度だけ読む
const beatQuestIdleStill = () => { const now = performance.now(); if (now - beatQuestIdleStillAt > 800) { beatQuestIdleStillAt = now; beatQuestIdleStillWas = beatQuestIdleStillRead(); } return beatQuestIdleStillWas; };
const beatQuestIdleStillRead = () => { try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (_) { /* 見られない端末は動かす */ } try { const v = JSON.parse(localStorage.getItem('mh_battle_fx_v1') || 'null'); return !!v && v.idleMotion === 'OFF'; } catch (_) { return false; } };
// 姿の上に、画面いっぱいの物(窓・幕)が重なっているか。姿は押せない絵のことが多いので、一番上の物が「姿より後ろから出た、画面を覆う物」かで見る
const beatQuestIdleCovered = (img, r) => {
  const top = document.elementFromPoint(Math.max(0, Math.min(window.innerWidth - 1, r.left + r.width / 2)), Math.max(0, Math.min(window.innerHeight - 1, r.top + r.height / 2))); if (!top || top === img || top.contains(img)) return false;
  let c = img; while (c && !c.contains(top)) c = c.parentElement; if (!c) return false; let t = top; while (t.parentElement && t.parentElement !== c) t = t.parentElement; let a = img; while (a.parentElement && a.parentElement !== c) a = a.parentElement;
  const q = t.getBoundingClientRect(); return q.width >= window.innerWidth * 0.96 && q.height >= window.innerHeight * 0.96 && !!(a.compareDocumentPosition(t) & 4);
};
// 場面の側の動き(跳ねる・のぞく・武器を替えた時のはね)の途中か。終わった動きは数えない
const beatQuestIdleBusy = (img) => { for (let e = img, n = 0; e && e !== document.body && n < 6; e = e.parentElement, n++) { if (typeof e.getAnimations === 'function' && e.getAnimations().some((a) => !a.__bqIdle && a.playState === 'running')) return true; if (e !== img && e.hasAttribute('data-bq-room')) break; } return false; };
// 絵を焼く列が空いているか。ほかの姿がまだ着替えている間は、新しく動き始めない(そろうのを遅らせないため。動いている物は止めない)
let beatQuestIdleLine = null, beatQuestIdleCalm = false;
const beatQuestIdleFreeLine = () => { const q = beatQuestArtQueue; if (q !== beatQuestIdleLine) { beatQuestIdleLine = q; beatQuestIdleCalm = false; q.then(() => { if (q === beatQuestIdleLine) beatQuestIdleCalm = true; }); } return beatQuestIdleCalm; };
const beatQuestIdleAll = new Set(); let beatQuestIdleTimer = 0;
const beatQuestIdleLook = () => { let moved = false; const still = beatQuestIdleStill() || document.hidden, calm = beatQuestIdleFreeLine(); for (const o of [...beatQuestIdleAll]) { let on = false; if (!still && (calm || o.on || o.img.__bqMoved)) { const r = o.img.getBoundingClientRect(); on = r.width > 0 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight && !beatQuestIdleCovered(o.img, r) && !beatQuestIdleBusy(o.img); } if (o.img.__bqIdle) beatQuestIdleTint(o.img, o.img.__bqIdle); { const g = o.img.__bqGap; if (g && o.again && (!o.gap || ['S', 'l', 'r', 't'].some((k) => Math.abs(g[k] - o.gap[k]) > 1.5))) { o.gap = g; moved = true; o.again(); } } /* 装備を着けて・画面の向きが変わって、枠までの空きが変わった時は、動きの大きさを決め直す */ if (on !== o.on) { moved = true; o.on = on; o.img.__bqOn = on ? 1 : 0; for (const a of o.list) if (on) a.play(); else a.pause(); if (on) { o.img.__bqMoved = true; o.seen(); } } } beatQuestIdleSteady = !moved && calm && [...beatQuestIdleAll].every((o) => o.on); };
// 全員が落ち着いて動いている間は、見る回数を3分の1にする(動いている物の場所を聞くたびに、画面の計算が走るため)
let beatQuestIdleSteady = false, beatQuestIdleSkip = 0; const beatQuestIdleTick = () => { if (beatQuestIdleSteady && !document.hidden && ++beatQuestIdleSkip < 3) return; beatQuestIdleSkip = 0; beatQuestIdleLook(); };
const beatQuestIdleAdd = (o) => { beatQuestIdleAll.add(o); beatQuestIdleSteady = false; if (!beatQuestIdleTimer) beatQuestIdleTimer = setInterval(beatQuestIdleTick, 400); return () => { beatQuestIdleAll.delete(o); for (const a of o.list) a.cancel(); if (!beatQuestIdleAll.size) { clearInterval(beatQuestIdleTimer); beatQuestIdleTimer = 0; } }; };
// 部位の形。体と同じ長さのくり返しの中で、m 回揺れる。体のしぐさの間は、大きく振る(pose の6つめ)
const beatQuestIdlePartKeys = (q, K, side, spine = null, go = null) => Array.from({ length: BEAT_QUEST_IDLE_KEYS + 1 }, (_, i) => {
  const t = i / BEAT_QUEST_IDLE_KEYS, P = spine ? [0, 0, 0, 1, 1, 1] : beatQuestIdlePose(K, t, side), m = q.anim === 'cape' ? K.n * 2 : Math.max(2, Math.round(BEAT_QUEST_IDLE_T / (q.dur * 1.5))), w = (t * m + q.delay / q.dur) % 1, A = (q.amp || 0) * (BEAT_QUEST_IDLE_SWING[q.anim] || 1) * P[5], at9 = go ? `translate(${go[i][0].toFixed(2)}px,${go[i][1].toFixed(2)}px) ` : '', turn = (d, more = '') => `${at9}rotate(${d.toFixed(2)}deg)${more || ' scaleX(1)'}`, wave = Math.sin(w * Math.PI * 2);
  let transform;
  if (q.anim === 'cape' && spine) { const S = spine.S, p = beatQuestIdleStandAt(S, t - 0.022, side), up = p.lift * S.lift * spine.unit * 0.8; transform = `translateY(${(-up).toFixed(2)}px) skewX(${(1.5 * Math.sin((t * S.n - 0.12) * Math.PI * 2) * side - p.lean * 0.35 - p.slide * 0.3).toFixed(2)}deg) scale(${(1 + S.wide * p.lift).toFixed(4)},${(1 + up / Math.max(1, q.h - q.o[1])).toFixed(4)})`; } // 肩に付いて上がり、すそは床に残る
  else if (q.anim === 'cape') { const back = beatQuestIdlePose(K, (t + 1 - 0.018) % 1, side); transform = `skewX(${(3.4 * Math.sin(t * K.n * Math.PI * 2) * side - (P[1] - back[1]) * 1.6).toFixed(2)}deg) scaleX(${(1 + 0.02 * wave + Math.max(0, back[0] - P[0]) * 1.5).toFixed(4)})`; } // 体の動きに、少し遅れて付いてくる
  else if (q.anim === 'flapL' || q.anim === 'flapR') { const v = 0.5 - 0.5 * Math.cos(w * Math.PI * 2); transform = turn(A * (v - 0.2) * (q.anim === 'flapR' ? -1 : 1), ` scaleX(${(1 - 0.05 * v).toFixed(3)})`); }
  else if (q.anim === 'twitch') { const u = (w - 0.7) / 0.3, v = u > 0 ? Math.sin(u * Math.PI * 2) * Math.sin(u * Math.PI) : 0; transform = turn(A * v); }
  else if (q.anim === 'bob') transform = `${at9}translateY(${(A * (0.5 - 0.5 * Math.cos(w * Math.PI * 2))).toFixed(2)}%)`;
  else transform = turn(A * wave);
  return { transform };
});
// 影・明るさ・重なりの順は、いつもの1枚に掛かっている物をそのまま写す(お話の夜の色などは、途中で変わる)
const beatQuestIdleTint = (img, box) => { const t = getComputedStyle(img); for (const [k, v] of [['filter', t.filter], ['z-index', t.zIndex], ['opacity', box.dataset.on ? t.opacity : '0.01']]) if (box.style.getPropertyValue(k) !== v) box.style.setProperty(k, v, 'important'); };
// 切り分けた絵の箱を、いつもの1枚と同じ場所・同じ大きさに重ねる。場所が決まるたびに呼ばれる(beatQuestBodyPut)
const beatQuestIdlePlace = (img, el) => {
  const t = getComputedStyle(img), w = parseFloat(t.width) || img.clientWidth, h = parseFloat(t.height) || img.clientHeight, s = Math.min(w, h); if (!(s > 0)) return; const [px, py] = t.objectPosition.split(' ').map((v) => (parseFloat(v) || 0) / 100), x = (w - s) * px, y = (h - s) * py; // 大きさと場所は、画素の端数まで合わせる(ずれると、入れ替わる時に輪郭がにじむ)
  const set = (k, v) => el.style.setProperty(k, v, 'important'); set('max-width', 'none'); set('max-height', 'none'); set('min-height', '0'); set('aspect-ratio', 'auto'); set('width', `${s}px`); set('height', `${s}px`); if (el.firstChild) el.firstChild.style.transform = `scale(${s / Number(el.dataset.w)})`;
  set('transform-origin', `${w / 2 - x}px ${h - y}px`); set('translate', img.style.translate || '0px'); set('scale', img.style.scale || '1'); beatQuestIdleTint(img, el);
  // 四角の差を、置き場の差へ直す。広げる軸は2つとも同じ点なので、自分の広がり(S)の分と、外側の枠の広がり(K)の分を分けて数える
  const a = img.getBoundingClientRect(), b = el.getBoundingClientRect(), m = new window.DOMMatrix(t.transform === 'none' ? '' : t.transform), z = parseFloat(t.scale) || 1, K = a.width / (w * z * Math.abs(m.a)); if (!(K > 0)) return;
  const dx = (a.left - b.left) / K + x * z * Math.abs(m.a), dy = (a.top - b.top) / K + y * z * m.d; if (Math.abs(dx) > 0.02 || Math.abs(dy) > 0.02) { set('left', `${(parseFloat(el.style.left) || 0) + dx}px`); set('top', `${(parseFloat(el.style.top) || 0) + dy}px`); }
};
// 動かし始め・動かし直しで跳ばないように、いまの形(from)から新しい動きへ、ゆっくりつなぐ
const beatQuestIdleEase = (el, from, ms = 1100) => {
  if (typeof window.KeyframeEffect !== 'function' || !('composite' in window.KeyframeEffect.prototype)) return null; // 動きを足し合わせられない古い端末では、つながない
  try { const t = getComputedStyle(el).transform, m = new window.DOMMatrix(t === 'none' ? '' : t).invertSelf().multiplySelf(from); if (![m.a - 1, m.b, m.c, m.d - 1].some((v) => Math.abs(v) > 0.0004) && Math.abs(m.e) + Math.abs(m.f) < 0.05) return null; return el.animate([{ transform: m.toString() }, { transform: 'matrix(1,0,0,1,0,0)' }], { duration: ms, easing: 'cubic-bezier(.4,0,.3,1)', composite: 'add' }); } catch (_) { return null; }
};
// 1体ぶん。img いつもの1枚・box 切り分けた絵の箱(まだなら null)・seen 見えた時に呼ぶ
const beatQuestIdleStart = (img, box, cut, sp, seen, again) => {
  if (typeof img.animate !== 'function' || getComputedStyle(img).animationName !== 'none') return null; // 場面の側で動いている絵には足さない
  const room = img.closest('[data-bq-room]'), slot = room ? [...room.querySelectorAll('img[data-bq-stand-art]')].indexOf(img) : 0, K = beatQuestIdleKind(sp), now = performance.now(), D = BEAT_QUEST_IDLE_T, still = beatQuestIdleStill(), T = { duration: D, iterations: Infinity, delay: still ? 0 /* 動かさない設定の時は、止まった形のまま */ : -((now + (slot % 3) * D / 3) % D) }; // 拍は時計で決める(絵を替えて動かし直しても、続きから)
  const was = img.__bqPose; if (!img.getAnimations().length || img.__bqBase === undefined) img.__bqBase = getComputedStyle(img).transform;
  // 枠までの空き(beatQuestBodyRoomFit が書く)。足りない向きの動きは、先が切れない所まで小さくする
  const g = img.__bqGap, S = Math.min(img.clientWidth, img.clientHeight), z = parseFloat(img.style.scale) || 1, side = g && g.l + g.L * g.S < g.r + g.R * g.S ? 1 : -1, all = Array.from({ length: BEAT_QUEST_IDLE_KEYS + 1 }, (_, i) => beatQuestIdlePose(K, i / BEAT_QUEST_IDLE_KEYS, side)), base = img.__bqBase, b = base && base !== 'none' ? `${base} ` : '', rad = Math.PI / 180;
  const lean = (q) => Math.tan(q[1] * rad) + Math.sin(q[2] * rad), wide = Math.max(...all.map((q) => q[3])) - 1, edge = (v, p, out) => (g ? Math.min(1, Math.max(0, v) / Math.max(0.01, (p * wide + Math.max(0, ...all.map((q) => out * lean(q))) * 0.7) * g.S)) : 1), fl = edge(g && g.l, g && g.L, -1), fr = edge(g && g.r, g && g.R, 1), fx = Math.min(fl, fr), room9 = g ? Math.max(0, g.t) / g.S : 9, U9 = g ? g.U : 1,
    // 天井までの空きが足りない時は、上へ伸びる代わりに、足りない分だけ低い形から息をする(low)。残りの空きで伸び(fs)・跳ねる(fy)。先が枠の上で切れず、動きも消えない
    low = Math.max(0, Math.min(K.sy, K.sy + (K.wob || 0) - room9 / U9)), fs = Math.min(1, Math.max(0.1, room9 / U9 / Math.max(0.001, ...all.map((q) => q[4] - 1 - low)))), fy = Math.min(1, Math.max(0.02, Math.min(...all.map((q) => { const v = q[4] - 1 - low; return q[0] > 0.001 ? (room9 - (v > 0 ? v * fs : v) * U9) / q[0] : 1; })))), way = (v) => v * (v < 0 ? fl : fr), dip = (v) => (g && g.dip ? Math.max(-g.dip[0], Math.min(g.dip[1], v)) : v); // dip … 長い武器の先が、足もとの線より下がって名前に掛からない角度まで
  const keys = all.map((q) => ({ transform: `${b}translateY(${(-q[0] * fy * S / z).toFixed(2)}px) skewX(${-way(q[1]).toFixed(3)}deg) rotate(${dip(way(q[2])).toFixed(3)}deg) scale(${(q[3] > 1 ? 1 + (q[3] - 1) * fx : q[3]).toFixed(4)},${(q[4] - low > 1 ? 1 + (q[4] - low - 1) * fs : q[4] - low).toFixed(4)})` }));
  const both = beatQuestIdleSpine(sp) || beatQuestPuppetOf(sp) ? [] /* 足を止めて立つ子は、全体は動かさない。切り分けができるまでは、止まって待つ。変わらない動きも付けない(付けると、毎コマ画面の計算が走る) */ : [img, box].filter(Boolean), list = both.map((el) => el.animate(keys, T)), soft = [];
  { const m = new window.DOMMatrix(was === undefined ? base === 'none' ? '' : base : was); for (const el of both) soft.push(beatQuestIdleEase(el, m, 700)); }
  if (cut && box && cut.doll) { // 操り人形
    const D9 = cut.doll, room = g ? g.t / Math.max(1, beatQuestPuppetOf(sp).high * D9.unit * g.S / cut.W) : 1, K9 = beatQuestPuppetKeys(sp, D9, Math.min(1, Math.max(0.4, room)));
    for (const e of box.querySelectorAll('[data-node]')) { const k = K9[e.dataset.node]; if (k.every((v) => v.transform === k[0].transform)) continue; /* 動かない部位には何も付けない(変わらない動きは、毎コマ画面の計算が走る) */ list.push(e.animate(k, T)); soft.push(beatQuestIdleEase(e, new window.DOMMatrix(e.__bqPose || ''), 1400)); }
  }
  const bars = {}; if (cut && box && cut.spine) { // 帯・しっぽの節・くわえた武器
    const B = cut.spine, tails = new Map(), px = g ? g.S / cut.W : 1, F = B.S, out9 = B.side * px, near = g ? Math.min(1, Math.max(0.5, Math.min(g.l, g.r + (B.tail ? 0.2 * B.unit * px : 0) /* 右の先はしっぽで、頭とは一緒に動かない */) / Math.max(1, out9))) : 1, rise = g ? Math.min(1, Math.max(0.3, g.t / Math.max(1, F.lift * (F.deep ? 1.9 * F.deep : 1) * B.unit * px))) : 1, run = (e, k) => { list.push(e.animate(k, T)); soft.push(beatQuestIdleEase(e, new window.DOMMatrix(e.__bqPose || ''), 1400)); };
    bars.k = beatQuestIdleBodyKeys(B, side, near, rise); for (const e of box.querySelectorAll('[data-bar]')) run(e, bars.k[Number(e.dataset.bar)]);
    for (const e of box.querySelectorAll('[data-seg]')) { const q = cut.parts[Number(e.dataset.seg)]; if (!tails.has(q)) tails.set(q, beatQuestIdleTailKeys(F, q.tail, g ? Math.min(1, Math.max(0.2, g.r / (B.unit * px * 0.03))) : 1)); run(e, tails.get(q)[Number(e.dataset.k)]); }
  }
  if (cut && box) for (const e of box.querySelectorAll('[data-i]')) { const q = cut.parts[Number(e.dataset.i)]; if (!q) continue; list.push(e.animate(beatQuestIdlePartKeys(q, K, side, cut.spine, bars.k ? bars.k.go(q.x + q.o[0], q.y + q.o[1]) : null), T)); soft.push(beatQuestIdleEase(e, new window.DOMMatrix(e.__bqPose || ''), 1400)); }
  const loops = [...list]; list.push(...soft.filter(Boolean)); for (const a of list) { a.__bqIdle = true; a.pause(); } // 見える所に居ると分かってから動かす
  const o = { img, list, on: false, seen, gap: g, again }, end = beatQuestIdleAdd(o); let left = soft.filter(Boolean).length;
  // つなぎの動きが全部済んだら、くり返す動きを作り直す。足し合わせた事のある要素は、済んだ後も毎コマ画面の計算が走り続けるため(作り直すと、画面に重ねる側だけで回り、計算は0回になる)
  for (const a of soft) if (a) a.onfinish = () => { a.cancel(); o.list = o.list.filter((v) => v !== a); if (--left) return; o.list = o.list.map((v) => { if (!loops.includes(v)) return v; const n = v.effect.target.animate(v.effect.getKeyframes().map(({ transform, easing, offset }) => ({ transform, easing, offset })), v.effect.getTiming()); n.__bqIdle = true; n.currentTime = v.currentTime; if (!o.on) n.pause(); v.cancel(); return n; }); };
  return () => { for (const e of new Set([img, ...o.list.map((a) => a.effect.target)])) { const t = getComputedStyle(e).transform; e.__bqPose = t === 'none' ? '' : t; } end(); };
};
// いつもの1枚の後ろに置く部品。切り分けができるまでは、息だけ
// wait … 装備を着せている途中。その間は動かさず、切り分けも頼まない(着いた姿が出るのを遅らせないため)
const BeatQuestIdleArt = ({ imgRef, sp, src, cuttable, wait, mirrored }) => {
  const mode = wait ? '' : beatQuestIdleMode(sp), boxRef = React.useRef(null), [cut, setCut] = React.useState(null), [on, setOn] = React.useState(null), now = cut && cut.src === src ? cut : null, ready = now && on === now, ask = React.useRef(null), seen = React.useRef(false), [fit, setFit] = React.useState(0);
  React.useEffect(() => { // 見えたら、切り分けを頼む
    if (mode !== 'B' || !cuttable) return undefined; const rec = beatQuestIdleBox.get(src); if (!rec) return undefined; let alive = true, asked = false; rec.refs++;
    ask.current = () => { if (asked) return; asked = true; void beatQuestIdleAsk(src).then(async (c) => { if (!c || !alive) return; await beatQuestIdleOpen(c); if (alive) setCut({ src, ...c }); }); };
    if (seen.current) ask.current(); // もう見えている(見えた知らせの方が、先に来る事がある)
    return () => { alive = false; ask.current = null; setCut(null); if (--rec.refs <= 0 && rec.gone) beatQuestIdleFree(rec); };
  }, [src, mode, cuttable]);
  React.useEffect(() => { if (!now) return undefined; let n = 0, id = 0; const go = () => { if (++n > 3) setOn(now); else id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); return () => cancelAnimationFrame(id); }, [now]); // ごく薄く重ねて3コマ待ち、絵がひらいてから入れ替える(空白を見せない)
  React.useLayoutEffect(() => { // 場所を合わせ、できていれば入れ替える
    const img = imgRef.current, box = boxRef.current; if (!img || !now || !box) return undefined; if (ready) box.dataset.on = '1'; img.__bqIdle = box; beatQuestIdlePlace(img, box); if (ready) img.style.setProperty('visibility', 'hidden', 'important');
    return () => { img.__bqIdle = null; img.style.removeProperty('visibility'); };
  }, [now, ready]);
  React.useLayoutEffect(() => { const img = imgRef.current; if (img && img.__bqIdle) beatQuestIdleTint(img, img.__bqIdle); });
  React.useLayoutEffect(() => { if (!mode || !imgRef.current) return undefined; const stop = beatQuestIdleStart(imgRef.current, now ? boxRef.current : null, ready ? now : null, sp, () => { seen.current = true; if (ask.current) ask.current(); }, () => setFit((n) => n + 1)), id = requestAnimationFrame(beatQuestIdleLook); return () => { cancelAnimationFrame(id); if (stop) stop(); }; }, [mode, now, ready, sp, src, mirrored, fit]);
  // 中身は、絵の画素のままの大きさで並べ、全体を1度だけ縮める(部位ごとに画面の画素へ丸められて、継ぎ目がずれるのを防ぐ)
  if (!now) return null; const pic = (url, x, y, w, h) => ({ position: 'absolute', display: 'block', left: x, top: y, width: w, height: h, background: `url(${url}) 0 0/100% 100% no-repeat` }), B = now.spine, over = B ? B.unit * 0.008 : 0,
    // 帯は、体の1枚(同じ絵)を、場所だけずらして出す。となりの帯とは少し重ねて、境目にすき間を出さない
    bars = () => [null, ...B.P].map((p, i) => { const y1 = p ? p[1] + over : now.W, y0 = B.P[i] ? B.P[i][1] - (p ? over : 0) : 0; const [x0, x1] = B.xs[i]; return <bq-idle key={`b${i}`} data-bar={p ? i - 1 : undefined} style={{ position: 'absolute', display: 'block', left: x0, top: y0, width: x1 - x0, height: y1 - y0, background: `url(${now.body}) ${-x0}px ${-y0}px/${now.W}px ${now.W}px no-repeat`, transformOrigin: p ? `${p[0] - x0}px ${p[1] - y0}px` : undefined }} />; }),
    tail = (q, i) => q.bits.map((v, k) => <bq-idle key={`t${i}-${k}`} data-seg={i} data-k={k} style={{ position: 'absolute', display: 'block', left: v.x, top: v.y, width: v.w, height: q.h, background: `url(${q.url}) ${-v.at}px 0/${q.w}px ${q.h}px no-repeat`, transformOrigin: `${q.tail[k][0] - v.x}px ${q.tail[k][1] - v.y}px` }} />),
    layer = (l) => now.parts.map((q, i) => (q.layer !== l ? null : q.tail ? tail(q, i) : l === 'held' ? <bq-idle key={i} data-bar={B.P.length - 1} style={{ ...pic(q.url, q.x, q.y, q.w, q.h), transformOrigin: `${B.P[B.P.length - 1][0] - q.x}px ${B.P[B.P.length - 1][1] - q.y}px` }} /> : ( <bq-idle key={i} data-i={i} style={{ ...pic(q.url, q.x, q.y, q.w, q.h), transformOrigin: `${q.o[0]}px ${q.o[1]}px` }} />)));
  return <bq-idle ref={boxRef} data-bq-idle="" data-w={now.W} aria-hidden="true" style={{ position: 'absolute', display: 'block', left: 0, top: 0, margin: 0, padding: 0, pointerEvents: 'none' }}><bq-idle style={{ position: 'absolute', display: 'block', left: 0, top: 0, width: now.W, height: now.W, transformOrigin: '0 0' }}>{now.doll && now.doll.parts.map((q, i) => <bq-idle key={`d${i}`} data-node={q.node} style={{ position: 'absolute', display: 'block', left: q.x, top: q.y, width: q.w, height: q.h, background: `url(${now.body}) ${-q.u}px ${-q.v}px/${now.doll.size[0]}px ${now.doll.size[1]}px no-repeat`, transformOrigin: `${now.doll.nodes[q.node].o[0] - q.x}px ${now.doll.nodes[q.node].o[1] - q.y}px` }} />)}{layer('back')}{now.doll ? null : B ? bars() : <bq-idle style={pic(now.body, 0, 0, now.W, now.W)} />}{layer('front')}{layer('held')}</bq-idle></bq-idle>;
};
