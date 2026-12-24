// ============================================================
// ビートクエストの技の場面を、モンヒロサクセスの試合の舞台(56-monsuc-boutfx-*)でそのまま描くつなぎ(2026-12-24 社長「モンサククオリティのほうがたかそうだね」)
//   動き・溜め・効果・カメラは data/bout-moves/ の振り付けのまま。ここが決めるのは、背景・立ち位置と大きさ・当たりの時刻・音の重ねだけ
//   見た目と音だけで、計算・点・保存には触れない。使えない時は null を返し、呼ぶ側が今までの場面を出す
//   面(WebGL)は1手ごとに作り、場面が消える時に必ず手放す(演奏へ持ち越さない)。作る間は、同じ場所に2体を立たせた絵(BeatQuestBoutStill)を出す
// ============================================================
const BEAT_QUEST_BOUT_LEAD = 90, BEAT_QUEST_BOUT_WAIT = 2600; // 構えに入るまでの間 / 用意を待つ上限(ms)。過ぎたら今までの場面で始める
// この1手を舞台で描けるか。描けるなら { side, atk, name, … }。全体攻撃と、変身して戦う子は今までの場面
const beatQuestBoutOf = (b, last) => {
  if (!b || !b.foe || !last || (last.k !== 'ally' && last.k !== 'foe') || last.target === 'all' || typeof msxFxEngine !== 'function') return null;
  if (typeof beatQuestFlorielScene === 'function' && beatQuestFlorielScene(b, last)) return null;
  const o = beatQuestFxOf(b, last), ally = last.k === 'ally', me = b.members[ally ? last.i : Math.max(0, last.aim | 0)]; if (!me || !MSX_FX_FAMILY[o.sp] || !ALL_PLAYER_MONSTERS[me.sp] || o.sp === 'Floriel' || me.sp === 'Floriel') return null;
  const name = String(o.id || '').startsWith('bq-story-') ? beatQuestFxBaseTech(o.sp, o.tech) : o.tech; if (!name) return null;
  return { ...o, ally, me, name, foe: b.foe, foeSrc: beatQuestMonImg(b.foe.look || b.foe.sp) };
};
// 絵のまわりの空きと、並べた時の大きさ。小さな数だけを覚える(絵は持たない)
const BEAT_QUEST_BOUT_GEO = new Map();
const beatQuestBoutGeo = (sp, colors, src) => {
  const key = JSON.stringify([sp, colors, src]); if (BEAT_QUEST_BOUT_GEO.has(key)) return BEAT_QUEST_BOUT_GEO.get(key);
  const v = { ok: false, w: 1, h: 1, box: [0, 0, 1, 1], src: src || msaStandSrc(sp), tall: 60 };
  v.job = (async () => { const im = src ? await msxFxLoadImg(src) : await msxFxDyedImg(sp, msaStandSrc(sp), colors), t = msxFxTrim(im, 64); if (!t) { BEAT_QUEST_BOUT_GEO.delete(key); return v; } t.im.width = t.im.height = 1; const z = monsterStageFit(sp, 60, 63); Object.assign(v, { w: t.w, h: t.h, box: t.box, src: im.src || v.src, tall: (z ? z.h : 60) * t.ratio, ok: true }); return v; })();
  BEAT_QUEST_BOUT_GEO.set(key, v); return v;
};
const beatQuestBoutGeos = (x) => { const c = Array.isArray(x.me.colors) && x.me.colors.some(Boolean) ? x.me.colors : null; return { A: beatQuestBoutGeo(x.me.sp, c, ''), B: beatQuestBoutGeo(x.foe.sp, null, x.foeSrc) }; };
// 立ち位置: 左に味方・右に敵。敵は体の差を縮めつつ、少し大きく。横幅に収める
const beatQuestBoutPlace = (W, H, g, far, boss) => {
  const land = W > H, G = Math.round(H * (land ? 0.9 : 0.72)), T = land ? H * 0.5 : Math.min(H * 0.32, W * 0.68), m = Math.sqrt(g.A.tall * g.B.tall), wide = (k, h) => h * g[k].w / g[k].h;
  let hA = T * Math.pow(g.A.tall / m, 0.4), hB = T * Math.pow(g.B.tall / m, 0.4) * (boss ? 1.28 : 1.1); const gap = W * (land ? 0.14 : far ? 0.08 : -0.03), z = Math.min(1, (W * (land ? 0.8 : 0.99) - gap) / (wide('A', hA) + wide('B', hB)), H * (land ? 0.66 : 0.43) / Math.max(hA, hB)); hA *= z; hB *= z;
  const a = wide('A', hA), d = wide('B', hB), x0 = (W - a - gap - d) / 2; return { A: x0 + a / 2, B: x0 + a + gap + d / 2, hA, hB, c: W / 2, G };
};
const beatQuestBoutBg = (b) => { const s = beatQuestStoryBattleBgStyle(b), m = s && /url\("([^"]+)"\)/.exec(s['--bq-ch2-battle-bg']); return m ? m[1] : 'images/ui/beat-quest-battle/battle-bg.png'; };

