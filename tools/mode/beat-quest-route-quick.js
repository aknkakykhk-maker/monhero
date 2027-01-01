#!/usr/bin/env node
// 【短い道順】beat-quest-route-measure.js から本物の演奏を抜き、番を成績だけで進めた物(1回 約100秒)。終わりに戦いを畳んでから GC して測る。
//   CUT='元の文=>>替える文;;…' node tools/mode/beat-quest-route-quick.js --device iphone --cycles 1 --max-turns 9 --seed 20261213 [--root <版の置き場>] --json <出力>
//   --songs … 演奏中のメモリを測る。番は本物の演奏で進め、演奏の頭で曲を止めて GC の後に測る(1回 約80秒・2番なら約65秒)。地図と装備は飛ばし、10秒ごとの表も出さない
//     node tools/mode/beat-quest-route-quick.js --songs --device iphone --ua --cpu 1 --cycles 1 --max-turns 2 --seed 20261213 --root <版> --json <出力>
//     見る数は「演奏1」「演奏2」の 描画 − buf。揺れが数MBあるので、2つの版を交互に5回以上
//   CUT … 配る JS の中だけ文を差し替えて、部品を1つずつ切って比べる(ファイルは書き換えない)
// 落ちる件・道順ごとの同時計測(2026-12-13・台帳 r1210-002 追記6)のビートクエスト担当の台本。
//   ビートクエスト(公開前)を、手元で公開の印 BEAT_QUEST_RELEASE を入れた状態で、
//   「クエストの画面(地図) → 物語の一覧 → 装備 → 遠征(手下戦 → 落とし物 → 次の戦い … ボス戦) → 結果 → 戻る」を
//   1つのページのまま --mins 分くり返し、10秒ごとにメモリを測る。
//
//   (2026-12-13 docs/progress/crash-routes-2026-12-13/quest/ から tools/mode/ へ移した。夜の比べ beat-quest-perf-nightly.js が使う)
//   node tools/mode/beat-quest-route-measure.js --device android|iphone [--mins 20] [--cpu 4]
//        [--root <配信フォルダの親(既定はこのリポジトリ)>] [--json <出力>] [--no-release]
//
// 物差しは tools/run/repeat-memory-measure.js と同じ(道具は書き換えない)。道具の関数を文字のまま読み込んで使う:
//   infra(memory-infra の描画・GPU の置き場)・pageCounters(生きている AudioBuffer / new Image / setInterval の数え)
//   技の短い譜面を叩く手は tools/mode/beat-quest-turn-shots.js の HANDS(本物の時間で流す。仮想の時間は使わない)
// 列: 秒・画面・JS(使用中)・全体(描画+GPU+本体の private footprint)・絵の展開(cc/image_memory)・
//     音の展開(生きている AudioBuffer の MB と buffer 区画)・部品・画像の枚数(<img> と JS が握る new Image)
// 通信は全部止める(本物の Supabase へ書かない)。保存データ(mh_*)は測るブラウザの中だけ
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const { eventStorySeed, beatQuestTutorialAllSeed } = require(path.join(__dirname, '..', 'boot', 'quiet-boot-seed'));
const REPO = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DEVICE = opt('--device', 'iphone');
// --cycles N … 遠征 N 回で終える / --max-turns N … 番を N 回したら終える(枝どうしを同じ量で比べるとき。時間の上限は --mins のまま)
const MAX_CYCLES = Number(opt('--cycles', '0')) || 0, MAX_TURNS = Number(opt('--max-turns', '0')) || 0;
const MINS = Number(opt('--mins', MAX_CYCLES || MAX_TURNS ? '60' : '20'));
const CPU = Number(opt('--cpu', '4'));
const ROOT = path.resolve(opt('--root', REPO));
const JSON_OUT = opt('--json', '');
const RELEASE = !args.includes('--no-release'), SONGS = args.includes('--songs');
const DEV = DEVICE === 'android' ? { viewport: { width: 707, height: 739 }, deviceScaleFactor: 2.63 } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3 };
const PORT = 8000 + Math.floor(Math.random() * 900);
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(REPO, 'tools', 'node_modules', 'playwright')); }

// ── 道具の関数を読み込む(書き換えない・文字を切り出して評価する) ──
const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const cut = (text, head, tail) => { const a = text.indexOf(head); if (a < 0) throw new Error(`見つからない: ${head}`); const b = text.indexOf(tail, a); return text.slice(a, b + tail.length); };
const RMM = src('tools/run/repeat-memory-measure.js');
const pageCounters = new Function(`${cut(RMM, 'const pageCounters = () => {', '\n};')}; return pageCounters;`)();
// infra は道具の旗(ALL_ALLOC など)を見るので、旗を偽で渡す。全体のメモリ(private footprint)はここで足す
const infraTool = new Function('ALL_ALLOC', 'IMG_KEYS', 'IMG_LIST', `${cut(RMM, 'const infra = async (browser) => {', '\n  return out;\n};')}; return infra;`)(false, false, false);
const TS = src('tools/mode/beat-quest-turn-shots.js');
// ★turn-shots の HANDS は番ごとにページを閉じる前提で、rAF の step を止めない。1つのページで続けると、演奏ごとに step が残って
//   演奏の画面(area)と焼いた canvas を握り続け、計測の見かけの増えになる(2026-12-13 ヒープの写しの鎖で確かめた)。
//   読み込んだ写しの中だけ「演奏の画面が外れたら止める」に変える(道具の本体は書き換えない)
const HANDS_SRC = cut(TS, 'const HANDS = ([from, notesIn]) => {', '\n};');
const HANDS_STOP = '    requestAnimationFrame(step);\n  };';
if (!HANDS_SRC.includes(HANDS_STOP)) throw new Error('HANDS の止め所が見つからない');
const HANDS = new Function(`${args.includes('--hands-leak') ? HANDS_SRC : HANDS_SRC.replace(HANDS_STOP, '    if (area.isConnected) requestAnimationFrame(step);\n  };')}; return HANDS;`)();

