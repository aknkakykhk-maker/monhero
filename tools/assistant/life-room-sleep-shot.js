// 部屋で寝ている姿(ベッドの一枚絵)の全員×着替えの止め絵(r1205-009 社長「寝るときのみゅあのサイズ感がわるい」「みんな平気か確認して」)
//   node tools/assistant/life-room-sleep-shot.js [出力先.png]
//   SHOT_W=390(既定)。SHOT_IDS=mua,kiki で助手を絞る。SHOT_ROUNDS=1 でふだんの服だけ。SHOT_ROWS=1 で各子の絵の名前も出す
//   助手ごとに、ふだんの服と、出ている着替え(released の服)をひとつずつ着せ、深夜に部屋でひとりで寝ている様子にしてベッドのあたりを撮り、並べて1枚にする
require('../boot/first-tap');
const http = require('http'), path = require('path'), fs = require('fs');
const root = path.resolve(__dirname, '..', '..'), PORT = 9273;
const W = Number(process.env.SHOT_W) || 390;
const IDS = (process.env.SHOT_IDS || 'mua,kiki,momosuke,dra,atsu,kyuko,sorashido,erubin').split(',').filter(Boolean);
const out = path.resolve(process.argv[2] || path.join(root, `docs/progress/assistant-room/room-sleep-all-w${W}.png`));
(async () => {
  const { chromium } = require('playwright');
  const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
  const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk, openRooms } = require(path.resolve(__dirname, 'life-browser-shared'));
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  // 着替えは保存のキー(mh_assistant_costume_owned_v1・mh_assistant_costume_worn_v1)を入れて開き直す(画面が描くたびに今の服を入れ直すので、外からは替えられない)
  const open = async (worn) => {
    const page = await browser.newPage({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2 });
    page.on('pageerror', e => console.log('pageerror:', e.message));
    const night = new Date(); night.setUTCHours(14, 30, 0, 0); // 日本時間の23時半
    await page.clock.setFixedTime(night);
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; window.__mhKeepRoomFold = true; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(oneTimeNoticeSeed());
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: null });
    await page.addInitScript((w) => { localStorage.setItem('mh_assistant_costume_owned_v1', JSON.stringify(Object.values(w))); localStorage.setItem('mh_assistant_costume_worn_v1', JSON.stringify(w)); }, worn);
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page); await waitFaces(page); await finishTalk(page);
    return page;
  };
  let page = await open({});
  const outfits = await page.evaluate((ids) => Object.fromEntries(ids.map(id => [id, releasedAssistantCostumes().filter(c => c.assistantId === id).map(c => c.id)])), IDS);
  const rounds = Math.min(Number(process.env.SHOT_ROUNDS) || 99, Math.max(...IDS.map(id => outfits[id].length)) + 1); // SHOT_ROUNDS=1 でふだんの服だけ
  const shots = [];
  for (let r = 0; r < rounds; r++) {
    const worn = r ? Object.fromEntries(IDS.filter(id => outfits[id][r - 1]).map(id => [id, outfits[id][r - 1]])) : {};
    if (r) { await page.close(); page = await open(worn); }
    await page.evaluate(() => { const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: [], solo: Object.fromEntries(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'].map(id => [id, { doing: 'sleep', place: 'home' }])), watched: [] } }); });
    await page.waitForTimeout(800); await finishTalk(page);
    await page.locator('[data-home-assistant-life]').click({ timeout: 20000 });
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(1500);
    await openRooms(page);
    for (const id of (r ? Object.keys(worn) : IDS)) {
      const p = { id, cid: worn[id] || '' };
      await page.locator(`[data-assistant-life-room="${id}"]`).first().click({ timeout: 4000 }).catch(() => console.log(`${id}: 部屋が押せない`));
      await page.waitForTimeout(1800);
      const bed = page.locator('[data-assistant-life-roomview-sleeper="' + id + '"]').first();
      await bed.evaluate(img => img.decode());
      const pb = await bed.boundingBox();
      if (process.env.SHOT_ROWS) console.log(id, p.cid || '(ふだん)', await bed.getAttribute('src'));
      const y = Math.max(0, pb.y + pb.height - 240);
      shots.push({ ...p, png: await page.screenshot({ clip: { x: 0, y, width: W, height: 240 } }) });
      if (process.env.SHOT_RAW) { fs.mkdirSync(process.env.SHOT_RAW, { recursive: true }); fs.writeFileSync(path.join(process.env.SHOT_RAW, `${id}-${p.cid || 'base'}.png`), shots[shots.length - 1].png); } // 1枚ずつ大きく見る
      await page.locator('[data-assistant-life-roomview-close]').first().click({ timeout: 3000 }).catch(() => page.mouse.click(20, 60));
      await page.waitForTimeout(600);
    }
  }
  await page.close();
  const sheet = await browser.newPage({ viewport: { width: 1800, height: 900 }, deviceScaleFactor: 1 });
  const cw = 340;
  const cell = (s) => `<div><div style="color:#cbd5e1;font:bold 15px sans-serif;margin-bottom:4px">${s.id}${s.cid ? ` / ${s.cid}` : ' / ふだん'}</div><img src="data:image/png;base64,${s.png.toString('base64')}" style="width:${cw}px;display:block;border-radius:6px"></div>`;
  await sheet.setContent(`<body style="margin:0;background:#111"><div id="all" style="display:inline-block;padding:14px"><div style="color:#fff;font:bold 18px sans-serif;margin-bottom:10px">部屋で寝ている姿(深夜)・iPhone 縦 幅 ${W}px</div><div style="display:grid;grid-template-columns:repeat(4,${cw}px);gap:12px">${shots.map(cell).join('')}</div></div></body>`);
  await sheet.waitForTimeout(500);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sheet.locator('#all').screenshot({ path: out });
  await browser.close(); server.close();
  console.log('書き出し:', path.relative(root, out), `(${shots.length}枚)`);
})().catch(e => { console.error(e); process.exit(1); });
