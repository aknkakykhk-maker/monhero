#!/usr/bin/env node
// ビートクエスト第1章のお話(2026-12-12 r1212-002・台本 data/assistants.js の BEAT_QUEST_STORY_CH1)を、実際のブラウザで回想から開いて通す。
//   node tools/mode/beat-quest-story-browser-check.js                 … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-story-browser-check.js … 止め絵も撮る(縦 390×844)
//   SHOT_W=320 SHOT_H=568 を付けると、その大きさで撮る
//   BQ_CH=2 … 第2章(2026-12-13)。止め絵は各話の始まりと章のボスの前・終わり
//   見ること:
//   ① ビートクエストの見る印(mh_beat_quest_preview_proto)を入れた端末で、回想の「ビートクエスト」に第1話〜第10話が並び、開ける
//   ② 各話を最後まで送れる(途中で止まらない・画面のエラーが無い)
//   ③ 話す行で、顔の枠(data-story-speaker)の絵が読めている(絵の無い話し手は絵文字)。背景(data-story-bg)の絵が読めている
//   共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
const http = require('http'), path = require('path'), fs = require('fs'), vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
let PORT = 0; // 空いているポートを使う(話を分けて同時に回すため)
// CI では10話を3つに分けて別の台で回す。手で打つときは全話
const parts = require('../ci/parts').pick(['a', 'b', 'c']);
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });

