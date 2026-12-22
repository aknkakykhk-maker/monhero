#!/usr/bin/env node
// モンヒロビートの演奏の重さを「main の版」と「手元の版」で同じ条件で比べ、悪くなっていたら止める(公開前の比べ)。
//
// 【なぜあるか】(2026-12-05 社長「重さの改善を頼んでるのになんでもっと重くなるの？」→ 選択「①公開前の比べ・②公開後の実機の見張りの両方」。これは①)
//   演奏画面の重さの直しを数曲だけで試して公開したら、Sheriruth HELL が実機で約10倍重くなった(34ms超のコマ 32回 → 474回)。
//   決まった曲の組を、比べる元(既定 origin/main)と手元で同じ条件で通しで流し、曲ごとに数で比べる。
//
// 使い方(先に node tools/build.js。手元の版は作業ツリーのままを測る):
//   node tools/mode/rhythm-perf-gate.js                         … origin/main と手元を、決まった6曲で比べる(各2回ずつ交互)
//   node tools/mode/rhythm-perf-gate.js --changed               … 演奏画面のプログラムが変わっていなければ「対象外」で終わる(ship が使う)
//                                                                 譜面・曲の表・台詞だけの変更は数えない(見分け方 tools/mode/lib/rhythm-play-code.js)
//   node tools/mode/rhythm-perf-gate.js --base <ref> --head <ref> … 2つの版どうしを比べる(例: --base 60617a283^ --head origin/main)
//   --songs sheriruth:HELL,nnrt:HELL   曲の組を変える(試し) / --runs N 回数(既定2) / --json <file> 結果を書く
//   --burn <ms>   比べる先だけ毎コマその ms だけ重くする(道具が「本当に重くなった物」を捕まえるかの試し)
//   --to <ms>     曲のその時刻でやめる(曲が選べるかの試し) / --cpu N(既定1) / --draw canvas(既定 webgl) / --raster 1(絵を描く) / --gpu 1(描く側を別プロセス)… 測り方を比べる試し用
//
// 【測り方】(docs/rules/RHYTHM_PERF_GATE.md。この環境の fps は実機ではないため、CPU 側の仕事の量で比べる)
//   ・縦 390×844(倍率2)・ノーツは iPhone と同じ WebGL の描き方・絵を描く命令を空にする(GPU が描く iPhone の CPU 側に近づける)
//   ・CPU は絞らない(4倍に絞るとメインスレッドが詰まりきり、仕事が増えても数に出ない。2026-12-05 に確かめた)
//   ・ボットがほぼミスなしで通しで叩く
//   ・比べる元の版は、作業ツリーと違う monster-hero/ のファイルだけを git から取り出して差し替えて配る(worktree を作らない)
//   ・曲ごとに「1コマあたりのメインスレッドの仕事(CDP TaskDuration ÷ コマ数)」「1コマあたりの描く側の仕事(GPU プロセスの CPU 時間・/proc)」
//     「重いコマ(33ms 超の間隔)の数」を出す
//   ・2つの版を交互に流し(元→先→先→元…・時間とともに数が上がるずれを打ち消す)、曲ごとに中央値で比べる
// 【NG の決まり】
//   曲ごとに、1コマあたりのメインスレッドが 元×(1+MAIN_RATIO) を超えた、
//   1コマあたりの描く側(GPU プロセスの CPU 時間)が 元×(1+GPU_RATIO) を超えた、
//   または重いコマが 元の中央値×(1+HEAVY_RATIO) と 元+HEAVY_MIN の両方を超えた → NG(終了コード 1)。測れなかったら 2
// 本物の Supabase へは送らない(偽の Supabase)。保存は新しいセーブの中だけ。ゲームの中身は変えない。
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const arg = (name, fallback = null) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback; };
const flag = (name) => process.argv.includes(`--${name}`);

