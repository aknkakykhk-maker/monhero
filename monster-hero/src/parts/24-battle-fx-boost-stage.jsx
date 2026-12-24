// ==================== モンヒロバトルの技の演出の強化: 戦いの画面への置き方(台帳 r1222-007) ====================
//   battleFxBoostPlanOf … いまの1発を強化した演出で出せるかを決める(出せなければ null = 今までの演出のまま)。60-app が呼ぶ
//   BattleFxBoostStage … 戦いの画面に1つだけ置く canvas。71 が置く。数字の札(z 6460)より下・盤面(z 6450)より上
//   ★続けて打つと、前の技の余韻と次の技が重なる。技ごとに時計を持つので両方を描ける。同じ子が続けて打つときは、前の姿の場所から続ける
//   ★canvas に描いているあいだだけ、画面の側の敵と使う子を隠す。次の行動が始まる前(T)には必ず画面の側へ返す
const BATTLE_FX_BOOST_Z = 6455;
const BATTLE_FX_BOOST_FRAME_MS = 28; // 演出の絵を描き直す間(毎秒30コマ。社長が OK した見本の動画と同じ細かさ)。画面のほかの所は今まで通りの速さで動く
const BATTLE_FX_BOOST_DENSITY = Object.freeze({ full: 1, lite: 0.75 }); // canvas の細かさ(CSS の 1px あたり)

// 技の種類。{ kind:'fire'|'bolt'|'floriel', key, v, seed } か null
const battleFxBoostKindOf = (attackerId, skillName, unique) => {
  if (!attackerId || !skillName || typeof skillMotionSlotOf !== 'function') return null;
  const slot = skillMotionSlotOf(attackerId, skillName, !!unique);
  if (slot && slot.monId === 'Floriel') return attackerId === 'Floriel' ? { kind: 'floriel', key: `${slot.kind === 'unique' ? 'u' : 'n'}${slot.index}`, v: 0, seed: 0 } : null; // 受け継いだほかの子には変身が無い
  const act = battleFxBoostActOf(skillName, !!unique);
  if (act) return { kind: 'act', key: act.act, act: act.act, v: 0, seed: 0 };
  const anim = { motion: 'default', skillName, ...(unique ? { charge: false } : {}) };
  // その子だけの見せ場の動き(パンドラの2体・水・歌など)は、まだ今までのまま
  if (!skillAttackThemeOf(attackerId, skillName, !!unique)) { const m = ALL_PLAYER_MONSTERS[(slot && slot.monId) || attackerId]; if (m && m.atkMotion && m.atkMotion !== 'default') return null; }
  const theme = themedAttackKindOf(anim, attackerId), elem = theme === 'fire' ? 'fire' : theme ? battleFxRenewElemOf(theme) : null;
  if (elem !== 'fire' && elem !== 'bolt') return null;
  // ★炎・雷を属性でひとまとめに当てる作りは止めている(社長 2026-12-22「全部属性チックになってるのが気になった」)。技ごとの「動きの型 + 味付け」へ作り直すまでは、測る道具だけが使う
  if (!(typeof window !== 'undefined' && window.__mhBattleFxBoostElement === true)) return null;
  // 当たりの形は技の順番で3通りに分ける(どの技も同じ形にしない)
  const i = slot ? slot.index : 0;
  return { kind: elem, key: theme, v: i % 3, seed: i };
};
// その技に要る組の絵
const battleFxBoostSetsOf = (info) => {
  if (!info) return [];
  if (info.kind === 'act') { const e = BATTLE_FX_BOOST_ELEM_SETS[info.act]; return ['acts', ...(e ? [e] : [])].map((name) => ({ name, ...BATTLE_FX_BOOST_SHEETS[name] })); }
  const base = BATTLE_FX_BOOST_SHEETS[info.kind], out = [{ name: info.kind, ...base }];
  if (info.kind === 'floriel' && info.key !== 'n1' && info.key !== 'u8') { // ♪ぽっけ♪の技ごとの4コマ
    const sh = BATTLE_FX_RENEW_SHEETS[info.key === 'u5' ? 'floriel-u6' : `floriel-skill-${info.key}`];
    if (!sh) return [];
    const sprites = {}; for (let i = 0; i < sh.n; i++) sprites[i] = [i * sh.w, 0, sh.w, sh.h];
    out.push({ name: `art:${info.key}`, src: sh.src, sprites });
  }
  return out;
};
const battleFxBoostActorKey = (mon) => (mon ? `me:${mon.id}|${mon.imgUrl || ''}|${mon.colors ? JSON.stringify(mon.colors) : ''}` : '');

let battleFxBoostSeq = 0;
// いまの1発の段取り。motionMs = 今までの動きの待ち時間、msOf = 戦いの速さで縮める関数(60-app の battleMs)
//   返す物: hit = 数字を出すまで / rest = 数字から次の行動まで(どちらも ×1 の ms)。hit + rest は今までの待ち時間の合計と同じ
const BATTLE_FX_BOOST_COPY = '[data-ai-copy-art]'; // ソラシドのAIコピーの絵(空いたマス・5列目・小窓のどれでも、画面に1つ)
const battleFxBoostAllySel = (slot) => (slot === 'copy' ? BATTLE_FX_BOOST_COPY : `[data-boost-ally="${slot}"]`);
const battleFxBoostPlanOf = ({ mon, slotIndex, attackerSkill, unique, crit = false, motionMs, tailMs = 250, total = 0, copy = false, msOf }) => { // total = 次の行動までの合計が決まっている時(AIコピー)。copy = コピーのいる場所から出す
  // tailMs = 当たった後に数字を出し終えるまでの長さ(連撃)。次の行動までの合計を今より長くしない
  const r = BATTLE_FX_BOOST.renderer;
  if (!r || !BATTLE_FX_BOOST.shown || !BATTLE_FX_BOOST.usable() || !mon || !(motionMs > 0 || total > 0) || (copy && !document.querySelector(BATTLE_FX_BOOST_COPY))) return null;
  const rate = 1000 / Math.max(1, msOf(1000));
  if (rate > 4.05) return null; // 演奏で止まっていた分の追いつき(×4 より速い)は、今までの演出のまま
  const info = battleFxBoostKindOf(mon.id, attackerSkill, unique);
  if (!info || !battleFxBoostSetsOf(info).length || !battleFxBoostSetsOf(info).every((s) => r.hasSet(s.name))) return null;
  const me = battleFxBoostActorKey(mon);
  if ((info.kind !== 'act' && !r.actorOf(me)) || (info.kind === 'floriel' && !r.actorOf(`${me}|after`))) return null; // 使う子の絵がまだなら今までの演出
  const T = total || (unique ? 650 : 0) + motionMs + 550, time = info.kind === 'act' ? battleFxBoostActTime({ act: info.act, skill: attackerSkill, unique: !!unique, crit: !!crit }, T) : null;
  if (info.kind === 'act' && !time) return null; // 技の長さに収まらない型は使わない
  const hit = time ? time.hit : battleFxBoostHitMs(info, unique);
  if (hit > T - Math.max(250, tailMs)) return null;
  if (!BATTLE_FX_BOOST_TRIAL.next()) return null; // デバッグの新旧の比べ。ふつうはいつも真
  return { id: ++battleFxBoostSeq, born: performance.now(), ...info, unique: !!unique, crit: !!crit, skill: attackerSkill, time, slotIndex, copy, me, after: mon.id === 'Floriel', T, hit, rest: T - hit, rate };
};
const battleFxBoostHitMs = (info, unique) => (info.kind === 'floriel' ? (unique ? 1190 : info.key === 'n1' ? 690 : 710) : unique ? 760 : 390);

