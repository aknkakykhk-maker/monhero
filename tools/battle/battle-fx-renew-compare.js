#!/usr/bin/env node
// モンヒロバトルの演出の一新(台帳 r1205-056・公開の印 BATTLE_FX_RENEW_PUBLIC_RELEASE)を、印を入れる前と後で撮り比べる(r1207-014)。
//   前 = いまの本番(印は切) / 後 = 印を入れたときの見え方(window.__mhBattleFxRenewPreview = true。ゲームのファイルは変えない)
//   音は前も後も本物: ページの Web Audio をそのまま録る(lib/audio-tap.js)。Tone は cdnjs の代わりに npm の同じ版(ハッシュ一致)を渡す
//
//   node tools/battle/battle-fx-renew-compare.js            … stage と live の両方
//   node tools/battle/battle-fx-renew-compare.js stage      … 台の上で本物の部品を動かす(技・必殺技・敵の技・撃破・負け・操作音)
//   node tools/battle/battle-fx-renew-compare.js live       … 本物のタクティクスプロの戦いをオートで撮る(乱数を固定して前と後をそろえる)
//   出力: docs/progress/battle-fx-renew-2026-12-07/
//     video/<場面>-before.mp4・<場面>-after.mp4・<場面>-compare.mp4(前 → 後を続けた1本・字幕つき)
//     still/<場面>.jpg(前と後を左右に並べた止め絵)
//   ゲームのコード・数字・保存データには触れない(見るだけ。保存値は撮るブラウザの中だけ)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const { audioTapInit, syncTaps } = require('./lib/audio-tap');

const ROOT = path.resolve(__dirname, '..', '..');
// --tag v2 … OUT/v2/ へ出す(前の撮り比べを上書きしない) / --only 21,22 … 台の場面を id の頭で絞る
const optVal = (k) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : null; };
const TAG = optVal('--tag');
const ONLY = (optVal('--only') || '').split(',').filter(Boolean);
// --all … 全部の技へ広げた分(公開の印 BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE)を撮る。前 = いまの本番 / 後 = window.__mhBattleFxRenewAllPreview も入れる。
//          台の場面は属性ごとの代表の技(ALL_STAGE)にする
const ALL = process.argv.includes('--all');
const OUT = path.join(ROOT, 'docs/progress/battle-fx-renew-2026-12-07', TAG || '');
const VOUT = path.join(OUT, 'video'), SOUT = path.join(OUT, 'still');
const PORT = 8974;
const argv = process.argv.slice(2);
const PARTS = argv.filter((a, i) => !a.startsWith('--') && !['--tag', '--only'].includes(argv[i - 1]));
const DO_STAGE = !PARTS.length || PARTS.includes('stage');
const DO_LIVE = !PARTS.length || PARTS.includes('live');
const VW = 390, VH = 844;
const FONT = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'].find((f) => fs.existsSync(f));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
const ENC = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart'];

// ---- Tone(cdnjs に出られないので npm の同じ版を使う。ゲームが確かめるハッシュと一致したときだけ渡す) ----
const TONE_SRI = 'c6Uo4N9c3SOEigMVzP6IshUG1wQ5uMp3xeoQFiHWAQ86joWdgyajkvopySyKy/Z6';
function toneJs(tmp) {
  const dir = path.join(tmp, 'tone');
  fs.mkdirSync(dir, { recursive: true });
  execFileSync('npm', ['pack', 'tone@14.8.49', '--silent'], { cwd: dir, stdio: ['ignore', 'ignore', 'inherit'] });
  execFileSync('tar', ['xzf', 'tone-14.8.49.tgz'], { cwd: dir });
  const body = fs.readFileSync(path.join(dir, 'package/build/Tone.js'));
  const sri = require('crypto').createHash('sha384').update(body).digest('base64');
  if (sri !== TONE_SRI) throw new Error('Tone.js のハッシュがゲームの決めと違う');
  return body;
}

const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

// 録った動画(webm)の中で、左上の四角が白くなった時刻(秒)を探す(白が 0.3〜0.8 秒続いて黒へ戻る所)
function findMark(webm, x = 4, y = 4) {
  const probe = execFileSync('ffprobe', ['-v', 'error', '-f', 'lavfi', '-i', `movie=${webm},crop=12:12:${x}:${y},signalstats`,
    '-show_entries', 'frame=pts_time:frame_tags=lavfi.signalstats.YAVG', '-of', 'csv=p=0'], { encoding: 'utf8', maxBuffer: 64 << 20 });
  const fr = probe.trim().split('\n').map((l) => l.split(',').map(Number)).filter(([t, v]) => Number.isFinite(t) && Number.isFinite(v));
  for (let i = 1; i < fr.length; i++) {
    if (!(fr[i][1] > 200 && fr[i - 1][1] < 60)) continue;
    let j = i; while (j < fr.length && fr[j][1] > 200) j++;
    const len = (fr[j] ? fr[j][0] : Infinity) - fr[i][0];
    if (len >= 0.3 && len <= 0.8 && fr[j] && fr[j][1] < 60) return fr[i][0];
  }
  return null;
}

// 1つの場面を切り出す: 動画の [start, start+dur] と、録った音(各 AudioContext)の同じ所を重ねる
function cutClip({ webm, offset, taps, startPage, dur, file, hideMark = true }) {
  const start = startPage / 1000 + offset; // 動画の秒
  const inputs = ['-ss', Math.max(0, start).toFixed(3), '-t', dur.toFixed(3), '-i', webm];
  const fl = [`[0:v]fps=30,${hideMark ? 'drawbox=x=0:y=0:w=28:h=28:color=0x0a0d1c:t=fill,' : ''}scale=${VW}:${VH},setsar=1,format=yuv420p[v]`];
  const mix = [];
  taps.forEach((t, i) => {
    const s = (startPage - t.at0) / 1000; // 録音の秒
    if (s + dur <= 0) return;
    const pad = s < 0 ? Math.round(-s * 1000) : 0;
    inputs.push('-ss', Math.max(0, s).toFixed(3), '-t', dur.toFixed(3), '-i', t.wav);
    const k = inputs.filter((x) => x === '-i').length - 1;
    fl.push(`[${k}:a]aresample=44100,aformat=channel_layouts=stereo${pad ? `,adelay=${pad}|${pad}` : ''}[a${i}]`);
    mix.push(`[a${i}]`);
  });
  fl.push(`anullsrc=r=44100:cl=stereo,atrim=0:${dur.toFixed(3)}[sil]`);
  fl.push(`[sil]${mix.join('')}amix=inputs=${mix.length + 1}:duration=first:normalize=0,alimiter=limit=0.97[a]`);
  ff([...inputs, '-filter_complex', fl.join(';'), '-map', '[v]', '-map', '[a]', ...ENC, '-t', dur.toFixed(3), file]);
}

