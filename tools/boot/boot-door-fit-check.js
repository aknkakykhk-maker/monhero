// 起動の画面「円盤石の扉」の絵の置き方と、画面の高さが短く測られた iPhone を、実ブラウザ(Chromium)で見張る(2026-12-26 社長「タイトル上にずれてる」)。
//
//   node tools/boot/boot-door-fit-check.js
//
//  ① 縦の画面(320〜タブレット)で、絵の上が切れない(月・お城・左上のモンスターの頭が画面の中)。題字と円盤石、円盤石と「画面をタップ」の字が重ならない
//  ② ホーム画面から開いた iPhone(390×844・上の余白47・下34)で、高さが844と測られても797と測られても、扉の背景が画面の下(844)まである。
//     字とボタンは、測られた高さの中にある(はみ出した所が描かれない端末でも切れない)
//  ③ 高さが途中で変わっても(797→844→797)、すき間も余りも残らない
//  ④ ブラウザの中(ホーム画面からでない)・横向きでは、背景を伸ばさない
//  ⑥ お正月の横長・四角の絵で、3体の顔と題字が、画面の外や円盤石の下に入らない(横・タブレット横・折りたたみ・PC)
//  ⑤ 静的な読み込み画面から本体の画面へ替わっても、絵と円盤石が動かない
// 安全域(env)と 100svh は、配る index.html の中で実機の値に書き換えて再現する。実機の WebKit が、はみ出した所を本当に描くかはここでは分からない
require('./first-tap').byHand(); // 「画面をタップ」が出ている形を見る
const path = require('path'), fs = require('fs'), http = require('http');
const { chromium } = require('playwright');
const { quietBootSeed } = require('./quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// 絵の中の場所(縦の割合)。top = 切れてはいけない一番上(月・飾り)、logo = 題字の下の先
const ART = { newyear: { top: 0.02, logo: 0.738 }, xmas: { top: 0.012, logo: 0.846 }, halloween: { top: 0.028, logo: 0.93 }, classic: { top: 0.055, logo: 0.655 } };
// お正月の横長・四角の絵で、画面の中に入り、円盤石に隠れてはいけない所(縦の割合)。横長は 題字の上の飾り〜モッチーの口、四角は 3体の頭〜題字の下の先
const NEWYEAR_BOX = { wide: { top: 0.055, end: 0.36 }, square: { top: 0.13, end: 0.94 } };
let bad = 0;
const check = (name, ok, detail) => { if (!ok) bad++; console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${!ok && detail !== undefined ? ' — ' + JSON.stringify(detail) : ''}`); };
// 名前・幅・本当の高さ・測られる高さ・上の余白・下の余白・ホーム画面からか
const PHONE = { w: 390, H: 844, top: 47, bottom: 34, app: true };
const CASES = [
  { name: 'iPhone 797と測られる', ...PHONE, h: 797, turn: true }, { name: 'iPhone 844と測られる', ...PHONE, h: 844 },
  { name: 'iPhone のブラウザの中', ...PHONE, h: 797, top: 0, bottom: 0, app: false },
  { name: '縦320×568', w: 320, H: 568, h: 568 }, { name: '縦375×667', w: 375, H: 667, h: 667 }, { name: '縦360×800', w: 360, H: 800, h: 800 }, { name: 'タブレット縦', w: 768, H: 1024, h: 1024 },
  { name: '横844×390', w: 844, H: 390, h: 390, bottom: 21, app: true },
];
const LAND = [
  { name: '横844×390', w: 844, H: 390, h: 390, bottom: 21, app: true, shape: 'wide' }, { name: '横568×320', w: 568, H: 320, h: 320, shape: 'wide' }, { name: 'PC 1366×768', w: 1366, H: 768, h: 768, shape: 'wide' },
  { name: 'タブレット横1024×768', w: 1024, H: 768, h: 768, shape: 'wide' }, { name: 'タブレット横1180×820', w: 1180, H: 820, h: 820, shape: 'wide' },
  { name: '折りたたみ横1104×884', w: 1104, H: 884, h: 884, shape: 'square' }, { name: '四角1000×1000', w: 1000, H: 1000, h: 1000, shape: 'square' },
];

(async () => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    let body = fs.readFileSync(f); const sa = /sa=(\d+)_(\d+)_(\d+)/.exec(req.headers.cookie || '');
    if (/monster-hero\/index\.html$/.test(f) && sa) body = String(body).replace(/env\(safe-area-inset-top(?:,\s*0px)?\)/g, `${sa[1]}px`).replace(/env\(safe-area-inset-bottom(?:,\s*0px)?\)/g, `${sa[2]}px`).replace('--mh-vh: 100svh', `--mh-vh: ${sa[3]}px`);
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); res.end(body);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const measure = (page, root) => page.evaluate((sel) => {
    const door = document.querySelector(sel); if (!door) return null;
    const box = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const q = (s) => { const e = door.querySelector(s); return e && box(e); };
    const text = (s) => { const e = door.querySelector(s); if (!e) return null; const g = document.createRange(); g.selectNodeContents(e); return box(g); };
    return { door: box(door), bg: q('.bd-art'), art: q('.mhb-art'), seat: q('.bd-seat'), disc: q('.bd-disc'), tap: text('.bd-tap'), ver: text('.bd-ver'), news: q('.bd-btn.is-news'), set: q('.bd-btn.is-set'), gap: document.documentElement.style.getPropertyValue('--mh-gap'), w: innerWidth, src: (door.querySelector('.mhb-art') || { getAttribute: () => '' }).getAttribute('src') || (window.__mhBootArt || {}).url };
  }, root);

  const one = async (c, art, whole) => {
    const label = `${c.name}・${art}`, { w, H, h } = c, tall = H > w;
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, screen: { width: w, height: H }, serviceWorkers: 'block' });
    try {
      await ctx.addCookies([{ name: 'sa', value: `${c.top || 0}_${c.bottom || 0}_${h}`, domain: 'localhost', path: '/' }]);
      await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
      // 静的な画面だけを見る時は、本体を届けない(早く済む)
      if (!whole) await ctx.route(/game-system\.compiled|\/monster-hero\/game\//, (r) => r.abort());
      await ctx.addInitScript(quietBootSeed());
      await ctx.addInitScript(([a, app, sw, sh]) => {
        Object.defineProperty(navigator, 'standalone', { value: app, configurable: true });
        // 端末の画面の大きさは、測られる高さが変わっても変わらない(setViewportSize は screen まで変えてしまうので、ここで決めておく)
        Object.defineProperty(screen, 'width', { get: () => sw, configurable: true }); Object.defineProperty(screen, 'height', { get: () => sh, configurable: true });
        // お正月の絵は 1/1 から。始まる前の時計では選べないので、時計を進めておく
        if (a === 'newyear') { const RD = Date, off = Date.parse('2027-01-02T12:00:00+09:00') - RD.now(); window.Date = class extends RD { constructor(...n) { if (n.length) super(...n); else super(RD.now() + off); } static now() { return RD.now() + off; } }; }
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_title_art', a); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_tutorial_seen_v1', true); put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true); put('mh_assistant_selected_v1', 'mua');
      }, [art, !!c.app, w, H]);
      const page = await ctx.newPage();
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
      await page.waitForFunction(() => { const e = document.querySelector('#loading.is-door .mhb-art'); return e && e.getBoundingClientRect().height > 0; }, null, { timeout: 30000 });
      const first = await measure(page, '#loading.is-door'); let m = first;
      if (whole) { await page.locator('#root .bd-tap').waitFor({ timeout: 90000 }); m = await measure(page, '#root .is-door'); }
      const ih = m.art.b - m.art.t, at = (p) => m.art.t + ih * p;
      if (tall) {
        check(`${label}: 絵の上が切れない・左右も切りすぎない`, at(ART[art].top) >= -0.5 && m.art.l >= -w * 0.02 && m.art.r <= w * 1.02, m.art);
        check(`${label}: 題字と円盤石が重ならない`, at(ART[art].logo) <= m.seat.t + 1, [at(ART[art].logo), m.seat.t]);
        check(`${label}: 絵が小さくなりすぎない`, m.art.r - m.art.l >= w * 0.6, m.art);
      }
      if (c.shape) {
        const box = NEWYEAR_BOX[c.shape];
        check(`${label}: ${c.shape} の絵が出て、顔と題字が画面の中・円盤石の上にある`, new RegExp(`-${c.shape}\\.`).test(m.src) && at(box.top) >= -0.5 && at(box.end) <= m.seat.t + 1, [m.src, at(box.top), at(box.end), m.seat.t]);
      }
      const want = tall && c.app ? H : h; // 背景の下の端が来るはずの高さ
      check(`${label}: 背景が画面の下まであり、余らない`, Math.abs(m.bg.b - want) <= 0.5 && Math.abs(m.door.b - want) <= 0.5, [m.bg.b, m.door.b, want]);
      check(`${label}: 円盤石・字・ボタンが、測られた高さの中にある`, ['seat', 'tap', 'ver', 'news', 'set'].every((k) => !m[k] || (m[k].t >= 0 && m[k].b <= h && m[k].l >= 0 && m[k].r <= w)), m);
      if (!whole) return;
      if (tall) check(`${label}: 円盤石と「画面をタップ」の字が重ならない`, m.seat.b <= m.tap.t + 1, [m.seat.b, m.tap.t]);
      const near = (a, b) => ['l', 't', 'r', 'b'].every((k) => Math.abs(a[k] - b[k]) <= 0.5);
      check(`${label}: 読み込みの画面から替わっても、絵と円盤石が動かない`, near(first.art, m.art) && near(first.disc, m.disc), [first.art, m.art, first.disc, m.disc]);
      if (c.turn) for (const now of [844, 797]) {
        await page.setViewportSize({ width: w, height: now }); await page.waitForTimeout(250);
        const t = await measure(page, '#root .is-door');
        check(`${label}: 途中で${now}に変わっても、背景がちょうど画面の下まで`, Math.abs(t.bg.b - H) <= 0.5 && t.gap === (now === H ? '' : `${H - now}px`), [t.bg.b, t.gap]);
      }
    } finally { await ctx.close(); }
  };
  try {
    // クリスマスは本体まで通す(1つ数秒)。お正月・ハロウィン・クラシックは静的な画面で同じ決まりを見る。4つずつ同時に進める
    const jobs = [...LAND.map((c) => () => one(c, 'newyear', false)), ...CASES.map((c) => () => one(c, 'xmas', true)), ...['newyear', 'halloween', 'classic'].flatMap((a) => CASES.map((c) => () => one(c, a, false)))];
    const run = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j().catch((e) => check('最後まで進める', false, String(e.message).slice(0, 200))); };
    await Promise.all([run(), run(), run(), run()]);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  console.log(bad ? `\nNG: ${bad}件` : '\nOK: 扉の絵の置き方と、短く測られた画面の高さ'); process.exit(bad ? 1 : 0);
})();
