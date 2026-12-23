#!/usr/bin/env node
// もらう演出の、絵の動き出しと音の始まりの差、円盤が着く・割れる瞬間と音の山の差を測る。2026-12-22 オイワイくん
//   node tools/ui/reward-fx-sync.js [くり返す回数]   先に node tools/build.js。ほかの重い物は同時に走らせない
//   前 = 今すぐ鳴らす口(now)を外した時 / 後 = 今の作り。差はミリ秒で、+ は音が遅い
// 音は場面の始まり(0ミリ秒)に合わせて作ってあり、山の時刻はファイルの中に入っている。なので始まりがそろえば山もそろう。
// 絵の時刻は動き(CSS)の始まり + 決めた遅れ。音の始まりは、出口の波形と音のファイルの波形を重ねて出す。
// 山そのものは、直前が静かで見分けられる「特別」だけで見る(札とLvアップの音は頭から鳴りっぱなしなので、波形からは決められない)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const N = Number(process.argv[2]) || 3, HZ = 8000, STEP = 8; // 1ミリ秒 = 8点
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
// [名前, 音, 絵の山(どの動き・始まりから何ミリ秒), 音のファイルの中で山を探す範囲(ミリ秒)]
const CASES = [
  ...['gift', 'buy', 'regist', 'small'].map((k) => ({ id: k, se: k, el: '.rwf-slab', at: 0 })),
  { id: 'happy', se: 'happy', el: '.rwf.happy .rwf-disc', at: 0 },
  { id: 'special 着地', se: 'special', el: '.rwf.special .stage', at: 520, look: [380, 700] },
  { id: 'special 割れる', se: 'special', el: '.rwf.special .stage', at: 1360, look: [1220, 1560] },
  { id: 'special とばす', se: 'special', skip: 600, at: 0, look: [1220, 1560] },
];
// 1ミリ秒ごとの大きさ
const envelope = (pcm) => { const out = new Float64Array(Math.floor(pcm.length / STEP)); for (let i = 0; i < out.length; i += 1) { let v = 0; for (let j = 0; j < STEP; j += 1) v += pcm[i * STEP + j] ** 2; out[i] = Math.sqrt(v / STEP); } return out; };
const fileEnvelope = (se) => { const b = execFileSync('ffmpeg', ['-v', 'error', '-i', path.join(ROOT, `monster-hero/audio/se-rw-${se}.mp3`), '-ac', '1', '-ar', String(HZ), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 }); return envelope(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))); };
// 山 = その範囲で、20ミリ秒ぶんの大きさがいちばん大きく増える時刻
const rise = (env, [a, b]) => { const sum = (i) => { let v = 0; for (let j = 0; j < 20; j += 1) v += env[i + j] || 0; return v; }; let best = a, top = -1; for (let i = Math.max(20, a); i < b; i += 1) { const d = sum(i) - sum(i - 20); if (d > top) { top = d; best = i; } } return best; };
// 録った波形の中で、ファイルの波形がいちばんよく重なる始まり(ミリ秒)。from … ファイルの何ミリ秒目から鳴らしたか
const align = (rec, file, from, len) => { let best = 0, top = -Infinity; for (let s = -50; s < 400; s += 1) { let xy = 0, xx = 0, yy = 0; for (let i = 0; i < len; i += 1) { const x = rec[s + i] || 0, y = file[from + i] || 0; xy += x * y; xx += x * x; yy += y * y; } const c = xy / Math.sqrt(xx * yy + 1e-12); if (c > top) { top = c; best = s; } } return { at: best, fit: top }; };
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const port = server.address().port, out = path.join(ROOT, 'tools/out/reward-fx-sync'); fs.mkdirSync(out, { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: require('playwright'), pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => 0.5, persona: 'reward-sync', report });
  await s.context.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(ROOT, 'tools/node_modules/tone/build/Tone.js')) }));
  // 出口へ行く音を、時計つきで控える
  await s.page.addInitScript(() => { localStorage.setItem('mh_home_refresh_preview_proto', '1'); const c = AudioNode.prototype.connect; window.__taps = new Map();
    AudioNode.prototype.connect = function (to, ...r) { const ctx = this.context; if (to === ctx.destination && ctx instanceof AudioContext) { let p = window.__taps.get(ctx); if (!p) { p = ctx.createScriptProcessor(256, 1, 1); p.rows = []; p.onaudioprocess = (e) => { if (p.on) p.rows.push([e.playbackTime, Array.from(e.inputBuffer.getChannelData(0))]); }; window.__taps.set(ctx, p); c.call(p, ctx.destination); } c.call(this, p); } return c.call(this, to, ...r); }; });
  const files = {}; for (const k of new Set(CASES.map((x) => x.se))) files[k] = fileEnvelope(k);
  const result = {};
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    await s.page.mouse.click(5, 420); await s.wait(500);
    await s.page.evaluate(() => { (Audio_.fgSe || Audio_.se).tap(); Audio_.stopBGM && Audio_.stopBGM(); const f = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (src, o) => f(src, window.__old ? { ...o, now: false } : o); ['gift', 'buy', 'regist', 'small', 'happy', 'special'].forEach((k) => rewardFxWarm(k)); }); await s.wait(2500);
    for (let n = 0; n < N; n += 1) for (const old of [true, false]) for (const c of CASES) {
      if (c.id === 'special 着地') continue; // 「割れる」と同じ1回から読む
      const got = await s.page.evaluate(async ([k, isOld]) => {
        window.__old = isOld; const wait = (ms) => new Promise((r) => setTimeout(r, ms)); const taps = [...window.__taps.entries()];
        taps.forEach(([, p]) => { p.rows = []; p.on = true; }); await wait(200);
        let drop = () => {};
        if (k.se === 'happy') growthFxBreederLevel(17, 18, '測り');
        else if (k.se === 'special') { const el = document.createElement('div'); document.body.appendChild(el); const root = ReactDOM.createRoot(el); drop = () => { root.unmount(); el.remove(); }; root.render(React.createElement(RewardFxSpecial, { small: '測り', big: '初クリア', art: null, onClose: () => {} })); }
        else rewardFxCard({ title: '測り', se: k.se, rows: [{ name: 'ダイヤ', amount: '×1' }] });
        let base = 0; const q = k.el || '.rwf.special .stage'; for (let i = 0; i < 400 && !base; i += 1) { const el = document.querySelector(q), a = el && el.getAnimations().find((x) => x.startTime != null); if (a) base = a.startTime; else await wait(5); }
        if (k.skip) { await wait(k.skip); base = performance.now(); document.querySelector('.rwf.special').click(); }
        await wait(2300);
        const clocks = taps.map(([ctx]) => ({ ctx: ctx.currentTime, perf: performance.now(), rate: ctx.sampleRate }));
        taps.forEach(([, p]) => { p.on = false; });
        drop(); const h = document.querySelector('.rwf.happy,.rwf.small .rwf-slab'); if (h) h.click(); await wait(700);
        // いちばん大きく鳴った出口を使う。返すのは、絵の始まりからの1ミリ秒ごとの大きさ
        let best = null; taps.forEach(([, p], i) => { const { ctx, perf, rate } = clocks[i], env = new Array(2400).fill(0), cnt = new Array(2400).fill(0); let sum = 0;
          p.rows.forEach(([t, d]) => d.forEach((v, j) => { const m = Math.floor((t + j / rate - 256 / rate - ctx) * 1000 + perf - base) + 50; if (m >= 0 && m < 2400) { env[m] += v * v; cnt[m] += 1; sum += v * v; } })); if (!best || sum > best.sum) best = { sum, env: env.map((v, m) => Math.sqrt(v / Math.max(1, cnt[m]))) }; });
        return best && best.env;
      }, [c, old]);
      const rec = {}; got.forEach((v, i) => { rec[i - 50] = v; });
      const file = files[c.se], from = c.skip ? 1360 : 0, a = align(rec, file, from, c.skip ? 900 : c.se === 'special' ? 1800 : 850);
      for (const x of c.id === 'special 割れる' ? CASES.filter((y) => /着地|割れる/.test(y.id)) : [c]) { const r = result[x.id] = result[x.id] || { old: [], now: [], fit: [] }; r[old ? 'old' : 'now'].push(a.at + (x.look ? rise(file, x.look) - from : 0) - x.at); r.fit.push(a.fit); }
    }
  } finally { await s.close(); server.close(); }
  let bad = 0; for (const c of CASES) { const r = result[c.id], mid = (l) => l.slice().sort((x, y) => x - y)[Math.floor(l.length / 2)]; const ok = Math.abs(mid(r.now)) <= 50; if (!ok) bad += 1; console.log(`${ok ? 'OK' : '50超え'} ${c.id}: 前 ${mid(r.old)} (${r.old}) → 後 ${mid(r.now)} (${r.now})  ${c.look ? `音の山 ${rise(files[c.se], c.look)} / 絵 ${c.skip ? '押した瞬間' : c.at}` : '始まりの差'} / 重なり ${Math.min(...r.fit).toFixed(2)}`); }
  process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