// 全体のメモリ: memory-infra の process_totals(プロセスごとの private footprint)を種類ごとに足す
const totals = async (browser) => {
  const cdp = await browser.newBrowserCDPSession(); const ev = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value || []) ev.push(x); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'background' }).catch(() => {});
  await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => {});
  const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name' && e.args) names[e.pid] = e.args.name;
  const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0;
  const by = {};
  for (const e of ev) { const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !d.process_totals) continue; const p = String(names[e.pid] || ''); const k = /Renderer/.test(p) ? 'rend' : /GPU/.test(p) ? 'gpuP' : /Browser/.test(p) ? 'brow' : 'other'; by[k] = (by[k] || 0) + hex(d.process_totals.private_footprint_bytes || d.process_totals.resident_set_bytes); }
  const mb = (v) => Math.round((v || 0) / 1048576);
  return { all: mb((by.rend || 0) + (by.gpuP || 0) + (by.brow || 0)), rend: mb(by.rend), gpuP: mb(by.gpuP), brow: mb(by.brow) };
};

// --alloc: GC 後の回ごとに、描画と GPU のプロセスの置き場を3段目まで出す(始めからの増えの大きい順)。どの置き場が増えたかを見る
const ALLOC = args.includes('--alloc');
// --retainers <印>: はがれた部品にこの印が出たら1回だけ、握っている鎖を出す(repeat-memory-measure の retainerChain をそのまま使う)
const RETAINERS = opt('--retainers', '');
const NO_DOM = args.includes('--no-dom');
// --chain-all: 鎖の途中に document が入る物も出す(道具は「画面に付いている部品」として外すが、React の木の古い控えから握られる物もそこを通る)。読み込んだ写しの中だけ変える
const CHAIN_ALL = args.includes('--chain-all');
const chainSrc = cut(RMM, 'const retainerChain = async () => {', '\n  };').replace('const retainerChain = ', '').replace(/;$/, '');
const retainerChain = new Function('cdp', 'RETAINERS', `return (${CHAIN_ALL ? chainSrc.replace("if (out.some((x) => /<html|HTMLDocument|:Document/.test(x))) continue;", '') : chainSrc})();`);
const allocTop = async (browser) => {
  const cdp = await browser.newBrowserCDPSession(); const ev = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value || []) ev.push(x); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => {});
  await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => {});
  const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name' && e.args) names[e.pid] = e.args.name;
  const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0;
  const out = {};
  for (const e of ev) {
    const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !d.allocators) continue;
    const p = /Renderer/.test(String(names[e.pid])) ? 'R' : /GPU/.test(String(names[e.pid])) ? 'G' : ''; if (!p) continue;
    for (const [k, a] of Object.entries(d.allocators)) { if (k.split('/').length > 3 || !a.attrs || !a.attrs.size) continue; const key = `${p}:${k.replace(/0x[0-9a-f]+/g, '*')}`; out[key] = (out[key] || 0) + hex(a.attrs.size.value) / 1048576; }
  }
  return out;
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    if (process.env.CUT && path.extname(file) === '.js') { let t = fs.readFileSync(file, 'utf8'); for (const c of process.env.CUT.split(';;')) { const [x, y] = c.split('=>>'); if (t.includes(x)) { console.log('切った: ' + x.slice(0, 50)); t = t.split(x).join(y); } } res.end(t); return; }
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

