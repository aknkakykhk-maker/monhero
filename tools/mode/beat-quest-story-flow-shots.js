#!/usr/bin/env node
// ビートクエストの物語の流れ(2026-12-12 r1212-002 社長の決め A)を実際のブラウザで通し、止め絵を撮る。
//   物語の札 → 話の一覧(第1話だけ開く) → 第1話の始まり(届いたソフト・題の札) → 遠征 → 山場の戦い → 勝って終わりのお話 → 次の話(第2話)が開く → 第2話の題の札
//   node tools/mode/beat-quest-story-flow-shots.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-story-flow-shots.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
//   山場の戦いと勝ちは、譜面を叩かずに遊びの状態を置いて作る(物語の流れを見るため)。進み具合のキー mh_beat_quest_open_story_v2 は、試しの端末の中だけで書く
//   共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
//   後半は点検係の指摘3件の確かめ(A: 最後の番が「ためる」でも遠征が終わる / B: 体験版は装備を戦いに使わない / C: 進み具合を読めないときは書かない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8964;
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT_DIR, `flow-${name}-${W}x${H}.png`) }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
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
      localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
      localStorage.removeItem('mh_beat_quest_open_story_v2');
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
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-quest]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-story-open]').count()); i++) await page.waitForTimeout(300);
    check('① クエストの画面に「物語」の札がある', await page.locator('[data-beat-quest-story-open]').count() === 1);
    check('① 試しの鍵の端末は、体験版でも「装備」の札がある(総点検 #1)', await page.locator('[data-beat-quest-gear-open]').count() === 1);
    await shot(page, '1-quest');
    // 話の一覧
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(700);
    const list = await page.evaluate(async () => { const out = []; for (const b of document.querySelectorAll('[data-beat-quest-story-ep]')) { b.click(); await new Promise((r) => setTimeout(r, 60)); const card = (document.querySelector('[data-beat-quest-map-card]')?.innerText || '').replace(/\s+/g, ' '); out.push({ no: Number(b.getAttribute('data-beat-quest-story-ep')), open: b.getAttribute('data-open') === '1', text: `${card}${b.getAttribute('data-done') === '1' ? ' クリア' : ''}` }); } return out; });
    check('② 話の一覧に10話', list.length === 10, `${list.length}話`);
    check('② 初めは第1話だけ開いていて、ほかは題を伏せる', list.length === 10 && list[0].open && list.slice(1).every((x) => !x.open && /？？？/.test(x.text)), list.map((x) => `${x.no}${x.open ? '開' : '閉'}`).join(' '));
    await shot(page, '2-list');
    // 第1話 → 始まりのお話
    await page.evaluate(async () => { document.querySelector('[data-beat-quest-story-ep="1"]')?.click(); await new Promise((r) => setTimeout(r, 100)); document.querySelector('[data-beat-quest-map-go]')?.click(); }); // 地図: 点を選んで「出発」(r1213-005)
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    check('③ 第1話を選ぶと始まりのお話が流れる', await page.locator('[data-event-story="bq_ch1_ep1_start"]').count() === 1);
    await shot(page, '3-ep1-start');
    // 題の札まで送る
    const toBig = async () => { for (let i = 0; i < 400; i++) { const big = await page.evaluate(() => !!document.querySelector('[data-event-story] [data-story-band-big], [data-event-story] .mh-story-band-big')); const txt = await page.evaluate(() => (document.querySelector('[data-event-story]')?.innerText || '')); if (/第1話 旅立ちの朝/.test(txt)) return true; await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] [data-story-buttons] button')].find((x) => x.textContent.trim() === '次へ'); if (b) b.click(); else document.querySelector('[data-event-story] [data-story-sheet]')?.click(); }); await page.waitForTimeout(80); void big; } return false; };
    check('③ 題の札「第1章 はじまりの草原 / 第1話 旅立ちの朝」が出る', await toBig());
    await shot(page, '4-ep1-card');
    // スキップ → 遠征が始まる
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    for (let i = 0; i < 30 && (await page.locator('[data-event-story]').count()); i++) await page.waitForTimeout(200);
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle))); i++) await page.waitForTimeout(200);
    const run = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b && b.run ? { story: b.run.story, foes: b.run.foes.map((f) => f.name) } : null; });
    check('④ 始まりのあと、物語の遠征が始まる(3戦目が第1話の山場)', !!run && run.story === 1 && run.foes[2] === '大きなハム', run ? run.foes.join('→') : 'なし');
    // 山場の戦いの絵(3戦目の状態を置く)
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; const nb = beatQuestTurnStart({ party: s.party, boss: b.run.foes[2], tier: b.tier }); nb.run = { ...b.run, step: 2 }; return { battle: nb }; }));
    await page.waitForTimeout(1500);
    check('⑤ 山場の戦いの画面が出る', await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return !!b && b.foe && b.foe.name === '大きなハム'; }));
    await shot(page, '5-boss-battle');
    // 勝った → 終わりのお話
    const bestBefore = await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().best));
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, ended: true, settled: 2 } }, last: { won: true, dealt: 999, newBest: false, exp: 0, story: 1 } })));
    await page.evaluate(() => beatQuestStoryFinish(1, true));
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story="bq_ch1_ep1_end"]').count()); i++) await page.waitForTimeout(200);
    check('⑥ 勝つと終わりのお話が流れる', await page.locator('[data-event-story="bq_ch1_ep1_end"]').count() === 1);
    await shot(page, '6-ep1-end');
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    await page.waitForTimeout(800);
    check('⑥ 物語の遠征は今週の最大ダメージに数えない', bestBefore === await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().best)));
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_story_v2') || 'null'));
    check('⑦ 進み具合が新しいキーに残る(始まりを見た・山場に勝った)', !!saved && saved.v === 1 && saved.started.includes(1) && saved.cleared.includes(1), JSON.stringify(saved));
    const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_rhythm_event_story_v1') || '[]').filter((x) => /^bq_/.test(x)));
    check('⑦ 終わりを見たら回想の第1話が開く(見た印 bq_ch1_ep1)', seen.includes('bq_ch1_ep1'), seen.join(','));
    // 戦いを閉じて一覧へ → 第2話が開いている
    await page.evaluate(() => beatQuestTurnClose());
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(800);
    const list2 = await page.evaluate(async () => { const out = []; for (const b of document.querySelectorAll('[data-beat-quest-story-ep]')) { b.click(); await new Promise((r) => setTimeout(r, 60)); const card = (document.querySelector('[data-beat-quest-map-card]')?.innerText || '').replace(/\s+/g, ' '); out.push({ no: Number(b.getAttribute('data-beat-quest-story-ep')), open: b.getAttribute('data-open') === '1', text: `${card}${b.getAttribute('data-done') === '1' ? ' クリア' : ''}` }); } return out; });
    check('⑧ 次の話(第2話)が開き、第1話はクリア', list2.length === 10 && list2[1].open && /色の抜けた草原/.test(list2[1].text) && /クリア/.test(list2[0].text) && !list2[2].open, list2.slice(0, 3).map((x) => x.text).join(' / '));
    await shot(page, '7-list-next');
    // 第2話 → 題の札
    await page.evaluate(async () => { document.querySelector('[data-beat-quest-story-ep="2"]')?.click(); await new Promise((r) => setTimeout(r, 100)); document.querySelector('[data-beat-quest-map-go]')?.click(); }); // 地図: 点を選んで「出発」(r1213-005)
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story="bq_ch1_ep2_start"]').count()); i++) await page.waitForTimeout(200);
    check('⑨ 第2話の始まり(題の札から)が流れる', await page.locator('[data-event-story="bq_ch1_ep2_start"]').count() === 1);
    await shot(page, '8-ep2-card');
    // ── 点検係の指摘3件(r1212-002)の確かめ ──
    // A. ボス戦の最後の番が「ためる」でも遠征が終わり、次の話が開く(精算1回・次戦なし)
    for (let i = 0; i < 20 && (await page.locator('[data-event-story]').count()); i++) {
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
      await page.waitForTimeout(300);
    }
    for (let i = 0; i < 30 && !(await page.evaluate(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run && BEAT_QUEST_STORE.get().battle.run.story === 2))); i++) await page.waitForTimeout(200);
    const rest = await page.evaluate(async () => {
      await BEAT_QUEST_STORE.update((s) => {
        const b = s.battle; const nb = beatQuestTurnStart({ party: s.party, boss: b.run.foes[2], tier: b.tier });
        nb.run = { ...b.run, step: 2, settled: 1 }; nb.round = BEAT_QUEST_BOSS_ROUNDS; nb.killed = true; nb.foe = { ...nb.foe, hp: 0 };
        const i = nb.members.findIndex((m) => m.hp > 0); nb.queue = [{ who: 'ally', i }];
        return { battle: nb };
      });
      await beatQuestTurnRest();
      await new Promise((r) => setTimeout(r, 1500));
      const b = BEAT_QUEST_STORE.get().battle;
      return { over: b && b.over, ended: !!(b && b.run && b.run.ended), settled: b && b.run && b.run.settled, last: BEAT_QUEST_STORE.get().last, saved: JSON.parse(localStorage.getItem('mh_beat_quest_open_story_v2') || 'null') };
    });
    check('A. 最後の番が「ためる」でも遠征が終わる(勝ち・精算は1回)', rest.over === 'win' && rest.ended && rest.settled === 2, JSON.stringify({ over: rest.over, ended: rest.ended, settled: rest.settled }));
    check('A. 「ためる」で終わっても次の話(第3話)が開く', !!rest.saved && rest.saved.cleared.includes(2), JSON.stringify(rest.saved));
    // 終わりのお話は結果の画面を閉じたときに流す(r1213-005 一連の流れ: 勝ち → 結果 → お話 → 地図)
    check('A. 決着のあとは結果の画面が出る(お話はまだ流さない)', await page.locator('[data-beat-quest-run-result]').count() === 1 && await page.locator('[data-event-story="bq_ch1_ep2_end"]').count() === 0);
    await page.evaluate(() => { const s = document.querySelector('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]'); if (s) s.click(); });
    await page.waitForTimeout(400);
    await page.evaluate(() => document.querySelector('[data-beat-quest-close]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-event-story="bq_ch1_ep2_end"]').count()); i++) await page.waitForTimeout(200);
    check('A. 結果の画面を閉じると終わりのお話が流れる', await page.locator('[data-event-story="bq_ch1_ep2_end"]').count() === 1);
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); });
    await page.waitForTimeout(500);
    await page.evaluate(() => beatQuestTurnClose());
    // B. 体験版は保存した装備を戦いに使わない(保存値はそのまま)
    const gear = await page.evaluate(async () => {
      const base = BEAT_QUEST_GEAR_BASES.find((g) => g.slot === 'weapon');
      const s0 = BEAT_QUEST_STORE.get();
      const items = [{ uid: 'gchk1', base: base.id, rarity: base.rarity }];
      const loadout = Object.fromEntries(s0.party.members.map((m, i) => [beatQuestMemberKey(m), i === 0 ? { weapon: 'gchk1' } : {}]));
      await BEAT_QUEST_STORE.update(() => ({ gear: beatQuestNormalizeGear({ items }), loadout }));
      const s = BEAT_QUEST_STORE.get();
      // 鍵の無い端末の体験版として確かめる(試しの鍵の端末は装備を出す・総点検 #1)。終わったら鍵を戻す
      localStorage.removeItem('mh_beat_quest_preview_proto');
      const eq = beatQuestEquipOf(s);
      await beatQuestStoryBegin(1, 1);
      await new Promise((r) => setTimeout(r, 800));
      const b = BEAT_QUEST_STORE.get().battle;
      const ref = beatQuestRunStart({ party: s.party, boss: b.run.foes[2], tier: b.tier, seed: b.run.seed, equip: { gear: { items: [] }, loadout: {} } });
      const withGear = beatQuestRunStart({ party: s.party, boss: b.run.foes[2], tier: b.tier, seed: b.run.seed, equip: { gear: s.gear, loadout: s.loadout } });
      const fx = (x) => JSON.stringify(x.members.map((m) => m.fx || null));
      const after = BEAT_QUEST_STORE.get();
      const keyed = (() => { localStorage.setItem('mh_beat_quest_preview_proto', '1'); return beatQuestEquipOf(s).gear.items.length === 1; })();
      return { trial: BEAT_QUEST_TRIAL_NO_GEAR, keyed, empty: eq.gear.items.length === 0, same: fx(b) === fx(ref), differs: fx(withGear) !== fx(ref), kept: after.gear.items.length === 1 && !!Object.values(after.loadout).find((o) => o && o.weapon === 'gchk1') };
    });
    check('B. 鍵の無い端末の体験版は保存した装備を戦いに渡さない', gear.trial === true && gear.empty && gear.same && gear.differs, JSON.stringify(gear));
    check('B. 保存した装備・付け方は消さない', gear.kept);
    check('B. 試しの鍵の端末は、体験版でも装備を戦いに渡す', gear.keyed === true);
    await page.evaluate(() => beatQuestTurnClose());
    // C. 進み具合を読めなかったときは書かない(前の記録を空で上書きしない)・書けなくても戦いには進む
    const keep = await page.evaluate(async () => {
      const before = localStorage.getItem('mh_beat_quest_open_story_v2');
      const gi = Storage.prototype.getItem; let failRead = true;
      try { if (typeof _memStore !== 'undefined') delete _memStore.mh_beat_quest_open_story_v2; } catch (_) { /* 無ければよい */ }
      Storage.prototype.getItem = function (k) { if (failRead && k === 'mh_beat_quest_open_story_v2') throw new Error('read'); return gi.call(this, k); };
      let loaded, marked, began;
      try { loaded = await beatQuestStoryLoad(); marked = await beatQuestStoryMark('cleared', 9); began = await beatQuestStoryBegin(3, 1); }
      finally { failRead = false; Storage.prototype.getItem = gi; }
      const unchanged = localStorage.getItem('mh_beat_quest_open_story_v2') === before;
      // 書けないとき: 印は書けないが戦いには進む
      const si = Storage.prototype.setItem; const ws = window.storage;
      Storage.prototype.setItem = function (k, v) { if (k === 'mh_beat_quest_open_story_v2') throw new Error('write'); return si.call(this, k, v); };
      let went = false;
      try {
        await BEAT_QUEST_STORE.update(() => ({ battle: null }));
        const p = await beatQuestStoryLoad();
        await beatQuestStoryMark('started', 3);
        went = p !== null;
      } finally { Storage.prototype.setItem = si; }
      void ws;
      return { loaded, marked, began, unchanged, went };
    });
    check('C. 読めなかったときは null で、書かずに始めない', keep.loaded === null && keep.marked === null && keep.began === false && keep.unchanged, JSON.stringify(keep));
    check('C. 書くのに失敗しても止まらない', keep.went === true);
    // 一覧の窓のやり直しの表示
    await page.evaluate(() => { try { if (typeof _memStore !== 'undefined') delete _memStore.mh_beat_quest_open_story_v2; } catch (_) { /* 無ければよい */ } const gi = Storage.prototype.getItem; window.__gi = gi; Storage.prototype.getItem = function (k) { if (k === 'mh_beat_quest_open_story_v2') throw new Error('read'); return gi.call(this, k); }; });
    // 地図(r1213-005)は開いたままなので、一度クエストの画面へ戻ってから開き直す(開くときに読む)
    await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-map] button')].find((x) => /クエストへ/.test(x.innerText || x.getAttribute('aria-label') || ''))?.click());
    await page.waitForTimeout(500);
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(800);
    check('C. 一覧の窓は読めなかったとき、やり直しの札を出す', await page.locator('[data-beat-quest-story-fail]').count() === 1);
    await shot(page, '9-load-fail');
    await page.evaluate(() => { Storage.prototype.getItem = window.__gi; });
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-beat-quest-story-fail] button')][0]; if (b) b.click(); });
    await page.waitForTimeout(800);
    check('C. 「もう一度読み込む」で一覧に戻る', await page.locator('[data-beat-quest-story-ep]').count() === 10 && await page.locator('[data-beat-quest-story-fail]').count() === 0);
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
