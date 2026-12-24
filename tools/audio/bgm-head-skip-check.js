// 場面の曲として裏で流す時だけ、頭の無音を飛ばす(BGM_HEAD_SKIP_SEC・2026-12-24 社長 r1223-561)を、実ブラウザで鳴らして確かめる。
//
//   node tools/audio/bgm-head-skip-check.js
//
//  ① 飛ばす秒数より前は本当に無音で、飛ばした先の0.2秒以内に音が始まる(音を切り落とさない・無音を残さない)
//  ② 裏で流すと、飛ばした先から鳴り始める。くり返しの2周目も、曲の終わりちょうどに、飛ばした先へ戻る
//  ③ 試聴(previewBGM)と、飛ばさない曲は、頭から鳴る
const path = require('path'), fs = require('fs'), http = require('http');
const { passBoot } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${ok ? '' : ' — ' + JSON.stringify(detail)}`); };
(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await ctx.addInitScript(quietBootSeed());
    await ctx.addInitScript(() => {
      window.__starts = []; const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (when, offset) { if (this.buffer && this.buffer.duration > 5) window.__starts.push({ when: when || 0, offset: offset || 0, buffer: this.buffer, src: this }); return start.apply(this, arguments); };
    });
    const page = await ctx.newPage();
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
    await passBoot(page, { timeout: 90000 }); await page.waitForTimeout(2500);
    const list = await page.evaluate(() => Object.entries(BGM_HEAD_SKIP_SEC));
    check('飛ばす曲の表がある', list.length > 0, list);
    // 鳴らして、いちばん初めの start を返す(fn: 鳴らし方)
    const first = (id, how) => page.evaluate(async ([key, by]) => {
      Audio_.stopBGM(); await new Promise((r) => setTimeout(r, 200)); window.__starts.length = 0; await Audio_[by](key);
      for (let i = 0; i < 100 && !window.__starts.length; i++) await new Promise((r) => setTimeout(r, 100));
      const s = window.__starts[0]; if (!s) return null;
      const d = s.buffer.getChannelData(0), e = s.buffer.numberOfChannels > 1 ? s.buffer.getChannelData(1) : d; let on = 0; while (on < d.length && Math.max(Math.abs(d[on]), Math.abs(e[on])) < 0.001) on++;
      return { offset: s.offset, sound: on / s.buffer.sampleRate, dur: s.buffer.duration, whole: s.buffer.duration > 60, loop: s.src.loop, loopStart: s.src.loopStart, loopEnd: s.src.loopEnd };
    }, [id, how]);
    for (const [id, sec] of list) {
      const s = await first(id, 'playBGM');
      check(`${id}: 裏で流すと、無音を飛ばした所から鳴る`, s && Math.abs(s.offset - sec) < 0.001, s);
      check(`${id}: 音を切り落とさず、0.2秒以内に音が始まる`, s && s.sound >= sec && s.sound - sec < 0.2, s);
      // くり返し: 曲の終わりの6秒前から流して、頭へ戻る予約を見る
      const loop = await page.evaluate(async ([key]) => {
        const dur = (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch(BGM_TRACK_BY_ID[key].src)).arrayBuffer())).duration;
        window.__mhTestLongBgmFromSec = dur - 6; Audio_.stopBGM(); await new Promise((r) => setTimeout(r, 200)); window.__starts.length = 0; Audio_.playBGM(key);
        // 6秒前がちょうど区切りの境目の前だと、次の区切りの音が先に来る。頭へ戻る音は、鳴らし始めから4秒より後の予約
        const back = () => window.__starts.find((x) => window.__starts[0] && x.when - window.__starts[0].when > 4);
        for (let i = 0; i < 120 && !back(); i++) await new Promise((r) => setTimeout(r, 100));
        const a = window.__starts[0], b = back(); const gap = b && b.when - a.when; await new Promise((r) => setTimeout(r, 7000)); // 戻ったあとも続いているか
        const still = ((window.__mhAudioDebug() || {}).playing || []).length; delete window.__mhTestLongBgmFromSec; return { dur, gap, back: b && b.offset, still };
      }, [id]);
      check(`${id}: 2周目も、曲の終わりから飛ばした所へ、すき間なく戻って鳴り続ける`, Math.abs(loop.back - sec) < 0.001 && Math.abs(loop.gap - 6) < 0.2 && loop.still === 1, loop);
      const p = await first(id, 'previewBGM'); check(`${id}: 試聴は、曲の頭から鳴る`, p && p.offset === 0, p);
      await page.evaluate(() => Audio_.stopPreview && Audio_.stopPreview(false));
      // 試聴のあとは丸ごと解いた音が残り、区切らずに鳴らす道を通る。そこでも飛ばす・2周目も飛ばした所へ戻る
      const w = await first(id, 'playBGM');
      check(`${id}: 試聴のあとに裏で流しても、無音を飛ばした所から鳴り、2周目もそこへ戻る`, w && Math.abs(w.offset - sec) < 0.001 && (w.whole ? w.loop && Math.abs(w.loopStart - sec) < 0.001 && Math.abs(w.loopEnd - w.dur) < 0.01 : true), w);
    }
    const other = await first('monster_hero_theme_alt', 'playBGM'); check('飛ばさない曲は、頭から鳴る', other && other.offset === 0, other);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  console.log(bad ? `NG: ${bad}件` : 'OK: 頭の無音を飛ばす曲'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error('NG:', e.message); process.exit(1); });
