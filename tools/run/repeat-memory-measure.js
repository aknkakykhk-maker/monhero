#!/usr/bin/env node
// 同じ遊び方を何回も続けて、描画のプロセス全体のメモリが「回ごとに戻るか・階段のように増え続けるか」を測る
// (2026-12-10 r1210-002 社長「この程度でメモリ不足って違和感ある。もっと根本的な部分な気がする」)。
//
//   node tools/run/repeat-memory-measure.js --flow gs|beat|nav [--n 8] [--cpu 4] [--secs 90] [--mem-limit <MB>] [--json <出力>]
//     gs   … グランドスラムの黒いサンタ(デバッグの入口・段階5)を AUTO で --secs 秒ずつ、続けて n 戦(終わらなければ降参)
//     beat … モンヒロビートのソロライブで、曲えらびの上から順に違う曲を --secs 秒ずつ n 曲(やめる → 曲えらびへ戻る)
//     multi … モンヒロビートのマルチ(偽の WebSocket で同じブラウザの2人目のページとつなぐ)。部屋を作り、選曲 → 演奏(曲の終わりまで・最長 --secs 秒) →
//             自分の結果 → みんなの結果 → 次へ、を n 曲続ける。曲ごとに部屋の持ち物(参加者・知らせ・結果)の大きさも出す
//     nav  … HOME ⇄ マーケット・モンヒロバトル・モンヒロビート・設定・カード・ライフ・神殿 を n 周
//     life … HOME から助手ライフを開き、家の中(部屋・地図・助手の場所)を順に開いて --secs 秒いてから閉じる、を n 回(2026-12-13 r1210-002 追記6・社長「助手ライフを開いただけで落ちた」)
//     --android … 社長の端末に合わせる(画面 707×739・画素の密度 2.63・Android 10 の Chrome 158 の名乗り)。Android だけの軽い表示(mh-lite-fx・小さい版の絵)が効く
//     --retainers <印> … はがれた部品にこの印が出たら、それを根もとから握っている鎖を1回だけ出す(ヒープの写しを取るので重い)
//     ★部品を待つときは page.waitForSelector を使わない(返る取っ手が部品を握り続け、はがれた部品が曲ごとに増えて見える)。locator().waitFor で待つ
//     --keep-console … 測る前に開発ツールの console の控えを捨てない(控えが部品を握るので、はがれた部品が実機より多く見える)
//     --detached … 回ごとに、はがれた部品(画面から外れたのに握られている部品)を根もとの印ごとに数える
//     --boot … 起動画面の部品と絵が残っているかを回ごとに出す
//     --novel <回> … 始める前に、事件簿を開いてこの回数送ってから閉じる(開かない回と比べる)
//     --mem-limit … ブラウザ全体(描画・GPU・本体)のメモリの上限(MB)。弱い端末のまね。超えるとカーネルがいちばん大きいプロセスを落とす
//
// 1回ごとに取るもの(GC のあと。rss はプロセスの実の使用量 private_footprint):
//   描画のプロセス(memory-infra): 絵の置き場 cc/image_memory・描画の層 cc/tile_memory・Blink の置き場 partition_alloc(buffer 区画を除く)・
//     buffer 区画(音の中身・取ったファイル。★Playwright の通信の記録の控えが上限まで入る)・JS(v8)・DOM(blink_gc)・malloc・プロセスの実メモリ(rss)
//   GPU のプロセス: gpu・rss
//   ページの中: DOM の数・イベントの監視の数(CDP)・<canvas>・<audio>/<video>・生きている AudioBuffer の数と MB・動いている setInterval の数・
//     JS が握っている new Image() の数
// 合格・不合格の検査ではなく、数字を出す道具。通信は全部差し替える(本物へ書かない)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const { eventStorySeed } = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const FLOW = opt('--flow', 'gs');
const N = Math.max(1, Number(opt('--n', '8')) || 8);
const CPU = Number(opt('--cpu', '4'));
const SECS = Number(opt('--secs', FLOW === 'beat' ? '60' : FLOW === 'multi' ? '300' : '90'));
const MEM_LIMIT = Number(opt('--mem-limit', '0'));
const JSON_OUT = opt('--json', '');
const NO_GC = args.includes('--no-gc'); // 測る前に GC をしない(ふだんの遊び方と同じ・GC が来るまで残る物を見る)
const LAYER_TREE = args.includes('--layer-tree'); // 開発者ツールの描画の層の記録を入れる(raid-memory-compare.js と同じ。道具の見かけを確かめる用)
const LOWMEM_AUDIO = args.includes('--lowmem-audio'); // メモリの少ない端末の音の持ち方(ビートの曲も区切る)にする
const ALL_ALLOC = args.includes('--all-alloc'); // 描画のプロセスの部品を全部(1段目)持っておき、始めからの増えの大きい順に出す
const PROBE = opt('--probe', ''); // 回ごとに、ページの中でこの式を評価して結果を1行出す(画面の寸法を確かめる用)
const IMG_KEYS = args.includes('--img-keys'); // 絵の置き場を置き場ごと・段ごとに出す
const IMG_LIST = args.includes('--img-list'); // 絵の置き場の1枚ずつの大きさを出す
const HOLD = args.includes('--hold-images'); // 試し: ページが出した絵を JS で握り続ける(読み込んだ資源を捨てさせない)
const NO_KEEP = args.includes('--no-keep'); // 画面に出た絵を握る仕組み(imageKeepAlive)を止めた版で測る(直す前と比べる)
const URLS = args.includes('--urls');
const MARK_EACH = args.includes('--mark-each'); // nav で、画面ごとに入ったところでも測る(--img-dom と一緒に使う)
const IMG_DOM = args.includes('--img-dom'); // 回ごとに、画面の <img>・背景の絵を「ほどいた大きさ(幅×高さ×4)」の大きい順に出す(どの絵が大きいかを名前で見る) // 回ごとに、新しく読んだ絵の URL(ページの資源の一覧・data:/blob: も)を出す
const BOOT = args.includes('--boot'); // 起動画面(静的な #loading・React の起動の画面)の部品と絵が残っているかを回ごとに出す
const RETAINERS = opt('--retainers', ''); // --detached と一緒に: この印(例 data-rhythm-play-area)のはがれた部品が出たら1回だけ、ヒープの写しから「根もとから握っている鎖」を出す
const DETACHED = args.includes('--detached') || !!RETAINERS; // 回ごとに、画面から外れたのに握られている部品(はがれた部品)を、根もとの印ごとに数えて出す
const KEEP_CONSOLE = args.includes('--keep-console'); // 測る前に開発ツールの console の控えを捨てない(2026-12-10 までの測り方。控えが部品を握る)
const ANDROID = args.includes('--android'); // 社長の端末(Android 10・Chrome 158・707x739@2.63)に合わせる
const NOVEL = Number(opt('--novel', '0')); // 始める前に事件簿を開いてこの回数送り、閉じる(事件簿が裏で残す物を見る)
const PORT = 8000 + Math.floor(Math.random() * 900);
let playwright;
try { playwright = require('playwright'); } catch (e) { try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e2) { console.log('SKIP: playwright が無い'); process.exit(0); } }