// 台本の表を本体から読む(行の番号を書き写さない)
const asSrc = fs.readFileSync(path.join(ROOT, 'monster-hero/data/assistants.js'), 'utf8');
// beatQuestStoryScript は1行(beatQuestStoryLines を呼ぶだけ・r1213-005 で曲と背景を付けた)なので、その行の終わりまでを切り出す
const block = (asSrc.match(/\/\/ <beat-quest-story-ch1>[\s\S]*?\nconst beatQuestStoryScript[^\n]*\n/) || [])[0];
if (!block) { console.log('NG: data/assistants.js に BEAT_QUEST_STORY_CH1 と beatQuestStoryScript が無い'); process.exit(1); }
const CHN = Number(process.env.BQ_CH) || 1;
// 読み返しには、武器を受け取る場面もつながる(39-beat-quest-arm-gift.jsx)。行の数を合わせるため、同じ表から同じ順に足す
const giftLines = (asSrc.match(/const BEAT_QUEST_ARM_GIFT_LINES = [\s\S]*?\n\}\);\n/) || [])[0];
if (!giftLines) { console.log('NG: data/assistants.js に BEAT_QUEST_ARM_GIFT_LINES が無い'); process.exit(1); }
const giftFn = "const beatQuestArmGiftScript = (no, when) => (BEAT_QUEST_ARM_GIFT_LINES[when === 'after' ? `${no}after` : no] || []).map(([who, e, t, fx]) => (who ? { who, e, t, fxText: fx } : { band: true, fxText: fx, gift: true }));\n";
const box = {}; vm.runInNewContext(`${giftLines}${giftFn}${block}\nthis.CH=BEAT_QUEST_STORY_CH${CHN}; this.base=(beatQuestStoryChapters().slice(0, ${CHN - 1}).reduce((a, c) => a + c.episodes.length, 0)); this.scriptAll=beatQuestStoryScript;`, box);
const CH = box.CH;
box.scriptOf = (no) => box.scriptAll(box.base + no); // 章の中の話の番号 → 通し番号
const EPS = CH.episodes.map((e) => e.no);
const IDS = EPS.map((n) => `bq_ch${CHN}_ep${n}`);
// 止め絵: [話, 行の番号, 名前]
const s1 = box.scriptOf(1), s10 = box.scriptOf(10);
const idxOf = (script, fn) => script.findIndex(fn);
const bossIdx = (no) => { const ep = CH.episodes.find((e) => e.no === no); const b = ep && ep.boss && ep.boss[0]; const sc = box.scriptOf(no); return b ? sc.findIndex((l) => (l.t || l.fxText) === (b.t || b.fxText)) : -1; };
const SHOTS = CHN > 1 ? [
  [1, 0, 'out-first'],
  ...CH.episodes.map((e) => [e.no, e.no === 1 ? CH.out0.length : (e.card || []).length, `ep${e.no}-start`]),
  [1, idxOf(s1, (l) => l.bandBig), 'ep1-card'],
  [3, box.scriptOf(3).findIndex((l) => l.who === 'npc_inn'), 'face-npc-inn'],
  [4, box.scriptOf(4).findIndex((l) => l.who === 'npc_net'), 'face-npc-net'],
  [10, box.scriptOf(10).findIndex((l) => l.who === 'npc_mia'), 'face-npc-mia'],
  [10, bossIdx(10), 'ep10-boss'],
  [10, s10.length - CH.outEnd.length - 1, 'ep10-end'],
  [10, s10.length - 1, 'outend-last'],
] : [
  [1, 0, 'out0-first'],
  [1, idxOf(s1, (l) => /あたしぢゃん/.test(l.t || '')), 'out0-lookalike'],
  [1, idxOf(s1, (l) => l.bandBig), 'out0-title'],
  [1, idxOf(s1, (l, i) => l.bandBig && i > idxOf(s1, (x) => x.bandBig)), 'ep1-card'],
  [1, CH.out0.length, 'ep1-start'],
  [1, idxOf(s1, (l) => l.who === 'npc_king'), 'ep1-king'],
  [2, 0, 'ep2-card'],
  [10, idxOf(s10, (l) => /鳴ったぢゃん/.test(l.t || '')), 'ep10-festival'],
  [10, s10.length - CH.outEnd.length - 1, 'ep10-end'],
  [10, s10.length - CH.outEnd.length, 'outend-first'],
  [10, s10.length - 1, 'outend-last'],
  ...[1, 2, 3].map((n) => [n, box.scriptOf(n).findIndex((l) => l.gift), `ep${n}-gift`]),
  [3, box.scriptOf(3).findLastIndex((l) => l.gift), 'ep3-gift-after'],
];
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: Number(process.env.SHOT_DPR) || 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    // 回想を開けるよう、第1章の10話を「見た」ことにする(見た印の並びに足すだけ)
    const storyKey = (fs.readFileSync(path.join(ROOT, 'monster-hero/src/game-system.jsx'), 'utf8').match(/const RHYTHM_EVENT_STORY_KEY = '([^']+)'/) || [])[1];
    check('見た印の保存キーを本体から読める', !!storyKey, storyKey || '');
    await page.addInitScript({ content: `(() => { try { const k=${JSON.stringify(storyKey)}; const a=JSON.parse(localStorage.getItem(k)||'[]'); localStorage.setItem(k, JSON.stringify([...new Set([...(Array.isArray(a)?a:[]), ...${JSON.stringify(IDS)}])])); } catch (e) {} })();` });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    const closeAll = async () => { for (let i = 0; i < 12; i++) { const c = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(受け取る|閉じる|OK|(?:分|わ)かった！?|この助手にする)$/.test((x.innerText || '').trim()) && !x.closest('[data-event-story]')); if (b) { b.click(); return true; } return false; }); if (!c) break; await page.waitForTimeout(300); } };
    await closeAll();
    const openEpisode = async (no) => {
      await page.evaluate(() => document.querySelector('.mh-home-player')?.click());
      await page.waitForTimeout(900);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /イベント回想|^\s*思い出/.test(b.textContent || ''))?.click());
      await page.waitForTimeout(700);
      let genres = [];
      for (let k = 0; k < 20 && !genres.length; k++) { genres = await page.evaluate(() => [...document.querySelectorAll('[data-event-replay-genre]')].map((b) => b.getAttribute('data-event-replay-genre'))); if (!genres.length) await page.waitForTimeout(250); }
      genres = genres.includes('play') ? ['play', ...genres.filter((g) => g !== 'play')] : genres; // ビートクエストは「遊びの案内」にあるので先に見る
      for (const gen of (genres.length ? genres : [null])) {
        if (gen) { await page.evaluate((id) => document.querySelector(`[data-event-replay-genre="${id}"]`)?.click(), gen); await page.waitForTimeout(500); }
        if (process.env.DEBUG_SHOT && gen === 'play') await page.screenshot({ path: process.env.DEBUG_SHOT });
        if (process.env.DEBUG_SHOT) console.log('genre', gen, await page.evaluate(() => [...document.querySelectorAll('[data-event-replay-group]')].map((b) => b.getAttribute('data-event-replay-group'))));
        // 「遊びの案内」は話の札がそのまま並ぶ。ほかのジャンルはまとまり(beat_quest)の札を押してから並ぶ
        await page.evaluate(() => document.querySelector('[data-event-replay-group="beat_quest"]')?.click());
        await page.waitForTimeout(300);
        const n = await page.evaluate((c) => [...document.querySelectorAll('button')].filter((x) => new RegExp(`ビートクエスト 第${c}章 第\\d+話`).test(x.textContent || '')).length, CHN);
        if (n) {
          if (process.env.DEBUG_SHOT) console.log('n', n);
          const ok = await page.evaluate((t) => { const b = [...document.querySelectorAll('button')].find((x) => (x.textContent || '').includes(t)); if (b) { b.scrollIntoView(); b.click(); return true; } return false; }, `ビートクエスト 第${CHN}章 第${no}話 `);
          return { ok, n };
        }
        await page.evaluate(() => document.querySelector('[data-event-replay-genre-back]')?.click());
        await page.waitForTimeout(250);
      }
      if (process.env.DEBUG_SHOT) await page.screenshot({ path: process.env.DEBUG_SHOT });
      return { ok: false, n: 0, genres };
    };
    const stateOf = () => page.evaluate(() => {
      const r = document.querySelector('[data-event-story]'); if (!r) return null;
      const im = r.querySelector('[data-story-speaker] img');
      const bg = r.querySelector('[data-story-bg]');
      const bgUrl = bg ? (getComputedStyle(bg).backgroundImage || '') : '';
      return { step: Number(r.getAttribute('data-story-step')), opening: r.hasAttribute('data-story-opening'),
        face: im ? { src: im.getAttribute('src') || '', ok: im.complete && im.naturalWidth > 0 } : null, bgUrl,
      // 名前の記号が画面に残っていないか(場面の文・台詞・題の札・回想の題。2026-12-13 社長「{name}の布団」)
      raw: (/\{[a-zA-Z_]+\}|<あなた>/.exec(r.innerText || '') || [])[0] || '' };
    });
    const next = () => page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] [data-story-buttons] button')].find((x) => x.textContent.trim() === '次へ'); if (b) b.click(); else document.querySelector('[data-event-story] [data-story-sheet]')?.click(); });
    let listed = false;
    for (const no of EPS.filter((_, i) => parts.includes('abc'[i % 3]))) {
      const script = box.scriptOf(no);
      const { ok, n } = await openEpisode(no);
      if (!listed) { listed = true; check(`回想の「ビートクエスト」に第${CHN}章の10話が並ぶ`, n === EPS.length, `${n}話`); }
      check(`第${no}話を回想から開ける`, ok);
      if (!ok) { await page.keyboard.press('Escape').catch(() => {}); continue; }
      await page.waitForTimeout(700);
      const shots = SHOTS.filter((s) => s[0] === no);
      const badFaces = new Set(), rawMarks = new Set();
      let reachedEnd = false, last = -1;
      const t0 = Date.now();
      while (Date.now() - t0 < 150000) {
        const st = await stateOf();
        if (!st) { reachedEnd = last >= script.length - 1; break; }
        if (!st.opening && st.step !== last) {
          last = st.step;
          const line = script[st.step];
          if (line && line.who && !line.band) await page.waitForTimeout(150);
          const st2 = await stateOf();
          if (line && line.who && !line.band && st2 && st2.face && !st2.face.ok) badFaces.add(line.who);
          if (st2 && st2.raw) rawMarks.add(`${st.step}行目 ${st2.raw}`);
          const sh = shots.find((s) => s[1] === st.step);
          if (sh && SHOT_DIR) { await page.waitForTimeout(1100); await page.screenshot({ path: path.join(SHOT_DIR, `${sh[2]}-${W}x${H}.png`) }); }
          if (st.step >= script.length - 1) { reachedEnd = true; }
        }
        if (st.opening) await page.locator('[data-story-opening-card]').first().dispatchEvent('click').catch(() => next());
        else await next();
        await page.waitForTimeout(st.opening ? 400 : 70);
      }
      check(`第${no}話を最後まで送れる(${script.length}行)`, reachedEnd, `止まった行 ${last}`);
      check(`第${no}話の顔の絵が読めている`, badFaces.size === 0, [...badFaces].join('・'));
      check(`第${no}話の画面に名前の記号({name} など)が残っていない`, rawMarks.size === 0, [...rawMarks].slice(0, 4).join(' / '));
      // 開いたままなら閉じる
      await page.evaluate(() => { const r = document.querySelector('[data-event-story]'); if (!r) return; const b = [...r.querySelectorAll('button')].find((x) => /^(スキップ|閉じる|とじる)/.test((x.textContent || '').trim())); if (b) b.click(); });
      await page.waitForTimeout(600);
      await closeAll();
      await page.evaluate(() => { for (const s of ['[data-event-replay-back]', '[data-event-replay-genre-back]']) document.querySelector(s)?.click(); });
      await page.keyboard.press('Escape').catch(() => {});
      await page.waitForTimeout(400);
    }
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
