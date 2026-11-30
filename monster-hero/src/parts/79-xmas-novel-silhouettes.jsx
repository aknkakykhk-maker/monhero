// ===== 事件簿の影絵(シルエット)を描き下ろす(2026-11-30 社長「既存の画像をただシルエットにするんじゃなくて形を模倣して新たにシルエットを作ることはできる？」) =====
//   前は立ち絵を brightness(0) で黒くして -90度回していた(立った人が倒れただけに見えた)。ここでは人ごとの特徴(髪型・帽子・服の裾・羽・尾・体つき)を
//   骨組みと部品で持ち、姿勢(うつ伏せ・仰向け・手を伸ばす・横向き・うずくまる・ねじれ・壁にもたれる・椅子・机に突っ伏す)ごとに SVG で描く。
//   床に倒れた姿は「上から見た輪郭」を床の奥行きでつぶして描く(腕・脚の崩れ方と髪・スカートの広がりが見える)。
//   絵の決まり: 色は1色(呼ぶ側の CSS で黒・桃色・光る縁をつける)。台本の文は変えない。保存は増やさない。
//   姿勢は台本の文(遺体の行)の言葉から選ぶ(xmasNovelSilPoseOf)。小物(探偵の帽子・ノートパソコン・ランタン・ノート・ろうそく)も文から。
//   見張り: tools/novel/xmas-novel-sil-check.js / 一覧の止め絵: tools/novel/xmas-novel-sil-sheet.js
const XMAS_NOVEL_SIL_R = Math.PI / 180;
const xmasNovelSilDir = (a) => [Math.cos(a * XMAS_NOVEL_SIL_R), Math.sin(a * XMAS_NOVEL_SIL_R)];
const xmasNovelSilRot = (v, a) => { const c = Math.cos(a * XMAS_NOVEL_SIL_R); const s = Math.sin(a * XMAS_NOVEL_SIL_R); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c]; };
const xmasNovelSilAdd = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const xmasNovelSilLerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const xmasNovelSilNorm = (v) => { const l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
const xmasNovelSilF = (n) => Math.round(n * 10) / 10;
// なめらかな閉じた線(Catmull-Rom → 3次ベジェ)
const xmasNovelSilSmooth = (pts) => {
  const n = pts.length; const f = (p) => `${xmasNovelSilF(p[0])} ${xmasNovelSilF(p[1])}`;
  let d = `M${f(pts[0])}`;
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n]; const p1 = pts[i]; const p2 = pts[(i + 1) % n]; const p3 = pts[(i + 2) % n];
    d += `C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
  }
  return `${d}Z`;
};
const xmasNovelSilPoly = (pts) => `M${pts.map((p) => `${xmasNovelSilF(p[0])} ${xmasNovelSilF(p[1])}`).join('L')}Z`;
// 部品の座標系: origin を原点、up の向きを上(y)、その右(x)。k 倍。flip で左右を返す
const xmasNovelSilFrame = (origin, upAngle, k, flip = 1) => {
  const up = xmasNovelSilDir(upAngle); const right = xmasNovelSilRot(up, 90);
  return (p) => [origin[0] + (p[0] * flip * right[0] + p[1] * up[0]) * k, origin[1] + (p[0] * flip * right[1] + p[1] * up[1]) * k];
};

// ---- 人ごとの特徴(立ち絵を見て、輪郭に出る物だけを拾った) ----
//   s=背の高さ / hair=髪型 / hat=帽子 / body=下の服(pants・shorts・skirt・long・coat・lab・robe・mermaid) / extra=羽・襟巻き・ケープ・肩掛け・尾 / boots=長靴
const XMAS_NOVEL_SIL_TRAITS = Object.freeze({
  atsu: { s: 1, hair: 'spiky', hat: 'crown', body: 'pants', extra: ['scarf'] }, // とがった髪・小さな王冠・襟巻き・細いズボン
  myua: { s: 0.94, hair: 'twin', hat: 'santa', body: 'skirt', extra: ['wings'], boots: true }, // 両側に流れる長い巻き髪・天使の羽・ふわふわのスカート
  sorashido: { s: 0.98, hair: 'neat', body: 'shorts', extra: ['glasses'] }, // 整えた短い髪・めがね・半ズボン
  kiki: { s: 0.84, hair: 'bob', hat: 'santa', body: 'skirt', boots: true }, // おかっぱ・サンタ帽・小柄
  momosuke: { s: 0.92, hair: 'wave', hat: 'bunny', body: 'skirt', extra: ['tail'], boots: true }, // うさ耳の帽子・長い髪・しっぽ
  dra: { type: 'ball', s: 1 }, // まるい顔だけの体・とんがり帽子
  kyuko: { s: 0.94, hair: 'bob', hat: 'santa', body: 'skirt', extra: ['ribbon'], boots: true }, // おかっぱとリボン・サンタ帽
  erubin: { s: 1.08, hair: 'short', hat: 'hood', body: 'robe', extra: ['beard', 'cloak'] }, // 頭巾つきの長い外套・ひげ
  ichika: { s: 0.96, hair: 'long', hat: 'santa', body: 'mermaid' }, // 長い髪・人魚の尾
  mochimaru: { type: 'blob', s: 1 }, // まるい洋なしの形・くちばし・葉っぱの帽子
  kuroba: { s: 1.1, hair: 'slick', body: 'coat', extra: ['longscarf', 'cane'] }, // なでつけた髪・長い外套・長い襟巻き・杖
  shirase: { s: 1, hair: 'bob', body: 'long', extra: ['cape'] }, // おかっぱ・毛皮のケープ・長いスカート
  kanon: { s: 1, hair: 'long', body: 'long', extra: ['shawl'] }, // まっすぐの長い髪・肩掛け・長いワンピース
  issa: { s: 1.05, hair: 'short', body: 'lab' }, // 白衣
  haitani: { s: 1.08, hair: 'slick', body: 'pants', extra: ['tails'] }, // 燕尾服の紳士(絵なし)
  grandfather: { s: 1.04, hair: 'short', body: 'coat' },
  momosuke_mother: { s: 1, hair: 'wave', body: 'long' },
  kyuko_child: { s: 0.7, child: true, hair: 'bob', body: 'skirt', extra: ['ribbon'] },
  momosuke_child: { s: 0.7, child: true, hair: 'wave', body: 'skirt' },
});
const XMAS_NOVEL_SIL_GENERIC = Object.freeze({ s: 1, hair: 'short', body: 'pants' });
const xmasNovelSilTraits = (who) => XMAS_NOVEL_SIL_TRAITS[who] || XMAS_NOVEL_SIL_GENERIC;

// ---- 姿勢 ----
//   t=胴の向き(度・頭のほう。180=頭が左) / tilt=首の傾き / floor=床に倒れている(上から見た輪郭をつぶす)
//   腕・脚は [付け根の角度, 先の角度](胴の下向きを0、外へ開くほど大きく。負は体の内側へ)。fl=脚の縮み(こちらへ向いた脚)
const XMAS_NOVEL_SIL_POSES = Object.freeze({
  stand: { t: -90, tilt: 0, aA: [10, 4], aB: [10, 4], lA: [4, 1], lB: [4, 1] },
  // うつ伏せ: 片腕は頭の横に曲げ、片腕は体に沿って。顔は横へ
  prone: { floor: true, t: 182, tilt: 24, aA: [128, 178], aB: [22, 8], lA: [5, 2], lB: [14, 4] },
  // 仰向け: 片腕を投げ出し、片膝が外へ
  supine: { floor: true, t: 179, tilt: -14, aA: [58, 30], aB: [112, 150], lA: [7, 2], lB: [20, 6] },
  // 手を伸ばしたまま: 片腕を頭の先へまっすぐ。這うように片膝を曲げる
  reach: { floor: true, t: 181, tilt: 12, aA: [168, 176], aB: [44, 98], lA: [4, 0], lB: [26, -8] },
  // 横向き: 両膝をそろえて片側へ曲げ、腕を前へ
  side: { floor: true, t: 182, tilt: -18, aA: [-40, -100], aB: [30, 70], lA: [-14, -2], lB: [26, -10] },
  // うずくまる・丸くなる: 膝を胸へ、腕で抱える
  curl: { floor: true, t: 186, tilt: -30, aA: [-95, -150], aB: [105, 165], lA: [-78, 30], lB: [88, -22], tk: 0.86 },
  // ねじれた姿: 首と腕と脚が不自然な向き
  twist: { floor: true, t: 186, tilt: 52, aA: [62, 168], aB: [-34, -112], lA: [52, -46], lB: [-6, 16] },
  // 壁にもたれて座りこむ(横から): 背は壁、首が前へ落ち、腕はだらりと床へ、脚は前へ投げ出して片膝が少し立つ
  sit: { profile: true, t: -100, tilt: 62, hu: -78, aA: [88, 40], aB: [80, 20], lA: [-24, 26], lB: [-2, 3] },
  // 椅子に座ったまま: 首がうなだれ、手は膝の上
  // 椅子・机は横から見た形(profile: 腕と脚は向きをそのまま書く・度)。椅子に座ったまま首がうなだれ、手は膝の上
  chair: { profile: true, t: -96, tilt: 52, hu: -74, aA: [74, 4], aB: [66, -4], lA: [-2, 92], lB: [4, 96] },
  // 机に突っ伏す: 組んだ腕の上に頭。胴から下は机に隠れる
  slump: { profile: true, t: -46, tilt: 78, hu: -64, aA: [62, -6], aB: [54, 0], lA: [0, 90], lB: [6, 94] },
});
const XMAS_NOVEL_SIL_SQUASH = 0.68; // 床に倒れた体を奥行きでつぶす割合

// ---- 髪・帽子の形(頭の半径を1とした頭の座標。x=右・y=上) ----
const XMAS_NOVEL_SIL_HAIR = Object.freeze({
  spiky: { poly: true, pts: [[1.02, 0.1], [1.35, 0.55], [0.95, 0.75], [1.05, 1.25], [0.55, 1.05], [0.35, 1.55], [0.02, 1.12], [-0.4, 1.5], [-0.55, 1.02], [-1.08, 1.22], [-0.98, 0.7], [-1.42, 0.45], [-1.04, 0.1], [-1.25, -0.3], [-0.95, -0.25]] },
  neat: { pts: [[1.06, 0.15], [1.08, 0.7], [0.75, 1.12], [0.05, 1.24], [-0.7, 1.12], [-1.08, 0.7], [-1.1, 0.1], [-0.95, -0.2], [0.95, -0.2]] },
  slick: { pts: [[1.03, 0.25], [0.98, 0.78], [0.55, 1.12], [-0.25, 1.18], [-0.85, 0.95], [-1.08, 0.45], [-1.06, -0.05], [0.95, -0.05]] },
  short: { pts: [[1.08, 0.1], [1.12, 0.62], [0.85, 1.1], [0.3, 1.3], [-0.35, 1.28], [-0.88, 1.08], [-1.14, 0.6], [-1.1, 0.05], [0, -0.1]] },
  bob: { pts: [[1.22, -0.85], [1.28, 0.1], [1.1, 0.82], [0.55, 1.22], [-0.2, 1.3], [-0.85, 1.12], [-1.22, 0.62], [-1.32, -0.1], [-1.26, -0.9], [-0.95, -0.98], [-0.85, -0.3], [0.85, -0.3], [0.92, -0.98]] },
  long: { pts: [[1.32, -3.4], [1.42, -1.6], [1.34, -0.2], [1.18, 0.7], [0.6, 1.22], [-0.2, 1.3], [-0.9, 1.08], [-1.25, 0.55], [-1.38, -0.4], [-1.46, -1.8], [-1.36, -3.4], [-0.95, -3.55], [-0.9, -0.5], [0.9, -0.5], [0.95, -3.55]] },
  wave: { pts: [[1.4, -3.1], [1.62, -2.3], [1.4, -1.5], [1.6, -0.6], [1.25, 0.6], [0.6, 1.24], [-0.2, 1.3], [-0.95, 1.05], [-1.35, 0.4], [-1.62, -0.7], [-1.42, -1.5], [-1.66, -2.3], [-1.44, -3.15], [-1.0, -3.4], [-0.9, -0.5], [0.9, -0.5], [1.0, -3.4]] },
  // 両側に流れる長い巻き髪(みゅあ)
  twin: { pts: [[1.6, -3.7], [2.1, -2.9], [1.82, -2.1], [2.15, -1.2], [1.8, -0.3], [1.55, 0.45], [1.05, 1.0], [0.3, 1.3], [-0.4, 1.28], [-1.08, 0.98], [-1.55, 0.45], [-1.8, -0.3], [-2.15, -1.2], [-1.82, -2.1], [-2.1, -2.9], [-1.6, -3.7], [-1.05, -3.95], [-1.1, -0.6], [1.1, -0.6], [1.05, -3.95]] },
});
// 帽子(頭の座標)。santa は先が横へ垂れて先に玉 / bunny はうさ耳が両側へ垂れる / crown は小さな王冠 / hood は頭巾
const xmasNovelSilHat = (kind, H, up, r, add) => {
  if (!kind) return;
  const fr = xmasNovelSilFrame(H, up, r);
  if (kind === 'santa') {
    add({ d: xmasNovelSilSmooth([[-1.12, 0.42], [-1.0, 1.0], [-0.45, 1.5], [0.25, 1.75], [0.95, 1.85], [1.6, 1.55], [1.95, 0.95], [1.72, 0.9], [1.3, 1.2], [0.95, 1.05], [1.15, 0.45], [0, 0.55]].map(fr)) });
    add({ c: fr([1.9, 0.75]), r: r * 0.36 });
    add({ l: [fr([-1.22, 0.42]), fr([1.22, 0.42])], w: r * 0.42 });
  } else if (kind === 'bunny') {
    add({ d: xmasNovelSilSmooth([[-1.12, 0.4], [-0.95, 1.05], [-0.3, 1.42], [0.4, 1.42], [0.98, 1.05], [1.12, 0.4], [0, 0.6]].map(fr)) });
    add({ d: xmasNovelSilSmooth([[-0.55, 1.2], [-1.2, 1.75], [-1.95, 1.4], [-2.25, 0.4], [-2.05, -0.65], [-1.78, -0.2], [-1.62, 0.55], [-1.1, 0.9]].map(fr)) });
    add({ d: xmasNovelSilSmooth([[0.55, 1.2], [1.2, 1.75], [1.95, 1.4], [2.25, 0.4], [2.05, -0.65], [1.78, -0.2], [1.62, 0.55], [1.1, 0.9]].map(fr)) });
    add({ l: [fr([-1.2, 0.4]), fr([1.2, 0.4])], w: r * 0.36 });
  } else if (kind === 'crown') {
    add({ poly: true, d: xmasNovelSilPoly([[-0.48, 0.98], [-0.62, 1.58], [-0.3, 1.3], [0, 1.68], [0.3, 1.3], [0.62, 1.58], [0.48, 0.98]].map((p) => xmasNovelSilRot(p, 10)).map(fr)) });
  } else if (kind === 'hood') {
    add({ d: xmasNovelSilSmooth([[1.45, -1.25], [1.6, -0.2], [1.5, 0.75], [1.02, 1.42], [0.2, 1.68], [-0.65, 1.58], [-1.32, 1.05], [-1.62, 0.1], [-1.55, -1.2], [-1.0, -1.45], [0, -1.3], [1.0, -1.45]].map(fr)) });
  }
};

// ---- 1人の影を組む ----
//   戻り値 { prims:[{d}|{c,r}|{l:[a,b],w}], box:[x0,y0,x1,y1](つぶしたあと), k(床のつぶし), at:{head,handA,handB,...} }
const xmasNovelSilHuman = (tr, P, opt) => {
  const s = tr.s || 1;
  const kid = !!tr.child;
  const r = (kid ? 14 : 12.5) * s; // 頭の半径(子どもは頭が大きい)
  const torso = 42 * s * (P.tk || 1);
  const neck = 4 * s;
  const prof = !!P.profile; // 横から見た形(胴の幅は厚みになる)
  const shW = (prof ? 16 : tr.body === 'coat' || tr.body === 'robe' ? 29 : 25) * s; const waW = (prof ? 13 : 16) * s; const hipW = (prof ? 17 : 21) * s;
  const ua = 24 * s; const fa = 22 * s; const th = 36 * s; const sh = 34 * s;
  const fat = P.floor ? 1.2 : 1; // 床に倒れた体は、つぶすと細くなるので手足を太く
  const armW = 7 * s * fat; const thW = 11 * s * fat; const shnW = 8.5 * s * fat;
  const prims = [];
  const add = (p) => prims.push(p);
  const O = [0, 0];
  const u = xmasNovelSilDir(P.t); const right = xmasNovelSilRot(u, 90); const down = [-u[0], -u[1]];
  const N = xmasNovelSilAdd(O, u, torso);
  const headUp = P.t + (P.tilt || 0);
  const H = xmasNovelSilAdd(N, xmasNovelSilDir(headUp), (neck + r) * (P.hk || 1));
  // 腕・脚の向き: 胴の下向きから、A は左(-right)へ・B は右へ開く
  const limbDir = (side, rel) => (prof ? xmasNovelSilDir(rel) : xmasNovelSilRot(down, side === 'A' ? rel : -rel));
  const fl = P.fl || [1, 1];
  const SA = xmasNovelSilAdd(xmasNovelSilAdd(N, down, 5 * s), right, prof ? 0 : -shW / 2 + armW * 0.4);
  const SB = xmasNovelSilAdd(xmasNovelSilAdd(N, down, 5 * s), right, prof ? 0 : shW / 2 - armW * 0.4);
  const HA = xmasNovelSilAdd(O, right, prof ? 0 : -hipW / 2 + thW / 2);
  const HB = xmasNovelSilAdd(O, right, prof ? 0 : hipW / 2 - thW / 2);
  const arm = (side, S, ang) => { const E = xmasNovelSilAdd(S, limbDir(side, ang[0]), ua); const W = xmasNovelSilAdd(E, limbDir(side, ang[1]), fa); return { S, E, W }; };
  const leg = (side, Hh, ang) => { const K = xmasNovelSilAdd(Hh, limbDir(side, ang[0]), th * fl[0]); const A = xmasNovelSilAdd(K, limbDir(side, ang[1]), sh * fl[1]); return { H: Hh, K, A, dir: xmasNovelSilNorm([A[0] - K[0], A[1] - K[1]]) }; };
  const armA = arm('A', SA, P.aA); const armB = arm('B', SB, P.aB);
  const legA = P.noLegs ? null : leg('A', HA, P.lA); const legB = P.noLegs ? null : leg('B', HB, P.lB);
  const body = tr.body || 'pants';
  const extra = tr.extra || [];
  const at = { head: H, neck: N, hip: O, u, right, handA: armA.W, handB: armB.W, r };
  // 羽(体の後ろ)
  if (extra.includes('wings')) {
    [-1, 1].forEach((sd) => {
      const fr = xmasNovelSilFrame(xmasNovelSilAdd(N, down, 12 * s), P.t, s * 0.72, sd);
      add({ poly: true, d: xmasNovelSilPoly([[4, 2], [16, 14], [30, 22], [46, 24], [54, 16], [46, 12], [56, 6], [46, 0], [54, -8], [42, -10], [46, -18], [32, -18], [30, -26], [18, -20], [8, -10]].map(fr)) });
    });
  }
  // 外套のすそ(体の後ろに広がる)
  if (extra.includes('cloak')) {
    const hemA = legA ? xmasNovelSilLerp(legA.H, legA.A, 1.02) : O; const hemB = legB ? xmasNovelSilLerp(legB.H, legB.A, 1.02) : O;
    const sp = xmasNovelSilNorm([hemB[0] - hemA[0], hemB[1] - hemA[1]]);
    add({ d: xmasNovelSilSmooth([xmasNovelSilAdd(N, right, -shW * 0.62), xmasNovelSilAdd(xmasNovelSilLerp(N, O, 0.5), right, -shW * 0.8), xmasNovelSilAdd(hemA, sp, -16 * s), xmasNovelSilLerp(hemA, hemB, 0.5), xmasNovelSilAdd(hemB, sp, 16 * s), xmasNovelSilAdd(xmasNovelSilLerp(N, O, 0.5), right, shW * 0.8), xmasNovelSilAdd(N, right, shW * 0.62), xmasNovelSilAdd(N, u, 4)]) });
  }
  // 髪(頭の後ろに流れる分も)
  const hairUp = Number.isFinite(P.hu) ? P.hu : headUp; // 机に伏せた頭は、髪と帽子を上向きのまま(長い髪が上へ立たないように)
  const hair = XMAS_NOVEL_SIL_HAIR[tr.hair];
  if (hair) { const fr = xmasNovelSilFrame(H, hairUp, r); add(hair.poly ? { poly: true, d: xmasNovelSilPoly(hair.pts.map(fr)) } : { d: xmasNovelSilSmooth(hair.pts.map(fr)) }); }
  // 胴
  const fT = xmasNovelSilFrame(O, P.t, 1);
  const tor = [[-6 * s, torso + 1], [-shW / 2 - 1, torso - 6 * s], [-shW / 2 + 1, torso - 16 * s], [-waW / 2, torso * 0.42], [-hipW / 2, 2 * s], [0, -4 * s], [hipW / 2, 2 * s], [waW / 2, torso * 0.42], [shW / 2 - 1, torso - 16 * s], [shW / 2 + 1, torso - 6 * s], [6 * s, torso + 1]];
  add({ d: xmasNovelSilSmooth(tor.map(fT)) });
  add({ l: [N, H], w: 8 * s });
  add({ c: H, r });
  // 腕
  [armA, armB].forEach((a) => { add({ l: [a.S, a.E], w: armW }); add({ l: [a.E, a.W], w: armW * 0.86 }); add({ c: a.W, r: 4.6 * s }); });
  // 脚(人魚は尾)
  if (legA && legB) {
    if (body === 'mermaid') {
      const K = xmasNovelSilLerp(legA.K, legB.K, 0.5); const A = xmasNovelSilLerp(legA.A, legB.A, 0.5);
      const d1 = xmasNovelSilNorm([K[0] - O[0], K[1] - O[1]]); const n1 = xmasNovelSilRot(d1, 90);
      const d2 = xmasNovelSilNorm([A[0] - K[0], A[1] - K[1]]); const n2 = xmasNovelSilRot(d2, 90);
      add({ d: xmasNovelSilSmooth([xmasNovelSilAdd(O, right, -hipW * 0.6), xmasNovelSilAdd(K, n1, 10 * s), xmasNovelSilAdd(A, n2, 3.5 * s), xmasNovelSilAdd(A, n2, -3.5 * s), xmasNovelSilAdd(K, n1, -10 * s), xmasNovelSilAdd(O, right, hipW * 0.6)]) });
      const fr = xmasNovelSilFrame(A, Math.atan2(-d2[1], -d2[0]) / XMAS_NOVEL_SIL_R, s);
      add({ d: xmasNovelSilSmooth([[0, 2], [-10, -6], [-20, -16], [-12, -15], [0, -9], [12, -15], [20, -16], [10, -6]].map(fr)) });
      at.feet = A;
    } else {
      [legA, legB].forEach((g) => {
        add({ l: [g.H, g.K], w: thW }); add({ l: [g.K, g.A], w: shnW });
        if (tr.boots) add({ c: xmasNovelSilAdd(g.A, g.dir, -3 * s), r: shnW * 0.68 });
        add({ l: [g.A, xmasNovelSilAdd(g.A, g.dir, 6 * s)], w: shnW * 0.95 });
      });
      at.feet = xmasNovelSilLerp(legA.A, legB.A, 0.5);
      at.floorY = Math.max(legA.A[1], legB.A[1]) + shnW / 2;
    }
  }
  // すそ(スカート・外套・白衣)は脚の開きに沿って広げる
  const skirt = (frac, flare, frill) => {
    if (!legA || !legB) return;
    const pa = frac > 1 ? xmasNovelSilLerp(legA.K, legA.A, Math.min(1.05, frac - 1)) : xmasNovelSilLerp(legA.H, legA.K, frac);
    const pb = frac > 1 ? xmasNovelSilLerp(legB.K, legB.A, Math.min(1.05, frac - 1)) : xmasNovelSilLerp(legB.H, legB.K, frac);
    // 横から見た形では両脚が重なるので、すその広がりは脚に直角に
    const sp = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]) > 2 ? xmasNovelSilNorm([pb[0] - pa[0], pb[1] - pa[1]]) : xmasNovelSilRot(xmasNovelSilNorm([pa[0] - O[0], pa[1] - O[1]]), -90);
    const ha = xmasNovelSilAdd(pa, sp, -flare * s); const hb = xmasNovelSilAdd(pb, sp, flare * s);
    const wa = fT([-waW / 2 - 1, torso * 0.36]); const wb = fT([waW / 2 + 1, torso * 0.36]);
    const midA = xmasNovelSilLerp(wa, ha, 0.5); const midB = xmasNovelSilLerp(wb, hb, 0.5);
    const hem = [];
    const n = frill ? 6 : 2;
    for (let i = 0; i <= n; i += 1) hem.push(xmasNovelSilLerp(ha, hb, i / n));
    if (frill) {
      const md = xmasNovelSilNorm([(ha[0] + hb[0]) / 2 - O[0], (ha[1] + hb[1]) / 2 - O[1]]);
      const scal = hem.flatMap((p, i) => (i < n ? [p, xmasNovelSilAdd(xmasNovelSilLerp(p, hem[i + 1], 0.5), md, 3.2 * s)] : [p]));
      add({ d: xmasNovelSilSmooth([wa, midA, ...scal, midB, wb]) });
    } else add({ d: xmasNovelSilSmooth([wa, xmasNovelSilAdd(midA, sp, -2), ...hem, xmasNovelSilAdd(midB, sp, 2), wb]) });
  };
  if (body === 'skirt') skirt(0.62, 10, true);
  if (body === 'long') skirt(1.95, 9, false);
  if (body === 'robe') skirt(2.0, 12, false);
  if (body === 'coat') skirt(1.62, 11, false);
  if (body === 'lab') skirt(1.22, 10, false);
  if (body === 'shorts' && legA && legB) { add({ l: [legA.H, xmasNovelSilLerp(legA.H, legA.K, 0.55)], w: thW * 1.35 }); add({ l: [legB.H, xmasNovelSilLerp(legB.H, legB.K, 0.55)], w: thW * 1.35 }); }
  // 燕尾服のすそ
  if (extra.includes('tails') && legA && legB) { [legA, legB].forEach((g) => add({ d: xmasNovelSilSmooth([xmasNovelSilLerp(g.H, O, 0.4), xmasNovelSilAdd(xmasNovelSilLerp(g.H, g.K, 0.8), xmasNovelSilNorm([g.H[0] - O[0], g.H[1] - O[1]]), 5 * s), xmasNovelSilLerp(g.H, g.K, 0.85), xmasNovelSilLerp(g.H, g.K, 0.3)]) })); }
  // ケープ・肩掛け・襟巻き
  if (extra.includes('cape')) add({ d: xmasNovelSilSmooth([[-8, torso + 2], [-shW * 0.78, torso - 5], [-shW * 0.82, torso - 16], [-shW * 0.5, torso - 22], [0, torso - 20], [shW * 0.5, torso - 22], [shW * 0.82, torso - 16], [shW * 0.78, torso - 5], [8, torso + 2]].map((p) => [p[0], p[1]]).map(fT)) });
  if (extra.includes('shawl')) add({ poly: true, d: xmasNovelSilPoly([[-7, torso + 1], [-shW * 0.72, torso - 4], [-shW * 0.68, torso * 0.3], [-shW * 0.6, torso * 0.12], [-shW * 0.5, torso * 0.3], [-shW * 0.4, torso * 0.1], [-shW * 0.3, torso * 0.32], [shW * 0.3, torso * 0.32], [shW * 0.4, torso * 0.1], [shW * 0.5, torso * 0.3], [shW * 0.6, torso * 0.12], [shW * 0.68, torso * 0.3], [shW * 0.72, torso - 4], [7, torso + 1]].map(fT)) });
  if (extra.includes('scarf') || extra.includes('longscarf')) {
    const long = extra.includes('longscarf');
    add({ l: [fT([-9 * s, torso - 2]), fT([9 * s, torso - 2])], w: 7 * s });
    add({ d: xmasNovelSilSmooth([fT([5 * s, torso - 3]), fT([(long ? 16 : 13) * s, torso - (long ? 34 : 20) * s]), fT([(long ? 11 : 9) * s, torso - (long ? 37 : 22) * s]), fT([1 * s, torso - 4])]) });
    if (!long) add({ d: xmasNovelSilSmooth([fT([-6 * s, torso - 1]), fT([-20 * s, torso - 9 * s]), fT([-17 * s, torso - 13 * s]), fT([-4 * s, torso - 5])]) });
  }
  if (extra.includes('tail')) {
    const fr = xmasNovelSilFrame(O, P.t, s);
    add({ l: [fr([6, 2]), fr([20, -4])], w: 2.6 * s }); add({ l: [fr([20, -4]), fr([28, 6])], w: 2.6 * s });
    add({ poly: true, d: xmasNovelSilPoly([[28, 12], [24, 4], [33, 5]].map(fr)) });
  }
  if (extra.includes('beard')) add({ d: xmasNovelSilSmooth([[-0.7, -0.35], [-0.6, -1.05], [0, -1.45], [0.6, -1.05], [0.7, -0.35], [0, -0.6]].map(xmasNovelSilFrame(H, hairUp, r))) });
  if (extra.includes('cane') && !P.noLegs) add({ l: [armB.W, xmasNovelSilAdd(armB.W, xmasNovelSilNorm([down[0] * 3 + right[0], down[1] * 3 + right[1]]), 46 * s)], w: 3 * s });
  if (extra.includes('ribbon')) {
    const fr = xmasNovelSilFrame(H, hairUp, r);
    add({ poly: true, d: xmasNovelSilPoly([[-0.95, 0.95], [-1.65, 1.42], [-1.55, 0.72]].map(fr)) });
    add({ poly: true, d: xmasNovelSilPoly([[-0.95, 0.95], [-0.85, 1.75], [-0.35, 1.38]].map(fr)) });
    add({ c: fr([-0.95, 0.95]), r: r * 0.2 });
  }
  xmasNovelSilHat(tr.hat, H, hairUp, r, add);
  return { prims, at };
};

// どら: まるい顔だけの体に、先の垂れたとんがり帽子。手足は小さな突起
const xmasNovelSilBall = (tr, P) => {
  const s = tr.s || 1; const R = 30 * s;
  const prims = []; const add = (p) => prims.push(p);
  const up = P.floor ? P.t + (P.tilt || 0) + 30 : -90 + (P.tilt || 0) * 0.4;
  const u = xmasNovelSilDir(up);
  const C = [0, 0];
  const fr = xmasNovelSilFrame(C, up, R);
  // 手足
  const lean = P.floor ? 1 : 0;
  [[-1, 1], [1, 1]].forEach(([sd]) => {
    add({ l: [fr([sd * 0.82, -0.25]), fr([sd * (1.18 + 0.15 * lean), -0.55 + 0.5 * lean])], w: 9 * s });
    add({ c: fr([sd * (1.18 + 0.15 * lean), -0.55 + 0.5 * lean]), r: 5.5 * s });
    add({ l: [fr([sd * 0.4, -0.9]), fr([sd * (0.55 + 0.3 * lean), -1.18])], w: 11 * s });
  });
  add({ c: C, r: R });
  // とんがり帽子(ひいらぎの葉の切れこみ・先に玉)
  add({ d: xmasNovelSilSmooth([[-1.02, 0.3], [-0.85, 0.85], [-0.3, 1.25], [0.45, 1.5], [1.15, 1.55], [1.75, 1.25], [2.05, 0.7], [1.82, 0.62], [1.45, 0.95], [1.05, 0.72], [0.98, 0.3], [0, 0.42]].map(fr)) });
  add({ c: fr([2.0, 0.5]), r: 0.22 * R });
  add({ l: [fr([-1.04, 0.3]), fr([1.04, 0.3])], w: 0.26 * R });
  return { prims, at: { head: C, handA: fr([-1.3, -0.3]), handB: fr([1.3, -0.3]), r: R, u } };
};
// もちまる: 洋なしの形の体・横に少し出るくちばし・葉っぱの帽子・短い手足。手を伸ばす姿は片手が長く伸びる
const xmasNovelSilBlob = (tr, P) => {
  const s = tr.s || 1;
  const prims = []; const add = (p) => prims.push(p);
  const up = P.floor ? P.t + 18 : -90; // 倒れた姿は少し斜めに(真横にするとハムのような塊に見えた)
  const fr = xmasNovelSilFrame([0, 0], up, s);
  add({ d: xmasNovelSilSmooth([[-22, 0], [-28, 14], [-28, 32], [-25, 48], [-19, 60], [-9, 68], [0, 70], [9, 68], [19, 60], [25, 48], [28, 32], [28, 14], [22, 0], [0, -2]].map(fr)) });
  add({ d: xmasNovelSilSmooth([[-29, 44], [-26, 40], [0, 37], [26, 40], [29, 44], [26, 49], [0, 51], [-26, 49]].map(fr)) }); // くちばし
  add({ d: xmasNovelSilSmooth([[-21, 62], [-23, 70], [-14, 77], [0, 79], [14, 77], [23, 70], [21, 62], [0, 66]].map(fr)) }); // 葉っぱの帽子
  const reach = P.aA && P.aA[0] > 150;
  add({ l: [fr([-24, 30]), reach ? fr([-14, 92]) : fr([-36, P.floor ? 34 : 18])], w: 11 * s }); // 左の手(伸ばす姿は頭の先へ)
  if (reach) add({ c: fr([-13, 95]), r: 6.5 * s });
  add({ l: [fr([24, 30]), fr([36, P.floor ? 26 : 18])], w: 11 * s });
  add({ l: [fr([-11, 4]), fr([-14, -6])], w: 13 * s }); add({ l: [fr([11, 4]), fr([14, -6])], w: 13 * s });
  return { prims, at: { head: fr([0, 52]), handA: reach ? fr([-13, 95]) : fr([-36, 30]), handB: fr([36, 26]), r: 26 * s, u: xmasNovelSilDir(up) } };
};

// ---- 小物(文から拾う。床の座標で、体のそばに置く) ----
const xmasNovelSilProps = (list, at, P, s, add) => {
  const has = (k) => list.includes(k);
  const u = at.u || [-1, 0];
  if (has('hat')) { // 探偵の帽子(頭の先に転がっている)
    const c = xmasNovelSilAdd(xmasNovelSilAdd(at.head, u, at.r * 2.6), at.right || [0, -1], at.r * 0.9);
    const fr = xmasNovelSilFrame(c, -90 + 14, s);
    add({ d: xmasNovelSilSmooth([[-15, 0], [-10, 9], [0, 13], [10, 9], [15, 0], [0, -3]].map(fr)) });
    add({ l: [fr([-19, -1]), fr([19, -1])], w: 4 * s });
  }
  if (has('laptop')) { // ノートパソコン(開いた画面と台)
    const c = P.floor ? xmasNovelSilAdd(at.handB, [0, 0], 1) : xmasNovelSilLerp(at.handA, at.handB, 0.5);
    const fr = xmasNovelSilFrame(xmasNovelSilAdd(c, [P.floor ? 14 : 0, P.floor ? 4 : -2], 1), P.floor ? -90 - 18 : -90, s);
    add({ poly: true, d: xmasNovelSilPoly([[-15, 0], [15, 0], [13, 3], [-13, 3]].map(fr)) });
    add({ poly: true, d: xmasNovelSilPoly([[-13, 2], [-12, 20], [12, 22], [13, 2]].map(fr)) });
  }
  if (has('lantern')) { // ランタン(握ったまま)
    const c = at.handA;
    const fr = xmasNovelSilFrame(xmasNovelSilAdd(c, [0, 6], 1), -90, s);
    add({ poly: true, d: xmasNovelSilPoly([[-6, -12], [6, -12], [7, 4], [4, 8], [-4, 8], [-7, 4]].map(fr)) });
    add({ l: [fr([-3, 8]), fr([0, 14])], w: 2 * s }); add({ l: [fr([3, 8]), fr([0, 14])], w: 2 * s });
  }
  if (has('note') && at.neck && at.hip) { // 胸の上のノート
    const c = xmasNovelSilLerp(at.neck, at.hip, 0.4);
    const fr = xmasNovelSilFrame(c, -90 + 20, s);
    add({ poly: true, d: xmasNovelSilPoly([[-11, -8], [11, -8], [12, 8], [-10, 9]].map(fr)) });
  }
  if (has('candles')) { // 散らばったろうそく
    [[34, 6, 70], [46, -4, 20], [58, 10, 110]].forEach(([dx, dy, a]) => {
      const c = xmasNovelSilAdd(at.head, [dx * s * (u[0] < 0 ? -1 : 1), dy * s], 1);
      add({ l: [c, xmasNovelSilAdd(c, xmasNovelSilDir(a), 13 * s)], w: 4 * s });
    });
  }
  if (has('peace')) { // ピースの形の手
    const c = at.handB; const d = xmasNovelSilNorm([at.handB[0] - at.hip[0], at.handB[1] - at.hip[1]]);
    add({ l: [c, xmasNovelSilAdd(c, xmasNovelSilRot(d, -14), 11 * s)], w: 3 * s });
    add({ l: [c, xmasNovelSilAdd(c, xmasNovelSilRot(d, 14), 11 * s)], w: 3 * s });
  }
  if (has('desk') && at.hip) { // 机(横から): 伏せた腕の下の天板と、向こうの脚
    const y = Math.max(at.handA[1], at.handB[1]) + 4.5 * s; const x0 = at.hip[0] + 14 * s; const x1 = Math.max(at.handA[0], at.handB[0]) + 30 * s;
    const fy = at.floorY || y + 50 * s;
    add({ poly: true, d: xmasNovelSilPoly([[x0, y], [x1, y], [x1, y + 6 * s], [x0, y + 6 * s]]) });
    add({ l: [[x1 - 4 * s, y + 4 * s], [x1 - 4 * s, fy]], w: 4.5 * s }); add({ l: [[x0 + 6 * s, y + 4 * s], [x0 + 6 * s, fy]], w: 4.5 * s });
  }
  if (has('chair') && at.neck && at.hip) { // 椅子(横から): 座面・背もたれ・脚
    const h = at.hip; const fy = at.floorY || h[1] + 34 * s; const back = h[0] - 10 * s;
    add({ poly: true, d: xmasNovelSilPoly([[back - 3 * s, h[1] + 4 * s], [h[0] + 22 * s, h[1] + 4 * s], [h[0] + 22 * s, h[1] + 9 * s], [back - 3 * s, h[1] + 9 * s]]) });
    add({ l: [[back, h[1] + 6 * s], [back - 6 * s, at.neck[1] + 2 * s]], w: 4.5 * s });
    add({ l: [[back + 2 * s, h[1] + 8 * s], [back - 1 * s, fy]], w: 4 * s }); add({ l: [[h[0] + 19 * s, h[1] + 8 * s], [h[0] + 21 * s, fy]], w: 4 * s });
  }

};

// 雪から突き出た手(ピースの形)
const xmasNovelSilBuried = (s) => {
  const prims = []; const add = (p) => prims.push(p);
  add({ d: xmasNovelSilSmooth([[-60, 0], [-40, -10], [-14, -16], [10, -15], [36, -9], [60, 0], [0, 3]]) });
  add({ l: [[2, -10], [6, -46]], w: 8 * s });
  add({ c: [6, -48], r: 5 * s });
  add({ l: [[6, -48], [2, -60]], w: 3 * s }); add({ l: [[6, -48], [12, -59]], w: 3 * s });
  return { prims, at: {} };
};

const xmasNovelSilBoxOf = (prims) => {
  let x0 = Infinity; let y0 = Infinity; let x1 = -Infinity; let y1 = -Infinity;
  const grow = (p, m) => { x0 = Math.min(x0, p[0] - m); y0 = Math.min(y0, p[1] - m); x1 = Math.max(x1, p[0] + m); y1 = Math.max(y1, p[1] + m); };
  prims.forEach((q) => {
    if (q.c) grow(q.c, q.r);
    else if (q.l) { grow(q.l[0], q.w / 2); grow(q.l[1], q.w / 2); } else if (q.d) {
      const nums = q.d.match(/-?\d+(\.\d+)?/g) || [];
      for (let i = 0; i + 1 < nums.length; i += 2) grow([Number(nums[i]), Number(nums[i + 1])], 1);
    }
  });
  return [x0, y0, x1, y1];
};
// 影を組む(1人)。who=人の id / pose=姿勢 / props=小物の一覧。戻り値 { prims, vb:[x,y,w,h](表示の箱), k, ar(高さ/幅) }
const xmasNovelSilBuild = (who, poseName, props = []) => {
  const tr = xmasNovelSilTraits(who);
  const P = XMAS_NOVEL_SIL_POSES[poseName] || XMAS_NOVEL_SIL_POSES.prone;
  let g;
  if (poseName === 'buried') g = xmasNovelSilBuried(tr.s || 1);
  else if (tr.type === 'ball') g = xmasNovelSilBall(tr, P);
  else if (tr.type === 'blob') g = xmasNovelSilBlob(tr, P);
  else g = xmasNovelSilHuman(tr, P, {});
  const add = (p) => g.prims.push(p);
  const plist = [...props, ...(poseName === 'chair' && !props.includes('chair') ? ['chair'] : []), ...(poseName === 'slump' ? ['desk', 'chair'] : [])];
  if (poseName !== 'buried') xmasNovelSilProps(plist, { right: [0, -1], ...g.at }, P, tr.s || 1, add);
  const k = poseName !== 'buried' && P.floor ? (tr.type === 'ball' ? 0.82 : tr.type === 'blob' ? 0.82 : XMAS_NOVEL_SIL_SQUASH) : 1;
  const b = xmasNovelSilBoxOf(g.prims);
  const pad = 2;
  const vb = [b[0] - pad, b[1] * k - pad, b[2] - b[0] + pad * 2, (b[3] - b[1]) * k + pad * 2];
  return { prims: g.prims, vb, k, ar: vb[3] / vb[2] };
};

// ---- 台本の文から姿勢と小物を選ぶ ----
//   texts … その人の遺体の行の文(先に見つかる行から)。先に当たった言葉の姿勢にする。言葉が無ければうつ伏せ
const XMAS_NOVEL_SIL_POSE_WORDS = Object.freeze([
  ['buried', /突き出た/], ['slump', /突っ伏/], ['chair', /椅子/], ['sit', /座りこ|座った|もたれ/], ['curl', /うずくま|丸くなって/],
  ['twist', /ねじれ/], ['reach', /手を伸ばし|片手を伸ばし/], ['supine', /仰向け|あおむけ|見上げ/], ['side', /横向き|横を向いて/], ['prone', /うつ伏せ/],
]);
const xmasNovelSilPoseOf = (texts) => {
  const list = (Array.isArray(texts) ? texts : [texts]).map((x) => String(x || ''));
  for (const t of list) { const hit = XMAS_NOVEL_SIL_POSE_WORDS.find(([, re]) => re.test(t)); if (hit) return hit[0]; }
  return 'prone';
};
const xmasNovelSilPropsOf = (who, texts, pose) => {
  const t = (Array.isArray(texts) ? texts : [texts]).join(' ');
  const out = [];
  if (who === 'atsu' && /探偵の帽子/.test(t) && pose !== 'sit') out.push('hat');
  if (who === 'sorashido' && /ノートパソコン|画面/.test(t)) out.push('laptop');
  if (who === 'kyuko' && /ノートパソコンを抱/.test(t)) out.push('laptop');
  if (/ランタン/.test(t) && /握/.test(t)) out.push('lantern');
  if (/ノート(?!パソコン)/.test(t) && /胸の上/.test(t)) out.push('note');
  if (/ろうそくが散ら/.test(t)) out.push('candles');
  if (/ピース/.test(t)) out.push('peace');
  if (pose === 'chair') out.push('chair');
  return out;
};
// 場面の行から、その人の遺体の文を集める(その人の名前の行 → 主役・相手の行)。flags は A1 の選び方(主役/相手を決める)
const xmasNovelSilTextsOf = (rows, who, flags) => {
  const lead = flags && flags.f_A1 === 2 ? 'sorashido' : 'atsu';
  const res = (b) => (b === 'lead' ? lead : b === 'partner' ? (lead === 'atsu' ? 'sorashido' : 'atsu') : b);
  const list = Array.isArray(rows) ? rows.filter((r) => r && r.body) : [];
  const own = list.filter((r) => r.body === who || (Array.isArray(r.bodyWith) && r.bodyWith.includes(who)));
  const role = list.filter((r) => /^(lead|partner)$/.test(r.body) && res(r.body) === who);
  return [...own, ...role].map((r) => String(r.x || ''));
};
const xmasNovelSilFor = (who, rows, flags) => {
  const texts = xmasNovelSilTextsOf(rows, who, flags);
  const pose = xmasNovelSilPoseOf(texts);
  return { pose, props: xmasNovelSilPropsOf(who, texts, pose) };
};
// 描く(SVG)。className で色と縁を CSS からつける。fill は currentColor
//  fallen … 名前の無い倒れた影(data-xmas-novel-fallen の印をつける)
const XmasNovelSil = ({ who, pose = 'prone', props = [], className = '', style = undefined, tone = 'currentColor', fallen = false }) => {
  const g = useMemo(() => xmasNovelSilBuild(who, pose, props), [who, pose, (props || []).join(',')]);
  return (
    <svg className={`mh-nv-sil${className ? ` ${className}` : ''}`} viewBox={g.vb.map((n) => xmasNovelSilF(n)).join(' ')} preserveAspectRatio="xMidYMax meet" style={style} aria-hidden={fallen ? undefined : 'true'} aria-label={fallen ? '倒れた影' : undefined} data-xmas-novel-fallen={fallen ? '' : undefined} data-xmas-novel-sil={who || 'someone'} data-xmas-novel-sil-pose={pose}>
      <g transform={`scale(1 ${g.k})`} fill={tone} stroke={tone} strokeLinejoin="round" strokeLinecap="round">
        {g.prims.map((q, i) => (q.c ? <circle key={i} cx={xmasNovelSilF(q.c[0])} cy={xmasNovelSilF(q.c[1])} r={xmasNovelSilF(q.r)} stroke="none" />
          : q.l ? <line key={i} x1={xmasNovelSilF(q.l[0][0])} y1={xmasNovelSilF(q.l[0][1])} x2={xmasNovelSilF(q.l[1][0])} y2={xmasNovelSilF(q.l[1][1])} strokeWidth={xmasNovelSilF(q.w)} fill="none" />
            : <path key={i} d={q.d} strokeWidth={q.poly ? 2.2 : 0.8} />))}
      </g>
    </svg>
  );
};