const BEAT_QUEST_BOUT = (() => {
  let L = null; // いま持っている舞台 { eng, canvas, key, ready }
  const free = () => { if (L) { const l = L; L = null; l.dead = true; if (l.eng) try { l.eng.free(); } catch (e) {} l.canvas.remove(); } };
  const keyOf = (b) => { const l = b.log[b.log.length - 1]; return `${b.run ? b.run.step : ''}|${b.log.length}|${l && l.tech}`; };
  return {
    free, get held() { return !!L; }, // 演奏の間は、いつも偽(beat-quest-fx-return-measure.js が見る)
    of: (b) => (BEAT_QUEST_FX_TRIAL.pick === 'old' ? null : beatQuestBoutOf(b, b && b.log && b.log[b.log.length - 1])),
    // 戦いを開いた時: 立ち絵の大きさと、出る技の振り付け(文字だけのファイル)と音を先に読む。面は作らない
    warm(b) {
      if (!b || !b.foe || typeof msxFxLoadMoves !== 'function') return; const all = [...b.members, b.foe], names = [];
      b.members.forEach((me) => { if (ALL_PLAYER_MONSTERS[me.sp]) beatQuestBoutGeos({ me, foe: b.foe, foeSrc: beatQuestMonImg(b.foe.look || b.foe.sp) }); });
      all.forEach((m) => { if (!MSX_FX_FAMILY[m.sp]) return; msxFxLoadMoves(m.sp); (m.techs || []).forEach((id) => { const t = beatQuestTechById(m.sp, id, m); if (t) names.push(`${MSX_FX_FAMILY[m.sp]}/${m === b.foe ? beatQuestFxBaseTech(m.sp, t.name) || t.name : t.name}`); }); });
      MonsucBoutSe.open(names);
    },
    // 舞台を作り始める。host の大きさで1回だけ
    open(b, W, H) {
      const key = keyOf(b); if (L && L.key === key) return; free(); const x = this.of(b); if (!x) return;
      const l = L = { key, canvas: document.createElement('canvas'), ready: false, dead: false, eng: null, bad: false };
      (async () => {
        const g = beatQuestBoutGeos(x); await Promise.all([g.A.job, g.B.job, msxFxLoadMoves(x.sp)]); if (l.dead) return; if (!g.A.ok || !g.B.ok) { l.bad = true; return; }
        const mv = msxFxMoveOf(x.sp, x.name), row = mv || msxFxRowFor(x.name, 'power', 1), side = x.ally ? 'A' : 'B', P = beatQuestBoutPlace(W, H, g, !!(row.far || row.beam), x.foe.kind === 'boss');
        const o = msxFxStageOpt() || { light: true, shake: 0 }, div = document.createElement('div'), team = (m) => ({ members: [m] }), move = [[{ name: x.name, kind: 'power' }]];
        const eng = l.eng = msxFxEngine(l.canvas, div, div, { ...o, w: W, h: H, place: P, num: false, venue: '', frames: [{ d: 1 }], teams: { A: team({ species: x.me.sp, colors: x.me.colors }), B: team({ species: x.foe.sp, src: x.foeSrc }) }, log: [{ [side === 'A' ? 'aMoves' : 'bMoves']: move }],
          field: async () => { const im = await msxFxLoadImg(beatQuestBoutBg(b)); if (!im) return null; const w = Math.round(W * 1.16), h = Math.round(H * 1.08), z = Math.max(w / im.naturalWidth, h / im.naturalHeight), q = Math.min(1.5, 1100 / Math.max(w, h)); return msxFxCanvas(Math.round(w * q), Math.round(h * q), (c) => { c.imageSmoothingQuality = 'high'; c.scale(q, q); c.drawImage(im, (w - im.naturalWidth * z) / 2, (h - im.naturalHeight * z) / 2, im.naturalWidth * z, im.naturalHeight * z); }); } });
        const ok = await eng.load(); if (l.dead) return; Object.assign(l, { ready: ok, bad: !ok, x, row, side, P });
      })().catch(() => { l.bad = true; });
    },
    state: (b) => (L && L.key === keyOf(b) ? (L.ready ? 'ready' : L.bad ? 'bad' : 'wait') : 'none'),
    // 1手を動かす。使えない時は null
    start({ root, rate, ko, crit }) {
      const l = L, host = root.querySelector('.bqx-host'); if (!l || !l.ready || !host || !l.eng.ok()) return null;
      const { x, row, side, eng } = l, tier = x.ally ? beatQuestFxTier(rate, x.big, ko) : rate > 0.9 ? 1 : 2, K = row.k ? -msxFxKeys(row.k)[0].t : 760, extra = Math.min(500, row.lead || 0), hit = BEAT_QUEST_BOUT_LEAD + K + extra, after = Math.max(row.len || 1050, 1050), end = hit + (ko ? Math.max(2000, after) : after + 60), t0 = performance.now();
      const e = { ev: 'tech', side, name: x.name, kind: 'power', hit: true, dmg: 0, guarded: false, crit: x.ally && !!crit };
      eng.row({ log: [e], frames: [{ d: 1, hp: { A: [1], B: [1] }, g: { A: 40, B: 40 } }], pos: 0, e, fx: { cut: BEAT_QUEST_BOUT_LEAD - 20, rank: [1, 2, 3, 4][tier], big: false, fin: !!ko, stop: [40, 60, 90, 110][tier] }, hitMs: hit, total: end, tier: [1, 2, 3, 3][tier], ended: false, win: null, at: t0 });
      host.appendChild(l.canvas); root.classList.add('bqx', 'bqbout'); eng.draw(t0); const q = eng.times(); if (!q) { root.classList.remove('bqbout'); free(); return null; }
      let id = 0; const step = (t) => { id = 0; if (l.dead) return; try { if (eng.ok()) eng.draw(t); } catch (err) { return; } id = requestAnimationFrame(step); }; id = requestAnimationFrame(step);
      const snd = beatQuestBoutSe(q, tier, { ko, crit: e.crit, ally: x.ally }), own = [], move = (n, f, o) => { if (n) { const a = n.animate(f, { fill: 'both', ...o }); a.bqOwn = true; own.push(a); } }, anims = root.getAnimations({ subtree: true });
      if (ko) move(root.querySelector('.ko-stamp'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(3.2) rotate(-14deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(.9) rotate(-6deg)', offset: 0.42, easing: 'ease-out' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.12) rotate(-8deg)', offset: 0.68 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-8deg)' }], { duration: 380, delay: hit + 1080, easing: 'cubic-bezier(.5,0,.8,.6)' });
      move(root, [{ opacity: 1 }, { opacity: 0 }], { duration: 160, delay: end - 170, easing: 'ease-in' });
      const pop = (num) => { const z = [1.5, 1.7, 1.9, 2.1][tier]; move(num, [{ opacity: 0, scale: String(z) }, { opacity: 1, scale: String(z), offset: 0.01 }, { opacity: 1, scale: '.86', offset: 0.4, easing: 'ease-out' }, { opacity: 1, scale: '1.1', offset: 0.65 }, { opacity: 1, scale: '1' }], { duration: 300, delay: hit, easing: 'cubic-bezier(.5,0,.7,.4)' }); move(root.querySelector('.critlbl'), [{ opacity: 0, scale: '1.8' }, { opacity: 1, scale: '.92', offset: 0.5 }, { opacity: 1, scale: '1' }], { duration: 300, delay: hit + 110, easing: 'ease-out' }); };
      return { pop, hit, end, tier, anims, se: { pre: [], hush: 0, list: snd.list }, stop() { if (id) cancelAnimationFrame(id); snd.stop(); own.forEach((a) => { try { a.cancel(); } catch (err) {} }); free(); } };
    },
  };
})();
// 舞台を用意している間の絵: 背景と、始まる時と同じ場所・同じ大きさの2体。題の札も出しておく(背景だけの間を作らない)
const BeatQuestBoutStill = ({ b }) => {
  const [, tick] = React.useState(0), ref = React.useRef(null), [box, setBox] = React.useState(null), x = BEAT_QUEST_BOUT.of(b), g = x && beatQuestBoutGeos(x), ok = !!g && g.A.ok && g.B.ok;
  React.useLayoutEffect(() => { const e = ref.current; if (e) { setBox([e.offsetWidth, e.offsetHeight]); BEAT_QUEST_BOUT.open(b, e.offsetWidth, e.offsetHeight); } }, []);
  React.useEffect(() => { if (ok || !g) return undefined; let on = true; Promise.all([g.A.job, g.B.job]).then(() => on && tick((v) => v + 1)); return () => { on = false; }; }, [ok]);
  const row = x && (msxFxMoveOf(x.sp, x.name) || msxFxRowFor(x.name, 'power', 1)), P = ok && box ? beatQuestBoutPlace(box[0], box[1], g, !!(row.far || row.beam), x.foe.kind === 'boss') : null;
  const one = (k) => { const v = g[k], h = P[`h${k}`], w = h * v.w / v.h, [l, t, r, d] = v.box, iw = w / (r - l), ih = h / (d - t); return <i key={k} className={`fig ${k}`} style={{ left: P[k] - w / 2, top: P.G - h, width: w, height: h }}><s style={{ width: w * 0.8 }} /><u><img src={v.src} alt="" draggable={false} style={{ left: -l * iw, top: -t * ih, width: iw, height: ih }} /></u></i>; };
  const pct = (v, max) => `${Math.max(0, Math.min(100, (v / Math.max(1, max)) * 100))}%`, last = b.log[b.log.length - 1], nm = x && (x.ally ? x.me.name || beatQuestMonName(x.me.sp) : beatQuestFoeNameWrap(b.foe.name));
  return <div ref={ref} className={`mhqs mhqs-${last.k} bqp bqx bqbout-still`} aria-hidden="true"><img className="bg" src={beatQuestBoutBg(b)} alt="" />{P ? ['A', 'B'].map(one) : null}<div className="ui"><div className="band"><em>{nm}の<wbr />「{last.tech}」</em><small>{last.k === 'foe' ? `${last.rate}% 防いだ` : `成績 ${last.rate}%`}</small></div><div className="foe"><p className="bqp-foe-nm">{b.foe.name}</p><div className="hp"><i className="cur" style={{ width: pct(last.k === 'ally' ? Math.min(b.foe.hpMax, b.foe.hp + beatQuestSplitOf(b, last).fin) : b.foe.hp, b.foe.hpMax), animation: 'none' }} /></div></div>{last.k === 'foe' ? <div className="party">{b.members.map((m, i) => <div key={i} className="pm"><BeatQuestFace m={m} /><div className="hp"><i className="cur g" style={{ width: pct(last.aim === i ? Math.min(m.hpMax, m.hp + last.v) : m.hp, m.hpMax), animation: 'none' }} /></div></div>)}</div> : null}</div></div>;
};
