// ── ビートクエストの物語を途中で閉じた時、続きから戻る(通しの点検 N11・2026-12-27) ──
// 覚えるのは「どこまで済んだか」だけ。戦いの中身(ターン・敵のライフ)は覚えず、戦いの区切りから始める。
//   保存は新しいキー1つ mh_beat_quest_resume_v1。ほかの保存には触らない。無い・壊れている・今の隊と合わない時は、今までどおり話の始めから
//     { v:1, at:'pick' } … 第1話の前半を見終えた(相棒を選ぶ所から)
//     { v:1, at:'run', no:話, tier, seed, step:勝った戦い(0から), seen:次の戦いの前の場面を見たか, exp:ここまでの経験値, foes:[敵の種族], team:[{ k:隊員の鍵, hp:残りの割合, x, xq }] }
//   書くのは、初めて進めている話(firstClear)の途中の戦いに勝ち、戦利品も片づいた時。話を終えた時・負けた時・始めからやり直した時に消す(null)
//   経験値は話の終わりにまとめて入る物なので、ここの exp は「まだ渡していない分」。渡し終えた話の記録は残らない(残っていても、クリア済みなら読まない)
//   書けなくても遊びは止めない(次に開いた時に、話の始めからになるだけ)
const BEAT_QUEST_RESUME_KEY = 'mh_beat_quest_resume_v1';
const beatQuestResumeNormalize = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.v !== 1) return null;
  if (raw.at === 'pick') return { v: 1, at: 'pick' };
  const int = (v, a, b) => Number.isSafeInteger(v) && v >= a && v <= b;
  if (raw.at !== 'run' || !int(raw.no, 1, 999) || !int(raw.tier, 1, 9) || !int(raw.seed, 0, 0xffffffff) || !int(raw.step, 0, 1) || !int(raw.exp, 0, 1e9)) return null;
  if (!Array.isArray(raw.foes) || raw.foes.length !== 3 || raw.foes.some((x) => typeof x !== 'string' || !x)) return null;
  const team = Array.isArray(raw.team) ? raw.team.filter((m) => m && typeof m === 'object' && typeof m.k === 'string' && Number.isFinite(m.hp)) : [];
  if (!team.length || team.length !== raw.team.length || !team.some((m) => m.hp > 0)) return null;
  return { v: 1, at: 'run', no: raw.no, tier: raw.tier, seed: raw.seed, step: raw.step, seen: raw.seen ? 1 : 0, exp: raw.exp, foes: raw.foes.slice(),
    team: team.map((m) => ({ k: m.k, hp: Math.max(0, Math.min(1, m.hp)), ...(Number.isFinite(m.x) && m.x >= 0 ? { x: m.x, xq: Number.isFinite(m.xq) ? m.xq : 0 } : {}) })) };
};
// 読み書きは1本の列に並べる。fn(今の記録) → 書く記録(null … 消す・undefined … そのまま)
const BEAT_QUEST_RESUME = (() => {
  let cur, chain = Promise.resolve();
  const read = async () => { if (cur === undefined) cur = beatQuestResumeNormalize(await storeGet(BEAT_QUEST_RESUME_KEY, null)); return cur; };
  return {
    read: () => { chain = chain.then(read, read).catch(() => null); return chain; },
    edit: (fn) => { chain = chain.then(async () => { const next = fn(await read()); if (next === undefined || JSON.stringify(next) === JSON.stringify(cur)) return cur; if ((await storeSet(BEAT_QUEST_RESUME_KEY, next)) !== false) cur = next; return cur; }).catch(() => null); return chain; },
    // 端末の値を読み直す。ゲームを2つ開いた時、よその窓が終えて消した続きを、覚えたままの値から始めない(始めると、途中までの経験値がもう一度入る)
    fresh: () => { chain = chain.then(() => { cur = undefined; return read(); }).catch(() => null); return chain; },
  };
})();
// 勝った戦いから、覚える記録を作る。覚えない所では null
const beatQuestResumeMake = (b, party) => {
  const run = b && b.run; if (!run || !run.story || run.firstClear !== true || run.replayPlan || run.nextPhase || run.ended || b.over !== 'win' || run.settled !== run.step) return null;
  if (Array.isArray(run.drop) && run.drop.length && !run.dropTaken) return null; // 戦利品を選ぶ前。ここで閉じたら、この戦いからやり直せるように覚えない
  return beatQuestResumeNormalize({ v: 1, at: 'run', no: run.story, tier: b.tier, seed: run.seed, step: run.step, seen: 0, exp: Math.round(run.exp), foes: run.foes.map((f) => f.sp),
    team: b.members.map((m, i) => ({ k: beatQuestMemberKey(party.members[i] || m), hp: m.hpMax > 0 ? Math.max(m.hp > 0 ? 0.001 : 0, Math.round(m.hp / m.hpMax * 1000) / 1000) : 0, ...beatQuestExCarry(m) })) });
};
// 戦いの状態が変わるたびに見る(80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE から)。戦いの作りには手を入れない
let beatQuestResumeMark = '';
const beatQuestResumeWatch = (s) => {
  const b = s && s.battle, run = b && b.run; if (!run || !run.story || run.firstClear !== true || run.replayPlan) return;
  const mark = [run.story, run.seed, run.step, b.over || '', !!run.ended, (run.drop || []).length, !!run.dropTaken].join('|'); if (mark === beatQuestResumeMark) return;
  beatQuestResumeMark = mark;
  if (run.ended) { void BEAT_QUEST_RESUME.edit(() => null); return; }
  if (b.over) { const rec = beatQuestResumeMake(b, beatQuestFieldParty(s.party, s.starter)); if (rec) void BEAT_QUEST_RESUME.edit(() => rec); return; }
  // 次の戦いが始まった: 間の場面は見終えた / 1戦目が始まった: 前の続きは要らない
  void BEAT_QUEST_RESUME.edit((c) => (run.step === 0 ? null : c && c.at === 'run' && c.no === run.story && c.seed === run.seed && c.step === run.step - 1 ? { ...c, seen: 1 } : undefined));
};
// 覚えた記録から「その戦いに勝った所」を組み直す。隊・敵の並びが前と合わなければ null(話の始めから)
const beatQuestResumeBattle = (s, rec) => {
  const boss = beatQuestStoryBossOf(rec.no), at = beatQuestStoryAt(rec.no), party = beatQuestFieldParty(s.party, s.starter); if (!boss || !at) return null;
  const by = new Map(rec.team.map((m) => [m.k, m])), team = party.members.map((m) => by.get(beatQuestMemberKey(m)));
  if (team.length !== rec.team.length || team.some((m) => !m)) return null;
  const foes = beatQuestRunPlan({ party, boss, seed: rec.seed }); if (foes.length !== rec.foes.length || foes.some((f, i) => f.sp !== rec.foes[i])) return null;
  const b = beatQuestTurnStart({ party, boss: foes[rec.step], tier: rec.tier, equip: beatQuestEquipOf(s, true), progression: true, ch: at.ch.chapter, carry: team.map((m) => ({ hp: 1, ...(Number.isFinite(m.x) ? { x: m.x, xq: m.xq } : {}) })) });
  b.members = b.members.map((m, i) => ({ ...m, hp: Math.round(m.hpMax * team[i].hp) }));
  return { ...b, foe: { ...b.foe, hp: 0 }, over: 'win', queue: [], run: { step: rec.step, foes, exp: rec.exp, bossDealt: 0, ended: false, gained: 0, seed: rec.seed, story: rec.no, ch: at.ch.chapter, firstClear: true, settled: rec.step, farmStep: rec.step /* かけら・素材は受け取り済み */, drop: [], dropTaken: '' } };
};
// 続きから始める。間の場面をまだ見ていなければ、場面から。始められなければ false
const beatQuestResumeGo = async (rec) => {
  if (JSON.stringify(await BEAT_QUEST_RESUME.fresh()) !== JSON.stringify(rec)) return false; // 聞いている間に、よその窓で終わった・進んだ
  if (rec.seen) { beatQuestSceneSeen.add(`${rec.no}-${rec.step ? 'boss' : 'mid'}`); }
  const ok = await BEAT_QUEST_STORE.update((s) => { const battle = !s.battle && s.starter && !beatQuestStarterJoinFor(s.starter, rec.no).length ? beatQuestResumeBattle(s, rec) : null; return battle ? { battle, last: null } : null; });
  if (ok) beatQuestRunGo();
  return ok;
};
// この話に、使える続きがあるか
const beatQuestResumeFor = async (no, p, starter) => {
  const rec = await BEAT_QUEST_RESUME.fresh(); if (!rec || p.cleared.includes(no)) return null;
  if (rec.at === 'pick') return no === 1 && !starter ? rec : null;
  return rec.no === no && starter && p.started.includes(no) && beatQuestResumeBattle(BEAT_QUEST_STORE.get(), rec) ? rec : null;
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
        <p className="note" style={{ fontSize: 13 }}>{pick ? '力を借りるモンスターを選ぶ所から' : `${ask.rec.step + 2}戦目から`}</p>
        <div className="row">
          <button type="button" data-beat-quest-resume-no className="mhbql-skip" onClick={() => ask.done(false)}>最初から</button>
          <PlateButton data-beat-quest-resume-yes onClick={() => ask.done(true)}>続きから</PlateButton>
        </div>
      </div>
    </div>
  );
};
