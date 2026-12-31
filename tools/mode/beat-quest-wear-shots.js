#!/usr/bin/env node
// 装備を重ねた姿を、本物の戦闘画面で撮る(ビルド後、Playwright の Chromium で実行)。
//   node tools/mode/beat-quest-wear-shots.js <モンスター> <出力先> <装備:ランク,…> [倍率]
//   例: node tools/mode/beat-quest-wear-shots.js Mocchi /tmp/wear none,chest-mask:U,chest-mantle:t14
//   複数を同時に付けるときは + でつなぐ(chest-mask:U+arm-bangle:U)。武器はいつも持たせる
// 立ち絵はこのページの中だけで重ねた絵に差し替え、ファイルへは書かない。印も撮影ページの中だけで入れる。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../..');
const [sp, dir, list = 'none', dpr = '3'] = process.argv.slice(2);
const weapons = { Mocchi: 'sword', Tiger: 'spear', Suezo: 'staff' };
const shots = list.split(',').map(s => s === 'none' ? [] : s.split('+').map(v => v.split(':')));
if (!Object.hasOwn(weapons, sp) || !dir || shots.flat().some(v => !/^[a-z-]+$/.test(v[0]) || !/^(U|t\d\d)$/.test(v[1] || ''))) throw Error('引数を確認してください');
const out = path.resolve(dir);
fs.mkdirSync(out, { recursive: true });
const source = fs.readFileSync(path.join(ROOT, 'tools/mode/beat-quest-wield-shots.js'), 'utf8');
function extract(a, b) {
  const start = source.indexOf(a) + a.length;
  const end = source.indexOf(b, start);
  if (start < a.length || end < start) throw Error('「' + a + '」を確認してください');
  return eval('(' + source.slice(start, end).trim().replace(/;$/, '') + ')');
}
const INIT = extract('const INIT = ', '\n// 1戦を作る');
const BATTLE = extract('const BATTLE = ', '\n(async () => {');
const origin = 'http://localhost:37491';
async function game(page) {
  // HTTP サーバーを立てず、ゲーム本体と絵だけを手元のファイルから渡す。
  await page.context().route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) {
      if (url.hostname.includes('supabase')) return route.fulfill({ contentType: 'application/json', body: '[]' });
      return route.abort();
    }
    const file = path.resolve(ROOT, '.' + decodeURIComponent(url.pathname));
    if (!file.startsWith(ROOT + '/') || !fs.statSync(file, { throwIfNoEntry: false })?.isFile()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ path: file });
  });
  await page.context().routeWebSocket(/.*/, ws => ws.close());
  await page.addInitScript(INIT);
  await page.addInitScript(() => localStorage.setItem('mh_beat_quest_open_guide_v1', JSON.stringify({ v:1, stop:true })));
  await page.goto(origin + '/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForSelector('.bd-tap, .mhb-start',{timeout:90000}); await page.evaluate(()=>document.querySelector('.bd-tap')?.click());
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force:true, timeout:90000 });
  const wait = ms => page.waitForTimeout(ms);
  const on = selector => page.waitForSelector(selector, { timeout:90000 });
  const click = selector => page.evaluate(s => document.querySelector(s)?.click(), selector);
  await on('main.mh-home-scene');
  for (let i = 0; i < 8 && await page.evaluate(() => {
    const node = [...document.querySelectorAll('button')].find(b => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test(b.innerText.trim()));
    if (node) node.click();
    return !!node;
  }); i++) await wait(250);
  await click('[data-home-fac="rhythm"]');
  await on('[data-rhythm-mode-hub]');
  await click('[data-rhythm-mode-hub]');
  await on('[data-beat-quest-title-continue]:not([disabled])');
  await click('[data-beat-quest-title-continue]');
  await on('[data-rhythm-hub]');
  await wait(900);
  await click('[data-rhythm-hub-intro-ok]');
  await wait(300);
  await click('[data-rhythm-hub-quest]');
  await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout:60000 });
  await wait(300);
  const wear = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-wear.jsx'), 'utf8');
  await page.addScriptTag({ content: wear.replace('BEAT_QUEST_WEAR_ON = false', 'BEAT_QUEST_WEAR_ON = true') });
}

async function shot(page, gear) {
  await page.evaluate(async ([sp, gear]) => {
    const load = async src => { const im = new Image(); im.src = src; await im.decode(); return im; };
    const pics = {}, ranks = {}, base = await load(ALL_PLAYER_MONSTERS[sp].imgUrl);
    for (const [n, r] of gear) { pics[n] = await load('images/beat-quest-armor/' + n + '-' + r + '.webp'); ranks[n] = r; }
    // 武器を持たせた体(回りに余白のある1枚)ができた所へ、後ろの布と前の装備をはさむ
    const plain = window.__wearPlain ||= BEAT_QUEST_GRIP.onBody.bind(BEAT_QUEST_GRIP);
    BEAT_QUEST_GRIP.onBody = async (cv, arm, wim, iw, ih, z, x0, y0) => {
      const out = await plain(cv, arm, wim, iw, ih, z, x0, y0), p = (out.width - cv.width) / 2, X = p + x0, Y = p * 2 + y0;
      const L = gear.length && beatQuestWearLayers(sp, base, pics, ranks, { posed: beatQuestWieldCv(iw, ih, g => g.drawImage(out, -X / z, -Y / z, out.width / z, out.height / z)), k: Math.min(1, z), arms: beatQuestGripKid(arm.sp, arm.form).how === 'hand' ? [Math.PI - (beatQuestGripPose(arm.sp, arm.form).a) * Math.PI / 180, null] : null });
      if (!L) return out;
      const put = (g, im) => g.drawImage(im, X - L.m * z, Y - L.m * z, im.width / L.k * z, im.height / L.k * z);
      return beatQuestWieldCv(out.width, out.height, g => { g.imageSmoothingQuality = 'high'; put(g, L.back); g.drawImage(out, 0, 0); put(g, L.front); });
    };
    beatQuestArtCache.clear(); beatQuestArtDone.clear(); BEAT_QUEST_BOUT_GEO.clear(); BEAT_QUEST_WIELD.stills.clear();
  }, [sp, gear]);
  await page.evaluate(BATTLE, [[[sp, weapons[sp]]], 1, 1, 'ally', 'wa', true]);
  await page.waitForFunction(() => {
    const images = [...document.querySelectorAll('.bqp-allies img')];
    return images.length && images.every(i => i.complete && i.naturalWidth > 1 && i.hasAttribute('data-wield') && /^blob:/.test(i.src));
  }, null, { timeout: 60000 });
  await page.waitForTimeout(900);
  const file = path.join(out, sp + '-' + (gear.map(v => v.join('-')).join('+') || 'none') + '.png');
  await page.screenshot({ path: file });
  console.log(file, JSON.stringify(await page.locator('.bqp-allies img').first().boundingBox()));
}

(async () => {
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu-compositing', '--disable-background-networking', '--host-resolver-rules=MAP * ~NOTFOUND'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(dpr), hasTouch: true, isMobile: true, serviceWorkers: 'block', locale: 'ja-JP' });
  const errors = [];
  page.on('pageerror', e => { errors.push(e.message); console.error(e.message.slice(0, 320)); });
  try {
    await game(page);
    for (const gear of shots) await shot(page, gear);
    if (errors.length) throw Error('ページのエラー ' + errors.length + '件');
  } catch (err) {
    await page.screenshot({ path: path.join(out, 'error.png'), timeout: 12000 }).catch(() => {});
    throw err;
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
