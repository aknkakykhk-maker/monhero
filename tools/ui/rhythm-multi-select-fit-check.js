#!/usr/bin/env node
// マルチの曲えらびの画面が、縦・ふつうの横・🔄横の全部で、吹き出しも「この曲で決定」も切れず重ならないかを、本物の画面で見張る(2026-11-14・社長の止め絵)。
//
//   node tools/ui/rhythm-multi-select-fit-check.js
//   ONLY=<名前> で1つの姿勢だけ。SHOT_DIR=<フォルダ> で撮った絵を残す
//
// 見ること(助手を呼んで、助手が話しているあいだの曲えらび):
//   ① 席の上の吹き出し(data-rhythm-multi-chat-bubble)の文字が、白い吹き出しの中に収まる(2行目が吹き出しの下へはみ出して切れない)
//   ② 「この曲で決定」の帯が、難易度の札(EASY〜HELL)に重ならない(縦・横・🔄横・小さい横)
//   ③ 「この曲で決定」が画面(部屋の枠)の中に見えている
//   ④ 一覧に欠けずに見える曲の数・ランキングとおまかせの大きさ・広い画面で枠が幅いっぱいか・参加者の名前の余白・ジャケットと円盤のすき間(2026-12-26)

const { passTitle } = require('../boot/pass-boot');
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let chromium; let sharp;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp')); } catch (e) { console.log('SKIP: playwright か sharp が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
let PORT = 0; // 空いている番号を使う(小分けを並べて回してもぶつからないように)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
// CI の台は姿勢を4つずつの小分けで回す(1本では混んだ台で506秒・2026-12-27)。手で打つときは全部
const PARTS = require('../ci/parts').pick(['a', 'b', 'c']);
const ALL_POSTURES = [
  ['tate-390', 390, 844, false, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['tate-320', 320, 568, false, { top: 20, bottom: 0, left: 0, right: 0 }],
  ['rot-320', 320, 568, true, { top: 20, bottom: 0, left: 0, right: 0 }],
  ['yoko-844', 844, 390, false, { top: 0, bottom: 21, left: 47, right: 47 }],
  ['yoko-667', 667, 375, false, { top: 0, bottom: 21, left: 47, right: 47 }],
  ['rot-390', 390, 844, true, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['rot-430', 430, 932, true, { top: 59, bottom: 34, left: 0, right: 0 }],
  ['rot-safari', 390, 664, true, { top: 0, bottom: 0, left: 0, right: 0 }],
  // 2026-12-26 社長「縦をこの横仕様にしてもっとみやすくしたい」: 折りたたみを開いた端末のような広い画面(縦・横)と、幅360のふつうの縦
  ['tate-360', 360, 740, false, { top: 0, bottom: 0, left: 0, right: 0 }],
  ['wide-860', 860, 1000, false, { top: 0, bottom: 0, left: 0, right: 0 }],
  ['wide-653', 653, 760, false, { top: 0, bottom: 0, left: 0, right: 0 }],
  ['wide-1000', 1000, 860, false, { top: 0, bottom: 0, left: 0, right: 0 }],
];
const POSTURES = ALL_POSTURES.filter((_, i) => PARTS.includes('abc'[i % 3]));
const MEASURE = () => {
  const R = (e) => e && e.getBoundingClientRect();
  const hit = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const bad = { bubble: [], overlap: [], inside: [], header: '' };
  // ① 吹き出し: 白い箱の中身(字)が箱の外へはみ出していない(scroll の大きさが箱の大きさを超えない)。回しているときは offset 系で比べる
  document.querySelectorAll('[data-rhythm-multi-chat-bubble] > span').forEach((s) => {
    const text = (s.innerText || '').trim(); if (!text) return;
    const cs = getComputedStyle(s);
    const lh = parseFloat(cs.lineHeight) || 12;
    const pad = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0);
    // 字は2行までで、それを超える分は「…」で省く(line-clamp)。見える行(多くても2行)ぶんの高さが箱にあればよい。箱が低くて、見える行が箱の下へはみ出すのが NG
    const lines = Math.max(1, Math.round((s.scrollHeight - pad) / lh));
    const shown = Math.min(lines, 2);
    const need = shown * lh + pad;
    if (s.clientHeight < need - 1) bad.bubble.push(`「${text.slice(0, 14)}」は${shown}行出すのに、箱の高さが${s.clientHeight}px(要る高さ${Math.round(need)}px)`);
  });
  // ①の続き(2026-12-26): 発言は札の外の1か所(題字の場所)に出す。札の上に出すと、名前と曲名が隠れる
  if (document.querySelector('[data-rhythm-multi-member] [data-rhythm-multi-chat-bubble]')) bad.bubble.push('吹き出しが参加者の札の上に出ている');
  const say = document.querySelector('[data-rhythm-multi-say-box]');
  if (say) {
    const t = say.querySelector('[data-rhythm-multi-say-text]');
    // 細い画面で入りきらない長い言葉だけは、少し待って続きへ送る(data-more)。助手のふだんの言葉(24字まで)は、送らずに全部見えること
    if (t.scrollHeight > t.clientHeight + 1 && !(t.dataset.more === '1' && [...t.textContent].length > 24)) bad.bubble.push(`「${t.innerText.slice(0, 14)}」が最後まで見えない(${t.scrollHeight}/${t.clientHeight})`);
    const s = R(say); const m0 = R(document.querySelector('[data-rhythm-multi]'));
    if (s.left < m0.left - 1 || s.right > m0.right + 1 || s.top < m0.top - 1 || s.bottom > m0.bottom + 1) bad.bubble.push('発言の吹き出しが画面の外');
    document.querySelectorAll('[data-rhythm-multi] > header button, [data-rhythm-multi-member], [data-rhythm-song-list]').forEach((e) => { if (hit(s, R(e))) bad.bubble.push(`発言の吹き出しが「${(e.innerText || '').trim().slice(0, 8)}」に重なる`); });
  }
  // ② 決定の帯と難易度の札
  const act = document.querySelector('[data-rhythm-song-act]');
  const diffs = [...document.querySelectorAll('[data-rhythm-difficulty-best]')].map((e) => e.closest('button')).filter(Boolean);
  const main = R(document.querySelector('[data-rhythm-multi]'));
  const detail = document.querySelector('[data-rhythm-song-detail]');
  if (!act) bad.inside.push('決定の帯が無い');
  else {
    diffs.forEach((d) => { if (hit(R(act), R(d))) bad.overlap.push(`${(d.innerText || '').trim().split('\n')[0]} の札が決定の帯に隠れる`); });
    const a = R(act);
    if (!(main && a.left >= main.left - 1 && a.right <= main.right + 1 && a.top >= main.top - 1 && a.bottom <= main.bottom + 1)) bad.inside.push('決定の帯が画面の外');
  }
  // ④ 上の帯が1段に収まり、💬が下の段へ落ちない(2026-11-14 社長「吹き出しのコメントのやつが押し出されて下に来る」・🏆は曲の側へ移した)
  const head = document.querySelector('[data-rhythm-multi] > header');
  const hbtn = head ? [...head.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().width > 0) : [];
  // 🔄横は器を90度回してあるので、帯の「段」は画面の左右の位置で分かれる。向きに合わせて軸を替える
  const rotOn = !!document.querySelector('[data-mh-view-rotation="true"]');
  const tops = hbtn.map((b) => (rotOn ? R(b).left : R(b).top));
  const rowsN = tops.length ? tops.filter((t, i) => tops.findIndex((u) => Math.abs(u - t) < 20) === i).length : 0;
  const chatBtn = head && head.querySelector('[data-rhythm-multi-chat-open]');
  const portraitOnly = !rotOn && innerHeight > innerWidth;
  if (!head) bad.inside.push('上の帯が無い');
  else {
    // 横・🔄横は1段。縦は細くて入りきらないので、ボタンが2段目へ回るのはもとの作り(題字の下)で、2段までなら良い
    if (rowsN > (portraitOnly ? 2 : 1)) bad.header = `上の帯のボタンが${rowsN}段に分かれる`;
    const out = rotOn ? R(chatBtn || head).left < R(head).left - 1 : (chatBtn && R(chatBtn).bottom > R(head).bottom + 1);
    if (chatBtn && out) bad.header = (bad.header ? bad.header + ' / ' : '') + '💬が上の帯の外(下の段)へ落ちる';
    if (head.querySelector('[data-rhythm-multi-ranking]')) bad.header = (bad.header ? bad.header + ' / ' : '') + '🏆が上の帯に残っている';
  }
  // 帯の空き(裏クイックの「WAVE」の札が出ると、幅の24%ぶん使う。その余裕が残っているかを INFO で出す)
  let slack = '';
  if (head) { const w = (r) => (rotOn ? r.height : r.width); const kids = [...head.children].filter((e) => R(e).width > 0 || R(e).height > 0); const titleEl = kids.find((e) => e.querySelector('b') && /MULTI LIVE/.test(e.innerText || '')); const minTitle = titleEl ? (parseFloat(getComputedStyle(titleEl).minWidth) || 120) : 0; const used = kids.reduce((n, e) => n + (e === titleEl ? minTitle : w(R(e))), 0) + 4 * Math.max(0, kids.length - 1); slack = `帯の幅${Math.round(w(R(head)))}・ボタンと題字(最小幅)${Math.round(used)}・空き${Math.round(w(R(head)) - used)}`; if (!bad.header && !portraitOnly && w(R(head)) - used < 0) bad.header = slack; }
  const rankSong = document.querySelector('[data-rhythm-song-detail] [data-rhythm-multi-ranking]');
  if (!rankSong) bad.header = (bad.header ? bad.header + ' / ' : '') + '🏆が曲の側(詳しい欄)に無い';
  else {
    // 高さ380px以下の横(667×375 など)は、詳しい欄の下の段なので送って見る(欄の中にあれば良い)。それより広い画面は、画面の中に見えていること
    const shortScreen = !rotOn && innerHeight <= 380;
    if (!(R(rankSong).width > 0)) bad.header = (bad.header ? bad.header + ' / ' : '') + '🏆(曲の側)が見えない';
    else if (!shortScreen && R(rankSong).bottom > (main ? main.bottom : 1e9) + 1) bad.header = (bad.header ? bad.header + ' / ' : '') + '🏆(曲の側)が画面の外';
  }
  return { bubble: bad.bubble.join(' / '), overlap: bad.overlap.join(' / '), inside: bad.inside.join(' / '), header: bad.header, detail: (detail ? `詳しい欄 高さ${detail.clientHeight}・中身${detail.scrollHeight}` : '') + ' / ' + slack };
};

(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    await eachPage(POSTURES, async ([name, w, h, rot, safeInset]) => {
      if (process.env.ONLY && process.env.ONLY !== name) return;
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      // 安全域は、ブラウザの本物の env(safe-area-inset-*) を差し替えて入れる(CDP の Emulation.setSafeAreaInsetsOverride)。
      //   画面の中には env() を直に書いた所と、index.html の --mh-safe-* 経由の所の両方があるので、本物の env() で測らないと、直に書いた所の帯は見えない
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: safeInset.top, bottom: safeInset.bottom, left: safeInset.left, right: safeInset.right } });
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      await page.addInitScript(() => { class FakeWS { constructor() { this.readyState = 0; this.topic = null; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen({}); }, 0); } deliver(obj) { const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); } send(raw) { let m = null; try { m = JSON.parse(raw); } catch (_) { return; } if (m.event === 'phx_join') { this.topic = m.topic; this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }); return; } if (m.event !== 'broadcast') return; this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: m.payload && m.payload.payload } }); } close() { this.readyState = 3; setTimeout(() => this.onclose && this.onclose({}), 0); } } window.WebSocket = FakeWS; });
      await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'けんさ'); put('mh_rhythm_best_v2', { mf_ichika_mix: Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map((d) => [d, { bestScore: 950000, maxCombo: 400, played: true, clear: true, fullCombo: true }])) }); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_rhythm_tutorial_seen_v1', true); });
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      // TALL=<px> … HIGH SCORE の札を高くして iPhone の字の高さをまねる(2026-11-23 r1119-142: 社長の iPhone では決定が下へ食い込んだが、検査の端末では収まっていた)
      if (process.env.TALL) await page.addInitScript((t) => { document.addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = `[data-rhythm-demo-best]{margin-bottom:${t}px}`; document.head.appendChild(st); }); }, Number(process.env.TALL));
      // 偽の visualViewport(キーボードの出入りを模す。iPhone は画面の大きさを変えず、見える範囲だけを縮めてずらす)。window.__vvSet(高さ, 上のずれ)
      await page.addInitScript(() => {
        const ls = { resize: [], scroll: [] };
        const fake = { width: window.innerWidth, height: window.innerHeight, offsetTop: 0, offsetLeft: 0, scale: 1, pageTop: 0, pageLeft: 0,
          addEventListener(t, f) { (ls[t] || (ls[t] = [])).push(f); }, removeEventListener(t, f) { ls[t] = (ls[t] || []).filter((x) => x !== f); } };
        window.__vvSet = (h, top) => { fake.height = h; fake.offsetTop = top; for (const t of ['resize', 'scroll']) (ls[t] || []).forEach((f) => f()); };
        try { Object.defineProperty(window, 'visualViewport', { value: fake, configurable: true }); } catch (e) {}
      });
      const shoot = async (label) => {
        const buf = await page.screenshot();
        if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); fs.writeFileSync(path.join(SHOT_DIR, `${name}-${label}.png`), buf); }
      };
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), undefined, { timeout: 90000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true });
      await passTitle(page, { timeout: 30000 });
      await page.waitForTimeout(2500);
      for (let i = 0; i < 12; i++) { const hit = await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /^(スキップ|受け取る|閉じる|OK)$/.test((e.innerText || '').trim())); if (x) { x.click(); return true; } return false; }); if (!hit) break; await page.waitForTimeout(500); }
      // ホームの入口は施設ボタン(data-home-fac="rhythm")を直接押す。言葉で探すと、イベントの札
      // (「🎉 モンヒロビート 本オープン記念 開催中」のバナー)が先に当たってモードえらびへ進めない
      // (2026-11-19・実際に30秒待ちで止まったので直した)
      await page.evaluate(() => { const x = document.querySelector('button[data-home-fac="rhythm"]'); x && x.click(); });
      await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
      await page.waitForTimeout(800);
      if (rot) await page.evaluate(() => { try { RHYTHM_VIEW_ROTATION.set(90); } catch (e) {} });
      // マルチ: 部屋を作って、待ち・曲えらび・準備・演奏・結果
      await page.evaluate(() => document.querySelector('[data-rhythm-multi-free]').click());
      await page.waitForTimeout(800);
      await shoot('マルチ・フリーマッチの窓');
      await page.evaluate(() => document.querySelector('[data-rhythm-multi-free-create]').click());
      await page.waitForSelector('[data-rhythm-multi-step="matching"]', { timeout: 30000 });
      await page.waitForTimeout(1500);
      await shoot('マルチ・待ち');
      // 「部屋はそのままで、ほかの画面へ」が言葉の途中で折れない(窓口の確認 2026-11-15。「そのまま/で」と折れていた)
      const stepAway = await page.evaluate(() => {
        const b = document.querySelector('[data-rhythm-multi-step-away]'); if (!b || !b.offsetParent) return '';
        const out = []; const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); let n;
        while ((n = walker.nextNode())) { const t = (n.textContent || '').trim(); if (!t) continue; const r = document.createRange(); r.selectNodeContents(n); const tops = new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4))); if (tops.size > 1 && /^(部屋はそのままで、|ほかの画面へ)$/.test(t)) out.push(`「${t}」${tops.size}行`); }
        return out.join(' / ');
      });
      check(`${name}: 「部屋はそのままで、ほかの画面へ」が言葉の途中で折れない`, !stepAway, stepAway);
      await page.evaluate(() => { for (const id of ['erubin', 'kiki', 'momosuke']) { const who = assistantById(id); RHYTHM_MULTI.summon({ masuId: `as:${id}`, assistantId: id, name: who ? who.name : id, level: 1, baseId: '', colors: null }); } });
      await page.waitForTimeout(2500);
      await page.evaluate(() => document.querySelector('[data-rhythm-multi-confirm]')?.click());
      await page.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'select', null, { timeout: 20000 });
      await page.waitForTimeout(1200);
      await page.waitForTimeout(2500);
      // 助手が話しているあいだに測る(話は数秒で消えるので、何回か測って、いちばん悪いときを見る)
      let worst = { bubble: '', overlap: '', inside: '', header: '', detail: '' };
      for (let i = 0; i < 6; i++) {
        const m = await page.evaluate(MEASURE);
        for (const k of ['bubble', 'overlap', 'inside', 'header']) if (m[k] && !worst[k]) worst[k] = m[k];
        worst.detail = m.detail || worst.detail;
        const n = await page.evaluate(() => document.querySelectorAll('[data-rhythm-multi-chat-bubble]').length);
        if (i === 1) console.log(`INFO: ${name}: 吹き出し ${n}個 / ${m.detail} / ${await page.evaluate(() => { const R = (e) => e.getBoundingClientRect(); const d = document.querySelector('[data-rhythm-song-detail]'); return [...document.querySelectorAll('[data-rhythm-song-detail-grid] > *')].map((e) => `${e.style.gridArea || e.tagName}:${Math.round(R(e).top)}+${Math.round(R(e).height)}`).join(' ') + ' aside=' + (d ? Math.round(R(d).top) + '+' + Math.round(R(d).height) : ''); })}`);
        await page.waitForTimeout(700);
      }
      await shoot('マルチ・曲えらび');
      // いちばん長い発言(40字)が、札の外の1か所に最後まで出て、話した人の札にしるしが付く(2026-12-26)
      const LONG_SAY = '今日も一緒に演奏できてうれしいな〜！このあとの曲もみんなでフルコンボを目指そうね♪';
      const sent = await page.evaluate((t) => RHYTHM_MULTI.sendChat(t), LONG_SAY);
      const sayShown = await page.waitForFunction((t) => (document.querySelector('[data-rhythm-multi-say-text]')?.textContent || '') === t.slice(0, 40), LONG_SAY, { timeout: 16000 }).then(() => true, () => false);
      const sayBad = sayShown ? (await page.evaluate(MEASURE)).bubble : `出ない(送れた: ${sent})`;
      // 続きへ送る時も、おわりの字まで見える
      const sayEnd = sayShown && await page.waitForFunction(() => { const t = document.querySelector('[data-rhythm-multi-say-text]'); return t && t.scrollTop + t.clientHeight >= t.scrollHeight - 1; }, undefined, { timeout: 4000 }).then(() => true, () => false);
      const sayWho = await page.evaluate(() => { const e = document.querySelector('[data-rhythm-multi-member][data-talking]'); return !!(e && /けんさ/.test(e.innerText)); });
      await shoot('マルチ・長い発言');
      check(`${name}: 40字の発言が、札の外で最後まで読める`, sayShown && !sayBad && sayEnd, sayBad || (sayEnd ? '' : 'おわりまで送られない'));
      check(`${name}: 話している人の札にしるしが付く`, sayWho);
      // 選曲の下のボタン(🏆ランキング・おまかせ・ルームを出る)の字が、言葉の途中で折れない(2026-11-15 r1115-020「🏆ラン/キン/グ・おまか/せ」)
      const wrapBroken = await page.evaluate(() => {
        const out = [];
        for (const sel of ['[data-rhythm-multi-ranking]', '[data-rhythm-multi-omakase]', '[data-rhythm-multi-leave]']) {
          const b = document.querySelector(sel); if (!b || !b.offsetParent) continue;
          const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
          let n; while ((n = walker.nextNode())) {
            const t = (n.textContent || '').trim(); if (!t || /\s/.test(t) || t.length < 2) continue;
            const r = document.createRange(); r.selectNodeContents(n);
            const tops = new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4)));
            if (tops.size > 1) out.push(`${sel.replace(/[\[\]]/g, '')}「${t}」${tops.size}行`);
          }
        }
        return out.join(' / ');
      });
      check(`${name}: 選曲の下のボタンの字が、言葉の途中で折れない`, !wrapBroken, wrapBroken);
      // ボタンの中身が、ボタンの枠からはみ出さない(nowrap にしたので、幅が足りないとはみ出す)
      const overflowed = await page.evaluate(() => ['[data-rhythm-multi-ranking]', '[data-rhythm-multi-omakase]', '[data-rhythm-multi-leave]'].map((q) => { const e = document.querySelector(q); return e && e.offsetParent && e.scrollWidth > e.clientWidth + 1 ? `${q.replace(/[\[\]]/g, '')}(${e.scrollWidth}>${e.clientWidth})` : ''; }).filter(Boolean).join(' / '));
      check(`${name}: 選曲の下のボタンの中身が、枠からはみ出さない`, !overflowed, overflowed);
      // FULL COMBO の帯が、ジャケットにかからない(2026-11-15 r1115-022 社長「フルコンボの位置がジャケット消しちゃってる」)
      const ribbonOver = await page.evaluate(() => {
        const art = document.querySelector('[data-rhythm-song-detail-art] > :first-child'); const rb = document.querySelector('[data-rhythm-song-detail] [data-rhythm-achieve-ribbon]');
        if (!art) return 'ジャケットが見つからない'; if (!rb) return '帯が出ていない(検査の下ごしらえ: mf_ichika_mix のフルコンボの記録)';
        const a = art.getBoundingClientRect(); const b = rb.getBoundingClientRect();
        const w = Math.min(a.right, b.right) - Math.max(a.left, b.left); const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        return w > 1 && h > 1 ? `帯がジャケットに ${Math.round(w)}×${Math.round(h)}px かかっている` : '';
      });
      check(`${name}: FULL COMBO の帯が、ジャケットにかからない`, !ribbonOver, ribbonOver);
      // 並びの決まり(2026-12-26)。版が3つある曲は右の欄がいちばん高くなるので、その曲でもボタンが欄の外へ出ないかを見る
      const NEED_ROWS = { 'tate-390': 5, 'tate-360': 5, 'tate-320': 4, 'wide-860': 12, 'wide-653': 8, 'wide-1000': 10 };
      const layout = () => page.evaluate(() => {
        const R = (e) => (typeof RHYTHM_VIEW_ROTATION === 'object' && RHYTHM_VIEW_ROTATION.rectOf ? RHYTHM_VIEW_ROTATION.rectOf(e) : null) || e.getBoundingClientRect();
        const q = (x) => document.querySelector(`[data-rhythm-multi] ${x}`); const bad = [];
        const main = R(document.querySelector('[data-rhythm-multi]')); const list = q('[data-rhythm-song-list]');
        const sel = list.querySelector('[data-rhythm-song-row][aria-pressed="true"]');
        if (sel) list.scrollTop += R(sel).top - R(list).top - 2;
        const lr = R(list); const rows = [...list.querySelectorAll('[data-rhythm-song-row],[data-rhythm-song-row-loop]')].filter((e) => { const r = R(e); return r.height > 0 && r.top >= lr.top - 1 && r.bottom <= lr.bottom + 1; }).length;
        for (const [n, x] of [['ランキング', '[data-rhythm-multi-ranking]'], ['おまかせ', '[data-rhythm-multi-omakase]']]) { const r = R(q(x)); if (r.width < 44 || r.height < 34) bad.push(`${n}がつぶれている(${Math.round(r.width)}×${Math.round(r.height)})`); if (r.bottom > main.bottom + 1 || r.right > main.right + 1) bad.push(`${n}が画面の外`); }
        document.querySelectorAll('[data-rhythm-multi] [data-rhythm-multi-member-name]').forEach((e) => { if (e.scrollWidth > e.clientWidth + 1) return; const g = document.createRange(); g.selectNodeContents(e); const c = e.closest('[data-rhythm-multi-member]'); if (!c || document.querySelector('[data-mh-view-rotation="true"]')) return; const gap = c.getBoundingClientRect().right - g.getBoundingClientRect().right; if (gap < 3) bad.push(`名前「${e.innerText.trim()}」が札の右の枠に付く(${Math.round(gap)}px)`); });
        // 顔・「i」・王冠は、自分の札からはみ出してとなりの札や画面のはしへ届かない(どの人の物か分からなくなる。2026-12-26 窓口)
        // 曲名が1行の札は、折り返しをやめている(2行目を隠すだけだと、字の頭が下に点のように覗く)
        //   部屋の人が選ぶ曲は毎回変わるので、長い曲名を入れて測り、元へ戻す
        document.querySelectorAll('[data-rhythm-multi] [data-rhythm-multi-member-sub]').forEach((e) => { const n = e.firstChild; if (!n || n.nodeType !== 3) return; const old = n.data; n.data = '綺季一閃 ～花雪に舞う詠姫～ battle remix'; const lh = parseFloat(getComputedStyle(e).lineHeight) || 12, one = e.clientHeight < lh * 1.5; const c = e.closest('[data-rhythm-multi-member]'); const over = !document.querySelector('[data-mh-view-rotation="true"]') && e.getBoundingClientRect().bottom > c.getBoundingClientRect().bottom + 0.5; const peek = one && e.scrollHeight > e.clientHeight + 4; n.data = old; if (over) bad.push('長い曲名が札の下へはみ出す'); if (peek) bad.push('長い曲名の2行目が隠しきれない'); });
        const cards = [...document.querySelectorAll('[data-rhythm-multi] [data-rhythm-multi-member]')]; const inRot = !!document.querySelector('[data-mh-view-rotation="true"]');
        if (!inRot) cards.forEach((c, i) => { const cr = c.getBoundingClientRect(); c.querySelectorAll(':scope > span.shrink-0 > *').forEach((e) => { const r = e.getBoundingClientRect(); if (r.left < main.left - 0.5) bad.push('顔か王冠が画面のはしで切れる'); const next = cards[i + 1] && cards[i + 1].getBoundingClientRect(); if (next && r.right > next.left - 1) bad.push('顔か「i」がとなりの札にくっつく'); if (e.matches('[class*="-bottom-1"]')) { const nm = c.querySelector('[data-rhythm-multi-member-name]').getBoundingClientRect(); if (Math.min(r.right, nm.right) - Math.max(r.left, nm.left) > 1 && Math.min(r.bottom, nm.bottom) - Math.max(r.top, nm.top) > 2) bad.push('「i」が名前に重なる'); } }); });
        const j = sel && sel.querySelector('.rbt-j'), d = sel && sel.querySelector('.rbt-mini');
        if (j && d) { const gap = R(d).left + R(d).width * 0.36 - R(j).right; if (gap > 0.5) bad.push(`選んでいる曲のジャケットと円盤が${Math.round(gap * 10) / 10}px離れる`); }
        return { bad: bad.join(' / '), rows, frame: Math.round(main.width) };
      });
      const lay = await layout();
      check(`${name}: ボタンの大きさ・名前の余白・ジャケットと円盤`, !lay.bad, lay.bad);
      if (NEED_ROWS[name]) check(`${name}: 一覧に${NEED_ROWS[name]}曲以上が欠けずに見える`, lay.rows >= NEED_ROWS[name], `${lay.rows}曲`);
      if (name.startsWith('wide')) check(`${name}: 左右に黒い帯が出ない(枠が画面の幅いっぱい)`, lay.frame >= w - 1, `枠${lay.frame} / 画面${w}`);
      const firstSong = await page.evaluate(() => document.querySelector('[data-rhythm-song-row][aria-pressed="true"]')?.getAttribute('data-rhythm-song-row') || '');
      const picked = await page.evaluate(() => { const e = [...document.querySelectorAll('[data-rhythm-song-row]')].find((x) => Number(x.getAttribute('data-rhythm-song-row-versions')) >= 3); if (e) e.click(); return !!e; });
      await page.waitForTimeout(700);
      const layVer = picked ? await layout() : { bad: '版が3つある曲が無い' };
      check(`${name}: 版が3つある曲でも、ボタンが欄の外へ出ない`, !layVer.bad, layVer.bad);
      // 続きの測りは、初めに選んでいた曲で行う
      await page.evaluate((id) => document.querySelector(`[data-rhythm-song-row="${id}"]`)?.click(), firstSong);
      await page.waitForTimeout(700);
      const btnRects = await page.evaluate(() => ['[data-rhythm-multi-ranking]', '[data-rhythm-multi-omakase]', '[data-rhythm-multi-leave]'].map((q) => { const e = document.querySelector(q); if (!e) return q + ':なし'; const r = e.getBoundingClientRect(); return `${q.replace(/[\[\]]/g, '')}:${Math.round(r.width)}x${Math.round(r.height)}`; }).join(' '));
      console.log(`INFO: ${name}: ${btnRects}`);
      // チャットを開いてキーボードが出たとき、見出し(閉じる)・やりとり・入力欄が、見えている範囲に収まる(2026-11-15 r1115-024)
      if (!rot && h > w) {
        await page.evaluate(() => document.querySelector('[data-rhythm-multi-chat-open]')?.click());
        await page.waitForSelector('[data-rhythm-multi-chat-input]', { timeout: 8000 }).catch(() => {});
        const kbH = Math.round(h * 0.6); const kbTop = Math.round(h * 0.18);
        await page.evaluate(([a, b]) => window.__vvSet(a, b), [kbH, kbTop]);
        await page.waitForTimeout(500);
        const kb = await page.evaluate(([vh, vt]) => {
          const R = (q) => { const e = document.querySelector(q); return e ? e.getBoundingClientRect() : null; };
          const sheet = R('[data-rhythm-multi-chat-sheet]'); const close = R('[data-rhythm-multi-chat-close]'); const list = R('[data-rhythm-multi-chat-list]'); const input = R('[data-rhythm-multi-chat-input]');
          if (!sheet || !input) return '板か入力欄が見つからない';
          const bad = [];
          const inside = (n, r) => { if (r && (r.top < vt - 1 || r.bottom > vt + vh + 1)) bad.push(`${n}が見える範囲(${vt}〜${vt + vh})の外(${Math.round(r.top)}〜${Math.round(r.bottom)})`); };
          inside('板', sheet); inside('閉じる', close); inside('やりとり', list); inside('入力欄', input);
          // いちばん新しい発言(吹き出し)が、欠けずに全部見える(下までずらした位置で。2026-11-15 窓口の確認)
          const ul = document.querySelector('[data-rhythm-multi-chat-list]'); const lines = ul ? [...ul.querySelectorAll('[data-rhythm-multi-chat-line]')] : [];
          const last = lines[lines.length - 1];
          if (ul && last) { ul.scrollTop = ul.scrollHeight; const lr = ul.getBoundingClientRect(); const br = last.getBoundingClientRect(); if (br.top < lr.top - 1 || br.bottom > lr.bottom + 1) bad.push(`いちばん新しい発言が欠ける(やりとり${Math.round(lr.height)}px・発言${Math.round(br.height)}px)`); }
          if (list && list.height < 84) bad.push(`やりとりが低すぎる(${Math.round(list.height)}px。吹き出し1つが入る高さ)`);
          return bad.join(' / ');
        }, [kbH, kbTop]);
        check(`${name}: チャットに文字を打つとき、見出し・やりとり・入力欄が見える範囲に収まる`, !kb, kb);
        if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); fs.writeFileSync(path.join(SHOT_DIR, `${name}-チャットとキーボード.png`), await page.screenshot()); }
        await page.evaluate(([a]) => window.__vvSet(a, 0), [h]);
        await page.waitForTimeout(300);
        await page.evaluate(() => document.querySelector('[data-rhythm-multi-chat-close]')?.click());
        await page.waitForTimeout(300);
      }
      const bubbles = await page.evaluate(() => document.querySelectorAll('[data-rhythm-multi-chat-bubble]').length);
      check(`${name}: 席の上の吹き出しの字が、吹き出しの中に収まる`, !worst.bubble, worst.bubble);
      check(`${name}: 「この曲で決定」の帯が、難易度の札に重ならない`, !worst.overlap, worst.overlap);
      check(`${name}: 「この曲で決定」が画面の中に見える`, !worst.inside, worst.inside);
      check(`${name}: 上の帯が1段に収まり、💬が落ちない(🏆は曲の側)`, !worst.header, worst.header);
      // 決定は難易度の札のすぐ下に置き、余った高さは決定の下へ回す(2026-11-23 r1119-142 追記2 社長「決定が下に食い込んでる」→「両方やる」)。
      // 測るのは見た目の向きで(🔄横は回した器の中の座標に直す)。難易度と決定を上へ並べる低い画面(決定が難易度の下に無い)は除く
      const actGap = await page.evaluate(() => {
        const vis = (s) => [...document.querySelectorAll(s)].find((e) => e.getBoundingClientRect().width > 0);
        const d = vis('[data-rhythm-multi] [data-rhythm-difficulty-row]'), a = vis('[data-rhythm-multi] [data-rhythm-song-act]'), as = vis('[data-rhythm-multi] [data-rhythm-song-detail]');
        if (!d || !a || !as) return null;
        const R = (e) => (typeof RHYTHM_VIEW_ROTATION === 'object' && RHYTHM_VIEW_ROTATION.rectOf ? RHYTHM_VIEW_ROTATION.rectOf(e) : null) || e.getBoundingClientRect();
        const n = vis('[data-rhythm-multi] [data-rhythm-song-notice-landscape]');   // 一言が難易度と決定のあいだにあるときは、その下から測る
        const dr = n ? { bottom: Math.max(R(d).bottom, R(n).bottom) } : R(d), ar = R(a), sr = R(as);
        if (as.scrollHeight > as.clientHeight + 1) return { scroll: true };
        return { between: Math.round(ar.top - dr.bottom), below: Math.round(sr.bottom - ar.bottom), wide: matchMedia('(orientation: landscape)').matches || RHYTHM_VIEW_ROTATION.active() };
      });
      if (actGap && !actGap.scroll && actGap.wide && actGap.between >= 0) {
        check(`${name}: 「この曲で決定」は難易度の札のすぐ下(すき間12px以内)`, actGap.between <= 12, JSON.stringify(actGap));
        check(`${name}: 「この曲で決定」の下が欄の端から離れている(12px以上)`, actGap.below >= 12, JSON.stringify(actGap));
      }
      await page.close();
    });
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) { check('最後まで通る', false, String(e && e.message || e).slice(0, 300)); }
  finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
