// 助手がモンヒロバトルにいるときにできること: 👀 修行を見る・📣 応援する(2026-11-11 シュギョウ2・台帳 #5350)
//   設計と止め絵: docs/progress/assistant-peer/masmon-train/cheer/PLAN.md
//   社長の答え(窓口経由 2026-11-11): 応援は 1回 熟練+1・💗+5・1日3回/練習の相手はフレンドのマスモン → 自分の別のマスモン → 一人(一人は修行の伸び ×0.5)/
//   修行を見ても応援と同じ得(見ると応援を合わせて1日3回・移動1回に1回)
//   公開の印 RELEASE_FLAGS.assistantMasmonCheer が偽のあいだ、口はすべて null / 何もしない(修行の結果も今のまま)
//   保存は新しいキー mh_assistant_masmon_cheer_v1 だけ。修行の保存(mh_assistant_masmon_train_v1)へは熟練を足すだけ(amgtSave の守りを通す)
const ASSISTANT_MASMON_CHEER_KEY = 'mh_assistant_masmon_cheer_v1';
// 数字はここだけ
const AMGC_NUM = Object.freeze({
  mastery: 1, // 1回の熟練(いちばん最近に修行したマスモンの、いちばん低い技1つ)
  bond: 5, // 1回の 💗 仲良し度(data/assistants.js の lifeCheer。1日の上限もそちら)
  perDay: 3, // 見る・応援を合わせて、助手1人の1日の回数
  soloMult: 0.5, // 一人で修行したときの伸び(練習相手がいない。社長が ×0.5 を選んだ・部の推奨は ×0.7)
  friendDays: 7, // フレンドの登録編成を見つけた日から、相手ありとみなす日数
});
const amgcOn = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantMasmonCheer === true && typeof amgtOn === 'function' && amgtOn();
const amgcOkAid = (aid) => typeof aid === 'string' && /^[a-z]{2,12}$/.test(aid);
const amgcInt = (v, d, lo, hi) => (Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : d);
// 形: { v:1, day: { [助手]: { d: 日, n: 今日の回数, s: [得をもらった生活の回 abs] } }, fr: フレンドの登録編成を見つけた日(-1 は無し) }
const normalizeAssistantMasmonCheer = (raw) => {
  const out = { v: 1, day: {}, fr: -1 };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  if (raw.day && typeof raw.day === 'object' && !Array.isArray(raw.day)) for (const [aid, x] of Object.entries(raw.day)) {
    if (!amgcOkAid(aid) || !x || typeof x !== 'object') continue;
    out.day[aid] = { d: amgcInt(x.d, -1, -1, 1e7), n: amgcInt(x.n, 0, 0, 99), s: [...new Set((Array.isArray(x.s) ? x.s : []).filter(n => Number.isInteger(n) && n >= 0))].slice(-12) };
  }
  out.fr = amgcInt(raw.fr, -1, -1, 1e7);
  return out;
};
const AMGC_STORE = { state: normalizeAssistantMasmonCheer(null), loaded: false, subs: new Set(),
  set(next) { this.state = next; this.subs.forEach(f => { try { f(next); } catch (_) {} }); },
  load() {
    if (this.loaded) return Promise.resolve(this.state);
    this._p = this._p || (async () => {
      let raw = null; try { raw = typeof storeGet === 'function' ? await storeGet(ASSISTANT_MASMON_CHEER_KEY, null, false) : null; } catch (_) {}
      this.loaded = true; this.set(normalizeAssistantMasmonCheer(raw)); return this.state;
    })();
    return this._p;
  } };
// 読み込む前は書かない(空の既定値で前の記録を上書きしない)
const amgcSave = (next) => {
  if (!AMGC_STORE.loaded) return false;
  AMGC_STORE.set(next);
  try { if (typeof storeSet === 'function') storeSet(ASSISTANT_MASMON_CHEER_KEY, next, false); } catch (_) {}
  return true;
};
if (typeof window !== 'undefined') setTimeout(() => { try { if (amgcOn()) AMGC_STORE.load(); } catch (_) {} }, 0);

const amgcToday = (now = Date.now()) => amgtSlotDay(amgtSlotOf(now));
const amgcRowsOf = (aid) => {
  try { return typeof assistantMasmonRowsOf === 'function' && typeof ASSISTANT_MASMON_STORE !== 'undefined' ? assistantMasmonRowsOf(ASSISTANT_MASMON_STORE.state, aid).filter(t => t && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[t.monster]) : []; } catch (_) { return []; }
};
// 解放前の助手には関われない(カイホウ assistantPartnerOkNow。無いあいだ・今の人は常に関われる)
const amgcPartnerOk = (aid) => { try { return typeof assistantPartnerOkNow === 'function' ? assistantPartnerOkNow(aid) !== false : true; } catch (_) { return true; } };
const amgcLife = () => (typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state && ASSISTANT_LIFE_STORE.state.life) || null;
const amgcAtBattle = (aid, life = amgcLife()) => {
  try { const w = typeof assistantLifeWhereOf === 'function' ? assistantLifeWhereOf(life, aid) : null; return !!(w && w.place === AMGT_PLACE); } catch (_) { return false; }
};

