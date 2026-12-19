#!/usr/bin/env node
// 通し点検(playthrough.js)が書き出した保存(state-*.json・ブラウザの中の mh_*)から始めて、第1章のあとに開く機能を1つずつ見る。
//   node docs/progress/beat-quest-trial-playthrough-2026-12-18/features.js --state <state.json> --size 390x844 --out <フォルダ> [--release]
//   保存は撮るブラウザの中だけ。Supabase は空の返事
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const [W, H] = opt('--size', '390x844').split('x').map(Number);
const OUT = path.resolve(opt('--out', 'tmp-features')); fs.mkdirSync(OUT, { recursive: true });
const STATE = JSON.parse(fs.readFileSync(opt('--state', ''), 'utf8'));
const PORT = 8100 + Math.floor(Math.random() * 800);
let playwright; try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  const page = await ctx.newPage(); const tag = `${W}x${H}`;
  const errors = []; page.on('pageerror', (e) => { errors.push(String(e)); console.log(`★ページのエラー: ${String(e).slice(0, 200)}`); });
  page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|supabase|functions\/v1|net::ERR/.test(m.text())) { errors.push(m.text()); console.log(`★コンソール: ${m.text().slice(0, 200)}`); } });
  await page.route(/supabase\.co|functions\/v1|rest\/v1/, (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  if (args.includes('--release')) await page.route(/\.js(\?|$)/, async (route) => { if (!/monster-hero\//.test(route.request().url())) return route.continue(); const res = await route.fetch(); let body = await res.text(); body = body.replace('const BEAT_QUEST_RELEASE = false;', 'const BEAT_QUEST_RELEASE = true;'); if (args.includes('--all-chapters')) body = body.replace('const BEAT_QUEST_TRIAL_LAST_CHAPTER = 1;', `const BEAT_QUEST_TRIAL_LAST_CHAPTER = ${opt('--last-chapter', 'null')};`); await route.fulfill({ response: res, body }); });
  await page.addInitScript((st) => { if (sessionStorage.getItem('mh_ft')) return; for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); localStorage.setItem('mh_beat_quest_preview_proto', '1'); window.__mhSupabaseStubbed = true; sessionStorage.setItem('mh_ft', '1'); }, STATE);
  await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
  let n = 0; const shot = async (nm) => { n += 1; await page.screenshot({ path: path.join(OUT, `f${String(n).padStart(2, '0')}-${nm}-${tag}.png`) }).catch(() => {}); };
  const ev = (fn, a) => page.evaluate(fn, a).catch((e) => `ERR ${String(e).slice(0, 80)}`);
  const clickSel = (s) => ev((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (!b) return false; b.click(); return true; }, s);
  const clickText = (s) => ev((src) => { const rx = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, s);
  const buttons = () => ev(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.disabled).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 18)).filter(Boolean).slice(0, 40));
  const say = (s) => console.log(s);
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  for (let i = 0; i < 120; i++) { if (await page.locator('main.mh-home-scene').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); }
  await page.waitForTimeout(2000);
  for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
  await ev(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(2500);
  await clickSel('[data-rhythm-mode-hub]'); await page.waitForTimeout(2500);
  for (let i = 0; i < 6; i++) { if (await clickSel('[data-beat-quest-coach] button, [data-rhythm-hub-intro-ok]')) await page.waitForTimeout(500); }
  await shot('hub'); say(`入口: ${JSON.stringify(await buttons())}`);
  // --map … 地図(物語)を開いて撮る(章の終わりの札を見る)
  if (args.includes('--map')) { if (!(await clickSel('[data-beat-quest-story-open]'))) await clickText('^物語'); await page.waitForTimeout(2000); await shot('map'); say(`地図の札: ${String(await ev(() => (document.querySelector('[data-beat-quest-map-card]') || document.querySelector('[data-beat-quest-map]') || {}).innerText || '')).replace(/\s+/g, ' ').slice(-160)}`); await clickText('^(← ?)?クエストへ'); await page.waitForTimeout(1200); }
  // 酒場(マスモン編成・第3話クリアで開く・#10167)
  if (await clickSel('[data-rhythm-hub-masmon]')) { await page.waitForTimeout(1800); await shot('tavern'); say(`酒場: ${JSON.stringify(await buttons())}`);
    const ok = await ev(() => !!document.querySelector('[data-bq-adventure-sheet="pick"]')); say(`  酒場の窓: ${ok ? 'OK' : '★出ない'}`);
    for (let i = 0; i < 4 && (await page.locator('[data-bq-adventure-sheet]').count()); i++) { await ev(() => { const s = document.querySelector('[data-bq-adventure-sheet]'); const b = s && [...s.querySelectorAll('button')].find((x) => /^(閉じる|×|✕)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); b?.click(); }); await page.waitForTimeout(700); }
  } else say('★酒場の札が無い・押せない');
  // 装備
  if (!(await clickSel('[data-beat-quest-gear-open]'))) await clickText('^装備工房'); await page.waitForTimeout(2000); await shot('gear');
  const inv = await ev(() => { const s = BEAT_QUEST_STORE.get(); const by = {}; for (const it of s.gear.items) { const k = (BEAT_QUEST_GEAR_BY_ID[it.id] || {}).slot || (it.w ? 'weapon' : '?'); by[k] = (by[k] || 0) + 1; } return { n: s.gear.items.length, by, weapons: s.weapons ? Object.keys(s.weapons).length : null, sample: s.gear.items.slice(0, 3) }; });
  say(`持ち物: ${JSON.stringify(inv).slice(0, 400)}`);
  const SLOTQ = '[data-beat-quest-gear-slot], button[aria-label$="を選ぶ"]';
  const slots = await ev((q) => [...document.querySelectorAll(q)].filter((b) => b.offsetParent).map((b) => `${b.getAttribute('aria-label') || b.getAttribute('data-beat-quest-gear-slot')}:${(b.innerText || '').replace(/\s+/g, ' ').slice(0, 20)}`), SLOTQ);
  say(`枠: ${JSON.stringify(slots)}`);
  const before = await ev(() => JSON.stringify(BEAT_QUEST_STORE.get().loadout));
  for (let k = 0; k < (Array.isArray(slots) ? slots.length : 0); k++) {
    await ev(([i, q]) => [...document.querySelectorAll(q)].filter((b) => b.offsetParent)[i]?.click(), [k, SLOTQ]); await page.waitForTimeout(1200);
    const items = await ev(() => [...document.querySelectorAll('[data-beat-quest-gear-item], button')].filter((e) => e.offsetParent && /未装備/.test(e.innerText || '')).length);
    await shot(`slot${k}`); say(`枠${k}: 候補 ${items} 個・ボタン ${JSON.stringify(await buttons())}`);
    if (items) { await ev(() => [...document.querySelectorAll('button')].find((e) => e.offsetParent && /未装備/.test(e.innerText || ''))?.click()); await page.waitForTimeout(1000); await shot(`slot${k}-item`); say(`  品を押した後: ${JSON.stringify(await buttons())}`); await clickText('^(付ける|装備する|これにする|決定|装備)$'); await page.waitForTimeout(1000); }
  }
  // 武器を持たせる → 鍛える(鍛冶場)
  await ev(([q]) => [...document.querySelectorAll(q)].filter((b) => b.offsetParent)[0]?.click(), [SLOTQ]); await page.waitForTimeout(1200);
  const wn = await ev(() => [...document.querySelectorAll('[data-beat-quest-gear-weapon]')].filter((e) => e.offsetParent).length);
  say(`武器の候補: ${wn} 本・「まだ無い」の文: ${await ev(() => [...document.querySelectorAll('.mhqg-none')].filter((e) => e.offsetParent).map((e) => e.textContent).join('|') || 'なし')}`);
  await shot('weapon-list');
  if (wn) { await clickSel('[data-beat-quest-gear-weapon]'); await page.waitForTimeout(1200); await shot('weapon-wield'); say(`  持たせた後の武器の枠: ${await ev(() => (document.querySelector('[data-beat-quest-gear-slot="weapon"]') || {}).getAttribute?.('aria-label'))}`);
    if (await clickSel('[data-beat-quest-gear-wforge]')) { await page.waitForTimeout(1500); await shot('wforge'); const tabs = await ev(() => [...document.querySelectorAll('[data-beat-quest-wforge-tab], [data-beat-quest-wforge-tabs] button')].map((b) => `${(b.innerText || '').trim()}${b.disabled ? '(閉)' : ''}`)); say(`  鍛冶場(武器)のタブ: ${JSON.stringify(tabs)}`); for (let i = 0; i < (Array.isArray(tabs) ? tabs.length : 0); i++) { await ev((k) => [...document.querySelectorAll('[data-beat-quest-wforge-tab], [data-beat-quest-wforge-tabs] button')][k]?.click(), i); await page.waitForTimeout(900); await shot(`wforge-${i}`); } say(`  鍛冶場のボタン: ${JSON.stringify(await buttons())}`); }
    else say('  ★「鍛える」が無い');
  }
  const after = await ev(() => JSON.stringify(BEAT_QUEST_STORE.get().loadout));
  say(`付ける: ${before === after ? '★変わらない' : 'OK'} ${String(after).slice(0, 300)}`);
  await shot('gear-after');
  // 鍛冶場(強化・進化など)
  const forge = await ev(() => [...document.querySelectorAll('[data-beat-quest-gear-forge-tabs] button, [data-beat-quest-wforge-tabs] button, [data-beat-quest-wforge-tab]')].map((b) => (b.innerText || '').trim()));
  say(`鍛冶場のタブ(装備の画面): ${JSON.stringify(forge)}`);
  if (await clickText('鍛冶|工房|強化')) { await page.waitForTimeout(1500); await shot('forge'); say(`鍛冶場: ${JSON.stringify(await buttons())}`); const t2 = await ev(() => [...document.querySelectorAll('[data-beat-quest-gear-forge-tabs] button, [data-beat-quest-wforge-tabs] button')].map((b) => (b.innerText || '').trim())); say(`  タブ: ${JSON.stringify(t2)}`); for (let i = 0; i < (Array.isArray(t2) ? t2.length : 0); i++) { await ev((k) => [...document.querySelectorAll('[data-beat-quest-gear-forge-tabs] button, [data-beat-quest-wforge-tabs] button')][k]?.click(), i); await page.waitForTimeout(900); await shot(`forge-tab${i}`); } }
  for (let i = 0; i < 6 && (await page.locator('[data-beat-quest-gear]').count()); i++) { await ev(() => { const b = document.querySelector('[data-beat-quest-gear] header.mh-screen-head > button') || [...document.querySelectorAll('[data-beat-quest-gear] button')].find((x) => /^(←|戻る|閉じる|クエストへ)/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); }); await page.waitForTimeout(900); }
  // --train <id> … その修行の場で1戦する(第2章の修行の場など)。番は成績85%で進める
  const TRAIN = opt('--train', '');
  if (TRAIN) {
    for (let i = 0; i < 4 && !(await page.locator('[data-beat-quest-map]').count()); i++) { if (!(await clickSel('[data-beat-quest-story-open]'))) await clickText('^物語'); await page.waitForTimeout(1500); }
    const ch = (TRAIN.match(/^c(\d+)_/) || [0, '1'])[1];
    await ev((c) => document.querySelector(`[data-beat-quest-map-ch="${c}"]`)?.click(), ch); await page.waitForTimeout(1200);
    const open = await ev((id) => { const b = document.querySelector(`[data-beat-quest-train="${id}"]`); if (!b) return 'なし'; const o = b.getAttribute('data-open'); b.click(); return o === '1' ? '開' : '閉'; }, TRAIN);
    await page.waitForTimeout(1200); await shot(`train-${TRAIN}-pick`); say(`修行 ${TRAIN}: ${open}`);
    for (let i = 0; i < 6 && (await page.locator('[data-beat-quest-train-intro-next]').count()); i++) { await shot(`train-${TRAIN}-intro${i}`); await clickSel('[data-beat-quest-train-intro-next]'); await page.waitForTimeout(700); }
    say(`  札: ${String(await ev(() => (document.querySelector('[data-beat-quest-train-card]') || {}).innerText || '')).replace(/\s+/g, ' ').slice(0, 160)}`);
    await shot(`train-${TRAIN}-card`);
    await clickSel('[data-beat-quest-map-go]'); await page.waitForTimeout(2500);
    let res = '';
    for (let k = 0; k < 300; k++) {
      await page.waitForTimeout(500);
      if (await page.locator('[data-beat-quest-run-result]').count()) { res = await ev(() => document.querySelector('[data-beat-quest-run-result]').getAttribute('data-beat-quest-run-result')); break; }
      if (await clickSel('[data-beat-quest-coach] button, [data-beat-quest-play-gate-next]')) continue;
      if (await page.locator('[data-rhythm-play-area]').count()) { await page.waitForTimeout(2000); continue; }
      if (await page.locator('[data-beat-quest-drops]').count() && !(await page.locator('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]').count())) { await ev(() => { const b = document.querySelector('[data-beat-quest-drops] button'); if (b) b.click(); else document.querySelector('[data-beat-quest-drop-skip]')?.click(); }); }
      if (await clickSel('[data-beat-quest-result-skip], [data-beat-quest-result-next], [data-beat-quest-next]')) continue;
      if (await page.locator('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]').count()) {
        await ev(async () => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; if (!b || b.over) return; const now = beatQuestTurnNow(b); let techId = null; if (now && now.who === 'ally') { const m = b.members[now.i]; const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX; const t = (m.techs || []).map((id) => beatQuestTechById(m.sp, id, m)).find((x) => x && beatQuestTechCost(x) <= g); techId = t ? t.id : null; } await beatQuestTurnDone({ judgments: { MARVELOUS: 28, GREAT: 6, MISS: 6 }, fullCombo: false, cleared: true, precise: 14 }, { turn: true, techId }); });
        continue;
      }
      await clickSel('[data-beat-quest-rest]');
    }
    await page.waitForTimeout(3000); await shot(`train-${TRAIN}-result`);
    say(`  修行の結果: ${res || '★出ない'} ${String(await ev(() => (document.querySelector('[data-beat-quest-run-result]') || {}).innerText || '')).replace(/\s+/g, ' ').slice(0, 200)}`);
    for (let i = 0; i < 4 && (await page.locator('[data-beat-quest-run-result]').count()); i++) { await ev(() => document.querySelector('[data-beat-quest-run-result] [data-beat-quest-result-drop] button, [data-beat-quest-run-result] .drops button')?.click()); await clickText('^(受け取らない|地図へ|修行の場へ|戻る)'); await page.waitForTimeout(1200); }
  }
  // HOME へ戻る
  for (let i = 0; i < 6; i++) { if (await page.locator('main.mh-home-scene').count()) break; if (!(await clickText('^(← ?)?(入口へ|ビートクエストへ|戻る|HOME|ホーム)'))) await ev(() => document.querySelector('header button')?.click()); await page.waitForTimeout(1800); }
  await shot('home'); say(`HOME: ${await page.locator('main.mh-home-scene').count() ? 'OK' : '★戻れない'}`);
  say(`エラー ${errors.length}`);
  await browser.close(); server.close();
})();
