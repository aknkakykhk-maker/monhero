// 神殿の儀式の演出と魂格オーラの描く所(2026-12-22 社長「円盤石再生とか合体とか…全部改良してね」「こんかくオーラももっとよくしたい」)。
// 画面の部品は 43-rite-fx.jsx。ここは絵を描くだけで、保存・確率・費用には触らない。JSX を使わない(見本ページからもそのまま読むため)。
// 絵の追加なし: 祭壇の絵・社長が用意した魂格の炎5枚・モンスターの絵だけを使う。モンスターは位置・大きさ・明るさだけを変える(体は動かさない)。
const RITE_TAU = Math.PI * 2;
const riteClamp = (v) => Math.max(0, Math.min(1, v));
const riteSeg = (t, a, b) => riteClamp((t - a) / (b - a));
const riteOut = (v) => 1 - Math.pow(1 - v, 3);
const riteBack = (v) => 1 + 2.2 * Math.pow(v - 1, 3) + 1.2 * Math.pow(v - 1, 2);
const riteRnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const riteCanvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const riteImage = (src) => new Promise((ok, ng) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ng(new Error('rite image')); i.src = src; });
const RITE_RAINBOW = ['#ff8fa0', '#ffe08a', '#a0f5b0', '#8ad2ff', '#d0a8ff'];
const riteConic = (x, cx, cy, a = 0) => { const g = x.createConicGradient(a, cx, cy); [...RITE_RAINBOW, RITE_RAINBOW[0]].forEach((k, i) => g.addColorStop(i / 5, k)); return g; };
// ひし形の欠片(魂格の炎の絵にある形)
const riteShard = (c, x, y, r, q = 2.1) => { c.beginPath(); c.moveTo(x, y - r * q); c.lineTo(x + r, y); c.lineTo(x, y + r * q); c.lineTo(x - r, y); c.fill(); };

// ダイヤ(面のある宝石の形)
const riteGem = (c, x, y, r, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); const p = [[-1, -.35], [-.5, -.9], [.5, -.9], [1, -.35], [0, 1.05]]; c.beginPath(); p.forEach(([u, v], i) => (i ? c.lineTo(u * r, v * r) : c.moveTo(u * r, v * r))); c.closePath(); const g = c.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#f2feff'); g.addColorStop(.45, '#7be4ff'); g.addColorStop(1, '#1f8fd0'); c.fillStyle = g; c.fill(); c.lineWidth = Math.max(.6, r * .09); c.strokeStyle = '#f4feff'; c.stroke(); c.beginPath(); c.moveTo(-r, -.35 * r); c.lineTo(r, -.35 * r); c.moveTo(-.4 * r, -.35 * r); c.lineTo(0, r); c.lineTo(.4 * r, -.35 * r); c.stroke(); c.restore(); };

// 面のある立体の星。spin = 縦の軸で回る角度。color が null なら虹
const riteShade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (v) => Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const riteStar = (c, x, y, r, color, spin = 0) => {
  const p = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? .46 : 1; return [Math.cos(a) * q * r, Math.sin(a) * q * r]; }), sx = Math.cos(spin), line = () => { c.beginPath(); p.forEach(([u, v], i) => (i ? c.lineTo(u, v) : c.moveTo(u, v))); c.closePath(); };
  c.save(); c.globalCompositeOperation = 'source-over'; c.translate(x, y); c.scale(Math.abs(sx) < .08 ? .08 : sx, 1); c.lineJoin = 'round';
  c.save(); c.translate(0, r * .1); line(); c.lineWidth = r * .24; c.strokeStyle = '#4a2c06'; c.stroke(); c.restore(); line(); c.lineWidth = r * .22; const g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#fff6cf'); g.addColorStop(.45, '#f0bf4c'); g.addColorStop(1, '#9a6216'); c.strokeStyle = g; c.stroke();
  for (let i = 0; i < 10; i += 1) { const [a, b] = [p[i], p[(i + 1) % 10]], base = color || RITE_RAINBOW[(i >> 1) % 5], lit = i % 2 ? [-.42, -.3, -.2, -.34, -.5][i >> 1] : [.12, .1, -.12, .3, .5][i >> 1]; c.beginPath(); c.moveTo(0, 0); c.lineTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.closePath(); c.fillStyle = riteShade(base, sx < 0 ? -lit * .7 : lit); c.fill(); c.lineWidth = .6; c.strokeStyle = c.fillStyle; c.stroke(); }
  c.strokeStyle = '#ffffffb0'; c.lineWidth = Math.max(.7, r * .035); c.beginPath(); for (let i = 0; i < 10; i += 2) { c.moveTo(0, 0); c.lineTo(p[i][0] * .92, p[i][1] * .92); } c.stroke();
  c.restore();
};

// ==== 魂格オーラ ====
// 足もとから体に沿って立ちのぼる「気」(2026-12-22 社長「超サイヤ人みたいなオーラの感じ」→ 案A 太い炎・冠なし・Ⅰ〜Ⅴ同じ形)。
//   描く順: ①鋭い炎を白い形で置く ②その形の中だけに、上へ流れる色の帯を1回塗る ③内側へ白い芯 ④稲妻(Ⅳ・Ⅴ)と光の粒。絵のファイルは使わない
//   升(1辺 W)の中で、体の左右は .29〜.71、足もとは .95。canvas には横の中ほど(SOUL_AURA_CUT)だけを写す
const SOUL_AURA_CUT = .62;
const SOUL_AURA_TINT = ['', '#7cc4ff', '#ffe27a', '#86f0a4', '#ffa08a', '#ffffff'];
const SOUL_AURA_SIZE = [0, .74, .82, .88, .95, 1]; // 段階が上がるほど背が高い
const SOUL_AURA_HUE = [null,
  [[20, 80, 255], [60, 160, 255], [120, 225, 255], [60, 160, 255], [30, 100, 255], [20, 60, 220]],
  [[255, 150, 0], [255, 200, 20], [255, 240, 110], [255, 205, 30], [255, 165, 0], [240, 125, 0]],
  [[0, 170, 60], [40, 220, 80], [170, 255, 130], [60, 225, 90], [0, 185, 70], [0, 145, 70]],
  [[220, 10, 20], [255, 50, 30], [255, 160, 60], [255, 70, 30], [230, 20, 25], [180, 0, 30]],
  [[255, 40, 96], [255, 128, 24], [255, 226, 44], [52, 236, 112], [40, 176, 255], [142, 70, 255]]];
