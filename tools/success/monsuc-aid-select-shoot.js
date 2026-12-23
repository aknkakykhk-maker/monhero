#!/usr/bin/env node
// モンサクの「どの助手と育てる?」(3 助手)の画面のそろえを実ブラウザで確かめ、止め絵を撮る(r1205-003・追記1)。2026-12-05 クラフト
//   ① みゅあ・あつ・ききのどれを選んでも、見出し・助手ごとの違い・助手の効き・組み合わせ・初めの親密度・話・台詞が同じ順で出て、
//      絵と見出しの箱の高さ・「助手ごとの違い」の欄の位置が同じ
//   ② 助手を替えたら枠の中が先頭へ戻る(下まで送ってから替えても途中から出ない)
//   ③ トレーニングの組み合わせの札の絵と字の縦の中心がそろう(1px 以内)・札の幅が列ごとにそろう
//   ④ 「くらべる」で3人を横に並べた表が開き、顔を押すとその助手になって閉じる
//   ⑤ 390×844 と 320×568 でページのエラーが出ない
//   ⑥ 枠の上に特色の札(特別な力の名前と短い言葉)が3人とも出て、押すと詳細ページ(使い方・絵・得意苦手・効き・組み合わせ)が開き、閉じるで戻る(r1205-017)
//   ⑦ 詳細ページの左上に「← 戻る」があり隠れていない・本文の最後が下の固定のボタンより上まで送れる・iPhone 13 を真似て指のタップで戻れ、選んだ助手は変わらない(r1205-060)
// 使い方: node tools/success/monsuc-aid-select-shoot.js(SHOT_DIR=<フォルダ> で撮影)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
}
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
const SEED = () => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', '検査ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true);
  set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_inherited_unique_level_compensation_v1', true); set('mh_inherited_unique_level_compensation_pending_v1', false);
  set('mh_unlocked_monsters', ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Undine', 'Kyubi', 'Hare']);
  // β版の話と説明は見たことにする(この検査は助手の選び方だけを見る)
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
  set('mh_monsuc_beta_v1', { v: 1, seen });
  localStorage.setItem('mh_monsuc_dbg_kiki_v1', '1'); // あつ・ききも選べる(β3 の公開のあとは誰でも)
  window.__mhSupabaseStubbed = true;
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) }); };
const AIDS = [['mua', 'みゅあ'], ['atsu', 'あつ'], ['kiki', 'きき']];

