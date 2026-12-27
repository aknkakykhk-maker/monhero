#!/usr/bin/env node
// マルチの🔄横(縦の端末をアプリが回した表示)などで、助手を呼んだライブの曲えらび・結果の画面が切れないか(2026-11-08)。
//
//   node tools/ui/rhythm-multi-assist-result-check.js
//   SHOT_DIR=<フォルダ> を付けると、曲えらびと結果を撮る
//   MULTI_FEW=1 を付けると、助手を2人だけ呼ぶ(3人の部屋。結果の列がいる人数だけになるかを撮る)
//
// 社長の報告(本番・🔄横・助手4人と5人・Rebellion・MVP は本人):
//   ・結果の MVP の枠で、顔アイコンの上下と「HELL Lv.48」が切れる
//   ・定型のあいさつの列の6つ目が半分だけ見えて切れ、すぐ下の🏆とチャットの「タップで開く」が詰まる
//   ・下の助手の「経験値+◯・セッションLv.UP!」の札と、友情Lv の長い1行が画面の幅にぎりぎり
//   ・曲えらびで、いちばん上の見出しの上に空きができ、全体が下へずれて難易度の数字の列と曲の一覧が端で切れる
// 実際のブラウザで、Realtime を作り物にしてフリーマッチの部屋を作り、助手を4人呼んで1曲終えて確かめる
const { passTitle } = require('../boot/pass-boot');
const { eachPage } = require('../browser/each-page'); // 大きさ・場面ごとの回を同時に進める(待ちが重なるだけ。確かめる項目は同じ・2026-12-06 ブラウザ検査の見直し)
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
let chromium;
try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const { setSafeArea } = require(path.resolve(__dirname, '..', 'browser', 'stable-shot'));
const REFRESH = process.env.REFRESH_LOOK === '1'; // 全画面の一新(公開の印は切)の見た目で同じ事を確かめる(rhythm-multi-refresh-result-check.js から呼ぶ)
const PORT = REFRESH ? 8967 : 8966;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
// 要素が、その器(回しているときも、器の中の座標)からはみ出していないか。offset 系は回す前の座標なので、回していても上下左右がそのまま比べられる
const MEASURE_LIB = () => {
  window.__mhBox = (el, root) => { let x = 0; let y = 0; let e = el; while (e && e !== root) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight }; };
};
// 曲えらび: 決定のボタンと難易度の列が、部屋の枠(画面)の中に見えている
const measureSelect = (page) => page.evaluate(() => {
  const R = (e) => e && e.getBoundingClientRect();
  const inBox = (a, b) => a && b && a.width > 0 && a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  const main = R(document.querySelector('[data-rhythm-multi]'));
  const bad = [];
  const play = document.querySelector('[data-rhythm-demo-start]');
  if (!inBox(R(play), main)) bad.push('「この曲で決定」が画面の外');
  // 送れる欄の中にあるものは、欄の見えている所に入っていればよい
  const detail = document.querySelector('[data-rhythm-song-detail]');
  if (play && detail && !inBox(R(play), R(detail))) bad.push('「この曲で決定」が詳しい欄の見えている所の外');
  const diffs = [...document.querySelectorAll('[data-rhythm-difficulty-best]')].map((e) => e.closest('button')).filter(Boolean);
  if (!diffs.length) bad.push('難易度の列が無い');
  return bad.join(' / ');
});
// 新しい見た目だけ: 難易度えらびで、「準備完了」と難易度の札が、切り欠きを除いた画面の中に全部見え、見出しの上が二重に空いていない(2026-12-23)。
//   ホーム画面に追加した iPhone では、body と画面の両方が切り欠きの余白を取り、縦が93px足りずに「準備完了」が半分切れていた。--mh-safe-* だけの差し込みでは body が動かず、見つからなかった
const measureReady = (sa) => { const out = []; const H = innerHeight - sa.bottom;
  const b = document.querySelector('[data-rhythm-multi-ready]'); const r = b && b.getBoundingClientRect();
  if (!r || !r.height) out.push('「準備完了」が無い'); else if (r.bottom > H + 1 || r.top < sa.top - 1) out.push(`「準備完了」が画面の下へ ${Math.round(r.bottom - H)}px 出る`);
  document.querySelectorAll('[data-rhythm-multi-difficulty]').forEach((e) => { const q = e.getBoundingClientRect(); if (q.bottom > H + 1) out.push(`難易度の札「${e.innerText.replace(/\s+/g, ' ').slice(0, 10)}」が画面の下へ出る`); });
  const h = document.querySelector('main[data-rhythm-multi]>header button'); const t = h && h.getBoundingClientRect().top - sa.top; if (h && t > 24) out.push(`見出しの上が ${Math.round(t)}px 空く`);
  return out.join(' / '); };
