// 会話の始まりのフック(tools/hooks/no-production-env.js)の検査(2026-12-23)。
//   node tools/hooks/no-production-env-check.js
// ① 直接打った node から本番の Supabase へ出られず、止めたと分かる文が出る ② 外し方が効く
// ③ 道具が無い・壊れている・仲立ちが消えた時も、node はふつうに動く ④ .claude/settings.json に登録されている
// 本番へは1件もつながない(② は、止める道具が付いていないことだけを見る)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.resolve(__dirname, '../..');
const { HOST } = require('../ci/no-production');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-noprod-env-'));
const clean = { ...process.env }; for (const k of ['NODE_OPTIONS', 'MH_PRODUCTION_SAY', 'MH_PRODUCTION_OK', 'MH_PRODUCTION_LOG', 'CLAUDE_ENV_FILE']) delete clean[k];

// 会話を1つ始めたことにする。root … リポジトリの場所
function begin(name, root = ROOT, options = '--max-old-space-size=512') {
  const home = path.join(dir, name), envFile = path.join(home, 'env.sh'); fs.mkdirSync(home, { recursive: true });
  const env = { ...clean, HOME: home, NODE_OPTIONS: options };
  const hook = () => { const r = spawnSync(process.execPath, [path.join(root, 'tools/hooks/no-production-env.js')], { encoding: 'utf8', env: { ...env, CLAUDE_ENV_FILE: envFile } }); assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout, '', '会話に余計な文を足している'); };
  hook(); hook(); // 開き直しで2回走っても、2重に付けない
  const bash = (command, extra = {}) => spawnSync('bash', ['-c', `. '${envFile}'; . '${envFile}'; ${command}`], { cwd: ROOT, encoding: 'utf8', env: { ...env, ...extra } });
  return { bash, loader: path.join(home, '.cache/monhero/monhero-no-production.cjs'), envFile };
}
const probe = path.join(dir, 'probe.js');
fs.writeFileSync(probe, `(async () => { const u = 'https://${HOST}/rest/v1/x'; const one = () => fetch(u).then(() => '届いた', () => '止まった'); console.log(await one(), await one()); })();`);
const bound = path.join(dir, 'bound.js'); // 止める道具が付いているか(つながずに見る)
fs.writeFileSync(bound, "console.log(Object.keys(require.cache).some(k => k.endsWith('no-production.js')) ? '付いている' : '付いていない', process.execArgv.length, process.env.NODE_OPTIONS || '')");
try {
  const s = begin('a');
  let r = s.bash(`node '${probe}'`);
  assert.equal(r.status, 0, r.stderr); assert.equal(r.stdout.trim(), '止まった 止まった');
  assert.match(r.stderr, /本番の Supabase への通信を止めました】.*検査の失敗ではありません.*MH_PRODUCTION_OK=1/); assert.match(r.stderr, /全部で 2 件/);
  r = s.bash(`node '${bound}'`);
  assert.match(r.stdout, /^付いている/); assert.match(r.stdout, /--max-old-space-size=512/, '前からの NODE_OPTIONS を消している');
  assert.equal(r.stdout.split('monhero-no-production').length, 2, '2重に付けている'); assert.equal(r.stderr, '', 'つながない時に余計な文が出る');
  console.log('OK: 直接打った node から本番の Supabase へ出られず、止めたと分かる文が出る');

  r = s.bash(`MH_PRODUCTION_OK=1 node '${bound}'`); assert.equal(r.status, 0); assert.match(r.stdout, /^付いていない/);
  console.log('OK: 命令の頭に MH_PRODUCTION_OK=1 を付けると外れる');

  fs.rmSync(s.loader); r = s.bash(`node '${bound}'`); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /^付いていない/);
  // 会話の途中で、止める道具の無い枝・壊れた枝へ替わった
  const fake = (name, body) => { const root = path.join(dir, name); for (const d of ['tools/hooks', 'tools/ci']) fs.mkdirSync(path.join(root, d), { recursive: true }); fs.copyFileSync(path.join(__dirname, 'no-production-env.js'), path.join(root, 'tools/hooks/no-production-env.js')); if (body !== null) fs.writeFileSync(path.join(root, 'tools/ci/no-production.js'), body); return root; };
  r = begin('b', fake('none', null)).bash(`node '${bound}'`); assert.equal(r.status, 0, r.stderr); assert.match(r.stdout, /^付いていない/); assert.equal(r.stderr, '');
  for (const [name, body] of [['broken', 'これは ( 壊れた文'], ['throws', "throw Error('読めません')"], ['nohost', fs.readFileSync(path.join(ROOT, 'tools/ci/no-production.js'), 'utf8')]]) {
    r = begin(`c-${name}`, fake(name, body)).bash(`node '${bound}'`);
    assert.equal(r.status, 0, `${name}: ${r.stderr}`); assert.match(r.stderr, /止める道具が読めないので、止めずに進みます/, name);
  }
  r = spawnSync(process.execPath, [path.join(__dirname, 'no-production-env.js')], { encoding: 'utf8', env: clean }); assert.equal(r.status, 0, r.stderr); // 受け渡しのファイルが無い環境
  r = spawnSync(process.execPath, [path.join(__dirname, 'no-production-env.js')], { encoding: 'utf8', env: { ...clean, HOME: '/proc/nothing', CLAUDE_ENV_FILE: path.join(dir, 'x') } }); assert.equal(r.status, 0, r.stderr);
  console.log('OK: 道具が無い・壊れている・仲立ちが消えた時も、node はふつうに動く');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
const set = JSON.parse(fs.readFileSync(path.join(ROOT, '.claude/settings.json'), 'utf8'));
assert.ok(JSON.stringify(set.hooks.SessionStart || '').includes('no-production-env.js'), '.claude/settings.json に登録されていない');
console.log('OK: .claude/settings.json に登録されている');
