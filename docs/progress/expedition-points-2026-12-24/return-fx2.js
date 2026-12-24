// 受け取りの演出の見本・豪華版(ゲームには入れない)。node return-fx2.js <出力フォルダ>
// 1コマずつ時刻を渡して描いて撮り、最後に音を重ねる(コマ落ちしない)。袋の3段階を並べた絵も出す
const fs = require('fs'), path = require('path'), Module = require('module'), { execFileSync } = require('child_process');
const ROOT = process.env.MH_ROOT || path.resolve(__dirname, '..', '..', '..'), OUT = path.resolve(process.argv[2] || __dirname), FPS = 30, LEN = 4000, HOLD = 1000;
process.env.PORT = '8951';
const f = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'); let s = fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '');
s = s.slice(0, s.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
const m = new Module(f); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(`${s}\nmodule.exports={serve,boot,playwright:require('playwright')};`, f);

// ---- ページの中で動く(時刻 t ミリ秒 → 見た目) ----
const scene = ({ land, tier }) => {
  document.getElementById('fx')?.remove();
  const W = land ? 844 : 390, H = land ? 390 : 844, cl = (v) => Math.max(0, Math.min(1, v)), p = (t, a, d) => cl((t - a) / d), out = (v) => 1 - (1 - v) ** 3, back = (v) => 1 + 2.4 * (v - 1) ** 3 + 1.4 * (v - 1) ** 2;
  // 袋の大きさ・光の強さ・粒の数(〜30回 / 〜200回 / それ以上)
  const T = [{ bag: 104, ray: .35, rays: 10, n: 14, col: '#fff3c4' }, { bag: 138, ray: .6, rays: 14, n: 30, col: '#ffe08a' }, { bag: 178, ray: .9, rays: 18, n: 54, col: '#ffd34d' }][tier];
  // 奥の2体は小さく上、手前の2体は大きく下(前後に重ねる)。z は奥行きの順
  const TEAM = land ? [['Golem', 178, 120, 262, 1, 286, 318, 0], ['Tiger', 142, 335, 266, 1, 251, 288, 60], ['Mocchi', 186, 58, 338, 3, 397, 400, 200], ['Suezo', 156, 400, 340, 3, 316, 344, 260]]
    : [['Golem', 206, 128, 440, 1, 286, 318, 0], ['Tiger', 158, 274, 446, 1, 251, 288, 60], ['Mocchi', 206, 70, 556, 3, 397, 400, 200], ['Suezo', 170, 318, 560, 3, 316, 344, 260]];
  const cx = land ? 230 : 195, by = land ? 366 : 588, burst = by - T.bag * .55, OPEN = 1980;
  const cw = land ? 176 : 175, ch = land ? 82 : 66, cX = (i) => (land ? 478 : 16) + (i % 2) * (cw + 8), cY = (i) => (land ? 86 : 616) + (i >> 1) * (ch + 8);
  const heart = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M20 35C6 25 4 18 4 13a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 5-2 12-16 22z" fill="#f472b6" stroke="#831843" stroke-width="2"/></svg>')}`;
  const loops = [24, 160, 1234][tier], it = (k) => `images/home-refresh/items/${k}.webp`, GOT = [[it('breederXp'), '経験値', 149 * loops], [it('diamond_300'), 'ダイヤ', 1500 * loops], [heart, '絆経験値', Math.round(521.5 * loops)], [it('rainbow_psyche'), 'プシュケー', 3 * loops]];
  const el = document.createElement('div'); el.id = 'fx'; el.style.cssText = 'position:fixed;inset:0;z-index:99999;overflow:hidden;background:#10201b;color:#fff';
  const add = (css, html = '', tag = 'div', cls = '') => { const e = document.createElement(tag); e.style.cssText = `position:absolute;${css}`; if (cls) e.className = cls; if (tag === 'img') e.src = html; else e.innerHTML = html; el.appendChild(e); return e; };
  const bg = add(land ? 'inset:0;background:url(images/story-bg/bq_op_01_field.jpg) 0 -432px/844px auto' : 'left:-20px;right:-20px;top:-30px;height:764px;background:url(images/story-bg/bq_op_01_field.jpg) 50% 0/auto 764px');
  add(`inset:0;background:linear-gradient(180deg,transparent ${land ? 70 : 60}%,rgba(13,26,22,${land ? .55 : 1}) ${land ? 100 : 76}%)`);
  const dim = add('inset:0;background:#0d1a2b;opacity:0;z-index:2');
  const rays = add(`left:${cx - 500}px;top:${burst - 500}px;width:1000px;height:1000px;border-radius:50%;z-index:2;background:repeating-conic-gradient(${T.col} 0 ${180 / T.rays}deg,transparent ${180 / T.rays}deg ${360 / T.rays}deg);-webkit-mask-image:radial-gradient(circle,#000 0,rgba(0,0,0,.5) 22%,transparent 46%);mask-image:radial-gradient(circle,#000 0,rgba(0,0,0,.5) 22%,transparent 46%)`);
  const glow = add(`left:${cx - 220}px;top:${burst - 220}px;width:440px;height:440px;z-index:4;background:radial-gradient(circle,#fffbe6 0,${T.col} 18%,transparent 62%)`);
  const mons = TEAM.map(([k, size, x, y, z, , , delay]) => ({ sh: add(`left:${x - size * .34}px;top:${y - size * (k === "Suezo" ? .17 : k === "Tiger" ? .13 : .1)}px;width:${size * .68}px;height:${size * .13}px;border-radius:50%;background:rgba(20,16,40,.38);z-index:${z}`), e: add(`left:${x - size / 2}px;top:${y - size}px;width:${size}px;height:${size}px;object-fit:contain;z-index:${z}`, `images/monster-body-s/${k}.webp`, 'img'), delay, far: W - x + size }));
  const lvs = TEAM.map(([, size, x, y, , a, b]) => add(`left:${x - 60}px;top:${y - size - (land ? 4 : 10)}px;width:120px;text-align:center;font-size:13px;font-weight:900;white-space:nowrap;z-index:8`, `<span style="display:inline-block;background:rgba(8,12,28,.82);border-radius:8px;padding:2px 8px">Lv.${a}<span style="color:#fde047"> → ${b}</span></span>`));
  const bsh = add(`left:${cx - T.bag * .42}px;top:${by - T.bag * .1}px;width:${T.bag * .84}px;height:${T.bag * .15}px;border-radius:50%;background:rgba(20,16,40,.45);z-index:4`), bag = add(`left:${cx - T.bag / 2}px;top:${by - T.bag}px;width:${T.bag}px;height:${T.bag}px;transform-origin:50% 92%;z-index:5`, 'images/home-refresh/home/gift.webp', 'img');
  const rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const bits = Array.from({ length: T.n }, (_, i) => { const a = -Math.PI * (.08 + .84 * rnd(i)), v = 190 + 330 * rnd(i + 99) * (.6 + tier * .2), sz = 5 + rnd(i + 7) * (6 + tier * 2); return { e: add(`left:${cx - sz / 2}px;top:${burst}px;width:${sz}px;height:${sz}px;background:${['#fde047', '#fff7d6', '#fbbf24', '#f9a8d4'][i % 4]};border-radius:${i % 3 ? '50%' : '2px'};z-index:6`), vx: Math.cos(a) * v, vy: Math.sin(a) * v, d: 700 + 500 * rnd(i + 3) }; });
  const cards = GOT.map(([src, name, num], i) => { const c = add(`left:${cX(i)}px;top:${cY(i)}px;width:${cw}px;height:${ch}px;z-index:7`, `<div style="position:absolute;left:62px;top:50%;transform:translateY(-50%);white-space:nowrap"><div style="font-size:11px;font-weight:700;color:#cbd5e1">${name}</div><b style="font-size:16px;font-weight:900;color:#fde047;font-variant-numeric:tabular-nums"></b></div>`, 'div', 'mh-panel rounded-2xl border border-white/10 bg-slate-900/70'); return { c, b: c.querySelector('b'), num, ic: add('width:44px;height:44px;object-fit:contain;left:0;top:0;z-index:9', src, 'img') }; });
  const title = add(`left:0;right:0;top:${land ? 16 : 44}px;text-align:center;font-size:32px;font-weight:900;text-shadow:0 3px 0 rgba(60,30,10,.7),0 0 10px rgba(40,20,60,.6);z-index:8`, 'おかえり!');
  const btn = add(`left:${land ? 478 : 16}px;top:${land ? 296 : 772}px;width:${land ? 360 : 358}px;z-index:9`, '<button type="button" class="mhg-plate wide"><span>閉じる</span></button>');
  document.body.appendChild(el);
  window.__fxAt = (t) => {
    const sinceOpen = t - OPEN, land0 = 1180, falling = p(t, 1000, 180);
    // 開いた瞬間だけ、背景が少し揺れる
    const q = sinceOpen > 0 && sinceOpen < 260 ? Math.sin(sinceOpen / 18) * 5 * (1 - sinceOpen / 260) : 0; bg.style.transform = `translate(${q}px,${q * .6}px) scale(1.03)`;
    mons.forEach((o, i) => { const w = p(t, o.delay * .8 - 120, 980), x = (1 - (1 - (1 - w) ** 1.25)) * o.far, step = w > 0 && w < 1 ? Math.abs(Math.sin(w * Math.PI * 5)) : 0; let y = -step * 22, r = w < 1 ? Math.sin(w * Math.PI * 5) * 4 : 0;
      const j = p(t, OPEN, 360); if (j > 0 && j < 1) y -= Math.sin(j * Math.PI) * 16;                 // 開いた瞬間におどろいて跳ねる
      const u = t - (3020 + i * 70); if (u > 0 && u < 520) y -= Math.abs(Math.sin(u / 520 * Math.PI * 2)) * 34; // 絆Lvが上がって2回跳ねる
      o.e.style.transform = `translate(${x}px,${y}px) rotate(${r}deg)`; o.sh.style.transform = `translateX(${x}px) scale(${1 + y / 120})`;
      const l = p(t, 3020 + i * 70, 220); lvs[i].style.opacity = l; lvs[i].style.transform = `translateY(${(1 - back(l)) * 14}px)`; });
    const sw = p(t, 1330, OPEN - 1330), wob = Math.sin((t - 1330) / (46 - sw * 14)) * (2 + sw * 9) * (sw > 0 && sw < 1 ? 1 : 0), puff = sw > 0 ? 1 + sw * .2 + Math.abs(Math.sin(sw * Math.PI * 3)) * .08 : 1, sq = t > land0 && t < land0 + 150 ? Math.sin((t - land0) / 150 * Math.PI) * .16 : 0, pop = p(t, OPEN, 150);
    bag.style.opacity = t < 1000 ? 0 : 1 - pop; bag.style.transform = `translateY(${-(1 - falling * falling) * 260}px) rotate(${wob}deg) scale(${(puff + sq) * (1 + pop * .5)},${(puff - sq) * (1 + pop * .5)})`; bsh.style.opacity = t < 1000 ? 0 : falling * (1 - pop); bsh.style.transform = `scale(${falling})`;
    const o1 = p(t, OPEN - 60, 200), fade = 1 - .72 * p(t, OPEN + 500, 700); rays.style.opacity = o1 * fade * T.ray; rays.style.transform = `rotate(${t / 60}deg) scale(${.4 + .6 * out(o1)})`;
    glow.style.opacity = Math.max(sw * .5 * (sinceOpen < 0 ? 1 : 0), o1 * (1 - p(t, OPEN + 120, 620))) * (.55 + tier * .2); glow.style.transform = `scale(${sinceOpen < 0 ? .35 + sw * .35 : .7 + out(p(t, OPEN, 380)) * (.5 + tier * .3)})`;
    dim.style.opacity = .3 * p(t, 1330, 500) * (1 - .5 * p(t, 2900, 400));
    bits.forEach((b) => { const v = sinceOpen / b.d; b.e.style.opacity = v <= 0 || v >= 1 ? 0 : Math.min(1, (1 - v) * 2); const s1 = Math.max(0, sinceOpen) / 1000; b.e.style.transform = `translate(${b.vx * s1}px,${b.vy * s1 + 420 * s1 * s1}px) rotate(${sinceOpen / 3 * (b.vx > 0 ? 1 : -1)}deg)`; });
    cards.forEach((o, i) => { const at = OPEN + 60 + i * 80, v = p(t, at, 560), e = v * v * (3 - 2 * v), x0 = cx - 22, y0 = burst - 22, x1 = cX(i) + 10, y1 = cY(i) + ch / 2 - 22, up = land ? 150 : 260;
      o.ic.style.opacity = v > 0 ? 1 : 0; o.ic.style.transform = `translate(${x0 + (x1 - x0) * e}px,${y0 + (y1 - y0) * e - up * 4 * v * (1 - v) * .8}px) scale(${1 + Math.sin(v * Math.PI) * .9}) rotate(${(1 - v) * 200}deg)`;
      const c = p(t, at + 380, 180); o.c.style.opacity = c; o.c.style.transform = `scale(${v >= 1 ? 1 + .06 * Math.sin(p(t, at + 560, 160) * Math.PI) : 1})`;
      const k = out(p(t, at + 560, 620)); o.b.textContent = k > 0 ? `+${Math.round(o.num * k).toLocaleString()}` : ''; o.b.style.display = 'inline-block'; o.b.style.transform = `scale(${1 + .16 * Math.sin(p(t, at + 1180, 200) * Math.PI)})`; o.b.style.transformOrigin = '0 50%'; });
    const ti = p(t, 760, 300); title.style.opacity = cl(ti * 2); title.style.transform = `scale(${.6 + .4 * back(ti)})`; btn.style.opacity = p(t, 3500, 200);
  };
  window.__fxAt(0);
};
// 音は全部、今ゲームに入っている物。[ファイル, 鳴らす時刻ms, 大きさ]
const SE = [['se-mb-hop', 180, .35], ['se-mb-hop', 420, .35], ['se-mb-hop', 660, .35], ['se-mb-hop', 880, .35], ['se-mb-p-box-put', 1170, .7], ['se-mb-p-cloth', 1360, .5], ['se-mb-p-gather', 1420, .5], ['se-mb-p-cloth', 1650, .6],
  ['se-rw-happy', 1960, .95], ['se-mb-p-firework', 1980, .35], ['se-mb-p-coin-s', 2600, .35], ['se-mb-p-coin-s', 2690, .35], ['se-mb-p-coin-s', 2770, .35], ['se-mb-p-coins', 2700, .4], ['se-lf-bond', 3020, .7]];
(async () => { const { serve, boot, playwright } = m.exports, server = await serve(), browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all([0, 1].map(async (land) => { const name = `遠征-受け取りの演出-豪華-${land ? '横' : '縦'}`, dir = path.join(OUT, `.frames-${land}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const { page } = await boot(browser, false, land ? { width: 844, height: 390 } : { width: 390, height: 844 });
    const ready = async (tier) => { await page.evaluate(scene, { land: !!land, tier }); await page.waitForFunction(() => [...document.querySelectorAll('#fx img')].every((i) => i.complete && i.naturalWidth)); await page.waitForTimeout(400); };
    if (!land) { for (const t of [0, 1, 2]) { await ready(t); for (const [n, at] of [['a', 1900], ['b', 2200]]) { await page.evaluate((x) => __fxAt(x), at); await page.screenshot({ path: path.join(OUT, `.t${t}${n}.jpg`), type: 'jpeg', quality: 88 }); } } execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...['0a', '0b', '1a', '1b', '2a', '2b'].flatMap((k) => ['-i', path.join(OUT, `.t${k}.jpg`)]), '-filter_complex', '[0][1][2][3][4][5]hstack=6,scale=1800:-1', path.join(OUT, '遠征-袋の3段階.jpg')]); ['0a', '0b', '1a', '1b', '2a', '2b'].forEach((k) => fs.rmSync(path.join(OUT, `.t${k}.jpg`))); }
    await ready(2);
    const N = Math.round(LEN / 1000 * FPS); for (let i = 0; i < N; i++) { await page.evaluate((t) => __fxAt(t), i * 1000 / FPS); await page.screenshot({ path: path.join(dir, `${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 85 }); }
    const mix = SE.map(([, at, v], i) => `[${i + 1}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${v},adelay=${at}|${at}[s${i}]`).join(';') + `;${SE.map((_, i) => `[s${i}]`).join('')}amix=inputs=${SE.length}:normalize=0,alimiter=limit=0.9,apad[a];[0:v]tpad=stop_mode=clone:stop_duration=${HOLD / 1000}[v]`;
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%03d.jpg'), ...SE.flatMap(([k]) => ['-i', path.join(ROOT, 'monster-hero/audio', `${k}.mp3`)]), '-filter_complex', mix, '-map', '[v]', '-map', '[a]', '-t', String((LEN + HOLD) / 1000), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%03d.jpg'), '-vf', `select='not(mod(n\\,15))',scale=${land ? 500 : 260}:-1,tile=${land ? '2x4' : '8x1'}`, '-frames:v', '1', '-update', '1', path.join(OUT, `${name}-コマ.jpg`)]);
    fs.rmSync(dir, { recursive: true, force: true }); console.log('できた', name); })); } finally { await browser.close(); server.close(); } })().catch((e) => { console.error(e); process.exit(1); });