// 手札に入った技の、今までの動きの長さ(先に組み立てておくための見積もり。打つ時は 60-app が決めた長さを使う)
const battleFxBoostMotionMs = (mon, name, unique) => { const themed = skillAttackThemeOf(mon.id, name, !!unique), motion = themed ? 'default' : mon.atkMotion; return themedAttackMotionMs(mon.id, motion, name, !!unique) ?? battleFxBoostOldMotionMs(motion, unique); };
// その子だけの動き(歌・水・2人など)で打つ技の、今までの待ち時間(60-app の、動きごとの待ち時間と同じ数)
const battleFxBoostOldMotionMs = (motion, unique) => ({ kenshiTwinBlade: 560, pandoraDualThunder: 900, arkHolyRain: ARK_HOLY_RAIN_MOTION_MS, miaSongNotes: MIA_SONG_NOTES_MOTION_MS, waterBurst: WATER_BURST_MOTION_MS, floatStab: unique ? 700 : 650 })[motion] || (unique ? 500 : 450);

// 音: 今までの録音の音を、新しい当たる時刻に合わせて鳴らす
const battleFxBoostPlaySe = (plan, msOf) => {
  if (plan.kind === 'act') return; // 型の音は 24-battle-fx-boost-player.jsx が鳴らす
  const I = plan.hit, U = plan.unique, se = [];
  if (plan.kind === 'fire') { se.push(['fireCast', 20], [U ? 'fireBig' : 'fireHit', I]); if (U) se.push(['fireCast', 500], ['fireHit', I + 250]); }
  else if (plan.kind === 'bolt') se.push(['elecCharge', 20], ['thunder', I - 20]);
  else { // 専用の1本は「放つと着弾にそろう」作りなので、その分だけ前から鳴らす
    const row = BATTLE_FX_RENEW_FLORIEL[plan.key], sp = skillFxSpecOf(`Floriel-${plan.key}`), before = plan.key === 'u5' ? 970 : (row && row.hit) || (sp && sp.hit) || 400;
    se.push(['magicCast', 0], ['holyHit', U ? 470 : 320], [plan.key === 'u5' ? 'florielU6' : `floriel:${plan.key}`, Math.max(0, I - before + ((row && row.se) || 0))]);
    if (U) se.push(['iceHit', I + 680]);
  }
  battleFxRenewPlaySe({ kind: 'boost', spec: { fx: [], se } }, msOf);
};

// 使う子の絵を1枚に焼く(染めた色のまま)。札と同じ大きさのそろえ方にする
const battleFxBoostBake = async (mon, src, size) => {
  const def = monsterBattleArtScaleOf(mon.id, src), opts = { baseId: mon.id, src, masuColors: mon.colors };
  if (!def) return bakeDyedMonsterCanvas(opts, size);
  const raw = await _bakeDyedMonsterCanvasRaw(opts, size); if (!raw) return null;
  // 拡大した絵は札の四角からはみ出す。四角のまま描くと端が切れるので(2026-12-23 フロリエルの輪と足)、はみ出す分だけ canvas を広げ、出す時に同じだけ大きく置く(pad)
  const pad = Math.max(1, def.scale + 2 * Math.max(Math.abs(def.tx), Math.abs(def.ty))), k = document.createElement('canvas'); k.width = k.height = Math.ceil(size * pad); k.pad = k.width / size;
  const x = k.getContext('2d'); x.imageSmoothingQuality = 'high'; const z = size * def.scale, o = (k.width - z) / 2;
  x.drawImage(raw, o + def.tx * size, o + def.ty * size, z, z); raw.width = raw.height = 1; return k;
};

