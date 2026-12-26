// ==================== 助手の顔の見え方をそろえる ====================
// 2026-12-26 r1226-005・011 社長「見た目のバランス整えて」。助手の顔は絵ごとに頭の大きさと位置がばらばらなので、
// 1枚ごとに測った「頭の中心・頭の上端(耳や飾りを除く)・あご」から、どの枠でも頭の大きさと高さがそろう置き方を決める。
// 絵そのもの・保存・取引には触らない(出し方だけ)。助手・表情・アシストカードの絵を足したら、下の表に1行足す。
//   効かせ方は2つ
//   ① <img src="…/face/…">      … faceFitCss() が作る CSS を起動時に1回差しこむ(絵の道が合えば、どの画面でも効く)
//   ② 縮めた写し(canvas・blob)を作る所 … faceFitDraw() で、この置き方のまま写しを描く(rfbSmall・rflPic・ShrunkArt)
//   着替えの服(…/assistant/<服>/face/)は、もともと頭の大きさがそろっているので表に入れない。
//   地の2色は tools/site-source.html の --fg-<名前>(1か所)。
//
// 数字は [頭の中心x, 頭の上端, あご]。絵を正方形に収めた時の100分率。o は助手ごとの止め方:
//   h 頭の高さの目標 / max・min 大きさの上限と下限 / orn 耳や飾りの先(枠の中へ入れる) / dy 下げる量
//   free 下に切り口が無い / noTopGap 絵の上の端で髪や耳が切れている(上に隙間を作らない)
//   min:1 は、上げた腕や集中線が絵の左右の端でまっすぐ切れている表情。縮めると切り口が枠の中に見えるので、枠いっぱいより小さくしない
const FACE_FIT_FACES = {
  myua: { o:{ noTopGap:1, max:1.06 }, normal:[49.5,24,83], happy:[50.5,24,80.5], wink:[49.5,24,82], surprise:[49.5,24,82], troubled:[49.5,26,82], angry:[50,24,82], crying:[49.5,24,82], excited:[50,26,80], sleep:[48,23,77] },
  kiki: { o:{ orn:0, max:1.04 }, normal:[49,23,79,{ noTopGap:1 }], happy:[51,25,79], wink:[50,24,78], surprise:[50,25,79], troubled:[50,24,80], angry:[49.5,23,79], crying:[51,25,79], excited:[50,25,80], sleep:[48,20,76,{ noTopGap:1 }] },
  momosuke: { o:{ max:1, min:1, dy:.02 }, normal:[49,14,76], happy:[50,15,77], wink:[50,15,76], surprise:[49,16,76], troubled:[49,16,76], angry:[50,14,78], crying:[49,14,77], excited:[50,15,76], sleep:[50,15,73] },
  dra: { o:{ free:1, h:.70 }, normal:[50,22,97], happy:[51,22,97], wink:[50,22,97], surprise:[51,22,97], troubled:[50,22,97], angry:[50,22,97], crying:[50,22,97], excited:[50,22,97] },
  atsu: { o:{ h:.665 }, normal:[45,14,77], happy:[49,13,76], wink:[50,12,77], surprise:[50,16,78], troubled:[42,12,76], angry:[47,13,77], crying:[48,13,80], excited:[43,18,80], sleep:[46,12,75] },
  kyuko: { o:{}, normal:[50,10,78], happy:[47,2,81], wink:[48,1,81], surprise:[50,11,82], troubled:[46,10,82], angry:[51,1,80], crying:[48,1,81], excited:[45,8,83,{ min:1, noTopGap:1 }], sleep:[48,9,76] },
  sorashido: { o:{ h:.695 }, normal:[51,10,79], happy:[52,13,80], wink:[50,13,79], surprise:[52,13,80], troubled:[49,7,80,{ min:1 }], angry:[52,6,80,{ min:1 }], crying:[50,6,81,{ min:1 }], excited:[47,10,82,{ min:1 }], sleep:[52,15,81] },
  erubin: { o:{ h:.76 }, normal:[50,7,88], happy:[49,15,89], wink:[49,14,82], surprise:[52,14,88], troubled:[50,14,89], angry:[48,3,93], crying:[50,3,93,{ min:1, noTopGap:1 }], excited:[50,5,92] },
};
// アシストカードとプロフィールの絵(images/breeder-icons/)。a は絵の縦÷横(正方形は書かない)
const FACE_FIT_CARDS = {
  kiki:[50.5,31,54,{ orn:17.5, max:2.1, a:1024 / 1536 }], poltz:[50,16,83,{ orn:1 }], melopanman:[51,20,92,{ min:1.05, max:1.05, dy:.048 }],
  mua:[51,14,85,{ min:1, max:1, noTopGap:1 }], atsu:[48,12,76,{}], dra:[50,12,97,{ free:1, h:.76 }],
  nicolao:[46,2,92,{ min:1, max:1, noTopGap:1 }], cadmium:[49,5,103,{ h:.9 }], myaru:[46,2,95,{ min:1, max:1, noTopGap:1 }],
};
const FACE_FIT_SMALL_PX = 40; // これより小さい枠は、頭をひとまわり大きくする
const faceFitSmall = (px) => Number(px) < FACE_FIT_SMALL_PX;
// { s 枠を1とした絵の大きさ, x・y 絵の左上(枠を1とした位置), a 絵の縦÷横, ground 地の色の名前 }
const faceFitPlace = ([cx, top, chin, extra], base, small) => {
  const o = { ...(base || {}), ...(extra || {}) };
  let s = (o.h ? o.h * (small ? 1.15 : 1) : small ? .76 : .655) / ((chin - top) / 100);
  s = o.max ? Math.min(s, o.max * (small ? 1.14 : 1)) : s;
  if (o.min) s = Math.max(s, o.min);
  if (!o.max) s = Math.min(s, small ? 1.2 : 1.06);
  let x = .5 - cx / 100 * s, y = .515 - (top + chin) / 200 * s;
  if (o.orn != null) y = Math.max(y, (small ? -.04 : .02) - o.orn / 100 * s); // 耳・飾りの先を枠の中へ
  if (!o.free) y = Math.max(y, 1 - s);                                        // 服の下の切り口を見せない
  if (o.noTopGap) y = Math.min(y, 0);
  if (o.dy && !small) y += o.dy;
  if (s >= 1) x = Math.min(0, Math.max(1 - s, x));
  return { s, x, y, a: o.a || 1 };
};
// 絵の道 → 置き方。表に無い絵(着替え・モンスター)は null = 今までどおり
const faceFitOf = (src, small = false) => {
  const m = /(?:^|\/)(assistant\/face|breeder-icons)\/([a-z]+)(?:_([a-z]+))?\.(?:png|webp)(?:[?#]|$)/i.exec(typeof src === 'string' ? src : '');
  if (!m) return null;
  const who = FACE_FIT_FACES[m[2]], card = m[1] === 'breeder-icons' && !m[3] ? FACE_FIT_CARDS[m[2]] : null;
  const row = card || (who && m[3] && m[3] !== 'o' ? who[m[3]] : null);
  return row ? { ...faceFitPlace(row, card ? null : who.o, small), ground: m[2] } : null;
};
// アシストカード編成の絵の窓: 丸にせず、窓いっぱいに地の2色を敷いて人物を置く(2026-12-26 r1226-011)。
// 絵の端で髪や腕がまっすぐ切れている物は、切り口だけを地の色へなじませる(fade)。CSS は 42-refresh-c.jsx
//   sides … 絵の左右の端 / path … 絵の途中に切り口がある物の、見せる所の形(100×100・ふちをぼかす。ニコラオは右の髪と左の首もと)
//   edge … 集中線が左の端で切れている物は、切り口が窓の端に来るように寄せる
const FACE_FIT_WINDOW = { nicolao:{ path:'M-30 -30H130V33H81.5V130H30.5V71L26.5 63.5H-30Z' }, sorashido:{ edge:'flex-start' }, mua:{ sides:1 }, atsu:{ sides:1 }, momosuke:{ sides:1 }, melopanman:{ sides:1 } };
const faceWindowFade = (w) => w.sides ? 'linear-gradient(90deg,#0000,#000 9%,#000 91%,#0000)'
  : w.path ? `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><filter id="b" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2"/></filter><path d="${w.path}" filter="url(#b)"/></svg>`)}") 0 0/100% 100% no-repeat` : undefined;
