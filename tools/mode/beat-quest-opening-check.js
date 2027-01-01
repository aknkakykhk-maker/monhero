#!/usr/bin/env node
// ビートクエストの題の画面と旅の絵(社長 12/27 r1226-226〜229)を実際のブラウザで通す。
//   相棒を選んでいない端末で第1話 → 題の画面 →「はじめから」→ 旅の絵(1回だけ)→ 始まりの前半(相棒選びは飛ばさない)。
//   割り付け(ロゴ・3体・ボタン)を6つの大きさで計算して、重なり・はみ出しを見る。保存のキーを増やさない
//   node tools/mode/beat-quest-opening-check.js                    … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/mode/beat-quest-opening-check.js … 止め絵も撮る(縦 390×844。SHOT_W / SHOT_H で替える)
//   保存は試しの端末の中だけ。共有の合計(Supabase)は空の返事にしてある(本番の表には触らない)
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.PORT) || 8973;
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT_DIR, `opening-${name}-${W}x${H}.png`) }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && process.env.DBG) console.log('CONSOLE', m.text().slice(0, 300)); });
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      localStorage.removeItem('mh_beat_quest_starter_v1'); // 相棒をまだ選んでいない端末
      localStorage.removeItem('mh_beat_quest_story_v1');
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); window.__mhBeatQuestSkipOpening = false; });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (x) x.click(); return !!x; }, s);
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む|画面をタップ/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    const waitFor = async (fn, n = 40) => { for (let i = 0; i < n; i++) { if (await page.evaluate(fn)) return true; await page.waitForTimeout(200); } return false; };
    const keysBefore = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mh_beat_quest_')).sort().join(','));
    const toQuest = async () => {
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
      await page.waitForTimeout(600);
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    };
    await toQuest();
    check('① 相棒を選んでいない端末は、前半のお話の前に題の画面', await waitFor(() => !!document.querySelector('[data-beat-quest-opening="end"]'), 60) && await page.locator('[data-event-story]').count() === 0);
    check('① 押さなくても、少しで「はじめから」が出る', await waitFor(() => !!document.querySelector('[data-beat-quest-opening-go]'), 60));
    await shot(page, 'title');
    const text = await page.evaluate(() => document.querySelector('[data-beat-quest-opening]').innerText);
    check('① 字は「演奏で戦う RPG」と「はじめから」だけ(社長 12/27 r1226-226。「つづきから」は出さない)', /演奏で戦う RPG/.test(text) && /はじめから/.test(text) && !/つづきから/.test(text), text.replace(/\s+/g, ' '));
    // 絵: キャンバスが画面いっぱいで、何も描けていない(1色)ままでない
    { const t = await page.evaluate(() => { const c = document.querySelector('[data-beat-quest-title-art]'), r = c.getBoundingClientRect(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); const step = Math.max(1, Math.floor(d.length / 4 / 400)) * 4; for (let i = 0; i < d.length; i += step) s.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4}`); return { colors: s.size, fit: r.width >= innerWidth - 1 && r.height >= innerHeight - 1, doc: document.documentElement.scrollWidth <= innerWidth + 1 }; });
      check('① 題の絵が画面いっぱいに描けている・横にはみ出さない', t.colors >= 20 && t.fit && t.doc, JSON.stringify(t)); }
    // 割り付け: ロゴ・3体・ボタンが画面の中で、重なってはいけない物が重ならない(4つの大きさ + 切り欠き)
    { const bad = await page.evaluate(() => { const out = []; for (const [w, h, sa] of [[390, 844, { t: 47, r: 0, b: 34, l: 0 }], [320, 568, { t: 0, r: 0, b: 0, l: 0 }], [844, 390, { t: 0, r: 47, b: 21, l: 47 }], [568, 320, { t: 0, r: 0, b: 0, l: 0 }], [430, 932, { t: 59, r: 0, b: 34, l: 0 }], [820, 1180, { t: 24, r: 0, b: 20, l: 0 }]]) {
      const L = bqtLayout(w, h, sa, true), lh = L.logo.w * 0.3275, x0 = L.logo.x - L.logo.w / 2, tag = `${w}x${h}`; if (x0 < sa.l || L.logo.x + L.logo.w / 2 > w - sa.r) out.push(`${tag} ロゴが横に出る`); if (L.logo.y - lh / 2 < sa.t + 44) out.push(`${tag} ロゴが右上のボタンに掛かる`); if (L.btn.y + 126 > h - sa.b) out.push(`${tag} ボタンが下に出る`);
      const T = L.team, head = T.tiger[1] - T.tiger[2] * 0.735; if (!L.wide && head < L.words.y + 34) out.push(`${tag} 字がライガーの頭に掛かる`); if (T.mocchi[0] - T.mocchi[2] * 0.451 < sa.l - 1) out.push(`${tag} 大槌が左で切れる`); const right = T.suezo[0] + T.suezo[2] * 0.283; if (right > (L.wide ? x0 + 8 : w)) out.push(`${tag} スエゾーが右で当たる`); if (Math.max(T.suezo[1], T.mocchi[1]) > (L.wide ? h : L.btn.y)) out.push(`${tag} 足がボタンに掛かる`); }
      return out; }); check('① ロゴ・3体・ボタンが、どの大きさでも画面の中で重ならない', !bad.length, bad.join(' / ')); }

    // タイトルを閉じてモード選びへ戻る。選ぶ前に保存は変えない。同じ画面を再び開く。
    const savedText = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => /^mh_beat_quest_open_/.test(k)).sort().map(k => [k,localStorage.getItem(k)])));
    const seedRows = (n) => page.evaluate((count) => {
      const prefix = BEAT_QUEST_SLOT_PREFIX;
      for (let i = 1; i <= 3; i++) {
        const pre = prefix + (i === 1 ? '' : 'slot' + i + '_');
        for (const f of ['starter_v2','party_v2','story_v2','played_v1']) localStorage.removeItem(pre + f);
        if (i <= count) {
          localStorage.setItem(pre + 'starter_v2', JSON.stringify({ v:1,pick:'Mocchi',joined:['Tiger','Suezo'] }));
          localStorage.setItem(pre + 'party_v2', JSON.stringify({ members:['Mocchi','Tiger','Suezo'].map(sp=>({sp,exp:100})) }));
          localStorage.setItem(pre + 'story_v2', JSON.stringify({v:1,started:[1],cleared:[1]}));
          localStorage.setItem(pre + 'played_v1', String(1798580000000+i*60000));
        }
      }
    }, n);
    const titleBack = async () => { await page.locator('[data-beat-quest-title-back]').click(); await page.locator('[data-beat-quest-opening="end"]').waitFor({state:'detached'}); };
    const openTitle = async () => { await page.locator('[data-rhythm-mode-hub-open]').click(); await page.locator('[data-beat-quest-opening-go]').waitFor({timeout:15000}); await page.waitForTimeout(400); };
    const beforeMenu = await savedText();
    check('① モード選びの石にデータボタンが無い', await page.locator('[data-beat-quest-slot-open="mode"]').count() === 0);
    for(const n of [0,1,2,3]) {
      await titleBack(); await seedRows(n); const before = await savedText(); await openTitle();
      check('① 記録'+n+'つ: はじめから・つづきから・管理の出し分け',await page.locator('[data-beat-quest-title-new]').count() === 1 && await page.locator('[data-beat-quest-title-continue]').count() === (n ? 1 : 0) && await page.locator('[data-beat-quest-title-manage]').count() === (n ? 1 : 0));
      for(const [w,h] of [[390,664],[844,390],[320,568],[568,320]]) {
        await page.setViewportSize({width:w,height:h}); await page.waitForTimeout(450);
        const fits = await page.evaluate(() => {const m=document.querySelector('.bqtt-menu'), words=document.querySelector('.bqtt-words').getBoundingClientRect(), buttons=[...m.querySelectorAll('button')].map(b=>b.getBoundingClientRect()), base=m.getBoundingClientRect();return buttons.every((q,i)=>q.width>=44&&q.height>=44&&q.x>=0&&q.y>=base.top-1&&q.y>=words.bottom-1&&q.right<=innerWidth+1&&q.bottom<=innerHeight+1 && (!i || q.top>=buttons[i-1].bottom-1 || (Math.abs(q.top-buttons[i-1].top)<1 && q.left>=buttons[i-1].right-1)))&&[...document.querySelectorAll('.bqtt-back,.bqtt-top button')].every(b=>{const q=b.getBoundingClientRect();return q.width>=44&&q.height>=44&&q.x>=0&&q.y>=0&&q.right<=innerWidth+1&&q.bottom<=innerHeight+1;});});
        check('① 記録'+n+'つ '+w+'×'+h+' で操作部が画面内',fits);
        if (SHOT_DIR && n !== 2) await page.screenshot({path:path.join(SHOT_DIR,'title-'+n+'-'+w+'x'+h+'.png')});
      }
      if(n > 1) {
        await page.locator('[data-beat-quest-title-continue]').click(); await page.locator('[data-beat-quest-slots]').waitFor();
        await page.locator('[data-beat-quest-slots] [data-beat-quest-slot]').first().waitFor();
        check('① 続きの窓は使用データ'+n+'つだけ、最近の印は1つ',await page.locator('[data-beat-quest-slots] [data-beat-quest-slot]').count()===n && await page.locator('[data-beat-quest-slots]').getByText('最後に遊んだ',{exact:true}).count()===1);
        await page.locator('[data-beat-quest-slots]').getByRole('button',{name:'閉じる',exact:true}).click();
      }
      if(n === 3) {
        await page.locator('[data-beat-quest-title-new]').click(); await page.locator('[data-beat-quest-slots] [data-beat-quest-slot]').first().waitFor();
        check('① 満杯は消す窓だけ。勝手に選び直さない',await page.locator('[data-beat-quest-slots]').getByText('空きがありません。消すデータを選んでください。',{exact:true}).count()===1 && await page.locator('[data-beat-quest-slots] [data-beat-quest-slot]:disabled').count()===3);
        await page.locator('[data-beat-quest-slots]').getByRole('button',{name:'閉じる',exact:true}).click();
      }
      check('① 開いて閉じる・続き/満杯の窓を見るだけなら記録不変',await savedText()===before);
      await page.setViewportSize({width:W,height:H});
    }
    await titleBack(); await seedRows(0); check('① テスト前の空き状態へ戻る',await savedText()===beforeMenu); await openTitle();
    await page.evaluate(() => document.querySelector('[data-beat-quest-opening-go]')?.click());
    const section = id => page.locator('[data-event-story="' + id + '"]');
    const skipSection = async id => {
      const root = section(id); await root.waitFor({ timeout:15000 }); if (await root.locator('[aria-label*="。次へ"]').count()) await root.locator('[aria-label*="。次へ"]').first().click(); const skip = root.getByRole('button',{name:/^スキップ/}).first();
      await skip.click(); if (await root.isVisible()) { const yes=root.getByRole('button',{name:/^(スキップする|はい|スキップ)$/}).last(); if(await yes.isVisible())await yes.click(); }
      await root.waitFor({state:'detached',timeout:10000});
    };
    check('① タイトルを開いた直後は小包から', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_parcel"]'),60));
    await shot(page,'parcel'); await skipSection('bq_ch1_ep1_parcel');
    check('① 小包の次に短い第0章だけが開く',await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_prologue"]') && !document.querySelector('[data-beat-quest-opening]'),60));
    await shot(page,'young'); await skipSection('bq_ch1_ep1_prologue');
    // 旅の絵: 1回だけ。押すと次の場面へ進む・言葉が1つ出る・右上で全部飛ばせる
    check('① 第0章の次に旅の絵へ', await waitFor(() => !!document.querySelector('[data-beat-quest-opening="trip"]'), 60) && await page.locator('[data-beat-quest-opening-skip]').count() === 1);
    for (let i = 0; i < 6; i++) { await page.evaluate(() => document.querySelector('[data-beat-quest-opening="trip"]')?.click()); await page.waitForTimeout(120); if (i === 2) await shot(page, 'trip'); }
    check('① 旅の絵の終わりに「消えた歌を、取り戻せ」', await waitFor(() => /消えた歌を、取り戻せ/.test((document.querySelector('[data-beat-quest-trip-line]') || {}).textContent || ''), 40));
    { const bad = await page.evaluate(() => { const el = document.querySelector('[data-beat-quest-trip-line]'), out = []; if (!el) return ['言葉が無い']; const an = el.getAnimations(), one = parseFloat(getComputedStyle(el).fontSize) * 1.9; an.forEach((a) => a.pause());
      for (const w of [390, 320]) for (const ms of [0, 200, 600, 1100]) { el.style.width = `${w}px`; el.style.right = 'auto'; an.forEach((a) => { a.currentTime = ms; }); const r = document.createRange(); r.selectNodeContents(el); const lines = new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size; if (lines !== 1 || el.offsetHeight > one || (w >= innerWidth && el.scrollWidth > w + 1)) out.push(`${w}幅 ${ms}ms ${lines}行 ${el.scrollWidth}`); } el.style.width = ''; el.style.right = ''; an.forEach((a) => a.play()); return out; });
      check('① その言葉は、出はじめから1行(r1226-266)', !bad.length, bad.join(' / ')); }
    await shot(page, 'line');
    // 始まりは前半だけ(2026-12-24 書き直し・r1223-252)。第0章はこの前に終えた。地図からの回想は別
    const preOk = () => page.evaluate(() => { const pre = beatQuestLiveStoryOf('bq_ch1_ep1_pre').script; return !!pre[pre.length - 1].pickHere && !pre.some((l) => l && (l.need === 'pick' || /^第0章/.test(l.fxText || ''))) && pre.some((l) => /第1話 旅立ちの朝/.test((l && l.fxText) || '')); });
    check('② 旅の絵が終わると始まりの前半(相棒選びの前)へ', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_pre"]'), 40) && await page.locator('[data-beat-quest-opening]').count() === 0);
    check('② その台本に第0章は無く、相棒を選ぶ行で終わる(相棒の名前の行は無い)', await preOk());
    // 閉じて開き直すと(相棒はまだ)もう一度出て、スキップでも前半へ進む
    await page.reload({ waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) { if (await page.locator('.mh-home-player').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む|画面をタップ/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); }
    for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    await toQuest();
    check('③ 相棒が決まるまでは開き直すともう一度出る', await waitFor(() => !!document.querySelector('[data-beat-quest-opening]'), 60));
    await waitFor(() => !!document.querySelector('[data-beat-quest-opening-go]'), 60); await page.evaluate(() => document.querySelector('[data-beat-quest-opening-go]').click());
    check('③ 2回目は旅の絵を出さずに前半へ進む(相棒選びは飛ばさない)', await waitFor(() => !!document.querySelector('[data-event-story="bq_ch1_ep1_pre"]'), 40) && await page.locator('[data-beat-quest-opening]').count() === 0 && await preOk());
    const keysAfter = await page.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mh_beat_quest_') && !/_(story|tx|ui|best|rank|weekly|party)_v\d$/.test(k)).sort().join(','));
    check('④ 題の画面と旅の絵は保存のキーを増やさない(見た印は遊び方の案内と同じ箱)', !/opening|title|trip/.test(keysAfter), keysAfter);
    void keysBefore;
    // ⑤ データを替えた時は、開き直さずにその場で入口へ着く。モンヒロの起動画面は1回も見えない(社長 2026-12-30)
    const boot = async () => { for (let i = 0; i < 80; i++) { if (await page.locator('.mh-home-player').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む|画面をタップ/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); } for (let i = 0; i < 10; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); } };
    await seedRows(2); await page.reload({ waitUntil: 'domcontentloaded' }); await boot();
    check('⑤ ふつうに開いた時は、重ねる絵を出さない', await page.locator('#mh-bq-curtain').count() === 0);
    await toQuest(); await page.locator('[data-beat-quest-title-continue]').click(); await page.evaluate(() => { window.__sameDoc = 1; }); await page.locator('[data-beat-quest-slots] [data-beat-quest-slot="2"]').click();
    await page.waitForFunction(() => BEAT_QUEST_SLOT === 2 && !!document.querySelector('[data-rhythm-hub]') && !document.querySelector('[data-beat-quest-slot-transition]'), null, { timeout: 15000 });
    check('⑤ データを替えても開き直さず、選んだデータの入口に着く', await page.evaluate(() => window.__sameDoc === 1 && !document.getElementById('mh-bq-curtain')));
    // 保存できない・終わらない時の逃げ道(開き直し)。その間はビートクエストの題の絵だけが見える
    await page.evaluate(() => { const p = JSON.parse(beatQuestSlotPickRaw()); beatQuestSlotReturnSet(p, 'enter'); location.reload(); });
    await page.locator('#mh-bq-curtain').waitFor({ timeout: 20000 });
    let bare = 0, seen = 0, hub = false;
    for (let i = 0; i < 400 && !hub; i++) { const q = await page.evaluate(() => { const c = document.getElementById('mh-bq-curtain'), top = document.elementFromPoint(innerWidth / 2, innerHeight / 2), h = !!document.querySelector('[data-rhythm-hub]'); return { cover: !!c && (c === top || c.contains(top)), hub: h && !c, fade: h && !!c }; }).catch(() => null); if (q) { if (q.hub) hub = true; else if (q.cover) seen++; else if (!q.fade) bare++; } await page.waitForTimeout(100); }
    check('⑤ 逃げ道の開き直しでも、ビートクエストの絵のまま入口へ着く', hub && seen > 0 && bare === 0, JSON.stringify({ hub, seen, bare }));
    check('⑤ 着いた後は絵が残らず、選んだデータで開いている', await page.locator('#mh-bq-curtain').count() === 0 && await page.evaluate(() => BEAT_QUEST_SLOT) === 2);
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
