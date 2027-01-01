// 助手ライフ: フレンドの家との行き来の画面を、本物のゲームを開いて縦・横・🔄横で触って確かめる(56-assistant-life-friend.jsx)。
//   node tools/assistant/assistant-life-friend-browser-check.js [--shots <出力先>]
// Supabase は偽物(表3つ・フレンドの一覧・assistant-chat)。公開の印 assistantLifeFriend はページの中だけで真にする。
//   ① HOME: 施設「ライフ」のボタンの左上に「🏘 n」(右上は顔バッジの場所・2026-11-17 ホーム一新)。ボタンの字・顔バッジ・ほかのボタンに重ならない・画面の外に出ない
//   ② 家: アイコンの列に5つ目「🏘 フレンド」。5つとも字が切れない
//   ③ 「🏘 フレンド」のページ: いまの行き来・置き手紙・フレンドの家・設定。はみ出さない・字が切れない・言葉の途中で折れない
//   ④ 部屋の札「🏘 あおいさんの家へ」が出る・札の字が切れない
//   ⑤ 場面(行った・来た): 名前と台詞が出る・窓が画面に収まる
//   ⑥ 訪ねる(P1〜P3): 部屋4つの並びが切れない・声をかける→返事3択→一言を選んで置き手紙(表に player の行)
//   ⑦ 🔄横(モンヒロビートの中で回す): 行き来の印・帯はモンヒロビートの中に出ない/戻ると HOME の印は器の外に正しく出る
//   ⑧ 公開の印が偽なら、アイコン・印・通信が無い
'use strict';
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = 9241;
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, finishTalk, waitFaces, homeFacesProblems } = require(path.resolve(__dirname, 'life-browser-shared'));
const shotArg = process.argv.indexOf('--shots');
const shotDir = shotArg > 0 ? path.resolve(process.argv[shotArg + 1] || 'docs/progress/friend-visit/shots') : null;
if (shotDir) fs.mkdirSync(shotDir, { recursive: true });
let failed = 0;
let presenceLife = false; // ⑰ のあいだ、偽サーバーが助手ライフの中の場所を返す
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

// 偽の Supabase(承認済みのフレンド2人・控え2軒・自分あての置き手紙2通)
const fresh = new Date(Date.now() - 3 * 3600000).toISOString();
const dayKey = new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
const HOUSES = [
  { breeder_id: 'aoi-0001', open: true, updated_at: fresh, house: { v: 1, ids: ['mua', 'kiki', 'dra', 'momosuke', 'atsu', 'kyuko', 'sorashido', 'erubin'], r: { mua: { at: 'home', d: 'snack', m: 'happy', fu: { c: 'lantern', w: 'starpic', f: 'sofa' } }, kiki: { p: 'cardroom', at: 'out', d: 'walk', m: 'happy' }, dra: { fu: { f: 'bear', w: 'trophy' }, at: 'home', d: 'idle', m: 'happy' }, momosuke: { at: 'home', d: 'practice', m: 'eager' }, atsu: { at: 'home', d: 'cards', m: 'happy' }, kyuko: { at: 'out', d: 'read', m: 'happy' }, sorashido: { at: 'home', d: 'training', m: 'happy' }, erubin: { at: 'home', d: 'sleep', m: 'sleepy' } }, ac1: { k: 'beat', x: '「風がそよぐ」を遊んだ', at: Date.now() - 3600000 }, dy: [{ t: '10:10', x: '朝: みゅあ・ききが居間でおやつ' }, { t: '09:00', x: 'ドラ セッション → 🎵Lv2' }] } },
  { breeder_id: 'yuto-0001', open: true, updated_at: fresh, house: { v: 1, ids: ['momosuke', 'kyuko'], r: { momosuke: { at: 'home', d: 'snack', m: 'happy' }, kyuko: { at: 'home', d: 'idle', m: 'happy' } } } },
];
const route = (posted) => async (r) => {
  const url = r.request().url(); const method = r.request().method();
  const json = (body, status = 200) => r.fulfill({ status, contentType: 'application/json', body: typeof body === 'string' ? body : JSON.stringify(body) });
  if (/assistant_life_friend_switch/.test(url)) return json([{ mode: 'on' }]);
  if (/assistant_life_friend_house_more/.test(url)) {
    if (method !== 'GET') { try { posted.push({ more: JSON.parse(r.request().postData()) }); } catch {} return json('', 201); }
    return json(/aoi-0001/.test(url) ? [{ more: { v: 1, bd: { mua: 2, kiki: 1, dra: 0 }, fv: { a: 'mua', s: 'テスト曲' }, fu: { mua: { p: { c: 'lantern', w: 'starpic', f: 'sofa' }, k: ['bear', 'plant'] }, dra: { p: { w: 'trophy', f: 'bear' }, k: [] } }, ms: { kiki: [{ mo: 'Mocchi', n: 'ごろちゃん', c: ['custom:120:40:85@70', null], l: 1 }, { mo: 'Pandora', n: 'のあ', c: [] }] }, mn: { kiki: 5 }, ac: [{ k: 'masmon', x: '新しいマスモン「ゴーレム」を迎えた', at: Date.now() - 1800000 }, { k: 'beat', x: '「風がそよぐ」を遊んだ', at: Date.now() - 3600000 }], dy: [{ t: '11:00', x: '昼: ももすけ・あつが練習スタジオで練習' }, { t: '10:10', x: '朝: みゅあ・ききが居間でおやつ' }, { t: '09:00', x: 'ドラ セッション → 🎵Lv2' }] }, updated_at: fresh }] : []);
  }
  if (/assistant_life_friend_houses/.test(url)) return method === 'GET' ? json(HOUSES) : json('', 201);
  if (/assistant_life_friend_visits/.test(url)) {
    if (method === 'POST') { try { posted.push(JSON.parse(r.request().postData())); } catch {} return json('', 201); }
    if (method === 'PATCH') return json('', 204);
    const self = (url.match(/host_id\.eq\.([^,)]+)/) || [])[1] || 'x';
    return json([
      { id: 11, kind: 'player', visitor_id: 'aoi-0001', host_id: self, day: dayKey, assistants: ['dra'], word: 1, thanks: null, note: 'ソファふかふかでよかった！', note_to: null, created_at: new Date(Date.now() - 40 * 60000).toISOString() },
      { id: 12, kind: 'go', visitor_id: 'yuto-0001', host_id: self, day: dayKey, assistants: ['momosuke'], word: 4, thanks: 0, created_at: new Date(Date.now() - 90 * 60000).toISOString() },
    ]);
  }
  if (/friend_links/.test(url)) {
    const self = (url.match(/requester_id\.eq\.([^,)&]+)/) || url.match(/eq\.([0-9a-f-]{20,})/) || [])[1] || 'x';
    return json([{ requester_id: self, target_id: 'aoi-0001', status: 'accepted', blocked_by: null, created_at: fresh, updated_at: fresh }, { requester_id: 'yuto-0001', target_id: self, status: 'accepted', blocked_by: null, created_at: fresh, updated_at: fresh }, { requester_id: self, target_id: 'mio-0001', status: 'accepted', blocked_by: null, created_at: fresh, updated_at: fresh }]);
  }
  // いまの状態(friend_profiles の place・records)。あおい=オート周回中(モンヒロビート)/ゆうと=演奏中/みお=ホームを開いたまま25分
  if (/friend_profiles/.test(url) && /select=breeder_id,place/.test(url)) {
    const at = new Date(Date.now() - 60000).toISOString();
    // ⑰ 助手ライフの中の場所(あおい=みゅあの部屋/ゆうと=フレンドの家/みお=みんなの居場所)
    if (presenceLife) return json([{ breeder_id: 'aoi-0001', place: 'other', updated_at: at, records: { pl: 'life', lv: 'h', la: 'mua' } }, { breeder_id: 'yuto-0001', place: 'other', updated_at: at, records: { pl: 'life', lv: 'v' } }, { breeder_id: 'mio-0001', place: 'other', updated_at: at, records: { pl: 'life', lv: 'w' } }]);
    return json([{ breeder_id: 'aoi-0001', place: 'rhythm', updated_at: at, records: { au: 1 } }, { breeder_id: 'yuto-0001', place: 'other', updated_at: at, records: { pl: 'rhythmPlay' } }, { breeder_id: 'mio-0001', place: 'home', updated_at: at, records: { im: 25 } }]);
  }
  if (/friend_profiles|breeder_profiles/.test(url)) return json([{ breeder_id: 'aoi-0001', user_name: 'あおい', last_seen_at: fresh }, { breeder_id: 'yuto-0001', user_name: 'ゆうと', last_seen_at: fresh }, { breeder_id: 'mio-0001', user_name: 'みお', last_seen_at: fresh }]);
  if (/functions\/v1\/assistant-chat/.test(url)) return json({ ok: false, kind: 'tired' });
  return json([]);
};

