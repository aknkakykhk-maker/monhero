#!/usr/bin/env node
// 落ちたときの記録(24-crash-watch.jsx・r1207-028)を実際のブラウザで確かめる。
//   ① 前回が「開いている」のまま残っていたら(=前に出たまま終わった)、HOME で一度だけ知らせる(レイドバトルの戦いの途中と出る)
//   ② 閉じたら記録に「知らせた」の印が付き、読み込み直しても二度は出ない(記録そのものは残す)
//   ③ 前回がふつうに離れた(open:false)なら知らせない
//   ④ 保存値が壊れていても(JSON でない・形が違う)画面は落ちず、知らせも出ない
//   ⑤ 既存のキーを書き換えない(このしくみが書くのは mh_crash_watch_v1・mh_crash_log_v1 だけ)
//   ⑨ タブ破棄のあとの読み直し(document.wasDiscarded)は、記録を捨てずに足あとの頭へ discarded の印を付けて残し、知らせは出さない
//   ⑩ 途切れ方を見分ける心拍(2026-12-14): 前に出ている間は2秒ごとに hb(最後のコマ・操作・遅れ・長い仕事・見えていたか・回線)を書く。
//      落ちた記録の足あとの最後に end …、裏の作業(Worker)が見た固まっていた秒 wk<秒> が付く。裏へ回ったら Worker は書かない(電池)
//   node tools/battle/crash-watch-check.js   最後の行に OK/NG
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8945;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

