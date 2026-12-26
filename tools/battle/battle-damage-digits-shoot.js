#!/usr/bin/env node
// 戦いの数字の書き方(1億からは「172億」「1.92兆」・r1223-951)の見本を、本物の戦いの画面で撮る。
//   配る時だけ60-app の addPopup の手前へ窓を1つ足し、本物の addPopup・本物の状態に大きい数を入れる(ゲームのファイルは変えない・通信は全部止める)。
//
//   node tools/battle/battle-damage-digits-shoot.js <出力フォルダ> --mode classic|tactics [--tag after] [--overlay <直す前の配信物のフォルダ>] [--sizes 390x844,…] [--port 8941]
//   --num full … 設定「ダメージの表示」を「細かく」にして撮る(--tag full などと一緒に)
//   --only settings … 設定画面と、戦いの中の歯車の「ダメージの表示」だけ
//   --only small … 4桁のダメージ(桁の少ない人の画面)だけ
//   --only result … WAVE の結果だけ
//   --video … 写真の代わりに、大きい数の戦いを×4のオートで録る(<出力>/video-<mode>-<幅>x<高さ>-<tag>.webm・--secs 秒)
//   出力: <出力>/<mode>-<幅>x<高さ>-<場面>-<tag>.png と、横にはみ出した数字・縮めていない長い数字の一覧。最後の行に OK/NG
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const { passTitle } = require('../boot/pass-boot');
const { pickProParty } = require('./lib/pro-party-pick');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(args[0] || '.'), MODE = opt('--mode', 'classic'), TAG = opt('--tag', 'after'), OVER = opt('--overlay', '');
const SIZES = opt('--sizes', '390x844,320x568,844x390,1000x1240').split(',').map((s) => s.split('x').map(Number));
const PORT = Number(opt('--port', '8941')), VIDEO = args.includes('--video'), SECS = Number(opt('--secs', '14')), ONLY = opt('--only', ''), NUM = opt('--num', 'short');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon' };
const HOOK = 'window.__dd={addPopup:(...a)=>addPopup(...a),setDistDmgBonus,setEnemy,setHp,setMaxHp,setWaveResult,setGameState,setShowBattleLog,setEnemyIntent,setEnemyNextIntent,setDistAptPct};\n';
const serve = () => new Promise((resolve) => { const s = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '');
  const file = [OVER && path.join(path.resolve(OVER), rel), path.join(ROOT, rel)].find((f) => f && fs.existsSync(f) && !fs.statSync(f).isDirectory());
  if (!file || rel.includes('..')) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  if (/\.js$/.test(rel) && /monster-hero\/game/.test(rel)) { const t = fs.readFileSync(file, 'utf8'); r.end(t.replace(/^( *)const addPopup = \(/m, (m) => HOOK + m)); return; }
  fs.createReadStream(file).pipe(r); }); s.listen(PORT, () => resolve(s)); });

