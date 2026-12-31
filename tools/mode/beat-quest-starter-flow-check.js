#!/usr/bin/env node
// ビートクエストの最初の相棒(社長 12/14・第2版OK)の流れを実際のブラウザで通し、止め絵を撮る。
//   相棒を選んでいない端末で第1話 → 始まりの前半 → 相棒を選ぶ画面(30種・フロリエルの印が入なら31種・属性で絞る・ボタンで決める)→ 後半 → 相棒1体の戦い(敵 ×0.45)→
//   第3話で1体目の仲間・第5話で2体目の仲間(3体そろうまで隊の入れ替えは閉じる)→ デバッグの「ビートクエストのセーブを消す」(消すキー・残すキー)
//   node tools/mode/beat-quest-starter-flow-check.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-starter-flow-check.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
//   保存は試しの端末の中だけ。共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8967;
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
      localStorage.removeItem('mh_beat_quest_open_starter_v2'); // 相棒をまだ選んでいない端末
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
    // 初めての人の流れ(⑥ 2026-12-15): 第1話をクリアするまでは、入口を出さずにすぐ第1話の始まりのお話が流れる(地図から選ばない)
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());

    const skipStory = async () => { for (let i = 0; i < 20 && (await page.locator('[data-event-story]').count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); }); await page.waitForTimeout(300); } };
    const storyText = async () => { let t = ''; for (let i = 0; i < 200; i++) { t += await page.evaluate(() => (document.querySelector('[data-event-story]') || {}).innerText || ''); const more = await page.evaluate(() => { const r = document.querySelector('[data-event-story]'); if (!r) return false; r.click(); return true; }); if (!more) break; await page.waitForTimeout(120); } return t; };
    // 名前と染めの窓(⑦ 2026-12-15・相棒を選んだ直後と仲間が入った直後)は飛ばす
    const skipLook = async () => { for (let i = 0; i < 12; i++) { await page.waitForTimeout(300); const hit = await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-look-skip]'); if (b) b.click(); return !!b; }); if (!hit && i > 3) break; } };
    const waitFor = async (fn, n = 40) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };
    // 第1話 → 前半(入口のボタンを押しただけで始まる)
    await waitFor(() => !!document.querySelector('[data-event-story]'), 60);
    check('① 初めての端末は入口(3体の絵)を出さずに第1話へ', await page.locator('[data-rhythm-hub-stage]').count() === 0);
    // 始まりは前半だけ(2026-12-24 書き直し・r1223-252)。第0章は、第1・6・9話を初めて終えた後の回想へ移した(下の①')
    check('① 相棒を選んでいない初めての端末で第1話を始めると、始まりの前半(bq_ch1_ep1_pre)が流れる', await page.locator('[data-event-story="bq_ch1_ep1_pre"]').count() === 1);
    const preLines = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep1_pre').script);
    check('① 前半は選ぶ行(タクト「選んでください！」)で終わり、相棒の名前の行は無い', preLines.length > 10 && !!preLines[preLines.length - 1].pickHere && !preLines.some((l) => l.need === 'pick'));
    check('① 前半に「マスモンたち」の台詞が無い(選ぶ前)', !preLines.some((l) => /マスモンたち/.test(l.t || '')));
    await skipStory();
    await waitFor(() => !!document.querySelector('[data-beat-quest-starter]'));
    check('② 前半を閉じると相棒を選ぶ画面が出る', await page.locator('[data-beat-quest-starter]').count() === 1);
    // フロリエル(2026-12-19 台帳 r1219-004「相棒の候補に入れる」)は公開の印 FLORIEL_OPEN の内側。印が切なら30種・入なら31種(フロリエルの札がある)
    const florielOpen = await page.evaluate(() => typeof FLORIEL_OPEN !== 'undefined' && !!FLORIEL_OPEN);
    const starterN = await page.locator('[data-beat-quest-starter-card]').count(), florielN = await page.locator('[data-beat-quest-starter-card="Floriel"]').count();
    check(`② 一覧は${florielOpen ? '31種(フロリエルあり)' : '30種(フロリエルなし)'}・ジャックはいない`, starterN === (florielOpen ? 31 : 30) && florielN === (florielOpen ? 1 : 0) && await page.locator('[data-beat-quest-starter-card="Jack"]').count() === 0, `${starterN}種・フロリエル ${florielN}`);
    check('② 選ぶまで「力を借りる」は押せない', await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]').disabled));
    await shot(page, '1-pick');
    await page.evaluate(() => document.querySelector('[data-beat-quest-starter-card="Mocchi"]')?.click());
    await page.waitForTimeout(300);
    await shot(page, '2-pick-mocchi');
    await page.evaluate(() => document.querySelector('[data-beat-quest-starter-el] [data-beat-quest-pick-el-item="water"]')?.click());
    await page.waitForTimeout(300);
    const water = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-starter-card]')].map((b) => [b.getAttribute('data-beat-quest-starter-card'), beatQuestSpeciesOf(b.getAttribute('data-beat-quest-starter-card')).el]));
    check('② 水で絞ると水の子だけ(5種)', water.length === 5 && water.every((x) => x[1] === 'water'), water.map((x) => x[0]).join(' '));
    await page.evaluate(() => document.querySelector('[data-beat-quest-starter-card="Undine"]')?.click());
    await page.waitForTimeout(300);
    check('② 札を押すと下の欄にその子(名前・必殺・強さ)が出て、ボタンが押せる', await page.evaluate(() => /ウンディーネ/.test(document.querySelector('[data-beat-quest-starter-sel]').innerText) && /必殺/.test(document.querySelector('[data-beat-quest-starter-sel]').innerText) && !document.querySelector('[data-beat-quest-starter-go]').disabled));
    check('② 札を押しただけでは決まらない(まだ書かない)', await page.evaluate(() => !localStorage.getItem('mh_beat_quest_open_starter_v2') && !BEAT_QUEST_STORE.get().starter));
    await shot(page, '3-pick-water');
    { const w = await page.evaluate(() => { const g = document.querySelector('[data-beat-quest-starter]'); return { sw: g.scrollWidth, cw: g.clientWidth, doc: document.documentElement.scrollWidth, vw: innerWidth }; });
      check('② 横にはみ出さない', w.sw <= w.cw + 1 && w.doc <= w.vw + 1, JSON.stringify(w)); }
    await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]')?.click());
    await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_post"]') || !!document.querySelector('[data-beat-quest-look]'));
    check('③ 選んだ直後には名前と色の窓を出さない(力を借りるだけ・r1226-237)', await page.locator('[data-beat-quest-look]').count() === 0);
    check('③ 決めると後半(bq_ch1_ep1_post)が流れる', await page.locator('[data-event-story="bq_ch1_ep1_post"]').count() === 1);
    const post = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep1_post').script);
    check('③ 後半は相棒の名前で話す({pick} が残らない)', post.some((l) => /ウンディーネ/.test(`${l.t || ''}${l.fxText || ''}`)) && !post.some((l) => /\{(pick|j1|j2|rest)\}/.test(`${l.t || ''}${l.fxText || ''}`)));
    check('③ 後半の頭に背景と曲が付いている', !!(post[0] && post[0].bg && post[0].bgm), JSON.stringify({ bg: post[0] && post[0].bg, bgm: post[0] && post[0].bgm }));
    const mid = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep1_end').script); // 残った3体を見る行は、勝った後の場面へ移った(2026-12-31 r1226-602)
    check('③ 中庭に残った子は ライガー・スエゾー・モッチー', mid.some((l) => /ライガーとスエゾーとモッチー/.test(l.fxText || '')));
    await shot(page, '4-post');
    const saved1 = await page.evaluate(() => ({ st: JSON.parse(localStorage.getItem('mh_beat_quest_open_starter_v2') || 'null'), party: (JSON.parse(localStorage.getItem('mh_beat_quest_open_party_v2') || 'null') || { members: [] }).members.map((m) => m.sp) }));
    check('③ 新しいキーに相棒が残る', !!saved1.st && saved1.st.v === 1 && saved1.st.pick === 'Undine' && saved1.st.joined.length === 0, JSON.stringify(saved1.st));
    check('③ 隊は 相棒・スエゾー・モッチー(水の相棒なので水のライガーは入らない)', saved1.party.join(',') === 'Undine,Suezo,Mocchi', saved1.party.join(','));
    await skipStory();
    await waitFor(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run));
    const b1 = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; const full = beatQuestFoeStats(b.run.foes[0], b.tier); return { story: b.run.story, members: b.members.map((m) => m.sp), hp: b.foe.hpMax, full: full.hpMax, teach: BEAT_QUEST_LESSON3.hp[0], next: (() => { const s = BEAT_QUEST_STORE.get(), x = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss: beatQuestStoryBossOf(2), tier: 1, seed: 11, equip: null, progression: true, ch: 1 }); return x.foe.hpMax / beatQuestFoeStats(x.run.foes[0], x.tier).hpMax; })() }; });
    check('④ 第1話の戦いは相棒1体', b1.story === 1 && b1.members.join(',') === 'Undine', JSON.stringify(b1));
    check('④ 第1話の1戦目の敵のライフは、教えるための数', b1.hp === b1.teach && b1.hp < b1.full, `${b1.hp} / ${b1.teach}`); // r1226-346
    check('④ ほかの話の敵の体力は、相棒1体なら ×0.45', Math.abs(b1.next - 0.45) < 0.01, String(b1.next));
    await page.waitForTimeout(1500);
    await shot(page, '5-battle-1');
    // 勝ったことにして閉じる(勝った時と同じく進み具合の知らせを出す)→ 入口が開く → 今週のボスの札からクエストの画面へ。隊は相棒1体・入れ替えは開かない
    await page.evaluate(async () => { await beatQuestStoryMark('cleared', 1); window.dispatchEvent(new Event('mh-beat-quest-story')); await beatQuestTurnClose(); });
    // 終わりのお話(⑤'): 前半 → 名前 → 色 → 後半。聞く前に閉じても、次の話の前に続きが出る。聞いた後は二度と出ない
    const asks = () => page.evaluate(() => Object.entries((BEAT_QUEST_STORE.get().party || {}).look || {}).filter(([, x]) => x.ask).map(([k, x]) => `${k}${x.ask}`).join());
    const look = (kind) => waitFor(`!!document.querySelector('[data-beat-quest-look="${kind}"]')`), story = (id) => waitFor(`!!document.querySelector('[data-event-story="${id}"]')`);
    const tapLook = (sel) => page.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sel);
    check("⑤' 相棒にまだ名前と色を聞いていない印がある", await asks() === 'Undine2', await asks());
    await page.evaluate(() => { beatQuestStoryEnding(1, () => { window.__endDone = 1; }); });
    check("⑤' 終わりの前半が流れ、最後が「なんて呼ぶ？」", await story('bq_ch1_ep1_end1') && await page.evaluate(() => { const s = beatQuestLiveStoryOf('bq_ch1_ep1_end1').script; return !!s[s.length - 1].lookHere && s.some((l) => /相棒ぢゃん/.test(l.t || '')); }));
    await skipStory();
    check("⑤' 名前の窓が出る", await look('name'));
    await page.fill('[data-beat-quest-look-name]', 'しずく'); await tapLook('[data-beat-quest-look-ok]');
    check("⑤' 続けて色の窓が出る", await look('dye'));
    await waitFor(() => (((BEAT_QUEST_STORE.get().party || {}).look || {}).Undine || {}).ask === 1);
    check("⑤' 名前だけ済んだら、残りは色だけ", await asks() === 'Undine1', await asks());
    // ここで閉じて開き直した時と同じ: 窓を消して、次の話を始める
    await page.evaluate(() => { beatQuestLookAsk(null); }); await page.waitForTimeout(300);
    await page.evaluate(() => { void beatQuestStoryBegin(2, 2); });
    check("⑤' 窓の途中で閉じた人には、次の話の前に色の窓だけが出る(名前は二度聞かない)", await look('dye') && await page.evaluate(() => !BEAT_QUEST_STORE.get().battle));
    await tapLook('[data-beat-quest-look-skip]');
    check("⑤' 済んだら第2話の始まりへ進む・印が消える", await story('bq_ch1_ep2_start') && await asks() === '', await asks());
    await page.evaluate(() => { beatQuestStoryAfter = null; }); await skipStory();
    const again = await page.evaluate(() => { beatQuestStoryEnding(1, null); return beatQuestLiveStoryOf('bq_ch1_ep1_end').script.some((l) => l.lookHere); });
    check("⑤' 聞き終えた後・前の流れで聞いた記録では、終わりは1本で流れ、聞く行も窓も出ない", await story('bq_ch1_ep1_end') && again === false);
    await skipStory(); await page.waitForTimeout(500);
    check("⑤' 二重に出ない", await page.locator('[data-beat-quest-look]').count() === 0);
    check("⑤' 付けた名前で呼ぶ", await page.evaluate(() => /しずく/.test(beatQuestLiveStoryOf('bq_ch1_ep1_end2').script[0].t || '') && !!beatQuestLiveStoryOf('bq_ch1_ep1_end2').script[0].bg));
    await waitFor(() => !!document.querySelector('[data-rhythm-hub-stage]'));
    check('⑤ 第1話をクリアしたら入口が開く', await page.locator('[data-rhythm-hub-stage]').count() === 1);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click());
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    await waitFor(() => !!document.querySelector('[data-beat-quest-slot]'));
    const slots = await page.evaluate(() => document.querySelectorAll('[data-beat-quest-slot]').length);
    check('⑤ 3体そろうまで、クエストの画面の隊は入った子だけ', slots === 1, `${slots}体`);
    if (slots) { await page.evaluate(() => document.querySelector('[data-beat-quest-slot]').click()); await page.waitForTimeout(500);
      check('⑤ 3体そろうまで、隊の入れ替えの窓は開かない', await page.locator('[data-beat-quest-pick]').count() === 0); }
    await shot(page, '6-quest-locked');
    // 第2話は相棒1体のまま
    await page.evaluate(() => { void beatQuestStoryBegin(2, 2); });
    await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep2_start"]'));
    check('⑥ 第2話の始まりは、だれも力を貸さない(足あとだけ)', await page.evaluate(() => { const t = beatQuestLiveStoryOf('bq_ch1_ep2_start').script.map((l) => `${l.t || ''}${l.fxText || ''}`).join(''); return /足あと/.test(t) && !/力を貸してくれる|仲間に加わった/.test(t); }));
    await skipStory();
    await waitFor(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run && BEAT_QUEST_STORE.get().battle.run.story === 2));
    check('⑥ 第2話の戦いは相棒1体', await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return s.battle.members.length === 1 && s.battle.members[0].sp === 'Undine' && s.starter.joined.length === 0; }));
    await page.evaluate(async () => { await beatQuestStoryMark('cleared', 2); await beatQuestTurnClose(); });
    // 第3話 → 1体目の仲間
    await page.evaluate(() => { void beatQuestStoryBegin(3, 2); });
    await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep3_start"]'));
    const ep3 = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep3_start').script.map((l) => `${l.t || ''}${l.fxText || ''}`).join('\n'));
    check('⑥ 第3話の始まりで、1体目(スエゾー)が力を貸してくれる(まだ仲間とは言わない)', /スエゾーが力を貸してくれる/.test(ep3) && !/仲間に加わった/.test(ep3));
    await skipStory();
    await waitFor(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run && BEAT_QUEST_STORE.get().battle.run.story === 3));
    const b3 = await page.evaluate(() => ({ st: BEAT_QUEST_STORE.get().starter, members: BEAT_QUEST_STORE.get().battle.members.map((m) => m.sp) }));
    check('⑥ 第3話の戦いは2体(相棒・スエゾー)・キーに入った仲間が残る', b3.members.join(',') === 'Undine,Suezo' && b3.st.joined.join(',') === 'Suezo', JSON.stringify(b3));
    // 間の場面は、2戦目が宝箱の時とそうでない時で1行ずつ
    const mids = await page.evaluate(() => { const f = BEAT_QUEST_STORE.get().battle.run.foes[1], was = f.kind, at = (k) => { f.kind = k; return beatQuestLiveStoryOf('bq_ch1_ep3_mid').script.map((l) => l.fxText).filter(Boolean); /* 台詞は次の行に分かれて出る(r1226-597) */ }; const r = [at('minion'), at('mimic')]; f.kind = was; return r; });
    check('⑥ 間の場面は、2戦目の相手に合う1行だけ', mids.every((x) => x.length === 1) && !/宝箱/.test(mids[0][0]) && /宝箱/.test(mids[1][0]), JSON.stringify(mids));
    await page.evaluate(async () => { await beatQuestStoryMark('cleared', 3); await beatQuestTurnClose(); beatQuestStoryEnding(3, null); });
    check("⑥' 第3話の終わりで仲間になり、名前と色を聞く", await story('bq_ch1_ep3_end1') && await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep3_end1').script.some((l) => /スエゾーが仲間に加わった/.test(l.fxText || ''))));
    await skipStory(); const l3 = await look('name'); await skipLook();
    check("⑥' 窓の後、終わりの後半へ続く", l3 && await story('bq_ch1_ep3_end2')); await skipStory();
    await page.waitForTimeout(600);
    // 第5話 → 2体目・3体そろう
    await page.evaluate(async () => { await beatQuestStoryMark('cleared', 4); });
    await page.evaluate(() => { void beatQuestStoryBegin(5, 2); });
    await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep5_start"]'));
    const ep5 = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep5_start').script.map((l) => `${l.t || ''}${l.fxText || ''}`).join('\n'));
    check('⑦ 第5話の始まりで、2体目(モッチー)が力を貸してくれる', /モッチーが力を貸してくれる/.test(ep5) && !/仲間に加わった/.test(ep5));
    await skipStory();
    await waitFor(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run && BEAT_QUEST_STORE.get().battle.run.story === 5));
    const b5 = await page.evaluate(() => ({ st: BEAT_QUEST_STORE.get().starter, members: BEAT_QUEST_STORE.get().battle.members.map((m) => m.sp), hp: BEAT_QUEST_STORE.get().battle.foe.hpMax, full: beatQuestFoeStats(BEAT_QUEST_STORE.get().battle.run.foes[0], BEAT_QUEST_STORE.get().battle.tier).hpMax, up: beatQuestArmFoeUp(BEAT_QUEST_STORE.get().battle.foe.lv)[0] }));
    // 3体なら少人数用の弱体化なし。第5話の初戦で、物語の初戦補正(1.01)が1回だけ掛かり、そのあと武器の能力の分(社長 r1226-591・敵Lv3 は 1.125)が1回掛かる。
    check('⑦ 第5話は3体・敵は弱くせず、初戦の補正を1回だけ掛ける', b5.members.join(',') === 'Undine,Suezo,Mocchi' && b5.up === 1.125 && b5.hp === Math.round(Math.round(Math.round(b5.full * 1.01) * b5.up) * 1.07 /* 隊の道具の分の上乗せ(第3話から) */) && b5.st.joined.length === 2, JSON.stringify(b5));
    await page.evaluate(() => beatQuestTurnClose());
    await page.waitForTimeout(800);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /クエストへ/.test(`${x.getAttribute('aria-label') || ''}${x.textContent || ''}`)); if (b) b.click(); });
    await page.waitForTimeout(600);
    check('⑦ 3体そろったら、クエストの画面の隊は3体', await page.evaluate(() => document.querySelectorAll('[data-beat-quest-slot]').length) === 3);
    await shot(page, '8-quest-three');
    check('⑦ 3体そろったら、隊の入れ替えが開く', await page.evaluate(async () => { const b = document.querySelector('[data-beat-quest-slot]'); if (!b) return false; b.click(); await new Promise((r) => setTimeout(r, 500)); return !!document.querySelector('[data-beat-quest-pick]'); }));
    await page.keyboard.press('Escape').catch(() => {});
    // 第4話のピクシー(相棒がピクシーでない)
    check('⑧ 第4話: 相棒がピクシーでなければ、ピクシーは今の台本どおり', await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep4_end').script.some((l) => /仲間に入れてほしい/.test(l.t || ''))));
    // デバッグの「ビートクエストのセーブを消す」: 消すキーと残すキー
    const reset = await page.evaluate(async () => {
      const keep = { mh_gear_common_v1: '{"v":1,"items":[]}', mh_gear_common_loadout_v1: '{"v":1}', mh_gear_common_book_v1: '{"v":1}', mh_gear_common_migrated_v1: 'true', mh_beat_quest_rank_v1: '{"week":"x"}', mh_beat_quest_preview_proto: '1', mh_rhythm_dungeon_v1: '{"x":1}' };
      Object.entries(keep).forEach(([k, v]) => localStorage.setItem(k, v));
      localStorage.setItem('mh_beat_quest_open_weapons_v2', '{"items":[]}');
      const before = BEAT_QUEST_RESET_KEYS.filter((k) => localStorage.getItem(k) !== null && localStorage.getItem(k) !== 'null');
      const ok = await beatQuestResetSave();
      const left = BEAT_QUEST_RESET_KEYS.filter((k) => localStorage.getItem(k) !== null && localStorage.getItem(k) !== 'null');
      const kept = Object.entries(keep).filter(([k, v]) => localStorage.getItem(k) === v).map(([k]) => k);
      return { ok, before, left, kept, keepN: Object.keys(keep).length };
    });
    check('⑨ 消す前はビートクエストのキーがある', reset.before.includes('mh_beat_quest_open_starter_v2') && reset.before.includes('mh_beat_quest_open_party_v2') && reset.before.includes('mh_beat_quest_open_story_v2'), reset.before.join(' '));
    check('⑨ ビートクエストだけのキーは全部消える', reset.ok && reset.left.length === 0, reset.left.join(' '));
    check('⑨ 共通の装備・ランキングの控え・見る印・ダンジョンのキーは残る', reset.kept.length === reset.keepN, reset.kept.join(' '));
    // 「最初からやり直す」のボタンと確かめの窓。上に残った窓は閉じてから、いちばん手前に描く
    await page.evaluate(() => { document.querySelectorAll('[data-beat-quest-pick]').forEach((x) => { const d = x.closest('[role="dialog"]') || x.parentElement; if (d) d.style.display = 'none'; }); const d = document.createElement('div'); d.id = 'dbgshot'; d.style.cssText = 'position:fixed;inset:0;z-index:70000;background:#0f172a;padding:16px;overflow:auto'; document.body.appendChild(d); ReactDOM.createRoot(d).render(React.createElement(BeatQuestResetButton)); });
    // 公開の印が真の版では、見る印が残っている端末にも出さない。偽の版(公開前・公開を取り消した後)では、押した時の動きまで見る
    if (await page.evaluate(() => BEAT_QUEST_RELEASE === true)) {
      await page.waitForTimeout(1500); const seen = await page.evaluate(() => ({ mark: localStorage.getItem('mh_beat_quest_preview_proto'), host: !!document.getElementById('dbgshot'), n: document.querySelectorAll('[data-beat-quest-reset]').length }));
      check('⑨ 公開した版では、見る印が残っていても「最初からやり直す」のボタンがどこにも無い', seen.mark === '1' && seen.host && seen.n === 0, JSON.stringify(seen));
    } else {
    await page.waitForSelector('[data-beat-quest-reset]'); await shot(page, '7-debug');
    const stay = await page.evaluate(async () => { localStorage.setItem('mh_beat_quest_open_ui_v2', '{"x":1}'); const wait = () => new Promise((r) => setTimeout(r, 300)); document.querySelector('[data-beat-quest-reset]').click(); await wait(); const t = (document.querySelector('[data-beat-quest-reset-ask]') || { innerText: '' }).innerText.replace(/\s+/g, ''); return { t }; });
    check('⑨ 押すと確かめの窓が開き、何が消えて何が消えないかを言う', /ビートクエストだけを最初からにします/.test(stay.t) && /モンヒロビートの記録や、ほかの遊びのデータは消えません/.test(stay.t), stay.t); await shot(page, '7-debug-confirm');
    check('⑨ 「やめる」なら消さない', await page.evaluate(async () => { document.querySelector('[data-beat-quest-reset-no]').click(); await new Promise((r) => setTimeout(r, 300)); const ok = !document.querySelector('[data-beat-quest-reset-ask]') && localStorage.getItem('mh_beat_quest_open_ui_v2') === '{"x":1}'; localStorage.removeItem('mh_beat_quest_open_ui_v2'); return ok; }));
    }
    // ①' 第0章は始まりに挟まず、第1・6・9話を初めて終えた後の回想で見せる(2026-12-24)
    const gate = await page.evaluate(() => ({ pre: beatQuestStoryIdOf(1, 'pre'), no: [1, 2, 6, 9, 10].map((n) => beatQuestPrologueNo(`bq_ch1_ep${n}_prologue`)), first: beatQuestLiveStoryOf('bq_ch1_ep1_pre').script.some((l) => /^第0章/.test(l.fxText || '')) }));
    check("①' 始まりは前半(bq_ch1_ep1_pre)だけ・第0章は第1・6・9話の後", gate.pre === 'bq_ch1_ep1_pre' && gate.first === false && gate.no.join() === '1,0,6,9,0', JSON.stringify(gate));
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
