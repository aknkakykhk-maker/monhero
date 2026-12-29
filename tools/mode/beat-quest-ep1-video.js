#!/usr/bin/env node
// ビートクエスト 第1話の3戦(r1226-344・346)を、案内のとおりに進めて、本物の演奏・本物の音・最初の音の設定のまま動画に撮る。お話は飛ばす。
//   node tools/mode/beat-quest-ep1-video.js --out <mp4> [--pick Mocchi|Tiger|Suezo] [--size 844x390] [--from 3] [--late 0.35]
//     --from 3 … 3戦目(ボス)から撮る。1・2戦目は、押したら決めた成績で終わる形で先に進めておく / --late … 叩く音符のうち、遅れて叩く・叩きそこねる割合(半分ずつ。ふつうの人の成績をまねる)
// 検査機では描くのが遅く、コマは少なめになる。保存は試しの端末の中だけ。本番の Supabase には触らない。
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { chromium } = require('playwright'), seeds = require('../boot/quiet-boot-seed'), { audioTapInit } = require('../battle/lib/audio-tap.js'), { FINGERS, recorder } = require('./lib/beat-quest-video.js');
const args = process.argv.slice(2), opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d), ROOT = path.resolve(__dirname, '..', '..');
const PICK = opt('--pick', 'Mocchi'), [W, H] = opt('--size', '844x390').split('x').map(Number), FROM = Number(opt('--from', 1)), LATE = Number(opt('--late', 0.35)), OUT = path.resolve(opt('--out', 'bq-ep1.mp4'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
(async () => {
  const server = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const size = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = m ? Number(m[1]) : 0, e = m && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    r.writeHead(m ? 206 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': e - a + 1, ...(m ? { 'Content-Range': `bytes ${a}-${e}/${size}` } : {}) }); fs.createReadStream(f, { start: a, end: e }).pipe(r);
  });
  await new Promise((r) => server.listen(0, r)); const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  let code = 1; const said = [], t0 = Date.now(), say = (t) => { said.push(t); console.log(`${((Date.now() - t0) / 1000).toFixed(1)}秒 ${t}`); };
  try {
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    // 公開の印は、この手元のブラウザに配る JS の中だけ真にする(ファイルは書き換えない)。出した時と同じ画面で見る
    await page.route(/monster-hero\/.*\.js(\?|$)/, async (route) => { const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_RELEASE = false;'; if (body.includes(a)) body = body.replace(a, 'const BEAT_QUEST_RELEASE = true;'); await route.fulfill({ response: res, body }); });
    await page.addInitScript(() => { window.__mhBeatQuestSkipOpening = true; if (sessionStorage.getItem('mh_check_seeded')) return; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); });
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    // 静かに開くための種は、案内を全部「見た」にする。ここでは案内を見るので、初めの1回だけ空に戻す
    await page.addInitScript(() => { if (!sessionStorage.getItem('mh_check_seeded')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: [] })); sessionStorage.setItem('mh_check_seeded', '1'); });
    await page.route(/\/Tone\.js$/, (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(ROOT, 'tools', 'node_modules', 'tone', 'build', 'Tone.js')) })); // 効果音の再生器は、手元の同じ版を返す
    await page.addInitScript(audioTapInit);
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 160 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 400 }).catch(() => {}); await page.waitForTimeout(150); }
    for (let i = 0; i < 10; i++) { if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }))) break; await page.waitForTimeout(200); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    await page.evaluate((p) => { window.__fingerLate = (i) => { const v = ((i * 7919 + 37) % 100) / 100; return v < p / 2 ? 1e9 : v < p ? 95 : 0; }; }, LATE); await page.evaluate(FINGERS);
    const look = () => page.evaluate(() => {
      const q = (s) => [...document.querySelectorAll(s)].find((x) => (x.offsetParent || x.getClientRects().length) && !x.disabled), mid = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
      const s = typeof BEAT_QUEST_STORE === 'object' ? BEAT_QUEST_STORE.get() : null, b = s && s.battle, c = document.querySelector('[data-beat-quest-coach]'), id = c ? c.getAttribute('data-beat-quest-coach') : '';
      return { id, next: mid(c && c.querySelector('[data-beat-quest-coach-next]')), ring: mid(c && c.querySelector('.mhbq-coach-ring')), gate: mid(q('.mhbq-gate [data-beat-quest-coach-next],.mhbq-gate .mhg-plate')), play: !!document.querySelector('[data-rhythm-play-area]'), scene: !!document.querySelector('[data-beat-quest-scene],[data-beat-quest-ex-show]'),
        step: b && b.run ? b.run.step : -1, over: b ? b.over || '' : 'none', ended: !!(b && b.run && b.run.ended), cleared: !!(s && s.story.cleared.includes(1)), event: !!document.querySelector('[data-event-story]'), starter: !!q('[data-beat-quest-starter]') || !!q('[data-beat-quest-starter-go]'), go: mid(q('[data-beat-quest-go],[data-beat-quest-guard]')), gift: mid(q('[data-beat-quest-gift-go]')), won: mid(q('[data-beat-quest-next],[data-beat-quest-result-next]')), drop: mid(q('[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled')) };
    });
    // 1・2戦目を早送りする時(--from 3)だけ: 押したら、成績60%で1番を終える
    const quick = () => page.evaluate(async () => {
      const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b), m = now.who === 'ally' ? b.members[now.i] : null; document.querySelectorAll('[data-beat-quest-coach]').forEach((c) => { const x = BEAT_QUEST_TUTORIAL_STEPS.find((y) => y.id === c.getAttribute('data-beat-quest-coach')); if (x && x.tap) [x.id, x.also].filter(Boolean).forEach((k) => { void beatQuestTutorialMark(k); }); }); window.dispatchEvent(new Event('mh-beat-quest-guide'));
      await beatQuestTurnDone({ judgments: { MARVELOUS: 20, GREAT: 6, MISS: 14 }, fullCombo: false, cleared: true, precise: 0 }, { turn: true, techId: m ? m.techs[0] : null });
    });
    const tap = async (p, wait) => { if (!p) return; await page.waitForTimeout(wait); await page.mouse.click(p[0], p[1]); await page.waitForTimeout(300); };
    const V = await recorder(page, W, H); let on = false, last = '', done = 0;
    for (let i = 0; i < 6000 && Date.now() - t0 < 420000; i++) {
      const s = await look(), key = `${s.step + 1}戦目 ${s.id || (s.play ? '演奏' : s.scene ? '場面' : s.over || '')}`; if (s.step >= 0 && key !== last) { last = key; if (on) say(key); }
      if (s.cleared && !s.scene) { if (!done) done = Date.now(); if (Date.now() - done > 2500) break; await page.waitForTimeout(100); continue; }
      const slow = on ? 1 : 0.2;
      if (!on && s.step >= FROM - 1 && !s.scene && !s.event && !s.over && (s.id || s.go)) { on = true; await V.start(); say('撮り始め'); await page.waitForTimeout(600); continue; }
      if (s.gate) { await tap(s.gate, 1800 * slow); continue; }
      if (s.play) { await page.waitForTimeout(150); continue; }
      if (s.id) { const go = /^b\d-(go|last)$/.test(s.id); if (go && !on) { await page.waitForTimeout(300); await quick(); await page.waitForTimeout(300); continue; } await page.waitForTimeout(400 * slow + 100); const n = await look(); if (n.id !== s.id) continue; await tap(n.next || n.ring, (n.next ? 1700 : 700) * slow + 350); continue; }
      if (s.scene) { await page.waitForTimeout(150); continue; }
      if (s.event) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].filter((x) => !x.closest('[data-bq-story-turn]')); (b.find((x) => /^スキップ/.test(x.textContent.trim())) || b[b.length - 1])?.click(); }); await page.waitForTimeout(200); continue; }
      if (s.starter) { await page.evaluate((p) => document.querySelector(`[data-beat-quest-starter-card="${p}"]`)?.click(), PICK); await page.waitForTimeout(250); await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]')?.click()); await page.waitForTimeout(400); continue; }
      if (s.gift) { await tap(s.gift, 1200 * slow); continue; }
      if (s.over === 'win' && !s.ended) { await tap(s.drop || s.won, 1200 * slow); continue; }
      if (!s.over && s.go) { await page.waitForTimeout(500); const n = await look(); if (n.id || n.scene || n.play || !n.go) continue; if (on) await tap(n.go, 500); else await quick(); await page.waitForTimeout(300); continue; }
      await page.waitForTimeout(150);
    }
    if (on) { const r = await V.stop(OUT); console.log(`${PICK} ${W}x${H}: ${r.sec.toFixed(1)}秒・1秒 ${r.fps.toFixed(1)} コマ・音の口 ${r.taps}・${Math.round(fs.statSync(OUT).size / 1000)}KB`); }
    const end = await look(); code = end.cleared && on && !errors.length ? 0 : 1; console.log(code ? `NG: 第1話を終えていない、またはエラー ${JSON.stringify(end)} ${errors.join(' / ')}` : 'OK: 第1話を最後まで撮った');
    if (code) await page.screenshot({ path: OUT.replace(/\.mp4$/, '') + '-stop.png' });
  } finally { await browser.close(); server.close(); }
  process.exit(code);
})().catch((e) => { console.error(e); process.exit(1); });
