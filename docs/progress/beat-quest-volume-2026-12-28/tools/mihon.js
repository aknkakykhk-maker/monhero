// ビートクエスト専用の音量の見本を、本物の画面に本物の部品を重ねて撮る(作り込みの前。押しても音は変わらない)
//   node docs/progress/beat-quest-volume-2026-12-28/tools/mihon.js [出力の置き場]
const { open, server, path } = require('./lib.js'); const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const MOCK = () => {
  const h = React.createElement, css = document.createElement('style'); css.textContent = `
.bqvol{position:fixed;inset:0;z-index:9990;display:grid;place-items:center;background:rgba(12,9,5,.62);padding:12px max(12px,var(--mh-sa-right,0px)) 12px max(12px,var(--mh-sa-left,0px))}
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
.bqvolb{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 7px;border-radius:12px;border:1px solid #ffffff26;background:#0f172acc;color:#f1f5f9;font:900 10px/1 sans-serif;white-space:nowrap}
.bqvolc{display:grid;gap:8px}.bqvolc .c{display:grid;grid-template-columns:44px minmax(0,1fr) auto;align-items:center;gap:10px;width:100%;min-height:56px;padding:6px 12px;text-align:left}.bqvolc .c img{width:44px;height:36px;object-fit:contain}.bqvolc .c b{font-size:13px}.bqvolc .c span{font-size:11px;font-weight:700;opacity:.85}
.bqvolc .c[data-off]{opacity:.5}
@media (max-height:460px){.bqvolc{grid-template-columns:1fr 1fr}}`; document.head.append(css);
  const ROWS = [['曲', 'お話・地図', 38, 45], ['演奏の曲', '技を選ぶ時・叩く時', 100, 80], ['効果音', '技・ボタン', 34, 60], ['環境音', '風・水の音', 34, 50]];
  window.__vol = (own) => { document.querySelector('.bqvol')?.remove(); if (own === null) return; const el = document.createElement('div'); el.className = 'bqvol'; document.body.append(el);
    ReactDOM.createRoot(el).render(h('div', { className: 'win' }, h('h3', null, 'ビートクエストの音量'), h(SegSwitch, { value: own ? 'own' : 'game', items: [{ id: 'game', label: 'ゲームの設定' }, { id: 'own', label: '専用の音量' }] }),
      h('div', { className: `rows${own ? '' : ' off'}` }, ROWS.map(([n, s, a, b]) => h('div', { key: n, className: 'row' }, h('p', null, n, h('small', null, s), h('strong', null, own ? b : a)), h(VolumeSlider, { label: n, icon: null, value: own ? b : a, onChange: () => {}, gradient: '', thumbRing: '' })))), h('button', { className: 'close' }, '閉じる'))); };
  // 入口のボタン: 頭の札の右(横画面の左)。お話は札が無いので、枠の右上の同じ所
  window.__btn = (where) => { document.querySelectorAll('.bqvolb').forEach((x) => x.remove()); const b = document.createElement('button'); b.className = 'bqvolb'; b.textContent = '音量';
    if (where === 'story') { b.style.cssText = 'position:fixed;z-index:9000;right:max(14px,var(--mh-sa-right,0px));top:16px'; document.body.append(b); return true; }
    const t = [...document.querySelectorAll('[data-beat-quest-battle] button')].find((x) => /^(横画面|縦画面)$/.test(x.innerText.trim())); if (!t) return false; const w = document.createElement('span'); w.style.cssText = 'display:inline-flex;gap:6px'; t.replaceWith(w); w.append(b, t); return true; };
  // ゲームの設定の音量の画面へ「コンテンツごとの音量」
  window.__page = () => { const slab = document.querySelector('[data-audio-stone] .mhs-slab') || document.querySelector('.is-sound .mhs-slab'); if (!slab) return false; const s = document.createElement('section'); s.className = 'mhs-slab'; slab.after(s);
    const L = [['images/ui/beat-quest-logo.webp', 'ビートクエスト', '専用の音量', 1], ['images/home/facility-beat.webp', 'モンヒロビート', '準備中'], ['images/home/facility-success.webp', 'モンヒロサクセス', '準備中'], ['images/home/facility-battle.webp', 'バトル', '準備中']];
    ReactDOM.createRoot(s).render(h(React.Fragment, null, h('h3', null, 'コンテンツごとの音量'), h('div', { className: 'bqvolc' }, L.map(([src, n, st, on]) => on ? h(TapCard, { key: n, className: 'c' }, h('img', { src, alt: '' }), h('b', null, n), h('span', null, st)) : h('div', { key: n, className: 'c', 'data-off': '' }, h('img', { src, alt: '' }), h('b', null, n), h('span', null, st)))))); return true; };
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
    await P.click('[data-rhythm-hub-options]'); await p.waitForTimeout(1200); await shot('0-option'); await press(p, '戻る'); await p.waitForTimeout(700);
    await P.click('[data-rhythm-hub-story]'); await p.waitForSelector('[data-beat-quest-map]'); await P.closeAll(); await p.waitForTimeout(400);
    await ev(() => window.mhBeatQuestPlayStory('bq_ch1_ep5_start')); await p.waitForSelector('[data-event-story]'); for (let i = 0; i < 4; i++) { await p.waitForTimeout(700); await ev(() => { const b = [...document.querySelectorAll('[data-event-story] [data-story-buttons] button')].pop(); if (b) b.click(); else document.querySelector('[data-event-story]').click(); }); }
    await p.waitForTimeout(700); await ev(() => window.__btn('story')); await shot('1-ohanashi'); await ev(() => window.__vol(false)); await shot('1-ohanashi-mado'); await ev(() => { window.__vol(null); document.querySelectorAll('.bqvolb').forEach((x) => x.remove()); });
    for (let i = 0; i < 30 && await p.$('[data-event-story]'); i++) { await ev(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); }); await p.waitForTimeout(200); }
    await ev(() => beatQuestStoryBegin(4, 2, true)); await p.waitForSelector('[data-beat-quest-battle]'); await p.waitForTimeout(3800); console.log(n, '戦いのボタン', await ev(() => window.__btn('battle'))); await shot('1-tatakai'); await ev(() => window.__vol(true)); await shot('1-tatakai-mado');
    })]);
  }));
  await br.close(); process.exit(0);
})().catch((e) => { console.log(e.message.slice(0, 500)); process.exit(1); });
