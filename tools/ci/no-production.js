// 検査から本番の Supabase へ通信を出さない(2026-12-22 窓口: 本番への問い合わせの93%が検査から来ていた)。
//   node --require tools/ci/no-production.js tools/<検査>.js
// run-checks.js が検査を起動するときに必ず付ける。検査の側に書くことは無い。
//
// ・ブラウザ(playwright)と node の通信のうち、本番の Supabase 宛てだけを「つながらない」にする。
//   検査が自分で返事を決めている通信(page.route の fulfill)は、外へ出ないので今までどおり動く。
// ・WebKit(iPhone と同じ仕組み)と Firefox は、下の中継(startRelay)を必ず通し、本番宛てをそこで断る。Service Worker からの通信は page.route をすり抜けるので、
//   ブラウザの外の網の所で止める。Service Worker は、指定が無ければ止める。開いた直後に、本番へつながらないことを確かめ、つながったら閉じてその場で止まる(2026-12-24)
// ・CI では、これに加えて機械そのものの名前の表(/etc/hosts)でも止める(compiled-check.yml)。ここを通らない起動も外へ出られない。
// ・本番とのつながりをわざと確かめる検査は、下の ALLOW に名前と理由を書く。
// ・会話で直接打つ node にも、会話の始まりのフック(tools/hooks/no-production-env.js)が付ける。わざとつなぐ時の外し方もそこに書いてある。
// ・MH_PRODUCTION_LOG=<ファイル> で、止めた通信を1行ずつ残す。
'use strict';
const fs = require('fs');
const path = require('path');
const Module = require('module');

const parts = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/26-supabase.jsx'), 'utf8');
const HOST = (/const SUPABASE_URL = 'https:\/\/([a-z0-9]+\.supabase\.co)'/.exec(parts) || [])[1];
if (!HOST) throw Error('本番の Supabase の名前を 26-supabase.jsx から読めません');
const ALLOW = { // 'tools からの名前': '理由'
  'playbot/player-battle-stats.js': '遊んだ記録の集計を本番から読む道具(検査ではない)',
  'browser/visual-api-send.js': '画面の見直しを本番の Edge Function へ頼む道具(検査ではない)',
};
const DEAD = '127.0.0.1:9'; // だれも待っていない口。すぐに「つながらない」になる

const command = path.relative(path.resolve(__dirname, '..'), process.argv[1] || '').split(path.sep).join('/');
// 直接打った時(MH_PRODUCTION_SAY=1)は、検査の失敗と見分けられるように、止めたことを画面に出す。最初の1件と、終わりに数だけ
let stopped = 0;
const say = text => { try { fs.writeSync(2, `【本番の Supabase への通信を止めました】${text}\n`); } catch { /* 出せなくても止める */ } };
const count = what => { if (process.env.MH_PRODUCTION_SAY !== '1') return; if (!stopped++) { say(`${what}(検査の失敗ではありません。わざとつなぐ時は、命令の頭に MH_PRODUCTION_OK=1)`); process.on('exit', () => { if (stopped > 1) say(`全部で ${stopped} 件`); }); } };
const note = what => { count(what); if (process.env.MH_PRODUCTION_LOG) fs.appendFileSync(process.env.MH_PRODUCTION_LOG, JSON.stringify({ command, what }) + '\n'); };

