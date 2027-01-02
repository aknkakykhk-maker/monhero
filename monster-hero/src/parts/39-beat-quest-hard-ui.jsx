// ── ビートクエスト: 強化素材を使う所の画面と、保存の窓口へ渡す所(社長 r1226-694)。計算は 39-beat-quest-hard.jsx ──
//   「限界突破」の札に、かがやき石。「刻印」に、枠を増やす丸太と、作り直すエメラルド・金剛石。持っている物だけを出す
const beatQuestHmForge = (s, uid, r) => { if (!r) return null; const { result = 'dup', ...patch } = r; return { ...patch, forge: { uid, result, n: ((s.forge && s.forge.n) || 0) + 1 } }; };
const beatQuestHmArmDupGo = (uid) => beatQuestArmGrow('dup', (s) => beatQuestHmForge(s, uid, beatQuestHmArmDup(s, uid)));
const beatQuestHmArmSlotGo = (uid) => beatQuestArmGrow('insc', (s) => beatQuestHmArmSlot(s, uid));
const beatQuestHmArmInscGo = async (uid, at, id) => { let made = null; const ok = await beatQuestArmGrow('insc', (s) => { const r = beatQuestHmArmInsc(s, uid, at, id); if (!r) return null; const { made: m, ...patch } = r; made = m; return patch; }); return ok ? { made } : null; };
const beatQuestStoneArmGo = (uid) => beatQuestArmGrow('dup', (s) => beatQuestHmForge(s, uid, beatQuestStoneArm(s, uid)));
const beatQuestStoneGearGo = (uid) => beatQuestGcLimitGo(uid, (s) => beatQuestStoneGear(s, uid));
const beatQuestHmGcDupGo = (uid) => beatQuestGcLimitGo(uid, (s) => beatQuestHmGcDup(s, uid));
const beatQuestHmGcSlotGo = (uid) => beatQuestGcGrow('insc', (s) => beatQuestHmGcSlot(s, uid));
const beatQuestHmGcInscGo = (uid, at, id) => beatQuestGcGrow('insc', (s) => beatQuestHmGcInsc(s, uid, at, id));

const beatQuestHmName = (id) => (BEAT_QUEST_ITEM_BY_ID[id] || {}).name || '';
const BQHM_CSS = `
.bqhm{grid-column:1/-1;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;width:100%}.bqhm.one{grid-template-columns:minmax(0,1fr)}.bqhm button{display:grid;grid-template-columns:34px minmax(0,1fr) auto;gap:6px;align-items:center;min-width:0;min-height:44px;padding:3px 8px 3px 5px;background:#201a13;border:1px solid #6a5337;color:#ffefd7;text-align:left;font-size:13px;line-height:16px;font-weight:900;box-shadow:0 2px 0 #1007}.bqhm button:active{transform:translateY(2px);box-shadow:none}.bqhm button[aria-pressed=true]{border:2px solid #fde047;padding:2px 7px 2px 4px;background:#3a3020}.bqhm img{width:34px;height:34px;object-fit:contain}.bqhm span{min-width:0;white-space:nowrap}.bqhm small{display:block;font-size:11px;font-weight:700;color:#ebd6b8;overflow:hidden;text-overflow:ellipsis}.bqhm em{font-style:normal;font-size:13px;font-variant-numeric:tabular-nums}
.bqc .pw.sl.hm{grid-template-columns:44px minmax(0,1fr) 108px}.bqc .pw.sl.hm img{width:44px;height:44px;object-fit:contain}.bqc .pw.sl.hm .ng{color:#a3281c;font-weight:900}
@media(max-width:340px){.bqhm button{grid-template-columns:26px minmax(0,1fr) auto;gap:4px;padding-inline:4px 6px;font-size:12px}.bqhm button[aria-pressed=true]{padding-inline:3px 5px}.bqhm img{width:26px;height:26px}.bqc .pw.sl.hm{grid-template-columns:36px minmax(0,1fr) 92px}.bqc .pw.sl.hm img{width:36px;height:36px}}
/* 素材の段が増えた分は、狭い縦では持っている装備の列を1段にして空ける */
@media(max-width:340px){.mhqg:has(.bqhm) .bqg-pick .ls,.mhqg:has(.bqhm) .bqg-left~.bqg-pick.more .ls{max-height:50px}}`,
  BQHM_WIDE_CSS = `
.mhqg:has(.bqhm) .bqg-pick .ls,.mhqg:has(.bqhm) .bqg-pick.more .ls{max-height:58px}.bqhm button{min-height:44px;padding-block:1px}.bqc .rt:has(.pw.sl+.pw.sl+.pw.sl) .pw.sl{min-height:58px;padding-block:3px;margin-bottom:3px}`;
const BeatQuestHmStyle = () => <ViewCss>{BQHM_CSS + (useBeatQuestWide() ? BQHM_WIDE_CSS : '')}</ViewCss>;
// 刻印の枠を増やす行(1品に1回)
const BeatQuestHmSlot = ({ st, done, disabled, onGo }) => {
  const n = beatQuestHmHave(st, 'papas'), need = BEAT_QUEST_HM.slotCost; if (done) return <BeatQuestHmStyle />; if (!n) return null;
  return <div className="pw sl hm" data-beat-quest-hm-slot={n}><BeatQuestHmStyle /><img src={BEAT_QUEST_ITEM_PAINT.papas} alt="" draggable={false} /><div><b>枠を増やす</b><small>{beatQuestHmName('papas')} <span className={n < need ? 'ng' : ''}>{n}</span>/{need}</small></div><PlateButton data-beat-quest-hm-slot-go disabled={disabled || n < need} onClick={onGo}>{n < need ? `あと${need - n}つ` : '増やす'}</PlateButton></div>;
};
// 刻印を選ぶ並びの、作り直しの行。can … { emerald, diamond }(替わる先がある・まだ上がる)
const BeatQuestHmInsc = ({ st, can, value, onPick }) => ['emerald', 'diamond'].filter((id) => beatQuestHmHave(st, id) > 0).map((id) => <button key={id} type="button" className="ln" data-beat-quest-hm={id} aria-pressed={value === id} disabled={!can[id]} style={can[id] ? undefined : { opacity: 0.55 }} onClick={() => onPick(id)}>
  <img src={BEAT_QUEST_ITEM_PAINT[id]} alt="" draggable={false} /><span><b>{id === 'emerald' ? '別の刻印に替える' : '数を引き直す'}</b><small>{can[id] ? (id === 'emerald' ? beatQuestHmName(id) : `${beatQuestHmName(id)}・今より下がらない`) : id === 'emerald' ? '替わる刻印がない' : 'もう一番良い数'}</small></span><span>{beatQuestHmHave(st, id)}/1</span></button>);
