#!/usr/bin/env node
// 判定の文字(MARVELOUS など)が、道の真ん中に出るか(2026-12-22 r1222-082)。
//
//   node tools/mode/rhythm-judgment-center-check.js                     … 確かめるだけ(約40秒)
//   node tools/mode/rhythm-judgment-center-check.js --out <フォルダ>      … 止め絵も撮る
//   node tools/mode/rhythm-judgment-center-check.js --site <フォルダ>     … 前の版の配信物(そのフォルダの monster-hero/…)を先に読む(前後の写真用)
//
// なぜ要るか: 枠を「left:50% + 移動 -50%」で真ん中へ寄せたまま、大きさの scale を重ねていた。scale は移動にも掛かるので、
// 標準(.8)で右へ 8.8%・小(.65)で右へ 15.4%・大(1.1)で左へ 4.4% ずれていた(12-05 に大きさを変えてから 12-22 まで)。
// 見るもの: 演奏の地上・空中とマルチの観戦の3か所 × 大きさ3つ × 縦・端末を横・縦横ボタンで回した横。
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d = '') => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!cond) failed++; };

// ---- 1. 書き方: 1つの札に「真ん中寄せの移動」と単独の scale を重ねない(同じ不具合を新しく作らない) ----
const PARTS = path.join(ROOT, 'monster-hero/src/parts');
const parts = fs.readdirSync(PARTS).filter((f) => /rhythm|beat-quest/.test(f) && f.endsWith('.jsx'));
const mixed = [];
let users = 0;
for (const f of parts) {
  const src = fs.readFileSync(path.join(PARTS, f), 'utf8');
  // 開始タグを1つずつ見る(中の {…} は入れ子を数えて読み飛ばす)
  for (let i = src.indexOf('style={'); i >= 0; i = src.indexOf('style={', i + 7)) {
    let depth = 0, j = i + 6; for (; j < src.length; j++) { if (src[j] === '{') depth++; else if (src[j] === '}' && --depth === 0) break; }
    const style = src.slice(i, j + 1), head = src.slice(Math.max(0, src.lastIndexOf('<', i)), i);
    if (style.includes('rhythmJudgeScaleStyle(')) users++;
    if ((/[{,]\s*scale\s*:/.test(style) || style.includes('rhythmJudgeScaleStyle(')) && (/-translate-[xy]-/.test(head) || /translate\(|translateX\(/.test(style))) mixed.push(`${f}:${src.slice(0, i).split('\n').length}`);
  }
}
ok('真ん中寄せの移動と単独の scale を重ねた札が無い', mixed.length === 0, mixed.join(' / '));
ok('判定の文字の枠は3か所とも同じ置き方(rhythmJudgeScaleStyle)を使う', users === 3, `${users}か所`);

let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無いので、画面では確かめていない'); process.exit(failed ? 1 : 0); } }
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed.js'));
const OUT = arg('out') ? path.resolve(arg('out')) : '', SITE = arg('site') ? path.resolve(arg('site')) : '', SONG = 'almagest', DIFF = 'HELL', DPR = OUT ? 2 : 1;
const mime = (f) => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream');
const seed = `(() => { const put=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));};
  put('mh_breeder_name','モンヒロ太郎');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);
  for(const k of ['mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_rhythm_hell_story_seen_v1','mh_story_assistant_chat_seen_v1'])put(k,true);
  put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_rhythm_owned_songs_v1',['${SONG}']);
  put('mh_rhythm_best_v1',{'${SONG}':Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d=>[d,{bestScore:900000,maxCombo:10,played:true,clear:true}]))});})()`;
const SIZES = [['S', '小'], ['AUTO', '標準'], ['L', '大']];
const LIMIT = 0.5;   // 道の幅に対するずれの許す幅(%)

async function run(browser, view) {
  const wide = view === '横', rot = view === '回した横';
  const context = await browser.newContext({ viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
  await context.route('**/*', (route) => {
    const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
    if (!m) return /supabase\.co/.test(u) ? sb.handle(route) : route.abort();
    const rel = decodeURIComponent(m[1].split('?')[0]);
    for (const base of [SITE, ROOT].filter(Boolean)) { const f = path.join(base, rel); if (f.startsWith(base) && fs.existsSync(f) && !fs.statSync(f).isDirectory()) return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } }); }
    return route.fulfill({ status: 404, body: '' });
  });
  await context.addInitScript(() => { window.__mhSupabaseStubbed = true; }); await context.addInitScript(seed); await context.addInitScript(eventStorySeed());
  const page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const click = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
  const down = (s) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true })); }, s);
  const shut = async (n) => { for (let i = 0; i < n; i++) { if (!(await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(250); } };
  await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 }); await down({ text: 'TAP TO START' });
  await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 }); await down({ aria: 'トップ画面へ進む' });
  await page.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await page.waitForTimeout(1200); await shut(12);
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(1500); await shut(6);
  await click('ソロライブ'); await page.waitForTimeout(1500); await shut(3);
  if (rot) { await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await page.waitForTimeout(1000); }
  await page.evaluate((s) => document.querySelector(`[data-rhythm-song-row="${s}"]`)?.click(), SONG); await page.waitForTimeout(900);
  await page.evaluate((d) => document.querySelector(`[data-rhythm-difficulty="${d}"]`)?.click(), DIFF); await page.waitForTimeout(500);
  if (!(await click('^(▶\\s*)?決定$'))) throw new Error('曲を始められない');
  await page.waitForFunction(() => window.__mhTestHooks?.rhythmSongMs?.() > 2600, null, { timeout: 60000, polling: 50 });
  // 出す値だけを撮影用のブラウザの中で決める(叩かないので MISS が続くため)。判定・記録には触れない
  await page.evaluate(() => { const h = RHYTHM_PLAY_WATCH.hud; h._mhSet = h.set; h.set = () => {}; h._mhSet({ score: 388808, combo: 64, last: 'MARVELOUS', lastPrecise: false, fastSlow: '', skyLast: 'MARVELOUS', skyLastPrecise: false, skyFastSlow: '', counts: { MARVELOUS: 64, EXCELLENT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 }, life: 1000 }); });
  // 字の真ん中と道の真ん中の差。回した横は、ゲームから見た向きに直して(RHYTHM_VIEW_ROTATION.rectOf)測る
  const measure = (root) => page.evaluate((root) => {
    const area = document.querySelector(root), R = (el) => RHYTHM_VIEW_ROTATION.rectOf(el), a = R(area), out = {};
    for (const [name, sel] of [['地上', '[data-rhythm-judgment-display]'], ['空中', '[data-rhythm-sky-judgment-display]']]) {
      const box = area.querySelector(sel), t = box && box.querySelector('[data-rhythm-judgment-text]'); if (!t) continue;
      const b = R(t); let c = b.left + b.width / 2;
      if (t.textContent) { const rg = document.createRange(); rg.selectNodeContents(t); const r = R({ getBoundingClientRect: () => rg.getBoundingClientRect() }); if (r && r.width > 0) c = r.left + r.width / 2; }
      out[name] = { off: c - (a.left + a.width / 2), pct: (c - (a.left + a.width / 2)) / a.width * 100, text: t.textContent };
    }
    return out;
  }, root);
  const report = (where, size, m) => { for (const name of Object.keys(m)) ok(`${view}・${where}・${name}・大きさ「${size}」`, Math.abs(m[name].pct) <= LIMIT, `真ん中から ${m[name].off.toFixed(1)}px(${m[name].pct.toFixed(1)}%)`); };
  for (const [id, label] of SIZES) {
    await page.evaluate((v) => { for (const el of document.querySelectorAll('[data-rhythm-judgment-display],[data-rhythm-sky-judgment-display]')) Object.assign(el.style, rhythmJudgeScaleStyle({ fx: { judgeSize: v } })); if (RHYTHM_STAGE_HUD.active) RHYTHM_STAGE_HUD.dirty(); }, id);
    await page.waitForTimeout(OUT ? 350 : 120);
    const m = await measure('main [data-rhythm-play-area]');
    ok(`${view}・演奏・大きさ「${label}」で地上と空中の両方が出ている`, !!m.地上 && !!m.空中);
    report('演奏', label, m);
    if (OUT) await page.screenshot({ path: path.join(OUT, `${view}-演奏-${label}.png`) });
  }
  // マルチの観戦: 部屋の知らせの代わりに決まった値を返して、本物の画面を重ねて出す。大きさは保存した設定から読む
  for (const [id, label] of SIZES.filter(([v]) => !rot && (OUT || v === 'S'))) {
    await page.evaluate(([id, songId, diff]) => {
      const song = RHYTHM_SONGS.find((s) => s.songId === songId), notes = song.difficulties[diff].notes, i = notes.findIndex((n) => n.timeMs > 9000), judged = new Map(); for (let k = 0; k <= i; k++) judged.set(k, 0);
      const saved = JSON.parse(localStorage.getItem('mh_rhythm_settings_v1') || '{}'); saved.fx = { ...(saved.fx || {}), judgeSize: id }; localStorage.setItem('mh_rhythm_settings_v1', JSON.stringify(saved));
      const st = { phase: 'playing', code: '1234', round: 'x', songId, focus: 'a', member: false, joinable: false, quiet: false, noDetail: false, people: [{ id: 'a', name: 'モンヒロ太郎', diff }], judged: { a: judged }, marks: {} };
      RHYTHM_WATCH.view = () => ({ ...st, rows: { a: { s: 388808, c: 64, l: 1000, k: [64, 0, 0, 0, 0, 0], p: notes[i].timeMs + 1500 + 120, pAt: Date.now() } } });
      const el = document.createElement('div'); el.id = 'mh-watch-shot'; document.body.appendChild(el); window.__watchRoot = ReactDOM.createRoot(el); window.__watchRoot.render(React.createElement(RhythmWatchScreen, { songs: [song] }));
    }, [id, SONG, DIFF]);
    await page.waitForFunction(() => /MARVELOUS/.test(document.querySelector('[data-rhythm-watch-lane] [data-rhythm-judgment-text]')?.textContent || ''), null, { timeout: 15000 });
    await page.waitForTimeout(OUT ? 400 : 100);
    report('マルチの観戦', label, await measure('[data-rhythm-watch-lane]'));
    if (OUT) await page.screenshot({ path: path.join(OUT, `${view}-観戦-${label}.png`) });
    await page.evaluate(() => { window.__watchRoot.unmount(); document.getElementById('mh-watch-shot').remove(); });
  }
  ok(`${view}・ページのエラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / '));
  await context.close();
}
(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  try { await Promise.all(['縦', '横', '回した横'].map((v) => run(browser, v).catch((e) => ok(`${v}を開ける`, false, String(e.message).slice(0, 300))))); } finally { await browser.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nOK: 判定の文字は、3か所・3つの大きさ・3つの向きで道の真ん中に出る');
  process.exit(failed ? 1 : 0);
})();
