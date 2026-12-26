#!/usr/bin/env node
// 撮り比べ: 公開の前に、主な画面を main と直した枝の両方で撮り、違いが出た画面を止めて見せる(r1119-093・追跡表 r1122-009)。
//
// 社長「点検して表示とか見てるのに逆に壊してまわってるの？」: 直した画面だけを撮って確かめていたので、直していない画面が崩れても気づけなかった。
// この道具は「直していない画面が変わっていないか」を見る。画面の組は tools/browser/compare-scenes.js(固定の一覧)。
//
//   node tools/browser/visual-compare-check.js                    main(origin/main との分かれ目)と今の作業ツリーを撮り比べる
//   node tools/browser/visual-compare-check.js --base <版>        比べる相手の版を名指しする
//   node tools/browser/visual-compare-check.js --only home,beat-result --sizes tate,rot   画面・大きさを絞る
//   node tools/browser/visual-compare-check.js --part yoko-1      小分けの1つだけ(CI と手元の同時の回は、小分けを全部、台や組に割り振る。1回では上限の20分を超えるため・2026-12-23)
//   node tools/browser/visual-compare-check.js --list             画面の組を出す
//   node tools/browser/visual-compare-check.js --self             両方とも今の作業ツリーで撮る(何も変えないとき違い0件になるかの確かめ)
//   node tools/browser/visual-compare-check.js --head-only        今の作業ツリーだけ撮る(比べない。画面の組が撮れるかの確かめ)
//   node tools/browser/visual-compare-check.js --intended "<理由>" いま出ている違いを「意図した違い」として控える(止め絵を見てから)
//   node tools/browser/visual-compare-check.js --status           前に撮った結果を1行で出す(撮らない。node tools/ctx.js gate が使う)
//
// 結果: tools/out/visual-compare/(git に入らない)
//   result.json … 違いのある画面・絵のパス・かかった時間 / diff/<大きさ>-<画面>.png … 左 main・右 枝(違う所を赤い枠で囲む)
// 終わり方: 違いが0、または全部「意図した違い」として控えてあれば 0。控えていない違い・撮れなかった画面があれば 1
//
// 【毎回変わる所の止め方】(何も変えていない枝で違いが出ると、誤って止める道具になる)
//   ・日付と時刻は「今日の15時」から始める(両方の版で同じ) / 乱数は種を固定し、画面ごとに種を入れ直す
//   ・CSS の動き(animation・transition)は止める / 動画は隠す
//   ・それでも動く所(JS で動かす粒・歩く絵など)は、同じ画面を間をあけて3回撮り、変わった画素を「動く所」として比べる範囲から外す
//   ・モンヒロビートの演奏中は、曲の時計を決まった秒で止めて撮る
// 【切り欠き】iPhone の切り欠きの余白(縦: 上47・下34 / 横: 左右47・下21)を効かせて撮る。押す物(戻る・タブ・下のボタン)が切り欠きの範囲に入っていたら、
//   main に無く枝で新しく入った物は NG、main にもある物は「前からある」として出す(--head-only で全部出る)
// 【守ること】デバッグの合言葉・DEBUG MENU は使わない。通信はにせの Supabase が受け止める(本番へは送らない)。写る名前はボットの名前だけ
// run-checks-timeout: 1200
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const crypto = require('crypto');
const { execFileSync, spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const { SCENES, SIZES, DEFAULT_SIZES, BEAT_STATES, BEAT_HOLD_SEC } = require('./compare-scenes');
const { FREEZE, stableInit, fixLines, toRaw, diffMask, stableShot, setSafeArea, measureSafeArea } = require('./stable-shot');
const FIT = require('./changelog-fit');
const INTENDED = require('./visual-intended');
const { retryPairs } = require('./visual-retry');

const argv = process.argv.slice(2);
const opt = (name) => { const i = argv.indexOf(name); return i >= 0 ? (argv[i + 1] || '') : ''; };
const has = (name) => argv.includes(name);
// CI の小分け(tools/ci/parts.js)。結果の置き場とポートは分ごとに分け、同じ台で同時に回っても混ざらないようにする
//   縦・横・PC は、1画面ずつ順に開く画面(walk)が時間を決めるので、その並びを前半(-1)と後半(-2)に分ける。
//   束の CI で、縦1つが混んだ台で上限の20分を超えた(2026-12-26)。撮る画面と比べ方は同じ
const PART = require('../ci/parts').pick(['tate-1', 'tate-2', 'yoko-1', 'yoko-2', 'pc-1', 'pc-2', 'rot']).length === 1 ? opt('--part') : '';
const ALL_PARTS = require('../ci/parts').namesIn(fs.readFileSync(__filename, 'utf8'));
const sizeOfPart = (part) => part.replace(/-\d$/, '');
// その分で撮る (画面, 大きさ)。モンヒロビートは前半、モンサクは後半と一緒に撮る(どちらも walk と同時に進む)
const pairsOfPart = (part) => {
  const tag = sizeOfPart(part), half = Number((/-(\d)$/.exec(part) || [])[1]) || 0, mine = SCENES.filter((sc) => (sc.sizes || DEFAULT_SIZES).includes(tag));
  const walks = mine.filter((sc) => sc.kind === 'walk'), first = new Set(walks.slice(0, Math.ceil(walks.length / 2)));
  return mine.filter((sc) => !half || half === (sc.kind === 'walk' ? (first.has(sc) ? 1 : 2) : sc.kind === 'beat' ? 1 : 2)).map((sc) => [sc, tag]);
};
// 小分けを全部合わせると、全部の画面と大きさがちょうど1回ずつになるか。漏れ・重なりがあれば撮る前に止める
{
  const want = SCENES.flatMap((sc) => (sc.sizes || DEFAULT_SIZES).map((t) => `${sc.id}/${t}`)).sort(), got = ALL_PARTS.flatMap((x) => pairsOfPart(x).map(([sc, t]) => `${sc.id}/${t}`)).sort();
  if (want.join() !== got.join()) { console.log(`NG: 小分け(${ALL_PARTS.join('・')})を合わせても、全部の画面・大きさがちょうど1回ずつにならない(${got.length}/${want.length})`); process.exit(1); }
}
const OUT = path.join(ROOT, 'tools', 'out', PART ? `visual-compare-${PART}` : 'visual-compare');
const RESULT = path.join(OUT, 'result.json');
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

// ---- 比べ方の物差し ----
const MIN_PIXELS = 40;        // 違う画素がこれ以下なら数えない(字のふちのにじみ)
const MIN_RATE = 0.0002;      // 違う画素の割合がこれ以下なら数えない(0.02%)
const PORT_BASE = (Number(process.env.VC_PORT) || 9461) + (PART ? 10 * (1 + ALL_PARTS.indexOf(PART)) : 0); // 9461=main・9462=枝・9463/9464=モンサクの道具
const POOL = Number(process.env.VC_POOL) || 4;

const git = (args, o = {}) => execFileSync('git', args, { cwd: ROOT, maxBuffer: 1 << 30, stdio: ['ignore', 'pipe', 'ignore'], ...o });
const gitText = (args) => { try { return git(args).toString().trim(); } catch (e) { return ''; } };

if (has('--list')) {
  for (const sc of SCENES) console.log(`${sc.id.padEnd(20)} ${sc.area} / ${sc.name}  [${(sc.sizes || DEFAULT_SIZES).join('・')}]`);
  console.log(`\n大きさ: ${SIZES.map((z) => `${z.tag}=${z.name} ${z.w}×${z.h}`).join(' / ')}`);
  process.exit(0);
}

// ---- 比べる相手の版と、いまの変更の指紋 ----
const baseRev = () => opt('--base') || gitText(['merge-base', 'origin/main', 'HEAD']) || gitText(['rev-parse', 'origin/main']) || 'HEAD';
// 画面に出る物(配るファイル)だけを見る。src/ は配らない(配るのは build.js が作った game-system.compiled.js)
// ビルドの日時(build.js が毎回書き換える)だけの差は、画面の差に数えない。撮るときも両方の版で同じ日時にそろえる
const BUILD_DATE_RE = /window\.__mhBuildDate = '[^']*'/;
const site = require('../site-revision');
const sameButBuildDate = (base, f) => {
  const a = site.revision(base).get(f), b = fs.readFileSync(path.join(ROOT,f),'utf8');
  return a && a.toString().replace(BUILD_DATE_RE, '') === b.replace(BUILD_DATE_RE, '');
};
const servedDiff = (base) => site.differences(base).filter(f=>f.startsWith('monster-hero/'))
  .filter((f) => !/^monster-hero\/(src|audio|debug)\//.test(f) && f !== 'monster-hero/version.json')
  .filter((f) => !(f === 'monster-hero/index.html' && sameButBuildDate(base, f)));
const fingerprint = (base, files) => {
  const h = crypto.createHash('sha1').update(gitText(['rev-parse', base]));
  for (const f of [...files, INTENDED.FILE]) { h.update(f); try { h.update(fs.readFileSync(path.join(ROOT, f))); } catch (e) { h.update('gone'); } }
  return h.digest('hex').slice(0, 16);
};
const partDir = (tag) => path.join(ROOT, 'tools', 'out', `visual-compare-${tag}`);
const readPart = (tag) => { try { return JSON.parse(fs.readFileSync(path.join(partDir(tag), 'result-partial.json'), 'utf8')); } catch (e) { return null; } };
const readResult = () => { try { return JSON.parse(fs.readFileSync(RESULT, 'utf8')); } catch (e) { return null; } };
// 大きさごとに分けて回した結果(--part)を1つにまとめる。全部の大きさがそろい、同じ中身を、画面を絞らずに撮った時(whole)だけ使う
const readParts = () => {
  const all = ALL_PARTS.map(readPart);
  if (all.some((r) => !r || !r.whole || r.fingerprint !== (all[0] || {}).fingerprint)) return null;
  const join = (k) => all.flatMap((r) => r[k] || []);
  return { ...all[0], parts: true, diffs: join('diffs'), missed: join('missed'), safeNew: join('safeNew'), skipped: all.every((r) => r.skipped), changelog: { issues: all.flatMap((r) => (r.changelog || {}).issues || []) } };
};
const statusLine = (r, fresh) => {
  if (!r) return '撮り比べ: まだ撮っていない → node tools/browser/visual-compare-check.js';
  if (!fresh) return '撮り比べ: 前に撮ったあとで画面のファイルが変わった(撮り直す) → node tools/browser/visual-compare-check.js';
  const open = r.diffs.filter((d) => !d.intended).length;
  const miss = (r.missed || []).length;
  const sn = (r.safeNew || []).length;
  const log = ((r.changelog || {}).issues || []).length;
  return `撮り比べ: ${log ? `更新履歴の崩れ ${log} 件・` : ''}違い ${r.diffs.length} 画面${r.diffs.length ? `(うち意図した違い ${r.diffs.length - open})` : ''}${miss ? `・撮れなかった ${miss}` : ''}${sn ? `・切り欠きに新しく入った押す物 ${sn}` : ''}${r.skipped ? '(画面のファイルに差なし)' : ''}`
    + (open ? ` → 止め絵 ${r.parts ? 'tools/out/visual-compare-*/diff' : rel(path.join(OUT, 'diff'))}/ を見る` : '');
};
const isFresh = (r) => { if (!r) return false; const base = baseRev(); return r.fingerprint === fingerprint(base, servedDiff(base)); };

if (has('--status')) {
  if (!servedDiff(baseRev()).length) { console.log('撮り比べ: 違い 0 画面(画面に出るファイルが main と同じ)'); process.exit(0); }
  const one = readResult(), parts = isFresh(one) ? null : readParts(), r = isFresh(parts) ? parts : one;
  console.log(statusLine(r, isFresh(r))); process.exit(0);
}

if (has('--intended')) {
  const why = opt('--intended');
  const one = readResult();
  if (!why || why.startsWith('--')) { console.log('NG: 理由を書く → --intended "<何を変えたので、どの画面がどう変わるか>"'); process.exit(1); }
  // 大きさごとに分けて撮った結果(--part)にも控える。手元で同時に回すと、CI と同じに分かれるため(2026-12-26)
  const parts = isFresh(one) ? null : readParts(), r = isFresh(parts) ? parts : one;
  if (!r || !isFresh(r)) { console.log('NG: 先に撮り比べを回す(前の結果が無い・古い) → node tools/browser/visual-compare-check.js'); process.exit(1); }
  const places = r.parts ? ALL_PARTS.map((x) => ({ dir: partDir(x), file: path.join(partDir(x), 'result-partial.json'), r: readPart(x) })) : [{ dir: OUT, file: RESULT, r }];
  for (const at of places) {
    for (const d of at.r.diffs) if (!d.intended) {
      d.intended = why;
      // 控えたときの枝の止め絵を残す。次に撮った絵がこれと同じあいだだけ「意図した違い」として通す
      const from = path.join(at.dir, 'head', d.size, `${d.id}.png`), to = path.join(at.dir, 'intended', `${d.size}-${d.id}.png`);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      if (fs.existsSync(from)) fs.copyFileSync(from, to);
      fs.rmSync(to.replace(/\.png$/, '.move'), { force: true });
      if (fs.existsSync(from.replace(/\.png$/, '.move'))) fs.copyFileSync(from.replace(/\.png$/, '.move'), to.replace(/\.png$/, '.move'));
    }
    fs.writeFileSync(at.file, JSON.stringify(at.r, null, 1));
  }
  console.log(`控えた: 意図した違い ${r.diffs.length} 画面(${why})`);
  console.log('PR の本文に書く1行:');
  console.log(`  撮り比べ: 違い ${r.diffs.length} 画面(意図した違い: ${why}) — ${r.diffs.map((d) => `${d.name}(${d.sizeName})`).join('・')}`);
  process.exit(0);
}

let playwright, sharp;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { try { playwright = require('playwright'); } catch (e2) { console.log('SKIP: playwright が無い'); process.exit(0); } }
try { sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp')); } catch (e) { console.log('SKIP: sharp が無い(cd tools && npm install)'); process.exit(0); }
const { SCENES: WALK_SCENES } = require('./visual-scenes');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');

// ---- 2つの版を配る(作業ツリーのコピーは作らない。古い版は git から読む。tools/browser/serve-rev.js) ----
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png',
  '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
// 叩かないので全部 MISS になる。ライフが0になると「失敗」の結果になるので、配る曲一覧(旧版は rhythm-mode.js)のライフの減りだけ0にする(ja-wrap-beat-result-check.js と同じ)
const LIFE_FROM = 'BAD:-20, MISS:-50';
const lifePatched = { base: false, head: false };
const makeServer = (side, rev, port) => new Promise((resolve) => {
  let fromRev = null;
  if (rev) { const keep = process.env.SHOT_REV; process.env.SHOT_REV = rev; fromRev = require('./serve-rev').make(ROOT); if (keep === undefined) delete process.env.SHOT_REV; else process.env.SHOT_REV = keep; }
  const server = http.createServer((req, res) => {
    const r = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const f = path.join(ROOT, r);
    if (!f.startsWith(ROOT)) { res.writeHead(404); res.end(); return; }
    const type = MIME[path.extname(f)] || 'application/octet-stream';
    let buf = fromRev ? fromRev(r) : null;
    if (buf === false) { res.writeHead(404); res.end(); return; }
    if (buf === null && (!fs.existsSync(f) || fs.statSync(f).isDirectory())) { res.writeHead(404); res.end(); return; }
    if (r === 'monster-hero/version.json') { res.writeHead(200, { 'Content-Type': type }); res.end('{"build": "2026-01-01 00:00"}'); return; }
    if (r === 'monster-hero/index.html') {
      const t = (buf || fs.readFileSync(f)).toString('utf8');
      res.writeHead(200, { 'Content-Type': type }); res.end(t.replace(BUILD_DATE_RE, "window.__mhBuildDate = '2026-01-01 00:00'")); return;
    }
    if (r === 'monster-hero/data/rhythm-list.js' || r === 'monster-hero/data/rhythm-mode.js') {
      const t = (buf || fs.readFileSync(f)).toString('utf8');
      lifePatched[side] = t.includes(LIFE_FROM);
      res.writeHead(200, { 'Content-Type': type }); res.end(t.replace(LIFE_FROM, 'BAD:0, MISS:0')); return;
    }
    if (side === 'head' && r.startsWith('monster-hero/images/')) artLoaded.add(r.slice('monster-hero/'.length));
    if (r === 'monster-hero/data/assistants.js') { // 助手のひとことを、両方の版で同じ物に固定する
      const t = (buf || fs.readFileSync(f)).toString('utf8'), fixed = fixLines(t);
      if (!fixed) console.log(`※ ${side === 'base' ? 'main' : '枝'}の助手のひとことを固定できない(せりふを選ぶ関数の形が変わった。stable-shot.js の LINE_FROM を直す)`);
      res.writeHead(200, { 'Content-Type': type }); res.end(fixed || t); return;
    }
    res.writeHead(200, { 'Content-Type': type });
    if (buf) res.end(buf); else fs.createReadStream(f).pipe(res);
  });
  server.listen(port, () => resolve(server));
});

// ---- 枝の撮影で、画面に出ていた絵(2026-12-22) ----
// 絵の形式や置き場所を替えた時に「その絵が出る画面を1つも比べていない」に気づくための記録。tools/out/visual-compare/art-shown.json
// 撮った瞬間に見えている <img> と CSS の背景だけを数える(先読みは数えない)。モンサクは別の道具で撮るので、配った絵を loaded に入れる
//   使う所: node tools/image/png-to-webp-check.js --uncovered
const artShown = new Set(), artLoaded = new Set();
const noteArt = async (page, side) => {
  if (side !== 'head') return;
  try {
    const list = await page.evaluate(() => {
      const out = [], seen = (el) => { const b = el.getBoundingClientRect(); return b.width > 1 && b.height > 1 && b.right > 0 && b.bottom > 0 && b.left < innerWidth && b.top < innerHeight; };
      for (const el of document.querySelectorAll('*')) {
        if (el.tagName === 'IMG') { if (el.naturalWidth && seen(el)) out.push(el.currentSrc || el.src); continue; }
        for (const p of [null, '::before', '::after']) { const bg = getComputedStyle(el, p).backgroundImage; if (bg && bg.includes('url(') && seen(el)) for (const m of bg.matchAll(/url\("?([^")]+)/g)) out.push(m[1]); }
      }
      return out;
    });
    for (const u of list) { const m = /\/monster-hero\/(images\/[^?#]+)/.exec(u); if (m) artShown.add(decodeURIComponent(m[1])); }
  } catch (_) { /* 記録だけなので、撮り比べは止めない */ }
};

// ---- 毎回変わる所を止める(tools/browser/stable-shot.js) ----
// 今日の15時(日本時間)から時計を始める。両方の版で同じ値を使う
const FIXED_NOW = (() => { const jst = new Date(Date.now() + 9 * 3600e3); return Date.UTC(jst.getUTCFullYear(), jst.getUTCMonth(), jst.getUTCDate(), 15 - 9, 0, 0); })();
// 曲の時計(AudioContext の currentTime)を速め、曲の頭から決まった秒で止められるようにする
const clockInit = () => {
  const C = window.__vcClock = { speed: 1, hold: null, songWhen: null, reached: false, watch: false };
  // 演奏時刻の補間にも同じ停止点を使う。結果へ進めるときは両方を再開する。
  const now = performance.now.bind(performance);
  performance.now = () => C.hold != null && C.reached ? C.stoppedAt : now();
  let candidate = null;
  const lastRead = new WeakMap();
  const P = (window.BaseAudioContext || window.AudioContext).prototype, d = Object.getOwnPropertyDescriptor(P, 'currentTime');
  if (d && d.get) Object.defineProperty(P, 'currentTime', { configurable: true, get() {
    const t = d.get.call(this) * C.speed;
    if (C.watch) lastRead.set(this, t);
    if (C.hold != null && C.songWhen != null) {
      // 出力の遅れを引くときの丸めで 19.999999… 秒にならないよう、同じミリ秒内の1μ秒先で止める。
      const cap = C.songWhen + C.hold + 1e-6;
      if (t >= cap) {
        if (!C.reached) C.stoppedAt = now();
        C.reached = true;
        return cap;
      }
    }
    return t;
  } });
  const S = window.AudioBufferSourceNode && window.AudioBufferSourceNode.prototype;
  if (S) {
    const start = S.start;
    S.start = function (when, ...r) {
      if (C.watch && this.buffer?.duration > 20) {
        // start(0) は即時再生。14-audio.jsx が直前に読んだ時刻を基準にする。
        const ctx = this.context;
        candidate = { ctx, at: Math.max(Number(when) || 0, lastRead.get(ctx) ?? ctx.currentTime) };
      }
      return start.call(this, when, ...r);
    };
  }
  // 試聴も同じ長さの音を鳴らす。本番開始の合図を受けたときだけ曲の時計を止める。
  window.addEventListener('mh:song-play-start', () => {
    if (!C.watch || !candidate) return;
    C.watch = false;
    C.songWhen = candidate.at + rhythmAudioOutputLatencyMs(candidate.ctx) / 1000;
  });
};

const sizeOf = (tag) => SIZES.find((z) => z.tag === tag);
const shotFile = (side, tag, id) => path.join(OUT, side, tag, `${id}.png`);
// 切り欠きの範囲に入っていた押す物(版ごと)
const safeHits = { base: [], head: [] };
const measureSafe = async (page, side, sc, tag) => {
  const z = sizeOf(tag);
  if (z.rot || !z.sa || !(z.sa.top || z.sa.bottom || z.sa.left || z.sa.right)) return; // 🔄横はゲームが自分で回すので測らない
  const hits = await page.evaluate(measureSafeArea, z.sa).catch(() => []);
  for (const h of hits) safeHits[side].push({ id: sc.id, name: sc.name, size: tag, sizeName: z.name, ...h });
};
const missed = [];
const miss = (side, sc, tag, why) => missed.push({ side, id: sc.id, name: sc.name, size: tag, why: String(why).split('\n')[0].slice(0, 140) });

const newSession = async (side, port, size, persona, now = FIXED_NOW) => {
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  let seed = 12345;
  const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const botOut = path.join(OUT, '_bot', `${side}-${persona}`);
  fs.mkdirSync(botOut, { recursive: true });
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: botOut, rand, persona, report, viewport: { width: size.w, height: size.h } });
  await s.context.addInitScript(stableInit, now);
  await setSafeArea(s.context, s.page, size.sa); // iPhone の切り欠きあり
  return s;
};
const settle = async (s, sc) => {
  if (sc && sc.hide) await s.page.addStyleTag({ content: `${sc.hide}{visibility:hidden!important}` }).catch(() => {});
  await s.page.evaluate(() => { scrollTo(0, 0); document.querySelectorAll('*').forEach((e) => { if (e.scrollTop) e.scrollTop = 0; if (e.scrollLeft) e.scrollLeft = 0; }); }).catch(() => {});
  await s.wait(1200);
};

// ---- HOME から押して開く画面 ----
async function walk(side, port, tag, scenes) {
  const size = sizeOf(tag);
  const s = await newSession(side, port, size, `walk-${tag}`);
  try {
    await prepareVeteran(s);
    // 助手ライフの「見かた」の窓は、初めての1回だけ自動で開く。混んだ機械では、窓を閉じる操作の後に開き、片方の版だけ窓ごと写って違いになった(2026-12-26)。見た事にしておく
    await s.page.addInitScript(() => { const k = 'mh_assistant_life_guide_seen_v1'; if (localStorage.getItem(k) === null) localStorage.setItem(k, 'true'); });
    await s.boot();
    for (let i = 0; i < scenes.length; i++) {
      const sc = scenes[i];
      const go = sc.go || (WALK_SCENES.find((w) => w.id === sc.id) || {}).go;
      let ok = false;
      try {
        await s.backHome(); await s.dismissOverlays(10);
        await s.page.evaluate((n) => { if (window.__vcClock) window.__vcClock(n); if (window.__vcReseed) window.__vcReseed(n); }, i + 1);
        ok = go ? await go(s) : false;
      } catch (e) { ok = false; }
      if (!ok) { miss(side, sc, tag, go ? 'HOME から押す手順の途中のボタンが見つからない' : '手順が無い(visual-scenes.js に同じ id の場面が無い)'); continue; }
      await settle(s, sc);
      await stableShot(s.page, shotFile(side, tag, sc.id), i + 1).catch((e) => miss(side, sc, tag, e.message));
      await noteArt(s.page, side);
      await measureSafe(s.page, side, sc, tag);
    }
  } finally { await s.close(); }
}

// ---- モンヒロビート: 1曲流して、演奏中と結果を撮る ----
// 結果の画面の持ち物(React の状態)を差し替える。画面の部品の根までたどり、status が 'result' の状態を探して書き換える
const setResultState = (over) => {
  const el = document.querySelector('[data-rhythm-result-scroll]');
  if (!el) return false;
  const key = Object.keys(el).find((k) => k.startsWith('__reactFiber$'));
  for (let f = key && el[key]; f; f = f.return) {
    let h = f.memoizedState, n = 0;
    while (h && typeof h === 'object' && 'memoizedState' in h && n++ < 600) {
      const v = h.memoizedState;
      if (v && typeof v === 'object' && v.status === 'result' && v.result && h.queue && typeof h.queue.dispatch === 'function') {
        const base = window.__vcResult0 || (window.__vcResult0 = v);
        const next = over ? { ...base, score: over.score, maxCombo: over.maxCombo, counts: { ...base.counts, ...over.judgments }, fast: over.fast, slow: over.slow, precise: over.precise,
          result: { ...base.result, ...over, judgments: { ...base.result.judgments, ...over.judgments }, recordFx: null } } : base;
        h.queue.dispatch(next);
        return true;
      }
      h = h.next;
    }
  }
  return false;
};
async function beat(side, port, scenes, tags) {
  const s = await newSession(side, port, sizeOf('tate'), 'beat');
  const page = s.page;
  const all = (step) => scenes.filter((sc) => sc.step === step);
  const missAll = (list, why) => { for (const sc of list) for (const t of (sc.sizes || DEFAULT_SIZES).filter((x) => tags.includes(x))) miss(side, sc, t, why); };
  const clickText = (p) => page.evaluate((src) => { const rx = new RegExp(src); const b = [...document.querySelectorAll('button')].find((x) => rx.test((x.innerText || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, p);
  const closeAll = async () => { for (let i = 0; i < 10; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで読む|とじる)$'))) break; await page.waitForTimeout(300); } };
  // 大きさを替える。'rot' は縦のまま、ゲームに画面を回させる(🔄横)
  const resize = async (tag) => {
    const z = sizeOf(tag);
    await page.setViewportSize({ width: z.w, height: z.h });
    await setSafeArea(s.context, page, z.sa);
    const ok = await page.evaluate((deg) => { try { RHYTHM_VIEW_ROTATION.set(deg); return true; } catch (e) { return false; } }, z.rot ? 90 : 0); // eslint-disable-line no-undef
    await page.waitForTimeout(600);
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    await page.waitForTimeout(900);
    return ok || !z.rot;
  };
  try {
    await s.context.addInitScript(clockInit);
    await prepareVeteran(s);
    await s.boot();
    await s.backHome(); await s.dismissOverlays(10);
    await page.evaluate(() => window.__vcReseed && window.__vcReseed(77));
    await page.evaluate(() => { const b = document.querySelector('[data-home-fac="rhythm"]'); if (b) b.click(); });
    await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 20000 }); await page.waitForTimeout(800); await closeAll(); await s.dismissOverlays(6);
    await clickText('ソロライブ');
    await page.waitForSelector('[data-rhythm-demo-start]', { timeout: 30000 }); await page.waitForTimeout(600); await closeAll(); await s.dismissOverlays(6);
    for (let k = 0; k < 3 && (await s.tapLabel(/^この案内を閉じる$/, 500)); k++);
    await page.evaluate((hold) => { const C = window.__vcClock; C.songWhen = null; C.reached = false; C.watch = true; C.hold = hold; C.speed = 12; }, BEAT_HOLD_SEC);
    await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]').click());
    await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
    // 演奏中: 曲の時計が決まった秒で止まるのを待って撮る
    const held = await page.waitForFunction((sec) => window.__vcClock.reached &&
      window.__mhSongPlaying && !document.querySelector('[data-rhythm-counting]') &&
      Math.round(RHYTHM_PLAY_WATCH.timeMs) === sec * 1000, BEAT_HOLD_SEC, { timeout: 60000 }).then(() => true).catch(() => false);
    if (!held) missAll(all('play'), '曲の時計を止められない(曲の鳴らし方が変わった。visual-compare-check.js の clockInit を直す)');
    else for (const sc of all('play')) for (const tag of (sc.sizes || DEFAULT_SIZES).filter((x) => tags.includes(x))) {
      if (!(await resize(tag))) { miss(side, sc, tag, '🔄横に回せない(RHYTHM_VIEW_ROTATION が無い)'); continue; }
      await page.addStyleTag({ content: FREEZE }).catch(() => {});
      await page.waitForTimeout(1500);
      await stableShot(page, shotFile(side, tag, sc.id)).catch((e) => miss(side, sc, tag, e.message));
      await noteArt(page, side);
    }
    await resize('tate');
    if (!all('result').length) return;
    // 曲の終わりまで早送りして結果へ
    await page.evaluate(() => { const C = window.__vcClock; C.hold = null; C.speed = 30; });
    const reached = await page.waitForSelector('[data-rhythm-result-scroll]', { timeout: 120000 }).then(() => true).catch(() => false);
    if (!reached) { missAll(all('result'), '結果の画面まで来ない'); return; }
    if (!lifePatched[side]) { missAll(all('result'), `配る曲一覧(旧版は rhythm-mode.js)のライフの減り(${LIFE_FROM})が見つからない。書き方が変わったら LIFE_FROM を直す`); return; }
    await page.waitForTimeout(3500); await closeAll();
    // 表示が遅いと固定時刻の連打が演出より先に終わり、結果の代わりに同じ演出を比較してしまう。
    // 経験値の加算を見届け、昇格した時は「押すと閉じる」になってから実際に押す。
    // 経験値の棒は、見える所に来てから伸び始める(PlayerRankXpBar の seen)。新しい結果の画面では最初の画面より下にあるので、そこまで送る(頭へは、撮る前に戻す)
    await page.locator('[data-player-rank-xp-bar="beat"]').first().waitFor({ state: 'attached', timeout: 15000 });
    await page.evaluate(() => { const b = document.querySelector('[data-player-rank-xp-bar="beat"]'); if (b) b.scrollIntoView({ block: 'center' }); });
    await page.locator('[data-player-rank-xp-bar="beat"][data-player-rank-xp-bar-done="true"]')
      .waitFor({ state: 'attached', timeout: 15000 });
    if (await page.locator('[data-player-rank-up="beat"]').count()) {
      await page.locator('[data-player-rank-up-fx="beat"][data-player-rank-up-fx-stage="done"]').click({ timeout: 15000 });
    }
    await page.locator('[data-player-rank-up-fx]').waitFor({ state: 'detached', timeout: 5000 });
    await page.addStyleTag({ content: FREEZE }).catch(() => {});
    for (const sc of all('result')) {
      const okState = await page.evaluate(setResultState, BEAT_STATES[sc.state] || null).catch(() => false);
      if (!okState) { missAll([sc], '結果の画面の状態を差し替えられない(持ち方が変わった。visual-compare-check.js の setResultState を直す)'); continue; }
      for (const tag of (sc.sizes || DEFAULT_SIZES).filter((x) => tags.includes(x))) {
        if (!(await resize(tag))) { miss(side, sc, tag, '🔄横に回せない(RHYTHM_VIEW_ROTATION が無い)'); continue; }
        // 頭へ戻す。「▼ 続きがある」の印はスクロールの知らせで出し入れするので、知らせも送る
        await page.evaluate(() => { const b = document.querySelector('[data-rhythm-result-scroll]'); if (b) { b.scrollTop = 1; b.scrollTop = 0; b.dispatchEvent(new Event('scroll')); } window.dispatchEvent(new Event('resize')); });
        await page.waitForTimeout(1500);
        await stableShot(page, shotFile(side, tag, sc.id)).catch((e) => miss(side, sc, tag, e.message));
        await noteArt(page, side);
        await measureSafe(page, side, sc, tag);
      }
    }
  } catch (e) {
    for (const sc of scenes) for (const t of (sc.sizes || DEFAULT_SIZES).filter((x) => tags.includes(x))) if (!fs.existsSync(shotFile(side, t, sc.id))) miss(side, sc, t, `途中で止まった: ${e.message}`);
  } finally { await s.close(); }
}

// ---- モンサク: 既存の撮影の道具(tools/success/success-shoot.js)を借りる ----
const MONSUC_TAG = { tate: 'base', yoko: 'land', pc: 'pc' };
function monsuc(side, rev, port, scenes, tags) {
  const use = tags.filter((t) => MONSUC_TAG[t]);
  if (!use.length) return Promise.resolve();
  const dir = path.join(OUT, '_monsuc', side);
  fs.mkdirSync(dir, { recursive: true });
  const env = { ...process.env, SHOT_DIR: dir, SHOT_PORT: String(port), SHOT_ONLY: scenes.map((sc) => sc.shot).join(','), SHOT_SIZES: use.map((t) => MONSUC_TAG[t]).join(','), UI_MEASURE: '0', SHOT_STABLE: String(FIXED_NOW) };
  delete env.SHOT_REV; if (rev) env.SHOT_REV = rev;
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [path.join(ROOT, 'tools', 'success', 'success-shoot.js')], { env, stdio: 'ignore' });
    child.on('close', async () => {
      for (const sc of scenes) for (const t of use) {
        const from = path.join(dir, `msx-${sc.shot}${t === 'tate' ? '' : `-${MONSUC_TAG[t]}`}.png`);
        if (!fs.existsSync(from)) { miss(side, sc, t, 'success-shoot.js がこの場面を撮らなかった'); continue; }
        const to = shotFile(side, t, sc.id);
        fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to);
        if (fs.existsSync(from.replace(/\.png$/, '.move'))) fs.copyFileSync(from.replace(/\.png$/, '.move'), to.replace(/\.png$/, '.move'));
        if (fs.existsSync(from.replace(/\.png$/, '.parts.json'))) fs.copyFileSync(from.replace(/\.png$/, '.parts.json'), to.replace(/\.png$/, '.parts.json'));
      }
      resolve();
    });
  });
}

