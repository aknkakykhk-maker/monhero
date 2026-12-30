// ビートクエスト: 倒した敵が、光と音符になって消える演出(社長 r1226-242)。とどめ → 倒れる → 消える → 一息 → ファンファーレ(r1226-241)
//   見え方は社長が選んだ「光の玉ではじける」(r1226-290): 体から音の波が広がる → 体が光になって小さな玉に集まる →「撃破!」の字が入る所まで浮かぶ → はじけて字が出て、音符が字の外側へ輪になって広がる
//   敵の絵は形を変えずに、光らせて・同じ割合で小さくする(伸ばす・切り分けるはしない)。描く面は1枚で、終わったら手放す。canvas の filter は使わない
//   見た目だけ。勝ち負け・報酬・進む順には触れない
// 時刻は、とどめが当たってからの ms。start … 消え始め・len … 消える長さ・end … 場面の終わり(この後に勝ちの曲と結果)
const BEAT_QUEST_VANISH_T = Object.freeze({ foe: { start: 1400, len: 860, end: 2780, n: 52 }, boss: { start: 1560, len: 1350, end: 3560, n: 84 }, quick: { start: 1060, len: 340, end: 1580, n: 28 } });
const BEAT_QUEST_VANISH_POP = 0.6; // 消える長さの中で、光の玉がはじける所。ここで「撃破!」の字が、玉の中から出る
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
// 1コマ。C … はじける所 { x, y, rx, ry }(rx・ry は字の外側までの幅と高さの半分。音符はこの外へ並ぶ)
const beatQuestVanishDraw = (g, B, p, N, s, rnd, C) => {
  const cl = (v) => Math.max(0, Math.min(1, v)), ez = (v) => v * v * (3 - 2 * v), I = BEAT_QUEST_WAVE_INK, lit = cl(p / 0.22), k = 1 - ez(cl((p - 0.22) / 0.24)), go = ez(cl((p - 0.3) / 0.28)), cx = B.w / 2 + (C.x - B.w / 2) * go, cy = B.h / 2 + (C.y - B.h / 2) * go, pop = cl((p - BEAT_QUEST_VANISH_POP) / (1 - BEAT_QUEST_VANISH_POP)), M = Math.max(B.w, B.h);
  for (let i = 0; i < 3; i++) { const v = cl((p - i * 0.1) / 0.4); if (v > 0 && v < 1) beatQuestWaveRing(g, B.w / 2, B.h / 2, M * (0.3 + 0.7 * v), 9 * s * (1 - v * 0.6), [I.gold, I.blue, I.violet][i], 0.85 * (1 - v), 1, 2.6 * s); }
  if (k > 0.02 && B.body) { g.save(); g.translate(cx, cy); g.scale(k, k); g.translate(-B.w / 2, -B.h / 2); if (lit < 1) g.drawImage(B.body, 0, 0, B.w, B.h); g.globalAlpha = lit; g.drawImage(B.light, 0, 0, B.w, B.h); g.restore(); }
  const orb = cl((p - 0.24) / 0.2) * (1 - cl(pop / 0.16)); beatQuestWaveOrb(g, cx, cy, (40 + 5 * Math.sin(p * 40)) * s, I.gold, orb); beatQuestWaveOrb(g, cx, cy, 18 * s, I.warm, orb);
  for (let i = 0; i < 7; i++) { const v = cl((p - 0.32 - i * 0.03) / 0.22); if (v > 0 && v < 1) beatQuestWaveOrb(g, B.w / 2 + (C.x - B.w / 2) * ez(v) * 0.94 + Math.sin(i * 2.3) * 10 * s, B.h / 2 + (C.y - B.h / 2) * ez(v) * 0.94 + Math.cos(i * 1.7) * 10 * s, 6 * s * (1 - v * 0.5), i % 2 ? I.blue : I.gold, Math.sin(v * Math.PI)); } // 玉の後ろに続く光
  if (pop <= 0) return;
  const o = 1 - (1 - pop) ** 2.6, edge = (a) => { const x = Math.abs(Math.cos(a)) / C.rx, y = Math.abs(Math.sin(a)) / C.ry; return 1 / Math.pow(x ** 4 + y ** 4, 0.25); }; // 字の四角を丸くした形
  beatQuestWaveOrb(g, cx, cy, C.rx * 1.25 * o, I.warm, 0.55 * (1 - pop) ** 2);
  for (let i = 0; i < 2; i++) { const e = Math.max(0, o - i * 0.14); if (e > 0) beatQuestWaveRing(g, cx, cy, C.rx * (1.12 + 0.16 * i) * e, 7 * s * (1 - pop), i ? I.blue : I.gold, (1 - pop) * (i ? 0.7 : 1), Math.min(1, (C.ry / C.rx) * 1.25), 3 * s); }
  for (let i = 0; i < N; i++) { const nt = i % 4 === 0, a = i / N * Math.PI * 2 + rnd(i) * 0.2, R = edge(a) * (nt ? 1.12 + 0.1 * rnd(i + 60) : 1.02 + 0.5 * rnd(i + 40)) * o, X = cx + Math.cos(a) * R, Y = cy + Math.sin(a) * R - 14 * s * pop, v = 1 - pop ** 3, ink = [I.gold, I.blue, I.violet][i % 3]; if (nt) { beatQuestWaveOrb(g, X, Y, 22 * s, ink, 0.5 * v); beatQuestWaveNote(g, X, Y, (11 + 4 * rnd(i + 9)) * s, Math.sin(a) * 0.3, [I.warm, I.blue, I.violet][(i / 4) % 3 | 0], v); } else beatQuestWaveOrb(g, X, Y, (3 + 4 * rnd(i + 20)) * s, ink, v); }
};
// 消す。host … 舞台の面を入れた箱・seatAt(q) … 当たってから q ms の敵の場所(足もと x・y、大きさ、傾き、向き)・at … 消え始める時刻(場面の始めから)・hide … 舞台の敵を隠す。返す物 = 片付ける関数
// burst() … はじける所の、字の四角 [左, 上, 右, 下](舞台の座標)
const beatQuestVanishPlay = ({ host, b, plan, at, hit, seatAt, hide, burst, muted }) => {
  const timers = [], held = [], T0 = performance.now(), later = (ms, f) => timers.push(setTimeout(f, Math.max(0, ms))); let dead = false, id = 0, cv = null, B = null;
  const geo = beatQuestBoutGeo(b.foe.sp, null, beatQuestFoeImg(b.foe)), pic = geo ? Promise.resolve(geo.job).then(() => geo.ok ? msxFxLoadImg(geo.src) : null).catch(() => null) : Promise.resolve(null), rnd = (i) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const SE = beatQuestVanishSe(plan), sing = typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function'; if (sing) SE.forEach(([, n]) => Audio_.preloadSE(beatQuestVanishFile(n)));
  const free = () => { if (cv) { cv.remove(); cv.width = cv.height = 1; cv = null; } if (B) { B.body.width = B.light.width = 1; B = null; } };
  void pic.then((im) => {
    if (dead || !im || performance.now()-T0 >= at+plan.len) return; const z0 = seatAt(at - hit); if (!z0) return; const W = host.clientWidth, H = host.clientHeight, q = Math.min(2, window.devicePixelRatio || 1, 1100 / Math.max(W, H)), r9 = (z0.r || 0) + (z0.spin || 0);
    later(at - (performance.now() - T0) - 160, () => { // 写すのは始まる少し前(当たった瞬間の仕事に重ねない)
      if (dead) return; B = beatQuestVanishBake(im, geo, { ...z0, r: r9 }, q); cv = document.createElement('canvas'); cv.width = Math.round(W * q); cv.height = Math.round(H * q); cv.setAttribute('data-beat-quest-vanish', ''); cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none'; host.appendChild(cv); const g = cv.getContext('2d'), s = Math.max(0.7, Math.min(1.5, Math.min(W, H) / 390)); const S9 = burst() || [z0.x - 90, z0.y - z0.h * 0.6 - 30, z0.x + 90, z0.y - z0.h * 0.6 + 30], pad = 26 * s; let gone = false;
      const draw = () => { id = 0; if (dead || !cv) return; const now = performance.now() - T0, p = (now - at) / plan.len; if (p >= 0) { if (p >= 1.02) { free(); return; } if (!gone) { gone = true; hide(); } const z = seatAt(now - hit) || z0, k = z.h / z0.h; g.setTransform(q, 0, 0, q, 0, 0); g.clearRect(0, 0, W, H); g.translate(z.x, z.y); g.scale(k, k); g.translate(B.x, B.y); beatQuestVanishDraw(g, B, Math.min(1, p), plan.n, s, rnd, { x: ((S9[0] + S9[2]) / 2 - z.x) / k - B.x, y: ((S9[1] + S9[3]) / 2 - z.y) / k - B.y, rx: ((S9[2] - S9[0]) / 2 + pad) / k, ry: ((S9[3] - S9[1]) / 2 + pad) / k }); } id = requestAnimationFrame(draw); }; id = requestAnimationFrame(draw);
    });
  });
  if (sing) SE.forEach(([ms, n, db, rate]) => later(at + ms, () => { if (muted()) return; Promise.resolve(Audio_.fgPlaySeFile(beatQuestVanishFile(n), { db: db + BEAT_QUEST_SE.master, now: true, ...(rate !== 1 ? { rate } : {}), wanted: beatQuestSeSoon(() => !dead) })).then((h) => { if (!h) return; if (dead) h.stop(0.05); else if (/shimmer/.test(n)) { held.push(h); later(at + plan.len - (performance.now() - T0), () => { try { h.stop(0.45); } catch (e) { /* もう終わった音 */ } }); } }).catch(() => {}); }));
  // 最後の敵の時は、流れている曲をすっと消す(次の戦いが続く時は、曲を続ける)
  if (plan.final) later(at - 200, () => { if (BEAT_QUEST_CARRY.audio) beatQuestCarryFade(Math.min(900, plan.len)); else if (typeof Audio_ === 'object' && Audio_ && Audio_.fadeOutBGM) void Audio_.fadeOutBGM(Math.min(900, plan.len)); });
  return () => { dead = true; if (id) cancelAnimationFrame(id); timers.forEach(clearTimeout); held.forEach((h) => { try { h.stop(0.2); } catch (e) { /* もう終わった音 */ } }); free(); };
};
// 場面の後に戦いの画面へ戻った時、消えた敵を出したままにしない
const beatQuestFoeGone = (b) => !!(b && b.over === 'win' && b.foe && b.foe.hp <= 0 && !(b.run && b.run.nextPhase));
const BEAT_QUEST_VANISH_CSS = `
@container (orientation:landscape){.mhqs.bqp.bqx.bqbout.bqv-out .ko-stamp{font-size:min(15cqw,23cqh)}}
.bqv-camp[data-bq-foe-gone] .bqp-foe-art{visibility:hidden}
.mhqs.bqp.ko:not(.bqbout) .foe img.art.hit{animation:mhqsKnock .6s 1.35s ease-out,bqVanishStill .8s 1.95s ease-in forwards}
@keyframes bqVanishStill{0%{filter:brightness(1);opacity:1}45%{filter:brightness(2.4) saturate(.4);opacity:1}100%{filter:brightness(3) saturate(0);opacity:0}}
`;

