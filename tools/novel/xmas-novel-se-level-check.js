// 事件簿の音の素材ごとの大きさの見張り(2026-11-29 社長「音量が1でもでかすぎる」・鐘などの素材そのものが大きい)。
//   node tools/novel/xmas-novel-se-level-check.js          測って、幅の外の物があれば止まる
//   (Tone.js が cdnjs から読めない環境では TONE_JS=<Tone.js のパス> を渡す。読めなければ ③ は飛ばす)
// 大きさ = 400ms ごとの RMS の最大(dBFS)。事件簿の音量もゲームの効果音の音量も 100 のときの、口を通ったあとの大きさ。
//   ① 素材庫の合成の音(MH_SE_SYNTH)… 音を出さずに書き出して測る。79-xmas-novel-se.jsx の XMAS_NOVEL_SE_TRIM_DB(素材ごとの上げ下げ)を掛けたあと
//   ② 音のファイル(se-xmas-*.mp3)… ffmpeg で読んで測る(ffmpeg が無ければ飛ばす)。上げ下げを掛けたあと
//   ③ 事件簿が使う合成の効果音(fgSe.*・対応表 docs/progress/xmas-novel-sound-map.md の物)と環境音 … ゲームの画面で鳴らして口(Audio_.nvMeter)で測る
// 幅: 効果音・時計の1回の音は -29〜-15dB(そろえた幅 -26〜-16。割れないよう上げきれない物の分だけ下を広く)。環境音(ずっと鳴る)は -42〜-20dB。
//     わざと小さく鳴らす短い音(QUIET)は -48〜-15dB
//   環境音の録音は1分ほどの輪で、場所によって 6dB ほど大きさが違う。ゲームは毎回ばらばらの所から流すので、そのまま1回だけ測ると、
//   静かな所に当たった時だけ幅を割る(2026-12-28 bqAir が -42.4dB)。流し始める所を決めて、輪の5か所で測り、②と同じく全体の最大で見る。
//   最大なので、1か所目で下の線を越え、上の線からも遠い物は、残りを測っても答えが変わらない。その時だけ残りを省く
//   --amb <名前,名前>  その環境音だけを測る(手元で早く見る時。①②と効果音は飛ばす)
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs'), path = require('path'), http = require('http'), { execFileSync } = require('child_process');
require('../repo/tone-path'); // 手元の Tone.js(ゲームと同じ版)の場所を TONE_JS に入れる。無ければ今までどおり外へ取りに行く
const ROOT = path.resolve(__dirname, '..', '..');
const SE_LO = -29, SE_HI = -15, AMB_LO = -42, AMB_HI = -20;
// わざと小さく鳴らす決まりの音(短い「コトッ」「カチッ」「パチ」で、400ms の物差しでは小さく出る)。幅は -48〜-15dB
const QUIET = { 'fgSe.trainingDice': '事件簿の中のボタンの音', 'fgSe.nvTick': '鍵などの小さな「カチッ」', 'fgSe.nvClockTick': '選ぶのを待つ間の秒針', 'fgSe.nvFire': '暖炉の薪のはぜる音', 'amb.clock': '表紙の柱時計の秒針' };
const QUIET_LO = -48;
let ng = 0;
const rows = [];
const check = (name, ok, extra) => { if (!ok || process.env.VERBOSE) console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`); if (!ok) ng += 1; };
const seSrc = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-se.jsx'), 'utf8');
const trimM = seSrc.match(/const XMAS_NOVEL_SE_TRIM_DB = Object\.freeze\(\{([\s\S]*?)\}\);/);
const TRIM = {}; if (trimM) { const re = /'([LF]\.[\w-]+)':\s*(-?[\d.]+)/g; let m; while ((m = re.exec(trimM[1]))) TRIM[m[1]] = Number(m[2]); }
check('素材ごとの上げ下げの表(XMAS_NOVEL_SE_TRIM_DB)が読める', !!trimM && Object.keys(TRIM).length > 0);
const CLOCK_IDS = ((seSrc.match(/XMAS_NOVEL_LIB_CLOCK_IDS = Object\.freeze\(\[([^\]]*)\]\)/) || [])[1] || '').match(/'(\w+)'/g)?.map((x) => x.slice(1, -1)) || [];
// 振り子の録音(XMAS_NOVEL_CLOCK_FILES)は時計の口から鳴る(r1130 ミハリの点検: 名札が「効果音」になっていた)
const CLOCK_FILES = [...((seSrc.match(/const XMAS_NOVEL_CLOCK_FILES = [^\n]*/) || [''])[0]).matchAll(/'(F\.[a-z0-9-]+)'/g)].map((m) => m[1]);
const db = (g) => (g > 0 ? 20 * Math.log10(g) : -120);
const momOf = (d) => { const W = 17640; let mom = 0; for (let s = 0; ; s += 4410) { let e = 0; const n = Math.min(W, d.length - s); for (let i = s; i < s + n; i += 1) e += d[i] * d[i]; mom = Math.max(mom, Math.sqrt(e / W)); if (s + W >= d.length) break; } return mom; };
const inSe = (v) => v >= SE_LO && v <= SE_HI;

const ambAt = process.argv.indexOf('--amb'), ONLY_AMB = ambAt >= 0 ? String(process.argv[ambAt + 1] || '').split(',') : null;
const AMB_SPOTS = [0.1, 0.3, 0.5, 0.7, 0.9], AMB_SWING = 7; // 輪のどこから流すか(割合)/ 同じ録音の中の大きさの違い(測ると 5.5dB まで)に余りを足した数。上の線からこれより近い物は、残りの所も測る
let chromium = null;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { /* 下で飛ばす */ }
const launch = () => chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});

(async () => {
  // ① 素材庫の合成の音
  if (!chromium) console.log('SKIP: playwright が無いので ①③ は見ない');
  else if (!ONLY_AMB) {
    const a = seSrc.indexOf('(function (root) {'); const b = seSrc.indexOf('const XMAS_NOVEL_LIB_FILE_GAP');
    const br = await launch();
    try {
      const p = await br.newPage(); await p.setContent('<html></html>');
      await p.addScriptTag({ content: `${seSrc.slice(a, b)}\nwindow.__LIBOPT = XMAS_NOVEL_LIB_SYNTH;` });
      const r = await p.evaluate(async () => {
        const out = [];
        for (const { id, demo } of window.MH_SE_SYNTH.list) {
          const opts = { ...(demo || {}), ...(window.__LIBOPT[id] ? window.__LIBOPT[id](0) : {}) };
          if (opts.sec === 0) opts.sec = 4;
          const ctx = new OfflineAudioContext(1, 44100 * 8, 44100);
          try { const h = window.MH_SE_SYNTH.play(id, ctx, ctx.destination, opts); setTimeout(() => { try { if (h && h.stop) h.stop(); } catch (e) {} }, 10); } catch (e) { out.push({ id, err: String(e) }); continue; }
          // 大きさはページの中で測って数だけ返す(音の中身を丸ごと渡すと、音が増えてページが落ちた・r1130)
          const d = (await ctx.startRendering()).getChannelData(0); const W = 17640; let mom = 0, pk = 0;
          for (let i = 0; i < d.length; i += 1) pk = Math.max(pk, Math.abs(d[i]));
          for (let s = 0; ; s += 4410) { let e = 0; const n = Math.min(W, d.length - s); for (let i = s; i < s + n; i += 1) e += d[i] * d[i]; mom = Math.max(mom, Math.sqrt(e / W)); if (s + W >= d.length) break; }
          out.push({ id, mom, pk });
        }
        return out;
      });
      r.forEach(({ id, mom, pk, err }) => {
        if (err) { check(`① L.${id} を鳴らせる`, false, err); return; }
        const t = TRIM[`L.${id}`] || 0;
        const v = db(mom) + t; const peak = db(pk) + t;
        rows.push({ kind: '素材庫の合成', id: `L.${id}`, knob: CLOCK_IDS.includes(id) ? '時計' : '効果音', v, trim: t });
        check(`① L.${id} の大きさが幅の中(${SE_LO}〜${SE_HI}dB)`, inSe(v), v.toFixed(1));
        check(`① L.${id} が割れない(山 0dB 未満)`, peak < 0, peak.toFixed(1));
      });
    } finally { await br.close(); }
  }
  // ② 音のファイル
  let ff = true; try { execFileSync('ffmpeg', ['-version'], { stdio: 'ignore' }); } catch (e) { ff = false; console.log('SKIP: ffmpeg が無いので ② は見ない'); }
  if (ff && !ONLY_AMB) {
    const dir = path.join(ROOT, 'monster-hero/audio');
    fs.readdirSync(dir).filter((f) => /^se-xmas-.*\.mp3$/.test(f)).sort().forEach((f) => {
      const id = `F.${f.replace(/^se-xmas-/, '').replace(/\.mp3$/, '')}`;
      const buf = execFileSync('ffmpeg', ['-v', 'quiet', '-i', path.join(dir, f), '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
      const d = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.length / 4));
      const t = TRIM[id] || 0; const v = db(momOf(d)) + t;
      rows.push({ kind: '音のファイル', id, knob: CLOCK_FILES.includes(id) ? '時計' : '効果音', v, trim: t });
      check(`② ${id} の大きさが幅の中(${SE_LO}〜${SE_HI}dB)`, inSe(v), v.toFixed(1));
    });
  }
  // ③ 合成の効果音(fgSe)と環境音 … ゲームの画面で鳴らす
  if (chromium) await runtime();
  console.log('\n大きさ(dBFS・400ms の最大。そろえたあと):');
  rows.sort((x, y) => y.v - x.v).forEach((r) => console.log(`  ${r.v.toFixed(1).padStart(6)}  ${r.knob}  ${r.id}${r.trim ? `(${r.trim > 0 ? '+' : ''}${r.trim}dB)` : ''}`));
  console.log(ng ? `\n${ng}件 NG` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})();

async function runtime() {
  const map = fs.existsSync(path.join(ROOT, 'docs/progress/xmas-novel-sound-map.md')) ? fs.readFileSync(path.join(ROOT, 'docs/progress/xmas-novel-sound-map.md'), 'utf8') : '';
  const fg = [];
  map.split('\n').forEach((l) => { const m = l.match(/^\| 合成の効果音\(fgSe\) \| `(\w+)` /); if (m) fg.push(m[1]); });
  const clockFg = []; { let k = ''; map.split('\n').forEach((l) => { if (/^## /.test(l)) k = l.slice(3).trim(); const m = l.match(/^\| 合成の効果音\(fgSe\) \| `(\w+)` /); if (m && k === '時計') clockFg.push(m[1]); }); }
  const au = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/14-audio.jsx'), 'utf8');
  const kinds = Object.keys(Function(`return ${(au.match(/const NV_AMB_LAYERS = (\{[\s\S]*?\});/) || [])[1] || '{}'}`)());
  check('③ 対応表の合成の効果音が読める', fg.length > 0, fg.length);
  const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
  const PORT = server.address().port;
  const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
  const br = await launch();
  try {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (process.env.TONE_JS && fs.existsSync(process.env.TONE_JS)) await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (route) => route.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, path: process.env.TONE_JS }));
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_se_volume', 100); put('mh_bgm_volume', 0); localStorage.removeItem('mh_xmas_novel_volume_v1');
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 10000 });
    const toneOk = await page.waitForFunction(() => typeof window.Tone !== 'undefined' && Audio_.nvMeter && Audio_.nvMeter('se') !== null, null, { timeout: 15000 }).then(() => true).catch(() => false);
    if (!toneOk) { console.log('SKIP: ③ Tone.js が読めないので画面での測りは飛ばす(TONE_JS=<パス>)'); return; }
    // 表紙の環境音を止めてから測る
    await page.evaluate(() => Audio_.nvAmbient('none')); await page.waitForTimeout(1800);
    const meter = (k, ms, fn) => page.evaluate(async ({ k, ms, fn }) => {
      const xs = []; const t0 = performance.now();
      if (fn) { const [kind, name] = fn; if (kind === 'fg') (Audio_.fgSe[name] || (() => {}))(); else await Audio_.nvAmbient(name); }
      while (performance.now() - t0 < ms) { const v = Audio_.nvMeter(k); xs.push([performance.now() - t0, v || 0]); await new Promise((r) => setTimeout(r, 30)); }
      return xs;
    }, { k, ms, fn });
    // 短い効果音は、鳴った後に「直前の約0.7秒の波形」を丸ごと取り出して測る(2026-12-28)。30ms おきに今の大きさを聞くだけだと、重い台でページが止まった時に、
    // 0.2秒で消える音の頭を取りこぼして、消えかけだけを測る(trainingDice が CI で -54.3dB)。聞くのが間に合わず波形がつながらない回は測り直し、つながった回が無ければ NG。幅は変えない
    // 手元で確かめる時は MH_SE_STALL=<ミリ秒> で、鳴らした直後にページをわざと止める(1回目の測りだけ)
    const STALL = Number(process.env.MH_SE_STALL) || 0, TAP_TRIES = 6;
    await page.evaluate(() => {
      const N = 32768, taps = {}; let made = null;
      window.__tap = (k) => {
        if (taps[k]) return taps[k];
        const g = window.Tone.Analyser.prototype.getValue; window.Tone.Analyser.prototype.getValue = function (...a) { made = this; return g.apply(this, a); };
        try { Audio_.nvMeter(k); } finally { window.Tone.Analyser.prototype.getValue = g; }
        const ctx = made.context.rawContext, an = ctx.createAnalyser(), sp = ctx.createChannelSplitter(2); an.fftSize = N; window.Tone.connect(made.input, sp); sp.connect(an, 0); // nvMeter と同じ左の音だけ(左右を混ぜると、左右が別の雑音は 3dB 小さく出る)
        return (taps[k] = { an, ctx, buf: new Float32Array(N) });
      };
    });
    const shot = async (k, name) => {
      let last = null;
      for (let i = 0; i < TAP_TRIES; i += 1) {
        last = await page.evaluate(async ({ k, name, stall }) => {
          const { an, ctx, buf } = window.__tap(k), rate = ctx.sampleRate, room = buf.length / rate * 0.9, wave = [];
          await new Promise((r) => setTimeout(r, 100));
          let gap = 0, before = ctx.currentTime, last = before; const end = before + 2.7;
          (Audio_.fgSe[name] || (() => {}))();
          if (stall) setTimeout(() => { const t = performance.now(); while (performance.now() - t < stall); }, 0);
          while (ctx.currentTime < end) {
            await new Promise((r) => setTimeout(r, 30));
            const at = ctx.currentTime; gap = Math.max(gap, at - before); before = at;
            an.getFloatTimeDomainData(buf);
            wave.push(buf.slice(Math.max(0, buf.length - Math.round((at - last) * rate)))); last = at;
          }
          // つないだ波形を、前と同じ物差し(直前2048点の大きさを30ms ごとに・400ms の中の平均の最大)で測る
          const all = new Float32Array(wave.reduce((n, w) => n + w.length, 0)); { let n = 0; for (const w of wave) { all.set(w, n); n += w.length; } }
          const xs = []; for (let t = 0; t < 2600; t += 30) { const to = Math.min(all.length, Math.round((t / 1000) * rate)), from = Math.max(0, to - 2048); let e = 0; for (let j = from; j < to; j += 1) e += all[j] * all[j]; xs.push([t, Math.sqrt(e / 2048)]); }
          return { xs, gap, room };
        }, { k, name, stall: i === 0 ? STALL : 0 });
        if (last.gap <= last.room) return { ...last, whole: true, tries: i + 1 };
        await page.waitForTimeout(500);
      }
      return { ...last, whole: false, tries: TAP_TRIES };
    };
    const winMax = (xs, from) => { let best = 0; for (let i = 0; i < xs.length; i += 1) { if (xs[i][0] < from) continue; let e = 0, n = 0; for (let j = i; j < xs.length && xs[j][0] - xs[i][0] <= 400; j += 1) { e += xs[j][1] * xs[j][1]; n += 1; } if (n) best = Math.max(best, Math.sqrt(e / n)); } return best; };
    if (ONLY_AMB) check('--amb の名前が環境音の表にある', ONLY_AMB.every((k) => kinds.includes(k)), ONLY_AMB.filter((k) => !kinds.includes(k)).join(' '));
    for (const name of ONLY_AMB ? [] : fg) {
      const k = clockFg.includes(name) ? 'clock' : 'se';
      const s = await shot(k, name), v = db(winMax(s.xs, 0));
      if (process.env.VERBOSE) console.log(`   ${name}: ${v.toFixed(1)}dB・聞くまでの間 最大${Math.round(s.gap * 1000)}ms・${s.tries}回目`);
      if (!s.whole) check(`③ fgSe.${name} の波形を、頭から切れ目なく取れる`, false, `${TAP_TRIES}回とも間が空いた(${Math.round(s.gap * 1000)}ms)`);
      rows.push({ kind: '合成の効果音', id: `fgSe.${name}`, knob: k === 'clock' ? '時計' : '効果音', v, trim: 0 });
      const q = QUIET[`fgSe.${name}`];
      check(`③ fgSe.${name} の大きさが幅の中(${q ? QUIET_LO : SE_LO}〜${SE_HI}dB${q ? `・${q}` : ''})`, q ? v >= QUIET_LO && v <= SE_HI : inSe(v), v.toFixed(1));
      await page.waitForTimeout(500);
    }
    // 輪にした録音を、決めた所(割合)から流し始める。鳴らし方・大きさには触らない
    const startAt = (spot) => page.evaluate((k) => {
      const P = window.Tone.Player.prototype; if (!window.__plStart) { window.__plStart = P.start; P.start = function (t, off, ...a) { return window.__plStart.call(this, t, this.loop && off !== undefined ? window.__spot * Math.max(0, this.buffer.duration - 1) : off, ...a); }; }
      window.__spot = k;
    }, spot);
    const ambOnce = async (kind, spot) => { await startAt(spot); const xs = await meter('amb', 6500, ['amb', kind]); return db(winMax(xs, 2000)); };
    for (const kind of kinds.filter((k) => !ONLY_AMB || ONLY_AMB.includes(k))) {
      let v = await ambOnce(kind, AMB_SPOTS[0]); let spots = null;
      if (kind !== 'clock' && (v < AMB_LO || v > AMB_HI - AMB_SWING)) {
        spots = [v]; for (const at of AMB_SPOTS.slice(1)) { await page.evaluate(() => Audio_.nvAmbient('none')); await page.waitForTimeout(1500); spots.push(await ambOnce(kind, at)); }
        v = Math.max(...spots);
      }
      const clockOnly = kind === 'clock';
      if (clockOnly) {
        const xs2 = await meter('clock', 3000);
        const v2 = db(winMax(xs2, 0));
        rows.push({ kind: '環境音', id: `amb.${kind}`, knob: '時計', v: v2, trim: 0 });
        check(`③ 環境音 ${kind}(柱時計・時計の口)の大きさが幅の中(${QUIET_LO}〜${SE_HI}dB・${QUIET['amb.clock']})`, v2 >= QUIET_LO && v2 <= SE_HI, v2.toFixed(1));
      } else {
        rows.push({ kind: '環境音', id: `amb.${kind}`, knob: '環境音', v, trim: 0 });
        check(`③ 環境音 ${kind} の大きさが幅の中(${AMB_LO}〜${AMB_HI}dB)`, v >= AMB_LO && v <= AMB_HI, `${v.toFixed(1)}${spots ? `(5か所の最大。測った値 ${spots.map((x) => x.toFixed(1)).join('・')})` : ''}`);
      }
    }
    await page.evaluate(() => Audio_.nvAmbient('none'));
  } finally { await br.close(); server.close(); }
}