// 四角 a が四角 b の中に入っているか。回していても、画面上の四角どうしで比べれば向きに関係なく言える
const measureResult = (page) => page.evaluate(() => {
  const R = (e) => e && e.getBoundingClientRect();
  const inBox = (a, b) => a && b && a.width > 0 && a.left >= b.left - 1 && a.right <= b.right + 1 && a.top >= b.top - 1 && a.bottom <= b.bottom + 1;
  const hit = (a, b) => a && b && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  const out = { mvp: [], stamps: [], growth: [] };
  // ① MVP の枠: 顔・名前・点数・難易度が枠の中
  const mvp = document.querySelector('[data-rhythm-multi-mvp]');
  const li = mvp && mvp.closest('[data-rhythm-multi-result-row]');
  if (!li) out.mvp.push('MVP の枠が無い');
  else {
    const box = R(li);
    const face = li.querySelector('img') || li.querySelector('span.rounded-full');
    if (!inBox(R(face), box)) out.mvp.push('顔が枠で切れる');
    li.querySelectorAll('small, b').forEach((e) => { if (e === mvp || !e.innerText.trim()) return; if (!inBox(R(e), box)) out.mvp.push(`「${e.innerText.trim().slice(0, 10)}」が枠で切れる`); });
  }
  // ①-2 全員の枠: 「FULL COMBO」などの札が1行に収まり(枠の幅を超えない)、名前・スコアの数字と重ならない(2026-11-24 r1119-169)
  document.querySelectorAll('[data-rhythm-multi-result-row]').forEach((row) => {
    const lab = row.querySelector('[data-rhythm-multi-fc-label]');
    if (!lab || !lab.innerText.trim()) return;
    const t = lab.innerText.trim(); const lr = R(lab); const box = R(row);
    const range = document.createRange(); range.selectNodeContents(lab);
    const tr0 = range.getBoundingClientRect();
    if (Math.min(tr0.width, tr0.height) > 20) out.mvp.push(`札「${t}」が2行以上に折れる`);
    if (tr0.right > lr.right + 1 || tr0.left < lr.left - 1) out.mvp.push(`札「${t}」が札の幅を超える`);
    const tr = range.getBoundingClientRect();
    if (tr.left < box.left - 1 || tr.right > box.right + 1) out.mvp.push(`札「${t}」の字が枠の外へ出る`);
    ['[data-rhythm-multi-score]'].forEach((q) => { const e = row.querySelector(q); if (e && hit(tr, R(e))) out.mvp.push(`札「${t}」がスコアの数字に重なる`); });
    row.querySelectorAll('span.truncate, small:not([data-rhythm-multi-fc-label])').forEach((e) => { if (e.innerText.trim() && hit(tr, R(e))) out.mvp.push(`札「${t}」が「${e.innerText.trim().slice(0, 8)}」に重なる`); });
  });
  // ② 定型のあいさつ: 6つとも列の中に見え、🏆・チャットと重ならない
  const bar = document.querySelector('[data-rhythm-multi-result-chat] [data-rhythm-multi-stamps]');
  const stamps = bar ? [...bar.querySelectorAll('[data-rhythm-multi-chat-stamp]')] : [];
  if (stamps.length !== 6) out.stamps.push(`あいさつが${stamps.length}つ`);
  stamps.forEach((b) => { if (!inBox(R(b), R(bar))) out.stamps.push(`「${b.innerText}」が切れる`); });
  ['[data-rhythm-multi-result-chat] [data-rhythm-multi-ranking]', '[data-rhythm-multi-result-chat] [data-rhythm-multi-chat-open]'].forEach((q) => {
    const e = document.querySelector(q); if (!e) return;
    if (stamps.some((b) => hit(R(b), R(e)))) out.stamps.push(`${q.includes('ranking') ? '🏆' : 'チャット'}があいさつに重なる`);
  });
  // 要素の見えている四角(送る欄の中なら、欄の見えている所で切る)
  const clipOf = (el) => { const r = R(el); let x = { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; const body = el.closest('[data-rhythm-multi-result-body]');
    if (body && getComputedStyle(body).overflowY !== 'visible') { const b = R(body); x = { left: Math.max(x.left, b.left), right: Math.min(x.right, b.right), top: Math.max(x.top, b.top), bottom: Math.min(x.bottom, b.bottom) }; } return x; };
  // ③ 育ちの札・友情Lv の行: 画面(部屋の枠)の幅からはみ出さない
  const main = document.querySelector('[data-rhythm-multi]');
  document.querySelectorAll('[data-rhythm-buddy-growth-list] > *').forEach((e) => {
    const a = R(e); const m = R(main);
    const side = a.left < m.left - 1 || a.right > m.right + 1;
    const rot = document.querySelector('[data-mh-view-rotation="true"]');
    // 回しているときは画面の上下が枠の左右にあたる
    const sideRot = a.top < m.top - 1 || a.bottom > m.bottom + 1;
    if (rot ? sideRot : side) out.growth.push(`「${e.innerText.trim().slice(0, 12)}」がはみ出す`);
    // 下の「メンバーの成績・次へ」の段に重ならない(横 844 で友情Lv の行が半分隠れていた・2026-11-08 ミハリ)
    const bar = document.querySelector('[data-rhythm-multi-result-next]');
    const barRow = bar && bar.parentElement;
    // 欄の端で半分だけ見えている行が無い(横 844 で友情Lv の行の字の下半分しか見えなかった・2026-11-08 ミハリ)
    { const l = R(e.parentElement); const shown = Math.min(a.bottom, l.bottom) - Math.max(a.top, l.top); const shownX = Math.min(a.right, l.right) - Math.max(a.left, l.left);
      const rotNow = !!document.querySelector('[data-mh-view-rotation="true"]'); const part = rotNow ? (shownX > 2 && shownX < a.width - 2) : (shown > 2 && shown < a.height - 2);
      if (part) out.growth.push(`「${e.innerText.trim().slice(0, 12)}」が欄の端で半分隠れる`); }
    // 欄の中で送る行は、欄の見えている所だけで比べる
    // 縦の小さい画面は、カード〜育ちの札をまとめた欄(data-rhythm-multi-result-body)でも切られる。その見えている所だけで比べる
    const list = clipOf(e.parentElement);
    const v = { left: Math.max(a.left, list.left), right: Math.min(a.right, list.right), top: Math.max(a.top, list.top), bottom: Math.min(a.bottom, list.bottom) };
    if (barRow && v.right > v.left && v.bottom > v.top && Math.min(v.right, R(barRow).right) - Math.max(v.left, R(barRow).left) > 1 && Math.min(v.bottom, R(barRow).bottom) - Math.max(v.top, R(barRow).top) > 1) out.growth.push(`「${e.innerText.trim().slice(0, 12)}」が下の段に隠れる`);
    if (e.scrollWidth > e.clientWidth + 1) out.growth.push(`「${e.innerText.trim().slice(0, 12)}」の中身が切れる`);
  });
  // ⑤ カードの上の吹き出しが、送る欄で切れていない(横向きは欄が切らない作り)
  const body = document.querySelector('[data-rhythm-multi-result-body]');
  if (body && getComputedStyle(body).overflowY !== 'visible') document.querySelectorAll('[data-rhythm-multi-result-bubble]').forEach((b) => { if (!inBox(R(b), R(body))) out.mvp.push(`吹き出し「${b.innerText.trim().slice(0, 8)}」が欄で切れる`); });
  const gl = document.querySelector('[data-rhythm-buddy-growth-list]'); const nb = document.querySelector('[data-rhythm-multi-result-next]');
  if (gl && nb) { const g = clipOf(gl); const b = R(nb.parentElement); if (g.right > g.left && g.bottom > g.top) if (Math.min(g.right, b.right) - Math.max(g.left, b.left) > 1 && Math.min(g.bottom, b.bottom) - Math.max(g.top, b.top) > 1) out.growth.push('育ちの札の欄が下の段に重なる'); }
  // ④ いちばん下の「メンバーの成績」「次へ」が部屋の枠の中に見える(押し出されない)
  ['[data-rhythm-multi-member-stats]', '[data-rhythm-multi-result-next]'].forEach((q) => { const e = document.querySelector(q); if (!inBox(R(e), R(main))) out.growth.push(`${q.includes('next') ? '「次へ」' : '「メンバーの成績」'}が画面の外`); });
  return { mvp: out.mvp.join(' / '), stamps: out.stamps.join(' / '), growth: out.growth.join(' / ') };
});
// 結果の画面の曲を、描いた幅がいちばん長い曲名の曲に固定し、「連続12曲目」にする(部屋の中身は変えず、画面へ渡す所だけ差し替える)
const pinLongest = () => {
  const g = document.createElement('canvas').getContext('2d'); g.font = '900 14px sans-serif';
  const width = (x) => g.measureText(rhythmSongFullName(x)).width;
  const song = RHYTHM_SONGS.filter((x) => x && x.displayName).sort((a, b) => width(b) - width(a))[0];
  const view = RHYTHM_MULTI.view.bind(RHYTHM_MULTI);
  RHYTHM_MULTI.view = () => { const v = view(); return v && { ...v, streak: 12, room: { ...v.room, songId: song.songId } }; };
  window.__longTitle = rhythmSongFullName(song);
  RHYTHM_MULTI.sendChat('GG!'); // 描き直させる
};
// 上の帯: 曲名が全部出ている・横は帯が伸びない・「連続」の札が帯の中・あいさつの列に余りがある(端の字の幅の違いで切れない)
const measureHead = (wide) => {
  const sec = document.querySelector('[data-rhythm-multi-results]'); const bad = [];
  const title = sec && sec.querySelector('[data-rhythm-multi-result-title]');
  if (!title) return { bad: '曲名が無い' };
  const flat = (t) => t.replace(/[\s\u200b]/g, '');
  if (flat(title.innerText) !== flat(window.__longTitle)) bad.push(`曲名が違う「${title.innerText}」`);
  if (title.scrollWidth > title.clientWidth + 1) bad.push('曲名が横に切れる');
  const lines = Math.round(title.offsetHeight / parseFloat(getComputedStyle(title).lineHeight));
  // 横は、曲名や「連続」で帯が伸びない(伸びた分だけ下の友情Lv が隠れる)。行数では見ない: CI の字は広く、同じ曲名でも折れ方が変わるため
  const art = sec.firstElementChild; const css = getComputedStyle(sec); const room = sec.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom);
  if (wide && room > art.offsetHeight + 1) bad.push(`上の帯が ${Math.round(room - art.offsetHeight)}px 伸びる(曲名${lines}行)`);
  const tags = [...sec.querySelectorAll('small')].filter((e) => /連続/.test(e.innerText) && e.getClientRects().length);
  if (tags.length !== 1) bad.push(`「連続」の札が${tags.length}つ`);
  const s = sec.getBoundingClientRect(); const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
  tags.forEach((e) => { const r = e.getBoundingClientRect(); if (r.left < s.left || r.right > s.right || r.top < s.top || r.bottom > s.bottom) bad.push('「連続」の札が帯の外');
    [title, sec.querySelector('[data-rhythm-multi-result-orientation]'), sec.querySelector('[data-rhythm-multi-team-rank-label]')].forEach((x) => { if (x && hit(r, x.getBoundingClientRect())) bad.push('「連続」の札がほかの字に重なる'); }); });
  if (wide) { const bar = document.querySelector('[data-rhythm-multi-result-chat] [data-rhythm-multi-stamps]'); const last = bar.lastElementChild; const spare = bar.clientWidth - (last.offsetLeft + last.offsetWidth - bar.firstElementChild.offsetLeft); if (spare < 12) bad.push(`あいさつの列の余りが ${spare}px(12px 以上)`); }
  // 友情Lv の行が欄の外へ丸ごと押し出されていない(半分だけ見える所を探す measureResult では、全部隠れると見つからなかった)
  const list = document.querySelector('[data-rhythm-buddy-growth-list]');
  if (!list || !/友情/.test(list.innerText) || /友情Lv/.test(list.innerText)) bad.push('友情の行が無い(「友情 +3」の形)');
  else if (wide && list.scrollHeight > list.clientHeight + 1) bad.push(`育ちの札・友情Lv の行が ${list.scrollHeight - list.clientHeight}px 隠れる`);
  return { bad: bad.join(' / '), title: `${window.__longTitle}(${lines}行)` };
};
(async () => {
  const server = await new Promise((r) => { const s = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  try {
    await eachPage([[390, 664, true, 'rot-iphone'], [390, 844, true, 'rot'], [375, 667, true, 'rot-se'], [390, 844, false, 'tate'], [844, 390, false, 'yoko'], [320, 568, false, 'small'], [430, 932, false, 'tate430'], [390, 844, true, 'rot']].filter((x, i, a) => a.findIndex((y) => y[3] === x[3]) === i), async ([w, h, rot, name]) => {
      if (process.env.ONLY && process.env.ONLY !== name) return;
      const page = await browser.newPage({ viewport: { width: w, height: h } });
      // iPhone の切り欠き(上 59px・ホームバー 34px)を入れて測る。本物の env(safe-area-inset-*) を差し替えて入れる(2026-12-23)。検査用の変数 --mh-safe-* だけだと、実機で画面全体を下げている body の余白が動かず、実機と違う姿を測っていた
      //   端末を横に持ったとき(yoko)は、切り欠きが左右・ホームバーが下に来て、上は0(実機と同じ向きで入れる)
      const sa = w > h ? { top: 0, bottom: 21, left: 47, right: 47 } : { top: 59, bottom: 34, left: 0, right: 0 };
      // 今の見た目は、これまでどおり変数 --mh-safe-* で差し替えて測る(余白が2回入る直しは別の PR。入る時に本物の切り欠きへそろえる)
      if (!REFRESH) await page.addInitScript((land) => { document.addEventListener('DOMContentLoaded', () => { const r = document.documentElement.style; const v = land ? { top: '0px', bottom: '21px', left: '47px', right: '47px' } : { top: '59px', bottom: '34px', left: '0px', right: '0px' }; Object.entries(v).forEach(([k, x]) => r.setProperty(`--mh-safe-${k}`, x)); }); }, w > h);
      else if (!(await setSafeArea(page.context(), page, sa))) throw new Error('このブラウザは切り欠きをまねられません');
      page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
      // 偽の Realtime。本物は自分の送った知らせも返す(self:true)ので、ここでも返す(返さないと部屋主が自分の「ライブ開始」を受け取れず、演奏が始まらない)
      await page.addInitScript(() => { class FakeWS { constructor() { this.readyState = 0; this.topic = null; setTimeout(() => { this.readyState = 1; this.onopen && this.onopen({}); }, 0); } deliver(obj) { const data = JSON.stringify(obj); setTimeout(() => { if (this.readyState === 1 && this.onmessage) this.onmessage({ data }); }, 0); } send(raw) { let m = null; try { m = JSON.parse(raw); } catch (_) { return; } if (m.event === 'phx_join') { this.topic = m.topic; this.deliver({ topic: m.topic, event: 'phx_reply', ref: m.ref, payload: { status: 'ok', response: {} } }); return; } if (m.event !== 'broadcast') return; this.deliver({ topic: this.topic, event: 'broadcast', payload: { type: 'broadcast', event: 'msg', payload: m.payload && m.payload.payload } }); } close() { this.readyState = 3; setTimeout(() => this.onclose && this.onclose({}), 0); } } window.WebSocket = FakeWS; });
      await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'けんさ'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_rhythm_tutorial_seen_v1', true); });
      await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
      if (REFRESH) await page.addInitScript(() => { localStorage.setItem('mh_home_refresh_preview_proto', '1'); });
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), undefined, { timeout: 90000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true });
      await passTitle(page, { timeout: 30000 });
      await page.waitForTimeout(2500);
      for (let i = 0; i < 12; i++) { const hit = await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((e) => e.offsetParent && /^(スキップ|受け取る|閉じる|OK)$/.test((e.innerText || '').trim())); if (x) { x.click(); return true; } return false; }); if (!hit) break; await page.waitForTimeout(300); }
      // 更新履歴などの窓が少し遅れて開くことがあるので、閉じては押すを入れるまで繰り返す(2026-11-22 窓が開いたまま押して止まっていた)
      for (let i = 0; i < 30; i++) {
        if (await page.$('[data-rhythm-mode-select]')) break;
        await page.evaluate(() => {
          const shown = (e) => e.offsetParent;
          const close = [...document.querySelectorAll('button')].find((e) => shown(e) && /^(スキップ|受け取る|閉じる|OK)$/.test((e.innerText || '').trim()));
          if (close) { close.click(); return; }
          const x = [...document.querySelectorAll('button[data-home-fac="rhythm"]')].find((e) => shown(e)); x && x.click(); // 上の「本オープン記念」の札ではなく HOME の入口
        });
        await page.waitForTimeout(700);
      }
      await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 });
      await page.waitForTimeout(800);
      if (rot) await page.evaluate(() => { try { RHYTHM_VIEW_ROTATION.set(90); } catch (e) {} });
      await page.evaluate(() => document.querySelector('[data-rhythm-multi-free]').click());
      await page.waitForTimeout(800);
      await page.evaluate(() => document.querySelector('[data-rhythm-multi-free-create]').click());
      await page.waitForSelector('[data-rhythm-multi-step="matching"]', { timeout: 30000 });
      await page.waitForTimeout(2500);
      const FEW = !!process.env.MULTI_FEW;
      await page.evaluate((few) => { for (const id of (few ? ['erubin', 'kiki'] : ['erubin', 'kiki', 'momosuke'])) { const who = assistantById(id); RHYTHM_MULTI.summon({ masuId: `as:${id}`, assistantId: id, name: who ? who.name : id, level: 1, baseId: '', colors: null }); } }, FEW);
      await page.waitForTimeout(2500);
      if (!FEW) await page.evaluate(() => { for (const id of ['atsu', 'dra', 'erubin', 'kiki']) { const who = assistantById(id); RHYTHM_MULTI.summon({ masuId: `as:${id}`, assistantId: id, name: who ? who.name : id, level: 1, baseId: '', colors: null }); } });
      await page.waitForTimeout(2000);
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `room-${name}.png`) }); }
      await page.evaluate(() => document.querySelector('[data-rhythm-multi-confirm]')?.click());
      await page.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'select', null, { timeout: 20000 });
      await page.waitForTimeout(1500);
      if (SHOT_DIR) { fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `select-${name}.png`) }); }
      const sel = await measureSelect(page);
      check(`${name}: 曲えらびの上に空きが無く、下の難易度の列と曲の一覧が切れない`, sel === '', sel);
      check(`${name}: 助手がいるとき、おまかせの下は「助手・マスモンの希望の曲に」`, await page.evaluate(() => /助手・マスモンの希望の曲に/.test((document.querySelector('[data-rhythm-multi-omakase-note]') || {}).innerText || '')));
      await page.locator('[data-rhythm-multi-omakase]').click({ force: true, timeout: 15000 });
      // 難易度えらび(ready の段)になってから「準備OK」を押す。早く押すと効かず、自分ぬきでライブが始まった
      await page.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'ready' && document.querySelector('[data-rhythm-multi-ready]'), null, { timeout: 90000 });
      await page.waitForTimeout(500);
      // おまかせのときは、呼んだ助手の希望の曲になり、「◯◯の希望の曲にしたよ」と出る(2026-11-10 テスターの要望・社長「マスモンも同じで」)
      const wish = await page.evaluate(() => {
        const v = RHYTHM_MULTI.view(); const w = v.room.wishBy ? v.members.find((m) => m.id === v.room.wishBy) : null;
        const el = document.querySelector('[data-rhythm-multi-wish]'); const drawn = document.querySelector('[data-rhythm-multi-drawn]');
        const r = el && el.getBoundingClientRect(); const box = drawn && drawn.parentElement.getBoundingClientRect();
        return { cpu: !!(w && w.cpu), pickOk: !!(w && w.pick === v.room.songId), text: el ? el.innerText : '', kind: el ? el.getAttribute('data-rhythm-multi-wish') : '', inside: !!(r && box && r.left >= box.left - 1 && r.right <= box.right + 1 && r.top >= box.top - 1 && r.bottom <= box.bottom + 1) };
      });
      check(`${name}: おまかせなら助手の希望の曲になり、「◯◯の希望の曲にしたよ」が曲名の下に出る`, wish.cpu && wish.pickOk && /の希望の曲にしたよ/.test(wish.text) && wish.kind === 'assistant' && wish.inside, JSON.stringify(wish));
      if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `ready-${name}.png`) });
      // 320×568(初代 SE)に切り欠きは無いので、ここだけ時計の帯 20px で測り、すぐ元へ戻す
      if (REFRESH && !rot) { const se = w <= 340 ? { top: 20, bottom: 0, left: 0, right: 0 } : null; if (se) { await setSafeArea(page.context(), page, se); await page.waitForTimeout(400); }
        const bad = await page.evaluate(measureReady, se || sa); if (se) { await setSafeArea(page.context(), page, sa); await page.waitForTimeout(400); } check(`${name}: 難易度えらびの「準備完了」と札が、切り欠きを除いた画面の中に全部見え、見出しの上が二重に空かない`, bad === '', bad); }
      // 実機の高さ(社長の iPhone の写真では、844px の画面のうち使われるのは上から797px。ひと回り小さい機種は762px)と、いちばん長い曲名でも収まるか(2026-12-23)
      if (REFRESH && name === 'tate') { for (const [pw, ph, ps] of [[390, 797, { top: 47, bottom: 34 }], [375, 762, { top: 50, bottom: 34 }]]) {
        await page.setViewportSize({ width: pw, height: ph }); await setSafeArea(page.context(), page, { ...ps, left: 0, right: 0 }); await page.waitForTimeout(500);
        const bad = await page.evaluate(([src, q]) => { const t = document.querySelector('[data-rhythm-multi-drawn]'), was = t && t.textContent; if (!t) return '曲名が無い';
          t.textContent = [...RHYTHM_SONGS].map((x) => rhythmSongFullName(x)).sort((a, b) => b.length - a.length)[0]; const out = (0, eval)(`(${src})`)(q); t.textContent = was; return out; }, [String(measureReady), { ...ps, left: 0, right: 0 }]);
        check(`${name}: 実機の高さ(${pw}×${ph})といちばん長い曲名でも、「準備完了」と難易度の札が全部見える`, bad === '', bad); }
        await page.setViewportSize({ width: w, height: h }); await setSafeArea(page.context(), page, sa); await page.waitForTimeout(500); }
      await page.locator('[data-rhythm-multi-ready]').click({ force: true, timeout: 15000 });
      // ライブが始まり、演奏の画面へ入ったら、自分の結果を知らせる。助手の結果もそこで出る
      await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]'), null, { timeout: 90000 });
      const round = await page.evaluate(() => RHYTHM_MULTI.view().room.round);
      await page.evaluate(([id, kind]) => RHYTHM_MULTI.reportResult(id, { score: 987654, cleared: true, fullCombo: true, allMarvelous: kind === 'am', allExcellent: kind === 'ae', maxCombo: 431, judgments: { MARVELOUS: 400, EXCELLENT: 25, GREAT: 6, GOOD: 0, BAD: 0, MISS: 0 }, fast: 12, slow: 7 }, false, { diffId: 'HELL' }), [round, process.env.FC_KIND || '']);
      for (let i = 0; i < 6; i += 1) {
        if (!(await page.evaluate(() => !!document.querySelector('[data-rhythm-play-area]')))) break;
        await page.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click());
        await page.waitForTimeout(700);
        await page.locator('[data-rhythm-pause-exit]').click({ force: true, timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(1200);
      }
      await page.waitForFunction(() => document.querySelector('[data-rhythm-multi]')?.getAttribute('data-rhythm-multi-step') === 'result', null, { timeout: 40000 });
      // 助手(CPU)の結果がそろうまで待つ(そろうと MVP・育ちの札・友情Lv が出る)
      const all = await page.waitForFunction(() => { const v = RHYTHM_MULTI.view(); return v && v.members.every((m) => m.res && m.res.startId === v.room.round); }, null, { timeout: 60000 }).then(() => true).catch(() => false);
      if (!all) console.log('INFO: ' + await page.evaluate(() => { const v = RHYTHM_MULTI.view(); return JSON.stringify(v.members.map((m) => ({ n: m.name, cpu: !!m.cpu, playing: m.playing, res: !!m.res }))); }));
      check(`${name}: 助手の結果もそろう`, all);
      await page.waitForTimeout(4000);
      if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `result-${name}.png`) });
      if (process.env.DEBUG_GROWTH) console.log('GROWTH ' + await page.evaluate(() => { const g = document.querySelector('[data-rhythm-buddy-growth-list]'); const body = document.querySelector('[data-rhythm-multi-result-body]'); return JSON.stringify({ g: g && [g.clientHeight, g.scrollHeight, getComputedStyle(g).rowGap], kids: g && [...g.children].map((c) => c.offsetHeight), body: body && [body.clientHeight, body.scrollHeight], ul: document.querySelector('[data-rhythm-multi-result-row]')?.parentElement.offsetHeight, chat: document.querySelector('[data-rhythm-multi-result-chat]')?.offsetHeight }); }));
      const res = await measureResult(page);
      check(`${name}: 結果の MVP の枠で顔と難易度が切れない`, res.mvp === '', res.mvp);
      check(`${name}: 定型のあいさつが切れずに並び、🏆・チャットと重ならない`, res.stamps === '', res.stamps);
      check(`${name}: 助手の育ちの札・友情Lv の行がはみ出さず、下の「次へ」も画面の中`, res.growth === '', res.growth);
      // いちばん長い曲名と「連続◯曲目」に固定して、もう一度測る(2026-12-22)。
      //   抽選の曲しだいで通ったり落ちたりしていた: 曲名が3行になる・「連続」の札が付くと上の帯が伸び、下の友情Lv の行が半分隠れた
      await page.evaluate(pinLongest);
      await page.waitForFunction(() => /連続12曲目/.test((document.querySelector('[data-rhythm-multi-results]') || {}).innerText || ''), null, { timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(500);
      if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `result-long-${name}.png`) });
      const head = await page.evaluate(measureHead, rot || w > h);
      check(`${name}: いちばん長い曲名と「連続」でも、横の帯が伸びず、曲名が省略されない`, head.bad === '', head.bad || head.title);
      const long = await measureResult(page);
      check(`${name}: いちばん長い曲名と「連続」でも、MVP の枠・あいさつ・友情Lv・下のボタンが切れない`, !long.mvp && !long.stamps && !long.growth, [long.mvp, long.stamps, long.growth].filter(Boolean).join(' / '));
      await page.close();
    });
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } catch (e) { check('最後まで通る', false, String(e && e.message || e).slice(0, 300)); }
  finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})();
