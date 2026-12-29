// モンヒロビートの「モードえらび」と「みんなで対戦の結果画面」の配置を、実際に開いて測る(2026-10-03)。
//
//   node tools/mode/rhythm-multi-layout-check.js
//
// 2026-10-03・ユーザー指示「配置関係の検査して」。ほかの配置の検査はこの2画面を測っていなかった。
// この日に実際に踏んだ崩れを見張る:
//   ・モードえらびの縦画面で、ルームコードの欄が右へはみ出して「入室」が切れた(ユーザー報告「サイズ感悪い」)
//   ・ももすけの立ち絵の枠に、絵のかけらが見えた(体の真ん中に合わせて切り出す枠 RHYTHM_MODE_ASSISTANT_FRAMES)
//   ・結果画面で、実機の横画面(切り欠き・ホームバーで狭い)だと定型文が2段になり、カードが押しつぶされて
//     アイコンと難易度が切れた(ユーザー報告「結果画面のアイコンとか難易度が切れてる」)
//   ・MVPの札がアイコンの後ろに隠れた(ユーザー報告「MVPが裏に回ってる」)
//
// ★外へはつながない。WebSocket を偽物に差し替え、同じブラウザの2つのページのあいだを BroadcastChannel で中継する
//   (Supabase Realtime の Broadcast を、部屋の仕組みが使うぶんだけ真似る。tools/mode/rhythm-multi-check.js と同じ考え方)。
const http = require('http');
// モード選びの助手の一言でいちばん長い台詞(data/assistants.js の rhythmModeSelect。2026-12-21 時点の57本のうち59文字)。吹き出しの重なりはこの長さで測る
const LONGEST_MODE_LINE = 'マルチにマスモンを呼べるようになったよ！ ひとりでもすぐライブできちゃう✨ 一緒に遊ぶほどビートLvが上がるんだって！';
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..', '..');
let playwright;
try { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (_) {
  try { playwright = require('playwright'); } catch (e) { console.log('SKIP: playwright が無いので測れません'); process.exit(0); }
}

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// 席の札の下の字(選曲では曲名・難易度選びでは難易度)が、見えている形で自分の札の外へ出た量と、「…」で切れているか(ページの中で動かす)。
//   「…」で切る欄(overflow が hidden)は、切った後の幅で見る
const SEAT_SUBS = () => [...document.querySelectorAll('[data-rhythm-multi-member]')].map((li) => {
  const el = li.querySelector('[data-rhythm-multi-member-sub]'); if (!el) return null;
  const range = document.createRange(); range.selectNodeContents(el);
  const b = range.getBoundingClientRect(), v = el.getBoundingClientRect(), c = li.getBoundingClientRect(), clip = getComputedStyle(el).overflowX !== 'visible';
  const q = clip ? { l: Math.max(b.left, v.left), r: Math.min(b.right, v.right), t: Math.max(b.top, v.top), b: Math.min(b.bottom, v.bottom) } : { l: b.left, r: b.right, t: b.top, b: b.bottom };
  return { text: el.textContent, over: Math.round(Math.max(c.left - q.l, q.r - c.right, c.top - q.t, q.b - c.bottom, 0) * 10) / 10, cut: clip && el.scrollWidth > el.clientWidth + 1 };
}).filter(Boolean);

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});

// プレイヤーごとに保存場所(ブラウザの入れ物)を分ける(2026-12-22)。本当のプレイヤーは別々の端末なので。
// 前は4人が1つの保存場所を使い、1人が書くと「ほかの画面でゲームが進んでいます」の窓がほかの人に出て、ボタンを押せなかった。
// 入れ物をまたぐと BroadcastChannel は届かないので、同じ名前の口を検査の側で中継する(送った本人には返さない・本物と同じ)
const RELAY_CHANNEL = () => {
  const open = new Set();
  window.__relayDeliver = (name, text) => { for (const ch of [...open]) if (ch.name === name && ch.onmessage) ch.onmessage({ data: JSON.parse(text) }); };
  window.BroadcastChannel = class {
    constructor(name) { this.name = name; this.onmessage = null; open.add(this); }
    postMessage(data) { window.__relaySend(this.name, JSON.stringify(data === undefined ? null : data)); }
    close() { open.delete(this); }
  };
};
// ページの中の偽の WebSocket。部屋(topic)ごとに BroadcastChannel(上の中継)でほかのプレイヤーのページへ届ける。
// Realtime は自分が送ったものも返ってくる(self:true)ので、自分にも返す
const FAKE_WS = () => {
  class FakeWS {
    constructor() { this.readyState = 0; this.topic = null; this.ch = null; setTimeout(() => { this.readyState = 1; if (this.onopen) this.onopen({}); }, 0); }
    deliver(obj) { const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); }
    send(data) {
      const m = JSON.parse(data);
      if (m.event === 'phx_join') {
        this.topic = m.topic;
        this.ch = new BroadcastChannel(`fake-ws:${m.topic}`);
        this.ch.onmessage = (e) => this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: e.data } });
        this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } });
        return;
      }
      if (m.event !== 'broadcast') return;
      const payload = m.payload && m.payload.payload;
      if (this.ch) this.ch.postMessage(payload);
      this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload } });
    }
    close() { this.readyState = 3; if (this.ch) this.ch.close(); if (this.onclose) this.onclose({}); }
  }
  window.WebSocket = FakeWS;
};

// 画面の中で、ボタンや入力欄が画面の外へはみ出していないか
// モード選びにビートクエストの石がある時は、道具の列(data-mode-v2-dock)だけ、下まで送った所で測る(石で1段増えるぶん、送れば見える形。社長 12/27 r1226-227)
const overflowing = (page, rootSel) => page.evaluate((sel) => {
  const root = document.querySelector(sel);
  if (!root) return ['(画面が見つからない)'];
  const dock = root.querySelector('[data-rhythm-mode-hub]') ? root.querySelector('[data-mode-v2-dock]') : null, body = root.querySelector('[data-mode-v2-body]');
  const box = dock && [body, ...body.querySelectorAll('*')].find((e) => e.contains(dock) && e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)), was = box ? box.scrollTop : 0;
  const all = [...root.querySelectorAll('button,input')], end = new Map();
  if (box) { box.scrollTop = 1e6; for (const el of all) if (dock.contains(el)) end.set(el, el.getBoundingClientRect()); box.scrollTop = was; }
  return all.filter((el) => {
    const r = end.get(el) || el.getBoundingClientRect();
    return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1 || r.bottom > window.innerHeight + 1);
  }).map((el) => (el.innerText || el.getAttribute('aria-label') || el.tagName).trim().slice(0, 12));
}, rootSel);

