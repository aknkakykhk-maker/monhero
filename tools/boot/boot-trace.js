#!/usr/bin/env node
// 起動で CPU をどこに使っているかを、ファイルごとに分けて出す道具(2026-12-12 r1211-031 続き・開発部クラフト)。
//   node tools/boot/boot-trace.js [--cpu 6] [--warm 3] [--profile]   … 同じ端末で開き直し、最後の回のトレースから、スクリプトごとの「解析・コンパイル」「実行」の時間(ms)を出す
//   --profile: 関数ごとに使った時間の上位も出す
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : Number(args[i + 1]); };
const CPU = opt('cpu', 6), WARM = opt('warm', 3), PROFILE = args.includes('--profile');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]); const f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': /\.(html|json)$|sw\.js$/.test(rel) ? 'no-cache' : 'max-age=600' }); fs.createReadStream(f).pipe(r); });
(async () => {
  const { chromium } = require('playwright');
  await new Promise((r) => server.listen(8999, r));
  const dir = fs.mkdtempSync(path.join(ROOT, 'tools/out/trace-profile-'));
  const url = 'http://localhost:8999/monster-hero/index.html';
  let summary = null;
  for (let i = 0; i <= WARM; i++) {
    const ctx = await chromium.launchPersistentContext(dir, { executablePath: '/opt/pw-browsers/chromium', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    await ctx.addInitScript(() => { if (!localStorage.getItem('mh_breeder_name')) { const p = (k, v) => localStorage.setItem(k, JSON.stringify(v)); p('mh_breeder_name', '検査'); p('mh_onboarded', true); p('mh_tutorial_seen_v1', true); p('mh_masu_migrated', true); p('mh_first_battle_done_v1', true); } });
    const page = ctx.pages()[0] || await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const last = i === WARM;
    const events = [];
    if (last && PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 200 }); await cdp.send('Profiler.start'); }
    if (last) { cdp.on('Tracing.dataCollected', (d) => events.push(...d.value)); await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,disabled-by-default-devtools.timeline', transferMode: 'ReportEvents' }); }
    const t0 = Date.now();
    await page.goto(url, { waitUntil: 'commit' });
    await page.getByRole('button', { name: /画面をタップ|TAP TO START/ }).waitFor({ timeout: 240000 }).catch(() => {});
    const total = Date.now() - t0;
    if (last) {
      const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r)); await cdp.send('Tracing.end'); await done;
      if (PROFILE) {
        // 関数ごとの自分の時間(ms)。上位を出す
        const { profile } = await cdp.send('Profiler.stop');
        const self = new Map(); const dt = new Map();
        profile.timeDeltas.forEach((d, i) => { const id = profile.samples[i]; dt.set(id, (dt.get(id) || 0) + d); });
        for (const n of profile.nodes) { const c = n.callFrame; const k = `${c.functionName || '(無名)'} ${c.url.replace(/^.*\/monster-hero\//, '').replace(/\?.*$/, '')}:${c.lineNumber + 1}`; self.set(k, (self.get(k) || 0) + (dt.get(n.id) || 0) / 1000); }
        // --callers 名前: その関数まで呼び出しをさかのぼった道筋(時間の多い順)
        const ci = args.indexOf('--callers');
        if (ci >= 0) {
          const want = args[ci + 1]; const byId = new Map(profile.nodes.map((n) => [n.id, n])); const parent = new Map();
          for (const n of profile.nodes) for (const c of n.children || []) parent.set(c, n.id);
          const total = (n) => (dt.get(n.id) || 0) + (n.children || []).reduce((a, c) => a + total(byId.get(c)), 0);
          const paths = new Map();
          for (const n of profile.nodes) if (n.callFrame.functionName === want) {
            const chain = []; let p = parent.get(n.id);
            while (p != null && chain.length < 8) { const pn = byId.get(p); const c = pn.callFrame; if (c.functionName || c.url) chain.push(`${c.functionName || '(無名)'}@${c.url.replace(/^.*\/monster-hero\//, '').replace(/\?.*$/, '')}:${c.lineNumber + 1}`); p = parent.get(p); }
            const k = chain.join(' ← '); paths.set(k, (paths.get(k) || 0) + total(n) / 1000);
          }
          console.log(`${want} の呼び出し元(上位):`); for (const [k, v] of [...paths].sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`  ${Math.round(v)}ms ${k}`);
        }
        console.log('関数ごとの自分の時間(上位):'); for (const [k, v] of [...self].sort((a, b) => b[1] - a[1]).slice(0, 18)) console.log(`  ${Math.round(v)}ms ${k}`);
      }
      const by = {};
      const add = (u, k, d) => { const n = (u || '(その他)').replace(/^.*\/monster-hero\//, '').replace(/\?.*$/, ''); by[n] = by[n] || { parse: 0, run: 0 }; by[n][k] += d / 1000; };
      for (const e of events) {
        if (e.ph !== 'X' || !e.dur) continue;
        if (e.name === 'v8.compile' || e.name === 'V8.CompileCode' || e.name === 'v8.parseOnBackground' || e.name === 'V8.ScriptCompiler') add(e.args && e.args.data && e.args.data.url, 'parse', e.dur);
        else if (e.name === 'EvaluateScript') add(e.args && e.args.data && e.args.data.url, 'run', e.dur);
        else if (e.name === 'v8.produceCache' || e.name === 'v8.produceModuleCache') add(e.args && e.args.data && e.args.data.url, 'parse', e.dur);
      }
      summary = { total, rows: Object.entries(by).sort((a, b) => (b[1].parse + b[1].run) - (a[1].parse + a[1].run)).slice(0, 12) };
    }
    await ctx.close();
  }
  fs.rmSync(dir, { recursive: true, force: true }); server.close();
  console.log(`CPU ${CPU}倍遅く・同じ端末で ${WARM + 1} 回目の起動: タイトルまで ${summary.total}ms`);
  console.log('| ファイル | 解析・コンパイル(ms) | 実行(ms・解析を含むことがある) |\n| --- | --- | --- |');
  for (const [n, v] of summary.rows) console.log(`| ${n} | ${Math.round(v.parse)} | ${Math.round(v.run)} |`);
})().catch((e) => { console.error(e); process.exit(1); });
