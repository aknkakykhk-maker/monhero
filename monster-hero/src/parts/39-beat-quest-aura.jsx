// ============================================================
// ビートクエストの武器の技の「効果の見え方」。技の振り付け(サクセスの舞台)の後ろと手前に重ねる(2026-12-24・設計 docs/progress/beat-quest-mitra-2026-12-24/DESIGN.md §6)
//   見た目だけ。計算・点・保存には触れない。舞台(56-monsuc-boutfx-stage.jsx の opt.layer)へ渡す1つの物を返す
//   効果ごとに形と動きを変える(色だけを替えた同じ絵にしない)。どれも「集まる → 決まる瞬間で一瞬止まる → はじける → 名残」の4つで組む
//   時刻 q は、当たり(数字が出る瞬間)を 0 とした ms
// ============================================================
const BEAT_QUEST_AURA_H = (n) => { const v = Math.sin(n * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); };
// 効果に使う絵。舞台の絵の表へ、初めて使う時に1回だけ足す(名前は aq で始める)
const BEAT_QUEST_AURA_ART = []; // 続きのファイルが足す絵 [() => MSX_FX_TEX へ足す]
let beatQuestAuraTexOn = false;
// 盾の絵(「かばう」の大盾・守りアップの紋・防御ダウンの割れた盾)。描き方は tools/image/beat-quest-cover-shield.py。場面を組み立てる前に読んでおき、読めない時は、下の線で描いた盾を出す
const BEAT_QUEST_AURA_SHIELD = { im: null, src: 'images/ui/beat-quest-fx/cover-shield.webp', load: async () => { const A = BEAT_QUEST_AURA_SHIELD; if (!A.im) A.im = await msxFxLoadImg(A.src).catch(() => null); return !!A.im; } };
const beatQuestAuraTex = () => {
  if (beatQuestAuraTexOn) return; beatQuestAuraTexOn = true; BEAT_QUEST_AURA_ART.forEach((f) => f());
  const T = MSX_FX_TEX, TAU = Math.PI * 2, H = BEAT_QUEST_AURA_H, lin = (x, a, b, c, d, st) => { const g = x.createLinearGradient(a, b, c, d); st.forEach(([p, k]) => g.addColorStop(p, k)); return g; }, rad = (x, a, b, r0, r, st) => { const g = x.createRadialGradient(a, b, r0, a, b, r); st.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
  const poly = (x, P) => { x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); };
  // 下から噴き上がる刃の光(白い芯・とがった先・ゆれる裾)
  T.aqBlade = [80, 300, (x) => {
    const shape = (w) => { x.beginPath(); x.moveTo(40, 4); x.bezierCurveTo(40 + w * 0.35, 90, 40 + w, 170, 40 + w * 0.72, 296); x.lineTo(40 - w * 0.72, 296); x.bezierCurveTo(40 - w, 170, 40 - w * 0.35, 90, 40, 4); x.fill(); };
    x.filter = 'blur(6px)'; x.fillStyle = lin(x, 0, 0, 0, 300, [[0, 'rgba(255,255,255,.2)'], [0.5, 'rgba(255,255,255,.55)'], [0.85, 'rgba(255,255,255,.4)'], [1, 'rgba(255,255,255,0)']]); shape(30);
    x.filter = 'blur(1px)'; x.fillStyle = lin(x, 0, 0, 0, 300, [[0, '#fff'], [0.6, 'rgba(255,255,255,.92)'], [1, 'rgba(255,255,255,0)']]); shape(13); x.filter = 'none';
  }];
  // 地面に落ちる拍の輪: 五線の輪と、刻みと、符のしるし。平たくつぶして置く
  T.aqRing = [360, 360, (x) => {
    x.translate(180, 180); x.strokeStyle = '#fff'; x.fillStyle = '#fff';
    x.filter = 'blur(5px)'; x.globalAlpha = 0.6; x.lineWidth = 12; x.beginPath(); x.arc(0, 0, 150, 0, TAU); x.stroke(); x.filter = 'none'; x.globalAlpha = 1;
    for (const [r, w] of [[168, 5], [150, 1.6], [141, 1.6], [132, 1.6], [123, 1.6], [114, 1.6], [92, 4]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
    for (let i = 0; i < 48; i++) { x.save(); x.rotate(i / 48 * TAU); const b = i % 12 === 0, h = i % 3 === 0; x.fillRect(-(b ? 3 : 1.2), -92, b ? 6 : 2.4, b ? 26 : h ? 14 : 7); x.restore(); }
    for (let i = 0; i < 8; i++) { x.save(); x.rotate((i + 0.5) / 8 * TAU); x.translate(0, -132 + (i % 3 - 1) * 9); x.rotate(-0.35); x.beginPath(); x.ellipse(0, 0, 9, 6.5, 0, 0, TAU); x.fill(); x.fillRect(6.4, -30, 2.6, 30); if (i % 2) { x.beginPath(); x.moveTo(9, -30); x.quadraticCurveTo(22, -20, 15, -8); x.quadraticCurveTo(16, -18, 9, -22); x.fill(); } x.restore(); }
  }];
  // 4つの角の光の粒(縦に長い)
  T.aqGlint = [64, 96, (x) => { x.translate(32, 48); x.fillStyle = rad(x, 0, 0, 0, 30, [[0, 'rgba(255,255,255,.6)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-32, -48, 64, 96); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, -46); x.quadraticCurveTo(3, -4, 28, 0); x.quadraticCurveTo(3, 4, 0, 46); x.quadraticCurveTo(-3, 4, -28, 0); x.quadraticCurveTo(-3, -4, 0, -46); x.fill(); }];
  // 攻撃の紋: 赤い宝石の上向きの矢じりを、金の縁で2段に重ねた形
  T.aqAtk = [220, 240, (x) => {
    const chev = (y, z) => { const P = [[110, y], [110 + 92 * z, y + 84 * z], [110 + 92 * z, y + 124 * z], [110, y + 52 * z], [110 - 92 * z, y + 124 * z], [110 - 92 * z, y + 84 * z]]; x.lineJoin = 'round'; poly(x, P); x.strokeStyle = '#3a0606'; x.lineWidth = 16; x.stroke(); x.strokeStyle = lin(x, 0, y, 0, y + 124 * z, [[0, '#fff6c8'], [0.4, '#ffc93c'], [1, '#a85a0c']]); x.lineWidth = 9; x.stroke(); x.fillStyle = lin(x, 0, y, 0, y + 110 * z, [[0, '#ffd9a8'], [0.25, '#ff6a3c'], [0.7, '#d81a1a'], [1, '#7a0a14']]); x.fill(); x.fillStyle = 'rgba(255,255,255,.55)'; poly(x, [[110, y + 7], [110 - 82 * z, y + 84 * z], [110 - 82 * z, y + 93 * z], [110, y + 23 * z]]); x.fill(); };
    chev(100, 0.94); chev(20, 1.06);
  }];
  // 守りの板: 割れて2つになる(左・右)。青い鋼に、金の縁
  const shield = (side) => [side ? 190 : 260, side ? 282 : 386, (x, k) => {
    const [w0, h0] = side ? [190, 282] : [260, 386], pic9 = BEAT_QUEST_AURA_SHIELD.im; if (pic9) { // 割れ目は、うけた傷にそったぎざぎざ
      const J9 = [[0.47, -0.02], [0.56, 0.16], [0.40, 0.30], [0.60, 0.47], [0.43, 0.62], [0.55, 0.80], [0.49, 1.02]].map(([a, b]) => [a * w0, b * h0]); if (side) { x.beginPath(); x.moveTo(side < 0 ? -2 : w0 + 2, -4); J9.forEach((p) => x.lineTo(p[0], p[1])); x.lineTo(side < 0 ? -2 : w0 + 2, h0 + 4); x.closePath(); x.save(); x.clip(); }
      x.imageSmoothingQuality = 'high'; x.drawImage(pic9, 0, 0, w0, h0); if (!side) return; x.globalCompositeOperation = 'source-atop'; x.fillStyle = lin(x, 0, 0, 0, h0, [[0, 'rgba(70,30,120,.18)'], [1, 'rgba(40,10,80,.5)']]); x.fillRect(0, 0, w0, h0); x.lineJoin = 'round'; for (const [col, wd, off] of [['#1c1030', 12, 0], ['#e9ecf6', 6, side * 5], ['#8f93a8', 2.5, side * 8]]) { x.strokeStyle = col; x.lineWidth = wd; x.beginPath(); J9.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] + off, p[1])); x.stroke(); } x.restore(); return; }
    x.scale(w0 / 170, h0 / 220);
    const J = [[85, 4], [96, 40], [74, 74], [100, 108], [78, 142], [92, 176], [85, 216]]; x.beginPath(); x.moveTo(side < 0 ? 0 : 170, 0); J.forEach((p) => x.lineTo(p[0], p[1])); x.lineTo(side < 0 ? 0 : 170, 220); x.closePath(); if (side) x.clip();
    const B = new Path2D('M85 10L158 36V104C158 156 122 190 85 210C48 190 12 156 12 104V36Z'); x.lineJoin = 'round'; x.strokeStyle = '#140a2c'; x.lineWidth = 16; x.stroke(B); x.strokeStyle = lin(x, 0, 0, 170, 220, [[0, '#f4f0ff'], [0.45, '#a99ad8'], [1, '#4a3a86']]); x.lineWidth = 10; x.stroke(B); x.fillStyle = lin(x, 0, 0, 170, 220, [[0, '#b9c4ff'], [0.35, '#5f6fd6'], [0.75, '#3a2a8c'], [1, '#1c1048']]); x.fill(B);
    x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 3; x.stroke(new Path2D('M85 30L140 50V104C140 144 114 170 85 188C56 170 30 144 30 104V50Z')); x.fillStyle = 'rgba(255,255,255,.28)'; poly(x, [[24, 44], [70, 28], [40, 150], [22, 110]]); x.fill();
    if (!side) return; x.strokeStyle = '#f0c8ff'; x.lineWidth = 5; x.beginPath(); J.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.stroke();
  }];
  T.aqShL = shield(-1); T.aqShR = shield(1); T.aqShW = shield(0); // W = 割れていない盾
  // かけら(厚みのある、にぶく光る板)3種
  for (let k = 0; k < 3; k++) T[`aqChip${k}`] = [72, 72, (x) => { const n = 4 + (k % 2), P = Array.from({ length: n }, (_, i) => { const a = (i + 0.55 * H(i + k * 7)) / n * TAU, r = 16 + 18 * H(i * 3 + k * 11); return [36 + Math.cos(a) * r, 36 + Math.sin(a) * r]; }); poly(x, P); x.fillStyle = lin(x, 8, 4, 62, 66, [[0, '#ffffff'], [0.3, '#cfd2ff'], [0.55, '#8a86e0'], [1, '#3a2c86']]); x.fill(); x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.lineWidth = 2.4; x.stroke(); x.fillStyle = 'rgba(255,255,255,.65)'; poly(x, [P[0], P[1], [36, 36]]); x.fill(); }];
  // 力の玉(敵がためている次の技): 黒い芯・赤いふち・うねる炎
  T.aqOmen = [200, 200, (x) => { x.translate(100, 100); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, L = 62 + 34 * H(i * 5); x.fillStyle = i % 2 ? 'rgba(255,60,30,.75)' : 'rgba(150,10,40,.85)'; x.beginPath(); x.moveTo(Math.cos(a - 0.17) * 50, Math.sin(a - 0.17) * 50); x.quadraticCurveTo(Math.cos(a - 0.08) * L * 0.86, Math.sin(a - 0.08) * L * 0.86, Math.cos(a + 0.24) * L, Math.sin(a + 0.24) * L); x.quadraticCurveTo(Math.cos(a + 0.14) * 66, Math.sin(a + 0.14) * 66, Math.cos(a + 0.17) * 50, Math.sin(a + 0.17) * 50); x.fill(); } x.fillStyle = rad(x, 0, 0, 0, 60, [[0, '#12020c'], [0.55, '#3a0414'], [0.78, '#d81c1c'], [0.9, '#ffb060'], [1, '#fff2d0']]); x.beginPath(); x.arc(0, 0, 58, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,220,200,.35)'; x.beginPath(); x.ellipse(-20, -24, 18, 9, -0.7, 0, TAU); x.fill(); }];
  // 光の葉(回復): 付け根から先へ、まん中に筋
  T.aqLeaf = [60, 110, (x) => { x.fillStyle = lin(x, 0, 0, 0, 110, [[0, '#ffffff'], [0.45, '#d8ffc8'], [1, '#4fd07a']]); x.beginPath(); x.moveTo(30, 3); x.bezierCurveTo(62, 34, 54, 84, 30, 107); x.bezierCurveTo(6, 84, -2, 34, 30, 3); x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(30, 12); x.lineTo(30, 100); x.stroke(); x.lineWidth = 1.3; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(30, 34 + i * 13); x.lineTo(30 + s * (15 - i * 1.4), 22 + i * 13); x.stroke(); } }];
  // 地面に開く花(回復): 平たくつぶして置く
  T.aqBloom = [360, 360, (x) => { x.translate(180, 180); for (const [n, r0, r1, w, a, o] of [[8, 20, 172, 0.30, 0.55, 0], [8, 16, 128, 0.26, 0.8, 0.39], [8, 10, 84, 0.3, 1, 0]]) for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU + o); x.globalAlpha = a; x.fillStyle = lin(x, r0, 0, r1, 0, [[0, 'rgba(255,255,255,.1)'], [0.7, 'rgba(255,255,255,.6)'], [1, '#fff']]); x.beginPath(); x.moveTo(r0, 0); x.quadraticCurveTo(r1 * 0.62, -r1 * w, r1, 0); x.quadraticCurveTo(r1 * 0.62, r1 * w, r0, 0); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); x.restore(); } }];
  // 上から差す光(両ふちがはっきりした、先細りの帯)
  T.aqShaft = [160, 320, (x) => { for (const [w0, w1, a] of [[26, 78, 0.28], [18, 56, 0.35], [9, 30, 0.6]]) { x.fillStyle = lin(x, 0, 0, 0, 320, [[0, 'rgba(255,255,255,0)'], [0.25, `rgba(255,255,255,${a})`], [0.9, `rgba(255,255,255,${a * 0.9})`], [1, 'rgba(255,255,255,0)']]); poly(x, [[80 - w0, 0], [80 + w0, 0], [80 + w1, 320], [80 - w1, 320]]); x.fill(); } }];
};
// 短い字(「攻撃アップ」など)。字ごとに1枚作り、控えておく
const BEAT_QUEST_AURA_WORDS = { atkUp: ['攻撃アップ', '#fff3b8', '#ff8a1e', '#5a0c06'], defDown: ['防御ダウン', '#f3e4ff', '#a066ff', '#22083f'], heal: ['回復', '#f6ffe0', '#4fd873', '#064022'], stagger: ['ひるみ', '#fffbe0', '#ffc21a', '#4a1400'] };
const beatQuestAuraWord = (id) => {
  const k = `aqW${id}`, w = BEAT_QUEST_AURA_WORDS[id]; if (!w || MSX_FX_TEX[k]) return w ? k : '';
  MSX_FX_TEX[k] = [w[0].length * 62 + 40, 96, (x) => { x.font = '900 60px system-ui,"Hiragino Sans","Noto Sans JP",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const X = (w[0].length * 62 + 40) / 2; x.transform(1, 0, -0.12, 1, 6, 0); x.strokeStyle = w[3]; x.lineWidth = 17; x.strokeText(w[0], X, 50); x.strokeStyle = '#fff'; x.lineWidth = 6; x.strokeText(w[0], X, 50); const g = x.createLinearGradient(0, 18, 0, 80); g.addColorStop(0, '#fff'); g.addColorStop(0.35, w[1]); g.addColorStop(1, w[2]); x.fillStyle = g; x.fillText(w[0], X, 50); }];
  return k;
};
// ---- 技の演出の長さ(社長 r1223-366 の3段)----
//   'full' ふつう / 'short' 短く(決まる瞬間だけ)/ 'none' なし(数字と短い字だけ)。切り替えのボタンと保存は別の所。ここは読むだけで、保存キーを持たない
const BEAT_QUEST_FX_LEN = { pick: () => beatQuestFxMode() }; // 設定は 39-beat-quest-auto-ui.jsx。周回の「なし」は、オートを止めるボタンを隠さない小さい札(BeatQuestQuickNote)
const beatQuestFxLen = () => { let v = 'full'; try { v = BEAT_QUEST_FX_LEN.pick(); } catch (e) { v = 'full'; } return v === 'short' || v === 'none' ? v : 'full'; };
// ---- 小さな道具 ----
const beatQuestAuraKit = (() => {
  const H = BEAT_QUEST_AURA_H, TAU = Math.PI * 2;
  const add = (c, f) => { c.add = 1; f(); c.add = 0; };
  // 止め: at から stop ms の間、時の進みを1割にする
  const hold = (q, at, stop) => (q < at ? q : q < at + stop ? at + (q - at) * 0.1 : q - stop * 0.9);
  // 光の筋がまわりから集まる(u 0〜1)
  const gather = (c, x, y, R, u, n, col, sd = 0) => { if (u <= 0 || u >= 1) return; add(c, () => { for (let i = 0; i < n; i++) { const v = msxCl(u * 1.5 - H(i + sd) * 0.5); if (v <= 0 || v >= 1) continue; const a = H(i * 3 + sd) * TAU, r0 = R * (1 - msxI3(v)), r1 = Math.min(R * 1.05, r0 + R * 0.34 * Math.sin(Math.PI * v)), w = R * 0.035 * (0.6 + H(i * 7)); msxStrip(c, [[x + Math.cos(a) * r1, y + Math.sin(a) * r1 * 0.8], [x + Math.cos(a + 0.12) * r0, y + Math.sin(a + 0.12) * r0 * 0.8]], w * 0.6, w * 2.6, 'halo', 0, Math.min(1, v * 3), col); } }); };
  // はじける: 芯・色の輪・とげ・飛ぶ粒
  const burst = (c, x, y, q, z, col, hot, n = 9, sd = 0, flat = 1) => {
    if (q < 0 || q > 520) return; const g = msxO3(q / 60), f = 1 - msxPr(q, 70, 260);
    add(c, () => { msxPic(c, 'orb', x, y, z * 2.1 * g, f * 0.75, 0, 1, flat, col); msxPic(c, 'orb', x, y, z * 1.0 * g, f * 0.8, 0, 1, flat, hot); msxPic(c, 'dot', x, y, z * 0.5 * g, f, 0, 1, flat);
      for (let i = 0; i < n; i++) { const a = (i + 0.7 * H(i + sd)) / n * TAU, L = z * (0.9 + 1.3 * H(i * 3 + sd)), u1 = msxO3(q / 90), u0 = msxEz(msxPr(q, 70, 230)); if (u1 - u0 > 0.03) { const p = (r) => [x + Math.cos(a) * L * r, y + Math.sin(a) * L * r * flat]; msxStrip(c, [p(u0), p(msxLp(u0, u1, 0.35)), p(u1)], z * 0.16, 1, 'halo', 1, 1, col); msxStrip(c, [p(u0), p(u1)], z * 0.05, 0.5, 'flat', 1, 1); } }
      for (let i = 0; i < 2; i++) { const u = (q - i * 70) / 380; if (u > 0 && u < 1) msxPic(c, 'ring', x, y, z * (0.7 + (2.2 + i * 0.7) * msxO3(u)), 0.9 * (1 - u), 0, 1, flat, i ? col : hot); } });
  };
  // 火花・粒: 出て、落ちる(g > 0)か昇る(g < 0)
  const motes = (c, q, n, o) => { if (q < 0) return; for (let i = 0; i < n; i++) { const L = (o.life || 700) * (0.6 + 0.7 * H(i * 5 + (o.sd || 0))), u = (q - H(i * 9 + (o.sd || 0)) * (o.lag || 0)) / L; if (u <= 0 || u >= 1) continue; const a = (o.an == null ? -Math.PI / 2 : o.an) + (H(i * 3 + (o.sd || 0)) - 0.5) * (o.sp == null ? TAU : o.sp), R = o.v * (0.35 + 0.8 * H(i * 7)) * msxO3(u), e = Math.sqrt(H(i * 17 + 2)), x = o.x + (H(i * 11 + 1) - 0.5) * (o.w || 0) + Math.cos(a) * (R + e * (o.rx || 0)), y = o.y + Math.sin(a) * (R + e * (o.ry || 0)) + (o.g || 0) * u * u; msxPic(c, Array.isArray(o.k) ? o.k[i % o.k.length] : o.k, x, y, o.s * (0.5 + 0.8 * H(i * 13)) * (1 - msxPr(u, 0.6, 0.4)), msxCl((1 - u) * 2.5), o.spin ? (H(i) - 0.5) * o.spin * u * TAU : o.r || 0, o.flip ? Math.cos(u * 9 + i) || 0.1 : 1, 1, Array.isArray(o.c) ? o.c[i % o.c.length] : o.c || ''); } };
  // 短い字: 大きく出て、弾んで止まる。see … いま画面に見えている [左, 右, 下] の端(寄ったカメラの中の値)。大きく出た瞬間も、字の全部をその中に収める
  const word = (c, id, x, y, h, q, end, see, { from = 2.3, up = 8 } = {} /* from … 出はじめの大きさ・up … 上へ流れる高さ */) => {
    if (q < 0 || q > end) return; const m = MSX_FX_TEX[`aqW${id}`], o = 1 - msxPr(q, end - 200, 200), z = q < 90 ? msxLp(from, 0.88, msxCl(q / 90)) : msxLp(0.88, 1, msxBk((q - 90) / 150));
    const H1 = Math.min(h * z, (see[1] - see[0]) * m[1] / m[0]), half = H1 * m[0] / m[1] / 2; msxPic(c, `aqW${id}`, Math.max(see[0] + half, Math.min(see[1] - half, x)), Math.min(see[2] - H1 / 2, y) - up * msxO3(q / 900), H1, Math.min(1, q / 50) * o);
  };
  // 舞台のカメラ { z 寄り, tx, ty ずれ } で見えている [左, 右, 下] の端。pad … 端から空ける幅 / under … 下に続く字のために空ける高さ(字が2つの時、低い画面で重ならないように)
  const seen = (W, H0, eye, pad, under = 0) => { const { z, tx, ty } = eye || { z: 1, tx: 0, ty: 0 }; return [(pad - tx) / z, (W - pad - tx) / z, (H0 - pad - ty) / z - under]; };
  return { H, TAU, add, hold, gather, burst, motes, word, seen };
})();
// ---- 効果4つ ----
// 1つの効果 = { hold 決まる瞬間, stop 止める長さ, team 味方へ向くか, tex, cam, back, front, pose }。V の中身は舞台の layerView
// 防御ダウンの光の色。技の行に hue: 'fire' とある技は、光だけを技の色に寄せる(割れる盾・「防御ダウン」の字・音は同じ)
//   calm … 技の側の炎が主役なので、ひびの膜と角の光は出さず、はじける光を小さくする
const BEAT_QUEST_AURA_TONES = {
  dark: { c: ['#7a2cff', '#b98aff', '#f4e6ff'], film: '#5a7cff', rim: '#6f8cff', edge: '#e6f0ff', smoke: '#5a2aa0', flash: '!#f0dcff', shade: '!#4a1c9a' },
  fire: { c: ['#f0401a', '#ff9e36', '#ffe9b0'], film: '#ff6a1e', rim: '#ff9440', edge: '#fff0c8', smoke: '#5c3428', flash: '!#ffd9a0', shade: '!#8a2c10', calm: true },
};
const BEAT_QUEST_AURA_KINDS = {
  // 強化(攻撃): 味方の足もとへ拍の輪が落ち、刃の光が噴き上がり、赤い矢じりの紋が胸元へ打ち込まれる
  atkUp: {
    at: 300, stop: 110, end: 1160, team: true, tex: ['aqBlade', 'aqRing', 'aqGlint', 'aqAtk'],
    se: [[40, 'mb-p-light-on', -9], [110, 'mb-p-light-on', -11], [180, 'mb-p-light-on', -12], [180, 'mb-p-fire', -15], [300, 'bt-fire-big', -5], [304, 'mb-p-clang', -10], [322, 'bq-low-1', -9]],
    col: ['#ff3a1c', '#ff9a2a', '#ffe7a0'],
    each(V, i) { return 40 + i * 70; },
    pose(p, q, i) { const a = 40 + i * 70, u = q - a, k = q - 300; let sy = 1, sx = 1, y = 0; if (u > 0 && u < 260) { const v = Math.sin(Math.PI * msxCl(u / 260)); sy -= 0.16 * v; sx += 0.13 * v; } if (k > 0 && k < 420) { const v = msxDec(k, 0, 420); sy += 0.2 * v; sx -= 0.1 * v; y = -msxHop(k, 0, 300) * 16; } return { ...p, y: (p.y || 0) + y, sx: (p.sx || 1) * sx, sy: (p.sy || 1) * sy }; },
    back(c, o, q, V, i) {
      const K = beatQuestAuraKit, H = K.H, C = this.col, a = q - this.each(V, i), k = q - 300, h = o.h, out = 1 - msxPr(q, 860, 290); if (a <= 0 || out <= 0) return;
      // 刃の光(奥の列)
      const up = msxCl(a / 130) * 0.35 + 0.65 * msxO3(k / 80) - 0.42 * msxPr(k, 180, 500);
      K.add(c, () => { for (let j = 0; j < 6; j++) { const f = (j / 5 - 0.5) * 2, L = h * (1.75 - 0.75 * Math.abs(f)) * (0.75 + 0.4 * H(j + i * 5)) * up * (0.92 + 0.12 * Math.sin(q / 38 + j * 2)); if (L < 4) continue; for (const [w, t, al] of [[0.9, C[0], 1], [0.34, C[1], 0.95]]) msxPic(c, 'aqBlade', o.x + f * h * 0.58, o.y + 4 - L * 0.5, L, al * out, f * 0.2, w, 1, t); } });
    },
    ground(c, o, q, i) { const K = beatQuestAuraKit, C = this.col, a = q - 40 - i * 70, k = q - 300, h = o.h, out = 1 - msxPr(q, 860, 290); if (a <= 0 || out <= 0) return; const z = msxLp(2.1, 1, msxO3(a / 120)) * (1 + 0.16 * msxDec(k, 0, 200)); K.add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.5, 0.8 * out * msxCl(a / 100), 0, 1, 1, C[0]); msxPic(c, 'aqRing', 0, 0, h * 1.8 * z, 0.8 * msxCl(a / 80) * out, a / 900, 1, 1, msxDec(k, 0, 260) > 0.3 ? C[2] : C[1]); }); },
    front(c, o, q, V, i) {
      const K = beatQuestAuraKit, H = K.H, C = this.col, a = q - this.each(V, i), k = q - 300, h = o.h, out = 1 - msxPr(q, 860, 290); if (a <= 0) return;
      // 体のふち: 光が当たって赤金に染まる
      const lit = 0.55 * msxDec(k, 0, 200) + 0.2 * out * msxCl(a / 150) * (0.7 + 0.3 * Math.sin(q / 60)); V.body(o.id, lit * 0.8, '!#ff8a3a');
      if (a < 380) { K.burst(c, o.x, o.y, a, h * 0.36, C[0], C[1], 8, i, 0.35); msxPuff(c, o.x, o.y + 2, a, h * 0.4, 0, 4); }
      K.add(c, () => { for (let j = 0; j < 3; j++) { const f = [-0.72, 0.2, 0.74][j], up = msxO3(k / 70) - 0.6 * msxPr(k, 120, 420), L = h * (0.85 + 0.4 * H(j * 3 + i)) * up; if (L < 4) continue; for (const [w, t, al] of [[0.7, C[1], 0.85]]) msxPic(c, 'aqBlade', o.x + f * h * 0.6, o.y + h * 0.1 - L * 0.5, L, al * out, f * 0.25, w, 1, t); } });
      K.add(c, () => K.motes(c, a, 8, { k: 'aqGlint', x: o.x, y: o.y, w: h * 1.1, v: h * 1.6, sp: 0.4, life: 800, lag: 600, s: h * 0.13, c: [C[2], C[1], C[0]], sd: i * 17 }));
      // 紋: 上から落ちて、胸元に打ち込まれる
      const y = o.y + o.up - h * 0.5; if (k > -120 && q < this.end) { const u = msxCl((k + 120) / 120), z = k < 0 ? msxLp(1.7, 1, u) : 1 + 0.3 * msxDec(k, 0, 160) + 0.05 * Math.sin(q / 90) * msxPr(k, 200, 100), lift = h * 0.8 * msxEz(msxPr(k, 150, 230)); msxPic(c, 'aqAtk', o.x, y - lift - (k < 0 ? h * 1.1 * (1 - msxI3(u)) : 0), h * 0.4 * z, u * (1 - msxPr(q, 980, 170))); if (k > 0) K.burst(c, o.x, y, k, h * 0.34, C[0], C[1], 9, i * 3 + 1); if (k > 0) K.add(c, () => K.motes(c, k, 8, { k: ['aqGlint', 'dot'], x: o.x, y, v: h * 1.15, g: h * 0.45, life: 620, s: h * 0.11, c: [C[2], C[1]], sd: i * 7 + 3 })); }
    },
  },
  // 弱体(防御): 敵を包む守りの膜が見え、ひびが走り、砕け散る。割れた盾が落ちて、体が沈む
  defDown: {
    at: 270, stop: 130, end: 1140, team: false, tex: ['aqShL', 'aqShR', 'aqChip0', 'aqChip1', 'aqChip2', 'aqGlint'],
    se: [[60, 'mb-p-crack', -7], [150, 'mb-p-crack', -9], [270, 'mb-p-glass-break', -6], [280, 'bt2-b-dark', -11], [292, 'bq-low-2', -9], [560, 'mb-p-crumble', -10]],
    tone: BEAT_QUEST_AURA_TONES.dark,
    pose(p, q) { const k = q - 270, s = msxEz(msxPr(k, 0, 90)) * (1 - msxEz(msxPr(k, 620, 240))); const g = msxEz(msxPr(k, 0, 90)); return k > 0 ? { ...p, y: (p.y || 0) * (1 - g), spin: (p.spin || 0) * (1 - g), r: (p.r || 0) * (1 - g) + 0.07 * s, sx: (p.sx || 1) * (1 + 0.08 * s), sy: (p.sy || 1) * (1 - 0.12 * s), x: (p.x || 0) + Math.sin(k / 16) * 5 * msxDec(k, 0, 340) } : p; },
    // ひびの道すじ(膜の上の点。まん中から外へ)
    lines: (() => { const H = BEAT_QUEST_AURA_H; return Array.from({ length: 8 }, (_, i) => { let a = (i + 0.6 * H(i)) / 8 * Math.PI * 2, r = 0.02; const P = [[0, 0]]; while (r < 1) { r += 0.16 + 0.1 * H(i * 9 + r * 7); a += (H(i * 5 + r * 13) - 0.5) * 0.9; P.push([Math.cos(a) * Math.min(1, r), Math.sin(a) * Math.min(1, r)]); } return P; }); })(),
    back(c, o, q, V) {
      const K = beatQuestAuraKit, C = this.tone.c, k = q - 270, h = o.h; if (q < 0) return;
      if (k > 0) K.add(c, () => { const f = msxDec(k, 0, 420); msxPic(c, 'rays', o.x, o.y - h * 0.5, Math.max(V.W, V.H) * 1.3, 0.6 * f, 0.4, 1, 1, C[0]); msxPic(c, 'orb', o.x, o.y - h * 0.5, h * 2.1, (this.tone.calm ? 0.4 : 0.85) * f, 0, 1, 1, C[0]); });
      // 名残: 体から煙がのぼる
      if (k > 120 && k < 1000) for (let j = 0; j < 7; j++) { const v = msxFr(k / 820 + K.H(j)); msxPic(c, 'puff', o.x + (K.H(j * 3) - 0.5) * o.w * 1.1, o.y - h * (0.1 + 0.85 * v), h * (0.24 + 0.3 * v), 0.5 * msxEnv(v, 0, 1, 0.2, 0.5) * msxPr(k, 120, 150) * (1 - msxPr(k, 620, 240)), v * 2, 1, 1, this.tone.smoke); }
    },
    front(c, o, q, V) {
      const K = beatQuestAuraKit, H = K.H, C = this.tone.c, k = q - 270, h = o.h, X = o.x, Y = o.y - h * 0.5, rx = Math.max(o.w, h * 0.7) * 0.66, ry = h * 0.64; if (q < 0) return;
      if (k < 0 && this.tone.calm) return;
      if (k < 0) { // 膜: 当たった所から光が広がり、輪郭が見える。ひびが外へ走る
        const g = msxO3(q / 110), sh = Math.sin(q * 1.4) * 2.4 * msxPr(q, 130, 120); c.save(); c.translate(sh, 0);
        K.add(c, () => { msxPic(c, 'orb', X, Y, ry * 2.7, 0.5 * g, 0, rx / ry, 1, this.tone.film); for (const [w, a, t] of [[10, 0.7, this.tone.rim], [3, 1, this.tone.edge]]) { const P = []; for (let i = 0; i <= 28; i++) { const an = i / 28 * K.TAU; P.push([X + Math.cos(an) * rx * (0.8 + 0.2 * g), Y + Math.sin(an) * ry * (0.8 + 0.2 * g)]); } msxStrip(c, P, w, w, 'halo', a * g, a * g, t); } });
        const u = msxEz(msxPr(q, 60, 190)); for (const L of this.lines) { const n = L.length - 1, m = u * n, P = L.slice(0, Math.floor(m) + 1).map(([a, b]) => [X + a * rx, Y + b * ry]); if (m < n && P.length) { const A = L[Math.floor(m)], B = L[Math.floor(m) + 1], f = m % 1; P.push([X + msxLp(A[0], B[0], f) * rx, Y + msxLp(A[1], B[1], f) * ry]); } if (P.length > 1) { K.add(c, () => msxStrip(c, P, h * 0.1, h * 0.03, 'halo', 0.9, 0.9, C[0])); msxStrip(c, P, h * 0.035, h * 0.012, 'flat', 1, 1, '#ffffff'); } }
        c.restore(); return;
      }
      V.body(o.id, 0.85 * msxDec(k, 0, 200), this.tone.flash); V.body(o.id, 0.34 * (1 - msxPr(k, 600, 250)), this.tone.shade);
      const calm = this.tone.calm; K.burst(c, X, Y, k, h * (calm ? 0.3 : 0.6), C[0], C[1], calm ? 7 : 13, 4);
      K.motes(c, k, 26, { k: ['aqChip0', 'aqChip1', 'aqChip2'], x: X, y: Y, rx: rx * 0.95, ry: ry * 0.95, v: h * 0.95, g: h * 1.25, life: 900, s: h * 0.24, spin: 3, flip: true, sd: 3 });
      if (!calm) K.add(c, () => K.motes(c, k, 16, { k: 'aqGlint', x: X, y: Y, v: h * 1.2, g: h * 0.3, life: 560, s: h * 0.2, c: [C[2], C[1]], sd: 40 }));
      // 割れた盾: 頭の上に出て、ずれて、左右へ落ちる
      if (q < this.end) { const u = msxO3(k / 100), s = msxEz(msxPr(k, 170, 330)), f = msxI3(msxPr(k, 380, 420)), z = h * 0.46 * msxLp(1.7, 1, u), y = Math.max(Y - h * 0.62, V.eye ? (V.H * 0.15 - V.eye.ty) / V.eye.z + z * 0.5 : -1e9) /* 画面の上で切れない */, a = u * (1 - msxPr(k, 690, 160)); msxPic(c, 'aqShL', X - h * 0.05 - h * 0.16 * s, y + h * 0.9 * f, z, a, -0.32 * s - 0.5 * f); msxPic(c, 'aqShR', X + h * 0.05 + h * 0.16 * s, y + h * 0.06 * s + h * 1.05 * f, z, a, 0.36 * s + 0.6 * f); if (k > 160) K.burst(c, X, y, k - 170, h * 0.3, C[1], '#ffffff', 7, 9); }
      // 重さが下へかかる筋
      K.add(c, () => { for (let j = 0; j < 9; j++) { const v = msxFr(k / 330 + H(j)), e = msxEnv(k, 120, 820, 100, 200); msxBox(c, 'streak', X + (j / 8 - 0.5) * o.w * 1.35, o.y - h * (1.3 - 1.25 * v), h * 0.34, 5, e * msxEnv(v, 0, 1, 0.2, 0.25), Math.PI / 2, C[1]); } });
    },
  },
  // 回復(1回): 光が天から差し、足もとに花が開き、体が下から上へ満ちていく
  heal: {
    at: 380, stop: 70, end: 1200, team: true, tex: ['aqShaft', 'aqLeaf', 'aqBloom', 'aqGlint'],
    se: [[-40, 'mb-p-bell', -13], [60, 'cb-heal', -6], [380, 'mb-p-bloom', -11], [420, 'mb-p-sparkle', -2]],
    col: ['#25c46a', '#9df5a6', '#fffbd0'],
    pose(p, q, i) { const k = q - 380 - i * 40, v = msxHop(k, 0, 380), s = msxHop(k, 380, 200); return { ...p, y: (p.y || 0) - v * 15, sx: (p.sx || 1) * (1 - 0.05 * v + 0.08 * s), sy: (p.sy || 1) * (1 + 0.09 * v - 0.08 * s) }; },
    back(c, o, q, V, i) {
      const K = beatQuestAuraKit, C = this.col, a = q + 60 - i * 40, k = q - 380 - i * 40, h = o.h, out = 1 - msxPr(q, 840, 340); if (a <= 0 || out <= 0) return;
      K.add(c, () => {
        const w = msxO3(a / 170) * (1 - 0.45 * msxPr(k, 160, 400)); for (const [z, t, al] of [[1.05, C[0], 0.6], [0.34, C[2], 0.55]]) msxPic(c, 'aqShaft', o.x, o.y - h * 1.35, h * 2.9, al * out * msxCl(a / 90), 0, w * z * 0.86, 1, t);
        for (let j = 0; j < 8; j++) { const v = msxFr(a / 520 + K.H(j * 3 + i)); msxBox(c, 'streak', o.x + (K.H(j + i * 9) - 0.5) * h * 1.1, o.y - h * (2.3 - 2.2 * v), h * 0.3, 4, 0.8 * out * msxEnv(v, 0, 1, 0.2, 0.2), Math.PI / 2, C[2]); }
      });
      // 葉のらせん(奥の側)
      this.leaves(c, o, q, i, false);
    },
    leaves(c, o, q, i, near) { const K = beatQuestAuraKit, a = q - 60 - i * 40, h = o.h; if (a < 0) return; for (let j = 0; j < 9; j++) { const u = (a - j * 62) / 760; if (u <= 0 || u >= 1) continue; const an = u * 7.5 + j * 2.1, s = Math.sin(an); if ((s > 0) !== near) continue; msxPic(c, 'aqLeaf', o.x + Math.cos(an) * h * (0.62 - 0.16 * u), o.y - h * (0.02 + 1.3 * u) + s * h * 0.1, h * 0.25 * (0.75 + 0.25 * s), msxEnv(u, 0, 1, 0.12, 0.3), an * 0.6 + j, 0.35 + 0.65 * Math.abs(Math.cos(an * 1.3)), 1); } },
    front(c, o, q, V, i) {
      const K = beatQuestAuraKit, C = this.col, a = q - 40 - i * 40, k = q - 380 - i * 40, h = o.h; if (a <= 0) return;
      // 体が下から満ちる: 満ちた所は淡く光り、境い目に明るい線が走る
      const u = msxEz(a / 340), D = 0.36, y1 = 1 - u * (1 + D), e = 0.3 * (1 - msxPr(k, 60, 420)), N = 18, step = (w, t) => { for (let j = 0; j < N; j++) { const p = y1 + D * j / N, r = p + D / N; if (r > 0 && p < 1) V.body(o.id, w((j + 0.5) / N), `!${t}`, [Math.max(0, p), Math.min(1, r)]); } }; /* 境い目は細かく分けて、少しずつ濃くする(1本の線で切ると、顔の上に横一直線の切れ目が出る) */
      if (a < 1000) { step((v) => e * v * v * (3 - 2 * v), '#8dffb4'); if (y1 + D < 1) V.body(o.id, e, '!#8dffb4', [Math.max(0, y1 + D), 1]); } V.body(o.id, 0.55 * msxDec(k, 0, 240), '!#e2ffd8'); K.add(c, () => { if (u < 1) step((v) => 0.5 * Math.sin(v * Math.PI) ** 2, C[1]); });
      this.leaves(c, o, q, i, true);
      if (k > 0) { K.burst(c, o.x, o.y + o.up - h * 0.5, k, h * 0.36, C[0], C[1], 9, i * 5); K.add(c, () => K.motes(c, k, 10, { k: ['aqGlint', 'dot'], x: o.x, y: o.y - h * 0.4, w: h * 0.8, v: h * 1.15, sp: 1.5, g: -h * 0.25, life: 850, lag: 160, s: h * 0.17, c: [C[2], C[1]], sd: i * 13 })); }
    },
    // 足もとの花(平たい物は、ground がつぶして置く)
    ground(c, o, q, i) { const K = beatQuestAuraKit, C = this.col, a = q - i * 40, k = q - 380 - i * 40, h = o.h, out = 1 - msxPr(q, 840, 340); if (a <= 0 || out <= 0) return; K.add(c, () => { msxPic(c, 'orb', 0, 0, h * 2.5, 0.4 * out * msxCl(a / 120), 0, 1, 1, C[0]); msxPic(c, 'aqBloom', 0, 0, h * (0.7 + 0.7 * msxO3(a / 260) + 0.7 * msxO3(k / 180)), out * msxCl(a / 120) * (0.8 - 0.3 * msxPr(k, 200, 300)), a / 1700, 1, 1, C[1]); for (let j = 0; j < 3; j++) { const u = (a - j * 190) / 640; if (u > 0 && u < 1) msxPic(c, 'ring', 0, 0, h * (0.5 + 2.4 * msxO3(u)), 0.8 * (1 - u), 0, 1, 1, C[2]); } }); },
  },
  // ひるませる: 敵が次の技の力をためている → 重い一撃で玉にひびが入り、砕けて散る → 敵がよろめく
  stagger: {
    at: 0, stop: 0, crack: 120, dimFrom: -620, end: 1240, team: false, tex: ['aqOmen', 'aqGlint', 'star'],
    se: [[-560, 'mb-p-charge-e', -12], [10, 'mb-p-crack', -7], [120, 'mb-p-crash', -11], [124, 'mb-p-gong', -9], [142, 'bq-low-3', -9], [420, 'mb-p-birds', -13]],
    col: ['#ff8a00', '#ffd23a', '#fffbe0'],
    ball: (o, V) => ({ x: o.x - (V.lag ? 0 : (V.sd[0] === 'A' ? 1 : -1) * Math.max(o.w * 0.42, o.h * 0.3)) /* 攻め手がまだ横にいる技は、敵の体のまん中に */, y: o.y + o.up - o.h * 0.56 }),
    pose(p, q) { const k = q - 120; if (k < 0) return p; const e = msxDec(k, 0, 1100), s = Math.sin(k / 105) * e; return { ...p, x: (p.x || 0) + s * 24 + 14 * msxDec(k, 0, 300), r: (p.r || 0) * 0.5 + s * 0.24, sx: (p.sx || 1) * (1 + 0.05 * Math.abs(s)), sy: (p.sy || 1) * (1 - 0.07 * Math.abs(s)) }; },
    back(c, o, q, V) {
      const K = beatQuestAuraKit, k = q - 120, h = o.h; if (k > 0) K.add(c, () => { const f = msxDec(k, 0, 460); msxPic(c, 'orb', o.x, o.y - h * 0.55, h * 2, 0.8 * f, 0, 1, 1, this.col[0]); });
      if (q < 0) { const u = msxPr(q, -620, 420), b = this.ball(o, V); K.add(c, () => msxPic(c, 'orb', b.x, b.y, h * 1.7 * u, 0.7 * u, 0, 1, 1, '#c8102a')); V.body(o.id, 0.0, ''); }
    },
    front(c, o, q, V) {
      const K = beatQuestAuraKit, H = K.H, C = this.col, k = q - 120, h = o.h, b = this.ball(o, V);
      if (q < 0) { // ためている玉
        const u = msxPr(q, -620, 460); if (u <= 0) return; const z = h * 0.6 * msxBk(u) * (1 + 0.05 * Math.sin(q / 26)); K.gather(c, b.x, b.y, h * 1.05, msxFr((q + 620) / 420), 14, '#ff4a2a', Math.floor((q + 620) / 420)); msxPic(c, 'aqOmen', b.x, b.y, z, Math.min(1, u * 2), q / 260); K.add(c, () => V.body(o.id, 0.22 * u * (0.7 + 0.3 * Math.sin(q / 40)), '!#ff2a1a')); return;
      }
      if (k < 0) { // 止まって、玉にひびが入る
        const s = Math.sin(q * 2.1) * 4, u = msxO3(q / 90); msxPic(c, 'aqOmen', b.x + s, b.y, h * 0.62, 1, 0.4); for (let i = 0; i < 7; i++) { const a = (i + 0.5 * H(i)) / 7 * K.TAU, r = h * 0.3 * u * (0.8 + 0.4 * H(i * 3)), m = a + (H(i * 7) - 0.5) * 0.8; const P = [[b.x + s, b.y], [b.x + s + Math.cos(m) * r * 0.55, b.y + Math.sin(m) * r * 0.55], [b.x + s + Math.cos(a) * r, b.y + Math.sin(a) * r]]; K.add(c, () => msxStrip(c, P, h * 0.13, h * 0.03, 'halo', 1, 1, C[1])); msxStrip(c, P, h * 0.035, h * 0.012, 'flat', 1, 1); } return;
      }
      K.burst(c, b.x, b.y, k, h * 0.66, C[0], C[1], 15, 6); V.body(o.id, 0.8 * msxDec(k, 0, 170), '!#fff6d8');
      // 鐘を打ったように、輪が体を通りぬける
      K.add(c, () => { for (let i = 0; i < 2; i++) { const u = (k - i * 110) / 400; if (u > 0 && u < 1) for (const [w, t, a] of [[1, C[0], 0.9], [0.9, C[2], 0.6]]) msxPic(c, 'ring', b.x + (o.x - b.x) * msxO3(u) * 1.6, o.y - h * 0.55, h * (0.6 + 1.5 * msxO3(u)) * w, a * (1 - u), 0, 0.42, 1, t); } });
      K.motes(c, k, 15, { k: ['stone0', 'stone1', 'stone2'], x: b.x, y: b.y, v: h * 1.3, g: h * 1.05, life: 820, s: h * 0.17, spin: 3, c: ['#d8203a', '#ff6a3a', '#7a0a2a'], sd: 8 });
      K.add(c, () => K.motes(c, k, 12, { k: ['dot', 'aqGlint'], x: b.x, y: b.y, v: h * 1.6, g: h * 0.5, life: 640, s: h * 0.12, c: [C[1], '#ff5a2a', C[2]], sd: 21 }));
      for (let j = 0; j < 5; j++) { const u = (k - 160 - j * 50) / 620; if (u > 0 && u < 1) msxPic(c, 'puff', b.x + (H(j) - 0.5) * h * 0.6, b.y - h * 0.7 * u, h * (0.26 + 0.34 * u), 0.62 * (1 - u) * msxCl(u * 6), u * 2, 1, 1, '#54303a'); }
      // 目を回す星
      const e = msxEnv(k, 200, 1100, 140, 200); if (e > 0) for (let i = 0; i < 5; i++) { const an = k / 150 + i * K.TAU / 5, s = Math.sin(an); msxPic(c, 'star', o.x + Math.cos(an) * h * 0.4, o.y + o.up - h * 1.02 + s * h * 0.1, h * (0.19 + 0.05 * s), e, an * 0.5); }
    },
  },
};
// 平たい物を地面に置く
const beatQuestAuraGround = (c, o, f) => { c.save(); c.translate(o.x, o.y + 3); c.scale(1, 0.32); f(); c.restore(); };
const BEAT_QUEST_AURA_WIND = 640; // 武器の技は毎ターン見るので、構えを短くする(1手を2秒までに収める)
// 記録の fx から、見え方がある物を2つまで選ぶ。{ ids, team 味方へ向くか } / 無ければ null
const beatQuestAuraPick = (fx) => { const ids = (Array.isArray(fx) ? fx : []).filter((k) => Object.hasOwn(BEAT_QUEST_AURA_KINDS, k)).slice(0, 2); return ids.length ? { ids, team: !!BEAT_QUEST_AURA_KINDS[ids[0]].team } : null; };
// 舞台へ渡す物を作る。list = 重ねる効果の名前(記録 last.fx のうち、見え方がある物)
//   short = 決まる瞬間だけ(技の演出「短く」)。決まる少し前から始め、名残を早く切る
const BEAT_QUEST_AURA_SHORT = Object.freeze({ wind: 170, pre: 70, tail: 430 });
//   risen = 起き上がった子の舞台の名前('A0' など)
const beatQuestAuraOf = (list, short = false, risen = '', hue = '', lag = 0, trail = null) => { /* lag … 技の見せ場が落ち着くまで、効果を遅らせるms・trail … 振り付けが自分で描く体が、いまどこにいるか (S, 時刻) → { x, y 足もと, w 横の半分, h 高さ } */
  const got = beatQuestAuraPick(list); if (!got) return null; const ids = got.ids; beatQuestAuraTex();
  const tone = BEAT_QUEST_AURA_TONES[hue], L = ids.map((id) => ({ id, K: tone && BEAT_QUEST_AURA_KINDS[id].tone ? { ...BEAT_QUEST_AURA_KINDS[id], tone } : BEAT_QUEST_AURA_KINDS[id] })), K = beatQuestAuraKit, lead = L[0].K, peak = lead.crack || lead.at, skip = short ? Math.max(0, peak - BEAT_QUEST_AURA_SHORT.pre) : 0, last = Math.max(...L.map(({ K: X }) => X.end + X.stop)), cut = short ? Math.min(last, peak + lead.stop + ((lag && beatQuestFxLen() !== 'short' && lead.tail) || BEAT_QUEST_AURA_SHORT.tail)) /* tail … 武器の技(短い版)でも、終わりまで見せたい効果だけ。遊ぶ人が「短く」を選んだ時は使わない */ : last, view = (V) => { if (!short && !lag) return V; let q = V.q < 0 && !lag ? V.q : V.q + skip - lag; if (lag && q < 0) q *= 2.4; /* 遅らせる技は、当てている間に効果の溜めを見せない(溜めを縮めて、最後の当たりの後に入れる) */ return Object.assign(Object.create(V), { q, lag, at: V.at, body: V.body }); }, who = (X, V) => (X.who ? X.who(V, risen) : X.team ? [V.sd, ...V.mates] : [V.od]), qOf = (X, V) => (X.stop ? K.hold(V.q, X.at, X.stop) : V.q);
  // 味方へかける効果の字の [出る時, 出ている長さ]。武器の技(短い版)は、場面が消え始める 0.5秒前には出しておく(決まる瞬間を待つと 0.2秒ほどしか読めない)。場面の長さと音は変えない
  const wordOn = (X) => (X.crack || X.at) + X.stop + 60, early = short && lag && lead.team ? Math.max(0, Math.max(...L.filter(({ K: X }) => X.team).map(({ K: X }) => wordOn(X))) - (cut - 170 - 540)) : 0 /* 2つの字は、時間差のまま一緒に早める */, wordAt = (X) => { const up = X.team ? early : 0; return [wordOn(X) - up, X.end - X.at - 60 + up]; };
  const each = (c, V, f) => { if (!V.hit) return; for (const { id, K: X } of L) { const q = qOf(X, V); if (q > X.end) continue; who(X, V).forEach((m, i) => f(X, { ...V.at(m), id: m }, q, i, id)); } };
  return {
    // 効果の音 [当たりからの ms, 音, dB]
    se: L.flatMap(({ K: X }) => (X.se || []).filter(([t]) => !short || t >= skip).map(([t, n, db]) => [t - skip + lag + (X.stop && t > X.at ? X.stop * 0.9 : 0), `audio/se-${n}.mp3`, db])),
    ids, team: lead.team, end: cut - skip + lag, tex: [...new Set(L.flatMap(({ id, K: X }) => [...X.tex, beatQuestAuraWord(id)]).filter((k) => MSX_FX_TEX[k]))],
    // 味方へかける技は、当たりのすぐ後に味方へ寄る。決まる瞬間に、もう一度押して揺らす
    cam(cm, V0) {
      const V = view(V0); if (!V.hit || V.fin || (lag && V0.q < 0) /* 遅らせる技は、当てる前に味方へ寄らない(敵が画面の外へ出る) */) return; const p = cm.p, q = V.q, X = lead, k = q - (X.crack || X.at), out = 1 - msxEz(msxPr(q, X.end - 260, 260));
      if (X.team) { const A = [V.sd, ...V.mates].map((m) => V.at(m)), x = A.reduce((s, o) => s + o.x, 0) / A.length, u = msxEz(msxPr(q, -140, 300)) * out, wide = V.W > V.H, z = (wide ? 1 : X.near || 1.16) + (wide ? 0.05 : 0.1) * msxO3(k / 70) * (1 - msxEz(msxPr(k, 160, 400))); p[0] = msxLp(p[0], z, u); p[1] = msxLp(p[1], wide ? V.W / 2 : x + 14, u); p[2] = msxLp(p[2], wide ? V.H * (1 - 0.34 / z) /* 横: 3体と敵の全身と、場のいちばん下までを写す。味方の足の下に、字を置く地面を残す(寄ると足と敵が切れて、字が体や顔に乗る) */ : V.G - A[0].h * 0.75, u); }
      else { const o = V.at(V.od), u = msxEz(msxPr(q, 0, 140)) * out, z = 1.16 + 0.13 * msxO3(k / 60) * (1 - msxEz(msxPr(k, 180, 400))); let zz = z, x = o.x - 10; if (lag) { /* 武器を持って横に立っている攻め手も、半分で切らずに全部入れる */ const a = V.at(V.sd), s = Math.sign(o.x - a.x) || 1, e = [a.x - s * a.w * 0.75, o.x + s * o.w * 0.55], lo = Math.min(...e), hi = Math.max(...e); zz = Math.max(1, Math.min(z, V.W / (hi - lo))); const w = V.W / 2 / zz; x = hi - lo > w * 2 ? (lo + hi) / 2 : Math.max(hi - w, Math.min(lo + w, x)); } p[0] = msxLp(p[0], zz, u); p[1] = msxLp(p[1], x, u); p[2] = msxLp(p[2], V.G - o.h * 0.6, u); }
      if (X.team && lag && trail && V.show) { /* 決めた子が元の場所へ戻り切るまで、カメラが先に味方の側へ行って、その子を端で切らない */ const S = V.show.S, b = trail(S, V.show.at(V.t)), e = b ? msxEz(msxPr(V0.q, lag - 495, 180)) : 0; if (e > 0) { const top = Math.max(...[0, 60, 120, 170].map((n) => { const v = trail(S, V.show.at(V.t + n)); return V.G - v.y + v.h; })) /* 少し先まで見て、跳ね上がる前から引き始める */, z = Math.min(p[0], Math.max(V.W > V.H ? 0.5 : 1 /* 縦は背景の外が見えるので、1倍より引かない */, (V.G - V.H * 0.12) / Math.max(1, top))), w = V.W / 2 / z, r = Math.min(b.w, w * 0.8); p[0] = msxLp(p[0], z, e); p[1] = msxLp(p[1], Math.max(b.x + r - w, Math.min(b.x - r + w, p[1])), e); } }
      cm.sh = Math.max(X.team ? cm.sh * 0.5 : cm.sh, (X.shake || (X.team ? 9 : 15)) * msxDec(k, 0, 300));
    },
    // 効果を遅らせる技(lag)は、当てる間は後ろの仲間を消して、だれの技かをはっきり見せる。味方へ寄る時に戻す
    mate: (V0) => (lag && lead.team && V0.hit && !V0.fin ? Math.max(1 - msxPr(V0.q, -420, 160), msxEz(msxPr(V0.q, Math.max(60, lag - skip - 160), 220))) : 1),
    // 足もとが光っている間は、影を薄くする(炎の技では、火の照り返しの上に影がにごって見えるので、技の始めから)
    shade: (V0, V = view(V0)) => (tone && V.hit ? 1 - 0.85 * msxEnv(V0.q, -500, lag + 900, 300, 300) : V.hit && lead.team ? 1 - 0.8 * msxEnv(V.q, 0, lead.end, 160, 380) : 1),
    // 光が映えるよう、効果の間だけ場を少し暗くする(白く光らせない)
    dim: (V0, V = view(V0)) => (V.hit && !V.fin ? (lead.dimBy || 0.44) * msxEnv(V.q, lead.dimFrom || -120, lead.end + lead.stop, 200, 320) : 0),
    pose(id, p, V0) { const V = view(V0); if (!V.hit) return p; let r = p; for (const { K: X } of L) { const i = who(X, V).indexOf(id), q = qOf(X, V); if (i >= 0 && X.pose && q > -700 && q < X.end) r = X.pose(r, q, i, V); } return r; },
    back(c, V0) { const V = view(V0); each(c, V, (X, o, q, i) => { if (X.ground) beatQuestAuraGround(c, o, () => X.ground(c, o, q, i)); X.back(c, o, q, V, i); }); },
    // 後ろの仲間の体の光だけを、その子を描いたすぐ後に塗る。全員を描いた後に塗ると、手前の子の体の上に、後ろの子の形の光が縦の切れ目になって出る
    glow(c, id, V0) {
      const V = view(V0); if (!V.hit || !lead.team) return; const still = () => {}, hush = new Proxy({ a: 1, tint: 0 }, { get: (o, k) => (k === 'add' ? c.add : k in o ? o[k] : typeof c[k] === 'function' ? (k === 'has' ? c.has.bind(c) : still) : c[k]), set: (o, k, v) => { if (k === 'add') c.add = v; else o[k] = v; return true; } }), add = c.add;
      each(hush, V, (X, o, q, i) => { if (o.id === id) X.front(hush, o, q, V, i); }); c.add = add;
    },
    front(c, V0) {
      const V = view(V0);
      const far = Object.assign(Object.create(V), { body: () => {} }); /* V は view が Object.create で作るので、{ ...V } だと撃つ子(sd)や地面(G)が抜ける */ each(c, V, (X, o, q, i) => X.front(c, o, q, V.mates.includes(o.id) ? far : V, i)); // 後ろの仲間の体の光は、下の glow が先に塗っている
      // 横で味方へかける効果の字: 3体の足の下の地面に、1行で並べる(顔・武器・当たる所にかけない)。並ぶ場所は動きの前の立ち位置で決め、跳んでも動かさない
      const row = V.W > V.H && lead.team ? L.filter(({ id, K: X }) => X.team && MSX_FX_TEX[`aqW${id}`]) : [], rh = Math.min(42, (V.H - V.G) * 0.9) /* 足もとから画面の下までに収まる高さ */, wide = (id) => rh * MSX_FX_TEX[`aqW${id}`][0] / MSX_FX_TEX[`aqW${id}`][1], all = row.reduce((s, { id }) => s + wide(id), 0);
      if (row.length) { const T = [V.sd, ...V.mates].map((m) => V.at(m)), see = K.seen(V.W, V.H, V.eye, 8, -5), mid = T.reduce((s, o) => s + o.x - (o.p.x || 0), 0) / T.length; let x = Math.max(see[0], Math.min(see[1] - all, mid - all / 2)); for (const { id, K: X } of row) { const w = wide(id), [t9, n9] = wordAt(X); K.word(c, id, x + w / 2, V.G + rh * 0.62, rh, V.q - t9, n9, see, { from: 1.25, up: 0 }); x += w; } }
      L.forEach(({ id, K: X }, n) => { if (row.some((r) => r.id === id)) return; const [t9, n9] = wordAt(X), q = V.q - t9, T = who(X, V).map((m) => V.at(m)), x = X.team ? T.reduce((s, o) => s + o.x, 0) / T.length : T[0].x, y = X.team ? V.G + T[0].h * 0.24 : V.G + Math.min(26, T[0].h * 0.2); K.word(c, id, x, y + n * 30, Math.min(44, T[0].h * 0.34), q, n9, K.seen(V.W, V.H, V.eye, 8, (L.length - 1 - n) * 30)); });
    },
  };
};
// 味方へかける技の立ち位置: 左に3体(かけた子が手前)・右の奥に敵
const beatQuestAuraPlace = (W, H, g, boss, textTop = 96) => {
  // 助ける技は敵まで飛んでいかない。縦では手前に出す1体と、奥の2体の間に高さの差を付ける。
  // 横幅にはしっぽと左右の空きも含め、敵との間には扇や舌を広げる場所を残す。
  if (g.help && W <= H) {
    const size = (v, w, h) => Math.min(H * h, W * w * v.h / v.w, W * 0.28);
    const G = Math.min(Math.round(H * 0.72), H - 154), up = Math.min(H * 0.10, W * 0.18);
    const hA = g.spin ? Math.min(size(g.A, 0.25, 0.20), W * 0.23) : size(g.A, 0.25, 0.20), hB = Math.min(H * 0.30, W * 0.36 * g.B.h / g.B.w) * (boss ? 1 : 0.86);
    const back = g.cover ? Math.max(up * 1.40, hA * 1.55) : up * 1.40; // そり返した舌やふくらんだ体の上に、奥の仲間の顔を残す
    const all = g.M.map((v, i) => {
      // 空中で回る時は、両手を広げた高さよりも奥へ。仲間の足が鈴や笛に乗らないようにする。
      const h = Math.min(size(v, 0.22, 0.17) * (i ? 0.90 : 0.94), g.spin ? W * 0.20 : Infinity);
      const y = g.spin ? -hA * (i ? 1.64 : 1.54) : -(i ? back : up);
      return { id: `A${i + 1}`, x: W * (i ? 0.44 : 0.136), y, h, w: h * v.w / v.h, at: 90 * (i + 1), calm: true };
    }).reverse();
    // 上下に切り欠きがある時も、敵のライフと味方の頭の間に効果名1～2行ぶんを残す。
    const high = Math.max(hA * (g.spin ? 1.97 : 1.36), ...all.map((m) => 1.36 * m.h - m.y));
    const z = Math.max(0.5, Math.min(1, (G - textTop - (g.cover ? 32 : 58)) / high));
    for (const m of all) { m.h *= z; m.w *= z; m.y *= z; }
    return { A: W * 0.28, B: W * 0.985 - hB * g.B.w / g.B.h / 2, hA: hA * z, hB, c: W / 2, G, all };
  }
  const land = W > H, G = Math.min(Math.round(H * (land ? 0.88 : 0.72)), g.help && !(land && g.foot) ? H - 62 : H), wide = (v, h) => h * v.w / v.h, box = W * (land ? 0.17 : 0.3), tall = H * (land ? 0.42 : 0.21), size = (v) => Math.min(tall, box * v.h / v.w), hA = size(g.A), hB = Math.min(H * (land ? 0.6 : 0.3), W * (land ? 0.3 : 0.42) * g.B.h / g.B.w) * (boss ? 1 : 0.86);
  // 横でかばう時は2体とも左に寄せる。飛び出す前も後も、奥の仲間が体の真後ろに隠れないようにする。
  if (g.cover && land) {
    return { A: W * 0.33, B: W * 0.99 - wide(g.B, hB) / 2, hA: Math.min(hA, W * 0.20), hB, c: W / 2, G,
      all: g.M.map((v, i) => ({ id: `A${i + 1}`, x: W * (i ? 0.225 : 0.107), y: -H * (i ? 0.33 : 0.11), h: size(v) * (i ? 0.76 : 0.88), at: 90 * (i + 1), calm: true })).reverse() };
  }
  // 助ける時は最初から全員が写る。手や武器が顔を横切らないよう奥の2体を広げる。
  // 桜もちの宴は背の8割まで跳ぶ。地上で回る桜の花守りも同じ大きさで、扇を仲間の顔より低く持つ。
  if (g.help) {
    return { A: W * 0.28, B: W * 0.99 - wide(g.B, hB) / 2, hA: g.spin || g.fan ? Math.min(hA, (G - 56) / 1.8) : hA, hB, c: W / 2, G,
      all: g.M.map((v, i) => ({ id: `A${i + 1}`, x: W * (i ? 0.50 : 0.10), y: -H * (i ? 0.225 : 0.15), h: size(v) * (i ? 0.80 : 0.85), at: 90 * (i + 1), calm: true })).reverse() };
  }
  const x0 = W * (land ? 0.27 : 0.33), dx = W * (land ? 0.13 : 0.2), up = H * (land ? 0.12 : 0.055);
  return { A: x0, B: W - wide(g.B, hB) / 2 - W * 0.01, hA, hB, c: W / 2, G, all: g.M.map((v, i) => ({ id: `A${i + 1}`, x: x0 + (i ? dx : -dx), y: -up * (i ? 1.5 : 1), h: size(v) * (i ? 0.88 : 0.93), at: 90 * (i + 1), calm: true })).reverse() };
};
// 技の演出「なし」: 戦いの画面の上に、だれの・何の技で・いくつ・何が起きたかを、札1枚で0.9秒だけ出す。押すとすぐ進む(拡大や点滅は使わない)
const BEAT_QUEST_PLAIN_MS = 900;
const BeatQuestPlainHit = ({ b, onDone }) => {
  const last = b.log[b.log.length - 1], done = React.useRef(false), hold = useBeatQuestGuideHold(b, last, true), leave = () => { if (!done.current) { done.current = true; onDone(); } }, end = () => { if (!done.current && !hold.stop(leave)) leave(); };
  React.useEffect(() => { const foe = last.k === 'foe', hit = last.v > 0; if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function' && hit) Audio_.fgPlaySeFile(foe ? 'audio/se-bq-foe-hit-1.mp3' : last.k === 'heal' ? 'audio/se-cb-heal.mp3' : 'audio/se-bq-low-1.mp3', { db: -8, now: true }); const t = setTimeout(end, BEAT_QUEST_PLAIN_MS); return () => clearTimeout(t); }, []);
  const ally = last.k !== 'foe', m = ally ? b.members[last.i] : null, who = ally ? (m ? m.name || beatQuestMonName(m.sp) : '') : b.foe.name, aim = !ally && last.target !== 'all' && b.members[last.aim] ? b.members[last.aim] : null;
  const words = (last.fx || []).map((id) => (/^wa:/.test(String(last.id || '')) && BEAT_QUEST_AURA_WORDS[id] ? BEAT_QUEST_AURA_WORDS[id][0] : (BEAT_QUEST_TECH_FX[id] || {}).name)).filter(Boolean), ko = beatQuestSceneKo(b, last), v = Number(last.k === 'ally' ? beatQuestSplitOf(b, last).fin : last.v) || 0;
  return (
    <div data-bq-plain={last.k} className="absolute inset-0 flex flex-col items-center justify-center px-4" style={{ zIndex: 58, background: 'rgba(8,6,20,.45)' }} onPointerDown={end}>
      <div className="w-full max-w-[340px] rounded-lg border-2 px-4 py-3 text-center" style={{ background: 'rgba(16,20,34,.96)', borderColor: ally ? '#e0b75a' : '#c9564a', color: '#fff' }}>
        <p className="text-[14px] font-black leading-tight">{who}の<wbr />「{last.tech}」</p>
        {aim && beatQuestHurtOf(last, last.aim) <= 0 ? <p className="mt-1 text-[12px] font-bold text-slate-300">{aim.name || beatQuestMonName(aim.sp)}へ</p> : null}
        {!last.help && (last.k !== 'heal' || v > 0) ? <p className="mt-1 text-[40px] font-black leading-none" style={{ color: last.k === 'heal' ? '#9df5a6' : ally ? '#fff3c4' : '#ffb0a4' }}>{v > 0 ? `${last.k === 'heal' ? '+' : ally ? '' : '−'}${v.toLocaleString()}` : 'ノーダメージ'}</p> : null}
        {last.crit && v > 0 ? <p className="mt-1 text-[13px] font-black" data-beat-quest-crit={last.superCrit ? 'super' : 'crit'} style={{ color: '#ffd23a' }}>{last.superCrit ? 'スーパークリティカル' : 'クリティカル'}</p> : null}
        {beatQuestGreatGuardOn(b, last) ? <p className="mt-1 text-[15px] font-black" data-beat-quest-great-guard style={{ color: '#ffd84a' }}>GREAT GUARD!</p> : null}
        <BeatQuestLifeLines b={b} last={last} />
        {beatQuestFallPlan(b, last) ? <p className="mt-2 text-[17px] font-black" style={{ color: '#ffb0a4' }}>{beatQuestFallText(b, beatQuestFallPlan(b, last))}</p> : null}
        {words.length ? <p className="mt-2 text-[15px] font-black leading-tight" style={{ color: '#9fd8ff' }}>{words.join('・')}</p> : null}
        {ko ? <p className="mt-2 text-[22px] font-black" style={{ color: '#ffe25c' }}>{b.run && b.run.nextPhase ? '復活!' : '撃破!'}</p> : null}
      </div>
    </div>
  );
};
