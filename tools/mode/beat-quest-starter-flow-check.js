#!/usr/bin/env node
// ビートクエストの最初の相棒(社長 12/14・第2版OK)の流れを実際のブラウザで通し、止め絵を撮る。
//   相棒を選んでいない端末で第1話 → 始まりの前半 → 相棒を選ぶ画面(30種・フロリエルの印が入なら31種・属性で絞る・ボタンで決める)→ 後半 → 相棒1体の戦い(敵 ×0.45)→
//   第2話で1体目の仲間・第3話で2体目の仲間(3体そろうまで隊の入れ替えは閉じる)→ デバッグの「ビートクエストのセーブを消す」(消すキー・残すキー)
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
    await page.addInitScript(() => {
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

    const skipStory = async () => { for (let i = 0; i < 20 && (await page.locator('[data-event-story]').count()); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); }); await page.waitForTimeout(300); } };
    const storyText = async () => { let t = ''; for (let i = 0; i < 200; i++) { t += await page.evaluate(() => (document.querySelector('[data-event-story]') || {}).innerText || ''); const more = await page.evaluate(() => { const r = document.querySelector('[data-event-story]'); if (!r) return false; r.click(); return true; }); if (!more) break; await page.waitForTimeout(120); } return t; };
    // 名前と染めの窓(⑦ 2026-12-15・相棒を選んだ直後と仲間が入った直後)は飛ばす
    const skipLook = async () => { for (let i = 0; i < 12; i++) { await page.waitForTimeout(300); const hit = await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-look-skip]'); if (b) b.click(); return !!b; }); if (!hit && i > 3) break; } };
    const waitFor = async (fn, n = 40) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };
    // 第1話 → 前半(入口のボタンを押しただけで始まる)
    await waitFor(() => !!document.querySelector('[data-event-story]'), 60);
    check('① 初めての端末は入口(3体の絵)を出さずに第1話へ', await page.locator('[data-rhythm-hub-stage]').count() === 0);
    // 第0章(#10171・12/18): 記録の無い初めての端末では、前半の台本に第0章を差した物(bq_ch1_ep1_prologue)が流れる。
    //   第0章は「見た」印を保存しない作りなので、初めての端末の本当の流れは 第0章 → 時が流れて → 第1話の前半 を1本で読む。
    //   第0章を出さない端末(前の体験版の記録がある)は、今までどおり前半(bq_ch1_ep1_pre)だけ(下の①')
    check('① 相棒を選んでいない初めての端末で第1話を始めると、第0章つきの始まりの前半(bq_ch1_ep1_prologue)が流れる', await page.locator('[data-event-story="bq_ch1_ep1_prologue"]').count() === 1);
    const order = await page.evaluate(() => {
      const key = (l) => JSON.stringify([l && l.who, l && l.t, l && l.fxText, !!(l && l.pickHere)]);
      const pro = beatQuestLiveStoryOf('bq_ch1_ep1_prologue').script.map(key), pre = beatQuestLiveStoryOf('bq_ch1_ep1_pre').script.map(key), ch0 = BEAT_QUEST_STORY_PROLOGUE.map(key);
      const at = pro.indexOf(ch0[0]), card = pre.findIndex((k) => /第1話 旅立ちの朝/.test(k));
      return { ch0All: at >= 0 && ch0.every((k, i) => pro[at + i] === k), head: card > 0 && pre.slice(0, card).every((k, i) => pro[i] === k) && at === card,
        rest: card > 0 && pro.slice(at + ch0.length).join('\n') === pre.slice(card).join('\n'), n: [pro.length, pre.length, ch0.length] };
    });
    check('① 第0章の全行が順番どおり入り、そのあとに第1話の題の札と前半が同じ順で全部続く(選ぶ行で終わる)', order.ch0All && order.head && order.rest, JSON.stringify(order));
    const preLines = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep1_pre').script);
    check('① 前半は選ぶ行(タクト「好きに選んでください」)で終わり、相棒の名前の行は無い', preLines.length > 10 && !!preLines[preLines.length - 1].pickHere && !preLines.some((l) => l.need === 'pick'));
    check('① 前半に「マスモンたち」の台詞が無い(選ぶ前)', !preLines.some((l) => /マスモンたち/.test(l.t || '')));
    await skipStory();
    await waitFor(() => !!document.querySelector('[data-beat-quest-starter]'));
    check('② 前半を閉じると相棒を選ぶ画面が出る', await page.locator('[data-beat-quest-starter]').count() === 1);
    // フロリエル(2026-12-19 台帳 r1219-004「相棒の候補に入れる」)は公開の印 FLORIEL_OPEN の内側。印が切なら30種・入なら31種(フロリエルの札がある)
    const florielOpen = await page.evaluate(() => typeof FLORIEL_OPEN !== 'undefined' && !!FLORIEL_OPEN);
    const starterN = await page.locator('[data-beat-quest-starter-card]').count(), florielN = await page.locator('[data-beat-quest-starter-card="Floriel"]').count();
    check(`② 一覧は${florielOpen ? '31種(フロリエルあり)' : '30種(フロリエルなし)'}・ジャックはいない`, starterN === (florielOpen ? 31 : 30) && florielN === (florielOpen ? 1 : 0) && await page.locator('[data-beat-quest-starter-card="Jack"]').count() === 0, `${starterN}種・フロリエル ${florielN}`);
    check('② 選ぶまで「この相棒と行く」は押せない', await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]').disabled));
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
    check('② 札を押しただけでは決まらない(まだ書かない)', await page.evaluate(() => !localStorage.getItem('mh_beat_quest_starter_v2') && !BEAT_QUEST_STORE.get().starter));
    await shot(page, '3-pick-water');
    { const w = await page.evaluate(() => { const g = document.querySelector('[data-beat-quest-starter]'); return { sw: g.scrollWidth, cw: g.clientWidth, doc: document.documentElement.scrollWidth, vw: innerWidth }; });
      check('② 横にはみ出さない', w.sw <= w.cw + 1 && w.doc <= w.vw + 1, JSON.stringify(w)); }
    await page.evaluate(() => document.querySelector('[data-beat-quest-starter-go]')?.click());
    check('③ 選んだ直後に名前を付ける窓が出る(⑦)', await waitFor(() => !!document.querySelector('[data-beat-quest-look="name"]')));
    await skipLook();
    await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_post"]'));
    check('③ 決めると後半(bq_ch1_ep1_post)が流れる', await page.locator('[data-event-story="bq_ch1_ep1_post"]').count() === 1);
    const post = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep1_post').script);
    check('③ 後半は相棒の名前で話す({pick} が残らない)', post.some((l) => /ウンディーネ/.test(`${l.t || ''}${l.fxText || ''}`)) && !post.some((l) => /\{(pick|j1|j2|rest)\}/.test(`${l.t || ''}${l.fxText || ''}`)));
    check('③ 後半の頭に背景と曲が付いている', !!(post[0] && post[0].bg && post[0].bgm), JSON.stringify({ bg: post[0] && post[0].bg, bgm: post[0] && post[0].bgm }));
    check('③ 中庭に残った子は ライガー・スエゾー・モッチー', post.some((l) => /ライガーとスエゾーとモッチー/.test(l.fxText || '')));
    await shot(page, '4-post');
    const saved1 = await page.evaluate(() => ({ st: JSON.parse(localStorage.getItem('mh_beat_quest_starter_v2') || 'null'), party: (JSON.parse(localStorage.getItem('mh_beat_quest_party_v2') || 'null') || { members: [] }).members.map((m) => m.sp) }));
    check('③ 新しいキーに相棒が残る', !!saved1.st && saved1.st.v === 1 && saved1.st.pick === 'Undine' && saved1.st.joined.length === 0, JSON.stringify(saved1.st));
    check('③ 隊は 相棒・スエゾー・モッチー(水の相棒なので水のライガーは入らない)', saved1.party.join(',') === 'Undine,Suezo,Mocchi', saved1.party.join(','));
    await skipStory();
    await waitFor(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run));
    const b1 = await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; const full = beatQuestFoeStats(b.run.foes[0], b.tier); return { story: b.run.story, members: b.members.map((m) => m.sp), hp: b.foe.hpMax, full: full.hpMax }; });
    check('④ 第1話の戦いは相棒1体', b1.story === 1 && b1.members.join(',') === 'Undine', JSON.stringify(b1));
    check('④ 敵の体力は ×0.45', Math.abs(b1.hp / b1.full - 0.45) < 0.01, `${b1.hp}/${b1.full}`);
    await page.waitForTimeout(1500);
    await shot(page, '5-battle-1');
    // 勝ったことにして閉じる(勝った時と同じく進み具合の知らせを出す)→ 入口が開く → 今週のボスの札からクエストの画面へ。隊は相棒1体・入れ替えは開かない
    await page.evaluate(async () => { await beatQuestStoryMark('cleared', 1); window.dispatchEvent(new Event('mh-beat-quest-story')); beatQuestTurnClose(); });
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
    // 第2話 → 1体目の仲間
    await page.evaluate(() => { void beatQuestStoryBegin(2, 2); });
    await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep2_start"]'));
    const ep2 = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep2_start').script.map((l) => `${l.t || ''}${l.fxText || ''}`).join('\n'));
    check('⑥ 第2話の始まりに1体目の仲間(スエゾー)が入る行', /スエゾーが仲間に加わった/.test(ep2));
    await skipStory();
    check('⑥ 仲間が入った直後に名前を付ける窓が出る(⑦)', await waitFor(() => !!document.querySelector('[data-beat-quest-look="name"]')));
    await skipLook();
    await waitFor(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run && BEAT_QUEST_STORE.get().battle.run.story === 2));
    const b2 = await page.evaluate(() => ({ st: BEAT_QUEST_STORE.get().starter, members: BEAT_QUEST_STORE.get().battle.members.map((m) => m.sp) }));
    check('⑥ 第2話の戦いは2体(相棒・スエゾー)・キーに入った仲間が残る', b2.members.join(',') === 'Undine,Suezo' && b2.st.joined.join(',') === 'Suezo', JSON.stringify(b2));
    await page.evaluate(async () => { await beatQuestStoryMark('cleared', 2); beatQuestTurnClose(); });
    await page.waitForTimeout(600);
    // 第3話 → 2体目・3体そろう
    await page.evaluate(() => { void beatQuestStoryBegin(3, 2); });
    await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep3_start"]'));
    const ep3 = await page.evaluate(() => beatQuestLiveStoryOf('bq_ch1_ep3_start').script.map((l) => `${l.t || ''}${l.fxText || ''}`).join('\n'));
    check('⑦ 第3話の始まりに2体目の仲間(モッチー)が入る行', /モッチーが仲間に加わった/.test(ep3));
    await skipStory();
    await waitFor(() => !!document.querySelector('[data-beat-quest-look="name"]'));
    await skipLook();
    await waitFor(() => !!(BEAT_QUEST_STORE.get().battle && BEAT_QUEST_STORE.get().battle.run && BEAT_QUEST_STORE.get().battle.run.story === 3));
    const b3 = await page.evaluate(() => ({ st: BEAT_QUEST_STORE.get().starter, members: BEAT_QUEST_STORE.get().battle.members.map((m) => m.sp), hp: BEAT_QUEST_STORE.get().battle.foe.hpMax, full: beatQuestFoeStats(BEAT_QUEST_STORE.get().battle.run.foes[0], BEAT_QUEST_STORE.get().battle.tier).hpMax }));
    check('⑦ 第3話の戦いは3体・敵は弱くしない', b3.members.join(',') === 'Undine,Suezo,Mocchi' && b3.hp === b3.full && b3.st.joined.length === 2, JSON.stringify(b3));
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
      localStorage.setItem('mh_beat_quest_weapons_v2', '{"items":[]}');
      const before = BEAT_QUEST_RESET_KEYS.filter((k) => localStorage.getItem(k) !== null && localStorage.getItem(k) !== 'null');
      const ok = await beatQuestResetSave();
      const left = BEAT_QUEST_RESET_KEYS.filter((k) => localStorage.getItem(k) !== null && localStorage.getItem(k) !== 'null');
      const kept = Object.entries(keep).filter(([k, v]) => localStorage.getItem(k) === v).map(([k]) => k);
      return { ok, before, left, kept, keepN: Object.keys(keep).length };
    });
    check('⑨ 消す前はビートクエストのキーがある', reset.before.includes('mh_beat_quest_starter_v2') && reset.before.includes('mh_beat_quest_party_v2') && reset.before.includes('mh_beat_quest_story_v2'), reset.before.join(' '));
    check('⑨ ビートクエストだけのキーは全部消える', reset.ok && reset.left.length === 0, reset.left.join(' '));
    check('⑨ 共通の装備・ランキングの控え・見る印・ダンジョンのキーは残る', reset.kept.length === reset.keepN, reset.kept.join(' '));
    // デバッグの設定の札(止め絵)。上に残った窓は閉じてから、いちばん手前に描く。
    //   確かめの窓(window.confirm)はブラウザが出す物で撮れないので、同じ文を出す見本の窓で撮る(押しても消さない)
    if (SHOT_DIR) {
      await page.evaluate(() => { document.querySelectorAll('[data-beat-quest-pick]').forEach((x) => { const d = x.closest('[role="dialog"]') || x.parentElement; if (d) d.style.display = 'none'; }); });
      await page.evaluate(() => { const d = document.createElement('div'); d.id = 'dbgshot'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0f172a;padding:16px;overflow:auto'; document.body.appendChild(d); ReactDOM.createRoot(d).render(React.createElement(BeatQuestResetDebug)); });
      await page.waitForTimeout(500); await shot(page, '7-debug');
      await page.evaluate(() => {
        window.confirm = (msg) => { const w = document.createElement('div'); w.id = 'dbgconfirm'; w.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:24px';
          w.innerHTML = '<div style="background:#fff;color:#111;border-radius:14px;max-width:320px;width:100%;font-size:14px;line-height:1.55;overflow:hidden"><p style="margin:0;padding:18px 16px 14px"></p><div style="display:flex;border-top:1px solid #ddd"><span style="flex:1;text-align:center;padding:11px;color:#2563eb">キャンセル</span><span style="flex:1;text-align:center;padding:11px;color:#2563eb;font-weight:700;border-left:1px solid #ddd">OK</span></div></div>';
          w.querySelector('p').textContent = msg; document.body.appendChild(w); return false; };
        document.querySelector('[data-debug-beat-quest-reset-go]').click();
      });
      await page.waitForTimeout(400); await shot(page, '7-debug-confirm');
      check('⑨ 確かめの窓で「キャンセル」なら消さない', await page.evaluate(() => !document.querySelector('[data-debug-beat-quest-reset-go]').disabled));
    }
    // ①' 第0章を出さない端末(前の体験版の記録 mh_beat_quest_story_v1 に始めた話がある)は、前半(bq_ch1_ep1_pre)だけへ。記録が無ければ第0章。古いキーは読むだけ
    const gate = await page.evaluate(async () => {
      const K = 'mh_beat_quest_story_v1', empty = { v: 1, started: [], cleared: [] };
      const put = async (v) => { if (window.storage && typeof window.storage.set === 'function') { if (v == null) await window.storage.delete?.(K); else await window.storage.set(K, JSON.stringify(v)); } if (v == null) localStorage.removeItem(K); else localStorage.setItem(K, JSON.stringify(v)); };
      await put({ v: 1, started: [1], cleared: [] }); const legacy = await beatQuestPrologueFirstVisit(empty, null, false);
      await put(null); const none = await beatQuestPrologueFirstVisit(empty, null, false);
      return { legacy, none, pre: beatQuestStoryIdOf(1, 'pre') };
    });
    check("①' 前の体験版の記録がある端末は第0章を出さず、前半(bq_ch1_ep1_pre)だけ・記録が無ければ第0章", gate.legacy === false && gate.none === true && gate.pre === 'bq_ch1_ep1_pre', JSON.stringify(gate));
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
