// MFバトルカードの、つまずきやすい所を2台の画面で確かめる(2026-12-22 総点検 167・169〜172番)
//   使い方: node tools/card/card-pvp-edge-browser-check.js(4分ほど)。外へはつながない(偽の通信・偽の Supabase。形は card-cup-pvp-browser-check.js と同じ)
//   ① 167 「攻撃終わり」を2回続けてさわっても、ガッツを置く前にターンが終わらない
//   ② 172 助手でない相手との見返しは、その人の名前で出る(みゅあにならない)・登録デッキの試合は会場の見せ方が渡る
//   ③ 171 リアルタイム杯の待ち画面に合言葉と招待を出さない・2分たったら登録デッキとの試合へ進むボタンが出る
//   ④ 170 相手の投了のあと、確かめが終わる前に「部屋を出る」を押しても、ごほうびが入ってから出る
//   ⑤ 169 電波が黙って切れた側には「電波切れ・つなぎ直し中」が出て(幅390・320で切れない)、2台とも勝ちにはならない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8957;
const SHOT = process.env.SHOT_DIR || '';
const J = (v) => JSON.stringify(v);
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp4': 'video/mp4' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
// ページの中の偽の WebSocket(topic ごとに、Node の中継で全部のページへ配る。Realtime と同じく自分にも返す)
const FAKE_WS = () => {
  // __fakeWsDrop(ms) … いまのつながりを切り、ms のあいだは新しくつながらない(電波が切れたふり)
  const all = new Set();
  const subs = {}; // topic → その topic につないでいる偽の WebSocket
  const pageId = `${Date.now()}-${Math.random()}`;
  let nextId = 1;
  // 中継から届いた知らせ。送った本人(同じページの同じつながり)には返さない(自分への返しは send の中で別に出す)
  window.__fakeWsRecv = (topic, payload, fromId, fromPage) => {
    (subs[topic] || []).forEach((w) => { if (!(fromPage === pageId && w.id === fromId)) w.deliver({ topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload } }); });
  };
  window.__fakeWsBlockUntil = 0;
  window.__fakeWsDrop = (ms) => { window.__fakeWsBlockUntil = Date.now() + ms; [...all].forEach((w) => w.close()); };
  class FakeWS {
    constructor() {
      this.readyState = 0; this.topic = null; this.id = nextId++; all.add(this);
      if (Date.now() < window.__fakeWsBlockUntil) { setTimeout(() => { this.readyState = 3; all.delete(this); if (this.onclose) this.onclose({}); }, 50); return; }
      setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); }, 0);
    }
    deliver(obj) { const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); }
    send(data) {
      const m = JSON.parse(data);
      if (m.event === 'phx_join') {
        this.topic = m.topic;
        (subs[m.topic] = subs[m.topic] || []).push(this);
        this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } });
        return;
      }
      if (m.event !== 'broadcast') return;
      const payload = m.payload && m.payload.payload;
      if (this.topic && window.__fakeWsRelay) window.__fakeWsRelay(this.topic, payload, this.id, pageId);
      this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload } });
    }
    close() { if (this.readyState === 3) return; this.readyState = 3; all.delete(this); if (this.topic && subs[this.topic]) subs[this.topic] = subs[this.topic].filter((w) => w !== this); if (this.onclose) this.onclose({}); }
  }
  // 電波が「切れた」と知らされないまま届かなくなる: 送っても届かず、何も来ず、閉じた知らせも来ない。つなぎ直しも返事が来ない
  window.__fakeWsMute = false;
  const d0 = FakeWS.prototype.deliver, s0 = FakeWS.prototype.send;
  FakeWS.prototype.deliver = function (o) { if (!window.__fakeWsMute) d0.call(this, o); };
  FakeWS.prototype.send = function (d) { if (!window.__fakeWsMute && !(window.__fakeWsNoOpen && /"t":"open"/.test(d))) s0.call(this, d); }; // __fakeWsNoOpen … 山札の封だけ届かない(相手が確かめの前に消えた)
  window.WebSocket = FakeWS;
  window.__mhCardPvpAuto = true;
  window.__mhCardPvpAutoMs = 700;
  window.__mhCardPvpRankTest = true;
  window.__mhCardPvpLineSeed = 1; // 写真に、顔文字の入った負けの台詞(みゅあ)が出るように
  // ★自動操作のブラウザでは、本物の Supabase へ書き込まない仕組みがある(26-supabase.jsx)。この検査は Supabase を偽物に差し替えているので、書き込みも通す
  window.__mhSupabaseStubbed = true;
  window.__mhCardPvpRosterTest = [{ otherId: 'friend-x', userName: 'フレンドX' }];
};
const shot = async (page, name) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `${name}.png`), style: 'div[style*="2147483647"] > span { display: none !important; }' }).catch(() => {}); } };