(async () => {
  const server = await serve();
  const PORT = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const players = new Set();
  const errors = [];
  const open = async (name, withMasu = false) => {
    const context = await browser.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true });
    await context.exposeFunction('__relaySend', (ch, text) => { for (const p of players) if (p !== page && !p.isClosed()) p.evaluate(([c, t]) => window.__relayDeliver && window.__relayDeliver(c, t), [ch, text]).catch(() => {}); });
    await context.addInitScript(RELAY_CHANNEL); await context.addInitScript(FAKE_WS);
    const page = await context.newPage(); players.add(page); page.on('close', () => { players.delete(page); context.close().catch(() => {}); });
    page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
    await page.addInitScript(([nm, masu]) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', nm); put('mh_breeder_icon', '🐣'); put('mh_intro_done', true); put('mh_onboarded', true);
      put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
      put('mh_assistant_selected_v1', 'momosuke'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
      if (masu) put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'もちまる', bondXp: 5000, createdAt: 1 }]);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
    }, [name, withMasu]);
    // 起動直後に流れるお話(きゅうこの加入など)は見たことにする(2026-10-23 きゅうこの公開で、お話が画面を覆って止まった)
    await page.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForFunction(() => document.body && document.body.innerText.includes('TAP TO START'), null, { timeout: 60000 });
    await page.getByText('TAP TO START').click();
    await page.waitForTimeout(2500);
    await page.mouse.click(422, 195);
    await page.waitForTimeout(3000);
    // お知らせ・ギフトなどの吹き出しは閉じ続ける
    await page.evaluate(() => { setInterval(() => { const d = document.querySelector('[role=dialog]'); if (!d) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:始|はじ)める|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 250); });
    await page.waitForFunction(() => document.querySelector('button[data-home-fac="rhythm"]') && !document.querySelector('[role=dialog]'), null, { timeout: 40000 });
    await page.locator('button[data-home-fac="rhythm"]').click();
    await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
    await page.waitForTimeout(800);
    return page;
  };
  try {
    const A = await open('あ');

    // ===== ① モードえらび =====
    // 回転(端末は縦のまま、アプリが画面を90度回して横長に描く)も測る。向きの指定が縦画面のほうへ効くので、崩れ方が違う
    for (const [w, h, rotated] of [[390, 844], [375, 667], [844, 390], [667, 375], [750, 370], [390, 716, true], [375, 667, true], [320, 568]]) {
      await A.setViewportSize({ width: w, height: h });
      await A.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
      await A.waitForTimeout(rotated ? 900 : 500);
      if (rotated) await A.screenshot({ path: `/tmp/claude-0/shots/X-mode-rot-${w}x${h}.png` }).catch(() => {});
      const out = await overflowing(A, '[data-rhythm-mode-select]');
      check(`モード選び ${rotated ? `回転(${w}×${h})` : `${w}×${h}`}: ボタンや入力欄が画面の外へはみ出さない`, out.length === 0, out.join(' / '));
      // プライベートルームは押すと開くシート。作成・コード・入室がシートに収まる(2026-10-07・2×2のタイルへ組み替えた)
      const tiles = await A.evaluate(() => ['[data-rhythm-mode-solo]', '[data-rhythm-multi-free]', '[data-rhythm-mode-private-open]', '[data-rhythm-mode-ranking]']
        .map((q) => { const el = document.querySelector(q); const r = el && el.getBoundingClientRect(); return { q, ok: !!r && r.width > 40 && r.height > 40 && r.right <= innerWidth + 1 && r.left >= -1 }; })
        .filter((x) => !x.ok).map((x) => x.q));
      check(`モード選び ${rotated ? `回転(${w}×${h})` : `${w}×${h}`}: ソロ・フリー・プライベート・ランキングの4つのタイルが画面に収まる`, tiles.length === 0, tiles.join(' / '));
      // 4つのタイルは、絵と文字の並び方(向き・そろえ)が同じ。プライベートとランキングだけ横画面の指定が抜けて、
      // 文字が絵と重なって左上に寄った(2026-10-07・ユーザー報告「プライベートとランキングの文字位置がおかしい」)
      // 2026-12-21(窓口の判断・社長に朝確かめる): #10280(社長の直し)でソロライブは助手の全身絵が中に立つ板になり、並び方が縦になるのが作りどおり。
      //   ソロを除く3枚(フリー・プライベート・ランキング)がそろっていることを見る
      const flows = await A.evaluate(() => ['[data-rhythm-multi-free]', '[data-rhythm-mode-private-open]', '[data-rhythm-mode-ranking]']
        .map((q) => { const el = document.querySelector(q); const c = el && getComputedStyle(el); return c ? `${c.flexDirection}/${c.alignItems}` : 'なし'; }));
      check(`モード選び ${rotated ? `回転(${w}×${h})` : `${w}×${h}`}: ソロを除く3つのタイルの絵と文字の並び方がそろっている`, new Set(flows).size === 1 && !flows.includes('なし'), flows.join(' | '));
      await A.locator('[data-rhythm-mode-private-open]').click();
      await A.waitForSelector('[data-rhythm-mode-private-sheet]', { timeout: 5000 });
      // 回したときは見た目の左右が端末の上下になる。シートは見た目の縦になでる欄なので、見た目の左右(=端末の上下)で収まりを見る
      const box = await A.evaluate((rot) => {
        const sec = document.querySelector('[data-rhythm-mode-private-sheet]');
        if (!sec) return { ok: false, why: 'プライベートルームのシートが無い' };
        const s = sec.getBoundingClientRect();
        const bad = [...sec.querySelectorAll('button,input')].filter((el) => { const r = el.getBoundingClientRect(); return rot ? (r.bottom > s.bottom + 1 || r.top < s.top - 1) : (r.right > s.right + 1 || r.left < s.left - 1); }).map((el) => el.innerText || 'コード');
        return { ok: bad.length === 0 && (rot ? s.bottom <= innerHeight + 1 : s.right <= innerWidth + 1), why: bad.join(' / ') };
      }, !!rotated);
      check(`モード選び ${rotated ? `回転(${w}×${h})` : `${w}×${h}`}: 「部屋を作る」・コード・「入室」がプライベートルームのシートに収まる`, box.ok, box.why);
      // シートの「閉じる」は字だけのボタン(aria-label は持たない)。字で探す(2026-12-08 ここで閉じられず、次の大きさでシートが「プライベート」の札を覆って止まっていた)
      await A.locator('[data-rhythm-mode-private-sheet] button').filter({ hasText: /^閉じる$/ }).first().click({ force: true }).catch(() => {});
      await A.waitForTimeout(150);
      // 一言の文は開くたびに選び直されるので、長さで結果が揺れる(2026-12-21)。モード選びの台詞でいちばん長い物(59文字)に置き換えてから測る
      await A.evaluate((t) => { const p = document.querySelector('[data-rhythm-mode-assistant-line]'); if (!p) return; const b = p.querySelector('b'); p.textContent = ''; if (b) p.appendChild(b); p.appendChild(document.createTextNode(t)); }, LONGEST_MODE_LINE);
      await A.waitForTimeout(100);
      await A.screenshot({ path: `/tmp/claude-0/shots/X-mode-long-${rotated ? 'rot-' : ''}${w}x${h}.png` }).catch(() => {});
      const line = await A.evaluate(() => {
        const p = document.querySelector('[data-rhythm-mode-assistant-line]');
        // 2026-12-19 #10280 から、助手の一言はソロライブの板(data-mode-v2-solo-stage)の中に出る
        const panel = document.querySelector('[data-mode-v2-solo-stage]');
        if (!p || !panel) return false;
        const a = p.getBoundingClientRect(); const b = panel.getBoundingClientRect();
        // 文は切らずに全部出す(社長は文が途中で切れるのを嫌う・2026-12-21)。吹き出しの中身が箱からあふれていないことも見る
        return a.top >= b.top - 1 && a.bottom <= b.bottom + 1 && a.left >= b.left - 1 && a.right <= b.right + 1 && a.height > 0 && p.scrollHeight <= p.clientHeight + 1 && p.scrollWidth <= p.clientWidth + 1;
      });
      check(`モード選び ${rotated ? `回転(${w}×${h})` : `${w}×${h}`}: 助手の吹き出しがソロライブの板の中に出る`, line);
      // ★立ち絵とコメントは重ならない(コメントは絵の下に出る。2026-10-04・ユーザー指摘「助手コメントが助手に被ってる」)
      // 立ち姿は一言の表情で変わる(開くたびに抽選)ので、全助手の、モード選びで出る表情を1枚ずつ差し替えて全部測る(2026-12-22)
      const poses = await A.evaluate(() => {
        const art = document.querySelector('[data-mode-v2-hero-stand]');
        if (!art) return [];
        const found = new Set([art.getAttribute('src')]);
        for (const who of ASSISTANTS) for (let i = 0; i < 300; i++) { const l = pickAssistantLine('rhythmModeSelect', null, 10, who.id); if (l) found.add(assistantFullImage(who, l.e || 'happy')); }
        return [...found];
      });
      const overlaps = [], onText = [];
      // 「練習中」の助手の顔は時刻で出たり出なかったりして、板の上の余白が変わる。両方の状態を作って測る
      for (const visitors of [false, true]) {
      await A.evaluate((on) => {
        const stage = document.querySelector('[data-mode-v2-solo-stage]'); if (!stage) return;
        stage.querySelectorAll('[data-check-visitors]').forEach((el) => el.remove());
        stage.querySelectorAll('[data-mode-v2-hero-visitors],[data-check-hidden]').forEach((el) => { el.removeAttribute('data-mode-v2-hero-visitors'); el.setAttribute('data-check-hidden', ''); el.style.display = 'none'; });
        if (on) { const el = document.createElement('div'); el.setAttribute('data-mode-v2-hero-visitors', ''); el.setAttribute('data-check-visitors', ''); el.style.visibility = 'hidden'; stage.appendChild(el); }
      }, visitors);
      await A.waitForTimeout(150);
      for (const pose of poses.length ? poses : [null]) {
      if (pose) await A.evaluate(async (src) => { const art = document.querySelector('[data-mode-v2-hero-stand]'); if (!art) return; const loaded = new Promise((r) => { art.addEventListener('load', r, { once: true }); setTimeout(r, 1000); }); art.src = src; await loaded; try { await art.decode(); } catch (_) {} await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, pose);
      const apartOne = await A.evaluate(() => {
        const art = document.querySelector('[data-mode-v2-hero-stand]');
        const bubble = document.querySelector('[data-rhythm-mode-assistant-line]');
        if (!art || !bubble) return '(絵かコメントが無い)';
        // 四角どうしが交わらないこと(回転中は「下」が画面の左右になるので、上下だけでは比べられない)
        const a = art.getBoundingClientRect(); const b = bubble.getBoundingClientRect(); const a0 = {}, b0 = {};
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left); const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (!(w > 1 && h > 1)) return '';
        // 画素で比べるときは、画面を回していても向きが変わらない「板の中の配置」(offsetLeft/Top をたどる)で比べる
        const stage = document.querySelector('[data-mode-v2-solo-stage]');
        const local = (el) => { let x = 0, y = 0, e = el; while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return e === stage ? { left: x, top: y, right: x + el.offsetWidth, bottom: y + el.offsetHeight, width: el.offsetWidth, height: el.offsetHeight } : null; };
        const la = stage && local(art), lb = stage && local(bubble);
        if (la && lb) { Object.assign(a0, la); Object.assign(b0, lb); } else { Object.assign(a0, { left: a.left, top: a.top, right: a.right, bottom: a.bottom, width: a.width, height: a.height }); Object.assign(b0, { left: b.left, top: b.top, right: b.right, bottom: b.bottom }); }
        // #10280 の全身絵は、周りが透明な画像を板の右に立たせる。四角が交わっても、見えている画素(耳・体)が一言にかからなければ重なっていない。
        //   回転中も、画面上の位置へ写した画素で比べる(画素が読めないときは四角の重なりのまま NG にする)
        try {
          const W = art.naturalWidth, H = art.naturalHeight; if (!W || !H) throw new Error('size');
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(art, 0, 0);
          const d = g.getImageData(0, 0, W, H).data; const fit = getComputedStyle(art).objectFit;
          // object-fit:contain/cover の置き方を考えて、画像の画素を絵の箱の中の位置へ写す
          const sc = fit === 'cover' ? Math.max(a0.width / W, a0.height / H) : fit === 'fill' ? null : Math.min(a0.width / W, a0.height / H);
          const sx = sc == null ? a0.width / W : sc, sy = sc == null ? a0.height / H : sc;
          const [px0, py0] = getComputedStyle(art).objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
          const ox = a0.left + (a0.width - W * sx) * px0, oy = a0.top + (a0.height - H * sy) * py0;
          // #10280(社長の直し)は「足元は一言の吹き出しの後ろに入る」作り。長い台詞では一言が手やスカートにもかかるが、それも #10280 の作りどおり
          //   (2026-12-21 窓口の判断・社長に朝確かめる。変えるなら別の PR)。顔は隠さないこと:
          //   見えている画素の上端〜下端を絵の高さとして、一言にかかる画素が上から FACE_TO 割(顔)より下だけにあるかを見る
          const FACE_TO = 0.4;
          let inkTop = Infinity, inkBottom = -Infinity, hitTop = Infinity, hit = 0;
          for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
            if (d[(y * W + x) * 4 + 3] <= 24) continue;
            const px = ox + x * sx, py = oy + y * sy;
            if (py < inkTop) inkTop = py; if (py > inkBottom) inkBottom = py;
            if (px > b0.left + 1 && px < b0.right - 1 && py > b0.top + 1 && py < b0.bottom - 1) { hit++; if (py < hitTop) hitTop = py; }
          }
          if (!hit) return '';
          const from = (hitTop - inkTop) / Math.max(1, inkBottom - inkTop);
          return from >= FACE_TO ? '' : `コメントが絵の顔にかかっている(絵の上から ${Math.round(from * 100)}% の所から・画素 ${hit} 点)`;
        } catch (e) { return `コメントが絵に重なっている(重なり ${Math.round(w)}×${Math.round(h)}px・画素は読めない)`; }
      });
      if (apartOne) overlaps.push(`${String(pose).split('/').pop().split('?')[0]}${visitors ? '(練習中あり)' : ''}: ${apartOne}`);
      // 題(ソロライブ)と下の説明の字に、立ち絵の見える部分がかからない(2026-12-22 社長「耳をずらして公開」)。字の実際の幅と、板の中の位置で測る
      const textOne = await A.evaluate(() => {
        const art = document.querySelector('[data-mode-v2-hero-stand]'), stage = document.querySelector('[data-mode-v2-solo-stage]');
        const texts = [...document.querySelectorAll('[data-mode-v2-hero-copy]>b,[data-mode-v2-hero-copy]>small')];
        if (!art || !stage || texts.length !== 2 || !art.naturalWidth) return '(絵か題が無い)';
        const local = (el) => { let x = 0, y = 0, e = el; while (e && e !== stage) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { left: x, top: y, width: el.offsetWidth, height: el.offsetHeight }; };
        const boxes = texts.map(local); // 箱の幅が字の幅(CSS の fit-content)。外れると検査は厳しい側へ倒れる
        const a = local(art), W = art.naturalWidth, H = art.naturalHeight;
        const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); g.drawImage(art, 0, 0);
        const d = g.getImageData(0, 0, W, H).data, sc = Math.min(a.width / W, a.height / H);
        const [px0, py0] = getComputedStyle(art).objectPosition.split(' ').map((v) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5));
        const ox = a.left + (a.width - W * sc) * px0, oy = a.top + (a.height - H * sc) * py0;
        const hit = boxes.map(() => 0);
        for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
          if (d[(y * W + x) * 4 + 3] <= 24) continue;
          const px = ox + x * sc, py = oy + y * sc;
          boxes.forEach((r, i) => { if (px > r.left && px < r.left + r.width && py > r.top && py < r.top + r.height) hit[i]++; });
        }
        return hit.some(Boolean) ? `題に ${hit[0]} 点・説明に ${hit[1]} 点` : '';
      });
      if (textOne) onText.push(`${String(pose).split('/').pop().split('?')[0]}${visitors ? '(練習中あり)' : ''}: ${textOne}`);
      }
      }
      // 作った状態を元に戻す
      await A.evaluate(() => {
        const stage = document.querySelector('[data-mode-v2-solo-stage]'); if (!stage) return;
        stage.querySelectorAll('[data-check-visitors]').forEach((el) => el.remove());
        stage.querySelectorAll('[data-check-hidden]').forEach((el) => { el.removeAttribute('data-check-hidden'); el.setAttribute('data-mode-v2-hero-visitors', ''); el.style.display = ''; });
      });
      const apart = overlaps.length ? `${overlaps.length}/${poses.length * 2}通り — ${overlaps.slice(0, 3).join(' / ')}` : '';
      check(`モード選び ${rotated ? `回転(${w}×${h})` : `${w}×${h}`}: 助手のコメントが立ち絵の顔に重ならない`, apart === '', apart);
      check(`モード選び ${rotated ? `回転(${w}×${h})` : `${w}×${h}`}: 立ち絵が題と説明の字にかからない`, onText.length === 0, onText.length ? `${onText.length}/${poses.length * 2}通り — ${onText.slice(0, 3).join(' / ')}` : '');
    }
    // 回した小さい画面は中身が入りきらず、指で送って下のメニュー(マスモン・遊びかた・オプションなど)を押す。
    // 中身の箱の横を overflow:hidden にすると、回している間は指で送れず、下のメニューが押せなくなる(2026-12-22)
    {
      await A.setViewportSize({ width: 320, height: 568 });
      await A.evaluate(() => RHYTHM_VIEW_ROTATION.set(90));
      await A.waitForTimeout(900);
      await A.evaluate((t) => { const p = document.querySelector('[data-rhythm-mode-assistant-line]'); if (!p) return; const b = p.querySelector('b'); p.textContent = ''; if (b) p.appendChild(b); p.appendChild(document.createTextNode(t)); }, LONGEST_MODE_LINE);
      await A.waitForTimeout(300);
      // 入りきらない状態を必ず作る(一言や一度きりの知らせの長さしだいで、たまたま入りきることがある)
      await A.evaluate(() => { const d = document.createElement('div'); d.id = 'check-spacer'; d.style.cssText = 'height:120px;flex:none'; document.querySelector('[data-mode-v2-body]').appendChild(d); });
      const cdp = await A.context().newCDPSession(A);
      const rest = () => A.evaluate(() => { const e = document.querySelector('[data-mode-v2-body]'); return Math.round(e.scrollHeight - e.clientHeight - e.scrollTop); });
      const before = await rest();
      for (let n = 0; n < 6 && await rest() > 0; n++) {
        // 右へ90度回しているので、指を右へ動かすと中身は下へ送られる
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 90, y: 284 }] });
        for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 90 + i * 14, y: 284 }] }); await A.waitForTimeout(30); }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await A.waitForTimeout(500);
      }
      const after = await rest();
      const hidden = await overflowing(A, '[data-mode-v2-dock]');
      check('モード選び 回転(320×568): 指で送って、下のメニューまで画面に出せる', before > 0 && after <= 0 && hidden.length === 0, `送る前の残り ${before}px・送った後の残り ${after}px・画面の外: ${hidden.join(' / ').replace(/\n/g, ' ') || 'なし'}`);
      await A.evaluate(() => { document.getElementById('check-spacer')?.remove(); document.querySelector('[data-mode-v2-body]').scrollTop = 0; });
      await cdp.detach();
    }
    // 回転は、端末が縦の大きさのうちに戻す(横の大きさで戻すと、戻ったことにならないことがある)
    await A.setViewportSize({ width: 390, height: 844 });
    await A.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
    await A.waitForFunction(() => document.querySelector('[data-mh-view-rotation]')?.getAttribute('data-mh-view-rotation') !== 'true', null, { timeout: 5000 }).catch(() => {});
    await A.waitForTimeout(500);
    check('回転を戻せる(以降は回転なしで測る)', await A.evaluate(() => document.querySelector('[data-mh-view-rotation]')?.getAttribute('data-mh-view-rotation') !== 'true'));
    await A.setViewportSize({ width: 844, height: 390 });
    await A.waitForTimeout(500);
    // 立ち絵の枠は縦画面で狭くしない(2026-10-04・ユーザー指摘「立絵エリアがせまくなってる / デフォでもっとでかくしたい」)。
    // コメントを絵の下へ出したあと、画面の高さの半分より低くなった
    await A.setViewportSize({ width: 390, height: 844 });
    await A.waitForTimeout(500);
    const artH = await A.evaluate(() => { const e = document.querySelector('[data-mode-v2-hero-stand]'); return e ? Math.round(e.getBoundingClientRect().height) : 0; });
    // 2026-12-10 社長(台帳 r1211-008): 立ち絵の枠は400px以上。
    // 2026-12-21(窓口の判断・社長に朝確かめる): #10280 で立ち絵の枠は無くなり、ソロライブの板の中の全身絵に替わった。
    //   古い枠への 400px の決まりは役目を終えたが、消さずに「全身絵が #10280 の今の大きさより小さくならない」形で測り続ける(今の実測を下限にする)
    //   新しい見た目(印 homeRefresh・全画面の一新 F組)は、舞台の絵の前に助手とマスモンが並んで立つ形。ここも、その形の実測(216px)を下限にする
    const FRESH = await A.evaluate(() => typeof homeRefreshOn === 'function' && homeRefreshOn());
    const ART_MIN = FRESH ? 216 : 352; // 352 は 2026-12-21 の main(#10280 の後)で縦390×844を測った値
    check(`縦画面(390×844)で、ソロライブの板の中の全身絵が ${ART_MIN}px 以上ある(台帳 r1211-008 を #10280 の形へ)`, artH >= ART_MIN, `${artH}px / 画面844px`);
    // 字が大きく出る端末でも、「立ち絵 ON」「コメント ON」は言葉の途中で折れず、2つが同じ大きさ(2026-12-27。幅が50pxに決まっていて「コメン／ト ON」と折れていた)
    const toggleBad = [], toggleSeen = [];
    for (const zoom of [100, 120, 130]) {
      for (const [w, h] of [[320, 568], [390, 844], [700, 820], [844, 390]]) {
        await A.setViewportSize({ width: w, height: h });
        await A.evaluate((v) => { const e = document.getElementById('zoom-test') || document.head.appendChild(Object.assign(document.createElement('style'), { id: 'zoom-test' })); e.textContent = v === 100 ? '' : `html,body{-webkit-text-size-adjust:${v}%!important}`; }, zoom);
        await A.waitForTimeout(300);
        const got = await A.evaluate(() => ['art', 'comment'].map((k) => {
          const b = document.querySelector(`[data-rhythm-mode-toggle-${k}]`), r = b.getBoundingClientRect(), walk = document.createTreeWalker(b, NodeFilter.SHOW_TEXT), words = [];
          while (walk.nextNode()) for (const m of walk.currentNode.textContent.matchAll(/\S+/g)) { const g = document.createRange(); g.setStart(walk.currentNode, m.index); g.setEnd(walk.currentNode, m.index + m[0].length); words.push({ tops: new Set([...g.getClientRects()].map((x) => Math.round(x.top))).size, box: g.getBoundingClientRect() }); }
          return { w: Math.round(r.width), h: Math.round(r.height), broken: words.some((x) => x.tops > 1), out: words.some((x) => x.box.left < r.left + 2 || x.box.right > r.right - 2) };
        }));
        toggleSeen.push(`${zoom}%/${w}:${got.map((g) => `${g.w}×${g.h}`).join('・')}`);
        if (got.some((g) => g.broken || g.out) || Math.abs(got[0].w - got[1].w) > 1 || Math.abs(got[0].h - got[1].h) > 1) toggleBad.push(`${zoom}% ${w}x${h} ${JSON.stringify(got)}`);
      }
    }
    await A.evaluate(() => document.getElementById('zoom-test')?.remove());
    await A.setViewportSize({ width: 390, height: 844 });
    check('字が大きく出る端末でも、「立ち絵 ON」「コメント ON」が途中で折れず、2つが同じ大きさ', toggleBad.length === 0, toggleBad.join(' / ') || toggleSeen.join(' '));
    // 助手のオン・オフ(立ち絵とコメントを別々に。両方オフで枠ごと消える。2026-10-04・ユーザー指示)
    await A.waitForTimeout(100);
    const has = (sel) => A.evaluate((q) => !!document.querySelector(q), sel);
    await A.locator('[data-rhythm-mode-toggle-comment]').click();
    check('コメントをオフにすると、絵だけが残る', (await has('[data-mode-v2-hero-stand]')) && !(await has('[data-rhythm-mode-assistant-line]')));
    await A.locator('[data-rhythm-mode-toggle-comment]').click();
    await A.locator('[data-rhythm-mode-toggle-art]').click();
    check('立ち絵をオフにすると、コメントだけが残る', !(await has('[data-mode-v2-hero-stand]')) && (await has('[data-rhythm-mode-assistant-line]')));
    await A.locator('[data-rhythm-mode-toggle-comment]').click();
    // #10280 から助手の枠は無く、板の中の全身絵と一言が消えて、切り替えの札だけが残る
    check('両方オフにすると、絵も一言も消える(切り替えの札は残る)', !(await has('[data-mode-v2-hero-stand]')) && !(await has('[data-rhythm-mode-assistant-line]')) && (await has('[data-rhythm-mode-assistant-toggles]')));
    const offOut = await overflowing(A, '[data-rhythm-mode-select]');
    check('両方オフでも、ボタンが画面の外へはみ出さない', offOut.length === 0, offOut.join(' / '));
    // 立ち絵オフは上に詰めない(縦の真ん中にそろえる。2026-10-04・ユーザー指摘「立絵オフは上詰めでよくない」)
    const gaps = await A.evaluate(() => {
      // #10280 からは切り替えの札がソロライブの板の中にあるので、並びの先頭(ボタンの並び data-mode-v2-grid)から測る
      const first = document.querySelector('[data-mode-v2-grid]');
      const last = document.querySelector('[data-rhythm-mode-options]');
      const head = document.querySelector('[data-rhythm-mode-select] header');
      if (!first || !last || !head) return null;
      const top = first.getBoundingClientRect().top - head.getBoundingClientRect().bottom;
      // 新しい見た目では、画面のいちばん下に下のメニュー(data-home-refresh-nav)がある。その上の端までを空きとして数える
      const nav = [...document.querySelectorAll('[data-home-refresh-nav]')].find((e) => e.getClientRects().length > 0);
      const bottom = (nav ? nav.getBoundingClientRect().top : window.innerHeight) - last.getBoundingClientRect().bottom;
      return { top: Math.round(top), bottom: Math.round(bottom), hub: !!document.querySelector('[data-rhythm-mode-hub]') };
    });
    // #10280 は1画面いっぱいに並べる作りなので、上下のあきの差(60px以内)と、下に大きな空きを残さないこと(60px以内)で見る
    check('立ち絵もコメントもオフのとき、ボタンが縦の真ん中にそろう(上に詰めない)', !!gaps && (gaps.hub && gaps.bottom < 0 ? gaps.top <= 60 : Math.abs(gaps.top - gaps.bottom) <= 60) && gaps.bottom <= 60, gaps ? `上${gaps.top}px / 下${gaps.bottom}px` : '測れない');
    await A.locator('[data-rhythm-mode-toggle-art]').click();
    await A.locator('[data-rhythm-mode-toggle-comment]').click();
    check('もう一度オンにすると、絵もコメントも戻る', (await has('[data-mode-v2-hero-stand]')) && (await has('[data-rhythm-mode-assistant-line]')));
    // ももすけの絵は、耳まで枠に入れて出す(2026-11-11 助手の立ち絵の見直し)。
    //   前は、端に別の絵のかけらが入っていた古い絵に合わせて 150% に広げ、表情ごとに横へずらしていた。絵を差し替えたあともその寄せ方が残り、
    //   耳が上で切れ、横の画面では顔だけの大写しになっていた。いまの絵(体は真ん中・かけら無し)は、枠の幅いっぱいまで・絵の上端を枠の中に置く
    const art = await A.evaluate(() => {
      // #10280 からは、ソロライブの板(data-mode-v2-solo-stage)が絵の枠。見えている画素の上端(耳の先)が板の上で切れないことを見る
      const img = document.querySelector('[data-rhythm-mode-assistant-art]'); const box = document.querySelector('[data-mode-v2-solo-stage]');
      if (!img || !box) return null; const r = img.getBoundingClientRect(), b = box.getBoundingClientRect();
      // 顔に合わせて置く今の作り(data-rhythm-mode-assistant-art-face・rhythmModeStandFacePlace)は、絵の箱が枠より広く、上下左右は透明。
      // 箱の位置ではなく、絵の見えている画素の上端(耳の先)を測る
      let inkTop = null;
      try {
        const H = img.naturalHeight, W = img.naturalWidth, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
        const g = cv.getContext('2d'); g.drawImage(img, 0, 0); const d = g.getImageData(0, 0, W, H).data;
        for (let y = 0; y < H && inkTop == null; y++) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 24) { inkTop = Math.round(r.top + y * (r.height / H) - b.top); break; }
      } catch (e) {}
      return { face: img.hasAttribute('data-rhythm-mode-assistant-art-face') || img.hasAttribute('data-mode-v2-hero-stand'), src: img.getAttribute('src') || '', style: img.getAttribute('style') || '', top: Math.round(r.top - b.top), inkTop, w: Math.round(r.width), boxW: Math.round(b.width) };
    });
    // 顔に合わせて置く作りでは、見えている画素の上端(耳の先)が枠の上で切れないこと(前の作りと同じく8pxまでの差は許す)。前の作り(枠の幅いっぱい)では今までどおり箱で見る
    // 新しい見た目では、絵を縮めた写し(blob:)で出すので、だれの絵かは枠の名札で見る
    const whose = !!art && (/momosuke_/.test(art.src) || (/^blob:/.test(art.src) && await A.evaluate(() => /ももすけ/.test(document.querySelector('[data-mode-v2-solo-stage]')?.innerText || ''))));
    check('モード選び: ももすけの立ち絵は、耳まで枠に入る(広げすぎない・上で切れない)', whose
      && (art.face ? (art.inkTop != null && art.inkTop >= -8) : (art.top >= -8 && art.w <= art.boxW + 2 && /(?:^|[ ;])--mhms-w: 100%/.test(art.style))),
      art ? `${art.src.split('/').pop()} ${art.face ? `顔に合わせた置き方・見えている上端 ${art.inkTop}px` : art.style.slice(0, 60)}` : '絵が無い');

    // ===== ①-2 選曲の画面の「マスモンを呼ぶ」(マスモンを持っている部屋主で) =====
    //   モードえらびの検査には影響させないよう、マスモンを持たせた別のページ(う・え)で、もう1つ部屋をつくる
    {
      const C = await open('う', true);
      const D = await open('え');
      await C.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
      await D.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
      await C.locator('[data-rhythm-mode-private-open]').click();
      await C.locator('[data-rhythm-multi-create]').click();
      await C.waitForSelector('[data-rhythm-multi-room-code]', { timeout: 15000 });
      const code2 = (await C.locator('[data-rhythm-multi-room-code]').innerText()).trim();
      await D.locator('[data-rhythm-mode-private-open]').click();
      await D.locator('[data-rhythm-multi-code-input]').fill(code2);
      await D.locator('[data-rhythm-multi-join]').click();
      await C.waitForFunction(() => typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.view() && RHYTHM_MULTI.view().members.length === 2, null, { timeout: 20000 });
      // 選曲の段で測る物が多いので、混んだ機械でも時間切れで次へ進まないよう、いちばん長い制限時間にしておく(はじめは30秒)
      await C.evaluate(() => RHYTHM_MULTI.setSelectSeconds(90));
      await C.locator('[data-rhythm-multi-confirm]').click();
      await C.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'select', null, { timeout: 15000 });
    // 選曲の画面の「マスモンを呼ぶ」(2026-10-08・ユーザー報告「横向きだと縦にも横にもスペースを取りすぎ・縦画面だと曲選択すら見えない」)。
    //   ヘッダーの小さな札だけにして、大きな緑の帯は置かない(ヘッダーの高さ・曲の一覧の高さを食わない)
    for (const [w, h, rotated, label] of [[390, 844, false, '縦画面'], [375, 667, false, '小さい縦画面'], [320, 568, false, '幅320'], [390, 844, true, '回転(横)'], [844, 390, false, '横画面']]) {
      await C.setViewportSize({ width: w, height: h });
      await C.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
      await C.waitForTimeout(rotated ? 1000 : 600);
      if (process.env.MH_SHOT_DIR) await C.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `select-${label}.png`) });
      const m = await C.evaluate(() => {
        const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
        const head = document.querySelector('[data-rhythm-multi] header');
        const buddy = [...document.querySelectorAll('[data-rhythm-buddy-open]')];
        const list = document.querySelector('[data-rhythm-song-list]');
        // 残り時間(⏱ data-rhythm-multi-timer)が動いている間も、部屋主には切り替えの札を出す(2026-12-20 社長「待ち時間を設定できなくなった」)
        const time = [...document.querySelectorAll('[data-rhythm-multi-select-time],[data-rhythm-multi-select-time-narrow]')].filter(vis);
        const timer = document.querySelector('[data-rhythm-multi-timer]');
        const rect = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom }; };
        const hit = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;
        const timeBad = time.filter((el) => (el.scrollWidth > el.clientWidth + 1) || (timer && vis(timer) && hit(rect(el), rect(timer)))).length;
        const hb = head ? [...head.querySelectorAll('button')].filter(vis).map(rect) : [];
        const box = head ? rect(head) : null;
        return {
          buddyCount: buddy.filter(vis).length, buddyInHeader: buddy.filter(vis).every((b) => !!head && head.contains(b)), narrowRow: !!document.querySelector('[data-rhythm-buddy-narrow],[data-rhythm-multi-select-tools]'),
          headerOver: box ? hb.filter((r) => r.r > box.r + 1 || r.l < box.l - 1 || r.b > box.b + 1 || r.t < box.t - 1).length : -1, headerDbg: box ? JSON.stringify([box, ...hb.map((r) => [Math.round(r.l), Math.round(r.r), Math.round(r.t), Math.round(r.b)])]) : '',
          listH: list ? Math.round(list.getBoundingClientRect().height) : -1, timeShown: time.length, timeBad, timerShown: !!timer && vis(timer),
        };
      });
      check(`選曲(${label}): 「マスモンを呼ぶ」はヘッダーの小さな札ひとつだけ(大きな帯・専用の行は無い)`, m.buddyCount === 1 && m.buddyInHeader && !m.narrowRow, JSON.stringify(m));
      check(`選曲(${label}): ヘッダーの札が切れたり、はみ出したりしない`, m.headerOver === 0, m.headerOver === 0 ? '' : m.headerDbg);
      // 低い縦画面では注意書き(右に制限時間の札がある)がはじめ畳まれている。💬▲で開けば見える
      let timeShown = m.timeShown;
      if (timeShown === 0 && !rotated && w < 481) {
        await C.evaluate(() => document.querySelector('[data-rhythm-song-notice-toggle]')?.click());
        await C.waitForTimeout(300);
        timeShown = await C.evaluate(() => [...document.querySelectorAll('[data-rhythm-multi-select-time-narrow]')].filter((el) => el.getClientRects().length > 0).length);
      }
      check(`選曲(${label}): 部屋主の「選曲の制限時間」の札が、どこかに見える(畳まれた注意書きは💬▲で開ける)`, timeShown >= 1, JSON.stringify(m));
      check(`選曲(${label}): 制限時間の札が切れず、残りの秒(⏱)と重ならない`, m.timeBad === 0, JSON.stringify(m));
      if (!rotated && h >= 667 && w < 481) check(`選曲(${label}): 曲の一覧が見える高さ(80px以上)`, m.listH >= 80, `${m.listH}px`);
    }
    // 席の札の曲名(2026-12-24): 字の数だけで「…」にするかを決めていて、長い曲名が切られず、隣の席へ 20〜90px 重なっていた。
    //   いちばん長い曲名の曲を選んだ形で見る(選ぶのは1人だけ。2人とも選ぶと次の画面へ進む)
    const longest = await C.evaluate(() => { const x = rhythmDemoSongs(RHYTHM_SONGS).map((song) => [song.songId, rhythmSongFullName(song)]).sort((a, b) => b[1].length - a[1].length)[0]; RHYTHM_MULTI.pick(x[0]); return x[1]; });
    await C.waitForFunction((name) => [...document.querySelectorAll('[data-rhythm-multi-member-sub]')].some((el) => el.textContent === name), longest, { timeout: 8000 }).catch(() => {});
    for (const [w, h, rotated, label] of [[390, 844, false, '縦画面'], [320, 568, false, '幅320'], [390, 844, true, '回転(横)'], [844, 390, false, '横画面']]) {
      await C.setViewportSize({ width: w, height: h });
      await C.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
      await C.waitForTimeout(rotated ? 900 : 500);
      if (process.env.MH_SHOT_DIR) await C.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `pick-${label}.png`) });
      const subs = (await C.evaluate(SEAT_SUBS)).filter((x) => x.text === longest);
      check(`選曲(${label}): いちばん長い曲名が、自分の席の札からはみ出さない(隣の席に重ならない)`, subs.length === 1 && subs[0].over <= 1, JSON.stringify(subs));
    }
    await C.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
    await C.setViewportSize({ width: 844, height: 390 });
      // チャット欄(2026-10-08・ユーザー報告「定型文でチャットログが見づらい・定型文のゾーンが動かせず、下の自由入力が出せない」)。
      //   マスモンを呼んだ状態(「マスモンに聞く」の札も並ぶ)で、入力欄が画面に収まり、発言の一覧が読める高さを保つ
      await C.evaluate(() => RHYTHM_MULTI.summon({ masuId: 'm1', name: 'もちまる', level: 5, baseId: 'Mocchi', colors: [] }));
      await C.waitForFunction(() => RHYTHM_MULTI.view() && (RHYTHM_MULTI.view().myCpus || []).length === 1, null, { timeout: 8000 }).catch(() => {});
      for (const text of ['よろしく!', 'もちまる、調子どう?', 'ナイス!']) { await C.evaluate((t) => RHYTHM_MULTI.sendChat(t), text); await C.waitForTimeout(1300); }
      // 席の吹き出しは席のカードの中に収める(2026-11-07 社長のスクショ: 助手を呼ぶと吹き出しが増え、横・🔄横で席の下の曲の一覧に重なっていた・マモリ)。
      //   長い発言で、縦・横・🔄横のどれでも、吹き出しが自分の席のカードからはみ出さないことを見る
      //   2026-12-26 から、選曲の画面の発言は札の外の1か所(題字の場所)に順番に出る。長い発言の番が来るのを待ち、
      //   題字の場所に最後まで出て、参加者の札・曲の一覧・上のボタンに重ならないことを見る
      const LONG_SAY = '今日はいっぱい遊ぼうね!いちばん長い吹き出しでもはみ出さないか見ています';
      const sayLong = async () => {
        await C.evaluate((t) => RHYTHM_MULTI.sendChat(t), LONG_SAY);
        await C.waitForFunction((t) => (document.querySelector('[data-rhythm-multi-say-text]')?.textContent || '') === t, LONG_SAY, { timeout: 16000 }).catch(() => {});
      };
      for (const [w, h, rotated, label] of [[390, 844, false, '縦画面'], [844, 390, false, '横画面'], [390, 844, true, '回転(横)']]) {
        await C.setViewportSize({ width: w, height: h });
        await C.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
        await C.waitForTimeout(rotated ? 900 : 500);
        await sayLong();
        const bub = await C.evaluate(() => {
          if (document.querySelector('[data-rhythm-multi-member] [data-rhythm-multi-chat-bubble]')) return '札の上に吹き出しが出ている(名前と曲名が隠れる)';
          const el = document.querySelector('[data-rhythm-multi-say-box]');
          if (!el || !(el.getBoundingClientRect().width > 0)) return '(吹き出しが無い)';
          const t = el.querySelector('[data-rhythm-multi-say-text]'); const b = el.getBoundingClientRect(); const out = [];
          if (!/見ています$/.test(t.textContent)) out.push(`長い発言が出ていない(${t.textContent.slice(0, 10)})`);
          if (t.scrollHeight > t.clientHeight + 1) out.push(`最後まで見えない(${t.scrollHeight}/${t.clientHeight})`);
          document.querySelectorAll('[data-rhythm-multi] > header button, [data-rhythm-multi-member], [data-rhythm-song-list]').forEach((e) => {
            const c = e.getBoundingClientRect();
            if (Math.min(b.right, c.right) - Math.max(b.left, c.left) > 1 && Math.min(b.bottom, c.bottom) - Math.max(b.top, c.top) > 1) out.push(`「${(e.innerText || '').trim().slice(0, 8)}」に重なる`);
          });
          return out.join(' / ');
        });
        check(`選曲の吹き出し(${label}): 長い発言でも最後まで読めて、部屋の札・曲の一覧・上のボタンに重ならない`, bub === '', bub);
      }
      await C.setViewportSize({ width: 390, height: 844 });
      await C.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
      await C.waitForTimeout(500);
      for (const [w, h, rotated, label] of [[390, 844, false, '縦画面'], [375, 667, false, '小さい縦画面'], [390, 844, true, '回転(横)'], [844, 390, false, '横画面'], [667, 375, false, '小さい横画面']]) {
        await C.setViewportSize({ width: w, height: h });
        await C.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
        await C.waitForTimeout(rotated ? 1000 : 600);
        if (!(await C.evaluate(() => !!document.querySelector('[data-rhythm-multi-chat]')))) await C.evaluate(() => document.querySelector('[data-rhythm-multi-chat-open]')?.click());
        await C.waitForSelector('[data-rhythm-multi-chat-input]', { timeout: 5000 });
        await C.waitForTimeout(300);
        if (process.env.MH_SHOT_DIR) await C.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `chat-${label}.png`) });
        const c = await C.evaluate(() => {
          const r = (el) => el.getBoundingClientRect();
          const input = document.querySelector('[data-rhythm-multi-chat-input]');
          const list = document.querySelector('[data-rhythm-multi-chat-list]');
          const quick = document.querySelector('[data-rhythm-multi-chat-quick]');
          const ib = r(input);
          return { inView: ib.width > 0 && ib.left >= -1 && ib.right <= window.innerWidth + 1 && ib.top >= -1 && ib.bottom <= window.innerHeight + 1, listH: list ? list.offsetHeight : -1, quickH: quick ? quick.offsetHeight : -1, ask: !!document.querySelector('[data-rhythm-buddy-ask]') };
        });
        const need = w > h || rotated ? 150 : 130;
        check(`チャット欄(${label}): 自由入力の欄が画面に収まる`, c.inView, JSON.stringify(c));
        // 「◯◯に聞く」の札は、はじめは畳んである(2026-11-07 社長「閉じたりできるようにしたい」)
        if (label === '縦画面') {
          const ask0 = await C.evaluate(() => document.querySelector('[data-rhythm-buddy-ask]')?.getAttribute('data-rhythm-buddy-ask') || '');
          await C.evaluate(() => document.querySelector('[data-rhythm-buddy-ask-toggle]')?.click());
          await C.waitForTimeout(200);
          const ask1 = await C.evaluate(() => ({ st: document.querySelector('[data-rhythm-buddy-ask]')?.getAttribute('data-rhythm-buddy-ask') || '', chips: document.querySelectorAll('[data-rhythm-buddy-ask-chip]').length }));
          await C.evaluate(() => document.querySelector('[data-rhythm-buddy-ask-toggle]')?.click());
          await C.waitForTimeout(200);
          check('チャット欄: 「◯◯に聞く」の札ははじめ畳まれていて、押すと開き、もう一度押すと畳む', ask0 === 'closed' && ask1.st === 'open' && ask1.chips >= 3
            && (await C.evaluate(() => document.querySelector('[data-rhythm-buddy-ask]')?.getAttribute('data-rhythm-buddy-ask'))) === 'closed', `${ask0} → ${JSON.stringify(ask1)}`);
        }
        check(`チャット欄(${label}): 発言の一覧が読める高さ(${need}px以上)`, c.listH >= need, `${c.listH}px`);
        check(`チャット欄(${label}): 定型文と「マスモンに聞く」の札が、高さを取りすぎない(${w > h || rotated ? '1行で横にすべらせる' : '中だけ上下にすべらせる'})`, c.quickH <= (w > h || rotated ? 50 : 140), `${c.quickH}px`);
        await C.evaluate(() => document.querySelector('[data-rhythm-multi-chat-close]')?.click());
        await C.waitForTimeout(300);
      }
      await C.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
      // ⚙ オプション(2026-11-07 社長「マルチでもオプションボタンつけて」)。部屋の上に重ねて開き、部屋は抜けない。戻ると部屋へ
      for (const [w, h, rotated, label] of [[390, 844, false, '縦画面'], [844, 390, false, '横画面'], [390, 844, true, '回転(横)']]) {
        await C.setViewportSize({ width: w, height: h });
        await C.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
        await C.waitForTimeout(rotated ? 1000 : 600);
        const hasBtn = await C.evaluate(() => { const b = document.querySelector('[data-rhythm-multi-options-open]'); if (!b) return 'ボタンが無い'; const r = b.getBoundingClientRect(); return r.width > 30 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.top >= -1 ? '' : 'ボタンが画面の外'; });
        check(`オプション(${label}): 部屋の上の帯に ⚙ がある`, hasBtn === '', hasBtn);
        await C.evaluate(() => document.querySelector('[data-rhythm-multi-options-open]')?.click());
        await C.waitForTimeout(700);
        const opened = await C.evaluate(() => ({ layer: !!document.querySelector('[data-rhythm-multi-options-layer] [data-rhythm-options]'), room: typeof RHYTHM_MULTI !== 'undefined' && !!RHYTHM_MULTI.view(), calib: !!document.querySelector('[data-rhythm-multi-options-layer] [data-rhythm-line-adjust-open],[data-rhythm-multi-options-layer] [data-rhythm-calibrator-open]') }));
        check(`オプション(${label}): ソロと同じオプションが部屋の上に開き、部屋は抜けない(演奏を始める項目は出さない)`, opened.layer && opened.room && !opened.calib, JSON.stringify(opened));
        // 横は3列(4列に割れると、1列が細くなって字が切れる・折れる。2026-12-23)
        if (w > h || rotated) {
          // 新しい設定の画面(data-rbto)は列に並べず、見本の横に8つの石を出す。横の並べ方で開き、石が全部画面の中にあることを見る
          const rbto = await C.evaluate(() => { const m = document.querySelector('[data-rhythm-multi-options-layer] [data-rbto]'); if (!m) return null; const stones = [...m.querySelectorAll('[data-rbto-stone]')].map((b) => b.getBoundingClientRect()); return { wide: m.hasAttribute('data-wide'), stones: stones.length, out: stones.filter((r) => r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1).length }; });
          if (rbto) check(`オプション(${label}): 新しい設定の画面が横の並べ方で開き、8つの石が全部見える`, rbto.wide && rbto.stones === 8 && rbto.out === 0, JSON.stringify(rbto));
          const cols = rbto ? [] : await C.evaluate(() => [...document.querySelectorAll('[data-rhythm-multi-options-layer] .grid')].filter((g) => g.querySelector(':scope > [data-rhythm-option-field]')).map((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length));
          if (!rbto) check(`オプション(${label}): 中身が3列に並ぶ`, cols.length > 0 && cols.every((n) => n === 3), JSON.stringify(cols));
        }
        // オプションは中を上下にすべらせる作りなので、左右のはみ出しと、文字の切れだけを見る
        // オプションは中を上下にすべらせる作りなので、見た目の左右のはみ出しと、文字の切れだけを見る。
        // ★回したときは見た目の上下が端末の左右になる。すべらせた先の中身を「左右へはみ出し」と数えないよう、端末の上下で測る
        const out = await C.evaluate((rot) => [...document.querySelectorAll('[data-rhythm-multi-options-layer] button')].filter((el) => {
          const r = el.getBoundingClientRect();
          const side = rot ? (r.bottom > innerHeight + 1 || r.top < -1) : (r.right > innerWidth + 1 || r.left < -1);
          return r.width > 0 && (side || el.scrollWidth > el.clientWidth + 1);
        }).map((el) => `${(el.innerText || el.getAttribute('aria-label') || '').trim().slice(0, 12)}(${el.scrollWidth}/${el.clientWidth})`), !!rotated);
        check(`オプション(${label}): ボタンが左右へはみ出さず、字が切れない`, out.length === 0, out.slice(0, 8).join(' / '));
        await C.evaluate(() => document.querySelector('[data-rhythm-multi-options-layer] button[aria-label="戻る"]')?.click());
        await C.waitForTimeout(500);
        check(`オプション(${label}): 戻ると部屋の画面へ戻る`, await C.evaluate(() => !document.querySelector('[data-rhythm-multi-options-layer]') && !!document.querySelector('[data-rhythm-multi]')));
      }
      await C.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
      await C.close();
      await D.close();
    }

    // ===== ② 2人でライブを終えて、結果画面へ =====
    await A.setViewportSize({ width: 844, height: 390 });
    const B = await open('い');
    await A.locator('[data-rhythm-mode-private-open]').click();
    await A.locator('[data-rhythm-multi-create]').click();
    await A.waitForSelector('[data-rhythm-multi-room-code]', { timeout: 15000 });
    const code = (await A.locator('[data-rhythm-multi-room-code]').innerText()).trim();
    await B.locator('[data-rhythm-mode-private-open]').click();
    await B.locator('[data-rhythm-multi-code-input]').fill(code);
    await B.locator('[data-rhythm-multi-join]').click();
    await A.waitForFunction(() => typeof RHYTHM_MULTI !== "undefined" && RHYTHM_MULTI.view() && RHYTHM_MULTI.view().members.length === 2, null, { timeout: 20000 });
    check('偽の通信で、2人が同じ部屋に入れる', true, code);
    // 待合いの部屋(2026-11-07 検査部ミハリ B1〜B3): 出る2つがなでずに見える・札の「Lv.」が切れない・見出しが「・」で行を終えない
    for (const [w, h, rotated, label] of [[390, 844, false, '縦画面'], [844, 390, false, '横画面'], [667, 375, false, '小さい横画面'], [390, 844, true, '回転(横)']]) {
      await A.setViewportSize({ width: w, height: h });
      await A.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
      await A.waitForTimeout(rotated ? 1000 : 600);
      const r = await A.evaluate((rot) => {
        const inView = (el) => { if (!el) return false; const b = el.getBoundingClientRect(); return b.width > 0 && b.left >= -1 && b.top >= -1 && b.right <= innerWidth + 1 && b.bottom <= innerHeight + 1; };
        const leave = document.querySelector('[data-rhythm-multi-leave]');
        const cut = [...document.querySelectorAll('[data-rhythm-multi-member]')].filter((li) => {
          const box = li.getBoundingClientRect();
          const sub = [...li.querySelectorAll('small')].find((x) => /^Lv\./.test((x.innerText || '').trim()));
          if (!sub) return false;
          const b = sub.getBoundingClientRect();
          return rot ? (b.left < box.left - 1 || b.right > box.right + 1) : (b.bottom > box.bottom + 1 || b.top < box.top - 1);
        }).length;
        const head = document.querySelector('[data-rhythm-multi] header small');
        let dotEnd = false;
        if (head) { const range = document.createRange(); range.selectNodeContents(head); const rects = [...range.getClientRects()]; const lines = new Set(rects.map((x) => Math.round(rot ? x.left : x.top))).size; dotEnd = lines > 1 && /・\s*$/.test((head.innerText || '').split('\n')[0]); }
        return { leave: inView(leave), cut, dotEnd, leaveBox: leave ? [Math.round(leave.getBoundingClientRect().top), Math.round(leave.getBoundingClientRect().bottom), innerHeight] : null };
      }, !!rotated);
      if (process.env.MH_SHOT_DIR) await A.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `wait-${label}.png`) });
      check(`待合いの部屋(${label}): 「ルームを出る」がなでずに見える`, r.leave, JSON.stringify(r));
      check(`待合いの部屋(${label}): メンバーの札の「Lv.」が切れない`, r.cut === 0, `${r.cut}枚`);
      check(`待合いの部屋(${label}): 見出しが「・」で行を終えない`, !r.dotEnd);
    }
    await A.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
    await A.setViewportSize({ width: 844, height: 390 });
    await A.locator('[data-rhythm-multi-confirm]').click();
    const step = (p) => p.evaluate(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') || '');
    await A.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'select', null, { timeout: 15000 });
    // 部屋の中のヘッダーに全国ランキングのボタンがある(2026-10-04・ユーザー指示「マルチ中にもランキングボタンいれて」)
    check('選曲の画面に、全国ランキングのボタンがある', await A.evaluate(() => !!document.querySelector('[data-rhythm-multi-ranking]')));
    await A.locator('[data-rhythm-demo-start]').click();
    await B.waitForSelector('[data-rhythm-multi-omakase]', { timeout: 15000 });
    await B.locator('[data-rhythm-multi-omakase]').click();
    await A.waitForSelector('[data-rhythm-multi-ready]', { timeout: 20000 });
    await B.waitForSelector('[data-rhythm-multi-ready]', { timeout: 20000 });
    check('難易度えらびの画面に、全国ランキングのボタンがある', await A.evaluate(() => !!document.querySelector('[data-rhythm-multi-ranking]')));
    // 席の札の難易度の名前: いちばん長い SINGULARITY も、「…」で切らず、札からはみ出さない(2026-12-24)
    {
      const before = []; for (const p of [A, B]) before.push(await p.evaluate(() => { const v = RHYTHM_MULTI.view(), me = v.members.find((x) => x.id === v.selfId); const d = me && me.diff; RHYTHM_MULTI.setDiff('SINGULARITY'); return d || ''; }));
      await A.waitForFunction(() => [...document.querySelectorAll('[data-rhythm-multi-member-sub]')].filter((el) => el.textContent === 'SINGULARITY').length === 2, null, { timeout: 8000 }).catch(() => {});
      for (const [w, h, rotated, label] of [[390, 844, false, '縦画面'], [320, 568, false, '幅320'], [390, 844, true, '回転(横)'], [844, 390, false, '横画面']]) {
        await A.setViewportSize({ width: w, height: h });
        await A.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
        await A.waitForTimeout(rotated ? 900 : 500);
        if (process.env.MH_SHOT_DIR) await A.screenshot({ path: path.join(process.env.MH_SHOT_DIR, `ready-${label}.png`) });
        const subs = (await A.evaluate(SEAT_SUBS)).filter((x) => x.text === 'SINGULARITY');
        check(`難易度選び(${label}): いちばん長い難易度の名前が、席の札で切れず、はみ出さない`, subs.length === 2 && subs.every((x) => x.over <= 1 && !x.cut), JSON.stringify(subs));
      }
      await A.evaluate(() => RHYTHM_VIEW_ROTATION.set(0)); await A.setViewportSize({ width: 844, height: 390 }); await A.waitForTimeout(400);
      for (const [i, p] of [A, B].entries()) if (before[i]) await p.evaluate((d) => RHYTHM_MULTI.setDiff(d), before[i]);
    }
    await A.locator('[data-rhythm-multi-ready]').click();
    await B.locator('[data-rhythm-multi-ready]').click();
    await A.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
    await B.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
    const round = await A.evaluate(() => RHYTHM_MULTI.view().room.round);
    await A.evaluate((id) => RHYTHM_MULTI.reportResult(id, { score: 912345, cleared: true, fullCombo: true, maxCombo: 231, judgments: { MARVELOUS: 180, EXCELLENT: 40, GREAT: 11, GOOD: 0, BAD: 0, MISS: 0 }, fast: 12, slow: 7 }, false, { diffId: 'MASTER' }), round);
    await B.evaluate((id) => RHYTHM_MULTI.reportResult(id, { score: 640000, cleared: true, maxCombo: 120, judgments: { MARVELOUS: 90, EXCELLENT: 80, GREAT: 30, GOOD: 10, BAD: 5, MISS: 16 }, fast: 30, slow: 25 }, false, { diffId: 'EXPERT' }), round);
    // 演奏の画面からポーズ→「やめる」で抜ける。演奏の始まりの演出中は効かないことがあるので、抜けるまで数回くり返す
    for (const p of [A, B]) {
      for (let i = 0; i < 6; i += 1) {
        if (!(await p.evaluate(() => !!document.querySelector('[data-rhythm-play-area]')))) break;
        await p.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click());
        await p.waitForTimeout(700);
        await p.locator('[data-rhythm-pause-exit]').click({ force: true, timeout: 3000 }).catch(() => {});
        await p.waitForTimeout(1200);
      }
    }
    await A.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'result', null, { timeout: 30000 })
      .catch(async () => { throw new Error(`結果画面へ進まない(あ=${await step(A) || 'なし'} / い=${await step(B) || 'なし'} / あの段=${await A.evaluate(() => (typeof RHYTHM_MULTI !== 'undefined' && RHYTHM_MULTI.view() ? RHYTHM_MULTI.view().room.phase : '-'))})`); });
    check('ライブのあと結果画面が出る', (await step(A)) === 'result', await step(A));

    // ===== ③ 結果画面: カードの中身が切れない・MVPの札が前に出る・定型文は横画面で1列 =====
    // ★「回転」は、端末は縦(390×844)のまま、アプリが画面を90度回して横長に描いている状態(RHYTHM_VIEW_ROTATION)。
    //   端末の向きは縦のままなので、`portrait:` や `max-height` の指定は縦画面のほうが効いてしまう。
    //   実機(iPhone)の「横」ボタンがこの状態で、結果画面のカードが切れたのは、ここだった(2026-10-04・ユーザー報告「画面切れしてる」)
    for (const [w, h, rotated] of [[750, 370], [844, 390], [667, 375], [390, 844], [390, 716, true], [390, 844, true], [375, 667, true]]) {
      await A.setViewportSize({ width: w, height: h });
      await A.evaluate((on) => RHYTHM_VIEW_ROTATION.set(on ? 90 : 0), !!rotated);
      await A.waitForTimeout(rotated ? 1000 : 600);
      const label = rotated ? `回転(${w}×${h}を横に回す)` : `${w}×${h}`;
      const rows = await A.evaluate(() => [...document.querySelectorAll('[data-rhythm-multi-result-row]')].map((row) => {
        const box = row.getBoundingClientRect();
        // カードの中で見えているべきもの: アイコン・名前・スコア・難易度
        const parts = [...row.children].filter((el) => !el.hasAttribute('data-rhythm-multi-chat-bubble') && getComputedStyle(el).position !== 'absolute');
        // ★上下だけでなく左右も見る。回転中は、見た目の左右がカードの上下になる(以前は上下だけ見ていて、回転中の切れを見逃した)
        const cut = parts.filter((el) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.width > 0 && (r.top < box.top - 1 || r.bottom > box.bottom + 1 || r.left < box.left - 1 || r.right > box.right + 1 || Math.min(r.width, r.height) < 6); })
          .map((el) => (el.innerText || 'アイコン').trim().slice(0, 10));
        return { name: (row.innerText || '').split('\n')[0], cut };
      }));
      const cut = rows.filter((r) => r.cut.length);
      check(`結果画面 ${label}: カードのアイコン・名前・スコア・難易度が切れない`, rows.length === 2 && cut.length === 0,
        cut.map((r) => `${r.name}: ${r.cut.join('・')}`).join(' / ') || `${rows.length}枚`);
      const mvp = await A.evaluate(() => {
        const b = document.querySelector('[data-rhythm-multi-mvp]');
        if (!b) return 'MVPの札が無い';
        const r = b.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return top && (top === b || b.contains(top)) ? '' : `札の上に ${top ? top.tagName : '何もない'} が重なっている`;
      });
      check(`結果画面 ${label}: MVPの札がアイコンより前に見えている`, mvp === '', mvp);
      // 発言の吹き出しは、カードの外の上へ出す(2026-11-07 社長「結果画面で喋ったときも吹き出しだして」)。
      // 以前はカードの中の上の端に重ねていて、MVP の人が話すと「👑 MVP」の札を隠し、カードの枠で切れていた
      await B.evaluate(() => RHYTHM_MULTI.sendChat('ナイス!'));
      await A.evaluate(() => RHYTHM_MULTI.sendChat('ありがとう!'));
      await A.waitForTimeout(700);
      const bubble = await A.evaluate(() => {
        const bs = [...document.querySelectorAll('[data-rhythm-multi-result-bubble]')];
        if (bs.length < 2) return `吹き出しが ${bs.length} 個しか出ない`;
        const rows = [...document.querySelectorAll('[data-rhythm-multi-result-row]')].map((r) => r.getBoundingClientRect());
        const mvp = document.querySelector('[data-rhythm-multi-mvp]');
        const m = mvp ? mvp.getBoundingClientRect() : null;
        const rot = document.querySelector('[data-mh-view-rotation=true]');
        const bad = [];
        bs.forEach((b) => {
          const box = b.firstElementChild.getBoundingClientRect();
          const text = b.innerText.trim();
          // 回した画面では、端末から見た幅と高さが入れ替わる。見た目の幅・高さに直してから比べる
          const bw = rot ? box.height : box.width, bh = rot ? box.width : box.height;
          if (bw < 20 || bh < 12) bad.push(`${text}: 小さすぎる`);
          // カードの「上」= 回転していないときは上、回転中は見た目の上が画面の右
          const outside = rows.some((r) => (rot ? box.left >= r.right - 2 : box.bottom <= r.top + 2));
          if (!outside) bad.push(`${text}: カードの中に重なっている`);
          if (m && box.left < m.right && box.right > m.left && box.top < m.bottom && box.bottom > m.top) bad.push(`${text}: MVPの札に重なる`);
          if (box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1) bad.push(`${text}: 画面の外へはみ出す`);
        });
        return bad.join(' / ');
      });
      check(`結果画面 ${label}: 発言の吹き出しがカードの外の上に出て、MVPの札を隠さない`, bubble === '', bubble);
      const out = await overflowing(A, '[data-rhythm-multi]');
      check(`結果画面 ${label}: ボタンが画面の外へはみ出さない`, out.length === 0, out.join(' / '));
      // 結果画面から全国ランキングを開く: 対戦の画面の上へ重なり(画面は移らない)、戻ると閉じて結果画面へ戻る
      if (w === 750 || rotated) {
        const hasBtn = await A.evaluate(() => !!document.querySelector('[data-rhythm-multi-result-chat] [data-rhythm-multi-ranking]'));
        check(`結果画面 ${label}: 全国ランキングのボタンがある`, hasBtn);
        await A.locator('[data-rhythm-multi-result-chat] [data-rhythm-multi-ranking]').click().catch(() => {});
        await A.waitForTimeout(700);
        const layer = await A.evaluate(() => {
          const l = document.querySelector('[data-rhythm-multi-ranking-layer]');
          const main = document.querySelector('[data-rhythm-multi]');
          if (!l || !l.querySelector('[data-rhythm-ranking]')) return 'ランキングが出ない';
          const a = l.getBoundingClientRect(); const b = main.getBoundingClientRect();
          return a.width >= b.width - 2 && a.height >= b.height - 2 ? '' : `ランキングの重なりが部屋の画面より小さい(${Math.round(a.width)}×${Math.round(a.height)} / ${Math.round(b.width)}×${Math.round(b.height)})`;
        });
        check(`結果画面 ${label}: 全国ランキングが対戦の画面の上へ重なって出る`, layer === '', layer);
        const stillRoom = await A.evaluate(() => typeof RHYTHM_MULTI !== 'undefined' && !!RHYTHM_MULTI.view() && RHYTHM_MULTI.view().members.length === 2);
        check(`結果画面 ${label}: ランキングを開いても部屋にいる`, stillRoom);
        await A.evaluate(() => document.querySelector('[data-rhythm-multi-ranking-layer] button[aria-label="戻る"]')?.click());
        await A.waitForTimeout(500);
        check(`結果画面 ${label}: ランキングの戻るで閉じて、結果画面へ戻る`, await A.evaluate(() => !document.querySelector('[data-rhythm-multi-ranking-layer]') && !!document.querySelector('[data-rhythm-multi-result-row]')));
      }
      if (w > h || rotated) {
        // 回転中は、見た目の上下が画面の左右になる。段の数えかたは「見た目の横方向に直す前の、上下の位置」の種類数
        const stampRows = await A.evaluate((rot) => {
          const bar = document.querySelector('[data-rhythm-multi-result-chat] [data-rhythm-multi-stamps]');
          if (!bar) return -1;
          const key = rot ? 'left' : 'top';
          return new Set([...bar.querySelectorAll('[data-rhythm-multi-chat-stamp]')].map((b) => Math.round(b.getBoundingClientRect()[key]))).size;
        }, !!rotated);
        check(`結果画面 ${label}: 横長のときの定型文は1列(2段にならない)`, stampRows === 1, `${stampRows}段`);
      }
    }
    await A.evaluate(() => RHYTHM_VIEW_ROTATION.set(0));
    check('操作中にページのエラーが出ない', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('検査を最後まで実行できる', false, e && e.message ? e.message.split('\n')[0] : String(e));
  } finally {
    await browser.close();
    server.close();
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
