#!/usr/bin/env node
// 起動時の画面(index.html の静的な画面 → React のブート画面 → READY → 入場)を、止め絵と動画で撮る道具。
// 2026-12-05 社長「起動時の画面も一新したい。背景から演出やゲージの動きも全部最新版に」(開発部クラフト)。
//
//   SHOT_DIR=<置き場> [TAG=before|after] [SIZES=tate,tate-s,yoko] [VIDEO=1] [REDUCE=1] node tools/boot/boot-screen-shots.js
//
// 止め絵(大きさごと): <TAG>-<大きさ>-1-static.png(静的な画面・ゲージの途中)/ -2-react.png(React のブート画面・ゲージの終わりぎわ)/
//   -3-ready.png(READY)/ -4-enter.png(押した直後)/ -5-title.png(タイトル)
// 2段の切り替わりで絵が跳ねないか: 静的と React の「絵・題・ゲージ」の位置の差(px)を表で出す(±2px までが目安)。
// 動画(VIDEO=1・縦390): <TAG>-boot-390.mp4(遅い回線を真似て、起動の始まりから HOME まで)
//
// 配信は細切れにして遅い回線を真似る。本体の途中と、タイトルBGMの前で止めて、その場面を撮ってから先へ進める。
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const seeds = require(path.resolve(__dirname, 'quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8993;
const SHOT_DIR = path.resolve(process.env.SHOT_DIR || path.join(ROOT, 'tools/out/boot-screen'));
const TAG = process.env.TAG || 'after';
const ALL_SIZES = { tate: { w: 390, h: 844, name: '390x844' }, 'tate-s': { w: 320, h: 568, name: '320x568' }, yoko: { w: 844, h: 390, name: '844x390' } };
const SIZES = (process.env.SIZES || 'tate,tate-s,yoko').split(',').filter((k) => ALL_SIZES[k]);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };

// 門: 開くまで、その先を配らない
const gate = () => { let open; const p = new Promise((r) => { open = r; }); return { wait: p, open }; };
let gates = null, speed = null;
const serve = () => new Promise((r) => { const s = http.createServer(async (req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  const f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  const buf = fs.readFileSync(f);
  const isGame = /game-system\.compiled\.js$/.test(rel), isBgm = /\/audio\/bgm-/.test(rel);
  if (isBgm && gates) await gates.bgm.wait;
  const chunk = speed ? speed.chunk : buf.length, delay = speed ? speed.delay : 0;
  let sent = 0, held = false;
  const push = async () => {
    if (res.destroyed) return;
    if (sent >= buf.length) { res.end(); return; }
    if (isGame && gates && !held && sent >= buf.length * 0.45) { held = true; await gates.game.wait; }
    const next = Math.min(buf.length, sent + chunk);
    res.write(buf.slice(sent, next)); sent = next;
    if (delay) setTimeout(push, delay); else setImmediate(push);
  };
  push();
}); s.listen(PORT, () => r(s)); });

const seed = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  put('mh_clears_Beginner', 3); put('mh_gold', 12345);
};
const prep = async (page) => {
  page.on('pageerror', (e) => console.log('エラー', String(e).slice(0, 160)));
  await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  await page.addInitScript(seed);
  await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
};
// 絵・題・ゲージの位置(静的と React で同じ物を指す目印を順に探す)
const boxes = () => {
  const pick = (sels) => { for (const s of sels) { const e = document.querySelector(s); if (e) { const r = e.getBoundingClientRect(); if (r.width > 0) return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; } } return null; };
  const st = document.getElementById('loading'); const staticOn = st && st.style.display !== 'none';
  const root = staticOn ? '#loading ' : '.mh-boot-screen ';
  return {
    art: pick([root + '[data-boot-art]', root + '.static-mocchi', root + '.mh-mocchi-wrap']),
    title: pick([root + '[data-boot-title]', root + 'h1']),
    gauge: pick([root + '[data-boot-gauge]', root + '.static-progress', root + '.mh-progress']),
    pct: pick([root + '[data-boot-pct]', root + 'strong']),
  };
};

(async () => {
  const { chromium } = require('playwright');
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const url = `http://localhost:${PORT}/monster-hero/index.html`;
  const rows = [];
  for (const key of SIZES) {
    const sz = ALL_SIZES[key];
    gates = { game: gate(), bgm: gate() }; speed = { chunk: 512 * 1024, delay: 4 };
    const ctx = await browser.newContext({ viewport: { width: sz.w, height: sz.h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, reducedMotion: process.env.REDUCE ? 'reduce' : 'no-preference' });
    const page = await ctx.newPage(); await prep(page);
    const shot = (n) => page.screenshot({ path: path.join(SHOT_DIR, `${TAG}-${sz.name}-${n}.png`) });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => window.__mhBoot && window.__mhBoot.percent() >= 20, null, { timeout: 60000 });
    await page.waitForTimeout(900);
    const a = await page.evaluate(boxes); await shot('1-static');
    gates.game.open();
    await page.waitForSelector('.mh-boot-screen', { timeout: 90000 });
    await page.waitForTimeout(900);
    const b = await page.evaluate(boxes); await shot('2-react');
    gates.bgm.open();
    await page.getByRole('button', { name: 'TAP TO START' }).waitFor({ timeout: 90000 });
    await page.waitForTimeout(1200);
    await shot('3-ready');
    await page.getByRole('button', { name: 'TAP TO START' }).click();
    await page.waitForTimeout(380); await shot('4-enter');
    await page.getByRole('button', { name: 'トップ画面へ進む' }).waitFor({ timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1200); await shot('5-title');
    const d = (k) => (a[k] && b[k]) ? `${b[k][0] - a[k][0]},${b[k][1] - a[k][1]} (幅${b[k][2] - a[k][2]} 高${b[k][3] - a[k][3]})` : '—';
    rows.push(`| ${sz.name} | ${d('art')} | ${d('title')} | ${d('gauge')} | ${d('pct')} |`);
    await ctx.close();
  }
  console.log('静的 → React の位置の差(左,上 と 大きさ・px)\n| 画面 | 絵 | 題 | ゲージ | % |\n| --- | --- | --- | --- | --- |\n' + rows.join('\n'));

  if (process.env.VIDEO) {
    gates = null; speed = { chunk: 96 * 1024, delay: Number(process.env.VIDEO_DELAY || 16) }; // 約 6MB/秒 → 起動に 5〜6 秒
    const vdir = path.join(SHOT_DIR, '_video'); fs.rmSync(vdir, { recursive: true, force: true });
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, recordVideo: { dir: vdir, size: { width: 390, height: 844 } } });
    const page = await ctx.newPage(); await prep(page);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).waitFor({ timeout: 120000 });
    await page.waitForTimeout(2200);
    await page.getByRole('button', { name: 'TAP TO START' }).click();
    const top = page.getByRole('button', { name: 'トップ画面へ進む' });
    await top.waitFor({ timeout: 90000 }); await page.waitForTimeout(1800);
    await top.click({ force: true }).catch(() => {});
    await page.locator('button[aria-label="モンヒロバトル"]').waitFor({ timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await ctx.close();
    const webm = fs.readdirSync(vdir).filter((f) => f.endsWith('.webm')).map((f) => path.join(vdir, f))[0];
    const out = path.join(SHOT_DIR, `${TAG}-boot-390.mp4`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '30', '-preset', 'slow', '-r', '30', '-movflags', '+faststart', '-an', out]);
    fs.rmSync(vdir, { recursive: true, force: true });
    console.log('動画:', path.relative(ROOT, out), Math.round(fs.statSync(out).size / 1024) + 'KB');
  }
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
