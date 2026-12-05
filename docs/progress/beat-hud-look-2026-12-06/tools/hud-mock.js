// 演奏中の表示(HUD・判定の字・コンボ)の見た目の案を、今の画面に重ねて同じ一瞬で撮る(2026-12-06 テンポくん・台帳 r1205-070 追記1)。
// 止め絵のための重ね絵で、ゲームの中身は変えない。案 B・C の「板に描く物」は、見た目だけを DOM で真似して撮る(重さはこの道具では測らない)。
// 使い方(先に node tools/build.js):
//   node docs/progress/beat-canvas-2026-12-05/tools/perf-trace.js.txt --song sheriruth --diff HELL --cpu 1 --draw webgl \
//     --from 60000 --to 70000 --script docs/progress/beat-hud-look-2026-12-06/tools/hud-mock.js --outdir <フォルダ> [--tag tate]
//   判定の字が出た瞬間に動きと毎コマの処理を止めてから、now → A → B → C の順に重ねて撮る。
module.exports = async (page, { arg }) => {
  const outdir = arg('outdir', '.'), tag = arg('tag', 'tate');
  // 判定の字が出た瞬間を待つ(最大 6 秒)
  await page.waitForFunction(() => { const el = document.querySelector('[data-rhythm-judgment-text]'); return el && /MARVELOUS|EXCELLENT|GREAT/.test(el.textContent || '') && el.hasAttribute('data-rhythm-judgment-pop'); }, null, { timeout: 6000, polling: 16 }).catch(() => {});
  const info = await page.evaluate(() => {
    const st = document.createElement('style'); st.id = 'mock-freeze'; st.textContent = '*{animation-play-state:paused!important;transition:none!important}[data-rhythm-judgment-text],[data-rhythm-judgment-text]+small{animation:none!important;opacity:1!important;transform:none!important}'; document.head.appendChild(st);
    window.requestAnimationFrame = () => 0; window.setTimeout = () => 0; window.setInterval = () => 0;   // 毎コマの処理とタイマーを止める(一時停止・タイマーで判定の字が消えるため)
    // 判定の字は判定の瞬間に仕掛けたタイマーで消えるので、止めた瞬間の字と印を控えて、撮る前に戻す
    const j = document.querySelector('[data-rhythm-judgment-text]');
    window.__mockJudge = j ? { text: j.textContent, attrs: [...j.attributes].map(a => [a.name, a.value]), small: j.nextElementSibling ? [j.nextElementSibling.className, j.nextElementSibling.textContent] : null } : null;
    return { judgment: j ? j.textContent : '' };
  });
  await page.waitForTimeout(700);
  const cover = await page.evaluate(() => {
    const area = document.querySelector('[data-rhythm-play-area]');
    const title = [...document.querySelectorAll('*')].find(e => e.children.length === 0 && e.textContent.trim() === 'PAUSE'); let c = title;
    while (c && !(c.getBoundingClientRect().height > innerHeight * .8 && c.getBoundingClientRect().width > innerWidth * .8 && /fixed|absolute/.test(getComputedStyle(c).position))) c = c.parentElement;
    if (c && !c.contains(area)) { c.style.visibility = 'hidden'; return true; } return false;
  });
  console.log('  止め絵の用意: ' + JSON.stringify({ ...info, cover }));
  const shot = async (name) => { await page.evaluate(() => { const m = window.__mockJudge, j = document.querySelector('[data-rhythm-judgment-text]'); if (!m || !j) return; m.attrs.forEach(([k, v]) => j.setAttribute(k, v)); j.textContent = m.text; if (m.small && j.nextElementSibling) { j.nextElementSibling.className = m.small[0]; j.nextElementSibling.textContent = m.small[1]; } }); await page.waitForTimeout(150); await page.screenshot({ path: `${outdir}/${name}-${tag}.png` }); console.log('  撮った: ' + name); };
  await shot('now');

  // ---- 共通: 案の重ね絵を消す ----
  const clear = () => page.evaluate(() => { document.querySelectorAll('[data-mock]').forEach(e => e.remove()); document.querySelectorAll('[data-mock-hidden]').forEach(e => { e.style.display = e.dataset.mockHidden === '-' ? '' : e.dataset.mockHidden; delete e.dataset.mockHidden; }); });

  // ---- 案 A: 左上を2段に・光る影を外す(DOM のまま) ----
  const cssA = `
  [data-rhythm-rank-gauge],[data-rhythm-rank-next],[data-rhythm-score]+small,[data-rhythm-hud-art],[data-rhythm-hud-songline]{display:none!important}
  [data-rhythm-rank]{font-size:16px!important}
  [data-rhythm-hud-left] [data-rhythm-rank]{text-shadow:none!important}
  [data-rhythm-hud-left] div:has(>[data-rhythm-rank]){box-shadow:none!important;width:36px!important;height:36px!important;border-width:2px!important}
  [data-rhythm-score]{font-size:clamp(20px,6.2vw,24px)!important;margin-top:0!important;letter-spacing:.01em;text-shadow:0 2px 0 rgba(2,6,23,.9)!important}
  [data-rhythm-hud-left]>div>div:nth-child(2){margin-top:6px!important;flex-wrap:nowrap!important;max-width:none!important}
  [data-rhythm-hud-left]{max-width:44vw!important}
  [data-rhythm-mode-label]{font-size:11px!important;letter-spacing:.04em!important;color:#a5f3fc!important}
  [data-mock-song]{font-size:11px;font-weight:900;color:#e2e8f0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;text-shadow:0 1px 2px rgba(2,6,23,.95)}
  [data-rhythm-life-track]{height:12px!important;border-color:rgba(255,255,255,.35)!important;box-shadow:0 2px 0 rgba(2,6,23,.9)}
  [data-rhythm-life-track]::after{content:"";position:absolute;inset:0;border-radius:999px;background:repeating-linear-gradient(90deg,transparent 0 calc(10% - 1px),rgba(2,6,23,.75) calc(10% - 1px) 10%)}
  [data-rhythm-life-bar]{background-image:none!important;background-color:#2dd4bf!important}
  [data-rhythm-life-value]{font-size:16px!important;text-shadow:0 2px 0 rgba(2,6,23,.9)!important}
  [data-rhythm-pause]{box-shadow:0 3px 0 rgba(2,6,23,.95)!important;border-color:rgba(255,255,255,.3)!important}
  [data-rhythm-combo]{text-shadow:0 3px 0 rgba(2,6,23,.95)!important;-webkit-text-stroke:1.5px rgba(2,6,23,.85);paint-order:stroke fill}
  [data-rhythm-combo-label]{text-shadow:0 2px 0 rgba(2,6,23,.95)!important;font-size:11px!important}
  [data-rhythm-song-time]{font-size:13px!important;text-shadow:0 2px 0 rgba(2,6,23,.95)!important}
  [data-rhythm-luck-points]{font-size:11px!important}
  `;
  const applyA = (css, extra) => page.evaluate(({ css, extra }) => {
    const st = document.createElement('style'); st.dataset.mock = '1'; st.textContent = css; document.head.appendChild(st);
    const label = document.querySelector('[data-rhythm-mode-label]');
    if (label) { const sp = document.createElement('span'); sp.dataset.mock = '1'; sp.setAttribute('data-mock-song', ''); sp.textContent = 'Sheriruth'; label.parentElement.appendChild(sp); }
    if (extra) (new Function(extra))();
  }, { css, extra });
  await applyA(cssA);
  await shot('A');
  await clear();

  // ---- 案 B: A の見た目 + 判定の字・コンボを板へ(見た目は A と同じ形。板に描く絵を DOM で真似る) ----
  // 板に焼く絵は、光る影(にじみ)を持てないので、ふち取り+下のべた影で作る。A の CSS がその見た目なので、そのまま重ねる。
  // 違いはコンボの段の色の帯(数字の下に細い板。段が上がるほど長い)を足すことだけ
  await applyA(cssA + `
  [data-rhythm-combo-label]{position:relative}
  [data-mock-tierbar]{display:block;height:4px;margin:6px auto 0;border-radius:2px;background:#fde047;box-shadow:0 2px 0 rgba(2,6,23,.9)}
  `, `const box=document.querySelector('[data-rhythm-combo-box]');if(box){const t=Number(box.dataset.comboTier||0);const bar=document.createElement('i');bar.dataset.mock='1';bar.setAttribute('data-mock-tierbar','');bar.style.width=(20+t*14)+'px';box.appendChild(bar);}`);
  await shot('B');
  await clear();

  // ---- 案 C: 道に沿わせる(ライフは道の左のふち・曲の進みは右のふち・上は点数1行。一時停止のほかは全部板) ----
  await page.evaluate(() => {
    const st = document.createElement('style'); st.dataset.mock = '1';
    st.textContent = `[data-rhythm-hud-left],[data-rhythm-life],[data-rhythm-song-clock],[data-rhythm-ability-badge]{visibility:hidden!important}
      [data-rhythm-combo-box]{visibility:hidden!important}`;
    document.head.appendChild(st);
    const area = document.querySelector('[data-rhythm-play-area]'), r = area.getBoundingClientRect();
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.dataset.mock = '1'; svg.setAttribute('width', innerWidth); svg.setAttribute('height', innerHeight);
    svg.style.cssText = 'position:fixed;left:0;top:0;z-index:40;pointer-events:none';
    const X = (b, y) => r.left + r.width * rhythmProjectBoundary(b, y), Y = y => r.top + r.height * y;
    const N = typeof RHYTHM_LANE_COUNT === 'number' ? RHYTHM_LANE_COUNT : 6;
    const edge = (b, y0, y1, out) => { const pts = []; for (let i = 0; i <= 12; i++) { const y = y0 + (y1 - y0) * i / 12; pts.push([X(b, y) + out, Y(y)]); } return pts; };
    const line = (pts, color, w, op = 1) => { const p = document.createElementNS(NS, 'polyline'); p.setAttribute('points', pts.map(q => q.join(',')).join(' ')); p.setAttribute('fill', 'none'); p.setAttribute('stroke', color); p.setAttribute('stroke-width', w); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('opacity', op); svg.appendChild(p); };
    // ライフ: 判定ラインの少し上(y .40〜.78)の左のふちの外側に、太い帯。830/1000 なら下から 83%
    const y0 = .40, y1 = .78, life = (Number(document.querySelector('[data-rhythm-life-value]')?.textContent) || 0) / 1000;
    line(edge(0, y0, y1, -9), 'rgba(2,6,23,.85)', 9);
    line(edge(0, y1 - (y1 - y0) * life, y1, -9), '#2dd4bf', 5);
    for (let i = 1; i < 10; i++) { const y = y1 - (y1 - y0) * i / 10; const x = X(0, y) - 9; const t = document.createElementNS(NS, 'line'); t.setAttribute('x1', x - 3); t.setAttribute('x2', x + 3); t.setAttribute('y1', Y(y)); t.setAttribute('y2', Y(y)); t.setAttribute('stroke', 'rgba(2,6,23,.9)'); t.setAttribute('stroke-width', 1.5); svg.appendChild(t); }
    // 曲の進み: 右のふちの外側に細い帯(上から下へ伸びる)。1:00/2:15
    const prog = 60 / 135;
    line(edge(N, y0, y1, 9), 'rgba(2,6,23,.85)', 7);
    line(edge(N, y0, y0 + (y1 - y0) * prog, 9), '#e2e8f0', 3);
    document.body.appendChild(svg);
    // 字(板に焼く数字の見た目): ライフの数・残り時間を帯の下のはしに、点数は上の左に1行、コンボは判定ラインの上の道の右はし
    const txt = (s, css) => { const d = document.createElement('b'); d.dataset.mock = '1'; d.textContent = s; d.style.cssText = 'position:fixed;z-index:41;pointer-events:none;font-weight:900;line-height:1;font-variant-numeric:tabular-nums;color:#fff;text-shadow:0 2px 0 rgba(2,6,23,.95);-webkit-text-stroke:1px rgba(2,6,23,.8);paint-order:stroke fill;' + css; document.body.appendChild(d); return d; };
    txt((document.querySelector('[data-rhythm-life-value]')?.textContent || ''), `left:${X(0, y1) - 34}px;top:${Y(y1) + 6}px;font-size:13px;color:#99f6e4`);
    txt('♥', `left:${X(0, y0) - 22}px;top:${Y(y0) - 20}px;font-size:14px;color:#fb7185`);
    txt('1:15', `left:${X(N, y1) + 4}px;top:${Y(y1) + 6}px;font-size:13px`);
    txt('G', `left:14px;top:14px;font-size:18px;width:30px;height:30px;border:2px solid #94a3b8;border-radius:999px;display:flex;align-items:center;justify-content:center;color:#cbd5e1;-webkit-text-stroke:0`);
    txt(document.querySelector('[data-rhythm-score]')?.textContent || '0', `left:52px;top:14px;font-size:clamp(20px,6.2vw,24px)`);
    txt('HELL 50 Sheriruth', `left:52px;top:44px;font-size:11px;color:#cbd5e1;-webkit-text-stroke:0;max-width:30vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis`);
    txt('🍀 ' + (document.querySelector('[data-rhythm-luck-points]')?.textContent || ''), `left:52px;top:61px;font-size:11px;color:#d9f99d;-webkit-text-stroke:0`);
    const combo = document.querySelector('[data-rhythm-combo]')?.textContent || '';
    txt(combo, `left:${X(N, .62) - 72}px;top:${Y(.62) - 40}px;font-size:34px;color:#fde68a;width:56px;text-align:right`);
    txt('COMBO', `left:${X(N, .62) - 72}px;top:${Y(.62) - 2}px;font-size:10px;letter-spacing:.2em;color:#fde68a;width:56px;text-align:right`);
  });
  await shot('C');
  await clear();
};