// 決まった曲の組(社長の頼み 2026-12-05): 手本の2曲・ボス曲・いちばん密度の高い HELL(NNRT の次に速さの値が高く、ノーツが多い Dr.WILY)・止まる/戻る演出のある LAMIA
const DEFAULT_SONGS = ['sheriruth:HELL', 'grievous_lady:HELL', 'nnrt:HELL', 'evans:HELL', 'dr_wily_stage_1:HELL', 'lamia:HELL'];
const HEAVY_MS = 33.4;     // 重いコマ: 2コマ分(60fps で 33ms)を超えた間隔
const HEAVY_RATIO = 0.10;  // 重いコマが元より 10% 超 増えたら
const HEAVY_MIN = 8;       // …かつ8コマ以上増えたら(少ない数のぶれで止めない)
const MAIN_RATIO = 0.10;   // 1コマあたりのメインスレッドの時間が元より 10% 超 増えたら
const GPU_RATIO = 0.15;    // 1コマあたりの描く側(GPU プロセス)の CPU 時間が元より 15% 超 増えたら(ぶれが少し大きい)
// ノーツの描き方: iPhone と同じ WebGL(GPU がある端末の「自動」)。--draw canvas で 2D
const DRAW = arg('draw', 'webgl');
// --raster 1 … 絵を描く命令を空にしない(描く側=GPU プロセスの仕事も数える) / --gpu 1 … 描く側を別プロセス(Vulkan の SwiftShader)に出す
const RASTER = arg('raster', '0') === '1', GPU = arg('gpu', '0') === '1';
// --burn <ms> … 比べる先の版だけ、毎コマ その ms だけ JS で忙しくする(道具が重くなった物を捕まえるかの試し)
const BURN = Number(arg('burn', 0)) || 0;
// --to <ms> … 曲のその時刻で測るのをやめる(曲が選べるかの試し用。比べには使わない)
const TO = Number(arg('to', 0)) || 0;
const GPU_ARGS = ['--enable-features=Vulkan', '--use-vulkan=swiftshader', '--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-gpu-driver-bug-workarounds'];
// 立ち上げたブラウザの親プロセス(目印の引数で探す)
function browserPid() {
  if (!fs.existsSync('/proc')) return 0; let best = 0;
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (c.includes(`--mh-perf-gate=${process.pid}-`) && !c.includes('--type=') && +d > best) best = +d; } catch (e) { /* 消えた */ } }
  return best;
}
// ブラウザの子プロセスの CPU 時間(ms)を種類ごとに(/proc を読む。Linux だけ)
function procCpu(rootPid) {
  const out = { renderer: 0, gpu: 0, other: 0 }; if (!rootPid || !fs.existsSync('/proc')) return out;
  const tck = 100, all = [];
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); all.push({ pid: +d, ppid: +f[1], cpu: (+f[11] + +f[12]) * 1000 / tck, cmd: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8') }); } catch (e) { /* 消えた */ } }
  const kids = new Set([rootPid]); let grew = true; while (grew) { grew = false; for (const p of all) if (!kids.has(p.pid) && kids.has(p.ppid)) { kids.add(p.pid); grew = true; } }
  for (const p of all) { if (!kids.has(p.pid)) continue; const k = /--type=renderer/.test(p.cmd) ? 'renderer' : /--type=gpu-process/.test(p.cmd) ? 'gpu' : 'other'; out[k] += p.cpu; }
  return out;
}
// この道具が回る「演奏画面のファイル」(ship・--changed が見る)
const PLAY_FILES = [
  /^monster-hero\/src\/parts\/(28|29|30|33)-rhythm-[^/]*\.jsx$/,
  /^monster-hero\/data\/rhythm-mode\.js$/,
  /^monster-hero\/index\.html$/,
];
const isPlayFile = (f) => PLAY_FILES.some(re => re.test(f));

const git = (...a) => { const r = spawnSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }); return { ok: r.status === 0, out: (r.stdout || '').trim(), err: r.stderr || '' }; };
const site = require('../site-revision');

// index.html の変更のうち、作り直しで毎回変わる行(?v= の番号・SIZES・GAME_BUILD・作った日時)だけの違いは演奏に関係しないので数えない
function playChanges(base) {
  const names = site.differences(base);
  const files = [...new Set(names)].filter(isPlayFile).filter(f => {
    if (f !== 'monster-hero/index.html') return true;
    const lines = site.diffLines(base,f);
    if (!lines) return true;
    const d = lines.filter(l => /^[+-][^+-]/.test(l));
    return d.some(l => !/[?&]v=[0-9a-f]+|var SIZES = |GAME_BUILD = |__mhBuildDate = /.test(l));
  });
  return dropDataOnly(base, files);
}

