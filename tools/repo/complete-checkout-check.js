// CI の台で残りのファイルを取り寄せる台本(complete-checkout.sh)が、通信が固まる・切れる時に、見切ってやり直すか。
//   node tools/repo/complete-checkout-check.js
// 手元に小さい配り元を作り、git の HTTP の配り口(git http-backend)を通して確かめる。外へはつながない
'use strict';
const fs = require('fs'), os = require('os'), path = require('path'), http = require('http'), { execFileSync, spawn } = require('child_process');
const SCRIPT = path.join(__dirname, 'complete-checkout.sh'), base = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-checkout-'));
let ng = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${pass || detail === undefined ? '' : ` — ${detail}`}`); if (!pass) ng++; };
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_TERMINAL_PROMPT: '0', no_proxy: '*', NO_PROXY: '*' };
for (const k of ['http_proxy', 'https_proxy', 'HTTP_PROXY', 'HTTPS_PROXY', 'all_proxy', 'ALL_PROXY']) delete env[k];
const git = (cwd, ...a) => execFileSync('git', a, { cwd, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const run = (cwd, extra = {}) => new Promise((resolve) => { const at = Date.now(), p = spawn('bash', [SCRIPT], { cwd, detached: true, env: { ...env, MH_CHECKOUT_STALL_SEC: '2', MH_CHECKOUT_WAIT_SEC: '0', ...extra } }); let out = ''; p.stdout.on('data', (d) => { out += d; }); p.stderr.on('data', (d) => { out += d; });
  const kill = setTimeout(() => { out += '\n(時間切れ)'; try { process.kill(-p.pid, 'SIGKILL'); } catch { p.kill('SIGKILL'); } }, 20000); p.on('close', (code) => { clearTimeout(kill); resolve({ code, out, sec: (Date.now() - at) / 1000 }); }); });
// 配り口。mode … 取り寄せ(POST)の1回ごとの出し方の並び: 'ok' 渡す / 'stall' 何も返さず固まる / 'cut' 途中で切る
let plan = [], posts = 0; const open = new Set();
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x'), how = req.method === 'POST' ? (posts++, plan.length ? plan.shift() : 'ok') : 'ok';
  if (how === 'stall') { open.add(res); return; }
  if (how === 'cut') { res.writeHead(200, { 'Content-Type': 'application/x-git-upload-pack-result', 'Content-Length': '5000' }); res.write('0008NAK\n'); setTimeout(() => res.destroy(), 50); return; }
  const p = spawn('git', ['http-backend'], { env: { ...env, GIT_PROJECT_ROOT: base, GIT_HTTP_EXPORT_ALL: '1', PATH_INFO: url.pathname, QUERY_STRING: url.search.slice(1), REQUEST_METHOD: req.method, CONTENT_TYPE: req.headers['content-type'] || '', HTTP_CONTENT_ENCODING: req.headers['content-encoding'] || '', GIT_PROTOCOL: req.headers['git-protocol'] || '', REMOTE_ADDR: '127.0.0.1' } });
  req.pipe(p.stdin); const got = []; p.stdout.on('data', (d) => got.push(d));
  p.on('close', () => { const all = Buffer.concat(got), cut = all.indexOf('\r\n\r\n'), head = {}; let status = 200; all.slice(0, cut).toString().split('\r\n').forEach((l) => { const i = l.indexOf(': '); if (/^Status/i.test(l)) status = parseInt(l.slice(i + 2), 10); else head[l.slice(0, i)] = l.slice(i + 2); }); res.writeHead(status, head); res.end(all.slice(cut + 4)); });
});
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${server.address().port}/src.git`;
  const work = path.join(base, 'work'); fs.mkdirSync(path.join(work, 'rest'), { recursive: true }); git(work, 'init', '-q', '-b', 'main');
  fs.writeFileSync(path.join(work, 'first.txt'), '先に取る物\n'); for (let i = 0; i < 20; i++) fs.writeFileSync(path.join(work, 'rest', `${i}.txt`), `残り ${i}\n`);
  git(work, 'add', '-A'); git(work, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qm', '元'); git(base, 'clone', '-q', '--bare', work, 'src.git'); git(path.join(base, 'src.git'), 'config', 'uploadpack.allowFilter', 'true'); git(path.join(base, 'src.git'), 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  // CI と同じ形: 中身は後から取り寄せる写しで、はじめは1つだけ取り出す
  const copy = async (name) => { const dir = path.join(base, name); await new Promise((r, x) => { const p = spawn('git', ['clone', '-q', '--filter=blob:none', '--no-checkout', url, dir], { env }); p.on('close', (c) => (c ? x(new Error('clone')) : r())); });
    git(dir, 'sparse-checkout', 'set', '--no-cone', '/first.txt'); await new Promise((r, x) => { const p = spawn('git', ['checkout', '-q', 'main'], { cwd: dir, env }); p.on('close', (c) => (c ? x(new Error('checkout')) : r())); }); posts = 0; return dir; };
  const count = (dir) => { try { return fs.readdirSync(path.join(dir, 'rest')).length; } catch { return 0; } };
  let d = await copy('a'), r; ok('はじめは残りの20件が無い', count(d) === 0); plan = []; r = await run(d); ok('ふつうに取り寄せられる', r.code === 0 && count(d) === 20 && !/もう1度試す/.test(r.out), r.out.slice(-300));
  d = await copy('b'); plan = ['stall']; r = await run(d); ok('通信が固まったら、見切ってやり直し、全部そろう', r.code === 0 && count(d) === 20 && /もう1度試す/.test(r.out) && r.sec < 30, `${r.code} ${r.sec}秒 ${r.out.slice(-300)}`);
  d = await copy('c'); plan = ['cut', 'cut']; r = await run(d); ok('途中で2回切れても、3回目でそろう', r.code === 0 && count(d) === 20 && (r.out.match(/もう1度試す/g) || []).length === 2, `${r.code} ${r.out.slice(-300)}`);
  d = await copy('d'); plan = Array(12).fill('cut'); r = await run(d); ok('3回とも切れたら、赤で止まる(足りないまま先へ進まない)', r.code !== 0 && /3回取り寄せられなかった/.test(r.out), `${r.code} ${r.out.slice(-300)}`);
})().catch((e) => { ok('検査が最後まで動く', false, e.stack); }).finally(() => { open.forEach((x) => x.destroy()); server.close(); server.closeAllConnections?.(); fs.rmSync(base, { recursive: true, force: true }); console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exit(ng ? 1 : 0); });