// 字幕の板(1.2 秒)
function titleCard(text, file, tmp) {
  const txt = path.join(tmp, `${path.basename(file)}.txt`);
  fs.writeFileSync(txt, text);
  ff(['-f', 'lavfi', '-i', `color=c=0x0a0d1c:s=${VW}x${VH}:r=30:d=1.2`, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '1.2',
    '-vf', `drawtext=fontfile=${FONT}:textfile=${txt}:fontcolor=white:fontsize=22:line_spacing=10:x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p`, ...ENC, file]);
}
function concat(files, out) {
  const cin = []; files.forEach((p) => cin.push('-i', p));
  const cf = files.map((_, i) => `[${i}:v]setsar=1[v${i}];`).join('') + files.map((_, i) => `[v${i}][${i}:a]`).join('') + `concat=n=${files.length}:v=1:a=1[v][a]`;
  ff([...cin, '-filter_complex', cf, '-map', '[v]', '-map', '[a]', ...ENC, out]);
}
// 前と後の動画から同じ時刻のコマを取り、上の段に前・下の段に後を並べる(時刻ごとに左から右へ)。字は textfile で入れる(「:」で崩れない)
function stillStrip(before, after, secs, label, file, tmp) {
  const W = Math.round(VW / 2), H = Math.round(VH / 2);
  const tf = (t) => { const f = path.join(tmp, `st-${Math.random().toString(36).slice(2)}.txt`); fs.writeFileSync(f, t); return f; };
  const inputs = [], fl = [];
  let n = 0;
  const row = (src, tag) => {
    const labs = [];
    secs.forEach((sec, i) => {
      inputs.push('-ss', Math.max(0, sec).toFixed(3), '-i', src);
      fl.push(`[${n}:v]scale=${W}:${H},drawtext=fontfile=${FONT}:textfile=${tf(`${sec.toFixed(2)}秒`)}:fontcolor=white:fontsize=14:box=1:boxcolor=0x000000@0.55:x=6:y=h-24[${tag}${i}]`);
      labs.push(`[${tag}${i}]`); n++;
    });
    fl.push(`${labs.join('')}hstack=inputs=${secs.length},pad=iw+120:ih:120:0:color=0x0a0d1c,drawtext=fontfile=${FONT}:textfile=${tf(tag === 'b' ? '前\n(いま)' : '後\n(印を\n入れた\nとき)')}:fontcolor=${tag === 'b' ? 'white' : '0xfde68a'}:fontsize=20:line_spacing=6:x=12:y=(h-text_h)/2[${tag}row]`);
  };
  row(before, 'b'); row(after, 'a');
  fl.push(`[brow][arow]vstack=inputs=2,pad=iw:ih+48:0:48:color=0x0a0d1c,drawtext=fontfile=${FONT}:textfile=${tf(label)}:fontcolor=0xfde68a:fontsize=22:x=12:y=12[out]`);
  ff([...inputs, '-filter_complex', fl.join(';'), '-map', '[out]', '-frames:v', '1', '-q:v', '3', file]);
}

async function launch(playwright, tmp, tone, after, extraInit) {
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, isMobile: true, hasTouch: true,
    recordVideo: { dir: tmp, size: { width: VW, height: VH } } });
  await ctx.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await ctx.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: tone, headers: { 'access-control-allow-origin': '*' } }));
  await ctx.addInitScript(audioTapInit);
  await ctx.addInitScript((on) => { if (on) window.__mhBattleFxRenewPreview = true; }, after);
  if (ALL) await ctx.addInitScript((on) => { if (on) window.__mhBattleFxRenewAllPreview = true; }, after);
  if (extraInit) await ctx.addInitScript(extraInit.fn, extraInit.arg);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  return { browser, ctx, page, errors };
}
// 時計合わせの白い四角を一瞬出す(ページの時刻を返す)
async function flashMark(page) {
  await page.evaluate(() => { if (!document.getElementById('cmp-mark')) { const m = document.createElement('div'); m.id = 'cmp-mark'; m.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;background:#000;z-index:2147483647;pointer-events:none'; document.body.appendChild(m); } });
  await page.waitForTimeout(300);
  const at = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => {
    document.getElementById('cmp-mark').style.background = '#fff';
    requestAnimationFrame(() => r(performance.timeOrigin + performance.now()));
  })));
  await page.waitForTimeout(500);
  await page.evaluate(() => { document.getElementById('cmp-mark').style.background = '#000'; });
  await page.waitForTimeout(300);
  return at;
}

