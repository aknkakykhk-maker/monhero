#!/usr/bin/env node
// MFバトルカードのマルチ対戦の観戦(94-card-spectate.jsx)を、実際のブラウザの3つのページで確かめる(2026-10-27・カード部ナガメくん)。
// 案: docs/progress/card-multi-plus/README.md の「3. 観戦」
//
//   node tools/card/card-pvp-watch-browser-check.js
//   SHOT_DIR=<フォルダ> を付けると、観戦の画面と、見られている2人の画面の写真を残す
//
// ★外へはつながない。足場(偽の WebSocket と Node の中継・偽の Supabase)は card-pvp-browser-check.js と同じ。3つのページは別々の保存先
//   A(ホスト)と B が合言葉の部屋で戦い、C(B のフレンド)がマルチ対戦の入口の「マルチ対戦を観戦する」から途中で見始める
//   ① C の一覧に、対戦中のフレンド(A)の試合が出る(realtime:mhc-live)
//   ② 「見る」で観戦の画面になり、途中からでも、はじめからの手をもらって、いまの場面まで追いつく
//   ③ 見ている人の数が、A と B の対戦の画面に「👀 1」と出る
//   ④ 観戦の画面(対戦の盤面の観戦の形)に、両方の手札は裏の札(枚数だけ)で出る。表の手札は無い。C の場の山札は全部仮の札
//   ⑤ 観戦の通り道に流れた知らせに、山札・封・デッキの中身の項目が無い。B(ホストでない人)は観戦の通り道へ何も送らない
//   ⑥ 決着すると、観戦の画面に勝った人が出る。A・B の結果も今までどおり(片方が勝ち・片方が負け)
//   ⑦ 観戦をやめると、マルチ対戦の入口へ戻る
//   ⑧ 実行時エラーが無い・C は保存を書き換えない
//   ⑨ 「もう1戦」の2試合目で、ホストでない B が途中で投了すると、観戦の盤面に決着の帯(「ターン◯で ビーさんが投了しました」「エーさんの勝ち！」)が出る。
//      帯を閉じると、下のボタンは「観戦の一覧へ戻る」(2026-10-27 社長「観戦だと投了したら終わったのがわからない」「どちらがいつ投了したか」)
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const { eventStorySeed, expeditionWithoutTime } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8939;
const SHOT = process.env.SHOT_DIR || '';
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

