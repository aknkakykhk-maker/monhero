// 助手ライフの会話の場面と、終わった後の写真(56-assistant-life-now-talk.jsx・印 assistantLifeNowTalk)を、本物の画面で確かめる。
//   node tools/assistant/life-now-talk-check.js [--shots <置き場>] [--sizes tate,notch,small,yoko,semi,tiny,pc,turn | --only-extra] [--2x]
//   ① 会話: 2人・3人・4人・1人・長い台詞・返事を選ぶ所。顔が札にも画面の端にも隠れない・台詞が枠に収まる・進んでも札の高さと顔の位置が動かない
//   ② 2人の顔は、前の場面(印が切)より小さくならない(r1226-167「2人を今くらい大きく」)
//   ③ 終わった後: 写真(頭が切れない)・上がった友情・次の写真までの残り。写真が増えた回だけ「写真を開く」。主のボタンで家へ戻る
//   ④ 途中で「戻る」を押しても、上がった分は写真で見える / 言い合いと見返しは、写真を出さずに戻る
//   ⑤ 印が切なら、前の場面のまま(この画面の目印がどこにも無い)
//   ⑥ 話した後の部屋: 「仲良し度+」は、上がる「おしゃべりする」にだけ付く
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const SHOTS = opt('--shots', ''), SAFE = { notch: { top: 47, bottom: 34 } }, SIZES = { tate: [390, 844], notch: [390, 844], small: [320, 568], yoko: [844, 390], semi: [667, 375], tiny: [568, 320], pc: [1280, 800], turn: [390, 844] };
let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed += 1; };
const L = (who, e, t) => ({ who, e, t });
const PAIR = { ids: ['mua', 'kiki'], doing: 'snack', place: 'cafe' };
const LONG = 'オイラ、大きくなったらサンタになるんだ！ サンタさんはね、毎年、吹雪の夜に窓の外を通っていくんだよ。袋をかついで、歌いながら！';
// [名前, いる組, 流す会話]
const TALKS = [
  ['pair', PAIR, { id: 'chk-pair', pair: ['kiki', 'mua'], lines: [L('mua', 'happy', 'ひめちん、今日のおやつ何にする？ あたしはいちごのやつ一択ぢゃん♪'), L('kiki', 'wink', '私はチョコがいいでつ♪ 半分こしましょうか'), L('mua', 'excited', 'さすがひめちん、わかってる〜！')] }],
  ['long', { ids: ['momosuke', 'erubin'], doing: 'idle', place: 'home' }, { id: 'chk-long', pair: ['erubin', 'momosuke'], lines: [L('momosuke', 'surprise', LONG), L('erubin', 'troubled', 'そうか'), L('momosuke', 'crying', 'えっ')] }],
  ['choice', { ids: ['atsu', 'kyuko'], doing: 'read', place: 'library' }, { id: 'chk-choice', pair: ['atsu', 'kyuko'], kind: 'event', title: '図書館の約束', lines: [L('kyuko', 'normal', 'この本、どちらが先に読みますか？'), L('atsu', 'troubled', '俺はあとでいいよ')],
    choice: [{ label: 'きゅうこが先', reply: [L('kyuko', 'happy', 'ありがとうございます'), L('atsu', 'happy', '感想、聞かせてな')] }, { label: 'あつが先', reply: [L('atsu', 'surprise', '俺でいいのか')] }, { label: '2人で一緒に読む', reply: [L('kyuko', 'wink', 'それがいいですね')] }] }],
  ['trio', { ids: ['sorashido', 'erubin', 'dra'], doing: 'cards', place: 'cardroom' }, { id: 'chk-trio', trio: ['dra', 'sorashido', 'erubin'], kind: 'trio', lines: [L('dra', 'happy', 'オイラの番だぞ！ とっておきのカード、出しちゃうもんね'), L('erubin', 'angry', '待て。それは反則だ'), L('sorashido', 'excited', 'ルールブック、読み直そうか')] }],
  ['four', { ids: ['mua', 'kiki', 'momosuke', 'atsu'], doing: 'snack', place: 'cafe' }, { id: 'chk-four', trio: ['mua', 'kiki', 'momosuke'], kind: 'trio', lines: [L('mua', 'excited', '4人でお茶会しよ♪'), L('momosuke', 'happy', 'さんせーい！！ ももはケーキ担当ね！！'), L('kiki', 'normal', 'では、私は紅茶をいれまつね♪'), L('atsu', 'surprise', '俺は……席を取っておくよ')] }],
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
  const open = async (size, on = true) => {
    const [width, height] = SIZES[size], ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: argv.includes('--2x') ? 2 : 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); page.errs = []; page.on('pageerror', e => page.errs.push(String(e.message || e).slice(0, 160)));
    if (SAFE[size] && !await setSafeArea(ctx, page, SAFE[size])) throw new Error('切り欠きを効かせられない');
    await page.clock.setFixedTime(at(15));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = ['assistant_life_friend']; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); window.__mhKeepRoomFold = true; });
    for (const s of [quietBootSeed(), updateNoticeSeed(), oneTimeNoticeSeed()]) await page.addInitScript(s);
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: 40 });
    await page.addInitScript((v) => { const t = setInterval(() => { try { if (typeof RELEASE_FLAGS !== 'undefined') { RELEASE_FLAGS.assistantLifeNowHouse = true; RELEASE_FLAGS.assistantLifeNowTalk = v; clearInterval(t); } } catch {} }, 2); }, on);
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    await toHome(page); await waitFaces(page); await finishTalk(page);
    await page.locator('[data-home-assistant-life]').first().click({ timeout: 20000 });
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    if (size === 'turn') { await page.evaluate(() => RHYTHM_VIEW_ROTATION.set(90)); await page.waitForTimeout(900); }
    return page;
  };
  const shot = (page, size, name) => (SHOTS ? page.screenshot({ path: path.join(SHOTS, `${size}-${name}.png`) }) : null);
  const click = (page, sel) => page.evaluate((s) => { const b = document.querySelector(s); if (!b) throw new Error(`無い: ${s}`); b.click(); }, sel);
  // 組を置いて主ボタンで見る。会話は、中身の決まった物に差し替える(上がる点・記録は本物のまま)
  const start = async (page, group, talk, solo = null, quarrel = false) => {
    page.sec = (page.sec || 0) + 5; await page.clock.setFixedTime(new Date(at(15).getTime() + page.sec * 1000)); // 止める合図は時刻で見分けるので、少しずつ進める
    await page.evaluate(({ g, solo }) => { document.documentElement.setAttribute('data-mh-tod', 'day'); const l = ASSISTANT_LIFE_STORE.state.life, p = ASSISTANT_LIFE_STORE.state.play; ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: g ? [g] : [], solo: solo || {}, watched: [] }, play: { ...p, counts: {} } });
      ASSISTANT_PEER_STORE.set({ quarrel: { pending: null, done: [] } }); // HOME を通る間のくじで、別の2人が言い合い中の事がある。1組でも言い合い中だと次の言い合いは起きないので、空からそろえる
    }, { g: group, solo });
    await page.waitForTimeout(250);
    // 選ばれる会話はくじ。言い合いに当たると写真を出さずに戻るので、くじの目を決めて、言い合いにする・しないを分ける
    await page.evaluate((v) => { window.__rand = window.__rand || Math.random; Math.random = () => v; }, quarrel ? 0 : 0.99); await click(page, '[data-alu-go]'); await page.locator('[data-assistant-life-scene]').waitFor({ timeout: 15000 });
    const kind = await page.evaluate(() => { Math.random = window.__rand; const el = document.querySelector('[data-assistant-life-scene]'); let f = el[Object.keys(el).find(k => k.startsWith('__reactFiber'))]; while (f && !(f.memoizedProps && f.memoizedProps.scene)) f = f.return; return f ? f.memoizedProps.scene.kind : ''; });
    if ((kind === 'quarrel') !== quarrel) throw new Error(`くじの目を決めたのに、会話の種類が合わない: ${kind}`);
    if (talk) await page.evaluate((t) => { const el = document.querySelector('[data-assistant-life-scene]'); let f = el[Object.keys(el).find(k => k.startsWith('__reactFiber'))]; while (f && !(f.memoizedProps && f.memoizedProps.metIds && f.memoizedProps.onReplay)) f = f.return; f.memoizedProps.onReplay(t); }, talk);
    await page.locator(talk ? `[data-assistant-peer-talk="${talk.id}"]` : '[data-assistant-peer-talk]').waitFor({ timeout: 15000 }); await settle(page);
  };
  const settle = async (page) => { await page.waitForFunction(() => { const v = [...document.querySelectorAll('[data-assistant-life-scene] img')]; return v.length && v.every(i => i.complete && i.src); }, null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(SHOTS ? 500 : 200); };
  const measure = () => {
    const turned = RHYTHM_VIEW_ROTATION.active(), R = (e) => (turned ? RHYTHM_VIEW_ROTATION.rectOf(e) : e.getBoundingClientRect()), VW = turned ? innerHeight : innerWidth, VH = turned ? innerWidth : innerHeight, bad = [];
    const root = document.querySelector('[data-assistant-life-scene]'), hide = [...root.querySelectorAll('.lft-bar,.lft-bub,.lft-corner,.lft-panel,.lfn-title,[data-alu-top]')].map(R);
    for (const b of root.querySelectorAll('button')) { const r = R(b), q = b.getBoundingClientRect(), t = b.innerText.replace(/\s+/g, ' ');
      if (r.left < -1 || r.right > VW + 1 || r.top < -1 || r.bottom > VH + 1) bad.push(`見えない: ${t}`); if (r.height < 43.5 || r.width < 43.5) bad.push(`小さい: ${t}`);
      const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (hit !== b && !b.contains(hit) && !b.disabled) bad.push(`隠れている: ${t}`); }
    for (const e of root.querySelectorAll('.lft-words,.lft-words *,.lfn-panel *,.lft-photo .cap *')) { if (e.getAttribute('aria-hidden') || e.closest('[aria-hidden]')) continue;
      if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline') bad.push(`はみ出す: ${e.textContent.slice(0, 12)}`);
      if (!e.childElementCount && e.textContent.trim() && parseFloat(getComputedStyle(e).fontSize) < 11) bad.push(`字が小さい: ${e.textContent.slice(0, 12)}`); }
    // 顔(頭のてっぺんから顎。横は顔の真ん中の左右)が、札にも画面の端にも隠れない
    const faces = [...root.querySelectorAll('[data-lft-who]')].map(w => { const s = [...w.children].find(x => x.style.visibility !== 'hidden'), r = R(s), it = lfnTalkItem(w.dataset.lftWho, false), v = w.dataset.lftE === 'happy' ? null : it.of(w.dataset.lftE), F = +w.dataset.lftFace;
      if (!s.querySelector('img') || !s.querySelector('img').src) bad.push(`絵が出ていない: ${w.dataset.lftWho}`);
      const chin = r.top + (v && v.h ? v.chin : it.full ? it.full.chin : 0.8) * r.height, x = r.left + (v && v.h ? v.x : it.full ? it.full.x : 0.5) * r.width;
      return { id: w.dataset.lftWho, e: w.dataset.lftE, F, x: Math.round(x), chin: Math.round(chin), quiet: w.classList.contains('quiet') }; });
    for (const f of faces) { const b = { l: f.x - f.F, r: f.x + f.F, t: f.chin - f.F * 2, b: f.chin }; if (b.l < 0 || b.r > VW) bad.push(`顔が画面の外: ${f.id}`); if (hide.some(h => h.left < b.r && h.right > b.l && h.top < b.b && h.bottom > b.t)) bad.push(`顔が札に隠れる: ${f.id}`); }
    const words = root.querySelector('.lft-words'), line = root.querySelector('[data-assistant-peer-line]');
    return { bad: [...new Set(bad)], faces, high: words ? Math.round(R(words).height) : 0, side: !!root.querySelector('[data-lft-side]'), said: line ? line.innerText : '' };
  };
  const run = async (size) => {
    const page = await open(size);
    for (const [name, group, talk] of TALKS) {
      await start(page, group, talk); const steps = []; let n = 0;
      for (;;) {
        await settle(page); const m = await page.evaluate(measure); steps.push(m); await shot(page, size, `${name}-${++n}`);
        const s = await page.evaluate(() => { const c = document.querySelector('[data-assistant-peer-choice="0"]'), b = document.querySelector('[data-lft-next]'), t = c || b; const last = b && b.innerText.trim(); if (t) t.click(); return c ? 'choice' : last; });
        if (s !== 'choice' && s !== 'つづき') break; if (n > 12) break; await page.waitForTimeout(80);
      }
      const bad = [...new Set(steps.flatMap(s => s.bad))], people = steps[0].faces.length, want = group.ids.length, moved = steps.some(s => s.faces.some((f, i) => Math.abs(f.x - steps[0].faces[i].x) > 1 || Math.abs(f.chin - steps[0].faces[i].chin) > 1));
      check(`① ${size} ${name}: ${want}人・顔も字も切れない・顔の位置が動かない`, !bad.length && people === want && !moved, [...bad, `${people}人`, moved ? '顔が動く' : '', `顔 ${steps[0].faces.map(f => f.F).join('・')}`, steps[0].side ? '横の吹き出し' : ''].filter(Boolean).join(' / '));
      const plain = steps.filter(s => !s.side).map(s => s.high); if (name !== 'choice' && plain.length) check(`① ${size} ${name}: 台詞が進んでも札の高さが変わらない`, new Set(plain).size === 1, plain.join('・'));
      await page.locator('[data-lft-after]').waitFor({ timeout: 8000 }); await settle(page); const a = await page.evaluate(measure), t = await page.evaluate(() => { const f = document.querySelector('.lft-photo .in').getBoundingClientRect(), who = [...document.querySelectorAll('.lft-photo .who')].map(w => w.getBoundingClientRect()); return { text: document.querySelector('[data-lft-after]').innerText.replace(/\s+/g, ' '), who: who.length, cut: who.some(r => r.top < f.top || r.bottom > f.bottom + 2 || r.left < f.left - 2 || r.right > f.right + 2) }; });
      await shot(page, size, `${name}-after`); check(`③ ${size} ${name}: 写真に${want}人・上がった友情と残り・家へ戻る`, !a.bad.length && t.who === want && !t.cut && /友情 \+\d/.test(t.text) && /あと \d|増えました/.test(t.text) && /家へ/.test(t.text) && (want < 3 ? /2人の写真/ : /と.+の写真/).test(t.text), [...a.bad, `${t.who}人`, t.cut ? '写真で切れる' : '', t.text].join(' / '));
      await click(page, '[data-lft-home]'); await page.locator('[data-assistant-life-scene]').waitFor({ state: 'detached', timeout: 8000 }); check(`③ ${size} ${name}: 戻ったら家で、結果の窓を重ねて出さない`, await page.evaluate(() => !!document.querySelector('[data-lfn="now"]') && !document.querySelector('[data-alu-sheet],[data-alu-result-gains]')));
    }
    // 1人と話す・寝ている1人
    for (const [name, solo] of [['solo', { kyuko: { doing: 'read', place: 'library' } }], ['solo-sleep', { kiki: { doing: 'sleep', place: 'home' } }]]) {
      await start(page, null, null, solo); const m = await page.evaluate(measure); await shot(page, size, `${name}-1`); check(`① ${size} ${name}: 1人・顔も字も切れない`, !m.bad.length && m.faces.length === 1, [...m.bad, m.said].join(' / '));
      await click(page, '[data-assistant-life-scene-back]'); await page.locator('[data-lft-after]').waitFor({ timeout: 8000 }); await settle(page); const t = await page.evaluate(() => document.querySelector('[data-lft-after]').innerText.replace(/\s+/g, ' ')), a = await page.evaluate(measure); await shot(page, size, `${name}-after`);
      check(`④ ${size} ${name}: 途中で「戻る」を押しても、上がった分が写真で見える`, !a.bad.length && /仲良し度 (\+\d|Lv\d)/.test(t), [...a.bad, t].join(' / ')); await click(page, '[data-lft-home]'); await page.locator('[data-assistant-life-scene]').waitFor({ state: 'detached', timeout: 8000 });
      if (name === 'solo') { // 話した後の部屋。仲良し度が上がるのは「おしゃべりする」だけなので、「仲良し度+」はそちらにだけ付ける(r1226-195)
        await page.locator('[data-assistant-life-room-follow-chat]').waitFor({ timeout: 8000 }); await page.waitForTimeout(400); await shot(page, size, 'solo-room');
        const r = await page.evaluate(() => { const act = document.querySelector('[data-assistant-life-room-act="invite"]'), chat = document.querySelector('[data-assistant-life-room-follow-chat]'), b = chat.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(chat); const q = [...g.getClientRects()];
          return { act: act.innerText.replace(/\s+/g, ' ').trim(), chat: chat.innerText.replace(/\s+/g, ' ').trim(), cut: q.some(x => x.left < b.left - 1 || x.right > b.right + 1 || x.top < b.top - 1 || x.bottom > b.bottom + 1), lines: new Set(q.map(x => Math.round((x.top + x.bottom) / 12))).size }; });
        check(`⑥ ${size} 話した後の部屋: 「仲良し度+」は「おしゃべりする」にだけ付く・字が切れない`, r.act === 'きゅうこと話す' && r.chat === 'おしゃべりする 仲良し度+' && !r.cut, JSON.stringify(r));
      }
      await page.evaluate(() => { const b = document.querySelector('[data-assistant-life-room-close],[data-alu-frame] [data-alu-back]'); if (b && !document.querySelector('[data-lfn="now"]')) b.click(); }); await page.waitForTimeout(300);
    }
    check(`${size} ページのエラーなし`, !page.errs.length, page.errs.join(' / ')); await page.context().close();
  };
  const jobs = (argv.includes('--only-extra') ? '' : opt('--sizes', 'tate,notch,small,yoko,semi,tiny')).split(',').filter(Boolean).map(s => () => run(s));
  if (!argv.includes('--sizes')) jobs.push(async () => { // 前の場面との大きさ比べ・写真が増えた回・言い合い・見返し
    const old = await open('tate', false); await start(old, PAIR, null); await old.waitForTimeout(500);
    const was = await old.evaluate(() => ({ F: Math.max(...[...document.querySelectorAll('[data-assistant-life-scene-face]')].map(e => +e.dataset.assistantLifeSceneFace)), lft: !!document.querySelector('[data-lft],.lft-view') })); check('⑤ 印が切なら、前の場面のまま', !was.lft && was.F > 0, JSON.stringify(was)); await old.context().close();
    const cross = await open('tate'); await start(cross, PAIR, null, null, true); await cross.evaluate(() => { window.__after = 0; new MutationObserver(() => { if (document.querySelector('[data-lft-after]')) window.__after = 1; }).observe(document.body, { childList: true, subtree: true }); });
    const end = await cross.evaluate(async () => { let last = ''; for (let i = 0; i < 20; i++) { const b = document.querySelector('[data-lft-next]'); if (!b) break; last = b.innerText.trim(); b.click(); await new Promise(z => setTimeout(z, 200)); } return last; }); await cross.locator('[data-assistant-life-scene]').waitFor({ state: 'detached', timeout: 8000 });
    check('④ 言い合いは、写真を出さずに家へ戻る(最後のボタンも「家へ戻る」)', end === '家へ戻る' && await cross.evaluate(() => !window.__after && !!document.querySelector('[data-lfn="now"]')), end); await cross.context().close();
    const page = await open('tate'); await start(page, PAIR, TALKS[0][2]); const now = await page.evaluate(measure); check('② 縦390: 2人の顔が、前の場面より小さくない', Math.min(...now.faces.map(f => f.F)) >= was.F, `前 ${was.F}px → ${now.faces.map(f => f.F).join('・')}px`);
    await click(page, '[data-assistant-life-scene-back]'); await page.locator('[data-lft-after]').waitFor(); await click(page, '[data-lft-home]'); await page.locator('[data-assistant-life-scene]').waitFor({ state: 'detached' });
    await page.evaluate(() => { const s = ASSISTANT_PEER_STORE.state, k = assistantPeerPairKey('mua', 'kiki'), lv = assistantPeerBondLevel(assistantPeerPoints(s, 'mua', 'kiki')), next = ASSISTANT_PEER_PHOTOS.find(p => p.lv > lv), min = ASSISTANT_PEER_BOND_LEVELS.find(x => x.level === next.lv).min; ASSISTANT_PEER_STORE.set({ bond: { ...s.bond, [k]: typeof s.bond[k] === 'number' ? min - 1 : { ...s.bond[k], points: min - 1 } } }); });
    await start(page, PAIR, TALKS[0][2]); await click(page, '[data-assistant-life-scene-back]'); await page.locator('[data-lft-after]').waitFor(); await settle(page); await shot(page, 'tate', 'unlock'); const u = await page.evaluate(() => document.querySelector('[data-lft-after]').innerText.replace(/\s+/g, ' '));
    check('③ 写真が増えた回は「写真を開く」', /増えました/.test(u) && /写真を開く/.test(u), u); await click(page, '[data-lft-open]').catch(() => {}); check('③ 押すと、その2人のアルバムが開く', await page.locator('[data-assistant-peer-album]').first().waitFor({ timeout: 5000 }).then(() => true, () => false));
    check('ページのエラーなし', !page.errs.length, page.errs.join(' / ')); await page.context().close();
  });
  try { const q = [...jobs], one = async () => { while (q.length) await q.shift()().catch(async (e) => { check('最後まで動く', false, `${String(e.message).split('\n')[0]} ${(String(e.stack).match(/life-now-talk-check\.js:\d+/) || [''])[0]}`); if (SHOTS) for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: path.join(SHOTS, `stop-${Date.now()}.png`) }).catch(() => {}); }); }; await Promise.all([one(), one(), one()]); }
  finally { await browser.close(); server.close(); }
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
