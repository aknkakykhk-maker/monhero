#!/usr/bin/env node
// ビートラッシュを本物の画面で始めて、自動で叩かせて撮る(ビートクエスト・r1223-390)。あわせて、レーンに札が重ならない・自己ベストに入らない・途中でやめたら何も残らないを確かめる。
//   node tools/mode/beat-quest-rush-shots.js [--out <フォルダ>] [--size 390x844] [--no 10] [--song lamia] [--diff HARD] [--at 9,20,40] [--port 8991] [--end]
//   --result … 演奏せずに、終えた形を作って結果の画面だけを撮る(普通・弱い話で減った時・受け取りに失敗した時)。1体目は染めた子
//   --perf rush|plain … 同じ曲をラッシュ / ふつうの演奏で叩かせ、10〜45秒のメインスレッドの仕事と重いコマを出す(重さの比べ。ほかの重い処理と同時に回さない)
//   --end … 曲の終わり近くまで飛ばさずに待って、結果の画面まで見る(曲の長さだけかかる)。付けない時は途中でやめる所まで
//   保存データ(mh_*)は撮るブラウザの中だけ。Supabase は空の返事
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const { installPlayer } = require(path.join(ROOT, 'tools/playbot/scenarios/rhythm.js')), { touchInputSource } = require(path.join(ROOT, 'tools/playbot/lib/touch-input.js'));
const args = process.argv.slice(2), arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = arg('--out', ''), [W, H] = arg('--size', '390x844').split('x').map(Number), NO = Number(arg('--no', 10)), SONG = arg('--song', ''), DIFF = arg('--diff', 'HARD'), AT = arg('--at', '9,20,40').split(',').map(Number), PORT = Number(arg('--port', 8991)), END = args.includes('--end'), RESULT = args.includes('--result'), PERF = arg('--perf', '');
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.json': 'application/json', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' };
const MEASURE = () => {
  const area = document.querySelector('[data-rhythm-play-area]'), rect = (el) => RHYTHM_VIEW_ROTATION.rectOf(el), r = rect(area), out = [];
  for (const el of document.querySelectorAll('.bqr-nm,.bqr-st i,.bqr-k,.bqr-cells i,.bqr-wait span:not(.now),.bqr-ko')) { const b = rect(el); if (b.width < 2) continue; let worst = 0;
    for (let k = 0; k <= 12; k++) { const y = (b.top + (b.height * k) / 12 - r.top) / r.height; if (y < 0 || y > 1) continue; worst = Math.max(worst, Math.min(b.right, r.left + r.width * rhythmProjectBoundary(RHYTHM_LANE_COUNT, y)) - Math.max(b.left, r.left + r.width * rhythmProjectBoundary(0, y))); }
    if (worst > 2) out.push(`${el.className || el.parentElement.className} ${Math.round(worst)}px`); }
  return out;
};
(async () => {
  const { chromium } = require('playwright');
  const server = await new Promise((ok) => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT, () => ok(s)); });
  const TAG = `--mh-rush-perf=${process.pid}`, browser = await chromium.launch({ args: [TAG, '--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  // 描く側(GPU プロセス)が使った CPU の秒。起動の印から親をたどって、この実行のブラウザだけを見る
  const drawSec = () => { let t = 0; const st = {}; for (const p of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x))) { try { const a = fs.readFileSync(`/proc/${p}/stat`, 'utf8'), z = a.slice(a.lastIndexOf(')') + 2).split(' '); st[p] = { up: z[1], cpu: (Number(z[11]) + Number(z[12])) / 100, cmd: fs.readFileSync(`/proc/${p}/cmdline`, 'utf8') }; } catch (_) { /* もう終わった */ } }
    const mine = (p) => { for (let q = p, n = 0; st[q] && n < 6; q = st[q].up, n++) if (st[q].cmd.includes(TAG)) return true; return false; }; for (const p of Object.keys(st)) if (st[p].cmd.includes('--type=gpu-process') && mine(p)) t += st[p].cpu; return t; };
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), page = await ctx.newPage(), errors = []; page.on('console', (m) => { if (m.text().startsWith('REJ')) console.log(m.text()); }); page.on('pageerror', (e) => errors.push(`${e && e.name} ${e && e.message} ${String(e && e.stack).slice(0, 200)}`));
    const cdp = await ctx.newCDPSession(page); await cdp.send('Runtime.enable'); cdp.on('Runtime.exceptionThrown', (e) => { const d = e.exceptionDetails; console.log('例外', Math.round(performance.now()), d.text, JSON.stringify(d.exception).slice(0, 300), (d.stackTrace ? d.stackTrace.callFrames : []).slice(0, 4).map((c) => `${c.functionName}@${c.url.split('/').pop()}:${c.lineNumber}:${c.columnNumber}`).join(' ')); });
    const shot = (n) => (OUT ? page.screenshot({ path: path.join(OUT, `rush-${n}-${W}x${H}.png`) }) : null);
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    // 重さは毎晩の比べ(rhythm-perf-gate.js)と同じ条件: WebGL・絵を描く命令は空(この環境は絵を CPU で描くため)。--draw を付けると本当に描く
    await page.addInitScript((g) => { window.__mhBeatQuestFull = true; window.__gl = g; }, !!process.env.GL); if (PERF) { const g = fs.readFileSync(path.join(__dirname, 'rhythm-perf-gate.js'), 'utf8'), m = /const NORASTER = `([\s\S]*?)`;/.exec(g); if (!m) throw new Error('絵を空にする部分が見つからない'); if (!args.includes('--draw')) await page.addInitScript(m[1]); await page.addInitScript(() => localStorage.setItem('mh_rhythm_canvas_v1', JSON.stringify('webgl'))); }
    await page.addInitScript((cleared) => {
      window.__mhTestHooks = window.__mhTestHooks || {}; window.addEventListener('unhandledrejection', (e) => console.log('REJ', performance.now() | 0, e.reason && e.reason.constructor && e.reason.constructor.name, String(e.reason && (e.reason.stack || e.reason.message || JSON.stringify(e.reason))).slice(0, 500))); if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_first_battle_done_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); localStorage.setItem('mh_beat_quest_preview_proto', '1');
      put('mh_quick_clears_Normal', 20); if ("X" && window.__gl) localStorage.setItem('mh_rhythm_canvas_v1', 'webgl'); /* 遠征の行き先が1つある形(「遠征 ◯周ぶん」の札が出る) */ put('mh_beat_quest_story_v2', { v: 1, started: cleared, cleared }); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
    }, Array.from({ length: 10 }, (_, i) => i + 1));
    for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await page.addInitScript(s);
    await page.addInitScript(() => sessionStorage.setItem('mh_check_seeded', '1'));
    const press = (src) => page.evaluate((x) => { const rx = new RegExp(x), b = [...document.querySelectorAll('button')].find((e) => e.offsetParent && !e.disabled && rx.test((e.innerText || '').replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; }, src);
    const until = async (sel, ms = 12000) => { await page.waitForSelector(sel, { timeout: ms, state: 'attached' }); };
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80 && !(await page.locator('.mh-home-player').count()); i++) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 500 }).catch(() => {}); await page.waitForTimeout(300); }
    for (let i = 0; i < 16; i++) { if (!(await press('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(300); }
    const tap = (sel) => page.evaluate((x) => document.querySelector(x)?.click(), sel);
    await tap('[data-home-fac="rhythm"]'); await until('[data-rhythm-mode-hub]'); await tap('[data-rhythm-mode-hub]'); await until('[data-rhythm-hub-quest]'); await tap('[data-rhythm-hub-quest]'); await until('[data-beat-quest-start]');
    // 武器を持たせて Lv を上げる(このブラウザの中だけ)
    await page.evaluate(async () => { await BEAT_QUEST_STORE.update((s) => { const items = ['hammer', 'katana', 'bow', 'spear', 'axe', 'bell'].map((form, i) => ({ uid: `shot${i}`, form, rarity: 'R', tier: 1, plus: 5, dup: 0 })), arms = beatQuestNormalizeArms({ items }), armWield = {}; let exp = 0; for (let l = 1; l < 10; l++) exp += beatQuestExpToNext(l); const members = s.party.members.map((m, i) => ({ ...m, exp: exp + i * 260 })); members.forEach((m, i) => { armWield[beatQuestMemberKey(m)] = [`shot${i}`, `shot${i + 3}`, null, null]; }); return { arms, armWield, party: beatQuestNormalizeParty({ ...s.party, members, look: { ...(s.party.look || {}), [beatQuestMemberKey(members[0])]: { name: 'あおもち', colors: ['blue', 'gold', 'red'] } } }) }; }); });
    // 落ちる物を渡す側の代わり(見本の数)。呼ばれた回数と seed を数える
    await page.evaluate(() => { window.__settle = []; BEAT_QUEST_RUSH_GO.settle = async (run) => { window.__settle.push(run); if (window.__settleFail) throw new Error('保存できない'); const low = run.no < 9; return { got: [{ uid: 'g1', form: low ? 'katana' : 'hammer', rarity: low ? 'U' : 'R', tier: 1, plus: 0, dup: 0 }, { uid: 'g2', form: low ? 'whip' : 'claw', rarity: low ? 'N' : 'U', tier: 1, plus: 0, dup: 0 }], shard: 11, mats: low ? { straw: 6, vane: 2 } : { stone: 4, rock: 1 }, ticket: 1, exp: low ? 9 : 55, common: low ? 9 : 55, fade: low ? 0.2 : 1, best: !low }; }; });
    if (RESULT) {
      const make = (no, fail) => page.evaluate(async ([n, f]) => { window.__settleFail = f; const song = RHYTHM_SONGS.find((x) => x.songId === 'lamia') || RHYTHM_SONGS[0], d = RHYTHM_PLAY_DIFFICULTIES.find((x) => x.id === 'HARD'), c = beatQuestRushConfig(n, song, d); for (let i = 0; i < c.quest.rush.notes; i++) beatQuestRushOnJudge(c.quest, i % 5 ? 'MARVELOUS' : 'MISS', false); await beatQuestRushDone({}, c.quest); return c.quest.rush.kills.length; }, [no, fail]);
      // クエストの画面を出て(物語の地図なら先に閉じて)入り直すと、終えたばかりの結果が開く
      const open = async () => { for (let i = 0; i < 14 && !(await page.locator('[data-rhythm-hub-quest]').count()); i++) { await press('^(← ?)?(クエストへ|入口へ|ビートクエストへ|戻る)'); await page.waitForTimeout(400); } await tap('[data-rhythm-hub-quest]'); await until('[data-bqrr]'); };
      for (const [no, fail, name] of [[NO, false, 'result'], [5, false, 'result-low'], [NO, true, 'result-fail']]) {
        console.log(name, await make(no, fail), '体'); await open(); await until('[data-bqrr=ready]'); check(`${name} 絵がそろってから開く`, await page.evaluate(() => { const l = [...document.querySelectorAll('[data-bqrr] img')]; return l.length > 6 && l.every((x) => x.complete && x.getAttribute('src') !== BEAT_QUEST_BLANK_IMG); })); if (name === 'result') await shot('result-open'); await page.waitForTimeout(500); if (name === 'result') await shot('result-mid'); await page.waitForTimeout(2200); await shot(name);
        const over = await page.evaluate(() => [...document.querySelectorAll('[data-bqrr] button,[data-bqrr] b,[data-bqrr] small,[data-bqrr] span')].filter((e) => e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).display !== 'inline' && !e.closest('.f')).map((e) => e.innerText.slice(0, 12))); check(`${name} 字がはみ出さない`, !over.length, over.join(' / '));
        const cut = await page.evaluate(() => { const b = [...document.querySelectorAll('.bqrr-ft button')].map((x) => x.getBoundingClientRect()); return b.some((x) => x.bottom > innerHeight + 1 || x.height < 44); }); check(`${name} 下のボタンが見えて押せる`, !cut);
        if (fail) { await page.evaluate(() => { window.__settleFail = false; }); await press('^受け取り直す'); await page.waitForTimeout(500); check('受け取り直すと受け取れる(同じ seed)', await page.evaluate(() => { const l = window.__settle.slice(-2); return BEAT_QUEST_RUSH_LAST.v.state === 'done' && l[0].seed === l[1].seed; })); }
        await press('^← 話へ戻る'); await page.waitForTimeout(500); check(`${name} 話へ戻れる`, await page.evaluate(() => !document.querySelector('[data-bqrr]') && BEAT_QUEST_RUSH_LAST.v === null));
      }
      check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / ').slice(0, 300)); await browser.close(); server.close(); process.exit(failed ? 1 : 0);
    }
    if (PERF !== 'plain') { check('クリアした話で始められる', await page.evaluate((n) => beatQuestRushBegin(n), NO)); await until('[data-raid-challenge-banner]'); }
    else { for (let i = 0; i < 10 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) { await press('^(← ?)?(クエストへ|入口へ|ビートクエストへ|戻る|モード)'); await page.waitForTimeout(400); } await tap('[data-rhythm-mode-solo]'); await until('[data-rhythm-song-act]'); }
    await page.waitForTimeout(1200);
    if (PERF !== 'plain') { const mark = () => page.evaluate(() => document.querySelector('[data-raid-challenge-mark]')?.innerText || ''), easy = await mark(); await tap(`[data-rhythm-difficulty="${DIFF}"]`); await page.waitForTimeout(500); const m = await mark(); check('難易度を選ぶと落ちる物の倍率が替わる', !!m && m === await page.evaluate((d) => beatQuestRushMulText(d), DIFF), `${easy} → ${m}`); }
    await shot('select');
    const before = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^mh_/.test(k)).sort()));
    const t0 = Date.now();
    for (let i = 0; i < 4 && !(await page.locator('[data-rhythm-play-area]').count()); i++) { await press('^(決定|▶ ?決定|決定 ?▶︎?|プレイ|演奏する|START|スタート)'); await page.waitForTimeout(900); }
    await until(PERF === 'plain' ? '[data-rhythm-play-area]' : '[data-bqr-front]', 20000); console.log(`決定から演奏の画面まで ${Date.now() - t0}ms`);
    await page.waitForFunction(() => window.__mhTestHooks?.rhythmNotes?.()?.length && window.__mhTestHooks.rhythmSongMs?.() != null, null, { timeout: 30000 });
    const bot = await page.evaluate(`(${installPlayer.toString()})(${JSON.stringify({ sigma: 2, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`); check('自動で叩ける', bot.ok, bot.why || '');
    if (PERF) {
      const cdp2 = await ctx.newCDPSession(page); await cdp2.send('Performance.enable'); const met = async () => Object.fromEntries((await cdp2.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value])), at = (t) => page.waitForFunction((v) => (window.__mhTestHooks.rhythmSongMs?.() ?? -1) >= v, t, { timeout: 90000, polling: 200 });
      await at(10000); await page.evaluate(() => { window.__f = []; let l = performance.now(); const lp = (t) => { window.__f.push(t - l); l = t; if (window.__f) requestAnimationFrame(lp); }; requestAnimationFrame(lp); }); const a = await met(), g0 = drawSec(); await at(45000); const b = await met(), g1 = drawSec(), f = await page.evaluate(() => window.__f), n = f.length;
      console.log(`重さ ${PERF}: 1コマ ${(1000 * (b.TaskDuration - a.TaskDuration) / n).toFixed(2)}ms(プログラム ${(1000 * (b.ScriptDuration - a.ScriptDuration) / n).toFixed(2)}・見た目の計算 ${(1000 * (b.RecalcStyleDuration + b.LayoutDuration - a.RecalcStyleDuration - a.LayoutDuration) / n).toFixed(2)})・描く側 ${(1000 * (g1 - g0) / n).toFixed(2)}ms・33ms超 ${f.filter((x) => x > 33.4).length}/${n}コマ・要素 ${b.Nodes}・JSメモリ ${(b.JSHeapUsedSize / 1e6).toFixed(0)}MB`);
      await browser.close(); server.close(); process.exit(failed ? 1 : 0);
    }
    await page.evaluate(() => { const z = window.__z = { f: 0, l: 0, end: 0, tier: '', edge: 0, luck: 0, tap: 0, gone: 0 }; const g = RHYTHM_CANVAS_RENDERER.pushEdgeRun; if (g) RHYTHM_CANVAS_RENDERER.pushEdgeRun = function (...a) { if (a[0] !== 'combo') z.edge++; return g.apply(this, a); };
      const loop = (t) => { const a = document.querySelector('[data-rhythm-play-area]'), b = document.querySelector('[data-rhythm-fullcombo-band][data-on="1"]'); if (document.querySelector('[data-rhythm-luck],[data-rhythm-lucky-banner],[data-rhythm-lucky-rush]')) z.luck++;
        if (a && b) { if (!z.f) { z.f = t; z.tier = b.dataset.tier; z.gl = RHYTHM_CANVAS_RENDERER.backend + (RHYTHM_CANVAS_RENDERER.sceneLight ? '+光' : ''); } z.l = t; if (t - z.f > 200 && z.tap < 6) { z.tap++; const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); if (e) { z.on = e.tagName + ' ' + Object.keys(e.dataset).join('.'); e.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 77 })); e.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 77 })); e.click(); } } } if (!a && !z.gone) z.gone = t; requestAnimationFrame(loop); }; requestAnimationFrame(loop); });
    const hits = new Set();
    for (const at of AT) { await page.waitForFunction((v) => (window.__mhTestHooks.rhythmSongMs?.() ?? -1) >= v * 1000, at, { timeout: 90000, polling: 100 }); (await page.evaluate(MEASURE)).forEach((x) => hits.add(x)); await shot(`t${at}`); }
    // 倒した瞬間とボスを1枚ずつ
    const seen = await page.evaluate(() => ({ kills: Number(document.querySelector('.bqr-k b').textContent), boss: document.querySelector('.bqr-front').dataset.boss, name: document.querySelector('.bqr-nm b').textContent }));
    console.log(`${AT[AT.length - 1]}秒で ${seen.kills}体・今の敵 ${seen.name}`); check('敵を倒している', seen.kills > 0); check('レーンに札が重ならない', hits.size === 0, [...hits].join(' / '));
    if (OUT) for (const [n, f] of [['ko', () => Number(getComputedStyle(document.querySelector('.bqr-ko')).opacity) > 0.9], ['boss', () => document.querySelector('.bqr-front')?.dataset.boss === '1']]) { const ok = await page.waitForFunction(f, null, { timeout: 40000, polling: 30 }).then(() => true, () => false); if (ok) { if (n === 'boss') await page.waitForTimeout(600); await shot(n); } else console.log(`${n} は撮れなかった`); }
    if (END) { await page.waitForFunction(() => !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 300000 }); console.log('帯', await page.evaluate(() => { const z = window.__z; return JSON.stringify({ ...z, 帯ms: Math.round(z.l - z.f), 描き方: RHYTHM_CANVAS_RENDERER.backend }); })); await page.waitForTimeout(1500); await shot('end'); const v = await page.evaluate(() => BEAT_QUEST_RUSH_LAST.v && { ...BEAT_QUEST_RUSH_LAST.v.run, state: BEAT_QUEST_RUSH_LAST.v.state }); check('最後まで遊ぶと結果が1つできる', !!v && v.kills.length > 0 && v.loot > 0 && v.state === 'done', JSON.stringify(v)); check('受け取りは1回だけ', await page.evaluate(() => window.__settle.length === 1)); check('結果の画面が開く', await page.locator('[data-bqrr]').count() > 0); await press('^もう一回'); await until('[data-bqr-front]', 20000); check('もう一回で同じ曲が始まる', true); }
    else { await tap('button[data-rhythm-pause],[data-rhythm-pause] button,button[aria-label="ポーズ"]'); await until('[data-rhythm-pause-menu]'); await shot('pause'); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-rhythm-pause-menu] button')]; (b.find((x) => /やめる|戻る|終了/.test(x.innerText)) || b[b.length - 1]).click(); }); await page.waitForTimeout(900); await press('^(はい|やめる|終了する)'); await page.waitForFunction(() => !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 8000 }).catch(() => {}); check('途中でやめたら結果は無い', await page.evaluate(() => BEAT_QUEST_RUSH_LAST.v === null && !document.querySelector('[data-rhythm-play-area]'))); await shot('quit'); }
    const after = await page.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => /^mh_/.test(k)).sort())); /* 1曲通すと書かれてよい物: イベントのビートP(1曲弾いた分。社長 r1223-427 の便で決定)とタッチの診断 */ const FINE = ['mh_expedition_v1' /* 遠征: どの画面でも、見えている時間でたまる(45-expedition-core.jsx) */, ...(END ? ['mh_rhythm_event_points_v1', 'mh_rhythm_touch_diag_v1'] : [])], A = new Map(JSON.parse(before)), changed = JSON.parse(after).filter(([k, v]) => A.get(k) !== v).map(([k]) => k), bad = changed.filter((k) => !FINE.includes(k) && /best|record|clear|point|rank|exp|gold|dia|item|beat_quest/i.test(k)); console.log(`演奏で書かれたキー: ${changed.join(' ') || '無し'}`); check('自己ベスト・持ち物・ビートクエストの保存が変わらない', !bad.length, bad.join(' '));
    check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / ').slice(0, 300));
  } catch (e) { check('最後まで動く', false, String(e).slice(0, 300)); } finally { await browser.close(); server.close(); }
  process.exit(failed ? 1 : 0);
})();
