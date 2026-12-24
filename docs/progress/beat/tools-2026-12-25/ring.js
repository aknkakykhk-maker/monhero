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
const ROOT = process.env.ROOT; const MIR = process.env.MIR || '', BASE = MIR || ROOT, gone = new Set();
const { passTitle, waitTitle } = require(process.env.ROOT+'/tools/boot/pass-boot');
const arg = (n, d = '') => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'))); } catch { try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が無い'); process.exit(0); } }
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
const NAMES = { 点: '[data-rhythm-score]', ランク: '[data-rhythm-rank-badge]', 点の刃: '[data-hl-edge]', 難易度の札: '[data-rhythm-hud-row2]>span:first-child', レベル: '[data-rhythm-mode-label]', 曲名: '[data-rhythm-hud-song]', ジャケット: '[data-hl-jacket]', ラッキー: '[data-rhythm-luck]', ライフの数: '[data-rhythm-life-value]', ライフの刃: '[data-rhythm-life-track]', 残り時間: '[data-hl-left]', ベスト比: '[data-rhythm-pace]', コンボ: '[data-rhythm-combo-box]', ランクの札: '[data-hl-rankup]', 減った数: '[data-rhythm-life-damage]', 自己ベスト更新: '[data-hl-record]', 一時停止: '[data-rhythm-pause]', 吊り棒: '[data-hl-rail]', 印: '[data-rhythm-play-mode]', まとめた残り: '[data-rhythm-ability-badge]' };
// 大きさを決めた箱に入れた字は、箱でなく字そのもので測る
const TEXT = ['点', 'ベスト比', '残り時間', 'まとめた残り'];
// 「重いので演出を控えめにしました」の知らせの、いまの形(部品のソースから取る)
const CAP_NOTICE = (fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/30-rhythm-play.jsx'), 'utf8').match(/data-rhythm-effect-cap-notice role="status" className="([^"]+)">(.*?)<\/div>/) || []).slice(1, 3); if (CAP_NOTICE.length !== 2) { console.log('NG: 演出を控えめにした知らせの部品が見つからない'); process.exit(1); }

const RS={縦390切:[390,844],縦375切:[375,812],縦430切:[430,932],縦390低:[390,664],縦375低:[375,553],縦430低:[430,739],縦320低:[320,454],横844切:[844,390],横844低:[844,340],横667低:[667,325],横932切:[932,430],縦390:[390,844],縦320:[320,568],縦360:[360,640],縦375:[375,667],縦430:[430,932],横844:[844,390],横568:[568,320],横667:[667,375],横932:[932,430],iPad縦:[768,1024],iPad横:[1024,768],PC:[1280,800]};
async function run(browser, view) {
  const [w, h] = RS[view], label = NAME ? `${NAME}・${view}` : view, file = (n) => path.join(OUT, `${NAME ? NAME + '-' : ''}${view}-${n}.png`);
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
  await context.route('**/*', (route) => {
    const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (!m) return /supabase\.co/.test(u) ? sb.handle(route) : route.abort();
    const rel = decodeURIComponent(m[1].split('?')[0]), f = path.join(BASE, rel); if (MIR && !fs.existsSync(f) && !/\.\./.test(rel) && !rel.endsWith('/') && !gone.has(rel)) { fs.mkdirSync(path.dirname(f), { recursive: true }); try { require('child_process').execFileSync('curl', ['-sf', '--max-time', '60', '-o', f, 'https://aknkakykhk-maker.github.io/monhero/' + rel.split('/').map(encodeURIComponent).join('/')]); } catch (e) { gone.add(rel); } } if (!f.startsWith(BASE) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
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
  if (!(await click('^(▶\\s*)?決定$'))) throw new Error('曲を始められない');
  const calm = SET.lightweightMode === true || SET.effectAmount === 'MINIMAL';   // この設定では、始まりの幕を出さない(いまの表示と同じ決まり)
  // 新しいホームの印が入の時は「刃」でも円盤石の輪(21-ring-load.jsx・2026-12-23 社長の選択 r1223-119)、切の時は「刃」専用の幕。どちらが出ても、同じ項目を測る
  if (!calm) await page.waitForFunction(() => !!document.querySelector('[data-hl-intro-art],[data-intro-ring] [data-rhythm-song-intro-art]'), null, { timeout: 20000 });

  await page.evaluate((v) => { window.__onlyShot = v; }, !!process.env.SHOTONLY);
  // 閉じても測れるように、輪の画面をそのまま写して置く
  const r = await page.evaluate(async (CSS) => {
    const ring = document.querySelector('[data-intro-ring]'); if (!ring) return { err: '輪が出ていない' };
    const c = ring.cloneNode(true); c.id = 'zz-ring'; c.style.zIndex = '999'; c.style.opacity = '1'; ring.parentElement.appendChild(c); const st = document.createElement('style'); st.textContent = '#zz-ring,#zz-ring *{animation:none!important;transition:none!important;opacity:1}' + (CSS || ''); document.head.appendChild(st);
    const who = c.querySelector('.rl-who'); await who.decode().catch(() => {});
    if (window.__onlyShot) return { n: 0, out: {}, who: [] };
    const cv = document.createElement('canvas'), nw = who.naturalWidth, nh = who.naturalHeight; cv.width = nw; cv.height = nh; const g = cv.getContext('2d'); g.drawImage(who, 0, 0); const A = g.getImageData(0, 0, nw, nh).data;
    const cs = getComputedStyle(who), pos = cs.objectPosition.split(' ').map(parseFloat);
    const b = who.getBoundingClientRect(), k = Math.min(b.width / nw, b.height / nh), ox = b.left + (b.width - nw * k) * pos[0] / 100, oy = b.top + (b.height - nh * k) * pos[1] / 100;
    const solid = (x, y) => { const u = Math.round((x - ox) / k), v = Math.round((y - oy) / k); return u >= 0 && v >= 0 && u < nw && v < nh && A[(v * nw + u) * 4 + 3] > 60; };
    const hidden = document.createElement('div'); hidden.style.cssText = 'position:absolute;visibility:hidden'; document.body.appendChild(hidden); const root = ReactDOM.createRoot(hidden);
    const portrait = innerHeight > innerWidth, out = {}, songs = rhythmDemoSongs(RHYTHM_SONGS), T = c.querySelector('[data-rhythm-song-intro-title]'), D = c.querySelector('[data-rhythm-song-intro-difficulty]'), L = c.querySelector('[data-rhythm-song-intro-level]'); let C = c.querySelector('[data-rhythm-song-intro-credit]'); if (!C) { C = document.createElement('p'); C.setAttribute('data-rhythm-song-intro-credit', ''); C.style.cssText = `display:-webkit-box;-webkit-line-clamp:${portrait ? 2 : 1};-webkit-box-orient:vertical;overflow:hidden;margin:${portrait ? '3px 0 0' : '1px 0 0'};font-size:12px;font-weight:700;line-height:1.4;color:#cbd5e1`; T.after(C); }
    const setT = (T, full, portrait) => { if (typeof rhythmIntroTitleFit === 'function') { const f = rhythmIntroTitleFit(full, !portrait, true); T.style.cssText = T.style.cssText.replace(/display:[^;]*;|white-space:[^;]*;|text-overflow:[^;]*;|-webkit-line-clamp:[^;]*;|-webkit-box-orient:[^;]*;|overflow-wrap:[^;]*;/g, ''); T.style.overflow = 'hidden'; if (f.lines === 1) { T.style.display = 'block'; T.style.whiteSpace = 'nowrap'; T.style.textOverflow = 'ellipsis'; } else { T.style.display = '-webkit-box'; T.style.webkitLineClamp = 2; T.style.webkitBoxOrient = 'vertical'; T.style.overflowWrap = 'anywhere'; } T.style.fontSize = f.size + 'px'; if (f.em) T.style.setProperty('--rl-em', f.em.toFixed(1)); return f; } const em = Math.max(1, [...full].reduce((m, ch) => m + (/[\x20-\x7e]/.test(ch) ? .6 : 1), 0)); T.style.fontSize = (portrait ? Math.max(16, Math.min(24, Math.floor(Math.min(innerWidth - 40, 400) * 2 * .9 / em))) : Math.max(13, Math.min(20, Math.floor((Math.min(innerWidth * .72, 560) - 16) / em)))) + 'px'; return null; };
    const say = c.querySelector('.rl-say'), slab = c.querySelector('.rl-slab'), art = c.querySelector('[data-rhythm-song-intro-art]'); let n = 0;
    for (const song of songs) {
      root.render(React.createElement(RhythmSongName, { song })); await new Promise((q) => setTimeout(q, 0)); await new Promise((q) => requestAnimationFrame(q)); T.innerHTML = hidden.innerHTML; const full = rhythmSongFullName(song);
      { const f = setT(T, full, portrait), box = c.querySelector('[data-rhythm-song-intro-text]'); if (f && f.em > 21) box.setAttribute('data-intro-title-long', '1'); else box.removeAttribute('data-intro-title-long'); }
      const cr = rhythmSongIntroCredit(song); if (C) { C.textContent = cr; C.style.display = cr ? '-webkit-box' : 'none'; }
      for (const [d, lv] of [['EASY', 7], ['EXPERT', 34], ['SINGULARITY', 65]]) { D.textContent = d; L.textContent = 'Lv.' + lv; n++;
        { const R = (e) => e.getBoundingClientRect(), add = (k, v) => { const o = out[k] || (out[k] = { 件: 0, 最大: 0, 例: '' }); o.件++; if (v > o.最大) { o.最大 = Math.round(v); o.例 = `${full} ${d}`; } }; const cut = T.scrollWidth - T.clientWidth > 1 || T.scrollHeight - T.clientHeight > 2; if (cut) add('曲名が「…」で切れる', 1); const bottom = Math.max(...[D, L, c.querySelector('[data-rhythm-song-intro-wait],[data-rhythm-song-intro-text] small:last-child')].filter(Boolean).map((e) => R(e).bottom)); if (bottom > R(slab).top + .5) add('字が下の板に入る(px)', bottom - R(slab).top); if (R(art).top < R(c).top - .5) add('ジャケットが上へはみ出す(px)', R(c).top - R(art).top); const rg = document.createRange(); rg.selectNodeContents(T); const q = R(say); for (const z of rg.getClientRects()) { const ov = Math.min(z.right, q.right) - Math.max(z.left, q.left), oh = Math.min(z.bottom, q.bottom) - Math.max(z.top, q.top); if (ov > 1 && oh > 1) { add('曲名と吹き出しが重なる(px)', ov); break; } } }
        for (const [name, e] of [['曲名', T], ['作者', C], ['難易度', D], ['Lv', L], ['案内', c.querySelector('[data-rhythm-song-intro-wait],[data-rhythm-song-intro-text] small:last-child')], ['吹き出し', say]]) { if (!e || !e.textContent.trim() || getComputedStyle(e).display === 'none') continue; const rg = document.createRange(); rg.selectNodeContents(e); let hit = 0, area = 0; for (const q of rg.getClientRects()) for (let x = q.left; x < q.right; x += 2) for (let y = q.top; y < q.bottom; y += 2) { area++; if (solid(x, y)) hit++; } if (hit > 6) { const o = out[name] || (out[name] = { 件: 0, 最大: 0, 例: '' }); o.件++; const p = Math.round(hit / area * 100); if (p > o.最大) { o.最大 = p; o.例 = `${full} ${d}`; o.song = song.songId; o.d = d; } } }
      } }
    return { n, out, who: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)] };
  }, process.env.CSS || '');
  console.log(`${label}: 組 ${r.n || 0}・助手の箱 ${JSON.stringify(r.who)} ${r.err || ''}`); for (const k in r.out || {}) console.log(`    ${k}: 重なる ${r.out[k].件}組・いちばん ${r.out[k].最大}%(${r.out[k].例})`);
  if (OUT && process.env.SHOTONLY) { await page.waitForTimeout(400); await page.screenshot({ path: file('輪') }); }
  if (OUT) for (const [nm, id, d, lv] of JSON.parse(process.env.PICS || '[]')) { await page.evaluate(async ([id, d, lv]) => { const c = document.getElementById('zz-ring'), song = RHYTHM_SONGS.find((x) => x.songId === id), T = c.querySelector('[data-rhythm-song-intro-title]'), C = c.querySelector('[data-rhythm-song-intro-credit]'), h = document.createElement('div'); h.style.cssText = 'position:absolute;visibility:hidden'; document.body.appendChild(h); ReactDOM.createRoot(h).render(React.createElement(RhythmSongName, { song })); await new Promise((q) => setTimeout(q, 120)); T.innerHTML = h.innerHTML; const full = rhythmSongFullName(song), portrait = innerHeight > innerWidth; const setT = (T, full, portrait) => { if (typeof rhythmIntroTitleFit === 'function') { const f = rhythmIntroTitleFit(full, !portrait, true); T.style.cssText = T.style.cssText.replace(/display:[^;]*;|white-space:[^;]*;|text-overflow:[^;]*;|-webkit-line-clamp:[^;]*;|-webkit-box-orient:[^;]*;|overflow-wrap:[^;]*;/g, ''); T.style.overflow = 'hidden'; if (f.lines === 1) { T.style.display = 'block'; T.style.whiteSpace = 'nowrap'; T.style.textOverflow = 'ellipsis'; } else { T.style.display = '-webkit-box'; T.style.webkitLineClamp = 2; T.style.webkitBoxOrient = 'vertical'; T.style.overflowWrap = 'anywhere'; } T.style.fontSize = f.size + 'px'; if (f.em) T.style.setProperty('--rl-em', f.em.toFixed(1)); return f; } const em = Math.max(1, [...full].reduce((m, ch) => m + (/[\x20-\x7e]/.test(ch) ? .6 : 1), 0)); T.style.fontSize = (portrait ? Math.max(16, Math.min(24, Math.floor(Math.min(innerWidth - 40, 400) * 2 * .9 / em))) : Math.max(13, Math.min(20, Math.floor((Math.min(innerWidth * .72, 560) - 16) / em)))) + 'px'; return null; }; setT(T, full, portrait); const cr = rhythmSongIntroCredit(song); if (C) { C.textContent = cr; C.style.display = cr ? '-webkit-box' : 'none'; } c.querySelector('[data-rhythm-song-intro-difficulty]').textContent = d; c.querySelector('[data-rhythm-song-intro-level]').textContent = 'Lv.' + lv; const im = c.querySelector('[data-rhythm-song-intro-art] img'); im.src = String(im.src).replace(/song-art\/.*$/, (song.artwork && song.artwork.src || song.art || '').split('song-art/').pop()) || im.src; await im.decode().catch(() => {}); }, [id, d, lv]).catch((e) => console.log('写せない', nm, String(e).slice(0, 120))); await page.waitForTimeout(150); await page.screenshot({ path: path.join(OUT, `${process.env.TAG || ''}${view}-${nm}.png`) }); }
  await context.close();
}
(async () => { const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] }); for (const v of VIEWS) await run(browser, v).catch((e) => console.log(v, '止まった', String(e).split('\n')[0].slice(0, 200))); await browser.close(); })();
