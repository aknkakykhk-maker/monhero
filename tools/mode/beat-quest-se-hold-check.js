#!/usr/bin/env node
// ビートクエストの戦いの音の先読みと手放し(2026-12-25 描画のメモリの増え)。本物の画面で戦いを進めて見る
//   1. 技の場面で鳴った音は、全部先に読んである(先読みを減らして、当たりの音が遅れるのを防ぐ) 2. 鳴らさない音(足音・観客・決着など)を先読みしない 3. 戦いを閉じたら、戦いの音を手放す(ボスの登場の音と、UI などほかの音は残す)
//   4. 手放した直後に次の戦いへ入っても、最初の技の音が遅れない・抜けない 5. 連戦(クエストバトル)の間は手放さない
//   6. 舞台の用意が間に合わず、前の場面へ切り替わった時の音も、先に読んである(遅い端末。ここだけ、わざと間に合わなくして見る)
//   --play … 本物の演奏を通して見る: 演奏の間はほかの技の音を手放している・戻った後の技、オート、EX、合体技が遅れず抜けずに鳴る
//   node tools/mode/beat-quest-se-hold-check.js [--ep 8] [--week 1] [--turns 12] [--play]   --week … 話の代わりに、今週のボス / --root … ほかの版の置き場(monster-hero の親)
// 保存データは見るブラウザの中だけ。通信は全部止める。公開の印は、配る JS の中だけ外す(ファイルは書き換えない)
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, EP = Number(argOf('--ep', 8)), TURNS = Number(argOf('--turns', 12)), ROOT = path.resolve(argOf('--root', path.join(__dirname, '..', '..')));
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TONE = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'tone', 'build', 'Tone.js')); // 効果音の再生器。本番は外の網から読むので、手元の同じ物を返す
(async () => {
  let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' }[path.extname(f).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); if (path.extname(f) !== '.js') { fs.createReadStream(f).pipe(res); return; }
    res.end(fs.readFileSync(f, 'utf8').replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;').replace('const BEAT_QUEST_TRIAL = true;', 'const BEAT_QUEST_TRIAL = false;')); // 体験版の形(2026-12-25 #10822)は今週のボスの入口を閉じるので、全部入りの形で測る
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: TONE }) : r.abort())); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(() => { const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; localStorage.setItem('mh_beat_quest_story_v2', JSON.stringify({ v: 1, started: all, cleared: all.slice(0, 9) })); }); // 話の頭のお話を飛ばせるように
    await page.addInitScript(eventStorySeed());
    const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 20000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(250); } };
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll(); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-quest]'); await wait('[data-beat-quest]'); await closeAll();
    await ev(() => { const L = window.__se = { pre: new Set(), play: [], got: [] }, watch = (s, p) => { const t = performance.now(); Promise.resolve(p).then((x) => L.got.push([s, Math.round(performance.now() - t), !!x])); return p; }, p = Audio_.preloadSE; Audio_.preloadSE = (s) => { L.pre.add(s); return p(s); };
      for (const k of ['fgPlaySeFile', 'playSeFileAt', 'playSeFile']) { const o = Audio_[k]; if (typeof o === 'function') Audio_[k] = (s, ...a) => { if (/\/se-(bq|mb|bt2)-/.test(s) || L.all) { L.play.push(s); return watch(s, o(s, ...a)); } return o(s, ...a); }; }
      const h = SuccessSound.seFileHandle; SuccessSound.seFileHandle = (s, ...a) => { L.play.push(s); return watch(s, h(s, ...a)); }; });
    await ev(([n, w]) => { if (w) beatQuestTurnBegin(2, 1); else beatQuestStoryBegin(n, 2, true); }, [EP, args.includes('--week')]); await wait('[data-beat-quest-battle]'); await page.waitForTimeout(2500);
    const settle = async () => { for (let i = 0; i < 40 && await page.$('[data-bq-scene-wait]'); i++) await page.waitForTimeout(300); };
    // 1番進める。技は順番に替える
    const turn = (k) => ev(async (n) => { const b = BEAT_QUEST_STORE.get().battle; if (!b || b.over) return 'over'; const now = beatQuestTurnNow(b); let techId = null; if (now.who === 'ally') { const m = b.members[now.i], L = m.techs.map((id) => beatQuestTechById(m.sp, id, m)).filter((t) => t && beatQuestTechCost(t) <= m.guts); techId = L.length ? L[n % L.length].id : null; if (!techId) { await beatQuestTurnRest(); return 'rest'; } } await beatQuestTurnDone({ judgments: { MARVELOUS: n % 3 ? 24 : 40, GREAT: 6, MISS: n % 3 ? 10 : 0 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId }); return 'ok'; }, k);
    const heldNow = () => ev(() => { const x = Audio_.diagnose(); return { n: x.seBufferCount, mb: x.seBufferMB }; });
    const play = async (max, seen = () => {}) => { let n = 0; for (let i = 0; i < 90 && n < max; i++) { await settle(); const r = await turn(n); if (r === 'over') break; if (r === 'ok') n++; await page.waitForTimeout(500); seen(await heldNow()); } await settle(); return n; };
    // 鳴らすと決めてから鳴り始めるまで(初めて会うボスの登場だけは、戦いを開いた瞬間に鳴るので、読む間だけ遅れる。前からの作りなので数えない)。音が抜けた(読み終わりが遅くて鳴らさなかった)物も数える
    const lag = async (name) => { await page.waitForTimeout(1500); const L = await ev(() => window.__se.got.splice(0)), slow = L.filter((x) => x[1] > 120 && !/bq-(boss-rise|boss-slam|k-quake)/.test(x[0])), none = L.filter((x) => !x[2]); must(L.length > 0 && !slow.length && !none.length, `${name}: ${L.length}本が遅れず抜けずに鳴る(いちばん遅い ${Math.max(0, ...L.map((x) => x[1]))}ms)${[...slow, ...none].slice(0, 4).map((x) => ` ${x[0]} ${x[1]}ms`).join('')}`); };
    if (args.includes('--play')) { // クエストバトルで、技のボタンから本物の演奏へ入る。敵は倒れないようにしておく
      const fresh = () => ev(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; return { battle: { ...b, foe: { ...b.foe, hp: 99999, hpMax: 99999 }, members: b.members.map((m) => ({ ...m, hp: m.hpMax, guts: BEAT_QUEST_GUTS_MAX, x: BEAT_QUEST_EX_RULE.max })) } }; }));
      await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(300); must(await ev(() => beatQuestLapBegin(5, 2)), 'クエストバトルを始める'); await wait('[data-beat-quest-battle]'); await fresh(); await page.waitForTimeout(2500);
      const song = async () => { await settle(); await page.waitForTimeout(700); const a = await heldNow(); await ev(() => { window.__se.got.length = 0; }); for (let i = 0; i < 30 && !await page.$('[data-rhythm-play-area]'); i++) { await ev(() => { const q = (x) => [...document.querySelectorAll(x)].find((e) => !e.disabled && e.getClientRects().length), e = q('[data-beat-quest-attack]') || q('[data-beat-quest-guard]') || q('[data-beat-quest-techs] button'); if (e) e.click(); }); await page.waitForTimeout(200); }
        for (let i = 0; i < 10; i++) { await click('[data-beat-quest-play-gate-next]'); await page.waitForTimeout(150); } const z = await heldNow(); await page.waitForSelector('[data-rhythm-play-area]', { state: 'detached', timeout: 40000 }); await wait('[data-beat-quest-battle]'); return [a, z]; };
      const least = []; for (const [name, go] of [['演奏から戻った技', null], ['演奏の後のオート', () => beatQuestAutoDo('')], ['演奏の後のEX', () => beatQuestExUse([beatQuestExReady(BEAT_QUEST_STORE.get().battle)[0]])], ['演奏の後の合体技', () => beatQuestExUse(beatQuestExReady(BEAT_QUEST_STORE.get().battle).slice(0, 3))]]) {
        await fresh(); const [a, z] = await song(); least.push([a, z]); await page.waitForTimeout(300); await settle(); await lag(go ? `${name}の前の技` : name); if (!go) continue;
        await fresh(); for (let i = 0; i < 6 && await ev(() => beatQuestTurnNow(BEAT_QUEST_STORE.get().battle).who === 'foe'); i++) { await turn(i); await page.waitForTimeout(400); await settle(); } await fresh(); await ev(() => { window.__se.got.length = 0; }); const n0 = await ev(() => BEAT_QUEST_STORE.get().battle.log.length), r = await ev(go); await page.waitForTimeout(500); await settle(); await page.waitForTimeout(600); must((r === true || (r && r.ok)) && await ev(() => BEAT_QUEST_STORE.get().battle.log.length) > n0, `${name}を出せる`); await lag(name); }
      must(least.every(([a, z]) => a.n > 20 && z.n < a.n / 2 && z.n > 3), `演奏の間は、この番の技の音だけ持つ(${least.map(([a, z]) => `${a.n}→${z.n}本 ${a.mb}→${z.mb}MB`).join(' / ')})`); return;
    }
    let held = { n: 0, mb: 0 }; const keep = (d) => { if (d.n > held.n) held = d; }, shown = await play(1, keep); await lag('最初の戦いの最初の技');
    const rest = await play(TURNS - 1, keep);
    const S = await ev(() => ({ pre: [...window.__se.pre], play: [...new Set(window.__se.play)] })), late = S.play.filter((x) => !S.pre.includes(x)), waste = S.pre.filter((x) => /crowd|step-mochi|fight-hit|ko-stamp|golem-fall|guard-set/.test(x));
    const miss = late;
    must(shown + rest >= 4 && S.play.length > 8, `場面を${shown + rest}回出し、${S.play.length}種の音が鳴った(先読み ${S.pre.length}本)`); must(!miss.length, `鳴った音は全部先に読んである ${miss.join(' ')}`); must(!waste.length, `鳴らさない音を先読みしない ${waste.join(' ')}`);
    must(held.n > 0, `戦いの間は持っている(多い時 ${held.n}本 ${held.mb}MB)`);
    const drop = async () => { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(300); return heldNow(); };
    const other = await ev(() => { Audio_.preloadSE('audio/se-ui-tap.mp3'); return new Promise((ok) => setTimeout(() => ok(Audio_.diagnose().seBufferCount), 600)); }); await drop();
    const left = await ev(() => MEM_HELD.list ? { n: Audio_.diagnose().seBufferCount, mb: Audio_.diagnose().seBufferMB } : null); must(left.n >= 1 && left.n <= 8 && left.mb <= 2, `戦いを閉じたら戦いの音だけ手放す(${other}本 → ${left.n}本 ${left.mb}MB)`);
    // 手放した直後に、休まず次の戦いへ
    await ev(() => { window.__se.got.length = 0; beatQuestStoryBegin(8, 2, true); }); await wait('[data-beat-quest-battle]'); await play(1); await lag('手放した直後の戦いの最初の技'); await drop();
    // 遠征の結果の画面: 閉じる前から手放している
    await ev(() => { beatQuestStoryBegin(8, 2, true); }); await wait('[data-beat-quest-battle]'); await play(1); const full = await heldNow(); await ev(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; return { battle: { ...b, over: 'win', log: [], run: { ...b.run, step: b.run.foes.length - 1, ended: true, drop: [], got: ['plain_sword'] } }, last: { won: true, dealt: 100, exp: 10 } }; }));
    await wait('[data-beat-quest-run-result]'); await page.waitForTimeout(600); const res = await heldNow(); must(full.n > 20 && res.n <= 10 && res.mb <= 2, `結果の画面では手放している(${full.n}本 → ${res.n}本 ${res.mb}MB)`); await drop();
    // 連戦: 勝った後の結果と、次の1戦の頭でも持ったまま
    if (await ev(() => beatQuestLapBegin(5, 2))) { await wait('[data-beat-quest-battle]'); await play(1); const a = await heldNow(); await ev(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; b.foe = { ...b.foe, hp: 1 }; return { battle: { ...b } }; }));
      for (let i = 0; i < 12; i++) { if (await play(1) === 0) break; } await page.waitForTimeout(800); const z = await heldNow(), over = await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return !!(b && b.over); }); must(over && z.n >= a.n, `連戦の1戦が終わっても持ったまま(${a.n}本 → ${z.n}本)`);
      await ev(() => { window.__se.got.length = 0; beatQuestLapGo(); }); await page.waitForTimeout(300); if (await ev(() => { const b = BEAT_QUEST_STORE.get().battle; return !!b && !b.over; })) { await play(1); await lag('連戦の次の戦いの最初の技'); } else console.log('  (連戦は1戦で終わった)'); } else must(false, '連戦を始められない');
    // 舞台が間に合わない時: 用意が終わらない形にして、待つ上限(2.6秒)で前の場面へ切り替わらせる
    await drop(); await ev(() => { beatQuestStoryBegin(8, 2, true); const B = BEAT_QUEST_BOUT, st = B.state, go = BEAT_QUEST_FX_STAGE.start, bs = B.start; window.__se.pre.clear(); window.__se.play.length = window.__se.got.length = 0; window.__se.all = true; /* 溜めの音(名前の頭がまちまち)も数える */ window.__late = { n: 0, back: () => { B.state = st; B.start = bs; BEAT_QUEST_FX_STAGE.start = go; } }; beatQuestFxSeLoad(BEAT_QUEST_STORE.get().battle); B.warm(BEAT_QUEST_STORE.get().battle);
      B.state = (b) => (st(b) === 'ready' ? 'wait' : st(b)); B.start = () => null; BEAT_QUEST_FX_STAGE.start = (o) => { const r = go(o); if (r) window.__late.n++; return r; }; });
    await wait('[data-beat-quest-battle]'); await play(3); const F = await ev(() => { const L = window.__se; window.__late.back(); return { n: window.__late.n, late: [...new Set(L.play)].filter((x) => !L.pre.has(x)) }; }); must(F.n >= 2 && !F.late.length, `舞台が間に合わず前の場面へ切り替わった${F.n}回も、鳴った音は全部先に読んである ${F.late.join(' ')}`); await lag('前の場面へ切り替わった技');
    await drop(); const tame = await ev(() => ({ n: Audio_.diagnose().seBufferCount, mb: Audio_.diagnose().seBufferMB })); must(tame.n <= 8 && tame.mb <= 2, `切り替わった場面の溜めの音も、戦いを閉じたら手放す(${tame.n}本 ${tame.mb}MB)`);
  } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 400)); } finally { await browser.close(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();
