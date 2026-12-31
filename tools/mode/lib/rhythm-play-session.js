// モンヒロビートの演奏画面を開き、ボットに叩かせながら「曲の決まった区間」を測るための共有の部品(2026-12-22・軽量化の仕事)。
// 使うのは tools/mode/rhythm-main-profile.js。開き方・ボット・偽の Supabase は rhythm-perf-gate.js と同じ。違いは次の3つ。
//   ・曲の頭から通しで待たず、測りたい時刻の少し前へ飛んで始める(1回の測りを1分以内にする)。飛ぶのは鑑賞の「10秒送る」と同じ手順
//     (音源の seek + それより前のノーツを「済み」にする)。測るブラウザに配る文だけに読み取り口を足し、手元のファイルは書き換えない
//   ・スレッドごとの CPU 時間を /proc の schedstat(ナノ秒)から読む。待ち時間と、本当に使った時間を分けられる
//   ・ボットが自分で使った時間を数え、内訳から外せるようにする
// 本物の Supabase へは送らない。保存は新しいセーブの中だけ。
'use strict';
const { passTitle, waitTitle } = require('../../boot/pass-boot');
const path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.resolve(__dirname, '../../..');
const req = (m) => { try { return require(path.join(ROOT, 'tools/node_modules', m)); } catch { return require(m); } };
const mime = f => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[path.extname(f)] || 'application/octet-stream';
const VIEWS = { 縦: { width: 390, height: 844 }, 横: { width: 844, height: 390 } };

