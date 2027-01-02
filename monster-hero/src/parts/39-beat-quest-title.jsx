// ── ビートクエスト: 題の画面と、始まりの旅の絵(社長 12/27・r1226-226〜229。前の「始まりの画面」は 39-beat-quest-starter.jsx) ──
//   題の画面 … 星が流れる → 夕焼けの丘に3体が出て武器を構える → ロゴが音の波といっしょに決まる(約2.8秒・押せば最後の形へ)。その後もゆっくり動き続ける
//   旅の絵 … 「はじめる」の後、第1話の前に1回(約14秒)。色と音のある世界 → 影が通るたびに音が1つ止まり、色が1つ抜ける → 灰色 → 3体が立ち、音の波で色が戻る
// 描くのは1枚のキャンバス。時刻 t(秒)だけで絵が決まるので、どの時刻でも同じ絵になる(撮る道具・検査もこれを使う)。canvas の filter は使わない(iPhone で効かない)
// 絵は今ある物の切り分け(images/ui/beat-quest-title/・作り方は docs/progress/beat-quest-title-entry-2026-12-27/tools/)。題の印の字とボタンは DOM
// このファイルは 39-beat-quest.jsx より先に読まれる。上の段でほかのファイルの定数を使わない
const BQ_TITLE_ART = Object.freeze({
  dusk: 'images/story-bg/bq_op_04_rock.jpg', night: 'images/story-bg/bq_op_05_night.jpg', logo: 'images/ui/beat-quest-logo.webp',
  'mocchi-on': 'images/ui/beat-quest-title/mocchi-on.webp', 'mocchi-off': 'images/ui/beat-quest-title/mocchi-off.webp', 'tiger-on': 'images/ui/beat-quest-title/tiger-on.webp', 'tiger-off': 'images/ui/beat-quest-title/tiger-off.webp', 'suezo-on': 'images/ui/beat-quest-title/suezo-on.webp', 'suezo-off': 'images/ui/beat-quest-title/suezo-off.webp', 'flw-l': 'images/ui/beat-quest-title/flw-l.webp', 'flw-r': 'images/ui/beat-quest-title/flw-r.webp',
});
const BQ_TRIP_ART = Object.freeze({ fest: 'images/story-bg/bq_village_festival.webp', 'hill': 'images/ui/beat-quest-title/hill.webp', 'sails': 'images/ui/beat-quest-title/sails.webp', 'tower': 'images/ui/beat-quest-title/tower.webp', 'bell': 'images/ui/beat-quest-title/bell.webp', 'drum': 'images/ui/beat-quest-title/drum.webp' });
// 題の演出の時刻(秒)。[出る子, 出る, 武器を構える]
const BQ_TITLE_T = Object.freeze({ day: 0.75, team: Object.freeze([['mocchi', 0.95, 1.5], ['suezo', 1.15, 1.68], ['tiger', 1.35, 1.86]]), logo: 2.0, words: 2.5, end: 2.8 });
// 旅の絵の時刻(秒)。音(audio/se-bq-trip.mp3・116BPM = 1拍 0.517秒)と同じ物差し。時刻を変えたら tools/audio/beat-quest-title-mix.js で音も作り直す
const BQ_TRIP_T = Object.freeze({ beat: 0.517, bell: 1.55, fest: 3.1, hushDrum: 4.3, toBell: 5.45, hushBell: 5.65, toHill: 6.8, hushSong: 7.0, still: 8.4, team: 9.6, arm: Object.freeze([10.4, 10.65, 10.9]), wave: 11.6, words: 12.3, out: 14.1, end: 14.5 });
const BQ_TRIP_LINE = '消えた歌を、取り戻せ';
const bqtClamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const bqtIn = (t, a, d) => bqtClamp((t - a) / d); // a 秒から d 秒かけて 0→1
const bqtOut = (x) => 1 - (1 - x) ** 3, bqtSoft = (x) => x * x * (3 - 2 * x);
const bqtBack = (x) => 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2; // 行きすぎて戻る
const bqtRnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
// 画面の割り付け。縦は 上=ロゴ・中=3体・下=ボタン / 横は 左=3体・右=ロゴとボタン。sa = 切り欠き { t, r, b, l }
const bqtLayout = (W, H, sa, menu = false) => {
  if (W > H * 1.15) {
    const k = Math.min(H / 390, (W - sa.l - sa.r) / 750), cx = sa.l + (W - sa.l - sa.r) * 0.77, lw = Math.min((W - sa.l - sa.r) * 0.45, (menu && H < 350 ? Math.min(210, 340 * Math.max(k, 0.8)) : 340 * Math.max(k, 0.8))), x0 = sa.l + (W - sa.l - sa.r) * 0.29, foot = H - Math.max(14, sa.b) - 6 * k;
    const logo = { x: cx, y: Math.max(sa.t + (menu && H < 350 ? 44 : 56) + lw * 0.164, H * (menu && H < 350 ? 0.25 : 0.3)), w: lw }; // 右上の横向きボタンの下
    return { wide: true, k, logo, team: { mocchi: [x0 - 104 * k, foot - 6 * k, 244 * k], tiger: [x0 + 16 * k, foot - 92 * k, 238 * k], suezo: [x0 + 102 * k, foot, 240 * k] }, words: { x: cx, y: logo.y + lw * 0.2 }, btn: { x: cx, y: H - Math.max(18, sa.b + 10) - (menu ? 126 : 58), w: Math.min(280, lw * 0.92) } };
  }
  const lw = Math.min(W - 20, H * 0.44, 460), top = sa.t + (H < 640 ? 44 : 50), btnY = H - Math.max(18, sa.b + 18) - (menu ? 126 : 58), foot = btnY - 12, k = Math.min(W / 390, (foot - top - lw * 0.33 - 44) / 345, 1.35);
  const logo = { x: W / 2, y: top + lw * 0.164 + Math.max(0, (H - 700) * 0.012), w: lw };
  return { wide: false, k, logo, team: { mocchi: [W / 2 - 64 * k, foot - 12 * k, 264 * k], tiger: [W / 2 + 23 * k, foot - 134 * k, 268 * k], suezo: [W / 2 + 101 * k, foot, 264 * k] }, words: { x: W / 2, y: logo.y + lw * 0.2 }, btn: { x: W / 2, y: btnY, w: Math.min(300, W - 40) } };
};
// ── 色を1つずつ抜く(1点ずつ計算した絵を先に作る)。step 1 = 赤が抜ける・2 = 金色も抜ける・3 = 灰色 ──
const bqtTone = (d, from, to, step) => {
  for (let i = from; i < to; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), c = mx - mn;
    if (step < 3 && c < 6) continue;
    let h = c === 0 ? 0 : mx === r ? ((g - b) / c) * 60 : mx === g ? 120 + ((b - r) / c) * 60 : 240 + ((r - g) / c) * 60; if (h < 0) h += 360;
    const red = h > 180 ? bqtClamp((h - 318) / 14) : 1 - bqtClamp((h - 19) / 7), gold = h > 180 ? 0 : 1 - bqtClamp((h - 66) / 12);
    const a = step >= 3 ? 1 : step === 2 ? Math.max(red, gold) : red; if (a <= 0) continue;
    const y = r * 0.3 + g * 0.59 + b * 0.11, k = step >= 3 ? 0.86 : 0.93;
    d[i] += (y * k - r) * a; d[i + 1] += (y * k - g) * a; d[i + 2] += (y * k + 4 - b) * a;
  }
};
// 重い計算なので、1コマに少しずつ進める。戻り値を呼ぶたびに ms だけ進み、終わったら true
const bqtToner = (jobs) => { // jobs: [[元の絵, 段, 置く先のもの, 名前, 大きさの上限]]
  let cur = null; const q = jobs.slice();
  return (ms) => {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (!cur) {
        const j = q.shift(); if (!j) return true;
        const [im, step, put, name, max] = j, k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
        const x = c.getContext('2d', { willReadFrequently: true }); if (!x) continue; x.drawImage(im, 0, 0, c.width, c.height); cur = { c, x, y: 0, step, put, name };
      } else {
        const n = Math.min(48, cur.c.height - cur.y), px = cur.x.getImageData(0, cur.y, cur.c.width, n); bqtTone(px.data, 0, px.data.length, cur.step); cur.x.putImageData(px, 0, cur.y); cur.y += n;
        if (cur.y >= cur.c.height) { cur.put[cur.name] = cur.c; cur = null; }
      }
    }
    return false;
  };
};
const bqtSize = (im) => [im.naturalWidth || im.width, im.naturalHeight || im.height];
// 絵を画面いっぱいに。fx, fy = 絵のどこを(0〜1)、px, py = 画面のどこへ(0〜1)置くか。z = 寄り(1 = ちょうど覆う)
const bqtCam = (im, W, H, fx, fy, px, py, z) => { const [w, h] = bqtSize(im), k = Math.max(W / w, H / h) * z; let x = W * px - w * k * fx, y = H * py - h * k * fy; x = Math.min(0, Math.max(W - w * k, x)); y = Math.min(0, Math.max(H - h * k, y)); return { x, y, w: w * k, h: h * k }; };
const bqtPut = (c, im, m) => c.drawImage(im, m.x, m.y, m.w, m.h);
// カメラ m の上に、元の絵の [x, y, w, h](0〜1)へ部品を置く
const bqtOn = (c, im, m, [x, y, w, h], o = {}) => { const px = m.x + m.w * (o.px != null ? o.px : x + w / 2), py = m.y + m.h * (o.py != null ? o.py : y + h); c.save(); c.translate(px, py); if (o.rot) c.rotate(o.rot); c.scale(o.sx || 1, o.sy || 1); c.translate(-px, -py); c.drawImage(im, m.x + m.w * x, m.y + m.h * y, m.w * w, m.h * h); c.restore(); };
// 目に見える音: 出どころから広がる輪
const bqtRing = (c, x, y, r, a, w, col = '255,233,168') => { if (a <= 0 || r <= 0) return; c.strokeStyle = `rgba(${col},${a})`; c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.strokeStyle = `rgba(255,255,255,${a * 0.6})`; c.lineWidth = Math.max(1, w * 0.35); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); };
const bqtRings = (c, x, y, t, a, size, every) => { for (let i = 0; i < 4; i++) { const p = ((t / every) + i / 4) % 1; bqtRing(c, x, y, size * (0.2 + p), a * (1 - p) * 0.55, 3.2 * (1 - p) + 1); } };
// 舞う花びら
const BQ_PETAL = Object.freeze(['#ff9db8', '#ffe08a', '#fff4e4', '#ffb27a']);
const bqtPetals = (c, W, H, t, n, a, cols = BQ_PETAL) => {
  if (a <= 0) return; c.save();
  for (let i = 0; i < n; i++) { const s = 0.5 + bqtRnd(i) * 0.9, u = (bqtRnd(i + 40) + t * (0.045 + 0.05 * s)) % 1.15 - 0.08, x = u * W * 1.05, y = ((bqtRnd(i + 80) + t * 0.03 * s) % 1) * H + Math.sin(t * 1.3 + i) * 12, r = 3.4 * s;
    c.globalAlpha = a * (0.55 + 0.45 * s); c.fillStyle = cols[i % cols.length]; c.beginPath(); c.ellipse(x, y, r * 1.5, r * Math.abs(Math.sin(t * 2.1 + i * 2)) + 0.6, t * 1.1 + i, 0, 7); c.fill(); }
  c.restore();
};
// 立っている1体。x, y = 足もと・w = 幅。息をして、ライガーはしっぽがゆれる
const bqtMon = (c, im, sp, x, y, w, t, o = {}) => {
  const [iw, ih] = bqtSize(im), k = w / iw, br = o.still ? 0 : Math.sin(t * 2.1 + (sp === 'tiger' ? 1 : sp === 'suezo' ? 2.2 : 0)) * 0.009, sy = (o.sy || 1) * (1 + br), sx = (o.sx || 1) * (1 - br * 0.7);
  c.save(); c.globalAlpha = o.a == null ? 1 : o.a; c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(k * sx, k * sy);
  if (sp !== 'tiger' || o.still) c.drawImage(im, -iw / 2, -ih);
  else { const x0 = Math.round(iw * 0.655), A = Math.sin(t * 1.9) * 13; c.drawImage(im, 0, 0, x0, ih, -iw / 2, -ih, x0, ih); const n = 6; for (let q = x0; q < iw; q += n) { const u = (q - x0) / (iw - x0), dy = A * u ** 1.6; c.drawImage(im, q, 0, Math.min(n + 0.6, iw - q), ih, -iw / 2 + q, -ih + dy, Math.min(n + 0.6, iw - q), ih); } }
  c.restore();
};
const bqtShade = (c, sp, x, y, w, a = 1) => { const r = w * (sp === 'suezo' ? 0.15 : sp === 'tiger' ? 0.26 : 0.24); c.save(); c.translate(x, y - 3); c.scale(1, 0.2); const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgba(12,8,26,${0.66 * a})`); g.addColorStop(0.55, `rgba(12,8,26,${0.38 * a})`); g.addColorStop(1, 'rgba(12,8,26,0)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); };
// 武器のある所(立ち絵の中の割合。光る所)
const BQ_GLEAM = Object.freeze({ mocchi: [0.17, 0.47], tiger: [0.13, 0.52], suezo: [0.14, 0.38] });
const bqtStar = (c, x, y, r, a) => { if (a <= 0) return; c.save(); c.globalAlpha = a; c.translate(x, y); c.fillStyle = '#fffbe6'; c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.13 : r * (i % 4 ? 0.62 : 1), th = (i * Math.PI) / 4; c.lineTo(Math.cos(th) * q, Math.sin(th) * q); } c.closePath(); c.fill(); c.restore(); };
const bqtGleam = (c, sp, x, y, w, p) => { if (p <= 0 || p >= 1) return; const [gx, gy] = BQ_GLEAM[sp], X = x + (gx - 0.5) * w, Y = y - (1 - gy) * w; bqtStar(c, X, Y, w * 0.2 * (0.4 + bqtOut(p)), 1 - p); bqtRing(c, X, Y, w * 0.16 * bqtOut(p), (1 - p) * 0.8, 3); };
// 夕焼けの丘。z = 寄り。縦は暗い手前の土手を夕日色の草にする
const bqtDusk = (c, im, W, H, wide, z = 1, sh = 0) => {
  const m = wide ? bqtCam(im, W, H, 0.5, 0.35, 0.5, 0.5, z) : bqtCam(im, W, H, 0.55, 0.38, 0.5, 0.5, 1.3 * z); m.x += sh; bqtPut(c, im, m); return m;
};
const bqtMeadow = (c, W, H, a = 1) => { const y = H * 0.56, g = c.createLinearGradient(0, y, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.34, `rgba(102,112,31,${a})`); g.addColorStop(0.62, `rgba(90,100,32,${a})`); g.addColorStop(1, `rgba(61,74,30,${a})`); c.save(); c.globalCompositeOperation = 'screen'; c.fillStyle = g; c.fillRect(0, y, W, H - y); c.restore(); };
// 手前の花(左右の下のすみ)。風で少しかたむく
const bqtFlowers = (c, A, W, H, t, s, a = 1, drop = 0) => { if (!A['flw-l']) return; c.save(); c.globalAlpha = a; for (const [im, x, dir] of [[A['flw-l'], 0, 1], [A['flw-r'], W, -1]]) { c.save(); c.translate(x, H + drop); c.transform(1, 0, Math.sin(t * 1.2 + dir) * 0.035, 1, 0, 0); c.drawImage(im, dir > 0 ? -6 : -s + 6, -s * 0.98, s, s); c.restore(); } c.restore(); };
// ロゴ。鍔の音の棒が、曲に合わせて伸びる(元の絵の棒より短くはしない)
const BQ_LOGO_BARS = Object.freeze([[270, 6], [281, 8], [292, 10], [303, 12], [314, 14], [325, 17], [336, 20], [347, 23], [358, 27], [369, 32], [380, 37], [391, 42], [402, 46], [413, 42], [424, 37], [435, 32], [446, 27], [457, 23], [468, 20], [479, 17], [490, 14], [501, 12], [512, 10], [523, 8], [534, 6], [545, 5]]);
const bqtLogo = (c, im, L, t, on) => {
  const x = bqtIn(t, on, 0.32), T = t - on; if (x <= 0) return; const [iw, ih] = bqtSize(im), s = x < 1 ? 1.7 - 0.7 * bqtBack(x) : 1 + Math.sin(T * 1.7) * 0.004, w = L.w * s, h = (w * ih) / iw;
  const hit = T - 0.3; for (const d of [0, 0.16, 0.34]) { const p = bqtClamp((hit - d) / 0.9); if (hit > d && p < 1) bqtRing(c, L.x, L.y, L.w * (0.2 + 0.75 * bqtOut(p)), (1 - p) * 0.75, 5 * (1 - p) + 1); }
  c.save(); c.globalAlpha = Math.min(1, x * 1.6); c.shadowColor = 'rgba(26,16,38,.6)'; c.shadowBlur = 10; c.shadowOffsetY = 5; c.drawImage(im, L.x - w / 2, L.y - h / 2, w, h); c.restore();
  const k = w / iw, bx = L.x - w / 2, by = L.y - h / 2 + 206 * k; if (T > 0.3) { c.save(); c.fillStyle = '#ffc64a'; BQ_LOGO_BARS.forEach(([q, b], i) => { const g = 0.5 + 0.5 * Math.sin(T * 5.2 + i * 0.9) * Math.sin(T * 2.3 + i * 0.37), kick = Math.exp(-((T * 2) % 1) * 3) * 0.35, H = b * (1 + 0.32 * g + kick * 0.6); c.fillRect(bx + (q - 0.5) * k, by - H * k, 7.6 * k, (H - b * 0.4) * k); }); c.restore(); }
};
// 光の筋がロゴの上だけを通る(先に1枚作っておく)
const bqtLogoShine = (A, c, L, t, on) => {
  const T = ((t - on - 0.5) % 5.5); if (t < on + 0.5 || T > 0.9) return; const im = A.logo, [iw, ih] = bqtSize(im); let b = A._shine; if (!b) { b = document.createElement('canvas'); b.width = iw; b.height = ih; A._shine = b; }
  const x = b.getContext('2d'); if (!x) return; x.clearRect(0, 0, iw, ih); x.globalCompositeOperation = 'source-over'; x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; const p = -80 + (iw + 160) * (T / 0.9), g = x.createLinearGradient(p - 60, 0, p + 60, 36); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,240,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, iw, ih);
  c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(b, L.x - L.w / 2, L.y - (L.w * ih) / iw / 2, L.w, (L.w * ih) / iw); c.restore();
};
// ── 題の画面の1コマ ──
const bqTitleDraw = (c, A, W, H, sa, t, menu = false) => {
  const L = bqtLayout(W, H, sa, menu), S = BQ_TITLE_T, day = bqtSoft(bqtIn(t, S.day, 0.55)); c.clearRect(0, 0, W, H);
  if (day < 1) { // 夜。星が3つ流れる
    bqtPut(c, A.night, bqtCam(A.night, W, H, 0.5, L.wide ? 0.13 : 0.35, 0.5, 0.5, 1.12 - 0.05 * bqtIn(t, 0, 1.3))); c.save(); c.lineCap = 'round'; for (let i = 0; i < 26; i++) bqtStar(c, bqtRnd(i + 11) * W, bqtRnd(i + 70) * H * (L.wide ? 0.8 : 0.42), 2.5 + 3.5 * bqtRnd(i), 0.35 + 0.5 * Math.abs(Math.sin(t * 3 + i)));
    [[0.05, 0.92, 0.05, 0.5], [0.25, 0.62, 0.02, 0.34], [0.42, 1.02, 0.2, 0.62]].forEach(([s, x, y, len]) => { const p = bqtIn(t, s, 0.5); if (p <= 0 || p >= 1) return; const R = Math.max(W, H) * len, hx = x * W - R * p * 0.86, hy = y * H + R * p * 0.42, q = 0.34 * R * Math.sin(p * Math.PI), g = c.createLinearGradient(hx, hy, hx + q * 0.9, hy - q * 0.44); g.addColorStop(0, `rgba(255,255,255,${1 - p * 0.5})`); g.addColorStop(1, 'rgba(255,255,255,0)'); c.strokeStyle = g; c.lineWidth = 3; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + q * 0.9, hy - q * 0.44); c.stroke(); bqtStar(c, hx, hy, 9, 1 - p); }); c.restore();
  }
  if (day > 0) {
    c.save(); c.globalAlpha = day; const m = bqtDusk(c, A.dusk, W, H, L.wide, 1.05 - 0.05 * bqtOut(bqtIn(t, S.day, 1.6)) + Math.sin(t * 0.22) * 0.006 + 0.006); if (!L.wide) bqtMeadow(c, W, H); c.restore();
    const sx = m.x + m.w * 0.75, sy = m.y + m.h * 0.255, sr = Math.max(W, H) * 0.3, g = c.createRadialGradient(sx, sy, 0, sx, sy, sr); g.addColorStop(0, `rgba(255,240,170,${(0.2 + 0.07 * Math.sin(t * 1.1)) * day})`); g.addColorStop(1, 'rgba(255,190,110,0)'); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
    for (let i = 0; i < 16; i++) { const u = bqtRnd(i + 7), v = bqtRnd(i + 90), a = Math.max(0, Math.sin(t * (1 + u) + i * 1.7)) ** 3; bqtStar(c, m.x + m.w * (0.71 + 0.12 * u), m.y + m.h * (0.33 + 0.14 * v), 6, a * 0.8 * day); } c.restore(); // 水のきらめき
  }
  if (day > 0) bqtPetals(c, W, H, t, L.wide ? 18 : 16, day * 0.85, ['#ffd9a0', '#ffb9a0', '#fff0d0', '#ff9db0']); // 体の前を通ると、しみに見えるので後ろだけ
  for (const sp of ['tiger', 'mocchi', 'suezo']) {
    const [, on, arm] = S.team.find((x) => x[0] === sp), p = bqtIn(t, on, 0.36), [x, y, w] = L.team[sp]; if (p <= 0) continue;
    const e = bqtOut(p), from = sp === 'mocchi' ? -1 : sp === 'suezo' ? 1 : 0, dx = from * (1 - e) * W * 0.5, hop = Math.sin(p * Math.PI) * w * (from ? 0.34 : 0.5), land = p < 1 ? 0 : Math.exp(-(t - on - 0.36) * 9) * Math.cos((t - on - 0.36) * 22), ready = bqtIn(t, arm, 0.3), jolt = ready > 0 && ready < 1 ? Math.sin(ready * Math.PI) : 0;
    bqtShade(c, sp, x + dx, y, w, e); bqtMon(c, t >= arm ? A[`${sp}-on`] : A[`${sp}-off`], sp, x + dx, y - hop, w, t, { sy: 1 - land * 0.1 + jolt * 0.05, sx: 1 + land * 0.08 - jolt * 0.03, a: Math.min(1, p * 3) }); bqtGleam(c, sp, x, y, w, bqtIn(t, arm, 0.55));
    const idle = (t - S.end + S.team.findIndex((q) => q[0] === sp) * 1.9) % 5.7; if (t > S.end && idle > 0 && idle < 0.6) bqtGleam(c, sp, x, y, w * 0.6, idle / 0.6);
  }
  if (day > 0) { bqtFlowers(c, A, W, H, t, L.wide ? 96 * Math.max(0.8, L.k) : Math.min(150, W * 0.36), day, (1 - bqtOut(bqtIn(t, S.day + 0.3, 0.7))) * 60); }
  bqtLogo(c, A.logo, L.logo, t, S.logo); bqtLogoShine(A, c, L.logo, t, S.logo); return L;
};
// ── 旅の絵の1コマ ──
const BQ_SHOT = {
  // 風車の丘(歌)。羽が回り、風の歌が輪になって見える
  hill: (c, A, G, W, H, t, z, spin, tone, sound) => { const im = tone ? G[`hill${tone}`] : A.hill, sl = tone ? G[`sails${tone}`] : A.sails, wide = W > H, m = bqtCam(im, W, H, 0.393, wide ? 0.42 : 0.47, 0.5, wide ? 0.5 : 0.46, z); bqtPut(c, im, m); const px = 493 / 1254, py = 546 / 1254; bqtOn(c, sl, m, [286 / 1254, 336 / 1254, 408 / 1254, 410 / 1254], { rot: spin, px, py }); if (sound > 0) bqtRings(c, m.x + m.w * px, m.y + m.h * py, t, sound, m.w * 0.34, 1.7); return m; },
  // 鐘の塔(鐘)。鐘がつり金具を軸にゆれる
  bell: (c, A, G, W, H, t, z, swing, tone, sound) => { const im = tone ? G[`tower${tone}`] : A.tower, b = tone ? G[`bell${tone}`] : A.bell, wide = W > H, m = bqtCam(im, W, H, 0.515, wide ? 0.4 : 0.42, 0.5, 0.5, z); bqtPut(c, im, m); bqtOn(c, b, m, [470 / 1080, 380 / 1080, 170 / 1080, 186 / 1080], { rot: swing, px: 557 / 1080, py: 374 / 1080 }); if (sound > 0) bqtRings(c, m.x + m.w * 0.515, m.y + m.h * 0.47, t, sound, m.w * 0.36, 1.1); return m; },
  // 祭りの村(太鼓)。太鼓は打つたびにふくらみ、手前の花は奥より速く寄る
  fest: (c, A, G, W, H, t, z, beat, tone, sound) => { const im = tone ? G[`fest${tone}`] : A.fest, dr = tone ? G[`drum${tone}`] : A.drum, wide = W > H, m = bqtCam(im, W, H, 0.42, wide ? 0.5 : 0.53, wide ? 0.46 : 0.5, 0.5, z); bqtPut(c, im, m); bqtOn(c, dr, m, [322 / 1254, 500 / 1254, 384 / 1254, 426 / 1254], { sx: 1 + beat * 0.035, sy: 1 + beat * 0.05 }); if (sound > 0) bqtRings(c, m.x + m.w * 0.375, m.y + m.h * 0.52, t, sound, m.w * 0.3, 1); return m; },
};
// 黒い影。p 0→1 で右から左へ通る。影の後ろだけ、色が抜けた絵になる
const bqtHush = (c, W, H, p, before, after) => {
  if (p <= 0) { before(); return; } if (p >= 1) { after(); return; }
  const w = Math.max(W * 0.7, 300), lean = H * 0.3, x = W + w * 0.7 - (W + w * 1.4 + lean) * bqtSoft(p) + lean / 2; // 上ほど先を行く、斜めの影
  before(); c.save(); c.beginPath(); c.moveTo(x - lean / 2, 0); c.lineTo(W * 3, 0); c.lineTo(W * 3, H); c.lineTo(x + lean / 2, H); c.closePath(); c.clip(); after(); c.restore();
  const blob = (X, Y, rx, ry, a) => { c.save(); c.translate(X, Y); c.scale(1, ry / rx); const g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(7,4,16,${a})`); g.addColorStop(0.55, `rgba(7,4,16,${a * 0.8})`); g.addColorStop(1, 'rgba(7,4,16,0)'); c.fillStyle = g; c.fillRect(-rx, -rx, rx * 2, rx * 2); c.restore(); };
  for (let i = 0; i < 13; i++) { const v = i / 12, cx = x + (v - 0.5) * lean, y = v * H, wob = Math.sin(p * 10 + i * 1.7); blob(cx + wob * w * 0.05, y, w * (0.34 + 0.05 * wob), H * 0.17, 1); }
  for (let i = 0; i < 11; i++) { const v = (i + bqtRnd(i + 3)) / 11, cx = x + (v - 0.5) * lean, tail = i % 3 === 0 ? -1 : 1, l = w * (0.22 + 0.2 * bqtRnd(i + 9)); c.save(); c.translate(cx + tail * w * (0.3 + 0.1 * Math.sin(p * 7 + i)), v * H); c.rotate(tail * (0.3 + 0.25 * Math.sin(p * 6 + i * 2))); blob(0, 0, l, Math.max(24, H * (0.06 + 0.05 * bqtRnd(i + 31))), 0.7); c.restore(); } // 先を走る手と、後ろへ引く尾
};
const bqTripDraw = (c, A, G, W, H, sa, t) => {
  const T = BQ_TRIP_T, S = BQ_SHOT, wide = W > H; c.clearRect(0, 0, W, H);
  const cut = (at, d = 0.16) => { const a = 1 - bqtIn(t, at, d); if (t >= at && a > 0) { c.fillStyle = `rgba(255,250,235,${a * 0.55})`; c.fillRect(0, 0, W, H); } };
  const beatAt = (t0) => { const q = ((t - t0) % T.beat + T.beat) % T.beat; return Math.exp(-q * 11); }, fs = (wide ? 150 : 170) * Math.min(1.2, Math.max(W, H) / 844);
  if (t < T.bell) { const p = bqtIn(t, 0, T.bell); S.hill(c, A, G, W, H, t, 1.02 + 0.16 * bqtOut(p), t * 0.85, 0, 0.9); bqtPetals(c, W, H, t * 2.4, 26, 1); bqtFlowers(c, A, W, H, t, fs * (1.1 + 0.3 * p), 1, 20 + 30 * p); const a = 1 - bqtIn(t, 0, 0.35); if (a > 0) { c.fillStyle = `rgba(255,248,228,${a})`; c.fillRect(0, 0, W, H); } return; }
  if (t < T.fest) { const q = t - T.bell; S.bell(c, A, G, W, H, q, 1.5 - 0.32 * bqtOut(bqtIn(t, T.bell, 1.4)), Math.sin((q * Math.PI) / T.beat / 1.5 + 0.5) * 0.24, 0, 1); bqtPetals(c, W, H, t * 1.8, 14, 0.9); cut(T.bell); return; }
  if (t < T.toBell) { // 祭り → 影 → 太鼓が止まる(赤が抜ける)
    const p = bqtIn(t, T.fest, 1.7), h = bqtIn(t, T.hushDrum, 0.95), z = 1.34 - 0.24 * bqtOut(p) + 0.05 * bqtIn(t, T.hushDrum, 1.3), alive = t < T.hushDrum + 0.35;
    bqtHush(c, W, H, h, () => { S.fest(c, A, G, W, H, t - T.fest, z, alive ? beatAt(T.fest) : 0, 0, alive ? 1 : 0); bqtPetals(c, W, H, t * 1.9, 34, alive ? 1 : 0.5, ['#ff5a5a', '#ffd84a', '#ffffff', '#ff9a3c']); bqtFlowers(c, A, W, H, t, fs * (1.5 - 0.3 * p), 1, 24); }, () => S.fest(c, A, G, W, H, t, z, 0, 1, 0)); cut(T.fest); return;
  }
  if (t < T.toHill) { const h = bqtIn(t, T.hushBell, 0.8), q = t - T.toBell, damp = 1 - bqtSoft(bqtIn(t, T.hushBell + 0.35, 0.5)), z = 1.2 + 0.1 * bqtIn(t, T.toBell, 1.5), sw = Math.sin(q * 5.4 + 0.5) * 0.22 * damp; bqtHush(c, W, H, h, () => S.bell(c, A, G, W, H, q, z, sw, 1, 0.8 * damp), () => S.bell(c, A, G, W, H, q, z, sw, 2, 0)); return; }
  if (t < T.still) { const h = bqtIn(t, T.hushSong, 0.85), q = t - T.toHill, z = 1.14 - 0.07 * bqtOut(bqtIn(t, T.toHill, 1.7)), u = Math.min(q, 1.1), spin = 0.85 * (u - (u * u) / 2.2); bqtHush(c, W, H, h, () => S.hill(c, A, G, W, H, q, z, spin, 2, 0.7), () => S.hill(c, A, G, W, H, q, z, spin, 3, 0)); return; }
  // 灰色の丘。風だけ → 3体が立つ → 波で色が戻る
  const L = bqtLayout(W, H, sa), up = bqtIn(t, T.team, 0.9), wave = bqtIn(t, T.wave, 1.5), k0 = 1.02 + 0.06 * bqtSoft(bqtIn(t, T.still, 3)) , fx = wide ? W * 0.5 - (L.team.mocchi[0] + L.team.suezo[0]) / 2 : 0, fy = wide ? 0 : -H * 0.02;
  const cx = (L.team.mocchi[0] + L.team.suezo[0]) / 2 + fx, cy = L.team.suezo[1] + fy, shake = t > T.wave && t < T.wave + 0.3 ? Math.sin(t * 90) * 3 * (1 - bqtIn(t, T.wave, 0.3)) : 0;
  const scene = (gray) => {
    bqtDusk(c, gray ? G.dusk3 : A.dusk, W, H, wide, k0, shake); if (!wide) { if (gray) { c.save(); c.globalCompositeOperation = 'screen'; const g = c.createLinearGradient(0, H * 0.56, 0, H); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.4, 'rgba(80,82,86,1)'); g.addColorStop(1, 'rgba(48,49,54,1)'); c.fillStyle = g; c.fillRect(0, H * 0.56, W, H * 0.44); c.restore(); } else bqtMeadow(c, W, H); }
    if (!gray) bqtPetals(c, W, H, t, 20, bqtIn(t, T.wave + 0.4, 0.8));
    if (up <= 0) return;
    ['tiger', 'mocchi', 'suezo'].forEach((sp) => { const i = ['mocchi', 'suezo', 'tiger'].indexOf(sp), a = T.arm[i], [x, y, w] = L.team[sp], r = bqtBack(bqtIn(t, T.team + i * 0.12, 0.6)), on = t >= a, j = bqtIn(t, a, 0.3), jolt = j > 0 && j < 1 ? Math.sin(j * Math.PI) : 0, X = x + fx, Y = y + fy, n = `${sp}-${on ? 'on' : 'off'}`; bqtShade(c, sp, X, Y, w, bqtIn(t, T.team, 0.5)); bqtMon(c, gray ? G[n] : A[n], sp, X, Y, w, t, { still: t < T.wave, a: bqtIn(t, T.team, 0.45), sy: 0.8 + 0.2 * r + jolt * 0.06, sx: 1.07 - 0.07 * r - jolt * 0.03 }); });
  };
  scene(true); const R = Math.hypot(W, H) * 0.42 * bqtOut(wave) * (1 + 0.012 * Math.sin(t * 3)) + Math.hypot(W, H) * 0.7 * bqtSoft(bqtIn(t, T.out - 0.5, 0.9)) ** 2;
  if (wave > 0) { c.save(); c.beginPath(); c.arc(cx, cy - H * 0.03, R, 0, 7); c.clip(); scene(false); bqtFlowers(c, A, W, H, t, fs * 0.95, 1, 90 * (1 - bqtBack(bqtIn(t, T.wave + 0.55, 0.5)))); c.restore(); bqtRing(c, cx, cy - H * 0.03, R, 0.35 + 0.6 * (1 - wave), 3 + 6 * (1 - wave)); for (const d of [0.12, 0.3]) { const p = bqtIn(t, T.wave + d, 1.3); if (p > 0 && p < 1) bqtRing(c, cx, cy - H * 0.03, Math.hypot(W, H) * 0.42 * bqtOut(p), (1 - p) * 0.7, 3); } }
  if (t < T.wave) { c.save(); c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const u = (bqtRnd(i + 21) + t * (0.35 + 0.2 * bqtRnd(i))) % 1.4 - 0.2, y = H * (0.15 + 0.75 * bqtRnd(i + 60)), l = W * (0.14 + 0.2 * bqtRnd(i + 5)); const g = c.createLinearGradient(u * W, y, u * W + l, y); g.addColorStop(0, 'rgba(235,238,245,0)'); g.addColorStop(0.5, 'rgba(235,238,245,.3)'); g.addColorStop(1, 'rgba(235,238,245,0)'); c.strokeStyle = g; c.lineWidth = 1.6; c.beginPath(); c.moveTo(u * W, y); c.quadraticCurveTo(u * W + l / 2, y - 8, u * W + l, y); c.stroke(); } c.restore(); }
  T.arm.forEach((a, i) => { const sp = ['mocchi', 'suezo', 'tiger'][i], [x, y, w] = L.team[sp]; bqtGleam(c, sp, x + fx, y + fy, w, bqtIn(t, a, 0.5)); });
  const f = bqtIn(t, T.out, 0.4); if (f > 0) { c.fillStyle = `rgba(255,248,228,${f})`; c.fillRect(0, 0, W, H); }
};
// 旅の絵に要る、色の抜けた絵の一覧
const bqTripToneJobs = (A, G) => [[A.dusk, 3, G, 'dusk3', 1100], [A.fest, 1, G, 'fest1', 1000], [A.drum, 1, G, 'drum1', 999], ...[1, 2].flatMap((s) => [[A.tower, s, G, `tower${s}`, 1000], [A.bell, s, G, `bell${s}`, 999]]), ...[2, 3].flatMap((s) => [[A.hill, s, G, `hill${s}`, 1000], [A.sails, s, G, `sails${s}`, 999]]), ...['mocchi', 'tiger', 'suezo'].flatMap((n) => ['on', 'off'].map((v) => [A[`${n}-${v}`], 3, G, `${n}-${v}`, 820]))];

