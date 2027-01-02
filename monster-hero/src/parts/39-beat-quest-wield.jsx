// ── ビートクエスト: 戦いのあいだ、武器を手に持つ(社長 r1223-598「戦いのあいだずっと」・r1223-599「人の形の子から先に」) ──
// 元の絵は描き直さない。「武器だけの1枚」を用意の時に1度だけ焼き、体の絵の上に、体と同じ動きで重ねる。指の所は抜いてあり、下の元の絵の指が見える
//   (体・手・武器がずれない・肩やひじに継ぎ目が出ない・染めた色もそのまま・毎コマ増えるのは四角1枚)
// 見た目だけで、計算・点・保存には触れない。公開の印が切の間は、何も描かない
const BEAT_QUEST_WIELD_RELEASE = true;
const beatQuestWieldOn = () => BEAT_QUEST_WIELD_RELEASE || (typeof window !== 'undefined' && window.__mhBeatQuestWield === true) || (typeof beatQuestTryOn === 'function' && beatQuestTryOn() && !(typeof window !== 'undefined' && window.__mhBeatQuestWield === false)); // 試す入口を入れた端末でも出す
// 持ち方。向きは、舞台で右を向いた時(手から見て 0 = 相手の方・-90 = 真上・90 = 真下)
//   a … 絵の中の軸(水平から左回りの度)/ len … 長さ÷背の高さ / g … 握る所(お尻から先への割合)/ wd … 立っている時の向き / neck … ここまでを柄として細くする / fat … 柄の太さ÷手の幅
//   turn … 軸の上下を返す(弓の弦を体の方へ)
//   how … hold 握る・up 立てて持つ(石突きを地面へ)・hang 下げて持つ・wear 両手に着ける・both 両手に1本ずつ / cut … 2本が重なった絵から1本だけを使う [通る点x, y, 柄の半分の太さ, 頭の半分の太さ, 頭が始まる所](絵の大きさに対する割合)
//   swing … 武器の技の時の動き
const BEAT_QUEST_WIELD_FORMS = Object.freeze({
  sword: { a: 47, len: 0.54, g: 0.13, wd: -60, neck: 0.22, fat: 0.8, how: 'hold', swing: 'swing' },
  katana: { a: 46, len: 0.56, g: 0.14, wd: -60, neck: 0.24, fat: 0.8, how: 'hold', swing: 'swing' },
  greatsword: { a: 47, len: 0.70, g: 0.13, wd: -64, neck: 0.24, fat: 0.95, how: 'hold', swing: 'swing' },
  dagger: { a: 47, len: 0.30, g: 0.20, wd: -48, neck: 0.32, fat: 0.8, how: 'hold', swing: 'swing' },
  axe: { a: 50, len: 0.56, g: 0.22, wd: -66, neck: 0.44, fat: 0.85, how: 'hold', swing: 'swing' },
  hammer: { a: 52, len: 0.52, g: 0.2, wd: -57, neck: 0.42, fat: 0.85, how: 'hold', swing: 'swing' },
  spear: { a: 47, len: 0.98, g: 0.46, wd: -89, neck: 0.66, fat: 0.62, how: 'up', swing: 'thrust' },
  staff: { a: 50, len: 0.82, g: 0.40, wd: -85, neck: 0.60, fat: 0.62, how: 'up', swing: 'cast' },
  scythe: { a: 58, len: 0.86, g: 0.46, wd: -82, neck: 0.62, fat: 0.62, how: 'up', swing: 'swing' },
  bow: { a: 47, turn: 1, len: 0.60, g: 0.5, wd: -72, neck: 0, fat: 1, how: 'hold', swing: 'shoot' },
  fan: { a: 90, len: 0.27, g: 0.08, wd: -46, neck: 0, fat: 1, how: 'hold', swing: 'cast' },
  baton: { a: 47, len: 0.40, g: 0.13, wd: -58, neck: 0.24, fat: 0.8, how: 'hold', swing: 'cast' },
  flute: { a: 47, len: 0.42, g: 0.30, wd: -62, neck: 1, fat: 0.8, how: 'hold', swing: 'cast' },
  stick: { a: 50, len: 0.33, g: 0.2, wd: -56, neck: 0.55, fat: 0.75, how: 'both', cut: [0.5, 0.52, 0.055, 0.17, 0.2], swing: 'swing' },
  whip: { a: 52, len: 0.34, g: 0.12, wd: 76, neck: 0, fat: 1, how: 'hang', swing: 'swing' },
  chakram: { a: 45, len: 0.27, g: 0.07, wd: 62, neck: 0, fat: 1, how: 'hang', swing: 'swing' },
  bell: { a: -90, len: 0.17, g: 0.09, wd: 86, neck: 0, fat: 1, how: 'hang', swing: 'cast' },
  tome: { a: -90, len: 0.23, g: 0.10, wd: 84, neck: 0, fat: 1, how: 'hang', swing: 'cast' },
  gauntlet: { a: 55, len: 0.155, g: 0.56, wd: 0, neck: 0, fat: 1, how: 'wear', sleeve: 0.34, swing: 'swing' },
  claw: { a: 40, len: 0.24, g: 0.25, wd: 0, neck: 0, fat: 1, how: 'wear', sleeve: 0.5, swing: 'swing' },
  cannon: { a: 48, len: 0.58, g: 0.12, wd: -10, neck: 0, fat: 1, how: 'hold', swing: 'fire', new4: true },
  knuckle: { a: 90, len: 0.16, g: 0.2, wd: 0, neck: 0, fat: 1, how: 'wear', sleeve: 0.2, swing: 'punch', new4: true },
  mirror: { a: 47, len: 0.35, g: 0.13, wd: -60, neck: 0.22, fat: 0.86, how: 'hold', swing: 'cast', new4: true },
  flag: { a: 72, len: 0.58, g: 0.12, wd: -86, neck: 0, fat: 1, how: 'hold', swing: 'raise', new4: true },
});
// その子の手。box … 立ち絵の中身の四角(元の絵の画素)。ほかの点は、その四角の左上からの画素
//   hw 手の幅÷背 / mir 左右同じ形の子の、左右の点の和 / P 肩・E ひじ・G 手のひら(絵の左の腕)/ hand 手の輪郭 / R 絵の右の手 / size 武器の大きさ / float 足が無い子(石突きを地面へ付けない)
const BEAT_QUEST_WIELD_KIDS = {
  Pixie: { box: [317, 160, 568, 953], hw: 0.065, mir: 532, size: 1, P: [219, 254], E: [188.5, 346], G: [114, 482], hand: [[80, 452], [128, 448], [131, 470], [130, 488], [126, 502], [118, 512], [108, 520], [84, 518], [78, 490]] },
  Mia: { box: [1, 15, 1022, 1448], hw: 0.06, mir: 1020, size: 0.94, P: [436, 520], E: [394, 642], G: [312, 818], hand: [[284, 790], [270, 810], [265, 835], [265, 856], [275, 869], [290, 873], [305, 876], [319, 868], [329, 846], [333, 842], [334, 851], [341, 854], [351, 843], [357, 820], [357, 796], [335, 792], [308, 790]] },
  Pandora: { box: [26, 9, 945, 1467], hw: 0.035, mir: 965, size: 0.9, P: [388, 530], E: [342, 667], G: [228, 824], hand: [[236, 796], [214, 805], [199, 815], [188, 826], [174, 839], [161, 848], [163, 851], [180, 848], [177, 866], [190, 867], [206, 848], [208, 863], [214, 866], [224, 860], [235, 848], [251, 838], [262, 822], [265, 812], [252, 802]] },
  Yaobikuni: { box: [244, 3, 671, 1501], hw: 0.062, mir: 488, size: 0.92, float: true, P: [156, 464], E: [101, 598], G: [54, 744], hand: [[14, 716], [8, 745], [2, 770], [2, 788], [8, 797], [14, 793], [18, 782], [20, 795], [27, 806], [36, 801], [42, 786], [45, 780], [47, 800], [52, 805], [66, 798], [75, 783], [80, 767], [84, 776], [92, 784], [98, 775], [100, 755], [100, 722], [60, 712]] },
  Undine: { box: [218, 14, 720, 1491], hw: 0.054, mir: 0, size: 0.86, float: true, P: [180, 456], E: [126, 601], G: [60, 740], hand: [[32, 715], [24, 735], [18, 760], [17, 780], [20, 795], [28, 801], [33, 797], [40, 805], [50, 796], [55, 796], [62, 800], [72, 791], [80, 766], [83, 769], [90, 774], [98, 763], [105, 750], [114, 730], [100, 716], [62, 708]], R: { G: [464, 742], hand: [[413, 717], [420, 737], [430, 757], [440, 772], [445, 773], [448, 763], [457, 778], [465, 795], [472, 800], [476, 795], [478, 786], [485, 795], [492, 804], [497, 803], [501, 796], [507, 800], [510, 794], [511, 767], [507, 743], [498, 723], [460, 712]] } },
  Snegurochka: { box: [289, 54, 446, 915], hw: 0.047, mir: 0, size: 0.86, float: true, P: [165, 312], E: [131, 394], G: [98, 470], hand: [[80, 462], [77, 475], [76, 490], [80, 500], [88, 503], [98, 503], [106, 498], [115, 485], [124, 474], [112, 464], [96, 458]] },
};
const beatQuestWieldCan = (sp, form) => beatQuestWieldOn() && (Object.hasOwn(BEAT_QUEST_WIELD_KIDS, sp) || BEAT_QUEST_GRIP.can(sp, form)) && Object.hasOwn(BEAT_QUEST_WIELD_FORMS, form) && (!BEAT_QUEST_WIELD_FORMS[form].new4 || BEAT_QUEST_NEW4_ON); // 体験版の3体は 39-beat-quest-wield-grip.jsx
const beatQuestWieldCv = (w, h, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; if (f) f(x); return c; };
// 手の点。back … 絵の右の手(腕をのばす技の間だけ)
const beatQuestWieldHand = (K, back) => { if (!back) return { G: K.G, E: K.E, hand: K.hand }; if (K.R) return { ...K.R, E: K.R.E || [K.R.G[0] - (K.E[0] - K.G[0]), K.E[1]] }; if (!K.mir) return null; const m = ([x, y]) => [K.mir - x, y]; return { G: m(K.G), E: m(K.E), hand: K.hand && K.hand.map(m) }; };
// 同じ種類でも、持つ所が違う絵。at 握る所(絵の幅・高さの割合)・th 柄の太さ(絵の画素)・size 絵の大きさ(その種類の長さの何倍か)・a 回す角度(BEAT_QUEST_WIELD_FORMS の a の代わり。口にくわえる子は mouth)
//   bell-t09 神楽の鈴: ほかの鈴は上の輪を持ってぶら下げるが、これは下に柄がある。柄を持ち、いつもの鳴らす動きのまま、鈴が手の上に立つ。口にくわえる子は、顔に重ならないよう、鈴が横に来る
const BEAT_QUEST_WIELD_ARTS = Object.freeze({ 'bell-t09': Object.freeze({ a: 252, mouth: -10, at: Object.freeze([0.33, 0.79]), th: 24, size: 1.7 }) });
// 武器の絵を、軸が右向きの1本に直して、柄だけを手に合う太さまで細くする。戻り値 { cv, z 1画素の大きさ(背の高さを1とした長さ), gx, gy 握る所 }
const beatQuestWieldStraight = (wim, form, K, px, F = BEAT_QUEST_WIELD_FORMS[form]) => {
  const X9 = BEAT_QUEST_WIELD_ARTS[wim.bqArt] || null, N = 256, an = (X9 ? (K.how === 'mouth' ? X9.mouth : X9.a) : F.a) * Math.PI / 180, R = 384, C = R / 2;
  const t = beatQuestWieldCv(R, R, (x) => { x.translate(C, C); if (F.turn) x.scale(1, -1); x.rotate(an); if (F.cut) { const [u, v, a, b, e] = F.cut, X = (u - 0.5) * N, Y = (v - 0.5) * N; x.save(); x.translate(X, Y); x.rotate(-an); x.beginPath(); x.moveTo(-N, -a * N); x.lineTo(e * N * 0.6, -a * N); x.lineTo(e * N, -b * N); x.lineTo(N, -b * N); x.lineTo(N, b * N); x.lineTo(e * N, b * N); x.lineTo(e * N * 0.6, a * N); x.lineTo(-N, a * N); x.closePath(); x.restore(); x.clip(); } x.drawImage(wim, -N / 2, -N / 2, N, N); const I = x.getImageData(0, 0, R, R), d = I.data; for (let i = 3; i < d.length; i += 4) if (d[i] < 22) d[i] = 0; /* 絵のまわりに残ったごく薄い四角を消す */ x.putImageData(I, 0, 0); }), D = t.getContext('2d').getImageData(0, 0, R, R).data, on = (x, y) => D[(y * R + x) * 4 + 3] > 60;
  let l = R, r = 0; const T = [], B = []; for (let x = 0; x < R; x++) { let a = -1, b = -1; for (let y = 0; y < R; y++) if (on(x, y)) { if (a < 0) a = y; b = y; } T[x] = a; B[x] = b; if (b - a > 3) { l = Math.min(l, x); r = Math.max(r, x); } }
  const L = r - l + 1, P9 = X9 && X9.at.map((v) => (v - 0.5) * N), gx = X9 ? Math.round(C + P9[0] * Math.cos(an) - P9[1] * Math.sin(an)) : Math.round(l + L * F.g), z = (K.float && !K.hand && F === BEAT_QUEST_WIELD_FORMS[form] ? beatQuestWieldLen(form, K) : F.len * K.size) / (X9 ? N / X9.size : L); // 1画素 = 背の何倍か
  let gy = 0, th = 0, n = 0; for (let x = Math.max(l, gx - 7); x <= Math.min(r, gx + 7); x++) if (B[x] > T[x]) { gy += (T[x] + B[x]) / 2; th += B[x] - T[x]; n++; } if (n) { gy /= n; th /= n; } else gy = C; if (X9) { gy = C + P9[0] * Math.sin(an) + P9[1] * Math.cos(an); th = X9.th; }
  let y0 = R, y1 = 0; for (let x = l; x <= r; x++) if (B[x] >= 0) { y0 = Math.min(y0, T[x]); y1 = Math.max(y1, B[x]); } y0 = Math.max(0, y0 - 2); const RH = Math.min(R, y1 + 3) - y0; gy -= y0;
  // 細くとがった先は、上の数え方(太さ4画素から)に入らず、絵の端でまっすぐ切れる。その分だけ、面を外へ広げる [左, 上, 右, 下]
  const E = [0, 0, 0, 0]; for (let x = 0; x < R; x++) if (B[x] >= 0) { if (x < l - 2) E[0] = Math.max(E[0], l - x); if (x > r + 2) E[2] = Math.max(E[2], x - r); if (T[x] < y0) E[1] = Math.max(E[1], Math.min(y0, y0 - T[x] + 2)); if (B[x] >= y0 + RH) E[3] = Math.max(E[3], Math.min(R - y0 - RH, B[x] - y0 - RH + 3)); }
  // 鎌: 柄の下まで回りこむ刃は、柄と別に数える(柄と一緒に細くすると、刃の先が細い線になって引きずられていた)。握る所から柄をたどり、G[x] 柄と刃の間の行・Q[x] 柄の中心
  const G = [], Q = []; if (form === 'scythe') for (const d of [1, -1]) for (let x = gx, Y = gy + y0; x >= l && x <= r; x += d) {
    const runs = []; for (let y = T[x], a = -1; y >= 0 && y <= B[x] + 1; y++) { const o = y <= B[x] && on(x, y); if (o && a < 0) a = y; if (!o && a >= 0) { runs.push([a, y]); a = -1; } }
    let i = -1, n9 = 1e9; runs.forEach(([a, b], j) => { const e = Math.max(a - Y, Y - b, 0); if (e < n9) { n9 = e; i = j; } }); if (i < 0) continue;
    const [a, b] = runs[i], next = runs.find((v, j) => j > i && v[0] - b > 3); if (b - a < th * 1.6) Y += ((a + b) / 2 - Y) * 0.3; if (next) G[x] = (b + next[0]) >> 1; Q[x] = Y - y0;
  }
  const thin = F.neck ? Math.min(1, Math.max(F.lim || 0, F.fat * K.hw / (th * z))) : 1, k = z * px, L9 = l - 2 - E[0], Y9 = y0 - E[1], N9 = L + 4 + E[0] + E[2], R9 = RH + E[1] + E[3], g9 = gy + E[1], W = Math.ceil(N9 * k), H = Math.ceil(R9 * k), neck = l + L * F.neck, fade = L * 0.07;
  const mid = (u) => (F.true && Q[Math.floor(u)] !== undefined ? Q[Math.floor(u)] + E[1] : g9); // 細くする時の中心。true … 握る所が先から遠い鎌は、ななめの柄にそって細くする(1本の線で細くすると、刃の付け根がゆがむ)
  const cv = beatQuestWieldCv(W, H, (x) => { if (thin > 0.98) { x.drawImage(t, L9, Y9, N9, R9, 0, 0, W, H); return; } for (let i = 0; i < W; i++) { const u = L9 + i / k, q = Math.max(0, Math.min(1, (u - neck) / fade)), s = thin + (1 - thin) * q * q * (3 - 2 * q); if (s < 1 && G[Math.floor(u)]) { const n9 = G[Math.floor(u)] - Y9, v = H / R9, g9 = mid(u); x.drawImage(t, u, Y9, 1.4 / k, n9, i, g9 * k * (1 - s), 1.4, n9 * v * s); x.drawImage(t, u, Y9 + n9, 1.4 / k, R9 - n9, i, n9 * v, 1.4, (R9 - n9) * v); } else x.drawImage(t, u, Y9, 1.4 / k, R9, i, mid(u) * k * (1 - s), 1.4, H * s); } });
  t.width = t.height = 1; return { cv, k, left: E[0] * k, top: E[1] * k, wide: Math.ceil((L + 4) * k) /* 広げる前の幅 */, gx: (gx - L9) * k, gy: g9 * k, tip: (r - gx) * z, butt: (gx - l) * z, thick: th * z * thin };
};
// そばに浮かせる種族(手の輪郭が無い): 置き忘れに見えないよう、自分の力で浮かせていると分かる形にする。武器のまわりのうすい光・握る所を回る光の輪・体から輪へのびる光の糸
//   体と武器のすき間は、どの種族・どの武器でも BEAT_QUEST_FLOAT.gap(背の割合)にそろえる。色は、その種族の技の光の色
//   len … 浮かせる武器の長さ(背の割合)。手で持つ時の長さ(BEAT_QUEST_WIELD_FORMS)のままだと、鈴・扇・短剣・巻いた鞭などが体に比べて小さく、何の武器か分からなかった(社長 r1226-739)
const BEAT_QUEST_FLOAT = Object.freeze({ gap: 0.03, max: 0.45, rx: 0.092, ry: 0.03, bob: 0.012, ms: 2600, size: 0.86, len: Object.freeze({ bell: 0.36, fan: 0.48, dagger: 0.50, whip: 0.50, chakram: 0.46, tome: 0.44, gauntlet: 0.34, knuckle: 0.34, claw: 0.42, baton: 0.54, flute: 0.56, stick: 0.46, mirror: 0.50, sword: 0.64, katana: 0.66, hammer: 0.58, axe: 0.62, bow: 0.66, cannon: 0.62, flag: 0.64 }) });
const beatQuestWieldLen = (form, K) => (K.float && !K.hand ? Math.max(K.size, BEAT_QUEST_FLOAT.size) * (BEAT_QUEST_FLOAT.len[form] || BEAT_QUEST_WIELD_FORMS[form].len) : K.size * BEAT_QUEST_WIELD_FORMS[form].len);
// 腕をのばす技の間も、浮かせた武器は同じ場所(持ち替える手が無い)
const beatQuestFloatBack = (K, back) => !!back && !(K.float && !K.hand);
const beatQuestFloatColor = (sp) => { const o = typeof beatQuestOmenOf === 'function' ? beatQuestOmenOf(sp) : null; return (o && o.glow) || '#fff0b0'; };
// 武器を横へずらす量(焼く画素)と、握る所の高さでの体のふち。draw(x) … 武器だけを、体の四角の左上を 0 として描く
const beatQuestFloatSet = (base, K, k, g, draw) => {
  const [bx, by, bw, bh] = K.box, z = 150 / bh, pad = Math.ceil(bh * z), H = Math.ceil(bh * z * 1.7), up = Math.ceil(bh * z * 0.5), row = (f) => { const c = beatQuestWieldCv(bw * z + pad * 2, H, f), D = c.getContext('2d').getImageData(0, 0, c.width, H).data, L = []; for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < c.width; x++) if (D[(y * c.width + x) * 4 + 3] > 90) { if (a < 0) a = x; b = x; } L.push([a, b]); } c.width = c.height = 1; return L; };
  const A = row((x) => x.drawImage(base, bx, by, bw, bh, pad, up, bw * z, bh * z)), W = row((x) => { x.translate(pad, up); x.scale(z / k, z / k); draw(x); }), near = Math.round(bh * z * 0.03); let gap = 1e9;
  W.forEach(([, b], y) => { if (b < 0) return; for (let i = Math.max(0, y - near); i <= Math.min(H - 1, y + near); i++) if (A[i][0] >= 0) gap = Math.min(gap, A[i][0] - b); });
  const gy = Math.round(up + g[1] / k * z); let edge = 1e9; for (let i = Math.max(0, gy - near * 2); i <= Math.min(H - 1, gy + near * 2); i++) if (A[i][0] >= 0) edge = Math.min(edge, A[i][0]); if (edge > 1e8) edge = pad + bw * z * 0.3;
  const d = gap > 1e8 ? 0 : Math.max(-BEAT_QUEST_FLOAT.max, Math.min(BEAT_QUEST_FLOAT.max, gap / z / bh - BEAT_QUEST_FLOAT.gap)) * bh * k; return { d, edge: (edge - pad) / z * k };
};
// ゆっくり上下に浮く。握る所が体の絵の外にあると重ねる絵が描かれないので、内へ入れる
const beatQuestFloatSway = (a) => { const y = a.y, v = 6.283 / BEAT_QUEST_FLOAT.ms; a.gx = Math.max(0.02, Math.min(0.98, a.gx)); a.gy = Math.max(0.02, Math.min(0.98, a.gy)); const gx = a.gx; a.drawn = a.body = 0; /* 面が体を描く時は gx を、武器を描く時は y を読む。体だけが描かれたコマを、一撃(39-beat-quest-wield-strike.jsx)が見分けて、そばに浮いた武器を足す */ Object.defineProperty(a, 'gx', { get: () => { a.body++; return gx; } }); Object.defineProperty(a, 'y', { get: () => { a.drawn++; return y + Math.sin(performance.now() * v) * BEAT_QUEST_FLOAT.bob; } }); };
// 光の輪(front = 手前の半分)と、体からの糸
const beatQuestFloatRing = (x, g, u, col, front) => { x.save(); x.lineCap = 'round'; for (const [w, a, c] of [[0.03, 0.3, col], [0.013, 0.75, col], [0.0055, 0.95, '#fff']]) { x.globalAlpha = a * (front ? 1 : 0.6); x.strokeStyle = c; x.lineWidth = w * u; x.beginPath(); x.ellipse(g[0], g[1], BEAT_QUEST_FLOAT.rx * u, BEAT_QUEST_FLOAT.ry * u, -0.12, front ? -0.25 : Math.PI - 0.25, front ? Math.PI + 0.25 : Math.PI * 2 + 0.25); x.stroke(); } x.restore(); };
const beatQuestFloatThread = (x, g, edge, u, col, rz = 1) => {
  const s = Math.sign(edge - g[0]) || 1, p0 = [g[0] + s * BEAT_QUEST_FLOAT.rx * u * rz, g[1]], p2 = [Math.max(p0[0] + 0.03 * u, edge + 0.035 * u), g[1] - 0.03 * u], p1 = [(p0[0] + p2[0]) / 2, g[1] + 0.045 * u], G = x.createLinearGradient(p0[0], 0, p2[0], 0); G.addColorStop(0, col); G.addColorStop(0.7, col); G.addColorStop(1, `${col}00`);
  x.save(); x.lineCap = 'round'; for (const [w, a] of [[0.022, 0.28], [0.008, 0.9]]) { x.globalAlpha = a; x.strokeStyle = G; x.lineWidth = w * u; x.beginPath(); x.moveTo(...p0); x.quadraticCurveTo(...p1, ...p2); x.stroke(); }
  x.fillStyle = '#fff'; for (const [t, r] of [[0.2, 0.007], [0.55, 0.009]]) { const q = 1 - t; x.globalAlpha = 0.95; x.beginPath(); x.arc(q * q * p0[0] + 2 * q * t * p1[0] + t * t * p2[0], q * q * p0[1] + 2 * q * t * p1[1] + t * t * p2[1], r * u, 0, 7); x.fill(); } x.restore();
};
// 武器の1枚を焼く。base … 染める前の立ち絵(濃さだけを使う)・px … 背の高さを何画素で焼くか
//   戻り値 { cv, x, y, w, h } … 場所と大きさは、立ち絵の中身の四角に対する割合(はみ出す分は 0 より小さい・1 より大きい)
const beatQuestWieldBake = (base, sp, form, wim, px, back = false, K = BEAT_QUEST_WIELD_KIDS[sp]) => {
  const F = BEAT_QUEST_WIELD_FORMS[form], M = K && beatQuestWieldHand(K, back); if (!M || !F || !wim || !base) return null;
  const [bx, by, bw, bh] = K.box, k = px / bh, S = beatQuestWieldStraight(wim, form, K, px), rad = Math.PI / 180, sets = [];
  const arm = (Q) => Math.atan2(Q.G[1] - Q.E[1], Q.G[0] - Q.E[0]);
  if (F.how === 'wear') { sets.push([M, arm(M), M.G[0] > bw / 2 ? 1 : -1]); const O = beatQuestWieldHand(K, !back); if (O) sets.push([O, arm(O), O.G[0] > bw / 2 ? 1 : -1]); }
  else { sets.push([M, null, M.G[0] < bw / 2 ? -1 : 1]); const O = F.how === 'both' && beatQuestWieldHand(K, !back); if (O) sets.push([O, null, O.G[0] < bw / 2 ? -1 : 1]); }
  // 武器の外わく
  const P = sets.map(([Q, dir, sx]) => { let g = [Q.G[0] * k, Q.G[1] * k], wd = F.wd * rad; if (F.how === 'up') { const low = (1 - Q.G[1] / bh) - 0.012, drop = S.butt * Math.sin(-wd); if (!K.float || drop > low) g = [...g, Math.max(-0.16, Math.min(0.16, (drop - low) / Math.sin(-wd)))]; } return { Q, g, sx, wd: dir == null ? wd : dir, turn: dir != null }; });
  const put = (x, p) => { x.translate(p.g[0], p.g[1]); if (p.turn) { x.rotate(p.wd); if (p.sx < 0) x.scale(1, -1); } else { x.scale(p.sx, 1); x.rotate(p.wd); } x.drawImage(S.cv, -S.gx + (p.g[2] || 0) * px, -S.gy); };
  const air = K.float && !K.hand ? { u: bh * k, col: beatQuestFloatColor(sp) } : null; if (air) { air.z = Math.max(1, Math.min(1.5, beatQuestWieldLen(form, K) / 0.42)); const q = beatQuestFloatSet(base, K, k, P[0].g, (x) => { for (const p of P) { x.save(); put(x, p); x.restore(); } }); for (const p of P) p.g[0] += q.d; air.edge = q.edge; }
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { const W = S.cv.width, H = S.cv.height, dx = (p.g[2] || 0) * px, c = Math.cos(p.wd), s = Math.sin(p.wd); for (const [u, v] of [[-S.gx + dx, -S.gy], [W - S.gx + dx, -S.gy], [-S.gx + dx, H - S.gy], [W - S.gx + dx, H - S.gy]]) { const f = p.turn && p.sx < 0 ? -v : v, X = (u * c - f * s) * (p.turn ? 1 : p.sx) + p.g[0], Y = u * s + f * c + p.g[1]; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); } }
  if (air) { const m = 0.05 * air.u, r = (BEAT_QUEST_FLOAT.rx + 0.03) * air.z * air.u; for (const p of P) { x0 = Math.min(x0 - m, p.g[0] - r); x1 = Math.max(x1 + m, p.g[0] + r, air.edge + 0.06 * air.u); y0 = Math.min(y0 - m, p.g[1] - r); y1 = Math.max(y1 + m, p.g[1] + r); } }
  x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; const w = Math.ceil(x1 - x0) + 4, h = Math.ceil(y1 - y0) + 4;
  const out = beatQuestWieldCv(w, h, (x) => {
    x.translate(-x0, -y0);
    if (air) { // うすい光(武器の形をぼかす)→ 糸 → 輪の奥の半分 → 武器 → 輪の手前の半分
      const u = air.u, one = beatQuestWieldCv(w, h, (y) => { y.translate(-x0, -y0); for (const p of P) { y.save(); put(y, p); y.restore(); } y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = air.col; y.fillRect(0, 0, w, h); });
      x.save(); x.filter = `blur(${(0.016 * u).toFixed(1)}px)`; x.globalAlpha = 0.85; x.drawImage(one, x0, y0); x.restore(); one.width = one.height = 1;
      for (const p of P) { beatQuestFloatThread(x, p.g, air.edge, u, air.col, air.z); beatQuestFloatRing(x, p.g, u * air.z, air.col, false); x.save(); put(x, p); x.restore(); beatQuestFloatRing(x, p.g, u * air.z, air.col, true); } return;
    }
    for (const p of P) { x.save(); put(x, p); x.restore(); }
    // 手に着ける物: 筒の口の所だけ、元の絵の腕を手前に出す(腕が中へ入って見える)
    if (F.how === 'wear') { for (const p of P) { const t = K.hw * bh * k * 0.5, d = S.gx, e = d * F.sleeve; x.save(); x.translate(p.g[0], p.g[1]); x.rotate(p.wd); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.moveTo(-d - 4, -t * 0.92); x.lineTo(-d + e, -t); x.quadraticCurveTo(-d + e + t * 0.55, 0, -d + e, t); x.lineTo(-d - 4, t * 0.92); x.closePath(); x.fill(); x.restore(); } return; }
    // 指: 元の絵の手の形で抜く。抜く前に、指のまわりの武器へ薄い影を落とす
    for (const p of P) {
      if (!p.Q.hand) continue; /* そばに浮かせる種族 */ const pts = p.Q.hand, bx0 = Math.min(...pts.map((q) => q[0])) - 14, by0 = Math.min(...pts.map((q) => q[1])) - 14, hw = Math.max(...pts.map((q) => q[0])) + 14 - bx0, hh = Math.max(...pts.map((q) => q[1])) + 14 - by0;
      const m = beatQuestWieldCv(hw * k, hh * k, (y) => { y.scale(k, k); y.translate(-bx0, -by0); y.beginPath(); pts.forEach((q, i) => y[i ? 'lineTo' : 'moveTo'](q[0], q[1])); y.closePath(); y.fill(); y.globalCompositeOperation = 'source-in'; y.drawImage(base, bx + bx0, by + by0, hw, hh, bx0, by0, hw, hh); });
      const sh = beatQuestWieldCv(m.width, m.height, (y) => { y.drawImage(m, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#1c0f16'; y.fillRect(0, 0, m.width, m.height); });
      x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 0.16; for (const [a, b] of [[-1.6, 1], [1.6, 1], [0, 2.4], [0, 1.2]]) x.drawImage(sh, (bx0 + a * bh / 256) * k, (by0 + b * bh / 256) * k); x.restore();
      x.save(); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, bx0 * k, by0 * k); x.restore(); m.width = sh.width = 1;
    }
  });
  S.cv.width = S.cv.height = 1; return { cv: out, x: x0 / (bw * k), y: y0 / (bh * k), w: w / (bw * k), h: h / (bh * k), air: air ? { gx: (P[0].g[0] - x0) / w, gy: (P[0].g[1] - y0) / h, edge: (air.edge - x0) / w, z: air.z } : null };
};
// 武器の技の時に腕を曲げるための点(社長 OK の見本 r1223-503 の表)。r・rp … ひじ・肩の丸 / cp・pc … その色を取る点 / up 上腕・fo 前腕 / torso・sh … 腕を抜いた後に元の絵へ戻す所 / back … 腕に隠れていた所の [形, 色を取る点] / over … 腕の手前に来る髪
const BEAT_QUEST_WIELD_ARMS = {
  Pixie: { ln: '#7a2a40', lw: 5, r: 21.4, rp: 9.6, cp: [200, 300], pc: [200, 300], up: [[222, 258], [219, 250], [215, 245], [211, 247], [207.5, 256], [200, 275], [189, 300], [180, 320], [167.5, 340], [208, 353], [211, 339], [216, 320], [218.8, 303], [220.8, 285], [222.4, 266]], fo: [[168, 336], [163, 345], [150, 368], [130, 395], [110, 430], [95, 457], [87, 477], [86, 493], [92, 510], [106, 517], [122, 513], [132, 500], [137, 506], [145, 503], [153, 487], [160, 462], [165, 449], [173, 431], [186, 406], [197, 386], [204, 367], [207.4, 355]], torso: [[225, 258], [223, 285], [220.5, 311], [219, 322], [218.6, 340], [216, 358], [211, 369], [201, 391], [191, 411], [185, 429], [181, 446], [179, 470], [176, 500], [175, 530], [267, 530], [267, 240], [240, 240]], sh: [[250, 226], [232, 232], [220, 238], [212.5, 245], [208, 256], [209, 260], [213, 263], [219, 264], [226, 264], [250, 250]], back: [[[[126, 317], [180, 305], [191, 299], [206, 293], [226, 288], [226, 325], [180, 325], [150, 323]], [172, 314]], [[[160, 322], [226, 322], [226, 329], [160, 339]], [165, 330]], [[[140, 336], [226, 326], [222, 362], [205, 364], [180, 364], [160, 366], [142, 372]], [140, 352]]] },
  Mia: { ln: '#4a2c14', lw: 9, r: 29, rp: 12, cp: [394, 642], pc: [424, 560], up: [[441, 522], [437, 508], [428, 517], [412, 545], [400, 570], [380, 605], [366, 632], [421.5, 651.5], [432, 632], [440.5, 613], [434, 598], [435, 575], [439, 545]], fo: [[368, 629], [360, 645], [340, 675], [320, 710], [311, 723], [301, 738], [296, 748], [285, 765], [289, 773], [280, 785], [270, 810], [265, 835], [265, 856], [275, 869], [290, 873], [305, 876], [319, 868], [329, 846], [333, 842], [334, 851], [341, 854], [351, 843], [357, 820], [358, 800], [357, 789], [366, 786], [368, 776], [375, 762], [384, 742], [386, 734], [396, 717], [406, 695], [420, 665], [420, 655]], torso: [[444, 520], [441, 546], [437, 580], [435.5, 598], [442, 608], [442, 640], [432, 670], [417, 700], [407, 723], [400, 745], [390, 776], [370, 850], [352, 930], [511, 930], [511, 470], [470, 480]], sh: [[480, 462], [455, 475], [439, 498], [430, 512], [434, 524], [446, 524], [480, 520]], back: [[[[398, 573], [446, 566], [446, 612], [430, 625], [400, 640], [362, 644], [366, 620]], [372, 592]], [[[362, 636], [446, 606], [443, 642], [432, 662], [417, 677], [392, 694], [360, 706], [330, 704], [318, 690], [330, 660]], [345, 655]]] },
  Pandora: { ln: '#5a3468', lw: 14, r: 27, rp: 14, cp: [342, 667], pc: [385, 545], up: [[398, 556], [402, 535], [396, 514], [384, 511], [373, 524], [362, 545], [353, 563], [350, 574], [336, 571], [333, 578], [341, 593], [322, 608], [334, 619], [332, 628], [324, 647], [316.4, 658.4], [367.6, 675.6], [375, 656], [386, 641], [385, 630], [383, 612], [387, 592], [383, 580], [388, 570]], fo: [[320, 651], [316, 664], [309, 677], [297, 691], [284, 711], [269, 736], [261, 745], [248, 743], [240, 751], [237, 756], [229, 757], [227, 763], [231, 768], [221, 780], [220, 788], [232, 794], [214, 805], [199, 815], [188, 826], [174, 839], [161, 848], [163, 851], [180, 848], [177, 866], [190, 867], [206, 848], [208, 863], [214, 866], [224, 860], [235, 848], [251, 838], [262, 822], [266, 813], [272, 823], [284, 827], [292, 815], [302, 806], [301, 800], [309, 793], [304, 779], [300, 772], [316, 758], [331, 738], [346, 715], [359, 690], [364, 683]], torso: [[404, 560], [393, 570], [386.5, 578], [389.5, 590], [385.5, 603], [385, 616], [388, 632], [394, 648], [397, 655], [400, 672], [393, 686], [402, 692], [400, 708], [390, 730], [380, 752], [367, 773], [345, 790], [319, 812], [330, 830], [482, 900], [482, 560]], sh: [[482, 480], [440, 486], [420, 493], [400, 498], [386, 505], [375, 519], [371, 532], [377, 545], [390, 553], [401, 561], [482, 562]], back: [[[[380, 556], [406, 554], [406, 645], [385, 645]], [430, 610]], [[[316, 545], [350, 563], [392, 582], [392, 604], [345, 592], [316, 574]], [322, 560]], [[[318, 560], [392, 580], [388, 632], [352, 644], [318, 655]], [300, 620]]] },
  Yaobikuni: { ln: '#7c3f3a', lw: 9, r: 35, rp: 18, cp: [105, 560], pc: [150, 500], up: [[172, 470], [168, 452], [152, 448], [138, 456], [125, 480], [110, 505], [95, 533], [80, 562], [68, 584], [134, 612], [143, 591], [155, 560], [167, 529], [175, 506], [174, 488]], fo: [[70, 583], [62, 598], [48, 628], [38, 650], [27, 680], [18, 705], [12, 725], [8, 745], [2, 770], [2, 788], [8, 797], [14, 793], [18, 782], [20, 795], [27, 806], [36, 801], [42, 786], [45, 780], [47, 800], [52, 805], [66, 798], [75, 783], [80, 767], [84, 776], [92, 784], [98, 775], [100, 755], [100, 725], [102, 700], [107, 675], [118, 645], [130, 619], [133, 611]], torso: [[176, 440], [172.5, 450], [174, 475], [176.5, 506], [178, 522], [176, 545], [172, 562], [160, 585], [148, 606], [139, 626], [126, 652], [116, 680], [109, 710], [103, 740], [100, 790], [95, 820], [244, 820], [244, 380], [165, 400]], over: [[78, 340], [90, 400], [104, 435], [119, 458], [111, 417], [122, 436], [140, 456], [156, 470], [168, 481], [158, 440], [154, 424], [166, 441], [172, 450], [183, 456], [172, 432], [165, 415], [159, 385], [156, 340]], back: [[[[93, 404], [78, 470], [62, 530], [48, 590], [40, 642], [38, 700], [40, 812], [74, 816], [86, 780], [106, 752], [118, 690], [142, 622], [180, 560], [180, 440], [140, 430]], [90, 470]]] },
  Undine: { ln: '#1a48b8', lw: 9, r: 29, rp: 18, cp: [130, 566], pc: [165, 510], up: [[192, 470], [188, 448], [172, 440], [158, 458], [148, 495], [140, 520], [128, 545], [112, 570], [98, 591], [154, 612], [158, 605], [170, 570], [180, 540], [193, 508], [193, 490]], fo: [[99, 590], [85, 615], [70, 640], [55, 668], [42, 693], [32, 715], [24, 735], [18, 760], [17, 780], [20, 795], [28, 801], [33, 797], [40, 805], [50, 796], [55, 796], [62, 800], [72, 791], [80, 766], [83, 769], [90, 774], [98, 763], [105, 750], [115, 730], [122, 700], [130, 670], [145, 635], [154, 612]], torso: [[222, 380], [206, 405], [193, 436], [189, 460], [191, 480], [195, 498], [195, 510], [197, 545], [194, 560], [180, 590], [168, 615], [158, 642], [150, 662], [138, 692], [128, 720], [124, 744], [130, 755], [145, 775], [145, 830], [270, 830], [270, 370]], over: [[96, 340], [205, 340], [198, 382], [180, 402], [178, 410], [181, 425], [188, 441], [180, 437], [174, 447], [184, 463], [200, 476], [186, 468], [177, 458], [178, 472], [189, 499], [170, 486], [155, 469], [140, 470], [110, 440]], back: [[[[150, 440], [200, 440], [200, 545], [165, 640], [135, 715], [120, 770], [104, 812], [52, 812], [48, 780], [46, 740], [46, 690], [60, 640], [88, 570], [130, 490]], [135, 480]]] },
  Snegurochka: { ln: '#2a98a8', lw: 5, r: 21, rp: 8, cp: [134, 372], pc: [158, 325], up: [[171, 318], [169, 302], [163, 292], [157, 306], [150, 322], [140, 340], [130, 357], [118, 378], [111, 387], [151, 402], [159, 385], [165, 372], [169.5, 354], [170, 335]], fo: [[112, 386], [107, 398], [98, 418], [90, 437], [82, 458], [77, 475], [76, 490], [80, 500], [88, 503], [98, 503], [106, 498], [115, 485], [124, 475], [130, 464], [136, 450], [142, 428], [150, 405], [152, 401]], torso: [[162, 288], [170, 292], [168, 303], [172, 312], [172, 335], [171.5, 356], [166, 373], [160, 386], [151, 406], [143, 429], [137, 451], [130, 465], [125, 476], [134, 482], [136, 484], [132, 512], [220, 512], [220, 250], [180, 262]], back: [[[[150, 270], [176, 280], [174, 360], [160, 400], [140, 450], [126, 476], [134, 506], [66, 506], [70, 440], [110, 340]], [128, 340]]] },
};
// 立ち絵を、腕を抜いた体・上腕・前腕・ひじ・手・髪に1度だけ切る。im … 出す色の立ち絵(染めた絵)・px … 背の高さの画素・iw … 元の絵の幅(染めた絵は、元の絵と画素の大きさが違う)
const beatQuestWieldParts = (im, sp, px, iw) => {
  const K = BEAT_QUEST_WIELD_KIDS[sp], Q = BEAT_QUEST_WIELD_ARMS[sp]; if (!K || !Q) return null;
  const [bx, by, w, h] = K.box, k = px / h, cv = (f) => beatQuestWieldCv(w * k, h * k, (x) => { x.scale(k, k); f(x); }), z = (im.naturalWidth || im.width) / iw, src = cv((x) => x.drawImage(im, bx * z, by * z, w * z, h * z, 0, 0, w, h)), g = src.getContext('2d');
  const col = ([x, y]) => { const d = g.getImageData(Math.round(x * k), Math.round(y * k), 1, 1).data; return `rgb(${d[0]},${d[1]},${d[2]})`; }, line = (x, P) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); }, pic = (x, c) => x.drawImage(c, 0, 0, w, h), dot = (x, p, r, c) => { x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fillStyle = c; x.fill(); };
  const cut = (P) => cv((x) => { line(x, P); x.fill(); x.globalCompositeOperation = 'source-in'; pic(x, src); });
  const body = cv((x) => {
    pic(x, src); x.globalCompositeOperation = 'destination-out'; x.lineWidth = Q.lw; for (const P of [Q.up, Q.fo]) { line(x, P); x.fill(); x.stroke(); }
    x.globalCompositeOperation = 'source-over'; for (const P of [Q.torso, Q.sh]) if (P) { x.save(); line(x, P); x.clip(); pic(x, src); x.restore(); }
    x.globalCompositeOperation = 'destination-over'; dot(x, K.P, Q.rp, col(Q.pc)); for (const [P, c] of Q.back) { line(x, P); x.fillStyle = col(c); x.fill(); }
  });
  const c0 = col(Q.cp), cap = (x) => dot(x, K.E, Q.r, c0), part = (P) => { const q = cut(P); return cv((x) => { cap(x); pic(x, q); }); };
  const out = { body, el: cv((x) => { cap(x); x.lineWidth = w / 360; x.strokeStyle = Q.ln; x.beginPath(); x.arc(K.E[0], K.E[1], Q.r + w / 1400, 0, 7); x.stroke(); }), up: part(Q.up), fo: part(Q.fo), hand: cut(K.hand) }; if (Q.over) out.over = cut(Q.over);
  // まわりの空きを切る(面を小さく使う)。場所は、中身の四角の画素で持つ
  const R = {}; for (const [n, c] of Object.entries(out)) { const D = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let a = c.width, b = c.height, r = 0, q = 0; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (D[(y * c.width + x) * 4 + 3] > 6) { if (x < a) a = x; if (x > r) r = x; if (y < b) b = y; if (y > q) q = y; } if (r < a) continue; R[n] = { im: beatQuestWieldCv(r - a + 1, q - b + 1, (x) => x.drawImage(c, -a, -b)), x: a / k, y: b / k, w: (r - a + 1) / k, h: (q - b + 1) / k }; c.width = c.height = 1; }
  src.width = src.height = 1; return R;
};
// 腕の動き。u … 当たりが 1.06 の時刻(秒)。[上腕, 前腕, 武器] の向き(度・0 = 相手の方・90 = 真下)。r1・r2 … 立っている時の腕の向き
const beatQuestWieldTrack = (t, K) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const x = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = K[i][2] || 's', v = e === 'i' ? x * x * x : e === 'o' ? 1 - (1 - x) ** 3 : e === 'l' ? x : x * x * (3 - 2 * x); return K[i - 1][1] + (K[i][1] - K[i - 1][1]) * v; } return K[K.length - 1][1]; };
const BEAT_QUEST_WIELD_MOVES = {
  // 旗を立てたまま上げ、仲間へ合図を送る
  raise: (a, b) => [[[0.65, 42], [0.92, 36], [1.06, 12, 'i'], [1.18, 8, 'o'], [1.5, 18]], [[0.65, 12], [0.92, 20], [1.06, -24, 'i'], [1.18, -28, 'o'], [1.5, -14]], [[0.65, -72], [0.92, -70], [1.06, -88, 'i'], [1.18, -92, 'o'], [1.5, -82]]],
  swing: (a, b) => [[[0.54, a + 8], [0.82, -14], [0.95, -26], [1.06, 22, 'i'], [1.14, 50, 'o'], [1.34, 44], [1.55, 46]], [[0.54, b - 6], [0.82, -72], [0.95, -88], [1.06, 4, 'i'], [1.14, 32, 'o'], [1.34, 26], [1.55, 28]], [[0.54, -42], [0.72, -82], [0.90, -112], [0.97, -118], [1.02, -88, 'i'], [1.06, -26, 'l'], [1.14, -6, 'o'], [1.28, -14], [1.55, -12]]],
  // 突く: ひじを後ろへ引き、ひじを少し曲げたまま斜め下へ出す(腕を水平に伸ばし切らない・槍のお尻は、わきの下から腰の横を通す)
  thrust: (a, b) => [[[0.70, a + 34], [0.95, a + 42], [1.06, 50, 'i'], [1.18, 46, 'o'], [1.5, 50]], [[0.70, 34], [0.95, 28], [1.06, 14, 'i'], [1.18, 10, 'o'], [1.5, 18]], [[0.66, -20], [0.95, -9], [1.06, -5, 'i'], [1.4, -6]]],
  cast: (a, b) => [[[0.62, 32], [0.95, 24], [1.06, 16, 'i'], [1.18, 20, 'o'], [1.5, 26]], [[0.62, -34], [0.95, -50], [1.06, -8, 'i'], [1.18, 4, 'o'], [1.5, -2]], [[0.62, -88], [0.95, -98], [1.06, -48, 'i'], [1.18, -38, 'o'], [1.5, -44]]],
  // 弓: 前の手をまっすぐ相手へ向けて構え、放した後に少しはねる
  shoot: (a, b) => [[[0.66, 12], [0.95, 6], [1.06, 4, 'i'], [1.12, 0, 'o'], [1.5, 8]], [[0.66, -4], [0.95, -4], [1.06, -4], [1.12, -8, 'o'], [1.5, 0]], [[0.66, -88], [1.06, -90], [1.13, -97, 'o'], [1.3, -88], [1.5, -90]]],
};
// ── 使う所(戦いの画面・技の舞台)から呼ぶ口。ここだけを通す ──
// ── 武器を見せるかどうか(社長 r1223-732・733)。見た目だけで、強さ・効果・技の順番は変えない ──
//   保存は新しいキー { v:1, all: 全員に見せるか, off: [見せない隊員のキー] }。無い・壊れている時は、全員に見せる
//   全員のランプを消しても、1体ずつの選び(off)はそのまま残り、灯し直すと戻る
const BEAT_QUEST_WIELD_SEE_KEY = 'mh_beat_quest_wield_see_v1';
const beatQuestWieldSeeOf = (raw) => ({ all: !(raw && raw.all === false), off: raw && Array.isArray(raw.off) ? [...new Set(raw.off.filter((k) => typeof k === 'string' && k))] : [] });
const BEAT_QUEST_WIELD_SEE = { v: null, raw: {}, subs: new Set() };
const beatQuestWieldSee = () => {
  if (!BEAT_QUEST_WIELD_SEE.v) { let raw = null; try { raw = JSON.parse(window.localStorage.getItem(BEAT_QUEST_WIELD_SEE_KEY)); } catch (_) { raw = null; } BEAT_QUEST_WIELD_SEE.raw = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; BEAT_QUEST_WIELD_SEE.v = beatQuestWieldSeeOf(raw); }
  return BEAT_QUEST_WIELD_SEE.v;
};
const beatQuestWieldSeePut = (next) => {
  beatQuestWieldSee(); const v = beatQuestWieldSeeOf(next); BEAT_QUEST_WIELD_SEE.v = v; BEAT_QUEST_WIELD_SEE.raw = { ...BEAT_QUEST_WIELD_SEE.raw, v: 1, ...v };
  void Promise.resolve(storeSet(BEAT_QUEST_WIELD_SEE_KEY, BEAT_QUEST_WIELD_SEE.raw, false)).catch(() => false); BEAT_QUEST_WIELD_SEE.subs.forEach((f) => f(v));
};
const beatQuestWieldSeeAll = (on) => beatQuestWieldSeePut({ ...beatQuestWieldSee(), all: !!on });
const beatQuestWieldSeeOne = (key, on) => { const v = beatQuestWieldSee(); beatQuestWieldSeePut({ ...v, off: on ? v.off.filter((k) => k !== key) : [...v.off, key] }); };
const useBeatQuestWieldSee = () => { const [v, set] = React.useState(beatQuestWieldSee); React.useEffect(() => { BEAT_QUEST_WIELD_SEE.subs.add(set); set(beatQuestWieldSee()); return () => { BEAT_QUEST_WIELD_SEE.subs.delete(set); }; }, []); return v; };
// 武器を見せるランプ。名前のランプ = その1体 / 「全員」= まとめて。全員が消えている間は、1体のランプは押せない(選びは残る)
const BeatQuestWieldSeeLamps = ({ m, name }) => {
  const v = useBeatQuestWieldSee(), key = beatQuestMemberKey(m);
  return (<div className="see" role="group" aria-label="武器を見せる" data-beat-quest-wield-see><small><span>武器を見せる</span></small>
    <ChipButton data-beat-quest-wield-see-one className="lamp" aria-pressed={!v.off.includes(key)} disabled={!v.all} onClick={() => beatQuestWieldSeeOne(key, v.off.includes(key))}><i aria-hidden="true" /><span {...beatQuestNmFit(name)}>{name}</span></ChipButton>
    <ChipButton data-beat-quest-wield-see-all className="lamp" aria-pressed={v.all} onClick={() => beatQuestWieldSeeAll(!v.all)}><i aria-hidden="true" />全員</ChipButton></div>);
};
const BeatQuestWieldSeeKnob = () => { const v = useBeatQuestWieldSee(); return <button type="button" className="bqv-notes-btn lamp" data-beat-quest-wield-see-all aria-pressed={v.all} aria-label="全員の武器を見せる" onClick={() => beatQuestWieldSeeAll(!v.all)}><i /><span>武器</span></button>; };
const BEAT_QUEST_WIELD = {
  on: beatQuestWieldOn,
  // この隊員の武器を見せるか。武器の絵を出す所は、必ず of(下)か、これを通す
  shown(m) { if (m.tryOn && m.tryOn.includes('weapon')) return true; /* 替える画面で試している間 */ const v = beatQuestWieldSee(); return v.all && !v.off.includes(beatQuestMemberKey(m)); },
  // 戦いの始まりに、隊員へ持ち物を覚えさせる: m.wield = { hold: 1本目の技の id, by: { 技の id: [種類, 絵] } }。印が切の間は付けない
  //   equip・key … 装備の見た目(39-beat-quest-wear-kit.jsx。印が切の間は何もしない)へ、防具とアクセを渡す時
  begin(m, arms, equip = null, key = '') { if (equip && beatQuestWieldOn() && typeof BEAT_QUEST_WEAR_IN === 'object' && BEAT_QUEST_WEAR_IN.begin) BEAT_QUEST_WEAR_IN.begin(m, equip, key); if (!beatQuestWieldOn() || !(Object.hasOwn(BEAT_QUEST_WIELD_KIDS, m.sp) || BEAT_QUEST_GRIP.has(m.sp)) || !arms.length) return; m.wield = { hold: `wa:${arms[0].uid}`, by: Object.fromEntries(arms.map((w) => [`wa:${w.uid}`, [w.form, w.dye ? BEAT_QUEST_ARM_DYE.art(beatQuestArmPlainArt(w), w) : bqgWeaponArt(w)]])) }; },
  // 装備の画面と入口: 体験版の3体に、いま付けている武器を持たせる(社長 r1223-676)。戦いと同じ焼いた絵を使う。武器なし・ほかの子は、そのままの m
  dress(m, equip) { if (!beatQuestWieldOn() || !m || !equip || !equip.arms) return m; const x = { ...m }, key = beatQuestMemberKey(m); if (!BEAT_QUEST_GRIP.has(m.sp)) { if (typeof BEAT_QUEST_WEAR_IN !== 'object' || !BEAT_QUEST_WEAR_IN.begin) return m; BEAT_QUEST_WEAR_IN.begin(x, equip, key); return x.worn ? x : m; } /* ほかの子は、防具とアクセだけ */ this.begin(x, beatQuestArmsOf(equip.armWield, equip.arms, key, equip.armSlots || 1), equip, key); return x.wield || x.worn ? x : m; },
  // 焼く1枚の注文: いま持つ1本に、見せる装備を足した物。装備の見た目が無い間は of と同じ
  look(m, tech = '') { const a = this.of(m, tech); return typeof BEAT_QUEST_WEAR_IN === 'object' && BEAT_QUEST_WEAR_IN.look ? BEAT_QUEST_WEAR_IN.look(m, a) : a; },
  // いま持つ1本。ふだんは1本目、武器の技を出す時はその技の武器。見せない時は null(技は、武器を持っていない時の動きになる)
  of(m, tech = '') { if (m && !this.shown(m)) return null; const x = m && m.wield, v = x && (x.by[String(tech).replace(/:2$/, '')] || x.by[x.hold]); return v && beatQuestWieldCan(m.sp, v[0]) ? { sp: m.sp, form: v[0], art: v[1], key: v[1].replace(/^.*\/|\.webp(?=$|#)/g, '') } : null; },
  // 選んでいる技の武器に持ち替えた隊員(社長 r1226-395)。自分の技・「ガッツをためる」はメイン武器。m そのものは変えない(戦いの計算・保存には触らない)
  hand(m, id) { const x = m && m.wield; id = String(id).replace(/:2$/, ''); return x && id !== x.hold && Object.hasOwn(x.by, id) ? { ...m, wield: { ...x, hold: id } } : m; },
  // 隊員みんなの、いま手に持つ物。at = { i, id } は選んでいる子と技。ほかの子は、最後に出した技の武器のまま(番が替わるたびに持ち替わって見えない)
  hands(b, at) { return b.members.map((m, i) => { if (!m || !m.wield) return m; if (at && at.i === i) return this.hand(m, at.id); let l = null; for (let k = b.log.length - 1; k >= 0 && !l; k--) { const x = b.log[k]; if (x.i === i && (x.k === 'ally' || x.k === 'heal' || x.k === 'rest')) l = x; } /* findLast は古い Android に無い */ return this.hand(m, l && l.id); }); },
  // 全身の絵を先に焼いておく(絵が遅れて出ないように)。1枚ずつ、手が空いた時に。戻り値で止める
  //   all … 戦いを開いた時に、持っている武器ぶん全部 / ないと、いま手に持っている物だけ(演奏の奥の絵)
  warmKey(list, all) { return list.map((m) => (m && (m.wield || m.worn) ? (all && m.wield ? Object.keys(m.wield.by) : ['']).map((id) => { const a = this.look(m, id); return a ? a.look || a.key : ''; }).join() : '')).join('|'); }, // 焼き直す合図。絵が替わった時だけ変わる(「武器」のランプの入切も入る)
  warm(list, px, all, wait) {
    const jobs = list.flatMap((m) => (m && (m.wield || m.worn) && m.hp > 0 ? (all && m.wield ? Object.keys(m.wield.by) : ['']).map((id) => [m, this.look(m, id)]) : [])).filter((x) => x[1]); let stop = false, t = 0;
    const go = () => { if (stop || !jobs.length) return; const [m, arm] = jobs.shift(); void beatQuestBakeArt('body', m.sp, Array.isArray(m.colors) ? m.colors : [], px, false, arm).catch(() => {}).then(() => { t = setTimeout(go, 60); }); };
    t = setTimeout(go, wait); return () => { stop = true; clearTimeout(t); };
  },
  imgs: new Map(),
  img(src) { if (!this.imgs.has(src)) { const p = src && src.includes('#dye=') ? BEAT_QUEST_ARM_DYE.load(src).then(msxFxLoadImg) : msxFxLoadImg(src); this.imgs.set(src, p); while (this.imgs.size > 12) this.imgs.delete(this.imgs.keys().next().value); /* 装備の画面でつぎつぎ替えても、ためこまない(戦いで要るのは最大12本) */ p.then((im) => { if (!im) this.imgs.delete(src); else im.bqArt = String(src).replace(/^.*\/|\.webp.*$/g, ''); }); } return this.imgs.get(src); },
  // 選ぶ画面: 焼いた全身の絵(正方形の canvas)へ、武器を1度だけ描き足す
  async onBody(cv, arm, src) {
    const K = BEAT_QUEST_WIELD_KIDS[arm.sp], [base, wim] = await Promise.all([msxFxLoadImg(src), this.img(arm.art)]); if (!cv || !base || !wim) return null; // 武器の絵が読めない時は、武器なしの絵を出す
    const W = cv.width, iw = base.naturalWidth, ih = base.naturalHeight, d = (typeof monsterArtScaleOf === 'function' && monsterArtScaleOf(arm.sp, src, 'object-contain', null)) || { scale: 1, tx: 0, ty: 0 }, z = W / Math.max(iw, ih) * d.scale, x0 = W / 2 + d.tx * W - iw * z / 2, y0 = W / 2 + d.ty * W - ih * z / 2;
    if (BEAT_QUEST_GRIP.has(arm.sp)) return BEAT_QUEST_GRIP.onBody(cv, arm, wim, iw, ih, z, x0, y0); const [bx, by, bw, bh] = K.box, o = beatQuestWieldBake(base, arm.sp, arm.form, wim, bh * z); if (!o) return cv; const pic = (x) => x.drawImage(o.cv, x0 + (bx + o.x * bw) * z, y0 + (by + o.y * bh) * z, o.w * bw * z, o.h * bh * z);
    { const body = (g) => g.drawImage(cv, 0, 0), draw = async (x) => { if (!(arm.wear && BEAT_QUEST_WEAR_IN.still && await BEAT_QUEST_WEAR_IN.still(arm, x, body, pic, iw, ih, z, x0, y0))) { body(x); pic(x); } }, out = beatQuestGripSheet(await beatQuestGripFrame(W, draw, pic)); await draw(out.getContext('2d')); o.cv.width = o.cv.height = 1; return out; } // 回りの空き(武器の先を、絵の端で切らない)は、ほかの種族の絵と同じ。装備の見た目は 39-beat-quest-wear.jsx
  },
  // 技の舞台: 面へ置く絵を list へ足し、f.arm に場所を覚える。t … msxFxTrim の戻り値。場所は、置いた立ち絵の四角に対する割合
  async stage(f, stand, t, m, list) {
    const A = m.arm, K = BEAT_QUEST_WIELD_KIDS[A.sp], [base, wim] = await Promise.all([msxFxLoadImg(msaStandSrc(A.sp)), this.img(A.art)]); if (!base || !wim) return;
    if (BEAT_QUEST_GRIP.has(A.sp)) { BEAT_QUEST_GRIP.stage(f, stand, t, A, wim, base.naturalWidth, base.naturalHeight, list); return; } const iw = base.naturalWidth, ih = base.naturalHeight, [bx, by, bw, bh] = K.box, [l, a, r, b] = t.box, W = (r - l) * iw, H = (b - a) * ih, px = t.h * bh / H, bk = beatQuestFloatBack(K, A.back), o = beatQuestWieldBake(base, A.sp, A.form, wim, px, bk), M = beatQuestWieldHand(K, bk);
    if (f.after) { const im = (list.find((v) => v[0] === f.after) || [])[1]; /* 技の間だけ姿が変わる種族(フロリエル)は、変わった姿の両手がふさがっているので、そばに浮かせる */ if (im) { const w = im.width, h = im.height, K9 = { ...K, box: [0, 0, w, h], size: K.size / 1.28, float: true, mir: 0, R: null, P: [w * 0.4, h * 0.42], E: [w * 0.2, h * 0.5], G: [0, h * 0.58], hand: null }, o9 = beatQuestWieldBake(im, A.sp, A.form, wim, h, false, K9); if (o9) { f.arm9 = { sp: A.sp, form: A.form, q: null, k: `${f.key}wx`, x: o9.x, y: o9.y, w: o9.w, h: o9.h, gx: 0.02, gy: 0.58, air: o9.air }; list.push([f.arm9.k, o9.cv]); beatQuestFloatSway(f.arm9); } } }
    if (!o) return;
    f.arm = { sp: A.sp, form: A.form, q: null, k: `${f.key}w`, x: (bx + o.x * bw - l * iw) / W, y: (by + o.y * bh - a * ih) / H, w: o.w * bw / W, h: o.h * bh / H, gx: (bx + M.G[0] - l * iw) / W, gy: (by + M.G[1] - a * ih) / H, air: o.air }; if (K.float && !K.hand) beatQuestFloatSway(f.arm); if (A.own) BEAT_QUEST_HOLD_KID.stage(f, A, K, wim, px / bh, o, [l * iw, a * ih, W, H], list, m.wearZ); /* 振り付けが自分で体を描く技(39-beat-quest-wield-hold.jsx) */ list.push([f.arm.k, o.cv]); // どの技が体の絵を描いても武器が付いてくるよう、面の絵どうしをひも付ける(56-monsuc-boutfx-gl.jsx の join)
    if (A.act && !A.back && Object.hasOwn(BEAT_QUEST_WIELD_ARMS, A.sp) && BEAT_QUEST_WIELD_FORMS[A.form].how !== 'wear') {
      const P = beatQuestWieldParts(stand, A.sp, px, iw), s = beatQuestWieldStraight(wim, A.form, K, px), F = BEAT_QUEST_WIELD_FORMS[A.form]; if (!P) return; let sl = 0; if (F.how === 'up') { const low = (1 - K.G[1] / bh) - 0.012, dr = s.butt * Math.sin(-F.wd * Math.PI / 180); if (!K.float || dr > low) sl = Math.max(-0.16, Math.min(0.16, (dr - low) / Math.sin(-F.wd * Math.PI / 180))); }
      const act = { ox: (bx - l * iw) / W, oy: (by - a * ih) / H, sw: bw / W, sh: bh / H, p: {}, wp: { k: `${f.key}s`, x: (-s.gx / px + sl) * bh, y: -s.gy / px * bh, w: s.cv.width / px * bh, h: s.cv.height / px * bh } }; list.push([act.wp.k, s.cv]); for (const [n, v] of Object.entries(P)) { const k = `${f.key}p${n}`; act.p[n] = { ...v, k, im: null }; list.push([k, v.im]); } f.arm.act = act;
    }
  },
  // 武器の技の間だけ、腕と武器を動かして体ごと描く。描いたら true
  act(c, f, w, h) {
    if (f.arm.grip) return BEAT_QUEST_GRIP.act(c, f, w, h); const A = f.arm, S = A.act, u = 1.06 + A.q / 1000; if (!S || A.q == null || u < 0.36 || u > 1.96) return false; const K = BEAT_QUEST_WIELD_KIDS[A.sp], Q = BEAT_QUEST_WIELD_ARMS[A.sp], F = BEAT_QUEST_WIELD_FORMS[A.form], bh = K.box[3], bw = K.box[2], D = 180 / Math.PI, ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), len = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
    const g1 = ang(K.P, K.E), g2 = ang(K.E, K.G), l1 = len(K.P, K.E), l2 = len(K.E, K.G), a = 180 - g1 * D, b = 180 - g2 * D, M = BEAT_QUEST_WIELD_MOVES[F.swing](a, b), go = (v, ks) => beatQuestWieldTrack(u, [[0.36, v], ...ks, [1.96, v]]), up = Math.PI - go(a, M[0]) / D, fo = Math.PI - go(b, M[1]) / D, wd = go(F.wd, M[2]) / D;
    const E = [K.P[0] + Math.cos(up) * l1, K.P[1] + Math.sin(up) * l1], G = [E[0] + Math.cos(fo) * l2, E[1] + Math.sin(fo) * l2], one = (p) => p && c.img(p.k, p.x, p.y, p.w, p.h), bone = (p, pv, to, r) => { if (!p) return; c.save(); c.translate(to[0], to[1]); c.rotate(r); c.img(p.k, p.x - pv[0], p.y - pv[1], p.w, p.h); c.restore(); };
    c.save(); c.translate(-w / 2 + S.ox * w, -h + S.oy * h); c.scale(S.sw * w / bw, S.sh * h / bh); const worn = (go) => { if (!f.wear || !f.wear.fore) return; c.save(); c.translate(-K.box[0], -K.box[1]); go(f.wear); c.restore(); }; worn((v) => v.put(c, v.back)); // 装備の見た目(39-beat-quest-wear.jsx)
    // 尾のある子: 腰から下ほど大きくしなる。ためる時は後ろ、当たる時に尾をけって、当てた後は遅れて戻る
    if (K.float) { const p = S.p.body, amp = beatQuestWieldTrack(u, [[0.36, 0], [0.9, 0.055], [1.1, -0.075, 'i'], [1.34, 0.03], [1.62, -0.012], [1.96, 0]]) * bh; c.mesh(p.k, p.x, p.y, p.w, p.h, (x, y) => { const v = Math.max(0, (p.y + y * p.h) / bh - 0.52) / 0.48; return [amp * v * v * Math.cos(v * 1.9 - 0.5), 0]; }, 2, 10); } else one(S.p.body); worn((v) => v.put(c, v.front));
    bone(S.p.el, K.E, E, fo - g2); bone(S.p.up, K.P, K.P, up - g1); bone(S.p.fo, K.E, E, fo - g2); one(S.p.over);
    c.save(); c.translate(G[0], G[1]); c.scale(-1, 1); c.rotate(wd); c.img(S.wp.k, S.wp.x, S.wp.y, S.wp.w, S.wp.h); c.restore(); bone(S.p.hand, K.E, E, fo - g2); worn((v) => v.fore(c, G[0] + K.box[0], G[1] + K.box[1], fo)); c.restore(); return true;
  },
  // 舞台を用意している間の絵に重ねる1枚(blob の絵)。戻り値の url は、できるまで空
  stills: new Map(),
  still(arm, box, done, src = '') {
    const grip = BEAT_QUEST_GRIP.has(arm.sp), key = `${arm.sp}|${arm.key}|${arm.back ? 1 : 0}${grip ? `|${src}` : ''}`; let v = this.stills.get(key); if (v) return v; v = { url: '' }; this.stills.set(key, v); const lose = () => { if (this.stills.get(key) === v) this.stills.delete(key); }; /* 読めない・描くと空。控えに残さず、次に出す時に作り直す */ while (this.stills.size > 8) { const [k0, v0] = this.stills.entries().next().value; this.stills.delete(k0); for (const u of [v0.url, v0.body]) if (u) URL.revokeObjectURL(u); }
    Promise.all([msxFxLoadImg(msaStandSrc(arm.sp)), this.img(arm.art), grip && src ? msxFxLoadImg(src) : null]).then(async ([base, wim, own]) => { if (!base || !wim || !SURE_ART.inked(own || base)) { lose(); return; } const K = grip ? beatQuestGripKid(arm.sp, arm.form) : BEAT_QUEST_WIELD_KIDS[arm.sp], k9 = 420 / K.box[3], o = grip ? beatQuestGripBake(own || base, arm.sp, arm.form, BEAT_QUEST_GRIP.parts(own || base, wim, arm, k9), k9) : beatQuestWieldBake(base, arm.sp, arm.form, wim, 420, beatQuestFloatBack(K, arm.back)); if (!o) return; if (grip && beatQuestGripCuts(K)) { const q = beatQuestGripUnder(own || base, arm.sp, k9, arm.form); if (beatQuestGripBare(q, arm.sp, arm.form)) { q.width = o.cv.width = o.cv.height = 1; lose(); return; } const bl = await new Promise((ok) => q.toBlob(ok)); q.width = 1; if (bl) v.body = URL.createObjectURL(bl); } const [bx, by, bw, bh] = K.box, iw = base.naturalWidth, ih = base.naturalHeight, [l, a, r, b] = box, W = (r - l) * iw, H = (b - a) * ih; Object.assign(v, { x: (bx + o.x * bw - l * iw) / W, y: (by + o.y * bh - a * ih) / H, w: o.w * bw / W, h: o.h * bh / H }); o.cv.toBlob((bl) => { o.cv.width = o.cv.height = 1; if (bl) { v.url = URL.createObjectURL(bl); if (done) done(); } else lose(); }); }).catch(lose); return v;
  },
};
