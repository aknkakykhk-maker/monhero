#!/usr/bin/env node
// 場面ごとに使う物の一覧を、1つの物差しで測って表(md)に書き出す(落ちる件・第2段 B・2026-12-14・台帳 r1210-002 追記4)。
//   場面: HOME に居る・助手ライフ・モンヒロビートの曲えらび・演奏・事件簿・イベントの画面(足あとの RAID_JACK)・ビートクエストの戦いと結果。
//   場面ごとにブラウザを立て直し(前の場面の持ち物を混ぜない)、HOME(入る前) → 場面(--secs 秒) → HOME へ戻る、を測る。
//
//   node tools/run/scene-memory-table.js --device android|iphone [--secs 60] [--cpu 4] [--scenes home,life,select,play,jiken,event,quest]
//        [--quest-secs 240] [--json <出力>]
//   場面は既定の7つのほかに、masuLife(落ちた記録 id 31 の道順: マスモン一覧→強化→HOME→贈り物→HOME→助手ライフ・区切りごとに測る)
//   と lifeTabs(助手ライフの下のアイコンを1つずつ)。--masu <体数>・--masu-dyed <割合> で masuLife のマスモンの種を変える(2026-12-14)
//   --img-list: 区切りごとに新しく解いた絵を1枚ずつの MB で出す / --patch <json>: 測るブラウザの中だけで本体の文字を差し替えて比べる(本体のファイルは変えない)
//   node tools/run/scene-memory-table.js --md <出力.md> <測りの.json> [<測りの.json> …]   … 測った JSON から表を書き出す(人は書かない)
//
// 物差しは tools/mode/beat-quest-route-measure.js(元 docs/…/quest/quest-route-measure.js) の sample と同じ(道具は書き換えず、文字のまま読み込む):
//   tools/run/repeat-memory-measure.js の infra(描画のプロセスの置き場: 絵 cc/image_memory・層 cc/tile_memory・buffer 区画)と
//   pageCounters(生きている AudioBuffer・JS が握る new Image)、beat-quest-route-measure.js の totals(プロセスごとの private footprint)。
//   主に見る数は「GC のあとの描画−buf」(buf には Playwright の通信の記録が入るので引く)。
//   持ち物は本体の MEM_HELD.list()(10-core.jsx・第2段 A で登録した手放せる物の内訳)。
// 名乗り: android = 707x739@2.63・Android 10 の Chrome 158(社長の端末)/ iphone = 390x844@3・iOS 17 の Safari
//   (名乗りで変わる所: Android の軽い表示・iPhone の曲の区切り鳴らしなど)
// 通信は全部止める(本物の Supabase へ書かない)。保存データ(mh_*)は測るブラウザの中だけ。合格・不合格の検査ではなく数字を出す道具
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const REPO = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };

