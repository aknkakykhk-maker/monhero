#!/usr/bin/env node
// 演奏中の表示の作り直し(試作・30-rhythm-hud-look.jsx)を、状態ごとに撮って確かめる。
//   node tools/mode/rhythm-hud-look-shots.js --out <フォルダ> [--looks 0,1,2,3] [--w 390 --h 844] [--stage mid|off] [--view 回]
// 撮る状態: ふつう / コンボ523 / ライフ少ない / DOWN。点やライフの字は、画面へ出す値(hud)だけを撮影用のブラウザの中で書き換える(判定・記録には触れない)。
// 確かめる: 表示どうしが重ならない・画面の外へ出ない・ページのエラーが無い
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed.js'));
const OUT = path.resolve(arg('out', path.join(ROOT, 'tools/out/hud-look'))), W = +arg('w', 390), H = +arg('h', 844), STAGE = arg('stage', 'mid'), ROT = arg('view', '') === '回', SONG = arg('song', 'almagest');
const mime = f => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream');
const SEED = look => `(() => { const put=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));};
  put('mh_breeder_name','モンヒロ太郎');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);
  for(const k of ['mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_rhythm_hell_story_seen_v1'])put(k,true);
  put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_rhythm_owned_songs_v1',['${SONG}']);
  put('mh_rhythm_best_v1',{'${SONG}':Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d=>[d,{bestScore:900000,maxCombo:10,played:true,clear:true}]))});
  localStorage.setItem('mh_rhythm_canvas_v1','webgl');${STAGE !== 'off' ? `localStorage.setItem('mh_rhythm_stage3d_proto_v1','${STAGE}');` : ''}${look !== '0' ? `localStorage.setItem('mh_rhythm_hud_look_v1','${look}');` : ''}})()`;
let failed = 0;
async function run(browser, look) {
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
  await context.route('**/*', route => {
    const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
    if (m) { const f = path.join(ROOT, decodeURIComponent(m[1].split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' }); return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } }); }
    return /supabase\.co/.test(u) ? sb.handle(route) : route.abort();
  });
  await context.addInitScript(() => { window.__mhSupabaseStubbed = true; }); await context.addInitScript(SEED(look)); await context.addInitScript(eventStorySeed());
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
  const click = re => page.evaluate(p => { const b = [...document.querySelectorAll('button,summary')].find(x => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
  const down = s => page.evaluate(s => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true })); }, s);
  const shut = async n => { for (let i = 0; i < n; i++) { if (!(await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
  await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 }); await down({ text: 'TAP TO START' });
  await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 }); await down({ aria: 'トップ画面へ進む' });
  await page.waitForTimeout(1800); await shut(12);
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(1500); await shut(6);
  await click('ソロライブ'); await page.waitForTimeout(1800); await shut(3);
  if (ROT) { await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await page.waitForTimeout(1200); }
  await page.evaluate(s => document.querySelector(`[data-rhythm-song-row="${s}"]`)?.click(), SONG); await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelector('[data-rhythm-difficulty="HELL"]')?.click()); await page.waitForTimeout(500);
  if (!(await click('^(▶\\s*)?決定$'))) throw new Error('曲を始められない');
  await page.waitForFunction(() => window.__mhTestHooks?.rhythmSongMs?.() > 600, null, { timeout: 60000, polling: 100 });
  const AM = { MARVELOUS: 9, EXCELLENT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 };
  const states = [['ふつう', { score: 388808, combo: 64, last: 'MARVELOUS', lastPrecise: false, fastSlow: 'FAST', counts: AM, life: 1000 }],
    ['コンボ523', { score: 1004268, combo: 1523, last: 'MARVELOUS', lastPrecise: true, fastSlow: '', counts: AM, life: 760 }],
    ['ライフ少ない', { score: 204100, combo: 7, last: 'GOOD', lastPrecise: false, fastSlow: 'SLOW', counts: { ...AM, MISS: 5 }, life: 180 }],
    ['DOWN', { score: 204100, combo: 0, last: 'MISS', lastPrecise: false, fastSlow: '', counts: { ...AM, MISS: 9 }, life: 0 }]];
  // 撮る間は、演奏の側からの書き換え(叩かないので MISS が続く)を止めて、決めた値だけを出す
  await page.evaluate(() => { const h = RHYTHM_PLAY_WATCH.hud; h._mhSet = h.set; h.set = () => {}; });
  for (const [name, patch] of states) {
    await page.evaluate(p => RHYTHM_PLAY_WATCH.hud._mhSet(p), patch); await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(OUT, `${look}-${name}.png`) });
    const bad = await page.evaluate(() => {
      const names = { 点: '[data-rhythm-score]', ランク: '[data-rhythm-rank-badge]', 曲の行: '[data-rhythm-hud-row2]', 'ライフの数': '[data-rhythm-life-value]', 一時停止: '[data-rhythm-pause]', 時間: '[data-rhythm-song-time]', ゲージ: '[data-rhythm-luck]', コンボ: '[data-rhythm-combo]', 判定: '[data-rhythm-judgment-display]' };
      const box = {}, out = [];
      for (const k in names) { const e = document.querySelector(names[k]); if (!e) continue; const r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0) box[k] = r; }
      for (const k in box) { const r = box[k]; if (k !== '判定' && (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1)) out.push(`${k}が画面の外`); }
      const ks = Object.keys(box); for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const a = box[ks[i]], b = box[ks[j]]; const x = Math.min(a.right, b.right) - Math.max(a.left, b.left), y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (x > 2 && y > 2) out.push(`${ks[i]}と${ks[j]}が重なる(${x.toFixed(0)}×${y.toFixed(0)})`); }
      const r = document.querySelector('[data-rhythm-hud-row2]')?.getBoundingClientRect(); return out;
    });
    if (name === 'ふつう' && look === '3') console.log('  帯: ' + await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-life-track],[data-rhythm-song-clock]>div:first-child>div')].map(e => e.style.transform + ' 線' + RHYTHM_JUDGMENT_LINE_Y.ratio.toFixed(3) + ' 持上' + rhythmSkyLiftRatio(RHYTHM_JUDGMENT_LINE_Y.ratio).toFixed(3)).join(' | ')));
    if (bad.length) { failed++; console.log(`✗ 案${look} ${name}: ${bad.join(' / ')}`); } else console.log(`✓ 案${look} ${name}`);
  }
  if (errors.length) { failed++; console.log(`✗ 案${look}: ${errors.slice(0, 2).join(' / ')}`); }
  await context.close();
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  try { await Promise.all(arg('looks', '1,2,3').split(',').map(l => run(browser, l).catch(e => { failed++; console.log(`✗ 案${l}: ${String(e.message).slice(0, 200)}`); }))); } finally { await browser.close(); }
  process.exit(failed ? 1 : 0);
})();