// ================= stage: 台の上で本物の部品を動かす =================
// 場面: id・字幕・型・中身
const STAGE = [
  { id: '01-ham-punch', label: '通常の技: ハム「ワンツー」(打撃)', type: 'themed', mon: 'Ham', skill: 'ワンツー', ms: 580 },
  { id: '02-mitarashi-fire', label: '通常の技: ミタラシの炎', type: 'themed', mon: 'Mitarashi', skill: 'もんた', ms: 560 },
  { id: '03-zan-slash', label: '通常の技: ザンの連撃(斬撃)', type: 'zan', mon: 'Zan', skill: 'シングルショット', ms: 320 },
  { id: '04-pixie-kiss', label: '通常の技: ピクシー「なげキッス」(魔法)', type: 'themed', mon: 'Pixie', skill: 'なげキッス', ms: null },
  { id: '05-liger-special', label: '必殺技: ライガー「雷撃」(溜め → 放つ → 当たる)', type: 'unique', mon: 'Tiger', skill: '雷撃', ms: null },
  { id: '06-enemy-inari-paw', label: '敵の技: イナリの通常攻撃(前は肉球の絵文字)', type: 'enemy', motion: 'inari', enemy: 'Inari', eskill: 'normal' },
  { id: '07-enemy-dokudoku-kiss', label: '敵の技: ドクドクの投げキッス(前はキスの絵文字)', type: 'enemy', motion: 'dokudoku', enemy: 'Dokudoku', eskill: 'sweep' },
  { id: '08-enemy-metalner-special', label: '敵の技: メタルナーの必殺技(前は爆発の絵文字)', type: 'enemy', motion: 'metalner', enemy: 'Metalner', eskill: 'special' },
  { id: '09-enemy-koinobori-special', label: '敵の技: コイノボリの必殺技(前は波の絵文字)', type: 'enemy', motion: 'koinobori', enemy: 'Koinobori', eskill: 'special' },
  { id: '10-enemy-lamia-special', label: '敵の技: ラミアの必殺技(前は炎の絵文字)', type: 'enemy', motion: 'lamia', enemy: 'Lamia', eskill: 'special' },
  { id: '11-win-ko', label: '勝ち: 敵を倒した瞬間 → VICTORY! とジングル', type: 'ko' },
  { id: '12-lose', label: '負け・リタイア: 結果の画面に入るときの音', type: 'lose' },
  { id: '13-ui-sounds', label: '操作音: カードを選ぶ → カードを出す → ガード', type: 'ui' },
  // 敵の丸枠の共通の演出(71 の BattleScreen の中にある。部品に分かれていないので、同じ組み(字の大きさ・動き・絵文字の所)を台へ写して出す。
  //   絵文字の所は本番と同じく battleFxRenewOn() で BattleFxRenewSpark / Glyph / Mark に替わる)
  { id: '21-common-special-charge', label: '敵の必殺技(撃つとき)の光の輪(前は炎と雷の絵文字)', type: 'common', block: 'special', ms: 1500 },
  { id: '22-common-special-warn', label: '敵の必殺技の予告(前は回る雷の絵文字)', type: 'common', block: 'warnSpecial', ms: 1500 },
  { id: '23-common-normal-warn', label: '敵の通常攻撃の予告(前は雷とびっくりの絵文字)', type: 'common', block: 'warnNormal', ms: 1500 },
  { id: '24-common-normal-hit', label: '敵の通常攻撃(前はびっくりの絵文字)', type: 'common', block: 'normal', ms: 900 },
  { id: '25-common-move', label: '敵の移動(前は風と走る人の絵文字)', type: 'common', block: 'move', ms: 900 },
  { id: '26-common-charge', label: '敵がためている(前はきらきらの絵文字)', type: 'common', block: 'charge', ms: 1500 },
  { id: '27-common-moo', label: 'ムー(カードバトルのラスボス)の攻撃(前は雷の絵文字)', type: 'common', block: 'moo', ms: 1300 },
];

