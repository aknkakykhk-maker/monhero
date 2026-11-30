#!/usr/bin/env node
// 事件簿の「遺された影」(見た死の図鑑・r1126-115 追記34)を、進み具合ごとに撮って確かめる
// 使い方: node tools/novel/xmas-novel-deaths-shots.js <出力ディレクトリ>        縦 390×844・横 844×390
//         node tools/novel/xmas-novel-deaths-shots.js <出力ディレクトリ> --tate  縦だけ(--all-pages で全部の頁を撮る)
//  確かめる: 何も見ていないと目次の項目が押せない / 見た死の数が保存どおり / まだの人・まだの枠・全体の件数が出ない / 1頁を開ける / 画面のエラーが無い /
//            全部の数が台本の〔死:〕の印の数(主役の a・s は1件)と同じ / 「新」の印が2回目に消える
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const PORT = 8000 + Math.floor(Math.random() * 900);
const snap = (id) => ({ scene: `${id}-1`, idx: 0, flags: {}, clues: [], ans: {}, panel: {} });
//  open … 開いている見込みの数(読んだ行は readTo の章の全部の行。結末は endings)
const STAGES = [
  { name: '0-none', save: { snaps: { C1: snap('C1') }, read: ['C1-1:1-1-1'] }, open: 0 },
  // 第一章〜第五章を読み、強制の結末1つ・名指しの結末1つ・行方知れず1つを見た → 黒羽・白瀬(本編)+3
  { name: '1-some', save: { endings: ['END-X1', 'END-M2', 'END-X9'], cur: { scene: 'C1-1', idx: 0, flags: { f_A1: 2 }, clues: [], ans: {}, panel: {} } }, readTo: ['C0', 'C1', 'C2', 'C3', 'C4', 'C5'], open: 5 },
  { name: '2-all', save: {}, endAll: true, readTo: 'all', open: 'all' },
];
const VIEWS = process.argv.includes('--tate') ? [['tate', { width: 390, height: 844 }]]
  : [['tate', { width: 390, height: 844 }], ['yoko', { width: 844, height: 390 }], ['yokosmall', { width: 667, height: 375 }]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const { chromium } = pw;
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  const ng = (m) => { console.log(`NG: ${m}`); bad += 1; };
  try {
    for (const st of STAGES) for (const [vn, vp] of VIEWS) {
      const page = await (await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript((seed) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        if (!localStorage.getItem('mh_xmas_novel_v1')) put('mh_xmas_novel_v1', seed);
      }, { cur: null, ...st.save });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      const info = await page.evaluate(({ readTo, endAll }) => {
        const sv = JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || '{}');
        const S = XMAS_NOVEL_SCRIPT;
        if (readTo) {
          const read = [...(sv.read || [])];
          (S.scenes || []).forEach((sc) => { if (readTo === 'all' || (readTo.includes(sc.chapter) && /^C\d+-/.test(sc.id))) (sc.rows || []).forEach((r) => { if (r && r.k) read.push(r.k); }); });
          sv.read = read;
        }
        if (endAll) sv.endings = S.scenes.filter((s) => s.ending).map((s) => s.ending.id);
        localStorage.setItem('mh_xmas_novel_v1', JSON.stringify(sv));
        // 台本の〔死:〕の数(主役の a / s の同じ場面の行は1件)
        const keys = new Set();
        S.scenes.forEach((s) => s.rows.forEach((r) => { if (r && r.death) keys.add(`${s.id}:${r.death.w || r.death.n}`); }));
        return { marks: keys.size, total: xmasNovelDeathEntries(S).length };
      }, { readTo: st.readTo || null, endAll: !!st.endAll });
      if (info.marks !== info.total) ng(`図鑑の数 ${info.total} が台本の印の数 ${info.marks} と違う`);
      await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
      const btn = page.locator('[data-xmas-novel-deaths-open]');
      await btn.waitFor({ timeout: 8000 });
      await page.waitForTimeout(400);
      await page.screenshot({ path: path.join(OUT, `${st.name}-menu-${vn}.jpg`), type: 'jpeg', quality: 80 });
      const want = st.open === 'all' ? info.total : st.open;
      if (want === 0) {
        if (!(await btn.isDisabled())) ng(`${st.name}: 何も見ていないのに目次の「遺された影」が押せる`);
      } else {
        if (await btn.getAttribute('data-glow') == null) ng(`${st.name}: 新しく見た死があるのに目次が灯らない`);
        await btn.click();
        await page.locator('[data-xmas-novel-deaths]').waitFor({ timeout: 8000 });
        await page.waitForTimeout(700);
        // 主役・相手の死は、あつ版とソラシド版の両方を読んでいれば2人の行に出る(同じ1件)。数は番号の重なりを除く
        const n = new Set(await page.locator('[data-xmas-novel-death][data-open]').evaluateAll((els) => els.map((e) => e.getAttribute('data-xmas-novel-death')))).size;
        const all = new Set(await page.locator('[data-xmas-novel-death]').evaluateAll((els) => els.map((e) => e.getAttribute('data-xmas-novel-death')))).size;
        // あつとソラシドは1人1行(社長「一緒にしなくても良くない？」)
        if (await page.locator('[data-xmas-novel-deaths-person="duo"]').count()) ng(`${st.name} ${vn}: あつ・ソラシドが1行にまとまっている`);
        if (st.name === '2-all' && !((await page.locator('[data-xmas-novel-deaths-person="atsu"]').count()) && (await page.locator('[data-xmas-novel-deaths-person="sorashido"]').count()))) ng(`${st.name} ${vn}: あつとソラシドの行がそろっていない`);
        if (n !== want) ng(`${st.name} ${vn}: 開いた死 ${n}(見込み ${want})`);
        // ネタバレにしない(追記34 の追記): まだの枠・全体の件数・まだの人の行を出さない
        if (all !== n) ng(`${st.name} ${vn}: まだ見ていない枠が ${all - n} 出ている`);
        const txt = await page.locator('[data-xmas-novel-deaths]').innerText();
        if (new RegExp(`/\\s*${info.total}\\b`).test(txt) || txt.includes('？？？')) ng(`${st.name} ${vn}: 全体の件数か、まだの人の行が出ている`);
        const people = await page.locator('[data-xmas-novel-deaths-person]').count();
        const withOpen = await page.locator('[data-xmas-novel-deaths-person]').evaluateAll((els) => els.filter((el) => el.querySelector('[data-open]')).length);
        if (people !== withOpen) ng(`${st.name} ${vn}: 1つも見ていない人の行が ${people - withOpen} 出ている`);
        const news = new Set(await page.locator('[data-xmas-novel-death][data-new]').evaluateAll((els) => els.map((e) => e.getAttribute('data-xmas-novel-death')))).size;
        if (news !== want) ng(`${st.name} ${vn}: 初めて開いたのに「新」が ${news}(見込み ${want})`);
        await page.screenshot({ path: path.join(OUT, `${st.name}-list-${vn}.jpg`), type: 'jpeg', quality: 80 });
        // 写真の見張り(社長「このへんな絵なに？」): 立ち絵のある人は影の絵で描き、絵が読めていること。型の影は絵の無い人だけ
        await page.waitForTimeout(800);
        const photoBad = await page.locator('[data-xmas-novel-death][data-open]').evaluateAll((els) => els.map((el) => {
          const id = el.getAttribute('data-xmas-novel-death'); const who = el.getAttribute('data-who') || '';
          const shape = el.querySelector('[data-xmas-novel-death-shape]');
          const kind = shape ? shape.getAttribute('data-xmas-novel-death-shape') : 'none';
          const hasArt = !!(who && typeof xmasNovelBodySrc === 'function' && xmasNovelBodySrc(who));
          if (kind === 'none') return `${id}: 影が無い`;
          // 描き下ろしの影(sil・2026-11-30)は、その人の特徴の影(data-xmas-novel-sil がその人)で描けていること
          if (kind === 'sil') { const sv = shape.querySelector('[data-xmas-novel-sil]'); if (!sv || (who && sv.getAttribute('data-xmas-novel-sil') !== who)) return `${id}(${who}): 描き下ろしの影が別の人`; }
          if (hasArt && kind !== 'body' && kind !== 'sil') return `${id}(${who}): 立ち絵があるのに型の影`;
          if (/:(lead|partner)$/.test(id) && el.querySelectorAll('.mh-nvd-ph [data-xmas-novel-sil]').length > 1) return `${id}(${who}): 1人の死に影が ${el.querySelectorAll('.mh-nvd-ph [data-xmas-novel-sil]').length} 人分`;
          if (kind === 'body') { const im = shape.querySelector('img'); if (!im || !im.complete || !im.naturalWidth) return `${id}(${who}): 影の絵が読めていない`; }
          // 主役/相手の死(あつ版・ソラシド版の別の行)は1人の死。もう1人の版の人を並べない(社長「これはなに？」)
          if (/:(lead|partner)$/.test(id) && el.querySelectorAll('.mh-nvd-ph img').length > 1) return `${id}(${who}): 1人の死に影が ${el.querySelectorAll('.mh-nvd-ph img').length} 人分`;
          return '';
        }).filter(Boolean));
        if (photoBad.length) ng(`${st.name} ${vn}: 写真 ${photoBad.length} 枚 — ${photoBad.slice(0, 6).join(' / ')}`);
        const picks = [...new Set(await page.locator('[data-xmas-novel-death][data-open]').evaluateAll((els) => els.map((e) => e.getAttribute('data-xmas-novel-death'))))];
        const shots = st.name === '2-all' && !process.argv.includes('--all-pages') ? picks.filter((id, i) => i % 3 === 0 || /^C12-6:|^WZ-8A:(atsu|kyuko)/.test(id)) : picks; // --all-pages で全部の頁を撮る。12年前の人(カノンの影・2026-11-29)と、2人が並ぶ頁(WZ-8A のあつ・きゅうこ)はいつも撮る
        for (const id of shots) {
          await page.locator(`[data-xmas-novel-death="${id}"]`).first().click();
          await page.locator('[data-xmas-novel-death-page]').waitFor({ timeout: 5000 });
          await page.waitForTimeout(500);
          await page.screenshot({ path: path.join(OUT, `${st.name}-page-${id.replace(/[^A-Za-z0-9-]/g, '_')}-${vn}.jpg`), type: 'jpeg', quality: 80 });
          await page.locator('[data-xmas-novel-death-close]').click();
          await page.waitForTimeout(150);
        }
        // 2回目に開くと「新」は消える
        await page.locator('[data-xmas-novel-deaths-back]').click();
        await page.waitForTimeout(300);
        if (await btn.getAttribute('data-glow') != null) ng(`${st.name}: 図鑑を開いたあとも目次が灯ったまま`);
        await btn.click();
        await page.waitForTimeout(500);
        const news2 = await page.locator('[data-xmas-novel-death][data-new]').count();
        if (news2) ng(`${st.name}: 2回目に開いても「新」が ${news2}`);
      }
      console.log(`${errors.length ? 'NG' : 'OK'}: ${st.name} ${vn}(図鑑 ${info.total}件)${errors.length ? ` エラー ${errors[0]}` : ''}`);
      if (errors.length) bad += 1;
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
})();
