// MFバトルカードの「技の動きの見本」(決まった順に進む)を、公開前の新しい見た目で、音つきの動画に撮る。
//   node tools/card/card-se-record.js <出力.mp4> [--moves]   --moves … 当たるのが早い技・遅い技(体当たり・クロー投げ・ボディーブロー)に入れ替えて撮る
// いっしょに、攻撃の動きが始まってからダメージの数字と当たりの音が出るまでの時刻を測り、絵が当たる瞬間(動きの .hit)とのずれを書き出す(±80ms を超えたら NG)。
// 保存データはこのブラウザの中だけ。外の通信はしない。
const http = require('http'); const path = require('path'); const fs = require('fs'); const os = require('os');
const root = '/home/user/monhero'; const quiet = require(path.join(root, 'tools/boot/quiet-boot-seed'));
const MOVES = false;
const OUT = path.resolve(process.argv[2] || 'card-se.mp4');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const vm = require('vm'); const GAME = '/home/user/monhero/monster-hero'; const OFF = false;
const box = vm.createContext({ console, Date, Math });
vm.runInContext(['data/card-battle-cards.js', 'src/parts/82-card-battle-core.jsx'].map((f) => fs.readFileSync(path.join(GAME, f), 'utf8')).join('\n')
  + ';globalThis.__p=cardAssistantDeckPreview;globalThis.__db=CARD_BATTLE_DATA;', box);
const col = {};
Object.keys(box.__db.cards).forEach((no) => { col[no] = 3; }); Object.keys(box.__db.monsters).forEach((no) => { col[no] = 1; });
const deckOf = (who, id, name) => { const p = box.__p(who, 'normal', 'master') || box.__p(who); return { id, name, monsters: [...p.monsters], cards: [...p.cards] }; };
const decks = [deckOf('mua', 'd1', 'はじまりのデッキ'), deckOf('kiki', 'd2', 'かしこさで押すデッキ'), deckOf('erubin', 'd3', 'まもり'), deckOf('sorashido', 'd4', '大会用のデッキその2')];
decks[2].cards = decks[2].cards.slice(0, 41);
const seedText = `(()=>{const put=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
if(sessionStorage.getItem('__s'))return;sessionStorage.setItem('__s','1');
put('mh_breeder_name','テスト');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);put('mh_tutorial_seen_v1',true);put('mh_battle_tutorial_seen_v1',true);put('mh_battle_tutorial_guide_shown_v1',true);put('mh_rhythm_tutorial_seen_v1',true);
put('mh_inherited_unique_level_compensation_v1',true);put('mh_inherited_unique_level_compensation_pending_v1',false);put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);
localStorage.setItem('mh_debug_unlocked_v1','1');put('mh_card_starter_v1',{kit:'powerful',at:1});put('mh_card_tutorial_v1',true);put('mh_time_of_day_v1',{mood:'off',clock:'off',format:'24h'});put('mh_card_first_glow_v1',true);put('mh_card_share_guide_seen_v1',true);put('mh_card_collection_v1',${JSON.stringify(col)});put('mh_card_decks_v1',${JSON.stringify({ active: 'd1', decks })});
${OFF ? '' : "localStorage.setItem('mh_home_refresh_preview_proto','1');"}})()`;

