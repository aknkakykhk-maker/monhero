// ── ビートクエスト: EX のゲージを押した時の演出(社長 r1226-900「重ねるほど強くする」) ──
//   押す → ゲージから光が走り、撃つ板のモンスターに集まる。2体・3体と重ねるほど、音が高く、光が強く、モンスターどうしが光でつながる。取り消すと、しゅんと戻る
//   見た目と音だけ。選ぶ・撃つ・戻すのは待たせない(出ている間も押せる)。1回で終わり、キャンバスは手放す
const BEAT_QUEST_EX_SURGE_T = Object.freeze({ go: 300, hit: 315, end: 720, off: 260 });
const BEAT_QUEST_EX_SURGE_AT = new Map(); // モンスターがいた所(取り消した時に、そこから戻す)
// 押した操作の中で鳴らす(iPhone)。n … いま選んでいる数。音は tools/art-sources/battle-se/beatquest-ex-up.py
const BEAT_QUEST_EX_SURGE_SE = Object.freeze(['ex-up-1', 'ex-up-2', 'ex-up-3', 'ex-off']);
const beatQuestExSurgeSe = (on, n) => { if (typeof Audio_ !== 'object' || !Audio_ || typeof Audio_.fgPlaySeFile !== 'function') return; Audio_.fgPlaySeFile(beatQuestSeFile(on ? `ex-up-${Math.max(1, Math.min(3, n))}` : 'ex-off'), { db: BEAT_QUEST_SE.master + (on ? 1 : 0), now: true, wanted: beatQuestSeSoon() }); };
const beatQuestExGlow = (() => { const made = new Map(); return (c) => { if (!made.has(c)) { if (made.size > 8) made.clear(); const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, '#ffffff'); a.addColorStop(0.18, '#fff6d8'); a.addColorStop(0.42, `${c}b0`); a.addColorStop(1, `${c}00`); g.fillStyle = a; g.fillRect(0, 0, 64, 64); made.set(c, k); } return made.get(c); }; })();
// surge … { i 隊員, on 選んだか, list 選んでいる並び(取り消した時は、残りの並び) }
const BeatQuestExSurge = ({ b, surge, onDone }) => {
  const ref = React.useRef(null), cv = React.useRef(null);
  React.useLayoutEffect(() => {
    const T = BEAT_QUEST_EX_SURGE_T, el = ref.current, root = el.closest('[data-beat-quest-battle]'), { i, on, list } = surge, n = on ? list.length : 1, anims = []; let id = 0, dead = false;
    const still = (() => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })() || beatQuestFxLen() === 'none';
    const R0 = beatQuestCoachRectOf(el), box = (x) => { const r = beatQuestCoachRectOf(x); return { x: r.left - R0.left, y: r.top - R0.top, w: r.width, h: r.height }; };
    const mem = root && root.querySelectorAll('[data-beat-quest-mem]')[i], gauge = mem && mem.querySelector('.bqx-g'), mates = on && root ? list.filter((k) => k !== i).map((k) => { const g = root.querySelectorAll('[data-beat-quest-mem]')[k]?.querySelector('.bqx-g'); return g ? { ...box(g), i: k } : null; }).filter(Boolean) : [], figs = root ? [...root.querySelectorAll('.bqx-s .who')] : [], from = gauge && box(gauge), was = BEAT_QUEST_EX_SURGE_AT.get(i);
    figs.forEach((f, k) => BEAT_QUEST_EX_SURGE_AT.set(list[k], box(f)));
    const seats = figs.map((f, k) => ({ ...box(f), i: list[k], f })), to = on ? seats.find((s) => s.i === i) : was, fin = setTimeout(onDone, on ? T.end : T.off), done = () => { dead = true; if (id) cancelAnimationFrame(id); clearTimeout(fin); anims.forEach((a) => { try { a.cancel(); } catch (e) { /* もう終わった動き */ } }); if (cv.current) cv.current.width = cv.current.height = 1; };
    const go = (x, f, o) => { if (x && x.animate) anims.push(x.animate(f, o)); };
    if (on) { go(gauge, [{ filter: 'brightness(1)' }, { filter: 'brightness(2.4)', offset: 0.18 }, { filter: 'brightness(1)' }], { duration: 420 }); if (!still) seats.forEach((s) => go(s.f, s.i === i ? [{ scale: '.86', filter: 'brightness(.5)' }, { scale: '.9', filter: 'brightness(.7)', offset: 0.38 }, { scale: '1.12', filter: 'brightness(2.2)', offset: 0.47 }, { scale: '1', filter: 'brightness(1)' }] : [{ filter: 'brightness(1)', scale: '1' }, { filter: 'brightness(1)', scale: '1', offset: 0.43 }, { filter: 'brightness(1.8)', scale: '1.06', offset: 0.52 }, { filter: 'brightness(1)', scale: '1' }], { duration: T.end, easing: 'ease-out' })); }
    else go(gauge, [{ filter: 'brightness(1.5) saturate(.4)' }, { filter: 'brightness(1)' }], { duration: T.off });
    if (still || !from || !to || !cv.current) return done;
    const W = el.offsetWidth, H = el.offsetHeight, q = Math.min(1.5, window.devicePixelRatio || 1), c = cv.current, g = c.getContext('2d'); c.width = Math.round(W * q); c.height = Math.round(H * q);
    const ink = beatQuestExTint(b.members[i].sp), glow = beatQuestExGlow(ink), gold = beatQuestExGlow('#ffd24a'), rnd = (k) => { const v = Math.sin(k * 91.7 + i * 17.3 + 3.1) * 43758.5453; return v - Math.floor(v); }, cl = (v) => Math.max(0, Math.min(1, v)), N = on ? 12 + 8 * n : 14;
    const tx = to.x + to.w / 2, ty = to.y + to.h * 0.52, foot = to.y + to.h * 0.96, blob = (s, x, y, r, a) => { if (a <= 0 || r <= 0) return; g.globalAlpha = Math.min(1, a); g.drawImage(s, x - r, y - r, r * 2, r * 2); }, line = (x0, y0, x1, y1, w, col, a) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
    // 光の筋: ゲージのあちこちから出て、外へふくらんでから1点へ集まる(取り消しは逆向き)
    const rays = Array.from({ length: N }, (_, k) => { const ax = from.x + from.w * (0.08 + 0.84 * rnd(k)), ay = from.y + from.h * (0.3 + 0.4 * rnd(k + 40)), bx = tx + (rnd(k + 80) - 0.5) * to.w * 0.34, by = ty + (rnd(k + 120) - 0.5) * to.h * 0.4, side = (rnd(k + 160) - 0.5) * Math.max(120, to.h * 1.3); return { ax, ay, bx, by, cx: (ax + bx) / 2 + side, cy: (ay + by) / 2 - 26 * (rnd(k + 200) - 0.3), late: rnd(k + 240) * 0.34, gold: k % 3 === 0, w: 2.4 + 2.6 * rnd(k + 280) + n * 0.5 }; });
    const at = (r, p) => { const u = 1 - p; return [u * u * r.ax + 2 * u * p * r.cx + p * p * r.bx, u * u * r.ay + 2 * u * p * r.cy + p * p * r.by]; };
    const ring = (x, y, rx, w, col, a) => { if (a <= 0 || w <= 0) return; g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI * 2); g.stroke(); };
    const zig = (A, B, k, a) => { const m = 7, P = Array.from({ length: m + 1 }, (_, j) => { const t = j / m, o = j && j < m ? (rnd(j * 7 + k) - 0.5) * 30 : 0; return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + o]; }), draw = (w, col) => { g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); P.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }; draw(7, '#ffb020'); draw(3, '#ffffff'); };
    const t0 = performance.now(), draw = () => {
      id = 0; if (dead) return; const t = performance.now() - t0; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.lineCap = 'round'; g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
      const u = t / (on ? T.go : T.off), v = cl((t - T.hit) / (T.end - T.hit));
      rays.forEach((r, k) => { const p0 = cl((u - r.late) / (1 - r.late)); if (p0 <= 0 || p0 >= 1) return; const p = on ? p0 * p0 * (3 - 2 * p0) : 1 - p0 * (2 - p0), z = on ? Math.max(0, p - 0.2) : Math.min(1, p + 0.14), [x, y] = at(r, p), [X, Y] = at(r, z), a = on ? 0.95 : 0.55 * (1 - p0); line(X, Y, x, y, r.w * 2, r.gold ? '#ffb52e' : ink, a * 0.8); line((X + x) / 2, (Y + y) / 2, x, y, r.w * 0.8, '#ffffff', a); blob(r.gold ? gold : glow, x, y, 9 + n * 2 + 5 * rnd(k + 9), a); });
      // 先に選んでいたゲージへ、光の玉が弧を描いて渡る → 着いた所で輪がはじける
      if (from && mates.length) mates.forEach((m, k) => { const ax = from.x + from.w / 2, ay = from.y + 2, bx = m.x + m.w / 2, by = m.y + 2, hi = Math.min(ay, by) - 20 - Math.abs(bx - ax) * 0.16, p = cl((t - 90 - k * 40) / 200), e = cl((t - 290 - k * 40) / 300), col = beatQuestExTint(b.members[m.i].sp), pos = (x) => [ax + (bx - ax) * x, (1 - x) ** 2 * ay + 2 * x * (1 - x) * hi + x * x * by];
        if (p > 0 && p < 1) { for (let j = 0; j < 9; j++) { const a0 = pos(Math.max(0, p - j * 0.05)), a1 = pos(Math.max(0, p - (j + 1) * 0.05)); line(a0[0], a0[1], a1[0], a1[1], (9 - j) * 0.9, j % 2 ? '#ffd24a' : '#ffffff', 0.95 * (1 - j / 9)); } blob(gold, ...pos(p), 15 + 3 * n, 1); }
        if (e > 0 && e < 1) { blob(beatQuestExGlow(col), bx, m.y + m.h / 2, m.w * (0.3 + 0.4 * e), 0.9 * (1 - e)); for (let j = 0; j < 8; j++) { const A = Math.PI * (1 + (j + 0.5) / 8), d = 8 + 26 * (1 - (1 - e) ** 2), L = 12 * (1 - e); line(bx + Math.cos(A) * d * 1.6, by + Math.sin(A) * d, bx + Math.cos(A) * (d * 1.6 + L), by + Math.sin(A) * (d + L), 2.6, j % 2 ? '#fff3c0' : col, 1 - e); } } });
      if (on && v > 0 && v < 1) { const o = 1 - (1 - v) ** 2.4, f = 1 - v;
        blob(glow, tx, ty, to.h * (0.5 + 0.28 * n) * (0.55 + 0.45 * o), (0.5 + 0.16 * n) * f ** 1.5); blob(gold, tx, ty, to.h * (0.26 + 0.16 * n), 0.85 * f ** 2);
        for (let k = 0; k < n + 1; k++) ring(tx, foot, to.w * (0.28 + (0.5 + 0.2 * n) * o * (1 - k * 0.2)), (7 + n) * f, k % 2 ? '#ffd24a' : ink, f);
        for (let k = 0; k < 5 + 6 * n; k++) { const A = Math.PI * 2 * rnd(k + 500), d = to.h * (0.16 + (0.34 + 0.16 * n) * o * (0.5 + 0.5 * rnd(k + 540))), L = (12 + 9 * n) * f; line(tx + Math.cos(A) * d, ty + Math.sin(A) * d, tx + Math.cos(A) * (d + L), ty + Math.sin(A) * (d + L), (2 + n * 0.6) * f + 0.4, k % 2 ? '#fff3c0' : ink, f); }
        // 重ねた時: 先に選んでいたモンスターとも光でつながり、みんなの足もとに輪が立つ
        if (n > 1) { const z = Math.sin(Math.min(1, v * 1.5) * Math.PI), o2 = seats.filter((s) => s.i !== i); o2.forEach((s, k) => { const X = s.x + s.w / 2, Y = s.y + s.h * 0.52; zig([tx, ty], [X, Y], Math.floor(t / 50) * 11 + k * 5, z); blob(beatQuestExGlow(beatQuestExTint(b.members[s.i].sp)), X, Y, s.h * 0.6, 0.6 * f); ring(X, s.y + s.h * 0.96, s.w * (0.3 + 0.6 * o), 7 * f, '#ffd24a', f); }); if (n > 2 && o2.length > 1) zig([o2[0].x + o2[0].w / 2, o2[0].y + o2[0].h * 0.52], [o2[1].x + o2[1].w / 2, o2[1].y + o2[1].h * 0.52], Math.floor(t / 50) * 11 + 31, z); }
        if (n > 2) { const p = root.querySelector('.bqx-s'), r = p && box(p); if (r) { g.globalAlpha = 0.5 * f ** 2; g.fillStyle = '#ffe28a'; g.fillRect(r.x, r.y, r.w, r.h); } }
      }
      if (t < (on ? T.end : T.off)) id = requestAnimationFrame(draw);
    }; id = requestAnimationFrame(draw);
    return done;
  }, []);
  return <div ref={ref} className="bqsg" data-beat-quest-ex-surge={surge.on ? surge.list.length : 'off'} aria-hidden="true"><canvas ref={cv} /></div>;
};
// ゲージそのものの動き(r1226-906): 押すと沈んでから跳ね上がり、中を光が走り、ふちの稲妻が強くなり、「撃つ」が弾んで ✓ が付く。先に選んでいたゲージも、少し遅れて響く。取り消すと、しぼんで戻る
//   1回の動き(0.5秒ほど)だけ。続けて押した時にもう一度始まるよう、同じ中身の2つの名前(-a・-b)を交互に使う
const BEAT_QUEST_EX_BEAT_FRAMES = (x) => `
@keyframes bqsgHit-${x}{0%{scale:1;translate:0 0}14%{scale:.95 .7;translate:0 5px}40%{scale:calc(1.05 + .025*var(--k)) calc(1.12 + .06*var(--k));translate:0 calc(-5px - 2px*var(--k))}62%{scale:.985 .92;translate:0 2px}80%{scale:1.01 1.03;translate:0 -1px}100%{scale:1;translate:0 0}}
@keyframes bqsgEcho-${x}{0%{scale:1;translate:0 0}22%{scale:.98 .88;translate:0 2px}52%{scale:calc(1.02 + .015*var(--k)) calc(1.05 + .035*var(--k));translate:0 calc(-2px - 1.5px*var(--k))}78%{scale:.995 .97;translate:0 1px}100%{scale:1;translate:0 0}}
@keyframes bqsgOff-${x}{0%{scale:1.03 1.06}45%{scale:.9 .62;translate:0 3px}75%{scale:1.01 1.03;translate:0 0}100%{scale:1;translate:0 0}}
@keyframes bqsgWord-${x}{0%{scale:1}20%{scale:.7}48%{scale:1.42}72%{scale:.94}100%{scale:1}}
@keyframes bqsgOk-${x}{0%,26%{scale:0;rotate:-50deg}56%{scale:1.9;rotate:12deg}78%{scale:.9}100%{scale:1;rotate:0deg}}`;
const BEAT_QUEST_EX_SURGE_CSS = `.bqsg{position:absolute;inset:0;z-index:31;overflow:hidden;pointer-events:none}.bqsg canvas{position:absolute;inset:0;width:100%;height:100%}
.bqx-g.bt-on,.bqx-g.bt-echo{z-index:5}.bqx-g.bt-on{animation:bqsgHit-a .5s ease-out both}.bqx-g.bt-on.odd{animation-name:bqsgHit-b}.bqx-g.bt-echo{animation:bqsgEcho-a .46s .17s ease-out both}.bqx-g.bt-echo.odd{animation-name:bqsgEcho-b}.bqx-g.bt-off{animation:bqsgOff-a .34s ease-out both}.bqx-g.bt-off.odd{animation-name:bqsgOff-b}
.bqx-g b .ok{display:inline-block;font-style:normal}.bqx-g.bt-on>b{animation:bqsgWord-a .46s .05s ease-out both}.bqx-g.bt-on.odd>b{animation-name:bqsgWord-b}.bqx-g.bt-on .ok{animation:bqsgOk-a .5s .05s ease-out both}.bqx-g.bt-on.odd .ok{animation-name:bqsgOk-b}
.bqx-g .beat{position:absolute;z-index:2;inset:var(--in,0) 0;pointer-events:none}.bqx-g .beat i{position:absolute;inset:2px;overflow:hidden}.bqx-g .beat i::before{content:'';position:absolute;top:0;bottom:0;left:0;width:70%;background:linear-gradient(90deg,#fff0,#fffbe0d9 55%,#fff 82%,#fff0);transform:translateX(-110%);animation:bqsgRun .34s .09s cubic-bezier(.5,0,.3,1) both}
.bqx-g.bt-echo .beat i::before{animation-delay:.27s}.bqx-g.bt-off .beat i{background:#0a0503;opacity:0;animation:bqsgDim .3s ease-out both}.bqx-g.bt-off .beat i::before{content:none}
.bqx-g .beat u{position:absolute;inset:-9px -7px;overflow:hidden;opacity:0;animation:bqsgZap calc(.34s + .06s*var(--k)) .12s linear both}.bqx-g .beat u+u{inset:-5px -4px;scale:-1 1;animation-delay:.2s}.bqx-g .beat u::before{content:'';position:absolute;left:0;top:0;width:800%;height:100%;background:var(--z) 0 0/100% 100% no-repeat;animation:bqxZap .36s steps(8) 2 both}.bqx-g.bt-echo .beat u{animation-delay:.3s}
@keyframes bqsgRun{to{transform:translateX(150%)}}@keyframes bqsgDim{0%{opacity:0}35%{opacity:.62}100%{opacity:0}}@keyframes bqsgZap{0%{opacity:0}12%,70%{opacity:1}100%{opacity:0}}
${BEAT_QUEST_EX_BEAT_FRAMES('a')}${BEAT_QUEST_EX_BEAT_FRAMES('b')}
@media(prefers-reduced-motion:reduce){.bqx-g .beat{display:none}}`;