// 立っている炎 [根元x(中心から), 根元y, 長さ, 太さ, 傾き(+で外へ)]。右側だけ書き、左は写して長さを変える
const SOUL_AURA_FLAMES = [[.02, .66, .62, .20, -.02], [.085, .70, .52, .19, .02], [.14, .80, .50, .19, .05], [.165, .90, .46, .18, .10], [.13, .945, .36, .17, .24], [.09, .95, .20, .13, .62]];
// 先の鋭い、少し反った炎1本。ぼかしは使わず、細くした形を重ねて縁をやわらげる。core = 内側の白い芯
const soulAuraFlame = (w, h, core) => {
  const c = riteCanvas(w, h), x = c.getContext('2d'), n = core ? 9 : 5;
  for (let i = 0; i < n; i += 1) {
    const k = 1 - i / n * (core ? .8 : .28), W = w * .46 * k, H = h * (.985 - (1 - k) * .3), cx = w / 2, by = h * .985; x.globalAlpha = core ? .2 : [.22, .4, .7, 1, 1][i]; x.fillStyle = '#fff';
    x.beginPath(); x.moveTo(cx + w * .34, by - H); x.bezierCurveTo(cx + w * .2, by - H * .84, cx - W * .25, by - H * .74, cx - W * .74, by - H * .46); x.bezierCurveTo(cx - W * 1.1, by - H * .24, cx - W * .7, by, cx, by); x.bezierCurveTo(cx + W * .7, by, cx + W * 1.12, by - H * .22, cx + W * .9, by - H * .42); x.bezierCurveTo(cx + W * .7, by - H * .58, cx + w * .24, by - H * .74, cx + w * .34, by - H); x.fill();
  }
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#000'); g.addColorStop(.6, '#000'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, w, h); return c;
};
let soulAuraShared = null; // 炎・芯・光。どの段階も同じ物を使う(合わせて約0.13MB)
const soulAuraBake = (stage) => {
  if (!soulAuraShared) {
    const glow = riteCanvas(64), g = glow.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.45, '#fffb'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    soulAuraShared = { glow, flame: soulAuraFlame(72, 240, false), core: soulAuraFlame(56, 200, true) };
  }
  // 縦に一巡する色の帯。左右で少しずらして、しま模様に見せない
  const hue = SOUL_AURA_HUE[stage], strip = riteCanvas(48, 192), x = strip.getContext('2d'), d = x.createImageData(48, 192);
  for (let j = 0; j < 192; j += 1) for (let i = 0; i < 48; i += 1) { const u = ((j / 192 + .09 * Math.sin(i / 48 * RITE_TAU) + .05 * Math.sin(i / 48 * RITE_TAU * 2 + 1)) % 1 + 1) % 1 * 6, a = hue[u | 0], b = hue[((u | 0) + 1) % 6], f = u % 1, q = (j * 48 + i) * 4; for (let c = 0; c < 3; c += 1) d.data[q + c] = a[c] + (b[c] - a[c]) * f; d.data[q + 3] = 255; }
  x.putImageData(d, 0, 0); return { stage, strip, ...soulAuraShared };
};
const soulAuraCache = new Map(); // 段階 → { bank, use, drop }
const soulAuraTake = (stage) => { let e = soulAuraCache.get(stage); if (!e) { e = { use: 0, bank: soulAuraBake(stage), drop: 0 }; soulAuraCache.set(stage, e); } e.use += 1; clearTimeout(e.drop); return e; };
// 使う子がいなくなって20秒たったら手放す(画面を行き来するたびに作り直さない)
const soulAuraGive = (stage) => {
  const e = soulAuraCache.get(stage); if (!e) return; e.use -= 1; if (e.use > 0) return;
  e.drop = setTimeout(() => { if (e.use > 0) return; soulAuraCache.delete(stage); e.bank.strip.width = e.bank.strip.height = 0; if (!soulAuraCache.size && soulAuraShared) { for (const c of Object.values(soulAuraShared)) c.width = c.height = 0; soulAuraShared = null; } }, 20000);
};
// show.rise = 立ちのぼり具合(0 = まだ無い・1 = いつもの高さ・1より大きいと噴き上がる)。魂格進化の演出で使う
const soulAuraDraw = (x, W, b, t, seed, sparks, show = null) => {
  const rise = show ? show.rise : 1, { stage, strip, glow, flame, core } = b, Z = SOUL_AURA_SIZE[stage] * rise, ox = -W * (1 - SOUL_AURA_CUT) / 2;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, W, W); if (rise <= .02) return;
  x.setTransform(1, 0, 0, Z, ox, W * .95 * (1 - Z));
  const put = (img, cx, by, w, h, rot, side, a) => { x.globalAlpha = a; x.save(); x.translate(cx * W, by * W); x.rotate(rot); if (side < 0) x.scale(-1, 1); x.drawImage(img, -w * W / 2, -h * W, w * W, h * W); x.restore(); };
  const stand = (img, kw, kh, a) => SOUL_AURA_FLAMES.forEach(([px, py, len, wid, lean], i) => { for (const s of [-1, 1]) {
    const f = .15 * (.6 * Math.sin(t / 74 + i * 2.4 + s * 1.1 + seed * 9) + .4 * Math.sin(t / 41 + i * 5.1 + s * 2.3)) + .16 * (riteRnd(i * 2 + (s > 0 ? 1 : 0) + 4) - .55);
    put(img, .5 + s * px, py, wid * kw * (1 - f * .5), len * kh * (1 + f), s * (lean + .025 * Math.sin(t / 130 + i * 1.7 + s)), s, a);
  } });
  // ちぎれて昇る炎の先
  const shed = (img, kw, kh, a) => { for (let i = 0; i < 4 + stage; i += 1) { const v = t / (520 + (i * 67) % 260) + i * .381 + seed, p = v - Math.floor(v), s = i % 2 ? 1 : -1, r = (i * .618 + Math.floor(v) * .37) % 1, px = .03 + .2 * r; put(img, .5 + s * px * (1 - .3 * p), .34 + .4 * r - .36 * p, .1 * kw * (1 - .55 * p), (.15 + .1 * Math.sin(p * Math.PI)) * kh, s * .05, s, a * Math.min(1, p * 5) * Math.pow(1 - p, .7)); } };
  x.globalAlpha = 1; x.drawImage(glow, W * .245, W * .895, W * .51, W * .085); x.globalAlpha = .5; x.drawImage(glow, W * .26, W * .2, W * .48, W * .78); stand(flame, 1, 1, 1); shed(flame, 1, 1, 1);
  x.globalCompositeOperation = 'source-atop'; x.globalAlpha = 1; { const H = W * .95, o = (t / 1500 % 1) * H; for (const y of [-o, H - o]) x.drawImage(strip, 0, y, W, H + 1); }
  x.globalCompositeOperation = 'source-over'; x.globalAlpha = .72; x.drawImage(glow, W * .33, W * .91, W * .34, W * .055); x.globalAlpha = .55; x.drawImage(glow, W * .3, W * .36, W * .4, W * .6); stand(core, .5, .8, .9); shed(core, .4, .7, .72);
  x.setTransform(1, 0, 0, 1, ox, 0);
  if (stage > 3) { // 稲妻: ときどき、体の横を短く走る
    const v = t / 620 + seed * 3, slot = Math.floor(v), k = v - slot;
    if (riteRnd(slot + 3) > .38 && k < .27) { const s = riteRnd(slot + 9) > .5 ? 1 : -1; let px = .5 + s * (.16 + .05 * riteRnd(slot)), y = .86 - .2 * riteRnd(slot + 5); x.beginPath(); x.moveTo(px * W, y * W); for (let i = 0; i < 7; i += 1) { px += s * (riteRnd(slot * 7 + i) - .5) * .085; y -= .03 + .035 * riteRnd(slot * 5 + i); x.lineTo(px * W, y * W); if (i === 3) { x.lineTo((px + s * .05) * W, (y - .035) * W); x.moveTo(px * W, y * W); } } x.lineJoin = 'miter'; x.globalAlpha = 1 - k * 2.4; x.strokeStyle = stage === 5 ? '#9fe2ff' : '#ffd0a0'; x.lineWidth = W * .014; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = W * .006; x.stroke(); }
  }
  // 足もとから舞い上がる光の粒
  for (let i = 0; i < (sparks ? 14 : 5); i += 1) { const v = t / (900 + i * 83) + i * .37 + seed, p = v - Math.floor(v), s = i % 2 ? 1 : -1, px = .5 + s * (.12 + .15 * ((i * .618) % 1)) * (1 + .12 * Math.sin(p * 7 + i)), y = .95 - .85 * p * p - .05 * p, r = W * (.005 + .005 * ((i * .37) % 1)) * (1.2 - .6 * p); x.globalAlpha = Math.sin(Math.PI * Math.min(1, p * 1.1)); x.fillStyle = stage === 5 ? RITE_RAINBOW[i % 5] : SOUL_AURA_TINT[stage]; riteShard(x, px * W, y * W, r * 1.5, 1.9); x.fillStyle = '#fff'; riteShard(x, px * W, y * W, r * .8, 1.9); }
  x.globalAlpha = 1;
};
// 動かす時計は全部で1つ。見えている子だけを、1秒に18回ほど描く
const soulAuraLive = new Set(); let soulAuraRaf = 0, soulAuraLast = 0;
const soulAuraTick = (t) => {
  soulAuraRaf = 0; if (!soulAuraLive.size) return;
  if (Math.abs(t - soulAuraLast) > 54 && document.visibilityState !== 'hidden') { soulAuraLast = t; const rite = document.querySelector('.mh-rite'); for (const a of soulAuraLive) if (a.seen && a.e.bank && (!rite || rite.contains(a.x.canvas))) soulAuraDraw(a.x, a.W, a.e.bank, t, a.seed, a.sparks, a.show); }
  soulAuraRaf = requestAnimationFrame(soulAuraTick);
};
// px = 升の1辺の画素。still = 止め絵(動きを減らす設定)
const soulAuraMount = (canvas, { stage, px = 300, seed = 0, sparks = false, still = false, show = null }) => {
  canvas.width = Math.round(px * SOUL_AURA_CUT); canvas.height = px;
  const a = { x: canvas.getContext('2d'), W: px, seed, sparks, show, seen: true, e: soulAuraTake(stage) }; let io = null;
  soulAuraDraw(a.x, px, a.e.bank, 2140 - seed * 1000, seed, sparks, still && show ? { rise: 1 } : show);
  if (!still) { soulAuraLive.add(a); if (!soulAuraRaf) soulAuraRaf = requestAnimationFrame(soulAuraTick); if (typeof IntersectionObserver === 'function') { io = new IntersectionObserver((r) => { a.seen = r[r.length - 1].isIntersecting; }); io.observe(canvas); } }
  return () => { soulAuraLive.delete(a); if (io) io.disconnect(); soulAuraGive(stage); canvas.width = canvas.height = 0; };
};

