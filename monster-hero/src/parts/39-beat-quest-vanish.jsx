// ビートクエスト: 倒した敵が、光と音符になって消える演出(社長 r1226-242)。とどめ → 倒れる → 消える → 一息 → ファンファーレ(r1226-241)
//   敵の絵は形を変えずに、光らせて・見える範囲だけを変えて消す(伸ばす・切り分けるはしない)。描く面は1枚で、終わったら手放す。canvas の filter は使わない
//   見た目だけ。勝ち負け・報酬・進む順には触れない
// 時刻は、とどめが当たってからの ms。start … 消え始め・len … 消える長さ・end … 場面の終わり(この後に勝ちの曲と結果)
const BEAT_QUEST_VANISH_T = Object.freeze({ foe: { start: 1400, len: 760, end: 2420, n: 46 }, boss: { start: 1560, len: 1350, end: 3400, n: 96 }, quick: { start: 1100, len: 330, end: 1500, n: 24 } });
const beatQuestVanishStyle = () => (typeof window !== 'undefined' && window.__mhBqVanish === 'b' ? 'b' : 'a'); // 見本の間だけ、2つの案を持つ
// 番の記録から、消し方を決める。消えない時(まだ倒れていない・次の姿へ変わる)は null。quick … 演出「短く」と周回
const beatQuestVanishPlan = (b, last) => {
  if (!b || !last || b.over !== 'win' || !b.foe || b.foe.hp > 0 || (b.run && b.run.nextPhase) || (last.k !== 'ally' && last.k !== 'foe')) return null;
  const quick = beatQuestFxLen() === 'short' || !!(b.run && b.run.lap), T = BEAT_QUEST_VANISH_T[quick ? 'quick' : b.foe.kind === 'boss' ? 'boss' : 'foe'];
  return { ...T, quick, boss: !quick && b.foe.kind === 'boss', late: last.k === 'foe', final: !!(b.run && b.run.ended) }; // late … 敵の番(やけどなど)で倒れた。攻撃を見せた後に消える
};
const beatQuestVanishSe = (plan) => (plan.quick ? [[0, 'bit-note', -4, 1], [90, 'bit-note', -4, 1.26]] : plan.boss ? [[0, 'xmas-love-shimmer', -2, 1], [120, 'bit-note', -2, 1], [360, 'bit-note', -2, 1.12], [600, 'bit-note', -2, 1.26], [840, 'bit-note', -2, 1.5], [1080, 'bit-note', -2, 1.68], [1250, 'crit-ring', -12, 1]] : [[0, 'xmas-love-shimmer', -5, 1], [40, 'bit-note', -3, 1], [220, 'bit-note', -3, 1.12], [400, 'bit-note', -3, 1.26], [660, 'crit-ring', -13, 1]]);
const beatQuestVanishFile = (n) => (n.startsWith('xmas-') ? `audio/se-${n}.mp3` : beatQuestSeFile(n));
// 敵の体を、いまの姿勢のまま1枚に写す。返す物 { body 絵, light 同じ形の光, x, y 足もとから見た左上, w, h, pts 体のある所 }
const beatQuestVanishBake = (im, geo, z, q) => {
  const { w, h } = z, C = Math.cos, S = Math.sin, [l, t, r, d] = geo.box, iw = w / (r - l), ih = h / (d - t);
  const P = [[-w / 2, -h], [w / 2, -h], [w / 2, 0], [-w / 2, 0]].map(([x, y]) => { const X = x * C(z.r), Y = x * S(z.r); return [X - y * S(z.r), Y + y * C(z.r)]; }), x0 = Math.min(...P.map((p) => p[0])) - 2, y0 = Math.min(...P.map((p) => p[1])) - 2, W = Math.max(...P.map((p) => p[0])) + 2 - x0, H = Math.max(...P.map((p) => p[1])) + 2 - y0;
  const mk = (k, f) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(W * k)); c.height = Math.max(1, Math.ceil(H * k)); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.scale(k, k); f(g); return c; };
  const draw = (g) => { g.save(); g.translate(-x0, -y0); g.rotate(z.r); g.scale(z.face || 1, 1); g.beginPath(); g.rect(-w / 2, -h, w, h); g.clip(); g.drawImage(im, -w / 2 - l * iw, -h - t * ih, iw, ih); g.restore(); }, fill = (g) => { draw(g); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff3cc'; g.fillRect(0, 0, W, H); };
  const body = mk(q, draw), light = mk(q, fill), k = 40 / Math.max(W, H), map = mk(k, draw), pts = []; try { const D = map.getContext('2d').getImageData(0, 0, map.width, map.height).data; for (let i = 0; i < map.width * map.height; i++) if (D[i * 4 + 3] > 120) pts.push([(i % map.width + 0.5) / k, (Math.floor(i / map.width) + 0.5) / k]); } catch (e) { /* 読めない時は、体の真ん中から */ }
  return { body, light, x: x0, y: y0, w: W, h: H, pts: pts.length ? pts : [[W / 2, H / 2]] };
};
const beatQuestVanishDraw = {
  // 案A 光と音符にほどける: 体がやわらかく光り、足もとから上へ、光の波の線が通った所から音符になって昇る
  a: (g, B, p, N, s, rnd) => {
    const cl = (v) => Math.max(0, Math.min(1, v)), lit = cl(p / 0.16), e = cl((p - 0.14) / 0.56), I = BEAT_QUEST_WAVE_INK, y = (x) => B.h * (1 - e) + (Math.sin(x / B.w * 9 + p * 16) + Math.sin(x / B.w * 21 - p * 23) * 0.5) * 4 * s * (e > 0 && e < 1 ? 1 : 0);
    const cut = (up, dn) => { g.beginPath(); for (let i = 0; i <= 24; i++) g[i ? 'lineTo' : 'moveTo'](B.w * i / 24, y(B.w * i / 24) + dn); for (let i = 24; i >= 0; i--) g.lineTo(B.w * i / 24, up == null ? -4 : y(B.w * i / 24) + up); g.closePath(); g.clip(); };
    for (let i = 0; i < 2; i++) { const v = cl((p - 0.05 - i * 0.16) / 0.55); if (v > 0 && v < 1) beatQuestWaveRing(g, B.w / 2, B.h - 3 * s, B.w * (0.35 + 0.75 * v), 4 * s * (1 - v), i ? I.blue : I.gold, 0.8 * (1 - v), 0.26, 2.2 * s); }
    if (e < 1) { g.save(); cut(null, 0); g.drawImage(B.body, 0, 0, B.w, B.h); g.globalAlpha = 0.62 * lit; g.drawImage(B.light, 0, 0, B.w, B.h); g.restore(); if (e > 0) { g.save(); cut(-9 * s, 0); g.drawImage(B.light, 0, 0, B.w, B.h); g.restore(); } }
    for (let i = 0; i < N; i++) {
      const P = B.pts[Math.floor(rnd(i) * B.pts.length)], at = 0.14 + 0.56 * (1 - P[1] / B.h), a = (p - at) / (0.28 + 0.2 * rnd(i + 500)); if (a <= 0 || a >= 1) continue;
      const up = Math.pow(a, 0.8) * (80 + 170 * rnd(i + 900)) * s, X = P[0] + Math.sin(a * 5 + i) * 12 * s, Y = P[1] - up, v = Math.min(1, a / 0.15) * (1 - Math.pow(a, 3)), ink = [I.gold, I.blue, I.gold, I.violet][i % 4];
      if (i % 5 < 2) { beatQuestWaveOrb(g, X, Y, 22 * s, ink, 0.55 * v); beatQuestWaveNote(g, X, Y, (9.5 + 6 * rnd(i + 70)) * s, Math.sin(a * 4 + i) * 0.35, i % 4 === 3 ? I.violet : i % 2 ? I.blue : I.warm, v); } else beatQuestWaveOrb(g, X, Y, (4.5 + 6 * rnd(i + 30)) * s, ink, v);
    }
  },
  // 案B 音の波で光の玉になる: 波が体から広がり、体が光に変わって小さな玉に集まる → 浮かんで、はじけて音符が輪になって広がる
  b: (g, B, p, N, s, rnd) => {
    const cl = (v) => Math.max(0, Math.min(1, v)), ez = (v) => v * v * (3 - 2 * v), I = BEAT_QUEST_WAVE_INK, lit = cl(p / 0.24), k = 1 - ez(cl((p - 0.24) / 0.24)), rise = 74 * s * ez(cl((p - 0.3) / 0.28)), cx = B.w / 2, cy = B.h / 2 - rise, pop = cl((p - 0.6) / 0.4), M = Math.max(B.w, B.h);
    for (let i = 0; i < 3; i++) { const v = cl((p - i * 0.11) / 0.4); if (v > 0 && v < 1) beatQuestWaveRing(g, cx, B.h / 2, M * (0.3 + 0.75 * v), 9 * s * (1 - v * 0.6), [I.gold, I.blue, I.violet][i], 0.85 * (1 - v), 1, 2.6 * s); }
    if (k > 0.02) { g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-cx, -B.h / 2); if (lit < 1) g.drawImage(B.body, 0, 0, B.w, B.h); g.globalAlpha = lit; g.drawImage(B.light, 0, 0, B.w, B.h); g.restore(); }
    const orb = cl((p - 0.26) / 0.2) * (1 - cl(pop / 0.18)); beatQuestWaveOrb(g, cx, cy, (34 + 5 * Math.sin(p * 40)) * s * (0.6 + 0.4 * orb), I.gold, orb); beatQuestWaveOrb(g, cx, cy, 15 * s, I.warm, orb);
    if (pop > 0) {
      const o = 1 - Math.pow(1 - pop, 2.4); beatQuestWaveOrb(g, cx, cy, M * 0.55 * o, I.warm, 0.5 * (1 - pop) ** 2); beatQuestWaveRing(g, cx, cy, M * 0.72 * o, 8 * s * (1 - pop), I.gold, 1 - pop, 1, 3 * s);
      for (let i = 0; i < N; i++) { const nt = i % 4 === 0, a = i / N * Math.PI * 2 + rnd(i) * 0.3, R = M * (nt ? 0.62 : 0.3 + 0.55 * rnd(i + 40)) * o, X = cx + Math.cos(a) * R, Y = cy + Math.sin(a) * R * 0.86 - 26 * s * pop, v = 1 - pop ** 2.5, ink = [I.gold, I.blue, I.violet][i % 3]; if (nt) { beatQuestWaveOrb(g, X, Y, 22 * s, ink, 0.5 * v); beatQuestWaveNote(g, X, Y, (11 + 4 * rnd(i + 9)) * s, Math.sin(a) * 0.3, [I.warm, I.blue, I.violet][(i / 4) % 3 | 0], v); } else beatQuestWaveOrb(g, X, Y, (3 + 4 * rnd(i + 20)) * s, ink, v); }
    }
  },
};
// 消す。host … 舞台の面を入れた箱・seatAt(q) … 当たってから q ms の敵の場所(足もと x・y、大きさ、傾き、向き)・at … 消え始める時刻(場面の始めから)・hide … 舞台の敵を隠す。返す物 = 片付ける関数
const beatQuestVanishPlay = ({ host, b, plan, at, hit, seatAt, hide, muted }) => {
  const timers = [], held = [], T0 = performance.now(), later = (ms, f) => timers.push(setTimeout(f, Math.max(0, ms))); let dead = false, id = 0, cv = null, B = null;
  const geo = beatQuestBoutGeo(b.foe.sp, null, beatQuestFoeImg(b.foe)), pic = geo && geo.ok ? msxFxLoadImg(geo.src) : Promise.resolve(null), style = beatQuestVanishStyle(), rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const SE = beatQuestVanishSe(plan), sing = typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function'; if (sing) SE.forEach(([, n]) => Audio_.preloadSE(beatQuestVanishFile(n)));
  const free = () => { if (cv) { cv.remove(); cv.width = cv.height = 1; cv = null; } if (B) { B.body.width = B.light.width = 1; B = null; } };
  void pic.then((im) => {
    if (dead || !im) return; const z0 = seatAt(at - hit); if (!z0) return; const W = host.clientWidth, H = host.clientHeight, q = Math.min(2, window.devicePixelRatio || 1, 1100 / Math.max(W, H)), r9 = (z0.r || 0) + (z0.spin || 0);
    later(at - (performance.now() - T0) - 160, () => { // 写すのは始まる少し前(当たった瞬間の仕事に重ねない)
      if (dead) return; B = beatQuestVanishBake(im, geo, { ...z0, r: r9 }, q); cv = document.createElement('canvas'); cv.width = Math.round(W * q); cv.height = Math.round(H * q); cv.setAttribute('data-beat-quest-vanish', style); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none'; host.appendChild(cv); const g = cv.getContext('2d'), s = Math.max(0.7, Math.min(1.5, Math.min(W, H) / 390)); let gone = false;
      const draw = () => { id = 0; if (dead || !cv) return; const now = performance.now() - T0, p = (now - at) / plan.len; if (p >= 0) { if (p >= 1.02) { free(); return; } if (!gone) { gone = true; hide(); } const z = seatAt(now - hit) || z0, k = z.h / z0.h; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.translate(z.x, z.y); g.scale(k, k); g.translate(B.x, B.y); beatQuestVanishDraw[style](g, B, Math.min(1, p), plan.n, s, rnd); } id = requestAnimationFrame(draw); }; id = requestAnimationFrame(draw);
    });
  });
  if (sing) SE.forEach(([ms, n, db, rate]) => later(at + ms, () => { if (muted()) return; Promise.resolve(Audio_.fgPlaySeFile(beatQuestVanishFile(n), { db: db + BEAT_QUEST_SE.master, now: true, ...(rate !== 1 ? { rate } : {}), wanted: () => !dead })).then((h) => { if (!h) return; if (dead) h.stop(0.05); else if (/shimmer/.test(n)) { held.push(h); later(at + plan.len - (performance.now() - T0), () => { try { h.stop(0.45); } catch (e) { /* もう終わった音 */ } }); } }).catch(() => {}); }));
  // 最後の敵の時は、流れている曲をすっと消す(次の戦いが続く時は、曲を続ける)
  if (plan.final) later(at - 200, () => { if (BEAT_QUEST_CARRY.audio) beatQuestCarryFade(Math.min(900, plan.len)); else if (typeof Audio_ === 'object' && Audio_ && Audio_.fadeOutBGM) void Audio_.fadeOutBGM(Math.min(900, plan.len)); });
  return () => { dead = true; if (id) cancelAnimationFrame(id); timers.forEach(clearTimeout); held.forEach((h) => { try { h.stop(0.2); } catch (e) { /* もう終わった音 */ } }); free(); };
};
// 場面の後に戦いの画面へ戻った時、消えた敵を出したままにしない
const beatQuestFoeGone = (b) => !!(b && b.over === 'win' && b.foe && b.foe.hp <= 0 && !(b.run && b.run.nextPhase));
const BEAT_QUEST_VANISH_CSS = `
.bqv-camp[data-bq-foe-gone] .bqp-foe-art{visibility:hidden}
.mhqs.bqp.ko:not(.bqbout) .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out,bqVanishStill .8s 1.95s ease-in forwards}
@keyframes bqVanishStill{0%{filter:brightness(1);opacity:1}45%{filter:brightness(2.4) saturate(.4);opacity:1}100%{filter:brightness(3) saturate(0);opacity:0}}
`;