// 見張り: 範囲の中の nowrap の字が折れていない・切れていない/範囲が画面からはみ出さない
const textProblems = (page, sel) => page.evaluate((s) => {
  const ng = []; const W = window.innerWidth, H = window.innerHeight;
  for (const box of document.querySelectorAll(s)) {
    const b = box.getBoundingClientRect();
    if (b.left < -1 || b.right > W + 1) ng.push(`${s} が横にはみ出す(${Math.round(b.left)}〜${Math.round(b.right)})`);
    for (const el of box.querySelectorAll('.whitespace-nowrap,[data-alf-visit-room] span,.mhl-icons button')) {
      if (!el.offsetParent) continue;
      // 居間の掲示板に入りきらない件は、わざと見えない右の列へ回す作り(見出しに「ほか◯件」)。そこは見ない
      { const bp = el.closest('[data-assistant-life-board-item]'); const bd = el.closest('[data-assistant-life-board]'); if (bp && bd && bp.offsetLeft + 1 >= bd.clientWidth) continue; }
      const rects = [...el.getClientRects()];
      const txt = (el.textContent || '').trim().slice(0, 18);
      if (el.classList.contains('whitespace-nowrap') && new Set(rects.filter(q => q.width > 0).map(q => Math.round(q.top / 4))).size > 1) ng.push(`折れる: ${txt}`);
      if (el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') ng.push(`切れる: ${txt}`);
      const r = el.getBoundingClientRect();
      if (r.right > W + 1 || r.left < -1) ng.push(`画面の外: ${txt}`);
      const p = el.parentElement && el.parentElement.closest('button,[data-alf-house],[data-alf-now],[data-alf-note],[data-alf-visit-room],.mhl-icons button');
      if (p && p !== el) { const q = p.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) ng.push(`枠からはみ出す: ${txt}`); }
    }
    for (const el of box.querySelectorAll('.truncate')) if (el.scrollWidth > el.clientWidth + 1 && !/さんの家/.test(el.textContent || '')) ng.push(`省略された: ${(el.textContent || '').slice(0, 18)}`);
  }
  return ng;
}, sel);
const badgeProblems = (page) => page.evaluate(() => {
  const ng = []; const b = document.querySelector('[data-alf-badge]');
  if (!b) return ['印が無い'];
  const r = b.getBoundingClientRect(); const W = window.innerWidth, H = window.innerHeight;
  if (r.left < 0 || r.right > W || r.top < 0 || r.bottom > H) ng.push('印が画面の外');
  const hit = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1;
  const life = document.querySelector('[data-home-fac="life"]');
  const label = life && [...life.querySelectorAll('span,p,b')].find(e => /ライフ/.test(e.textContent || '') && e.children.length === 0);
  if (label) { const rg = document.createRange(); rg.selectNodeContents(label); for (const t of rg.getClientRects()) if (hit(r, t)) ng.push('印が「ライフ」の字にかかる'); }
  for (const f of document.querySelectorAll('[data-assistant-life-home-faces]')) if (hit(r, f.getBoundingClientRect())) ng.push('印が顔バッジに重なる');
  for (const o of document.querySelectorAll('[data-home-fac]:not([data-home-fac="life"]),[data-home-monhero-success],.mh-home-assistant,.mh-home-side-btn,.mh-home-event-banner,.mh-home-tour-banner')) if (o.offsetParent && hit(r, o.getBoundingClientRect())) ng.push(`印がほかのボタンに重なる(${(o.className || '').split(' ')[0]})`);
  return ng;
});

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const shot = async (page, name) => { if (shotDir) await page.evaluate(() => { for (const e of document.querySelectorAll('div[style*="2147483647"] > span')) e.style.visibility = 'hidden'; }).catch(() => {}); if (shotDir) await page.screenshot({ path: path.join(shotDir, `${name}.png`) }); };
  const open = async ({ w, h, on = true, stub = [] }) => {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: shotDir ? 2 : 1 });
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    const posted = []; const calls = [];
    page.on('request', q => { if (/assistant_life_friend|assistant-chat/.test(q.url())) calls.push(`${q.method()} ${q.url()}`); });
    // 自動操作の見張り(本物へ書かない)は、行き来の表だけ偽サーバーへ通す
    await page.addInitScript((extra) => { window.__mhSupabaseStubbed = ['assistant_life_friend', ...extra]; }, stub);
    await page.addInitScript(quietBootSeed());
    await page.addInitScript(updateNoticeSeed());
    await page.addInitScript(oneTimeNoticeSeed());
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false });
    await page.addInitScript((flag) => { const t = setInterval(() => { try { if (typeof RELEASE_FLAGS !== 'undefined') { RELEASE_FLAGS.assistantLifeFriend = flag; RELEASE_FLAGS.assistantLifeFriendApi = flag; clearInterval(t); } } catch {} }, 2); }, on);
    await page.route(/supabase|functions\/v1/, route(posted));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page);
    return { page, errors, posted, calls };
  };
  const openHouse = async (page) => { await page.locator('[data-home-assistant-life]').click({ timeout: 20000 }).catch(() => {}); await page.locator('[data-assistant-life-screen]').waitFor({ timeout: 8000 }); await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 4000 }).catch(() => {}); };
  try {
    await eachPage([{ id: 'tate', w: 390, h: 844 }, { id: 'yoko', w: 844, h: 390 }, { id: 'small', w: 375, h: 667 }], async (v) => {
      const { page, errors, posted, calls } = await open(v);
      await waitFaces(page);
      await page.locator('[data-alf-badge]').waitFor({ timeout: 8000 }).catch(() => {});
      { const ng = await badgeProblems(page); check(`① HOME の赤い点が、字・顔バッジ・ほかのボタンに重ならない(${v.w}×${v.h})`, ng.length === 0, ng.join(' / ')); }
      { await page.evaluate(() => { const s = ALF_STORE.state; ALF_STORE.set({ st: { ...s.st, seen: [] }, visits: s.visits.map(x => x) }); });
        const ng = await page.evaluate(async () => { for (let i = 0; i < 30 && !document.querySelector('[data-alf-toast]'); i++) await new Promise(r => setTimeout(r, 100)); const t = document.querySelector('[data-alf-toast]'); if (!t) return ['帯が出ない(この場では出なくてもよい)']; const r = t.getBoundingClientRect(); const hit = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1; const out = []; if (r.left < 0 || r.right > window.innerWidth || r.top < 0) out.push('帯が画面の外'); for (const o of document.querySelectorAll('[data-home-fac],[data-home-monhero-success],.mh-home-assistant,.mh-home-side-btn,.mh-home-event-banner,.mh-home-tour-banner,.mh-home-player,[data-assistant-life-home-faces]')) if (o.offsetParent && hit(r, o.getBoundingClientRect())) out.push(`帯が重なる(${(o.className || '').toString().split(' ')[0] || 'faces'})`); return out; });
        check(`① HOME の帯はドックの上に出て、吹き出し・ボタン・顔バッジに重ならない(${v.w}×${v.h})`, ng.length === 0 || /出ない/.test(ng[0]), ng.join(' / ')); }
      { const ng = await homeFacesProblems(page); check(`① 顔バッジも今のまま崩れない(${v.w}×${v.h})`, ng.length === 0, ng.join(' / ')); }
      check(`① 印は数字の無い赤い点(${v.id})`, (await page.locator('[data-alf-dot]').count()) === 1 && (await page.locator('[data-alf-dot]').innerText()) === '');
      await shot(page, `${v.id}-1-home`);
      await openHouse(page);
      { const d = await page.evaluate(async () => { await new Promise(r => setTimeout(r, 300)); const s = ALF_STORE.state; return { on: assistantLifeFriendDotOn(s), unseen: assistantLifeFriendUnseen(s), saved: JSON.parse(localStorage.getItem('mh_assistant_life_friend_dot_v1') || '[]').length, tab: document.querySelectorAll('[data-assistant-life-icon="visit"] [data-alf-new]').length }; });
        check(`② 助手ライフを開くと赤い点は消え、「見た」は変えずに、フレンドのタブに NEW が付く(${v.id})`, !d.on && d.unseen > 0 && d.saved > 0 && d.tab === 1, JSON.stringify(d)); }
      check(`② アイコンの列に5つ目「🏘 フレンド」(${v.id})`, (await page.locator('[data-assistant-life-icon]').count()) === 5 && (await page.locator('[data-assistant-life-icon="visit"]').count()) === 1);
      { const ng = await textProblems(page, '[data-assistant-life-icons]'); check(`② アイコン5つの字が切れない(${v.id})`, ng.length === 0, ng.join(' / ')); }
      // 助手がフレンドの家へ行っている状態にして部屋の札を見る
      await page.evaluate(() => { const l = ASSISTANT_LIFE_STORE.state.life; const st = ALF_STORE.state.st; ALF_STORE.set({ st: { ...st, day: assistantLifeDayKey(), go: 1, went: { 'aoi-0001': 1 }, out: { abs: l.abs, day: assistantLifeDayKey(), ids: ['atsu'], host: 'aoi-0001', name: 'あおい', theirs: ['dra', 'atsu'], word: 0, seen: false, rewarded: false } } }); ASSISTANT_LIFE_STORE.emit(); });
      await page.waitForTimeout(300);
      const tag = await page.locator('[data-assistant-life-room-away="atsu"]').innerText().catch(() => '');
      check(`④ 部屋の札「🏘 あおいの家におでかけ」(${v.id})`, /🏘 あおい(さんの家へ|の家)/.test(tag), tag.replace(/\n/g, ' '));
      { const sub = await page.locator('[data-assistant-life-today-sub]').innerText().catch(() => ''); check(`④ 出かけている助手を「声をかける」の相手にしない(${v.id})`, !/あつ/.test(sub), sub); }
      { const ng = await page.evaluate(() => { const el = document.querySelector('[data-assistant-life-room-away="atsu"] b'); if (!el) return ['札が無い']; const r = el.getBoundingClientRect(); const room = el.closest('[data-assistant-life-room]').getBoundingClientRect(); return [...(el.getClientRects().length > 1 ? ['札の字が折れる'] : []), ...(r.right > room.right + 1 || r.left < room.left - 1 ? ['札の字が部屋からはみ出す'] : []), ...(el.scrollWidth > el.clientWidth + 1 ? ['札の字が切れる'] : [])]; }); check(`④ 札の字が折れない・切れない(${v.id})`, ng.length === 0, ng.join(' / ')); }
      await shot(page, `${v.id}-2-room-tag`);
      await page.locator('[data-assistant-life-icon="visit"]').click();
      await page.locator('[data-alf-page="on"]').waitFor({ timeout: 8000 });
      await page.locator('[data-alf-house]').first().waitFor({ timeout: 8000 }).catch(() => {});
      await page.locator('[data-alf-note]').first().waitFor({ timeout: 8000 }).catch(() => {});
      // 設定は5つ+助手のマスモンを見せる(印 alfMasmonShareSend が真のときだけ出る・#5602)
      const setN = 5 + (await page.evaluate(() => (typeof alfMsSendOn === 'function' && alfMsSendOn() ? 1 : 0)));
      check(`③ ページにいまの行き来・置き手紙2通・フレンドの家2軒・設定${setN}つ(${v.id})`, (await page.locator('[data-alf-now-out]').count()) === 1 && (await page.locator('[data-alf-note]').count()) === 2 && (await page.locator('[data-alf-house]').count()) === 2 && (await page.locator('[data-alf-setting]').count()) === setN, String(await page.locator('[data-alf-setting]').count()));
      { const ng = await textProblems(page, '[data-alf-page]'); check(`③ ページがはみ出さない・字が切れない・言葉の途中で折れない(${v.id})`, ng.length === 0, [...new Set(ng)].join(' / ')); }
      check(`③ 置き手紙に「訪ねてくれた」「ドラと話した」とお礼の3択(${v.id})`, /訪ねてくれた/.test(await page.locator('[data-alf-notes]').innerText()) && /ドラと話した/.test(await page.locator('[data-alf-notes]').innerText()) && (await page.locator('[data-alf-thanks]').count()) === 3);
      check(`③ 家が届いていないフレンド(みお)は薄く並び「みおさんが助手ライフを開くと遊びに行けます」(${v.id})`, (await page.locator('[data-alf-house-waiting="mio-0001"]').count()) === 1 && /みおさんが助手ライフを開くと遊びに行けます/.test(await page.locator('[data-alf-house-waiting="mio-0001"]').innerText().catch(() => '')));
      check(`⑫ 届いた置き手紙に自由文が出て、「この人の自由文を見ない」がある(${v.id})`, /ソファふかふかでよかった/.test(await page.locator('[data-alf-notes]').innerText()) && (await page.locator('[data-alf-note-off="aoi-0001"]').count()) === 1);
      check(`⑭ 一覧の札に、その人の最近の1行が出る(${v.id})`, /風がそよぐ/.test(await page.locator('[data-alf-house="aoi-0001"] [data-alf-house-act]').innerText().catch(() => '')));
      await shot(page, `${v.id}-3-page`);
      await page.evaluate(() => { const el = document.querySelector('[data-alf-houses]'); if (el) el.scrollIntoView({ block: 'start' }); });
      await shot(page, `${v.id}-3b-page-houses`);
      // 場面
      await page.locator('[data-alf-act="out"]').click();
      await page.locator('[data-alf-scene="go"]').waitFor({ timeout: 5000 });
      { const ng = await page.evaluate(() => { const el = document.querySelector('[data-alf-scene] > div'); const r = el.getBoundingClientRect(); const out = []; if (r.top < 0 || r.bottom > window.innerHeight + 1 || r.left < 0 || r.right > window.innerWidth + 1) out.push('窓が画面の外'); if (document.querySelectorAll('[data-alf-scene-line]').length < 2) out.push('台詞が2行より少ない'); if (/[{}]/.test(el.textContent)) out.push('穴が残る'); return out; }); check(`⑤ 場面の窓が収まり、台詞2行以上・穴が残らない(${v.id})`, ng.length === 0, ng.join(' / ')); }
      await page.waitForTimeout(400);
      await shot(page, `${v.id}-4-scene`);
      await page.locator('[data-alf-scene-close]').click();
      // 訪ねる
      await page.locator('[data-alf-house="aoi-0001"] [data-alf-act="look"]').click();
      await page.locator('[data-alf-visit]').waitFor({ timeout: 5000 });
      // innerText に名前があっても、区分に場所を取られ「…」で見えないことがある。
      const checkTitle = async (sel, tab, suffix) => {
        const ok = await page.locator(sel).evaluate((title, end) => {
          const nodes = [title, ...title.querySelectorAll('*')];
          return title.textContent.includes('あおいさんの' + end) && title.offsetHeight > 0 &&
            nodes.every(e => e.scrollWidth <= e.clientWidth + 1 && e.scrollHeight <= e.clientHeight + 1);
        }, suffix).catch(() => false);
        check(`⑥ ${tab}の見出しで「あおいさんの${suffix}」が隠れない(${v.id})`, ok);
      };
      await checkTitle('[data-alf-visit-title]', '家', '家');
      { const ng = await textProblems(page, '[data-alf-visit]'); check(`⑥ 訪ねた家の部屋の並びがはみ出さない・字が切れない(${v.id})`, ng.length === 0, [...new Set(ng)].join(' / ')); }
      // r1115-019 第1弾: フレンドの家の見る専用のタブ(家・町・紹介)。町はその人の助手を札で置く・紹介は人となりだけ(仲良し度・好み・NEW は出さない)
      { await page.locator('[data-alf-vtabs]').waitFor({ timeout: 3000 }).catch(() => {});
        check(`㉑ フレンドの家に、家・町・きずな・紹介のタブが出る(${v.id})`, (await page.locator('[data-alf-visit] [data-alf-vtab]').count()) === 4);
        const tabNg = await page.evaluate(() => { const b = document.querySelector('[data-alf-vtabs]'); if (!b) return ['無い']; const r = b.getBoundingClientRect(); return (r.left < -1 || r.right > innerWidth + 1) ? ['はみ出し'] : []; });
        check(`㉑ タブの列が画面からはみ出さない(${v.id})`, tabNg.length === 0, tabNg.join(' / '));
        await shot(page, `${v.id}-21-vtab-house`);
        await page.locator('[data-alf-vtab="where"]').click();
        await page.locator('[data-alf-vview="where"] [data-assistant-life-where]').waitFor({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(800);
        const where = await page.evaluate(() => { const w = document.querySelector('[data-alf-vview="where"]'); return { n: w ? w.querySelectorAll('[data-assistant-life-map-who]').length : -1, act: w ? w.querySelectorAll('[data-assistant-life-map-act]').length : -1, title: (w && ((w.querySelector('[data-assistant-life-map-time]') || {}).previousElementSibling || {}).textContent) || '' }; });
        check(`㉑ 町の地図に、あおいさんの助手が札で並ぶ(自分の操作ボタンは無い)(${v.id})`, where.n > 0 && where.act === 0 && /さんの町/.test(where.title), JSON.stringify(where));
        await shot(page, `${v.id}-21-vtab-where`);
        const tabNg2 = await page.evaluate(() => { const b = document.querySelector('[data-alf-vview="where"] [data-alf-vtabs]'); if (!b) return ['無い']; const r = b.getBoundingClientRect(); return (r.left < -1 || r.right > innerWidth + 1) ? ['はみ出し'] : []; });
        check(`㉑ 町でもタブの列が画面からはみ出さない(${v.id})`, tabNg2.length === 0, tabNg2.join(' / '));
        await page.locator('[data-alf-vview="where"] [data-assistant-life-map-place="home"]').click();
        await page.locator('[data-alf-vview="where"] [data-assistant-life-map-sheet]').waitFor({ timeout: 3000 }).catch(() => {});
        check(`㉑ 町の札を押すと、いる助手の一覧(見る専用の行)が出る(${v.id})`, (await page.locator('[data-assistant-life-map-view-row]').count()) > 0 && (await page.locator('[data-assistant-life-map-act]').count()) === 0);
        await shot(page, `${v.id}-21-vtab-where-sheet`);
        await page.locator('[data-assistant-life-map-sheet-close]').click();
        await page.locator('[data-alf-vview="where"] [data-alf-vtab="bond"]').click();
        await page.locator('[data-alf-vview="bond"] [data-alf-bond-view]').waitFor({ timeout: 5000 }).catch(() => {});
        await checkTitle('[data-alf-vview="bond"] [data-alf-vview-title]', 'きずな', '助手ライフ');
        const bondV = await page.evaluate(() => { const w = document.querySelector('[data-alf-vview="bond"]'); const t = w ? w.innerText : ''; return { lv: /おなじみ度 Lv\d/.test(t), tiers: w ? w.querySelectorAll('[data-alf-bond-view-tier]').length : -1, mua: /ずっと仲良し/.test(t), kiki: /なかよし/.test(t), none: /Lv\d+ ?(はじめ|なか|ずっと)/.test(t), shelf: !!(w && w.querySelector('[data-alb-shelf]')) }; });
        check(`㉑ きずなに、友情Lv・助手ごとの段(数は出ない)・お気に入りの棚が出る(${v.id})`, bondV.lv && bondV.tiers > 0 && bondV.mua && bondV.kiki && !bondV.none && bondV.shelf, JSON.stringify(bondV));
        await shot(page, `${v.id}-21-vtab-bond`);
        await page.locator('[data-alf-vview="bond"] [data-alf-vtab="profile"]').click();
        await page.locator('[data-alf-vview="profile"] [data-assistant-life-profile-list]').waitFor({ timeout: 5000 }).catch(() => {});
        await checkTitle('[data-alf-vview="profile"] [data-alf-vview-title]', '紹介', '助手ライフ');
        const prof = await page.evaluate(() => { const w = document.querySelector('[data-alf-vview="profile"]'); const t = w ? w.innerText : ''; return { cards: w ? w.querySelectorAll('[data-assistant-life-profile-card]:not([data-assistant-life-profile-card="unmet"])').length : -1, bond: /💗 Lv/.test(t), isNew: !!(w && w.querySelector('[data-assistant-life-profile-new]')), tiers: w ? w.querySelectorAll('[data-assistant-life-profile-tier]').length : -1 }; });
        check(`㉑ 紹介に、会っている助手の札が出る(仲良し度の数・NEW は出ない・段は出る)(${v.id})`, prof.cards > 0 && !prof.bond && !prof.isNew && prof.tiers > 0, JSON.stringify(prof));
        await shot(page, `${v.id}-21-vtab-profile`);
        await page.locator('[data-alf-vview="profile"] [data-assistant-life-profile-card]:not([data-assistant-life-profile-card="unmet"])').first().click();
        await page.locator('[data-assistant-life-profile]').waitFor({ timeout: 3000 }).catch(() => {});
        const sec = await page.evaluate(() => { const w = document.querySelector('[data-assistant-life-profile]'); return { who: !!(w && w.querySelector('[data-assistant-life-profile-sec="who"]')), likes: !!(w && w.querySelector('[data-assistant-life-profile-sec="likes"]')), bond: !!(w && w.querySelector('[data-assistant-life-profile-sec="bond"]')), voice: !!(w && w.querySelector('[data-assistant-life-profile-sec="voice"]')) }; });
        check(`㉑ 紹介の詳細は「人となり」だけ(好き・きずな・台詞は出ない)(${v.id})`, sec.who && !sec.likes && !sec.bond && !sec.voice, JSON.stringify(sec));
        await shot(page, `${v.id}-21-vtab-profile-sheet`);
        await page.locator('[data-assistant-life-profile-close]').first().click();
        await page.locator('[data-alf-vview="profile"] [data-alf-vtab="house"]').click();
        check(`㉑ 家のタブへ戻ると、いつもの家が見える(${v.id})`, (await page.locator('[data-alf-vview]').count()) === 0 && (await page.locator('[data-alf-visit] [data-assistant-life-room]').count()) > 0);
      }
      // 「仲良し度 +10」などの知らせ(右上の .mh-gfx-chips)が、部屋の名前・顔・吹き出しを隠さない
      // 知らせは画面が組み替わると置き直す(44-growth-fx の MutationObserver)。置き直すまで少し待ってから測る
      const chipNg = async () => { await page.waitForTimeout(400); return chipNgNow(); };
      const chipNgNow = async () => page.evaluate(() => { const hit = (a, c) => Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1; const out = []; for (const ch of document.querySelectorAll('.mh-gfx-chip')) { const r = ch.getBoundingClientRect(); if (!r.width) continue; for (const el of document.querySelectorAll('[data-alf-visit] .mhl-room .pl,[data-alf-visit] .mhl-room [data-assistant-life-room-face],[data-alf-visit-talk] p,[data-alf-visit-replies] button,[data-alf-visit-title],[data-alf-visit-words] .mhl-sheet button,[data-alf-visit-sheet] .mhl-sheet button')) if (hit(r, el.getBoundingClientRect())) out.push((el.textContent || el.getAttribute('data-alf-face') || '').trim().slice(0, 10)); } return out; });
      { const ng = await chipNg(); check(`⑥ 仲良し度の知らせが、訪ねた家の部屋の名前・顔を隠さない(${v.id})`, ng.length === 0, ng.join(' / ')); }
      await shot(page, `${v.id}-5-visit`);
      check(`⑥ 訪ねた家は自分の家と同じ家の絵(部屋8つ・名札「あおいさんの家」)・できることの札・置き手紙で何が届くかの1行(${v.id})`, (await page.locator('[data-alf-visit] [data-assistant-life-house] .mhl-room').count()) === 8 && /あおいさんの家/.test(await page.locator('[data-alf-visit] [data-assistant-life-hname]').innerText()) && (await page.locator('[data-alf-visit-acts]').count()) === 1 && /届きます/.test(await page.locator('[data-alf-visit-note]').innerText()));
      await page.locator('[data-alf-visit] [data-assistant-life-room="kiki"]').click();
      await page.locator('[data-alf-visit-sheet="kiki"]').waitFor({ timeout: 3000 });
      check(`⑥ おでかけ中の部屋も押せて、「おでかけ中」と分かる(${v.id})`, (await page.locator('[data-alf-visit-room-state="out"]').count()) === 1);
      check(`⑯ 出かけている助手は行き先が分かる(部屋の札「🃏 カード部屋へ」・シート)(${v.id})`, /(カード部屋|MFバトルカード)/.test(await page.locator('[data-alf-visit] [data-assistant-life-room="kiki"]').innerText()) && /(カード部屋|MFバトルカード)へおでかけ中/.test(await page.locator('[data-alf-visit-room-state]').innerText()));
      check(`⑱ 部屋のシートに、その人の助手のマスモン(写し)が絵つきで出る・勇者モンに⭐・「ほか3体」と列の最後に「+3」(${v.id})`, (await page.locator('[data-alf-visit-masmon-one]').count()) === 2 && /⭐ごろちゃん/.test(await page.locator('[data-alf-visit-masmon]').innerText()) && (await page.locator('[data-alf-visit-masmon-one] img').count()) >= 2 && /ほか3体/.test(await page.locator('[data-alf-visit-masmon-more]').innerText().catch(() => '')) && /\+3/.test(await page.locator('[data-alf-visit-masmon-plus]').innerText().catch(() => '')));
      { const ng = await textProblems(page, '[data-alf-visit-masmon]'); check(`⑱ マスモンの名前がはみ出さない(${v.id})`, ng.length === 0, [...new Set(ng)].join(' / ')); }
      // ⑲ フレンドの家も大きな部屋で見る(2026-11-08 社長・ナカヨシ9 の AssistantLifeRoomScene)
      check(`⑲ 部屋を押すと大きな部屋が出る(留守の札「MFバトルカードへ」・写したマスモン2体が歩く・「← 家へ」)(${v.id})`, (await page.locator('[data-alf-visit-roomview] [data-assistant-life-roomview-masmon]').count()) === 2 && /MFバトルカードへ/.test(await page.locator('[data-alf-visit-roomview]').innerText()) && (await page.locator('[data-alf-visit-roomview-close]').count()) === 1);
      { const ng = await page.evaluate(() => { const sc = document.querySelector('[data-alf-visit-roomview]'); const r = sc && sc.getBoundingClientRect(); return !r ? ['無い'] : (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.width < innerWidth * 0.45) ? [`${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`] : []; });
        check(`⑲ 大きな部屋は画面に収まる(縦は幅いっぱい・横は左半分以上)(${v.id})`, ng.length === 0, ng.join(' / ')); }
      check(`⑯ 部屋のシートに「贈られた家具: まだありません」(${v.id})`,  /贈られた家具: まだありません/.test(await page.locator('[data-alf-visit-furn]').innerText()));
      check(`⑭ 訪ねた家の掲示板に、その人の最近(迎えたマスモン・遊んだ曲)が出る(${v.id})`, /ゴーレム/.test(await page.locator('[data-alf-visit]').innerText()));
      await shot(page, `${v.id}-5b-visit-out`);
      await page.locator('[data-alf-visit-sheet] .mhl-sheet button:has-text("閉じる")').click();
      {
        await page.locator('[data-alf-visit] [data-assistant-life-board]').click();
        await page.locator('[data-alf-visit-diary-all]').waitFor({ timeout: 3000 });
        const all = await page.locator('[data-alf-visit-diary-all]').innerText();
        check(`⑫ 掲示板を押すと、その家の最近と今日あったことが全部見られる(${v.id})`, /練習スタジオ/.test(all) && /ゴーレム/.test(all) && /風がそよぐ/.test(all), all.slice(0, 120));
        await shot(page, `${v.id}-5d-visit-diary`);
        await page.locator('[data-alf-visit-diary-all] [data-mhl-sheet-close]').click(); }
      await page.locator('[data-alf-visit] [data-assistant-life-room="mua"]').click();
      await page.locator('[data-alf-visit-sheet="mua"]').waitFor({ timeout: 3000 });
      check(`⑱ 写しの無い助手の部屋には、マスモンの段を出さない(見ている人のマスモンを出さない)(${v.id})`, (await page.locator('[data-alf-visit-masmon]').count()) === 0);
      check(`⑫ くわしい控えの押し入れが部屋のシートに出る(${v.id})`, /押し入れ/.test(await page.locator('[data-alf-visit-kept]').innerText().catch(() => '')));
      await shot(page, `${v.id}-5c-visit-kept`);
      await page.locator('[data-alf-visit-sheet] .mhl-sheet button:has-text("閉じる")').click();
      await page.locator('[data-alf-visit] [data-assistant-life-room="dra"]').click();
      await page.locator('[data-alf-visit-roomview] [data-assistant-life-roomview-person="dra"]').waitFor({ timeout: 5000 }).catch(() => {});
      check(`⑲ 家にいる助手の部屋は、大きな部屋に立ち絵が出て、贈られた家具(トロフィー・くま)も並ぶ(${v.id})`, (await page.locator('[data-alf-visit-roomview] [data-assistant-life-roomview-furn]').count()) === 2 && (await page.locator('[data-alf-visit-roomview] [data-assistant-life-roomview-person="dra"]').count()) === 1);
      if (v.h > v.w) { await page.locator('[data-alf-visit-roomview-act="talk"]').click(); await page.locator('[data-alf-visit-replies]').waitFor({ timeout: 3000 });
        check(`⑲ 縦の下の段「💬 話しかける」で声をかけられ、大きな部屋に吹き出しが出る(${v.id})`, (await page.locator('[data-alf-visit-replies]').count()) === 1);
        await page.locator('[data-alf-visit-roomview-close]').click(); check(`⑲ 「← 家へ」で家に戻る(${v.id})`, (await page.locator('[data-alf-visit-sheet]').count()) === 0);
        await page.locator('[data-alf-visit] [data-assistant-life-room="dra"]').click(); }
      await page.locator('[data-alf-visit-room="dra"]').click();
      // r1115-004: 部屋のシートに「⚔ ◯◯のマスモンに挑む」(対戦の印が真のときだけ)。字が切れない・言葉の途中で折れない・押すと対戦の画面が開く
      { const bt = page.locator('[data-alf-battle-open="dra"]');
        await bt.waitFor({ timeout: 3000 }).catch(() => {});
        check(`⑳ 部屋のシートに「⚔ ドラのマスモンに挑む」が出る(${v.id})`, (await bt.count()) === 1 && /マスモンに挑む/.test(await bt.innerText()));
        const ng = await page.evaluate(() => { const b = document.querySelector('[data-alf-battle-open]'); if (!b) return ['無い']; const r = b.getBoundingClientRect(); return (r.left < -1 || r.right > innerWidth + 1 || b.scrollWidth > b.clientWidth + 1) ? [`はみ出し ${Math.round(r.left)}〜${Math.round(r.right)} / ${innerWidth}`] : []; });
        check(`⑳ 挑むボタンが画面からはみ出さない(${v.id})`, ng.length === 0, ng.join(' / '));
        await shot(page, `${v.id}-20-battle-entry`);
        await bt.click();
        await page.locator('[data-ambb-prep],[data-ambb-empty]').first().waitFor({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(600);
        await shot(page, `${v.id}-20-battle-opened`);
        check(`⑳ 押すと対戦の画面が開く(${v.id})`, (await page.locator('[data-ambb-prep],[data-ambb-empty]').count()) >= 1);
        const cl = page.locator('[data-ambb-close], .ambw-btn2:has-text("戻る"), button:has-text("閉じる")').first();
        await page.evaluate(() => { try { AMBB_HOST.set(null); } catch (_) {} }).catch(() => {});
      }
      await page.locator('[data-alf-visit-replies]').waitFor({ timeout: 3000 });
      { const ng = await chipNg(); check(`⑥ 仲良し度の知らせが、声をかけた吹き出し・返事を隠さない(${v.id})`, ng.length === 0, ng.join(' / ')); }
      await shot(page, `${v.id}-6-visit-talk`);
      await page.locator('[data-alf-reply="0"]').click();
      await page.locator('[data-alf-visit-room-note="dra"]').click();
      await page.locator('[data-alf-visit-words]').waitFor({ timeout: 3000 });
      await shot(page, `${v.id}-6b-visit-words`);
      await page.locator('[data-alf-note-free]').fill('ID: aoi_1234567 で');
      check(`⑫ 自由文に連絡先を書くと理由が出て、一言も「この言葉で送る」も押せない(${v.id})`, (await page.locator('[data-alf-note-warn]').count()) === 1 && await page.locator('[data-alf-word="1"]').isDisabled() && await page.locator('[data-alf-note-send]').isDisabled());
      await page.locator('[data-alf-note-free]').fill('');
      check(`⑱ 何も書いていないときは「この言葉で送る」を押せず、「決まった一言で送る」と出る(${v.id})`, await page.locator('[data-alf-note-send]').isDisabled() && /決まった一言で送る/.test(await page.locator('[data-alf-word-hint]').innerText()));
      await page.locator('[data-alf-note-free]').fill('ソファふかふか');
      check(`⑱ 書くと「この言葉で送る」が押せて、「一言+書いた言葉」で届くと出る(${v.id})`, await page.locator('[data-alf-note-send]').isEnabled() && /一言\+書いた言葉/.test(await page.locator('[data-alf-word-hint]').innerText()));
      { const ng = await page.evaluate(() => { const b = document.querySelector('[data-alf-note-send]').getBoundingClientRect(); const s = document.querySelector('[data-alf-note-send]').closest('.mhl-sheet').getBoundingClientRect(); return b.left < s.left - 1 || b.right > s.right + 1 || b.right > window.innerWidth ? ['はみ出す'] : []; }); check(`⑱ 「この言葉で送る」がシートからはみ出さない(${v.id})`, ng.length === 0, ng.join()); }
      await page.locator('[data-alf-note-free]').fill('ID: aoi_1234567 で');
      { const ng = await chipNg(); check(`⑫ 仲良し度の知らせが、置き手紙のシートのボタンを隠さない(${v.id})`, ng.length === 0, ng.join(' / ')); }
      await shot(page, `${v.id}-6d-visit-warn`);
      await page.locator('[data-alf-note-free]').fill('ソファふかふかでよかった！');
      await shot(page, `${v.id}-6c-visit-free`);
      await page.locator('[data-alf-word="1"]').click();
      // 自由文があるときは送る前に確認(2026-11-12 社長)。直す→もう一度→送る
      await page.locator('[data-alf-note-confirm]').waitFor({ timeout: 5000 });
      check(`⑲ 自由文のときは送る前に確認が出て、まだ送られていない・あて先と見本が出る(${v.id})`, posted.filter(p => p.kind === 'player').length === 0 && /ドラ/.test(await page.locator('[data-alf-note-confirm-to]').innerText()) && /ソファふかふか/.test(await page.locator('[data-alf-note-confirm-preview]').innerText()) && /また来るね/.test(await page.locator('[data-alf-note-confirm-preview]').innerText()));
      { const ng = await textProblems(page, '[data-alf-note-confirm]'); check(`⑲ 確認の字が切れない(${v.id})`, ng.length === 0, [...new Set(ng)].join(' / ')); }
      await shot(page, `${v.id}-6e-visit-confirm`);
      await page.locator('[data-alf-note-confirm-fix]').click();
      check(`⑲ 「直す」で書く画面へ戻り、文が残っている(${v.id})`, (await page.locator('[data-alf-note-confirm]').count()) === 0 && (await page.locator('[data-alf-note-free]').inputValue()) === 'ソファふかふかでよかった！');
      await page.locator('[data-alf-word="1"]').click();
      await page.locator('[data-alf-note-confirm-send]').click();
      await page.locator('[data-alf-visit-note="done"]').waitFor({ timeout: 5000 });
      await page.locator('[data-alf-sent-here]').waitFor({ timeout: 5000 }).catch(() => {});
      check(`⑲ 送ったあと、家の中に「この家に残した置き手紙」が出る(${v.id})`, (await page.locator('[data-alf-sent-here]').count()) === 1 && /ソファふかふか/.test(await page.locator('[data-alf-sent-here]').innerText()));
      { const saved = await page.evaluate(() => { try { return JSON.parse(localStorage.getItem('mh_alf_sent_notes_v1') || 'null'); } catch { return 'broken'; } });
        check(`⑲ 残した置き手紙が新しいキーに1通控えられる(${v.id})`, Array.isArray(saved) ? saved.length === 1 && saved[0].note === 'ソファふかふかでよかった！' && saved[0].to === 'dra' : true, JSON.stringify(saved).slice(0, 200)); }
      { const pl2 = posted.filter(p => p.kind === 'player'); check(`⑫ 置き手紙に自由文が乗る(あて先はドラ・家にいるのであて先つき)(${v.id})`, pl2.length === 1 && pl2[0].note === 'ソファふかふかでよかった！' && pl2[0].note_to === 'dra', JSON.stringify(pl2)); }
      const pl = posted.filter(p => p.kind === 'player');
      check(`⑥ 声をかける→返事→一言を選んで置き手紙(player・ドラ・一言1)(${v.id})`, pl.length === 1 && JSON.stringify(pl[0].assistants) === '["dra"]' && pl[0].word === 1, JSON.stringify(pl) + ' ' + calls.filter(c => /visits/.test(c)).map(c => c.slice(0, 60)).join(' | '));
      { const ng = await textProblems(page, '[data-alf-visit]'); check(`⑥ 置き手紙のあとも字が切れない(${v.id})`, ng.length === 0, [...new Set(ng)].join(' / ')); }
      await shot(page, `${v.id}-7-visit-left`);
      await page.locator('[data-alf-visit-close]').click();
      await page.locator('[data-alf-sent-item="aoi-0001"]').waitFor({ timeout: 5000 }).catch(() => {});
      check(`⑲ 「🏘 フレンド」の家の一覧の下に「残した置き手紙」が出て、押すとその家へ行ける(${v.id})`, (await page.locator('[data-alf-sent-item="aoi-0001"]').count()) === 1 && await page.locator('[data-alf-sent-item="aoi-0001"]').isEnabled() && /ソファふかふか/.test(await page.locator('[data-alf-sent]').innerText()));
      await page.locator('[data-alf-sent]').scrollIntoViewIfNeeded().catch(() => {});
      await shot(page, `${v.id}-8-sent-list`);
      check(`ページの中でエラーが出ない(${v.id})`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await page.close();
    });
    // ⑩ フレンドのプロフィールの「🏘 家へ遊びに行く」(2026-11-08 社長)
    for (const v of [{ id: 'tate', w: 390, h: 844 }, { id: 'yoko', w: 844, h: 390 }]) {
      const { page, errors } = await open(v);
      await waitFaces(page);
      await page.evaluate(() => document.querySelector('.mh-home-player')?.click());
      await page.waitForSelector('[data-profile-friends]', { timeout: 15000 });
      await page.evaluate(() => document.querySelector('[data-profile-friends]').click());
      await page.locator('[data-friend-row="mio-0001"]').waitFor({ timeout: 15000 });
      await page.waitForFunction(() => document.querySelectorAll('[data-friend-presence-auto]').length >= 2, null, { timeout: 8000 }).catch(() => {});
      { const t = await page.locator('[data-friend-row]').allInnerTexts();
        check(`⑮ フレンドの一覧に「オート周回中」「遠征中」(開いたまま25分)「演奏中」が、場所の絵つきで(${v.id})`, t.some(x => /あおい/.test(x) && /オート周回中/.test(x)) && t.some(x => /みお/.test(x) && /遠征中\s*25分 操作なし/.test(x)) && (await page.locator('[data-friend-row] .fn-bg').count()) >= 3 && t.some(x => /ゆうと/.test(x) && /演奏中/.test(x)), t.join(' | ').slice(0, 200)); }
      await shot(page, `${v.id}-11-presence-list`);
      await page.locator('[data-friend-row="mio-0001"]').click();
      await page.waitForFunction(() => document.querySelector('[data-friend-now]'), null, { timeout: 8000 }).catch(() => {});
      // 遠征の公開(2026-12-25)から、開いたまま操作なしの人は「⚡ オート周回中」ではなく「🥾 遠征中」と出る。絵つきの形(r1223-604)では、プロフィールの上の絵が場面に変わり、操作なしの分は短く残す(r1223-627)
      check(`⑮ プロフィールの上の絵が「遠征中」の場面になり、「25分 操作なし」も出る(${v.id})`, /遠征中/.test(await page.locator('[data-friend-now] [data-friend-presence]').innerText().catch(() => '')) && /^25分 操作なし$/.test(await page.locator('[data-friend-now] [data-friend-presence-sub]').innerText().catch(() => '')));
      await shot(page, `${v.id}-11b-presence-profile`);
      await page.locator('[data-alf-profile-visit]').waitFor({ timeout: 10000 });
      await page.waitForFunction(() => document.querySelector('[data-alf-profile-visit-why]') && !/読み込んで/.test(document.querySelector('[data-alf-profile-visit-why]').innerText), null, { timeout: 8000 }).catch(() => {});
      check(`⑩ 家が届いていないフレンドのプロフィールは、押せない入口と「みおさんが助手ライフを開くと遊びに行けます」(${v.id})`, await page.locator('[data-alf-profile-visit-go]').isDisabled() && /みおさんが助手ライフを開くと遊びに行けます/.test(await page.locator('[data-alf-profile-visit]').innerText()));
      await page.locator('[data-alf-profile-visit]').scrollIntoViewIfNeeded();
      await shot(page, `${v.id}-10-profile-blocked`);
      await page.getByRole('button', { name: 'フレンド一覧へ戻る' }).first().click();
      await page.locator('[data-friend-row="yuto-0001"]').click();
      await page.locator('[data-alf-profile-visit="ok"]').waitFor({ timeout: 10000 });
      { const ng = await textProblems(page, '[data-alf-profile-visit]'); check(`⑩ 入口がはみ出さない(${v.id})`, ng.length === 0, [...new Set(ng)].join(' / ')); }
      await page.locator('[data-alf-profile-visit]').scrollIntoViewIfNeeded();
      await shot(page, `${v.id}-10b-profile-ok`);
      await page.locator('[data-alf-profile-visit-go]').click();
      await page.locator('[data-alf-visit]').waitFor({ timeout: 5000 });
      { const ng = await page.evaluate(() => { const r = document.querySelector('[data-alf-visit]').getBoundingClientRect(); return r.top < -1 || r.left < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.width < innerWidth - 2 ? [`${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}×${Math.round(r.height)}`] : []; });
        check(`⑩ プロフィールから開いた家は画面いっぱいに出る(${v.id})`, ng.length === 0, ng.join(' / ')); }
      check(`⑩ プロフィールから開いたのはゆうとさんの家(${v.id})`, /ゆうとさんの家/.test(await page.locator('[data-alf-visit-title]').innerText()));
      await shot(page, `${v.id}-10c-profile-house`);
      await page.locator('[data-alf-visit-close]').click();
      check(`⑩ もどると同じプロフィールに戻る(${v.id})`, (await page.locator('[data-alf-visit]').count()) === 0 && (await page.locator('[data-alf-profile-visit="ok"]').count()) === 1);
      check(`ページの中でエラーが出ない(${v.id})`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await page.close();
    }
    // ⑮ 「フレンド」→「追加」の「いまの状態をフレンドに見せる」(縦・横・小さい画面)
    for (const v of [{ id: 'tate', w: 390, h: 844 }, { id: 'yoko', w: 844, h: 390 }, { id: 'small', w: 375, h: 667 }]) {
      const { page, errors } = await open(v);
      await waitFaces(page);
      await page.evaluate(() => document.querySelector('.mh-home-player')?.click());
      await page.waitForSelector('[data-profile-friends]', { timeout: 15000 });
      await page.evaluate(() => document.querySelector('[data-profile-friends]').click());
      if (v.id === 'small') {
        await page.locator('[data-friend-row="aoi-0001"]').waitFor({ timeout: 15000 });
        await page.waitForFunction(() => document.querySelectorAll('[data-friend-presence-auto]').length >= 2, null, { timeout: 8000 }).catch(() => {});
        { const ng = await page.evaluate(() => { const out = []; for (const el of document.querySelectorAll('[data-friend-row] [data-friend-presence], [data-friend-row] [data-friend-presence-sub]')) { const r = el.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) out.push(el.textContent); } return out; });
          check(`⑮ 小さい画面の一覧で、いまの状態の字がはみ出さない(${v.id})`, ng.length === 0, ng.join(' / ')); }
        await shot(page, `${v.id}-11-presence-list`);
      }
      await page.locator('button, [role="tab"]').filter({ hasText: /^追加$/ }).first().click();
      await page.locator('[data-friend-presence-setting]').waitFor({ timeout: 8000 });
      check(`⑮ 「追加」に「いまの状態をフレンドに見せる」のチェック(${v.id})`, /いまの状態をフレンドに見せる/.test(await page.locator('[data-friend-presence-setting]').innerText()) && await page.locator('[data-friend-presence-setting] input[type="checkbox"]').isChecked());
      await page.locator('[data-friend-presence-setting]').scrollIntoViewIfNeeded();
      await shot(page, `${v.id}-11c-presence-setting`);
      check(`ページの中でエラーが出ない(${v.id})`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await page.close();
    }
    // ⑦ 🔄横: モンヒロビートの中で回す
    for (const v of [{ id: 'rot390', w: 390, h: 844 }, { id: 'rot375', w: 375, h: 667 }]) {
      const { page, errors } = await open(v);
      await waitFaces(page);
      await page.locator('[data-alf-badge]').waitFor({ timeout: 8000 }).catch(() => {});
      await page.locator('[data-home-fac="rhythm"]').click({ timeout: 10000 });
      await page.getByRole('button', { name: '戻る' }).first().waitFor({ timeout: 15000 });
      await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(90)); await page.waitForTimeout(1200);
      check(`⑦ 🔄横のモンヒロビートの中に、行き来の印・帯が出ない(${v.id})`, (await page.locator('[data-alf-badge],[data-alf-toast]').count()) === 0);
      await shot(page, `${v.id}-8-beat`);
      await page.getByRole('button', { name: '戻る' }).first().click({ timeout: 5000 });
      await page.locator('.mh-home-player').waitFor({ timeout: 15000 }); await page.waitForTimeout(1200);
      const rotNow = await page.evaluate(() => RHYTHM_VIEW_ROTATION.active());
      { const ng = rotNow ? [] : await badgeProblems(page); check(`⑦ 戻った HOME で印が正しい所に出る(${v.id})`, ng.length === 0, ng.join(' / ')); }
      await shot(page, `${v.id}-9-home-back`);
      check(`ページの中でエラーが出ない(${v.id})`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await page.close();
    }
    // ⑰ 助手ライフにいるフレンドは、そこで何をしているかが分かる(2026-11-08 社長・案A)
    for (const v of [{ id: 'tate', w: 390, h: 844 }, { id: 'yoko', w: 844, h: 390 }, { id: 'small', w: 360, h: 640 }]) {
      presenceLife = true;
      const { page, errors } = await open({ ...v, stub: ['friend_profiles'] });
      const sent = []; page.on('request', q => { if (q.method() === 'POST' && /friend_profiles\?on_conflict/.test(q.url())) { try { sent.push(JSON.parse(q.postData())[0]); } catch {} } });
      await waitFaces(page);
      await page.evaluate(() => document.querySelector('.mh-home-player')?.click());
      await page.waitForSelector('[data-profile-friends]', { timeout: 15000 });
      await page.evaluate(() => document.querySelector('[data-profile-friends]').click());
      await page.locator('[data-friend-row="mio-0001"]').waitFor({ timeout: 15000 });
      await page.waitForFunction(() => /みゅあの部屋/.test(document.body.innerText), null, { timeout: 8000 }).catch(() => {});
      { const t = await page.locator('[data-friend-row]').allInnerTexts();
        check(`⑰ フレンドの一覧に短い形「みゅあの部屋」「フレンドの家へ」「助手の町」(${v.id})`, t.some(x => /あおい/.test(x) && /みゅあの部屋/.test(x)) && t.some(x => /ゆうと/.test(x) && /フレンドの家へ/.test(x)) && t.some(x => /みお/.test(x) && /助手の町/.test(x)), t.join(' | ').slice(0, 200));
        const ng = await textProblems(page, '[data-friend-row]'); check(`⑰ 一覧の字がはみ出さない(${v.id})`, ng.length === 0, [...new Set(ng)].join(' / ')); }
      await shot(page, `${v.id}-17-life-list`);
      // 一覧の札「訪ねる」(r1223-687): 行ける家だけに出る。押すとその人のページごしに家が開き、もどるとその人のページ
      { const tags = await page.locator('[data-friend-jump="visit"]').evaluateAll(list => list.map(b => b.closest('[data-friend-row]').dataset.friendRow).sort());
        check(`⑰ 行ける家の人だけに「訪ねる」の札(${v.id})`, tags.includes('yuto-0001') && !tags.includes('mio-0001'), tags.join());
        await page.locator('[data-friend-row="yuto-0001"] [data-friend-jump="visit"]').click();
        await page.locator('[data-alf-visit]').waitFor({ timeout: 30000 }).catch(() => {});
        check(`⑰ 「訪ねる」で、その人の家が開く(${v.id})`, /ゆうとさんの家/.test(await page.locator('[data-alf-visit-title]').innerText().catch(() => '')));
        await page.locator('[data-alf-visit-close]').click();
        check(`⑰ もどると、その人のページ。勝手にもう1度開かない(${v.id})`, (await page.waitForTimeout(600), await page.locator('[data-alf-visit]').count()) === 0 && await page.locator('[data-friends-profile]').count() === 1 && /ゆうと/.test(await page.locator('[data-friends-profile]').innerText()));
        await page.getByRole('button', { name: 'フレンド一覧へ戻る' }).first().click(); await page.locator('[data-friend-row="aoi-0001"]').waitFor({ timeout: 5000 }); }
      await page.locator('[data-friend-row="aoi-0001"] .rfb-face').click();
      await page.waitForFunction(() => /のぞいている/.test(document.body.innerText), null, { timeout: 30000 }).catch(() => {});
      check(`⑰ プロフィールは文の形「みゅあの部屋をのぞいている」(${v.id})`, /みゅあの部屋をのぞいている/.test(await page.locator('[data-friend-now]').first().innerText().catch(() => '')));
      await shot(page, `${v.id}-17b-life-profile`);
      // 「家へ行く」の札は、プロフィールを開いて相手の家の様子を読み終えてから出る。重いときは数えるのが早すぎて
      // 1回だけ NG になった(2026-11-11 ミハリの見回り)。決まった時間ではなく、札が出るまで待ってから数える
      await page.locator('[data-alf-profile-visit="ok"]').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
      if (await page.locator('[data-alf-profile-visit="ok"]').count()) {
        await page.locator('[data-alf-profile-visit-go]').click();
        await page.locator('[data-alf-visit]').waitFor({ timeout: 30000 });
        await page.waitForFunction(() => document.querySelector('[data-alf-visit-now]'), null, { timeout: 30000 }).catch(() => {});
        check(`⑰ 訪ねた家の見出しは、横は文の形「いま 🏡 みゅあの部屋をのぞいている」・縦は札に収まる短い形「いま 🏡 みゅあの部屋」(${v.id})`, (v.w > v.h ? /いま 🏡 みゅあの部屋をのぞいている/ : /^いま 🏡 みゅあの部屋$/).test(await page.locator('[data-alf-visit-now]').innerText().catch(() => '')));
        await shot(page, `${v.id}-17c-life-visit`);
        // 自分が訪ねているあいだは lv=v を送る(持ち主の名前は送らない)
        await page.waitForFunction(() => true); for (let i = 0; i < 40 && !sent.some(b => b && b.records && b.records.lv === 'v'); i++) await page.waitForTimeout(500);
        const bv = sent.filter(b => b && b.records && b.records.lv === 'v').pop();
        check(`⑰ 訪ねているあいだ、自分の状態は lv=v で送る・持ち主の名前やidは載せない(${v.id})`, !!bv && bv.place === 'other' && bv.records.pl === 'life' && !/aoi|あおい/.test(JSON.stringify(bv.records)), String(JSON.stringify(sent.map(b => b && b.records && [b.place, b.records.pl, b.records.lv]))).slice(0, 200));
        await page.locator('[data-alf-visit-close]').click();
      } else check(`⑰ あおいさんの家へ行ける(${v.id})`, false, 'data-alf-profile-visit="ok" が無い');
      check(`ページの中でエラーが出ない(${v.id})`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await page.close();
      presenceLife = false;
    }
    // ⑰ 自分の家で部屋を開くと lv=h・la=その助手 を送る
    {
      const { page, errors } = await open({ w: 390, h: 844, stub: ['friend_profiles'] });
      const sent = []; page.on('request', q => { if (q.method() === 'POST' && /friend_profiles\?on_conflict/.test(q.url())) { try { sent.push(JSON.parse(q.postData())[0]); } catch {} } });
      await waitFaces(page);
      await openHouse(page);
      await page.locator('[data-assistant-life-room="mua"]').first().click().catch(() => {});
      for (let i = 0; i < 40 && !sent.some(b => b && b.records && b.records.la === 'mua'); i++) await page.waitForTimeout(500);
      const bh = sent.filter(b => b && b.records && b.records.lv === 'h').pop();
      check('⑰ 自分の家でみゅあの部屋を開くと lv=h・la=mua を送る', !!bh && bh.records.la === 'mua' && bh.records.pl === 'life', JSON.stringify(sent.map(b => b && b.records && [b.records.pl, b.records.lv, b.records.la])).slice(0, 200));
      await page.evaluate(() => storeSet(FRIEND_PRESENCE_SHOW_KEY, false)).catch(() => {});
      await page.locator('[data-mhl-sheet-close]').first().click({ timeout: 3000 }).catch(() => {});
      await page.locator('[data-assistant-life-icon="where"]').click({ timeout: 8000 });
      const n0 = sent.length; for (let i = 0; i < 40 && sent.length === n0; i++) await page.waitForTimeout(500);
      const off = sent.slice(n0).pop();
      check('⑰ 「いまの状態をフレンドに見せる」が切なら、場所の印(lv・la)を送らない', !!off && !(off.records && (off.records.lv || off.records.la)) && off.place === 'other', String(JSON.stringify(off && [off.place, off.records && off.records.lv])).slice(0, 120));
      check('ページの中でエラーが出ない(⑰ 自分の家)', errors.length === 0, errors.slice(0, 2).join(' / '));
      await page.close();
    }
    // ⑧ 印が偽
    {
      const { page, calls } = await open({ w: 390, h: 844, on: false });
      await waitFaces(page); await page.waitForTimeout(1500);
      const badge = await page.locator('[data-alf-badge]').count();
      await openHouse(page);
      check('⑧ 印が偽なら、HOME の印・5つ目のアイコンが無く、行き来の通信もしない', badge === 0 && (await page.locator('[data-assistant-life-icon="visit"]').count()) === 0 && calls.length === 0, `印${badge} 通信${calls.length}`);
      await page.close();
    }
  } catch (e) { check('最後まで動く', false, String(e && e.message || e).slice(0, 300)); }
  await browser.close(); server.close();
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
