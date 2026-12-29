// ============================================================
// ビートクエストの結果の場面で、技の演出(24-battle-fx-boost-*)を動かすつなぎ。描き方はタクティクスと同じ部品をそのまま使い、ここには写しを置かない。
//   見た目だけ。ダメージ・点・拍の判定・進む順・保存には触れない。使えない時は null を返し、呼ぶ側(BeatQuestScene)が今までの場面を出す
//   面(WebGL)と絵は1つだけ。戦いの画面で用意し、演奏へ行く時と戦いを出る時に手放す。演奏から戻った時は、BeatQuestFxGate が用意を待つ
// ============================================================
// 物語の敵だけの技は、技の名前の言葉から動きの型を選ぶ(上から順に見る)。無ければ、その敵の属性の型
const BEAT_QUEST_FX_WORDS = Object.freeze([
  [/雷|稲妻|電/, 'zap'], [/炎|火|熱|焔|灯/, 'fire2'], [/氷|霜|雪|凍/, 'ice2'], [/泡/, 'bubble'], [/雨|しずく|滴/, 'rain'], [/霧|煙/, 'mist'],
  [/爪|ひっかき/, 'claw'], [/牙|かじ|噛/, 'bite'], [/尾|しっぽ/, 'tail'], [/鋏|刃|剣|斬/, 'slash'], [/岩|石|砂|貝殻/, 'rock'], [/地|揺れ|震/, 'tremor'], [/根|つる|蔓/, 'root'],
  [/歌|笛|ホルン|鐘|旋律|輪唱|前奏|終楽章|円舞曲|フーガ|転調|曲|音|弦|太鼓|響/, 'sing'], [/渦|潮|波|水|海/, 'water2'], [/風|嵐|羽/, 'storm'], [/光|星|輝/, 'light2'], [/闇|影|夜/, 'dark2'],
]);
const BEAT_QUEST_FX_EL_ACT = Object.freeze({ fire: 'fire2', water: 'water2', wind: 'storm', earth: 'tremor', light: 'light2', dark: 'dark2' });
// 名前に合う技が無い時に、体の使い方を表す言葉から選ぶ型(属性の型へ落とす前に見る)
const BEAT_QUEST_FX_BODY_WORDS = Object.freeze([
  [/蹴|キック/, 'kick'], [/ワン・?ツー|連打|コンビネーション|コンボ|乱れ打ち/, 'onetwo'], [/拳|パンチ|ナックル|アッパー|一打|暗けい/, 'punch'], [/おなら|屁/, 'fart'], [/つっつき|突き/, 'lance'], [/ビーム/, 'ray'], [/砲|ガン$/, 'cannon'],
  [/カード|コイン|スリーセブン|おとしもの|ミツ/, 'card'], [/ハンマー|ステッキ/, 'punch'], [/ブレード|一閃/, 'slash'], [/ブリザード|冷気/, 'ice2'], [/捕食|食う/, 'bite'], [/体当たり|瞬撃/, 'charge'], [/回転|ローリン/, 'tumble'], [/花|葉|桜|さくら|ざくら/, 'storm'], [/咆哮/, 'sing'], [/ブースト/, 'power'],
]);
// 物語の敵の技名は、もとの技の名前に言葉を足した物(横綱正拳 ← 正拳)。名前の中に入っている、いちばん長いもとの技を返す
const beatQuestFxBaseTech = (sp, tech) => { let n = ''; for (const t of beatQuestTechsOf(sp) || []) if (t.name.length > n.length && String(tech || '').includes(t.name)) n = t.name; return n; };
// 技 → 動きの型。{ act, skill } skill = 動きの細かい違いを引く名前(もとの技)。固有技の型しか無い技がある
const beatQuestFxActOf = (sp, tech, id, el) => {
  const base = String(id || '').startsWith('bq-story-') ? beatQuestFxBaseTech(sp, tech) : tech;
  if (base) for (const u of [false, true]) { const k = battleFxBoostKindOf(sp, base, u); if (k) return k.kind === 'act' ? { act: k.act, skill: base } : null; }
  const w = [...BEAT_QUEST_FX_BODY_WORDS, ...BEAT_QUEST_FX_WORDS].find(([rx]) => rx.test(tech || ''));
  return { act: w ? w[1] : BEAT_QUEST_FX_EL_ACT[el] || 'punch', skill: tech };
};
// 何が起きる技か。海・潮・渦の名前の音の技は、水も一緒に押し寄せる(巻貝ホルンなど)
const beatQuestFxWhat = (act, tech) => ({ ...battleFxBoostWhatOf(act, tech), wet: /貝|潮|渦|波|海|泡|水|雨|浮標|舷/.test(tech || '') });
// 叩いた成績(0〜1)で上がる段。見た目だけ: 0 = 小さい / 1 = ふつう / 2 = 強い / 3 = 見せ場(寄り・暗い幕・技の大きい形)。会心ととどめは、いつも見せ場
const beatQuestFxTier = (rate, big, ko) => (big || ko || rate >= 0.95 ? 3 : rate >= 0.88 ? 2 : rate >= 0.6 ? 1 : 0);
// 体はぶつけないが、相手のそばまで行く型
const BEAT_QUEST_FX_NEAR_ACTS = Object.freeze(['fart', 'boo', 'blink']);
const BEAT_QUEST_FX_GROW = Object.freeze([0.78, 1, 1.18, 1.3]);