// ==== 円盤石の再生 ====
// 円盤石はCDからモンスターを再生できることが元(社長)。正面を向いた面のまま回るのが主役。
//   ゆっくり回り始める → 加速 → 最高速(虹の照り返しが強まり、縁の光の尾が輪になるまで伸びる) 〜1880 → ぴたりと止まって静まる 〜2080 → 光の柱 → 現れる → 結果 〜3000(とびきりは +600)。
//   2026-12-22 社長「もっと長く回す」
// 時刻だけで絵が決まるので、途中で押したら最後の形へ飛ばせる。回すのは、彫りのある内側の面(縁は光を受けたまま動かさない = 継ぎ目がずれない)
const RITE_DISC = { src: 'images/home/temple-altar.webp', size: 1600, cx: 816, cy: 460, face: 347, rim: 412 };
// 円盤だけを使う所(riteSpinDiscMount)の小さい写し。祭壇の絵の (410,60) から 824×824 を切り出し、縁の丸の外を透明にしただけ(縮めない・描き直さない)。550KB を丸ごと読まないため
//   値の意味は RITE_DISC と同じ(cx・cy・face = 回す面 / rx・ry・rim = 縁)。祭壇の絵を替えたら、同じ所を切り出し直す
const RITE_DISC_ONLY = { src: 'images/home/temple-disc.webp', size: 824, cx: 406, cy: 400, face: 347, rx: 412, ry: 412, rim: 412 };
const RITE_TONE = [['#c9efff', '#54bcff'], ['#fff0b4', '#ffb52e'], ['#ffffff', '#ff9ad8']];
const RITE_SPIN = { up: 1880, stop: 130, hush: 70, out: 920, turns: 9, extra: 600, grow: .66 };
// 個体の出来(4つの能力の、出る幅の中の位置の平均)。見せ方だけに使う。0 = ふつう / 1 = 上出来 / 2 = とびきり
const riteDiscTier = (masu, base) => {
  const s = masu && masu.individualStats; if (!s || !base) return 0;
  const v = [['hp', 'baseHp'], ['atk', 'baseAtk'], ['def', 'baseDef'], ['guts', 'baseGuts']].map(([k, b]) => { const n = Number(base[b]); return n > 0 && Number.isFinite(Number(s[k])) ? riteClamp((Number(s[k]) / n - .9) / .2) : .5; });
  const q = v.reduce((a, b) => a + b, 0) / v.length; return q >= .78 ? 2 : q >= .65 ? 1 : 0;
};
const riteDiscTime = (tier) => { const up = RITE_SPIN.up + (tier === 2 ? RITE_SPIN.extra : 0), burst = up + RITE_SPIN.stop + RITE_SPIN.hush; return { up, stop: up + RITE_SPIN.stop, burst, end: burst + RITE_SPIN.out }; };
// ---- ほかの担当も使う部品(ビートの結果・カードのパックなど) ----
// 円盤の面を作る。face・blur・sheen は置き先の canvas、F は1辺の画素。返す lit が、彫りの溝の光(色つき)。
//   ★回す中心は、絵の (816,460)・半径 347 の内側の面だけ。縁(中心 822,472・半径 412)は回さない(厚みと影ががたつく)
const riteRest = () => new Promise((ok) => setTimeout(ok, 0)); // 準備を小分けにして、手を止めない
const riteSheen = () => {
  // CDの照り返し: 光は動かず面だけが回るので、虹の帯は同じ向きに残って、ふるえる
   const B = 260, sheen = riteCanvas(B), x = sheen.getContext('2d'), ramp = x.createLinearGradient(0, 0, 40, 0); ['#ff9ac4', '#ffc2a0', '#ffeeaa', '#b4f5cf', '#9adcff', '#a9b4ff', '#e2a8ff'].forEach((c, i) => ramp.addColorStop(i / 6, c)); x.fillStyle = ramp; x.fillRect(0, 0, 40, 1); const cd = x.getImageData(0, 0, 40, 1).data, CD = Array.from({ length: 40 }, (_, i) => `rgb(${cd[i * 4]},${cd[i * 4 + 1]},${cd[i * 4 + 2]})`); x.clearRect(0, 0, 40, 1); x.translate(B / 2, B / 2); for (const [a0, w, al] of [[-.95, .5, .85], [2.2, .5, .75], [.35, .24, .4], [3.5, .24, .4]]) for (let i = 0; i < 40; i += 1) { const u = i / 39, a = a0 + (u - .5) * w * 2; x.globalAlpha = al * Math.pow(Math.sin(u * Math.PI), 1.7) * .42; x.strokeStyle = CD[Math.round(u * 39)]; x.lineWidth = B * .5 * w / 12; x.beginPath(); x.moveTo(Math.cos(a) * B * .07, Math.sin(a) * B * .07); x.lineTo(Math.cos(a) * B * .49, Math.sin(a) * B * .49); x.stroke(); }
    x.globalCompositeOperation = 'destination-out'; x.lineWidth = .8; x.strokeStyle = '#000'; x.globalAlpha = .4; for (let r = 14; r < B / 2; r += 5) { x.beginPath(); x.arc(0, 0, r, 0, RITE_TAU); x.stroke(); } 
  return sheen;
};
// 円盤の下ごしらえ(面・溝の型・虹の帯)。神殿の画面にいる間に作っておくと、始まる時に手が止まらない。離れたら手放す
let riteReady = null; // { F, face, mask, sheen }
const riteCool = () => { const w = riteReady; riteReady = null; if (w) for (const c of [w.face, w.mask, w.sheen]) { c.width = 0; c.height = 0; } };
const riteFace = async (img, F, D = RITE_DISC) => {
  const face = riteCanvas(F), x = face.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.beginPath(); x.arc(F / 2, F / 2, F / 2 - .5, 0, RITE_TAU); x.clip(); x.drawImage(img, D.cx - D.face, D.cy - D.face, D.face * 2, D.face * 2, 0, 0, F, F); await riteRest();
  // 彫りの溝(絵の暗い所)だけを拾う。行を分けて、手を止めない
  const mask = riteCanvas(F), m = mask.getContext('2d'), step = Math.ceil(F / 6);
  for (let y0 = 0; y0 < F; y0 += step) { const h = Math.min(step, F - y0), d = x.getImageData(0, y0, F, h), p = d.data; for (let y = 0; y < h; y += 1) for (let q = 0; q < F; q += 1) { const i = (y * F + q) * 4, r = Math.hypot(q - F / 2, y + y0 - F / 2) / (F / 2), l = p[i] * .5 + p[i + 1] * .4 + p[i + 2] * .1; p[i] = p[i + 1] = p[i + 2] = 255; p[i + 3] = 255 * riteClamp((112 - l) / 38) * riteClamp((.985 - r) / .02); } m.putImageData(d, 0, y0); await riteRest(); }
  return { F, face, mask, sheen: riteSheen() };
};
const riteWarm = async (F = 480) => { if (riteReady) return; try { const img = await riteImage(RITE_DISC.src), w = await riteFace(img, F); if (riteReady) return; riteReady = w; } catch (_) { /* 作れなくても、始まる時に作る */ } };
const riteDiscLayers = async (img, { F: want, tone, rainbow = false, face, blur, sheen, spins = true, D = RITE_DISC }) => {
  let F = want; const own = riteReady && Math.abs(riteReady.F - F) < 130 ? null : await riteFace(img, F, D), w = own || riteReady; F = w.F; const { mask } = w;
  face.width = face.height = F; face.getContext('2d').drawImage(w.face, 0, 0); await riteRest();
  const tint = (col) => { const c = riteCanvas(F), x = c.getContext('2d'); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = rainbow ? riteConic(x, F / 2, F / 2) : col; x.fillRect(0, 0, F, F); return c; };
  const lit = riteCanvas(F), lx = lit.getContext('2d'); { const im = tint(tone[1]), a = riteCanvas(F / 6), b = riteCanvas(F / 14); a.getContext('2d').drawImage(im, 0, 0, a.width, a.width); b.getContext('2d').drawImage(a, 0, 0, b.width, b.width); lx.imageSmoothingQuality = 'high'; lx.drawImage(b, -5, -5, F + 10, F + 10); lx.drawImage(a, 0, 0, F, F); lx.drawImage(tint(tone[0]), 0, 0); }
  if (!spins) { if (own) for (const c of [own.face, own.mask, own.sheen]) { c.width = 0; c.height = 0; } return lit; } // 回らない儀式では、速いときの面と虹の照り返しは要らない
  await riteRest();
  // 速いときの面 = 少しずつ回して重ねた物(ぼかしは使わない)
  { const B = Math.min(F, 320); blur.width = blur.height = B; const x = blur.getContext('2d'); x.translate(B / 2, B / 2); for (let i = 0; i < 28; i += 1) { x.rotate(RITE_TAU / 28); x.globalAlpha = 1 / (i + 1); x.drawImage(face, -B / 2, -B / 2, B, B); x.globalAlpha = .06; x.globalCompositeOperation = 'lighter'; x.drawImage(lit, -B / 2, -B / 2, B, B); x.globalCompositeOperation = 'source-over'; } }
  if (sheen) { sheen.width = sheen.height = w.sheen.width; sheen.getContext('2d').drawImage(w.sheen, 0, 0); }
  if (own) for (const c of [own.face, own.mask, own.sheen]) { c.width = 0; c.height = 0; }
  return lit;
};
// モンスターの白い影を1枚に焼く(filter を毎コマ計算させない)。canvas を箱いっぱいに置き、足元をそろえる
const riteWhite = async (canvas, src, w, h) => { const im = await riteImage(src), k = Math.min(w / im.naturalWidth, h / im.naturalHeight), iw = im.naturalWidth * k, ih = im.naturalHeight * k, q = Math.min(1.5, window.devicePixelRatio || 1); canvas.width = Math.max(1, Math.round(iw * q)); canvas.height = Math.max(1, Math.round(ih * q)); const x = canvas.getContext('2d'); x.setTransform(q, 0, 0, q, 0, 0); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, iw, ih); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); };
// 正面のまま回して止める円盤。box の中の data-disc="rim|face|blur|sheen|glow" を動かす。
//   run(p) … p = 0〜1 の進み。easing='stop'(速く始まり、減速して止まる)/ 'rise'(ゆっくり → 加速 → 急に止まる)。どちらも必ず元の向きで止まる
const riteSpinDiscMount = async (box, { size, tone = 'blue', turns = 3, easing = 'stop' }) => {
  const D = RITE_DISC_ONLY, el = (n) => box.querySelector(`[data-disc="${n}"]`), img = await riteImage(D.src), px = Math.min(2, window.devicePixelRatio || 1), k = size / (D.rim * 2), want = Math.round(Math.min(480, D.face * 2, D.face * 2 * k * px));
  const rim = el('rim'), face = el('face'), blur = el('blur'), sheen = el('sheen'), glow = el('glow'), P = Math.round(Math.min(D.rim * 2, size * px)), { rx, ry } = D;
  rim.width = rim.height = P; const x = rim.getContext('2d'); x.imageSmoothingQuality = 'high'; x.beginPath(); x.arc(P / 2, P / 2, P / 2 - 1, 0, RITE_TAU); x.clip(); x.drawImage(img, rx - D.rim, ry - D.rim, D.rim * 2, D.rim * 2, 0, 0, P, P);
  const lit = await riteDiscLayers(img, { F: want, tone: RITE_TONE[{ blue: 0, gold: 1, rainbow: 2 }[tone] || 0], rainbow: tone === 'rainbow', face, blur, sheen, D }), F = lit.width; img.src = '';
  glow.width = glow.height = F; glow.getContext('2d').drawImage(lit, 0, 0); lit.width = 0;
  for (const e of [face, blur, sheen, glow]) { e.style.left = `${(D.cx - D.face - rx + D.rim) * k}px`; e.style.top = `${(D.cy - D.face - ry + D.rim) * k}px`; e.style.width = e.style.height = `${D.face * 2 * k}px`; }
  rim.style.left = rim.style.top = '0'; rim.style.width = rim.style.height = `${size}px`;
  const rise = .66, vm = 1 / (rise / 3.4 + (.94 - rise) + .03), at = (p) => { if (p >= 1) return [0, 0]; if (easing === 'stop') { const q = 1 - p; return [turns * (1 - q * q * q), q * q]; } if (p < rise) return [turns * vm * rise / 3.4 * Math.pow(p / rise, 3.4), Math.pow(p / rise, 2.4)]; if (p < .94) return [turns * vm * (rise / 3.4 + p - rise), 1]; const u = (p - .94) / .06; return [turns * vm * (rise / 3.4 + .94 - rise + .06 * (u - u * u / 2)), 1 - u]; };
  const run = (p, light = 1) => { const [turn, v] = at(riteClamp(p)), fast = riteClamp((v - .3) / .6), rot = `rotate(${turn}turn)`; face.style.transform = glow.style.transform = blur.style.transform = rot; blur.style.opacity = fast; sheen.style.opacity = riteClamp(.12 + .95 * v); sheen.style.transform = `rotate(${Math.sin(p * 40) * 5 - turn * 9}deg)`; glow.style.opacity = light * (1 - fast * .4); };
  return { run, free: () => { for (const c of [rim, face, blur, sheen, glow]) { c.width = 0; c.height = 0; } } };
};
// 光の柱・放射・足元の輪(奥の canvas へ)。tb = 解き放ってからのミリ秒。o = { X, Y, R, feet, c0, col(i), tier, level(省くと 0) }
const riteBurstLight = (xb, o, tb) => {
  const { X, Y, R, feet, c0, col, tier = 0 } = o;
  const ray = riteSeg(tb, 0, 160) * (1 - riteSeg(tb, 420, 1300) * (tier ? .55 : .85)), n = 14 + tier * 4, by = Y + R * .5;
  if (ray > .01) for (let i = 0; i < n; i += 1) { const a = i / n * RITE_TAU + tb * .00012, w = .035 + riteRnd(i) * .06, L = R * (1.7 + riteRnd(i + 3) * 1.4) * riteOut(riteSeg(tb, 0, 300)); if (L < 1) continue; const g = xb.createRadialGradient(X, by, R * .1, X, by, Math.max(R * .11, L)); g.addColorStop(0, col(i)); g.addColorStop(1, '#0000'); xb.globalAlpha = ray * (.22 + .2 * riteRnd(i + 6)); xb.fillStyle = g; xb.beginPath(); xb.moveTo(X, by); xb.arc(X, by, L, a - w, a + w); xb.fill(); }
  const pil = 1 - riteSeg(tb, 60, 560); if (pil > 0) { const w = R * (.25 + .75 * riteOut(riteSeg(tb, 0, 140))) * (.35 + .65 * pil), g = xb.createLinearGradient(X - w, 0, X + w, 0); g.addColorStop(0, '#0000'); g.addColorStop(.5, c0); g.addColorStop(1, '#0000'); xb.globalAlpha = pil * .85; xb.fillStyle = g; xb.fillRect(X - w, 0, w * 2, feet); }
  for (let i = 0; i < 2 + (tier ? 1 : 0); i += 1) { const q = riteOut(riteSeg(tb, i * 90, 620 + i * 130)); if (q <= 0 || q >= 1) continue; xb.globalAlpha = (1 - q) * .9; xb.strokeStyle = c0; xb.lineWidth = 7 * (1 - q) + .5; xb.beginPath(); xb.ellipse(X, feet - 6, R * (.3 + 1.5 * q), R * (.3 + 1.5 * q) * .24, 0, 0, RITE_TAU); xb.stroke(); }
};
// 不ぞろいな石のかけら(手前の canvas へ)。chip = 石の絵の切れはし
const riteBits = Array.from({ length: 26 }, (_, i) => ({ a: i / 26 * RITE_TAU + riteRnd(i) * .3, q: .5 + riteRnd(i + 9) * .4, z: 4 + Math.pow(riteRnd(i + 5), 2.4) * 17, sp: .8 + riteRnd(i + 3) * 1.1, rot: (riteRnd(i + 7) - .5) * 9, pts: [0, 1, 2, 3, 4].map((k) => { const b = k / 5 * RITE_TAU, r = .45 + riteRnd(i * 5 + k) * .55; return [Math.cos(b) * r * 1.35, Math.sin(b) * r * .8]; }) }));
const riteBurstStones = (xf, o, tb, chip) => {
  const { X, Y, R, c0 } = o, L = riteSeg(tb, 0, 760); if (L >= 1) return;
  for (const q of riteBits) { const r = R * q.q + R * q.sp * riteOut(L) * 1.05; xf.save(); xf.globalCompositeOperation = 'source-over'; xf.globalAlpha = 1 - L * L * L; xf.translate(X + Math.cos(q.a) * r, Y + Math.sin(q.a) * r + 260 * L * L); xf.rotate(q.rot * L); const zz = q.z * (1.1 - .4 * L) * R / 180; xf.beginPath(); q.pts.forEach(([a, b], i) => (i ? xf.lineTo(a * zz, b * zz) : xf.moveTo(a * zz, b * zz))); xf.closePath(); xf.save(); xf.clip(); xf.drawImage(chip, -zz * 1.4, -zz * 1.4, zz * 2.8, zz * 2.8); xf.restore(); xf.globalAlpha *= .45 * (1 + Math.sin(q.a * 9)); xf.fillStyle = '#1b0f08'; xf.fill(); xf.strokeStyle = c0; xf.lineWidth = 1; xf.stroke(); xf.restore(); }
};
// ひし形の欠片が散る(手前の canvas へ)
const riteBurstShards = (xf, o, tb) => {
  const { X, Y, R, col, tier = 0 } = o;
  for (let i = 0; i < 26 + tier * 14; i += 1) { const l = riteSeg(tb, 0, 500 + riteRnd(i) * 600); if (l >= 1) continue; const a = riteRnd(i + 20) * RITE_TAU, r = R * (.3 + (.9 + riteRnd(i + 2) * 1.3) * riteOut(l)); xf.globalAlpha = 1 - l; xf.fillStyle = col(i); xf.save(); xf.translate(X + Math.cos(a) * r, Y + R * .4 + Math.sin(a) * r + 60 * l * l); xf.rotate(a + Math.PI / 2); riteShard(xf, 0, 0, 1.7 + riteRnd(i + 60) * 2, 5 - 3 * l); xf.restore(); }
};

