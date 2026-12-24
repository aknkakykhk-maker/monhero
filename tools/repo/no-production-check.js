// 検査から本番の Supabase へ通信が出ないことを、本物のブラウザと node で確かめる。
//   node tools/repo/no-production-check.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '../..');
const { HOST, ALLOW, fence, workers, guardOther } = require('../ci/no-production');
const { checkEnv } = require('../run-checks');

// ① 検査と同じ起動のしかたで、親からも、親が起動した子からも出られない。見本の返事はそのまま届く
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-noprod-'));
try {
  const log = path.join(dir, 'log'), probe = path.join(dir, 'probe.js');
  fs.writeFileSync(probe, `
const url = 'https://${HOST}/rest/v1/';
(async () => {
  const out = { node: await fetch(url).then(() => '届いた', () => '止まった') };
  out.https = await new Promise(r => { try { require('https').get(url, () => r('届いた')).on('error', () => r('止まった')); } catch { r('止まった'); } });
  if (process.argv[2] !== 'child') out.child = JSON.parse(require('child_process').execFileSync(process.execPath, [__filename, 'child'], { encoding: 'utf8' }));
  else {
    const { chromium } = require(${JSON.stringify(path.join(ROOT, 'tools/node_modules/playwright'))});
    const browser = await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
    const page = await browser.newPage();
    const ask = () => page.evaluate(u => fetch(u, { mode: 'no-cors' }).then(() => '届いた', () => '止まった'), url);
    out.browser = await ask();
    await page.route('https://${HOST}/**', r => r.fulfill({ status: 200, body: '[]' }));
    out.sample = await ask();
    await browser.close();
  }
  console.log(JSON.stringify(out));
})();`);
  // クロードの会話では、始まりのフックが同じ仕組みを NODE_OPTIONS に入れている。二重に数えないよう、検査が渡す物だけにする
  const r = spawnSync(process.execPath, [probe], { cwd: ROOT, encoding: 'utf8', timeout: 90000, env: { ...checkEnv({ ...process.env, NODE_OPTIONS: '' }), MH_PRODUCTION_LOG: log } });
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(JSON.parse(r.stdout), { node: '止まった', https: '止まった', child: { node: '止まった', https: '止まった', browser: '止まった', sample: '届いた' } });
  assert.equal(fs.readFileSync(log, 'utf8').trim().split('\n').length, 5, '止めた通信が全部は記録されていない');
  console.log('OK: 検査の node・子の node・ブラウザから本番の Supabase へ出られない。見本の返事は届く');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

// ② CI は、検査を回すどの仕事でも、検査の前に機械ごと止める
const yml = fs.readFileSync(path.join(ROOT, '.github/workflows/compiled-check.yml'), 'utf8');
const jobs = yml.split(/\n(?=  [a-z][\w-]*:\n)/).slice(1).filter(j => /node tools\/(?:[\w/-]*-check|run-checks|site-proof-trial|mode\/[\w-]+perf[\w-]*)\.js/.test(j.replace(/^\s*#.*$/gm, '')));
const late = jobs.filter(j => { const at = j.indexOf('bash tools/ci/block-production.sh'), run = j.replace(/^\s*#.*$/gm, m => ' '.repeat(m.length)).search(/node tools\/(?:[\w/-]*-check|run-checks|site-proof-trial)\.js/); return at < 0 || (run >= 0 && at > run); }).map(j => j.trim().split(':')[0]);
assert.ok(jobs.length >= 5, '検査を回す仕事を見つけられない');
assert.deepEqual(late, [], '検査の前に本番への通信を止めていない仕事');
// 一部だけを取り寄せる仕事では、止める道具そのものも取り寄せる(後から全部を取り寄せる仕事は、complete-checkout.sh が受け持つ)
const bare = jobs.filter(j => /sparse-checkout: \|/.test(j) && !j.includes('complete-checkout.sh') && !j.includes('/tools/ci/block-production.sh')).map(j => j.trim().split(':')[0]);
assert.deepEqual(bare, [], '止める道具を取り寄せていない仕事');
console.log(`OK: CI の検査を回す仕事 ${jobs.length} つは、どれも検査の前に本番への通信を止める`);

// ③ 本番とつながってよい検査は、名前と理由がある物だけ
for (const [name, why] of Object.entries(ALLOW)) assert.ok(fs.existsSync(path.join(ROOT, 'tools', name)) && why, name);
console.log(`OK: 本番とつながってよい検査 ${Object.keys(ALLOW).length} 本`);

// ④ 止める道具をすり抜ける書き方を、新しく作らない。
//    import(ESM)や Python で playwright を起こすと no-production.js を通らず、会話の手元から本番へ届く(CI は機械ごと止めている)
const { execFileSync } = require('node:child_process');
const grep = (re, ...paths) => { try { return execFileSync('git', ['grep', '-lE', re, '--', ...paths], { cwd: ROOT, encoding: 'utf8' }).trim().split('\n'); } catch (e) { if (e.status === 1) return []; throw e; } };
const slip = [
  ...grep("(from|import) *\\(?['\"]playwright", 'tools/**/*.js', 'tools/**/*.mjs', 'docs/**/*.js', 'docs/**/*.mjs').filter(f => f !== 'tools/repo/no-production-check.js'),
  ...grep('^ *(from|import) +(playwright|supabase)', '*.py'),
];
// NODE_OPTIONS で読み込ませる道具は、会話の始まりに付けた止める仕組みを外してしまうので、自分で付け直す
const loose = grep('NODE_OPTIONS=[^ ]*(--require|-r) ', 'tools/**/*.js', 'docs/**/*.js').filter(f => !/no-production/.test(f) && !fs.readFileSync(path.join(ROOT, f), 'utf8').includes("require('../ci/no-production')"));
assert.deepEqual(loose, [], "NODE_OPTIONS で読み込ませる道具は、頭で require('../ci/no-production') する");
assert.deepEqual(slip, [], "本番への通信を止める道具を通らない起こし方。node の require('playwright') で起こす");
console.log('OK: 止める道具をすり抜けて画面を起こす道具は無い');

// ⑤ WebKit と Firefox の止め方(fence)。偽の本番を立てて、1件も届かないことを見る。止め方は playwright の共通の口だけを使うので、ここでは Chromium で動かす
(async () => {
  const http = require('node:http');
  const exe = '/opt/pw-browsers/chromium';
  const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
  const open = handler => new Promise(done => { const s = http.createServer(handler).listen(0, '127.0.0.1', () => done(s)); });
  const hits = [];
  const fake = await open((q, r) => { hits.push(`${q.method} ${q.url}`); r.writeHead(200, { 'access-control-allow-origin': '*' }); r.end('[]'); });
  const site = await open((q, r) => { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<p>x'); });
  const host = `127.0.0.1:${fake.address().port}`, home = `http://127.0.0.1:${site.address().port}/`;
  const browser = await chromium.launch(fs.existsSync(exe) ? { executablePath: exe } : {});
  try {
    const run = async guarded => {
      hits.length = 0;
      const context = await browser.newContext();
      if (guarded) await fence(context, host);
      const page = await context.newPage(); await page.goto(home);
      const ask = (name, method = 'GET') => page.evaluate(([u, m]) => fetch(u, { method: m }).then(r => r.text(), () => '断'), [`http://${host}/${name}`, method]);
      const sample = r => r.fulfill({ status: 200, body: '見本', headers: { 'access-control-allow-origin': '*' } });
      await page.route('**/sample', sample);
      await page.route('**/continue', r => r.continue());
      await page.route('**/fetch', async r => { try { await r.fulfill({ response: await r.fetch() }); } catch { await r.abort(); } });
      await page.route('**/fallback', r => r.fallback());
      const out = [await ask('read'), await ask('write', 'POST'), await ask('continue'), await ask('fetch'), await ask('fallback'), await ask('sample')];
      await page.unroute('**/sample', sample); out.push(await ask('sample'));
      const reached = hits.length; await context.close();
      return { out, reached };
    };
    const without = await run(false), withFence = await run(true);
    assert.equal(without.reached, 6, `試しそのものがおかしい(止めない時は6件届くはず): ${without.reached}`);
    assert.equal(withFence.reached, 0, `偽の本番へ届いた: ${hits.join(' ')}`);
    assert.deepEqual(withFence.out, ['断', '断', '断', '断', '断', '見本', '断']);
  } finally { await browser.close(); fake.close(); site.close(); }
  // Service Worker は画面ごとの差し替えを通らないので、指定が無ければ使わせない。使う時は、機械ごと止めてある時だけ起動する
  const given = [], page = { route() {}, unroute() {}, on() {} }, fakeContext = o => { given.push(o); return { ...page, newPage: async () => page, pages: () => [] }; };
  const type = { launch: async () => ({ newContext: async o => fakeContext(o) }), launchPersistentContext: async (d, o) => fakeContext(o), launchServer: async () => given.push('server') };
  guardOther(type);
  const other = await type.launch();
  await other.newContext(); await other.newContext({ locale: 'ja' }); await type.launchPersistentContext('x', { viewport: null });
  assert.deepEqual(given, [{ serviceWorkers: 'block' }, { locale: 'ja', serviceWorkers: 'block' }, { viewport: null, serviceWorkers: 'block' }]);
  await assert.rejects(type.launchServer(), /launchServer/);
  const allow = { serviceWorkers: 'allow' }, to = (...list) => async () => list.map(address => ({ address }));
  assert.equal(await workers(allow, null, to('127.0.0.1', '::1'), {}), allow);
  for (const [proxy, lookup, env] of [[null, to('203.0.113.1'), {}], [null, to('127.0.0.1', '203.0.113.1'), {}], [null, async () => { throw Error('引けない'); }, {}], [null, to('127.0.0.1'), { HTTPS_PROXY: 'http://x' }], [{ server: 'x' }, to('127.0.0.1'), {}]])
    await assert.rejects(workers(allow, proxy, lookup, env), /機械ごと止めてから/);
  console.log('OK: WebKit・Firefox は Service Worker を使わせない。使う道具は、機械ごと止めてある時だけ起動する');
  // playwright の3つのブラウザ全部に付いているか(WebKit・Firefox の本体は無くてよい)
  const wrapped = spawnSync(process.execPath, ['-e', `const p = require(${JSON.stringify(path.join(ROOT, 'tools/node_modules/playwright'))}); console.log(['chromium', 'webkit', 'firefox'].map(n => Object.hasOwn(p[n], 'launch') && Object.hasOwn(p[n], 'launchPersistentContext')).join())`], { cwd: ROOT, encoding: 'utf8', env: checkEnv({ ...process.env, NODE_OPTIONS: '' }) });
  assert.equal(wrapped.stdout.trim(), 'true,true,true', `止める仕組みの付いていないブラウザがある: ${wrapped.stdout}${wrapped.stderr}`);
  // 自分で起こした Chromium にも付くか
  const raw = spawnSync(process.execPath, ['-e', `const c = require('child_process'); const p = c.spawn('/no/such/chromium', ['--headless']); p.on('error', () => {}); console.log(p.spawnargs.join(' ')); const q = c.spawn('/no/such/node', ['a']); q.on('error', () => {}); console.log(q.spawnargs.length)`], { cwd: ROOT, encoding: 'utf8', env: checkEnv({ ...process.env, NODE_OPTIONS: '' }) });
  assert.ok(raw.stdout.includes(`MAP ${HOST}:443`) && raw.stdout.trim().endsWith('2'), `直接起こした Chromium に付いていない: ${raw.stdout}${raw.stderr}`);
  console.log('OK: WebKit・Firefox・直接起こした Chromium からも本番へ出られない。見本の返事は届く');
})().catch(e => { console.error('NG:', e.message || e); process.exit(1); });
