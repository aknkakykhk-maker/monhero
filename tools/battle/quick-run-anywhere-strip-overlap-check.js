#!/usr/bin/env node
// 裏クイック(どこでも回す)の小さな帯が、画面のほかのボタンと重ならないかを実際のブラウザで測る(2026-11-11)。
//
//   node tools/battle/quick-run-anywhere-strip-overlap-check.js        (SHOT_DIR=… で止め絵も撮る)
//
// テスターいちか「転生のすべて選択ボタンと被るから右下にしてほし〜」。帯は右下に置く。
// HOME・神殿・転生・マーケット・ミッション・ギフト・プロフィールを、縦(390×844)・横(844×390)・横小(667×375)で開き、
//   ① 帯が出ている ② 帯がほかの押せるもの(button・a・[role=button])と重ならない ③ 帯に WAVE が出ている(「◯周目 W◯/10」)
//   ④ スクロールしても帯の置き場所・位置が変わらない(2026-11-12)
// を見る。モンヒロビート・助手ライフの上では帯を出さない(それぞれの帯がある)ことも見る。
'use strict';
const http = require('http');
const path = require('path');
const fs = require('fs');
const quiet = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const root = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.PORT || 8984);
const SHOT_DIR = process.env.SHOT_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const seed = () => {
  if (sessionStorage.getItem('__qsSeeded')) return;
  sessionStorage.setItem('__qsSeeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  put('mh_clears_Beginner', 3); put('mh_quick_clears_Beginner', 3);
  put('mh_auto_settings_v1', { strategy: 'random', allies: [{ rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }],
    breakthroughReserve: { gold: 0, psyche: 0 }, quickRun: { heroRosterEntry: 'Suezo', distance: 2, difficulty: 'Beginner', autoStart: true } });
  put('mh_gold', 1000);
  // 転生の「すべて選択」などが出るよう、絆の高いマスモンを置く(テスターいちかが重なりを見つけた画面)
  put('mh_masu_mons', ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Ham'].map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `テスト${i + 1}`, bondXp: 999999999, createdAt: i + 1 })));
};
(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    for (const [w, h, tag] of [[390, 844, '縦'], [844, 390, '横'], [667, 375, '横小']]) {
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const fatal = [];
      page.on('pageerror', (e) => fatal.push(e.message));
      await page.addInitScript(seed);
      await page.addInitScript(quiet.quietBootSeed());
      await page.addInitScript(quiet.updateNoticeSeed());
      await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
      await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
      await page.route('**/rest/v1/**', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(require('../boot/quiet-boot-seed').expeditionOffSeed()); // 遠征が入る前の、裏で回る作りを見る
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
      const top = page.getByRole('button', { name: 'トップ画面へ進む' }), home = page.locator('button[aria-label="モンヒロバトル"]');
      const closePopups = () => page.evaluate(() => {
        const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim()) && !x.closest('[data-mh-screen]') && !x.closest('[data-quick-anywhere-detail]'));
        if (b) { b.click(); return true; }
        const fx = document.querySelector('[data-growth-fx-sheet]'); if (fx) { fx.click(); return true; }
        // 助手どうしのおしゃべりの札(下に出る)は閉じる(測るのは帯と画面のボタン)
        const x = [...document.querySelectorAll('button')].find((b2) => b2.offsetParent && (b2.getAttribute('aria-label') || '') === '閉じる'); if (x) { x.click(); return true; }
        return false;
      });
      for (let i = 0; i < 120 && !(await home.isVisible().catch(() => false)); i++) {
        if (await top.isVisible().catch(() => false)) await top.dispatchEvent('pointerdown').catch(() => {});
        await closePopups(); await page.waitForTimeout(500);
      }
      await page.waitForTimeout(5000);
      for (let i = 0; i < 6 && await closePopups(); i++) await page.waitForTimeout(300);
      const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && r.test(((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || '')).trim())); if (b) { b.click(); return true; } return false; }, re.source);
      const goHome = async () => { for (let i = 0; i < 4; i++) { if (await home.isVisible().catch(() => false)) return; if (!(await clickText(/^(← ?)?(HOME|ホーム)|HOMEへ|ホームへ|^戻る|← 戻る/))) await clickText(/戻る/); await page.waitForTimeout(800); await closePopups(); } };
      const measure = (name) => page.evaluate((nm) => {
        const el = document.querySelector('[data-quick-anywhere]');
        if (!el) return { name: nm, strip: null };
        const R = el.getBoundingClientRect();
        const hits = [];
        for (const o of document.querySelectorAll('button,a,[role=button]')) {
          if (o === el || el.contains(o) || o.contains(el) || o.closest('[data-quick-anywhere-detail]') || !o.getClientRects().length) continue;
          // 見えないことにしてある物(HOME の送る札の、外へ送ってある札など。aria-hidden)は数えない(本体の 45-quick-anywhere-float.jsx と同じ。r1126-088 追記3)
          if (o.closest('[aria-hidden="true"]')) continue;
          const cs = getComputedStyle(o); if (cs.visibility === 'hidden' || cs.pointerEvents === 'none' || Number(cs.opacity) === 0) continue;
          const r = o.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
          if (Math.min(R.right, r.right) - Math.max(R.left, r.left) > 1 && Math.min(R.bottom, r.bottom) - Math.max(R.top, r.top) > 1) hits.push(((o.getAttribute('aria-label') || o.innerText || o.tagName) + '').replace(/\s+/g, ' ').slice(0, 24));
        }
        const inView = R.left >= 0 && R.top >= 0 && R.right <= innerWidth && R.bottom <= innerHeight;
        return { name: nm, spot: el.getAttribute('data-quick-anywhere-spot'), strip: el.innerText.replace(/\s+/g, ' '), rect: [Math.round(R.left), Math.round(R.top), Math.round(R.width), Math.round(R.height)], hits, inView };
      }, name);
      const results = [], scrollResults = [];
      const visit = async (name, steps) => {
        await goHome();
        for (const re of steps) { await clickText(re); await page.waitForTimeout(1200); for (let i = 0; i < 4 && await closePopups(); i++) await page.waitForTimeout(300); }
        // 帯は画面を開いて1.2秒後に最後の置き直しをする(45-quick-anywhere-float.jsx の t2)。その前に測ると、重い台では置き直しを「スクロールで動いた」と取り違える
        await page.waitForTimeout(1500);
        const m = await measure(name); results.push(m);
        // スクロールしても帯が動かない(2026-11-12 社長「スクロールで変な動きしたりするから…固定で置いてほしい」)。
        //   いちばん大きいスクロールする箱を少しずつ下へ動かしながら、帯の置き場所と位置が変わらないことを見る(1.2秒ごとに3回 = 0.8秒ごとの見張りをまたぐ)
        if (m.strip) {
          const before = { spot: m.spot, rect: m.rect }; const seen = [];
          for (let k = 0; k < 3; k++) {
            const moved = await page.evaluate(() => { let best = null; for (const e of document.querySelectorAll('*')) { const cs = getComputedStyle(e); if (!/(auto|scroll)/.test(cs.overflowY) || e.scrollHeight - e.clientHeight < 40) continue; if (!best || e.clientHeight * e.clientWidth > best.clientHeight * best.clientWidth) best = e; }
              const t = best || document.scrollingElement; const was = t.scrollTop; t.scrollTop = was + Math.max(80, t.clientHeight * 0.35); return t.scrollTop !== was; });
            await page.waitForTimeout(1200);
            const now = await page.evaluate(() => { const el = document.querySelector('[data-quick-anywhere]'); if (!el) return null; const R = el.getBoundingClientRect(); return { spot: el.getAttribute('data-quick-anywhere-spot'), rect: [Math.round(R.left), Math.round(R.top), Math.round(R.width), Math.round(R.height)], moved: true }; });
            seen.push({ ...(now || {}), scrolled: moved });
          }
          scrollResults.push({ name, before, seen });
          await page.evaluate(() => { for (const e of document.querySelectorAll('*')) if (e.scrollTop) e.scrollTop = 0; });
        }
        if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${tag}-${name}.png`) }); }
      };
      await visit('HOME', []);
      await visit('神殿', [/神殿/]);
      await visit('転生', [/神殿/, /転生/]);
      await visit('マーケット', [/マーケット/]);
      await visit('ミッション', [/ミッション/]);
      await visit('ギフト', [/ギフト/]);
      for (const m of results) {
        check(`[${tag}] ${m.name}: 帯が出ていて、画面の中に収まる`, !!m.strip && m.inView, JSON.stringify(m));
        check(`[${tag}] ${m.name}: 帯がほかのボタンと重ならない`, !!m.strip && m.hits.length === 0, JSON.stringify({ rect: m.rect, hits: m.hits }));
        check(`[${tag}] ${m.name}: 帯に WAVE が出ている`, !!m.strip && /周目/.test(m.strip) && /W\d+\/10/.test(m.strip), m.strip || '');
      }
      for (const r of scrollResults) {
        const same = r.seen.every((x) => x.spot === r.before.spot && x.rect && x.rect[0] === r.before.rect[0] && x.rect[1] === r.before.rect[1]);
        check(`[${tag}] ${r.name}: スクロールしても帯の位置が変わらない`, same, JSON.stringify(r));
      }
      // 開いてすぐ(最後の置き直しの1.2秒より前)に画面を送っても、帯が反対の隅へ飛ばない(2026-12-25)。
      //   右の端をふさいで開き(帯は左に出る)、すぐ送って右を空ける。late … 送った後に、帯の上へ遅れてボタンが出たときは、重ならない(よけるか隠れる)
      for (const late of [false, true]) {
        await goHome();
        const early = await page.evaluate(async (isLate) => {
          const add = (css, n) => { const b = document.createElement('button'); b.className = '__early'; b.textContent = n; b.style.cssText = `position:fixed;z-index:1;${css}`; document.body.appendChild(b); return b; };
          const wall = add('right:0;top:0;bottom:0;width:120px', 'ふさぐ');
          const box = document.createElement('div'); box.className = '__early'; box.style.cssText = 'position:fixed;left:0;top:0;width:10px;height:10px;overflow:auto;opacity:0;pointer-events:none'; box.innerHTML = '<div style="height:400px"></div>'; document.body.appendChild(box);
          const el = () => document.querySelector('[data-quick-anywhere]'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms));
          const see = () => { const e = el(); if (!e) return null; const R = e.getBoundingClientRect(); return { spot: e.getAttribute('data-quick-anywhere-spot'), x: Math.round(R.left), y: Math.round(R.top) }; };
          const from = el()?.dataset.screen; [...document.querySelectorAll('button')].find((x) => x.offsetParent && /マーケット/.test((x.getAttribute('aria-label') || '') + x.innerText))?.click();
          let at = null; for (let i = 0; i < 200; i++) { const e = el(); if (e && e.dataset.screen !== from && /^left-/.test(e.getAttribute('data-quick-anywhere-spot') || '')) { at = see(); break; } await wait(10); }
          if (!at) { document.querySelectorAll('.__early').forEach((x) => x.remove()); return { at: null }; }
          box.scrollTop = 100; const R0 = el().getBoundingClientRect(); wall.remove();
          const cover = isLate ? add(`left:${R0.left}px;top:${R0.top}px;width:${R0.width}px;height:${R0.height}px`, '遅れて出た') : null;
          const seen = []; for (let i = 0; i < 22; i++) { await wait(100); seen.push(see()); }
          let over = false; if (cover) { const e = el(), a = e.getBoundingClientRect(), b = cover.getBoundingClientRect(); over = getComputedStyle(e).visibility !== 'hidden' && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; }
          document.querySelectorAll('.__early').forEach((x) => x.remove());
          return { at, moved: seen.filter((x) => !x || x.x !== at.x || x.y !== at.y).slice(0, 2), over };
        }, late);
        if (late) check(`[${tag}] 開いてすぐ送った後に、帯の上へ遅れて出たボタンに重ならない`, !!early.at && early.over === false, JSON.stringify(early));
        else check(`[${tag}] 開いてすぐ送っても、帯が反対の隅へ飛ばない`, !!early.at && early.moved.length === 0, JSON.stringify(early));
      }
      // 下から出るシート・確認の窓が画面の下半分を覆っているとき(M/B管理の「この1枚を使う」の窓など)は、帯はボタンの字を隠さないよう消える。
      //   本物のシートの代わりに、右下に大きなボタンを並べた窓を足して、帯が「重ならない」か「隠れる」のどちらかになることを見る
      await goHome();
      await page.evaluate(() => {
        const d = document.createElement('div'); d.id = '__fakeSheet'; d.style.cssText = 'position:fixed;left:0;right:0;bottom:0;height:70%;z-index:60;display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:6px;background:#0f172a';
        for (let i = 0; i < 24; i++) { const b = document.createElement('button'); b.textContent = i === 23 ? 'この1枚を使う' : 'ボタン' + i; d.appendChild(b); }
        document.body.appendChild(d);
      });
      await page.waitForTimeout(1500);
      const sheet = await page.evaluate(() => {
        const el = document.querySelector('[data-quick-anywhere]'); if (!el) return { gone: true };
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden') return { hidden: true };
        const R = el.getBoundingClientRect(); const hits = [];
        for (const o of document.querySelectorAll('#__fakeSheet button')) { const r = o.getBoundingClientRect(); if (Math.min(R.right, r.right) - Math.max(R.left, r.left) > 1 && Math.min(R.bottom, r.bottom) - Math.max(R.top, r.top) > 1) hits.push(o.textContent); }
        return { hits };
      });
      check(`[${tag}] シートが開いている間、帯はシートのボタンに重ならない(隠れる)`, !!(sheet.gone || sheet.hidden || (sheet.hits && sheet.hits.length === 0)), JSON.stringify(sheet));
      await page.evaluate(() => document.getElementById('__fakeSheet')?.remove());
      await page.waitForTimeout(1500);
      check(`[${tag}] シートを閉じると帯が戻る`, await page.evaluate(() => { const el = document.querySelector('[data-quick-anywhere]'); return !!el && getComputedStyle(el).visibility !== 'hidden'; }));
      // モンヒロビート・助手ライフの上では出さない(それぞれの帯がある)
      await goHome();
      await page.evaluate(() => { if (typeof assistantLifeOpenScreen === 'function') assistantLifeOpenScreen(); }); await page.waitForTimeout(1500);
      check(`[${tag}] 助手ライフの上では帯を出さない`, !(await page.evaluate(() => !!document.querySelector('[data-quick-anywhere]'))));
      if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${tag}-助手ライフ.png`) });
      await page.evaluate(() => { if (typeof ASSISTANT_LIFE_STORE !== 'undefined') ASSISTANT_LIFE_STORE.set({ open: false }); }); await page.waitForTimeout(1200);
      await goHome(); await clickText(/モンヒロビート/); await page.waitForTimeout(2000); for (let i = 0; i < 4 && await closePopups(); i++) await page.waitForTimeout(300);
      check(`[${tag}] モンヒロビートの上では帯を出さない`, !(await page.evaluate(() => !!document.querySelector('[data-quick-anywhere]'))));
      if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${tag}-ビート.png`) });
      check(`[${tag}] 実行時エラーが出ない`, fatal.length === 0, fatal.slice(0, 3).join(' / '));
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
