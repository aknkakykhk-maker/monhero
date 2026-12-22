// 見本の舞台(ページの中で動く)。本物の戦闘画面の写し(stage-dom.html)の上で、
//   now … いまの本物の部品(ThemedAttackMotion・AttackTargetFx・BattleFxRenewLayer・SpecialMoveFx・BattleHitFeel・EnemyDefeatFx)を、60-app と同じ順と待ち時間で動かす
//   p1 / p2 / p3 / after … 強化の見本(fx.js)。__stage.seek(t) で時刻 t の絵にする
(() => {
  const F = window.FBX, W = window.__fbW || 390, H = window.__fbH || 844, LEAD = 300;
  const { cl, lerp, prog, out3, in3, back, rgba, warp, TAU } = F;
  const NAMES = { slash: 'ひっかき' };
  let S = null, el = {}, G = {}, root = null, seen = new Map(), fired = 0;
  const q = (s) => document.querySelector(s);
  const mid = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
  // 変身前の色は、本体と同じく「変身後の色の配列に付けて」渡す
  const attachBefore = (a, b) => { const o = a.slice(); o.colorsBefore = b; return o; };
  const load = (src) => new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => ok(null); im.src = src; });

  window.__stage = {
    async init(dom) {
      document.querySelectorAll('body > *').forEach((e) => { e.style.display = 'none'; });
      const old = document.getElementById('root'); if (old) old.id = 'root-old';
      const cam = document.createElement('div'); cam.id = 'fb-cam'; cam.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;overflow:hidden;background:#070a18;`;
      document.body.appendChild(cam);
      await Promise.all(Object.keys(BATTLE_FX_RENEW_SHEETS).filter((k) => !BATTLE_FX_RENEW_SHEETS[k].lazy).map(async (k) => { F.sheets[k] = await load(BATTLE_FX_RENEW_SHEETS[k].src); }));
      this.dom = dom; this.imgs = {};
      this.loadMon = async (file) => { this.imgs[file] = this.imgs[file] || await load(`images/monster-battle/${file}.png`); };
      const st = document.createElement('style'); st.textContent = `#fb-cv{position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;z-index:9000}#fb-num{position:absolute;z-index:9100;pointer-events:none;white-space:nowrap;font-weight:900;line-height:1;-webkit-text-stroke:.17em rgba(6,8,20,.96);paint-order:stroke;will-change:transform}.fb-noko [data-enemy-defeat-fx]>*:not(.mh-defeat){display:none!important}`;
      document.head.appendChild(st);
      await Promise.all(Object.keys(BATTLE_FX_RENEW_SHEETS).filter((k) => /^floriel/.test(k)).map(async (k) => { this.imgs[k] = await load(BATTLE_FX_RENEW_SHEETS[k].src); }));
      await this.bakeFloriel(); if (window.FX2) { await window.FX2.load(); if (window.FX2.prepActs) window.FX2.prepActs(); if (window.FX2.prepFoe) window.FX2.prepFoe(); }
    },
    // フロリエルの2つの姿を、染めていない物と染めた物で用意する。染めは本物の染色の部品(DyedMonsterImage)に描かせた絵をそのまま使う
    async bakeFloriel() {
      const m = ALL_PLAYER_MONSTERS.Floriel; if (!m) return; const A = ['custom:24:50:46@95', 'custom:169:34:97@70', 'custom:176:65:46@83', 'custom:160:23:96@73', 'custom:348:81:92@91', 'custom:37:22:100@87', 'custom:345:84:56@94'], B = ['sky_light@60', 'purple@75', 'blue_light@80', 'blue@85', 'purple_light@85'];
      const colors = attachBefore(A, B);
      for (const [key, src] of [['before', m.imgUrl], ['after', m.formAfterImgUrl]]) { this.imgs[`F-${key}`] = await load(src); const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;width:512px;height:512px;opacity:.01'; document.body.appendChild(d); const rt = ReactDOM.createRoot(d); rt.render(React.createElement(DyedMonsterImage, { baseId: 'Floriel', src, masuColors: colors, alt: '', style: { width: 512, height: 512 } }));
        let got = null; for (let i = 0; i < 150 && !got; i++) { await new Promise((r) => { const ch = new MessageChannel(); ch.port1.onmessage = r; setTimeout(() => ch.port2.postMessage(0), 60); }); const im = [...d.querySelectorAll('img')].find((x) => /^(blob|data):/.test(x.src)); if (im && d.querySelectorAll('img').length === 1) got = im.src; } const L = got ? await load(got) : null; if (L) { const cv = document.createElement('canvas'); cv.width = L.naturalWidth; cv.height = L.naturalHeight; cv.getContext('2d').drawImage(L, 0, 0); this.imgs[`F-${key}-dye`] = await load(cv.toDataURL('image/png')); } this.baked = { ...(this.baked || {}), [key]: !!L }; rt.unmount(); d.remove(); }
      for (const k of ['before', 'after', 'before-dye', 'after-dye']) { const im = this.imgs[`F-${k}`]; if (!im) continue; const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const x = cv.getContext('2d'); x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff5fb'; x.fillRect(0, 0, cv.width, cv.height); this.imgs[`S-${k}`] = { el: cv, naturalWidth: cv.width, naturalHeight: cv.height }; }
    },
    // sc: { v, mon, file, name, skill, unique, el, move, I, stop, dmg, crit, ko, hp0, hp1, ... }
    async open(sc) {
      if (root) root.unmount(); document.querySelectorAll('body > [data-battle-fx-renew],body > .spm').forEach((e) => e.remove());
      S = sc; seen = new Map(); fired = 0; await this.loadMon(sc.file); if (sc.file2) await this.loadMon(sc.file2);
      const cam = q('#fb-cam'); cam.className = ''; cam.style.transform = ''; cam.innerHTML = this.dom.split('images/monster-battle/tiger.png').join(`images/monster-battle/${sc.file}.png`).split('ライガー').join(sc.name).split('ひっかき').join(sc.card || sc.skill).split('ギガレイ').join('必殺技').split('images/enemies/kawazumo.png').join('images/enemies/inari.png').split('カワズモー').join('イナリ').split('images/monster-battle/mocchi.png').join(`images/monster-battle/${sc.file}.png`).split('イナリ').join(sc.foe ? sc.foe[1] : 'イナリ'); if (sc.foe) cam.querySelectorAll('img[src*="enemies/inari"]').forEach((e) => { e.removeAttribute('srcset'); e.src = `images/enemies/${sc.foe[0]}.png`; });
      await Promise.all([...cam.querySelectorAll('img')].map((i) => i.decode().catch(() => {})));
      cam.querySelectorAll('[data-enemy-fx-chips]').forEach((e) => e.remove());
      cam.querySelectorAll('[data-tactics-party-slot] *').forEach(() => {});
      el = { cam, ring: q('[data-attack-target]'), img: q(`[data-attack-target] img[alt="${sc.foe ? sc.foe[1] : 'イナリ'}"]`), slot: q(`[data-slot-index="${sc.slot || 0}"]`), slotImg: q(`[data-tactics-attack-image="${sc.slot || 0}"]`), idle: q(`[data-tactics-attack-image="${sc.slot || 0}"] > *`) || document.createElement('i'),
        pops: q('[data-enemy-popup-grid]'), hpT: q('[data-enemy-hp-text]'), hpB: q('[data-enemy-hpbar] > div'), feel: q('[data-battle-hit-feel]'), field: q('[data-battle-speed]'), top: cam.querySelector('.relative.z-10') };
      // 丸枠の外へ大きく出る敵(ムー・覚醒ムー・ジャック・ぱんぷきん・覚醒サンタ)。本番(71-screen-battle.jsx の isMooBoss の箱)と同じ大きさ・場所・重なり順
      if (sc.boss) { const b = document.createElement('div'); b.setAttribute('data-moo-stage', 'true'); if (sc.motion) b.setAttribute('data-enemy-motion', sc.motion); b.style.cssText = `position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);z-index:30;width:min(108vw,560px);height:min(108vw,560px);pointer-events:none;display:flex;align-items:center;justify-content:center`; const a = sc.boss, p = (1 - a[0]) * 50; b.innerHTML = `<div data-moo-body="true" class="relative w-full h-full" style="animation:none"><img alt="boss" src="images/enemies/${sc.foe[0]}.png" class="relative z-[1] object-contain" style="width:${a[0] * 100}%;height:${a[0] * 100}%;margin-left:${p}%;margin-top:${a[1] == null ? p : a[1]}%"></div>`; let host = el.ring; while (host.parentElement && host.parentElement !== el.field && !host.parentElement.querySelector('[data-battle-log-button]')) host = host.parentElement; host.parentElement.insertBefore(b, host); { const r = b.getBoundingClientRect(); let cy = H * .3, cx = r.left + r.width / 2; if (W > H && H <= 560) { const g = el.ring.getBoundingClientRect(), bar = q('[data-enemy-bar]'), bf = q('[data-battle-buff-icons], [data-battle-buff-list]'), bd = q('[data-slot-index]'), top = (bar ? bar.getBoundingClientRect().bottom : g.top - 40) + 4, un = [bf && bf.parentElement, bd].filter(Boolean).map((x) => x.getBoundingClientRect().top).filter((y) => y > g.top + 20), h = Math.max(80, (un.length ? Math.min(...un) - 2 : g.bottom + 8) - top), z = Math.round(Math.min(400, h * 2)); b.style.width = b.style.height = `${z}px`; cy = top + h / 2; cx = g.left + g.width / 2; } /* 横画面は本番の mooLand と同じ計算 */ const r2 = b.getBoundingClientRect(); b.style.top = `calc(30% + ${cy - (r2.top + r2.height / 2)}px)`; b.style.left = `calc(50% + ${cx - (r2.left + r2.width / 2)}px)`; } el.img.style.visibility = 'hidden'; el.img = b.querySelector('img'); await el.img.decode(); el.field.setAttribute('data-moo-front', 'true'); }
      el.pops.innerHTML = ''; el.feelHost = el.feel.parentElement; el.feel.remove();
      el.pops.parentElement.style.zIndex = 6460;
      this.setHp(sc.hp0, true);
      const e = mid(el.ring), a = mid(el.slotImg); G = { E: { x: e.x, y: e.y }, A: { x: a.x, y: a.y }, ew: e.w, k: W === 390 ? 1 : sc.boss ? Math.max(.85, e.w / 168.3) : el.img.getBoundingClientRect().height / 134.3 };
      const host = document.createElement('div'); el.top.appendChild(host); root = ReactDOM.createRoot(host);
      const sh = document.createElement('div'); sh.style.cssText = `position:absolute;inset:-60px;z-index:8999;pointer-events:none;opacity:0;will-change:opacity;background:radial-gradient(circle at ${G.E.x + 60}px ${G.E.y + 60}px,rgba(4,5,20,.35) 40px,rgb(4,5,20) 212px)`; cam.appendChild(sh); el.shade = sh; // 暗くする幕は CSS の1枚(canvas に毎コマ塗ると重い)
      const cv = document.createElement('canvas'); cv.id = 'fb-cv'; const d = sc.res || window.devicePixelRatio || 1; cv.width = W * d; cv.height = H * d; cam.appendChild(cv); el.ctx = cv.getContext('2d'); el.dpr = d;
      const num = document.createElement('div'); num.id = 'fb-num'; cam.appendChild(num); el.num = num;
      F.floArt = sc.art ? { im: this.imgs[sc.art] } : null; if (sc.foeId) { this.imgs.pose = sc.foeId === 'Jack' && ['normal', 'roar', 'special'].includes(sc.act) ? await load('images/enemies/jack-pose.png') : null; this.imgs.foe = el.img; await el.img.decode().catch(() => {}); for (let i = 0; i < sc.party.length; i++) { const s = q(`[data-tactics-attack-image="${i}"]`), m = new Image(); m.src = `images/monster-battle/${sc.party[i]}.png`; await m.decode(); this.imgs[`ally${i}`] = m; s.innerHTML = ''; s.style.cssText += ';display:flex;align-items:center;justify-content:center'; const v = m.cloneNode(); v.style.cssText = 'width:58px;height:58px;object-fit:contain;flex:none'; s.appendChild(v); await v.decode().catch(() => {}); } } this.plan = sc.foeId ? window.FX2.planFoe(sc, { el, G, img: (k) => this.imgs[k] }) : sc.fx2 ? window.FX2.plan(sc, { el, G, img: (k) => this.imgs[k], setHp: (v) => this.setHp(v), defeat: () => ReactDOM.flushSync(() => root.render(React.createElement(EnemyDefeatFx, { fx: { name: sc.foe ? sc.foe[1] : 'イナリ', boss: false, key: 1 } }))) }) : sc.form ? planForm(sc) : sc.v === 'now' ? planNow(sc) : planNew(sc);
      return { len: this.plan.len, se: this.plan.se, next: this.plan.next, hit: this.plan.hit, number: this.plan.number };
    },
    setHp(v, instant) { const max = 382; el.hpT.firstChild.nodeValue = String(v); if (instant) el.hpB.style.transition = 'none'; else el.hpB.style.transition = ''; el.hpB.style.transform = `scaleX(${v / max})`; if (instant) { el.hpB.getBoundingClientRect(); } },
    seek(t0) {
      const p = this.plan, sp = S.speed || 1, t = t0 < LEAD ? t0 : LEAD + (p.map && S.smart ? p.map(t0 - LEAD, sp) : (t0 - LEAD) * sp); if (S.clock) { let k = q('#fb-clock'); if (!k) { k = document.createElement('div'); k.id = 'fb-clock'; k.style.cssText = 'position:fixed;right:8px;bottom:8px;z-index:99999;background:rgba(0,0,0,.78);color:#fde68a;font:900 17px "Noto Sans CJK JP",sans-serif;padding:4px 10px;border-radius:8px;font-variant-numeric:tabular-nums'; document.body.appendChild(k); } k.style.display = 'block'; const e = p.nextAt ? (p.nextAt - LEAD) / sp / 1000 : 0, now = Math.max(0, t0 - LEAD) / 1000; k.textContent = `${now.toFixed(1)}秒${e ? ` / 次の行動へ ${e.toFixed(1)}秒` : ''}`;} else if (q('#fb-clock')) q('#fb-clock').style.display = 'none';
      while (p.ev && fired < p.ev.length && p.ev[fired][0] <= t) { p.ev[fired][1](); fired++; }
      this.anim(t); if (p.draw) p.draw(t - LEAD);
    },
    // ページのアニメーション(CSS・el.animate)を全部止めて、時刻 t の位置へ送る
    anim(t) { for (const a of document.getAnimations()) { if (a.__rest) { seen.set(a, (seen.get(a) || 0) + 1000 / 30); continue; } /* 技の間は止めてある動き */ if (!seen.has(a)) { seen.set(a, a.__at == null ? t : a.__at); try { a.pause(); } catch (e) {} } const c = t - seen.get(a); const end = a.effect ? a.effect.getComputedTiming().endTime : Infinity; try { a.currentTime = Number.isFinite(end) ? Math.min(c, end) : c; if (Number.isFinite(end) && c >= end && !a.__fin && a.onfinish) { a.__fin = true; a.onfinish(); } } catch (e) {} } },
    get S() { return S; },
  };

  // ================= いまの作り =================
  function planNow(sc) {
    const h = React.createElement, P = ReactDOM.createPortal, flush = (x) => ReactDOM.flushSync(() => root.render(x));
    const st = { anim: null, label: null, pop: [], hp: sc.hp0, defeat: false };
    const m = ALL_PLAYER_MONSTERS[sc.mon];
    const show = () => {
      const { anim } = st, kind = anim ? themedAttackKindOf(anim, sc.mon) : null;
      el.idle.style.visibility = anim ? 'hidden' : '';
      const im = h('img', { src: `images/monster-battle/${sc.file2 || sc.file}.png`, style: { width: 58, height: 58, objectFit: 'contain', ...(sc.file2 && !(anim && anim.charge === false) ? { animation: 'mhFormFlash 320ms ease-out' } : {}) }, alt: '' });
      const aim = attackAimVars(Math.round(G.E.x - G.A.x), Math.round(G.E.y - G.A.y));
      el.slot.style.zIndex = anim ? 50 : '';
      flush(h(React.Fragment, null,
        anim ? P(h('span', { key: anim.charge === true ? 'c' : 'r', style: { position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, animation: kind ? undefined : attackMotionAnimation(anim), ...aim } }, kind ? h(ThemedAttackMotion, { kind, lunge: anim.charge === false, image: im }) : im), el.slotImg) : null,
        st.label ? P(h('span', { style: { position: 'absolute', left: '50%', top: '46%', transform: 'translate(-50%,-50%)', zIndex: 60, background: sc.unique ? '#7e22ce' : '#b91c1c', border: '1.5px solid rgba(255,255,255,.7)', color: '#fff', font: '900 11px system-ui', borderRadius: 99, padding: '2px 10px', whiteSpace: 'nowrap' } }, st.label), el.slot) : null,
        anim ? P(h(AttackTargetFx, { anim, attackerId: sc.mon }), el.ring) : null,
        anim ? h(BattleFxRenewLayer, { anim, attackerId: sc.mon, skillName: sc.skill, speed: 1 }) : null,
        anim && sc.unique ? h(SpecialMoveFx, { slotSkill: { slotIndex: 0, name: sc.skill, type: 'unique', ownerId: sc.mon }, attackAnim: anim, mon: m, ownerId: sc.mon }) : null,
        P(h(BattleHitFeel, { popups: st.pop, enemyHp: st.hp, speed: 1 }), el.feelHost),
        st.pop.length ? P(st.pop.map((x) => h('div', { key: x.id, className: `text-center ${x.c} text-5xl font-black animate-bounce whitespace-nowrap px-4`, style: { gridColumn: '1 / -1', justifySelf: 'center', lineHeight: 1.05, WebkitTextStroke: '.17em rgba(6,8,20,.96)', paintOrder: 'stroke', fontSize: '3rem' } }, x.text)), el.pops) : null,
        st.defeat ? h(EnemyDefeatFx, { fx: { name: 'イナリ', boss: false, key: 1 } }) : null));
    };
    show();
    const ev = [], se = [], at0 = LEAD, ms = sc.skill && (themedAttackMotionMs(sc.mon, 'default', sc.skill, !!sc.unique) || 450), kindOf = (a) => battleFxRenewKindOf(a, sc.mon, sc.skill);
    const sePush = (info, at) => { const sp = battleFxRenewSpecOf(info); if (sp && sp.se) sp.se.forEach(([k, a]) => { const x = battleFxRenewAt(a, info); if (x != null) se.push([at + x, battleFxRenewSeSrc(k), 1]); }); };
    const shake = (big) => { el.top.style.animation = 'none'; el.top.getBoundingClientRect(); el.top.style.animation = big ? 'mooQuake 750ms ease-in-out' : 'screenShake 450ms ease-in-out'; };
    let rel = at0;
    if (sc.unique) { const a = { slotIndex: 0, charge: true }; ev.push([at0, () => { st.anim = a; st.label = sc.skill; show(); }]); sePush(kindOf(a), at0); rel = at0 + 650; }
    const a2 = { slotIndex: 0, motion: 'default', twinBlade: false, sakura: false, skillName: sc.skill, ...(sc.unique ? { charge: false } : {}) };
    ev.push([rel, () => { st.anim = a2; st.label = sc.skill; show(); }]); const info = kindOf(a2); sePush(info, rel);
    if (sc.unique) ev.push([rel + 240, () => shake(true)]);
    const n = rel + ms;
    ev.push([n, () => { st.anim = null; st.label = null; st.hp = sc.hp1; st.pop = [{ id: 1, text: sc.crit ? `${sc.dmg}!!` : String(sc.dmg), c: sc.crit ? 'text-yellow-400 drop-shadow-[0_0_25px_rgba(250,204,21,0.9)] scale-110' : sc.unique ? 'text-orange-300 drop-shadow-[0_0_28px_rgba(251,146,60,0.95)] scale-125' : 'text-red-600 drop-shadow-[0_0_20px_rgba(220,38,38,0.8)]' }]; show(); __stage.setHp(sc.hp1); if (sc.crit) shake(false); }]);
    let next = n + 550, len = next + 250;
    if (sc.ko) { ev.push([n + 550, () => { st.defeat = true; el.field.setAttribute('data-enemy-down', 'true'); show(); }]); se.push([n + 550, 'audio/se-bt-ko.mp3', 1]); next = n + 550 + 1600; len = next; }
    ev.sort((a, b) => a[0] - b[0]);
    return { ev, se, len, next: next - LEAD, hit: Math.round((info && info.hit) || ms * .45) + (sc.unique ? 650 : 0), number: n - LEAD };
  }

  // ================= 強化の見本 =================
  function planNew(sc) {
    const c = el.ctx, im0 = __stage.imgs[sc.file], im2 = sc.file2 ? __stage.imgs[sc.file2] : null, A = G.A, E = G.E, v = sc.v;
    const cam1 = v === 'p1', big3 = v === 'p3', rich = v === 'p2' || v === 'after' || (big3 && (sc.unique || sc.ko));
    const col = !rich && sc.el === 'slash' ? ['#f0fdff', '#38bdf8', '#1d4ed8'] : F.ELEM[sc.el]; // 当たりの絵を今のまま使うときは、その絵の色(青)に合わせる
    const I = sc.I, hits = sc.hits || [0], stop = sc.stop, slow = sc.slow || 0, k = sc.k || 1, seed = sc.seed || 7, W0 = sc.wind || 0;
    const stops = [[I, stop]]; if (slow) stops.push([I + stop, slow, .28]);
    const dirv = Math.atan2(E.y - A.y, E.x - A.x);
    const hitW = (t) => warp(t, stops) - I;
    const koAt = I + stop + (big3 ? 620 : 260), ko = sc.ko;
    const vic = koAt + (big3 ? 560 : 420);
    const len = LEAD + (ko ? vic + 1200 - 600 : sc.len), next = ko ? vic - 600 + 1200 : sc.len - 100;
    const retDur = 240, retAt = I + stop + (sc.move === 'dash' ? 60 : 0);
    const ev = [], st = {};
    ev.push([LEAD + I, () => { __stage.setHp(sc.hp1); el.hpB.style.transitionDuration = '360ms'; }]);
    if (ko) { el.cam.classList.add('fb-noko'); ev.push([LEAD + vic - 600, () => { ReactDOM.flushSync(() => root.render(React.createElement(EnemyDefeatFx, { fx: { name: 'イナリ', boss: false, key: 1 } }))); }]); }
    const num = el.num; num.textContent = sc.crit ? `${sc.dmg}!!` : String(sc.dmg); num.style.fontSize = `${sc.unique || sc.crit ? 62 : 50}px`; num.style.color = sc.crit ? '#facc15' : sc.unique ? '#fdba74' : '#f43f3f'; num.style.opacity = 0;
    const nw = num.offsetWidth; el.ring.style.transition = 'none'; const num0 = Math.min(1.7, (W - 24) / nw);

    let cur = { fx: 0, fy: 0, dx: 0, dy: 0, r: 0, s: 1 };
    // 寄っていても画面に対して動かない字(技名・会心・撃破・カットイン)を描く座標にする
    const screen = (f) => { const { fx, fy, dx, dy, r, s } = cur, d = el.dpr; const m = new DOMMatrix().translate(fx + dx, fy + dy).rotate(r * 180 / Math.PI).scale(s).translate(-fx, -fy).inverse(); c.save(); c.setTransform(d, 0, 0, d, 0, 0); c.transform(m.a, m.b, m.c, m.d, m.e, m.f); f(); c.restore(); };
    // カメラ(案1): 使う子へ寄る → 横すべりで敵へ → 当たりで止まる → 引く
    const camera = (t) => {
      const shake = (at, amp, dur) => { const x = hitW(t) - at; if (x < 0 || x > dur) return [0, 0]; const d = Math.pow(1 - x / dur, 2) * amp; return [Math.sin(x / 11) * d, Math.cos(x / 9) * d * .8]; };
      let fx = E.x, fy = E.y, s = 1, r = 0, sx = 0, sy = 0; const pw = sc.power;
      hits.forEach((h, i) => { const q = shake(h, (cam1 ? 11 : 6) * (pw > 1 ? 1.35 : 1) * (i ? .6 : 1), pw > 1 ? 380 : 240); sx += q[0]; sy += q[1]; });
      if (cam1) {
        const zA = pw > 1 ? 1.62 : 1.34, zE = pw > 1 ? 1.5 : 1.28, t0 = W0 - 0, inn = out3(prog(t, 0, Math.min(t0, 240))), pan = prog(t, W0, I - W0), u = pan * pan * (3 - 2 * pan), rel = prog(t, I + stop + (slow ? slow * .8 : pw > 1 ? 330 : 90), pw > 1 ? 340 : 260), back2 = 1 - (1 - rel) * (1 - rel);
        fx = lerp(A.x + 40, E.x, u); fy = lerp(A.y - 10, E.y, u); s = lerp(lerp(1, zA, inn), zE, u) - Math.sin(Math.PI * pan) * .16; if (t >= I) s += .1 * Math.exp(-(t - I) / 70); r = (pw > 1 ? -2.2 : -1.2) * u * (1 - back2) * (t < I ? 1 : 1); s = lerp(s, 1, back2);
      } else if (big3 && ko && t > I) { const z = out3(prog(t, I, 130)) * (1 - out3(prog(t, koAt + 60, 320))); s = 1 + .34 * z; r = 1.6 * z; } else if (t > I && sc.power > 1) { s = 1 + .05 * Math.exp(-Math.max(0, t - I - stop) / 120); }
      const cx = cl(W / 2 - fx, -(s - 1) * (W - fx), (s - 1) * fx), cy = cl(H * .42 - fy, -(s - 1) * (H - fy), (s - 1) * fy);
      cur = { fx, fy, dx: cx + sx, dy: cy + sy, r: r * Math.PI / 180, s }; el.cam.style.transformOrigin = `${fx}px ${fy}px`; el.cam.style.transform = s === 1 && !sx && !sy && !r ? '' : `translate(${cx + sx}px,${cy + sy}px) rotate(${r}deg) scale(${s})`;
    };
    const enemy = (t) => { let x = 0, y = 0, sX = 1, sY = 1, r = 0, br = 0, op = 1; const w = hitW(t);
      hits.forEach((h, i) => { const q = w - h; if (q < 0) return; const amp = (sc.power > 1 ? 30 : 19) * (i ? .6 : 1) * (sc.el === 'ice' && q < 330 ? 0 : 1), d = Math.exp(-q / 130), o = q < 16 ? q / 16 : 1; x += (Math.cos(dirv) * amp * .5 + amp * .55) * d * o * Math.cos(q / 62); y += -amp * .55 * d * o * Math.cos(q / 62); r += 13 * d * o * Math.cos(q / 62); sX += .2 * d * Math.cos(q / 45); sY -= .2 * d * Math.cos(q / 45); br = Math.max(br, q < 90 ? 1 - q / 90 : 0); });
      if (t >= I && t < I + stop) { x += ((Math.floor(t / 33) % 2) * 2 - 1) * 4; sX = 1.16; sY = .86; br = Math.max(br, .75); }
      if (sc.el === 'ice' && w >= 0 && w < 330 && rich) br = .35;
      if (ko && t >= koAt) { op = 1 - prog(t, koAt, 170); const q = out3(prog(t, koAt, 170)); sX = 1 + q * .35; sY = 1 + q * .35; br = 1; }
      el.img.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${sX},${sY})`; el.img.style.filter = br > .02 ? `brightness(${1 + br * 1.5}) saturate(${1 - br * .45})` : ''; el.ring.style.opacity = ko && t >= koAt ? op : ''; };
    const number = (t) => { const at = I + 10, q = t - at; if (q < 0) { num.style.opacity = 0; return; } const s = q < 70 ? lerp(num0, .92, q / 70) : q < 150 ? lerp(.92, 1, (q - 70) / 80) : 1, end = ko ? koAt + 500 : sc.len - 120, o = 1 - prog(t, end - 160, 160); const jx = t < I + stop ? 0 : 0;
      num.style.left = `${cl(E.x - nw / 2 + jx, 8, W - nw - 8)}px`; num.style.top = `${E.y - 118 - out3(cl(q / 500)) * 12}px`; num.style.opacity = o; num.style.transform = `scale(${s}) rotate(${sc.crit || sc.unique ? -5 : 0}deg)`; };
    const ally = (t) => { // 使う子の位置
      if (t < 0) return null; const base = 62; const land = { x: E.x - Math.cos(dirv) * 64 - 12, y: E.y - Math.sin(dirv) * 54 + 8 };
      if (sc.move === 'dash') {
        if (t < W0) { const u = Math.sin(Math.PI / 2 * cl(t / (W0 * .7))); return { x: A.x - Math.cos(dirv) * 13 * u, y: A.y - Math.sin(dirv) * 13 * u, s: base * (1 + .22 * u), r: -.14 * u, tr: 0 }; }
        if (t < I) { const u = in3(prog(t, W0, I - W0)) * .55 + prog(t, W0, I - W0) * .45, bow = Math.sin(Math.PI * u) * -38; return { x: lerp(A.x, land.x, u) + bow, y: lerp(A.y, land.y, u), s: base * lerp(1.22, 1.95, u), r: .24 * u, tr: 1, u }; }
        if (t < retAt) return { x: land.x + 5, y: land.y, s: base * 1.95, r: .3, tr: 0 };
        const u = prog(t, retAt + (ko && big3 ? slow * .5 : 0), retDur); if (u >= 1) return null; return { x: lerp(land.x, A.x, u), y: lerp(land.y, A.y, u) - Math.sin(Math.PI * u) * 46, s: base * lerp(1.95, 1, u), r: .3 * (1 - u), tr: 0 };
      }
      if (t < W0) { const u = cl(t / (W0 * .6)); return { x: A.x, y: A.y - 16 * out3(u), s: base * (1 + .4 * out3(u)), r: Math.sin(t / 38) * .02 * u, tr: 0 }; }
      const u = prog(t, W0, 110), z = prog(t, I + stop, 220); if (z >= 1) return null; return { x: A.x + Math.cos(dirv) * 16 * u * (1 - z), y: A.y - 16 * (1 - z) + Math.sin(dirv) * 16 * u * (1 - z), s: base * lerp(1.5, 1, z), r: .12 * u * (1 - z), tr: 0 };
    };
    const plate = (text, tag, t, at, dur, y, col0) => { const q = t - at; if (q < 0 || q > dur) return; const u = out3(cl(q / 130)), z = 1 - cl((q - dur + 120) / 120); c.save(); c.globalAlpha = z; F.poly([[-10, y], [W * u + 20, y - 8], [W * u - 14, y + 56], [-10, y + 58]], 'rgba(4,6,18,.86)'); F.taper(0, y - 2, W * u, y - 9, 4, 2, rgba(col0[1], .95)); F.taper(0, y + 59, W * u - 14, y + 57, 4, 2, rgba(col0[1], .95));
      c.textBaseline = 'middle'; c.font = '900 12px "Noto Sans CJK JP",sans-serif'; c.fillStyle = col0[1]; c.fillText(tag, 26 + (1 - u) * -60, y + 13); c.font = `900 ${Math.min(32, 300 / text.length)}px "Noto Sans CJK JP",sans-serif`; c.fillStyle = '#fff'; c.fillText(text, 26 + (1 - u) * -90, y + 36); c.restore(); };
    const chargeEl = rich || cam1;

    const swapAt = Math.max(60, W0 * .4), backAt = retAt + retDur; let im = im0;
    const draw = (t) => { im = im2 && t >= swapAt && t < backAt ? im2 : im0;
      F.setCtx(c); c.setTransform(el.dpr, 0, 0, el.dpr, 0, 0); c.clearRect(0, 0, W, H); camera(t); enemy(t); number(t);
      const w = hitW(t), a = ally(t); el.idle.style.visibility = a ? 'hidden' : '';
      // 幕(場面を暗くして技を浮かせる)。必殺技ととどめだけ
      if (sc.unique || (ko && big3)) { const d = (sc.unique ? .62 : .78) * prog(t, sc.unique ? 0 : I, sc.unique ? 160 : 30) * (1 - prog(t, (ko ? koAt + 120 : I + stop + (hits.at(-1) || 0) + 260), 240)); el.shade.style.opacity = Math.max(0, d); }
      // 案3: 大きい場面のカットイン(全身をそのまま大きく。絵は切らない)
      if (big3 && sc.unique && t < 640) { const u = out3(prog(t, 40, 170)), z = prog(t, 540, 100); if (t >= 40) { c.save(); c.globalAlpha = 1 - z; c.fillStyle = 'rgba(10,6,34,.94)'; F.poly([[-20, 210], [W + 20, 150], [W + 20, 640], [-20, 700]], 'rgba(12,8,38,.96)'); c.save(); c.beginPath(); [[-20, 210], [W + 20, 150], [W + 20, 640], [-20, 700]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.clip(); F.speedLines(W / 2, 410, seed + Math.floor(t / 66), 34, 120, col[2], .9); F.speedLines(W / 2, 410, seed + 9 + Math.floor(t / 66), 16, 170, col[1], .5); c.restore();
          F.taper(-20, 210, W + 20, 150, 7, 7, col[1]); F.taper(-20, 700, W + 20, 640, 7, 7, col[1]); F.add(() => F.glow(W / 2, 410, 190, col[1], .5)); F.body(im, lerp(W + 160, W / 2 + 12, u) - prog(t, 200, 340) * 18, 400, 330, 0, 1); if (sc.el === 'bolt') { const n = Math.floor(t / 70); [0, 1].forEach((j) => F.bolt(40 + j * 300, 190, 90 + j * 220 + (n * 37 % 40), 660, seed + n * 3 + j, 4, col, .9, 2)); }
          const b = out3(prog(t, 150, 140)); c.globalAlpha = b * (1 - z); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = '900 58px "Noto Sans CJK JP",sans-serif'; c.save(); c.translate(W / 2, 604); c.rotate(-.08); c.scale(lerp(1.7, 1, b), lerp(1.7, 1, b)); c.lineWidth = 14; c.strokeStyle = '#0b0620'; c.strokeText(sc.skill, 0, 0); c.lineWidth = 5; c.strokeStyle = col[2]; c.strokeText(sc.skill, 0, 0); c.fillStyle = col[0]; c.fillText(sc.skill, 0, 0); c.restore(); c.restore(); } }
      const cutin = big3 && sc.unique && t < 560;
      // 溜め
      if (!cutin && sc.unique && chargeEl) F.charge(A.x, A.y - 12, prog(t, big3 ? 500 : 60, W0 - (big3 ? 500 : 60)), sc.el, seed);
      if (sc.unique && !big3) screen(() => plate(sc.skill, '必殺技', t, 60, I - 60, 118, col));
      // フロリエル: 技の溜めのあいだに姿が替わる(花びらが包んで開く。待ち時間は足さない)
      if (im2) { const q = t - swapAt + 60; if (q > 0 && q < 460) { F.petals(A.x, A.y, q, 14, 91, { v: 330, life: 460, size: 12, g: 0, cols: sc.el === 'florB' ? ['#e0faff', '#a5e8ff', '#fff'] : ['#fff', '#fbcfe8', '#ddd6fe'] }); } if (t > swapAt - 60 && t < swapAt + 90) F.flower(A.x, A.y - 4, 46 * Math.sin(Math.PI * (t - swapAt + 60) / 150), 6, 17, t / 300, ['rgba(255,255,255,.92)', sc.el === 'florB' ? 'rgba(186,236,255,.9)' : 'rgba(251,207,232,.9)']); }
      // 使う子(軌跡 → 残像 → 本体)
      if (a && !cutin) { if (a.tr) { const n = 5; for (let i = n; i > 0; i--) { const b = ally(Math.max(W0, t - i * 13)); if (b) F.body(im, b.x, b.y, b.s, b.r, .13 * (n - i + 1) / 2, false); } const b0 = ally(Math.max(W0, t - 95)); F.add(() => { F.taper(a.x, a.y, b0.x, b0.y, 54, 4, rgba(col[2], .55)); F.taper(a.x, a.y, b0.x, b0.y, 30, 2, rgba(col[1], .7)); F.taper(a.x, a.y, b0.x, b0.y, 10, 1, rgba(col[0], .95)); }); }
        if (t < W0 && !sc.unique && t > W0 * .3) { const p = prog(t, W0 * .3, W0 * .7); F.ring(A.x, A.y + 30, lerp(56, 26, p), 3.5, col[1], p, .34); }
        if (sc.move === 'dash' && t >= W0 && t < W0 + 260) { const p = (t - W0) / 260; F.sparks(A.x, A.y + 26, t - W0, 9, seed + 40, { col: ['#e2e8f0', '#94a3b8'], v: 260, g: 200, dir: Math.PI - .3, arc: 1.8, life: 260, size: 6 }); F.ring(A.x, A.y + 30, lerp(16, 62, out3(p)), 6 * (1 - p), '#e2e8f0', .8 * (1 - p), .34); }
        F.body(im, a.x, a.y, a.s, a.r, 1); }
      // 飛んでいく物
      if (sc.move === 'throw' && t >= W0 && t < I) { const u = prog(t, W0, I - W0), at = (z) => ({ x: lerp(A.x + 14, E.x, z) - Math.sin(Math.PI * z) * 42, y: lerp(A.y - 26, E.y, z) }); const p = at(u); for (let i = 7; i >= 0; i--) { const b = at(Math.max(0, u - i * .055)), R = (26 - i * 2.6) * k; F.add(() => F.glow(b.x, b.y, R * 2.1, col[1], .8 - i * .09)); if (sc.el === 'water') { c.fillStyle = rgba(i % 2 ? '#0ea5e9' : col[1], .85); c.beginPath(); c.arc(b.x, b.y, R * .85, 0, TAU); c.fill(); } } const bb = at(Math.max(0, u - .14)); F.taper(p.x, p.y, bb.x, bb.y, 30 * k, 3, rgba(col[1], .95)); c.fillStyle = col[0]; c.beginPath(); c.arc(p.x, p.y, 13 * k, 0, TAU); c.fill(); }
      if (sc.move === 'beam' && t >= W0 && t < I + stop + 330) { const g = out3(prog(t, W0, I - W0)), f = 1 - prog(t, I + stop + 130, 200), wob = 1 + Math.sin(t / 17) * .08, w0 = 62 * k * f * wob, ex = lerp(A.x, E.x, g), ey = lerp(A.y - 24, E.y, g); if (f > 0) { F.add(() => { F.taper(A.x, A.y - 24, ex, ey, w0 * .6, w0 * 1.25, rgba(col[2], .75)); F.taper(A.x, A.y - 24, ex, ey, w0 * .42, w0 * .9, rgba(col[1], .95)); }); F.taper(A.x, A.y - 24, ex, ey, w0 * .2, w0 * .46, '#fff'); F.add(() => { F.glow(ex, ey, w0 * 1.5, col[1], .95); }); [[.63, col[1]], [.45, '#fff']].forEach(([m, cc]) => { c.beginPath(); c.arc(ex, ey, w0 * m * 1.05, 0, TAU); c.fillStyle = cc; c.fill(); }); for (let i = 0; i < 4; i++) { const z = (t / 170 + i / 4) % 1 * g; F.ring(lerp(A.x, E.x, z), lerp(A.y - 24, E.y, z), 26 + z * 32, 3.5, col[0], .7 * f, .42); } F.add(() => F.glow(A.x, A.y - 24, 52 * f, col[1], .9)); } }
      if (sc.move === 'warp' && t >= W0 * .4 && t < I) { const p = prog(t, W0 * .4, I - W0 * .4); F.ring(A.x, A.y, 46 * (1 - p), 6, col[1], 1 - p); }
      if (sc.move === 'cast' && t >= W0 && t < I && sc.el !== 'ice' && sc.el !== 'florB') { const u = prog(t, W0, I - W0), x1 = lerp(A.x, E.x, u), y1 = lerp(A.y - 20, -40, in3(u) * .5 + u * .5), b = Math.max(0, u - .45), x0 = lerp(A.x, E.x, b), y0 = lerp(A.y - 20, -40, in3(b) * .5 + b * .5); if (sc.el === 'bolt') F.bolt(x0, y0, x1, y1, seed + Math.floor(t / 33), 7, col, 1, 2); else F.add(() => F.taper(x1, y1, x0, y0, 26, 2, rgba(col[1], .95))); }
      if (sc.move === 'cast' && sc.el === 'ice' && t >= W0 && t < I + 40) { const u = prog(t, W0, I - W0); for (let i = 0; i < 9; i++) { const z = i / 8; if (z > u) break; const g = back(cl((u - z) * 5)), x = lerp(A.x + 10, E.x, z), y = lerp(A.y + 24, E.y + 62, z), h = (22 + z * 34) * g; F.poly([[x - 9, y], [x + 3, y - h], [x + 1, y]], '#bff4ff'); F.poly([[x + 11, y], [x + 3, y - h], [x + 1, y]], '#3b9be8'); } }
      if (sc.el === 'florB' && t >= W0 && t < I + 260) { const u = prog(t, W0, I - W0), f = 1 - prog(t, I + 60, 200); for (let i = 0; i < 6; i++) { const z = (i + .5) / 6; if (z > u) break; const g = back(cl((u - z) * 5)); F.flower(lerp(A.x + 12, E.x, z), lerp(A.y - 4, E.y + 40, z), (13 + z * 15) * g, 6, (5 + z * 5) * g, z * 3, ['rgba(224,250,255,.95)', 'rgba(251,231,245,.95)'], 'rgba(125,211,252,.9)', f); } }
      // 当たり
      hits.forEach((h, i) => { const q = w - h; if (q < 0 || (t < I && i === 0)) return; const x = E.x + (i ? (i % 2 ? 26 : -22) : 0), y = E.y + (i ? -14 : 0), kk = k * (i ? .75 : 1);
        if (rich) { if (sc.el === 'bolt') { if (!i) F.IMPACT.bolt(x, y, q, kk, seed); } else F.IMPACT[sc.el](x, y, q, kk, seed + i * 13); }
        else { const e = BATTLE_FX_RENEW_ELEM[sc.el] || BATTLE_FX_RENEW_ELEM.strike; F.sheet(e.s, q / 330, x, y + (e.y || 0) * 60, 190 * kk, (e.rot || 0) * Math.PI / 180 + i); const p = cl(q / 300); F.ring(x, y, lerp(24, 120, out3(p)) * kk, 9 * (1 - p), col[1], 1 - p); F.sparks(x, y, q, 10, seed + i, { col, v: 520 * kk, life: 340, size: 5 }); } });
      // 当たりの一拍: 芯の星(白でなく技の色)と短い集中線
      if (t >= I && t < I + stop + 20) { if (!rich && sc.el === 'slash') { F.add(() => F.star(E.x, E.y, 12, 120, 6, .2, col[1], seed)); F.star(E.x, E.y, 8, 70, 6, .2, col[0], seed); } else F.FLASH[sc.el](E.x, E.y, Math.min(k, 1.35) * .82, seed); if (cam1 || (big3 && (ko || sc.unique))) F.speedLines(E.x, E.y, seed + 2, sc.power > 1 ? 34 : 20, sc.power > 1 ? 150 : 175, cam1 ? '#e2e8f0' : col[1], cam1 ? .5 : .75); }
      // 会心の印
      if (sc.crit && t >= I && t < koAt + 160) screen(() => { const p = prog(t, I, 110), z = 1 - prog(t, koAt, 160); c.save(); c.globalAlpha = z; c.translate(E.x + 62, E.y + 98); c.rotate(-.14); const s = lerp(2.2, 1, out3(p)); c.scale(s, s); c.font = 'italic 900 27px "Noto Sans CJK JP",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = '#1c0a02'; c.strokeText('CRITICAL!', 0, 0); c.fillStyle = '#fde047'; c.fillText('CRITICAL!', 0, 0); c.restore(); });
      // とどめ
      if (ko && t >= koAt - (big3 ? 420 : 0)) { const q = t - koAt;
        if (big3) { // 斬り裂く線が画面を横切る → 割れて砕ける → 「撃破」
          const cut = prog(t, koAt - 420, 110), f = 1 - prog(t, koAt, 200); if (cut > 0 && f > 0) { const x0 = -30, y0 = E.y + 120, x1 = W + 30, y1 = E.y - 130, X = lerp(x0, x1, cut), Y = lerp(y0, y1, cut); F.taper(X, Y, x0, y0, 24 * f, 3, rgba('#b45309', .8)); F.taper(X, Y, x0, y0, 11 * f, 1, '#fff7d6'); }
          if (q >= 0) { F.speedLines(E.x, E.y, 5 + Math.floor(q / 50), q < 200 ? 26 : 0, 150, '#fde68a', 1 - q / 200); const p = cl(q / 520); F.ring(E.x, E.y, lerp(30, 320, out3(p)), 26 * (1 - p), '#fde68a', 1 - p); F.ring(E.x, E.y, lerp(20, 210, out3(p)), 12 * (1 - p), '#fb923c', 1 - p); F.sheet('toon-star', q / 420, E.x, E.y, 330, .2); F.sparks(E.x, E.y, q, 30, 77, { col: ['#fde68a', '#f59e0b'], kind: 'shard', v: 780, g: 620, life: 900, size: 9 }); F.sparks(E.x, E.y, q, 16, 78, { col: ['#fff7d6', '#fde047'], v: 900, g: 200, life: 520, size: 7 });
            const b = prog(t, koAt + 40, 130), z = 1 - prog(t, koAt + 420, 160); if (b > 0 && z > 0) screen(() => { c.save(); c.globalAlpha = z; c.translate(W / 2, E.y + 26); c.rotate(-.07); const s = lerp(1.7, 1, out3(b)); c.scale(s, s); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = '900 100px "Noto Sans CJK JP",sans-serif'; c.lineWidth = 24; c.strokeStyle = '#160702'; c.strokeText('撃破', 0, 0); c.lineWidth = 9; c.strokeStyle = '#b45309'; c.strokeText('撃破', 0, 0); c.fillStyle = '#fef3c7'; c.fillText('撃破', 0, 0); c.restore(); }); } }
        else if (q >= 0) { const p = cl(q / 420); F.ring(E.x, E.y, lerp(24, 200, out3(p)), 15 * (1 - p), '#fde68a', 1 - p); F.sheet('toon-star', q / 400, E.x, E.y, 250, .2); F.sparks(E.x, E.y, q, 20, 77, { col: ['#fde68a', col[1]], kind: 'shard', v: 560, g: 700, life: 700, size: 7 }); } }
    };
    // 音(ゲームにある効果音を重ねる)[時刻, ファイル, 大きさ]。thump = 低い「ドン」(道具が作る)
    const el1 = { slash: ['blade-1', 'blade-3'], strike: ['punch', 'jab'], fire: ['fire-hit', 'punch'], bolt: ['thunder', 'punch'], ice: ['ice-hit', 'blade-2'], water: ['water-hit', 'punch'], dark: ['dark-hit', 'blade-3'], magic: ['magic-hit', 'fire-big'], florA: ['blade-3', 'magic-hit'], florB: ['ice-hit', 'magic-hit'], holy: ['holy-hit', 'punch'] }[sc.el], bt = (n) => `audio/se-bt-${n}.mp3`;
    const se = [[LEAD + Math.max(0, W0 - 40), bt('swing'), .8], [LEAD + I, bt(el1[0]), 1], [LEAD + I, bt(el1[1]), .55], [LEAD + I, 'thump', sc.power > 1 ? 1 : .6]];
    if (sc.unique) se.push([LEAD + 40, bt(sc.el === 'bolt' ? 'elec-charge' : 'magic-cast'), .9]); hits.slice(1).forEach((h) => se.push([LEAD + I + stop + h, bt(el1[0]), .6]));
    if (sc.move === 'throw' && sc.el === 'fire') se.push([LEAD + W0, bt('fire-cast'), .9]);
    if (ko) { se.push([LEAD + koAt, bt('ko'), 1], [LEAD + koAt, 'thump', big3 ? 1 : .7]); if (big3) se.push([LEAD + koAt - 420, bt('blade-3'), 1]); }
    ev.sort((x, y) => x[0] - y[0]);
    return { ev, se, len, next, draw, hit: I, number: I + 10 };
  }

  // ================= 変身シーン(戦いで最初の1回だけの長い版)=================
  function planForm(sc) {
    const c = el.ctx, d = sc.dye ? '-dye' : '', I0 = __stage.imgs[`F-before${d}`], I1 = __stage.imgs[`F-after${d}`], S0 = __stage.imgs[`S-before${d}`], S1 = __stage.imgs[`S-after${d}`], B = sc.v === 'B', A = G.A, X = W / 2, Y = 392, SZ = 330, SW = B ? 800 : 660, END = 1300, LAST = 1560;
    const P = B ? ['#e0faff', '#a5e8ff', '#fbe7f5', '#a5b4fc'] : ['#ffffff', '#fbcfe8', '#f9a8d4', '#ddd6fe'];
    const pic = (im, x, y, s, a) => { if (!im || a <= 0) return; c.save(); c.globalAlpha = a; c.drawImage(im.el || im, x - s / 2, y - s / 2, s, s); c.restore(); };
    el.shade.style.background = 'rgb(4,5,20)'; if (sc.dye && el.idle.querySelector('img')) el.idle.querySelectorAll('img').forEach((i) => { i.src = I0.src; });
    const draw = (t) => { F.setCtx(c); c.setTransform(el.dpr, 0, 0, el.dpr, 0, 0); c.clearRect(0, 0, W, H); el.idle.style.visibility = t >= 0 ? 'hidden' : ''; if (t < 0) return;
      const inn = out3(prog(t, 0, 200)), o = prog(t, END, 220), oz = o * o * (3 - 2 * o); el.shade.style.opacity = .9 * inn * (1 - o);
      const x = lerp(lerp(A.x, X, inn), A.x, oz), y = lerp(lerp(A.y, Y, inn), A.y, oz), s = lerp(lerp(62, SZ, inn), 62, oz), k = s / SZ, w = t - SW, vis = 1 - o;
      if (w >= 0 && vis > 0) { const g = back(cl(w / 260)); // 変身後の後ろ: 大きな花(案B)/ 光の翼と風(案A)
        if (B) { F.add(() => F.glow(x, y, 230 * k * g, '#7dd3fc', .55 * vis)); F.flower(x, y + 10 * k, 205 * k * g, 12, 40 * k * g, w / 2600, ['rgba(129,160,245,.5)', 'rgba(186,236,255,.5)'], 'rgba(255,255,255,.75)', vis); F.flower(x, y + 10 * k, 148 * k * g, 8, 42 * k * g, -w / 2200, ['rgba(251,231,245,.6)'], 'rgba(255,255,255,.8)', vis); }
        else { F.add(() => F.glow(x, y, 220 * k * g, '#f9a8d4', .55 * vis)); [-1, 1].forEach((sd) => { for (let i = 0; i < 4; i++) { const a = sd * (.55 + i * .36); F.petal(x + sd * 14 * k, y - 26 * k, (208 - i * 24) * k * g, (30 - i * 3) * k, a, `rgba(255,255,255,${.34 * vis})`, `rgba(251,207,232,${.9 * vis})`); } }); } }
      // 後ろを回る花びら(案A)
      const orbit = (front) => { if (B || t > SW + 60) return; const u = prog(t, 90, SW - 90); for (let i = 0; i < 66; i++) { const z = i / 66, a = z * TAU * 3 + t / 105 + z * 2, R = lerp(210, 74, Math.min(1, u * 1.15)) * (.75 + .25 * Math.sin(i * 7)), sy = Math.sin(a), yy = y + 165 - (z * 330) * Math.min(1, u * 2.2); if ((sy > 0) !== front || z > u * 2.2) continue; F.petal(x + Math.cos(a) * R, yy + sy * R * .24, 31, 12 * (.4 + .6 * Math.abs(Math.cos(a * 2))), a + 1.2, F.rgba(P[i % 4], front ? .98 : .6)); } if (front) for (let i = 0; i < 3; i++) F.crescent(x, y + (i - 1) * 92, 118 + i * 9, t / 95 + i * 2.1, 2.1, 6 * u, 0, 1, `rgba(255,255,255,${.7 * u})`); };
      orbit(false);
      const f = F.prog(t, B ? 430 : 330, B ? 200 : 260); // 白い姿への替わり
      if (w < 0) { pic(I0, x, y, s, inn); pic(S0, x, y, s, f * inn); } else { const z = s * (1 + .16 * Math.exp(-w / 90)); pic(I1, x, y, z, 1); pic(S1, x, y, z, 1 - prog(w, 0, 230)); }
      orbit(true);
      if (B) { // 氷の蕾: 下から花びらが包み、割れて開く
        const cIn = out3(prog(t, 200, 380)), op = out3(prog(t, SW, 300)); if (cIn > 0 && op < 1) { const by = y + 172 * k; [[-.62, 1], [.62, 1], [-.34, 2], [.34, 2], [0, 3]].forEach(([a, z], i) => { const e = cl(cIn * 1.5 - i * .1); if (e <= 0) return; const ang = a * lerp(1.9, .5, e) + (a || (i % 2 ? .1 : -.1)) * op * 3.4; c.save(); c.globalAlpha = (1 - op); F.petal(x + a * 26 * k, by, 374 * k * e, 128 * k, ang, z === 3 ? 'rgba(224,250,255,.66)' : z === 2 ? 'rgba(165,232,255,.6)' : 'rgba(110,140,240,.6)', 'rgba(255,255,255,.95)'); c.restore(); });
          const cr = prog(t, SW - 170, 170); if (cr > 0 && w < 60) { F.bolt(x, by - 20, x + 8, lerp(by - 20, y - 165, cr), 5, 3.4, ['#fff', '#fde68a', '#7dd3fc'], 1, cr > .6 ? 3 : 0); } } }
      if (w >= 0 && w < 900) { const q = cl(w / 520); F.ring(x, y, lerp(50, 270, out3(q)), 16 * (1 - q), B ? '#e0faff' : '#fbcfe8', 1 - q); F.petals(x, y, w, B ? 34 : 54, 17, { v: 780, life: 900, size: 22, g: 110, cols: P }); if (B) F.sparks(x, y, w, 24, 19, { col: ['#ffffff', '#7dd3fc'], kind: 'shard', v: 760, g: 560, life: 700, size: 9 }); }
      if (t > END + 220) { const q = (t - END - 220) / 200; pic(I1, A.x, A.y, 62, 0); if (q < 1) F.flower(A.x, A.y + 20, 44 * (1 - q), 6, 14, q, [F.rgba(P[1], .7 * (1 - q))]); pic(I1, A.x, A.y, 62, 1); } };
    const bt = (n) => `audio/se-bt-${n}.mp3`, se = [[LEAD, bt('magic-cast'), .9], [LEAD + SW, bt('magic-hit'), 1], [LEAD + SW, bt('holy-hit'), .9]]; if (B) se.push([LEAD + SW - 150, bt('ice-hit'), .6], [LEAD + SW, bt('ice-hit'), .9]); else se.push([LEAD + 260, bt('swing'), .7], [LEAD + SW - 60, bt('swing'), .9]);
    return { ev: [], se, len: LEAD + LAST + 240, next: LAST, draw, hit: SW, number: SW };
  }
})();
