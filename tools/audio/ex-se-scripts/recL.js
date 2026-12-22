// 部屋に入った画面(起きているとき)の8人並べの止め絵(r1115-018 社長「全身画が左右で切れないように」)
//   node tools/assistant/life-room-awake-shot.js [出力先.png]
//   SHOT_W=390(既定)/320 で画面の幅を変える。SHOT_IDS=mua,kiki で撮る助手を絞る
//   SHOT_H=844(既定)/568 で画面の高さ。SHOT_FULL=1 で画面を下まで撮る(既定は上の 560px)。SHOT_MODE=alone(既定)/pair(2人で部屋)/away(留守)/sleep(寝ている) で場面を変える(見た目の決まりの手本・2026-12-05 r1205-028)
//   SHOT_TEAM=6 … どの助手にもマスモンを6体持たせる(床の列が2段になる)
//   SHOT_REV=<コミット> … ゲームの画面だけその版から配る(直す前を撮る。tools/browser/serve-rev.js)
//   8人とも家で起きている(idle)様子にして、それぞれの大きな部屋の上の部分を撮り、4人×2段の1枚に並べる
const OUTD = '/tmp/claude-0/s/714829606722/scratchpad/lifev'; const http = require('http'), path = require('path'), fs = require('fs');
const root = '/home/user/monhero', PORT = 9279;
const W = Number(process.env.SHOT_W) || 390, VH = Number(process.env.SHOT_H) || 844, FULL = process.env.SHOT_FULL === '1', MODE = process.env.SHOT_MODE || 'alone';
const serveRev = require('/home/user/monhero/tools/browser/serve-rev'), FROM_REV = serveRev.make(root);
const IDS = (process.env.SHOT_IDS || 'mua,kiki,momosuke,dra,atsu,kyuko,sorashido,erubin').split(',').filter(Boolean);
const out = path.resolve(process.argv[2] || path.join(root, `docs/progress/assistant-room/room-awake-8-w${W}.png`));
(async () => {
  const { chromium } = require('playwright');
  const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require('/home/user/monhero/tools/boot/quiet-boot-seed');
  const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk } = require('/home/user/monhero/tools/assistant/life-browser-shared');
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    const type = MIME[path.extname(file).toLowerCase()] || 'application/octet-stream';
    if (serveRev.serve(FROM_REV, root, file, res, type)) return;
    res.writeHead(200, { 'Content-Type': type }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, recordVideo: { dir: OUTD, size: { width: 390, height: 844 } } }); const page = await ctx.newPage(); const T0 = Date.now();
  page.on('pageerror', e => console.log('pageerror:', e.message));
  // SHOT_UI=v2 … 新しいUI(型に載せた部屋)で撮る。「もっと見る」は畳んだまま
  await page.addInitScript((v2) => { window.__mhSupabaseStubbed = true; if (v2) { localStorage.setItem('mh_assistant_life_ui_v2', 'true'); window.__mhKeepRoomFold = true; } }, process.env.SHOT_UI === 'v2');
  await page.addInitScript(() => { localStorage.setItem('mh_home_refresh_preview_proto', '1'); });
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
  await page.evaluate(() => { window.__log = []; const p = SeKit.play; SeKit.play = (n, o = {}) => { __log.push([Date.now() + (o.at || 0), n]); return p(n, o); }; });
  const mark = (t) => page.evaluate((x) => __log.push([Date.now(), '#' + x]), t);
  const life = (sleep) => page.evaluate((sl) => { const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: [], solo: { ...l.solo, mua: { doing: sl ? 'sleep' : 'idle', place: 'home' }, kiki: { doing: 'sleep', place: 'home' } }, watched: [] } }); }, sleep);
  await page.waitForTimeout(1200); await mark('door'); await page.locator('[data-home-assistant-life]').click({ timeout: 20000 }); await page.waitForTimeout(3500);
  const open = async (id) => { await page.locator(`[data-assistant-life-room="${id}"]`).first().click({ timeout: 5000 }).catch(() => console.log(id, '部屋が押せない')); await page.waitForTimeout(2500); };
  await mark('room'); await open('mua'); await mark('poke'); await page.locator('[data-assistant-life-roomview-person]').first().click({ timeout: 4000, force: true }).catch((e) => console.log('助手が押せない')); await page.waitForTimeout(2600);
  console.log(await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 14)).join(' | ').slice(0, 900)));
  await page.screenshot({ path: OUTD + '/room.png' });
  await page.locator('[data-assistant-life-roomview-close]').first().click({ timeout: 3000 }).catch(() => console.log('閉じられない')); await page.waitForTimeout(1000);
  await mark('sleep'); await open('kiki'); await page.waitForTimeout(1500); await page.screenshot({ path: OUTD + '/sleep.png' });
  const log = await page.evaluate(() => __log); const v = page.video(); await ctx.close(); const vp = await v.path(); fs.renameSync(vp, OUTD + '/life.webm'); fs.writeFileSync(OUTD + '/life.json', JSON.stringify({ T0, log })); console.log(log.map((x) => (x[0] - T0) + ' ' + x[1]).join(' / ')); await browser.close(); server.close(); return;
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
