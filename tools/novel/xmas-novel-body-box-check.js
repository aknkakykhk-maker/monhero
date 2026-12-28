#!/usr/bin/env node
// 事件簿の遺体の影・倒れた影が、台詞・地の文の枠と重なっていないかの見張り(2026-11-30 社長「死んでるシーンがちょこちょこコメントとかぶってる」)。
//   台本で遺体(body)か倒れた影(fx: fallen)がある帯の行を全部、縦(390×844)・縦の小さい端末(375×667)・横(844×390)で開き、
//   体の箱と、はみ出す血だまり・床の影の下の端が、枠の上端より下に入っていないか・横で枠にかかっていないかを数える。
//   1つのページの中で保存(mh_xmas_novel_v1)を書き替えて開き直すので、行ごとに起動し直さない。
// 使い方: node tools/novel/xmas-novel-body-box-check.js [--only <行の番号の一部>] [--shots <出力ディレクトリ>]
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));

const ROOT = path.resolve(__dirname, '..', '..');
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] || '' : '';
const SHOTS = process.argv.includes('--shots') ? path.resolve(process.argv[process.argv.indexOf('--shots') + 1] || 'shots') : '';
const VPS = [
  { name: '縦', w: 390, h: 844 },
  { name: '縦小', w: 375, h: 667 },
  { name: '横', w: 844, h: 390 },
];

const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
// 行の条件(c)の「=」だけを拾って、その行に着けるフラグにする
const flagsOf = (c) => {
  const f = {};
  const all = c && Array.isArray(c.any) && c.any[0] && Array.isArray(c.any[0].all) ? c.any[0].all : [];
  all.forEach((x) => { if (x && x.op === '=' && /^f_/.test(String(x.k))) f[x.k] = x.v; });
  return f;
};
const ROWS = [];
ctx.S.scenes.forEach((sc) => (sc.rows || []).forEach((r, idx) => {
  if (!r || r.t !== 'band') return;
  if (!(r.body || (Array.isArray(r.fx) && r.fx.includes('fallen')))) return;
  if (ONLY && !String(r.id).includes(ONLY)) return;
  ROWS.push({ id: r.id, scene: sc.id, idx, flags: { f_A1: 1, ...flagsOf(r.c) } });
}));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((res) => { const s = http.createServer((req, out) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { out.writeHead(404); out.end(); return; }
  out.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(out); }); s.listen(0, () => { PORT = s.address().port; res(s); }); });

(async () => {
  const { chromium } = require(fs.existsSync(path.join(ROOT, 'tools', 'node_modules', 'playwright')) ? path.join(ROOT, 'tools', 'node_modules', 'playwright') : 'playwright');
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const bad = []; let seen = 0; const errors = [];
  try {
    for (const vp of VPS) {
      const page = await (await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(() => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      for (const r of ROWS) {
        // 前の事件簿を閉じ、保存をその行にして開き直す
        await page.evaluate(async (row) => {
          /* eslint-disable no-undef */
          if (xmasNovelHost) { try { xmasNovelHost.root.unmount(); } catch (e) { /* 片づけ */ } try { xmasNovelHost.el.remove(); } catch (e) { /* 片づけ */ } xmasNovelHost = null; }
          await xmasNovelStore({ cur: { scene: row.scene, idx: row.idx, flags: row.flags, clues: [], ans: {}, panel: {} }, endings: ['END-G'] });
          openXmasNovel({ force: true, playerName: 'テスト' });
        }, r);
        await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 });
        // 固定で 0.9 秒 + 2.6 秒待っていたので、285回開くと15分を超えて時間切れになっていた(2026-12-08 夜の全検査)。
        // その行の画面が出るまで待ち、押したあとは出てくる演出(幕・体・血だまり。長い物は 3.7 秒)を最後の形まで進めてから測る
        // (2.6 秒では血だまりが広がりきる前を測っていた。遊ぶ人が最後に見る形で測る)
        await page.waitForFunction((id) => { const x = document.querySelector('.mh-nv[data-xmas-novel="read"]'); return !!x && x.getAttribute('data-row') === id; }, r.id, { timeout: 900, polling: 100 }).catch(() => {});
        await page.mouse.click(Math.round(vp.w / 2), Math.round(vp.h / 3)); // 暗転を明ける・文を出しきる
        await page.waitForTimeout(300);
        await page.evaluate(() => new Promise((done) => {
          const x = document.querySelector('.mh-nv[data-xmas-novel="read"]');
          if (x) x.getAnimations({ subtree: true }).forEach((a) => { try { const it = a.effect && a.effect.getTiming ? a.effect.getTiming().iterations : Infinity; if (Number.isFinite(it)) a.finish(); } catch (err) { /* 進められない演出はそのまま */ } });
          requestAnimationFrame(() => requestAnimationFrame(done));
        }));
        const m = await page.evaluate(() => {
          const root = document.querySelector('.mh-nv[data-xmas-novel="read"]');
          if (!root) return null;
          const box = root.querySelector('[data-xmas-novel-box]');
          const b = box ? box.getBoundingClientRect() : null;
          const parts = [...root.querySelectorAll('.mh-nv-body-lie, .mh-nv-fallen')];
          const out = parts.map((el) => {
            const rs = [el, ...el.querySelectorAll('.pool, .ground')].map((x) => x.getBoundingClientRect()).filter((x) => x.width && x.height);
            if (!rs.length) return null;
            return { left: Math.min(...rs.map((x) => x.left)), right: Math.max(...rs.map((x) => x.right)), top: Math.min(...rs.map((x) => x.top)), bottom: Math.max(...rs.map((x) => x.bottom)),
              who: (el.closest('[data-xmas-novel-body]') || el).getAttribute('data-xmas-novel-body') || 'fallen' };
          }).filter(Boolean);
          return { row: root.getAttribute('data-row'), box: b ? { top: b.top, left: b.left, right: b.right } : null, parts: out };
        });
        if (!m || m.row !== r.id) { bad.push(`${vp.name} ${r.id}: その行が開けない(画面の行 ${m ? m.row : '-'})`); continue; }
        seen += 1;
        if (!m.box || !m.parts.length) continue;
        m.parts.forEach((p) => {
          const over = p.bottom - m.box.top;
          const xo = Math.min(p.right, m.box.right) - Math.max(p.left, m.box.left);
          if (over > 2 && xo > 2) bad.push(`${vp.name} ${r.id}(${p.who}): 台詞の枠に ${Math.round(over)}px 食い込む`);
        });
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, `${vp.name}-${r.id.replace(/[^A-Za-z0-9-]/g, '_')}.jpg`), type: 'jpeg', quality: 70 });
      }
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  const ok = !bad.length && !errors.length;
  console.log(`${ok ? 'OK' : 'NG'}: 遺体・倒れた影が台詞の枠と重ならない — ${ROWS.length}行 × ${VPS.length}向き(開けた ${seen})${bad.length ? `\n  ${bad.slice(0, 30).join('\n  ')}${bad.length > 30 ? `\n  …ほか ${bad.length - 30}件` : ''}` : ''}`);
  if (errors.length) console.log(`NG: 画面のエラー ${errors[0]}`);
  console.log(ok ? '\nすべてOK' : `\n${bad.length + (errors.length ? 1 : 0)}件のNGがあります`);
  process.exit(ok ? 0 : 1);
})();