const BEAT_QUEST_FX_STAGE = (() => {
  const G = { S: null, root: null, box: null, key: '', seq: 0, waited: 0 };
  const close = () => { if (G.root) { const r = G.root, b = G.box; G.root = null; G.box = null; G.S = null; G.key = ''; battleFxBoostSceneDrop(); try { r.unmount(); } catch (e) {} if (b) b.remove(); } };
  const park = () => { if (G.box && G.box.parentNode !== document.body) document.body.appendChild(G.box); if (G.box) G.box.style.visibility = 'hidden'; };
  return {
    // 戦いの画面を開いた時・隊や技が替わった時に呼ぶ。同じ中身なら何もしない
    open(b) {
      if (typeof BATTLE_FX_BOOST === 'undefined' || !BATTLE_FX_BOOST.usable() || !b || !b.foe) return;
      const mon = (m) => (m && ALL_PLAYER_MONSTERS[m.sp] ? { ...ALL_PLAYER_MONSTERS[m.sp], id: m.sp, colors: Array.isArray(m.colors) && m.colors.some(Boolean) ? m.colors : null } : null), all = [...b.members, b.foe], slots = all.map(mon);
      const names = [...new Set(all.flatMap((m) => (m.techs || []).map((id) => (beatQuestTechById(m.sp, id, m) || {}).name)).filter(Boolean))];
      const key = JSON.stringify([slots.map((s) => s && [s.id, s.colors]), names]); if (G.key === key && G.root) return;
      if (!G.root) { G.box = document.createElement('div'); G.box.className = 'bqx-box'; G.box.setAttribute('aria-hidden', 'true'); document.body.appendChild(G.box); G.root = ReactDOM.createRoot(G.box); }
      G.key = key; G.root.render(<BattleFxBoostStage tactics={false} anim={null} slots={slots} hand={names.flatMap((name) => [{ name, type: 'normal' }, { name, type: 'unique' }])} extraSets={beatQuestFxSets(b)} api={(S) => { G.S = S; }}/>);
    },
    // 戦いの画面が消えた時(演奏へ行く時も)は、必ず手放す。演奏へ WebGL・canvas・タイマーを持ち越さない
    leave() { close(); BEAT_QUEST_BOUT.free(); },
    // 敵の絵を、当たる前に面へ送っておく(当たった瞬間に初めて送ると、そこで止まる)。送れたら真
    warmFoe() {
      const r = BATTLE_FX_BOOST.renderer, im = document.querySelector('[data-beat-quest-battle] .bqp-foe-art img.art');
      if (!r || r.dead || !im || !im.complete || !im.naturalWidth) return false;
      return !!r.actor('enemy', im, 384);
    },
    waited(ms) { G.waited = ms; },
    // 場面が出る瞬間に仕事が重ならないよう、背景で待つ間に1コマに1つずつ済ませる。残りがあれば真
    prep(b, i) {
      const last = b.log[b.log.length - 1], S = G.S, r = BATTLE_FX_BOOST.renderer; if (!last || !S || !r || r.dead) return false;
      const o = beatQuestFxOf(b, last), kind = beatQuestFxActOf(o.sp, o.tech, o.id, o.el); if (!kind) return false; const what = beatQuestFxWhat(kind.act, o.tech), ally = last.k === 'ally', tier = ally ? beatQuestFxTier((last.rate || 0) / 100, o.big, o.big && !o.crit) : 1;
      const L = [() => BEAT_QUEST_FX_STAGE.warmFoe(), () => S.kitFor(kind.act), () => { for (const u of [false, true]) for (const T of u ? [1500, 1700, 1900] : [1250, 1450, 1700]) battleFxBoostActTime({ act: kind.act, skill: kind.skill, unique: u, crit: ally && o.crit }, T); }, () => { if (tier === 3) battleFxBoostRay(o.el); }, () => { if (what.k === 'spit' || what.k === 'splat') battleFxBoostShape(r, 'splat'); }];
      if (i >= L.length) return false; try { L[i](); } catch (e) {} return true;
    },
    idle(b) { return !G.root || this.ready(b); }, // 手放してよいか(絵を読み終えたか・もう持っていないか)
    ready(b) { const r = BATTLE_FX_BOOST.renderer; return !!(G.S && r && !r.dead && BATTLE_FX_BOOST.shown && beatQuestFxSets(b).every((n) => r.hasSet(n))); },
    close,
    start: (o) => BEAT_QUEST_BOUT.start(o) || (o.help ? null : beatQuestFxStart(G, park, o)),
  };
})();
// ---- 実機で前と新を比べる(デバッグ設定の「技の演出」を入れた端末だけ。印が切・設定なしの人には何も出ず、数えもしない) ----
//   pick = いまの場面をどれで出すか(old = 前 / new = 新 / lite = 新で、見せ場の背景を出さない)。loop = 直前の場面を 前・新・背景なし の順にくり返す残り。見た目と数だけで、戦いの計算・記録・保存には触れない
const BEAT_QUEST_FX_TRIAL = (() => {
  const T = { pick: 'new', loop: 0, rows: { new: [], old: [], lite: [] }, shot: 0 };
  return {
    get on() { return typeof BATTLE_FX_BOOST_TRIAL !== 'undefined' && BATTLE_FX_BOOST_TRIAL.mode !== ''; }, get pick() { return T.pick; }, get loop() { return T.loop; }, T,
    // 場面が始まる時に1回だけ
    choose() { const m = this.on ? BATTLE_FX_BOOST_TRIAL.mode : 'new'; T.pick = T.loop > 0 ? ['lite', 'old', 'new'][T.loop % 3] : m === 'swap' ? (T.shot++ % 2 ? 'old' : 'new') : m === 'old' ? 'old' : 'new'; return T.pick; },
    add(kind, r) { if (r.n > 5) { const L = T.rows[kind]; L.push(r); if (L.length > 40) L.shift(); } },
    sum(kind) { const L = T.rows[kind]; if (!L.length) return null; const t = (k) => L.reduce((a, x) => a + x[k], 0); return { times: L.length, avg: (t('ms') / t('n')).toFixed(1), late: (t('late') / L.length).toFixed(1), max: Math.round(Math.max(...L.map((x) => x.max))) }; },
    clear() { T.rows = { new: [], old: [], lite: [] }; },
  };
})();
// 演奏から戻った時、面と絵の用意ができるまで、結果の場面の背景だけを出して待つ。0.7秒で間に合わなければ、今までの演出で始める
const BeatQuestFxGate = ({ b, skip = false, children }) => {
  const [kind] = React.useState(() => { const k = BEAT_QUEST_FX_TRIAL.choose(); if (k === 'old' && BEAT_QUEST_FX_TRIAL.on) BEAT_QUEST_FX_STAGE.close(); return k; }); // 「前」は、描く面を持たない本当の前の形で測る
  const kit = !skip && beatQuestPolishOn() && beatQuestFxKit(), bout = !!kit && !!BEAT_QUEST_BOUT.of(b), [go, setGo] = React.useState(() => !kit || (!bout && kit.ready(b))), [under, setUnder] = React.useState(!go);
  React.useEffect(() => { if (!go || !under) return undefined; const t = setTimeout(() => setUnder(false), 260); return () => clearTimeout(t); }, [go]); // 場面がうっすら出てくる間は、背景を後ろに残す(選ぶ画面を見せない)
  React.useLayoutEffect(() => { if (go) return undefined;
    let id = 0, step = 0, t0 = performance.now();
    const old = () => { const ms = performance.now() - t0, ok = kit.ready(b); if (bout && BEAT_QUEST_BOUT.state(b) === 'ready') { kit.waited(0); setGo(true); return; } if (ok && ms < 700 && kit.prep(b, step++)) { id = requestAnimationFrame(old); return; } if (ok || ms > 700) { kit.waited(ok ? ms : 0); setGo(true); } else id = requestAnimationFrame(old); };
    let heard = false; const sound = () => { if (!heard) { heard = true; beatQuestFxSeLate(b); } }; // 前の演出だけが鳴らす音
    const openOld = () => { if (b.log[b.log.length - 1]?.help) { setGo(true); return; } sound(); kit.open(b); t0 = performance.now(); id = requestAnimationFrame(old); };
    // 試合の舞台で出す番は、舞台だけを待つ。作れなかった時・間に合わなかった時は、ここで前の演出の面を用意してから始める(戦いの画面は、この番では前の面を作っていない)
    const look = () => { const s = BEAT_QUEST_BOUT.state(b); if (s === 'wait' && performance.now() - t0 > BEAT_QUEST_BOUT_WAIT / 2) sound(); /* 切り替わる前に読み終わるように、待つ時間の半分で読み始める */ if (s === 'ready') { kit.waited(0); setGo(true); } else if (s === 'wait' && performance.now() - t0 < BEAT_QUEST_BOUT_WAIT) id = requestAnimationFrame(look); else openOld(); };
    if (bout) id = requestAnimationFrame(look); else openOld();
    return () => cancelAnimationFrame(id); }, []);
  // 場面の始めから終わりまでの、コマの間隔を数える(比べている端末だけ)
  React.useEffect(() => { if (!BEAT_QUEST_FX_TRIAL.on || skip) return undefined; const r = { n: 0, ms: 0, late: 0, max: 0 }; let last = 0, id = 0; const f = (t) => { if (last) { const d = t - last; if (d < 2000) { r.n += 1; r.ms += d; r.max = Math.max(r.max, d); if (d > 34) r.late += 1; } } last = t; id = requestAnimationFrame(f); }; id = requestAnimationFrame(f); return () => { cancelAnimationFrame(id); BEAT_QUEST_FX_TRIAL.add(kind, r); }; }, []);
  return <>{under && bout ? <BeatQuestBoutStill b={b}/> : under ? <div className="mhqs mhqs-ally bqp bqx-gate" aria-hidden="true" style={beatQuestStoryBattleBgStyle(b)}><div className="shake"><i className="field-bg"/></div></div> : null}{go ? children : null}</>;
};
// 数の札。戦いの画面の左上に出す。「4回ずつ」= 直前の場面を 前・新・背景なし の順に12回くり返す(戦いは進まない)。味方の技は、いつも見せ場の形で比べる
const BeatQuestFxTrialPanel = ({ canLoop, onLoop }) => {
  const [, draw] = React.useState(0), T = BEAT_QUEST_FX_TRIAL;
  React.useEffect(() => { if (!T.on) return undefined; const t = setTimeout(() => draw((v) => v + 1), 60); return () => clearTimeout(t); }, []); // 最後の1回の数が入ってから描き直す
  if (!T.on) return null;
  const line = (k, name) => { const s = T.sum(k); return <div key={k}>{name}: {s ? `平均 ${s.avg}ms・34ms超え ${s.late}回・最長 ${s.max}ms(${s.times}回)` : 'まだ'}</div>; }, mode = BATTLE_FX_BOOST_TRIAL.mode, ok = BATTLE_FX_BOOST.usable();
  const btn = 'min-h-[44px] rounded border border-white/40 px-2';
  return (
    <div data-bq-fx-trial className="absolute left-1 top-[52px] rounded-lg border border-cyan-300/60 bg-black/85 px-2 py-1 text-[11px] font-bold leading-snug text-cyan-100" style={{ zIndex: 59, maxWidth: 'calc(100% - 8px)' }}>
      {line('old', '前')}{line('new', '新')}{line('lite', '新・背景なし')}
      <div className="opacity-75">味方の技のあとに押すと、見せ場の背景も比べられます</div>
      {ok ? null : <div className="text-amber-200">この端末の設定では、新しい演出は出ません</div>}
      <div className="mt-1 flex gap-1">
        <button type="button" className={btn} onClick={() => { BATTLE_FX_BOOST_TRIAL.set({ new: 'old', old: 'swap', swap: 'new' }[mode] || 'new'); draw((v) => v + 1); }}>{{ new: '新', old: '前', swap: '交互' }[mode]} ⇄</button>
        <button type="button" data-bq-fx-loop className={`${btn} bg-cyan-500 text-slate-900 disabled:opacity-40`} disabled={!canLoop} onClick={() => { T.clear(); T.T.loop = 12; onLoop(); }}>4回ずつ比べる</button>
        <button type="button" className={btn} onClick={() => { T.clear(); draw((v) => v + 1); }}>消す</button>
      </div>
    </div>
  );
};
// 物語の敵の技に要る組の絵(名前の表に無いので、ここで足す)
const beatQuestFxSets = (b) => { const L = new Set(['acts']), el = beatQuestElOf(b.foe.sp), T = beatQuestStoryFoeOriginals(b.bossId, b.foe.sp, b.foe.kind) || []; T.forEach((t) => { const a = beatQuestFxActOf(b.foe.sp, t.name, 'bq-story-', el), s = a && BATTLE_FX_BOOST_ELEM_SETS[a.act]; if (s) L.add(s); }); T.forEach((t) => { const a = beatQuestFxActOf(b.foe.sp, t.name, 'bq-story-', el), w = beatQuestFxWhat(a.act, t.name); if (w.wet) L.add('water'); battleFxBoostWhatSets(w.k).forEach((n) => L.add(n)); }); [...b.members, b.foe].forEach((m) => (m.techs || []).forEach((id) => { const t = beatQuestTechById(m.sp, id, m), a = t && beatQuestFxActOf(m.sp, t.name, t.id, beatQuestElOf(m.sp)); if (a) battleFxBoostWhatSets(battleFxBoostWhatOf(a.act, t.name).k).forEach((n) => L.add(n)); })); return [...L]; };

