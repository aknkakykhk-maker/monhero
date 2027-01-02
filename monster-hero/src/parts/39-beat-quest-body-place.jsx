// ── ビートクエストの全身の姿の置き方(社長 r1226-849「ライガーが相変わらずセンターずれしてる 尻尾も見切れちゃってる」) ──
// 決まりは2つだけ。場面ごとに左右へずらさない・装備を着けた時だけ余白や大きさを変えない(tools/mode/beat-quest-center-check.js が止める)
//   1. 体の芯(胴と足もと)を、置き場の真ん中へ。尻尾・翼・持った武器は数えない。芯の表は ART_BODY_AXIS(data/images/images-ally.js)
//   2. 場面の枠に data-bq-room を書くと、その中の姿は、尻尾・武器まで枠に入る大きさになる(足もとは動かさない)。入る時は何もしない
//        data-bq-room="one" … 1体 / "row" … 横の並び。尻尾や武器が長い子のとなりは間を広く取り(1体ぶんの枠ごと横へ動かす。名前も一緒)、それでも入らない時だけ、みんな同じ割合で縮む
//        "line" … 横の並びで、枠(名前の列)を動かせない所 / "each" … 前後にずらして立つ並び。入らない1体だけが縮む / "tier" … 足もとの高さが同じ子どうしを、それぞれ "row" で並べる
// 寸法は全部「体の絵の1辺 = 1」。芯から左 L・右 R・足もとから上 U
const BEAT_QUEST_BODY_RESERVE = Object.freeze({ L: 0.5, R: 0.5, U: 1.13 }); // 装備の分の空き。着けても外しても同じ大きさに見えるよう、着けていない時も取っておく
const BEAT_QUEST_BODY_LEAN = 0.05; // 切れるよりよい時だけ、芯を寄せてよい幅
const BEAT_QUEST_BODY_MID_FOOT = 0.68; // 絵の真ん中を軸に広げる場面(戦いの技の動きの中)で、装備を着けた体の足もとが来る所(真ん中から下へ、体の大きさの何倍か)。まわりの空きを広げても、立つ場所を変えない
const BEAT_QUEST_BODY_MIN = 0.66;  // 縮めるのはここまで
const beatQuestBodyFile = (sp, after = false) => { const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null; return m ? String((after && m.formAfterImgUrl) || m.imgUrl || '').split('?')[0].replace(/^images\//, '') : ''; };
// 焼いた正方形の絵の中の 芯 x と 左右の出。元の絵(焼く前・敵)は baked=false
const beatQuestBodyGeoBox = new Map();
const beatQuestBodyGeo = (sp, after = false, baked = true) => {
  const k = `${sp}|${after ? 1 : 0}|${baked ? 1 : 0}`; if (beatQuestBodyGeoBox.has(k)) return beatQuestBodyGeoBox.get(k);
  const f = beatQuestBodyFile(sp, after), b = (typeof ART_CONTENT_BOXES === 'object' && ART_CONTENT_BOXES[f]) || [0, 0, 1, 1, 1], axis = typeof ART_BODY_AXIS === 'object' && Object.hasOwn(ART_BODY_AXIS, f) ? ART_BODY_AXIS[f] : 0.5;
  const d = (baked && f && typeof monsterArtScaleOf === 'function' && monsterArtScaleOf(sp, `images/${f}`, 'object-contain', null)) || { scale: 1, tx: 0, ty: 0 }, w = Math.min(1, b[4]) * d.scale, x = (q) => 0.5 + d.tx + (q - 0.5) * w;
  const out = Object.freeze({ core: x(axis), x0: x(b[0]), x1: x(b[2]) }); if (f) beatQuestBodyGeoBox.set(k, out); return out;
};
// 装備・武器を着けた絵が、体の絵の四角からどこまで出るか(焼いた時に1度だけ測る。絵の URL → { z: 絵の1辺 ÷ 体の1辺, x0, x1, up, at: [横のずれ, 足もとの下の空き, 高い仮面の時に大きさを決める高さ], fit: 大きさと間を決める時の {x0, x1, up} })
// fit … 前は絵の端で切れていた分(横は BEAT_QUEST_GRIP_PAD より先・高い仮面の先)を数えない長さ。切れを無くしても、体の大きさと立つ場所が前と変わらない
// at … 長い旗やすその分だけ、絵の中の体を横・上へ寄せて焼いた長さ(beatQuestGripFrame)。出す時に同じだけ戻すので、体の場所は変わらない
const beatQuestBodyReach = new Map();
const beatQuestBodyReachPut = (url, cv, side, at = [0, 0]) => {
  try {
    const n = 120, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(cv, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, z = cv.width / side, p = (z - 1) / 2 - at[0]; let x0 = n, x1 = 0, y0 = n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 40) { if (x < x0) x0 = x; if (x >= x1) x1 = x + 1; if (y < y0) y0 = y; }
    c.width = 0; if (x1 > x0) { const v = { x0: x0 / n * z - p, x1: x1 / n * z - p, up: z - at[1] - y0 / n * z }, q = BEAT_QUEST_GRIP_PAD; beatQuestBodyReach.set(url, { z, ...v, at, fit: { x0: Math.max(-q, v.x0), x1: Math.min(1 + q, v.x1), up: at[2] ? Math.min(v.up, at[2]) : v.up } }); }
  } catch (_) { /* 測れない時は、種族の表だけで決める */ }
};
// 枠より外の、本当に絵が切れる所(はみ出しを隠す親)。[左, 上, 右](枠の左上から)
const beatQuestBodyClip = (room) => { let e = room; while (e && e !== document.body && getComputedStyle(e).overflow === 'visible') e = e.parentElement; if (!e || e === document.body) return [-1e9, -1e9, 1e9]; const a = room.getBoundingClientRect(), b = e.getBoundingClientRect(), k = a.width / (room.offsetWidth || 1) || 1; return [(b.left - a.left) / k + e.clientLeft - room.clientLeft, (b.top - a.top) / k + e.clientTop - room.clientTop, (b.left - a.left) / k + e.clientLeft - room.clientLeft + e.clientWidth]; };
// ── 枠の中の姿の大きさ ──
const beatQuestBodyAt = (el) => { let x = 0, y = 0; for (let e = el; e; e = e.offsetParent) { x += e.offsetLeft + (e === el ? 0 : e.clientLeft); y += e.offsetTop + (e === el ? 0 : e.clientTop); } return [x, y]; }; // 動き(transform)を数えない場所
const beatQuestBodyRoomFit = (room) => {
  const [rx, ry] = beatQuestBodyAt(room), ox = rx + room.clientLeft, oy = ry + room.clientTop, W = room.clientWidth, kind = room.dataset.bqRoom;
  const list = [...room.querySelectorAll('img[data-bq-stand-art]')].filter((im) => im.__bqBody && im.clientWidth > 0 && im.clientHeight > 0).map((im) => {
    const g = im.__bqBody, [x, y] = beatQuestBodyAt(im), w = im.clientWidth, h = im.clientHeight, s = Math.min(w, h);
    return { im, g, s, x: x - ox + w / 2, foot: y - oy + h, L: g.flip ? g.R : g.L, R: g.flip ? g.L : g.R }; // L・R … 本当に出ている幅
  });
  if (!list.length || !(W > 0)) return;
  // 空きの分までは芯を寄せずに入れる。それより長い尻尾・武器だけ、少し寄せてよい
  for (const o of list) { const need = (v, keep) => Math.max(keep, v - BEAT_QUEST_BODY_LEAN); o.k = Math.min(1, o.x / (o.s * need(o.L, o.g.keep.L)), (W - o.x) / (o.s * need(o.R, o.g.keep.R)), W / (o.s * (o.L + o.R)) /* 両側が長い時、片側へ寄せて反対側を切らない */, o.foot / (o.s * o.g.U)); }
  const cellOf = (im) => { let e = im; while (e.parentElement && e.parentElement !== room) e = e.parentElement; return e; }, cells = new Map(list.map((o) => [o, cellOf(o.im)])), mine = new Set(cells.values());
  const loose = (kind === 'row' || kind === 'tier') && mine.size === list.length && ![...room.children].some((c) => !mine.has(c) && c.querySelector('img')); // 人や敵も一緒に立つ所では、枠を動かさない
  const rows = []; if (kind === 'tier') for (const o of [...list].sort((a, b) => a.foot - b.foot)) { const l = rows[rows.length - 1]; if (l && o.foot - l[0].foot < o.s * 0.2) l.push(o); else rows.push([o]); } else rows.push(list);
  for (const l of rows) { l.sort((a, b) => a.x - b.x); for (const o of l) { o.nl = Math.max(o.L, o.g.keep.L) * o.s; o.nr = Math.max(o.R, o.g.keep.R) * o.s; } const gap = (i) => l[i - 1].nr + l[i].nl, last = l.length - 1;
    if (!loose || !last) { let k = Math.min(...l.map((o) => o.k)); if (kind !== 'each') { for (let i = 1; i <= last; i++) k = Math.min(k, (l[i].x - l[i - 1].x) / gap(i)); for (const o of l) o.k = k; } for (const o of l) o.to = o.x; continue; }
    const k = Math.min(1, W / l.reduce((a, o) => a + o.nl + o.nr, 0), ...l.map((o) => o.foot / (o.s * o.g.U))), lo = l[0].nl * k, hi = W - l[last].nr * k;
    // 元の場所から、いちばん動かない置き方: 左から詰めた形と、右から詰めた形の真ん中(どちらも重ならないので、真ん中も重ならない)
    const a = l.map((o) => o.x), b = [...a]; const right = (v) => { v[0] = Math.max(v[0], lo); for (let i = 1; i <= last; i++) v[i] = Math.max(v[i], v[i - 1] + gap(i) * k); }, left = (v) => { v[last] = Math.min(v[last], hi); for (let i = last - 1; i >= 0; i--) v[i] = Math.min(v[i], v[i + 1] - gap(i + 1) * k); };
    right(a); left(a); left(b); right(b); l.forEach((o, i) => { o.k = k; o.to = (a[i] + b[i]) / 2; }); }
  for (const o of list) { const c = cells.get(o), t = loose && Math.abs(o.to - o.x) > 0.5 ? `${(o.to - o.x).toFixed(1)}px 0px` : ''; if (loose && c.style.translate !== t) c.style.translate = t; o.x = o.to; }
  // 大きさを決める長さより先まで出る旗・仮面が、画面の外で切れる時だけ、少し寄せて、足りない分だけ縮める
  const clip = list.some((o) => o.g.more) ? beatQuestBodyClip(room) : null, far = (o) => (o.g.flip ? [o.g.more[1], o.g.more[0]] : o.g.more);
  if (clip) { const [cl, ct, cr] = clip, n = BEAT_QUEST_BODY_LEAN; for (const l of rows) { let c = 1; for (const o of l) if (o.g.more) { const [L, R] = far(o), q = Math.min(1, (o.x - cl) / (o.s * (L - n)), (cr - o.x) / (o.s * (R - n)), (cr - cl) / (o.s * (L + R)), (o.foot - ct) / (o.s * o.g.more[2])); if (kind === 'each') o.k = Math.min(o.k, q); else c = Math.min(c, q); } for (const o of l) o.k = Math.min(o.k, c); } }
  for (const o of list) { const k1 = Math.max(BEAT_QUEST_BODY_MIN, o.k), S = o.s * k1, a = Math.max(0, o.L * S - o.x), b = Math.max(0, o.R * S - (W - o.x)), most = o.s * BEAT_QUEST_BODY_LEAN, fit = (v) => Math.max(-most, Math.min(most, v)); let dx = fit(a - b); if (clip && o.g.more) { const [L, R] = far(o), x = o.x + dx; dx = fit(dx + Math.max(0, L * S - (x - clip[0])) - Math.max(0, R * S - (clip[2] - x))); } beatQuestBodyPut(o.im, k1, dx); }
};
// 芯を合わせた場所と大きさを絵へ書く。場面の CSS に消されないよう !important で書く(戦いの動きの中だけは、場面が決める)
const beatQuestBodyPut = (im, k, dx) => {
  const g = im.__bqBody, next = `${(g.x * k + dx).toFixed(2)}px ${(g.y + g.low * k).toFixed(2)}px`, z = g.z * k, scale = Math.abs(z - 1) < 0.0005 ? '' : z.toFixed(4);
  if (im.__bqAt !== next || im.style.translate !== next) { im.style.setProperty('translate', next, g.firm ? 'important' : ''); im.__bqAt = next; }
  if (im.style.scale !== scale) im.style.scale = scale;
};
// 全身の絵。芯を、絵の箱の真ん中へ寄せる。transform には手を入れない(攻撃・跳ねる動き・左右の反転とぶつからない)
const beatQuestBodyArtOffset = (anchor, scale, w, h, iw, ih, mirrored) => {
  if (!anchor || !(w > 0 && h > 0 && iw > 0 && ih > 0)) return [0, 0];
  const ratio = Math.min(w / iw, h / ih);
  const artW = iw * ratio, artH = ih * ratio;
  const x = (0.5 - anchor[0]) * (scale ? scale.scale : 1) - (scale ? scale.tx : 0);
  const y = anchor[1] === 0.5 ? 0 : (0.5 - anchor[1]) * (scale ? scale.scale : 1) - (scale ? scale.ty : 0);
  return [x * artW * (mirrored ? -1 : 1), y * artH];
};
// 芯の割合。stand … じっと立つ姿は全種族で合わせる / 戦いの技の動きの中は、当たる位置を変えないよう、前から寄せていた3種族だけ(2026-12-18 の見え方のまま)
const BEAT_QUEST_BODY_ANCHORS = Object.freeze(Object.fromEntries([['Tiger', 'monsters/tiger.PNG'], ['Ghost', 'monsters/ghost.png'], ['Kyubi', 'monsters/kyubi.png']]
  .map(([sp, file]) => [sp, Object.freeze([typeof ART_BODY_AXIS === 'object' && ART_BODY_AXIS ? ART_BODY_AXIS[file] : 0.5, 0.50])])));
const beatQuestBodyAnchorBox = new Map();
const beatQuestBodyAnchor = (sp, src, baked, stand, after) => {
  if (Object.hasOwn(BEAT_QUEST_BODY_ANCHORS, sp)) return BEAT_QUEST_BODY_ANCHORS[sp]; if (!stand) return null;
  const f = baked ? beatQuestBodyFile(sp, after) : '', v = baked ? (typeof ART_BODY_AXIS === 'object' && Object.hasOwn(ART_BODY_AXIS, f) ? ART_BODY_AXIS[f] : 0.5) : typeof monsterArtAxisOf === 'function' ? monsterArtAxisOf(src) : null;
  if (v === null) return null; if (!beatQuestBodyAnchorBox.has(v)) beatQuestBodyAnchorBox.set(v, Object.freeze([v, 0.5])); return beatQuestBodyAnchorBox.get(v);
};
const BeatQuestAnchoredBodyImage = ({ sp, anchor, className, src, style, scale, mirrored, imgRef, dataForm, wield, dress, baked, grow = 1, firm = false, after = false, bare = false, stand = false, mid = false }) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => { if (imgRef) imgRef.current = ref.current; });
  React.useLayoutEffect(() => {
    const img = ref.current, room = firm ? img.closest('[data-bq-room]') : null, G = beatQuestBodyGeo(sp, after, baked), A = beatQuestBodyReach.get(src), keep = bare ? { L: 0, R: 0, U: 1 } : BEAT_QUEST_BODY_RESERVE, [side, low] = (A && A.at) || [0, 0], B = A && A.fit, up = mid && grow > 1;
    const adjust = () => {
      const [x0, y] = beatQuestBodyArtOffset(anchor, scale, img.clientWidth, img.clientHeight, img.naturalWidth || (baked ? 1 : 0), img.naturalHeight || (baked ? 1 : 0), mirrored), S = Math.min(img.clientWidth, img.clientHeight), x = side * S * (mirrored ? -1 : 1) + (baked && stand ? (0.5 - G.core) * S * (mirrored ? -1 : 1) : x0); // 焼いた絵は正方形なので、読み終える前から正しい所へ置く。横に細い絵は、正方形の中の芯で数える
      if (up) { img.style.objectPosition = ''; const [ox, oy] = getComputedStyle(img).objectPosition.split(' '); img.style.objectPosition = `${ox} calc(${oy} - ${((0.5 - (BEAT_QUEST_BODY_MID_FOOT + low) / grow) * S).toFixed(2)}px)`; } // 箱の中で上げておくと、動きで伸び縮みしても、足もとは空きを広げる前と同じ所に来る(上げた分は、絵の上の空き)
      img.__bqBody = { x, y, low: up ? 0 : low * S, z: grow, firm, keep, flip: mirrored, L: Math.max(G.core - G.x0, B ? G.core - B.x0 : 0), R: Math.max(G.x1 - G.core, B ? B.x1 - G.core : 0), U: Math.max(keep.U, B ? B.up : 1), more: A && (A.x0 < B.x0 || A.x1 > B.x1 || A.up > B.up) ? [Math.max(G.core - G.x0, G.core - A.x0), Math.max(G.x1 - G.core, A.x1 - G.core), A.up] : null };
      if (room) beatQuestBodyRoomFit(room); else beatQuestBodyPut(img, 1, 0);
    };
    adjust();
    img.addEventListener('load', adjust);
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(adjust) : null;
    if (ro) { ro.observe(img); if (room) ro.observe(room); } else window.addEventListener('resize', adjust);
    return () => {
      img.removeEventListener('load', adjust);
      if (ro) ro.disconnect(); else window.removeEventListener('resize', adjust);
      if (room && room.isConnected) requestAnimationFrame(() => { if (room.isConnected) beatQuestBodyRoomFit(room); }); // となりが居なくなった
    };
  }, [sp, anchor, src, scale, mirrored, baked, grow, firm, after, bare, stand, mid]);
  return <img ref={ref} data-bq-stand-art="" data-form={dataForm} data-wield={wield} data-dress={dress} className={className} src={src} alt="" draggable={false} style={style} />;
};
// 第120話。透明な余白を除いた魔王ムーの高さを、枠の幅の59%と高さの90%の小さい方にそろえる。
// 横幅から縦横比を保って縮め、高さの上限に当たったら下ぞろえ。攻撃・被弾の transform はそのまま使う。
const beatQuestMooArtStyle = (ratio, w, h, top = 0, bottom = 0) => {
  const k = ratio / (h - top - bottom);
  return Object.freeze({
    width: `${59 * w * k}%`, maxWidth: '100%', height: 'auto', maxHeight: `${90 * h * k}%`,
    top: 'auto', marginInline: 'auto', objectPosition: 'center bottom',
    translate: bottom ? `0 ${100 * bottom / h}%` : undefined,
  });
};
const BEAT_QUEST_MOO_ART = Object.freeze({
  BqMoo: beatQuestMooArtStyle(1, 1536, 971, 27, 26),
  BqAwakeMoo: beatQuestMooArtStyle(1.10, 1024, 718),
  BqFadingMoo: beatQuestMooArtStyle(0.82, 1254, 1254, 8), // 第120話の最後の姿(♪ぽっけ♪の A 案・社長 12/19 決定)。上の透明 8px を除いた高さで魔王ムー100・覚醒110 に対し 82
});
// baked … ビークエで焼いた正方形の絵 / stand … じっと立つ姿(全種族の芯を合わせる)/ grow … 装備の分だけ広い絵を、同じ体の大きさで出す倍率 / bare … 装備を着けない画面(空きを取らない)
const BeatQuestBodyImage = ({ sp, className, src, style, baked = false, mirrored = false, imgRef = null, dataForm, wield, dress, stand = false, grow = 1, firm = false, after = false, bare = false, mid = false }) => {
  const anchor = beatQuestBodyAnchor(sp, src, baked, stand, after);
  const slid = grow !== 1 && ((beatQuestBodyReach.get(src) || {}).at || []).some(Boolean); // 体を横・上へ寄せて焼いた絵は、置く時に戻す
  if (!anchor && !(mid && grow !== 1) && !slid) {
    const moo = Object.prototype.hasOwnProperty.call(BEAT_QUEST_MOO_ART, sp) ? BEAT_QUEST_MOO_ART[sp] : null, own = grow !== 1 ? { ...style, scale: String(grow) } : style;
    return <img ref={imgRef} data-form={dataForm} data-wield={wield} data-dress={dress} className={className} src={src} alt="" draggable={false} style={moo ? { ...own, ...moo } : own} />;
  }
  const scale = baked && typeof monsterArtScaleOf === 'function' ? monsterArtScaleOf(sp, `images/${beatQuestBodyFile(sp, after)}`, 'object-contain', null) : null;
  return <BeatQuestAnchoredBodyImage sp={sp} anchor={anchor} className={className} src={src} style={style} scale={scale} mirrored={mirrored} imgRef={imgRef} dataForm={dataForm} wield={wield} dress={dress} baked={baked} grow={grow} firm={firm} after={after} bare={bare} stand={stand} mid={mid} />;
};