// host の中に置いた要素(data-rite="…")を動かす。W・H は画面の大きさ
// 儀式ごとの時刻(ミリ秒): burst = 解き放つ / end = 結果が出そろう。色は [明るい方, 濃い方]
const RITE_KINDS = {
  disc: { tone: null },
  fusion: { burst: 1160, out: 840, tone: ['#fff1cf', '#ffb35c'], other: ['#d5f0ff', '#5cb8ff'] },
  rebirth: { burst: 820, out: 1500, tone: ['#fff3c4', '#ffb02e'] },
  transcend: { burst: 2480, out: 1560, tone: ['#fff4d0', '#ff9fcb'] },
  soul: { byStage: [[1500, 1150], [1620, 1250], [1760, 1450], [1900, 1650], [2100, 2400]], tone: null }, // 段階が上がるほど長く、Ⅴは輪 → 柱 → 冠が順に現れる
  offering: { burst: 1180, out: 880, tone: ['#d8fbff', '#46d3f2'] },
  donation: { burst: 560, out: 940, tone: ['#fff6d6', '#ffd77a'] },
  reincarnate: { burst: 1330, out: 870, tone: ['#dfe6ff', '#8f9dff'] },
};
const riteTimes = (kind, tier, stage) => { const k = RITE_KINDS[kind], [burst, out] = k.byStage ? k.byStage[Math.max(0, Math.min(4, stage - 1))] : [k.burst, k.out], gap = kind === 'soul' ? 330 : kind === 'transcend' ? 420 : 190; return burst ? { up: burst - gap, stop: burst - gap + 130, burst, end: burst + out } : riteDiscTime(tier); };
const riteDiscMount = async (host, { W, H, tier: rank = 0, bottom = 236, top = 0, kind = 'disc', stage = 0, show = null, count = 1, marks = null, often = false }) => {
  const D = RITE_DISC, el = (n) => host.querySelector(`[data-rite="${n}"]`), T = ((q) => ({ ...q, ready: often && kind === 'rebirth' ? q.burst + 780 : q.end }))(riteTimes(kind, rank, stage)), wide = W > H, plain = kind !== 'disc', spins = kind === 'disc' || kind === 'reincarnate';
  const tier = plain ? (stage === 5 ? 2 : 0) : rank, tone = kind === 'soul' ? [['#d3ecff', '#4aa8ff'], ['#fff6c4', '#ffd02e'], ['#d2ffdc', '#48d978'], ['#ffd9c8', '#ff5a48'], RITE_TONE[2]][stage - 1] : RITE_KINDS[kind].tone || RITE_TONE[tier];
  const img = await riteImage(D.src);
  // 置き場所: 縦は円盤を上に大きく。横は左半分に置く(右は結果の札)
  const area = wide ? W * .54 : W, R = Math.min(area * .47, (H - (wide ? 0 : bottom)) * (wide ? .36 : .31)), s = R / D.rim, X = area / 2, Y = Math.max(R * 1.1 + Math.min(40, top), wide ? H * .4 : (H - bottom) * .36), px = Math.min(2, window.devicePixelRatio || 1);
  const mh = R * 1.55, feet = Y + R * 1.5 > H - (wide ? 8 : bottom) + 14 ? H - (wide ? 8 : bottom) + 14 : Y + R * 1.5;
  const art = el('art'), face = el('face'), blur = el('blur'), glow = el('glow'), sheen = el('sheen'), back = el('back'), front = el('front'), dim = el('dim'), flash = el('flash'), res = el('result'), shade = el('shade'), foot = el('foot'), cams = [el('cam'), el('cam2')], mons = [...host.querySelectorAll('[data-rite="mon"]')];
  const put = (e, x, y, w, h) => { e.style.left = `${x}px`; e.style.top = `${y}px`; e.style.width = `${w}px`; e.style.height = `${h}px`; };
  // 祭壇の絵は、見える分だけを出す大きさで写す(1600×1600 をほどいたまま持たない)
  const ap = Math.min(px, 1.5, 1 / s * 1.02), pad = 24; art.width = Math.round((W + pad * 2) * ap); art.height = Math.round((H + pad * 2) * ap); put(art, -pad, -pad, W + pad * 2, H + pad * 2);
  const ax = art.getContext('2d'); ax.setTransform(ap, 0, 0, ap, pad * ap, pad * ap); ax.imageSmoothingQuality = 'high';
  const ox = X - D.cx * s, oy = Y - D.cy * s, aw = D.size * s; ax.drawImage(img, ox, oy, aw, aw);
  if (oy > -pad) { ax.save(); ax.translate(0, oy); ax.scale(1, -1); ax.drawImage(img, 0, 0, D.size, 220, ox, -1, aw, 220 * s); ax.restore(); } // 絵の上の端より上は、葉の所を折り返してつなぐ
  if (oy > -pad) { const g = ax.createLinearGradient(0, -pad, 0, oy + 46); g.addColorStop(0, '#0f1f14f2'); g.addColorStop(.45, '#0f1f14b0'); g.addColorStop(1, '#0f1f1400'); ax.fillStyle = g; ax.fillRect(-pad, -pad, W + pad * 2, oy + 46 + pad); } // 折り返しの光の筋が山形に見えないよう、上を木かげにする
  // 絵の外(横の低い画面の左右・縦長の画面の下)は、絵の端の色へ溶かす
  const edge = (x0, y0, x1, y1, rx, ry, rw, rh) => { const g = ax.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, '#07100d00'); g.addColorStop(1, '#07100d'); ax.fillStyle = g; ax.fillRect(rx, ry, rw, rh); };
  if (oy + aw < H + pad) edge(0, oy + aw * .8, 0, oy + aw * .98, -pad, oy + aw * .8, W + pad * 2, H + pad);
  if (ox + aw < W + pad) { // 横の低い画面: 絵の右に、同じ絵の森の所を大きく続ける(つなぎ目は溶かす)
    const x0 = ox + aw - R * .5, w = W + pad - x0, h = H + pad * 2, c = riteCanvas(w * ap, h * ap), x = c.getContext('2d'), sw = 340, sh = Math.min(900, sw * h / w);
    x.drawImage(img, 1240, 40, sw, sh, 0, 0, c.width, c.height); x.globalCompositeOperation = 'destination-in'; const g = x.createLinearGradient(0, 0, R * .5 * ap, 0); g.addColorStop(0, '#0000'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); ax.drawImage(c, x0, -pad, w, h); c.width = 0;
  }
  // 回す面
  const want = Math.round(Math.min(480, D.face * 2, D.face * s * 2 * px)), fr = D.face * s;
  for (const e of [face, blur, glow, sheen]) put(e, X - fr, Y - fr, fr * 2, fr * 2);
  const lit = await riteDiscLayers(img, { F: want, tone, rainbow: tier === 2, face, blur, sheen, spins }), F = lit.width;
  const chip = riteCanvas(64); chip.getContext('2d').drawImage(img, D.cx - 60, D.cy + 90, 90, 90, 0, 0, 64, 64); img.src = '';
  glow.width = glow.height = F; const gx = glow.getContext('2d'), DP = 1; for (const c of [back, front]) { c.width = Math.round(W * DP); c.height = Math.round(H * DP); }
  for (const c of cams) c.style.transformOrigin = `${X}px ${Y}px`;
  // 立ち絵の枠は正方形(絵の真ん中をそろえる値が、正方形の枠を前提にしている)。オーラの枠だけ横を1.2倍に取る
  for (const m of [...mons, ...host.querySelectorAll('[data-rite="sub"]')]) put(m, X - mh * .5, feet - mh, mh, mh); for (const m of host.querySelectorAll('[data-rite="aura-from"],[data-rite="aura-to"]')) put(m, X - mh * .6, feet - mh, mh * 1.2, mh);
  const whites = [...host.querySelectorAll('canvas[data-white]')]; await Promise.all(whites.map((c) => { const body = c.parentElement.previousElementSibling, own = body && body.matches('img'), art2 = own ? body : body && body.querySelector('img,canvas'); if (art2) for (const key of ['translate', 'scale', 'objectPosition', ...(own ? [] : ['transform'])]) if (art2.style[key]) c.style[key] = art2.style[key]; return riteWhite( // 絵ごとの大きさ・真ん中の調整(DyedMonsterImage・monsterArtStyle)を、白い影にも写す
    c, c.getAttribute('data-white'), mh, mh).catch(() => {}); })); put(shade, X - mh * .42, feet - mh * .07, mh * .84, mh * .13);
  const [c0, cA] = tone, sub = el('sub'), subs = [...host.querySelectorAll('[data-rite="sub"]')], auraFrom = el('aura-from'), auraTo = el('aura-to'), star = el('star'), word = el('word'), col = (i) => tier === 2 ? RITE_RAINBOW[i % 5] : i % 3 ? cA : c0, xb = back.getContext('2d'), xf = front.getContext('2d');
  // 回る量: 加速(x^2.4)→ 最高速のまま → 急に止まる。速さが途切れないようにつなぎ、最後はちょうど元の向きで止まる
  const turns = (kind === 'reincarnate' ? -4 : RITE_SPIN.turns + (kind === 'disc' && tier === 2 ? 5 : 0)), Ta = T.up * RITE_SPIN.grow, Tc = T.up - Ta, Ts = RITE_SPIN.stop, Vm = 1 / (Ta / 3.4 + Tc + Ts * .45);
  const speed = (t) => (t >= T.stop ? 0 : t < Ta ? Math.pow(t / Ta, 2.4) : t < T.up ? 1 : 1 - (t - T.up) / Ts);
  const angle = (t) => { if (!spins || t >= T.stop) return 0; if (t < Ta) return turns * Vm * Ta / 3.4 * Math.pow(t / Ta, 3.4); const a = Ta / 3.4 * Vm; if (t < T.up) return turns * (a + Vm * (t - Ta)); const u = (t - T.up) / Ts, c = a + Vm * Tc, rest = 1 - c, m = Vm * Ts; return turns * (c + m * u + (3 * rest - 2 * m) * u * u + (m - 2 * rest) * u * u * u); };
  let lastGlow = -1, lastFx = -1e9, paint = true, lastCam = '', lastSheen = -1e9, lastAll = -1e9; const put2 = (e, k, v) => { const c = e.__p || (e.__p = {}); if (c[k] !== v) { c[k] = v; e.style[k] = v; } }; // 光を描く面は1秒に30回まで(円盤と本人の動きは毎コマ)
  const cy = feet - mh * .52, dot = (c, x, y, r, a, k) => { c.globalAlpha = a; c.fillStyle = k; c.beginPath(); c.arc(x, y, r, 0, RITE_TAU); c.fill(); };
  // 合体: 2つの光が回り合いながら近づく。通った跡を帯で残す。p = 0〜1 の進み
  const orbit = (p, side) => { const q = p * p, a = (side > 0 ? 0 : Math.PI) + q * RITE_TAU * 1.75, r = R * .66 * (1 - q * q); return [X + Math.cos(a) * r, cy - R * .34 * p + Math.sin(a) * r * .5]; };
  const fusionPull = (t) => {
    const p = riteSeg(t, 380, T.burst - 90), pal = [tone, RITE_KINDS.fusion.other]; if (t < 200) return;
    for (const sd of [0, 1]) { const [a, b] = pal[sd]; xf.lineCap = 'round'; for (const [w0, al, k] of [[.3, .22, b], [.17, .45, b], [.07, .9, a]]) { const n = 34; for (let i = 0; i < n; i += 1) { const p1 = p - i * .011, p2 = p1 - .0135; if (p2 <= 0) break; const [x1, y1] = orbit(p1, sd ? 1 : -1), [x2, y2] = orbit(p2, sd ? 1 : -1), f = 1 - i / n; xf.globalAlpha = al * f * f; xf.strokeStyle = k; xf.lineWidth = Math.max(.5, R * w0 * f * (.8 + .5 * p)); xf.beginPath(); xf.moveTo(x1, y1); xf.lineTo(x2, y2); xf.stroke(); } }
      const [x, y] = orbit(p, sd ? 1 : -1), h = riteSeg(t, 300, 480), g = xb.createRadialGradient(x, y, 1, x, y, R * .72); g.addColorStop(0, b); g.addColorStop(1, '#0000'); xb.globalAlpha = .6 * h; xb.fillStyle = g; xb.fillRect(x - R, y - R, R * 2, R * 2); }
  };
  // 合体の光の柱に、2色の帯がねじれて昇る
  const helix = (tb) => { const k = 1 - riteSeg(tb, 120, 760); if (k <= 0) return; xb.lineCap = 'round'; for (const sd of [0, 1]) { xb.strokeStyle = sd ? RITE_KINDS.fusion.other[1] : tone[1]; for (const [lw, al] of [[R * .1, .3], [R * .028, 1]]) { xb.lineWidth = lw * k; xb.globalAlpha = al * k; xb.beginPath(); for (let i = 0; i <= 96; i += 1) { const y = feet - (feet + 20) * i / 96 * riteOut(riteSeg(tb, 0, 260)), x = X + Math.sin(i * .175 + tb * .012 + sd * Math.PI) * R * (.3 + .5 * riteSeg(tb, 0, 500)); if (i) xb.lineTo(x, y); else xb.moveTo(x, y); } xb.stroke(); } } };
  // 超越: 上限の輪。3回打たれてひびが入り、最後に砕ける
  const HITS = [520, 1130, 1760], HEAVY = [6, 11, 18], CR = Math.min(mh * .62, area * .46), crackAt = (h, i) => { const a = -Math.PI / 2 + h * 2.2 + i * .9 + riteRnd(h * 7 + i) * .7; return [a, .72 + riteRnd(h * 9 + i) * .16]; };
  const ringArc = (c, a0, a1, r, dx = 0, dy = 0) => { for (const [k, lw, al, st] of [[1, CR * .17, 1, '#4c4a45'], [1, CR * .13, 1, '#8b8577'], [1.045, 2, .9, '#f4d27c'], [.93, 2, .9, '#e0ad45']]) { c.globalAlpha = al * r; c.strokeStyle = st; c.lineWidth = lw; c.beginPath(); c.arc(X + dx, cy + dy, CR * k, a0, a1); c.stroke(); } };
  const capRing = (t) => {
    const inn = riteOut(riteSeg(t, 60, 300)), qk = quake(t); xf.save(); xf.translate(Math.sin(t * .19) * qk * .7, Math.cos(t * .17) * qk * .7); xf.globalCompositeOperation = 'source-over'; xf.lineCap = 'butt'; ringArc(xf, 0, RITE_TAU, inn);
    for (let i = 0; i < 24; i += 1) { const a = i / 24 * RITE_TAU; xf.globalAlpha = inn * .7; xf.strokeStyle = '#2b2822'; xf.lineWidth = i % 3 ? 1.5 : 3; xf.beginPath(); xf.moveTo(X + Math.cos(a) * CR * .96, cy + Math.sin(a) * CR * .96); xf.lineTo(X + Math.cos(a) * CR * 1.02, cy + Math.sin(a) * CR * 1.02); xf.stroke(); } xf.restore();
    // 打ちおろす光。ひびの入る所へ、画面の外から落ちる
    HITS.forEach((at, h) => { const q = riteSeg(t, at - 130, at); if (q <= 0 || q >= 1) return; for (let i = 0; i <= h + 1; i += 1) { const [a] = crackAt(h, i), x1 = X + Math.cos(a) * CR, y1 = cy + Math.sin(a) * CR, d = R * 3.2 * (1 - q), g = xf.createLinearGradient(x1 + Math.cos(a) * d, y1 + Math.sin(a) * d, x1 + Math.cos(a) * (d + R * 1.4), y1 + Math.sin(a) * (d + R * 1.4)); g.addColorStop(0, '#fff'); g.addColorStop(.3, cA); g.addColorStop(1, '#0000'); xf.globalAlpha = 1; xf.strokeStyle = g; xf.lineWidth = R * (.05 + .025 * h); xf.lineCap = 'round'; xf.beginPath(); xf.moveTo(x1 + Math.cos(a) * d, y1 + Math.sin(a) * d); xf.lineTo(x1 + Math.cos(a) * (d + R * 1.4), y1 + Math.sin(a) * (d + R * 1.4)); xf.stroke(); } });
    HITS.forEach((at, h) => { if (t < at) return; const fall = riteSeg(t, at, at + 640); if (fall < 1) { xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 6 + h * 5; i += 1) { const a = crackAt(h, i % (h + 2))[0] + (riteRnd(i + h * 20) - .5) * .5, v = R * (.25 + riteRnd(i + 3) * .7), x = X + Math.cos(a) * (CR + v * riteOut(fall)), y = cy + Math.sin(a) * (CR + v * riteOut(fall)) + 300 * fall * fall, zz = 3 + riteRnd(i + h * 9) * (5 + 3 * h); xf.globalAlpha = 1 - fall * fall; xf.fillStyle = i % 3 ? '#8b8577' : '#4c4a45'; xf.save(); xf.translate(x, y); xf.rotate(riteRnd(i) * 9 * fall); xf.beginPath(); riteBits[i].pts.forEach(([p, q2], n) => (n ? xf.lineTo(p * zz, q2 * zz) : xf.moveTo(p * zz, q2 * zz))); xf.closePath(); xf.fill(); xf.restore(); } xf.restore(); } const q = riteSeg(t, at, at + 260), heat = 1 - .45 * riteSeg(t, at + 60, at + 380) + .7 * riteSeg(t, HITS[2] + 200, T.burst); for (let i = 0; i <= h + 1; i += 1) { const [a] = crackAt(h, i); xf.strokeStyle = i % 2 ? '#fff' : cA; for (const [lw, al] of [[8, .28], [2.6, 1]]) { xf.lineWidth = lw; xf.globalAlpha = Math.min(1, al * heat); xf.beginPath(); for (const fork of [0, .1, -.13]) { let b = a; for (let j = fork ? 3 : 0; j <= 7; j += 1) { const r = CR * (.9 + j * .029); b = a + (riteRnd(h * 31 + i * 7 + j) - .5) * .045 + fork * (j - 3) / 4; xf[j > (fork ? 3 : 0) ? 'lineTo' : 'moveTo'](X + Math.cos(b) * r, cy + Math.sin(b) * r); } } xf.stroke();
        xf.lineWidth = lw * .7; xf.beginPath(); for (let j = 0; j <= 6; j += 1) { const b = a + j * .055 * (i % 2 ? 1 : -1), r = CR * (1 + (riteRnd(h * 17 + i * 5 + j) - .5) * .06); xf[j ? 'lineTo' : 'moveTo'](X + Math.cos(b) * r, cy + Math.sin(b) * r); } xf.stroke(); } }
      if (q < 1) { xb.globalAlpha = (1 - q) * .9; xb.strokeStyle = c0; xb.lineWidth = (9 + 7 * h) * (1 - q) + 1; xb.beginPath(); xb.arc(X, cy, CR * (.35 + .95 * riteOut(q)), 0, RITE_TAU); xb.stroke(); for (let i = 0; i < 9; i += 1) { const a = riteRnd(h * 11 + i) * RITE_TAU, r = CR * (1 + .5 * riteOut(q)); xf.globalAlpha = 1 - q; xf.fillStyle = col(i); riteShard(xf, X + Math.cos(a) * r, cy + Math.sin(a) * r, 2.4); } } });
  };
  const capBreak = (tb) => { const L = riteSeg(tb, 0, 820); if (L >= 1) return; xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i += 1) { const a0 = i / 9 * RITE_TAU + riteRnd(i) * .2, a = a0 + .3, d = R * (.2 + 1.5 * riteOut(L)) * (.7 + riteRnd(i + 4) * .6); xf.save(); xf.translate(X + Math.cos(a) * d, cy + Math.sin(a) * d + 320 * L * L); xf.rotate((riteRnd(i + 2) - .5) * 3 * L); xf.translate(-X, -cy); ringArc(xf, a0, a0 + .52, 1 - L * L); xf.restore(); } xf.restore(); };
  // 超越の柱: 天井まで抜けて、太いまま残ってから細くなる
  const skyPillar = (tb) => { const k = 1 - riteSeg(tb, 700, 1500); if (k <= 0) return; const w = R * (.2 + .95 * riteOut(riteSeg(tb, 0, 200))) * (.25 + .75 * k); for (const [m, a, c] of [[1.5, .45, cA], [.9, .8, c0], [.34, 1, '#ffffff']]) { const g = xb.createLinearGradient(X - w * m, 0, X + w * m, 0); g.addColorStop(0, '#0000'); g.addColorStop(.5, c); g.addColorStop(1, '#0000'); xb.globalAlpha = a * Math.min(1, k * 1.4); xb.fillStyle = g; xb.fillRect(X - w * m, 0, w * m * 2, feet + 6); } for (let i = 0; i < 26; i += 1) { const p = (tb / (420 + riteRnd(i) * 380) + riteRnd(i + 4)) % 1; xb.globalAlpha = k * Math.sin(p * Math.PI); xb.fillStyle = i % 2 ? '#fff' : cA; riteShard(xb, X + (riteRnd(i + 9) - .5) * w * 2, feet * (1 - p), 2 + riteRnd(i) * 2, 7); } };
  // 超越の印: 刻みの輪に「超」の印が4つ。結果のあとも残る
  const crest = (tb) => { const q = riteOut(riteSeg(tb, 820, 1300)); if (q <= 0) return; const HR = Math.min(mh * .66, area * .46) * (1.3 - .3 * q), turn = tb / 11000; xb.save(); xb.translate(X, feet - mh * .53); xb.rotate(turn); xb.strokeStyle = '#ffd98a'; for (const [k, lw, al] of [[1, 9, .22], [1, 2.2, 1], [.87, 1.2, .85]]) { xb.globalAlpha = q * al; xb.lineWidth = lw; xb.beginPath(); xb.arc(0, 0, HR * k, 0, RITE_TAU); xb.stroke(); } for (let i = 0; i < 48; i += 1) { const a = i / 48 * RITE_TAU; xb.globalAlpha = q * (i % 4 ? .5 : 1); xb.lineWidth = i % 4 ? 1 : 2.4; xb.beginPath(); xb.moveTo(Math.cos(a) * HR * .97, Math.sin(a) * HR * .97); xb.lineTo(Math.cos(a) * HR * (i % 4 ? .92 : .88), Math.sin(a) * HR * (i % 4 ? .92 : .88)); xb.stroke(); } xb.restore();
    xb.save(); xb.globalCompositeOperation = 'source-over'; xb.textAlign = 'center'; xb.textBaseline = 'middle'; for (let i = 0; i < 4; i += 1) { const a = turn + (i / 4 + .125) * RITE_TAU, x = X + Math.cos(a) * HR, y = feet - mh * .53 + Math.sin(a) * HR, r = R * .125 * (1.6 - .6 * q); xb.globalAlpha = q; xb.fillStyle = '#3b1d33'; xb.beginPath(); xb.arc(x, y, r, 0, RITE_TAU); xb.fill(); xb.lineWidth = 2; xb.strokeStyle = '#ffe9a0'; xb.stroke(); xb.fillStyle = '#fff3c0'; xb.font = `900 ${Math.round(r * 1.25)}px "Hiragino Mincho ProN","Yu Mincho",serif`; xb.fillText('超', x, y + r * .06); } xb.restore(); };
  // 魂格進化: 開くときの衝撃の輪(段階の数)と、周りへ走る炎の筋
  const soulBlast = (tb) => { const n = stage, by = feet - mh * .42; for (let i = 0; i < n; i += 1) { const q = riteSeg(tb, i * 110, 620 + i * 130); if (q <= 0 || q >= 1) continue; const e = riteOut(q); xb.globalAlpha = 1 - q; xb.strokeStyle = tier === 2 ? RITE_RAINBOW[i % 5] : i % 2 ? c0 : cA; xb.lineWidth = (14 + 3 * stage) * (1 - q) + 1; xb.beginPath(); xb.arc(X, by, R * (.3 + (1.4 + .32 * stage) * e), 0, RITE_TAU); xb.stroke(); }
    const m = 14 + stage * 9; for (let i = 0; i < m; i += 1) { const l = riteSeg(tb, riteRnd(i) * 160, 520 + riteRnd(i) * (300 + stage * 140)); if (l <= 0 || l >= 1) continue; const a = i / m * RITE_TAU + riteRnd(i) * .2, d = R * (.35 + (1.1 + .25 * stage) * riteOut(l)), len = R * (.3 + .08 * stage) * (1 - l); xb.globalAlpha = (1 - l) * .95; xb.strokeStyle = col(i); xb.lineCap = 'round'; xb.lineWidth = (3 + stage * .8) * (1 - l) + .6; xb.beginPath(); xb.moveTo(X + Math.cos(a) * d, by + Math.sin(a) * d); xb.lineTo(X + Math.cos(a) * (d + len), by + Math.sin(a) * (d + len)); xb.stroke(); } };
  // お布施: 捧げたダイヤが降り、本人のまわりで光にほどけて吸い込まれる
  const gemRain = (t) => { xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 22 + rank * 12; i += 1) { const st = riteRnd(i) * 560, fall = riteSeg(t, st, st + 430), pull = riteSeg(t, st + 400, st + 640); if (fall <= 0 || pull >= 1) continue; const x0 = X + (riteRnd(i + 4) - .5) * area * .9, y0 = cy - R * .2 + (riteRnd(i + 7) - .5) * mh * .7, x = x0 + (X - x0) * pull * pull, y = -30 + (y0 + 30) * fall * fall + (cy - y0) * pull * pull; xf.globalAlpha = 1 - pull; riteGem(xf, x, y, (6 + riteRnd(i + 9) * 7) * (1 - .6 * pull), (riteRnd(i + 2) - .5) * 1.4 + fall * 1.6); } xf.restore(); };
  // 寄付: 光になって昇る。連れていくマスモンの数だけ、小さな光も一緒に昇る。入れかわりにダイヤが祭壇へ降りる
  const farewell = (t) => { const n = Math.min(9, Math.max(1, count)); for (let i = 1; i < n; i += 1) { const l = riteSeg(t, 200 + i * 60, 1150 + i * 45); if (l <= 0 || l >= 1) continue; const sd = i % 2 ? 1 : -1, x = X + sd * (R * (.35 + .13 * i)) + Math.sin(l * 7 + i) * 9, y = feet - (feet + 40) * l * l * (1.2 - .2 * l), rr = R * .17, g = xf.createRadialGradient(x, y, 1, x, y, rr); g.addColorStop(0, '#fff'); g.addColorStop(.35, cA); g.addColorStop(1, '#0000'); xf.globalAlpha = Math.sin(l * Math.PI); xf.fillStyle = g; xf.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 40; i += 1) { const l = riteSeg(t, 160 + riteRnd(i) * 620, 700 + riteRnd(i) * 780); if (l <= 0 || l >= 1) continue; xf.globalAlpha = Math.sin(l * Math.PI); xf.fillStyle = col(i); riteShard(xf, X + (riteRnd(i + 5) - .5) * mh * (.9 + l) + Math.sin(l * 6 + i) * 8, feet - mh * riteRnd(i + 8) - l * H * .45, 1.8 + riteRnd(i + 3) * 1.8, 2.6); }
    xf.save(); xf.globalCompositeOperation = 'source-over'; for (let i = 0; i < 12; i += 1) { const l = riteSeg(t, 760 + riteRnd(i) * 300, 1180 + riteRnd(i) * 300); if (l <= 0) continue; const x = X + (riteRnd(i + 6) - .5) * R * 1.5, y = -20 + (feet - 4 + riteRnd(i + 1) * 10 + 20) * l * l; xf.globalAlpha = Math.min(1, l * 4); riteGem(xf, x, y, 6 + riteRnd(i + 2) * 6, (1 - l) * 3 * (riteRnd(i) - .5)); } xf.restore(); };
  // 限界突破: 新しい★が落ちてくる跡
  // 限界突破: 本人を包む結晶の殻(いまの限界)にひびが入って砕け、散った光が新しい星になって、円盤の縁の座へはまる。marks = { list: 星の色(null は虹), at: 新しい星の場所 }
  const SR = Math.min(mh * .64, area * .45), SY = feet - mh * .5, starR = R * .135, seat = (i) => { const a = -Math.PI / 2 + (i - 2) * .42; return [X + Math.cos(a) * R * .9, Y + Math.sin(a) * R * .9 + R * .06]; }, newC = marks ? marks.list[marks.at] : null, glass = newC || '#cfe6ff', bigY = Math.max(R * .5, feet - mh * 1.2);
  // 先のとがった縦長の結晶。段ごとに点を少しずらして三角の面に分ける
  const wall = [[-1.26, 0], [-.92, .5], [-.55, .82], [-.12, .9], [.3, .88], [.66, .74], [.94, .42], [1.1, 0]], knot = wall.map(([y, w], n) => [0, 1, 2, 3].map((c) => { const side = c === 0 || c === 3, u = [-1, -.36, .36, 1][c]; return [w * (u + (side ? 0 : (riteRnd(n * 5 + c) - .5) * .34)), y + (side || !w ? 0 : (riteRnd(n * 7 + c + 3) - .5) * .2)]; }));
  const shell = !marks ? [] : knot.slice(1).flatMap((low, n) => [0, 1, 2].flatMap((c) => { const [a, b, d, e] = [knot[n][c], knot[n][c + 1], low[c], low[c + 1]]; return ((n + c) % 2 ? [[a, b, d], [b, e, d]] : [[a, b, e], [a, e, d]]).filter((t3) => !(n === 0 && t3[0][0] === t3[1][0]) && !(n === 6 && t3[1][0] === t3[2][0] && t3[1][1] === t3[2][1])); })).map((pts, i) => { const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, c3 = (pts[0][1] + pts[1][1] + pts[2][1]) / 3; return { pts, cx, cy: c3, k: riteRnd(i * 3 + 5), a: Math.atan2(c3, cx) }; });
  let seatArt = null, rayArt = null; // 毎コマ描き直さないための控え
  const seats = (t) => { const inn = riteSeg(t, 40, 300); if (!marks || inn <= 0) return;
    if (t > 660) { if (!seatArt) { seatArt = riteCanvas(R * 2.4 * DP, R * 1.1 * DP); const c = seatArt.getContext('2d'); c.setTransform(DP, 0, 0, DP, -(X - R * 1.2) * DP, -(Y - R * 1.1) * DP); drawSeats(1e4, c); } xb.globalCompositeOperation = 'source-over'; xb.globalAlpha = 1; xb.drawImage(seatArt, X - R * 1.2, Y - R * 1.1, R * 2.4, R * 1.1); xb.globalCompositeOperation = 'lighter'; return; }
    drawSeats(t, xb); };
  const drawSeats = (t, c) => { const inn = riteSeg(t, 40, 300); for (let i = 0; i < 5; i += 1) { const [x, y] = seat(i); c.save(); c.globalCompositeOperation = 'source-over'; c.globalAlpha = inn; { const g = c.createRadialGradient(x, y - starR * .3, starR * .2, x, y, starR * 1.35); g.addColorStop(0, '#120b06'); g.addColorStop(.75, '#2f2013'); g.addColorStop(1, '#7a5a30'); c.fillStyle = g; c.beginPath(); c.arc(x, y, starR * 1.32, 0, RITE_TAU); c.fill(); c.lineWidth = 2.6; c.strokeStyle = '#d9a441'; c.stroke(); c.lineWidth = 1.4; c.strokeStyle = '#a07a3c'; c.beginPath(); for (let n = 0; n < 10; n += 1) { const b = -Math.PI / 2 + n * Math.PI / 5, q = (n % 2 ? .46 : 1) * starR; if (n) c.lineTo(x + Math.cos(b) * q, y + Math.sin(b) * q); else c.moveTo(x + Math.cos(b) * q, y + Math.sin(b) * q); } c.closePath(); c.stroke(); } c.restore();
    const had = i === marks.at ? marks.was : marks.list[i], q = riteSeg(t, 180 + i * 60, 380 + i * 60); if (had !== undefined && q > 0) { c.save(); c.globalAlpha = q; riteStar(c, x, y, starR * (1.5 - .5 * riteOut(q)), had); c.restore(); } } };
  const pieces = (c, t, tb) => { const on2 = tb >= 0, L = on2 ? riteSeg(tb, 0, 860) : 0; if (L >= 1) return; const inn = riteOut(riteSeg(t, 60, 340)), hit = [330, 600].reduce((n, at) => n + (t >= at ? 1 : 0), 0), jolt = on2 ? 0 : [330, 600].reduce((n, at) => n + (t < at ? 0 : 7 * Math.pow(1 - riteSeg(t, at, at + 200), 2)), 0) + 3.5 * riteSeg(t, 640, 820);
    c.save(); c.translate(X + Math.sin(t * .21) * jolt, SY + Math.cos(t * .17) * jolt * .6);
    for (const q of shell) { const e = riteOut(L), d = on2 ? SR * (.7 + 1.5 * q.k) * e : SR * .012 * hit * (.4 + q.k), ox = Math.cos(q.a) * d, oy = Math.sin(q.a) * d + 240 * L * L, sc = SR * (1.25 - .25 * inn); c.save(); c.translate(q.cx * sc + ox, q.cy * sc + oy); if (on2) { c.rotate((q.k - .5) * 7 * L); c.scale(1, Math.cos(L * (3 + 6 * q.k))); }
      c.beginPath(); q.pts.forEach(([u, v], i) => { const px2 = (u - q.cx) * sc * .985, py = (v - q.cy) * sc * .985; if (i) c.lineTo(px2, py); else c.moveTo(px2, py); }); c.closePath(); c.globalAlpha = inn * (on2 ? .8 * (1 - L) : .1 + .3 * q.k + .06 * hit * q.k); c.fillStyle = q.k > .78 ? '#ffffff' : q.k < .3 ? riteShade(glass, -.35) : glass; c.fill(); { const cracked = hit > 1 || (hit && q.k > .5); c.globalAlpha = inn * (on2 ? 1 - L * L : cracked ? .9 : .3); c.strokeStyle = '#fff'; c.lineWidth = on2 ? 1.4 : cracked ? 1.2 + hit * .7 * q.k : .8; } c.stroke(); c.restore(); }
    if (!on2) { const sc = SR * (1.25 - .25 * inn), edge = [...wall.map(([y, w]) => [w, y]), ...wall.slice(1, -1).reverse().map(([y, w]) => [-w, y])]; c.beginPath(); edge.forEach(([u, v], i) => (i ? c.lineTo(u * sc, v * sc) : c.moveTo(u * sc, v * sc))); c.closePath(); c.lineJoin = 'round'; for (const [w, al, st] of [[9, .28, glass], [2.4, .95, '#fff']]) { c.globalAlpha = inn * al; c.lineWidth = w; c.strokeStyle = st; c.stroke(); } } c.restore();
    if (!on2) [330, 600].forEach((at, h) => { const q = riteSeg(t, at, at + 260); if (q <= 0 || q >= 1) return; for (let i = 0; i < 12 + h * 8; i += 1) { const a = riteRnd(i + h * 30) * RITE_TAU, d = SR * (1 + .5 * riteOut(q) * riteRnd(i + 4)); xf.globalAlpha = 1 - q; xf.fillStyle = i % 3 ? glass : '#fff'; riteShard(xf, X + Math.cos(a) * d, SY + Math.sin(a) * d * 1.12, 2 + 2.5 * riteRnd(i + 9), 2.4); } }); };
  // 新しい星: 光が集まる(120〜430)→ 大きく生まれて回る(430〜980)→ 座へ飛ぶ(980〜1200)→ はまる
  const newStar = (tb) => { const [sx, sy] = seat(marks.at), g = riteSeg(tb, 120, 430); if (g > 0 && g < 1) for (let i = 0; i < 30; i += 1) { const l = riteSeg(g, riteRnd(i) * .4, .6 + riteRnd(i) * .4); if (l <= 0 || l >= 1) continue; const a = riteRnd(i + 50) * RITE_TAU, d = R * 1.5 * (1 - l * l); xf.globalAlpha = l; xf.fillStyle = i % 3 ? glass : '#fff'; xf.save(); xf.translate(X + Math.cos(a) * d, bigY + Math.sin(a) * d); xf.rotate(a + Math.PI / 2); riteShard(xf, 0, 0, 2.6, 4 + 4 * l); xf.restore(); }
    if (tb < 400) return; const bornQ = riteBack(riteSeg(tb, 400, 640)), fly = riteSeg(tb, 980, 1200), e = fly * fly * (3 - 2 * fly), x = X + (sx - X) * e, y = bigY + (sy - bigY) * e - Math.sin(e * Math.PI) * R * .12, rr = R * .34 * bornQ * (1 - e) + starR * e, spin = fly >= 1 ? 0 : (1 - riteOut(riteSeg(tb, 400, 1100))) * 9.42;
    const ray = riteSeg(tb, 400, 560) * (1 - riteSeg(tb, 900, 1120)); if (ray > 0) {
      if (!rayArt) { const L0 = R * 1.3; rayArt = riteCanvas(L0 * 2); const c = rayArt.getContext('2d'); c.translate(L0, L0); for (let i = 0; i < 16; i += 1) { const a = i / 16 * RITE_TAU, w = .05 + riteRnd(i) * .05, L = R * (.75 + .55 * riteRnd(i + 3)), gg = c.createRadialGradient(0, 0, R * .1, 0, 0, L); gg.addColorStop(0, i % 2 ? '#fff' : glass); gg.addColorStop(1, '#0000'); c.fillStyle = gg; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); c.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); c.fill(); } }
      xf.save(); xf.globalAlpha = ray * .5; xf.translate(x, y); xf.rotate(tb * .0011); xf.drawImage(rayArt, -rayArt.width / 2, -rayArt.height / 2); xf.restore(); }
    if (fly > 0 && fly < 1) for (let i = 1; i < 7; i += 1) { const q = Math.max(0, e - i * .07); xf.globalAlpha = .4 * (1 - i / 7); xf.fillStyle = glass; xf.beginPath(); xf.arc(X + (sx - X) * q, bigY + (sy - bigY) * q - Math.sin(q * Math.PI) * R * .12, rr * .55 * (1 - i / 9), 0, RITE_TAU); xf.fill(); }
    xf.globalAlpha = 1; riteStar(xf, x, y, Math.max(.5, rr), newC, spin); { const w = 1 - riteSeg(tb, 400, 560); if (w > 0) { xf.globalAlpha = w; xf.fillStyle = '#fff'; xf.beginPath(); xf.arc(x, y, R * .5 * w, 0, RITE_TAU); xf.fill(); } }
    for (const [at, k, cx2, cy4] of [[430, 1.5, X, bigY], [1200, .8, sx, sy]]) { const q = riteSeg(tb, at, at + 420); if (q <= 0 || q >= 1) continue; const o2 = riteOut(q); xf.globalAlpha = 1 - q; xf.strokeStyle = glass; xf.lineWidth = 7 * (1 - q) + 1; xf.beginPath(); xf.arc(cx2, cy4, R * k * o2, 0, RITE_TAU); xf.stroke(); for (let i = 0; i < 14; i += 1) { const a = i / 14 * RITE_TAU, d = R * k * .8 * o2 * (.6 + riteRnd(i) * .6); xf.fillStyle = i % 2 ? '#fff' : glass; riteShard(xf, cx2 + Math.cos(a) * d, cy4 + Math.sin(a) * d, 2.4, 2.2); } } };
  const pose = (list, x, y, k, solid, lit) => list.forEach((m, i) => { m.style.transform = `translate(${x}px,${y}px) scale(${k})`; veil(m, i ? lit : solid); });
  // 体は動かさない。位置・大きさ・明るさだけを変える(光の影のあいだだけ移す)
  const actors = (t, tb, on, up, hush) => {
    const back = .74 + .26 * riteBack(riteSeg(tb, 30, 330)), fall = -(1 - riteOut(riteSeg(tb, 60, 440))) * mh * .2, litOut = riteSeg(tb, 0, 50) * (1 - riteSeg(tb, 260, 560)), solidOut = +(tb > 200);
    if (kind === 'fusion') { if (on) { pose(mons, 0, fall, back, solidOut, litOut); pose(subs, 0, 0, .1, 0, 0); return; } const p = riteSeg(t, 380, T.burst - 90), lit = riteSeg(t, 180, 330), k = .66 * (1 - .8 * p * p), inn = riteOut(riteSeg(t, 0, 180)); for (const [list, sd] of [[mons, -1], [subs, 1]]) { const [x, y] = orbit(p, sd); pose(list, x - X + sd * (1 - inn) * 60, y - cy + R * .16 * (1 - p), k, (1 - riteSeg(t, 300, 350)) * inn, lit * (1 - riteSeg(p, .86, 1))); } return; }
    if (kind === 'reincarnate') { if (on) { pose(mons, 0, fall, back, solidOut, litOut); return; } const q = riteSeg(t, 280, 640), e = q * q * q; pose(mons, 0, (Y - cy) * e, 1 - .94 * e, 1 - riteSeg(t, 230, 280), riteSeg(t, 80, 240) * (1 - riteSeg(q, .9, 1))); return; }
    if (kind === 'donation') { const l = riteSeg(t, 330, 1380), e = l * l * (1.25 - .25 * l); pose(mons, 0, -(feet + 30) * e, 1 - .3 * l, 1 - riteSeg(t, 200, 330), riteSeg(t, 60, 230) * (1 - riteSeg(l, .72, 1))); return; }
    const gs = group(t), qk = quake(t) * .35, kick = gs * (on && kind !== 'soul' ? 1 + .1 * Math.sin(riteSeg(tb, 0, 300) * Math.PI) : 1), low = (1 - gs) * mh * .5, warm = on ? litOut : kind === 'soul' ? riteSeg(t, 760, T.stop - 100) * (1 - .55 * riteSeg(t, T.stop - 60, T.stop + 60)) : kind === 'transcend' ? .75 * riteSeg(t, HITS[2], T.burst) : .45 * riteSeg(t, 500, T.burst); pose(mons, Math.sin(t * .19) * qk, low, kick, 1, warm);
    // 前のオーラ: ふくらんでから、体へ吸い込まれる
    if (auraFrom) { const q = riteSeg(t, 620, T.stop - 90), s2 = gs * (1 + .16 * riteSeg(t, 140, 620) - 1.12 * q * q); auraFrom.style.opacity = on ? 0 : riteSeg(t, 0, 120) * (1 - riteSeg(q, .8, 1)); auraFrom.style.transform = `scale(${Math.max(.03, s2)}) rotate(${q * q * 14}deg)`; }
    // 次のオーラ: 画面の外まで爆発して開き、引いた絵の中へ全部おさまる
    if (auraTo) { const q = riteSeg(tb, 20, 300), back2 = riteSeg(tb, 240, 760), s3 = .86 + .24 * riteOut(q) * (1 - riteOut(back2)); auraTo.style.opacity = on ? riteSeg(tb, 10, 90) : 0; auraTo.style.transform = `scale(${s3})`; }
    if (show) { show.rise = on ? 1.35 * riteOut(riteSeg(tb, 20, 420)) - .35 * riteSeg(tb, 420, 900) + (stage === 5 ? .4 * (riteOut(riteSeg(tb, 1050, 1450)) - riteSeg(tb, 1450, 1950)) : 0) : 0; } // 炎は burst+20 から立ち、+420 がいちばん高い。Ⅴは +1050 からもう一度噴き上がる(+1450 が頂点)
    if (star) { const q = riteSeg(t, 330, T.burst), hit = on ? 1 + .7 * Math.pow(1 - riteSeg(tb, 0, 260), 2) : 2.1 - .5 * q; star.style.left = `${X}px`; star.style.top = `${on ? starTo : starY(q)}px`; star.style.opacity = riteSeg(q, .02, .2); star.style.transform = `translate(-50%,-50%) scale(${hit}) rotate(${on ? 0 : (1 - q) * -300}deg)`; }
  };
  // 打たれるたびの揺れ(だんだん重く)と、魂格進化の「寄る → 開く瞬間に引く」
  const quake = (t) => (kind === 'transcend' ? HITS.reduce((n, at, i) => n + (t < at ? 0 : HEAVY[i] * Math.pow(1 - riteSeg(t, at, at + 300), 2)), 0) : 0);
  const near = (t) => (kind === 'transcend' ? HITS.reduce((n, at, i) => n + .035 * (i + 1) * riteOut(riteSeg(t, at, at + 130)) * (t >= T.burst ? 0 : 1), 0) : kind === 'soul' ? .2 * riteOut(riteSeg(t, 0, T.up)) * (t >= T.burst ? 1 - riteOut(riteSeg(t, T.burst, T.burst + 420)) : 1) : 0);
  const group = (t) => (kind !== 'soul' ? 1 : t < T.burst ? 1 + .12 * riteOut(riteSeg(t, 0, T.up)) : .7 + .42 * (1 - riteOut(riteSeg(t, T.burst, T.burst + 420))));
  const veil = (e, v0) => { const v = e === dim ? Math.round(v0 * 14) / 14 : Math.round(v0 * 100) / 100; if (e.__v === v) return; e.__v = v; e.style.opacity = v; e.style.visibility = v > .003 ? 'visible' : 'hidden'; }; // 見えない全画面の層は、重ねる仕事ごと外す
  const render = (t) => {
    // 1秒に30回で動かす(社長が見て決めた動画と同じ)。止まる所〜弾けて現れる所だけは、1秒に60回
    const quick = t > T.stop - 60 && t < T.burst + 460; if (!quick && t < T.end && Math.abs(t - lastAll) < 27) return; lastAll = t;
    const up = riteSeg(t, 0, T.up), on = t >= T.burst, tb = t - T.burst, hush = riteSeg(t, T.stop - 40, T.stop + 30) * (on ? 0 : 1), fast = spins ? riteClamp((speed(t) - .3) / .6) : 0;
    const z = on ? 1 + .15 * Math.pow(1 - riteSeg(tb, 0, 420), 3) : 1 + (spins ? 0 : .06 * up * up * up) + (spins ? .15 : .09) * hush, k = on ? 5 * Math.pow(1 - riteSeg(tb, 0, 260), 2) + (kind === 'transcend' ? [380, 610].reduce((n, at) => n + (tb < at ? 0 : 8 * Math.pow(1 - riteSeg(tb, at, at + 200), 2)), 0) : 0) : quake(t);
    // 画面いっぱいの絵は、本当に動いた時だけ描き直させる(毎コマ触ると、画面全体を塗り直す)
    { const cz = Math.round((z + near(t)) * 250) / 250, cx = k > .15 ? Math.sin(t * .11) * k : 0, cy2 = k > .15 ? Math.cos(t * .13) * k : 0, to = `translate(${cx.toFixed(1)}px,${cy2.toFixed(1)}px) scale(${cz})`; if (to !== lastCam) { lastCam = to; for (const c of cams) c.style.transform = to; } }
    // 面は、要る物だけを動かす。最高速の面(blur)はどの向きでも同じ模様なので回さない。それが全部を隠している間は、下の面を外す
    const turn = angle(t), full = fast > .985, blurOn = Math.round(fast * 50) / 50; veil(blur, blurOn); put2(face, 'visibility', full ? 'hidden' : 'visible'); if (!full) put2(face, 'transform', turn ? `rotate(${turn.toFixed(4)}turn)` : 'none'); put2(glow, 'transform', turn ? `rotate(${turn.toFixed(4)}turn)` : 'none');
    veil(glow, (kind === 'transcend' && !on ? .1 + .3 * up : kind === 'soul' && !on ? .5 * up : 1) * (on ? 1 - .3 * riteSeg(tb, 250, 900) : 1 - .5 * hush) * (1 - fast * .4));
    veil(sheen, !spins ? 0 : on ? .1 * (1 - riteSeg(tb, 0, 300)) : riteClamp(.25 * riteSeg(t, 60, 400) + .95 * speed(t)) * (1 - hush * .9)); if (spins && t < T.burst && Math.abs(t - lastSheen) >= 48) { lastSheen = t; put2(sheen, 'transform', `rotate(${(Math.sin(t * .021) * 5 - turn * 9).toFixed(1)}deg)`); }
    veil(dim, kind === 'donation' ? .12 + .14 * Math.sin(riteSeg(t, 0, T.end) * Math.PI) : !on && kind === 'soul' ? .1 + .5 * up + .34 * riteSeg(t, T.stop - 120, T.stop + 40) : on ? (kind === 'transcend' ? .16 + .16 * riteSeg(tb, 900, 1400) : .5 - .22 * riteSeg(tb, 300, 800)) : .1 + .5 * up + .26 * hush); veil(foot, riteOut(riteSeg(tb, 200, 620)));
    // 彫りの光は、内側から外へ読み込まれる
    const read = kind === 'disc' ? T.up * .62 : T.up * .8, load = kind === 'transcend' || kind === 'soul' ? 1 : t >= read ? 1 : riteOut(riteSeg(t, 60, read)); if (load !== lastGlow) { lastGlow = load; gx.globalCompositeOperation = 'source-over'; gx.clearRect(0, 0, F, F); gx.drawImage(lit, 0, 0); if (load < 1) { gx.globalCompositeOperation = 'destination-in'; const r = F * .53 * load, g = gx.createRadialGradient(F / 2, F / 2, Math.max(0, r - F * .09), F / 2, F / 2, r + 1); g.addColorStop(0, '#000'); g.addColorStop(1, '#0000'); gx.fillStyle = g; gx.fillRect(0, 0, F, F); } }
    if (Math.abs(t - lastFx) < 27 && t < T.end) { paint = false; } else { lastFx = t; paint = true; }
    if (paint) for (const c of [xb, xf]) { c.setTransform(DP, 0, 0, DP, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.globalCompositeOperation = 'lighter'; }
    if (paint && !on) {
      const dirn = turns < 0 ? -1 : 1; if (spins) { // 縁を走る光の筋(回るほど長くなる)と、読み取りの輪、吸い込まれる欠片
      const a = angle(t) * RITE_TAU, v = speed(t), len = .14 + 1.92 * v * v, rim = (D.face + 30) * s * z, al = riteSeg(t, 60, 300) * (1 - hush); xf.lineCap = 'round';
      for (let i = 0; i < 3; i += 1) for (let j = 0; j < 14; j += 1) { const q = a + i / 3 * RITE_TAU - len * j / 14 * dirn; xf.globalAlpha = al * Math.pow(1 - j / 14, 1.3) * .95; xf.strokeStyle = j < 2 ? '#fff' : v > .45 ? RITE_RAINBOW[(i + (j >> 1)) % 5] : col(i * 3 + 1); xf.lineWidth = (5 + 3 * v - j * .3) * R / 180; const q0 = q - (len / 14 + .002) * dirn; xf.lineCap = j ? 'butt' : 'round'; xf.beginPath(); xf.arc(X, Y, rim, Math.min(q, q0), Math.max(q, q0)); xf.stroke(); }
      if (v > .5) { const g = xb.createRadialGradient(X, Y, rim * .92, X, Y, rim * 1.42), h = (v - .5) * 2 * (.85 + .15 * Math.sin(t * .05)); g.addColorStop(0, '#0000'); g.addColorStop(.16, cA); g.addColorStop(1, '#0000'); xb.globalAlpha = h * .8; xb.fillStyle = g; xb.fillRect(X - rim * 1.5, Y - rim * 1.5, rim * 3, rim * 3); }
      if (load < 1) { xf.globalAlpha = .9 * riteSeg(t, 60, 160); xf.strokeStyle = c0; xf.lineWidth = 2.5; xf.beginPath(); xf.arc(X, Y, Math.max(1, fr * 1.05 * load * z), a, a + 4.4); xf.stroke(); }
      }
      if (kind === 'fusion') fusionPull(t); else if (kind === 'transcend') capRing(t); else if (kind === 'rebirth') { seats(t); pieces(xf, t, -1); } else if (kind === 'offering') gemRain(t); else if (kind === 'donation') farewell(t);
      else for (let i = 0; i < 24 + tier * 10; i += 1) { const st = 140 + riteRnd(i) * T.up * .66, L = riteSeg(t, st, st + 380); if (L <= 0 || L >= 1) continue; const q = L * L * L, r = (1.8 - 1.1 * q) * R, sw = riteRnd(i + 40) * RITE_TAU + q * 1.8; xf.globalAlpha = Math.sin(L * Math.PI) * .95; xf.fillStyle = col(i); xf.save(); xf.translate(X + Math.cos(sw) * r, Y + Math.sin(sw) * r); xf.rotate(sw + .5); riteShard(xf, 0, 0, 1.6 + riteRnd(i + 80) * 1.6, 2 + 5 * q); xf.restore(); }
    } else if (paint) {
      const burst = { X, Y, R, feet, c0, col, tier }; riteBurstLight(xb, burst, tb);
      if (kind === 'fusion') helix(tb); else if (kind === 'transcend') { skyPillar(tb); capBreak(tb); crest(tb); } else if (kind === 'soul') soulBlast(tb); else if (kind === 'donation') farewell(t); else if (kind === 'rebirth' && marks) seats(t);
      if (!['rebirth', 'soul', 'offering', 'donation'].includes(kind)) riteBurstStones(xf, burst, tb, chip);
      if (kind !== 'donation') riteBurstShards(xf, burst, tb); if (kind === 'rebirth' && marks) { pieces(xf, t, tb); newStar(tb); }
      if ((tier && !plain) || (kind === 'offering' && rank)) { // 出来のよい個体は、結果のあとも刻みの輪と欠片が残る
        const q = riteOut(riteSeg(tb, 200, 700)), HR = Math.min(mh * .66, area * .485) * (1.25 - .25 * q); xb.save(); xb.translate(X, feet - mh * .55); xb.rotate(tb / 9000); xb.strokeStyle = tier === 2 ? riteConic(xb, 0, 0) : cA;
        for (const [r, lw, al] of [[1, 7, .22], [1, 2, 1], [.86, 1, .8]]) { xb.globalAlpha = q * al; xb.lineWidth = lw; xb.beginPath(); xb.arc(0, 0, HR * r, 0, RITE_TAU); xb.stroke(); }
        for (let i = 0; i < 36; i += 1) { const a = i / 36 * RITE_TAU, r1 = HR * (i % 3 ? .92 : .87); xb.globalAlpha = q * (i % 3 ? .5 : 1); xb.lineWidth = i % 3 ? 1 : 2.4; xb.beginPath(); xb.moveTo(Math.cos(a) * HR * .97, Math.sin(a) * HR * .97); xb.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); xb.stroke(); } xb.restore();
        for (let i = 0; i < 6 + tier * 5; i += 1) { const l = (tb / (1900 + i * 120) + riteRnd(i)) % 1; xf.globalAlpha = Math.sin(l * Math.PI) * riteSeg(tb, 500, 900); xf.fillStyle = col(i); riteShard(xf, X + (riteRnd(i + 5) - .5) * mh * 1.5, feet - l * mh * 1.1, 2.4 + riteRnd(i) * 1.8); }
      }
    }
    if (word) { word.style.left = `${wide ? W * .76 : X}px`; word.style.top = `${wide ? H * .46 : Math.min(H - 66, feet + 74)}px`; word.style.opacity = on ? 1 - riteSeg(tb, 960, 1140) : 0; /* 顔に重ならないよう、足元の下に刻む */ word.style.transform = `translate(-50%,-50%) scale(${1 - .12 * riteSeg(tb, 960, 1140)})`; [...word.children].forEach((c, i) => { const q = riteSeg(tb, 200 + i * 230, 380 + i * 230); c.style.opacity = riteSeg(q, 0, .3); c.style.transform = `scale(${1 + 1.9 * Math.pow(1 - q, 2.4)})`; }); }
    veil(flash, kind === 'donation' ? 0 : !on && kind === 'transcend' ? HITS.reduce((n, at, i) => Math.max(n, t < at ? 0 : (.1 + .06 * i) * (1 - riteSeg(t, at, at + 150))), 0) : on ? .42 * Math.pow(1 - riteSeg(tb, 0, 240), 1.5) : 0);
    if (plain) actors(t, tb, on, up, hush); else {
      const sc = on ? .72 + .28 * riteBack(riteSeg(tb, 30, 330)) : .7; mons.forEach((m, i) => { m.style.transform = `translateY(${-(1 - riteOut(riteSeg(tb, 60, 460))) * mh * .22}px) scale(${sc})`; m.style.opacity = !on ? 0 : i ? riteSeg(tb, 0, 50) * (1 - riteSeg(tb, 260, 560)) : +(tb > 200); });
    }
    shade.style.opacity = (on ? riteSeg(tb, 250, 460) : kind === 'transcend' || kind === 'soul' || kind === 'rebirth' || kind === 'offering' ? 1 : plain ? 1 - riteSeg(t, 150, 400) : 0) * .6;
    const late = T.ready - T.burst - 920, r = riteOut(riteSeg(tb, 520 + late, 820 + late)); res.style.opacity = r; res.style.transform = `translateY(${(1 - r) * 34}px)`; res.style.pointerEvents = t >= T.ready - 200 ? 'auto' : 'none'; [...res.querySelectorAll('[data-rite-row]')].forEach((e, i) => { e.style.opacity = riteSeg(tb, 600 + late + i * 55, 760 + late + i * 55); });
  };
  const free = () => { for (const c of [art, face, blur, glow, sheen, back, front, lit, chip, seatArt, rayArt, ...whites]) if (c) { c.width = 0; c.height = 0; } };
  // 出来のよい個体の輪は、結果のあとも1.6秒だけ動かして止める(ふつうの個体は、結果が出たら止まる)
  return { render, free, T, rest: T.end + (tier || rank || kind === 'transcend' ? 1600 : 300) }; // T.ready = 押せるようになる時刻(2回目からの限界突破は、星がはまる前に出す)
};
