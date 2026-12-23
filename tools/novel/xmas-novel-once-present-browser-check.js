#!/usr/bin/env node
// 事件簿の「やり直しのない突きつけ」(1回目の推理の3段目・4段目・r1126-115 追記37)を、実際のブラウザで確かめる。
//   node tools/novel/xmas-novel-once-present-browser-check.js
//   小さな台本(この中に書いた物)を openXmasNovel の script に渡して遊ぶ(本番の台本は長いので)
//   ① 突きつけの窓に「決定したら、やり直しはできません」が出る
//   ② 正解を突きつけると、正解の返しの行き先(4段目)へ進む
//   ③ 拾っていない手がかりは窓に出ない。外れを突きつけると、やり直しなしで外れの行き先(言い切れない)へ進み、結末に着く
//   ④ 実行時エラーが無い
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8963;
let failed = 0;
const say = (m) => { if (process.env.NV_VERBOSE) console.log(`… ${m}`); };
const SHOT_DIR = '';
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const ONLY = process.env.NV_ONLY || '';
const MD = `## 第1章 ～検査～

| 番号 | 話し手 | 表情 | 台詞 |
| --- | --- | --- | --- |
| | **C1-1 手がかり** | | 曲: 推 / 背景: ペンションのホール / 次: C1-2 |
| 1-1-1 | 帯 | | (帯)検査の始まり |
| 1-1-2 | 手がかり | | 【ねじ巻きの鼻歌】検査の正解の手がかり |
| 1-1-3 | 手がかり | | 【早く鳴った鐘】検査の外れの手がかり |
| | **C1-2 3段目** | | 曲: 推 / 背景: ペンションのホール / 次: C1-3 |
| Q7h | 選択 | | 【1回目の推理 3段目・手口】検査の3段目 / 【正解】ねじ巻きの鼻歌(ほか → C1-X へ。やり直しはない) |
| Q7h-ok | 帯 | | (帯)3段目は正解(→C1-3 へ) |
| | **C1-3 4段目** | | 条件: Q7h で正解 / 曲: 推 / 背景: ペンションのホール / 次: END-G |
| Q7k | 選択 | | 【1回目の推理 4段目・決め手】検査の4段目 / 【正解】取れた飾りの跡(ほか → C1-X へ。やり直しはない) |
| Q7k-ok | 帯 | | (帯)4段目は正解(→END-G へ) |
| | **C1-X 言い切れない** | | 条件: Q7h か Q7k でまちがい / 曲: 不 / 背景: ペンションのホール / 次: END-B |
| 1-X-1 | 帯 | | (帯)言い切れない |

## エンディング

| 番号 | 話し手 | 表情 | 台詞 |
| --- | --- | --- | --- |
| | **END-G グッド「検査の真相」** | | 条件: f_never=1 / 曲: 温 / 背景: ペンションのホール |
| G-1 | 帯 | | (帯)真相 |
| | **END-B バッド「検査の外れ」** | | 曲: 切 / 背景: 雪原 |
| B-1 | 帯 | | (帯)外れ |
`;
const SCRIPT = (() => { const b = require('./xmas-novel-build.js'); return b.parseScript(MD, 'once-present-check'); })();

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const vp = { label: '縦', viewport: { width: 390, height: 844 }, isMobile: true };
  try {
      const ctx = await browser.newContext({ viewport: vp.viewport, hasTouch: true, isMobile: vp.isMobile, deviceScaleFactor: 2 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      // ①〜④は「期間の外」で見る。実際の時計に頼ると、開幕(11/28 10:00)のあとに落ちた(2026-11-28)。時計を開幕前にずらす(Date だけ)
      await page.addInitScript({ content: `(() => { const off = Date.parse('2026-11-27T13:05:00+09:00') - Date.now(); const RD = Date;
        class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
        D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` });
      await page.addInitScript(() => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      say(`${vp.label}: 読み込み`);
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      const shot = async (name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOT_DIR, `${vp.shot}-${name}.jpg`), type: 'jpeg', quality: 80 }); };
      say(`${vp.label}: HOME に着いた`);
      
      await page.evaluate((script) => { window.__nvScript = script; openXmasNovel({ script, force: true, playerName: 'テスト' }); }, SCRIPT);
      await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 8000 });
      await page.locator('[data-xmas-novel-new]').click();
      const look = () => page.evaluate(() => {
        const q = (s) => document.querySelector(s); const at = (s, a) => { const e = q(s); return e ? e.getAttribute(a) : null; };
        const root = q('[data-xmas-novel]');
        return { end: at('[data-xmas-novel-ending-card]', 'data-xmas-novel-ending-card'), sheet: at('[data-xmas-novel-sheet]', 'data-xmas-novel-sheet'),
          qid: at('[data-xmas-novel-question]', 'data-xmas-novel-question'), card: at('[data-xmas-novel-card]', 'data-xmas-novel-card'),
          once: !!q('[data-xmas-novel-once]'), names: [...document.querySelectorAll('[data-xmas-novel-present]')].map((e) => e.getAttribute('data-xmas-novel-present')),
          scene: root && root.getAttribute('data-scene') };
      });
      const tap = (sel) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, sel);
      const decide = async () => { await page.waitForTimeout(80); await tap('[data-xmas-novel-decide]'); };
      const seen = { Q7h: null, Q7k: null, scenes: [] };
      let ending = null;
      for (let i = 0; i < 120; i += 1) {
        const s = await look();
        if (s.scene && seen.scenes[seen.scenes.length - 1] !== s.scene) seen.scenes.push(s.scene);
        if (s.end) { ending = s.end; break; }
        if (s.sheet === 'present') {
          if (s.qid === 'Q7h') { seen.Q7h = s; await tap('[data-xmas-novel-present="ねじ巻きの鼻歌"]'); await decide(); }
          else if (s.qid === 'Q7k') { if (seen.Q7k) { seen.again = true; break; } seen.Q7k = s; await tap(`[data-xmas-novel-present="${s.names[0]}"]`); await decide(); }
        } else if (s.card) await tap('[data-xmas-novel-card]');
        else await tap('.mh-nv-stage');
        await page.waitForTimeout(40);
      }
      check('① 3段目の突きつけの窓に「やり直しはできません」が出る', !!(seen.Q7h && seen.Q7h.once));
      check('② 3段目で正解を突きつけると、4段目へ進む', !!seen.Q7k && seen.scenes.includes('C1-3'), seen.scenes.join(' > '));
      check('③ 4段目の窓に、拾っていない正解の手がかりは出ない', !!seen.Q7k && !seen.Q7k.names.includes('取れた飾りの跡'), seen.Q7k ? seen.Q7k.names.join('・') : '');
      check('③ 外れを突きつけると、やり直しなしで外れの行き先から結末へ', !seen.again && seen.scenes.includes('C1-X') && ending === 'END-B', `${ending} / ${seen.scenes.join(' > ')}`);
      check('④ 実行時エラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
      await ctx.close();
  } finally { await browser.close(); server.close(); }
  if (failed) { console.log(`\n${failed}件のNGがあります`); process.exit(1); }
  console.log('OK: やり直しのない突きつけが画面で動く');
})().catch((e) => { console.error(e); process.exit(1); });
