// MFバトルカードの「技の動きの見本」(決まった順に進む)を、公開前の新しい見た目で、音つきの動画に撮る。
//   node tools/card/card-se-record.js <出力.mp4> [--moves]   --moves … 当たるのが早い技・遅い技(体当たり・クロー投げ・ボディーブロー)に入れ替えて撮る
// 音は、鳴らす指示でなく、耳に届く時刻(指示+予約の先読み)で見る。動画の音は、録音の仕組みでさらに少し遅れて入るので、時刻は動画でなくこの数字で確かめる。
// いっしょに、攻撃の動きが始まってからダメージの数字と当たりの音が出るまでの時刻を測り、絵が当たる瞬間(動きの .hit)とのずれを書き出す(±60ms を超えたら NG)。
// 保存データはこのブラウザの中だけ。外の通信はしない。
const http = require('http'); const path = require('path'); const fs = require('fs'); const os = require('os');
const root = path.resolve(__dirname, '..', '..'); const quiet = require(path.join(root, 'tools/boot/quiet-boot-seed'));
const MOVES = process.argv.includes('--moves');
const OUT = path.resolve(process.argv[2] || 'card-se.mp4');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const seed = () => {
  if (sessionStorage.getItem('__s')) return; sessionStorage.setItem('__s', '1'); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_card_tutorial_v1', 'mh_card_first_glow_v1'].forEach((k) => put(k, true));
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); localStorage.setItem('mh_debug_unlocked_v1', '1'); localStorage.setItem('mh_home_refresh_preview_proto', '1');
  put('mh_card_starter_v1', { kit: 'powerful', at: 1 }); put('mh_time_of_day_v1', { mood: 'off', clock: 'off', format: '24h' });
};
// 出口へつながる音を、録音の口にも流す
const tap = () => {
  // 音の部品が、いまから何ms先に鳴らす予約をしたか(Tone は既定で少し先に予約する)。鳴らす指示の時刻だけでは、耳に届く時刻が分からない
  const start = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (when = 0, ...a) { if (window.__log && this.buffer) window.__log.push([Math.round(performance.now()), '予約', `${Math.round(Math.max(0, when - this.context.currentTime) * 1000)}ms先・長さ${Math.round(this.buffer.duration * 1000)}ms`]); return start.call(this, when, ...a); };
  const connect = AudioNode.prototype.connect; const taps = new Map(); window.__taps = taps;
  AudioNode.prototype.connect = function (to, ...a) {
    if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) { let d = taps.get(this.context); if (!d) { d = this.context.createMediaStreamDestination(); taps.set(this.context, d); } connect.call(this, d); }
    return connect.call(this, to, ...a);
  };
};
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); if (MOVES && /game-system\.compiled\.js$/.test(f)) { // 見本の技だけを、この撮影のあいだ入れ替える(ファイルは変えない)
      const src = fs.readFileSync(f, 'utf8'); const out = src.replace("monsters: ['C-004', 'C-002', 'C-003'],", "monsters: ['C-001', 'C-003', 'C-007'],").replace("['040', '018', '032', '112', '023', '045']", "['004', '028', '073', '112', '023', '045']").replace(/const steps = \[\{(\s*attack: '040')/, "const steps = [{ attack: '004', mon: 0, target: { p: 1, m: 2 } }, { pass: true }, { attack: '028', mon: 1, target: { p: 1, m: 1 } }, { pass: true }, { attack: '073', mon: 2, target: { p: 1, m: 0 } }, { pass: true }];\n  const stepsWas = [{$1");
      if (out.split('stepsWas').length !== 2) console.log('NG: 見本の技を入れ替えられない'); r.end(out); return; }
    fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'card-se-'));
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, recordVideo: { dir: tmp, size: { width: 390, height: 844 } } });
  await ctx.route(/supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await ctx.addInitScript(() => { window.__mhSupabaseStubbed = true; }); await ctx.addInitScript(tap); await ctx.addInitScript(seed); await ctx.addInitScript(quiet.quietBootSeed()); await ctx.addInitScript(quiet.updateNoticeSeed());
  const page = await ctx.newPage(); const t0 = Date.now(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
  for (let i = 0; i < 80 && !(await page.$('footer button')); i++) { await page.evaluate(() => { const pd = (b) => b && b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); pd([...document.querySelectorAll('button')].find((b) => b.textContent.includes('TAP TO START'))); pd(document.querySelector('button[aria-label="トップ画面へ進む"]')); const c = [...document.querySelectorAll('button')].find((x) => /^(確認|受け取る|閉じる|OK|スキップ)$/.test((x.innerText || '').trim())); if (c) c.click(); }); await page.waitForTimeout(500); }
  await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click'); await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click'); await page.locator('[data-mh-help]').waitFor({ timeout: 15000 });
  await page.locator('footer button[aria-label=""]').dispatchEvent('click'); await page.getByText('DEBUG MENU').first().waitFor({ timeout: 15000 }); await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
  await page.locator('[data-debug-card-battle]').dispatchEvent('click'); await page.waitForTimeout(1500);
  await page.evaluate(() => {
    window.__log = []; const add = (k, v, at = 0) => window.__log.push([Math.round(performance.now() + at), k, v]);
    if (typeof SeKit !== 'undefined') { const p = SeKit.play; SeKit.play = (n, o = {}) => { add('音', n, o.at || 0); return p(n, o); }; }
    ['card', 'crit', 'attack', 'guard', 'heal', 'victory'].forEach((k) => { const f = Audio_.fgSe[k]; if (f) Audio_.fgSe[k] = (...a) => { add('音', `今まで:${k}`); return f(...a); }; });
    new MutationObserver((ms) => ms.forEach((m) => m.addedNodes.forEach((n) => { if (!n.querySelectorAll) return; [n, ...n.querySelectorAll('*')].forEach((e) => { if (e.dataset && e.dataset.skillFx) add('動き', e.dataset.skillFx); if (e.hasAttribute && [...e.attributes].some((x) => /^data-card-(dmg|fx-num|damage)/.test(x.name))) add('数字', (e.textContent || '').slice(0, 12)); }); }))).observe(document.body, { childList: true, subtree: true });
    Audio_.setSeVolume(80); const mix = new AudioContext(), out = mix.createMediaStreamDestination(); const d = window.__taps.size ? out : null; [...window.__taps.values()].forEach((t) => mix.createMediaStreamSource(t.stream).connect(out)); if (d) { const chunks = []; const rec = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }); rec.ondataavailable = (e) => chunks.push(e.data); window.__stop = () => new Promise((r) => { rec.onstop = async () => { const b = new Uint8Array(await new Blob(chunks).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); r(btoa(s)); }; rec.stop(); }); rec.start(); window.__rec0 = performance.now(); }
  });
  const a0 = Date.now(); await page.locator('[data-card-motion-demo]').dispatchEvent('click'); await page.waitForSelector('[data-card-battle]'); await page.waitForTimeout(MOVES ? 14000 : 36000);
  const log = await page.evaluate(() => window.__log); const rec0 = await page.evaluate(() => window.__rec0 || 0); const b64 = await page.evaluate(() => (window.__stop ? window.__stop() : ''));
  const kinds = await page.evaluate((l) => Object.fromEntries(l.filter((x) => x[1] === '動き').map((x) => { const s = skillFxSpecOf(x[2]); return [x[2], [s && s.ms, s && s.hit]]; })), log);
  const video = page.video(); await ctx.close(); await browser.close(); server.close();
  const start = log.length ? log[0][0] : 0; log.sort((a, b) => a[0] - b[0]).forEach((x) => console.log(`${String(x[0] - start).padStart(6)}ms ${x[1]} ${x[2]}`));
  log.filter((x) => x[1] === '動き').forEach((m) => { const hit = kinds[m[2]][1]; const near = (k, re) => log.find((x) => x[1] === k && x[0] >= m[0] - 100 && x[0] < m[0] + 1300 && re.test(x[2])); const n = near('数字', /./), s = near('音', /hit|dodge|guard|zero|crit|attack/); const show = (x) => (x ? `${x[0] - m[0]}ms` : 'なし'); const q = s && log.find((x) => x[1] === '予約' && x[0] >= s[0] - 25 && x[0] < s[0] + 60); const ear = s ? s[0] - m[0] + (q ? parseInt(q[2], 10) : 0) : null; const bad = [n && n[0] - m[0], ear].some((v) => typeof v === 'number' && Math.abs(v - hit) > 60);
    console.log(`${bad ? 'NG' : 'OK'}: ${m[2]} 絵が当たる ${hit}ms / 数字 ${show(n)} / 音 ${s ? `${s[2]} 指示 ${show(s)} → 耳に届く ${ear}ms` : 'なし'}`); if (bad) process.exitCode = 1; });
  if (errs.length) { console.log(`NG: エラー ${errs[0]}`); process.exitCode = 1; }
  const wav = path.join(tmp, 'a.webm'); if (b64) fs.writeFileSync(wav, Buffer.from(b64, 'base64'));
  // 録音の仕組みで入る遅れ: 最初の「札を出す」音が、録音の中で鳴り始める所と、鳴るはずの時刻との差。動画に入れる時に差し引く
  let late = 0; if (b64) { const pcm = require('child_process').execFileSync('ffmpeg', ['-v', 'error', '-i', wav, '-af', 'highpass=f=1500', '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 }); const v = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1);
    const p = log.find((x) => x[1] === '音' && x[2] === 'cb-play'), q = p && log.find((x) => x[1] === '予約' && x[0] >= p[0] - 5); if (q) { const due = q[0] + parseInt(q[2], 10) - rec0; const lv = (ms) => { let m = 0; for (let i = Math.max(0, Math.round(ms * 16)); i < Math.round((ms + 5) * 16) && i < v.length; i++) m = Math.max(m, Math.abs(v[i])); return m; }; let base = 0; for (let t = due - 300; t < due - 20; t += 5) base = Math.max(base, lv(t)); for (let t = due - 20; t < due + 500; t += 5) if (lv(t) > base * 1.6 + 200) { late = Math.max(0, Math.round(t - due)); break; } console.log(`録音の遅れ ${late}ms(動画で差し引く)`); } }
  require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String((a0 - t0) / 1000), '-i', await video.path(), ...(b64 ? ['-ss', String(late / 1000), '-i', wav, '-c:a', 'aac', '-b:a', '128k'] : []), '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '26', '-shortest', OUT]);
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(`動画: ${OUT}`);
})();