// 弱い端末のまね: 自分(node)を memory cgroup に入れる。子のブラウザも入る。測るたびに、ブラウザ全体の使用量と山(cgroup)も出す
let CG_DIR = '';
if (MEM_LIMIT > 0) {
  try {
    const line = fs.readFileSync('/proc/self/cgroup', 'utf8').split('\n').find((l) => /:memory:/.test(l));
    const dir = path.join('/sys/fs/cgroup/memory', line.split(':')[2], `mh-repeat-${process.pid}`);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'memory.limit_in_bytes'), String(MEM_LIMIT * 1048576));
    fs.writeFileSync(path.join(dir, 'cgroup.procs'), String(process.pid));
    process.on('exit', () => { try { fs.rmdirSync(dir); } catch (e) {} });
    CG_DIR = dir;
    console.log(`メモリの上限 ${MEM_LIMIT}MB(${dir})`);
  } catch (e) { console.log(`メモリの上限をかけられない: ${e.message}`); process.exit(1); }
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

// ページの中の数え: 生きている AudioBuffer(FinalizationRegistry で GC されたら引く)・動いている setInterval
const pageCounters = () => {
  const live = { n: 0, bytes: 0 }; window.__mhLiveAudio = live;
  const reg = new FinalizationRegistry((b) => { live.n -= 1; live.bytes -= b; });
  const track = (buf) => { try { if (buf && !buf.__mhCounted) { buf.__mhCounted = true; const b = buf.length * buf.numberOfChannels * 4; live.n += 1; live.bytes += b; reg.register(buf, b); } } catch (e) {} return buf; };
  const P = (window.BaseAudioContext || window.AudioContext || {}).prototype;
  if (P && P.decodeAudioData) {
    const dec = P.decodeAudioData;
    P.decodeAudioData = function (data, ok, ng) { const p = dec.call(this, data, ok && ((b) => ok(track(b))), ng); return p && p.then ? p.then(track) : p; };
    const cb = P.createBuffer; P.createBuffer = function (...a) { return track(cb.apply(this, a)); };
  }
  if (window.OfflineAudioContext) {
    const sr = OfflineAudioContext.prototype.startRendering;
    OfflineAudioContext.prototype.startRendering = function () { const p = sr.call(this); return p && p.then ? p.then(track) : p; };
  }
  // new Image() で作って、まだ GC されていない絵(JS から握られている物)
  const imLive = { n: 0 }; window.__mhLiveImages = imLive;
  const imReg = new FinalizationRegistry(() => { imLive.n -= 1; });
  if (window.Image) window.Image = new Proxy(window.Image, { construct(t, a, nt) { const im = Reflect.construct(t, a, nt); imLive.n += 1; imReg.register(im, 0); return im; } });
  const ivs = new Set(); window.__mhLiveIntervals = ivs;
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function (...a) { const id = si.apply(this, a); ivs.add(id); return id; };
  window.clearInterval = function (id) { ivs.delete(id); return ci.call(this, id); };
};

// マルチ用の偽の WebSocket(tools/mode/rhythm-multi-live-board-check.js と同じ。同じブラウザのページのあいだを BroadcastChannel で中継)
const FAKE_WS = () => {
  class FakeWS {
    constructor() { this.readyState = 0; this.topic = null; this.ch = null; setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); }, 0); }
    deliver(obj) { const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); }
    send(data) {
      const m = JSON.parse(data);
      if (m.event === 'phx_join') {
        this.topic = m.topic;
        this.ch = new BroadcastChannel(`fake-ws:${m.topic}`);
        this.ch.onmessage = (e) => this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: e.data } });
        this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } });
        return;
      }
      if (m.event !== 'broadcast') return;
      const payload = m.payload && m.payload.payload;
      window.__mhWsSent = (window.__mhWsSent || 0) + 1;
      if (this.ch) this.ch.postMessage(payload);
      this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload } });
    }
    close() { this.readyState = 3; if (this.ch) this.ch.close(); if (this.onclose) this.onclose({}); }
  }
  window.WebSocket = FakeWS;
};

const infra = async (browser) => {
  const cdp = await browser.newBrowserCDPSession();
  const ev = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value || []) ev.push(x); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => {});
  await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => {});
  const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name' && e.args) names[e.pid] = e.args.name;
  const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0;
  const mb = (v) => Math.round((v || 0) / 1048576);
  const out = {};
  for (const e of ev) {
    const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !d.allocators) continue;
    const a = d.allocators, sz = (k) => (a[k] && a[k].attrs && a[k].attrs.size ? hex(a[k].attrs.size.value) : 0);
    const p = String(names[e.pid] || '');
    const pt = d.process_totals || {}; const rss = hex(pt.private_footprint_bytes || pt.resident_set_bytes || 0);
    if (/Renderer/.test(p) && ALL_ALLOC) {
      const all = {}; for (const k of Object.keys(a)) { if (k.split('/').length <= 2 && a[k].attrs && a[k].attrs.size) all[k] = mb(hex(a[k].attrs.size.value)); }
      out.allAlloc = all; out.rssAnonShmem = { rss: mb(rss) };
    }
    if (IMG_LIST && /Renderer/.test(p) && !infra.shown) { const ks = Object.keys(a).filter((k) => /^cc\/image_memory\//.test(k)); if (ks.length > 3) { infra.shown = true; console.log('      例: ' + ks.slice(0, 6).map((k) => `${k} ${JSON.stringify(a[k].attrs).slice(0, 160)}`).join('\n      例: ')); } }
    // 描画のプロセスは1つとは限らない(Service Worker の分など)。全部を足す(上書きしない)
    const add = (k, v) => { out[k] = (out[k] || 0) + v; };
    if (/Renderer/.test(p)) {
      const buf = sz('partition_alloc/partitions/buffer');
      add('img', sz('cc/image_memory'));
      // --img-keys: 絵の置き場の2〜3段目(置き場ごと・段ごと)の大きさ。1枚ずつの合計と全体が合わないときに見る
      if (IMG_KEYS) { const ks = Object.keys(a).filter((k) => /^cc\/image_memory\/[^/]+(\/[^/]+)?$/.test(k)); out.imgKeys = (out.imgKeys || []).concat(ks.map((k) => `${k.replace('cc/image_memory/', '')} ${mb(hex(a[k].attrs && a[k].attrs.size ? a[k].attrs.size.value : 0))}MB`)); } add('tile', sz('cc/tile_memory')); add('pa', sz('partition_alloc') - buf); add('buf', buf);
      add('v8', sz('v8')); add('dom', sz('blink_gc')); add('malloc', sz('malloc'));
      // 絵の置き場の1枚ずつ(cc/image_memory の下の段)。大きい順に数を数える
      if (IMG_LIST) for (const k of Object.keys(a)) { const m = k.match(/^cc\/image_memory\/[^/]+\/[^/]+\/image_\d+_id_(-?\d+)$/); if (m && a[k].attrs && a[k].attrs.size) { const ids = out.imgIds = out.imgIds || {}; const e = ids[m[1]] = ids[m[1]] || { n: 0, b: 0 }; e.n += 1; e.b += hex(a[k].attrs.size.value); } }
    } else if (/GPU/.test(p)) add('gpu', sz('gpu'));
  }
  for (const k of ['img', 'tile', 'pa', 'buf', 'v8', 'dom', 'malloc', 'gpu']) out[k] = mb(out[k]);
  return out;
};