// 譜面・曲の表・台詞だけの変更(プログラムの文が1つも変わらない)は数えない(2026-12-06。見分け方は tools/mode/lib/rhythm-play-code.js)
//   DATA_ONLY_LOG に何を外したかを残す(--changed・ship の表示用)
const DATA_ONLY_LOG = [];
function dropDataOnly(base, files) {
  const code = files.filter(f => /\.jsx?$/.test(f));
  if (!code.length) return files;
  const read = (f) => { try { return fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch { return null; } };
  const show = (f) => { const r = site.revision(base).get(f); return r ? r.toString('utf8') : null; };
  // プログラムから名前で使われているかは、演奏画面以外の parts の本文も数える(設定値をほかの画面が使っていれば設定値として扱う)
  const partsDir = path.join(ROOT, 'monster-hero/src/parts');
  const others = fs.existsSync(partsDir) ? fs.readdirSync(partsDir).map(n => `monster-hero/src/parts/${n}`).filter(f => /\.jsx$/.test(f) && !isPlayFile(f)).map(read).filter(Boolean) : [];
  let res;
  try { res = require('./lib/rhythm-play-code').classify(code.map(f => ({ file: f, base: show(f), head: read(f) })), others); }
  catch (e) { return files; }                                           // 見分けられないときは回す側
  DATA_ONLY_LOG.length = 0;
  for (const [f, r] of res) if (!r.program) DATA_ONLY_LOG.push(f);
  return files.filter(f => !res.has(f) || res.get(f).program);
}

// ref の版を、作業ツリーとの違いだけ取り出して置く。返すのは { dir, missing:Set }(ref に無いファイルは 404)
function overlayFor(ref) {
  if (!ref) return null;
  if (!git('rev-parse', '--verify', `${ref}^{commit}`).ok) throw new Error(`版 ${ref} が見つかりません(git fetch が要るかもしれません)`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'rhythm-perf-gate-'));
  const previous = site.revision(ref);
  const changed = site.differences(ref);
  const missing = new Set();
  for (const f of new Set(changed)) {
    const data = previous.get(f);
    if (!data) { missing.add(f); continue; }
    const out = path.join(dir, f); fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, data);
  }
  return { ref, dir, missing, previous, files: changed.length };
}

const req = (m) => { try { return require(path.join(ROOT, 'tools/node_modules', m)); } catch { return require(m); } };
const mime = f => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[path.extname(f)] || 'application/octet-stream';

const seed = (songId) => `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  ${DRAW ? `localStorage.setItem('mh_rhythm_canvas_v1', ${JSON.stringify(DRAW)});` : ''}
  put('mh_rhythm_owned_songs_v1', [${JSON.stringify(songId)}]);
  put('mh_rhythm_best_v1', { ${JSON.stringify(songId)}: Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) });
})()`;
// 絵を描く命令を空にする(GPU が描く iPhone での CPU 側の重さに近づける。perf-trace の --noraster と同じ)
const NORASTER = `(() => {
  const C = window.__dc = { n: 0 };
  const p2 = CanvasRenderingContext2D.prototype;
  ['drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText'].forEach(k => { const o = p2[k]; p2[k] = function () { C.n++; if (this.canvas && this.canvas.isConnected) return; return o.apply(this, arguments); }; });
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(G => { if (!G) return; ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'].forEach(k => { const o = G.prototype[k]; if (o) G.prototype[k] = function () { C.n++; }; }); });
  // WebGL1 の「まとめて置く」命令は拡張の側にあるので、同じように空にする(2026-12-22。数え漏れると、その版だけ実際に描いてしまう)
  if (window.WebGLRenderingContext) { const p = WebGLRenderingContext.prototype, get = p.getExtension; p.getExtension = function (n) { const e = get.call(this, n); if (e && n === 'ANGLE_instanced_arrays' && !e.__counted) { e.__counted = true; ['drawArraysInstancedANGLE', 'drawElementsInstancedANGLE'].forEach(k => { const o = e[k]; e[k] = function () { C.n++; }; }); } return e; }; }
})()`;

