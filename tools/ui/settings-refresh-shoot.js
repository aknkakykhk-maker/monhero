#!/usr/bin/env node
// 設定まわりの新しい画面(設定のいちばん上・BGMアレンジ・タイトル画像アレンジ)を、本物の画面で撮って動きも確かめる。
//   node tools/ui/settings-refresh-shoot.js [出力のフォルダ] [--old] [--rest] [--bgm] [--sizes 390,320,844,568,rot] [--dsf 2]
// --bgm … BGMアレンジだけ(1分かからない)
// --old … 印を切のまま(いまの画面)撮る。外との通信はにせの Supabase が受け止める(playbot の session)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES } = require('../browser/visual-scenes');
const args = process.argv.slice(2);
const val = (n, d) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : d; };
const OLD = args.includes('--old'), REST = args.includes('--rest'), BGM = args.includes('--bgm'); // --rest … 音量・画面テーマ・時間帯・バトル設定・ホーム画面・データ引き継ぎ・ダウンロード
const OUT = path.resolve(args[0] && !args[0].startsWith('--') ? args[0] : path.join(ROOT, 'tools/out/settings-refresh'));
const SIZE = { 390: [390, 844], 320: [320, 568], 844: [844, 390], 568: [568, 320], rot: [390, 844], pc: [1280, 800], wide: [860, 1000] }; // rot = 縦横ボタンで回した横
process.env.SHOT_DSF = val('--dsf', '1');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let bad = 0;
const check = (name, ok, note = '') => { if (!ok) bad += 1; console.log(`${ok ? 'OK' : 'NG'} ${name}${note ? ` … ${note}` : ''}`); };

