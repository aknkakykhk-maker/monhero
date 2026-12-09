// 事件簿の専用の音量(台帳 r1126-116)の検査。
//   node tools/novel/xmas-novel-volume-check.js
// ① 保存の形(mh_xmas_novel_volume_v1)の正規化: 無い・壊れている → 100(今までの聞こえ方)、範囲の外は 0〜100 に丸める
// ② ブラウザ: 起動画面と読む画面の上の帯に「音量」があり、窓で変えるとその場で倍率が入り(Audio_.novelVolume)、新しいキーに保存される。
//    ゲーム全体の音量のキー(mh_bgm_volume・mh_se_volume)は書き換えない。閉じると倍率が外れる。開き直すと前の値が戻る。壊れた保存値は既定へ
// ③ 別枠: ゲーム全体の音量が小さくても、事件簿の 100 で音の出口がゲームの 100 と同じ大きさ。ゲーム側 0 なら鳴らさない。閉じたら元へ
//    (音そのものの大きさは Tone.js を読めるときだけ。読めない環境では倍率の受け渡しまでを見る)
const http = require('http'), path = require('path'), fs = require('fs');
require('../repo/tone-path'); // 手元の Tone.js(ゲームと同じ版)の場所を TONE_JS に入れる。無ければ今までどおり外へ取りに行く
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const PORT = 8963;
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let ng = 0;
const check = (name, ok, extra) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${typeof extra === 'string' ? extra : JSON.stringify(extra)}` : ''}`); if (!ok) ng += 1; };