let ng = 0;
const ok = (cond, msg) => { console.log(`${cond ? 'OK' : 'NG'}: ${msg}`); if (!cond) ng++; };

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  // seed: 最初の読み込みのときだけ入れる保存値(mh_crash_watch_v1 の中身。null なら入れない・文字列ならそのまま)
  const boot = async (seed) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((seed) => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
      localStorage.setItem('mh_crash_check_marker', 'keep');
      if (seed != null) localStorage.setItem('mh_crash_watch_v1', typeof seed === 'string' ? seed : JSON.stringify(seed));
      window.__mhSupabaseStubbed = true;
    }, seed);
    await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed()); // 手で書いた既読のあとに共通の種(新しいお話が HOME で先に流れない)
    await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await page.route('**/rest/v1/**', (route) => route.fulfill({ status: route.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
    const toHome = async () => {
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル' }).first().waitFor({ timeout: 30000 });
      await page.waitForTimeout(2500);
    };
    return { ctx, page, errors, toHome };
  };
  const now = Date.now();
  try {
    // ①②
    {
      const { ctx, page, errors, toHome } = await boot({ v: 1, open: true, screen: 'BATTLE', mode: 'raidJackA', since: now - 9 * 60000, beat: now - 60000, mem: 412 });
      await toHome();
      const n = page.locator('[data-crash-notice]');
      ok(await n.count() === 1, '① 前回が開いたまま終わっていたら、HOME で知らせが出る');
      const text = (await n.textContent().catch(() => '')) || '';
      ok(/レイドバトルの戦いの途中/.test(text), `① 知らせにどの画面の途中だったかが出る(${text.slice(0, 40)}…)`);
      ok(/約8分/.test(text) && /412MB/.test(text), '① 遊んでいた時間とメモリが出る');
      const log = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_log_v1') || '[]'));
      ok(Array.isArray(log) && log.length === 1 && log[0].screen === 'BATTLE' && log[0].seen === false, '① 記録(mh_crash_log_v1)に1件足し、まだ知らせていない印');
      await page.locator('[data-crash-notice-close]').dispatchEvent('click');
      await page.waitForTimeout(300);
      const log2 = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_log_v1') || '[]'));
      ok(log2.length === 1 && log2[0].seen === true, '② 閉じたら「知らせた」の印が付き、記録は残る');
      await toHome();   // ふつうに読み込み直す(前の回は pagehide で閉じた扱い)
      ok(await page.locator('[data-crash-notice]').count() === 0, '② 読み込み直しても二度は出ない');
      const log3 = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_log_v1') || '[]'));
      ok(log3.length === 1, '② ふつうに読み込み直した回は記録に足さない');
      const watch = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_watch_v1') || 'null'));
      ok(watch && watch.open === true && watch.screen === 'HOME', '前に出ている間は「開いている」と今の画面(HOME)を書いている');
      ok(await page.evaluate(() => localStorage.getItem('mh_crash_check_marker')) === 'keep', '⑤ ほかのキーは書き換えない');
      ok(!errors.length, `①② 実行時エラーなし${errors.length ? `(${errors[0].slice(0, 120)})` : ''}`);
      await ctx.close();
    }
    // ⑥ バトル以外(モンヒロビート)の画面でも、いまの画面を書く(どの画面で落ちたか分かる)
    {
      const { ctx, page, errors, toHome } = await boot(null);
      await toHome();
      await page.getByRole('button', { name: /モンヒロビート/ }).first().dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(4000);
      const w = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_watch_v1') || 'null'));
      ok(w && /^RHYTHM/.test(w.screen) && w.open === true, `⑥ モンヒロビートの画面でも今の画面を書く(${w && w.screen})`);
      ok(!errors.length, '⑥ 実行時エラーなし');
      await ctx.close();
    }
    // ⑦ 落ちた記録を crash_reports 表へ送る(2026-12-10 r1210-027)。送る項目は決めた物だけ・送れたら二度と送らない・送れなければ次の起動で
    //   (2026-12-12 r1210-002 落ちる直前の足あと trail を足した。trail 列がまだ無い表(400)なら trail を外して送り直す)
    const TRAIL = '390x844@3;1380 HOME m60 n600 i20 c0;1395 ♪melo_saudade;1410 RHYTHM_PLAY m70 n2000 i30 c3.1';
    for (const status of [201, 404, 'noTrail']) {
      const { ctx, page, errors, toHome } = await boot({ v: 1, open: true, screen: 'RHYTHM_PLAY', mode: '', since: now - 24 * 60000, beat: now - 60000, mem: 179, song: 'melo_saudade', ver: '2026-12-10 08:47', trail: TRAIL });
      const bodies = [];
      await page.route('**/rest/v1/crash_reports', (route) => { const b = route.request().postData(); bodies.push(b);
        const st = status === 'noTrail' ? (/"trail"/.test(b) ? 400 : 201) : status;
        route.fulfill({ status: st, contentType: 'application/json', body: st === 201 ? '' : '{"message":"x"}' }); });
      await toHome();
      await page.waitForTimeout(9000);
      const rows = bodies.length ? JSON.parse(bodies[0]) : [];
      const KEYS = 'build,crashed_at,device,device_gb,heap_limit_mb,mem_mb,mode,played_sec,screen,song,trail';
      const log = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_log_v1') || '[]'));
      if (status === 201) {
        ok(bodies.length === 1 && rows.length === 1, `⑦ 落ちた記録を1回・1件送る(${bodies.length}回)`);
        ok(rows[0] && Object.keys(rows[0]).sort().join(',') === KEYS, `⑦ 送るのは決めた項目だけ(名前・セーブデータを入れない)(${rows[0] && Object.keys(rows[0]).sort().join(',')})`);
        ok(rows[0] && rows[0].screen === 'RHYTHM_PLAY' && rows[0].song === 'melo_saudade' && rows[0].mem_mb === 179 && rows[0].played_sec === 23 * 60 && rows[0].build === '2026-12-10 08:47',
          `⑦ 画面・曲・メモリ・遊んでいた時間・落ちた版が入る(${JSON.stringify(rows[0] || {}).slice(0, 160)})`);
        // 足あとの最後に、途切れ方の印(end …・心拍の値が無い古い記録は ? のまま)と Worker の印(wk)が付く(2026-12-14)
        ok(rows[0] && String(rows[0].trail).startsWith(TRAIL + ';end f? i? g? lt?/? v? n?') && /;end [^;]*;wk/.test(String(rows[0].trail)), `⑦ 落ちる直前の足あとも送る(${rows[0] && String(rows[0].trail).slice(-60)})`);
        ok(log.length === 1 && log[0].sent === true, '⑦ 送れたら記録に sent を付ける(二度と送らない)');
        await toHome(); await page.waitForTimeout(9000);
        ok(bodies.length === 1, `⑦ 読み込み直しても送り直さない(${bodies.length}回)`);
      } else if (status === 'noTrail') {
        const second = bodies[1] ? JSON.parse(bodies[1]) : [];
        ok(bodies.length === 2 && second[0] && !('trail' in second[0]) && Object.keys(second[0]).length === KEYS.split(',').length - 1 && log[0] && log[0].sent === true,
          `⑦ trail の列がまだ無い表には、trail を外して送り直す(${bodies.length}回)`);
      } else {
        ok(bodies.length === 1 && log.length === 1 && log[0].sent === false, '⑦ 表がまだ無い・送れないときは印を付けない(次の起動でまた送る)');
      }
      ok(!errors.length, `⑦ 実行時エラーなし(${status})${errors.length ? `(${errors[0].slice(0, 120)})` : ''}`);
      await ctx.close();
    }
    // ⑧ モンヒロビートの曲を鳴らすと、最後に鳴らした曲を書く
    {
      const { ctx, page, toHome } = await boot(null);
      await toHome();
      await page.evaluate(() => Audio_.startRhythmTrack('melo_saudade', 0, { autoStart: false }).then((h) => h && h.stop()).catch(() => {}));
      await page.waitForTimeout(1500);
      const w = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_watch_v1') || 'null'));
      ok(w && w.song === 'melo_saudade' && typeof w.ver === 'string' && w.ver.length > 0, `⑧ 最後に鳴らした曲とゲームの版を書く(${w && w.song}・${w && w.ver})`);
      ok(w && typeof w.trail === 'string' && /♪melo_saudade/.test(w.trail) && / HOME(\/\S+)? m/.test(w.trail) && w.trail.length <= 1500, `⑧ 足あとに画面と曲が残る(${w && String(w.trail).slice(0, 80)})`);
      ok(w && / HOME(\/\S+)? m\S+ n\d+ i\d+ c[\d.]+ g\d+ a\d+/.test(w.trail), `⑧ 足あとの後ろに展開した絵(g)と音(a)の推定 MB が付く(r1210-002 追記7)(${w && String(w.trail).slice(-90)})`);
      await ctx.close();
    }
    // ③
    {
      const { ctx, page, errors, toHome } = await boot({ v: 1, open: false, screen: 'BATTLE', mode: 'raidJackA', since: now - 600000, beat: now - 60000 });
      await toHome();
      ok(await page.locator('[data-crash-notice]').count() === 0, '③ 前回ふつうに離れていたら知らせない');
      ok(!errors.length, '③ 実行時エラーなし');
      await ctx.close();
    }
    // ⑨ タブ破棄のあとの読み直し(document.wasDiscarded)は、記録は捨てずに印付きで残し、プレイヤーには知らせない(2026-12-12 r1210-002 追記・PR #9774 の点検)
    {
      const { ctx, page, errors, toHome } = await boot({ v: 1, open: true, screen: 'RAID_JACK', mode: '', since: now - 600000, beat: now - 60000, mem: 54, trail: '707x739@2.63;30 RAID_JACK m54 n288 i3 c0' });
      await page.addInitScript(() => { try { Object.defineProperty(document, 'wasDiscarded', { get: () => true, configurable: true }); } catch (e) {} });
      await toHome();
      const log = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_log_v1') || '[]'));
      ok(await page.locator('[data-crash-notice]').count() === 0, '⑨ タブ破棄のあとの読み直しでは「落ちた」と知らせない');
      ok(log.length === 1 && log[0].seen === true && /^discarded;707x739@2\.63;30 RAID_JACK/.test(log[0].trail), `⑨ 記録は捨てずに残し、足あとの頭に discarded の印(${log[0] && String(log[0].trail).slice(0, 50)})`);
      ok(!errors.length, '⑨ 実行時エラーなし');
      await ctx.close();
    }
    // ⑩ 途切れ方を見分ける心拍(2026-12-14 社長「重くなったのが原因と決まっているのか」)
    {
      const beat = now - 60000;
      const hb = { f: beat - 9000, i: beat - 30000, g: 4100, lt: 3800, ln: 3, v: 'v', n: '4g' };
      const { ctx, page, errors, toHome } = await boot({ v: 1, open: true, screen: 'HOME', mode: '', since: now - 600000, beat, mem: 60, trail: '707x739@2.63;30 HOME m60 n500 i20 c0', hb });
      // 前回の Worker の値(主の処理の最後の心拍のあと 20 秒動き続けた=固まっていた)を、ゲームより先に IndexedDB へ置く
      await page.addInitScript(([b]) => { if (sessionStorage.getItem('__hbSeeded')) return; sessionStorage.setItem('__hbSeeded', '1'); const r = indexedDB.open('mh_crash_hb_v1', 1); r.onupgradeneeded = () => r.result.createObjectStore('hb'); r.onsuccess = () => { r.result.transaction('hb', 'readwrite').objectStore('hb').put({ w: b + 20000, m: b }, 'k'); }; }, [beat]);
      await toHome();
      await page.waitForTimeout(1500);
      const log = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_log_v1') || '[]'));
      const tr = log[0] ? String(log[0].trail) : '';
      ok(/;end f9 i30 g4100 lt3800\/3 vv n4g;wk20 wb20$/.test(tr), `⑩ 足あとの最後に途切れ方の印と固まっていた秒が付く(${tr.slice(-60)})`);
      await page.waitForTimeout(4500);
      const w = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_crash_watch_v1') || 'null'));
      ok(w && w.hb && Number.isFinite(w.hb.f) && w.hb.f > 0 && Date.now() - w.beat < 4000 && ['v', 'h'].includes(w.hb.v), `⑩ 前に出ている間は2秒ごとに心拍(hb)を書く(${JSON.stringify(w && w.hb)})`);
      const db = await page.evaluate(() => new Promise((res) => { const r = indexedDB.open('mh_crash_hb_v1', 1); r.onsuccess = () => { const q = r.result.transaction('hb').objectStore('hb').get('k'); q.onsuccess = () => res(q.result || null); }; r.onerror = () => res(null); }));
      ok(db && Date.now() - db.w < 6000 && Date.now() - db.m < 6000, `⑩ 今回の Worker が主の処理の心拍を書いている(${JSON.stringify(db)})`);
      // 裏へ回ったら Worker の書き込みを止め(電池のため)、前に戻ったら再開する
      const readDb = () => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('mh_crash_hb_v1', 1); r.onsuccess = () => { const q = r.result.transaction('hb').objectStore('hb').get('k'); q.onsuccess = () => res(q.result || null); }; r.onerror = () => res(null); }));
      await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(3500); const h1 = await readDb(); await page.waitForTimeout(4000); const h2 = await readDb();
      ok(h1 && h2 && h1.w === h2.w, `⑩ 裏へ回ったら Worker は書かない(${h1 && h1.w} → ${h2 && h2.w})`);
      ok(h1 && h1.h === 1, `⑩ 裏へ回った瞬間に1回だけ「裏へ回った」(h:1)を書く(${JSON.stringify(h1)})`);
      await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
      await page.waitForTimeout(6500); const h3 = await readDb();
      ok(h3 && h2 && h3.w > h2.w && Date.now() - h3.m < 6000, `⑩ 前に戻ったら Worker がまた書く(${h2 && h2.w} → ${h3 && h3.w})`);
      ok(h3 && !h3.h, `⑩ 前に戻ったら「裏へ回った」の印は消える(${JSON.stringify(h3)})`);
      ok(await page.evaluate(() => localStorage.getItem('mh_crash_check_marker')) === 'keep', '⑩ ほかのキーは書き換えない');
      ok(!errors.length, `⑩ 実行時エラーなし${errors.length ? `(${errors[0].slice(0, 120)})` : ''}`);
      await ctx.close();
    }
    // ⑪ 演奏画面に入ってから8秒だけの細かい足あと(2026-12-22 社長「プレイ中落ちる原因究明とその直しも進めたい」)
    {
      const beat = now - 60000;
      const { ctx, page, errors, toHome } = await boot({ v: 1, open: true, screen: 'RHYTHM_PLAY', mode: '', since: now - 600000, beat, mem: 60, trail: '390x797@3;600 RHYTHM_PLAY n524 i4 c0.7', hb: { f: beat, i: beat, g: 5, lt: 0, ln: 0, v: 'v', n: '4g' } });
      await page.addInitScript(([b]) => { if (sessionStorage.getItem('__hbSeeded')) return; sessionStorage.setItem('__hbSeeded', '1'); const r = indexedDB.open('mh_crash_hb_v1', 1); r.onupgradeneeded = () => r.result.createObjectStore('hb'); r.onsuccess = () => { r.result.transaction('hb', 'readwrite').objectStore('hb').put({ w: b + 1000, m: b + 1000, s: 'h152 x4 0,0.3,0.7 p0.02 g0.05 r0.12' }, 'k'); }; }, [beat]);
      await toHome();
      const tr = await page.evaluate(() => { const l = JSON.parse(localStorage.getItem('mh_crash_log_v1') || '[]'); return l[0] ? String(l[0].trail) : ''; });
      ok(/;wk0 wb1 st h152 x4 0,0\.3,0\.7 p0\.02 g0\.05 r0\.12$/.test(tr), `⑪ 始まりの細かい足あとが次の起動で足あとの後ろに付く(${tr.slice(-60)})`);
      const readDb = () => page.evaluate(() => new Promise((res) => { const r = indexedDB.open('mh_crash_hb_v1', 1); r.onsuccess = () => { const q = r.result.transaction('hb').objectStore('hb').get('k'); q.onsuccess = () => res(q.result || null); }; r.onerror = () => res(null); }));
      await page.evaluate(() => CRASH_WATCH.note('RHYTHM_PLAY', ''));
      await page.waitForTimeout(1000); const a = await readDb();
      ok(a && /^h\d+ x\d+ 0,0\.3,0\.7 p[\d.]+ r[\d.]+$/.test(a.s) && Date.now() - a.w < 900, `⑪ 演奏画面に入ったら、3秒ごとの書き込みを待たずに刻む(${JSON.stringify(a)})`);
      // 最初の0.3秒の印(2026-12-24): 光の描画の印は1曲に1回だけ・画面を替わる知らせより先に作られた時は 0秒・演奏を出た後は書かない
      await page.evaluate(() => { CRASH_HB.startStep('g'); CRASH_HB.startStep('g'); CRASH_HB.startStep('p'); }); await page.waitForTimeout(200); const g1 = await readDb();
      ok(g1 && /^h\d+ x\d+ 0,[\d.,]+ p[\d.]+ r[\d.]+ g[\d.]+$/.test(g1.s), `⑪ 印は1曲に1回ずつ、前からの形の後ろに付く(${JSON.stringify(g1 && g1.s)})`);
      await page.evaluate(() => { CRASH_WATCH.note('HOME', ''); CRASH_HB.startStep('g'); CRASH_WATCH.note('RHYTHM_PLAY', ''); }); await page.waitForTimeout(200); const g2 = await readDb();
      ok(g2 && /^h\d+ x\d+ 0 g0 p[\d.]+ r[\d.]+$/.test(g2.s), `⑪ 画面の知らせより先に作った光の描画は 0秒で残る(${JSON.stringify(g2 && g2.s)})`);
      await page.evaluate(() => CRASH_WATCH.note('HOME', ''));
      await page.waitForTimeout(3600); const b = await readDb();
      ok(b && !b.s, `⑪ 演奏画面を出たら消える(${JSON.stringify(b)})`);
      ok(!errors.length, `⑪ 実行時エラーなし${errors.length ? `(${errors[0].slice(0, 120)})` : ''}`);
      await ctx.close();
    }
    // ④
    for (const bad of ['{こわれた', '"文字"', JSON.stringify({ open: true, beat: 'x' }), JSON.stringify([1, 2])]) {
      const { ctx, page, errors, toHome } = await boot(bad);
      await toHome();
      ok(await page.locator('[data-crash-notice]').count() === 0 && !errors.length, `④ 壊れた保存値(${bad.slice(0, 20)})でも落ちず、知らせも出ない`);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `${ng}件のNGがあります` : 'すべてOK');
  process.exit(ng ? 1 : 0);
})();
