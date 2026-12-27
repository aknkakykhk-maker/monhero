// ==================== ビートクエストの総合力の見せ方(社長 r1223-922・923) ====================
// 1体の「総合力」と「チーム総合力」(3体の合計)。計算は 39-beat-quest-force.jsx。表示の時にするだけで、保存する物は無い
//   装備の画面の能力の帯(BeatQuestForceCells)/ 見比べ表の行(beatQuestForceDiffRows)/ 変わった時の知らせ(BeatQuestForceBand)/ 戦いの後(BeatQuestForceRise)
const BEAT_QUEST_FORCE_SHOW = { ms: 620, hold: 900, rise: 1500, key: '', se: Object.freeze(['audio/se-su-levelup-s.mp3', { db: -5 }]) }; // key … 装備の画面で見ているモンスター(2体が同時に変わった時は、その1体を主役にする)
// 数字だけにする時: 「演出」が短く・なし / 端末の「動きを減らす」
const beatQuestForceStill = () => { try { return beatQuestFxLen() !== 'full' || window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const beatQuestForceSe = () => { try { if (!beatQuestForceStill()) Audio_.fgPlaySeFile(...BEAT_QUEST_FORCE_SHOW.se); } catch (e) { /* 音が出なくても進める */ } };
// 戦いに出る隊の、1体ずつの総合力 [{ key, m, v }]。equip を渡すと、その装備だった時の数字(見比べ用)
const beatQuestForceRows = (st, equip = null, members = null) => {
  try {
    const field = beatQuestFieldParty(members ? { ...st.party, members } : st.party, st.starter), team = beatQuestForceTeam(field, equip || beatQuestEquipOf(st, true));
    return field.members.map((m, i) => ({ key: beatQuestMemberKey(m), m, v: beatQuestForceOf(team[i]) }));
  } catch (e) { return []; }
};
const beatQuestForceTotal = (rows) => rows.reduce((x, r) => x + r.v, 0);
const beatQuestForceGap = (d) => (d ? `${d > 0 ? '+' : '−'}${Math.abs(d).toLocaleString()}` : '');
// 見比べ表の行 [名前, 今, 候補]。候補が付けられない時は候補を null にする
const beatQuestForceDiffRows = (st, key, equip) => {
  const now = beatQuestForceRows(st), next = equip ? beatQuestForceRows(st, equip) : [], one = (rows) => { const r = rows.find((x) => x.key === key); return r ? r.v : null; };
  return one(now) === null ? [] : [['総合力', one(now), next.length ? one(next) : null], ['チーム総合力', beatQuestForceTotal(now), next.length ? beatQuestForceTotal(next) : null]];
};
const BeatQuestForceDiff = ({ rows }) => rows.map(([label, now, next]) => {
  const d = next === null ? 0 : next - now;
  return <tr key={label} className="force" data-beat-quest-force-diff={d}><th scope="row">{label}</th><td>{now.toLocaleString()}</td><td>{next === null ? '—' : next.toLocaleString()}</td><td className={d > 0 ? 'gain' : d < 0 ? 'loss' : 'same'}>{beatQuestForceGap(d) || '—'}</td></tr>;
});
// 今の数字から次の数字へ回す。途中で替わったら、その時の数字から続ける。画面を押すと、すぐ最後の数字にする
const useBeatQuestForceRoll = (to, id, start = to, wait = 0) => {
  const cur = React.useRef({ id, v: start }), [v, setV] = React.useState(start);
  React.useEffect(() => {
    const c = cur.current;
    if (c.id !== id || c.v === to || beatQuestForceStill()) { c.id = id; c.v = to; setV(to); return undefined; }
    const from = c.v, t0 = performance.now() + wait; let raf = 0;
    const end = () => { cancelAnimationFrame(raf); c.v = to; setV(to); };
    const step = (t) => { const k = Math.max(0, Math.min(1, (t - t0) / BEAT_QUEST_FORCE_SHOW.ms)); c.v = k < 1 ? from + (to - from) * (1 - (1 - k) ** 3) : to; setV(Math.round(c.v)); if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); window.addEventListener('pointerdown', end, { capture: true, once: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('pointerdown', end, { capture: true }); };
  }, [to, id]);
  return cur.current.id === id ? v : to;
};
const beatQuestForceDeps = (st) => [st.party, st.starter, st.arms, st.armWield, st.farm, st.gear, st.loadout, st.storyEquipRaw];
// 能力の帯の頭の2つ
const BeatQuestForceCells = ({ st, id }) => {
  const rows = React.useMemo(() => beatQuestForceRows(st), beatQuestForceDeps(st)), mine = rows.find((r) => r.key === id), sum = beatQuestForceTotal(rows);
  BEAT_QUEST_FORCE_SHOW.key = id;
  const a = useBeatQuestForceRoll(mine ? mine.v : 0, id), b = useBeatQuestForceRoll(sum, 'team');
  if (!mine) return null;
  return <><div className="force" data-beat-quest-force-one={mine.v}><span>総合力</span><b className="num">{a.toLocaleString()}</b></div><div className="force team" data-beat-quest-force-team={sum}><span>チーム総合力</span><b className="num">{b.toLocaleString()}</b></div></>;
};
const BEAT_QUEST_FORCE_CSS = `
.mhqg .mhqg-stats .force{grid-column:span 2;padding-bottom:3px;border-bottom:1px solid #8a6c42}.mhqg .mhqg-stats .force b{font-size:24px;line-height:26px}.mhqg .mhqg-stats .force.team{border-inline-end:0}.mhqg .mhqg-stats .force.team b{font-size:20px}
.mhqg .mhqg-stats.six{grid-template-columns:1.2fr 1.4fr repeat(4,minmax(0,1fr));align-items:end}.mhqg .mhqg-stats.six .force{grid-column:auto;padding-bottom:0;border-bottom:0;border-inline-end:1px solid #8a6c42}
.mhqg-compare-table:has(.force) col:first-child{width:29%}.mhqg-compare-table .force th{font-size:11px;white-space:nowrap;padding-inline:4px 0}.mhqg-compare-table .force:first-child :is(th,td){font-weight:900}
.bqforce{position:fixed;left:50%;top:20%;z-index:60;width:min(300px,calc(100% - 32px));box-sizing:border-box;padding:8px 12px 9px;transform:translateX(-50%);pointer-events:none;overflow:hidden;text-align:center;color:#fff3d6;background:#1d2a22;border:2px solid #e2c06a;border-radius:12px;box-shadow:0 4px 0 #0c120e}
.bqforce p{margin:0;font-size:13px;font-weight:700;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqforce .one{display:flex;align-items:baseline;justify-content:center;gap:6px;font-weight:900;font-size:16px;line-height:1.2;white-space:nowrap;font-variant-numeric:tabular-nums}
.bqforce .one small{font-size:11px;font-weight:700}.bqforce .one b{font-size:32px;line-height:1.15;color:#ffe08a}.bqforce .one em,.bqforce .team em{font-style:normal;color:#ffe08a}
.bqforce .team{margin-top:3px;padding-top:4px;border-top:1px solid #5d6b56;font-variant-numeric:tabular-nums}
.bqforce.down{border-color:#8f9aa8}.bqforce.down .one b,.bqforce.down .one em,.bqforce .team em.down{color:#b9c6d6}
.bqforce.live{animation:bqforceIn .14s ease-out both}.bqforce.live.up .one b{animation:bqforceUp .5s ease-out .5s both}
.bqforce.live.up::after{content:'';position:absolute;top:0;bottom:0;left:0;width:34%;background:linear-gradient(100deg,transparent,#fff6cf66,transparent);transform:translateX(-110%);animation:bqforceRay .55s ease-out .5s both}
/* 出す所: 横は右の窓の頭(左の帯の数字を隠さない)/ 育てる・作るは、武器の名前・「成功」・ボタンを隠さない所 */
@media (orientation:portrait) and (min-height:700px){.mhqg[data-beat-quest-gear="arms"]~.bqforce{top:42%}}
.mhqg:has(.mhqg-stats)[class]~.bqforce.wide{left:71%;top:16%}.mhqg[data-beat-quest-gear="arms"]~.bqforce.wide{left:19.5%;top:auto;bottom:3px;width:min(300px,37%);padding:5px 6px 6px}
@keyframes bqforceIn{from{opacity:0}to{opacity:1}}@keyframes bqforceUp{0%{transform:scale(1);text-shadow:none}35%{transform:scale(1.16);text-shadow:0 0 12px #ffd76a}100%{transform:scale(1);text-shadow:0 0 4px #ffd76a88}}@keyframes bqforceRay{to{transform:translateX(320%)}}
.bqrise{position:absolute;left:50%;bottom:0;z-index:2;min-width:74px;padding:2px 6px 3px;transform:translateX(-50%);text-align:center;color:#fff3d6;background:#1d2a22;border:1px solid #e2c06a;border-radius:8px;white-space:nowrap;font-size:11px;font-weight:700;line-height:1.3;font-variant-numeric:tabular-nums}
.bqrise em{font-style:normal;font-weight:900;color:#ffe08a}.bqrise b{display:block;font-size:20px;font-weight:900;line-height:1.1;color:#ffe08a}
.bqrise.live{animation:bqforceIn .14s ease-out both}.bqrise.live b{animation:bqforceUp .5s ease-out .5s both}
@media (prefers-reduced-motion:reduce){.bqforce,.bqforce *,.bqforce::after,.bqrise,.bqrise *{animation:none!important}.bqforce::after{display:none}}`;
const BeatQuestForceBandBody = ({ x, wide }) => {
  const live = !beatQuestForceStill(), a = useBeatQuestForceRoll(x.to, x.key, x.at), b = useBeatQuestForceRoll(x.sumTo, x.key, x.sumAt), d = x.to - x.from, e = x.sumTo - x.sumFrom;
  return (
    <div className={`bqforce ${d < 0 ? 'down' : 'up'}${live ? ' live' : ''}${wide ? ' wide' : ''}`} role="status" data-beat-quest-force-band={d}>
      <p>{x.m.name || beatQuestMonName(x.m.sp)}</p>
      <div className="one"><small>総合力</small><span>{x.from.toLocaleString()} →</span><b>{a.toLocaleString()}</b><em>{beatQuestForceGap(d)}</em></div>
      <p className="team">チーム総合力 {b.toLocaleString()} <em className={e < 0 ? 'down' : ''}>{beatQuestForceGap(e)}</em></p>
    </div>
  );
};
// 装備の画面(育てる・作るも)で総合力が変わった時の知らせ。約1.5秒で消え、下のボタンはそのまま押せる。押すと、回すのをやめて早く消える
const BeatQuestForceBand = ({ st }) => {
  const wide = useBqgWide(), rows = React.useMemo(() => beatQuestForceRows(st), beatQuestForceDeps(st)), old = React.useRef(null), [show, setShow] = React.useState(null);
  React.useEffect(() => {
    const p = old.current, sum = beatQuestForceTotal(rows); old.current = { v: new Map(rows.map((r) => [r.key, r.v])), sum };
    if (!p || p.v.size !== rows.length) return;
    const moved = rows.filter((r) => p.v.has(r.key) && p.v.get(r.key) !== r.v).sort((a, b) => Math.abs(b.v - p.v.get(b.key)) - Math.abs(a.v - p.v.get(a.key)));
    const x = moved.find((r) => r.key === BEAT_QUEST_FORCE_SHOW.key) || moved[0]; if (!x) return;
    setShow((s) => {
      const on = s && s.key === x.key, from = on ? s.from : p.v.get(x.key);
      return from === x.v ? null : { n: (s ? s.n : 0) + 1, key: x.key, m: x.m, from, to: x.v, at: p.v.get(x.key), sumFrom: on ? s.sumFrom : p.sum, sumTo: sum, sumAt: p.sum };
    });
    if (x.v > p.v.get(x.key)) beatQuestForceSe();
  }, [rows]);
  React.useEffect(() => {
    if (!show) return undefined;
    let t = setTimeout(() => setShow(null), BEAT_QUEST_FORCE_SHOW.ms + BEAT_QUEST_FORCE_SHOW.hold);
    const skip = () => { clearTimeout(t); t = setTimeout(() => setShow(null), 250); };
    window.addEventListener('pointerdown', skip, { capture: true, once: true });
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', skip, { capture: true }); };
  }, [show]);
  return <><ViewCss>{BEAT_QUEST_FORCE_CSS}</ViewCss>{show ? <BeatQuestForceBandBody key={show.key} x={show} wide={wide} /> : null}</>;
};
// 戦いの後: Lv が上がったモンスターの足もとに、上がった総合力。3体とも同時に回し、出したまま残す
//   rows … beatQuestForceRise の答え / i … 何体目か
const beatQuestForceRise = (st, fought, gained) => {
  const equip = beatQuestEquipOf(st, true), at = (members) => beatQuestForceRows({ ...st, starter: null }, equip, members);
  const was = at(fought.map((m) => ({ ...m, exp: Math.max(0, m.exp - gained) }))), now = at(fought);
  return now.map((r, i) => (was[i] && r.v > was[i].v ? [was[i].v, r.v] : null));
};
const BeatQuestForceRise = ({ row }) => {
  const still = beatQuestForceStill(), [on, setOn] = React.useState(still), v = useBeatQuestForceRoll(on ? row[1] : row[0], 'rise', row[0]);
  React.useEffect(() => { // 経験値のバーが伸びて「Lv UP」が出た後。押したらすぐ出す
    if (on) return undefined;
    const go = () => setOn(true), t = setTimeout(go, BEAT_QUEST_FORCE_SHOW.rise); window.addEventListener('pointerdown', go, { capture: true, once: true });
    return () => { clearTimeout(t); window.removeEventListener('pointerdown', go, { capture: true }); };
  }, [on]);
  return on ? <span className={`bqrise${still ? '' : ' live'}`} data-beat-quest-force-rise={row[1] - row[0]}>総合力 <em>{beatQuestForceGap(row[1] - row[0])}</em><b>{v.toLocaleString()}</b></span> : null;
};
