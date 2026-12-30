#!/usr/bin/env node
// ビートクエストの曲の流れを、本物の画面で鳴らして確かめる(2026-12-27 社長 r1226-267・274〜276・286)。
//
//   node tools/mode/beat-quest-battle-bgm-loop-check.js [--root <別の版の場所>]
//
//  ① 戦いの3曲: loopTo の時刻ちょうどに loopFrom へ、すき間なく戻る。戻った後も続きの区切りが鳴る。つなぎ目で音が落ちない
//  ② 地図: まだの場所は環境音だけ(曲なし)・クリアした場所は戻った曲。お話の始まりは環境音・勝った後は土地の曲
//  ③ 戦い: 手下・中ボス・ボスで3曲が替わり、勝つと勝ちの曲
//  ④ 合体技を見返す間は戦いの曲で、技の音も出口から聞こえる。閉じたら元の曲
//  ⑤ お話を飛ばす再戦でボスから始まっても、登場の音が捨てられない(地図を開いた時に読んである)
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; }, ROOT = path.resolve(argOf('--root', path.join(__dirname, '..', '..')));
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TONE = fs.readFileSync(path.join(__dirname, '..', 'node_modules', 'tone', 'build', 'Tone.js'));
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const open = async (browser, story) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
  await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: TONE, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
  await page.addInitScript((s) => { localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify(s)); localStorage.setItem('mh_se_volume', '60'); localStorage.setItem('mh_bgm_volume', '60');
    window.__an = null; const con = AudioNode.prototype.connect; AudioNode.prototype.connect = function (to, ...a) { if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) { const an = this.context.createAnalyser(); an.fftSize = 2048; con.call(this, an); (window.__an = window.__an || []).push(an); } return con.call(this, to, ...a); };
    window.__level = (ctx) => { let m = 0; for (const an of window.__an || []) if (an.context === ctx) { const d = new Float32Array(2048); an.getFloatTimeDomainData(d); m = Math.max(m, Math.sqrt(d.reduce((q, x) => q + x * x, 0) / 2048)); } return m; };
    window.__starts = []; const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (when, offset) { if (this.buffer && this.buffer.duration > 5) window.__starts.push({ when: when || this.context.currentTime, offset: offset || 0, ctx: this.context }); return start.apply(this, arguments); }; }, story);
  await page.addInitScript(eventStorySeed());
  const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 20000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
  const closeAll = async () => { for (let i = 0; i < 12; i++) { if (!await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]') && x.getClientRects().length && /^(閉じる|とじる|OK|あとで|スキップ)$/.test(x.innerText.trim())); if (b) b.click(); return !!b; })) break; await page.waitForTimeout(200); } };
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 60000 });
  await wait('main.mh-home-scene', 60000); await closeAll();
  const key = () => ev(() => Audio_.currentBgmKey()), untilKey = async (want, ms = 9000) => { let k; for (let i = 0; i < ms / 150; i++) { k = await key(); if (k === want) break; await page.waitForTimeout(150); } return k; };
  return { page, ev, wait, click, closeAll, key, untilKey };
};
const toMap = async (P) => {
  await P.click('[data-home-fac="rhythm"]'); await P.wait('[data-rhythm-mode-hub]', 30000); await P.closeAll(); await P.click('[data-rhythm-mode-hub]'); await P.wait('[data-beat-quest-opening]'); await P.closeAll();
  await P.ev(() => { window.__amb = 'none'; const o = Audio_.nvAmbient; Audio_.nvAmbient = (k) => { window.__amb = k || 'none'; return o(k); }; window.__se = []; const f = Audio_.fgPlaySeFile; Audio_.fgPlaySeFile = (s, o2) => { const row = { s, ok: null }; window.__se.push(row); const r = f(s, o2); Promise.resolve(r).then((h) => { row.ok = !!h; }); return r; }; });
};
const loops = async (browser, ids) => {
  const P = await open(browser, { v: 1, started: [], cleared: [] });
  for (const id of ids) {
    const r = await P.ev(async (key) => {
      const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), T = BGM_TRACK_BY_ID[key]; Audio_.stopBGM(); await wait(300); window.__starts.length = 0; window.__mhTestLongBgmFromSec = T.loopTo - 4; Audio_.playBGM(key);
      const L = window.__starts, back = () => L.find((x) => L[0] && x.when - L[0].when > 3.5 && x.when - L[0].when < 4.5);
      for (let i = 0; i < 100 && !back(); i++) await wait(100); const a = L[0], b = back(); if (!b) return { L: L.map((x) => [x.when, x.offset]) };
      // つなぎ目のまわりの大きさ(50ms ごと)を、出口で見る
      const ctx = a.ctx, lv = []; while (ctx.currentTime < b.when + 1.5) { const v = window.__level(ctx); if (ctx.currentTime > b.when - 1.5) lv.push([ctx.currentTime - b.when, v]); await wait(25); }
      for (let i = 0; i < 40 && L.length < 3; i++) await wait(100); const c = L.find((x) => x.when > b.when + 1); delete window.__mhTestLongBgmFromSec;
      const out = { from: T.loopFrom, gap: b.when - a.when, chunk: b.offset, next: c ? c.when - b.when : null, still: Audio_.currentBgmKey() === key && (Audio_.diagnose().playing || []).some((p) => p.key === key), lv }; Audio_.stopBGM(); return out;
    }, id);
    must(!!r.gap && Math.abs(r.gap - 4 + 0.012) < 0.02 && r.still, `① ${id}: loopTo の時刻ちょうどに戻りを予約し、鳴り続ける ${r.gap ? `(${r.gap.toFixed(4)}秒後)` : JSON.stringify(r)}`);
    must(r.next > 1 && r.next < 20.2, `① ${id}: 戻った先の、続きの区切りも予約される(${r.next ? r.next.toFixed(2) : 'なし'}秒後)`);
    const num = (r.lv || []).filter((x) => Number.isFinite(x[1])); must(num.length > 20 && num.some((x) => x[1] > 0.002), `① ${id}: スピーカーへ行く音を測れている(${num.length}回・山 ${Math.max(0, ...num.map((x) => x[1])).toFixed(5)})`); if (num.length > 20) { const near = num.filter((x) => Math.abs(x[0]) < 0.25).map((x) => x[1]), mid = num.map((x) => x[1]).sort((x, y) => x - y)[num.length >> 1]; must(Math.min(...near) > mid * 0.15, `① ${id}: つなぎ目で音が落ちない(近く ${Math.min(...near).toFixed(3)}〜${Math.max(...near).toFixed(3)}・ふだん ${mid.toFixed(3)})`); }
  }
  await P.page.close();
};
const flow = async (browser) => {
  const P = await open(browser, { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] }), amb = () => P.ev(() => window.__amb), S = await P.ev(() => Object.fromEntries(Object.entries(BEAT_QUEST_STORY_SOUND).map(([k, v]) => [k, v.back])));
  await toMap(P);
  // 続きがある人には、入口の前に題の画面が1回出る。題の曲が流れ、「つづきから」で閉じると入口の曲へ戻る(題の画面そのものは beat-quest-title-sound-check.js)
  await P.wait('[data-beat-quest-opening-go]:not([disabled])', 60000); const title = await P.ev(() => BQ_TITLE_BGM), t0 = await P.untilKey(title, 15000); must(title === 'bq_a_world_yet_to_sing' && t0 === title, `② 題の画面は題の曲(${t0})`);
  await P.click('[data-beat-quest-opening-go]'); await P.page.waitForSelector('[data-beat-quest-opening]', { state: 'detached', timeout: 15000 });
  const home = await P.untilKey('bq_harmony_haven'); must(home === 'bq_harmony_haven', `② 題を閉じた入口は HARMONY HAVEN(${home})`);
  await P.wait('[data-rhythm-hub-story]'); await P.page.waitForTimeout(800); await P.closeAll();
  await P.click('[data-rhythm-hub-story]'); await P.wait('[data-beat-quest-map]'); await P.closeAll();
  const k0 = await P.untilKey(null), a0 = await amb(); must(k0 === null && a0 === 'bqWind', `② 地図: まだの場所(第5話)は環境音だけ(曲 ${k0}・環境音 ${a0})`);
  await P.ev(() => beatQuestSetMapSpot(3, true)); must(await P.untilKey(S[3]) === S[3] && await amb() === 'none', `② 地図: クリアした場所(第3話)は戻った曲(${await P.key()})`); await P.ev(() => beatQuestSetMapSpot(5, false));
  const read = async (id, want, wantAmb, name) => { await P.ev((x) => window.mhBeatQuestPlayStory(x), id); await P.wait('[data-event-story]'); const k = await P.untilKey(want), a = await amb(); must(k === want && a === wantAmb, `② ${name}: 曲 ${k}・環境音 ${a}`);
    for (let i = 0; i < 30 && await P.page.$('[data-event-story]'); i++) { await P.ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await P.page.waitForTimeout(150); } };
  await read('bq_ch1_ep5_start', null, 'bqAir', 'お話の始まり(題字)'); await read('bq_ch1_ep5_end', S[5], 'none', '勝った後のお話');
  // ⑤ ボスから始まる再戦(お話を飛ばす)
  await P.page.waitForTimeout(500); await P.ev(() => { window.__se.length = 0; BEAT_QUEST_BOSS_SEEN.key = ''; return beatQuestStoryBegin(4, 2, true); }); await P.wait('[data-beat-quest-battle]');
  const kinds = await P.ev(() => (BEAT_QUEST_STORE.get().battle.run || { foes: [] }).foes.map((f) => f.kind).join('・')); await P.page.waitForTimeout(2600);
  const se = await P.ev(() => window.__se.filter((x) => /boss-rise|k-quake|boss-slam/.test(x.s))); must(se.length > 0 && se.every((x) => x.ok), `⑤ 再戦(${kinds})の登場の音が捨てられない ${se.map((x) => `${x.s.replace(/^.*se-bq-|\.mp3/g, '')}=${x.ok}`).join(' ')}`);
  const foe = async (kind, step, want, name) => { await P.ev(([k, n]) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, kind: k }, run: { ...s.battle.run, step: n } } })), [kind, step]); const k = await P.untilKey(want); must(k === want, `③ ${name}の曲 ${k}`); };
  await foe('minion', 0, 'melo_first_clash', '手下'); 
  // 倒した後のお話を閉じてから次の敵が出るまでの間に、前の戦いの曲が混ざらない
  await P.ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, ended: false } } }))); await P.page.waitForTimeout(300);
  await P.ev(() => { beatQuestPlayStory('bq_ch1_ep4_start', () => {}); }); await P.wait('[data-event-story]'); await P.untilKey(null); await P.ev(() => { window.__keys = []; window.__kt = setInterval(() => window.__keys.push(Audio_.currentBgmKey()), 20); });
  for (let i = 0; i < 30 && await P.page.$('[data-event-story]'); i++) { await P.ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await P.page.waitForTimeout(150); }
  await P.page.waitForTimeout(500); const between = await P.ev(() => { clearInterval(window.__kt); return [...new Set(window.__keys)]; }); must(between.every((k) => k === null), `③ お話を閉じてから次の敵が出るまで、前の戦いの曲が混ざらない(${between.join('・')})`);
  await P.ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: null } }))); await foe('minion', 0, 'melo_first_clash', '次の手下'); await foe('elite', 0, 'melo_titans_march', '中ボス'); await foe('minion', 1, 'melo_first_clash', '連戦の2戦目の手下'); await foe('boss', 2, 'melo_fatebreaker', 'ボス');
  await P.ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win', run: { ...s.battle.run, ended: true } } }))); must(await P.untilKey('monsuc_win') === 'monsuc_win', `③ 勝つと勝ちの曲 ${await P.key()}`);
  await P.ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await P.wait('[data-beat-quest-map]'); must(await P.untilKey(null) === null && await amb() !== 'none', `③ 戦いを閉じると、地図の環境音へ戻る(${await amb()})`);
  // ④ 合体技の見返し
  await P.ev(() => { const id = beatQuestComboShown().find((c) => c.sps.length === 2 && c.parts.some((p) => p[0] === 'hit')).id; window.__combo = id; return BEAT_QUEST_STORE.update((s) => ({ combo: { ...s.combo, locked: false, found: [...s.combo.found, id] } })); });
  if (await P.page.$('[data-beat-quest-map]')) { for (let i = 0; i < 20 && !await P.page.$('[data-rhythm-hub]'); i++) { await P.ev(() => [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /クエストへ|戻る/.test(`${x.innerText} ${x.getAttribute('aria-label') || ''}`))?.click()); await P.page.waitForTimeout(200); } await P.click('[data-rhythm-hub-status]'); }
  const listed = await P.ev(async () => { const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); for (let i = 0; i < 30; i++) { if (document.querySelector('[data-beat-quest-combo-list]')) return true; document.querySelector('[data-beat-quest-combo-open]')?.click(); await wait(200); } return false; });
  if (!listed) console.log('  開いている画面: ' + await P.ev(() => [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length).map((x) => x.innerText.trim().replace(/\s+/g, ' ')).slice(0, 30).join(' | ')));
  if (listed) await P.ev(() => new Promise((ok) => { document.querySelector(`[data-beat-quest-combo-list] [data-beat-quest-combo="${window.__combo}"]`)?.click(); setTimeout(ok, 300); })); // 一覧でその技を選ぶと、上の欄に「見る」が出る
  const pic = listed && await P.page.$('[data-beat-quest-combo-list] [data-beat-quest-combo-see]'); must(!!pic, '④ 合体技の一覧から「見る」が押せる');
  if (pic) {
    const before = await P.key(); await P.ev(() => { window.__se.length = 0; window.__pk = 0; Audio_.nvMeter('se'); window.__pt = setInterval(() => { const v = Audio_.nvMeter('se'); if (Number.isFinite(v)) window.__pk = Math.max(window.__pk, v); }, 12); document.querySelector('[data-beat-quest-combo-list] [data-beat-quest-combo-see]').click(); });
    const want = await P.ev(() => BEAT_QUEST_BGM[beatQuestComboBgmScene(BEAT_QUEST_COMBOS.find((c) => c.id === document.querySelector('[data-beat-quest-combo-list] [data-beat-quest-combo-look]').dataset.beatQuestComboLook))]);
    const k = await P.untilKey(want); must(k === want, `④ 見返す間は戦いの曲(${before} → ${k})`);
    for (let i = 0; i < 120 && await P.page.$('[data-beat-quest-ex-show]'); i++) { if (i > 70) await P.click('[data-beat-quest-ex-show]'); await P.page.waitForTimeout(150); }
    const s = await P.ev(() => ({ n: window.__se.length, ng: window.__se.filter((x) => x.ok === false).length, pk: window.__pk })); must(s.n > 3 && s.pk > 0.004, `④ 当たる音・技の音が出口から聞こえる(${s.n}回・鳴らなかった ${s.ng}回・波の山 ${s.pk.toFixed(4)})`);
    must(await P.untilKey(before) === before, `④ 閉じたら元の曲へ戻る(${await P.key()})`);
  }
  await P.page.close();
};
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await require('playwright').chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try { await Promise.all([loops(browser, ['melo_first_clash', 'melo_titans_march', 'melo_fatebreaker', 'bq_a_world_yet_to_sing', 'bq_harmony_haven', 'bq_the_first_echo', 'bq_forgotten_resonance']), flow(browser)]); } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 500)); }
  finally { await browser.close(); server.closeAllConnections(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();
