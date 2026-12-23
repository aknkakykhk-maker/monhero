#!/usr/bin/env node
// 画面ごとの BGM が、スマホのメモリが苦しいときも鳴るかを本物のブラウザで確かめる(2026-11-29 開発部)。
//   node tools/audio/scene-bgm-memory-check.js
// きっかけ: プレイヤーの報告「サクセスモードで BGM が鳴らなくなってる？トレーニングと大会勝利のファンファーレだけ鳴ってる」。
//   11/27 からの HOME の曲(Dear Santa)は解くと約74MB、タイトルの曲は約52MB。4本持つと 200MB を超え、
//   スマホでは次の大きい曲が解けず(メモリ不足)、何も鳴らないまま止まっていた(小さいトレーニングの曲・勝ちのジングルだけ通った)。
// 見ること:
//   1. タイトル → HOME → モンヒロサクセス(デバッグの入口)で、それぞれ曲が鳴っていて(鳴らしている曲がある)、BGM の音量が0でない
//   2. 持っている曲の音の合計が SONG_BUFFER_MAX_BYTES(120MB)を超えない
//   3. 大きい曲の1回目の解きをわざと失敗させても(メモリ不足のまね)、読み直して鳴る
//      ── モンサクの場面の曲(data/success-sounds.js の曲すべて)と、HOME・バトル・モンヒロビートの曲えらび・事件簿の場面の曲
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
}
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const MAX_MB = 120;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
const SEED = () => {
  const s = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  s('mh_breeder_name', '検査ブリーダー'); s('mh_breeder_icon', '🐣'); s('mh_onboarded', true); s('mh_tutorial_seen_v1', true);
  s('mh_battle_tutorial_seen_v1', true); s('mh_battle_tutorial_guide_shown_v1', true);
  s('mh_inherited_unique_level_compensation_v1', true); s('mh_inherited_unique_level_compensation_pending_v1', false);
  window.__mhSupabaseStubbed = true;
};
// メモリ不足のまね: 200KB を超える音(丸ごとの曲・区切った曲のひと区切り)は、2回に1回(1回目)解きを失敗させる。window.__mhFailBig が真のときだけ
const FAIL_BIG = () => {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const orig = AC.prototype.decodeAudioData; const tried = new Set();
  AC.prototype.decodeAudioData = function (data, ok, ng) {
    const n = data && data.byteLength;
    if (window.__mhFailBig && n > 200000 && !tried.has(n)) {
      tried.add(n); window.__mhFailCount = (window.__mhFailCount || 0) + 1;
      const err = new DOMException('decode failed (test)', 'EncodingError'); setTimeout(() => { if (ng) ng(err); }, 5); return Promise.reject(err);
    }
    tried.delete(n);
    return orig.call(this, data, ok, ng);
  };
};
const scenes = require(path.join(ROOT, 'monster-hero', 'data', 'success-sounds.js')).SUCCESS_SOUND_SCENES;
const successKeys = [...new Set(scenes.flatMap((s) => (s.bgmBySeason ? Object.values(s.bgmBySeason) : (s.bgm ? [s.bgm] : []))))];

(async () => {
  const server = await serve(); const port = server.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e && e.message || e).slice(0, 160)));
    await page.addInitScript(SEED); await page.addInitScript(FAIL_BIG);
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
    await page.route(/^https?:\/\/(?!localhost)(?!cdnjs\.cloudflare\.com)/, (r) => r.abort());
    await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, body: '{}' }));
    await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    const state = () => page.evaluate(() => { const d = window.__mhAudioDiagnose(); return { cur: Audio_.currentBgmKey(), bgm: d.bgmVolumePct, on: d.enabled, kept: d.keptAudioMB, playing: (d.playing || []).filter((p) => p.kind === 'bgm').map((p) => p.key) }; });
    const waitPlaying = async (key, ms = 15000) => { const t0 = Date.now(); let s = await state(); while (Date.now() - t0 < ms) { if (s.playing.includes(key || s.cur)) return s; await page.waitForTimeout(300); s = await state(); } return s; };
    const seeScreen = async (label) => {
      const s = await waitPlaying(null);
      check(`${label}: 曲が鳴っている`, s.on && s.cur && s.playing.includes(s.cur), JSON.stringify(s));
      check(`${label}: BGM の音量が0でない`, s.bgm > 0, `bgm=${s.bgm}`);
      check(`${label}: 持っている曲の音が ${MAX_MB}MB 以下`, s.kept <= MAX_MB + 1, `${s.kept}MB`);
    };
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await seeScreen('タイトル');
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) { const b = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first(); if (await b.count() === 0 || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
    await seeScreen('HOME');
    // メモリ不足のまねを入れてから、モンサクへ
    await page.evaluate(() => { window.__mhFailBig = true; });
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    const entry = page.locator('[data-debug-monhero-success]'); await entry.waitFor({ state: 'attached', timeout: 20000 });
    await entry.evaluate((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
    await entry.dispatchEvent('click');
    await page.waitForSelector('.msx[data-msx-view]', { timeout: 30000 });
    await seeScreen('モンヒロサクセス(解きの失敗のまねあり)');
    // 場面の曲を順に(モンサク全部 + ほかのモードの代表)
    const others = await page.evaluate(() => { const a = typeof DEFAULT_BGM_ARRANGEMENT !== 'undefined' ? DEFAULT_BGM_ARRANGEMENT : {}; return ['home', 'battle', 'quickBattle', 'rhythmModeSelect', 'result'].map((k) => a[k]).filter(Boolean); });
    const keys = [...new Set([...successKeys, ...others])];
    const silent = []; let maxKept = 0;
    for (const k of keys) {
      await page.evaluate((k) => Audio_.playBGM(k), k);
      const s = await waitPlaying(k);
      maxKept = Math.max(maxKept, s.kept);
      if (!s.playing.includes(k)) silent.push(k);
    }
    const fails = await page.evaluate(() => window.__mhFailCount || 0);
    check(`解きの失敗のまね: 1回目が解けなくても読み直して鳴る(${keys.length} 曲・失敗させた ${fails} 回)`, silent.length === 0 && fails > 0, silent.join(', '));
    check(`曲を替え続けても持っている音が ${MAX_MB}MB 以下`, maxKept <= MAX_MB + 1, `最大 ${maxKept}MB`);
    check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで通る', false, String(e && e.message || e).split('\n')[0]);
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG scene-bgm-memory-check: ${failed} 件` : 'OK scene-bgm-memory-check: すべて');
  process.exit(failed ? 1 : 0);
})();
