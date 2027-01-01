#!/usr/bin/env node
// ビートクエストの通しの点検(体験版を出す前の最後の確かめ)。まっさらのセーブから、公開の印を手元のブラウザに配る JS の中だけ真にして
// 第0章 → 第1章の第1〜10話まで進め、画面ごとに止め絵・字のはみ出し・エラー・かかった時間を控える。
//   node tools/mode/beat-quest-playthrough.js --release --size 390x844 --out <フォルダ> [--real 1] [--rate 0.85] [--mins 40] [--pick Tiger] [--full]
//   外の網は全部切り、Service Worker も止める(本番の Supabase へは1件も送らない)
//   --real N … 各戦いの最初の N 番は本物の譜面を自動で叩く(それ以外の番は成績 --rate で進める)
//   保存データ(mh_*)は撮るブラウザの中だけ。Supabase は空の返事。公開の印 BEAT_QUEST_RELEASE は触らない
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const [W, H] = opt('--size', '390x844').split('x').map(Number);
const OUT = path.resolve(opt('--out', path.join(ROOT, 'tmp-playthrough')));
const REAL = Number(opt('--real', '1'));
const DYE = opt('--dye', '青');
const RATE = Number(opt('--rate', '0.85'));
const MISS = Number(opt('--miss', '0')); // 本物の譜面の番で、ノーツをこの割合だけわざと叩かない(成績60%くらいで遊ぶ人をまねる)
const PICK = opt('--pick', 'Mocchi'); // 相棒(体験版は Mocchi・Tiger・Suezo。ほかの子で通す時は --full で全部入りの形にする)
const MINS = Number(opt('--mins', '40'));
const STOP_EP = Number(opt('--until', '10'));
// --state <json> … 前の通しが書き出した保存(state-*.json)から始める / --all-chapters … 体験版で閉じた章(第2章〜)を手元のブラウザの中だけ開く
// --read-eps 9,18 … その話のお話を飛ばさず読み進めて回想(data-story-memory)を見る
const STATE = opt('--state', '') ? JSON.parse(fs.readFileSync(opt('--state', ''), 'utf8')) : null;
const READ_EPS = opt('--read-eps', '9').split(',').map(Number).filter(Boolean);
// --all31 … 31体の技の印も入れる(本公開の形で通す時は --full --island --all31 の3つ)。--easy … 負けるたびに成績を上げ、40回まで負けてよい(強さでなく画面を見る時)
// --island … デバッグの「第2章を試す」「第3章を試す」を入れた形で始める(第20話クリアの --state と組む)。箱の遊びは1つずつ開け、おまかせも使う
const ISLAND = args.includes('--island');
const RELOAD_AT = Number(opt('--reload-at', '0')); // その話をクリアして地図に戻ったら1回だけ再読込する(途中で閉じても続きから遊べるか)
const PORT = 8100 + Math.floor(Math.random() * 800);
fs.mkdirSync(OUT, { recursive: true });
let playwright; try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }
const TS = fs.readFileSync(path.join(ROOT, 'tools/mode/beat-quest-turn-shots.js'), 'utf8');
const cut = (t, h, e) => { const a = t.indexOf(h); return t.slice(a, t.indexOf(e, a) + e.length); };
const HANDS = new Function(`${cut(TS, 'const HANDS = ([from, notesIn]) => {', '\n};').replace('    requestAnimationFrame(step);\n  };', '    if (area.isConnected) requestAnimationFrame(step);\n  };')}; return HANDS;`)();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

const INIT = () => {
  if (sessionStorage.getItem('mh_pt_seeded')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_intro_done', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_assistant_selected_v1', 'mua');
  put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_dungeon_intro_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
  put('mh_rhythm_hell_story_seen_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  if (!window.__mhPtRelease) localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: [] });
  window.__mhSupabaseStubbed = true;
  sessionStorage.setItem('mh_pt_seeded', '1');
};
const AUDIO_HOOK = () => {
  window.__snd = { buf: 0, media: 0, se: 0, names: [] };
  const st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { window.__snd.buf += 1; if (this.buffer && this.buffer.duration > 20) window.__snd.se += 0; return st.apply(this, a); };
  const pl = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { window.__snd.media += 1; try { window.__snd.names.push(String(this.currentSrc || this.src).split('/').pop()); } catch (_) {} return pl.apply(this, a); };
  // 曲の時計(本物の譜面を叩く番だけ使う・turn-shots と同じ)
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && document.querySelector('[data-rhythm-play-area]')) window.__mhSongCtx = this.context; if (this.buffer && this.buffer.duration > 30 && document.querySelector('[data-rhythm-play-area]')) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; } return start.apply(this, a); };
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(s.ctx) / 1000 : 0; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset) + lat }; return true; };
};

