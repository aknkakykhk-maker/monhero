// 受け取りの演出の見本(ゲームには入れない)。node return-fx.js <出力フォルダ>
// 本物のゲームを開いて石の見た目を借り、その上に演出を重ねて、1コマずつ止めて撮る(だからコマ落ちしない)
const fs = require('fs'), path = require('path'), Module = require('module'), { execFileSync } = require('child_process');
const ROOT = process.env.MH_ROOT || path.resolve(__dirname, '..', '..', '..'), OUT = path.resolve(process.argv[2] || __dirname), FPS = 30, LEN = 4200;
process.env.PORT = '8951';
const TEAM = [['Mocchi', 397, 400], ['Suezo', 316, 344], ['Golem', 286, 318], ['Tiger', 251, 288]];
const GOT = [['breederXp', '経験値', '+183,866'], ['diamond_300', 'ダイヤ', '+1,851,000'], ['bond', '絆経験値', '+643,529'], ['rainbow_psyche', 'プシュケー', '+3,702']];
const HEART = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M20 35C6 25 4 18 4 13a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 5-2 12-16 22z" fill="#f472b6" stroke="#831843" stroke-width="2"/></svg>')}`;
const html = (land) => {
  const W = land ? 844 : 390, H = land ? 390 : 844, ground = land ? 262 : 500, size = land ? 118 : 104, gap = land ? 112 : 88;
  const x = (i) => (land ? 230 : W / 2) + (i - 1.5) * gap - size / 2, sackX = (land ? 230 : W / 2) - 56, sackY = ground - 62;
  const cw = land ? 178 : 175, cx = (i) => (land ? 470 : 16) + (i % 2) * (cw + 8), cy = (i) => (land ? 74 : 590) + (i >> 1) * (land ? 98 : 76), ch = land ? 90 : 68;
  let css = `#fx{position:fixed;inset:0;z-index:99999;overflow:hidden;background:#10201b;color:#fff}#fx>*{position:absolute}#fx .bg{inset:0 0 auto 0;height:${land ? H : 700}px;background:url(images/story-bg/bq_op_01_field.jpg) 50% ${land ? 62 : 50}%/cover}
  #fx .sh{inset:0;background:linear-gradient(180deg,transparent ${land ? 78 : 64}%,#0d1a16 ${land ? 108 : 80}%)}#fx .m{width:${size}px;height:${size}px}#fx .m img{width:100%;height:100%;object-fit:contain}
  #fx .lv{font-size:13px;font-weight:900;width:${gap}px;text-align:center;white-space:nowrap;text-shadow:0 1px 3px #000,0 0 3px #000}#fx .c{width:${cw}px;height:${ch}px}#fx .t{font-size:11px;font-weight:700;color:#cbd5e1}#fx .n{font-size:16px;font-weight:900;color:#fde047;font-variant-numeric:tabular-nums}
  #fx .title{left:0;right:0;top:${land ? 18 : 40}px;text-align:center;font-size:24px;font-weight:900;text-shadow:0 2px 6px #000}`;
  const anim = (sel, name, frames, dur, delay, ease = 'linear') => { css += `@keyframes ${name}{${frames}}${sel}{animation:${name} ${dur}ms ${ease} ${delay}ms both}`; };
  let body = '<div class="bg"></div><div class="sh"></div>';
  TEAM.forEach(([k], i) => { const hops = Array.from({ length: 7 }, (_, s) => { const p = s / 6, far = (1 - p) * (W - x(0) + 40); return `${(p * 100).toFixed(1)}%{transform:translate(${far.toFixed(0)}px,0)}${s < 6 ? `${((p + 1 / 12) * 100).toFixed(1)}%{transform:translate(${((1 - p - 1 / 12) * (W - x(0) + 40)).toFixed(0)}px,-14px)}` : ''}`; }).join('');
    body += `<div class="m m${i}" style="left:${x(i)}px;top:${ground - size}px"><img src="images/monster-body-s/${k}.webp"></div>`; anim(`#fx .m${i}`, `walk${i}`, hops, 950, i * 90 - 120); });
  body += `<img class="sack" src="images/home-refresh/home/gift.webp" style="left:${sackX}px;top:${sackY}px;width:112px;height:112px">`;
  // 袋: 落ちて着く → 2回ゆれる → 中身が出ると消える
  anim('#fx .sack', 'sack', '0%{opacity:0;transform:translateY(-150px)}22%{opacity:1;transform:translateY(0)}28%{transform:translateY(-10px)}34%{transform:translateY(0)}48%{transform:translateX(-6px)}56%{transform:translateX(6px)}64%{transform:translateX(-6px)}72%{transform:translateX(0);opacity:1}100%{opacity:0}', 1250, 900);
  GOT.forEach(([k, t, n], i) => { const cX = cx(i), cY = cy(i), fromX = sackX + 34, fromY = sackY + 20, toX = cX + 12, toY = cY + ch / 2 - 20, dx = toX - fromX, dy = toY - fromY, at = 1750 + i * 130, up = land ? 110 : 190;
    body += `<div class="c c${i} mh-panel rounded-2xl border border-white/10 bg-slate-900/70" style="left:${cX}px;top:${cY}px"><div style="position:absolute;left:60px;top:50%;transform:translateY(-50%)"><div class="t">${t}</div><div class="n n${i}">${n}</div></div></div>`;
    body += `<img class="i i${i}" src="${k === 'bond' ? HEART : `images/home-refresh/items/${k}.webp`}" style="left:${fromX}px;top:${fromY}px;width:40px;height:40px;object-fit:contain">`;
    const arc = [0, .15, .3, .45, .6, .75, .9, 1].map((p) => `${p * 100}%{opacity:${p ? 1 : 0};transform:translate(${(dx * p).toFixed(1)}px,${(dy * p - up * 4 * p * (1 - p)).toFixed(1)}px)}`).join('');
    anim(`#fx .i${i}`, `fly${i}`, arc, 620, at); anim(`#fx .c${i}`, `card${i}`, '0%{opacity:0}100%{opacity:1}', 200, at + 300); anim(`#fx .n${i}`, `num${i}`, '0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:none}', 180, at + 600, 'ease-out'); });
  TEAM.forEach(([, a, b], i) => { body += `<div class="lv l${i}" style="left:${x(i) + size / 2 - gap / 2}px;top:${ground + 4}px">Lv.${a}${land ? "" : "<br>"}<span style="color:#fde047"> → ${b}</span></div>`; anim(`#fx .l${i}`, `lv${i}`, '0%{opacity:0;transform:translateY(8px)}100%{opacity:1;transform:none}', 220, 2500 + i * 60, 'ease-out'); });
  body += '<div class="title">おかえり!</div>'; anim('#fx .title', 'title', '0%{opacity:0;transform:translateY(-10px)}100%{opacity:1;transform:none}', 250, 800, 'ease-out');
  body += `<div class="btn" style="left:${land ? 470 : 16}px;top:${land ? 300 : 762}px;width:${land ? 364 : 358}px"><button type="button" class="mhg-plate wide"><span>閉じる</span></button></div>`; anim('#fx .btn', 'btn', '0%{opacity:0}100%{opacity:1}', 220, 2700);
  return `<style>${css}</style>${body}`;
};
const f = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'); let s = fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '');
s = s.slice(0, s.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
const m = new Module(f); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(`${s}\nmodule.exports={serve,boot,playwright:require('playwright')};`, f);
(async () => { const { serve, boot, playwright } = m.exports, server = await serve(), browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all([0, 1].map(async (land) => { const name = `遠征-受け取りの演出-${land ? '横' : '縦'}`, dir = path.join(OUT, `.frames-${land}`); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const { page } = await boot(browser, false, land ? { width: 844, height: 390 } : { width: 390, height: 844 });
    await page.evaluate((h) => { const d = document.createElement('div'); d.id = 'fx'; d.innerHTML = h; document.body.appendChild(d); window.__fx = d.getAnimations({ subtree: true }); __fx.forEach((a) => a.pause()); }, html(!!land));
    await page.waitForFunction(() => [...document.querySelectorAll('#fx img')].every((i) => i.complete && i.naturalWidth)); await page.waitForTimeout(800);
    // 動きが終わったあと(3秒から)は同じ絵なので撮らずに伸ばす
    const N = Math.round(3.1 * FPS); for (let i = 0; i < N; i++) { await page.evaluate((t) => { __fx.forEach((a) => { a.currentTime = t; }); }, i * 1000 / FPS); await page.screenshot({ path: path.join(dir, `${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 88 }); }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%03d.jpg'), '-vf', `tpad=stop_mode=clone:stop_duration=${(LEN - 3100) / 1000}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%03d.jpg'), '-vf', `select='not(mod(n\\,13))',scale=${land ? 500 : 260}:-1,tile=${land ? '2x4' : '7x1'}`, '-frames:v', '1', '-update', '1', path.join(OUT, `${name}-コマ.jpg`)]);
    fs.rmSync(dir, { recursive: true, force: true }); console.log('できた', name); })); } finally { await browser.close(); server.close(); } })().catch((e) => { console.error(e); process.exit(1); });