// ---- 比べる ----
const loadMove = (file, n) => { try { const b = fs.readFileSync(file.replace(/\.png$/, '.move')); return b.length === n ? b : null; } catch (e) { return null; } };
// 2枚の止め絵の違う画素を数える(それぞれの「動く所」は外す)
async function countDiff(fa, fb) {
  const [a, b] = await Promise.all([toRaw(fs.readFileSync(fa)), toRaw(fs.readFileSync(fb))]);
  const W = b.info.width, H = b.info.height;
  const m = diffMask(a, b);
  if (!m) return { a, b, m: null, count: W * H, rate: 1, sizeChanged: true, same: false };
  let count = 0;
  const mv1 = loadMove(fa, m.length), mv2 = loadMove(fb, m.length);
  // 動く所は、まわり2画素ぶん広げて外す
  const skip = new Uint8Array(m.length);
  for (const mv of [mv1, mv2]) if (mv) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (mv[y * W + x]) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W) skip[yy * W + xx] = 1; }
  for (let i = 0; i < m.length; i++) { if (skip[i]) m[i] = 0; else if (m[i]) count++; }
  const rate = count / (W * H);
  return { a, b, m, count, rate, sizeChanged: false, same: count <= MIN_PIXELS || rate <= MIN_RATE };
}
async function compare(sc, tag) {
  const fa = shotFile('base', tag, sc.id), fb = shotFile('head', tag, sc.id);
  if (!fs.existsSync(fa) || !fs.existsSync(fb)) return null;
  const { a, b, m, count, rate, sizeChanged, same } = await countDiff(fa, fb);
  if (same) return null;
  const W = b.info.width, H = b.info.height;
  // 並べた絵: 左 main・右 枝。違う所を 24px の升目でまとめ、赤い枠で囲む
  const CELL = 24, rects = [];
  if (m) for (let cy = 0; cy < H; cy += CELL) for (let cx = 0; cx < W; cx += CELL) {
    let hit = false;
    for (let y = cy; y < Math.min(H, cy + CELL) && !hit; y++) for (let x = cx; x < Math.min(W, cx + CELL); x++) if (m[y * W + x]) { hit = true; break; }
    if (hit) rects.push(`<rect x="${cx}" y="${cy}" width="${CELL}" height="${CELL}" fill="rgba(255,0,60,.05)" stroke="#ff003c" stroke-width="1"/>`);
  }
  const GAP = 16, HEAD = 30, AW = a.info.width, AH = a.info.height;
  const label = `<svg xmlns="http://www.w3.org/2000/svg" width="${AW + GAP + W}" height="${HEAD}"><rect width="100%" height="100%" fill="#111"/><text x="8" y="21" font-family="sans-serif" font-size="16" font-weight="bold" fill="#9cf">main</text><text x="${AW + GAP + 8}" y="21" font-family="sans-serif" font-size="16" font-weight="bold" fill="#fc6">branch</text></svg>`;
  const out = path.join(OUT, 'diff', `${tag}-${sc.id}.png`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp({ create: { width: AW + GAP + W, height: HEAD + Math.max(AH, H), channels: 3, background: '#333' } }).composite([
    { input: Buffer.from(label), left: 0, top: 0 },
    { input: fs.readFileSync(fa), left: 0, top: HEAD },
    { input: fs.readFileSync(fb), left: AW + GAP, top: HEAD },
    ...(rects.length ? [{ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${rects.join('')}</svg>`), left: AW + GAP, top: HEAD }] : []),
  ]).png().toFile(out);
  const z = sizeOf(tag);
  return { id: sc.id, name: sc.name, area: sc.area, size: tag, sizeName: z.name, rate: Math.round(rate * 10000) / 100, pixels: count, sizeChanged, shot: rel(out) };
}

const pool = async (jobs, n) => { let i = 0; await Promise.all(Array.from({ length: Math.min(n, jobs.length) }, async () => { while (i < jobs.length) { const j = jobs[i++]; await j().catch((e) => console.log(`  途中で止まった: ${e.message}`)); } })); };

(async () => {
  const t0 = Date.now();
  const self = has('--self'), headOnly = has('--head-only');
  const base = baseRev();
  const files = servedDiff(base);
  const fp = fingerprint(base, files);
  // MH_VC_ONLY … run-checks.js --changed が、変わった部品から選んだ画面(tools/browser/scene-parts.js)
  const only = (opt('--only') || process.env.MH_VC_ONLY || '').split(',').filter(Boolean), sizeTags = PART ? [sizeOfPart(PART)] : opt('--sizes').split(',').filter(Boolean);
  const partial = only.length > 0 || sizeTags.length > 0 || self || headOnly;
  const partScenes = PART ? new Set(pairsOfPart(PART).map(([sc]) => sc)) : null;
  const scenes = SCENES.filter((sc) => (!only.length || only.includes(sc.id)) && (!partScenes || partScenes.has(sc)));
  const tags = SIZES.map((z) => z.tag).filter((t) => !sizeTags.length || sizeTags.includes(t));
  const pairs = scenes.flatMap((sc) => (sc.sizes || DEFAULT_SIZES).filter((t) => tags.includes(t)).map((t) => [sc, t]));
  // 前の結果(控えの引き継ぎに使う)。大きさ1つの回は、その大きさの前の結果を見る
  const prev = PART ? readPart(PART) : readResult();

  // 更新履歴の中身は、比べる側にも枝のものを配る(2026-12-22 窓口)。1件足すたびに赤くなるのを止めるため。
  // 窓の部品や CSS の変更は今までどおり差になる。足した項目の崩れは比べても出ないので、changelog-fit.js が直に測る
  const logChanged = !self && !headOnly && files.includes(FIT.FILE);
  const logEntries = logChanged ? FIT.changedEntries(String(site.revision(base).get(FIT.FILE) || 'const CHANGELOG=[];'), fs.readFileSync(path.join(ROOT, FIT.FILE), 'utf8')) : [];
  const logRemoved = logChanged ? FIT.removedEntries(String(site.revision(base).get(FIT.FILE) || 'const CHANGELOG=[];'), fs.readFileSync(path.join(ROOT, FIT.FILE), 'utf8')) : [];
  const newArt = FIT.imagesOf(logEntries).filter((f) => !site.revision(base).has(f) && fs.existsSync(path.join(ROOT, f)));
  // 分けて作った写し(tools/split-late-text.js・2026-12-24)を読む版には、写しも枝のものを配る
  process.env.SHOT_SAME_FILES = logChanged ? [FIT.FILE, ...['list', 'body'].map((k) => `monster-hero/data/changelog-${k}.js`), ...newArt].join(',') : '';

  // 配るファイルに差が無ければ、撮らずに 0 件
  if (!files.length && !self && !headOnly) {
    fs.mkdirSync(OUT, { recursive: true });
    fs.writeFileSync(RESULT, JSON.stringify({ at: new Date().toISOString(), base: gitText(['rev-parse', '--short', base]), fingerprint: fp, skipped: true, seconds: 0, shots: 0, diffs: [], missed: [] }, null, 1));
    console.log('OK: 撮り比べ: 違い 0 画面(画面に出るファイルが main と同じなので撮らない)');
    process.exit(0);
  }

  for (const d of ['base', 'head', 'diff', '_bot', '_monsuc']) fs.rmSync(path.join(OUT, d), { recursive: true, force: true });
  fs.mkdirSync(OUT, { recursive: true });
  console.log(`撮り比べ: ${scenes.length}画面・${pairs.length}枚 × ${headOnly ? '枝だけ' : `2つの版(main ${gitText(['rev-parse', '--short', base])}${self ? '=今の作業ツリーで代用' : ''} / 枝)`}`);
  const sides = headOnly ? [['head', null]] : [['base', self ? null : base], ['head', null]];
  // 2つの版で、名指しした画面と大きさを撮る
  const shootAll = async (scs, tgs) => {
    const servers = [], jobs = [];
    for (const [side, rev] of sides) {
      const port = PORT_BASE + (side === 'base' ? 0 : 1);
      servers.push(await makeServer(side, rev, port));
      const beatScenes = scs.filter((sc) => sc.kind === 'beat');
      if (beatScenes.length) jobs.push(() => beat(side, port, beatScenes, tgs)); // 重い仕事(ビート)から始める
      for (const tag of tgs) {
        const list = scs.filter((sc) => sc.kind === 'walk' && (sc.sizes || DEFAULT_SIZES).includes(tag));
        if (list.length) jobs.push(() => walk(side, port, tag, list));
      }
      const ms = scs.filter((sc) => sc.kind === 'monsuc');
      if (ms.length) jobs.push(() => monsuc(side, rev, PORT_BASE + 2 + (side === 'base' ? 0 : 1), ms, tgs));
    }
    try { await pool(jobs, POOL); } finally { servers.forEach((sv) => sv.close()); }
    // 仕事ごと途中で止まった(ブラウザが落ちた等)時の、撮れていない画面も「撮れなかった」に数える。
    // 前は数えず、0枚しか撮れていないのに「OK: 違い 0 画面」になった(2026-12-26)
    for (const [side] of sides) for (const sc of scs) for (const tag of (sc.sizes || DEFAULT_SIZES).filter((t) => tgs.includes(t))) {
      if (!fs.existsSync(shotFile(side, tag, sc.id)) && !missed.some((x) => x.side === side && x.id === sc.id && x.size === tag)) miss(side, sc, tag, '途中で止まって撮れていない');
    }
    fs.rmSync(path.join(OUT, '_bot'), { recursive: true, force: true });
    fs.rmSync(path.join(OUT, '_monsuc'), { recursive: true, force: true });
  };
  const compareAll = async (list) => { const out = []; for (const [sc, tag] of list) { const d = await compare(sc, tag).catch((e) => { miss('比べる', sc, tag, e.message); return null; }); if (d) out.push(d); } return out; };
  await shootAll(scenes, tags);

  let diffs = headOnly ? [] : await compareAll(pairs);
  // 違いが出た画面は、もう一度撮り直して確かめる(機械が混んでいて画面が出そろう前に撮った、などの1回きりの違いで止めない)。2回とも違う画面だけ残す。
  // 撮れなかった画面も同じで、1回だけ撮り直す。2回目も撮れなければ、今までどおり NG(2026-12-24)
  let recheck = 0;
  const { again, lost } = has('--no-recheck') ? { again: [], lost: 0 } : retryPairs(pairs, diffs, missed);
  if (again.length) {
    recheck = again.length;
    const first = new Set(missed.map((x) => `${x.id}/${x.size}`)); // 1回目に撮れなかった画面
    for (const d of diffs) fs.rmSync(path.join(ROOT, d.shot), { force: true });
    for (const [sc, tag] of again) for (const side of ['base', 'head']) { fs.rmSync(shotFile(side, tag, sc.id), { force: true }); fs.rmSync(shotFile(side, tag, sc.id).replace(/\.png$/, '.move'), { force: true }); }
    const ids = new Set(again.map(([sc]) => sc.id)), tg = new Set(again.map(([, tag]) => tag));
    for (const side of ['base', 'head']) safeHits[side] = safeHits[side].filter((h) => !again.some(([sc, tag]) => sc.id === h.id && tag === h.size));
    const why = missed.filter((x) => again.some(([sc, tag]) => sc.id === x.id && tag === x.size)).slice(0, 4);
    for (let i = missed.length - 1; i >= 0; i--) if (again.some(([sc, tag]) => sc.id === missed[i].id && tag === missed[i].size)) missed.splice(i, 1);
    console.log(`  違い ${diffs.length} 画面${lost ? `・撮れなかった ${lost} 画面` : ''} → 撮り直して確かめる`);
    // 撮り直して消えても、どの画面が揺れたかを残す(通った検査の出力は「知らせ: 」で始まる行だけが CI の記録に出る)
    if (diffs.length) console.log(`知らせ: 撮り比べの1回目の違い(撮り直して確かめる): ${diffs.slice(0, 6).map((d) => `${d.name}(${d.sizeName}) ${d.sizeChanged ? '絵の大きさが違う' : `${d.rate}%`}`).join(' / ')}${diffs.length > 6 ? ` ほか ${diffs.length - 6}` : ''}`);
    why.forEach((x) => console.log(`    1回目に撮れなかった: ${x.name}(${sizeOf(x.size).name}・${x.side}) ${x.why}`));
    await shootAll(scenes.filter((sc) => ids.has(sc.id)), tags.filter((t) => tg.has(t)));
    // 一緒に撮り直しただけの画面(1回目に撮れて、違いも無かった)は、1回目の結果のまま
    for (let i = missed.length - 1; i >= 0; i--) if (!again.some(([sc, tag]) => sc.id === missed[i].id && tag === missed[i].size) && !first.has(`${missed[i].id}/${missed[i].size}`)) missed.splice(i, 1);
    diffs = headOnly ? [] : await compareAll(again);
  }
  diffs.sort((x, y) => y.rate - x.rate);
  // 足した・直した更新履歴の項目を窓で開いて測る(はみ出し・切れ・折れ・絵の欠け)
  let fit = { measured: 0, skipped: [], issues: [] };
  if (logEntries.length && !/^rot$|-2$/.test(PART) && (!only.length || only.includes('home-changelog'))) {
    const go = (WALK_SCENES.find((w) => w.id === 'home-changelog') || {}).go;
    const server = await makeServer('head', null, PORT_BASE + 1);
    try {
      fit = await FIT.measure({
        entries: logEntries,
        sizes: [...SIZES.filter((z) => !z.rot && (!sizeTags.length || sizeTags.includes(z.tag))), ...(PART && PART !== 'tate-1' ? [] : [FIT.NARROW])],
        session: (size) => newSession('head', PORT_BASE + 1, size, `fit-${size.tag}`, FIT.clockFor(logEntries, FIXED_NOW)),
        open: async (s) => { await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10); return go(s); },
      });
    } finally { server.close(); }
    fs.rmSync(path.join(OUT, '_bot'), { recursive: true, force: true });
  }
  // 前に「意図した違い」と控えた画面は、枝の止め絵が控えたときと同じなら引き継ぐ(絵がまた変わっていたら止める)
  for (const d of diffs) {
    // 控えのファイルで通った分は引き継がない(控えを消した・下げたのに手元だけ通り続けないように)
    const p = prev && (prev.diffs || []).find((x) => x.id === d.id && x.size === d.size && x.intended && !x.byFile);
    const kept = path.join(OUT, 'intended', `${d.size}-${d.id}.png`);
    if (!p || !fs.existsSync(kept)) continue;
    const c = await countDiff(kept, shotFile('head', d.size, d.id)).catch(() => null);
    if (c && c.same) d.intended = p.intended;
  }
  // 枝の中の控え(visual-intended.json)。この PR で足した分だけが効く。書き方に誤りがあれば1件も使わずに落とす
  let recordBad = [], records = [], left = [], rows = new Map();
  try {
    const head = INTENDED.parse(fs.existsSync(path.join(ROOT, INTENDED.FILE)) ? fs.readFileSync(path.join(ROOT, INTENDED.FILE), 'utf8') : '');
    if (head.length) {
      const run = (args) => execFileSync('git', args, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 << 20 });
      const before = INTENDED.parse(INTENDED.readAt(run, base, INTENDED.FILE)); // まだ無いときだけ空。読めなければ落とす
      rows = INTENDED.ledgerAt(run, base); // 比べる相手(main)の台帳だけ
      recordBad = INTENDED.problems(head, SCENES.map((sc) => sc.id), SIZES.map((z) => z.tag), (id) => rows.has(id));
      records = recordBad.length ? [] : INTENDED.effective(head, before);
      left = INTENDED.leftovers(head, before);
    }
  } catch (e) { recordBad = [`読めない: ${String(e.message).split('\n')[0]}`]; }
  INTENDED.apply(diffs, records);
  const shots = pairs.filter(([sc, tag]) => fs.existsSync(shotFile('head', tag, sc.id))).length;
  const seconds = Math.round((Date.now() - t0) / 1000);
  // 片方でも撮れなかった画面(同じ画面・大きさは1件にまとめる)
  const missedUniq = [...new Map(missed.map((x) => [`${x.id}/${x.size}`, x])).values()];
  // 切り欠き: 枝で新しく入った物(main には無い)を NG にする。main にもある物は「前からある」として数だけ出す(直す部へ回す)
  const keyOf = (h) => `${h.id}/${h.size}/${h.edge}/${h.label}`;
  const uniq = (list) => [...new Map(list.map((h) => [keyOf(h), h])).values()];
  const baseKeys = new Set(safeHits.base.map(keyOf));
  const safeAll = uniq(safeHits.head).sort((x, y) => y.px - x.px);
  const safeNew = headOnly ? [] : safeAll.filter((h) => !baseKeys.has(keyOf(h)));
  const safeOld = headOnly ? safeAll : safeAll.filter((h) => baseKeys.has(keyOf(h)));
  const headKeys = new Set(safeHits.head.map(keyOf));
  const safeFixed = headOnly ? [] : uniq(safeHits.base).filter((h) => !headKeys.has(keyOf(h))); // main にあって枝で消えた(直った)物
  const result = { at: new Date().toISOString(), base: gitText(['rev-parse', '--short', base]), fingerprint: fp, partial, whole: !!PART && !only.length && !self && !headOnly && !has('--sizes'), self, seconds, shots, recheck, diffs, missed: missedUniq, safeNew, safeOld, safeFixed, changelog: { same: logChanged, entries: logEntries.length, removed: logRemoved.length, ...fit } };
  if (!partial) fs.writeFileSync(RESULT, JSON.stringify(result, null, 1));
  else fs.writeFileSync(path.join(OUT, 'result-partial.json'), JSON.stringify(result, null, 1));

  fs.writeFileSync(path.join(OUT, partial ? 'art-shown-partial.json' : 'art-shown.json'), JSON.stringify({ at: result.at, shown: [...artShown].sort(), loaded: [...artLoaded].sort() }, null, 1));
  const open = diffs.filter((d) => !d.intended);
  console.log(`撮れた ${shots}/${pairs.length}枚・${seconds}秒`);
  // 落ちた中身の行には NG を付ける。run-checks.js は NG のある行だけを CI の記録に出すので、付けないと件数しか残らない(2026-12-26)。
  // 記録に出るのは10行までなので、種類ごとに分け合い、最後の合計の行も入るようにする
  const kinds = [open, missedUniq, safeNew, fit.issues, recordBad].filter((x) => x.length).length, ng = (i) => (!headOnly && i < Math.max(1, Math.floor(8 / kinds)) ? '  NG ' : '  ');
  missedUniq.slice(0, 6).forEach((x, i) => console.log(`${ng(i)}撮れなかった: ${x.name}(${sizeOf(x.size).name}・${x.side}) ${x.why}`));
  if (missedUniq.length > 6) console.log(`  …ほか ${missedUniq.length - 6} 件(${rel(partial ? path.join(OUT, 'result-partial.json') : RESULT)})`);
  open.slice(0, 8).forEach((d, i) => console.log(`${ng(i)}違い: ${d.name}(${d.sizeName}) ${d.sizeChanged ? '絵の大きさが違う' : `${d.rate}%`}${d.overLimit ? ` — ${d.overLimit}` : ''} → ${d.shot}`));
  diffs.filter((d) => d.byFile).forEach((d) => console.log(`  意図した違い(控え): ${d.name}(${d.sizeName}) ${d.rate}% ${d.intended}`));
  [...new Set(diffs.filter((d) => d.byFile).map((d) => d.ok))].forEach((id) => console.log(`  台帳の行: ${rows.get(id)}…`));
  recordBad.forEach((x, i) => console.log(`${ng(i)}控えの書き方: ${x}`));
  if (left.length) console.log(`  注意: main に残った控え ${left.length} 件は効かない(消してよい)`);
  const unused = partial ? [] : records.filter((e) => !diffs.some((d) => d.id === e.scene && d.size === e.size));
  if (unused.length) console.log(`  使われなかった控え(違いが出ていない): ${unused.map((e) => `${e.scene}/${e.size}`).join(' ')}`);
  if (open.length > 8) console.log(`  …ほか ${open.length - 8} 画面(${rel(RESULT)})`);
  const safeLine = (h) => `${h.name}(${h.sizeName})「${h.label}」が${h.edge}の切り欠きに ${h.px}px 入っている`;
  safeNew.slice(0, 8).forEach((h, i) => console.log(`${ng(i)}切り欠き(新しく入った): ${safeLine(h)}`));
  if (safeFixed.length) console.log(`  切り欠き(main にあって枝で直った・${safeFixed.length} 件): ${safeFixed.slice(0, 4).map((h) => `${h.name}(${h.sizeName})「${h.label}」${h.edge} ${h.px}px`).join(' / ')}`);
  if (safeOld.length) console.log(`  切り欠き(前からある・${safeOld.length} 件。直す部へ): ${safeOld.slice(0, headOnly ? 30 : 4).map(safeLine).join(' / ')}${safeOld.length > (headOnly ? 30 : 4) ? ' …' : ''}`);
  // 全部の画面を撮った回は、「部品 → 画面」の対応表が古くなっていないかも見る(合否には数えない)
  if (!only.length) {
    const SP = require('./scene-parts'), off = SP.drift(SP.collect(path.join(OUT, 'head')));
    if (off.length > 20) console.log(`知らせ: 撮り比べの対応表が古い(${off.length} 件ずれ。例: ${off.slice(0, 3).join(' ')})。node tools/browser/visual-compare-check.js --head-only のあと node tools/browser/scene-parts.js --write`);
  }
  if (headOnly) { console.log(`${missedUniq.length ? 'NG' : 'OK'}: 枝だけ撮った(比べていない) → ${rel(path.join(OUT, 'head'))}/`); process.exit(missedUniq.length ? 1 : 0); }
  if (logChanged) {
    console.log(`撮り比べ: 更新履歴の中身はそろえて比べた(両方の版に枝の data/changelog.js${newArt.length ? `と新しい絵 ${newArt.length} 枚` : ''})。足した・直した ${logEntries.length} 件のうち ${fit.measured} 件を窓で開いて測った: 崩れ ${fit.issues.length} 件`);
    if (logRemoved.length) console.log(`  消した項目 ${logRemoved.length} 件(見た目には出ない): ${logRemoved.slice(0, 4).map((e) => e.title).join(' / ')}`);
    if (fit.skipped.length) console.log(`  まだ窓に出ない項目(測っていない): ${fit.skipped.slice(0, 4).join(' / ')}`);
    fit.issues.slice(0, 8).forEach((x, i) => console.log(`${ng(i)}更新履歴の崩れ: 「${x.title}」(${x.size}) ${x.what}`));
  }
  const ok = !open.length && !missedUniq.length && !safeNew.length && !fit.issues.length && !recordBad.length;
  console.log(`${ok ? 'OK' : 'NG'}: 撮り比べ: 違い ${diffs.length} 画面${diffs.length ? `(うち意図した違い ${diffs.length - open.length})` : ''}${missedUniq.length ? `・撮れなかった ${missedUniq.length}` : ''}${fit.issues.length ? `・更新履歴の崩れ ${fit.issues.length}` : ''}${safeNew.length ? `・切り欠きに新しく入った押す物 ${safeNew.length}(直す)` : ''}`);
  if (open.length) console.log('  → 止め絵(左 main・右 枝・赤い枠が違う所)を見る。直した所のつもりの違いなら node tools/browser/visual-compare-check.js --intended "<理由>" で控え、出た1行を PR の本文に書く。つもりの無い違いは直す');
  if (open.length) console.log(`  → 社長が写真で OK した変更なら ${INTENDED.FILE} の entries へ1件ずつ書く(CI でも効く): ${open.filter((d) => !d.sizeChanged).slice(0, 4).map((d) => JSON.stringify({ scene: d.id, size: d.size, maxRate: Math.min(99, Math.ceil(Math.min(d.rate * 1.2, d.rate + 3) * 10) / 10), reason: '何を変えたか', ok: '社長の OK の台帳の番号 r1234-567' })).join(' ')}`);
  process.exit(ok ? 0 : 1);
})();