// --all のときの場面: 属性ごとの代表の技(通常の技10・必殺技2)
const ALL_STAGE = [
  { id: 'a01-strike', label: '打撃: ゴーレム「大パンチ」', type: 'themed', mon: 'Golem', skill: '大パンチ', ms: null },
  { id: 'a02-fire', label: '炎: ミタラシ「火の粉吹雪」', type: 'themed', mon: 'Mitarashi', skill: '火の粉吹雪', ms: null },
  { id: 'a03-bolt', label: '雷: ピクシー「サンダー」', type: 'themed', mon: 'Pixie', skill: 'サンダー', ms: null },
  { id: 'a04-magic', label: '魔法: ミーア「メロディレイ」', type: 'themed', mon: 'Mia', skill: 'メロディレイ', ms: null },
  { id: 'a05-slash', label: '斬撃: ドリーミィ「パステルソード」', type: 'themed', mon: 'Dreamy', skill: 'パステルソード', ms: null },
  { id: 'a06-dark', label: '闇: ライガー「影撃」', type: 'themed', mon: 'Tiger', skill: '影撃', ms: null },
  { id: 'a07-ice', label: '氷: スネグーラチカ「アイスブレード」', type: 'themed', mon: 'Snegurochka', skill: 'アイスブレード', ms: null },
  { id: 'a08-water', label: '水: ウンディーネ「アクアウェイブ」', type: 'themed', mon: 'Undine', skill: 'アクアウェイブ', ms: null },
  { id: 'a09-plant', label: '草: オボロ「根っこ」', type: 'themed', mon: 'Oboro', skill: '根っこ', ms: null },
  { id: 'a10-holy', label: '光: ピクシー「レイ」', type: 'themed', mon: 'Pixie', skill: 'レイ', ms: null },
  { id: 'a11-special-ice', label: '必殺技(氷): スネグーラチカ「アイスコフィン」(溜め → 放つ)', type: 'unique', mon: 'Snegurochka', skill: 'アイスコフィン', ms: null },
  { id: 'a12-special-dark', label: '必殺技(闇): パンドラ「アビスサンダー」(溜め → 放つ)', type: 'unique', mon: 'Pandora', skill: 'アビスサンダー', ms: null },
];
const STAGE_RUN = () => ALL ? (ONLY.length ? ALL_STAGE.filter((sc) => ONLY.some((o) => sc.id.startsWith(o))) : ALL_STAGE) : (ONLY.length ? STAGE.filter((sc) => ONLY.some((o) => sc.id.startsWith(o))) : STAGE.filter((sc) => sc.type !== 'common' || TAG));
async function runStage(playwright, tmp, tone, after) {
  const STAGE = STAGE_RUN();
  const { browser, ctx, page, errors } = await launch(playwright, tmp, tone, after, {
    fn: () => { try { localStorage.setItem('mh_se_volume', '100'); localStorage.setItem('mh_bgm_volume', '60'); } catch (e) {} }, arg: null });
  let webm, events, markAt, taps;
  try {
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof BattleFxRenewLayer === 'function' && typeof ThemedAttackMotion === 'function' && typeof TacticsEnemyStageFx === 'function'
      && typeof EnemyDefeatFx === 'function' && typeof Audio_ === 'object' && typeof ALL_PLAYER_MONSTERS === 'object', null, { timeout: 90000 });
    await page.evaluate(async () => { await Audio_.setEnabled(true); });
    await page.waitForFunction(() => typeof Tone === 'object' || (window.Tone && window.Tone.Player), null, { timeout: 30000 }).catch(() => {});
    await page.evaluate(() => {
      [...document.body.children].forEach((el) => { el.style.display = 'none'; });
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:1;background:radial-gradient(circle at 50% 28%,#1f2a4d,#0a0d1c 72%);overflow:hidden';
      document.body.appendChild(host);
      window.__cmpRoot = ReactDOM.createRoot(host);
      const W = window.innerWidth, H = window.innerHeight;
      const E = { x: W / 2, y: H * 0.3, d: Math.min(W * 0.5, 200) };
      const slotW = Math.min(104, W * 0.27), slotY = H * 0.74;
      const slotX = [W / 2 - slotW - 12, W / 2, W / 2 + slotW + 12];
      const h = React.createElement;
      const caption = (t) => t ? h('div', { style: { position: 'absolute', left: 16, right: 16, top: H * 0.5, textAlign: 'center', color: '#fde68a', font: '900 20px system-ui', textShadow: '0 2px 6px #000' } }, t) : null;
      // sc … 場面 / phase … null(止まっている)・'go'・'charge'・'release'・'hit' / extra … 字幕など
      window.__cmpStage = (sc, phase, extra = {}) => {
        const isPlayer = ['themed', 'zan', 'unique'].includes(sc.type);
        const mon = isPlayer ? sc.mon : 'Ham';
        const mons = ['Golem', mon, 'Suezo'];
        let anim = null;
        if (isPlayer && phase) {
          if (sc.type === 'zan') anim = { slotIndex: 1, zanCombo: true, twinBlade: false, sakura: false };
          else if (sc.type === 'unique') anim = phase === 'charge' ? { slotIndex: 1, charge: true } : { slotIndex: 1, charge: false, motion: 'default', twinBlade: false, sakura: false, skillName: sc.skill };
          else anim = { slotIndex: 1, motion: 'default', twinBlade: false, sakura: false, skillName: sc.skill };
        }
        const slotSkill = anim ? { slotIndex: 1, name: sc.skill, type: sc.type === 'unique' ? 'unique' : 'normal', ownerId: sc.mon } : null;
        const aim = attackAimVars(Math.round(E.x - slotX[1]), Math.round(E.y - slotY));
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
        const enemyImg = sc.type === 'enemy' ? ((typeof TACTICS_ENEMY_DATA === 'object' && TACTICS_ENEMY_DATA[sc.enemy]) || ENEMY_DATA[sc.enemy] || {}).imgUrl : (ENEMY_DATA.Naga || {}).imgUrl;
        const ko = sc.type === 'ko' && phase === 'hit';
        const efx = sc.type === 'enemy' && phase ? { kind: 'attack', skill: sc.eskill, targets: [1], ms: sc.ms } : null;
        return h(React.Fragment, null,
          h('div', { 'data-attack-target': true, 'data-enemy-ring': true, style: { position: 'absolute', left: E.x - E.d / 2, top: E.y - E.d / 2, width: E.d, height: E.d, borderRadius: '50%', border: '4px solid #f87171',
            background: `rgba(0,0,0,.35) url('${enemyImg}') center/78% no-repeat`, opacity: extra.gone ? 0 : 1, transition: 'opacity .5s' } },
            anim ? h(AttackTargetFx, { anim, attackerId: sc.mon }) : null),
          h('div', { 'data-tactics-look': true, style: { position: 'absolute', inset: 0 } }, mons.map(slot)),
          anim ? h(BattleFxRenewLayer, { anim, attackerId: sc.mon, skillName: sc.skill, speed: 1 }) : null,
          anim && slotSkill.type === 'unique' ? h(SpecialMoveFx, { slotSkill, attackAnim: anim, mon: ALL_PLAYER_MONSTERS[sc.mon], ownerId: sc.mon }) : null,
          efx ? h(TacticsEnemyStageFx, { fx: efx, motion: sc.motion, isMoo: false, enemyId: sc.enemy, skillLabel: null }) : null,
          ko ? h(EnemyDefeatFx, { fx: { name: 'ナーガ', boss: false, key: extra.key || 1 } }) : null,
          sc.type === 'common' && phase ? window.__cmpCommon(sc.block, E) : null,
          caption(extra.caption));
      };
      // 71 の敵の丸枠の共通の演出を同じ組みで写したもの(字の大きさ・動き・絵文字の所)。r = 本番と同じく印で替わる
      window.__cmpCommon = (block, E) => {
        const on = battleFxRenewOn();
        const d = (cls, style, child) => h('div', { className: cls, style }, child);
        const degs12 = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];
        const wrap = (cls, kids) => h('div', { style: { position: 'absolute', left: E.x - E.d / 2, top: E.y - E.d / 2, width: E.d, height: E.d, zIndex: 40 } },
          h('div', { className: cls }, ...kids));
        if (block === 'special') return wrap('absolute inset-0 pointer-events-none flex items-center justify-center overflow-visible', [
          d('absolute -inset-10 rounded-full', { background: 'radial-gradient(circle, rgba(251,191,36,0.55) 0%, rgba(239,68,68,0.45) 40%, rgba(168,85,247,0.25) 60%, rgba(0,0,0,0) 75%)', animation: 'auraPulse 600ms ease-out infinite' }),
          d('absolute -inset-3 rounded-full border-4 border-amber-300', { animation: 'auraRing 600ms ease-out infinite' }),
          d('absolute -inset-8 rounded-full border-2 border-red-500/70', { animation: 'auraRing 700ms ease-out 120ms infinite' }),
          ...degs12.map((deg) => d('absolute text-3xl', { transform: `rotate(${deg}deg) translateY(clamp(-100px, -13dvh, -64px))`, animation: 'sparkFlicker 300ms ease-in-out infinite', animationDelay: `${deg}ms` }, on ? h(BattleFxRenewSpark, { color: '#fbbf24', tilt: deg % 60 ? -18 : 18 }) : '⚡')),
          d('absolute text-7xl drop-shadow-[0_0_24px_rgba(251,191,36,1)]', { animation: 'specialThrob 500ms ease-in-out infinite' }, on ? h(BattleFxRenewGlyph, { emoji: '🔥', scale: 1.5 }) : '🔥'),
          d('absolute inset-0 rounded-full', { animation: 'specialFlash 600ms ease-out infinite', background: 'radial-gradient(circle, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 60%)' })]);
        if (block === 'warnSpecial') return wrap('absolute inset-0 pointer-events-none flex items-center justify-center overflow-visible', [
          d('absolute -inset-8 rounded-full border-4 border-fuchsia-400/80', { animation: 'specialShockwave 1400ms ease-out infinite' }),
          d('absolute -inset-10 rounded-full', { background: 'radial-gradient(circle, rgba(217,70,239,0.6) 0%, rgba(168,85,247,0.45) 38%, rgba(251,191,36,0.3) 62%, rgba(0,0,0,0) 82%)', animation: 'specialWarnFlash 600ms ease-in-out infinite' }),
          ...degs12.map((deg) => d('absolute text-2xl drop-shadow-[0_0_12px_rgba(217,70,239,1)]', { transform: `rotate(${deg}deg) translateY(clamp(-100px, -13dvh, -64px))`, animation: 'idleSpark 600ms ease-in-out infinite', animationDelay: `${deg * 1.5}ms` }, on ? h(BattleFxRenewSpark, { color: '#f0abfc', tilt: deg % 60 ? -18 : 18 }) : '⚡'))]);
        if (block === 'warnNormal') return wrap('absolute inset-0 pointer-events-none flex items-center justify-center overflow-visible', [
          d('absolute -inset-10 rounded-full', { background: 'radial-gradient(circle, rgba(239,68,68,0.45) 0%, rgba(220,38,38,0.32) 42%, rgba(0,0,0,0) 75%)', animation: 'idleAuraPulse 1100ms ease-in-out infinite' }),
          d('absolute -inset-4 rounded-full border-2 border-red-500/90', { animation: 'idleAuraPulse 1100ms ease-in-out infinite' }),
          ...[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => d('absolute text-2xl drop-shadow-[0_0_8px_rgba(239,68,68,1)]', { transform: `rotate(${deg}deg) translateY(clamp(-96px, -12dvh, -60px))`, animation: 'idleSpark 900ms ease-in-out infinite', animationDelay: `${deg * 2}ms` }, on ? h(BattleFxRenewSpark, { color: '#fca5a5', tilt: deg % 90 ? -18 : 18 }) : '⚡')),
          d('absolute -top-3 text-3xl drop-shadow-[0_0_12px_rgba(239,68,68,1)]', { animation: 'idleExclaim 900ms ease-in-out infinite' }, on ? h(BattleFxRenewMark) : '❗')]);
        if (block === 'normal') return wrap('absolute inset-0 pointer-events-none flex items-center justify-center', [
          d('absolute -top-3 -right-2 text-5xl font-black text-yellow-300 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]', { animation: 'exclaimPop 500ms cubic-bezier(.2,1.4,.4,1) forwards' }, on ? h(BattleFxRenewMark) : '❗'),
          d('absolute inset-0 rounded-full border-4 border-yellow-300/80', { animation: 'shockRing 500ms ease-out forwards' })]);
        if (block === 'move') return wrap('absolute inset-0 pointer-events-none flex items-center justify-center overflow-visible', [
          d('absolute -inset-2 rounded-full border-4 border-cyan-300/80', { animation: 'shockRing 600ms ease-out forwards' }),
          d('absolute -inset-5 rounded-full border-2 border-sky-400/50', { animation: 'shockRing 600ms ease-out 100ms forwards' }),
          d('absolute text-5xl drop-shadow-[0_0_14px_rgba(34,211,238,1)]', { animation: 'moveDash 700ms ease-in-out forwards' }, on ? h(BattleFxRenewGlyph, { emoji: '💨', scale: 1.6 }) : '💨'),
          on ? null : d('absolute -top-3 text-4xl font-black text-cyan-200 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]', { animation: 'exclaimPop 600ms cubic-bezier(.2,1.4,.4,1) forwards' }, '🏃')]);
        if (block === 'charge') return wrap('absolute inset-0 pointer-events-none flex items-center justify-center overflow-visible', [
          d('absolute -inset-6 rounded-full', { background: 'radial-gradient(circle, rgba(251,191,36,0.45) 0%, rgba(251,191,36,0.2) 45%, rgba(0,0,0,0) 70%)', animation: 'auraPulse 700ms ease-out infinite' }),
          ...[0, 1, 2, 3, 4, 5, 6, 7].map((k) => d('absolute text-2xl', { '--deg': `${k * 45}deg`, animation: `chargeGather 900ms ease-in ${k * 70}ms infinite` }, on ? h(BattleFxRenewSpark, { color: '#fde68a', kind: 'dot' }) : '✨')),
          d('absolute inset-0 rounded-full border-4 border-amber-300/80', { animation: 'auraRing 700ms ease-out infinite' })]);
        if (block === 'moo') return h('div', { className: 'fixed inset-0 pointer-events-none flex items-center justify-center overflow-hidden', style: { zIndex: 25 } },
          d('absolute inset-0', { background: 'radial-gradient(circle at 50% 34%, rgba(168,85,247,0.55) 0%, rgba(239,68,68,0.4) 30%, rgba(251,191,36,0.25) 48%, rgba(0,0,0,0) 70%)', animation: 'auraPulse 450ms ease-out infinite' }),
          h('div', { className: 'absolute', style: { top: '34%', left: '50%', transform: 'translate(-50%,-50%)', width: 'min(120vw,640px)', height: 'min(120vw,640px)' } },
            ...degs12.map((deg) => d('absolute left-1/2 top-1/2 text-5xl', { transform: `translate(-50%,-50%) rotate(${deg}deg) translateY(-42vw)`, animation: 'sparkFlicker 240ms ease-in-out infinite', animationDelay: `${deg}ms` }, on ? h(BattleFxRenewSpark, { color: '#e9d5ff', tilt: deg % 60 ? -18 : 18 }) : '⚡')),
            d('absolute inset-0 rounded-full border-4 border-purple-300/80', { animation: 'auraRing 500ms ease-out infinite' })));
        return null;
      };
      window.__cmpNow = () => performance.timeOrigin + performance.now();
      window.__cmpShow = (sc, phase, extra) => { window.__cmpRoot.render(window.__cmpStage(sc, phase, extra)); return window.__cmpNow(); };
    });
    for (const sc of STAGE) {
      if (['themed', 'zan', 'unique'].includes(sc.type) && sc.ms == null) sc.ms = await page.evaluate((s) => themedAttackMotionMs(s.mon, 'default', s.skill, s.type === 'unique') || 600, sc);
      if (sc.type === 'enemy') sc.ms = await page.evaluate((s) => tacticsEnemyMotionMs(s.enemy, s.eskill, s.eskill === 'special' ? 1100 : 450), sc);
    }
    // 絵を温める
    for (const sc of STAGE) {
      for (const ph of sc.type === 'unique' ? ['charge', 'release'] : ['go']) { await page.evaluate(([s, p]) => window.__cmpShow(s, p), [sc, ph]); await page.waitForTimeout(150); }
      await page.evaluate((s) => window.__cmpShow(s, null), sc);
    }
    await page.evaluate(() => { try { battleFxRenewPreload && battleFxRenewPreload(); } catch (e) {} });
    await page.waitForTimeout(1500);
    // 鳴らす口を先に一度通して、音の世界(Tone・曲)を作っておく → 録り始める
    await page.evaluate(async () => { try { await Audio_.prepareSE(8000); } catch (e) {} try { Audio_.preloadSE && Audio_.preloadSE('audio/jingle-victory.mp3'); } catch (e) {} });
    await page.waitForTimeout(800);
    await page.evaluate(() => window.__tapArm());
    await page.waitForTimeout(300);
    markAt = await flashMark(page);
    events = [];
    for (const sc of STAGE) {
      await page.evaluate((s) => window.__cmpShow(s, null), sc);
      await page.waitForTimeout(500);
      let at, total;
      if (sc.type === 'unique') {
        at = await page.evaluate((s) => { const t = window.__cmpShow(s, 'charge'); if (!battleFxRenewPlaySe(battleFxRenewKindOf({ charge: true }, s.mon, s.skill), (v) => v)) Audio_.se.special(); return t; }, sc);
        await page.waitForTimeout(650);
        await page.evaluate((s) => { window.__cmpShow(s, 'release'); if (!battleFxRenewPlaySe(battleFxRenewKindOf({ charge: false, motion: 'default', skillName: s.skill }, s.mon), (v) => v)) { if (typeof specialMoveImpact === 'function') specialMoveImpact(); } }, sc);
        await page.waitForTimeout(sc.ms);
        total = 650 + sc.ms;
      } else if (sc.type === 'zan' || sc.type === 'themed') {
        at = await page.evaluate((s) => {
          const t = window.__cmpShow(s, 'go');
          if (s.type === 'zan') { if (!battleFxRenewPlaySe(battleFxRenewKindOf({ zanCombo: true, sakura: false }, s.mon), (v) => v)) Audio_.se.zanSlash(); }
          else if (!battleFxRenewPlaySe(battleFxRenewKindOf({ motion: 'default', skillName: s.skill }, s.mon), (v) => v)) Audio_.se.attack();
          return t;
        }, sc);
        await page.waitForTimeout(sc.ms);
        total = sc.ms;
      } else if (sc.type === 'enemy') {
        // 本番(60-app)と同じ音: 必殺技は enemySpecial・ほかは enemyAttack。大技は当たる瞬間に crit を重ねる(この音は前と後で同じ)
        at = await page.evaluate((s) => {
          const t = window.__cmpShow(s, 'go');
          if (s.eskill === 'special') Audio_.se.enemySpecial(); else Audio_.se.enemyAttack();
          if (['rush', 'pierce', 'special', 'allout'].includes(s.eskill)) setTimeout(() => { if (s.eskill !== 'rush') Audio_.se.crit(); }, Math.round(s.ms * tacticsEnemyHitFrac(s.enemy, s.eskill)));
          return t;
        }, sc);
        await page.waitForTimeout(sc.ms + 400);
        total = sc.ms + 400;
      } else if (sc.type === 'common') {
        // 音は本番と同じ(この組みの音は一新で変えていないので前と後で同じ)
        at = await page.evaluate((s) => {
          const t = window.__cmpShow(s, 'go');
          if (s.block === 'special') Audio_.se.enemySpecial(); else if (s.block === 'normal') Audio_.se.enemyAttack();
          else if (s.block === 'move') Audio_.se.enemyMove(); else if (s.block === 'charge') Audio_.se.enemyCharge(); else if (s.block === 'moo') Audio_.se.enemyAttack();
          return t;
        }, sc);
        await page.waitForTimeout(sc.ms);
        total = sc.ms;
      } else if (sc.type === 'ko') {
        // 本番(60-app の倒したとき): 撃破の演出 → 一新の砕ける音(後だけ)→ 勝ちのジングル。敵の丸枠は消える
        at = await page.evaluate(() => {
          const s = { type: 'ko' };
          const t = window.__cmpShow(s, 'hit', { gone: true, key: Date.now() });
          battleFxRenewUiSe('ko');
          Audio_.playJingle('victory');
          return t;
        });
        await page.waitForTimeout(2600);
        total = 2600;
      } else if (sc.type === 'lose') {
        at = await page.evaluate(() => { const t = window.__cmpShow({ type: 'lose' }, null, { caption: '負けた → 結果の画面へ' }); battleFxRenewUiSe('lose'); return t; });
        await page.waitForTimeout(1800);
        total = 1800;
      } else if (sc.type === 'ui') {
        at = await page.evaluate(() => { const t = window.__cmpShow({ type: 'ui' }, null, { caption: 'カードを選ぶ' }); if (!battleFxRenewUiSe('cardPick')) Audio_.se.card(); return t; });
        await page.waitForTimeout(900);
        await page.evaluate(() => { window.__cmpShow({ type: 'ui' }, null, { caption: 'カードを出す' }); if (!battleFxRenewUiSe('cardPlay')) Audio_.se.card(); });
        await page.waitForTimeout(900);
        await page.evaluate(() => { window.__cmpShow({ type: 'ui' }, null, { caption: 'ガード' }); if (!battleFxRenewUiSe('guard')) Audio_.se.guard(); });
        await page.waitForTimeout(900);
        total = 2700;
      }
      await page.evaluate((s) => window.__cmpShow(s, null), sc);
      await page.waitForTimeout(700);
      events.push({ ...sc, at, total });
    }
    await page.waitForTimeout(400);
    taps = await page.evaluate(() => window.__tapCollect());
    webm = await page.video().path();
    await ctx.close();
  } finally { await browser.close(); }
  return { webm, events, markAt, taps, errors };
}

