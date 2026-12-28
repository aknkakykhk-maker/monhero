#!/usr/bin/env node
// 端末が「動きを減らす」設定の時(技の演出を使わない人)、ビートクエストの戦いに技の演出が何も出ない事と、
// 出る時も戦いの中身(ダメージ・ライフ・記録)が1つも変わらない事を、本物の画面で確かめる(2026-12-23)。
//   node tools/mode/beat-quest-fx-off-check.js
// 同じ乱数の種・同じ成績で、切(動きを減らす)・入の2回戦う。演奏は通さない。保存・Supabase には触れない(検査のブラウザの中だけ)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = (on) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  const seq = Array.from({ length: 12 }, (_, i) => i + 1); put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq });
  localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard'] });
  window.__mhBeatQuestAllChapters = true; if (on) window.__mhBattleFxBoostPreview = true;
  // 作られた WebGL の数と、読まれた技の演出の絵を控える
  window.__gl = 0; const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { if (/webgl/.test(t)) window.__gl += 1; return g.call(this, t, ...a); };
};
let ng = 0; const ok = (n, v, more = '') => { console.log(`${v ? 'OK' : 'NG'}: ${n}${v ? '' : ' — ' + more}`); if (!v) ng++; };
const run = async (br, on) => {
  const page = await (await br.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block', reducedMotion: on ? 'no-preference' : 'reduce' })).newPage(), errs = [], art = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200))); page.on('request', (r) => { if (/fx\/battle\/boost-/.test(r.url())) art.push(r.url().split('/').pop()); });
  await page.route(/supabase\.co/, (r) => r.abort()); await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT, on);
  await page.addInitScript(require('../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
  await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(250); }
  for (const s of ['[data-home-fac="rhythm"]', '[data-rhythm-mode-hub]', '[data-rhythm-hub-intro-ok]', '[data-rhythm-hub-quest]']) { if (s !== '[data-rhythm-hub-intro-ok]') await page.waitForSelector(s, { timeout: 30000 }); await page.evaluate((q) => document.querySelector(q)?.click(), s); await page.waitForTimeout(500); }
  await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 });
  await page.evaluate(async () => {
    document.querySelectorAll('[data-event-story]').forEach((e) => { e.style.display = 'none'; });
    const members = ['Pixie', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })), plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(12), seed: 11 }), at = plan.length - 1, b = beatQuestTurnStart({ party: { members }, boss: plan[at], tier: 2, equip: null, progression: true });
    b.run = { step: at, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: 12, ch: 2 }; await BEAT_QUEST_STORE.update(() => ({ battle: b }));
  });
  // 登場は2秒ほどで消える。見つけてから別に読むと、混んでいる検査機では読む前に消えるので、見つけたその場で読む
  const intro = await (await page.waitForFunction(() => { const e = document.querySelector('[data-beat-quest-boss-intro]'), im = e && e.querySelector('img'); return im ? [getComputedStyle(e).animationName, getComputedStyle(im).animationName, getComputedStyle(e, '::before').content].join('|') : null; }, null, { timeout: 15000 })).jsonValue();
  await page.waitForTimeout(1700);
  // 絵の用意を待つ(混んでいる検査機では、決まった秒数だと間に合わず、今までの場面に戻って出る)
  if (on) await page.waitForFunction(() => !document.querySelector('.bqx-box'), null, { timeout: 30000 }); // 絵を読み終えて、面を手放すまで
  const log = [], seen = [];
  // 技の場面が出てから消えるまでを、画面の側でずっと見張る。「出る」は、舞台の用意が済んだ時なので、混んだ台では7秒近くかかる(2026-12-28 に測った)。
  //   決めた瞬間に1回だけのぞく形だと、遅い台で赤になり、早く終わった場面の部品も見落とす
  await page.evaluate(() => {
    const look = () => { const S = window.__look; if (!S) return; const on = !!document.querySelector('[data-beat-quest-scene]'); if (on) S.scene = true; else if (S.scene) S.gone = true; if (document.querySelector('.mhqs.bqx')) S.bqx = true; S.extra = Math.max(S.extra, document.querySelectorAll('.bqx-box,.bqx-gate,.bqx-host,.bqx-shade,.bfi-scene,[data-bq-fx-trial],[data-bq-scene-wait],[data-bq-fx]').length); };
    new MutationObserver(look).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'data-bq-scene-wait', 'data-bq-fx', 'data-bq-fx-trial', 'data-beat-quest-scene'] });
  });
  for (let k = 0; k < 5 && !(await page.evaluate(() => BEAT_QUEST_STORE.get().battle?.over)); k++) {
    if (k === 4) await page.evaluate(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, foe: { ...x.battle.foe, hp: 1 } } }))); // 最後の1手は、とどめの場面を通す
    await page.evaluate(async (k2) => { window.__look = { scene: false, gone: false, bqx: false, extra: 0 }; const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); let techId = null; if (now.who === 'ally') { const m = b.members[now.i]; techId = m.techs.find((id) => { const t = beatQuestTechById(m.sp, id, m); return t && beatQuestTechCost(t) <= m.guts; }); }
      const hit = [30, 34, 40, 36, 40][k2]; await beatQuestTurnDone({ judgments: { MARVELOUS: hit, MISS: 40 - hit }, fullCombo: hit === 40, cleared: true, precise: 0 }, { turn: true, techId }); }, k);
    await page.waitForFunction(() => window.__look.scene && window.__look.gone, null, { timeout: 60000 }); // 出て、終わるまで(出なければ、ここで赤)
    seen.push(await page.evaluate(() => ({ bqx: window.__look.bqx, extra: window.__look.extra })));
    await page.waitForTimeout(250); log.push(await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle; return JSON.stringify({ foe: b.foe.hp, m: b.members.map((m) => [m.hp, m.guts]), log: b.log, over: b.over, round: b.round, queue: b.queue }); }));
  }
  const gl = await page.evaluate(() => window.__gl); await page.context().close(); return { intro, log, seen, gl, art, errs };
};
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }); await new Promise((o) => srv.listen(0, o)); PORT = srv.address().port;
  const br = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const off = await run(br, false), on = await run(br, true);
  ok('切: 5手とも、演出の部品・札・印が1つも出ない', off.seen.length === 5 && off.seen.every((x) => !x.bqx && x.extra === 0), JSON.stringify(off.seen));
  ok('切: 描く面(WebGL)を作らず、演出の絵を読まない', off.gl === 0 && off.art.length === 0, `${off.gl} ${off.art.join()}`);
  ok('切: ボスの登場は、うすく消えるだけ', off.intro === 'bqpBossOut|none|none', off.intro);
  ok('入: 演出が出ている(比べる相手が動いている)', on.seen.some((x) => x.bqx) && on.gl > 0, JSON.stringify(on.seen));
  ok('切と入で、5手のダメージ・ライフ・ガッツ・記録・順番が全部同じ', off.log.length === 5 && JSON.stringify(off.log) === JSON.stringify(on.log), `${off.log.map((x, i) => x === on.log[i])}`);
  ok('ページのエラーなし', !off.errs.length && !on.errs.length, [...off.errs, ...on.errs].join(' / '));
  await br.close(); srv.close(); console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.log('NG: 検査が最後まで動かなかった —', String(e).slice(0, 400)); process.exit(1); });
