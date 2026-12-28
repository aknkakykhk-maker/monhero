#!/usr/bin/env node
// ビートクエストの戦いの曲(3曲とムーの曲)が、同じ音量の目盛りで、演奏の曲と同じ大きさで鳴るか(2026-12-28 社長 r1226-324「演奏と同じ大きさ」)。
//   node tools/mode/beat-quest-battle-loud-check.js [--root <別の版の場所>] [--only walk = ⑧だけ]
//  本物の画面で、同じ曲を「技を選ぶ間の曲」と「演奏の曲」の2つの道で鳴らし、出口の波形を比べる。
//  大きさの比べは、曲の中身を同じ高さの音へ差し替えて測る(曲のままだと、測る位置のわずかなずれで 0.8dB ぶれる)。音割れだけは曲のまま測る
//  ① 目盛り 30・50・80・100 のどれでも、音量の曲線が同じ(音源の大きさをそろえる分 EVEN だけ大きい)・いちばん大きい所を 100 で鳴らしても波形が 1 を超えない
//     見る目盛りは「モンヒロビートの曲」(r1226-335)。BGM の目盛りでは変わらない。BGM が 0 の人には鳴らさない
//  ② ビートクエストの外と、技が当たる場面では、同じ曲も前の大きさ(目盛りの4乗 × 0.55)のまま(当たる音を埋もれさせない)
//  ③ 技を選ぶ画面と、技が当たる場面の行き来で、いきなり変えず、なめらかに動く
//  ④ 本物の戦いの画面で、技を選ぶ間だけ印が立つ。演奏・場面・戦いの外では下りる
//  ⑤ 環境音: ビートクエストの物だけゆるい曲線(最初の設定 34 で、前の 80 と同じ大きさ・0 は無音)。事件簿の環境音は前のまま
//  ⑦ ビートクエストの中だけの大きさ(r1226-341「技の音も曲も、両方とも上げる」): 技の音の口と曲が、最初の設定(曲38・効果音34)で演奏に近い大きさ・0 は無音・目盛りを上げて小さくならない。
//     技が当たる間の戦いの曲は埋もれさせない大きさ・目盛り100どうしで技の音と曲を足しても 1 を超えない。HOME へ戻ると前の大きさ
//  ⑧ 画面を移る時(r1226-351): 入口の曲は控えめ(-12dB)・1.5秒かけて大きくなる。HOME → 入口 → 地図 → 入口 → HOME のどこでも、同じ曲の大きさがいきなり跳ねない・HOME へ出ると前の大きさ
//  ⑥ お話で環境音だけの場面の「次へ」の音は、環境音より小さくなる所まで下げる(多くて 8dB)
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
// 出口へ行く波形を、すき間なく(1024 サンプルごと)書き留める
const TAP = () => {
  localStorage.setItem('mh_beat_quest_story_v2', JSON.stringify({ v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] })); localStorage.setItem('mh_se_volume', '0'); localStorage.setItem('mh_bgm_volume', '60');
  // 音の出口は1つではないので、曲の出口(__ctx)だけを見る。1つの出口へつながる物は1つにまとめて録る(別々に録ると、無音の物まで平均に混ざる)。
  //   音の側(AudioWorklet)で録るので、台が混んでも録りこぼさない(前は画面の側で録っていて、混むと 2dB ずれた・2026-12-28 ミハリの指摘)
  window.__rows = []; window.__starts = []; window.__tapReady = []; const con = AudioNode.prototype.connect, tops = new Map();
  const src = 'registerProcessor("mh-lv",class extends AudioWorkletProcessor{constructor(){super();this.s=0;this.m=0;this.c=0;this.n=0}process(i){for(const c of i[0])for(const v of c){this.s+=v*v;this.c++;this.m=Math.max(this.m,Math.abs(v))}if(++this.n>=8){this.port.postMessage([currentTime,this.c?this.s/this.c:0,this.m]);this.s=this.m=this.c=this.n=0}return true}})';
  AudioNode.prototype.connect = function (to, ...a) {
    if (to instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) {
      const c = this.context, me = this;
      if (!tops.has(c)) { tops.set(c, c.audioWorklet.addModule(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))).then(() => { const w = new AudioWorkletNode(c, 'mh-lv'); w.port.onmessage = (e) => { if (window.__ctx === c) window.__rows.push(e.data); }; con.call(w, c.destination); return w; })); }
      window.__tapReady.push(tops.get(c).then((w) => { con.call(me, w); }));
    }
    return con.call(this, to, ...a);
  };
  const dec = BaseAudioContext.prototype.decodeAudioData, flat = (b) => { if (window.__steady && b.duration > 5) for (let k = 0; k < b.numberOfChannels; k++) { const d = b.getChannelData(k); for (let i = 0; i < d.length; i++) d[i] = 0.2 * Math.sin(i * 0.05); } return b; };
  BaseAudioContext.prototype.decodeAudioData = function (data, ok, ng) { const q = dec.call(this, data).then(flat); if (ok) q.then(ok, ng); return q; };
  // 口の大きさは、なめらかに動く。0.2秒待ち、そこから0.4秒動かなくなった所を読む(決めた0.2秒だけだと、混んだ台で動いている途中を読む・2026-12-28)
  window.__settled = async (k) => { const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); await wait(200); let v = -1, at = performance.now(); for (const t0 = at; performance.now() - t0 < 8000;) { const g = Audio_.novelOutLevels().node[k]; if (Math.abs(g - v) > 1e-6) { v = g; at = performance.now(); } else if (performance.now() - at > 400) break; await wait(30); } return v; };
  const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (when, offset) { if (this.buffer && this.buffer.duration > 5) window.__ctx = this.context, window.__starts.push(Math.max(when || 0, this.context.currentTime)); return start.apply(this, arguments); };
};
const SEC = 0.6, REAL = 5, FROM = { melo_first_clash: 50, melo_titans_march: 50, melo_fatebreaker: 70, original_boss: 30 }; // 曲は約20秒ごとに区切って鳴る。区切りのつなぎ目(20・40・60 秒の近く)は2つの音が重なって大きさが揺れるので、区切りの真ん中で測る
// 音源の大きさをそろえる分(dB)と、曲のいちばん大きい所(秒)。技を選ぶ間に聞こえる所(頭の2.5〜17.5秒)を、演奏で流れる273か所の真ん中(-13.9 LUFS)に合わせた数。曲を差し替えたら測り直す
const EVEN = { melo_first_clash: 1.1, melo_titans_march: 0.5, melo_fatebreaker: 1.3, original_boss: 5 }, TOP = { melo_first_clash: 23, melo_titans_march: 95.1, melo_fatebreaker: 70.8, original_boss: 196.6 };
// 1つの曲を、way の道で鳴らして、鳴り始めから SEC 秒の大きさ(dB)と波の山を返す
const PLAY = async ([id, way, pct, from, sec, bgm = pct]) => {
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); await Promise.all(window.__tapReady); beatQuestSetSongVolume(pct); Audio_.setBgmVolume(bgm); Audio_.stopBGM(); await wait(120); window.__starts.length = 0; window.__rows.length = 0; let a = null;
  if (way === 'beat') a = await Audio_.startRhythmTrack(id, pct, { atMs: from * 1000, chunked: true }); else { window.__mhTestLongBgmFromSec = from; Audio_.playBGM(id); }
  for (let i = 0; i < (bgm ? 400 : 30) && !window.__starts.length; i++) await wait(30); if (!window.__starts.length) return null; const t0 = window.__starts[0] + 0.1;
  for (let i = 0; i < 600 && !(window.__rows.length && window.__rows[window.__rows.length - 1][0] > t0 + sec); i++) await wait(30);
  const r = window.__rows.filter((x) => x[0] >= t0 && x[0] < t0 + sec); if (a) a.stop(); else Audio_.stopBGM(); delete window.__mhTestLongBgmFromSec;
  return r.length < 8 ? null : { db: 10 * Math.log10(r.reduce((q, x) => q + x[1], 0) / r.length), top: Math.max(...r.map((x) => x[2])) };
};
// 画面は1枚ずつ開く。5枚を同時に起こすと、混んだ台では起動だけで60秒を超える(測るのは、開いた物から同時に)
let gate = Promise.resolve(); const open = (...a) => { const p = gate.then(() => openOne(...a)); gate = p.catch(() => {}); return p; };
const openOne = async (browser, steady) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
  await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: TONE, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(TAP); await page.addInitScript((v) => { window.__steady = v; }, steady); await page.addInitScript(eventStorySeed());
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 60000 });
  await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  const closeAll = async () => { for (let i = 0; i < 12; i++) { if (!await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]') && x.getClientRects().length && /^(閉じる|とじる|OK|あとで|スキップ)$/.test(x.innerText.trim())); if (b) b.click(); return !!b; })) break; await page.waitForTimeout(200); } };
  const click = async (s) => { await page.waitForSelector(s, { timeout: 60000, state: 'attached' }); await page.evaluate((x) => document.querySelector(x)?.click(), s); }; /* 出てから押す。まだ無い時に押すと何も起きず、次の画面を待ったまま止まる */ await closeAll();
  return { page, closeAll, click };
};
// 曲の口の大きさが落ち着く(1秒動かない)まで待つ。決めた秒だけ待つと、混んだ台では曲が遅れて鳴り始め、だんだん大きくなる途中を測ってしまう(2026-12-28)。15秒で落ち着かなければ、そのまま測って NG にする
const steady = (P, key = '') => P.page.evaluate(async (want) => { const t0 = performance.now(); let at = t0, v = -1; while (performance.now() - t0 < 15000) { const g = Audio_.novelOutLevels().node.bgm, k = Audio_.currentBgmKey(); if (!(g > 0) || Math.abs(g - v) > 1e-4 || (want ? k !== want : !k)) { v = g; at = performance.now(); } else if (performance.now() - at > 1000) return true; await new Promise((ok) => setTimeout(ok, 50)); } return false; }, key);
const toQuest = async (P) => { await P.click('[data-home-fac="rhythm"]'); await P.page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await P.closeAll(); await P.click('[data-rhythm-mode-hub]'); await P.page.waitForSelector('[data-rhythm-hub]'); await P.closeAll(); await P.click('[data-rhythm-hub-story]'); await P.page.waitForSelector('[data-beat-quest-map]'); await P.closeAll(); await P.page.waitForTimeout(900); await steady(P);
  for (let i = 0, was = NaN; i < 8; i++) { const a = await P.page.evaluate(PLAY, ['monsuc_menu', 'bgm', 50, 25, 0.3]); if (a && Math.abs(a.db - was) < 0.1) return; was = a ? a.db : NaN; } must(false, '測る前の曲の大きさが落ち着かない'); }; // 画面を移った後の1曲目は、だんだん大きくなる(⑧)ので、測る前に、同じ大きさが2回続くまで流しておく
const old = (pct) => 20 * Math.log10((pct / 100) ** 4 * 0.55);
const same = async (browser, ids, pcts) => {
  const P = await open(browser, true); await toQuest(P); await P.page.evaluate(() => beatQuestSetChoosing(true));
  for (const id of ids) for (const pct of pcts) {
    const up = EVEN[id], a = await P.page.evaluate(PLAY, [id, 'bgm', pct, FROM[id], SEC, 38]), b = await P.page.evaluate(PLAY, [id, 'beat', pct, FROM[id], SEC]);
    must(!!a && !!b && Math.abs(a.db - b.db - up) < 0.3, `① ${id} 目盛り${pct}: 技を選ぶ間 ${a && a.db.toFixed(1)}dB・演奏 ${b && b.db.toFixed(1)}dB(音源の差 ${up}dB を引いて ${a && b && (a.db - b.db - up).toFixed(2)}dB)`);
  }
  if (ids.includes('melo_first_clash')) { const a = await P.page.evaluate(PLAY, ['melo_first_clash', 'bgm', 100, FROM.melo_first_clash, SEC, 0]); must(a === null, '① BGM が 0 の人には、技を選ぶ間の曲を鳴らさない'); }
  await P.page.close();
};
const real = async (browser, ids) => { const P = await open(browser, false); await toQuest(P); await P.page.evaluate(() => beatQuestSetChoosing(true)); for (const id of ids) { const a = await P.page.evaluate(PLAY, [id, 'bgm', 100, TOP[id] - 2.5, REAL]); must(!!a && a.top > 0.7 && a.top < 1, `① ${id} 目盛り100: いちばん大きい所の波の山 ${a && a.top.toFixed(3)}(1 を超えると音割れ)`); }
  await P.page.evaluate(() => beatQuestSetChoosing(false)); for (const id of ids) { const a = await P.page.evaluate(PLAY, [id, 'bgm', 100, TOP[id] - 2.5, REAL]); must(!!a && a.top > 0.1 && a.top + 0.75 < 1, `⑦ ${id} 目盛り100: 技が当たる間の波の山 ${a && a.top.toFixed(3)} + 技の音の山 0.75(足して 1 を超えると音割れ)`); }
  await P.page.close(); };
const outside = async (browser) => {
  const P = await open(browser, true); // HOME で鳴らした大きさ
  for (const id of ['original_boss', 'melo_first_clash']) {
    const b = await P.page.evaluate(PLAY, [id, 'beat', 100, FROM[id], SEC]);
    for (const pct of [50, 100]) { const a = await P.page.evaluate(PLAY, [id, 'bgm', pct, FROM[id], SEC]); must(!!a && !!b && Math.abs(a.db - b.db - old(pct)) < 0.3, `② ビートクエストの外の ${id} 目盛り${pct}: 前の大きさのまま(${a && b && (a.db - b.db).toFixed(1)}dB・前の決め ${old(pct).toFixed(1)}dB)`); }
  }
  const gain = await P.page.evaluate(async (from) => {
    const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)); Audio_.setBgmVolume(80); beatQuestSetChoosing(true); window.__mhTestLongBgmFromSec = from; window.__rows.length = 0; window.__starts.length = 0; Audio_.playBGM('melo_first_clash'); for (let i = 0; i < 400 && !window.__starts.length; i++) await wait(30); await wait(1200);
    const t = window.__ctx.currentTime; beatQuestSetChoosing(false); for (let i = 0; i < 400 && !(window.__rows.length && window.__rows[window.__rows.length - 1][0] > t + 1.2); i++) await wait(30); // 時刻は音の側の時計で。届いた最後の記録を今とすると、混んだ台で遅れた分だけずれる
    const db = (a, b) => { const r = window.__rows.filter((x) => x[0] >= t + a && x[0] < t + b); return 10 * Math.log10(r.reduce((q, x) => q + x[1], 0) / r.length); }; const out = [db(-0.5, 0), db(0.1, 0.25), db(0.7, 1.2)]; Audio_.stopBGM(); return out;
  }, FROM.melo_first_clash);
  must(gain[0] - gain[2] > 7 && gain[1] < gain[0] + 2 && gain[1] > gain[2] + 1.5, `③ 鳴っている途中で決めが替わっても、なめらかに動く(${gain.map((x) => x.toFixed(1)).join(' → ')}dB)`);
  // ⑤⑥ 環境音の口の大きさと、「次へ」の音
  const amb = await P.page.evaluate(async () => {
    const out = { bq: {}, novel: {}, tap: {} };
    for (const [k, kind] of [['bq', 'bqRoom'], ['novel', 'wind']]) { await Audio_.nvAmbient(kind); for (const v of [0, 10, 34, 60, 80, 100]) { Audio_.setSeVolume(v); Audio_.setUiSeVolume(v); out[k][v] = await window.__settled('amb'); if (k === 'bq') out.tap[v] = v ? Audio_.quietTapDb() : 0; } }
    Audio_.setSeVolume(0); Audio_.setUiSeVolume(0); await Audio_.nvAmbient('none'); return out;
  }), db = (g) => (g > 0 ? 20 * Math.log10(g) : -Infinity), show = (o) => Object.entries(o).map(([v, g]) => `${v}: ${g > 1e-4 ? db(g).toFixed(1) : '無音'}`).join(' / ');
  must(amb.bq[0] < 1e-4 && Math.abs(db(amb.bq[34]) - db(0.8 ** 3)) < 0.3 && [10, 34, 60, 80, 100].every((v, i, l) => !i || amb.bq[v] > amb.bq[l[i - 1]]) && amb.bq[100] <= 1, `⑤ ビートクエストの環境音の口 dB(${show(amb.bq)}・前の 80 は ${db(0.8 ** 3).toFixed(1)})`);
  must([10, 34, 60, 80, 100].every((v) => Math.abs(amb.novel[v] - (v / 100) ** 3) < 0.002) && amb.novel[0] < 1e-4, `⑤ 事件簿の環境音の口は前のまま dB(${show(amb.novel)})`);
  must(amb.tap[34] === 0 && Object.values(amb.tap).every((x) => x <= 0 && x >= -8) && amb.tap[100] === -8, `⑥ 「次へ」の音の下げ幅 dB(${Object.entries(amb.tap).map(([v, x]) => `${v}: ${x.toFixed(1)}`).join(' / ')})`);
  // ④ 本物の戦い
  await P.page.evaluate(() => { window.__ch = []; const f = Audio_.setBgmEven; Audio_.setBgmEven = (m, ...a) => { window.__ch.push(!!m); return f(m, ...a); }; }); await toQuest(P);
  const now = () => P.page.evaluate(() => beatQuestChoosing); must(!await now(), '④ 地図では、印が下りている');
  // ⑦ ビートクエストの中だけの大きさ。曲は同じ高さの音へ差し替えてあるので、演奏の曲(目盛り100)との差がそのまま大きさの差
  const beat = await P.page.evaluate(PLAY, ['original_boss', 'beat', 100, FROM.original_boss, SEC]), want = (v) => 1 - (1 - v / 100) ** 3;
  for (const [id, more] of [['original_boss', EVEN.original_boss - 8], ['monsuc_menu', 0]]) for (const pct of [38, 100]) { const a = await P.page.evaluate(PLAY, [id, 'bgm', pct, 25, SEC]), to = db(0.65 * want(pct)) + more; must(!!a && Math.abs(a.db - beat.db - to) < 0.4, `⑦ 地図で鳴らした ${id} 目盛り${pct}: 演奏との差 ${a && (a.db - beat.db).toFixed(1)}dB(決め ${to.toFixed(1)}dB)`); }
  must(await P.page.evaluate(PLAY, ['monsuc_menu', 'bgm', 0, 25, SEC]) === null, '⑦ BGM が 0 の人には鳴らさない');
  const seOf = () => P.page.evaluate(async () => { const o = {}; for (const v of [0, 10, 34, 60, 80, 100]) { Audio_.setSeVolume(v); o[v] = await window.__settled('se'); } Audio_.setSeVolume(0); return o; }), se = await seOf();
  must(se[0] < 1e-4 && [10, 34, 60, 80, 100].every((v) => Math.abs(se[v] - 0.75 * want(v)) < 0.003), `⑦ 技の音の口 dB(${show(se)}・前の 34 は ${db(0.34 ** 3).toFixed(1)})`);
  await P.page.evaluate(() => { BEAT_QUEST_BOSS_SEEN.key = ''; return beatQuestStoryBegin(4, 2, true); }); await P.page.waitForSelector('[data-beat-quest-battle]');
  await P.page.waitForFunction(() => beatQuestChoosing && window.__ch[window.__ch.length - 1] === true, null, { timeout: 15000 }).then(() => must(true, '④ 技を選ぶ画面で、印が立つ')).catch(() => must(false, '④ 技を選ぶ画面で、印が立つ'));
  await P.page.evaluate(() => beatQuestSetViewScene('boss')); must(await P.page.evaluate(() => window.__ch[window.__ch.length - 1] === false), '④ 合体技を見返す間は、前の大きさ'); await P.page.evaluate(() => beatQuestSetViewScene(null));
  await P.page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, over: 'win' } }))); await P.page.waitForFunction(() => !beatQuestChoosing, null, { timeout: 15000 }).catch(() => {}); must(!await now(), '④ 戦いが終わったら、印が下りる'); // 決めた秒だけ待つと、混んだ台で画面の描き直しが間に合わない。下りるまで待つ(下りなければ NG)
  await P.page.close();
};
const walk = async (browser) => {
  const P = await open(browser, true), db = (g) => 20 * Math.log10(Math.max(1e-5, g)); await P.page.evaluate(() => { Audio_.setBgmVolume(38); window.__w = []; setInterval(() => { const k = Audio_.currentBgmKey(); window.__w.push([performance.now(), k, Audio_.novelOutLevels().node.bgm]); }, 30); });
  const at = async (name, go, sel, to, key) => { await P.page.evaluate(() => { window.__w.length = window.__rows.length = 0; }); await go(); await P.page.waitForSelector(sel, { timeout: 60000 }); await P.page.waitForTimeout(4200); await P.closeAll(); await steady(P, key);
    const w = await P.page.evaluate(() => window.__w), end = w[w.length - 1], jump = Math.max(0, ...w.slice(1).map((x, i) => (x[1] === w[i][1] && x[0] - w[i][0] < 60 && w[i][2] > 0.002 ? Math.min(...w.slice(i + 1, i + 3).map((y) => y[2])) - w[i][2] : 0)));
    must(Math.abs(db(end[2]) - to) < 0.3 && (!key || end[1] === key), `⑧ ${name}: 曲の口 ${db(end[2]).toFixed(1)}dB(決め ${to.toFixed(1)}dB・${end[1]})`); return { w, end: end[2], jump }; };
  // 1回だけの値は数えない(曲を鳴らし始める時に、口へ入れた行き先の値が、予約が効く前の一瞬だけ読める。まだ鳴っていない)
  const back = () => P.page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /戻る|クエストへ|入口へ/.test(`${x.innerText} ${x.getAttribute('aria-label') || ''}`)); if (b) b.click(); });
  const full = 0.65 * (1 - 0.62 ** 3), gate = full * 10 ** (-12 / 20); await P.click('[data-home-fac="rhythm"]'); await P.page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 60000 }); await P.closeAll(); await P.page.waitForTimeout(1500);
  const smooth = (name, r) => must(r.jump < r.end * 0.12 + 0.004, `⑧ ${name}: 同じ曲の大きさが、いきなり跳ねない(30ミリ秒でいちばん大きい動き ${r.jump.toFixed(4)}・行き先 ${r.end.toFixed(4)})`);
  const a = await at('入口', () => P.click('[data-rhythm-mode-hub]'), '[data-rhythm-hub]', db(gate), 'melo_emerald_rush');
  smooth('入口', a);
  // 上がる長さは、音の側で切れ目なく録った波形(曲は同じ高さの音に差し替えてある)で見る。画面の側で見ると、混んだ台で画面が止まった間の値を拾えない
  const grow = await P.page.evaluate(() => { const L = window.__rows.map((x) => [x[0], Math.sqrt(x[1])]), end = L.slice(-20).map((x) => x[1]).sort((x, y) => x - y)[10] || 0, k = L.findLastIndex((x) => x[1] < end * 0.1), up = L.slice(k).find((x) => x[1] > end * 0.9); return { n: L.length, end, ms: end > 1e-4 && k >= 0 && up ? Math.round((up[0] - L[k][0]) * 1000) : 0 }; });
  must(grow.ms > 900, `⑧ 入口の曲は、だんだん大きくなる(1割 → 9割に ${grow.ms}ミリ秒・出口の波形 ${grow.n}こ)`);
  smooth('地図', await at('曲の戻った場所の地図', async () => { await P.click('[data-rhythm-hub-story]'); await P.page.waitForSelector('[data-beat-quest-story-ep="2"]', { timeout: 60000, state: 'attached' }); await P.closeAll(); await P.click('[data-beat-quest-story-ep="2"]'); }, '[data-beat-quest]', db(full), 'original_home_2'));
  await P.page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /地図へ/.test(x.innerText))?.click()); await P.page.waitForSelector('[data-beat-quest-map]', { timeout: 60000 }); await P.closeAll(); // クリアした場所は、押すと敵の画面が開く
  smooth('入口へ戻る', await at('入口へ戻る', back, '[data-rhythm-hub]', db(gate), 'melo_emerald_rush'));
  await back(); await P.page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 60000 }); await P.page.waitForTimeout(1500); smooth('HOME', await at('HOME へ出る', back, 'main.mh-home-scene', old(38))); await P.page.close();
};
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await require('playwright').chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try { if (argOf('--only') === 'walk') await walk(browser); else await Promise.all([same(browser, ['melo_first_clash', 'original_boss'], [30, 50, 80, 100]), same(browser, ['melo_titans_march', 'melo_fatebreaker'], [30, 50, 80, 100]), real(browser, Object.keys(FROM)), outside(browser), walk(browser)]); } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 500)); }
  finally { await browser.close(); server.closeAllConnections(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();
