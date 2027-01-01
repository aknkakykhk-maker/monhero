#!/usr/bin/env node
// ビートクエストの EX と合体技(r1223-270〜284)を、本物の戦いの画面で撮って確かめる。時計を止めて進めるので、何度撮っても同じコマになる。
//   node tools/mode/beat-quest-ex-shots.js --out <フォルダ> [--size 390x844] [--scene d01|ex1|t01 …] [--again] [--every 200] [--film] [--list]
//   --wear 'Mocchi=cursed_mask:L+…;Tiger=…' … 装備の見た目を入れて、防具とアクセを付けた形で撮る(beat-quest-wear-inject.js)
//   --mood 2 … 単発を2回撃った後の形で始める(板に「勢い」が出る)
//   --gift … 第1話で武器を受け取る場面 / --gauge … ゲージだけ
//   --foe Golem … 場面の中の敵の絵と、終わりの効果の帯の敵の顔だけを、この子に替える(味方と同じ子が敵に出て、まぎらわしい時。ゲームの中は変わらない)
//   --scene … 撮る合体技の印(隊はその組になる)。ex1 は1体だけの EX / --again … もう編み出した後(短い版) / --every … コマの間隔 ms / --dye sky,purple,red/lime,yellow,pink … 連れていく子を染めて撮る(子ごとに / で区切る。新しい組は1回これで写す) / --film … 場面を 30コマ/秒で jpg に(動画の元) / --list … 合体技の一覧の画面
// 保存データは撮るブラウザの中だけ。通信は止める。撃った後に、覚え書きへ入ったか・ゲージが空になったか・場面が終わって技が選べるかも確かめる
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, has = (k) => args.includes(k);
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'tools', 'out', 'beat-quest-ex'))), [W, H] = argOf('--size', '390x844').split('x').map(Number), SCENE = argOf('--scene', 'd01'), EVERY = Number(argOf('--every', '200')), AGAIN = has('--again');
fs.mkdirSync(OUT, { recursive: true });
const ctx = {}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-combo.jsx'), 'utf8') + '\nthis.C = BEAT_QUEST_COMBOS;', ctx);
const SCENED = [...fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-combo-scene.jsx'), 'utf8').matchAll(/^  ([dt]\d\d): (?:\{ flow|BEAT_QUEST_SCENE_)/gm)].map((m) => m[1]); // 作り込んだ場面のある組
const combo = ctx.C.find((c) => c.id === SCENE), sps = combo ? [...combo.sps] : ['Tiger'];
for (const s of ['Mocchi', 'Suezo', 'Tiger', 'Pixie']) if (sps.length < 3 && !sps.includes(s)) sps.push(s);
const SEED = ({ sps, book }) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1']) put(k, true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_open_party_v2', { members: sps.map((sp) => ({ sp, exp: 900 })) }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2, 3] });
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly', 'wpn-drop', 'gear-slots', 'gear-sub', 'tech-wpn', 'wpn-up', 'forge'] });
  put('mh_beat_quest_open_weapons_v3', { v: 3, items: [{ uid: 'a1', form: 'stick', rarity: 'R', tier: 1, plus: 2, dup: 0 }, { uid: 'a2', form: 'spear', rarity: 'U', tier: 1, plus: 0, dup: 0 }] }); put('mh_beat_quest_open_wield_v3', { [sps[0]]: ['a1', null, null, null], [sps[1]]: ['a2', null, null, null] });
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
    let s = fs.readFileSync(f, 'utf8').replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;'); if (argOf('--foe', '')) s = s.replace(/beatQuestMonImg\(f\.look \|\| f\.sp\)/g, `beatQuestMonImg('${argOf('--foe', '').replace(/\W/g, '')}')`).replace(/\[\{\s*sp: b\.foe\.look \|\| b\.foe\.sp\s*\}\]/g, `[{ sp: '${argOf('--foe', '').replace(/\W/g, '')}' }]`);
    if (argOf('--wear', '')) s = require('./beat-quest-wear-inject.js').release(s);
    const at = s.indexOf('const beatQuestExUse ='); if (at >= 0) { hook++; s = `${s.slice(0, at)}window.__bq = { ear: () => { const L = window.__bqSe = []; Audio_.fgPlaySeFile = (src, o) => { L.push([performance.now(), src, (o || {}).db || 0]); return Promise.resolve(null); }; }, store: () => BEAT_QUEST_STORE, setX: (xs) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m, i) => ({ ...m, x: xs[i] })) }, last: null })), gift: (at) => BEAT_QUEST_STORE.update((s) => { const boss = beatQuestStoryBossOf(1), battle = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss, tier: 2, seed: 7, equip: beatQuestEquipOf(s, true), progression: true }); battle.run = { ...battle.run, step: at === undefined ? battle.run.foes.length - 2 : at, story: 1, ch: 1, firstClear: true, gained: 40, drop: [], dropTaken: '' }; battle.over = 'win'; battle.killed = true; battle.foe.hp = 0; return { battle, last: null }; }), begin: (xs) => BEAT_QUEST_STORE.update((s) => { const at = 2, boss = beatQuestStoryBossOf(at), battle = beatQuestTurnStart({ party: beatQuestFieldParty(s.party, s.starter), boss, tier: 2, equip: beatQuestEquipOf(s, true), progression: true }); battle.run = { step: 0, foes: [boss], exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 7, story: at, ch: 1 }; battle.foe.hp = battle.foe.hpMax = 9000; battle.xMood = ${Number(argOf('--mood', 0)) || 0}; battle.members.forEach((m, i) => { m.x = xs ? xs[i] : 100; m.xq = 0.96; }); battle.queue = [...battle.queue.filter((q) => q.who === 'ally'), ...battle.queue.filter((q) => q.who !== 'ally')]; return { battle, last: null }; }) };\n${s.slice(at)}`; }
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
    const book = has('--all') ? { v: 1, ex: {}, found: ctx.C.map((c) => c.id), seen: {} } : has('--list') ? { v: 1, ex: { Mocchi: 9, Tiger: 11, Suezo: 7, Golem: 9, Ham: 15, Pixie: 3, Mitarashi: 2, Ghost: 8, KenshiMocchi: 13 }, found: ['d01', 'd10'], seen: { d04: 5 } } : AGAIN && combo ? { v: 1, ex: {}, found: [combo.id], seen: {} } : null;
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => { if (!localStorage.getItem('mh_newyear_2027_v1')) localStorage.setItem('mh_newyear_2027_v1', JSON.stringify({ fortune: 'x', no: 1, at: 1, sent: [] })); }); /* お正月のおみくじの画面を、先に済ませておく */ await page.addInitScript(SEED, { sps, book }); if (argOf('--wear', '')) await page.addInitScript((l) => { for (const [k, v] of Object.entries(l)) localStorage.setItem(k, JSON.stringify(v)); }, require('./beat-quest-wear-inject.js').bag(argOf('--wear', ''))); if (has('--gift')) await page.addInitScript(() => { if (sessionStorage.gift) return; sessionStorage.gift = 1; localStorage.removeItem('mh_beat_quest_open_weapons_v3'); localStorage.removeItem('mh_beat_quest_open_wield_v3'); });
    const click = (sel) => page.evaluate((s) => { const x = document.querySelector(s); if (!x) throw new Error('無い: ' + s); x.click(); }, sel);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await page.evaluate(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-gear],[data-rhythm-mode-select]'); const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); return !!b; }); if (!c) break; await page.waitForTimeout(300); } };
    const freeze = async () => { const t = Date.now(); await page.clock.install({ time: t }); await page.clock.pauseAt(t + 500); }; // 時計を止める(進めるのは runFor だけ)
    const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 84 });
    await page.addInitScript(require('../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 }); await closeAll();
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await closeAll();
    await click('[data-rhythm-mode-hub]'); await page.waitForSelector('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]'); await closeAll();
    if (has('--all')) { // 78組の場面を、一覧の「見る」から全部流す(--part 0/3 で分ける)。止まる・描けない組が無いか
      const [no, of] = argOf('--part', '0/1').split('/').map(Number), list = ctx.C.filter((_, i) => i % of === no); let got = 0;
      await page.evaluate(() => document.querySelector('.mh-screen-head button').click()); await page.waitForSelector('[data-rhythm-hub-status]'); await click('[data-rhythm-hub-status]'); await page.waitForSelector('[data-beat-quest-combo-open]'); await click('[data-beat-quest-combo-open]'); await page.waitForSelector('[data-beat-quest-combo-list]'); await freeze();
      for (const n of [2, 3]) { await page.evaluate((n) => [...document.querySelectorAll('.bqc .tabs button')][n - 2].click(), n); await page.clock.runFor(100);
        for (const c of list.filter((x) => x.sps.length === n)) {
          await click(`[data-beat-quest-combo="${c.id}"]`); await click('[data-beat-quest-combo-see]'); const at = () => page.evaluate(() => (document.querySelector('[data-beat-quest-ex-show]') || { dataset: { beatQuestExShow: '' } }).dataset.beatQuestExShow); const kinds = []; let k = '';
          for (let i = 0; i < 80; i++) { k = await at(); if (k && k !== 'load') break; await page.clock.runFor(20); await new Promise((r) => setTimeout(r, 40)); }
          for (let i = 0; i < 160; i++) { k = await at(); if (!k) break; if (kinds[kinds.length - 1] !== k) { kinds.push(k); if (k === 'move' || k === 'scene') { await page.clock.runFor(850); await page.screenshot({ path: path.join(OUT, `all-${c.id}.jpg`), type: 'jpeg', quality: 60, scale: 'css' }); } } await page.clock.runFor(220); }
          if (!k && [['cut', 'talk', 'move', c.parts.some((p) => p[0] === 'hit') ? 'hit' : 'boon'].join(), SCENED.includes(c.id) ? 'cut,talk,scene' : ''].includes(kinds.join())) got++; else { bad++; console.log(`  NG ${c.id} ${c.name}: ${kinds.join(' → ')} ${k}`); } } }
      must(got === list.length, `場面が最後まで流れる ${got}/${list.length}組`);
    } else if (has('--list')) {
      await page.evaluate(() => document.querySelector('.mh-screen-head button').click()); await page.waitForSelector('[data-rhythm-hub-status]'); await click('[data-rhythm-hub-status]'); await page.waitForSelector('[data-beat-quest-combo-open]'); await click('[data-beat-quest-combo-open]'); await page.waitForSelector('[data-beat-quest-combo-list]'); await page.waitForTimeout(900); await shot(`list-${W}x${H}`); await page.evaluate(() => { const x = document.querySelector('.bqc .ti.s6'); if (x) { x.scrollIntoView({ block: 'center' }); x.click(); } }); await page.waitForTimeout(300); await shot(`list-found-${W}x${H}`); must(await page.evaluate(() => [...document.querySelectorAll('.bqc .ti')].every((x) => x.scrollHeight <= x.clientHeight + 1)), '一覧の札の字が、札の下で切れない');
      must(await page.evaluate(() => document.querySelectorAll('[data-beat-quest-combo]').length) === 62, '2体の組が62'); must(await page.evaluate(() => { const l = document.querySelector('.bqc'); return l.scrollWidth <= l.clientWidth + 1 && [...l.querySelectorAll('.ti b,.look .nm b,.look .m')].every((x) => x.scrollWidth <= x.clientWidth + 1); }), '字がはみ出さない');
      const seen = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_combo_v1'))); must(Object.keys(seen.seen).length > 5 && seen.found.join() === 'd01,d10' && seen.ex.Tiger === 11, '見た段だけが保存に足され、ほかはそのまま');
      await page.evaluate(() => [...document.querySelectorAll('.bqc .tabs button')][1].click()); await page.waitForTimeout(500); await shot(`list3-${W}x${H}`); must(await page.evaluate(() => document.querySelectorAll('[data-beat-quest-combo]').length) === 16, '3体の組が16');
      await page.evaluate(() => [...document.querySelectorAll('.bqc .tabs button')][0].click()); await page.waitForTimeout(200); await click('[data-beat-quest-combo="d01"]'); await click('[data-beat-quest-combo-see]'); await page.waitForSelector('[data-beat-quest-ex-show]:not([data-beat-quest-ex-show="load"])', { timeout: 15000 }); must(true, '一覧から場面を見られる');
    } else if (has('--opening')) { // 第1話の戦いの間の場面: 1戦目の後 → 王様の話の続き(mid)→ 2戦目へ / 2戦目の後 → ボスの前と槍(gift)/ 回想(第0章の一)
      const talk = async (tag, id) => { await page.waitForFunction((x) => document.querySelector('[data-event-story]')?.dataset.eventStory === x, id, { timeout: 10000 }); const seen = new Set(), end = Date.now() + 45000; let at = null;
        while (Date.now() < end) { at = await page.evaluate((x) => { const e = document.querySelector('[data-event-story]'); return e && e.dataset.eventStory === x ? Number(e.dataset.storyStep) : -1; }, id); if (at < 0) break;
          if (!seen.has(at)) { seen.add(at); if ([0, 1, 3, 12, 14, 19].includes(at)) { await page.waitForTimeout(450); await shot(`open-${tag}-${String(at).padStart(2, '0')}`); } }
          await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].filter((x) => !x.closest('[data-bq-story-turn]')).filter((x) => !/スキップ|戻/.test(x.textContent)).pop(); if (b) b.click(); }); await page.waitForTimeout(170); }
        must(at < 0, `${id} が最後まで流れて閉じる(${seen.size}行${at < 0 ? '' : `・${at}行目で止まった`})`); };
      const step = () => page.evaluate(() => window.__bq.store().get().battle.run.step);
      await page.evaluate(() => window.__bq.gift(0)); await page.waitForSelector('[data-beat-quest-next]', { timeout: 15000 }); await page.waitForTimeout(500); await click('[data-beat-quest-next]'); await talk('mid', 'bq_ch1_ep1_mid'); await page.waitForTimeout(700); must(await step() === 1, '2戦目へ進む');
      await page.evaluate(() => window.__bq.gift(1)); await page.waitForTimeout(900); await click('[data-beat-quest-next]'); await talk('boss', 'bq_ch1_ep1_gift'); await page.waitForTimeout(700); must(await step() === 2, '3戦目へ進む');
      for (const [tag, id] of [['end', 'bq_ch1_ep1_end'], ['memory', 'bq_ch1_ep1_prologue'], ['plaza', 'bq_ch1_ep2_plaza']]) { await page.evaluate((x) => { beatQuestPlayStory(x, null); }, id); await talk(tag, id); await page.waitForTimeout(300); }
    } else if (has('--gift')) { // 第1話の山場の前: 「次の戦いへ」→ 槍を受け取る場面 → 新しい武器の戦い(装備ありで始まる)
      await page.evaluate(() => window.__bq.gift()); await page.waitForSelector('[data-beat-quest-next]', { timeout: 15000 }); await page.waitForTimeout(700); await shot('gift-0-before'); await click('[data-beat-quest-next]'); await page.waitForTimeout(1500);
      for (let i = 1; i < 12; i++) { await shot(`gift-${i}`); if (await page.evaluate(() => !!(window.__bq.store().get().battle.armed))) break; if (await page.locator('[data-beat-quest-gift-art]').count()) { await page.waitForTimeout(900); await shot('gift-art'); } await page.mouse.click(W / 2, H * 0.8); await page.waitForTimeout(900); await page.mouse.click(W / 2, H * 0.8); await page.waitForTimeout(1300); }
      await page.waitForTimeout(1800); await shot('gift-99-battle'); const g = await page.evaluate(() => { const s = window.__bq.store().get(); return { arms: JSON.parse(localStorage.getItem('mh_beat_quest_open_weapons_v3')), wield: JSON.parse(localStorage.getItem('mh_beat_quest_open_wield_v3')), armed: s.battle.armed, step: s.battle.run.step, n: s.battle.run.foes.length }; }); console.log('  ' + JSON.stringify(g));
      must(g.arms && g.arms.gifts.join() === '1:spear' && g.armed && g.step === g.n - 1, '槍を受け取り、山場が新しい武器で始まる');
    } else if (has('--gauge')) { // ゲージだけ: 0/30/70% → 1曲ごとに増える → 満タン → 3体そろう。CSS の動きも同じ時計で進める
      const plan = [[0, [0, 30, 70]], [900, [24, 54, 94]], [3100, [48, 78, 100]], [5300, [72, 100, 100]], [7500, [100, 100, 100]]], end = 10400, step = has('--film') ? 1000 / 30 : EVERY; let ms = 0, n = 0, at = 1;
      await page.evaluate((x) => window.__bq.begin(x), plan[0][1]); await page.waitForSelector('[data-beat-quest-ex-gauge]', { timeout: 15000 }); await page.waitForTimeout(1500);
      if (has('--perf')) { // 満タンの稲妻が走り続ける間の重さ(CPU を4倍遅くして、3秒の間に画面の仕事が使った時間)。稲妻の無い時と比べる
        const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable'); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
        for (const [label, xs] of [['稲妻なし', [40, 40, 40]], ['1体だけ満タン', [40, 40, 100]], ['3体とも満タン', [100, 100, 100]]]) { await page.evaluate((x) => window.__bq.setX(x), xs); await page.waitForTimeout(4500); const p = await m(), f0 = await page.evaluate(() => new Promise((ok) => { let n = 0; const t = performance.now(), f = () => { n++; performance.now() - t < 3000 ? requestAnimationFrame(f) : ok(n); }; f(); })), q = await m();
          console.log(`  ${label}: 3秒で ${f0}コマ・仕事 ${((q.TaskDuration - p.TaskDuration) * 1000).toFixed(0)}ms(並べ直し ${q.LayoutCount - p.LayoutCount}回)`); }
        await browser.close(); server.close(); process.exit(0);
      }
      await freeze();
      const read = () => page.evaluate(() => [...document.querySelectorAll('.bqx-g')].map((x) => `${x.className}|${x.querySelector('b').textContent}`));
      while (ms < end) { if (at < plan.length && ms >= plan[at][0]) await page.evaluate((x) => window.__bq.setX(x), plan[at++][1]);
        await page.evaluate((dt) => { for (const a of document.getAnimations()) { if (a.playState === 'running') a.pause(); a.__t = (a.__t ?? 0) + dt; a.currentTime = a.__t; } }, step); await shot(`gauge-${W}x${H}-f${String(n++).padStart(4, '0')}`); await page.clock.runFor(Math.round(step * n) - Math.round(step * (n - 1))); ms += step; }
      const last = await read(); must(last.length === 3 && last.every((x) => /full trio\|撃つ/.test(x)), `3体そろうと撃てる ${last.join(' ')}`);
      must(await page.evaluate(() => [...document.querySelectorAll('.bqx-g')].every((g) => { const r = g.getBoundingClientRect(), p = g.parentElement.getBoundingClientRect(); return r.left >= p.left - 1 && r.right <= p.right + 1 && r.height >= 44; })), '撃つボタンが札の中・高さ44以上');
    } else {
      must(hook > 0, '戦いを始める窓口'); await page.evaluate(() => window.__bq.begin()); if (has('--dye')) await page.evaluate((cs) => window.__bq.store().update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m, i) => (cs[i] ? { ...m, colors: cs[i] } : m)) } })), argOf('--dye', '').split('/').map((x) => x.split(','))); await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 }); await page.waitForTimeout(1500);
      await page.waitForSelector('[data-beat-quest-ex-pick]', { timeout: 8000 }); await shot(`${tag}-00-gauge`);
      for (let i = 0; i < (combo ? combo.sps.length : 1); i++) await page.evaluate((i) => document.querySelectorAll('[data-beat-quest-mem]')[i].querySelector('[data-beat-quest-ex-pick]').click(), i);
      await page.waitForTimeout(400); await shot(`${tag}-01-panel`); must(await page.evaluate(() => document.querySelector('[data-beat-quest-ex-panel]').dataset.beatQuestExPanel) === (combo ? (AGAIN ? 'combo' : 'spark') : 'ex'), '撃つ板の合図');
      must(await page.evaluate(() => { const p = document.querySelector('.bqv-panel'), q = document.querySelector('[data-beat-quest-ex-fire]').getBoundingClientRect(); return q.bottom <= innerHeight + 1 && q.right <= innerWidth + 1 && p.scrollWidth <= p.clientWidth + 1; }), '撃つボタンが画面の中');
      await freeze(); if (has('--film')) await page.evaluate(() => window.__bq.ear()); await click('[data-beat-quest-ex-fire]'); let ms = 0; const kinds = [], step = has('--film') ? 1000 / 30 : EVERY; let n = 0, held = 0;
      for (let i = 0; i < 60 && (await page.evaluate(() => (document.querySelector('[data-beat-quest-ex-show]') || { dataset: { beatQuestExShow: '' } }).dataset.beatQuestExShow)).replace('load', '') === ''; i++) { await page.clock.runFor(20); await new Promise((r) => setTimeout(r, 100)); }
      if (has('--perf')) { // 1コマを描く時間(CPU を4倍遅くして)。時計は本物に戻す
        await page.clock.resume(); const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await page.evaluate(() => { const o = CanvasRenderingContext2D.prototype.clearRect; window.__t = []; CanvasRenderingContext2D.prototype.clearRect = function (...a) { const t0 = performance.now(), r = o.apply(this, a); if (this.canvas.closest && this.canvas.closest('.bqe')) queueMicrotask(() => window.__t.push([document.querySelector('[data-beat-quest-ex-show]')?.dataset.beatQuestExShow, performance.now() - t0])); return r; }; });
        await page.waitForFunction(() => { const x = document.querySelector('[data-beat-quest-ex-show]'); if (x && x.dataset.beatQuestExShow === 'found') document.querySelector('.bqe').click(); return !x; }, null, { timeout: 60000, polling: 300 }); const by = {}; for (const [k, v] of await page.evaluate(() => window.__t)) (by[k] = by[k] || []).push(v);
        for (const [k, l] of Object.entries(by)) { l.sort((a, b) => a - b); console.log(`  ${k} ${l.length}コマ 中央 ${l[l.length >> 1].toFixed(1)}ms 95% ${l[Math.floor(l.length * 0.95)].toFixed(1)}ms`); } await browser.close(); server.close(); process.exit(0);
      }
      const film0 = await page.evaluate(() => performance.now());
      for (;;) { const k = await page.evaluate(() => (document.querySelector('[data-beat-quest-ex-show]') || { dataset: { beatQuestExShow: '' } }).dataset.beatQuestExShow); if (!k || ms > 45000) break; if (kinds[kinds.length - 1] !== k) kinds.push(k); await shot(`${tag}-f${String(n++).padStart(4, '0')}`); await page.clock.runFor(Math.round(step * (n)) - Math.round(step * (n - 1))); ms += step; if (k === 'found') { held += step; if (held > 1500) { await page.evaluate(() => document.querySelector('.bqe').click()); held = 0; } } }
      if (has('--film')) fs.writeFileSync(path.join(OUT, `${tag}-se.json`), JSON.stringify((await page.evaluate(() => window.__bqSe)).map(([t, src, db]) => [Math.max(0, Math.round(t - film0)), src, db])));
      console.log(`  場面 ${kinds.join(' → ')}・${(ms / 1000).toFixed(1)}秒・${n}コマ`); must(kinds.length >= 2 && ms < 45000, '場面が終わる');
      await page.clock.runFor(1200); await shot(`${tag}-99-after`); const st = await page.evaluate(() => { const s = window.__bq.store().get(); return { x: s.battle.members.map((m) => m.x), book: JSON.parse(localStorage.getItem('mh_beat_quest_open_combo_v1')) }; });
      must(st.x[0] === (combo ? 0 : 30), combo ? 'ゲージが空になる' : 'ゲージが30残る'); must(st.book && st.book.ex[sps[0]] === 1 && (!combo || st.book.found.join() === combo.id), '覚え書きに入る'); must(await page.evaluate(() => !!document.querySelector('[data-beat-quest-techs]')), '続けて技を選べる');
    }
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `NG ${bad} 件` : 'OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
