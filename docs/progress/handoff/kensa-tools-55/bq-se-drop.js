// bq-se-drop.js: 当たりの音が「間に合わない」と捨てられた数を、CPU の遅さごとに数える。写しの tools/mode/ に置いて回す。--cpus 1,6 --turns 10
// ビートクエストの戦いで、攻撃と防御の音が本当に聞こえること(2026-12-27 社長 r1226-220「攻撃とか防御時ってSEないんだっけ？」)
//   前は、音は呼ばれているのに出口(効果音の口)が0で、1つも聞こえなかった。呼んだ数ではなく、出口を流れた波の大きさで見る
//   1. ビートクエストの画面では出口が音量の設定どおりに開き、モード選びでは0のまま / 裏の周回のバトルの音は、開いた出口からも漏れない
//   2. 味方の攻撃と敵の攻撃(防御)の場面で、波が流れる
//   3. 音の返事が遅い時(控えなし・1本3秒): 最初の攻撃と防御でも波が流れ、遅れて来た当たりの音は後から鳴らさない
//   4. お話を読んでいる間に、1戦目の当たりの音を取り寄せ始める
//   5. 画面を回る: 入口・地図・装備・お話・戦いでは開き、演奏の間は0(叩いた音・曲とぶつけない)、演奏から戻ると開き、モード選びへ出ると0、HOME へ戻ると元の大きさ
//   node tools/mode/beat-quest-se-audible-check.js [--root <別の版の場所>]
// 保存データは見るブラウザの中だけ。ゲームの外への通信は止める
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; }, ROOT = path.resolve(argOf('--root', path.join(__dirname, '..', '..')));
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TONE = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'tone', 'build', 'Tone.js')); // 効果音の再生器。本番は外の網から読むので、手元の同じ物を返す
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const LOUD = 0.004, HIT = /\/se-bq-h-/; // LOUD … 効果音の音量60で、当たりの音はこの何倍も出る。無音は 0
let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
const open = async (browser, slowMs, seedStory) => {
  const asked = []; let slow = 0; // 遅くするのは、地図へ入る直前から(起動を待たせない)
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const go = () => { res.writeHead(200, { 'Content-Type': TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); };
    if (/\/audio\/se-/.test(u)) { asked.push(u); if (slow) { setTimeout(go, slow); return; } } go();
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
  await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: TONE, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
  await page.addInitScript((s) => { localStorage.setItem('mh_beat_quest_story_v2', JSON.stringify(s)); localStorage.setItem('mh_se_volume', '60'); }, seedStory); await page.addInitScript(eventStorySeed());
  const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 20000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
  const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(250); } };
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
  await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll();
  const gate = () => ev(() => { const o = Audio_.novelOutLevels(); return { bus: o.node.se, ui: Audio_.uiSeVolume() }; });
  await page.waitForTimeout(300); const modeGate = await gate();
  await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); slow = slowMs; await click('[data-rhythm-hub-story]'); await wait('[data-beat-quest-map]'); await closeAll(); await page.waitForTimeout(600);
  // 出口を流れた波の山を、ずっと控える
  await ev(() => { const L = window.__out = { peak: 0, late: [] }; Audio_.nvMeter('se'); setInterval(() => { const v = Audio_.nvMeter('se'); if (Number.isFinite(v)) L.peak = Math.max(L.peak, v); }, 12);
    const o = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (s, ...a) => { const t = performance.now(), r = o(s, ...a); Promise.resolve(r).then((h) => { const ms = Math.round(performance.now() - t); if (h && ms > 250 && /\/se-bq-[hgk]-/.test(s)) L.late.push(`${s} ${ms}ms`); }); return r; }; });
  // 1手進めて、その場面で流れた波の山を返す
  const turn = (k) => ev(async (n) => {
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); for (let i = 0; i < 60 && document.querySelector('[data-bq-scene-wait],[data-beat-quest-scene]'); i++) await wait(100);
    const b = BEAT_QUEST_STORE.get().battle; if (!b || b.over) return null; const now = beatQuestTurnNow(b); let techId = null;
    if (now.who === 'ally') { const m = b.members[now.i], T = m.techs.map((id) => beatQuestTechById(m.sp, id, m)).filter((t) => t && beatQuestTechCost(t) <= m.guts && beatQuestTechSort(t) === 'atk'); /* 補助の技には、当たりの音が無い */ techId = T.length ? T[n % T.length].id : null; if (!techId) { await beatQuestTurnRest(); return { who: 'rest', peak: 0 }; } }
    await wait(150); window.__out.peak = 0; await beatQuestTurnDone({ judgments: { MARVELOUS: 24, GREAT: 6, MISS: 10 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId });
    let seen = false; for (let i = 0; i < 90; i++) { await wait(100); const on = !!document.querySelector('[data-beat-quest-scene]'); seen = seen || on; if (seen && !on) break; }
    return { who: now.who, peak: window.__out.peak, seen };
  }, k);
  return { page, ev, wait, gate, modeGate, turn, asked, close: async () => { await page.close(); server.close(); } };
};
const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], DONE = { v: 1, started: all, cleared: all.slice(0, 9) };
const tough = (P) => P.ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 999999, hpMax: 999999 }, members: s.battle.members.map((m) => ({ ...m, hp: 9999, hpMax: 9999 })) } })));
// 味方の攻撃と敵の攻撃が、両方出るまで
const both = async (P, name) => {
  const got = {}; for (let i = 0; i < 9 && !(got.ally && got.foe); i++) { const r = await P.turn(i); if (r && r.who !== 'rest' && !got[r.who]) got[r.who] = r; }
  for (const [k, n] of [['ally', '味方の攻撃'], ['foe', '敵の攻撃を受ける番']]) must(!!got[k] && got[k].seen && got[k].peak > LOUD, `${name}: ${n}で音が聞こえる(出口の波の山 ${got[k] ? got[k].peak.toFixed(4) : '番が来ない'})`);
};
(async () => {
  const browser = await require('playwright').chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const fast = async () => {
    const P = await open(browser, 0, DONE), g = await P.gate(); must(P.modeGate.bus < 1e-4, `モード選びでは、効果音の出口は0のまま(${P.modeGate.bus.toFixed(4)})`); must(g.ui > 0 && g.bus > 0.001, `ビートクエストの地図では、効果音の出口が開いている(${g.bus.toFixed(4)})`);
    const leak = await P.ev(async () => { const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), hear = async (f) => { await wait(700); window.__out.peak = 0; f(); await wait(500); return window.__out.peak; }; const open = await hear(() => Audio_.se.attack()); Audio_.setBackgroundSeQuiet(true); const quiet = await hear(() => { Audio_.se.attack(); Audio_.playSeFile('audio/se-bq-k-strike-1.mp3'); }); Audio_.setBackgroundSeQuiet(false); return { open, quiet }; });
    must(leak.open > LOUD && leak.quiet < 1e-4, `裏の周回が回っている印のあいだ、裏のバトルの音は出口へ出ない(印なし ${leak.open.toFixed(4)} → 印あり ${leak.quiet.toFixed(4)})`);
    await P.ev(() => beatQuestStoryBegin(5, 2, true)); await P.wait('[data-beat-quest-battle]'); await tough(P); await P.page.waitForTimeout(1500); await both(P, 'ふつうの回線'); await P.close();
  };
  const slow = async () => {
    const P = await open(browser, 3000, DONE); await P.page.waitForTimeout(2600); // 地図を見ている間(代わりの2本は、ここで届く)
    await P.ev(() => beatQuestStoryBegin(5, 2, true)); await P.wait('[data-beat-quest-battle]'); await tough(P);
    const first = await P.turn(0); must(!!first && first.seen && first.peak > LOUD, `遅い回線: 戦いを開いてすぐの1手(${first && first.who})でも音が聞こえる(出口の波の山 ${first ? first.peak.toFixed(4) : 'なし'})`);
    await both(P, '遅い回線'); const late = await P.ev(() => window.__out.late); must(!late.length, `当たりと守りの音を、遅れて鳴らさない ${late.slice(0, 3).join(' / ')}`); await P.close();
  };
  const story = async () => {
    const P = await open(browser, 0, { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] }); P.asked.length = 0;
    await P.ev(() => beatQuestStoryBegin(5, 2)); await P.wait('[data-event-story]'); await P.page.waitForTimeout(1500);
    const n = new Set(P.asked.filter((u) => HIT.test(u))).size, inBattle = await P.page.$('[data-beat-quest-battle]'); must(!inBattle && n >= 4, `お話を読んでいる間に、1戦目の当たりの音を取り寄せ始める(${n}本)`); await P.close();
  };
  const tour = async () => {
    const P = await open(browser, 0, DONE), rows = [], note = async (name, want) => { await P.page.waitForTimeout(350); const g = (await P.gate()).bus; rows.push([name, g, want === 'open' ? g > 0.001 : g < 1e-4]); };
    const back = () => P.ev(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /戻る|クエストへ|入口へ/.test(`${x.innerText} ${x.getAttribute('aria-label') || ''}`)); if (b) b.click(); return !!b; });
    const full = (await P.gate()).bus; await note('地図', 'open');
    if (await P.page.$('[data-beat-quest-map-gear]')) { await P.ev(() => document.querySelector('[data-beat-quest-map-gear]').click()); await note('装備', 'open'); await back(); await P.page.waitForTimeout(300); }
    await P.ev(() => window.mhBeatQuestPlayStory('bq_ch1_ep5_start')); await P.wait('[data-event-story]'); await note('お話', 'open');
    for (let i = 0; i < 20 && await P.page.$('[data-event-story]'); i++) { await P.ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await P.page.waitForTimeout(200); }
    await P.ev(() => beatQuestStoryBegin(5, 2, true)); await P.wait('[data-beat-quest-battle]'); await tough(P); await note('戦い', 'open');
    for (let i = 0; i < 60 && !await P.page.$('[data-rhythm-play-area]'); i++) { await P.ev(() => { document.querySelector('[data-beat-quest-coach] button')?.click(); (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'))?.click(); }); await P.page.waitForTimeout(200); }
    await note('演奏', 'shut'); for (let i = 0; i < 160 && await P.page.$('[data-rhythm-play-area]'); i++) { await P.ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()); await P.page.waitForTimeout(150); }
    await note('演奏から戻った技の場面', 'open'); await P.ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await P.wait('[data-beat-quest-map]'); await note('戦いを閉じた地図', 'open');
    await back(); await P.wait('[data-rhythm-hub]'); await note('入口', 'open'); await back(); await P.wait('[data-rhythm-mode-hub]'); await note('モード選び', 'shut');
    await back(); await P.wait('main.mh-home-scene'); await note('HOME', 'open'); const home = rows[rows.length - 1][1]; must(rows.every((r) => r[2]) && Math.abs(home - full) < 1e-4, `画面を回る: ${rows.map((r) => `${r[2] ? '' : '★'}${r[0]} ${r[1].toFixed(3)}`).join(' / ')}`); await P.close();
  };

  const drop = async (cpu) => {
    const P = await open(browser, 0, DONE); if (cpu > 1) await (await P.page.context().newCDPSession(P.page)).send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await P.ev(() => { const D = window.__d = { now: 0, on: 0, late: [], none: [], ms: [] }, o = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (src, op = {}, ...r) => { if (!op || !op.wanted || !op.now) return o(src, op, ...r); D.now++; const t = performance.now(); let asked = false; const w = op.wanted; const p = o(src, { ...op, wanted: () => { asked = true; const k = w(), ms = Math.round(performance.now() - t); if (k) { D.on++; D.ms.push(ms); } else D.late.push(src.replace(/^audio\/|\.mp3$/g, '') + ' ' + ms + 'ms'); return k; } }, ...r); Promise.resolve(p).then(() => { if (!asked) D.none.push(src); }); return p; }; });
    await P.ev(() => beatQuestStoryBegin(5, 2, true)); await P.wait('[data-beat-quest-battle]', 60000); await tough(P); await P.page.waitForTimeout(6000 * Math.min(3, Math.max(1, cpu / 3)));
    let n = 0; for (let i = 0; i < Number(argOf('--turns', '10')); i++) { const r = await P.turn(i); if (r && r.seen) n++; }
    const d = await P.ev(() => ({ ...window.__d, ms: window.__d.ms.sort((a, b) => a - b).slice(-3) })); console.log(`CPU ${cpu}分の1・場面 ${n}`, JSON.stringify(d)); must(d.on > 0, '数えられた'); await P.close();
  };
  try { for (const c of argOf('--cpus', '1,6').split(',')) await drop(Number(c)); } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 400)); } finally { await browser.close(); process.exit(bad ? 1 : 0); }
})();
