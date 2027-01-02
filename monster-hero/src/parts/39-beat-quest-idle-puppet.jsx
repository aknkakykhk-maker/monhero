// ── ビートクエストの待機の動き: 種族ごとの操り人形(社長 r1226-875「ちゃんとモンスターの特徴確認して」「全部伸び縮みにしてない？」) ──
// 絵は伸び縮みさせない。部位(頭・腕・尾・耳・帽子…)を、体の継ぎ目で切り分けて、付け根で回す・ずらすだけで動かす(transform は translate と rotate だけ)
// 「何でできた体か・どう立つか・しぐさ」の決めは docs/progress/beat-quest-idle-0102/TOKUCHOU.md。組み込みは 39-beat-quest-idle.jsx
//
// 1種族の表(場所は、どれも絵(正方形)の中の割合):
//   parts … 切り分ける部位。上から順に絵を取っていく。in 取る範囲の多角形 / o 付け根 / up 親の部位(親と一緒に動く。'root' 体ごと・null 地面に止まったまま)
//           z 重なりの順(体は 0。小さいほど後ろ)/ under 取った絵を広げておく所 [多角形, 色を拾う場所, ふちの線の色を拾う場所] の並び(手前の物の下へもぐらせて、境目にすき間を出さない)
//           m 取る範囲を多角形(in)でなく、本編の戦いの待機の切り分け(MONSTER_IDLE_RIGS の部位の番号)で決める。付け根の重なりは体にも残る(whole なら残さない。手前にある花など)
//           arm 武器を持つと形が変わる部位(腕)。変わっている時は切り分けず、体に残す
//           chain 付け根から先へ、節の曲がる所の点(節ごとに、前の節の続きとして曲がる)
//   back … [重なりの順, 多角形, 色を拾う場所, [内側の多角形, 色], [x, y, 横の半径, 縦の半径, 色を拾う場所]] その部位の裏側(帽子のつばの裏)を、もっと後ろに1枚置く。ふちの色の上に内側の色を重ね、最後に、かぶる所の影をぼかして描く
//   lose … 切り口のまわりの、となりの部位と混ざった色を消してから塗る時の太さ(ふちの線の濃い絵)
//   fill … 手前の部位が動いた時に見える、体の側の隠れた所(under と同じ書き方)。色はその子の絵から拾うので、染めた色にも付いてくる
//   air 浮いている子。地面の影を、高く浮くほど薄く小さくする
//   o 体ごと動く時の軸 / rest 残りの体が付く部位の名前 / move(t) … くり返し(0〜1)の中の形。{ 部位: { r 度, x, y }, 節のある部位: { r: (k) => 度 } }
const BEAT_QUEST_PUPPET_KEYS = 340; // 1本のくり返しを、いくつの形で書くか(30ms に1つ。するどい動きも丸まらない)
const beatQuestPuppetWave = (t, n, ph = 0) => Math.sin((t * n + ph) * Math.PI * 2);
const beatQuestPuppetTween = (P, u) => { if (u <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (u < P[i][0]) { const [a, p] = P[i - 1], [b, q] = P[i], v = (u - a) / (b - a); return p + (q - p) * v * v * (3 - 2 * v); } return P[P.length - 1][1]; };
const BEAT_QUEST_PUPPETS = (() => {
  const W = beatQuestPuppetWave, E = beatQuestPuppetTween, T = 10.2, at = (t, t0, sec) => (t - t0) * T / sec; // at … しぐさの中の進み(0〜1)
  return {
    // 岩。形は絶対に変えない。肩とひじの石の切れ目で分ける。両腕を少し持ち上げて、ずんと下ろし、頭を低くしてにらむ
    Golem: {
      o: [0.5, 0.9], lose: 0.01,
      parts: [
        { k: 'foreL', arm: 1, up: 'armL', z: -2, o: [0.25, 0.445], in: [[0, 0.424], [0.2, 0.424], [0.215, 0.4285], [0.312, 0.4215], [0.335, 0.43], [0.34, 0.55], [0.31, 0.75], [0.25, 0.82], [0, 0.82]], under: [[[[0.19, 0.405], [0.325, 0.4], [0.325, 0.44], [0.19, 0.44]], [0.245, 0.431]]] },
        { k: 'foreR', arm: 1, up: 'armR', z: -2, o: [0.747, 0.445], in: [[1, 0.424], [0.8, 0.424], [0.785, 0.4265], [0.69, 0.4165], [0.664, 0.43], [0.66, 0.55], [0.69, 0.75], [0.75, 0.82], [1, 0.82]], under: [[[[0.81, 0.405], [0.675, 0.395], [0.675, 0.44], [0.81, 0.44]], [0.735, 0.424]]] },
        { k: 'armL', arm: 1, up: 'root', z: -1, o: [0.29, 0.27], in: [[0, 0.15], [0.327, 0.15], [0.3265, 0.2065], [0.301, 0.25], [0.281, 0.29], [0.2715, 0.3155], [0.2735, 0.338], [0.3, 0.398], [0.312, 0.423], [0.3, 0.45], [0, 0.45]], under: [[[[0.3, 0.19], [0.345, 0.215], [0.355, 0.3], [0.275, 0.335], [0.262, 0.32], [0.28, 0.28]], [0.28, 0.24]], [[[0.262, 0.33], [0.345, 0.3], [0.355, 0.42], [0.3, 0.44]], [0.26, 0.39]]] },
        { k: 'armR', arm: 1, up: 'root', z: -1, o: [0.707, 0.27], in: [[1, 0.15], [0.664, 0.15], [0.6645, 0.206], [0.69, 0.25], [0.711, 0.29], [0.7255, 0.3155], [0.7235, 0.336], [0.7, 0.398], [0.6895, 0.4175], [0.7, 0.45], [1, 0.45]], under: [[[[0.69, 0.19], [0.645, 0.215], [0.64, 0.3], [0.722, 0.335], [0.735, 0.32], [0.715, 0.28]], [0.715, 0.24]], [[[0.735, 0.33], [0.65, 0.3], [0.64, 0.42], [0.695, 0.44]], [0.735, 0.385]]] },
        { k: 'head', up: 'root', z: 1, o: [0.497, 0.235], in: [[0.3765, 0.], [0.6235, 0.], [0.6135, 0.165], [0.5847, 0.1652], [0.5875, 0.196], [0.5934, 0.2356], [0.5622, 0.2496], [0.5613, 0.2429], [0.542, 0.2496], [0.5249, 0.2571], [0.5291, 0.2737], [0.5227, 0.2793], [0.5, 0.2815], [0.4706, 0.2795], [0.4628, 0.2731], [0.4664, 0.2577], [0.444, 0.2485], [0.4306, 0.2434], [0.43, 0.2479], [0.4272, 0.2485], [0.3999, 0.2311], [0.4075, 0.17], [0.4095, 0.165], [0.3865, 0.165]] },
      ],
      fill: [[[[0.39, 0.185], [0.61, 0.185], [0.61, 0.216], [0.39, 0.216]], [0.63, 0.203]], [[[0.39, 0.214], [0.61, 0.214], [0.61, 0.25], [0.53, 0.285], [0.46, 0.285], [0.39, 0.25]], [0.62, 0.235]]],
      move: (t) => {
        const b = 0.5 - 0.5 * W(t, 2, 0.25), u = at(t, 0.48, 2.9), up = E([[0, 0], [0.4, 1], [0.54, 1], [0.615, -0.1], [0.67, 0.07], [0.75, 0]], u), late = E([[0.05, 0], [0.45, 1], [0.56, 1], [0.64, -0.5], [0.72, 0.2], [0.8, 0]], u), glare = E([[0.5, 0], [0.62, 1], [0.86, 1], [1, 0]], u);
        return {
          armL: { r: 0.8 + 1.5 * W(t, 2) + 10 * up, y: -0.005 * b - 0.014 * up }, armR: { r: -0.8 + 1.5 * W(t, 2, -0.06) - 10 * up, y: -0.005 * b - 0.014 * up },
          foreL: { r: 1.3 * W(t, 2, -0.13) - 5 * late }, foreR: { r: 1.3 * W(t, 2, -0.19) + 5 * late },
          head: { r: 1.1 * W(t, 1, 0.1) * (1 - glare) - 2.2 * glare, x: 0.008 * W(t, 1, 0.1) * (1 - glare) - 0.008 * glare, y: -0.004 * b - 0.005 * up + 0.014 * glare },
        };
      },
    },
    // 人魚。足もとは無く、体ごと水に浮く。腰から尾びれの先へ、遅れて波が伝わる。上半身はほぼ立てたまま。髪の先と腕が水にゆれる
    Undine: {
      air: 1, o: [0.49, 0.42],
      parts: [
        { k: 'tail', up: 'root', z: 1, o: [0.483, 0.56], in: [[0.4025, 0.545], [0.562, 0.545], [0.562, 0.6], [0.557, 0.64], [0.62, 0.74], [0.82, 0.74], [0.82, 1], [0.34, 1], [0.34, 0.62], [0.4025, 0.59]], chain: [[0.483, 0.56], [0.482, 0.605], [0.486, 0.65], [0.497, 0.692], [0.518, 0.73], [0.547, 0.762], [0.58, 0.787], [0.617, 0.806]] },
        { k: 'armL', arm: 1, up: 'root', z: 2, o: [0.421, 0.335], in: [[0.411, 0.3175], [0.4005, 0.343], [0.392, 0.362], [0.3765, 0.384], [0.36, 0.412], [0.3445, 0.444], [0.3305, 0.475], [0.32, 0.495], [0.319, 0.518], [0.3225, 0.532], [0.333, 0.5345], [0.342, 0.5315], [0.349, 0.531], [0.3575, 0.525], [0.3625, 0.5125], [0.371, 0.5105], [0.379, 0.502], [0.3835, 0.485], [0.3885, 0.465], [0.3925, 0.447], [0.4065, 0.41], [0.4195, 0.372], [0.428, 0.35], [0.4355, 0.341], [0.43, 0.334], [0.42, 0.328]] },
        { k: 'armR', arm: 1, up: 'root', z: 2, o: [0.542, 0.335], in: [[0.5565, 0.3135], [0.5625, 0.34], [0.571, 0.362], [0.582, 0.382], [0.595, 0.405], [0.61, 0.44], [0.6235, 0.465], [0.633, 0.482], [0.639, 0.5], [0.643, 0.52], [0.64, 0.532], [0.632, 0.535], [0.625, 0.534], [0.619, 0.532], [0.611, 0.5315], [0.603, 0.52], [0.6, 0.5135], [0.592, 0.5115], [0.583, 0.5], [0.576, 0.48], [0.5725, 0.46], [0.5685, 0.443], [0.5545, 0.4], [0.539, 0.372], [0.5315, 0.345], [0.5265, 0.33], [0.535, 0.338], [0.547, 0.322]] },
        { k: 'lockR', up: 'root', z: -1, o: [0.66, 0.39], in: [[0.643, 0.404], [0.655, 0.372], [0.75, 0.4], [0.75, 0.58], [0.68, 0.58], [0.677, 0.5], [0.66, 0.445]], under: [[[[0.62, 0.36], [0.67, 0.36], [0.69, 0.41], [0.64, 0.42]], [0.645, 0.385]]], chain: [[0.66, 0.392], [0.68, 0.43], [0.696, 0.468], [0.704, 0.508]] },
        { k: 'hairL', up: 'root', z: -1, o: [0.372, 0.52], in: [[0.325, 0.5], [0.4025, 0.5], [0.4025, 0.59], [0.39, 0.61], [0.325, 0.61]], under: [[[[0.33, 0.47], [0.43, 0.47], [0.43, 0.6], [0.4, 0.6], [0.34, 0.54]], [0.39, 0.52]]] },
        { k: 'hairR', up: 'root', z: -1, o: [0.598, 0.52], in: [[0.5635, 0.515], [0.665, 0.515], [0.655, 0.59], [0.6, 0.66], [0.5575, 0.645], [0.5635, 0.6]], under: [[[[0.53, 0.49], [0.66, 0.49], [0.65, 0.54], [0.56, 0.62], [0.53, 0.6]], [0.58, 0.53]]] },
      ],
      fill: [[[[0.4, 0.31], [0.44, 0.33], [0.4, 0.5], [0.34, 0.54], [0.32, 0.5]], [0.38, 0.355]], [[[0.565, 0.31], [0.525, 0.33], [0.575, 0.5], [0.62, 0.54], [0.645, 0.5]], [0.59, 0.37]], [[[0.4, 0.53], [0.565, 0.53], [0.565, 0.575], [0.4, 0.575]], null]],
      move: (t) => {
        const go = E([[0.46, 0], [0.56, 1], [0.7, 1], [0.84, 0]], t), p = t * 3, k9 = [0.7, 1.5, 2.1, 2.7, 3.3, 3.9, 4.6, 5.6];
        return {
          root: { y: -0.016 + 0.016 * W(t, 2) - 0.008 * go, x: 0.007 * W(t, 1, 0.1), r: 1.1 * W(t, 2, 0.28) },
          tail: { r: (k) => k9[k] * (1 + 0.7 * go) * Math.sin((p - k * 0.085) * Math.PI * 2) },
          armL: { r: 3 + 3 * W(t, 2, -0.2) + 3 * go }, armR: { r: -3 - 3 * W(t, 2, -0.27) - 3 * go },
          lockR: { r: (k) => 2.4 * W(t, 2, -0.3 - k * 0.1) }, hairL: { r: 3.5 * W(t, 2, -0.35) }, hairR: { r: 3 * W(t, 2, -0.42) },
        };
      },
    },
    // 封印されていた刃の化け物。腕を組んで、ほとんど動かない。たまに一瞬だけ、刃の腕がひらいて、顔がするどく動く。刃はひじの球で回る
    Zan: {
      o: [0.5, 0.92],
      parts: [
        { k: 'bladeL', up: 'root', z: 1, o: [0.226, 0.333], in: [[0, 0.26], [0.19, 0.29], [0.2, 0.3015], [0.215, 0.3035], [0.2275, 0.3115], [0.2125, 0.3205], [0.229, 0.3435], [0.2515, 0.3415], [0.262, 0.35], [0.27, 0.4], [0.32, 0.6], [0.32, 0.9], [0, 0.9]] },
        { k: 'bladeR', up: 'root', z: 1, o: [0.774, 0.333], in: [[1, 0.26], [0.81, 0.29], [0.8, 0.3015], [0.785, 0.3035], [0.7725, 0.3115], [0.7875, 0.3205], [0.771, 0.3435], [0.7485, 0.3415], [0.738, 0.35], [0.73, 0.4], [0.68, 0.6], [0.68, 0.9], [1, 0.9]] },
        { k: 'head', up: 'root', z: 1, o: [0.5, 0.27], in: [[0.2, -0.05], [0.8, -0.05], [0.8, 0.14], [0.66, 0.15], [0.638, 0.165], [0.615, 0.205], [0.598, 0.243], [0.577, 0.262], [0.566, 0.276], [0.548, 0.298], [0.528, 0.311], [0.5, 0.3135], [0.472, 0.311], [0.452, 0.298], [0.434, 0.276], [0.423, 0.262], [0.402, 0.243], [0.385, 0.205], [0.362, 0.165], [0.34, 0.15], [0.2, 0.14]] },
      ],
      fill: [[[[0.425, 0.255], [0.575, 0.255], [0.56, 0.295], [0.53, 0.325], [0.47, 0.325], [0.44, 0.295]], [0.5, 0.325]], [[[0.205, 0.305], [0.245, 0.29], [0.262, 0.335], [0.235, 0.352], [0.208, 0.34]], [0.222, 0.333]], [[[0.795, 0.305], [0.755, 0.29], [0.738, 0.335], [0.765, 0.352], [0.792, 0.34]], [0.778, 0.333]]],
      move: (t) => {
        const u = at(t, 0.5, 2.4), cut = E([[0, 0], [0.05, -0.14], [0.085, 1.08], [0.13, 0.96], [0.17, 1], [0.56, 1], [1, 0]], u), look = E([[0.07, 0], [0.11, 1.1], [0.15, 1], [0.6, 1], [0.95, 0]], u), low = 0.5 - 0.5 * W(t, 2, 0.25);
        return {
          bladeL: { r: 0.9 * low + 13 * cut }, bladeR: { r: -0.9 * (0.5 - 0.5 * W(t, 2, 0.17)) - 13 * cut },
          head: { r: 0.5 * W(t, 1, 0.2) - 6 * look, x: -0.01 * look, y: 0.003 * low + 0.006 * look },
        };
      },
    },
    // 手品師のおばけ。足が無く、体ごとふわふわ浮く。頭をかしげ、帽子をちょこんと浮かせて、かぶり直す
    Ghost: {
      air: 1, o: [0.5, 0.7], lose: 0.014,
      parts: [
        { k: 'hat', up: 'head', z: 4, o: [0.5, 0.34], back: [2.9, [[0.31, 0.36], [0.36, 0.3], [0.5, 0.29], [0.64, 0.3], [0.69, 0.36], [0.66, 0.406], [0.62, 0.413], [0.56, 0.418], [0.5, 0.4195], [0.44, 0.418], [0.38, 0.413], [0.33, 0.4045]], [0.33, 0.4], [[[0.315, 0.35], [0.36, 0.3], [0.5, 0.288], [0.64, 0.3], [0.685, 0.35], [0.67, 0.3965], [0.62, 0.4055], [0.56, 0.4105], [0.5, 0.412], [0.44, 0.4105], [0.38, 0.4055], [0.325, 0.3965]], [0.3, 0.37]], [0.5, 0.35, 0.128, 0.056, [0.3655, 0.337]]], in: [[0, 0], [1, 0], [1, 0.4536], [0.6562, 0.4536], [0.6527, 0.4272], [0.6465, 0.4052], [0.6386, 0.3832], [0.6298, 0.3612], [0.6188, 0.3399], [0.6078, 0.328], [0.5792, 0.3192], [0.544, 0.3135], [0.5, 0.3122], [0.4648, 0.3131], [0.4296, 0.3166], [0.3988, 0.3236], [0.3737, 0.3342], [0.3636, 0.348], [0.3526, 0.3656], [0.3438, 0.3876], [0.3372, 0.4065], [0.3328, 0.436], [0.3297, 0.4598], [0, 0.4598]] },
        { k: 'handL', arm: 1, up: 'root', z: 2, o: [0.385, 0.66], in: [[0.2715, 0.705], [0.2795, 0.668], [0.302, 0.643], [0.345, 0.6335], [0.378, 0.642], [0.4025, 0.6605], [0.4225, 0.692], [0.4235, 0.717], [0.4075, 0.748], [0.381, 0.777], [0.35, 0.788], [0.322, 0.784], [0.295, 0.762], [0.278, 0.733]] },
        { k: 'handR', arm: 1, up: 'root', z: 2, o: [0.615, 0.66], in: [[0.5835, 0.7], [0.5925, 0.67], [0.619, 0.6415], [0.655, 0.6275], [0.692, 0.634], [0.7155, 0.658], [0.7235, 0.7], [0.7155, 0.747], [0.698, 0.777], [0.671, 0.786], [0.638, 0.7735], [0.607, 0.748], [0.588, 0.722]] },
        { k: 'head', up: 'root', z: 3, lose: 0.016, o: [0.505, 0.55], in: [[0.2, 0.2], [0.8, 0.2], [0.8, 0.5], [0.61, 0.545], [0.552, 0.5565], [0.49, 0.5595], [0.43, 0.5575], [0.37, 0.53], [0.2, 0.47]], under: [[[[0.3319, 0.4598], [0.335, 0.436], [0.3394, 0.4065], [0.346, 0.3876], [0.3548, 0.3656], [0.3658, 0.348], [0.382, 0.325], [0.402, 0.305], [0.425, 0.29], [0.45, 0.28], [0.475, 0.275], [0.4985, 0.274], [0.522, 0.2755], [0.547, 0.281], [0.571, 0.291], [0.592, 0.305], [0.61, 0.324], [0.6205, 0.3445], [0.6276, 0.3612], [0.6364, 0.3832], [0.6443, 0.4052], [0.6505, 0.4272], [0.654, 0.4536]], [0.5, 0.326], [0.3335, 0.455]]] },
        { k: 'tail', up: 'root', z: 1, o: [0.61, 0.9], in: [[0.607, 0.83], [0.66, 0.8], [0.84, 0.8], [0.84, 0.95], [0.7, 0.96], [0.607, 0.99]], chain: [[0.618, 0.905], [0.655, 0.884], [0.69, 0.864], [0.722, 0.852]] },
      ],
      fill: [[[[0.43, 0.53], [0.56, 0.53], [0.56, 0.58], [0.43, 0.58]], [0.5, 0.575]], [[[0.365, 0.64], [0.44, 0.65], [0.44, 0.74], [0.4, 0.79], [0.368, 0.785]], [0.45, 0.7]], [[[0.565, 0.6], [0.64, 0.635], [0.618, 0.67], [0.613, 0.72], [0.622, 0.765], [0.61, 0.78], [0.565, 0.76]], [0.55, 0.72]], [[[0.59, 0.81], [0.625, 0.84], [0.66, 0.855], [0.66, 0.93], [0.6, 1], [0.58, 0.99]], null]],
      move: (t) => {
        const u = at(t, 0.47, 3), nod = E([[0, 0], [0.16, 1], [0.66, 1], [0.86, 0]], u), hop = E([[0.16, 0], [0.22, -0.12], [0.34, 1.06], [0.42, 1], [0.58, 1], [0.66, -0.08], [0.71, 0.1], [0.77, 0]], u), tip = E([[0.26, 0], [0.38, 1], [0.46, 0.55], [0.56, 1], [0.65, 0]], u);
        return {
          root: { y: -0.018 + 0.018 * W(t, 2), x: 0.014 * W(t, 1, 0.12), r: 2.4 * W(t, 1, 0.2) },
          head: { r: 2.2 * W(t, 2, -0.12) * (1 - nod) + 7 * nod, y: 0.004 * W(t, 2, -0.1) }, hat: { r: 13 * tip, y: -0.055 * hop, x: 0.012 * hop },
          handL: { r: 9 * W(t, 2, -0.16), y: 0.008 * W(t, 2, -0.2) }, handR: { r: -9 * W(t, 2, -0.24) * (1 - nod) - 20 * nod, y: 0.008 * W(t, 2, -0.3) - 0.035 * nod, x: 0.008 * nod },
          tail: { r: (k) => [2, 3.5, 4.5, 6][k] * W(t, 3, -k * 0.11) },
        };
      },
    },
    // 小さな格闘家。両足で構え、小さなステップで弾んで、左右の腕を1回ずつ軽く出す。耳がおくれて付いてくる。足(すねから下)は、その場で踏みかえる
    Ham: {
      o: [0.505, 0.9], rest: 'body',
      parts: [
        { k: 'body', o: [0.505, 0.84], up: 'root', empty: true },
        { k: 'legL', up: null, z: -3, o: [0.41, 0.93], in: [[0.3, 0.8425], [0.385, 0.8405], [0.42, 0.8385], [0.4515, 0.8235], [0.4635, 0.813], [0.4685, 0.8], [0.476, 0.789], [0.49, 0.787], [0.505, 0.789], [0.505, 1], [0.3, 1]], under: [[[[0.37, 0.8], [0.49, 0.75], [0.5, 0.8], [0.47, 0.86], [0.37, 0.86]], [0.43, 0.855]]] },
        { k: 'legR', up: null, z: -3, o: [0.62, 0.93], in: [[0.72, 0.8435], [0.64, 0.8425], [0.6, 0.8385], [0.578, 0.826], [0.561, 0.8225], [0.5555, 0.8], [0.545, 0.793], [0.53, 0.787], [0.505, 0.789], [0.505, 1], [0.72, 1]], under: [[[[0.645, 0.8], [0.52, 0.75], [0.52, 0.8], [0.55, 0.86], [0.645, 0.86]], [0.6, 0.855]]] },
        { k: 'earL', up: 'head', z: 1, o: [0.457, 0.325], in: [[0.32, 0], [0.5, 0], [0.4845, 0.2795], [0.4555, 0.297], [0.462, 0.309], [0.4455, 0.335], [0.4365, 0.3475], [0.34, 0.33]], under: [[[[0.42, 0.26], [0.5, 0.26], [0.49, 0.34], [0.45, 0.37], [0.42, 0.35]], [0.437, 0.33]]] },
        { k: 'earR', up: 'head', z: 1, o: [0.577, 0.325], in: [[0.72, 0], [0.53, 0], [0.5455, 0.2895], [0.555, 0.3], [0.555, 0.3155], [0.5705, 0.3345], [0.5935, 0.347], [0.69, 0.33]], under: [[[[0.62, 0.26], [0.53, 0.26], [0.54, 0.34], [0.58, 0.37], [0.62, 0.35]], [0.596, 0.33]]] },
        { k: 'head', up: 'body', z: 2, o: [0.51, 0.48], in: [[0.38, 0.2], [0.65, 0.2], [0.66, 0.44], [0.61, 0.475], [0.56, 0.488], [0.511, 0.4915], [0.46, 0.4885], [0.41, 0.473], [0.38, 0.44]] },
        { k: 'armL', arm: 1, up: 'body', z: -1, o: [0.443, 0.54], in: [[0.2, 0.49], [0.44, 0.497], [0.4655, 0.504], [0.4405, 0.5215], [0.4505, 0.5255], [0.4385, 0.541], [0.4335, 0.558], [0.4385, 0.5705], [0.4335, 0.577], [0.428, 0.577], [0.42, 0.585], [0.41, 0.598], [0.4, 0.611], [0.39, 0.627], [0.38, 0.637], [0.37, 0.645], [0.36, 0.653], [0.345, 0.667], [0.332, 0.682], [0.315, 0.7], [0.2, 0.7]], under: [[[[0.42, 0.5], [0.5, 0.503], [0.475, 0.57], [0.435, 0.578]], [0.415, 0.545]]] },
        { k: 'armR', arm: 1, up: 'body', z: -1, o: [0.583, 0.54], in: [[0.82, 0.49], [0.59, 0.497], [0.5685, 0.5045], [0.5685, 0.5115], [0.5895, 0.5215], [0.5785, 0.5265], [0.592, 0.547], [0.5945, 0.56], [0.5915, 0.5675], [0.597, 0.574], [0.606, 0.584], [0.62, 0.605], [0.63, 0.621], [0.64, 0.638], [0.65, 0.649], [0.665, 0.665], [0.68, 0.682], [0.692, 0.7], [0.82, 0.7]], under: [[[[0.612, 0.5], [0.535, 0.503], [0.555, 0.57], [0.597, 0.576]], [0.617, 0.545]]] },
      ],
      fill: [[[[0.44, 0.45], [0.58, 0.45], [0.58, 0.505], [0.44, 0.505]], [0.51, 0.497]]],
      move: (t) => {
        const e = E([[0, 0.25], [0.26, 0.25], [0.36, 1], [0.78, 1], [0.9, 0.25]], t), beat = 0.5 - 0.5 * W(t, 16, 0.25), sway = W(t, 8), g = (e - 0.25) / 0.75, hit = (t0) => E([[0, 0], [0.16, -0.2], [0.34, 1], [0.5, 1], [1, 0]], at(t, t0, 0.62)), a = hit(0.53), b = hit(0.59);
        return {
          body: { y: 0.014 * e * beat, x: 0.011 * e * sway + 0.006 * (b - a), r: 1.3 * e * sway + 2 * (b - a) },
          legL: { y: -0.012 * g * Math.max(0, sway) }, legR: { y: -0.012 * g * Math.max(0, -sway) },
          head: { r: -1 * e * sway - 1.5 * (b - a), y: 0.004 * e * W(t, 16, 0.12) },
          earL: { r: -5 * e * W(t, 16, 0.02) - 3 * g - 4 * (b - a) }, earR: { r: 5 * e * W(t, 16, 0.05) + 3 * g - 4 * (b - a) },
          armL: { r: 2 * W(t, 2) + 12 * g + 4 * e * W(t, 16, 0.1) + 27 * a }, armR: { r: -2 * W(t, 2, 0.1) - 12 * g - 4 * e * W(t, 16, 0.16) - 27 * b },
        };
      },
    },
  };
})();
const beatQuestPuppetOf = (sp) => (Object.hasOwn(BEAT_QUEST_PUPPETS, sp) ? BEAT_QUEST_PUPPETS[sp] : Object.hasOwn(BEAT_QUEST_PUPPETS_MORE, sp) ? BEAT_QUEST_PUPPETS_MORE[sp] : null);

// ── 切り分け ──
const beatQuestPuppetCv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
const beatQuestPuppetPath = (g, P) => { g.beginPath(); P.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); };
const beatQuestPuppetBox = (P, W, H, pad = 2) => { const X = P.map((p) => p[0]), Y = P.map((p) => p[1]), x = Math.max(0, Math.floor(Math.min(...X)) - pad), y = Math.max(0, Math.floor(Math.min(...Y)) - pad); return [x, y, Math.min(W, Math.ceil(Math.max(...X)) + pad) - x, Math.min(H, Math.ceil(Math.max(...Y)) + pad) - y]; };
// 絵 c の、透けている所の下を塗る。A … [多角形, 色を拾う場所, ふちの線の色を拾う場所](c の中の画素。色の場所は元の絵の画素)。元から絵のあった所(mask)だけを塗り、輪郭の外へは出さない
//   色の場所が無い時は、いちばん近い絵の色を広げて、ぼかす
const beatQuestPuppetTone = (mask, [x, y], n = 3) => { const d = mask.getContext('2d').getImageData(Math.round(x) - n, Math.round(y) - n, n * 2 + 1, n * 2 + 1).data, v = [0, 0, 0, 0]; for (let i = 0; i < d.length; i += 4) { const a = d[i + 3]; v[0] += d[i] * a; v[1] += d[i + 1] * a; v[2] += d[i + 2] * a; v[3] += a; } return v[3] ? `rgb(${v.slice(0, 3).map((q) => Math.round(q / v[3])).join()})` : '#000'; };
const beatQuestPuppetUnder = (c, [area, tone, line], unit, mask, mx = 0, my = 0, lose = null, ink = mask) => {
  const G = c.getContext('2d'); if (lose) { G.save(); beatQuestPuppetPath(G, area); G.clip(); G.globalCompositeOperation = 'destination-out'; G.lineWidth = lose[1]; G.lineJoin = 'round'; for (const P of lose[0]) { beatQuestPuppetPath(G, P); G.stroke(); } G.restore(); }
  const far = unit * 0.08, [x, y, w, h] = beatQuestPuppetBox(area, c.width, c.height, tone ? 2 : Math.ceil(far)); if (!(w > 0 && h > 0)) return; const [a, g] = beatQuestPuppetCv(w, h);
  if (tone) { g.fillStyle = beatQuestPuppetTone(ink, tone); g.fillRect(0, 0, w, h); if (line) { g.save(); g.translate(-x, -y); g.strokeStyle = beatQuestPuppetTone(ink, line, 1); g.lineWidth = unit * 0.007; beatQuestPuppetPath(g, area); g.stroke(); g.restore(); } } else {
    const [b, q] = beatQuestPuppetCv(w, h), near = () => { q.clearRect(0, 0, w, h); q.drawImage(a, 0, 0); }; g.drawImage(c, -x, -y); g.globalCompositeOperation = 'destination-over';
    for (let d = 1; d <= far; d *= 2) { near(); for (const [X, Y] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) g.drawImage(b, X * d, Y * d); }
    const [m, n] = beatQuestPuppetCv(w / 6, h / 6); n.drawImage(a, 0, 0, m.width, m.height); g.globalCompositeOperation = 'source-over'; g.imageSmoothingQuality = 'high'; for (let i = 0; i < 3; i++) g.drawImage(m, 0, 0, w, h); b.width = m.width = 0;
  }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, -x - mx, -y - my);
  G.save(); beatQuestPuppetPath(G, area); G.clip(); G.globalCompositeOperation = 'destination-over'; G.drawImage(a, x, y); G.restore(); a.width = 0;
};
// 箱を、2つの直線の間だけに切った多角形(節の範囲)。L … [x, y, 向きのcos, sin, ずらし, 1 = 先の側を残す / -1 = 手前の側を残す]
const beatQuestPuppetHalf = (P, [x, y, c, s, d, way]) => { const f = ([X, Y]) => ((X - x) * c + (Y - y) * s - d) * way, out = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if (a * b < 0) { const v = a / (a - b); out.push([p[0] + (q[0] - p[0]) * v, p[1] + (q[1] - p[1]) * v]); } }); return out; };
// bare … 装備の無い体の絵(色を拾う所。仮面などの色を拾わない)
// back … 体の後ろの装備(マント)だけの絵。体と一緒に動く部位 'cape' になる
// front … 焼いた絵(canvas)・at(x, y) 割合 → 画素・skip(多角形) その部位が、武器を持ち上げるなどで形が変わっていれば true(切り分けない)・rest 画面へ手を返す
// masks … 本編の切り分けの絵 { body 体, parts: [部位…], put(g, 絵) 焼いた絵の中の場所へ描く }(m の部位がある子だけ)。skip には、多角形の代わりに部位の絵が渡る
// 戻り値 { cv 全部の部位を並べた1枚, parts [{ node, x, y, w, h 絵の中の四角, u, v 並べた絵の中の場所 }](後ろから順), nodes { 名前: { o, up } } }
const beatQuestPuppetCut = async (sp, front, at, { skip = null, back = null, bare = null, masks = null, rest = async () => {} } = {}) => {
  const R = beatQuestPuppetOf(sp), W = front.width, H = front.height, px = (P) => P.map((p) => at(...p)), unit = at(1, 0)[0] - at(0, 0)[0], [body, bg] = beatQuestPuppetCv(W, H), nodes = { root: { o: at(...R.o), up: null } }, layers = []; bg.drawImage(front, 0, 0); await rest();
  const off = new Set(), cuts = []; // cuts … ここまでに切った形
  for (const q of R.parts) {
    if (q.empty) { nodes[q.k] = { o: at(...q.o), up: q.up }; continue; }
    const M = q.m === undefined ? null : masks && masks.parts[q.m]; if (q.m !== undefined && !M) { off.add(q.k); continue; }
    if (off.has(q.up) || (skip && skip(M || px(q.in), !!q.arm))) { off.add(q.k); continue; } // 動かさない部位は、体に残す(子の部位も)
    const P = M ? [[0, 0], [W, 0], [W, H], [0, H]] : px(q.in), all = [...P, ...(q.under || []).flatMap((v) => px(v[0]))], [x, y, w, h] = beatQuestPuppetBox(all, W, H, 4); if (!(w > 0 && h > 0)) continue;
    const [c, g] = beatQuestPuppetCv(w, h);
    if (M) { masks.put(g, M); g.globalCompositeOperation = 'source-in'; g.drawImage(front, 0, 0); g.globalCompositeOperation = 'source-over'; await rest(); const [e, f] = beatQuestPuppetCv(W, H); masks.put(f, M); if (!q.whole) { f.globalCompositeOperation = 'destination-out'; masks.put(f, masks.body); } bg.save(); bg.globalCompositeOperation = 'destination-out'; bg.drawImage(e, 0, 0); bg.restore(); e.width = 0; await rest(); } else {
      g.translate(-x, -y); g.save(); beatQuestPuppetPath(g, P); g.clip(); g.drawImage(body, 0, 0); g.restore(); g.setTransform(1, 0, 0, 1, 0, 0);
      bg.save(); bg.globalCompositeOperation = 'destination-out'; beatQuestPuppetPath(bg, P); bg.fill(); bg.restore(); cuts.push(P); await rest();
    }
    for (const [B, tone, line] of q.under || []) { beatQuestPuppetUnder(c, [px(B).map(([X, Y]) => [X - x, Y - y]), tone && at(...tone), line && at(...line)], unit, front, x, y, q.lose ? [cuts.map((v) => v.map(([X, Y]) => [X - x, Y - y])), unit * q.lose] : null, bare || front); await rest(); }
    if (q.back) { const B = px(q.back[1]), [X, Y, w9, h9] = beatQuestPuppetBox(B, W, H, 2), [e, f] = beatQuestPuppetCv(w9, h9); f.translate(-X, -Y); f.fillStyle = beatQuestPuppetTone(bare || front, at(...q.back[2])); beatQuestPuppetPath(f, B); f.fill(); const ink = (v) => beatQuestPuppetTone(bare || front, at(...v), 2);
      if (q.back[3]) { f.clip(); f.fillStyle = ink(q.back[3][1]); beatQuestPuppetPath(f, px(q.back[3][0])); f.fill(); }
      if (q.back[4]) { const [cx, cy, rx, ry, v] = q.back[4], [X9, Y9] = at(cx, cy), c9 = ink(v); f.translate(X9, Y9); f.scale(rx * unit, ry * unit); const G9 = f.createRadialGradient(0, 0, 0.45, 0, 0, 1); G9.addColorStop(0, c9); G9.addColorStop(1, c9.replace('rgb(', 'rgba(').replace(')', ',0)')); f.fillStyle = G9; f.fillRect(-1, -1, 2, 2); }
      layers.push({ node: q.k, z: q.back[0], c: e, x: X, y: Y }); }
    if (!q.chain) { nodes[q.k] = { o: at(...q.o), up: q.up }; layers.push({ node: q.k, z: q.z, c, x, y }); continue; }
    const C = px(q.chain), over = unit * 0.01, dir = C.map((p, i) => { const a = C[Math.max(0, i - 1)], b = C[Math.min(C.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; });
    for (let i = 0; i < C.length; i++) { // 節: 向きと直角に切り、となりと over だけ重ねる
      const name = `${q.k}.${i}`; nodes[name] = { o: C[i], up: i ? `${q.k}.${i - 1}` : q.up }; let F = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
      if (i) F = beatQuestPuppetHalf(F, [...C[i], ...dir[i], -over, 1]); if (i < C.length - 1) F = beatQuestPuppetHalf(F, [...C[i + 1], ...dir[i + 1], over, -1]); if (F.length < 3) continue;
      const [X, Y, w9, h9] = beatQuestPuppetBox(F, W, H, 1), [e, f] = beatQuestPuppetCv(w9, h9); f.translate(-X, -Y); beatQuestPuppetPath(f, F); f.clip(); f.drawImage(c, x, y); layers.push({ node: name, z: q.z + i * 0.01, c: e, x: X, y: Y });
    }
    c.width = 0; await rest();
  }
  const cut = R.lose ? [cuts, unit * R.lose] : null; for (const [P, tone, line] of R.fill || []) { beatQuestPuppetUnder(body, [px(P), tone && at(...tone), line && at(...line)], unit, front, 0, 0, cut, bare || front); await rest(); }
  layers.push({ node: R.rest || 'root', z: 0, c: body, x: 0, y: 0 });
  if (back) { const n = 64, [s, g] = beatQuestPuppetCv(n, n); g.drawImage(back, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; let t = n, b = 0; for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 8) { const Y = (i / n) | 0; if (Y < t) t = Y; if (Y > b) b = Y; } s.width = 0; if (b > t) { const [c, f] = beatQuestPuppetCv(W, H); f.drawImage(back, 0, 0); nodes.cape = { o: [at(0.5, 0)[0], (t + (b - t) * 0.12) / n * H], up: R.rest || 'root' }; layers.push({ node: 'cape', z: -9, c, x: 0, y: 0 }); await rest(); } }
  // 絵のある所だけに詰めて、1枚に並べる(絵の読み込みを1回にする)
  for (const L of layers) { const n = 64, [s, g] = beatQuestPuppetCv(n, n); g.drawImage(L.c, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; let l = n, t = n, r = 0, b = 0; const E9 = [[1, 0], [-1, 0], [0, -1], [0.8, -1], [-0.8, -1]].map(([p, q]) => [p, q, -1e9, 0, 0]); /* いちばん先の点(左右・上・斜め上) */ for (let i = 0; i < n * n; i++) if (d[i * 4 + 3] > 1) { const X = i % n, Y = (i / n) | 0; if (X < l) l = X; if (X >= r) r = X + 1; if (Y < t) t = Y; if (Y >= b) b = Y + 1; if (d[i * 4 + 3] > 60) for (const e of E9) { const v = X * e[0] + Y * e[1]; if (v > e[2]) { e[2] = v; e[3] = X + 0.5; e[4] = Y + 0.5; } } } s.width = 0; L.ext = E9.filter((e) => e[2] > -1e9).map((e) => [L.x + e[3] * L.c.width / n, L.y + e[4] * L.c.height / n]); if (r <= l) { L.w = 0; continue; } const kx = L.c.width / n, ky = L.c.height / n; L.sx = Math.max(0, Math.floor((l - 1) * kx)); L.sy = Math.max(0, Math.floor((t - 1) * ky)); L.w = Math.min(L.c.width, Math.ceil((r + 1) * kx)) - L.sx; L.h = Math.min(L.c.height, Math.ceil((b + 1) * ky)) - L.sy; }
  const use = layers.filter((L) => L.w > 0), wide = Math.max(W, ...use.map((L) => L.w)); let u = 0, v = 0, row = 0; for (const L of [...use].sort((a, b) => b.h - a.h)) { if (u && u + L.w > wide) { u = 0; v += row + 2; row = 0; } L.u = u; L.v = v; u += L.w + 2; row = Math.max(row, L.h); }
  const [cv, g] = beatQuestPuppetCv(wide, v + row); for (const L of use) { g.drawImage(L.c, L.sx, L.sy, L.w, L.h, L.u, L.v, L.w, L.h); L.c.width = 0; }
  return { cv, W, unit, nodes, parts: use.sort((a, b) => a.z - b.z).map((L) => ({ node: L.node, x: L.x + L.sx, y: L.y + L.sy, w: L.w, h: L.h, u: L.u, v: L.v, ext: L.ext })) };
};
// ── 動き ── 1周の全部の形。fit … 枠までの空きが足りない時に、全体の動きを小さくする倍率。戻り値 { 部位: [{ transform }] }。軸はその部位の付け根
const beatQuestPuppetPose = (sp, cut, t, fit = 1) => { // t の形。(部位) => [付け根の今の場所 x, y, 傾き(度)]
  const M = beatQuestPuppetOf(sp).move(t), done = {}, rad = Math.PI / 180;
  const go = (k) => { if (done[k]) return done[k]; const n = cut.nodes[k], [name, j] = k.split('.'), m = M[name] || (name === 'cape' ? { r: 1.3 * beatQuestPuppetWave(t, 2, -0.12) + 0.5 * beatQuestPuppetWave(t, 3, 0.1) } : {}), r = (typeof m.r === 'function' ? m.r(Number(j)) : m.r || 0) * fit, dx = (j && j !== '0' ? 0 : m.x || 0) * cut.unit * fit, dy = (j && j !== '0' ? 0 : m.y || 0) * cut.unit * fit; if (!n.up || !cut.nodes[n.up]) return (done[k] = [n.o[0] + dx, n.o[1] + dy, r]); const [X, Y, a] = go(n.up), o = cut.nodes[n.up].o, c = Math.cos(a * rad), s = Math.sin(a * rad), x = n.o[0] - o[0] + dx, y = n.o[1] - o[1] + dy; return (done[k] = [X + x * c - y * s, Y + x * s + y * c, a + r]); };
  return go;
};
const beatQuestPuppetKeys = (sp, cut, fit = 1) => {
  const N = BEAT_QUEST_PUPPET_KEYS, names = Object.keys(cut.nodes), out = Object.fromEntries(names.map((k) => [k, []]));
  for (let i = 0; i <= N; i++) { const go = beatQuestPuppetPose(sp, cut, i / N % 1, fit); for (const k of names) { const [x, y, a] = go(k), o = cut.nodes[k].o; out[k].push({ transform: `translate(${(x - o[0]).toFixed(2)}px,${(y - o[1]).toFixed(2)}px) rotate(${a.toFixed(3)}deg)` }); } }
  return out;
};
// 枠の中に収まる動きの大きさ(0.15〜1)。room … 止まった形の左・右・上の、枠までの空き(絵の画素)。部位の先(ext)が1周のどこでも出ない倍率にする
const beatQuestPuppetFit = (sp, cut, [L, R, U]) => {
  const all = cut.parts.flatMap((q) => q.ext.map(([x, y]) => [q.node, x, y])), l = Math.min(...all.map((v) => v[1])), r = Math.max(...all.map((v) => v[1])), u = Math.min(...all.map((v) => v[2])); let out = [0, 0, 0];
  for (let i = 0; i < 68; i++) { const go = beatQuestPuppetPose(sp, cut, i / 68); for (const [k, x, y] of all) { const [X, Y, a] = go(k), o = cut.nodes[k].o, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180), dx = x - o[0], dy = y - o[1], nx = X + dx * c - dy * s, ny = Y + dx * s + dy * c; out = [Math.max(out[0], l - nx), Math.max(out[1], nx - r), Math.max(out[2], u - ny)]; } }
  return Math.max(0.15, Math.min(1, ...[L, R, U].map((v, i) => (out[i] > 1 ? Math.max(0, v) / out[i] : 1))));
};
// 地面の影の形。高く浮くほど、薄く小さく(浮いていない子は null)
const beatQuestPuppetShade = (sp, base = '') => { // base … 影の置き場の transform。個別の scale で動かすと、毎コマ画面の計算が走る(画面の仕事 2% → 64%)ので、transform にまとめる
  const R = beatQuestPuppetOf(sp); if (!R || !R.air) return null; const N = 60, y = Array.from({ length: N + 1 }, (_, i) => -((R.move(i / N % 1).root || {}).y || 0)), lo = Math.min(...y), wide = Math.max(0.001, Math.max(...y) - lo);
  return y.map((v) => { const h = (v - lo) / wide; return { opacity: (1 - 0.42 * h).toFixed(3), transform: `${base}scale(${(1 - 0.2 * h).toFixed(3)})` }; });
};
