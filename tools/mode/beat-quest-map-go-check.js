#!/usr/bin/env node
// ビートクエストの地図で、「出発」や進むボタンが画面の中にあって押せるかを、第2〜10話と体験版の終わり × 背の低い縦と横 で見る(背の低い縦で、下へ外れて押せなかった・2026-12-28)。保存は検査のブラウザの中だけ・通信は止める。第1話は地図を通らずに始まるので見ない
//   node tools/mode/beat-quest-map-go-check.js [--sizes 375x553,…] [--shot <フォルダ>]
//   見る形: 次に遊ぶ話(1つ前までクリア)・修行の場・体験版の終わり(第1章を全部クリア。札の頭に知らせの帯が乗る)。どれも「装備に空きがあります」の行が出る持ち物で見る(札がいちばん高くなる)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const SIZES = opt('--sizes', '320x568,360x560,375x553,375x600,390x664,568x320,667x331,844x340').split(',').map((s) => s.split('x').map(Number)), SHOT = opt('--shot', ''), EPS = opt('--eps', '2,3,4,5,6,7,8,9,10,trial').split(',').map((x) => (x === 'trial' ? x : Number(x))), { passTitle } = require('../boot/pass-boot');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const src = fs.readFileSync(path.join(__dirname, 'beat-quest-gear5-shots.js'), 'utf8'), fn = (n) => { const a = src.indexOf(`const ${n} = `) + `const ${n} = `.length; return eval(`(${src.slice(a, src.indexOf('\n};', a) + 2)})`); };
let ng = 0, seen = 0; const bad = [];
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((done) => srv.listen(0, done)); if (SHOT) fs.mkdirSync(SHOT, { recursive: true });
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), errs = [];
  const one = async (key) => { const trial = key === 'trial', ep = trial ? 11 : key, name = trial ? '体験版の終わり' : `第${ep}話`;
    const cx = await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', deviceScaleFactor: SHOT ? 2 : 1 }), page = await cx.newPage(); page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
    await page.addInitScript((t) => { if (!t) { window.__mhBeatQuestFull = true; window.__mhBeatQuestAllChapters = true; } }, trial); { const Z = require('../boot/quiet-boot-seed'); for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(Z[f]()); } // ほかの遊びのお話・知らせを出さない
    await page.addInitScript(fn('INIT'), require('../boot/quiet-boot-seed').beatQuestTutorialIds()); await page.addInitScript(fn('SEED')); await page.addInitScript(fn('SEED_ARMS'), 'full');
    await page.addInitScript((n) => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), done = Array.from({ length: n - 1 }, (_, i) => i + 1); put('mh_beat_quest_open_guide_v1', { v: 1, stop: true });
      put('mh_beat_quest_open_story_v2', { v: 1, started: done, cleared: done }); put('mh_beat_quest_open_party_v2', { members: [{ sp: 'Mocchi', exp: 9040 }, ...(n > 2 ? [{ sp: 'Tiger', exp: 15040 }] : []), ...(n > 3 ? [{ sp: 'Suezo', exp: 12040 }] : [])] }); put('mh_beat_quest_open_wield_v3', { Mocchi: ['a1', null, null, null] }); }, ep);
    await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 12 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await page.waitForTimeout(250);
    const go = async (s) => { await page.waitForSelector(s, { timeout: 60000, state: 'attached' }); await page.evaluate((x) => document.querySelector(x).click(), s); await page.waitForTimeout(250); };
    await go('[data-home-fac="rhythm"]'); await go('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]', { timeout: 60000 }); await page.waitForTimeout(400); await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await go(trial ? '[data-rhythm-hub-story]' : '[data-rhythm-hub-quest]');
    await page.waitForSelector('[data-beat-quest-map],[data-beat-quest-story-open]', { timeout: 60000, state: 'attached' }); /* 決まった時間だけ待つと、遅い台で「物語」が出る前に通り過ぎ、入口のまま止まる */ await page.waitForTimeout(500); await page.evaluate(() => { if (!document.querySelector('[data-beat-quest-map]')) document.querySelector('[data-beat-quest-story-open]')?.click(); }); await page.waitForSelector('[data-beat-quest-map-card]', { timeout: 60000 }); await page.waitForTimeout(400);
    const see = async (what) => { for (const [w, h] of SIZES) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(SHOT ? 1700 : 120); /* 撮る時は、相棒が歩き終わるのを待つ */ seen++;
      // 進むボタンが、画面の中にあって、その真ん中を押すとそのボタンに当たる。札の中を送れば出る物も、送る前から見えている事
      const look = () => page.evaluate(() => { const card = document.querySelector('[data-beat-quest-map-card]'), l = card ? [...card.querySelectorAll('[data-beat-quest-map-go],[data-beat-quest-lap-open],[data-beat-quest-story-skip]')] : [], out = []; if (!l.length) return ['進むボタンが無い']; card.scrollTop = 0;
        for (const e of l) { const x = e.getBoundingClientRect(), at = document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2), low = document.elementFromPoint(x.left + x.width / 2, x.bottom - 3); if (x.bottom > innerHeight + 0.5) out.push(`「${e.innerText.trim()}」が下へ ${Math.round(x.bottom - innerHeight)}px 外れる`); else if (!at || !(e === at || e.contains(at)) || !low || !(e === low || e.contains(low))) out.push(`「${e.innerText.trim()}」の上に物がかぶる`); if (x.height < 40) out.push(`「${e.innerText.trim()}」が低い ${Math.round(x.height)}px`); }
        const area = document.querySelector('.mhbq-map-area'), a = area && area.getBoundingClientRect(); if (a && a.height < 120) out.push(`地図が低すぎる ${Math.round(a.height)}px`); 
        const pal = document.querySelector('.road-pal'), sign = document.querySelector('.road-sign[aria-pressed="true"]'); if (pal && sign && innerHeight > innerWidth) { const p = pal.getBoundingClientRect(), g = sign.getBoundingClientRect(), over = sign.offsetTop + sign.offsetHeight - pal.offsetTop /* 歩く・はねる動きは数えない */; if (over > 0.5 && p.right > g.left && p.left < g.right) out.push(`相棒が話の札に ${Math.round(over)}px 重なる`); } return out; }); let r = await look(); for (let i = 0; r.length && i < 12; i++) { await page.waitForTimeout(250); r = await look(); } // 混んだ機械では、大きさを替えた後の並べ直しが遅れる。3秒待っても直らない物だけを赤にする
      if (r.length) { ng++; bad.push(`${name} ${what} ${w}x${h}: ${r.join('・')}`); } if (SHOT) await page.screenshot({ path: path.join(SHOT, `ep${key}-${what}-${w}x${h}.png`) });
    } await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(200); };
    if (trial) { if (!await page.evaluate(() => !!document.querySelector('[data-beat-quest-map-card] [data-beat-quest-trial-end]'))) { ng++; bad.push('体験版の終わり: 知らせの帯が出ていない'); } await see('全部クリア'); await cx.close(); return; }
    const on = await page.evaluate((n) => document.querySelector(`[data-beat-quest-story-ep="${n}"]`)?.getAttribute('aria-pressed') === 'true', ep); if (!on) { ng++; bad.push(`第${ep}話: 地図で選ばれていない`); }
    await see('次の話'); if (await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-train][data-open]'); if (b) b.click(); return !!b; })) { await page.waitForTimeout(250); await see('修行'); }
    await cx.close();
  };
  const list = [...EPS]; try { await Promise.all(Array.from({ length: 3 }, async () => { while (list.length) { const n = list.shift(); try { await one(n); } catch (e) { ng++; bad.push(`${n === 'trial' ? '体験版の終わり' : `第${n}話`}: 途中で止まった ${String(e).slice(0, 200)}`); } } })); } finally { await br.close(); srv.close(); }
  bad.sort().forEach((x) => console.log(`NG ${x}`)); if (errs.length) { ng++; console.log('NG 画面の誤り', errs.join(' / ')); } if (!seen) { ng++; console.log('NG 1つも見ていない'); }
  console.log(ng ? `\nNG ${ng}件(${seen}面を見た)` : `\nすべてOK(${seen}面)`); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });
