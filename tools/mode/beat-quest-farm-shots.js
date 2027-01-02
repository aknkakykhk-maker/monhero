#!/usr/bin/env node
// ビートクエストの「武器を育てる」「落ちる物の確率」「手に入れた物」を、本物の画面で撮って確かめる(r1223-367)。
//   node tools/mode/beat-quest-farm-shots.js --out <フォルダ> [--size 390x844]
// 保存データは撮るブラウザの中だけ。通信は止める
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, has = (k) => args.includes(k);
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'tools', 'out', 'beat-quest-farm'))), [W, H] = argOf('--size', '390x844').split('x').map(Number), SCENE = 'farm', AGAIN = false, ctx = { C: [] };
fs.mkdirSync(OUT, { recursive: true });
const sps = ['Mocchi', 'Tiger', 'Suezo'];
const SEED = ({ sps, book }) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1']) put(k, true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_open_party_v2', { members: sps.map((sp) => ({ sp, exp: 900 })) }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3, 4, 5, 6, 7], cleared: [1, 2, 3, 4, 5, 6, 7] });
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge'] });
  const it = (uid, form, rarity, o = {}) => ({ uid, form, rarity, tier: 1, plus: 0, dup: 0, ...o });
  put('mh_beat_quest_open_weapons_v3', { v: 3, gifts: ['1:spear', '2:bell', '3:axe', '3:greatsword', '4:fan', '5:gauntlet', '6:sword', '6:katana', '7:flute'], items: [it('a1', 'spear', 'R', { plus: 5, dup: 1 }), it('a2', 'spear', 'U'), it('a3', 'bell', 'U', { plus: 2 }), it('a4', 'axe', 'N', { plus: 1 }), it('a5', 'hammer', 'L', { lock: true }), it('a6', 'katana', 'R'), it('a7', 'tome', 'U'), it('a8', 'claw', 'N'), it('a9', 'bow', 'U'), it('b1', 'spear', 'N')] });
  put('mh_beat_quest_open_wield_v3', { [sps[0]]: ['a1', 'a6', null, null] }); put('mh_beat_quest_open_farm_v1', { v: 1, shard: 214, owed: [] });
  if (book && !localStorage.getItem('mh_beat_quest_open_combo_v1')) put('mh_beat_quest_open_combo_v1', book);
};
(async () => {
  let hook = 0;
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); if (path.extname(f) !== '.js') { fs.createReadStream(f).pipe(res); return; }
    // 撮るために、配る JS の中だけ: 体験版の「装備なし」を外し、戦いを始める窓口を出す(ファイルは書き換えない)
    let s = fs.readFileSync(f, 'utf8').replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;');
    const at = s.indexOf('const beatQuestExUse ='); if (at >= 0) { hook++; s = `${s.slice(0, at)}window.__bq = { winBoss: async () => { await BEAT_QUEST_STORE.update((s) => { const boss = beatQuestStoryBossOf(7), battle = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss, tier: 2, seed: 9, equip: beatQuestEquipOf(s, true), progression: true }); const n = battle.run.foes.length - 1; battle.run = { ...battle.run, step: n, story: 7, ch: 1, exp: 40 }; battle.foe = { ...battle.foe, kind: 'boss', hp: 0 }; battle.over = 'win'; battle.killed = true; return beatQuestTurnResolve(s, beatQuestRunSettle(battle)); }); beatQuestTurnAfter(); }, ear: () => { const L = window.__bqSe = []; Audio_.fgPlaySeFile = (src, o) => { L.push([performance.now(), src, (o || {}).db || 0]); return Promise.resolve(null); }; }, store: () => BEAT_QUEST_STORE, setX: (xs) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m, i) => ({ ...m, x: xs[i] })) }, last: null })), gift: () => BEAT_QUEST_STORE.update((s) => { const boss = beatQuestStoryBossOf(1), battle = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss, tier: 2, seed: 7, equip: beatQuestEquipOf(s, true), progression: true }); battle.run = { ...battle.run, step: battle.run.foes.length - 2, story: 1, ch: 1, firstClear: true, gained: 40, drop: [], dropTaken: '' }; battle.over = 'win'; battle.killed = true; battle.foe.hp = 0; return { battle, last: null }; }), begin: (xs) => BEAT_QUEST_STORE.update((s) => { const at = 2, boss = beatQuestStoryBossOf(at), battle = beatQuestTurnStart({ party: beatQuestFieldParty(s.party, s.starter), boss, tier: 2, equip: beatQuestEquipOf(s, true), progression: true }); battle.run = { step: 0, foes: [boss], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 7, story: at, ch: 1 }; battle.foe.hp = battle.foe.hpMax = 9000; battle.members.forEach((m, i) => { m.x = xs ? xs[i] : 100; m.xq = 0.96; }); battle.queue = [...battle.queue.filter((q) => q.who === 'ally'), ...battle.queue.filter((q) => q.who !== 'ally')]; return { battle, last: null }; }) };\n${s.slice(at)}`; }
    res.end(s);
  }).listen(0);
  await new Promise((ok) => server.once('listening', ok)); const PORT = server.address().port;
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright')); let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'} ${text}`); };
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }), tag = `${SCENE}${AGAIN ? '-again' : ''}-${W}x${H}`;
    page.on('pageerror', (e) => { bad++; console.log('  NG 画面のエラー ' + String((e && e.message) || e).slice(0, 300)); });
    page.on('console', (m) => { if (m.type() === 'error' && m.text().includes('[bqe]')) { bad++; console.log('  NG 場面 ' + m.text().slice(0, 300)); } });
    await page.route(/supabase\.co/, (r) => r.abort());
    const book = null;
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(SEED, { sps, book });
    const click = (sel) => page.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); x.click(); }, sel);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await page.evaluate(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]'); const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|あとで引く|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); return !!b; }); if (!c) break; await page.waitForTimeout(300); } };
    const freeze = async () => { const t = Date.now(); await page.clock.install({ time: t }); await page.clock.pauseAt(t + 500); }; // 時計を止める(進めるのは runFor だけ)
    const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 84 });
    await page.addInitScript(require('../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 }); await closeAll();
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await closeAll();
    await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]'); await closeAll();
    await page.evaluate(() => { const s = document.createElement('style'); s.textContent = ''; document.head.append(s); });
    const fit = async (sel, what) => must(await page.evaluate((q) => { const r = document.querySelector(q); return !!r && r.scrollWidth <= r.clientWidth + 1 && [...r.querySelectorAll('button,b,h3,small,span')].every((x) => { const b = x.getBoundingClientRect(); return !b.width || x.closest('.bqf-list') || (b.right <= innerWidth + 1 && b.left >= -1); }); }, sel), what + ': 横にはみ出さない');
    const T = `${W}x${H}`, val = (k) => page.evaluate((x) => JSON.parse(localStorage.getItem(x)), k), A = 'mh_beat_quest_open_weapons_v3', F = 'mh_beat_quest_open_farm_v1';
    await click('[data-beat-quest-gear-open]'); await page.waitForSelector('[data-beat-quest-farm-open]'); await page.waitForTimeout(900); await shot(`farm-1-equip-${T}`);
    await click('[data-beat-quest-farm-open]'); await page.waitForSelector('[data-beat-quest-gear=arms]'); await page.waitForTimeout(700); await shot(`farm-2-grow-${T}`); await fit('[data-beat-quest-gear=arms]', '育てる画面');
    must(await page.evaluate(() => [...document.querySelectorAll('.bqf .mhg-plate')].every((x) => { const b = x.getBoundingClientRect(); return b.height >= 40 && b.bottom <= innerHeight + 1; })), 'ボタンは送らずに見え、押せる高さがある');
    await click('[data-beat-quest-farm-plus]'); await page.waitForSelector('[data-beat-quest-farm-result]'); await page.waitForTimeout(500); await shot(`farm-3-plus-${T}`); must((await val(F)).shard === 202, 'かけらが使った分だけ減る');
    await click('[data-beat-quest-grow-tab=dup]'); await page.waitForTimeout(200); await click('[data-beat-quest-farm-dup]'); await page.waitForSelector('[data-beat-quest-farm-sure]'); await page.waitForTimeout(400); await shot(`farm-4-sure-${T}`); await click('[data-beat-quest-farm-sure-go]'); await page.waitForTimeout(600);
    must(await val(A).then((x) => x.items.length === 9 && x.items.find((w) => w.uid === 'a1').dup === 2), '重ねると材料が1本減り、段が上がる'); await shot(`farm-5-dup-${T}`);
    await page.evaluate(() => document.querySelector('.bqf .mh-screen-head button').click()); await page.waitForTimeout(400); await page.evaluate(() => document.querySelector('.mhqg .mh-screen-head button').click()); await page.waitForSelector('[data-beat-quest-story-open]'); await closeAll();
    await click('[data-beat-quest-story-open]'); await page.waitForTimeout(900); for (let i = 0; i < 12; i++) { if (!(await page.evaluate(() => { const x = document.querySelector('[data-beat-quest-train-intro-next],[data-bq-unlock-scene] button.go'); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(350); } await closeAll(); await shot(`farm-5b-story-${T}`); must(await page.locator('[data-beat-quest-map-card] [data-beat-quest-farm-odds]').count() === 1, '話の札に「落ちる物」がある'); await fit('[data-beat-quest-map-card]', '話の札');
    await click('[data-beat-quest-train="c1_windmill"]'); await page.waitForTimeout(500); await shot(`farm-6-spot-${T}`); if (await page.locator('[data-beat-quest-farm-odds]').count()) { await click('[data-beat-quest-farm-odds]'); await page.waitForTimeout(500); await shot(`farm-7-odds-${T}`); await fit('[data-beat-quest-farm-odds-sheet]', '確率の窓'); await click('[data-beat-quest-farm-odds-sheet] [data-mh-back]'); } else must(false, '「落ちる物」がある');
    await page.evaluate(() => window.__bq.winBoss()); await page.waitForSelector('[data-beat-quest-farm-got]', { timeout: 15000 }); await page.waitForTimeout(2500); await page.evaluate(() => document.querySelector('[data-beat-quest-farm-got]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200); await shot(`farm-8-result-${T}`); must((await val(A)).items.length > 9, '落ちた武器が保存に入る');
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `NG ${bad}件` : 'OK 育てる画面・確率・結果'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