// 場面: 1発・会心・合計が重なる(9・13・15・17桁)と、5連撃 + 合計
const SCENES = ONLY === 'small' ? [['4', 3456]] : [['9', 217812184], ['13', 1927886881597], ['15', 107711058026782], ['17', 21781218441234560]];
const open = async (page) => {
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
  await passTitle(page, { timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル' }).first().waitFor({ timeout: 30000 });
  for (let i = 0; i < 8; i++) {
    const b = page.getByRole('button', { name: /受け取る|閉じる|あとで|スキップ|OK/ }).first();
    if (!(await b.isVisible().catch(() => false))) break;
    await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(300);
  }
  if (ONLY === 'settings') {
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click'); await page.waitForTimeout(1200);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /バトル設定/.test(x.textContent)); if (b) b.click(); });
    await page.locator('[data-battle-num-setting]').first().waitFor({ timeout: 8000 });
    for (const [sw, sh] of SIZES) { await page.setViewportSize({ width: sw, height: sh }); await page.waitForTimeout(500); await page.locator('[data-battle-num-setting]').first().scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(OUT, `setting-${sw}x${sh}-${TAG}.png`) }); }
    await page.locator('[data-battle-num-style="full"]').first().click(); const v = await page.evaluate(() => localStorage.getItem('mh_battle_num_style_v1')); console.log('設定画面で「細かく」を押した後の保存:', v); if (v !== 'full') throw new Error('保存されない');
    await page.setViewportSize({ width: SIZES[0][0], height: SIZES[0][1] });
    for (let i = 0; i < 4 && !(await page.getByRole('button', { name: 'モンヒロバトル' }).first().isVisible().catch(() => false)); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /へ戻る|^←/.test(x.textContent.trim())); if (b) b.click(); }); await page.waitForTimeout(900); }
  }
  await page.getByRole('button', { name: 'モンヒロバトル' }).first().dispatchEvent('click');
  await page.locator(`[data-battle-system="${MODE === 'classic' ? 'systemQuick' : 'systemTactics'}"]`).dispatchEvent('click', {}, { timeout: 15000 });
  if (MODE !== 'classic') {
    await page.locator('[data-battle-mode]').first().waitFor({ timeout: 15000 });
    await page.evaluate(() => { const c = [...document.querySelectorAll('[data-battle-mode="tacticsPro"]')], k = c[Math.floor(c.length / 2)] || c[0]; const b = [...k.querySelectorAll('button')].find((x) => x.textContent.includes('難易度を選ぶ')); if (b) b.click(); });
  }
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('この難易度で挑戦') && !x.disabled); if (b) b.click(); });
  await page.waitForTimeout(1500);
  if (await page.locator('[data-pro-party]').count()) {
    const first = await page.evaluate(() => { const b = document.querySelector('[data-pro-pick-scroll] button[aria-label$="を見る"]'); return b ? b.getAttribute('aria-label').replace(/を見る$/, '') : null; });
    const e = await pickProParty(page, first); if (e) throw new Error(e);
  }
  await page.evaluate(() => { window.__pick = 0; });
  for (let i = 0; i < 45; i++) {
    if (await page.locator('[data-battle-stage]').count()) return;
    await page.evaluate(() => {
      const live = [...document.querySelectorAll('button,article')].filter((x) => x.offsetParent && !x.disabled), pick = (re) => live.find((x) => re.test(x.textContent.trim()));
      const b = pick(/出撃|バトル開始|この編成で|この子で挑む|勇者モンに選ぶ|供モン\d*にする|^決定$|^確定$/) || pick(/^(習得する|強化する)$/) || pick(/新規習得|強化後/) || pick(/^(零|近|中|遠)距離/);
      if (b) { b.click(); return; }
      const m = live.filter((x) => /ライフ\s*\d+ちから|総合力|スエゾー/.test(x.textContent) && x.textContent.trim() !== '詳細を見る'); if (m.length) m[Math.min(window.__pick++, m.length - 1)].click();
    });
    await page.waitForTimeout(900);
  }
  throw new Error('戦いへ入れない: ' + (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 300))));
};

