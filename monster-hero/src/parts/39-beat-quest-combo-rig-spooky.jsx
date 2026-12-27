// ── スプーキーの切り分け(合体技の場面で共通) ── 使い方は 39-beat-quest-combo-rig-float.jsx。使う組: d17 ほか、スプーキーのいる組
beatQuestFloatForms.Spooky = Object.freeze({
  w: 861, mid: 465, edge: 0.55, thick: 60, inside: false, soft: 3, top: 505, cut: 590, tailY: 930, shade: 440, dim: 0.62, hatEnd: 423,
  head: 'M296 328C336 304 400 299 465 299C540 299 596 300 628 308C652 332 669 380 669 425C666 500 590 541 465 541C340 541 261 500 259 425C257 385 272 348 296 328Z', bald: 'M259 425C257 296 336 214 465 214C594 214 669 296 669 425C666 500 590 541 465 541C340 541 261 500 259 425Z',
  hole: [466, 350, 200, 46, -0.07], brim: [472, 345, 466, 66], rims: [[0.92, 0.9, 'mid'], [0.8, 0.8, 'under']], eyes: [[358, 406, 58, 51], [565, 392, 57, 53]], lips: [466, 478, 60], maw: ['#3c1608', '#e8ffe9'], lid: '#fff3c8',
  // 帽子の下: かぼちゃのへたと、すじ
  stem: (x, rgb) => { x.fillStyle = '#5f7a34'; x.strokeStyle = '#33461c'; x.beginPath(); x.moveTo(436, 226); x.quadraticCurveTo(456, 190, 440, 178); x.lineTo(486, 172); x.quadraticCurveTo(482, 200, 502, 226); x.closePath(); x.fill(); x.stroke(); },
  ribs: (x, rgb, T) => { x.strokeStyle = rgb(T.face, 0.66); x.lineWidth = 4; for (const [a, b, c] of [[448, 372, 322], [462, 440, 436], [476, 520, 512], [490, 580, 604]]) { x.beginPath(); x.moveTo(a, 220); x.quadraticCurveTo(b, 270, c, 424); x.stroke(); } },
  torso: 'M330 740C290 756 280 800 290 830C304 876 340 896 366 902C372 960 420 1021 540 1021C574 1021 590 1018 592 1013L592 876C588 874 580 868 578 856C600 810 604 780 594 752Z',
  tailCut: [[540, 872], [584, 868], [650, 811], [1024, 811], [1024, 1024], [540, 1024]], gone: [[243, 711, 101, 94], [691, 710, 101, 95]],
  under: 'M262 590L330 560L342 742L322 744L300 690ZM600 560L682 590L640 690L602 742L590 740Z',
  fill: [[0, 'low'], [1, 'low']], L: [243, 711, 87, 81], R: [691, 710, 87, 82], shoulder: [[316, 590], [612, 588]],
  tone: { face: [470, 518, [196, 104, 40]], line: [320, 440, [150, 74, 28]], arm: [345, 720, [18, 150, 140]], low: [470, 900, [160, 244, 204]], mitt: [240, 660, [246, 246, 242]], brim: [30, 392, [8, 96, 88]], mid: [72, 388, [14, 150, 140]], under: [170, 380, [22, 178, 164]] },
});
// ── スプーキーを、画面より大きく見せる時の物(使う組: d59) ──
// beatQuestSpookyBig … 大きく出してもぼやけないよう、染めていない時は元の絵(770×916)から、夜の色を付ける。stage.sheets に 'sc:spookyBig' / stage.make で ...beatQuestSpookyBig(Q, 組の中の番号) → 絵の名前は 'Spooky-big'(float の skin: 'big')
const beatQuestSpookyBig = (Q, at) => {
  const o = Q.team[at].art, dyed = Q.team[at].dyed;
  const from = () => { const raw = dyed ? null : Q.sheet('sc:spookyBig'); return raw ? { im: raw, r: [0, 0, raw.naturalWidth, raw.naturalHeight] } : o; };
  const night = (im) => { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, s = w / 720; return Q.make(w, h, (x) => { x.drawImage(im, 0, 0); x.globalCompositeOperation = 'multiply'; x.fillStyle = '#a3afe0'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0);
    // 下からの、緑の光のふち
    const rim = Q.make(w, h, (q) => { q.drawImage(im, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = '#8dffc4'; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'destination-out'; for (const [dx, dy] of [[0, -7], [1.5, -6], [-1.5, -6]]) q.drawImage(im, dx * s, dy * s); }); x.globalCompositeOperation = 'source-atop'; x.drawImage(rim, 0, 0); }); };
  return { 'Spooky-big': () => { const b = from(); return beatQuestFloatArt({ ...Q, team: { [at]: { art: b } }, skin: () => night(b.im) }, at, 'Spooky', ['big'])['Spooky-big'](); } };
};
// 握ったこぶしと、ひだのある袖口。指は右を向く。元の手は指の無い丸なので、色と影の付け方だけ合わせて描く。座標は 640×480(こぶしのまん中 370, 240・指の先 590・手首 150, 250)
const beatQuestSpookyFist = (Q) => () => {
  const P = (Q.tex('Spooky-big') || {}).P; if (!P) return null;
  const c = (a, m = 1, al = 1) => P.rgb(a, m, al), W = P.T.mitt, A = P.T.arm, INK = 'rgba(38,36,78,.95)', lo = W.map((v, i) => v * [0.62, 0.64, 0.78][i]), hi = W.map((v) => Math.min(255, v * 1.24));
  return Q.make(960, 720, (x) => { x.scale(1.5, 1.5); x.lineJoin = 'round'; x.lineCap = 'round';
    const paint = (d, base, sh, li, w = 7) => { const p = new Path2D(d); x.fillStyle = base; x.fill(p); x.save(); x.clip(p); if (sh) { x.fillStyle = c(lo, 1, 0.9); x.fill(new Path2D(sh)); } if (li) { x.fillStyle = c(hi, 1.05, 0.9); x.fill(new Path2D(li)); } x.restore(); x.strokeStyle = INK; x.lineWidth = w - 1; x.stroke(p); };
    // 袖口: ギザギザのひだ(奥 → 手前)
    const cuff = (d, m, folds) => { const p = new Path2D(d); x.fillStyle = c(A, m); x.fill(p); x.save(); x.clip(p); for (const [f, k] of folds) { x.fillStyle = c(A, k); x.fill(new Path2D(f)); } x.restore(); x.strokeStyle = INK; x.lineWidth = 7; x.stroke(p); };
    cuff('M60 120L190 44L176 108L232 128L206 190L246 250L206 312L232 372L176 392L190 452L60 376Z', 0.62, []);
    // 手の甲
    paint('M168 160C210 112 280 74 372 66C470 58 560 84 588 130L588 380C560 424 470 440 380 432C290 424 210 392 168 340C150 300 150 200 168 160Z', c(W, 1.1), 'M150 330C250 392 420 400 640 330L640 480L150 480Z', 'M200 156C260 104 360 80 470 84L460 104C360 104 280 128 226 176Z');
    // 4本の指: 右の先が、げんこつの面
    for (const [y, h, x0, x1] of [[388, 78, 332, 566], [312, 88, 316, 592], [226, 92, 312, 602], [136, 92, 326, 588]]) { const r = h / 2, t = y - r, b = y + r; paint(`M${x0 + r} ${t}L${x1 - r * 0.9} ${t}C${x1 + 4} ${t} ${x1 + 6} ${b} ${x1 - r * 0.9} ${b}L${x0 + r} ${b}C${x0 - 6} ${b} ${x0 - 6} ${t} ${x0 + r} ${t}Z`, c(W, 1.13), `M${x0 - 10} ${y + r * 0.34}C${x0 + 80} ${y + r * 0.62} ${x1 - 60} ${y + r * 0.6} ${x1 + 10} ${y + r * 0.02}L${x1 + 10} ${b + 6}L${x0 - 10} ${b + 6}Z`, `M${x0 + r} ${t + h * 0.12}L${x1 - r} ${t + h * 0.12}C${x1 - 14} ${t + h * 0.14} ${x1 - 8} ${t + h * 0.36} ${x1 - 16} ${t + h * 0.4}C${x1 - 40} ${t + h * 0.26} ${x0 + 60} ${t + h * 0.24} ${x0 + r * 0.7} ${t + h * 0.34}Z`, 6); }
    // 親指: 指の上から、しっかり押さえる
    paint('M206 196C214 146 262 112 316 120C360 128 420 168 452 206C480 240 462 290 420 286C380 282 340 256 300 254C250 262 206 250 206 196Z', c(W, 1.16), 'M200 232C250 250 300 232 350 246C400 264 440 262 474 236L480 310L200 310Z', 'M232 176C250 146 290 136 322 146C350 156 384 180 404 198C370 192 300 162 246 190Z', 7);
    x.strokeStyle = INK; x.lineWidth = 5; x.beginPath(); x.moveTo(214, 300); x.quadraticCurveTo(250, 322, 290, 318); x.stroke();
    cuff('M40 128L168 78L160 146L214 176L176 232L222 276L172 320L196 372L146 384L146 430L40 372Z', 1, [['M40 300L240 250L240 470L40 470Z', 0.66], ['M40 176L160 146L176 232L40 226Z', 1.22], ['M40 250L176 232L172 262L40 280Z', 0.8]]);
    x.strokeStyle = c(A, 0.45); x.lineWidth = 5; for (const d of ['M50 160L156 150', 'M50 236L172 234', 'M50 316L168 320']) x.stroke(new Path2D(d)); });
};