// マスモン設定の4体(両サイドの絵・モンスターノーツの顔・カットイン・能力が、本物の遊び方と同じように出る)。monsters:false で空にする
const TEAM = ['Suezo', 'Mocchi', 'Golem', 'Pixie'];
const seedStorage = ({ song, draw, settings, storage, monsters }) => `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  ${monsters === false ? '' : `put('mh_masu_migrated', true); put('mh_masu_mons', ${JSON.stringify(TEAM.map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `測り${i + 1}`, bondXp: 5000, createdAt: i + 1 })))}); put('mh_rhythm_monsters_v1', ${JSON.stringify(TEAM.map((b, i) => `m${i + 1}`))});`}
  ${draw ? `localStorage.setItem('mh_rhythm_canvas_v1', ${JSON.stringify(draw)});` : ''}
  put('mh_rhythm_owned_songs_v1', [${JSON.stringify(song)}]);
  put('mh_rhythm_best_v1', { ${JSON.stringify(song)}: Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) });
  ${settings ? `try { const k = 'mh_rhythm_settings_v1'; const cur = JSON.parse(localStorage.getItem(k) || '{}') || {}; localStorage.setItem(k, JSON.stringify({ ...cur, ...${JSON.stringify(settings)} })); } catch (e) {}` : ''}
  ${Object.entries(storage || {}).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(String(v))});`).join(' ')}
})()`;

// 絵を描く命令を空にする(rhythm-perf-gate.js の NORASTER と同じ考え)。GPU が描く iPhone での CPU 側の重さに近づける。
// まとめて置く命令(ANGLE_instanced_arrays)も空にする(数え漏れると、その版だけ本当に描いてしまう)
const NORASTER = `(() => {
  const p2 = CanvasRenderingContext2D.prototype;
  ['drawImage', 'fill', 'stroke', 'fillRect', 'strokeRect', 'fillText', 'strokeText'].forEach(k => { const o = p2[k]; p2[k] = function () { if (this.canvas && this.canvas.isConnected) return; return o.apply(this, arguments); }; });
  [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach(G => { if (!G) return; ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced'].forEach(k => { if (G.prototype[k]) G.prototype[k] = function () {}; }); });
  if (window.WebGLRenderingContext) { const p = WebGLRenderingContext.prototype, get = p.getExtension; p.getExtension = function (n) { const e = get.call(this, n); if (e && n === 'ANGLE_instanced_arrays' && !e.__emptied) { e.__emptied = true; ['drawArraysInstancedANGLE', 'drawElementsInstancedANGLE'].forEach(k => { e[k] = function () {}; }); } return e; }; }
})()`;

// 時計を止めて1コマずつ進めるための口(tools/mode/rhythm-frame-step.js)。入れるまではふつうの時計のまま。
// 入れると、コマの合図(requestAnimationFrame)・performance.now・Date.now・タイマー・乱数・曲の時刻が、進めた分だけ動く。
// 同じ版・同じ場面なら、何回回しても同じ絵・同じ手順になる(CSS の動きと React の後回しだけは本物の時計)
const STEP_INIT = `(() => {
  const P = performance, R = { now: P.now.bind(P), raf: window.requestAnimationFrame.bind(window), caf: window.cancelAnimationFrame.bind(window), date: Date.now, st: window.setTimeout.bind(window), ct: window.clearTimeout.bind(window), si: window.setInterval.bind(window), ci: window.clearInterval.bind(window), rnd: Math.random };
  const V = window.__mhStep = { on: false, now: 0, song: 0, cbs: new Map(), timers: new Map(), id: 1e9, seed: 12345, real: R };
  window.requestAnimationFrame = cb => { if (!V.on) return R.raf(cb); const id = ++V.id; V.cbs.set(id, cb); return id; };
  window.cancelAnimationFrame = id => { if (!V.cbs.delete(id)) R.caf(id); };
  P.now = () => V.on ? V.now : R.now();
  Date.now = () => V.on ? Math.round(V.dateBase + V.now) : R.date();
  window.setTimeout = (fn, ms, ...a) => { if (!V.on || typeof fn !== 'function') return R.st(fn, ms, ...a); const id = ++V.id; V.timers.set(id, { at: V.now + (Number(ms) || 0), fn, a }); return id; };
  window.clearTimeout = id => { if (!V.timers.delete(id)) R.ct(id); };
  window.setInterval = (fn, ms, ...a) => { if (!V.on || typeof fn !== 'function') return R.si(fn, ms, ...a); const id = ++V.id; V.timers.set(id, { at: V.now + (Number(ms) || 0), fn, a, every: Math.max(1, Number(ms) || 0) }); return id; };
  window.clearInterval = id => { if (!V.timers.delete(id)) R.ci(id); };
  Math.random = () => { if (!V.on) return R.rnd(); V.seed = (V.seed + 0x6D2B79F5) >>> 0; let t = V.seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const macro = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  V.macro = macro;
  V.start = async songMs => {
    const run = window.__mhTestHooks.__mhPerfRun(), a = run.audio;
    // 時計の始まりはいつも同じ値にする(脈打つ光などは時刻そのものから形を決めるので、回ごとに違うと絵が変わる)
    V.now = 1e6; V.dateBase = R.date() - 1e6; V.song = songMs; V.on = true;
    a.songTimeMs = () => V.song; a.rawSongTimeMs = () => V.song; a.ended = () => false;
    // 描く時計(曲の時計へ少しずつ寄せるならし)は、止める前の本物の時計の名残を持っているので、まっさらから始める
    if (typeof RHYTHM_VISUAL_CLOCK === 'object') Object.assign(RHYTHM_VISUAL_CLOCK, { t: null, at: 0, song: null, songAt: 0 });
    // 待っていた本物のコマの合図が1回ずつ来て、止めた時計の側へ移るのを待つ
    for (let i = 0; i < 4; i++) await new Promise(r => R.raf(r)); await macro();
  };
  // 1コマ進める。返すのは合図を呼んでいた時間(ms)。V.after … 合図のすぐあとに呼ぶ関数
  V.frame = async dt => {
    V.now += dt; V.song += dt;
    const t0 = R.now();
    for (const [id, t] of [...V.timers]) if (t.at <= V.now && V.timers.has(id)) { if (t.every) t.at = V.now + t.every; else V.timers.delete(id); try { t.fn(...t.a); } catch (e) { console.error(e); } }
    const list = [...V.cbs.values()]; V.cbs.clear(); for (const cb of list) cb(V.now);
    const t1 = R.now();
    // 板は画面へ出すと中身が消える(preserveDrawingBuffer:false)。読む・塗り終わりを待つのは、ブラウザへ手を返す前にここでする
    if (V.after) V.after();
    await macro(); return t1 - t0;
  };
})()`;

// 測るブラウザに配る文だけに足す読み取り口(手元のファイルは書き換えない)。行を増やさない(関数の行番号がずれないように)
const exposed = new Map();
function exposeRun(rel, file) {
  const body = fs.readFileSync(file);
  if (!/(game-system\.compiled|30-rhythm-play)\.js$/.test(rel)) return body;
  const key = `${file}:${fs.statSync(file).mtimeMs}`; if (exposed.has(key)) return exposed.get(key);
  const text = body.toString('utf8'), out = text.replace(/rhythmSongMs:\s*\(\)\s*=>\s*\{/, m => `__mhPerfRun: () => runRef.current, ${m}`);
  if (out === text) throw new Error('演奏部品に読み取り口を足せない(rhythmSongMs が見つからない)');
  const buf = Buffer.from(out, 'utf8'); exposed.set(key, buf); return buf;
}

// 立ち上げたブラウザの親プロセス(目印の引数で探す)と、子プロセスのスレッドごとの CPU 時間(ms)
function browserPid(mark) {
  let best = 0;
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const c = fs.readFileSync(`/proc/${d}/cmdline`, 'utf8'); if (c.includes(mark) && !c.includes('--type=') && +d > best) best = +d; } catch (e) { /* 消えた */ } }
  return best;
}
function threadCpu(rootPid) {
  const procs = [];
  for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); const f = st.slice(st.lastIndexOf(')') + 2).split(' '); procs.push({ pid: +d, ppid: +f[1], cmd: fs.readFileSync(`/proc/${d}/cmdline`, 'utf8') }); } catch (e) { /* 消えた */ } }
  const kids = new Set([rootPid]); let grew = true; while (grew) { grew = false; for (const p of procs) if (!kids.has(p.pid) && kids.has(p.ppid)) { kids.add(p.pid); grew = true; } }
  const out = {};
  for (const p of procs) {
    if (!kids.has(p.pid)) continue;
    const kind = /--type=renderer/.test(p.cmd) ? 'R' : /--type=gpu-process/.test(p.cmd) ? 'G' : /--type=utility/.test(p.cmd) ? 'U' : 'B';
    let tids = []; try { tids = fs.readdirSync(`/proc/${p.pid}/task`); } catch (e) { continue; }
    for (const t of tids) { try { const ns = Number(fs.readFileSync(`/proc/${p.pid}/task/${t}/schedstat`, 'utf8').split(' ')[0]); const name = fs.readFileSync(`/proc/${p.pid}/task/${t}/comm`, 'utf8').trim(); out[`${kind}|${p.pid}|${t}|${name}`] = ns / 1e6; } catch (e) { /* 消えた */ } }
  }
  return out;
}
// 2つの時点の差を、役目ごとにまとめる(ms)
function threadDiff(a, b) {
  const group = {};
  for (const [k, v] of Object.entries(b)) {
    const d = v - (a[k] || 0); if (!(d > 0)) continue;
    const [kind, , , name] = k.split('|');
    const g = kind === 'R' ? (/CrRendererMain|^chrome|^headless/.test(name) ? 'main' : /Compositor$/.test(name) ? 'compositor' : /CompositorTileW|ThreadPoolForeg/.test(name) ? 'raster' : /Audio|WebAudio/i.test(name) ? 'audio' : 'rendererOther')
      : kind === 'G' ? (/CrGpuMain|^chrome|^headless/.test(name) ? 'gpuMain' : /VizCompositor/.test(name) ? 'viz' : 'gpuOther') : kind === 'U' ? 'utility' : 'browser';
    group[g] = (group[g] || 0) + d;
  }
  return group;
}

async function waitQuiet(log = console.log) {
  const lim = Math.max(1.6, os.cpus().length * 0.45);
  for (let i = 0; i < 24; i++) { if (os.loadavg()[0] < lim) return; if (i === 0) log(`  (機械が混んでいるので待つ: ${os.loadavg()[0].toFixed(1)} / 目安 ${lim.toFixed(1)})`); await new Promise(r => setTimeout(r, 2500)); }
}

// 配るファイルの中の公開の印(const 名前=true/false)だけを、頼まれた値にして返す。公開した後の版でも「切の画面」と見比べられるようにするため。名前の無いファイルはそのまま
function withFlags(rel, body, flags) {
  if (!flags || !/\.js$/.test(rel)) return body;
  const text = body.toString('utf8'); let out = text;
  for (const [name, on] of Object.entries(flags)) out = out.replace(new RegExp(`\\b((?:const|let|var)\\s+${name}\\s*=\\s*)(?:true|false)\\b`, 'g'), (m, head) => head + (on ? 'true' : 'false'));
  return out === text ? body : Buffer.from(out, 'utf8');
}

// o: { song, diff, view:'縦'|'横'|'回', raster:true=本当に描く, overlay(rhythm-perf-gate の overlayFor の返り値), init(足すスクリプト), css, settings, storage, flags({ 公開の印の名前: true/false } … この演奏だけ、印をその値にして開く), draw, from(飛ぶ先の曲の時刻), lead(飛んでから測り始めるまで), args }
async function openPlay(o) {
  const { chromium } = req('playwright');
  const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
  const { installPlayer } = require(path.join(ROOT, 'tools/playbot/scenarios/rhythm.js'));
  const { touchInputSource } = require(path.join(ROOT, 'tools/playbot/lib/touch-input.js'));
  // root … 測る版の置き場(既定は作業ツリー)。前の版の配信物の写しを置いた所を渡せば、手元を作り直しながらでも測れる
  const root = path.resolve(o.root || ROOT);
  const mark = `--mh-main-profile=${process.pid}-${Date.now()}`;
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info', mark, ...(o.args || [])] });
  const pid = browserPid(mark);
  try {
    const context = await browser.newContext({ viewport: VIEWS[o.view === '回' ? '縦' : o.view || '縦'], deviceScaleFactor: o.dpr || 2, hasTouch: true, isMobile: true });
    const sb = createFakeSupabase(), overlay = o.overlay || null;
    await context.route('**/*', async (route) => {
      const r = route.request(), u = r.url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (m) {
        const rel = decodeURIComponent(m[1].split('?')[0]);
        if (overlay && (overlay.missing.has(rel) || !overlay.previous.has(rel))) return route.fulfill({ status: 404, body: '' });
        const put = overlay ? path.join(overlay.dir, rel) : null, f = put && fs.existsSync(put) ? put : path.join(root, rel);
        if (!(f.startsWith(root) || (put && f.startsWith(overlay.dir))) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
        return route.fulfill({ status: 200, body: withFlags(rel, exposeRun(rel, f), o.flags), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } });
      }
      if (/supabase\.co/.test(u)) {
        if (r.method() === 'POST' && /\/rest\/v1\/(rhythm_play_logs|rhythm_touch_diagnostics)/.test(u)) return route.fulfill({ status: 400, headers: { 'content-type': 'application/json' }, body: '{"code":"23514"}' });
        return sb.handle(route);
      }
      return route.abort();
    });
    await context.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    if (o.step) await context.addInitScript(STEP_INIT);
    if (!o.raster) await context.addInitScript(NORASTER);
    await context.addInitScript(seedStorage({ song: o.song, draw: o.draw === undefined ? 'webgl' : o.draw, settings: o.settings, storage: o.storage, monsters: o.monsters }));
    await context.addInitScript(require('../../boot/quiet-boot-seed').eventStorySeed());
    if (o.init) await context.addInitScript(o.init);
    const page = await context.newPage(), cdp = await context.newCDPSession(page), errors = [];
    page.on('pageerror', e => errors.push(String(e).slice(0, 200)));
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 120000 });
    // 待ちは決まった秒数ではなく「次の物が出るまで」にする(1回の測りを短くするため)
    const until = (fn, a, t = 60000) => page.waitForFunction(fn, a, { timeout: t, polling: 50 });
    const clickText = re => page.evaluate(p => { const b = [...document.querySelectorAll('button,summary')].find(x => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const down = sel => page.evaluate(s => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; }, sel);
    const closeDialogs = async n => { for (let i = 0; i < n; i++) { if (!(await clickText('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(350); } };
    await until(() => document.body.innerText.includes('TAP TO START'), null, 120000);
    await down({ text: 'TAP TO START' });
    await waitTitle(page, { timeout: 60000 });
    await page.waitForTimeout(700); await passTitle(page, { by: 'pointerdown' });
    await until(() => !!document.querySelector('[data-home-fac="rhythm"]')); await page.waitForTimeout(1500); await closeDialogs(12);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click());
    await until(() => [...document.querySelectorAll('button')].some(b => /ソロライブ/.test(b.textContent))); await page.waitForTimeout(700); await closeDialogs(6);
    await clickText('ソロライブ'); await until(() => document.querySelectorAll('[data-rhythm-song-row]').length > 3); await page.waitForTimeout(900); await closeDialogs(3);
    if (o.view === '回') { await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await until(() => !!document.querySelector('[data-mh-view-rotation="true"]')); await page.waitForTimeout(800); }
    const name = await page.evaluate(id => (RHYTHM_SONGS.find(s => s.songId === id) || {}).displayName || id, o.song);
    const ok = await page.evaluate(nm => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find(x => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(nm)); if (r) { r.scrollIntoView(); r.click(); } return !!r; }, name);
    if (!ok) throw new Error(`曲の行が見つからない(${name})`);
    await page.waitForTimeout(900); await page.evaluate(id => document.querySelector(`[data-rhythm-song-version="${id}"]`)?.click(), o.song); await page.waitForTimeout(500);
    // o.listen … 本物の鑑賞(ゲームの中の自動の指)で開く。検査用のボットは使わない
    if (o.listen) {
      await page.evaluate(() => document.querySelector('[data-rhythm-song-art-zoom]')?.click()); await until(() => !!document.querySelector('[data-rhythm-listen-diff]')); await page.waitForTimeout(300);
      if (!(await page.evaluate(d => { const b = document.querySelector(`[data-rhythm-listen-diff="${d}"]`); if (b) b.click(); return !!b; }, o.diff))) throw new Error(`鑑賞で選べない難易度(${o.diff})`);
      await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('[data-rhythm-listen-start]')?.click());
    } else {
    await page.evaluate(d => { const b = document.querySelector(`[data-rhythm-difficulty="${d}"]`) || [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith(d)); b?.click(); }, o.diff); await page.waitForTimeout(600);
    if (!(await clickText('^(▶\\s*)?決定$'))) throw new Error(`曲を始められなかった(${o.song} ${o.diff})`);
    }
    await until(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.());
    if (o.css) await page.addStyleTag({ content: o.css });
    await until(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 60, null, 90000);
    // 測りたい時刻の少し前へ飛ぶ
    const from = Number(o.from) || 0, lead = o.lead === undefined ? 2500 : o.lead;
    if (from > 4000) {
      // コマ送りで見る時(o.step)は、飛んだ瞬間に曲の時計を止める。__mhStep.start を呼ぶまでの間は本物の時間で曲が進むので、混んだ CI では
      //   始めたい所を通り過ぎて、その間に来た音符や背景の動きが絵に残った(2027-01-01 rhythm-clear-view-check が時々だけ「画面全体が違う」で落ちた)
      await page.evaluate(async ([target, hold]) => {
        const run = window.__mhTestHooks.__mhPerfRun();
        run.notes.forEach(n => { if ((Number(n.timeMs) || 0) < target + 900) { n.done = true; n._rhythmCanvasSettled = true; } });
        run._stageNoteIndex = run.notes.findIndex(n => !n.done); if (run._stageNoteIndex < 0) run._stageNoteIndex = run.notes.length;
        await run.audio.seek(target);
        if (hold) { const a = run.audio; a.songTimeMs = () => target; a.rawSongTimeMs = () => target; a.ended = () => false; }
      }, [from - lead, !!o.step]);
    }
    // o.bot … ボットの叩き方の上書き(例 { missRate: .4, sigma: 45 } で、取りこぼしと GOOD・BAD も出す)
    // ボット(空中のノーツは空中の高さを押す・演奏エリアの位置は1回だけ測る=測る側の重さを混ぜない)。飛ばしたノーツは叩かない
    const aim = 'const p = fingerAt(c, hab, null, now);';
    let src = installPlayer.toString();
    if (!src.includes(aim)) throw new Error('ボットの形が変わっている(空中の高さへの直しを当てられない)');
    src = src.replace(aim, 'const p = (() => { const q = fingerAt(c, hab, null, now); const sh = window.__botSky(n, now); if (!sh || typeof RHYTHM_SKY_LIFT === "undefined") return q; const rr = area.getBoundingClientRect(); return { x: q.x, y: q.y - rr.height * RHYTHM_SKY_LIFT.ratio * sh }; })();');
    // 押さえている間も同じ。前は空中のスライドを床の高さで押さえていて、床のレーンが光って見えた(社長 2026-12-23「押したタイミングが下のレーンのタップ判定から出てない？」)
    const hold = 'const pos = fingerAt(laneOfHold(a.n, now), a.hab, a.drift, now);';
    if (!src.includes(hold)) throw new Error('ボットの形が変わっている(押さえている指の高さの直しを当てられない)');
    src = src.replace(hold, `${hold} { const sh = window.__botSky(a.n, now); if (sh && typeof RHYTHM_SKY_LIFT !== 'undefined') pos.y -= area.getBoundingClientRect().height * RHYTHM_SKY_LIFT.ratio * sh; }`);
    await page.evaluate(() => { window.__botSky = (n, now) => { const note = window.__mhTestHooks.__mhPerfRun().notes[n.index]; return note && rhythmNoteIsSlide(note) && rhythmSlideHasSky(note) ? rhythmSlideSkyAt(note, Math.max(now, note.timeMs)) : Number(n.skyHeight) > 0 ? Number(n.skyHeight) : 0; }; });
    src = src.split('area.getBoundingClientRect()').join('(window.__botRect || (window.__botRect = area.getBoundingClientRect()))');
    src = src.replace('hooks.rhythmNotes ? hooks.rhythmNotes() : null', 'hooks.rhythmNotes ? hooks.rhythmNotes().filter(n => !n.done) : null');
    if (!o.listen) await page.evaluate(`(${src})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, ...(o.bot || {}), touchSrc: touchInputSource })})`);
    const songMs = () => page.evaluate(() => window.__mhTestHooks?.rhythmSongMs?.() ?? -1);
    return { browser, context, page, cdp, pid, errors, songMs, until, name };
  } catch (e) { await browser.close(); throw e; }
}

module.exports = { ROOT, openPlay, threadCpu, threadDiff, waitQuiet, NORASTER, STEP_INIT };
