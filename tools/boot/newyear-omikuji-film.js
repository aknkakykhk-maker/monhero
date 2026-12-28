#!/usr/bin/env node
// お正月イベントを、HOME → お話 → おみくじ → バフ → 締め → HOME まで、音つき・普通の速さの動画1本に撮る(窓口・社長に見せる用。検査ではない・2026-12-28)。
//   node tools/boot/newyear-omikuji-film.js <出力.mp4> [--size yoko|tate] [--fortune shokichi] [--ms 1900] [--from 0] [--stills <フォルダ>]
//   --ms … 台詞1行を見せる長さの基本(字の多い行は長くなる) / --from … お話の何行目から撮るか / --stills … 場面ごとの写真も残す
// 音は、ゲームが鳴らす音をページの中でそのまま録る。外の網は全部切る(本番のサーバーには何も送らない)
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const seeds = require('./quiet-boot-seed'), { passBoot } = require('./pass-boot');
const ROOT = path.resolve(__dirname, '..', '..'), args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(args[0] || 'newyear.mp4'), [W, H] = opt('--size', 'yoko') === 'tate' ? [390, 844] : [844, 390], MS = Number(opt('--ms', 1900)), FROM = Number(opt('--from', 0)), STILLS = opt('--stills', '');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg' };
(async () => {
  const { chromium } = require('playwright'), TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-newyear-'));
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
  await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
  await ctx.addInitScript(() => {
    const off = Date.parse('2027-01-01T09:00:00+09:00') - Date.now(), RD = Date;
    window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 1234567);
    ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1'].forEach((k) => put(k, true));
    put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mocchi']);
    // スピーカーへ行く音を、録る口にも同じだけ流す
    const conn = AudioNode.prototype.connect, tap = new Map();
    window.__rec = () => { for (const [c, d] of tap) if (!d.rec) { d.chunks = []; d.rec = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }); d.rec.ondataavailable = (e) => d.chunks.push(e.data); d.rec.start(500); d.at = RD.now(); } return [...tap.values()].length; };
    window.__recEnd = async () => Promise.all([...tap.values()].filter((d) => d.rec).map(async (d) => { await new Promise((r) => { d.rec.onstop = r; d.rec.stop(); }); const b = new Uint8Array(await new Blob(d.chunks).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return { at: d.at, data: btoa(s) }; }));
    AudioNode.prototype.connect = function (to, ...r) {
      if (to && to === this.context.destination && !(this.context instanceof OfflineAudioContext)) { let d = tap.get(this.context); if (!d) { d = this.context.createMediaStreamDestination(); tap.set(this.context, d); } conn.call(this, d); }
      return conn.call(this, to, ...r);
    };
  });
  await ctx.addInitScript(seeds.eventStorySeed({ except: ['newyear_2027'] })); await ctx.addInitScript(seeds.oneTimeNoticeSeed()); await ctx.addInitScript(seeds.updateNoticeSeed());
  const page = await ctx.newPage(), frames = [], cdp = await ctx.newCDPSession(page);
  const still = async (name) => { if (STILLS) { fs.mkdirSync(STILLS, { recursive: true }); await page.screenshot({ path: path.join(STILLS, `${name}.jpg`), type: 'jpeg', quality: 90 }); } };
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' }); await passBoot(page, { timeout: 90000 });
  await page.locator('[data-event-story="newyear_2027"]').waitFor({ timeout: 40000 }); await page.waitForTimeout(600);
  cdp.on('Page.screencastFrame', (f) => { const n = path.join(TMP, `f${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(n, Buffer.from(f.data, 'base64')); frames.push([n, Date.now()]); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  const step = () => page.evaluate(() => { const b = document.querySelector('[data-event-story] [data-newyear-line]'); if (b) b.click(); });
  const textLen = () => page.evaluate(() => { const e = document.querySelector('[data-newyear-line]'); return e ? e.innerText.replace(/\d+ \/ \d+|\s/g, '').length : 0; });
  for (let i = 0; i < FROM; i++) { await step(); await page.waitForTimeout(60); }
  await page.evaluate(() => window.__rec()); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88, maxWidth: W * 2, maxHeight: H * 2 });
  await page.waitForTimeout(FROM ? 600 : 2600);
  const read = async () => page.waitForTimeout(MS + Math.min(1800, Math.max(0, (await textLen()) - 22) * 45));
  for (let i = FROM; i < 90 && await page.locator('[data-event-story="newyear_2027"]').count(); i++) { if ([1, 8, 13, 18, 22, 36, 42, 50, 57].includes(i)) await still(`story-${String(i).padStart(2, '0')}`); await read(); await step(); }
  const nyo = (p) => page.locator(`[data-newyear-omikuji="${p}"]`);
  for (const [n, name] of [[2, 'a'], [2, 'b']]) { await nyo('ask').waitFor(); await page.waitForTimeout(2200); await still(`ask-${name}`); await page.locator(`[data-newyear-option="${n}"]`).click(); await nyo('react').waitFor(); await page.waitForTimeout(400); await still(`react-${name}`); await read(); await page.locator('[data-newyear-line]').click(); }
  await nyo('box').waitFor(); await page.waitForTimeout(1200);
  await page.evaluate((i) => { const v = [.03, .1, .25, .5, .75, .9, .97][i]; Math.random = () => v; }, ['daikyo', 'kyo', 'suekichi', 'shokichi', 'chukichi', 'kichi', 'daikichi'].indexOf(opt('--fortune', 'shokichi')));
  await page.locator('[data-newyear-shake]').click(); await nyo('stick').waitFor({ timeout: 8000 }); await page.waitForTimeout(1100); await still('stick'); await nyo('paper').waitFor({ timeout: 8000 }); await page.locator('[data-newyear-paper-all]').waitFor({ timeout: 12000 }); await page.waitForTimeout(4200); await still('paper');
  await page.locator('[data-newyear-next]').click(); await nyo('buffs').waitFor(); await page.waitForTimeout(5200); await still('buffs'); await page.locator('[data-newyear-next]').click();
  for (let i = 0; i < 30 && await nyo('talk').count(); i++) { if (i < 9) { await page.waitForTimeout(300); await still(`talk-${i}`); } await read(); await page.locator('[data-newyear-line]').click(); await page.waitForTimeout(60); }
  await page.waitForTimeout(3000); await still('home');
  await cdp.send('Page.stopScreencast'); const end = Date.now(), snd = await page.evaluate(() => window.__recEnd()); await browser.close(); server.closeAllConnections(); server.close();
  // コマは変わった時だけ届くので、次のコマまでの長さを付けてつなぐ
  const t0 = frames[0][1]; fs.writeFileSync(`${TMP}/list.txt`, frames.map(([f, t], i) => `file '${f}'\nduration ${Math.max(.001, ((frames[i + 1] || [0, end])[1] - t) / 1000)}`).join('\n') + `\nfile '${frames[frames.length - 1][0]}'\n`);
  const a = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', `${TMP}/list.txt`], mix = [];
  snd.forEach((s, i) => { fs.writeFileSync(`${TMP}/a${i}.webm`, Buffer.from(s.data, 'base64')); a.push('-i', `${TMP}/a${i}.webm`); mix.push(`[${i + 1}:a]aresample=44100:async=1,adelay=${Math.max(0, s.at - t0)}:all=1[s${i}]`); });
  if (snd.length) a.push('-filter_complex', `${mix.join(';')};${snd.map((_, i) => `[s${i}]`).join('')}amix=inputs=${snd.length}:normalize=0,alimiter=limit=0.95[a]`, '-map', '0:v', '-map', '[a]', '-c:a', 'aac', '-b:a', '128k');
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  execFileSync('ffmpeg', [...a, '-vf', `fps=30,scale=${W * 2}:${H * 2}`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '25', '-preset', 'fast', '-t', String((end - t0) / 1000), '-movflags', '+faststart', OUT]);
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`撮れました: ${OUT} ${((end - t0) / 1000).toFixed(0)}秒 / ${(fs.statSync(OUT).size / 1048576).toFixed(1)}MB / コマ ${frames.length} / 音 ${snd.length}本`);
})().catch((e) => { console.error('撮れなかった', e); process.exit(1); });
