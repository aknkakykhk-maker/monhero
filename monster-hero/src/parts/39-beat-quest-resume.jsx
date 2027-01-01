// ── ビートクエストの物語を途中で閉じた時、続きから戻る(通しの点検 N11・2026-12-27) ──
// 覚えるのは「どこまで済んだか」だけ。戦いの中身(ターン・敵のライフ)は覚えず、戦いの区切りから始める。
//   保存は新しいキー1つ mh_beat_quest_open_resume_v1。ほかの保存には触らない。無い・壊れている・今の隊と合わない時は、今までどおり話の始めから
//     { v:1, at:'pick' } … 第1話の前半を見終えた(相棒を選ぶ所から)
//     { v:1, at:'run', no:話, tier, seed, step:勝った戦い(0から), seen:次の戦いの前の場面を見たか, exp:ここまでの経験値, foes:[敵の種族], team:[{ k:隊員の鍵, hp:残りの割合, x, xq, jk:{ 武器の種類:ここまでの熟練値 }, jc:{ 武器の種類:{ 次の戦いへ残る物 } } }] }
//       勝った戦いの戦利品をまだ選んでいない時は、drop:[候補] と armorOffers:[防具とアクセの段] も持つ。開き直すと、選ぶ所から始まる
//     { v:1, at:'done', no:話, seed, step:戦利品を決め終えた戦い } … その回は終わった(続きは無い)。前の版は、知らない形として「続き無し」と読む
//       話の終わりの戦利品をまだ選んでいない間は、tier・exp・dealt・drop・armorOffers も持つ。地図を開くと、選ぶ所から始まる(beatQuestResumeLootGo)
//   書くのは、初めて進めている話(firstClear)の戦いが区切りに来た時。その区切りで増えた持ち物と同じ1回の保存で書く(80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE.update)
//   経験値は話の終わりにまとめて入る物なので、ここの exp は「まだ渡していない分」。渡し終えた話の記録は残らない(残っていても、クリア済みなら読まない)
//   書けなくても遊びは止めない(次に開いた時に、話の始めからになるだけ)
const BEAT_QUEST_RESUME_KEY = 'mh_beat_quest_open_resume_v1';
// 選ぶ前の戦利品。今の版に無い品は外す(全部無ければ、選び終えた形)
const beatQuestResumeDrops = (raw) => {
  const drop = (Array.isArray(raw.drop) ? raw.drop : []).filter((id) => typeof id === 'string' && (BEAT_QUEST_GEAR_BY_ID[id] || beatQuestIsWeaponDrop(id))).slice(0, 9);
  const offers = (Array.isArray(raw.armorOffers) ? raw.armorOffers : []).filter((x) => x && typeof x === 'object' && drop.includes(x.base) && beatQuestArmorDropMeta(x.base, x.armorTier, x.rarity));
  return drop.length ? { drop, ...(offers.length ? { armorOffers: offers.map((x) => ({ ...x })) } : {}) } : {};
};
const beatQuestResumeNormalize = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1) return null;
  if (raw.at === 'pick') return { v: 1, at: 'pick' };
  const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
  if (raw.at === 'done') {
    if (!int(raw.no, 1, 999) || !int(raw.seed, 0, 0xffffffff) || !int(raw.step, -1, 9)) return null;
    const left = int(raw.tier, 1, 9) ? beatQuestResumeDrops(raw) : {};
    return { v: 1, at: 'done', no: raw.no, seed: raw.seed, step: raw.step, ...(left.drop ? { tier: raw.tier, exp: int(raw.exp, 0, 1e9) ? raw.exp : 0, dealt: int(raw.dealt, 0, 1e12) ? raw.dealt : 0, ...left } : {}) };
  }
  if (raw.at !== 'run' || !int(raw.no, 1, 999) || !int(raw.tier, 1, 9) || !int(raw.seed, 0, 0xffffffff) || !int(raw.step, 0, 1) || !int(raw.exp, 0, 1e9)) return null;
  if (!Array.isArray(raw.foes) || raw.foes.length !== 3 || raw.foes.some((x) => typeof x !== 'string' || !x)) return null;
  const team = Array.isArray(raw.team) ? raw.team.filter((m) => m && typeof m === 'object' && typeof m.k === 'string' && Number.isFinite(m.hp)) : [];
  if (!team.length || team.length !== raw.team.length) return null; // 全員のライフが0でも、勝った記録は残す(次の戦いの前に全員が回復する)
  return { v: 1, at: 'run', no: raw.no, tier: raw.tier, seed: raw.seed, step: raw.step, seen: raw.seen ? 1 : 0, exp: raw.exp, foes: raw.foes.slice(),
    team: team.map((m) => ({ k: m.k, hp: Math.max(0, Math.min(1, m.hp)), ...(Number.isFinite(m.x) && m.x >= 0 ? { x: m.x, xq: Number.isFinite(m.xq) ? m.xq : 0 } : {}), ...(typeof beatQuestJukurenHeld === 'function' ? { ...beatQuestJukurenHeld(m.jk), ...beatQuestJukurenLeft(m.jc) } : {}) })), ...beatQuestResumeDrops(raw) };
};
// 読み書きは1本の列に並べる。fn(今の記録) → 書く記録(null … 消す・undefined … そのまま)
const beatQuestMakeResume = () => {
  let cur, retired = false, chain = Promise.resolve();
  const read = async () => { if (retired) return null; if (cur === undefined) cur = beatQuestResumeNormalize(await storeGet(BEAT_QUEST_RESUME_KEY, null)); return cur; };
  return {
    idle: () => chain, retire() { retired = true; cur = undefined; },
    read: () => { chain = chain.then(read, read).catch(() => null); return chain; },
    edit: (fn) => { chain = chain.then(async () => { if (retired) return null; const old=await read(); if (retired) return null; const next = fn(old); if (next === undefined || JSON.stringify(next) === JSON.stringify(cur)) return cur; if ((await storeSet(BEAT_QUEST_RESUME_KEY, next)) !== false) cur = next; return cur; }).catch(() => null); return chain; },
    // 書くのを、持ち物と同じ1回の保存に任せる(BEAT_QUEST_STORE.update)。終わったら端末の値を読み直す
    join: (fn) => { const run = () => retired ? false : fn(); const p = chain.then(run, run).finally(() => { cur = undefined; }); chain = p.catch(() => null); return p; },
    // 端末の値を読み直す。ゲームを2つ開いた時、よその窓が終えて消した続きを、覚えたままの値から始めない(始めると、途中までの経験値がもう一度入る)
    fresh: () => { chain = chain.then(() => { cur = undefined; return read(); }).catch(() => null); return chain; },
  };
};
let BEAT_QUEST_RESUME = beatQuestMakeResume();
// 覚える戦いか・戦利品を選ぶ前か・記録と同じ回か
const beatQuestResumeDue = (b) => { const run = b && b.run; return !!(run && run.story && run.firstClear === true && !run.replayPlan); };
const beatQuestResumeWait = (run) => !!(Array.isArray(run.drop) && run.drop.length && !run.dropTaken);
const beatQuestResumeSame = (rec, run) => !!(rec && rec.at !== 'pick' && rec.no === run.story && rec.seed === run.seed);
// 記録が、もう先の話に進んでいるか。よその窓でこの話を終えて、先へ進んだ時だけ(story … 端末の今の進み具合)
const beatQuestResumePast = (rec, run, story) => !!(rec && rec.at !== 'pick' && rec.no > run.story && story && Array.isArray(story.cleared) && story.cleared.includes(run.story));
// この戦いの戦利品は、記録の上でもう決まっているか
const beatQuestResumeChosen = (rec, b, story) => beatQuestResumeDue(b) && (beatQuestResumePast(rec, b.run, story) || beatQuestResumeSame(rec, b.run) && (rec.step > b.run.step || (rec.step === b.run.step && (!rec.drop || rec.at === 'done')))); // done の drop は、次の戦い(話の終わり)の候補
// 勝った戦いから、覚える記録を作る。覚えない所では null
const beatQuestResumeMake = (b, party) => {
  const run = b && b.run; if (!run || !run.story || run.firstClear !== true || run.replayPlan || run.nextPhase || run.ended || b.over !== 'win' || run.settled !== run.step) return null;
  return beatQuestResumeNormalize({ v: 1, at: 'run', no: run.story, tier: b.tier, seed: run.seed, step: run.step, seen: 0, exp: Math.round(run.exp), foes: run.foes.map((f) => f.sp),
    team: b.members.map((m, i) => ({ k: beatQuestMemberKey(party.members[i] || m), hp: m.hpMax > 0 ? Math.max(m.hp > 0 ? 0.001 : 0, Math.round(m.hp / m.hpMax * 1000) / 1000) : 0, ...beatQuestExCarry(m), ...(run.jk && run.jk[i] ? { jk: run.jk[i] } : {}), ...(b.jk ? beatQuestJukurenLeft(beatQuestJukurenCarry(b, i)) : {}) })), ...(beatQuestResumeWait(run) ? { drop: run.drop, armorOffers: run.armorOffers } : {}) });
};
// 戦いの新しい状態から、次に書く記録(undefined … そのまま・null … 消す)。rec は端末の今の記録。先へ進んだ記録は、前へ戻さない
const beatQuestResumeNext = (b, party, rec, story) => {
  if (!beatQuestResumeDue(b)) return undefined;
  const run = b.run, same = beatQuestResumeSame(rec, run);
  if (beatQuestResumePast(rec, run, story)) return undefined;
  if (run.ended) {
    const wait = beatQuestResumeWait(run), step = run.step - (wait ? 1 : 0); if (same && rec.step >= step && rec.at === 'done') return undefined;
    return beatQuestResumeNormalize({ v: 1, at: 'done', no: run.story, seed: run.seed, step, ...(wait ? { tier: b.tier, exp: Math.round(run.exp) || 0, dealt: Math.round(run.bossDealt) || 0, drop: run.drop, armorOffers: run.armorOffers } : {}) });
  }
  if (same && (rec.at === 'done' || rec.step > run.step)) return undefined;
  if (b.over) return beatQuestResumeChosen(rec, b, story) ? undefined : beatQuestResumeMake(b, party) || undefined;
  // 次の戦いが始まった: 間の場面は見終えた / 1戦目が始まった: 前の続きは要らない
  if (run.step === 0) return rec && !same && rec.at !== 'done' ? null : undefined;
  return same && rec.step === run.step - 1 && !rec.seen ? { ...rec, seen: 1 } : undefined;
};
// 覚えた記録から「その戦いに勝った所」を組み直す。隊・敵の並びが前と合わなければ null(話の始めから)
const beatQuestResumeBattle = (s, rec) => {
  const boss = beatQuestStoryBossOf(rec.no), at = beatQuestStoryAt(rec.no), party = beatQuestFieldParty(s.party, s.starter); if (!boss || !at) return null;
  const by = new Map(rec.team.map((m) => [m.k, m])), team = party.members.map((m) => by.get(beatQuestMemberKey(m)));
  if (team.length !== rec.team.length || team.some((m) => !m)) return null;
  const foes = beatQuestRunPlan({ party, boss, seed: rec.seed }); if (foes.length !== rec.foes.length || foes.some((f, i) => f.sp !== rec.foes[i])) return null;
  const b = beatQuestTurnStart({ party, boss: foes[rec.step], tier: rec.tier, equip: beatQuestEquipOf(s, true), progression: true, ch: at.ch.chapter, carry: team.map((m) => ({ hp: 1, ...(Number.isFinite(m.x) ? { x: m.x, xq: m.xq } : {}) })) });
  b.members = b.members.map((m, i) => ({ ...m, hp: Math.round(m.hpMax * team[i].hp) }));
  if (b.jk) beatQuestJukurenBack(b, team.map((m) => m.jc)); // 武器の熟練の、次の戦いへ残る物
  const battle = { ...b, foe: { ...b.foe, hp: 0 }, over: 'win', queue: [], run: { step: rec.step, foes, exp: rec.exp, bossDealt: 0, ended: false, gained: 0, seed: rec.seed, story: rec.no, ch: at.ch.chapter, firstClear: true, settled: rec.step, ...(team.some((m) => m.jk) ? { jk: team.map((m) => m.jk || {}) } : {}) /* まだ渡していない熟練値 */, farmStep: rec.step /* かけら・素材は受け取り済み */, drop: rec.drop || [], ...(rec.armorOffers ? { armorOffers: rec.armorOffers } : {}), dropTaken: '' } };
  return typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON ? beatQuestItemRestore(s, battle) : battle;
};
// 続きから始める。間の場面をまだ見ていなければ、場面から。始められなければ false
const beatQuestResumeGo = async (rec) => {
  const store=BEAT_QUEST_STORE; if (JSON.stringify(await BEAT_QUEST_RESUME.fresh()) !== JSON.stringify(rec) || store!==BEAT_QUEST_STORE) return false; // 聞いている間に、よその窓で終わった・進んだ
  if (rec.seen) { beatQuestSceneSeen.add(`${rec.no}-${rec.step ? 'boss' : 'mid'}`); }
  const ok = await BEAT_QUEST_STORE.update((s) => { const battle = !s.battle && s.starter && !beatQuestStarterJoinFor(s.starter, rec.no).length ? beatQuestResumeBattle(s, rec) : null; return battle ? { battle, last: null } : null; });
  if (ok && store===BEAT_QUEST_STORE && !rec.drop) beatQuestRunGo(); // 選ぶ戦利品が残っていれば、選ぶ所から
  return ok;
};
// 話の終わりの戦利品を選ばずに閉じていたら、地図を開いた時に、選ぶ所を出す。経験値・話の進みはもう保存してあるので、足さない(経験値の場面も出さない)。
//   終わりのお話は、結果の画面を閉じた時に流れる物なので、まだ流れていない。ふつうの時と同じに、選んで閉じた後に流れる
const beatQuestResumeLootGo = async (p) => {
  const store=BEAT_QUEST_STORE, s0 = store.get(); if (!p || s0.battle || !s0.starter) return false;
  const rec = await BEAT_QUEST_RESUME.fresh(); if (store!==BEAT_QUEST_STORE || !rec || rec.at !== 'done' || !rec.drop || !p.cleared.includes(rec.no)) return false;
  const boss = beatQuestStoryBossOf(rec.no), at = beatQuestStoryAt(rec.no); if (!boss || !at) return false;
  return BEAT_QUEST_STORE.update((s) => {
    if (s.battle || !s.starter) return null;
    const party = beatQuestFieldParty(s.party, s.starter), foes = beatQuestRunPlan({ party, boss, seed: rec.seed }), step = foes.length - 1; if (rec.step !== step - 1) return null;
    const b = beatQuestTurnStart({ party, boss: foes[step], tier: rec.tier, equip: beatQuestEquipOf(s, true), progression: true, ch: at.ch.chapter });
    BEAT_QUEST_LVUP_SEEN.id = `run|${rec.seed}|${step}`;
    const patch = { last: { won: true, dealt: rec.dealt, newBest: false, exp: rec.exp, story: rec.no },
      battle: { ...b, foe: { ...b.foe, hp: 0 }, over: 'win', queue: [], run: { step, foes, exp: rec.exp, bossDealt: rec.dealt, ended: true, gained: 0, seed: rec.seed, story: rec.no, ch: at.ch.chapter, firstClear: true, settled: step, farmStep: step, drop: rec.drop, ...(rec.armorOffers ? { armorOffers: rec.armorOffers } : {}), dropTaken: '', back: true } } };
    if (typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON) patch.battle = beatQuestItemRestore(s, patch.battle);
    return patch;
  });
};
// この話に、使える続きがあるか
const beatQuestResumeFor = async (no, p, starter) => {
  const rec = await BEAT_QUEST_RESUME.fresh(); if (!rec || p.cleared.includes(no)) return null;
  if (rec.at === 'pick') return no === 1 && !starter ? rec : null;
  return rec.at === 'run' && rec.no === no && starter && p.started.includes(no) && beatQuestResumeBattle(BEAT_QUEST_STORE.get(), rec) ? rec : null;
};
// 「続きから / 最初から」を聞く窓。返す値 true … 続きから・false … 最初から
const BEAT_QUEST_RESUME_ASK = (() => { let v = null; const on = new Set(); return { get: () => v, set: (x) => { v = x; on.forEach((f) => f(x)); }, subscribe: (f) => { on.add(f); return () => on.delete(f); } }; })();
const beatQuestResumeAsk = (rec, no) => new Promise((done) => BEAT_QUEST_RESUME_ASK.set({ rec, no, done: (yes) => { BEAT_QUEST_RESUME_ASK.set(null); done(yes); } }));
const BeatQuestResumeHost = () => {
  const [ask, setAsk] = React.useState(() => BEAT_QUEST_RESUME_ASK.get());
  React.useEffect(() => BEAT_QUEST_RESUME_ASK.subscribe(setAsk), []);
  return ask ? <BeatQuestResumeSheet ask={ask} /> : null;
};
const BeatQuestResumeSheet = ({ ask }) => {
  const calm = useBeatQuestCalm('resume'), ep = beatQuestStoryEpisode(ask.no), pick = ask.rec.at === 'pick';
  return (
    <div data-beat-quest-resume={ask.rec.at} data-calm={calm ? undefined : 'wait'} className="mhbql" role="dialog" aria-modal="true" aria-label="続きから始める"><ViewCss>{BEAT_QUEST_LOOK_CSS}</ViewCss><BeatQuestCalmGuard calm={calm} />
      <div className="box" style={{ display: 'flex', width: 'min(372px,100%)' }}>
        <div className="hd"><img src="images/story-guests/takt_face.webp" alt="" draggable={false} /><p><i>タクト</i>前の続きから、始められますよ</p></div>
        <h2>第{ep ? ep.no : ask.no}話{ep ? ` ${ep.title}` : ''}</h2>
        <p className="note" style={{ fontSize: 13 }}>{pick ? '力を借りるモンスターを選ぶ所から' : ask.rec.drop ? `${ask.rec.step + 1}戦目の戦利品を選ぶ所から` : `${ask.rec.step + 2}戦目から`}</p>
        <div className="row">
          <button type="button" data-beat-quest-resume-no className="mhbql-skip" onClick={() => ask.done(false)}>最初から</button>
          <PlateButton data-beat-quest-resume-yes onClick={() => ask.done(true)}>続きから</PlateButton>
        </div>
      </div>
    </div>
  );
};
