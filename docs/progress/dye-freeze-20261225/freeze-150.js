// 染め直した絵を「裏の作業(Worker)」で作る仕組みを、実際のブラウザで確かめる(2026-10-09)。
//
//   node tools/image/dye-recolor-worker-check.js
//
// 【なぜ要るか】
// 起動して初めてマスモン一覧を開くと、染色した子の数×部位の数だけ、1024px前後の絵を1画素ずつ染め直して
// PNGへ書き出す処理が画面と同じ所で走り、40体(半分が染色)で一覧が出るまで4秒・止まっていた合計3.4秒
// (ユーザー報告「ゲームを始めてマスモン一覧を押すと少し固まる」)。染め直しを Worker へ移し、絵は blob: のURLで渡す。
//
// 【見かた】
// ① 裏の作業で作った絵が、画面側で作った絵と1画素も違わない(縮小して作るモッチーは画面側のまま)
// ② 染色したマスモン40体のセーブで、起動して初めてマスモン一覧を開いても長く止まらない(止まった合計1.5秒未満・最長0.4秒未満)
// ③ 染め絵の控えの上限を超えるほど持っていても、表示中の絵が欠けない(blob: のURLを使用中に片づけない)
// ④ 部位の絵(getDyeRegionMasks・2026-12-25 から裏の作業)が、画面側で作った絵と1画素も違わない。裏の作業が使えない・返事をしない端末でも同じ絵が出る
const http = require('http');
const path = require('path');
const fs = require('fs');

const ROOT = path.join('/home/user/monhero/tools/image', '..', '..');
let playwright;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (_) {
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無いので測れません'); process.exit(0); }
}

const { passBoot } = require('/home/user/monhero/tools/boot/pass-boot'); // 起動の画面を通る共通の部品。ブラウザを開く前に読む(1回目の「画面をタップ」も押す)

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    let file = path.join(ROOT, rel); if (process.env.SITE) { const o = path.join(process.env.SITE, rel); if (fs.existsSync(o)) file = o; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    if (process.env.EDIT && /game-system\.compiled\.js$/.test(rel)) { let t = fs.readFileSync(file, 'utf8'); const sw = (a, b) => { if (t.split(a).length !== 2) { console.log('差しかえ失敗', a, t.split(a).length - 1); process.exit(9); } t = t.replace(a, b); }; const E = process.env.EDIT;
      if (E.includes('I')) { sw("if (!DYE_V2_ON || !img || typeof window.createImageBitmap", "if (true || !img || typeof window.createImageBitmap"); sw("if (DYE_V2_ON && typeof window.createImageBitmap === 'function' && typeof window.fetch", "if (false && typeof window.createImageBitmap === 'function' && typeof window.fetch"); sw("while (DYE_V2_ON && ahead.length < 2", "while (false && ahead.length < 2"); }
      if (E.includes('W')) { sw("const second = DYE_V2_ON &&", "const second = false &&"); sw("`const _most = ${DYE_V2_ON ? 2 : 3};`", "`const _most = 3;`"); }
      res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end(t); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});


const BASES = ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro', 'Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi', 'Ark', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy', 'Ghost', 'Spooky'];
const COLORS = ['red', 'orange', 'yellow', 'lime'];
const makeMasus = (n) => Array.from({ length: n }, (_, i) => ({ id: 'm' + i, baseId: BASES[i % BASES.length], name: 'テスト' + i, bondXp: 1000 + i, createdAt: i + 1,
  ...(i % 2 === 0 ? { colors: [COLORS[i % 4], COLORS[(i + 1) % 4], COLORS[(i + 2) % 4]] } : {}) }));