// ① 正規化(部品の文をそのまま取り出して動かす)
const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-screen-xmas-novel.jsx'), 'utf8');
const a = src.indexOf('const XMAS_NOVEL_VOLUME_KINDS'); const b = src.indexOf('const xmasNovelVolumeLoad');
check('音量の正規化の部品が見つかる', a > 0 && b > a);
const lib = new Function(`${src.slice(a, b)}; return { xmasNovelVolumeNormalize, xmasNovelVolumeScale, xmasNovelVolumeScales, XMAS_NOVEL_VOLUME_CURVE };`)();
const def = lib.xmasNovelVolumeNormalize(null);
check('① 保存が無いときは全部 100(今までの聞こえ方)', JSON.stringify(def) === JSON.stringify({ v: 1, bgm: 100, se: 100, amb: 100, clock: 100 }), def);
const bad = lib.xmasNovelVolumeNormalize({ bgm: -5, se: 'x', amb: 50.4, clock: 900 });
check('① 壊れた値・範囲の外は 0〜100 の整数へ(読めない物は 100)', JSON.stringify(bad) === JSON.stringify({ v: 1, bgm: 0, se: 100, amb: 50, clock: 100 }), bad);
check('① 配列・文字列は既定へ', lib.xmasNovelVolumeNormalize([1, 2]).bgm === 100 && lib.xmasNovelVolumeNormalize('70').se === 100);
check('① 100 は 1倍・0 は消す・50 は 1倍より小さい', lib.xmasNovelVolumeScale(100) === 1 && lib.xmasNovelVolumeScale(0) === 0 && lib.xmasNovelVolumeScale(50) > 0 && lib.xmasNovelVolumeScale(50) < 1);
// ① 目盛りと聞こえ方(2026-11-29 社長「音量が1でもでかすぎる」): 1 はほとんど聞こえない・50 はゲームの音量 50 とほぼ同じ・100 は今の最大
{
  const dB = (g) => 20 * Math.log10(g);
  const sc = lib.xmasNovelVolumeScales({ bgm: 1, se: 1, amb: 1, clock: 1 });
  check('① 1 はほとんど聞こえない(どのつまみも 100 より 90dB 以上小さい)', Object.values(sc).filter((x) => typeof x === 'number').every((g) => dB(g) <= -90), sc);
  const half = lib.xmasNovelVolumeScales({ bgm: 50, se: 50, amb: 50, clock: 50 });
  const gameSe50 = 20 * Math.log10(Math.pow(0.5, 3)), gameBgm50 = 20 * Math.log10(Math.pow(0.5, 4)); // 14-audio.jsx の _gainFromPct(50)・_bgmGain(50)/_bgmGain(100)(2026-11-30 から本編も同じ曲線)
  check('① 50 の効果音・環境音・時計はゲームの効果音 50 と ±3dB', ['se', 'amb', 'clock'].every((k) => Math.abs(dB(half[k]) - gameSe50) <= 3), half);
  check('① 50 の曲はゲームの BGM 50 と ±4dB', Math.abs(dB(half.bgm) - gameBgm50) <= 4, half.bgm);
  const steps = [1, 2, 5, 10, 25, 50, 75, 99, 100].map((p) => lib.xmasNovelVolumeScale(p, 3));
  check('① 目盛りを上げると必ず大きくなる', steps.every((g, i) => i === 0 || g > steps[i - 1]));
  const au = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/14-audio.jsx'), 'utf8');
  check('① ゲームの効果音・BGM の目盛り(比べる相手)が本編の曲線(効果音 3乗・曲 4乗×0.55)のまま', /MH_VOLUME_CURVE_K = \{ se: 3, bgm: 4 \}/.test(au) && /_gainFromPct = \(pct\) => mhVolumeCurve\(pct, MH_VOLUME_CURVE_K\.se\)/.test(au) && /_bgmGain = \(pct\) => mhVolumeCurve\(pct, MH_VOLUME_CURVE_K\.bgm\) \* 0\.55/.test(au));
}
check('① 保存のキーは新しい mh_xmas_novel_volume_v1', /XMAS_NOVEL_VOLUME_KEY = 'mh_xmas_novel_volume_v1'/.test(src));
check('① 事件簿の音量の部品は、ゲーム全体の音量のキーを書かない', !/storeSet\(\s*'mh_(se|bgm)_volume/.test(src.slice(src.indexOf('// ---- 事件簿の専用の音量'), src.indexOf('// ---- 保存 ----'))));

// ⑤ 事件簿の音の出口の洗い出し(14-audio.jsx): 事件簿の合成の音(fgSe.nv*)・環境音は、効果音の口(seBus・reverb)か事件簿の口(nvBusOf)だけへつなぐ。
//    じかに出口(toDestination)へつなぐと事件簿の音量が効かなくなる
{
  const au = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/14-audio.jsx'), 'utf8');
  // nvTrim('名前', seBus|reverb) は素材ごとの大きさの節(効果音の口の手前)なので、効果音の口と同じに読む
  const nvLines = au.split('\n').filter((l) => /^\s*nv[A-Z]\w*: async/.test(l)).map((l) => l.replace(/nvTrim\('\w+', (seBus|reverb)\)/g, '$1'));
  check('⑤ 事件簿の合成の音(fgSe.nv*)が見つかる', nvLines.length >= 10, nvLines.length);
  const leak = nvLines.filter((l) => /toDestination\(/.test(l) || (/\.connect\(/.test(l) && !/\.connect\((seBus|reverb|bus|f|bp|dl|g|lg|out|[a-z]{1,3})\)/.test(l)));
  check('⑤ 事件簿の合成の音は、効果音・事件簿の口だけを通る', leak.length === 0, leak.map((l) => l.trim().slice(0, 60)));
  const amb = au.slice(au.indexOf('const nvAmbient = async'), au.indexOf('const nvAmbientResume'));
  check('⑤ 環境音は事件簿の環境音の口・時計の口だけを通る(じかに出口へつながない)', amb.length > 0 && !/toDestination\(/.test(amb) && /nvBusOf\('amb'\)/.test(amb) && /nvBusOf\('clock'\)/.test(amb));
}

const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないのでブラウザは見ない'); process.exit(ng ? 1 : 0); }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    // Tone.js(cdnjs)が届かない環境向けに、手元の同じ版を渡せる(TONE_JS=<パス>)。無ければ外へ取りに行く
    if (process.env.TONE_JS && fs.existsSync(process.env.TONE_JS)) await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (route) => route.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, path: process.env.TONE_JS }));
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      if (!localStorage.getItem('__nv_vol_seeded')) { put('mh_se_volume', 63); put('mh_bgm_volume', 47); put('mh_volume_curve_migrated_v1', true); localStorage.setItem('__nv_vol_seeded', '1'); }
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    const ls = (k) => page.evaluate((key) => localStorage.getItem(key), k);
    const nvol = () => page.evaluate(() => (typeof Audio_ !== 'undefined' && Audio_.novelVolume ? Audio_.novelVolume() : 'なし'));
    const globalBefore = { se: await ls('mh_se_volume'), bgm: await ls('mh_bgm_volume') };
    const open = () => page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await open();
    await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 10000 });
    check('② 起動画面の上の帯に「音量」がある', await page.locator('[data-xmas-novel-volume-open]').count() === 1);
    check('② 開いた直後は倍率 1(保存が無い=今までどおり)', JSON.stringify(await nvol()) === JSON.stringify({ bgm: 1, se: 1, amb: 1, clock: 1 }), await nvol());
    // ④ 環境音の柱時計の「チッ、チッ」は「時計の音」の口を通る(2026-11-29 社長「ここの、ちっちっちっていってる音の音量が変わらない」)
    //    前は環境音の口を通っていて、「時計」を動かしても変わらなかった。柱時計が鳴るのは時計に意味がある場面(…Clock の環境音・r1129)なので、
    //    その環境音を直に鳴らして見る。Tone.js が読めるときだけ口の値まで見る
    await page.waitForTimeout(1500);
    const toneOk = await page.evaluate(() => typeof window.Tone !== 'undefined');
    if (toneOk) {
      await page.evaluate(() => Audio_.nvAmbient('hallClock')); await page.waitForTimeout(600);
      const amb0 = await page.evaluate(() => Audio_.novelOutLevels().ambient);
      check('④ 柱時計の入った環境音が鳴っている', amb0.kind === 'hallClock', amb0);
      check('④ 環境音の柱時計は「時計の音」の口を通る(環境音の口ではない)', amb0.clockOnClockBus === true, amb0);
    } else console.log('SKIP: ④ Tone.js が読めないので柱時計の口は見ない(TONE_JS=<パス> で渡せる)');
    await page.locator('[data-xmas-novel-volume-open]').click();
    check('② 音量の窓に 曲・効果音・環境音・時計の音 の4つ', await page.locator('[data-xmas-novel-volume]').evaluateAll((els) => els.map((e) => e.getAttribute('data-xmas-novel-volume')).join(',')) === 'bgm,se,amb,clock');
    if (toneOk) {
      await page.locator('[data-xmas-novel-volume-mute="clock"]').click(); await page.waitForTimeout(400);
      const lc0 = await page.evaluate(() => Audio_.novelOutLevels());
      check('④ 「時計」を消すと、柱時計の口が 0(環境音の口はそのまま)', lc0.node.clock === 0 && lc0.node.amb > 0, lc0.node);
      await page.locator('[data-xmas-novel-volume-mute="clock"]').click(); await page.waitForTimeout(400);
      const lc1 = await page.evaluate(() => Audio_.novelOutLevels());
      check('④ 「戻す」で柱時計の口も戻る', lc1.node.clock > 0.9, lc1.node);
    }
    await page.locator('[data-xmas-novel-volume-mute="amb"]').click();
    // ゲームの音量設定と同じ部品(VolumeSlider)。溝を押した所の値になり、−／＋で1ずつ動く
    const setTrack = async (k, pct) => { const t = page.locator(`[data-xmas-novel-volume="${k}"] [role="slider"]`); const bx = await t.boundingBox(); await page.mouse.click(bx.x + Math.min(bx.width - 1, Math.max(1, (bx.width * pct) / 100)), bx.y + bx.height / 2); };
    const shown = (k) => page.locator(`[data-xmas-novel-volume="${k}"] [data-volume-value]`).innerText();
    check('② ゲームの音量設定と同じ部品(−／＋つき)', await page.locator('[data-xmas-novel-volume] [role="slider"]').count() === 4 && await page.getByRole('button', { name: '曲の音量を上げる' }).count() === 1);
    await setTrack('bgm', 50);
    const b50 = Number(await shown('bgm'));
    check('② 溝を真ん中で押すと 50 前後', b50 >= 48 && b50 <= 52, b50);
    await page.getByRole('button', { name: '曲の音量を上げる' }).click();
    check('② ＋で1だけ上がる(1刻み)', Number(await shown('bgm')) === b50 + 1, await shown('bgm'));
    await page.getByRole('button', { name: '曲の音量を下げる' }).click();
    await page.getByRole('button', { name: '曲の音量を下げる' }).click();
    check('② −で1だけ下がる', Number(await shown('bgm')) === b50 - 1, await shown('bgm'));
    await page.getByRole('button', { name: '曲の音量を上げる' }).click();
    const bgmSet = Number(await shown('bgm'));
    await page.waitForTimeout(600);
    const v1 = await nvol();
    check('② 環境音を「消す」と、その場で環境音の倍率が 0', v1 && v1.amb === 0, v1);
    check('② 曲を 50 前後にすると、その場で曲の倍率が 1 より小さい', v1 && v1.bgm > 0 && v1.bgm < 1, v1);
    const saved = JSON.parse((await ls('mh_xmas_novel_volume_v1')) || 'null');
    check('② 新しいキーに保存される(1刻みの値のまま)', saved && saved.amb === 0 && saved.bgm === bgmSet && saved.se === 100 && saved.clock === 100, saved);
    check('② ゲーム全体の音量のキーは書き換えない', (await ls('mh_se_volume')) === globalBefore.se && (await ls('mh_bgm_volume')) === globalBefore.bgm, { before: globalBefore, after: { se: await ls('mh_se_volume'), bgm: await ls('mh_bgm_volume') } });
    await page.locator('[data-xmas-novel-volume-mute="amb"]').click();
    await page.waitForTimeout(500);
    check('② 「戻す」で前の値へ', (await nvol()).amb === 1);
    // ③ 別枠(r1126-116 追記1): ゲーム全体の音量を小さくしていても(効果音 63・曲 47 を入れてある)、事件簿の 100 はゲームの 100 と同じ大きさ。
    //    曲は 50 にしてあるので、曲だけ 100 に戻してから測る。音の出口(曲の口・効果音の口・環境音・時計の口)の値を読む
    await setTrack('bgm', 100);
    for (let i = 0; i < 5 && Number(await shown('bgm')) < 100; i += 1) await page.getByRole('button', { name: '曲の音量を上げる' }).click();
    check('② 溝の右端と＋で 100 まで上がる', Number(await shown('bgm')) === 100, await shown('bgm'));
    await page.waitForTimeout(500);
    const near = (x, y) => Number.isFinite(x) && Number.isFinite(y) && Math.abs(x - y) <= Math.max(1e-6, y * 1e-3);
    const lv = await page.evaluate(() => (Audio_.novelOutLevels ? Audio_.novelOutLevels() : null));
    check('③ 音の出口の値を読む口がある', !!lv, lv);
    if (lv) {
      check('③ ゲームの音量は小さいまま(効果音 63・曲 47)', lv.gamePct.se === 63 && lv.gamePct.bgm === 47, lv.gamePct);
      check('③ 事件簿の曲 100 = ゲームの曲 100 の大きさ', near(lv.want.bgm, lv.game100.bgm), lv);
      check('③ 事件簿の効果音・環境音・時計の音 100 = ゲームの効果音 100 の大きさ', ['se', 'amb', 'clock'].every((k) => near(lv.want[k], lv.game100.se)), lv.want);
      const made = ['bgm', 'se', 'amb', 'clock'].filter((k) => lv.node[k] !== null);
      // 曲の口は曲ごとの音量の差(0〜1.25倍)も掛かるので、その幅に入っていれば同じ大きさとみる
      const nodeOk = (k) => (k === 'bgm' ? lv.node.bgm >= lv.want.bgm * 0.3 - 1e-6 && lv.node.bgm <= Math.min(1, lv.want.bgm * 1.25) + 1e-6 : near(lv.node[k], lv.want[k]));
      check('③ 作ってある出口の実際の値も同じ大きさ', made.every(nodeOk), { made, node: lv.node, want: lv.want });
    }
    // ③ ゲーム全体の効果音を 0 にしたら(消音)、事件簿の中でも効果音は鳴らさない。戻したら 100 相当に戻る
    await page.evaluate(() => Audio_.setSeVolume(0));
    const lv0 = await page.evaluate(() => Audio_.novelOutLevels());
    check('③ ゲームの効果音が 0 なら、事件簿の効果音・環境音・時計の音も 0', lv0.want.se === 0 && lv0.want.amb === 0 && lv0.want.clock === 0, lv0.want);
    await page.evaluate(() => Audio_.setSeVolume(63));
    await page.locator('[data-xmas-novel-volume-close]').click();
    // 読む画面
    await page.locator('[data-xmas-novel-new]').click();
    await page.waitForTimeout(800);
    // 章の札などが出ていたら閉じる(札の上からは帯を押せない)
    for (let i = 0; i < 6 && await page.locator('[data-xmas-novel-card]').count(); i += 1) { await page.evaluate(() => { const c = document.querySelector('[data-xmas-novel-card]'); if (c) c.click(); }); await page.waitForTimeout(700); }
    check('② 読む画面の上の帯にも「音量」がある', await page.locator('[data-xmas-novel-volume-open]').count() === 1);
    await page.locator('[data-xmas-novel-volume-open]').click();
    await page.locator('[data-xmas-novel-volume-mute="clock"]').click();
    await page.waitForTimeout(500);
    check('② 読む画面で時計の音を消すと、その場で倍率 0', (await nvol()).clock === 0);
    await page.locator('[data-xmas-novel-volume-close]').click();
    await page.waitForTimeout(400);
    check('② 閉じても読む画面のまま(窓だけ閉じる)', await page.locator('[data-xmas-novel="read"]').count() === 1);
    // 閉じる → 倍率が外れる
    await page.evaluate(() => { const b = document.querySelector('[data-xmas-novel-menu]'); if (b) b.click(); });
    await page.locator('[data-xmas-novel-menu-close]').click();
    await page.waitForTimeout(600);
    check('② 事件簿を閉じると倍率が外れる(ほかの画面はいつもの音量)', (await nvol()) === null, await nvol());
    const lvOut = await page.evaluate(() => Audio_.novelOutLevels());
    check('③ 閉じたら、ゲームの音量どおり(効果音 63 は 100 より小さい)に戻る', lvOut.want.se > 0 && lvOut.want.se < lvOut.game100.se && lvOut.want.bgm < lvOut.game100.bgm, lvOut.want);
    // 開き直す → 前の値
    await open(); await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 10000 }); await page.waitForTimeout(600);
    const v2 = await nvol();
    check('② 開き直すと前の値が戻る', v2 && v2.clock === 0 && v2.bgm === 1 && v2.amb === 1, v2);
    await page.locator('[data-xmas-novel-close]').click(); await page.waitForTimeout(400);
    // 前の刻み(5ずつ)で保存した値も、そのまま同じ値で読める
    await page.evaluate(() => localStorage.setItem('mh_xmas_novel_volume_v1', JSON.stringify({ v: 1, bgm: 35, se: 80, amb: 0, clock: 55 })));
    await open(); await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 10000 }); await page.waitForTimeout(600);
    await page.locator('[data-xmas-novel-volume-open]').click();
    const olds = { bgm: await shown('bgm'), se: await shown('se'), amb: await shown('amb'), clock: await shown('clock') };
    check('② 前の刻みで保存した値(35・80・0・55)がそのまま出る', JSON.stringify(olds) === JSON.stringify({ bgm: '35', se: '80', amb: '0', clock: '55' }), olds);
    await page.locator('[data-xmas-novel-volume-close]').click(); await page.waitForTimeout(300);
    await page.locator('[data-xmas-novel-close]').click(); await page.waitForTimeout(400);
    // 壊れた保存値 → 既定
    await page.evaluate(() => localStorage.setItem('mh_xmas_novel_volume_v1', '{"bgm":"abc","se":-20'));
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await open(); await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 10000 }); await page.waitForTimeout(600);
    check('② 保存値が壊れていても開けて、既定(1倍)になる', JSON.stringify(await nvol()) === JSON.stringify({ bgm: 1, se: 1, amb: 1, clock: 1 }), await nvol());
    check('② 画面のエラーが出ない', errors.length === 0, errors.slice(0, 3));
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `\n${ng}件 NG` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})();
