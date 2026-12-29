#!/usr/bin/env node
// ビートクエスト 第1話の戦いの「次に押す所」の案内と、決めるボタンを撮る(r1226-222)。
//   node tools/mode/beat-quest-first-guide-shots.js --out <フォルダ> [--sizes 390x844,844x390,320x568,568x320] [--only first,chosen] [--scale 2]   大きさの末尾の r は、縦横ボタンで回した横
// 【場面】 はじめての人(縛る案内): pick 技を選ぶ / dmg 予測ダメージ / go 攻撃する / idle 何もしない / guard 防御 / guardgo 防御する / arm 槍の技
//          案内を見終えた人: usual いつもの番 / rest ためる / u-guard 敵の番 / u-idle 何もしない / u-sup は無し
//          gate 演奏の頭の説明 / gate-guard 敵の番の頭の説明 / gift 槍の窓の「装備する」 / map2・map2go・map3 次の話を地図で指す
//          exp 話の結果の「経験値が入ります」
//          note-◯◯ 初めて来る音符の動く見本(6コマ)
//          そのほかの案内: low ガッツが足りない / kill 撃破可能 / ex EX ゲージ / quit 「案内をやめる」の確かめ
// --flow … 写真でなく、指で押して進む流れ(選び直し・回す・窓・戻る・開き直す・演奏の頭の説明まで)を確かめる
// 1回だけ起動し、場面ごとに戦いの状態を直接作る(お話と演奏は通らない)。縦は上47・下34、横は左右47・下21 の切り欠きを付ける。保存は撮るブラウザの中だけ・通信は止める
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const { passTitle } = require('../boot/pass-boot');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), SCALE = Number(argOf('--scale', 2)), WEB = path.resolve(argOf('--root', ROOT));
const SIZES = argOf('--sizes', '390x844,844x390').split(',').map((s) => [...s.replace(/r$/, '').split('x').map(Number), s.endsWith('r')]);
const ALL = ['pick', 'dmg', 'go', 'idle', 'guard', 'guardgo', 'usual', 'rest', 'u-guard', 'u-idle', 'low', 'kill', 'ex', 'quit', 'gate', 'gate-guard', 'gift', 'map2', 'map2go', 'map3', 'map2rec', 'map3train', 'exp', 'note-tap', 'note-hold', 'note-slide', 'note-flick', 'note-sky'], ONLY = argOf('--only', '') ? argOf('--only', '').split(',') : ALL;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// 場面ごとに、まだ見ていない事にする案内(書いていない場面は全部見た人)
const LEFT = { pick: 'b1', dmg: 'b1', go: 'b1', idle: 'b2', guard: 'b2', guardgo: 'b2-go', low: 'guts-low', kill: 'kill-able', ex: 'ex-gauge', quit: 'b1' }, FOE = ['idle', 'guard', 'guardgo', 'u-guard', 'u-idle'];
fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(WEB, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(WEB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const { chromium } = require('playwright');
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = []; let page0 = null;
  try {
    const page = await (await browser.newContext({ viewport: { width: SIZES[0][0], height: SIZES[0][1] }, hasTouch: true, isMobile: true, deviceScaleFactor: SCALE, ...(args.includes('--video') ? { recordVideo: { dir: OUT, size: { width: SIZES[0][0], height: SIZES[0][1] } } } : {}) })).newPage();
    const videoAt = Date.now(); page0 = page; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: [] });
    });
    for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await page.addInitScript(s);
    await page.addInitScript(() => sessionStorage.setItem('mh_check_seeded', '1'));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    const shut = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|この助手にする|次へ|今は見ない|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
    const go = async (sel, want) => { for (let i = 0; i < 60 && !(await page.locator(want).count()); i++) { await page.evaluate((s) => document.querySelector(s)?.click(), sel); await page.waitForTimeout(300); if (await page.locator(want).count()) break; await shut(); } };
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 60000 });
    for (let i = 0; i < 12 && (await shut()); i++) await page.waitForTimeout(250);
    await page.evaluate(async () => { window.__tut = await beatQuestTutorialLoad(); window.__tut.seen.splice(0, 99); await beatQuestGuideLoad(); }); // 案内の部品が読む印を先に作り、場面ごとに中身を入れ替える
    await go('[data-home-fac="rhythm"]', '[data-rhythm-mode-hub]'); await go('[data-rhythm-mode-hub]', '[data-rhythm-hub-quest]'); await go('[data-rhythm-hub-quest]', '[data-beat-quest]');
    await page.waitForTimeout(500);
    const make = (sc) => page.evaluate(async ([sc, left, foeTurn]) => {
      const want = String(left || '--');
      window.__tut.seen.splice(0, 99, ...BEAT_QUEST_TUTORIAL_STEPS.map((x) => x.id).concat('ep1-notes', 'ep1-crit', 'play-guard').filter((x) => x !== 'train' && !x.startsWith(want) && !(sc === 'flow'))); beatQuestTutorialCache = window.__tut;
      await BEAT_QUEST_STORE.update(() => ({ battle: null }));
      await new Promise((r) => setTimeout(r, 450));
      await BEAT_QUEST_STORE.update((s) => {
        const b = beatQuestRunStart({ party: beatQuestFieldParty(s.party, s.starter), boss: beatQuestStoryBossOf(1), tier: 1, seed: 7, equip: beatQuestEquipOf(s, true), progression: true, ch: 1 });
        b.run = { ...b.run, story: 1, ch: 1, firstClear: true };
        const side = foeTurn ? 'foe' : 'ally', at = b.queue.findIndex((q) => q.who === side); b.queue = [...b.queue.slice(at), ...b.queue.slice(0, at)];
        if (sc === 'kill') { b.foe = { ...b.foe, hp: 5 }; b.log = [{ k: 'rest', i: 0 }]; }
        if (sc === 'ex') { b.members = b.members.map((m) => ({ ...m, x: 40 })); b.log = [{ k: 'rest', i: 0 }]; }
        if (sc === 'low') b.members = b.members.map((m) => ({ ...m, guts: 1 }));
        return { battle: b, last: null };
      });
    }, [sc, LEFT[sc], FOE.includes(sc)]);
    if (args.includes('--flow')) { // 写真でなく、指で押して進む流れを確かめる
      let bad = 0, shots = 0; const must = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); };
      const now = () => page.evaluate(() => document.querySelector('[data-beat-quest-coach]')?.getAttribute('data-beat-quest-coach') || '');
      const coach = async (want, ms = 6000) => { let id = ''; for (const t0 = Date.now(); Date.now() - t0 < ms;) { id = await now(); if (id === want) break; await page.waitForTimeout(120); } if (id === want && args.includes('--film')) await page.screenshot({ path: path.join(OUT, `flow-${String(++shots).padStart(2, '0')}-${want}.png`) }); return id === want; };
      const gone = async () => { for (let i = 0; i < 25 && (await now()); i++) await page.waitForTimeout(120); return !(await now()); };
      const text = () => page.evaluate(() => document.querySelector('[data-beat-quest-coach] b')?.textContent || ''), seen = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_tutorial_v2') || '{"seen":[]}').seen);
      const tap = (s) => page.locator(s).first().click({ timeout: 5000 }), pressed = (s) => page.evaluate((q) => document.querySelector(q)?.getAttribute('aria-pressed'), s);
      const TECH = '[data-beat-quest-techs] .bqv-tech:not(.rest)', REST = '[data-beat-quest-rest-pick]';
      // 見えている大きさの外へ、枠・矢印・吹き出しが出ていないか
      const inside = async (name) => { const out = await page.evaluate(() => [...document.querySelectorAll('.mhbq-coach-ring,.mhbq-coach-arrow,.mhbq-coach-bubble,.mhbq-coach-quit')].map((e) => [e.className.split(' ')[0], e.getBoundingClientRect(), e.scrollWidth > e.clientWidth + 2 && !/arrow|ring/.test(e.className)]).filter(([, r, cut]) => cut || r.left < -5 || r.top < -5 || r.right > innerWidth + 5 || r.bottom > innerHeight + 5).map(([n, r]) => `${n} ${Math.round(r.left)},${Math.round(r.top)}〜${Math.round(r.right)},${Math.round(r.bottom)}`)); must(`${name}: 画面の外へ出ない・字が切れない`, !out.length, out.join(' / ')); };
      const flip = async (name, id) => { // 回しても続く(端末を回す・縦横ボタンで回す)
        const [W, H] = SIZES[0]; await page.setViewportSize({ width: H, height: W }); await page.waitForTimeout(500); must(`${name}: 端末を回しても続く`, await coach(id)); await inside(`${name}・回した端末`);
        await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(400);
        await tap('[data-rhythm-orientation-toggle]'); await page.waitForTimeout(700); must(`${name}: 縦横ボタンで回しても続く`, await coach(id)); await inside(`${name}・ボタンで回した横`); await tap('[data-rhythm-orientation-toggle]'); await page.waitForTimeout(700); await coach(id); };
      const start = async (sc, left) => { await page.evaluate(() => { localStorage.removeItem('mh_beat_quest_open_tutorial_v2'); }); await make(sc); if (left) await page.evaluate((keep) => { window.__tut.seen.splice(0, 99, ...keep); }, left); await page.waitForSelector('[data-beat-quest-battle] .bqv-tech'); };
      if (argOf('--part', args.includes('--video') ? 'v' : '1') === '1') {
        await start('flow', []); must('① 1つ目の技を指す', await coach('b1-pick'), await text()); await inside('①');
        must('最初は何も選ばれていない・決めるボタンは押せない', await page.evaluate(() => !document.querySelector('[data-beat-quest-techs] [aria-pressed="true"]') && !!document.querySelector('[data-beat-quest-attack]:disabled')));
        await tap(REST); must('ほかの所を押しても動かない', (await pressed(REST)) === 'false' && (await now()) === 'b1-pick');
        must('押すと、指す所がもう一度光る', await page.evaluate(() => !!document.querySelector('.mhbq-coach-ring.again')));
        must('まわりを暗くしていない', await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-coach],[data-beat-quest-coach] *')].every((e) => !/9999px/.test(getComputedStyle(e).boxShadow))));
        await flip('①', 'b1-pick');
        await tap(TECH); must('② 予測ダメージ(読む)', await coach('b1-dmg'), await text()); await inside('②'); await tap(REST); must('続けて押した勢いでは、読む案内が消えない', (await now()) === 'b1-dmg'); await page.waitForTimeout(500);
        await tap(REST); must('読む案内は、どこを押しても次へ・下の物は押されない', (await pressed(REST)) === 'false'); must('③ 攻撃する', await coach('b1-go'), await text());
        await page.evaluate(() => document.querySelector('[data-beat-quest-battle] .mh-screen-head button')?.click()); await page.waitForTimeout(900); must('途中で戻れる', !(await page.locator('[data-beat-quest-battle]').count()));
        must('押していない段は、見た事にならない', !(await seen()).some((x) => x === 'b1-pick' || x === 'b1-go'), (await seen()).join());
        await go('[data-rhythm-hub-quest]', '[data-rhythm-hub]:has([data-rhythm-hub-quest]),[data-beat-quest-map],[data-beat-quest]'); await page.reload({ waitUntil: 'domcontentloaded' });
      }
      if (argOf('--part') === '2') { // 敵の番 → 槍 → 山場の技 → 次の話
        await start('idle', ['b1-pick', 'b1-dmg', 'b1-go', 'ex-gauge', 'kill-able']); must('④ 何もしない', await coach('b2-idle'), await text()); await inside('④'); await tap('[data-beat-quest-idle-pick]');
        must('④ そのまま受ける数字(読む)', await coach('b2-num'), await text()); must('予測が1つの数字', /^[\d,]+$/.test(await page.evaluate(() => document.querySelector('[data-beat-quest-hurt] b')?.textContent || '')));
        await tap('[data-beat-quest-coach-next]'); must('④ 防御', await coach('b2-guard'), await text()); await tap('[data-beat-quest-guard-pick]'); must('④ 防御する', await coach('b2-go'), await text());
        await page.evaluate(async () => { await BEAT_QUEST_STORE.update((s) => { const b = s.battle, fin = { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, step: 1, settled: 1, drop: [], dropTaken: '' } }; return { battle: fin }; }); beatQuestRunGo(); });
        for (let i = 0; i < 120 && !(await page.locator('[data-beat-quest-gift-wear]').count()); i++) { await shut(); await page.mouse.click(195, 600); await page.waitForTimeout(200); }
        must('⑤ もらった槍の窓', !!(await page.locator('[data-beat-quest-gift-wear]').count())); must('⑤ 装備する', await coach('b3-wear'), await text()); await inside('⑤');
        const force = await page.evaluate(() => [...document.querySelectorAll('.bqgw dd span,.bqgw dd b')].map((e) => Number(e.textContent.replace(/,/g, '')))); must('⑤ 装備すると総合力が上がる', force[1] > force[0], force.join(' → '));
        await tap('[data-beat-quest-gift-wear]'); await page.waitForSelector('[data-beat-quest-gift-go]', { timeout: 6000 }); if (args.includes('--film')) await page.screenshot({ path: path.join(OUT, 'flow-gift-got.png') });
        must('⑤ 装備は保存された', await page.evaluate(() => Object.values(BEAT_QUEST_STORE.get().armWield).flat().includes('gift-1-spear'))); await tap('[data-beat-quest-gift-go]');
        await page.waitForFunction(() => { const b = BEAT_QUEST_STORE.get().battle; return b && !b.over && b.run.step === 2; }, null, { timeout: 10000 }).catch(() => {}); must('⑥ 山場の戦いへ進む', await page.evaluate(() => BEAT_QUEST_STORE.get().battle?.run?.step === 2));
        await page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle, at = b.queue.findIndex((q) => q.who === 'ally'); return at > 0 ? { battle: { ...b, queue: [...b.queue.slice(at), ...b.queue.slice(0, at)] } } : null; })); await page.waitForTimeout(1500);
        must('⑥ 槍の技', await coach('b3-arm'), await text()); await inside('⑥'); await tap('.bqv-tech[data-tech-from="arm"]'); must('⑥ 槍の技で攻撃する', await coach('b3-go'), await text());
        const lines = await page.evaluate(() => BEAT_QUEST_TUTORIAL_STEPS.map((x) => x.id)); must('段の名前が重ならない', new Set(lines).size === lines.length);
      }
      if (argOf('--part') === '3') { // 行き止まりにしない・やめられる・次の話へ
        await start('flow', []); await coach('b1-pick'); for (let i = 0; i < 7 && (await pressed(REST)) === 'false'; i++) await tap(REST);
        must('違う所を6回押したら、縛りが外れる', (await pressed(REST)) === 'true');
        await start('flow', []); await coach('b1-pick'); await page.evaluate(() => { const e = document.createElement('i'); e.setAttribute('data-beat-quest-turn-lost', ''); e.id = 'lost'; document.body.append(e); }); must('保存できなかった知らせの間は、案内も縛りも出ない', await gone()); await tap(REST); must('その間は、どこでも押せる', (await pressed(REST)) === 'true'); await page.evaluate(() => document.getElementById('lost').remove());
        await start('flow', []); await coach('b1-pick'); await tap('[data-beat-quest-guide-quit]'); await page.waitForSelector('[data-beat-quest-guide-stop]'); await tap('[data-mh-back]:has-text("案内を続ける")'); must('「案内を続ける」で、同じ段へ戻る', await coach('b1-pick'));
        const before = await page.evaluate(() => JSON.stringify([localStorage.getItem('mh_beat_quest_open_story_v2'), BEAT_QUEST_STORE.get().battle.run.seed]));
        await tap('[data-beat-quest-guide-quit]'); await tap('[data-beat-quest-guide-stop]'); must('「やめる」で、案内が全部消える', await gone()); await tap(REST); must('やめた後は、どこでも押せる', (await pressed(REST)) === 'true');
        must('やめても、物語と戦いはそのまま', before === await page.evaluate(() => JSON.stringify([localStorage.getItem('mh_beat_quest_open_story_v2'), BEAT_QUEST_STORE.get().battle.run.seed]))); must('やめた事が残る', await page.evaluate(() => JSON.parse(localStorage.getItem('mh_beat_quest_open_guide_v1')).stop === true));
        await page.evaluate(() => beatQuestGuideRestart()); await make('usual'); await page.evaluate(() => { beatQuestTutorialCache.seen.length = 0; window.dispatchEvent(new Event('mh-beat-quest-guide')); }); must('また見ると、案内が出る', await page.waitForSelector('[data-beat-quest-coach]', { timeout: 5000 }).then(() => true, () => false));
      }
      if (args.includes('--video')) { // 動く見本: 第1話の始めの段と、槍を装備する段を、読める速さで押していく(お話と演奏は通らない)
        const cuts = [], mark = () => (Date.now() - videoAt) / 1000, slow = async (id, sel, ms = 1700) => { await coach(id); await page.waitForTimeout(ms); await tap(sel); };
        await start('flow', []); let from = mark();
        await slow('b1-pick', TECH); await slow('b1-dmg', '[data-beat-quest-coach-next]', 2600); await coach('b1-go'); await page.waitForTimeout(1800); cuts.push([from, mark()]);
        await start('idle', ['b1-pick', 'b1-dmg', 'b1-go', 'ex-gauge', 'kill-able']); from = mark();
        await slow('b2-idle', '[data-beat-quest-idle-pick]'); await slow('b2-num', '[data-beat-quest-coach-next]', 2200); await slow('b2-guard', '[data-beat-quest-guard-pick]'); await coach('b2-go'); await page.waitForTimeout(1800); cuts.push([from, mark()]);
        await page.evaluate(async () => { await BEAT_QUEST_STORE.update((s) => { const b = s.battle; return { battle: { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, step: 1, settled: 1, drop: [], dropTaken: '' } } }; }); beatQuestRunGo(); });
        for (let i = 0; i < 120 && !(await page.locator('[data-beat-quest-gift-wear]').count()); i++) { await shut(); await page.mouse.click(195, 600); await page.waitForTimeout(200); }
        from = mark(); await slow('b3-wear', '[data-beat-quest-gift-wear]', 2000); await page.waitForTimeout(1800); await tap('[data-beat-quest-gift-go]'); await page.waitForTimeout(700);
        await page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle, at = b.queue.findIndex((q) => q.who === 'ally'); return at > 0 ? { battle: { ...b, queue: [...b.queue.slice(at), ...b.queue.slice(0, at)] } } : null; }));
        await slow('b3-arm', '.bqv-tech[data-tech-from="arm"]'); await coach('b3-go'); await page.waitForTimeout(1800); cuts.push([from, mark()]);
        fs.writeFileSync(path.join(OUT, 'cuts.json'), JSON.stringify(cuts));
      }
      console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exitCode = bad ? 1 : 0; SIZES.length = 0;
    }
    for (const [W, H, ROT] of SIZES) {
      await page.setViewportSize({ width: W, height: H });
      await page.evaluate(([w, h]) => { let s = document.getElementById('shot-notch'); if (!s) { s = document.createElement('style'); s.id = 'shot-notch'; document.head.appendChild(s); } s.textContent = w < h ? (h > 700 ? 'html{--mh-safe-top:47px;--mh-safe-bottom:34px}' : '') : (w > 700 ? 'html{--mh-safe-left:47px;--mh-safe-right:47px;--mh-safe-bottom:21px}' : ''); window.dispatchEvent(new Event('resize')); }, [W, H]);
      if (ROT) { await page.locator('[data-rhythm-orientation-toggle]').first().click({ timeout: 5000 }); await page.waitForTimeout(1000); }
      for (const sc of ONLY) {
        const map = sc.startsWith('map') ? Number(sc[3]) : 0;
        if (map) { // 話を終えた所から地図を開いた形(お話と結果の画面は通らない)
          await page.evaluate(async ([no, rec]) => {
            localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: no > 2 ? [1, 2] : [1], cleared: no > 2 ? [1, 2] : [1] }));
            beatQuestTutorialCache = window.__tut; window.__tut.seen.splice(0, 99, ...BEAT_QUEST_TUTORIAL_STEPS.map((x) => x.id).filter((x) => x !== 'train' && !x.startsWith('next') && !(rec && x === 'map-rec')), 'hub-open');
            await BEAT_QUEST_STORE.update(() => ({ battle: null })); window.dispatchEvent(new Event('mh-beat-quest-story')); window.dispatchEvent(new Event('mh-beat-quest-guide'));
          }, [map, sc.endsWith('rec')]);
          await page.waitForTimeout(2500); if (sc.endsWith('train')) { await page.evaluate(() => document.querySelector('[data-beat-quest-map] .mh-screen-head button')?.click()); await page.waitForTimeout(1200); } for (let i = 0; i < 20 && !(await page.locator('[data-beat-quest-map]').count()); i++) { await page.evaluate((train) => { if (train) { BEAT_QUEST_MAP_AT.v = 'train'; BEAT_QUEST_ROAD_SEEN.cleared = [1, 2]; window.__tut.seen.push('next3-spot', 'next3-go'); } /* 第3話へ一度出発して負けた人 */ const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^分かった$/.test(x.innerText.trim())); (b || document.querySelector('[data-beat-quest-story-open]') || document.querySelector('[data-rhythm-hub-story]'))?.click(); }, sc.endsWith('train')); await page.waitForSelector('[data-beat-quest-map]', { timeout: 2500 }).catch(() => {}); }
          await page.waitForSelector('[data-beat-quest-map]', { timeout: 8000 }); await page.waitForTimeout(1200);
        } else await make(sc);
        if (!map) await page.waitForSelector('[data-beat-quest-battle] .bqv-tech', { timeout: 15000 }); await page.waitForTimeout(1100);
        const tap = async (s) => { await page.locator(s).first().click({ timeout: 4000 }).catch((e) => errors.push(`${sc} ${s} ${String(e).slice(0, 80)}`)); };
        if (sc === 'dmg' || sc === 'go') await tap('[data-beat-quest-techs] .bqv-tech:not(.rest)');
        if (sc === 'go') { await page.waitForSelector('[data-beat-quest-coach-next]', { timeout: 4000 }).catch(() => {}); await tap('[data-beat-quest-coach-next]'); }
        if (sc === 'rest') await tap('[data-beat-quest-rest-pick]');
        if (sc === 'u-idle' || sc === 'guard') await tap('[data-beat-quest-idle-pick]');
        if (sc === 'map2go') await tap('[data-beat-quest-story-ep="2"]');
        const note = sc.startsWith('note-');
        if (sc.startsWith('gate') || note) await page.evaluate((id) => { beatQuestRhythmPlayed = id.startsWith('gate'); BEAT_QUEST_PLAY_GATE.cur = { step: BEAT_QUEST_NOTE_STEPS.find((x) => x.id === id) || BEAT_QUEST_PLAY_GATE_STEPS.find((x) => id === 'gate-guard' && x.id === 'play-guard') || BEAT_QUEST_PLAY_GATE_STEPS[0], quest: { ep: 1 }, resolve: () => {} }; const d = document.createElement('div'); d.id = 'gate-shot'; document.body.append(d); window.__gate = ReactDOM.createRoot(d); window.__gate.render(React.createElement(BeatQuestPlayGateView)); }, sc);
        if (note) { await page.waitForSelector('[data-bq-note-demo]'); for (const [i, at] of [0.3, 0.42, 0.5, 0.58, 0.7, 0.82].entries()) { await page.evaluate((k) => { document.querySelectorAll('.bqnd *').forEach((e) => e.getAnimations().forEach((a) => { a.pause(); a.currentTime = k * a.effect.getTiming().duration; })); }, at); await page.locator('.mhbq-gate-box').screenshot({ path: path.join(OUT, `${sc}-${W}x${H}${ROT ? 'r' : ''}-k${i}.png`) }); } }
        if (sc === 'gift') await page.evaluate(() => { window.__tut.seen = window.__tut.seen.filter((x) => x !== 'b3-wear'); void beatQuestGiftWear(1); });
        if (sc === 'exp') { await page.evaluate(async () => { window.__tut.seen.splice(0, 99, ...window.__tut.seen.filter((x) => x !== 'ep1-exp')); await BEAT_QUEST_STORE.update((s) => { const b = s.battle; return { battle: { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, step: 2, ended: true, settled: 3, firstClear: false, exp: 60, gained: 60, drop: [], dropTaken: '' } }, last: { exp: 60 } }; }); }); await page.waitForTimeout(1500); }
        if (sc === 'quit') await tap('[data-beat-quest-guide-quit]');
        await page.waitForTimeout(1000);
        await page.screenshot({ path: path.join(OUT, `${sc}-${W}x${H}${ROT ? 'r' : ''}.png`) });
        const m = await page.evaluate(() => { const q = (s) => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 10) / 10); }; const f = document.querySelector('.bqv-options'); return { 案内: document.querySelector('[data-beat-quest-coach]')?.getAttribute('data-beat-quest-coach') || '', 輪: q('.mhbq-coach-ring'), 吹き出し: q('.mhbq-coach-bubble'), 矢印: q('.mhbq-coach-arrow'), 予測: [...document.querySelectorAll('.bqp-pred b,[data-beat-quest-aim]')].map((e) => e.textContent).join(' / '), ボタン: [...(f ? f.children : [])].map((e) => { const r = e.getBoundingClientRect(); return `${e.innerText.replace(/\s+/g, ' ')} ${Math.round(r.width)}×${Math.round(r.height)}@${Math.round(r.top)}${(() => { const sp = e.querySelector('span') || e, a = sp.getBoundingClientRect(); return sp.scrollWidth > sp.clientWidth + 1 || a.top < r.top || a.bottom > r.bottom; })() ? '【はみ出し】' : ''}`; }) }; });
        console.log(`${sc} ${W}x${H}${ROT ? 'r' : ''} ${JSON.stringify(m)}`);
        if (sc.startsWith('gate') || note) await page.evaluate(() => { window.__gate.unmount(); document.getElementById('gate-shot').remove(); }); if (sc === 'gift') await page.evaluate(() => document.querySelector('[data-beat-quest-gift-wear]')?.click()).then(() => page.waitForTimeout(900)).then(() => page.evaluate(() => document.querySelector('[data-beat-quest-gift-go]')?.click()));
        if (args.includes('--keep')) console.log(await page.evaluate(() => { const id = document.querySelector('[data-beat-quest-coach]')?.dataset.beatQuestCoach, st = BEAT_QUEST_TUTORIAL_STEPS.find((x) => x.id === id); if (!st) return ''; const r = beatQuestTutorialTarget(st.sel, st.id, st.tap, true), q = document.querySelector('.mhbq-coach-bubble'); return JSON.stringify({ at: [r.left, r.top, r.width, r.height].map(Math.round), head: r.head, turned: r.turned, box: [q.offsetWidth, q.offsetHeight], keep: r.keep.map((k) => [k.l, k.t, k.r, k.b, k.w].join(' ')) }); }));
      }
    }
  } catch (e) { if (page0) await page0.screenshot({ path: path.join(OUT, 'error.png') }).catch(() => {}); throw e; } finally { await browser.close(); server.close(); }
  console.log(errors.length ? `エラー:\n${errors.join('\n')}` : 'エラーなし');
})().catch((e) => { console.error(e); process.exit(1); });