// ── 表を書き出す(測りの JSON から) ──
const SCENE_NAMES = { home: 'HOME に居る', life: '助手ライフ', select: 'モンヒロビートの曲えらび', play: 'モンヒロビートの演奏', jiken: '事件簿', event: 'イベントの画面(RAID_JACK)', quest: 'ビートクエストの戦い', questResult: 'ビートクエストの結果', masuLife: 'マスモン一覧→強化→HOME→贈り物→HOME→助手ライフ', lifeTabs: '助手ライフのタブごと' };
const writeMd = (outPath, files) => {
  const runs = files.map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
  const L = [];
  const v = (x) => (x == null || Number.isNaN(x) ? '-' : String(x));
  const d = (a, b) => (a == null || b == null ? '-' : `${b - a >= 0 ? '+' : ''}${b - a}`);
  L.push('<!-- tools/run/scene-memory-table.js --md で書き出した表(手で直さない) -->');
  // --fx と --no-fx の対は、別の節にまとめる(同じ名乗りの組で差を取る)
  const fxRuns = runs.filter((r) => r.fx && !r.noFx), noFxRuns = runs.filter((r) => r.noFx);
  for (const run of runs.filter((r) => !r.noFx)) {
    L.push(`## ${run.device === 'android' ? 'Android の名乗り(707x739@2.63・Chrome 158)' : 'iPhone の名乗り(390x844@3・Safari)'}`, '');
    L.push(`測った日: ${run.at}・CPU ${run.cpu} 倍遅く・場面ごとに ${run.secs} 秒(ビートクエストは ${run.questSecs} 秒まで)・場面ごとにブラウザを立て直す`, '');
    L.push('### 場面ごとの大きさ(MB・GC のあと。山は場面の中を5秒ごとに測った最大で GC しない)', '');
    L.push('| 場面 | 描画−buf 入る前 → 場面 (山) → 戻った後 | 全体 (山) | JS | 部品 (山) | 絵の置き場 (山) | 描画の層 | GPU | 生きている音 | `<img>` / 握る new Image | canvas 枚・百万画素 | 持ち物 MEM_HELD (山) |');
    L.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const s of run.scenes) {
      const a = s.before || {}, b = s.inside || {}, c = s.after || {}, p = s.peak || {};
      const name = SCENE_NAMES[s.key] || s.key;
      if (s.error && !s.inside) { L.push(`| ${name} | 測れなかった: ${String(s.error).slice(0, 80)} | | | | | | | | | | |`); continue; }
      L.push(`| ${name}${s.crashed ? ' ★落ちた' : ''} | ${v(a.rendNoBuf)} → **${v(b.rendNoBuf)}** (${v(p.rendNoBuf)}) → ${v(c.rendNoBuf)}(残り ${d(a.rendNoBuf, c.rendNoBuf)}${s.afterAtHome === false ? '・※HOME へ戻れず' : ''}) | ${v(b.all)} (${v(p.all)}) | ${v(b.js)} | ${v(b.nodes)} (${v(p.nodes)}) | ${v(b.img)} (${v(p.img)}) | ${v(b.tile)} | ${v(b.gpuP)} | ${v(b.abN)}本 ${v(b.abMB)} | ${v(b.imgN)} / ${v(b.imLive)} | ${v(b.canvas)}・${v(b.canvasMP)} | ${v(b.heldMB)} (${v(p.heldMB)}) |`);
    }
    L.push('', '### 持ち物(MEM_HELD)の内訳(MB・場面の終わり → 戻った後)', '');
    const names = [...new Set(run.scenes.flatMap((s) => [...((s.inside || {}).held || []), ...((s.after || {}).held || [])].map((x) => x.name)))];
    L.push(`| 場面 | ${names.join(' | ')} |`, `| --- |${names.map(() => ' --- |').join('')}`);
    for (const s of run.scenes) {
      if (!s.inside) continue;
      const get = (row, n) => { const x = ((row || {}).held || []).find((y) => y.name === n); return x ? x.mb : null; };
      L.push(`| ${SCENE_NAMES[s.key] || s.key} | ${names.map((n) => { const i = get(s.inside, n), o = get(s.after, n); return i == null && o == null ? '-' : `${v(i)} → ${v(o)}`; }).join(' | ')} |`);
    }
    L.push('', '### 場面の中の動き(秒・GC しない)', '');
    for (const s of run.scenes) {
      if (!s.ticks || !s.ticks.length) continue;
      L.push(`- ${SCENE_NAMES[s.key] || s.key}: 描画−buf ${s.ticks.map((t) => t.rendNoBuf).join('→')} / 部品 ${s.ticks.map((t) => t.nodes).join('→')} / 絵 ${s.ticks.map((t) => t.img).join('→')}`);
    }
    const errs = run.scenes.filter((s) => s.error).map((s) => `${SCENE_NAMES[s.key] || s.key}: ${String(s.error).slice(0, 120)}`);
    if (errs.length) L.push('', `道順で止まった所: ${errs.join(' / ')}`);
    L.push('');
  }
  for (const run of fxRuns) {
    const off = noFxRuns.find((r) => r.device === run.device);
    L.push(`## その場で作る見た目(${run.device === 'android' ? 'Android' : 'iPhone'} の名乗り・--fx${off ? ' と --no-fx の差' : ''})`, '');
    L.push('数は画面に見えている部品だけ。面積は影や filter が付いた部品の画素(百万)。長い仕事は場面に入ってからの 50ms 超の仕事の回数と合計。', '');
    L.push(`| 場面 | filter | backdrop | 影(重ね) | 字の影 | グラデ(重ね) | 付いた面積 | 動くアニメ | 長い仕事 | 描画−buf | GPU${off ? ' | 切ると 描画−buf / GPU / 長い仕事' : ''} |`);
    L.push(`| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | ---${off ? ' | ---' : ''} |`);
    for (const s of run.scenes) {
      const f = s.fx; if (!f || f.error || !s.inside) continue;
      const o = off && off.scenes.find((x) => x.key === s.key);
      const dd = (a, b) => (a == null || b == null ? '-' : `${b - a >= 0 ? '+' : ''}${b - a}`);
      const cmp = o && o.inside && o.fx ? ` | ${dd(s.inside.rendNoBuf, o.inside.rendNoBuf)} / ${dd(s.inside.gpuP, o.inside.gpuP)} / ${dd(f.longMs, o.fx.longMs)}ms` : off ? ' | -' : '';
      L.push(`| ${SCENE_NAMES[s.key] || s.key} | ${f.filter} | ${f.backdrop} | ${f.shadow}(${f.shadowLayers}) | ${f.textShadow} | ${f.grad}(${f.gradLayers}) | ${f.mpx} | ${f.anims} | ${f.longN}回 ${f.longMs}ms | ${v(s.inside.rendNoBuf)} | ${v(s.inside.gpuP)}${cmp} |`);
    }
    L.push('', '面積の大きい持ち主(場面ごとの上位・前もって画像にしたときの絵の置き場の目安 = 面積×4 バイト):', '');
    for (const s of run.scenes) {
      const f = s.fx; if (!f || f.error || !f.top) continue;
      L.push(`- ${SCENE_NAMES[s.key] || s.key}: ${f.top.slice(0, 5).map((t) => `${t.k} ${t.n}個 ${t.mpx}百万画素(画像なら約 ${Math.round(t.mpx * 4)}MB)[${Object.entries(t.kinds).map(([k, n]) => `${k}${n}`).join('・')}]`).join(' / ')}`);
      if (f.enc && f.enc.length) L.push(`  - canvas を絵にした所: ${f.enc.map((e) => `${e.k} ×${e.n} ${e.ms}ms`).join(' / ')}`);
    }
    L.push('');
  }
  fs.writeFileSync(outPath, L.join('\n'));
  console.log(`表を書いた: ${path.relative(REPO, outPath)}`);
};
if (args.includes('--md')) { const out = path.resolve(opt('--md')); writeMd(out, args.filter((a, i) => a.endsWith('.json') && args[i - 1] !== '--md')); process.exit(0); }

