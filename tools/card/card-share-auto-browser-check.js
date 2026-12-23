// MFバトルカード: オートで挑む(案B・2026-11-02 社長・ごほうびは案3)を、実際の画面で確かめる。
//   node tools/card/card-share-auto-browser-check.js  (2〜3分)
//   VIDEO_DIR=<フォルダ> を付けると、動く様子を動画(webm)で残す
// ① 「ほかのブリーダー」→「戦う」のデッキ選びに「🖐 自分で操作/🤖 オート(戦術カード)」があり、オートにすると今日のごほうびの残り(3回)が出る
// ② オートで始めると、見出しの列にオートの操作(縦は ×1→×2→×4 の1つ・横は ×1/×2/×4、🖐 自分で)が出て、自分の側も手を触らずに最後まで戦う
// ③ 結果: ビートPは自分で戦うときの半分(勝ち100・負けは自分の番の数で減らした半分)。その日初めての勝ちの +50 は付かない。
//    イベント期間(82-card-event-bonus.jsx)は、半分にしたあとに倍を掛ける(台帳 r1119-172)
//    その日の数(daily)は変えず、ごほうびの回数(mh_card_auto_reward_v1)が1つ増え、結果に「あと◯回」が出る
// ④ 今日の3回を使い切っていると、ごほうびなし(ビートPも回数も変わらない)。結果に「ごほうびなしで遊べます」
// ⑤ サーバへは何も書かない(「戦った」の知らせ・見返し・カードランクを送らない。登録デッキの一覧を読むだけ)
// ⑥ 「🖐 自分で」で手に切り替えられる
// ⑧ 「⏩ 結果だけ見る」: 対戦の画面を出さずに一瞬で結果。ごほうびの扱いはふつうのオートと同じ。結果の「この対戦を見る」で1手ずつ見られ、とじると結果へ戻る
// ⑨ 対戦中の「⏩ 結果へ」: 確かめの窓のあと、その場から最後まで一瞬で打って結果へ
// ⑦ 画面でエラーが出ない
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let passed = 0, failed = 0;
const check = (name, ok, detail = '') => { if (ok) passed++; else failed++; if (!ok || process.argv.includes('-v')) console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); };

