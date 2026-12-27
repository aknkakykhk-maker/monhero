#!/usr/bin/env node
// ビートクエストの最初の相棒(社長 12/14・第2版OK)の流れを実際のブラウザで通し、止め絵を撮る。
//   相棒を選んでいない端末で第1話 → 始まりの前半 → 相棒を選ぶ画面(30種・フロリエルの印が入なら31種・属性で絞る・ボタンで決める)→ 後半 → 相棒1体の戦い(敵 ×0.45)→
//   第2話で1体目の仲間・第3話で2体目の仲間(3体そろうまで隊の入れ替えは閉じる)→ デバッグの「ビートクエストのセーブを消す」(消すキー・残すキー)
//   node tools/mode/beat-quest-starter-flow-check.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-starter-flow-check.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
//   保存は試しの端末の中だけ。共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('/home/user/monhero/tools/boot/quiet-boot-seed');
const ROOT = '/home/user/monhero';
const PORT = Number(process.env.PORT);
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const waitFor0 = async (page, fn) => { for (let i = 0; i < 60; i++) { if (await page.evaluate(fn)) return; await page.waitForTimeout(200); } };
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT_DIR, `starter-${name}-${W}x${H}.png`) }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && process.env.DBG) console.log('CONSOLE', m.text().slice(0, 300)); });
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      localStorage.removeItem('mh_beat_quest_starter_v2'); // 相棒をまだ選んでいない端末
      localStorage.removeItem('mh_beat_quest_story_v2');
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    // モンヒロビート → モード選び(ビートダンジョン) → クエスト
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    // 初めての人の流れ(⑥ 2026-12-15): 第1話をクリアするまでは、入口を出さずにすぐ第1話の始まりのお話が流れる(地図から選ばない)
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());


    await waitFor0(page, () => !!document.querySelector('[data-event-story]'));
    const OUT = process.env.OUT; if (process.env.ROT) { console.log('回転', await page.evaluate(() => { const b = document.querySelector('[data-rhythm-orientation-toggle]'); if (b) b.click(); else if (typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.set) RHYTHM_VIEW_ROTATION.set(90); return RHYTHM_VIEW_ROTATION.active(); })); await page.waitForTimeout(800); }
    const res = [], stuck = [], counts = []; let total = 0; await page.evaluate(() => { [...BEAT_QUEST_STORY_CH1.out0, ...BEAT_QUEST_STORY_CH1.episodes.flatMap((e) => Object.values(e).filter(Array.isArray).flat())].forEach((l) => { if (l && !Object.isFrozen(l)) l.holdMs = 0; }); });
    for (const pick of (process.env.PICKS || 'Tiger').split(',')) {
      for (const [id, joined] of process.env.LIST.split(',').map((x) => [`bq_ch1_${x}`, /ep1_pre/.test(x) ? null : /ep[12]_/.test(x) ? [] : /ep[34]_/.test(x) ? ['a'] : ['a', 'b']])) {
        const n = await page.evaluate(async ([pick, joined, id]) => { const m = beatQuestStarterMatesOf(pick); BEAT_QUEST_STORE.get().starter = joined === null ? null : { v: 1, pick, joined: m.slice(0, joined.length) }; beatQuestStoryAfter = null; window.mhBeatQuestPlayStory(id); return beatQuestLiveStoryOf(id).script.length; }, [pick, joined, id]);
        let last = '', seen = 0;
        for (let i = 0; i < 160; i++) {
          await page.waitForTimeout(70);
          const r = await page.evaluate(() => { const root = document.querySelector('[data-event-story]'); if (!root) return null; const bad = []; const vw = innerWidth, vh = innerHeight;
            root.querySelectorAll('p,span,b,div').forEach((e) => { if (![...e.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())) return; const q = e.getBoundingClientRect(); if (!q.width || getComputedStyle(e).visibility === 'hidden') return; if (q.left < -1 || q.right > vw + 1 || q.top < -1 || q.bottom > vh + 1) bad.push(`外 ${Math.round(q.left)},${Math.round(q.top)},${Math.round(q.right)},${Math.round(q.bottom)} ${e.textContent.slice(0, 30)}`);
              for (let p = e; p && p !== root; p = p.parentElement) { const o = getComputedStyle(p).overflowY; if (o !== 'visible' && p.scrollHeight > p.clientHeight + 7 && p.clientHeight > 8) { bad.push(`切れ ${p.clientHeight}/${p.scrollHeight} ${e.textContent.slice(0, 30)}`); break; } } });
            const bn = root.querySelector('[data-story-banner]:not([data-story-banner-big])'); if (bn) { bn.getAnimations().forEach((x) => { try { x.finish(); } catch (_) {} }); const q = bn.getBoundingClientRect(), lb = root.querySelector('[data-story-bg-frame-label]'), sh = root.querySelector('[data-story-sheet]'), L = lb && lb.getBoundingClientRect(), Z = sh && sh.getBoundingClientRect(); if (q.top < 4 || (L && L.width && L.bottom > q.top + 1 && L.top < q.bottom) || (Z && q.bottom > Z.top + 1)) bad.push(`箱 上${Math.round(q.top)} 下${Math.round(q.bottom)} 見出し下${L ? Math.round(L.bottom) : '-'} 窓上${Z ? Math.round(Z.top) : '-'} ${bn.textContent.slice(0, 24)}`); } const ban = root.querySelector('[data-story-banner]'), sheet = [...root.querySelectorAll('button')].find((x) => /次へ|とじる|閉じる|はじめる|進む/.test(x.textContent)); return { bad, key: root.innerText.replace(/\s+/g, ' ') }; });
          if (!r) break;
          if (r.key !== last) { last = r.key; seen++; total++; if (r.bad.length) res.push([pick, id, seen, r.bad[0]]); if (process.env.ACT) { if (await page.evaluate(() => !!document.querySelector('[data-bq-act],[data-hop],[data-dash],[data-back]'))) for (const [k, ms] of [[0, 120], [1, 420], [2, 560], [3, 700], [4, 700]]) { await page.waitForTimeout(ms - 60); await page.screenshot({ path: `${OUT}/${W}-${pick}-${id.slice(7)}-${String(seen).padStart(2, '0')}-${k}.png` }); } } else if (OUT) { await page.waitForTimeout(450); await page.screenshot({ path: `${OUT}/${W}-${id.slice(7)}-${String(seen).padStart(2, '0')}.png` }); } }
          await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].filter((x) => !/^スキップ/.test((x.textContent || '').trim())).pop(); if (b) b.click(); });
        }
        counts.push(`${id.slice(7)} ${seen}`); if (await page.locator('[data-event-story]').count()) stuck.push(`${pick} ${id} ${seen}`);
      }
    }
    console.log(JSON.stringify(await page.evaluate(() => ['Mocchi','Tiger','Suezo'].map((x) => [x, beatQuestStatsAtLv(x, 1)])))); console.log(counts.join(' / ')); console.log('見た画面', total, '進まない', stuck.join(' / ')); console.log(W, H, 'はみ出し', res.length, res.map((x) => x.join("|")).join("\n")); console.log('エラー', errors.slice(0, 3));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
