#!/usr/bin/env node
// 見本の動画に付ける音を、ゲームに今ある効果音(Audio_.fgSe / Audio_.se)から録る。新しい音は作らない。2026-12-22 オイワイくん
//   node tools/ui/reward-fx-sound.js <出すフォルダ>   → gift.webm・level.webm・special.webm(コマの時計と同じ 0 秒から)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const serveRev = require('../browser/serve-rev');
const out = path.resolve(process.argv[2]);
// [何ミリ秒, 音の名前]
const CUES = {
  gift: [[250, 'tap'], [330, 'levelUp']], buy: [[250, 'tap'], [330, 'trainingReward']],
  level: [[730, 'levelUp']], bond: [[730, 'levelUp']],
  first: [[500, 'guard'], [1340, 'crit'], [1500, 'rankFanfareGrand']], disc: [[800, 'guard'], [1640, 'crit'], [1800, 'rankFanfareGrand']],
  train: [], ally: [],
};
const LEN = { gift: 5200, buy: 3200, level: 3400, bond: 3200, first: 5200, disc: 5000, train: 3300, ally: 3000 };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
(async () => {
  const rev = serveRev.make(ROOT, 'origin/main');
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
  await s.page.addInitScript(() => { const c = AudioNode.prototype.connect; window.__tap = [];
    AudioNode.prototype.connect = function (to, ...r) { if (to === this.context.destination && this.context instanceof AudioContext) { let d = window.__tap.find((x) => x.context === this.context); if (!d) { d = this.context.createMediaStreamDestination(); window.__tap.push(d); } c.call(this, d); } return c.call(this, to, ...r); }; });
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    await s.page.mouse.click(5, 420); await s.wait(500);
    await s.page.evaluate(() => { const b = Audio_.fgSe || Audio_.se; b.tap(); }); await s.wait(1500);
    for (const id of Object.keys(CUES)) {
      const b64 = await s.page.evaluate(async ([cues, len]) => {
        try { if (Audio_.stop) Audio_.stop(); } catch (e) { /* 曲が無ければそのまま */ }
        const tr = window.__tap.flatMap((d) => d.stream.getAudioTracks()); if (!tr.length) return '';
        const mix = new AudioContext(), to = mix.createMediaStreamDestination(); window.__tap.forEach((d) => mix.createMediaStreamSource(d.stream).connect(to));
        const rec = new MediaRecorder(to.stream), parts = []; rec.ondataavailable = (e) => parts.push(e.data);
        const end = new Promise((r) => { rec.onstop = r; }); rec.start();
        const names = []; cues.forEach(([t, n]) => setTimeout(() => { const f = (Audio_.fgSe && Audio_.fgSe[n]) || Audio_.se[n]; names.push(typeof f); f(); }, t));
        await new Promise((r) => setTimeout(r, len)); rec.stop(); await end;
        const u = new Uint8Array(await new Blob(parts).arrayBuffer()); let x = ''; for (let i = 0; i < u.length; i += 8192) x += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(x);
      }, [CUES[id], LEN[id]]);
      fs.writeFileSync(path.join(out, `${id}.webm`), Buffer.from(b64, 'base64')); console.log(id, b64.length); await s.wait(1200);
    }
  } finally { await s.close(); server.close(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