async function run(tag, port) {
  const [w, h] = SIZE[tag];
  const dir = path.join(OUT, OLD ? 'old' : 'new'); fs.mkdirSync(path.join(OUT, '_bot', tag), { recursive: true }); fs.mkdirSync(dir, { recursive: true });
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: path.join(OUT, '_bot', tag), rand: () => 0.4, persona: `set-${tag}`, report, viewport: { width: 390, height: 844 } }); // 縦390で設定まで進み、そこで測る大きさにする
  const p = s.page, errs = []; p.on('pageerror', e => errs.push(String(e.message || e)));
  if (!OLD) await p.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
  const shot = async (name) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(dir, `${name}-${tag}.png`) }); if (!OLD) await measure(name); };
  // 押す所 44px・画面からはみ出す字・途中で切れる字
  const measure = async (name) => {
    const r = await p.evaluate(() => {
      const root = document.querySelector('.mh-msheet') || document.querySelector('.mhs-full') || document.querySelector('[data-mh-screen]'); const small = [], cut = [];
      root.querySelectorAll('button,input').forEach(b => { const q = b.getBoundingClientRect(); if (q.width && b.dataset.off == null && (q.height < 43.5 || q.width < 43.5)) small.push(`${(b.innerText || b.ariaLabel || '').slice(0, 14)} ${Math.round(q.width)}×${Math.round(q.height)}`); });
      root.querySelectorAll('b,small,h2,h3,span,em,p,button').forEach(e => { if (!e.childElementCount && e.textContent.trim() && e.getClientRects().length && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') cut.push(`${e.textContent.slice(0, 18)}(${e.tagName.toLowerCase()}.${String(e.className).slice(0, 20)} ${e.scrollWidth}>${e.clientWidth})`); });
      root.querySelectorAll('img').forEach(e => { if (e.getAttribute('src') && e.complete && !e.naturalWidth) cut.push(`絵が出ない ${e.src.split('/').pop().slice(0, 30)}`); });
      // 板のボタンの字が板の外へ出ていないか・曲の行の札が行の外へ出ていないか
      root.querySelectorAll('[data-rhythm-song-act] .mhg-plate>span').forEach(e => { const a = e.offsetWidth, b = e.parentElement.offsetWidth; if (a > b - 6) cut.push(`板 ${e.textContent}`); });
      root.querySelectorAll('.mhs-b-sub').forEach(e => { if (e.scrollWidth > e.clientWidth + 1) cut.push(`札 ${e.textContent}`); });
      return { small, cut, wide: document.documentElement.scrollWidth - innerWidth };
    });
    check(`${tag} ${name}: 押す所44px・字が切れない・横にはみ出さない`, !r.small.length && !r.cut.length && r.wide <= 0, [...r.small, ...r.cut].slice(0, 8).join(' / '));
  };
  const tap = async (sel) => { await p.locator(sel).first().scrollIntoViewIfNeeded(); await p.locator(sel).first().click({ timeout: 6000 }); };
  const go = async (re) => { const ok = await s.tapLabel(re, 2500); await p.waitForTimeout(600); return ok; };
  try {
    await prepareVeteran(s); await s.backHome(); await s.dismissOverlays(10);
    const openSettings = SCENES.find(x => x.id === 'settings').go;
    // ログインボーナスなどの窓は遅れて出るので、閉じてからもう一度押す
    let opened = false; for (let i = 0; i < 4 && !opened; i++) { await p.waitForTimeout(700); await s.dismissOverlays(10); await openSettings(s).catch(() => {}); opened = await p.evaluate(() => [...document.querySelectorAll('h2')].some(e => e.textContent.trim() === '設定')); }
    if (!opened) { await p.screenshot({ path: path.join(dir, `_stop-${tag}.png`) }); check(`${tag} 設定を開ける`, false); return; }
    await s.dismissOverlays(6); await p.setViewportSize({ width: w, height: h });
    if (tag === 'rot') { await p.evaluate(() => RHYTHM_VIEW_ROTATION.set(90)); }
    await p.waitForTimeout(1200); await shot('top');
    if (!OLD) { await p.locator('[data-settings-top] .mh-scroll').evaluate(e => { e.scrollTop = 1e5; }); await shot('top-end'); await p.locator('[data-settings-top] .mh-scroll').evaluate(e => { e.scrollTop = 0; }); }
    // ---- 残りの画面(--rest) ----
    if (REST && OLD) {
      for (const [re, name, close] of [[/^音量設定/, 'sound', /^閉じる/], [/^ホーム画面アレンジ/, 'home', /^やめる/], [/^画面テーマ/, 'theme', /^やめる/], [/^データ引き継ぎ/, 'backup', /^閉じる/], [/^バトル設定/, 'battle', /設定へ戻る/], [/^ダウンロード/, 'download', /設定へ戻る/]]) {
        await p.locator('[data-mh-screen] button', { hasText: re }).first().click(); await shot(name); await p.locator('button', { hasText: close }).last().click(); await p.waitForTimeout(300);
      }
      return;
    }
    if (REST) {
      const ls = (k) => p.evaluate(key => localStorage.getItem(key), k);
      const back = async () => { await p.locator('.mhs-full .mh-screen-head button').click(); await p.waitForTimeout(250); };
      const open = async (label) => { const e = p.locator('[data-settings-top] [data-settings-link]', { hasText: label }).first(); await e.scrollIntoViewIfNeeded(); await e.click(); await p.waitForTimeout(300); };
      await open('音量設定'); await shot('sound');
      const v0 = await ls('mh_bgm_volume'); await p.locator('[aria-label="BGMの音量を上げる"]').click(); await p.waitForTimeout(200); const v1 = await ls('mh_bgm_volume');
      check(`${tag} 音量の＋で1つ上がって保存される`, Number(v1) === (Number(v0) || 30) + 1, `${v0}→${v1}`);
      await p.locator('.is-help button').first().click(); await p.locator('[data-audio-troubleshoot]').scrollIntoViewIfNeeded(); await shot('sound-help'); await p.locator('.is-help button').first().click(); await back();
      await open('ホーム画面アレンジ'); await shot('home'); await back();
      await open('画面テーマ'); await shot('theme');
      const themes = () => p.evaluate(() => [...document.querySelectorAll('[data-screen-theme-row]')].map(r => r.querySelector('[aria-pressed=true]')?.textContent).join(',')); const t0 = await themes();
      await p.locator('.is-all button', { hasText: 'クラシック' }).click(); await p.waitForTimeout(300); const t1 = await themes(); await back(); await open('画面テーマ'); const t2 = await themes();
      check(`${tag} 画面テーマ: 選ぶと替わり、やめると戻る`, t1 !== t0 && t2 === t0, `${t0} / ${t1} / ${t2}`); await back();
      await open('時間帯と時計'); await shot('time'); await p.locator('[data-settings-page] .mh-screen-head button').click(); await p.waitForTimeout(250);
      await open('バトル設定'); await shot('battle');
      for (const [t, n] of [['軽さ', 'load'], ['演出', 'fx']]) { await p.locator('[data-battle-settings-page] [role=tab]', { hasText: t }).click(); await shot(`battle-${n}`); }
      const seen = new Set(); for (const t of ['画面', '軽さ', '演出']) { await p.locator('[data-battle-settings-page] [role=tab]', { hasText: t }).click(); (await p.locator('[data-battle-fx-setting]').evaluateAll(e => e.map(x => x.dataset.battleFxSetting))).forEach(x => seen.add(x)); }
      const all = await p.evaluate(() => BATTLE_FX_SETTING_ITEMS.map(x => x.key)).catch(() => null);
      check(`${tag} バトル設定の項目が全部どれかの組にある`, all ? all.every(k => seen.has(k)) : seen.size === 13, `${seen.size}項目`);
      const count = () => p.locator('[data-battle-fx-lamp="hitStop"]').getAttribute('aria-pressed'); const b0 = await count(); await p.locator('[data-battle-fx-lamp="hitStop"]').click(); await p.waitForTimeout(200);
      check(`${tag} バトル設定のランプが切り替わる`, (await count()) !== b0); await p.locator('[data-battle-fx-lamp="hitStop"]').click();
      await p.locator('[data-battle-settings-page] .mh-screen-head button').click(); await p.waitForTimeout(250);
      await open('データ引き継ぎ'); await shot('backup');
      const save0 = await p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k === 'mh_masu_mons' || k === 'mh_breeder_xp' || k === 'mh_owned_items').sort()));
      await p.locator('.is-backup button', { hasText: 'バックアップコードを作成' }).click(); await p.waitForTimeout(700); const code = await p.locator('.is-backup textarea').inputValue().catch(() => '');
      check(`${tag} バックアップコードが作れる・セーブは変わらない`, code.length > 50 && save0 === await p.evaluate(() => JSON.stringify(Object.entries(localStorage).filter(([k]) => k === 'mh_masu_mons' || k === 'mh_breeder_xp' || k === 'mh_owned_items').sort())), `${code.length}字`);
      await p.locator('.is-backup [role=tab]', { hasText: '復元' }).click(); await shot('backup-import'); await back();
      await open('ダウンロード'); await shot('download'); await p.locator('[data-asset-download-page] .mh-screen-head button').click();
      check(`${tag} JSのエラーが無い`, !errs.length, errs.slice(0, 2).join(' / ')); return;
    }
    // ---- BGMアレンジ ----
    if (OLD) { await go(/^BGMアレンジ/); await shot('bgm'); await go(/^閉じる/); await go(/^タイトル画像アレンジ/); await shot('title'); return; }
    await p.evaluate(() => { // 鳴り始めた音・止めた音を数える
      const o = AudioBufferSourceNode.prototype, st = o.start, sp = o.stop; window.__live = new Set();
      o.start = function (...a) { if (this.buffer && this.buffer.duration > 4) window.__live.add(this); return st.apply(this, a); };
      o.stop = function (...a) { window.__live.delete(this); return sp.apply(this, a); };
    });
    await p.locator('.mhs-tile.is-bgm').click(); await shot('bgm');
    for (const [id, label] of [['battle', 'バトル'], ['event', 'イベント'], ['other', 'その他']]) { await p.locator('.mhs-full [role=tab]', { hasText: label }).click(); await shot(`bgm-${id}`); }
    await p.locator('.mhs-full [role=tab]', { hasText: '基本' }).click();
    const net = []; p.on('request', r => { if (/\.(mp3|m4a)/.test(r.url())) net.push(r.url().split('/').pop().split('?')[0]); });
    const saved = () => p.evaluate(() => localStorage.getItem('mh_bgm_arrangement') || '');
    const before = await saved();
    await tap('[data-bgm-scene="home"]'); await shot('pick');
    const inView = (id) => p.evaluate((i) => { const b = document.querySelector('[data-bgm-shelf]').getBoundingClientRect(), r = document.querySelector(`[data-bgm-track="${i}"]`)?.getBoundingClientRect(); return !!r && r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.left >= b.left - 1 && r.right <= b.right + 1; }, id);
    const now = await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_bgm_arrangement') || '{}'); return v.home || DEFAULT_BGM_ARRANGEMENT.home; });
    check(`${tag} 開いた時は、いまの曲に合っていて見えている`, (await p.locator(`[data-bgm-track="${now}"]`).getAttribute('aria-pressed')) === 'true' && await inView(now), now);
    const want = await p.evaluate(() => bgmListedTracks().map(t => t.id).sort().join()), got = await p.locator('[data-bgm-track]').evaluateAll(e => e.map(x => x.dataset.bgmTrack).sort().join());
    check(`${tag} 選べる曲は bgmListedTracks と同じ(減らない・増えない)`, want === got, `${want.split(',').length}曲 / ${got.split(',').length}曲`);
    check(`${tag} 曲えらびを開いただけでは曲を読み込まない`, net.length === 0, net.join(','));
    const songs = await p.locator('[data-bgm-track]').evaluateAll(e => e.filter(x => x.dataset.bgmKind === 'beat').map(x => x.dataset.bgmTrack));
    check(`${tag} ジャケットのある曲が並ぶ`, songs.length > 60, `${songs.length}曲`);
    const id = songs[3];
    await tap(`[data-bgm-track="${id}"]`);
    await p.waitForFunction(() => document.querySelector('[data-bgm-trial-state="play"]'), null, { timeout: 15000 }).catch(() => {});
    const state = () => p.evaluate(() => ({ st: document.querySelector('[data-bgm-trial-state]')?.dataset.bgmTrialState, live: window.__live.size }));
    let v = await state(); check(`${tag} 札を押すとその曲だけ鳴る`, v.st === 'play' && v.live <= 1, JSON.stringify(v));
    check(`${tag} 読み込んだ曲は選んだ1曲だけ`, new Set(net).size === 1, net.join(','));
    await shot('pick-play');
    const quiet = async () => {
    // 消音中の試し聴き
    await p.locator('.mhs-tile', { hasText: '音量設定' }).click(); await p.locator('[data-audio-mute-lamp]').click(); await p.locator('.mhs-full .mh-screen-head button').click();
    net.length = 0; await tap('.mhs-tile.is-bgm'); await tap('[data-bgm-scene="home"]'); await tap(`[data-bgm-track="${songs[8]}"]`); await p.waitForTimeout(900);
    v = await state(); check(`${tag} 消音中は、読み込みも音も出ない`, v.st === 'quiet' && v.live === 0 && !net.length, JSON.stringify(v) + net.join(','));
    // BGMの音量0(消音は切)の試し聴き
    await p.locator('[aria-label="場面へ戻る"]').click(); await p.locator('.mhs-full .mh-screen-head button').click();
    await p.locator('.mhs-tile', { hasText: '音量設定' }).click(); await p.locator('[data-audio-mute-lamp]').click();
    for (let i = 0; i < 110 && (await p.evaluate(() => localStorage.getItem('mh_bgm_volume'))) !== '0'; i++) await p.locator('[aria-label="BGMの音量を下げる"]').click();
    const vol = await p.evaluate(() => localStorage.getItem('mh_bgm_volume')); await p.locator('.mhs-full .mh-screen-head button').click();
    net.length = 0; await tap('.mhs-tile.is-bgm'); await tap('[data-bgm-scene="home"]'); await tap(`[data-bgm-track="${songs[9]}"]`); await p.waitForTimeout(900);
    v = await state(); const why = await p.locator('[data-bgm-trial-state]').innerText(); check(`${tag} BGMの音量0の時は、読み込みも音も出ず、理由が出る`, vol === '0' && v.st === 'quiet' && v.live === 0 && !net.length && why === 'BGMの音量が0です', `音量${vol} ${why} ${JSON.stringify(v)}${net.join(',')}`);
    await shot('pick-vol0');
    };
    check(`${tag} 決めるまでは設定が変わらない`, (await saved()) === before);
    await tap('[data-bgm-trial]'); await p.waitForTimeout(300); v = await state(); check(`${tag} 止めると、場面の曲だけに戻る`, v.st === 'off' && v.live <= 1, JSON.stringify(v));
    await tap('[data-bgm-decide]'); await p.waitForTimeout(700);
    const after = await saved();
    check(`${tag} 「この曲にする」で保存される`, after !== before && after.includes(id), id);
    v = await p.evaluate(() => window.__live.size); check(`${tag} 決めたあとに二重で鳴らない`, v <= 1, `${v}`);
    await shot('bgm-after'); check(`${tag} 替えた場面に「変更」が付く`, (await p.locator('[data-bgm-done="last"]').getAttribute('data-bgm-scene')) === 'home');
    await p.locator('.mhs-full .mh-screen-head button').click(); await p.waitForTimeout(500);
    if (BGM) { // いちばん長い場面の名前と、いちばん長い曲の名前でも切れないか・絞り込みと検索
      await tap('.mhs-tile.is-bgm'); await p.locator('.mhs-full [role=tab]', { hasText: 'イベント' }).click();
      const far = await p.evaluate(() => [...document.querySelectorAll('[data-bgm-scene]')].sort((a, b) => b.querySelector('b').textContent.length - a.querySelector('b').textContent.length)[0].dataset.bgmScene);
      await tap(`[data-bgm-scene="${far}"]`); const long = await p.evaluate(() => bgmListedTracks().slice().sort((a, b) => rhythmTitleFitEm(b.name) - rhythmTitleFitEm(a.name))[0].id);
      await tap(`[data-bgm-track="${long}"]`); await p.waitForTimeout(700); await shot('pick-long');
      await p.locator('[data-rhythm-genre-open]').click(); await shot('pick-genre'); await p.locator('[data-rhythm-genre-option="beat"]').click();
      const kinds = await p.locator('[data-bgm-track]').evaluateAll(e => [...new Set(e.map(x => x.dataset.bgmKind))].join()); check(`${tag} ジャンルで分けられる`, kinds === 'beat', kinds);
      await p.locator('[data-bgm-picker] input[type=search]').fill('monster'); await p.waitForTimeout(200); const hit = await p.locator('[data-bgm-track]').allInnerTexts(); check(`${tag} 曲名で探せる`, hit.length > 0 && hit.every(t => /monster/i.test(t)), `${hit.length}曲`);
      await shot('pick-find'); await p.locator('[data-bgm-default]').click(); await p.waitForTimeout(500);
      check(`${tag} 「デフォルト」でデフォルトの曲に合い、まだ決まらない`, await p.evaluate((f) => document.querySelector('[data-bgm-track][aria-pressed="true"]')?.dataset.bgmTrack === DEFAULT_BGM_ARRANGEMENT[f], far));
      await p.locator('[data-bgm-picker] input[type=search]').fill(''); net.length = 0; const quick = songs.slice(20, 26);
      await p.evaluate((ids) => ids.forEach((q, i) => setTimeout(() => document.querySelector(`[data-bgm-track="${q}"]`).click(), i * 120)), quick); await p.waitForTimeout(2500);
      check(`${tag} 続けて6曲を選び替えても、読み込むのは2曲まで`, new Set(net).size <= 2, [...new Set(net)].join(','));
      await p.locator('[aria-label="場面へ戻る"]').click(); await p.waitForTimeout(400);
      check(`${tag} 戻ると、見ていたタブと場面が見えている`, await p.evaluate((f) => { const c = document.querySelector(`[data-bgm-scene="${f}"]`), b = c && c.closest('.mhs-scroll').getBoundingClientRect(), r = c && c.getBoundingClientRect(); return !!c && r.bottom > b.top && r.top < b.bottom && r.right > b.left && r.left < b.right; }, far));
      check(`${tag} 決めないで戻った場面は、曲も「変更」も付かない`, await p.evaluate((f) => !document.querySelector(`[data-bgm-scene="${f}"] .mhs-done`), far));
      await p.locator('.mhs-full .mh-screen-head button').click(); await p.waitForTimeout(400);
      await quiet(); check(`${tag} JSのエラーが無い`, !errs.length, errs.slice(0, 2).join(' / ')); return; }
    await p.locator('[data-open-title-art]').scrollIntoViewIfNeeded(); await p.locator('[data-open-title-art]').click(); await shot('title');
    const art = () => p.evaluate(() => localStorage.getItem('mh_title_art')); const art0 = await art();
    await p.locator('.mhs-views button', { hasText: '縦画面' }).click(); await p.locator('.mhs-views button', { hasText: '並べる' }).click(); await shot('title-all');
    await p.locator('.mhs-views button', { hasText: '横画面' }).click(); await shot('title-all-wide');
    await p.locator('.mhs-views button', { hasText: '大きく' }).click(); await shot('title-wide');
    await p.locator('.mhs-views button', { hasText: '並べる' }).click(); await p.locator('[data-art-option="classic"]').click();
    await p.locator('.mhs-full .mh-screen-head button').click(); await p.waitForTimeout(300); check(`${tag} やめると絵は変わらない`, (await art()) === art0, String(art0));
    await p.locator('[data-open-title-art]').click(); await p.waitForTimeout(400); await p.locator('.mhs-views button', { hasText: '並べる' }).click(); await p.locator('[data-art-option="classic"]').click(); await p.locator('[data-art-picker-ok]').click();
    await p.waitForTimeout(400); check(`${tag} 決定で絵が保存される`, String(await art()).includes('classic'), String(await art()));
    for (const [sel, name] of [['[data-open-assistant-settings]', 'page-assistant'], ['[data-open-notice-settings]', 'page-notice']]) { await tap(sel); await shot(name); await p.locator('[data-settings-page] .mh-screen-head button').click(); await p.waitForTimeout(200); }
    await quiet();
    check(`${tag} JSのエラーが無い`, !errs.length, errs.slice(0, 2).join(' / '));
  } catch (e) { check(`${tag} 最後まで進める`, false, String(e.message || e).split('\n').slice(0, 3).join(' ')); await p.screenshot({ path: path.join(dir, `_stop-${tag}.png`) }).catch(() => {}); }
  finally { await (s.close ? s.close() : p.context().browser().close()); }
}
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => server.listen(0, ok));
  await Promise.all(val('--sizes', '390,320,844').split(',').map(t => run(t, server.address().port)));
  server.close(); console.log(bad ? `NG ${bad}件` : '全部OK'); process.exit(bad ? 1 : 0);
})();
