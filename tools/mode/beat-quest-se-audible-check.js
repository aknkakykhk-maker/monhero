#!/usr/bin/env node
// ビートクエストの戦いで、攻撃と防御の音が本当に聞こえること(2026-12-27 社長 r1226-220「攻撃とか防御時ってSEないんだっけ？」)
//   前は、音は呼ばれているのに出口(効果音の口)が0で、1つも聞こえなかった。呼んだ数ではなく、出口を流れた波の大きさで見る
//   1. ビートクエストの画面では出口が音量の設定どおりに開き、モード選びでは0のまま / 裏の周回のバトルの音は、開いた出口からも漏れない
//   2. 味方の攻撃と敵の攻撃(防御)の場面で、波が流れる
//   3. 音の返事が遅い時(控えなし・1本3秒): 最初の攻撃と防御でも波が流れ、遅れて来た当たりの音は後から鳴らさない
//   4. お話を読んでいる間に、1戦目の当たりの音を取り寄せ始める
//   5. 画面を回る: 入口・地図・装備・お話・戦いでは開き、演奏の間は0(叩いた音・曲とぶつけない)、演奏から戻ると開き、モード選びへ出ると0、HOME へ戻ると元の大きさ
//      開いている大きさは、入口からお話・戦い・HOME まで全部同じ、目盛りの3乗(2026-12-29 社長 r1226-414「設定してなきゃ通常設定の音量のままにして」)
//   波は、音の側(AudioWorklet)ですき間なく録る。前は画面の側から 12ミリ秒ごとにのぞいていて、台が混むと短い当たりの音をのぞき損ね、鳴っているのに赤くなった(2026-12-28。64回のうち2回・本当の波は 0.14〜0.16)
//   node tools/mode/beat-quest-se-audible-check.js [--root <別の版の場所>]
// 保存データは見るブラウザの中だけ。ゲームの外への通信は止める
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; }, ROOT = path.resolve(argOf('--root', path.join(__dirname, '..', '..')));
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TONE = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'tone', 'build', 'Tone.js')); // 効果音の再生器。本番は外の網から読むので、手元の同じ物を返す
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const LOUD = 0.02, HIT = /\/se-bq-h-/; // LOUD … 波の山。効果音の音量60で、当たりの音は 0.05〜0.19 出る。無音は 0
// 効果音の口を流れる波を、すき間なく録る。口は Audio_.nvMeter('se') が測りの部品をつなぐ瞬間に見つける
const RECORD = () => {
  const con = AudioNode.prototype.connect, L = window.__out = { blk: [], from: 0, ctx: null, late: [], call: [], finding: false, ready: null };
  const src = 'registerProcessor("mh-top",class extends AudioWorkletProcessor{constructor(){super();this.m=0;this.n=0}process(i){for(const c of i[0])for(const v of c)this.m=Math.max(this.m,Math.abs(v));if(++this.n>=8){this.port.postMessage([currentTime,this.m]);this.m=0;this.n=0}return true}})';
  AudioNode.prototype.connect = function (to, ...a) {
    if (L.finding && !L.ready && to instanceof AnalyserNode) { const me = this, c = L.ctx = me.context; L.ready = c.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))).then(() => { const w = new AudioWorkletNode(c, 'mh-top'); w.port.onmessage = (e) => L.blk.push(e.data); con.call(me, w); con.call(w, c.destination); }); }
    return con.call(this, to, ...a);
  };
  L.clear = () => { L.blk.length = 0; L.call.length = 0; L.from = L.ctx.currentTime; };
  // ここまでに流れた分が全部届くのを待って、波の山を返す
  L.top = async () => { const now = L.ctx.currentTime; for (let i = 0; i < 100 && !(L.blk.length && L.blk[L.blk.length - 1][0] >= now); i++) await new Promise((ok) => setTimeout(ok, 50)); if (!L.blk.length) throw Error('波を録れていない'); return Math.max(0, ...L.blk.filter((x) => x[0] > L.from).map((x) => x[1])); };
};
let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
// 画面は1枚ずつ起こす。4枚を同時に起こすと台が詰まり、起動や画面の待ち(60秒)を超える(tools/audio/outlet-dead-launch-check.js と同じ・2026-12-29)。起動後も、遅い回線と演奏の音を測るときは他の場面が終わるのを待つ
let gate1 = Promise.resolve(); const open = (...a) => { const p = gate1.then(() => openOne(...a)); gate1 = p.catch(() => {}); return p; };
const openOne = async (browser, slowMs, seedStory) => {
  const asked = [], sent = []; let slow = 0; // 遅くするのは、地図へ入る直前から(起動を待たせない)
  const server = http.createServer((req, res) => {
    const u = decodeURIComponent(req.url.split('?')[0]), f = path.join(ROOT, u); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const go = () => { res.writeHead(200, { 'Content-Type': TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); };
    if (/\/audio\/se-/.test(u)) { asked.push(u); res.once('finish', () => sent.push(u)); if (slow) { setTimeout(go, slow); return; } } go();
  }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
  await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: TONE, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
  await page.addInitScript((s) => { localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify(s)); localStorage.setItem('mh_se_volume', '60'); }, seedStory); await page.addInitScript(eventStorySeed()); await page.addInitScript(RECORD); await page.addInitScript(() => { window.__mhBeatQuestSkipOpening = true; /* 題の画面の音は beat-quest-title-sound-check.js が見る */ });
  const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 60000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
  const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(250); } };
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
  await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]', 30000); await closeAll();
  const gate = () => ev(() => { const o = Audio_.novelOutLevels(); return { bus: o.node.se, ui: Audio_.uiSeVolume() }; });
  await page.waitForTimeout(300); const modeGate = await gate();
  await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll(); slow = slowMs; await click('[data-rhythm-hub-story]'); await wait('[data-beat-quest-map]'); await closeAll(); await page.waitForTimeout(600);
  // 出口を流れた波の山を、ずっと控える
  await ev(async () => { const L = window.__out; L.finding = true; Audio_.nvMeter('se'); L.finding = false; if (!L.ready) throw Error('効果音の口が見つからない'); await L.ready; L.clear();
    const o = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (s, ...a) => { const t = performance.now(), row = { s, ok: null }, r = o(s, ...a); L.call.push(row); Promise.resolve(r).then((h) => { row.ok = !!h; const ms = Math.round(performance.now() - t); if (h && ms > 250 && /\/se-bq-[hgk]-/.test(s)) L.late.push(`${s} ${ms}ms`); }); return r; }; });
  // 1手進めて、その場面で流れた波の山を返す。
  //   画面が場面を用意している間は data-bq-scene-wait が付く。混んだ台では用意だけで9秒を超え、まだ始まっていない場面を測って無音と読み違えた(2026-12-30)。
  //   秒の決め打ちをやめ、場面が出て終わるまで(印が消えるまで)待つ。場面が出ないまま印が消えたら、今までどおり赤
  const turn = (k) => ev(async (n) => {
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); const SCENE = '[data-beat-quest-scene]', busy = () => !!document.querySelector(`[data-bq-scene-wait],${SCENE}`), calm = async () => { for (const end = performance.now() + 60000; busy() && performance.now() < end;) await wait(100); if (busy()) throw Error('場面が60秒たっても終わらない'); };
    await calm();
    const b = BEAT_QUEST_STORE.get().battle; if (!b || b.over) return null; const now = beatQuestTurnNow(b); let techId = null;
    if (now.who === 'ally') { const m = b.members[now.i], T = m.techs.map((id) => beatQuestTechById(m.sp, id, m)).filter((t) => t && beatQuestTechCost(t) <= m.guts && beatQuestTechSort(t) === 'atk'); /* 補助の技には、当たりの音が無い */ techId = T.length ? T[n % T.length].id : null; if (!techId) { await beatQuestTurnRest(); return { who: 'rest', peak: 0 }; } }
    await wait(150); window.__out.clear(); await beatQuestTurnDone({ judgments: { MARVELOUS: 24, GREAT: 6, MISS: 10 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId });
    // 見回りの合間に出て消えた場面も数えられるように、出た瞬間を控える
    let seen = !!document.querySelector(SCENE); const eye = new MutationObserver(() => { seen = seen || !!document.querySelector(SCENE); }); eye.observe(document.documentElement, { childList: true, subtree: true });
    for (const end = performance.now() + 9000; !busy() && !seen && performance.now() < end;) await wait(50); await calm(); eye.disconnect();
    const c = window.__out.call; return { who: now.who, peak: await window.__out.top(), seen, note: `場面 ${seen ? 'あり' : 'なし'}・頼んだ音 ${c.length}・鳴らせなかった音 ${c.filter((x) => !x.ok).length}` };
  }, k);
  return { page, ev, wait, gate, modeGate, turn, asked, sent, close: async () => { await page.close(); server.close(); } };
};
const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], DONE = { v: 1, started: all, cleared: all.slice(0, 9) };
const tough = (P) => P.ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 999999, hpMax: 999999 }, members: s.battle.members.map((m) => ({ ...m, hp: 9999, hpMax: 9999 })) } })));
// 味方の攻撃と敵の攻撃が、両方出るまで
const both = async (P, name) => {
  const got = {}; for (let i = 0; i < 9 && !(got.ally && got.foe); i++) { const r = await P.turn(i); if (r && r.who !== 'rest' && !got[r.who]) got[r.who] = r; }
  for (const [k, n] of [['ally', '味方の攻撃'], ['foe', '敵の攻撃を受ける番']]) must(!!got[k] && got[k].seen && got[k].peak > LOUD, `${name}: ${n}で音が聞こえる(出口の波の山 ${got[k] ? got[k].peak.toFixed(4) : '番が来ない'}${got[k] ? `・${got[k].note}` : ''})`);
};
(async () => {
  const browser = await require('playwright').chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const fast = async () => {
    const P = await open(browser, 0, DONE), g = await P.gate(); must(P.modeGate.bus < 1e-4, `モード選びでは、効果音の出口は0のまま(${P.modeGate.bus.toFixed(4)})`); must(g.ui > 0 && g.bus > 0.001, `ビートクエストの地図では、効果音の出口が開いている(${g.bus.toFixed(4)})`);
    const leak = await P.ev(async () => { const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), hear = async (f) => { await wait(700); window.__out.clear(); f(); await wait(500); return window.__out.top(); }; let calm = 1; for (let i = 0; i < 20 && calm >= 1e-4; i++) calm = await hear(() => {}); /* 地図を開いた時の音の余韻(約2秒)が消えて、出口が静かになってから測る。静かにならなければ、下で落とす */ const open = await hear(() => Audio_.se.attack()); Audio_.setBackgroundSeQuiet(true); const quiet = await hear(() => { Audio_.se.attack(); Audio_.playSeFile('audio/se-bq-k-strike-1.mp3'); }); Audio_.setBackgroundSeQuiet(false); return { calm, open, quiet }; });
    must(leak.calm < 1e-4, `測る前に、出口が静かになる(${leak.calm.toFixed(4)})`);
    must(leak.open > LOUD && leak.quiet < 1e-4, `裏の周回が回っている印のあいだ、裏のバトルの音は出口へ出ない(印なし ${leak.open.toFixed(4)} → 印あり ${leak.quiet.toFixed(4)})`);
    await P.ev(() => beatQuestStoryBegin(5, 2, true)); await P.wait('[data-beat-quest-battle]'); await tough(P); await P.page.waitForTimeout(1500); await both(P, 'ふつうの回線'); await P.close();
  };
  const slow = async () => {
    const P = await open(browser, 3000, DONE);
    // 地図を見ている間に、代わりの2本が届くのを待つ。決め打ちの2.6秒だと、混んだ台では届く前に戦いを開き、無音で赤になった(2026-12-29)。頼むのは地図の役目なので、頼んでいなければ赤。1分で届かなくても赤
    const spare = await P.ev(() => Object.values(BEAT_QUEST_SE_SPARE)); must(spare.length === 2 && spare.every((f) => P.asked.some((u) => u.endsWith(f))), '地図を開いた時に、代わりの音を頼んでいる');
    const came = async () => { for (let i = 0; i < 600; i++) { if (spare.every((f) => P.sent.some((u) => u.endsWith(f)))) return true; await P.page.waitForTimeout(100); } return false; };
    must(await came(), '代わりの音が、地図を見ている間に届く'); await P.ev((l) => Promise.all(l.map((f) => Audio_.preloadSE(f))), spare); await P.page.waitForTimeout(500); // 届いた後、鳴らせる形になるまで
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
    // 切り替えの絵が残る間のクリックは絵を閉じるだけで、元の画面へ戻らない。
    const back = async () => {
      await P.page.waitForSelector('[data-beat-quest-cut]', { state: 'hidden', timeout: 30000 });
      return P.ev(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /戻る|クエストへ|入口へ/.test(`${x.innerText} ${x.getAttribute('aria-label') || ''}`)); if (b) b.click(); return !!b; });
    };
    const full = (await P.gate()).bus; await note('地図', 'open');
    if (await P.page.$('[data-beat-quest-map-gear]')) { await P.ev(() => document.querySelector('[data-beat-quest-map-gear]').click()); await note('装備', 'open'); await back(); await P.page.waitForTimeout(300); }
    await P.ev(() => window.mhBeatQuestPlayStory('bq_ch1_ep5_start')); await P.wait('[data-event-story]'); await note('お話', 'open');
    for (let i = 0; i < 20 && await P.page.$('[data-event-story]'); i++) { await P.ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await P.page.waitForTimeout(200); }
    await P.ev(() => beatQuestStoryBegin(5, 2, true)); await P.wait('[data-beat-quest-battle]'); await tough(P); await note('戦い', 'open');
    for (let i = 0; i < 60 && !await P.page.$('[data-rhythm-play-area]'); i++) { await P.ev(() => { document.querySelector('[data-beat-quest-coach] button')?.click(); (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'))?.click(); }); await P.page.waitForTimeout(200); }
    await P.wait('[data-rhythm-play-area]'); await note('演奏', 'shut'); for (let i = 0; i < 160 && await P.page.$('[data-rhythm-play-area]'); i++) { await P.ev(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click()); await P.page.waitForTimeout(150); }
    await P.wait('[data-beat-quest-battle]'); await note('演奏から戻った技の場面', 'open'); await P.ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await P.wait('[data-beat-quest-map]'); await note('戦いを閉じた地図', 'open');
    await back(); await P.wait('[data-rhythm-hub]'); await note('入口', 'open'); await back(); await P.wait('[data-rhythm-mode-hub]'); await note('モード選び', 'shut');
    await back(); await P.wait('main.mh-home-scene'); await note('HOME', 'open'); const home = rows[rows.length - 1][1], pct = await P.ev(() => Number(JSON.parse(localStorage.getItem('mh_se_volume')))) / 100, quest = pct ** 3; must(pct > 0.4 && rows.every((r) => r[2]) && Math.abs(home - pct ** 3) < 1e-3 && Math.abs(full - quest) < 1e-3 && rows.every((r) => r[0] === 'HOME' || r[1] < 1e-4 || Math.abs(r[1] - quest) < 1e-3), `画面を回る: ${rows.map((r) => `${r[2] ? '' : '★'}${r[0]} ${r[1].toFixed(3)}`).join(' / ')}(目盛り ${Math.round(pct * 100)})`); await P.close();
  };
  // 混んだ台では、起動後も4画面で音の計測が重なると画面の切り替えが遅れる。演奏は単独で確かめる。
  try { await Promise.all([fast(), story()]); await slow(); await tour(); } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 400)); } finally { await browser.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();
