#!/usr/bin/env node
// ビートクエストの演奏中に、レーン(台形)の上へ札が重なっていないかを実際のブラウザで測り、止め絵を撮る(社長 12/15「相手のライフでノーツを隠すのは完全アウト」)。
//   物語(第1話)・今週のボス・修行の場 × 縦 390×844・横 844×390 で、味方の番(攻撃)と敵の番(防ぐ)の演奏を開き、
//   演奏の場所 [data-rhythm-play-area] のレーンの台形(上端〜下端・rhythmProjectBoundary の外側の2本の線の間)と、
//   クエストが演奏の上に出す札(敵の札・技の帯・ここまでのダメージ・「演出を控えめに」の札・横向きボタン)の四角が重なれば NG。
//   ・叩いたときに跳ぶ玉と数字(.bqv-fx)は一瞬の物なので測らない(数字は敵の絵の上・レーンの外へ出す形で別に見る)
//   ・遊び方の案内(説明の吹き出し)は、説明中は曲とノーツを止めるので測らない
//   node tools/mode/beat-quest-lane-clear-shots.js [--out <フォルダ>] [--sizes 390x844,844x390] [--modes story,weekly,train] [--ko] [--turn] [--bgm] [--gate]
//   保存データ(mh_*)は撮るブラウザの中だけ。Supabase は空の返事
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const PORT = Number(argOf('--port', 8981));
const OUT = argOf('--out', '') ? path.resolve(argOf('--out', '')) : '';
const SIZES = String(argOf('--sizes', '390x844,844x390')).split(',').map((s) => s.split('x').map(Number));
const MODES = String(argOf('--modes', 'story,weekly,train')).split(',').filter(Boolean);
// --ko … 倒す番を撮る(②・社長 12/15)。遠征の最後の敵の体力を1にして攻撃し、倒した場面(数字 → 崩れる → 「撃破!」)を時刻ごとに撮り、
//   場面を見終えてから結果の画面へ進むか(前は決着と同時に結果の画面へ替わり、最後の一撃が出なかった)を確かめる
const KO = args.includes('--ko');
// --turn … 戦いの画面と演奏中(ポーズの窓)に横向きボタンがあるかを見て撮る(③)。ポーズの窓で押して横にし、再開しても演奏が続くか
const TURNBTN = args.includes('--turn');
// --bgm … 入口 → 装備 → 持ち物 → 装備 → 入口 で曲が替わらないか(④・社長 12/15「装備画面はそのままビートクエストのデフォルトの音楽のまま」)。
//   ゲームが鳴らそうとした曲のキー(preloadBGM・音が切れていても呼ばれる)を数える
const BGMCHK = args.includes('--bgm');
// --gate … 遊び方の説明(⑤・社長 12/15「まず説明して、そのあとに『叩いてみて』」)。第1話で味方の番と敵の番の演奏を開き、
//   説明が出ている間は曲が鳴っていない(__mhSongPlaying が偽のまま)・「次へ」で「叩いてみて！」が出て曲が始まるかを見る
const GATE = args.includes('--gate');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

// 演奏の上のクエストの札。ここに足した物はレーンに重なってはいけない
const OVERLAYS = '[data-beat-quest-band],[data-beat-quest-turn-band],[data-beat-quest-live],[data-rhythm-effect-cap-notice],[data-beat-quest-play-turn],[data-beat-quest-front] [data-beat-quest-hit-num]';

