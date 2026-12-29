#!/usr/bin/env node
// ビートクエスト体験版の公開の印を「真にした時」に正しく出るかを、配る JS の中だけ印を真にしたブラウザで確かめる(ファイルは書き換えない)。
//   公開の印は4つ: BEAT_QUEST_RELEASE(39-beat-quest.jsx)・BEAT_QUEST_TRIAL_NOTICE_RELEASE(10-core.jsx)・BEAT_QUEST_WIELD_RELEASE(持って戦う武器)・BEAT_QUEST_PERK_ON(アビリティ)。必ず一緒に切り替える
//   (片方だけ真だと、お知らせの一覧を作る時に食い違う・10-core.jsx の注)。見る印(mh_beat_quest_preview_proto)は入れない。
//   node tools/mode/beat-quest-release-flip-check.js [--shots <フォルダ>] [--sizes 390x844,320x568,844x390]
// 見る場面(端末ごとに新しいブラウザ):
//   off      … 印を切った形(公開した後は、配る JS の中だけ偽に戻して見る): モード選びにビートクエストのまとめ入口が無い・お知らせの印 beatQuestTrial が偽
//   fresh    … 両方真・初めての人: 帯に「体験版」・帯を押すと入口を通らず第1章第1話の物語から(#10051)
//   old      … 両方真・前の体験版の記録(古いキー *_v1)だけある人: 初めての人と同じく第1話から。古い記録を消さない・書き換えない
//   cleared  … 両方真・第1章を全部クリアした人: ロゴの下に「体験版」・終わりの文・地図は第1章の10話だけ・第11話に出発できない
//              体験版の形(BEAT_QUEST_TRIAL): 今週のボス・ラッシュ・覚醒の入口が無い・地図から戻ると入口
//   真にした3つの場面とも: ランキングへの通信が1回も無い・番人の石を渡さない(開いている間の通信を全部数える)
// 保存データ(mh_*)は撮るブラウザの中だけ。Supabase へは送らない(空の返事)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SHOT_DIR = argOf('--shots', '') ? path.resolve(argOf('--shots', '')) : '';
const SIZES = String(argOf('--sizes', '390x844')).split(',').map((s) => s.split('x').map(Number));
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
const FLAGS = ['const BEAT_QUEST_RELEASE = false;', 'const BEAT_QUEST_TRIAL_NOTICE_RELEASE = false;', 'const BEAT_QUEST_WIELD_RELEASE = false;', 'const BEAT_QUEST_PERK_ON = false;'];
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${String(detail).slice(0, 160)}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let flip = false; const seen = new Set(); // 真にした印(配った JS の中で見つけて差し替えた物)
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  if (path.extname(f) === '.js') {
    let src = fs.readFileSync(f, 'utf8');
    for (const k of FLAGS) { const on = k.replace('false', 'true'); if (!src.includes(k) && !src.includes(on)) continue; src = src.split(flip ? k : on).join(flip ? on : k); if (flip) seen.add(k); } // 公開した後(ソースが真)も、off の場面は偽に戻した形で見る
    res.writeHead(200, { 'Content-Type': TYPES['.js'] }); res.end(src); return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });
