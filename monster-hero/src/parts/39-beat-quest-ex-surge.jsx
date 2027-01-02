// ── ビートクエスト: EX のゲージを押した時の演出(社長 r1226-900「重ねるほど強くする」) ──
//   押す → ゲージから光が走り、撃つ板のモンスターに集まる。2体・3体と重ねるほど、音が高く、光が強く、モンスターどうしが光でつながる。取り消すと、しゅんと戻る
//   見た目と音だけ。選ぶ・撃つ・戻すのは待たせない(出ている間も押せる)。1回で終わり、キャンバスは手放す
const BEAT_QUEST_EX_SURGE_T = Object.freeze({ go: 185, hit: 315, end: 740, off: 420 });
const BEAT_QUEST_EX_SURGE_AT = new Map(); // モンスターがいた所(取り消した時に、そこから戻す)
// 押した操作の中で鳴らす(iPhone)。n … いま選んでいる数。音は tools/art-sources/battle-se/beatquest-ex.py(当たる音の頭 = 0.30秒。hit とそろえてある)
const BEAT_QUEST_EX_SURGE_SE = Object.freeze(['ex-up-1', 'ex-up-2', 'ex-up-3', 'ex-off', 'ex-full']);
// 満タンになった時。2体・3体が同じ瞬間に満ちたら、1回だけ鳴らす(重なると大きくなりすぎる)
let beatQuestExFullAt = -1e9;
const beatQuestExFullSe = () => { const now = performance.now(); if (now - beatQuestExFullAt < 120 || typeof Audio_ !== 'object' || !Audio_ || typeof Audio_.fgPlaySeFile !== 'function') return; beatQuestExFullAt = now; Audio_.fgPlaySeFile(beatQuestSeFile('ex-full'), { db: BEAT_QUEST_SE.master + 2, now: true }); };
const beatQuestExSurgeSe = (on, n) => { if (typeof Audio_ !== 'object' || !Audio_ || typeof Audio_.fgPlaySeFile !== 'function') return; Audio_.fgPlaySeFile(beatQuestSeFile(on ? `ex-up-${Math.max(1, Math.min(3, n))}` : 'ex-off'), { db: BEAT_QUEST_SE.master + (on ? 3 : 2), now: true, wanted: beatQuestSeSoon() }); };
const beatQuestExGlow = (() => { const made = new Map(); return (c) => { if (!made.has(c)) { if (made.size > 8) made.clear(); const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, '#ffffff'); a.addColorStop(0.18, '#fff6d8'); a.addColorStop(0.42, `${c}b0`); a.addColorStop(1, `${c}00`); g.fillStyle = a; g.fillRect(0, 0, 64, 64); made.set(c, k); } return made.get(c); }; })();
// surge … { i 隊員, on 選んだか, list 選んでいる並び(取り消した時は、残りの並び) }
//   ゲージの中で縮んだ束が走り抜け(CSS・go まで)、右の端から飛び出して、うねりながらモンスターへ届く(hit)。先に選んでいたゲージからも一緒に飛ぶので、重ねるほど束が増える
//   光はゲージの後ろを通す(EX・撃つの字に掛けない)。filter は動かさない(Safari は毎コマ画像を作り直して熱くなる)
const BEAT_QUEST_EX_TIP_IMG = (() => { let im = null; return () => { if (!im) { im = new Image(); im.src = 'images/ui/beat-quest-fx/ex-beam-tip.webp'; } return im; }; })();
const BeatQuestExSurge = ({ b, surge, onDone }) => {
  const ref = React.useRef(null), cv = React.useRef(null);
  React.useLayoutEffect(() => {
    const T = BEAT_QUEST_EX_SURGE_T, el = ref.current, root = el.closest('[data-beat-quest-battle]'), { i, on, list } = surge, n = on ? list.length : 1, anims = []; let id = 0, dead = false;
    const still = beatQuestExStill(), R0 = beatQuestCoachRectOf(el), box = (x) => { const r = beatQuestCoachRectOf(x); return { x: r.left - R0.left, y: r.top - R0.top, w: r.width, h: r.height }; };
    const gaugeOf = (k) => { const g = root && root.querySelectorAll('[data-beat-quest-mem]')[k]?.querySelector('.bqx-g .tube'); return g ? box(g) : null; }, figs = root ? [...root.querySelectorAll('.bqx-s .who')] : [], was = BEAT_QUEST_EX_SURGE_AT.get(i);
    figs.forEach((f, k) => BEAT_QUEST_EX_SURGE_AT.set(list[k], box(f)));
    const seats = figs.map((f, k) => ({ ...box(f), i: list[k], f })), to = on ? seats.find((s) => s.i === i) : was, from = gaugeOf(i), fin = setTimeout(onDone, on ? T.end : T.off), done = () => { dead = true; if (id) cancelAnimationFrame(id); clearTimeout(fin); anims.forEach((a) => { try { a.cancel(); } catch (e) { /* もう終わった動き */ } }); if (cv.current) cv.current.width = cv.current.height = 1; };
    if (still || !from || !to || !cv.current) return done;
    if (on) seats.forEach((s) => { if (s.f.animate) anims.push(s.f.animate(s.i === i ? [{ scale: '.84' }, { scale: '.88', offset: T.hit / T.end - 0.03 }, { scale: `${1.1 + 0.03 * n}`, offset: T.hit / T.end + 0.05 }, { scale: '.98', offset: 0.72 }, { scale: '1' }] : [{ scale: '1' }, { scale: '1', offset: T.hit / T.end }, { scale: `${1.03 + 0.02 * n}`, offset: T.hit / T.end + 0.07 }, { scale: '1' }], { duration: T.end, easing: 'ease-out' })); });
    const W = el.offsetWidth, H = el.offsetHeight, q = Math.min(1.5, window.devicePixelRatio || 1), c = cv.current, g = c.getContext('2d'), tip = BEAT_QUEST_EX_TIP_IMG(); c.width = Math.round(W * q); c.height = Math.round(H * q);
    const gold = beatQuestExGlow('#ffd24a'), rnd = (k) => { const v = Math.sin(k * 91.7 + i * 17.3 + 3.1) * 43758.5453; return v - Math.floor(v); }, cl = (v) => Math.max(0, Math.min(1, v)), ink = beatQuestExTint(b.members[i].sp), glow = beatQuestExGlow(ink);
    const tx = to.x + to.w / 2, ty = to.y + to.h * 0.52, foot = to.y + to.h * 0.84, blob = (s, x, y, r, a) => { if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(s, x - r, y - r, r * 2, r * 2); }, line = (x0, y0, x1, y1, w, col, a) => { if (w <= 0) return; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    const flare = (x, y, r, a, s) => { blob(s, x, y, r * 0.62, a); if (tip.complete && tip.naturalWidth) blob(tip, x, y, r, a); };
    // 束の通り道: ゲージの右の端 → 外へふくらむ → モンスターの真ん中。画面の外へは出さない
    const ropes = (on ? [{ i, to, k: 1 }, ...seats.filter((s) => s.i !== i).map((s) => ({ i: s.i, to: s, k: 0.72 }))] : [{ i, to, k: 0.5 }]).map((r, k) => { const f = gaugeOf(r.i); if (!f) return null; const col = beatQuestExTint(b.members[r.i].sp), bx = r.to.x + r.to.w / 2, by = r.to.y + r.to.h * 0.52, ax = f.x + f.w * 0.88, ay = f.y + f.h * (by > f.y ? 0.9 : 0.1), dy = by - ay, out = Math.min(W - 14, ax + 46 + 12 * k); return { ...r, col, glow: beatQuestExGlow(col), P: [[ax, ay], [out, ay + dy * 0.3], [Math.max(16, Math.min(W - 16, bx + (ax > bx ? 1 : -1) * (54 + 20 * k))), ay + dy * 0.78], [bx, by]], wide: (7 + 3.4 * n) * r.k + 3, turn: rnd(k + 3) * 6.28 }; }).filter(Boolean);
    const at = (P, p) => { const u = 1 - p, a = u * u * u, e = 3 * u * u * p, f = 3 * u * p * p, d = p * p * p; return [a * P[0][0] + e * P[1][0] + f * P[2][0] + d * P[3][0], a * P[0][1] + e * P[1][1] + f * P[2][1] + d * P[3][1]]; };
    const M = 18, rope = (r, z, p, t, a) => { if (p <= z || a <= 0) return; // z(しっぽ)から p(頭)までを、よじれた光の筋で描く
      const pt = Array.from({ length: M + 1 }, (_, j) => at(r.P, z + (p - z) * j / M)), nor = pt.map((_, j) => { const A = pt[Math.max(0, j - 1)], B = pt[Math.min(M, j + 1)], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [-(B[1] - A[1]) / L, (B[0] - A[0]) / L]; });
      const strand = (amp, ph, w, col, al) => { for (let j = 0; j < M; j++) { const o = (m) => { const e = m / M; return amp * Math.sin(ph + (z + (p - z) * e) * 11 - t * 0.02) * Math.sin(Math.PI * Math.min(1, e * 0.92 + 0.08)) ** 0.7; }, A = o(j), B = o(j + 1); line(pt[j][0] + nor[j][0] * A, pt[j][1] + nor[j][1] * A, pt[j + 1][0] + nor[j + 1][0] * B, pt[j + 1][1] + nor[j + 1][1] * B, w * (0.25 + 0.75 * (j + 1) / M), col, al * a * (0.2 + 0.8 * (j + 1) / M)); } };
      strand(0, 0, r.wide * 1.9, r.col, 0.34); strand(0, 0, r.wide * 0.9, r.col, 0.6); const S = 2 + (on ? n : 0); for (let k = 0; k < S; k++) { strand(r.wide * (0.9 + 0.25 * (k % 2)), r.turn + k * 6.283 / S, 3.2, k % 2 ? '#ffd24a' : r.col, 0.85); strand(r.wide * (0.9 + 0.25 * (k % 2)), r.turn + k * 6.283 / S, 1.3, '#ffffff', 0.9); } strand(r.wide * 0.16, r.turn, r.wide * 0.36, '#fffdf0', 1); };
    const ring = (x, y, rx, w, col, a) => { if (a <= 0 || w <= 0) return; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI * 2); g.stroke(); };
    const zig = (A, B, k, a) => { const m = 7, P = Array.from({ length: m + 1 }, (_, j) => { const t = j / m, o = j && j < m ? (rnd(j * 7 + k) - 0.5) * 30 : 0; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + o]; }), draw = (w, col) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); P.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }; draw(7, '#ffb020'); draw(3, '#ffffff'); };
    // ゲージの所だけ描かない(光は後ろを通って見える)
    const holes = b.members.map((_, k) => gaugeOf(k)).filter(Boolean), behind = () => { g.beginPath(); g.rect(0, 0, W, H); holes.forEach((h) => { const s = 2.4, x = h.x + 3, y = h.y - 1, w = h.w - 6, k = h.h + 2; g.moveTo(x + s, y); g.lineTo(x, y + k); g.lineTo(x + w - s, y + k); g.lineTo(x + w, y); g.closePath(); }); g.clip('evenodd'); };
    const t0 = performance.now(), draw = () => {
      id = 0; if (dead) return; const t = performance.now() - t0; g.setTransform(q, 0, 0, q, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.save(); behind(); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
      const v = cl((t - T.hit) / (T.end - T.hit));
      if (on) ropes.forEach((r, k) => { const e = cl((t - T.go) / (T.hit - T.go)), p = e * e * (1.9 - 0.9 * e), z = cl((t - T.go - 95) / 190) ** 1.3, F = r.P[0]; if (t > T.go - 70 && e < 0.5) flare(F[0], F[1], (20 + 8 * n) * r.k * (1 - e), 1, r.glow); if (e <= 0) return; rope(r, z, p, t, 1 - cl((t - T.hit) / 170)); if (e < 1) { const h = at(r.P, p); flare(h[0], h[1], (34 + 12 * n) * r.k, 1, r.glow); } for (let j = 0; j < 7; j++) { const s = rnd(j * 5 + k + 60), a = cl(1 - Math.abs(p - s) * 3.2) * (1 - v); if (p > s && a > 0) { const h = at(r.P, s); blob(j % 2 ? gold : r.glow, h[0] + (rnd(j + 70 + k) - 0.5) * r.wide * 6 * (p - s + 0.2), h[1] + (rnd(j + 90 + k) - 0.5) * r.wide * 5 * (p - s + 0.2), 5 + 2 * n, a); } } });
      else { const r = ropes[0], e = cl(t / 300), k = 1 - e * e; if (r && e < 1) { rope(r, Math.max(0, k - 0.45), k, -t, 0.75 * (1 - e * 0.7)); const h = at(r.P, Math.max(0, k - 0.45)); blob(r.glow, h[0], h[1], 20, 0.8 * (1 - e)); blob(r.glow, tx, ty, to.h * 0.5 * (1 - e), 0.5 * (1 - e)); } }
      if (on && v > 0 && v < 1) { const o = 1 - (1 - v) ** 2.4, f = 1 - v;
        blob(glow, tx, ty, to.h * (0.5 + 0.28 * n) * (0.55 + 0.45 * o), (0.42 + 0.12 * n) * f ** 2.6); blob(gold, tx, ty, to.h * (0.24 + 0.1 * n), 0.85 * f ** 5); flare(tx, ty, to.h * (0.55 + 0.25 * n) * (0.6 + 0.4 * o), f ** 4, glow);
        for (let k = 0; k < Math.min(3, n + 1); k++) ring(tx, foot, to.w * (0.28 + (0.5 + 0.12 * n) * o * (1 - k * 0.24)), (5 + n) * f, k % 2 ? '#ffd24a' : ink, 0.8 * f ** 1.6);
        for (let k = 0; k < 5 + 6 * n; k++) { const A = Math.PI * 2 * rnd(k + 500), d = to.h * (0.16 + (0.34 + 0.16 * n) * o * (0.5 + 0.5 * rnd(k + 540))), L = (12 + 9 * n) * f; line(tx + Math.cos(A) * d, ty + Math.sin(A) * d, tx + Math.cos(A) * (d + L), ty + Math.sin(A) * (d + L), (2 + n * 0.6) * f + 0.4, k % 2 ? '#fff3c0' : ink, f); }
        // 重ねた時: 先に選んでいたモンスターとも光でつながり、みんなの足もとに輪が立つ
        if (n > 1) { const z = Math.sin(Math.min(1, v * 1.5) * Math.PI), o2 = seats.filter((s) => s.i !== i); o2.forEach((s, k) => { const X = s.x + s.w / 2, Y = s.y + s.h * 0.52; zig([tx, ty], [X, Y], Math.floor(t / 50) * 11 + k * 5, z); blob(beatQuestExGlow(beatQuestExTint(b.members[s.i].sp)), X, Y, s.h * 0.6, 0.6 * f ** 2); ring(X, s.y + s.h * 0.84, s.w * (0.3 + 0.6 * o), 5 * f, '#ffd24a', 0.7 * f ** 1.6); }); if (n > 2 && o2.length > 1) zig([o2[0].x + o2[0].w / 2, o2[0].y + o2[0].h * 0.52], [o2[1].x + o2[1].w / 2, o2[1].y + o2[1].h * 0.52], Math.floor(t / 50) * 11 + 31, z); }
        if (n > 2) { const p = root.querySelector('.bqx-s'), r = p && box(p); if (r) { g.globalAlpha = 0.4 * f ** 5; g.fillStyle = '#ffe28a'; g.fillRect(r.x, r.y, r.w, r.h); } }
      }
      g.restore(); if (t < (on ? T.end : T.off)) id = requestAnimationFrame(draw);
    }; id = requestAnimationFrame(draw);
    return done;
  }, []);
  return <div ref={ref} className="bqsg" data-beat-quest-ex-surge={surge.on ? surge.list.length : 'off'} aria-hidden="true"><canvas ref={cv} /></div>;
};
// ゲージそのものの動き(r1226-906・908): 押すと沈みながら束が左へぐっと縮み、跳ね上がると同時に右へ走り抜ける。「撃つ」が弾んで ✓ が付く。先に選んでいたゲージも一緒に響く。取り消すと、束がしぼんで戻る
//   1回の動き(0.6秒ほど)だけ。transform と opacity しか動かさない。続けて押した時にもう一度始まるよう、同じ中身の2つの名前(-a・-b)を交互に使う
//   .beat … 走り抜ける時だけ重ねる光(束をもう1枚 + 走る白い光)。字(z-index 3)より下
const beatQuestExStill = () => { try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) { /* 分からない時は動かす */ } return beatQuestFxLen() === 'none'; };
const BEAT_QUEST_EX_BEAT_FRAMES = (x) => `
@keyframes bqsgHit-${x}{0%{scale:1;translate:0 0}13%{scale:.95 .8;translate:0 4px}20%{scale:.95 .78;translate:0 4px}36%{scale:calc(1.02 + .012*var(--k)) calc(1.1 + .05*var(--k));translate:0 calc(-4px - 2px*var(--k))}60%{scale:.99 .94;translate:0 2px}80%{scale:1.005 1.03;translate:0 -1px}100%{scale:1;translate:0 0}}
@keyframes bqsgEcho-${x}{0%,8%{scale:1;translate:0 0}22%{scale:.98 .88;translate:0 2px}38%{scale:calc(1.01 + .01*var(--k)) calc(1.05 + .035*var(--k));translate:0 calc(-2px - 1.5px*var(--k))}62%{scale:.995 .97;translate:0 1px}100%{scale:1;translate:0 0}}
@keyframes bqsgOff-${x}{0%{scale:1}40%{scale:.96 .84;translate:0 3px}75%{scale:1.005 1.02;translate:0 0}100%{scale:1;translate:0 0}}
@keyframes bqsgBeam-${x}{0%{transform:none}14%{transform:scale(.3,1.25)}20%{transform:scale(.26,1.35)}34%{transform:scale(1.02,1.3)}48%{transform:scale(1,.86)}64%{transform:scale(1,1.08)}100%{transform:none}}
@keyframes bqsgSag-${x}{0%{transform:none}44%{transform:scale(.3,.5)}100%{transform:none}}
@keyframes bqsgWord-${x}{0%{scale:1}18%{scale:.78}36%{scale:1.16}60%{scale:.96}100%{scale:1}}
@keyframes bqsgOk-${x}{0%,22%{scale:0;rotate:-50deg}44%{scale:1.3;rotate:10deg}66%{scale:.92}100%{scale:1;rotate:0deg}}`;
const BEAT_QUEST_EX_SURGE_CSS = `.bqsg{position:absolute;inset:0;z-index:31;overflow:hidden;pointer-events:none}.bqsg canvas{position:absolute;inset:0;width:100%;height:100%}
.bqx-g.bt-on,.bqx-g.bt-echo{z-index:5}.bqx-g.bt-on{animation:bqsgHit-a .6s ease-out both}.bqx-g.bt-on.odd{animation-name:bqsgHit-b}.bqx-g.bt-echo{animation:bqsgEcho-a .6s ease-out both}.bqx-g.bt-echo.odd{animation-name:bqsgEcho-b}.bqx-g.bt-off{animation:bqsgOff-a .4s ease-out both}.bqx-g.bt-off.odd{animation-name:bqsgOff-b}
.bqx-g:is(.bt-on,.bt-echo) .beam{animation:bqsgBeam-a .6s ease-out both}.bqx-g:is(.bt-on,.bt-echo).odd .beam{animation-name:bqsgBeam-b}.bqx-g.bt-off .beam{animation:bqsgSag-a .4s ease-out both}.bqx-g.bt-off.odd .beam{animation-name:bqsgSag-b}
.bqp-mem:first-child .bqx-g{transform-origin:20% 50%}.bqp-mem:last-child .bqx-g{transform-origin:84% 50%} /* 両端のゲージは、内側へふくらむ(画面の端で切れない) */
.bqx-g b .ok{display:inline-block;font-style:normal;transform-origin:60% 60%}.bqx-g.bt-on>b{transform-origin:100% 60%;animation:bqsgWord-a .6s ease-out both}.bqx-g.bt-on.odd>b{animation-name:bqsgWord-b}.bqx-g.bt-on .ok{animation:bqsgOk-a .6s ease-out both}.bqx-g.bt-on.odd .ok{animation-name:bqsgOk-b}
.bqx-g .beat{position:absolute;z-index:2;inset:var(--in,0) 0;overflow:hidden;pointer-events:none}.bqx-g .beat i{position:absolute;inset:2.5px;background:url('images/ui/beat-quest-fx/ex-beam-core.webp') 0 100%/100% 400%;opacity:0;transform-origin:0 50%;animation:bqsgLit .6s ease-out both}
.bqx-g .beat u{position:absolute;top:50%;left:0;width:100%;height:150%;margin-top:-1px;translate:0 -50%;opacity:0;background:url('images/ui/beat-quest-fx/ex-beam-tip.webp') 100% 50%/auto 100% no-repeat,linear-gradient(90deg,#fff0,var(--c) 60%,#fff 88%,#fff0) 0 50%/88% 46% no-repeat;animation:bqsgRun .17s .115s cubic-bezier(.4,0,.6,1) both}
@keyframes bqsgLit{0%,19%{opacity:0}34%{opacity:calc(.5 + .15*var(--k))}100%{opacity:0}}@keyframes bqsgRun{0%{transform:translateX(-95%);opacity:1}92%{opacity:1}100%{transform:translateX(46%);opacity:0}}
${BEAT_QUEST_EX_BEAT_FRAMES('a')}${BEAT_QUEST_EX_BEAT_FRAMES('b')}
@media(prefers-reduced-motion:reduce){.bqx-g .beat{display:none}.bqx-g[class]{animation:none!important}}`;