// 確定した1手の、画面だけの記録。過剰ダメージを足し戻すと撃つ前のライフにならないので、計算前の値を受け取る。保存には足さない。
let beatQuestFoeHitView = null;
const beatQuestFoeRemember = (before, after) => {
  if (!before?.foe || !after?.foe || !after.log || !after.log.length || before.foe.hp <= after.foe.hp) { beatQuestFoeHitView = null; return; }
  beatQuestFoeHitView = { key: beatQuestSceneKey(after), name: after.foe.name, hp: before.foe.hp, after: after.foe.hp, max: after.foe.hpMax };
};
const beatQuestFoeFinishOf = (b, last) => {
  if (!last || !['ex', 'ally'].includes(last.k) || !(last.v > 0) || !b?.foe || b.run?.nextPhase || beatQuestBossOverkill(b)) return null;
  const z = beatQuestFoeHitView;
  // 再開した古い戦闘には、この1手が始まる前の値がない。架空の数字を描かず、確定した戦闘の表示へ。
  if (!z || z.key !== beatQuestSceneKey(b) || z.name !== b.foe.name || z.after !== b.foe.hp || z.max !== b.foe.hpMax || !(z.hp > z.after)) return null;
  return { before: z.hp, after: z.after, max: z.max, ko: beatQuestFoeGone(b) };
};
const BQ_FOE_TAIL_CSS = `
.bq-foe-tail{position:fixed;inset:0;z-index:38000;isolation:isolate;overflow:hidden;container:bqtail / size;touch-action:manipulation;background:#271b25 var(--bq-ch2-battle-bg,url("images/ui/beat-quest-battle/battle-bg.png")) center 62%/cover no-repeat;color:#fff5dc;text-align:center}
.bq-foe-tail:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,#181017a6,transparent 37%,transparent 72%,#130f17a8)}
.bq-foe-tail .bqft-art{position:absolute;left:10%;top:26%;width:80%;height:53%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 6px 4px #27172460)}
.bq-foe-tail .bqft-card{position:absolute;z-index:5;left:50%;top:max(8%,var(--mh-sa-top,0px));translate:-50% 0;width:min(82%,390px);padding:10px 14px;border:1px solid #c79c5d;border-radius:5px;background:linear-gradient(110deg,#302026ed,#281b23f5);box-shadow:0 3px 12px #13081170;font:800 clamp(15px,4.5cqmin,23px)/1.2 system-ui}
.bqft-damage{display:block;color:#ffdf86;font:900 clamp(15px,4cqmin,22px)/1.1 system-ui;margin-bottom:5px}.bqft-title{display:flex;align-items:baseline;justify-content:space-between;gap:6px}.bqft-title b{overflow-wrap:anywhere;text-align:left}.bqft-title output{font-weight:900;color:#ffe49b;white-space:nowrap;font-variant-numeric:tabular-nums}.bqft-title small{font-size:.58em;color:#f6e4cc}.bqft-track{display:block;height:10px;overflow:hidden;background:#180e17;border:1px solid #795b54;border-radius:3px;margin-top:7px}.bqft-track>i{display:block;height:100%;transform-origin:left;background:linear-gradient(#ffe391,#ff8762 40%,#c24242)}
.bq-foe-tail .bqft-stamp{position:absolute;z-index:4;left:50%;top:51%;translate:-50% -50%;font:900 min(15cqmin,75px)/1.2 "Yu Mincho",serif;white-space:nowrap;letter-spacing:.04em;color:#ffe898;-webkit-text-stroke:1px #65301f;paint-order:stroke fill;text-shadow:0 3px #562824,0 0 16px #cb753e;transform:rotate(-6deg)}
.bq-foe-tail .bqft-skip{position:absolute;z-index:6;bottom:max(3%,var(--mh-sa-bottom,0px));right:4%;min-height:40px;padding:4px 14px;border:1px solid #bb9c73;border-radius:4px;color:#fff4dc;background:#241a23da;font:700 14px/1.2 system-ui}
@container bqtail (min-aspect-ratio:1/1){.bq-foe-tail .bqft-art{top:23%;height:67%}.bq-foe-tail .bqft-card{top:max(3%,var(--mh-sa-top,0px));padding:6px 12px}}
.mhqs[data-bq-tail-pending] .ui .foe .hp,.mhqs[data-bq-tail-pending] .ko-stamp{visibility:hidden!important}
`;
const BeatQuestFoeFinish = ({ b, hit, short = false, drop = false, onDone }) => {
  const box = React.useRef(null), art = React.useRef(null), fill = React.useRef(null), num = React.useRef(null), stamp = React.useRef(null), advance = React.useRef(null), ended = React.useRef(false);
  const done = React.useRef(onDone); done.current = onDone;
  React.useLayoutEffect(() => {
    const el = box.current, im = art.current; if (!el || !im) return;
    let gone = false, raf = 0, stop = null, phase = 0, start = performance.now(), fast = short || beatQuestFxLen() !== 'full' || !!b.run?.lap || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const phases = hit.ko ? ['sweep','zero','vanish','hold'] : ['sweep','hold'];
    const times = () => hit.ko ? (fast ? [210,45,220,125] : [800,250,900,500]) : (fast ? [230,90] : [800,180]);
    const hp = n => { num.current.textContent = n.toLocaleString(); fill.current.style.transform = 'scaleX(' + Math.max(0, Math.min(1, n / Math.max(1, hit.max))) + ')'; };
    const geo = beatQuestBoutGeo(b.foe.sp, null, beatQuestFoeImg(b.foe));
    const runVanish = () => {
      const len = times()[phase], plan = { len, n: fast ? 28 : b.foe.kind === 'boss' ? 84 : 52, quick: fast, boss: !fast && b.foe.kind === 'boss', final: !!b.run?.ended };
      const seatAt = () => { const w = im.naturalWidth || 1, h = im.naturalHeight || 1, k = Math.min(im.clientWidth / w, im.clientHeight / h), [l,t,r,d] = geo.box;
        return { x: im.offsetLeft + im.clientWidth / 2 + (l + r - 1) / 2 * w * k, y: im.offsetTop + im.clientHeight - (1-d)*h*k, w:(r-l)*w*k,h:(d-t)*h*k,r:0,face:1 }; };
      if (!fast) beatQuestSeNow(beatQuestSeFile('ko-shatter'), { db:-6 }, {});
      stop = beatQuestVanishPlay({ host:el, b, plan, at:0, hit:0, seatAt, hide:() => { im.style.visibility='hidden'; }, burst:() => { const W=el.clientWidth,H=el.clientHeight;return [W*.34,H*.44,W*.66,H*.58]; }, muted:() => gone });
    };
    const enter = () => { const p = phases[phase]; el.dataset.bqFoeFinish = p; if(p !== 'sweep') hp(hit.after); if(p === 'vanish') runVanish(); if(p === 'hold' && hit.ko){ im.style.visibility='hidden'; stamp.current.hidden=false; } };
    // 専用場面で飛ばした敵は、上から落ちて戻ってから減る(飛んだのに立っている、を作らない)。
    const fall = drop && !fast && im.animate ? im.animate([{transform:'translateY(-190%) rotate(-24deg)',easing:'cubic-bezier(.5,0,.9,.6)'},{transform:'translateY(0) scale(1.1,.86)',offset:.6,easing:'ease-out'},{transform:'translateY(-7%) scale(.98,1.03)',offset:.8,easing:'ease-in'},{transform:'none'}],{duration:430}) : null;
    const next = (at = performance.now()) => { if(gone || ended.current) return; fall?.cancel(); phase++; if(phase>=phases.length){ ended.current=true; done.current(); return; } start=at; enter(); };
    const frame = () => { if(gone || ended.current) return; const p=phases[phase], u=Math.min(1,(performance.now()-start)/times()[phase]);
      if(p==='sweep') hp(Math.round(hit.before+(hit.after-hit.before)*u));
      if(p==='vanish'){ if(u>=BEAT_QUEST_VANISH_POP){stamp.current.hidden=false; im.style.visibility='hidden';} else if(!geo.ok) im.style.opacity=String(1-u); }
      if(u>=1) next(start+times()[phase]); if(!ended.current) raf=requestAnimationFrame(frame);
    };
    advance.current=(skip) => { if(skip){ if (!fast){ const now=performance.now(), fraction=Math.min(1,(now-start)/times()[phase]);fast=true;start=now-fraction*times()[phase]; } return; } if(!fast) next(); };
    hp(hit.before);enter();raf=requestAnimationFrame(frame);
    return () => { gone=true;advance.current=null;cancelAnimationFrame(raf);if(stop)stop(); };
  }, []);
  return <div ref={box} className="bq-foe-tail" data-bq-foe-finish="sweep" data-bq-hp-from={hit.before} data-bq-hp-to={hit.after} style={beatQuestStoryBattleBgStyle(b)} onClick={e=>{e.stopPropagation();advance.current?.(false);}}>
    <ViewCss>{BQ_FOE_TAIL_CSS}</ViewCss><img ref={art} className="bqft-art" src={beatQuestFoeImg(b.foe)} alt="" draggable={false}/>
    <div className="bqft-card"><small className="bqft-damage">ダメージ {b.log[b.log.length-1].v.toLocaleString()}</small><div className="bqft-title"><b>{b.foe.name}</b><output ref={num}>{hit.before.toLocaleString()}</output></div><span className="bqft-track" aria-label="敵のライフ"><i ref={fill}/></span></div>
    <b hidden ref={stamp} className="bqft-stamp">撃破!</b><button type="button" className="bqft-skip" onClick={e=>{e.stopPropagation();advance.current?.(true);}}>飛ばす</button>
  </div>;
};