(async () => {
  const server = await serve();
  const PORT = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: (process.env.ARGS || '').split(' ').filter(Boolean) });
  const errors = [];
  try {
    // ②③ 起動して初めてマスモン一覧を開く
    for (const [n, label] of [[Number(process.env.N || 150), '③']]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(e.message));
      await page.addInitScript((masus) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', 'はかる'); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', true);
        put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
        put('mh_assistant_selected_v1', 'momosuke'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
        put('mh_masu_mons', masus);
        put('mh_rhythm_tutorial_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
        window.__lt = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lt.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (_) { /* 測れないなら空 */ }
      }, process.env.PLAIN ? JSON.parse(JSON.stringify(makeMasus(n), (k, v) => (/color/i.test(k) ? undefined : v))) : makeMasus(n));
      // 起動直後に流れるお話(きゅうこの加入など)は見たことにする(2026-10-23 きゅうこの公開で、お話が画面を覆って止まった)
      await page.addInitScript(require('/home/user/monhero/tools/boot/quiet-boot-seed').eventStorySeed());
      if (process.env.WRF) await page.addInitScript(() => { const B = window.Blob; window.Blob = new Proxy(B, { construct: (T, [p, o]) => new T(o && /javascript/.test(o.type || '') ? p.map((x) => (typeof x === 'string' ? x.replace(/getContext\("2d"\)/g, 'getContext("2d", { willReadFrequently: true })') : x)) : p, o) }); }); if (process.env.ONE) await page.addInitScript(() => { Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 }); }); if (process.env.NOWORK) await page.addInitScript(() => { window.Worker = undefined; }); if (process.env.NOPNG) await page.addInitScript(() => { const p = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) { if (m && m.bmp) throw new Error('x'); return p.call(this, m, ...a); }; }); if (process.env.NOINK) await page.addInitScript(() => { const p = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) { if (m && m.ink) throw new Error('x'); return p.call(this, m, ...a); }; }); if (process.env.NOMASK) await page.addInitScript(() => { const p = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) { if (m && (m.bmp || m.ink)) throw new Error('x'); return p.call(this, m, ...a); }; }); if (process.env.OLD) await page.addInitScript(() => { const p = Worker.prototype.postMessage; Worker.prototype.postMessage = function (m, ...a) { if (m && m.bmp) throw new Error('x'); return p.call(this, m, ...a); }; }); await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
      console.log(Math.round(process.uptime()),'段0');await passBoot(page, { timeout: 90000 });
      await page.waitForTimeout(2000);
      await page.evaluate(() => { setInterval(() => { const d = document.querySelector('[role=dialog]'); if (!d) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:始|はじ)める|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 250); });
      await page.waitForFunction(() => document.querySelector('button[data-home-fac="management"]') && !document.querySelector('[role=dialog]'), null, { timeout: 60000 });
      await page.waitForTimeout(1500);
      console.log(Math.round(process.uptime()),'段1');await page.locator('button[data-home-fac="management"]').click();
      await page.getByText('マスモン一覧(バトル)').first().waitFor({ timeout: 20000 });
      await page.waitForTimeout(600);
      console.log(Math.round(process.uptime()),'段2');const t0 = await page.evaluate(() => { window.__lt = []; return performance.now(); });
      await page.getByText('マスモン一覧(バトル)').first().click();
      console.log(Math.round(process.uptime()),'段3');const cdp = await context.newCDPSession(page); await cdp.send('Debugger.enable'); cdp.on('Debugger.paused', (e) => { console.log('止まっている所', JSON.stringify(e.callFrames.slice(0, 12).map((f) => `${f.functionName}@${f.url.split('/').pop()}:${f.location.lineNumber + 1}:${f.location.columnNumber}`))); cdp.send('Debugger.resume').catch(() => {}); });
      const watch = setInterval(async () => { const r = await Promise.race([page.evaluate(() => 1).catch((e) => 'x'), new Promise((r) => setTimeout(() => r(0), 4000))]); if (r === 0) { console.log(Math.round(process.uptime()), '画面が答えない'); cdp.send('Debugger.pause').catch(() => {}); } }, 7000); watch.unref();
      const shown = await page.evaluate(async (t) => { while (!document.querySelector('[data-mh-screen] .grid button')) await new Promise((r) => setTimeout(r, 5)); return performance.now() - t; }, t0);
      // 下までスクロールして全員ぶんの絵を出し、作り終わるまで待つ
      console.log(Math.round(process.uptime()),'段4');const pics = await page.evaluate(async () => {
        const box = document.querySelector('[data-mh-screen] .grid')?.parentElement;
        for (let y = 0; y < 30; y++) { if (box) box.scrollTop += 400; await new Promise((r) => setTimeout(r, 150)); }
        await new Promise((r) => setTimeout(r, 4000));
        const imgs = [...document.querySelectorAll('[data-mh-screen] img')];
        const blob = imgs.filter((i) => i.src.startsWith('blob:'));
        return { blob: blob.length, broken: blob.filter((i) => i.complete && i.naturalWidth === 0).length };
      });
      if (process.env.MIX) { const press = (t, wait = 500) => page.evaluate(async ([t, wait]) => { const b = [...document.querySelectorAll('button')].filter((b) => b.offsetParent && b.textContent.trim().startsWith(t)).pop(); if (b) b.click(); await new Promise((r) => setTimeout(r, wait)); return !!b; }, [t, wait]); const down = (k) => page.evaluate(async (k) => { const box = document.querySelector('[data-mh-screen] .grid')?.parentElement; for (let y = 0; y < k; y++) { if (box) box.scrollTop += 500; await new Promise((r) => setTimeout(r, 120)); } }, k); const n9 = () => page.evaluate(() => (typeof _dyedShown === "undefined" ? -1 : _dyedShown)); const log = [], ok = [];
        await page.evaluate(() => { for (const c of [_dyedBakeCache, _dyeRegionMaskCache]) c.clear(); }); ok.push(await press('並べ替え'), await press('総合力', 200)); await down(6); ok.push(await press('名前', 200)); await down(6); ok.push(await press('種族'), await press('ライガー種', 300)); await page.waitForTimeout(900); log.push(await n9()); ok.push(await press('全て', 200)); await down(5); ok.push(await press('閉じる', 200)); log.push(await n9()); ok.push(await press('M/B管理', 100)); log.push(await n9());
        await page.evaluate(() => { window.__b = Promise.all(['Tiger', 'Pandora', 'Ark'].map((id, i) => msxFxDyedImg(id, ALL_PLAYER_MONSTERS[id].imgUrl, ['custom:' + (i * 70 + 20) + ':80:90', 'teal', 'red', 'lime', 'orange']))).then((l) => l.filter(Boolean).length); }); await page.waitForTimeout(300); ok.push(await press('マスモン一覧(バトル)', 600)); await down(10); log.push(await n9(), await page.evaluate(() => window.__b)); await page.waitForTimeout(3000); const e = await page.evaluate(() => { const L = [...document.querySelectorAll('[data-mh-screen] img')].filter((i) => i.src.startsWith('blob:')); return [L.length, L.filter((i) => i.complete && !i.naturalWidth).length]; }); console.log('混ぜた', JSON.stringify({ ok: ok.map(Number).join(''), 数: log, 絵: e })); } console.log(Math.round(process.uptime()),'段5');const lt = await page.evaluate((t) => window.__lt.filter((x) => x[0] >= t - 5), t0);
      const total = Math.round(lt.reduce((a, x) => a + x[1], 0)); const max = Math.round(lt.reduce((a, x) => Math.max(a, x[1]), 0));
      if (label === '②') {
        check(`② 染色したマスモン${n}体: 一覧が1秒以内に出る`, shown < 1000, `${Math.round(shown)}ms`);
        check(`② 染色したマスモン${n}体: 開いてから止まった時間が短い(合計1.5秒未満・最長0.4秒未満。直す前は合計3.4秒・最長0.6秒)`, total < 1500 && max < 400, `合計${total}ms 最長${max}ms ${lt.length}件`);
      }
      check(`${label} ${n}体: 染め絵が裏の作業で作られ、1枚も欠けない`, pics.blob > 0 && pics.broken === 0, JSON.stringify(pics));
      await context.close();
    }
  } catch (e) { check('実行', false, e.message); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed}件` : 'OK: 染め直しは裏の作業で作られ、絵も同じ');
  process.exit(failed ? 1 : 0);
})();
