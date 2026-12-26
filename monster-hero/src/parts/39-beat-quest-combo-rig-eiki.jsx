// ── 合体技の体: エイキ(曲げる道具は 39-beat-quest-combo-rig-undine.jsx の beatQuestMerRig) ──
// 立ち絵(染めた色のまま)を、体(頭〜足)・左右のすそ・二の腕・前腕とそで・刀と房・肩当てに分ける。体は背すじ、そでとすそは布の線に沿って、なめらかに曲がる。顔は描き直さない
// 使い方: beatQuestEikiRig(X, art).draw(g, x, y, h, 形)。(x, y) は足もと(at: 'waist' なら腰)、h は頭から足までの高さ。座標は、横1024・縦1218の立ち絵の上
//   形: lean 背すじ / nod 首 / tail 脚の曲がり / rot 全体の向き / flip / arms [刀の腕, 空いた腕] それぞれ [二の腕, 前腕, そでの遅れ] か { to: [画面の横, 縦], bend, flow }。角度は真下が0で、外へ上げるほど大きい / blade 手首で刀だけを回す / skirt [左, 右] [開き, なびき] / pool 足もとの花の輪の濃さ / bare 刀を持たない / only …
//   返り値: hands [刀の手, 空いた手]・tip 刃先・guard つば・head・chest・waist・foot の、画面での場所
const BEAT_QUEST_RIG_EIKI = Object.freeze({
  mid: 511, waist: 480, neck: [226, 300], leg: [640, 1010], foot: 1178, line: '#2a0f2c',
  arms: [
    { at: [400, 328], elbow: [368, 416], hand: [228, 640], tip: [22, 985], fist: [226, 652], end: [3, 1072],
      upper: 'M412 340L414 372L403 402L386 427L370 450L364 428L361 404L356 388L362 364L378 346Z', round: [369, 414, 27], tone: [388, 385],
      fore: 'M347 352L355 375L362 397L366 415L370 440L371 460L369 482L364 506L352 540L334 600L304 664L255 742L247 740L236 726L-20 1100L-20 460L200 460L204 519L223 497L248 472L262 461L280 447L298 428L320 403L329 393L339 370Z',
      blade: 'M185 676L190 666L204 659L224 660L242 669L253 688L254 703L247 713L238 723L228 717L221 728L206 762L182 802L162 842L142 882L121 922L96 966L60 1008L8 1078L-4 1072L0 1062L52 976L74 941L97 900L118 862L138 822L149 800L174 751L199 706L192 696Z',
      cord: 'M219 716L231 716L230 740L228 764L236 776L235 794L229 803L231 830L230 850L225 858L213 860L202 853L204 822L212 800L206 780L214 768L221 760Z', cordAt: [225, 718],
      patch: { from: 'M60 760L140 690L186 690L150 750L110 800L70 850Z', shape: 'M144 803L168 752L190 706L182 676L188 660L204 652L226 653L246 665L256 687L257 702L249 714L239 722L214 732L190 752L166 786L148 803Z', rim: 'M148 803L166 786L190 752L214 732' },
      hair: { from: 'M336 332L352 332L340 356L322 380L300 402L288 420L276 408L300 370ZM404 420L424 372L446 372L420 470L396 520L376 512L380 462Z', shape: 'M338 322L424 322L432 400C424 450 412 500 384 540C389 505 387 480 380 462C374 500 360 532 334 554C345 515 346 485 342 464C332 494 316 514 294 524C309 492 314 466 312 446C304 466 290 478 270 482C288 448 298 420 312 384Z', strand: 'M404 344Q414 440 392 522M384 344Q380 430 350 530M362 344Q348 420 308 508M346 344Q328 400 288 468' },
      cap: 'M341 218L372 240L402 262L406 285L413 316L428 321L430 345L419 374L410 372L406 353L399 360L391 351L374 358L356 369L358 361L374 348L381 337L374 322L357 321L342 323L334 312L337 306L358 302L352 288L354 278L362 276L350 252Z' },
    { at: [622, 328], elbow: [654, 416], hand: [792, 640], tip: [1003, 988],
      upper: 'M611 340L609 372L620 400L636 425L653 450L657 428L659 404L666 388L660 364L644 346Z', round: [653, 414, 27], tone: [634, 385],
      fore: 'M673 351L665 375L659 397L655 415L651 440L651 460L653 482L657 506L670 536L690 588L718 650L752 706L784 742L804 762L812 742L850 800L900 872L1003 1002L1040 1002L1040 640L826 452L823 519L791 485L764 457L731 423L707 400L697 391L682 367Z',
      hair: { from: 'M686 332L670 332L682 356L700 380L722 402L734 420L746 408L722 370ZM618 420L598 372L576 372L602 470L626 520L646 512L642 462Z', shape: 'M684 322L598 322L590 400C598 450 610 500 638 540C633 505 635 480 642 462C648 500 662 532 688 554C677 515 676 485 680 464C690 494 706 514 728 524C713 492 708 466 710 446C718 466 732 478 752 482C734 448 724 420 710 384Z', strand: 'M618 344Q608 440 630 522M638 344Q642 430 672 530M660 344Q674 420 714 508M676 344Q694 400 734 468' },
      cap: 'M675 218L650 236L624 258L618 285L611 312L593 321L591 345L604 376L611 368L614 352L623 358L630 344L642 346L664 362L662 354L646 340L656 330L650 318L664 300L668 286L664 276L658 274L668 250Z' },
  ],
  skirts: [
    { at: [430, 512], tip: [214, 1090], cut: 'M445 486L421 507L388 543L361 573L345 585L228 762L190 860L150 990L152 1050L194 1036L196 1125L230 1125L420 962L440 890L435 850L436 818L430 795L423 766L440 776L446 770L437 750L425 720L414 690L409 662L401 650L396 625L396 600L404 580L421 540L441 497Z',
      fill: { from: 'M384 650L376 730L390 800L380 892L414 896L422 850L410 790L416 752L400 706L393 670Z', shape: 'M370 640L400 560L444 484L472 520L482 640L476 760L456 850L423 923L404 936L410 860L404 790L392 690Z', rim: 'M474 780L456 850L423 923', shade: [400, 470], trim: 'M397 600L396 625L401 650L409 662L414 690L425 720L437 750L446 770L440 776L423 766L430 795L436 818L435 850L440 890' }, dot: { from: 'M236 776L262 800L250 880L206 900L186 900L200 866L232 866Z', shape: 'M239 776L250 776L250 868L200 868L204 858L222 812Z', rim: 'M239 776L222 812L204 858' } },
    { at: [592, 512], tip: [808, 1090], cut: 'M577 486L601 507L634 543L661 573L677 585L822 740L902 1000L872 1125L792 1125L602 962L584 890L590 850L586 818L590 795L597 766L580 776L576 770L585 750L597 720L608 690L613 662L621 650L626 625L626 600L618 580L601 540L581 497Z',
      fill: { from: 'M638 650L646 730L632 800L642 892L608 896L600 850L612 790L606 752L622 706L629 670Z', shape: 'M652 640L622 560L578 484L550 520L540 640L546 760L566 850L599 923L618 936L612 860L618 790L630 690Z', rim: 'M548 780L566 850L599 923', shade: [622, 552], trim: 'M625 600L626 625L621 650L613 662L608 690L597 720L585 750L576 770L580 776L597 766L590 795L586 818L590 850L584 890' } },
  ],
  // 足: 花の輪(絵の足もと)を外した、つま先の形
  feet: 'M400 1080L430 1129L450 1124L458 1131L437 1160L432 1184L441 1187L470 1164L478 1195L485 1197L499 1180L507 1168L526 1196L533 1191L540 1166L566 1187L570 1180L562 1152L597 1179L600 1172L590 1152L566 1130L562 1120L576 1128L594 1126L620 1080Z',
});
const beatQuestEikiRig = (() => {
  const { make, curve, bend, ease, st, wash } = beatQuestMerRig, TAU = Math.PI * 2;
  const cut = (im, base = im, line = BEAT_QUEST_RIG_EIKI.line) => {
    const R = BEAT_QUEST_RIG_EIKI, iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, def = monsterArtScaleOf('Eiki', beatQuestMonImg('Eiki'), 'object-contain', null), baked = base.tagName === 'CANVAS' || (base.src || '').startsWith('blob:'), s = Math.min(ih / 1218, iw / 1024) * (baked && def ? def.scale : 1), ox = (iw - 1024 * s) / 2 + (baked && def ? iw * def.tx : 0), oy = (ih - 1218 * s) / 2 + (baked && def ? ih * def.ty : 0), k = Math.min(1, s);
    const whole = (c) => c.drawImage(im, -ox / s, -oy / s, iw / s, ih / s), px = (L) => ({ ...L, D: L.cv.getContext('2d').getImageData(0, 0, L.cv.width, L.cv.height) }), put = (c, L) => c.drawImage(L.cv, L.x, L.y, L.cv.width / L.k, L.cv.height / L.k);
    const layer = (x, y, w, h, fn) => ({ cv: make(w * k, h * k, (c) => { c.scale(k, k); c.translate(-x, -y); fn(c); }), x, y, w, h, k }), P = (d) => new Path2D(d);
    // 腕の色を1点から拾う(染めた色・水の色のまま)
    const tone = ([u, v]) => { try { const c = make(3, 3, (q) => { q.translate(-u, -v); whole(q); }), d = c.getContext('2d').getImageData(1, 1, 1, 1).data; return d[3] > 200 ? `rgb(${d[0]},${d[1]},${d[2]})` : '#332a36'; } catch (_) { return '#332a36'; } };
    const out = (c, ds, w = 0) => { c.save(); c.globalCompositeOperation = 'destination-out'; c.lineJoin = 'round'; for (const d of ds) { const p = P(d); c.fill(p); if (w) { c.lineWidth = w; c.stroke(p); } } c.restore(); };
    // 隠れていた面: まわりの同じ布・髪の色を、絵のある所からだけ拾って広げる
    const under = (c, { from, shape, strand, rim, shade }, skip = []) => { const f = P(shape), b = [0, 0, 1024, 1218], W = wash(layer(...b, (q) => { q.save(); q.clip(P(from)); whole(q); q.restore(); out(q, skip, 6); })); c.save(); c.globalCompositeOperation = 'destination-over'; const v = layer(...b, (q) => { q.save(); q.clip(f); put(q, W); if (shade) { const f2 = q.createLinearGradient(shade[0], 0, shade[1], 0); f2.addColorStop(0, `${line}00`); f2.addColorStop(1, `${line}c8`); q.fillStyle = f2; q.fillRect(0, 0, 1024, 1218); } if (strand) { q.strokeStyle = line; q.lineCap = 'round'; for (const [w, a] of [[9, 0.1], [3, 0.3]]) { q.lineWidth = w; q.globalAlpha = a; q.stroke(P(strand)); } } q.restore(); q.globalAlpha = 0.9; q.strokeStyle = line; q.lineWidth = 2; q.lineJoin = 'round'; if (strand || rim) q.stroke(rim ? P(rim) : f); }); put(c, v); c.restore(); };
    const [A, B] = R.arms, armCuts = R.arms.flatMap((a) => [a.upper, a.fore]), solo = [...armCuts, A.cord, A.blade] /* 腕と刀は、体とすそから外す */;
    const body = px(layer(0, 0, 1024, 1218, (c) => { whole(c); out(c, [...solo, 'M-20 560L240 560L240 1080L-20 1080Z', 'M782 560L1044 560L1044 1080L782 1080Z'], 5); out(c, R.skirts.map((q) => q.cut)); c.save(); c.globalCompositeOperation = 'destination-out'; const f = new Path2D(); f.rect(0, 1080, 1024, 200); f.addPath(P(R.feet)); c.fill(f, 'evenodd'); c.restore(); R.arms.forEach((a) => under(c, a.hair, [a.upper, a.fore, a.cap])); }));
    const pool = layer(0, 1096, 1024, 122, (c) => { whole(c); out(c, [R.feet]); });
    // まっすぐに立てた布(付け根が上・先が下)。i 0 … 左
    const stand = (at, tip, w0, top, fn) => { const dir = Math.atan2(tip[1] - at[1], tip[0] - at[0]) - Math.PI / 2, len = Math.hypot(tip[0] - at[0], tip[1] - at[1]); return { L: px({ ...layer(0, 0, w0, len + top + 60, (c) => { c.translate(w0 / 2, top); c.rotate(-dir); c.translate(-at[0], -at[1]); fn(c); }), x: -w0 / 2, y: -top }), dir, len, top }; };
    const only = (c, d, fn = whole) => { c.save(); c.clip(P(d)); fn(c); c.restore(); };
    const arms = R.arms.map((a) => { const [ex, ey] = a.elbow; return { a, up: Math.hypot(ex - a.at[0], ey - a.at[1]), upDir: Math.atan2(ey - a.at[1], ex - a.at[0]) - Math.PI / 2,
      upper: layer(Math.min(a.at[0], ex) - 45, a.at[1] - 40, 130, 190, (c) => { const f = P(a.upper); only(c, a.upper); c.save(); c.globalCompositeOperation = 'destination-over'; c.fillStyle = tone(a.tone); c.strokeStyle = line; c.lineWidth = 2.5; c.beginPath(); c.arc(...a.round, 0, 7); c.fill(); c.stroke(); c.fill(f); c.restore(); }),
      fore: stand(a.elbow, a.tip, 420, 90, (c) => { const v = layer(-30, 330, 1084, 700, (q) => { only(q, a.fore); if (a.blade) { out(q, [a.blade, a.cord], 5); out(q, ['M203 756L179 802L123 902L89 964L57 1004L5 1076L24 1092L80 1012L112 970L147 905L202 806L222 760Z']); under(q, a.patch, [a.blade, a.cord]); } }); put(c, v); }) }; });
    const blade = layer(-10, 640, 280, 450, (c) => only(c, A.blade)), cord = layer(195, 700, 50, 170, (c) => only(c, A.cord));
    const caps = R.arms.map((a) => px(layer(a.at[0] - 90, 200, 180, 200, (c) => only(c, a.cap))));
    const skirts = R.skirts.map((q) => stand(q.at, q.tip, 460, 40, (c) => { const v = layer(100, 470, 824, 670, (z) => { only(z, q.cut); out(z, [A.blade, ...armCuts], 3); out(z, [A.cord], 5); z.save(); z.globalCompositeOperation = 'destination-out'; z.lineWidth = 12; z.lineJoin = 'round'; z.stroke(P(q.fill.trim)); z.restore(); under(z, q.fill, []); if (q.dot) under(z, q.dot, [A.cord, A.blade]); }); put(c, v); }));
    return { body, pool, arms, caps, blade, cord, skirts, k };
  };
  return (X, art, skin = 'im' /* か、場面で焼いた絵の名前 */) => {
    if (!art) return null; const R = BEAT_QUEST_RIG_EIKI, store = X.turned || (X.turned = new Map()), id = `eiki:${skin}`, keep = (key, fn) => { if (!store.has(key)) store.set(key, fn()); return store.get(key); };
    const P = keep(id, () => { const im = skin === 'im' ? art.im : X.tex(skin), c = cut(im || art.im, art.im, skin === 'im' ? R.line : '#143070'), o = { cv: c.body.cv }; Object.defineProperty(o, 'P', { value: c }); return o; }).P, hide = (b, o) => { for (const [k, v] of Object.entries(o)) Object.defineProperty(b, k, { value: v }); return b; };
    const pic = (g, b) => g.drawImage(b.cv, b.x, b.y, b.cv.width / b.k, b.cv.height / b.k);
    const bodyOf = (o, z) => { const L = st(o.lean || 0, 0.04), N = st(o.nod || 0, 0.04), T = st(o.tail || 0, 0.06); return keep(`${id}:b:${L.toFixed(2)}:${N.toFixed(2)}:${T.toFixed(2)}:${z.toFixed(2)}`, () => { const Q = curve(R.waist, -40, 1260, () => R.mid, (y) => L * (1 - ease(R.neck[1] - 10, R.waist + 40, y)) + N * (1 - ease(...R.neck, y)) + T * ease(R.leg[0], R.leg[1], y)); return hide(bend(P.body, Q, z), { Q, caps: P.caps.map((c) => bend(c, Q, z)) }); }); };
    const cloth = (key, S, w0, z, from) => { const w = st(w0, 0.1); return keep(`${id}:${key}:${w.toFixed(1)}:${z.toFixed(2)}`, () => bend(S.L, curve(0, -S.top - 10, Math.round(S.len) + 70, () => 0, (y) => -w * ease(from, S.len, y)), z)); };
    const draw = (g, x, y, h, o = {}) => {
      const z = h / 1195, t0 = g.canvas ? g.getTransform() : { a: 1.5, b: 0 }, need = z * Math.hypot(t0.a, t0.b) * 1.04, q = need > 0.62 ? P.k : Math.min(P.k, need > 0.42 ? 0.62 : need > 0.3 ? 0.42 : 0.3), f = o.flip ? -1 : 1, rot = o.rot || 0, ay = o.at === 'waist' ? R.waist : R.foot, B = bodyOf(o, q), Q = B.Q, co = Math.cos(rot), si = Math.sin(rot), sx = z * f * (o.sx || 1), sy = z * (o.sy || 1);
      const out = ([u, v]) => { const a = (u - R.mid) * sx, b = (v - ay) * sy; return [x + a * co - b * si, y + a * si + b * co]; }, into = ([a, b]) => { const u = a - x, v = b - y; return [R.mid + (u * co + v * si) / sx, ay + (-u * si + v * co) / sy]; };
      const turn = (p, c, r) => { const u = p[0] - c[0], v = p[1] - c[1]; return [u * Math.cos(r) - v * Math.sin(r), u * Math.sin(r) + v * Math.cos(r)]; }, hands = []; let tip = null, guard = null;
      const arms = P.arms.map((A, i) => { const a = A.a, s = i ? -1 : 1, S = Q.at(...a.at), base = Q.turn(a.at[1]), d1 = A.upDir, reachH = [a.hand[0] - a.elbow[0], a.hand[1] - a.elbow[1]], l2 = Math.hypot(...reachH), d2 = Math.atan2(reachH[1], reachH[0]) - Math.PI / 2; let p = (o.arms && o.arms[i]) || [0.35, 0.55, 0], r1, r2, flow;
        if (Array.isArray(p)) { r1 = base + p[0] * s; r2 = base + p[1] * s; flow = p[2] || 0; } else { const [tx, ty] = into(p.to), dx = tx - S[0], dy = ty - S[1], d = Math.max(Math.abs(l2 - A.up) + 1, Math.min(A.up + l2 - 0.5, Math.hypot(dx, dy))), th = Math.atan2(dy, dx) - Math.PI / 2, b = (p.bend || 1) * s; r1 = th + b * Math.acos((A.up * A.up + d * d - l2 * l2) / (2 * A.up * d)); r2 = th - b * Math.acos((l2 * l2 + d * d - A.up * A.up) / (2 * l2 * d)); flow = p.flow || 0; }
        const u = r1 - d1, v = r2 - d2, e = turn(a.elbow, a.at, u), E = [S[0] + e[0], S[1] + e[1]], H = turn(a.hand, a.elbow, v); hands[i] = out([E[0] + H[0], E[1] + H[1]]); const w = o.blade || 0;
        if (!i) { const F = turn(a.fist, a.elbow, v), t = turn(a.end, a.fist, v + w); tip = out([E[0] + F[0] + t[0], E[1] + F[1] + t[1]]); guard = out([E[0] + F[0], E[1] + F[1]]); }
        return () => { g.save(); g.translate(...S); g.rotate(u); g.translate(-a.at[0], -a.at[1]); pic(g, A.upper); g.restore(); g.save(); g.translate(...E); g.rotate(v + A.fore.dir); pic(g, cloth(`f${i}`, A.fore, flow * s, q, 230)); g.restore();
          if (!i && !o.bare) { g.save(); g.translate(...E); g.rotate(v); g.translate(a.fist[0] - a.elbow[0], a.fist[1] - a.elbow[1]); g.rotate(w); g.translate(-a.fist[0], -a.fist[1]); g.save(); g.translate(...a.cordAt); g.rotate(-(v + w + rot * f) + (o.cord || 0)); g.translate(-a.cordAt[0], -a.cordAt[1]); pic(g, P.cord); g.restore(); pic(g, P.blade); g.restore(); } }; });
      g.save(); if (o.a !== undefined) g.globalAlpha *= o.a; g.translate(x, y); g.rotate(rot); g.scale(sx, sy); g.translate(-R.mid, -ay); g.imageSmoothingQuality = 'high';
      if (o.pool) { g.save(); g.globalAlpha *= o.pool; pic(g, P.pool); g.restore(); }
      const wide = o.skirt || [[0, 0], [0, 0]]; P.skirts.forEach((S, i) => { const s = i ? -1 : 1, c = R.skirts[i], p = Q.at(...c.at); g.save(); g.translate(...p); g.rotate(S.dir + Q.turn(c.at[1]) + wide[i][0] * s); pic(g, cloth(`s${i}`, S, (wide[i][1] || 0) * s, q, 120)); g.restore(); });
      const back = o.behind || []; arms.forEach((fn, i) => { if (back[i]) fn(); }); pic(g, B); arms.forEach((fn, i) => { if (!back[i]) fn(); pic(g, B.caps[i]); }); g.restore();
      return { hands, tip, guard, head: out(Q.at(511, 170)), chest: out(Q.at(511, 330)), waist: out([511, R.waist]), foot: out(Q.at(511, R.foot)), z };
    };
    return { draw, P };
  };
})();