(async () => {
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); let ng = 0;
  try {
    for (const [w, h] of (VIDEO ? SIZES.slice(0, 1) : [SIZES[0]])) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, serviceWorkers: 'block', ...(VIDEO ? { recordVideo: { dir: path.join(OUT, 'raw'), size: { width: w, height: h } } } : {}) });
      const page = await ctx.newPage(), t0 = Date.now(), errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route((u) => u.hostname !== 'localhost', (r) => r.abort());
      await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' })); // 助手の中継(本物の AI)は呼ばない
      await page.addInitScript(() => { const p = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        p('mh_breeder_name', '検査'); p('mh_breeder_icon', '🐣'); p('mh_onboarded', true); p('mh_tutorial_seen_v1', true); p('mh_battle_tutorial_seen_v1', true); p('mh_battle_tutorial_guide_shown_v1', true);
        p('mh_masu_migrated', true); p('mh_inherited_unique_level_compensation_v1', true); p('mh_inherited_unique_level_compensation_pending_v1', false); p('mh_clears_Beginner', 3); p('mh_quick_clears_Beginner', 3); window.__mhSupabaseStubbed = true; });
      await page.addInitScript((v) => { if (!localStorage.getItem('mh_battle_num_style_v1')) localStorage.setItem('mh_battle_num_style_v1', v); }, NUM);
      await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
      await open(page);
      await page.waitForFunction(() => !document.body.innerText.includes('BATTLE START'), { timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(2500);
      // 助手の案内の窓は、数字にかぶるので閉じておく
      for (let i = 0, quiet = 0; i < 16 && quiet < 3; i++) { const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /^(OK|×|✖|✕)$/.test((x.innerText || '').trim()) && x.getClientRects().length); if (b) b.click(); return !!b; }); quiet = hit ? 0 : quiet + 1; await page.waitForTimeout(400); }
      if (!(await page.evaluate(() => !!window.__dd))) throw new Error('窓を足せていない');
      if (ONLY === 'settings') {
        await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /^(メニュー|設定)/.test(x.getAttribute('aria-label') || x.title || '')); if (b) b.click(); }); await page.locator('[data-battle-menu]').waitFor({ timeout: 5000 });
        const seen = await page.evaluate(() => document.querySelector('[data-battle-num-style="full"]').getAttribute('aria-pressed') || document.querySelector('[data-battle-num-style="full"]').className); console.log('戦いの中の「細かく」の印:', seen);
        for (const [sw, sh] of SIZES) { await page.setViewportSize({ width: sw, height: sh }); await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `gear-${MODE}-${sw}x${sh}-${TAG}.png`) }); }
        await page.locator('[data-battle-menu] [data-battle-num-style="short"]').click(); const v = await page.evaluate(() => localStorage.getItem('mh_battle_num_style_v1')); console.log('戦いの中で「短く」を押した後の保存:', v); if (v !== 'short') ng++;
        if (errors.length) { ng++; console.log('例外', errors.slice(0, 3)); } await ctx.close(); continue;
      }
      if (VIDEO) {
        const boost = () => page.evaluate(() => { window.__dd.setDistDmgBonus([2.1e10, 2.1e10, 2.1e10, 2.1e10]); window.__dd.setEnemy((e) => (e && e.maxHp < 1e12 ? { ...e, hp: 5e14, maxHp: 5e14 } : e)); });
        await boost();
        for (let k = 0; k < 8; k++) { if (await page.locator('[data-battle-speed="4"]').count()) break; await page.locator('button[aria-label*="速"],button[aria-label*="倍"]').first().dispatchEvent('click').catch(() => {}); await page.waitForTimeout(150); }
        if (!(await page.locator('[data-battle-speed="4"]').count())) throw new Error('×4 にできない');
        await page.locator('button[aria-label^="AUTO"]').first().dispatchEvent('click');
        const from = (Date.now() - t0) / 1000;
        await page.evaluate(() => { window.__hit = { both: 0, over: 0 }; setInterval(() => { const n = [...document.querySelectorAll('[data-enemy-popup]')], p = document.querySelector('[data-enemy-skill-pill]>div'); if (!n.length || !p) return; window.__hit.both++; const q = p.getBoundingClientRect();
          if (n.some((e) => { const r = e.getBoundingClientRect(), k = r.height * .15; return Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom - k, q.bottom) - Math.max(r.top + k, q.top) > 2; })) window.__hit.over++; }, 100); });
        for (let k = 0; k < SECS * 2; k++) { await boost(); await page.waitForTimeout(500); }
        const hit = await page.evaluate(() => window.__hit); console.log(`敵の技名の札と数字が同時に出た ${hit.both} 回・重なった ${hit.over} 回`); if (hit.over) ng++;
        await ctx.close(); const f = path.join(OUT, `video-${MODE}-${w}x${h}-${TAG}.webm`); fs.renameSync(await page.video().path(), f);
        console.log(`${f} 戦いは ${from.toFixed(1)} 秒から`); continue;
      }
      for (const [sw, sh] of ONLY === 'result' ? [] : SIZES) {
        await page.setViewportSize({ width: sw, height: sh }); await page.waitForTimeout(700);
        for (const [name, n] of [...SCENES, ...(ONLY === 'small' ? [] : [['rush', 107711058026782]])]) {
          await page.evaluate(({ name, n }) => { const d = window.__dd, crit = 'text-yellow-300 text-5xl font-black animate-bounce', hit = 'text-red-400 text-5xl font-black animate-bounce', sum = 'text-white text-3xl font-black';
            d.setDistDmgBonus([n / 1e8, n / 1e8, n / 1e8, 0.5]); d.setEnemy((e) => ({ ...e, hp: n * 3, maxHp: n * 4 }));
            // 重なりやすい知らせ(「ためる！」「このあと◯距離へ」)をいつも出した状態で撮る
            d.setEnemyIntent((i) => { window.__io = window.__io || i; return i && { ...i, type: 'CHARGE', label: 'ためる', notice: 'ためる' }; }); d.setEnemyNextIntent({ type: 'MOVE', targetDist: 2 });
            const hits = name === 'rush' ? [1, .9, .5, .9, 1] : [.55, .45]; let s = 0;
            hits.forEach((r, i) => { const v = Math.floor(n * r); s += v; d.addPopup(i % 2 ? `${v}!!` : `${v}`, 'enemy', i % 2 ? crit : hit); });
            d.addPopup(`合計 ${s}`, 'enemy', sum, `敵に 合計 ${s.toLocaleString()} ダメージ`);
            d.addPopup(`-${Math.floor(n / 7)}`, 'hero', 'text-pink-600 text-4xl font-black'); d.addPopup(`💚 ライフ +${Math.floor(n / 9)}`, 'life', 'text-emerald-400 text-2xl font-black');
          }, { name, n });
          await page.waitForTimeout(800);
          await page.screenshot({ path: path.join(OUT, `${MODE}-${sw}x${sh}-${name}-${TAG}.png`) });
          const bad = await page.evaluate(() => { const out = []; document.querySelectorAll('body *').forEach((e) => { const t = [...e.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join('').trim(); if (!t || !e.getClientRects().length) return; const r = e.getBoundingClientRect();
            if (/\d[\d,]{9,}/.test(t) && t.replace(/\D/g, '').length >= 9 && !e.closest('[data-battle-log-list]') && !/^\d{1,3}(,\d{3}){1,2}( |$)/.test(t)) out.push('長い数 ' + t.slice(0, 40));
            if (/\d/.test(t) && e.closest('[data-enemy-popups],[data-dist-chip],[data-tactics-board-popups],[data-enemy-hp-text]') && (r.left < -1 || r.right > innerWidth + 1)) out.push(`画面の外 ${t.slice(0, 30)} ${Math.round(r.left)}〜${Math.round(r.right)}`); }); return [...new Set(out)]; });
          const px = await page.evaluate(() => { const b = document.querySelector('[data-enemy-popups]'), r = b && b.getBoundingClientRect(); return r ? `敵の段 ${Math.round(r.width)}×${Math.round(r.height)} 字 ${[...b.querySelectorAll('[data-enemy-popup]')].map((e) => Math.round(parseFloat(getComputedStyle(e).fontSize))).join('/')}px` : '札なし'; });
          console.log(`${sw}x${sh} ${name}: ${px}`);
          const over = await page.evaluate(() => { const op = (e) => { let o = 1; for (let x = e; x; x = x.parentElement) o *= Number(getComputedStyle(x).opacity); return o; };
            const box = (e) => { const g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(), k = r.height * .15; return { l: r.left, r: r.right, t: r.top + k, b: r.bottom - k }; };
            const nums = [...document.querySelectorAll('[data-enemy-popup]')].map((e) => ({ t: e.textContent, ...box(e) }));
            const hit = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 2 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 2, out = [];
            // 名指しだと見落とす(「ためる」の星つきの札・画面の直下へ出す吹き出しを見落とした)ので、見えている字とボタンを全部くらべる
            document.querySelectorAll('body *').forEach((e) => { if (e.closest('[data-enemy-popup],[data-boost-critical],[data-battle-log-list],script,style')) return; const text = [...e.childNodes].some((x) => x.nodeType === 3 && x.textContent.trim()); if (!text && e.tagName !== 'BUTTON') return;
              if (!e.getClientRects().length) return; const q = text && e.tagName !== 'BUTTON' ? box(e) : (({ left: l, right: r, top: t, bottom: b }) => ({ l, r, t, b }))(e.getBoundingClientRect()); if (!nums.some((n) => hit(n, q)) || op(e) < .5 || getComputedStyle(e).visibility === 'hidden') return;
              nums.forEach((n) => { if (hit(n, q)) out.push(`${n.t} × ${(e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 14)}`); }); });
            nums.forEach((a, i) => nums.slice(i + 1).forEach((b) => { if (hit(a, b)) out.push(`${a.t} × ${b.t}`); })); return out; });
          if (over.length) { ng++; console.log(`${sw}x${sh} ${name} 重なり: ${over.join(' / ')}`); }
          const tiny = await page.evaluate(() => [...document.querySelectorAll('[data-enemy-popup],[data-battle-num-fit],[data-dist-chip]')].map((e) => ({ t: e.textContent, f: Math.round(parseFloat(getComputedStyle(e).fontSize)) })).filter((x) => x.f < 10).map((x) => `${x.t} ${x.f}px`)); if (tiny.length && NUM === 'full') console.log(`${sw}x${sh} ${name} 10px未満: ${[...new Set(tiny)].join(' / ')}`);
          if (bad.length && NUM !== 'full' || bad.some((x) => /^画面の外/.test(x))) { ng++; console.log(`${sw}x${sh} ${name}: ${bad.join(' / ')}`); }
          await page.waitForTimeout(1900);
        }
      }
      if (ONLY === 'small') { await ctx.close(); continue; }
      // ログ(いちばん狭い幅で折れずに収まるか)
      for (const [sw, sh] of ONLY === 'result' ? [] : SIZES) { await page.setViewportSize({ width: sw, height: sh }); await page.evaluate(() => window.__dd.setShowBattleLog(true)); await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(OUT, `${MODE}-${sw}x${sh}-log-${TAG}.png`) });
        const r = await page.evaluate(() => [...document.querySelectorAll('[data-battle-log-list] li')].map((li) => ({ t: li.textContent, lines: Math.round((li.getBoundingClientRect().height - 14) / (parseFloat(getComputedStyle(li).fontSize) * 1.375)), over: li.scrollWidth > li.clientWidth + 1 })).filter((x) => x.lines > 1 || x.over));
        if (r.length) { ng++; console.log(`${sw}x${sh} ログ: ${JSON.stringify(r.slice(-4))}`); }
        await page.evaluate(() => window.__dd.setShowBattleLog(false)); }
      await page.evaluate(() => { if (window.__io) window.__dd.setEnemyIntent(window.__io); window.__dd.setEnemyNextIntent(null); });
      // WAVE の結果(本物の結果画面を出してから、大きい数へ差し替える)
      await page.setViewportSize({ width: SIZES[0][0], height: SIZES[0][1] });
      await page.evaluate(() => { window.__dd.setDistDmgBonus([5e4, 5e4, 5e4, 5e4]); window.__dd.setEnemy((e) => ({ ...e, hp: 10, maxHp: 10 })); });
      // 1ターンだけオートで戦い、倒した瞬間にオートを切る(切らないと結果を素通りする)
      await page.evaluate(() => { const b = () => document.querySelector('button[aria-label^="AUTO"]'); b().click(); const t = setInterval(() => { const h = document.querySelector('[data-enemy-hp-text]'); if (h && !/^0/.test(h.textContent.trim())) return; const x = b(); if (x && !/OFF/.test(x.getAttribute('aria-label'))) x.click(); else if (x) clearInterval(t); }, 60); });
      await page.getByText('WAVE 与ダメージ').first().waitFor({ timeout: 25000 }).catch(async (e) => { await page.screenshot({ path: path.join(OUT, `stuck-${MODE}-${TAG}.png`) }); throw e; });
      const N = 107711058026782;
      for (const [sw, sh] of SIZES) { await page.setViewportSize({ width: sw, height: sh });
        await page.evaluate((N) => window.__dd.setWaveResult((r) => r && ({ ...r, totalDamage: N, totalAllDamage: N * 4, distDamage: [N * .4, N * .3, N * .2, N * .1].map(Math.floor), totalDistDamage: [N, N * .8, N * .5, N * .3].map(Math.floor), normalGainedDistBonus: [4308, 3231, 21.54, 1.07], gainedDistBonus: [4308, 3231, 21.54, 1.07], newDistBonus: [2178121.844, 19278.86, 123.4, 1.5] })), N);
        await page.waitForTimeout(1600); if (!(await page.getByText('WAVE 与ダメージ').count())) throw new Error('結果の画面が先へ進んだ');
        await page.screenshot({ path: path.join(OUT, `${MODE}-${sw}x${sh}-result-${TAG}.png`) }); }
      // 適性がマイナスの距離(補正+1%・適性-20%)
      if (ONLY === 'result') { await page.setViewportSize({ width: SIZES[0][0], height: SIZES[0][1] }); await page.evaluate(() => { window.__dd.setDistAptPct([-.2, 0, 0, 0]); window.__dd.setWaveResult((r) => ({ ...r, newDistBonus: [.01, .01, .01, .01] })); }); await page.waitForTimeout(500); console.log('適性込合計:', await page.evaluate(() => (document.body.innerText.match(/適性込合計\s*[^\n]*/) || [''])[0])); await page.screenshot({ path: path.join(OUT, `${MODE}-minus-${TAG}.png`) }); }
      if (errors.length) { ng++; console.log('例外', errors.slice(0, 3)); }
      await ctx.close();
    }
  } catch (e) { ng++; console.log(String(e).slice(0, 500)); }
  await browser.close(); server.close();
  console.log(ng ? `NG ${ng}` : 'OK'); process.exit(ng ? 1 : 0);
})();