(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const ctx = require('../mode/separate-players').separatePlayers(browser, ANDROID
    ? { viewport: { width: 707, height: 739 }, deviceScaleFactor: 2.63, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' }
    : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  let crashed = null; const t0 = Date.now();
  page.on('crash', () => { crashed = crashed || `${Math.round((Date.now() - t0) / 1000)}秒`; });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 140)));
  // 部品を添えた console の知らせ(開発ツールの控えが部品を握り続ける。実機のふつうの Chrome には無い握り)
  const nodeMsgs = {};
  page.on('console', (m) => { try { if (m.args().some((a) => { const o = a._remoteObject || (a._object && a._object._remoteObject) || {}; return o.subtype === 'node'; }) || /aria-hidden|Element with focus/.test(m.text())) { const k = `${m.type()}: ${m.text().replace(/\s+/g, ' ').slice(0, 90)}`; nodeMsgs[k] = (nodeMsgs[k] || 0) + 1; } } catch (e) {} });
  const seedPage = (pg) => pg.addInitScript(() => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
    put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_intro_done', true);
    put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
    put('mh_unlocked_monsters', ['Mocchi', 'Mitarashi', 'Pixie', 'Mia', 'Pandora', 'Suezo', 'Ham', 'Zan', 'Tiger']);
    put('mh_rhythm_hell_story_seen_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
    window.__mhSupabaseStubbed = true;
  });
  await seedPage(page);
  await page.addInitScript(eventStorySeed());
  if (FLOW === 'multi') await page.addInitScript(FAKE_WS);
  await page.addInitScript(pageCounters);
  if (LOWMEM_AUDIO) await page.addInitScript(() => { window.__mhForceLowMemAudio = true; });
  if (HOLD) await page.addInitScript(() => {
    const held = new Map(); window.__mhHeld = held;
    const grab = (u) => { if (!u || held.has(u) || u.startsWith('data:')) return; const im = new Image(); im.src = u; held.set(u, im); };
    setInterval(() => { try { document.querySelectorAll('img').forEach((im) => grab(im.currentSrc || im.src)); document.querySelectorAll('[style*="url("]').forEach((el) => { (String(el.getAttribute('style')).match(/url\(["']?([^"')]+)/g) || []).forEach((m) => grab(new URL(m.replace(/^url\(["']?/, ''), location.href).href)); }); } catch (e) {} }, 200);
  });
  const rewrites = [];
  if (NO_KEEP) rewrites.push(['const IMAGE_KEEP_MAX = 300;', 'const IMAGE_KEEP_MAX = 0;']);
  if (FLOW === 'gs') {
    // グランドスラム(B)の黒いサンタへ、デバッグのレイドの入口から入る(raid-memory-compare.js --gs と同じ差し替え)
    await page.addInitScript(() => { window.__mhGsKind = 'b'; });
    rewrites.push(["if (onStartBattle) onStartBattle('a', pk ? RAID_XMAS_A_TIERS.length - 1 : fightTier - 1, {", "if (onStartBattle) onStartBattle(window.__mhGsKind || 'a', pk ? RAID_XMAS_A_TIERS.length - 1 : fightTier - 1, {"],
      ["const xmasFight = !isB && !!opts && opts.ev === 'xmas';", "const xmasFight = !!opts && opts.ev === 'xmas';"]);
  }
  if (rewrites.length) await page.route('**/game-system.compiled.js*', async (route) => { const res = await route.fetch(); let body = await res.text(); for (const [a, b] of rewrites) { if (!body.includes(a)) console.log(`差し替えが当たらない: ${a.slice(0, 40)}`); body = body.replace(a, b); } await route.fulfill({ response: res, body }); });
  const stubNet = async (pg) => {
    await pg.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await pg.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  };
  await stubNet(page);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  // Chrome 自身の注意(Log)。部品を添えて出る物(aria-hidden の注意など)は開発ツールの控えに部品が残る
  await cdp.send('Log.enable').catch(() => {});
  cdp.on('Log.entryAdded', (e) => { const en = e.entry || {}; const k = `Log ${en.source}/${en.level}: ${String(en.text || '').replace(/\s+/g, ' ').slice(0, 90)}${en.args && en.args.some((x) => x.subtype === 'node') ? '(部品つき)' : ''}`; nodeMsgs[k] = (nodeMsgs[k] || 0) + 1; }); await cdp.send('HeapProfiler.enable').catch(() => {});
  if (LAYER_TREE) { await cdp.send('LayerTree.enable').catch(() => {}); cdp.on('LayerTree.layerTreeDidChange', () => {}); }
  const clickText = (src) => page.evaluate((s) => { const rx = new RegExp(s); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, src).catch(() => false);
  const closeAll = async () => { for (let i = 0; i < 10; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$'))) break; await page.waitForTimeout(300); } };
  const atHome = () => page.evaluate(() => !!document.querySelector('main.mh-home-scene') && !!document.querySelector('[data-home-fac="rhythm"]')).catch(() => false);
  const goHome = async () => {
    for (let i = 0; i < 20 && !(await atHome()); i++) {
      const res = page.locator('[data-raid-jack-result] button').filter({ hasText: /戻る|HOME|閉じる/ }).first();
      if (await res.isVisible().catch(() => false)) { await res.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(900); continue; }
      if (!(await clickText('^(HOME|ホーム|ホームへ|HOMEへ戻る|ホームに戻る)$')) && !(await clickText('^(閉じる|とじる|OK|あとで)$')) && !(await clickText('^(← ?)?(戻る|もどる)$|^←$|^(モード選び|HOME|ホーム)へ戻る$'))) {
        await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled).map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => r.top < 120 && r.left < 120 && r.width > 0).sort((a, c) => a[1].top - c[1].top)[0]; if (b) b[0].click(); }).catch(() => {});
      }
      await page.waitForTimeout(800);
    }
    await page.waitForTimeout(1200); await closeAll();
  };
  // ヒープの写しを取り、その部品から根もとまでの最短の「握りの鎖」を出す(弱い握りはたどらない)
  // 写しの中の DOM の部品は '<div data-… …>' の名前で出る。はがれた物を探したいので、名前に印を持つ物のうち、
  //   いまの画面に付いている物(document から手繰れる物)は CDP で数えて、その数より多く出た物を「はがれた物」の候補にする
  const retainerChain = async () => {
    let buf = ''; const onChunk = (e) => { buf += e.chunk; };
    cdp.on('HeapProfiler.addHeapSnapshotChunk', onChunk);
    await cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    cdp.off('HeapProfiler.addHeapSnapshotChunk', onChunk);
    const snap = JSON.parse(buf); buf = '';
    const m = snap.snapshot.meta, nf = m.node_fields.length, ef = m.edge_fields.length, str = snap.strings;
    const nTypes = m.node_types[0], eTypes = m.edge_types[0];
    const [nT, nN, nId, nE] = ['type', 'name', 'id', 'edge_count'].map((k) => m.node_fields.indexOf(k));
    const [eT, eN, eTo] = ['type', 'name_or_index', 'to_node'].map((k) => m.edge_fields.indexOf(k));
    const nodes = snap.nodes, edges = snap.edges, count = nodes.length / nf;
    const rev = Array.from({ length: count }, () => []);
    const cands = [];
    for (let i = 0, e = 0; i < count; i++) {
      if (String(str[nodes[i * nf + nN]]).includes(` ${RETAINERS}`) && /^</.test(str[nodes[i * nf + nN]])) cands.push(i);
      for (let k = 0; k < nodes[i * nf + nE]; k++, e += ef) { const et = eTypes[edges[e + eT]]; if (et === 'weak' || et === 'shortcut') continue; rev[edges[e + eTo] / nf].push([i, e]); }
    }
    if (!cands.length) { console.log('      鎖: 写しの中に見つからない'); return; }
    console.log(`      写しの中の ${RETAINERS} の部品 ${cands.length} 個`);
    // 鎖の途中に「いまの画面の document」が入る物は、画面に付いている部品なので外す(鎖に '<html' や 'HTMLDocument' が入る)
    let shown = 0;
    for (const target of cands.slice(0, 20)) {
    const prev = new Map([[target, null]]); const q = [target]; let found = -1;
    while (q.length) { const x = q.shift(); if (x === 0) { found = x; break; } for (const [from, e] of rev[x]) if (!prev.has(from)) { prev.set(from, [x, e]); q.push(from); } }
    if (found < 0) { console.log('      鎖: 根もとまでたどれない(弱い握りだけ)'); continue; }
    const label = (i) => `${nTypes[nodes[i * nf + nT]]}:${String(str[nodes[i * nf + nN]]).slice(0, 60)}`;
    const out = []; for (let x = found; x != null && prev.get(x); x = prev.get(x)[0]) { const [, e] = prev.get(x); const et = eTypes[edges[e + eT]]; const en = et === 'element' || et === 'hidden' ? `[${edges[e + eN]}]` : String(str[edges[e + eN]]); out.push(`${label(x)} --${en}-->`); }
    out.push(label(target));
    if (out.some((x) => /<html|HTMLDocument|:Document/.test(x))) continue;
    console.log(`      ${RETAINERS} を握っている鎖(根もとから):\n        ${out.slice(-30).join('\n        ')}`);
    if (++shown >= 2) break;
    }
  };
  const rows = [];
  const mark = async (label) => {
    if (crashed) return null;
    // 開発ツールの console の控えを捨てる(控えが部品を握っていると、画面から外した部品が残って見える)
    if (!KEEP_CONSOLE) { await cdp.send('Runtime.discardConsoleEntries').catch(() => {}); await cdp.send('Log.clear').catch(() => {}); }
    if (!NO_GC) {
      await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(400);
      await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
    }
    await page.waitForTimeout(600);
    const m = Object.fromEntries(((await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics || []).map((x) => [x.name, x.value]));
    const p = await page.evaluate(() => ({ canvas: document.querySelectorAll('canvas').length, media: document.querySelectorAll('audio,video').length, img: document.images.length,
      abN: window.__mhLiveAudio ? window.__mhLiveAudio.n : null, abMB: window.__mhLiveAudio ? Math.round(window.__mhLiveAudio.bytes / 1048576) : null,
      iv: window.__mhLiveIntervals ? window.__mhLiveIntervals.size : null, imLive: window.__mhLiveImages ? window.__mhLiveImages.n : null, lz: typeof mhLazyNotesStats === 'function' ? mhLazyNotesStats() : null,
      mv: (() => { try { if (typeof RHYTHM_MULTI === 'undefined' || !RHYTHM_MULTI.view()) return null; const v = RHYTHM_MULTI.view(); const room = v.room || {}; const n = (x) => (Array.isArray(x) ? x.length : x && typeof x === 'object' ? Object.keys(x).length : 0);
        return { kb: Math.round(JSON.stringify(v).length / 1024), members: n(v.members), chat: n(v.chat), results: n(room.results), sent: window.__mhWsSent || 0 }; } catch (e) { return { err: String(e).slice(0, 60) }; } })(), js: Math.round(performance.memory.usedJSHeapSize / 1048576) })).catch(() => ({}));
    const r = { label, t: Math.round((Date.now() - t0) / 1000), ...(await infra(browser).catch(() => ({}))), jsUsed: p.js, nodes: m.Nodes, listeners: m.JSEventListeners, ...p };
    if (PROBE) console.log(`      probe: ${JSON.stringify(await page.evaluate((src) => { try { return (0, eval)(src); } catch (e) { return 'ERR ' + e.message; } }, PROBE).catch((e) => 'ERR ' + e.message)).slice(0, 600)}`);
    if (IMG_KEYS && r.imgKeys) { console.log(`      絵の置き場の内訳: ${r.imgKeys.join(' / ')}`); delete r.imgKeys; }
    if (IMG_LIST && r.imgIds) {
      const ids = r.imgIds, prev = mark.prevIds || {}; mark.prevIds = ids;
      const all = Object.entries(ids), fresh = all.filter(([id]) => !prev[id]), gone = Object.keys(prev).filter((id) => !ids[id]);
      const MBf = (b) => Math.round(b / 104857.6) / 10;
      console.log(`      絵の置き場: 絵 ${all.length} 種・解いた物 ${all.reduce((n, [, e]) => n + e.n, 0)} 個・${MBf(all.reduce((n, [, e]) => n + e.b, 0))}MB / 新しく ${fresh.length} 種 ${MBf(fresh.reduce((n, [, e]) => n + e.b, 0))}MB(大きい順 ${fresh.sort((x, y) => y[1].b - x[1].b).slice(0, 12).map(([id, e]) => `${MBf(e.b)}MB×${e.n}`).join(' ')}) / 消えた ${gone.length} 種`);
      delete r.imgIds;
    }
    if (ALL_ALLOC && r.allAlloc) {
      const base = mark.base || (mark.base = r.allAlloc);
      const diff = Object.entries(r.allAlloc).map(([k, v]) => [k, v - (base[k] || 0), v]).filter((x) => Math.abs(x[1]) >= 3).sort((x, y) => y[1] - x[1]).slice(0, 14);
      console.log(`      描画の部品の増え(始めから): ${diff.map(([k, d, v]) => `${k} ${d >= 0 ? '+' : ''}${d}(${v})`).join(' / ')}`);
      delete r.allAlloc;
    }
    if (CG_DIR) { const rd = (f) => Math.round(Number(fs.readFileSync(path.join(CG_DIR, f), 'utf8')) / 1048576); try { const st = Object.fromEntries(fs.readFileSync(path.join(CG_DIR, 'memory.stat'), 'utf8').trim().split('\n').map((l) => l.split(' '))); r.all = Math.round((Number(st.total_rss) + Number(st.total_shmem || 0)) / 1048576); r.allPeak = rd('memory.max_usage_in_bytes'); } catch (e) {}
      // プロセスごとの実メモリ(RssAnon+RssShmem)。種類ごとに足す
      try {
        const by = {};
        for (const pid of fs.readFileSync(path.join(CG_DIR, 'cgroup.procs'), 'utf8').trim().split('\n')) {
          try {
            const st = fs.readFileSync(`/proc/${pid}/status`, 'utf8'), cmd = fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8');
            const kb = (k) => Number((st.match(new RegExp(`${k}:\\s+(\\d+)`)) || [])[1] || 0);
            const type = /--type=renderer/.test(cmd) ? '描画' : /--type=gpu-process/.test(cmd) ? 'GPU' : /--type=/.test(cmd) ? 'そのほか' : /chrom/i.test(cmd) ? 'ブラウザ' : 'node';
            by[type] = (by[type] || 0) + Math.round((kb('RssAnon') + kb('RssShmem')) / 1024);
          } catch (e) {}
        }
        r.procs = by;
      } catch (e) {}
    }
    if (BOOT) {
      const b = await page.evaluate(() => {
        const short = (u) => String(u || '').split('/').pop().split('?')[0].slice(0, 40);
        const box = document.getElementById('loading');
        const urls = [];
        document.querySelectorAll('.mhb img, .mhb [style*="url("]').forEach((el) => urls.push(short(el.tagName === 'IMG' ? (el.currentSrc || el.src) : el.style.backgroundImage)));
        let held = null; try { held = typeof imageKeepAlive === 'object' ? imageKeepAlive.size() : null; } catch (e) {}
        return { stat: box ? (box.style.display === 'none' ? 'あり(隠す)' : 'あり(出る)') : 'なし', mhb: document.querySelectorAll('.mhb').length, urls: urls.filter(Boolean), held };
      }).catch(() => null);
      if (b) console.log(`      起動画面: 静的 ${b.stat}・.mhb ${b.mhb} 個・絵 ${b.urls.join(',') || 'なし'}・握る絵 ${b.held}`);
    }
    if (FLOW === 'multi') {
      // 部品の数の増えの出どころ: 部品を「いちばん近い data- の印」ごとに数え、前の回からの増えの大きい順に出す
      const by = await page.evaluate(() => { const out = {}; for (const el of document.querySelectorAll('*')) { let k = el.tagName.toLowerCase(); for (let x = el; x && x !== document.documentElement; x = x.parentElement) { const a = [...(x.attributes || [])].find((t) => /^data-/.test(t.name)); if (a) { k = a.name; break; } } out[k] = (out[k] || 0) + 1; } return out; }).catch(() => ({}));
      const prev = mark.prevBy || {}; mark.prevBy = by;
      const diff = Object.keys({ ...by, ...prev }).map((k) => [k, (by[k] || 0) - (prev[k] || 0), by[k] || 0]).filter((x) => Math.abs(x[1]) >= 20).sort((x, y) => y[1] - x[1]).slice(0, 8);
      if (Object.keys(prev).length) console.log(`      部品の増え(前の回から): ${diff.map(([k, d, v]) => `${k} ${d >= 0 ? '+' : ''}${d}(${v})`).join(' / ') || 'なし'}`);
    }
    if (DETACHED) {
      const res = await cdp.send('DOM.getDetachedDomNodes').catch(() => null);
      if (res && res.detachedNodes) {
        const cnt = (n) => 1 + (n.children || []).reduce((t, c) => t + cnt(c), 0);
        const keyOf = (n) => { for (let x = n, d = 0; x && d < 4; x = (x.children || [])[0], d++) { const at = x.attributes || []; for (let k = 0; k < at.length; k += 2) if (/^data-/.test(at[k])) return `${x.localName}[${at[k]}]`; } return n.localName || n.nodeName; };
        const by = {}; let total = 0;
        for (const d of res.detachedNodes) { const k = keyOf(d.treeNode); const c = cnt(d.treeNode); total += c; const e = by[k] = by[k] || { roots: 0, nodes: 0 }; e.roots += 1; e.nodes += c; }
        r.detached = total;
        if (RETAINERS && !mark.retained) {
          const hasAttr = (n) => { const at = n.attributes || []; for (let k = 0; k < at.length; k += 2) if (at[k] === RETAINERS) return true; return false; };
          const hit = res.detachedNodes.map((d) => d.treeNode).find(hasAttr);
          if (hit) { mark.retained = true; await retainerChain().catch((e) => console.log(`      鎖を出せない: ${String(e.message).slice(0, 120)}`)); }
        }
        console.log(`      はがれた部品 ${res.detachedNodes.length} 本・${total} 個: ${Object.entries(by).sort((x, y) => y[1].nodes - x[1].nodes).slice(0, 8).map(([k, e]) => `${k} ${e.roots}本/${e.nodes}個`).join(' / ')}`);
      }
      await cdp.send('DOM.disable').catch(() => {});
    }
    delete r.js; rows.push(r);
    if (IMG_DOM) {
      const list = await page.evaluate(async () => {
        const out = new Map();
        const whoOf = (el) => { for (let x = el; x && x !== document.body; x = x.parentElement) { const a = [...(x.attributes || [])].find((t) => /^data-/.test(t.name)); if (a) return a.name; } return ''; };
        const add = (url, w, h, vis, r, el) => { const k = String(url).replace(location.origin, '').split('?')[0]; if (/^data:/.test(k)) return; const e = out.get(k) || { k, n: 0, w, h, vis: 0, sw: 0, sh: 0 }; e.n += 1; if (vis) e.vis += 1; if (el && !e.who) e.who = whoOf(el); if (r) { e.sw = Math.max(e.sw, r.width); e.sh = Math.max(e.sh, r.height); } out.set(k, e); };
        const seen = (r) => r.bottom > 0 && r.top < innerHeight && r.width > 0;
        for (const im of document.querySelectorAll('img')) if (im.complete && im.naturalWidth) { const r = im.getBoundingClientRect(); add(im.currentSrc || im.src, im.naturalWidth, im.naturalHeight, seen(r), r, im); }
        for (const el of document.querySelectorAll('*')) { const m = String(getComputedStyle(el).backgroundImage || '').match(/url\("([^"]+)"\)/g); if (m) { const r = el.getBoundingClientRect(); for (const u of m) add(u.slice(5, -2), 0, 0, seen(r), r, el); } }
        const all = [...out.values()];
        for (const e of all) if (!e.w) await new Promise((ok) => { const im = new Image(); im.onload = () => { e.w = im.naturalWidth; e.h = im.naturalHeight; ok(); }; im.onerror = ok; im.src = e.k; });
        const dpr = devicePixelRatio || 1;
        // need … 画面に出している大きさ(倍率込み)に縮めたときの MB。元より大きくはしない
        return all.map((e) => { const mb = (e.w || 0) * (e.h || 0) * 4 / 1048576; const sc = e.w && e.sw ? Math.min(1, (e.sw * dpr) / e.w, 1) : 1; const sc2 = e.h && e.sh ? Math.min(1, (e.sh * dpr) / e.h) : 1; const s = Math.max(sc, sc2);
          return { ...e, mb, need: mb * s * s }; }).sort((a, b) => b.mb - a.mb);
      }).catch(() => []);
      const sum = (l) => l.reduce((t, e) => t + e.mb, 0).toFixed(0);
      console.log(`      画面の絵 ${list.length} 種・ほどくと ${sum(list)}MB(見えている物 ${sum(list.filter((e) => e.vis))}MB・出している大きさに縮めると ${list.reduce((t, e) => t + e.need, 0).toFixed(0)}MB)`);
      for (const e of list.slice(0, 12)) console.log(`      ${e.mb.toFixed(1).padStart(6)}MB→${e.need.toFixed(1)} ${e.w}×${e.h}(出す ${Math.round(e.sw)}×${Math.round(e.sh)}) ×${e.n}${e.vis ? '' : '(見えていない)'} ${e.k.slice(0, 70)}${e.who ? ` [${e.who}]` : ''}`);
    }
    if (URLS) {
      const tree = await cdp.send('Page.getResourceTree').catch(() => null);
      const urls = []; const walk = (f) => { if (!f) return; (f.resources || []).forEach((x) => { if (x.type === 'Image') urls.push(x.url); }); (f.childFrames || []).forEach(walk); }; walk(tree && tree.frameTree);
      const dom = await page.evaluate(() => { const out = new Set(); document.querySelectorAll('img').forEach((im) => out.add(im.currentSrc || im.src)); document.querySelectorAll('[style*="url("]').forEach((el) => { const m = String(el.getAttribute('style')).match(/url\(["']?([^"')]+)/g); (m || []).forEach((u) => out.add(u.replace(/^url\(["']?/, ''))); }); return [...out]; }).catch(() => []);
      const all = [...new Set([...urls, ...dom])].map((u) => (u.startsWith('data:') ? `data:(${u.length}字)` : u.replace(/^https?:\/\/[^/]+\/monster-hero\//, '')));
      const seen = mark.seen || (mark.seen = new Set());
      const fresh = all.filter((u) => !seen.has(u)); fresh.forEach((u) => seen.add(u));
      r.imgUrls = all.length; r.newUrls = fresh;
      console.log(`      絵の URL ${all.length}(新しく ${fresh.length}): ${fresh.slice(0, 25).join(' ')}${fresh.length > 25 ? ' …' : ''}`);
    }
    console.log(`${String(r.t).padStart(4)}s ${label.padEnd(14)} 絵 ${r.img} 層 ${r.tile} PA ${r.pa} buf ${r.buf} JS ${r.jsUsed}(v8 ${r.v8}) DOM ${r.dom} malloc ${r.malloc} | GPU ${r.gpu} | 部品 ${r.nodes} 監視 ${r.listeners} canvas ${r.canvas} 音 ${r.abN}本 ${r.abMB}MB interval ${r.iv} media ${r.media} Image ${r.imLive}${r.lz ? ` 譜面 持つ${r.lz.live}/組み立て${r.lz.builds}` : ''}${r.mv ? ` 部屋 ${r.mv.kb}KB 人${r.mv.members} 話${r.mv.chat} 結果${r.mv.results} 送${r.mv.sent}` : ''}${r.all != null ? ` | 全体(無名+共有) ${r.all} 山(キャッシュ込み) ${r.allPeak} ${JSON.stringify(r.procs || {})}` : ''}`);
    return r;
  };

  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 40000 });
  await page.waitForTimeout(2500); await closeAll();
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.waitForTimeout(8000);
  await mark('HOME 始め');

  const openDebugRaid = async () => {
    if (await page.locator('[data-raid-fight-tier]').first().isVisible().catch(() => false)) return;
    await goHome();
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
    await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
    await page.locator('[data-raid-fight-tier]').first().waitFor({ timeout: 20000 });
  };

  // ── マルチ: 2人目のページ(B)を開き、A が部屋を作って B が入る ──
  let pageB = null;
  const enterRhythm = async (pg) => {
    await pg.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await pg.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 40000 }); await pg.waitForTimeout(800);
  };
  // 吹き出し(お知らせ・ギフト・イベントの告知)は閉じ続ける
  const keepClosing = (pg) => pg.evaluate(() => { setInterval(() => { document.querySelector('[data-rhythm-event-notice-close]')?.click(); const d = document.querySelector('[role=dialog]'); if (!d || d.closest('[data-rhythm-multi]')) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 400); });
  const stepOf = (pg) => pg.evaluate(() => (document.querySelector('[data-rhythm-result]') ? 'own-result' : document.querySelector('[data-rhythm-play-area]') ? 'play' : document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') || '')).catch(() => '');
  const multiSetup = async () => {
    pageB = await ctx.newPage();
    pageB.on('crash', () => console.log('(2人目のページが落ちた)'));
    await seedPage(pageB); await pageB.addInitScript(() => { localStorage.setItem('mh_breeder_name', JSON.stringify('相手ブリーダー')); }); await pageB.addInitScript(eventStorySeed()); await pageB.addInitScript(FAKE_WS); await stubNet(pageB);
    await pageB.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await pageB.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
    await pageB.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await pageB.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 40000 });
    await pageB.waitForTimeout(2500);
    await keepClosing(page); await keepClosing(pageB);
    await goHome(); await enterRhythm(page); await enterRhythm(pageB);
    await page.locator('[data-rhythm-mode-private-open]').click();
    await page.locator('[data-rhythm-multi-create]').click();
    await page.locator('[data-rhythm-multi-room-code]').first().waitFor({ timeout: 15000 });
    const code = (await page.locator('[data-rhythm-multi-room-code]').innerText()).trim();
    await pageB.locator('[data-rhythm-mode-private-open]').click();
    await pageB.locator('[data-rhythm-multi-code-input]').fill(code);
    await pageB.locator('[data-rhythm-multi-join]').click();
    await page.waitForFunction(() => typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.view() && RHYTHM_MULTI.view().members.length === 2, null, { timeout: 30000 });
    await page.locator('[data-rhythm-multi-confirm]').click();
    await mark(`部屋 ${code} に2人`);
  };
  // 1曲: A が曲を選んで決める → B はおまかせ → 2人とも準備完了 → 曲の終わりまで → 自分の結果 → みんなの結果 → 次へ
  const multiSong = async (i) => {
    await page.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'select', null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    const song = await page.evaluate((k) => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((b) => !b.querySelector('[data-rhythm-song-row-corner-marks]')); const b = rows[(k * 3) % Math.max(1, rows.length)]; if (!b) return null; b.scrollIntoView({ block: 'center' }); b.click(); return b.getAttribute('data-rhythm-song-row'); }, i);
    await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]')?.click());
    await pageB.locator('[data-rhythm-multi-omakase]').first().waitFor({ timeout: 30000 }).then(() => pageB.locator('[data-rhythm-multi-omakase]').click()).catch(() => {});
    for (const pg of [page, pageB]) { await pg.locator('[data-rhythm-multi-ready]').first().waitFor({ timeout: 40000 }); await pg.locator('[data-rhythm-multi-ready]').click(); }
    await page.locator('[data-rhythm-play-area]').first().waitFor({ timeout: 40000 });
    const s0 = Date.now(); let st = 'play';
    while ((Date.now() - s0) / 1000 < SECS && !crashed) { await page.waitForTimeout(2000); st = await stepOf(page); if (st !== 'play') break; }
    const secs = Math.round((Date.now() - s0) / 1000);
    if (st === 'play') console.log(`      ${i}曲目: ${SECS}秒で曲が終わらなかった`);
    // 2人とも: 自分の結果 → みんなの結果 → 次へ
    for (let k = 0; k < 40 && !crashed; k++) {
      const [a, b] = [await stepOf(page), await stepOf(pageB)];
      if (a === 'select' && (b === 'select' || b === 'waiting')) break;
      for (const [pg, x] of [[page, a], [pageB, b]]) {
        if (x === 'own-result') await pg.evaluate(() => document.querySelector('[data-rhythm-multi-result-back]')?.click());
        else if (x === 'result') await pg.evaluate(() => document.querySelector('[data-rhythm-multi-result-next]')?.click());
      }
      await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(2000);
    await mark(`${i}曲目(${String(song || '?').slice(0, 10)}・${secs}秒)のあと`);
  };

  if (NOVEL > 0) {
    try {
      const opened = await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
      if (!opened) throw new Error('事件簿が開かない');
      await page.locator('[data-xmas-novel-new]').click({ timeout: 15000 });
      await page.waitForTimeout(1500);
      for (let k = 0; k < NOVEL && !crashed; k++) {
        const st = await page.evaluate(() => ({ end: !!document.querySelector('[data-xmas-novel-ending-card]'), sheet: !!document.querySelector('[data-xmas-novel-sheet]'), card: !!document.querySelector('[data-xmas-novel-card]') }));
        if (st.end) break;
        if (st.sheet) {
          await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]'); if (e) e.click(); }); await page.waitForTimeout(150);
          await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-decide]:not([disabled])'); if (e) e.click(); }); await page.waitForTimeout(600); continue;
        }
        await page.evaluate((card) => document.querySelector(card ? '[data-xmas-novel-card]' : '.mh-nv-stage')?.click(), st.card);
        await page.waitForTimeout(700);
      }
      await mark(`事件簿 ${NOVEL}回送った`);
      for (let k = 0; k < 4 && (await page.locator('[data-xmas-novel-host]').count()) && (await page.locator('[data-xmas-novel-host] *').count()); k++) {
        if (!(await page.evaluate(() => { const b = document.querySelector('[data-xmas-novel-close]'); if (b) { b.click(); return true; } return false; }))) {
          await page.evaluate(() => document.querySelector('[data-xmas-novel-menu]')?.click()); await page.waitForTimeout(500);
          await page.evaluate(() => document.querySelector('[data-xmas-novel-menu-close]')?.click());
        }
        await page.waitForTimeout(1200);
      }
      await goHome(); await page.waitForTimeout(6000);
      await mark('事件簿を閉じて HOME');
    } catch (e) { console.log(`事件簿で止まった: ${String(e.message).split('\n')[0].slice(0, 120)}`); await goHome(); }
  }
  try {
    for (let i = 1; i <= N && !crashed; i++) {
      if (FLOW === 'gs') {
        await openDebugRaid();
        await page.locator('[data-raid-fight-tier]').selectOption('5');
        await page.locator('[data-raid-xmas-fight-start]').dispatchEvent('click');
        await page.locator('[data-battle-controls]').waitFor({ timeout: 60000 });
        await page.waitForTimeout(1500);
        await page.locator('[data-battle-auto-button]').first().dispatchEvent('click').catch(() => {});
        const s0 = Date.now(); let done = false;
        while ((Date.now() - s0) / 1000 < SECS && !crashed) {
          if (await page.locator('[data-raid-jack-result]').first().isVisible().catch(() => false)) { done = true; break; }
          await page.waitForTimeout(1500);
        }
        if (!done && !crashed) {
          await page.locator('[data-battle-menu-button]').first().dispatchEvent('click').catch(() => {}); await page.waitForTimeout(700);
          await clickText('^あきらめる$'); await page.waitForTimeout(900); await clickText('^降参する$'); await page.waitForTimeout(2500);
        }
        const foe = await page.evaluate(() => [...document.querySelectorAll('img')].map((im) => (im.currentSrc || im.src).match(/enemies\/([^/?]+)/)).filter(Boolean).map((m) => m[1]).filter((v, k, a) => a.indexOf(v) === k).join(',')).catch(() => '');
        await mark(`${i}戦目の結果(${foe.slice(0, 24)})`);
        const back = page.locator('[data-raid-jack-result] button').filter({ hasText: /戻る|HOME|閉じる/ }).first();
        if (await back.isVisible().catch(() => false)) { await back.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(2500); }
        await mark(`${i}戦目のあと`);
      } else if (FLOW === 'multi') {
        if (i === 1) await multiSetup();
        await multiSong(i);
      } else if (FLOW === 'beat') {
        if (!(await page.locator('[data-rhythm-demo-start]').first().isVisible().catch(() => false))) {
          await goHome();
          await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
          await page.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await closeAll();
          await clickText('ソロライブ');
          await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await closeAll();
          await page.evaluate(() => document.querySelector('[data-rhythm-event-notice-close]')?.click());
          await page.waitForTimeout(1500);
        }
        // 上から i 番目の曲(鍵の印が無い物)を選ぶ。選ぶと試聴が鳴る
        const song = await page.evaluate((k) => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((b) => !b.querySelector('[data-rhythm-song-row-corner-marks]')); const b = rows[(k * 3) % Math.max(1, rows.length)]; if (!b) return null; b.scrollIntoView({ block: 'center' }); b.click(); return b.getAttribute('data-rhythm-song-row'); }, i);
        await page.waitForTimeout(4000);
        await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]')?.click());
        const started = await page.locator('[data-rhythm-song-intro]').first().waitFor({ timeout: 30000 }).then(() => true).catch(() => false);
        const s0 = Date.now();
        while (started && (Date.now() - s0) / 1000 < SECS && !crashed) await page.waitForTimeout(1000);
        for (let k = 0; k < 5; k++) {
          await page.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click());
          if (await page.locator('[data-rhythm-pause-menu]').first().waitFor({ timeout: 1500 }).then(() => true).catch(() => false)) break;
        }
        await page.evaluate(() => document.querySelector('[data-rhythm-pause-exit]')?.click());
        await page.waitForTimeout(2500); await closeAll();
        await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 20000 }).catch(() => {});
        await mark(`${i}曲目(${String(song || '?').slice(0, 10)})のあと`);
      } else if (FLOW === 'life') {
        // 助手ライフ: HOME の上に開く器(data-assistant-life-screen)。中の札(部屋・地図・場所)を順に押し、--secs 秒いてから閉じる
        await page.evaluate(() => document.querySelector('[data-home-fac="life"]')?.click());
        await page.locator('[data-assistant-life-screen]').first().waitFor({ timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(2500);
        if (MARK_EACH) await mark(`${i}回目 ライフを開いた`);
        const t1 = Date.now(); let k = 0;
        while (Date.now() - t1 < SECS * 1000 && !crashed) {
          // 中の押せる札を1つずつ順に(閉じる・戻るは押さない)。押した後は1.5秒待つ
          const did = await page.evaluate((k) => { const host = document.querySelector('[data-assistant-life-screen]'); if (!host) return '';
            const bs = [...host.querySelectorAll('[data-assistant-life-room-act],[data-assistant-life-map-act],[data-assistant-life-map-place],[data-assistant-life-land],[role="tab"]')].filter((b) => b.offsetParent && !b.disabled);
            if (!bs.length) return ''; const b = bs[k % bs.length]; b.click(); return (b.getAttribute('aria-label') || b.textContent || '').trim().slice(0, 12); }, k++);
          await page.waitForTimeout(1500); // closeAll は押さない(助手ライフの器そのものの「閉じる」を押してしまう)
          if (!did) await page.waitForTimeout(1500);
        }
        if (MARK_EACH) await mark(`${i}回目 ライフで${SECS}秒`);
        await goHome();
        await page.waitForTimeout(3000);
        await mark(`${i}回目 ライフを閉じたあと`);
      } else {
        for (const fac of ['market', 'battle', 'rhythm', 'card', 'life', 'temple', 'management']) {
          if (crashed) break;
          await page.evaluate((f) => document.querySelector(`[data-home-fac="${f}"]`)?.click(), fac);
          await page.waitForTimeout(2500); await closeAll();
          if (MARK_EACH) await mark(`${i}周目 ${fac}`);
          await goHome();
        }
        await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click').catch(() => {});
        await page.waitForTimeout(2000);
        await goHome();
        await page.waitForTimeout(3000);
        await mark(`${i}周目のあと`);
      }
    }
    if (!crashed) { await goHome(); await page.waitForTimeout(6000); await mark('最後の HOME'); }
  } catch (e) { console.log(`止まった: ${String(e.message).split('\n')[0].slice(0, 160)}`); }
  console.log(crashed ? `★ページが落ちた(起動から ${crashed}・${rows.length - 1} 回目のあと)` : 'ページは落ちなかった');
  if (Object.keys(nodeMsgs).length) console.log(`部品を添えた console の知らせ: ${Object.entries(nodeMsgs).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `${k} ×${n}`).join(' / ')}`);
  if (errors.length) console.log(`実行時エラー: ${[...new Set(errors)].slice(0, 3).join(' / ')}`);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ flow: FLOW, n: N, cpu: CPU, memLimit: MEM_LIMIT, crashed, rows }, null, 1));
  await browser.close().catch(() => {}); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
