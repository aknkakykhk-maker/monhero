#!/usr/bin/env node
// 演奏中の表示「刃」(30-rhythm-hud-look.jsx)を、画面の大きさ × 状態ごとに開いて確かめる(止め絵も撮れる)。
//   node tools/mode/rhythm-hud-look-shots.js                              … 確かめるだけ(約1分)
//   node tools/mode/rhythm-hud-look-shots.js --out <フォルダ>              … 止め絵も撮る
//     [--views 縦,375,360,320,横,小横,回,小回] [--set '{"comboPosition":"LEFT"}'(音ゲー設定に重ねる)] [--name <止め絵の名前の頭>] [--stage mid|off] [--song <id>] [--diff <難易度>] [--font <字体の名前>(画面の字体をこれに替える。幅の広い字体の端末の代わり)]
// 状態: ふつう / コンボ1523・100万点(ランクの札・減った数も) / コンボ999(数がいちばん大きい) / 弾んだ所(数が増えた弾みがいちばん大きい瞬間) / 100コンボ(100ごとのふくらみがいちばん大きい瞬間) / ライフ少ない / DOWN / 能力(4体の名前の札をぜんぶ出す) / 取った瞬間(いちばん大きくなった所)。点やライフの字は、画面へ出す値(hud)だけを撮影用のブラウザの中で決める(判定・記録には触れない)。
// 見るもの:
//   ・表示どうし・表示とマスモンの絵が重ならない・画面の外へ出ない
//   ・表示とマスモンが、道(空中のある譜面では、空中の面のふち)に入り込まない … 叩く邪魔をしない。コンボは、数と下の字を別々に、色の付いている所で測る
//   ・空中と地上の判定の字が、重ならない・判定線にかからない・道の真ん中にある。横の画面では、地上の字が判定線の下にある(ノーツを隠さない)
//   ・コンボの段が上がる・桁が増える瞬間に、数字をその場で焼かない(先に少しずつ焼いてある)
//   ・始まりの幕のジャケットが、その場所から棒へ飛んで吊られる(幕を作り替えた時に出発点を見失って、飛ばなくなった事がある・2026-12-23 r1223-156)。演出を軽くする設定・吊り画面が無い段では飛ばない
//   ・ページのエラーが無い
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const { passTitle, waitTitle } = require('../boot/pass-boot');
const arg = (n, d = '') => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(0); } }
const { inPage: animCaughtUp } = require('../browser/anim-caught-up');
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed.js'));
const OUT = arg('out') ? path.resolve(arg('out')) : '', STAGE = arg('stage', 'off'), SONG = arg('song', 'almagest'), DIFF = arg('diff', 'HELL');
const SET = JSON.parse(arg('set', '{}')), NAME = arg('name'), FONT = arg('font'), VIEWS = arg('views', '縦,375,320,横,小横,回').split(','), SIZE = { 縦: [390, 844], 375: [375, 667], 360: [360, 640], 320: [320, 568], 横: [844, 390], 小横: [568, 320], 回: [390, 844], 小回: [320, 568] };
const mime = (f) => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream');
const seed = () => `(() => { const put=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));};
  put('mh_breeder_name','モンヒロ太郎');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);
  for(const k of ['mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_rhythm_hell_story_seen_v1','mh_story_assistant_chat_seen_v1'])put(k,true);
  put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_rhythm_owned_songs_v1',['${SONG}']);
  put('mh_masu_mons',[['promo-mocchi','Mocchi','モッチー'],['promo-golem','Golem','ゴーレム'],['promo-suezo','Suezo','スエゾー'],['promo-tiger','Tiger','タイガー']].map(([id,baseId,name])=>({id,baseId,name,createdAt:1767225600000})));
  put('mh_rhythm_monsters_v1',['promo-mocchi','promo-suezo','promo-golem','promo-tiger']);
  put('mh_rhythm_best_v1',{'${SONG}':Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'].map(d=>[d,{bestScore:930000,maxCombo:10,played:true,clear:true}]))});
  localStorage.setItem('mh_rhythm_canvas_v1','webgl');${STAGE !== 'off' ? `localStorage.setItem('mh_rhythm_stage3d_proto_v1','${STAGE}');` : ''}localStorage.setItem('mh_rhythm_hud_look_v1','1');put('mh_rhythm_settings_v1',${JSON.stringify(SET)});})()`;