// 数字と CRITICAL! を、技の絵より手前に出す。敵の舞台(main)は大きさの入れ物なので、中の物は外の canvas より前へ出られない。
//   舞台とぴったり同じ場所に置いた入れ物([data-boost-over])へ移して描く。強化した演出が使えない時は、今までの場所のまま
const BattleFxBoostOver = ({ children }) => {
  const [host, setHost] = React.useState(null);
  React.useLayoutEffect(() => { const h = document.querySelector('[data-boost-over]'); if (h !== host) setHost(h); });
  return host && host.isConnected ? ReactDOM.createPortal(children, host) : children;
};
const BattleFxBoostOverHost = () => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current, main = el && el.parentElement && el.parentElement.querySelector('[data-battle-stage]'); if (!main) return undefined;
    const fit = () => Object.assign(el.style, { left: `${main.offsetLeft}px`, top: `${main.offsetTop}px`, width: `${main.offsetWidth}px`, height: `${main.offsetHeight}px` });
    if (typeof ResizeObserver !== 'function') { fit(); return undefined; } // 見張り始めると、同じコマの描く前に1回呼ばれる(ここで測ると、画面の配置の計算を余分に1回させる)
    const ro = new ResizeObserver(fit); ro.observe(main); ro.observe(el.parentElement); return () => ro.disconnect();
  }, []);
  return <div ref={ref} data-boost-over className="absolute pointer-events-none" style={{ zIndex: 6460 }}/>;
};
// 運の帯の置き場所(画面の上からの px)。敵の円の下のふちのすぐ下。円が見つからなければ null(今までの場所)
const battleFxBoostBannerTop = () => { const e = typeof document !== 'undefined' && document.querySelector('[data-attack-target]'), r = e && e.getBoundingClientRect(); return r && r.height ? Math.round(r.bottom + 6) : null; };
// ふつうの技の技名(社長 2026-12-22「1-A 敵の足もと」)。敵の円の下のふちに、薄い地と太いふちの字で出す。助手の吹き出しにかかる時は、そのすぐ上
//   場所と大きさを替える時は、この表だけを直す。必殺技の帯(SpecialMoveFx)は今までどおり
const BATTLE_FX_BOOST_NAME = Object.freeze({ px: 20, pxLow: 17, pxNarrow: 14, pad: 22, ground: 'rgba(70,10,18,.5)', edge: 'rgba(16,6,14,.96)' });
const BattleFxBoostName = ({ text, place, foe = false }) => {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current, at = el && place(); if (!at) { if (el) el.style.visibility = 'hidden'; return; }
    const V = BATTLE_FX_BOOST_NAME, { ring, bub, W, H, cards } = at, n = Math.max(1, [...text].length), w = Math.min(W, 2 * Math.min(ring.x, W - ring.x)) - 24, px = Math.min(W < 360 ? V.pxNarrow : H < 700 ? V.pxLow : V.px, Math.floor((w - V.pad * 1.3) / n)), h = Math.round(px * 1.3) + (W < 360 ? 0 : 4), low = ring.y + ring.h / 2;
    // 敵の技: 相手を狙う技は狙われた枠の上のふち、全体攻撃は枠の並びの真ん中。自分だけの技は、味方の技と同じ敵の足もと
    if (cards && cards.length) {
      const party = cards.length > 1, a = cards[0], b = cards[cards.length - 1], x0 = party ? (a.x + b.x) / 2 : a.x, room = party ? Math.min(W, 2 * Math.min(x0, W - x0)) - 24 : Math.min(a.w + 14, 2 * Math.min(x0, W - x0) - 4), p2 = Math.max(12, Math.min(party ? 21 : W < 360 ? 14 : 17, Math.floor((room - 18) / (n * 1.04)))), half = (p2 * n * 1.04 + 16) / 2, x = Math.max(half, Math.min(W - half, x0)), h2 = Math.round(p2 * 1.3) + (W < 360 ? 0 : 3);
      const top = a.y - a.h / 2, y2 = party ? (b.y - b.h / 2 > a.y + a.h / 2 ? (a.y + a.h / 2 + b.y - b.h / 2) / 2 - h2 / 2 : top - h2 / 2) : top + 7 - h2 / 2;
      Object.assign(el.style, { visibility: '', left: `${x}px`, top: `${y2}px`, height: `${h2}px`, lineHeight: `${h2}px`, fontSize: `${p2}px`, padding: party ? `0 ${V.pad}px` : '0 8px' }); return;
    }
    // 敵の輪が低い画面(縦320・横)では、ダメージの数字が輪いっぱいに出る。低いぶんだけ、数字の下へ逃がす
    const drop = Math.min(h, Math.max(0, Math.round((100 - ring.h) * 0.6)));
    const y = Math.min(low - h + 2 + drop, bub && bub.y - bub.h / 2 > ring.y - ring.h / 2 ? bub.y - bub.h / 2 - h - 1 : Infinity);
    Object.assign(el.style, { visibility: '', left: `${ring.x}px`, top: `${y}px`, height: `${h}px`, lineHeight: `${h}px`, fontSize: `${px}px` });
  }, [text]);
  const V = foe ? { ...BATTLE_FX_BOOST_NAME, ground: 'rgba(58,16,82,.5)', edge: 'rgba(20,6,30,.96)' } : BATTLE_FX_BOOST_NAME;
  return <div ref={ref} data-boost-name className="absolute whitespace-nowrap font-black text-white" style={{ transform: 'translateX(-50%)', padding: `0 ${V.pad}px`, letterSpacing: '.04em', WebkitTextStroke: `.28em ${V.edge}`, paintOrder: 'stroke', background: `linear-gradient(90deg,transparent,${V.ground} 22%,${V.ground} 78%,transparent)` }}>{text}</div>;
};

