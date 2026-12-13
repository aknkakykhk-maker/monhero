#!/usr/bin/env node
// ビートクエスト第2章「港町ミナトーン」の背景を、リポジトリに今ある背景から作る(2026-12-13 社長「今ある素材でつくって」)。
//   新しく描かない。今ある背景(images/story-bg/ ほか)を、切り抜き・色や明るさの調整・霧や夜・水の重ね・組み合わせで港町らしくする。
//   元の絵は変えない。できた絵は images/story-bg/bq_harbor_*.jpg(今の bq_* と同じ 1080×1080 の JPEG)。
//   node tools/image/make-bq-ch2-bg.js           … 作る(同じ元なら同じ物ができる)
//   node tools/image/make-bq-ch2-bg.js --sheet <出力.jpg> … できた絵を一覧の1枚にする(見比べ用)
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp'));
const IMG = path.join(ROOT, 'monster-hero', 'images');
const S = 1080;

// ── 重ねる物(SVG) ──
const svg = (body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${body}</svg>`);
const rnd = (seed) => () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
// 霧: 上から下へ薄くなる白 + 横に流れる霧の帯
const fog = (top = 0.55, low = 0.2, seed = 3) => {
  const r = rnd(seed);
  const bands = Array.from({ length: 7 }, () => `<ellipse cx="${(r() * S) | 0}" cy="${(S * (0.25 + r() * 0.6)) | 0}" rx="${(260 + r() * 320) | 0}" ry="${(40 + r() * 60) | 0}" fill="#f4f7fb" opacity="${(0.25 + r() * 0.25).toFixed(2)}" filter="url(#b)"/>`).join('');
  return svg(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8" stop-opacity="${top}"/><stop offset="1" stop-color="#eef3f8" stop-opacity="${low}"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="38"/></filter></defs><rect width="${S}" height="${S}" fill="url(#g)"/>${bands}`);
};
// かもめ(港の印)
const gulls = (n = 6, seed = 7, color = '#ffffff', y0 = 0.08, y1 = 0.38) => {
  const r = rnd(seed);
  return svg(Array.from({ length: n }, () => {
    const x = 60 + r() * (S - 120), y = S * (y0 + r() * (y1 - y0)), w = 18 + r() * 22;
    return `<path d="M${x - w} ${y} Q${x - w / 2} ${y - w * 0.55} ${x} ${y} Q${x + w / 2} ${y - w * 0.55} ${x + w} ${y}" fill="none" stroke="${color}" stroke-width="${(3 + w / 14).toFixed(1)}" stroke-linecap="round" opacity=".9"/>`;
  }).join(''));
};
// 色を全体にかける(色・濃さ)
const wash = (color, op) => svg(`<rect width="${S}" height="${S}" fill="${color}" opacity="${op}"/>`);
// 上から下への色のかかり
const grad = (c0, o0, c1, o1) => svg(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c0}" stop-opacity="${o0}"/><stop offset="1" stop-color="${c1}" stop-opacity="${o1}"/></linearGradient></defs><rect width="${S}" height="${S}" fill="url(#g)"/>`);
// 灯台の光(光る玉と、横へのびる光の帯)
const beam = (cx, cy, strength = 1, dir = 1) => svg(`<defs><radialGradient id="r"><stop offset="0" stop-color="#fff7c2" stop-opacity="${0.95 * strength}"/><stop offset=".35" stop-color="#ffe680" stop-opacity="${0.55 * strength}"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient>
  <linearGradient id="l" x1="${dir > 0 ? 0 : 1}" y1="0" x2="${dir > 0 ? 1 : 0}" y2="0"><stop offset="0" stop-color="#fff3b0" stop-opacity="${0.55 * strength}"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="10"/></filter></defs>
  <polygon points="${cx},${cy - 14} ${cx + dir * S},${cy - 150} ${cx + dir * S},${cy + 120} ${cx},${cy + 14}" fill="url(#l)" filter="url(#b)"/>
  <circle cx="${cx}" cy="${cy}" r="${150 * strength}" fill="url(#r)"/>`);
// 星
const stars = (n = 70, seed = 11, y1 = 0.45) => { const r = rnd(seed); return svg(Array.from({ length: n }, () => `<circle cx="${(r() * S) | 0}" cy="${(r() * S * y1) | 0}" r="${(0.8 + r() * 1.8).toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.5).toFixed(2)}"/>`).join('')); };
// 水の中: 上からの光の筋と泡
const underwater = (seed = 5, rays = 6) => {
  const r = rnd(seed);
  const ray = Array.from({ length: rays }, () => { const x = r() * S, w = 40 + r() * 90, sk = (r() - 0.5) * 300; return `<polygon points="${x},0 ${x + w},0 ${x + w + sk},${S} ${x + sk - w},${S}" fill="#bdf5ff" opacity="${(0.08 + r() * 0.1).toFixed(2)}" filter="url(#b)"/>`; }).join('');
  const bub = Array.from({ length: 40 }, () => { const rr = 3 + r() * 12; return `<circle cx="${(r() * S) | 0}" cy="${(r() * S) | 0}" r="${rr.toFixed(1)}" fill="none" stroke="#e6fdff" stroke-width="${(1 + rr / 8).toFixed(1)}" opacity="${(0.35 + r() * 0.4).toFixed(2)}"/>`; }).join('');
  return svg(`<defs><filter id="b"><feGaussianBlur stdDeviation="14"/></filter></defs>${ray}${bub}`);
};
// 窓からさしこむ細い光(夜の部屋に灯台の光)
const windowRay = () => svg(`<defs><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e7f6ff" stop-opacity=".55"/><stop offset="1" stop-color="#e7f6ff" stop-opacity="0"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="12"/></filter></defs>
  <polygon points="250,120 420,120 980,900 700,1000" fill="url(#l)" filter="url(#b)"/>`);

// 煙を空の色で覆う(灯台の元の塔は煙突のように煙が出ているので)
const sky = (x, y, w, h, color) => svg(`<defs><filter id="b"><feGaussianBlur stdDeviation="22"/></filter></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="60" fill="${color}" filter="url(#b)"/>`);
// 窓の外(青い雪の夜)の画素だけを、昼の海の景色に置き換える(窓の桟・椅子・灯りの茶色や黄色は残る)
const seaWindow = async (pipe, rect) => {
  const { data, info } = await pipe.raw().toBuffer({ resolveWithObject: true });
  const { x0, y0, x1, y1, horizon } = rect;
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * info.width + x) * info.channels, r = data[i], g = data[i + 1], b = data[i + 2];
    if (!(b > r + 18 && b > g - 6)) continue;
    let c;
    if (y < horizon) { const t = (y - y0) / (horizon - y0); c = [150 + 70 * t, 205 + 35 * t, 245 + 8 * t]; }
    else { const t = (y - horizon) / (y1 - horizon); c = [52 - 20 * t, 132 - 30 * t, 190 - 30 * t]; if (((x * 7 + y * 13) % 41) === 0) c = [230, 245, 255]; }
    const light = Math.min(1, (r + g + b) / 3 / 120); // 雪の明るい所ほど少し白く(元の形をうっすら残す)
    data[i] = Math.min(255, c[0] + 25 * light); data[i + 1] = Math.min(255, c[1] + 20 * light); data[i + 2] = Math.min(255, c[2] + 10 * light);
  }
  return sharp(data, { raw: info });
};