// 測るブラウザの中の準備(repeat-memory-measure の seedPage と beat-quest-turn-shots の INIT から、測りに要る物だけ)
const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_intro_done', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_assistant_selected_v1', 'mua');
  put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_dungeon_intro_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
  put('mh_rhythm_hell_story_seen_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
  if (!localStorage.getItem('mh_beat_quest_preview_proto')) localStorage.setItem('mh_beat_quest_preview_proto', '1');
  // 最初の相棒は選び、第1〜3話を済ませた端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)。
  //   第1話が済んでいないと、開いた時に入口を出さず第1話の始まりへ入る(初めての人の流れ・12/15)ので、遠征の道順を測れない(夜の比べが「番0」で止まった・12/17)。
  //   比べる元の版が 12/17 の全員1から(_v2)より前でも同じ端末にするため、_v1 と _v2 の両方に書く(測るブラウザの中だけ)
  for (const v of ['v1', 'v2']) {
    localStorage.setItem(`mh_beat_quest_starter_${v}`, JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }));
    localStorage.setItem(`mh_beat_quest_story_${v}`, JSON.stringify({ v: 1, started: [1, 2, 3], cleared: [1, 2, 3] }));
  }
  // 公開(12/31)からは別のキー(mh_beat_quest_open_*)を読む。無いと、初めての人として第1話へ入り、遠征に出られない(夜の比べが元も先も「番0」・2027-01-02)。演奏から戻っても上書きしないよう、無い時だけ書く
  const open = (k, v) => { if (!localStorage.getItem(`mh_beat_quest_open_${k}`)) put(`mh_beat_quest_open_${k}`, v); };
  open('starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }); open('story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2, 3] });
  window.__mhSupabaseStubbed = true;
  // 技の短い譜面の曲の時計: 鳴り始めた区間の頭から、本物の時間で進む時計に置き換える(turn-shots と同じ。loop にはしない)
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && document.querySelector('[data-rhythm-play-area]')) window.__mhSongCtx = this.context; if (this.buffer && this.buffer.duration > 30 && document.querySelector('[data-rhythm-play-area]')) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; } return start.apply(this, a); };
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(s.ctx) / 1000 : 0; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset) + lat }; return true; };
};

const screenOf = () => {
  const q = (s) => !!document.querySelector(s);
  if (q('[data-rhythm-play-area]')) return '演奏';
  if (q('[data-beat-quest-gear]')) return '装備';
  if (q('[data-beat-quest-story-sheet]')) return '物語の一覧';
  if (q('[data-beat-quest-drops]')) return '落とし物';
  if (q('[data-beat-quest-over]')) return '結果';
  if (q('[data-beat-quest-battle]')) return '戦い';
  if (q('[data-beat-quest]')) return 'クエスト';
  if (q('[data-rhythm-hub]')) return '入口まとめ';
  if (q('main.mh-home-scene')) return 'HOME';
  return '?';
};

