// 曲の用意ができてから鳴らすまでの間に、音の出口が作り直されても、曲と譜面が 0:00 のまま止まらないか(2026-12-27 社長の iPhone「1回目は曲が鳴らず、ノーツも来なかった」)。
//
//   node tools/mode/rhythm-audio-outlet-swap-check.js      (先に node tools/build.js)
//   MH_CHECK_OVER=<フォルダ> で、そこにあるファイルだけを差し替えて見る(直す前の版の monster-hero/index.html・game/・data/ などを置く)
//
// 【なぜ要るか】触った時・表へ戻った時、音の時計が止まっていると、出口を作り直して直す仕組みがある。用意を済ませた曲は古い出口に残るので、
// そのまま鳴らすと失敗し、案内も出ずに止まっていた。初めて取り寄せる曲は試聴がまだ鳴っていないので、選んだ直後に触ると当たりやすい。
//   ① ふつう: 始まる(比べる元)
//   ② ほかの曲を遊んだあと、幕の間に時計が止まって触る: 用意し直して始まる
//   ③ 3・2・1 の間に出口が替わる: もう一度数えてから始まる
//   ④ 出口が起きない: 「もう一度」の窓が出る(文は「音の準備ができませんでした」。曲が届かない時の電波の文とは分ける)。音が戻ったら「もう一度」で始まる
//   ⑤ ポーズ中に時計が止まって触っても、再開できる
//   ①②③ とも、曲の時計と本当に鳴っている位置の差・「1」から鳴るまでの間が同じ(判定の基準がずれない)
'use strict';
const path = require('path'), fs = require('fs');
const { passTitle } = require('../boot/pass-boot');
const ROOT = path.resolve(__dirname, '../..'), OVER = process.env.MH_CHECK_OVER ? path.resolve(process.env.MH_CHECK_OVER) : '';
const fileOf = (rel) => [OVER, ROOT].filter(Boolean).map((d) => path.join(d, rel)).find((f, i, all) => fs.existsSync(f) || i === all.length - 1);
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const SONG = 'heroes_horizon', BEFORE = 'lamia', IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
let ng = 0; const ok = (name, cond, more = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!cond) ng++; };
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi');
  for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_rhythm_hell_story_seen_v1']) put(k, true);
  put('mh_rhythm_owned_songs_v1', ['${SONG}', '${BEFORE}']); window.__mhSupabaseStubbed = true;
  // 音の時計を止める口(__freeze)と、曲の音(5秒より長い)を鳴らした記録
  const P = BaseAudioContext.prototype, clock = Object.getOwnPropertyDescriptor(P, 'currentTime'), held = new Map(), T = window.__t = { ctxs: [], starts: [], freeze: false, one: 0 };
  Object.defineProperty(P, 'currentTime', { configurable: true, get() { const t = clock.get.call(this); if (!T.ctxs.includes(this)) T.ctxs.push(this); if (!T.freeze) { held.clear(); return t; } if (!held.has(this)) held.set(this, t); return held.get(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when = 0, offset = 0, ...r) { if (this.buffer && this.buffer.duration > 5) { const a = this.context.createAnalyser(); this.connect(a); T.starts.push({ ctx: this.context, when: when || this.context.currentTime, offset, at: performance.now(), a }); } return start.call(this, when, offset, ...r); };
  T.head = () => T.starts.find((s) => s.at >= T.one); // 3・2・1 のあと、最初に鳴らした音(次の区切りも先に予約されるので、最後の記録は使わない)
  T.peak = () => { const s = T.head(); if (!s) return 0; const d = new Float32Array(s.a.fftSize); s.a.getFloatTimeDomainData(d); return Math.max(...d.map(Math.abs)); };
  // 数字の「1」が消えた時刻
  const look = () => { if (document.querySelector('[data-rhythm-play-area]')) { for (const e of document.querySelectorAll('[data-rhythm-countdown],[data-rhythm-countdown] *')) if (e.textContent.trim() === '1') { T.one = performance.now(); break; } } requestAnimationFrame(look); }; requestAnimationFrame(look);
})()`;
const main = async (browser, name, script) => {
  const c = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, userAgent: IPHONE }), sb = createFakeSupabase(); let late = 0;
  try {
    await c.route('**/*', async (route) => {
      const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort();
      const rel = decodeURIComponent(m[1].split('?')[0]), f = fileOf(rel); if (late && /\.mp3$/.test(rel)) await new Promise((r) => setTimeout(r, late));
      return (!rel.includes('..') && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream' } }) : route.fulfill({ status: 404, body: '' })).catch(() => {});
    });
    await c.addInitScript(seed); await c.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const p = await c.newPage(), errors = []; p.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    const x = { p, errors, wait: (ms) => p.waitForTimeout(ms), late: (ms) => { late = ms; }, tap: () => p.touchscreen.tap(195, 300) };
    x.text = (re) => p.evaluate((q) => { const b = [...document.querySelectorAll('button')].find((e) => new RegExp(q).test(e.textContent)); if (b) b.click(); return !!b; }, re);
    x.click = (q) => p.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, q);
    x.until = (fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms, polling: 30 }).then(() => true, () => false);
    x.close = async () => { for (let i = 0; i < 8; i++) { if (!(await x.text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await x.wait(300); } };
    x.playing = (ms) => x.until(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 1500, ms);
    x.ready = () => x.until(() => window.__mhTestHooks?.rhythmSongMs?.() === 0, 20000); // 用意ができて、まだ鳴らしていない
    x.window = (ms) => x.until(() => document.querySelector('[data-rhythm-audio-wait]')?.dataset.rhythmAudioWait === 'error', ms);
    x.freeze = (on) => p.evaluate((v) => { window.__t.freeze = v; }, on);
    // skew … 曲の時計と、本当に鳴っている位置の差(ms) / gap … 「1」が消えてから鳴るまで(ms)
    x.measure = () => p.evaluate(async () => { const T = window.__t, s = T.head(), now = s.ctx.currentTime, ms = window.__mhTestHooks.rhythmSongMs(); let peak = 0;
      for (let i = 0; i < 80 && peak < 0.01; i++) { peak = Math.max(peak, T.peak()); await new Promise((r) => setTimeout(r, 100)); } // 曲の頭は静かなので、8秒まで待つ
      return { skew: Math.round(ms - (now - s.when + s.offset) * 1000), gap: Math.round(s.at - T.one), peak: Math.round(peak * 1000) / 1000 }; });
    x.start = async (id) => {
      await p.evaluate((songId) => { const nm = RHYTHM_SONGS.find((s) => s.songId === songId).displayName, r = [...document.querySelectorAll('[data-rhythm-song-row]')].find((e) => (e.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(nm)); (r.matches('button') ? r : r.querySelector('button') || r).click(); }, id);
      await x.wait(400); await x.text('^(▶\\s*)?決定$'); await p.waitForSelector('[data-rhythm-play-area]', { timeout: 20000 });
    };
    await p.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await p.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(p, { timeout: 40000 });
    await p.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await x.wait(1000); await x.close();
    await x.click('[data-home-fac="rhythm"]'); await p.waitForSelector('[data-rhythm-mode-solo]', { timeout: 20000 }); await x.wait(500); await x.close();
    await x.click('[data-rhythm-mode-solo]'); await p.waitForSelector('[data-rhythm-song-row]', { timeout: 20000 }); await x.wait(800); await x.close();
    await script(x); ok(`${name} 画面の誤りが無い`, errors.length === 0, errors[0] || '');
  } catch (e) { ok(`${name} 最後まで確かめられた`, false, String(e).split('\n')[0].slice(0, 200)); } finally { await c.close(); }
};
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] }), got = {};
  await Promise.all([
    main(browser, '①', async (x) => {
      x.late(1500); await x.start(SONG); ok('① ふつうに始まる', await x.playing(25000)); got.a = await x.measure();
      // ⑤ ポーズ中は出口が替わらない(鳴らした曲がつかんでいる)。戻ったら続きから鳴る
      await x.click('[data-rhythm-pause]'); await x.wait(500); await x.freeze(true); await x.tap(); await x.wait(1600); await x.freeze(false);
      const at = await x.p.evaluate(() => window.__t.starts.length); await x.click('[data-rhythm-pause-resume]');
      ok('⑤ ポーズ中に時計が止まって触っても、再開できる', await x.until((n) => window.__t.starts.length > n && (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 3500, 15000, at));
    }),
    main(browser, '②', async (x) => {
      await x.start(BEFORE); await x.playing(25000); await x.click('[data-rhythm-pause]'); await x.wait(500); await x.click('[data-rhythm-pause-exit]'); await x.p.waitForSelector('[data-rhythm-song-row]', { timeout: 10000 }); await x.wait(500);
      x.late(1500); await x.start(SONG); await x.ready(); await x.freeze(true); await x.tap(); await x.wait(1500); await x.freeze(false);
      const began = await x.playing(15000); ok('② ほかの曲のあと、幕の間に出口が替わっても始まる', began); if (began) got.b = await x.measure();
    }),
    main(browser, '③', async (x) => {
      x.late(1500); await x.start(SONG); await x.until(() => [...document.querySelectorAll('[data-rhythm-countdown],[data-rhythm-countdown] *')].some((e) => e.textContent.trim() === '3'), 20000);
      await x.freeze(true); await x.tap(); await x.wait(1500); await x.freeze(false);
      const began = await x.playing(15000); ok('③ 3・2・1 の間に出口が替わっても始まる', began); if (began) got.c = await x.measure();
    }),
    main(browser, '④', async (x) => {
      x.late(1500); await x.start(SONG); await x.ready();
      await x.p.evaluate(() => { const P = AudioContext.prototype; window.__resume = P.resume; P.resume = () => new Promise(() => {}); for (const c of window.__t.ctxs) if (c.state === 'running') c.suspend(); });
      ok('④ 出口が起きない時は「もう一度」の窓が出る', await x.window(15000));
      const words = await x.p.evaluate(() => document.querySelector('[data-rhythm-audio-wait]')?.innerText.replace(/\s/g, '') || '');
      ok('④ 窓の文は「音の準備ができませんでした」(電波のせいと書かない)', /音の準備ができませんでした/.test(words) && /もう一度試してください/.test(words) && !/電波|読み込め/.test(words), words);
      await x.p.evaluate(() => { AudioContext.prototype.resume = window.__resume; }); await x.p.locator('[data-rhythm-audio-retry]').tap({ timeout: 3000 }).catch(() => {});
      ok('④ 音が戻ったら「もう一度」で始まる', await x.playing(20000));
    }),
  ]);
  await browser.close();
  for (const [k, n] of [['b', '②'], ['c', '③']]) ok(`${n} 判定の基準と、鳴るまでの間が、ふつうの回と同じ`, !!got.a && !!got[k] && Math.abs(got[k].skew - got.a.skew) <= 8 && Math.abs(got[k].gap - got.a.gap) <= 150 && got[k].peak > 0.001 && got.a.peak > 0.001, JSON.stringify({ ふつう: got.a, 用意し直し: got[k] }));
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
