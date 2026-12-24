// 「旅の記録」の見本(ゲームには入れない)。node record.js <出力フォルダ>
const fs = require('fs'), path = require('path'), Module = require('module');
const ROOT = process.env.MH_ROOT || path.resolve(__dirname, '..', '..', '..'), OUT = path.resolve(process.argv[2] || __dirname);
process.env.PORT = '8952';
const f = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js'); let s = fs.readFileSync(f, 'utf8').replace(/^#!.*\n/, '');
s = s.slice(0, s.indexOf('(async () => {\n  let playwright')).replace('browser.newPage({ viewport })', 'browser.newPage({ viewport, deviceScaleFactor: 2 })');
const m = new Module(f); m.filename = f; m.paths = Module._nodeModulePaths(path.dirname(f)); m._compile(`${s}\nmodule.exports={serve,boot,playwright:require('playwright')};`, f);
const page1 = ({ land, few }) => {
  document.getElementById('xr')?.remove(); const h = React.createElement, n = (v) => Number(v).toLocaleString();
  // 仮の記録。ほかの数はここから出す: 道のり=1時間4km / 時間のぶん=1回1分10秒 / 曲のぶん=18曲×4周
  const PLAY = [['beat', 'ビート', 70, '18曲', '#a78bfa'], ['success', 'サクセス', 38, '1人そだてた', '#86efac'], ['battle', 'バトル', 14, '2回', '#fca5a5'], ['life', 'ほか', 8, '', '#cbd5e1']];
  const min = PLAY.reduce((a, x) => a + x[2], 0), km = (min / 60 * 4).toFixed(1), byTime = Math.floor(min * 60 / 70), bySong = 72, loops = byTime + bySong, one = quickClearRewards('Normal', 1);
  const heart = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M20 35C6 25 4 18 4 13a8 8 0 0 1 16-3 8 8 0 0 1 16 3c0 5-2 12-16 22z" fill="#f472b6" stroke="#831843" stroke-width="2"/></svg>')}`, it = (k) => `images/home-refresh/items/${k}.webp`;
  const GOT = [[it('breederXp'), one.breederXp * loops], [it('diamond_300'), one.gold * loops], [heart, Math.floor(one.bondXp * loops * 3.5)], [it('rainbow_psyche'), clearPsycheReward('Normal') * loops]];
  const css = `#xr{position:fixed;inset:0;z-index:99999;display:flex;background:var(--mh-bg,#0b1020);color:#fff}#xr .w{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}
  #xr .sc{position:relative;overflow:hidden;border-radius:16px;flex:1 1 0;min-height:150px;background:url(images/story-bg/bq_op_01_field.jpg) 50% 52%/cover;border:1px solid rgba(255,255,255,.14)}#xr .sc img{position:absolute;object-fit:contain}
  #xr .g{display:grid;grid-template-columns:1fr 1fr;gap:6px}#xr .g>div{display:flex;align-items:center;gap:6px;padding:6px 10px}
  #xr .road{position:relative;height:64px;margin:4px 6px 0}#xr .road svg{position:absolute;inset:0;width:100%;height:100%}#xr .road .p{position:absolute;transform:translate(-50%,0);font-size:11px;font-weight:700;white-space:nowrap}
  #xr .seg{display:flex;gap:4px;margin-top:8px}#xr .seg>div{min-width:52px;border-radius:8px;overflow:hidden;background:rgba(0,0,0,.3)}#xr .seg i{display:block;height:44px;background-size:cover;background-position:50% 30%;border-bottom:4px solid}
  #xr .say{display:flex;align-items:center;gap:8px;margin-top:8px}#xr .say p{position:relative;flex:1;background:#fff7e6;color:#3b2a14;border-radius:12px;padding:8px 10px;font-size:13px;font-weight:700;line-height:1.45}
  @media (orientation:landscape){#xr .w{display:grid;grid-template-columns:300px minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}#xr .l{display:flex;flex-direction:column;gap:8px;min-height:0}#xr .r{grid-row:1/3;grid-column:2;overflow:hidden}#xr .mh-screen-head{margin-bottom:6px!important;padding-bottom:2px!important}#xr .sc{min-height:90px}#xr .road{height:56px}#xr .seg i{height:36px}#xr .g>div{padding:4px 8px}}
  @media (orientation:portrait){#xr .l{display:contents}}`;
  const mon = (k, size, left, bottom) => h('img', { key: k, src: `images/monster-body-s/${k}.webp`, style: { width: size, height: size, left: `calc(${left}% - ${size / 2}px)`, bottom } });
  const B = land ? .78 : 1.1, places = [['門', 6], ['風車の丘', 50], ['大岩', 94]], at = 6 + 88 * Math.min(1, km / 12);
  const Rec = h('section', { className: `r ${SCREEN_PANEL_CLASS}` },
    h('div', { className: 'flex items-center justify-between' }, h('h3', { className: 'text-[16px] font-black' }, '旅の記録'), h(ChipButton, {}, '▲ たたむ')),
    h('div', { className: 'flex items-end gap-2' }, h('b', { className: 'font-black tabular-nums leading-none', style: { fontSize: 32, color: '#fde047' } }, km, h('span', { className: 'text-[16px]' }, 'km')), h('span', { className: 'text-[13px] font-bold' }, '歩いて、風車の丘をこえた')),
    h('div', { className: 'road' }, h('svg', { viewBox: '0 0 100 40', preserveAspectRatio: 'none' }, h('path', { d: 'M6 26 C 20 6, 34 40, 50 22 S 80 8, 94 26', fill: 'none', stroke: 'rgba(255,255,255,.25)', strokeWidth: 5, vectorEffect: 'non-scaling-stroke', strokeLinecap: 'round' })),
      h('svg', { viewBox: '0 0 100 40', preserveAspectRatio: 'none', style: { clipPath: `inset(-10px ${100 - at}% -10px 0)` } }, h('path', { d: 'M6 26 C 20 6, 34 40, 50 22 S 80 8, 94 26', fill: 'none', stroke: '#fbbf24', strokeWidth: 5, vectorEffect: 'non-scaling-stroke', strokeLinecap: 'round' })),
      places.map(([t, x]) => h('span', { key: t, className: 'p', style: { left: `${x}%`, bottom: -2 } }, t)), h('img', { src: 'images/monster-icons/face/mocchi.png', alt: '', style: { position: 'absolute', width: 36, height: 36, left: `calc(${at}% - 18px)`, top: -8, objectFit: 'contain' } })),
    h('div', { className: 'seg' }, PLAY.map(([k, t, mi, sub, col]) => h('div', { key: k, style: { flex: `${mi} 1 0` } }, h('i', { style: { backgroundImage: `url(images/home/facility-${k}.webp)`, borderColor: col } }), h('div', { className: 'px-1 py-1 text-center' }, h('div', { className: 'whitespace-nowrap text-[11px] font-black' }, t), h('div', { className: 'whitespace-nowrap text-[11px] font-bold text-slate-300' }, mi >= 60 ? `${Math.floor(mi / 60)}時間${mi % 60}分` : `${mi}分`), h('div', { className: 'whitespace-nowrap text-[10px] font-bold text-slate-400', style: { minHeight: 15 } }, mi > 20 ? sub : ''))))),
    h('div', { className: 'say' }, h('img', { src: 'images/monster-icons/face/mocchi.png', alt: '', style: { width: 44, height: 44, objectFit: 'contain' } }), h('p', { style: JA_LABEL_STYLE }, jaWrap('Monster Hero の 983,210点、丘の上まで聞こえてたよ!'))),
    h('div', { className: 'mt-2 flex flex-wrap justify-between gap-x-3 text-[11px] font-bold text-slate-300' }, h('span', null, `時間で ${byTime}回・曲で ${bySong}回`), h('span', null, 'これまで 遠征12回・148km')));
  const App = h('div', { className: SCREEN_SHELL_CLASS, style: { padding: 12 } }, h(ScreenHead, { title: 'おかえり!', onBack: () => {}, backLabel: 'ホームへ戻る' }), h('div', { className: 'w' },
    h('div', { className: 'l' }, h('div', { className: 'sc' }, few ? [mon('Yggdrasil', 150 * B, 30, 20), mon('Mocchi', 126 * B, 54, 4), mon('Undine', 104 * B, 86, -4), h('span', { key: 'b', className: 'text-[11px] font-black', style: { position: 'absolute', right: 6, bottom: 104 * B + 2, background: 'rgba(8,12,28,.82)', borderRadius: 8, padding: '2px 8px' } }, 'るすばん しずく Lv.31', h('span', { style: { color: '#fde047' } }, ' → 74'))] : [mon('Golem', 130 * B, 34, 24), mon('Tiger', 100 * B, 70, 22), mon('Mocchi', 126 * B, 17, 2), mon('Suezo', 104 * B, 86, 2)]),
      h('div', { className: 'g' }, GOT.map(([src, v]) => h('div', { key: src, className: 'mh-panel-flat rounded-xl border border-white/10 bg-black/30' }, h(GameIcon, { src, size: 28 }), h('b', { className: 'text-[16px] font-black tabular-nums', style: { color: '#fde047' } }, `+${n(v)}`))))),
    Rec, h(PlateButton, { wide: true }, '閉じる')));
  const el = document.createElement('div'); el.id = 'xr'; document.body.appendChild(el); ReactDOM.createRoot(el).render(h(React.Fragment, null, h('style', null, css), App));
};
(async () => { const { serve, boot, playwright } = m.exports, server = await serve(), browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { const { page } = await boot(browser, false); for (const land of [false, true]) { await page.setViewportSize(land ? { width: 844, height: 390 } : { width: 390, height: 844 }); await page.waitForTimeout(500); await page.evaluate(page1, { land }); await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, `10-旅の記録-${land ? '横' : '縦'}.jpg`), type: 'jpeg', quality: 85 });
    console.log(land ? '横' : '縦', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('#xr *')].filter((e) => !e.children.length && e.textContent.trim() && !e.closest('style') && (e.scrollWidth > e.clientWidth + 1 && e.clientWidth || e.getBoundingClientRect().bottom > innerHeight || e.getBoundingClientRect().right > innerWidth)).map((e) => e.textContent.slice(0, 20))))); }
    await page.setViewportSize({ width: 390, height: 844 }); await page.evaluate(page1, { land: false, few: true }); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(OUT, '11-2体の編成とるすばんの子-縦.jpg'), type: 'jpeg', quality: 85 });
  } finally { await browser.close(); server.close(); } })().catch((e) => { console.error(e); process.exit(1); });
