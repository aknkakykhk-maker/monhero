// クリスマス特別編の間だけの音の口(14-audio.jsx の setBgmScene・setAmbientUnder・2026-12-25 社長 r1223-578)を、実ブラウザで鳴らして確かめる。
//
//   node tools/audio/xmas-special-sound-check.js      (約1分)
//
//  ① 特別編を開いている間は、曲ごとの大きさ(xmasSpecialBgmTune)と頭の無音の飛ばしが効き、閉じると元の大きさに戻る
//  ② 小さくしている途中で同じ曲へ戻っても、無音のまま残らない(「前へ」で起きる)
//     ほかの画面(特別編を開いていない時・事件簿の音量の時)でも同じ
//  ③ 曲の下の環境音は、音量の設定が 100 でも初期値の 30 でも、曲より小さい。曲が止まると元の大きさに戻る
const path = require('path'), fs = require('fs'), http = require('http');
const { passBoot } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const TONE = path.join(ROOT, 'tools/node_modules/tone/build/Tone.js');
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
const near = (a, b, by = 0.02) => Number.isFinite(a) && Math.abs(a - b) <= Math.max(1e-6, Math.abs(b) * by);
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })
      : /tone(\.min)?\.js/i.test(r.request().url()) && fs.existsSync(TONE) ? r.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(TONE) }) : r.abort()));
    await ctx.addInitScript(quietBootSeed());
    await ctx.addInitScript(() => {
      window.__starts = []; const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (when, offset) { if (this.buffer && this.buffer.duration > 5) window.__starts.push({ offset: offset || 0 }); return start.apply(this, arguments); };
    });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
    await passBoot(page, { timeout: 90000 }); await page.waitForTimeout(1500);
    const r = await page.evaluate(async () => {
      const wait = (ms) => new Promise((f) => setTimeout(f, ms)), out = { tune: [] };
      const lv = () => Audio_.novelOutLevels().node, full = () => Audio_.novelOutLevels().want;
      const play = async (key) => { window.__starts.length = 0; await Audio_.playBGM(key); for (let i = 0; i < 100 && !window.__starts.length; i++) await wait(50); await wait(80); };
      Audio_.setBgmVolume(100); Audio_.setSeVolume(100);
      Audio_.setBgmScene(xmasSpecialBgmTune);
      for (const key of ['original_home', 'original_prep', 'melo_sparkling_pink_overture', 'melo_erfolg_piano']) { Audio_.stopBGM(); await play(key); out.tune.push([key, xmasSpecialBgmTune[key], lv().bgm / full().bgm, window.__starts[0] && window.__starts[0].offset]); }
      Audio_.setBgmScene(null); await wait(600); out.closed = lv().bgm / full().bgm;
      Audio_.setBgmScene(xmasSpecialBgmTune); await play('original_home');
      Audio_.fadeOutBGM(1200); await wait(700); out.low = lv().bgm / full().bgm; Audio_.fadeToBGM('original_home', 1200); await wait(1300); out.backOut = lv().bgm / full().bgm; out.backKey = Audio_.currentBgmKey();
      Audio_.fadeToBGM('original_prep', 1200); await wait(500); Audio_.fadeToBGM('original_home', 1200); await wait(1500); out.backSwap = lv().bgm / full().bgm; out.swapKey = Audio_.currentBgmKey();
      // 特別編のほかの画面: 渡す決めが無い時と、事件簿の音量(別枠)の時
      Audio_.setBgmScene(null); out.others = [];
      for (const vol of [null, { bgm: 0.5, se: 1, amb: 1, clock: 1 }]) {
        Audio_.setNovelVolume(vol); Audio_.stopBGM(); await play('original_home'); const usual = lv().bgm;
        Audio_.fadeOutBGM(1200); await wait(700); await Audio_.playBGM('original_home'); await wait(1000); const a = lv().bgm;
        Audio_.fadeToBGM('original_prep', 1200); await wait(500); Audio_.fadeToBGM('original_home', 1200); await wait(1500); out.others.push([usual, a, lv().bgm, full().bgm]);
      }
      Audio_.setNovelVolume(null); Audio_.setBgmScene(xmasSpecialBgmTune); await play('original_home');
      await Audio_.nvAmbient('fire'); await wait(300); Audio_.setAmbientUnder(xmasSpecialUnderDb); await wait(1500); out.under100 = [lv().amb, full().bgm, full().amb];
      Audio_.setBgmVolume(30); Audio_.setSeVolume(30); await wait(300); out.under30 = [lv().amb, full().bgm, full().amb];
      Audio_.setAmbientUnder(null); await wait(1500); out.open30 = [lv().amb, full().amb];
      Audio_.nvAmbient('none'); Audio_.setBgmScene(null); Audio_.stopBGM(); out.gap = xmasSpecialUnderDb;
      return out;
    });
    for (const [key, [db, head], gain, offset] of r.tune) check(`${key}: 大きさ ${db}dB・頭 ${head || 0}秒`, near(gain, 10 ** (db / 20)) && Math.abs(offset - (head || 0)) < 0.001, [gain, offset]);
    check('閉じると、曲は元の大きさ', near(r.closed, 1), r.closed);
    const home = 10 ** (r.tune[0][1][0] / 20);
    check('小さくしている途中で止める前の曲へ戻ると、元の大きさで続く', r.low < home * 0.7 && near(r.backOut, home) && r.backKey === 'original_home', r);
    check('別の曲へ替えている途中で前の曲へ戻っても、元の大きさで続く', near(r.backSwap, home) && r.swapKey === 'original_home', r);
    r.others.forEach(([usual, a, b, want], k) => check(`${k ? '事件簿の音量' : 'ほかの画面'}でも、途中で同じ曲へ戻ると元の大きさで続く`, near(usual, want) && near(a, want) && near(b, want), [usual, a, b, want]));
    // 録音の環境音でいちばん大きい暖炉が -30 LUFS・曲は -20 LUFS
    for (const [name, [amb, song]] of [['100', r.under100], ['30', r.under30]]) check(`音量 ${name}: 環境音が曲より ${r.gap}dB 以上小さい`, -20 + 20 * Math.log10(song) - (-30 + 20 * Math.log10(amb)) >= r.gap - 0.2, [amb, song]);
    check('曲が止まると、環境音は元の大きさ', near(r.open30[0], r.open30[1]), r.open30);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  console.log(bad ? `NG: ${bad}件` : 'OK: 特別編の曲と環境音の大きさ'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('NG:', e.message); process.exit(1); });
