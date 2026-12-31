#!/usr/bin/env node
// ビートクエストの「遊び方」(39-beat-quest-howto.jsx・r1226-344)
//   node tools/mode/beat-quest-howto-check.js [--out <フォルダ>] [--no-browser]
// 見張る事: ①文に数字を書き写していない(計算の側の値から作る) ②項目の名前と文がそろい、案内で教える仕組みが全部ある
//   ③入口と戦いの画面のどちらからも開ける・閉じると元の画面のまま ④縦390・縦320・横844 で、どの項目も字が切れず、送らずに全部見える ⑤画面のエラーが無い・保存を書き換えない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), args = process.argv.slice(2), OUT = args.includes('--out') ? args[args.indexOf('--out') + 1] : '', ROOT = path.resolve(__dirname, '..', '..');
let bad = 0; const ok = (n, c, d = '') => { if (!c) bad++; console.log(`${c ? 'OK' : 'NG'}: ${n}${d && !c ? ` — ${d}` : ''}`); };
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-howto.jsx'), 'utf8'), table = src.slice(src.indexOf('const BEAT_QUEST_HOWTO = '), src.indexOf('\n]);', src.indexOf('const BEAT_QUEST_HOWTO = ')));
const rows = [...table.matchAll(/\{ id: '([\w-]+)', name: '([^']+)', pic: '([\w-]+)', t: \(\) => ([`'])([\s\S]*?)\4 \}/g)].map((m) => ({ id: m[1], name: m[2], text: m[5] }));
ok('項目を全部読めた', rows.length === (table.match(/\{ id: /g) || []).length && rows.length >= 20, String(rows.length));
// 「1つ・2体・3体・2本・1ラウンド・1日」は数え方の言葉。倍率・割合・量・話の番号は、値から作る
const raw = rows.filter((r) => /\d/.test(r.text.replace(/\$\{[^}]*\}/g, '').replace(/[1-3](つ|体|本|ラウンド|日)/g, ''))).map((r) => r.name); ok('文に、値から出していない数字が無い', !raw.length, raw.join());
const NEED = ['tap', 'hold', 'slide', 'flick', 'sky', 'judge', 'order', 'pred', 'guard', 'crit', 'guts', 'el', 'ex', 'help', 'weak', 'brace', 'hate', 'exp', 'loot', 'force', 'arm', 'rank', 'techs', 'forge', 'train', 'lap', 'weekly', 'insc', 'mine']; ok('案内で教える仕組みが、全部ある', NEED.every((k) => rows.some((r) => r.id === k)), NEED.filter((k) => !rows.some((r) => r.id === k)).join());
// 「遊び方」の項目ごとに、遊んでいる間に教える所(段の表の id・演奏の頭の説明の id・窓)がある。教わらないまま進む仕組みを作らない(r1226-344)
{ const guide = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-guide.jsx'), 'utf8'), quest = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/80-screen-rhythm-quest.jsx'), 'utf8');
  const ids = new Set([...guide.matchAll(/\{ id: '([a-z0-9-]+)'/g)].map((m) => m[1])), cap = Number((/seen\)\]\.slice\(0, (\d+)\)/.exec(guide) || [])[1]) || 0; ok('見た印の上限が、段の数の2倍より多い', cap > ids.size * 2, `${cap} / ${ids.size}`);
  const TEACH = { tap: 'ep1-notes', judge: 'judge', order: 'ep2-order', pred: 'b1-dmg', brace: 'brace', guard: 'b2-go', crit: 'crit', guts: 'ep2-guts', el: 'element', ex: 'b3-ex', help: 'ep2-gift', weak: 'weaken', hate: 'hate', exp: 'ep1-exp', loot: 'drops', force: 'map-rec', arm: 'b3-arm', rank: 'rank', techs: 'ep3-techs', lap: 'lap', insc: 'insc', mine: 'mine' };
  const live = (id) => { const line = guide.split('\n').find((x) => x.includes(`{ id: '${id}',`)); return !!line && !/when: \(\) => false/.test(line); }, by = { hold: /hold:|'hold'/, slide: /slide:|'slide'/, flick: /flick:|'flick'/, sky: /sky:|'sky'/ };
  // 読むだけの lap/weekly は「やってみる」に変わった。旧の read 段でなく、実際の入口・確認・開始の各段と結び付くかを調べる。
  const travel={lap:['lap-map','lap-spot','lap-foe','lap-rewards','lap-start'],weekly:['weekly-open','weekly-foe','weekly-rewards','weekly-rank','weekly-party','weekly-tech','weekly-start']};
  const liveTravel=k=>guide.includes("if (beatQuestPracticeTripKind(f.kind)) return beatQuestPracticeTripStep(f,step)") &&
    guide.includes("if (kind==='"+k+"'") && src.includes("id==='lap'||id==='weekly' ? id") &&
    travel[k].every(id=>guide.includes("step('"+id+"'")) &&
    guide.includes(k==='lap'?"[data-beat-quest-lap-go]:not(:disabled)":"[data-beat-quest-start]:not(:disabled)");
  const none = rows.map((r) => r.id).filter((k) => !(travel[k] ? liveTravel(k) : TEACH[k] ? live(TEACH[k]) : by[k] ? by[k].test(guide) : k === 'forge' ? /\['強化', 'forge'/.test(quest) : k === 'train' ? quest.includes("'data-beat-quest-train-intro'") : false));
  ok('「遊び方」の全部の項目に、遊んでいる間に教える所がある', !none.length, none.join()); }
