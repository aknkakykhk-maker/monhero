#!/usr/bin/env node
// モンサクの助手で「きき」も選べるようにするデバッグの試し(追跡表 r1204-003 (2)・β3 に足す・既定は切)を実ブラウザで確かめる。2026-12-03 クラフト
//   ① 切(既定)のとき: デバッグの入口でも選べる助手はみゅあだけ・ききは「準備中」のまとめに入る(今と同じ)
//   ② デバッグ欄の切替を押すと、新しいキー mh_monsuc_dbg_kiki_v1 に '1' が入る(もう一度押すと消える)
//   ③ 入のとき: 準備画面でみゅあ・あつ・ききの3人を選べる(r1204-005 であつも)。ききを押すと「きき編」の札(題・効き・1〜3話・台本1話の台詞)
//   ④ ききで育成を始めると、途中の育成(mh_monsuc_run_v1)の助手が kiki。数ターン進めてもページのエラーが出ない
//   ⑤ ききの育成はランキングの送る中身を作らない(monsucRankRowOf が null)。みゅあの育成は今までどおり作る
// 使い方: node tools/success/monsuc-kiki-aid-browser-check.js(SHOT_DIR=<フォルダ> で撮影)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
}
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const beta4 = require('./beta4-copy'); // MSX_B4=1 … 印 monsucBeta4 を入れた写しで見る
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); const on = beta4.body(file); if (on !== null) { res.end(on); return; } fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
const SEED = () => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', '検査ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true);
  set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_inherited_unique_level_compensation_v1', true); set('mh_inherited_unique_level_compensation_pending_v1', false);
  set('mh_unlocked_monsters', ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Undine', 'Kyubi', 'Hare']);
  // β版の話と説明は見たことにする(この検査は助手の選び方だけを見る)
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
  set('mh_monsuc_beta_v1', { v: 1, seen });
  window.__mhSupabaseStubbed = true;
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) }); };

