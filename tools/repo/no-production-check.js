// 検査から本番の Supabase へ通信が出ないことを、本物のブラウザと node で確かめる。
//   node tools/repo/no-production-check.js
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '../..');
const { HOST, ALLOW } = require('../ci/no-production');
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
