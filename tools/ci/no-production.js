// 検査から本番の Supabase へ通信を出さない(2026-12-22 窓口: 本番への問い合わせの93%が検査から来ていた)。
//   node --require tools/ci/no-production.js tools/<検査>.js
// run-checks.js が検査を起動するときに必ず付ける。検査の側に書くことは無い。
//
// ・ブラウザ(playwright の Chromium・WebKit・Firefox と、直接起こした Chromium)と node の通信のうち、本番の Supabase 宛てだけを「つながらない」にする。
//   検査が自分で返事を決めている通信(page.route の fulfill)は、外へ出ないので今までどおり動く。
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
// WebKit と Firefox には、名前の引き先を変える起動の設定が無い。画面(context)ごとに、本番宛てだけを断る(2026-12-24 この2つは素通りだった)。
// 検査が後から決めた見本の返事(page.route の fulfill)の方が先に効く。「そのまま通す」(continue・fetch)だけは、本番宛てなら断る
const at = (url, host) => { try { return new URL(url).host === host; } catch { return false; } };
function noPassing(target, host) {
  if (!target || target.__mhNoPassing) return;
  Object.defineProperty(target, '__mhNoPassing', { value: true });
  const route = target.route.bind(target), unroute = target.unroute.bind(target), wrapped = new WeakMap();
  target.route = (match, handler, ...rest) => {
    if (!wrapped.has(handler)) wrapped.set(handler, (r, request) => {
      if (at(r.request().url(), host)) {
        const refuse = () => { note(`${r.request().method()} ${new URL(r.request().url()).pathname}`); return r.abort('connectionrefused'); };
        r.continue = refuse;
        r.fetch = async () => { note(`${r.request().method()} ${new URL(r.request().url()).pathname}`); throw Error('本番の Supabase への通信を止めました'); };
      }
      return handler(r, request);
    });
    return route(match, wrapped.get(handler), ...rest);
  };
  target.unroute = (match, handler) => unroute(match, handler && (wrapped.get(handler) || handler));
}
async function fence(context, host = HOST) {
  await context.route((url) => url.host === host, (r) => { note(`${r.request().method()} ${new URL(r.request().url()).pathname}`); return r.abort('connectionrefused'); });
  if (context.routeWebSocket) await context.routeWebSocket((url) => url.host === host, (ws) => { note('WebSocket'); ws.close(); });
  noPassing(context, host);
  const newPage = context.newPage.bind(context);
  context.newPage = async (...a) => { const page = await newPage(...a); noPassing(page, host); return page; };
  context.on('page', (page) => noPassing(page, host));
  for (const page of context.pages()) noPassing(page, host);
  return context;
}
// Service Worker からの通信は、Chromium のほかでは画面ごとの差し替え(fence)を通らない。指定が無ければ使わせない。
// 要る道具は serviceWorkers: 'allow' と書く。その時は、機械ごと本番を止めてある(block-production.sh)と確かめられなければ、起動の前に止まる
async function workers(options = {}, proxy, lookup = require('dns').promises.lookup, env = process.env) {
  if (options.serviceWorkers !== 'allow') return { ...options, serviceWorkers: 'block' };
  const found = await lookup(HOST, { all: true }).catch(() => []);
  // 代理(プロキシ)を通ると、名前を代理が引くので機械の止め方が効かない
  const via = proxy || options.proxy || ['HTTPS_PROXY', 'https_proxy', 'ALL_PROXY', 'all_proxy'].some(k => env[k]);
  if (via || !found.length || !found.every(a => /^(127\.|::1$)/.test(a.address)))
    throw Error('Service Worker を使う WebKit・Firefox は、本番の Supabase を機械ごと止めてから、代理(HTTPS_PROXY など)を外して起こしてください: bash tools/ci/block-production.sh');
  return options;
}
const noServer = async () => { throw Error('launchServer は、本番の Supabase を止める仕組みを通らないので使えません。launch で起こしてください'); };
function guardOther(type) {
  if (!type || done.has(type)) return;
  done.add(type);
  const launch = type.launch.bind(type), persistent = type.launchPersistentContext.bind(type);
  type.launch = async options => {
    const browser = await launch(options);
    const make = browser.newContext.bind(browser);
    browser.newContext = async o => fence(await make(await workers(o, options?.proxy)));
    return browser;
  };
  type.launchPersistentContext = async (dir, options) => fence(await persistent(dir, await workers(options)));
  type.launchServer = noServer;
}
const done = new WeakSet();
function guard(playwright) {
  if (playwright) { guardOther(playwright.webkit); guardOther(playwright.firefox); }
  const type = playwright && playwright.chromium;
  if (!type || done.has(type)) return playwright;
  done.add(type);
  const launch = type.launch.bind(type), persistent = type.launchPersistentContext.bind(type);
  type.launch = async options => {
    const browser = await launch(launchOptions(options));
    const make = browser.newContext.bind(browser);
    browser.newContext = async (...a) => watch(await make(...a)); // browser.newPage も中でここを通る
    return browser;
  };
  type.launchPersistentContext = async (dir, options) => watch(await persistent(dir, launchOptions(options)));
  type.launchServer = noServer;
  return playwright;
}

function install() {
  const load = Module._load;
  Module._load = function (request, ...rest) {
    const out = load.call(this, request, ...rest);
    return /(^|[\\/])playwright(-core)?([\\/](index(\.js)?)?)?$/.test(request) ? guard(out) : out;
  };
  // playwright を通さず、Chromium を自分で起こす道具(docs/progress の測りの道具など)
  const child = require('child_process'), start = child.spawn;
  child.spawn = function (file, args, ...rest) {
    if (/(^|[\\/])(chromium|chrome|google-chrome|headless_shell|chrome-headless-shell)[\w.-]*$/i.test(String(file)) && Array.isArray(args) && !args.some(a => String(a).includes(HOST))) args = launchOptions({ args }).args;
    return start.call(this, file, args, ...rest);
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
// 起動の扉の1回目「画面をタップ」も、検査の共通の入口であるここで付ける(一部だけを取り寄せた置き場には無いことがある)
if (fs.existsSync(path.resolve(__dirname, '../boot/first-tap.js'))) require('../boot/first-tap');
module.exports = { HOST, ALLOW, launchOptions, fence, workers, guardOther };
