#!/usr/bin/env node
// ビートクエストの28体の武器の技の場面を、本物の戦いの画面でまとめて撮る(公開の印は、撮るブラウザの中だけで入れる)。先に node tools/build.js
//   node tools/mode/beat-quest-arm-all-shots.js --out <dir> --list Golem:hammer1:1,Pixie:staff1:4 [--size 390x844] [--at -500,-200,0,120,350,700] [--jobs 3] [--scale 1]
//     --list … 種族:武器+系統:技ランク。「種族:*」で、その種族の持てる武器の攻める技を全部(ランク1〜4)/「種族:*:4」でランク4だけ
//     --pick … 相棒選びの画面を撮り、28体の紹介の1行が収まるかを見る(--size 320x568 など)
//     --dens 3 … 舞台を3倍の細かさで焼く(付け根の拡大を見る時)
//     --uniq … 同じ動きは1回だけ撮る / --film … 1コマ(1/30秒)ずつ続けて撮り、segs.json を書く(動画にするのは beat-quest-wield-film.py)/ --ep 話 / --down 味方1体だけ
//   1技 = 1枚の横に並べた写真。list.json に、技の名前・動き・エラー・面に入らなかった絵
// 戦いの作り方と保存の下ごしらえは beat-quest-wield-shots.js と同じ物を読む。保存は撮るブラウザの中だけ・通信は止める
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, has = (k) => A.includes(k);
const OUT = path.resolve(opt('--out', '.')), [W, H] = opt('--size', '390x844').split('x').map(Number), AT = opt('--at', '-500,-200,0,120,350,700').split(',').map(Number), JOBS = Number(opt('--jobs', 3)), EP = Number(opt('--ep', 1)), FILM = has('--film'); fs.mkdirSync(OUT, { recursive: true });
const SRC = fs.readFileSync(path.join(__dirname, 'beat-quest-wield-shots.js'), 'utf8'), cut = (a, b) => SRC.slice(SRC.indexOf(a), SRC.indexOf(b)), { INIT, BATTLE, MIME } = Function(`${cut('const MIME', 'const INIT')}${cut('const INIT', '// 1戦を作る')}${cut('const BATTLE', '(async () => {')};return { INIT, BATTLE, MIME };`)();
const TIER = [1, 5, 9, 13]; // 装備ランク4つごとに技ランクが1つ上がる(39-beat-quest-arm.jsx の beatQuestArmRankTech)
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [], done = [];
  const boot = async () => {
    const page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: Number(opt('--scale', 1)), hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(); page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await page.route(/^https?:\/\/(?!localhost)/, (r) => (/supabase/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); await page.addInitScript((d) => { window.__mhBeatQuestAll31 = true; if (d) window.__MSX_BOUT_D = d; }, Number(opt('--dens', 0))); await page.addInitScript(INIT); if (has('--down')) await page.addInitScript(() => { window.__down = true; }); await page.clock.install();
    await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(250); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForSelector('[data-beat-quest-title-continue]:not([disabled]), [data-rhythm-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-beat-quest-title-continue]')?.click()); await page.waitForSelector('[data-rhythm-hub]', { timeout: 30000 }); await page.waitForTimeout(900); await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await page.waitForTimeout(300);
    await page.evaluate(() => { const M = new Map(); window.__css = (dt) => { for (const a of document.getAnimations()) { let m = M.get(a); if (m === undefined) { m = Number(a.currentTime) || 0; try { a.pause(); } catch (e) {} } else m += dt * (a.playbackRate || 1); M.set(a, m); try { a.currentTime = m; } catch (e) {} } }; });
    return page;
  };
  const p0 = await boot(), seen = new Set();
  if (has('--pick')) { // 相棒選びの画面(31体)。1体ずつ選び、紹介の1行が枠に収まるかを数える
    const big = await p0.evaluate(async () => { BEAT_QUEST_STARTER_ASK.set(() => {}); const wait = (ms) => new Promise((r) => setTimeout(r, ms)); await wait(300); return document.querySelectorAll('[data-beat-quest-starter-card]').length; }); await p0.waitForTimeout(900); await p0.mouse.click(W / 2, H * 0.03); await p0.waitForTimeout(600); await p0.addStyleTag({ content: '[data-event-story]{display:none!important}' }); const out = [];
    for (const sp of await p0.evaluate(() => [...document.querySelectorAll('[data-beat-quest-starter-card]')].map((e) => e.dataset.beatQuestStarterCard))) { await p0.evaluate((x) => document.querySelector(`[data-beat-quest-starter-card="${x}"]`).click(), sp); await p0.waitForTimeout(60); out.push(await p0.evaluate((x) => { const t = document.querySelector('[data-beat-quest-starter-trait]'), g = document.querySelector('[data-beat-quest-starter-go]'); if (!t) return [x, '紹介の行が無い']; const r = t.getBoundingClientRect(), b = t.closest('.mhbqs-ft').getBoundingClientRect(), q = document.createRange(); q.selectNodeContents(t); const w = q.getBoundingClientRect(), G = g.getBoundingClientRect(); return [x, w.right <= b.right - 4 && w.left >= b.left && G.bottom <= innerHeight && G.top >= r.bottom ? '' : `はみ出し ${Math.round(w.right)}/${Math.round(b.right)} 下${Math.round(G.bottom)}/${innerHeight}`]; }, sp)); if (/^(Mocchi|Monol|MelWhip|Eiki)$/.test(sp)) await p0.screenshot({ path: path.join(OUT, `pick-${W}x${H}-${sp}.jpg`), type: 'jpeg', quality: 88 }); }
    const NG = out.filter((v) => v[1]); console.log(`相棒選び ${W}x${H}: ${big}体・はみ出し ${NG.length}`, NG.map((v) => v.join(' ')).join(' / '), errs.length ? errs : ''); await br.close(); srv.close(); process.exitCode = NG.length || errs.length || big !== 31 ? 1 : 0; return;
  }
  // 一覧を、撮る行 [種族, 武器, 系統, 技ランク, 技の名前, 動き] に直す
  let rows = await p0.evaluate((L) => L.flatMap((s) => { const [sp, key, rank] = s.split(':'), T = BEAT_QUEST_ARM_TRIAL[sp]; return Object.keys(T).filter((k) => (key === '*' ? beatQuestArmCan(sp, k.slice(0, -1)) : k === key)).flatMap((k) => [1, 2, 3, 4].filter((r) => (!rank || Number(rank) === r) && T[k][r + 1][1] > 0).map((r) => { const nm = T[k][r + 1][0], v = beatQuestBoutMoveOf(sp, nm, false, ''); return [sp, k.slice(0, -1), Number(k.slice(-1)), r, nm, v ? v[1] : '']; })); }), opt('--list', '').split(','));
  if (has('--uniq')) rows = rows.filter(([sp, , , , , mv]) => !seen.has(`${sp}/${mv}`) && seen.add(`${sp}/${mv}`)); console.log(`${rows.length}技`);
  const job = async (page, q) => {
    for (let x = q.shift(); x; x = q.shift()) {
      const [sp, form, line, rank, nm, mv] = x, tag = `${sp}-${form}${line}-${rank}`, dir = path.join(OUT, FILM ? tag : `_${tag}`); fs.mkdirSync(dir, { recursive: true }); let n = 0; const shot = () => page.screenshot({ path: path.join(dir, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: FILM ? 90 : 82 });
      const seg = { sc: 'tech', from: 0, hit: -1 }, row = { tag, sp, 技: nm, 動き: mv };
      const id = await page.evaluate(BATTLE, [[[sp, `${form}${line > 1 ? `@${line}` : ''}`], ['Tiger', 'sword'], ['Suezo', 'staff']], TIER[rank - 1], EP, 'ally', 'wa', true]);
      await page.waitForTimeout(700); await page.waitForFunction(() => { const l = [...document.querySelectorAll('.bqp-allies img')]; return l.length && l.every((e) => e.complete && e.naturalWidth > 1); }, null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(300);
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 700))); const step = async (ms) => { await page.clock.runFor(ms); await page.evaluate((m) => window.__css(m), ms); };
      if (FILM) { await page.evaluate(() => { window.__se = []; Audio_.fgPlaySeFile = (f, o) => { if (!o || !o.wanted || o.wanted()) window.__se.push([performance.now(), f, (o && o.db) || 0, (o && o.rate) || 1]); return Promise.resolve({ stop() {} }); }; }); }
      await page.evaluate((i) => { window.__hit = 0; void beatQuestTurnDone({ judgments: { MARVELOUS: 28, GREAT: 6, MISS: 6 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId: i }); }, id);
      const at = () => page.evaluate(() => [performance.now(), window.__hit, !!document.querySelector('.bqbout'), !!document.querySelector('.bqbout-still .fig'), BEAT_QUEST_BOUT.lack]);
      if (FILM) { const tf = []; let on = 0; for (let i = 0; i < 230; i++) { await step(i % 3 === 2 ? 34 : 33); if (!on) await page.waitForTimeout(20); const s = await at(); if (s[4] && s[4].length) row.入らない絵 = s[4].join(' '); if (s[1] < 0) { row.NG = '舞台で描けていない'; break; } if (s[2] || (s[3] && tf.length < 6)) { tf.push(s[0]); await shot(); if (s[2]) on = 1; if (s[1] > 0 && seg.hit < 0 && s[0] >= s[1]) seg.hit = n - 1; } else if (on) break; }
        seg.to = n; seg.se = (await page.evaluate(() => window.__se)).map(([t, ...z]) => { let k = tf.findIndex((v) => v >= t); if (k < 0) k = tf.length - 1; return [k - (tf[k] - t) / 33.33, ...z]; }); fs.writeFileSync(path.join(dir, 'segs.json'), JSON.stringify([seg]));
      } else { let hit = 0; for (let i = 0; i < 120 && !hit; i++) { await step(33); await page.waitForTimeout(20); hit = (await at())[1]; }
        if (!(hit > 0)) row.NG = '舞台で描けていない'; else { let t = await page.evaluate(() => performance.now()); for (const a of AT) { while (t < hit + a - 1) { const m = Math.max(1, Math.min(33, Math.round(hit + a - t))); await step(m); t += m; } await shot(); } const l = (await at())[4]; if (l && l.length) row.入らない絵 = l.join(' '); await step(2500);
          execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '%05d.jpg'), '-frames:v', '1', '-vf', `tile=${AT.length}x1`, '-q:v', '4', path.join(OUT, `${tag}.jpg`)]); } fs.rmSync(dir, { recursive: true, force: true }); }
      await page.clock.resume(); await page.waitForTimeout(150); done.push(row); if (row.NG || row.入らない絵) console.log(JSON.stringify(row));
    }
  };
  const q = [...rows], n = Math.min(JOBS, rows.length); await Promise.all(Array.from({ length: n }, async (_, i) => job(i ? await boot() : p0, q)));
  fs.writeFileSync(path.join(OUT, 'list.json'), JSON.stringify(done, null, 1)); console.log(`${done.length}技・NG ${done.filter((r) => r.NG).length}・入らない絵 ${done.filter((r) => r.入らない絵).length}`, errs.length ? [...new Set(errs)].slice(0, 5) : 'エラー0'); await br.close(); srv.close(); process.exitCode = errs.length || done.some((r) => r.NG) ? 1 : 0;
})();