// tactics = タクティクス系の戦いか。敵の攻撃の強化・必殺技の映像・EXスキルのカットインはタクティクス系だけなので、ほかの戦いではその用意(絵・音・染めた立ち絵)をしない
const BattleFxBoostStage = ({ tactics = true, anim, foe = null, foeId: foeKey = null, slots, hand, enemyArt = '', load = 'RICH', eco = false, api = null, extraSets = null }) => { // api = ほかの遊びが、この舞台を直に動かすための口(39-beat-quest-fx.jsx)。extraSets = 名前の表に無い技に要る組の絵
  const boxRef = React.useRef(null), shadeRef = React.useRef(null), underRef = React.useRef(null), hideRef = React.useRef(null), live = React.useRef(null), setsRef = React.useRef(null); setsRef.current = extraSets;
  const usable = BATTLE_FX_BOOST.usable({ load, eco }), foeId = tactics ? foeKey : null;


  // 開く・手放す。軽さの設定を途中で変えたときも、ここで手放す
  React.useLayoutEffect(() => {
    const shadeEl = shadeRef.current; if (!usable || !shadeEl) return undefined;
    const cv = BATTLE_FX_BOOST.enter(boxRef.current, shadeEl.nextSibling), r = BATTLE_FX_BOOST.renderer; if (!cv || !r) return undefined; // 暗くする面のすぐ手前に置く
    const Q = BATTLE_FX_BOOST.quality, S = live.current = { plays: [], raf: 0, last: 0, h: 0, hidden: '', baking: new Set(), alive: true };
    BATTLE_FX_BOOST.shown = true;
    const fine = () => (typeof window.__mhBattleFxBoostDensity === 'number' ? window.__mhBattleFxBoostDensity : BATTLE_FX_BOOST_DENSITY[Q.level]); // 測る道具だけが上書きする
    // canvas の高さは、技の絵が届く所まで(手札の所は塗らない)。幅は画面いっぱい
    const host = cv.parentElement, W = () => (S.wh ? S.wh[0] : host.offsetWidth), H = () => (S.wh ? S.wh[1] : host.offsetHeight); // S.wh・plan.at = 呼ぶ側が先にまとめて測った大きさと場所(画面の並べ直しを何度も起こさない)
    const size = (need) => { const h = Math.min(H(), Math.ceil(need / 8) * 8); if (S.h !== h) { S.h = h; cv.style.height = `${h}px`; } r.resize(W(), h, fine()); };
    // 画面の上の四角を、canvas の中の場所へ直す(画面を自前で 90 度回しているときも)
    const local = (el) => {
      if (!el) return null; const a = host.getBoundingClientRect(), b = el.getBoundingClientRect(); if (!b.width || !b.height) return null;
      const near = (p, q) => Math.abs(p / q - 1) < 0.2, turned = Math.abs(a.width - W()) > 2 && !near(a.width, W()) && near(a.width, H()), z = a.width / (turned ? H() : W()) || 1; // z = 必殺技で画面全体を少し拡大している分
      const dx = (b.left + b.width / 2 - a.left - a.width / 2) / z, dy = (b.top + b.height / 2 - a.top - a.height / 2) / z;
      return turned ? { x: W() / 2 + dy, y: H() / 2 - dx, w: b.height / z, h: b.width / z } : { x: W() / 2 + dx, y: H() / 2 + dy, w: b.width / z, h: b.height / z };
    };
    // その絵に、いま掛かっている CSS の変形(host の中の分だけ)
    const warpOf = (el) => { const DM = window.DOMMatrix; if (!DM) return { a: 1, b: 0, c: 0, d: 1 }; let m = new DM(); for (let e = el; e && !e.contains(host); e = e.parentElement) { const c = window.getComputedStyle(e), t = c.transform; if (t && t !== 'none') m = new DM(t).multiply(m); if (c.scale && c.scale !== 'none') { const [x, y = x] = c.scale.split(' ').map(Number); m = new DM([x, 0, 0, y, 0, 0]).multiply(m); } if (c.rotate && c.rotate !== 'none') m = new DM().rotate(parseFloat(c.rotate)).multiply(m); } return m; };
    const hide = (text) => { if (S.hidden !== text && hideRef.current) { S.hidden = text; hideRef.current.textContent = text; } };
    // 技のあいだは、待機の動き(くり返し続ける CSS の動き)を止める。暗くした後ろで動かし続けると、それだけで CPU の半分を使う。
    //   止めるのは「ずっとくり返す物」だけ(数字の札や出てくる動きは止めない)。CSS の側で止めるので、終われば続きから動く
    const hold = () => { if (S.held) return; S.held = []; try { const root = cv.closest('[data-battle-speed]'); for (const a of document.getAnimations()) { const e = a.effect && a.effect.target; if (!e || !root || !root.contains(e) || a.effect.getTiming().iterations !== Infinity || e.closest('[data-enemy-popups]')) continue; S.held.push(e); } S.held.forEach((e) => e.setAttribute('data-boost-hold', '')); } catch (e) {} };
    const unhold = () => { if (S.held) S.held.forEach((e) => e.removeAttribute('data-boost-hold')); S.held = null; };
    const endAct = () => { if (S.act) { S.act.stop(); S.act = null; } };
    const stop = () => { endAct(); S.extra = null; S.inked = false; cancelAnimationFrame(S.raf); S.raf = 0; S.plays = []; hide(''); unhold(); S.box = null; if (shadeRef.current) { shadeRef.current.style.opacity = '0'; shadeRef.current.style.display = 'none'; } cv.style.display = 'none'; if (!r.dead) r.clear(); cv.style.visibility = 'hidden'; Q.rest(); };
    const enemyImg = () => { const box = document.querySelector('[data-enemy-art-box]'), L = box ? box.querySelectorAll('img') : []; return L.length === 1 && L[0].complete && L[0].naturalWidth ? L[0] : null; };

    // 使う子の枠と敵の輪から、組み立ての大きさと向きを決める
    const geoOf = (slot, given) => {
      const ring = given ? given.ring : local(document.querySelector('[data-attack-target]')), art = given ? given.art : local(document.querySelector(battleFxBoostAllySel(slot))); if (!ring || !art) return null;
      const boss = !!document.querySelector('[data-boost-foe="boss"]'), k = BFB.cl(Math.min(ring.w, ring.h) / 168, boss ? 0.85 : 0.55, 1.3), w = W() / k, h = H() / k, mirror = art.x > W() / 2 + 4, mx = (x) => (mirror ? w - x / k : x / k);
      return { ring, art, k, w, h, mirror, mx, kb: boss ? 1 / 3 : 1 }; // kb: 大きく出る敵(ムーなど)は、押され方を3分の1に
    };
    // 動きの型の用意。空回しは同じ技・同じ場所なら使い回す
    const readyActs = (act) => { const e = BATTLE_FX_BOOST_ELEM_SETS[act]; if (!r.hasSet('acts') || (e && !r.hasSet(e))) return false; if (!S.kit) { S.kit = battleFxBoostActKit(); S.recipes = battleFxBoostRecipes(S.kit); } if (S.kit.r !== r) S.kit.bind(r); if (e) S.kit.bindSet(e); return true; };
    const sims = new Map();
    const simOf = (p, geo) => { const key = [p.act, p.skill, !!p.unique, !!p.crit, p.lv, p.time.key, geo.k.toFixed(3), geo.kb, geo.mirror, Math.round(geo.A.x), Math.round(geo.A.y), Math.round(geo.E.x), Math.round(geo.E.y), geo.near || 0, geo.lift || 0, geo.burst || 0].join(); let v = sims.get(key); if (!v) { if (sims.size > 40) sims.clear(); v = battleFxBoostActSim(S.kit, S.recipes, p, geo); sims.set(key, v); } return v; };
    // 手札に入った型を、手の空いた時に1つずつ空回ししておく
    S.queue = []; const simNext = () => { S.simTimer = 0; if (!S.alive || !S.queue.length) return; if (S.raf || S.act) { S.simTimer = setTimeout(simNext, 250); return; } const [slot, p] = S.queue.shift(); if (!readyActs(p.act)) { if ((p.wait = (p.wait || 0) + 1) < 40) S.queue.push([slot, p]); S.simTimer = setTimeout(simNext, 250); return; } const g = geoOf(slot); if (g) simOf(p, { k: g.k, w: g.w, kb: g.kb, mirror: g.mirror, A: { x: g.mx(g.art.x), y: g.art.y / g.k, s: g.art.h / g.k * 1.07 }, E: { x: g.mx(g.ring.x), y: g.ring.y / g.k } }); S.simTimer = setTimeout(simNext, 24); };
    S.placeFoe = (plan) => { const at = S.place(); return at && { ...at, cards: (plan.targets.length > 1 ? plan.targets.filter((i) => i !== 'copy') : plan.targets).map((i) => { const e = document.querySelector(battleFxBoostAllySel(i)); return local(e && (e.closest('[data-ai-copy-float]') || e.closest('[data-slot-index]') || e)); }).filter(Boolean) }; };
    S.place = () => { const ring = local(document.querySelector('[data-attack-target]')); return ring && { ring, bub: local(document.querySelector('[data-assistant-bubble]')), W: W(), H: H() }; };
    S.start = (plan) => {
      if (r.dead) return;
      const from = plan.copy ? 'copy' : plan.slotIndex, g0 = geoOf(from, plan.at); if (!g0) return; const { ring, art, k, w, h, mirror, mx, kb } = g0;
      size(plan.at ? H() : Math.max(S.plays.length ? S.h : 0, art.y + (plan.kind === 'floriel' ? 190 : 84) * k, ring.y + 210 * k));
      const A = { x: mx(art.x), y: art.y / k, s: art.h / k * 1.07 }, E = { x: mx(ring.x), y: ring.y / k };
      if (plan.kind === 'act') {
        const ally = document.querySelector(battleFxBoostAllySel(from)), enemy = document.querySelector('[data-boost-foe]'), eb = plan.at ? plan.at.foe : local(enemy); if (!ally || !enemy || !eb) return;
        if (!readyActs(plan.act)) return;
        endAct(); if (!plan.at) hold(); S.kit.ghost = r.actorOf(plan.me) || null; if (plan.act === 'daisuki') plan.twins = battleFxBoostTwins.get(plan.me); S.kit.lite = Q.level === 'lite';
        if (shadeRef.current) shadeRef.current.style.display = plan.unique ? '' : 'none';
        S.act = battleFxBoostActPlay(simOf(plan, { k, w, kb, mirror, A, E, near: plan.at ? plan.at.near : 0, lift: plan.at ? plan.at.lift : 0, burst: plan.at ? plan.at.burst : 0 }), plan, { ally, enemy, under: underRef.current, shade: shadeRef.current });
        S.act.t0 = S.act.lead(performance.now() - plan.born); S.act.rate = plan.rate; S.act.geo = { k, w, mirror, E, box: eb }; S.act.boss = kb < 1; // 大きい絵は canvas に写さない(ぼやけて重い)
        S.drawn = 0; if (!S.raf) { S.last = 0; S.raf = requestAnimationFrame(frame); }
        return S.act.heard;
      }
      const sets = battleFxBoostSetsOf(plan), K = battleFxBoostKit(r, plan.kind);
      const p = { K, c: r, A, E, W: w, H: h, boss: kb < 1, T: plan.T, big: plan.unique, U: plan.unique, v: plan.v, seed: plan.seed, place: BATTLE_FX_RENEW_FLORIEL[plan.key] || { size: 1.7, y: -0.12 }, art: sets[1] ? [0, 1, 2, 3].map((i) => r.sprite(sets[1].name, String(i))) : null };
      const fx = plan.kind === 'fire' ? battleFxBoostFire(p) : plan.kind === 'bolt' ? battleFxBoostBolt(p) : plan.key === 'n1' ? battleFxBoostGust(p) : battleFxBoostBloom(p);
      const me = r.actorOf(plan.after ? `${plan.me}|after` : plan.me), now = performance.now();
      const play = { plan, fx, k, w, mirror, K, E, at: now, enemy: null, pose: null, fromPose: null, cut: false };
      // 同じ子の前の技がまだ戻り切っていなければ、その姿の場所から続ける
      for (const q of S.plays) if (q.plan.slotIndex === plan.slotIndex && q.plan.copy === plan.copy && !q.cut) { q.cut = true; if (q.pose && !q.pose.done) play.fromPose = q.pose; }
      const o = play.o = { t: 0, w: 0, q: 0, im: plan.kind === 'floriel' ? r.actorOf(plan.me) : me, im2: me,
        me: (x, y, s, rot = 0, im = o.im, a = 1, tint = 0) => { if (!play.cut) K.body(im, x, y, s, rot, a, tint); },
        from: (P) => { let R = P; const f = play.fromPose; if (f && o.t < 150) { const u = BFB.smooth(BFB.cl(o.t / 150)); R = { ...P, x: BFB.lerp(f.x, P.x, u), y: BFB.lerp(f.y, P.y, u), s: BFB.lerp(f.s, P.s, u) }; } play.pose = R; return R; } };
      S.plays.push(play);
      if (S.plays.length > 3) S.plays.shift(); // ×4 で続けて打つとき、余韻を積みすぎない
      cv.style.visibility = 'visible'; cv.style.display = ''; if (shadeRef.current) shadeRef.current.style.display = ''; hold(); // 技が出ていないあいだは、重ねる面そのものを置かない
      S.drawn = 0; if (!S.raf) { S.last = 0; S.raf = requestAnimationFrame(frame); }
    };

    // 敵の攻撃。味方の技と同じ1枚の canvas・同じ時計で動かす(技の後ろに続くだけなので、同時には動かない)
    const bossParts = (img, id, h) => { // ムー2体: 体と腕を切り分けた絵。画面で出る大きさに縮めてから1回だけ作る
      const w0 = img.naturalWidth, h0 = img.naturalHeight, f = Math.min(1, 640 / Math.max(w0, h0)), W0 = Math.round(w0 * f), H0 = Math.round(h0 * f), key = `boss:${id}:${img.currentSrc || img.src}`; if (S.boss && S.boss.key === key) return S.boss;
      const src = S.kit.cv(W0, H0); src.getContext('2d').drawImage(img, 0, 0, W0, H0); src.naturalWidth = W0; src.naturalHeight = H0; src.src = key;
      const cut = S.kit.foes.arms(src, id), wr = (cv, n) => { const sp = r.actor(`${key}:${n}`, cv, 640); return S.kit.wrap(sp); }, arms = { body: wr(cut.body, 'body'), arms: cut.arms.map((a, i) => ({ ...a, im: wr(a.im, `arm${i}`) })) }, im = { ...wr(src, 'all'), naturalWidth: W0, naturalHeight: H0 };
      [src, cut.body, ...cut.arms.map((a) => a.im)].forEach((c) => { c.width = c.height = 1; }); return (S.boss = { key, arms, im });
    };
    S.startFoe = (plan) => {
      const need = battleFxBoostFoeSets(plan.foeId); if (r.dead || !need.length || !readyActs()) return; need.slice(1).forEach((n) => { if (r.hasSet(n)) S.kit.bindSet(n); });
      if (!S.kit.foes) S.kit.foes = battleFxBoostFoes(S.kit, S.recipes);
      const box = document.querySelector('[data-boost-foe]'), eb = local(box), img = box && box.querySelector('img'); if (!box || !eb || !img || !img.naturalWidth) return;
      // 敵の絵は箱の中に収めて(object-fit: contain)出しているので、見えている高さと足もとを絵の割合から出す
      const f = Math.min(eb.w / img.naturalWidth, eb.h / img.naturalHeight), h = img.naturalHeight * f, boss = box.dataset.boostFoe === 'boss', big = !!S.kit.foes.big[plan.foeId], parts = big ? bossParts(img, plan.foeId, h) : null;
      const kids = plan.targets.map((i) => document.querySelector(battleFxBoostAllySel(i))), TG = kids.map((k, n) => { const a = local(k); return a && { x: a.x, y: a.y + a.h * 0.46, h: a.h * 0.92, box: a.h, top: a.y - a.h / 2, res: plan.results[n] || 'hit' }; }); if (TG.some((t) => !t)) return; TG.forEach((t, n) => { t.art = plan.targets[n] !== 'copy' && !!r.actorOf(battleFxBoostActorKey((S.mons || [])[plan.targets[n]])); });
      if (plan.cover && TG.length === 1 && r.actorOf(battleFxBoostActorKey((S.mons || [])[plan.targets[0]]))) { const all = [...document.querySelectorAll('[data-boost-ally]')].map(local).filter(Boolean), t = TG[0], mid = (k) => (Math.min(...all.map((a) => a[k])) + Math.max(...all.map((a) => a[k]))) / 2, x = mid('x') - t.x, y = mid('y') + t.box * 0.46 - t.y; t.hop = { x, y }; t.x += x; t.y += y; t.top += y; }
      if (!TG.length) { const a = local(document.querySelector('[data-boost-ally]')); TG.push({ x: a ? a.x : 60, y: a ? a.y : H() * 0.6, h: 54, box: 58, top: 0, res: 'hit' }); }
      size(H()); endAct(); hold(); S.kit.ghost = null; S.kit.lite = Q.level === 'lite'; if (shadeRef.current) shadeRef.current.style.display = 'none';
      const esp = !big && !boss && r.actor('enemy', img, 384); S.kit.foeIm = parts ? parts.im : esp ? S.kit.wrap(esp) : { width: img.naturalWidth, height: img.naturalHeight, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight, tint: 0 };
      const A = { x: eb.x, y: eb.y + h / 2, s: h, w: img.naturalWidth * f, boss, look: plan.foeId, view: W(), arms: parts && parts.arms, im: parts && parts.im }, geo = { A, TG, W: W(), z: BFB.cl(TG[0].box / 58, 0.8, 1.2), foeTop: eb.y - eb.h / 2 };
      S.act = battleFxBoostFoePlay(battleFxBoostFoeSim(S.kit, plan, geo), plan, { foe: box, kids }, geo); S.act.t0 = S.act.lead(performance.now() - plan.born); S.act.rate = plan.rate;
      S.act.kids = plan.targets.map((i) => i !== 'copy' && r.actorOf(battleFxBoostActorKey((S.mons || [])[i])));
      S.drawn = 0; if (!S.raf) { S.last = 0; S.raf = requestAnimationFrame(frame); }
    };
    const frame = (now) => {
      S.raf = 0; if (!S.alive) return;
      if (!r.dead && S.drawn && now - S.drawn < (S.frameMs || BATTLE_FX_BOOST_FRAME_MS) && now - S.drawn > 0) { if (S.last) Q.frame(now - S.last); S.last = now; S.raf = requestAnimationFrame(frame); return; }
      S.drawn = now;
      if (r.dead) { stop(); return; } // 途中で失われた: 隠していた敵と使う子を戻す。この戦いの残りは今までの演出
      const before = Q.level; if (S.last) Q.frame(now - S.last); S.last = now;
      if (before !== Q.level) size(S.h);
      S.plays = S.plays.filter((p) => { p.o.t = Math.max(0, now - p.at) * p.plan.rate; return p.o.t < p.fx.len; });
      const act = S.act, ta = act ? Math.max(0, now - act.t0) * act.rate : 0; if (act && ta >= act.end) endAct();
      if (!S.plays.length && !S.act && !(S.extra && now - S.extra.t0 < S.extra.to)) { stop(); return; }
      const ex = S.extra, tx = ex ? now - ex.t0 : 0, exOn = !!ex && tx >= ex.from && tx <= ex.to; // extra = 呼ぶ側が同じ面に足す絵(当たりの部品など)
      if (!S.plays.length && !exOn && !(act && act.needs(ta))) { // 技の形が出ていない間は canvas に触らない(その子と敵は CSS で動いている)
        if (S.inked) { r.clear(); cv.style.display = 'none'; S.inked = false; } S.drawn = 0; S.raf = requestAnimationFrame(frame); return;
      }
      if (!S.inked) { S.inked = true; cv.style.display = ''; cv.style.visibility = 'visible'; }
      r.begin(); r.lite = Q.level === 'lite';
      let shade = 0, bloom = 0, css = '';
      for (const p of S.plays) { const { fx, o } = p, I = fx.I, t = o.t; o.w = t > I ? t - Math.min(t - I, fx.stop) * 0.94 : t; o.q = o.w - I; shade = Math.max(shade, fx.shade(t)); bloom = Math.max(bloom, fx.bloom(o) * (p.plan.rate >= 2 ? 0.7 : 1)); }
      const within = (p, f) => { r.save(); r.scale(p.k, p.k); r.mirror = p.mirror; if (p.mirror) { r.translate(p.w, 0); r.scale(-1, 1); } f(); r.mirror = false; r.restore(); r.gain = 1; r.add = 0; r.tint = 0; r.reveal = null; };
      // 敵: 次の行動が始まる前に画面の側へ返す。返したあとは、敵の前に重なる物だけを描く
      const img = S.plays.some((p) => p.o.t < p.plan.T - 20) ? enemyImg() : null, sp = img ? r.actor('enemy', img, 384) : null, box = sp ? (S.box || (S.box = local(img))) : null; // 待機の動きを止めているので、場所は1回だけ測る
      for (const p of S.plays) { r.gain = box ? 1 - BFB.prog(p.o.t, p.plan.T - 240, 200) : 0.35 * (1 - BFB.prog(p.o.t, p.plan.T - 240, 200)); within(p, () => p.fx.back(p.o)); }
      r.behind();
      if (box) {
        css += '[data-enemy-art-box],[data-enemy-shadow]{visibility:hidden!important}';
        const f = Math.min(box.w / sp.w, box.h / sp.h), w = sp.w * f, h = sp.h * f, K0 = S.plays[S.plays.length - 1].K; let x = 0, y = 0, rot = 0, sx = 1, sy = 1, dark = 0; const lit = [];
        for (const p of S.plays) {
          const { fx, o } = p, end = 1 - BFB.prog(o.t, p.plan.T - 240, 200), dir = p.mirror ? -1 : 1;
          (fx.hits || [0]).forEach((at, i) => { const q = o.q - at; if (q < 0) return; const e = Math.exp(-q / 150) * end, c = Math.cos(q / 70), a = fx.push * p.k * (i ? 0.6 : 1); x += dir * a * 0.75 * e * c; y -= a * 0.5 * e * c; rot += dir * 0.2 * e * c; sx += 0.16 * e * Math.cos(q / 48); sy -= 0.16 * e * Math.cos(q / 48); });
          if (o.t >= fx.I && o.t < fx.I + fx.stop) x += (Math.floor(o.t / 33) % 2 ? 3 : -3) * p.k;
          dark = Math.max(dark, fx.dark(o.q) * end); for (const [col, a, up] of fx.lit(o)) lit.push([col, a * end * (p.plan.rate >= 2 ? 0.7 : 1), up]);
        }
        const foot = box.y + h / 2; K0.spr('g#000000', box.x + x * 0.5, foot - 6, w * 1.05, 30, 0.9);
        r.save(); r.translate(box.x + x, foot + y); r.rotate(rot); r.scale(sx, sy); r.alpha = 1; r.tint = dark > 0 ? battleFxBoostTint('#05030c', dark) : 0; r.draw(sp, -w / 2, -h, w, h);
        r.add = 1; for (const [col, a, up] of lit) if (a > 0.05) { r.alpha = Math.min(1, a); r.tint = battleFxBoostTint(col); r.draw(sp, -w / 2, -h, w, h, 0, 0, sp.w, sp.h, up ? 0.05 : 1); }
        r.add = 0; r.tint = 0; r.restore();
      }
      for (const p of S.plays) {
        r.gain = 1 - BFB.prog(p.o.t, p.fx.len - 200, 200);
        within(p, () => { const shown = p.cut && !p.fx.where ? false : p.fx.ally(p.o); if (shown && !p.cut) css += `${battleFxBoostAllySel(p.plan.copy ? 'copy' : p.plan.slotIndex)}{visibility:hidden!important}`; });
        r.gain = 1 - BFB.prog(p.o.t, p.fx.len - 200, 200); within(p, () => p.fx.front(p.o));
      }
      if (S.act && S.act.isFoe) { r.save(); act.draw(r, ta, S.kit, act.kids); r.restore(); r.gain = 1; }
      else if (S.act && act.needs(ta)) { // 動きの型: 地面の跡 → 敵の白い光 → 残像 → 技の形
        const G = act.geo, o = act.at(ta), kit = S.kit; kit.fit = act.fit; within({ k: G.k, w: G.w, mirror: G.mirror }, () => { act.fx.back(o); });
        const lit = o.q < 0 ? [] : act.fx.lit(o).filter((l) => l[1] > 0.05), im = lit.length && !act.boss ? enemyImg() : null, es = im && r.actor('enemy', im, 384);
        // 写しは、いま出ている絵に重ねる。場所も傾きも伸び縮みも画面の絵から読むので、待機の動きの途中で止まっていても、押されている途中でも二重に見えない(読むのは写しを出す数コマだけ)
        const spot = es && im.offsetWidth ? local(im) : null;
        if (spot) { const m = warpOf(im), f = Math.min(im.offsetWidth / es.w, im.offsetHeight / es.h), w = es.w * f, h = es.h * f; r.save(); r.translate(spot.x, spot.y); r.matrix(m.a, m.b, m.c, m.d); r.add = 1; lit.forEach(([col, a, up]) => { r.alpha = Math.min(1, a); r.tint = battleFxBoostTint(col); r.draw(es, -w / 2, -h / 2, w, h, 0, 0, es.w, es.h, up ? 0.05 : 1); }); r.add = 0; r.tint = 0; r.restore(); }
        within({ k: G.k, w: G.w, mirror: G.mirror }, () => { act.fx.ally(o, kit); act.fx.front(o); }); kit.c.globalAlpha = 1;
      }
      if (exOn) { r.gain = 1; ex.draw(r, tx); r.alpha = 1; r.add = 0; r.tint = 0; }
      r.flush(bloom > 0.11 ? bloom : 0); hide(css); // 弱いにじみは見分けが付かないので描かない
      const sh = shadeRef.current; if (sh) { sh.style.opacity = (shade * 0.82).toFixed(3); }
      S.raf = requestAnimationFrame(frame);
    };

    // 手札に入った技の分だけ、絵を読み、使う子を焼いておく
    // 最初の1発でつまずかないよう、面・絵・シェーダーを先に1回使っておく(画面には出さない)
    const warmed = r.warmed; // 1組につき1回だけ(手札が替わるたびに全部の組をやり直さない)
    const warm = () => { if (!S.alive || r.dead || S.plays.length) return; size(H() * 0.72); const img = enemyImg(); if (img) r.actor('enemy', img, 384); let drew = false; ['fire', 'bolt', 'floriel', 'acts', ...Object.values(BATTLE_FX_BOOST_ELEM_SETS)].forEach((n) => { const s = r.sprite(n, 'g#000000'); if (!s) { warmed.delete(n); return; } if (warmed.has(n)) return; warmed.add(n); drew = true; for (const turn of n === 'floriel' ? [null, [0, 0, 0, 3]] : [null]) { r.begin(); r.alpha = 0.02; r.draw(s, 0, 0, 40, 40); r.tint = battleFxBoostTint('#000000', 0.5); r.draw(s, 0, 0, 40, 40); r.tint = 0; r.add = 1; r.draw(s, 0, 0, 40, 40); r.reveal = turn; r.draw(s, 0, 0, 40, 40); r.flush(0.2); } }); if (drew) r.clear(); };
    S.prepare = (mons, names, foe) => {
      if (names.some(([n, u]) => u && n === 'ダイスキライライ')) mons.forEach((m) => battleFxBoostTwins.make(m)); // 分かれた2人の絵を、打つ前に焼いておく
      S.mons = mons; if (tactics) battleFxBoostExPreload(mons); battleFxBoostBossPreload(foe); const foeSets = setsRef.current || battleFxBoostFoeSets(foe); foeSets.forEach((n) => { if (!r.hasSet(n)) BATTLE_FX_BOOST.load(n, BATTLE_FX_BOOST_SHEETS[n].src, BATTLE_FX_BOOST_SHEETS[n].sprites, BATTLE_FX_BOOST_SHEETS[n].mesh, BATTLE_FX_BOOST_SHEETS[n].size).then((ok) => { if (ok) warm(); }); });
      S.queue = []; mons.forEach((m, slot) => { if (m) names.forEach(([name, unique]) => { const info = battleFxBoostKindOf(m.id, name, unique); if (info && info.kind === 'act') for (const crit of [false, true]) { const p = { act: info.act, skill: name, unique, crit }; p.time = battleFxBoostActTime(p, (unique ? 650 : 0) + battleFxBoostMotionMs(m, name, unique) + 550); if (p.time) S.queue.push([slot, p]); } }); }); if (!S.simTimer) S.simTimer = setTimeout(simNext, 200);
      mons.forEach((m) => { if (!m) return; const me = battleFxBoostActorKey(m); let any = false;
        names.forEach(([name, unique]) => { const info = battleFxBoostKindOf(m.id, name, unique); battleFxBoostSetsOf(info).forEach((s) => { any = true; if (!r.hasSet(s.name)) BATTLE_FX_BOOST.load(s.name, s.src, s.sprites, s.mesh, s.size).then((ok) => { if (ok) warm(); }); }); });
        if (!any && !foeSets.length) return;
        const forms = monsterHasBeforeForm(m.id) ? [[me, monsterBattleFormSrc(m.id, m.imgUrl, false), 320], [`${me}|after`, monsterBattleFormSrc(m.id, m.imgUrl, true), 320]] : [[me, m.imgUrl, 192]];
        forms.forEach(([key, src, size]) => { if (!src || S.baking.has(key) || r.actorOf(key)) return; S.baking.add(key); battleFxBoostBake(m, src, size).then((k) => { if (k && S.alive && !r.dead) { const sp = r.actor(key, k, k.width); if (sp) sp.pad = k.pad || 1; } if (k) { k.width = 1; k.height = 1; } }).catch(() => {}); });
      });
      const keep = new Set(['acts', ...foeSets]); mons.forEach((m) => { if (m) names.forEach(([name, unique]) => battleFxBoostSetsOf(battleFxBoostKindOf(m.id, name, unique)).forEach((s) => keep.add(s.name))); });
      if (!S.plays.length && !S.act) r.trim(keep, BATTLE_FX_BOOST_TEX_EASY); // 技の途中では手放さない(次に手札が替わった時に)
      warm();
    };
    const onHide = () => { if (document.visibilityState === 'hidden') stop(); }; // 画面を離れたら、途中の演出は捨てる(戻ったとき敵と使う子が必ず見える)
    document.addEventListener('visibilitychange', onHide);
    S.halt = stop; S.kitFor = readyActs; if (api) api(S);
    return () => { S.alive = false; if (api) api(null); clearTimeout(S.simTimer); document.removeEventListener('visibilitychange', onHide); stop(); BATTLE_FX_BOOST.shown = false; live.current = null; BATTLE_FX_BOOST.leave(() => { battleFxBoostMovieDrop(); battleFxBoostExDrop(); battleFxBoostTwins.drop(); }, !!api); };
  }, [usable, tactics]);

  const mons = usable && Array.isArray(slots) ? slots : [], cards = usable && Array.isArray(hand) ? hand : [];
  const names = [...new Map(cards.filter((x) => x && (x.name || x.baseName)).map((x) => [`${x.name || x.baseName}|${x.type === 'unique'}`, [x.name || x.baseName, x.type === 'unique']])).values()];
  const key = `${foeId || ''}#${enemyArt}#${mons.map(battleFxBoostActorKey).join('/')}#${names.join('/')}`;
  // 手札・隊・敵が替わった時に用意する。映像で絵を手放した後は、配られた手札が前と同じ並びでも用意し直す
  React.useEffect(() => { const S = live.current; if (!S || (S.prepared === key && !BATTLE_FX_BOOST.slimmed)) return; S.prepared = key; BATTLE_FX_BOOST.slimmed = false; S.prepare(mons, names, foeId); }, [key, usable, hand]);
  const boost = anim && anim.boost;
  React.useLayoutEffect(() => { if (boost && live.current) live.current.start(boost); }, [boost && boost.id]);
  React.useLayoutEffect(() => { if (foe && live.current) live.current.startFoe(foe); }, [foe && foe.id]);
  if (!usable) return null;
  return (<>
    <BattleFxBoostOverHost/>
    <div ref={boxRef} data-battle-fx-boost aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none" style={{ zIndex: BATTLE_FX_BOOST_Z }}>
      <style>{'[data-boost-hold],[data-boost-hold]::before,[data-boost-hold]::after{animation-play-state:paused!important}'}</style>
      <style ref={hideRef}/>
      <div ref={underRef} data-boost-under className="absolute inset-0"/>
      <div ref={shadeRef} data-boost-shade className="absolute inset-0" style={{ display: 'none', opacity: 0, willChange: 'opacity', background: '#040410' }}/>
      {boost && !boost.unique && boost.skill ? <BattleFxBoostName key={boost.id} text={boost.skill} place={() => live.current && live.current.place()}/> : null}
      {foe && foe.name ? <BattleFxBoostName key={`foe${foe.id}`} foe text={foe.name} place={() => live.current && live.current.placeFoe(foe)}/> : null}
    </div>
  </>);
};
// 会心の「CRITICAL!」。数字のすぐ上に置く(71 の数字の札の中)
const BattleFxBoostCritical = () => (
  <div data-boost-critical aria-hidden="true">
    <style>{`[data-boost-critical]{font:italic 900 min(32px,24cqh,9.6cqw)/1 "Arial Black",system-ui,sans-serif;letter-spacing:-.01em;white-space:nowrap;margin-bottom:.06em;color:#fcd34d;-webkit-text-stroke:.24em #160702;paint-order:stroke fill;animation:mhBoostCrit 170ms ease-out both}
[data-boost-critical]>b{display:block;font:inherit;background:linear-gradient(180deg,#fffbe0 12%,#fde047 48%,#f59e0b 53%,#fbbf24 90%);-webkit-background-clip:text;background-clip:text}
@keyframes mhBoostCrit{0%{opacity:0;transform:rotate(-3deg) scale(1.25)}55%{opacity:1;transform:rotate(-3deg) scale(.95)}100%{transform:rotate(-3deg) scale(1)}}
[data-boost-critical]{transform:rotate(-3deg)}@media (prefers-reduced-motion: reduce){[data-boost-critical]{animation:none}}`}</style>
    CRITICAL!
  </div>
);
