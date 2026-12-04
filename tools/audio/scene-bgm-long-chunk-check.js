// 長い場面の曲(200秒より長い)を丸ごと広げず、区切って鳴らしているかを本物のブラウザで確かめる(2026-12-03 バトル部)。
//   node tools/audio/scene-bgm-long-chunk-check.js
// きっかけ: プレイヤーの報告「最近レイドとグラスラでよく落ちる。画面が固まる・ブラウザの『問題が発生しました』になる」(iPhone)。
//   クリスマスの期間は イベントページ「Kissからはじまるミステリー」5分6秒 ⇄ レイド戦「winter fall」4分52秒 を戦うたびに行き来する。
//   丸ごと広げると1曲 100MB 前後で、持つ上限(120MB)に2曲入らず、行き来のたびに捨てては解き直していた
//   (直す前: 1往復で約227MB・2.3回 解き直し / 描画のプロセスの最大 1489MB → 直した後: 約33MB / 679MB)。
// 見ること(HOME「Dear Santa」→ イベントページの曲 → レイド戦の曲 → イベントページの曲 … を3往復):
//   1. どの曲も鳴っている
//   2. 1往復で解いた音が 60MB 以下(丸ごと広げると 200MB を超える)
//   3. 持っている解いた音が 120MB 以下
'use strict';
const fs = require('fs'); const path = require('path'); const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
}
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const ROUNDS = 3, ROUND_MAX_MB = 60, KEEP_MAX_MB = 120;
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
  // 解いた音の大きさを数える(見張りだけ。ゲームの動きは変えない)
  window.__mhDecoded = { n: 0, mb: 0 };
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  const orig = AC.prototype.decodeAudioData;
  AC.prototype.decodeAudioData = function (data, ok, ng) {
    const rec = (b) => { if (b) { window.__mhDecoded.n += 1; window.__mhDecoded.mb += b.length * b.numberOfChannels * 4 / 1048576; } };
    const p = orig.call(this, data, ok ? (b) => { rec(b); ok(b); } : undefined, ng);
    if (!ok && p && p.then) p.then(rec, () => {});
    return p;
  };
};
// 曲は 35-raid-xmas.jsx の XMAS_HOME_BGM_TRACK・XMAS_EVENT_BGM_TRACK・XMAS_RAID_BATTLE_BGM_TRACK
const HOME = 'melo_dear_santa', EVENT = 'melo_kiss_mystery', RAID = 'melo_winter_fall';

(async () => {
  const server = await serve(); const port = server.address().port;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = []; page.on('pageerror', (e) => errors.push(String(e && e.message || e).slice(0, 160)));
    await page.addInitScript(SEED);
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
    await page.route(/^https?:\/\/(?!localhost)(?!cdnjs\.cloudflare\.com)/, (r) => r.abort());
    await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, body: '{}' }));
    await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    const state = () => page.evaluate(() => { const d = window.__mhAudioDiagnose(); return { cur: Audio_.currentBgmKey(), kept: d.keptAudioMB, mb: Math.round(window.__mhDecoded.mb), n: window.__mhDecoded.n, playing: (d.playing || []).filter((p) => p.kind === 'bgm').map((p) => p.key) }; });
    let maxKept = 0; const silent = [];
    const play = async (k) => {
      await page.evaluate((key) => Audio_.playBGM(key), k);
      const t0 = Date.now(); let s = await state();
      while (Date.now() - t0 < 30000 && !s.playing.includes(k)) { await page.waitForTimeout(300); s = await state(); }
      await page.waitForTimeout(1200); s = await state();
      if (!s.playing.includes(k)) silent.push(k);
      maxKept = Math.max(maxKept, s.kept);
      return s;
    };
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await page.waitForTimeout(1500);
    await play(HOME);
    const s0 = await play(EVENT);
    for (let r = 0; r < ROUNDS; r++) { await play(RAID); await play(EVENT); }
    const s1 = await state();
    const perRound = Math.round((s1.mb - s0.mb) / ROUNDS);
    check('HOME・イベントページ・レイド戦の曲がどれも鳴る', silent.length === 0, silent.join(', '));
    check(`イベントページ⇄レイド戦の1往復で解いた音が ${ROUND_MAX_MB}MB 以下(長い曲を区切って鳴らしている)`, perRound <= ROUND_MAX_MB, `${perRound}MB/往復・${((s1.n - s0.n) / ROUNDS).toFixed(1)}回`);
    check(`持っている解いた音が ${KEEP_MAX_MB}MB 以下`, maxKept <= KEEP_MAX_MB + 1, `最大 ${maxKept}MB`);
    check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('最後まで通る', false, String(e && e.message || e).split('\n')[0]);
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG scene-bgm-long-chunk-check: ${failed} 件` : 'OK scene-bgm-long-chunk-check: すべて');
  process.exit(failed ? 1 : 0);
})();
