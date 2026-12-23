// WebKit(iPhone と同じ仕組み)・Firefox で開いた時も、本番の Supabase へ通信が出ないことを確かめる(2026-12-24)。
//   node tools/repo/no-production-webkit-check.js
// Service Worker が効いた後の通信は、Playwright の差し替え(page.route)を通らないので、網の所で止める。
// 見ること: 画面・Service Worker・1つの窓で開く形(launchPersistentContext)・playwright の request から出られない。見本の返事と、手元のサーバーへの通信は届く
// 入っているブラウザだけを確かめ、無い物は「まだ確かめていない」と出す。中継の動きそのものは、いつも Chromium で確かめる
// 確かめの通信は GET だけ(止め方が壊れていて届いてしまっても、本番には何も書かない)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), http = require('node:http'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '../..');

if (process.argv[2] === 'child') child(process.argv[3]).catch(e => { console.error(e); process.exit(1); });
else {
  const { checkEnv } = require('../run-checks');
  let playwright; try { playwright = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(0); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-noprod-wk-'));
  const want = { page: '止まった', worker: '止まった', persistent: '止まった', request: '止まった', sample: '届いた', local: '届いた', workersOff: true };
  try {
    for (const name of ['chromium', 'webkit', 'firefox']) {
      if (name !== 'chromium' && !fs.existsSync(playwright[name].executablePath())) { console.log(`まだ確かめていない: ${name} はこの機械に無い`); continue; }
      const log = path.join(dir, name);
      const r = spawnSync(process.execPath, [__filename, 'child', name], { cwd: ROOT, encoding: 'utf8', timeout: 150000, env: { ...checkEnv(), MH_PRODUCTION_LOG: log, ...(name === 'chromium' && { MH_NO_PRODUCTION_RELAY: '1' }) } });
      assert.equal(r.status, 0, `NG: ${name}: ${r.stderr || r.error}`);
      assert.deepEqual(JSON.parse(r.stdout.trim().split('\n').pop()), want, `NG: ${name}`);
      assert.ok(fs.readFileSync(log, 'utf8').includes('CONNECT'), `NG: ${name}: 中継が断った記録が無い(中継を通っていない)`);
      console.log(`OK: ${name === 'chromium' ? 'WebKit・Firefox と同じ止め方(中継)を Chromium で開いた時' : name}は、画面・Service Worker から本番の Supabase へ出られない。見本と手元の通信は届く`);
    }
    // 止め方が効いていない時は、開いた所で閉じて止まる(本番へはつながず、つながった返事のまねで確かめる)
    const { mustNotReach } = require('../ci/no-production');
    const fake = reached => ({ newPage: async () => ({ evaluate: async () => reached, close: async () => {} }) });
    let closed = 0;
    mustNotReach(fake(true), async () => { closed++; }).then(() => assert.fail('NG: つながったのに止まらない'), e => { assert.match(e.message, /つながる状態なので/); assert.equal(closed, 1); return mustNotReach(fake(false), async () => { closed++; }); })
      .then(() => { assert.equal(closed, 1); console.log('OK: 本番へつながる状態なら、ブラウザを閉じてその場で止まる'); }).catch(e => { console.error(e.message); process.exit(1); });
    const src = fs.readFileSync(path.join(ROOT, 'tools/ci/no-production.js'), 'utf8');
    assert.equal((src.match(/await mustNotReach\(/g) || []).length, 2, 'NG: 開いた直後の確かめが外れている');
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

async function child(name) {
  const { HOST } = require('../ci/no-production');
  const playwright = require(path.join(ROOT, 'tools/node_modules/playwright')), type = playwright[name];
  const options = name === 'chromium' && fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {};
  const url = `https://${HOST}/rest/v1/`;
  const server = http.createServer((q, r) => {
    r.writeHead(200, { 'Content-Type': q.url === '/sw.js' ? 'text/javascript' : 'text/html' });
    r.end(q.url === '/sw.js' ? `self.addEventListener('install', () => self.skipWaiting()); self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
      self.addEventListener('message', e => e.waitUntil(fetch(${JSON.stringify(url)}, { mode: 'no-cors' }).then(() => '届いた', () => '止まった').then(v => e.source.postMessage(v))));` : 'ok');
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  const home = `http://localhost:${server.address().port}/`;
  const ask = (page, u) => page.evaluate(x => fetch(x, { mode: 'no-cors' }).then(() => '届いた', () => '止まった'), u);
  const out = {};
  const browser = await type.launch(options);
  try {
    // Service Worker を使う検査(serviceWorkers:'allow')でも、Service Worker からは出られない
    const context = await browser.newContext({ serviceWorkers: 'allow' }), page = await context.newPage();
    await page.goto(home); out.page = await ask(page, url); out.local = await ask(page, `${home}x`);
    out.worker = await page.evaluate(async () => {
      const got = new Promise(ok => navigator.serviceWorker.addEventListener('message', e => ok(e.data), { once: true }));
      await navigator.serviceWorker.register('/sw.js'); const reg = await navigator.serviceWorker.ready; reg.active.postMessage('go');
      return Promise.race([got, new Promise(ok => setTimeout(() => ok('返事が無い'), 20000))]);
    });
    out.request = await context.request.get(url, { timeout: 15000 }).then(() => '届いた', () => '止まった');
    await context.close();
    // 指定が無ければ、Service Worker は止まっている
    const plain = await (await browser.newContext()).newPage(); await plain.goto(home);
    await plain.route(`https://${HOST}/**`, r => r.fulfill({ status: 200, body: '[]' })); out.sample = await ask(plain, url);
    out.workersOff = await plain.evaluate(() => Promise.race([navigator.serviceWorker ? navigator.serviceWorker.register('/sw.js').then(() => navigator.serviceWorker.getRegistrations()).then(l => l.length === 0, () => true) : true, new Promise(ok => setTimeout(() => ok(true), 3000))]));
  } finally { await browser.close(); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-noprod-pc-'));
  try { const context = await type.launchPersistentContext(dir, options); const page = await context.newPage(); await page.goto(home); out.persistent = await ask(page, url); await context.close(); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  server.close();
  console.log(JSON.stringify(out)); process.exit(0);
}
