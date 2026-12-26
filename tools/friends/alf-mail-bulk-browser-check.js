// 助手ライフ: 置き手紙を「まとめて書く」「まとめて読む・お礼」(2026-12-26 r1223-1002)を、本物のゲームを開いて確かめる
//   node tools/friends/alf-mail-bulk-browser-check.js [--shots <出力先>]
// Supabase は偽物(このファイルの中の表)。相手の名前は、実在の人に寄らない仮の名前。
//   ① 10人: 宛先を外す・1人だけ別の言葉・連絡先や本名は止まる・続けて2回押しても1人1通・送るのは1通ずつ
//   ② 途中で返事が切れても、続けて送れば1人1通・ビートPは1通50を1回だけ
//   ③ 返事が切れたまま窓を閉じて、ゲームを開き直しても、ビートPとミッションは1回だけ付く(届いていなければ付かず、送り直せる)
//   ⑧ 画面(タブ)を2つ開いていても、受け取りは1回だけ / 返事待ちの項目が無い古い保存・壊れた保存でも始められる
//   ④ 来ないようにした人・自由文を見ない人・ブロックされた人・切にした人・今日もう送った人には送らない
//   ⑤ フレンド0人・1人・50人 / 今日の分を送り終えた後
//   ⑥ まとめてお礼: まだ返していない分だけ。先に付いたお礼は書き換えない
//   ⑦ 縦390・縦320・横844 で字が切れない・はみ出さない・「送る」が押せる / ページのエラーが出ない
'use strict';
const { eachPage } = require('../browser/each-page'); // 同時に開く画面は3つまで・混んでいれば減らす(ほかの検査を遅くしない)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = 9265;
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require('../boot/quiet-boot-seed');
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk } = require('../assistant/life-browser-shared');
const at = process.argv.indexOf('--shots'), shotDir = at > 0 ? path.resolve(process.argv[at + 1]) : null;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const NOW = Date.parse('2026-12-26T15:00:00+09:00'), DAY = '2026-12-26';
const ago = (min) => new Date(NOW - min * 60000).toISOString();
const NAMES = ['あおい', 'ゆうと', 'みさき', 'つばさ', 'はると', 'なな', 'れん', 'そら', 'ひなた', 'すず'];
const TO = '[data-alf-mail-to]', SEND = '[data-alf-mail-send]', RESULT = '[data-alf-mail-result]', RETRY = '[data-alf-mail-retry]', CLOSE = '[data-alu-sheet-close]', INPUT = '[data-alf-mail-input]';
const WRITE = '[data-assistant-life-visit-open="write"]', READ = '[data-assistant-life-visit-open="notes"]';

