#!/usr/bin/env node
// 助手の顔が、どの助手・どの表情でもそろって見えるか(2026-12-26 r1226-005 社長「見た目のバランス整えて」)。
//
//   node tools/assistant/face-fit-check.js
//
// 見るもの(どれも元の絵の画素を、ゲームと同じ計算で枠に置いて測る)
//   ① 顔の絵と表の行が1対1(絵を足して表を忘れると、その表情だけ大きさが変わる)
//   ② 耳・帽子・王冠・髪の先を、枠の上で新しく切っていない(元の絵の端で切れている物は除く)
//   ③ 頭の大きさと高さがそろっている / 服の下の切り口が枠の中に見えない
//   ④ 効かせる道がつながっている(CSS・縮めた写し・地の色・表の外の拡大が残っていない)
const fs = require('fs'), path = require('path');
const { load, ROOT, WEB } = require('./face-fit-lib');
const { loadImage, createCanvas } = require('canvas'), sharp = require('sharp');
const loadArt = async (file) => loadImage(await sharp(file).png().toBuffer()); // canvas は webp を読めないので、sharp で開く
let ng = 0;
const check = (name, bad) => { const list = [].concat(bad).filter(Boolean); console.log(`${list.length ? 'NG' : 'OK'}: ${name}${list.length ? ` — ${list.slice(0, 8).join(' / ')}` : ''}`); if (list.length) ng += 1; };
const fit = load();
(async () => {
  const dir = path.join(WEB, 'images/assistant/face');
  const files = fs.readdirSync(dir).filter((f) => /\.(?:png|webp)$/i.test(f)).map((f) => f.replace(/\.\w+$/, ''));
  const faceSrc = (r) => fit.assistantArtFile(`images/assistant/face/${r}.PNG`); // 画面と同じ道
  const rows = Object.entries(fit.FACE_FIT_FACES).flatMap(([w, r]) => Object.keys(r).filter((k) => k !== 'o').map((e) => `${w}_${e}`));
  check(`① 顔の絵 ${files.length}枚に、置き方の行がある`, files.filter((f) => !rows.includes(f)));
  check('① 画面が出す顔の絵の道に、ファイルがある', rows.map(faceSrc).filter((x) => !fs.existsSync(path.join(WEB, x))));
  check('① 表の行に、絵がある', rows.filter((r) => !files.includes(r)));
  check('① アシストカードの絵に、置き方の行がある', fit.cards.map((c) => c.icon).filter((x) => /breeder-icons|assistant\/face/.test(x) && !fit.faceFitOf(x)));

  const srcs = [...rows.map(faceSrc), ...new Set(fit.cards.map((c) => c.icon).filter((x) => /breeder-icons/.test(x)))];
  const cutTop = [], slit = [], side = [], heads = {};
  // 絵の上の端で耳や髪が切れている印(noTopGap)が付いた絵は、上の切れを数えない
  const tight = (src) => { const m = /face\/([a-z]+)_([a-z]+)\./.exec(src), row = m ? fit.FACE_FIT_FACES[m[1]] : null; const o = row ? { ...row.o, ...(row[m[2]][3] || {}) } : {}; return o; };
  for (const src of srcs) {
    const img = await loadArt(path.join(WEB, src.split('?')[0])), N = 200, k = N / Math.max(img.width, img.height);
    const c = createCanvas(N, N), g = c.getContext('2d'); g.drawImage(img, (N - img.width * k) / 2, (N - img.height * k) / 2, img.width * k, img.height * k);
    const d = g.getImageData(0, 0, N, N).data, on = (x, y) => d[(y * N + x) * 4 + 3] > 60;
    const count = (f) => { let n = 0; for (let i = 0; i < N; i += 1) if (f(i)) n += 1; return n; };
    let top = 0; while (top < N && count((x) => on(x, top)) < 2) top += 1;
    for (const small of [false, true]) {
      const f = fit.faceFitOf(src, small), name = `${path.basename(src.split('?')[0])}${small ? '(小)' : ''}`;
      // 上: 元の絵の上の端に触れている物(top 0〜1)は、もともと切れている
      const over = -(f.y + f.s * top / N);
      if (top > 1 && !tight(src).noTopGap && over > (small ? .05 : .012)) cutTop.push(`${name} ${(over * 100).toFixed(1)}%`);
      if (top <= 1 && f.y > .012 && count((x) => on(x, 0)) > N * .12) slit.push(`${name} 上`);
      if (count((x) => on(x, N - 2)) > N * .1 && f.y + f.s < .995) slit.push(`${name} 下 ${((1 - f.y - f.s) * 100).toFixed(1)}%`);
      const cutL = count((y) => on(1, y)) / N, cutR = count((y) => on(N - 2, y)) / N;
      if (cutL > .24 && f.x > .02) slit.push(`${name} 左`);
      if (cutR > .24 && f.x + f.s < .98) slit.push(`${name} 右`);
      if (f.s < .8 || f.s > 2.5) side.push(`${name} ${f.s.toFixed(2)}倍`);
    }
    const m = /face\/([a-z]+)_([a-z]+)\./.exec(src);
    if (m) { const f = fit.faceFitOf(src), [, t, ch] = fit.FACE_FIT_FACES[m[1]][m[2]]; (heads[m[1]] = heads[m[1]] || []).push({ e: m[2], wide: !!tight(src).min && !fit.FACE_FIT_FACES[m[1]].o.min, h: (ch - t) / 100 * f.s, mid: f.y + (t + ch) / 200 * f.s }); }
  }
  check('② 耳・帽子・王冠・髪の先を、枠の上で切っていない', cutTop);
  check('③ 絵の切り口が、枠の中に見えない', slit);
  check('③ 大きさの倍率が範囲の中', side);
  const spread = Object.entries(heads).map(([w, l]) => { const h = l.filter((x) => !x.wide).map((x) => x.h), y = l.map((x) => x.mid); return { w, h: Math.max(...h) / Math.min(...h), y: Math.max(...y) - Math.min(...y), avg: h.reduce((a, b) => a + b) / h.length }; });
  check('③ 同じ助手は、表情を変えても頭の大きさが変わらない(15%まで)', spread.filter((x) => x.h > 1.15).map((x) => `${x.w} ${((x.h - 1) * 100).toFixed(0)}%`));
  check('③ 同じ助手は、表情を変えても頭の高さが変わらない(枠の10%まで)', spread.filter((x) => x.y > .1).map((x) => `${x.w} ${(x.y * 100).toFixed(1)}%`));
  check('③ 枠いっぱいより縮められない表情(腕や集中線が端で切れている)も、頭の大きさが3割増しまで', Object.entries(heads).flatMap(([w, l]) => l.filter((x) => x.wide && x.h > 1.3 * Math.min(...l.map((y) => y.h))).map((x) => `${w}_${x.e}`)));
  const avg = spread.map((x) => x.avg);
  check(`③ 助手どうしの頭の大きさの差が1.4倍まで(${(Math.max(...avg) / Math.min(...avg)).toFixed(2)}倍)`, Math.max(...avg) / Math.min(...avg) > 1.4 ? spread.map((x) => `${x.w} ${x.avg.toFixed(2)}`) : []);

  const css = fit.faceFitCss(), site = fs.readFileSync(path.join(ROOT, 'tools/site-source.html'), 'utf8');
  const part = (f) => fs.readFileSync(path.join(WEB, 'src/parts', f), 'utf8');
  check('④ 顔の絵・縮めた写し・カードの絵の道が、全部 CSS に入っている', [...srcs, ...rows.map((r) => faceSrc(r).replace(/^images\//, 'images/small-art/')).filter((x) => fs.existsSync(path.join(WEB, x))), ...fit.items.map((x) => x.icon).filter((x) => fit.faceFitOf(x))].filter((x) => !css.includes(`[src="${x}"]`)));
  check('④ 置き方の値が数になっている', /NaN|undefined|Infinity/.test(css) ? ['数でない値がある'] : []);
  check('④ 地の色が全員にある', [...new Set([...css.matchAll(/--fg-([a-z]+)/g)].map((m) => m[1]))].filter((n) => !site.includes(`--fg-${n}:`) || !site.includes(`[data-face-bg="${n}"]`)));
  check('④ 縮めた写しを作る3か所も、同じ置き方で描いている', ['42-refresh-b.jsx', '42-refresh-h.jsx', '41-home-refresh-battle.jsx'].filter((f) => !/faceFitDraw\(/.test(part(f))));
  // 2026-12-27: 縦320の手札は枠が狭く、26×26 の箱が 22×26 に潰れて、顔の右が切れ下に隙間が出ていた
  check('④ カードの絵は、狭い枠でも正方形のまま縮む', /const cardIconNode[\s\S]{0,420}faceFitOf\(icon\)\?\{height:'auto',aspectRatio:'1 \/ 1'\}/.test(part('15-dye-and-art.jsx')) ? [] : ['cardIconNode の aspectRatio が無い']);
  check('④ 助手の絵に、表の外の拡大が残っていない(二重に拡大する)', [...part('20-market-notices-help.jsx').matchAll(/^\s+(kiki_icon|mua|atsu\w*|dra\w*|kiki\w*): \{ scale/gm)].map((m) => m[1]));
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK');
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