// カードランクが上がったときの演出(43 の PlayerRankUpFx)は、押すまで画面を覆う。開いていたら2回押して閉じる(演出を飛ばす → 閉じる)
const closeRankFx = async (page) => { for (let i = 0; i < 3 && await page.locator('[data-player-rank-up-fx]').count(); i++) { await page.locator('[data-player-rank-up-fx]').click({ position: { x: 10, y: 10 } }).catch(() => {}); await page.waitForTimeout(400); } };
// マルチの入口で相手を決めるボタンを押し、続くデッキ選びで「対戦へ」を押す(2026-10-30 社長「相手を選んだあとにデッキ選択」。前に使ったデッキが選ばれている)
const pvpGo = async (page, sel) => { await page.locator(sel).first().click(); await page.locator('[data-card-deck-pick-go]').click({ timeout: 10000 }); };

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    // 2台は別々の保存先(context)。偽の Supabase・はじめの保存・偽の WebSocket は、どちらにも同じものを入れる
    const reports = [];
    const cupReports = [];
    const invites = [];
    const posts = [];
    const patches = [];
    const livePages = [];
    let relayQueue = Promise.resolve(); // 届いた順に配る(2台の手の順番を入れ替えない)
    // icon … その台のプロフィールのアイコン(A はアイコンの id・B は絵文字。相手の画面で絵に直って出るかを見る)
    const makeCtx = async (icon = '🐣') => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await ctx.exposeBinding('__fakeWsRelay', (_src, topic, payload, id, pid) => {
      relayQueue = relayQueue.then(() => Promise.all(livePages.filter((pg) => !pg.isClosed()).map((pg) => pg.evaluate(([t, pl, i, pi]) => { if (window.__fakeWsRecv) window.__fakeWsRecv(t, pl, i, pi); }, [topic, payload, id, pid]).catch(() => {}))));
      return relayQueue;
    });
    await ctx.route(/supabase\.co/, (route) => {
      const req = route.request();
      if (process.env.DEBUG_PVP && /invite/.test(req.url())) console.log('REQ', req.method(), req.url().slice(0, 140), (req.postData() || '').slice(0, 120));
      if (/\/card_battle_invites/.test(req.url())) {
        // 送る(同じ相手へは上書き。送った時刻があればそれを使う)
        if (req.method() === 'POST') { try { const row = JSON.parse(req.postData() || '[]')[0]; const i = invites.findIndex((x) => x.sender_id === row.sender_id && x.target_id === row.target_id); const next = { ...row, created_at: row.created_at || new Date().toISOString() }; if (i >= 0) invites[i] = next; else invites.push(next); posts.push(next); } catch (_) { /* 中身が読めない */ } return route.fulfill({ status: 201, body: '' }); }
        // 断る(受け手が時刻を古くする)。2台の id は別々でも、偽の表では1行だけなので全部に当てる
        if (req.method() === 'PATCH') { try { const body = JSON.parse(req.postData() || '{}'); invites.forEach((x) => { if (body.created_at) x.created_at = body.created_at; }); patches.push(body); } catch (_) { /* 中身が読めない */ } return route.fulfill({ status: 204, body: '' }); }
        // 送り手が「送った招待のようす」を読むとき(sender_id=eq.)は target_id 付きで返す
        if (/sender_id=eq\./.test(req.url())) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(invites.map((x) => ({ target_id: x.target_id, room_code: x.room_code, created_at: x.created_at }))) });
        // 届いた側からは「名簿のフレンド(friend-x)から」の招待に見せる(2台とも同じ偽の表を見る)
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(invites.map((x) => ({ sender_id: 'friend-x', room_code: x.room_code, created_at: x.created_at }))) });
      }
      if (/\/rpc\/card_cup_live_report/.test(req.url())) { try { cupReports.push(JSON.parse(req.postData() || '{}')); } catch (_) { /* 中身が読めない */ } return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify('ok') }); }
      if (/\/rpc\/card_battle_pvp_report/.test(req.url())) { try { reports.push(JSON.parse(req.postData() || '{}')); } catch (_) { /* 中身が読めない */ } return route.fulfill({ status: 200, contentType: 'application/json', body: '"wait"' }); }
      // 強さの点数の表の自分の行(マルチの履歴の増減・92)。2人が届けた試合だけを数えた偽の点数(勝ち +48・負け -48。同じくらいの相手のときの数・2026-10-28 社長 k=96・800)
      const ratingOf = /card_battle_pvp_ratings\?.*breeder_id=eq\.([^&]+)/.exec(req.url());
      if (ratingOf) {
        const bid = decodeURIComponent(ratingOf[1]);
        const done = [...new Set(reports.map((x) => x.p_match_id))].filter((m) => reports.filter((x) => x.p_match_id === m).length >= 2).map((m) => reports.find((x) => x.p_match_id === m));
        const mineDone = done.filter((x) => x.p_me === bid || x.p_foe === bid);
        const wins = mineDone.filter((x) => x.p_winner === bid).length, loses = mineDone.length - wins;
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(mineDone.length ? [{ rating: 1500 + 48 * (wins - loses), wins, loses }] : []) });
      }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' });
    });
    await ctx.addInitScript((ic) => {
      if (localStorage.getItem('mh_onboarded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', ic); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
    }, icon);
    await ctx.addInitScript(eventStorySeed()); await ctx.addInitScript(require('../boot/quiet-boot-seed').updateNoticeSeed()); await ctx.addInitScript(require('../boot/quiet-boot-seed').loginBonusDoneSeed()); await ctx.addInitScript(require('../boot/quiet-boot-seed').oneTimeNoticeSeed()); // みゅあの今日の助言などの一度きりの案内も済んだことにする // ログインボーナスの窓も同じく割りこむので受け取ったことにする // 更新履歴の告知の窓が後から割りこんで押せなくなるので、見たことにする(2026-11-11)
    await ctx.addInitScript(FAKE_WS);
    await ctx.addInitScript(() => { if (!localStorage.getItem('mh_card_deck_owner_key_v1')) localStorage.setItem('mh_card_deck_owner_key_v1', JSON.stringify('b'.repeat(48))); });
    return ctx;
    };
    const ctxA = await makeCtx('snegurochka_icon'), ctxB = await makeCtx('🐣');
    const boot = async (page) => {
      livePages.push(page);
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      for (let i = 0; i < 6; i++) {
        const b = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK|スキップ/ }).first();
        if (await b.count() === 0 || !(await b.isVisible().catch(() => false))) break;
        await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
      }
    };
    const openCard = async (page) => {
      await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
      await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
      await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
      await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
      await page.locator('footer button[aria-label=""]').dispatchEvent('click');
      await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
      await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
      await page.locator('[data-debug-card-battle]').dispatchEvent('click');
    };
    // それぞれの台で: スターターを選び、練習試合は飛ばす(保存先が別なので、2台とも)
    const starter = async (page, kit) => {
      await page.locator('[data-card-top="starter"]').waitFor({ timeout: 20000 });
      await page.locator(`[data-card-kit="${kit}"]`).click();
      await page.getByRole('button', { name: /にする$/ }).click();
      await require(require('path').join(__dirname, 'lib/starter-open-pass.js'))(page); // はじめのスターターを開ける画面を通す
      await page.locator('[data-card-quit]').waitFor({ timeout: 20000 });
      await page.locator('[data-card-quit]').click();
      await page.getByRole('button', { name: '飛ばす' }).last().click();
      await page.waitForTimeout(800);
    };
    const A = await ctxA.newPage();
    await boot(A);
    await openCard(A);
    await starter(A, 'speed');
    const B = await ctxB.newPage();
    await boot(B);
    await openCard(B);
    await starter(B, 'powerful');
    const pointOf = (page) => page.evaluate(() => Number(JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || '0')) || 0);
    // カード対戦のトップへ戻る(いまの画面の「戻る」を押していく)
    const home = async (page) => {
      for (let i = 0; i < 8 && !(await page.locator('[data-card-top="top"]').count()); i++) { await page.locator('[aria-label="戻る"]').first().click({ timeout: 1500 }).catch(() => {}); await page.waitForTimeout(500); }
      await page.locator('[data-card-top="top"]').waitFor({ timeout: 10000 });
    };
    const deckOf = (who) => `cardAiBuildDeck(CARD_BATTLE_DATA, '${who}', 'normal', cardAiSeededRand('edge-${who}'))`;
    await home(A); await home(B);
    // ① 167
    await A.locator('[data-card-cpu]').first().click(); await A.locator('[data-card-mode-assistant]').click();
    await A.locator('[data-card-start]').click(); await A.locator('[data-card-deck-pick-go]').click();
    const endAtk = A.getByRole('button', { name: '攻撃終わり → ガッツへ' });
    let tapped = false;
    for (let i = 0; i < 160 && !tapped; i++) {
      if (await endAtk.count() && await endAtk.isEnabled().catch(() => false)) { tapped = true; break; }
      for (const n of [/ガッツにしないで/, /守らない/, /これで受ける/, /飛ばす/, /このまま/]) { const b = A.getByRole('button', { name: n }).first(); if (await b.count() && await b.isEnabled().catch(() => false)) { await b.click({ timeout: 1000 }).catch(() => {}); break; } }
      await A.waitForTimeout(400);
    }
    const twice = tapped ? await A.evaluate(async () => {
      const find = (t) => [...document.querySelectorAll('button')].find((b) => b.textContent.includes(t) && !b.disabled);
      const e = find('攻撃終わり'); e.click();
      let g = null; for (let i = 0; i < 20 && !g; i++) { await new Promise((r) => setTimeout(r, 10)); g = find('ガッツにしないでターン終了'); }
      if (!g) return 'no-button';
      g.click(); await new Promise((r) => setTimeout(r, 300));
      const still = !!find('ガッツにしないでターン終了');
      await new Promise((r) => setTimeout(r, 400));
      const b = find('ガッツにしないでターン終了'); if (b) b.click(); await new Promise((r) => setTimeout(r, 400));
      return { still, ended: !find('ガッツにしないでターン終了') };
    }) : 'no-turn';
    check('① 167 「攻撃終わり」を2回続けてさわっても、ガッツの段に残る。少し待ってからさわれば終われる', twice.still === true && twice.ended === true, J(twice));
    await shot(A, '167-guts');
    await A.locator('[data-card-quit]').click(); await A.getByRole('button', { name: /やめる|飛ばす|投了する/ }).last().click();
    await A.waitForTimeout(800); await home(A);
    // ② 172
    const rep = await A.evaluate(async () => {
      const db = CARD_BATTLE_DATA; const D = (w) => cardAiBuildDeck(db, w, 'normal', cardAiSeededRand('edge-' + w)); const x = D('mua'), y = D('kiki');
      const res = cardTourPlay(db, { deck: x, tactics: null }, { deck: y, tactics: null }, { seed: 77, first: 0, key: 'edge' });
      const history = res.acts.map(([by, act]) => ({ by, act }));
      const rec = cardReplayFromCpu(db, { id: 'edge1', at: Date.now(), myDeck: x, cpuDeck: y, seed: 77, first: 0, history, foe: { name: 'ミドリ', icon: '🐸', who: null }, outcome: res.winner === 0 ? 'win' : 'lose' });
      const saved = await cardReplaySave(rec);
      const row = { id: 5, stage: 'group', day: 0, seed: 77, first: 0, winner: res.winner, kos: res.kos, rules: res.rules, acts: res.acts, live: null, kind: 'deck', a: { name: 'いどみ', icon: '🐱', deck: x }, b: { name: 'わたしのデッキ', icon: '🐣', deck: y } };
      const g = cardReplayGameOf(db, cardReplayFromTour(db, JSON.parse(JSON.stringify(row)), { title: 'フリー対戦' }));
      return { saved, deck: !!(g && g.replay.tour && g.replay.tour.deck), me: g && g.replay.tour && g.replay.tour.me.name, foe: g && g.replay.foe.name };
    });
    check('② 172 登録デッキの試合の見返しは、下に挑んだ人・上に「あなたのデッキ」が渡る', rep.saved && rep.deck && rep.me === 'いどみ' && rep.foe === 'あなたのデッキ', J(rep));
    await A.locator('[data-card-record-open]').first().dispatchEvent('click'); await A.locator('[data-card-replays-open]').click();
    await A.locator('[data-card-replay-open]').first().click(); await A.locator('[data-card-replay-bar]').waitFor({ timeout: 15000 });
    const board = await A.locator('body').innerText();
    check('② 172 助手でない相手との見返しは「ミドリ」で出る(みゅあと出ない)', /ミドリ/.test(board) && !/みゅあ/.test(board) && !/マルチ対戦/.test(board));
    await shot(A, '172-replay');
    await A.locator('[data-card-replay-exit]').click(); await A.waitForTimeout(600);
    await home(A);
    // ③ 171
    await A.evaluate((d) => CARD_PVP.cup('HGFEDCBA', { name: '杯A', icon: '🐣' }, eval(d), { matchId: 9, cupId: 'c', side: 0, selfId: 'pA', readyAt: Date.now() - 100000 }), deckOf('mua'));
    await A.locator('[data-card-cpu]').first().click(); await A.locator('[data-card-mode-multi]').click();
    await A.locator('[data-card-pvp-cup-wait="waiting"]').waitFor({ timeout: 10000 });
    const w1 = await A.locator('[data-card-pvp-cup-wait]').innerText();
    check('③ 171 待ち画面は「杯の相手を待っています」と残り時間。合言葉・リンク・招待は出ない', /杯の相手を待っています/.test(w1) && /あと\d+秒で/.test(w1) && !(await A.locator('[data-card-pvp-room],[data-card-pvp-share],[data-card-pvp-invite]').count()), w1.replace(/\s+/g, ' '));
    await shot(A, '171-wait');
    await A.locator('[data-card-pvp-cup-wait="late"]').waitFor({ timeout: 30000 });
    check('③ 171 2分たつと「相手の登録デッキと戦う」が出る', await A.locator('[data-card-pvp-cup-fallback]').isVisible());
    await shot(A, '171-late');
    await A.locator('[data-card-pvp-leave]').last().click(); await A.locator('[data-card-cup]').waitFor({ timeout: 15000 });
    await home(A);
    // ④ 170
    const meet = async () => {
      for (const [pg, w] of [[A, 'mua'], [B, 'kiki']]) { await home(pg); await pg.evaluate(([d, n, c]) => { if (c) CARD_PVP.create({ name: n, icon: '🐣' }, eval(d)); }, [deckOf(w), pg === A ? 'エー' : 'ビー', pg === A]); if (pg === A) await A.waitForTimeout(800); }
      const code = await A.evaluate(() => CARD_PVP.get().code);
      await B.evaluate(([d, c]) => CARD_PVP.join(c, { name: 'ビー', icon: '🐸' }, eval(d)), [deckOf('kiki'), code]);
      for (const pg of [A, B]) { await pg.locator('[data-card-cpu]').first().click(); await pg.locator('[data-card-mode-multi]').click(); }
      for (const pg of [A, B]) await pg.waitForFunction(() => CARD_PVP.get().phase === 'playing', null, { timeout: 30000 });
    };
    await meet();
    const p0 = await pointOf(A);
    // 自分の番を3回より多くやってから(少ないと、ごほうびは元から0)、B が投了してすぐ電波が切れる = A の確かめが15秒待つ
    for (let i = 0; i < 240; i++) { const t = await A.evaluate(() => new Set(CARD_PVP.get().history.filter((h) => h.by === 0 && h.act.type === 'guts').map((h, k) => k)).size); if (t >= 5) break; await A.waitForTimeout(500); }
    await B.evaluate(() => { window.__mhCardPvpAuto = false; });
    await B.locator('[data-card-quit]').click(); await B.evaluate(() => { window.__fakeWsNoOpen = true; }); await B.getByRole('button', { name: '投了する' }).click();
    await A.locator('[data-card-pvp-result]').waitFor({ timeout: 30000 });
    const waitState = await A.evaluate(() => CARD_PVP.get().result.verify);
    await shot(A, '170-before');
    // こちらの電波も切れたまま「部屋を出る」を押す: 閉じ込められない
    await A.evaluate(() => { window.__fakeWsMute = true; }); const tLeave = Date.now();
    await A.locator('[data-card-pvp-leave]').click();
    const label = await A.locator('[data-card-pvp-leave]').innerText().catch(() => '');
    await shot(A, '170-wait');
    await A.locator('[data-card-pvp="idle"]').waitFor({ timeout: 40000 });
    const leaveSec = Math.round((Date.now() - tLeave) / 1000); await A.evaluate(() => { window.__fakeWsMute = false; });
    const p1 = await pointOf(A);
    check('④ 170 自分の電波が切れたままでも、30秒以内に部屋から出られる', leaveSec <= 30, `${leaveSec}秒`);
    check('④ 170 確かめの途中で「部屋を出る」を押すと、ごほうびが入ってから出る', waitState === 'wait' && /確かめたら出ます/.test(label) && p1 > p0, `確かめ ${waitState}・ボタン「${label}」・ビートP ${p0} → ${p1}`);
    // ⑤ 169
    await B.evaluate(() => { window.__fakeWsNoOpen = false; window.__mhCardPvpAuto = true; });
    await B.waitForTimeout(3000);
    if (await B.locator('[data-card-pvp-leave]').count()) await B.locator('[data-card-pvp-leave]').click();
    for (const pg of [A, B]) { await closeRankFx(pg); await home(pg); }
    await meet();
    await A.waitForTimeout(3000);
    await A.evaluate(() => { window.__fakeWsMute = true; });
    const t0 = Date.now();
    await A.waitForFunction(() => /つなぎ直し中/.test((document.querySelector('[data-card-pvp-signal]') || {}).innerText || ''), null, { timeout: 20000 }).catch(() => {});
    const sig = [await A.locator('[data-card-pvp-signal]').innerText().catch(() => ''), await B.locator('[data-card-pvp-signal]').innerText().catch(() => '')];
    check('⑤ 169 黙って切れた側に「電波切れ・つなぎ直し中」・相手の側に「相手が電波切れ」', /つなぎ直し中/.test(sig[0]) && /相手が電波切れ/.test(sig[1]), J(sig) + Math.round((Date.now() - t0) / 1000) + '秒');
    await shot(A, '169-offline');
    const cut = [];
    for (const w of [390, 320]) for (const pg of [A, B]) {
      await pg.setViewportSize({ width: w, height: w === 320 ? 568 : 844 }); await pg.waitForTimeout(500);
      const r = await pg.evaluate(() => { const e = document.querySelector('[data-card-pvp-signal]'); return e ? { over: e.scrollWidth - e.clientWidth, lines: Math.round(e.getBoundingClientRect().height), text: e.innerText } : null; });
      cut.push(`${w}:${r ? `${r.over}/${r.lines}px ${r.text}` : 'なし'}`); if (!r || r.over > 0) cut.bad = true;
      await shot(pg, `169-${w}-${pg === A ? 'me' : 'foe'}`); await pg.setViewportSize({ width: 390, height: 844 });
    }
    check('⑤ 169 知らせの文が、幅390・320で切れない', !cut.bad, cut.join('・'));
    await B.locator('[data-card-pvp-result]').waitFor({ timeout: 135000 });
    check('⑤ 169 そのあいだ、切れた側は勝ちにならない', !(await A.locator('[data-card-pvp-result]').count()));
    await A.evaluate(() => { window.__fakeWsMute = false; });
    await A.locator('[data-card-pvp-result]').waitFor({ timeout: 40000 });
    const res = [await A.locator('[data-card-pvp-result]').getAttribute('data-card-pvp-result'), await B.locator('[data-card-pvp-result]').getAttribute('data-card-pvp-result')];
    check('⑤ 169 つながり直すと、切れた側の負け・相手の勝ち(2台とも勝ちにならない)', res[0] === 'lose' && res[1] === 'win', J(res));
    check('実行時エラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) {
    if (SHOT && browser.contexts()[0]) for (const [ci, c] of browser.contexts().entries()) await shot(c.pages()[0], 'stop' + ci);
    check('検査が最後まで回る', false, String(e && e.message || e).slice(0, 300));
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
