// プロフィールの関係図から「この2人に贈る」「引き合わせる」(2026-12-26 r1223-1002)を、実際に押して確かめる
//   node tools/assistant/life-pair-gift-browser-check.js                検査
//   node tools/assistant/life-pair-gift-browser-check.js --shots <dir>  止め絵も撮る(縦390・縦320・横844)
//   ① 関係図のいちばん上に、次の Lv にいちばん近い2人が出る
//   ② 「引き合わせる」を続けて2回押しても、予約は1組。予約したら、ほかの組の「引き合わせる」も押せない
//   ③ 「この2人に贈る」は確かめの窓を開くだけ。キャンセルなら持ち物・友情・仲良し度・1日の回数が変わらない
//   ④ 「贈る」を続けて2回押しても、減る道具・上がる量・ミッションの数・1日の回数は1回分
//   ⑤ 持っていない道具を買って贈ると、ビートPは値段ぶんだけ1回引かれる
//   ⑥ 1日3回で止まる。同じ道具は1日1回
//   ⑧ 助手ライフの「友情」: 最初の表示で「会わせる」が下のタブに隠れず押せる(縦390・切り欠きのある縦390・縦320・横844)。押すと「予約済み」
//   ⑨ 保存できない時は、品物も友情も前のまま・演出なし・「保存できませんでした」が出る。空いたら、そのまま贈れる
//   ⑩ もう1つの窓が先に持ち物を書いていたら、この窓からは贈れず、端末の中身は変わらない
//   ⑦ 字が切れない・はみ出さない・「贈る」が送らずに押せる / ページのエラーが出ない
const { eachPage } = require('../browser/each-page'); // 同時に開く画面は3つまで・混んでいれば減らす(ほかの検査を遅くしない)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = 9263;
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require('../boot/quiet-boot-seed');
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk } = require('./life-browser-shared');
const at = process.argv.indexOf('--shots'), shotDir = at > 0 ? path.resolve(process.argv[at + 1]) : null;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const PAIR = 'kiki-mua';
const twice = (page, sel) => page.locator(sel).first().evaluate(b => { b.click(); b.click(); });
const state = (page) => page.evaluate(() => {
  const get = (k) => JSON.parse(localStorage.getItem(k) || 'null');
  const [a, b] = ['kiki', 'mua'];
  return { owned: get('mh_owned_items'), beatP: Number(get('mh_rhythm_event_points_v1')), day: get('mh_assistant_life_gift_day_v1'),
    peer: assistantPeerPoints(ASSISTANT_PEER_STORE.state, a, b), bond: [a, b].map(assistantLifeBondPointsOf), left: assistantLifeGiftLeft(ASSISTANT_PEER_STORE.state),
    intro: ASSISTANT_LIFE_STORE.state.life.nudges.introduce, itemUse: (get('mh_missions') || get('mh_missions_v1') || {}).daily?.itemUse ?? null };
});
const expected = (page, kind) => page.evaluate((k) => {
  const amt = assistantLifeGiftAmounts(k, ['kiki', 'mua']);
  return { player: amt.player, peer: assistantPeerGainState(ASSISTANT_PEER_STORE.state, 'kiki', 'mua', 'lifeItem', assistantPeerDayKey(), { ...(assistantLifeGainOptsNow() || {}), amount: amt.peer }).gained };
}, kind);
const cut = (page, sel) => page.evaluate((s) => {
  const box = document.querySelector(s); if (!box) return ['見つからない'];
  const ng = [];
  for (const el of box.querySelectorAll('p,span,b,button,div')) {
    if (!el.getClientRects().length || !el.textContent.trim()) continue;
    const r = el.getBoundingClientRect();
    if (r.left < -1 || r.right > innerWidth + 1) ng.push(el.textContent.trim().slice(0, 16));
    if (el.children.length === 0 && getComputedStyle(el).overflow !== 'visible' && el.scrollWidth > el.clientWidth + 1 && !el.classList.contains('truncate')) ng.push(`切れる「${el.textContent.trim().slice(0, 16)}」`);
  }
  return [...new Set(ng)];
}, sel);

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const toMap = async (page) => {
    await page.locator('[aria-label="プロフィールを開く"]').first().click();
    // 飾り枠をもらった知らせ(プロフィールを開いた時に1回だけ)を送ってから、「助手」の扉を押す
    for (let i = 0; i < 12 && !await page.locator('[data-assistant-peer-map]').count(); i++) {
      await page.getByRole('button', { name: /^(次へ|閉じる|OK|わかった！?|分かった！?)$/ }).last().click({ timeout: 700 }).catch(() => {});
      await page.locator('[data-profile-door="assistant"]').first().click({ timeout: 700 }).catch(() => {});
    }
    await page.locator('[data-assistant-peer-map]').waitFor();
  };
  const open = async (w, h, { life = false, inset = false } = {}) => {
    const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: shotDir ? 2 : 1, timezoneId: 'Asia/Tokyo' })).newPage();
    page.on('pageerror', e => errors.push(`${w}x${h}: ${e}`));
    if (inset) await (await page.context().newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 47, bottom: 34, left: 0, right: 0 } });
    if (life) await page.addInitScript(() => { localStorage.setItem('mh_assistant_life_ui_v2', 'true'); });
    await page.clock.setFixedTime(new Date('2026-12-26T15:00:00+09:00')); // 予約の時刻と1日の区切りを決めておく
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    for (const init of [quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed]) await page.addInitScript(init());
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false });
    await page.addInitScript(() => {
      if (localStorage.getItem('mh_check_pairgift') !== null) return;
      localStorage.setItem('mh_check_pairgift', '1');
      localStorage.setItem('mh_owned_items', JSON.stringify({ ...JSON.parse(localStorage.getItem('mh_owned_items') || '{}'), peer_gift: 2, peer_cake: 1 }));
      localStorage.setItem('mh_rhythm_event_points_v1', '1240');
      // 贈っている間に仲良し度の段が変わらない所から始める(段が上がった演出とごほうびの窓は、この検査では見ない)
      for (const k of ['mh_assistant_bond_v1', 'mh_assistant_bond_kiki_v1']) localStorage.setItem(k, JSON.stringify({ points: 850 }));
      localStorage.setItem('mh_assistant_bond_rewards_v2', JSON.stringify({ mua: [2, 3, 4, 5], kiki: [2, 3, 4, 5] }));
    });
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page); await finishTalk(page);
    if (life) return page;
    await toMap(page);
    return page;
  };
  const closeFx = async (page) => { for (let i = 0; i < 8; i++) { const fx = page.locator('[data-growth-fx-sheet]'); if (!await fx.count()) { await page.waitForTimeout(250); if (!await fx.count()) break; } await fx.first().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(350); } };
  const shot = async (page, name) => { if (shotDir) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shotDir, `${name}.png`) }); } };
  // 贈ると窓が閉じ、演出のあとに2人のひとことが流れる。流し切って、もう一度2人の窓から贈る窓を開く
  const again = async (page) => {
    const row = page.locator(`[data-assistant-peer-row="${PAIR}"]`);
    for (let i = 0; i < 16 && !await page.locator(album).count(); i++) { await closeFx(page); await page.locator('[data-assistant-peer-talk]').first().click({ timeout: 700 }).catch(() => {}); if (!await page.locator('[data-assistant-peer-talk]').count()) await row.click({ timeout: 1500 }).catch(() => {}); } // 段が上がった演出などが後から重なることがある
    await page.locator('[data-assistant-peer-give-sheet]').click(); await page.locator('[data-assistant-life-give-sheet]').waitFor();
  };
  const album = `[data-assistant-peer-album="${PAIR}"]`;

  { // 持ち物の側の守り(どの入口から贈っても1回)
    const app = fs.readFileSync(path.join(root, 'monster-hero/src/parts/60-app.jsx'), 'utf8');
    for (const [fn, call] of [['useAssistantPeerItem', 'assistantPeerUseItem'], ['giveAssistantLifeSolo', 'assistantLifeSoloGive']]) {
      const from = app.indexOf(`\n  const ${fn} = `), body = app.slice(from, app.indexOf('\n  };', from));
      check(`④ ${fn} は、贈り終わるまで次を受けない`, from > 0 && /if \(assistantGiftBusyRef\.current\) return null;/.test(body) && body.includes(`return await ${call}(`) && /finally \{ assistantGiftBusyRef\.current = false; \}/.test(body));
    }
  }
  // ⑨⑩ 縦320(文が長くなるので狭い画面で見る)
  const full = async () => {
    const page = await open(320, 568);
    const old = await page.evaluate(() => { const rows = new Map(helpDataRows('items')); return ASSISTANT_LIFE_ITEM_KINDS.map(k => BREEDER_MARKET_ITEMS.find(i => i.id === k.itemId)).filter(i => !(rows.get(i.name) || '').endsWith(` ／ ${assistantLifeItemDesc(i)}`)).map(i => i.name); });
    check('⑪ ヘルプの「アイテムの表」の贈り物の説明が、持ち物・交換所と同じ', !old.length, old.join(' '));
    const openGive = async () => { if (!await page.locator(album).count()) { await page.locator(`[data-assistant-peer-row="${PAIR}"]`).click(); await page.locator(album).waitFor(); } await page.locator('[data-assistant-peer-give-sheet]').click(); await page.locator('[data-assistant-life-give-kind="gift"]').click(); };
    const go = '[data-assistant-life-give-go]', disk = () => page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^mh_(owned_items|assistant_(peer|bond|life))/.test(k)).sort()));
    await openGive();
    const d0 = await disk(), s0 = await state(page);
    await page.evaluate(() => { for (let n = 1 << 22; n >= 1; n >>= 1) { try { for (;;) localStorage.setItem('zz_fill', (localStorage.getItem('zz_fill') || '') + 'x'.repeat(n)); } catch (_) {} } });
    await twice(page, go);
    await page.locator('[data-storage-trouble]').waitFor({ timeout: 8000 }).catch(() => {});
    const text = await page.locator('[data-storage-trouble]').innerText().catch(() => '');
    check('⑨ 保存できない時は「保存できませんでした」が出る', /保存できませんでした。おやつバスケットは減っていません/.test(text), text.replace(/\s+/g, ' ').slice(-90));
    check('⑨ 演出も2人のひとことも出ない', !await page.locator('[data-growth-fx-sheet], [data-assistant-peer-talk]').count());
    check('⑨ 知らせの字が切れない・はみ出さない(縦320)。下の窓に同じ文を二重に出さない', !(await cut(page, '[data-storage-trouble]')).length && !await page.locator('[data-assistant-peer-use-msg]').count(), (await cut(page, '[data-storage-trouble]')).join(' / '));
    await shot(page, '縦320-保存できない');
    const s1 = await state(page);
    check('⑨ 端末の保存も画面の数も前のまま', await disk() === d0 && JSON.stringify([s1.peer, s1.bond, s1.left, s1.itemUse]) === JSON.stringify([s0.peer, s0.bond, s0.left, s0.itemUse]), JSON.stringify({ s0, s1 }).slice(0, 200));
    await page.evaluate(() => localStorage.removeItem('zz_fill'));
    await page.reload({ waitUntil: 'domcontentloaded' }); await toHome(page); await finishTalk(page);
    check('⑨ 開き直しても、品物も友情も前のまま', await page.evaluate(() => JSON.parse(localStorage.getItem('mh_owned_items')).peer_gift) === 2);
    await toMap(page); await openGive();
    for (let was = '', i = 0; i < 20; i += 1) { const now = await disk(); if (now === was) break; was = now; await page.waitForTimeout(700); } // 画面を開いた時の保存が済むのを待つ(混んだ台では、比べ始めた後に書かれる)
    const s2 = await state(page), ex = await expected(page, 'gift');
    // ⑩ 同じ端末の別の窓が、持ち物を先に書いた
    const other = await page.context().newPage(); await other.goto(`http://localhost:${PORT}/monster-hero/manifest.json`);
    // もう1つの窓の書き込みが、この画面にも見えてから「前の中身」を控える。混んだ台で、見える前に控えて食い違った(2026-12-27 の CI。次の「別の窓で増えた物も残る」は通っていて、端末の中身は無事だった)。
    // この画面が持ち物を書いていたら、書いた関数も出す
    await page.evaluate(() => { window.__wrote = []; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mh_owned_items') window.__wrote.push(`${v} ← ${String(new Error().stack).split('\n').slice(2, 7).map(x => x.trim().split(' ')[1]).join(' ← ')}`); return set.call(this, k, v); }; });
    const theirs = await other.evaluate(() => { const o = JSON.parse(localStorage.getItem('mh_owned_items')); localStorage.setItem('mh_owned_items', JSON.stringify({ ...o, peer_gift: 1, peer_tea: 5 })); return localStorage.getItem('mh_owned_items'); });
    const arrived = await page.waitForFunction((v) => localStorage.getItem('mh_owned_items') === v, theirs, { timeout: 8000, polling: 20 }).then(() => true, () => false);
    const d2 = await disk();
    await twice(page, go); await page.waitForTimeout(900);
    const s3 = await state(page);
    const d3 = await disk(), was = new Map(JSON.parse(d2));
    check('⑩ もう1つの窓が先に書いていたら、端末の中身は変わらず、友情も上がらない', d3 === d2 && arrived && s3.peer === s2.peer && ex.peer > 0 && !await page.locator('[data-growth-fx-sheet]').count(),
      `${s2.peer} → ${s3.peer} ${JSON.parse(d3).filter(([k, v]) => was.get(k) !== v).map(([k, v]) => `${k}: ${was.get(k)} → ${v}`).join(' ')}${arrived ? '' : ' 届いていない'} この画面が書いた: ${JSON.stringify(await page.evaluate(() => window.__wrote))}`);
    await other.close();
    await page.reload({ waitUntil: 'domcontentloaded' }); await toHome(page); await finishTalk(page); await toMap(page); await openGive();
    await twice(page, go); await page.locator('[data-growth-fx-sheet]').waitFor({ timeout: 8000 }).catch(() => {});
    const s4 = await state(page);
    check('⑩ 開き直せば贈れる。別の窓で増えた物も残る', s4.owned.peer_gift === 0 && s4.owned.peer_tea === 5 && s4.peer - s2.peer === ex.peer, JSON.stringify([s4.owned, s4.peer - s2.peer]));
    await page.context().close();
  };
  const play = async () => {
    const page = await open(390, 844);
    check('① 関係図のいちばん上に、次の Lv にいちばん近い2人が出る', /あと\d+でLv\d+/.test(await page.locator('[data-peer-recommend]').innerText()));
    await page.locator(`[data-assistant-peer-row="${PAIR}"]`).click(); await page.locator(album).waitFor();
    const s0 = await state(page);
    await twice(page, `${album} [data-peer-introduce]`); await page.waitForTimeout(500);
    const s1 = await state(page);
    check('② 続けて2回押しても、予約は1組', s0.intro.length === 0 && s1.intro.length === 1 && s1.intro[0].pair === PAIR, JSON.stringify(s1.intro));
    check('② 予約した時刻が出る', /予約済み.+16:00/.test(await page.locator(album).innerText()));
    check('② ほかの組の「引き合わせる」も押せない', await page.locator('[data-assistant-peer-map] [data-peer-introduce]').evaluateAll(bs => bs.length > 1 && bs.every(b => b.disabled)));
    check('② 予約の後に、別の組は入らない', await page.evaluate(() => assistantLifeNudge('introduce', ['dra', 'atsu'])) === false && (await state(page)).intro.length === 1);
    // ③
    const give = '[data-assistant-peer-give-sheet]', go = '[data-assistant-life-give-go]', cancel = '[data-assistant-life-give-cancel]';
    await page.locator(give).click(); await page.locator(go).waitFor();
    check('③ 1人に贈る切り替えは出ない(2人用の窓)', !/1人に/.test(await page.locator('[data-assistant-life-give-lefts]').innerText()));
    await page.locator(cancel).click(); await page.locator(album).waitFor();
    const s2 = await state(page);
    check('③ キャンセルなら何も変わらない', JSON.stringify([s2.owned, s2.peer, s2.bond, s2.left, s2.beatP]) === JSON.stringify([s0.owned, s0.peer, s0.bond, s0.left, s0.beatP]));
    // ④
    await page.locator(give).click(); await page.locator('[data-assistant-life-give-kind="gift"]').click();
    const ex = await expected(page, 'gift');
    await twice(page, go); await page.waitForTimeout(900); await closeFx(page);
    const s3 = await state(page);
    check('④ 2回押しても、減る道具は1つ', s3.owned.peer_gift === s2.owned.peer_gift - 1, `${s2.owned.peer_gift}→${s3.owned.peer_gift}`);
    check('④ 友情と仲良し度は1回分', s3.peer - s2.peer === ex.peer && s3.bond.every((v, i) => v - s2.bond[i] === ex.player[i]), JSON.stringify({ ex, peer: s3.peer - s2.peer, bond: s3.bond.map((v, i) => v - s2.bond[i]) }));
    check('④ 1日の回数は1つ減る', s2.left === 3 && s3.left === 2, `${s2.left}→${s3.left}`);
    check('④ 贈り終えたら、窓が閉じる', await page.locator('[data-assistant-life-give-sheet]').count() === 0);
    await again(page); await page.locator('[data-assistant-life-give-kind="gift"]').click();
    check('④ 贈ると分かった好みが、次から出る', await page.locator('[data-assistant-life-give-person$=":unknown"]').count() === 0);
    check('④ 同じ道具は、今日はもう贈れない', /今日はもうこの道具/.test(await page.locator('[data-assistant-life-give-reason]').innerText()) && await page.locator(go).isDisabled());
    // ⑤
    await page.locator('[data-assistant-life-give-kind="onigiri"]').click();
    const cost = await page.evaluate(() => RHYTHM_EVENT_POINT_SHOP_OFFERS.find(o => o.itemId === 'peer_onigiri').cost);
    await page.locator('[data-assistant-life-give-buy]').click(); await page.locator('[data-assistant-life-buy-go]').waitFor(); await page.waitForTimeout(300);
    await twice(page, '[data-assistant-life-buy-go]'); await page.waitForTimeout(1200); await closeFx(page);
    const s4 = await state(page);
    check('⑤ ビートPは値段ぶんだけ1回引かれ、買った道具は残らない', s4.beatP === s3.beatP - cost && !(s4.owned.peer_onigiri > 0) && s4.left === 1, `${s3.beatP}→${s4.beatP}(${cost}P)・残り${s4.left}回`);
    // ⑥
    await again(page);
    await page.locator('[data-assistant-life-give-kind="cake"]').click(); await twice(page, go); await page.waitForTimeout(900); await closeFx(page);
    const s5 = await state(page);
    await again(page);
    await page.locator('[data-assistant-life-give-kind="tea"]').click(); await page.waitForTimeout(200);
    check('⑥ 3回贈ったら、4回目は贈れない・買えない', s5.left === 0 && await page.locator(go).isDisabled() && await page.locator('[data-assistant-life-give-buy]').count() === 0, await page.locator('[data-assistant-life-give-reason]').innerText());
    await page.close();
  };
  const look = async (w, h) => {
    const page = await open(w, h), tag = `${w}x${h}`;
    const map = await cut(page, '[data-assistant-peer-map]');
    check(`⑦ ${tag}: 関係図の字が切れない`, !map.length, map.join(' / '));
    await page.locator('[data-peer-recommend]').scrollIntoViewIfNeeded(); await shot(page, `map-${tag}`);
    await page.locator(`[data-assistant-peer-row="${PAIR}"]`).click(); await page.locator(album).waitFor();
    const al = await cut(page, album); check(`⑦ ${tag}: 2人の窓の字が切れない`, !al.length, al.join(' / '));
    await shot(page, `pair-${tag}`);
    await page.locator('[data-assistant-peer-give-sheet]').click(); await page.locator('[data-assistant-life-give-go]').waitFor();
    const sh = await cut(page, '[data-assistant-life-give-sheet]'); check(`⑦ ${tag}: 贈る窓の字が切れない`, !sh.length, sh.join(' / '));
    check(`⑦ ${tag}: 「贈る」が送らずに押せる`, await page.locator('[data-assistant-life-give-go]').evaluate(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.height >= 44 && b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); }));
    await shot(page, `gift-${tag}`);
    await page.close();
  };
  const friends = async (w, h, inset = false) => {
    const page = await open(w, h, { life: true, inset }), tag = `${w}x${h}${inset ? '(切り欠き)' : ''}`;
    await page.locator('[data-home-assistant-life]').first().click();
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.locator('[data-alu-tab="friends"],[data-assistant-life-icon="friends"]:visible').first().click();
    const meet = page.locator('[data-assistant-life-friends-pair] button', { hasText: /会わせる|予約済み/ }).first(); await meet.waitFor(); await page.waitForTimeout(500);
    check(`⑧ ${tag}: 最初の表示で「会わせる」が隠れず押せる`, await meet.evaluate(b => { const r = b.getBoundingClientRect(); return [r.top + 3, r.bottom - 3].every(y => b.contains(document.elementFromPoint(r.left + r.width / 2, y))); }));
    const c = await cut(page, '[data-assistant-life-friends-soon]'); check(`⑧ ${tag}: 字が切れない・時刻が出る`, !c.length && /16:00/.test(await page.locator('[data-assistant-life-friends-note]').innerText()), c.join(' / '));
    await shot(page, `friends-${w}x${h}${inset ? '-inset' : ''}`);
    await meet.evaluate(b => { b.click(); b.click(); }); await page.waitForTimeout(400);
    check(`⑧ ${tag}: 押すと「予約済み」になり、予約は1組`, (await meet.innerText()).trim() === '予約済み' && (await state(page)).intro.length === 1);
    await page.close();
  };
  const jobs = [play, () => look(390, 844), () => look(320, 568), () => look(844, 390), () => friends(390, 844), () => friends(390, 844, true), () => friends(320, 568), () => friends(844, 390)];
  try { await eachPage(jobs, job => job()); await full(); }
  catch (e) { check('途中で止まった', false, e.message.split('\n').slice(0, 4).join(' ')); }
  check('⑦ ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed}件` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