// 修行の種類を、何を伸ばす修行かの文で(2026-11-15 社長 r1115-027)
const AMGC_KIND_SENTENCE = Object.freeze({ pow: 'ちからを伸ばす修行', wise: 'かしこさを伸ばす修行', hit: '命中を伸ばす修行', eva: '回避を伸ばす修行', tough: '防御を伸ばす修行', real: '実戦で技を磨く修行' });
// ---------- 練習の相手(社長: フレンドのマスモン → 自分の別のマスモン → 一人) ----------
// 修行は通信せずに回るので、「フレンド」は 👀 で見たときに登録編成を見つけた日を覚えておく(amgcNoteFriend)
const amgcSparOf = (aid, now = Date.now()) => {
  const fr = AMGC_STORE.state.fr;
  if (fr >= 0 && amgcToday(now) - fr < AMGC_NUM.friendDays) return 'friend';
  if (amgcRowsOf(aid).length >= 2) return 'own';
  return 'solo';
};
// 修行の伸びの掛け算(修行の amgtDo から呼ぶ)。印が偽なら 1
const amgcSparMult = (aid) => { try { return amgcOn() && AMGC_STORE.loaded && amgcSparOf(aid) === 'solo' ? AMGC_NUM.soloMult : 1; } catch (_) { return 1; } };
const amgcNoteFriend = (found, now = Date.now()) => {
  if (!found || !AMGC_STORE.loaded) return;
  const d = amgcToday(now); if (AMGC_STORE.state.fr === d) return;
  amgcSave({ ...AMGC_STORE.state, fr: d });
};

// ---------- いちばん最近の修行 ----------
// { row, key, me, log(そのときの1回), today }。修行が1回も無ければ null
const amgcLastShugyo = (aid, now = Date.now()) => {
  const rows = amgcRowsOf(aid); const mons = (AMGT_STORE.state.mons || {})[aid] || {};
  let best = null;
  for (const row of rows) {
    const me = mons[amgtKeyOf(row)]; const x = me && me.log[me.log.length - 1];
    if (x && (!best || x.s > best.log.s)) best = { row, key: amgtKeyOf(row), me, log: x };
  }
  if (best) best.today = amgtSlotDay(best.log.s) === amgcToday(now);
  return best;
};
const amgcTechName = (monster, id) => ((AMGT_SENSE.find(x => x[0] === id) || [])[1]) || ((amgtTechsOf(monster).find(t => t.id === id) || {}).name) || '';

// ---------- 地図の窓の1行(ナカヨシ19が place==='battle' の行で呼ぶ) ----------
// 印が偽・マスモンがいない → null(ボタンも「きょうの修行」の行も出さない)
const assistantMasmonTrainRowInfo = (aid, now = Date.now()) => {
  if (!amgcOn() || !amgcOkAid(aid) || !amgcPartnerOk(aid)) return null;
  const rows = amgcRowsOf(aid); if (!rows.length) return null;
  const last = amgcLastShugyo(aid, now);
  let today = null;
  if (last && last.today) {
    const g = last.log.g || {}; const mainId = Object.keys(g).sort((a, b) => g[b] - g[a])[0];
    today = { nick: last.row.nick || '', monster: last.row.monster, kindText: AMGC_KIND_SENTENCE[last.log.k] || '', kind: (AMGT_KINDS[last.log.k] || {}).name || '', act: (AMGT_KINDS[last.log.k] || {}).act || '',
      learned: last.log.l ? amgcTechName(last.row.monster, last.log.l) : '', main: mainId ? amgcTechName(last.row.monster, mainId) : '', gain: mainId ? g[mainId] : 0, fail: !!last.log.f };
  }
  const st = AMGC_STORE.state.day[aid]; const d = amgcToday(now);
  const used = st && st.d === d ? st.n : 0; const life = amgcLife();
  const thisMove = !!(st && st.d === d && life && Number.isInteger(life.abs) && st.s.includes(life.abs));
  const left = Math.max(0, AMGC_NUM.perDay - used);
  const why = !AMGC_STORE.loaded ? '読み込み中です' : !amgcAtBattle(aid, life) ? 'モンヒロバトルにいるときにできます' : left <= 0 ? '今日はもう応援しました(朝4時に戻ります)' : thisMove ? '次の時間帯にまた応援できます' : null;
  return { today, last: last ? { nick: last.row.nick || '', today: last.today } : null, left, perDay: AMGC_NUM.perDay, canCheer: !why, why, spar: amgcSparOf(aid, now) };
};

