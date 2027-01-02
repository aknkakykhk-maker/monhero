// 端末に入れた物の控え(13-asset-kept.jsx・sw.js の MH_KEPT)が、①重い数え直し(cache.keys)を無くし ②「無い物を、ある」と言わないかを見る(2027-01-02)。約40秒
//   node tools/boot/asset-kept-check.js
// 【なぜ要るか】cache.keys() は iPhone の WebKit では中身を全部読むので、たくさん入っている人ほど遅く熱くなる。控えで置きかえたが、
//   控えが本物とずれると「入っているのに落とし直す」「無いのに入っていると出る」になる。ずれた時は、遅くても正しい方へ倒す
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = path.join(ROOT, 'monster-hero');
let ng = 0; const check = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) ng++; };
const block = (f) => (/\/\/ ---- 入れた物の控え[\s\S]*?\/\/ ---- 控えここまで ----/.exec(fs.readFileSync(path.join(GAME, f), 'utf8')) || [''])[0];
check('控えの文が、ゲームと sw.js で同じ', block('sw.js').length > 1000 && block('sw.js') === block('src/parts/13-asset-kept.jsx'));
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので、動きは確認できません'); process.exit(ng ? 1 : 0); }
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
// 「モンヒロビート」を絵40枚だけにする(全部だと長い)
const full = JSON.parse(fs.readFileSync(path.join(GAME, 'asset-manifest.json'), 'utf8')), beat = Object.entries(full.files).filter(([, f]) => f.pack === 'beat'), pics = beat.filter(([p]) => /\.(webp|jpg|png)$/.test(p)).slice(0, 40), names = new Set(pics.map(([p]) => p));
for (const [p] of beat) if (!names.has(p)) delete full.files[p];
let man = full; const asked = [];
// sw.js の中で cache.keys() を呼んだ数を、外から聞けるようにする(曲や絵の置き場の分だけ)
const SPY = `const __k=Cache.prototype.keys,__o=CacheStorage.prototype.open,__name=new WeakMap();let __n=0;CacheStorage.prototype.open=async function(n){const c=await __o.call(this,n);__name.set(c,n);return c};Cache.prototype.keys=function(...a){if(__name.get(this)==='mh-assets-v1')__n++;return __k.apply(this,a)};self.addEventListener('message',(e)=>{if(e.data&&e.data.type==='spy')e.ports[0].postMessage(__n)});\n`;
const site = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html', file = path.join(GAME, rel);
  const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'Content-Length': body.length }); res.end(body); };
  if (names.has(rel)) asked.push(rel);
  if (rel === 'asset-manifest.json') { send(200, Buffer.from(JSON.stringify(man)), TYPE['.json']); return; }
  if (rel === 'sw.js') { send(200, Buffer.from(fs.readFileSync(file, 'utf8').replace("'use strict';\n", `'use strict';\n${SPY}`)), TYPE['.js']); return; }
  if (!file.startsWith(GAME) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { send(404, Buffer.from('x')); return; }
  send(200, fs.readFileSync(file), TYPE[path.extname(file).toLowerCase()] || 'application/octet-stream');
});
const SPY_PAGE = () => {
  const open = CacheStorage.prototype.open, keys = Cache.prototype.keys, named = new WeakMap(); window.__keys = 0;
  CacheStorage.prototype.open = async function (n) { const c = await open.call(this, n); named.set(c, n); return c; };
  Cache.prototype.keys = function (...a) { if (named.get(this) === 'mh-assets-v1') window.__keys++; return keys.apply(this, a); };
  window.__real = async () => { const c = await open.call(caches, 'mh-assets-v1'), out = []; for (const r of await keys.call(c)) { const u = new URL(r.url); out.push(`${decodeURIComponent(u.pathname.slice(1))}?v=${u.searchParams.get('v')}`); } return out; };
};
const openPage = async (browser, base, before = null) => {
  const ctx = await browser.newContext(), page = await ctx.newPage(); await page.addInitScript(SPY_PAGE); if (before) await page.addInitScript(before);
  await page.goto(`${base}index.html`); await page.waitForFunction(() => typeof ASSET_CACHE !== 'undefined' && navigator.serviceWorker.controller, null, { timeout: 90000 });
  return { ctx, page };
};
// 設定を開いた時と同じ数え方をして、出した数・本当の数・keys() を呼んだ数を返す
const look = (page) => page.evaluate(async () => {
  window.__keys = 0; const t = performance.now(), st = (await ASSET_CACHE.refreshStatus()).packs.beat, ms = performance.now() - t, n = window.__keys;
  const m = await (await fetch('asset-manifest.json')).json(), real = new Set(await window.__real());
  return { said: st.haveCount, real: Object.entries(m.files).filter(([p, f]) => f.pack === 'beat' && real.has(`${p}?v=${f.v}`)).length, keys: n, ms: Math.round(ms) };
});
const tell = (r) => `出した数 ${r.said}・本当 ${r.real}・数え直し ${r.keys}回・${r.ms}ms`, right = (r) => r.said === r.real;
const normal = async (browser, base) => {
  const { ctx, page } = await openPage(browser, base);
  let r = await look(page); check('控えが無い時は、1回だけ数えて作る', right(r) && r.keys === 1, tell(r));
  r = await look(page); check('2回目からは数え直さない', right(r) && r.keys === 0, tell(r));
  await page.evaluate(async () => { window.__keys = 0; await ASSET_CACHE.download('beat'); });
  const inJob = await page.evaluate(() => window.__keys); r = await look(page);
  check('ダウンロードの始めも途中も終わりも、数え直さない', inJob === 0 && r.keys === 0 && right(r) && r.said === pics.length, `${inJob}回・${tell(r)}`);
  // 控えに無いが、置き場にはある(前の版のタブが入れた・書く前に閉じた)→ 落とし直さない
  await page.evaluate(async (list) => { await MH_KEPT.del(list); }, pics.slice(0, 15).map(([p, f]) => `${p}?v=${f.v}`)); asked.length = 0;
  const done = await page.evaluate(() => ASSET_CACHE.download('beat')); r = await look(page);
  check('控えに無くても置き場にある物は、落とし直さずに控えへ戻す', done && asked.length === 0 && r.said === pics.length && r.keys === 0, `通信 ${asked.length}本・${tell(r)}`);
  // 数えている間に、ほかの所(画面が使った絵を入れる sw.js)が足した物を落とさない
  const mix = await page.evaluate(async () => { const k = 'images/まねの絵.webp?v=000000000000'; const keys = await MH_KEPT.rebuild(async () => { const list = await window.__real(); await MH_KEPT.add([k]); return list; }); const ok = keys.includes(k) && await MH_KEPT.has(k) && !!(await MH_KEPT.all()); await MH_KEPT.del([k]); return ok; });
  check('控えを作り直している間に足された物も、控えに残る', mix);
  const race = await page.evaluate(async () => { const k = (await window.__real())[0]; await MH_KEPT.rebuild(async () => { const list = await window.__real(); await MH_KEPT.del([k]); return list; }); return (await MH_KEPT.all()) === null; });
  check('控えを作り直している間に消された時は、その控えを使わない', race); await look(page);
  // 置き場から、控えを通さずに消えた(前の版のタブの「端末から消す」・端末が消した)
  const lose = (list) => page.evaluate(async (names) => { const c = await caches.open('mh-assets-v1'); for (const [p, v] of names) await c.delete(new URL(`${encodeURI(p)}?v=${v}`, location.href).href); }, list.map(([p, f]) => [p, f.v]));
  await lose(pics.slice(0, 35)); r = await look(page); check('まとめて消えていたら、抜き取りで気づいて数え直す', right(r) && r.keys === 1, tell(r));
  r = await look(page); check('数え直した後は、また控えで済む', right(r) && r.keys === 0, tell(r));
  await page.evaluate(() => ASSET_CACHE.download('beat'));
  // 1本だけ消えた時は、抜き取りでは気づかない事がある。見回り(7日で一回り)が見つける
  await lose([pics[7]]); const found = await page.evaluate(async () => { const out = []; for (let i = 0; i < 7; i++) { await MH_KEPT.note({ sweptAt: 0 }); const x = await ASSET_CACHE.sweep(); out.push(x && (x.lost || x.looked)); if (x && x.lost) break; } return out; });
  r = await look(page); check('1本だけ消えていても、見回りが見つけて数え直す', typeof found[found.length - 1] === 'string' && right(r) && r.keys === 1, `${JSON.stringify(found)}・${tell(r)}`);
  check('見回りは、1日に1回しか動かない', (await page.evaluate(() => ASSET_CACHE.sweep())) === null);
  // 画面が使った絵を SW が入れた時も、控えに足す
  const one = pics[7]; await page.evaluate(async ([p, v]) => { await (await fetch(`${encodeURI(p)}?v=${v}`)).blob(); }, [one[0], one[1].v]);
  await page.waitForFunction((k) => MH_KEPT.has(k), `${one[0]}?v=${one[1].v}`, { timeout: 15000 }).catch(() => {}); r = await look(page);
  check('画面が使った絵も、控えに足される', right(r) && r.keys === 0 && r.said === pics.length, tell(r));
  // 公開で一覧が変わった時の掃除(sw.js)
  const sw = (type) => page.evaluate((t) => new Promise((ok) => { const c = new MessageChannel(); c.port1.onmessage = (e) => ok(e.data); navigator.serviceWorker.controller.postMessage({ type: t }, [c.port2]); setTimeout(() => ok(null), 3000); }), type);
  const was = await sw('spy'); man = { ...full, id: 'new-one', files: { ...full.files, [pics[0][0]]: { ...pics[0][1], v: '0123456789ab' } } }; delete man.files[pics[1][0]];
  await page.evaluate(() => new Promise((ok) => { navigator.serviceWorker.addEventListener('message', (e) => { if (e.data.type === 'mh-asset-manifest' && e.data.id === 'new-one') ok(); }); navigator.serviceWorker.controller.postMessage({ type: 'mh-asset-refresh' }); }));
  await sw('mh-asset-prune'); const gone = async () => { const real = new Set(await page.evaluate(() => window.__real())); return [pics[0], pics[1]].every(([p, f]) => !real.has(`${p}?v=${f.v}`)) && real.has(`${pics[2][0]}?v=${pics[2][1].v}`); };
  check('公開の後の掃除は、数え直さずに古い物だけを消す', await gone() && was !== null && (await sw('spy')) === was, `数え直し ${was}→${await sw('spy')}`);
  man = full;
  // 「用意している間」に「やめる」(点検の宿題 2027-01-02)。数え直しに3秒かかる端末のまね
  const quit = await page.evaluate(async () => {
    await ASSET_CACHE.remove('beat'); const all = MH_KEPT.all; MH_KEPT.all = async () => { await new Promise((r) => setTimeout(r, 3000)); return all(); };
    const t = performance.now(), run = ASSET_CACHE.download('beat'); await new Promise((r) => setTimeout(r, 100)); const was = !!(ASSET_CACHE.job && ASSET_CACHE.job.preparing); ASSET_CACHE.cancel();
    const ms = performance.now() - t, left = ASSET_CACHE.job, puts = (await window.__real()).length; const ok = await run; await new Promise((r) => setTimeout(r, 500)); MH_KEPT.all = all; return { was, ms: Math.round(ms), left, ok, more: (await window.__real()).length - puts };
  });
  check('用意の間に「やめる」を押すと、数え直しを待たずに止まり、後から取り始めない', quit.was && quit.ms < 1000 && quit.left === null && quit.ok === false && quit.more === 0, JSON.stringify(quit));
  // 「消す」の最中に、すぐ押し直す(点検の宿題 2027-01-02)。1本消すのに50msかかる端末のまね
  await page.evaluate(() => ASSET_CACHE.download('beat')); const again = await page.evaluate(async () => {
    const P = Cache.prototype, d = P.delete; P.delete = async function (...a) { await new Promise((r) => setTimeout(r, 50)); return d.apply(this, a); };
    const gone = ASSET_CACHE.remove('beat'); await new Promise((r) => setTimeout(r, 300)); void ASSET_CACHE.refreshStatus(); const ok = await ASSET_CACHE.download('beat'); await gone; P.delete = d; return ok;
  }); r = await look(page);
  check('「消す」の最中にすぐ押し直しても、全部入り直す', again === true && right(r) && r.said === pics.length, tell(r));
  // ダウンロードの最中に「消す」→ 消した後に書きこまれて残らない
  const clean = await page.evaluate(async () => { await ASSET_CACHE.remove('beat'); const run = ASSET_CACHE.download('beat'); while (!(ASSET_CACHE.job && ASSET_CACHE.job.done > 3)) await new Promise((r) => setTimeout(r, 5)); await ASSET_CACHE.remove('beat'); await run; return ASSET_CACHE.status.packs.beat.haveCount; }); r = await look(page);
  check('ダウンロードの最中に「消す」を押しても、残らない', clean === 0 && right(r) && r.said === 0, tell(r));
  // 置き場ごと消えた(端末が空きを作った・設定で切にした)
  await page.evaluate(async () => { for (const n of await caches.keys()) await caches.delete(n); }); r = await look(page);
  check('置き場ごと消えたら、控えが残っていても「ある」と言わない', r.said === 0 && r.real === 0, tell(r));
  await ctx.close();
};
// 控えを使えない端末(無い・返事をしない)でも、前と同じに動く
const broken = async (browser, base, name, before) => {
  const { ctx, page } = await openPage(browser, base, before); const t = Date.now();
  const first = await page.evaluate(async () => { window.__keys = 0; const ok = await ASSET_CACHE.download('beat'); return { ok, keys: window.__keys }; }), r = await look(page), ok = first.ok;
  check(`${name}端末でも、全部入り、正しい数が出る`, ok && right(r) && r.said === pics.length && first.keys + r.keys <= 1, `ダウンロードの間の数え直し ${first.keys}回・${tell(r)}・全部で${((Date.now() - t) / 1000).toFixed(1)}秒`);
  await page.evaluate(async () => { const c = await caches.open('mh-assets-v1'); for (const k of (await window.__real()).slice(5)) await c.delete(new URL(k, location.href).href); });
  const after = await look(page); check(`${name}端末でも、消えていたら気づいて数え直す`, right(after) && after.keys === 1, tell(after));
  await ctx.close();
};
(async () => {
  await new Promise((ok) => site.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${site.address().port}/`;
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  try {
    await normal(browser, base);
    await broken(browser, base, '控えの記録が無い', () => { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n, v) { if (n === 'mh-asset-kept-v1') throw new Error('no idb'); return open.call(this, n, v); }; });
    await broken(browser, base, '控えが返事をしない', () => { const open = IDBFactory.prototype.open; IDBFactory.prototype.open = function (n, v) { return n === 'mh-asset-kept-v1' ? {} : open.call(this, n, v); }; });
  } finally { await browser.close(); site.close(); }
  console.log(ng ? `NG: ${ng}件` : 'OK: 控えは、数え直しを無くし、ずれた時は正しい方へ倒れる'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e.message); process.exit(1); });