// 画面の名前(上から順に当たった物)
const SCREEN = () => {
  const q = (s) => { const e = document.querySelector(s); return !!(e && (e.offsetParent || e.getClientRects().length)); };
  const L = [['[data-rhythm-play-area]', '演奏'], ['[data-beat-quest-opening]', 'オープニング'], ['[data-event-story]', 'お話'], ['[data-beat-quest-starter]', '相棒選び'], ['[data-beat-quest-look]', '名前・染め'], ['[data-dye-sheet]', '染め'],
    ['[data-beat-quest-story-equip-apply],[data-beat-quest-story-candidate]', '物語の装備'], ['[data-beat-quest-train-intro]', '修行の案内'], ['[data-beat-quest-map]', '地図'], ['[data-beat-quest-train-options]', '修行'], ['[data-beat-quest-gear]', '装備'], ['[data-beat-quest-drops]', '戦利品'],
    ['[data-beat-quest-run-result]', '話の結果'], ['[data-beat-quest-result]', '結果'], ['[data-beat-quest-over]', '結果2'], ['[data-beat-quest-battle]', '戦い'], ['[data-beat-quest-map]', '地図'], ['[data-beat-quest-lap]', '周回の入口'], ['[data-beat-quest]', 'クエスト'], ['[data-rhythm-hub-stage]', '入口'], ['[data-rhythm-hub]', '入口まとめ'], ['[data-rhythm-mode-hub]', 'モード選び'], ['main.mh-home-scene', 'HOME']];
  for (const [s, n] of L) if (q(s)) return n;
  return '?';
};
// 見えている札の字が枠からはみ出していないか(横のはみ出し・画面の外)
const OVERFLOW = () => {
  const out = []; const vw = innerWidth, vh = innerHeight;
  for (const el of document.querySelectorAll('button, p, span, b, h1, h2, h3, div')) {
    if (!el.offsetParent) continue; const t = (el.innerText || '').trim(); if (!t || el.children.length > 3) continue;
    const r = el.getBoundingClientRect(); if (r.width < 4 || r.height < 4) continue;
    const cs = getComputedStyle(el);
    if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX === 'visible' && !/ellipsis/.test(cs.textOverflow) && el.clientWidth > 0) out.push(`横に溢れ:${t.slice(0, 24)}(${el.scrollWidth}>${el.clientWidth})`);
    if (r.right > vw + 1 && r.left < vw && el.closest('[data-beat-quest],[data-beat-quest-battle],[data-beat-quest-map],[data-event-story],[data-rhythm-hub]')) out.push(`画面の右へ:${t.slice(0, 24)}(${Math.round(r.right)}>${vw})`);
  }
  return [...new Set(out)].slice(0, 8);
};

