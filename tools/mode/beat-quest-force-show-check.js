#!/usr/bin/env node
// 総合力の見せ方(39-beat-quest-force-ui.jsx・社長 r1223-922・923)を、本物の装備の画面で確かめる。保存は検査のブラウザの中だけ・Supabase は空の返事
//   node tools/mode/beat-quest-force-show-check.js
//   見比べ表の数 = 持たせた後の数 / 変わった時だけ知らせが出る / 仲間から移した時は見ているモンスターが主役 / 続けて替えたら続きから / 押すとすぐ終わる /「演出」なしは数字だけ・音なし / 保存のキーが増えない
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), { passTitle } = require('../boot/pass-boot'), seeds = require('../boot/quiet-boot-seed');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((done) => srv.listen(0, done));
  const br = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const page = await (await br.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
    for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[f]());
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), seq = [1, 2, 3, 4, 5]; window.__mhBeatQuestFull = true;
      put('mh_breeder_name', '検査'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); localStorage.setItem('mh_beat_quest_preview_proto', '1');
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_first_battle_done_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true);
      put('mh_beat_quest_open_story_v2', { v: 1, started: seq, cleared: seq }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
      put('mh_beat_quest_open_guide_v1', { v: 1, stop: true }); // 案内は出さない(読むだけの案内が、最初の1回の押しを受け取るため)
      put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'train', 'ep2-map', 'ep1-exp', 'ep3-techs', 'drops', 'gear', 'gear-slots', 'gear-sub', 'forge', 'element', 'wpn-up', 'tech-wpn', 'hub-open'] });
    });
    const cl = (q) => page.evaluate((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (b) b.click(); return !!b; }, q), wait = (ms) => page.waitForTimeout(ms);
    await page.addInitScript(require('../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await cl('[data-rhythm-mode-hub]'); await wait(1000); await cl('[data-rhythm-hub-intro-ok]'); await wait(300); await cl('[data-rhythm-hub-quest]');
    await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await wait(600);
    await page.evaluate(async () => {
      window.__mhBeatQuestFull = false; window.__se = 0; const was = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (s, o) => { if (/levelup-s\.mp3/.test(s)) window.__se++; return was(s, o); };
      const members = ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 700 })), k = members.map(beatQuestMemberKey);
      const arms = beatQuestNormalizeArms({ items: ['bell', 'axe', 'greatsword'].map((form, i) => ({ uid: `n${i}`, form, rarity: 'N', tier: 1, plus: 2, dup: 0 })) });
      await BEAT_QUEST_STORE.update((s) => ({ party: { ...s.party, members }, mats: { ...s.mats, shard: 99 }, arms, armWield: { [k[0]]: ['n0', null, null, null], [k[1]]: ['n1', null, null, null] }, armOk: true, farm: { ...s.farm, raw: { ...(s.farm.raw || {}), perks: Object.fromEntries(k.map((x) => [x, { 5: 'sub_stage' }])) } } })); // アビリティは選び終えた形(残っていると、地図には「装備に空きがあります」より先に「アビリティを選ぶ」が出る)
    });
    await cl('[data-beat-quest-story-open]'); await page.waitForSelector('[data-beat-quest-road]', { timeout: 9000 }); await wait(800);
    const chip = await page.evaluate(() => Number((document.querySelector('[data-beat-quest-force] dd') || {}).textContent?.replace(/\D/g, '')));
    await cl('[data-beat-quest-map-gear]'); await page.waitForSelector('[data-beat-quest-force-one]', { timeout: 9000 }); await wait(600);
    const see = () => page.evaluate(() => { const b = document.querySelector('[data-beat-quest-force-band]'), n = (q) => Number(document.querySelector(q)?.textContent.replace(/[^\d]/g, '')); const at = (q, a) => Number(document.querySelector(q)?.getAttribute(a)); return { one: at('[data-beat-quest-force-one]', 'data-beat-quest-force-one'), team: at('[data-beat-quest-force-team]', 'data-beat-quest-force-team'), shown: n('[data-beat-quest-force-one] b'), shownTeam: n('[data-beat-quest-force-team] b'), band: b ? Number(b.dataset.beatQuestForceBand) : null, who: b ? b.querySelector('p').textContent : '', live: !!b && b.classList.contains('live'), num: n('.bqforce .one b'), se: window.__se, diff: [...document.querySelectorAll('[data-beat-quest-force-diff]')].map((e) => Number(e.dataset.beatQuestForceDiff)) }; });
    const gone = () => page.waitForFunction(() => !document.querySelector('[data-beat-quest-force-band]'), null, { timeout: 5000 });
    const slot = async (i) => { await cl(`[data-beat-quest-gear-slots] [data-beat-quest-board-slot="arm${i}"]`); await wait(200); await cl('[data-beat-quest-board-change]'); };
    const cand = (uid) => cl(`[data-beat-quest-arm-candidate="${uid}"]`), keys = () => page.evaluate(() => Object.keys(localStorage).filter((k) => /force|総合/.test(k)).length);
    let a = await see(); ok('装備の画面に総合力とチーム総合力が出る・地図のチーム総合力と同じ数', a.one > 0 && a.team > a.one && a.team === chip, `${a.one} / ${a.team}・地図 ${chip}`); ok('開いただけでは知らせが出ない', a.band === null && a.se === 0);
    await slot(1); await wait(300); await cand('n2'); await wait(300); const d1 = (await see()).diff;
    await cl('[data-beat-quest-arm-go]'); await page.waitForSelector('[data-beat-quest-force-band]', { timeout: 3000 }); let b = await see();
    ok('持たせると知らせが出て、見比べ表の差と同じだけ上がる', d1.length === 2 && d1[0] > 0 && b.band === d1[0] && b.one === a.one + d1[0] && b.team === a.team + d1[1] && b.se === 1 && b.live, `表 ${d1.join('・')} / 知らせ ${b.band}`);
    await gone(); b = await see(); ok('終わった後の数字は計算と同じ', b.shown === b.one && b.shownTeam === b.team);
    // 仲間(ライガー)が持つ斧を移す
    await slot(2); await wait(300); await cand('n1'); await wait(300); const d2 = (await see()).diff; await cl('[data-beat-quest-arm-go]'); await page.waitForSelector('[data-beat-quest-force-band]', { timeout: 3000 }); let c = await see();
    ok('仲間から移した時は、見ているモンスターが主役で、チームは差し引き', c.who === 'モッチー' && c.band === d2[0] && c.band > 0 && c.team - b.team === d2[1] && d2[1] < d2[0], `1体 ${d2[0]}・チーム ${d2[1]}`);
    // 押すとすぐ終わる
    await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await wait(60); const t = await see(); ok('押すと、すぐ最後の数字になる', t.shown === t.one && (t.num === t.one || t.band === null)); const g0 = Date.now(); await gone(); ok('押した後は早く消える', Date.now() - g0 < 700);
    // 下がる時は音なし。続けて替えると、始めの数字から数える
    const se = t.se; await slot(2); await wait(300); await cl('[data-beat-quest-arm-off]'); await wait(250); await cl('[data-beat-quest-arm-go]'); await page.waitForSelector('[data-beat-quest-force-band]', { timeout: 3000 }); const e = await see(); ok('外すと下がり、音は鳴らない', e.band === -d2[0] && e.se === se, `${e.band}`);
    await page.evaluate(() => { const S = BEAT_QUEST_STORE.get(), k = beatQuestMemberKey(S.party.members[0]); return beatQuestArmSet(k, 1, null); }); await wait(120); const h = await see(); ok('続けて替えると、始めの数字からの差になる', h.band === e.band - d1[0], `${e.band} → ${h.band}`); await gone();
    // 見るモンスターを替えただけ
    await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-who] button')[1].click()); await wait(300); const w = await see(); ok('見るモンスターを替えただけでは知らせが出ない・数字はすぐ替わる', w.band === null && w.shown === w.one && w.one !== h.one);
    // 育てる
    await page.evaluate(() => document.querySelectorAll('[data-beat-quest-gear-who] button')[0].click()); await wait(300); await cl('[data-beat-quest-farm-open]'); await page.waitForSelector('[data-beat-quest-farm-plus]', { timeout: 5000 }); await cl('[data-beat-quest-farm-arm="n0"]'); await wait(200); await cl('[data-beat-quest-farm-plus]'); const up = await page.waitForSelector('[data-beat-quest-force-band]', { timeout: 4000 }).then(() => true, () => false); ok('持っている武器を強化すると、育てる画面でも出る', up && (await see()).band > 0); await gone();
    const s2 = (await see()).se; await cl('[data-beat-quest-farm-arm="n2"]'); await wait(200); await cl('[data-beat-quest-farm-plus]'); await wait(700); const n = await see(); ok('だれも持っていない武器を強化しても出ない', n.band === null && n.se === s2);
    // 演出なし
    await page.evaluate(() => { BEAT_QUEST_FX_LEN.pick = () => 'none'; }); await cl('[data-beat-quest-farm-arm="n0"]'); await wait(200); await cl('[data-beat-quest-farm-plus]'); await page.waitForSelector('[data-beat-quest-force-band]', { timeout: 4000 }); const q = await see(); ok('「演出」がなしの時は、動かさず数字だけ・音なし', !q.live && q.num > 0 && q.se === s2 && await page.evaluate(() => { const S = BEAT_QUEST_STORE.get(), r = beatQuestForceRows(S)[0]; return Number(document.querySelector('.bqforce .one b').textContent.replace(/\D/g, '')) === r.v; }));
    // 戦いの後: Lv が上がったモンスターだけ・3体同時
    const rise = await page.evaluate(() => { const S = BEAT_QUEST_STORE.get(), L = (l) => { let x = 0; for (let i = 1; i < l; i++) x += beatQuestExpToNext(i); return x; }, f = S.party.members.map((m, i) => ({ ...m, exp: L(6) + (i === 1 ? 60 : 5) })); const g = beatQuestGrowGained(S, f, 20), up = g.ups; return { who: up.map((r) => f.indexOf(r.m)), d: up.map((r) => (r.force ? r.force[1] - r.force[0] : 0)), lv: up.map((r) => `${r.lv0}→${r.lv1}`), same: up.every((r) => r.force && r.force[1] === (beatQuestForceRows({ ...S, party: { ...S.party, members: f } }).find((x) => x.key === r.key) || {}).v), none: beatQuestGrowGained(S, f, 0) === null, bars: g.all.map((r) => [r.lv0, r.lv1, r.p0 < 1 && r.left0 > 0]) }; });
    ok('経験値の場面は3体とも・レベルアップは Lv が上がったモンスターだけ・何も入らない時は出ない・総合力は装備の画面と同じ数', rise.who.join() === '0,2' && rise.d.every((v) => v > 0) && rise.lv.every((v) => v === '5→6') && rise.same && rise.none && rise.bars.length === 3 && rise.bars.every((x) => x[2]), `${rise.lv.join('・')} / +${rise.d.join('・+')}`);
    ok('保存のキーは増えない', (await keys()) === 0); ok('画面の誤りなし', !errs.length, errs.join(' / '));
  } finally { await br.close(); srv.close(); }
  console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG', e); process.exit(1); });
