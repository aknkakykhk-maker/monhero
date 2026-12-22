// ============================================================
// ビートクエストの結果の場面で、技の演出(24-battle-fx-boost-*)を動かすつなぎ。描き方はタクティクスと同じ部品をそのまま使い、ここには写しを置かない。
//   見た目だけ。ダメージ・点・拍の判定・進む順・保存には触れない。使えない時は null を返し、呼ぶ側(BeatQuestScene)が今までの場面を出す
//   面(WebGL)と絵は1つだけ。戦いの画面で用意して、演奏の間は描かずに持ち、戦いを出たら手放す
// ============================================================
// 物語の敵だけの技は、技の名前の言葉から動きの型を選ぶ(上から順に見る)。無ければ、その敵の属性の型
const BEAT_QUEST_FX_WORDS = Object.freeze([
  [/雷|稲妻|電/, 'zap'], [/炎|火|熱|焔|灯/, 'fire2'], [/氷|霜|雪|凍/, 'ice2'], [/泡/, 'bubble'], [/雨|しずく|滴/, 'rain'], [/霧|煙/, 'mist'],
  [/爪|ひっかき/, 'claw'], [/牙|かじ|噛/, 'bite'], [/尾|しっぽ/, 'tail'], [/鋏|刃|剣|斬/, 'slash'], [/岩|石|砂|貝殻/, 'rock'], [/地|揺れ|震/, 'tremor'], [/根|つる|蔓/, 'root'],
  [/歌|笛|ホルン|鐘|旋律|輪唱|前奏|終楽章|円舞曲|フーガ|転調|曲|音|弦|太鼓|響/, 'sing'], [/渦|潮|波|水|海/, 'water2'], [/風|嵐|羽/, 'storm'], [/光|星|輝/, 'light2'], [/闇|影|夜/, 'dark2'],
]);
const BEAT_QUEST_FX_EL_ACT = Object.freeze({ fire: 'fire2', water: 'water2', wind: 'storm', earth: 'tremor', light: 'light2', dark: 'dark2' });
// 技 → 動きの型。{ act, skill, base } base = その技のもとの出し方(固有技の型しか無い技がある)
const beatQuestFxActOf = (sp, tech, id, el) => {
  if (!String(id || '').startsWith('bq-story-')) for (const u of [false, true]) { const k = battleFxBoostKindOf(sp, tech, u); if (k) return k.kind === 'act' ? { act: k.act } : null; }
  const w = BEAT_QUEST_FX_WORDS.find(([rx]) => rx.test(tech || ''));
  return { act: w ? w[1] : BEAT_QUEST_FX_EL_ACT[el] || 'punch' };
};
// 叩いた成績(0〜1)で上がる段。見た目だけ: 0 = 小さい / 1 = ふつう / 2 = 強い / 3 = 見せ場(寄り・暗い幕・技の大きい形)。会心ととどめは、いつも見せ場
const beatQuestFxTier = (rate, big, ko) => (big || ko || rate >= 0.95 ? 3 : rate >= 0.88 ? 2 : rate >= 0.6 ? 1 : 0);
const BEAT_QUEST_FX_GROW = Object.freeze([0.78, 1, 1.18, 1.3]);

