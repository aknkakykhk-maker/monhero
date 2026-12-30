#!/usr/bin/env node
// ビートクエストの物語を途中で閉じた時、続きから戻れるか(通しの点検 N11・2026-12-27)を、本物の画面で確かめる。
//   node tools/mode/beat-quest-resume-check.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-resume-check.js … 窓の止め絵も撮る(SHOT_W / SHOT_H で大きさを替える)
// 見る事: 選ぶ前・1戦目の後・2戦目の後に閉じて開き直す / 間の場面は見終えていれば流さない / ライフと経験値が続きのまま・同じ敵 / 最初から・話の終わりで消える /
//   壊れた値・合わない値・クリア済みの話では今までどおり始めから / 続きを覚える時に、ほかの保存を書かない
// 保存は試しの端末の中だけ。本番の Supabase には触らない。
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), PORT = Number(process.env.PORT) || 8979, W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844, SHOT_DIR = process.env.SHOT_DIR || '';
const KEY = 'mh_beat_quest_open_resume_v1';
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((q, res) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (_) { try { ({ chromium } = require('playwright')); } catch (_e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve(), browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestSkipOpening = true; if (sessionStorage.getItem('mh_check_seeded')) return; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); localStorage.setItem('mh_beat_quest_preview_proto', '1'); });
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const until = async (fn, n = 100) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(100); } return false; };
    // 閉じて開き直す: ページを読み込み直し、入口からビートクエストへ入る
    const open = async () => {
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      for (let i = 0; i < 120 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 400 }).catch(() => {}); await page.waitForTimeout(150); }
      for (let i = 0; i < 10; i++) { const hit = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!hit) break; await page.waitForTimeout(200); }
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await until(() => !!document.querySelector('[data-rhythm-mode-hub]')); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    };
    // 話を終えた・負けた後は「終わった」の形(at:'done')が残る。続きは無いので、ここでは null と読む(形そのものは beat-quest-loot-record-check.js)
    const rec = () => page.evaluate((k) => { const r = JSON.parse(localStorage.getItem(k) || 'null'); return r && r.at === 'done' ? null : r; }, KEY), asked = () => until(() => !!document.querySelector('[data-beat-quest-resume]'));
    const story = () => page.evaluate(() => document.querySelector('[data-event-story]')?.getAttribute('data-event-story') || ''), storyOn = () => until(() => !!document.querySelector('[data-event-story]'));
    const press = async (sel) => { await until(() => !document.querySelector('[data-beat-quest-calm]')); await page.locator(sel).click({ timeout: 5000 }); };
    const skip = async () => { await storyOn(); for (let i = 0; i < 80 && await story(); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].filter((x) => !x.closest('[data-bq-story-turn]')); (b.find((x) => /^スキップ/.test(x.textContent.trim())) || b[b.length - 1])?.click(); }); await page.waitForTimeout(120); } };
    const battle = () => page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b ? { step: b.run.step, over: b.over, exp: b.run.exp, sp: b.run.foes.map((f) => f.sp).join(), hp: b.members.map((m) => m.hp), max: b.members.map((m) => m.hpMax), x: b.members.map((m) => m.x), first: b.run.firstClear, ab: b.armed } : null; });
    const inBattle = (n) => until(new Function(`const b = BEAT_QUEST_STORE.get().battle; return !!b && b.run.step === ${n} && !b.over && !document.querySelector('[data-event-story],[data-beat-quest-cut]');`)); // 切り替えの演出(39-beat-quest-cut.jsx)の幕が開くまで待つ。幕の間は、画面を押せず、次へも進まない
    // 戦いに勝つ・負ける(演奏はしない。決着の計算は本物を通す)。味方のライフは半分・戦利品は受け取った事にする
    const finish = (over, take = true) => page.evaluate(async ([o, t]) => { await BEAT_QUEST_STORE.update((s) => { const b = { ...s.battle, over: o, foe: { ...s.battle.foe, hp: o === 'win' ? 0 : s.battle.foe.hp }, members: s.battle.members.map((m) => ({ ...m, hp: o === 'win' ? Math.round(m.hpMax / 2) : 0 })) }; const r = beatQuestTurnResolve(s, beatQuestRunSettle(b)); return t ? { ...r, battle: { ...r.battle, run: { ...r.battle.run, dropTaken: 'none' } } } : r; }); beatQuestTurnAfter(); await new Promise((d) => setTimeout(d, 250)); }, [over, take]);

    await open(); await storyOn(); check('初めては窓を出さず、お話から始まる', (await story()) === 'bq_ch1_ep1_pre' && !(await page.locator('[data-beat-quest-resume]').count()));
    await skip(); await until(() => !!document.querySelector('[data-beat-quest-starter]')); await page.waitForTimeout(200); check('前半を見終えたら、選ぶ所を覚える', (await rec())?.at === 'pick');
    await open(); check('選ぶ前に閉じた: 続きからを聞く', await asked() && (await page.locator('[data-beat-quest-resume="pick"]').count()) === 1);
    if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.waitForTimeout(1000); await page.screenshot({ path: path.join(SHOT_DIR, `resume-pick-${W}x${H}.png`) }); }
    await press('[data-beat-quest-resume-yes]'); check('続きから: お話を流さず、選ぶ画面が出る', await until(() => !!document.querySelector('[data-beat-quest-starter]')) && !(await story()));
    await press('[data-beat-quest-starter-card="Tiger"]'); await press('[data-beat-quest-starter-go]'); await storyOn(); check('選んだ後のお話', (await story()) === 'bq_ch1_ep1_post');
    await open(); await storyOn(); check('選んだ後に閉じた: 選ぶ前の場面は流さず、選んだ後のお話から', (await story()) === 'bq_ch1_ep1_post');
    await skip(); check('1戦目が始まる・続きの記録は消える', await inBattle(0) && (await page.waitForTimeout(200), (await rec()) === null));
    const start = await battle();
    await finish('win', false); const early = await rec(), hadDrop = await page.evaluate(() => (BEAT_QUEST_STORE.get().battle.run.drop || []).length); check('戦利品を選ぶ前は、選ぶ所を覚える', hadDrop ? early?.step === 0 && early.drop?.length === hadDrop : early?.step === 0 && !early.drop, `戦利品 ${hadDrop}`);
    const others = () => page.evaluate((k) => JSON.stringify(Object.keys(localStorage).filter((x) => x.startsWith('mh_beat_quest_') && x !== k).sort().map((x) => [x, localStorage.getItem(x)])), KEY), before = await others();
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, run: { ...s.battle.run, dropTaken: 'none' } } }))); await page.waitForTimeout(250);
    const r1 = await rec(), won = await battle(); check('1戦目に勝ったら覚える', r1 && r1.no === 1 && r1.step === 0 && r1.seen === 0 && r1.exp === won.exp && r1.team.length === 1, JSON.stringify(r1)); check('続きを覚える時に、ほかの保存は変わらない', before === await others());
    await open(); await asked(); check('1戦目の後に閉じた: 2戦目から', /2戦目から/.test(await page.locator('[data-beat-quest-resume]').innerText()));
    if (SHOT_DIR) { await page.waitForTimeout(1000); await page.screenshot({ path: path.join(SHOT_DIR, `resume-run-${W}x${H}.png`) }); }
    await press('[data-beat-quest-resume-yes]'); await storyOn(); check('間の場面をまだ見ていなければ、場面から', (await story()) === 'bq_ch1_ep1_mid'); await skip();
    check('2戦目が始まる', await inBattle(1)); const b1 = await battle(); await page.waitForTimeout(200);
    check('同じ敵の並び・経験値とライフとEXは続きのまま', b1.sp === start.sp && b1.exp === won.exp && b1.first === true && b1.hp[0] >= won.hp[0] && b1.hp[0] < b1.max[0] && b1.x[0] === won.x[0], JSON.stringify([won, b1])); check('場面を見終えた印', (await rec())?.seen === 1);
    await open(); await asked(); await press('[data-beat-quest-resume-yes]'); check('2戦目の途中で閉じた: 場面を流さず、2戦目の始めから', await inBattle(1)); const b2 = await battle(); check('ライフは2戦目を始めた時と同じ', b2.hp.join() === b1.hp.join() && b2.exp === b1.exp);
    await finish('win'); const r2 = await rec(), exp2 = (await battle()).exp; check('2戦目に勝ったら覚え直す', r2 && r2.step === 1 && r2.seen === 0 && r2.exp === exp2 && exp2 > won.exp);
    await open(); await asked(); check('2戦目の後に閉じた: 3戦目から', /3戦目から/.test(await page.locator('[data-beat-quest-resume]').innerText())); await press('[data-beat-quest-resume-yes]'); await storyOn(); check('山場の前の場面から', (await story()) === 'bq_ch1_ep1_gift'); await skip();
    // もらった槍は、窓の「装備する」→「次の戦いへ」を押して持たせる(r1226-234)。押すまでは次の戦いへ進まない
    check('槍を装備する窓が出る', await until(() => !!document.querySelector('[data-beat-quest-gift-wear]')) && (await battle()).step === 1); await press('[data-beat-quest-gift-wear]:enabled'); await press('[data-beat-quest-gift-go]');
    check('3戦目が始まり、槍を受け取っている', await inBattle(2) && await page.evaluate(() => BEAT_QUEST_STORE.get().arms.items.some((x) => x.form === 'spear')));
    const held = await rec();
    await open(); await asked(); await press('[data-beat-quest-resume-no]'); check('最初から: 1戦目から・続きの記録は消える', await inBattle(0) && (await page.waitForTimeout(200), (await rec()) === null));
    // 使えない値
    const bad = { 壊れた形: '{"v":1,"at":"run","no":1}', 字だけ: '"x"', 'JSONでない': '{{', 敵が合わない: JSON.stringify({ ...held, foes: ['Golem', 'Golem', 'Golem'] }), 隊が合わない: JSON.stringify({ ...held, team: [{ k: 'Suezo', hp: 1 }] }) };
    const names = Object.keys(bad); for (const n of names) { const r = await page.evaluate(async ([k, v]) => { localStorage.setItem(k, v); return beatQuestResumeFor(1, { started: [1], cleared: [] }, BEAT_QUEST_STORE.get().starter); }, [KEY, bad[n]]); check(`使えない値(${n})は使わない`, r === null); }
    const fine = await page.evaluate(async ([k, v]) => { localStorage.setItem(k, v); const st = BEAT_QUEST_STORE.get().starter; return [!!(await beatQuestResumeFor(1, { started: [1], cleared: [] }, st)), await beatQuestResumeFor(1, { started: [1], cleared: [1] }, st), await beatQuestResumeFor(2, { started: [1, 2], cleared: [1] }, st)]; }, [KEY, JSON.stringify(held)]);
    check('合う値は使い、クリア済みの話・別の話では使わない', fine[0] === true && fine[1] === null && fine[2] === null);
    await finish('lose'); check('負けたら消える', (await rec()) === null);
    // 第3話(2体・武器あり): EX のゲージも続きのまま・経験値は話の終わりに1回だけ入る
    await page.evaluate(async () => { await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })); await beatQuestStoryMark('cleared', 1); await beatQuestStoryMark('cleared', 2); await beatQuestArmGiftTake(1, 'before'); await beatQuestArmGiftTake(2, 'before'); await BEAT_QUEST_STORE.update((s) => ({ party: { ...s.party, look: {} } })); await beatQuestStoryBegin(3, 2); }); await skip();
    check('第3話の1戦目が2体で始まる', await inBattle(0) && (await battle()).hp.length === 2 && (await battle()).ab);
    const exps = () => page.evaluate(() => BEAT_QUEST_STORE.get().party.members.map((m) => m.exp)), had = await exps();
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m, i) => ({ ...m, x: 40 + i, xq: 0.8 })) } }))); await finish('win'); const e1 = await battle(), r3 = await rec();
    await page.evaluate(async () => { await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })); beatQuestSceneSeen.clear(); });
    check('戦いを離れただけでは、続きの記録は消えない', JSON.stringify(await rec()) === JSON.stringify(r3) && r3.no === 3 && r3.team.map((m) => m.x).join() === '40,41');
    // ゲームを2つ開いた時: こちらが読んだ後に、よその窓で話が終わって記録が消えたら、古い記録から始めない(ミハリ 12/27)
    const two = await page.evaluate(async (k) => { const s = BEAT_QUEST_STORE.get(), keep = localStorage.getItem(k), x = await beatQuestResumeFor(3, s.story, s.starter); localStorage.setItem(k, 'null'); const late = await beatQuestResumeGo(x), battle = !!BEAT_QUEST_STORE.get().battle, again = await beatQuestResumeFor(3, s.story, s.starter); localStorage.setItem(k, keep); return { had: !!x, late, battle, again }; }, KEY);
    check('よその窓で消えた続きからは始めない', two.had && two.late === false && !two.battle && two.again === null, JSON.stringify(two));
    const farm = await page.evaluate(async (k) => { const s = BEAT_QUEST_STORE.get(), x = beatQuestResumeNormalize(JSON.parse(localStorage.getItem(k))), b = beatQuestResumeBattle(s, x), r = beatQuestTurnResolve(s, beatQuestRunSettle(b)); return { step: b.run.farmStep, same: !r.farm || JSON.stringify(r.farm) === JSON.stringify(s.farm), arms: !r.arms || JSON.stringify(r.arms) === JSON.stringify(s.arms), exp: r.battle.run.exp === x.exp }; }, KEY);
    check('組み直した戦いで決着をもう一度通しても、かけら・素材・経験値は増えない', farm.step === 0 && farm.same && farm.arms && farm.exp, JSON.stringify(farm));
    check('続きから始められる', await page.evaluate(async () => { const s = BEAT_QUEST_STORE.get(), x = await beatQuestResumeFor(3, s.story, s.starter); return !!x && beatQuestResumeGo(x); })); await skip();
    check('2戦目: EX のゲージと2体のライフは続きのまま', await inBattle(1) && ((b) => b.x.join() === '40,41' && b.hp.length === 2 && b.hp.every((v, i) => v >= e1.hp[i] && v < b.max[i]) && b.exp === e1.exp)(await battle()), JSON.stringify(await battle()));
    check('続きを始めただけでは、経験値は入らない', (await exps()).join() === had.join());
    await finish('win'); await page.evaluate(() => { beatQuestRunGo(); }); await skip(); await inBattle(2); await finish('win'); const end = await battle(), got = await exps(), field = 2;
    check('話の終わりに、3戦分の経験値が1回だけ入る', end.exp > e1.exp && got.slice(0, field).every((v, i) => v - had[i] === end.exp), JSON.stringify([had, got, end.exp])); await page.waitForTimeout(300); check('話を終えたら消える', (await rec()) === null);
    await require('./beat-quest-arm-previous-check')(page);
    check('旧版の武器8本と装備を保って第8話2戦目を再開でき、伝説の2技を選び直せる', true);
    check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 途中で止まりました', e); process.exit(1); });
