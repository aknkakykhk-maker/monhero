#!/usr/bin/env node
// コンテンツごとの音量(2026-12-28 社長 r1226-337・355)の検査。保存データは見るブラウザの中だけ・ゲームの外への通信は止める
//   node tools/mode/beat-quest-volume-check.js [--size 390x844|320x568|844x390] [--shots <写真の置き場>]
//  ① ゲームの設定の音量の画面に、使える物(ビートクエスト・事件簿)の札だけが並ぶ。印の無い端末では、ビートクエストを出さない
//  ② 開く場所は4つ(オプション・お話・戦い・ゲームの設定)。どこから開いても同じ値。窓の中を押しても、お話は進まない
//  ③ 最初は「ゲームに合わせる」。「専用にする」を選んだ瞬間は、値も大きさも変わらない。つまみは、鳴っている口(曲・効果音・環境音)と演奏の曲へ効く
//  ④ ゲームの音量・モンヒロビートの設定・事件簿の値を書き換えない。HOME へ出ると、ゲームの音量のまま。ゲームに合わせるへ戻すと、専用の値は残して元の大きさ
//  ⑤ 保存が無い・壊れている時は「ゲームに合わせる」。事件簿の値は、設定の窓からも同じ保存(mh_xmas_novel_volume_v1)
//  ⑥ 窓が画面からはみ出さない・ボタンの字が切れない
'use strict';
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed'), path = require('path'), http = require('http'), fs = require('fs');
const argOf = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; }, ROOT = path.resolve(__dirname, '..', '..'), SHOTS = argOf('--shots', ''), SIZE = argOf('--size', '390x844').split('x').map(Number);
const farm = fs.readFileSync(path.join(__dirname, 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
const TONE = fs.readFileSync(path.join(ROOT, 'tools', 'node_modules', 'tone', 'build', 'Tone.js')), KEY = 'mh_beat_quest_volume_v1', NOVEL = 'mh_xmas_novel_volume_v1';
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let bad = 0; const must = (ok, text) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${text}`); };
// 保存の形
{ const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-volume.jsx'), 'utf8'), cut = src.slice(src.indexOf('const BEAT_QUEST_VOLUME_KINDS'), src.indexOf('const BEAT_QUEST_VOLUME = ')), norm = Function(`const RHYTHM_VOLUME_MAX = 200; ${cut}; return beatQuestVolumeNormalize;`)(), none = JSON.stringify({ v: 1, own: false, bgm: null, beat: null, se: null, amb: null });
  must([null, undefined, 'x', 3, [], {}, { own: 'true', bgm: '40', se: NaN, amb: null }].every((x) => JSON.stringify(norm(x)) === none), '⑤ 保存が無い・壊れている時は「ゲームに合わせる」');
  must(JSON.stringify(norm({ own: true, bgm: 140, beat: -3, se: 33.4, amb: 0 })) === JSON.stringify({ v: 1, own: true, bgm: 100, beat: 0, se: 33, amb: 0 }), '⑤ 範囲の外は 0〜100 に丸める');
  must(norm({ own: true, beat: 150 }).beat === 150 && norm({ own: true, beat: 260 }).beat === 200 && norm({ own: true, se: 150 }).se === 100, '⑤ 演奏の曲だけは、モンヒロビートの設定と同じ200まで持てる');
  const names = /const BEAT_QUEST_RESET_KEYS = Object\.freeze\(\[([\s\S]*?)\]\);/.exec(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-starter.jsx'), 'utf8')); must(!!names && !names[1].includes(KEY), '⑤ 体験版の記録を消す名簿に、音量は入っていない'); }
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const open = async (browser, quest = true, beatPct = 100) => {
  const page = await browser.newPage({ viewport: { width: SIZE[0], height: SIZE[1] }, deviceScaleFactor: SHOTS ? 2 : 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => must(false, '画面のエラー ' + String((e && e.message) || e).slice(0, 300)));
  await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/Tone\.js$/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'text/javascript', body: TONE, headers: { 'access-control-allow-origin': '*' } }) : r.abort()));
  await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(([q, beatPct]) => { if (sessionStorage.getItem('once')) return; sessionStorage.setItem('once', '1');
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_beat_quest_story_v2', { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] }); localStorage.setItem('mh_bgm_volume', '38'); localStorage.setItem('mh_se_volume', '34'); put('mh_rhythm_settings_v1', { bgmVolume: beatPct });
    put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['drops', 'element', 'ep1-crit', 'ep1-exp', 'ep1-finish', 'ep1-guard', 'ep1-notes', 'ep1-pick', 'ep2-guts', 'ep2-map', 'ep2-order', 'ep3-techs', 'ex-full', 'ex-gauge', 'forge', 'gear', 'gear-slots', 'gear-sub', 'play-guard', 'play-guts', 'play-support', 'tech-wpn', 'train', 'weekly', 'wpn-drop', 'wpn-up'] }); if (!q) localStorage.removeItem('mh_beat_quest_preview_proto'); }, [quest, beatPct]); await page.addInitScript(eventStorySeed());
  await page.addInitScript(require('../boot/quiet-boot-seed').beatQuestTutorialAllSeed()); /* 案内は全部見た事に(段の表から) */ await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 60000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms), sel = (s) => page.waitForSelector(s, { timeout: 60000 }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
  const closeAll = async () => { for (let i = 0; i < 12; i++) { if (!await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select],[data-content-volume]') && x.getClientRects().length && /^(閉じる|とじる|OK|あとで|スキップ|分かった！?)$/.test(x.innerText.trim())); if (b) b.click(); return !!b; })) break; await wait(200); } };
  const press = (re) => ev((s) => { const r = new RegExp(s), b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && r.test((x.innerText || '').trim())).pop(); if (b) b.click(); return !!b; }, re);
  const save = (k) => ev((x) => { try { return JSON.parse(localStorage.getItem(x)); } catch (e) { return localStorage.getItem(x); } }, k), node = () => ev(() => Audio_.novelOutLevels().node);
  const shot = async (n) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await wait(350); await page.screenshot({ path: path.join(SHOTS, `${n}-${SIZE.join('x')}.png`) }); } };
  // 窓: 値を読む・はみ出しを見る・−/＋ を押す・閉じる
  const win = async (name) => { await sel('[data-content-volume]'); await wait(150); const r = await ev(() => { const w = document.querySelector('.mhcv-win'), b = w.getBoundingClientRect(), cut = [...w.querySelectorAll('button,h3,p')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.innerText.replace(/\s+/g, ' ').slice(0, 20)), rows = w.querySelector('.mhcv-rows');
    return { v: Object.fromEntries([...w.querySelectorAll('[data-content-volume-row]')].map((x) => [x.dataset.contentVolumeRow, Number(x.querySelector('strong').innerText)])), off: rows.hasAttribute('data-off'), fit: b.left >= 0 && b.top >= 0 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1 && rows.scrollHeight <= rows.clientHeight + 1, cut, top: !!document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.closest('.mhcv') }; });
    must(r.fit && r.top && !r.cut.length, `⑥ ${name}: 窓が画面に収まり、いちばん上に出て、字が切れない${r.cut.length ? ' ' + r.cut.join(' / ') : ''}`); return r; };
  const step = async (k, n) => { for (let i = 0; i < Math.abs(n); i++) await ev(([x, up]) => document.querySelectorAll(`[data-content-volume-row="${x}"] button`)[up ? 1 : 0].click(), [k, n > 0]); await wait(450); };
  const shut = async () => { await click('[data-content-volume-close]'); await wait(200); must(!await page.$('[data-content-volume]'), '② 「閉じる」で窓が閉じる'); };
  await closeAll(); return { page, ev, wait, sel, click, closeAll, press, save, node, shot, win, step, shut };
};
const toSettings = async (P) => { await P.press('^設定'); await P.wait(700); await P.closeAll(); await P.press('音量設定'); await P.sel('[data-audio-stone]'); await P.wait(300); };
const near = (a, b, e = 0.003) => Math.abs(a - b) < e, curve = (v) => 1 - (1 - v / 100) ** 3;
const main = async (browser) => {
  const P = await open(browser), { ev, wait, sel, click, save, node } = P, eq = (a, b) => JSON.stringify(a) === JSON.stringify(b), before = [await save('mh_bgm_volume'), await save('mh_se_volume')], rhythm = await save('mh_rhythm_settings_v1'), [B, S] = before, G = { bgm: B, beat: 100, se: S, amb: S }, O = { bgm: B + 7, beat: 80, se: S - 4, amb: S + 6 }; // G … いまのゲームの値(起動の時に新しい目盛りへ移るので、置いた 38・34 と少し違う)/ O … つまみを動かした後
  await ev(() => { window.__beat = []; const f = Audio_.startRhythmTrack; Audio_.startRhythmTrack = (id, vol, ...a) => { window.__beat.push(vol); return f(id, vol, ...a); }; });
  const back = async (to) => { await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /戻る|クエストへ|入口へ/.test(`${x.innerText} ${x.getAttribute('aria-label') || ''}`)); if (b) b.click(); }); await sel(to); await wait(500); };
  await click('[data-home-fac="rhythm"]'); await sel('[data-rhythm-mode-hub]'); await P.closeAll(); await click('[data-rhythm-mode-hub]'); await sel('[data-rhythm-hub]'); await P.closeAll();
  // オプション
  await click('[data-rhythm-hub-options]'); await sel('[data-content-volume-open]'); await wait(700); await P.shot('0-option'); must(await ev(() => { const h = document.querySelector('[data-rbto] header'), t = h.querySelector('h2'); return h.scrollWidth <= h.clientWidth + 1 && t.getBoundingClientRect().height < 40 && t.scrollWidth <= t.clientWidth + 1; }), '⑥ オプションの頭の札が、1行に収まる');
  await click('[data-content-volume-open]'); let w = await P.win('オプション'); await P.shot('0-option-mado'); must(w.off && eq(w.v, G), `③ 最初は「ゲームに合わせる」で、いまのゲームの値が見える ${JSON.stringify(w.v)}`); must(await save(KEY) === null, '③ 見ただけでは保存しない'); await P.shut(); await back('[data-rhythm-hub]');
  // お話(環境音)
  await click('[data-rhythm-hub-story]'); await sel('[data-beat-quest-map]'); await P.closeAll(); await wait(600); await ev(() => window.mhBeatQuestPlayStory('bq_ch1_ep5_start')); await sel('[data-event-story] [data-content-volume-open]');
  for (let i = 0; i < 4; i++) { await wait(500); await ev(() => [...document.querySelectorAll('[data-event-story] [data-story-buttons] button')].pop()?.click()); } await wait(700); await P.shot('1-ohanashi');
  const line = () => ev(() => document.querySelector('[data-event-story]')?.dataset.storyStep), at0 = await line(), n0 = await node(); await click('[data-event-story] [data-content-volume-open]'); await P.win('お話'); await P.shot('1-ohanashi-mado');
  await click('[data-content-volume-seg="own"]'); await wait(500); w = await P.win('専用にした窓'); const n1 = await node(); must(!w.off && eq(w.v, G) && near(n0.se, n1.se) && near(n0.amb, n1.amb), `③ 「専用にする」を選んだ瞬間は、値も大きさも変わらない(効果音 ${n0.se.toFixed(3)} → ${n1.se.toFixed(3)}・環境音 ${n0.amb.toFixed(3)} → ${n1.amb.toFixed(3)})`);
  await P.step('amb', 6); await P.step('se', -4); await P.page.mouse.click(...await ev(() => { const r = document.querySelector('.mhcv-win h3').getBoundingClientRect(); return [r.left + 5, r.top + 5]; })); const n2 = await node(); must(near(n2.amb, 0.88 * Math.sqrt(O.amb / 100)) && near(n2.se, 0.75 * curve(O.se)), `③ 環境音と効果音のつまみが、鳴っている口へ効く(環境音 ${n2.amb.toFixed(3)}・効果音 ${n2.se.toFixed(3)})`);
  must(await line() === at0 && !!at0, `② 窓の中を押しても、お話は進まない(${at0} → ${await line()})`); await P.shut(); must(await line() === at0, '② 窓を閉じても、お話は進まない');
  for (let i = 0; i < 40 && await P.page.$('[data-event-story]'); i++) { await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await wait(200); }
  // 戦い
  await ev(() => beatQuestStoryBegin(4, 2, true)); await sel('[data-beat-quest-battle] [data-content-volume-open]'); await wait(3800); await P.shot('1-tatakai'); must(await ev(() => { const a = document.querySelector('[data-beat-quest-battle] [data-content-volume-open]').getBoundingClientRect(), b = document.querySelector('[data-beat-quest-battle] [data-rhythm-orientation-toggle]').getBoundingClientRect(), h = [...document.querySelectorAll('.bqv-mast :is(h1,h2)')][0]; return Math.abs(a.top - b.top) < 1.5 && Math.abs(a.height - b.height) < 1.5 && a.width >= 44 && a.right <= b.left && (getComputedStyle(h).visibility === 'hidden' || h.scrollWidth <= h.clientWidth + 1); }), '⑥ 戦いの頭の札で、「音量」と「横画面」が同じ高さに並び、題が切れない');
  await click('[data-beat-quest-battle] [data-content-volume-open]'); w = await P.win('戦い'); must(eq(w.v, { ...G, se: O.se, amb: O.amb }), `② 戦いから開いても同じ値 ${JSON.stringify(w.v)}`);
  const b0 = (await node()).bgm; await P.step('beat', -20); await P.step('bgm', 7); await wait(900); const b1 = (await node()).bgm; must(near(b1 / b0, 0.8, 0.02), `③ 技を選ぶ間の曲は「演奏の曲」のつまみに従う(100 → 80 で ${(b1 / b0).toFixed(2)}倍)`); await P.shot('1-tatakai-mado'); await P.shut();
  await ev(() => { window.__beat.length = 0; }); for (let i = 0; i < 60 && !await P.page.$('[data-rhythm-play-area]'); i++) { await ev(() => { document.querySelector('[data-beat-quest-coach] button')?.click(); (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'))?.click(); }); await wait(200); }
  for (let i = 0; i < 60 && !await ev(() => window.__beat.length); i++) { await click('[data-beat-quest-play-gate-next]'); await wait(200); } const beat = await ev(() => window.__beat.slice()); must(beat.length > 0 && beat.every((v) => v === 80), `③ 演奏の曲も、専用の値で鳴る(${beat.join('・')})`);
  for (let i = 0; i < 200 && await P.page.$('[data-rhythm-play-area]'); i++) { await click('[data-beat-quest-play-gate-next]'); await wait(150); }
  await ev(() => BEAT_QUEST_STORE.update(() => ({ battle: null }))); await sel('[data-beat-quest-map]'); await P.closeAll();
  must(eq(await save(KEY), { v: 1, own: true, ...O }), `④ 専用の値は、新しいキーに入る ${JSON.stringify(await save(KEY))}`);
  await back('[data-rhythm-hub]'); await wait(2200); const hub = await node(); must(near(hub.bgm, 0.65 * curve(O.bgm) * 10 ** (-12 / 20)), `③ 曲のつまみが、入口の曲へ効く(${hub.bgm.toFixed(3)})`);
  await back('[data-rhythm-mode-hub]'); await back('main.mh-home-scene'); await wait(2200); await P.closeAll(); const home = await node(); must(near(home.bgm, (B / 100) ** 4 * 0.55) && near(home.se, (S / 100) ** 3), `④ HOME へ出ると、ゲームの音量のまま(曲 ${home.bgm.toFixed(4)}・効果音 ${home.se.toFixed(4)})`);
  must(eq([await save('mh_bgm_volume'), await save('mh_se_volume')], before) && eq(await save('mh_rhythm_settings_v1'), rhythm), '④ ゲームの音量と、モンヒロビートの設定の保存は、書き換えていない');
  // ゲームの設定
  await toSettings(P); await ev(() => document.querySelector('[data-content-volume-cards]')?.scrollIntoView({ block: 'center' })); await P.shot('2-settei'); const cards = await ev(() => [...document.querySelectorAll('[data-content-volume-card]')].map((x) => `${x.dataset.contentVolumeCard}:${x.innerText.replace(/\s+/g, ' ')}`)), word = await ev(() => /準備中/.test(document.querySelector('[data-audio-stone]').innerText));
  must(cards.length === 2 && /^beat-quest:.*専用の音量/.test(cards[0]) && /^casebook:/.test(cards[1]) && !word, `① 使える物だけが並ぶ(${cards.join(' / ')})`);
  await click('[data-content-volume-card="beat-quest"]'); w = await P.win('設定のビートクエスト'); must(!w.off && eq(w.v, O), '② ゲームの設定から開いても同じ値'); await P.shot('2-settei-mado'); await click('[data-content-volume-seg="game"]'); await wait(500); w = await P.win('ゲームに合わせるへ戻した窓'); must(w.off && eq(w.v, G) && eq(await save(KEY), { v: 1, own: false, ...O }), '④ 「ゲームに合わせる」へ戻しても、専用の値は残る'); await P.shut();
  await click('[data-content-volume-card="casebook"]'); w = await P.win('事件簿'); must(eq(w.v, { bgm: 100, se: 100, amb: 100, clock: 100 }), `⑤ 事件簿の最初の値は、事件簿の中と同じ ${JSON.stringify(w.v)}`); await P.shot('2-settei-jikenbo'); await P.step('amb', -5); await P.shut(); await wait(300); must(eq(await save(NOVEL), { v: 1, bgm: 100, se: 100, amb: 95, clock: 100 }), `⑤ 事件簿の値は、今までと同じ保存に入る ${JSON.stringify(await save(NOVEL))}`);
  must(await ev(() => xmasNovelVolumeLoad()).then((v) => v.amb === 95), '⑤ 事件簿の中で読む値も同じ'); await P.page.close();
};
const closed = async (browser) => { const P = await open(browser, false); await toSettings(P); const cards = await P.ev(() => [...document.querySelectorAll('[data-content-volume-card]')].map((x) => x.dataset.contentVolumeCard)); must(cards.join() === 'casebook', `① 体験版の印が無い端末では、事件簿だけ(${cards.join()})`); await P.shot('3-shirushi-nashi'); await P.page.close(); };
// ⑦ モンヒロビートの曲を100より大きくしている人(200まで選べる): 専用にした瞬間に下がらない・上げ下げできる・100以下の人のつまみは100まで
const loud = async (browser) => { const P = await open(browser, true, 150), max = () => P.ev(() => ['beat', 'bgm'].map((k) => Number(document.querySelector(`[data-content-volume-row="${k}"] [role=slider]`).getAttribute('aria-valuemax'))).join()); await toSettings(P);
  await P.click('[data-content-volume-card="beat-quest"]'); let w = await P.win('曲が150の人'); must(w.v.beat === 150 && await max() === '200,100', `⑦ ゲームの値150が見えて、演奏の曲のつまみだけ200まで(${w.v.beat}・${await max()})`); await P.click('[data-content-volume-seg="own"]'); await P.wait(500); w = await P.win('曲が150の人の専用'); must(w.v.beat === 150 && (await P.save(KEY)).beat === 150, `⑦ 専用にしても150のまま(${w.v.beat})`); await P.shot('4-150');
  await P.step('beat', 5); must((await P.save(KEY)).beat === 155, '⑦ 100より上でも、つまみで上げられる'); must((await P.save('mh_rhythm_settings_v1')).bgmVolume === 150, '⑦ モンヒロビートの設定は、書き換えていない'); await P.shut(); await P.page.close(); };
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await require('playwright').chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  try { await Promise.all([main(browser), closed(browser), loud(browser)]); } catch (e) { bad++; console.log('NG: ' + String((e && e.message) || e).slice(0, 500)); }
  finally { await browser.close(); server.closeAllConnections(); server.close(); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); }
})();