// 元の絵を 1080×1080 にそろえる(正方形でない物は真ん中を切り抜く)
const base = (rel, mod = {}) => sharp(path.join(IMG, rel)).resize(S, S, { fit: 'cover', position: mod.position || 'centre' }).modulate({ brightness: mod.brightness ?? 1, saturation: mod.saturation ?? 1, hue: mod.hue ?? 0 });
// 影絵(モンスターの絵を暗い影にして、ぼかして重ねる)
const shadowOf = async (rel, w, blur = 6, alpha = 0.55) => {
  const img = sharp(path.join(IMG, rel)).resize({ width: w });
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) { data[i] = 6; data[i + 1] = 20; data[i + 2] = 40; data[i + 3] = Math.round(data[i + 3] * alpha); }
  return sharp(data, { raw: info }).blur(blur).png().toBuffer();
};

const OUT = [
  // 第1話 岩の橋の霧: 湖の見える大岩に、白い霧
  { name: 'bq_harbor_fog_bridge', src: 'story-bg/bq_great_rock.jpg', mod: { saturation: 0.7, brightness: 1.02 }, over: () => [wash('#9ab8d0', 0.12), fog(0.55, 0.22, 3)] },
  // 第2話・第6話 灯台: 石の塔のてっぺんに灯り、海の色、かもめ
  { name: 'bq_harbor_lighthouse', src: 'story-bg/bq_watchtower.jpg', mod: { saturation: 0.85, hue: 8 }, over: () => [sky(360, -40, 360, 420, '#aaaebe'), sky(470, 280, 140, 110, '#a9adbd'), wash('#4f8fc0', 0.1), beam(540, 488, 0.9, 1), gulls(6, 7), fog(0.18, 0.05, 9)] },
  // 灯台(夜)
  { name: 'bq_harbor_lighthouse_night', src: 'story-bg/bq_watchtower.jpg', mod: { brightness: 0.42, saturation: 0.7, hue: 12 }, over: () => [sky(360, -40, 360, 420, '#484a52'), sky(470, 280, 140, 110, '#47494f'), wash('#0b1d44', 0.38), stars(80, 11), beam(540, 488, 1.15, 1), beam(540, 488, 0.7, -1)] },
  // 第3話 町・宿の前: 広場の町を海の色に、かもめと海霧
  { name: 'bq_harbor_town', src: 'story-bg/monhero_plaza.jpg', mod: { saturation: 0.9, hue: 6 }, over: () => [wash('#5aa0d0', 0.12), fog(0.22, 0.04, 21), gulls(7, 23)] },
  // 第4話 桟橋: 夕方の広場に海の色と、かもめ(港の夕方)
  { name: 'bq_harbor_pier', src: 'story-bg/monhero_plaza_evening.jpg', mod: { saturation: 0.9 }, over: () => [grad('#ff9a6a', 0.12, '#2a6ea0', 0.22), gulls(5, 31, '#2b2b3a', 0.1, 0.32)] },
  // 第5話 図書館: 本棚の書斎を、昼の明るさに
  { name: 'bq_harbor_library', src: 'story-bg/xmas_study.jpg', mod: { brightness: 1.18, saturation: 0.9 }, window: { x0: 400, y0: 95, x1: 690, y1: 640, horizon: 330 }, over: () => [wash('#cfe6ff', 0.08)] },
  // 第7話 宿の夜の部屋: 夜の客室に、窓からさしこむ灯台の細い光
  { name: 'bq_harbor_inn_night', src: 'story-bg/bq_room.jpg', mod: { brightness: 0.36, saturation: 0.6 }, over: () => [wash('#0b2350', 0.42), windowRay()] },
  // 第8話 防波堤の明け方: 大岩と湖を、明け方の色と低い霧に
  { name: 'bq_harbor_breakwater_dawn', src: 'story-bg/bq_great_rock.jpg', mod: { brightness: 0.85, saturation: 0.8 }, over: () => [grad('#ff9fb0', 0.38, '#3a4a8a', 0.25), fog(0.05, 0.3, 41)] },
  // 第9話 海底通路: 洞くつを水の中の色に、光の筋と泡
  { name: 'bq_harbor_undersea_passage', src: 'story-bg/bq_whisper_cave.jpg', mod: { hue: -25, saturation: 1.1 }, over: () => [wash('#0a6f8f', 0.22), underwater(5, 6)] },
  // 第10話 海底の広間: 深い青に、天井のガラスに映るグジラの影と光の筋・泡
  { name: 'bq_harbor_undersea_hall', src: 'story-bg/dark_void.jpg', mod: { brightness: 1.4, hue: 40 }, over: async () => [grad('#1d6f9a', 0.55, '#041a33', 0.6), { input: await shadowOf('monsters/zilla.png', 760, 6, 0.85), top: 30, left: 160 }, underwater(13, 7)] },
];
const toInput = (o) => (Buffer.isBuffer(o) ? { input: o } : o);
const make = async () => {
  for (const o of OUT) {
    const layers = (await o.over()).map(toInput);
    const file = path.join(IMG, 'story-bg', `${o.name}.jpg`);
    let pipe = base(o.src, o.mod);
    if (o.window) pipe = await seaWindow(pipe, o.window);
    const buf = await pipe.composite(layers).jpeg({ quality: 82, mozjpeg: true }).toBuffer();
    fs.writeFileSync(file, buf);
    console.log(`作った: images/story-bg/${o.name}.jpg  ${(buf.length / 1024) | 0}KB(元 ${o.src})`);
  }
};
const sheet = async (out) => {
  const W = 360, cols = 4, rows = Math.ceil(OUT.length / cols);
  const comps = await Promise.all(OUT.map(async (o, i) => ({ input: await sharp(path.join(IMG, 'story-bg', `${o.name}.jpg`)).resize(W, W).toBuffer(), left: (i % cols) * W, top: Math.floor(i / cols) * W })));
  await sharp({ create: { width: W * cols, height: W * rows, channels: 3, background: '#111' } }).composite(comps).jpeg().toFile(out);
  console.log(`一覧: ${out}`);
};
(async () => {
  const si = process.argv.indexOf('--sheet');
  if (si > 0) await sheet(process.argv[si + 1]); else await make();
})().catch((e) => { console.error(e); process.exit(1); });