// ページの中で測る: 札の四角とレーンの台形が重なる所
const MEASURE = (sel) => {
  const area = document.querySelector('[data-rhythm-play-area]'); if (!area) return { err: '演奏の場所が無い' };
  // 横向きボタンで器を回しているときは、回した器の中の座標で測る(ゲームと同じ RHYTHM_VIEW_ROTATION.rectOf)
  const rect = (el) => (typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.rectOf ? RHYTHM_VIEW_ROTATION.rectOf(el) : el.getBoundingClientRect());
  const r = rect(area); const lanes = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
  const laneAt = (py) => { const yr = (py - r.top) / r.height; return [r.left + r.width * rhythmProjectBoundary(0, yr), r.left + r.width * rhythmProjectBoundary(lanes, yr)]; };
  const vis = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false; } return true; };
  const hits = [], seen = [];
  for (const el of document.querySelectorAll(sel)) {
    if (!vis(el)) continue; const b = rect(el); if (b.width < 2 || b.height < 2) continue;
    const name = [...el.attributes].map((a) => a.name).find((n) => n.startsWith('data-')) || el.className || el.tagName;
    seen.push(name);
    const top = Math.max(b.top, r.top), bot = Math.min(b.bottom, r.bottom); let worst = 0;
    for (let k = 0; k <= 12 && bot > top; k++) { const py = top + ((bot - top) * k) / 12; const [xl, xr] = laneAt(py); const ov = Math.min(b.right, xr) - Math.max(b.left, xl); if (ov > worst) worst = ov; }
    if (worst > 2) hits.push(`${name}(${Math.round(b.left)},${Math.round(b.top)} ${Math.round(b.width)}×${Math.round(b.height)} が ${Math.round(worst)}px)`);
  }
  return { hits, seen };
};

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  try {
    for (const [W, H] of SIZES) {
      for (const mode of MODES) {
        const tag = `${mode}-${W}x${H}`;
        const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, ...(KO && OUT ? { recordVideo: { dir: path.join(OUT, `video-${tag}`), size: { width: W, height: H } } } : {}) }); // --ko は場面を動画にも撮る(音なし・webm)
        const page = await ctx.newPage();
        const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
        await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
        await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
          if (sessionStorage.getItem('mh_check_seeded')) return;
          const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
          put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
          put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
          put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
          put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
          localStorage.setItem('mh_beat_quest_preview_proto', '1');
          put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2] }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
          put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'train', 'weekly'] });
        });
        await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
        await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
        if (GATE) await page.addInitScript(() => { if (sessionStorage.getItem('mh_check_seeded')) return; localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'drops', 'gear', 'element', 'train', 'weekly'] })); });
        await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
        const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
        await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
        for (let i = 0; i < 80; i++) {
          if (await page.locator('.mh-home-player').count()) break;
          await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
          await page.waitForTimeout(500);
        }
        for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
        const hookBgm = () => page.evaluate(() => { if (window.__bgmHooked) return; window.__bgmHooked = true; window.__bgm = []; for (const k of ['preloadBGM', 'playBGM', 'fadeToBGM']) { const o = Audio_[k]; Audio_[k] = (key, ...a) => { window.__bgm.push(key); return o(key, ...a); }; } });
        if (BGMCHK) await hookBgm();
        await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
        for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
        await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
        for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-quest]').count()); i++) await page.waitForTimeout(300);
        if (!BGMCHK) await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click()); // 曲を見るときは入口(RHYTHM_HUB)に留まる
        for (let i = 0; i < 40 && !(await page.locator(BGMCHK ? '[data-rhythm-hub-gear]' : '[data-beat-quest-start]').count()); i++) await page.waitForTimeout(300);
        await page.waitForTimeout(600);
        if (BGMCHK) {
          // 入口(RHYTHM_HUB)へ戻ってから測る
          for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-gear]').count()); i++) await page.waitForTimeout(300);
          await page.waitForTimeout(800);
          const hubKey = await page.evaluate(() => { const l = window.__bgm; return l[l.length - 1] || ''; });
          const seen = async (label, sel, click) => {
            await page.evaluate(() => { window.__bgm = []; });
            await page.evaluate((c) => document.querySelector(c)?.click(), click);
            for (let i = 0; i < 30 && !(await page.locator(sel).count()); i++) await page.waitForTimeout(300);
            await page.waitForTimeout(1200);
            const keys = await page.evaluate(() => [...new Set(window.__bgm)]);
            check(`${tag} ${label}: 入口の曲(${hubKey})のまま`, !!hubKey && keys.every((k) => k === hubKey), keys.join(',') || '(鳴らし直しなし)');
            if (OUT) await page.screenshot({ path: path.join(OUT, `bgm-${label}-${tag}.png`) });
          };
          check(`${tag} 入口の曲が分かる`, !!hubKey, `${hubKey}(ここまで: ${[...new Set(await page.evaluate(() => window.__bgm))].join('→')})`);
          await seen('装備', ':is([data-beat-quest-gear=loadout],[data-beat-quest-gear=board])', '[data-rhythm-hub-gear]');
          await seen('持ち物', '[data-beat-quest-gear="inv"]', '[data-beat-quest-gear-inv-open]');
          await seen('図鑑', '[data-beat-quest-gear="codex"]', '[data-beat-quest-gear-codex-open]');
          check(`${tag} 画面のエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / ').slice(0, 200));
          await ctx.close(); continue;
        }
        // 戦いを始める(入口のボタンと同じ関数。物語は第1話の始まりのお話を見たことにしてある)
        await page.evaluate(async (m) => {
          if (m === 'story' || m === 'story1') { const p = await beatQuestStoryBegin(m === 'story1' ? 1 : 3, 2); if (p === false) throw new Error('物語を始められない'); }
          else if (m === 'weekly') await beatQuestTurnBegin(2);
          else { const spot = Object.values(BEAT_QUEST_TRAIN_SPOTS).flat()[0]; await beatQuestTrainBegin(spot, 2); }
        }, GATE && mode === 'story' ? 'story1' : mode).catch((e) => check(`${tag} 戦いを始める`, false, String(e).slice(0, 120)));
        for (let i = 0; i < 16; i++) { if (!(await clickText('^(次へ|閉じる|とじる|OK|スキップ|▶)$'))) break; await page.waitForTimeout(300); }
        for (let i = 0; i < 40 && !(await page.locator('[data-beat-quest-attack],[data-beat-quest-guard]').count()); i++) {
          await clickText('^(次へ|閉じる|とじる|スキップ)$'); await page.waitForTimeout(300);
        }
        if (TURNBTN) {
          await page.waitForSelector('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]', { timeout: 30000 }).catch(() => {});
          await page.waitForTimeout(600);
          check(`${tag} 戦いの画面に横向きボタン`, await page.locator('[data-beat-quest-battle] [data-rhythm-orientation-toggle]').count() > 0);
          if (OUT) await page.screenshot({ path: path.join(OUT, `turn-battle-${tag}.png`) });
          await page.evaluate(() => (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]')).click());
          await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }).catch(() => {});
          await page.waitForTimeout(2500);
          await page.evaluate(() => document.querySelector('button[data-rhythm-pause],[data-rhythm-pause] button,button[aria-label="ポーズ"]')?.click());
          await page.waitForSelector('[data-rhythm-pause-menu]', { timeout: 8000 }).catch(() => {});
          await page.waitForTimeout(400);
          check(`${tag} 演奏中(ポーズの窓)に横向きボタン`, await page.locator('[data-rhythm-pause-orientation] [data-rhythm-orientation-toggle]').count() > 0);
          if (OUT) await page.screenshot({ path: path.join(OUT, `turn-pause-${tag}.png`) });
          await page.evaluate(() => document.querySelector('[data-rhythm-pause-orientation] [data-rhythm-orientation-toggle]').click());
          await page.waitForTimeout(1200);
          await page.evaluate(() => { const n = document.querySelector('[data-rhythm-orientation-note]'); if (n) n.click(); });
          await page.evaluate(() => document.querySelector('[data-rhythm-pause-resume]')?.click());
          await page.waitForTimeout(4500);
          const m = await page.evaluate(MEASURE, OVERLAYS);
          check(`${tag} 向きを替えて再開しても演奏が続き、レーンに札が重ならない`, !m.err && m.hits.length === 0, m.err || m.hits.join(' / '));
          if (OUT) await page.screenshot({ path: path.join(OUT, `turn-resumed-${tag}.png`) });
          check(`${tag} 画面のエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / ').slice(0, 200));
          await ctx.close(); continue;
        }
        if (KO) {
          // 遠征の最後の戦いにして、敵の体力を1にする(撮るブラウザの中だけ)。味方の番まで送る
          await page.evaluate(() => BEAT_QUEST_STORE.update((s) => { const b = s.battle; const last = b.run.foes.length - 1; return { battle: { ...b, foe: { ...b.foe, hp: 1 }, run: { ...b.run, step: last } } }; }));
          for (let i = 0; i < 8; i++) {
            await page.waitForTimeout(800);
            if (await page.locator('[data-beat-quest-attack]:not([disabled])').count()) break;
            await page.evaluate(() => beatQuestTurnIdle()); await page.waitForTimeout(2500);
            await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } })));
          }
          await page.evaluate(() => document.querySelector('[data-beat-quest-attack]:not([disabled])').click());
          await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }).catch(() => {});
          for (let i = 0; i < 120 && (await page.locator('[data-rhythm-play-area]').count()); i++) await page.waitForTimeout(250);
          const got = await page.waitForSelector('[data-beat-quest-scene-ko]', { timeout: 15000 }).then(() => true).catch(() => false);
          check(`${tag} 倒した番に「撃破!」の場面が出る`, got);
          const t0 = Date.now();
          for (const [ms, nm] of [[1500, 'num'], [2250, 'fall'], [3000, 'stamp']]) { await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0))); if (OUT) await page.screenshot({ path: path.join(OUT, `ko-${nm}-${tag}.png`) }); }
          const during = await page.evaluate(() => !document.querySelector('[data-beat-quest-run-result],[data-beat-quest-result]') && !!document.querySelector('[data-beat-quest-scene-ko]'));
          check(`${tag} 場面の途中で結果の画面に替わらない`, during);
          await page.waitForTimeout(1500);
          const after = await page.evaluate(() => ({ scene: !!document.querySelector('[data-beat-quest-scene]'), battle: !!document.querySelector('[data-beat-quest-battle]') }));
          check(`${tag} 場面のあとは結果の画面へ進む`, !after.scene && !after.battle, JSON.stringify(after));
          if (OUT) await page.screenshot({ path: path.join(OUT, `ko-result-${tag}.png`) });
          check(`${tag} 画面のエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / ').slice(0, 200));
          await ctx.close(); continue;
        }
        // 味方の番と敵の番の両方を見る。先に来た方を叩き、戻ったら次の番(別の側)を叩く
        const done = new Set();
        for (let turn = 0; turn < 4 && done.size < 2; turn++) {
          await page.waitForSelector('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]', { timeout: 30000 }).catch(() => {});
          await page.waitForTimeout(500);
          const side = await page.evaluate(() => (document.querySelector('[data-beat-quest-attack]:not([disabled])') ? 'ally' : document.querySelector('[data-beat-quest-guard]') ? 'foe' : ''));
          if (!side) { check(`${tag} 番のボタンが出る`, false); break; }
          if (done.has(side)) { // 同じ側が続いたら、譜面なしで送る(ためる / 何もしない)
            await page.evaluate((s) => (s === 'ally' ? beatQuestTurnRest() : beatQuestTurnIdle()), side); await page.waitForTimeout(2500); continue;
          }
          await page.evaluate(() => (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]')).click());
          await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }).catch(() => {});
          if (GATE) {
            const id = await page.waitForSelector('[data-beat-quest-play-gate-next]', { timeout: 15000 }).then(() => page.evaluate(() => document.querySelector('[data-beat-quest-play-gate]').getAttribute('data-beat-quest-play-gate'))).catch(() => '');
            check(`${tag} ${side}: 演奏の頭に説明が出る`, !!id, id);
            await page.waitForTimeout(2500);
            const still = await page.evaluate(() => !window.__mhSongPlaying && !!document.querySelector('[data-beat-quest-play-gate-next]'));
            check(`${tag} ${side}: 説明中(2.5秒)は曲もノーツも始まらない`, still);
            if (OUT) await page.screenshot({ path: path.join(OUT, `gate-${side}-${tag}.png`) });
            await page.evaluate(() => document.querySelector('[data-beat-quest-play-gate-next]').click());
            await page.waitForTimeout(350);
            const go = await page.evaluate(() => !!document.querySelector('[data-beat-quest-play-gate-go]'));
            if (OUT) await page.screenshot({ path: path.join(OUT, `gate-go-${side}-${tag}.png`) });
            const started = await page.waitForFunction(() => window.__mhSongPlaying, null, { timeout: 5000 }).then(() => true).catch(() => false);
            check(`${tag} ${side}: 「次へ」で「叩いてみて！」が出て曲が始まる`, go && started, `叩いてみて=${go} 曲=${started}`);
          }
          await page.waitForFunction(() => document.querySelector('[data-beat-quest-band]'), null, { timeout: 15000 }).catch(() => {});
          await page.waitForTimeout(2200);
          const m = await page.evaluate(MEASURE, OVERLAYS);
          if (m.err) check(`${tag} ${side} 演奏が開く`, false, m.err);
          else check(`${tag} ${side === 'ally' ? '味方の番' : '敵の番'}: レーンに重なる札が無い`, m.hits.length === 0, m.hits.length ? m.hits.join(' / ') : `見た札 ${m.seen.length}(${[...new Set(m.seen)].join('・')})`);
          if (OUT) await page.screenshot({ path: path.join(OUT, `lane-${side}-${tag}.png`) });
          done.add(side);
          // 技の譜面(約20秒)が終わって戦いの画面へ戻るまで待つ(叩かないので全部 MISS。2番ぶんなので負けない)
          for (let i = 0; i < 120 && (await page.locator('[data-rhythm-play-area]').count()); i++) await page.waitForTimeout(500);
          for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-battle]').count()); i++) await page.waitForTimeout(300);
          await page.waitForTimeout(1500);
          for (let i = 0; i < 6; i++) { await page.evaluate(() => { const t = document.querySelector('[data-beat-quest-total],[data-beat-quest-scene]'); if (t) t.click(); }); await page.waitForTimeout(500); }
        }
        check(`${tag} 画面のエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / ').slice(0, 200));
        await ctx.close();
      }
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