const BEAT_QUEST_FX_STAGE = (() => {
  const G = { S: null, root: null, box: null, key: '', bury: 0, seq: 0 };
  const close = () => { clearInterval(G.bury); G.bury = 0; if (G.root) { const r = G.root, b = G.box; G.root = null; G.box = null; G.S = null; G.key = ''; try { r.unmount(); } catch (e) {} if (b) b.remove(); } };
  const park = () => { if (G.box && G.box.parentNode !== document.body) document.body.appendChild(G.box); if (G.box) G.box.style.visibility = 'hidden'; };
  return {
    // 戦いの画面を開いた時・隊や技が替わった時に呼ぶ。同じ中身なら何もしない
    open(b) {
      clearInterval(G.bury); G.bury = 0;
      if (typeof BATTLE_FX_BOOST === 'undefined' || !BATTLE_FX_BOOST.usable() || !b || !b.foe) return;
      const mon = (m) => (m && ALL_PLAYER_MONSTERS[m.sp] ? { ...ALL_PLAYER_MONSTERS[m.sp], id: m.sp, colors: Array.isArray(m.colors) && m.colors.some(Boolean) ? m.colors : null } : null), all = [...b.members, b.foe], slots = all.map(mon);
      const names = [...new Set(all.flatMap((m) => (m.techs || []).map((id) => (beatQuestTechById(m.sp, id, m) || {}).name)).filter(Boolean))];
      const key = JSON.stringify([slots.map((s) => s && [s.id, s.colors]), names]); if (G.key === key && G.root) return;
      if (!G.root) { G.box = document.createElement('div'); G.box.className = 'bqx-box'; G.box.setAttribute('aria-hidden', 'true'); document.body.appendChild(G.box); G.root = ReactDOM.createRoot(G.box); }
      G.key = key; G.root.render(<BattleFxBoostStage anim={null} slots={slots} hand={names.flatMap((name) => [{ name, type: 'normal' }, { name, type: 'unique' }])} extraSets={beatQuestFxSets(b)} api={(S) => { G.S = S; }}/>);
    },
    // 戦いの画面が消えた時。演奏へ行っただけなら持ち続け、ほかへ移っていたら手放す
    leave() { park(); clearInterval(G.bury); let n = 0; G.bury = setInterval(() => { if (document.querySelector('[data-beat-quest-battle]')) { clearInterval(G.bury); G.bury = 0; } else if (document.querySelector('[data-rhythm-tap-test]')) n = 0; else if (++n > 3) close(); }, 1000); },
    close,
    start: (o) => beatQuestFxStart(G, park, o),
  };
})();
// 物語の敵の技に要る組の絵(名前の表に無いので、ここで足す)
const beatQuestFxSets = (b) => { const L = new Set(['acts']), el = beatQuestElOf(b.foe.sp), T = beatQuestStoryFoeOriginals(b.bossId, b.foe.sp, b.foe.kind) || []; T.forEach((t) => { const a = beatQuestFxActOf(b.foe.sp, t.name, 'bq-story-', el), s = a && BATTLE_FX_BOOST_ELEM_SETS[a.act]; if (s) L.add(s); }); return [...L]; };