const faceWindowStyle = (icon) => { const f = faceFitOf(icon), w = f && FACE_FIT_WINDOW[f.ground] || {}; return f ? { '--face-window': `var(--fg-${f.ground})`, '--face-ground': 'none', '--face-edge': w.edge, '--face-fade': faceWindowFade(w) } : undefined; };
// 縮めた写しを作る所で、正方形(一辺 n)の canvas に描く
const faceFitDraw = (ctx, image, n, f) => ctx.drawImage(image, f.x * n, (f.y + f.s * (1 - f.a) / 2) * n, f.s * n, f.s * f.a * n);
// 写しの一辺。出す大きさ goal まで。元の絵より細かくはしない
const faceFitSide = (image, goal, f) => Math.max(1, Math.round(Math.min(goal, image.naturalWidth / f.s)));
// 閉じた目の線のように、顔の絵の上に同じ大きさで重ねる物を、顔と同じだけ動かす
const faceFitOverStyle = (src, w, h) => { const f = faceFitOf(src, faceFitSmall(w + 4)); return f ? { transform: `translate(${f.x * w}px,${f.y * h}px) scale(${f.s})`, transformOrigin: '0 0' } : null; };
// ① の CSS。<img> の中身は枠の外へ出し、同じ絵を背景として置き直す(角丸・ふち・影は <img> の物がそのまま効く)
const faceFitCss = () => {
  const urls = new Set();
  const add = (src) => { if (faceFitOf(src)) { urls.add(src); urls.add(mhSmallArt(src)); } };
  // 顔の道は、画面と同じ assistantArtFile を通す(絵の形式を替えても、CSS の道がずれない)
  const file = (p) => (typeof assistantArtFile === 'function' ? assistantArtFile(p) : p);
  for (const who of typeof ASSISTANTS !== 'undefined' ? ASSISTANTS : []) for (const e of Object.keys(FACE_FIT_FACES[who.imagePrefix] || {})) if (e !== 'o') add(file(`${who.imageDir}/face/${who.imagePrefix}_${e}.PNG`));
  for (const list of [typeof BREEDER_MARKET_ITEMS !== 'undefined' ? BREEDER_MARKET_ITEMS : [], typeof TEACHING_CARDS !== 'undefined' ? TEACHING_CARDS : []]) for (const it of list) if (it) add(it.icon);
  const pct = (v) => `${Math.round(v * 1e4) / 100}%`;
  const at = (gap, room) => pct(Math.abs(room) < .003 ? 0 : gap / room); // 背景の位置の%は「余り」に対する割合
  const back = (src, small) => {
    const f = faceFitOf(src, small), s = Math.abs(f.s - 1) < .004 ? (f.x || f.y ? 1.004 : 1) : f.s;
    return `background:url("${src}") ${at(f.x, 1 - s)} ${at(f.y + s * (1 - f.a) / 2, 1 - s * f.a)}/${pct(s)} auto no-repeat,var(--face-ground,var(--fg-${f.ground}))!important`;
  };
  // 40px 未満の枠: 大きさを知っている部品は data-face-small を付ける。大きさをクラスで書いてある <img> は、そのクラスで拾う
  const tiny = `:is([data-face-small],${['h-5', 'h-6', 'h-7', 'h-8', 'h-9', 'h-[34px]', 'h-[36px]', 'h-[38px]'].map((c) => `[class~="${c}"]`).join(',')})`;
  return [...urls].map((src) => {
    const pick = `html img[src][src="${src}"]:not([data-story-secret])`;
    return `${pick}{object-position:9999px 9999px!important;${back(src, false)}}${pick}${tiny}{${back(src, true)}}`;
  }).join('\n');
};
if (typeof document !== 'undefined' && document.head && !document.getElementById('mh-face-fit')) {
  const tag = document.createElement('style'); tag.id = 'mh-face-fit'; tag.textContent = faceFitCss(); document.head.appendChild(tag);
}
