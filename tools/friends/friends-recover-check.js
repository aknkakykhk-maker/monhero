#!/usr/bin/env node
// フレンド画面の、申請の結果の見え方と、通信が切れて戻った時の立ち直りを、実際のブラウザで確かめる(2026-12-26 の点検)。
//
//   node tools/friends/friends-recover-check.js        (先に node tools/build.js。SHOTS=<フォルダ> で撮影も残す)
//
// 通信はすべて偽サーバー(fake-friends-server.js)へ差し替える。本物にはつながない。
//   ① コードで申請した結果(成功・失敗)が、押したボタンの下の見える所に出る。成功したら「送った申請を見る」で申請の一覧へ進める(縦320・縦390・横844)
//   ② 検索中にフレンドが6人から5人に減っても、検索をやめられる
//   ③ 初回の読み込みに失敗しても、読み込み直せば自分のコードが出る
//   ④ 招待リンクの相手を確かめる途中で通信が切れたら、コード違いとは別の文と「もう1度確かめる」が出て、押すと申請の確認が出る
//   ⑤ メモとお気に入りを変えても、ほかの人の分は減らない
//   ⑥ ランキング(ブリーダーLv)で顔のアイコンを押すと申請の確認が出る。画面の案内も「顔のアイコン」
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const { createFakeFriendsServer } = require('./fake-friends-server');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
const INPUT = 'input[aria-label="相手のフレンドコード"]';

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  // friends … はじめからいるフレンドの数 / search … URL の後ろ(招待リンク) / store … 端末に入れておく物
  const open = async (w, h, { friends = 0, search = '', store = {}, down = () => false } = {}) => {
    const fake = createFakeFriendsServer(), net = { down };
    const at = () => new Date().toISOString();
    const person = (id, name) => fake.db.breeder_profiles.push({ breeder_id: id, user_name: name, icon: null, profile_frame: null, updated_at: at() });
    fake.db.friend_codes.push({ breeder_id: 'other-add', friend_code: 'AAAA2222', created_at: at() }); person('other-add', '追加の人');
    for (let i = 0; i < friends; i++) { person(`fr${i}`, i ? `なかま${i}` : 'さがす人'); fake.db.friend_links.push({ requester_id: 'self-user', target_id: `fr${i}`, status: 'accepted', blocked_by: null, created_at: at(), updated_at: at() }); }
    const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
    page.setDefaultTimeout(15000);
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((extra) => {
      window.__mhSupabaseStubbed = true;
      const put = (k, v) => { if (localStorage.getItem(k) == null) localStorage.setItem(k, JSON.stringify(v)); };
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_breeder_id_v1', 'self-user'); put('mh_assistant_selected_v1', 'mua');
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1']) put(k, true);
      put('mh_inherited_unique_level_compensation_pending_v1', false);
      Object.keys(extra).forEach((k) => put(k, extra[k]));
    }, store);
    for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[f]());
    await page.route((u) => u.hostname !== 'localhost', (route) => {
      const req = route.request(), url = req.url(), json = (status, body) => route.fulfill({ status, contentType: 'application/json', body: body === undefined ? '' : JSON.stringify(body) });
      if (/\/functions\/v1\//.test(url)) return json(503, {}); // 助手の中継。本物の AI は呼ばない
      if (/\/rpc\/friend/.test(url)) return net.down(url) ? route.abort() : json(404, { code: 'PGRST202' });
      if (/\/rest\/v1\/friend_/.test(url) || /\/rest\/v1\/breeder_profiles\?.*breeder_id=in\./.test(url)) {
        if (net.down(url)) return route.abort();
        const out = fake.handle(url, req.method(), req.postData()); return json(out.status, out.body);
      }
      if (/\/rest\/v1\/breeder_levels/.test(url) && req.method() === 'GET') return json(200, /offset=0/.test(url) ? [{ breeder_id: 'other-add', user_name: '追加の人', level: 50, icon: null, profile_frame: null, updated_at: at() }] : []);
      return json(200, []);
    });
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html${search}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    if (!search) {
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      for (let i = 0; i < 8; i++) {
        const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
        if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
        await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
      }
    }
    const tap = (text) => page.evaluate((t) => { const b = [...document.querySelectorAll('button')].filter((x) => x.innerText.replace(/\s/g, '').includes(t)).pop(); if (b) b.click(); return !!b; }, text);
    const enter = async () => {
      await page.evaluate(() => document.querySelector('.mh-home-player').click());
      await page.locator('[data-profile-friends]').waitFor(); await page.evaluate(() => document.querySelector('[data-profile-friends]').click());
      await page.waitForFunction(() => { const e = document.querySelector('[data-friends-phase]'); return e && e.dataset.friendsPhase !== 'loading'; }); await page.waitForTimeout(400);
    };
    const shot = async (n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${n}-${w}.png`) }); } };
    return { page, net, fake, errors, tap, enter, shot };
  };
  const saved = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key);
  const jobs = [];
  for (const [w, h] of [[320, 568], [390, 844], [844, 390]]) jobs.push(async () => {
    const { page, tap, enter, errors, shot } = await open(w, h);
    await enter(); await tap('追加'); await page.waitForTimeout(300);
    const send = async (code) => {
      await page.fill(INPUT, code); await tap('フレンド申請を送る'); await page.waitForTimeout(900);
      return page.evaluate((sel) => {
        const box = document.querySelector(sel).closest('.overflow-y-auto').getBoundingClientRect(), el = document.querySelector('[data-friend-code-result]');
        if (!el) return { text: 'なし', ok: false };
        const r = el.getBoundingClientRect(); return { text: el.innerText.replace(/\s+/g, ' '), ok: r.top >= box.top - 1 && r.bottom <= box.bottom + 1 };
      }, INPUT);
    };
    const ng = await send('ZZZZ9999'); check(`① ${w}×${h}: 見つからない時の案内が、ボタンの下の見える所に出る`, ng.ok && /見つかりません/.test(ng.text), ng.text);
    const okay = await send('AAAA2222'); check(`① ${w}×${h}: 送れた知らせが、ボタンの下の見える所に出る`, okay.ok && /送りました/.test(okay.text), okay.text);
    await shot('sent');
    await page.locator('[data-friend-code-sent]').dispatchEvent('click'); await page.waitForTimeout(300);
    const list = await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '));
    check(`① ${w}×${h}: 「送った申請を見る」で、送った相手が出る`, /送った申請/.test(list) && /追加の人/.test(list) && !errors.length, errors.join());
  });
  jobs.push(async () => {
    const { page, tap, enter, errors, shot } = await open(320, 568, { friends: 6 });
    await enter(); await page.fill('[data-friend-search]', 'さがす'); await page.waitForTimeout(200);
    await page.evaluate(() => document.querySelector('[data-friend-row]').click()); await page.waitForTimeout(600);
    await tap('フレンドを解除'); await page.waitForTimeout(300); await tap('解除する'); await page.waitForTimeout(1200);
    await shot('search');
    const field = await page.locator('[data-friend-search]').count();
    await page.locator('[data-friend-search-clear]').dispatchEvent('click').catch(() => {}); await page.waitForTimeout(300);
    const rows = await page.locator('[data-friend-row]').count();
    check('② 検索中に5人へ減っても検索欄が残り、やめると5人とも出る', field === 1 && rows === 5 && !errors.length, `検索欄 ${field}・行 ${rows} ${errors.join()}`);
  });
  jobs.push(async () => {
    const { page, net, tap, enter, errors, shot } = await open(320, 568, { down: () => true });
    await enter();
    const phase = await page.evaluate(() => document.querySelector('[data-friends-phase]').dataset.friendsPhase);
    net.down = () => false; await tap('もう1度読み込む'); await page.locator('[data-friends-phase="ready"]').waitFor(); await tap('フレンドを追加する');
    const code = (await page.locator('[data-friend-code]').innerText()).trim(); await shot('code');
    check('③ 初回に失敗しても、読み込み直せば自分のコードが出て、コピーと招待を押せる', phase === 'error' && /^[A-Z0-9]{4}-?[A-Z0-9]{4}$/.test(code) && !(await page.locator('[data-friend-share-link]').isDisabled()) && !errors.length, `${phase} → ${code} ${errors.join()}`);
  });
  for (const step of ['コードを引く時', '相手の名前を読む時']) jobs.push(async () => {
    let found = false;
    const { page, net, errors, shot } = await open(390, 844, { search: '?friend=AAAA2222', down: (url) => { if (/friend_code=eq/.test(url)) { found = true; return step === 'コードを引く時'; } return found && /breeder_profiles/.test(url); } });
    await page.locator('[data-friends-phase="ready"]').waitFor({ timeout: 25000 });
    const again = page.locator('[data-friend-invite-retry]'); await again.waitFor().catch(() => {});
    const text = await page.evaluate(() => document.body.innerText); await shot('invite');
    net.down = () => false; await again.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(1200);
    const asked = await page.evaluate(() => /追加の人さんにフレンド申請しますか/.test(document.body.innerText));
    check(`④ 招待の途中(${step})で通信が切れたら、もう1度確かめられて、申請の確認が出る`, /招待の相手を確かめられませんでした/.test(text) && !/見つかりません/.test(text) && asked && !errors.length, errors.join());
  });
  jobs.push(async () => {
    const { page, tap, enter, errors } = await open(390, 844, { friends: 2, store: { mh_friend_notes_v1: { fr0: 'はじめのメモ' }, mh_friend_favorites_v1: ['fr0'] } });
    const keys = await page.evaluate(() => [FRIEND_NOTES_KEY, FRIEND_FAVORITES_KEY]);
    await page.evaluate(([n, f]) => { localStorage.setItem(n, JSON.stringify({ fr0: 'はじめのメモ' })); localStorage.setItem(f, JSON.stringify(['fr0'])); }, keys);
    await enter();
    await page.evaluate(([n, f]) => { localStorage.setItem(n, JSON.stringify({ fr0: 'はじめのメモ', x9: 'あとのメモ' })); localStorage.setItem(f, JSON.stringify(['x9', 'fr0'])); }, keys);
    await page.evaluate(() => document.querySelector('[data-friend-row="fr1"] [data-friend-star]').click()); await page.waitForTimeout(400);
    const fav = await saved(page, keys[1]);
    await page.evaluate(() => document.querySelector('[data-friend-row="fr1"]').click()); await page.waitForTimeout(700);
    const edit = page.locator('[data-friend-note-edit], [data-friend-note]').first(); await edit.dispatchEvent('click'); await page.waitForTimeout(300);
    const field = page.locator('input[data-friend-note-input], [data-friend-note-input] input, input[aria-label*="メモ"]').first(); await field.fill('あたらしい'); await tap('保存'); await page.waitForTimeout(400);
    const notes = await saved(page, keys[0]);
    check('⑤ お気に入りとメモを変えても、ほかの人の分は減らない', fav.length === 3 && notes.fr0 === 'はじめのメモ' && notes.x9 === 'あとのメモ' && notes.fr1 === 'あたらしい' && !errors.length, `${JSON.stringify(fav)} ${JSON.stringify(notes)} ${errors.join()}`);
  });
  jobs.push(async () => {
    const { page, tap, enter, errors } = await open(390, 844);
    await enter(); await tap('追加'); await page.waitForTimeout(300);
    const guide = await page.evaluate(() => /ランキングで顔のアイコンをタップしても/.test(document.body.innerText));
    await tap('プロフィールへ戻る'); await page.waitForTimeout(400); await tap('ホーム'); await page.waitForTimeout(700);
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).dispatchEvent('click'); await page.waitForTimeout(900);
    await tap('ランキング'); await page.waitForTimeout(900); await tap('ブリーダーLv');
    const row = page.locator('[data-ranking-kind="breeder"]').first(); await row.waitFor();
    const asks = () => page.evaluate(() => /追加の人.{0,4}に.{0,4}フレンド申請/.test(document.body.innerText.replace(/\s+/g, '')));
    await row.locator('b').first().dispatchEvent('click'); await page.waitForTimeout(400); const byName = await asks();
    await row.locator('[data-friend-candidate]').dispatchEvent('click'); await page.waitForTimeout(400); const byFace = await asks();
    console.log(`… 名前を押した時の確認: ${byName ? '出る' : '出ない'}`);
    check('⑥ 案内が「顔のアイコン」で、顔を押すと申請の確認が出る', guide && byFace && !errors.length, errors.join());
  });
  try {
    for (let i = 0; i < jobs.length; i += 5) (await Promise.allSettled(jobs.slice(i, i + 5).map((j) => j()))).forEach((r) => { if (r.status === 'rejected') check('途中で止まらない', false, String(r.reason).slice(0, 300)); });
  } finally { await browser.close(); server.close(); }
  if (failed) { console.log(`NG ${failed}件`); process.exit(1); }
  console.log('OK: フレンド画面の結果の見え方と立ち直り');
})().catch((e) => { console.error(e); process.exit(1); });
