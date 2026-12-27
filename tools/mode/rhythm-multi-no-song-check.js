#!/usr/bin/env node
// マルチの公開ルームで、曲を読めずに演奏が一度も始まらなかった人を、「途中でやめた」扱い(3分の入室待ち)にしない事を確かめる(2026-12-27)。
//
//   node tools/mode/rhythm-multi-no-song-check.js      (先に node tools/build.js)
//
//   ・曲を読めず「ルームへ戻る」 … 入室待ちは付かない。ほかの人の画面には、待たせずに「リタイア」で届く。連続の数は増えない
//   ・読み込みの途中で、待たずに自分から戻る … 今までどおり入室待ちが付く(曲選びのやり直しに使えないように)
//   ・曲が始まったあとに自分からやめる … 今までどおり入室待ちが付く
// ★外へはつながない(rhythm-multi-spectate-start-check.js と同じ、端末の中だけの偽の通信)
'use strict';
const http = require('http');
const path = require('path');
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (_) {
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無いので測れません'); process.exit(0); }
}
let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});

// ページの中の偽の WebSocket。送った知らせの種類ごとの数も数える(window.__sent)
const FAKE_WS = () => {
  window.__sent = {};
  class FakeWS {
    constructor() { this.readyState = 0; this.topic = null; this.ch = null; setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); }, 0); }
    deliver(obj) { const q = obj && obj.payload && obj.payload.payload; if (q && typeof window.__mute === 'function' && window.__mute(q)) return; const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); }
    send(data) {
      const m = JSON.parse(data);
      if (m.event === 'phx_join') {
        this.topic = m.topic; if (/room/.test(m.topic)) window.__topic = m.topic;
        this.ch = new BroadcastChannel(`fake-ws:${m.topic}`);
        this.ch.onmessage = (e) => this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: e.data } });
        this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } });
        return;
      }
      if (m.event !== 'broadcast') return;
      const payload = m.payload && m.payload.payload;
      if (payload && payload.t) window.__sent[payload.t] = (window.__sent[payload.t] || 0) + 1;
      if (this.ch) this.ch.postMessage(payload);
      this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload } });
    }
    close() { this.readyState = 3; if (this.ch) this.ch.close(); if (this.onclose) this.onclose({}); }
  }
  window.WebSocket = FakeWS;
};



