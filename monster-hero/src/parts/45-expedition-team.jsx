// ===== 遠征だけの編成(2026-12-26 社長 r1223-946「遠征の画面と力だめしの所から、編成を組み直せるように」) =====
// 勇者モン・配置距離・難易度・供モン3体とその距離。AUTO設定(mh_auto_settings_v1)とは別のキーに置き、どちらを変えても、もう片方は動かない
//   ・まだ1度も変えていない・壊れている・勇者モンがもう居ない間は、AUTO設定の「3. 遠征に出る編成」と「2. 供モン事前設定」のまま動く(保存は書き換えない)
//   ・供モンがもう居ない所は、AUTO設定と同じく「おまかせ」になる
//   ・AUTO方針と自動限界突破は分けない(AUTO設定のまま)
const EXPEDITION_TEAM_KEY = 'mh_expedition_team_v1';
const EXPEDITION_ALLY_WORDS = ['供①', '供②', '供③'];
// { v:1, hero, distance, difficulty, allies:[{ rosterEntry, slot }×3] } か null。1つずつの確かめは AUTO設定と同じ関数を通す
const normalizeExpeditionTeam = (value) => {
  if (!expeditionPlain(value)) return null;
  const { quickRun, allies } = normalizeAutoSettings({ allies: value.allies, quickRun: { heroRosterEntry: value.hero, distance: value.distance, difficulty: value.difficulty } });
  if (!quickRun.heroRosterEntry || quickRun.distance === null) return null;
  return { v: 1, hero: quickRun.heroRosterEntry, distance: quickRun.distance, difficulty: expeditionIdOk(quickRun.difficulty) ? quickRun.difficulty : null,
    allies: allies.map((ally) => (ally.rosterEntry === quickRun.heroRosterEntry ? { ...ally, rosterEntry: null } : ally)) };
};
// いま遠征に出る編成。own … 遠征だけの編成で動いているか
const expeditionPlanOf = (saved, autoSettings, resolve) => {
  const team = normalizeExpeditionTeam(saved);
  if (team && resolve(team.hero)) return { own: true, hero: team.hero, distance: team.distance, difficulty: team.difficulty, allies: team.allies.map((ally) => (ally.rosterEntry && !resolve(ally.rosterEntry) ? { ...ally, rosterEntry: null } : ally)) };
  const quick = autoSettings?.quickRun || {};
  return { own: false, hero: quick.heroRosterEntry || null, distance: Number.isInteger(quick.distance) ? quick.distance : null, difficulty: quick.difficulty || null, allies: Array.isArray(autoSettings?.allies) ? autoSettings.allies : [] };
};
// 押したモンスターを、選んでいる枠(0=勇者モン・1〜3=供モン)へ入れる。もう別の枠に居る時は入れ替える。勇者モンの枠が空になる入れ替えはしない
const expeditionTeamPut = (draft, spot, entry) => {
  const list = [draft.hero, ...draft.allies.map((ally) => ally.rosterEntry)], from = entry ? list.indexOf(entry) : -1, old = list[spot];
  if ((spot === 0 && !entry) || from === spot || (from === 0 && !old)) return draft;
  list[spot] = entry; if (from >= 0) list[from] = old;
  return { ...draft, hero: list[0], allies: draft.allies.map((ally, i) => ({ ...ally, rosterEntry: list[i + 1] })) };
};
const expeditionTeamDistance = (draft, spot, slot) => (spot === 0 ? { ...draft, distance: slot } : { ...draft, allies: draft.allies.map((ally, i) => (i === spot - 1 ? { ...ally, slot } : ally)) });
const expeditionTeamReady = (draft) => !!draft.hero && Number.isInteger(draft.distance);