function launchOptions(options = {}) {
  const args = [...(options.args || [])];
  const add = (name, value) => {
    const i = args.findIndex(a => a.startsWith(`--${name}=`));
    if (i < 0) args.push(`--${name}=${value}`); else args[i] += `,${value}`;
  };
  add('host-resolver-rules', `MAP ${HOST}:443 ${DEAD}`);
  // 代理(プロキシ)を通す環境では名前を代理が引くので、本番宛てだけ代理を通さず上の行き止まりへ落とす
  const proxy = options.proxy ? { ...options.proxy, bypass: [options.proxy.bypass, HOST].filter(Boolean).join(',') } : undefined;
  const env = { ...(options.env || process.env) };
  for (const key of ['no_proxy', 'NO_PROXY']) env[key] = [env[key], HOST].filter(Boolean).join(',');
  return { ...options, args, env, ...(proxy && { proxy }) };
}
function watch(context) {
  if (process.env.MH_PRODUCTION_LOG || process.env.MH_PRODUCTION_SAY === '1') context.on('requestfailed', r => { if (new URL(r.url()).host === HOST && /REFUSED|UNSAFE_PORT/.test(r.failure()?.errorText || '')) note(`${r.method()} ${new URL(r.url()).pathname}`); });
  return context;
}
// ---- WebKit・Firefox: 本番宛てだけを断る中継(この node の中で動く。ほかの宛先はそのまま、または今ある代理へ渡す) ----
const portOf = (name, fallback) => { const m = /^\[?([^\]]*?)\]?(?::(\d+))?$/.exec(String(name || '')) || []; return [String(m[1] || '').toLowerCase().replace(/\.$/, ''), Number(m[2]) || fallback]; };
function startRelay(upstream) {
  const http = require('http'), net = require('net');
  const up = upstream && new URL(/^[a-z]+:\/\//i.test(upstream) ? upstream : `http://${upstream}`);
  const auth = up && up.username ? { 'proxy-authorization': `Basic ${Buffer.from(`${decodeURIComponent(up.username)}:${decodeURIComponent(up.password)}`).toString('base64')}` } : {};
  const quiet = s => s.on('error', () => s.destroy());
  const server = http.createServer((req, res) => {
    let to; try { to = new URL(req.url); } catch { res.writeHead(400); res.end(); return; }
    if (to.hostname === HOST) { note(`${req.method} ${to.pathname}`); res.writeHead(403); res.end(); return; }
    const local = /^(localhost|127\.|\[?::1)/.test(to.hostname), via = up && !local;
    const out = http.request({ host: via ? up.hostname : to.hostname.replace(/^\[|\]$/g, ''), port: via ? up.port || 80 : to.port || 80, method: req.method, path: via ? req.url : to.pathname + to.search, headers: { ...req.headers, ...(via && auth) } },
      back => { res.writeHead(back.statusCode, back.rawHeaders); back.pipe(res); });
    out.on('error', () => { if (!res.headersSent) res.writeHead(502); res.end(); }); req.pipe(out);
  });
  server.on('connect', (req, socket, head) => {
    quiet(socket);
    const [host, port] = portOf(req.url, 443);
    if (host === HOST) { note('CONNECT'); socket.end('HTTP/1.1 403 Forbidden\r\n\r\n'); return; }
    const local = /^(localhost$|127\.|::1$)/.test(host), via = up && !local;
    const out = net.connect(via ? Number(up.port) || 80 : port, via ? up.hostname : host, () => {
      if (via) out.write(`CONNECT ${req.url} HTTP/1.1\r\nHost: ${req.url}\r\n${auth['proxy-authorization'] ? `Proxy-Authorization: ${auth['proxy-authorization']}\r\n` : ''}\r\n`);
      else socket.write('HTTP/1.1 200 OK\r\n\r\n');
      if (head.length) out.write(head);
      out.pipe(socket); socket.pipe(out);
    });
    quiet(out); out.on('close', () => socket.destroy()); socket.on('close', () => out.destroy()); out.unref(); socket.unref();
  });
  server.on('connection', s => s.unref());
  return new Promise((ok, no) => { server.once('error', no); server.listen(0, '127.0.0.1', () => { server.unref(); ok(`http://127.0.0.1:${server.address().port}`); }); });
}
const relays = new Map();
async function relayOptions(options = {}) {
  const upstream = options.proxy?.server || process.env.HTTPS_PROXY || process.env.https_proxy || '';
  if (!relays.has(upstream)) relays.set(upstream, startRelay(upstream));
  return { ...options, proxy: { server: await relays.get(upstream) } };
}
const noWorkers = (options = {}) => { const { proxy, ...rest } = options; return { serviceWorkers: 'block', ...rest }; }; // 中継を外す指定(proxy)は受けない
// 開いた直後の確かめ。1つでも本番へ届いたら、閉じて止まる(検査や撮影を先へ進ませない)
async function mustNotReach(context, close) {
  const page = await context.newPage();
  const reached = await page.evaluate(u => fetch(u, { mode: 'no-cors' }).then(() => true, () => false), `https://${HOST}/`).catch(() => false);
  await page.close();
  if (!reached) return;
  await close();
  throw Error('本番の Supabase へつながる状態なので、ブラウザを閉じて止めました(tools/ci/no-production.js)');
}
function guardOther(type) {
  if (!type || done.has(type)) return;
  done.add(type);
  const launch = type.launch.bind(type), persistent = type.launchPersistentContext.bind(type), server = type.launchServer.bind(type);
  type.launch = async options => {
    const browser = await launch(await relayOptions(options));
    const make = browser.newContext.bind(browser), makePage = browser.newPage.bind(browser);
    const probe = await make({ serviceWorkers: 'block' }); await mustNotReach(probe, () => browser.close()); await probe.close();
    browser.newContext = options => make(noWorkers(options));
    browser.newPage = options => makePage(noWorkers(options));
    return browser;
  };
  type.launchPersistentContext = async (dir, options) => { const context = await persistent(dir, { serviceWorkers: 'block', ...(await relayOptions(options)) }); await mustNotReach(context, () => context.close()); return context; };
  type.launchServer = async options => server(await relayOptions(options));
}

const done = new WeakSet();
function guard(playwright) {
  if (playwright) { guardOther(playwright.webkit); guardOther(playwright.firefox); }
  const type = playwright && playwright.chromium;
  if (!type || done.has(type)) return playwright;
  if (process.env.MH_NO_PRODUCTION_RELAY === '1') { guardOther(type); return playwright; } // 見張りの検査だけ: WebKit と同じ止め方を Chromium で確かめる
  done.add(type);
  const server = type.launchServer.bind(type); type.launchServer = options => server(launchOptions(options));
  const launch = type.launch.bind(type), persistent = type.launchPersistentContext.bind(type);
  type.launch = async options => {
    const browser = await launch(launchOptions(options));
    const make = browser.newContext.bind(browser);
    browser.newContext = async (...a) => watch(await make(...a)); // browser.newPage も中でここを通る
    return browser;
  };
  type.launchPersistentContext = async (dir, options) => watch(await persistent(dir, launchOptions(options)));
  return playwright;
}

function install() {
  const load = Module._load;
  Module._load = function (request, ...rest) {
    const out = load.call(this, request, ...rest);
    return /(^|[\\/])playwright(-core)?([\\/](index(\.js)?)?)?$/.test(request) ? guard(out) : out;
  };
  // node から直接出す通信
  const stop = url => { note(`node ${url.pathname}`); return Object.assign(Error(`本番の Supabase への通信を止めました: ${url.pathname}`), { code: 'ECONNREFUSED' }); };
  const target = input => { try { const u = new URL(typeof input === 'string' || input instanceof URL ? input : input.url); return u.host === HOST ? u : null; } catch { return null; } };
  const get = globalThis.fetch;
  if (get) globalThis.fetch = async (input, ...rest) => { const u = target(input); if (u) throw Object.assign(TypeError('fetch failed'), { cause: stop(u) }); return get(input, ...rest); };
  const https = require('https');
  for (const name of ['request', 'get']) {
    const old = https[name];
    https[name] = function (a, ...rest) {
      const u = target(a) || (a && typeof a === 'object' && (a.hostname === HOST || a.host === HOST) ? new URL(`https://${HOST}${a.path || '/'}`) : null);
      if (u) throw stop(u);
      return old.call(this, a, ...rest);
    };
  }
}
if (!ALLOW[command]) install();
module.exports = { HOST, ALLOW, launchOptions, mustNotReach };