// 偽の表。cutAt … その人への1通は「書けたのに返事だけ切れる」。lostAt … 届く前に切れる。offline … 切れている間は全部だめ
const makeDb = (count, incoming = 3) => {
  const list = Array.from({ length: count }, (_, i) => ({ id: `kari${String(i + 1).padStart(3, '0')}-friend`, name: NAMES[i] || `ともだち${i + 1}` }));
  return { list, incoming, visits: [], blocked: new Set(), closed: new Set(), posts: [], patches: [], busy: 0, max: 0, offline: false, cutAt: null, lostAt: null, self: null };
};
const routeDb = (db) => async (r) => {
  const u = new URL(r.request().url()), table = u.pathname.split('/').pop(), q = u.searchParams, method = r.request().method();
  const json = (body, status = 200) => r.fulfill({ status, contentType: 'application/json', body: typeof body === 'string' ? body : JSON.stringify(body) });
  const self = ((q.get('or') || '').match(/(?:requester_id|host_id)\.eq\.([\w-]+)/) || [])[1];
  if (self && !db.self) {
    db.self = self;
    db.list.slice(0, db.incoming).forEach((f, i) => db.visits.push({ id: 100 + i, visitor_id: f.id, kind: 'player', host_id: self, word: 12, day: DAY, assistants: [], note: ['昨日の演奏、すてきだった！', 'お部屋がお気に入り！', '今日もよろしくね'][i % 3], note_to: null, thanks: null, created_at: ago(30 * (i + 1)) }));
  }
  if (table === 'assistant_life_friend_switch') return json([{ mode: 'on' }]);
  if (table === 'assistant_life_friend_houses') return method !== 'GET' ? json('', 201) : json(db.list.map((f, i) => ({ breeder_id: f.id, updated_at: ago(60 + i), open: !db.closed.has(f.id), house: { v: 1, ids: ['mua', 'kiki'], r: { mua: { at: 'home', d: 'snack', m: 'happy' }, kiki: { at: 'home', d: 'cards', m: 'happy' } } } })));
  if (table === 'friend_links') {
    if (db.offline) return r.abort();
    const one = (q.get('or') || '').includes('and(');
    return json(db.list.filter(f => !db.blocked.has(f.id) && (!one || q.get('or').includes(f.id))).map(f => ({ requester_id: db.self, target_id: f.id, status: 'accepted', blocked_by: null, created_at: ago(9000), updated_at: ago(5) })));
  }
  if (table === 'friend_profiles' || table === 'breeder_profiles') return json(db.list.map(f => ({ breeder_id: f.id, user_name: f.name, last_seen_at: ago(60) })));
  if (table === 'assistant_life_friend_visits') {
    if (db.offline) return r.abort();
    if (method === 'GET') return json(db.visits.filter(v => ['host_id', 'visitor_id', 'kind', 'day', 'id'].every(k => !(q.get(k) || '').startsWith('eq.') || String(v[k]) === q.get(k).slice(3))).slice(0, Number(q.get('limit') || 1000)));
    const body = r.request().postDataJSON();
    db.busy++; db.max = Math.max(db.max, db.busy);
    try {
      await new Promise(done => setTimeout(done, 25));
      if (method === 'PATCH') {
        const v = db.visits.find(x => `eq.${x.id}` === q.get('id')); db.patches.push(v && v.id);
        if (!v || (q.get('thanks') === 'is.null' && v.thanks !== null)) return json([]);
        v.thanks = body.thanks;
        return /representation/.test(r.request().headers().prefer || '') ? json([v]) : json('', 204);
      }
      if (body.kind === 'player') db.posts.push(body);
      if (body.host_id === db.lostAt) { db.lostAt = null; db.offline = true; return r.abort(); }
      if (db.blocked.has(body.host_id)) return json({ message: 'フレンドではありません' }, 400);
      if (db.closed.has(body.host_id)) return json({ message: '行き来を切にしています' }, 400);
      if (db.visits.some(v => ['visitor_id', 'host_id', 'day', 'kind'].every(k => v[k] === body[k]))) return json({ code: '23505', message: 'duplicate' }, 409);
      db.visits.unshift({ ...body, id: 800 + db.visits.length, created_at: ago(0), thanks: null });
      if (body.host_id === db.cutAt) { db.cutAt = null; db.offline = true; return r.abort(); }
      return json('', 201);
    } finally { db.busy--; }
  }
  if (table === 'assistant-chat') return json({ ok: false, kind: 'tired' });
  return json([]);
};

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
  const toVisit = async (page, count) => {
    await toHome(page); await finishTalk(page);
    // 2つ目の画面では、HOME でも「前回、途中で終わった」の知らせが重なることがある。閉じてから押す
    for (let i = 0; i < 12 && !await page.locator('[data-alu-tab="visit"],[data-assistant-life-icon="visit"]').count(); i++) {
      await page.getByRole('button', { name: '閉じる', exact: true }).last().click({ timeout: 500 }).catch(() => {});
      await page.locator('[data-home-assistant-life]').first().click({ timeout: 2500 }).catch(() => {});
      await page.waitForTimeout(300);
    }
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    // 2つ目の画面では「前回、途中で終わった」の知らせが重なることがあるので、閉じてから押す
    for (let i = 0; i < 8 && !await page.locator(WRITE).count(); i++) {
      await page.getByRole('button', { name: '閉じる', exact: true }).last().click({ timeout: 500 }).catch(() => {});
      await page.locator('[data-alu-tab="visit"],[data-assistant-life-icon="visit"]:visible').first().click({ timeout: 1500 }).catch(() => {});
      await page.waitForTimeout(300);
    }
    await page.locator(WRITE).waitFor();
    if (count) await page.locator('[data-alf-house]').first().waitFor();
  };
  const open = async (w, h, db, context = null) => {
    const page = await (context || await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: shotDir ? 2 : 1, timezoneId: 'Asia/Tokyo' })).newPage();
    page.on('pageerror', e => errors.push(`${w}x${h}: ${e}`));
    await page.clock.setFixedTime(new Date(NOW));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = ['assistant_life_friend']; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); });
    for (const init of [quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed]) await page.addInitScript(init());
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false });
    if (db.list[0]) await page.addInitScript((id) => { if (localStorage.getItem('mh_alf_sent_notes_v1') === null) localStorage.setItem('mh_alf_sent_notes_v1', JSON.stringify([{ host: id, day: '2026-12-25', at: Date.parse('2026-12-25T15:00:00+09:00'), name: 'あおい', word: 12, note: '昨日はありがとう！' }])); }, db.list[0].id);
    await page.route(/supabase|functions\/v1/, routeDb(db));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toVisit(page, db.list.length);
    return page;
  };
  const tap = (page, sel) => page.locator(sel).first().click();
  const twice = (page, sel) => page.locator(sel).first().evaluate(b => { b.click(); b.click(); });
  const settled = async (page) => { await page.locator(RESULT).waitFor(); await page.waitForFunction(() => ![...document.querySelectorAll('.alf-mail button')].some(b => b.innerText.includes('止める')), null, { timeout: 30000 }); };
  // もらった物(ギフトの箱の置き手紙のビートP・ミッションの数)
  const got = (page) => page.evaluate(() => {
    const gifts = (JSON.parse(localStorage.getItem('mh_gifts') || '[]')).filter(g => /^alf_player_/.test(g.id)), m = JSON.parse(localStorage.getItem('mh_missions') || '{}');
    return { n: gifts.length, ids: new Set(gifts.map(g => g.id)).size, p: gifts.reduce((a, g) => a + g.rewards.reduce((b, r) => b + (r.type === 'beatPoint' ? r.amount : 0), 0), 0),
      visit: Object.entries(m.daily || {}).filter(([k]) => /friendVisit/i.test(k)).map(([, v]) => v)[0] || 0, wait: Object.keys(JSON.parse(localStorage.getItem('mh_assistant_life_friend_v1') || '{}').mail || {}).length };
  });
  const cut = (page) => page.evaluate(() => { const ng = []; for (const el of document.querySelectorAll('.alf-mail,.alf-mail .foot,.alf-mail .scroll,.alf-mail button,.alf-mail p,.alf-mail span')) { if (!el.getClientRects().length) continue; const r = el.getBoundingClientRect(); if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).display !== 'inline') ng.push(`切れる「${el.innerText.slice(0, 16)}」`); if (r.right > innerWidth + 2 || r.left < -2) ng.push(`はみ出す「${el.innerText.slice(0, 16)}」`); } return [...new Set(ng)]; });
  const pressable = (page, sel) => page.locator(sel).first().evaluate(b => { const r = b.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1 && r.height >= 44 && b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
  const shot = async (page, name) => { if (shotDir) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(shotDir, `${name}.png`) }); } };

  const ten = async (w, h) => {
    const db = makeDb(10), page = await open(w, h, db), tag = `${w}x${h}`, ids = db.list.map(f => f.id);
    await shot(page, `list-${tag}`);
    await tap(page, WRITE); await page.locator(TO).first().waitFor();
    check(`① ${tag}: まだ書いていない10人が選ばれ、合計 500 と出る`, await page.locator(`${TO}:checked`).count() === 10 && /500/.test(await page.locator(SEND).innerText()));
    const c1 = await cut(page); check(`⑦ ${tag}: 書く窓の字が切れない`, !c1.length, c1.join(' / ')); check(`⑦ ${tag}: 「送る」が送らずに押せる`, await pressable(page, SEND));
    if (w > h) check(`⑦ ${tag}: 注意書きが途中で隠れない`, await page.locator('.alf-mail .draft .alu-n').evaluate(p => p.getBoundingClientRect().bottom <= p.closest('.scroll').getBoundingClientRect().bottom + 1));
    await shot(page, `write-${tag}`);
    for (const bad of ['本名は書けません', 'https://example.com', '09012345678']) { await page.locator(INPUT).fill(bad); check(`① ${tag}: 「${bad}」は送れない`, await page.locator(SEND).isDisabled()); }
    await page.locator('[data-alf-mail-recent]').selectOption('1');
    await tap(page, `${TO}[data-alf-mail-to="${ids[0]}"]`);
    await tap(page, `[data-alf-mail-edit="${ids[1]}"]`); await page.locator(INPUT).fill('住所はひみつ'); check(`① ${tag}: 1人だけの言葉でも、本名や住所は決められない`, await page.locator('[data-alf-mail-done]').isDisabled());
    await page.locator(INPUT).fill('また一緒に演奏しよう！'); await shot(page, `personal-${tag}`); await tap(page, '[data-alf-mail-done]');
    db.cutAt = ids[2];
    await twice(page, SEND); await settled(page); await page.locator(RETRY).waitFor();
    const mid = await got(page);
    check(`② ${tag}: 返事が切れたら、そこで止まる`, db.posts.length === 2 && mid.p === 50 && mid.wait === 1, JSON.stringify(mid));
    await shot(page, `cut-${tag}`);
    db.offline = false; await twice(page, RETRY); await settled(page); await page.waitForTimeout(300);
    const end = await got(page);
    check(`② ${tag}: 続けて送ると、9人に1通ずつ・450 ビートP を1回だけ`, db.posts.length === 9 && new Set(db.posts.map(p => p.host_id)).size === 9 && !db.posts.some(p => p.host_id === ids[0]) && end.p === 450 && end.ids === 9 && end.wait === 0 && /450/.test(await page.locator(RESULT).innerText()), JSON.stringify(end));
    check(`② ${tag}: ミッション「フレンドの家へ行く」は送れた数だけ`, end.visit === 9, String(end.visit));
    check(`① ${tag}: 1人だけ別の言葉・ほかは共通の言葉`, db.posts.find(p => p.host_id === ids[1]).note === 'また一緒に演奏しよう！' && db.posts.filter(p => p.host_id !== ids[1]).every(p => p.note === '昨日はありがとう！'));
    check(`① ${tag}: 送るのは1通ずつ`, db.max === 1, String(db.max));
    await shot(page, `result-${tag}`); await tap(page, CLOSE);
    // ⑥
    await page.evaluate(() => alfFetchVisits(true)); await tap(page, READ); await page.locator('[data-alf-mail-thanks]').waitFor();
    const c2 = await cut(page); check(`⑦ ${tag}: 読む窓の字が切れない`, !c2.length, c2.join(' / ')); check(`⑦ ${tag}: 「お礼を返す」が送らずに押せる`, await pressable(page, '[data-alf-mail-thanks]'));
    await shot(page, `read-${tag}`);
    db.visits.find(v => v.id === 101).thanks = 5; // 別の端末で先に返したお礼
    await twice(page, '[data-alf-mail-thanks]'); await settled(page);
    check(`⑥ ${tag}: まだ返していない分だけ。先に付いたお礼は変わらない`, db.visits.filter(v => v.id < 200).map(v => v.thanks).join() === '0,5,0' && db.patches.length === 3, db.patches.join());
    check(`⑥ ${tag}: お礼ではビートPもミッションも増えない`, JSON.stringify(await got(page)) === JSON.stringify(end));
    await tap(page, CLOSE); await tap(page, WRITE); await page.locator(TO).first().waitFor();
    check(`⑤ ${tag}: 今日送った人は、もう宛先に出ない`, await page.locator(TO).count() === 1 && await page.locator('[data-alf-mail-sent] p').count() === 9);
    await page.close();
  };
  const reopen = async () => {
    const db = makeDb(3, 0), page = await open(390, 844, db), ids = db.list.map(f => f.id);
    db.cutAt = ids[0]; // 1人目: 届いたのに返事だけ切れる
    await tap(page, WRITE); await page.locator(SEND).waitFor(); await tap(page, SEND); await settled(page);
    const s0 = await got(page);
    db.offline = false; await page.reload({ waitUntil: 'domcontentloaded' }); await toVisit(page, 3);
    await tap(page, WRITE); await page.locator('[data-alf-mail-sent]').waitFor(); await page.waitForTimeout(400);
    const s1 = await got(page);
    check('③ 届いていた1通は、開き直した時に 50 ビートP とミッションが1回だけ付く', s0.p === 0 && s1.p === 50 && s1.visit === 1 && s1.wait === 0, JSON.stringify([s0, s1]));
    const second = await page.locator(`${TO}:checked`).first().getAttribute('data-alf-mail-to');
    db.lostAt = second; // 次の人: 届く前に切れる
    await tap(page, SEND); await settled(page); db.offline = false;
    await page.reload({ waitUntil: 'domcontentloaded' }); await toVisit(page, 3); await tap(page, WRITE); await page.locator(TO).first().waitFor(); await page.waitForTimeout(400);
    const s2 = await got(page);
    check('③ 届いていない1通は、付かずに宛先へ残る', s2.p === 50 && await page.locator(TO).count() === 2, JSON.stringify(s2));
    await tap(page, SEND); await settled(page); await page.waitForTimeout(300);
    const s3 = await got(page);
    check('③ 送り直すと、3人に1通ずつ・150 ビートP', s3.p === 150 && s3.visit === 3 && s3.wait === 0 && db.visits.filter(v => v.kind === 'player').length === 3, JSON.stringify(s3));
    // 1人ずつ書く方でも同じ(前からある道)
    const db2 = makeDb(1, 0), p2 = await open(390, 844, db2);
    db2.cutAt = db2.list[0].id;
    const r1 = await p2.evaluate((id) => assistantLifeFriendLeaveNote(id, { word: 1, name: 'あおい' }), db2.list[0].id);
    db2.offline = false;
    const r2 = await p2.evaluate((id) => Promise.all([0, 0].map(() => assistantLifeFriendLeaveNote(id, { word: 2, name: 'あおい' }))), db2.list[0].id);
    await p2.waitForTimeout(300); const s4 = await got(p2);
    check('③ 1人ずつ書く方でも、届いていた1通の分が1回だけ付く', !r1.ok && r2[0].ok && r2[0].word === 1 && !r2[1].ok && s4.p === 50 && s4.visit === 1 && db2.visits.filter(v => v.kind === 'player').length === 1, JSON.stringify([r1.ok, r2.map(r => [r.ok, r.word]), s4, db2.visits.length]));
    await page.close(); await p2.close();
  };
  const tabs = async () => {
    const db = makeDb(2, 0), a = await open(390, 844, db), ids = db.list.map(f => f.id);
    const old = await a.evaluate(() => {
      const v = (mail) => normalizeAssistantLifeFriend({ day: '2026-12-26', look: 1, looked: { x1: 1 }, ...(mail === undefined ? {} : { mail }) });
      const ok = { day: '2026-12-26', at: Date.now(), word: 1, note: '', name: 'あおい', to: null, ids: [] };
      return [v(undefined), v(null), v([1]), v({ x: null, y: { day: 'a' }, z: { ...ok, at: Date.now() - 3 * 86400000 } }), v({ good: ok })].map(s => [Object.keys(s.mail).join(), s.look, s.looked.x1]);
    });
    check('⑧ 古い保存・壊れた保存は空から始まり、ほかの記録はそのまま', JSON.stringify(old) === JSON.stringify([['', 1, 1], ['', 1, 1], ['', 1, 1], ['', 1, 1], ['good', 1, 1]]), JSON.stringify(old));
    db.cutAt = ids[0];
    await tap(a, WRITE); await a.locator(SEND).waitFor(); await tap(a, SEND); await settled(a); db.offline = false; // 画面A: 1人目の返事だけ切れた
    const b = await open(390, 844, db, a.context()); await b.waitForTimeout(500); // 画面B: 開いた時に照合する
    await tap(b, WRITE); await b.locator('[data-alf-mail-sent]').waitFor(); await b.waitForTimeout(400);
    const s1 = await got(b);
    await tap(a, RETRY); await settled(a); await a.waitForTimeout(400);
    const s2 = await got(a);
    check('⑧ 画面Bで受け取った後に画面Aで続けても、同じ1通を2回受け取らない', s1.p === 50 && s1.visit === 1 && s2.p === 100 && s2.ids === s2.n && s2.wait === 0, JSON.stringify([s1, s2]));
    const r = await b.evaluate((id) => assistantLifeFriendLeaveNote(id, { word: 7, name: 'ゆうと' }), ids[1]); // 画面Aで送り終えた人へ、画面Bから同じ言葉
    const s3 = await got(b);
    check('⑧ 画面Aで送った人へ画面Bから同じ言葉を送っても、増えない', !r.ok && s3.p === 100 && db.visits.filter(v => v.kind === 'player').length === 2, JSON.stringify([r, s3]));
    await a.context().close();
  };
  const guard = async () => {
    const db = makeDb(10), page = await open(390, 844, db), ids = db.list.map(f => f.id);
    await page.evaluate((a) => assistantLifeFriendSetSettings({ muted: [a[0]], noteOff: [a[1]] }), ids);
    await tap(page, WRITE); await page.locator(TO).first().waitFor();
    check('④ 来ないようにした人・自由文を見ない人は宛先に出ない', await page.locator(TO).count() === 8);
    db.blocked.add(ids[2]); db.closed.add(ids[3]); // 窓を開いた後に、ブロックされた・切にされた
    db.visits.push({ id: 700, kind: 'player', visitor_id: db.self, host_id: ids[4], day: DAY, word: 3, note: null, assistants: [], thanks: null, created_at: ago(1) }); // 別の端末で今日送った
    await tap(page, SEND); await settled(page); await page.waitForTimeout(300);
    const s = await got(page);
    check('④ ブロックされた人・切にした人・別の端末で送った人には届かない。ほかの人には届く', db.visits.filter(v => v.visitor_id === db.self && v.id >= 800).map(v => v.host_id).sort().join() === ids.slice(5).join() && !db.posts.some(p => p.host_id === ids[2] || p.host_id === ids[4]), db.posts.map(p => p.host_id.slice(0, 7)).join());
    check('④ ビートPは届いた5通ぶんだけ', s.p === 250 && s.visit === 5 && s.wait === 0, JSON.stringify(s));
    await tap(page, CLOSE); await page.evaluate(() => assistantLifeFriendSetSettings({ noteShow: false })); await tap(page, WRITE); await page.locator('.alf-mail').waitFor(); await page.waitForTimeout(500);
    check('④ 自由文を見ない設定なら、自由文は書けない', await page.locator(INPUT).count() === 0);
    await page.close();
  };
  const crowd = async () => {
    const none = makeDb(0), p0 = await open(390, 844, none);
    await tap(p0, WRITE); await p0.getByText('フレンドの登録後に利用できます').waitFor(); check('⑤ 0人: 案内だけで、送れない', await p0.locator(SEND).count() === 0); await p0.close();
    const db = makeDb(50, 50), page = await open(390, 844, db);
    await tap(page, WRITE); await page.locator(SEND).waitFor(); await twice(page, SEND); await settled(page); await page.waitForTimeout(500);
    const s = await got(page);
    check('⑤ 50人: 1人1通・2,500 ビートP・一度に1通ずつ', db.posts.length === 50 && s.p === 2500 && s.ids === 50 && s.visit === 50 && db.max === 1, JSON.stringify(s));
    await tap(page, CLOSE); await page.evaluate(() => alfFetchVisits(true)); await tap(page, READ); await page.locator('[data-alf-mail-thanks]').waitFor();
    check('⑤ 50人へ送った後でも、届いた50通が全部読める', await page.locator('[data-alf-note]').count() === 50, String(await page.locator('[data-alf-note]').count()));
    await page.close();
  };
  const jobs = { ten390: () => ten(390, 844), ten320: () => ten(320, 568), ten844: () => ten(844, 390), reopen, tabs, guard, crowd };
  const only = process.env.ALF_ONLY ? process.env.ALF_ONLY.split(',') : Object.keys(jobs);
  await eachPage(only, k => jobs[k]().catch(e => check(`${k}: 途中で止まった`, false, e.message.split('\n').slice(0, 4).join(' '))));
  check('⑦ ページのエラーが出ない', errors.length === 0, errors.slice(0, 3).join(' / '));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed}件` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
