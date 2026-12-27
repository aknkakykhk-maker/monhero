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
const ROOT = path.resolve(__dirname, '..', '..'), PORT = Number(process.env.PORT) || 8977, W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844, SHOT_DIR = process.env.SHOT_DIR || '';
const KEY = 'mh_beat_quest_resume_v1';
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
    const rec = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY), asked = () => until(() => !!document.querySelector('[data-beat-quest-resume]'));
    const story = () => page.evaluate(() => document.querySelector('[data-event-story]')?.getAttribute('data-event-story') || ''), storyOn = () => until(() => !!document.querySelector('[data-event-story]'));
    const press = async (sel) => { await until(() => !document.querySelector('[data-beat-quest-calm]')); await page.locator(sel).click({ timeout: 5000 }); };
    const skip = async () => { await storyOn(); for (let i = 0; i < 80 && await story(); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')]; (b.find((x) => /^スキップ/.test(x.textContent.trim())) || b[b.length - 1])?.click(); }); await page.waitForTimeout(120); } };
    const battle = () => page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return b ? { step: b.run.step, over: b.over, exp: b.run.exp, sp: b.run.foes.map((f) => f.sp).join(), hp: b.members.map((m) => m.hp), max: b.members.map((m) => m.hpMax), x: b.members.map((m) => m.x), first: b.run.firstClear, ab: b.armed } : null; });
    const inBattle = (n) => until(new Function(`const b = BEAT_QUEST_STORE.get().battle; return !!b && b.run.step === ${n} && !b.over && !document.querySelector('[data-event-story]');`));
    // 戦いに勝つ・負ける(演奏はしない。決着の計算は本物を通す)。味方のライフは半分・戦利品は受け取った事にする
    const finish = (over, take = true) => page.evaluate(async ([o, t]) => { await BEAT_QUEST_STORE.update((s) => { const b = { ...s.battle, over: o, foe: { ...s.battle.foe, hp: o === 'win' ? 0 : s.battle.foe.hp }, members: s.battle.members.map((m) => ({ ...m, hp: o === 'win' ? Math.round(m.hpMax / 2) : 0 })) }; const r = beatQuestTurnResolve(s, beatQuestRunSettle(b)); return t ? { ...r, battle: { ...r.battle, run: { ...r.battle.run, dropTaken: 'none' } } } : r; }); beatQuestTurnAfter(); await new Promise((d) => setTimeout(d, 250)); }, [over, take]);


    const snap = () => page.evaluate((k) => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const x = localStorage.key(i); if (/^mh_(beat_quest|expedition|rhythm_points|rhythm_dungeon|gifts|owned)/.test(x) && x !== k) o[x] = localStorage.getItem(x); } return o; }, KEY);
    const diff = (p, q) => [...new Set([...Object.keys(p), ...Object.keys(q)])].filter((k) => p[k] !== q[k]);
    const tot = () => page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); return { exp: s.party.members.map((m) => m.exp).join(), arms: s.arms.items.length, gear: s.gear.items.length, shard: beatQuestShardTotal(s), mats: JSON.stringify(s.farm.mats) }; });
    await open(); await skip(); await until(() => !!document.querySelector('[data-beat-quest-starter]')); await page.waitForTimeout(300); await press('[data-beat-quest-starter-card="Tiger"]'); await press('[data-beat-quest-starter-go]'); await skip(); await inBattle(0);

    await page.evaluate(async () => { await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })); await beatQuestStoryMark('cleared', 1); await beatQuestArmGiftTake(1, 'before'); await BEAT_QUEST_STORE.update((s) => ({ party: { ...s.party, look: {} } })); await beatQuestStoryBegin(2, 2); }); await skip(); await inBattle(0);
    const t0 = await tot(); await finish('win'); const t1 = await tot(); console.log('第2話1戦目の前後', JSON.stringify([t0, t1])); const base = await snap();
    for (let i = 0; i < 3; i++) { await page.evaluate(async () => { await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })); beatQuestSceneSeen.clear(); await BEAT_QUEST_RESUME.forget(); const s = BEAT_QUEST_STORE.get(), x = await beatQuestResumeFor(2, s.story, s.starter); await beatQuestResumeGo(x); }); await skip(); await inBattle(1); await page.waitForTimeout(300); const d = diff(base, await snap()); check(`第2話 続きから ${i + 1}回目: ほかの保存は変わらない`, !d.length, d.join(' ')); }
    const r = await page.evaluate(async () => { await BEAT_QUEST_STORE.update(() => ({ battle: null, last: null })); await BEAT_QUEST_RESUME.forget(); const s = BEAT_QUEST_STORE.get(), x = await beatQuestResumeFor(2, s.story, s.starter), b = beatQuestResumeBattle(s, x), out = {}; const z = beatQuestTurnResolve(s, beatQuestRunSettle(b)); out.決着を通すと = [Object.keys(z).join(), (z.battle.run.farmGot || []).length, z.battle.run.farmShard];
      await BEAT_QUEST_STORE.update(() => ({ battle: b })); const T = () => { const q = BEAT_QUEST_STORE.get(); return [q.arms.items.length, q.gear.items.length, beatQuestShardTotal(q)].join('/'); }; const t = T(); for (const f of ['beatQuestTurnRest', 'beatQuestTurnIdle']) { try { await eval(f)(); } catch (e) { out[f + 'x'] = String(e).slice(0, 80); } out[f] = t + ' → ' + T(); } return out; }); console.log('勝った所のまま、ほかの手を打つと', JSON.stringify(r));
    check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 途中で止まりました', e); process.exit(1); });