(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, serviceWorkers: 'block' }); // 再読込のあとも手元の書き換えを通す
  const page = await ctx.newPage();
  const tag = `${W}x${H}`;
  const log = []; const say = (s) => { const l = `[${Math.round((Date.now() - t0) / 1000)}s] ${s}`; console.log(l); log.push(l); };
  const t0 = Date.now();
  const errors = []; page.on('pageerror', (e) => { errors.push(String(e).slice(0, 300)); say(`★ページのエラー: ${String(e).slice(0, 200)}`); });
  page.on('console', (m) => { if (m.type() === 'error') { const t = m.text(); if (/Failed to load resource|supabase|functions\/v1|favicon|net::ERR/.test(t)) return; errors.push(`console: ${t.slice(0, 300)}`); say(`★コンソールのエラー: ${t.slice(0, 200)}`); } });
  page.on('crash', () => say('★ページが落ちた'));
  page.on('response', (r) => { if (r.status() >= 400 && /monster-hero\/(images|audio|data)\//.test(r.url())) { const u = r.url().replace(/^.*monster-hero\//, '').split('?')[0]; errors.push(`読めない: ${u}`); say(`★読めない(${r.status()}): ${u}`); } });
  const outside = new Set(); await page.route((u) => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && /^https?:$/.test(u.protocol), (rt) => { outside.add(new URL(rt.request().url()).hostname); return rt.abort(); });
  await page.route(/supabase\.co|functions\/v1|rest\/v1/, (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  // --release … 公開の印を、この手元のブラウザに配る JS の中だけ真にする(ファイルは書き換えない・コミットしない)
  if (args.includes('--release')) await page.route(/\.js(\?|$)/, async (route) => { const u = route.request().url(); if (!/monster-hero\//.test(u)) return route.continue(); const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_RELEASE = false;'; if (body.includes(a)) { body = body.replace(a, 'const BEAT_QUEST_RELEASE = true;').replace('const BEAT_QUEST_TRIAL_NOTICE_RELEASE = false;', 'const BEAT_QUEST_TRIAL_NOTICE_RELEASE = true;'); say(`公開の印を手元で真に: ${u.split('/').pop().split('?')[0]}`); } await route.fulfill({ response: res, body }); });
  if (args.includes('--all-chapters')) await page.route(/\.js(\?|$)/, async (route) => { const u = route.request().url(); if (!/monster-hero\//.test(u)) return route.continue(); const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_TRIAL_LAST_CHAPTER = 1;'; if (body.includes(a)) { body = body.replace(a, 'const BEAT_QUEST_TRIAL_LAST_CHAPTER = null;'); if (args.includes('--release')) body = body.replace('const BEAT_QUEST_RELEASE = false;', 'const BEAT_QUEST_RELEASE = true;'); say(`閉じた章を手元で開く: ${u.split('/').pop().split('?')[0]}`); } await route.fulfill({ response: res, body }); });
  // 手元で書き換えた JS を再読込のあとも使うよう、キャッシュを切る(--release・--all-chapters の書き換えが消えないように)
  try { const cdp0 = await ctx.newCDPSession(page); await cdp0.send('Network.enable'); await cdp0.send('Network.setCacheDisabled', { cacheDisabled: true }); } catch (_) { /* 切れなくても続ける */ }
  if (args.includes('--full')) await page.addInitScript(() => { window.__mhBeatQuestFull = true; });
  if (args.includes('--all31')) await page.addInitScript(() => { window.__mhBeatQuestAll31 = true; });
  if (ISLAND) await page.addInitScript(() => { window.__mhBeatQuestPortTry = window.__mhBeatQuestIslandTry = true; });
  if (args.includes('--release')) await page.addInitScript(() => { window.__mhPtRelease = true; });
  await page.addInitScript(INIT);
  if (STATE) await page.addInitScript((st) => { if (sessionStorage.getItem('mh_pt_state')) return; for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('mh_pt_state', '1'); }, STATE);
  await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
  await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
  await page.addInitScript(AUDIO_HOOK);
  let shotN = 0; const seenSig = new Set(STATE ? ['starter', 'prologue-done'] : []);
  const shot = async (name) => { shotN += 1; const f = `${String(shotN).padStart(3, '0')}-${name}-${tag}.png`; await page.screenshot({ path: path.join(OUT, f) }).catch(() => {}); return f; };
  const ev = (fn, a) => page.evaluate(fn, a).catch((e) => { say(`(評価の失敗 ${String(e).slice(0, 80)})`); return null; });
  const clickSel = (s) => ev((x) => { const b = [...document.querySelectorAll(x)].find((e) => e.offsetParent && !e.disabled); if (!b) return false; b.click(); return true; }, s);
  const clickText = (s, within) => ev(([src, w]) => { const rx = new RegExp(src); const root = w ? document.querySelector(w) : document; if (!root) return false; const b = [...root.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, [s, within || '']);
  const buttons = () => ev(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent && !b.disabled).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 20)).filter(Boolean).slice(0, 30));
  const textOf = (s) => ev((x) => (document.querySelector(x) || {}).innerText || '', s);

  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  for (let i = 0; i < 120; i++) { if (await page.locator('main.mh-home-scene').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); }
  await page.waitForTimeout(2000);
  for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
  await shot('home');
  await ev(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
  await page.locator('[data-rhythm-mode-hub]').first().waitFor({ timeout: 40000 }).catch(() => {});
  await page.waitForTimeout(800); await shot('mode-select');
  const badge = await ev(() => (document.querySelector('[data-rhythm-mode-hub]') || {}).innerText || '');
  say(`モード選びの札: ${String(badge).replace(/\s+/g, ' ').slice(0, 80)}`);
  await clickSel('[data-rhythm-mode-hub]'); await page.waitForTimeout(1500);

  const realLeft = { n: 0 }; let lastBattleKey = ''; let turns = 0, realTurns = 0, realFail = 0, exFired = 0;
  const report = { tag, eps: {}, overflow: {}, unlock: [], coach: [], stuck: [], sound: null };
  const playReal = async () => {
    await ev(() => { window.__mhSong = null; window.__mhFrozen = null; });
    if (!(await clickSel('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]'))) return 'no-btn';
    // 演奏の前に「門」(play-gate)が出ることがある
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-play-area]').count()); i++) await page.waitForTimeout(500);
    if (!(await page.locator('[data-rhythm-play-area]').count())) return 'no-play';
    const songReady = () => ev(() => { if (window.__mhSong) return true; const h = window.__mhTestHooks, c = window.__mhSongCtx; const ms = h && h.rhythmSongMs ? h.rhythmSongMs() : null; if (!c || !(ms > 0)) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(c) / 1000 : 0; window.__mhSong = { ctx: c, t: c.currentTime, offset: ms / 1000 + lat, chunked: true }; return true; });
    let ok = false;
    for (let i = 0; i < 160 && !ok; i++) {
      if (await page.locator('[data-beat-quest-play-gate-next]').count()) { const id = await ev(() => document.querySelector('[data-beat-quest-play-gate]')?.getAttribute('data-beat-quest-play-gate')); if (!seenSig.has(`gate:${id}`)) { seenSig.add(`gate:${id}`); report.coach.push(`演奏の頭:${id}|${String(await textOf('[data-beat-quest-play-gate] [role=dialog]')).replace(/\s+/g, ' ')}`); await shot(`gate-${id}`); } await clickSel('[data-beat-quest-play-gate-next]'); await page.waitForTimeout(300); continue; }
      ok = !!(await songReady()); if (!ok) await page.waitForTimeout(250);
    }
    if (!ok) { await shot('no-song'); say(`  演奏で曲が始まらない: ボタン ${JSON.stringify(await buttons())} 門 ${await ev(() => (document.querySelector('[data-beat-quest-play-gate]') || {}).outerHTML?.slice(0, 200))}`); await page.waitForSelector('[data-rhythm-play-area]', { state: 'detached', timeout: 20000 }).catch(() => {}); return 'no-song'; }
    const info = await ev(() => { const s = window.__mhSong; const q = (window.__mhTestHooks && window.__mhTestHooks.rhythmNotes ? window.__mhTestHooks.rhythmNotes() : []); return { offset: s.offset, notes: q.map((n) => JSON.parse(JSON.stringify(n))) }; });
    const from = info.offset + 0.2; await ev((s) => window.__mhFreezeSong(s), from);
    await page.waitForTimeout(600); if (!seenSig.has('play')) { seenSig.add('play'); await shot('play'); }
    let seed = 7 + turns * 131; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    const notesToHit = MISS > 0 ? info.notes.filter(() => rnd() >= MISS) : info.notes;
    await page.evaluate(HANDS, [from, notesToHit]).catch(() => {});
    const gone = await page.waitForSelector('[data-rhythm-play-area]', { state: 'detached', timeout: 120000 }).then(() => true).catch(() => false);
    await ev(() => { window.__mhFrozen = null; });
    return gone ? 'ok' : 'stuck-play';
  };
  const playFast = (rate) => ev(async ([rt, smart]) => {
    const s = BEAT_QUEST_STORE.get(); const b = s.battle; if (!b || b.over) return 'none';
    const now = beatQuestTurnNow(b); let techId = null;
    if (now && now.who === 'ally') { const m = b.members[now.i]; const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX; const t = (m.techs || []).map((id) => beatQuestTechById(m.sp, id, m)).find((x) => x && beatQuestTechCost(x) <= g); techId = t ? t.id : null; if (smart) { const id = beatQuestPickTechFor({ ...m, techs: m.techs.filter((x) => !beatQuestTechLocked(b, m, beatQuestTechById(m.sp, x, m))) }, rt); if (id === BEAT_QUEST_REST_ID) { document.querySelector('[data-beat-quest-rest]')?.click(); return 'rest'; } techId = id; } }
    const N = 40, marv = Math.round(N * Math.max(0, rt - 0.15)), great = Math.round(N * 0.15), miss = Math.max(0, N - marv - great);
    await beatQuestTurnDone({ judgments: { MARVELOUS: marv, GREAT: great, MISS: miss }, fullCombo: false, cleared: true, precise: Math.round(marv / 2) }, { turn: true, techId });
    return now ? now.who : '?';
  }, [rate, ISLAND]); // 島まで進んだ隊は、先頭の技ではなく、威力とガッツで技を選ぶ人(勝率を測る道具と同じ選び方)

  const endAt = t0 + MINS * 60000; let idle = 0; let prevScreen = ''; let sameCount = 0;
  while (Date.now() < endAt) {
    await page.waitForTimeout(500);
    const scr = await ev(SCREEN);
    const st = await ev(() => { try { const s = BEAT_QUEST_STORE.get(); const sv = JSON.parse(localStorage.getItem('mh_beat_quest_open_story_v2') || 'null'); return { cleared: sv ? sv.cleared : [], battle: s.battle ? { over: s.battle.over, story: s.battle.run && s.battle.run.story, train: s.battle.run && s.battle.run.train, step: s.battle.run && s.battle.run.step, foe: s.battle.foe && s.battle.foe.name } : null, lv: (s.party.members || []).map((m) => `${m.sp}:${m.exp}`).join(',') }; } catch (e) { return null; } });
    const cleared = (st && st.cleared) || [];
    if (scr !== prevScreen) { say(`画面: ${scr}  クリア済み[${cleared.join(',')}]${st && st.battle ? ` 戦い:${JSON.stringify(st.battle)}` : ''}`); prevScreen = scr; sameCount = 0;
      const ov = await ev(OVERFLOW); if (ov && ov.length) { say(`  はみ出し: ${ov.join(' / ')}`); (report.overflow[scr] = report.overflow[scr] || []).push(...ov); }
    } else sameCount += 1;
    if (cleared.includes(STOP_EP) && (scr === '地図')) { say(`第${STOP_EP}話までクリア`); await shot(`end-${scr}`); break; }
    if (await clickSel('[data-beat-quest-gift-go]')) { say('  もらった武器の窓を閉じた'); await page.waitForTimeout(900); continue; }
    if (!/戦い|演奏|お話|結果|戦利品|装備/.test(scr) && cleared.length && !seenSig.has(`dump:${cleared.length}`)) { seenSig.add(`dump:${cleared.length}`); const d = await ev(() => { const o = {}; for (const k of Object.keys(localStorage)) if (/^mh_/.test(k)) o[k] = localStorage.getItem(k); return o; }); if (d) fs.writeFileSync(path.join(OUT, `state-after${cleared.length}.json`), JSON.stringify(d)); }
    // 案内(コーチ)
    const coach = await ev(() => { const c = [...document.querySelectorAll('[data-beat-quest-coach]')].find((e) => e.offsetParent || e.getClientRects().length); return c ? `${c.getAttribute('data-beat-quest-coach')}|${(c.innerText || '').replace(/\s+/g, ' ').slice(0, 160)}` : ''; });
    if (coach) {
      const key = coach.split('|')[0];
      if (!seenSig.has(`coach:${key}`)) { seenSig.add(`coach:${key}`); report.coach.push(coach); say(`  案内: ${coach}`); await shot(`coach-${key}`); }
      // 人と同じ手順でたどる: 読む案内は「次へ ▶」、押す案内は光っている枠の真ん中。攻撃する・防御するは、下の番の進め方(本物の演奏)に任せる
      const go = await ev(() => { const c = [...document.querySelectorAll('[data-beat-quest-coach]')].find((e) => e.getClientRects().length || e.querySelector('.mhbq-coach-ring')); if (!c) return null; const e = c.querySelector('[data-beat-quest-coach-next]') || c.querySelector('.mhbq-coach-ring'); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const did = !!go && !/^b\d-(go|last)$/.test(key); if (did) { await page.waitForTimeout(450); await page.mouse.click(go[0], go[1]); }
      if (did) { await page.waitForTimeout(500); continue; }
    }
    if (ISLAND && await page.locator('[data-bq-box]').count()) {
      const box = await ev(() => { const e = document.querySelector('[data-bq-box]'); return `${e.dataset.bqBox}:${e.querySelectorAll('[data-bq-lid][data-open]').length}`; }), kind = box.split(':')[0];
      if (!seenSig.has(`box:${box}`)) { seenSig.add(`box:${box}`); await page.waitForTimeout(600); await shot(`box-${box.replace(':', '-')}`); say(`  箱の遊び: ${box}`); }
      if (kind === 'cape') { await clickSel('[data-bq-box-next]') || await clickSel('[data-bq-box-one]:not([disabled])'); }
      else { await clickSel('[data-bq-box-assist]'); await page.waitForTimeout(500); await shot(`box-${kind}-ready`); await clickSel('[data-bq-box-next]'); }
      await page.waitForTimeout(500); if (kind !== 'cape' && await page.locator(`[data-bq-box="${kind}"]`).count()) say(`  ★箱が閉じない: ${kind}`); continue;
    }
    if (scr === 'オープニング') { if (!seenSig.has('op')) { seenSig.add('op'); await page.waitForTimeout(1500); await shot('opening'); } if (!(await clickSel('[data-beat-quest-opening-skip]'))) await clickSel('[data-beat-quest-opening-go]'); await page.waitForTimeout(800); continue; }
    if (scr === 'お話' && !seenSig.has('starter') && !seenSig.has('prologue-done')) {
      // 第0章(最初のお話)は飛ばさずに読み進め、何枚か撮る
      report.prologue = report.prologue || { steps: 0, lines: [] };
      const P = report.prologue; P.steps += 1;
      const txt = String(await textOf('[data-event-story]')).replace(/\s+/g, ' ').slice(0, 120);
      if (P.lines[P.lines.length - 1] !== txt) P.lines.push(txt);
      if (P.steps % 8 === 1) await shot(`prologue-${P.steps}`);
      const ov = await ev(OVERFLOW); if (ov && ov.length) say(`  はみ出し(第0章): ${ov.join(' / ')}`);
      if (P.steps > 400) { seenSig.add('prologue-done'); say('  ★第0章が400回押しても終わらない'); continue; }
      if (!(await clickText('^次へ$', '[data-event-story]'))) await ev(() => { const s = document.querySelector('[data-event-story] [data-story-sheet]') || document.querySelector('[data-event-story]'); s?.click(); });
      await page.waitForTimeout(350); continue;
    }
    if (scr === 'お話' && READ_EPS.some((e) => cleared.length === e - 1 || (cleared.length === e && !seenSig.has(`ep${e}-end-read`)))) {
      // 第9話のお話は飛ばさずに読み進め、回想の場面(data-story-memory)が出るかを見る(#10185)
      report.memory = report.memory || { steps: 0, memFrames: 0, shots: 0 };
      const M = report.memory; M.steps += 1; if (cleared.length === 9) M.endSteps = (M.endSteps || 0) + 1;
      const mem = await ev(() => !!document.querySelector('[data-event-story][data-story-memory]'));
      if (mem) { M.memFrames += 1; if (M.shots < 4 && M.memFrames % 3 === 1) { M.shots += 1; await shot(`memory-${M.memFrames}`); say(`  回想の場面: ${String(await textOf('[data-event-story]')).replace(/\s+/g, ' ').slice(0, 100)}`); } }
      if (M.steps > 600) { READ_EPS.forEach((e) => seenSig.add(`ep${e}-end-read`)); M.steps = 0; }
      if (!(await clickText('^次へ$', '[data-event-story]'))) await ev(() => { const x = document.querySelector('[data-event-story] [data-story-sheet]') || document.querySelector('[data-event-story]'); x?.click(); });
      await page.waitForTimeout(300); continue;
    }
    if (scr === 'お話') {
      const bare = await ev(() => { const s = document.querySelector('[data-event-story]'); if (!s) return ''; const has = [...s.querySelectorAll('img,[style*="url("]')].some((e) => { const r = e.getBoundingClientRect(); return r.width >= innerWidth * 0.6 && r.height >= 100; }); return has ? '' : (s.getAttribute('data-event-story') || '?'); });
      if (bare && !seenSig.has(`bare:${bare}`)) { seenSig.add(`bare:${bare}`); await page.waitForTimeout(1500); say(`  ★背景の無いお話: ${bare}`); (report.bare = report.bare || []).push(bare); }
      const sig = `story:${cleared.length}:${st && st.battle ? 'b' : 'n'}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(1200); await shot(`story-ep${cleared.length + 1}`); }
      if (!(await clickText('^スキップ', '[data-event-story]'))) { await clickText('^次へ$', '[data-event-story]') || await ev(() => document.querySelector('[data-event-story] [data-story-sheet]')?.click()); }
      await page.waitForTimeout(500); continue;
    }
    if (scr === '相棒選び') { if (report.prologue) say(`  第0章: ${report.prologue.steps} 回押して相棒選びへ`); seenSig.add('starter'); await shot('starter'); await clickSel(`[data-beat-quest-starter-card="${PICK}"]`); await page.waitForTimeout(400); await clickSel('[data-beat-quest-starter-go]'); await page.waitForTimeout(1200); continue; }
    // 最初の相棒だけ、名前と染めを付ける(--dye 青 など)。染めた色が、あとの全部の場面に残るかを止め絵で見るため
    if (DYE && !cleared.length && (scr === '名前・染め' || scr === '染め') && !seenSig.has('dyed')) {
      if (scr === '染め' || await page.locator('[data-dye-sheet]').count()) {
        for (let k = 0; k < 6; k++) { const hit = await ev(([c, i]) => { const bs = [...document.querySelectorAll('[data-dye-sheet] button')]; const parts = bs.filter((x) => /^(部位|髪|体|羽|服|はね|からだ)/.test((x.innerText || '').trim())); if (parts[i]) parts[i].click(); const b = bs.find((x) => (x.innerText || '').trim() === c); if (b) b.click(); return !!b && (i === 0 || !!parts[i]); }, [DYE, k]); await page.waitForTimeout(400); if (!hit) break; }
        await page.waitForTimeout(800); await shot('dyed'); seenSig.add('dyed'); await clickSel('[data-dye-sheet] [data-beat-quest-look-ok]');
      } else { await page.fill('[data-beat-quest-look-name]', 'ルビィ').catch(() => {}); await shot('look'); await clickSel('[data-beat-quest-look-ok]'); }
      await page.waitForTimeout(900); continue;
    }
    if (scr === '名前・染め' || scr === '染め') { if (!seenSig.has(`look:${cleared.length}`)) { seenSig.add(`look:${cleared.length}`); await shot('look'); } if (!(await clickSel('[data-beat-quest-look-skip]'))) await clickSel('[data-beat-quest-look-ok]'); await page.waitForTimeout(800); continue; }
    if (scr === '物語の装備') {
      const t = await textOf('[data-beat-quest-story-equip-apply]'); const sig = `equip:${cleared.length}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await shot(`story-equip-ep${cleared.length}`); say(`  物語の装備: ${String(t).replace(/\s+/g, ' ').slice(0, 80)}`); }
      if (!(await clickSel('[data-beat-quest-story-equip-apply]'))) await clickText('^(付ける|装備する|閉じる|OK|次へ)');
      await page.waitForTimeout(800); continue;
    }
    if (scr === '演奏') { await page.waitForTimeout(3000); continue; }
    if (scr === '装備' && args.includes('--full')) { // 本公開の形は、第1話の後に「今週のボス」の画面へ戻り、そこから装備へ案内される。1枚撮って戻る
      const sig = `gear:${cleared.length}`; if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(900); await shot(`gear-after${cleared.length}`); }
      if (!(await clickSel('[data-bq-practice-later]'))) await clickText('^(クエストへ|入口へ|地図へ|戻る|持ち物へ|装備へ|研究所へ)$'); await page.waitForTimeout(900); continue;
    }
    if (scr === '戦利品') {
      const sig = `drops:${cleared.length}`; if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(800); await shot(`drops-ep${cleared.length + 1}`); }
      await ev(() => { const w = !document.querySelector('[data-beat-quest-loot][aria-pressed="true"]') && document.querySelector('[data-beat-quest-loot-ready] [data-beat-quest-drop-weapon]'); const wb = w && (w.tagName === 'BUTTON' ? w : w.querySelector('button') || w.closest('button')); const b = wb || document.querySelector('[data-beat-quest-loot-ready]:not(:has([aria-pressed="true"])) button,[data-beat-quest-loot-take]:enabled'); if (b) b.click(); else document.querySelector('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]')?.click(); });
      if (sameCount > 20 && !seenSig.has(`drops-stuck:${cleared.length}`)) { seenSig.add(`drops-stuck:${cleared.length}`); await shot('drops-stuck'); say(`  ★戦利品の画面で進めない: ${JSON.stringify(await buttons())} ${String(await textOf('[data-beat-quest-drops]')).replace(/\s+/g, ' ').slice(0, 200)}`); report.stuck.push(`戦利品 第${cleared.length + 1}話`); }
      if (sameCount > 20) { await ev(() => document.querySelector('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]')?.click()); await clickText('^(受け取らない|スキップ|いらない)'); }
      await page.waitForTimeout(900); continue;
    }
    if (scr === '話の結果') {
      const sig = `epres:${cleared.join(',')}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(3500); await shot(`ep-result-${cleared.length}`); say(`  話の結果: ${String(await textOf('[data-beat-quest-run-result]')).replace(/\s+/g, ' ').slice(0, 200)}`); }
      if (await ev(() => document.querySelector('[data-beat-quest-run-result]')?.getAttribute('data-beat-quest-run-result') === 'lose')) {
        report.loses = (report.loses || 0) + 1; say(`  ★負け(${report.loses}回目)→ もう一度戦う`); if (report.loses > (args.includes('--easy') ? 40 : 6)) { say('★6回負けた'); await shot('lose-stuck'); break; }
        if (!(await clickText('^もう一度戦う', '[data-beat-quest-run-result]'))) { await clickText('^受け取らない', '[data-beat-quest-run-result]'); await page.waitForTimeout(800); await clickText('^もう一度戦う', '[data-beat-quest-run-result]'); }
        await page.waitForTimeout(1500); continue;
      }
      if (await clickText('^(地図へ|次へ|閉じる|クエストへ)', '[data-beat-quest-run-result]')) { await page.waitForTimeout(1200); continue; }
      // 戦利品をまだ選んでいない時は、選ぶまで地図へ戻れない。1つ目を選んで受け取る(できなければ受け取らない)
      if (await clickSel('[data-beat-quest-loot-ready] [data-beat-quest-result-drop]')) { await page.waitForTimeout(600); if (await clickSel('[data-beat-quest-loot-take]:enabled')) { await page.waitForTimeout(1200); continue; } }
      if (!(await clickText('^受け取らない', '[data-beat-quest-run-result]'))) await clickText('^(地図へ|次へ|閉じる|クエストへ)');
      if (sameCount > 40) { say(`★話の結果から戻れない: ${JSON.stringify(await buttons())}`); report.stuck.push('話の結果'); await shot('result-stuck'); break; }
      await page.waitForTimeout(1200); continue;
    }
    if (scr === '結果' || scr === '結果2') {
      const sig = `result:${cleared.join(',')}:${st && st.battle && st.battle.step}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(1500); await shot(`result-ep${cleared.length}`); { const rt = String(await textOf('[data-beat-quest-result], [data-beat-quest-over], [data-beat-quest-battle]')).replace(/\s+/g, ' '); say(`  結果: ${rt.slice(0, 160)}`); if (/会心/.test(rt)) report.kaishin = (report.kaishin || 0) + 1; if (/クリティカル/.test(rt)) report.crit = (report.crit || 0) + 1; } }
      if (await clickSel('[data-beat-quest-loot-skip-yes],body:not(:has([data-beat-quest-loot-skip-yes])) [data-beat-quest-result-skip]')) { await page.waitForTimeout(600); continue; }
      if (await clickSel('[data-beat-quest-result-next], [data-beat-quest-next]')) { await page.waitForTimeout(1200); continue; }
      if (await clickSel('[data-beat-quest-close]')) { await page.waitForTimeout(1500); continue; }
      if (await clickSel('[data-beat-quest-story-retry]')) { say('  ★負けて「もう一度」'); await page.waitForTimeout(1500); continue; }
    }
    // 初めての合体技の「編み出した!」は、押すまで待つ作り
    if (await ev(() => { const e = document.querySelector('[data-beat-quest-ex-show="found"]'); if (e) e.click(); return !!e; })) { const k = `found:${turns}`; if (!seenSig.has(k)) { seenSig.add(k); say('  新しい合体技を編み出した'); await shot('found'); } await page.waitForTimeout(600); continue; }
    // 技の場面の間は待つ(下にある次の番のボタンを、場面が終わる前に押さない)
    if (!coach && await ev(() => !!document.querySelector('[data-beat-quest-scene],[data-beat-quest-ex-show]'))) { await page.waitForTimeout(200); continue; }
    if (scr === '戦い') {
      const b = st && st.battle;
      if (b && b.over) { await clickSel('[data-beat-quest-next], [data-beat-quest-close], [data-beat-quest-result-next]'); await page.waitForTimeout(1200); continue; }
      const key = `${cleared.length}:${b && b.step}:${b && b.foe}`;
      if (key !== lastBattleKey) { lastBattleKey = key; realLeft.n = REAL; await page.waitForTimeout(1200); if (!seenSig.has(`battle:${cleared.length}:${b && b.step}`)) { seenSig.add(`battle:${cleared.length}:${b && b.step}`); await shot(`battle-ep${cleared.length + 1}-s${b && b.step}`); } }
      let canAct = await ev(() => !!document.querySelector('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]'));
      if (!canAct && coach) { await ev(() => { const t = document.querySelector('[data-beat-quest-pick] button:not([disabled]), [data-beat-quest-techs] button:not([disabled])'); if (t) t.click(); }); await page.waitForTimeout(500); canAct = await ev(() => !!document.querySelector('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]')); }
      if (!canAct) { if (await clickSel('[data-beat-quest-rest]')) { await page.waitForTimeout(1000); continue; } if (sameCount > 30) { await shot('battle-stuck'); say(`  ★戦いで進めない: ${JSON.stringify(await buttons())}`); report.stuck.push(`戦い ${key}`); await playFast(RATE); sameCount = 0; } continue; }
      // 島まで進んだ隊は、たまった EX を撃つ(画面のボタンを、人と同じ順に押す)
      if (ISLAND && await clickSel('[data-beat-quest-ex-pick]')) { await page.waitForTimeout(500); if (await clickSel('[data-beat-quest-ex-fire]')) { exFired += 1; if (!seenSig.has(`ex:${cleared.length}`)) { seenSig.add(`ex:${cleared.length}`); await page.waitForTimeout(900); await shot(`ex-ep${cleared.length + 1}`); } await page.waitForTimeout(1200); continue; } }
      turns += 1; if (process.env.TRACE) say(`  番${turns} ${await ev(() => { const x = BEAT_QUEST_STORE.get().battle, n = beatQuestTurnNow(x); return `R${x.round} ${n && n.who} ${n && n.i} 敵${x.foe.hp}/${x.foe.hpMax} 味方${x.members.map((m) => `${m.hp}(${m.guts})`).join(' ')}`; })}`);
      if (realLeft.n > 0) { realLeft.n -= 1; const r = await playReal(); realTurns += 1; if (r !== 'ok') { realFail += 1; say(`  本物の番: ${r}`); } await page.waitForTimeout(1500); }
      else { await playFast(args.includes('--easy') ? Math.min(1, RATE + 0.05 * (report.loses || 0)) : RATE); await page.waitForTimeout(700); }
      continue;
    }
    if (scr === '地図') {
      if (RELOAD_AT && cleared.includes(RELOAD_AT) && !seenSig.has('reloaded')) { seenSig.add('reloaded'); say(`  第${RELOAD_AT}話のあとで再読込`); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000); continue; }
      const sig = `map:${cleared.join(',')}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(1000); await shot(`map-after${cleared.length}`); report.eps[cleared.length] = Math.round((Date.now() - t0) / 1000);
        const st1 = await ev(() => { const o = {}; for (const k of Object.keys(localStorage)) if (/^mh_/.test(k)) o[k] = localStorage.getItem(k); return o; }); if (st1) fs.writeFileSync(path.join(OUT, `state-after${cleared.length}.json`), JSON.stringify(st1)); }
      const nx = await ev(() => { const bs = [...document.querySelectorAll('[data-beat-quest-story-ep]')]; const b = bs.find((x) => x.getAttribute('data-open') === '1' && x.getAttribute('data-done') !== '1'); if (!b) return 0; b.click(); return Number(b.getAttribute('data-beat-quest-story-ep')); });
      if (nx) { await page.waitForTimeout(500); const card = await textOf('[data-beat-quest-map-card]'); say(`  地図の札(第${nx}話): ${String(card).replace(/\s+/g, ' ').slice(0, 140)}`); if (!seenSig.has(`card:${nx}`)) { seenSig.add(`card:${nx}`); await shot(`map-card-ep${nx}`); } await clickSel('[data-beat-quest-map-go]'); await page.waitForTimeout(1500); continue; }
      if (await ev(() => { const b = [...document.querySelectorAll('[data-beat-quest-map-ch]')].reverse().find((x) => x.getAttribute('aria-pressed') !== 'true' && !x.disabled); if (!b) return false; b.click(); return true; })) { say('  地図の章を替えた'); await page.waitForTimeout(1200); continue; }
      say(`  地図で次の話が無い: ${JSON.stringify(await buttons())}`); await clickText('クエストへ'); await page.waitForTimeout(1200); continue;
    }
    if (scr === 'クエスト' || scr === '入口' || scr === '入口まとめ') {
      const sig = `hub:${cleared.join(',')}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(1200); await shot(`hub-after${cleared.length}`); say(`  入口のボタン: ${JSON.stringify(await buttons())}`); }
      if (await clickSel('[data-rhythm-hub-intro-ok]')) { await page.waitForTimeout(500); continue; }
      if (await clickSel('[data-beat-quest-story-open]')) { await page.waitForTimeout(1500); continue; }
      if (await clickSel('[data-rhythm-hub-quest]')) { await page.waitForTimeout(1500); continue; }
      if (await clickSel('[data-rhythm-hub-story]')) { await page.waitForTimeout(1500); continue; } // 体験版の入口には「今週のボス」の札が無い
    }
    // 話を終えたら地図へ戻るはず。周回の入口が自分で開いたら控えて、地図へ戻る(この道具は、クリアした話を押さない)
    if (scr === '周回の入口') { say(`  ★押していないのに周回の入口が開いた(クリア済み ${cleared.length})`); report.stuck.push(`周回の入口 ${cleared.length}`); await shot(`lap-after${cleared.length}`); await clickText('^← ?地図へ|^地図へ'); await page.waitForTimeout(1200); continue; }
    if (scr === 'HOME') { await ev(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(2000); continue; }
    if (scr === '?' && (await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).count())) { await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 2000 }).catch(() => {}); await page.waitForTimeout(1500); continue; }
    if (scr === 'モード選び') { await clickSel('[data-rhythm-mode-hub]'); await page.waitForTimeout(1500); continue; }
    // 分からない画面: 窓を閉じる
    idle += 1;
    const bs = await buttons();
    if (idle % 6 === 1) { say(`  ? 画面=${scr} ボタン: ${JSON.stringify(bs)}`); await shot(`unknown-${scr}`); }
    const did = await clickText('^(確認|受け取る|閉じる|とじる|OK|次へ|はい|分かった|わかった|つづける|続ける|進む|出発|装備する|付ける)！?$');
    if (!did && idle > 40) { say('★止まった(40回進めない)'); report.stuck.push(`${scr} ${JSON.stringify(bs)}`); await shot('stuck'); break; }
  }
  { const dumpLs = await ev(() => { const o = {}; for (const k of Object.keys(localStorage)) if (/^mh_/.test(k)) o[k] = localStorage.getItem(k); return o; }); fs.writeFileSync(path.join(OUT, `state-${tag}.json`), JSON.stringify(dumpLs)); }
  // 第1章のあとに開く機能は beat-quest-after-clear.js --state <この state-*.json> で見る
  report.sound = await ev(() => window.__snd);
  report.outside = [...outside]; report.errors = errors; report.turns = { turns, realTurns, realFail };
  report.final = await ev(() => { try { const s = BEAT_QUEST_STORE.get(); return { story: localStorage.getItem('mh_beat_quest_open_story_v2'), party: s.party.members.map((m) => ({ sp: m.sp, exp: m.exp })), gear: s.gear.items.length, keys: Object.keys(localStorage).filter((k) => /beat_quest/.test(k)) }; } catch (e) { return String(e); } });
  say(`番 ${turns}(本物 ${realTurns}・失敗 ${realFail})・EX ${exFired}回・音 ${JSON.stringify(report.sound && { buf: report.sound.buf, media: report.sound.media })}・エラー ${errors.length}`);
  fs.writeFileSync(path.join(OUT, `report-${tag}.json`), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, `log-${tag}.txt`), log.join('\n'));
  await browser.close(); server.close();
})();
