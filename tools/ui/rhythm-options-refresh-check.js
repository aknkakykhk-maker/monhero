#!/usr/bin/env node
// モンヒロビートの新しいオプション(全画面の一新 F組・42-refresh-f-options.jsx)を、本物の画面で確かめる。
//
//   node tools/ui/rhythm-options-refresh-check.js          (SHOT_DIR=… で止め絵も撮る)
//
// 【なぜ要るか】2026-12-22 社長「モンビーのオプションも使いづらいから改良してね」で、画面の形を作り直した。
//   この画面は、iPhone の横で「かぶっていて戻れない」が前に2度起きている(台帳 r1119-147)。今の形を見張る検査は
//   rhythm-options-reach-check.js。新しい形は画面の数が増えた(最初の画面・細かい板・棚・棚の中)ので、別に見張る。
//
// 見るもの(機種 SE 375×667 / 14 390×844 安全域つき / 小さい 320×568 × 縦・横・🔄横90°・🔄横270°):
//   ① どの画面でも「戻る」と「保存」の真ん中を押すと届き、「戻る」は状態表示・ホームバーの下に入っていない
//   ② 最初の画面の8つの石・「−」「＋」・数字・「詳しい設定」が全部届き、44px 以上ある。判定ラインを下端・上端まで動かしても届く
//   ②-2 棚では「最初の設定に戻す」も届き、上下の帯の上に中身が出てこない(今までの形の rhythm-options-reach-check.js と同じ見方)
//   ③ 棚の行はいちばん下まで送れて、下のボタンに隠れない。いまの項目が1つも欠けない(「そのほか」の棚が空)
//   ④ 「＋」は、押すと1つ・押し続けると速く変わる。前の名前(レーンカバー・ノーツサイズ)でも探せる
//   ④-2 細かい板を開いても、見本の叩く線が板に隠れない
//   ④-3 どの行の説明(「?」・一言・選んだ物の一言)にも、この画面に無い前の名前(演出量・描画方式など)が出てこない
//   ⑤ 見本(本物の演奏画面)が動いていて、閉じた時・裏へ回した時は必ず外れる。座標の部品も元へ戻る
//   ⑥ 保存しても、保存される項目の名前は増えも減りもしない。スライダーにフォーカスを残したままページがずれても、保存で戻る
//   ⑦ 実行時エラーが出ない
// run-checks-timeout: 420
'use strict';
const { eachPage } = require('../browser/each-page');
const http = require('http');
const path = require('path');
const fs = require('fs');
const quiet = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const { setSafeArea } = require(path.resolve(__dirname, '..', 'browser/stable-shot'));
const root = path.resolve(__dirname, '..', '..');
let PORT = Number(process.env.PORT || 0); // 決めなければ空いている番号(小分けを並べて回してもぶつからないように)
const SHOT_DIR = process.env.SHOT_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => { PORT = server.address().port; resolve(server); });
});
let failed = 0, cases = 0;
const problems = [];
const check = (name, ok, detail = '') => { cases++; if (!ok) { failed++; problems.push(`NG: ${name}${detail ? ` — ${detail}` : ''}`); } return ok; };
const seed = () => {
  localStorage.setItem('mh_home_refresh_preview_proto', '1'); // 公開の印が入の見た目で開く
  if (sessionStorage.getItem('__roSeeded')) return;
  sessionStorage.setItem('__roSeeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger']); put('mh_clears_Beginner', 3); put('mh_quick_clears_Beginner', 3);
};
const PARTS = require('../ci/parts').pick(['w375', 'w390', 'w320']); // CI の台は機種ごとの小分けで回す(1本では混んだ台で500秒近い・2026-12-26)。手で打つときは全部
const ALL_DEVICES = [
  { name: 'SE', w: 375, h: 667, safe: { top: 0, bottom: 0 } },
  { name: '14', w: 390, h: 844, safe: { top: 47, bottom: 34 } },
  { name: '小さい', w: 320, h: 568, safe: { top: 20, bottom: 0 } },
];
const DEVICES = ALL_DEVICES.filter((d) => PARTS.includes(`w${d.w}`));
// 前の設定の画面にだけある名前・書き方。新しい画面の説明に出たら、読む人がどの項目か分からない
const OLD_WORDS = ['描画方式', '視点演出', '道の演出', '盛り上がりの光', '押したときの光', 'コンボの節目', '判定の演出', 'ライブ背景', 'タップ音量', 'BGM音量', '軽量モード', '演出量', 'レーンカバー', '自己ベスト比', 'フルコンボ表示', 'ノーツサイズ', 'タイミング調整', '判定文字表示', 'タップ時の振動', '見た目のおまかせ', '両サイドのマスモン｜', 'FAST/SLOW表示', '画質', '「ON」', '「OFF」', '既定はON', '既定はOFF', 'ONに', 'OFFに', 'ONの', 'OFF の', 'OFF に'];
const VIEWS = [{ name: '縦', land: false, rot: 0 }, { name: '横', land: true, rot: 0 }, { name: '🔄横90', land: false, rot: 90 }, { name: '🔄横270', land: false, rot: 270 }];

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    await eachPage(DEVICES.flatMap((d) => VIEWS.map((v) => [d, v])), async ([dev, view]) => {
      const tag = `${dev.name}${view.name}`, w = view.land ? dev.h : dev.w, h = view.land ? dev.w : dev.h;
      const safe = view.land ? { top: 0, bottom: dev.safe.bottom ? 21 : 0, left: dev.safe.top, right: dev.safe.top } : { ...dev.safe, left: 0, right: 0 };
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      const fatal = []; page.on('pageerror', (e) => fatal.push(e.message));
      await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed());
      await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
      // 切り欠きは、ブラウザの本物の env(safe-area-inset-*) を差し替えて入れる(2026-12-23)。検査用の変数 --mh-safe-* だけだと、実機で画面全体を下げている body の余白が動かず、実機と違う姿を測っていた
      if (!(await setSafeArea(page.context(), page, safe))) throw new Error('このブラウザは切り欠きをまねられません');
      await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
      await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
      const wait = (ms) => page.waitForTimeout(ms);
      const cp = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
      const beat = () => page.evaluate(() => !![...document.querySelectorAll('button')].find((x) => x.offsetParent && /モンヒロビート/.test(`${x.getAttribute('aria-label') || ''} ${x.innerText || ''}`)));
      for (let i = 0; i < 120 && !(await beat()); i++) { const top = page.getByRole('button', { name: 'トップ画面へ進む' }); if (await top.isVisible().catch(() => false)) await top.dispatchEvent('pointerdown').catch(() => {}); await cp(); await wait(500); }
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /モンヒロビート/.test(`${x.getAttribute('aria-label') || ''} ${x.innerText || ''}`)); if (b) b.click(); });
      await wait(2200); for (let i = 0; i < 4 && await cp(); i++) await wait(300);
      if (view.rot) { await page.evaluate((r) => RHYTHM_VIEW_ROTATION.set(r), view.rot); await wait(800); }
      await page.evaluate(() => { window.__rot0 = [RHYTHM_VIEW_ROTATION.rectOf, RHYTHM_VIEW_ROTATION.point, RHYTHM_VIEW_ROTATION.unpoint]; document.querySelector('[data-rhythm-mode-options]')?.click(); });
      await wait(1200);
      if (!check(`[${tag}] 新しいオプションが開く`, await page.evaluate(() => !!document.querySelector('main[data-rhythm-options][data-rbto]')))) { await page.close(); return; }
      const shot = async (name) => { if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${tag}-${name}.png`) }); } };
      // その印の部品の真ん中を押したら届くか。44px 以上か。「戻る」が安全域の内側か
      const reach = (list, min = 0) => page.evaluate(({ list, min, sf, rot }) => {
        const out = [];
        for (const [name, sel] of list) {
          const el = document.querySelector(sel); if (!el) { out.push(`${name}: 無い`); continue; }
          const q = el.getBoundingClientRect();
          // 真ん中だけだと、半分隠れていても通ってしまう(2026-12-22 に切り欠きのある機種で「＋」が見本に半分隠れていた)。四隅の内側も見る
          for (const [fx, fy, at] of [[.5, .5, '真ん中'], [.2, .25, '左上'], [.8, .25, '右上'], [.2, .75, '左下'], [.8, .75, '右下']]) {
            const t = document.elementFromPoint(q.left + q.width * fx, q.top + q.height * fy);
            if (!(t && (t === el || el.contains(t)))) { out.push(`${name}の${at}: 上に ${t ? `${t.tagName}.${String(t.className).slice(0, 30)}` : '何も無い'}`); break; }
          }
          if (min && Math.min(q.width, q.height) < min - .5) out.push(`${name}: ${Math.round(q.width)}×${Math.round(q.height)}px`);
        }
        const b = document.querySelector('main[data-rbto] .rbto-back').getBoundingClientRect();
        if (rot === 90 && b.top < sf.top) out.push('戻る: 状態表示の下');
        if (rot === 270 && b.bottom > innerHeight - sf.bottom) out.push('戻る: ホームバーの下');
        if (!rot && (b.top < sf.top || b.left < sf.left)) out.push('戻る: 状態表示か切り欠きの下');
        return out;
      }, { list, min, sf: safe, rot: view.rot });
      const BACK = [['戻る', 'main[data-rbto] .rbto-back'], ['保存', '[data-rhythm-options-save]']];
      // 棚の画面は「最初の設定に戻す」も。上下の帯の上を細かく押して、送る中身が1か所も出てこないかも見る(今までの形の rhythm-options-reach-check.js の①②と同じ見方)
      const SHELF = [...BACK, ['最初の設定に戻す', '[data-rhythm-options-actions] .rbto-more']];
      const bands = () => page.evaluate(() => { const out = [], m = document.querySelector('main[data-rbto]');
        for (const [name, el] of [['見出しの帯', m.querySelector(':scope>header')], ['下のボタンの帯', m.querySelector('[data-rhythm-options-actions]')]]) { const q = el.getBoundingClientRect(); let bad = '';
          for (let i = 1; i < 12 && !bad; i++) for (let j = 1; j < 5 && !bad; j++) { const e = document.elementFromPoint(q.left + (q.width * i) / 12, q.top + (q.height * j) / 5); if (e && e.closest('[data-rhythm-options-scroll]')) bad = `${name}: 中身が出ている(${e.tagName}.${String(e.className).slice(0, 40)})`; }
          if (bad) out.push(bad); } return out; });
      const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, sel);
      const value = () => page.evaluate(() => document.querySelector('.rbto-value').textContent);
      // ② 最初の画面
      const stones = await page.evaluate(() => [...document.querySelectorAll('[data-rbto-stone]')].map((b) => b.dataset.rbtoStone));
      check(`[${tag}] 石は8つ`, stones.length === 8, stones.join(','));
      const top = await reach([...BACK, ...stones.map((id) => [`石 ${id}`, `[data-rbto-stone="${id}"]`]), ['−', '[data-rbto-minus]'], ['＋', '[data-rbto-plus]'], ['数字', '.rbto-value'], ['詳しい設定', '[data-rbto-more]'], ['見本', '.rbto-cover']], 42);
      check(`[${tag}・最初の画面] 全部押せる`, top.length === 0, top.join(' / ')); await shot('最初');
      // ⑤ 見本が動いている
      let live = false; for (let i = 0; i < 40 && !live; i++) { live = await page.evaluate(() => !!document.querySelector('.rbto-live [data-rhythm-tap-test]') && !!(window.__mhTestHooks && window.__mhTestHooks.rhythmSongMs && window.__mhTestHooks.rhythmSongMs() > 0)); if (!live) await wait(250); }
      check(`[${tag}] 見本の曲が流れる`, live);
      const fits = await page.evaluate(() => { const V = RHYTHM_VIEW_ROTATION, area = document.querySelector('.rbto-live [data-rhythm-play-area]'), m = document.querySelector('main[data-rbto]'); const r = area && V.rectOf(area); return r ? [Math.round(r.width), Math.round(r.height), m.offsetWidth, m.offsetHeight] : null; });
      check(`[${tag}] 見本の中の部品は、縮める前の大きさで測れる`, !!fits && Math.abs(fits[0] - fits[2]) <= 2 && fits[1] > fits[3] * .6 && fits[1] <= fits[3] + 2, JSON.stringify(fits));
      // ④ 押すと1つ・押し続けると速く
      const press = async (sel, ms) => { await page.evaluate((s) => document.querySelector(s).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 7, pointerType: 'touch' })), sel); await wait(ms); await page.evaluate((s) => document.querySelector(s).dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 7, pointerType: 'touch' })), sel); await wait(120); };
      const v0 = Number(await value()); await press('[data-rbto-plus]', 60); const v1 = Number(await value()); await press('[data-rbto-plus]', 1400); const v2 = Number(await value());
      check(`[${tag}] ＋を押すと 0.1、押し続けると大きく変わる`, Math.abs(v1 - v0 - 0.1) < 1e-6 && v2 - v1 >= 0.8, `${v0} → ${v1} → ${v2}`);
      await wait(500); const still = Number(await value()); check(`[${tag}] 指を離したら止まる`, still === v2, `${v2} → ${still}`);
      // 細かい板(速さ・線の高さ)
      for (const id of ['speed', 'line', 'tap']) {
        await click(`[data-rbto-stone="${id}"]`); await click('.rbto-value'); await wait(220);
        const out = await reach([['戻る', 'main[data-rbto] .rbto-back'], ['閉じる', '.rbto-sheethead>button']]);
        check(`[${tag}・細かい板 ${id}] 戻る・閉じるが押せる`, out.length === 0, out.join(' / ')); await shot(`板-${id}`);
        // 板を開いても、見本の叩く線が板の下に隠れない(2026-12-22 に、縦で線の高さを動かしても見えない形だった)
        const line = await page.evaluate(() => { const m = document.querySelector('main[data-rbto]'), f = m.querySelector('.rbto-frame'), sh = m.querySelector('.rbto-sheet'), mid = m.querySelector('.rbto-mid'), at = 1 - Number(JSON.parse(localStorage.getItem('mh_rhythm_settings_v1') || '{}').judgmentLineHeight ?? 20) / 100, y = f.offsetTop + f.offsetHeight * at; return m.dataset.wide ? { ok: f.offsetLeft + f.offsetWidth * 0.8 <= sh.offsetLeft, at: [f.offsetLeft, f.offsetWidth, sh.offsetLeft] } : { ok: y > mid.offsetTop + 8 && y < sh.offsetTop - 4, at: [mid.offsetTop, Math.round(y), sh.offsetTop] }; });
        check(`[${tag}・細かい板 ${id}] 見本の叩く線が見える`, line.ok, line.at.join(' / '));
        await click('main[data-rbto] .rbto-back'); await wait(120);
        check(`[${tag}・細かい板 ${id}] 戻るで板だけ閉じる`, await page.evaluate(() => !document.querySelector('.rbto-sheet') && document.querySelector('main[data-rbto]')?.getAttribute('data-rbto') === 'top'));
      }
      // 判定ラインの高さを端まで動かしても、最初の画面の全部が押せる(今までの形で、線を動かしたあとに「戻る」がかぶった・台帳 r1119-147)
      await click('[data-rbto-stone="line"]'); await wait(120);
      for (const [dir, sel] of [['下端', '[data-rbto-minus]'], ['上端', '[data-rbto-plus]']]) {
        for (let i = 0; i < 6 && !(await page.evaluate((x) => document.querySelector(x).disabled, sel)); i++) await press(sel, 1600);
        const end = await page.evaluate((x) => document.querySelector(x).disabled, sel), out = await reach([...BACK, ...stones.map((id) => [`石 ${id}`, `[data-rbto-stone="${id}"]`]), ['詳しい設定', '[data-rbto-more]']]);
        check(`[${tag}] 判定ラインを${dir}まで動かしても、全部押せる`, end && out.length === 0, `${end ? '' : `端まで動かない(${await value()}) `}${out.join(' / ')}`);
      }
      // 「大きく見る」から戻ると、選んでいた石のまま・見本もまた流れる(2026-12-22)
      await click('[data-rbto-stone="size"]'); await click('[data-rhythm-option-preview-open]'); await wait(1600);
      const big = await page.evaluate(() => ({ opt: !!document.querySelector('main[data-rbto]'), n: document.querySelectorAll('[data-rhythm-tap-test]').length }));
      await click('[data-rhythm-option-preview-back]'); await wait(1400);
      const back0 = await page.evaluate(() => ({ stone: document.querySelector('[data-rbto-stone][aria-pressed="true"]')?.dataset.rbtoStone, live: !!document.querySelector('.rbto-live [data-rhythm-tap-test]'), n: document.querySelectorAll('[data-rhythm-tap-test]').length }));
      check(`[${tag}] 大きく見る画面へ行って戻ると、同じ石・見本は1つだけ`, !big.opt && big.n === 1 && back0.stone === 'size' && back0.live && back0.n === 1, JSON.stringify([big, back0]));
      // ①③ 棚と、棚の中
      await click('[data-rbto-more]'); await wait(200);
      const shelfIds = await page.evaluate(() => [...document.querySelectorAll('[data-rbto-shelf]')].map((b) => b.dataset.rbtoShelf));
      check(`[${tag}] 棚に入っていない項目が無い`, shelfIds.length >= 7 && !shelfIds.includes('other'), shelfIds.join(','));
      const back1 = [...await reach(SHELF), ...await bands()]; check(`[${tag}・詳しい設定] 戻る・保存・最初の設定に戻すが押せる`, back1.length === 0, back1.join(' / ')); await shot('棚');
      let rows = 0;
      for (const id of shelfIds) {
        await click(`[data-rbto-shelf="${id}"]`); await wait(160);
        rows += await page.evaluate(() => document.querySelectorAll('[data-rbto-row]').length);
        await page.evaluate(() => document.querySelector('[data-rbto-row]:not([data-kind]) .rbto-name')?.click()); await wait(120);
        for (const pos of ['上', '下']) {
          const last = await page.evaluate((p) => { const s = document.querySelector('[data-rhythm-options-scroll]'); s.scrollTop = p === '下' ? s.scrollHeight : 0; const li = [...document.querySelectorAll('[data-rbto-row]')].pop(), q = li.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return !!(t && li.contains(t)); }, pos);
          if (pos === '下') check(`[${tag}・${id}] いちばん下の行まで送れる`, last);
          const out = [...await reach(SHELF), ...await bands()]; check(`[${tag}・${id}・${pos}] 戻る・保存・最初の設定に戻すが押せる`, out.length === 0, out.join(' / '));
        }
        if (id === 'judge') await shot('棚の中');
        await click('main[data-rbto] .rbto-back'); await wait(120);
      }
      check(`[${tag}] 詳しい設定の項目が揃っている`, rows >= 76, `${rows}個`);
      // ④-3 説明の文は前の画面と同じ物を使い、名前だけ RBTO_WORDS(42-refresh-f-options.jsx)で替えている。文は大きさで変わらないので、1つの大きさだけで全部開いて読む
      if (dev === ALL_DEVICES[0] && view === VIEWS[0]) {
        const left = [];
        for (const id of shelfIds) {
          await click(`[data-rbto-shelf="${id}"]`); await wait(160);
          left.push(...await page.evaluate(async (old) => {
            const out = [], next = () => new Promise((r) => setTimeout(r, 0)), row = (i) => document.querySelectorAll('[data-rbto-row]')[i];
            for (let i = 0; row(i); i++) {
              const lamp = row(i).dataset.kind === 'lamp';
              if (!lamp && !row(i).dataset.open) { row(i).querySelector('.rbto-name').click(); await next(); }
              const q = row(i).querySelector('.rbto-q'); if (q && q.getAttribute('aria-expanded') !== 'true') { q.click(); await next(); }
              const text = row(i).textContent; for (const w of old) if (text.includes(w)) out.push(`${row(i).querySelector('.rbto-name b').textContent}に「${w}」`);
              if (!lamp) { row(i).querySelector('.rbto-name').click(); await next(); }
            }
            return out;
          }, OLD_WORDS));
          await click('main[data-rbto] .rbto-back'); await wait(120);
        }
        check(`[${tag}] 説明に、この画面に無い前の名前が出てこない`, left.length === 0, left.slice(0, 8).join(' / '));
      }
      // ④ 前の名前でも探せる
      for (const [word, want] of [['レーンカバー', '奥をかくす'], ['ノーツサイズ', 'ノーツの大きさ'], ['れーんかばー', '奥をかくす']]) {
        const got = await page.evaluate((v) => { const i = document.querySelector('.rbto-find>input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); return new Promise((r) => setTimeout(() => r([...document.querySelectorAll('[data-rbto-row] b')].map((b) => b.textContent)), 160)); }, word);
        check(`[${tag}] 「${word}」で「${want}」が見つかる`, got.includes(want), got.slice(0, 4).join(','));
      }
      await click('main[data-rbto] .rbto-back'); await wait(150);
      // ⑥ 保存: 項目の名前は増えも減りもしない・ページのずれが戻る
      const keysOf = () => page.evaluate(() => { const out = {}; for (const k of Object.keys(localStorage)) if (/^mh_.*rhythm/.test(k)) { try { const v = JSON.parse(localStorage.getItem(k)); if (v && typeof v === 'object' && 'noteSpeed' in v) out[k] = Object.keys(v).sort(); } catch {} } return out; });
      const shift = await page.evaluate(async () => { document.querySelector('[data-rbto-stone="speed"]').click(); document.querySelector('.rbto-value').click(); await new Promise((r) => setTimeout(r, 200)); document.documentElement.style.overflow = 'auto'; document.body.style.overflow = 'auto'; document.body.style.minHeight = '2000px'; window.scrollTo(0, 47); const before = window.scrollY; const r = document.querySelector('[data-rhythm-option-slider]'); if (r) r.focus(); return { before, focused: document.activeElement && document.activeElement.type }; });
      await click('[data-rhythm-options-save]'); await wait(800);
      const after = await page.evaluate(() => { const y = window.scrollY; document.documentElement.style.overflow = ''; document.body.style.overflow = ''; document.body.style.minHeight = ''; return y; });
      check(`[${tag}] スライダーにフォーカスが残ったままページがずれても、保存で戻る`, shift.before > 0 && shift.focused === 'range' && after === 0, `${JSON.stringify(shift)} → ${after}`);
      const want = await page.evaluate(() => Object.keys(normalizeRhythmSettings(DEFAULT_RHYTHM_SETTINGS)).sort()), saved = Object.values(await keysOf())[0];
      check(`[${tag}] 保存される項目の名前は今までと同じ`, !!saved && JSON.stringify(saved) === JSON.stringify(want), saved ? `違い ${saved.filter((k) => !want.includes(k)).concat(want.filter((k) => !saved.includes(k))).join(',')}` : '保存が見つからない');
      // ⑤ 裏へ回した時・閉じた時は、見本を外す
      const hide = (on) => page.evaluate((v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (v ? 'hidden' : 'visible') }); document.dispatchEvent(new Event('visibilitychange')); }, on);
      await hide(true); await wait(200); check(`[${tag}] 裏へ回したら見本が外れる`, await page.evaluate(() => !document.querySelector('.rbto-live [data-rhythm-tap-test]')));
      await hide(false); await wait(900); check(`[${tag}] 戻ったら見本がまた出る`, await page.evaluate(() => !!document.querySelector('.rbto-live [data-rhythm-tap-test]')));
      await page.evaluate(() => { if (document.querySelector('.rbto-sheet')) document.querySelector('.rbto-sheethead>button').click(); }); await wait(120);
      await click('main[data-rbto] .rbto-back'); await wait(700);
      const end = await page.evaluate(() => ({ gone: !document.querySelector('[data-rhythm-tap-test]') && !document.querySelector('main[data-rbto]'), same: [RHYTHM_VIEW_ROTATION.rectOf, RHYTHM_VIEW_ROTATION.point, RHYTHM_VIEW_ROTATION.unpoint].every((f, i) => f === window.__rot0[i]) }));
      check(`[${tag}] 閉じたら見本が外れ、座標の部品が元へ戻る`, end.gone && end.same, JSON.stringify(end));
      check(`[${tag}] 実行時エラーが出ない`, fatal.length === 0, fatal.slice(0, 3).join(' / '));
      await page.close();
    });
  } finally { await browser.close(); server.close(); }
  problems.forEach((p) => console.log(p));
  console.log(failed ? `\n${failed}件のNGがあります(確かめた数 ${cases})` : `OK: 新しいオプションは、${DEVICES.length}機種 × ${VIEWS.length}つの向きで、どの画面でも戻れて押せる(確かめた数 ${cases})\n\nすべてOK`);
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 検査が途中で止まった —', e.message.slice(0, 400)); process.exit(1); });
