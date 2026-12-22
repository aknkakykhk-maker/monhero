// 「横画面にする」で絵を回した状態の画面を、実際のブラウザで開いて測る部品(2026-12-22・社長「縦横ボタンで横にした画面の不具合が多い」)。
// 使う所: tools/mode/rhythm-rotated-screens-check.js(検査)。画面の開き方は rhythm-rotated-scenes.js
//
// 測ること(どれも回した状態のまま・指は模擬タッチ):
//   ① 送り … 中身が入りきらない箱を、見た目の上へ指でなぞって、下の中身へ送れるか
//   ② 押せる … 押せる物が(送れば)全部画面の中に来て、見た目の真ん中を押すとその物に当たるか
//   ⑥ 字 … 曲選び・難易度の札やボタンの字が枠の横へ出ない・説明が「決定」に隠れない
//   ④ 出口 … 戻る・閉じるが、画面に1つ以上あって押せるか
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const { openSession } = require('../playbot/lib/session');
const { prepareVeteran } = require('../playbot/lib/seeds');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };

const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  }).listen(0, () => resolve(server));
});

// ページの中で使う道具
const PAGE_TOOLS = () => {
  if (window.__rv) return;
  const V = window.__rv = {};
  V.vis = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    if (getComputedStyle(el).pointerEvents === 'none') return false;
    for (let e = el; e && e !== document.body; e = e.parentElement) { const s = getComputedStyle(e); if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false; }
    return true;
  };
  V.label = (el) => (el.getAttribute('aria-label') || el.innerText || el.title || '').replace(/\s+/g, ' ').trim().slice(0, 36);
  V.desc = (el) => {
    if (!el) return '(なし)';
    const d = [...(el.attributes || [])].map((a) => a.name).find((n) => /^data-(rhythm|beat|bq|player)/.test(n));
    const c = (typeof el.className === 'string' ? el.className : '').split(/\s+/).slice(0, 2).join('.');
    return `${el.tagName.toLowerCase()}${d ? `[${d}]` : `.${c}`}「${V.label(el).slice(0, 20)}」`;
  };
  V.press = () => [...document.querySelectorAll('button,[role="button"],a[href],input,select,textarea,summary')].filter((e) => !e.disabled && e.getAttribute('aria-hidden') !== 'true' && V.vis(e));
  const canScroll = (e, axis) => /auto|scroll/.test(axis === 'y' ? getComputedStyle(e).overflowY : getComputedStyle(e).overflowX);
  // 人が指で送れる箱だけを送って、その物を画面の中へ出す(隠しの箱まで送ると、人には届かない所が「見える」ことになる)
  V.into = (el) => {
    const keep = [];
    for (let e = el.parentElement; e; e = e.parentElement) keep.push([e, e.scrollTop, e.scrollLeft, canScroll(e, 'y'), canScroll(e, 'x')]);
    el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
    keep.forEach(([e, t, l, y, x]) => { if (!y && e.scrollTop !== t) e.scrollTop = t; if (!x && e.scrollLeft !== l) e.scrollLeft = l; });
  };
  const EXIT = /^(←|戻る|もどる|閉じる|とじる|✕|×|やめる|キャンセル|スキップ)|戻る$|をやめる|を閉じる|(選び|設定|クエスト|ルーム|入口)へ|帰還|次へ/;
  V.audit = () => {
    const bad = []; let exits = 0;
    const area = innerWidth * innerHeight;
    V.press().forEach((el) => {
      V.into(el);
      const r = el.getBoundingClientRect();
      if (r.width * r.height > area * 0.45) return; // 画面いっぱいの幕(押すと閉じる)
      const pts = [[0.5, 0.5], [0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]].map(([a, b]) => {
        const x = r.left + r.width * a, y = r.top + r.height * b;
        if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return { out: true };
        const t = document.elementFromPoint(x, y);
        if (t && (t === el || el.contains(t) || (t.tagName === 'LABEL' && t.contains(el)))) return { ok: true };
        // 上に大きな窓・画面が開いているだけなら、その下の物は数えない
        let modal = false;
        for (let e = t; e && e !== document.body && !e.contains(el); e = e.parentElement) {
          const s = getComputedStyle(e), q = e.getBoundingClientRect();
          if ((s.position === 'fixed' || s.position === 'absolute') && q.width * q.height > area * 0.45) { modal = true; break; }
        }
        return { by: V.desc(t), modal };
      });
      const exit = EXIT.test(V.label(el)) || [...el.attributes].some((a) => /-(back|close|leave|exit)$|mh-back/.test(a.name));
      if (pts[0].ok) { if (exit) exits += 1; return; }
      if (pts.some((p) => p.modal) && pts.every((p) => p.modal || p.out)) return;
      bad.push({ what: V.desc(el), why: pts[0].out ? '画面の外' : `上に ${pts[0].by}`, box: [r.left, r.top, r.width, r.height].map(Math.round).join(',') });
    });
    return { bad, exits };
  };
  V.scrollers = () => {
    V.boxes = [...document.querySelectorAll('body *')].filter((e) => {
      const s = getComputedStyle(e);
      return ((/auto|scroll/.test(s.overflowY) && e.scrollHeight - e.clientHeight > 5) || (/auto|scroll/.test(s.overflowX) && e.scrollWidth - e.clientWidth > 5)) && !/INPUT|TEXTAREA/.test(e.tagName) && V.vis(e);
    });
    return V.boxes.map((e, i) => {
      const s = getComputedStyle(e), r = e.getBoundingClientRect(), pts = [];
      for (const a of [0.5, 0.25, 0.75, 0.1, 0.9]) for (const b of [0.5, 0.25, 0.75, 0.1, 0.9]) {
        const x = r.left + r.width * a, y = r.top + r.height * b;
        if (x < 2 || y < 2 || x > innerWidth - 2 || y > innerHeight - 2) continue;
        const t = document.elementFromPoint(x, y);
        if (!t || !e.contains(t)) continue;
        let inner = false; // 中の別の箱・つまみ・上に出した窓からは、なぞらない
        for (let q = t; q && q !== e; q = q.parentElement) if (V.boxes.includes(q) || q.tagName === 'INPUT' || getComputedStyle(q).position === 'fixed') inner = true;
        if (!inner) pts.push([x, y]);
      }
      return { i, what: V.desc(e), y: /auto|scroll/.test(s.overflowY) ? e.scrollHeight - e.clientHeight : 0, x: /auto|scroll/.test(s.overflowX) ? e.scrollWidth - e.clientWidth : 0, pts: pts.slice(0, 2) };
    });
  };
  // 今は中身が収まっていても、記録が増えると送れなくなる箱(横は隠す・縦は送る)
  V.lockedBoxes = () => [...document.querySelectorAll('[data-mh-view-rotation="true"] *')].filter((e) => { const s = getComputedStyle(e); return (/auto|scroll/.test(s.overflowY) && s.overflowX === 'hidden') || (/auto|scroll/.test(s.overflowX) && s.overflowY === 'hidden' && s.touchAction === 'pan-x'); })
    .filter((e) => !/INPUT|TEXTAREA/.test(e.tagName) && V.vis(e)).map(V.desc);
  V.pos = (i) => [V.boxes[i].scrollTop, V.boxes[i].scrollLeft];
  V.put = (i, t, l) => { const e = V.boxes[i]; if (e) e.scrollTo({ top: t, left: l, behavior: 'instant' }); };
};