// ---------- 📣 応援する(👀 で見たときも同じ得・合わせて1日3回・移動1回に1回) ----------
// 返り: { ok:true, nick, tech, from, to, bond } か { ok:false, why }
const assistantMasmonCheer = (aid, via = 'cheer', now = Date.now()) => {
  const info = assistantMasmonTrainRowInfo(aid, now);
  if (!info) return { ok: false, why: 'off' };
  if (!info.canCheer) return { ok: false, why: info.why };
  if (!AMGT_STORE.loaded) return { ok: false, why: '読み込み中です' };
  const life = amgcLife(); if (!life || !Number.isInteger(life.abs)) return { ok: false, why: '読み込み中です' };
  const rows = amgcRowsOf(aid);
  const last = amgcLastShugyo(aid, now);
  const row = (last && last.today ? last.row : null) || rows.slice().sort((a, b) => a.slot - b.slot)[0];
  const e = typeof amgEntryOf === 'function' ? amgEntryOf(aid, row) : null;
  const { next, me } = amgtEnsure(AMGT_STORE.state, aid, row, e);
  const tid = me.learn.slice().sort((a, b) => (me.m[a] || 0) - (me.m[b] || 0) || a.localeCompare(b))[0];
  let from = 0, to = 0;
  if (tid) { from = me.m[tid] || 0; to = Math.min(100, from + AMGC_NUM.mastery); me.m[tid] = to; }
  if (amgtSave(next) === false) return { ok: false, why: '読み込み中です' }; // 保存待ちのあいだは undefined が返る(書けている)
  const d = amgcToday(now); const st0 = AMGC_STORE.state.day[aid];
  const st = st0 && st0.d === d ? st0 : { d, n: 0, s: [] };
  amgcSave({ ...AMGC_STORE.state, day: { ...AMGC_STORE.state.day, [aid]: { d, n: st.n + 1, s: [...st.s, life.abs].slice(-12) } } });
  try { if (typeof assistantLifeAddBondWithFx === 'function') assistantLifeAddBondWithFx(aid, 'lifeCheer', AMGC_NUM.bond); } catch (_) {}
  return { ok: true, via, nick: row.nick || '', tech: tid ? amgcTechName(row.monster, tid) : '', from, to, bond: AMGC_NUM.bond, left: Math.max(0, AMGC_NUM.perDay - st.n - 1) };
};