// ================= live: 本物のタクティクスプロをオートで =================
const LIVE_SEC = 75;
async function runLive(playwright, tmp, tone, after) {
  // 乱数を固定する(前と後で同じ戦いの流れになるように)。保存値は撮るブラウザの中だけ
  const base = {
    mh_breeder_name: JSON.stringify('検査ブリーダー'), mh_breeder_icon: JSON.stringify('🐣'),
    mh_onboarded: 'true', mh_tutorial_seen_v1: 'true', mh_battle_tutorial_seen_v1: 'true',
    mh_battle_tutorial_guide_shown_v1: 'true', mh_masu_migrated: 'true',
    mh_inherited_unique_level_compensation_v1: 'true', mh_inherited_unique_level_compensation_pending_v1: 'false',
    mh_se_volume: '100', mh_bgm_volume: '35',
  };
  const { browser, ctx, page, errors } = await launch(playwright, tmp, tone, after, {
    fn: (pairs) => {
      for (const [k, v] of Object.entries(pairs)) { try { localStorage.setItem(k, v); } catch (e) {} }
      let s = 20261207 >>> 0;
      Math.random = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    }, arg: base });
  let webm, markAt, taps, info = {};
  try {
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i += 1) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    await page.getByRole('button', { name: 'モンヒロバトル' }).dispatchEvent('click', {}, { timeout: 15000 });
    await page.waitForTimeout(600);
    await page.locator('[data-battle-system="systemTactics"]').dispatchEvent('click', {}, { timeout: 15000 });
    await page.locator('[data-battle-mode]').first().waitFor({ timeout: 15000 });
    await page.evaluate(() => {
      const cards = [...document.querySelectorAll('[data-battle-mode="tacticsPro"]')];
      const card = cards[0];
      const b = card && [...card.querySelectorAll('button')].find((x) => x.textContent.includes('難易度を選ぶ'));
      if (b && !b.disabled) b.click();
    });
    await page.waitForTimeout(1500);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes('この難易度で挑戦') && !x.disabled); if (b) b.click(); });
    await page.waitForTimeout(1500);
    const { pickProParty } = require('./lib/pro-party-pick');
    if (await page.locator('[data-pro-party]').count()) {
      const first = await page.evaluate(() => { const b = document.querySelector('[data-pro-pick-scroll] button[aria-label$="を見る"]'); return b ? b.getAttribute('aria-label').replace(/を見る$/, '') : null; });
      const e = first ? await pickProParty(page, first) : 'プロモードの一覧が空';
      if (e) throw new Error(e);
    }
    await page.evaluate(() => { window.__pick = 0; window.__change = 1; });
    for (let i = 0; i < 40; i += 1) {
      if (await page.evaluate(() => /WAVE 1\/10/.test(document.body.innerText))) break;
      const step = await page.evaluate(() => {
        const live = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled);
        const pick = (re) => live.find((x) => re.test(x.textContent.trim()));
        const go = pick(/出撃|バトル開始|この編成で|この子で挑む|供モン\d*にする|(?:始|はじ)める|^決定$|^確定$/); if (go) { go.click(); return 'go'; }
        const confirm = pick(/^(習得する|強化する)$/); if (confirm) { confirm.click(); return 'confirm'; }
        const teaching = pick(/新規習得|強化後/); if (teaching) { teaching.click(); return 'teach'; }
        const slot = pick(/^(零|近|中|遠)距離/); if (slot) { slot.click(); return 'slot'; }
        const mons = live.filter((x) => /ライフ\s*\d+ちから|総合力|^この子で挑む$|^供モン\d+にする$/.test(x.textContent.trim()) && x.textContent.trim() !== '詳細を見る');
        if (mons.length) { const m = mons[Math.min(window.__pick, mons.length - 1)]; window.__pick += 1; m.click(); return 'mon'; }
        const changes = live.filter((x) => x.textContent.trim() === '変更');
        if (changes.length) { const c = changes[Math.min(window.__change, changes.length - 1)]; window.__change += 1; c.click(); return 'change'; }
        return null;
      });
      if (!step) break;
      await page.waitForTimeout(1000);
    }
    const inBattle = await page.evaluate(() => /WAVE 1\/10/.test(document.body.innerText) && !!document.querySelector('[data-tactics-look]'));
    if (!inBattle) throw new Error('タクティクスプロの戦闘画面まで進めなかった');
    await page.evaluate(() => window.__tapArm());
    await page.waitForTimeout(300);
    markAt = await flashMark(page);
    // オートを入れる
    await page.evaluate(() => { const b = document.querySelector('button[aria-label^="AUTO"]') || [...document.querySelectorAll('button')].find((x) => /^AUTO/.test((x.getAttribute('aria-label') || x.textContent || '').trim())); if (b) b.click(); });
    const t0 = Date.now();
    const seen = new Set();
    while (Date.now() - t0 < LIVE_SEC * 1000) {
      await page.waitForTimeout(500);
      const s = await page.evaluate(() => ({
        wave: (document.body.innerText.match(/WAVE (\d+)\/10/) || [])[1] || '',
        emBurst: document.querySelectorAll('[data-em-fx-el] [data-btfx], [data-btfx-glyph]').length,
        btfx: document.querySelectorAll('[data-btfx]').length,
        ko: document.querySelectorAll('[data-enemy-defeat-fx]').length,
      }));
      if (s.wave) seen.add(`WAVE${s.wave}`);
      if (s.btfx) seen.add('一新の絵');
      if (s.ko) seen.add('撃破');
    }
    info.seen = [...seen];
    taps = await page.evaluate(() => window.__tapCollect());
    webm = await page.video().path();
    await ctx.close();
  } finally { await browser.close(); }
  return { webm, markAt, taps, errors, info };
}

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'btfxc-'));
  const tone = toneJs(tmp);
  const server = await serve();
  fs.mkdirSync(VOUT, { recursive: true }); fs.mkdirSync(SOUT, { recursive: true });
  let ng = 0;
  try {
    if (DO_STAGE) {
      const res = {};
      for (const side of ['before', 'after']) {
        const sideTmp = fs.mkdtempSync(path.join(tmp, `${side}-`));
        const r = await runStage(playwright, sideTmp, tone, side === 'after');
        if (r.errors.length) { ng++; console.log(`NG: ${side} 実行時エラー ${r.errors.slice(0, 3).join(' / ')}`); }
        const white = findMark(r.webm);
        if (white == null) { ng++; console.log(`NG: ${side} 時計合わせの四角が見つからない`); continue; }
        const offset = white - r.markAt / 1000;
        const taps = syncTaps(r.taps, sideTmp, side);
        console.log(`stage ${side}: 音の世界 ${taps.length} 本を録った`);
        if (!taps.length) { ng++; console.log(`NG: ${side} 音が録れていない`); }
        res[side] = r.events.map((ev) => {
          const PRE = 0.35, POST = 0.6;
          const dur = ev.total / 1000 + PRE + POST;
          const file = path.join(VOUT, `${ev.id}-${side}.mp4`);
          cutClip({ webm: r.webm, offset, taps, startPage: ev.at - PRE * 1000, dur, file });
          return { ...ev, file, dur, pre: PRE };
        });
      }
      if (res.before && res.after) {
        const allParts = [];
        res.before.forEach((b, i) => {
          const a = res.after[i];
          const tb = path.join(tmp, `${b.id}-tb.mp4`), ta = path.join(tmp, `${b.id}-ta.mp4`);
          titleCard(`${b.label}\n\n前(いま)`, tb, tmp); titleCard(`${b.label}\n\n後(印を入れたとき)`, ta, tmp);
          const cmp = path.join(VOUT, `${b.id}-compare.mp4`);
          concat([tb, b.file, ta, a.file], cmp);
          allParts.push(cmp);
          // 止め絵: 場面の中を4つの時刻で(溜め・放つ・当たる・余韻)
          const span = b.total / 1000;
          const secs = b.type === 'ui' ? [0.4, 1.3, 2.2, 3.1].map((x) => b.pre + x - 0.05)
            : b.type === 'unique' ? [b.pre + 0.3, b.pre + 0.65 + 0.15, b.pre + 0.65 + b.ms / 1000 * 0.5, b.pre + 0.65 + b.ms / 1000 * 0.85]
            : [0.2, 0.45, 0.65, 0.9].map((f) => b.pre + span * f);
          stillStrip(b.file, a.file, secs, b.label, path.join(SOUT, `${b.id}.jpg`), tmp);
          console.log(`場面: ${b.id} 前 ${b.dur.toFixed(2)}s / 後 ${a.dur.toFixed(2)}s`);
        });
        concat(allParts, path.join(VOUT, 'all-compare.mp4'));
        console.log(`続けた1本: ${path.relative(ROOT, path.join(VOUT, 'all-compare.mp4'))}`);
      }
    }
    if (DO_LIVE) {
      const files = {};
      for (const side of ['before', 'after']) {
        const sideTmp = fs.mkdtempSync(path.join(tmp, `live-${side}-`));
        const r = await runLive(playwright, sideTmp, tone, side === 'after');
        if (r.errors.length) { ng++; console.log(`NG: live ${side} 実行時エラー ${r.errors.slice(0, 3).join(' / ')}`); }
        const white = findMark(r.webm);
        if (white == null) { ng++; console.log(`NG: live ${side} 時計合わせの四角が見つからない`); continue; }
        const offset = white - r.markAt / 1000;
        const taps = syncTaps(r.taps, sideTmp, `live-${side}`);
        const file = path.join(VOUT, `20-live-tactics-${side}.mp4`);
        cutClip({ webm: r.webm, offset, taps, startPage: r.markAt + 900, dur: LIVE_SEC - 1, file });
        files[side] = file;
        console.log(`live ${side}: 音 ${taps.length} 本・見えた物 ${r.info.seen.join(' ')}`);
      }
      if (files.before && files.after) {
        // 左右に並べた1本(音は後)
        const lab = (t) => `drawbox=x=0:y=0:w=iw:h=40:color=0x000000@0.6:t=fill,drawtext=fontfile=${FONT}:text='${t}':fontcolor=white:fontsize=22:x=12:y=8`;
        ff(['-i', files.before, '-i', files.after, '-filter_complex', `[0:v]${lab('前(いま)')}[l];[1:v]${lab('後(印を入れたとき)・音は後')}[r];[l][r]hstack=inputs=2[v]`,
          '-map', '[v]', '-map', '1:a', ...ENC, path.join(VOUT, '20-live-tactics-side-by-side.mp4')]);
        [[4, 8, 12, 16], [20, 26, 32, 38], [44, 50, 56, 62], [64, 67, 70, 73]].forEach((secs, i) => stillStrip(files.before, files.after, secs, `本物のタクティクスプロ(オート・乱数をそろえた) ${secs[0]}〜${secs[3]}秒`, path.join(SOUT, `20-live-${i + 1}.jpg`), tmp));
      }
    }
  } finally { server.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
  console.log(ng ? `NG ${ng} 件` : 'OK');
  process.exit(ng ? 1 : 0);
})();
