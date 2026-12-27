// 段2の見本: 段1の本物の画面を開き、会話の場面と終わった後の1枚の形を当てて撮る(本体は変えない)
const http = require('http'), path = require('path'), fs = require('fs');
const root = '/home/user/monhero', R = (p) => require(path.join(root, 'tools', p));
const { chromium } = require('playwright');
const { quietBootSeed, updateNoticeSeed, oneTimeNoticeSeed } = R('boot/quiet-boot-seed'); const { setSafeArea } = R('browser/stable-shot');
const { MIME, STORY_IDS, INTRO_KEYS, seed, toHome, waitFaces, finishTalk } = R('assistant/life-browser-shared');
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const want = (process.argv[3] || 'tate,notch,small,yoko').split(',');
const SIZES = { tate: [390, 844], notch: [390, 844], small: [320, 568], yoko: [844, 390] };
const LINES = [['mua', 'みゅあ', 'ひめちん、今日のおやつ何にする？ あたしはいちごのやつ一択ぢゃん♪', 'happy', 'normal'], ['kiki', 'きき', '私はチョコがいいでつ♪ 半分こしましょうか', 'happy', 'happy'], ['mua', 'みゅあ', 'さすがひめちん、わかってる〜！', 'excited', 'happy']];
const CSS = `
[data-s2] .alu-main>:not(.lfn-panel,.alu-scene){display:none!important}[data-s2]{--lfn-peek:0px!important}
.s2-talk{display:grid;gap:5px;min-height:106px;box-sizing:border-box;align-content:start;padding:11px 14px 12px;border:1px solid #946059;border-radius:12px;background:#241320f2;color:#fff6e6}
.s2-talk .hd{display:flex;justify-content:space-between;align-items:baseline}.s2-talk b{font-size:16px;font-weight:900;color:#ffd977}.s2-talk em{font-style:normal;font-size:12px;font-weight:800;color:#f3d4b9}
.s2-talk p{margin:0;font-size:16px;font-weight:700;line-height:1.55;word-break:auto-phrase;text-wrap:pretty}
.lfn-stage .who.quiet>img{filter:brightness(.78) drop-shadow(0 6px 4px #381a2666)}.lfn-stage .who.say{transform:scale(1.03)}
.s2-photo{position:absolute;z-index:8;left:50%;top:50%;padding:9px 9px 0;background:#fff6e2;border-radius:3px;box-shadow:0 10px 22px #1a0b14aa;transform:translate(-50%,-50%) rotate(-3deg)}
.s2-photo::before{content:"";position:absolute;left:50%;top:-11px;width:84px;height:22px;background:#f1d99acc;transform:translateX(-50%) rotate(1deg)}
.s2-photo .in{position:relative;overflow:hidden}.s2-photo .in>.lfn-stage{position:absolute;inset:0}
.s2-photo span.cap{display:flex;justify-content:space-between;gap:10px;align-items:center;height:38px;font-size:14px;font-weight:900;color:#4b2438;white-space:nowrap}.s2-photo span.cap small{font-size:12px;color:#8a5a55}
.s2-dim{position:absolute;inset:0;z-index:7;background:#2a122066}
.s2-gain{display:flex;justify-content:space-between;align-items:baseline}.s2-gain big{font-size:22px;color:#ffd977;font-weight:900}
.s2-wide .alu-main{display:none!important}.alu.s2-wide .alu-scene.alu-scene.alu-scene{flex:1 1 100%!important}
.s2-bub{position:absolute;z-index:9;width:236px;box-sizing:border-box;padding:10px 14px 12px;border:2px solid #f0c87e;border-radius:14px;background:#2a1524f5;color:#fff6e6;box-shadow:0 4px 8px #180c1899}
.s2-bub b{display:flex;justify-content:space-between;font-size:14px;font-weight:900;color:#ffd977}.s2-bub b em{font-style:normal;font-size:12px;color:#f3d4b9}.s2-bub p{margin:3px 0 0;font-size:15px;font-weight:700;line-height:1.5;word-break:auto-phrase}
.s2-bub::after{content:"";position:absolute;top:34px;width:14px;height:14px;background:#2a1524;border:2px solid #f0c87e;border-width:2px 2px 0 0}
.s2-bub.l::after{right:-9px;transform:rotate(45deg)}.s2-bub.r::after{left:-9px;transform:rotate(225deg)}
.s2-wide .lfn-stage>.row{transform:scale(1.2);transform-origin:50% 100%}.s2-wide .lfn-title{left:12px!important;transform:none!important}
.s2-next{position:absolute!important;z-index:9;right:14px;bottom:12px;width:190px}
`;
const paint = ([kind, L, i, css, notes]) => {
  const f = document.querySelector('[data-lfn="now"]'), scene = f.querySelector('[data-alu-scene]'), stage = f.querySelector('.lfn-stage'), panel = f.querySelector('.lfn-panel'), wide = f.hasAttribute('data-alu-wide');
  document.querySelectorAll('.s2-x').forEach(e => e.remove());
  if (!document.getElementById('s2css')) { const s = document.createElement('style'); s.id = 's2css'; s.textContent = css; document.head.append(s); }
  f.setAttribute('data-s2', kind); const keep = panel.querySelector('style').textContent;
  const plate = (t, c = '', icon = '') => `<button type="button" class="mhg-plate wide ${c}">${icon ? `<img src="images/home-refresh/items/${icon}.webp" alt="">` : ''}<span>${t}</span></button>`;
  const face = (id, e) => { const im = f.querySelector(`[data-lfn-who="${id}"] img`); if (im && im.src.includes('__')) im.src = im.src.replace(/__[a-z]+\./, `__${e}.`); };
  const add = (host, cls, html) => { const d = document.createElement('div'); d.className = `s2-x ${cls}`; d.innerHTML = html; host.append(d); return d; };
  const mark = scene.querySelector('[data-lfn-reward-mark]'); if (mark) mark.style.display = 'none';
  f.querySelector('.alu-top .ti').textContent = kind === 'talk' ? '今のふたり' : '思い出';
  f.classList.toggle('s2-wide', kind === 'talk' && wide);
  if (kind === 'talk') {
    const [id, name, text, a, b] = L[i]; face('mua', a); face('kiki', b);
    stage.querySelectorAll('.who').forEach(w => { w.classList.toggle('say', w.dataset.lfnWho === id); w.classList.toggle('quiet', w.dataset.lfnWho !== id); });
    if (!wide) panel.innerHTML = `<style>${keep}</style><div class="s2-talk"><span class="hd"><b>${name}</b><em>${i + 1} / ${L.length}</em></span><p>${text}</p></div>${plate(i + 1 < L.length ? 'つづき' : '写真に残す', 'pink lfn-go')}`;
    else return { wideTalk: true, name, text, id, last: i + 1 >= L.length };
  } else {
    face('mua', 'happy'); face('kiki', 'wink'); stage.querySelectorAll('.who').forEach(w => w.classList.remove('say', 'quiet'));
    panel.innerHTML = `<style>${keep}</style><div class="lfn-photo"><span class="s2-gain"><b>みゅあときき</b><big>友情 +4</big></span><small>${notes[kind].sub}</small><i><s style="width:${notes[kind].rate}%"></s></i></div>${plate(notes[kind].go, 'pink lfn-go')}<div class="lfn-row">${notes[kind].row.map(([t, ic]) => plate(t, 'thin', ic)).join('')}</div>`;
  }
  return {};
};
const bubble = ({ name, text, id, last }, i, n) => {
  const scene = document.querySelector('[data-alu-scene]'), s = scene.getBoundingClientRect(), w = document.querySelector(`[data-lfn-who="${id}"]`).getBoundingClientRect(), left = w.left + w.width / 2 < s.left + s.width / 2;
  const d = document.createElement('div'); d.className = `s2-x s2-bub ${left ? 'l' : 'r'}`; d.innerHTML = `<b>${name}<em>${i + 1} / ${n}</em></b><p>${text}</p>`; d.style.top = `${Math.max(left ? 68 : 12, w.top - s.top + 4)}px`; d.style.left = left ? `${w.left - s.left - 236 - 14}px` : `${w.right - s.left + 14}px`; scene.append(d);
  const b = document.createElement('button'); b.className = 's2-x mhg-plate pink s2-next'; b.innerHTML = `<span>${last ? '写真に残す' : 'つづき'}</span>`; scene.append(b);
};
const photo = () => {
  const scene = document.querySelector('[data-alu-scene]'), st = scene.querySelector('.lfn-stage'), W = scene.clientWidth, H = scene.clientHeight;
  const w = Math.round(Math.min(W * 0.86, Math.max(236, (H - 38 - 50) * 1.12))), h = Math.min(Math.round(w / 1.12), H - 38 - 46), k = h / H;
  const c = st.cloneNode(true); Object.assign(c.style, { inset: 'auto', left: `${(w - W * k) / 2}px`, top: 0, width: `${W}px`, height: `${H}px`, transform: `scale(${k})`, transformOrigin: '0 0' });
  // 写真の中: 2人を大きく寄せる(絵の幅より写真が広い時も、地の絵で埋まる)
  const z = Math.max(k, w / W); c.style.transform = `scale(${z})`; c.style.left = `${(w - W * z) / 2}px`; c.style.top = `${h - H * z + H * z * 0.02}px`;
  c.querySelectorAll('*').forEach(e => { e.style.animation = 'none'; });
  const d = document.createElement('div'); d.className = 's2-x s2-dim'; const p = document.createElement('div'); p.className = 's2-x s2-photo'; p.innerHTML = `<div class="in" style="width:${w}px;height:${h}px"></div><span class="cap">みゅあときき<small>おやつ屋さん 15:00</small></span>`; p.firstElementChild.append(c); st.querySelectorAll('.row').forEach(e => { e.style.visibility = 'hidden'; }); c.querySelectorAll('.row').forEach(e => { e.style.visibility = 'visible'; }); const t = scene.querySelector('.lfn-title'); if (t) t.style.display = 'none'; scene.append(d, p);
};
const NOTES = { result: { sub: '「友だちの1枚」まで あと 11', rate: 72, go: '家へ戻る', row: [['贈る', 'peer_gift'], ['2人の写真', '']] }, unlock: { sub: '「友だちの1枚」が増えました', rate: 100, go: '写真を開く', row: [['贈る', 'peer_gift'], ['家へ', '']] } };
(async () => {
  const server = http.createServer((q, r) => { const file = path.join(root, decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, '')); if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(r); });
  await new Promise(r => server.listen(0, r)); const browser = await chromium.launch();
  const at = (h) => { const d = new Date(Date.now() + 9 * 3600000); d.setUTCHours(h, 0, 0, 0); return new Date(d.getTime() - 9 * 3600000); };
  await Promise.all(want.map(async (size) => {
    const [width, height] = SIZES[size], ctx = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, reducedMotion: 'reduce' }), page = await ctx.newPage();
    if (size === 'notch') await setSafeArea(ctx, page, { top: 47, bottom: 34 });
    await page.clock.setFixedTime(at(15)); await page.addInitScript(() => { window.__mhSupabaseStubbed = ['assistant_life_friend']; localStorage.setItem('mh_assistant_life_ui_v2', 'true'); window.__mhKeepRoomFold = true; });
    for (const s of [quietBootSeed(), updateNoticeSeed(), oneTimeNoticeSeed()]) await page.addInitScript(s);
    await page.addInitScript(seed, { storyIds: STORY_IDS, introKeys: INTRO_KEYS, life: true, intro: false, bondAll: 40 });
    await page.route(/supabase|functions\/v1/, r => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await toHome(page); await waitFaces(page); await finishTalk(page);
    await page.locator('[data-home-assistant-life]').first().click({ timeout: 20000 }); await page.locator('[data-assistant-life-intro]').waitFor({ state: 'detached', timeout: 8000 }).catch(() => {});
    await page.evaluate(() => { document.documentElement.setAttribute('data-mh-tod', 'day'); const l = ASSISTANT_LIFE_STORE.state.life; ASSISTANT_LIFE_STORE.set({ life: { ...l, groups: [{ ids: ['mua', 'kiki'], doing: 'snack', place: 'cafe' }], solo: {}, watched: [] } }); }); await page.waitForTimeout(1500);
    const snap = async (n) => { await page.waitForFunction(() => [...document.querySelectorAll('[data-alu-scene] img, .lfn-panel img')].every(i => i.complete && i.naturalWidth), null, { timeout: 8000 }).catch(() => {}); await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `${size}-${n}.png`) }); };
    if (process.env.IMA) { await page.locator('[data-assistant-life-today-act="watch"]').click(); await page.locator('[data-assistant-life-scene]').waitFor(); await page.waitForTimeout(3000); await snap('ima'); return ctx.close(); }
    for (let i = 0; i < LINES.length; i++) { const r = await page.evaluate(paint, ['talk', LINES, i, CSS, NOTES]); await page.waitForTimeout(500); if (r.wideTalk) await page.evaluate(`(${bubble})(${JSON.stringify(r)}, ${i}, ${LINES.length})`); await snap(`talk${i + 1}`); }
    for (const k of ['result', 'unlock']) { await page.evaluate(() => { document.querySelectorAll('.lfn-stage .row').forEach(e => { e.style.visibility = ''; }); }); await page.evaluate(paint, [k, LINES, 0, CSS, NOTES]); await page.waitForTimeout(500); await page.evaluate(photo); await snap(k); }
    await ctx.close();
  }));
  await browser.close(); server.close();
})().catch(e => { console.error(e); process.exit(1); });