// マルチの入口で相手を決めるボタンを押し、続くデッキ選びで「対戦へ」を押す(2026-10-30 社長「相手を選んだあとにデッキ選択」。前に使ったデッキが選ばれている)
const pvpGo = async (page, sel) => { await page.locator(sel).first().click(); await page.locator('[data-card-deck-pick-go]').click({ timeout: 10000 }); };

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const watchMsgs = []; // 観戦の通り道に流れた知らせ(topic と中身)
  try {
    const livePages = [];
    let relayQueue = Promise.resolve();
    const makeCtx = async (icon) => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      await ctx.exposeBinding('__fakeWsRelay', (_src, topic, payload, id, pid) => {
        if (/mhc-watch-|mhc-live/.test(topic)) watchMsgs.push({ topic, payload });
        relayQueue = relayQueue.then(() => Promise.all(livePages.filter((pg) => !pg.isClosed()).map((pg) => pg.evaluate(([t, pl, i, pi]) => { if (window.__fakeWsRecv) window.__fakeWsRecv(t, pl, i, pi); }, [topic, payload, id, pid]).catch(() => {}))));
        return relayQueue;
      });
      await ctx.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: route.request().method() === 'POST' && /rpc/.test(route.request().url()) ? '"wait"' : '[]' }));
      await ctx.addInitScript((ic) => {
        if (localStorage.getItem('mh_onboarded')) return;
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', ic === '🐣' ? 'ビー' : ic === '🦊' ? 'シー' : 'エー'); put('mh_breeder_icon', ic); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
      }, icon);
      await ctx.addInitScript(eventStorySeed()); await ctx.addInitScript(require('../boot/quiet-boot-seed').updateNoticeSeed()); await ctx.addInitScript(require('../boot/quiet-boot-seed').loginBonusDoneSeed()); await ctx.addInitScript(require('../boot/quiet-boot-seed').oneTimeNoticeSeed()); // みゅあの今日の助言などの一度きりの案内も済んだことにする // ログインボーナスの窓も同じく割りこむので受け取ったことにする // 更新履歴の告知の窓が後から割りこんで押せなくなるので、見たことにする(2026-11-11)
      await ctx.addInitScript(FAKE_WS);
      return ctx;
    };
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
    const starter = async (page, kit) => {
      await page.locator('[data-card-top="starter"]').waitFor({ timeout: 20000 });
      await page.locator(`[data-card-kit="${kit}"]`).click();
      await page.getByRole('button', { name: /にする$/ }).click();
      await require(require('path').join(__dirname, 'lib/starter-open-pass.js'))(page); // はじめのスターターを開ける画面を通す
      await page.locator('[data-card-quit]').waitFor({ timeout: 20000 });
      await page.locator('[data-card-quit]').click();
      await page.getByRole('button', { name: '飛ばす' }).last().click();
      await page.waitForTimeout(800);
      if (await page.locator('[data-card-top="result"]').count()) await page.getByRole('button').filter({ hasText: /トップ/ }).first().click().catch(() => {});
      await page.locator('[data-card-top="top"]').waitFor({ timeout: 20000 });
    };
    const toLobby = async (page) => {
      await page.locator('[data-card-cpu]').first().click({ timeout: 20000 });
      await page.locator('[data-card-mode-multi]').click(); // マルチの入口がすぐ開く(デッキは相手を決めたあとに選ぶ。2026-10-30)
      await page.locator('[data-card-pvp="idle"]').waitFor({ timeout: 10000 });
    };
    const [ctxA, ctxB, ctxC] = [await makeCtx('snegurochka_icon'), await makeCtx('🐣'), await makeCtx('🦊')];
    const A = await ctxA.newPage(), B = await ctxB.newPage(), C = await ctxC.newPage();
    await boot(A); await openCard(A); await starter(A, 'speed'); await toLobby(A);
    await pvpGo(A, '[data-card-pvp-create]');
    await A.locator('[data-card-pvp="waiting"]').waitFor({ timeout: 10000 });
    const code = (await A.locator('[data-card-pvp-room]').innerText()).trim();
    await boot(B); await openCard(B); await starter(B, 'powerful'); await toLobby(B);
    await B.locator('[data-card-pvp-code]').fill(code);
    await pvpGo(B, '[data-card-pvp-join]');
    await Promise.all([A.locator('[data-card-battle]').waitFor({ timeout: 20000 }), B.locator('[data-card-battle]').waitFor({ timeout: 20000 })]);
    // どちらがホストか(先に部屋を作った A のはず)。C のフレンドは、ホストでない B にする(フレンドが相手側でも見られるか)
    const hostIsA = await A.evaluate(() => { const r = CARD_PVP.get(); return r.me.at < r.foe.at || (r.me.at === r.foe.at && r.me.id < r.foe.id); });
    const bidB = await B.evaluate(() => ensureBreederId());
    // C: 名簿に B だけを入れて(承認済みのフレンドのふり)、マルチ対戦の入口へ。試合が少し進んでから見始める(途中から)
    await C.addInitScript((id) => { window.__mhCardPvpRosterTest = [{ otherId: id, userName: 'ビー' }]; }, bidB);
    await boot(C);
    const beforeC = await C.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('mh_')).map((k) => [k, localStorage.getItem(k)])));
    await openCard(C); await starter(C, 'speed'); await toLobby(C);
    const beforeC2 = await C.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('mh_')).map((k) => [k, localStorage.getItem(k)])));
    await A.waitForTimeout(6000);
    await C.locator('[data-card-watch-open]').click();
    const row = await C.locator('[data-card-watch-go]').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const friendBadge = await C.locator('[data-card-watch-row] [data-card-watch-friend]').count();
    check('① C の一覧に、対戦中の試合が出る・フレンドの試合には「フレンド」の札', hostIsA && row && friendBadge === 1, `ホストはA: ${hostIsA}・札 ${friendBadge}`);
    await shot(C, 'watch-01-list');
    await C.locator('[data-card-watch-go]').first().click();
    const caught = await C.waitForFunction(() => { const w = CARD_WATCH.get(); return w.phase === 'watching' && w.n > 0 && w.n >= w.hostN - 1; }, null, { timeout: 15000 }).then(() => true).catch(() => false);
    const w0 = await C.evaluate(() => { const w = CARD_WATCH.get(); return { n: w.n, hostN: w.hostN, side: w.side, phase: w.phase }; });
    check('② 途中から見始めても、はじめからの手をもらって、いまの場面まで追いつく', caught && w0.n >= 3, JSON.stringify(w0));
    check('② フレンド(ホストでない B)が下に出る', w0.side === 1);
    // ⑩ 観戦を始めたら観戦の曲(2026-10-30。まだ選んでいない人はマルチ対戦の曲 ichika_battle)
    const watchBgm = await C.waitForFunction(() => { const p = (Audio_.diagnose().playing || []).find((x) => x.kind === 'bgm'); return p && p.key === 'ichika_battle' ? p.key : null; }, null, { timeout: 10000 }).then((h) => h.jsonValue()).catch(() => null);
    check('⑩ 観戦を始めると観戦の曲(選んでいなければマルチ対戦の曲)に替わる', watchBgm === 'ichika_battle', String(watchBgm));
    const eyesA = await A.locator('[data-card-pvp-eyes]').waitFor({ timeout: 8000 }).then(() => A.locator('[data-card-pvp-eyes]').getAttribute('data-card-pvp-eyes')).catch(() => null);
    const eyesB = await B.locator('[data-card-pvp-eyes]').waitFor({ timeout: 8000 }).then(() => B.locator('[data-card-pvp-eyes]').getAttribute('data-card-pvp-eyes')).catch(() => null);
    check('③ 見ている人の数が、2人の対戦の画面に「👀 1」と出る', eyesA === '1' && eyesB === '1', `${eyesA} / ${eyesB}`);
    await shot(C, 'watch-02-screen'); await shot(A, 'watch-03-host'); await shot(B, 'watch-04-guest');
    // ⑪ 自由文のコメント(2026-10-30 社長「マルチと観戦で自由文のコメントも」): 全員のコメントが全員に見える・連絡先は送る前に弾く
    const sendChat = async (page, text) => {
      await page.locator('[data-card-chat-open]').click();
      await page.locator('[data-card-chat-input]').fill(text);
      await page.locator('[data-card-chat-send]').click();
      const why = await page.locator('[data-card-chat-why]').innerText({ timeout: 800 }).catch(() => '');
      await page.locator('[data-card-chat-close]').click().catch(() => {});
      return why;
    };
    // 自動で打つ速さを落とす(コメントを送るあいだに決着しないように)。終わったら戻す
    for (const page of [A, B]) await page.evaluate(() => { window.__mhCardPvpAutoMs = 6000; });
    await A.waitForTimeout(800);
    await sendChat(C, 'がんばれ！');
    const flowSeen = await C.locator('[data-card-chat-flow="watch"] [data-card-chat-flow-row]').first().waitFor({ timeout: 4000 }).then(() => true).catch(() => false);
    await A.waitForTimeout(3200); // 3秒あけてから
    await sendChat(A, 'いい勝負だね');
    const contactWhy = await (async () => { await A.waitForTimeout(3200); return sendChat(A, 'LINE: abc_123'); })();
    const has = (page, kind, text) => page.waitForFunction(([k, x]) => CARD_CHAT.get().list.some((r) => r.kind === k && r.text === x), [kind, text], { timeout: 8000 }).then(() => true).catch(() => false);
    const seenAll = { AfromC: await has(A, 'watch', 'がんばれ！'), BfromC: await has(B, 'watch', 'がんばれ！'), BfromA: await has(B, 'foe', 'いい勝負だね'), CfromA: await has(C, 'player', 'いい勝負だね') };
    const leaked = await B.evaluate(() => CARD_CHAT.get().list.some((r) => /abc_123/.test(r.text)));
    for (const page of [A, B]) await page.evaluate(() => { window.__mhCardPvpAutoMs = 700; });
    if (SHOT) { await shot(C, 'watch-07-chat'); }
    check('⑪ 観戦の人のコメントが対戦の2人にも届き、対戦の人のコメントが相手と観戦の人に届く・観戦では流れる',
      seenAll.AfromC && seenAll.BfromC && seenAll.BfromA && seenAll.CfromA && flowSeen, JSON.stringify({ ...seenAll, flowSeen }));
    check('⑪ 連絡先(LINE のID)は送る前に弾いて「送れません」と出し、相手に届かない', /送れません/.test(contactWhy) && !leaked, contactWhy);
    // 場が進むと画面の描き直しが少し遅れるので、裏の札の数と手札の数がそろう瞬間を待ってから読む
    await C.waitForFunction(() => { const st = CARD_WATCH.get().st; const b = [0, 1].map((p) => document.querySelectorAll(p === 0 ? '[data-card-watch-hand="0"] img' : '[data-card-hand-of="1"] img').length); return st && b[0] === Math.min(8, st.players[0].hand.length) && b[1] === st.players[1].hand.length; }, null, { timeout: 10000 }).catch(() => {});
    const hid = await C.evaluate(() => { const st = CARD_WATCH.get().st; return { deck: st.players.every((p) => p.deck.every((no) => no === CARD_PVP_HIDDEN)), backs: [0, 1].map((p) => document.querySelectorAll(p === 0 ? '[data-card-watch-hand="0"] img' : '[data-card-hand-of="1"] img').length), front: document.querySelectorAll('[data-card-hand-card]').length, hands: st.players.map((p) => p.hand.length) }; });
    check('④ 観戦の画面に、両方の手札が裏の札で出る・山札は全部仮の札', hid.deck && hid.front === 0 && hid.backs[0] === Math.min(8, hid.hands[0]) && hid.backs[1] === hid.hands[1], JSON.stringify(hid));
    // 終わるまで追う(途中で、観戦の場が当てられなくなっていないか)
    const deadline = Date.now() + 300000;
    let broke = '';
    while (Date.now() < deadline) {
      if ((await A.locator('[data-card-pvp-result]').count()) && (await B.locator('[data-card-pvp-result]').count())) break;
      const ph = await C.evaluate(() => CARD_WATCH.get().phase);
      if (ph === 'broken') { broke = await C.evaluate(() => CARD_WATCH.get().error); break; }
      await A.waitForTimeout(500);
    }
    const rA = await A.locator('[data-card-pvp-result]').getAttribute('data-card-pvp-result').catch(() => null);
    const rB = await B.locator('[data-card-pvp-result]').getAttribute('data-card-pvp-result').catch(() => null);
    check('⑥ 2人の対戦は今までどおり最後まで戦えて、片方が勝ち・片方が負け', !!rA && !!rB && rA !== rB && !broke, `${rA} / ${rB} ${broke}`);
    const over = await C.locator('[data-card-watch-over]').waitFor({ timeout: 10000 }).then(() => C.locator('[data-card-watch-over]').getAttribute('data-card-watch-over')).catch(() => null);
    // 観戦の見え方は B が下(0)。B が勝ったなら 0、A が勝ったなら 1
    const want = rB === 'win' ? '0' : '1';
    check('⑥ 決着すると、観戦の画面に勝った人が出る', over === want, `${over}(B は ${rB})`);
    await shot(C, 'watch-05-over');
    // ⑤ 流れた知らせ
    const keys = new Set();
    const walk = (v) => { if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { keys.add(k); walk(x); }); };
    watchMsgs.forEach((m) => walk(m.payload));
    const bad = ['seed', 'salt', 'cards', 'deck', 'st', 'seal', 'guts'].filter((k) => keys.has(k));
    const idB = await B.evaluate(() => CARD_PVP.get().me.id);
    const fromB = watchMsgs.filter((m) => m.payload && m.payload.from === idB).length;
    check('⑤ 観戦の通り道に、山札・封・デッキの中身・場そのものの項目が無い', bad.length === 0 && watchMsgs.length > 0, `${bad.join(',')} / ${watchMsgs.length}通`);
    check('⑤ ホストでない B は、観戦の通り道へ何も送らない', fromB === 0, `${fromB}通`);
    if (await C.locator('[data-card-watch-over]').count()) await C.locator('[data-card-watch-over]').click();
    await C.locator('[data-card-watch-leave]').click();
    await C.locator('[data-card-pvp="idle"]').waitFor({ timeout: 10000 });
    // ⑨ 2試合目(同じ部屋の「もう1戦」)を見て、B の投了で終わる
    await A.locator('[data-card-pvp-again]').click(); await B.locator('[data-card-pvp-again]').click();
    const again = await Promise.all([A.locator('[data-card-battle]').waitFor({ timeout: 20000 }), B.locator('[data-card-battle]').waitFor({ timeout: 20000 })]).then(() => true).catch(() => false);
    await A.waitForTimeout(4000);
    if (!(await C.locator('[data-card-watch-go]').count())) await C.locator('[data-card-watch-open]').click().catch(() => {});
    const row2 = await C.locator('[data-card-watch-go]').first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    if (row2) await C.locator('[data-card-watch-go]').first().click();
    const watching2 = await C.waitForFunction(() => { const w = CARD_WATCH.get(); return w.phase === 'watching' && w.n > 0 && !!document.querySelector('[data-card-watch-badge]'); }, null, { timeout: 15000 }).then(() => true).catch(() => false);
    check('⑨ 「もう1戦」の2試合目も、観戦の一覧から盤面で見られる', again && row2 && watching2, `もう1戦 ${again}・一覧 ${row2}・観戦 ${watching2}`);
    await B.locator('[data-card-quit]').click();
    await B.getByRole('button', { name: '投了する' }).click();
    const over2 = await C.locator('[data-card-watch-over]').waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    const ov = await C.evaluate(() => ({
      how: document.querySelector('[data-card-watch-over]')?.getAttribute('data-card-watch-over-how'),
      sub: (document.querySelector('[data-card-watch-over-sub]')?.textContent || '').replace(/\s/g, ''),
      head: (document.querySelector('[data-card-watch-over-head]')?.textContent || '').replace(/\s/g, ''),
      inView: (() => { const r = document.querySelector('[data-card-watch-over-head]')?.getBoundingClientRect(); return !!r && r.top >= 0 && r.bottom <= window.innerHeight; })(),
    }));
    check('⑨ B が投了すると、観戦の盤面に決着の帯が出て、いつ・だれが投了して・だれが勝ったかが分かる', over2 && ov.how === 'surrender' && /^ターン\d+でビーさんが投了しました$/.test(ov.sub) && ov.head === 'エーさんの勝ち！' && ov.inView, JSON.stringify(ov));
    await C.waitForTimeout(800); await shot(C, 'watch-06-surrender');
    await C.locator('[data-card-watch-over]').click();
    const leave2 = (await C.locator('[data-card-watch-leave]').textContent().catch(() => '')) || '';
    check('⑨ 決着の帯を閉じると盤面が見え、下のボタンは「観戦の一覧へ戻る」', leave2 === '観戦の一覧へ戻る', leave2);
    await C.locator('[data-card-watch-leave]').click();
    await C.locator('[data-card-pvp="idle"]').waitFor({ timeout: 10000 });
    const afterC = await C.evaluate(() => Object.fromEntries(Object.keys(localStorage).filter((k) => k.startsWith('mh_')).map((k) => [k, localStorage.getItem(k)])));
    const changed = Object.keys({ ...beforeC2, ...afterC }).filter((k) => (k === 'mh_expedition_v1' ? expeditionWithoutTime(beforeC2[k]) !== expeditionWithoutTime(afterC[k]) : beforeC2[k] !== afterC[k]) && !/^mh_(last_|session|boot|app_open|bgm|se_|ui_|debug|visit|playtime|screen_trail_v1|crash_watch_v1)/.test(k)); // mh_crash_watch_v1 … 落ちたときの記録の「いまの様子」(15秒ごとに上書き) // mh_screen_trail_v1 … 画面の出来事を最近30件だけ残す記録(10-core・新しいキー) // 遊んだ時間(mh_playtime_v1)は時間がたてば書かれる(観戦とは関係ない)
    check('⑦ 観戦をやめると、マルチ対戦の入口へ戻る', true);
    check('⑧ 観戦では保存を書き換えない', changed.length === 0 && !!beforeC, changed.join(', '));
    check('⑧ 実行時エラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
    await ctxA.close(); await ctxB.close(); await ctxC.close();
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})();
