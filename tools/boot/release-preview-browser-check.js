// 確認用(デバッグ設定の「公開する時の状態で見る」)が、端末のデータを1文字も変えず、外へ何も送らないかを、実際のブラウザで遊んで確かめる(2026-12-23)。
//
//   node tools/boot/release-preview-browser-check.js            全部
//   node tools/boot/release-preview-browser-check.js --quick    遊ぶ所を飛ばす(包み方・終わり方・2つの画面・落ちた時だけ)
//
// 見ること:
//   ① 入れていない時は、保存と通信の口がブラウザの元のまま・印も「確認用」も無い
//   ② 入れると、公開の印が入り(入れない印は切のまま)「確認用」が出る。買い物・設定・戦い・育成・演奏をすると、写しの中の保存は変わる
//   ③ そのあいだと終わった後で、端末の localStorage・sessionStorage・IndexedDB・置き場の名前・cookie が、入れる前と全部同じ
//   ④ 読み込み(GET / HEAD)のほかの通信と WebSocket が、確認用のあいだ1件も出ない
//   ⑤ 遊んでいる途中で画面が落ちても・ふつうの画面を同時に開いて進めても、端末のデータは確認用に変えられない
//   ⑥ 終わる(「確認用」を押す)・開き直す・開き直しの合図が古い、のどれでも、ふつうの状態に戻る
//   ⑦ 包めない口が1つでもあれば、確認用にならず、ふつうの状態で開き直す
//   ⑧ 保存・通信に使うブラウザの口が、知っている一覧のほかに増えていない(増えたら、包む所にも足す)
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..'), PORT = 8973, QUICK = process.argv.includes('--quick');
const { serve, loadPlaywright } = require('../battle/lib/tactics-battle-page');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const { SCENES, tapAny } = require('../browser/visual-scenes');
const FLAG = 'mh_release_preview_once';
let failed = 0;
const ok = (name, cond, note = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${note ? ` — ${note}` : ''}`); if (!cond) failed++; return cond; };

// ⑧ 使っている口の一覧(文字で探す)
const KNOWN = /\b(localStorage|sessionStorage|indexedDB|caches|serviceWorker|locks|fetch|WebSocket|Worker)\b/;
const OTHER = [/document\.cookie/, /\bsendBeacon\b/, /\bXMLHttpRequest\b/, /\bEventSource\b/, /\bWebTransport\b/, /\bRTCPeerConnection\b/, /\bBroadcastChannel\b/, /\bSharedWorker\b/, /\bgetDirectory\s*\(/,
  /\bshowSaveFilePicker\b/, /\bcookieStore\b/, /\bPushManager\b/, /\bopenDatabase\s*\(/, /\bimportScripts\b/, /\.submit\s*\(\)/];
{
  const files = execFileSync('git', ['ls-files', 'monster-hero/src/parts', 'monster-hero/data', 'tools/mode/song-files'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => /\.(jsx?|txt)$/.test(f) && fs.existsSync(path.join(ROOT, f)));
  const hit = [], frames = [];
  let known = 0;
  for (const f of files) {
    const t = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
    if (KNOWN.test(t)) known++;
    OTHER.forEach((r) => { if (r.test(t)) hit.push(`${path.basename(f)} ${r}`); });
    if (/<iframe|createElement\(['"]iframe/.test(t)) frames.push(path.basename(f));
  }
  ok('⑧ 保存・通信の口に、知らない物が増えていない', known > 10 && hit.length === 0, hit.slice(0, 4).join(' / ') || `${files.length} ファイル`);
  ok('⑧ 中に開く別のページは あつ～る だけ(確認用では開かない)', frames.join() === '41-atsutool-launch.jsx', frames.join());
  const src = fs.readFileSync(path.join(ROOT, 'tools/site-source.html'), 'utf8');
  ok('⑧ 包む所が、ほかのどの <script> よりも先にある', src.indexOf('<script') === src.indexOf('<script id="mh-release-preview">'));
}

// ページの中で、いちばん先に元の口を控える(確認用に包まれた後も、端末の本物の中身を読むため)
const spy = () => {
  const L = window.localStorage, S = window.sessionStorage, g = Storage.prototype.getItem, set = Storage.prototype.setItem, idb = window.indexedDB, open = IDBFactory.prototype.open, dbs = IDBFactory.prototype.databases;
  const cookie = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie').get, keys = window.caches && CacheStorage.prototype.keys, cs = window.caches;
  const kl = Object.getOwnPropertyDescriptor(Storage.prototype, 'length').get, kk = Storage.prototype.key;
  const read = (st) => { const o = {}; for (let i = 0, n = kl.call(st); i < n; i++) { const k = kk.call(st, i); o[k] = g.call(st, k); } return o; };
  const T = window.__T = { native: { set: Storage.prototype.setItem, fetch: window.fetch }, put: (k, v) => set.call(L, k, v) };
  T.local = () => read(L); T.session = () => read(S);
  T.idb = async () => { const out = {}; for (const d of await dbs.call(idb)) out[d.name] = await new Promise((done) => { const r = open.call(idb, d.name); r.onerror = () => done('error'); r.onsuccess = async () => { const db = r.result, o = {}; for (const n of db.objectStoreNames) { const st = db.transaction(n).objectStore(n);
    const get = (q) => new Promise((f) => { q.onsuccess = () => f(q.result); q.onerror = () => f('error'); }); const [a, b] = [get(st.getAllKeys()), get(st.getAll())]; o[n] = JSON.stringify([await a, await b]); } db.close(); done(JSON.stringify(o)); }; }); return out; };
  T.all = async () => ({ local: T.local(), session: T.session(), idb: await T.idb(), caches: cs ? (await keys.call(cs)).sort() : [], cookie: cookie.call(document) });
  T.start = T.local();
};
const diff = (a, b) => [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => a[k] !== b[k]);
const same = (a, b) => { const d = [...diff(a.local, b.local), ...diff(a.session, b.session).map((k) => `session:${k}`), ...diff(a.idb, b.idb).map((k) => `IndexedDB:${k}`)];
  if (a.caches.join() !== b.caches.join()) d.push(`置き場:${b.caches}`); if (a.cookie !== b.cookie) d.push('cookie'); return d; };

(async () => {
  const playwright = loadPlaywright();
  if (!playwright) { console.log('SKIP: playwright が無い'); process.exit(failed ? 1 : 0); }
  const server = await serve(ROOT, PORT), url = `http://localhost:${PORT}/monster-hero/index.html`;
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-release-preview-'));
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  let seed = 12345; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const s = await openSession({ playwright, pageUrl: url, port: PORT, out, rand, persona: 'release-preview', report });
  const { page, context } = s, errors = [], sends = [];
  let watching = false; // 確認用のページから出た通信だけを数える
  const listen = (p) => { p.on('pageerror', (e) => errors.push(String(e).slice(0, 200))); };
  listen(page);
  page.on('request', (r) => { if (watching && !/^(GET|HEAD)$/.test(r.method())) sends.push(`${r.method()} ${r.url().split('?')[0].slice(0, 120)}`); });
  page.on('websocket', (w) => { if (watching) sends.push(`WebSocket ${w.url().slice(0, 60)}`); });
  const title = (p) => p.waitForFunction(() => /TAP TO START/.test(document.body.innerText), null, { timeout: 90000 });
  const isOn = (p) => p.evaluate(() => !!window.__mhReleasePreview && !!document.querySelector('[data-release-preview-end]'));
  const all = (p) => p.evaluate(() => window.__T.all());
  const shot = async (n) => { if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, `${n}.png`) }); };
  try {
    await prepareVeteran(s);
    await context.addInitScript(spy);
    // 本物の Supabase へは何も届けない: 書き込みはここで断ち(数えるのは上の request)、読み込みは共通の部品の偽のサーバーへ渡す
    await context.route(/\.supabase\.co\//, (route) => (/^(GET|HEAD)$/.test(route.request().method()) ? route.fallback() : route.fulfill({ status: 400, contentType: 'application/json', body: '{}' })));
    // 自動操作のブラウザでは、ゲームが自分で書き込みを止める。人の端末と同じにして、確認用の側だけで止まるかを見る(通信はどれも偽のサーバーへ行く)
    await context.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false, configurable: true }));
    await s.boot();
    ok('① 入れていない時は、保存と通信の口が元のまま・印も「確認用」も無い', await page.evaluate(() => Storage.prototype.setItem === window.__T.native.set && /native code/.test(Function.prototype.toString.call(Storage.prototype.getItem))
      && Object.getOwnPropertyDescriptor(window, 'localStorage').get.toString().includes('native code') && !!window.indexedDB && !window.__mhReleasePreview && !document.querySelector('[data-release-preview-end]')
      && !homeRefreshOn() && RELEASE_FLAGS.monsucBeta4 !== true && !DYE_V2_ON && !battleFxBoostOn())); // eslint-disable-line no-undef

    // 入り口の部品をそのまま置いて押す(置き場所は、下で部品の文字から見る)
    const app = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8');
    const placed = /gameState==='DEBUG_SETTINGS'&&\([\s\S]*<DebugMenuGroup id="pinned"[^\n]*\n\s*<ReleasePreviewSwitch\/>/.test(app) && app.split('<ReleasePreviewSwitch').length === 2;
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'mh-check-entry'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;padding:16px;background:#0b1224'; document.body.appendChild(d); (ReactDOM.createRoot ? ReactDOM.createRoot(d) : { render: (x) => ReactDOM.render(x, d) }).render(React.createElement(ReleasePreviewSwitch)); }); // eslint-disable-line no-undef
    await page.waitForSelector('[data-release-preview-start]', { timeout: 10000 }); await shot('entry');
    const entry = placed && await page.evaluate(() => { document.querySelector('[data-release-preview-start]').click(); return true; });
    ok('② デバッグ設定に入り口がある(ほかの所には無い)', entry);
    if (!entry) throw new Error('入り口が無い');
    watching = false;
    await page.waitForEvent('load', { timeout: 60000 }); watching = true;
    await title(page);
    ok('② 押すと確認用で開き直し、端の「確認用」が出る', await isOn(page));
    const before = await all(page);
    ok('② 開き直しの合図は、受け取ってすぐ消えている', !(FLAG in before.session) && diff(await page.evaluate(() => window.__T.start), before.local).length === 0);
    const flags = await page.evaluate(() => ({ on: [homeRefreshOn(), RELEASE_FLAGS.homeRefresh, RELEASE_FLAGS.monsucBeta4, msxBeta4Rel(), battleFxBoostOn(), DYE_V2_ON, RELEASE_FLAGS.dyeV2, rhythmSingularityOpen(), RELEASE_FLAGS.rhythmSingularity, typeof rhythmClearViewActive !== 'function' || rhythmClearViewActive(),
      typeof rhythmHudLookNow !== 'function' || !!rhythmHudLookNow(), typeof rhythmLightWanted !== 'function' || (rhythmLightWanted('hit') && rhythmLightWanted('scene'))],
      off: [BEAT_QUEST_RELEASE, ASSISTANT_COSTUME_PUBLIC_RELEASE, TACTICS_MODE_PUBLIC_RELEASE, RELEASE_FLAGS.monsucBoutNew === true] })); // eslint-disable-line no-undef
    ok('② 入れる印が全部入り、入れない印は切のまま', flags.on.every((x) => x === true) && flags.off.every((x) => x === false), JSON.stringify(flags));
    ok('④ 送ろうとしても、どの口からも出ない', await page.evaluate(async () => {
      const no = async (f) => { try { await f(); return false; } catch (e) { return true; } };
      const u = 'https://example.supabase.co/rest/v1/x';
      return [await no(() => fetch(u, { method: 'POST', body: '1' })), await no(() => fetch(new Request(u, { method: 'PATCH', body: '1' }))), await no(() => fetch(u, { method: 'delete' })), navigator.sendBeacon(u, '1') === false,
        await no(() => { const x = new XMLHttpRequest(); x.open('POST', u); x.send('1'); }), await no(() => new WebSocket('wss://example.supabase.co/x')), await no(() => new BroadcastChannel('x'))].every(Boolean);
    }));
    ok('③ ほかの保存の口も止まる・ログインの画面へ移らない・別のページを中に開けない', await page.evaluate(async () => {
      const no = async (f) => { try { await f(); return false; } catch (e) { return true; } };
      const signIn = await mhCloudSignIn('google'); // eslint-disable-line no-undef
      const f = document.createElement('iframe'); f.src = 'privacy.html'; f.setAttribute('src', 'privacy.html'); document.body.appendChild(f); await new Promise((r) => setTimeout(r, 300));
      const blank = !/privacy/.test(f.contentWindow.location.href); f.remove(); document.cookie = 'mhx=1'; localStorage.mhx = '1'; sessionStorage.setItem('mhx', '1');
      return [!window.indexedDB, await no(() => IDBFactory.prototype.open.call(null, 'x')), await no(() => caches.open('mh-new')), signIn.ok === false && signIn.reason === 'storage', blank, localStorage.mhx === '1', Object.keys(localStorage).includes('mhx')].every(Boolean);
    }));
    ok('③ 直接書いても、端末には残らない', same(before, await all(page)).length === 0, same(before, await all(page)).join());

    if (!QUICK) {
      // 途中で開き直すと確認用が終わるので、道具の「だめなら開き直す」は使わせない
      s.boot = async () => { throw new Error('HOME へ戻れない'); };
      const home = async () => {
        for (let i = 0; i < 40; i++) {
          if (await page.evaluate(() => { const b = document.querySelector('.mh-home-scene') && document.querySelector('button[aria-label="モンヒロバトル"]'); if (!b) return false; const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && b.contains(t); })) return true;
          await s.dismissOverlays(4);
          if (!(await tapAny(s, /^(.{0,8}(へ|に)戻る|(ライブ|モンヒロビート)を(終わる|やめる)|ホーム|戻る|閉じる|やめる|次へ ?▶?|スキップ|トップへ|トップ画面へ|HOMEへ|確認)$/))) await page.mouse.click(195, 836);
          await s.wait(900);
        }
        return false;
      };
      s.backHome = home;
      const taps = async (...list) => { for (const re of list) { if (!(await tapAny(s, re))) throw new Error(`押す物が無い ${re} — ${(await page.evaluate(() => [...document.querySelectorAll('button')].filter((e) => e.getClientRects().length && !e.disabled).map((e) => (e.getAttribute('aria-label') || e.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 16)).join('|'))).slice(0, 400)}`); await s.wait(1200); } return true; };
      await s.tapLabel(/TAP TO START/, 2200); await s.tapLabel(/トップ画面へ進む/, 2200); await s.dismissOverlays(20);
      await page.waitForFunction(() => !!document.querySelector('.mh-home-scene'), null, { timeout: 30000 });
      await shot('home');
      const mine = () => page.evaluate(() => { const o = {}; for (const k of Object.keys(localStorage)) o[k] = localStorage.getItem(k); return o; });
      const scene = (id) => SCENES.find((x) => x.id === id).go(s);
      const step = async (name, run, want) => {
        const was = await mine(); let done = false, why = '';
        try { done = await run(); } catch (e) { why = String(e.message).split('\n')[0].slice(0, 480); }
        await s.wait(1200); await shot(name);
        const now = await mine(), ch = diff(was, now), leak = same(before, await all(page));
        ok(`② ${name}をすると、写しの中の保存は変わる`, !!done && ch.some((k) => want.test(k)), why || `${done ? '' : '途中で止まった・'}${ch.length} 件: ${ch.filter((k) => want.test(k)).concat(ch.filter((k) => !want.test(k))).slice(0, 5).join(' ')}`);
        ok(`③ ${name}のあと、端末の保存は入れる前と同じ`, leak.length === 0 && await isOn(page), leak.slice(0, 6).join(' '));
        if (name !== 'モンサクの育成' && !(await home())) console.log(`  (${name}のあと HOME へ戻れない)`); // 育成は最後なので戻らない
      };
      const clickSel = (sel) => page.evaluate((q) => { const b = [...document.querySelectorAll(q)].find((x) => !x.disabled && x.getClientRects().length); if (b) b.click(); return !!b; }, sel);
      await step('ギフトの受け取り', () => taps(/^ギフト/, /全て受け取る/), /^mh_(gold|gifts|owned_items)$/);
      await step('買い物', () => taps(/^マーケット$/, /^ダイヤショップ/, /を150000ダイヤ/, /^(購入する|買う|はい|購入|交換する)/), /^mh_(gold|unlocked_monsters|owned_discs)$/);
      { // バックアップの書き出しと復元は、確認用の間はできない(写しの中身が、後で本物のデータに混ざらないように)
        let out2 = 0; const count = () => { out2++; }; page.on('download', count); page.on('filechooser', count);
        const was = await mine(), said = [], push = async (re) => { if (!(await page.evaluate((src) => { const b = [...document.querySelectorAll('button')].find((e) => !e.disabled && e.getClientRects().length && new RegExp(src).test((e.innerText || '').replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; }, re.source))) throw new Error(`押す物が無い ${re}`); await s.wait(1000); }, press = async (re) => { await push(re); said.push(await page.evaluate(() => (document.querySelector('.mhs-message') || {}).textContent || '')); };
        let why = '';
        try {
          await taps(/^設定$/); await push(/データ引き継ぎ/);
          await press(/^ファイルを保存$/); await push(/^復元$/); await press(/^ファイルから復元$/); await press(/^このコードで復元する$/); await push(/^バックアップ$/); await press(/^バックアップコードを作成$/);
        } catch (e) { why = String(e.message).slice(0, 300); }
        await shot('バックアップ');
        const direct = await page.evaluate(() => { try { window.mhApplyBackupRestore({ mh_gold: '1' }, ['mh_gold']); return '復元できた'; } catch (e) { return window.mhRestoreFailText(e, 'ほかの文'); } });
        const code = await page.evaluate(() => !!document.querySelector('textarea[aria-label="バックアップコード"]'));
        const now = await mine();
        ok('③ 確認用の間は、バックアップの書き出しと復元が止まり、「使えません」と出る', said.length === 4 && said.every((t) => t === '確認用の間は使えません') && direct === '確認用の間は使えません' && out2 === 0 && !code && was.mh_gold === now.mh_gold, why || JSON.stringify({ said, direct, out2, code }));
        page.off('download', count); page.off('filechooser', count); await home();
      }
      await step('設定の変更', () => taps(/^設定$/, /^音量設定/, /^BGMの音量を下げる$/), /^mh_bgm_volume/);
      await step('戦い', async () => {
        if (!(await scene('battle-play'))) return false;
        await page.evaluate(() => { const sp = document.querySelector('[data-battle-controls] button'); for (let i = 0; i < 3 && sp && !sp.disabled; i++) sp.click(); const a = document.querySelector('button[aria-label^="AUTO"]'); if (a && a.getAttribute('aria-pressed') !== 'true') a.click(); });
        return page.waitForFunction(() => /初クリア|GAME OVER|力つきた/.test(document.body.innerText) || !!document.querySelector('[data-champion-screen],.mh-game-over-screen'), null, { timeout: 240000, polling: 500 }).then(() => true);
      }, /^mh_(hs_|clears_|bond_xp|breeder_xp|gold|masu_mons)/);
      await step('演奏', async () => {
        if (!(await scene('beat-songs'))) return false;
        if (!(await clickSel('[data-rhythm-demo-start]'))) return false;
        await page.waitForSelector('[data-rhythm-play-area]', { timeout: 40000 });
        return page.waitForSelector('[data-rhythm-result-scroll]', { timeout: 260000 }).then(() => true);
      }, /rhythm/);
      await step('モンサクの育成', async () => { // 始めて、できる所まで進める(手順は tools/success/success-shoot.js の begin・birthSkip・introNext・train・go と同じ)
        await scene('monsuc-new');
        const press = (train) => page.evaluate((t) => {
          const seen = (e) => e && !e.disabled && e.getClientRects().length;
          for (const q of ['[data-msx-birth-next]', '[data-msx-birth-skip]', '[data-msx-intro-next]']) { const b = document.querySelector(q); if (seen(b)) { b.click(); return q; } }
          const list = [...document.querySelectorAll('button')].filter(seen).reverse(); // 決めるボタンは画面のいちばん下(「◯◯ ▶」)
          for (const re of [/閉じる ?▶/, /育成を(始|はじ)める/, ...(t ? [/^(💪 )?トレーニング/] : []), /\S ?▶$/]) { const b = list.find((x) => re.test((x.innerText || '').replace(/\s+/g, ' ').trim())); if (b) { b.click(); return String(re); } }
          return '';
        }, train);
        const turn = () => page.evaluate(() => { const x = JSON.parse(localStorage.getItem('mh_monsuc_run_v1') || 'null'); return x && x.s ? Number(x.s.turn) : -1; });
        for (let i = 0; i < 50 && (await turn()) < 0; i++) { if (!(await press(false))) await page.mouse.click(120, 100); await s.wait(700); }
        const first = await turn(); if (first < 0) return false;
        for (let i = 0; i < 25 && (await turn()) === first; i++) { if (!(await press(true))) await page.mouse.click(120, 100); await s.wait(800); }
        console.log(`  (育成が始まった。進んだターン: ${(await turn()) - first})`); // 出来事の選び方で進まない回があるので、ターンは合否にしない
        return true;
      }, /^mh_monsuc_run_v1$/);
    }
    const end = await all(page);
    ok('③ 終わる直前の端末の中身が、入れる前と全部同じ', same(before, end).length === 0, same(before, end).join(' ') || `localStorage ${Object.keys(end.local).length} 件・IndexedDB ${Object.keys(end.idb).length} 個`);
    ok('④ 確認用のあいだ、外への送信は0件', sends.length === 0, sends.slice(0, 5).join(' / '));

    // ⑤ ふつうの画面を同時に開いて進める。確認用の終わりが、それを巻き戻さない
    const other = await context.newPage(); listen(other);
    await other.goto(url); await title(other);
    ok('⑤ 同時に開いたもう1つの画面は、ふつうの状態', !(await isOn(other)));
    await other.evaluate(() => localStorage.setItem('mh_check_other_tab', 'ふつうの画面で進めた')); await page.waitForTimeout(500);
    await page.evaluate(() => localStorage.setItem('mh_check_other_tab', '確認用で書いた'));
    ok('⑤ ふつうの画面で進めた物が、確認用に上書きされない', (await other.evaluate(() => localStorage.getItem('mh_check_other_tab'))) === 'ふつうの画面で進めた');
    await other.evaluate(() => localStorage.removeItem('mh_check_other_tab')); await other.close();

    // ⑥ 「確認用」を押すと終わる
    const last = await all(page); watching = false;
    const load = page.waitForEvent('load', { timeout: 60000 });
    await page.locator('[data-release-preview-end]').click({ timeout: 10000 }); await load;
    const after = await page.evaluate(() => window.__T.start);
    ok('③⑥ 「確認用」を押して開き直した時の保存が、押す前の端末の中身と全部同じ', diff(last.local, after).length === 0, diff(last.local, after).join(' '));
    await title(page); ok('⑥ ふつうの状態に戻っている', !(await isOn(page)) && await page.evaluate(() => !homeRefreshOn() && Storage.prototype.setItem === window.__T.native.set)); // eslint-disable-line no-undef

    const arm = (at) => page.evaluate(([f, t]) => { sessionStorage.setItem(f, JSON.stringify({ at: Date.now() + t, bout: true })); location.reload(); }, [FLAG, at]);
    const reload = async (at) => { const l = page.waitForEvent('load', { timeout: 60000 }); await arm(at); await l; await title(page); };
    await reload(0); ok('② モンサクの新しい試合は、選んだ時だけ入る', (await isOn(page)) && await page.evaluate(() => RELEASE_FLAGS.monsucBoutNew === true)); // eslint-disable-line no-undef
    await page.reload(); await title(page); ok('⑥ 開き直すだけでも、ふつうの状態に戻る', !(await isOn(page)));
    await reload(-120000); ok('⑥ 古い合図では入らず、合図も残らない', !(await isOn(page)) && !(FLAG in await page.evaluate(() => window.__T.session())));

    // ⑤ 途中で画面が落ちた時
    await reload(0);
    const crashBefore = await page.evaluate(() => { const b = window.__T.local(); for (let i = 0; i < 50; i++) localStorage.setItem(`mh_gold`, String(i)); return b; });
    const next = await context.newPage(); listen(next);
    page.goto('chrome://crash').catch(() => {}); await new Promise((r) => page.once('crash', r)); await next.goto(url);
    const crashAfter = await next.evaluate(() => window.__T.start);
    ok('⑤ 途中で落ちても、端末の保存は入れる前と同じ', diff(crashBefore, crashAfter).length === 0, diff(crashBefore, crashAfter).join(' ')); await title(next);
    ok('⑤ 次に開くと、ふつうの状態', !(await isOn(next)));
    await next.close(); // ふつうの画面の書き込みを、下の見比べに混ぜない

    // ⑦ 包めない口がある端末のまね(保存の口・通信の口)
    for (const [name, brk] of [['保存', () => { if (sessionStorage.getItem('mh_release_preview_once')) Object.defineProperty(Storage.prototype, 'setItem', { value: Storage.prototype.setItem, configurable: false, writable: false }); }],
      ['通信', () => { if (sessionStorage.getItem('mh_release_preview_once')) Object.defineProperty(window, 'fetch', { value: window.fetch, configurable: false, writable: false }); }]]) {
      const p = await context.newPage(); listen(p); await p.addInitScript(brk); await p.goto(url); await title(p);
      const was = await p.evaluate(() => window.__T.local()); let loads = 0; p.on('load', () => loads++);
      await p.evaluate((f) => { sessionStorage.setItem(f, JSON.stringify({ at: Date.now() })); location.reload(); }, FLAG);
      for (let i = 0; i < 100 && loads < 1; i++) await p.waitForTimeout(100); await p.waitForTimeout(1500); await title(p);
      ok(`⑦ ${name}の口を包めない端末では、確認用にならず、試し書きも残らない`, !(await isOn(p)) && !('mh_release_preview_probe' in await p.evaluate(() => window.__T.local())), `前後で違う: ${diff(was, await p.evaluate(() => window.__T.start)).join(' ') || 'なし'}`);
      await p.close();
    }
    { // 入口(window.localStorage・indexedDB)を差し替えられない端末のまね。口の中身の側で止まり、確認用になる
      const p = await context.newPage(); listen(p);
      await p.addInitScript(() => { if (!sessionStorage.getItem('mh_release_preview_once')) return; for (const k of ['localStorage', 'sessionStorage', 'indexedDB']) { const v = window[k]; Object.defineProperty(window, k, { get: () => v, configurable: false }); } });
      await p.addInitScript(() => Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => 2, configurable: true }));
      await p.goto(url); await title(p); let loads = 0; p.on('load', () => loads++);
      await p.evaluate((f) => { sessionStorage.setItem(f, JSON.stringify({ at: Date.now() })); location.reload(); }, FLAG);
      for (let i = 0; i < 300 && loads < 1; i++) await p.waitForTimeout(100); await title(p);
      ok('② 技の演出は、メモリの少ない端末では公開した時と同じ見分けに従う', await p.evaluate(() => battleFxBoostOn() === !(typeof fxLowMemoryDevice === 'function'))); // eslint-disable-line no-undef
      const was = await all(p); await p.evaluate(() => { localStorage.setItem('mh_gold', '1'); sessionStorage.setItem('mhx', '1'); try { indexedDB.open('mhx'); } catch (e) {} }); await p.waitForTimeout(6000);
      const leak = same(was, await all(p)); ok('⑦ 入口を差し替えられない端末でも、確認用になり、端末の保存は変わらない', (await isOn(p)) && leak.length === 0, leak.join(' ')); await p.close();
    }
    ok('実行時エラーが出ていない', errors.length === 0, [...new Set(errors)].slice(0, 3).join(' / '));
  } catch (e) { ok('最後まで進めた', false, String(e.stack || e).slice(0, 600)); }
  await s.close(); server.close(); fs.rmSync(out, { recursive: true, force: true });
  console.log(failed ? `\n${failed}件のNGがあります` : '\n全部 OK'); process.exit(failed ? 1 : 0);
})();