const beatQuestFxStart = (G, park, { root, ally, sp, colors, tech, id, el, big, crit, all, rate, ko }) => {
  const S = G.S, r = BATTLE_FX_BOOST.renderer, born = performance.now(); if (!S || !r || r.dead || !BATTLE_FX_BOOST.shown) return null;
  const kind = beatQuestFxActOf(sp, tech, id, el); if (!kind) return null; // 変身する子(フロリエル)は、今までの専用の場面
  const set = BATTLE_FX_BOOST_ELEM_SETS[kind.act]; if (!r.hasSet('acts') || (set && !r.hasSet(set))) return null;
  const host = root.querySelector('.bqx-host'), cam = root.querySelector('.shake'), shade = root.querySelector('.bqx-shade'), foeImg = root.querySelector('.shake .foe img.art'), hurt = root.querySelector('.bqp-hurt');
  const me = ally ? root.querySelector('.shake .hero') : foeImg, to = ally ? foeImg : hurt; if (!host || !me || !to) return null;
  const tier = ally ? beatQuestFxTier(rate, big, ko) : all ? 2 : 1, unique = tier === 3, wantCrit = ally && !!crit;
  // 長さは今の場面まで(ふつう2.05秒・とどめ2.85秒)。当たりは今(0.9秒)と同じころまで
  let time = null, T = 0; for (const t of unique ? [1500, 1700, 1900] : [1250, 1450, 1700]) { T = t; time = battleFxBoostActTime({ act: kind.act, skill: tech, unique, crit: wantCrit }, t); if (time) break; } if (!time) return null;
  root.classList.add('bqx');
  const rr = root.getBoundingClientRect(), turned = Math.abs(rr.width - root.offsetWidth) > 2; // 縦横ボタンで回した横
  const seen = (e) => { const q = e.getBoundingClientRect(); return turned ? { w: q.height, h: q.width } : { w: q.width, h: q.height }; };
  const tb = seen(to), th = foeImg === to && foeImg.naturalWidth ? foeImg.naturalHeight * Math.min(tb.w / foeImg.naturalWidth, tb.h / foeImg.naturalHeight) : tb.h * (all ? 0.9 : 0.8);
  // 敵が分かる大きさまでに抑え、成績の段で大きくする。大きさは「敵の輪」の大きさとして部品へ渡す
  const k = BFB.cl(th / 170, 0.62, 1.12) * BEAT_QUEST_FX_GROW[tier] * (ally ? 1 : (all ? 1.7 : 1.3) - 0.5 * rate), ring = document.createElement('i'); // 敵の攻撃は、よく防ぐほど小さい
  ring.setAttribute('data-attack-target', ''); ring.style.cssText = `position:absolute;left:50%;top:50%;width:${168 * k}px;height:${168 * k}px;margin:${-84 * k}px 0 0 ${-84 * k}px;visibility:hidden;pointer-events:none`;
  const at = document.createElement('i'); at.style.cssText = 'position:absolute;pointer-events:none;visibility:hidden'; const tq = to.getBoundingClientRect(), dx = tq.left + tq.width / 2 - rr.left - rr.width / 2, dy = tq.top + tq.height / 2 - rr.top - rr.height / 2;
  at.style.left = `${root.offsetWidth / 2 + (turned ? dy : dx)}px`; at.style.top = `${root.offsetHeight / 2 + (turned ? -dx : dy)}px`; at.appendChild(ring); cam.appendChild(at);
  const key = 'bq'; me.setAttribute('data-boost-ally', key); to.setAttribute('data-boost-foe', ''); if (ally) foeImg.parentElement.setAttribute('data-enemy-art-box', '');
  const old = new Set(root.getAnimations({ subtree: true })), own = [], move = (e, f, o) => { if (!e) return; const a = e.animate(f, { fill: 'both', ...o }); own.push(a); };
  host.appendChild(G.box); G.box.style.visibility = '';
  const undo = () => { root.querySelectorAll('.bqx-ko').forEach((e) => e.remove()); own.forEach((a) => { try { a.cancel(); } catch (e) {} }); at.remove(); me.removeAttribute('data-boost-ally'); to.removeAttribute('data-boost-foe'); foeImg.parentElement.removeAttribute('data-enemy-art-box'); };
  const plan = { id: ++G.seq, born, kind: 'act', key: kind.act, act: kind.act, v: 0, seed: 0, unique, crit: wantCrit, skill: tech, time, slotIndex: key, me: battleFxBoostActorKey({ ...ALL_PLAYER_MONSTERS[sp], id: sp, colors }), T, hit: time.hit, rate: 1, mute: true };
  let se = null; try { se = S.start(plan); } catch (e) { se = null; } if (!se) { undo(); park(); root.classList.remove('bqx'); return null; }
  const hit = time.hit, end = ko ? Math.max(2850, hit + 1750) : Math.max(1500, Math.min(2050, hit + (unique ? 1050 : 900)));
  // 見せ場: 溜めの間に暗くして使う子へ寄り、当たる所で敵へ寄る。当たりの揺れは段で大きくする
  const fx = (dx * 100) / rr.width + 50, fy = (dy * 100) / rr.height + 50, amp = (ally ? [0, 3, 5, 9][tier] : 3 + 6 * (1 - rate)) * (ko ? 1.3 : 1);
  if (!turned && unique) { cam.style.transformOrigin = `${fx}% ${fy}%`; move(cam, [{ transform: 'scale(1)', offset: 0 }, { transform: 'scale(1.05)', offset: Math.max(0.05, (hit - 90) / end), easing: 'cubic-bezier(.5,0,.2,1)' }, { transform: `scale(${ko ? 1.26 : 1.16})`, offset: hit / end }, { transform: `scale(${ko ? 1.3 : 1.1})`, offset: Math.min(0.96, (hit + (ko ? 900 : 480)) / end), easing: 'ease-in-out' }, { transform: 'scale(1)', offset: 1 }], { duration: end }); }
  if (shade && (unique || !ally)) move(shade, [{ opacity: 0 }, { opacity: unique ? 0.5 : 0.24, offset: 0.2 }, { opacity: unique ? 0.42 : 0.2, offset: Math.min(0.9, (hit + 260) / end) }, { opacity: 0 }], { duration: end });
  if (amp) { const f = [0, 1, -0.8, 0.55, -0.35, 0.18, 0].map((v, i) => ({ transform: `translate(${v * amp}px,${(i % 2 ? 1 : -1) * v * amp * 0.6}px)` })); move(root.querySelector('.field-bg'), f, { duration: 260, delay: hit, fill: 'none' }); }
  if (!ally) [...hurt.querySelectorAll('.h')].forEach((e, i) => { const p = 1.2 - 0.9 * rate; move(e, [{ transform: 'none' }, { transform: `translate(${(i - 1) * 7 * p}px,${15 * p}px) rotate(${(i % 2 ? 1 : -1) * 9 * p}deg) scale(${1 + 0.1 * p},${1 - 0.16 * p})`, offset: 0.16 }, { transform: `translate(${(i - 1) * -3 * p}px,${-8 * p}px) rotate(${(i % 2 ? -1 : 1) * 3 * p}deg)`, offset: 0.5 }, { transform: 'none' }], { duration: 460, delay: hit + i * 45, easing: 'ease-out', fill: 'none' }); });
  if (!ally) beatQuestFxHurt({ hurt, move, at: hit, el, rate });
  if (ko) beatQuestFxKo({ foeImg, cam, move, at: hit + 380, size: th });
  root.getAnimations({ subtree: true }).forEach((a) => { if (!old.has(a)) a.bqOwn = true; });
  return { hit, end, tier, se: se.map(([t, src, g]) => [t, src, Math.max(-14, 20 * Math.log10(Math.min(1.4, g)))]), stop() { undo(); try { S.halt(); } catch (e) {} park(); } };
};
// 敵の攻撃を受けた子それぞれに、当たりの光と、地面を広がる輪を出す(色は敵の属性。よく防ぐほど小さく薄い)
const BEAT_QUEST_FX_HURT = Object.freeze({ fire: ['#ffd08a', '#ff6a2a'], water: ['#d9f6ff', '#3fb2ff'], wind: ['#e6ffd8', '#58cf74'], earth: ['#ffeccb', '#d99a4e'], light: ['#fffbe0', '#ffd64a'], dark: ['#ead6ff', '#8b4bff'] });
const beatQuestFxHurt = ({ hurt, move, at, el, rate }) => {
  const [c1, c2] = BEAT_QUEST_FX_HURT[el] || BEAT_QUEST_FX_HURT.earth, p = 1.15 - 0.6 * rate, B = hurt.getBoundingClientRect(), turned = Math.abs(B.width - hurt.offsetWidth) > 2;
  [...hurt.querySelectorAll('.h')].forEach((h, i) => {
    const q = h.getBoundingClientRect(), dx = q.left + q.width / 2 - B.left - B.width / 2, dy = q.top + q.height / 2 - B.top - B.height / 2, x = hurt.offsetWidth / 2 + (turned ? dy : dx), y = hurt.offsetHeight / 2 + (turned ? -dx : dy), w = Math.min(190, (turned ? q.width : q.height) * 1.05) * p, d = at + i * 45;
    const mk = (W, H, oy, css) => { const e = document.createElement('i'); e.className = 'bqx-ko'; e.style.cssText = `position:absolute;z-index:6;left:${x - W / 2}px;top:${y + oy - H / 2}px;width:${W}px;height:${H}px;border-radius:50%;opacity:0;pointer-events:none;${css}`; hurt.appendChild(e); return e; };
    move(mk(w, w, 0, `background:radial-gradient(closest-side,#fff,${c1} 24%,${c2} 46%,transparent)`), [{ opacity: 0.95, transform: 'scale(.3)' }, { opacity: 0.85, transform: 'scale(.95)', offset: 0.3 }, { opacity: 0, transform: 'scale(1.2)' }], { duration: 330, delay: d, easing: 'ease-out', fill: 'none' });
    for (const [n, gap] of [[1, 0], [0.7, 90]]) move(mk(w * 1.5 * n, w * 0.5 * n, w * 0.36, `border:3px solid ${c1};box-shadow:0 0 10px ${c2}`), [{ opacity: 0.95, transform: 'scale(.2)' }, { opacity: 0, transform: 'scale(1.35)' }], { duration: 480, delay: d + gap, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'none' });
    for (let j = 0; j < 7; j++) { const a = -0.3 - j * 0.42, r = w * (0.55 + (j % 3) * 0.14), z = 5 + (j * 3) % 6; move(mk(z, z, 0, `background:${j % 2 ? c1 : c2}`), [{ opacity: 1, transform: 'none' }, { opacity: 1, transform: `translate(${Math.cos(a) * r * 0.8}px,${Math.sin(a) * r}px)`, offset: 0.5 }, { opacity: 0, transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r * 0.5}px) scale(.4)` }], { duration: 460, delay: d, easing: 'ease-out', fill: 'none' }); }
  });
};
// とどめ: 止まる → 白く光って震える → 光の粒になって上へ消える。白い全画面の点滅は使わない(光るのは敵の体だけ)
const beatQuestFxKo = ({ foeImg, cam, move, at, size }) => {
  move(foeImg, [{ filter: 'brightness(1) saturate(1)', transform: 'none', opacity: 1, offset: 0 }, { filter: 'brightness(1.5) saturate(.8)', transform: 'translate(-4px,0)', opacity: 1, offset: 0.12 }, { filter: 'brightness(2) saturate(.6)', transform: 'translate(5px,0)', opacity: 1, offset: 0.24 }, { filter: 'brightness(2.8) saturate(.4)', transform: 'translate(-6px,2px) scale(1.02,.97)', opacity: 1, offset: 0.36 },
    { filter: 'brightness(4) saturate(0)', transform: 'translate(0,0) scale(1.06,.94)', opacity: 1, offset: 0.5 }, { filter: 'brightness(5) saturate(0)', transform: 'translate(0,-6px) scale(.86,1.16)', opacity: 0.75, offset: 0.66 }, { filter: 'brightness(5) saturate(0)', transform: 'translate(0,-34px) scale(.2,1.5)', opacity: 0, offset: 1 }], { duration: 1000, delay: at, easing: 'linear', fill: 'both' });
  const box = foeImg.parentElement, mk = (css) => { const e = document.createElement('i'); e.className = 'bqx-ko'; e.style.cssText = `position:absolute;left:50%;top:50%;pointer-events:none;opacity:0;${css}`; box.appendChild(e); return e; }, boom = at + 560, w = size;
  move(mk(`width:${w * 1.5}px;height:${w * 1.5}px;margin:${-w * 0.75}px 0 0 ${-w * 0.75}px;border-radius:50%;background:radial-gradient(closest-side,#fffdf2,#ffe9a6 26%,rgba(255,190,80,.42) 48%,transparent)`), [{ opacity: 0, transform: 'scale(.2)' }, { opacity: 0.95, transform: 'scale(.8)', offset: 0.22 }, { opacity: 0, transform: 'scale(1.25)' }], { duration: 620, delay: boom, easing: 'ease-out', fill: 'none' });
  move(mk(`width:${w * 1.3}px;height:${w * 1.3}px;margin:${-w * 0.65}px 0 0 ${-w * 0.65}px;border-radius:50%;border:4px solid #ffeeb8;box-shadow:0 0 14px #ffc861`), [{ opacity: 1, transform: 'scale(.2,.12)' }, { opacity: 0, transform: 'scale(1.7,1)' }], { duration: 560, delay: boom + 40, easing: 'cubic-bezier(.1,.7,.3,1)', fill: 'none' });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = w * (0.18 + 0.32 * ((i * 37) % 11) / 11), s = 6 + (i * 5) % 9, x = Math.cos(a) * d, y = Math.sin(a) * d * 0.8; move(mk(`width:${s}px;height:${s}px;margin:${-s / 2}px;border-radius:50%;background:radial-gradient(circle,#fff,#ffe08a 45%,transparent 72%)`), [{ opacity: 0, transform: `translate(${x * 0.4}px,${y * 0.4}px) scale(.4)` }, { opacity: 1, transform: `translate(${x}px,${y}px) scale(1.2)`, offset: 0.25 }, { opacity: 0, transform: `translate(${x * 1.25}px,${y - w * (0.5 + (i % 4) * 0.12)}px) scale(.3)` }], { duration: 900 + (i % 5) * 70, delay: boom + (i % 4) * 35, easing: 'cubic-bezier(.2,.6,.4,1)', fill: 'none' }); }
};
