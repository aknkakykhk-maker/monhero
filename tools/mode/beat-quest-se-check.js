#!/usr/bin/env node
// ビートクエストの効果音(戦いの終わり・強化・合成)が、決めた時に1回だけ鳴るかを本物の画面で確かめる(2026-12-22)。
//   node tools/mode/beat-quest-se-check.js
// 音は鳴らさず、鳴らそうとした名前と時刻を控える。保存・Supabase には触れない(撮るブラウザの中だけ)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), PORT = 9900 + Math.floor(Math.random() * 90);
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1']) put(k, true);
  const seq = Array.from({ length: 12 }, (_, i) => i + 1); put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq });
  localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard'] });
  window.__mhBeatQuestAllChapters = true; window.__mhBeatQuestPolish = 'new';
};
let ng = 0; const ok = (n, v, more = '') => { console.log(`${v ? 'OK' : 'NG'}: ${n}${v ? '' : ' — ' + more}`); if (!v) ng++; };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
  const br = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await (await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); await page.route(/supabase\.co/, (r) => r.abort()); await page.addInitScript(INIT);
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(250); }
  for (const s of ['[data-home-fac="rhythm"]', '[data-rhythm-mode-hub]', '[data-rhythm-hub-intro-ok]', '[data-rhythm-hub-quest]']) { if (s !== '[data-rhythm-hub-intro-ok]') await page.waitForSelector(s, { timeout: 30000 }); await page.evaluate((q) => document.querySelector(q)?.click(), s); await page.waitForTimeout(900); }
  await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 });
  await page.evaluate(() => { window.__se = []; Audio_.fgPlaySeFile = (s, o) => { if (/se-(su|rt)-/.test(s) && !(o && o.now)) window.__late = s; window.__se.push([Math.round(performance.now()), s.replace(/^audio\/se-|\.mp3$/g, '')]); return Promise.resolve({ stop: () => {} }); }; });
  const mine = () => page.evaluate(() => window.__se.filter((x) => /^(su|rt)-/.test(x[1])).map((x) => x[1])), clear = () => page.evaluate(() => { window.__se = []; });
  // ── 戦いの終わり: 敵を残り1にして、技の記録を1つ進める(演奏は通さない)
  const fight = async (o) => {
    await page.evaluate(async (c) => {
      document.querySelectorAll('[data-event-story]').forEach((e) => { e.style.display = 'none'; });
      await BEAT_QUEST_STORE.update(() => ({ battle: null }));
      const members = ['Pixie', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })), plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(12), seed: c.seed }), at = c.last ? plan.length - 1 : 0;
      const b = beatQuestTurnStart({ party: { members }, boss: plan[at], tier: 2, equip: null, progression: true });
      b.run = { step: at, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: c.seed, ...(c.train ? { train: c.train } : { story: 12 }), ch: 2 };
      b.foe = { ...b.foe, hp: 1, ...(c.mimic ? { kind: 'mimic' } : {}) }; if (c.lose) { b.foe.hp = 9e6; b.members.forEach((m) => { m.hp = 1; }); }
      await BEAT_QUEST_STORE.update(() => ({ battle: b }));
    }, o);
    await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 }); await page.waitForTimeout(900); await clear();
    for (let k = 0; k < 24 && !(await page.evaluate(() => BEAT_QUEST_STORE.get().battle?.over)); k++) {
      await page.evaluate(async (lose) => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); let techId = null; if (now.who === 'ally') { const m = b.members[now.i]; techId = m.techs.find((id) => { const t = beatQuestTechById(m.sp, id, m); return t && beatQuestTechCost(t) <= m.guts; }); }
        await beatQuestTurnDone({ judgments: lose ? { MARVELOUS: 0, MISS: 40 } : { MARVELOUS: 40, MISS: 0 }, fullCombo: !lose, cleared: true, precise: 0 }, { turn: true, techId }); }, !!o.lose);
      await page.waitForTimeout(400); await page.waitForFunction(() => !document.querySelector('[data-beat-quest-scene]'), null, { timeout: 12000 }).catch(() => {});
    }
    await page.waitForTimeout(700); const all = await page.evaluate(() => window.__se.slice()), end = all.filter((x) => /^su-/.test(x[1])), ko = all.filter((x) => x[1] === 'raid-boom-big').pop();
    return { over: await page.evaluate(() => BEAT_QUEST_STORE.get().battle?.over), names: end.map((x) => x[1]).join(), after: ko && end[0] ? end[0][0] - ko[0] : null };
  };
  let r = await fight({ seed: 11 }); ok('途中の敵を倒すと su-success が1回', r.over === 'win' && r.names === 'su-success', JSON.stringify(r)); ok('K.O. の音(raid-boom-big)より400ms以上あと', r.after === null || r.after >= 400, JSON.stringify(r));
  await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle } }))); await page.waitForTimeout(500); ok('同じ戦いでは2度鳴らない', (await mine()).length === 1, JSON.stringify(await mine()));
  r = await fight({ seed: 12, mimic: true }); ok('宝箱が開くと su-gather', r.names === 'su-gather', JSON.stringify(r));
  r = await fight({ seed: 13, last: true }); ok('クエストクリアは su-win が1回(結果の画面)', r.names === 'su-win', JSON.stringify(r));
  const spot = await page.evaluate(() => Object.values(BEAT_QUEST_TRAIN_SPOTS).flat()[0].id); r = await fight({ seed: 14, last: true, train: spot }); ok('修行完了は su-levelup が1回', r.names === 'su-levelup', JSON.stringify(r));
  r = await fight({ seed: 15, lose: true }); ok('パーティが倒れると su-lose が1回', r.over === 'lose' && r.names === 'su-lose', JSON.stringify(r));
  await page.evaluate(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(400);
  // ── 強化・合成: 本物の部品を上に重ねて、指の押し下げと離しで動かす
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'seck'; d.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#111'; document.body.appendChild(d); window.__root = ReactDOM.createRoot(d);
    window.__show = (kind, uid) => { const C = () => { const st = useBeatQuestStore(true); const it = st.gear.items.find((x) => x.uid === uid); return kind === 'fuse' ? React.createElement(BeatQuestGearFuse, { st, onBack() {} }) : it ? React.createElement(BeatQuestGearForge, { st, it, story: { v: 1, started: Array.from({ length: 120 }, (_, i) => i + 1), cleared: Array.from({ length: 120 }, (_, i) => i + 1) }, onBack() {} }) : null; }; window.__root.render(React.createElement(C)); }; });
  await page.evaluate(() => BEAT_QUEST_STORE.update(() => ({ gear: beatQuestNormalizeGear({ items: ['a', 'b', 'c', 'd', 'e'].map((u) => ({ uid: 'g' + u, base: 'plain_charm' })) }), mats: beatQuestNormalizeMats({ shard: 90000, stone: 5 }) })));
  await page.evaluate(() => window.__show('forge', 'ga')); await page.waitForSelector('#seck [data-beat-quest-gear-enhance]', { timeout: 8000 }).catch(async () => { throw new Error('鍛冶場が出ない ' + await page.evaluate(() => JSON.stringify([BEAT_QUEST_STORE.get().gear.items.map((x) => x.uid), document.querySelector('#seck').innerText.slice(0, 200)]))); }); await page.waitForTimeout(300);
  const plus = () => page.evaluate(() => BEAT_QUEST_STORE.get().gear.items.find((x) => x.uid === 'ga').plus || 0), fire = (t) => page.evaluate((e) => document.querySelector('#seck [data-beat-quest-gear-enhance]').dispatchEvent(new PointerEvent(e, { bubbles: true, pointerId: 1 })), t);
  await clear(); await fire('pointerdown'); await page.waitForTimeout(80); await fire('pointerup'); await page.waitForTimeout(600); ok('1回押すと rt-enh-line が1回', (await plus()) === 1 && (await mine()).join() === 'rt-enh-line', `+${await plus()} ${await mine()}`);
  await clear(); await fire('pointerdown'); await page.waitForTimeout(1150); const mid = await mine(); const p1 = await plus(); await fire('pointerup'); await page.waitForTimeout(300); ok('押し続けるあいだは最初の1回だけ・離すと最後の1回', p1 >= 3 && mid.length === 1 && (await mine()).join() === 'rt-enh-line,rt-enh-line', `+${p1} ${mid} / ${await mine()}`);
  for (let i = 0; i < 6 && (await plus()) < 5; i++) { await fire('pointerdown'); await page.waitForTimeout(90); await fire('pointerup'); await page.waitForTimeout(300); }
  for (const [rnd, want] of [[0.9999, 'su-fail'], [0, 'rt-enh']]) { await clear(); await page.evaluate((v) => { window.__r = Math.random; Math.random = () => v; }, rnd); await fire('pointerdown'); await page.waitForTimeout(500); await fire('pointerup'); await page.waitForTimeout(200); await page.evaluate(() => { Math.random = window.__r; }); ok(`+6 からの賭けは ${want}`, (await mine()).join() === want, `+${await plus()} ${await mine()}`); }
  await page.evaluate(() => window.__show('fuse')); await page.waitForSelector('#seck [data-beat-quest-gear-fuse-go]', { timeout: 8000 }); await page.waitForTimeout(400); await clear();
  await page.evaluate(() => { const b = [...document.querySelectorAll('#seck button')].find((x) => /おまかせ/.test(x.innerText)); if (b) b.click(); }); await page.waitForTimeout(300); ok('合成は、選んだだけでは鳴らない', !(await mine()).length);
  await page.evaluate(() => document.querySelector('#seck [data-beat-quest-gear-fuse-go]').click()); await page.waitForTimeout(900); ok('合成できた時に su-fuse-light が1回', (await mine()).join() === 'su-fuse-light', JSON.stringify([await mine(), await page.evaluate(() => BEAT_QUEST_STORE.get().forge)]));
  ok('足した音は、どれも今すぐ鳴らす口(now)を通る', !(await page.evaluate(() => window.__late)), await page.evaluate(() => window.__late));
  ok('画面のエラーが無い', !errs.length, errs.join(' / ')); await br.close(); srv.close(); console.log(ng ? `${ng}件のNG` : 'すべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG: ' + e.message); process.exit(1); });
