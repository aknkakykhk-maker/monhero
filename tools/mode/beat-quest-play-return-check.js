#!/usr/bin/env node
// ビートクエスト: 演奏が終わってから戦いの絵が出るまでの間に、別の画面が1コマも入らないか(2026-12-27。「記録を読み込んでいます」だけの深緑の画面が一瞬はさまっていた)。
//   node tools/mode/beat-quest-play-return-check.js [--size 390x844] [--cpu 4] [--only attack,full,guard,ex,combo,first,quit,slow] [--shots <フォルダ>] [--base <本番のアドレス>]
//   画面が描き替わるたびに、いま出ている画面を控える。攻撃・防ぐ番・EX・合体技の後と、途中でやめた時、読み込みがとても遅い時(戦いの絵が出る前に止まったままにならないか)
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; }, [W, H] = argOf('--size', '390x844').split('x').map(Number), SHOTS = argOf('--shots', ''), CPU = Number(argOf('--cpu', 1)), BASE = argOf('--base', ''), ONLY = argOf('--only', 'attack,full,guard,ex,combo,first,quit,slow').split(',');
(async () => {
  let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(f).toLowerCase(); res.writeHead(200, { 'Content-Type': TYPE[ext] || 'application/octet-stream' }); if (ext !== '.js') { fs.createReadStream(f).pipe(res); return; }
    res.end(fs.readFileSync(f));
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const browser = await require('playwright').chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, ...(BASE ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
    await page.route((u) => u.hostname !== (BASE ? new URL(BASE).hostname : 'localhost') && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
    await page.addInitScript(() => { const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; localStorage.setItem('mh_beat_quest_story_v2', JSON.stringify({ v: 1, started: all, cleared: all.slice(0, 9) })); if (!localStorage.getItem('mh_quick_clears_Normal')) localStorage.setItem('mh_quick_clears_Normal', '20'); }); await page.addInitScript(eventStorySeed()); await page.addInitScript(() => { window.__mhTestHooks = window.__mhTestHooks || {}; });
    const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 20000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(200); } };
    await page.goto(BASE || `http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll(); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-story]'); await wait('[data-beat-quest-map]'); await closeAll();
    // 全部きれいに叩く手(曲の時計を読んで指を置く。beat-quest-turn-shots.js と同じ手)
    const TS = fs.readFileSync(path.join(__dirname, 'beat-quest-turn-shots.js'), 'utf8'), a0 = TS.indexOf('const HANDS = ([from, notesIn]) => {');
    const HANDS = new Function(TS.slice(a0, TS.indexOf('\n};', a0) + 3).replace('    requestAnimationFrame(step);\n  };', '    if (area.isConnected) requestAnimationFrame(step);\n  };').replace(/^([^\n]*\n)[\s\S]*?const notes = /, "$1  const songNow = () => { const h = window.__mhTestHooks, m = h && h.rhythmSongMs ? h.rhythmSongMs() : null; return m == null ? -1e9 : m; };\n  const notes = ") + ';return HANDS')();
    // 画面が描き替わるたびに、出ている画面と時刻を控える
    await ev(() => { const L = window.__mhSeen = []; const at = () => { const q = (s) => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); };
      if (q('[data-rhythm-celebrating="1"]')) return 'お祝いの表示'; // フルコンボの大きな表示も、この演奏では出さない
      return q('[data-beat-quest-tavern-recovery]') ? '読み込み' : q('[data-beat-quest-battle]') ? '戦い' : q('[data-rhythm-play-area]') ? '演奏' : q('[data-beat-quest-reset]') ? 'はじめからの知らせ' : `ほか(${[...document.querySelectorAll('[data-mh-screen]')].map((e) => Object.keys(e.dataset).join('.')).join(' ')})`; };
      const f = (t) => { const n = at(), z = L[L.length - 1]; if (z && z.n === n) { z.b = t; z.c += 1; } else L.push({ n, a: t, b: t, c: 1 }); requestAnimationFrame(f); }; requestAnimationFrame(f); });
    if (CPU > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: CPU });
    const has = (s) => ev((x) => !!document.querySelector(x)?.getClientRects().length, s);
    const coach = () => ev(() => { for (const s of ['[data-beat-quest-coach] button', '[data-beat-quest-play-gate-next]', '[data-beat-quest-result-skip]', '[data-beat-quest-result-next]']) document.querySelector(s)?.click(); });
    // 1手を、画面のボタンから本物の演奏で行う。叩かない(成績はここでは見ない)
    const begin = async (sel, what) => { for (let i = 0; i < 100 && !(await has(sel)); i++) { await coach(); await page.waitForTimeout(150); } await ev(() => { window.__mhSeen.length = 0; }); await click(sel); await wait('[data-rhythm-play-area]', 60000).catch(() => { throw new Error(`${what}: 演奏が始まらない`); }); };
    const back = async (what) => { let seen = []; for (let i = 0; i < 900; i++) { await ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()); seen = await ev(() => window.__mhSeen); const k = seen.map((x) => x.n).lastIndexOf('演奏'); if (k >= 0 && seen.slice(k + 1).some((x) => x.n === '戦い')) break; await page.waitForTimeout(100); }
      const k = seen.map((x) => x.n).lastIndexOf('演奏'), after = seen.slice(k + 1), mid = after.slice(0, Math.max(0, after.findIndex((x) => x.n === '戦い'))); if (!after.some((x) => x.n === '戦い')) return must(false, `${what}: 戦いの絵が出ない ${JSON.stringify(seen.slice(-4))}`);
      must(!mid.length, `${what}: 演奏 → 戦い${mid.length ? ` の間に ${mid.map((x) => `${x.n} ${x.c}コマ・${Math.round(after[after.indexOf(x) + 1].a - x.a)}ms`).join(' / ')}` : ' の間に、別の画面は無い'}`); };
    const fresh = async (no = 5) => { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await ev((n) => beatQuestStoryBegin(n, 2), no); for (let i = 0; i < 200 && !(await has('[data-beat-quest-battle]')); i++) { await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await page.waitForTimeout(150); } };
    // 味方の番・敵の番になるまで、演奏なしで進める
    const until = async (who) => { for (let i = 0; i < 12; i++) { if (await ev((w) => beatQuestTurnNow(BEAT_QUEST_STORE.get().battle).who === w, who)) return; await ev(async () => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); if (now.who === 'ally') await beatQuestTurnRest(); else await beatQuestTurnDone({ judgments: { MARVELOUS: 40 }, fullCombo: true, cleared: true, precise: 40 }, { turn: true, techId: null }); }); await page.waitForTimeout(300); } };
    const gauge = () => ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, x: 100 })) } })));
    const ATK = '[data-beat-quest-attack]:not([disabled])', DEF = '[data-beat-quest-guard]';
    await fresh();
    if (ONLY.includes('attack')) { await until('ally'); await begin(ATK, '攻撃'); await back('攻撃の後'); }
    if (ONLY.includes('full')) { await fresh(); await until('ally'); await begin(ATK, '全部叩く'); await page.waitForFunction(() => window.__mhTestHooks.rhythmSongMs && window.__mhTestHooks.rhythmSongMs() !== null, null, { timeout: 30000 }); await ev(HANDS, [0, await ev(() => JSON.parse(JSON.stringify(window.__mhTestHooks.rhythmNotes())))]); await back('全部叩いた後');
      must(await ev(() => BEAT_QUEST_STORE.get().battle.log.filter((x) => x.k === 'ally').pop().full === true), '全部叩けている(フルコンボ)'); }
    if (ONLY.includes('guard')) { await until('foe'); await begin(DEF, '防ぐ番'); await back('防ぐ番の後'); }
    for (const [key, n, what] of [['ex', 1, 'EX'], ['combo', 2, '合体技']]) if (ONLY.includes(key)) { await fresh(); await until('ally'); await gauge(); for (let i = 0; i < 60 && !(await has('[data-beat-quest-ex-pick]')); i++) { await coach(); await page.waitForTimeout(150); }
      for (let k = 0; k < n; k++) { await ev((j) => document.querySelectorAll('[data-beat-quest-ex-pick]')[j].click(), k); await page.waitForTimeout(300); } await page.waitForTimeout(500);
      await ev(() => { window.__mhSeen.length = 0; }); await click('[data-beat-quest-ex-fire]'); await page.waitForTimeout(1500); for (let i = 0; i < 200 && !(await has(ATK)); i++) await page.waitForTimeout(100); // EX は演奏をはさまず、戦いの画面の中で見せる
      const seen = await ev(() => window.__mhSeen.map((x) => x.n)), shot = await ev(() => BEAT_QUEST_STORE.get().battle.log.filter((x) => x.k === 'ex').map((x) => x.list.length)); must(shot.join() === String(n) && seen.join() === '戦い', `${what}の見せ場: ${shot.join() || 0}体で撃ち、出た画面は ${seen.join(' → ')}`);
      await begin(ATK, `${what}の次の攻撃`); await back(`${what}の次の攻撃の後`); }
    // 第1話の、遊び方の案内が出る番
    if (ONLY.includes('first')) { await ev(() => { localStorage.setItem('mh_beat_quest_tutorial_v2', JSON.stringify({ v: 1, seen: [] })); }); await fresh(1); await until('ally'); await begin(ATK, '第1話の攻撃'); await back('第1話の攻撃の後'); await until('foe'); await begin(DEF, '第1話の防ぐ番'); await back('第1話の防ぐ番の後'); }
    // 途中でやめた時(一時停止 → 戻る)
    if (ONLY.includes('quit')) { await fresh(); await until('ally'); await begin(ATK, '途中でやめる'); await page.waitForTimeout(3500); await ev(() => document.querySelector('[data-rhythm-pause]')?.click()); await wait('[data-rhythm-pause-exit]'); await click('[data-rhythm-pause-exit]'); await back('途中でやめた後'); }
    // 記録の鍵をほかの窓が長く持っている時: 演奏の絵のまま止まり続けず、読み込み中の画面(戻るボタンつき)を出して、読めたら戦いへ
    if (ONLY.includes('slow')) { await fresh(); await until('ally'); await begin(ATK, '遅い読み込み'); await page.waitForTimeout(3500); await ev(() => document.querySelector('[data-rhythm-pause]')?.click()); await wait('[data-rhythm-pause-exit]'); await ev(() => new Promise((ok) => { void navigator.locks.request('beat-quest-save', () => { ok(); return new Promise((r) => setTimeout(r, 4000)); }); })); await click('[data-rhythm-pause-exit]');
      const read = await wait('[data-beat-quest-tavern-recovery]', 4000).then(() => true, () => false), end = await wait('[data-beat-quest-battle]', 12000).then(() => true, () => false); must(read && end, `読み込みが4秒かかる時: ${read ? '読み込み中の画面が出て' : '読み込み中の画面が出ない'}、${end ? '戦いへ戻る' : '戦いへ戻らない'}`); }
  } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 500)); } finally { await browser.close(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();
