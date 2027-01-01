// 本体が届かないときの画面の「もう1度読み込む」を、実ブラウザ(Chromium)で確かめる(2026-12-23)。
//
//   node tools/boot/load-error-retry-browser-check.js
//   SHOT_DIR=<フォルダ> を付けると、縦390・縦320・横の止め絵も出す
//
// 配信を自前で持ち、つながり方(net)を切り替える:
//   ok … ふつう / game … 本体(game-system.compiled.js・game/*.js)だけ届かない / off … 何も届かない / hang … つながるが返事が来ない
//  ① 本体が届かない → 今までと同じ案内とボタンが、縦390・縦320・横のどれでも画面の中に出る
//  ② 電波が無いまま何度押しても、この画面のまま。また押せる。ボタンの位置も動かない
//  ③ 電波が戻って押す(続けて2回押しても)と開き直しは1回で、「TAP TO START」を押すとタイトルへ進む。保存データは変わらない
//  ④ 返事が来ないときも、待ち切ったらまた押せる
//  ⑤ ボタンを作れない端末でも、今までの案内は出る
//  ⑥ 起動で読む JS・CSS のどれか1つでも届かなければ(1回ずつ取り直しても駄目なら)、本体を始めず同じ画面を出す。保存は1つも増えない・変わらない
//  ⑦ どれも最初の1回だけ届かないときは、取り直して遊べる(読む順番も崩れない)
//  ⑧ ただ遅いだけなら、失敗にしない
//  ⑨ ふだんは同じファイルを2回読まない
//  ⑪ ゲームの物でない JS(拡張機能・アプリ内ブラウザが足した物)が失敗しても、ふつうに始まる
//  ⑫ よその画像・フォント・CSS・枠(広告)が消されても、ふつうに始まる
//     (ゲームの絵そのものが届かないときは、前から本体が「通信を確認して再試行しています」で待つ。この検査では見ない)
//  ⑩ 本体が途中で止まったときも、99% のままにせず同じ画面を出す
require('./auto-seed').ownStories('読み込みに失敗しても、保存の中身が増えも減りもしない事を、キーの並びで見る'); // お話の種を自動で入れない
const { waitTitle } = require('./pass-boot');
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const SHOT_DIR = process.env.SHOT_DIR || '';
const TEXT = '読み込みに失敗しました\n通信環境を確認して再読み込みしてください';
const BTN = '[data-boot-retry]';
const SAVED = { mh_breeder_name: JSON.stringify('テスト'), mh_load_error_retry_probe: JSON.stringify({ keep: 1 }) };
// 起動で読む物(index.html の <script src> と CSS)。増えても自動で入る
const INDEX = fs.readFileSync(path.join(ROOT, 'monster-hero/index.html'), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const BOOT_FILES = [...INDEX.matchAll(/^<script[^>]* src="([^"?]+)/gm)].map((m) => m[1]).concat('tailwind.css');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail && !ok ? ' — ' + detail : ''}`); };

// 場面ごとに別の配信を持ち、つながり方を別々に切り替える
const serve = (opt) => new Promise((resolve, reject) => {
  const state = { net: 'game', ...opt };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const name = rel.replace(/^monster-hero\//, '');
    if (state.miss === name) { req.socket.destroy(); return; }
    if (state.once && BOOT_FILES.includes(name) && !/[?&]retry=/.test(req.url)) { req.socket.destroy(); return; }
    if (state.stop && name === 'game-system.compiled.js') { res.writeHead(200, { 'Content-Type': 'text/javascript' }); res.end('function MonsterHeroGame(){}\nthrow new Error("途中で止まった真似");'); return; }
    if (state.net === 'off') { req.socket.destroy(); return; }
    if (state.net === 'hang') return;
    if (state.net === 'game' && /game-system\.compiled\.js$|^monster-hero\/game\//.test(rel)) { req.socket.destroy(); return; }
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(rel)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
    const wait = (state.slow && state.slow[name]) || 0;
    setTimeout(() => fs.createReadStream(file).pipe(res), wait);
  });
  server.on('error', reject);
  server.listen(0, () => { state.url = `http://localhost:${server.address().port}/monster-hero/index.html`; state.close = () => { server.closeAllConnections(); server.close(); }; resolve(state); });
});
const open = async (browser, viewport, init, opt) => {
  const net = await serve(opt);
  const context = await browser.newContext({ viewport, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
  await context.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  const page = await context.newPage();
  await page.addInitScript((saved) => { try { for (const k in saved) if (localStorage.getItem(k) === null) localStorage.setItem(k, saved[k]); } catch (e) {} }, SAVED);
  if (init) await page.addInitScript(init);
  let navs = 0;
  // framenavigated は、ゲームが起動後に使う history.pushState でも数えてしまうので、ページを本当に読み直した回数だけを数える
  page.on('domcontentloaded', () => { navs++; });
  // 取得の数は、ページが出した数で数える(配信まで来た数だと、切れた接続をブラウザの通信の層が自分で張り直した分まで入る)
  const log = [];
  page.on('request', (q) => { const n = new URL(q.url()).pathname.replace(/^\/monster-hero\//, ''); if (BOOT_FILES.includes(n)) log.push(n); });
  await page.goto(net.url, { waitUntil: 'commit' });
  if (opt && opt.boots) { await page.locator('.mhb-start').waitFor({ timeout: 90000 }); return { net, page, log, navs: () => navs, close: async () => { await context.close(); net.close(); } }; }
  await page.waitForFunction(() => /読み込みに失敗しました/.test((document.getElementById('loading') || {}).innerText || ''), null, { timeout: 90000, polling: 200 });
  return { net, page, log, navs: () => navs, close: async () => { await context.close(); net.close(); } };
};
const shot = async (page, name) => { if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, name + '.png') }); } };
const ready = (page) => page.waitForFunction((s) => { const b = document.querySelector(s); return b && !b.disabled && /まだつながりません/.test(b.parentNode.innerText); }, BTN, { timeout: 25000, polling: 100 });

const layout = async (browser, name, viewport) => {
  const s = await open(browser, viewport);
  const m = await s.page.evaluate((sel) => {
    const l = document.getElementById('loading'), b = document.querySelector(sel), r = b.getBoundingClientRect(), t = b.previousSibling.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return { text: b.previousSibling.innerText, label: b.innerText, hit: hit === b, h: r.height, inside: t.top >= 0 && t.left >= 0 && t.right <= innerWidth && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && l.scrollWidth <= innerWidth, apart: r.top - t.bottom, word: b.previousSibling.querySelector('span').getClientRects().length === 1 && b.previousSibling.querySelector('span').offsetHeight < 30 };
  }, BTN);
  check(`① ${name}: 今までの案内とボタンが画面の中に出て、押せる`, m.text === TEXT && m.label === 'もう1度読み込む' && m.hit && m.h >= 44 && m.inside && m.apart >= 8 && m.word, JSON.stringify(m));
  await shot(s.page, `after-${name}`);
  s.net.net = 'off';
  await s.page.click(BTN); await ready(s.page);
  const fit = await s.page.evaluate((sel) => { const n = document.querySelector(sel).nextSibling.getBoundingClientRect(); return n.bottom <= innerHeight && n.left >= 0 && n.right <= innerWidth && n.height <= 41; }, BTN);
  check(`② ${name}: 「まだつながりません」の字も画面の中に収まる`, fit);
  await shot(s.page, `after-${name}-offline`);
  await s.close();
};

const recover = async (browser) => {
  const s = await open(browser, { width: 390, height: 844 });
  const y = () => s.page.evaluate((sel) => document.querySelector(sel).getBoundingClientRect().top, BTN);
  const before = await y();
  s.net.net = 'off';
  let ok = true;
  for (let i = 0; i < 5; i++) {
    await s.page.evaluate((sel) => { const b = document.querySelector(sel); b.nextSibling.textContent = ''; b.click(); b.click(); }, BTN);
    await ready(s.page).catch(() => { ok = false; });
  }
  check('② 電波が無いまま何度押しても、この画面のままで、また押せる', ok && s.navs() === 1, `開き直し ${s.navs() - 1} 回`);
  check('② 案内は出たまま・ボタンの位置も動かない', (await s.page.evaluate((sel) => document.querySelector(sel).previousSibling.innerText, BTN)) === TEXT && Math.abs((await y()) - before) < 1);
  s.net.net = 'game';
  await s.page.evaluate((sel) => document.querySelector(sel).click(), BTN);
  for (let i = 0; i < 300 && s.navs() < 2; i++) await s.page.waitForTimeout(100);
  await s.page.waitForSelector(BTN, { timeout: 90000 });
  check('② 開き直しても本体がまだ届かないときは、もう1度この画面とボタンが出る', s.navs() === 2);
  s.net.net = 'ok';
  await s.page.evaluate((sel) => { const b = document.querySelector(sel); b.click(); b.click(); }, BTN);
  const start = s.page.locator('.mhb-start');
  await start.waitFor({ timeout: 90000 });
  check('③ 電波が戻って押すと、1回だけ開き直して「TAP TO START」が出る', s.navs() === 3, `開き直し ${s.navs() - 1} 回`);
  await start.dispatchEvent('pointerdown');
  await waitTitle(s.page, { timeout: 30000 }); // 円盤石の扉の形では、扉が開いてゲームに入った所
  check('③ そのまま押すとタイトルへ進む', true);
  const kept = await s.page.evaluate((keys) => keys.map((k) => localStorage.getItem(k)), Object.keys(SAVED));
  check('③ 保存データは変わっていない', JSON.stringify(kept) === JSON.stringify(Object.values(SAVED)), JSON.stringify(kept));
  await s.close();
};

const hang = async (browser) => {
  const s = await open(browser, { width: 390, height: 844 });
  s.net.net = 'hang';
  await s.page.click(BTN);
  check('④ 確かめているあいだは押せない形になり、字で分かる', await s.page.evaluate((sel) => { const b = document.querySelector(sel); return b.disabled && /確かめています/.test(b.nextSibling.innerText); }, BTN));
  const ok = await ready(s.page).then(() => true, () => false);
  check('④ 返事が来ないときも、待ち切ったらまた押せる', ok && s.navs() === 1);
  await s.close();
};

const noButton = async (browser) => {
  const s = await open(browser, { width: 390, height: 844 }, () => {
    const make = Document.prototype.createElement;
    Document.prototype.createElement = function (tag) { if (String(tag).toLowerCase() === 'button') throw new Error('作れない端末の真似'); return make.apply(this, arguments); };
  });
  check('⑤ ボタンを作れなくても、今までの案内は出る', await s.page.evaluate((t) => document.getElementById('loading').innerText.trim() === t && !document.querySelector('[data-boot-retry]'), TEXT));
  await s.close();
};

const missing = async (browser, name) => {
  const s = await open(browser, { width: 390, height: 844 }, null, { net: 'ok', miss: name });
  const m = await s.page.evaluate((sel) => ({ text: document.querySelector(sel).previousSibling.innerText, game: typeof MonsterHeroGame, keys: Object.keys(localStorage).filter((k) => /^mh_/.test(k)).sort() }), BTN);
  const tries = s.log.filter((n) => n === name).length;
  check(`⑥ ${name} が届かないと、本体を始めずに案内とボタンが出る`, m.text === TEXT && m.game === 'undefined' && tries === 2 && JSON.stringify(m.keys) === JSON.stringify(Object.keys(SAVED).sort()), JSON.stringify({ ...m, tries }));
  await s.close();
};
const boots = async (browser, label, opt, more) => {
  const s = await open(browser, { width: 390, height: 844 }, opt.init || null, { net: 'ok', boots: true, ...opt });
  const styled = await s.page.evaluate(() => [...document.querySelectorAll('link[href^="tailwind.css"]')].some((l) => l.media === 'all' && l.sheet));
  const why = more ? more(s.log) : '';
  check(label, styled && !why && s.navs() === 1, `CSS ${styled} ${why}`);
  await s.close();
};
const stopped = async (browser) => {
  const s = await open(browser, { width: 390, height: 844 }, null, { net: 'ok', stop: true });
  check('⑩ 本体が途中で止まったときも、案内とボタンが出る', await s.page.evaluate((sel) => !!document.querySelector(sel), BTN));
  await s.close();
};
const noRewrite = async (browser) => {
  const s = await open(browser, { width: 390, height: 844 }, () => { Document.prototype.write = function () {}; }, { net: 'ok', once: true });
  check('⑥ 入れ直しが効かない端末でも、欠けたまま進まずに案内とボタンが出る', await s.page.evaluate((sel) => !!document.querySelector(sel) && typeof MonsterHeroGame === 'undefined', BTN));
  await s.close();
};
// よその JS を、起動の途中の早い所と遅い所で足して失敗させる
const foreign = () => {
  const add = () => { const x = document.createElement('script'); x.src = '/foreign.js'; x.onerror = () => { window.__foreignFailed = (window.__foreignFailed || 0) + 1; }; (document.head || document.documentElement).appendChild(x); };
  const seen = new Set();
  new MutationObserver(() => { for (const id of ['loading', 'root']) if (!seen.has(id) && document.getElementById(id)) { seen.add(id); add(); } }).observe(document, { childList: true, subtree: true });
  [0, 100, 300, 800].forEach((ms) => setTimeout(add, ms));
};
// 画像・CSS・フォント・枠を、起動の途中の色々な時に足して失敗させる
const foreignArt = () => {
  if (window.top !== window) return; // 足した枠の中では増やさない
  const add = () => {
    if (!document.documentElement) return;
    const make = (tag, set) => { const x = document.createElement(tag); Object.assign(x, set); (document.head || document.documentElement).appendChild(x); };
    make('img', { src: '/ad/banner.png' }); make('link', { rel: 'stylesheet', href: '/ad/ad.css' }); make('iframe', { src: '/ad/frame.html' });
    make('link', { rel: 'preload', as: 'script', href: '/ad/ad.js' });
    make('style', { textContent: '@font-face{font-family:adfont;src:url(/ad/x.woff2)} html{font-family:adfont}' });
  };
  [0, 50, 100, 200, 400, 800].forEach((ms) => setTimeout(add, ms));
};
const twice = (log) => BOOT_FILES.filter((n) => log.filter((x) => x === n).length !== 1).join(' ');

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  check('起動の JS はどれも vendor/ か data/ にある(取り直しの対象から漏れない)', BOOT_FILES.every((n) => n === 'tailwind.css' || /^(vendor|data)\//.test(n)), BOOT_FILES.join(' '));
  check('起動で読む物の一覧が取れている', BOOT_FILES.length >= 20 && BOOT_FILES.includes('vendor/react.production.min.js') && BOOT_FILES.includes('data/assistants.js'), BOOT_FILES.join(' '));
  const jobs = [
    () => boots(browser, '⑦ どのファイルも最初の1回だけ届かないとき、取り直して「TAP TO START」まで進む', { once: true }, (log) => BOOT_FILES.filter((n) => log.filter((x) => x === n).length !== 2).join(' ')),
    () => boots(browser, '⑧ 遅いだけ(CSS 14秒・データ 6秒)なら、失敗にせず進む', { slow: { 'tailwind.css': 14000, 'data/skills.js': 6000 } }, twice),
    () => boots(browser, '⑨ ふだんは同じファイルを2回読まない', {}, twice),
    () => boots(browser, '⑪ ゲームの物でない JS が失敗しても、ふつうに始まる', { init: foreign, slow: { 'data/skills.js': 1500 } }, twice),
    () => boots(browser, '⑫ よその画像・フォント・CSS・枠が消されても、ふつうに始まる', { init: foreignArt, slow: { 'data/skills.js': 1500 } }, twice),
    () => stopped(browser), () => noRewrite(browser),
    () => recover(browser), () => hang(browser), () => noButton(browser),
    () => layout(browser, 'tate390', { width: 390, height: 844 }), () => layout(browser, 'tate320', { width: 320, height: 568 }), () => layout(browser, 'yoko844', { width: 844, height: 390 }),
  ];
  BOOT_FILES.forEach((n) => jobs.push(() => missing(browser, n)));
  // 3つずつ並べて回す
  const worker = async () => { for (let job; (job = jobs.shift());) await job().catch((e) => check('途中で止まらない', false, String((e && e.message) || e).slice(0, 300))); };
  await Promise.all([worker(), worker(), worker()]);
  await browser.close();
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng} 件` : `OK: 読み込みに失敗したときのボタン ${results.length} 件`);
  process.exit(ng ? 1 : 0);
})();
