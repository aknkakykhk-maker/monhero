// 比べる1枚を組む(HTML を撮る)。node compose.js
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const FIN = path.resolve(__dirname, '../../../../tools/out/beat-bench/final');
const F = (n) => 'data:image/png;base64,' + fs.readFileSync(path.join(FIN, n + '.png')).toString('base64');
const css = `body{margin:0;background:#f2efe8;color:#1c1630;font-family:'Noto Sans JP','Noto Sans CJK JP',IPAPGothic,sans-serif}
.w{padding:26px 26px 30px;display:inline-block}h1{margin:0 0 4px;font-size:30px;font-weight:900}p.s{margin:0 0 18px;font-size:17px;color:#5a5270}
.r{display:flex;gap:22px;align-items:flex-start}.c h2{margin:0 0 2px;font-size:24px;font-weight:900;display:flex;align-items:center;gap:10px}.c h2 i{font-style:normal;color:#fff;border-radius:6px;padding:1px 13px;font-size:22px}
.c p{margin:0 0 10px;font-size:16px;line-height:1.5;color:#3d3558;min-height:48px}.c img{display:block;border-radius:10px;box-shadow:0 0 0 1px #0003}
.col{flex-direction:column;gap:20px}.col .c p{min-height:0}
.a i{background:#8a5a18}.b i{background:#4b3fa8}.n i{background:#7a7590}`;
const T = {
  n: ['n', 'いま', '本番の見た目'],
  sa: ['a', 'A', 'ジャケットの後ろから円盤石がのぞき、ランクを石に刻む。<br>石の縁の色で、フルコンボなどの達成が分かる'],
  sb: ['b', 'B', '難易度は、演奏画面と同じ6本のレーン。<br>一覧はジャケットを横長の帯で大きく見せる'],
  ra: ['a', 'A', '石の台に、ジャケット・ランクを刻んだ円盤石・相棒が並ぶ。<br>点は金の字'],
  rb: ['b', 'B', '舞台の大画面にジャケット、手前に相棒。<br>判定は、数がそのまま帯の長さになる'],
};
const cell = (t, img, w) => `<div class="c ${t[0]}"><h2><i>${t[1]}</i></h2><p>${t[2]}</p><img src="${img}" width="${w}"></div>`;
const pages = {
  '1-songs-tate390': [`曲えらび(縦390)`, '', [cell(T.n, F('now-songs-tate'), 560), cell(T.sa, F('a-songs-tate'), 560), cell(T.sb, F('b-songs-tate'), 560)], 'r'],
  '2-result-tate390': [`結果(縦390)`, '', [cell(T.n, F('now-result-tate'), 560), cell(T.ra, F('a-result-tate'), 560), cell(T.rb, F('b-result-tate'), 560)], 'r'],
  '3-songs-yoko844': [`曲えらび(横844)`, '', [cell(T.n, F('now-songs-yoko'), 1240), cell(T.sa, F('a-songs-yoko'), 1240), cell(T.sb, F('b-songs-yoko'), 1240)], 'r col'],
  '4-result-yoko844': [`結果(横844)`, '', [cell(T.n, F('now-result-yoko'), 1240), cell(T.ra, F('a-result-yoko'), 1240), cell(T.rb, F('b-result-yoko'), 1240)], 'r col'],
};
if (fs.existsSync(path.join(FIN, 'blade.png'))) pages['5-with-pause-and-play'] = ['先に決まった2つと並べた所', '演奏中の「刃」と、一時停止の金具の板。右の2枚が今回の見本', [cell(['n', '演奏中', '案1「刃」(選び済み・公開はまだ)'], F('blade'), 420), cell(['n', '一時停止', '金具の板(公開が決まった物)'], F('pause'), 420), cell(['a', 'A', '同じ角の形で、面が石'], F('a-songs-tate'), 420), cell(['b', 'B', '一時停止と同じ板をそのまま使う'], F('b-songs-tate'), 420)], 'r'];
(async () => {
  const b = await chromium.launch(); const out = process.argv[2] || path.join(FIN, '..', 'sheets'); fs.mkdirSync(out, { recursive: true });
  for (const [name, [h, s, cells, cls]] of Object.entries(pages)) {
    const p = await b.newPage({ viewport: { width: 2400, height: 1200 } });
    await p.setContent(`<!doctype html><meta charset=utf-8><style>${css}</style><div class="w"><h1>${h}</h1>${s ? `<p class="s">${s}</p>` : '<p class="s" style="margin:0 0 8px"></p>'}<div class="${cls}">${cells.join('')}</div></div>`);
    await p.waitForTimeout(300); await p.locator('.w').screenshot({ path: path.join(out, name + '.png') }); await p.close(); console.log(name);
  }
  await b.close();
})();