let failed = 0;
const NAMES = { 点: '[data-rhythm-score]', ランク: '[data-rhythm-rank-badge]', 点の刃: '[data-hl-edge]', 難易度の札: '[data-rhythm-hud-row2]>span:first-child', レベル: '[data-rhythm-mode-label]', 曲名: '[data-rhythm-hud-song]', ジャケット: '[data-hl-jacket]', ラッキー: '[data-rhythm-luck]', ライフの数: '[data-rhythm-life-value]', ライフの刃: '[data-rhythm-life-track]', 残り時間: '[data-hl-left]', 曲の進み: '[data-hl-line]', ベスト比: '[data-rhythm-pace]', コンボ: '[data-rhythm-combo-box]', ランクの札: '[data-hl-rankup]', 減った数: '[data-rhythm-life-damage]', 自己ベスト更新: '[data-hl-record]', 一時停止: '[data-rhythm-pause]', 吊り棒: '[data-hl-rail]', 印: '[data-rhythm-play-mode]', まとめた残り: '[data-rhythm-ability-badge]' };
// 大きさを決めた箱に入れた字は、箱でなく字そのもので測る
const TEXT = ['点', 'ベスト比', '残り時間', 'まとめた残り'];
// 「重いので演出を控えめにしました」の知らせの、いまの形(部品のソースから取る)
const CAP_NOTICE = (fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/30-rhythm-play.jsx'), 'utf8').match(/data-rhythm-effect-cap-notice role="status" className="([^"]+)">(.*?)<\/div>/) || []).slice(1, 3); if (CAP_NOTICE.length !== 2) { console.log('NG: 演出を控えめにした知らせの部品が見つからない'); process.exit(1); }

async function run(browser, view) {
  const [w, h] = SIZE[view], label = NAME ? `${NAME}・${view}` : view, file = (n) => path.join(OUT, `${NAME ? NAME + '-' : ''}${view}-${n}.png`);
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
  await context.route('**/*', (route) => {
    const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (!m) return /supabase\.co/.test(u) ? sb.handle(route) : route.abort();
    const f = path.join(ROOT, decodeURIComponent(m[1].split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } });
  });
  await context.addInitScript(() => { window.__mhSupabaseStubbed = true; }); await context.addInitScript(seed()); await context.addInitScript(eventStorySeed());
  const page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const click = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
  const down = (s) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true })); }, s);
  const shut = async (n) => { for (let i = 0; i < n; i++) { if (!(await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(250); } };
  await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  if (FONT) await page.addStyleTag({ content: `body,main{font-family:"${FONT}",sans-serif!important}` });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 }); await down({ text: 'TAP TO START' });
  await waitTitle(page, { timeout: 60000 }); await page.waitForTimeout(400); await passTitle(page, { by: 'pointerdown' });
  await page.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await page.waitForTimeout(1200); await shut(12);
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(1500); await shut(6); await click('ソロライブ'); await page.waitForTimeout(1500); await shut(3);
  if (view.includes('回')) { await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await page.waitForTimeout(1000); }
  await page.evaluate((s) => document.querySelector(`[data-rhythm-song-row="${s}"]`)?.click(), SONG); await page.waitForTimeout(900);
  await page.evaluate((d) => document.querySelector(`[data-rhythm-difficulty="${d}"]`)?.click(), DIFF); await page.waitForTimeout(500);
  // 飛び始めた瞬間に、飛ぶ絵が幕のジャケットにぴったり重なっているか(ずれ = いちばん離れたふちの差)を控える
  // (曲を始める前から見張る。混んだ台では、幕が開いた後に見張りを付けて「飛ぶ動きが始まらない」と数えた・2026-12-26 の CI)
  await page.evaluate(animCaughtUp);
  await page.evaluate(() => { window.__fly = { count: 0 }; new MutationObserver((list) => { const root = list[0].target; if (!root.hasAttribute('data-hl-flying')) { window.__fly.done = true; return; } const R = (e) => RHYTHM_VIEW_ROTATION.rectOf(e), art = root.querySelector('[data-rhythm-song-intro-art]'), rim = root.querySelector('[data-hl-fly-rim="from"]'), f = window.__fly; f.count++; f.at = performance.now(); f.anims = __animFinite(root); f.moving = root.querySelector('[data-hl-fly]').getAnimations().length; if (art && rim) { const a = R(art), b = R(rim); f.gap = Math.max(...['left', 'top', 'width', 'height'].map((k) => Math.abs(a[k] - b[k]))); f.hidden = getComputedStyle(art).visibility === 'hidden'; } }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-hl-flying'] }); });
  if (!(await click('^(▶\\s*)?決定$'))) throw new Error('曲を始められない');
  const calm = SET.lightweightMode === true || SET.effectAmount === 'MINIMAL';   // この設定では、始まりの幕を出さない(いまの表示と同じ決まり)
  // 新しいホームの印が入の時は「刃」でも円盤石の輪(21-ring-load.jsx・2026-12-23 社長の選択 r1223-119)、切の時は「刃」専用の幕。どちらが出ても、同じ項目を測る
  if (!calm) await page.waitForFunction(() => !!document.querySelector('[data-hl-intro-art],[data-intro-ring] [data-rhythm-song-intro-art]'), null, { timeout: 20000 });
  // 始まりの幕: 曲名・難易度・ジャケットが幕の中に収まる(入ってくる動きは終わらせて、止まった形を測る。最初のコマの覆い data-hl-cover には中身が無い)
  const intro = calm ? [] : await page.evaluate(() => { const ring = document.querySelector('[data-intro-ring]'), box = ring || document.querySelector('[data-hl-intro]:not([data-hl-cover])'); box.getAnimations({ subtree: true }).forEach((a) => { try { a.finish(); } catch {} }); const R = (e) => RHYTHM_VIEW_ROTATION.rectOf(e), b = R(box), out = []; for (const [n, s] of [['ジャケット', ring ? '[data-rhythm-song-intro-art]' : '[data-hl-intro-art]'], ['曲名', '[data-rhythm-song-intro-title]'], ['難易度', ring ? '[data-rhythm-song-intro-difficulty]' : '[data-hl-plate]']]) { const e = box.querySelector(s); if (!e) { out.push(`${n}が無い`); continue; } const r = R(e); if (r.left < b.left - 1 || r.top < b.top - 1 || r.left + r.width > b.left + b.width + 12 || r.top + r.height > b.top + b.height + 1) out.push(`${n}が幕の外`); } return out; });
  if (OUT && !calm) await page.screenshot({ path: file('始まり') });
  if (intro.length) { failed++; console.log(`✗ ${label} 始まり: ${intro.join(' / ')}`); } else console.log(`✓ ${label} 始まり`);
  await page.evaluate(() => { const i = document.querySelector('[data-intro-ring],[data-hl-intro]'); i && i.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  await page.waitForFunction(() => window.__mhTestHooks?.rhythmSongMs?.() > 900, null, { timeout: 60000, polling: 100 });
  // 混んだ台では、曲の時計とタイマーは進むのに、描画のコマだけが何秒も止まる(2026-12-26 の CI。飛ぶ動きと滑り込みが途中のまま測って赤になった)。
  // 幕が開いてからここまでの実際の時間と同じだけ、動きの時計(コマで進む)も進むのを待ってから判定する。コマが出ていれば待たない。長すぎる・終わらない動きは、待った後も残るので今までどおり落ちる
  await page.evaluate(() => { const f = window.__fly; return f.at === undefined ? null : __animCaughtUp(f.anims, f.at); });
  const fly = await page.evaluate(() => { const j = document.querySelector('[data-hl-jacket]'), f = window.__fly; return { ...f, hangs: !!j && getComputedStyle(j).display !== 'none', baked: !!document.querySelector('[data-hl-baked]'), left: !!document.querySelector('[data-hl-flying]') }; });
  const flyBad = calm || !fly.hangs ? (fly.count ? ['飛ばないはずの設定で飛んだ'] : []) : [!fly.count && '飛ぶ動きが始まらない(出発点 RHYTHM_HUD_LOOK_FLY_FROM が、いまの幕のジャケットに当たっているか)', fly.count > 1 && `${fly.count}回飛んだ`, fly.count && !fly.moving && '飛ぶ絵が動いていない', fly.count && !(fly.gap <= 2) && `出だしが幕のジャケットとずれる(${fly.gap}px)`, fly.count && !fly.hidden && 'ジャケットが2枚見える', fly.left && '曲が始まっても飛んだまま', !fly.baked && '棒に吊られていない'].filter(Boolean);
  if (flyBad.length) { failed++; console.log(`✗ ${label} ジャケットが飛んで吊られる: ${flyBad.join(' / ')}`); } else console.log(`✓ ${label} ${calm || !fly.hangs ? 'ジャケットは飛ばない(この設定・この段の決まり)' : 'ジャケットが飛んで吊られる'}`);
  // 値を変えた後のコマが出るまで待つ(コマが止まっている間に測らない)
  const painted = () => page.evaluate(() => new Promise((done) => { const end = setTimeout(done, 20000); requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(end); done(); })); }));
  const AM = { MARVELOUS: 9, EXCELLENT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 };
  const states = [['ふつう', { score: 388808, combo: 64, last: 'MARVELOUS', lastPrecise: false, fastSlow: 'FAST', skyLast: 'GREAT', skyFastSlow: 'SLOW', counts: AM, life: 1000 }],
    ['コンボ1523', { score: 1004268, combo: 1523, last: 'MARVELOUS', lastPrecise: true, fastSlow: '', skyLast: '', counts: AM, life: 760 }],
    ['コンボ999', { score: 988888, combo: 999, last: 'MARVELOUS', lastPrecise: false, fastSlow: '', skyLast: '', counts: AM, life: 1000 }],   // 3けたで、段がいちばん上(数がいちばん大きい)
    ['弾んだ所999', { score: 988888, combo: 999, last: 'MARVELOUS', lastPrecise: false, fastSlow: '', skyLast: '', counts: AM, life: 1000 }],
    ['弾んだ所', { score: 749223, combo: 286, last: 'MARVELOUS', lastPrecise: false, fastSlow: '', skyLast: '', counts: { ...AM, MISS: 1 }, life: 950 }],
    ['100コンボ', { score: 749223, combo: 500, last: 'MARVELOUS', lastPrecise: false, fastSlow: '', skyLast: '', counts: AM, life: 950 }],
    ['ライフ少ない', { score: 204100, combo: 7, last: 'GOOD', lastPrecise: false, fastSlow: 'SLOW', counts: { ...AM, MISS: 5 }, life: 180 }],
    ['DOWN', { score: 204100, combo: 0, last: 'MISS', lastPrecise: false, fastSlow: '', counts: { ...AM, MISS: 9 }, life: 0 }],
    ['能力', { score: 388808, combo: 64, last: 'MARVELOUS', lastPrecise: false, fastSlow: '', counts: AM, life: 1000 }],
    ['取った瞬間', { score: 388808, combo: 64, last: 'MARVELOUS', lastPrecise: false, fastSlow: '', counts: AM, life: 1000 }]];
  // 見ている間は、演奏の側からの書き換え(叩かないので MISS が続く)を止めて、決めた値だけを出す
  await page.evaluate(() => { const h = RHYTHM_PLAY_WATCH.hud; h._mhSet = h.set; h.set = () => {}; });
  for (const [name, patch] of states) {
    const setAt = await page.evaluate((p) => { RHYTHM_PLAY_WATCH.hud._mhSet(p); const e = document.querySelector('[data-rhythm-pace]'); if (e) { e.hidden = false; e.textContent = 'ベスト比 +119,070'; } return performance.now(); }, patch); await page.waitForTimeout(name === 'コンボ1523' ? 60 : 500); await painted();
    // 値を変えて始まった動き(10万点ごとに点の字が0.3秒弾む・など)も、待った時間と同じだけコマの上で進んでから測る。コマが止まっていた台で、弾んだ途中を「点が道へ7px入る」と数えた(2026-12-26)
    await page.evaluate((t) => __animCaughtUp(__animFinite(document.querySelector('main[data-rhythm-tap-test]')), t), setAt);
    // 出てくる途中の札は、決まった所まで進めてから測る(滑り込む途中を測ると、画面の外と数えてしまう)
    if (name === 'コンボ1523') { await page.waitForFunction(() => document.querySelector('[data-hl-rankup]')?.getAnimations().length > 0, null, { timeout: 1500, polling: 30 }).catch(() => {}); await page.evaluate(() => { for (const a of document.querySelector('[data-hl-rankup]')?.getAnimations() || []) { a.pause(); a.currentTime = 600; } for (const a of document.querySelector('[data-hl-record]')?.getAnimations() || []) a.finish(); }); await page.waitForTimeout(120); }
    if (/^弾んだ所|^100コンボ$/.test(name)) await page.evaluate((n) => { const box = document.querySelector('[data-rhythm-combo-box]'), cv = document.querySelector('[data-hl-ink="combo"]'); if (!box || !cv) return; let list; if (n !== '100コンボ') { RHYTHM_HUD_INK.comboPop(); list = cv.getAnimations(); list.forEach((a) => { a.pause(); a.currentTime = 0; }); } else { const m = box.animate(rhythmHudLookMilestone(box.closest('main')), { duration: RHYTHM_HUD_LOOK_MILESTONE_MS }); m.pause(); m.currentTime = RHYTHM_HUD_LOOK_MILESTONE_MS * .14; list = [m]; } window.__pops = [...list]; }, name);
    await page.evaluate(() => document.querySelector('[data-rhythm-rank-badge]')?.getAnimations().forEach((a) => { try { a.finish(); } catch {} }));   // ランクが上がった瞬間の弾み(0.76秒)は、止まった形で測る
    await page.evaluate((n) => document.querySelectorAll('[data-rhythm-side-monster]').forEach((e) => { if (n === '能力') { e.dataset.rhythmSideActive = '1'; const b = e.querySelector('[data-hl-secs]'); if (b) { b.textContent = '12.8'; b.style.opacity = '1'; } } if (n === '取った瞬間') { e.dataset.rhythmSideHit = '1'; e.querySelector('[data-rhythm-side-monster-art]').getAnimations().forEach((a) => { try { a.pause(); a.currentTime = a.animationName ? 280 : 0; } catch {} }); e.querySelector('[data-hl-name]')?.getAnimations().forEach((a) => { try { a.finish(); } catch {} }); } }), name);
    if (OUT) await page.screenshot({ path: file(name) });
    await page.evaluate((v) => { window.__capNotice = v; }, CAP_NOTICE);
    const bad = await page.evaluate(([names, hit, text, center, swell]) => {
      const R = (e) => { const r = RHYTHM_VIEW_ROTATION.rectOf(e); return { l: r.left, t: r.top, r: r.left + r.width, b: r.top + r.height }; }, main = document.querySelector('main[data-rhythm-tap-test]'), m = R(main), a = R(document.querySelector('[data-rhythm-play-area]')), out = [], box = {};
      for (const k in names) { const e = document.querySelector(names[k]); if (!e || (getComputedStyle(e).visibility === 'hidden' && k !== 'ジャケット') /* 吊り画面は焼いた絵に替わるので、同じ場所の元の箱で見る */ || +getComputedStyle(e).opacity < .3 || (!e.textContent.trim() && /札|数$/.test(k))) continue; let r = R(e); if (text.includes(k)) { const g = document.createRange(); g.selectNodeContents(e); const t = R(g); if (t.r > t.l) r = { l: Math.max(r.l - 3, t.l), r: t.r, t: t.t, b: Math.min(r.b, t.b) }; } if (r.r - r.l > 0 && r.b - r.t > 0) box[k] = r; }
      if (box.一時停止) { const r = box.一時停止, x = (r.l + r.r) / 2, y = (r.t + r.b) / 2; box.一時停止 = { l: x - 8, r: x + 8, t: y - 9, b: y + 9 }; }   // 見えるのは真ん中の2本の棒だけ(押せる所は44px)
      // 板(canvas)に描いた字の、色の付いている所
      const inkOf = (cv) => { if (!cv || !cv.width || cv.style.opacity === '0') return null; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let x0 = cv.width, x1 = 0, y0 = cv.height, y1 = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 60) { const n = (i - 3) / 4, x = n % cv.width, y = (n - x) / cv.width; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0) return null; const c = R(cv), k = (c.r - c.l) / cv.width; return { l: c.l + x0 * k, r: c.l + x1 * k, t: c.t + y0 * k, b: c.t + y1 * k }; };
      // コンボは、数(板に描いた字)と下の字(COMBO・FULL COMBO・ALL MARVELOUS)を別の物として測る。箱は場所取りの字で大きいことがあるので使わない
      const num = inkOf(document.querySelector('[data-hl-ink="combo"]')), tag = [...document.querySelectorAll('[data-rhythm-combo-label],[data-rhythm-combo-status-mark]')].filter((e) => e.offsetHeight)[0];
      if (box.コンボ && !num) out.push('コンボの数が見えない'); else if (box.コンボ) { box.コンボ = num; if (tag) { const g = document.createRange(); g.selectNodeContents(tag); box.コンボの下の字 = R(g); const hide = num.b - R(tag).t; if (hide > 1.5) out.push(`コンボの数が下の字を隠す(${hide.toFixed(0)}px)`); } }
      const words = [['地上の字', '[data-rhythm-judgment-display]'], ['空中の字', '[data-rhythm-sky-judgment-display]']].map(([n, s]) => [n, inkOf(document.querySelector(`${s} [data-hl-ink]`))]).filter((x) => x[1]);
      if (words.length === 2) { const [p, q] = words.map((x) => x[1]), y = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (y > 1) out.push(`空中と地上の判定の字が重なる(${y.toFixed(0)}px)`); }
      const H0 = a.b - a.t, lineY = a.t + H0 * RHYTHM_JUDGMENT_LINE_Y.ratio, skyY = document.querySelector('[data-rhythm-sky-judgment-display]') ? lineY - H0 * RHYTHM_SKY_LIFT.ratio : 0; for (const [n, r] of words) for (const [m2, y] of [['地上の線', lineY], ['空中の線', skyY]]) if (y && r.t < y - 2 && r.b > y + 2) out.push(`${n}が${m2}にかかる`);
      // 横の画面では、地上の字を判定線の下(ノーツが来ない所)へ置く。線の上だと、叩く直前のノーツを隠す(2026-12-24 r1223-214 社長の選択)。線の下が狭い設定(判定線の高さが低い)のときだけ、線の上のまま
      const low = main.getAttribute('data-hl-low'), wideNow = a.r - a.l > H0; if (!wideNow && low) out.push('縦の画面なのに、判定の字が線の下へ下がっている'); if (wideNow && !low && (a.b - lineY) >= 17 + (19 + (document.querySelector('[data-rhythm-timing-meter]') ? 36 : 22)) * (parseFloat(main.style.getPropertyValue('--hl-jk')) || 1)) out.push('横の画面なのに、判定の字が線の上にある(ノーツを隠す)');
      if (low) for (const [n, r] of words.filter((x) => x[0] === '地上の字')) { if (r.t < lineY + 1) out.push(`${n}が判定線にかかる`); if (r.b > a.b + 1) out.push(`${n}が演奏の場所の下へはみ出す(${(r.b - a.b).toFixed(0)}px)`); }
      // 「重いので演出を控えめにしました」の知らせ(まれに2.5秒)。同じ箱へ仮に置いて、下へ移した判定の字と重ならないかを見る
      const jd = document.querySelector('[data-rhythm-judgment-display]'); if (low && jd && window.__capNotice) { const n = document.createElement('div'); n.setAttribute('data-rhythm-effect-cap-notice', ''); [n.className, n.innerHTML] = window.__capNotice; jd.parentElement.append(n); const q = R(n); n.remove(); for (const [name, r] of words) if (Math.min(q.r, r.r) - Math.max(q.l, r.l) > 1 && Math.min(q.b, r.b) - Math.max(q.t, r.t) > 1) out.push(`演出を控えめにした知らせが${name}に重なる`); if (q.l < m.l || q.b > m.b) out.push('演出を控えめにした知らせが画面の外'); }
      if (low && document.querySelector('[data-rhythm-timing-meter]')) { const q = R(document.querySelector('[data-rhythm-timing-meter]')), w = words.find((x) => x[0] === '地上の字'); if (q.b > a.b + 1) out.push('ずれメーターが演奏の場所の下へはみ出す'); if (w && q.t < w[1].b - 2 && q.b > w[1].t) out.push('ずれメーターが判定の字に重なる'); }
      if (!main.hasAttribute('data-hl-tight') && low !== '2') for (const [n, r] of words.filter((x) => x[0] === '地上の字')) { const dx = (r.l + r.r) / 2 - (a.l + a.r) / 2; if (Math.abs(dx) > 3) out.push(`${n}が道の真ん中から ${dx.toFixed(1)}px ずれる`); }   // 空中と、背の低い画面の地上は、FAST/SLOW が横に付くので見ない
      const arts = {}; document.querySelectorAll('[data-rhythm-side-monster]').forEach((e) => { const n = e.dataset.rhythmSideMonster, f = e.querySelector('[data-hl-foot]'), g = e.querySelector('[data-rhythm-side-monster-art]'), t = e.querySelector('[data-hl-name]'); if (f) box[`マスモン${n}`] = R(f); if (g) { const r = R(g), h = r.b - r.t, w = r.r - r.l; arts[n] = { l: r.l + w * .12, r: r.r - w * .12, t: r.t + h * .1, b: r.b }; } if (t && +getComputedStyle(t).opacity > .3 && getComputedStyle(t).display !== 'none') box[`能力の札${n}`] = R(t); const q = e.querySelector('[data-hl-secs]'); if (q && +q.style.opacity > .3) box[`秒数${n}`] = R(q); });
      for (const k in box) { const r = box[k]; if (r.l < m.l - 6 || r.t < m.t - 1 || r.r > m.r + 6 || r.b > m.b + 1) out.push(`${k}が画面の外(${[r.l - m.l, m.r - r.r].map((v) => v.toFixed(0)).join('・')})`); }
      // 弾んだ一瞬だけ、数が上の物(自己ベスト更新・ライフの刃。「左」に置いたときは曲名の段)の下へ少し入る。相手が手前に描かれていれば、字は隠れない
      const front = (k) => { const e = document.querySelector(names[k]), c = document.querySelector('[data-rhythm-combo-box]'), up = (n) => { const l = []; for (; n; n = n.parentElement) l.push(n); return l; }, p = up(e), q = up(c), top = p.find((n) => q.includes(n)), z = (l) => { const n = l[l.indexOf(top) - 1], v = parseInt(getComputedStyle(n).zIndex, 10); return Number.isFinite(v) ? v : 0; }; return z(p) > z(q); };
      const ks = Object.keys(box), pair = (x, y) => (x === '点' && y === '点の刃') || (x === 'ライフの数' && y === 'ライフの刃') || y === 'ランクの札' || (x === 'ジャケット' && /^(印|吊り棒)$/.test(y)) || (x === 'コンボ' && y === 'コンボの下の字') || (swell && [x, y].includes('コンボ') && [x, y].some((k) => /^(自己ベスト更新|ライフの刃|ベスト比|曲名|難易度の札|レベル)$/.test(k)) && front([x, y].find((k) => k !== 'コンボ'))) || (/^(マスモン|能力の札|秒数)/.test(x) && /^(マスモン|能力の札|秒数)/.test(y) && x.slice(-1) === y.slice(-1)) /* ランクの札は1.5秒だけ曲の行にかぶせる。能力の札は本人の足もと */;
      for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) { const p = box[ks[i]], q = box[ks[j]], x = Math.min(p.r, q.r) - Math.max(p.l, q.l), y = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (x > 3 && y > 3 && !pair(ks[i], ks[j])) out.push(`${ks[i]}と${ks[j]}が重なる(${x.toFixed(0)}×${y.toFixed(0)})`); }
      for (const n in arts) for (const k of ks) { if (/^(マスモン|能力の札|ランクの札|秒数|減った数)/.test(k)) continue; const p = box[k], q = arts[n], x = Math.min(p.r, q.r) - Math.max(p.l, q.l), y = Math.min(p.b, q.b) - Math.max(p.t, q.t); if (x > 4 && y > 4) out.push(`${k}とマスモン${n}の絵が重なる(${x.toFixed(0)}×${y.toFixed(0)})`); }
      // 道のふち(まっすぐ見ているとき)。空中のある譜面では、空中の面のふちのほうが外にある
      // 端のコンボの数は、ノーツより手前に描く決まり(2026-11-24 r1119-160 社長)。だから止まっている時は幅の2.2%まで、弾んだ一瞬(0.1秒)でも10%までしか道に入れない
      const H = a.b - a.t, W = a.r - a.l, line = RHYTHM_JUDGMENT_LINE_Y.ratio, sky = document.querySelector('[data-rhythm-sky-judgment-display]') ? line - RHYTHM_SKY_LIFT.ratio : 0, ground = (y) => rhythmProjectBoundary(0, y), edge = (y) => { const g = ground(Math.max(0, y)); if (!sky || y >= sky) return g; const top = ground(0), end = ground(line); return Math.min(g, top + (end - top) * (y / sky)); };
      for (const n in arts) box[`体${n}`] = arts[n];
      for (const k in box) { const r = box[k], y = (r.b - a.t) / H; if (y <= 0 || y >= 1 || (/^コンボ/.test(k) && center)) continue; const e = edge(y) * W, left = (r.l + r.r) / 2 < (a.l + a.r) / 2, over = left ? r.r - (a.l + e) : (a.r - e) - r.l; if (over > W * (/^体/.test(k) ? hit ? .06 : .03 : swell && k === 'コンボ' ? .1 : .022)) out.push(`${k}が道へ ${over.toFixed(0)}px 入る`); }
      return out;
    }, [NAMES, name === '取った瞬間', TEXT, SET.comboPosition === 'CENTER' /* 設定「中央」は、道の上に出す選び */, /^弾んだ所|^100コンボ$/.test(name) /* 数がいちばん大きい一瞬(0.1秒ほど) */]);   // 体(絵のまわりの余白を除いた形)は、取った瞬間の0.4秒だけ幅の6%まで道へ出てよい(いまの本番のカットインは、道の上へ半分かかる)
    await page.evaluate(() => { for (const a of [...(document.querySelector('[data-hl-rankup]')?.getAnimations() || []), ...(window.__pops || [])]) a.cancel(); window.__pops = []; });
    if (bad.length) { failed++; console.log(`✗ ${label} ${name}: ${bad.join(' / ')}`); } else console.log(`✓ ${label} ${name}`);
  }
  // 段が上がる・桁が増える瞬間に、数字をその場でまとめて焼かない(1コマ止まる)。1つ手前の数でしばらく遊んでいれば、もう焼けているはず
  if (view === '縦' && !SET.comboPosition) {
    const late = await page.evaluate(async () => { const out = [], frames = async (n) => { for (let i = 0; i < n; i++) await new Promise((r) => requestAnimationFrame(r)); }, h = RHYTHM_PLAY_WATCH.hud;
      const go = async (from, to) => { h._mhSet({ combo: from }); await frames(90); const b = RHYTHM_HUD_INK.baked().late; h._mhSet({ combo: to }); await frames(3); const n = RHYTHM_HUD_INK.baked().late - b; if (n) out.push(`${from}→${to} で ${n}字`); };
      for (const v of [10, 30, 50, 100, 200, 300, 500, 1000]) await go(v - 1, v); await go(0, 1); return out; });
    if (late.length) { failed++; console.log(`✗ ${label} 数字の先焼き: その場で焼いた(${late.join(' / ')})`); } else console.log(`✓ ${label} 数字の先焼き`);
  }
  if (errors.length) { failed++; console.log(`✗ ${label}: ${errors.slice(0, 2).join(' / ')}`); }
  await context.close();
}
(async () => {
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] }), jobs = [...VIEWS];
  const next = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await run(browser, j).catch((e) => { failed++; console.log(`✗ ${j}: ${String(e.message).slice(0, 200)}`); }); };
  try { await Promise.all([next(), next(), next()]); } finally { await browser.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nOK: どの大きさでも、表示は重ならず、道に入らない'); process.exit(failed ? 1 : 0);
})();
