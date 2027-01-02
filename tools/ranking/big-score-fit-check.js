#!/usr/bin/env node
// 桁の多い点(4.31e21・1e30)が、点を出す画面で読めるか(2026-12-26 r1226-089)。
//   ランキングの一覧・編成の詳しい情報・難易度の札・プロフィールの記録・種族の自己ベスト を、320×568・390×844・844×390 で開いて測る。
//   ① 点の字が箱・画面からはみ出さない・切れない ② 字が小さすぎない ③「e+21」と出ない ④ 名前が読める幅で残る ⑤ サーバーの順のまま並ぶ ⑥ 詳しい情報には全部の桁が出る ⑦ 小さい点は今までどおり全部の桁
// 通信は全部、手元の作り物で返す(本番のランキングへは行かない)。  node tools/ranking/big-score-fit-check.js [--shots <フォルダ>]
'use strict';
const fs = require('fs'), http = require('http'), path = require('path'), os = require('os');
const ROOT = path.resolve(__dirname, '../..');
let playwright; try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
const { SCENES } = require('../browser/visual-scenes'), { openSession } = require('../playbot/lib/session'), { prepareVeteran } = require('../playbot/lib/seeds');
const at = process.argv.indexOf('--shots'), SHOTS = at > 0 ? process.argv[at + 1] : null; if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const NAMES = ['モンヒロくん1', 'モンヒロくん2', 'モンヒロくん3', 'モンヒロくん4', 'モンヒロくん5'];
// 画面に見えている点の字を拾う(測るためだけの見えない字は除く)
const measure = () => { const out = [], tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
  while ((n = tw.nextNode())) { const t = n.textContent.trim(), e = n.parentElement; if (!/\d[\d,]{9,}\d|\d(億|兆|京|垓|秭|穣|溝)|\de\+\d/.test(t) || !e || getComputedStyle(e).visibility === 'hidden') continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(), mid = b.left + b.width / 2; if (b.width < 1 || b.bottom < 0 || b.top > innerHeight || mid < 0 || mid > innerWidth) continue; // 横に送る札の、画面の外の分は見ない
    let cut = b.right > innerWidth + 1 || b.left < -1, scroll = false; for (let c = e; c && c !== document.body; c = c.parentElement) { const s = getComputedStyle(c), q = c.getBoundingClientRect(); if (/auto|scroll/.test(s.overflowX) && c.scrollWidth > c.clientWidth + 4) { scroll = true; break; } if (/hidden|clip/.test(s.overflowX) && (b.right > q.right + 1 || b.left < q.left - 1)) cut = true; }
    if (scroll && (b.left < 0 || b.right > innerWidth)) continue;
    let k = 1; for (let z = e; z; z = z.parentElement) { const m = getComputedStyle(z).transform; if (m !== 'none') k *= new DOMMatrix(m).a || 1; }
    out.push({ t, px: Math.round(parseFloat(getComputedStyle(e).fontSize) * k * 10) / 10, cut, lines: r.getClientRects().length }); } return out; };
