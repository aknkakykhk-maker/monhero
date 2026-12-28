// ビートクエスト専用の音量の見本を、本物の画面に本物の部品を重ねて撮る(作り込みの前。押しても音は変わらない)
//   node docs/progress/beat-quest-volume-2026-12-28/tools/mihon.js [出力の置き場]
const { open, server, path } = require('./lib.js'); const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const MOCK = () => {
  const h = React.createElement, css = document.createElement('style'); css.textContent = `
.bqvol{position:fixed;inset:0;z-index:99990;display:grid;place-items:center;background:rgba(12,9,5,.62);padding:12px max(12px,var(--mh-sa-right,0px)) 12px max(12px,var(--mh-sa-left,0px))}
.bqvol .win{width:100%;max-width:390px;max-height:100%;display:flex;flex-direction:column;box-sizing:border-box;padding:6px 8px 8px;color:#fff4db;border:20px solid transparent;border-image:url('images/ui/beat-quest-battle/battle-command-desk.png') 28 fill/20px;filter:drop-shadow(0 6px 10px #0009)}
.bqvol h3{margin:0 0 8px;text-align:center;font:900 16px/1.3 "Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif;color:#ffe9b8}
.bqvol .rows{display:grid;gap:4px 16px;margin:10px 0 8px;min-height:0;overflow:auto}
.bqvol .row p{display:flex;align-items:baseline;gap:8px;margin:0;font-size:13px;font-weight:900}.bqvol .row small{font-size:11px;font-weight:700;color:#d8c49b}.bqvol .row strong{margin-left:auto;font-size:20px;line-height:1.1;font-variant-numeric:tabular-nums}
.bqvol .row>div>div:first-child,.bqvol .row [data-volume-value]{display:none}
.bqvol .row button{border-radius:12px;background:#2f4a3a;border:1px solid #7c6a3f;color:#ffedc1}
.bqvol .row [role=slider]>div{background:#1c140b;border-color:#6d5733}.bqvol .row [role=slider]>div>div:first-child{background:#d9a83c}.bqvol .row [role=slider]>div>div:last-child{border-color:#d9a83c;box-shadow:none}
.bqvol .rows.off{opacity:.5;pointer-events:none}
.bqvol .close{min-height:48px;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn-act.png') 32 fill/16px/0 stretch;background:none;color:#ffedc1;font:900 13px/1 sans-serif}
.bqvol .mhg-seg button{white-space:nowrap}
@media (max-height:460px){.bqvol .win{max-width:640px}.bqvol .rows{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.bqvol h3{margin-bottom:4px}.bqvol .close{align-self:center;min-width:220px}}
button.bqvolb:not(.story){margin-left:auto;margin-right:6px}
@media (max-width:359px){header:has(>.bqvolb){gap:4px!important}header:has(>.bqvolb)>button{padding-left:8px!important;padding-right:8px!important;margin-right:0!important;white-space:nowrap}header:has(>.bqvolb)>:is(h1,h2,b,strong){font-size:16px!important;white-space:nowrap}.bqvol .mhg-seg button{font-size:11px;padding:0 4px}}
.bqvolc{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.bqvolc .big{grid-column:1/-1;position:relative;display:block;width:100%;height:112px;padding:0!important;overflow:hidden;border-radius:14px;text-align:left}
.bqvolc .big>img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%}.bqvolc .big>img.logo{position:absolute;left:10px;top:8px;height:46px;width:auto;filter:drop-shadow(0 2px 4px #000a)}
.bqvolc .big>span{position:absolute;left:0;right:0;bottom:0;display:flex;align-items:center;justify-content:space-between;padding:8px 32px 8px 12px;background:rgba(8,20,18,.82);font-size:13px;font-weight:900;color:#fff4db}.bqvolc .big>span b{color:#ffd76a}
.bqvolc .s{min-width:0;text-align:center;font-size:11px;font-weight:700}.bqvolc .s img{display:block;width:100%;height:56px;object-fit:cover;border-radius:12px;filter:grayscale(.8) brightness(.6)}.bqvolc .s b{display:block;margin-top:4px;white-space:nowrap}.bqvolc .s small{font-size:10px;opacity:.8}
@media (max-height:460px){.bqvolc .s b{font-size:10px;letter-spacing:-.04em}}`; document.head.append(css);
  const ROWS = [['曲', 'お話・地図', 38, 45], ['演奏の曲', '技を選ぶ時・叩く時', 100, 80], ['効果音', '技・ボタン', 34, 60], ['環境音', '風・水の音', 34, 50]];
  window.__vol = (own) => { document.querySelector('.bqvol')?.remove(); if (own === null) return; const el = document.createElement('div'); el.className = 'bqvol'; document.body.append(el);
    ReactDOM.createRoot(el).render(h('div', { className: 'win' }, h('h3', null, 'ビートクエストの音量'), h(SegSwitch, { value: own ? 'own' : 'game', items: [{ id: 'game', label: 'ゲームに合わせる' }, { id: 'own', label: '専用にする' }] }),
      h('div', { className: `rows${own ? '' : ' off'}` }, ROWS.map(([n, s, a, b]) => h('div', { key: n, className: 'row' }, h('p', null, n, h('small', null, s), h('strong', null, own ? b : a)), h(VolumeSlider, { label: n, icon: null, value: own ? b : a, onChange: () => {}, gradient: '', thumbRing: '' })))), h('button', { className: 'close' }, '閉じる'))); };
  // 入口のボタン。戦い … 隣の「横画面」と同じ板の写し / オプション … 隣の「大きく見る」と同じ板の写し / お話 … 下の窓の「スキップ」の隣に、同じ板の写し(絵と文に重ねない)
  window.__btn = (where) => { document.querySelectorAll('.bqvolb').forEach((x) => x.remove());
    if (where === 'story') { const t = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test(x.innerText.trim())); if (!t) return false; const c = t.cloneNode(true); c.textContent = '音量'; c.classList.add('bqvolb', 'story'); t.after(c); const g = t.parentElement; g.style.setProperty('display', 'grid', 'important'); g.style.setProperty('grid-template-columns', 'minmax(92px,.8fr) minmax(72px,.6fr) minmax(0,2fr)', 'important'); [t, c].forEach((x) => { x.style.minWidth = 0; x.style.paddingLeft = x.style.paddingRight = 0; x.style.whiteSpace = 'nowrap'; }); return true; }
    const t = where === 'option' ? document.querySelector('[data-rhythm-option-preview-open]') : document.querySelector('[data-beat-quest] [data-rhythm-orientation-toggle],[data-beat-quest-battle] [data-rhythm-orientation-toggle]'); if (!t) return false;
    const c = t.cloneNode(true); ['data-rhythm-option-preview-open', 'data-rhythm-orientation-toggle'].forEach((k) => where === 'option' && c.removeAttribute(k)); (c.querySelector('span') || c).textContent = '音量'; c.classList.add('bqvolb');
    const box = where === 'option' ? t : t.parentNode; if (where === 'option') { box.before(c); return true; } const w = box.cloneNode(false), row = document.createElement('div'); w.append(c); row.className = 'bqvolb'; row.style.cssText = 'display:flex;gap:4px;flex:none'; box.before(row); row.append(w, box); if (innerWidth < 360) { const y = row.getBoundingClientRect().top; [...document.querySelectorAll('h1,h2,h3,b,strong,span,p,div')].filter((x) => x.textContent.trim() === 'ビートクエスト' && Math.abs(x.getBoundingClientRect().top - y) < 40).forEach((x) => { x.style.visibility = 'hidden'; }); } return true; };
  // ゲームの設定の音量の画面へ「コンテンツごとの音量」
  window.__page = () => { const slab = document.querySelector('[data-audio-stone] .mhs-slab') || document.querySelector('.is-sound .mhs-slab'); if (!slab) return false; const s = document.createElement('section'); s.className = 'mhs-slab'; slab.after(s);
    const L = [['beat', 'モンヒロビート'], ['success', 'モンヒロサクセス'], ['battle', 'バトル']];
    ReactDOM.createRoot(s).render(h(React.Fragment, null, h('h3', null, 'コンテンツごとの音量'), h('div', { className: 'bqvolc' }, h(TapCard, { className: 'big' }, h('img', { className: 'bg', src: 'images/story-bg/bq_windmill_hill.webp', alt: '' }), h('img', { className: 'logo', src: 'images/ui/beat-quest-logo.webp', alt: 'ビートクエスト' }), h('span', null, '今の音量', h('b', null, 'ゲームに合わせる'))),
      L.map(([k, n]) => h('div', { key: k, className: 's' }, h('img', { src: `images/home/facility-${k}.webp`, alt: '' }), h('b', null, n), h('small', null, '準備中')))))); return true; };
};
const press = (page, re) => page.evaluate((s) => { const r = new RegExp(s), b = [...document.querySelectorAll('button')].filter((x) => x.getClientRects().length && r.test((x.innerText || '').trim())).pop(); if (b) b.click(); return !!b; }, re);
(async () => {
  await new Promise((k) => server.listen(0, k)); const br = await require('playwright').chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all([[390, 844], [320, 568], [844, 390]].map(async (z) => {
    const part = async (f) => {
    const P = await open(br, z), p = P.page, n = z.join('x'), shot = async (k) => { await p.waitForTimeout(450); await p.screenshot({ path: path.join(OUT, `${k}-${n}.png`) }); }, ev = (f, a) => p.evaluate(f, a); await ev(MOCK);
      await f(P, p, n, shot, ev); await p.close(); };
    await Promise.all([part(async (P, p, n, shot, ev) => {
    await press(p, '^設定'); await p.waitForTimeout(600); await press(p, '^閉じる$'); await p.waitForTimeout(300); await press(p, '音量設定'); await p.waitForTimeout(600); await press(p, '^閉じる$'); await p.waitForTimeout(300);
    console.log(n, '設定の音量の画面', await ev(() => window.__page())); await shot('2-settei'); await ev(() => document.querySelector('.bqvolc')?.scrollIntoView({ block: 'center' })); await shot('2-settei-shita'); await ev(() => window.__vol(true)); await shot('2-settei-mado'); await ev(() => window.__vol(null));
    }), part(async (P, p, n, shot, ev) => {
    await P.click('[data-home-fac="rhythm"]'); await p.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await P.closeAll(); await P.click('[data-rhythm-mode-hub]'); await p.waitForSelector('[data-rhythm-hub]'); await P.closeAll();
    await P.click('[data-rhythm-hub-options]'); await p.waitForTimeout(1200); console.log(n, 'オプションのボタン', await ev(() => window.__btn('option'))); await shot('0-option'); await ev(() => window.__vol(false)); await shot('0-option-mado'); await ev(() => window.__vol(null)); await press(p, '戻る'); await p.waitForTimeout(700);
    await P.click('[data-rhythm-hub-story]'); await p.waitForSelector('[data-beat-quest-map]'); await P.closeAll(); await p.waitForTimeout(400);
    await ev(() => window.mhBeatQuestPlayStory('bq_ch1_ep5_start')); await p.waitForSelector('[data-event-story]'); for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); await ev(() => { const b = [...document.querySelectorAll('[data-event-story] [data-story-buttons] button')].pop(); if (b) b.click(); else document.querySelector('[data-event-story]').click(); }); }
    await p.waitForTimeout(700); await ev(() => window.__btn('story')); await shot('1-ohanashi'); await ev(() => window.__vol(false)); await shot('1-ohanashi-mado'); await ev(() => { window.__vol(null); document.querySelectorAll('.bqvolb').forEach((x) => x.remove()); });
    for (let i = 0; i < 30 && await p.$('[data-event-story]'); i++) { await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await p.waitForTimeout(200); }
    await ev(() => beatQuestStoryBegin(4, 2, true)); await p.waitForSelector('[data-beat-quest-battle]'); await p.waitForTimeout(3800); for (let i = 0, off = 0; i < 40 && off < 8; i++) { off = await ev(() => { const c = document.querySelector('[data-beat-quest-coach]'); if (c) (c.querySelector('button') || c).click(); return !!c; }) ? 0 : off + 1; await p.waitForTimeout(250); } console.log(n, '戦いのボタン', await ev(() => window.__btn('battle'))); await shot('1-tatakai'); await ev(() => window.__vol(true)); await shot('1-tatakai-mado');
    })]);
  }));
  await br.close(); process.exit(0);
})().catch((e) => { console.log(e.message.slice(0, 500)); process.exit(1); });