// 指1本のなぞり(本物のタッチの出来事として、ブラウザの送りまで通す)
const swipe = async (s, x0, y0, x1, y1) => {
  const at = (x, y) => [{ x, y, id: 1 }];
  await s.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(x0, y0) });
  for (let i = 1; i <= 7; i++) { await s.cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at(x0 + (x1 - x0) * i / 7, y0 + (y1 - y0) * i / 7) }); await s.wait(14); }
  await s.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await s.wait(110);
};

// いまの画面を測る。戻り値は見つけた不具合の文の並び
const measure = async (s, { exit = true } = {}) => {
  const p = s.page, out = [];
  await p.evaluate(PAGE_TOOLS);
  const rotated = await p.evaluate(() => RHYTHM_VIEW_ROTATION.active());
  if (!rotated) return ['回した状態になっていない'];
  const vp = p.viewportSize();
  const boxes = await p.evaluate(() => window.__rv.scrollers());
  for (const b of boxes) {
    if (!b.pts.length) continue;
    for (const axis of ['y', 'x']) {
      if (b[axis] <= 5) continue;
      let ok = false;
      for (const [px, py] of b.pts) {
        await p.evaluate((i) => window.__rv.put(i, 0, 0), b.i);
        // 90度回した器では、見た目の「上へなぞる」= 端末の右へ、見た目の「左へなぞる」= 端末の上へ
        // (必ず箱の中の点から始める。細い欄では、少しずらすだけで外からなぞることになる)
        const dx = axis === 'y' ? Math.min(90, vp.width - 4 - px) : 0, dy = axis === 'x' ? -Math.min(90, py - 4) : 0;
        await swipe(s, px, py, px + dx, py + dy);
        const pos = await p.evaluate((i) => window.__rv.pos(i), b.i);
        if ((axis === 'y' ? pos[0] : pos[1]) > 3) { ok = true; break; }
      }
      await p.evaluate((i) => window.__rv.put(i, 0, 0), b.i);
      if (!ok) out.push(`送れない(${axis === 'y' ? '縦' : '横'}に ${b[axis]}px 残っている): ${b.what}`);
    }
  }
  (await p.evaluate(() => window.__rv.lockedBoxes())).forEach((w) => out.push(`送れなくなる形の箱(片方の向きを hidden にしている): ${w}`));
  const a = await p.evaluate(() => window.__rv.audit());
  a.bad.forEach((b) => out.push(`押せない(${b.why}): ${b.what} [${b.box}]`));
  if (exit && !a.exits) out.push('戻る・閉じるで押せる物が1つも無い');
  await p.evaluate(() => window.__rv.boxes.forEach((_, i) => window.__rv.put(i, 0, 0)));
  // ⑥ 札・ボタンの字が枠の横へ出ない / 難易度の下の説明が「決定」に隠れない(90度なので、見た目の横 = 端末の縦)。
  //    字の広い端末の誤差として2pxまでは見逃す。2026-12-23: 幅320の端末で「アシスト」「ミラー」が重なり、説明の2行目が読めなかった
  (await p.evaluate(() => {
    const bad = [], seen = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    for (const el of document.querySelectorAll('[data-rhythm-play-mode-toggle],[data-rhythm-difficulty],[data-rhythm-multi-difficulty],[data-rhythm-song-random],[data-rhythm-demo-ranking]')) {
      if (!seen(el)) continue;
      const box = el.getBoundingClientRect(), walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let t = walk.nextNode(); t; t = walk.nextNode()) {
        if (!t.data.trim() || !seen(t.parentElement) || t.parentElement.closest('.sr-only') || getComputedStyle(t.parentElement).position === 'absolute') continue;
        const r = document.createRange(); r.selectNodeContents(t); const b = r.getBoundingClientRect();
        const over = Math.round(Math.max(box.top - b.top, b.bottom - box.bottom));
        if (b.width && over > 2) bad.push(`字が枠から ${over}px 出ている: 「${t.data.trim()}」`);
      }
    }
    const hint = document.querySelector('[data-rhythm-difficulty-lock-hint]'), act = document.querySelector('[data-rhythm-song-act]');
    if (seen(hint) && seen(act)) {
      const h = hint.getBoundingClientRect(), k = act.getBoundingClientRect();
      const hide = Math.round(Math.min(h.right, k.right) - Math.max(h.left, k.left));
      if (hide > 1 && Math.min(h.bottom, k.bottom) > Math.max(h.top, k.top)) bad.push(`難易度の下の説明が「決定」に ${hide}px 隠れている`);
    }
    return bad;
  })).forEach((w) => out.push(w));
  // ⑤ 縦に戻すと、器がまっすぐ画面ぴったりに戻る(戻してから、続きのためにもう一度回す)
  const back = await p.evaluate(async () => {
    const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await applyScreenOrientation('portrait'); await frame(); await frame(); // ボタンと同じ道(28-rhythm-shared.jsx)
    const el = document.querySelector('.mh-app'), r = el.getBoundingClientRect(), t = getComputedStyle(el).transform;
    const ok = t === 'none' && Math.abs(r.left) < 2 && Math.abs(r.width - innerWidth) < 2 && Math.abs(r.top) < 2 && el.scrollTop === 0 && el.scrollLeft === 0;
    await applyScreenOrientation('landscape'); await frame();
    return ok ? '' : `${t} ${[r.left, r.top, r.width, r.height].map(Math.round).join(',')}`;
  });
  if (back) out.push(`縦に戻したあと、器が画面に合わない: ${back}`);
  return [...new Set(out)];
};