// 弾む大きさの上限: 出た瞬間の大きい字が、画面の端で切れない倍率。text … これから出す字(測る時だけ入れて、元へ戻す)
//   置き場所と、大きくなる中心(transform-origin)から、左右それぞれに入る倍率を出して小さい方を使う。画面を横に回した器でも同じに測る
//   also … 出す字を入れて測っている間に、一緒に測りたい物(字を入れ直すたびに画面を並べ直して重いので、測るのを1回にまとめる)
const beatQuestPopFit = (root, el, z, text = null, also = null) => {
  if (!el) return z; const keep = el.textContent; if (text !== null) el.textContent = text;
  const R = beatQuestCoachRectOf(root), r = beatQuestCoachRectOf(el), o = parseFloat(getComputedStyle(el).transformOrigin), w = el.offsetWidth, k = w > 0 ? o / w : 0.5; if (also) also(); if (text !== null) el.textContent = keep;
  if (!(r.width > 0) || !(R.width > 0)) return z; const pad = 8 + r.height * 0.06, ox = r.left + r.width * k; // pad … ふちの太さと、当たりの揺れの分
  return Math.max(1, Math.min(z, k > 0.01 ? (ox - R.left - pad) / (r.width * k) : 9, k < 0.99 ? (R.left + R.width - pad - ox) / (r.width * (1 - k)) : 9));
};
const beatQuestFxStart = (G, park, { root, ally, sp, colors, tech, id, el, big, crit, all, rate, ko }) => {
  const S = G.S, r = BATTLE_FX_BOOST.renderer, born = performance.now(); if (!S || !r || r.dead || !BATTLE_FX_BOOST.shown) return null;
  const kind = beatQuestFxActOf(sp, tech, id, el); if (!kind) return null; // 変身する子(フロリエル)は、今までの専用の場面
  const set = BATTLE_FX_BOOST_ELEM_SETS[kind.act]; if (!r.hasSet('acts') || (set && !r.hasSet(set))) return null;
  const host = root.querySelector('.bqx-host'), cam = root.querySelector('.shake'), shade = root.querySelector('.bqx-shade'), foeImg = root.querySelector('.shake .foe img.art'), hurt = root.querySelector('.bqp-hurt');
  const me = ally ? root.querySelector('.shake .hero') : foeImg, to = ally ? foeImg : hurt; if (!host || !me || !to) return null;
  const tier = ally ? (BEAT_QUEST_FX_TRIAL.loop > 0 ? 3 : beatQuestFxTier(rate, big, ko)) : all ? 2 : 1, unique = tier === 3, wantCrit = ally && !!crit;
  // 長さは今の場面まで(ふつう2.05秒・とどめ2.85秒)。当たりは今(0.9秒)と同じころまで
  let time = null, T = 0; for (const t of unique ? [1500, 1700, 1900] : [1250, 1450, 1700]) { T = t; time = battleFxBoostActTime({ act: kind.act, skill: kind.skill, unique, crit: wantCrit }, t); if (time) break; } if (!time) return null;
  // 全体攻撃は、力をためてから波が来るまでを見せる(当たりを 0.4秒ほど後ろへ。前の場面の 0.9秒より早いまま)
  if (!ally && all) { const t0 = time, w = Math.max(0, Math.min(460, 800 - t0.hit)); time = { ...t0, D: t0.D + w, map: (t) => (t <= w ? t - w - t0.D : t0.map(t - w)), real: (v) => t0.real(v) + w, hit: t0.hit + w, end: t0.end + w, key: `${t0.key}+${w}` }; T += w; }
  // 測るのはここで1回だけ(書く → 測るをくり返すと、そのたびに画面の並べ直しが起きて止まる)。縦横ボタンで回した横は、場所を90度戻して読む
  root.classList.add('bqx');
  const rr = root.getBoundingClientRect(), W = root.offsetWidth, H = root.offsetHeight, far = Math.hypot(window.innerWidth, window.innerHeight), turned = Math.abs(rr.width - W) > 2;
  const seen = (e) => { const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - rr.left - rr.width / 2, dy = q.top + q.height / 2 - rr.top - rr.height / 2; return turned ? { x: W / 2 + dy, y: H / 2 - dx, w: q.height, h: q.width } : { x: W / 2 + dx, y: H / 2 + dy, w: q.width, h: q.height }; };
  const art = seen(me), tb = seen(to), tall = me.offsetHeight, kids = ally ? [] : [...hurt.querySelectorAll('.h')].map((e) => ({ e, ...seen(e) }));
  const th = foeImg === to && foeImg.naturalWidth ? foeImg.naturalHeight * Math.min(tb.w / foeImg.naturalWidth, tb.h / foeImg.naturalHeight) : tb.h * (all ? 0.9 : 0.8);
  // 敵が分かる大きさまでに抑え、成績の段で大きくする。大きさは「敵の輪」の大きさとして部品へ渡す。敵の攻撃は、よく防ぐほど小さい
  // 敵が体でぶつかる技は、大きさを保ったまま味方の手前(味方の胸の高さに足が来る所)で止める。味方の足もとまで来ると、ライフの棒に重なる
  const lunge = !ally && (BATTLE_FX_BOOST_ACT_BODY.has(kind.act) || BEAT_QUEST_FX_NEAR_ACTS.includes(kind.act));
  const k = BFB.cl(th / 170, 0.62, 1.12) * BEAT_QUEST_FX_GROW[tier] * (ally ? 1 : (all ? 1.7 : 1.3) - 0.5 * rate), at = { ring: { x: tb.x, y: tb.y, w: 168 * k, h: 168 * k }, art, foe: tb, tall, near: lunge ? 0.86 : ally ? 0.56 : 0, lift: lunge ? 68 + tb.h * 0.12 / k : 0, burst: ally ? 1.7 : 1.9 };
  const anims = root.getAnimations({ subtree: true }); // もとの動きの一覧も、画面に手を入れる前に読む(後で読むと、見た目の計算がもう1回走る)
  const key = 'bq'; me.setAttribute('data-boost-ally', key); to.setAttribute('data-boost-foe', ''); if (ally) foeImg.parentElement.setAttribute('data-enemy-art-box', '');
  const own = [], move = (e, f, o) => { if (!e) return; const a = e.animate(f, { fill: 'both', ...o }); a.bqOwn = true; own.push(a); };
  host.appendChild(G.box); G.box.style.visibility = ''; S.wh = [W, H];
  const undo = () => { S.extra = null; root.querySelectorAll('.bqx-ko').forEach((e) => e.remove()); own.forEach((a) => { try { a.cancel(); } catch (e) {} }); me.removeAttribute('data-boost-ally'); to.removeAttribute('data-boost-foe'); foeImg.parentElement.removeAttribute('data-enemy-art-box'); S.wh = null; };
  // 残像の絵。物語の敵は、種族の絵と違う姿で出る子がいるので、いま画面に出ている絵から作る
  const ghost = !ally && r.actor('enemy', foeImg, 384) ? 'enemy' : battleFxBoostActorKey({ ...ALL_PLAYER_MONSTERS[sp], id: sp, colors });
  const plan = { id: ++G.seq, born, kind: 'act', key: kind.act, act: kind.act, v: 0, seed: 0, unique, crit: wantCrit, lv: ally ? [1, 2, 2, 3][tier] : 2, skill: kind.skill, time, slotIndex: key, me: ghost, T, hit: time.hit, rate: 1, mute: true, at };
  let se = null; try { se = S.start(plan); } catch (e) { se = null; } if (!se) { undo(); park(); root.classList.remove('bqx'); return null; }
  const full = ko ? 2850 : Math.max(1500, Math.min(2050, time.hit + (unique ? 1050 : 900))), hit = time.hit, end = Math.max(hit + (ko ? 1500 : 640), full - Math.min(400, G.waited)); G.waited = 0; // 用意を待った分は、終わりの余韻から引く(1手の長さを今までより延ばさない)
  const fx = (tb.x / W) * 100, fy = (tb.y / H) * 100, what = beatQuestFxWhat(kind.act, tech), wave = !ally && all, boom = hit + 470, late = performance.now() - born;
  const jolt = (n) => [0, 1, -0.85, 0.62, -0.42, 0.24, -0.1, 0].map((v, i) => `${(v * n).toFixed(1)}px, ${((i % 2 ? 1 : -1) * v * n * 0.7).toFixed(1)}px`), amp = (ally ? [2, 5, 9, 16][tier] : (wave ? 13 : 9) * (1.15 - 0.75 * rate)) * (ko ? 1.25 : 1);
  // 見せ場: 溜めで属性の色の背景に替わり、当たる所で敵へ大きく寄る → 一瞬止まる → 揺れる。ふつうの技は、揺れと当たりの絵だけ
  if (unique) {
    // 背景は当たりの前後だけ(ずっと出すと、画面いっぱいの塗り直しが続いて重い)。lite = 端末の比べで、背景の代わりに暗くするだけ
    const lite = BEAT_QUEST_FX_TRIAL.pick === 'lite', from = Math.max(0, hit - 320), full2 = Math.max(40, hit - 170), last = Math.min(end - 180, ko ? boom + 460 : hit + 420), o = (t) => Math.max(0, Math.min(1, t / end));
    const L = battleFxBoostScene(el, fx, fy, far), field = root.querySelector('.field-bg'); L.back.classList.add('bqx-ko'); shade.after(L.back);
    if (lite) { L.back.remove(); move(shade, [{ opacity: 0 }, { opacity: 0, offset: o(from) }, { opacity: 0.6, offset: o(full2) }, { opacity: 0.6, offset: o(last) }, { opacity: 0, offset: o(last + 160) }, { opacity: 0 }], { duration: end }); }
    else move(L.back, [{ opacity: 0 }, { opacity: 0, offset: o(from) }, { opacity: 1, offset: o(full2) }, { opacity: 1, offset: o(last) }, { opacity: 0, offset: o(last + 160) }, { opacity: 0 }], { duration: end });
    const ray = (r, z2) => `rotate(${r}deg) scale(${(L.z * z2).toFixed(2)})`; if (!lite) move(L.rays, [{ transform: ray(0, 0.6) }, { transform: ray(5, 0.72), offset: hit / end }, { transform: ray(9, 1.02), offset: Math.min(0.97, (hit + 140) / end) }, { transform: ray(15, 1.12) }], { duration: end });
    if (field && !lite) { const hide = setTimeout(() => { field.style.visibility = 'hidden'; }, full2 + 20), show = setTimeout(() => { field.style.visibility = ''; }, last - 20); own.push({ cancel() { clearTimeout(hide); clearTimeout(show); field.style.visibility = ''; } }); } // 隠れている間は塗らない
    cam.style.transformOrigin = `${fx}% ${fy}%`; const z = ko ? 1.42 : 1.3, F = [[0, 1], [hit - 150, 1.07], [hit, z], [hit + 90, z]], J = jolt(amp); J.forEach((p, i) => F.push([hit + 90 + i * 34, z - 0.02 * i, p]));
    if (ko) { F.push([boom, 1.5]); J.forEach((p, i) => F.push([boom + 20 + i * 38, 1.3 - 0.03 * i, p])); } F.push([Math.min(end - 40, (ko ? boom + 640 : hit + 640)), 1]); F.push([end, 1]);
    move(cam, F.map(([t, v, p]) => ({ offset: Math.max(0, Math.min(1, t / end)), transform: `translate(${p || '0px, 0px'}) scale(${v.toFixed(3)})`, easing: t === hit - 150 ? 'cubic-bezier(.6,0,.9,.6)' : 'ease-out' })), { duration: end });
  } else {
    if (!ally) move(shade, [{ opacity: 0 }, { opacity: 0.4, offset: 0.2 }, { opacity: 0.34, offset: Math.min(0.9, (hit + 300) / end) }, { opacity: 0 }], { duration: end });
    move(cam, jolt(amp).map((p) => ({ transform: `translate(${p})` })), { duration: wave ? 420 : 250, delay: hit, fill: 'none' });
  }
  // 受けた子: 全体攻撃は、波が来た順(まん中 → 左右)に1体ずつ
  const order = (i) => (wave ? Math.abs(i - (kids.length - 1) / 2) * 90 : 0);
  if (!ally) kids.forEach(({ e }, i) => { const p = 1.5 - 1.1 * rate, sg = wave ? Math.sign(i - 1) || 0.4 : 0.5; move(e, [{ transform: 'none' }, { transform: `translate(${sg * 12 * p}px,${22 * p}px) rotate(${sg * 13 * p}deg) scale(${1 + 0.14 * p},${1 - 0.2 * p})`, offset: 0.13 }, { transform: `translate(${sg * -5 * p}px,${-15 * p}px) rotate(${sg * -5 * p}deg)`, offset: 0.48 }, { transform: 'none' }], { duration: 560, delay: hit + order(i), easing: 'ease-out', fill: 'none' }); });
  // 同じ面へ足す絵: 当たり・波・砕ける体
  const seed = 1 + (G.seq % 17), lv = tier, foeSp = ko ? r.actor('enemy', foeImg, 384) : null, fb = ko ? { x: tb.x, y: tb.y, w: foeImg.naturalWidth * th / foeImg.naturalHeight, h: th } : null, size = Math.min(W * 0.62, ally ? th * 0.78 : tb.h * 0.75), hits = time.multi || [0];
  const own1 = BATTLE_FX_BOOST_ACT_BODY.has(kind.act);
  const wl = Math.max(260, hit * 0.66), foeY = art.y + art.h * 0.18;
  S.extra = { t0: performance.now() - Math.min(120, late), from: wave ? hit - wl : hit - 34, to: ko ? boom + 980 : hit + battleFxBoostImpactLen(wave ? 2 : lv) + (wave ? 200 : 0) + (hits.length - 1) * 120, draw: (c, t) => {
    if (wave) battleFxBoostWave(c, (t - hit + wl) / wl, { W, y0: foeY, y1: tb.y, elem: el, what, t });
    // 体で打つ技は、モンヒロバトルと同じ技の部品が当たりのはじけを描くので、ここでは破片と地面だけを足す(bare)
    if (ally) battleFxBoostImpact(c, t - hit, { bare: own1, x: tb.x, y: tb.y, s: size, elem: el, what, lv, seed });
    else kids.forEach((k2, i) => battleFxBoostImpact(c, t - hit - order(i), { bare: own1 && order(i) === 0, x: k2.x, y: k2.y, s: Math.min(W * 0.4, k2.h * 0.62) * (1.25 - 0.6 * rate), elem: el, what: wave && what.wet ? { k: 'water', bits: ['drop', ...what.bits] } : what, lv: wave ? 1 : 2, seed: seed + i * 7 }));
    if (ko) { battleFxBoostShatter(c, t - boom, foeSp, fb, el); battleFxBoostImpact(c, t - boom, { x: tb.x, y: tb.y, s: size * 1.1, elem: el, what: { k: 'break', bits: ['glint', 'star5'] }, lv: 3, seed: seed + 5, soft: true }); }
  } };
  if (ko) beatQuestFxKo({ foeImg, root, move, hit, boom });
  // 数字と「CRITICAL!」「パーフェクト!」: 当たった瞬間に大きく出て、弾んで止まる(scale だけを動かし、置き場所の transform には触れない)
  const pop = (num, text) => { const lbl = root.querySelector('.critlbl'), z = beatQuestPopFit(root, num, [1.35, 1.5, 1.65, 1.7][ally ? tier : 2], text), z2 = beatQuestPopFit(root, lbl, 1.8); move(num, [{ opacity: 0, scale: String(z) }, { opacity: 1, scale: String(z), offset: 0.01 }, { opacity: 1, scale: '.86', offset: 0.36, easing: 'ease-out' }, { opacity: 1, scale: String(Math.min(1.12, z)), offset: 0.6 }, { opacity: 1, scale: '1' }], { duration: unique ? 340 : 260, delay: hit, easing: 'cubic-bezier(.5,0,.7,.4)' }); move(lbl, [{ opacity: 0, scale: String(z2), translate: z2 < 1.8 ? '0 0' : '-20px 0' }, { opacity: 1, scale: '.92', translate: '0 0', offset: 0.5 }, { opacity: 1, scale: '1', translate: '0 0' }], { duration: 300, delay: hit + 110, easing: 'ease-out' }); };
  return { pop, hit, end, tier, anims, se: beatQuestFxSe({ heard: se, what, lv: ally ? tier : all ? 2 : 1, ally, all, crit: wantCrit, ko, hit, boom, hits, n: 1 + (G.seq % 2) }), stop() { undo(); try { S.halt(); } catch (e) {} park(); } };
};
// とどめ: 最後の一撃 → 止まって震える → 砕ける(絵は同じ面に描く)→「撃破!」が大きく出る。白い全画面の点滅は使わない(光るのは敵の体だけ)
const beatQuestFxKo = ({ foeImg, root, move, hit, boom }) => {
  const n = boom - hit - 60, F = [[0, 1, 0]]; for (let i = 0; i < 8; i++) F.push([(i + 1) / 9, 1.2 + i * 0.32, (i % 2 ? 1 : -1) * (3 + i * 0.8)]); F.push([1, 4, 0]);
  move(foeImg, F.map(([o, b, x]) => ({ offset: o, filter: `brightness(${b})`, transform: `translate(${x}px,0)` })), { duration: n, delay: hit + 60, fill: 'none' });
  move(foeImg, [{ opacity: 1 }, { opacity: 0 }], { duration: 1, delay: boom, fill: 'forwards' });
  move(root.querySelector('.ko-stamp'), [{ opacity: 0, transform: 'translate(-50%,-50%) scale(3.2) rotate(-14deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(.9) rotate(-6deg)', offset: 0.42, easing: 'ease-out' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.12) rotate(-8deg)', offset: 0.68 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(-8deg)' }], { duration: 380, delay: boom + 230, easing: 'cubic-bezier(.5,0,.8,.6)' });
};