const EXPEDITION_TEAM_CSS = `
.xpt{display:flex;flex-direction:column;gap:8px;flex:1;min-height:0}.xpt .l{display:flex;flex-direction:column;gap:8px;flex:none}
.xpt .st{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:6px;border-radius:16px;border:1px solid rgba(255,255,255,.14);background:url(${EXPEDITION_BG}) 50% 62%/cover;overflow:hidden}
.xpt .sp{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0;height:clamp(108px,17vh,190px);padding:2px 2px 4px;border-radius:12px;border:2px solid transparent}
.xpt .sp[aria-pressed=true]{border-color:#fde047;background:rgba(8,12,28,.34)}.xpt .sp .p{flex:1;min-height:0;width:100%;display:flex;align-items:flex-end;justify-content:center}.xpt .sp .p>span{display:block;width:100%;aspect-ratio:1;max-height:100%}
.xpt .sp .n{width:100%;border-radius:8px;background:rgba(8,12,28,.86);padding:2px;text-align:center}
.xpt .ds{display:grid;gap:4px}.xpt .ds button{min-height:44px;border-radius:12px;border:2px solid transparent;color:#fff;display:flex;align-items:center;justify-content:center;gap:4px}.xpt .ds button[aria-pressed=true]{border-color:#fde047}.xpt .ds button[aria-pressed=false]{box-shadow:inset 0 0 0 40px rgba(8,12,28,.42)}
.xpt .gr{flex:1;min-height:0;overflow-y:auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:max-content;gap:6px;align-content:start}
.xpt .tl{position:relative;display:flex;flex-direction:column;align-items:center;min-width:0;height:112px;border-radius:12px;border:2px solid rgba(255,255,255,.14);background:rgba(0,0,0,.3);padding:2px 2px 4px}.xpt .tl[aria-pressed=true]{border-color:#fde047}.xpt .tl:disabled{opacity:.45}
.xpt .tl .face{width:52px;height:52px;flex:none;background:#5f7f7a}.xpt .tl .tg{height:16px;line-height:16px;color:#fde047}
.xpt .ft{flex:none}
@media (min-width:700px) and (min-height:601px){.xpt .sp{height:min(300px,28vh)}.xpt .gr{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}.xpt .tl{height:172px}.xpt .tl .face{width:112px;height:112px}}
@media (max-width:360px){.xpt .sp{height:104px}.xpt .tl .face{width:46px;height:46px}.xpt .tl{height:104px}}
@media (orientation:landscape) and (max-height:600px){.xpt{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:6px 12px}.xpt .l{gap:6px;overflow-y:auto}.xpt .sp{height:114px}.xpt .gr{grid-row:1/3;grid-column:2;grid-template-columns:repeat(4,minmax(0,1fr))}.xpt .ft{grid-column:1}}
/* 横で背が低い画面は、上の段の名前と距離が切れないように背を縮める。350px以下は、絵を右の札だけにして名前と距離を残す */
@media (orientation:landscape) and (max-height:389px){.xpt .st{flex:none}.xpt .sp{height:calc(var(--mh-vh) - 276px)}}
@media (orientation:landscape) and (max-height:350px){.xpt .sp{height:46px;justify-content:center;padding:1px 2px}.xpt .sp .p{display:none}}
`;
const ExpeditionTeamView = ({ draft, roster, spot, onSpot, onDraft, diffCard, error, onSave, onTrial, busy, canTrial = true }) => {
  const byEntry = new Map(roster.map((row) => [row.entry, row])), spots = [{ word: '勇者', entry: draft.hero, slot: draft.distance }, ...draft.allies.map((ally, i) => ({ word: EXPEDITION_ALLY_WORDS[i], entry: ally.rosterEntry, slot: ally.slot }))];
  const now = spots[spot], nowRow = now.entry ? byEntry.get(now.entry) : null, wordOf = (entry) => { const i = spots.findIndex((s) => s.entry === entry); return i < 0 ? '' : spots[i].word; };
  const distances = spots.map((s) => s.slot).filter(Number.isInteger), same = new Set(distances).size !== distances.length, ready = expeditionTeamReady(draft);
  const note = error || (!draft.hero ? '勇者モンを選んでください' : draft.distance === null ? '勇者モンの距離を選んでください' : same ? '同じ距離の供モンは、空いている距離に入る' : '供モンは WAVE2・4・6 で加わる・数字は総合力');
  return <div className="xpt"><style>{EXPEDITION_TEAM_CSS}</style>
    <div className="l">
      <div className="st" role="group" aria-label="変える所">{spots.map((s, i) => { const row = s.entry ? byEntry.get(s.entry) : null; return <button key={s.word} type="button" className="sp" aria-pressed={spot === i} data-expedition-team-spot={i} onClick={() => onSpot(i)}>
        <span className="p">{row ? <span><ExpeditionMon mon={row.mon}/></span> : null}</span>
        <span className="n"><span className="block whitespace-nowrap text-[11px] font-bold leading-4" style={{ color: '#fde047' }}>{s.word} {Number.isInteger(s.slot) ? RANGE_LABELS[s.slot] : i ? '自動' : '—'}</span><span className="block truncate text-[11px] font-black leading-4">{row ? row.name : i ? 'おまかせ' : 'まだ'}</span></span></button>; })}</div>
      <div className="ds" role="group" aria-label={`${now.word}の距離`} style={{ gridTemplateColumns: `repeat(${spot ? 5 : 4},minmax(0,1fr))` }}>{(spot ? [null, 0, 1, 2, 3] : [0, 1, 2, 3]).map((slot) => <button key={String(slot)} type="button" aria-pressed={now.slot === slot} data-expedition-team-distance={slot === null ? 'auto' : slot} onClick={() => onDraft(expeditionTeamDistance(draft, spot, slot))} className={`text-[13px] font-black ${slot === null ? 'bg-slate-700' : RANGE_STYLES[slot].labelBg}`}>{slot === null ? '自動' : RANGE_LABELS[slot]}{slot !== null && nowRow && <span className="text-[11px]">{nowRow.aptitude[slot] || 'C'}</span>}</button>)}</div>
      {diffCard}
      <p className="text-center text-[11px] font-bold leading-4" role="status" style={{ color: error || !ready ? '#fde047' : '#cbd5e1' }}>{note}</p>
    </div>
    <div className="gr" data-expedition-team-roster="">
      {spot > 0 && <button type="button" className="tl" aria-pressed={!now.entry} onClick={() => onDraft(expeditionTeamPut(draft, spot, null))}><span className="flex flex-1 items-center text-[13px] font-black">おまかせ</span></button>}
      {roster.map((row) => { const word = wordOf(row.entry); return <button key={row.entry} type="button" className="tl" aria-pressed={now.entry === row.entry} disabled={spot > 0 && draft.hero === row.entry && !now.entry} data-expedition-team-mon={row.entry} onClick={() => onDraft(expeditionTeamPut(draft, spot, row.entry))}>
        <span className="tg text-[11px] font-black">{word}</span><ExpeditionFace mon={row.mon}/><span className="block w-full truncate text-center text-[11px] font-black leading-4">{row.name}</span><span className="block whitespace-nowrap text-[10px] font-bold leading-4 tabular-nums text-slate-300">{row.power}</span></button>; })}</div>
    <PlateRow className="ft"><PlateButton thin wide data-expedition-team-save disabled={!ready || busy} onClick={onSave}>決定</PlateButton><PlateButton wide data-expedition-team-trial disabled={!ready || busy || !canTrial} onClick={onTrial}>力だめし ▶</PlateButton></PlateRow>
  </div>;
};
