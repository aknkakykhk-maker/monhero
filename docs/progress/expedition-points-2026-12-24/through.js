// 通しの動画の見本(ゲームには入れない)。
//   node through.js battle            本物のクイックの画面を撮る(力だめしの場面に使う)
//   node through.js [出力フォルダ]     1コマずつ描いて撮り、音と見出しを重ねる  /  THUMB=1 で場面ごとに2枚だけ撮る
const fs = require('fs'), path = require('path'), Module = require('module'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..'), WORK = process.env.WORK || '/tmp/expedition-through', BAT = path.join(WORK, 'battle'), FPS = 30, WORKERS = 4;
const battle = process.argv[2] === 'battle', OUT = path.resolve(battle || !process.argv[2] ? __dirname : process.argv[2]);
process.env.PORT = '8953';
const f = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'); let s = fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '');
s = s.slice(0, s.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
const m = new Module(f); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(`${s}\nmodule.exports={serve,boot,playwright:require('playwright')};`, f);
const { serve, boot, playwright } = m.exports;
// 受け取りの演出と旅の記録は、前の見本の関数をそのまま借りる
const cut = (file, a, b) => { const t = fs.readFileSync(path.join(__dirname, file), 'utf8'), i = t.indexOf(a), j = t.indexOf(b, i); if (i < 0 || j < 0) throw new Error(`${file}: 見つからない`); return t.slice(i, j); };
const fxSrc = cut('return-fx2.js', 'const scene = (', '// 音は全部').replace('const loops = [24, 160, 1234][tier]', 'const loops = __xpParts.LOOPS')
  .replace('Math.round(521.5 * loops)', '__xpParts.TOTAL').replace('window.__fxAt = (t)', 'window.__fxDraw = (t)').replace('window.__fxAt(0)', 'window.__fxDraw(0)');
const recSrc = cut('record.js', 'const page1 = (', '(async () => {');

// 場面: [名前, 長さ秒, 下の見出し]
const SC = [['home0', 1.8, '1 はじめて開いた時(ホームの札から)'], ['first', 3, '1 はじめに「力だめし」へ案内'], ['trial', 4.2, '1 力だめし(自分の編成で3周)'], ['speed', 3, '1 自分の速さが決まる'],
  ['go', 3.6, '2 出発(設定してある勇者モンと供モン)'], ['grow', 3.2, '3 画面を開いている間、いつもたまる'], ['beat', 2.2, '3 モンヒロビート中も同じ速さでたまる'], ['song', 2.4, '3 曲のクリアのぶんは今の量のまま上乗せ'], ['home1', 1.8, '3 ホームの札から受け取りへ'],
  ['get', 4, '4 何に換えるかを選ぶ'], ['alloc', 5.6, '4 絆を分ける(おまかせ / 自由)'], ['fx', 4.7, '4 受け取り(押すと飛ばせる)'], ['rec', 5, '5 旅の記録']];
const TOTAL = SC.reduce((a, x) => a + x[1], 0), startOf = (n) => { let t = 0; for (const x of SC) { if (x[0] === n) return t; t += x[1]; } };

// ---- ページの中 ----
const setup = ({ nBat }) => {
  const h = React.createElement, n = (v) => Math.round(v).toLocaleString(), P = window.__xpParts, cl = (v) => Math.max(0, Math.min(1, v)), p = (t, a, d) => cl((t - a) / d), out = (v) => 1 - (1 - v) ** 3;
  const DOC = '../docs/progress/expedition-points-2026-12-24/', PCT = { a: 5, b: 20, c: 15, d: 20, k: 40 };
  const st = document.createElement('style'); st.textContent = '#tl{position:fixed;inset:0;z-index:99980;background:#000;color:#fff;overflow:hidden}#tl img.s{position:absolute;inset:0;width:390px;height:844px}#fade{position:fixed;inset:0;z-index:100001;background:#0b1512;pointer-events:none}#tap{position:fixed;z-index:100000;width:52px;height:52px;margin:-26px;border-radius:50%;border:3px solid #fff;background:rgba(255,255,255,.35);pointer-events:none}'; document.head.appendChild(st);
  const mkEl = (id) => { const e = document.createElement('div'); e.id = id; document.body.appendChild(e); return e; }, tl = mkEl('tl'), fade = mkEl('fade'), tap = mkEl('tap');
  const stage = (html) => { tl.innerHTML = html; tl.style.display = html ? 'block' : 'none'; };
  const clear = () => { if (window.__xp.root) __xp.hide(); document.getElementById('fx')?.remove(); document.getElementById('xr')?.remove(); stage(''); last = ''; };
  let cur = '', last = '';
  const render = (name, props, key) => { if (last !== key) { last = key; __xp.render(name, props); } };
  // 指の印: 押す所の真ん中へ、押す時刻の前後だけ出す。押している間はボタンを沈める
  const tapAt = (t, at, x, y) => { const v = (t - at) / 420; if (v < -.35 || v > 1) return; tap.style.display = 'block'; tap.style.left = `${x}px`; tap.style.top = `${y}px`; tap.style.opacity = v < 0 ? (v + .35) / .35 * .9 : (1 - v) * .9; tap.style.transform = `scale(${v < 0 ? 1.25 + v * -.4 : 1 + v * .5})`; };
  const tapBtn = (t, at, label) => { const b = [...document.querySelectorAll('.xp button')].filter((x) => x.textContent.trim() === label).pop(); if (!b) return; const r = b.getBoundingClientRect(); b.style.transform = t >= at && t < at + 150 ? 'translateY(4px)' : ''; tapAt(t, at, r.left + r.width / 2, r.top + r.height / 2); };
  const chip = (a, b) => `<div id="chip" style="position:absolute;left:287px;top:110px;width:92px;height:44px;border-radius:16px;border:1px solid rgba(253,224,71,.7);background:#111827;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:17px"><span style="font-size:11px;font-weight:700">${a}</span><b style="font-size:13px;font-weight:900;color:#fde047;font-variant-numeric:tabular-nums">${b}</b></div>`;
  const mon = ([k, size, x, y], extra = '') => `<img data-m="${k}" src="images/monster-body-s/${k}.webp" style="position:absolute;width:${size}px;height:${size}px;left:${x - size / 2}px;top:${y - size}px;object-fit:contain;${extra}">`;
  const bg = 'left:-20px;right:-20px;top:-30px;height:764px;position:absolute;background:url(images/story-bg/bq_op_01_field.jpg) 50% 0/auto 764px', shade = 'position:absolute;inset:0;background:linear-gradient(180deg,transparent 60%,rgba(13,26,22,1) 78%)';
  const css = '.tr{display:flex;flex-direction:column;gap:12px;flex:1;min-height:0}.tr .hero{flex:1 1 0}.lamps{display:flex;gap:14px;justify-content:center}.lamp{width:16px;height:16px;border-radius:50%;border:2px solid #fde047;background:#1b1a2e}.lamp.on{background:#fde047}';
  const Hero = (over) => h('div', { className: 'hero', style: { backgroundImage: 'url(images/story-bg/bq_op_01_field.jpg)' } }, over, h('div', { className: 'mons' }, P.TEAM4.map(([k, s0, x, y]) => { const s1 = s0 * 1.28; return h('img', { key: k, src: `images/monster-body-s/${k}.webp`, alt: '', style: { position: 'absolute', width: s1, height: s1, left: `calc(${x}% - ${s1 / 2}px)`, bottom: y * 2 + 8 } }); })));
  const First = () => h(P.Shell, { title: '遠征', back: 'ホームへ戻る' }, h('style', null, css), h('div', { className: 'tr' }, Hero(null),
    h('section', { className: SCREEN_PANEL_CLASS, style: { textAlign: 'center' } }, h('h3', { className: 'text-[20px] font-black' }, 'はじめに力だめし'), h('p', { className: 'mt-1 text-[13px] font-bold' }, '3周たたかうと、旅の速さが決まる')),
    h(PlateButton, { wide: true }, '力だめしをする ▶'), h(PlateButton, { thin: true, wide: true }, 'あとで')));
  const Speed = ({ v }) => h(P.Shell, { title: '遠征', back: 'ホームへ戻る' }, h('style', null, css), h('div', { className: 'tr' }, Hero(null),
    h('section', { className: SCREEN_PANEL_CLASS, style: { textAlign: 'center' } }, h('div', { className: 'text-[13px] font-bold' }, 'あなたの1周'), h('b', { className: 'font-black tabular-nums', style: { fontSize: 44, lineHeight: 1.15, color: '#fde047' } }, '1', h('span', { className: 'text-[20px]' }, '分'), '12', h('span', { className: 'text-[20px]' }, '秒')),
      h('div', { className: 'mt-1 text-[16px] font-black tabular-nums' }, `1時間で ${Math.round(50 * v)}周ぶん`)),
    h(PlateButton, { wide: true }, '出発 ▶'), h(PlateButton, { thin: true, wide: true }, 'もう一度はかる')));
  const D = {
    home0: { on: () => stage(`<img class="s" src="${DOC}1-ホーム-縦.jpg">${chip('遠征', 'はじめる')}`), at: (t) => { const c = document.getElementById('chip'); c.style.transform = `scale(${1 + .05 * Math.abs(Math.sin(t / 260))})`; tapAt(t, 1300, 333, 132); } },
    first: { at: (t) => { render('node', { node: h(First) }, 'first'); tapBtn(t, 2450, '力だめしをする ▶'); } },
    trial: { on: () => stage(`${Array.from({ length: nBat }, (_, i) => `<img class="s" data-b="${i}" src="/__bat/${String(i).padStart(3, '0')}.jpg" style="opacity:0">`).join('')}<div style="position:absolute;left:0;right:0;top:392px;height:36px;background:#0b1512;border-top:2px solid #b8862f;border-bottom:2px solid #b8862f;display:flex;align-items:center;justify-content:space-between;padding:0 16px"><b style="font-size:16px;font-weight:900">力だめし</b><span id="lamps" style="display:flex;gap:10px"></span><b id="clock" style="font-size:16px;font-weight:900;color:#fde047;font-variant-numeric:tabular-nums"></b></div>`),
      at: (t) => { const i = Math.min(nBat - 1, Math.floor(t / 4200 * nBat)); tl.querySelectorAll('[data-b]').forEach((e) => { e.style.opacity = +e.dataset.b === i ? 1 : 0; }); const sec = Math.round(t / 4200 * 216), k = Math.floor(t / 1330); document.getElementById('clock').textContent = `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
        document.getElementById('lamps').innerHTML = [0, 1, 2].map((j) => `<i style="width:14px;height:14px;border-radius:50%;border:2px solid #fde047;background:${j < k ? '#fde047' : j === k ? '#7c6a1e' : 'transparent'}"></i>`).join(''); } },
    speed: { at: (t) => { const v = out(p(t, 250, 900)); render('node', { node: h(Speed, { v }) }, `speed${Math.round(v * 50)}`); tapBtn(t, 2450, '出発 ▶'); } },
    // 出発: 手前から道の奥へ、1体ずつ小さくなりながら歩いていく
    go: { on: () => stage(`<div style="${bg}"></div><div style="${shade}"></div><div style="position:absolute;left:0;right:0;top:44px;text-align:center;font-size:32px;font-weight:900;text-shadow:0 3px 0 rgba(60,30,10,.7),0 0 10px rgba(40,20,60,.6)" id="ttl">いってらっしゃい!</div>${[['Golem', 206, 128, 470], ['Tiger', 158, 274, 476], ['Mocchi', 206, 86, 586], ['Suezo', 170, 306, 590]].map((m) => mon(m)).join('')}`),
      at: (t) => { const ti = p(t, 100, 300); const tt = document.getElementById('ttl'); tt.style.opacity = ti; tt.style.transform = `scale(${.7 + .3 * out(ti)})`;
        // 道: 門の前 → 右へ曲がる → 左へ → 丘の向こう(画面の座標)
        const path = [[210, 560, 1], [250, 460, .66], [160, 400, .4], [205, 352, .22], [185, 322, .1]];
        ['Golem', 'Tiger', 'Mocchi', 'Suezo'].forEach((k, i) => { const e = tl.querySelector(`[data-m="${k}"]`), v = p(t, 500 + i * 330, 2050), x0 = parseFloat(e.style.left) + parseFloat(e.style.width) / 2, y0 = parseFloat(e.style.top) + parseFloat(e.style.height), pts = [[x0, y0, 1], ...path.slice(1)], q = v * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(q)), r = q - a, L = (j) => pts[a][j] + (pts[a + 1][j] - pts[a][j]) * r, w = v > 0 && v < 1, hop = w ? Math.abs(Math.sin(v * Math.PI * 9)) * 14 * L(2) : Math.abs(Math.sin(t / 160 + i)) * (t < 500 + i * 330 ? 5 : 0);
          e.style.transformOrigin = '50% 100%'; e.style.transform = `translate(${L(0) - x0}px,${L(1) - y0 - hop}px) scale(${L(2)}) rotate(${w ? Math.sin(v * Math.PI * 9) * 4 : 0}deg)`; e.style.opacity = 1 - p(v, .93, .07); e.style.zIndex = Math.round(L(2) * 100); }); } },
    grow: { on: () => stage(`<img class="s" src="${DOC}1-ホーム-縦.jpg">${chip('遠征', '0')}<div id="pt" style="position:absolute;left:110px;top:176px;width:170px;text-align:center;background:rgba(8,12,28,.88);border-radius:12px;padding:8px"><div style="font-size:11px;font-weight:700">遊んだ時間</div><b style="font-size:24px;font-weight:900;color:#fde047;font-variant-numeric:tabular-nums"></b></div>`),
      at: (t) => { const v = p(t, 200, 2700), mi = Math.floor(v * 54); document.querySelector('#chip b').textContent = n(mi * 60 / 72) + '周ぶん'; document.querySelector('#pt b').textContent = `${mi}分`; } },
    beat: { on: () => stage(`<img class="s" src="${DOC}2-曲選び-縦.jpg"><div style="position:absolute;left:0;top:58px;width:360px;height:27px;background:#121a30;display:flex;align-items:center;gap:8px;padding-left:12px;font-size:13px;font-weight:700"><span id="bt"></span></div><div style="position:absolute;inset:86px 0 0;background:rgba(5,8,20,.55)"></div>`),
      at: (t) => { const v = 45 + p(t, 100, 2000) * 75; document.getElementById('bt').innerHTML = `遠征 <b style="color:#fde047;font-weight:900">${n(v)}周ぶん</b>`; } },
    song: { on: () => stage(`<img class="s" src="${DOC}3-曲リザルト-縦.jpg"><div style="position:absolute;inset:0;background:rgba(5,8,20,.72)"></div><div id="row" style="position:absolute;left:18px;top:340px;width:354px;height:68px;box-sizing:border-box;border-radius:16px;border:2px solid #fde047;background:#1b1a2e;display:flex;align-items:center;justify-content:space-between;padding:0 14px"><div><div style="font-size:16px;font-weight:900">遠征</div><div style="font-size:11px;font-weight:700;color:#cbd5e1" id="sum"></div></div><b style="font-size:24px;font-weight:900;color:#fde047">+4周ぶん</b></div>`),
      at: (t) => { const v = p(t, 300, 260), r = document.getElementById('row'); r.style.opacity = v; r.style.transform = `scale(${1 + .12 * (1 - out(v))})`; document.getElementById('sum').textContent = `合計 ${n(120 + 4 * p(t, 700, 400))}周ぶん`; } },
    home1: { on: () => stage(`<img class="s" src="${DOC}1-ホーム-縦.jpg">${chip('遠征', `${P.LOOPS}周ぶん`)}`), at: (t) => { document.getElementById('chip').style.transform = `scale(${1 + .05 * Math.abs(Math.sin(t / 260))})`; tapAt(t, 1300, 333, 132); } },
    get: { at: (t) => { const pol = t < 900 ? 'growth' : t < 1700 ? 'psyche' : t < 2500 ? 'diamond' : 'growth'; render('get', { pol }, pol); tapBtn(t, 850, 'プシュケー'); tapBtn(t, 1650, 'ダイヤ'); tapBtn(t, 2450, '育成'); if (t > 2900) tapBtn(t, 3500, '絆を分ける ▶'); } },
    alloc: { at: (t) => { const st = Math.max(0, Math.min(4, Math.floor((t - 2100) / 420))), k = st * 10, mode = t < 1300 ? 'auto' : 'many', pct = { a: 5, b: [35, 30, 25, 20, 20][st], c: [30, 25, 25, 20, 15][st], d: [30, 30, 25, 25, 20][st], k }; render('alloc', mode === 'auto' ? { mode } : { mode, pct }, mode + st); tapBtn(t, 1250, '自由'); if (t > 4300) tapBtn(t, 5000, '受け取る');
      if (t > 2300 && t < 4100) { const im = [...document.querySelectorAll('.xp .row')].find((r) => /しずく/.test(r.textContent)); const b = im && im.querySelectorAll('button')[1]; if (b) { const r = b.getBoundingClientRect(); for (const at of [2500, 2920, 3340, 3760]) if (t > at - 140 && t < at + 280) tapAt(t, at, r.left + r.width / 2, r.top + r.height / 2); } } } },
    fx: { on: () => { window.__fxScene({ land: false, tier: 2 }); const pl = P.plan(PCT), ids = ['c', 'd', 'a', 'b']; const L = [...document.querySelectorAll('#fx span')].filter((e) => /^Lv\./.test(e.textContent) && e.firstElementChild); L.forEach((e, i) => { const [a, b] = pl[ids[i]]; e.innerHTML = `Lv.${a}<span style="color:#fde047"> → ${b}</span>`; });
        const [a, b] = pl.k; const w = document.createElement('div'); w.id = 'wait'; w.style.cssText = 'position:absolute;left:0;top:0;z-index:0'; w.innerHTML = `${mon(['Undine', 96, 350, 356])}<span id="wl" style="position:absolute;left:236px;top:236px;width:140px;text-align:right;font-size:13px;font-weight:900;white-space:nowrap;opacity:0"><span style="display:inline-block;background:rgba(8,12,28,.82);border-radius:8px;padding:2px 8px">るすばん Lv.${a}<span style="color:#fde047"> → ${b}</span></span></span>`; document.getElementById('fx').appendChild(w); },
      at: (t) => { window.__fxDraw(Math.min(t, 4000)); const u = t - 3300; document.getElementById('wl').style.opacity = p(t, 3300, 220); document.querySelector('#wait img').style.transform = `translateY(${u > 0 && u < 520 ? -Math.abs(Math.sin(u / 520 * Math.PI * 2)) * 24 : 0}px)`; } },
    rec: { on: () => window.__rec({ land: false }), at: () => {} },
  };
  window.__draw = (k, t, dur) => { tap.style.display = 'none'; if (cur !== k) { clear(); cur = k; if (D[k].on) D[k].on(); } D[k].at(t); fade.style.opacity = Math.max(1 - p(t, 0, 160), p(t, dur - 120, 120)); };
};
const SE = (() => { const o = [], a = (sc, ms, k, v) => o.push([k, Math.round(startOf(sc) * 1000 + ms), v]);
  a('home0', 1300, 'se-mb-p-card', .5); a('first', 2450, 'se-mb-p-card', .5); for (const t of [500, 1000, 1700, 2300, 3100, 3700]) a('trial', t, 'se-mb-p-burst', .18); for (const t of [1400, 2800, 4100]) a('trial', t, 'se-mb-p-coin-s', .5);
  a('speed', 250, 'se-mb-p-coins', .4); a('speed', 1100, 'se-lf-like', .6); a('speed', 2450, 'se-mb-p-card', .5); for (let i = 0; i < 8; i++) a('go', 550 + i * 270, 'se-mb-hop', .34 - i * .035); a('song', 300, 'se-mb-p-coin-s', .6); a('home1', 1300, 'se-mb-p-card', .5);
  for (const t of [850, 1650, 2450, 3500]) a('get', t, 'se-mb-p-card', .45); for (const t of [1250, 2500, 2920, 3340, 3760, 5000]) a('alloc', t, 'se-mb-p-card', .45);
  for (const [k, t, v] of [['se-mb-hop', 180, .35], ['se-mb-hop', 420, .35], ['se-mb-hop', 660, .35], ['se-mb-hop', 880, .35], ['se-mb-p-box-put', 1170, .7], ['se-mb-p-cloth', 1360, .5], ['se-mb-p-gather', 1420, .5], ['se-mb-p-cloth', 1650, .6], ['se-rw-happy', 1960, .95], ['se-mb-p-firework', 1980, .35], ['se-mb-p-coins', 2700, .4], ['se-lf-bond', 3020, .7]]) a('fx', t, k, v);
  return o; })();
(async () => { const server = await serve(), browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); fs.mkdirSync(BAT, { recursive: true });
  try {
    if (battle) { const { page } = await boot(browser, true); await page.waitForSelector('[data-quick-anywhere]', { timeout: 20000 }); await page.waitForTimeout(1500); await page.evaluate(() => document.querySelector('[data-quick-anywhere]').click()); await page.waitForTimeout(1200);
      await page.evaluate(() => [...document.querySelectorAll('button')].find((x) => /バトルを見る/.test(x.innerText)).click()); await page.waitForTimeout(600); for (let i = 0; i < 70; i++) await page.screenshot({ path: path.join(BAT, `${String(i).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 85 }); console.log('戦いの画面を撮った'); return; }
    const nBat = fs.readdirSync(BAT).filter((x) => /^\d+\.jpg$/.test(x)).length; if (!nBat) throw new Error('先に node through.js battle');
    const dir = path.join(WORK, 'frames'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    const jobs = []; let fr = 0; for (const [k, d] of SC) { const N = Math.round(d * FPS); for (let i = 0; i < N; i++) jobs.push({ k, t: i * 1000 / FPS, dur: d * 1000, i: fr++ }); }
    const pick = process.env.THUMB ? SC.flatMap(([k, d]) => { const js = jobs.filter((j) => j.k === k); return [.5, .82].map((q) => js[Math.floor(js.length * q)]); }) : jobs;
    const T0 = Date.now();
    await Promise.all(Array.from({ length: WORKERS }, async (_, w) => { const mine = pick.slice(Math.floor(pick.length * w / WORKERS), Math.floor(pick.length * (w + 1) / WORKERS)); if (!mine.length) return;
      const { page, fatal } = await boot(browser, false); await page.route('**/__bat/**', (r) => r.fulfill({ path: path.join(BAT, path.basename(r.request().url())) }));
      await page.evaluate(() => { window.__xpCfg = { loops: 246 }; }); await page.evaluate(fs.readFileSync(path.join(__dirname, 'mock.jsx'), 'utf8')); await page.evaluate(`(()=>{${fxSrc}\nwindow.__fxScene=scene;${recSrc}\nwindow.__rec=page1;})()`); await page.evaluate(setup, { nBat });
      let cur = '', key = ''; for (const j of mine) { await page.evaluate((x) => __draw(x.k, x.t, x.dur), j);
        if (cur !== j.k) { cur = j.k; await page.waitForTimeout(500); await page.waitForFunction(() => [...document.images].filter((i) => i.closest('#tl,#fx,#xr,.xp')).every((i) => i.complete && i.naturalWidth), null, { timeout: 15000 }); await page.waitForTimeout(700); await page.evaluate((x) => __draw(x.k, x.t, x.dur), j); }
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))); await page.screenshot({ path: path.join(dir, `${String(j.i).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 88 }); }
      if (fatal.length) console.log('エラー', fatal.slice(0, 3)); }));
    console.log(`${pick.length}コマ ${Math.round((Date.now() - T0) / 1000)}秒`);
    // 下の見出し(動画の説明。ゲームの画面には出ない)
    const cp = await browser.newPage({ viewport: { width: 390, height: 40 }, deviceScaleFactor: 2 }); for (const [k, , c] of SC) { await cp.setContent(`<body style="margin:0;background:#000;color:#fff;font:700 15px/40px 'Noto Sans CJK JP','Noto Sans JP',sans-serif;text-align:center">${c}</body>`); await cp.screenshot({ path: path.join(WORK, `cap-${k}.png`) }); }
  } finally { await browser.close(); server.close(); }
  if (process.env.THUMB) { const fsx = fs.readdirSync(path.join(WORK, 'frames')).sort(); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...fsx.flatMap((x) => ['-i', path.join(WORK, 'frames', x)]), '-filter_complex', `${fsx.map((_, i) => `[${i}]scale=260:-1[v${i}]`).join(';')};${fsx.map((_, i) => `[v${i}]`).join('')}xstack=inputs=${fsx.length}:layout=${fsx.map((_, i) => `${(i % 9) * 260}_${Math.floor(i / 9) * 563}`).join('|')}`, '-frames:v', '1', '-update', '1', path.join(WORK, 'thumb.jpg')]); console.log(path.join(WORK, 'thumb.jpg')); return; }
  const caps = SC.map(([k]) => path.join(WORK, `cap-${k}.png`)), nC = caps.length;
  const vf = `[0:v]pad=780:1768:0:0:black[b0];` + SC.map(([k, d], i) => `[b${i}][${i + 1}:v]overlay=0:1688:enable='between(t,${startOf(k).toFixed(3)},${(startOf(k) + d - .001).toFixed(3)})'[b${i + 1}]`).join(';') + `;[b${nC}]format=yuv420p[v]`;
  const af = SE.map(([, at, v], i) => `[${i + 1 + nC}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume=${v},adelay=${at}|${at}[s${i}]`).join(';') + `;${SE.map((_, i) => `[s${i}]`).join('')}amix=inputs=${SE.length}:normalize=0,alimiter=limit=0.9,apad[a]`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(WORK, 'frames', '%05d.jpg'), ...caps.flatMap((x) => ['-i', x]), ...SE.flatMap(([k]) => ['-i', path.join(ROOT, 'monster-hero/audio', `${k}.mp3`)]), '-filter_complex', `${vf};${af}`, '-map', '[v]', '-map', '[a]', '-t', String(TOTAL), '-c:v', 'libx264', '-crf', '22', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(OUT, '遠征-通し-縦.mp4')]);
  console.log('できた', TOTAL.toFixed(1), '秒');
})().catch((e) => { console.error(e); process.exit(1); });
