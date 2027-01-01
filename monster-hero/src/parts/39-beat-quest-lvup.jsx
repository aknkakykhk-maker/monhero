// ビートクエスト: 経験値の場面と、レベルアップの場面(社長 r1226-334・345「経験値入って経験値ゲージ動いてからのレベルアップしたモンスターは演出がいいね。上がらなくてもこういうのは必要だよ」)
//   前半(毎回): 戦った3体が並び、「経験値 +18」が入って、ゲージが今の位置から伸びる。だれも上がらない時は、ここで短く締めて結果へ(約1.5秒)
//   後半(上がった時だけ): 満ちたモンスターが前へ出て、光の柱 → LEVEL UP → Lv の数字 → ライフ・攻撃・防御 → 総合力。何体・何 Lv 上がっても1回。合わせて約4秒。押すと飛ばせる
//   物語・修行・今週のボス・クエストバトル・ビートラッシュ・共有経験値を使った時の全部で、この1つを使う。結果の画面の経験値の行は、動き終わった形で出す
//   見せるだけ。経験値の計算と保存には触れない。絵は今ある手描きの物。canvas の filter は使わない
const BEAT_QUEST_LVUP_ART = Object.freeze({ beam: 'images/fx/battle/bq-power-beamY.webp', light: 'images/fx/battle/boost-light.webp', column: 'images/fx/celebrate/level-column.webp', circle: 'images/fx/celebrate/level-circle.webp' });
const BEAT_QUEST_LVUP_CREST = 'images/fx/celebrate/level-crest.webp'; // 題字の後ろで開く翼(番号22・r1226-745)
// 絵の切り出し [x, y, 幅, 高さ]
const BEAT_QUEST_LVUP_CUT = Object.freeze({ beam: [[40, 0, 176, 760], [272, 0, 184, 760], [520, 0, 176, 760], [768, 0, 176, 760]], land: [[1056, 120, 328, 208], [80, 888, 320, 200], [448, 872, 424, 216]], pillar: [4, 4, 180, 240], burst: [188, 4, 244, 240], ring: [4, 456, 240, 184], shard: [[248, 460, 128, 136], [388, 460, 116, 92], [512, 464, 128, 84], [652, 464, 100, 60]] });
// 時刻(ms)。前半: g0 … ゲージが動き始める・fill … 伸びる長さ(1周の時)・lap … もう1周ごとに足す・rest … 上がらない時の、伸びきってから閉じるまで
//   後半(前半の終わりから数える): hit … 光の柱が立つ・title … 字・num … Lv が打ちかわる・st … 能力の1つ目(gap おき)・force … 総合力・end … 閉じ始め
const BEAT_QUEST_LVUP_T = Object.freeze({
  full: { g0: 260, fill: 560, lap: 130, rest: 470, hit: 250, title: 310, letter: 26, num: 740, st: 1190, gap: 90, force: 1480, roll: 340, end: 2800, out: 260 },
  short: { g0: 120, fill: 300, lap: 60, rest: 280, hit: 120, title: 140, letter: 12, num: 360, st: 520, gap: 50, force: 680, roll: 220, end: 1400, out: 180 },
  still: { g0: 0, fill: 0, lap: 0, rest: 1100, hit: 0, title: 0, letter: 0, num: 0, st: 0, gap: 0, force: 0, roll: 0, end: 1700, out: 0 },
});
const BEAT_QUEST_LVUP_SE = Object.freeze({ gain: ['audio/se-bq-bit-coin.mp3', 4], tick: ['audio/se-bq-bit-note.mp3', -7], full: ['audio/se-bq-crit-ring.mp3', -6], done: ['audio/se-bq-bit-note.mp3', -3], rise: ['audio/se-bq-rise.mp3', -6], hit: ['audio/se-bq-boss-slam.mp3', -3], song: ['audio/se-su-levelup.mp3', -3], num: ['audio/se-bq-crit-ring.mp3', -8], stat: ['audio/se-bq-bit-note.mp3', -5], force: ['audio/se-su-levelup-s-2.mp3', -5] });
// 出し方: full ふつう / short 「演出」短く / still 動かさない(端末の「動きを減らす」・「演出」なし)
const beatQuestLvupMode = () => (() => { try { if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 'still'; } catch (_) { /* 読めない時は動かす */ } const f = beatQuestFxLen(); return f === 'none' ? 'still' : f === 'short' ? 'short' : 'full'; })();
// 光の絵。動かさない時は光を描かないので、読まない
const beatQuestLvupArts = () => (beatQuestLvupMode() === 'still' ? [] : Object.entries(BEAT_QUEST_LVUP_ART));
const beatQuestLvupWarm = () => { try { beatQuestLvupArts().forEach(([, s]) => { const i = new Image(); i.src = s; }); if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.preloadSE === 'function') new Set(Object.values(BEAT_QUEST_LVUP_SE).map(([f]) => f)).forEach((f) => { if (/\/se-su-/.test(f)) beatQuestSeTame(f); /* 戦いの音の名前(se-bq-)でない物も、結果を開いた時・戦いを閉じた時に一緒に手放す */ Audio_.preloadSE(f); }); } catch (_) { /* 先に読めないだけ */ } };
// 喜ぶ動き(Lv の数字が替わる時)。顔は描き足さず、体の向きと跳ね方だけで、そのモンスターらしくする。足もとを軸に動く。y は体の高さの何倍か
const BEAT_QUEST_LVUP_JOY = Object.freeze({
  hop: [[0, 0, 1, 1, 0], [0.12, 0, 1.1, 0.86, 0], [0.32, -0.1, 0.94, 1.08, 0], [0.5, 0, 1.12, 0.86, 0], [0.68, -0.055, 0.97, 1.05, 0], [0.84, 0, 1.05, 0.95, 0], [1, 0, 1, 1, 0]], // ぴょんぴょん
  pounce: [[0, 0, 1, 1, 0], [0.16, 0, 1.08, 0.88, 3], [0.36, -0.06, 0.97, 1.07, -11], [0.5, -0.03, 0.98, 1.06, -9], [0.58, -0.035, 0.98, 1.06, -11], [0.66, -0.03, 0.98, 1.06, -9], [0.82, 0, 1.08, 0.91, 2], [1, 0, 1, 1, 0]], // 前足を上げて、ほえる
  spring: [[0, 0, 1, 1, 0], [0.14, 0, 1.16, 0.8, 0], [0.32, -0.07, 0.88, 1.15, -7], [0.48, 0, 1.08, 0.9, 5], [0.62, -0.03, 0.95, 1.07, -5], [0.78, 0, 1.04, 0.95, 3], [1, 0, 1, 1, 0]], // ばねのように伸びて、ゆれる
  stomp: [[0, 0, 1, 1, 0], [0.34, -0.045, 1, 1.02, -4], [0.46, 0, 1.07, 0.92, 0], [0.56, 0, 1, 1, 0], [0.74, -0.035, 1, 1.02, 4], [0.84, 0, 1.06, 0.93, 0], [1, 0, 1, 1, 0]], // 左右の足で、地面を踏む
  float: [[0, 0, 1, 1, 0], [0.14, 0.01, 1.03, 0.97, 0], [0.42, -0.085, 0.98, 1.03, -6], [0.66, -0.07, 0.98, 1.03, 6], [1, 0, 1, 1, 0]], // ふわりと上がって、左右にゆれる
});
const BEAT_QUEST_LVUP_JOY_OF = Object.freeze({ Tiger: 'pounce', Kyubi: 'pounce', Suezo: 'spring', Plant: 'spring', Golem: 'stomp', Monol: 'stomp', Yggdrasil: 'stomp', Pixie: 'float', Mia: 'float', Pandora: 'float', Undine: 'float', Snegurochka: 'float', Yaobikuni: 'float', Orihime: 'float', Illumine: 'float', Dreamy: 'float', Ghost: 'float' });
const beatQuestLvupShade = (g9, x, y, h, a) => { g9.save(); g9.translate(x, y); g9.scale(1, 0.2); const g = g9.createRadialGradient(0, 0, 0, 0, 0, h * 0.36); g.addColorStop(0, `rgba(6,2,4,${0.8 * a})`); g.addColorStop(0.55, `rgba(6,2,4,${0.55 * a})`); g.addColorStop(1, 'rgba(6,2,4,0)'); g9.fillStyle = g; g9.fillRect(-h, -h, h * 2, h * 2); g9.restore(); }; // 足もとの影
// 上がったモンスターだけの行。pairs … [[前の隊員, 後の隊員], …](exp だけが違う)。能力は装備の画面と同じ数え方・総合力は結果の画面と同じ数え方
const beatQuestLvupRows = (st, pairs) => {
  try {
    const list = pairs.map(([a, m]) => ({ a, m, lv0: beatQuestLevelOf(a.exp, a.aw).lv, lv1: beatQuestLevelOf(m.exp, m.aw).lv })), up = list.filter((x) => x.lv1 > x.lv0); if (!up.length) return [];
    const armed = beatQuestArmsOn(st), equip = beatQuestEquipOf(st, true), force = (k) => { if (!armed) return []; const r = beatQuestForceRows({ ...st, starter: null }, equip, list.map((x) => x[k])); return list.map((x) => (r.find((y) => y.key === beatQuestMemberKey(x.m)) || {}).v); }, f0 = force('a'), f1 = force('m');
    const stat = (x) => { const s = bqgStatsOf(x, beatQuestMemberEquipFx(equip, beatQuestMemberKey(x), x.sp, beatQuestMemberStats(x).lv).fx, armed, equip); return [s.hp, s.atk, s.def]; };
    return up.map((x) => { const i = list.indexOf(x), s0 = stat(x.a), s1 = stat(x.m); return { m: x.m, key: beatQuestMemberKey(x.m), lv0: x.lv0, lv1: x.lv1, st: ['ライフ', '攻撃', '防御'].map((n, k) => [n, s0[k], s1[k]]), force: Number.isFinite(f0[i]) && Number.isFinite(f1[i]) ? [f0[i], f1[i]] : null }; });
  } catch (_) { return []; /* 数えられない時は場面を出さず、結果へ進む */ }
};
// 場面に渡す物 { all: 戦った全員のゲージ, ups: 上がったモンスターの行, exp: 入った経験値, shared: 共有経験値に入った分, use: 共有経験値を使った時は真 }。何も入らない時・数えられない時は null(場面を出さず、結果へ進む)
//   pairs … [[前の隊員, 後の隊員], …]
const beatQuestGrowOf = (st, pairs, { exp = 0, shared = 0, use = false } = {}) => {
  try {
    if (!(exp > 0) || !pairs.length) return null; const pct = (l) => (l.need > 0 ? Math.max(0, Math.min(1, l.into / l.need)) : 1);
    const all = pairs.slice(0, 3).map(([a, m]) => { const x = beatQuestLevelOf(a.exp, a.aw), y = beatQuestLevelOf(m.exp, m.aw); return { m, key: beatQuestMemberKey(m), lv0: x.lv, lv1: y.lv, p0: pct(x), p1: pct(y), left0: Math.max(0, x.need - x.into), left1: Math.max(0, y.need - y.into) }; }), ups = beatQuestLvupRows(st, pairs.slice(0, 3));
    return beatQuestFxLen() === 'none' && !ups.length ? null : { all, ups, exp, shared: shared > 0 ? shared : 0, use }; // 「演出」なしの時は、上がった時だけ
  } catch (_) { return null; }
};
const beatQuestGrowGained = (st, members, exp, shared = 0) => beatQuestGrowOf(st, members.map((m) => [{ ...m, exp: Math.max(0, m.exp - exp) }, m]), { exp, shared });
// 「LEVEL UP」の字。端末の字に任せると機種で太さが変わるので、形を持つ
const BEAT_QUEST_LVUP_TYPE = Object.freeze({ L: [70, 'M0 0H28V74H68V100H0Z'], E: [68, 'M0 0H66V25H28V38H60V62H28V75H66V100H0Z'], V: [84, 'M0 0H30L42 58 54 0H84L58 100H26Z'], U: [76, 'M0 0H28V60Q28 75 38 75T48 60V0H76V62Q76 100 38 100T0 62Z'], P: [74, 'M0 0H42Q74 0 74 34T42 68H28V100H0ZM28 24V45H39Q47 45 47 34.5T39 24Z'] });
const BeatQuestLvupTitle = () => {
  let x = 0; const G = Array.from('LEVEL UP').map((c, i) => { if (c === ' ') { x += 34; return null; } const [w, d] = BEAT_QUEST_LVUP_TYPE[c], at = x; x += w + 9; return { i, at, d }; }).filter(Boolean), W = x - 9;
  return <svg viewBox={`-16 -16 ${W + 56} 134`} aria-hidden="true">
    <g transform="skewX(-9) translate(18 0)">{G.map((g, k) => <g key={g.i} transform={`translate(${g.at} 0)`}><g className="ch" style={{ '--k': k }}><path d={g.d} fill="#170608" stroke="#170608" strokeWidth="24" strokeLinejoin="round" transform="translate(3 6)" /><path d={g.d} fill="#c43a12" stroke="#c43a12" strokeWidth="13" strokeLinejoin="miter" /><path d={g.d} fill="url(#bqluGold)" stroke="#fff6c9" strokeWidth="2.5" fillRule="evenodd" /></g></g>)}</g></svg>;
};
// 「Lv.」と「+」。数字(BqImpactDigits)と同じ、角を落とした斜めの形
const BeatQuestLvupLv = ({ gold = false }) => <svg className="lvg" viewBox="-14 -12 152 124" aria-hidden="true"><path d="M20 0H46L32 76H64L60 100H2ZM66 34H90L92 72 108 34H131L104 100H76ZM112 78H134L130 100H108Z" fill={gold ? 'url(#bqluGold)' : 'currentColor'} stroke="#2a0c06" strokeWidth="18" strokeLinejoin="round" paintOrder="stroke" /></svg>;
const BeatQuestLvupPlus = () => <svg className="lvg" viewBox="-12 -12 96 124" aria-hidden="true"><path d="M32 18H54L49 42H73L69 63H45L40 88H18L23 63H-1L3 42H27Z" fill="url(#bqluGold)" stroke="#2a0c06" strokeWidth="18" strokeLinejoin="round" paintOrder="stroke" /></svg>;
const BeatQuestGrow = ({ grow, bg, onDone, onOut = null }) => {
  const { all, ups: rows, exp, shared, use } = grow, ref = React.useRef(null), backRef = React.useRef(null), frontRef = React.useRef(null), live = React.useRef({ done: false, out: false, t0: 0 }), [on, setOn] = React.useState(false);
  const [px] = React.useState(() => beatQuestOutfitPx(all.map((r) => r.m), [BEAT_QUEST_POLISH_ART, BEAT_QUEST_OUTFIT_PX, 280])); // 戦いの舞台・入口・演奏の奥の、どれかで焼いた絵を使い回す
  const mode = beatQuestLvupMode(), T = BEAT_QUEST_LVUP_T[mode], n = rows.length, still = mode === 'still';
  const laps = Math.min(4, Math.max(1, ...all.map((x) => x.lv1 - x.lv0))), fill = T.fill + T.lap * (laps - 1), TB = still ? 900 : T.g0 + fill + (mode === 'short' ? 50 : 100); // TB … 後半の始まり
  // 閉じる時は、斜めの光で端から拭う(うすくして重ねると、下の画面と二重に見える)
  //   動きが作れない端末や、部品がもう無い時は、すぐ閉じる(場面のせいで結果へ進めない、を作らない)
  const finish = () => { const L = live.current; if (L.out) return; L.out = true; if (onOut) onOut(); const el = ref.current, end = () => { if (!L.done) { L.done = true; onDone(); } }; if (!el || !el.animate || !T.out) { end(); return; } try { const X = [-2, 124], cut = X.map((x) => ({ clipPath: `polygon(${x}% 0,260% 0,260% 100%,${x - 22}% 100%)` })), bar = X.map((x) => ({ opacity: 1, transform: `translateX(${x - 11}cqw) skewX(${-Math.atan((el.offsetWidth * 0.22) / Math.max(1, el.offsetHeight))}rad)` })); const o = { duration: T.out, fill: 'forwards', easing: 'cubic-bezier(.45,0,.8,.7)' }, a = el.animate(cut, o); el.querySelector('.edge').animate(bar, o); a.onfinish = end; setTimeout(end, T.out + 120); } catch (_) { end(); } };
  // モンスターの絵(焼き上がった1枚・装備を着けた姿。その前の元の絵は、まわりの空きの分だけ体が小さく、替わる時に跳んで見える。焼けない時は0.9秒で元の絵のまま)と光の絵がそろい、画面の切り替えの幕が開き始めたら始める。遅い時は1.7秒で始める
  const art = React.useRef({});
  React.useEffect(() => {
    const arts = beatQuestLvupArts(); let dead = false, t = 0; beatQuestLvupWarm(); arts.forEach(([k, s]) => { const i = new Image(); i.onload = () => { art.current[k] = i; }; i.src = s; }); const from = performance.now();
    const look = () => { if (dead) return; try { const I = ref.current ? [...ref.current.querySelectorAll('.art img,.art canvas')] : [], ok = I.length && I.every((x) => x.tagName === 'CANVAS' || (x.dataset.dress !== 'wait' && x.complete && x.naturalWidth > 1 && x.getAttribute('src') !== BEAT_QUEST_BLANK_IMG && (/^(blob|data):/.test(x.src) || performance.now() - from > 900))) && arts.every(([k]) => art.current[k]); const dk = document.querySelector('[data-beat-quest-cut] .dk'), open = !dk || (dk.getAnimations && dk.getAnimations().length > 0); if ((ok && open) || performance.now() - from > 1700) setOn(true); else t = setTimeout(look, 40); } catch (_) { setOn(true); } }; look();
    return () => { dead = true; clearTimeout(t); };
  }, []);
  React.useLayoutEffect(() => {
    if (!on) return undefined; const timers = [], anims = []; let raf = 0;
    const clear = () => { timers.forEach(clearTimeout); if (raf) cancelAnimationFrame(raf); raf = 0; anims.forEach((a) => { try { a.cancel(); } catch (_) { /* もう終わった動き */ } }); for (const c of [backRef.current, frontRef.current]) if (c) c.width = c.height = 1; };
    // 用意に失敗した時は、片づけて結果へ進む。経験値の保存は、この場面より先に済んでいる
    try { setup(); } catch (_) { clear(); finish(); }
    return clear;
    function setup() {
    const el = ref.current, L = live.current, raw = (ms, f) => timers.push(setTimeout(f, ms)), at = (ms, f) => raw(TB + ms, f), q = (s, r = el) => [...r.querySelectorAll(s)], play = (x, f, o) => { if (x && x.animate) anims.push(x.animate(f, { fill: 'both', ...o })); }, go = (x, f, o) => play(x, f, { ...o, delay: TB + (o.delay || 0) }); L.t0 = performance.now();
    // 場所は、動かす前に測る
    const R0 = beatQuestCoachRectOf(el), boxOf = (x) => { const r = beatQuestCoachRectOf(x); return { x: r.left - R0.left + r.width / 2, y: r.top - R0.top, w: r.width, h: r.height }; }, A = el.querySelector('.ga'), B = el.querySelector('.up'), seats = B ? q('.art', B).map((x) => { const r = boxOf(x); return { ...r, y: r.y + r.h * 0.97 }; }) : [], nums = B ? q('.new', B).map((x) => { const r = boxOf(x); return { ...r, y: r.y + r.h / 2 }; }) : [];
    const put9 = (x, v) => { x.textContent = v; if (x.dataset.v) x.dataset.v = v; }; // data-v は、数字に重ねる金の階調の分
    const count = (x, a, b, ms, len, N, f = (v) => v.toLocaleString()) => { const K = still || a === b ? 1 : N; for (let k = 1; k <= K; k++) raw(ms + (len * k) / K, () => put9(x, f(Math.round(a + (b - a) * (1 - (1 - k / K) ** 2))))); };
    const sound = typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function', S = BEAT_QUEST_LVUP_SE, se = (ms, k, rate = 1, db = 0) => { if (sound) raw(ms, () => { if (!L.out) Audio_.fgPlaySeFile(S[k][0], { db: S[k][1] + db, now: true, wanted: beatQuestSeSoon(() => !L.out), ...(rate !== 1 ? { rate } : {}) }); }); };
    // ---- 前半: 経験値が入って、ゲージが伸びる ----
    const xp = A.querySelector('.xp'), gs = q('.u', A);
    if (!still) { play(xp, [{ opacity: 0, transform: 'scale(1.12)' }, { opacity: 1, offset: 0.2 }, { opacity: 1, transform: 'scale(.96)', offset: 0.7 }, { opacity: 1, transform: 'none' }], { duration: 200, delay: 60, easing: 'ease-out' }); put9(xp.querySelector('b'), '0'); count(xp.querySelector('b'), 0, exp, 80, T.g0 + fill * 0.6 - 80, 10); }
    gs.forEach((u, i) => {
      const r = all[i], up = r.lv1 > r.lv0, bar = u.querySelector('.bar i'), tip = u.querySelector('.bar u'), left = u.querySelector('.left b'), tx = u.querySelector('.tx'), pic = u.querySelector('.art'), sx = (v) => `scaleX(${Math.max(0.001, v)})`, tr = (v) => `translateX(${v * 100}%)`;
      if (still) { bar.style.transform = sx(up ? 1 : r.p1); if (left) left.textContent = up ? '0' : r.left1.toLocaleString(); return; }
      play(pic, [{ transform: 'translateY(5%) scale(.92)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 200, delay: i * 30, easing: 'ease-out' });
      // 上がる時は、上がった Lv の分だけ周って、満ちた所で止まる
      const N = up ? Math.min(4, r.lv1 - r.lv0) : 1, F = [], G = [], span = (1 - (up ? r.p0 : 0)) + (N - 1); let d = 0; const add = (o, v) => { F.push({ offset: o, transform: sx(v) }); G.push({ offset: o, transform: tr(v) }); };
      if (up) { add(0, r.p0); for (let k = 0; k < N; k++) { d += k ? 1 : 1 - r.p0; const o = Math.min(1, d / span); add(o, 1); if (k < N - 1) add(o, 0); } } else { add(0, r.p0); add(1, r.p1); }
      const o = { duration: fill, delay: T.g0, easing: N > 1 ? 'linear' : 'cubic-bezier(.35,.1,.3,1)' }; play(bar, F, o); play(tip.parentNode, G, o); play(tip, [{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], { duration: fill + 90, delay: T.g0 });
      if (left) count(left, r.left0, up ? 0 : r.left1, T.g0, fill, 8);
      if (up) { play(u.querySelector('.bar'), [{ boxShadow: '0 0 0 0 #fff3b000' }, { boxShadow: '0 0 0 4px #fff3b0', offset: 0.3 }, { boxShadow: '0 0 0 2px #ffcf4a' }], { duration: 200, delay: T.g0 + fill - 20 }); play(tx, [{ transform: 'none' }, { transform: 'scale(1.05)' }, { transform: 'none' }], { duration: 160, delay: T.g0 + fill - 20, fill: 'none' }); }
      if (n) { // 後半へ: 満ちたモンスターは前へ(絵は後半の席の物に替わる)。ほかは横へ下がる
        go(tx, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(30%)' }], { duration: 90, easing: 'ease-in' });
        go(pic, up ? [{ visibility: 'visible' }, { visibility: 'hidden' }] : [{ transform: 'none', filter: 'brightness(1)' }, { transform: `translateX(${boxOf(pic).x < R0.width / 2 ? '-' : ''}120cqw)`, filter: 'brightness(.3)' }], { duration: up ? 1 : 260, easing: up ? 'steps(1,start)' : 'cubic-bezier(.6,0,.9,.5)' });
      }
    });
    if (n && !still) go(xp, [{ opacity: 1 }, { opacity: 0 }], { duration: 90 });
    if (sound) { if (still) { if (!n) se(0, 'done'); } else { se(60, 'gain'); const K = Math.round(fill / 80); for (let k = 0; k < K; k++) se(T.g0 + k * 80, 'tick', 1 + (0.6 * k) / K, -3 + (3 * k) / K); se(T.g0 + fill - 10, n ? 'full' : 'done', n ? 1 : 1.5); } }
    const box = el.querySelector('.stage'), dk = el.querySelector('.dk');
    if (!n) { raw((still ? 0 : T.g0 + fill) + T.rest, finish); if (backRef.current) shade(backRef.current, q('.art', A)); }
    // ---- 後半: 満ちたモンスターだけの、レベルアップ ----
    if (n) {
      if (still) { raw(0, () => { B.style.visibility = 'hidden'; }); raw(TB, () => { A.style.visibility = 'hidden'; B.style.visibility = ''; }); } else { go(B, [{ opacity: 0 }, { opacity: 1 }], { duration: 1 }); go(dk, [{ opacity: 0 }, { opacity: 1 }], { duration: T.hit * 0.6 }); }
      q('.u', B).forEach((u, i) => {
        const r = rows[i], d = still ? 0 : i * 50, pic = u.querySelector('.art'), nu = u.querySelector('.new'), old = u.querySelector('.old'), f = u.querySelector('.fo');
        if (!still) {
          // 前半の席から、後半の席へ、同じ絵のまま迫ってくる
          const g = gs[all.findIndex((x) => x.key === r.key)], im = pic.querySelector('img,canvas'), a = boxOf(g.querySelector('.art')), b = boxOf(pic), nat = im ? (im.naturalWidth || im.width) / Math.max(1, im.naturalHeight || im.height) : 1, k = Math.min(a.h, a.w / nat) / Math.max(1, Math.min(b.h, b.w / nat));
          go(pic, [{ transform: `translate(${a.x - b.x}px,${a.y + a.h - b.y - b.h}px) scale(${k})` }, { transform: 'none' }], { duration: T.hit * 0.86, easing: 'cubic-bezier(.3,0,.2,1)' });
          go(pic, [{ filter: 'brightness(1)' }, { filter: 'brightness(.35)', offset: 0.8 }, { filter: 'brightness(.35)' }], { duration: T.hit, fill: 'backwards' }); go(pic, [{ filter: 'brightness(1.9)' }, { filter: 'brightness(1)' }], { duration: 380, delay: T.hit, fill: 'none' }); // 柱が立った時に、体も光る
          // 数字が替わる時に、そのモンスターらしく喜ぶ → 終わりまで、ゆっくり息をする
          const J = BEAT_QUEST_LVUP_JOY[BEAT_QUEST_LVUP_JOY_OF[r.m.sp] || 'hop'], long = mode === 'short' ? 420 : 820, tall = Math.min(b.h, b.w / nat), cap = boxOf(B.querySelector('.ttl')), room = Math.max(0, b.y + b.h - tall - (Math.abs(cap.x - b.x) < (cap.w + tall * nat) / 2 ? cap.y + cap.h : 4)) / tall; /* 跳ねても、頭が画面の上で切れず、題字にも掛からない高さまで */ go(pic, J.map(([o, y, x9, y9, z]) => ({ offset: o, transform: `translateY(${Math.max(y, -Math.max(0, room - Math.max(0, y9 - 1))) * tall}px) rotate(${z}deg) scale(${x9},${y9})`, easing: 'cubic-bezier(.4,0,.5,1)' })), { duration: long, delay: T.num + d - 60, fill: 'none' });
          go(pic, [{ transform: 'none' }, { transform: 'scale(1.012,.985)' }, { transform: 'none' }], { duration: 900, delay: T.num + d - 60 + long, iterations: 3, easing: 'ease-in-out', fill: 'none' });
        }
        // Lv: 前の数字が大きく出ている → 左へはじかれて小さくなり、新しい数字が打ちこまれる。何 Lv も上がった時は、間の数字も通る。前の数字が出るまでは、数字をまん中(左そろえの時は左)に置く
        const lvBox = u.querySelector('.lv'), gone = (old.offsetWidth + (parseFloat(getComputedStyle(lvBox).columnGap) || 0)) * (n > 1 && getComputedStyle(u.querySelector('.nm')).position === 'absolute' ? 0 : getComputedStyle(lvBox).justifyContent === 'center' ? 0.5 : 1); if (!still) go(u.querySelector('.big'), [{ transform: `translateX(${-gone}px)` }, { transform: 'none' }], { duration: 90, delay: T.num + d - 90, easing: 'ease-out' });
        go(u.querySelector('.lvs'), [{ opacity: 0 }, { opacity: 1 }], { duration: still ? 1 : 80, delay: still ? 0 : 110 }); const step = r.lv1 - r.lv0; put9(nu, String(r.lv0));
        at(T.num + d, () => { const N = Math.min(step, 5); for (let k = 1; k <= N; k++) raw(((k - 1) * 260) / N, () => { put9(nu, String(k === N ? r.lv1 : r.lv0 + Math.round((step * k) / N))); if (!still && nu.animate) anims.push(nu.animate([{ transform: 'scale(2) rotate(-5deg)' }, { transform: 'scale(.86)', offset: 0.6 }, { transform: 'none' }], { duration: k === N ? 260 : 90, easing: 'cubic-bezier(.2,.8,.3,1)' })); }); });
        const fade = (x, F, o) => go(x, still ? [{ opacity: 1 }, { opacity: 1 }] : F, { ...o, duration: still ? 1 : o.duration });
        fade(old, [{ opacity: 0, transform: 'translateX(35%) scale(1.35)' }, { opacity: 1, offset: 0.1 }, { opacity: 1, transform: 'none' }], { duration: 140, delay: T.num + d, easing: 'ease-out' });
        fade(u.querySelector('ul'), [{ opacity: 0 }, { opacity: 1 }], { duration: 80, delay: T.st + d / 2 });
        q('li', u).forEach((x, k) => { const ms = T.st + k * T.gap + d / 2, [, a, b] = r.st[k]; fade(x, [{ opacity: 0, transform: 'scale(1.25)' }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: 'none' }], { duration: 150, delay: ms, easing: 'ease-out' }); count(x.querySelector('b'), a, b, TB + ms, T.roll, 8); });
        if (f) { fade(f, [{ opacity: 0, transform: 'scale(1,1.35)' }, { opacity: 1, offset: 0.2 }, { opacity: 1, transform: 'none' }], { duration: 200, delay: T.force, easing: 'ease-out' }); count(f.querySelector('b'), r.force[0], r.force[1], TB + T.force, T.roll, 8); }
      });
      if (!still) {
        q('.cr', B).forEach((x, k) => { const s = k ? -1 : 1; go(x, [{ opacity: 0, transform: `translateY(24%) rotate(${s * -58}deg) scale(.35)` }, { opacity: 1, transform: `rotate(${s * 9}deg) scale(1.08)`, offset: 0.5 }, { opacity: 1, transform: `rotate(${s * -4}deg) scale(.98)`, offset: 0.76 }, { opacity: 1, transform: 'none' }], { duration: 420, delay: T.title + 60, easing: 'ease-out' }); }); // 翼が左右へ開く
        q('.ch', B).forEach((x, k) => go(x, [{ opacity: 0, transform: 'translate(0,-50px) scale(2)' }, { opacity: 1, offset: 0.12 }, { opacity: 1, transform: 'translate(0,4px) scale(.94)', offset: 0.62 }, { opacity: 1, transform: 'none' }], { duration: 200, delay: T.title + k * T.letter, easing: 'cubic-bezier(.3,.6,.3,1)' }));
        go(box, [{ transform: 'none' }, { transform: 'translate(0,13px)', offset: 0.12 }, { transform: 'translate(-5px,-8px)', offset: 0.3 }, { transform: 'translate(4px,5px)', offset: 0.5 }, { transform: 'translate(-2px,-2px)', offset: 0.75 }, { transform: 'none' }], { duration: 380, delay: T.hit, fill: 'none' }); go(dk, [{ opacity: 1 }, { opacity: 0 }], { duration: 120, delay: T.hit, fill: 'forwards' }); go(el.querySelector('.wh'), [{ opacity: 0 }, { opacity: 0.42, offset: 0.1 }, { opacity: 0 }], { duration: 150, delay: T.hit });
      }
      if (still) se(TB, 'song'); else { se(TB, 'rise'); se(TB + T.hit, 'hit'); se(TB + T.hit + 30, 'song'); se(TB + T.num, 'num'); [1, 1.12, 1.26].forEach((v, k) => se(TB + T.st + k * T.gap, 'stat', v)); if (rows.some((r) => r.force)) se(TB + T.force, 'force'); }
      light(); at(T.end + (laps > 1 && mode === 'full' ? 120 : 0), finish);
    }
    // 足もとの影(前半だけで終わる時)
    function shade(c, arts) { const P = 16, k9 = Math.min(1.5, window.devicePixelRatio || 1), W = el.offsetWidth, H = el.offsetHeight; c.width = Math.round((W + P * 2) * k9); c.height = Math.round((H + P * 2) * k9); const g = c.getContext('2d'); if (!g) return; /* 描く面が作れない端末は、影なし */ g.setTransform(k9, 0, 0, k9, P * k9, P * k9); arts.forEach((x) => { const r = boxOf(x); beatQuestLvupShade(g, r.x, r.y + r.h * 0.985, r.h, 1); }); }
    // 光: 後ろ = 集中線・光の柱・足もとの光の炎 / 前 = 地面の炸裂・飛び散る結晶
    function light() {
      const B9 = backRef.current, F9 = frontRef.current; if (still || !B9 || !F9) { if (still && B9) shade(B9, q('.art', B)); return; }
      const P = 16, W = el.offsetWidth, H = el.offsetHeight, k9 = Math.min(1.5, window.devicePixelRatio || 1), C = BEAT_QUEST_LVUP_CUT, cl = (v) => Math.max(0, Math.min(1, v)), rnd = (i) => { const v = Math.sin(i * 91.7 + 4.3) * 43758.5453; return v - Math.floor(v); }; for (const c of [B9, F9]) { c.width = Math.round((W + P * 2) * k9); c.height = Math.round((H + P * 2) * k9); }
      const cx = seats.reduce((s, p) => s + p.x, 0) / n, cy = seats.reduce((s, p) => s + p.y - p.h * 0.5, 0) / n, far = Math.hypot(W, H);
      const put = (g, im, [sx, sy, sw, sh], x, y, w, h, a, flip) => { if (!im || a <= 0.01 || w <= 0 || h <= 0) return; g.globalAlpha = Math.min(1, a); g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); g.drawImage(im, sx, sy, sw, sh, -w / 2, -h, w, h); g.restore(); g.globalAlpha = 1; };
      // 集中線: 外から中へ、短く強く。残さない(字の後ろがうるさくなる)
      const burst = (g, x, y, a0, beat, near) => { if (a0 < 0.03) return; for (let i = 0; i < 64; i++) { const s = rnd(i + beat * 61), an = ((i + s) / 64) * Math.PI * 2, r1 = far * (near + 0.2 * rnd(i * 3 + beat)), w = 0.008 + 0.022 * rnd(i * 7 + 1), X = (v, r) => [x + Math.cos(v) * r, y + Math.sin(v) * r], [ax, ay] = X(an, r1), [bx, by] = X(an - w, far * 1.2), [dx, dy] = X(an + w, far * 1.2); g.fillStyle = i % 3 ? `rgba(255,178,58,${a0})` : `rgba(255,246,206,${a0})`; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(dx, dy); g.fill(); } };
      const home = q('.art', A).map((x) => { const r = boxOf(x); return { ...r, y: r.y + r.h * 0.985 }; }), run = () => {
        raf = 0; const t = performance.now() - L.t0 - TB, q0 = t - T.hit, q1 = t - T.num, b = B9.getContext('2d'), f = F9.getContext('2d'), I = art.current; if (!b || !f) return; /* 光なしで、場面は続ける */ for (const g of [b, f]) { g.setTransform(k9, 0, 0, k9, P * k9, P * k9); g.clearRect(-P, -P, W + P * 2, H + P * 2); }
        // 光の柱: 体より太く立ち、上へ流れてから細くなって消える。絵を引き伸ばさず、中ほどを切り出して流す。縦に並ぶ時は1本。足もとの下は、ぼかして消す
        if (q0 >= 0 && q0 < 620) {
          const e = cl(q0 / 60), z9 = 1 - cl((q0 - 350) / 260), one = n > 1 && Math.abs(seats[0].x - seats[1].x) < 9; b.globalCompositeOperation = 'lighter';
          (one ? [seats[n - 1]] : seats).forEach((p, i) => { const fr = (Math.floor(q0 / 50) + i) % 4, c = C.beam[fr], wide = Math.min(p.h * 1.25, p.w * 1.02) * (0.2 + 0.8 * z9) * (0.6 + 0.4 * e), top = p.y + p.h * 0.1, tall = top + P, sh = Math.min(560, (c[2] * tall) / wide), sy = 90 + (560 - sh) * (1 - ((q0 / 420) % 1)); put(b, I.beam, [c[0], sy, c[2], sh], p.x, top, wide, tall, 0.5 * e * Math.min(1, z9 * 1.6), i % 2);
            const g = 1 - (1 - cl(q0 / 210)) ** 3, cw = p.h * 0.62 * (0.85 + 0.15 * z9), ch = Math.min(cw * 2.4, top + P), cut = 768 * g; put(b, I.column, [0, 768 - cut, 320, cut], p.x, p.y + p.h * 0.06, cw, ch * g, Math.min(1, z9 * 1.5), i % 2); /* 描いた柱。足もとから伸び上がる */ });
          b.globalCompositeOperation = 'destination-out'; const low = seats[n - 1], g = b.createLinearGradient(0, low.y - low.h * 0.08, 0, low.y + low.h * 0.08); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); b.fillStyle = g; b.fillRect(-P, low.y - low.h * 0.08, W + P * 2, H); b.globalCompositeOperation = 'source-over';
        }
        // 足もとの影
        if (t < T.hit) (t < 0 ? all.map((_, k) => home[k]) : seats).forEach((p) => beatQuestLvupShade(b, p.x, p.y, p.h, 1)); else for (const p of seats) beatQuestLvupShade(b, p.x, p.y, p.h, 1);
        if (q0 >= 0) {
          burst(b, cx, cy, 0.85 * Math.exp(-q0 / 190), Math.floor(q0 / 60) % 5, 0.26);
          b.globalCompositeOperation = f.globalCompositeOperation = 'lighter';
          seats.forEach((p, i) => {
            const o = cl(q0 / 170), ow = p.h * 1.02 * (o < 1 ? 0.25 + 0.95 * o : 1.2 - 0.16 * cl((q0 - 170) / 160) + 0.02 * Math.sin(t / 260 + i)); put(b, I.circle, [0, 0, 512, 256], p.x, p.y + ow * 0.25, ow, ow * 0.5, o * (0.78 + 0.22 * Math.sin(t / 200 + i * 2)), i % 2); // 足もとの光の輪。開いて、明滅する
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
    }
  }, [on]);
  const tap = (e) => { e.stopPropagation(); if (on && performance.now() - live.current.t0 > 250) finish(); }; // 演奏の続きで触れた指では飛ばさない
  const em = Math.max(1, ...rows.map((r) => 1.83 + 0.25 * String(r.lv0).length + 0.6 * String(r.lv1).length)); // Lv の行の幅(数字の大きさの何倍か)。けたが増えても枠に収める
  const nameOf = (m) => m.name || beatQuestMonName(m.sp), host = beatQuestCutHost(), say = `経験値 +${exp}${shared ? `・共有経験値 +${shared}` : ''}${n ? `。レベルアップ。${rows.map((r) => `${nameOf(r.m)} Lv.${r.lv0} から Lv.${r.lv1}`).join('、')}` : ''}`;
  const view = <div ref={ref} className={`bqlu${on ? ' on' : ''}`} data-beat-quest-grow={all.length} data-beat-quest-lvup={n || undefined} role="status" aria-label={say} onClick={tap} onPointerDown={(e) => e.stopPropagation()}><ViewCss>{BEAT_QUEST_LVUP_CSS}</ViewCss>
    <svg className="defs" aria-hidden="true"><defs><linearGradient id="bqluGold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fffbe0" /><stop offset=".47" stopColor="#ffe04d" /><stop offset=".47" stopColor="#ff9d12" /><stop offset="1" stopColor="#ffcb3a" /></linearGradient></defs></svg>
    <div className="stage" style={bg || undefined}><i className="bg" /><i className="dk" /><canvas ref={backRef} aria-hidden="true" />
      <div className={`lay ga n${all.length}`} style={{ '--xe': (use ? 3.1 : 1.95) + 0.75 + 0.64 * exp.toLocaleString().length }}><div className="xp"><p><span>{use ? '共有経験値' : '経験値'}</span><BeatQuestLvupPlus /><b data-v={exp.toLocaleString()}>{exp.toLocaleString()}</b></p>{shared ? <small>共有経験値 +{shared.toLocaleString()}</small> : null}</div>
        <div className="list">{all.map((r) => <div key={r.key} className="u"><div className="art" data-bq-room="one"><BeatQuestSceneArt m={r.m} wear={null} size={px} /></div>
          <div className="tx"><p className="nm">{nameOf(r.m)}<span><BeatQuestLvupLv />{r.lv0}</span></p><div className="bar"><i style={{ transform: `scaleX(${Math.max(0.001, r.p0)})` }} /><s><u /></s></div><p className="left">次の Lv まで <b>{r.left0.toLocaleString()}</b></p></div></div>)}</div></div>
      {n ? <div className={`lay up n${n}`} style={{ '--em': em }}><div className="ttl"><i className="cr l" aria-hidden="true" /><i className="cr r" aria-hidden="true" /><BeatQuestLvupTitle /></div>
        <div className="list">{rows.map((r) => <div key={r.key} className="u"><div className="art" data-bq-room="one"><BeatQuestSceneArt m={r.m} wear={null} size={px} /></div>
          <div className="tx"><div className="lvs"><p className="nm">{nameOf(r.m)}</p>
            <p className="lv"><span className="old"><BeatQuestLvupLv /><b>{r.lv0}</b><i /></span><span className="big"><BeatQuestLvupLv gold /><b className="new" data-v={r.lv0}>{r.lv0}</b></span></p></div>
            <ul>{r.st.map(([k, a, b]) => <li key={k}><span>{k}{b > a ? <em>+{(b - a).toLocaleString()}</em> : null}</span><b>{a.toLocaleString()}</b></li>)}</ul>
            {r.force ? <p className="fo"><span>総合力</span><s>{r.force[0].toLocaleString()}</s><i /><b data-v={r.force[0].toLocaleString()}>{r.force[0].toLocaleString()}</b><em>{beatQuestForceGap(r.force[1] - r.force[0])}</em></p> : null}</div></div>)}</div></div> : null}
      <canvas ref={frontRef} aria-hidden="true" /></div><i className="wh" /><i className="edge" /></div>;
  return host && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(view, host) : view;
};
// 結果の画面の前に1回だけ出す。id … その戦いの印(同じ結果を開き直しても、もう出さない)
const BEAT_QUEST_LVUP_SEEN = { id: '' };
const BeatQuestGrowGate = ({ id, growOf, bg, jk = null, children }) => { // jk … 武器の熟練の行(39-beat-quest-jukuren-ui.jsx)。経験値の場面の後、結果の前に1回出す
  const [grow] = React.useState(() => (BEAT_QUEST_LVUP_SEEN.id === id ? null : growOf())), [step, setStep] = React.useState(grow ? 'on' : 'off');
  React.useEffect(() => { BEAT_QUEST_LVUP_SEEN.id = id; }, [id]);
  return <>{step === 'on' ? /* 場面の下に敷く黒い板。数秒の場面の下敷きで、画面ではない(画面の根の印は付けない) */ <div data-beat-quest className="mhbq" style={{ background: '#0a0710' }} /> : jk && jk.length && typeof BeatQuestJukurenGate === 'function' ? <BeatQuestJukurenGate id={id} rows={jk} bg={bg}>{children}</BeatQuestJukurenGate> : children()}{step === 'off' ? null : <BeatQuestGrow grow={grow} bg={bg} onOut={() => setStep('out')} onDone={() => setStep('off')} />}</>;
};
const BEAT_QUEST_LVUP_CSS = `
${BEAT_QUEST_NUM_FACE}
.bqlu{position:absolute;inset:0;z-index:40970;overflow:hidden;background:#0a0710;animation:bqluIn .1s linear;container:bqlu / size;touch-action:manipulation;color:#fff;font-variant-numeric:tabular-nums;--bq-serif:"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif}
@keyframes bqluIn{from{opacity:0}}
.bqlu p,.bqlu ul{margin:0;padding:0;list-style:none}
.bqlu .defs{position:absolute;width:0;height:0}.bqlu :is(.stage,.lay){position:absolute;inset:0}.bqlu .lvg{overflow:visible;flex:none}.bqlu:not(.on) .stage{visibility:hidden}
.bqlu .bg{position:absolute;inset:-4%;background:linear-gradient(#0a0710b0,#0a071080 45%,#0a0710e6),var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 70%/cover}
.bqlu .dk{position:absolute;inset:-4%;background:#0a0710c4;opacity:0}
.bqlu .stage>canvas{position:absolute;inset:-16px;width:calc(100% + 32px);height:calc(100% + 32px);pointer-events:none}
.bqlu :is(.wh,.edge){position:absolute;inset:0;pointer-events:none;background:#ffe9a8;opacity:0}.bqlu .edge{right:auto;width:9cqw;background:linear-gradient(90deg,#fffbe6,#ffc64a 22%,#ff8a1cb0 48%,#ff8a1c00)}
.bqlu .ttl{position:absolute;z-index:3}.bqlu .cr{position:absolute;z-index:-1;top:var(--ct,-66%);left:50%;width:var(--cw,48%);aspect-ratio:.8;background:url('images/fx/celebrate/level-crest.webp') 0 0/200% 100% no-repeat;opacity:0;transform-origin:100% 78%;margin-left:calc(var(--cw,48%)*-1)}.bqlu :is(.n2,.n3) .cr{--ct:-52%;--cw:32%}.bqlu .cr.r{background-position:100% 0;transform-origin:0 78%;margin-left:0}.bqlu .ttl svg{display:block;width:100%;height:auto;overflow:visible}.bqlu .ch{transform-box:fill-box;transform-origin:50% 60%}
.bqlu .list{position:absolute;display:grid}
.bqlu .u{position:relative;min-width:0;min-height:0}
.bqlu .art{position:relative;transform-origin:50% 100%}.bqlu .art :is(img,canvas){position:absolute!important;inset:0 6%;width:88%!important;height:100%!important;max-width:none;object-fit:contain;object-position:center bottom}
.bqlu .tx{position:relative;z-index:2;min-width:0}
.bqlu .nm{font:900 var(--nm)/1.25 var(--bq-serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-text-stroke:3px #1a0a08;paint-order:stroke;padding:0 3px}
/* Lv: 新しい数字がこの場面で1番大きい。前の数字は左に小さく残り、くらべられる */
.bqlu .lv{display:flex;align-items:flex-end;gap:calc(var(--lv)*.12);font:900 var(--lv)/.76 BqImpactDigits,'Arial Black','Hiragino Sans',sans-serif;white-space:nowrap;color:#ffe14a;-webkit-text-stroke:calc(var(--lv)*.1) #2a0c06;paint-order:stroke}
.bqlu .lv .old{-webkit-text-stroke-width:calc(var(--lv)*.055)}.bqlu .lv .big .lvg{height:.46em;margin:0 .02em -.05em 0}.bqlu .lv .old .lvg{height:1.08em;margin-right:.08em}.bqlu .lv .big{display:inline-flex;align-items:baseline}
.bqlu .lv .new{display:inline-block;transform-origin:50% 60%;font-weight:900}
.bqlu .lv .old{display:inline-flex;align-items:center;opacity:0;font:900 calc(var(--lv)*.3)/1 var(--bq-serif);color:#f3e3c4}.bqlu .lv .old b{font:900 1.35em/1 BqImpactDigits,'Arial Black',sans-serif}
.bqlu .lv .old i{width:1.05em;height:1.05em;margin-left:.45em;background:#ff9d12;clip-path:polygon(0 30%,48% 30%,48% 0,100% 50%,48% 100%,48% 70%,0 70%)}
/* 数字の金の階調(縁の無い同じ数字を上に重ねる) */
.bqlu b[data-v]{position:relative}.bqlu b[data-v]::after{content:attr(data-v);position:absolute;inset:0;-webkit-text-stroke:0;color:transparent;background:linear-gradient(#fffbe0 8%,#ffe04d 48%,#ff9d12 50%,#ffcb3a 92%);-webkit-background-clip:text;background-clip:text}
/* 能力の3つは羊皮紙・総合力は木の板(戦いの画面と同じ絵) */
.bqlu ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));opacity:0;border:8px solid transparent;border-width:6px 9px 5px;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 26 fill/12px;color:#302215}
.bqlu li{opacity:0;padding:.1em .5em;min-width:0;white-space:nowrap;line-height:1.1}.bqlu li+li{border-left:1px solid #a98a58}
.bqlu li span{display:flex;justify-content:space-between;gap:.2em;font-size:var(--st);font-weight:800;color:#5b4527}.bqlu li b{display:block;margin-top:.05em;font-size:calc(var(--st)*1.75);font-weight:900;line-height:1.05}
.bqlu li em{font-size:1.15em;font-style:normal;font-weight:900;color:#b3260c}
.bqlu .fo{display:flex;align-items:center;gap:.45em;margin-top:2px;padding:0 .3em;opacity:0;border:solid transparent;border-width:5px 9px 5px;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 26 fill/12px;font-size:var(--st);font-weight:800;line-height:1;white-space:nowrap;color:#fff0d2;transform-origin:50% 60%}
.bqlu .fo s{margin-left:auto;font-size:1.3em;text-decoration:none}.bqlu .fo i{width:1em;height:1em;margin:0 -.1em;background:#ff9d12;clip-path:polygon(0 30%,48% 30%,48% 0,100% 50%,48% 100%,48% 70%,0 70%)}
.bqlu .fo b{font:900 calc(var(--st)*2.3)/1 BqImpactDigits,'Arial Black',sans-serif;color:#ffe14a;-webkit-text-stroke:.1em #2a0c06;paint-order:stroke}.bqlu .fo em{font-style:normal;font-weight:900;font-size:1.45em;color:#8dff9a}
/* 前半: 経験値。名前・Lv・ゲージ・次の Lv までを、羊皮紙の札に */
.bqlu .xp{position:absolute;z-index:3;left:0;right:0;top:calc(4cqh + var(--mh-sa-top,0px));display:grid;justify-items:center;gap:4px}
.bqlu .xp p{display:flex;align-items:center;gap:.1em;font:900 var(--xp)/.8 BqImpactDigits,'Arial Black',sans-serif;color:#ffe14a;-webkit-text-stroke:.1em #2a0c06;paint-order:stroke;white-space:nowrap}.bqlu .xp b{font-weight:900}
.bqlu .xp span{font:900 .5em/1 var(--bq-serif);color:#fff6df;-webkit-text-stroke:.14em #2a0c06;margin-right:.3em}.bqlu .xp .lvg{height:.72em}
.bqlu .xp small{font:900 calc(var(--xp)*.27)/1.2 var(--bq-serif);color:#fff0d2;padding:0 10px;border:solid transparent;border-width:4px 8px;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 26 fill/12px;white-space:nowrap}
.bqlu .ga.n1 .tx{margin:0 4cqw}.bqlu .ga .tx{padding:0!important;border:solid transparent;border-width:7px 11px 6px;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 26 fill/14px;color:#302215}
.bqlu .ga .nm{position:static!important;display:flex;justify-content:space-between;align-items:baseline;gap:.4em;max-width:none;padding:0;text-align:left!important;-webkit-text-stroke:0;font-size:var(--gn)}
.bqlu .ga .nm span{display:inline-flex;align-items:center;font:900 2em/.8 BqImpactDigits,'Arial Black',sans-serif;color:#ffe14a;-webkit-text-stroke:.14em #2a0c06;paint-order:stroke}.bqlu .ga .nm .lvg{height:.62em;margin-right:.08em;align-self:flex-end}
.bqlu .bar{position:relative;height:var(--gb);margin:3px 0;border-radius:2px;overflow:hidden;background:#3a2414;border:solid transparent;border-width:0 1px;box-shadow:0 0 0 1px #6b4a28}
.bqlu .bar i{position:absolute;inset:0;background:linear-gradient(#fff6b8 0 14%,#ffd23fcc 15% 48%,#ff9d1266 50%,#ff9d1200),url('images/ui/beat-quest-battle/battle-gauge-guts.png') 50% 50%/104% 130%;transform-origin:0 50%}
.bqlu .bar s{position:absolute;inset:0}.bqlu .bar u{position:absolute;left:-26px;top:0;bottom:0;width:28px;opacity:0;background:linear-gradient(90deg,#fff3b000,#fff8d8)}
.bqlu .left{font-size:var(--gl);font-weight:800;line-height:1.2;text-align:right;white-space:nowrap}.bqlu .left b{font-size:1.3em;font-weight:900}
.bqlu .lay{--xp:min(88cqw / var(--xe,6),60px);--gn:clamp(13px,4.4cqw,18px);--gb:16px;--gl:clamp(11px,3.3cqw,14px)}.bqlu .lay.n1{--gn:20px;--gb:18px;--gl:14px}
/* 縦: 1体は大きく上・数字は下。2〜3体は横に長い行を縦に並べる */
.bqlu .ttl{left:7cqw;right:7cqw;top:calc(4cqh + var(--mh-sa-top,0px))}
.bqlu .list{left:0;right:0;top:calc(4cqh + 21cqw + var(--mh-sa-top,0px));bottom:calc(3cqh + var(--mh-sa-bottom,0px));gap:1.5cqh}
.bqlu .n1{--nm:20px;--lv:min(90cqw / var(--em),17cqh);--st:clamp(13px,2cqh,17px)}
.bqlu .n1 .u{display:grid;grid-template-rows:minmax(0,1fr) auto}.bqlu .n1 .art{margin:0 4cqw} /* 喜んで傾く時も、尻尾と武器の先が画面の端で切れない余裕 */.bqlu .n1 .tx{padding:1cqh 5cqw 0}.bqlu .n1 .nm{text-align:center}.bqlu .n1 .lv{justify-content:center}.bqlu .n1 ul{margin-top:1.6cqh}
.bqlu :is(.n2,.n3){--nm:14px;--lv:min(51cqw / var(--em),10cqh);--st:clamp(10px,2.9cqw,13px)}.bqlu :is(.n2,.n3) li{padding-inline:.35em}.bqlu :is(.n2,.n3) li em{letter-spacing:-.04em;font-size:1.05em}
.bqlu :is(.n2,.n3) .u{display:grid;grid-template-columns:45cqw minmax(0,1fr);align-items:center;padding-right:3cqw}.bqlu :is(.n2,.n3) .art{height:100%}.bqlu :is(.n2,.n3) .art :is(img,canvas){inset:0 10%;width:80%!important} /* 跳ねて大きくなる時も、武器が画面の端で切れない幅 */.bqlu :is(.n2,.n3) ul{margin-top:6px}
.bqlu .n2 .list{grid-template-rows:repeat(2,minmax(0,1fr))}.bqlu .n3 .list{grid-template-rows:repeat(3,minmax(0,1fr))}
/* 横: 1体は左に大きく・右に字。2〜3体は横に並べる */
@container bqlu (min-aspect-ratio:1/1){
.bqlu .lay{--xp:min(60cqw / var(--xe,6),17cqh);--gn:min(3.9cqh,16px);--gb:min(4.4cqh,18px);--gl:min(3.4cqh,14px)}.bqlu .lay.n1{--xp:min(47cqw / var(--xe,6),22cqh);--gn:min(6cqh,24px);--gb:min(5cqh,20px);--gl:min(4.2cqh,17px)}
.bqlu .xp{top:1.5cqh;grid-auto-flow:column;justify-content:center;align-items:center;gap:14px}.bqlu .n1 .xp{left:48cqw;right:4cqw;top:14cqh;grid-auto-flow:row}.bqlu .ga.n1 .tx{align-self:center;margin:30cqh 0 0}.bqlu .ga:is(.n2,.n3) .list{bottom:3cqh}
.bqlu .list{left:calc(2cqw + var(--mh-sa-left,0px));right:calc(2cqw + var(--mh-sa-right,0px))}
.bqlu .n1{--nm:min(5.6cqh,22px);--lv:min(43cqw / var(--em),36cqh);--st:min(4.2cqh,17px)}
.bqlu .n1 .ttl{left:50cqw;right:7cqw;top:5cqh}.bqlu .n1 .list{top:4cqh;bottom:5cqh}.bqlu .n1 .u{grid-template:minmax(0,1fr) / 46cqw minmax(0,1fr)}.bqlu .n1 .art{margin:9cqh 0 0}.bqlu .n1 .tx{align-self:end;padding:0 3cqw 0 1cqw}.bqlu .up.n1 .art{margin-bottom:8cqh}.bqlu .up.n1 .nm{position:absolute;left:-46cqw;bottom:0;width:46cqw;text-align:center} /* 名前は、題字の翼に隠れないように、縦と同じくモンスターの足もとへ */.bqlu .n1 .lv{justify-content:flex-start}.bqlu .n1 ul{margin-top:2.5cqh}
.bqlu :is(.n2,.n3){--nm:min(4.2cqh,16px);--lv:min(30cqw / var(--em),20cqh);--st:min(3.4cqh,13px)}
.bqlu :is(.n2,.n3) .ttl{left:35.5cqw;right:35.5cqw;top:2cqh}.bqlu :is(.n2,.n3) .list{top:16cqh;bottom:2.5cqh;gap:1.4cqw}.bqlu .n2 .list{left:14cqw;right:14cqw}
.bqlu .n2 .list{grid-template:minmax(0,1fr) / repeat(2,minmax(0,1fr))}.bqlu .n3 .list{grid-template:minmax(0,1fr) / repeat(3,minmax(0,1fr))}
.bqlu :is(.n2,.n3) .u{grid-template:minmax(0,1fr) auto / minmax(0,1fr);align-items:stretch;padding:0}.bqlu :is(.n2,.n3) .tx{padding:0;justify-self:center;width:100%}.bqlu :is(.n2,.n3) .lvs{position:relative;width:max-content;margin:0 auto}.bqlu :is(.n2,.n3) .nm{position:absolute;left:0;top:-.1em;font-size:var(--nm)}.bqlu :is(.n2,.n3) ul{margin-top:1.6cqh}
}
`;
