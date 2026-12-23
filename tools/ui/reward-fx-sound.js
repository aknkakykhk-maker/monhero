#!/usr/bin/env node
// 見本の動画に付ける音を、ゲームの口(rewardFxSe)から録る。skip = 0.6秒でとばした時 / close = 2.5秒で閉じた時。2026-12-22 オイワイくん
//   node tools/ui/reward-fx-sound.js <出すフォルダ>   → gift.webm・level.webm・first.webm など(コマの時計と同じ 0 秒から)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const serveRev = require('../browser/serve-rev');
const out = path.resolve(process.argv[2]);
// [何ミリ秒, 音の種類(44-reward-fx.jsx の REWARD_FX_SE)か 'tap', 何ミリ秒目から, 何ミリ秒で止めるか]
const CUES = {
  gift: [[250, 'tap'], [330, 'gift']], buy: [[250, 'tap'], [330, 'buy']], regist: [[330, 'regist']], small: [[330, 'small']],
  level: [[250, 'happy']], bond: [[250, 'happy']],
  first: [[0, 'special']], skip: [[0, 'special', 0, 600], [600, 'special', 1360]], close: [[0, 'special', 0, 2500]],
};
const LEN = { gift: 5200, buy: 3200, regist: 2600, small: 2200, level: 3400, bond: 3200, first: 5200, skip: 4600, close: 3600 };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
(async () => {
  const rev = process.env.REV ? serveRev.make(ROOT, process.env.REV) : null; // 手元の版(先に node tools/build.js)
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT + path.sep)) { r.writeHead(404); r.end(); return; }
    if (serveRev.serve(rev, ROOT, f, r, MIME[path.extname(f)])) return;
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port; fs.mkdirSync(out, { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: require('playwright'), pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => 0.5, persona: 'reward-snd', report });
  // 音の部品だけは、手元の同じ版(tools/node_modules/tone)を渡す(ほかの外への通信は止めたまま)
  await s.context.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(ROOT, 'tools/node_modules/tone/build/Tone.js')) }));
  await s.page.addInitScript(() => { localStorage.setItem('mh_home_refresh_preview_proto', '1'); const c = AudioNode.prototype.connect; window.__tap = [];
    AudioNode.prototype.connect = function (to, ...r) { if (to === this.context.destination && this.context instanceof AudioContext) { let d = window.__tap.find((x) => x.context === this.context); if (!d) { d = this.context.createMediaStreamDestination(); window.__tap.push(d); } c.call(this, d); } return c.call(this, to, ...r); }; });
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    await s.page.mouse.click(5, 420); await s.wait(500);
    await s.page.evaluate(() => { const b = Audio_.fgSe || Audio_.se; b.tap(); Object.keys(REWARD_FX_SE).forEach((k) => Audio_.preloadSE(REWARD_FX_SE[k])); }); await s.wait(1500);
    for (const id of Object.keys(CUES)) {
      const b64 = await s.page.evaluate(async ([cues, len]) => {
        try { if (Audio_.stop) Audio_.stop(); } catch (e) { /* 曲が無ければそのまま */ }
        const tr = window.__tap.flatMap((d) => d.stream.getAudioTracks()); if (!tr.length) return '';
        const mix = new AudioContext(), to = mix.createMediaStreamDestination(); window.__tap.forEach((d) => mix.createMediaStreamSource(d.stream).connect(to));
        const rec = new MediaRecorder(to.stream), parts = []; rec.ondataavailable = (e) => parts.push(e.data);
        const end = new Promise((r) => { rec.onstop = r; }); rec.start();
        cues.forEach(([t, n, from, until]) => setTimeout(() => { if (n === 'tap') { (Audio_.fgSe || Audio_.se).tap(); return; } const stop = rewardFxSe(n, from || 0, !!from); if (until) setTimeout(() => stop(from === 0 && until < 1360 ? 0.05 : 0.2), until - t); }, t));
        await new Promise((r) => setTimeout(r, len)); rec.stop(); await end;
        const u = new Uint8Array(await new Blob(parts).arrayBuffer()); let x = ''; for (let i = 0; i < u.length; i += 8192) x += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(x);
      }, [CUES[id], LEN[id]]);
      fs.writeFileSync(path.join(out, `${id}.webm`), Buffer.from(b64, 'base64')); console.log(id, b64.length); await s.wait(1200);
    }
  } finally { await s.close(); server.close(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
