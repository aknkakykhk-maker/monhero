// 助手ライフの家の最初の画面「今のふたり」(56-assistant-life-now.jsx・印 assistantLifeNowHouse)を、本物の画面で確かめる。
//   node tools/assistant/life-now-house-check.js [--shots <置き場>] [--sizes tate,notch,yoko,small,semi,pc,turn,turn-small,tiny] [--2x]
//   ① 主ボタンと押す物が、送らずに全部見える(縦390・切り欠きのある縦390・横844・縦320)。字が枠からはみ出さない・押す所は 44px 以上
//   ② 2人・3人・1人(部屋/外)・寝ている夜・だれもいない・初めての人で、絵の人数と主ボタンの言葉が合う
//   ③ 押した先: 贈る = その2人への贈る窓 / 話す・誘う = だれの部屋へ行くか / 次の写真 = 2人のアルバム / 手紙 = フレンド / みんなの部屋 = 家の断面図 → 戻る / 2人を見る = 場面
//      みんなの部屋は、縦では家が下の札までの高さいっぱい(上下に空の帯を残さない)
//   ⑤ 送ると出る下の所に、今日の目標・7日のごほうび・今日あったこと・予定・みんなの今・見かたが全部ある(今までの家の押せる物の一覧と突き合わせる)
//   ⑥ 7日のごほうびを今もらえる時だけ、最初の画面に小さな印が出る
//   ⑦ 前の家を開くと読み込まれる記録(助手のマスモン・贈り物など)は、新しい家でも読み込まれる(部屋や窓が、読めている前提で出す物を落とさない)
//   ⑧ けんかで距離をおいている助手とは、部屋と同じで、主ボタンからも話せない。ほかに話せる人がいれば、その人が出る
//   ⑨ 回した画面(🔄横。下に HOME のメニューも出る)と、いちばん小さい横(568×320)でも、2人が小さくならず、4段が送らずに全部見える。「みんなの部屋」は、下へ送った後でも上から開く
//   ④ 印が切なら、今までの家のまま(この画面の目印がどこにも無い)
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const SHOTS = opt('--shots', ''), SAFE = { notch: { top: 47, bottom: 34 } }, SIZES = { tate: [390, 844], notch: [390, 844], yoko: [844, 390], small: [320, 568], semi: [667, 375], pc: [1280, 800], turn: [390, 844], 'turn-small': [320, 568], tiny: [568, 320] }, LIGHT = ['turn', 'turn-small', 'tiny'];
let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed += 1; };
const REST = { momosuke: { doing: 'battle', place: 'battle' }, atsu: { doing: 'idle', place: 'home', reason: 'lonely' }, kyuko: { doing: 'read', place: 'library' } };
const PAIR = { ids: ['mua', 'kiki'], doing: 'snack', place: 'cafe' }, TRIO = { ids: ['dra', 'sorashido', 'erubin'], doing: 'cards', place: 'cardroom' };
const zz = (ids) => Object.fromEntries(ids.map(id => [id, { doing: 'sleep', place: 'home' }]));
// [名前, 時, 様子, 絵の人数, 主ボタン]
const STATES = [
  ['pair', 15, { groups: [PAIR, TRIO], solo: REST }, 2, '2人を見る'],
  ['trio', 15, { groups: [TRIO], solo: { ...REST, mua: { doing: 'idle', place: 'home' }, kiki: { doing: 'idle', place: 'home' } } }, 3, '3人を見る'],
  ['seen', 17, { groups: [PAIR], solo: REST, watched: ['mua+kiki'] }, 2, '次の時間に見られます'],
  ['home-pair', 18, { groups: [{ ids: ['momosuke', 'atsu'], doing: 'idle', place: 'home' }], solo: {} }, 2, '2人を見る'],
  ['solo-home', 15, { groups: [], solo: { ...REST } }, 1, 'あつと話す'],
  ['solo-out', 15, { groups: [], solo: { kyuko: { doing: 'read', place: 'library' } } }, 1, 'きゅうこと話す'],
  ['empty', 15, { groups: [], solo: {} }, 0, 'みんなの部屋'],
  ['distance', 15, { groups: [], solo: { atsu: { doing: 'idle', place: 'home', reason: 'distance' } } }, 1, 'いまは声が届きません'],
  ['distance-other', 15, { groups: [], solo: { atsu: { doing: 'idle', place: 'home', reason: 'distance' }, kyuko: { doing: 'sleep', place: 'home' } } }, 1, 'そっと話しかける'],
  ['trio-night', 23, { groups: [TRIO], solo: {} }, 3, '3人を見る'],
  ['night-pair', 23, { groups: [{ ids: ['mua', 'sorashido'], doing: 'walk', place: 'plaza' }], solo: zz(['dra', 'atsu', 'kyuko', 'erubin', 'momosuke', 'kiki']) }, 2, '2人を見る'],
  ['night-sleep', 23, { groups: [], solo: zz(['kiki', 'mua', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']) }, 1, 'そっと話しかける'],
];
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); return; }
  const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require('../boot/quiet-boot-seed');
  const { setSafeArea } = require('../browser/stable-shot');
  const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk } = require('./life-browser-shared');
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(0, r));
  const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const at = (h) => { const d = new Date(Date.now() + 9 * 3600000); d.setUTCHours(h, 0, 0, 0); return new Date(d.getTime() - 9 * 3600000); };
  const open = async (size, on, first = false) => {
    const [width, height] = SIZES[size];
    const ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: argv.includes('--2x') ? 2 : 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); page.errs = [];
    if (SAFE[size] && !await setSafeArea(ctx, page, SAFE[size])) throw new Error('切り欠きを効かせられない');
    page.on('pageerror', e => page.errs.push(String(e.message || e).slice(0, 160)));
    await page.clock.setFixedTime(at(15));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = ['assistant_life_friend']; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); window.__mhKeepRoomFold = true; });
    for (const s of [quietBootSeed(), updateNoticeSeed(), oneTimeNoticeSeed()]) await page.addInitScript(s);
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: first, bondAll: 40 });
    await page.addInitScript((v) => { const t = setInterval(() => { try { if (typeof RELEASE_FLAGS !== 'undefined') { RELEASE_FLAGS.assistantLifeNowHouse = v; clearInterval(t); } } catch {} }, 2); }, on);
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await toHome(page); await waitFaces(page); await finishTalk(page);
    await page.locator('[data-home-assistant-life]').first().click({ timeout: 20000 });
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    return page;
  };
  const put = async (page, [, hour, life]) => {
    await page.clock.setFixedTime(at(hour));
    await page.evaluate((h) => { document.documentElement.setAttribute('data-mh-tod', h < 10 ? 'morning' : h < 16 ? 'day' : h < 18 ? 'evening' : 'night'); ASSISTANT_LIFE_STORE.emit(); }, hour); await page.waitForTimeout(150);
    await page.evaluate((m) => { const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: m.groups, solo: m.solo, watched: m.watched || [] } }); }, life);
    await page.waitForFunction(() => [...document.querySelectorAll('[data-alu-scene] img, .lfn-panel img')].every(i => i.complete && i.src), null, { timeout: 6000 }).catch(() => {});
    await page.waitForTimeout(SHOTS ? 1500 : 300); // 撮る時は、寝ている顔など後から重なる絵がそろうまで待つ
  };
  const shot = (page, size, name) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, `${size}-${name}.png`) }) : null);
  const measure = () => {
    const turned = RHYTHM_VIEW_ROTATION.active(), R = (e) => (turned ? RHYTHM_VIEW_ROTATION.rectOf(e) : e.getBoundingClientRect()), VW = turned ? innerHeight : innerWidth, VH = turned ? innerWidth : innerHeight; // 🔄横は、回した器の中の位置で測る
    const bad = [], tabs = R(document.querySelector('[data-alu-tabs]')), top = R(document.querySelector('[data-alu-top]'));
    const panel = document.querySelector('[data-lfn-panel]');
    for (const b of panel.querySelectorAll('button')) {
      const r = R(b), q = b.getBoundingClientRect(), t = (b.innerText || '').replace(/\s+/g, ' ');
      if (r.top < top.bottom - 1 || r.bottom > tabs.top + 1 || r.left < 0 || r.right > VW + 1) bad.push(`見えない: ${t}`);
      if (r.height < 43.5 || r.width < 43.5) bad.push(`小さい: ${t} ${Math.round(r.width)}×${Math.round(r.height)}`);
      const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (hit !== b && !b.contains(hit) && !b.disabled) bad.push(`隠れている: ${t}`);
      for (const e of [b, ...b.querySelectorAll('*')]) if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline') bad.push(`はみ出す: ${t}`);
    }
    for (const e of [...panel.querySelectorAll('*')]) if (e.childElementCount === 0 && e.textContent.trim() && e.tagName !== 'STYLE' && parseFloat(getComputedStyle(e).fontSize) < 11) bad.push(`字が小さい: ${e.textContent}`);
    const t = R(document.querySelector('[data-lfn-title]')), s = R(document.querySelector('[data-alu-scene]'));
    if (t.left < s.left || t.right > s.right) bad.push('名前の札が絵の外');
    const who = [...document.querySelectorAll('[data-lfn-who]')].map(R);
    if (who.some(r => r.bottom > s.bottom + 1 || r.top < s.top)) bad.push('人が絵の外');
    // 2人からは、寄り添って立つ(すきまは絵の幅の8%まで)・重ならない・頭が名前の札にかからない
    for (let i = 1; i < who.length; i++) { const g = who[i].left - who[i - 1].right; if (g < -0.5 || g > s.width * 0.08) bad.push(`となりとのすきま ${Math.round(g)}px`); }
    if (who.length > 1 && who.some(r => r.top < t.bottom - 1)) bad.push('頭が名前の札にかかる');
    const place = document.querySelector('[data-lfn-place]'); // 夜の窓が描いてある絵は、夜のほかは昼の窓をかぶせる
    if (place && place.dataset.lfnPlace === 'cardroom' && !!document.querySelector('[data-lfn-day-window]') !== (place.dataset.look !== 'night')) bad.push('窓の外が時刻と合わない');
    const go = document.querySelector('.lfn-go');
    if (VW > VH && who.length > 1 && Math.max(...who.map(r => r.height)) < VH * 0.36) bad.push(`2人が小さい ${Math.round(Math.max(...who.map(r => r.height)))}px`);
    // 縦の絵は、画面の高さの4分の1より低くしない。切り欠きのある iPhone で150px(18%)になり、助手がとても小さく出た(2026-12-27)
    if (VH > VW && s.height < VH * 0.24) bad.push(`絵が低い ${Math.round(s.height)}px`);
    return { bad: [...new Set(bad)], who: who.length + document.querySelectorAll('[data-alu-scene] [data-assistant-life-roomview]').length, go: go.innerText.split('\n')[0], off: go.disabled, scene: Math.round(s.height) };
  };
  // 押せる物の一覧(目印の名前)。今までの家にあって、新しい画面(+「みんなの部屋」)に無い物が無いかを突き合わせる
  const PRESS = () => [...new Set([...document.querySelectorAll('[data-alu-frame] button')].flatMap(b => [...b.attributes].map(a => a.name).filter(n => n.startsWith('data-') && !n.startsWith('data-lfn'))))];
  // 今日あったことの中身をそろえる(HOME で偶然流れたけんか・仲直りの分だけ、押せる行が増えるため)。場面を見返せる行を1つ、ふつうの行を1つ
  const sameDiary = async (page) => { await page.evaluate(async () => { await ASSISTANT_LIFE_DIARY.load(); const tid = Object.keys(assistantLifeRelSet().byId).find(k => assistantLifeRelViewOf(k)); ASSISTANT_LIFE_DIARY.state = { day: assistantLifeDayKey(), slots: [], items: [{ t: '10:00', text: 'みゅあ・ききの様子を見守った', ids: ['mua', 'kiki'], kind: 'watch' }, { t: '11:00', text: 'けんかした', ids: ['mua', 'kiki'], kind: 'quarrel', tid }] }; ASSISTANT_LIFE_DIARY.emit(); }); await page.waitForTimeout(200); };
  // ⑦ 記録の入れ物(〜_STORE)のうち、いま読み込まれている物の名前
  const STORES = [...new Set(fs.readdirSync(path.join(root, 'monster-hero/src/parts')).filter(f => f.endsWith('.jsx')).flatMap(f => [...fs.readFileSync(path.join(root, 'monster-hero/src/parts', f), 'utf8').matchAll(/^const ([A-Z_0-9]+_STORE)\b/gm)].map(m => m[1])))];
  const LOADED = (names) => names.filter(n => { try { const v = (0, eval)(n); return !!(v && v.loaded === true); } catch { return false; } });
  // 札と吹き出しの字が、枠からはみ出して切れていないか(回した画面では、縦と横が入れ替わるので器の中の位置で測る)
  const CUT = () => { const R = (x) => (RHYTHM_VIEW_ROTATION.active() ? RHYTHM_VIEW_ROTATION.rectOf(x) : x.getBoundingClientRect());
    return [...document.querySelectorAll('.mhl-room :is(.tag,.bb) b')].filter(b => { const p = R(b.parentElement), r = document.createRange(); r.selectNodeContents(b); const t = R({ getBoundingClientRect: () => r.getBoundingClientRect() }); return t.height > p.height + 2 || t.width > p.width + 2; }).map(b => b.textContent); };
  // ⑨ 下へ送ってから「みんなの部屋」を押しても、いちばん上から開く(送る場所が無い大きさでは、そのまま通る)。終わったら最初の画面へ戻す
  const fromTop = async (page, size) => {
    const at = await page.evaluate(() => { const m = document.querySelector('[data-alu-main]'); m.scrollTop = 160; const y = m.scrollTop; document.querySelector('[data-lfn-rooms]').click(); return y; });
    await page.locator('[data-lfn="rooms"]').waitFor({ timeout: 15000 }); await page.waitForTimeout(400); const top = await page.evaluate(() => document.querySelector('[data-alu-main]').scrollTop); await shot(page, size, 'rooms-top');
    const cut = await page.evaluate(CUT); check(`③ ${size} みんなの部屋(下へ送った後): 札と吹き出しの字が切れない`, !cut.length, cut.join(' / '));
    check(`⑨ ${size} 下へ送ってから「みんなの部屋」を押しても、上から開く`, at > 0 && top === 0, `${at}px → ${top}px`);
    await page.evaluate(() => document.querySelector('[data-lfn-rooms-back]').click()); await page.locator('[data-lfn="now"]').waitFor({ timeout: 15000 });
  };
  // ⑨ 回した画面と、いちばん小さい横(ほかの大きさは run が見る)
  const light = async (size) => {
    const page = await open(size, true); if (size.startsWith('turn')) { await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(90)); await page.waitForTimeout(900); }
    for (const s of STATES.filter(x => ['pair', 'trio', 'solo-home', 'distance', 'trio-night'].includes(x[0]))) {
      await put(page, s); await shot(page, size, s[0]); const m = await page.evaluate(measure);
      check(`⑨ ${size} ${s[0]}: 押す物が送らずに全部見える・${s[3]}人・「${s[4]}」`, !m.bad.length && m.who === s[3] && m.go === s[4], [...m.bad, `${m.who}人`, m.go, `絵の高さ ${m.scene}`].join(' / '));
    }
    // 下に続きがある事: 見出しがのぞくか、下へ送るボタンがある。押すと「今日の目標」が見える
    await put(page, STATES[0]); await page.locator('[data-lfn-more]').click({ timeout: 15000 }); await page.waitForTimeout(400); await shot(page, size, 'more');
    check(`⑨ ${size} 「今日の目標 ▼」を押すと、今日の目標が見える`, await page.evaluate(() => { const R = RHYTHM_VIEW_ROTATION.active() ? RHYTHM_VIEW_ROTATION.rectOf : (e) => e.getBoundingClientRect(), g = R(document.querySelector('.rfl-base [data-alu-goal]')), m = R(document.querySelector('[data-alu-main]')); return g.top >= m.top - 1 && g.top < m.top + 40; })); await page.evaluate(() => { document.querySelector('[data-alu-main]').scrollTop = 0; });
    for (const id of ['atsu', 'kyuko']) { await put(page, ['', 15, { groups: [PAIR], solo: Object.fromEntries(['dra', 'sorashido', 'erubin', 'momosuke', 'atsu', 'kyuko'].map((x, i) => [x, { doing: 'idle', place: 'home', reason: (i % 2 === 0) === (id === 'atsu') ? 'lonely' : 'mypace' }])) }]); await fromTop(page, size); }
    check(`${size} ページのエラーなし`, !page.errs.length, page.errs.join(' / ')); await page.context().close();
  };
  const run = async (size) => {
    let mine = [], stores = [];
    const page = await open(size, true); await page.waitForTimeout(1500); stores = await page.evaluate(LOADED, STORES);
    for (const s of STATES) {
      await put(page, s); await shot(page, size, s[0]);
      const m = await page.evaluate(measure);
      check(`①② ${size} ${s[0]}: 押す物が全部見える・${s[3]}人・「${s[4]}」`, !m.bad.length && m.who === s[3] && m.go === s[4] && m.off === ['seen', 'distance'].includes(s[0]), [...m.bad, `${m.who}人`, m.go, `絵の高さ ${m.scene}`].join(' / '));
    }
    // ①-2 ほかの縦の大きさ(ブラウザの帯の分だけ低い画面・大きいスマホ)でも、2人の時に絵が低くならず、押す物が全部見える
    if (size === 'tate' || size === 'notch') {
      const low = [];
      // 切り欠きなし … ブラウザの中(帯の分だけ低い)と Android / 切り欠きあり … ホーム画面から開いた iPhone の大きさ
      const more = size === 'tate' ? [[360, 640], [375, 667], [390, 664], [390, 740], [412, 785], [412, 915], [430, 932]] : [[375, 812], [393, 852], [402, 874], [412, 915], [430, 932], [440, 956]];
      for (const [w, h] of more) {
        await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1000); await put(page, STATES[0]); await shot(page, size, `vp-${w}x${h}`);
        const m = await page.evaluate(measure); if (m.bad.length) low.push(`${w}×${h}: ${m.bad.join('・')}`);
      }
      check(`①-2 ${size} ほかの縦の大きさ${more.length}つでも、絵が低くならず、押す物が全部見える`, !low.length, low.join(' / '));
      await page.setViewportSize({ width: SIZES[size][0], height: SIZES[size][1] }); await page.waitForTimeout(1000);
    }
    const press = (sel) => page.locator(sel).first().click({ timeout: 15000 }).catch(e => { throw new Error(`押せない ${sel}: ${String(e.message).split('\n')[0]}`); }), see = (sel) => page.locator(sel).first().waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false);
    await page.clock.setFixedTime(at(15)); await put(page, STATES[0]);
    // ⑤ 下(送ると出る所): 今までの家にあった物が全部ある。最初の画面の下の端に、続きの見出しがのぞく
    const peek = await page.evaluate(() => { const m = document.querySelector('[data-alu-main]').getBoundingClientRect(), g = document.querySelector('.rfl-base [data-alu-goal]').getBoundingClientRect(); return Math.round(m.bottom - g.top); });
    check(`⑤ ${size} 続きがある事が、下の端で分かる`, peek >= 10 && peek <= 60, `${peek}px`);
    await sameDiary(page); await page.locator('[data-assistant-life-typed-daily] button').first().click({ timeout: 15000 }); await page.locator('[data-assistant-life-v2-status] button').first().click({ timeout: 15000 }); await page.waitForTimeout(300);
    mine = await page.evaluate(PRESS);
    check(`⑤ ${size} 読むだけの札「次のごほうび」もある`, /次のごほうび/.test(await page.locator('[data-alu-main] .rfl-lintel.reward').innerText().catch(() => '')));
    const low = await page.evaluate(() => { const m = document.querySelector('[data-alu-main]'), bad = []; for (const b of m.querySelectorAll('button')) { const q = b.getBoundingClientRect(); const box = m.getBoundingClientRect(); if (q.left < box.left + 2 || q.right > box.right - 2) bad.push(`横にはみ出す ${b.innerText}`); if (q.height < 43.5) bad.push(`小さい ${b.innerText} ${Math.round(q.height)}`); } return bad; });
    check(`⑤ ${size} 下の物も、はみ出さず 44px 以上`, !low.length, low.join(' / '));
    if (SHOTS) { for (const [n, q] of [['more-1', '.rfl-base [data-alu-goal]'], ['more-2', '[data-assistant-life-typed-diary]']]) { await page.locator(q).evaluate(e => e.scrollIntoView({ block: 'start' })); await page.waitForTimeout(400); await shot(page, size, n); } }
    await page.locator('[data-assistant-life-typed-daily] button').first().click(); await page.locator('[data-assistant-life-v2-status] button').first().click(); await page.evaluate(() => { document.querySelector('[data-alu-main]').scrollTop = 0; });
    // ⑥ 7日のごほうびを今もらえる時だけ、最初の画面に小さな印。押すと、その札が開いて見える。もらえない時(6日より前・この時間帯はもう聞いた)は出ない
    const mark = page.locator('[data-lfn-reward-mark]'), days = (n, heard) => page.evaluate(([k, h]) => { const S = ASSISTANT_LIFE_DAILY_STORE; S.state = { day: assistantLifePerkDay(), heard: h ? [assistantLifeSlotAt().id] : [], days: Array.from({ length: k }, (_, i) => `2026-01-0${i + 1}`), claims: 0 }; S.subs.forEach(f => f()); }, [n, heard]);
    const none = await mark.count(); await days(5, false); await page.waitForTimeout(150); const five = await mark.count(); await days(6, true); await page.waitForTimeout(150); const heard = await mark.count(); await days(6, false); await page.waitForTimeout(400); await shot(page, size, 'mark');
    const m6 = await mark.count() ? await page.evaluate(() => { const b = document.querySelector('[data-lfn-reward-mark]'), r = b.getBoundingClientRect(), s = document.querySelector('[data-alu-scene]').getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.height >= 43.5 && r.width >= 43.5 && r.right <= s.right && r.bottom <= s.bottom && b.contains(hit) && ![...document.querySelectorAll('[data-lfn-who]')].some(e => { const q = e.getBoundingClientRect(); return q.right > r.left + 6 && q.left < r.right && q.bottom > r.top; }); }) : false;
    check(`⑥ ${size} ごほうびの印は、もらえる時だけ出て、人に重ならず押せる`, !none && !five && !heard && m6, [none, five, heard, m6].join(' '));
    await press('[data-lfn-reward-mark]'); await page.waitForTimeout(400);
    check(`⑥ ${size} 印を押すと、7日のごほうびの札が開いて見える`, await page.evaluate(() => { const e = document.querySelector('[data-assistant-life-daily-stamps="6"]'), g = document.querySelector('[data-assistant-life-daily-go],[data-assistant-life-daily-listen]'), m = document.querySelector('[data-alu-main]').getBoundingClientRect(); if (!e || !g) return false; const r = g.getBoundingClientRect(); return r.top >= m.top - 1 && r.bottom <= m.bottom + 1; }));
    await days(0, false); await page.locator('[data-assistant-life-typed-daily] button').first().click(); await page.evaluate(() => { document.querySelector('[data-alu-main]').scrollTop = 0; });
    await fromTop(page, size);
    await press('[data-lfn-rooms]'); let ok = await see('[data-assistant-life-room="mua"]'); await page.waitForTimeout(500); mine = [...mine, ...await page.evaluate(PRESS)]; await shot(page, size, 'rooms');
    const band = await page.evaluate(() => { const s = document.querySelector('[data-alu-scene]').getBoundingClientRect(), a = document.querySelector('.mhl-house').getBoundingClientRect(); return [Math.round(a.top - s.top), Math.round(s.bottom - a.bottom)]; });
    const cut = await page.evaluate(CUT);
    check(`③ ${size} みんなの部屋: 札と吹き出しの字が切れない`, !cut.length, cut.join(' / '));
    if (['tate', 'notch', 'small'].includes(size)) check(`③ ${size} みんなの部屋: 家の上と下に空の帯が無い`, band.every(v => v >= -1 && v <= 16), `上 ${band[0]}px・下 ${band[1]}px`);
    await press('[data-lfn-rooms-back]'); check(`③ ${size} みんなの部屋 → 家の断面図 → 戻る`, ok && await see('[data-lfn="now"]'));
    await press('[data-assistant-life-today-act="talk"]'); ok = await see('[data-lfn-pick="kiki"]'); await shot(page, size, 'pick'); await press('[data-lfn-pick="kiki"]');
    check(`③ ${size} 話す → だれと → ききの部屋`, ok && await see('[data-assistant-life-room-sheet="kiki"]')); await press('[data-assistant-life-roomview-close]');
    await press('[data-assistant-life-today-act="give"]'); check(`③ ${size} 贈る → 贈る窓`, await see('[data-assistant-life-give-actions]')); await shot(page, size, 'give');
    await press('[data-assistant-life-give-cancel]');
    await press('[data-lfn-photo]'); check(`③ ${size} 次の写真 → 2人のアルバム`, await see('[data-assistant-peer-album="kiki-mua"]')); await press('[data-assistant-peer-album-close]');
    await press('[data-lfn-letters]'); check(`③ ${size} 手紙 → フレンド`, await see('[data-assistant-life-icon="visit"][aria-selected="true"]')); await press('[data-assistant-life-icon="house"]');
    await sameDiary(page); await press('[data-assistant-life-house-diary-scene]'); check(`③ ${size} 今日あったことの「場面を見られる行」→ 場面が開き、会話が始まる`, await see('[data-assistant-life-scene]') && await see('[data-assistant-peer-talk]')); await shot(page, size, 'diary-scene');
    await press('[data-assistant-life-scene-back]'); await page.locator('[data-assistant-life-scene]').waitFor({ state: 'detached', timeout: 15000 }); await page.evaluate(() => { document.querySelector('[data-alu-main]').scrollTop = 0; });
    await press('[data-assistant-life-today-act="watch"]'); check(`③ ${size} 2人を見る → 場面`, await see('[data-assistant-life-scene="cafe"]'));
    check(`${size} ページのエラーなし`, !page.errs.length, page.errs.join(' / '));
    await page.context().close();
    const p1 = await open(size, true, true); await put(p1, STATES[0]); await shot(p1, size, 'first'); const m1 = await p1.evaluate(measure);
    check(`② ${size} 初めての人: 主は「2人を見る」・部屋と遊び方`, !m1.bad.length && m1.go === '2人を見る' && await p1.locator('[data-lfn-first] [data-assistant-life-guide-open]').count() === 1 && await p1.locator('[data-lfn-photo]').count() === 0, m1.bad.join(' / '));
    await p1.locator('[data-assistant-life-guide-open]').click(); await p1.locator('[data-assistant-life-typed-guide]').waitFor({ timeout: 4000 }).catch(() => {});
    check(`③ ${size} 初めての人: 遊び方 → 見かたの窓`, await p1.locator('[data-assistant-life-typed-guide]').count() === 1); await p1.context().close();
    const p0 = await open(size, false); await p0.waitForTimeout(1500); const was = await p0.evaluate(LOADED, STORES), unread = was.filter(n => !stores.includes(n));
    check(`⑦ ${size} 前の家が読み込む記録は、新しい家でも読み込む`, was.length > 5 && !unread.length, unread.join(' ') || `${was.length}個`);
    await put(p0, STATES[0]); await shot(p0, size, 'off'); await sameDiary(p0);
    await p0.locator('[data-assistant-life-typed-daily] button').first().click(); await p0.locator('[data-assistant-life-v2-status] button').first().click(); await p0.waitForTimeout(300);
    const lost = (await p0.evaluate(PRESS)).filter(n => !mine.includes(n)); check(`⑤ ${size} 今までの家で押せた物が、新しい画面でも全部押せる`, mine.length > 5 && !lost.length, lost.join(' '));
    check(`④ ${size} 印が切なら今までの家`, await p0.locator('[data-lfn], .lfn-panel').count() === 0 && await p0.locator('[data-assistant-life-room]:visible').count() === 8 && await p0.locator('[data-alu-goal-kind]').count() === 4); await p0.context().close();
  };
  try { await Promise.all(opt('--sizes', 'tate,notch,yoko,small,semi,pc,turn,turn-small,tiny').split(',').map(s => (LIGHT.includes(s) ? light : run)(s).catch(e => check(`${s} 最後まで動く`, false, String(e.message).split('\n')[0])))); }
  finally { await browser.close(); server.close(); }
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
