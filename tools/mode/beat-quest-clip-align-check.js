#!/usr/bin/env node
// ビートクエストの「使う所だけの音」が、曲の正しい時刻に置かれるかを、曲を丸ごと広げた波形と突き合わせて確かめる(r1223-853)。
//   node tools/mode/beat-quest-clip-align-check.js [--songs a,b] [--webkit]
// あわせて、広げている最中にほかの音が捨てられても、曲を丸ごと取り直さない事
// くじに入る全曲を1か所ずつ。ずれ 2ms 以内・波形が合う(相関 0.95 以上)。--webkit … iPhone に近いブラウザ(外の網を切った囲いの中・Service Worker は止める)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), pw = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), WK = A.includes('--webkit'), ONLY = A.includes('--songs') ? A[A.indexOf('--songs') + 1].split(',') : null;
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.png': 'image/png' };
(async () => {
  const whole = []; // 範囲を指定せずに(=曲を丸ごと)取られた mp3
  const srv = http.createServer((q, r) => {
    if (/\/audio\/bgm-[^/]+\.mp3/.test(q.url) && !q.headers.range) whole.push(q.url);
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const size = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = m ? Number(m[1]) : 0, e = m && m[2] ? Number(m[2]) : size - 1;
    r.writeHead(m ? 206 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-length': e - a + 1, ...(m ? { 'content-range': `bytes ${a}-${e}/${size}` } : {}) }); fs.createReadStream(f, { start: a, end: e }).pipe(r);
  }); await new Promise((ok) => srv.listen(0, ok));
  const br = WK ? await pw.webkit.launch() : await pw.chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--autoplay-policy=no-user-gesture-required'] });
  const page = await (await br.newContext({ serviceWorkers: 'block' })).newPage();
  if (WK) await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.addInitScript(() => { window.__mhBeatQuestFull = true; const d = BaseAudioContext.prototype.decodeAudioData; window.__last = []; BaseAudioContext.prototype.decodeAudioData = function (x, ok, ng) { return d.call(this, x, (b) => { window.__last.push(b); if (ok) ok(b); }, ng); }; });
  await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => typeof Audio_ === 'object' && typeof BEAT_QUEST_SONG_POOL !== 'undefined', null, { timeout: 60000 });
  const ids = ONLY || await page.evaluate(() => [...BEAT_QUEST_SONG_POOL]); let ng = 0;
  for (const id of ids) {
    const r = await page.evaluate(async (songId) => {
      const k = Math.floor(BEAT_QUEST_SONG_BEATS[songId].s.length / 2), c = beatQuestClipOf(songId, k); Audio_.keepQuestClips([]); window.__last.length = 0;
      const ok = await Audio_.prepareQuestClip(c); if (!ok) return { ok: false, n: window.__last.length };
      const clip = window.__last[window.__last.length - 1], start = Audio_.questClipStart(c.id), ctx = new OfflineAudioContext(2, 44100, clip.sampleRate);
      const full = await new Promise(async (res, rej) => ctx.decodeAudioData(await (await fetch(c.url)).arrayBuffer(), res, rej)), sr = clip.sampleRate;
      // 音の大きい1秒で突き合わせる(±60ms)
      const a = clip.getChannelData(0), b = full.getChannelData(0), at = Math.round(sr * 3), n = Math.round(sr * 0.8); let best = -2, lag = 0; const R = Math.round(sr * 0.06), base = Math.round(start * sr) + at;
      let ea = 0; for (let i = 0; i < n; i++) ea += a[at + i] ** 2;
      const corr = (L, st) => { let t = 0, e = 0; for (let i = 0; i < n; i += st) { const v = b[base + L + i] || 0; t += v * a[at + i]; e += v * v; } return t / Math.sqrt(e * ea / st || 1); };
      for (let L = -R; L <= R; L += 1) { const v = corr(L, 7); if (v > best) { best = v; lag = L; } }
      return { ok: true, start, ms: lag / sr * 1000, corr: corr(lag, 1), rate: sr, rms: Math.sqrt(ea / n) };
    }, id);
    const good = r.ok && Math.abs(r.ms) <= 2 && r.corr >= 0.95; if (!good) ng++;
    console.log(`${good ? 'OK' : 'NG'} ${id} ${r.ok ? `ずれ ${r.ms.toFixed(2)}ms・波形の合い ${r.corr.toFixed(3)}` : `読めなかった(広げた音 ${r.n})`}`);
  }
  // 演奏へ持っていく音を広げている最中に、裏で読んでいた次の1つが読み終わって、ほかの音が捨てられても、曲を丸ごと取り直さない(ミハリ30の指摘・2026-12-26)
  if (!ONLY) {
    whole.length = 0; let bad = 0, n = 0;
    for (const id of ids.slice(0, 4)) for (const wait of [0, 4, 12, 30]) { n++; const r = await page.evaluate(async ([songId, ms]) => {
      const c = beatQuestClipOf(songId, 0); Audio_.dropQuestParts(); await Audio_.prepareQuestClip(c, { fetchOnly: true }); // 縮めたままの形は届いている(覚えている別の曲)
      const p = Audio_.startRhythmTrack(beatQuestSongTrack(songId).bgmTrackId, 0, { autoStart: false, chunked: true, clip: c, atMs: 0 }); if (ms) await new Promise((ok) => setTimeout(ok, ms)); else await null; Audio_.keepQuestClips(['ほかの1つ']);
      const a = await p, info = a && a.info ? a.info() : null; if (a) a.stop(); return { on: !!a, info };
    }, [id, wait]); if (!r.on) bad++; }
    const good = !bad && !whole.length; if (!good) ng++; console.log(`${good ? 'OK' : 'NG'} 広げている最中にほかの音が捨てられても、使う所だけで鳴る(${n}回・鳴らなかった ${bad}・曲を丸ごと取った ${whole.length})`);
  }
  await br.close(); srv.close(); console.log(ng ? `NG ${ng}件` : `すべて OK(${ids.length}曲)`); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
