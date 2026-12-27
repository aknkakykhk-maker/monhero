// ビートクエスト: レベルアップの専用の場面(社長 r1226-334「レベルアップ演出が弱く感じる なんなら上がったかわかってない」)
//   暗い舞台 → 上がったモンスターが大きく出る → 光の柱が落ちて「LEVEL UP」→ Lv の数字が打ちかわる → ライフ・攻撃・防御 → 総合力 が順に伸びる。約3秒。押すと飛ばせる
//   物語・修行・今週のボス・クエストバトル・ビートラッシュ・共通経験値を分けた時の全部で、この1つを使う。何体・何 Lv 上がっても場面は1回
//   見せるだけ。経験値の計算と保存には触れない。絵は今ある手描きの物(光の柱・地面の炸裂・光の炎)。canvas の filter は使わない
const BEAT_QUEST_LVUP_ART = Object.freeze({ beam: 'images/fx/battle/bq-power-beamY.webp', light: 'images/fx/battle/boost-light.webp' });
// 絵の切り出し [x, y, 幅, 高さ]
const BEAT_QUEST_LVUP_CUT = Object.freeze({ beam: [[40, 0, 176, 760], [272, 0, 184, 760], [520, 0, 176, 760], [768, 0, 176, 760]], land: [[1056, 120, 328, 208], [80, 888, 320, 200], [448, 872, 424, 216]], pillar: [4, 4, 180, 240], burst: [188, 4, 244, 240], ring: [4, 456, 240, 184], shard: [[248, 460, 128, 136], [388, 460, 116, 92], [512, 464, 128, 84], [652, 464, 100, 60]] });
// 時刻(ms)。hit … 光の柱が落ちる・title … 字が出る・num … Lv が打ちかわる・st … 能力の1行目(gap おき)・force … 総合力・end … 閉じ始め
const BEAT_QUEST_LVUP_T = Object.freeze({
  full: { hit: 430, title: 470, letter: 34, num: 1000, st: 1360, gap: 130, force: 1790, roll: 460, end: 3050, out: 220 },
  short: { hit: 180, title: 200, letter: 14, num: 440, st: 600, gap: 60, force: 800, roll: 260, end: 1500, out: 160 },
  still: { hit: 0, title: 0, letter: 0, num: 0, st: 0, gap: 0, force: 0, roll: 0, end: 1700, out: 160 },
});
const BEAT_QUEST_LVUP_SE = Object.freeze({ rise: ['audio/se-bq-rise.mp3', -6], hit: ['audio/se-bq-boss-slam.mp3', -3], song: ['audio/se-su-levelup.mp3', -3], num: ['audio/se-bq-crit-ring.mp3', -8], tick: ['audio/se-bq-bit-note.mp3', -5], force: ['audio/se-su-levelup-s-2.mp3', -5] });
const beatQuestLvupWarm = () => { try { Object.values(BEAT_QUEST_LVUP_ART).forEach((s) => { const i = new Image(); i.src = s; }); if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.preloadSE === 'function') Object.values(BEAT_QUEST_LVUP_SE).forEach(([f]) => Audio_.preloadSE(f)); } catch (_) { /* 先に読めないだけ */ } };
// 上がった子だけの行。pairs … [[前の隊員, 後の隊員], …](exp だけが違う)。能力は装備の画面と同じ数え方・総合力は結果の画面と同じ数え方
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
  const finish = () => { const L = live.current; if (L.out) return; L.out = true; if (onOut) onOut(); const el = ref.current, end = () => { if (!L.done) { L.done = true; onDone(); } }; if (el && el.animate) { const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.out, fill: 'forwards' }); a.onfinish = end; setTimeout(end, T.out + 120); } else end(); };
  // モンスターの絵(染めた子は焼けるまで空)と光の絵がそろってから始める。遅い時は1.4秒で始める
  const art = React.useRef({});
  React.useEffect(() => {
    let dead = false, t = 0; beatQuestLvupWarm(); Object.entries(BEAT_QUEST_LVUP_ART).forEach(([k, s]) => { const i = new Image(); i.onload = () => { art.current[k] = i; }; i.src = s; }); const from = performance.now();
    const look = () => { if (dead) return; const I = ref.current ? [...ref.current.querySelectorAll('.art img,.art canvas')] : [], ok = I.length && I.every((x) => x.tagName === 'CANVAS' || (x.complete && x.naturalWidth > 1 && x.getAttribute('src') !== BEAT_QUEST_BLANK_IMG)) && Object.keys(BEAT_QUEST_LVUP_ART).every((k) => art.current[k]); if (ok || performance.now() - from > 1400) setOn(true); else t = setTimeout(look, 40); }; look();
    return () => { dead = true; clearTimeout(t); };
  }, []);
  React.useLayoutEffect(() => {
    if (!on) return undefined; const el = ref.current, L = live.current, timers = [], at = (ms, f) => timers.push(setTimeout(f, ms)), q = (s, r = el) => [...r.querySelectorAll(s)], anims = [], go = (x, f, o) => { if (x && x.animate) anims.push(x.animate(f, { fill: 'both', ...o })); }; L.t0 = performance.now(); let raf = 0;
    const roll = (x, a, b, ms) => { const N = mode === 'still' || a === b ? 1 : 8; for (let k = 1; k <= N; k++) at(ms + (T.roll * k) / N, () => { x.textContent = Math.round(a + (b - a) * (1 - (1 - k / N) ** 2)).toLocaleString(); }); };
    q('.u').forEach((u, i) => {
      const r = rows[i], d = mode === 'still' ? 0 : i * 60, pic = u.querySelector('.art'), nu = u.querySelector('.new'), old = u.querySelector('.old'), f = u.querySelector('.fo');
      if (mode !== 'still') {
        go(pic, [{ opacity: 0, transform: 'scale(1.5) translateY(-8%)' }, { opacity: 1, transform: 'scale(.95,1.03)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: T.hit * 0.62, delay: d, easing: 'cubic-bezier(.3,.7,.3,1)' }); // 大きく出る
        go(pic, [{ filter: 'brightness(.5)' }, { filter: 'brightness(.5)', offset: 0.499 }, { filter: 'brightness(2.6)', offset: 0.5 }, { filter: 'brightness(1)' }], { duration: 640, delay: T.hit - 320, composite: 'replace' }); // 柱が落ちた時に、体も光る
      }
      // Lv: 前の数字が大きく出ている → 左へはじかれて小さくなり、新しい数字が打ちこまれる。何 Lv も上がった時は、間の数字も通る
      const step = r.lv1 - r.lv0; nu.textContent = String(r.lv0);
      at(T.num + d, () => { const N = Math.min(step, 5); for (let k = 1; k <= N; k++) at(((k - 1) * 260) / N, () => { nu.textContent = String(k === N ? r.lv1 : r.lv0 + Math.round((step * k) / N)); u.classList.add('hit'); if (mode !== 'still' && nu.animate) anims.push(nu.animate([{ transform: 'scale(2.1) rotate(-5deg)', opacity: 0.2 }, { transform: 'scale(.88)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: k === N ? 260 : 90, easing: 'cubic-bezier(.2,.8,.3,1)' })); }); });
      go(old, mode === 'still' ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateX(60%) scale(1.6)' }, { opacity: 1, transform: 'none' }], { duration: mode === 'still' ? 1 : 200, delay: T.num + d, easing: 'ease-out' });
      q('li', u).forEach((x, k) => { const ms = T.st + k * T.gap + d / 2, [, a, b] = r.st[k]; go(x, mode === 'still' ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateX(-22px)' }, { opacity: 1, transform: 'none' }], { duration: mode === 'still' ? 1 : 170, delay: ms, easing: 'ease-out' }); roll(x.querySelector('b'), a, b, ms); });
      if (f) { go(f, mode === 'still' ? [{ opacity: 1 }, { opacity: 1 }] : [{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, transform: 'none' }], { duration: mode === 'still' ? 1 : 200, delay: T.force, easing: 'ease-out' }); roll(f.querySelector('b'), r.force[0], r.force[1], T.force); }
    });
    if (mode !== 'still') {
      q('.ch').forEach((x, k) => go(x, [{ opacity: 0, transform: 'translate(0,-60px) scale(2.2)' }, { opacity: 1, transform: 'translate(0,4px) scale(.94)', offset: 0.62 }, { opacity: 1, transform: 'none' }], { duration: 210, delay: T.title + k * T.letter, easing: 'cubic-bezier(.3,.6,.3,1)' }));
      const box = el.querySelector('.stage'); go(box, [{ transform: 'none' }, { transform: 'translate(0,13px)', offset: 0.12 }, { transform: 'translate(-5px,-8px)', offset: 0.3 }, { transform: 'translate(4px,5px)', offset: 0.5 }, { transform: 'translate(-2px,-2px)', offset: 0.75 }, { transform: 'none' }], { duration: 380, delay: T.hit, fill: 'none' }); go(el.querySelector('.wh'), [{ opacity: 0 }, { opacity: 0.85, offset: 0.12 }, { opacity: 0 }], { duration: 260, delay: T.hit });
    }
    // 音
    if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') { const S = BEAT_QUEST_LVUP_SE, se = (ms, k, rate = 1) => at(ms, () => { if (!L.out) Audio_.fgPlaySeFile(S[k][0], { db: S[k][1], now: true, ...(rate !== 1 ? { rate } : {}) }); }); if (mode === 'still') se(0, 'song'); else { se(0, 'rise'); se(T.hit, 'hit'); se(T.hit + 30, 'song'); se(T.num, 'num'); [1, 1.12, 1.26].forEach((v, k) => se(T.st + k * T.gap, 'tick', v)); if (rows.some((r) => r.force)) se(T.force, 'force'); } }
    // 光: 後ろ = 集中線・光の柱・足もとの光の炎 / 前 = 地面の炸裂・飛び散る結晶
    const B = backRef.current, F = frontRef.current; let run = null;
    if (mode !== 'still' && B && F) {
      const W = el.offsetWidth, H = el.offsetHeight, k9 = Math.min(1.5, window.devicePixelRatio || 1), R0 = beatQuestCoachRectOf(el), C = BEAT_QUEST_LVUP_CUT, cl = (v) => Math.max(0, Math.min(1, v)), rnd = (i) => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); }; for (const c of [B, F]) { c.width = Math.round(W * k9); c.height = Math.round(H * k9); }
      const seats = q('.art').map((x) => { const r = beatQuestCoachRectOf(x), h = r.height; return { x: r.left - R0.left + r.width / 2, y: r.top - R0.top + h * 0.97, h, w: r.width }; }), cx = seats.reduce((s, p) => s + p.x, 0) / n, cy = seats.reduce((s, p) => s + p.y - p.h * 0.5, 0) / n, far = Math.hypot(W, H);
      const put = (g, im, [sx, sy, sw, sh], x, y, w, h, a, flip) => { if (!im || a <= 0.01 || w <= 0 || h <= 0) return; g.globalAlpha = Math.min(1, a); g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, sx, sy, sw, sh, -w / 2, -h, w, h); g.restore(); g.globalAlpha = 1; };
      run = () => {
        raf = 0; const t = performance.now() - L.t0, q0 = t - T.hit, b = B.getContext('2d'), f = F.getContext('2d'), I = art.current; for (const g of [b, f]) { g.setTransform(k9, 0, 0, k9, 0, 0); g.clearRect(0, 0, W, H); }
        if (q0 >= 0) {
          // 集中線: 外からまっすぐ中へ。はじめは強く、残りはうすく
          const beat = Math.floor(t / 70), a0 = 0.16 + 0.5 * Math.exp(-q0 / 260); for (let i = 0; i < 58; i++) { const s = rnd(i + (beat % 5) * 61), an = ((i + s) / 58) * Math.PI * 2, r1 = far * (0.30 + 0.16 * rnd(i * 3 + beat % 5)), w = 0.006 + 0.016 * rnd(i * 7 + 1), X = (v, r) => [cx + Math.cos(v) * r, cy + Math.sin(v) * r]; const [ax, ay] = X(an, r1), [bx, by] = X(an - w, far), [dx, dy] = X(an + w, far); b.fillStyle = i % 3 ? `rgba(255,196,84,${a0})` : `rgba(255,250,222,${a0})`; b.beginPath(); b.moveTo(ax, ay); b.lineTo(bx, by); b.lineTo(dx, dy); b.fill(); }
          b.globalCompositeOperation = f.globalCompositeOperation = 'lighter';
          seats.forEach((p, i) => {
            const e = cl(q0 / 50) * (1 - cl((q0 - 300) / 330)), fr = (Math.floor(q0 / 45) + i) % 4, wide = Math.min(p.h * 0.95, W / n) * (0.55 + 0.45 * e);
            put(b, I.beam, C.beam[fr], p.x, p.y + 6, wide * e, p.y + 30, e, i % 2);
            // 足もとから立ちのぼる光の炎(描いた絵)。体の後ろ
            const u = cl((q0 - 120) / 160), z = p.h * (1.16 + 0.05 * Math.sin(t / 90 + i)); if (u > 0) { put(b, I.light, C.pillar, p.x, p.y + p.h * 0.05, z * 0.92 * (0.7 + 0.3 * u), z * u, 0.8 * u, Math.floor(t / 110) % 2); }
            // 地面の炸裂と、上へ飛ぶ結晶(体の前。顔を隠さないよう、足もとから外へ)
            const v = cl(q0 / 330); if (v < 1) { const g3 = C.land[Math.min(2, Math.floor(v * 3))], w3 = p.h * (0.9 + 0.75 * v); put(f, I.beam, g3, p.x, p.y + p.h * 0.10, w3, (w3 * g3[3]) / g3[2], 1 - v ** 3, i % 2); }
            for (let j = 0; j < 9; j++) { const s = cl((q0 - 20 - rnd(j + i * 20) * 60) / (520 + 260 * rnd(j + 40))), side = j % 2 ? 1 : -1; if (s <= 0 || s >= 1) continue; const c4 = C.shard[j % 4], X = p.x + side * p.h * (0.16 + (0.35 + 0.55 * rnd(j + i * 9 + 70)) * s), Y = p.y - p.h * ((0.5 + 0.9 * rnd(j + 90 + i)) * s - 0.75 * s * s), z4 = p.h * (0.09 + 0.09 * rnd(j + 12)); put(f, I.light, c4, X, Y, z4, (z4 * c4[3]) / c4[2], 1 - s * s, side > 0); }
          });
          b.globalCompositeOperation = f.globalCompositeOperation = 'source-over';
        }
        if (!L.done) raf = requestAnimationFrame(run);
      }; raf = requestAnimationFrame(run);
    }
    at(T.end + (mode === 'full' && rows.some((r) => r.lv1 - r.lv0 > 1) ? 200 : 0), finish);
    return () => { timers.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf); anims.forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わった動き */ } }); for (const c of [B, F]) if (c) c.width = c.height = 1; };
  }, [on]);
  const tap = (e) => { e.stopPropagation(); if (on && performance.now() - live.current.t0 > 250) finish(); }; // 演奏の続きで触れた指では飛ばさない
  const host = beatQuestCutHost(), say = rows.map((r) => `${r.m.name || beatQuestMonName(r.m.sp)} Lv.${r.lv0} から Lv.${r.lv1}`).join('、');
  const view = <div ref={ref} className={`bqlu n${n}${on ? ' on' : ''}`} data-beat-quest-lvup={n} role="status" aria-label={`レベルアップ。${say}`} onClick={tap} onPointerDown={(e) => e.stopPropagation()}><style>{BEAT_QUEST_LVUP_CSS}</style>
    <div className="stage" style={bg || undefined}><i className="bg" /><canvas ref={backRef} aria-hidden="true" />
      <div className="ttl"><BeatQuestLvupTitle /></div>
      <div className="list">{rows.map((r) => <div key={r.key} className="u"><div className="art"><BeatQuestSceneArt m={r.m} size={BEAT_QUEST_POLISH_ART} className="mon" /></div>
        <div className="tx"><p className="nm">{r.m.name || beatQuestMonName(r.m.sp)}</p>
          <p className="lv"><span className="old">Lv.{r.lv0}<i /></span><small>Lv.</small><b className="new">{r.lv0}</b></p>
          <ul>{r.st.map(([k, a, b]) => <li key={k}><span>{k}</span><b>{a.toLocaleString()}</b><em>{b > a ? `+${(b - a).toLocaleString()}` : ''}</em></li>)}</ul>
          {r.force ? <p className="fo"><span>総合力</span><s>{r.force[0].toLocaleString()}</s><i /><b>{r.force[0].toLocaleString()}</b><em>{beatQuestForceGap(r.force[1] - r.force[0])}</em></p> : null}</div></div>)}</div>
      <canvas ref={frontRef} aria-hidden="true" /></div><i className="wh" /></div>;
  return host && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(view, host) : view;
};
// 結果の画面の前に1回だけ出す。id … その戦いの印(同じ結果を開き直しても、もう出さない)
const BEAT_QUEST_LVUP_SEEN = { id: '' };
const BeatQuestLevelGate = ({ id, rowsOf, bg, children }) => {
  const [rows] = React.useState(() => (BEAT_QUEST_LVUP_SEEN.id === id ? [] : rowsOf())), [step, setStep] = React.useState(rows.length ? 'on' : 'off');
  React.useEffect(() => { BEAT_QUEST_LVUP_SEEN.id = id; }, [id]);
  return <>{step === 'on' ? <div data-mh-screen data-beat-quest className="mhbq" style={{ background: '#0a0710' }} /> : children()}{step === 'off' ? null : <BeatQuestLevelUp rows={rows} bg={bg} onOut={() => setStep('out')} onDone={() => setStep('off')} />}</>;
};
const BEAT_QUEST_LVUP_CSS = `
.bqlu{position:absolute;inset:0;z-index:40970;overflow:hidden;background:#0a0710;container:bqlu / size;touch-action:manipulation;color:#fff;font-variant-numeric:tabular-nums;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
.bqlu p,.bqlu ul{margin:0;padding:0;list-style:none}
.bqlu .stage{position:absolute;inset:0}.bqlu:not(.on) .stage{visibility:hidden}
.bqlu .bg{position:absolute;inset:-4%;background:linear-gradient(#0a0710a8,#0a071066 45%,#0a0710d9),var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 70%/cover}
.bqlu canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bqlu .wh{position:absolute;inset:0;background:#fff7d8;opacity:0;pointer-events:none}
.bqlu .ttl{position:absolute;z-index:3}.bqlu .ttl svg{display:block;width:100%;height:auto;overflow:visible}.bqlu .ch{transform-box:fill-box;transform-origin:50% 60%}
.bqlu .list{position:absolute;display:grid}
.bqlu .u{position:relative;min-width:0;min-height:0}
.bqlu .art{position:relative}.bqlu .art :is(img,canvas){position:absolute!important;inset:0;width:100%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqlu .tx{position:relative;z-index:2;min-width:0}
.bqlu .nm{font:900 var(--nm)/1.2 var(--bq-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 2px 0 #1a0a08,0 0 6px #1a0a08}
.bqlu .lv{display:flex;align-items:baseline;gap:.05em;font:900 var(--lv)/.95 BqImpactDigits,'Arial Black','Hiragino Sans',sans-serif;color:#ffe25c;-webkit-text-stroke:calc(var(--lv)*.12) #2a0c06;paint-order:stroke;white-space:nowrap}
.bqlu .lv small{font:900 .42em/1 var(--bq-serif);margin-right:.08em}
.bqlu .lv .new{display:inline-block;transform-origin:50% 70%}
.bqlu .lv .old{display:inline-flex;align-items:baseline;opacity:0;font:900 .42em/1 BqImpactDigits,var(--bq-serif);color:#e6d3b4;margin-right:.35em}
.bqlu .lv .old i,.bqlu .fo i{align-self:center;width:0;height:0;margin-left:.45em;border:solid transparent;border-width:.3em 0 .3em .5em;border-left-color:#ff9d12}
.bqlu li{display:grid;grid-template-columns:3.4em minmax(0,1fr) auto;align-items:baseline;gap:.4em;padding:.12em .7em .16em .8em;opacity:0;font-weight:800;font-size:var(--st);line-height:1.3;background:linear-gradient(90deg,#160b0ce0 78%,#160b0c00);border-left:3px solid #ff9d12;white-space:nowrap}
.bqlu li span{font-size:.8em;color:#f0ddba}.bqlu li b{font-size:1.18em;font-weight:900;text-align:right}.bqlu li em,.bqlu .fo em{font-style:normal;font-weight:900;color:#8dff9a;min-width:2.6em;text-align:right}
.bqlu ul{display:grid;gap:3px}
.bqlu .fo{display:flex;align-items:baseline;gap:.35em;margin-top:5px;padding:.1em .6em .16em;opacity:0;font-weight:900;font-size:var(--st);line-height:1.2;white-space:nowrap;background:#ffd23f;color:#2a0f06;border-bottom:3px solid #c43a12;transform-origin:0 60%}
.bqlu .fo span{font-size:.8em}.bqlu .fo s{text-decoration:none;font-size:.95em}.bqlu .fo i{margin-left:0;border-left-color:#c43a12}.bqlu .fo b{font-size:1.6em;line-height:1}.bqlu .fo em{color:#b3260c;min-width:0;margin-left:auto}
/* 縦: 1体は大きく上・数字は下。2〜3体は横に長い行を縦に並べる */
.bqlu .ttl{left:6cqw;right:6cqw;top:calc(5cqh + var(--mh-sa-top,0px))}
.bqlu .list{left:0;right:0;top:calc(5cqh + 22cqw + var(--mh-sa-top,0px));bottom:calc(3cqh + var(--mh-sa-bottom,0px));gap:1.5cqh}
.bqlu.n1{--nm:20px;--lv:min(25cqw,14cqh);--st:clamp(14px,2.2cqh,18px)}
.bqlu.n1 .u{display:grid;grid-template-rows:minmax(0,1fr) auto}.bqlu.n1 .art{margin:0 8cqw}.bqlu.n1 .tx{padding:0 9cqw}.bqlu.n1 .nm,.bqlu.n1 .lv{text-align:center;justify-content:center}.bqlu.n1 ul{margin-top:8px}
.bqlu:is(.n2,.n3){--nm:14px;--lv:min(15cqw,8.5cqh);--st:clamp(11px,1.55cqh,14px)}
.bqlu:is(.n2,.n3) .u{display:grid;grid-template-columns:44cqw minmax(0,1fr);align-items:center;padding-right:3cqw}.bqlu:is(.n2,.n3) .art{height:100%}.bqlu:is(.n2,.n3) .fo{margin-top:3px}.bqlu:is(.n2,.n3) ul{gap:2px;margin-top:2px}
.bqlu.n2 .list{grid-template-rows:repeat(2,minmax(0,1fr))}.bqlu.n3 .list{grid-template-rows:repeat(3,minmax(0,1fr))}
/* 横: 1体は左に大きく・右に字。2〜3体は横に並べる */
@container bqlu (min-aspect-ratio:1/1){
.bqlu .list{left:calc(3cqw + var(--mh-sa-left,0px));right:calc(3cqw + var(--mh-sa-right,0px))}
.bqlu.n1{--nm:min(5.4cqh,22px);--lv:25cqh;--st:min(5cqh,20px)}
.bqlu.n1 .ttl{left:49cqw;right:5cqw;top:6cqh}.bqlu.n1 .list{top:4cqh;bottom:4cqh}.bqlu.n1 .u{grid-template:minmax(0,1fr) / 47cqw minmax(0,1fr)}.bqlu.n1 .art{margin:0}.bqlu.n1 .tx{align-self:end;padding:0 2cqw 1cqh 0}.bqlu.n1 .nm{text-align:left}.bqlu.n1 .lv{justify-content:flex-start}.bqlu.n1 ul{margin-top:1.5cqh}
.bqlu:is(.n2,.n3){--nm:min(4.4cqh,17px);--lv:15.5cqh;--st:min(3.9cqh,15px)}
.bqlu:is(.n2,.n3) .ttl{left:31cqw;right:31cqw;top:2.5cqh}.bqlu:is(.n2,.n3) .list{top:13cqh;bottom:3cqh;gap:1.5cqw}.bqlu.n2 .list{left:14cqw;right:14cqw}
.bqlu.n2 .list{grid-template:minmax(0,1fr) / repeat(2,minmax(0,1fr))}.bqlu.n3 .list{grid-template:minmax(0,1fr) / repeat(3,minmax(0,1fr))}
.bqlu:is(.n2,.n3) .u{grid-template:minmax(0,1fr) auto / minmax(0,1fr);align-items:stretch;padding:0}.bqlu:is(.n2,.n3) .tx{padding:0 .8cqw}
}
`;