const browser = async () => {
  let pw;
  try { pw = require('playwright'); } catch { console.log('SKIP: playwright が無いので画面は見ません'); return; }
  const { eventStorySeed } = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
  const PORT = Number(process.env.CARD_PORT) || 8989;
  const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
  const server = await new Promise((res) => { const s = http.createServer((req, r) => { const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''); const f = path.join(ROOT, rel); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); s.listen(PORT, () => res(s)); });
  const b = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    const [vw, vh] = String(process.env.CARD_VIEW || '390x844').split('x').map(Number); // 画面の大きさ(横画面などを見るとき)
    const page = await b.newPage({ viewport: { width: vw, height: vh }, ...(process.env.VIDEO_DIR ? { recordVideo: { dir: process.env.VIDEO_DIR, size: { width: vw, height: vh } } } : {}) });
    const shot = async (name) => { if (process.env.SHOT_DIR) { fs.mkdirSync(process.env.SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(process.env.SHOT_DIR, `${vw}x${vh}-${name}.png`) }).catch(() => {}); } };
    page.on('pageerror', (e) => errors.push(String(e)));
    // 本番のサーバーへは書かない(外へは GET だけ通す)
    let shareRow = null;
    const sent = [];
    await page.route('**/*', (route) => {
      const rq = route.request(); const u = new URL(rq.url());
      if (u.hostname === 'localhost') return route.continue();
      if (u.hostname !== 'localhost') sent.push(`${rq.method()} ${u.pathname}`);
      // 登録デッキの一覧: 検査の相手を1人だけ返す
      if (/\/rest\/v1\/card_deck_entries/.test(u.pathname) && rq.method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(shareRow ? [shareRow] : []) });
      // 最近の戦績(card_deck_record_of): 3試合ぶん(このデッキの 2勝1敗)を返す
      if (/\/rest\/v1\/rpc\/card_deck_record_of/.test(u.pathname)) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([
        { at: '2026-10-31T03:00:00Z', deck_won: true, turns: 9, old: false }, { at: '2026-10-30T12:00:00Z', deck_won: false, turns: 12, old: false }, { at: '2026-10-29T09:30:00Z', deck_won: true, turns: 7, old: false }]) });
      if (rq.method() === 'GET') return route.continue();
      return route.abort();
    });
    await page.addInitScript(() => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      const s = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      s('mh_breeder_name', '検査ブリーダー'); s('mh_breeder_icon', '🐣'); s('mh_onboarded', true); s('mh_tutorial_seen_v1', true);
      s('mh_battle_tutorial_seen_v1', true); s('mh_battle_tutorial_guide_shown_v1', true);
      s('mh_inherited_unique_level_compensation_v1', true); s('mh_inherited_unique_level_compensation_pending_v1', false);
    });
    await page.addInitScript(eventStorySeed()); await page.addInitScript(require('../boot/quiet-boot-seed').updateNoticeSeed()); await page.addInitScript(require('../boot/quiet-boot-seed').loginBonusDoneSeed()); await page.addInitScript(require('../boot/quiet-boot-seed').oneTimeNoticeSeed()); // みゅあの今日の助言などの一度きりの案内も済んだことにする // ログインボーナスの窓も同じく割りこむので受け取ったことにする // 更新履歴の告知の窓が後から割りこんで押せなくなるので、見たことにする(2026-11-11)
    const get = (k) => page.evaluate((key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return 'こわれ'; } }, k);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) { const x = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first(); if (!(await x.count()) || !(await x.isVisible().catch(() => false))) break; await x.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
    await page.waitForTimeout(800);
    await page.locator('[data-home-card-battle]').first().dispatchEvent('click');
    await page.locator('[data-card-top="starter"]').waitFor({ timeout: 20000 });
    await page.locator('[data-card-kit="powerful"]').click();
    await page.getByRole('button', { name: /にする$/ }).click();
    await require(path.join(__dirname, 'lib', 'starter-open-pass.js'))(page);
    await page.locator('[data-card-quit]').waitFor({ timeout: 20000 });
    await page.locator('[data-card-quit]').click();
    await page.locator('[data-confirm-sheet]').locator('xpath=..').getByRole('button', { name: '飛ばす' }).click();
    await page.locator('[data-card-top="result"]').waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'トップへ' }).click();
    await page.locator('[data-card-top="top"]').waitFor({ timeout: 20000 });
    // 検査の相手: 自分のスターターのデッキを、ほかのブリーダーが登録した形にする
    const decks = await get('mh_card_decks_v1');
    const d0 = decks && decks.decks && decks.decks[0];
    // 相手の3体は、同じ種族のキラ・レアキラの子に替える(対戦開始の画面で、キラの子の絵が消えないかを見るため。⑥)
    const kiraOf = (no) => ({ 'C-003': 'C-003V', 'C-005': 'C-005S', 'C-007': 'C-007S' })[no] || no;
    shareRow = { owner_id: 'check-breeder-1', user_name: '検査の相手', icon: null, profile_frame: null, deck: { monsters: d0.monsters.map(kiraOf), cards: d0.cards }, tactics: {}, version: 1, active: true, battles: 3, deck_wins: 2, rents: 0, updated_at: new Date().toISOString() };
    await page.locator('[data-card-cpu]').click();
    await page.locator('[data-card-mode-assistant]').click();
    await page.locator('[data-card-foe-tab="breeder"]').waitFor({ timeout: 10000 });
    await page.locator('[data-card-foe-tab="breeder"]').click();
    const fight = page.locator('[data-card-share-fight="check-breeder-1"]');
    await fight.waitFor({ timeout: 15000 });
    // ① デッキ選びの切り替え
    await fight.click();
    await page.locator('[data-card-deck-pick-go]').waitFor({ timeout: 8000 });
    const modes = await page.locator('[data-card-deck-pick-mode]').count();
    await page.locator('[data-card-deck-pick-mode="auto"]').click();
    await page.waitForFunction(() => { const el = document.querySelector('[data-card-deck-pick-auto-left]'); return el && el.getAttribute('data-card-deck-pick-auto-left') !== ''; }, null, { timeout: 8000 }).catch(() => {});
    const leftText = await page.locator('[data-card-deck-pick-auto-left]').innerText().catch(() => '');
    await shot('deck-pick');
    if (process.env.VIDEO_DIR) await page.waitForTimeout(2500); // 動画: デッキ選びの切り替えを見せる
    check('① デッキ選びに「自分で操作/オート」があり、オートにすると今日のごほうびの残り(3回)が出る', modes === 2 && /あと3回/.test(leftText), `${modes} / ${leftText}`);
    // 速さを ×4 に。縦の画面は見出しの列の「×1→×2→×4」のボタン(押すたびに変わる)、横の画面は ×1/×2/×4 の3つ(2026-11-02)
    const speed4 = async () => {
      const cyc = page.locator('[data-card-auto-speed-cycle]');
      if (await cyc.count()) { for (let i = 0; i < 3 && (await cyc.getAttribute('data-card-auto-speed')) !== '4'; i++) await cyc.click(); return; }
      await page.locator('[data-card-auto-speed="4"]').click();
    };
    const getS = (k) => page.evaluate(async (key) => storeGet(key === 'point' ? CARD_POINT_STORE_KEY : key, null, false), k);
    const lvBefore = await getS('mh_card_level_v1');
    const before = { point: await getS('point'), daily: JSON.stringify(await getS('mh_card_daily_v1')) };
    // イベント期間の倍(82-card-event-bonus.jsx・台帳 r1119-172「期間中のMFバトルカード1.5倍」はオートにも掛ける)。半分にしたあとに掛けて四捨五入する
    const evMult = await page.evaluate(() => (typeof cardEventBonusMult === 'function' ? cardEventBonusMult() : 1));
    const withEv = (n) => (evMult > 1 && n > 0 ? Math.round(n * evMult) : n);
    const sentBefore = sent.length;
    // ② オートで最後まで
    const playAuto = async () => {
      await page.locator('[data-card-deck-pick-go]').click();
      await page.locator('[data-card-battle]').waitFor({ timeout: 30000 });
      await page.locator('[data-card-auto-bar="auto"]').waitFor({ timeout: 10000 });
      await page.waitForTimeout(2500);
      await shot('battle');
      await speed4();
      const end = await page.locator('[data-card-top="result"]').waitFor({ timeout: 240000 }).then(() => true).catch(() => false);
      return end;
    };
    const end1 = await playAuto();
    check('② オートで始めると、帯が出て、手を触らずに最後まで戦い結果が出る', end1);
    await page.waitForTimeout(process.env.VIDEO_DIR ? 4000 : 2500);
    await shot('result');
    const out1 = await page.locator('[data-card-top="result"]').getAttribute('data-card-outcome');
    const gain1 = Number(await page.locator('[data-card-top="result"]').getAttribute('data-card-gain'));
    // 残りの回数は、結果の画面の札(96 の CardAutoRewardBar・2026-11-07)で見る
    await page.locator('[data-card-auto-reward-left]').waitFor({ timeout: 8000 }).catch(() => {});
    const autoNote = `あと${await page.locator('[data-card-auto-reward-left]').getAttribute('data-card-auto-reward-left').catch(() => '?')}回`;
    const after = { point: await getS('point'), daily: JSON.stringify(await getS('mh_card_daily_v1')), auto: await getS('mh_card_auto_reward_v1') };
    const today = await page.evaluate(() => cardTodayJst());
    const lvAfter = await getS('mh_card_level_v1');
    const xpGain = ((lvAfter && lvAfter.xp) || 0) - ((lvBefore && lvBefore.xp) || 0);
    check('③ カードランクの経験値も半分(勝ち9・負け3。イベント期間はその倍)で、その日初めての勝ちの分は付かない', xpGain === withEv(out1 === 'win' ? 9 : 3), `${out1} ${xpGain} ×${evMult}`);
    const halfOk = out1 === 'win' ? gain1 === withEv(100) : gain1 >= 0 && gain1 <= withEv(75);
    check('③ ビートPは自分で戦うときの半分(勝ち100・負け75まで。イベント期間はその倍)で、はじめての勝ちの +50 は付かない', halfOk, `${out1} ${gain1} ×${evMult}`);
    check('③ その日の数(daily)は変えず、ごほうびの回数が1つ増え、結果の札に「残り 2」が出る', after.daily === before.daily && after.auto && after.auto.day === today && after.auto.n === 1 && /あと2回/.test(autoNote),
      JSON.stringify({ auto: after.auto, note: autoNote, same: after.daily === before.daily }));
    // ④ 3回を使い切った日(r … 2026-11-07 の一度きりの戻しの印。印が無いと 11/7 だけは0回として読まれるので付けておく。ほかの日は見ない)
    await page.evaluate(async (d) => { await storeSet('mh_card_auto_reward_v1', { v: 1, day: d, n: 3, r: '20261107' }, false); }, today);
    const p2 = await getS('point');
    await page.locator('[data-card-result-again], [data-card-top="result"] .mh-button-primary').first().click().catch(() => {});
    let end2 = false;
    if (await page.locator('[data-card-battle]').waitFor({ timeout: 15000 }).then(() => true).catch(() => false)) {
      await speed4().catch(() => {});
      // ⑥ 手に切り替えて、また戻す
      await page.locator('[data-card-auto-toggle]').click();
      const hand = (await page.locator('[data-card-auto-bar="hand"]').count()) === 1;
      await page.locator('[data-card-auto-toggle]').click();
      const back = (await page.locator('[data-card-auto-bar="auto"]').count()) === 1;
      check('⑥ 「🖐 自分で」で手に切り替えられ、また「🤖 オート」に戻せる', hand && back);
      end2 = await page.locator('[data-card-top="result"]').waitFor({ timeout: 240000 }).then(() => true).catch(() => false);
    }
    const note2 = await page.locator('[data-card-result-auto]').innerText().catch(() => '');
    const free = await page.locator('[data-card-result-auto]').getAttribute('data-card-result-auto').catch(() => '');
    const p3 = await getS('point');
    const auto3 = await getS('mh_card_auto_reward_v1');
    check('④ 今日の3回を使い切っていると、ごほうびなし(ビートPも回数も変わらない)・「ごほうびなし」', end2 && free === 'free' && p3 === p2 && auto3.n === 3 && /ごほうびなし/.test(note2), JSON.stringify({ end2, free, p2, p3, auto3 }));
    // ⑧ 結果だけ見る
    const toPick = async () => {
      await page.getByRole('button', { name: '相手を選ぶ' }).click();
      await page.locator('[data-card-share-fight="check-breeder-1"]').click();
      await page.locator('[data-card-deck-pick-go]').waitFor({ timeout: 8000 });
      if ((await page.locator('[data-card-deck-pick-auto="auto"]').count()) === 0) await page.locator('[data-card-deck-pick-mode="auto"]').click();
    };
    await toPick();
    await page.locator('[data-card-deck-pick-quick="off"]').click();
    await shot('deck-pick-quick');
    const t0 = Date.now();
    await page.locator('[data-card-deck-pick-go]').click();
    const quickEnd = await page.locator('[data-card-top="result"]').waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
    const quickMs = Date.now() - t0;
    const sawBoard = await page.evaluate(() => !!document.querySelector('[data-card-battle]'));
    const quickAuto = await page.locator('[data-card-result-auto]').getAttribute('data-card-result-auto').catch(() => '');
    check('⑧ 「結果だけ見る」で、対戦の画面を出さずに結果が出る(ごほうびの扱いはオートと同じ)', quickEnd && !sawBoard && quickMs < 20000 && quickAuto === 'free', `${quickMs}ms ${quickAuto}`);
    await page.waitForTimeout(1500);
    await shot('result-quick');
    const rp = page.locator('[data-card-result-replay="auto"]');
    let replayOk = false, replayBack = false;
    if (await rp.count()) {
      await rp.click();
      replayOk = await page.locator('[data-card-replay-bar]').waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
      if (replayOk) { await page.locator('[data-card-replay-next-turn]').click(); await page.waitForTimeout(600); await shot('replay-quick'); }
      await page.locator('[data-card-replay-exit]').click().catch(() => {});
      replayBack = await page.locator('[data-card-top="result"]').waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
    }
    check('⑧ 結果の「この対戦を見る」で1手ずつ見られ、とじると結果へ戻る', replayOk && replayBack);
    // ⑨ 対戦中の「⏩ 結果へ」
    await toPick();
    await page.locator('[data-card-deck-pick-quick="on"]').click();
    await page.locator('[data-card-deck-pick-go]').click();
    await page.locator('[data-card-battle]').waitFor({ timeout: 30000 });
    await page.locator('[data-card-auto-skip]').first().waitFor({ timeout: 10000 });
    await page.waitForTimeout(1500);
    await page.locator('[data-card-auto-skip]').first().click();
    await shot('skip-confirm');
    await page.getByRole('button', { name: '結果へ' }).last().click();
    const skipEnd = await page.locator('[data-card-top="result"]').waitFor({ timeout: 20000 }).then(() => true).catch(() => false);
    check('⑨ 対戦中の「⏩ 結果へ」で、確かめのあと一瞬で最後まで打って結果へ', skipEnd && (await page.locator('[data-card-result-auto]').count()) === 1);
    const writes = sent.slice(sentBefore).filter((x) => !/^GET /.test(x) && !/card_deck_record_of/.test(x));
    check('⑤ オートの試合では、サーバへ何も書かない(戦った・見返し・カードランクを送らない)', writes.length === 0, writes.slice(0, 5).join(' / '));
    check('⑦ 画面でエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
    if (process.env.VIDEO_DIR) { const v = page.video(); await page.close(); if (v) console.log(`動画: ${await v.path()}`); }
  } finally { await b.close(); server.close(); }
};

(async () => {
  await browser();
  if (failed) { console.log(`✗ オートで挑む: ${failed} 件 NG(${passed} 件 OK)`); process.exit(1); }
  console.log(`✓ オートで挑む: ${passed} 件すべて OK`);
})().catch((e) => { console.log(`NG: 実行中にエラー — ${e.message}`); process.exit(1); });
