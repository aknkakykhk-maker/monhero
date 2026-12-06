#!/usr/bin/env node
// モンサクのバトルの演出と音の一新(台帳 r1205-056)を、効果音入りの動画にする(社長に動画で見てもらってから広げる)。
//   試合: 試合の芯(ambwLoadEngine の simulate)で記録を作り、撮りたい行(ちから技・かしこさ技・ランク5の大技・とどめ → KO)を探して、
//   本物の試合の場(MsaStage・観戦と同じ1行の長さ msaStepMs・技の動きはモンサクの大会と同じ monsucMotionKind)で、その行だけを流す。
//   カットイン: 本物の MsxAxCutin(みゅあ「キラキラ声援」・きき「一撃入魂」)を、トレーニングの直前と同じ長さで出す。
//   音: 本番と同じ口(Audio_.fgPlaySeFile)が呼ばれた時刻と音量(db)をページの中で書き留め、その時刻に ffmpeg で重ねる(効果音の音量 100・BGM なし)。
//   動画の時刻とページの時計は、撮り始めに左上の白い四角を一瞬出して合わせる(モンヒロバトルの一新の道具と同じ)。
//
//   node tools/battle/monsuc-fx-renew-video.js           … 一新した版(音入り)
//   node tools/battle/monsuc-fx-renew-video.js --v2      … 出力の名前に -v2 を付ける(社長「音がしょぼい」のあとの作り直し)
//   node tools/battle/monsuc-fx-renew-video.js --before  … いまの版。合成音(Tone)は録れないので、録音のファイルの音(カットインの一部)だけ入る
//   出力: docs/progress/monsuc-battle-fx-renew-2026-12-05/video/<場面>.mp4 と all.mp4(続けた1本・冒頭に字幕)。--before は before-*.mp4
//   ゲームのコード・数字・保存データには触れない(見るだけ。localStorage も読むだけ)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/progress/monsuc-battle-fx-renew-2026-12-05/video');
const PORT = 8974;
const BEFORE = process.argv.includes('--before');
const PREFIX = BEFORE ? 'before-' : '';
const SUF = process.argv.includes('--v2') ? '-v2' : ''; // v2(社長「音がしょぼい」→ 重ねた音)は <場面>-v2.mp4・all-v2.mp4
// 撮る場面。type: row(試合の1行)/ fin(とどめ → KO → 勝ち)/ cut(助手のカットイン)。
//   a: 自分の子(種族・技)・b: 相手・want: 撮る行の技 id(fin は何でもよい)・far: 間合いが中より遠い行を選ぶ(弾の筋が出る)
const SCENES = [
  { id: '1-pow-strike', label: 'ちから技の当たり(モッチ「ガッチャー」)', type: 'row', a: ['Mocchi', ['sk-0409', 'sk-0402']], b: ['Golem', ['sk-0293', 'sk-0294']], want: 'sk-0409' },
  { id: '2-wise-thunder', label: 'かしこさ技の当たり(ライガー「超雷撃」)', type: 'row', a: ['Tiger', ['sk-0393', 'sk-0386']], b: ['Kyubi', ['sk-0005', 'sk-0003']], want: 'sk-0393', far: true },
  { id: '3-rank5-cutin', label: 'ランク5の大技(カットイン → 構え → 当たり)', type: 'row', a: ['Mocchi', ['sk-0414', 'sk-0402']], b: ['Kyubi', ['sk-0005', 'sk-0003']], want: 'sk-0414' },
  { id: '4-aid-cutin', label: '声援・一撃入魂のカットイン', type: 'cut' },
  { id: '5-finish-ko', label: 'とどめ → KO → 勝ち', type: 'fin', a: ['Tiger', ['sk-0392', 'sk-0389']], b: ['Golem', ['sk-0293', 'sk-0294']] },
];
const FONT = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'].find((f) => fs.existsSync(f));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'msfxv-'));
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const VW = 390, VH = 844;
  let ng = 0; let webm, events, markEpoch;
  try {
    const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 1, recordVideo: { dir: tmp, size: { width: VW, height: VH } } });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof MsaStage === 'function' && typeof ambwLoadEngine === 'function' && typeof MsxAxCutin === 'function' && typeof monsucMotionKind === 'function', null, { timeout: 90000 });
    await page.waitForTimeout(800);
    // 記録を作って撮る行を探す・台を作る(このページの中だけ。ゲームのファイルは変えない)
    const found = await page.evaluate(async ({ before, scenes }) => {
      window.__mhMonsucFxRenewPreview = !before; // 公開の印が切でも、一新した版を撮る
      window.__msLog = [];
      const note = (src, opts) => { window.__msLog.push({ src, db: opts && Number.isFinite(opts.db) ? opts.db : 0, at: performance.timeOrigin + performance.now() }); return Promise.resolve(null); };
      Audio_.fgPlaySeFile = note; Audio_.playSeFile = (src) => note(src);
      Object.keys(Audio_.fgSe || {}).forEach((k) => { Audio_.fgSe[k] = () => {}; }); // 合成音は録れない(鳴らさない)
      if (typeof SuccessSound !== 'undefined') { SuccessSound.isActive = () => true; SuccessSound.se = () => {}; SuccessSound.sfx = () => {}; }
      const engine = await ambwLoadEngine();
      const catalog = engine.buildCatalog({ ALL_PLAYER_MONSTERS, ASSISTANT_MASMON_TECHS: ambwTechTable() });
      const unit = (sp, name, techs, st) => ({ species: sp, name, lv: 1, stats: st, techs, mastery: Object.fromEntries(techs.map((t) => [t, 70])) });
      const NAME = { Mocchi: 'もちまる', Tiger: 'らいが', Golem: 'ごろう', Kyubi: 'こんこ' };
      window.__msScenes = {};
      const res = {};
      for (const sc of scenes) {
        if (sc.type === 'cut') continue;
        const teamA = { assistantId: 'mua', tactics: 30, members: [unit(sc.a[0], NAME[sc.a[0]] || 'あ', sc.a[1], { life: 520, pow: 620, wise: 620, hit: 520, eva: 300, tough: 460 })] };
        const teamB = { assistantId: 'kiki', tactics: 30, members: [unit(sc.b[0], NAME[sc.b[0]] || 'い', sc.b[1], { life: 480, pow: 480, wise: 420, hit: 420, eva: 280, tough: 420 })] };
        let pick = null; let near = null; // far の場面で遠い行が無ければ、近い行で撮る
        for (let k = 0; k < 1500 && !pick; k += 1) {
          const r = engine.simulate({ seed: `msfx-${sc.id}-${k}`, catalog, teamA, teamB, balance: 'A', trace: true });
          const log = r.log; const frames = ambwFramesOf(log);
          for (let i = 2; i < log.length && !pick; i += 1) {
            const e = log[i];
            if (sc.type === 'row' && e.ev === 'tech' && e.side === 'A' && e.move === sc.want && e.hit && !e.crit && !e.guarded && !(log[i + 1] && log[i + 1].ev === 'ko')) {
              if (sc.far && !((frames[i - 1] || {}).d >= 2)) { if (!near) near = { r, pos: i }; continue; }
              pick = { r, pos: i };
            }
            if (sc.type === 'fin' && e.ev === 'tech' && e.side === 'A' && e.hit && !e.crit && log[i + 1] && log[i + 1].ev === 'ko' && log[i + 1].side === 'B' && r.winner === 'A' && i + 1 >= log.length - 3) pick = { r, pos: i };
          }
        }
        if (!pick) pick = near;
        if (!pick) { res[sc.id] = null; continue; }
        window.__msScenes[sc.id] = { ...pick, teamA, teamB, catalog };
        res[sc.id] = { pos: pick.pos, rows: pick.r.log.length, name: pick.r.log[pick.pos].name };
      }
      // 台(観戦と同じ並び: 上に相手の帯・まん中に場・下に自分の帯)
      [...document.body.children].forEach((el) => { el.style.display = 'none'; });
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:1;background:linear-gradient(180deg,#221a44,#141026 40%);padding:110px 10px 0;color:#fff;font-weight:700;overflow:hidden';
      document.body.appendChild(host);
      const mark = document.createElement('div');
      mark.id = 'ms-mark'; mark.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;background:#000;z-index:2147483000';
      document.body.appendChild(mark);
      const root = ReactDOM.createRoot(host);
      const h = React.createElement;
      function Stage({ id, pos, ended }) {
        const S = window.__msScenes[id]; const { r, teamA, teamB } = S; const frames = ambwFramesOf(r.log); const st = r.log[0] || {};
        const teams = { A: teamA, B: teamB }; const maxHp = { A: st.aHp || [], B: st.bHp || [] };
        const sh = typeof useMsaShownFrame === 'function' ? useMsaShownFrame(r.log, frames, pos, teams, 1, false, monsucMotionKind) : null;
        const f = sh || frames[Math.min(pos, frames.length - 1)]; const e = r.log[pos] || {};
        const panel = (side) => (typeof AmbwPanel === 'function' ? h(AmbwPanel, { side, team: teams[side], frame: f, maxHp, moves: side === 'A' ? st.aMoves || [] : st.bMoves || [], lastMove: e.side === side && e.ev === 'tech' ? e.move : null, mine: side === 'A', catalog: S.catalog, teams }) : null);
        return h('div', { className: 'ambw-in' }, h('style', null, (typeof AMBW_CSS === 'string' ? AMBW_CSS.replace(/\.ambw\{[^}]*\}/, '') : '') + (typeof MSA_CSS === 'string' ? MSA_CSS : '')),
          panel('B'),
          h('div', { className: 'msa', style: { marginTop: 8 } }, h(MsaStage, { log: r.log, frames, pos, teams, venueImg: typeof MSC_VENUE_IMG !== 'undefined' ? MSC_VENUE_IMG.cup : null, ended, win: ended ? r.winner : null, sound: true, introTitle: '大会', motionKindOf: monsucMotionKind })),
          panel('A'));
      }
      function Cut({ aid, n }) {
        const run = { s: { aid, ax3: { c: 'aaa' }, team: [], arrN: 0 } };
        const o = { ax: { mul: aid === 'mua' ? 1.5 : 1.95, first: false } };
        return h('div', { className: 'msx', style: { position: 'absolute', inset: 0, background: 'radial-gradient(circle at 50% 40%,#3b2a5c,#120d22 75%)' } },
          h('div', { style: { position: 'absolute', left: 0, right: 0, top: 200, height: 420, overflow: 'hidden' } }, h(MsxAxCutin, { key: `${aid}-${n}`, run, o, ctx: {}, onDone: () => {} })));
      }
      window.__msShow = (sc, phase) => {
        const now = performance.timeOrigin + performance.now();
        if (sc.type === 'cut') root.render(phase ? h(Cut, { aid: phase, n: now }) : h('div'));
        else root.render(h(Stage, { id: sc.id, pos: phase.pos, ended: !!phase.ended }));
        return now;
      };
      window.__msStepMs = (id, pos) => { const S = window.__msScenes[id]; const e = S.r.log[pos] || {}; return msaStepMs(e, e.side === 'A' ? S.teamA : S.teamB, false, S.r.log, 1, monsucMotionKind); };
      return res;
    }, { before: BEFORE, scenes: SCENES });
    console.log('撮る行:', JSON.stringify(found));
    for (const sc of SCENES) if (sc.type !== 'cut' && !found[sc.id]) { ng++; console.log(`NG: ${sc.id} の行が見つからない`); }
    const live = SCENES.filter((sc) => sc.type === 'cut' || found[sc.id]);
    // 先に一度ずつ出して絵を温める
    for (const sc of live) {
      if (sc.type === 'cut') { for (const a of ['mua', 'kiki']) { await page.evaluate(([s, a2]) => window.__msShow(s, a2), [sc, a]); await page.waitForTimeout(700); } continue; }
      const p0 = found[sc.id].pos;
      await page.evaluate(([s, p]) => window.__msShow(s, { pos: p }), [sc, p0]); await page.waitForTimeout(1500);
    }
    await page.waitForTimeout(800);
    markEpoch = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => { document.getElementById('ms-mark').style.background = '#fff'; requestAnimationFrame(() => r(performance.timeOrigin + performance.now())); })));
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.getElementById('ms-mark').style.background = '#000'; });
    await page.waitForTimeout(400);
    await page.evaluate(() => { window.__msLog = []; });
    events = [];
    for (const sc of live) {
      let at, total;
      if (sc.type === 'cut') {
        await page.evaluate((s) => window.__msShow(s, null), sc); await page.waitForTimeout(400);
        at = await page.evaluate((s) => window.__msShow(s, 'mua'), sc); await page.waitForTimeout(1300);
        await page.evaluate((s) => window.__msShow(s, null), sc); await page.waitForTimeout(300);
        await page.evaluate((s) => window.__msShow(s, 'kiki'), sc); await page.waitForTimeout(1300);
        total = 2900;
      } else {
        const p0 = found[sc.id].pos;
        // 前の行で止めておく(前の行の演出が終わるまで待つ)
        await page.evaluate(([s, p]) => window.__msShow(s, { pos: p - 1 }), [sc, p0]); await page.waitForTimeout(1700);
        await page.evaluate(() => { window.__msLog = []; });
        const ms0 = await page.evaluate(([id, p]) => window.__msStepMs(id, p), [sc.id, p0]);
        at = await page.evaluate(([s, p]) => window.__msShow(s, { pos: p }), [sc, p0]);
        await page.waitForTimeout(ms0);
        total = ms0;
        if (sc.type === 'fin') {
          const ms1 = await page.evaluate(([id, p]) => window.__msStepMs(id, p), [sc.id, p0 + 1]);
          await page.evaluate(([s, p]) => window.__msShow(s, { pos: p }), [sc, p0 + 1]); await page.waitForTimeout(ms1 + 900);
          // 勝ちの判と同時に、大会で実際に鳴る勝ちのジングル(曲 monsuc_win・BGM の音量に合わせて -4 dB)
          await page.evaluate(([s, p]) => { window.__msShow(s, { pos: p, ended: true }); window.__msLog.push({ src: 'audio/bgm-monsuc-win.mp3', db: -4, at: performance.timeOrigin + performance.now() }); }, [sc, p0 + 1]);
          await page.waitForTimeout(3400);
          total += ms1 + 900 + 3400;
        }
        if (!BEFORE) {
          const n = await page.evaluate(() => document.querySelectorAll('[data-msb-hit],[data-msb-ko]').length);
          if (sc.type !== 'cut' && !n) { ng++; console.log(`NG: ${sc.id} の一新した当たり(data-msb-*)が出ていない`); }
        }
      }
      const log = await page.evaluate(() => window.__msLog.splice(0));
      events.push({ ...sc, at, total, se: log.filter((x) => x.at >= at - 50) });
    }
    if (errors.length) { ng++; console.log(`NG: 実行時エラー ${errors.slice(0, 3).join(' / ')}`); }
    webm = await page.video().path();
    await ctx.close();
  } finally { await browser.close(); server.close(); }

  const probe = execFileSync('ffprobe', ['-v', 'error', '-f', 'lavfi', '-i', `movie=${webm},crop=12:12:4:4,signalstats`,
    '-show_entries', 'frame=pts_time:frame_tags=lavfi.signalstats.YAVG', '-of', 'csv=p=0'], { encoding: 'utf8' });
  const fr = probe.trim().split('\n').map((l) => l.split(',').map(Number)).filter(([t, y]) => Number.isFinite(t) && Number.isFinite(y));
  let white = null;
  for (let i = 1; i < fr.length && !white; i++) {
    if (!(fr[i][1] > 200 && fr[i - 1][1] < 60)) continue;
    let j = i; while (j < fr.length && fr[j][1] > 200) j++;
    const len = (fr[j] ? fr[j][0] : Infinity) - fr[i][0];
    if (len >= 0.3 && len <= 0.8 && fr[j] && fr[j][1] < 60) white = fr[i];
  }
  if (!white) { console.log('NG: 時計合わせの白い四角が動画に見つからない'); process.exit(1); }
  const offset = white[0] - markEpoch / 1000;
  fs.mkdirSync(OUT, { recursive: true });
  const PRE = 0.35, POST = 0.5;
  const clips = [];
  for (const ev of events) {
    const start = ev.at / 1000 + offset - PRE;
    const dur = ev.total / 1000 + PRE + POST;
    const sounds = ev.se.map((s) => ({ file: path.join(ROOT, 'monster-hero', s.src), db: s.db || 0, t: Math.max(0, s.at / 1000 + offset - start) })).filter((s) => fs.existsSync(s.file) && s.t < dur);
    const file = path.join(OUT, `${PREFIX}${ev.id}${SUF}.mp4`);
    const inputs = ['-ss', start.toFixed(3), '-t', dur.toFixed(3), '-i', webm];
    sounds.forEach((s) => inputs.push('-i', s.file));
    const fl = [`[0:v]fps=30,drawbox=x=0:y=0:w=28:h=28:color=0x221a44:t=fill,format=yuv420p[v]`];
    const mix = sounds.map((s, i) => { const d = Math.round(s.t * 1000); fl.push(`[${i + 1}:a]aresample=44100,aformat=channel_layouts=stereo,volume=${s.db}dB,adelay=${d}|${d}[a${i}]`); return `[a${i}]`; });
    fl.push(`anullsrc=r=44100:cl=stereo,atrim=0:${dur.toFixed(3)}[sil]`);
    fl.push(`[sil]${mix.join('')}amix=inputs=${mix.length + 1}:duration=first:normalize=0,alimiter=limit=0.97[a]`);
    ff([...inputs, '-filter_complex', fl.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-profile:v', 'high',
      '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-t', dur.toFixed(3), file]);
    clips.push({ ...ev, file });
    console.log(`場面: ${path.relative(ROOT, file)} ${dur.toFixed(2)}s 音 ${sounds.map((s) => `${path.basename(s.file, '.mp3').replace(/^se-(bt|ms)-/, '')}@${s.t.toFixed(2)}`).join(' ') || 'なし'} ${(fs.statSync(file).size / 1024).toFixed(0)}KB`);
  }
  // 続けた1本: 場面ごとに字幕(1.1秒)→ その場面を2回
  const parts = [];
  clips.forEach((c, i) => {
    const title = path.join(tmp, `t${i}.mp4`); const txt = path.join(tmp, `t${i}.txt`);
    fs.writeFileSync(txt, `${i + 1}. ${c.label}${BEFORE ? '\n(いま)' : ''}`);
    ff(['-f', 'lavfi', '-i', `color=c=0x141026:s=${VW}x${VH}:r=30:d=1.1`, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '1.1',
      '-vf', `drawtext=fontfile=${FONT}:textfile=${txt}:fontcolor=white:fontsize=19:line_spacing=10:x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '128k', title]);
    parts.push(title, c.file, c.file);
  });
  const all = path.join(OUT, `${PREFIX}all${SUF}.mp4`);
  const cin = []; parts.forEach((p) => cin.push('-i', p));
  const cf = parts.map((_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${parts.length}:v=1:a=1[v][a]`;
  ff([...cin, '-filter_complex', cf, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', all]);
  console.log(`続けた1本: ${path.relative(ROOT, all)} ${(fs.statSync(all).size / 1024).toFixed(0)}KB`);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(ng ? `NG ${ng} 件` : 'OK');
  process.exit(ng ? 1 : 0);
})();