// 機械が混んでいる(ほかの検査・撮影が同時に回っている)と数が乱れて誤って止まる(2026-12-05 に同じ版どうしで +22% が出た)。
// 測る前に、1分の混み具合が CPU の数の 6割(少なくとも2)を下回るまで待つ(最大5分。待っても下がらなければその旨を出して測る)
async function waitQuiet() {
  const lim = Math.max(2, os.cpus().length * 0.6);
  for (let i = 0; i < 60; i++) { if (os.loadavg()[0] < lim) return; if (i === 0) console.log(`  (機械が混んでいるので待つ: 混み具合 ${os.loadavg()[0].toFixed(1)} / 目安 ${lim.toFixed(1)})`); await new Promise(r => setTimeout(r, 5000)); }
  console.log(`  ※5分待っても混んだまま(${os.loadavg()[0].toFixed(1)})。数が乱れているかもしれない`);
}

// css/init … 作業用(tools/mode/rhythm-layer-ablation.js が層を1つずつ消した版を測る)。ふだんの比べでは渡さない
// shot … 測り終わりに写真を残す(消した層が本当に消えているかの確かめ用)
// profile … { from, ms } を渡すと、その間のメインの関数ごとの時間も返す(調べもの用。渡さなければ何も変わらない)
// view … 縦(既定)/ 横(端末を横)/ 回(縦横ボタンで回した横)
async function measure({ song, diff, overlay, cpu, burn, css, init, shot, view, profile }) {
  await waitQuiet();
  const { chromium } = req('playwright');
  const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
  const { installPlayer } = require(path.join(ROOT, 'tools/playbot/scenarios/rhythm.js'));
  const { touchInputSource } = require(path.join(ROOT, 'tools/playbot/lib/touch-input.js'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', `--mh-perf-gate=${process.pid}-${Date.now()}`, ...(GPU ? GPU_ARGS : [])] });
  const bpid = browserPid();
  try {
    const context = await browser.newContext({ viewport: view === '横' ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
    const sb = createFakeSupabase();
    await context.route('**/*', async (route) => {
      const r = route.request(), u = r.url();
      const m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (m) {
        const rel = decodeURIComponent(m[1].split('?')[0]);
        if (overlay && (overlay.missing.has(rel) || !overlay.previous.has(rel))) return route.fulfill({ status: 404, body: '' });
        const o = overlay ? path.join(overlay.dir, rel) : null;
        const f = o && fs.existsSync(o) ? o : path.join(ROOT, rel);
        if (!(f.startsWith(ROOT) || (o && f.startsWith(overlay.dir))) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } });
      }
      if (/supabase\.co/.test(u)) {
        if (r.method() === 'POST' && /\/rest\/v1\/(rhythm_play_logs|rhythm_touch_diagnostics)/.test(u)) return route.fulfill({ status: 400, headers: { 'content-type': 'application/json' }, body: '{"code":"23514"}' });
        return sb.handle(route);
      }
      return route.abort();
    });
    await context.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await context.addInitScript(RASTER ? NORASTER.replace("if (this.canvas && this.canvas.isConnected) return; ", '').split('function () { C.n++; }').join('function () { C.n++; return o.apply(this, arguments); }') : NORASTER);
    await context.addInitScript(seed(song));
    await context.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed()); // 手で書いた既読のあとに共通の種(新しいお話が先に流れない)
    if (burn > 0) await context.addInitScript(`(() => { const loop = () => { const t = performance.now(); while (performance.now() - t < ${burn}) {} requestAnimationFrame(loop); }; requestAnimationFrame(loop); })()`);
    if (init) await context.addInitScript(init);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 120000 });
    const clickText = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find(x => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const pointerDown = (sel) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; }, sel);
    const closeDialogs = async (n) => { for (let i = 0; i < n; i++) { if (!(await clickText('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(500); } };
    await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 120000 }).catch(() => {});
    await pointerDown({ text: 'TAP TO START' }); await page.waitForTimeout(2500);
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 });
    await pointerDown({ aria: 'トップ画面へ進む' }); await page.waitForTimeout(2500);
    await closeDialogs(12);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(2500); await closeDialogs(6);
    await clickText('ソロライブ'); await page.waitForTimeout(2500); await closeDialogs(3);
    if (view === '回') {
      await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await page.waitForTimeout(1500);
      if (!(await page.evaluate(() => !!document.querySelector('[data-mh-view-rotation="true"]')))) throw new Error('縦横ボタンで回せなかった');
    }
    const name = await page.evaluate((id) => (RHYTHM_SONGS.find(s => s.songId === id) || {}).displayName || id, song);
    const picked = await page.evaluate((nm) => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')]; const r = rows.find(x => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(nm)); if (r) { r.scrollIntoView(); r.click(); } return { rows: rows.length, ok: !!r }; }, name);
    if (!picked.ok) throw new Error(`曲の行が見つからない(${name}・行${picked.rows})`);
    await page.waitForTimeout(1200);
    await page.evaluate((id) => document.querySelector(`[data-rhythm-song-version="${id}"]`)?.click(), song); await page.waitForTimeout(800);
    await page.evaluate((d) => { const b = document.querySelector(`[data-rhythm-difficulty="${d}"]`) || [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith(d)); b?.click(); }, diff); await page.waitForTimeout(800);
    if (!(await clickText('^(▶\\s*)?決定$'))) throw new Error(`曲を始められなかった(${song} ${diff})`);
    await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 60000, polling: 100 });
    const notes = await page.evaluate(() => window.__mhTestHooks.rhythmNotes().length);
    if (css) await page.addStyleTag({ content: css });
    // 1コマごとの間隔(曲の時刻が進んでいる間だけ)
    await page.evaluate(() => {
      window.__ft = []; let last = performance.now();
      const loop = (t) => { const s = window.__mhTestHooks?.rhythmSongMs?.(); if (s != null && s >= 0) window.__ft.push([Math.round(s), Math.round((t - last) * 10) / 10]); last = t; requestAnimationFrame(loop); };
      requestAnimationFrame(loop);
    });
    // ボット(perf-trace と同じ: 空中ノーツは持ち上げた位置を押す・演奏エリアの位置の測り直しは1回だけ=測る側の重さを混ぜない)
    const target = 'const p = fingerAt(c, hab, null, now);';
    let src = installPlayer.toString();
    if (src.includes(target)) src = src.replace(target, 'const p = (() => { const q = fingerAt(c, hab, null, now); const sh = Number(n.skyHeight) > 0 ? Number(n.skyHeight) : 0; if (!sh || typeof RHYTHM_SKY_LIFT === "undefined") return q; const rr = area.getBoundingClientRect(); return { x: q.x, y: q.y - rr.height * RHYTHM_SKY_LIFT.ratio * sh }; })();');
    src = src.split('area.getBoundingClientRect()').join('(window.__botRect || (window.__botRect = area.getBoundingClientRect()))');
    await page.evaluate(`(${src})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
    const endMs = await page.evaluate(() => { const n = window.__mhTestHooks.rhythmNotes(); return Math.max(...n.map(x => Number(x.endTimeMs) || Number(x.timeMs) || 0)) + 1500; }).then(v => TO > 0 ? Math.min(v, TO) : v);
    if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    await cdp.send('Performance.enable');
    const metric = async () => { const { metrics } = await cdp.send('Performance.getMetrics'); const m = Object.fromEntries(metrics.map(x => [x.name, x.value])); return { task: m.TaskDuration || 0, script: m.ScriptDuration || 0, style: m.RecalcStyleDuration || 0, layout: m.LayoutDuration || 0, t: performance.now() / 1000 }; };
    await page.evaluate(() => { if (window.__dc) window.__dc.n = 0; });
    const m0 = await metric(), p0 = procCpu(bpid);
    let lastS = -1, still = 0, profiled = null;
    if (profile) {
      await page.waitForFunction(v => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= v, profile.from, { timeout: 120000, polling: 100 });
      await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 250 }); await cdp.send('Profiler.start');
      await page.waitForTimeout(profile.ms); profiled = (await cdp.send('Profiler.stop')).profile;
    }
    for (;;) {
      await page.waitForTimeout(1000);
      const s = await page.evaluate(() => window.__mhTestHooks?.rhythmSongMs?.() ?? -1);
      if (s < 0 || s >= endMs) break;
      if (s <= lastS) { if (++still >= 15) throw new Error(`曲の時計が進まない(${song} ${diff} ${Math.round(s)}ms)`); } else still = 0;
      lastS = s;
    }
    const m1 = await metric(), p1 = procCpu(bpid);
    if (shot) await page.screenshot({ path: shot });
    const drawCalls = await page.evaluate(() => (window.__dc || {}).n || 0);
    const backend = await page.evaluate(() => document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend || '?');
    if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    const ft = (await page.evaluate(() => window.__ft)).filter(([s]) => s < endMs).map(([, d]) => d);
    const results = await page.evaluate(() => window.__mhTestHooks?.rhythmNoteResults?.() || []);
    const wall = Math.max(1e-3, m1.t - m0.t);
    const sorted = ft.slice().sort((a, b) => a - b);
    await context.close();
    return {
      notes, frames: ft.length, backend, drawPerFrame: ft.length ? drawCalls / ft.length : 0,
      heavy: ft.filter(d => d > HEAVY_MS).length, over33: ft.filter(d => d > 33.4).length, over67: ft.filter(d => d > 66.7).length,
      avgMs: ft.length ? ft.reduce((a, b) => a + b, 0) / ft.length : 0, p95: sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 0,
      mainMsPerSec: (m1.task - m0.task) * 1000 / wall, mainMsPerFrame: ft.length ? (m1.task - m0.task) * 1000 / ft.length : 0, scriptMsPerSec: (m1.script - m0.script) * 1000 / wall,
      lookMsPerSec: ((m1.style - m0.style) + (m1.layout - m0.layout)) * 1000 / wall,
      rendererCpuMsPerSec: (p1.renderer - p0.renderer) / wall, gpuMsPerFrame: ft.length ? (p1.gpu - p0.gpu) / ft.length : 0, browserPid: bpid, gpuCpuMsPerSec: (p1.gpu - p0.gpu) / wall,
      miss: results.filter(r => r.judgment === 'MISS').length, errors: errors.slice(0, 3), ...(profiled ? { profile: profiled } : {}),
    };
  } finally { await browser.close(); }
}

const median = (a) => { const s = a.slice().sort((x, y) => x - y); const n = s.length; return n ? (n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2) : 0; };
const r0 = (x) => Math.round(x);

function judge(base, head) {
  const bH = median(base.map(x => x.heavy)), hH = median(head.map(x => x.heavy));
  const bM = median(base.map(x => x.mainMsPerFrame)), hM = median(head.map(x => x.mainMsPerFrame));
  const bG = median(base.map(x => x.gpuMsPerFrame)), hG = median(head.map(x => x.gpuMsPerFrame));
  const why = [];
  if (hH > bH * (1 + HEAVY_RATIO) && hH - bH >= HEAVY_MIN) why.push(`重いコマ ${r0(bH)} → ${r0(hH)}(${bH ? '+' + r0((hH / bH - 1) * 100) + '%' : '0から'})`);
  if (hM > bM * (1 + MAIN_RATIO)) why.push(`メインスレッド ${bM.toFixed(2)} → ${hM.toFixed(2)}ms/コマ(+${r0((hM / bM - 1) * 100)}%)`);
  if (bG > 0 && hG > bG * (1 + GPU_RATIO)) why.push(`描く側 ${bG.toFixed(2)} → ${hG.toFixed(2)}ms/コマ(+${r0((hG / bG - 1) * 100)}%)`);
  return { bH, hH, bM, hM, bG, hG, ng: why.length > 0, why };
}

async function main() {
  const base = arg('base', 'origin/main'), head = arg('head', null);
  const runs = Math.max(1, Number(arg('runs', 2)) || 2), cpu = Number(arg('cpu', 1)) || 1;
  const songs = (arg('songs', '') ? arg('songs').split(',') : DEFAULT_SONGS).map(s => { const [id, d] = s.split(':'); return { song: id, diff: d || 'HELL' }; });
  if (flag('changed') && !head) {
    const ch = playChanges(base);
    if (!ch.length) { console.log(`演奏の重さの比べ: 対象外(${base} から演奏画面のプログラムの変更なし${DATA_ONLY_LOG.length ? `・データだけの変更: ${DATA_ONLY_LOG.join(' ')}` : ''})`); return 0; }
    console.log(`演奏の重さの比べ: 演奏画面のファイルの変更あり(${ch.slice(0, 5).join(' ')}${ch.length > 5 ? ` ほか${ch.length - 5}` : ''})`);
  }
  if (!head && !flag('no-build-check')) {
    // 手元の parts を直したのに作り直していないと、古い版を測ってしまう
    const st = git('status', '--porcelain', '--', 'monster-hero/src/parts').out;
    const comp = path.join(ROOT, 'monster-hero/game-system.compiled.js');
    const newest = st ? Math.max(...st.split('\n').map(l => l.slice(3).trim()).filter(f => fs.existsSync(path.join(ROOT, f))).map(f => fs.statSync(path.join(ROOT, f)).mtimeMs)) : 0;
    if (newest && fs.existsSync(comp) && fs.statSync(comp).mtimeMs < newest) { console.log('✗ parts が配信用の JS より新しい。先に node tools/build.js'); return 1; }
  }
  const A = overlayFor(base), B = head ? overlayFor(head) : null;
  console.log(`比べる元 ${base}(差し替え ${A.files} ファイル) / 比べる先 ${head || '手元の作業ツリー'}${B ? `(差し替え ${B.files} ファイル)` : ''} / ${songs.length}曲 × ${runs}回ずつ交互 / CPU${cpu}倍・${RASTER ? '絵あり' : '絵なし'}・${DRAW}${BURN ? `・先に毎コマ${BURN}msの重さを足す試し` : ''}`);
  const t0 = Date.now(), out = [];
  try {
    for (const s of songs) {
      const res = { base: [], head: [] };
      for (let i = 0; i < runs; i++) {
        const order = i % 2 === 0 ? ['base', 'head'] : ['head', 'base'];
        for (const which of order) {
          let r = null, err = null;
          for (let tryN = 0; tryN < 2 && !r; tryN++) { try { r = await measure({ ...s, cpu, overlay: which === 'base' ? A : B, burn: which === 'base' ? 0 : BURN }); } catch (e) { err = e; } }
          if (!r) throw new Error(`${s.song} ${s.diff}(${which === 'base' ? '元' : '先'})を測れない: ${String(err && err.message || err).slice(0, 300)}`);
          res[which].push(r);
          console.log(`  ${s.song} ${s.diff} ${which === 'base' ? '元' : '先'}#${res[which].length}: 重いコマ${r.heavy}(33超${r.over33}・67超${r.over67}) 平均${r.avgMs.toFixed(1)}ms メイン${r.mainMsPerFrame.toFixed(2)}ms/コマ・${r0(r.mainMsPerSec)}ms/秒(JS${r0(r.scriptMsPerSec)}・見た目${r0(r.lookMsPerSec)}) 描く側${r0(r.gpuCpuMsPerSec)}ms/秒 描く命令${r.drawPerFrame.toFixed(1)}/コマ(${r.backend}) ミス${r.miss}${r.errors.length ? ' エラー: ' + r.errors.join(' | ') : ''}`);
        }
      }
      const j = judge(res.base, res.head);
      out.push({ ...s, ...j, runs: res });
      console.log(`${j.ng ? '✗' : '✓'} ${s.song} ${s.diff}: 重いコマ ${r0(j.bH)} → ${r0(j.hH)} / メイン ${j.bM.toFixed(2)} → ${j.hM.toFixed(2)}ms/コマ / 描く側 ${j.bG.toFixed(2)} → ${j.hG.toFixed(2)}ms/コマ${j.ng ? ' … ' + j.why.join('・') : ''}`);
    }
  } finally {
    for (const o of [A, B]) if (o) fs.rmSync(o.dir, { recursive: true, force: true });
  }
  const ng = out.filter(x => x.ng);
  const min = Math.round((Date.now() - t0) / 60000);
  if (arg('json')) fs.writeFileSync(arg('json'), JSON.stringify({ base, head: head || 'worktree', cpu, runs, rule: { HEAVY_MS, HEAVY_RATIO, HEAVY_MIN, MAIN_RATIO, GPU_RATIO }, songs: out }, null, 1));
  console.log(ng.length
    ? `✗ 演奏の重さの比べ: NG ${ng.length}曲(${min}分) — ${ng.map(x => `${x.song} ${x.diff}: ${x.why.join('・')}`).join(' / ')}`
    : `✓ 演奏の重さの比べ: OK(${out.length}曲・${min}分・重いコマ ${HEAVY_MS}ms 超が +${HEAVY_RATIO * 100}% かつ +${HEAVY_MIN} 以上、・1コマあたりのメインスレッド +${MAIN_RATIO * 100}% 超・描く側 +${GPU_RATIO * 100}% 超で NG)`);
  return ng.length ? 1 : 0;
}

module.exports = { measure, overlayFor, median, playChanges, isPlayFile, PLAY_FILES, DEFAULT_SONGS, DATA_ONLY_LOG };
if (require.main === module) main().then(c => process.exit(c), e => { console.error(`✗ 演奏の重さの比べ: 測れませんでした — ${e && e.message || e}`); process.exit(2); });