(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  // --ua … 端末名(UA)もスマホにする(音の区切り鳴らしは端末名で決まる。無いとパソコン扱いで丸ごと広げる)
  const UA = !args.includes('--ua') ? null : DEVICE === 'android'
    ? 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
    : 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  const ctx = await browser.newContext({ ...DEV, isMobile: true, hasTouch: true, ...(UA ? { userAgent: UA } : {}) });
  const page = await ctx.newPage();
  let crashed = null; const t0 = Date.now(); const sec = () => Math.round((Date.now() - t0) / 1000);
  page.on('crash', () => { crashed = crashed || `${sec()}秒`; });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  // 読み込んだ物(音・絵)を時刻つきで控える(跳ねた瞬間に何を取ってきたかを見る)
  const loads = [];
  page.on('requestfinished', async (r) => { const u = r.url(); if (!/\.(m4a|mp3|png|jpg|webp)(\?|$)/.test(u)) return; let size = 0; try { const rs = await r.response(); size = Number((rs && rs.headers()['content-length']) || 0) || (await r.sizes()).responseBodySize; } catch (e) {} loads.push({ t: sec(), u: u.replace(/^https?:\/\/[^/]+\/monster-hero\//, ''), kb: Math.round(size / 1024) }); });
  // --seed N … 測るブラウザの中だけ Math.random を決まった種から出す(2つの版で同じ敵・同じ曲の戦いにして比べる・夜の比べ)
  const SEED = Number(opt('--seed', '0')) || 0;
  if (SEED) await page.addInitScript((seed) => { let a = seed >>> 0; Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, SEED);
  await page.addInitScript(INIT);
  // お話の既読の共通の種(手で書いた種のあとに入れる。新しいお話が増えても HOME で先に流れない・tools/boot/quiet-boot-seed-coverage-check.js ④)
  await page.addInitScript(eventStorySeed());
  await page.addInitScript(beatQuestTutorialAllSeed()); // 遊び方の案内は全部見た事に・入口の題の画面(つづきから)は出さない。残ると入口まとめが開かない(2027-01-02)
  await page.addInitScript(pageCounters);
  // 長い仕事(50ms 超)を時刻・長さ・演奏中かで控える(夜の比べ beat-quest-perf-nightly.js が読む)。__mhPresses … 技を押した時刻
  await page.addInitScript(() => { window.__mhLT = []; window.__mhPresses = []; try { new PerformanceObserver((l) => { const play = document.querySelector('[data-rhythm-play-area]') ? 1 : 0; for (const e of l.getEntries()) window.__mhLT.push([Math.round(e.startTime), Math.round(e.duration), play]); }).observe({ type: 'longtask' }); } catch (e) { /* 数えられない */ } });
  // 作られた <canvas> の描き方の数(webgl / 2d)。演奏の画面が回ごとに新しい描き方を作って放さないかを見る
  await page.addInitScript(() => { const ce = Document.prototype.createElement; window.__mhCanvasMade = 0; Document.prototype.createElement = function (t, ...a) { if (String(t).toLowerCase() === 'canvas') window.__mhCanvasMade += 1; return ce.call(this, t, ...a); }; });
  await page.addInitScript(() => { const c = window.__mhCtxCount = { webgl: 0, '2d': 0, other: 0 }; const g = HTMLCanvasElement.prototype.getContext; const seen = new WeakSet(); HTMLCanvasElement.prototype.getContext = function (t, ...a) { const x = g.call(this, t, ...a); if (x && !seen.has(x)) { seen.add(x); const k = /webgl/.test(t) ? 'webgl' : t === '2d' ? '2d' : 'other'; c[k] += 1; const st = (new Error().stack || '').split('\n').slice(2, 5).map((l) => l.trim().replace(/https?:\/\/[^/]+\/monster-hero\//, '')).join(' < '); const w = window.__mhCtxWhere = window.__mhCtxWhere || {}; w[`${k} ${this.width}x${this.height} ${st}`] = (w[`${k} ${this.width}x${this.height} ${st}`] || 0) + 1; } return x; }; });
  if (RELEASE) await page.route('**/game-system.compiled.js*', async (route) => { const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_RELEASE = false;'; if (!body.includes(a) && !body.includes('const BEAT_QUEST_RELEASE = true;')) console.log('差し替えが当たらない: BEAT_QUEST_RELEASE'); body = body.replace(a, 'const BEAT_QUEST_RELEASE = true;'); await route.fulfill({ response: res, body }); });
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');

  const rows = [];
  let busy = false;
  const sample = async (label, gc = false) => {
    if (crashed || busy) return null; busy = true;
    try {
      if (gc) { await cdp.send('Runtime.discardConsoleEntries').catch(() => {}); await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(400); await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(400); }
      const m = Object.fromEntries(((await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics || []).map((x) => [x.name, x.value]));
      const p = await page.evaluate((so) => ({ scr: (0, eval)(`(${so})`)(), imgN: document.images.length, canvas: document.querySelectorAll('canvas').length, media: document.querySelectorAll('audio,video').length,
        abN: window.__mhLiveAudio ? window.__mhLiveAudio.n : null, abMB: window.__mhLiveAudio ? Math.round(window.__mhLiveAudio.bytes / 1048576) : null,
        iv: window.__mhLiveIntervals ? window.__mhLiveIntervals.size : null, imLive: window.__mhLiveImages ? window.__mhLiveImages.n : null,
        keep: (() => { try { return typeof imageKeepAlive === 'object' && imageKeepAlive.size ? imageKeepAlive.size() : null; } catch (e) { return null; } })(),
        carry: (() => { try { return typeof BEAT_QUEST_CARRY === 'object' ? BEAT_QUEST_CARRY.count : null; } catch (e) { return null; } })(),
        js: Math.round(performance.memory.usedJSHeapSize / 1048576) }), screenOf.toString()).catch(() => ({}));
      const inf = await infraTool(browser).catch(() => ({}));
      const tot = await totals(browser).catch(() => ({}));
      const r = { t: sec(), label, gc, ...p, ...inf, ...tot, nodes: m.Nodes, listeners: m.JSEventListeners };
      if (gc && ALLOC) {
        const a = await allocTop(browser).catch(() => ({})); const base = sample.base || (sample.base = a);
        const diff = Object.entries(a).map(([k, v]) => [k, v - (base[k] || 0), v]).filter((x) => Math.abs(x[1]) >= 5).sort((x, y) => y[1] - x[1]).slice(0, 18);
        console.log(`      置き場の増え(始めから): ${diff.map(([k, d, v]) => `${k} +${Math.round(d)}(${Math.round(v)})`).join(' / ')}`);
        r.allocDiff = diff;
        // --no-dom: 開発ツールの DOM の見張りを起こさない(DOM.getDetachedDomNodes を呼ぶと InspectorDOMAgent が部品を握り、はがれた部品が残って見える)
        const res = NO_DOM ? null : await cdp.send('DOM.getDetachedDomNodes').catch(() => null);
        if (res && res.detachedNodes) {
          const cnt = (n) => 1 + (n.children || []).reduce((t, c) => t + cnt(c), 0);
          const keyOf = (n) => { for (let x = n, d = 0; x && d < 4; x = (x.children || [])[0], d++) { const at = x.attributes || []; for (let k = 0; k < at.length; k += 2) if (/^data-|^class$/.test(at[k])) return `${x.localName}[${at[k]}${at[k] === 'class' ? '=' + String(at[k + 1]).slice(0, 30) : ''}]`; } return n.localName || n.nodeName; };
          const by = {}; let total = 0;
          for (const d of res.detachedNodes) { const k = keyOf(d.treeNode); const c = cnt(d.treeNode); total += c; const e = by[k] = by[k] || { roots: 0, nodes: 0 }; e.roots += 1; e.nodes += c; }
          r.detached = total;
          console.log(`      はがれた部品 ${res.detachedNodes.length} 本・${total} 個: ${Object.entries(by).sort((x, y) => y[1].nodes - x[1].nodes).slice(0, 8).map(([k, e]) => `${k} ${e.roots}本/${e.nodes}個`).join(' / ')}`);
        }
        if (!NO_DOM) await cdp.send('DOM.disable').catch(() => {});
        r.ctxCount = await page.evaluate(() => window.__mhCtxCount).catch(() => null);
        console.log(`      作られた描き方: ${JSON.stringify(r.ctxCount)}`);
        const where = await page.evaluate(() => window.__mhCtxWhere || {}).catch(() => ({}));
        for (const [k, n] of Object.entries(where).sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log(`        ×${n} ${k.slice(0, 400)}`);
        if (RETAINERS && !sample.retained && ((r.detached || 0) > 1000 || (NO_DOM && r.nodes > 5000))) { sample.retained = true; await retainerChain(cdp, RETAINERS).catch((e) => console.log(`      鎖を出せない: ${String(e.message).slice(0, 120)}`)); }
      }
      rows.push(r);
      console.log(`${String(r.t).padStart(5)}s ${String(r.scr).padEnd(6)} ${label.padEnd(10)}${gc ? '(GC後)' : ''} JS ${r.js} 全体 ${r.all}(描画 ${r.rend} GPU ${r.gpuP} 本体 ${r.brow}) 絵 ${r.img} 層 ${r.tile} buf ${r.buf} 音 ${r.abN}本 ${r.abMB}MB 部品 ${r.nodes} 監視 ${r.listeners} img ${r.imgN} Image ${r.imLive} 握る絵 ${r.keep} canvas ${r.canvas} media ${r.media} interval ${r.iv} 預かり ${r.carry}`);
      return r;
    } finally { busy = false; }
  };
  // 10秒ごとの表(GC しない・ふだんの遊び方と同じ)
  let curLabel = '起動';
  const ticker = SONGS ? 0 : setInterval(() => { sample(curLabel).catch(() => {}); }, 10000);

  const clickSel = (s) => page.evaluate((x) => { const b = document.querySelector(x); if (!b || b.disabled) return false; b.click(); return true; }, s).catch(() => false);
  const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, s).catch(() => false);
  const closeOverlays = async () => {
    for (let i = 0; i < 24; i++) {
      const closed = await page.evaluate(() => {
        const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select],[data-rhythm-play-area],[data-rhythm-pause-menu],[data-beat-quest-gear],[data-beat-quest-story-sheet]');
        const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
        if (b) { b.click(); return true; }
        const dialog = document.querySelector('[role="dialog"]');
        if (dialog && !mine(dialog)) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
        return false;
      }).catch(() => false);
      if (!closed) break;
      await page.waitForTimeout(400);
    }
  };
  const has = (s) => page.evaluate((x) => !!document.querySelector(x), s).catch(() => false);
  const waitSel = (s, ms = 20000) => page.locator(s).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);

  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await passTitle(page, { timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
  await page.waitForTimeout(2500); await closeOverlays();
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.waitForTimeout(4000);
  await sample('HOME', true);
  // --raid-idle … レイドのイベントの画面(足あとの RAID_JACK)に何もせず --mins 分いる(2026-12-14・落ちた記録の最多)。
  //   入口はデバッグのレイドの入口(tools/run/repeat-memory-measure.js の openDebugRaid と同じ道)。1分ごとに GC のあとも測る
  if (args.includes('--raid-idle')) {
    curLabel = 'イベントへ';
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
    await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
    await page.locator('[data-raid-fight-tier]').first().waitFor({ timeout: 20000 });
    curLabel = 'イベント';
    await sample('イベント(最初)', true);
    const until = Date.now() + MINS * 60000;
    while (Date.now() < until) { await page.waitForTimeout(60000); await sample('イベント(1分ごと)', true); }
    clearInterval(ticker);
    const held = await page.evaluate(() => { try { return typeof MEM_HELD === 'object' ? MEM_HELD.list() : null; } catch (e) { return null; } }).catch(() => null);
    if (held) console.log('持ち物(MEM_HELD): ' + held.map((x) => `${x.name} ${x.mb}MB`).join('・'));
    console.log(`イベントの画面に ${MINS} 分・ページのエラー ${errors.length}`);
    if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ device: DEVICE, dev: DEV, mins: MINS, cpu: CPU, root: ROOT, mode: 'raid-idle', held, errors, rows }));
    await browser.close(); server.close(); return;
  }
  curLabel = '入口';
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
  await waitSel('[data-rhythm-mode-hub]', 40000); await closeOverlays();
  await clickSel('[data-rhythm-mode-hub]');
  await waitSel('[data-rhythm-hub]'); await closeOverlays();
  await clickSel('[data-rhythm-hub-quest]');
  // 開けないまま進むと「番0」の数字だけが残り、道具が止まったのか版が壊れたのか分からない。どの画面で止まったかを書いて、測れなかった事にする
  if (!(await waitSel('[data-beat-quest-start]'))) throw new Error(`クエストの画面が開かない(いまの画面 ${await page.evaluate(screenOf).catch(() => '?')}・見出し ${await page.evaluate(() => [...document.querySelectorAll('h1,h2,[role="dialog"]')].map((x) => (x.innerText || '').trim().slice(0, 20)).filter(Boolean).slice(0, 4).join(' / ')).catch(() => '?')})`);
  await closeOverlays();
  await sample('クエスト(最初)', true);

  // 技の短い譜面を本物の時間で叩く
  // --entry: 番ごとに、演奏に入る直前と、入って曲が鳴り始めた直後を測って差を出す(演奏に入る瞬間の山・2026-12-13 直しの前後の比べ)
  const ENTRY = args.includes('--entry'); const entries = []; let playMs = 0;
  const PROFILE = opt('--profile', ''); const profiles = [];
  if (PROFILE) { await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 }); }
  const entryPoint = async () => {
    const inf = await infraTool(browser).catch(() => ({})); const tot = await totals(browser).catch(() => ({}));
    const c = await page.evaluate(() => window.__mhCanvasMade || 0).catch(() => 0);
    const au = await page.evaluate(() => { try { const d = Audio_.diagnose(); return { n: d.decodeCount, mb: d.decodedMB, songs: d.songBufferNames }; } catch (e) { return null; } }).catch(() => null);
    return { rendNoBuf: (tot.rend || 0) - (inf.buf || 0), all: tot.all || 0, malloc: inf.malloc || 0, img: inf.img || 0, gpuP: tot.gpuP || 0, ctx2d: c, au };
  };
  const playOne = async () => {
    const pre = ENTRY ? await entryPoint() : null;
    const dirs = await page.evaluate(() => {
      try {
        const st = BEAT_QUEST_STORE.get().battle; const now = beatQuestTurnNow(st); if (!now) return [];
        let tech = null; const foe = now.who === 'foe';
        if (foe) tech = beatQuestFoeTechNow(st);
        else { const m = st.members[now.i]; const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX; tech = m.techs.map((id) => beatQuestTechById(m.sp, id)).find((t) => t && beatQuestTechCost(t) <= g) || null; }
        const ts = tech ? beatQuestTechSong(tech, { songId: st.songId }, st.tier, foe, 'HARD', !!(foe && st.foe.drained)) : null;
        return ts ? ts.chart.notes.filter((n) => n.flickDir).map((n) => [n.timeMs, n.subLane, n.flickDir]) : [];
      } catch (e) { return []; }
    }).catch(() => []);
    await page.evaluate(() => { window.__mhSong = null; window.__mhFrozen = null; (window.__mhPresses = window.__mhPresses || []).push(Math.round(performance.now())); (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]') || document.querySelector('[data-beat-quest-rest]')).click(); });
    if (!(await waitSel('[data-rhythm-play-area]', 30000))) return 'no-play';
    const playFrom = Date.now(); // 演奏していた時間(長い仕事の割合を出す・夜の比べ)
    if (PROFILE) await cdp.send('Profiler.start').catch(() => {}); // --profile: 演奏の間だけ CPU の記録を取る(版どうしで何が増えたかを見る)
    curLabel = '演奏';
    // 区切って鳴らす曲(スマホの端末名・約20秒ずつ)は上の口が立たない。ゲームの曲の時刻(rhythmSongMs)から同じ形を作る
    const ok = await page.waitForFunction(() => {
      if (window.__mhSong) return true;
      const h = window.__mhTestHooks, c = window.__mhSongCtx; const ms = h && h.rhythmSongMs ? h.rhythmSongMs() : null;
      if (!c || !(ms > 0)) return false;
      const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(c) / 1000 : 0;
      window.__mhSong = { ctx: c, t: c.currentTime, offset: ms / 1000 + lat, chunked: true }; return true;
    }, null, { timeout: 60000, polling: 50 }).then(() => true).catch(() => false);
    if (!ok) { await page.waitForSelector('[data-rhythm-play-area]', { state: 'detached', timeout: 120000 }).catch(() => {}); return 'no-song'; }
    const info = await page.evaluate(() => { const s = window.__mhSong; const q = (window.__mhTestHooks && window.__mhTestHooks.rhythmNotes ? window.__mhTestHooks.rhythmNotes() : []); return { offset: s.offset, notes: q.map((n) => JSON.parse(JSON.stringify(n))) }; });
    const from = info.offset + 0.2;
    await page.evaluate((s) => window.__mhFreezeSong(s), from);
    if (SONGS) { await page.waitForTimeout(1500); await sample('演奏' + turns, true); }
    await closeOverlays();
    for (const n of info.notes) { const d = dirs.find(([t, sub]) => Math.abs(t - n.timeMs) < 2 && sub === n.subLane); if (d) { n.flickDir = d[2]; n.type = 'FLICK'; } }
    await page.evaluate(HANDS, [from, info.notes]).catch(() => {});
    if (ENTRY) { await page.waitForTimeout(1200); const post = await entryPoint(); const e = { t: sec(), dRend: post.rendNoBuf - pre.rendNoBuf, dAll: post.all - pre.all, dMalloc: post.malloc - pre.malloc, dImg: post.img - pre.img, dGpuP: post.gpuP - pre.gpuP, canvas: post.ctx2d - pre.ctx2d, rendAt: post.rendNoBuf, decN: post.au && pre.au ? post.au.n - pre.au.n : null, decMB: post.au && pre.au ? post.au.mb - pre.au.mb : null, songs: post.au ? post.au.songs : null }; entries.push(e); console.log(`      演奏に入る瞬間: 描画−buf ${e.dRend >= 0 ? '+' : ''}${e.dRend}MB(入った直後 ${e.rendAt}MB)・全体 ${e.dAll >= 0 ? '+' : ''}${e.dAll}・malloc ${e.dMalloc >= 0 ? '+' : ''}${e.dMalloc}・絵 ${e.dImg >= 0 ? '+' : ''}${e.dImg}・GPU ${e.dGpuP >= 0 ? '+' : ''}${e.dGpuP}・2Dの canvas ${e.canvas} 枚・音を解いた ${e.decN} 回 ${e.decMB}MB ${JSON.stringify(e.songs)}`); }
    await page.waitForSelector('[data-rhythm-play-area]', { state: 'detached', timeout: 180000 }).catch(() => {});
    playMs += Date.now() - playFrom;
    if (PROFILE) { const r = await cdp.send('Profiler.stop').catch(() => null); if (r && r.profile) profiles.push(r.profile); }
    await page.evaluate(() => { window.__mhFrozen = null; }).catch(() => {});
    curLabel = '戦い';
    await waitSel('[data-beat-quest-battle]', 30000);
    await page.waitForTimeout(3500); // 戻ってからの攻撃の場面
    return 'ok';
  };

  const endAt = t0 + MINS * 60000;
  let cycle = 0, turns = 0, wins = 0, losses = 0, stuck = 0;
  while (Date.now() < endAt && !crashed && !(MAX_CYCLES && cycle >= MAX_CYCLES) && !(MAX_TURNS && turns >= MAX_TURNS)) {
    cycle += 1;
    // 地図(クエストの画面) → 物語の一覧
    curLabel = '物語の一覧';
    // 物語: #9859 から窓ではなく地図の画面(data-beat-quest-map)。「クエストへ」で戻る。古い版(窓)にもそのまま対応
    if (!SONGS && await clickSel('[data-beat-quest-story-open]')) {
      await page.waitForTimeout(1200);
      if (await has('[data-beat-quest-map]')) { await page.waitForTimeout(2500); await clickText('クエストへ'); await page.waitForTimeout(1200); }
      else { await waitSel('[data-beat-quest-story-sheet]', 10000); await page.waitForTimeout(2500); await clickText('^(閉じる|とじる|×|✕)$') || await page.keyboard.press('Escape'); await page.waitForTimeout(800); if (await has('[data-beat-quest-story-sheet]')) await page.evaluate(() => { const s = document.querySelector('[data-beat-quest-story-sheet]'); const b = s && (s.querySelector('header button') || s.querySelector('button')); if (b) b.click(); }); await page.waitForTimeout(800); }
    }
    // 装備(持ち物があれば、1つ目を付けてみる)
    curLabel = '装備';
    if (!SONGS && await clickSel('[data-beat-quest-gear-open]')) {
      await waitSel(':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])', 10000); await page.waitForTimeout(1500);
      await clickSel('[data-beat-quest-gear-slot]'); await page.waitForTimeout(1500);
      await clickSel('[data-beat-quest-gear-item]'); await page.waitForTimeout(1500);
      for (let i = 0; i < 4 && (await has('[data-beat-quest-gear]')); i++) { await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-gear] header.mh-screen-head > button') || [...document.querySelectorAll('[data-beat-quest-gear] button')].find((x) => /^(←|戻る|閉じる)/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); }).catch(() => {}); await page.waitForTimeout(900); }
    }
    await closeOverlays();
    // 遠征に出る
    curLabel = 'クエスト';
    if (!(await clickSel('[data-beat-quest-start]'))) { console.log(`  回${cycle}: 遠征に出られない(画面 ${await page.evaluate(screenOf).catch(() => '?')})`); stuck += 1; if (stuck > 3) break; await page.waitForTimeout(3000); continue; }
    if (!(await waitSel('[data-beat-quest-battle]', 30000))) { stuck += 1; continue; }
    curLabel = '戦い';
    for (let k = 0; k < 200 && Date.now() < endAt + 15 * 60000 && !crashed && !(MAX_TURNS && turns >= MAX_TURNS); k++) {
      await page.waitForTimeout(800);
      if (await has('[data-beat-quest-drops]')) { curLabel = '落とし物'; await page.waitForTimeout(1500); await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled'); if (b) b.click(); else { const s = document.querySelector('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]'); if (s) s.click(); } }); await page.waitForTimeout(1200); continue; }
      if (await has('[data-beat-quest-next]')) { curLabel = '結果'; wins += 1; await page.waitForTimeout(1500); await clickSel('[data-beat-quest-next]'); curLabel = '戦い'; await page.waitForTimeout(2000); continue; }
      if (await has('[data-beat-quest-close]')) { curLabel = '結果'; const txt = await page.evaluate(() => (document.querySelector('[data-beat-quest-over]') || {}).innerText || ''); if (/遠征成功|撃破/.test(txt)) wins += 1; else losses += 1; await page.waitForTimeout(2500); await clickSel('[data-beat-quest-close]'); await page.waitForTimeout(1500); break; }
      if ((await has('[data-beat-quest-attack]:not([disabled])')) || (await has('[data-beat-quest-guard]'))) { turns += 1; if (SONGS) { console.log(`  番${turns}: ${await playOne()}`); continue; } await page.evaluate(async () => { const b = BEAT_QUEST_STORE.get().battle; if (!b || b.over) return; const now = beatQuestTurnNow(b); let techId = null; if (now && now.who === 'ally') { const m = b.members[now.i], g = Number.isFinite(m.guts) ? m.guts : 100, t = (m.techs || []).map((id) => beatQuestTechById(m.sp, id, m)).filter((x) => x && beatQuestTechCost(x) <= g).sort((x, y) => y.power - x.power)[0]; techId = t ? t.id : null; } await beatQuestTurnDone({ judgments: { MARVELOUS: 20, GREAT: 6, MISS: 14 }, fullCombo: false, cleared: true, precise: 8 }, { turn: true, techId }); }); await page.waitForTimeout(4500); continue; }
      if (await has('[data-beat-quest-rest]')) { await clickSel('[data-beat-quest-rest]'); await page.waitForTimeout(1500); continue; }
      await closeOverlays();
    }
    await sample('戦いの終わり', true); await page.evaluate(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await page.waitForTimeout(3000);
    await waitSel('[data-beat-quest]', 15000);
    await closeOverlays();
    curLabel = 'クエスト';
    await sample(`回${cycle}の後`, true);
    console.log(`  回${cycle} 終わり: 番 ${turns}・勝ち ${wins}・負け ${losses}・${sec()}秒`);
  }
  clearInterval(ticker);
  while (busy) await page.waitForTimeout(200);
  if (!crashed) await sample('終わり', true);
  // 読み込んだ物のまとめ
  const byFile = {}; for (const l of loads) { const e = byFile[l.u] = byFile[l.u] || { n: 0, kb: l.kb, first: l.t }; e.n += 1; }
  const top = Object.entries(byFile).sort((a, b) => b[1].kb * b[1].n - a[1].kb * a[1].n).slice(0, 25);
  console.log(`読み込んだ音・絵 ${loads.length} 回・${Object.keys(byFile).length} 種(大きい順):`);
  for (const [u, e] of top) console.log(`  ${String(e.kb).padStart(6)}KB ×${e.n} 初回 ${e.first}s ${u}`);
  { const d = await page.evaluate(() => { try { const x = Audio_.diagnose(); return { forced: x.forcedSongMB, se: x.seBufferMB, seN: x.seBufferCount, kept: x.keptAudioMB }; } catch (e) { return null; } }).catch(() => null); if (d) console.log(`終わりの音: 区切った曲の中身 ${d.forced ?? '(数えない版)'}MB・効果音 ${d.seN ?? '?'}本 ${d.se ?? '?'}MB・持っている音 ${d.kept}MB`); }
  console.log(`道順: ${cycle} 回の遠征・番 ${turns}・勝ち ${wins}・負け ${losses}${crashed ? `・落ちた ${crashed}` : ''}・ページのエラー ${errors.length}${errors.length ? `(${[...new Set(errors)].slice(0, 3).join(' / ')})` : ''}`);
  if (ENTRY && entries.length) { const avg = (k) => Math.round(entries.reduce((t, e) => t + e[k], 0) / entries.length * 10) / 10; const mx = (k) => Math.max(...entries.map((e) => e[k]));
    console.log(`演奏に入る瞬間(${entries.length} 回): 描画−buf 平均 +${avg('dRend')}MB・最大 +${mx('dRend')}MB / malloc 平均 +${avg('dMalloc')}MB・最大 +${mx('dMalloc')}MB / 入った直後の描画−buf 最大 ${mx('rendAt')}MB / 2Dの canvas 平均 ${avg('canvas')} 枚・合計 ${entries.reduce((t, e) => t + e.canvas, 0)} 枚`); }
  // 長い仕事のまとめ: 演奏中の合計・技を押した直後(押してから 100ms 以内に始まった物)の長さ
  const ltRaw = await page.evaluate(() => ({ lt: window.__mhLT || [], presses: window.__mhPresses || [] })).catch(() => ({ lt: [], presses: [] }));
  const lt = { play: { n: 0, ms: 0, max: 0 }, other: { n: 0, ms: 0, max: 0 }, press: [], playSec: Math.round(playMs / 1000) };
  for (const [at, d, play] of ltRaw.lt) { const k = play ? lt.play : lt.other; k.n += 1; k.ms += d; k.max = Math.max(k.max, d); }
  for (const p of ltRaw.presses) { const hit = ltRaw.lt.filter(([at]) => at >= p - 5 && at <= p + 100); lt.press.push(hit.length ? Math.max(...hit.map((x) => x[1])) : 0); }
  console.log(`長い仕事: 演奏中 ${lt.play.n} 回 ${lt.play.ms}ms(演奏 ${lt.playSec}秒の ${lt.playSec ? Math.round(lt.play.ms / lt.playSec / 10) : '-'}%・最長 ${lt.play.max}ms)・演奏の外 ${lt.other.n} 回 ${lt.other.ms}ms / 技を押した直後 ${lt.press.length} 回・中央 ${lt.press.length ? [...lt.press].sort((a, b) => a - b)[lt.press.length >> 1] : '-'}ms・最長 ${lt.press.length ? Math.max(...lt.press) : '-'}ms`);
  if (PROFILE) fs.writeFileSync(PROFILE, JSON.stringify(profiles));
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ lt, entries, device: DEVICE, dev: DEV, mins: MINS, cpu: CPU, root: ROOT, release: RELEASE, cycle, turns, wins, losses, crashed, errors: [...new Set(errors)].slice(0, 10), rows, loads }, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