async function one(port, V, w, h) {
  const tag = `${w}×${h}・${V}`, report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() }; let sd = 5;
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: fs.mkdtempSync(path.join(os.tmpdir(), 'bigscore-')), rand: () => { sd = (sd * 1103515245 + 12345) >>> 0; return sd / 2 ** 32; }, persona: `bigscore-${w}`, report, viewport: { width: w, height: h } }), p = s.page;
  const small = V < 1e12, scores = [V, Math.floor(V / 7), small ? 1000000 : 2282584436247389200, small ? 5000 : 45054226345, 900], errs = []; p.on('pageerror', (e) => errs.push(String(e)));
  // 並べるのはサーバー(order=score.desc)。大きい順に返す(サーバーの並びは score-wide-sql-check.js が見る)
  await p.route(/supabase\.co\/rest\/v1\/rankings\?/, (r) => { const u = decodeURIComponent(r.request().url()); const rows = /offset=[1-9]/.test(u) || r.request().method() !== 'GET' ? [] : [0, 1, 2, 3, 4].map((i) => ({ id: `i${i}`, user_name: NAMES[i], level: 120 + i, icon: 'Mocchi', difficulty: 'Normal', hero: 'Mocchi', party: [{ role: 'hero', id: 'Mocchi', name: 'モッチー' }], turns: 12, reached_wave: 10, created_at: '2026-12-20T00:00:00Z', score: scores[i] })); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(rows) }); });
  await prepareVeteran(s);
  await p.addInitScript((v) => { try { for (const d of ['Beginner', 'Easy', 'Normal', 'Hard', 'Expert', 'Master', 'EXTREME', 'NIGHTMARE']) for (const k of ['mh_hs_', 'mh_pro_hs_', 'mh_extreme_hs_', 'mh_tactics_pro_hs_']) localStorage.setItem(k + d, JSON.stringify(v)); localStorage.setItem('mh_battle_score_shrink_migrated_v1', 'true'); } catch (e) {} }, V);
  const look = async (name, need, down = false) => { await s.wait(700); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${V}-${name}.png`) }); const l = await p.evaluate(measure);
    for (let i = 0; down && i < 40; i++) { const more = await p.evaluate(() => { const box = [...document.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > innerHeight * 0.3).sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth)[0] || document.scrollingElement, was = box.scrollTop; box.scrollTop = was + box.clientHeight * 0.6; return box.scrollTop > was + 1; }); if (!more) break; await s.wait(250); if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${w}x${h}-${V}-${name}-${i + 1}.png`) }); l.push(...await p.evaluate(measure)); }
    const bad = l.filter((x) => x.cut || x.lines > 1 || x.px < 8.5 || /e\+/.test(x.t)); check(`${tag} ${name}: 点がはみ出さず読める`, l.length >= need && bad.length === 0, bad.length ? JSON.stringify(bad.slice(0, 3)) : l.slice(0, 2).map((x) => `${x.t} ${x.px}px`).join(' / ')); return l; };
  const go = async (id) => { await s.backHome(); await s.dismissOverlays(10); return SCENES.find((x) => x.id === id).go(s); };
  try {
    await s.boot();
    await go('battle-diff'); await look('難易度の札', small ? 0 : 1);
    await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((e) => { const r = e.getBoundingClientRect(); return r.width && r.left >= 0 && r.right <= innerWidth && e.innerText.trim() === 'ランキング'; }); if (b) b.click(); });
    await p.waitForSelector('[data-ranking-kind="score"]', { timeout: 15000 }); await look('ランキング', small ? 0 : 1);
    const rows = await p.evaluate((names) => [...document.querySelectorAll('[data-ranking-kind="score"]')].map((a) => { const e = [...a.querySelectorAll('span')].find((x) => names.includes(x.textContent)); return { name: e && e.textContent, cut: !e || e.scrollWidth > e.clientWidth + 1 }; }), NAMES);
    check(`${tag} ランキング: 5人とも並び、名前が切れない`, rows.map((r) => r.name).join() === NAMES.join() && rows.every((r) => !r.cut), JSON.stringify(rows.filter((r) => r.cut)));
    await p.evaluate(() => document.querySelector('[data-ranking-kind="score"]').click()); await look('編成の詳しい情報', small ? 0 : 1);
    const full = await p.evaluate(() => { const d = document.querySelector('[role="dialog"][aria-label="編成の詳しい情報"]'); return d ? d.innerText : ''; }); check(`${tag} 詳しい情報には、全部の桁が出る`, full.includes(V.toLocaleString('en-US')));
    await p.evaluate(() => { const d = document.querySelector('[role="dialog"][aria-label="編成の詳しい情報"]'); const b = d && [...d.querySelectorAll('button')].find((e) => /閉じる/.test(e.innerText)); if (b) b.click(); });
    await go('profile-records'); // 点の記録は画面の下の方にある(上に「プレイ時間」が並ぶ・2027-01-02 #11426)。見えている所だけでなく、いちばん下まで少しずつ送って、全部の点を測る
    const rec = await look('プロフィールの記録', small ? 0 : 2, true); if (small) check(`${tag} 小さい点は、今までどおり全部の桁`, (await p.evaluate(() => document.body.innerText)).includes(V.toLocaleString('en-US')), String(rec.length));
    check(`${tag} 画面のエラーが無い`, errs.length === 0, errs[0] || '');
  } catch (e) { check(`${tag} 最後まで見られた`, false, String(e).split('\n')[0].slice(0, 160)); }
  try { await p.context().browser().close(); } catch (e) {}
}
(async () => {
  const srv = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port, jobs = [[1e30, 320, 568], [4.31e21, 390, 844], [4.31e21, 844, 390], [987654, 320, 568]];
  await Promise.all(jobs.map(([v, w, h]) => one(port, v, w, h)));
  srv.closeAllConnections(); srv.close(); console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