const run = async (browser, port, vw, vh, device) => {
  const tag = device ? device.replace(/\s+/g, '') : `${vw}x${vh}`;
  const { devices } = require('playwright');
  const ctx = await browser.newContext(device ? { ...devices[device] } : { viewport: { width: vw, height: vh }, deviceScaleFactor: SHOT_DIR ? 2 : 1, hasTouch: true });
  if (device) ({ width: vw, height: vh } = devices[device].viewport);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await page.addInitScript(SEED);
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
  await passTitle(page, { timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
  for (let i = 0; i < 6; i++) {
    const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
    if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
    await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
  }
  await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
  await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
  await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
  await page.locator('footer button[aria-label=""]').dispatchEvent('click');
  await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
  const entry = page.locator('[data-debug-monhero-success]');
  await entry.evaluate((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
  await entry.dispatchEvent('click');
  await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 });
  await page.waitForTimeout(400);
  await clickText(/新しく育成を(?:始|はじ)める/); await page.waitForTimeout(300);
  await page.waitForSelector('[data-msx-scenario]', { timeout: 10000 }).catch(() => {});
  await click('[data-msx-scenario-next]');
  for (let i = 0; i < 6 && !(await page.$('.v-faces')); i++) { await page.waitForTimeout(250); if (!(await click('.msx .v-ft button.go:not([disabled])'))) break; }
  check(`${tag}: 助手の段まで進める`, !!(await page.$('.v-faces')));
  const pickAid = async (name) => { await page.evaluate((n) => { const b = [...document.querySelectorAll('.v-faces button')].find((x) => x.querySelector('img') && x.querySelector('img').alt === n); if (b) b.click(); }, name); await page.waitForTimeout(500); };
  const measure = () => page.evaluate(() => {
    const box = document.querySelector('.v-aidbox'); if (!box) return null;
    const top = box.getBoundingClientRect().top - box.scrollTop;
    const at = (sel) => { const e = box.querySelector(sel); return e ? Math.round(e.getBoundingClientRect().top - top) : null; };
    // 「助手の効き」の欄は助手ごとに字数が違う(あつは朝の積み重ね・あつ流の文が長い)ので、その高さの差は引いて、組み合わせの位置を比べる
    const effEl = [...box.querySelectorAll(':scope > .v-kv')].find((k) => /^助手の効き/.test((k.innerText || '').trim()));
    const effH = effEl ? Math.round(effEl.getBoundingClientRect().height) : 0;
    const heads = [...box.querySelectorAll(':scope > .v-kv > b, :scope > .v-kv .v-aidsum-h > b')].map((b) => b.innerText.trim());
    const tags = [...box.querySelectorAll('[data-msx-train-combo] .v-ctag')].map((t) => { const i = t.querySelector('.v-ci').getBoundingClientRect(); const n = t.querySelector('.v-cn').getBoundingClientRect(); return { d: Math.abs((i.top + i.height / 2) - (n.top + n.height / 2)), w: Math.round(t.getBoundingClientRect().width), x: Math.round(t.getBoundingClientRect().left) }; });
    const fs = (sel) => { const e = box.querySelector(sel); return e ? getComputedStyle(e).fontSize : null; };
    return { scroll: box.scrollTop, sc: at('.v-sc-aid'), sum: at('.v-aidsum'), combo: at('[data-msx-train-combo]') - effH, scH: Math.round(box.querySelector('.v-sc-aid').getBoundingClientRect().height), heads, iconGap: Math.max(...tags.map((t) => t.d)), cols: [0, 1, 2].map((c) => [...new Set(tags.filter((_, j) => j % 3 === c).map((t) => t.x))].length), font: [fs('.v-sclead'), fs('.v-kvsub'), fs('.v-aidv')].join('/') };
  });
  const got = {};
  for (const [id, name] of AIDS) {
    await page.evaluate(() => { const b = document.querySelector('.v-aidbox'); if (b) b.scrollTop = b.scrollHeight; }); // 下まで送ってから替える
    await pickAid(name);
    const m = await measure(); got[id] = m;
    check(`${tag} ${name}: 替えたら枠の中が先頭(scrollTop 0)`, m && m.scroll === 0, String(m && m.scroll));
    check(`${tag} ${name}: 組み合わせの札の絵と字の縦の中心がそろう(1px 以内)`, m && m.iconGap <= 1, String(m && m.iconGap.toFixed(2)));
    check(`${tag} ${name}: 組み合わせの札が3列にそろう`, m && m.cols.every((n) => n === 1), JSON.stringify(m && m.cols));
    const feat = await page.evaluate((a) => { const f = document.querySelector(`[data-msx-aid-feat="${a}"]`); if (!f) return null; const r = f.getBoundingClientRect(); return { t: f.innerText.replace(/\s+/g, ' '), vis: r.bottom <= innerHeight, wide: f.scrollWidth <= f.clientWidth + 1 }; }, id);
    check(`${tag} ${name}: 特色の札が見える位置に出る`, feat && feat.vis && feat.wide && /詳しく/.test(feat.t), feat && feat.t);
    if (device) await page.tap(`[data-msx-aid-feat="${id}"]`); else await click(`[data-msx-aid-feat="${id}"]`);
    await page.waitForTimeout(400);
    // 戻るは見出しの左上にあり、何にも隠れていない(r1205-060 社長の実機「戻るがない」)
    const back = await page.evaluate(() => { const b = document.querySelector('[data-msx-aid-detail] [data-msx-aid-detail-close]'); if (!b) return null; const r = b.getBoundingClientRect(); const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); const hd = b.closest('.v-aiddt-hd'); return { t: b.innerText.trim(), h: Math.round(r.height), hit: !!top && b.contains(top), inHead: !!hd, left: r.left < innerWidth / 2 }; });
    check(`${tag} ${name}: 詳細ページの左上に「← 戻る」(44px 以上・隠れていない)`, back && /戻る/.test(back.t) && back.h >= 44 && back.hit && back.inHead && back.left, JSON.stringify(back));
    const dt = await page.evaluate((a) => { const d = document.querySelector(`[data-msx-aid-detail="${a}"]`); if (!d) return null; const sh = d.querySelector('.msx-sheet'); return { t: d.innerText.replace(/\s+/g, ' '), imgs: d.querySelectorAll('.v-aiddt-pics img').length, fit: sh.scrollWidth <= sh.clientWidth + 1 }; }, id);
    check(`${tag} ${name}: 詳細ページに使い方・絵・得意苦手・効き・組み合わせ`, dt && /特別な力の使い方/.test(dt.t) && dt.imgs >= 1 && /得意/.test(dt.t) && /助手の効き/.test(dt.t) && /組み合わせ/.test(dt.t) && dt.fit, dt && `${dt.imgs}枚`);
    await shot(page, `aid-${tag}-${id}-detail`);
    await page.evaluate(() => { const b = document.querySelector('[data-msx-aid-detail] .msx-dt-body'); if (b) b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(500);
    await shot(page, `aid-${tag}-${id}-detail-bottom`);
    // 本文の最後が、画面の下に固定の「〜編にする」の高さ(52px)より上まで送れる(iPhone で固定のボタンが重なっても読める)
    const tail = await page.evaluate(() => { const b = document.querySelector('[data-msx-aid-detail] .msx-dt-body'); const last = b && [...b.children].pop(); if (!last) return null; const ft = document.querySelector('.msx .v-ft'); const fh = ft ? ft.getBoundingClientRect().height : 52; return { gap: Math.round(b.getBoundingClientRect().bottom - last.getBoundingClientRect().bottom), fh: Math.round(fh) }; });
    check(`${tag} ${name}: 本文の最後が下の固定のボタンの高さより上まで送れる`, tail && tail.gap >= tail.fh, JSON.stringify(tail));
    const before = await page.evaluate(() => { const b = document.querySelector('.v-aidbox'); return b && b.getAttribute('data-msx-aid-box'); });
    if (device) await page.tap('[data-msx-aid-detail-close]'); else await click('[data-msx-aid-detail-close]');
    await page.waitForTimeout(300);
    const afterAid = await page.evaluate(() => { const b = document.querySelector('.v-aidbox'); return b && b.getAttribute('data-msx-aid-box'); });
    check(`${tag} ${name}: 戻るで一覧へ戻り、選んだ助手は変わらない`, !(await page.$('[data-msx-aid-detail]')) && afterAid === before && afterAid === id, `${before} → ${afterAid}`);
    await shot(page, `aid-${tag}-${id}-top`);
    await page.evaluate(() => { const b = document.querySelector('.v-aidbox'); if (b) b.scrollTop = b.scrollHeight; }); await page.waitForTimeout(200);
    await shot(page, `aid-${tag}-${id}-bottom`);
    await page.evaluate(() => { const b = document.querySelector('.v-aidbox'); if (b) b.scrollTop = 0; });
  }
  const ref = got.mua;
  for (const [id, name] of AIDS.slice(1)) {
    const m = got[id];
    check(`${tag} ${name}: 見出しの並びがみゅあと同じ`, m && ref && m.heads.join('|') === ref.heads.join('|'), m && m.heads.join('|'));
    check(`${tag} ${name}: 絵と見出しの箱・違いの欄の位置がみゅあと同じ`, m && ref && m.sc === ref.sc && m.scH === ref.scH && m.sum === ref.sum, m && `${m.sc}/${m.scH}/${m.sum} vs ${ref.sc}/${ref.scH}/${ref.sum}`);
    if (vw >= 375) check(`${tag} ${name}: 組み合わせの位置がみゅあと同じ(±2px)`, m && ref && Math.abs(m.combo - ref.combo) <= 2, m && `${m.combo} vs ${ref.combo}`);
    check(`${tag} ${name}: 字の大きさがみゅあと同じ`, m && ref && m.font === ref.font, m && m.font);
  }
  // くらべる
  check(`${tag}: 「くらべる」がある`, await click('[data-msx-aid-compare-open]'));
  await page.waitForTimeout(400);
  const cmp = await page.evaluate(() => { const g = document.querySelector('[data-msx-aid-compare] .v-cmp-grid'); return g ? g.innerText.replace(/\s+/g, ' ') : ''; });
  check(`${tag}: くらべる表に3人・難しさ・特別な力・得意・苦手`, /みゅあ/.test(cmp) && /あつ/.test(cmp) && /きき/.test(cmp) && /難しさ/.test(cmp) && /キラキラ声援/.test(cmp) && /あつ流アレンジ/.test(cmp) && /一撃入魂/.test(cmp) && /得意/.test(cmp) && /苦手/.test(cmp), cmp.slice(0, 120));
  const fit = await page.evaluate(() => { const s = document.querySelector('[data-msx-aid-compare] .msx-sheet'); return s ? s.scrollWidth <= s.clientWidth + 1 : false; });
  check(`${tag}: くらべる表が横にはみ出さない`, fit);
  await shot(page, `aid-${tag}-compare`);
  await click('[data-msx-aid-compare-pick="atsu"]'); await page.waitForTimeout(300);
  const after = await page.evaluate(() => ({ open: !!document.querySelector('[data-msx-aid-compare]'), aid: (document.querySelector('.v-aidbox') || {}).getAttribute ? document.querySelector('.v-aidbox').getAttribute('data-msx-aid-box') : null }));
  check(`${tag}: 表で顔を押すとその助手になって閉じる`, !after.open && after.aid === 'atsu', JSON.stringify(after));
  check(`${tag}: ページのエラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / '));
  await ctx.close();
};

(async () => {
  const server = await serve(); const port = server.address().port;
  let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  try { await run(browser, port, 390, 844); await run(browser, port, 320, 568); await run(browser, port, 0, 0, 'iPhone 13'); } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG monsuc-aid-select-shoot: ${failed} 件` : 'OK monsuc-aid-select-shoot: すべて');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
