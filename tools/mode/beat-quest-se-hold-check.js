#!/usr/bin/env node
// ビートクエストの戦いの音の先読みと手放し(2026-12-25 描画のメモリの増え)。本物の画面で戦いを進めて見る
//   1. 技の場面で鳴った音は、全部先に読んである(先読みを減らして、当たりの音が遅れるのを防ぐ) 2. 鳴らさない音(足音・観客・決着など)を先読みしない 3. 戦いが終わったら、戦いの音を1本も持たない
//   node tools/mode/beat-quest-se-hold-check.js [--ep 8] [--week 1] [--turns 12]   --week … 話の代わりに、今週のボス / --root … ほかの版の置き場(monster-hero の親)
// 保存データは見るブラウザの中だけ。通信は全部止める。公開の印は、配る JS の中だけ外す(ファイルは書き換えない)
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, EP = Number(argOf('--ep', 8)), TURNS = Number(argOf('--turns', 12)), ROOT = path.resolve(argOf('--root', path.join(__dirname, '..', '..')));
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
(async () => {
  let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); if (path.extname(f) !== '.js') { fs.createReadStream(f).pipe(res); return; }
    res.end(fs.readFileSync(f, 'utf8').replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;'));
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(() => { const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; localStorage.setItem('mh_beat_quest_story_v2', JSON.stringify({ v: 1, started: all, cleared: all.slice(0, 9) })); }); // 話の頭のお話を飛ばせるように
    await page.addInitScript(eventStorySeed());
    const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 20000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(250); } };
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll(); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-quest]'); await wait('[data-beat-quest]'); await closeAll();
    await ev(() => { const L = window.__se = { pre: new Set(), play: [] }, p = Audio_.preloadSE; Audio_.preloadSE = (s) => { L.pre.add(s); return p(s); };
      for (const k of ['fgPlaySeFile', 'playSeFileAt', 'playSeFile']) { const o = Audio_[k]; if (typeof o === 'function') Audio_[k] = (s, ...a) => { if (/\/se-(bq|mb|bt2)-/.test(s)) L.play.push(s); return o(s, ...a); }; }
      const h = SuccessSound.seFileHandle; SuccessSound.seFileHandle = (s, ...a) => { L.play.push(s); return h(s, ...a); }; });
    await ev(([n, w]) => { if (w) beatQuestTurnBegin(2, 1); else beatQuestStoryBegin(n, 2, true); }, [EP, args.includes('--week')]); await wait('[data-beat-quest-battle]'); await page.waitForTimeout(2500);
    let done = 0, shown = 0, held = { n: 0, mb: 0 };
    for (let i = 0; i < 90 && done < TURNS; i++) {
      if (await page.$('[data-bq-scene-wait]')) { await page.waitForTimeout(300); continue; }
      const r = await ev(async (k) => { const b = BEAT_QUEST_STORE.get().battle; if (!b || b.over) return 'over'; const now = beatQuestTurnNow(b); let techId = null; if (now.who === 'ally') { const m = b.members[now.i], L = m.techs.map((id) => beatQuestTechById(m.sp, id, m)).filter((t) => t && beatQuestTechCost(t) <= m.guts); techId = L.length ? L[k % L.length].id : null; if (!techId) { await beatQuestTurnRest(); return 'rest'; } } await beatQuestTurnDone({ judgments: { MARVELOUS: k % 3 ? 24 : 40, GREAT: 6, MISS: k % 3 ? 10 : 0 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId }); return 'ok'; }, done);
      if (r === 'over') break; if (r === 'ok') { done++; shown++; const d = await ev(() => { const x = Audio_.diagnose(); return { n: x.seBufferCount, mb: x.seBufferMB }; }); if (d.n > held.n) held = d; } await page.waitForTimeout(500);
    }
    for (let i = 0; i < 20 && await page.$('[data-bq-scene-wait]'); i++) await page.waitForTimeout(300);
    const S = await ev(() => ({ pre: [...window.__se.pre], play: [...new Set(window.__se.play)] })), late = S.play.filter((x) => !S.pre.includes(x)), waste = S.pre.filter((x) => /crowd|step-mochi|fight-hit|ko-stamp|golem-fall|guard-set/.test(x));
    const INTRO = /se-bq-(boss-rise|boss-slam|k-quake|foe-wave)/, miss = late.filter((x) => !INTRO.test(x)); // ボスの登場の音は、戦いの頭に1回だけ。鳴る時に読む(前から同じ)
    must(shown >= 4 && S.play.length > 8, `場面を${shown}回出し、${S.play.length}種の音が鳴った(先読み ${S.pre.length}本)`); must(!miss.length, `鳴った音は全部先に読んである ${miss.join(' ')}`); must(!waste.length, `鳴らさない音を先読みしない ${waste.join(' ')}`);
    must(held.n > 0, `戦いの間は持っている(多い時 ${held.n}本 ${held.mb}MB)`);
    await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(1200); const left = await ev(() => { let n = null; try { n = Audio_.diagnose(); } catch (_) {} return n; }); must(left && left.seBufferMB <= 2, `戦いが終わったら手放す(残り ${left.seBufferCount}本 ${left.seBufferMB}MB)`);
  } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 400)); } finally { await browser.close(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();
