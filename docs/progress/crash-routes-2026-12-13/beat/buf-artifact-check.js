#!/usr/bin/env node
// buf 区画(描画のプロセスの partition_alloc/partitions/buffer)の増えが、計測の道具(通信の記録)の見かけかを確かめる
//   node docs/progress/crash-routes-2026-12-13/beat/buf-artifact-check.js [--n 30]
// Playwright を使わず Chromium を直接動かし(CDP をじかに話す)、小さなページで「曲の mp3 を取る → 丸ごと解く → 捨てる」を n 曲くり返す
// (曲えらびの試聴と同じ仕事)。通信の記録(Network.enable)を「入れない」「入れる」で buf を比べる
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const args = process.argv.slice(2);
const N = Number(args[args.indexOf('--n') + 1] || 30) || 30;
const songs = fs.readdirSync(path.join(ROOT, 'monster-hero/audio')).filter((f) => /^bgm-.*\.mp3$/.test(f)).slice(0, 60);
const PORT = 8000 + Math.floor(Math.random() * 900);
const html = `<!doctype html><meta charset="utf-8"><body><script>
window.run = async (list) => { const ctx = new AudioContext(); for (const f of list) { const r = await fetch('/monster-hero/audio/' + f, { cache: 'force-cache' }); const b = await r.arrayBuffer(); try { await ctx.decodeAudioData(b); } catch (e) {} } await ctx.close(); return list.length; };
</script>`;
const server = http.createServer((req, res) => { const u = decodeURIComponent(req.url.split('?')[0]); if (u === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); res.end(html); return; } const f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'max-age=3600' }); fs.createReadStream(f).pipe(res); });

const once = (withNetwork) => new Promise((resolve, reject) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-buf-'));
  const ch = spawn('/opt/pw-browsers/chromium', ['--headless=new', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let buf = ''; ch.stderr.on('data', async (d) => {
    buf += d; const m = buf.match(/DevTools listening on (ws:\/\/\S+)/); if (!m || ch.started) return; ch.started = true;
    const ws = new WebSocket(m[1]); let id = 0; const wait = new Map(); const ev = [];
    ws.onmessage = (e) => { const x = JSON.parse(e.data); if (x.id && wait.has(x.id)) { const [ok, ng] = wait.get(x.id); wait.delete(x.id); x.error ? ng(new Error(x.error.message)) : ok(x.result); } else if (x.method === 'Tracing.dataCollected') ev.push(...x.params.value); else if (x.method === 'Tracing.tracingComplete') ev.done && ev.done(); };
    const send = (method, params = {}, sessionId) => new Promise((ok, ng) => { const i = ++id; wait.set(i, [ok, ng]); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
    await new Promise((r) => { ws.onopen = r; });
    try {
      const { targetId } = await send('Target.createTarget', { url: `http://localhost:${PORT}/` });
      const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
      if (withNetwork) await send('Network.enable', {}, sessionId);
      await new Promise((r) => setTimeout(r, 1500));
      const dump = async () => {
        await send('HeapProfiler.collectGarbage', {}, sessionId); await new Promise((r) => setTimeout(r, 500)); await send('HeapProfiler.collectGarbage', {}, sessionId);
        ev.length = 0; const done = new Promise((r) => { ev.done = r; });
        await send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
        await send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => {});
        await send('Tracing.end'); await done;
        const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name') names[e.pid] = e.args.name;
        let b = 0, pf = 0; const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0;
        for (const e of ev) { const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !/Renderer/.test(String(names[e.pid]))) continue; const a = d.allocators || {}; if (a['partition_alloc/partitions/buffer']) b += hex(a['partition_alloc/partitions/buffer'].attrs.size.value); if (d.process_totals) pf += hex(d.process_totals.private_footprint_bytes || 0); }
        return { buf: Math.round(b / 1048576), pf: Math.round(pf / 1048576) };
      };
      const r0 = await dump();
      const list = Array.from({ length: N }, (_, i) => songs[i % songs.length]);
      await send('Runtime.evaluate', { expression: `run(${JSON.stringify(list)})`, awaitPromise: true }, sessionId);
      const r1 = await dump();
      ws.close(); ch.kill(); resolve({ withNetwork, r0, r1 });
    } catch (e) { ch.kill(); reject(e); }
  });
});

(async () => {
  await new Promise((r) => server.listen(PORT, r));
  for (const w of [false, true]) { const r = await once(w); console.log(`通信の記録 ${w ? 'あり' : 'なし'}: 曲を ${N} 回 取る→解く→捨てる / buf ${r.r0.buf}→${r.r1.buf}MB / 描画の実メモリ ${r.r0.pf}→${r.r1.pf}MB`); }
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
