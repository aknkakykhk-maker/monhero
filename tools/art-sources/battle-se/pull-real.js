// 絵の側の技のファイルを、本物の画面(部品の枝をビルドした物)に読ませて、出来上がりの瞬間を取り出す → moves-marks.json(pull-moves.py の代わり。計算で作る行・共通の道具箱で作る行も読める)
//   node pull-real.js <部品の枝の作業場> <枝:種類,種類> …   例: node pull-real.js ../bout origin/claude/monsuc-boutfx-waza-mi:kenshi,kyubi
//   時刻は ×1 の時の本当の ms(当たりを 0): time のある技はその表で直し、無い技は 当たりより後に 止め×0.9 を足す(56-monsuc-boutfx-show.jsx の inv と同じ)
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process'), R = path.resolve(process.argv[2]), lib = require(R + '/tools/battle/lib/tactics-battle-page'), git = (...a) => execFileSync('git', a, { cwd: R, encoding: 'utf8', maxBuffer: 1e8 });
(async () => {
  const P = 9990 + process.pid % 9, out = path.join(__dirname, 'moves-marks.json'), M = JSON.parse(fs.readFileSync(out)); await lib.serve(R, P); const br = await lib.loadPlaywright().chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await Promise.all(process.argv.slice(3).map(async (a) => {
    const [ref, f] = a.split(':'), fams = f.split(','), pg = await br.newPage(); pg.on('pageerror', (e) => console.log('ERR', ref, String(e).slice(0, 200)));
    await pg.route(/supabase\.co|googleapis/, (r) => r.abort()); await pg.route(/data\/bout-moves\/(\w+)\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: git('show', `${ref}:monster-hero/data/bout-moves/${r.request().url().match(/bout-moves\/(\w+)\.js/)[1]}.js`) }));
    await pg.goto(`http://localhost:${P}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await pg.waitForFunction(() => typeof msxFxLoadMoves === 'function' && typeof MSX_FX_FAMILY === 'object', null, { timeout: 60000 });
    const got = await pg.evaluate(async (fams) => { const o = {}; for (const f of fams) { const sp = Object.keys(MSX_FX_FAMILY).find((k) => MSX_FX_FAMILY[k] === f); await msxFxLoadMoves(sp); for (const [n, r] of Object.entries(MSX_FX_MOVES[f] || {})) { if (!r || typeof r !== 'object' || !r.k) continue;
      const st = r.stop != null ? r.stop : 90, T = r.time, iv = (m) => { if (!T || !m) return Math.round(m <= 0 ? m : m + st * 0.9); let i = 0; while (i < T.length - 2 && m >= T[i + 1][0]) i++; const [a, x] = T[i], [b, y] = T[i + 1]; return Math.round(x + (m - a) * (y - x) / (b - a)); };
      o[`${f}/${n}`] = { sp: f, len: r.len, stop: st, multi: (r.m && r.m.length ? r.m : [0]).map(iv), marks: Object.fromEntries(Object.entries(r.marks || {}).map(([k, v]) => [k, Array.isArray(v) ? v.map(iv) : iv(v)])), ...(T ? { timed: true } : {}) }; } } return o; }, fams);
    const txt = fams.map((x) => git('show', `${ref}:monster-hero/data/bout-moves/${x}.js`)).join('\n'); let n = 0, chg = [];
    for (const [k, v] of Object.entries(got)) { const t = k.split('/')[1], w = txt.split('\n').find((l) => l.trim().startsWith('// ' + t + ':')); ['hit', 'mid', 'last', 'multi'].forEach((x) => delete v.marks[x]); const p = M[k]; n++; M[k] = { sp: v.sp, what: w ? w.trim().slice(3) : (p && p.what) || '', len: v.len, stop: v.stop, multi: v.multi, marks: v.marks, ...(v.timed ? { timed: true } : {}) }; const d = !p || JSON.stringify([p.multi, p.marks]) !== JSON.stringify([v.multi, v.marks]); const names = !p || Object.keys(p.marks).sort().join() !== Object.keys(v.marks).sort().join() || p.multi.length !== v.multi.length; if (d) chg.push((names ? '★' : '') + k); }
    console.log(ref.split('/').pop(), n, '技 / 時刻が変わった(★ = 瞬間の名前か回数も):', chg.join(' '));
  }));
  fs.writeFileSync(out, JSON.stringify(M, null, 1)); await br.close(); process.exit(0);
})().catch((e) => { console.log('ERR', e.stack.slice(0, 600)); process.exit(1); });