// ---------- 👀 修行を見る(練習試合を短く。保存しない・得は応援と同じで1回) ----------
const AMGC_HOST = { open: null, subs: new Set(), set(v) { this.open = v; this.subs.forEach(f => { try { f(v); } catch (_) {} }); } };
const assistantMasmonTrainWatchOpen = (aid) => { if (!amgcOn() || !amgcOkAid(aid) || !amgcPartnerOk(aid) || !amgcRowsOf(aid).length) return false; AMGC_HOST.set({ assistantId: aid, at: Date.now() }); return true; };
// 地図の中に1つだけ置く入れ物(ナカヨシ19)
function AssistantMasmonTrainWatchHost() {
  const [open, setOpen] = useState(AMGC_HOST.open);
  // 入れ物が消えるとき(画面を閉じた・タブを替えた)は「開いている」も消す。残ると、次に地図を開いたとき練習試合が勝手に始まっていた
  //   (2026-11-12 社長「助手のオート対戦が気付いたらはじまってた」)
  useEffect(() => { const f = (v) => setOpen(v); AMGC_HOST.subs.add(f); return () => { AMGC_HOST.subs.delete(f); if (!AMGC_HOST.subs.size) AMGC_HOST.open = null; }; }, []);
  if (!open) return null;
  return <AssistantMasmonTrainWatch key={open.at} assistantId={open.assistantId} onClose={() => AMGC_HOST.set(null)}/>;
}
// 相手のチーム。friend … masmonPvpFriends の登録編成(印 assistantMasmonBattlePvp が偽なら空)
const amgcFoeOf = async (engine, aid, mineKey) => {
  try {
    if (typeof masmonPvpFriends === 'function' && typeof masmonPvpEntriesOf === 'function') {
      const r = await masmonPvpFriends();
      const f = r && r.ok ? r.friends.find(x => x.registered) : null;
      if (f) {
        amgcNoteFriend(true);
        const rows = await masmonPvpEntriesOf([f.friendId]); const t = rows && rows[0] && rows[0].team;
        const m = t && Array.isArray(t.members) ? t.members[0] : null;
        if (m) return { kind: 'friend', label: `${f.name || 'フレンド'}の${m.name || ''}`, team: { assistantId: rows[0].assistant_id, tactics: Number.isFinite(t.tactics) ? t.tactics : 40, members: [m] } };
      }
    }
  } catch (_) {}
  const others = ambbUnitsOf(engine, aid, amgcRowsOf(aid).filter(r => amgtKeyOf(r) !== mineKey)).sort((a, b) => b.total - a.total);
  if (others[0]) return { kind: 'own', label: others[0].row.nick || '', team: { assistantId: aid, tactics: ambbTacticsOf(aid, [others[0].row]), members: [others[0].unit] } };
  return { kind: 'solo', label: '', team: null };
};
function AssistantMasmonTrainWatch({ assistantId, onClose }) {
  const aid = assistantId;
  const who = (typeof ASSISTANT_LIST !== 'undefined' && ASSISTANT_LIST.find(a => a.id === aid)) || null;
  const [engine, setEngine] = useState(typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE || null : null);
  const [battle, setBattle] = useState(null); // { r, frames, maxHp, moves, teamA, teamB, foe } / { solo:true, techs }
  const [pos, setPos] = useState(0);
  const [speed, setSpeed] = useState('hl');
  const [done, setDone] = useState(false);
  const [gift, setGift] = useState(null);
  const [failed, setFailed] = useState(false);
  const [paused, setPaused] = useState(false);
  const [foeSheet, setFoeSheet] = useState(null); // 相手の技の枠を押して開く、その間合いの相手の技の一覧(見るだけ・r1119-070 ③)
  const [bg, setBg] = useState(() => (typeof msaBgRead === 'function' ? msaBgRead() : 'arena'));
  const reduce = useMemo(() => (typeof msaReduce === 'function' ? msaReduce() : false), []);
  const last = amgcLastShugyo(aid);
  const row = last ? last.row : amgcRowsOf(aid).slice().sort((a, b) => a.slot - b.slot)[0];
  useEffect(() => {
    let alive = true;
    if (!engine && typeof ambwLoadEngine === 'function') ambwLoadEngine().then((e) => { if (!alive) return; if (e) setEngine(e); else setFailed(true); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!engine || !row || battle) return undefined;
    let alive = true;
    (async () => {
      try { if (typeof amgTick === 'function') await amgTick(aid); } catch (_) {} // 育成のまだの回を先に決める(ミセカタ2の注意)
      let catalog = null; try { catalog = engine.buildCatalog({ ALL_PLAYER_MONSTERS, ASSISTANT_MASMON_TECHS: ambwTechTable() }); } catch (_) {}
      const mine = ambbUnitsOf(engine, aid, [row])[0];
      if (!catalog || !mine) { if (alive) setFailed(true); return; }
      const foe = await amgcFoeOf(engine, aid, amgtKeyOf(row));
      if (!alive) return;
      const teamA = { assistantId: aid, tactics: ambbTacticsOf(aid, [row]), members: [mine.unit] };
      if (!foe.team) { const T = amgtTechsOf(row.monster); const own = (mine.unit.techs || []).map(x => (typeof x === 'string' ? T.find(t => t.id === x) : x)).filter(Boolean); setBattle({ solo: true, teamA, techs: (own.length ? own : T.filter(t => t.learn && t.learn.start)).slice(0, 4) }); return; }
      const seed = `amgc-${aid}-${last ? last.log.s : 0}`; // 同じ修行なら何度見ても同じ試合
      let r; try { r = engine.simulate({ seed, catalog, teamA, teamB: foe.team, balance: 'A', trace: true }); } catch (_) { setFailed(true); return; }
      const st = r.log[0] || {};
      setBattle({ r, frames: ambwFramesOf(r.log), maxHp: { A: st.aHp || [], B: st.bHp || [] }, moves: { A: st.aMoves || [], B: st.bMoves || [] }, teamA, teamB: foe.team, foe, catalog });
    })();
    return () => { alive = false; };
  }, [engine]);
  // 再生(モンサクの試合と同じ進め方・同じ間。短く見せるので ★見せ場だけ から始める。2026-11-14 社長「ここも見直して」)
  const len = battle ? (battle.solo ? battle.techs.length + 1 : battle.r.log.length) : 0;
  const sf = speed === 'x2' ? 0.55 : 1;
  useEffect(() => {
    if (!battle || done || paused) return undefined;
    if (pos >= len - 1) { const t = setTimeout(() => setDone(true), 800); return () => clearTimeout(t); }
    const next = () => { let n = pos + 1; if (!battle.solo && speed === 'hl') while (n < len - 1 && !ambwIsHighlight(battle.r.log[n], battle.maxHp)) n++; return n; };
    let ms = 1100;
    if (!battle.solo && typeof msaStepMs === 'function') { const cur = battle.r.log[pos] || {}; ms = Math.round(msaStepMs(cur, cur.side === 'B' ? battle.teamB : battle.teamA, reduce, battle.r.log, sf) * sf); }
    const t = setTimeout(() => setPos(next()), ms);
    return () => clearTimeout(t);
  }, [battle, pos, speed, done, paused]);
  const info = assistantMasmonTrainRowInfo(aid);
  // 見終えたら応援と同じ得(社長「応援と同じで」)。できない時間帯なら何もしない
  useEffect(() => { if (done && !gift) setGift(assistantMasmonCheer(aid, 'watch')); }, [done]);
  const g = last ? last.log.g || {} : {};
  const gains = Object.entries(g).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const me = last ? last.me : null;
  // ねらい(この修行で何を伸ばす試合か)。結果は修行の記録に決まっている。ここでは「何のための練習試合か」を最初に出す
  const aimNames = gains.map(([k]) => amgcTechName(row.monster, k));
  // 覚える技があればその名前(「覚えた技」と「伸びた技」を両方)・伸ばす技があればその名前。決まっていない回だけ「技の熟練」
  const learnedName = last && last.log.l ? amgcTechName(row.monster, last.log.l) : '';
  const growNames = aimNames.filter(n => n && n !== learnedName);
  const aim = learnedName ? `新しい技「${learnedName}」を覚えるための練習試合${growNames.length ? `(${growNames.join('・')}の熟練も伸ばします)` : ''}`
    : growNames.length ? `「${growNames.join('」「')}」の技の熟練度を伸ばす練習試合` : '技の熟練を伸ばす練習試合';
  const faceOf = (aId) => { const a = typeof ASSISTANT_LIST !== 'undefined' ? ASSISTANT_LIST.find(x => x.id === aId) : null; return a ? { a, src: assistantFaceSrc(a, 'normal') } : null; };
  let matchBits = null; // 新しい見た目の試合: 木の台に置く部品(相手の技・背景・技の窓)
  const stageBlock = () => {
    if (failed) return <p className="ambw-small" style={{ padding: 24, textAlign: 'center' }}>練習試合を読み込めませんでした。もう1度開いてください</p>;
    if (!battle) return <p className="ambw-small" style={{ padding: 24, textAlign: 'center' }} data-amgc-loading>練習の相手を探しています…</p>;
    if (battle.solo) {
      const tch = battle.techs[Math.min(pos, battle.techs.length - 1)] || {};
      if (homeRefreshOn()) { let t = row; try { t = assistantMasmonAll(assistantMasmonPlanOf(aid)).find(x => x.slot === row.slot && x.monster === row.monster) || row; } catch (_) {} return <RfLifeSpar t={t} tech={tch} k={pos}/>; }
      return (
        <div className="ambw-ring" data-amgc-solo>
          <div className="ambw-stage"><div key={`a-${pos}`} className="ambw-f ambw-lungeA"><img className="ambw-flip" src={ALL_PLAYER_MONSTERS[row.monster].imgUrl} style={monsterArtStyle(ALL_PLAYER_MONSTERS[row.monster].imgUrl)} alt=""/><em>{row.nick}</em></div><div className="ambw-gap" style={{ width: 44 }}/>
            <div className="ambw-f" data-amgc-shadow><img src={ALL_PLAYER_MONSTERS[row.monster].imgUrl} alt="" style={monsterArtStyle(ALL_PLAYER_MONSTERS[row.monster].imgUrl, { filter: 'brightness(.15) drop-shadow(0 0 6px #a78bfa)' })}/><em>かげ</em></div></div>
          {tch.name && <div key={`s-${pos}`} className={`ambw-cut ${tch.kind || 'pow'}`}><small>ひとりで型の稽古</small><b>{tch.name}</b></div>}
        </div>);
    }
    if (typeof MsaStage !== 'function') return null;
    const log = battle.r.log, frames = battle.frames, f = frames[Math.min(pos, frames.length - 1)] || frames[0], e = log[pos] || {};
    const teams = { A: battle.teamA, B: battle.teamB };
    const nm = (side, i) => { const t = teams[side]; const ms = (t && t.members) || []; const m = ms[Number.isFinite(i) ? i : f.act[side]] || ms[0]; return (m && m.name) || ''; };
    let call = null;
    if (typeof msaCallOf === 'function') for (let q = pos; q >= Math.max(1, pos - 2) && !call; q--) { const c = msaCallOf(log, frames, q, battle.maxHp, nm); if (c) call = { ...c, at: q }; }
    const foeFace = faceOf(battle.teamB.assistantId), meFace = faceOf(aid);
    const foeLine = battle.foe.kind === 'friend' ? battle.foe.label : `${foeFace ? foeFace.a.name : ''}の${battle.foe.label}`;
    const venue = typeof msaVenueBg === 'function' ? msaVenueBg('cup', bg) : null;
    // 相手の技の枠(r1119-070 ③ 社長の選択「出す」): モンサクの試合と同じ形。自分の枠と操作は無い(見るだけの画面)
    const st0 = log[0] || {}, mvB = (st0.bMoves || [])[f.act.B], mbB = battle.teamB.members ? battle.teamB.members[f.act.B] : null;
    const itemsB = typeof ambwTechItems === 'function' && Array.isArray(mvB) ? ambwTechItems(battle.catalog, mbB, mvB) : null;
    const hitAtB = (t, d) => { const v = battle.catalog && typeof ambwHitPct === 'function' ? ambwHitPct(battle.catalog, teams, 'B', { ...f, d }, t.id) : null; return v != null ? v : t.hit; };
    const foeOn = Boolean(itemsB && itemsB.length && !done);
    const tools = (
      <>
        <button type="button" className="msa-pause" data-amgc-pause aria-label={paused ? 'つづける' : '一時停止'} onClick={() => setPaused(v => !v)}>{paused ? '▶' : '⏸'}</button>
        {AMBW_SPEEDS.filter(x => x.id === 'hl' || x.id === 'x2').map(x => <button key={x.id} type="button" className={speed === x.id ? 'on' : ''} data-amgc-speed={x.id} onClick={() => { setSpeed(x.id); setPaused(false); }}>{x.label}</button>)}
        {typeof MsaBgToggle === 'function' ? <MsaBgToggle bg={bg} onChange={setBg}/> : null}
        <button type="button" data-amgc-skip onClick={() => { setPos(Math.max(0, len - 1)); setDone(true); }}>⏭ 結果へ</button>
      </>
    );
    // 新しい見た目: 試合の場(MsaStage)だけを借りて画面いっぱいに置き、名札・操作・相手の技は石と木の部品で並べる。2体は離れているほど大きめに出す(間合いの位置はそのまま)
    if (homeRefreshOn()) {
      matchBits = { foe: foeOn ? <MsaDistRow side="B" row={{ list: itemsB, rep: msaRepIds(itemsB, null), dist: f.d, guts: f.g.B, lastMove: typeof msaLastTechOf === 'function' ? msaLastTechOf(log, pos, 'B') : null, hitAt: hitAtB, danger: 0, onOpen: (d) => setFoeSheet(d) }} title="相手の技" note="押すと、その間合いの技が見られます"/> : null,
        sheet: foeSheet != null && itemsB && typeof MsaTechSheet === 'function' ? <MsaTechSheet title={`${nm('B')}(練習相手)の${AMBW_DIST[foeSheet]}の技`} list={itemsB} d={foeSheet} dist={f.d} rep={msaRepIds(itemsB, null)} hitAt={hitAtB} onClose={() => setFoeSheet(null)}/> : null };
      return <div className="msa msa-mv rfl-match" data-amgc-match="" data-msa-pos={pos} style={{ '--rfs': [1.1, 1.7, 1.9, 2][f.d] || 1, '--rfc': ['50cqw', '50cqw', '22.4cqw', '14cqw'][f.d] /* 立つ場所の、端からの距離。大きい子が端から切れる分だけ内側へ寄せる */ }}>
        <style>{MSA_CSS}{typeof MSA_SHOW_CSS === 'string' ? MSA_SHOW_CSS : ''}</style>
        <MsaStage log={log} frames={frames} pos={pos} teams={teams} venueImg={venue} ended={done} win={battle.r.winner} introTitle="練習試合" speedF={sf} fill wide lite={speed === 'hl'}/>
        <p className="vs"><span data-amgc-side="me">{who ? who.name : ''}の{row.nick}</span><i>対</i><span data-amgc-side="foe">{foeLine}</span></p>
        <div className="say" data-msa-say>{call ? <div key={`call-${call.at}`} className={`msa-call ${call.k}`} data-msa-call={call.k}>{call.t}</div> : msaSay(e, nm)}</div>
      </div>;
    }
    return (
      <MsaMatchView className="amgc-wrap" mode="watch" fitMin={typeof window !== 'undefined' && window.innerWidth < 360 ? 220 : 300} attrs={{ 'data-amgc-match': '', 'data-msa-pos': pos }}
        head={<div className="amgc-side foe" data-amgc-side="foe">{foeFace ? <img src={foeFace.src} alt=""/> : null}<span><small>練習相手</small><b>{foeLine}</b></span></div>}
        foe={foeOn ? { list: itemsB, rep: msaRepIds(itemsB, null), dist: f.d, guts: f.g.B, lastMove: typeof msaLastTechOf === 'function' ? msaLastTechOf(log, pos, 'B') : null, hitAt: hitAtB, danger: typeof msaFoeDangerOf === 'function' ? msaFoeDangerOf(itemsB, f.d, hitAtB) : 0, onOpen: (d) => setFoeSheet(d) } : null}
        stage={<MsaStage log={log} frames={frames} pos={pos} teams={teams} venueImg={venue} ended={done} win={battle.r.winner} introTitle="練習試合" speedF={sf} fill wide lite={speed === 'hl'}/>}
        say={call ? <div key={`call-${call.at}`} className={`msa-call ${call.k}`} data-msa-call={call.k}>🎙 {call.t}</div> : msaSay(e, nm)}
        why={<div className="amgc-side me msa-why" data-amgc-side="me">{meFace ? <img src={meFace.src} alt=""/> : null}<span><small>修行中</small><b>{who ? who.name : ''}の{row.nick}</b></span></div>}
        tools={tools}
        overlay={foeSheet != null && itemsB && typeof MsaTechSheet === 'function' ? <MsaTechSheet title={`${nm('B')}(練習相手)の${AMBW_DIST[foeSheet]}の技`} list={itemsB} d={foeSheet} dist={f.d} rep={msaRepIds(itemsB, null)} hitAt={hitAtB} onClose={() => setFoeSheet(null)}/> : null}/>);
  };
  const resultCard = !done && battle && !failed ? (
        <div className="ambw-card" data-amgc-result-wait style={{ textAlign: 'center' }}><b style={{ color: '#fde68a', fontSize: 12.5 }}>{rfMark('🥋 ')}試合が終わると、今日の修行の結果が出ます</b></div>
      ) : (
      <div className="ambw-card" data-amgc-result>
        <b className="amgc-head"><span>{rfMark('🥋 ')}{last ? (last.today ? '今日の修行の結果' : '前回の修行の結果') : 'まだ修行していません'}</span>{last ? <span className="who" style={{ display: 'block' }}><span>{row.nick}</span> <span>― {AMGC_KIND_SENTENCE[last.log.k] || (AMGT_KINDS[last.log.k] || {}).name || ''}</span></span> : null}</b>
        {last && last.log.l && <p data-amgc-learned style={{ margin: '4px 0 0', fontWeight: 800 }}><span style={{ background: '#fbbf24', color: '#111', borderRadius: 6, padding: '0 4px', fontSize: 10 }}>NEW</span> 新しい技「{amgcTechName(row.monster, last.log.l)}」を覚えた</p>}
        {gains.map(([k, n]) => { const to = me ? me.m[k] || 0 : 0; const from = Math.max(0, to - n); return <p key={k} data-amgc-gain={k} style={{ margin: '3px 0 0', fontSize: 12, fontWeight: 800 }}><span style={{ whiteSpace: 'nowrap' }}>技の熟練度</span> <span style={{ whiteSpace: 'nowrap' }}>{amgcTechName(row.monster, k)}</span> <span style={{ whiteSpace: 'nowrap' }}>{from}→{to}(+{n})</span> <span style={{ color: '#fde68a', whiteSpace: 'nowrap' }}>熟練の段: {amgtRankOf(from) === amgtRankOf(to) ? amgtRankOf(to) : `${amgtRankOf(from)}→${amgtRankOf(to)}`}</span></p>; })}
        {gift && gift.ok && <p data-amgc-gift style={{ margin: '6px 0 0', color: '#fdba74', fontWeight: 900 }}>{who ? who.name : ''}「見に来てくれてうれしいです！」 {rfMark('🥋 ')}{gift.nick} {gift.tech} 技の熟練度 +{gift.to - gift.from} ・ 💗 +{gift.bond}</p>}
        {done && gift && !gift.ok && info && info.why && <p className="ambw-small" style={{ marginTop: 6 }} data-amgc-nogift>{info.why}</p>}
      </div>
      );
  // 新しい見た目(総点検14位・2026-12-23)
  const rfView = () => {
    const solo = !!(battle && battle.solo), foe = battle ? (solo ? 'solo' : battle.foe.kind) : '';
    const btn = (key, label, on, act, attrs = {}) => <button key={key} type="button" className={on ? 'on' : ''} onClick={act} {...attrs}>{label}</button>;
    const stage = stageBlock(), m = matchBits;
    const ctl = !battle || failed ? null : <>
      {m && !done ? <div className="msa msa-mv foes">{m.foe}</div> : null}
      <div className={`ctl${solo ? '' : ' five'}`}>
        {btn('p', paused ? '▶' : '❚❚', false, () => setPaused(v => !v), { 'data-amgc-pause': '', 'aria-label': paused ? 'つづける' : '一時停止' })}
        {btn('x2', '×2', speed === 'x2', () => { setSpeed(speed === 'x2' ? 'hl' : 'x2'); setPaused(false); }, { 'data-amgc-speed': 'x2', 'aria-pressed': speed === 'x2' })}
        {m && typeof msaBgWrite === 'function' ? btn('bg', '背景', false, () => { const nx = bg === 'stadium' ? 'arena' : 'stadium'; msaBgWrite(nx); setBg(nx); }, { 'data-msa-bg': bg, 'aria-label': '背景を替える' }) : null}
        {btn('again', solo ? 'もう1度見る' : 'もう1度', false, () => { setPos(0); setDone(false); setPaused(false); }, { 'data-amgc-again': '' })}
        {btn('s', '結果へ', !done, () => { setPos(Math.max(0, len - 1)); setDone(true); }, { 'data-amgc-skip': '' })}
      </div>
    </>;
    return <RfLifeTrain title={`${who ? who.name : ''}の修行`} right={solo ? 'ひとりで稽古' : '練習試合'} foe={foe} aim={row ? `${row.nick}の${aim}` : aim} onClose={onClose} match={!!battle && !solo}
      stage={<>{stage}{m ? m.sheet : null}</>} ctl={ctl} result={m && !done ? null : resultCard} note={done ? '' : solo ? 'いまはひとりで稽古中なので、修行の伸びが半分になります。ここで見るか、マスモンをもう1体迎えると相手ができます(フレンドが相手になるのは、編成を見つけてから7日間です)' : foe === 'friend' ? 'フレンドが練習相手です(編成を見つけてから7日間は、この相手として数えます)' : ''}/>;
  };
  return (
    <div className="ambw-root amgc-root" style={{ position: 'fixed', inset: 0, zIndex: 9000, overflowY: 'auto', background: 'linear-gradient(180deg,#221a44,#141026 40%)', color: '#fff', padding: 'calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) calc(16px + env(safe-area-inset-bottom)) calc(12px + env(safe-area-inset-left))', display: 'flex', flexDirection: 'column' }}>
      <style>{AMBW_CSS}{`
.amgc-root>*{flex-shrink:0}
.amgc-root>.msa.msa-mv{flex:none;height:auto}
.amgc-root .msa-mv .msa-tools button{white-space:nowrap;font-size:11.5px}
.amgc-root .msa-mv .msa-tools button[data-amgc-speed=hl]{flex:1.5}
.amgc-root .msa-mv .msa-tools button[data-amgc-skip]{flex:1.3}
.amgc-root .msa-mv .msa-tools button.msa-bgsw{flex:1.5}
@media (max-width:359.98px){.amgc-root .msa-mv .msa-tools{gap:3px}.amgc-root .msa-mv .msa-tools button{font-size:10.5px}}
.amgc-head{display:block;color:#fde68a}.amgc-head span{display:inline-block;white-space:nowrap}.amgc-head .who{margin-top:2px;font-size:12.5px;color:#fde68a}
.amgc-side{display:flex;align-items:center;gap:8px;padding:4px 10px;border-radius:12px;background:#1e1a36;border:1px solid #3b3566}
.amgc-side.me{border-color:#f472b6}.amgc-side.foe{border-color:#38bdf8}
.amgc-side img{width:30px;height:30px;border-radius:50%;object-fit:cover;object-position:top;background:#312e5a;flex:none}
.amgc-side span{display:flex;flex-direction:column;min-width:0}.amgc-side small{font-size:10px;color:#a5b4fc}.amgc-side b{font-size:13px;white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
.amgc-aim{margin:0 0 6px;padding:6px 10px;border-radius:12px;background:#312e5a;border:1px solid #6b64a8;font-size:12px;font-weight:800;line-height:1.45}
.amgc-aim b{color:#fde68a}
`}</style>
      {homeRefreshOn() ? rfView() : <>
      <div className="ambw-row" style={{ marginBottom: 6 }}>
        <button className="ambw-btn2" data-amgc-close onClick={onClose}>← 戻る</button>
        <b style={{ flex: 1, fontSize: 15, color: '#a5f3fc' }}>👀 {who ? who.name : ''}の修行</b>
        <span className="ambw-small" data-amgc-foe={battle ? (battle.solo ? 'solo' : battle.foe.kind) : ''}>{battle ? (battle.solo ? 'ひとりで稽古' : '練習試合') : '練習試合'}</span>
      </div>
      <div className="amgc-aim" data-amgc-aim>🎯 <b>狙い</b>: {row ? `${row.nick}の${aim}` : aim}</div>
      {stageBlock()}
      {battle && battle.solo ? (
        <div className="ambw-ctl" style={{ marginTop: 6 }}>
        <button className="ambw-btn2" data-amgc-pause onClick={() => setPaused(v => !v)}>{paused ? '▶' : '⏸'}</button>
        {AMBW_SPEEDS.filter(s => s.id === 'hl' || s.id === 'x2').map(s => <button key={s.id} className={speed === s.id ? 'ambw-btn' : 'ambw-btn2'} onClick={() => { setSpeed(s.id); setPaused(false); }}>{s.label}</button>)}
        {typeof msaBgWrite === 'function' && <button className="ambw-btn2" data-msa-bg={bg} aria-label="背景を切り替える" onClick={() => { const nx = bg === 'stadium' ? 'arena' : 'stadium'; msaBgWrite(nx); setBg(nx); }}>{bg === 'stadium' ? '🏟️' : '🏛️'}</button>}
        <button className="ambw-btn2" data-amgc-skip onClick={() => { setPos(Math.max(0, len - 1)); setDone(true); }}>⏭ 結果へ</button>
        </div>
      ) : null}
      {battle && !battle.solo && battle.foe && battle.foe.kind === 'friend' && <p className="ambw-small" style={{ textAlign: 'center' }}>フレンドが練習相手です(編成を見つけてから7日間は、この相手として数えます)</p>}
      {battle && battle.solo && <p className="ambw-small" style={{ textAlign: 'center' }}>いまはひとりで稽古中なので、修行の伸びが半分になります。👀で見るか、マスモンをもう1体迎えると相手ができます(フレンドが相手になるのは、編成を見つけてから7日間です)</p>}
      {resultCard}
      </>}
    </div>
  );
}