// ── 測る ──
const DEVICE = opt('--device', 'android');
const SECS = Number(opt('--secs', '60'));
const QUEST_SECS = Number(opt('--quest-secs', '240'));
const CPU = Number(opt('--cpu', '4'));
const JSON_OUT = opt('--json', '');
// --fx … その場で作る見た目(filter・backdrop-filter・影の重ね・グラデーション・アニメ・toDataURL/toBlob・canvas の描き方)を場面ごとに数え、
//        場面のあいだの長い仕事(50ms 超)を足し合わせる(窓口 12/13「画像を駆使したら軽くなるところ」)
// --no-fx … 影と filter の類(filter・backdrop-filter・box-shadow・text-shadow・drop-shadow)を全部切って測る。--fx の測りと比べた差が
//        「前もって画像にしたときの効きの上限」(画像にすると、その分の絵の置き場が増える。表に幅×高さ×4 の目安を出す)
const FX = args.includes('--fx') || args.includes('--no-fx'), NO_FX = args.includes('--no-fx');
const FX_INIT = () => {
  const lt = window.__mhLong = { n: 0, ms: 0, top: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) { lt.n += 1; lt.ms += e.duration; } }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  // canvas を絵の文字(data:)・Blob にする所: 回数・時間・どこから(呼び出しの2〜3段)
  const enc = window.__mhEncode = {};
  const wrap = (proto, name) => { const f = proto[name]; if (!f) return; proto[name] = function (...a) { const t = performance.now(); const r = f.apply(this, a); const ms = performance.now() - t; const st = (new Error().stack || '').split('\n').slice(2, 4).map((l) => l.trim().replace(/^at /, '').replace(/\s*\(?https?:\/\/[^/]+\/monster-hero\/[^)]*\)?/, '')).join(' < '); const k = `${name} ${this.width}x${this.height} ${st}`; const e = enc[k] = enc[k] || { n: 0, ms: 0 }; e.n += 1; e.ms += ms; return r; }; };
  wrap(HTMLCanvasElement.prototype, 'toDataURL'); wrap(HTMLCanvasElement.prototype, 'toBlob');
  if (window.__MH_NO_FX) document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '*,*::before,*::after{filter:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important;text-shadow:none!important}'; document.head.appendChild(st); });
};
// 画面の中の「その場で作る見た目」を数える(印 data-* か class の頭で寄せる。見える物だけ)
const FX_SURVEY = () => {
  const groups = {}; const tot = { filter: 0, backdrop: 0, shadow: 0, shadowLayers: 0, textShadow: 0, grad: 0, gradLayers: 0, area: 0 };
  const keyOf = (el) => { for (let x = el, d = 0; x && d < 6; x = x.parentElement, d++) { for (const a of x.attributes || []) if (/^data-(?!reactroot)/.test(a.name)) return a.name.replace(/^data-/, ''); } const c = String(el.className && el.className.baseVal != null ? el.className.baseVal : el.className || '').split(/\s+/)[0]; return c ? `.${c.slice(0, 30)}` : el.localName; };
  const layers = (v) => (v && v !== 'none' ? v.split(/,(?![^(]*\))/).length : 0);
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) continue;
    const cs = getComputedStyle(el); const hit = [];
    if (cs.filter && cs.filter !== 'none') { tot.filter += 1; hit.push(/blur/.test(cs.filter) ? 'filter(blur)' : /drop-shadow/.test(cs.filter) ? 'filter(drop-shadow)' : 'filter'); }
    const bd = cs.backdropFilter || cs.webkitBackdropFilter; if (bd && bd !== 'none') { tot.backdrop += 1; hit.push('backdrop'); }
    const sl = layers(cs.boxShadow); if (sl) { tot.shadow += 1; tot.shadowLayers += sl; hit.push(`影${sl}`); }
    if (cs.textShadow && cs.textShadow !== 'none') { tot.textShadow += 1; hit.push('字の影'); }
    const gl = (String(cs.backgroundImage).match(/gradient\(/g) || []).length; if (gl) { tot.grad += 1; tot.gradLayers += gl; hit.push(`グラデ${gl}`); }
    if (!hit.length) continue;
    const a = Math.round(r.width * r.height * devicePixelRatio * devicePixelRatio); tot.area += a;
    const k = keyOf(el); const g = groups[k] = groups[k] || { n: 0, area: 0, kinds: {} }; g.n += 1; g.area += a; for (const h of hit) g.kinds[h.replace(/\d+$/, '')] = (g.kinds[h.replace(/\d+$/, '')] || 0) + 1;
  }
  let anims = 0; try { anims = document.getAnimations().filter((x) => x.playState === 'running').length; } catch (e) {}
  const top = Object.entries(groups).sort((x, y) => y[1].area - x[1].area).slice(0, 8).map(([k, g]) => ({ k, n: g.n, mpx: Math.round(g.area / 100000) / 10, kinds: g.kinds }));
  const enc = Object.entries(window.__mhEncode || {}).sort((x, y) => y[1].ms - x[1].ms).slice(0, 5).map(([k, e]) => ({ k: k.slice(0, 160), n: e.n, ms: Math.round(e.ms) }));
  const lt = window.__mhLong || { n: 0, ms: 0 };
  return { ...tot, mpx: Math.round(tot.area / 100000) / 10, anims, top, enc, longN: lt.n, longMs: Math.round(lt.ms) };
};
const SCENES = opt('--scenes', 'home,life,select,play,jiken,event,quest').split(',').filter(Boolean);
const DEV = DEVICE === 'android'
  ? { viewport: { width: 707, height: 739 }, deviceScaleFactor: 2.63, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' };
const PORT = 8000 + Math.floor(Math.random() * 900);
let playwright;
try { playwright = require('playwright'); } catch (e) { try { playwright = require(path.join(REPO, 'tools', 'node_modules', 'playwright')); } catch (e2) { console.log('SKIP: playwright が無い'); process.exit(0); } }
const { quietBootSeed } = require(path.join(REPO, 'tools', 'boot', 'quiet-boot-seed'));

// 道具の関数を読み込む(書き換えない・文字を切り出して評価する)
const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const cut = (text, head, tail) => { const a = text.indexOf(head); if (a < 0) throw new Error(`見つからない: ${head}`); const b = text.indexOf(tail, a); return text.slice(a, b + tail.length); };
const RMM = src('tools/run/repeat-memory-measure.js');
const QRM = src('tools/mode/beat-quest-route-measure.js');
const pageCounters = new Function(`${cut(RMM, 'const pageCounters = () => {', '\n};')}; return pageCounters;`)();
const infra = new Function('ALL_ALLOC', 'IMG_KEYS', 'IMG_LIST', `${cut(RMM, 'const infra = async (browser) => {', '\n  return out;\n};')}; return infra;`)(false, false, args.includes('--img-list'));
const totals = new Function(`${cut(QRM, 'const totals = async (browser) => {', '\n};')}; return totals;`)();
// ビートクエストの技の短い譜面を本物の時間で叩く手(quest-route-measure.js と同じく、演奏の画面が外れたら rAF を止める写しにする)
const TS = src('tools/mode/beat-quest-turn-shots.js');
const HANDS_SRC = cut(TS, 'const HANDS = ([from, notesIn]) => {', '\n};');
const HANDS_STOP = '    requestAnimationFrame(step);\n  };';
if (!HANDS_SRC.includes(HANDS_STOP)) throw new Error('HANDS の止め所が見つからない');
const HANDS = new Function(`${HANDS_SRC.replace(HANDS_STOP, '    if (area.isConnected) requestAnimationFrame(step);\n  };')}; return HANDS;`)();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(REPO, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(REPO) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

// 測るブラウザの中の準備(quest-route-measure.js の INIT と同じ。ビートクエストの見る印と、技の曲の時計の差し替えを含む)
const INIT = cut(QRM, 'const INIT = () => {', '\n};');
const init = new Function(`${INIT}; return INIT;`)();

// masuLife の種: マスモンを多く持つ人(落ちた記録 id 31 の一覧は部品 1555・<img> 282)を、測るブラウザの中だけで作る。既にあれば足さない
const MASU_SEED_N = Number(opt('--masu', '300'));
const MASU_SEED_BASES = ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro', 'Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi', 'Ark', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy'];
// --masu-dyed <割合>: その割合のマスモンを染めた子にする(色の組は助手のマスモンと同じ書き方。組み合わせは子ごとに変える)
const MASU_SEED_DYED = Number(opt('--masu-dyed', '0'));
const masuSeed = ([n, bases, dyed]) => { try { if (localStorage.getItem('mh_masu_mons')) return; const cs = ['red', 'blue', 'pink', 'green', 'orange', 'black', 'sky', 'magenta', 'white']; const a = []; for (let i = 0; i < n; i++) { const m = { id: `m${i + 1}`, baseId: bases[i % bases.length], name: `マスモン${i + 1}`, bondXp: 5000, createdAt: i + 1 }; if (i < n * dyed) m.colors = [`${cs[i % 9]}@80`, `${cs[(i + 3) % 9]}@60`, null]; a.push(m); } localStorage.setItem('mh_masu_mons', JSON.stringify(a)); } catch (e) {} };
// 助手ライフの中の絵(<img> と style の url())を、元の大きさ×4(解いた絵の目安)の大きい順に。出している大きさ(CSS 画素×倍率)も並べて、出す大きさより大きい絵を見つける
const LIFE_ASSETS = async () => {
  const host = document.querySelector('[data-assistant-life-screen]') || document.body;
  const dpr = window.devicePixelRatio || 1; const map = new Map();
  const put = (url, el) => { if (!url || url.startsWith('data:')) return; const r = el.getBoundingClientRect(); const o = map.get(url) || { url, n: 0, showW: 0, showH: 0 }; o.n += 1; o.showW = Math.max(o.showW, Math.round(r.width * dpr)); o.showH = Math.max(o.showH, Math.round(r.height * dpr)); map.set(url, o); };
  host.querySelectorAll('img').forEach((im) => put(im.currentSrc || im.src, im));
  host.querySelectorAll('*').forEach((el) => { const bg = getComputedStyle(el).backgroundImage; if (!bg || bg === 'none') return; for (const m of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g)) put(new URL(m[1], document.baseURI).href, el); });
  const out = [];
  for (const o of map.values()) {
    const im = new Image(); im.src = o.url; try { await im.decode(); } catch (e) {}
    out.push({ file: decodeURIComponent(o.url.replace(/^.*\/monster-hero\//, '')), w: im.naturalWidth, h: im.naturalHeight, mb: Math.round(im.naturalWidth * im.naturalHeight * 4 / 104857.6) / 10, n: o.n, showW: o.showW, showH: o.showH });
  }
  out.sort((a, b) => b.mb - a.mb);
  // 助手ライフを開いてから読み込んだ絵(画面から外れた物も。window.__mhLifeT0 は開く前に道具が置く)
  const t0 = Number(window.__mhLifeT0) || 0; const seen = new Set(); const loaded = [];
  for (const e of performance.getEntriesByType('resource')) {
    if (e.startTime < t0 || seen.has(e.name) || !/\.(png|jpe?g|webp|gif|svg)(\?|$)/i.test(e.name)) continue; seen.add(e.name);
    const im = new Image(); im.src = e.name; try { await im.decode(); } catch (x) {}
    loaded.push({ file: decodeURIComponent(e.name.replace(/^.*\/monster-hero\//, '')), w: im.naturalWidth, h: im.naturalHeight, mb: Math.round(im.naturalWidth * im.naturalHeight * 4 / 104857.6) / 10, kb: Math.round((e.encodedBodySize || e.transferSize || 0) / 1024) });
  }
  loaded.sort((a, b) => b.mb - a.mb);
  const groups = {}; for (const x of loaded) { const g = x.file.replace(/\/[^/]*$/, ''); groups[g] = groups[g] || { n: 0, mb: 0 }; groups[g].n += 1; groups[g].mb = Math.round((groups[g].mb + x.mb) * 10) / 10; }
  return { total: Math.round(out.reduce((t, x) => t + x.mb, 0)), count: out.length, top: out.slice(0, 15),
    loadedTotal: Math.round(loaded.reduce((t, x) => t + x.mb, 0)), loadedCount: loaded.length, loadedGroups: groups, loadedTop: loaded.slice(0, 25) };
};

// 画面に出ている絵(<img> と style の url())の元の大きさ×4。解き直さない(decode を呼ぶと測りの絵の置き場が増える)
const SHOWN_ASSETS = async () => {
  const host = document.querySelector('[data-assistant-life-screen]') || document.body; const map = new Map();
  host.querySelectorAll('img').forEach((im) => { const u = im.currentSrc || im.src; if (u && !u.startsWith('data:')) map.set(u, { w: im.naturalWidth, h: im.naturalHeight }); });
  const bgs = []; host.querySelectorAll('*').forEach((el) => { const bg = getComputedStyle(el).backgroundImage; if (!bg || bg === 'none') return; for (const m of bg.matchAll(/url\(["']?([^"')]+)["']?\)/g)) { const u = new URL(m[1], document.baseURI).href; if (!map.has(u) && !u.startsWith('data:')) bgs.push(u); } });
  for (const u of [...new Set(bgs)]) { const im = new Image(); await new Promise((r) => { im.onload = im.onerror = r; im.src = u; setTimeout(r, 3000); }); map.set(u, { w: im.naturalWidth, h: im.naturalHeight }); }
  const out = [...map].map(([u, x]) => ({ file: decodeURIComponent(u.replace(/^.*\/monster-hero\//, '').replace(/\?.*$/, '')), mb: Math.round(x.w * x.h * 4 / 104857.6) / 10, w: x.w, h: x.h })).sort((a, b) => b.mb - a.mb);
  return { total: Math.round(out.reduce((t, x) => t + x.mb, 0)), n: out.length, top: out.slice(0, 8) };
};

// 1つの場面を、新しいブラウザで測る
const measureScene = async (key, server) => {
  const out = { key, ticks: [] };
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const ctx = await browser.newContext(DEV);
  const page = await ctx.newPage();
  let crashed = null; const t0 = Date.now(); const sec = () => Math.round((Date.now() - t0) / 1000);
  page.on('crash', () => { crashed = crashed || `${sec()}秒`; });
  await page.addInitScript(init);
  await page.addInitScript(quietBootSeed());
  await page.addInitScript(pageCounters);
  if (key === 'masuLife') await page.addInitScript(masuSeed, [MASU_SEED_N, MASU_SEED_BASES, MASU_SEED_DYED]);
  if (NO_FX) await page.addInitScript(() => { window.__MH_NO_FX = true; });
  if (FX) await page.addInitScript(FX_INIT);
  // --patch <json>: 測るブラウザの中だけで本体の文字を差し替える([[元, 先], …])。どの処理が絵の置き場を増やすかを切り分ける用(本体のファイルは変えない)
  const PATCH = opt('--patch', '') ? JSON.parse(fs.readFileSync(opt('--patch', ''), 'utf8')) : null;
  if (PATCH && key !== 'quest') await page.route(/\/(game\/[^/?]+|game-system\.compiled)\.js(\?|$)/, async (route) => { const res = await route.fetch(); let body = await res.text(); for (const [a, b] of PATCH) if (body.includes(a)) { body = body.split(a).join(b); console.log(`   差し替えた: ${route.request().url().replace(/^.*\/monster-hero\//, '').replace(/\?.*$/, '')} ${a.slice(0, 50)}`); } await route.fulfill({ response: res, body }); });
  if (key === 'quest') await page.route('**/game-system.compiled.js*', async (route) => { const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_RELEASE = false;'; if (!body.includes(a)) console.log('差し替えが当たらない: BEAT_QUEST_RELEASE'); body = body.replace(a, 'const BEAT_QUEST_RELEASE = true;'); await route.fulfill({ response: res, body }); });
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');

  let busy = false;
  const sample = async (gc) => {
    if (crashed) return null;
    while (busy) await page.waitForTimeout(100);
    busy = true;
    try {
      if (gc) { await cdp.send('Runtime.discardConsoleEntries').catch(() => {}); for (let i = 0; i < 2; i++) { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(400); } }
      const m = Object.fromEntries(((await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics || []).map((x) => [x.name, x.value]));
      const p = await page.evaluate(() => {
        let px = 0; const cs = document.getElementsByTagName('canvas'); for (let k = 0; k < cs.length; k++) px += (cs[k].width || 0) * (cs[k].height || 0);
        let held = null, heldMB = null; try { if (typeof MEM_HELD === 'object') { held = MEM_HELD.list(); heldMB = MEM_HELD.totalMB(); } } catch (e) {}
        return { imgN: document.images.length, canvas: cs.length, canvasMP: Math.round(px / 100000) / 10,
          abN: window.__mhLiveAudio ? window.__mhLiveAudio.n : null, abMB: window.__mhLiveAudio ? Math.round(window.__mhLiveAudio.bytes / 1048576) : null,
          imLive: window.__mhLiveImages ? window.__mhLiveImages.n : null, js: Math.round(performance.memory.usedJSHeapSize / 1048576), held, heldMB };
      }).catch(() => ({}));
      const inf = await infra(browser).catch(() => ({}));
      const tot = await totals(browser).catch(() => ({}));
      return { t: sec(), ...p, imgIds: inf.imgIds, img: inf.img, tile: inf.tile, buf: inf.buf, rend: tot.rend, rendNoBuf: tot.rend != null && inf.buf != null ? tot.rend - inf.buf : null, gpuP: tot.gpuP, all: tot.all, nodes: m.Nodes };
    } finally { busy = false; }
  };
  const peak = {};
  const tick = async () => { const r = await sample(false); if (!r) return; out.ticks.push({ t: r.t, rendNoBuf: r.rendNoBuf, nodes: r.nodes, img: r.img }); for (const k of ['rendNoBuf', 'all', 'nodes', 'img', 'heldMB', 'abMB']) if (Number.isFinite(r[k])) peak[k] = Math.max(peak[k] || 0, r[k]); };
  let ticker = null;
  const startTicks = () => { ticker = setInterval(() => { tick().catch(() => {}); }, 5000); };
  const stopTicks = async () => { if (ticker) clearInterval(ticker); ticker = null; while (busy) await page.waitForTimeout(100); };

  const clickSel = (s) => page.evaluate((x) => { const b = document.querySelector(x); if (!b || b.disabled) return false; b.click(); return true; }, s).catch(() => false);
  const clickText = (s) => page.evaluate((x) => { const rx = new RegExp(x); const b = [...document.querySelectorAll('button')].find((y) => y.offsetParent && !y.disabled && rx.test((y.innerText || y.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, s).catch(() => false);
  const has = (s) => page.evaluate((x) => !!document.querySelector(x), s).catch(() => false);
  const waitSel = (s, ms = 20000) => page.locator(s).first().waitFor({ timeout: ms }).then(() => true).catch(() => false);
  const closeAll = async () => { for (let i = 0; i < 10; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$'))) break; await page.waitForTimeout(300); } };
  const atHome = () => page.evaluate(() => !!document.querySelector('main.mh-home-scene') && !!document.querySelector('[data-home-fac="rhythm"]')).catch(() => false);
  // HOME へ戻る(repeat-memory-measure.js の goHome と同じ押し方)
  const goHome = async () => {
    for (let i = 0; i < 20 && !crashed && !(await atHome()); i++) {
      if (!(await clickText('^(HOME|ホーム|ホームへ|HOMEへ戻る|ホームに戻る)$')) && !(await clickText('^(閉じる|とじる|OK|あとで)$')) && !(await clickText('^(← ?)?(戻る|もどる)$|^←$|^(モード選び|HOME|ホーム)へ戻る$'))) {
        await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled).map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => r.top < 120 && r.left < 120 && r.width > 0).sort((a, c) => a[1].top - c[1].top)[0]; if (b) b[0].click(); }).catch(() => {});
      }
      await page.waitForTimeout(800);
    }
    await page.waitForTimeout(1200); await closeAll();
  };
  const dwell = async (ms, step) => { const until = Date.now() + ms; let k = 0; while (Date.now() < until && !crashed) { if (step) await step(k++); else await page.waitForTimeout(1000); } };

  try {
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    await page.waitForTimeout(2500); await closeAll();
    if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await page.waitForTimeout(6000);
    out.before = await sample(true);
    if (FX) await page.evaluate(() => { const l = window.__mhLong; if (l) { l.n = 0; l.ms = 0; } for (const k of Object.keys(window.__mhEncode || {})) delete window.__mhEncode[k]; }).catch(() => {});
    startTicks();

    if (key === 'home') {
      await dwell(SECS * 1000);
    } else if (key === 'life') {
      // 助手ライフ: 中の札(部屋・地図・場所)を順に押す(repeat-memory-measure.js --flow life と同じ)
      await page.evaluate(() => { window.__mhLifeT0 = performance.now(); }).catch(() => {});
      await clickSel('[data-home-fac="life"]');
      if (!(await waitSel('[data-assistant-life-screen]', 15000))) throw new Error('助手ライフが開かない');
      await dwell(SECS * 1000, async (k) => {
        await page.evaluate((i) => { const host = document.querySelector('[data-assistant-life-screen]'); if (!host) return; const bs = [...host.querySelectorAll('[data-assistant-life-room-act],[data-assistant-life-map-act],[data-assistant-life-map-place],[data-assistant-life-land],[role="tab"]')].filter((b) => b.offsetParent && !b.disabled); if (bs.length) bs[i % bs.length].click(); }, k).catch(() => {});
        await page.waitForTimeout(2000);
      });
    } else if (key === 'masuLife') {
      // 落ちた記録 id 31 の足あとの順: M/B管理 → マスモン一覧 → 強化 → HOME → 贈り物 → HOME → 助手ライフ。区切りごとに GC のあとで測る(out.steps)
      out.steps = [];
      const stepAt = async (name) => { const r = await sample(true); if (r) out.steps.push({ name, ...r }); };
      await clickSel('[data-home-fac="management"]'); await page.waitForTimeout(2500); await closeAll();
      if (!(await clickText('マスモン一覧'))) throw new Error('マスモン一覧の入口が無い');
      await page.waitForTimeout(6000);
      // 一覧を下まで流して絵を読ませる
      for (let k = 0; k < 12; k++) { await page.evaluate(() => { const els = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 50 && /auto|scroll/.test(getComputedStyle(e).overflowY)); (els.sort((a, b) => b.scrollHeight - a.scrollHeight)[0] || document.scrollingElement).scrollBy(0, 900); }).catch(() => {}); await page.waitForTimeout(700); }
      await stepAt('マスモン一覧');
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-mh-screen] button')].find((x) => x.offsetParent && /マスモン\d/.test(x.innerText || '')); if (b) b.click(); }).catch(() => {});
      await page.waitForTimeout(2500);
      if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button[aria-label$="を強化"]')].find((x) => x.offsetParent); if (!b) return false; b.click(); return true; }).catch(() => false))) out.stepError = '強化の入口が無い';
      await page.waitForTimeout(5000); await stepAt('強化');
      await goHome(); await page.waitForTimeout(4000); await stepAt('HOME');
      if (await clickText('ギフト|プレゼント|贈り物')) { await page.waitForTimeout(3000); await goHome(); await page.waitForTimeout(3000); await stepAt('贈り物→HOME'); }
      await page.evaluate(() => { window.__mhLifeT0 = performance.now(); }).catch(() => {});
      await clickSel('[data-home-fac="life"]');
      if (!(await waitSel('[data-assistant-life-screen]', 15000))) throw new Error('助手ライフが開かない');
      await page.waitForTimeout(4000); await stepAt('助手ライフを開いた直後');
      await dwell(SECS * 1000, async (k) => {
        await page.evaluate((i) => { const host = document.querySelector('[data-assistant-life-screen]'); if (!host) return; const bs = [...host.querySelectorAll('[data-assistant-life-room-act],[data-assistant-life-map-act],[data-assistant-life-map-place],[data-assistant-life-land],[role="tab"]')].filter((b) => b.offsetParent && !b.disabled); if (bs.length) bs[i % bs.length].click(); }, k).catch(() => {});
        await page.waitForTimeout(2000);
      });
    } else if (key === 'lifeTabs') {
      // 助手ライフを開き、下のアイコン(data-assistant-life-icon)を1つずつ押して、そのたびに GC のあとで測る(out.steps)。戻るのは家
      out.steps = [];
      await clickSel('[data-home-fac="life"]');
      if (!(await waitSel('[data-assistant-life-screen]', 15000))) throw new Error('助手ライフが開かない');
      await page.waitForTimeout(5000);
      let prevIds = (out.before && out.before.imgIds) || {};
      const stepAt = async (name) => {
        const r = await sample(true); const a = await page.evaluate(`(${SHOWN_ASSETS})()`).catch(() => null); if (!r) return;
        // --img-list: 前の区切りから新しく解かれた絵(1枚ずつの MB・大きい順)と、消えた絵の合計
        if (r.imgIds) { const ids = r.imgIds; const fresh = Object.entries(ids).filter(([id]) => !prevIds[id]).map(([, e]) => Math.round(e.b / 104857.6) / 10).sort((x, y) => y - x); const gone = Object.entries(prevIds).filter(([id]) => !ids[id]).reduce((t, [, e]) => t + e.b, 0); r.fresh = { n: fresh.length, mb: Math.round(fresh.reduce((t, x) => t + x, 0)), top: fresh.slice(0, 20), goneMB: Math.round(gone / 1048576) }; prevIds = ids; delete r.imgIds; }
        out.steps.push({ name, ...r, shown: a });
      };
      await stepAt('開いた(家)');
      const icons = await page.evaluate(() => [...document.querySelectorAll('[data-assistant-life-icon]')].map((b) => b.getAttribute('data-assistant-life-icon'))).catch(() => []);
      for (const k of [...new Set(icons)]) {
        await clickSel(`[data-assistant-life-icon="${k}"]`); await page.waitForTimeout(5000);
        // 地図は場所の札を順に押す(場所ごとの背景を読ませる)
        if (k === 'where') { for (let i = 0; i < 8; i++) { await page.evaluate((j) => { const bs = [...document.querySelectorAll('[data-assistant-life-map-place]')].filter((b) => b.offsetParent); if (bs[j]) bs[j].click(); }, i).catch(() => {}); await page.waitForTimeout(1500); } }
        await stepAt(k);
      }
      await clickSel('[data-assistant-life-icon="house"]'); await page.waitForTimeout(4000); await stepAt('家へ戻した');
    } else if (key === 'select' || key === 'play') {
      await clickSel('[data-home-fac="rhythm"]');
      if (!(await waitSel('[data-rhythm-mode-select]', 40000))) throw new Error('モンヒロビートが開かない');
      await page.waitForTimeout(800); await closeAll();
      await clickText('ソロライブ');
      if (!(await waitSel('[data-rhythm-demo-start]', 30000))) throw new Error('曲えらびが開かない');
      await page.waitForTimeout(800); await closeAll(); await clickSel('[data-rhythm-event-notice-close]');
      // 曲えらび: 4秒ごとに次の曲を選ぶ(選ぶと試聴が鳴る・一覧が流れて絵が読まれる)
      const pick = (k) => page.evaluate((i) => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((b) => !b.querySelector('[data-rhythm-song-row-corner-marks]')); const b = rows[i % Math.max(1, rows.length)]; if (!b) return null; b.scrollIntoView({ block: 'center' }); b.click(); return b.getAttribute('data-rhythm-song-row'); }, k).catch(() => null);
      if (key === 'select') await dwell(SECS * 1000, async (k) => { await pick(k * 2); await page.waitForTimeout(4000); });
      else {
        await pick(0); await page.waitForTimeout(4000);
        await clickSel('[data-rhythm-demo-start]');
        if (!(await waitSel('[data-rhythm-song-intro],[data-rhythm-play-area]', 40000))) throw new Error('演奏に入れない');
        await dwell(SECS * 1000);
      }
    } else if (key === 'jiken') {
      // 事件簿: 新しく始めて、本文を送り続ける(repeat-memory-measure.js --novel と同じ押し方)
      const opened = await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' })).catch(() => false);
      if (!opened) throw new Error('事件簿が開かない');
      await page.locator('[data-xmas-novel-new]').click({ timeout: 15000 });
      await page.waitForTimeout(1500);
      await dwell(SECS * 1000, async () => {
        const st = await page.evaluate(() => ({ end: !!document.querySelector('[data-xmas-novel-ending-card]'), sheet: !!document.querySelector('[data-xmas-novel-sheet]'), card: !!document.querySelector('[data-xmas-novel-card]') })).catch(() => ({}));
        if (st.end) { await page.waitForTimeout(1000); return; }
        if (st.sheet) { await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]'); if (e) e.click(); }).catch(() => {}); await page.waitForTimeout(150); await clickSel('[data-xmas-novel-decide]:not([disabled])'); await page.waitForTimeout(600); return; }
        await page.evaluate((card) => document.querySelector(card ? '[data-xmas-novel-card]' : '.mh-nv-stage')?.click(), st.card).catch(() => {});
        await page.waitForTimeout(900);
      });
    } else if (key === 'event') {
      // イベントの画面(足あとの RAID_JACK): デバッグのレイドの入口から入る(repeat-memory-measure.js の openDebugRaid と同じ道)
      await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
      await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
      await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
      await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
      await page.locator('footer button[aria-label=""]').dispatchEvent('click');
      await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
      await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
      await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
      if (!(await waitSel('[data-raid-fight-tier]', 20000))) throw new Error('イベントの画面が開かない');
      await dwell(SECS * 1000);
    } else if (key === 'quest') {
      // ビートクエスト(公開前・手元で公開の印を入れる): 遠征に出て、技の短い譜面を叩き、結果まで(quest-route-measure.js と同じ押し方)
      await clickSel('[data-home-fac="rhythm"]');
      await waitSel('[data-rhythm-mode-hub]', 40000); await closeAll();
      await clickSel('[data-rhythm-mode-hub]'); await waitSel('[data-rhythm-hub]'); await closeAll();
      await clickSel('[data-rhythm-hub-quest]');
      if (!(await waitSel('[data-beat-quest]'))) throw new Error('クエストの画面が開かない');
      await closeAll();
      if (!(await clickSel('[data-beat-quest-start]')) || !(await waitSel('[data-beat-quest-battle]', 30000))) throw new Error('遠征に出られない');
      const playOne = async () => {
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
        await page.evaluate(() => { window.__mhSong = null; window.__mhFrozen = null; (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]') || document.querySelector('[data-beat-quest-rest]')).click(); }).catch(() => {});
        if (!(await waitSel('[data-rhythm-play-area]', 30000))) return;
        const ok = await page.waitForFunction(() => {
          if (window.__mhSong) return true;
          const h = window.__mhTestHooks, c = window.__mhSongCtx; const ms = h && h.rhythmSongMs ? h.rhythmSongMs() : null;
          if (!c || !(ms > 0)) return false;
          const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(c) / 1000 : 0;
          window.__mhSong = { ctx: c, t: c.currentTime, offset: ms / 1000 + lat, chunked: true }; return true;
        }, null, { timeout: 60000, polling: 50 }).then(() => true).catch(() => false);
        if (ok) {
          const info = await page.evaluate(() => { const s = window.__mhSong; const q = (window.__mhTestHooks && window.__mhTestHooks.rhythmNotes ? window.__mhTestHooks.rhythmNotes() : []); return { offset: s.offset, notes: q.map((n) => JSON.parse(JSON.stringify(n))) }; });
          const from = info.offset + 0.2;
          await page.evaluate((s) => window.__mhFreezeSong(s), from);
          for (const n of info.notes) { const d = dirs.find(([t, sb]) => Math.abs(t - n.timeMs) < 2 && sb === n.subLane); if (d) { n.flickDir = d[2]; n.type = 'FLICK'; } }
          await page.evaluate(HANDS, [from, info.notes]).catch(() => {});
        }
        await page.locator('[data-rhythm-play-area]').first().waitFor({ state: 'detached', timeout: 180000 }).catch(() => {});
        await page.evaluate(() => { window.__mhFrozen = null; }).catch(() => {});
        await waitSel('[data-beat-quest-battle]', 30000);
        await page.waitForTimeout(3500);
      };
      const until = Date.now() + QUEST_SECS * 1000; let turns = 0;
      while (Date.now() < until && !crashed) {
        await page.waitForTimeout(800);
        if (await has('[data-beat-quest-drops]')) { await page.waitForTimeout(1500); await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-drops] button'); if (b) b.click(); else document.querySelector('[data-beat-quest-drop-skip]')?.click(); }).catch(() => {}); await page.waitForTimeout(1200); continue; }
        if ((await has('[data-beat-quest-next]')) || (await has('[data-beat-quest-close]'))) break; // 結果
        if ((await has('[data-beat-quest-attack]:not([disabled])')) || (await has('[data-beat-quest-guard]'))) { turns += 1; await playOne(); if (await has('[data-beat-quest-battle]')) out.battle = await sample(true); continue; }
        if (await has('[data-beat-quest-rest]')) { await clickSel('[data-beat-quest-rest]'); await page.waitForTimeout(1500); continue; }
        await closeAll();
      }
      out.turns = turns;
      // 戦いの終わり(結果が出たなら結果の画面)を「場面」として測る。結果が出たら別の行にも分ける
      if ((await has('[data-beat-quest-next]')) || (await has('[data-beat-quest-close]'))) {
        await page.waitForTimeout(2500);
        out.result = await sample(true);
        await clickSel('[data-beat-quest-next]') || await clickSel('[data-beat-quest-close]'); await page.waitForTimeout(2000);
        await clickSel('[data-beat-quest-close]'); await page.waitForTimeout(1500);
      }
    }
    await stopTicks();
    if (FX) out.fx = await page.evaluate(`(${FX_SURVEY})()`).catch((e) => ({ error: String(e.message).slice(0, 100) }));
    out.inside = key === 'quest' && out.battle ? out.battle : await sample(true);
    // 助手ライフの絵の一覧は、測ったあとで(中で絵を解くので、先に呼ぶと絵の置き場が増えて見える)
    if ((key === 'life' || key === 'masuLife') && !crashed) out.lifeAssets = await page.evaluate(`(${LIFE_ASSETS})()`).catch((e) => ({ error: String(e.message).slice(0, 100) }));
    out.peak = { ...peak };
    // 演奏は「やめる」で曲えらびへ抜けてから HOME へ(goHome の押し方では演奏の画面から出られなかった・2026-12-14 に気づいた)
    if (key === 'play') { for (let k = 0; k < 5; k++) { await clickSel('[data-rhythm-pause]'); if (await waitSel('[data-rhythm-pause-menu]', 1500)) break; } await clickSel('[data-rhythm-pause-exit]'); await page.waitForTimeout(2500); await closeAll(); }
    await goHome(); await page.waitForTimeout(5000);
    out.after = await sample(true);
    out.afterAtHome = await atHome(); // HOME へ戻れたか(戻れていなければ「戻った後」は場面の中の値)
  } catch (e) { out.error = String(e.message).split('\n')[0].slice(0, 200); await stopTicks(); if (!out.inside && !crashed) out.inside = await sample(true).catch(() => null); out.peak = { ...peak }; }
  out.crashed = crashed;
  await browser.close().catch(() => {});
  return out;
};

(async () => {
  const server = await serve();
  const run = { fx: FX, noFx: NO_FX, device: DEVICE, at: new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ') + ' JST', cpu: CPU, secs: SECS, questSecs: QUEST_SECS, scenes: [] };
  for (const key of SCENES) {
    console.log(`── ${SCENE_NAMES[key] || key}(${DEVICE})`);
    const r = await measureScene(key, server);
    const f = (x) => (x ? `描画−buf ${x.rendNoBuf} 全体 ${x.all} JS ${x.js} 部品 ${x.nodes} 絵 ${x.img} 層 ${x.tile} 音 ${x.abMB} 持ち物 ${x.heldMB}` : '-');
    console.log(`   入る前 ${f(r.before)}\n   場面   ${f(r.inside)}\n   山     ${JSON.stringify(r.peak)}\n   戻った ${f(r.after)}${r.turns != null ? `\n   番 ${r.turns}` : ''}${r.error ? `\n   止まった: ${r.error}` : ''}${r.crashed ? `\n   ★落ちた ${r.crashed}` : ''}`);
    if (r.steps) for (const st of r.steps) console.log(`   ${st.name}: 描画−buf ${st.rendNoBuf} 絵 ${st.img} 部品 ${st.nodes} <img> ${st.imgN} 握る ${st.imLive} 持ち物 ${st.heldMB}${st.fresh ? ` 新しく解いた ${st.fresh.n}枚 ${st.fresh.mb}MB [${st.fresh.top.join(',')}] 消えた ${st.fresh.goneMB}MB` : ''}${st.shown ? ` 出ている絵 ${st.shown.total}MB ${st.shown.n}枚 ${st.shown.top.map((x) => `${x.file} ${x.mb}`).join(' / ')}` : ` ${JSON.stringify(st.held || [])}`}`);
    if (r.lifeAssets) console.log(`   助手ライフの絵: ${JSON.stringify(r.lifeAssets)}`);
    run.scenes.push(r);
    // ビートクエストは「戦い」(最後の番から戻った所)と「結果」の画面を別の行にする
    if (key === 'quest' && r.result) run.scenes.push({ key: 'questResult', before: r.before, inside: r.result, peak: r.peak, after: r.after });
    if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(run, null, 1));
  }
  server.close();
})().catch((e) => { console.error(e); process.exit(1); });
