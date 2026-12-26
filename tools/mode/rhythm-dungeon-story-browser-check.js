#!/usr/bin/env node
// ビートダンジョンのお話(2026-12-10 r1210-091)を実際のブラウザで通す。台本の全文は docs/progress/beat-dungeon-story-2026-12-10/story-script.md
//   ① 公開の印が真(2026-12-10 公開)なので、デバッグの印が無い端末でも HOME で第1話が流れる
//   ② デバッグの印を入れた端末では、HOME に着くと第1話が流れ、最後まで送れて(14行)、見た印(mh_rhythm_event_story_v1 の id)が付く
//   ③ 初級を踏破していない人には第2話は届かない。踏破した人には第2話(9行)が届く(1回に1話)
//   ④ ダンジョンの中: 中級B5(ボスの階の前)に1行・無限回廊の次が11階(10階に到達)に帯。ふつうの階には出ない。帯をタップすると消える
//      無限回廊の B11 から先は EXPERT を開いた曲が要る(r1226-038)ので、帯を見る端末は曲を開いておく。開いていない間は「曲が必要」の知らせだけで、開いて戻ると帯が出る
//   node tools/mode/rhythm-dungeon-story-browser-check.js
//   SHOT_DIR=<フォルダ> SHOT_W=320 SHOT_H=568 SHOT_TAG=s320 を付けると止め絵も撮る
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const PORT = 8947;
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR || '';
const TAG = process.env.SHOT_TAG || `${W}x${H}`;
const IDS = [1, 2, 3, 4, 5].map((i) => `rhythm_dungeon_story_${i}`);
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.PNG': 'image/png' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const storyKey = (fs.readFileSync(path.join(ROOT, 'monster-hero/src/game-system.jsx'), 'utf8').match(/const RHYTHM_EVENT_STORY_KEY = '([^']+)'/) || [])[1];
  check('⓪ 見た印の保存キーを本体から読める', !!storyKey);
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${TAG}.png`) }); };
  // opts: preview … お話のデバッグの印 / seen … 見たことにする id / best … mh_rhythm_dungeon_best_v1
  const open = async (opts) => {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    const seed = eventStorySeed({ except: IDS });
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
      put('mh_first_battle_done_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
    });
    await page.addInitScript({ content: `(() => { if (sessionStorage.getItem('mh_check_seeded')) return; ${seed.content} })();` });
    await page.addInitScript(([key, add, preview, best]) => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      sessionStorage.setItem('mh_check_seeded', '1');
      try { const list = JSON.parse(localStorage.getItem(key) || '[]'); localStorage.setItem(key, JSON.stringify([...list, ...add])); } catch (e) { /* 本体の既定に任せる */ }
      if (preview) localStorage.setItem('mh_rhythm_dungeon_story_preview_proto', '1'); else localStorage.removeItem('mh_rhythm_dungeon_story_preview_proto');
      if (best) localStorage.setItem('mh_rhythm_dungeon_best_v1', JSON.stringify(best));
    }, [storyKey, opts.seen || [], !!opts.preview, opts.best || null]);
    const boot = async () => {
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
    };
    return { ctx, page, boot, errors };
  };
  const waitStory = async (page, tries) => {
    const story = page.locator('[data-event-story^="rhythm_dungeon_story_"]');
    for (let i = 0; i < tries; i++) {
      if (await story.count() > 0) return story;
      const bs = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK|スキップ/ });
      for (let k = 0, n = await bs.count(); k < n; k++) { const b = bs.nth(k); if (await b.evaluate((el) => !!el.closest('[data-event-story]')).catch(() => true)) continue; /* 待っているお話自身の「スキップ」は押さない(出た直後に飛ばして「流れない」と落ちるため・2026-12-22) */ if (await b.isVisible().catch(() => false)) { await b.dispatchEvent('click').catch(() => {}); break; } }
      await page.waitForTimeout(500);
    }
    return null;
  };
  const playThrough = async (page, story, label, shots) => {
    const texts = [], steps = new Set(); let shotsDone = 0;
    await page.locator('[data-story-opening-card]').dispatchEvent('click').catch(() => {});
    for (let i = 0; i < 200; i++) {
      if (await page.locator('[data-story-ending]').count() > 0) break;
      if (await story.count() === 0) break;
      texts.push(await story.innerText().catch(() => ''));
      const st = await page.evaluate(() => document.querySelector('[data-event-story]')?.getAttribute('data-story-step'));
      if (st != null) steps.add(Number(st));
      if (shots && [0, 4, 9].includes(steps.size - 1) && shotsDone < 3 && !shots.done.has(steps.size)) { shots.done.add(steps.size); shotsDone++; await shot(page, `${shots.name}-${steps.size}`); }
      await story.locator('button[aria-label="次へ"]').first().dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(70);
    }
    return { texts: texts.join('\n'), lines: steps.size };
  };
  try {
    // ① 印が無い端末では何も出ない
    { const o = await open({ preview: false }); await o.boot();
      const s = await waitStory(o.page, 80);
      check('① 公開した(印が真)ので、デバッグの印が無い端末でも HOME で第1話が流れる', !!s && await s.getAttribute('data-event-story') === IDS[0]);
      check('① 実行時エラーが無い', o.errors.length === 0, o.errors.join(' / ').slice(0, 200)); await o.ctx.close(); }
    // ② 第1話
    { const o = await open({ preview: true }); await o.boot();
      const story = await waitStory(o.page, 80);
      check('② デバッグの印の端末では、HOME に着くと第1話が流れる', !!story);
      if (story) {
        check('② 第1話が流れる(第2話ではない)', await story.getAttribute('data-event-story') === IDS[0]);
        await o.page.waitForTimeout(2500); await shot(o.page, '1-title'); // はじまりの題字
        const r = await playThrough(o.page, story, '第1話', { name: '2-ep1', done: new Set() });
        check('② 第1話は 14行で最後まで送れる', r.lines === 14, `${r.lines}行`);
        check('② 台詞に決めた呼び方が出る(ももだけが「メロぱんまん」と呼ぶ・メロソはしゃべらない)', !/メロぱんまん/.test(r.texts) && !/メロちゃん|メッくん/.test(r.texts));
        await o.page.locator('[data-story-ending-close]').dispatchEvent('click').catch(() => {});
        await o.page.waitForTimeout(1200);
        const seen = await o.page.evaluate((k) => { try { return JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { return []; } }, storyKey);
        check('② 見終えると見た印(mh_rhythm_event_story_v1 の id)が付く・新しいキーは無い', seen.includes(IDS[0]) && !seen.includes(IDS[1]));
        await o.boot();
        const again = await waitStory(o.page, 14);
        check('③ 初級を踏破していない人には、開き直しても第2話は届かない', !again);
      }
      check('② 実行時エラーが無い', o.errors.length === 0, o.errors.join(' / ').slice(0, 200)); await o.ctx.close(); }
    // ③ 初級を踏破した人に第2話
    { const o = await open({ preview: true, seen: [IDS[0]], best: { beginner: { depth: 5, clears: 1 } } }); await o.boot();
      const story = await waitStory(o.page, 80);
      check('③ 初級を踏破した人には、第2話が届く', !!story && await story.getAttribute('data-event-story') === IDS[1]);
      if (story) { const r = await playThrough(o.page, story, '第2話', null); check('③ 第2話は 9行', r.lines === 9, `${r.lines}行`); }
      await o.ctx.close(); }
    // ④ ダンジョンの中の帯
    // 曲を開いておく(どの曲も HARD をアシストなしでクリア済み → EXPERT が開く)。保存の形は本物の自己ベストと同じ
    const openExpert = (page) => page.evaluate(() => { const rec = Object.fromEntries(rhythmDungeonPickableIds().map((id) => [id, { HARD: { bestScore: 800000, maxCombo: 10, played: true, clear: true } }]));
      for (const k of ['mh_rhythm_best_v1', 'mh_rhythm_best_v2']) localStorage.setItem(k, JSON.stringify(rec)); });
    const band = async (courseKind, patch, label, expect, { expert = true, from = null } = {}) => {
      const o = from || await open({ preview: true, seen: IDS }); if (!from) await o.boot();
      if (expert) { await o.page.waitForFunction(() => typeof rhythmDungeonPickableIds === 'function', null, { timeout: 30000 }); await openExpert(o.page); await o.boot(); }
      await o.page.waitForFunction(() => typeof RHYTHM_DUNGEON_STORE !== 'undefined', null, { timeout: 30000 }).catch(() => {});
      if (!from) await o.page.evaluate(async ([kind, p]) => {
        await RHYTHM_DUNGEON_STORE.load();
        await RHYTHM_DUNGEON_STORE.update((s) => ({ run: { ...rhythmDungeonNewRun(kind, Date.now(), RHYTHM_DUNGEON_STORE.today()), ...p } }));
      }, [courseKind, patch]);
      for (let i = 0; i < 30 && !(await o.page.$('[data-rhythm-mode-solo]')); i++) {
        const bs = o.page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK|スキップ|確認/ });
        for (let k = 0, n = await bs.count(); k < n; k++) { const b = bs.nth(k); if (await b.isVisible().catch(() => false)) { await b.dispatchEvent('click').catch(() => {}); break; } }
        await o.page.evaluate(() => document.querySelector('button[aria-label="モンヒロビート"]')?.click());
        await o.page.waitForTimeout(700);
      }
      // 潜りの途中の端末なので、どの段でも「ダンジョン」の札から階の地図へ(無限回廊は段の「無限」にまとめた・追記53)
      await o.page.evaluate(() => document.querySelector('[data-rhythm-mode-dungeon]')?.click());
      await o.page.waitForSelector('[data-rhythm-dungeon="map"]', { timeout: 12000 }).catch(async () => { const t = await o.page.evaluate(() => [document.querySelector('[data-rhythm-dungeon]')?.dataset.rhythmDungeon, JSON.stringify(RHYTHM_DUNGEON_STORE.get().run).slice(0,120)]); console.log('  (地図が出ない)', t.join(' / ')); });
      const el = await o.page.$('[data-rhythm-dungeon-story-band]');
      const txt = el ? (await el.innerText()).replace(/\s+/g, ' ') : '';
      check(`④ ${label}`, expect ? (!!el && expect.test(txt)) : !el, txt.slice(0, 80));
      return o;
    };
    // 新しい階の数(12/17・更新から): 中級は3階で、ボスは最後の B3。最後のボスの前の言葉を出す
    { const o = await band('middle', { floor: 3, cleared: 2 }, '中級B3(最後のボスの階)に、ひとこと', /奥から、重い音/); await shot(o.page, '3-boss');
      await o.page.evaluate(() => document.querySelector('[data-rhythm-dungeon-story-band]')?.click()); await o.page.waitForTimeout(300);
      check('④ 帯をタップすると消える', !(await o.page.$('[data-rhythm-dungeon-story-band]')));
      check('④ 実行時エラーが無い', o.errors.length === 0, o.errors.join(' / ').slice(0, 200)); await o.ctx.close(); }
    { const o = await band('endless', { floor: 11, cleared: 10 }, '無限回廊の次が11階(10階に到達)に、ききのひとこと', /10階に到達.*もう10階でつ/); await shot(o.page, '4-endless'); await o.ctx.close(); }
    { const o = await band('endless', { floor: 11, cleared: 10 }, 'EXPERT を開いた曲が無い時の11階には、帯を出さない', null, { expert: false });
      check('④ 代わりに「EXPERT の曲が必要」の知らせが出る', !!(await o.page.$('[data-rhythm-dungeon-need="EXPERT"]')));
      await band('endless', {}, 'EXPERT を開いて戻ると、同じ11階で、ききのひとことが見られる', /10階に到達.*もう10階でつ/, { from: o });
      check('④ 曲を開いた後は、知らせが消える', !(await o.page.$('[data-rhythm-dungeon-need]'))); await o.ctx.close(); }
    { const o = await band('middle', { floor: 2, cleared: 1 }, '中級B2(ふつうの階)には出ない', null); await o.ctx.close(); }
    { const o = await band('endless', { floor: 101, cleared: 100 }, '無限回廊の次が101階(100階に到達)に、4人そろう', /100階に到達.*100階でつ.*100階だって.*100階笑.*全員そろって100階/); await o.ctx.close(); }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG ${failed}件` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