ok('用語: 共有経験値・ボス・モンスター(「共通経験値」「主」「子」を使わない)', !/共通経験値|山場|の子|この子/.test(table));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' }, seeds = require('../boot/quiet-boot-seed');
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (_e) { chromium = null; } }
  if (args.includes('--no-browser') || !chromium) { console.log('画面の確かめは飛ばしました'); process.exit(bad ? 1 : 0); }
  const server = http.createServer((q, res) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r)); const url = `http://localhost:${server.address().port}/monster-hero/index.html`;
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}); if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const one = async (W, H) => {
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errors = [], T = `${W}x${H}`; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.route(/monster-hero\/.*\.js(\?|$)/, async (route) => { const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_RELEASE = false;'; if (body.includes(a)) body = body.replace(a, 'const BEAT_QUEST_RELEASE = true;'); await route.fulfill({ response: res, body }); }); // 公開の印は、このブラウザに配る JS の中だけ真にする
    await page.addInitScript(() => { window.__mhBeatQuestSkipOpening = true; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); 
      put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }); });
    for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 160 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 400 }).catch(() => {}); await page.waitForTimeout(150); }
    for (let i = 0; i < 10; i++) { if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }))) break; await page.waitForTimeout(200); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    const pic = (n) => (OUT ? page.screenshot({ path: path.join(OUT, `${T}-${n}.png`) }) : null);
    const open = async (where) => {
      await page.waitForSelector('[data-beat-quest-howto-open]', { state: 'visible', timeout: 30000 }); await page.waitForTimeout(500);
      const cut = await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-howto-open]').getBoundingClientRect(), hit = [...document.querySelectorAll('.mh-screen-head button,.mh-screen-head h2 span')].filter((e) => !e.matches('[data-beat-quest-howto-open],[data-beat-quest-howto-open] *')).map((e) => [e.innerText, e.getBoundingClientRect(), e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).visibility !== 'hidden']); return { w: b.width, h: b.height, bad: hit.filter(([, r, c]) => c || (Math.min(r.right, b.right) - Math.max(r.left, b.left) > 1 && Math.min(r.bottom, b.bottom) - Math.max(r.top, b.top) > 1 && r.width > 1)).map(([t]) => t) }; });
      ok(`${T} ${where}: 札は44px以上で、頭のほかの字を切らない`, cut.w >= 44 && cut.h >= 44 && !cut.bad.length, JSON.stringify(cut)); await pic(`${where}-atama`);
      await page.locator('[data-beat-quest-howto-open]').click(); await page.waitForSelector('[data-beat-quest-howto]', { timeout: 5000 });
    };
    await open('入口'); const before = await page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /beat_quest/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
    // 体験版には今週のボスが無いので「週替わり」は載らない。その後、本公開の形にして全部の項目を見る
    await page.locator('[data-beat-quest-howto-tab="1"]').click(); ok(`${T}: 体験版には「週替わり」が載らない`, await page.locator('[data-beat-quest-howto-item="weekly"]').count() === 0 && await page.locator('[data-beat-quest-howto-item="el"]').count() === 1);
    await page.evaluate(() => { window.__mhBeatQuestFull = true; });
    const tabs = await page.locator('[data-beat-quest-howto-tab]').count(), seen = [], cuts = [];
    for (let t = 0; t < tabs; t++) { await page.locator(`[data-beat-quest-howto-tab="${t}"]`).click(); const ids = await page.locator('[data-beat-quest-howto-item]').evaluateAll((l) => l.map((e) => e.getAttribute('data-beat-quest-howto-item')));
      for (const k of ids) { await page.locator(`[data-beat-quest-howto-item="${k}"]`).click(); await page.waitForTimeout(80); seen.push(k);
        const c = await page.evaluate(() => { const g = document.querySelector('.bqhow'), p = g.querySelector('.page'), box = document.querySelector('[data-beat-quest-howto] .mh-msheet-bd'), P = p.getBoundingClientRect(), tx = g.querySelector('.tx').getBoundingClientRect(), pc = p.firstElementChild, out = []; if (p.scrollHeight > p.clientHeight + 1) out.push('送らないと見えない'); if (box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1) out.push('窓からはみ出す'); if (tx.right > P.right + 1 || tx.left < P.left - 1) out.push('文が横にはみ出す'); if (!pc.children.length) out.push('絵が無い'); if (pc.matches('.pic') && (pc.scrollWidth > pc.clientWidth + 1 || pc.scrollHeight > pc.clientHeight + 1)) out.push('絵が切れる');
          g.querySelectorAll('button').forEach((b) => { const r = b.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 1) out.push(`「${b.innerText}」が切れる`); if (r.height < 43.5) out.push(`「${b.innerText}」が低い`); }); if ([...g.querySelectorAll('img')].some((i) => i.complete && !i.naturalWidth)) out.push('絵を読めない'); return out; });
        if (c.length) cuts.push(`${k}: ${[...new Set(c)].join('・')}`); if (OUT) await pic(`${t + 1}-${String(ids.indexOf(k) + 1).padStart(2, '0')}-${k}`); } }
    ok(`${T}: 全部の項目を見られる`, seen.length === rows.length && new Set(seen).size === rows.length, `${seen.length}/${rows.length}`); ok(`${T}: 字も絵も切れず、送らずに見える`, !cuts.length, cuts.join(' / ')); await page.evaluate(() => { window.__mhBeatQuestFull = false; });
    await page.locator('[data-beat-quest-howto] .mh-msheet-ft button').click(); await page.waitForTimeout(200); ok(`${T}: 閉じると入口へ戻り、保存は変わらない`, await page.evaluate((b) => !document.querySelector('[data-beat-quest-howto]') && !!document.querySelector('[data-rhythm-hub]') && JSON.stringify(Object.keys(localStorage).filter((k) => /beat_quest/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])) === b, before));
    // 戦いの画面
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-story]')?.click()); await page.waitForTimeout(600);
    await page.evaluate(async () => { const members = [{ sp: 'Mocchi', exp: 0 }], boss = beatQuestStoryBossOf(2), b = beatQuestTurnStart({ party: { members }, boss, tier: 1, equip: null, progression: true, ch: 1 }); b.run = { step: 2, foes: beatQuestRunPlan({ party: { members }, boss, seed: 11 }), exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: 2, ch: 1 }; BEAT_QUEST_BOSS_SEEN.key = '11|2|0'; await BEAT_QUEST_STORE.update(() => ({ battle: b })); });
    await page.waitForSelector('.bqv-mast', { timeout: 20000 }); await page.waitForTimeout(800); await open('戦い'); await pic('戦い-mado');
    await page.locator('[data-beat-quest-howto] .mh-msheet-ft button').click(); await page.waitForTimeout(200); ok(`${T} 戦い: 閉じると、戦いの続きのまま`, await page.evaluate(() => !document.querySelector('[data-beat-quest-howto]') && !!document.querySelector('.bqv-mast') && !BEAT_QUEST_STORE.get().battle.over));
    // 案内をやめた人の「案内を始める」: 今の画面に教える物が無くても、いつ出るかを1文で返す
    await page.evaluate(() => beatQuestGuideStop(true)); await open('案内をやめた人'); await page.waitForSelector('[data-beat-quest-guide-again]', { timeout: 5000 }); await page.locator('[data-beat-quest-guide-again]').click(); await page.waitForTimeout(700); await pic('始める');
    const again = await page.evaluate(() => { const n = document.querySelector('[data-beat-quest-guide-again-note]'), r = n && n.getBoundingClientRect(), b = [...document.querySelectorAll('[data-beat-quest-howto] .mh-msheet-ft button')], q = r && b[0] && b[0].getBoundingClientRect(); return { text: n ? n.innerText.replace(/\s/g, '') : '', cut: !r || n.scrollWidth > n.clientWidth + 1 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight || (q && Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1), over: !!document.querySelector('[data-beat-quest-coach]'), stop: beatQuestGuideCache.stop, n: b.length }; });
    ok(`${T}: 「案内を始める」を押すと、次に出る事を1文で返す`, again.text === '次に教わる所で案内が出ます' && !again.cut && !again.stop && again.n === 1, JSON.stringify(again)); ok(`${T}: 窓を開いている間は、案内を重ねない`, !again.over); await page.locator('[data-beat-quest-howto] .mh-msheet-ft button').click(); await page.waitForTimeout(200);
    ok(`${T}: 画面のエラーが無い`, !errors.length, errors.slice(0, 2).join(' / ')); await page.close();
  };
  try { for (const r of await Promise.allSettled([[390, 844], [320, 568], [844, 390]].map(([w, h]) => one(w, h)))) if (r.status === 'rejected') ok('画面を最後まで通せる', false, String(r.reason).slice(0, 400)); } finally { await browser.close(); server.close(); }
  console.log(bad ? `\n${bad}件 NG` : '\nすべてOK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('NG: 途中で止まりました', e); process.exit(1); });
