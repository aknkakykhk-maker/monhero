#!/usr/bin/env node
// モンヒロバトルの技の演出の一新(台帳 r1205-056)を、効果音入りの動画にする(社長に動画で見てもらってから広げる)。
//   敵の丸枠(data-attack-target)と味方の枠3つ(data-slot-index)を並べた台の上で、本物の部品
//   (ThemedAttackMotion・AttackTargetFx・SpecialMoveFx・BattleFxRenewLayer)を、本番と同じ順と待ち時間で動かし、Playwright の recordVideo で撮る。
//   音は、本番と同じ battleFxRenewPlaySe が Audio_.playSeFile を呼んだ時刻をページの中で書き留め、その時刻に ffmpeg で重ねる
//   (効果音の音量 100 = 素材そのままの大きさ・BGM なし)。動画の時刻とページの時計は、撮り始めに左上の白い四角を一瞬出して合わせる。
//
//   node tools/battle/battle-fx-renew-video.js           … 一新した版(音入り)
//   node tools/battle/battle-fx-renew-video.js --before  … いまの版(新しい絵を出さない)。いまの音は Tone の合成音で録れないので音なし
//   出力: docs/progress/battle-fx-renew-2026-12-05/video/<技>.mp4(技ごと)と all.mp4(続けた1本・冒頭に技名の字幕)。--before は before-<技>.mp4・before-all.mp4
//   ゲームのコード・数字・保存データには触れない(見るだけ)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/progress/battle-fx-renew-2026-12-05/video');
const PORT = 8973;
const BEFORE = process.argv.includes('--before');
const PREFIX = BEFORE ? 'before-' : '';
// 撮る技: id(ファイル名)・字幕・攻撃する子・技の名前・型(themed: 種族の動き・技ごとの動き / zan: ザンの連撃 / unique: 溜め → 本番)・
//   尺(ms。本番の battleWait と同じ。null は本番と同じ themedAttackMotionMs で決める)
const SHOTS = [
  { id: '1-ham-punch', label: 'ハム「ワンツー」(打撃)', mon: 'Ham', skill: 'ワンツー', type: 'themed', ms: 580 },
  { id: '2-mitarashi-fire', label: 'ミタラシの炎', mon: 'Mitarashi', skill: 'もんた', type: 'themed', ms: 560 },
  { id: '3-zan-slash', label: 'ザンの連撃(斬撃)', mon: 'Zan', skill: 'シングルショット', type: 'zan', ms: 320 },
  { id: '4-pixie-kiss', label: 'ピクシー「なげキッス」(魔法)', mon: 'Pixie', skill: 'なげキッス', type: 'themed', ms: null },
  { id: '5-liger-thunder', label: 'ライガーの必殺技「雷撃」', mon: 'Tiger', skill: '雷撃', type: 'unique', ms: null },
];
const FONT = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'].find((f) => fs.existsSync(f));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });

