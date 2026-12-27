// 起動の画面「円盤石の扉」の絵の置き方と、画面の高さが短く測られた iPhone を、実ブラウザ(Chromium)で見張る(2026-12-26 社長「タイトル上にずれてる」)。
//
//   node tools/boot/boot-door-fit-check.js
//
//  ① 縦の画面(320〜タブレット)で、絵の上が切れない(月・お城・左上のモンスターの頭が画面の中)。題字と円盤石、円盤石と「画面をタップ」の字が重ならない
//  ② ホーム画面から開いた iPhone(390×844・上の余白47・下34)で、高さが844と測られても797と測られても、扉の背景が画面の下(844)まである。
//     字とボタンは、測られた高さの中にある(はみ出した所が描かれない端末でも切れない)
//  ③ 高さが途中で変わっても(797→844→797)、すき間も余りも残らない
//  ④ ブラウザの中(ホーム画面からでない)・横向きでは、背景を伸ばさない
//  ⑤ 静的な読み込み画面から本体の画面へ替わっても、絵と円盤石が動かない
//  ⑥ 円盤石のはまる枠: 光が伸びる間、光っている枠の絵は動かない(半円が回った分だけ、中の絵が逆に回っている)。枠と円盤石の中心がそろい、枠の絵が2枚とも出ている
//  ⑦ 枠と円盤石の絵が遅い・届かない時も、最初の描画から今の枠と円盤石(HTML に直に入れた小さい版)が出て、前の形の輪や無地の丸は出ない(2026-12-27 社長「最初古い画像が出る」)。
//     数字と同じだけ光が伸び、起動が絵を待たない。片方だけ本物に替えない。遅れて届いたら本物に替わる(2026-12-26 ぽっけの点検)
//  ⑧ お正月の横長・四角の絵で、3体の顔と題字が、画面の外や円盤石の下に入らない(横・タブレット横・折りたたみ・PC)
//  ⑨ 正方形に近い画面(折りたたみを開いた時など)で、どの絵でも題字が円盤石の枠に隠れない(2026-12-27 実機で「HERO」に円盤石がかぶっていた)。読み込みの画面と、読み終わった画面の両方
//  ⑩ 押せるようになった後の「TAP TO START」の板と、円盤石の枠・版の字が重ならない(2026-12-27 実機の縦長の画面で枠の下が隠れていた。横のスマホは、わざと重ねる)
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
// 正方形に近い画面(折りたたみを開いた時など)。題字の下の先(四角の絵の中の割合。ふだんの絵は縦の絵)と、切れてはいけない頭の上
const NEAR = { xmas: { top: 0, logo: 0.99 }, halloween: { top: 0.02, logo: 0.945 }, classic: { top: 0, logo: 0.655 }, newyear: { top: 0.13, logo: 0.935 } };
const FOLD = [[600, 640], [600, 720], [717, 751], [800, 730], [884, 930], [884, 1080], [900, 820], [1104, 884]].map(([w, h]) => ({ name: `正方形に近い${w}×${h}`, w, H: h, h, near: true }));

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
      if (!whole) await ctx.route(/game-system\.compiled|\/monster-hero\/game\//, () => {}); // 返事をしない(断ると「読み込みに失敗しました」の画面に替わる)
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
      if (whole) {
        const turn = await page.evaluate(() => new Promise((done) => { const deg = (e) => { const m = new DOMMatrix(getComputedStyle(e).transform); return Math.atan2(m.b, m.a); }; let worst = 0, n = 0, mid = 0; const t0 = Date.now(); const tick = () => {
          for (const i of document.querySelectorAll('.bd-ring > span > i')) { const a = deg(i), d = a + deg(i.firstElementChild); worst = Math.max(worst, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))); n++; if (Math.abs(a) > .2 && Math.abs(a) < 2.9) mid++; }
          if (document.querySelector('#root .bd-tap') || Date.now() - t0 > 90000) done({ worst: +(worst * 180 / Math.PI).toFixed(2), n, mid }); else requestAnimationFrame(tick); }; tick(); }));
        check(`${label}: 光が伸びる間、枠の絵は動かない`, turn.worst < 0.5 && turn.mid > 3, turn);
        const f = await page.evaluate(async () => { const c = (s) => { const r = document.querySelector('#root ' + s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }; const load = (s) => new Promise((ok) => { const u = /url\("?([^")]+)/.exec(getComputedStyle(document.querySelector('#root ' + s)).backgroundImage), i = new Image(); i.onload = () => ok(i.naturalWidth); i.onerror = () => ok(0); i.src = u ? u[1] : ''; if (!u) ok(0); }); return { off: ['.bd-seat', '.bd-ring'].map((s) => Math.hypot(c(s)[0] - c('.bd-disc')[0], c(s)[1] - c('.bd-disc')[1])), size: [await load('.bd-seat'), await load('.bd-ring b')] }; });
        check(`${label}: 枠の絵が2枚とも出て、円盤石と中心がそろう`, f.off.every((v) => v < 0.6) && f.size[0] > 0 && f.size[0] === f.size[1], f);
        await page.locator('#root .bd-tap').waitFor({ timeout: 90000 }); m = await measure(page, '#root .is-door'); }
      const ih = m.art.b - m.art.t, at = (p) => m.art.t + ih * p;
      if (tall && !c.near) { // スマホとタブレットの縦(縦の絵)。正方形に近い画面は下の c.near で見る
        check(`${label}: 絵の上が切れない・左右も切りすぎない`, at(ART[art].top) >= -0.5 && m.art.l >= -w * 0.02 && m.art.r <= w * 1.02, m.art);
        check(`${label}: 題字と円盤石が重ならない`, at(ART[art].logo) <= m.seat.t + 1, [at(ART[art].logo), m.seat.t]);
        check(`${label}: 絵が小さくなりすぎない`, m.art.r - m.art.l >= w * 0.6, m.art);
      }
      // 押せるようになった後の「TAP TO START」の板。横のスマホだけは、高さが足りないので円盤石に重ねる作り
      if (!(w > h && h < 620)) {
        const plate = await page.evaluate((root) => {
          const s = document.querySelector(root + ' .bd-slab'), had = s.querySelector('.bd-start'), b = had || s.appendChild(Object.assign(document.createElement('button'), { className: 'mhg-plate mhb-start bd-start', textContent: 'TAP TO START' }));
          const r = b.getBoundingClientRect(), v = document.querySelector(root + ' .bd-ver').getBoundingClientRect(); if (!had) b.remove(); return { t: r.top, b: r.bottom, ver: v.top };
        }, whole ? '#root .is-door' : '#loading.is-door');
        check(`${label}: 「TAP TO START」の板に、円盤石の枠も版の字も隠れない`, plate.t - m.seat.b >= 4 && plate.ver - plate.b >= 4, [m.seat.b, plate]);
      }
      if (c.near) {
        const n = NEAR[art];
        check(`${label}: 題字が円盤石の枠に隠れない`, at(n.logo) <= m.seat.t + 1, [at(n.logo), m.seat.t]);
        if (art !== 'classic') check(`${label}: 絵の上の顔が切れない・絵が小さくなりすぎない`, at(n.top) >= -0.5 && m.art.r - m.art.l >= w * 0.6, m.art);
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
  // 枠の絵が遅い・届かない時。輪の見た目は、画面を写して、数字と同じ角度まで黄色いかを画素で数える
  const cold = async ([name, late, w, h]) => {
    const label = `${name}・${w}×${h}`, ctx = await browser.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); let open; const gate = new Promise((r) => { open = r; });
    try {
      await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
      for (const [n, how] of Object.entries(late)) await ctx.route(new RegExp(`${n === 'disc' ? 'ui/disc' : `door-frame-${n}`}\\.webp`), async (r) => { if (how === 'none') { await r.abort(); return; } await gate; await r.continue().catch(() => {}); });
      await ctx.addInitScript(quietBootSeed());
      await ctx.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_title_art', 'xmas'); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_tutorial_seen_v1', true); put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true); put('mh_assistant_selected_v1', 'mua'); });
      const page = await ctx.newPage(); await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
      // 扉が初めて組まれた時に、枠と円盤石に何の絵が入っているか(ここが空だと、最初に別の物が見える)
      const first = await page.waitForFunction(() => { const d = document.querySelector('#loading.is-door'); if (!d) return null; const bg = (q) => getComputedStyle(d.querySelector(q)).backgroundImage.includes('data:image/webp'); return { frame: bg('.bd-seat') && bg('.bd-ring b') && getComputedStyle(d.querySelector('.bd-seat')).visibility === 'visible', disc: bg('.bd-disc') }; }, null, { timeout: 30000 }).then((v) => v.jsonValue());
      const looks = (root, what) => page.evaluate(([r, w]) => ['.bd-seat', '.bd-ring .r b', '.bd-ring .l b'].every((q) => getComputedStyle(document.querySelector(r + ' ' + q)).backgroundImage.includes(w)), [root, what]);
      // 円盤石の外の輪を、5度ごとに見る。黄色く光っている割合
      const lit = async (root) => {
        const at = await page.evaluate((s) => { const d = document.querySelector(s + ' .bd-disc').getBoundingClientRect(); const t = document.querySelector(s + ' .bd-tap'), q = t && t.getBoundingClientRect(); return { x: d.left + d.width / 2, y: d.top + d.height / 2, d: d.width, hide: q ? [q.left, q.top, q.right, q.bottom] : [0, 0, 0, 0] }; }, root);
        const R = at.d / 2 + 16, clip = { x: Math.floor(at.x - R), y: Math.floor(at.y - R), width: Math.ceil(R * 2), height: Math.min(Math.ceil(R * 2), h - Math.floor(at.y - R)) };
        const shot = (await page.screenshot({ clip })).toString('base64');
        return page.evaluate(async ([b, cx, cy, d, limit, hide]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const px = g.getImageData(0, 0, i.width, i.height).data; let on = 0, n = 0;
          for (let a = 2.5; a < 360; a += 5) { const t = a * Math.PI / 180; let y = 0, seen = 0; for (let r = d / 2 + 2; r <= d / 2 + 14; r += 1) { const X = Math.round(cx + r * Math.sin(t)), Y = Math.round(cy - r * Math.cos(t)); if (X < 0 || Y < 0 || X >= i.width || Y >= Math.min(i.height, limit) || (X >= hide[0] && X <= hide[2] && Y >= hide[1] && Y <= hide[3])) continue; seen++; const k = (Y * i.width + X) * 4; if (px[k] > 150 && px[k] - px[k + 2] > 90) y++; } if (seen > 8) { n++; if (y >= 4) on++; } }
          return on / n; }, [shot, at.x - clip.x, at.y - clip.y, at.d, clip.height, at.hide.map((v, k) => v - (k % 2 ? clip.y : clip.x))]); // 横の画面では「画面をタップ」の帯が輪の下を隠すので、そこは数えない
      };
      await page.waitForFunction(() => { const e = document.querySelector('.is-door .bd-pct'); return e && parseInt(e.textContent, 10) >= 25; }, null, { timeout: 60000 });
      await page.waitForTimeout(500);
      check(`${label}: 絵が届く前から、今の枠と円盤石の小さい版が出ている`, await looks('.is-door', 'data:image/webp'), first);
      check(`${label}: 最初の描画の前に、小さい版が入っている`, !!first && first.frame && first.disc, first);
      // 写す前と後の数字のあいだ(±6%)に、光っている割合が入る。静的な画面から本体の画面へ替わる所に当たったら、もう1度写す
      let mid = null; for (let k = 0; k < 4 && !(mid && mid.ok); k++) { const pct = () => page.evaluate(() => { const e = document.querySelector('.is-door .bd-pct'); return e ? parseInt(e.textContent, 10) / 100 : 1; }); const from = await pct(), v = await lit('.is-door').catch(() => -1), to = await pct(); mid = { from, v, to, ok: v >= from - .06 && v <= to + .06 }; }
      check(`${label}: 読み込みの途中で、数字と同じだけ輪が伸びている`, mid.ok, mid);
      await page.locator('#root .bd-tap').waitFor({ timeout: 90000 }); await page.waitForTimeout(500);
      const full = await lit('#root .is-door');
      check(`${label}: 絵が無いまま押せるようになり(起動が絵を待たない)、100% の輪が光っている`, full > 0.9, full);
      if (Object.values(late).includes('late')) {
        open(); await page.waitForFunction(() => getComputedStyle(document.querySelector('#root .bd-seat')).backgroundImage.includes('door-frame-unlit'), null, { timeout: 15000 }); await page.waitForTimeout(400);
        const f = await page.evaluate(() => [getComputedStyle(document.querySelector('#root .bd-seat')).backgroundImage.includes('door-frame-unlit'), getComputedStyle(document.querySelector('#root .bd-ring b')).backgroundImage.includes('door-frame-lit')]);
        check(`${label}: 遅れて届いたら、本物の枠に替わる`, f.every(Boolean) && await lit('#root .is-door') > 0.9, f);
      }
    } finally { open(); await ctx.close(); }
  };
  const COLD = [['光る枠だけ遅い', { lit: 'late' }], ['光る枠だけ届かない', { lit: 'none' }], ['枠も円盤石も届かない', { lit: 'none', unlit: 'none', disc: 'none' }]].flatMap(([n, l]) => [[320, 568], [844, 390]].map(([w, h]) => [n, l, w, h]));
  try {
    // クリスマスは本体まで通す(1つ数秒)。お正月・ハロウィン・クラシックは静的な画面で同じ決まりを見る。4つずつ同時に進める
    const jobs = [...FOLD.flatMap((c) => ['xmas', 'halloween', 'classic', 'newyear'].map((a) => () => one(c, a, false))), () => one(FOLD[4], 'xmas', true), () => one(FOLD[4], 'classic', true), () => one(FOLD[4], 'newyear', true), ...COLD.map((c) => () => cold(c)), ...LAND.map((c) => () => one(c, 'newyear', false)), ...CASES.map((c) => () => one(c, 'xmas', true)), ...['newyear', 'halloween', 'classic'].flatMap((a) => CASES.map((c) => () => one(c, a, false)))];
    const run = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j().catch((e) => check('最後まで進める', false, String(e.message).slice(0, 200))); };
    await Promise.all([run(), run(), run(), run()]);
  } finally { await browser.close(); server.closeAllConnections(); server.close(); }
  console.log(bad ? `\nNG: ${bad}件` : '\nOK: 扉の絵の置き方と、短く測られた画面の高さ'); process.exit(bad ? 1 : 0);
})();
