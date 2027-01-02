// ビートクエストの戦いを、本物の画面・本物の演奏で動かす検査の土台(beat-quest-play-return-check.js・beat-quest-orb-check.js・beat-quest-audio-fail-check.js が使う)。
//   入口から地図まで進み、--size 390x844・--cpu 4・--shots <フォルダ>・--base <本番のアドレス> を読む。保存データは見るブラウザの中だけ。ゲームの外への通信は止める
'use strict';
const { passTitle } = require('../../boot/pass-boot'), { eventStorySeed } = require('../../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..'), farm = fs.readFileSync(path.join(__dirname, '..', 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; }, [W, H] = argOf('--size', '390x844').split('x').map(Number), SHOTS = argOf('--shots', ''), CPU = Number(argOf('--cpu', 1)), BASE = argOf('--base', '');
const ATK = '[data-beat-quest-attack]:not([disabled])', DEF = '[data-beat-quest-guard]';
// main … 検査の中身。渡す物は下の main({ … }) の並び
module.exports = async (main) => {
  let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const ext = path.extname(f).toLowerCase(); res.writeHead(200, { 'Content-Type': TYPE[ext] || 'application/octet-stream' }); if (ext !== '.js') { fs.createReadStream(f).pipe(res); return; }
    res.end(fs.readFileSync(f));
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const browser = process.argv.includes('--webkit') ? await require('playwright').webkit.launch({}) /* iPhone と同じ種類のブラウザ。入れてある機械だけ(PLAYWRIGHT_BROWSERS_PATH) */ : await require('playwright').chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, ...(BASE ? { proxy: { server: process.env.HTTPS_PROXY } } : {}), args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
    await page.route((u) => u.hostname !== (BASE ? new URL(BASE).hostname : 'localhost') && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
    await page.addInitScript(() => { const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: all, cleared: all.slice(0, 9) })); if (!localStorage.getItem('mh_quick_clears_Normal')) localStorage.setItem('mh_quick_clears_Normal', '20'); }); await page.addInitScript(eventStorySeed()); await page.addInitScript(() => { window.__mhTestHooks = window.__mhTestHooks || {}; window.__mhBeatQuestSkipOpening = true; /* 題の画面(つづきから)は beat-quest-title-sound-check.js・beat-quest-opening-check.js が見る。ここで閉じないと、地図や戦いの上に残る */ });
    // 画面の中の呼び出しが返らずに落ちた時、どれだったかを一緒に書き出す
    const ev = (f, a) => { const t = Date.now(); return page.evaluate(f, a).catch((e) => { throw new Error(`${String((e && e.message) || e).slice(0, 160)}(${Date.now() - t}ms の呼び出し: ${String(f).replace(/\s+/g, ' ').slice(0, 200)})`); }); };
    const wait = (s, ms = 20000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(200); } };
    await page.addInitScript(require('../../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(BASE || `http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll(); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); await click('[data-rhythm-hub-story]'); await wait('[data-beat-quest-map]'); await closeAll();
    // 全部きれいに叩く手(曲の時計を読んで指を置く。beat-quest-turn-shots.js と同じ手)
    const TS = fs.readFileSync(path.join(__dirname, '..', 'beat-quest-turn-shots.js'), 'utf8'), a0 = TS.indexOf('const HANDS = ([from, notesIn]) => {');
    const HANDS = new Function(TS.slice(a0, TS.indexOf('\n};', a0) + 3).replace('    requestAnimationFrame(step);\n  };', '    if (area.isConnected) requestAnimationFrame(step);\n  };').replace(/^([^\n]*\n)[\s\S]*?const notes = /, "$1  const songNow = () => { const h = window.__mhTestHooks, m = h && h.rhythmSongMs ? h.rhythmSongMs() : null; return m == null ? -1e9 : m; };\n  const notes = ") + ';return HANDS')();
    // slow(12) … 途中から12倍遅くする / slow(0) … --cpu の速さへ戻す
    const cdp = await page.context().newCDPSession(page), slow = (rate) => cdp.send('Emulation.setCPUThrottlingRate', { rate: rate || CPU }); if (CPU > 1) await slow(0);
    const has = (s) => ev((x) => !!document.querySelector(x)?.getClientRects().length, s);
    const coach = () => ev(() => { for (const s of ['[data-beat-quest-coach-next]', '[data-beat-quest-play-gate-next]', '[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]', '[data-beat-quest-result-next]']) document.querySelector(s)?.click(); });
    // 1手を、画面のボタンから本物の演奏で行う。叩かない(成績はここでは見ない)
    const begin = async (sel, what) => { for (let i = 0; i < 100 && !(await has(sel)); i++) { await coach(); await page.waitForTimeout(150); } await ev(() => { if (window.__mhSeen) window.__mhSeen.length = 0; }); await click(sel); await wait('[data-rhythm-play-area]', 60000).catch(() => { throw new Error(`${what}: 演奏が始まらない`); }); };
    // 敵の体力をとても多くしておく。フルコンボや EX の一撃で倒し切ると、戦いが終わって次の番の検査へ進めない(運しだいで赤になっていた)
    const tough = () => ev(() => BEAT_QUEST_STORE.update((s) => (s.battle ? { battle: { ...s.battle, foe: { ...s.battle.foe, hp: 999999, hpMax: 999999 } } } : null)));
    const fresh = async (no = 5) => { await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await ev((n) => beatQuestStoryBegin(n, 2), no); for (let i = 0; i < 200 && !(await has('[data-beat-quest-battle]')); i++) { await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await page.waitForTimeout(150); } await page.waitForFunction(() => !document.querySelector('[data-beat-quest-cut]'), null, { timeout: 30000 }); /* 切り替えの演出(39-beat-quest-cut.jsx)が上に載っている間に押すと、演出を飛ばすだけで演奏が始まらない */ await tough(); };
    // 味方の番・敵の番になるまで、演奏なしで進める
    const until = async (who) => { for (let i = 0; i < 12; i++) { if (await ev((w) => beatQuestTurnNow(BEAT_QUEST_STORE.get().battle).who === w, who)) return; await ev(async () => { const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); if (now.who === 'ally') await beatQuestTurnRest(); else await beatQuestTurnDone({ judgments: { MARVELOUS: 40 }, fullCombo: true, cleared: true, precise: 40 }, { turn: true, techId: null }); }); await page.waitForTimeout(300); } };
    const gauge = () => ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, x: 100 })) } })));
    const shot = async (name) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, `${name}-${W}x${H}.jpg`), type: 'jpeg', quality: 86 }); };
    const notes = () => page.waitForFunction(() => window.__mhTestHooks.rhythmSongMs && window.__mhTestHooks.rhythmSongMs() !== null, null, { timeout: 30000 }).then(() => ev(() => JSON.parse(JSON.stringify(window.__mhTestHooks.rhythmNotes())))); // 曲が動き出すのを待って、譜面を読む
    await main({ page, must, ev, wait, click, has, coach, begin, fresh, tough, until, gauge, notes, shot, slow, HANDS, ATK, DEF, argOf, W, H, SHOTS });
  } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 500)); } finally { await browser.close(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
};
