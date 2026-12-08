// 助手ライフ「きずな」の関係図で、線の上の Lv の札が、名前・顔・ほかの札に重ならないことを見る(2026-11-14 社長・窓口 r1114-091)
//   2026-12-05 r1205-028 から型の関係図(札なし・線の色と太さで Lv)。線が全部あり、顔と名前が重ならず図に収まることを見る
//   node tools/assistant/life-friendship-shots.js <出力フォルダ>   → <出力>/<390|320>-<名前>.jpg
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', '..'), PORT = 9283;
const SHOTS = true;
const OUTDIR = process.argv[2] || '/tmp/fb-shots';
const shotDir = OUTDIR;


(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
  const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk } = require(path.resolve(__dirname, 'life-browser-shared'));
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise(r => server.listen(PORT, r));
  if (SHOTS) fs.mkdirSync(shotDir, { recursive: true });
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  const errors = [];
  const storyIds = STORY_IDS;
  const open = async (v, flag) => {
    const page = await browser.newPage({ viewport: { width: v.w, height: v.h }, deviceScaleFactor: SHOTS ? 2 : 1 });
    page.on('pageerror', e => errors.push(`${v.name}: ${e.message}`));
    await page.addInitScript(() => {
      window.__mhSupabaseStubbed = true;
      localStorage.setItem('mh_assistant_life_ui_v2', 'true');
      if (localStorage.getItem('mh_breeder_name') === null) {
        // きき: 仲良し度 Lv8 ぐらい・好み(お茶=好き・おにぎり=苦手・観葉植物=好き)が分かっている。NEW を見るため、控えは 0
        localStorage.setItem('mh_assistant_bond_kiki_v1', JSON.stringify({ points: 2400 }));
        localStorage.setItem('mh_assistant_bond_rewards_v2', JSON.stringify({ kiki: [2, 3, 4, 5, 6, 7, 8] }));
        localStorage.setItem('mh_assistant_life_likes_v1', JSON.stringify({ known: { kiki: { tea: 'gift', flower: 'gift', onigiri: 'gift', plant: 'gift' } }, told: [] }));
        localStorage.setItem('mh_assistant_life_profile_seen_v1', JSON.stringify({ kiki: { n: 0 } }));
      }
    });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(oneTimeNoticeSeed());
    // 線の上の Lv の札は新UIの関係図だけに出る(56-assistant-peer.jsx の v2)。共通の下ごしらえは旧UIで開くので、新UIを選んだ人にする
    await page.addInitScript(() => { localStorage.setItem('mh_assistant_life_ui_v2', 'true'); localStorage.setItem('mh_assistant_life_ui_v2_default_v1', 'true'); });
    await page.addInitScript(seed, { storyIds, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: null });
    await page.addInitScript(() => { localStorage.setItem('mh_assistant_peer_bond_v1', JSON.stringify({ 'kiki-mua': 900, 'dra-mua': 800, 'atsu-kiki': 450, 'momosuke-mua': 2000, 'dra-kiki': 700, 'dra-momosuke': 300, 'atsu-sorashido': 300, 'erubin-kyuko': 130, 'kiki-kyuko': 200, 'kyuko-sorashido': 260, 'erubin-sorashido': 1000, 'atsu-kyuko': 130, 'kyuko-momosuke': 460, 'atsu-erubin': 1500, 'dra-sorashido': 300 })); });
    await page.addInitScript((f) => { const t = setInterval(() => { try { if (typeof RELEASE_FLAGS !== 'undefined') { RELEASE_FLAGS.assistantLifeProfile = f; clearInterval(t); } } catch {} }, 2); }, flag);
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await toHome(page); await waitFaces(page); await finishTalk(page);
    await page.waitForTimeout(500); await finishTalk(page);
    // 会っていない助手(えるびん)の加入のお話が流れたら飛ばす(このあとも会っていない扱いのまま見るため、見たことにはしない)
    for (let i = 0; i < 6; i++) { const sk = page.getByRole('button', { name: /^スキップ$/ }); if (!(await sk.count())) break; await sk.first().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(600); await page.getByRole('button', { name: /^(はい|スキップする|OK)$/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(400); }
    await toHome(page); await finishTalk(page);
    if (process.env.DBG) await page.screenshot({ path: process.env.DBG });
    await page.locator('[data-home-assistant-life]').click({ timeout: 20000 });
    await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.waitForTimeout(900);
    return page;
  };
  let bad = 0;
  const check = (name, ok, info) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${info ? ' — ' + info : ''}`); if (!ok) bad++; };
  try {
    for (const v of [{ w: 390, h: 844 }, { w: 320, h: 640 }, { w: 844, h: 390 }]) {
      const page = await open(v, true);
      await page.locator('[data-assistant-life-icon="friends"]').click({ timeout: 8000 });
      await page.waitForTimeout(900);
      // 2026-12-05 r1205-028 から、新UIの友情は型の画面(56-assistant-life-house-typed.jsx の AssistantLifeFriendGraph)。
      //   線の上の Lv の札はやめ、線の色・太さで友情Lv を表す。札が重ならないことの代わりに、Lv3 からの線が全部あり、
      //   顔と名前どうしが重ならず、図の中に収まり、名前が切れないことを見る
      const r = await page.evaluate(() => {
        const box = (e) => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; };
        const hit = (a, b) => a.l < b.r - 1 && a.r > b.l + 1 && a.t < b.b - 1 && a.b > b.t + 1;
        const g = document.querySelector('[data-assistant-life-friend-graph]'); if (!g) return { nodes: 0, lines: 0, want: -1, bad: ['関係図が無い'] };
        const G = box(g);
        const nodes = [...g.children].filter(e => e.tagName === 'DIV').map(e => { const nm = e.querySelector('b'); return { id: nm ? nm.textContent : '?', b: box(e), cut: !!nm && nm.scrollWidth > nm.clientWidth + 1 }; });
        const lines = g.querySelectorAll('[data-assistant-life-friend-line]').length;
        const st = ASSISTANT_PEER_STORE.state, ids = ASSISTANTS.map(a => a.id).filter(id => nodes.some(n => n.id === assistantLifeName(id)));
        let want = 0; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (assistantPeerLevel(st, ids[i], ids[j]) >= 3) want++;
        const bad = [];
        for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) if (hit(nodes[i].b, nodes[j].b)) bad.push(`${nodes[i].id} と ${nodes[j].id} が重なる`);
        for (const n of nodes) { if (n.b.l < G.l - 1 || n.b.r > G.r + 1 || n.b.t < G.t - 1 || n.b.b > G.b + 1) bad.push(`${n.id} が図の外`); if (n.cut) bad.push(`${n.id} の名前が切れる`); }
        return { nodes: nodes.length, lines, want, bad };
      });
      check(`${v.w}×${v.h}: 関係図の線(${r.lines}本・Lv3 から ${r.want}組)が全部あり、顔と名前(${r.nodes}人)が重ならず図の中に収まる`, r.nodes >= 6 && r.want >= 8 && r.lines === r.want && r.bad.length === 0, r.bad.slice(0, 4).join(' / ') || `線${r.lines}`);
      if (process.env.SHOTS) await page.locator('[data-assistant-life-friend-graph]').screenshot({ path: path.join(shotDir, `peer-label-${v.w}.jpg`), type: 'jpeg', quality: 85 });
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  check('ページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  console.log(bad ? `${bad} 件 NG` : 'すべて OK'); process.exit(bad ? 1 : 0);
})();
