#!/usr/bin/env node
// 見本の道具: 武器の見た目を別の種類に替えた時の技を、本物の戦いの画面で撮る(撮るブラウザの中だけで差し替える。ゲームの中身は変えない)
//   node film.js --out <dir> --rows Tiger:katana1:2:bow:9:a,… [--jobs 4] [--scale 1] [--dens 3] [--at 当たりから何ms,…(動画でなく止め絵)]
//     1行 = 種族:本当の武器+系統:技ランク:見た目の種類:見た目の装備ランク:案(o 元のまま / a 技の動きは本当の武器・持つ絵だけ替える / i 見た目の種類の動き)
//   作り方は tools/mode/beat-quest-arm-all-shots.js と同じ。違うのは、差し替えの2か所(★)だけ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..'), A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; }, has = (k) => A.includes(k);
const OUT = path.resolve(opt('--out', '.')), [W, H] = opt('--size', '390x844').split('x').map(Number), AT = opt('--at', '-500,-200,0,120,350,700').split(',').map(Number), JOBS = Number(opt('--jobs', 3)), EP = Number(opt('--ep', 1)), FILM = has('--film'); fs.mkdirSync(OUT, { recursive: true });
const SRC = fs.readFileSync(path.join(ROOT, 'tools/mode/beat-quest-wield-shots.js'), 'utf8'), cut = (a, b) => SRC.slice(SRC.indexOf(a), SRC.indexOf(b)), { INIT, BATTLE, MIME } = Function(`${cut('const MIME', 'const INIT')}${cut('const INIT', '// 1戦を作る')}${cut('const BATTLE', '(async () => {')};return { INIT, BATTLE, MIME };`)();
const TIER = [1, 5, 9, 13]; // 装備ランク4つごとに技ランクが1つ上がる(39-beat-quest-arm.jsx の beatQuestArmRankTech)
(async () => {
  // ★1 案イだけ: 振り付けを、見た目の種類の表から引く
  const KEY = 'beatQuestBoutMoveOf(o.sp, o.tech, !ally, b.foe.look)', GAME = fs.readFileSync(path.join(ROOT, 'monster-hero/game-system.compiled.js'), 'utf8').replace(KEY, `(ally && window.__look && window.__look.move && /^wa:/.test(String(last.id)) ? beatQuestBoutMoveOf(o.sp, window.__look.move, false, b.foe.look) : ${KEY})`); if (!GAME.includes('window.__look.move')) throw new Error('差し替える所が見つからない');
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); if (/game-system\.compiled\.js$/.test(f)) return r.end(GAME); fs.createReadStream(f).pipe(r); }).listen(0);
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
  const rows = opt('--rows', '').split(',').filter(Boolean).map((r) => { const [sp, key, rank, lf, lt, plan] = r.split(':'); return [sp, key.slice(0, -1), Number(key.slice(-1)), Number(rank), lf, Number(lt), plan]; }), p0 = await boot();
  const job = async (page, q) => {
    for (let x = q.shift(); x; x = q.shift()) {
      const [sp, form, line, rank, lf, lt, plan] = x, tag = `${sp}-${form}${line}-${rank}-${lf}-${plan}`, dir = path.join(OUT, FILM ? tag : `_${tag}`); fs.mkdirSync(dir, { recursive: true }); let n = 0; const shot = () => page.screenshot({ path: path.join(dir, `${String(n++).padStart(5, '0')}.jpg`), type: 'jpeg', quality: FILM ? 90 : 82 });
      // ★2 手に持つ絵の差し替え(案ア・イとも)。本体に入れる時も、替えるのは BEAT_QUEST_WIELD.begin の中の [種類, 絵] だけ
      const [nm, mv] = await page.evaluate(([sp, form, line, rank, lf, lt, plan]) => {
        const T = BEAT_QUEST_ARM_TRIAL[sp][`${form}${line}`], nm = T[rank + 1][0], M = BEAT_QUEST_ARM_MOTION[sp], own = beatQuestBoutMoveOf(sp, nm, false, ''), name = plan === 'i' ? (M[`${lf}1`] || M[lf] || M.default)[rank - 1] : '', mv = plan === 'i' ? beatQuestBoutMoveOf(sp, name, false, '') : own;
        window.__look = plan === 'o' ? null : { sp, form: lf, art: BQG_WEAPON_ART[lf][lt - 1], move: name }; if (!window.__begin0) { const f = window.__begin0 = BEAT_QUEST_WIELD.begin; BEAT_QUEST_WIELD.begin = function (m, ...r) { f.call(this, m, ...r); const L = window.__look; if (L && m.sp === L.sp && m.wield && m.wield.by['wa:a0']) m.wield.by = { ...m.wield.by, 'wa:a0': [L.form, L.art] }; }; }
        return [nm, mv ? mv[1] : '']; }, x);
      const seg = { sc: 'tech', from: 0, hit: -1 }, row = { tag, sp, 技: nm, 動き: mv };
      const id = await page.evaluate(BATTLE, [[[sp, `${form}${line > 1 ? `@${line}` : ''}`], ...[['Mocchi', 'hammer'], ['Tiger', 'sword'], ['Suezo', 'staff']].filter(([k]) => k !== sp) /* 味方は、残りの2体 */], TIER[rank - 1], EP, 'ally', 'wa', true]);
      await page.waitForTimeout(700); await page.waitForFunction(() => { const l = [...document.querySelectorAll('.bqp-allies img')]; return l.length && l.every((e) => e.complete && e.naturalWidth > 1); }, null, { timeout: 20000 }).catch(() => {}); await page.waitForTimeout(300);
      await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now() + 700))); const step = async (ms) => { await page.clock.runFor(ms); await page.evaluate((m) => window.__css(m), ms); };
      if (FILM) { await page.evaluate(() => { window.__se = []; Audio_.fgPlaySeFile = (f, o) => { if (!o || !o.wanted || o.wanted()) window.__se.push([performance.now(), f, (o && o.db) || 0, (o && o.rate) || 1]); return Promise.resolve({ stop() {} }); }; }); }
      await page.evaluate((i) => { window.__hit = 0; void beatQuestTurnDone({ judgments: { MARVELOUS: 28, GREAT: 6, MISS: 6 }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId: i }); }, id);
      const at = () => page.evaluate(() => [performance.now(), window.__hit, !!document.querySelector('.bqbout'), !!document.querySelector('.bqbout-still .fig'), BEAT_QUEST_BOUT.lack]);
      if (FILM) { const tf = []; let on = 0; for (let i = 0; i < 230; i++) { await step(i % 3 === 2 ? 34 : 33); if (!on) await page.waitForTimeout(20); const s = await at(); if (s[4] && s[4].length) row.入らない絵 = s[4].join(' '); if (s[1] < 0) { row.NG = '舞台で描けていない'; break; } if (s[2] || (s[3] && tf.length < 6)) { tf.push(s[0]); await shot(); if (s[2]) on = 1; if (s[1] > 0 && seg.hit < 0 && s[0] >= s[1]) seg.hit = n - 1; } else if (on) break; }
        seg.to = n; seg.se = (await page.evaluate(() => window.__se)).map(([t, ...z]) => { let k = tf.findIndex((v) => v >= t); if (k < 0) k = tf.length - 1; return [k - (tf[k] - t) / 33.33, ...z]; }); fs.writeFileSync(path.join(dir, 'segs.json'), JSON.stringify([seg]));
      } else { let hit = 0; for (let i = 0; i < 120 && !hit; i++) { await step(33); await page.waitForTimeout(20); hit = (await at())[1]; }
        if (!(hit > 0)) row.NG = '舞台で描けていない'; else { let t = await page.evaluate(() => performance.now()); for (const a of AT) { while (t < hit + a - 1) { const m = Math.max(1, Math.min(33, Math.round(hit + a - t))); await step(m); t += m; } await shot(); } const l = (await at())[4]; if (l && l.length) row.入らない絵 = l.join(' '); await step(2500);
          if (!has('--keep')) /* --keep … 1枚ずつ _<名前>/ に残す(拡大して見る時) */ execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, '%05d.jpg'), '-frames:v', '1', '-vf', `tile=${AT.length}x1`, '-q:v', '4', path.join(OUT, `${tag}.jpg`)]); } if (!has('--keep')) fs.rmSync(dir, { recursive: true, force: true }); }
      await page.clock.resume(); await page.waitForTimeout(150); done.push(row); if (row.NG || row.入らない絵) console.log(JSON.stringify(row));
    }
  };
  const q = [...rows], n = Math.min(JOBS, rows.length); await Promise.all(Array.from({ length: n }, async (_, i) => job(i ? await boot() : p0, q)));
  fs.writeFileSync(path.join(OUT, 'list.json'), JSON.stringify(done, null, 1)); console.log(`${done.length}技・NG ${done.filter((r) => r.NG).length}・入らない絵 ${done.filter((r) => r.入らない絵).length}`, errs.length ? [...new Set(errs)].slice(0, 5) : 'エラー0'); await br.close(); srv.close(); process.exitCode = errs.length || done.some((r) => r.NG) ? 1 : 0;
})();
