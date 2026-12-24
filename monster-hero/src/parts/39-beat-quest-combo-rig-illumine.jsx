// ── 合体技の場面: イルミネの切り分け ──
// 座標は元の立ち絵(792×916)。手はドレスの中なので、腕は動かさない。耳・左右の長いひも・体の傾きと回りで動きを出す
const BEAT_QUEST_ILLUMINE_RIG = Object.freeze({ box: [0, 0, 792, 916], parts: [
  ['rl', [0, 370, 150, 395, 212, 440, 206, 490, 130, 535, 128, 560, 62, 640, 75, 668, 130, 692, 168, 704, 178, 880, 0, 880], [180, 450]], ['rr', [792, 370, 640, 395, 570, 440, 580, 490, 654, 535, 656, 560, 730, 610, 725, 660, 660, 692, 628, 704, 620, 880, 792, 880], [610, 450]],
  ['body', [300, 135, 318, 112, 345, 98, 390, 88, 438, 98, 470, 112, 486, 135, 625, 225, 625, 300, 675, 380, 670, 400, 575, 440, 582, 488, 660, 532, 740, 590, 735, 660, 660, 694, 560, 775, 480, 780, 470, 916, 300, 916, 300, 780, 215, 770, 205, 720, 130, 694, 70, 670, 58, 640, 125, 562, 125, 532, 208, 488, 216, 440, 140, 400, 140, 380, 160, 300, 155, 225], [390, 900]],
  ['el', [240, 0, 268, 0, 306, 34, 346, 88, 344, 130, 312, 136, 288, 118, 262, 80], [328, 122]], ['er', [534, 0, 506, 0, 474, 34, 434, 88, 434, 130, 466, 136, 494, 118, 520, 80], [450, 122]]] });
// 目だけの絵(まっ暗な中で光る)と、体の影だけの絵。染めた目の色がそのまま出る
const beatQuestIllumineShade = (o) => { if (!o) return null; const W = 396, H = 458, k = 0.5, box = (fn) => { const c = document.createElement('canvas'); c.width = W; c.height = H; fn(c.getContext('2d')); return c; }, put = (g) => g.drawImage(o.im, ...o.r, 0, 0, W, H);
  const eyes = box((g) => { g.beginPath(); for (const [x, a] of [[344, -0.3], [430, 0.3]]) { g.ellipse(x * k, 254 * k, 20 * k, 23 * k, a, 0, 7); g.closePath(); } g.clip(); put(g); }), sil = box((g) => { put(g); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#12061c'; g.fillRect(0, 0, W, H); });
  return { eyes, sil: { im: sil, r: [0, 0, W, H] } }; };
// どの子でも: 影だけの絵(床と壁に落とす)
const beatQuestSceneShade = (o, col = '#12061c') => { if (!o) return null; const k = Math.min(1, 420 / Math.max(o.r[2], o.r[3])), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(o.r[2] * k)); c.height = Math.max(1, Math.round(o.r[3] * k)); const g = c.getContext('2d'); g.drawImage(o.im, ...o.r, 0, 0, c.width, c.height); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return { im: c, r: [0, 0, c.width, c.height] }; };