(async () => {
  const server = await serve(); const port = server.address().port;
  let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await page.addInitScript(SEED);
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  // β3 は公開済み(印 monsucBeta3 が真)。この検査が確かめるのは「公開の前・デバッグの切替で選べる」道なので、この読み込みだけ配信用JSの印を偽にする(ファイルは書き換えない)
  await require('../boot/lib/whole-game').useWholeGame(page); // 本体を切れ端でなく丸ごと読ませる(書き換えを効かせる)
  await page.route(/game-system\.compiled\.js/, async (r) => {
    const body = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'game-system.compiled.js'), 'utf8').replace('monsucBeta3: true', 'monsucBeta3: false').replace(/monsucBeta4: ?(false|!1)/, beta4.B4 ? 'monsucBeta4: true' : '$&');
    await r.fulfill({ status: 200, contentType: 'text/javascript', body });
  });
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
  const enter = async () => {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
    }
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    const entry = page.locator('[data-debug-monhero-success]');
    await entry.evaluate((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
    await entry.dispatchEvent('click');
    await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 });
    await page.waitForTimeout(400);
  };
  // 準備画面の助手の段(3つ目)まで進む
  const toAid = async () => {
    await clickText(/新しく育成を(?:始|はじ)める/); await page.waitForTimeout(300);
    await page.waitForSelector('[data-msx-scenario]', { timeout: 10000 }).catch(() => {});
    await click('[data-msx-scenario-next]');
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(250);
      if (await page.$('.v-faces')) return true;
      if (!(await click('.msx .v-ft button.go:not([disabled])'))) break;
    }
    return !!(await page.$('.v-faces'));
  };
  const backHome = async () => {
    for (let i = 0; i < 6 && !(await page.$('.msx[data-msx-view="home"]')); i++) {
      if (!(await click('.v-hd .bk')) && !(await click('.scn-hd .bk'))) break;
      await page.waitForTimeout(250);
    }
  };
  try {
    await enter();
    // ① 切
    check('切: 助手の段まで進める', await toAid());
    const offFaces = await page.$$eval('.v-faces button', (a) => a.map((b) => b.querySelector('img') && b.querySelector('img').alt));
    check('切: 選べる助手はみゅあだけ', offFaces.length === 1, offFaces.join(','));
    const soonTxt = await page.evaluate(() => (document.querySelector('.v-soon1') || {}).innerText || '');
    check('切: ほかの助手は「7人は準備中」のまま(今と同じ)', /7人は準備中/.test(soonTxt), soonTxt.replace(/\s+/g, ' '));
    await shot(page, 'kiki-01-off');
    await backHome();
    // ② 切替
    check('デバッグ欄に ききの切替がある(切)', !!(await page.$('[data-msx-dbg-kiki="off"]')));
    await click('[data-msx-dbg-kiki]'); await page.waitForTimeout(200);
    check('押すと mh_monsuc_dbg_kiki_v1 に 1 が入る', await page.evaluate(() => localStorage.getItem('mh_monsuc_dbg_kiki_v1')) === '1');
    await click('[data-msx-dbg-kiki]'); await page.waitForTimeout(200);
    check('もう一度押すと消える', await page.evaluate(() => localStorage.getItem('mh_monsuc_dbg_kiki_v1')) === null);
    await click('[data-msx-dbg-kiki]'); await page.waitForTimeout(200);
    // ③ 入
    check('入: 助手の段まで進める', await toAid());
    const onFaces = await page.$$eval('.v-faces button', (a) => a.map((b) => b.querySelector('img') && b.querySelector('img').alt));
    check('入: みゅあ・あつ・ききの3人を選べる', onFaces.length === 3 && onFaces.includes('きき') && onFaces.includes('あつ'), onFaces.join(','));
    const soon2 = await page.evaluate(() => (document.querySelector('.v-soon1') || {}).innerText || '');
    check('入: ほかの助手は5人が準備中', /5人は準備中/.test(soon2), soon2.replace(/\s+/g, ' '));
    await page.evaluate(() => { const b = [...document.querySelectorAll('.v-faces button')].find((x) => x.querySelector('img') && x.querySelector('img').alt === 'きき'); if (b) b.click(); });
    await page.waitForTimeout(300);
    const card = await page.evaluate(() => (document.querySelector('.v-card.sel') || {}).innerText || '');
    check('入: 「きき編」の札が出る', /きき編/.test(card) && /静かな特訓/.test(card) && /守りを忘れる/.test(card) && /ためらいの一撃/.test(card), card.replace(/\s+/g, ' ').slice(0, 80));
    check('入: 効き(β3 の特色「トレーニングの失敗率 −5」・疲れ15%は出さない)と台本1話の台詞', /失敗率 −5/.test(card) && !/15%/.test(card) && /あの岩に、一撃だけ/.test(card)); // r1204-008 追記9
    const imgs = await page.$$eval('.v-card.sel img', (a) => a.map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 })));
    await page.waitForTimeout(600);
    const imgs2 = await page.$$eval('.v-card.sel img', (a) => a.map((i) => ({ src: i.getAttribute('src'), ok: i.complete && i.naturalWidth > 0 })));
    check('入: ききの立ち絵と顔の絵が読める', imgs2.length >= 2 && imgs2.every((x) => x.ok && /kiki/.test(x.src)), JSON.stringify(imgs2.length ? imgs2 : imgs));
    await shot(page, 'kiki-02-on-card');
    // ④ 始める
    const goTxt = await page.evaluate(() => (document.querySelector('.msx .v-ft button.go') || {}).innerText || '');
    check('入: 次へのボタンが「きき編にする」', /きき編にする/.test(goTxt), goTxt);
    for (let i = 0; i < 6; i++) {
      await page.waitForTimeout(250);
      if (await clickText(/^(🌱 )?育成を始める( ▶)?$/)) break;
      if (!(await click('.msx .v-ft button.go:not([disabled])'))) break;
    }
    // 生まれる場面・始まりの場面を進める(押せる所を押していく)
    const runAid = () => page.evaluate(() => { try { const r = JSON.parse(localStorage.getItem('mh_monsuc_run_v1')); return r && r.s ? r.s.aid : null; } catch (e) { return null; } });
    let aid = null;
    for (let i = 0; i < 60 && !aid; i++) { await page.waitForTimeout(250); aid = await runAid(); }
    check('ききで始めた育成の助手が kiki', aid === 'kiki', String(aid));
    let turn0 = null; let turn1 = null;
    const runTurn = () => page.evaluate(() => { try { const r = JSON.parse(localStorage.getItem('mh_monsuc_run_v1')); return r && r.s ? r.s.turn : null; } catch (e) { return null; } });
    turn0 = await runTurn();
    for (let i = 0; i < 160; i++) { // 場面を送る・休む・決める を押して数ターン進める
      await page.mouse.click(195, 700).catch(() => {});
      await page.evaluate(() => {
        const care = document.querySelector('[data-msx-care-go]:not([disabled])'); if (care) { care.click(); return; } // 休む・遊ぶの画面は、下の実行ボタンで決める(木の画面は札の字も「休む」で始まり、札を押し続けて進まなかった)
        const opt = document.querySelector('.msx .v-opt:not([disabled]), .msx [data-msx-react-how]:not([disabled])'); if (opt) { opt.click(); return; } // 出来事の選択肢と「どう声をかける?」は1番上を選ぶ(選ばずに待ち、1ターンしか進んでいなかった)
        const bs = [...document.querySelectorAll('.msx button:not([disabled])')];
        const pick = bs.find((b) => /^(?:とばす|次へ|つぎへ|OK|閉じる|決定|休む|この行動にする|はい|育成を始める|進む|続ける|つづける)/.test(b.innerText.trim())) || bs.find((b) => /をする$/.test(b.innerText.trim()) || b.closest(".v-ft") && b.classList.contains("go")) || bs.find((b) => /休養|休む/.test(b.innerText));
        if (pick) pick.click();
      });
      await page.waitForTimeout(150);
      turn1 = await runTurn();
      if (turn0 != null && turn1 != null && turn1 >= turn0 + 3) break;
    }
    if (!(turn1 >= turn0 + 3)) console.log('  いまのボタン:', (await page.$$eval('.msx button', (a) => a.map((x) => x.innerText.trim().replace(/\s+/g, ' ').slice(0, 14)))).join(' | '));
    check('ききの育成で3ターン進められる', turn0 != null && turn1 != null && turn1 >= turn0 + 3, `${turn0} → ${turn1}`);
    await shot(page, 'kiki-03-play');
    // ⑤ ランキング
    const rk = await page.evaluate(() => {
      if (typeof monsucRankRowOf !== 'function') return null;
      const base = { over: 'done', stats: { life: 300, pow: 300, wise: 300, hit: 300, eva: 300, tough: 300 }, species: 'Mocchi', techs: [] };
      const row = (aid) => { try { return monsucRankRowOf({ owner: 'x', run: { ...base, aid }, ev: { power: 10000, rank: 'C', grade: 'C' }, name: 'a', colors: [], userName: 'u' }); } catch (e) { return `err:${e.message}`; } };
      return { kiki: row('kiki'), atsu: row('atsu'), mua: row('mua') };
    });
    check('ききの育成はランキングへ送る中身を作らない', !!rk && rk.kiki === null, JSON.stringify(rk && rk.kiki).slice(0, 80));
    check('あつの育成もランキングへ送る中身を作らない', !!rk && rk.atsu === null, JSON.stringify(rk && rk.atsu).slice(0, 80));
    check('みゅあの育成は今までどおり送る中身を作る', !!rk && rk.mua && typeof rk.mua === 'object', JSON.stringify(rk && rk.mua).slice(0, 80));
    check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG monsuc-kiki-aid-browser-check: ${failed} 件` : 'OK monsuc-kiki-aid-browser-check: すべて');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