// 出口へつながる音を、録音の口にも流す
const tap = () => {
  const connect = AudioNode.prototype.connect; const taps = new Map(); window.__taps = taps;
  AudioNode.prototype.connect = function (to, ...a) {
    if (to instanceof AudioDestinationNode && this.context instanceof AudioContext) { let d = taps.get(this.context); if (!d) { d = this.context.createMediaStreamDestination(); taps.set(this.context, d); } connect.call(this, d); }
    return connect.call(this, to, ...a);
  };
};
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); if (/\.js$/.test(f) && /game-system\.compiled|84-screen-card-battle/.test(f)) { const src = fs.readFileSync(f, 'utf8'); const out = src.replace(/const autoGame = game\.auto [^;]+;/, "const autoGame = !game.demo && !game.replay ? (window.__ag = window.__ag || { tactics: true, level: 'master' }) : null;").replace(/const autoPolicy = useMemo\([\s\S]*?\[autoGame\]\);/, "const autoPolicy = useMemo(() => cardAiPolicy('mua', 'master'), []);"); console.log('差し替え', f.split('/').pop(), out !== src); r.end(out); return; }
    fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'card-se-'));
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, recordVideo: { dir: tmp, size: { width: 390, height: 844 } } });
  await ctx.route(/supabase\.co\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await ctx.addInitScript(() => { window.__mhSupabaseStubbed = true; }); await ctx.addInitScript(tap); await ctx.addInitScript({ content: seedText }); await ctx.addInitScript(quiet.quietBootSeed()); await ctx.addInitScript(quiet.updateNoticeSeed());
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
    Audio_.setSeVolume(80); const mix = new AudioContext(), out = mix.createMediaStreamDestination(); const d = window.__taps.size ? out : null; [...window.__taps.values()].forEach((t) => mix.createMediaStreamSource(t.stream).connect(out)); if (d) { const chunks = []; const rec = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 160000 }); rec.ondataavailable = (e) => chunks.push(e.data); window.__stop = () => new Promise((r) => { rec.onstop = async () => { const b = new Uint8Array(await new Blob(chunks).arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); r(btoa(s)); }; rec.stop(); }); rec.start(); }
  });
  const click = async (sel, first) => { await page.waitForSelector(sel, { timeout: 15000 }); await page.evaluate(([q, f]) => { const l = [...document.querySelectorAll(q)].filter((x) => !x.disabled); l[f ? 0 : l.length - 1].click(); }, [sel, !!first]); await page.waitForTimeout(700); };
  await click('[data-card-top="top"] [data-card-top-cards] button', true).catch(() => {}); if (!(await page.$('[data-card-mode-assistant]'))) { console.log(await page.evaluate(() => document.body.innerText.slice(0, 300))); }
  await click('[data-card-mode-assistant]'); await click('[data-card-start]'); console.log('選べる遊び方', await page.evaluate(() => [...document.querySelectorAll('[data-card-deck-pick-mode]')].map((x) => x.dataset.cardDeckPickMode + ':' + x.innerText.slice(0, 20)).join(' / ')));
  if (await page.$('[data-card-deck-pick-mode="auto"]')) await click('[data-card-deck-pick-mode="auto"]');
  const a0 = Date.now(); const a0p = await page.evaluate(() => performance.now()); await page.evaluate(() => { const l = [...document.querySelectorAll('.mh-screen-shell[data-card-deck-pick] button')].filter((x) => !x.disabled); console.log(l[l.length - 1].innerText); l[l.length - 1].click(); });
  const t1 = Date.now(); let end = 0; while (Date.now() - t1 < Number(process.argv[3] || 90000)) { await page.waitForTimeout(500); if (await page.$('[data-card-end-fx]') && !end) end = Date.now(); if (end && Date.now() - end > 5000) break; if (await page.$('[data-card-top="result"]')) { await page.waitForTimeout(1500); break; } }
  const log = await page.evaluate(() => window.__log); const b64 = await page.evaluate(() => (window.__stop ? window.__stop() : ''));
  const kinds = await page.evaluate((l) => Object.fromEntries(l.filter((x) => x[1] === '動き').map((x) => { const s = skillFxSpecOf(x[2]); return [x[2], [s && s.ms, s && s.hit]]; })), log);
  fs.writeFileSync(OUT + '.json', JSON.stringify({ a0p, log, kinds })); const video = page.video(); await ctx.close(); await browser.close(); server.close();
  const start = log.length ? log[0][0] : 0; log.sort((a, b) => a[0] - b[0]).forEach((x) => console.log(`${String(x[0] - start).padStart(6)}ms ${x[1]} ${x[2]}`));
  log.filter((x) => x[1] === '動き').forEach((m) => { const hit = kinds[m[2]][1]; const near = (k, re) => log.find((x) => x[1] === k && x[0] >= m[0] - 100 && x[0] < m[0] + 1300 && re.test(x[2])); const n = near('数字', /./), s = near('音', /hit|dodge|guard|zero|crit|attack/); const show = (x) => (x ? `${x[0] - m[0]}ms` : 'なし'); const lead = s && /hit3/.test(s[2]) ? 82 : 0; const bad = [n && n[0] - m[0], s && s[0] - m[0] + lead].some((v) => typeof v === 'number' && Math.abs(v - hit) > 80);
    console.log(`${bad ? 'NG' : 'OK'}: ${m[2]} 絵が当たる ${hit}ms / 数字 ${show(n)} / 音 ${s ? s[2] : ''} ${show(s)}`); if (bad) process.exitCode = 1; });
  if (errs.length) { console.log(`NG: エラー ${errs[0]}`); process.exitCode = 1; }
  const wav = path.join(tmp, 'a.webm'); if (b64) fs.writeFileSync(wav, Buffer.from(b64, 'base64'));
  require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', String((a0 - t0) / 1000), '-i', await video.path(), ...(b64 ? ['-i', wav, '-c:a', 'aac', '-b:a', '128k'] : []), '-vf', 'fps=30,format=yuv420p', '-c:v', 'libx264', '-crf', '26', '-shortest', OUT]);
  fs.rmSync(tmp, { recursive: true, force: true }); console.log(`動画: ${OUT}`);
})();
