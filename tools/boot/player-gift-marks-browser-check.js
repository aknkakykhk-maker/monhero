#!/usr/bin/env node
// その人だけに届くお詫びのうち、PLAYER ID を印で見比べる物(17 の playerMarks・60 の playerMarksReady)を、本物の画面で確かめる。
// 通信は全部とめる。PLAYER ID は検査だけの作り物で、印も検査の中で作って差し替える(本物の宛先は見ない)
//   node tools/boot/player-gift-marks-browser-check.js        OUT=<出す所> を付けると写真も撮る
// 見ること: ①ID が合う端末にだけ1件届き、受け取ると持っていた枚数にちょうど1000枚足される(0枚・987枚) ②起動し直しても・引き継いでも二度入らない
//   ⑤宛先を後から足しても、先の人に二度届かない  ③ID が違う・印が空・計算できない端末には出ない ④書けなかった時に、券もギフトも失われない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.env.OUT || '';
const quiet = require('./quiet-boot-seed'), { passBoot } = require('./pass-boot'), { markOf, saltOf } = require('../player-gift-mark');
let ng = 0, patched = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail !== undefined && !pass ? ` — ${JSON.stringify(detail)}` : ''}`); if (!pass) ng++; };
const GIFT = 'gift_player_compensation_20261227_session_ticket', MINE = 'MH-TEST-AAAA', OTHER = 'MH-TEST-BBBB', MARK = markOf(MINE, saltOf(GIFT));
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8');
const marks = ((/playerMarks: \[([^\]]*)\]/.exec(src) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean);
ok('印は16進64字だけ(ID がそのまま入っていない)', marks.every((m) => /^'[0-9a-f]{64}'$/.test(m)), marks.length);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = (list) => http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  if (!/\.js$/.test(file)) { fs.createReadStream(file).pipe(res); return; }
  const text = fs.readFileSync(file, 'utf8'), re = /playerMarks: \[[^\]]*\]/; if (re.test(text)) patched++;
  res.end(text.replace(re, `playerMarks: ${JSON.stringify(list)}`));
});
const seed = ({ id, tickets, disk }) => {
  window.__mhSupabaseStubbed = true; window.__derive = 0;
  // 決まった保存だけを断る(空きが無い端末のまね)。refuse は「キー」か「キー|中身の一部」
  const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { const [key, part] = (sessionStorage.getItem('pg-refuse') || '').split('|'); if (k === key && String(v).includes(part || '')) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
  if (sessionStorage.getItem('pg-nocrypto')) Object.defineProperty(crypto, 'subtle', { value: undefined });
  else { const d = SubtleCrypto.prototype.deriveBits; SubtleCrypto.prototype.deriveBits = function (...a) { window.__derive++; return d.apply(this, a); }; }
  if (localStorage.getItem('pg-seeded')) return;
  if (disk) { Object.entries(disk).forEach(([k, v]) => localStorage.setItem(k, v)); return; }
  localStorage.setItem('pg-seeded', '1'); localStorage.setItem('mh_player_id', id);
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user'); put('mh_owned_items', tickets ? { session_ticket: tickets, dye_mock: 3 } : { dye_mock: 3 });
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
};
const open = async (browser, port, { size = [390, 844], id = MINE, tickets = 0, disk = null, init = '' } = {}) => {
  const errors = [], ctx = await browser.newContext({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  if (init) await page.addInitScript(init);
  await page.addInitScript(seed, { id, tickets, disk }); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  const until = async (fn, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(100); } return false; };
  const saved = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k), mine = async () => (await saved('mh_gifts') || []).filter((g) => g.id === GIFT), held = async () => (await saved('mh_owned_items') || {}).session_ticket || 0;
  const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
  const boot = async (expect) => {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 });
    await page.waitForTimeout(1500); for (let i = 0; i < 8 && await close(); i++) await page.waitForTimeout(250);
    if (expect) await until(async () => (await mine()).length > 0); else await page.waitForTimeout(6000);
    return page.evaluate(() => window.__derive);
  };
  const refuse = (what) => page.evaluate((w) => sessionStorage.setItem('pg-refuse', w), what);
  const gifts = async () => { await page.locator('[data-home-side-gift]').first().click(); await page.waitForSelector('.rfb-gift', { timeout: 15000 }); return page.locator('.rfb-gift').filter({ hasText: 'セッション券' }).filter({ hasText: '×1,000' }); };
  const disks = () => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)])));
  return { ctx, page, errors, until, saved, mine, held, boot, refuse, gifts, disks };
};
const deliver = async (browser, port, size, tickets) => {
  const t = await open(browser, port, { size, tickets }), tag = `①[${size.join('x')}・${tickets}枚から]`;
  const before = await (async () => { await t.boot(true); return t.disks(); })(), first = await t.mine();
  ok(`${tag} ID が合う端末に、1件届く`, first.length === 1 && !first[0].claimedAt, first);
  ok(`${tag} 届いた物に、宛先の印が残らない`, !/playerMarks|markSalt|playerIds/.test(JSON.stringify(first)) && !JSON.stringify(first).includes(MARK));
  const card = await t.gifts(), words = (await card.first().innerText()).replace(/\s+/g, '');
  ok(`${tag} 札に「お詫びのしるし」「セッション券」「×1,000」が出る`, await card.count() === 1 && /お詫びのしるし/.test(words), words);
  if (OUT) { await t.page.waitForTimeout(600); await t.page.screenshot({ path: path.join(OUT, `marks-${size.join('x')}.png`) }); }
  await card.locator('button').filter({ hasText: '受け取る' }).click();
  ok(`${tag} 受け取ると ${tickets + 1000} 枚になり、ほかの持ち物は変わらない`, await t.until(async () => await t.held() === tickets + 1000) && (await t.saved('mh_owned_items')).dye_mock === 3, await t.saved('mh_owned_items'));
  await t.until(async () => !!(await t.mine())[0].claimedAt);
  const derive = await t.boot(false), after = await t.mine();
  ok(`② ${tag} 起動し直しても、二度入らず、計算もしない`, after.length === 1 && !!after[0].claimedAt && await t.held() === tickets + 1000 && derive === 0, { after, derive });
  const done = await t.disks(); ok(`${tag} 実行時エラーが出ない`, !t.errors.length, t.errors.slice(0, 2)); await t.ctx.close();
  if (!tickets) return;
  const moved = await open(browser, port, { disk: done }); await moved.boot(false);
  ok('② 受け取った後の保存を、別の端末へ引き継いでも増えない', (await moved.mine()).length === 1 && await moved.held() === tickets + 1000, await moved.held()); await moved.ctx.close();
  const back = await open(browser, port, { disk: before }); await back.boot(false);
  ok('② 受け取る前の控えへ戻すと、未受取の1件だけが在り、枚数も前のまま', (await back.mine()).length === 1 && !(await back.mine())[0].claimedAt && await back.held() === tickets, await back.held()); await back.ctx.close();
};
// 1人目だけで出した後に、同じ1件へ2人目の印を足した版になっても、1人目には二度届かず、2人目には届く
const addLater = async (browser, onePort, bothPort) => {
  const a = await open(browser, onePort, { tickets: 5 }), b = await open(browser, onePort, { id: OTHER });
  await Promise.all([a.boot(true), b.boot(false)]);
  ok('⑤ 1人目だけの版: 1人目に届き、2人目には届かない', (await a.mine()).length === 1 && (await b.mine()).length === 0);
  await (await a.gifts()).locator('button').filter({ hasText: '受け取る' }).click(); await a.until(async () => await a.held() === 1005 && !!(await a.mine())[0].claimedAt);
  const a2 = await open(browser, bothPort, { disk: await a.disks() }), b2 = await open(browser, bothPort, { disk: await b.disks() }); await a.ctx.close(); await b.ctx.close();
  await Promise.all([a2.boot(false), b2.boot(true)]);
  ok('⑤ 2人目を足した版: 受け取り済みの1人目には二度届かず、枚数も変わらない', (await a2.mine()).length === 1 && !!(await a2.mine())[0].claimedAt && await a2.held() === 1005, await a2.held());
  ok('⑤ 2人目を足した版: 2人目に1件届く', (await b2.mine()).length === 1); await a2.ctx.close(); await b2.ctx.close();
};
const none = async (browser, port, name, opt, derived) => {
  const t = await open(browser, port, opt), n = await t.boot(false);
  ok(`③[${name}] 届かず、ふつうに遊べる`, (await t.mine()).length === 0 && ((await t.saved('mh_gifts')) || []).length > 0 && n === derived && !t.errors.length, { n, mine: await t.mine(), errors: t.errors.slice(0, 2) }); await t.ctx.close();
};
const broken = async (browser, port) => {
  const t = await open(browser, port, { tickets: 7, init: `if(!sessionStorage.getItem('pg-once')){sessionStorage.setItem('pg-once','1');sessionStorage.setItem('pg-refuse','mh_gifts|${GIFT}');}` });
  await t.boot(false); ok('④ ギフトが保存できない時は、届かず、ほかのギフトも減らない', (await t.mine()).length === 0 && ((await t.saved('mh_gifts')) || []).length > 0);
  await t.refuse(''); await t.boot(true); ok('④ 次の起動で、1件届く', (await t.mine()).length === 1);
  for (const [name, what] of [['持ち物', 'mh_owned_items|1007'], ['ギフト', 'mh_gifts|']]) {
    const card = await t.gifts(); await t.refuse(what); await card.locator('button').filter({ hasText: '受け取る' }).click(); await t.page.waitForTimeout(1500);
    ok(`④ 受け取りの途中で${name}が書けない時は、券は増えず、ギフトは未受取のまま残る`, await t.held() === 7 && (await t.mine()).length === 1 && !(await t.mine())[0].claimedAt, { held: await t.held(), mine: await t.mine() });
    await t.refuse(''); await t.boot(true);
  }
  await (await t.gifts()).locator('button').filter({ hasText: '受け取る' }).click();
  ok('④ 書けるようになってから受け取ると、ちょうど1000枚増える', await t.until(async () => await t.held() === 1007), await t.held()); await t.ctx.close();
};
(async () => {
  const { chromium } = require('playwright'), on = serve([MARK, 'f'.repeat(64)]), empty = serve([]), one = serve([MARK]), both = serve([MARK, markOf(OTHER, saltOf(GIFT))]); for (const s of [one, both]) await new Promise((r) => s.listen(0, r)); await new Promise((r) => on.listen(0, r)); await new Promise((r) => empty.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), port = on.address().port;
  try {
    const jobs = [() => addLater(browser, one.address().port, both.address().port), () => deliver(browser, port, [390, 844], 987), () => broken(browser, port), () => deliver(browser, port, [320, 568], 0), () => none(browser, port, 'ID が違う', { id: OTHER }, 1), () => none(browser, empty.address().port, '印が空', {}, 0),
      () => none(browser, port, '計算できない端末', { init: "sessionStorage.setItem('pg-nocrypto','1')" }, 0)];
    const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); };
    await Promise.all([work(), work(), work()]);
    ok('配信物の印を差し替えられた', patched > 0);
  } finally { await browser.close(); [on, empty, one, both].forEach((s) => s.close()); }
  console.log(ng ? `\nNG ${ng} 件` : 'すべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
