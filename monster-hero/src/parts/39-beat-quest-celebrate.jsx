// ビートクエストのお祝いの見せ場(番号22・社長 r1226-728「もやを消して組み込む」)。どの画面からも呼べる共通の部品
//   beatQuestCelItem({ tier, art, name })  … 装備を手に入れた時。tier = N ふつう・U レア・R エピック・L 伝説。art は絵の部品(React)。閉じたら終わる約束を返す
//   beatQuestCelChest({ tier, onOpen })    … 宝箱(閉 → すきま → 開)。ふたが開いて中身が飛び出す時に onOpen を呼ぶ。返す物の .stop() で、すぐ片づく
//   beatQuestCelPlate(el, name) / beatQuestCelPlateIn(node, at, fast) … 属性ごとの枠に、ボスの名前を立体の字で入れる(DOM)。React からは <BeatQuestCelPlate el name at />
//   beatQuestCelBits(host, now)            … 舞う物を描く1枚の canvas
// 見せるだけ。手に入れる計算・保存には触れない。絵は tools/mode/art/beat-quest-celebrate.py でもやを消して縮めた物。canvas の filter は使わない
// 段階が上がるほど長く派手に。段階ごとに動きの組み立てそのものを変える(同じ動きの大小にしない)
const BEAT_QUEST_CEL_ART = Object.freeze({
  ring: { N: 'images/fx/celebrate/ring-common.webp', U: 'images/fx/celebrate/ring-rare.webp', R: 'images/fx/celebrate/ring-epic.webp', L: 'images/fx/celebrate/ring-legend.webp' },
  rays: { N: 'images/fx/celebrate/rays-common.webp', U: 'images/fx/celebrate/rays-rare.webp', R: 'images/fx/celebrate/rays-epic.webp', L: 'images/fx/celebrate/rays-legend.webp' },
  frame: { N: 'images/fx/celebrate/frame-common.webp', U: 'images/fx/celebrate/frame-rare.webp', R: 'images/fx/celebrate/frame-epic.webp', L: 'images/fx/celebrate/frame-legend.webp' },
  stand: { N: 'images/fx/celebrate/stand-wood.webp', U: 'images/fx/celebrate/stand-stone.webp', R: 'images/fx/celebrate/stand-gem.webp', L: 'images/fx/celebrate/stand-gem.webp' },
  chest: {
    N: ['images/fx/celebrate/chest-common-closed.webp', 'images/fx/celebrate/chest-common-ajar.webp', 'images/fx/celebrate/chest-common-open.webp'],
    U: ['images/fx/celebrate/chest-rare-closed.webp', 'images/fx/celebrate/chest-rare-ajar.webp', 'images/fx/celebrate/chest-rare-open.webp'],
    R: ['images/fx/celebrate/chest-epic-closed.webp', 'images/fx/celebrate/chest-epic-ajar.webp', 'images/fx/celebrate/chest-epic-open.webp'],
    L: ['images/fx/celebrate/chest-legend-closed.webp', 'images/fx/celebrate/chest-legend-ajar.webp', 'images/fx/celebrate/chest-legend-open.webp'],
  },
  bit: { gold: 'images/fx/celebrate/float-gold.webp', feather: 'images/fx/celebrate/float-feather.webp', star: 'images/fx/celebrate/float-star.webp', red: 'images/fx/celebrate/float-red.webp', blue: 'images/fx/celebrate/float-blue.webp', pink: 'images/fx/celebrate/float-pink.webp' },
  wreath: 'images/fx/celebrate/record-wreath.webp', crown: 'images/fx/celebrate/record-crown.webp',
  boss: { fire: 'images/fx/celebrate/boss-fire.webp', water: 'images/fx/celebrate/boss-water.webp', wind: 'images/fx/celebrate/boss-wind.webp', earth: 'images/fx/celebrate/boss-earth.webp', light: 'images/fx/celebrate/boss-light.webp', dark: 'images/fx/celebrate/boss-dark.webp' },
});
// 時刻(ms)。hit … 品が現れる・frame … 枠がはまる・name … 名前の1字目・rest … ここから先は、押すと閉じる・end … ひとりでに閉じ始める
const BEAT_QUEST_CEL_ITEM_T = Object.freeze({
  N: { hit: 170, frame: 330, name: 300, rest: 520, end: 1050 },
  U: { hit: 430, frame: 660, name: 700, rest: 980, end: 1750 },
  R: { hit: 960, frame: 1330, name: 1420, rest: 1780, end: 2900 },
  L: { hit: 1760, frame: 2230, name: 2420, rest: 2950, end: 4700 },
});
// land … 箱が着く・shake … 中から動く(何回か)・ajar … すきま・shut … 伝説だけ、いちど閉じ返す・open … 開く・end … 片づく
const BEAT_QUEST_CEL_CHEST_T = Object.freeze({
  N: { land: 190, shake: [], ajar: 380, open: 520, end: 980 },
  U: { land: 210, shake: [420], ajar: 700, open: 940, end: 1500 },
  R: { land: 240, shake: [470, 760], ajar: 1080, open: 1480, end: 2150 },
  L: { land: 280, shake: [560, 860, 1100], ajar: 1370, shut: 1690, open: 2080, end: 3050 },
});
// 音 [どの時刻に, ずれ ms, 音, 大きさ dB]。音の立ち上がりまでの間は測ってあり、ずれに入れてある(se-mb-p-gather-l は鳴り始めから1021ms(当たりの直前を、しんとさせる)・se-su-grand は835ms で山が来る)
const BEAT_QUEST_CEL_SE = Object.freeze({
  item: {
    N: [['hit', 0, 'mb-p-pop', -3], ['name', 0, 'bit-note', -4]],
    U: [['', 60, 'mb-p-whirl', -8], ['hit', 0, 'mb-p-ice-hit', -3], ['frame', 0, 'mb-p-reel-stop', -2], ['name', 0, 'crit-ring', -9]],
    R: [['', 0, 'su-gather', -6], ['hit', -640, 'mb-p-whirl', -5], ['hit', 0, 'mb-p-pillar', 0], ['hit', 10, 'low-2', -4], ['frame', 0, 'mb-p-clang', -4], ['name', 0, 'su-success', 0], ['name', 200, 'mb-p-sparkle', 0]],
    L: [['', 140, 's-taiko', -9], ['', 640, 's-taiko', -6], ['', 1040, 's-taiko', -3], ['hit', -1150, 'mb-p-gather-l', 0], ['hit', 0, 'boss-slam', 0], ['hit', 0, 'low-3', -3], ['hit', 10, 'ko-shatter', -7], ['frame', 0, 'mb-p-clang', -1], ['name', -760, 'su-grand', -1], ['name', 420, 'xmas-love-shimmer', -3]],
  },
  chest: {
    N: [['land', 0, 'mb-p-box-put', -2], ['open', 0, 'mb-p-lid', -3], ['open', 20, 'mb-p-coins', -5]],
    U: [['land', 0, 'mb-p-thud', -2], ['shake', 0, 'mb-p-rattle', -1], ['ajar', 0, 'mb-p-key', 0], ['open', 0, 'mb-p-lid', -1], ['open', 10, 'mb-p-ice-hit', -8], ['open', 20, 'mb-p-coins', -3]],
    R: [['land', 0, 'mb-p-thud-l', -2], ['shake', 0, 'mb-p-rattle', 1], ['ajar', 0, 'mb-p-key', 1], ['ajar', 30, 'mb-p-light-on', 0], ['open', -610, 'mb-p-gather', 0], ['open', 0, 'mb-p-pillar', -1], ['open', 0, 'mb-p-lid', 0], ['open', 30, 'mb-p-coins', -1], ['open', 90, 'su-success', -2]],
    L: [['land', 0, 'mb-p-thud-l', 1], ['land', 0, 'low-2', -3], ['shake', 0, 'mb-p-rattle', 3], ['shake', 0, 'low-1', -5], ['ajar', 0, 'mb-p-key', 2], ['ajar', 20, 'mb-p-light-on', 2], ['shut', 0, 'mb-p-lid', 2], ['shut', 0, 'mb-p-thud', 0], ['open', 0, 'boss-slam', 0], ['open', 0, 'mb-p-pillar', 0], ['open', 0, 'low-3', -4], ['open', 40, 'mb-p-coins', 2], ['open', -200, 'su-great', 1], ['open', 260, 'xmas-love-shimmer', -4]],
  },
});
const beatQuestCelFile = (n) => (/^(su|xmas)-/.test(n) ? `audio/se-${n}.mp3` : beatQuestSeFile(n));
const beatQuestCelSe = (n, db) => { try { if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') void Audio_.fgPlaySeFile(beatQuestCelFile(n), { db: db + BEAT_QUEST_SE.master, now: true, wanted: beatQuestSeSoon() }); } catch (_) { /* 鳴らなくても進む */ } };
const BEAT_QUEST_CEL_PIC = new Map(); // 絵の控え。場面が終わったら手放す(古い端末で持ち続けない)
const beatQuestCelPic = (src) => { let i = BEAT_QUEST_CEL_PIC.get(src); if (!i) { i = new Image(); i.decoding = 'async'; i.src = src; if (i.decode) i.ready = i.decode().then(() => { i.fine = true; }, () => {}); else i.ready = Promise.resolve(); BEAT_QUEST_CEL_PIC.set(src, i); i.onerror = () => { if (BEAT_QUEST_CEL_PIC.get(src) === i) BEAT_QUEST_CEL_PIC.delete(src); }; /* 読めなかった物は、次に使う時に読み直す */ } return i; };
// 場面で使う絵の並び。その段階に要る物だけ読む
const BEAT_QUEST_CEL_BITS = Object.freeze({ item: { N: [], U: ['blue'], R: ['pink'], L: ['gold', 'star', 'feather'] }, chest: { N: ['gold'], U: ['gold'], R: ['gold', 'pink'], L: ['gold', 'star', 'red'] } });
const beatQuestCelArts = (what, tier) => { const A = BEAT_QUEST_CEL_ART; return [...(what === 'chest' ? [...A.chest[tier], A.rays[tier]] : ['ring', 'rays', 'frame', 'stand'].map((k) => A[k][tier])), ...BEAT_QUEST_CEL_BITS[what][tier].map((k) => A.bit[k])]; };
const beatQuestCelWarm = (what, tier) => { try { if (beatQuestLvupMode() === 'still' || !BEAT_QUEST_CEL_ITEM_T[tier]) return; beatQuestCelArts(what, tier).forEach(beatQuestCelPic); if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.preloadSE === 'function') new Set(BEAT_QUEST_CEL_SE[what][tier].map((x) => x[2])).forEach((n) => { const f = beatQuestCelFile(n); if (/^(su|xmas)-/.test(n)) beatQuestSeTame(f); /* 戦いの音と一緒に手放す */ Audio_.preloadSE(f); }); } catch (_) { /* 先に読めないだけ */ } };

// ---- 舞う物。1つずつの場所は「出てからの時間」だけで決まる(飛ばしても、コマが落ちても、行き先が変わらない) ----
const beatQuestCelRnd = (seed) => { let s = seed * 7919 + 13; return () => { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; };
const BEAT_QUEST_CEL_DUST = '176,150,112'; // 土ぼこり。芯を光らせない
const BEAT_QUEST_CEL_DOT = new Map(); // 光の粒の下絵(色ごとに1枚)
const beatQuestCelDot = (c) => { let d = BEAT_QUEST_CEL_DOT.get(c); if (!d) { d = document.createElement('canvas'); d.width = d.height = 48; const g = d.getContext('2d'); if (!g) return d; const q = g.createRadialGradient(24, 24, 0, 24, 24, 24), dust = c === BEAT_QUEST_CEL_DUST; q.addColorStop(0, dust ? `rgba(${c},.55)` : '#fff'); q.addColorStop(0.22, dust ? `rgba(${c},.5)` : `rgb(${c})`); q.addColorStop(0.5, `rgba(${c},.35)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(0, 0, 48, 48); BEAT_QUEST_CEL_DOT.set(c, d); } return d; };
// now … 場面の時計(ms)を返す関数。add({ pic または dot, n, at, … }) で足す
//   way 'burst' … 1点から飛び散って落ちる / 'gather' … まわりから渦を巻いて1点へ吸い込まれる / 'fall' … 上から舞い降りる / 'rise' … 下から立ちのぼる / 'orbit' … まわりを回る
const beatQuestCelBits = (host, now, cls = 'bits') => {
  const cv = document.createElement('canvas'); cv.className = cls; const W = host.clientWidth, H = host.clientHeight, k = Math.min(1.5, window.devicePixelRatio || 1, Math.sqrt(720000 / Math.max(1, W * H))); cv.width = Math.round(W * k); cv.height = Math.round(H * k); host.appendChild(cv);
  const g = cv.getContext('2d'), list = []; let seed = 1, clean = true, slow = 0, last = 0;
  return {
    cv, W, H,
    add(o) {
      const r = beatQuestCelRnd(++seed), pic = o.pic ? beatQuestCelPic(BEAT_QUEST_CEL_ART.bit[o.pic]) : null, u = Math.min(W, H), n = o.n;
      for (let i = 0; i < n; i++) {
        const a = o.dir == null ? (i + r() * 0.8) / n * Math.PI * 2 : o.dir + (r() - 0.5) * (o.wide || 1), v = u * (o.v || 1) * (0.45 + 0.75 * r());
        list.push({ way: o.way || 'burst', pic, dot: o.dot ? beatQuestCelDot(o.dot) : null, cell: Math.floor(r() * 12), at: o.at + r() * (o.over || 0), life: (o.life || 1200) * (0.75 + 0.5 * r()), a, v, x: o.x * W + (o.sx || 0) * W * (r() - 0.5), y: o.y * H + (o.sy || 0) * H * (r() - 0.5), g: u * (o.g == null ? 1.6 : o.g), drag: o.drag || 2.2, size: u * (o.size || 0.07) * (0.65 + 0.7 * r()), rot: r() * 6.3, vr: (r() - 0.5) * (o.spin == null ? 9 : o.spin), flip: r() * 6.3, vf: 3 + r() * 6, turn: o.turn || 1.6, r0: u * (o.r0 || 0.7) * (0.7 + 0.5 * r()), alpha: o.alpha || 1, sway: r() * 6.3 });
      }
    },
    draw() {
      if (!g) return; const t0 = performance.now(); if (last && t0 - last > 40 && t0 - last < 400) slow++; last = t0; const t = now(), thin = slow > 12 ? 2 : 1; let any = false; // 遅い端末では、半分だけ描く
      g.setTransform(1, 0, 0, 1, 0, 0); if (!clean) g.clearRect(0, 0, cv.width, cv.height);
      for (let i = 0; i < list.length; i += thin) {
        const p = list[i], s = (t - p.at) / 1000, L = p.life / 1000; if (s < 0 || s > L) continue; const q = s / L; let x, y, a = p.alpha, z = p.size;
        if (p.way === 'gather') { const e = q * q * q, R = p.r0 * (1 - e), w = p.a + p.turn * e; x = p.x + Math.cos(w) * R; y = p.y + Math.sin(w) * R; a *= Math.min(1, q * 5); z *= 1 - 0.7 * e; }
        else if (p.way === 'orbit') { const w = p.a + p.turn * s, R = p.r0 * (0.9 + 0.12 * Math.sin(s * 2 + p.sway)); x = p.x + Math.cos(w) * R; y = p.y + Math.sin(w) * R * 0.9; a *= Math.min(1, q * 6, (1 - q) * 4); }
        else if (p.way === 'fall') { x = p.x + Math.sin(s * 1.7 + p.sway) * p.size * 0.9; y = p.y + p.v * 0.42 * s; a *= Math.min(1, q * 8, (1 - q) * 4); }
        else if (p.way === 'rise') { x = p.x + Math.sin(s * 3 + p.sway) * p.size * 0.8; y = p.y - p.v * (s + 0.5 * s * s); a *= Math.min(1, q * 8, (1 - q) * 2.2); z *= 1 - 0.55 * q; }
        else { const d = (1 - Math.exp(-p.drag * s)) / p.drag; x = p.x + Math.cos(p.a) * p.v * d * 2.2; y = p.y + Math.sin(p.a) * p.v * d * 2.2 + p.g * s * s * 0.5; a *= Math.min(1, (1 - q) * 4); }
        if (a <= 0.01) continue; any = true; const c = Math.cos(p.rot + p.vr * s) * k, d = Math.sin(p.rot + p.vr * s) * k, f = p.dot ? 1 : Math.cos(p.flip + p.vf * s) * 0.42 + 0.58; g.globalAlpha = a; g.setTransform(c * f, d * f, -d, c, x * k, y * k);
        if (p.dot) g.drawImage(p.dot, -z / 2, -z / 2, z, z); else if (p.pic.fine) { const w = p.pic.naturalWidth / 4, h = p.pic.naturalHeight / 3; g.drawImage(p.pic, (p.cell % 4) * w, Math.floor(p.cell / 4) * h, w, h, -z / 2, -z * h / w / 2, z, z * h / w); }
      }
      clean = !any;
    },
  };
};

// ---- 立体の字。奥行きの段を下に重ね、面は上が明るい2色。字は1つずつ動かせる ----
const beatQuestCelWord = (text, tag = 'b') => { const w = document.createElement(tag); w.className = 'bqw'; const T = Array.from(String(text)); w.style.setProperty('--n', Math.max(1, T.reduce((n, c) => n + (c > '\u2fff' ? 1 : 0.6), 0))); T.forEach((c) => { const u = document.createElement('u'); u.setAttribute('data-c', c); w.appendChild(u); }); const f = document.createElement('i'); f.className = 'fc'; T.forEach((c) => { const u = document.createElement('u'); u.textContent = c; f.appendChild(u); }); w.appendChild(f); return w; };
// 1字ずつ上から落ちて来る。play(節, 動き, 長さ, { at }) は場面の側の物。drop … 落ち始めの大きさ
const beatQuestCelWordIn = (w, play, at, { gap = 45, ms = 210, drop = 2.3 } = {}) => { const back = [...w.children].filter((x) => x.tagName === 'U'), face = [...w.querySelectorAll('.fc>u')]; [back, face].forEach((L) => L.forEach((u, i) => play(u, [{ opacity: 0, transform: `translateY(-.5em) scale(${drop})` }, { opacity: 1, transform: 'scale(1.08,.88)', offset: 0.62 }, { opacity: 1, transform: 'none' }], ms, { at: at + i * gap, ease: 'cubic-bezier(.3,.6,.4,1)' }))); };
const BEAT_QUEST_CEL_WORD_CSS = `
.bqw{position:relative;display:inline-block;isolation:isolate;white-space:nowrap;font-family:var(--bq-serif,"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif);font-weight:900;line-height:1.16;letter-spacing:.01em;--f1:#fffdf0;--f2:#ffd766;--f3:#e08a1c;--e:#3b1505;--sd:#8a3d0a}
.bqw u{display:inline-block;text-decoration:none;white-space:pre}
.bqw>u::before{content:attr(data-c);color:var(--e);-webkit-text-stroke:.2em var(--e);paint-order:stroke;text-shadow:0 .035em 0 var(--sd),0 .07em 0 var(--sd),0 .105em 0 var(--sd),0 .14em 0 var(--e),0 .17em 0 var(--e),0 .24em .1em #000a}
.bqw>.fc{position:absolute;inset:0;font-style:normal}
.bqw>.fc u{color:transparent;background:linear-gradient(var(--f1) 18%,var(--f2) 52%,var(--f3) 54%,var(--f2) 88%);-webkit-background-clip:text;background-clip:text}
`;
// ---- ボスの名前の枠。両端の飾りと、あいだの2本の線を分けて、どの幅でも飾りの形を保つ。左右の半分ずつが、両側から来て合わさる ----
//   cap … 飾りの幅(絵の px・1200x270)
const BEAT_QUEST_CEL_EL = Object.freeze({
  fire: { cap: 334, f: ['#fff6cf', '#ffb03a', '#e2461a'], e: '#3a0708', s: '#8f1d10', dot: '255,122,40', glow: '#ff6a2a' },
  water: { cap: 366, f: ['#f4fdff', '#7fd8ff', '#2a86e6'], e: '#06183f', s: '#14479a', dot: '90,190,255', glow: '#3a9bff' },
  wind: { cap: 372, f: ['#fbfff0', '#b7f08a', '#3aa85a'], e: '#06281a', s: '#14663a', dot: '150,240,150', glow: '#58d47a' },
  earth: { cap: 320, f: ['#fff8dc', '#f3c066', '#b06a1e'], e: '#2b1405', s: '#6e3a10', dot: '255,190,90', glow: '#e0973a' },
  light: { cap: 326, f: ['#ffffff', '#ffe98c', '#e8a92a'], e: '#4a2a04', s: '#a06a10', dot: '255,236,150', glow: '#ffe28a' },
  dark: { cap: 366, f: ['#fdf0ff', '#d79bff', '#7a35d0'], e: '#16052c', s: '#46158a', dot: '180,90,255', glow: '#9a4dff' },
});
const beatQuestCelElOf = (foe) => { const el = (foe && (foe.el || (typeof beatQuestElOf === 'function' ? beatQuestElOf(foe.sp) : ''))) || 'dark'; return BEAT_QUEST_CEL_EL[el] ? el : 'dark'; };
const beatQuestCelPlate = (el, name, tag = 'p') => {
  const E = BEAT_QUEST_CEL_EL[el] || BEAT_QUEST_CEL_EL.dark, p = document.createElement(tag); p.className = 'bqpl'; p.setAttribute('data-beat-quest-boss-plate', el);
  const vars = { '--pl': `url('${BEAT_QUEST_CEL_ART.boss[el] || BEAT_QUEST_CEL_ART.boss.dark}')`, '--cap': E.cap, '--f1': E.f[0], '--f2': E.f[1], '--f3': E.f[2], '--e': E.e, '--sd': E.s }; Object.entries(vars).forEach(([k, v]) => p.style.setProperty(k, v));
  for (const c of ['l', 'r']) { const h = document.createElement('i'); h.className = `h ${c}`; h.style.borderImageSlice = c === 'l' ? `0 600 0 ${E.cap} fill` : `0 ${E.cap} 0 600 fill`; p.appendChild(h); }
  p.appendChild(beatQuestCelWord('ボス', 'small')); p.appendChild(beatQuestCelWord(name)); return p;
};
// 枠が閉じて、名前が打ち込まれる。at … 枠が合わさる時刻。play は (節, 動き, 長さ, { at, ease })
const beatQuestCelPlateIn = (p, play, at) => {
  p.querySelectorAll('.h').forEach((h, i) => { const d = i ? 1 : -1; play(h, [{ opacity: 0, transform: `translateX(${d * 105}%)` }, { opacity: 1, transform: `translateX(${d * 60}%)`, offset: 0.3 }, { opacity: 1, transform: `translateX(${-d * 2}%)`, offset: 0.76 }, { opacity: 1, transform: `translateX(${d * 1.2}%)`, offset: 0.88 }, { opacity: 1, transform: 'none' }], 300, { at: at - 228, ease: 'linear' }); });
  const [s, b] = p.querySelectorAll('.bqw'); beatQuestCelWordIn(b, play, at + 30, { gap: 34, ms: 200 }); beatQuestCelWordIn(s, play, at + 90 + b.querySelectorAll('.fc>u').length * 34, { gap: 40, ms: 160, drop: 1.7 });
};
const BEAT_QUEST_CEL_PLATE_CSS = `${BEAT_QUEST_CEL_WORD_CSS}
.bqpl.bqpl{position:absolute;left:-11%;right:-11%;height:var(--ph,29cqw);margin:0;padding:0;border:0;background:none;text-align:center}
.bqpl .h{position:absolute;top:0;bottom:0;width:50.1%;box-sizing:border-box;border:0 solid transparent;border-image-source:var(--pl);border-image-repeat:stretch}
.bqpl .h.l{left:0;border-left-width:calc(var(--ph,29cqw)*var(--cap)/270);border-image-width:0 0 0 calc(var(--ph,29cqw)*var(--cap)/270)}
.bqpl .h.r{right:0;border-right-width:calc(var(--ph,29cqw)*var(--cap)/270);border-image-width:0 calc(var(--ph,29cqw)*var(--cap)/270) 0 0}
.bqpl>b.bqw{position:absolute;left:50%;top:51.5%;transform:translate(-50%,-50%);font-size:min(calc(var(--ph,29cqw)*.44),calc(69cqw/var(--n)))}
.bqpl>small.bqw{position:absolute;left:50%;top:5%;transform:translate(-50%,-50%);font-size:max(15px,calc(var(--ph,29cqw)*.2));letter-spacing:.16em;--f1:#fff;--f2:#ffe9b8;--f3:#e2b25a}
`;
// 画面の部品から使う形。at … 枠が合わさるまでの ms
const BeatQuestCelPlate = ({ el, name, at = 260 }) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => { const box = ref.current; if (!box) return undefined; const p = beatQuestCelPlate(el, name, 'span'); box.replaceChildren(p); const A = [], still = beatQuestLvupMode() === 'still'; if (!still) beatQuestCelPlateIn(p, (n, k, ms, o) => A.push(n.animate(k, { duration: ms, delay: o.at, easing: o.ease || 'linear', fill: 'both' })), at); return () => A.forEach((a) => a.cancel()); }, [el, name]);
  return <><style>{BEAT_QUEST_CEL_PLATE_CSS}</style><span ref={ref} style={{ display: 'contents' }} /></>;
};
// ボスの登場で、属性ごとに違う物が舞う。at … ボスが現れる時刻・close … 枠が合わさる時刻
const beatQuestCelElBits = (bits, el, at, close) => {
  const E = BEAT_QUEST_CEL_EL[el] || BEAT_QUEST_CEL_EL.dark, dot = E.dot, X = 0.5, Y = 0.62;
  if (el === 'fire') { bits.add({ dot, way: 'rise', n: 26, at: at - 380, over: 1500, x: X, sx: 1.05, y: 0.8, v: 0.5, size: 0.075, life: 1100 }); bits.add({ dot, n: 22, at, x: X, y: Y, dir: -Math.PI / 2, wide: 2.6, v: 1.1, g: 0.5, size: 0.09, life: 800 }); }
  else if (el === 'water') { for (const s of [-1, 1]) bits.add({ dot, n: 20, at, x: X + s * 0.18, y: 0.72, dir: -Math.PI / 2 + s * 0.35, wide: 0.9, v: 1.7, g: 3.4, size: 0.06, life: 1100 }); bits.add({ dot, n: 14, at: close, x: X, sx: 0.9, y: 0.75, dir: -Math.PI / 2, wide: 0.6, v: 0.8, g: 2.6, size: 0.05, life: 800 }); }
  else if (el === 'wind') { bits.add({ pic: 'feather', way: 'orbit', n: 14, at: at - 300, over: 300, x: X, y: 0.45, r0: 0.62, turn: 3.4, size: 0.1, life: 1700 }); bits.add({ dot, way: 'orbit', n: 12, at: at - 300, over: 400, x: X, y: 0.45, r0: 0.5, turn: 5, size: 0.04, life: 1500 }); }
  else if (el === 'earth') { bits.add({ pic: 'gold', n: 20, at, x: X, sx: 0.7, y: 0.72, dir: -Math.PI / 2, wide: 1.3, v: 1.5, g: 3.6, size: 0.08, life: 1100 }); bits.add({ dot: BEAT_QUEST_CEL_DUST, n: 18, at, x: X, sx: 0.8, y: 0.72, dir: -Math.PI / 2, wide: 3, v: 0.5, g: -0.1, size: 0.16, life: 900, alpha: 0.6 }); }
  else if (el === 'light') { bits.add({ pic: 'feather', way: 'fall', n: 10, at: at - 100, over: 700, x: X, sx: 1, y: 0.05, v: 0.7, size: 0.11, life: 1800 }); bits.add({ pic: 'star', n: 16, at, x: X, y: 0.42, v: 1, g: 0.4, size: 0.06, life: 1100 }); }
  else { bits.add({ dot, way: 'gather', n: 26, at: at - 640, over: 160, x: X, y: 0.45, r0: 0.95, turn: 2.4, size: 0.12, life: 600 }); bits.add({ dot, way: 'rise', n: 18, at, over: 900, x: X, sx: 0.9, y: 0.78, v: 0.26, size: 0.16, life: 1300, alpha: 0.7 }); }
};

// ---- 場面の土台(クラス名に ring・shadow を使わない。共通のCSSの青いふちが付く)。時計は1本で、動き・音・舞う物の全部がこれを見る。seek で先へ飛ばせる ----
const BEAT_QUEST_CEL_CSS = `${BEAT_QUEST_CEL_WORD_CSS}
.bqcl{position:absolute;inset:0;z-index:40980;overflow:hidden;container:bqcl / size;touch-action:none;pointer-events:auto;--s:min(82cqw,45cqh)}
.bqcl i,.bqcl u{font-style:normal;text-decoration:none}
.bqcl :is(.dk,.fl,.shk,.bits){position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.bqcl .dk{background:radial-gradient(90% 62% at 50% 42%,var(--bg1) 0,var(--bg2) 58%,#04020a);opacity:0}.bqcl .fl{background:#fffdf2;opacity:0}
.bqcl .st{position:absolute;left:50%;top:40%;width:0;height:0}
.bqcl .c{position:absolute;opacity:0;--w:1;width:calc(var(--s)*var(--w));height:calc(var(--s)*var(--w));left:calc(var(--s)*var(--w)/-2);top:calc(var(--s)*var(--w)/-2)}
.bqcl .c>img,.bqcl .c>div>img{position:absolute;inset:0;width:100%;height:100%;max-width:none;object-fit:contain}
.bqcl .rays{--w:1.75}.bqcl .hoop,.bqcl .wave{--w:1.3}.bqcl .frame{--w:1.02}.bqcl .stand{--w:.62;height:calc(var(--s)*.413);top:calc(var(--s)*.40)}
.bqcl .item{--w:.62}.bqcl .item>div{position:absolute;inset:0;filter:drop-shadow(0 0 2px #2a1204) drop-shadow(0 5px 5px #1a0a02b0)}.bqcl .item>div>*{display:block;width:100%!important;height:100%!important;object-fit:contain}
.bqcl .nmb{position:absolute;left:0;right:0;top:calc(40% + var(--s)*.80);display:flex;flex-direction:column;align-items:center;gap:2px;text-align:center}
.bqcl .nmb .rr{font-size:min(6.4cqw,27px);letter-spacing:.14em}.bqcl .nmb b.bqw{font-size:min(12.4cqw,54px,calc(88cqw/var(--n)))}
.bqcl.tN{--bg1:#4a3a26d0;--bg2:#1b130bd8}.bqcl.tU{--bg1:#1c4478e0;--bg2:#0a1734e6}.bqcl.tR{--bg1:#4b1d7ae6;--bg2:#1c0836ec}.bqcl.tL{--bg1:#6a3a08f0;--bg2:#1f0c04f4}
.bqcl.tN .bqw{--f1:#fff;--f2:#efe4cf;--f3:#b99c74;--e:#2a1a0d;--sd:#6d4d2b}.bqcl.tU .bqw{--f1:#f2fcff;--f2:#8fdcff;--f3:#2f8bea;--e:#07163a;--sd:#174a9c}.bqcl.tR .bqw{--f1:#fff3ff;--f2:#e2a4ff;--f3:#9a3fe0;--e:#1d0638;--sd:#5a1c96}
.bqcl .bx{position:absolute;left:50%;top:58%;width:0;height:0;--s:min(96cqw,47cqh)}.bqcl .bx .c{transform-origin:50% 82%}.bqcl .bx .rays{--w:2;top:calc(var(--s)*-1.12);transform-origin:50% 50%}.bqcl .bx .sh{--w:.9;height:calc(var(--s)*.16);top:calc(var(--s)*.29);border-radius:50%;background:radial-gradient(50% 50%,#000c,#0000)}
.bqcl .bx .leak{--w:1.3;height:calc(var(--s)*.6);top:calc(var(--s)*-.36);background:radial-gradient(50% 50%,#fffbe2,#ffe07acc 22%,#ffb02a66 44%,#ffb02a00 70%)}
.bqcl.record .st{top:42%;--s:min(94cqw,52cqh)}.bqcl.record .nmb{top:calc(42% + min(94cqw,52cqh)*.36)}.bqcl .wr{--w:.5;height:var(--s);top:calc(var(--s)*-.5);left:calc(var(--s)*-.5);background:0 50%/200% auto no-repeat;transform-origin:100% 74%}.bqcl .wr.r{left:0;background-position:100% 50%;transform-origin:0 74%}
.bqcl .crown{--w:.4;top:calc(var(--s)*-.5);transform-origin:50% 76%}.bqcl .nu{position:absolute;left:-50cqw;width:100cqw;top:calc(var(--s)*-.13);text-align:center;opacity:0}.bqcl.record .nu b.bqw{font-size:min(calc(var(--s)*.17),calc(var(--s)*.62/var(--n)))}.bqcl.record .nmb b.bqw{font-size:min(9.6cqw,42px,calc(84cqw/var(--n)))}
@container bqcl (min-aspect-ratio:1/1){.bqcl.record .st{top:40%;--s:min(60cqw,78cqh)}.bqcl.record .nmb{top:78%}.bqcl.record .nmb b.bqw{font-size:min(5.6cqw,10.5cqh)}.bqcl .st{--s:min(40cqw,54cqh);top:34%}.bqcl .nmb{--s:min(40cqw,54cqh);top:calc(34% + var(--s)*.79)}.bqcl .nmb b.bqw{font-size:min(6.4cqw,11cqh,calc(80cqw/var(--n)))}.bqcl .nmb .rr{font-size:min(3cqw,6cqh)}.bqcl .bx{--s:min(46cqw,62cqh);top:62%}}
`;
const BEAT_QUEST_CEL_LIVE = new Set(); // 出ている途中の場面。データを切り替える時に、まとめて止める(39-beat-quest-slots.jsx)
const beatQuestCelStage = (cls, tier, from = 0) => {
  const host = beatQuestCutHost(); if (!host) return null; const el = document.createElement('div'); el.className = `bqcl ${cls} t${tier}`; el.setAttribute('aria-hidden', 'true'); const css = document.createElement('style'); css.textContent = BEAT_QUEST_CEL_CSS; el.appendChild(css); host.appendChild(el);
  let base = performance.now() - from, raf = 0, bits = null, off = false; const A = [], Q = []; const now = () => performance.now() - base;
  const S = {
    el, now,
    put(c, tag = 'i', at = el) { const n = document.createElement(tag); n.className = c; at.appendChild(n); return n; },
    pic(c, src, at) { const n = S.put(c, 'i', at), i = document.createElement('img'); i.src = src; i.alt = ''; i.draggable = false; n.appendChild(i); return n; },
    play(n, k, ms, o = {}) { const a = n.animate(k, { duration: ms, delay: (o.at || 0) - from, easing: o.ease || 'linear', fill: 'both', iterations: o.round ? Infinity : 1 }); A.push(a); return a; },
    cue(at, f, late = 130) { Q.push({ at, f, late }); }, // late … これより遅れたら、もうしない(音)。Infinity なら必ずする
    bits() { return bits || (bits = beatQuestCelBits(el, now)); },
    se(list, T) { for (const [key, d, n, db] of list) for (const t of [].concat(key ? T[key] : 0)) if (Number.isFinite(t)) S.cue(t + d, () => beatQuestCelSe(n, db)); },
    seek(t) { if (now() >= t) return; base = performance.now() - t; A.forEach((a) => { try { a.currentTime = t - from; } catch (_) { /* 終わった動き */ } }); },
    go() { base = performance.now() - from; A.forEach((a) => { try { a.currentTime = 0; } catch (_) { /* 続ける */ } }); const tick = () => { if (off) return; raf = requestAnimationFrame(tick); const t = now(); for (const q of [...Q]) if (q.at <= t) { Q.splice(Q.indexOf(q), 1); if (t - q.at <= q.late) q.f(); if (off) return; } if (bits) bits.draw(); }; tick(); },
    stop() { if (off) return; off = true; BEAT_QUEST_CEL_LIVE.delete(S); cancelAnimationFrame(raf); A.forEach((a) => a.cancel()); el.remove(); if (S.after) S.after(); },
  };
  BEAT_QUEST_CEL_LIVE.add(S); return S;
};
const beatQuestCelReady = (what, tier, ms) => Promise.race([Promise.all(beatQuestCelArts(what, tier).map((s) => beatQuestCelPic(s).ready)), new Promise((r) => setTimeout(r, ms))]);
const beatQuestCelDrop = (what, tier) => beatQuestCelArts(what, tier).forEach((s) => BEAT_QUEST_CEL_PIC.delete(s));

// ---- 装備を手に入れた ----
const BEAT_QUEST_CEL_NAME = Object.freeze({ N: 'ふつう', U: 'レア', R: 'エピック', L: '伝説' });
const beatQuestCelItem = async ({ tier, art, name, label = BEAT_QUEST_CEL_NAME[tier] }) => {
  const T = BEAT_QUEST_CEL_ITEM_T[tier], mode = beatQuestLvupMode(); if (!T || mode === 'still' || beatQuestCutHost()?.querySelector(':scope>.bqcl')) return;
  beatQuestCelWarm('item', tier); let S = null, root = null;
  try {
    S = beatQuestCelStage('item', tier, mode === 'short' ? Math.max(0, T.hit - 120) : 0); if (!S) return; const A = BEAT_QUEST_CEL_ART, P = S.play, O = 'cubic-bezier(.15,.85,.3,1)', B = 'cubic-bezier(.2,1.5,.4,1)', I = 'cubic-bezier(.6,0,.9,.4)';
    S.el.setAttribute('data-beat-quest-cel-item', tier); S.el.animate([{ backgroundColor: '#0a051200' }, { backgroundColor: '#0a0512b8' }], { duration: 70, fill: 'forwards' }); /* 絵を待つ間に、下の画面が替わる所を見せない */ const dk = S.put('dk'), shk = S.put('shk', 'div'), st = S.put('st', 'div', shk), rays = S.pic('c rays', A.rays[tier], st), ring = S.pic('c hoop', A.ring[tier], st), wave = tier === 'N' ? null : S.pic('c wave', A.ring[tier], st), stand = S.pic('c stand', A.stand[tier], st), item = S.put('c item', 'div', st), hold = S.put('', 'div', item), frame = S.pic('c frame', A.frame[tier], st), bits = S.bits(), fl = S.put('fl'), nmb = S.put('nmb', 'div'), rr = beatQuestCelWord(label, 'small'), nm = beatQuestCelWord(name); rr.classList.add('rr'); nmb.append(rr, nm);
    root = ReactDOM.createRoot(hold); root.render(art); S.after = () => { const r = root; root = null; setTimeout(() => { try { r.unmount(); } catch (_) { /* もう無い */ } }, 0); };
    const h = T.hit, f = T.frame, cx = 0.5, cy = S.el.clientWidth > S.el.clientHeight ? 0.34 : 0.4, turn = (n, ms, d = 1) => P(n.firstChild, [{ transform: 'none' }, { transform: `rotate(${360 * d}deg)` }], ms, { round: true }), lit = (at, a = 0.85, ms = 260) => P(fl, [{ opacity: a }, { opacity: 0 }], ms, { at, ease: 'ease-out' }).effect.updateTiming({ fill: 'forwards' }), shake = (at, px, ms) => P(shk, [0, 1, -0.7, 0.45, -0.25, 0].map((v, i) => ({ transform: `translate(${(i % 2 ? 0.4 : -0.3) * v * px}px,${v * px}px)` })), ms, { at });
    if (tier === 'N') { // 木の台に、ぽんと出る
      P(dk, [{ opacity: 0 }, { opacity: 0.82 }], 160); P(stand, [{ opacity: 0, transform: 'translateY(30%)' }, { opacity: 1, transform: 'none' }], 170, { ease: O });
      P(item, [{ opacity: 0, transform: 'translateY(46%) scale(.3)' }, { opacity: 1, transform: 'translateY(-13%) scale(1.06,1.12)', offset: 0.45 }, { opacity: 1, transform: 'translateY(2%) scale(1.1,.9)', offset: 0.75 }, { opacity: 1, transform: 'none' }], 330, { at: h - 60, ease: 'ease-out' });
      P(ring, [{ opacity: 0.95, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(1.25)' }], 420, { at: h, ease: O }).effect.updateTiming({ fill: 'forwards' }); P(rays, [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 0.4, transform: 'scale(.72)' }], 240, { at: h, ease: O }); P(frame, [{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'none' }], 170, { at: f - 170, ease: O });
      beatQuestCelWordIn(nm, P, T.name, { gap: 0, ms: 150, drop: 1.4 }); beatQuestCelWordIn(rr, P, T.name - 40, { gap: 0, ms: 130, drop: 1.3 });
    } else if (tier === 'U') { // 青い光が1周走って、氷の光が咲く
      P(dk, [{ opacity: 0 }, { opacity: 1 }], 180); P(ring, [{ opacity: 0, transform: 'rotate(-300deg) scale(1.5)' }, { opacity: 1, offset: 0.25 }, { opacity: 1, transform: 'rotate(0) scale(.62)' }], h, { ease: 'cubic-bezier(.4,.1,.7,1)' }); P(ring, [{ transform: 'scale(.62)', opacity: 1 }, { transform: 'scale(1.06)', opacity: 1 }, { transform: 'scale(1)', opacity: 0.95 }], 260, { at: h, ease: O }).effect.updateTiming({ fill: 'forwards' });
      P(stand, [{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }], 200, { at: h - 130, ease: O }); P(item, [{ opacity: 0, transform: 'translateY(-170%) scale(.8,1.25)' }, { opacity: 1, transform: 'translateY(0) scale(1.16,.82)', offset: 0.42 }, { transform: 'translateY(-9%) scale(.97,1.05)', offset: 0.68 }, { opacity: 1, transform: 'none' }], 430, { at: h - 180, ease: 'ease-out' });
      P(rays, [{ opacity: 0, transform: 'scale(.12) rotate(-20deg)' }, { opacity: 1, transform: 'scale(1.1)', offset: 0.6 }, { opacity: 0.9, transform: 'scale(.92)' }], 300, { at: h, ease: O }); turn(rays, 26000); lit(h, 0.55, 200); shake(h, 5, 200);
      P(wave, [{ opacity: 0.9, transform: 'scale(.4)' }, { opacity: 0, transform: 'scale(1.9)' }], 480, { at: h, ease: O }).effect.updateTiming({ fill: 'forwards' }); P(frame, [{ opacity: 0, transform: 'translateY(-45%) scale(1.15)' }, { opacity: 1, transform: 'translateY(2%)', offset: 0.7 }, { opacity: 1, transform: 'none' }], 230, { at: f - 160, ease: O });
      bits.add({ dot: '120,205,255', n: 26, at: h, x: cx, y: cy, v: 1.3, g: 1, size: 0.05, life: 900 }); bits.add({ pic: 'blue', n: 14, at: h, x: cx, y: cy, v: 1.35, g: 1.5, size: 0.08, life: 1400 }); beatQuestCelWordIn(nm, P, T.name, { gap: 32, ms: 180, drop: 1.8 }); beatQuestCelWordIn(rr, P, T.name - 80, { gap: 30, ms: 150, drop: 1.6 });
    } else if (tier === 'R') { // 紫の渦が巻き取り、品が回りながら浮かんで来る。枠は錠のように回ってはまる
      P(dk, [{ opacity: 0 }, { opacity: 1 }], 260); P(rays, [{ opacity: 0, transform: 'scale(1.7) rotate(0)' }, { opacity: 0.75, transform: 'scale(1.1) rotate(200deg)', offset: 0.5 }, { opacity: 0.95, transform: 'scale(.16) rotate(620deg)' }], h, { ease: 'cubic-bezier(.4,0,.8,.6)' }); P(rays, [{ opacity: 1, transform: 'scale(.16)' }, { opacity: 1, transform: 'scale(1.2)', offset: 0.55 }, { opacity: 1, transform: 'scale(1)' }], 420, { at: h, ease: O }).effect.updateTiming({ fill: 'forwards' }); turn(rays, 15000);
      bits.add({ dot: '215,120,255', way: 'gather', n: 34, at: 60, over: 420, x: cx, y: cy, r0: 0.9, turn: 3.6, size: 0.06, life: 560 }); P(item, [{ opacity: 0, transform: 'translateY(70%) scale(.3) rotateY(0)', filter: 'brightness(0)' }, { opacity: 1, transform: 'translateY(18%) scale(.62) rotateY(540deg)', filter: 'brightness(0)', offset: 0.7 }, { opacity: 1, transform: 'scale(.7) rotateY(1080deg)', filter: 'brightness(0)' }], h - 260, { at: 260, ease: 'cubic-bezier(.3,0,.8,.7)' });
      P(item, [{ opacity: 1, transform: 'scale(.7)', filter: 'brightness(3)' }, { opacity: 1, transform: 'scale(1.32)', filter: 'brightness(1.5)', offset: 0.4 }, { opacity: 1, transform: 'scale(1)', filter: 'brightness(1)' }], 380, { at: h, ease: O }).effect.updateTiming({ fill: 'forwards' }); lit(h, 0.8, 260); shake(h, 9, 300);
      P(ring, [{ opacity: 0, transform: 'scale(.2) rotate(-160deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(0)', offset: 0.7 }, { opacity: 1, transform: 'none' }], 460, { at: h, ease: O }); turn(ring, 19000, -1); P(wave, [{ opacity: 1, transform: 'scale(.3)' }, { opacity: 0, transform: 'scale(2.3)' }], 620, { at: h, ease: O }).effect.updateTiming({ fill: 'forwards' });
      P(frame, [{ opacity: 0, transform: 'scale(1.7) rotate(-120deg)' }, { opacity: 1, transform: 'scale(1.06) rotate(-30deg)', offset: 0.55 }, { opacity: 1, transform: 'scale(1.06) rotate(-30deg)', offset: 0.68 }, { opacity: 1, transform: 'scale(.98) rotate(3deg)', offset: 0.9 }, { opacity: 1, transform: 'none' }], 420, { at: f - 378, ease: 'linear' }); P(stand, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], 260, { at: h + 40, ease: B });
      bits.add({ dot: '235,150,255', n: 34, at: h, x: cx, y: cy, v: 1.6, g: 0.8, size: 0.06, life: 1000 }); bits.add({ pic: 'pink', n: 22, at: h, x: cx, y: cy, v: 1.7, g: 1.1, size: 0.09, life: 1900 }); bits.add({ dot: '225,140,255', way: 'orbit', n: 14, at: f, over: 700, x: cx, y: cy, r0: 0.55, turn: 1.5, size: 0.045, life: 1700 }); beatQuestCelWordIn(nm, P, T.name, { gap: 42, ms: 220, drop: 2.2 }); beatQuestCelWordIn(rr, P, T.name - 110, { gap: 36, ms: 180, drop: 1.8 });
    } else { // 太鼓3つで輪が迫る → 金が集まって、しんとする → 落ちて来て、はじける → 羽の枠が打ち込まれる → 羽と金が舞う
      P(dk, [{ opacity: 0 }, { opacity: 1 }], 240); [140, 640, 1040].forEach((t, i) => { const w = i === 0 ? ring : i === 1 ? wave : S.pic('c wave', A.ring.L, st); P(w, [{ opacity: 0, transform: `scale(${2.3 - i * 0.35}) rotate(${i * 40}deg)` }, { opacity: 0.95, offset: 0.15 }, { opacity: 0.55, transform: `scale(${1.05 - i * 0.25}) rotate(${i * 40 + 26}deg)`, offset: 0.75 }, { opacity: 0, transform: `scale(.1) rotate(${i * 40 + 60}deg)` }], h - 70 - t, { at: t, ease: 'cubic-bezier(.2,.5,.7,.6)' }); shake(t, 3 + i * 2, 150); });
      bits.add({ pic: 'gold', way: 'gather', n: 30, at: 200, over: 620, x: cx, y: cy, r0: 1.05, turn: 2.6, size: 0.07, life: 860 }); bits.add({ dot: '255,214,110', way: 'gather', n: 26, at: 500, over: 560, x: cx, y: cy, r0: 0.85, turn: 3.2, size: 0.055, life: 640 });
      const core = S.put('c leakc', 'i', st); core.style.cssText = '--w:.9;background:radial-gradient(50% 50%,#fff,#ffe08a 22%,#ffb02a55 48%,#ffb02a00 70%)'; P(core, [{ opacity: 0, transform: 'scale(.1)' }, { opacity: 0.9, transform: 'scale(.55)', offset: 0.7 }, { opacity: 1, transform: 'scale(.9)', offset: 0.9 }, { opacity: 0, transform: 'scale(.02)' }], h - 380, { at: 300, ease: 'ease-in' }); // 当たる80ms前に消えて、いちど暗くなる
      lit(h, 1, 420); shake(h, 17, 460); P(rays, [{ opacity: 0, transform: 'scale(.08) rotate(-30deg)' }, { opacity: 1, transform: 'scale(1.55)', offset: 0.35 }, { opacity: 1, transform: 'scale(1.18)' }], 520, { at: h, ease: O }); turn(rays, 21000); P(item, [{ opacity: 0, transform: 'scale(3.4) rotate(-16deg)', filter: 'brightness(4)' }, { opacity: 1, transform: 'scale(.86) rotate(3deg)', filter: 'brightness(2)', offset: 0.32 }, { opacity: 1, transform: 'scale(1.2)', filter: 'brightness(1.25)', offset: 0.6 }, { opacity: 1, transform: 'none', filter: 'brightness(1)' }], 460, { at: h - 60, ease: 'linear' });
      [0, 130].forEach((d, i) => { const w = S.pic('c wave', A.ring.L, st); P(w, [{ opacity: 1, transform: 'scale(.2)' }, { opacity: 0, transform: `scale(${2.9 - i * 0.5}) rotate(50deg)` }], 760, { at: h + d, ease: O }).effect.updateTiming({ fill: 'forwards' }); }); const halo = S.pic('c hoop', A.ring.L, st); st.insertBefore(halo, stand); P(halo, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'none' }], 420, { at: f, ease: O }); turn(halo, 17000, -1);
      P(stand, [{ opacity: 0, transform: 'translateY(170%)' }, { opacity: 1, transform: 'translateY(-7%)', offset: 0.75 }, { opacity: 1, transform: 'none' }], 380, { at: h + 90, ease: O }); P(frame, [{ opacity: 0, transform: 'scale(3) rotate(14deg)' }, { opacity: 1, transform: 'scale(2.2) rotate(9deg)', offset: 0.3 }, { opacity: 1, transform: 'scale(.93)', offset: 0.7 }, { opacity: 1, transform: 'scale(1.04)', offset: 0.86 }, { opacity: 1, transform: 'none' }], 400, { at: f - 280, ease: 'linear' }); lit(f, 0.35, 200); shake(f, 8, 240);
      bits.add({ pic: 'gold', n: 34, at: h, x: cx, y: cy, v: 2.2, g: 1.7, size: 0.085, life: 1700 }); bits.add({ dot: '255,226,130', n: 30, at: h, x: cx, y: cy, v: 2.5, g: 0.4, size: 0.07, life: 900 }); bits.add({ pic: 'star', n: 16, at: f, x: cx, y: cy, v: 1.7, g: 0.9, size: 0.07, life: 1400 }); bits.add({ pic: 'feather', way: 'fall', n: 15, at: h + 350, over: 1500, x: 0.5, sx: 1.05, y: -0.04, v: 1.05, size: 0.13, life: 3000 }); bits.add({ pic: 'gold', way: 'fall', n: 12, at: h + 500, over: 1500, x: 0.5, sx: 1, y: -0.04, v: 1.5, size: 0.05, life: 2400 }); bits.add({ dot: '255,240,190', way: 'orbit', n: 16, at: f + 100, over: 1500, x: cx, y: cy, r0: 0.5, turn: 0.8, size: 0.055, life: 1300 });
      beatQuestCelWordIn(rr, P, T.name - 170, { gap: 90, ms: 240, drop: 3 }); beatQuestCelWordIn(nm, P, T.name, { gap: 55, ms: 260, drop: 2.8 });
    }
    P(hold, [{ transform: 'translateY(0)' }, { transform: 'translateY(-4%)' }, { transform: 'translateY(0)' }], 2200, { at: T.rest, ease: 'ease-in-out', round: true });
    S.se(BEAT_QUEST_CEL_SE.item[tier], T); await beatQuestCelReady('item', tier, 450); S.go();
    await new Promise((done) => { const out = () => { S.cue(0, () => {}, 0); const a = S.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }); a.finished.then(done, done); }; let gone = false; const leave = () => { if (gone) return; gone = true; out(); }; S.el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (S.now() < T.rest) S.seek(T.rest); else leave(); }); S.cue(mode === 'short' ? T.rest + 500 : T.end, leave, Infinity); setTimeout(leave, T.end + 4000); /* 画面を裏へ回して時計が止まっても、必ず閉じる */ });
  } catch (_) { /* 作れない端末は、出さないで進む */ } finally { if (S) S.stop(); beatQuestCelDrop('item', tier); }
};

// ---- 記録を更新した。月桂樹が下から左右へ伸び、数字が回って止まり、冠が落ちて来てのる ----
//   title … 上の字(「今週の最大を更新」)/ value … 数(回して止める。無ければ null)/ unit … 数のうしろの字
const BEAT_QUEST_CEL_RECORD_T = Object.freeze({ grow: 90, roll: 420, stop: 1130, crown: 1430, title: 1560, rest: 1950, end: 3100 });
const BEAT_QUEST_CEL_RECORD_SE = Object.freeze([['grow', 0, 'mb-p-vine', -1], ['stop', 0, 'boss-slam', -3], ['stop', 0, 'crit-ring', -6], ['crown', 0, 'mb-p-clang', -2], ['title', 60, 'su-great', 0], ['title', 380, 'mb-p-sparkle', 1]]);
const BEAT_QUEST_CEL_RECORD_SEEN = { id: '' };
const beatQuestCelRecord = async ({ title = '最高記録', value = null, unit = '' }) => {
  const T = BEAT_QUEST_CEL_RECORD_T, mode = beatQuestLvupMode(), A = BEAT_QUEST_CEL_ART, src = [A.wreath, A.crown, A.rays.L, A.bit.red, A.bit.gold]; if (mode === 'still' || beatQuestCutHost()?.querySelector(':scope>.bqcl')) return; let S = null;
  try {
    src.forEach(beatQuestCelPic); const heard = [...BEAT_QUEST_CEL_RECORD_SE.map((x) => x[2]), 'mb-p-reel'].map((n) => { const f = beatQuestCelFile(n); if (/^su-/.test(n)) beatQuestSeTame(f); return typeof Audio_ === 'object' && Audio_ && Audio_.preloadSE ? Audio_.preloadSE(f) : null; }); // 結果の画面は戦いの音を手放した後なので、鳴らす前に読み直す
    S = beatQuestCelStage('record', 'L', mode === 'short' ? T.stop - 120 : 0); if (!S) return; const P = S.play, O = 'cubic-bezier(.15,.85,.3,1)'; S.el.setAttribute('data-beat-quest-cel-record', '');
    const dk = S.put('dk'), back = S.put('shk', 'div'), rays = S.pic('c rays', A.rays.L, S.put('st', 'div', back)), bits = S.bits() /* 舞う物は、数字・冠・字より後ろ */, shk = S.put('shk', 'div'), st = S.put('st', 'div', shk), wl = S.put('c wr l', 'i', st), wr = S.put('c wr r', 'i', st), num = S.put('nu', 'div', st), crown = S.pic('c crown', A.crown, st), fl = S.put('fl'), nmb = S.put('nmb', 'div'), nm = beatQuestCelWord(title), wide = S.el.clientWidth > S.el.clientHeight, cy = wide ? 0.4 : 0.42; nmb.append(nm);
    [wl, wr].forEach((n) => { n.style.backgroundImage = `url('${A.wreath}')`; }); const show = (v) => { const w = beatQuestCelWord(`${v}${unit}`); num.replaceChildren(w); return w; }, has = Number.isFinite(value); show(has ? '0' : '');
    P(dk, [{ opacity: 0 }, { opacity: 1 }], 200); [wl, wr].forEach((n, i) => { const s = i ? -1 : 1; P(n, [{ opacity: 0, transform: `rotate(${s * -96}deg) scale(.2)` }, { opacity: 1, transform: `rotate(${s * -40}deg) scale(.72)`, offset: 0.4 }, { opacity: 1, transform: `rotate(${s * 7}deg) scale(1.04)`, offset: 0.8 }, { opacity: 1, transform: 'none' }], 620, { at: T.grow, ease: 'ease-out' }); });
    P(num, [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'scale(.82)' }], 160, { at: T.roll - 60, ease: O }); if (has) for (let k = 1; k <= 14; k++) { const t = T.roll + (T.stop - T.roll) * (k / 15) ** 1.25; S.cue(t, () => { show(Math.round(value * (1 - (1 - k / 15) ** 2)).toLocaleString()); if (k % 2) beatQuestCelSe('mb-p-reel', -9); }, Infinity); } S.cue(T.stop, () => { if (has) show(value.toLocaleString()); }, Infinity);
    P(num, [{ transform: 'scale(1.7)', opacity: 1 }, { transform: 'scale(.92)', opacity: 1, offset: 0.5 }, { transform: 'scale(1)', opacity: 1 }], 260, { at: T.stop, ease: 'ease-out' }).effect.updateTiming({ fill: 'forwards' }); P(fl, [{ opacity: 0.7 }, { opacity: 0 }], 260, { at: T.stop }).effect.updateTiming({ fill: 'forwards' }); P(rays, [{ opacity: 0, transform: 'scale(.15)' }, { opacity: 0.85, transform: 'scale(.98)' }], 420, { at: T.stop, ease: O }); P(rays.firstChild, [{ transform: 'none' }, { transform: 'rotate(360deg)' }], 24000, { round: true });
    [back, shk].forEach((n) => P(n, [0, 1, -0.6, 0.35, 0].map((v) => ({ transform: `translateY(${v * 11}px)` })), 260, { at: T.stop })); P(crown, [{ opacity: 0, transform: 'translateY(-330%) rotate(-20deg)' }, { opacity: 1, transform: 'translateY(-120%) rotate(-13deg)', offset: 0.35 }, { opacity: 1, transform: 'translateY(0) rotate(6deg) scale(1.1,.86)', offset: 0.6 }, { opacity: 1, transform: 'translateY(-24%) rotate(-5deg)', offset: 0.76 }, { opacity: 1, transform: 'translateY(0) rotate(2deg) scale(1.03,.96)', offset: 0.92 }, { opacity: 1, transform: 'none' }], 640, { at: T.crown - 384, ease: 'linear' });
    beatQuestCelWordIn(nm, P, T.title, { gap: 40, ms: 210, drop: 2 }); bits.add({ dot: '255,226,130', n: 26, at: T.stop, x: 0.5, y: cy, v: 1.9, g: 0.6, size: 0.06, life: 900 }); for (const x of [0.02, 0.98]) { bits.add({ pic: 'red', n: 14, at: T.crown, x, y: 0.72, dir: x < 0.5 ? -1.05 : -2.09, wide: 0.7, v: 2.5, g: 1.7, size: 0.09, life: 1700 }); bits.add({ pic: 'gold', n: 12, at: T.crown + 60, x, y: 0.72, dir: x < 0.5 ? -1.15 : -1.99, wide: 0.7, v: 2.6, g: 1.9, size: 0.065, life: 1600 }); }
    S.se(BEAT_QUEST_CEL_RECORD_SE, T); await Promise.race([Promise.all([...src.map((s) => beatQuestCelPic(s).ready), ...heard]), new Promise((r) => setTimeout(r, 700))]); S.go();
    await new Promise((done) => { let gone = false; const leave = () => { if (gone) return; gone = true; S.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' }).finished.then(done, done); }; S.el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (S.now() < T.rest) S.seek(T.rest); else leave(); }); S.cue(mode === 'short' ? T.rest + 400 : T.end, leave, Infinity); setTimeout(leave, T.end + 4000); });
  } catch (_) { /* 作れない端末は、出さないで進む */ } finally { if (S) S.stop(); src.forEach((s) => BEAT_QUEST_CEL_PIC.delete(s)); }
};

// ---- 宝箱 ----
const beatQuestCelChest = ({ tier, onOpen, onDone = null }) => {
  const T = BEAT_QUEST_CEL_CHEST_T[tier], mode = beatQuestLvupMode(); let S = null, opened = false, dead = false; const open = () => { if (opened) return; opened = true; if (S) S.el.style.pointerEvents = 'none'; /* 中身が出た後は、箱が消えるまでの間も、下のカードを1回で押せる */ onOpen(); }, end = () => { if (dead) return; dead = true; if (S) S.stop(); beatQuestCelDrop('chest', tier); if (onDone) onDone(); };
  const run = async () => {
    if (!T || mode !== 'full') { open(); end(); return; } beatQuestCelWarm('chest', tier); S = beatQuestCelStage('chest', tier); if (!S) { open(); end(); return; }
    const A = BEAT_QUEST_CEL_ART, P = S.play, O = 'cubic-bezier(.15,.85,.3,1)', big = 'NURL'.indexOf(tier); S.el.setAttribute('data-beat-quest-cel-chest', tier);
    const dk = S.put('dk'), shk = S.put('shk', 'div'), bx = S.put('bx', 'div', shk), rays = S.pic('c rays', A.rays[tier], bx), sh = S.put('c sh', 'i', bx), box = S.put('c box', 'div', bx), move = S.put('', 'div', box); move.style.cssText = 'position:absolute;inset:0;transform-origin:50% 82%';
    const [c, j, o] = A.chest[tier].map((s) => { const i = document.createElement('img'); i.src = s; i.alt = ''; i.draggable = false; move.appendChild(i); return i; }), leak = S.put('c leak', 'i', bx), bits = S.bits(), fl = S.put('fl');
    const swap = (n, on, off) => { const L = [[0, 0], ...on.map((t) => [t, 1]), ...off.map((t) => [t, 0])].sort((x, y) => x[0] - y[0]), end9 = T.end; P(n, L.flatMap(([t, v], i) => (i ? [{ offset: t / end9, opacity: L[i - 1][1] }, { offset: t / end9, opacity: v }] : [{ offset: 0, opacity: v }])).concat({ offset: 1, opacity: L[L.length - 1][1] }), end9); };
    swap(c, T.shut ? [0, T.shut] : [0], T.shut ? [T.ajar, T.open] : [T.ajar]); swap(j, [T.ajar], [T.shut || T.open]); swap(o, [T.open], []);
    const shake = (at, px, ms) => P(shk, [0, 1, -0.7, 0.45, -0.25, 0].map((v, i) => ({ transform: `translate(${(i % 2 ? 0.4 : -0.3) * v * px}px,${v * px}px)` })), ms, { at });
    // 着き方: 木箱はとん、と置かれる。上の段階ほど高くから落ちて、重く沈む
    P(dk, [{ opacity: 0 }, { opacity: [0.7, 0.85, 0.95, 1][big] }], 170); P(sh, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], T.land); P(box, [{ opacity: 0, transform: `translateY(${-90 - big * 45}%) rotate(${big % 2 ? 5 : -4}deg)` }, { opacity: 1, transform: 'none' }], T.land, { ease: 'cubic-bezier(.55,0,.9,.6)' }); P(box, [{ transform: `scale(${1.08 + big * 0.03},${0.9 - big * 0.035})` }, { transform: 'scale(.97,1.05)', offset: 0.5 }, { transform: 'none' }], 200, { at: T.land, ease: 'ease-out' }).effect.updateTiming({ fill: 'forwards' });
    if (big) { shake(T.land, 3 + big * 4, 220); bits.add({ dot: BEAT_QUEST_CEL_DUST, n: 8 + big * 4, at: T.land, x: 0.5, sx: 0.4, y: 0.7, dir: -Math.PI / 2, wide: 3, v: 0.5, g: 0.1, size: 0.2, life: 560, alpha: 0.8 }); }
    // 中から動く。回を重ねるほど大きく
    T.shake.forEach((t, i) => { const k = 2 + i * 1.6 + big; P(move, [0, -1, 0.9, -0.7, 0.5, 0].map((v) => ({ transform: `translateY(${-Math.abs(v) * k * 0.9}%) rotate(${v * k}deg)` })), 210, { at: t }).effect.updateTiming({ fill: 'none' }); });
    // すきまから光がもれる
    P(leak, [{ opacity: 0, transform: 'scale(.4,.2)' }, { opacity: 0.7 + big * 0.1, transform: `scale(${0.8 + big * 0.08},${0.55 + big * 0.1})` }], (T.shut || T.open) - T.ajar, { at: T.ajar, ease: O }); bits.add({ dot: ['255,214,120', '140,215,255', '225,140,255', '255,226,130'][big], way: 'rise', n: 6 + big * 5, at: T.ajar, over: Math.max(120, T.open - T.ajar), x: 0.5, sx: 0.42, y: 0.55, v: 0.36, size: 0.05, life: 620 });
    if (big > 1) P(rays, [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 0.5, transform: `scale(${0.42 + big * 0.04})`, offset: 0.7 }, { opacity: T.shut ? 0 : 0.6, transform: `scale(${T.shut ? 0.2 : 0.5})` }], (T.shut || T.open) - T.ajar, { at: T.ajar, ease: O }); // 光の筋も、すきまからのぞく
    if (tier === 'R') P(move, [{ transform: 'none' }, { transform: 'scale(1.05,.95)' }, { transform: 'scale(.98,1.02)' }, { transform: 'scale(1.09,.9)' }], T.open - T.ajar, { at: T.ajar }).effect.updateTiming({ fill: 'none' });
    if (T.shut) { P(leak, [{ opacity: 0 }, { opacity: 0 }], T.open - T.shut, { at: T.shut }).effect.updateTiming({ fill: 'forwards' }); shake(T.shut, 7, 180); P(move, [{ transform: 'scale(1.1,.88)' }, { transform: 'none', offset: 0.35 }, { transform: 'scale(1.12,.84)', offset: 0.92 }, { transform: 'scale(1.16,.8)' }], T.open - T.shut, { at: T.shut }).effect.updateTiming({ fill: 'none' }); } // 伝説: いちど閉じ返して、ぐっと縮む
    // 開く
    P(fl, [{ opacity: [0.35, 0.55, 0.8, 1][big] }, { opacity: 0 }], 180 + big * 80, { at: T.open, ease: 'ease-out' }).effect.updateTiming({ fill: 'forwards' }); P(move, [{ transform: `scale(${0.94 - big * 0.02},${1.12 + big * 0.05})` }, { transform: 'scale(1.06,.95)', offset: 0.45 }, { transform: 'none' }], 300, { at: T.open, ease: 'ease-out' }).effect.updateTiming({ fill: 'none' }); shake(T.open, 3 + big * 5, 240 + big * 60);
    P(leak, [{ opacity: 1, transform: 'scale(.7)' }, { opacity: 0.9, transform: `scale(${1.2 + big * 0.2},${1.5 + big * 0.35})` }], 260, { at: T.open, ease: O }).effect.updateTiming({ fill: 'forwards' }); P(rays, [{ opacity: big > 1 ? 1 : 0, transform: 'scale(.1)' }, { opacity: 1, transform: `scale(${0.6 + big * 0.2})` }], 340, { at: T.open, ease: O }).effect.updateTiming({ fill: 'forwards' }); P(rays.firstChild, [{ transform: 'none' }, { transform: 'rotate(360deg)' }], 14000, { round: true });
    const up = { x: 0.5, y: 0.57, dir: -Math.PI / 2 }; bits.add({ ...up, pic: 'gold', n: [12, 18, 26, 34][big], at: T.open, over: 60 + big * 40, wide: 1.1 + big * 0.25, v: 1.5 + big * 0.22, g: 3, size: 0.075, life: 1100 }); if (big) bits.add({ ...up, dot: ['', '140,215,255', '225,140,255', '255,226,130'][big], n: 12 + big * 6, at: T.open, wide: 1.6, v: 2, g: 1.4, size: 0.055, life: 900 }); if (tier === 'R') bits.add({ ...up, pic: 'pink', n: 12, at: T.open + 60, wide: 1.7, v: 1.9, g: 1.8, size: 0.085, life: 1200 }); if (tier === 'L') { bits.add({ ...up, pic: 'star', n: 16, at: T.open + 80, wide: 1.8, v: 2.3, g: 1.9, size: 0.085, life: 1300 }); bits.add({ ...up, pic: 'red', n: 14, at: T.open + 140, wide: 2, v: 2.2, g: 1.6, size: 0.09, life: 1400 }); }
    // カードが飛び出す。箱は手前で役目を終えて、下へ引く
    const fly = T.open + 170 + big * 60, away = T.end - 260; S.cue(fly, open, Infinity); P(dk, [{ opacity: [0.7, 0.85, 0.95, 1][big] }, { opacity: 0 }], 260, { at: fly }).effect.updateTiming({ fill: 'forwards' }); [rays, leak].forEach((n) => P(n, [{ opacity: 0.9 }, { opacity: 0 }], 260, { at: Math.max(fly, away - 120) }).effect.updateTiming({ fill: 'forwards' })); P(bx, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(70px) scale(.8)' }], 260, { at: away, ease: 'ease-in' }).effect.updateTiming({ fill: 'forwards' }); S.cue(T.end, end, Infinity);
    S.el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); if (S.now() < T.open - 40) S.seek(T.open - 1); else { open(); end(); } });
    S.se(BEAT_QUEST_CEL_SE.chest[tier], T); await beatQuestCelReady('chest', tier, 450); if (dead) return; S.go(); setTimeout(() => { open(); end(); }, T.end + 3000);
  };
  run().catch(() => { open(); end(); }); return { stop: () => { opened = true; end(); }, skip: () => { open(); end(); } };
};
