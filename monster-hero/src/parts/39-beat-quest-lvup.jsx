// ビートクエスト: レベルアップの専用の場面(社長 r1226-334「レベルアップ演出が弱く感じる なんなら上がったかわかってない」)
//   暗い舞台 → 上がったモンスターが大きく出る → 光の柱が落ちて「LEVEL UP」→ Lv の数字が打ちかわる → ライフ・攻撃・防御 → 総合力 が順に伸びる。約3秒。押すと飛ばせる
//   物語・修行・今週のボス・クエストバトル・ビートラッシュ・共通経験値を分けた時の全部で、この1つを使う。何体・何 Lv 上がっても場面は1回
//   見せるだけ。経験値の計算と保存には触れない。絵は今ある手描きの物(光の柱・地面の炸裂・光の炎)。canvas の filter は使わない
const BEAT_QUEST_LVUP_ART = Object.freeze({ beam: 'images/fx/battle/bq-power-beamY.webp', light: 'images/fx/battle/boost-light.webp' });
// 絵の切り出し [x, y, 幅, 高さ]
const BEAT_QUEST_LVUP_CUT = Object.freeze({ beam: [[40, 0, 176, 760], [272, 0, 184, 760], [520, 0, 176, 760], [768, 0, 176, 760]], land: [[1056, 120, 328, 208], [80, 888, 320, 200], [448, 872, 424, 216]], pillar: [4, 4, 180, 240], burst: [188, 4, 244, 240], ring: [4, 456, 240, 184], shard: [[248, 460, 128, 136], [388, 460, 116, 92], [512, 464, 128, 84], [652, 464, 100, 60]] });
// 時刻(ms)。hit … 光の柱が落ちる・title … 字が出る・num … Lv が打ちかわる・st … 能力の1行目(gap おき)・force … 総合力・end … 閉じ始め
const BEAT_QUEST_LVUP_T = Object.freeze({
  full: { hit: 460, title: 540, letter: 30, num: 1060, st: 1500, gap: 110, force: 1900, roll: 420, end: 3150, out: 260 },
  short: { hit: 180, title: 200, letter: 14, num: 440, st: 600, gap: 60, force: 800, roll: 260, end: 1500, out: 200 },
  still: { hit: 0, title: 0, letter: 0, num: 0, st: 0, gap: 0, force: 0, roll: 0, end: 1700, out: 0 },
});
const BEAT_QUEST_LVUP_SE = Object.freeze({ rise: ['audio/se-bq-rise.mp3', -6], hit: ['audio/se-bq-boss-slam.mp3', -3], song: ['audio/se-su-levelup.mp3', -3], num: ['audio/se-bq-crit-ring.mp3', -8], tick: ['audio/se-bq-bit-note.mp3', -5], force: ['audio/se-su-levelup-s-2.mp3', -5] });
const beatQuestLvupWarm = () => { try { Object.values(BEAT_QUEST_LVUP_ART).forEach((s) => { const i = new Image(); i.src = s; }); if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.preloadSE === 'function') Object.values(BEAT_QUEST_LVUP_SE).forEach(([f]) => Audio_.preloadSE(f)); } catch (_) { /* 先に読めないだけ */ } };
// 上がったモンスターだけの行。pairs … [[前の隊員, 後の隊員], …](exp だけが違う)。能力は装備の画面と同じ数え方・総合力は結果の画面と同じ数え方
const beatQuestLvupRows = (st, pairs) => {
  try {
    const list = pairs.map(([a, m]) => ({ a, m, lv0: beatQuestLevelOf(a.exp, a.aw).lv, lv1: beatQuestLevelOf(m.exp, m.aw).lv })), up = list.filter((x) => x.lv1 > x.lv0); if (!up.length) return [];
    const armed = beatQuestArmsOn(st), equip = beatQuestEquipOf(st, true), force = (k) => { if (!armed) return []; const r = beatQuestForceRows({ ...st, starter: null }, equip, list.map((x) => x[k])); return list.map((x) => (r.find((y) => y.key === beatQuestMemberKey(x.m)) || {}).v); }, f0 = force('a'), f1 = force('m');
    const stat = (x) => { const s = bqgStatsOf(x, beatQuestMemberEquipFx(equip, beatQuestMemberKey(x), x.sp, beatQuestMemberStats(x).lv).fx, armed); return [s.hp, s.atk, s.def]; };
    return up.map((x) => { const i = list.indexOf(x), s0 = stat(x.a), s1 = stat(x.m); return { m: x.m, key: beatQuestMemberKey(x.m), lv0: x.lv0, lv1: x.lv1, st: ['ライフ', '攻撃', '防御'].map((n, k) => [n, s0[k], s1[k]]), force: Number.isFinite(f0[i]) && Number.isFinite(f1[i]) ? [f0[i], f1[i]] : null }; });
  } catch (_) { return []; /* 数えられない時は場面を出さず、結果へ進む */ }
};
const beatQuestLvupGained = (st, members, gained) => (gained > 0 ? beatQuestLvupRows(st, members.map((m) => [{ ...m, exp: Math.max(0, m.exp - gained) }, m])) : []);
// 「LEVEL UP」の字。端末の字に任せると機種で太さが変わるので、形を持つ
const BEAT_QUEST_LVUP_TYPE = Object.freeze({ L: [70, 'M0 0H28V74H68V100H0Z'], E: [68, 'M0 0H66V25H28V38H60V62H28V75H66V100H0Z'], V: [84, 'M0 0H30L42 58 54 0H84L58 100H26Z'], U: [76, 'M0 0H28V60Q28 75 38 75T48 60V0H76V62Q76 100 38 100T0 62Z'], P: [74, 'M0 0H42Q74 0 74 34T42 68H28V100H0ZM28 24V45H39Q47 45 47 34.5T39 24Z'] });
const BeatQuestLvupTitle = () => {
  let x = 0; const G = Array.from('LEVEL UP').map((c, i) => { if (c === ' ') { x += 34; return null; } const [w, d] = BEAT_QUEST_LVUP_TYPE[c], at = x; x += w + 9; return { i, at, d }; }).filter(Boolean), W = x - 9;
  return <svg viewBox={`-16 -16 ${W + 56} 134`} aria-hidden="true"><defs><linearGradient id="bqluGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe0" /><stop offset=".47" stopColor="#ffe04d" /><stop offset=".47" stopColor="#ff9d12" /><stop offset="1" stopColor="#ffcb3a" /></linearGradient></defs>
    <g transform="skewX(-9) translate(18 0)">{G.map((g, k) => <g key={g.i} transform={`translate(${g.at} 0)`}><g className="ch" style={{ '--k': k }}><path d={g.d} fill="#170608" stroke="#170608" strokeWidth="24" strokeLinejoin="round" transform="translate(3 6)" /><path d={g.d} fill="#c43a12" stroke="#c43a12" strokeWidth="13" strokeLinejoin="miter" /><path d={g.d} fill="url(#bqluGold)" stroke="#fff6c9" strokeWidth="2.5" fillRule="evenodd" /></g></g>)}</g></svg>;
};
const BeatQuestLevelUp = ({ rows, bg, onDone, onOut = null }) => {
  const ref = React.useRef(null), backRef = React.useRef(null), frontRef = React.useRef(null), live = React.useRef({ done: false, out: false, t0: 0 }), [on, setOn] = React.useState(false);
  const mode = (() => { try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'still'; } catch (_) { /* 読めない時は動かす */ } const f = beatQuestFxLen(); return f === 'none' ? 'still' : f === 'short' ? 'short' : 'full'; })(), T = BEAT_QUEST_LVUP_T[mode], n = rows.length;
  // 閉じる時は、斜めの光で端から拭う(うすくして重ねると、下の画面と二重に見える)
  const finish = () => { const L = live.current; if (L.out) return; L.out = true; if (onOut) onOut(); const el = ref.current, end = () => { if (!L.done) { L.done = true; onDone(); } }, X = [-2, 124], cut = X.map((x) => ({ clipPath: `polygon(${x}% 0,260% 0,260% 100%,${x - 22}% 100%)` })), bar = X.map((x) => ({ opacity: 1, transform: `translateX(${x - 11}cqw) skewX(${-Math.atan((el.offsetWidth * 0.22) / Math.max(1, el.offsetHeight))}rad)` })); if (el && el.animate && T.out) { const o = { duration: T.out, fill: 'forwards', easing: 'cubic-bezier(.45,0,.8,.7)' }, a = el.animate(cut, o); el.querySelector('.edge').animate(bar, o); a.onfinish = end; setTimeout(end, T.out + 120); } else end(); };
  // モンスターの絵(染めた物は焼けるまで空)と光の絵がそろい、画面の切り替えの幕が開き始めたら始める。遅い時は1.7秒で始める
  const art = React.useRef({});
  React.useEffect(() => {
    let dead = false, t = 0; beatQuestLvupWarm(); Object.entries(BEAT_QUEST_LVUP_ART).forEach(([k, s]) => { const i = new Image(); i.onload = () => { art.current[k] = i; }; i.src = s; }); const from = performance.now();
    const look = () => { if (dead) return; const I = ref.current ? [...ref.current.querySelectorAll('.art img,.art canvas')] : [], ok = I.length && I.every((x) => x.tagName === 'CANVAS' || (x.complete && x.naturalWidth > 1 && x.getAttribute('src') !== BEAT_QUEST_BLANK_IMG)) && Object.keys(BEAT_QUEST_LVUP_ART).every((k) => art.current[k]); const dk = document.querySelector('[data-beat-quest-cut] .dk'), open = !dk || (dk.getAnimations && dk.getAnimations().length > 0); if ((ok && open) || performance.now() - from > 1700) setOn(true); else t = setTimeout(look, 40); }; look();
    return () => { dead = true; clearTimeout(t); };
  }, []);
  React.useLayoutEffect(() => {
    if (!on) return undefined; const el = ref.current, L = live.current, timers = [], at = (ms, f) => timers.push(setTimeout(f, ms)), q = (s, r = el) => [...r.querySelectorAll(s)], anims = [], go = (x, f, o) => { if (x && x.animate) anims.push(x.animate(f, { fill: 'both', ...o })); }; L.t0 = performance.now(); let raf = 0;
    // 場所は、動かす前に測る
    const R0 = beatQuestCoachRectOf(el), boxOf = (x) => { const r = beatQuestCoachRectOf(x); return { x: r.left - R0.left + r.width / 2, y: r.top - R0.top, w: r.width, h: r.height }; }, seats = q('.art').map((x) => { const r = boxOf(x); return { ...r, y: r.y + r.h * 0.97 }; }), nums = q('.new').map((x) => { const r = boxOf(x); return { ...r, y: r.y + r.h / 2 }; });
    const put9 = (x, v) => { x.textContent = v; if (x.dataset.v) x.dataset.v = v; }; // data-v は、数字に重ねる金の階調の分
    const roll = (x, a, b, ms) => { const N = mode === 'still' || a === b ? 1 : 8; for (let k = 1; k <= N; k++) at(ms + (T.roll * k) / N, () => put9(x, Math.round(a + (b - a) * (1 - (1 - k / N) ** 2)).toLocaleString())); };
    q('.u').forEach((u, i) => {
      const r = rows[i], d = mode === 'still' ? 0 : i * 60, pic = u.querySelector('.art'), nu = u.querySelector('.new'), old = u.querySelector('.old'), f = u.querySelector('.fo');
      if (mode !== 'still') {
        go(pic, [{ transform: 'scale(.5)', opacity: 0 }, { opacity: 1, offset: 0.12 }, { transform: 'scale(1.02,.98)', offset: 0.72 }, { transform: 'none', opacity: 1 }], { duration: T.hit * 0.66, delay: d, easing: 'cubic-bezier(.3,.7,.3,1)' }); // 暗がりの中に、大きく迫ってくる(大きい方から縮めると、頭が画面の端で切れる)
        go(pic, [{ filter: 'brightness(.3)' }, { filter: 'brightness(.3)', offset: 0.499 }, { filter: 'brightness(1.9)', offset: 0.5 }, { filter: 'brightness(1)' }], { duration: 760, delay: T.hit - 380 }); // 柱が立った時に、体も光る
        go(pic, [{ transform: 'none' }, { transform: 'scale(1.06,.92)', offset: 0.28 }, { transform: 'scale(.96,1.07)', offset: 0.6 }, { transform: 'none' }], { duration: 380, delay: T.num + d - 90, fill: 'none', easing: 'ease-out' }); // 数字が替わる時に、足をつけたまま力む
      }
      // Lv: 前の数字が大きく出ている → 左へはじかれて小さくなり、新しい数字が打ちこまれる。何 Lv も上がった時は、間の数字も通る
      const lvBox = u.querySelector('.lv'), gone = (old.offsetWidth + (parseFloat(getComputedStyle(lvBox).columnGap) || 0)) * (getComputedStyle(u.querySelector('.nm')).position === 'absolute' ? 0 : getComputedStyle(lvBox).justifyContent === 'center' ? 0.5 : 1); if (mode !== 'still') go(u.querySelector('.big'), [{ transform: `translateX(${-gone}px)` }, { transform: 'none' }], { duration: 90, delay: T.num + d - 90, easing: 'ease-out' });
      const step = r.lv1 - r.lv0; put9(nu, String(r.lv0));
      at(T.num + d, () => { const N = Math.min(step, 5); for (let k = 1; k <= N; k++) at(((k - 1) * 260) / N, () => { put9(nu, String(k === N ? r.lv1 : r.lv0 + Math.round((step * k) / N))); u.classList.add('hit'); if (mode !== 'still' && nu.animate) anims.push(nu.animate([{ transform: 'scale(2) rotate(-5deg)' }, { transform: 'scale(.86)', offset: 0.6 }, { transform: 'none' }], { duration: k === N ? 260 : 90, easing: 'cubic-bezier(.2,.8,.3,1)' })); }); });
      go(old, mode === 'still' ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateX(35%) scale(1.35)' }, { opacity: 1, offset: 0.1 }, { opacity: 1, transform: 'none' }], { duration: mode === 'still' ? 1 : 140, delay: T.num + d, easing: 'ease-out' });
      go(u.querySelector('ul'), [{ opacity: 0 }, { opacity: 1 }], { duration: mode === 'still' ? 1 : 80, delay: T.st + d / 2 }); q('li', u).forEach((x, k) => { const ms = T.st + k * T.gap + d / 2, [, a, b] = r.st[k]; go(x, mode === 'still' ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateY(40%)' }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: 'none' }], { duration: mode === 'still' ? 1 : 150, delay: ms, easing: 'ease-out' }); roll(x.querySelector('b'), a, b, ms); });
      if (f) { go(f, mode === 'still' ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(1,1.35)' }, { opacity: 1, offset: 0.2 }, { opacity: 1, transform: 'none' }], { duration: mode === 'still' ? 1 : 200, delay: T.force, easing: 'ease-out' }); roll(f.querySelector('b'), r.force[0], r.force[1], T.force); }
    });
    if (mode !== 'still') {
      q('.ch').forEach((x, k) => go(x, [{ opacity: 0, transform: 'translate(0,-50px) scale(2)' }, { opacity: 1, offset: 0.12 }, { opacity: 1, transform: 'translate(0,4px) scale(.94)', offset: 0.62 }, { opacity: 1, transform: 'none' }], { duration: 210, delay: T.title + k * T.letter, easing: 'cubic-bezier(.3,.6,.3,1)' }));
      const box = el.querySelector('.stage'); go(box, [{ transform: 'none' }, { transform: 'translate(0,13px)', offset: 0.12 }, { transform: 'translate(-5px,-8px)', offset: 0.3 }, { transform: 'translate(4px,5px)', offset: 0.5 }, { transform: 'translate(-2px,-2px)', offset: 0.75 }, { transform: 'none' }], { duration: 380, delay: T.hit, fill: 'none' }); go(el.querySelector('.dk'), [{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay: T.hit }); go(el.querySelector('.wh'), [{ opacity: 0 }, { opacity: 0.42, offset: 0.1 }, { opacity: 0 }], { duration: 150, delay: T.hit });
    }
    // 音
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') { const S = BEAT_QUEST_LVUP_SE, se = (ms, k, rate = 1) => at(ms, () => { if (!L.out) Audio_.fgPlaySeFile(S[k][0], { db: S[k][1], now: true, ...(rate !== 1 ? { rate } : {}) }); }); if (mode === 'still') se(0, 'song'); else { se(0, 'rise'); se(T.hit, 'hit'); se(T.hit + 30, 'song'); se(T.num, 'num'); [1, 1.12, 1.26].forEach((v, k) => se(T.st + k * T.gap, 'tick', v)); if (rows.some((r) => r.force)) se(T.force, 'force'); } }
    // 光: 後ろ = 集中線・光の柱・足もとの光の炎 / 前 = 地面の炸裂・飛び散る結晶
    const B = backRef.current, F = frontRef.current; let run = null;
    if (mode !== 'still' && B && F) {
      const P = 16, W = el.offsetWidth, H = el.offsetHeight, k9 = Math.min(1.5, window.devicePixelRatio || 1), C = BEAT_QUEST_LVUP_CUT, cl = (v) => Math.max(0, Math.min(1, v)), rnd = (i) => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); }; for (const c of [B, F]) { c.width = Math.round((W + P * 2) * k9); c.height = Math.round((H + P * 2) * k9); }
      const cx = seats.reduce((s, p) => s + p.x, 0) / n, cy = seats.reduce((s, p) => s + p.y - p.h * 0.5, 0) / n, far = Math.hypot(W, H);
      const put = (g, im, [sx, sy, sw, sh], x, y, w, h, a, flip) => { if (!im || a <= 0.01 || w <= 0 || h <= 0) return; g.globalAlpha = Math.min(1, a); g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, sx, sy, sw, sh, -w / 2, -h, w, h); g.restore(); g.globalAlpha = 1; };
      // 集中線: 外から中へ、短く強く。残さない(字の後ろがうるさくなる)
      const burst = (g, x, y, a0, beat, near) => { if (a0 < 0.03) return; for (let i = 0; i < 64; i++) { const s = rnd(i + beat * 61), an = ((i + s) / 64) * Math.PI * 2, r1 = far * (near + 0.2 * rnd(i * 3 + beat)), w = 0.008 + 0.022 * rnd(i * 7 + 1), X = (v, r) => [x + Math.cos(v) * r, y + Math.sin(v) * r], [ax, ay] = X(an, r1), [bx, by] = X(an - w, far * 1.2), [dx, dy] = X(an + w, far * 1.2); g.fillStyle = i % 3 ? `rgba(255,178,58,${a0})` : `rgba(255,246,206,${a0})`; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(dx, dy); g.fill(); } };
      run = () => {
        raf = 0; const t = performance.now() - L.t0, q0 = t - T.hit, q1 = t - T.num, b = B.getContext('2d'), f = F.getContext('2d'), I = art.current; for (const g of [b, f]) { g.setTransform(k9, 0, 0, k9, P * k9, P * k9); g.clearRect(-P, -P, W + P * 2, H + P * 2); }
        // 光の柱: 体より太く立ち、上へ流れてから細くなって消える。絵を引き伸ばさず、中ほどを切り出して流す。縦に並ぶ時は1本。足もとの下は、ぼかして消す
        if (q0 >= 0 && q0 < 620) {
          const e = cl(q0 / 60), z9 = 1 - cl((q0 - 350) / 260), one = n > 1 && Math.abs(seats[0].x - seats[1].x) < 9; b.globalCompositeOperation = 'lighter';
          (one ? [seats[n - 1]] : seats).forEach((p, i) => { const fr = (Math.floor(q0 / 50) + i) % 4, c = C.beam[fr], wide = Math.min(p.h * 1.25, p.w * 1.02) * (0.2 + 0.8 * z9) * (0.6 + 0.4 * e), top = p.y + p.h * 0.1, tall = top + P, sh = Math.min(560, (c[2] * tall) / wide), sy = 90 + (560 - sh) * (1 - ((q0 / 420) % 1)); put(b, I.beam, [c[0], sy, c[2], sh], p.x, top, wide, tall, e * Math.min(1, z9 * 1.6), i % 2); });
          b.globalCompositeOperation = 'destination-out'; const low = seats[n - 1], g = b.createLinearGradient(0, low.y - low.h * 0.08, 0, low.y + low.h * 0.08); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); b.fillStyle = g; b.fillRect(-P, low.y - low.h * 0.08, W + P * 2, H); b.globalCompositeOperation = 'source-over';
        }
        // 足もとの影
        for (const p of seats) { b.save(); b.translate(p.x, p.y - p.h * 0.015); b.scale(1, 0.2); const g = b.createRadialGradient(0, 0, 0, 0, 0, p.h * 0.36), a = cl((t - T.hit * 0.3) / 120); g.addColorStop(0, `rgba(6,2,4,${0.8 * a})`); g.addColorStop(0.55, `rgba(6,2,4,${0.55 * a})`); g.addColorStop(1, 'rgba(6,2,4,0)'); b.fillStyle = g; b.fillRect(-p.h, -p.h, p.h * 2, p.h * 2); b.restore(); }
        if (q0 >= 0) {
          burst(b, cx, cy, 0.85 * Math.exp(-q0 / 190), Math.floor(q0 / 60) % 5, 0.26);
          b.globalCompositeOperation = f.globalCompositeOperation = 'lighter';
          seats.forEach((p, i) => {
            // 足もとから立ちのぼる光の炎(描いた絵)。上の端で切れない高さまで。2枚をゆっくり入れ替えて、ゆらす
            const u = cl((q0 - 140) / 180), z = Math.min(p.h * 1.12, p.y + p.h * 0.05 - 5), m = 0.5 + 0.5 * Math.sin(t / 170 + i * 1.7); if (u > 0) for (const [v, k] of [[m, 0], [1 - m, 1]]) put(b, I.light, C.pillar, p.x, p.y + p.h * 0.05, Math.min(z * 0.98, p.w * 1.1) * (0.7 + 0.3 * u), z * u * (0.96 + 0.04 * v), 0.9 * u * v, k);
            // 地面の炸裂と、上へ飛ぶ結晶(体の前。顔を隠さないよう、足もとから外へ)
            const v = cl(q0 / 330); if (v < 1) { const g3 = C.land[Math.min(2, Math.floor(v * 3))], w3 = Math.min(p.h, p.w * 1.1) * (0.75 + 0.5 * v); put(f, I.beam, g3, p.x, p.y + p.h * 0.10, w3, (w3 * g3[3]) / g3[2], 1 - v ** 3, i % 2); }
            for (let j = 0; j < 10; j++) { const s = cl((q0 - 20 - rnd(j + i * 20) * 60) / (420 + 200 * rnd(j + 40))), side = j % 2 ? 1 : -1; if (s <= 0 || s >= 1) continue; const c4 = C.shard[j % 4], X = p.x + side * p.h * (0.2 + (0.3 + 0.45 * rnd(j + i * 9 + 70)) * s), Y = p.y - p.h * ((0.6 + 0.9 * rnd(j + 90 + i)) * s - 0.8 * s * s), z4 = p.h * (0.09 + 0.08 * rnd(j + 12)) * (1 - s ** 3); put(b, I.light, c4, X, Y, z4, (z4 * c4[3]) / c4[2], 1, side > 0); }
          });
          // Lv が替わった時: 数字の後ろで、描いた炸裂が1回開く
          nums.forEach((p, i) => { const s = cl((q1 - i * 60) / 300); if (s <= 0 || s >= 1) return; const w = p.h * (1.7 + 1.5 * (1 - (1 - s) ** 3)); put(b, I.light, C.burst, p.x, p.y + w * 0.49, w, w * 0.98, 1 - s * s, i % 2); });
          b.globalCompositeOperation = f.globalCompositeOperation = 'source-over';
        }
        if (!L.done) raf = requestAnimationFrame(run);
      }; raf = requestAnimationFrame(run);
    }
    at(T.end + (mode === 'full' && rows.some((r) => r.lv1 - r.lv0 > 1) ? 200 : 0), finish);
    return () => { timers.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf); anims.forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わった動き */ } }); for (const c of [B, F]) if (c) c.width = c.height = 1; };
  }, [on]);
  const tap = (e) => { e.stopPropagation(); if (on && performance.now() - live.current.t0 > 250) finish(); }; // 演奏の続きで触れた指では飛ばさない
  const em = Math.max(...rows.map((r) => 1.73 + 0.25 * String(r.lv0).length + 0.6 * String(r.lv1).length)); // Lv の行の幅(数字の大きさの何倍か)。けたが増えても枠に収める
  const host = beatQuestCutHost(), say = rows.map((r) => `${r.m.name || beatQuestMonName(r.m.sp)} Lv.${r.lv0} から Lv.${r.lv1}`).join('、');
  const view = <div ref={ref} className={`bqlu n${n}${on ? ' on' : ''}`} data-beat-quest-lvup={n} role="status" aria-label={`レベルアップ。${say}`} onClick={tap} onPointerDown={(e) => e.stopPropagation()}><style>{BEAT_QUEST_LVUP_CSS}</style>
    <div className="stage" style={{ ...(bg || {}), '--em': em }}><i className="bg" /><i className="dk" /><canvas ref={backRef} aria-hidden="true" />
      <div className="ttl"><BeatQuestLvupTitle /></div>
      <div className="list">{rows.map((r) => <div key={r.key} className="u"><div className="art"><BeatQuestSceneArt m={r.m} size={BEAT_QUEST_POLISH_ART} className="mon" /></div>
        <div className="tx"><div className="lvs"><p className="nm">{r.m.name || beatQuestMonName(r.m.sp)}</p>
          <p className="lv"><span className="old">Lv.<b>{r.lv0}</b><i /></span><span className="big"><small>Lv.</small><b className="new" data-v={r.lv0}>{r.lv0}</b></span></p></div>
          <ul>{r.st.map(([k, a, b]) => <li key={k}><span>{k}{b > a ? <em>+{(b - a).toLocaleString()}</em> : null}</span><b>{a.toLocaleString()}</b></li>)}</ul>
          {r.force ? <p className="fo"><span>総合力</span><s>{r.force[0].toLocaleString()}</s><i /><b data-v={r.force[0].toLocaleString()}>{r.force[0].toLocaleString()}</b><em>{beatQuestForceGap(r.force[1] - r.force[0])}</em></p> : null}</div></div>)}</div>
      <canvas ref={frontRef} aria-hidden="true" /></div><i className="wh" /><i className="edge" /></div>;
  return host && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(view, host) : view;
};
// 結果の画面の経験値のバー。0 前の位置 → 1 伸びる(上がる時は満ちるまで)→ 2 満ちた時に Lv の数字が替わり、バーは空から → 3 今の位置
const useBeatQuestLvBar = (up, delay) => {
  const [go, setGo] = React.useState(0);
  React.useEffect(() => { const L = [[delay, 1], ...(up ? [[delay + 820, 2], [delay + 870, 3]] : [])].map(([ms, v]) => setTimeout(() => setGo(v), ms)); return () => L.forEach(clearTimeout); }, [delay, up]);
  return go;
};
// 結果の画面の前に1回だけ出す。id … その戦いの印(同じ結果を開き直しても、もう出さない)
const BEAT_QUEST_LVUP_SEEN = { id: '' };
const BeatQuestLevelGate = ({ id, rowsOf, bg, children }) => {
  const [rows] = React.useState(() => (BEAT_QUEST_LVUP_SEEN.id === id ? [] : rowsOf())), [step, setStep] = React.useState(rows.length ? 'on' : 'off');
  React.useEffect(() => { BEAT_QUEST_LVUP_SEEN.id = id; }, [id]);
  return <>{step === 'on' ? <div data-mh-screen data-beat-quest className="mhbq" style={{ background: '#0a0710' }} /> : children()}{step === 'off' ? null : <BeatQuestLevelUp rows={rows} bg={bg} onOut={() => setStep('out')} onDone={() => setStep('off')} />}</>;
};
const BEAT_QUEST_LVUP_CSS = `
${BEAT_QUEST_NUM_FACE}
.bqlu{position:absolute;inset:0;z-index:40970;overflow:hidden;background:#0a0710;animation:bqluIn .1s linear;container:bqlu / size;touch-action:manipulation;color:#fff;font-variant-numeric:tabular-nums;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
@keyframes bqluIn{from{opacity:0}}
.bqlu p,.bqlu ul{margin:0;padding:0;list-style:none}
.bqlu .stage{position:absolute;inset:0}.bqlu:not(.on) .stage{visibility:hidden}
.bqlu .bg{position:absolute;inset:-4%;background:linear-gradient(#0a0710b0,#0a071080 45%,#0a0710e6),var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 70%/cover}
.bqlu .dk{position:absolute;inset:-4%;background:#0a0710c4}
.bqlu .stage>canvas{position:absolute;inset:-16px;width:calc(100% + 32px);height:calc(100% + 32px);pointer-events:none}
.bqlu :is(.wh,.edge){position:absolute;inset:0;pointer-events:none;background:#ffe9a8;opacity:0}.bqlu .edge{right:auto;width:9cqw;background:linear-gradient(90deg,#fffbe6,#ffc64a 22%,#ff8a1cb0 48%,#ff8a1c00)}
.bqlu .ttl{position:absolute;z-index:3}.bqlu .ttl svg{display:block;width:100%;height:auto;overflow:visible}.bqlu .ch{transform-box:fill-box;transform-origin:50% 60%}
.bqlu .list{position:absolute;display:grid}
.bqlu .u{position:relative;min-width:0;min-height:0}
.bqlu .art{position:relative;transform-origin:50% 100%}.bqlu .art :is(img,canvas){position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqlu .tx{position:relative;z-index:2;min-width:0}
.bqlu .nm{font:900 var(--nm)/1.25 var(--bq-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-text-stroke:3px #1a0a08;paint-order:stroke;padding:0 3px}
/* Lv: 新しい数字がこの場面で1番大きい。前の数字は左に小さく残り、くらべられる */
.bqlu .lv{display:flex;align-items:flex-end;gap:calc(var(--lv)*.12);font:900 var(--lv)/.76 BqImpactDigits,'Arial Black','Hiragino Sans',sans-serif;white-space:nowrap;color:#ffe14a;-webkit-text-stroke:calc(var(--lv)*.1) #2a0c06;paint-order:stroke}
.bqlu .lv :is(small,.old){-webkit-text-stroke-width:calc(var(--lv)*.055)}.bqlu .lv small{font:900 .4em/1 var(--bq-serif);margin-right:.06em}.bqlu .lv .big{display:inline-flex;align-items:baseline}
.bqlu .lv .new{display:inline-block;transform-origin:50% 60%;font-weight:900}
.bqlu .lv .old{display:inline-flex;align-items:center;opacity:0;font:900 calc(var(--lv)*.3)/1 var(--bq-serif);color:#f3e3c4}.bqlu .lv .old b{font:900 1.35em/1 BqImpactDigits,'Arial Black',sans-serif}
.bqlu .lv .old i{width:1.05em;height:1.05em;margin-left:.45em;background:#ff9d12;clip-path:polygon(0 30%,48% 30%,48% 0,100% 50%,48% 100%,48% 70%,0 70%)}
/* 数字の金の階調(縁の無い同じ数字を上に重ねる) */
.bqlu b[data-v]{position:relative}.bqlu b[data-v]::after{content:attr(data-v);position:absolute;inset:0;-webkit-text-stroke:0;color:transparent;background:linear-gradient(#fffbe0 8%,#ffe04d 48%,#ff9d12 50%,#ffcb3a 92%);-webkit-background-clip:text;background-clip:text}
/* 能力の3つと総合力は、1枚の板にまとめる */
.bqlu ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));opacity:0;background:linear-gradient(#1c0f12f2,#120a10f2);border-top:2px solid #c98a2c}
.bqlu li{opacity:0;padding:.3em .55em .25em;min-width:0;white-space:nowrap;line-height:1.1}.bqlu li+li{border-left:1px solid #5b3f22}
.bqlu li span{display:flex;justify-content:space-between;gap:.2em;font-size:var(--st);font-weight:800;color:#f0ddba}.bqlu li b{display:block;margin-top:.1em;font-size:calc(var(--st)*1.75);font-weight:900;line-height:1.05}
.bqlu li em{font-size:1.15em}.bqlu :is(li,.fo) em{font-style:normal;font-weight:900;color:#8dff9a}
.bqlu .fo{display:flex;align-items:center;gap:.5em;padding:.12em .55em .16em;opacity:0;font-size:var(--st);font-weight:800;line-height:1.1;white-space:nowrap;color:#ffe9b8;background:linear-gradient(90deg,#6b1f10f5,#3a120ef5);border-bottom:2px solid #ffc53a;transform-origin:50% 60%}
.bqlu .fo s{margin-left:auto;font-size:1.3em;text-decoration:none}.bqlu .fo i{width:1em;height:1em;margin:0 -.1em;background:#ff9d12;clip-path:polygon(0 30%,48% 30%,48% 0,100% 50%,48% 100%,48% 70%,0 70%)}
.bqlu .fo b{font:900 calc(var(--st)*2.5)/1 BqImpactDigits,'Arial Black',sans-serif;color:#ffe14a;-webkit-text-stroke:.1em #2a0c06;paint-order:stroke}.bqlu .fo em{font-size:1.45em}
/* 縦: 1体は大きく上・数字は下。2〜3体は横に長い行を縦に並べる */
.bqlu .ttl{left:7cqw;right:7cqw;top:calc(4cqh + var(--mh-sa-top,0px))}
.bqlu .list{left:0;right:0;top:calc(4cqh + 21cqw + var(--mh-sa-top,0px));bottom:calc(3cqh + var(--mh-sa-bottom,0px));gap:1.5cqh}
.bqlu.n1 .stage{--nm:20px;--lv:min(90cqw / var(--em),17cqh);--st:clamp(13px,2cqh,17px)}
.bqlu.n1 .u{display:grid;grid-template-rows:minmax(0,1fr) auto}.bqlu.n1 .art{margin:0 6cqw}.bqlu.n1 .tx{padding:1cqh 5cqw 0}.bqlu.n1 .nm{text-align:center}.bqlu.n1 .lv{justify-content:center}.bqlu.n1 ul{margin-top:1.6cqh}
.bqlu:is(.n2,.n3) .stage{--nm:14px;--lv:min(51cqw / var(--em),10cqh);--st:clamp(10px,2.9cqw,13px)}.bqlu:is(.n2,.n3) li{padding-inline:.35em}.bqlu:is(.n2,.n3) li em{letter-spacing:-.04em;font-size:1.05em}
.bqlu:is(.n2,.n3) .u{display:grid;grid-template-columns:44cqw minmax(0,1fr);align-items:center;padding-right:3cqw}.bqlu:is(.n2,.n3) .art{height:100%;margin-right:3cqw}.bqlu:is(.n2,.n3) ul{margin-top:6px}
.bqlu.n2 .list{grid-template-rows:repeat(2,minmax(0,1fr))}.bqlu.n3 .list{grid-template-rows:repeat(3,minmax(0,1fr))}
/* 横: 1体は左に大きく・右に字。2〜3体は横に並べる */
@container bqlu (min-aspect-ratio:1/1){
.bqlu .list{left:calc(2cqw + var(--mh-sa-left,0px));right:calc(2cqw + var(--mh-sa-right,0px))}
.bqlu.n1 .stage{--nm:min(5.6cqh,22px);--lv:min(43cqw / var(--em),36cqh);--st:min(4.2cqh,17px)}
.bqlu.n1 .ttl{left:50cqw;right:7cqw;top:5cqh}.bqlu.n1 .list{top:4cqh;bottom:5cqh}.bqlu.n1 .u{grid-template:minmax(0,1fr) / 46cqw minmax(0,1fr)}.bqlu.n1 .art{margin:0}.bqlu.n1 .tx{align-self:end;padding:0 3cqw 0 1cqw}.bqlu.n1 .nm{text-align:left}.bqlu.n1 .lv{justify-content:flex-start}.bqlu.n1 ul{margin-top:2.5cqh}
.bqlu:is(.n2,.n3) .stage{--nm:min(4.2cqh,16px);--lv:min(30cqw / var(--em),20cqh);--st:min(3.4cqh,13px)}
.bqlu:is(.n2,.n3) .ttl{left:35.5cqw;right:35.5cqw;top:2cqh}.bqlu:is(.n2,.n3) .list{top:16cqh;bottom:2.5cqh;gap:1.4cqw}.bqlu.n2 .list{left:14cqw;right:14cqw}
.bqlu.n2 .list{grid-template:minmax(0,1fr) / repeat(2,minmax(0,1fr))}.bqlu.n3 .list{grid-template:minmax(0,1fr) / repeat(3,minmax(0,1fr))}
.bqlu:is(.n2,.n3) .u{grid-template:minmax(0,1fr) auto / minmax(0,1fr);align-items:stretch;padding:0}.bqlu:is(.n2,.n3) .tx{padding:0;justify-self:center;width:100%}.bqlu:is(.n2,.n3) .lvs{position:relative;width:max-content;margin:0 auto}.bqlu:is(.n2,.n3) .nm{position:absolute;left:0;top:-.1em;font-size:var(--nm)}.bqlu:is(.n2,.n3) .art{margin-right:0}.bqlu:is(.n2,.n3) ul{margin-top:1.6cqh}
}
`;