(async () => {
  let chromium, devices;
  try { ({ chromium, devices } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'btfxv-'));
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const dev = devices['iPhone 13'];
  const VW = dev.viewport.width, VH = dev.viewport.height;
  let ng = 0;
  let webm, events, markEpoch;
  try {
    const ctx = await browser.newContext({ ...dev, recordVideo: { dir: tmp, size: { width: VW, height: VH } } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof BattleFxRenewLayer === 'function' && typeof ThemedAttackMotion === 'function' && typeof Audio_ === 'object' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 90000 });
    // 台を作る(このページの中だけ。ゲームのファイルは変えない)。効果音を鳴らした時刻を書き留める口も差し込む
    await page.evaluate((before) => {
      window.__btBefore = before;
      window.__mhBattleFxRenewPreview = true; // 公開の印が切でも、一新した版を撮る
      window.__btLog = [];
      Audio_.playSeFile = (src) => { window.__btLog.push({ src, at: performance.timeOrigin + performance.now() }); return Promise.resolve(null); };
      // ゲームの画面は隠し、台は一番下に置く(必殺技の帯・技の絵は body へ重ねる部品なので、台より上に出るように)
      [...document.body.children].forEach((el) => { el.style.display = 'none'; });
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:1;background:radial-gradient(circle at 50% 28%,#1f2a4d,#0a0d1c 72%);overflow:hidden';
      document.body.appendChild(host);
      const mark = document.createElement('div');
      mark.id = 'bt-mark'; mark.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;background:#000;z-index:70000';
      document.body.appendChild(mark);
      window.__btRoot = ReactDOM.createRoot(host);
      const W = window.innerWidth, H = window.innerHeight;
      const E = { x: W / 2, y: H * 0.3, d: Math.min(W * 0.5, 200) };
      const slotW = Math.min(104, W * 0.27), slotY = H * 0.74;
      const slotX = [W / 2 - slotW - 12, W / 2, W / 2 + slotW + 12];
      const h = React.createElement;
      window.__btStage = (shot, phase) => {
        const mons = ['Golem', shot.mon, 'Suezo'];
        const attacker = 1;
        let anim = null;
        if (phase) {
          if (shot.type === 'zan') anim = { slotIndex: attacker, zanCombo: true, twinBlade: false, sakura: false };
          else if (shot.type === 'unique') anim = phase === 'charge' ? { slotIndex: attacker, charge: true } : { slotIndex: attacker, charge: false, motion: 'default', twinBlade: false, sakura: false, skillName: shot.skill };
          else anim = { slotIndex: attacker, motion: 'default', twinBlade: false, sakura: false, skillName: shot.skill };
        }
        const slotSkill = phase ? { slotIndex: attacker, name: shot.skill, type: shot.type === 'unique' ? 'unique' : 'normal', ownerId: shot.mon } : null;
        const aim = attackAimVars(Math.round(E.x - slotX[attacker]), Math.round(E.y - slotY));
        const slot = (id, i) => {
          const m = ALL_PLAYER_MONSTERS[id];
          const img = h('img', { src: m.imgUrl, alt: '', draggable: false, style: { width: 64, height: 64, objectFit: 'contain', display: 'block' } });
          const moving = anim && anim.slotIndex === i;
          const themed = moving ? themedAttackKindOf(anim, id) : null;
          const inner = !moving ? h('span', { style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' } }, img)
            : h('span', { style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, animation: themed ? undefined : attackMotionAnimation(anim), ...aim } },
              themed ? h(ThemedAttackMotion, { kind: themed, lunge: anim.charge === false, image: img }) : img);
          return h('div', { key: i, 'data-slot-index': i, style: { position: 'absolute', left: slotX[i] - slotW / 2, top: slotY - slotW * 0.6, width: slotW, height: slotW * 1.2, borderRadius: 12,
            border: '2px solid rgba(251,191,36,.7)', background: 'rgba(15,23,42,.85)', zIndex: moving ? 50 : 1 } },
            h('div', { 'data-tactics-attack-image': true, style: { position: 'absolute', left: 0, right: 0, top: 6, height: 84 } }, inner),
            h('div', { style: { position: 'absolute', left: 0, right: 0, bottom: 6, textAlign: 'center', color: '#fde68a', font: '900 11px system-ui' } }, m.name));
        };
        return h(React.Fragment, null,
          h('div', { 'data-attack-target': true, style: { position: 'absolute', left: E.x - E.d / 2, top: E.y - E.d / 2, width: E.d, height: E.d, borderRadius: '50%', border: '4px solid #f87171',
            background: `rgba(0,0,0,.35) url('${ENEMY_DATA.Naga.imgUrl}') center/78% no-repeat` } },
            anim ? h(AttackTargetFx, { anim, attackerId: shot.mon }) : null),
          mons.map(slot),
          anim ? h(BattleFxRenewLayer, { anim, attackerId: shot.mon, skillName: shot.skill, speed: 1, off: !!window.__btBefore }) : null,
          anim && slotSkill.type === 'unique' ? h(SpecialMoveFx, { slotSkill, attackAnim: anim, mon: ALL_PLAYER_MONSTERS[shot.mon], ownerId: shot.mon }) : null);
      };
      // 本番(60-app)と同じ順で音を鳴らす
      window.__btPlay = (shot, phase) => {
        window.__btRoot.render(window.__btStage(shot, phase));
        const anim = shot.type === 'zan' ? { zanCombo: true, sakura: false } : shot.type === 'unique'
          ? (phase === 'charge' ? { charge: true } : { charge: false, motion: 'default', skillName: shot.skill }) : { motion: 'default', skillName: shot.skill };
        if (!window.__btBefore) battleFxRenewPlaySe(battleFxRenewKindOf(anim, shot.mon, shot.skill), (v) => v);
        return performance.timeOrigin + performance.now();
      };
    }, BEFORE);
    for (const shot of SHOTS) {
      if (shot.ms == null) shot.ms = await page.evaluate((s) => themedAttackMotionMs(s.mon, 'default', s.skill, s.type === 'unique') || 600, shot);
    }
    console.log(`尺: ${SHOTS.map((s) => `${s.id}=${s.ms}ms`).join(' ')}`);
    await page.evaluate((shot) => window.__btRoot.render(window.__btStage(shot, null)), SHOTS[0]);
    await page.waitForTimeout(1500); // 絵を読み終えるまで
    // 先に一度ずつ動かして絵を温める(撮る本番で最初の1枚が遅れないように)
    for (const shot of SHOTS) {
      for (const ph of shot.type === 'unique' ? ['charge', 'release'] : ['go']) { await page.evaluate(([s, p]) => window.__btRoot.render(window.__btStage(s, p)), [shot, ph]); await page.waitForTimeout(150); }
      await page.evaluate((s) => window.__btRoot.render(window.__btStage(s, null)), shot);
    }
    await page.waitForTimeout(1200);
    // 時計合わせ: 左上の四角を白にする(その時刻を書き留める)→ 少しして黒へ戻す
    markEpoch = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => {
      document.getElementById('bt-mark').style.background = '#fff';
      requestAnimationFrame(() => r(performance.timeOrigin + performance.now()));
    })));
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.getElementById('bt-mark').style.background = '#000'; });
    await page.waitForTimeout(400);
    await page.evaluate(() => { window.__btLog = []; });
    events = [];
    for (const shot of SHOTS) {
      await page.evaluate((s) => window.__btRoot.render(window.__btStage(s, null)), shot);
      await page.waitForTimeout(500);
      let at, total;
      if (shot.type === 'unique') {
        at = await page.evaluate((s) => window.__btPlay(s, 'charge'), shot);
        await page.waitForTimeout(650);
        await page.evaluate((s) => window.__btPlay(s, 'release'), shot);
        await page.waitForTimeout(shot.ms);
        total = 650 + shot.ms;
      } else {
        at = await page.evaluate((s) => window.__btPlay(s, 'go'), shot);
        await page.waitForTimeout(shot.ms);
        total = shot.ms;
      }
      const n = await page.evaluate(() => document.querySelectorAll('[data-btfx]').length);
      if (!n && !BEFORE) { ng++; console.log(`NG: ${shot.id} の絵(data-btfx)が出ていない`); }
      await page.evaluate((s) => window.__btRoot.render(window.__btStage(s, null)), shot);
      await page.waitForTimeout(800);
      const log = await page.evaluate(() => window.__btLog.splice(0));
      events.push({ ...shot, at, total, se: log });
    }
    if (errors.length) { ng++; console.log(`NG: 実行時エラー ${errors.slice(0, 3).join(' / ')}`); }
    webm = await page.video().path();
    await ctx.close();
  } finally { await browser.close(); server.close(); }

  // 動画の中で四角が白くなった時刻を探す(白が 0.3〜0.8 秒続いて黒へ戻る所)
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
  const offset = white[0] - markEpoch / 1000; // 動画の秒 = ページの時刻(秒) + offset
  console.log(`時計合わせ: 白い四角 ${white[0].toFixed(3)}s`);

  fs.mkdirSync(OUT, { recursive: true });
  const PRE = 0.35, POST = 0.6;
  const clips = [];
  for (const ev of events) {
    const start = ev.at / 1000 + offset - PRE;
    const dur = ev.total / 1000 + PRE + POST;
    const sounds = ev.se.map((s) => ({ file: path.join(ROOT, 'monster-hero', s.src), t: Math.max(0, s.at / 1000 + offset - start) }));
    const file = path.join(OUT, `${PREFIX}${ev.id}.mp4`);
    const inputs = ['-ss', start.toFixed(3), '-t', dur.toFixed(3), '-i', webm];
    sounds.forEach((s) => inputs.push('-i', s.file));
    // 左上の時計合わせの四角は塗りつぶす
    const fl = [`[0:v]fps=30,drawbox=x=0:y=0:w=28:h=28:color=0x0a0d1c:t=fill,format=yuv420p[v]`];
    const mix = sounds.map((s, i) => { const d = Math.round(s.t * 1000); fl.push(`[${i + 1}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${d}|${d}[a${i}]`); return `[a${i}]`; });
    fl.push(`anullsrc=r=44100:cl=stereo,atrim=0:${dur.toFixed(3)}[sil]`);
    fl.push(`[sil]${mix.join('')}amix=inputs=${mix.length + 1}:duration=first:normalize=0,alimiter=limit=0.97[a]`);
    ff([...inputs, '-filter_complex', fl.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-profile:v', 'high',
      '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-t', dur.toFixed(3), file]);
    clips.push({ ...ev, file, dur });
    console.log(`技: ${path.relative(ROOT, file)} ${dur.toFixed(2)}s 音 ${sounds.map((s) => `${path.basename(s.file, '.mp3').replace('se-bt-', '')}@${s.t.toFixed(2)}`).join(' ')} ${(fs.statSync(file).size / 1024).toFixed(0)}KB`);
  }
  // 続けた1本: 技ごとに、技名の字幕(1.1秒)→ その技を2回続けて
  const parts = [];
  clips.forEach((c, i) => {
    const title = path.join(tmp, `t${i}.mp4`);
    const txt = path.join(tmp, `t${i}.txt`);
    fs.writeFileSync(txt, `${i + 1}. ${c.label}${BEFORE ? '(いま・音なし)' : ''}`);
    ff(['-f', 'lavfi', '-i', `color=c=0x0a0d1c:s=${VW}x${VH}:r=30:d=1.1`, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '1.1',
      '-vf', `drawtext=fontfile=${FONT}:textfile=${txt}:fontcolor=white:fontsize=24:x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '24', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '128k', title]);
    parts.push(title, c.file, c.file);
  });
  const all = path.join(OUT, `${PREFIX}all.mp4`);
  const cin = []; parts.forEach((p) => cin.push('-i', p));
  const cf = parts.map((_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${parts.length}:v=1:a=1[v][a]`;
  ff([...cin, '-filter_complex', cf, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', all]);
  console.log(`続けた1本: ${path.relative(ROOT, all)} ${(fs.statSync(all).size / 1024).toFixed(0)}KB`);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(ng ? `NG ${ng} 件` : 'OK');
  process.exit(ng ? 1 : 0);
})();
