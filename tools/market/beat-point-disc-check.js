// ビートP交換所の円盤石(23体・全部1,500P)とアシストカード(4枚・全部1,500P)を、実ブラウザで交換まで確かめる(2026-09-29 初版・2026-10-03 に広げた)。
//
//   node tools/market/beat-point-disc-check.js
//
// 2026-09-28 に予告カードとして並べ(ユーザー指摘「押してもアップにならない」「詳細ボタンがない」「他のショップとあわせて」)、
// 2026-09-29 ユーザー指示「進めて」で本体が入ったので、交換できる円盤石へ移した。
//   ① ビートP交換所: 円盤石が23枚ある / 絵を押すと大きく見られる / 「詳細」でモンスターの詳細(能力・技)が開く
//   ② 交換: ビートPを1,500払うとモンスターが解放され(mh_unlocked_monsters)、カードが「所持済み」になる。
//      ビートPが足りない円盤石は交換できない。すでに持っている子は交換できない
//   ③ ダイヤショップ: 近日追加の円盤石も、札を押すとモンスターの詳細が開く(2026-11-24 r1119-155 案B で「詳細」のボタンを札そのものに)
const { passTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), PORT = 8961;
let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!cond) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise(r => { const s = http.createServer((req, res) => {
  const u = decodeURIComponent(req.url.split('?')[0]); const f = path.join(ROOT, u);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); }
  catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
    await page.addInitScript(eventStorySeed()); // 期間中のお話・HOME の案内が、押したい所を覆わないように
    const errors = []; page.on('pageerror', e => errors.push(String(e)));
    await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', true);
      put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
      put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_event_points_v1', 2000); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true); });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.body?.innerText.includes('TAP TO START'), { timeout: 40000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), { timeout: 40000 });
    const dismiss = async () => { for (let i = 0; i < 14; i++) {
      const did = await page.evaluate(() => { const inOverlay = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.position === 'fixed' || (s.position === 'absolute' && Number(s.zIndex) >= 40)) return true; } return false; };
        const l = [...document.querySelectorAll('button')].filter(b => inOverlay(b) && /^(確認|閉じる|OK|受け取る|次へ|(?:分|わ)かった|はい|スキップ)$/.test((b.innerText || '').replace(/\s+/g, ' ').trim()));
        if (!l.length) return false; l[0].click(); return true; });
      if (!did) return; await page.waitForTimeout(300); } };
    await dismiss();
    const intoMarket = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-home-fac]')].find(b => (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith('マーケット')); if (!b) return false; b.click(); return true; });
    ok('HOMEからマーケットへ入れる', intoMarket);
    await page.waitForTimeout(600); await dismiss();

    const monsterDetail = () => page.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].find(d => /の詳細$/.test(d.getAttribute('aria-label') || '') && /ちから|ライフ/.test(d.innerText)); return d ? d.getAttribute('aria-label') : null; });
    const closeDialog = () => page.evaluate(() => { const ds = [...document.querySelectorAll('[role="dialog"]')]; const d = ds[ds.length - 1]; const b = d && [...d.querySelectorAll('button')].reverse().find(b => /^(閉じる|✕|×)$/.test(b.innerText.trim()) || /閉じる/.test(b.getAttribute('aria-label') || '')); if (b) b.click(); });

    // ① ビートP交換所
    const intoEvent = await page.evaluate(() => { const b = document.querySelector('[data-market-section="event"]'); if (!b) return false; b.click(); return true; });
    await page.waitForTimeout(500);
    const cards = await page.$$eval('[data-event-point-disc]', els => els.map(e => e.getAttribute('data-event-point-disc')));
    // 2026-10-03 ユーザー指示「ビート交換所に実装されてる円盤石と全アシカも追加して。全部1500ビートポイント」
    //   ダイヤショップに並ぶ実装済みの円盤石12体も加わり、14枚になった。全部1,500P
    //   2026-10-05 ゴースト・スプーキーを先行公開(先頭に2枚)して16枚
    //   2026-10-08 メロディー・クロミーを先行公開(先頭に2枚)して18枚(同じ日に取り下げ、再公開した)
    //   2026-10-23 イルミネ・ドリーミィを先行公開(先頭に2枚)して20枚
    //   2026-10-27 キュービ・オリヒメを「近日追加」(available:false)で末尾に並べて22枚(#4019)。この2枚だけは予告の札でよい
    //   2026-12-20 フロリエルの先行販売。以前の22枚の前に必ず1枚だけ並ぶ。
    const DISC_IDS = ['disc_floriel','disc_illumine','disc_dreamy','disc_melody','disc_kuromy','disc_ghost','disc_spooky','disc_yggdrasil','disc_mel_whip','disc_zan','disc_mitarashi','disc_ark','disc_iblis','disc_snegurochka','disc_undine','disc_yaobikuni','disc_plant','disc_mia','disc_pandora','disc_eiki','disc_kenshi_mocchi','disc_kyubi','disc_orihime'];
    ok('ビートP交換所に円盤石が23枚ある(予告の札は近日追加の2枚だけ)', intoEvent && cards.join() === DISC_IDS.join()
      && (await page.$$('[data-event-point-coming-soon]')).length <= 2, cards.join('・'));
    const costs = await page.$$eval('[data-event-point-disc] button[aria-label$="で交換"]', els => els.map(e => e.getAttribute('aria-label')));
    // キュービ・オリヒメは、ソラシドのお話「推しに会える夜」を見るまで近日追加で、見たあとに交換できる(2026-10-27 社長「ストーリーで同時に公開」)。
    //   この検査はお話をすべて見た状態で起動するので、ここでは交換できるのが正しい。見る前の近日追加はデータ側(sorashidoCardOnSale)で確かめる
    const soonBuyable = await page.$$eval('[data-event-point-disc="disc_kyubi"] button[aria-label$="で交換"]:not([disabled]), [data-event-point-disc="disc_orihime"] button[aria-label$="で交換"]:not([disabled])', els => els.length);
    ok('お話を見たあとは、キュービ・オリヒメも交換できる', soonBuyable === 2, `${soonBuyable}`);
    ok('円盤石は全部1500ビートP', costs.length >= 1 && costs.every(l => /1500ビートPで交換$/.test(l)), costs.slice(0, 2).join(' / '));
    ok('フロリエルの円盤石は1500ビートPで交換できる', (await page.$$('[data-event-point-disc="disc_floriel"] button[aria-label="フロリエルの円盤石を1500ビートPで交換"]:not([disabled])')).length === 1);
    // 見て回るのは代表の4枚(全部を開くと時間がかかる)
    for (const id of ['disc_floriel', 'disc_yggdrasil', 'disc_mel_whip', 'disc_zan']) {
      const zoomed = await page.evaluate(id => { const c = document.querySelector(`[data-event-point-disc="${id}"]`); const b = c && c.querySelector('button[aria-label$="を大きく見る"]'); if (!b) return null; b.click(); return b.getAttribute('aria-label'); }, id);
      await page.waitForTimeout(250);
      const zoomOpen = await page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')].some(d => /の拡大|を大きく/.test(d.getAttribute('aria-label') || '')));
      ok(`${id}: 絵を押すと大きく見られる`, !!zoomed && zoomOpen, zoomed || '絵のボタンが無い');
      await closeDialog(); await page.waitForTimeout(200);
      const hasChip = await page.evaluate(id => { const c = document.querySelector(`[data-event-point-disc="${id}"]`); const b = c && c.querySelector('button[aria-label$="の詳細を見る"]'); if (!b) return false; b.click(); return true; }, id);
      await page.waitForTimeout(300);
      const d = await monsterDetail();
      ok(`${id}: 「詳細」でモンスターの詳細(能力)が開く`, hasChip && !!d, d || '開かない');
      await closeDialog(); await page.waitForTimeout(250);
    }
    // ② 交換(2,000Pあるので1枚だけ交換でき、2枚目は足りない)
    const buy = async (id) => {
      const pressed = await page.evaluate(id => { const c = document.querySelector(`[data-event-point-disc="${id}"]`); const b = c && [...c.querySelectorAll('button')].find(b => /交換/.test(b.getAttribute('aria-label') || '')); if (!b || b.disabled) return false; b.click(); return true; }, id);
      if (!pressed) return false;
      await page.waitForTimeout(300);
      const confirmed = await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find(b => /交換する$/.test(b.innerText.trim())); if (!b || b.disabled) return false; b.click(); return true; });
      await page.waitForTimeout(800);
      return confirmed;
    };
    const bought = await buy('disc_yggdrasil');
    const store = await page.evaluate(() => ({ unlocked: JSON.parse(localStorage.getItem('mh_unlocked_monsters') || 'null'), points: JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || 'null') }));
    ok('ユグドラシルの円盤石を1,500Pで交換すると解放され、ビートPが500になる', bought && Array.isArray(store.unlocked) && store.unlocked.includes('Yggdrasil') && store.points === 500, JSON.stringify(store));
    const ownedLabel = await page.evaluate(() => (document.querySelector('[data-event-point-disc="disc_yggdrasil"]')?.innerText || '').includes('所持済み'));
    ok('交換したカードは「所持済み」になる(もう交換できない)', ownedLabel);
    ok('ビートPが足りない円盤石(メルホイップ)は交換ボタンが押せない', !(await buy('disc_mel_whip')));

    // ②' アシストカード(2026-10-03)。残りは500Pなので、まず足りない状態を見てから、ビートPを足して1枚交換する
    await page.evaluate(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'アシスト'); b && b.click(); });
    await page.waitForTimeout(500);
    const assistIds = await page.$$eval('[data-event-point-assist]', els => els.map(e => e.getAttribute('data-event-point-assist')));
    ok('ビートP交換所のアシストタブに、アシストカード4枚が並ぶ', assistIds.join() === 'assist_kiki,assist_meloso,assist_momosuke,assist_poltz', assistIds.join('・'));
    const assistLabels = await page.$$eval('[data-event-point-assist] button[aria-label$="で交換"]', els => els.map(e => e.getAttribute('aria-label')));
    ok('アシストカードも全部1500ビートP', assistLabels.length === 4 && assistLabels.every(l => /1500ビートPで交換$/.test(l)), assistLabels.join(' / '));
    const buyAssist = async (id) => {
      const pressed = await page.evaluate(id => { const c = document.querySelector(`[data-event-point-assist="${id}"]`); const b = c && [...c.querySelectorAll('button')].find(b => /交換/.test(b.getAttribute('aria-label') || '')); if (!b || b.disabled) return false; b.click(); return true; }, id);
      if (!pressed) return false;
      await page.waitForTimeout(300);
      const confirmed = await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find(b => /交換する$/.test(b.innerText.trim())); if (!b || b.disabled) return false; b.click(); return true; });
      await page.waitForTimeout(800);
      return confirmed;
    };
    ok('ビートPが足りないとアシストカードは交換ボタンが押せない', !(await buyAssist('assist_kiki')));
    await page.evaluate(() => localStorage.setItem('mh_rhythm_event_points_v1', JSON.stringify(2000)));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.body?.innerText.includes('TAP TO START'), { timeout: 40000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), { timeout: 40000 });
    await dismiss();
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-home-fac]')].find(b => (b.innerText || '').replace(/\s+/g, ' ').trim().startsWith('マーケット')); b && b.click(); });
    await page.waitForTimeout(600); await dismiss();
    await page.evaluate(() => { const b = document.querySelector('[data-market-section="event"]'); b && b.click(); });
    await page.waitForTimeout(500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === 'アシスト'); b && b.click(); });
    await page.waitForTimeout(500);
    const boughtAssist = await buyAssist('assist_kiki');
    const store2 = await page.evaluate(() => ({ cards: JSON.parse(localStorage.getItem('mh_unlocked_teachings') || 'null'), points: JSON.parse(localStorage.getItem('mh_rhythm_event_points_v1') || 'null') }));
    ok('ききのアシストカードを1,500Pで交換すると解放され、ビートPが500になる', boughtAssist && Array.isArray(store2.cards) && store2.cards.includes('kiki') && store2.points === 500, JSON.stringify(store2));
    const assistOwned = await page.evaluate(() => (document.querySelector('[data-event-point-assist="assist_kiki"]')?.innerText || '').includes('所持済み'));
    ok('交換したアシストカードは「所持済み」になる(もう交換できない)', assistOwned);
    ok('持っているアシストカードは交換ボタンが押せない', !(await buyAssist('assist_kiki')));
    // ダイヤショップへ戻る確認(③)は、アシストの交換でビートP交換所を開き直しているので、いったん戻る
    await page.evaluate(() => { const b = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === '円盤石'); b && b.click(); });
    await page.waitForTimeout(300);

    // ③ ダイヤショップ(円盤石のタブ)
    const intoDiamond = await page.evaluate(() => { const b = document.querySelector('button[aria-label="戻る"]'); if (!b) return false; b.click(); return true; });
    await page.waitForTimeout(500);
    const diamondOk = await page.evaluate(() => { const b = document.querySelector('[data-market-section="diamond"]'); if (!b) return false; b.click(); return true; });
    await page.waitForTimeout(500);
    ok('ダイヤショップへ入れる', intoDiamond && diamondOk);
    for (const name of ['ユグドラシルの円盤石', 'メルホイップの円盤石']) {
      const clicked = await page.evaluate(n => { const b = (document.querySelector(`[data-market-row-card][aria-label="${n}を詳しく見る"]`) || document.querySelector(`button[aria-label="${n}の詳細を見る"]`)); if (!b) return false; b.scrollIntoView(); b.click(); return true; }, name);
      await page.waitForTimeout(300);
      const d = await monsterDetail();
      ok(`ダイヤショップ: ${name}(近日追加)の札を押すと、モンスターの詳細が開く`, clicked && !!d, d || (clicked ? '開かない' : '札が無い'));
      await closeDialog(); await page.waitForTimeout(250);
    }
    ok('実行時エラーが出ていない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
