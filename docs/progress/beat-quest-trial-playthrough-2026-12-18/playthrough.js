#!/usr/bin/env node
// ビートクエスト体験版の通し点検(2026-12-18・窓口の依頼)。まっさらのセーブから、見る印(手元のブラウザの中だけ)で
// 第1章(と、入っていれば第0章)を最後まで進め、画面ごとに止め絵・字のはみ出し・エラー・音を控える。
//   node docs/progress/beat-quest-trial-playthrough-2026-12-18/playthrough.js --size 390x844 --out <フォルダ> [--real 2] [--rate 0.85] [--mins 40]
//   --real N … 各戦いの最初の N 番は本物の譜面を自動で叩く(それ以外の番は成績 --rate で進める)
//   保存データ(mh_*)は撮るブラウザの中だけ。Supabase は空の返事。公開の印 BEAT_QUEST_RELEASE は触らない
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const [W, H] = opt('--size', '390x844').split('x').map(Number);
const OUT = path.resolve(opt('--out', path.join(ROOT, 'tmp-playthrough')));
const REAL = Number(opt('--real', '1'));
const RATE = Number(opt('--rate', '0.85'));
const MISS = Number(opt('--miss', '0')); // 本物の譜面の番で、ノーツをこの割合だけわざと叩かない(成績60%くらいで遊ぶ人をまねる)
const MINS = Number(opt('--mins', '40'));
const STOP_EP = Number(opt('--until', '10'));
// --state <json> … 前の通しが書き出した保存(state-*.json)から始める / --all-chapters … 体験版で閉じた章(第2章〜)を手元のブラウザの中だけ開く
// --read-eps 9,18 … その話のお話を飛ばさず読み進めて回想(data-story-memory)を見る
const STATE = opt('--state', '') ? JSON.parse(fs.readFileSync(opt('--state', ''), 'utf8')) : null;
const READ_EPS = opt('--read-eps', '9').split(',').map(Number).filter(Boolean);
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
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: [] });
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
    ['[data-beat-quest-run-result]', '話の結果'], ['[data-beat-quest-result]', '結果'], ['[data-beat-quest-over]', '結果2'], ['[data-beat-quest-battle]', '戦い'], ['[data-beat-quest-map]', '地図'], ['[data-beat-quest]', 'クエスト'], ['[data-rhythm-hub-stage]', '入口'], ['[data-rhythm-hub]', '入口まとめ'], ['[data-rhythm-mode-hub]', 'モード選び'], ['main.mh-home-scene', 'HOME']];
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
  await page.route(/supabase\.co|functions\/v1|rest\/v1/, (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  // --release … 公開の印を、この手元のブラウザに配る JS の中だけ真にする(ファイルは書き換えない・コミットしない)
  if (args.includes('--release')) await page.route(/\.js(\?|$)/, async (route) => { const u = route.request().url(); if (!/monster-hero\//.test(u)) return route.continue(); const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_RELEASE = false;'; if (body.includes(a)) { body = body.replace(a, 'const BEAT_QUEST_RELEASE = true;'); say(`公開の印を手元で真に: ${u.split('/').pop().split('?')[0]}`); } await route.fulfill({ response: res, body }); });
  if (args.includes('--all-chapters')) await page.route(/\.js(\?|$)/, async (route) => { const u = route.request().url(); if (!/monster-hero\//.test(u)) return route.continue(); const res = await route.fetch(); let body = await res.text(); const a = 'const BEAT_QUEST_TRIAL_LAST_CHAPTER = 1;'; if (body.includes(a)) { body = body.replace(a, 'const BEAT_QUEST_TRIAL_LAST_CHAPTER = null;'); if (args.includes('--release')) body = body.replace('const BEAT_QUEST_RELEASE = false;', 'const BEAT_QUEST_RELEASE = true;'); say(`閉じた章を手元で開く: ${u.split('/').pop().split('?')[0]}`); } await route.fulfill({ response: res, body }); });
  // 手元で書き換えた JS を再読込のあとも使うよう、キャッシュを切る(--release・--all-chapters の書き換えが消えないように)
  try { const cdp0 = await ctx.newCDPSession(page); await cdp0.send('Network.enable'); await cdp0.send('Network.setCacheDisabled', { cacheDisabled: true }); } catch (_) { /* 切れなくても続ける */ }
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

  const realLeft = { n: 0 }; let lastBattleKey = ''; let turns = 0, realTurns = 0, realFail = 0;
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
  const playFast = (rate) => ev(async (rt) => {
    const s = BEAT_QUEST_STORE.get(); const b = s.battle; if (!b || b.over) return 'none';
    const now = beatQuestTurnNow(b); let techId = null;
    if (now && now.who === 'ally') { const m = b.members[now.i]; const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX; const t = (m.techs || []).map((id) => beatQuestTechById(m.sp, id, m)).find((x) => x && beatQuestTechCost(x) <= g); techId = t ? t.id : null; }
    const N = 40, marv = Math.round(N * Math.max(0, rt - 0.15)), great = Math.round(N * 0.15), miss = Math.max(0, N - marv - great);
    await beatQuestTurnDone({ judgments: { MARVELOUS: marv, GREAT: great, MISS: miss }, fullCombo: false, cleared: true, precise: Math.round(marv / 2) }, { turn: true, techId });
    return now ? now.who : '?';
  }, rate);

  const endAt = t0 + MINS * 60000; let idle = 0; let prevScreen = ''; let sameCount = 0;
  while (Date.now() < endAt) {
    await page.waitForTimeout(500);
    const scr = await ev(SCREEN);
    const st = await ev(() => { try { const s = BEAT_QUEST_STORE.get(); const sv = JSON.parse(localStorage.getItem('mh_beat_quest_story_v2') || 'null'); return { cleared: sv ? sv.cleared : [], battle: s.battle ? { over: s.battle.over, story: s.battle.run && s.battle.run.story, train: s.battle.run && s.battle.run.train, step: s.battle.run && s.battle.run.step, foe: s.battle.foe && s.battle.foe.name } : null, lv: (s.party.members || []).map((m) => `${m.sp}:${m.exp}`).join(',') }; } catch (e) { return null; } });
    const cleared = (st && st.cleared) || [];
    if (scr !== prevScreen) { say(`画面: ${scr}  クリア済み[${cleared.join(',')}]${st && st.battle ? ` 戦い:${JSON.stringify(st.battle)}` : ''}`); prevScreen = scr; sameCount = 0;
      const ov = await ev(OVERFLOW); if (ov && ov.length) { say(`  はみ出し: ${ov.join(' / ')}`); (report.overflow[scr] = report.overflow[scr] || []).push(...ov); }
    } else sameCount += 1;
    if (cleared.includes(STOP_EP) && (scr === '地図')) { say(`第${STOP_EP}話までクリア`); await shot(`end-${scr}`); break; }
    // 案内(コーチ)
    const coach = await ev(() => { const c = [...document.querySelectorAll('[data-beat-quest-coach]')].find((e) => e.offsetParent || e.getClientRects().length); return c ? `${c.getAttribute('data-beat-quest-coach')}|${(c.innerText || '').replace(/\s+/g, ' ').slice(0, 160)}` : ''; });
    if (coach) {
      const key = coach.split('|')[0];
      if (!seenSig.has(`coach:${key}`)) { seenSig.add(`coach:${key}`); report.coach.push(coach); say(`  案内: ${coach}`); await shot(`coach-${key}`); }
      const did = await ev(() => { const c = [...document.querySelectorAll('[data-beat-quest-coach]')].find((e) => e.offsetParent || e.getClientRects().length); const b = c && [...c.querySelectorAll('button')].find((x) => !x.disabled); if (b) { b.click(); return true; } return false; });
      if (did) { await page.waitForTimeout(500); continue; }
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
      const sig = `story:${cleared.length}:${st && st.battle ? 'b' : 'n'}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(1200); await shot(`story-ep${cleared.length + 1}`); }
      if (!(await clickText('^スキップ', '[data-event-story]'))) { await clickText('^次へ$', '[data-event-story]') || await ev(() => document.querySelector('[data-event-story] [data-story-sheet]')?.click()); }
      await page.waitForTimeout(500); continue;
    }
    if (scr === '相棒選び') { if (report.prologue) say(`  第0章: ${report.prologue.steps} 回押して相棒選びへ`); seenSig.add('starter'); await shot('starter'); await clickSel('[data-beat-quest-starter-card="Pixie"]'); await page.waitForTimeout(400); await clickSel('[data-beat-quest-starter-go]'); await page.waitForTimeout(1200); continue; }
    if (scr === '名前・染め' || scr === '染め') { if (!seenSig.has(`look:${cleared.length}`)) { seenSig.add(`look:${cleared.length}`); await shot('look'); } if (!(await clickSel('[data-beat-quest-look-skip]'))) await clickSel('[data-beat-quest-look-ok]'); await page.waitForTimeout(800); continue; }
    if (scr === '物語の装備') {
      const t = await textOf('[data-beat-quest-story-equip-apply]'); const sig = `equip:${cleared.length}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await shot(`story-equip-ep${cleared.length}`); say(`  物語の装備: ${String(t).replace(/\s+/g, ' ').slice(0, 80)}`); }
      if (!(await clickSel('[data-beat-quest-story-equip-apply]'))) await clickText('^(付ける|装備する|閉じる|OK|次へ)');
      await page.waitForTimeout(800); continue;
    }
    if (scr === '演奏') { await page.waitForTimeout(3000); continue; }
    if (scr === '戦利品') {
      const sig = `drops:${cleared.length}`; if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(800); await shot(`drops-ep${cleared.length + 1}`); }
      await ev(() => { const w = document.querySelector('[data-beat-quest-drops] [data-beat-quest-drop-weapon]'); const wb = w && (w.tagName === 'BUTTON' ? w : w.querySelector('button') || w.closest('button')); const b = wb || document.querySelector('[data-beat-quest-drops] button'); if (b) b.click(); else document.querySelector('[data-beat-quest-drop-skip]')?.click(); });
      if (sameCount > 20 && !seenSig.has(`drops-stuck:${cleared.length}`)) { seenSig.add(`drops-stuck:${cleared.length}`); await shot('drops-stuck'); say(`  ★戦利品の画面で進めない: ${JSON.stringify(await buttons())} ${String(await textOf('[data-beat-quest-drops]')).replace(/\s+/g, ' ').slice(0, 200)}`); report.stuck.push(`戦利品 第${cleared.length + 1}話`); }
      if (sameCount > 20) { await ev(() => document.querySelector('[data-beat-quest-drop-skip]')?.click()); await clickText('^(受け取らない|スキップ|いらない)'); }
      await page.waitForTimeout(900); continue;
    }
    if (scr === '話の結果') {
      const sig = `epres:${cleared.join(',')}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(3500); await shot(`ep-result-${cleared.length}`); say(`  話の結果: ${String(await textOf('[data-beat-quest-run-result]')).replace(/\s+/g, ' ').slice(0, 200)}`); }
      if (await ev(() => document.querySelector('[data-beat-quest-run-result]')?.getAttribute('data-beat-quest-run-result') === 'lose')) {
        report.loses = (report.loses || 0) + 1; say(`  ★負け(${report.loses}回目)→ もう一度戦う`); if (report.loses > 6) { say('★6回負けた'); await shot('lose-stuck'); break; }
        if (!(await clickText('^もう一度戦う', '[data-beat-quest-run-result]'))) { await clickText('^受け取らない', '[data-beat-quest-run-result]'); await page.waitForTimeout(800); await clickText('^もう一度戦う', '[data-beat-quest-run-result]'); }
        await page.waitForTimeout(1500); continue;
      }
      if (!(await clickText('^(地図へ|次へ|閉じる|クエストへ)', '[data-beat-quest-run-result]'))) await clickText('^(地図へ|次へ|閉じる|クエストへ)');
      await page.waitForTimeout(1200); continue;
    }
    if (scr === '結果' || scr === '結果2') {
      const sig = `result:${cleared.join(',')}:${st && st.battle && st.battle.step}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(1500); await shot(`result-ep${cleared.length}`); { const rt = String(await textOf('[data-beat-quest-result], [data-beat-quest-over], [data-beat-quest-battle]')).replace(/\s+/g, ' '); say(`  結果: ${rt.slice(0, 160)}`); if (/会心/.test(rt)) report.kaishin = (report.kaishin || 0) + 1; if (/クリティカル/.test(rt)) report.crit = (report.crit || 0) + 1; } }
      if (await clickSel('[data-beat-quest-result-skip]')) { await page.waitForTimeout(600); continue; }
      if (await clickSel('[data-beat-quest-result-next], [data-beat-quest-next]')) { await page.waitForTimeout(1200); continue; }
      if (await clickSel('[data-beat-quest-close]')) { await page.waitForTimeout(1500); continue; }
      if (await clickSel('[data-beat-quest-story-retry]')) { say('  ★負けて「もう一度」'); await page.waitForTimeout(1500); continue; }
    }
    if (scr === '戦い') {
      const b = st && st.battle;
      if (b && b.over) { await clickSel('[data-beat-quest-next], [data-beat-quest-close], [data-beat-quest-result-next]'); await page.waitForTimeout(1200); continue; }
      const key = `${cleared.length}:${b && b.step}:${b && b.foe}`;
      if (key !== lastBattleKey) { lastBattleKey = key; realLeft.n = REAL; await page.waitForTimeout(1200); if (!seenSig.has(`battle:${cleared.length}:${b && b.step}`)) { seenSig.add(`battle:${cleared.length}:${b && b.step}`); await shot(`battle-ep${cleared.length + 1}-s${b && b.step}`); } }
      let canAct = await ev(() => !!document.querySelector('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]'));
      if (!canAct && coach) { await ev(() => { const t = document.querySelector('[data-beat-quest-pick] button:not([disabled]), [data-beat-quest-techs] button:not([disabled])'); if (t) t.click(); }); await page.waitForTimeout(500); canAct = await ev(() => !!document.querySelector('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]')); }
      if (!canAct) { if (await clickSel('[data-beat-quest-rest]')) { await page.waitForTimeout(1000); continue; } if (sameCount > 30) { await shot('battle-stuck'); say(`  ★戦いで進めない: ${JSON.stringify(await buttons())}`); report.stuck.push(`戦い ${key}`); await playFast(RATE); sameCount = 0; } continue; }
      turns += 1;
      if (realLeft.n > 0) { realLeft.n -= 1; const r = await playReal(); realTurns += 1; if (r !== 'ok') { realFail += 1; say(`  本物の番: ${r}`); } await page.waitForTimeout(1500); }
      else { await playFast(RATE); await page.waitForTimeout(700); }
      continue;
    }
    if (scr === '地図') {
      if (RELOAD_AT && cleared.includes(RELOAD_AT) && !seenSig.has('reloaded')) { seenSig.add('reloaded'); say(`  第${RELOAD_AT}話のあとで再読込`); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000); continue; }
      const sig = `map:${cleared.join(',')}`;
      if (!seenSig.has(sig)) { seenSig.add(sig); await page.waitForTimeout(1000); await shot(`map-after${cleared.length}`); }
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
    }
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
  // ── 第1章のあとに開く機能を1つずつ見る(装備・鍛冶場・修行・HOME へ戻る) ──
  const feats = report.feats = [];
  const note = (k, ok, d = '') => { feats.push({ k, ok, d }); say(`  機能 ${ok ? 'OK' : '★NG'}: ${k}${d ? ` — ${d}` : ''}`); };
  const toQuest = async () => { for (let i = 0; i < 12; i++) { const sc = await ev(SCREEN); if (sc === 'クエスト' || sc === '入口') return true; if (sc === '地図') await clickText('クエストへ'); else if (sc === '話の結果') { await ev(() => document.querySelector('[data-beat-quest-run-result] [data-beat-quest-result-drop] button, [data-beat-quest-run-result] .drops button')?.click()); await clickText('^(受け取らない|地図へ|次へ|閉じる|クエストへ)'); } else if (sc === 'お話') await clickText('^スキップ', '[data-event-story]'); else if (sc === 'モード選び') await clickSel('[data-rhythm-mode-hub]'); else await clickText('^(閉じる|とじる|OK|次へ|確認)$'); await page.waitForTimeout(1200); } return false; };
  const fight = async () => { for (let k = 0; k < 400; k++) { await page.waitForTimeout(500); const sc = await ev(SCREEN);
      if (await clickSel('[data-beat-quest-coach] button')) continue;
      if (sc === '演奏') { await page.waitForTimeout(2000); continue; }
      if (sc === '戦利品') { await ev(() => { const b = document.querySelector('[data-beat-quest-drops] button'); if (b) b.click(); else document.querySelector('[data-beat-quest-drop-skip]')?.click(); }); continue; }
      if (sc === '結果' || sc === '結果2') { if (await clickSel('[data-beat-quest-result-skip]')) continue; if (await clickSel('[data-beat-quest-result-next], [data-beat-quest-next]')) continue; if (await clickSel('[data-beat-quest-close]')) continue; }
      if (sc === '話の結果') return 'result';
      if (sc === '戦い') { const ok = await ev(() => !!document.querySelector('[data-beat-quest-attack]:not([disabled]), [data-beat-quest-guard]')); if (ok) await playFast(RATE); else await clickSel('[data-beat-quest-rest]'); continue; }
      if (sc === 'お話') { await clickText('^スキップ', '[data-event-story]'); continue; }
      if (sc === 'クエスト' || sc === '地図') return sc;
    } return 'timeout'; };
  if (await toQuest()) {
    await page.waitForTimeout(1200); await shot('feat-quest');
    say(`  クエストの画面のボタン: ${JSON.stringify(await buttons())}`);
    // 装備
    if (await clickSel('[data-beat-quest-gear-open]')) {
      await page.waitForTimeout(1800); await shot('feat-gear'); const ov = await ev(OVERFLOW); if (ov && ov.length) say(`  はみ出し(装備): ${ov.join(' / ')}`);
      const before = await ev(() => JSON.stringify(BEAT_QUEST_STORE.get().loadout));
      await clickSel('[data-beat-quest-gear-slot]'); await page.waitForTimeout(1200); await shot('feat-gear-slot');
      await clickSel('[data-beat-quest-gear-item]'); await page.waitForTimeout(1200); await shot('feat-gear-item');
      for (let i = 0; i < 3; i++) { if (!(await clickText('^(付ける|装備する|これにする|決定)'))) break; await page.waitForTimeout(800); }
      const after = await ev(() => JSON.stringify(BEAT_QUEST_STORE.get().loadout));
      note('装備を付ける', before !== after, `${String(before).slice(0, 80)} → ${String(after).slice(0, 80)}`);
      await shot('feat-gear-after');
      // 鍛冶場(強化・進化・限界突破・刻印)
      const tabs = await ev(() => [...document.querySelectorAll('[data-beat-quest-gear-forge-tabs] button, [data-beat-quest-wforge-tabs] button')].map((b) => (b.innerText || '').trim()));
      say(`  鍛冶場のタブ: ${JSON.stringify(tabs)}`);
      if (!tabs || !tabs.length) { await clickText('^(鍛冶場|強化|工房|鍛える)'); await page.waitForTimeout(1200); }
      const tabs2 = await ev(() => [...document.querySelectorAll('[data-beat-quest-gear-forge-tabs] button, [data-beat-quest-wforge-tabs] button')].map((b) => (b.innerText || '').trim()));
      for (let i = 0; i < (tabs2 || []).length; i++) { await ev((k) => [...document.querySelectorAll('[data-beat-quest-gear-forge-tabs] button, [data-beat-quest-wforge-tabs] button')][k]?.click(), i); await page.waitForTimeout(900); await shot(`feat-forge-${i}`); }
      note('鍛冶場のタブが出る', !!(tabs2 && tabs2.length), JSON.stringify(tabs2));
      for (let i = 0; i < 6 && (await page.locator('[data-beat-quest-gear]').count()); i++) { await ev(() => { const b = document.querySelector('[data-beat-quest-gear] header.mh-screen-head > button') || [...document.querySelectorAll('[data-beat-quest-gear] button')].find((x) => /^(←|戻る|閉じる)/.test((x.innerText || x.getAttribute('aria-label') || '').trim())); if (b) b.click(); }); await page.waitForTimeout(900); }
      note('装備から戻れる', !(await page.locator('[data-beat-quest-gear]').count()));
    } else note('装備の入口', false, JSON.stringify(await buttons()));
    // 修行
    await toQuest(); await clickSel('[data-beat-quest-story-open]'); await page.waitForTimeout(1500);
    const tr = await ev(() => [...document.querySelectorAll('[data-beat-quest-train]')].map((b) => `${b.getAttribute('data-beat-quest-train')}:${b.getAttribute('data-open') || '0'}`));
    say(`  修行の場: ${JSON.stringify(tr)}`);
    if (await ev(() => { const b = [...document.querySelectorAll('[data-beat-quest-train][data-open="1"]')][0]; if (!b) return false; b.click(); return true; })) {
      await page.waitForTimeout(1200); await shot('feat-train-pick');
      for (let i = 0; i < 6 && (await page.locator('[data-beat-quest-train-intro-next]').count()); i++) { await shot(`feat-train-intro-${i}`); await clickSel('[data-beat-quest-train-intro-next]'); await page.waitForTimeout(700); }
      await page.waitForTimeout(800); await shot('feat-train-card');
      say(`  修行の札: ${String(await textOf('[data-beat-quest-train-card]')).replace(/\s+/g, ' ').slice(0, 160)}`);
      await clickSel('[data-beat-quest-map-go]'); await page.waitForTimeout(2500);
      const r = await fight(); await page.waitForTimeout(2500); await shot('feat-train-result');
      note('修行を1回戦える', r === 'result', `${r} ${String(await textOf('[data-beat-quest-run-result]')).replace(/\s+/g, ' ').slice(0, 160)}`);
    } else note('修行の場が開いている', false, JSON.stringify(tr));
    // HOME へ戻る
    await toQuest(); await page.waitForTimeout(800);
    for (let i = 0; i < 8; i++) { const sc = await ev(SCREEN); if (sc === 'HOME') break; if (!(await clickText('^(←|ビートクエストへ|戻る|もどる|HOME|ホーム|モードを選ぶ)'))) await ev(() => document.querySelector('header button, [aria-label*="戻る"]')?.click()); await page.waitForTimeout(1500); say(`  戻る: ${await ev(SCREEN)}`); }
    const home = (await ev(SCREEN)) === 'HOME'; await shot('feat-home');
    note('HOME へ戻れる', home, await ev(SCREEN));
  } else note('クエストの画面へ戻れる', false, await ev(SCREEN));
  report.sound = await ev(() => window.__snd);
  report.errors = errors; report.turns = { turns, realTurns, realFail };
  report.final = await ev(() => { try { const s = BEAT_QUEST_STORE.get(); return { story: localStorage.getItem('mh_beat_quest_story_v2'), party: s.party.members.map((m) => ({ sp: m.sp, exp: m.exp })), gear: s.gear.items.length, keys: Object.keys(localStorage).filter((k) => /beat_quest/.test(k)) }; } catch (e) { return String(e); } });
  say(`番 ${turns}(本物 ${realTurns}・失敗 ${realFail})・音 ${JSON.stringify(report.sound && { buf: report.sound.buf, media: report.sound.media })}・エラー ${errors.length}`);
  fs.writeFileSync(path.join(OUT, `report-${tag}.json`), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(OUT, `log-${tag}.txt`), log.join('\n'));
  await browser.close(); server.close();
})();
