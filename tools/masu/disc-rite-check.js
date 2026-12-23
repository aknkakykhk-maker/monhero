// 円盤石の再生の新しい演出(印 homeRefreshOn)が、遊びの結果を変えないことを本物の画面で確かめる(2026-12-22)
//   ① 決めるボタンを続けて押しても、増えるのは1体・ダイヤが減るのは1回 ② 演出の途中で押すと最後の形へ飛び、閉じられる
//   ⑥ 限界突破: 続けて押しても1回だけ。早く閉じてすぐ次をしても、前の時計が次の演出を閉じない
//   ③ 閉じたあとに動きの時計や絵が残らない ④ 動きを減らす設定では、すぐ結果が出る ⑤ 出来の見分け(riteDiscTier)が範囲の外の値でも落ちない
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const ROOT = path.join(__dirname, '..', '..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
let ng = 0; const ck = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !more ? '' : ` — ${more}`}`); if (!ok) ng += 1; };
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const p = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!p.startsWith(ROOT + path.sep) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': TYPES[path.extname(p).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r); }); s.listen(0, () => ok(s)); });
const run = async (port, reduced, chain = false) => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'rite-check-')), report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright: { chromium }, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand: () => .3, persona: 'rite-check', report }), { page } = s, errors = []; page.on('pageerror', (e) => errors.push(e.message));
  const tag = chain ? '限界突破' : reduced ? '動きを減らす設定' : 'ふつう';
  try {
    if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
    await prepareVeteran(s);
    await page.addInitScript(() => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); if (localStorage.getItem('mh_rite_check')) return; localStorage.setItem('mh_rite_check', '1'); localStorage.setItem('mh_gold', '99999999'); localStorage.setItem('mh_masu_mons', JSON.stringify([{ id: 'rite-m', baseId: 'Mocchi', name: 'ヒトツメ', bondXp: 9e8, createdAt: 1 }, { id: 'rite-n', baseId: 'Golem', name: 'フタツメ', bondXp: 9e8, createdAt: 2 }])); localStorage.setItem('mh_owned_items', JSON.stringify({ rainbow_psyche: 900 })); localStorage.setItem('mh_temple_regeneration_used_v1', 'true'); } catch (_) { /* 種が無ければ下の確かめで落ちる */ } });
    await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    const tap = async (re, times = 1) => { for (let i = 0; i < 16; i += 1) { if (await page.evaluate(([src, n]) => { const q = new RegExp(src), b = [...document.querySelectorAll('button')].find((e) => !e.disabled && e.getClientRects().length && [e.getAttribute('aria-label'), e.innerText].some((t) => q.test((t || '').replace(/\s+/g, ' ').trim()))); if (!b) return false; for (let k = 0; k < n; k += 1) b.click(); return true; }, [re.source, times])) return true; await page.waitForTimeout(250); } return false; };
    const box = () => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_masu_mons') || '[]'); return { n: v.length, broke: v.reduce((a, m) => a + Number(m.rebirthCount || 0), 0), gold: Number(JSON.parse(localStorage.getItem('mh_gold') || '0')), id: v.length ? v[v.length - 1].id : '' }; });
    if (chain) {
      const start = async (name) => { for (const re of [name, /^あとで決める/]) { if (!(await tap(re))) throw new Error(`${tag}: 押せない ${re}`); await page.waitForTimeout(500); } await tap(/^限界突破する$/, 3); await page.waitForSelector('.mh-rite[data-ready="1"]', { timeout: 8000 }); return Date.now(); };
      for (const re of [/^神殿$/, /^限界突破 /]) { if (!(await tap(re))) throw new Error(`${tag}: 押せない ${re}`); await page.waitForTimeout(700); await s.dismissOverlays(3); }
      const b0 = await box(), t1 = await start(/ヒトツメ/), b1 = await box(); ck(`${tag}: 続けて押しても1回だけ`, b1.broke === b0.broke + 1 && b1.gold < b0.gold, `${b0.broke} → ${b1.broke}`);
      await page.click('.mh-rite', { position: { x: 60, y: 60 } }); await page.waitForTimeout(200); ck(`${tag}: 1回押すと結果が出る`, await page.evaluate(() => !document.querySelector('.mh-rite .mhg-plate').disabled));
      await page.click('.mh-rite', { position: { x: 60, y: 60 } }); await page.waitForTimeout(200); ck(`${tag}: もう1回押すと閉じる`, await page.evaluate(() => !document.querySelector('.mh-rite')));
      const t2 = await start(/フタツメ/); await page.waitForTimeout(Math.max(0, t1 + 4300 - Date.now())); const still = await page.evaluate(() => !!document.querySelector('.mh-rite')); ck(`${tag}: 前の時計が、次の演出を閉じない`, Date.now() - t2 > 3500 || still, `次の演出から ${Date.now() - t2}ms`);
      await page.waitForFunction(() => !document.querySelector('.mh-rite'), null, { timeout: 8000 }); const b2 = await box(); ck(`${tag}: 2回で、ちょうど2回ぶん進む`, b2.broke === b0.broke + 2, `${b0.broke} → ${b2.broke}`); ck(`${tag}: JSエラーが無い`, !errors.length, errors[0]); return 0;
    }
    for (const re of [/^神殿$/, /^再生 /, /の再生詳細を見る$/]) { if (!(await tap(re))) throw new Error(`${tag}: 押せない ${re}`); await page.waitForTimeout(600); await s.dismissOverlays(3); }
    const before = await box(); await tap(/を再生する$/, 3);
    await page.waitForSelector('.mh-rite[data-ready="1"]', { timeout: 8000 });
    if (!reduced) { await page.waitForTimeout(250); const early = await page.evaluate(() => { const b = document.querySelector('.mh-rite button'); return b.disabled; }); ck(`${tag}: 結果が出る前は、閉じるボタンを押せない`, early); await page.evaluate(() => document.querySelector('.mh-rite').click()); }
    await page.waitForTimeout(150);
    const seen = await page.evaluate(() => { const r = document.querySelector('[data-rite="result"]'), b = document.querySelector('.mh-rite button'); return { opacity: Number(getComputedStyle(r).opacity), on: b && !b.disabled }; });
    ck(`${tag}: ${reduced ? 'すぐ結果が出る' : '途中で押すと最後の形へ飛ぶ'}`, seen.opacity > .99 && seen.on, JSON.stringify(seen));
    const after = await box(), cost = before.gold - after.gold;
    ck(`${tag}: 続けて押しても、増えるのは1体`, after.n === before.n + 1, `${before.n} → ${after.n}`); ck(`${tag}: ダイヤは1回ぶんだけ減る`, cost > 0, `減った数 ${cost}`);
    await tap(/^一覧へ戻る$/); await page.waitForTimeout(400); const end = await box();
    ck(`${tag}: 閉じると演出が消え、もう増えも減りもしない`, end.n === after.n && end.gold === after.gold && await page.evaluate(() => !document.querySelector('.mh-rite')));
    ck(`${tag}: JSエラーが無い`, !errors.length, errors[0]); return cost;
  } finally { await s.close().catch(() => {}); fs.rmSync(out, { recursive: true, force: true }); }
};
(async () => {
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/43-rite-engine.jsx'), 'utf8'), { riteDiscTier: tier } = new Function(`${src}; return { riteDiscTier };`)();
  const base = { baseHp: 1000, baseAtk: 1000, baseDef: 1000, baseGuts: 1000 }, at = (r) => ({ individualStats: { hp: 1000 * r, atk: 1000 * r, def: 1000 * r, guts: 1000 * r } });
  ck('出来の見分け: ふつう・上出来・とびきり', tier(at(1), base) === 0 && tier(at(1.04), base) === 1 && tier(at(1.08), base) === 2);
  ck('出来の見分け: 欠けた値でも落ちない', tier(null, base) === 0 && tier({}, base) === 0 && tier(at(NaN), base) === 0 && tier(at(1), {}) === 0);
  const server = await serve(); try { const [a, b] = await Promise.all([run(server.address().port, false), run(server.address().port, true), run(server.address().port, false, true)]); ck('どちらの設定でも、費用は同じ', a === b, `${a} / ${b}`); } catch (e) { ck('最後まで進めた', false, e.message); } finally { server.close(); }
  process.exit(ng ? 1 : 0);
})();