const VIEW = { width: 390, height: 844 };
(async () => {
  const server = await serve();
  const PORT = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const context = require('./separate-players').separatePlayers(browser, { viewport: VIEW, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
  await context.addInitScript(FAKE_WS);
  const errors = [];
  const open = async (name, icon) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    await page.addInitScript(([nm, ic]) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', nm); put('mh_breeder_icon', ic); put('mh_intro_done', true); put('mh_onboarded', true);
      put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
      put('mh_assistant_selected_v1', 'momosuke'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
    }, [name, icon]);
    await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.body && document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
    await page.getByText('TAP TO START').click();
    await page.waitForTimeout(2500);
    await passTitle(page); // 新しい入口(円盤石の扉)では、2回目の押しは要らない。画面の真ん中を押すと、ホームに出ている敵を押してイベントの画面へ移り、ここで止まっていた(2026-12-24)
    await page.waitForTimeout(3000);
    // お知らせ・ギフトなどの吹き出しは閉じ続ける
    await page.evaluate(() => { setInterval(() => { const d = document.querySelector('[role=dialog]'); if (!d) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:始|はじ)める|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 250); });
    await page.waitForFunction(() => document.querySelector('button[data-home-fac="rhythm"]') && !document.querySelector('[role=dialog]'), null, { timeout: 40000 });
    await page.locator('button[data-home-fac="rhythm"]').click();
    await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
    await page.waitForTimeout(800);
    return page;
  };

  const PENALTY = 'mh_rhythm_multi_penalty_v1';
  const saved = (p) => p.evaluate((k) => localStorage.getItem(k), PENALTY);
  const roomOf = (p) => p.evaluate(() => { const v = RHYTHM_MULTI.view(); return v ? { phase: v.room.phase, streak: v.streak, res: v.members.map((m) => ({ name: m.name, me: m.id === v.selfId, playing: !!m.playing, quit: !!(m.res && m.res.quit), res: !!m.res })) } : null; });
  // 2人で公開ルームに入り、演奏の直前まで進める。B の曲は how の形で届かない('abort' = 読めない / 'hang' = 返事が来ない)
  const match = async (how) => {
    const [A, B] = await Promise.all([open('きゅこ', 'Mocchi'), open('ソラシド', 'Suezo')]);
    for (const p of [A, B]) await p.locator('[data-rhythm-multi-free]').click();
    await A.locator('[data-rhythm-multi-free-create]').click();
    await A.waitForSelector('[data-rhythm-multi-room-code]', { timeout: 15000 });
    await B.route(/\/audio\/bgm-/, (r) => (how === 'hang' ? undefined : r.abort()));
    const code = (await A.locator('[data-rhythm-multi-room-code]').innerText()).trim();
    await B.locator('[data-rhythm-multi-free-list-open]').click();
    await B.waitForSelector(`[data-rhythm-multi-room-watch="${code}"]`, { timeout: 30000 });
    await B.evaluate((c) => { let e = document.querySelector(`[data-rhythm-multi-room-watch="${c}"]`), b = null; while (e && !b) { e = e.parentElement; b = e && [...e.querySelectorAll('button')].find((x) => x.innerText.trim() === '入る'); } b.click(); }, code);
    for (let i = 0; i < 60; i += 1) {
      if ((await A.locator('[data-rhythm-multi-ready]').count()) && (await B.locator('[data-rhythm-multi-ready]').count())) break;
      for (const p of [A, B]) if (await p.locator('[data-rhythm-multi-omakase]').count()) await p.locator('[data-rhythm-multi-omakase]').click().catch(() => {});
      if (await A.locator('[data-rhythm-demo-start]').count()) await A.locator('[data-rhythm-demo-start]').click().catch(() => {});
      await A.waitForTimeout(500);
    }
    for (const p of [A, B]) { await p.bringToFront(); await p.waitForTimeout(300); await p.locator('[data-rhythm-multi-ready]').click({ timeout: 4000 }).catch(() => {}); }
    await B.waitForSelector('[data-rhythm-tap-test]', { timeout: 40000 });
    return { A, B };
  };
  const back = async (p) => { await p.locator('[data-rhythm-audio-exit]').click(); await p.waitForFunction(() => !document.querySelector('[data-rhythm-tap-test]'), null, { timeout: 15000 }); await p.waitForTimeout(600); };
  // ① 読めない・② 8秒待っても届かない・③ 待たずに戻る
  const lost = async () => {
    const { A, B } = await match('abort');
    await B.waitForSelector('[data-rhythm-audio-wait="error"]', { timeout: 30000 });
    const before = await roomOf(B); await back(B); const after = await roomOf(B);
    check('① 曲を読めずに戻った人は、入室待ちにならない', (await saved(B)) === null, String(await saved(B)));
    check('① 連続の数は、演奏していない回の分は増えない', before.streak === 1 && after.streak === 0, `${before.streak} → ${after.streak}`);
    await A.bringToFront(); await A.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 1000, null, { timeout: 40000 });
    await A.evaluate(() => document.querySelector('button[data-rhythm-pause],[data-rhythm-pause] button,button[aria-label="ポーズ"]').click());
    await A.waitForSelector('[data-rhythm-pause-menu]', { timeout: 10000 });
    for (let i = 0; i < 5 && await A.locator('[data-rhythm-tap-test]').count(); i++) { await A.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && /やめる|ルームへ戻る|戻る|はい|終了/.test(x.innerText)); if (b.length) b[b.length - 1].click(); }); await A.waitForTimeout(500); }
    const penalty = JSON.parse(await saved(A) || 'null');
    check('④ 曲が始まったあとに自分からやめた人は、今までどおり入室待ちになる', !!penalty && penalty.until > Date.now(), JSON.stringify(penalty));
    await A.waitForTimeout(500); const seen = (await roomOf(A)).res.find((m) => !m.me);
    check('① ほかの人には「リタイア」で届き、演奏中のまま残らない', !!seen && seen.quit && !seen.playing, JSON.stringify(seen));
  };
  const slow = async () => {
    const { B } = await match('hang');
    await B.waitForSelector('[data-rhythm-audio-wait="slow"]', { timeout: 30000 }); await back(B);
    check('② 8秒待っても曲が届かずに戻った人は、入室待ちにならない', (await saved(B)) === null, String(await saved(B)));
  };
  const hasty = async () => {
    const { B } = await match('hang');
    const at = Date.now(); await B.evaluate(() => document.querySelector('button[data-rhythm-pause],[data-rhythm-pause] button,button[aria-label="ポーズ"]').click());
    await B.waitForSelector('[data-rhythm-audio-wait="slow"]', { timeout: 5000 }); const ms = Date.now() - at; await back(B);
    check('③ 読み込みの途中で、待たずに自分から戻った人は、今までどおり入室待ちになる', ms < 5000 && (await saved(B)) !== null, `${ms}ms・${await saved(B)}`);
  };
  try {
    const only = process.argv[2] || '';
    for (const [name, run] of [['lost', lost], ['slow', slow], ['hasty', hasty]]) if (!only || only === name) await run();
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG: ${failed}件` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error('NG:', String(e).slice(0, 500)); process.exit(1); });