const open = async ({ playwright, size, out, init = [], socket = false }) => {
  const server = await serve();
  const port = server.address().port;
  let seed = 4242; const rand = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 2 ** 32; };
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  const [width, height] = size;
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand, persona: 'rot', report,
    contextOptions: { viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: Number(process.env.SHOT_DSF) || 1, serviceWorkers: 'block' } });
  // iPhone と同じく、端末は向きの指定を受け付けない(ボタンを押すと、絵のほうが回る)
  await s.context.addInitScript(() => { try { Object.defineProperty(ScreenOrientation.prototype, 'lock', { value: undefined, configurable: true }); Element.prototype.requestFullscreen = undefined; } catch (_) { /* 無い端末 */ } });
  if (socket) await s.context.addInitScript(() => { // マルチの部屋の通信の作り物(送った物が自分へ返るだけ)
    window.WebSocket = class { constructor() { this.readyState = 0; setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); }, 0); }
      deliver(o) { const data = JSON.stringify(o); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); }
      send(raw) { let m = null; try { m = JSON.parse(raw); } catch (_) { return; } if (m.event === 'phx_join') { this.topic = m.topic; this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }); return; } if (m.event === 'broadcast') this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: m.payload && m.payload.payload } }); }
      close() { this.readyState = 3; setTimeout(() => this.onclose && this.onclose({}), 0); } };
  });
  for (const f of init) await s.context.addInitScript(f);
  await prepareVeteran(s);
  s.page.mouse.click = (x, y) => s.page.touchscreen.tap(x, y); // 進む道も指のタップだけ
  s.cdp = await s.context.newCDPSession(s.page);
  s.pageUrl = `http://localhost:${port}/monster-hero/index.html`;
  const close = s.close;
  s.close = async () => { await close(); server.close(); };
  return s;
};

module.exports = { ROOT, open, measure, swipe, PAGE_TOOLS };
