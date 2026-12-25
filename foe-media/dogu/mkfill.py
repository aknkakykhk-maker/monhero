S='__S__/'
s=open('/home/user/monhero/tools/mode/beat-quest-fx-foe-sheet.js').read()
i=s.index("await page.goto(")
inj=r'''await page.route(/game-system\.compiled\.js/, (r) => { let t = fs.readFileSync(path.join(ROOT, 'monster-hero/game-system.compiled.js'), 'utf8'); const n0 = t.length; t = t.replace(/\bv\(x, y, u, v, al\) \{/, (m) => m + ' if (window.__fill) window.__fill(map, A, W, H, x, y, u, v);'); { const q = t.indexOf('window.__fill('), e = t.indexOf('begin() {', q); t = t.slice(0, e + 9) + ' if (window.__fillB) window.__fillB();' + t.slice(e + 9); } if (t.length - n0 < 80) console.log('差し込めない', t.length - n0); r.fulfill({ status: 200, contentType: 'text/javascript; charset=utf-8', body: t }); });
await page.addInitScript(() => { const V = [], D = window.__fr = []; let cur = null; window.__fillB = () => { cur = { t: performance.now(), k: {} }; D.push(cur); };
  const clip = (P, a, lim, s) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], dp = s * (p[a] - lim), dq = s * (q[a] - lim); if (dp >= 0) o.push(p); if ((dp >= 0) !== (dq >= 0)) { const f = dp / (dp - dq); o.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f]); } } return o; };
  window.__fill = (map, A, W, H, x, y, u, v) => { V.push([x, y, u, v]); if (V.length < 3) return; const T = V.splice(0, 3); if (!cur) return; let P = T.map((p) => [p[0], p[1]]); for (const [a, l, s] of [[0, 0, 1], [0, W, -1], [1, 0, 1], [1, H, -1]]) P = clip(P, a, l, s); let S = 0; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; S += p[0] * q[1] - q[0] * p[1]; } S = Math.abs(S) / 2 / (W * H); if (!S) return;
    const X = (T[0][2] + T[1][2] + T[2][2]) / 3 * A, Y = (T[0][3] + T[1][3] + T[2][3]) / 3 * A; let k = '?'; for (const [n, r] of map) if (X >= r.x && X <= r.x + r.w && Y >= r.y && Y <= r.y + r.h) { k = n; break; } const o = cur.k[k] = cur.k[k] || [0, 0]; o[0] += S; o[1]++; }; }); '''
s=s[:i]+inj+s[i:]
j=s.index("await page.clock.resume(); continue;")
s=s[:j]+"{ const F = await page.evaluate(() => window.__fr), hit = hitF; fs.writeFileSync(path.join(OUT, 'fill.json'), JSON.stringify({ hit, F })); } "+s[j:]
s=s.replace("path.join(__dirname, '../..')","'/home/user/monhero'").replace("path.resolve(__dirname, '../..')","'/home/user/monhero'")
open('/home/user/monhero/tools/mode/_fill.js','w').write(s)
