#!/usr/bin/env node
// 絵が1回で読めない・返事が来ない・届いても描くと空、の端末のまねで、ビートクエストの地図の背景と戦いの敵の絵が、後から必ず出るかを見る。遊んでいる間はダウンロードが止まるかも見る。
//   node tools/boot/sure-art-check.js [--part blank|fail|hang|hold|slow|keep|outage|online|late|count] [--root <版の置き場>]    付けなければ2つずつ並べて回す(約3分)
//   blank … drawImage が、地図(戦い)を開いてから、途中の確かめが済むまで大きい絵を描かない(iPhone でメモリが足りない時。2027-01-02 の社長の写真の形)
//   fail … 絵の1回目の取得が切れる / hang … 絵の1回目の取得に返事が来ない / hold … ダウンロードの途中で戦いを始める
//   slow … 0.7Mbps の細い回線。同じ絵を二重に取りに行かないか(数と量だけを見る。速さは見ない)/ keep … 描くと空のまま直らない端末。読み直しが増え続けないか
//   outage … 絵の返事が40秒だけ来ない。戻ったら長く待たずに出るか / online … その間に「電波が戻った」の知らせが来たら、すぐ頼み直すか
//   late … 1回目の返事は来ず、そのあとも返事の頭に14秒かかる回線。待つ長さを延ばして、いつかは出るか
//   count … ダウンロードの間に、置き場の数え直し(iPhone では、入っている本数だけ重い)をしないか・数が本当と合うか
// 直しの正本: monster-hero/src/parts/21-kept-sure-art.jsx・25-asset-cache.jsx
'use strict';
const path = require('path'), { spawn } = require('child_process'), { serveSlow } = require('./slow-net'), { openHub } = require('./beat-quest-open');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; }, ROOT = path.resolve(opt('--root', path.join(__dirname, '..', '..')));
const PARTS = require('../ci/parts').pick(['hang', 'slow', 'keep', 'blank', 'fail', 'hold', 'outage', 'online', 'late', 'count']), PART = PARTS.length === 1 ? PARTS[0] : '';
if (!PART) {
  const run = (p) => new Promise((ok) => { const c = spawn(process.execPath, [__filename, '--part', p, '--root', ROOT], { stdio: ['ignore', 'pipe', 'pipe'] }); let o = ''; c.stdout.on('data', (d) => { o += d; }); c.stderr.on('data', (d) => { o += d; }); c.on('close', (code) => { process.stdout.write(o); ok(code); }); });
  (async () => { const left = [...PARTS], codes = []; await Promise.all([0, 1].map(async () => { while (left.length) codes.push(await run(left.shift())); })); const bad = codes.some((c) => c !== 0); console.log(bad ? 'NG: 出ない絵がある' : 'すべてOK'); process.exitCode = bad ? 1 : 0; })();
} else (async () => {
  let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  [${PART}] ${name}${more ? ` — ${more}` : ''}`); };
  const net = await serveSlow({ root: ROOT }); let S = null;
  try {
    S = await openHub(net, { sw: PART === 'hold' || PART === 'count', cleared: 4 }); const { page, ev, closeAll } = S, ART = /^monster-hero\/images\/(story-bg|monsters|enemies|ui\/beat-quest-battle)\//;
    await ev(() => { const P = CanvasRenderingContext2D.prototype, real = P.drawImage; window.__real = real; window.__blankTill = 0; P.drawImage = function (im, ...a) { if (performance.now() < window.__blankTill && im instanceof HTMLImageElement && im.naturalWidth >= 400) return undefined; return real.call(this, im, ...a); }; const cb = window.createImageBitmap; if (cb) window.createImageBitmap = (im, ...a) => (performance.now() < window.__blankTill && im instanceof HTMLImageElement && im.naturalWidth >= 400 ? Promise.reject(new Error('まね')) : cb.call(window, im, ...a)); });
    // 地図は第4〜6話、敵は第4話。どれも、ここまでの画面でまだ読んでいない絵(地図を開いてから数える)
    if (PART === 'slow') {
      net.slow({ mbps: 0.7, rtt: 300 }); const n0 = net.log.length, b0 = net.bytes, t0 = Date.now(), made = () => ev(() => window.__dyed >= window.__want);
      // 地図を開いたまま、染めた絵を6枚いちどに頼む(細い回線をみんなで分け合うので、長いあいだ1枚も終わらない)
      await ev(() => { document.querySelector('[data-rhythm-hub-story]').click(); window.__dyed = 0; const L = Object.entries(ALL_PLAYER_MONSTERS).filter(([, m]) => m && m.imgUrl).slice(8, 14); window.__want = L.length; for (const [id, m] of L) Promise.resolve(getRecoloredImage(m.imgUrl, 'blue', id, 0)).then((u) => { if (u) window.__dyed++; }); });
      while (Date.now() - t0 < 95000 && !(await made())) await page.waitForTimeout(1000);
      const count = {}; for (const x of net.log.slice(n0)) if (/^monster-hero\/images\//.test(x[1])) count[x[1]] = (count[x[1]] || 0) + 1;
      const twice = Object.entries(count).filter(([, n]) => n > 1), more = twice.reduce((a, [, n]) => a + n - 1, 0);
      check('染めた絵が全部できる', await made(), `${Math.round((Date.now() - t0) / 1000)}秒・${Math.round((net.bytes - b0) / 1024)}KB`);
      // 染めは、画面が1回・裏の作業(Worker)が1回読むので、もともと1枚2回まではある(直す前も同じ)
      check('同じ絵を3回は取りに行かない・2回の絵も、染めの分と、あと1枚まで', twice.every(([, n]) => n <= 2) && more <= 7, `絵 ${Object.keys(count).length}枚・二重 ${more}本 ${twice.slice(0, 3).map(([p, n]) => `${path.basename(p)}×${n}`).join(' ')}`);
    } else if (PART === 'keep') {
      await ev(() => { window.__blankTill = Infinity; document.querySelector('[data-rhythm-hub-story]').click(); }); await page.waitForSelector('[data-beat-quest-road]', { timeout: 30000 }); await page.waitForTimeout(5000);
      const n0 = net.log.length; await page.waitForTimeout(30000); const many = {}; for (const x of net.log.slice(n0)) if (/images\//.test(x[1])) many[x[1]] = (many[x[1]] || 0) + 1; const most = Math.max(0, ...Object.values(many));
      check('描けないままの端末でも、30秒に同じ絵を取りに行くのは12回まで', most <= 12, `いちばん多い絵 ${most}回 ${Object.entries(many).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([p, n]) => `${path.basename(p)}×${n}`).join(" ")}`);
      check('描けないままの端末では、元の絵を出したまま', await ev(() => [...document.querySelectorAll('.road-world .rt img.raw')].some((i) => i.complete && i.naturalWidth > 0)));
    } else if (PART === 'outage' || PART === 'online') {
      let dead = true; net.rule((rel) => (dead && /^monster-hero\/images\//.test(rel) ? 'hang' : null)); const t0 = Date.now(), sec = () => Math.round((Date.now() - t0) / 100) / 10;
      await ev(() => document.querySelector('[data-rhythm-hub-story]').click()); await page.waitForSelector('[data-beat-quest-road]', { timeout: 30000 });
      await page.waitForTimeout(Math.max(0, 40000 - (Date.now() - t0))); dead = false; if (PART === 'online') await ev(() => window.dispatchEvent(new Event('online')));
      const seen = await page.waitForFunction(() => [...document.querySelectorAll('.road-world .rt img')].some((i) => i.complete && i.naturalWidth > 0), null, { timeout: 120000, polling: 300 }).then(() => true, () => false), at = sec();
      // 前は146〜149秒かかった(返事の頭を90秒待っていた)。遅い台の分を足しても、そこまでは延びない長さで見る
      check(PART === 'online' ? '電波が戻った知らせで、すぐ頼み直して出る' : '返事が戻ったら、地図の背景が出る', seen && at < (PART === 'online' ? 60 : 95), `開いてから${at}秒(返事は40秒で戻した)`);
    } else if (PART === 'late') {
      const seen = new Map(); net.rule((rel) => { if (!ART.test(rel)) return null; const n = (seen.get(rel) || 0) + 1; seen.set(rel, n); return n === 1 ? 'hang' : null; }); net.slow({ rtt: 14000 }); const t0 = Date.now();
      await ev(() => document.querySelector('[data-rhythm-hub-story]').click()); await page.waitForSelector('[data-beat-quest-road]', { timeout: 60000 });
      const ok = await page.waitForFunction(() => [...document.querySelectorAll('.road-world .rt img')].some((i) => i.complete && i.naturalWidth > 0), null, { timeout: 110000, polling: 300 }).then(() => true, () => false);
      check('返事の頭に14秒かかる回線でも、地図の背景が出る', ok, `開いてから${Math.round((Date.now() - t0) / 1000)}秒`);
    } else if (PART === 'count') {
      await ev(() => { window.__keys = 0; window.__match = 0; const P = Cache.prototype, k = P.keys, m = P.match; P.keys = function (...a) { window.__keys++; return k.apply(this, a); }; P.match = function (...a) { window.__match++; return m.apply(this, a); }; });
      const five = await ev(async () => { await Promise.all([1, 2, 3, 4, 5].map(() => ASSET_CACHE.refreshStatus())); return window.__keys; }); check('数え直しは、重なって頼まれても1つだけ', five === 1, `${five}回`);
      await ev(() => { window.__keys = window.__match = window.__draw = 0; ASSET_CACHE.subscribe(() => { window.__draw++; }); window.__end = ASSET_CACHE.download('battle'); }); await page.waitForFunction(() => ASSET_CACHE.job && ASSET_CACHE.job.done > 30, null, { timeout: 60000 });
      const a = await ev(() => [window.__keys, window.__match, window.__draw, ASSET_CACHE.job.done]), t = Date.now(); await page.waitForTimeout(7000); await ev(() => ASSET_CACHE.refreshStatus()); const b = await ev(() => [window.__keys, window.__match, window.__draw, ASSET_CACHE.job.done]), sec = (Date.now() - t) / 1000;
      check('ダウンロードの間は、数え直さない', b[0] === a[0] && a[0] === 0, `始めに${a[0]}回・間に${b[0] - a[0]}回(${b[3] - a[3]}本入る間)`); check('1本ずつ探さない(控えの抜き取りの分だけ。まとまりごとに12本まで)', b[1] <= 48, `${b[1]}回`);
      check('進み具合の描き直しは、1秒に1回まで', b[2] - a[2] <= sec + 2, `${sec.toFixed(1)}秒に${b[2] - a[2]}回`);
      const shown = await ev(async () => { ASSET_CACHE.cancel(); const before = JSON.stringify(ASSET_CACHE.status.packs); await window.__end; return [before, JSON.stringify(ASSET_CACHE.status.packs), (await (await caches.open('mh-assets-v1')).keys()).length, ASSET_CACHE.status.packs.all.haveCount, window.__keys]; });
      const lost = await ev(async () => { const real = (await (await caches.open('mh-assets-v1')).keys()).map((r) => { const u = new URL(r.url); return `${decodeURIComponent(u.pathname.slice(new URL('./', location.href).pathname.length))}?v=${u.searchParams.get('v')}`; }), a = await MH_KEPT.all(); return real.filter((k) => !a || !a.keys.has(k)); });
      check('途中でやめても、置き場に入った物は全部控えにある(落とし直さない)', lost.length === 0, lost.slice(0, 3).join(' '));
      const more = JSON.parse(shown[1]).battle.haveCount - JSON.parse(shown[0]).battle.haveCount; check('足していった数と、終わりに数え直した数が合う', more >= 0 && more <= await ev(() => ASSET_LINES.all) /* 同時に取っていた数まで */ && shown[2] === shown[3], `足した数との差 ${more}(止めた時に途中だった分)・置き場 ${shown[2]}本・表示 ${shown[3]}本`);
    } else if (PART !== 'hold') {
      const seen = new Map(); if (PART !== 'blank') net.rule((rel) => { if (!ART.test(rel)) return null; const n = (seen.get(rel) || 0) + 1; seen.set(rel, n); return n === 1 ? PART : null; });
      await ev((b) => { if (b) window.__blankTill = Infinity; document.querySelector('[data-rhythm-hub-story]').click(); }, PART === 'blank'); await page.waitForSelector('[data-beat-quest-road]', { timeout: 30000 }); await closeAll();
      // まん中に見えている場所の、出ている絵に、景色の濃淡があるか(空のまま灰色だけを塗った絵は、のっぺりする)
      const look = () => ev(() => { const box = document.querySelector('.road-view').getBoundingClientRect(), c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d', { willReadFrequently: true }), out = [];
        for (const t of document.querySelectorAll('.road-world .rt')) { const r = t.getBoundingClientRect(); if (r.right < box.left + 20 || r.left > box.right - 20) continue; const L = [...t.querySelectorAll('img')].filter((i) => i.complete && i.naturalWidth); if (!L.length) { out.push(0); continue; } const im = L[L.length - 1]; g.clearRect(0, 0, 24, 24); window.__real.call(g, im, 0, 0, 24, 24); const d = g.getImageData(0, 0, 24, 24).data, v = []; for (let y = 2; y < 15; y++) for (let x = 8; x < 23; x++) { const k = (y * 24 + x) * 4; v.push(d[k + 3] < 200 ? -1 : d[k] + d[k + 1] + d[k + 2]); } const on = v.filter((x) => x >= 0), m = on.reduce((a, b) => a + b, 0) / (on.length || 1); out.push(on.length < v.length * 0.9 ? 0 : Math.round(Math.sqrt(on.reduce((a, b) => a + (b - m) ** 2, 0) / on.length))); }
        return { out, baked: [...document.querySelectorAll('.road-world .rt img')].filter((i) => /^blob:/.test(i.src)).length }; });
      if (PART === 'blank') { await page.waitForTimeout(3500); const a = await look(); check('描けない間も、元の絵を外さない', a.out.length > 0 && a.out.every((v) => v > 12), `濃淡 ${a.out.join('・')}`); await ev(() => { window.__blankTill = 0; }); }
      let v = null, t0 = Date.now(); while (Date.now() - t0 < 90000) { v = await look(); if (v.baked && v.out.length && v.out.every((x) => x > 12)) break; await page.waitForTimeout(500); }
      check('地図の背景が、後から出る', v.baked > 0 && v.out.length > 0 && v.out.every((x) => x > 12), `${((Date.now() - t0) / 1000).toFixed(1)}秒・濃淡 ${v.out.join('・')}・焼けた絵 ${v.baked}枚`);
      await ev((b) => { if (b) window.__blankTill = Infinity; beatQuestStoryBegin(4, 2, true); }, PART === 'blank'); await page.waitForSelector('[data-beat-quest-battle] .bqp-foe-art', { timeout: 30000 });
      // 敵: 動く絵(canvas)が出ている時は、その元になった絵の升が空でないか(live の印)。出ていない時は <img>
      const foe = () => ev(() => { const a = document.querySelector('[data-beat-quest-battle] .bqp-foe-art'), i = a && a.querySelector('img.art'); if (!i) return null; const own = beatQuestFoeStageOf(BEAT_QUEST_STORE.get().battle.foe); return { on: i.complete && i.naturalWidth > 1, src: i.getAttribute('src'), right: !own || i.getAttribute('src') === own.art.body || /^blob:/.test(i.src) /* 受け取り直した同じ絵 */, live: a.classList.contains('live') }; });
      if (PART === 'blank') { await page.waitForTimeout(3000); const f = await foe(); check('描けない間は、動く絵に替えず、敵の絵を出しておく', f && f.on && !f.live, JSON.stringify(f)); await ev(() => { window.__blankTill = 0; }); }
      let f = null; t0 = Date.now(); while (Date.now() - t0 < 90000) { f = await foe(); if (f && f.on && f.right) break; await page.waitForTimeout(500); }
      check('敵の絵が、後から出る', !!(f && f.on && f.right), `${((Date.now() - t0) / 1000).toFixed(1)}秒 ${JSON.stringify(f)}`);
      let m = null; t0 = Date.now(); while (Date.now() - t0 < 90000) { m = await ev(() => [...document.querySelectorAll('[data-beat-quest-battle] img')].filter((i) => i.getAttribute('src') && !(i.complete && i.naturalWidth)).map((i) => i.getAttribute('src').slice(0, 60))); if (!m.length) break; await page.waitForTimeout(500); }
      check('戦いの画面に、読めないままの絵が無い', m.length === 0, m.slice(0, 3).join(' '));
    } else {
      await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 20000 }).catch(() => {}); net.slow({ mbps: 40, rtt: 60 });
      await ev(() => { void ASSET_CACHE.download('battle'); }); await page.waitForFunction(() => ASSET_CACHE.job && ASSET_CACHE.job.done > 5, null, { timeout: 30000 });
      const pre = () => net.log.filter((x) => x[2]).length;
      await ev(() => { document.querySelector('[data-rhythm-hub-story]').click(); beatQuestStoryBegin(4, 2, true); }); await page.waitForSelector('[data-beat-quest-battle]', { timeout: 30000 }); await page.waitForTimeout(1200);
      const a = pre(), d0 = await ev(() => ASSET_CACHE.job.done); await page.waitForTimeout(6000); const b = pre(), d1 = await ev(() => ASSET_CACHE.job && ASSET_CACHE.job.done);
      check('戦いの間は、新しい物を取りに行かない', a === b && d1 - d0 <= 3, `6秒に ${b - a}本・済んだ数 ${d0}→${d1}`);
      check('だめだった数に入れない', (await ev(() => ASSET_CACHE.job.failed)) === 0);
      await ev(() => { window.__q = document.querySelector; const q = document.querySelector.bind(document); document.querySelector = (s) => (s === ASSET_PLAY_PARTS ? null : q(s)); CRASH_WATCH.spot = () => ({ screen: 'HOME', ver: '' }); }); // 遊び終わった画面のまね
      let c = b; const t0 = Date.now(); while (Date.now() - t0 < 60000 && c <= b + 5) { await page.waitForTimeout(500); c = pre(); } check('遊び終わったら、自分で続きを取る', c > b + 5, `${((Date.now() - t0) / 1000).toFixed(1)}秒で ${c - b}本`);
    }
    const E = S.errors.filter((x) => !/まね/.test(x)); check('画面のエラーが無い', E.length === 0, E.slice(0, 2).join(' / '));
  } catch (e) { bad++; console.log(`  NG  [${PART}] 途中で止まった — ${e.message.slice(0, 300)}`); } finally { if (S) await S.browser.close(); net.close(); }
  process.exitCode = bad ? 1 : 0;
})();