// ── ここから画面 ──
const BQ_TITLE_SE = 'audio/se-bq-title.mp3', BQ_TRIP_SE = 'audio/se-bq-trip.mp3'; // どちらも今ある音をまとめた物(tools/audio/beat-quest-title-mix.js)
const BQ_TITLE_BGM = 'bq_a_world_yet_to_sing'; // 夕焼けの題の画面だけ。旅の絵は BQ_TRIP_SE
const BQ_TRIP_SEEN = 'title-trip'; // 旅の絵を見た印。遊び方の案内と同じ箱(BEAT_QUEST_TUTORIAL_KEY の seen)に足す
const bqTripStops = () => { const T = BQ_TRIP_T; return [T.bell, T.fest, T.hushDrum, T.toBell, T.toHill, T.still, T.team, T.wave, T.end]; }; // 押すと、次のここへ
const BQ_TITLE_CSS = `
.bqtt{position:fixed;inset:0;z-index:95;overflow:hidden;background:linear-gradient(#4a3a78,#b0607a 38%,#e9a06a 56%,#4f6a4a 74%,#2c4634);color:#fff8e6;user-select:none;-webkit-user-select:none;touch-action:manipulation}
.bqtt canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.bqtt-sa{position:absolute;visibility:hidden;pointer-events:none;padding:var(--mh-sa-top,0px) var(--mh-sa-right,0px) var(--mh-sa-bottom,0px) var(--mh-sa-left,0px)}
.bqtt-words{position:absolute;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:8px;width:max-content;transform:translateX(-50%);animation:bqttUp .35s ease-out both}
.bqtt-words p{margin:0;font-weight:900;line-height:1.3;letter-spacing:.05em;white-space:nowrap;color:#fff8e6;text-shadow:0 0 3px #20142e,0 2px 0 #20142e,1px 0 0 #20142e,-1px 0 0 #20142e,0 -1px 0 #20142e}
.bqtt-tag{display:inline-flex;align-items:center;gap:6px;flex:none;padding:3px 10px;border:2px solid #3a2814;border-radius:4px;background:#f3e2b8;color:#3a2814;box-shadow:0 2px 0 #3a2814;font-size:13px;font-weight:900;line-height:1.4;white-space:nowrap}.bqtt-tag i{width:1px;height:12px;background:#8a6a3a}
.bqtt-act{position:absolute;z-index:3;transform:translateX(-50%);animation:bqttUp .35s .08s ease-out both}
.bqtt-act .mhg-plate{width:100%;min-height:54px;font-size:20px!important;font-weight:900;line-height:1.25}
.bqtt-act .mhg-plate span{display:flex;flex-direction:column;align-items:center}.bqtt-act .mhg-plate small{font-size:12px;font-weight:700}
.bqtt-menu{display:flex;flex-direction:column;gap:14px;justify-content:flex-end;height:126px}
.bqtt .bqtt-menu .mhg-plate{box-sizing:border-box;margin:0!important;padding-block:0!important;line-height:1.1}
.bqtt .bqtt-menu>.mhg-plate{flex:0 0 60px;height:60px!important;min-height:60px!important;font-size:21px!important}
.bqtt .bqtt-menu>.bqtt-sub{flex:0 0 46px;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin:0 0 6px}
.bqtt .bqtt-menu>.bqtt-sub>.mhg-plate{width:100%;height:46px!important;min-height:46px!important;padding-inline:4px!important;font-size:15px!important;white-space:nowrap}
.bqtt-back{position:absolute;z-index:4;top:calc(var(--mh-sa-top,0px) + 8px);left:calc(var(--mh-sa-left,0px) + 8px)}
.bqtt-menu p{margin:0;text-align:center;color:#fff9e4;text-shadow:0 1px 3px #20142e;line-height:1.3;font-size:13px;font-weight:800}
.bqtt-menu .mhg-plate:disabled{opacity:.65}

.bqtt-top{position:absolute;z-index:4;top:calc(var(--mh-sa-top,0px) + 8px);right:calc(var(--mh-sa-right,0px) + 8px);display:flex;gap:8px;align-items:flex-start}
.bqtt .bqtt-top>.bqtt-rank.mhg-plate{box-sizing:border-box;width:98px;height:44px;min-height:44px!important;margin:0!important;padding:0 2px!important;font-size:13px!important;line-height:1.1;white-space:nowrap}
.bqtt-skip{min-height:44px;min-width:44px;padding:0 12px;border:1px solid rgba(255,255,255,.4);border-radius:12px;background:rgba(20,14,36,.72);color:#fff6dc;font-size:13px;font-weight:900;white-space:nowrap}
.bqtt-skip:active{transform:translateY(2px)}
.bqtt-line{position:absolute;white-space:nowrap;z-index:2;left:0;right:0;text-align:center;margin:0;padding:0 16px;font-family:serif;font-weight:900;letter-spacing:.08em;color:#fffdf2;text-shadow:0 0 4px #1b1026,0 2px 0 #1b1026,0 0 14px #1b1026;animation:bqttLine 1.1s ease-out both;pointer-events:none}
.bqtt button:focus-visible{outline:2px solid #fff;outline-offset:2px}
@keyframes bqttUp{from{opacity:0;margin-top:14px}to{opacity:1;margin-top:0}}
@keyframes bqttLine{from{opacity:0;transform:scale(1.06)}to{opacity:1;transform:none}} /* 字の間は動かさない(出はじめに2行へ折れた・r1226-266) */
@media(prefers-reduced-motion:reduce){.bqtt *{animation-duration:.01s!important;animation-delay:0s!important}}
`;
const bqtLoad = (map, into, loaded = null) => Promise.all(Object.entries(map).map(([k, src]) => new Promise((ok) => {
  if (into[k]) { ok(); return; } const im = new Image(); let done = false; const end = (v) => { if (done) return; done = true; if (v) into[k] = v; ok(!!v); if (v && loaded) loaded(k); };
  im.onload = () => end(im); im.onerror = () => end(null); im.src = src;
})));
const bqtReduced = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) { return false; } };
// cont … 続きがある人に出す言葉('第3話から' など)。空なら「はじめる」。trip … 旅の絵を流す時だけ真。onDone … 閉じる時に1回だけ呼ぶ
// again … 地図の「始まりを見る」。題を出さず、旅の絵だけを流す。cont・again は、閉じたら前に流れていた曲へ戻す(はじめての人は、次のお話が曲を決める)
const BeatQuestTitle = ({ cont = '', trip = true, trial = false, again = false, firstTrip = false, onDone, onTrip = null, menu = null, top = null, instant = false, onBack = null }) => {
  const root = React.useRef(null), cv = React.useRef(null), sa = React.useRef(null), R = React.useRef(null);
  const [phase, setPhase] = React.useState(again ? 'wait' : 'title'); // title → wait(旅の絵の用意待ち) → trip
  const [words, setWords] = React.useState(false), [line, setLine] = React.useState(false), [box, setBox] = React.useState(null);
  if (!R.current) R.current = { A: {}, G: {}, t: 0, at: 0, mode: 'title', raf: 0, ready: false, tone: null, toned: false, se: null, seNo: 0, over: false, words: false, line: false, music: false, back: null, odd: false };
  const r = R.current;
  const sound = (src, db) => { const no = ++r.seNo; if (r.se) { r.se.stop(0.05); r.se = null; } try { void Audio_.fgPlaySeFile(src, { db, now: true, at: () => r.t, wanted: () => !r.over && no === r.seNo }).then((h) => { if (!h) return; if (r.over || no !== r.seNo) h.stop(0.05); else r.se = h; }).catch(() => {}); } catch (_) { /* 音が出ないだけ */ } };
  const hush = () => { r.seNo++; if (r.se) { r.se.stop(0.08); r.se = null; } };
  const finish = () => { if (r.over) return; r.over = true; hush(); if (cont || (again && !firstTrip)) { try { const now = Audio_.currentBgmKey(); if (r.back && (!now || now === BQ_TITLE_BGM)) void Audio_.playBGM(r.back); } catch (_) {} } onDone(); };
  const startTrip = () => { r.mode = 'trip'; r.t = 0; r.at = performance.now(); setPhase('trip'); setWords(false); try { if (again && !firstTrip) void Audio_.fadeOutBGM(250); } catch (_) {} sound(BQ_TRIP_SE, 0); if (onTrip) onTrip(); };
  React.useEffect(() => {
    let alive = true; const el = root.current, c = cv.current, ctx = c && c.getContext('2d');
    // 絵がそろう前は夕焼けの止め絵。届いた時・大きさが変わった時・描画面が戻った時だけ描く。
    // 1枚でも読めなければこのままボタンを出すので、待っている間のコマを回し続けない。
    const preview = () => {
      if (!alive || r.over || r.ready || again || !ctx || !r.W || !r.A.dusk) return;
      ctx.setTransform(r.k, 0, 0, r.k, 0, 0);
      bqtDusk(ctx, r.A.dusk, r.W, r.H, r.W > r.H * 1.15, 1.05);
    };
    const size = () => {
      const W = el.clientWidth, H = el.clientHeight; if (!(W > 0 && H > 0)) return;
      const k = Math.min(2, window.devicePixelRatio || 1, Math.sqrt(1500000 / (W * H)));
      const changed = W !== r.W || H !== r.H || k !== r.k;
      if (changed) { c.width = Math.round(W * k); c.height = Math.round(H * k); }
      const q = getComputedStyle(sa.current), n = (v) => parseFloat(v) || 0;
      Object.assign(r, { W, H, k, sa: { t: n(q.paddingTop), r: n(q.paddingRight), b: n(q.paddingBottom), l: n(q.paddingLeft) } });
      setBox({ ...bqtLayout(W, H, r.sa, !!menu), W, H });
      if (changed) preview();
    };
    c.addEventListener('contextrestored', preview);
    size(); const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(size) : null; if (ro) ro.observe(el); else window.addEventListener('resize', size);
    try { r.back = Audio_.currentBgmKey(); if (!again && r.back !== BQ_TITLE_BGM) void Audio_.fadeOutBGM(500); /* 入口と同じ曲なら、途切れさせずに続ける */ if (!again) Audio_.preloadSE(BQ_TITLE_SE); if (trip) Audio_.preloadSE(BQ_TRIP_SE); } catch (_) {}
    const step = (now) => {
      if (!alive || r.over) return; r.raf = requestAnimationFrame(step); if (!ctx || !r.W) return;
      const hold = typeof window.__mhBqTitleAt === 'number' ? window.__mhBqTitleAt : null; r.t = hold != null ? hold : r.t + Math.min(0.1, Math.max(0, (now - r.at) / 1000)); r.at = now;
      if (hold == null && r.mode === 'title' && r.words && r.t > BQ_TITLE_T.end + 0.6 && (r.odd = !r.odd)) { if (r.tone && !r.toned) r.toned = r.tone(5); return; } // 決まった後はゆっくりした動きだけなので、描くのは1コマおき(端末を熱くしない)
      ctx.setTransform(r.k, 0, 0, r.k, 0, 0);
      try { if (r.mode === 'title') bqTitleDraw(ctx, r.A, r.W, r.H, r.sa, r.t, !!menu); else bqTripDraw(ctx, r.A, r.G, r.W, r.H, r.sa, r.t); } catch (_) { if (r.mode === 'trip') { finish(); return; } }
      if (r.mode === 'title') {
        if (!r.music && r.t >= BQ_TITLE_T.logo + 0.3) { r.music = true; try { Audio_.playBGM(BQ_TITLE_BGM); } catch (_) {} }
        if (!r.words && r.t >= BQ_TITLE_T.words) { r.words = true; setWords(true); }
        if (r.t > BQ_TITLE_T.end && r.tone && !r.toned) r.toned = r.tone(5); // 旅の絵の、色の抜けた絵を少しずつ作る
      } else {
        const on = r.t >= BQ_TRIP_T.words && r.t < BQ_TRIP_T.out + 0.2; if (on !== r.line) { r.line = on; setLine(on); } if (r.t >= BQ_TRIP_T.end) finish();
      }
    };
    const animate = () => { r.ready = true; r.raf = requestAnimationFrame(step); };
    const slow = again ? 0 : setTimeout(() => { if (alive && !r.ready && !r.words) { r.words = true; setWords(true); } }, 3000); // 絵がそろうのを待たずに、字とボタンを出す
    void Promise.race([bqtLoad(BQ_TITLE_ART, r.A, (key) => { if (key === 'dusk') preview(); }), new Promise((ok) => setTimeout(ok, 8000))]).then(() => {
      if (!alive || r.over) return;
      if (again) { void bqtLoad(BQ_TRIP_ART, r.A).then(async () => { if (!alive || r.over) return; if ([...Object.keys(BQ_TITLE_ART), ...Object.keys(BQ_TRIP_ART)].some((k) => !r.A[k])) { finish(); return; } r.tone = bqtToner(bqTripToneJobs(r.A, r.G)); while (!r.over && !r.tone(24)) await new Promise((ok) => setTimeout(ok, 8)); if (firstTrip && !r.over) { try { await Audio_.fadeOutBGM(250); } catch (_) {} } if (!r.over && alive) { animate(); startTrip(); } }).catch(() => finish()); return; }
      if (Object.keys(BQ_TITLE_ART).some((k) => !r.A[k])) { r.words = true; setWords(true); return; } // 絵が読めない時も、ボタンは出して先へ進める
      r.t = instant || bqtReduced() || r.words ? BQ_TITLE_T.end : 0; r.at = performance.now(); animate(); if (r.t === 0) sound(BQ_TITLE_SE, -2);
      if (trip && !bqtReduced()) void bqtLoad(BQ_TRIP_ART, r.A).then(() => { if (alive && Object.keys(BQ_TRIP_ART).every((k) => r.A[k])) r.tone = bqtToner(bqTripToneJobs(r.A, r.G)); });
    });
    return () => { alive = false; c.removeEventListener('contextrestored', preview); clearTimeout(slow); r.over = true; hush(); cancelAnimationFrame(r.raf); if (ro) ro.disconnect(); else window.removeEventListener('resize', size); for (const g of Object.values(r.G)) { try { g.width = 0; } catch (_) {} } r.G = {}; r.A = {}; try { c.width = 0; } catch (_) {} };
  }, []);
  const go = async () => {
    if (phase !== 'title') return; if (!trip || bqtReduced() || !r.ready) { finish(); return; }
    setPhase('wait'); const until = performance.now() + 3500; // まだ用意ができていなければ、少しだけ待つ。できなければ旅の絵を出さずに進む
    while (!r.toned && !r.over && performance.now() < until) { if (r.tone) r.toned = r.tone(24); await new Promise((ok) => setTimeout(ok, 8)); }
    if (r.over) return;
    if (!r.toned) { finish(); return; }
    // 旅の絵の歌は最初の瞬間から鳴るので、題の曲が消えてから絵と歌を一緒に始める
    try { await Audio_.fadeOutBGM(250); } catch (_) {}
    if (!r.over) startTrip();
  };
  const tap = () => {
    if (r.mode === 'title') { if (r.ready && r.t < BQ_TITLE_T.end) { r.t = BQ_TITLE_T.end; hush(); } return; }
    const next = bqTripStops().find((x) => x > r.t + 0.15); if (next == null || next >= BQ_TRIP_T.end) { finish(); return; } r.t = next; r.at = performance.now(); sound(BQ_TRIP_SE, 0);
  };
  // タイトルを開いた後で字の大きさが変わることもある。字の幅が変わった時だけ測り直す。
  // 旅の最後の言葉は登場アニメーション(transform)を保つため、入りきらない時は字の大きさで1行に収める。
  const lineSize = box ? Math.max(20, Math.min(34, box.W * (box.wide ? 0.04 : 0.066))) : 20;
  React.useLayoutEffect(() => {
    if (!box || !root.current) return;
    const title = root.current.querySelector('.bqtt-words');
    const caption = root.current.querySelector('.bqtt-line');
    if (!title && !caption) return;
    const fit = () => {
      if (title) {
        const w = title.offsetWidth, max = box.logo.w;
        title.style.transform = w > max + 1 ? `translateX(-50%) scale(${max / w})` : '';
      }
      if (caption) {
        caption.style.fontSize = `${lineSize}px`;
        const over = caption.scrollWidth - caption.clientWidth; // はみ出した分。transform の影響を受けない
        if (over > 0) caption.style.fontSize = `${lineSize * Math.max(0.5, (caption.clientWidth - 32) / (caption.scrollWidth - 32))}px`;
      }
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(fit);
    if (title) observer.observe(title);
    if (caption) observer.observe(caption);
    return () => observer.disconnect();
  }, [box, words, line, phase, trial]);
  const big = box ? Math.max(15, Math.min(23, box.logo.w * 0.062)) : 20;
  return (
    <div ref={root} data-beat-quest-opening={phase === 'trip' ? 'trip' : 'end'} className="bqtt" role="dialog" aria-label={again || phase === 'trip' ? 'ビートクエストの旅の始まり' : 'ビートクエスト'} onClick={tap}>
      <ViewCss>{BQ_TITLE_CSS}</ViewCss>
      <span ref={sa} className="bqtt-sa" aria-hidden="true" />
      <canvas ref={cv} aria-hidden="true" data-beat-quest-title-art />
      {phase !== 'trip' && words && box ? <>
        <div className="bqtt-words" style={{ left: box.words.x, top: box.words.y, minWidth: box.logo.w - 24 }}><p style={{ fontSize: big }}>演奏で戦う RPG</p>{trial ? <span className="bqtt-tag" data-beat-quest-trial-badge>体験版<i />第1章</span> : null}</div>
        {menu ? <div className="bqtt-act bqtt-menu" style={{ left: box.btn.x, top: box.btn.y, width: box.btn.w }} onClick={(e) => e.stopPropagation()}>{menu}</div> : <div className="bqtt-act" style={{ left: box.btn.x, top: box.btn.y, width: box.btn.w }}><PlateButton data-beat-quest-opening-go data-ui-se="decide" disabled={phase === 'wait'} onClick={(e) => { if (e && e.stopPropagation) e.stopPropagation(); void go(); }}>{cont ? <span>つづきから<small>{cont}</small></span> : 'はじめから'}</PlateButton></div>}
      </> : null}
      {line && box ? <p className="bqtt-line" data-beat-quest-trip-line style={{ top: box.H * (box.wide ? 0.1 : 0.17), fontSize: lineSize }}>{BQ_TRIP_LINE}</p> : null}
      {onBack ? <button type="button" className="bqtt-skip bqtt-back" data-beat-quest-title-back onClick={(e) => { e.stopPropagation(); r.over = true; hush(); try { if (r.back) Audio_.playBGM(r.back); } catch (_) {} onBack(); }}>← 戻る</button> : null}
      <div className="bqtt-top" onClick={(e) => e.stopPropagation()}>
        {again || phase === 'trip' ? <button type="button" data-beat-quest-opening-skip className="bqtt-skip" onClick={finish}>スキップ</button> : null}
        {phase !== 'trip' ? top : null}
        {typeof beatQuestTurnButton === 'function' ? beatQuestTurnButton() : null}
      </div>
    </div>
  );
};