const BASE = () => {
  if (sessionStorage.getItem('mh_check_seeded')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
};
// 前の体験版(12/15)の記録の形: 古いキー(*_v1)だけ。新しい進み(*_v2)は無い
const OLD = { mh_beat_quest_party_v1: '{"members":[{"sp":"Mocchi","exp":1200},{"sp":"Tiger","exp":300}]}', mh_beat_quest_story_v1: '{"v":1,"started":[1,2],"cleared":[1]}', mh_beat_quest_gear_v1: '{"items":[{"uid":"o1","base":"plain_sword"}]}' };
const SEEDS = {
  off: () => {}, fresh: () => {},
  old: (old) => { if (sessionStorage.getItem('mh_check_seeded')) return; for (const [k, v] of Object.entries(old)) localStorage.setItem(k, v); },
  cleared: () => { if (sessionStorage.getItem('mh_check_seeded')) return; localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }));
    localStorage.setItem('mh_beat_quest_open_weapons_v3', JSON.stringify({ v: 3, items: [{ uid: 'c1', form: 'spear', rarity: 'N', tier: 1, plus: 0, dup: 0 }], keep: [], gifts: [] })); }, // クエストバトルは、武器を1本持つと開く
};
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  try {
    for (const [W, H] of SIZES) for (const scene of ['off', 'fresh', 'old', 'cleared']) {
      const tag = `${scene} ${W}x${H}`;
      flip = scene !== 'off';
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      const rankCalls = []; page.on('request', (q) => { if (/beat_quest_(rank|scores)/.test(q.url())) rankCalls.push(q.url()); });
      await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(BASE); await page.addInitScript(SEEDS[scene], OLD);
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
      await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
      const shot = async (name) => { if (!SHOT_DIR) return; await page.waitForTimeout(700); await page.screenshot({ path: path.join(SHOT_DIR, `${scene}-${name}-${W}x${H}.png`) }); };
      const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
      const text = (sel) => page.evaluate((s) => (document.querySelector(s)?.innerText || '').replace(/\s+/g, ' '), sel);
      const waitFor = async (sel, n = 30) => { for (let i = 0; i < n && !(await page.locator(sel).count()); i++) await page.waitForTimeout(300); return page.locator(sel).count(); };
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      for (let i = 0; i < 80; i++) {
        if (await page.locator('.mh-home-player').count()) break;
        await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
        await page.waitForTimeout(500);
      }
      for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
      const flag = await page.evaluate(() => (typeof RELEASE_FLAGS !== 'undefined' ? RELEASE_FLAGS.beatQuestTrial : 'none'));
      check(`${tag}: お知らせ・ヘルプの印 beatQuestTrial が ${flip ? '真' : '偽'}`, flag === flip, String(flag));
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      await waitFor('[data-rhythm-mode-grid]'); await page.waitForTimeout(800);
      if (scene === 'off') {
        check(`${tag}: モード選びにビートクエストのまとめ入口が無い`, (await page.locator('[data-rhythm-mode-hub]').count()) === 0);
        await shot('mode');
      } else {
        // 印を入れても、体験版の間は送らない・読みに行かない・渡さない(関数を直に呼んでも、通信も保存も動かない)
        const shut = await page.evaluate(async () => {
          const snap = () => JSON.stringify(Object.keys(localStorage).filter((k) => /^mh_beat_quest_/.test(k)).sort().map((k) => [k, localStorage.getItem(k)]));
          const before = snap(), week = beatQuestWeekKey(), out = { open: beatQuestOpen(), trial: beatQuestTrialForm(), rank: beatQuestRankOn(), awake: beatQuestAwakeMatsOn() };
          out.put = (await beatQuestRankPut({ kind: 'boss', score: 1, bossId: 'golem', party: ['Mocchi'], period: week })).reason; out.boss = await beatQuestRankFetch('boss', week); out.depth = await beatQuestRankFetch('depth', 'all');
          out.keeper = await beatQuestEndlessKeeper({ course: 'endless', cleared: 99, floors: 99 }); out.same = snap() === before; return out;
        });
        check(`${tag}: ランキングは送らない・読まない、番人の石は渡さない`, shut.open && shut.trial && !shut.rank && !shut.awake && shut.put === 'off' && shut.boss === null && shut.depth === null && shut.keeper === false && shut.same, JSON.stringify(shut));
        const band = await text('[data-rhythm-mode-hub]');
        check(`${tag}: モード選びの帯に「体験版」の札`, /体験版/.test(band) && !/NEW/.test(band), band);
        await shot('mode');
        await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
        if (scene !== 'cleared') {
          // 初めての人(新しい進み *_v2 が無い人)は入口を出さずに第1話の物語へ入る(#10051)。前の体験版の記録だけの人も同じ
          await page.waitForTimeout(2500);
          const story = await page.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
          check(`${tag}: 入口を通らず第1章第1話の物語から始まる`, /第1章 第1話/.test(story), story.slice(0, 80));
          check(`${tag}: 第2章の話は出ない`, !/第2章 第1[1-9]話|第11話/.test(story));
          await shot('enter');
          if (scene === 'old') {
            const kept = await page.evaluate((old) => Object.entries(old).filter(([k, v]) => localStorage.getItem(k) !== v).map(([k]) => k), OLD);
            check(`${tag}: 前の体験版の記録(古いキー)を消さない・書き換えない`, kept.length === 0, kept.join(' '));
          }
          check(`${tag}: ランキングへの通信が0回`, rankCalls.length === 0, rankCalls[0]);
          check(`${tag}: 画面のエラーが無い`, errors.length === 0, errors.slice(0, 3).join(' / '));
          await ctx.close(); continue;
        }
        await waitFor('[data-rhythm-hub-story]'); await page.waitForTimeout(800);
        const has = (sel) => page.locator(sel).count().then((n) => n > 0), tap = async (sel, ms = 900) => { const ok = await page.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sel); await page.waitForTimeout(ms); return ok; };
        check(`${tag}: 入口のロゴの下に「体験版」の札`, (await page.locator('.mhbh-title [data-beat-quest-trial-badge]').count()) === 1);
        check(`${tag}: 入口に、今週のボスの札と「今週の最大」が無い`, !(await has('[data-rhythm-hub-boss]')) && !(await has('[data-rhythm-hub-boss-tile]')) && !/今週/.test(await text('[data-rhythm-hub]')));
        const END = /第1章クリア！ ?体験版はここまでです。続きは正式版で遊べます。/;
        if (scene === 'cleared') {
          const end = await text('[data-rhythm-hub] [data-beat-quest-trial-end]');
          check(`${tag}: 入口に体験版の終わりの文と、引き継ぐ物の文`, END.test(end) && /正式版へ引き継ぐ物：装備・素材などの持ち物、共有経験値、見つけた合体技。最初からになる物：/.test(end), end);
        }
        await shot('hub');
        if (scene === 'cleared') {
          await tap('[data-rhythm-hub-gear]'); await waitFor('[data-beat-quest-gear]');
          check(`${tag}: 装備に「今週のボス」の切り替えと「覚醒」が無い`, !(await has('.mhqg-equip-mode')) && !(await has('[data-beat-quest-awake-open]')) && !(await has('[data-beat-quest-awake-pips]')));
          const chap = await page.evaluate(async () => beatQuestPerkChapter(await beatQuestStoryLoad()));
          check(`${tag}: 第1章を全部クリアしても、アビリティの選び直しは無料(ヘルプの文)`, chap <= 1, String(chap));
          await shot('gear'); await clickText('クエストへ'); await waitFor('[data-rhythm-hub-story]');
          await tap('[data-rhythm-hub-status]'); await waitFor('[data-beat-quest-status]'); check(`${tag}: ステータスに「アビリティ」の入口がある`, await has('button[data-beat-quest-perk-entry]')); await shot('status'); await clickText('クエストへ'); await waitFor('[data-rhythm-hub-story]');
          await tap('[data-rhythm-hub-story]'); await waitFor('[data-beat-quest-map]');
          const nodes = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => Number(b.getAttribute('data-beat-quest-story-ep'))));
          check(`${tag}: 地図は第1章の10話だけ(章のタブ無し)`, nodes.length === 10 && Math.max(...nodes) === 10 && (await page.locator('[data-beat-quest-map-chapters]').count()) === 0, nodes.join(','));
          const mapEnd = await text('[data-beat-quest-map-continue]');
          check(`${tag}: 地図に体験版の終わりの文`, END.test(mapEnd), mapEnd);
          const can = await page.evaluate(() => (typeof beatQuestStoryEpisode === 'function' ? !!beatQuestStoryEpisode(11) : 'no-fn'));
          check(`${tag}: 第11話は物語の表から引けない(出発できない)`, can === false, String(can));
          await shot('map');
          { const lap = await tap('[data-beat-quest-lap-open]'); check(`${tag}: 地図に「クエストバトル」のボタンがある`, lap); check(`${tag}: クリアした話の画面に、ビートラッシュが無い`, (await has('[data-beat-quest-lap-go]')) && !(await has('[data-beat-quest-rush-go]'))); await clickText('地図へ'); await page.waitForTimeout(600); }
          await clickText('クエストへ'); await waitFor('[data-rhythm-hub]');
          check(`${tag}: 地図から戻ると入口(今週のボスの画面が出ない)`, (await has('[data-rhythm-hub]')) && !(await has('[data-beat-quest-boss]')));
        }
      }
      check(`${tag}: ランキングへの通信が0回`, rankCalls.length === 0, rankCalls[0]);
      check(`${tag}: 画面のエラーが無い`, errors.length === 0, errors.slice(0, 3).join(' / '));
      await ctx.close();
    }
    check('印4つとも配る JS の中で見つけて真にできた(印の名前・形が変わっていない)', FLAGS.every((k) => seen.has(k)), [...seen].join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
