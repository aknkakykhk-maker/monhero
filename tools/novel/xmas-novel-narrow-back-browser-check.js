#!/usr/bin/env node
// モンヒロ事件簿の、せまい画面での文字切れ・重なりと、ブラウザの「戻る」を、実際のブラウザで確かめる(2026-12-26 の点検)。
//
//   node tools/novel/xmas-novel-narrow-back-browser-check.js        (SHOTS=<フォルダ> で撮影も残す)
//
//   ① 台詞の行(招待状の宛名を読む行)の字が、文の箱の内側に収まる
//   ② 事件のページの「序章を読む」で、場面の説明の帯が画面の外へ出ず、下の窓にも重ならない(横 844×390・縦 320×568)
//   ③ 「綴じた結末」の題に、栞(7本)が重ならない。事件のページから開いた時と、読んでいる途中のメニューから開いた時の両方
//   ④ ブラウザの「戻る」は、いちばん前の窓 → 開いている頁 → 読んでいる画面 → 事件のページ → 事件の一覧 の順。後ろの画面だけが動かない。読んでいた所は変わらない
//   ⑤ 「ほかの探偵たち」で結末の総数だけ取れなかった時、「もう1度読みこむ」で取り直せる
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOTS = process.env.SHOTS || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const run = async ([w, h]) => {
    const tag = `${w}×${h}`;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(10000);
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    const shot = async (n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${n}-${w}.png`) }); } };
    let kindsDown = true; // ⑤ 結末の総数だけ取れない間
    await page.route((u) => u.hostname !== 'localhost', (r) => {
      const url = r.request().url(), json = (b) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(b) });
      if (/xmas_novel_end_ids/.test(url)) return kindsDown ? r.abort() : json([{ end_id: 'END-G', kind: 'good' }, { end_id: 'END-B', kind: 'bad' }]);
      if (/xmas_novel_rank_mine/.test(url)) return json({ ok: true, ends: 1, place_ends: 1, perfect: 0, plays: 1 });
      return json([]);
    });
    await page.addInitScript(() => {
      const put = (k, v) => { if (localStorage.getItem(k) == null) localStorage.setItem(k, JSON.stringify(v)); };
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣');
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1']) put(k, true);
      put('mh_inherited_unique_level_compensation_pending_v1', false);
    });
    for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[f]());
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 8; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
    }
    // 招待状の宛名を読む行の手前・結末を全部綴じた保存(栞7本)
    await page.evaluate(() => {
      const S = XMAS_NOVEL_SCRIPT; let cur = null;
      for (const sc of S.scenes) { const i = (sc.rows || []).findIndex((r) => r.id === '0-28'); if (i >= 0) cur = { scene: sc.id, idx: i, flags: { f_A1: 1, f_DET: 0 }, clues: [], ans: {}, panel: {} }; }
      const endings = [...new Set(S.scenes.filter((x) => x.ending).map((x) => x.ending.id))];
      localStorage.setItem('mh_xmas_novel_v1', JSON.stringify({ v: 1, cur, read: ['x'], endings, endAt: {}, first: {}, snaps: {} }));
    });
    await page.evaluate(() => { const b = document.querySelector('[data-hr-case],[data-home-casebook]'); if (b) b.click(); });
    await page.locator('[data-casebook-case]').first().dispatchEvent('click');
    const wait = (ms = 700) => page.waitForTimeout(ms);
    const state = () => page.evaluate(() => {
      const q = (s) => !!document.querySelector(s);
      const back = (document.querySelector('[data-casebook]') || { dataset: {} }).dataset.casebook || '';
      const front = !q('[data-xmas-novel-host]') ? 'なし' : q('[data-xmas-novel-ending-file],[data-xmas-novel-ending-gate]') ? '結末の窓' : q('[data-xmas-novel-ending-list]') ? '結末' : q('[data-xmas-novel-sheet]') ? '窓' : q('[data-xmas-novel-readbar]') ? '読書' : '題';
      return `${front}/${back}`;
    });
    const back = async () => { await page.goBack({ waitUntil: 'commit', timeout: 3000 }).catch(() => {}); await wait(900); return state(); };
    const ribbons = () => page.evaluate(() => {
      const R = document.createRange(); R.selectNodeContents(document.querySelector('.mh-nve-ttl'));
      const t = R.getBoundingClientRect(), rs = [...document.querySelectorAll('.mh-nve-ribbons span')].map((x) => x.getBoundingClientRect());
      return { n: rs.length, hit: rs.filter((r) => r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top).length, out: rs.filter((r) => r.right > innerWidth || r.left < 0).length };
    });
    // ③ 事件のページから
    await page.locator('[data-casebook-page="endings"]').dispatchEvent('click'); await wait();
    const r1 = await ribbons();
    check(`③ ${tag}: 事件のページから開いた「綴じた結末」の題に栞が重ならない`, r1.n === 7 && !r1.hit && !r1.out, JSON.stringify(r1));
    await shot('ends');
    // ④ 結末の窓 → 結末の頁 → 事件のページ
    await page.locator('.mh-nve-pgs button').first().dispatchEvent('click'); await wait(400);
    const b0 = [await state(), await back(), await back()].join(' → ');
    check(`④ ${tag}: 結末の窓 → 綴じた結末 → 事件のページ`, b0 === '結末の窓/file → 結末/file → なし/file', b0);
    // ① 台詞の行
    await page.locator('[data-casebook-open]').dispatchEvent('click'); await page.locator('[data-xmas-novel-text]').waitFor(); await wait(2200);
    const fit = await page.evaluate(() => { const t = document.querySelector('[data-xmas-novel-text]'), b = t.getBoundingClientRect(); return { text: t.innerText.replace(/\s/g, '').slice(0, 12), box: Math.round(b.right), right: Math.round(Math.max(...[...t.querySelectorAll('[data-nv-keep]')].map((e) => e.getBoundingClientRect().right))) }; });
    check(`① ${tag}: 台詞の字が文の箱の内側に収まる`, fit.right <= fit.box + 1, JSON.stringify(fit));
    await shot('line');
    // ③④ 読書 → メニュー → 結末
    const saved = () => page.evaluate(() => { const c = JSON.parse(localStorage.getItem('mh_xmas_novel_v1')).cur; return `${c.scene}:${c.idx}`; });
    const at = await saved();
    await page.locator('[data-xmas-novel-menu]').dispatchEvent('click'); await wait(400);
    await page.locator('[data-xmas-novel-menu-endings]').dispatchEvent('click'); await wait();
    const r2 = await ribbons();
    check(`③ ${tag}: 読んでいる途中から開いた「綴じた結末」の題に栞が重ならない`, r2.n === 7 && !r2.hit && !r2.out, JSON.stringify(r2));
    await shot('ends-read');
    const b1 = [await state(), await back()].join(' → ');
    await page.locator('[data-xmas-novel-menu]').dispatchEvent('click'); await wait(400);
    const b2 = [await state(), await back(), await back()].join(' → ');
    check(`④ ${tag}: 結末 → 読書、メニュー → 読書 → 事件のページ`, b1 === '結末/file → 読書/file' && b2 === '窓/file → 読書/file → なし/file', `${b1}、${b2}`);
    check(`④ ${tag}: 「戻る」で閉じても、読んでいた所が残る`, (await saved()) === at, `${at} → ${await saved()}`);
    // ⑤ 総数だけ取れない
    await page.locator('[data-casebook-page="ranking"]').dispatchEvent('click');
    const again = page.locator('[data-xmas-novel-rank-again]');
    await again.waitFor().catch(() => {});
    await page.waitForFunction(() => !/読みこんで/.test(document.querySelector('[data-xmas-novel-rank-me]').innerText)).catch(() => {});
    const me = () => page.locator('[data-xmas-novel-rank-me]').innerText();
    const m0 = await me(), had = await again.count() > 0;
    kindsDown = false;
    if (had) await again.dispatchEvent('click');
    await wait(1200);
    const m1 = await me();
    check(`⑤ ${tag}: 総数が取れない時に「もう1度読みこむ」が出て、押すと総数が出る`, had && /\/？/.test(m0) && /\/2/.test(m1) && await again.count() === 0, `${m0.replace(/\s+/g, ' ')} → ${m1.replace(/\s+/g, ' ')}`);
    await page.locator('[data-xmas-novel-rank-back]').dispatchEvent('click'); await wait(400);
    // ② 序章の帯
    await page.locator('[data-casebook-prologue]').dispatchEvent('click');
    await page.locator('[data-event-story]').waitFor(); await wait(1500);
    await page.locator('[data-story-opening-card]').dispatchEvent('click').catch(() => {}); await wait(600);
    const bad = []; let bands = 0, last = '';
    for (let i = 0; i < 120; i++) {
      const s = await page.evaluate(() => {
        if (!document.querySelector('[data-event-story]') || document.querySelector('[data-story-ending]')) return null;
        for (const a of document.getAnimations()) try { a.finish(); } catch (e) { /* 終わらない動き */ }
        const bn = document.querySelector('[data-story-banner]'), sh = document.querySelector('[data-story-sheet]').getBoundingClientRect(), r = bn && bn.getBoundingClientRect();
        return { k: (document.querySelector('[data-story-body]>p:last-child') || {}).innerText || '', t: bn ? bn.innerText.replace(/\s/g, '').slice(0, 12) : '', top: r && Math.round(r.top), bot: r && Math.round(r.bottom), sheet: Math.round(sh.top) };
      });
      if (!s) break;
      if (s.t && s.k !== last) { bands++; if (s.top < 0 || s.bot > s.sheet) bad.push(`${s.k} ${s.t} ${s.top}〜${s.bot}(窓 ${s.sheet})`); if (/^招待状/.test(s.t)) await shot('band'); }
      last = s.k;
      await page.locator('[data-story-buttons] button').last().dispatchEvent('click'); await page.waitForTimeout(110);
    }
    check(`② ${tag}: 序章の場面の説明の帯(${bands}行)が、画面の外へ出ず窓にも重ならない`, bands >= 8 && !bad.length, bad.join(' | '));
    check(`${tag}: 実行時エラーが無い`, !errors.length, errors.slice(0, 2).join(' / '));
    await ctx.close();
  };
  try { await Promise.all([[320, 568], [390, 844], [844, 390]].map(run)); } finally { await browser.close(); server.close(); }
  if (failed) { console.log(`NG ${failed}件`); process.exit(1); }
  console.log('OK: 事件簿のせまい画面と「戻る」');
})().catch((e) => { console.error(e); process.exit(1); });
