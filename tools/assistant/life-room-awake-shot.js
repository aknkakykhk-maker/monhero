// 部屋に入った画面(起きているとき)の8人並べの止め絵(r1115-018 社長「全身画が左右で切れないように」)
//   node tools/assistant/life-room-awake-shot.js [出力先.png]
//   SHOT_W=390(既定)/320 で画面の幅を変える。SHOT_IDS=mua,kiki で撮る助手を絞る
//   SHOT_H=844(既定)/568 で画面の高さ。SHOT_FULL=1 で画面を下まで撮る(既定は上の 560px)。SHOT_MODE=alone(既定)/pair(2人で部屋)/away(留守)/sleep(寝ている) で場面を変える(見た目の決まりの手本・2026-12-05 r1205-028)
//   SHOT_TEAM=6 … どの助手にもマスモンを6体持たせる(床の列が2段になる)
//   SHOT_REV=<コミット> … ゲームの画面だけその版から配る(直す前を撮る。tools/browser/serve-rev.js)
//   8人とも家で起きている(idle)様子にして、それぞれの大きな部屋の上の部分を撮り、4人×2段の1枚に並べる
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = 9271;
const W = Number(process.env.SHOT_W) || 390, VH = Number(process.env.SHOT_H) || 844, FULL = process.env.SHOT_FULL === '1', MODE = process.env.SHOT_MODE || 'alone';
const serveRev = require('../browser/serve-rev'), FROM_REV = serveRev.make(root);
const IDS = (process.env.SHOT_IDS || 'mua,kiki,momosuke,dra,atsu,kyuko,sorashido,erubin').split(',').filter(Boolean);
const out = path.resolve(process.argv[2] || path.join(root, `docs/progress/assistant-room/room-awake-8-w${W}.png`));
(async () => {
  const { chromium } = require('playwright');
  const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
  const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk } = require(path.resolve(__dirname, 'life-browser-shared'));
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    if (serveRev.serve(FROM_REV, root, file, res, type)) return;
    res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  const page = await browser.newPage({ viewport: { width: W, height: VH }, deviceScaleFactor: 2 });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  // SHOT_UI=v2 … 新しいUI(型に載せた部屋)で撮る。「もっと見る」は畳んだまま
  await page.addInitScript((v2) => { window.__mhSupabaseStubbed = true; if (v2) { localStorage.setItem('mh_assistant_life_ui_v2', 'true'); window.__mhKeepRoomFold = true; } }, process.env.SHOT_UI === 'v2');
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(oneTimeNoticeSeed());
  await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: null });
  await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await toHome(page); await waitFaces(page); await finishTalk(page);
  await page.evaluate((mode) => { const l = ASSISTANT_LIFE_STORE.state.life; const all = ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'];
    const pairs = [['mua', 'kiki'], ['momosuke', 'dra'], ['atsu', 'kyuko'], ['sorashido', 'erubin']];
    const life = mode === 'pair' ? { groups: pairs.map(ids => ({ ids, doing: 'snack', place: 'home' })), solo: {} }
      : mode === 'away' ? { groups: pairs.map((ids, i) => ({ ids, doing: i % 2 ? 'cards' : 'snack', place: i % 2 ? 'cardroom' : 'cafe' })), solo: {} }
      : { groups: [], solo: Object.fromEntries(all.map(id => [id, { doing: mode === 'sleep' ? 'sleep' : 'idle', place: 'home' }])) };
    ASSISTANT_LIFE_STORE.set({ life: { ...l, ...life, watched: [] } }); }, MODE);
  await page.waitForTimeout(800); await finishTalk(page);
  await page.locator('[data-home-assistant-life]').click({ timeout: 20000 });
  await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(1500);
  // SHOT_TEAM=N … どの助手にもマスモンを N 体(3〜6)持たせて、床の列が並んだ所を撮る(r1205 寝ている部屋の崩れ)
  const TEAM = Number(process.env.SHOT_TEAM) || 0;
  if (TEAM >= 3) console.log(await page.evaluate((n) => { const mons = Object.keys(ALL_PLAYER_MONSTERS).slice(0, n).map((k, i) => ({ monster: k, nick: ALL_PLAYER_MONSTERS[k].name || k, slot: i + 1, lv: 5, colors: [] }));
    const made = {}, welcomed = {}; ['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'].forEach(id => { made[id] = mons; welcomed[id] = Object.fromEntries(mons.map(m => [m.monster, true])); }); ASSISTANT_MASMON_STORE.set({ ...ASSISTANT_MASMON_STORE.state, made, welcomed, draw: null }); return assistantLifeMasmonTeamOf('atsu').length; }, Math.min(6, TEAM)));
  if (TEAM >= 3) await page.waitForTimeout(800);
  const shots = {};
  for (const id of IDS) {
    await page.locator(`[data-assistant-life-room="${id}"]`).first().click({ timeout: 4000 }).catch(() => console.log(`${id}: 部屋が押せない`));
    await page.waitForTimeout(1500);
    // SHOT_MORE=1 … 「もっと見る」を開き、開いた一覧が見える所まで送って撮る
    if (process.env.SHOT_MORE === '1') { await page.locator('[data-assistant-life-room-more]').first().click({ timeout: 3000 }).catch(() => console.log(`${id}: もっと見るが押せない`)); await page.waitForTimeout(500); await page.evaluate(() => { const m = document.querySelector('[data-assistant-life-typed-room] [data-alu-main]'), b = document.querySelector('[data-assistant-life-room-acts]'); if (m && b) m.scrollTop += b.getBoundingClientRect().top - m.getBoundingClientRect().top - 8; }); await page.waitForTimeout(300); }
    // 主役の大きさ(見た目の決まり §0b-9: 画面の高さの 1/3 以上)。顔の長さ F から、見せている範囲(頭の上の余白 0.55 + 体 1.8 + 下へ広げた 0.6 = 顔の長さ U の 2.95 個ぶん・U = F × 2.63)を出す
    if (process.env.SHOT_MEASURE === '1') { const fs2 = await page.locator('[data-assistant-life-roomview-person]').evaluateAll(els => els.map(e => Number(e.getAttribute('data-assistant-life-roomview-face')) || 0)); const sc = await page.locator('[data-assistant-life-roomview]').first().boundingBox().catch(() => null); console.log(`${id}: 顔の長さ ${fs2.join('・')}px → 助手の見えている高さ ${fs2.map(f => Math.round(f * 2.63 * 2.95)).join('・')}px(画面 ${VH}px の ${fs2.map(f => Math.round(f * 2.63 * 2.95 / VH * 100)).join('・')}%)・場面の絵の高さ ${sc ? Math.round(sc.height) : '?'}px(${sc ? Math.round(sc.height / VH * 100) : '?'}%)`); }
    if (TEAM) console.log(id, 'マスモン', await page.locator('[data-assistant-life-roomview-masmon]').count());
    shots[id] = await page.screenshot({ clip: { x: 0, y: 0, width: W, height: FULL ? VH : 560 } });
    await page.locator('[data-assistant-life-roomview-close]').first().click({ timeout: 3000 }).catch(() => page.mouse.click(20, 60));
    await page.waitForTimeout(600);
  }
  await page.close();
  const sheet = await browser.newPage({ viewport: { width: 1800, height: 900 }, deviceScaleFactor: 1 });
  const cw = Number(process.env.SHOT_CW) || 300;
  const cell = (id) => `<div><div style="color:#cbd5e1;font:bold 15px sans-serif;margin-bottom:4px">${id}</div><img src="data:image/png;base64,${shots[id].toString('base64')}" style="width:${cw}px;display:block;border-radius:6px"></div>`;
  await sheet.setContent(`<body style="margin:0;background:#111"><div id="all" style="display:inline-block;padding:14px"><div style="color:#fff;font:bold 18px sans-serif;margin-bottom:10px">部屋に入った画面(${MODE === 'pair' ? '2人' : MODE === 'away' ? '留守' : MODE === 'sleep' ? '寝ている' : '起きているとき'})・${W}×${VH}</div><div style="display:grid;grid-template-columns:repeat(4,${cw}px);gap:14px">${IDS.map(cell).join('')}</div></div></body>`);
  await sheet.waitForTimeout(500);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sheet.locator('#all').screenshot({ path: out });
  await browser.close(); server.close();
  console.log('書き出し:', path.relative(root, out));
})().catch(e => { console.error(e); process.exit(1); });
