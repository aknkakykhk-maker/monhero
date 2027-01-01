// ── ビートクエスト: 武器の熟練の、節目の試練の画面 ── 計算は 39-beat-quest-jukuren-trial.jsx・見た目の決めは 39-beat-quest-jukuren-ui.jsx の BEAT_QUEST_JUKUREN_CSS(.tri)
//   入口 BeatQuestShirenScreen → 戦い(ふつうの戦いの画面。数は BeatQuestShirenTag)→ 終わり BeatQuestShirenEnd。見本: docs/progress/beat-quest-jukuren-2027-01-01/5-shiren-*.jpg
const BEAT_QUEST_SHIREN_AT = { v: null, on: null }; // 試練の後に戻る熟練の画面 { key, form }(画面が生きている間だけ)
const beatQuestShirenAt = (v) => { BEAT_QUEST_SHIREN_AT.v = v; if (BEAT_QUEST_SHIREN_AT.on) BEAT_QUEST_SHIREN_AT.on(); };
const beatQuestShirenArt = (pic) => `images/story-bg/${pic}`;
const beatQuestShirenGo = (key, form, again = false) => beatQuestCut({ quick: true }, () => BEAT_QUEST_STORE.update((s) => { if (s.battle && !(s.battle.over && s.battle.run && s.battle.run.trial && again)) return null; const battle = beatQuestShirenBattle({ ...s, battle: null }, key, form, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0); return battle ? { battle, last: null } : null; }));
const beatQuestShirenText = (form, lv) => BEAT_QUEST_JUKUREN_KINDS[form].trial[2][beatQuestShirenStage(lv)];
// 決まりの文の下に出す、数え方の1行。無い試練もある
const beatQuestShirenNote = (form, lv) => { const D = BEAT_QUEST_SHIREN[form]; return D.clean ? `成績${Math.round(D.clean * 100)}%以上で防ぐと、かわせる` : D.any || D.hp || ['gauntlet', 'flag', 'bell'].includes(form) ? '' : `成績${BEAT_QUEST_SHIREN_RATE[beatQuestShirenStage(lv)]}%以上の番だけ数える`; };
const beatQuestShirenLearn = (form, lv) => { const arts = beatQuestJukurenArts(form); return beatQuestJukurenRows(form).map((x, i) => ({ x, art: arts[i] })).filter(({ x }) => x.trial && x.lv === lv); };
const BeatQuestShirenLearn = ({ sp, form, lv, at, won = false }) => <div className="road" data-beat-quest-shiren-learn>{beatQuestShirenLearn(form, lv).map(({ x, art }, i) => <BeatQuestJukurenRow key={i} x={{ ...x, trial: false }} form={form} sp={sp} at={{ ...at, lv: Math.max(at.lv, lv) }} free={won || lv > 30} got art={art} />)}</div>;
const BeatQuestShirenHero = ({ m, equip, pic, k, t }) => <div className="hero"><img className="bg" src={beatQuestShirenArt(pic)} alt="" draggable={false} /><img className="cir" src="images/fx/celebrate/level-circle.webp" alt="" draggable={false} /><div className="mon" data-bq-room="one"><BeatQuestBody m={m} wear={equip} size={360} /></div><div className="lvp"><span>{k}</span><b className="tn">{t}</b></div></div>;
// 入口
const BeatQuestShirenScreen = ({ st, m, form, onBack }) => {
  const wide = useBqgWide(), key = beatQuestMemberKey(m), at = beatQuestJukurenOf(st.jukuren, key, form), lv = beatQuestShirenNext(st.jukuren, key, form) || 30, K = BEAT_QUEST_JUKUREN_KINDS[form], D = BEAT_QUEST_SHIREN[form], why = beatQuestShirenWhy(st, key, form), note = beatQuestShirenNote(form, lv), trait = beatQuestShirenLearn(form, lv).find(({ x }) => !x.rank && !x.all), [busy, setBusy] = React.useState(false);
  return <BeatQuestJukurenShell title={`${K.name}の試練`} back="熟練へ" onBack={onBack} wide={wide} className="tri" data-beat-quest-shiren={`${form}:${lv}`}>
    <BeatQuestShirenHero m={m} equip={beatQuestEquipOf(st, true)} pic={D.pic} k={`Lv.${lv} の試練`} t={K.trial[0]} /><ViewCss>{BEAT_QUEST_SHIREN_CSS}</ViewCss>
    <div className="rule"><div className="in"><div className="note"><p className="k">決まり</p><p className="r" style={JA_WRAP_STYLE}>{beatQuestJukurenSay(K.trial[1])}</p>{note ? <p className="c">{note}</p> : null}
      <p className="goal"><span>目標</span><b>{beatQuestShirenText(form, lv)}</b>{D.rounds === 'goal' ? null : <b className="sm">{beatQuestShirenRounds(form, lv)}ラウンドまで</b>}<span className="w">使える武器<img src={beatQuestJukurenArt(form, lv)} alt="" draggable={false} /><b className="sm">{K.name}だけ</b></span></p></div>
      <p className="k on">勝つと覚える</p><BeatQuestShirenLearn sp={m.sp} form={form} lv={lv} at={at} />
      {trait ? <p className="free" style={JA_WRAP_STYLE}>{jaWrap(`「${trait.x.name}」は、試練の間も使えます`)}</p> : null}</div>
      <BeatQuestKitGo data-beat-quest-shiren-go disabled={!!why || busy} onClick={() => { setBusy(true); beatQuestShirenAt({ key, form }); void Promise.resolve(beatQuestShirenGo(key, form)).then((ok) => { if (ok === false) setBusy(false); }); }}>{why || '挑む ▶'}</BeatQuestKitGo></div></BeatQuestJukurenShell>;
};
// 戦いの間の数。敵の名前の下の、ラウンドの札と同じ場所
const BeatQuestShirenTag = ({ b }) => {
  const T = b.trial, D = BEAT_QUEST_SHIREN[T.k], goal = beatQuestShirenText(T.k, T.lv), unit = T.goal === 6 && T.k === 'staff' ? '色' : goal.replace(/^\d+/, ''), left = Math.max(0, T.rounds - b.round + 1), same = D.rounds === 'goal', light = T.light >= 0 ? b.members[T.light] : null;
  const show = T.k === 'scythe' ? (T.show ? '穂が光っている' : '穂は光っていない') : T.k === 'sword' ? (T.show === 'a' ? '攻めの型を返す' : '守りの型を返す') : light ? `灯：${light.name || beatQuestMonName(light.sp)}` : T.skip ? '成績が足りない' : '';
  return <>{T.k === 'claw' ? null : <span className="tag bqj-go" data-beat-quest-shiren-n>{D.shots ? <>{D.word} あと <b>{Math.max(0, T.goal - T.n)}</b>発</> : <>{D.word} <b>{Math.min(T.n, T.goal)}/{T.goal}</b>{unit}</>}</span>}
    {same && T.k !== 'claw' ? null : <span className={`tag${left <= 1 ? ' last' : ''}`} data-beat-quest-shiren-left>あと <b>{left}</b>ラウンド</span>}{show ? <span className={`tag${T.show === 'lit' || T.skip ? ' up' : ''}`} data-beat-quest-shiren-show>{show}</span> : null}</>;
};
// 終わり
const BeatQuestShirenEnd = ({ st, onDone }) => {
  const b = st.battle, T = b.run.trial, wide = useBqgWide(), party = beatQuestFieldParty(st.party, st.starter), m = party.members.find((x) => beatQuestMemberKey(x) === T.key) || party.members[0], K = BEAT_QUEST_JUKUREN_KINDS[T.form], D = BEAT_QUEST_SHIREN[T.form], won = b.over === 'win', at = beatQuestJukurenOf(st.jukuren, T.key, T.form), [busy, setBusy] = React.useState(false), n = Math.min(b.trial.n, b.trial.goal), run = (fn) => { if (busy) return; setBusy(true); void Promise.resolve(fn()).then((ok) => { if (ok === false) setBusy(false); }); };
  return <BeatQuestJukurenShell title={`${K.name}の試練`} back="熟練へ" onBack={onDone} wide={wide} className="tri end" data-beat-quest-shiren-end={won ? 'win' : 'lose'}>
    <BeatQuestShirenHero m={m} equip={beatQuestEquipOf(st, true)} pic={D.pic} k={`Lv.${T.lv} ${K.trial[0]}`} t={won ? '試練に勝った！' : b.over === 'time' ? '時間切れ' : '倒れてしまった'} />
    <div className="rule">{won ? <><div className="in"><p className="k on">覚えた</p><BeatQuestShirenLearn sp={m.sp} form={T.form} lv={T.lv} at={at} won /></div><BeatQuestKitGo data-beat-quest-shiren-done disabled={busy} onClick={() => run(onDone)}>熟練へ ▶</BeatQuestKitGo></>
      : <><div className="note"><p className="k">{D.word}</p><p className="big">{T.form === 'claw' ? <><b>{Math.max(1, Math.round(100 * b.foe.hp / b.foe.hpMax))}</b>%残った</> : D.shots ? <><b>{Math.max(1, Math.round(100 * b.foe.hp / b.foe.hpMax))}</b>%残った</> : <><b>{n}</b> / {b.trial.goal}</>}</p><p className="r">負けても、失う物はありません</p></div><div className="two"><BeatQuestKitSub data-beat-quest-shiren-done disabled={busy} onClick={() => run(onDone)}>熟練へ</BeatQuestKitSub><BeatQuestKitGo data-beat-quest-shiren-again disabled={busy} onClick={() => run(() => beatQuestShirenGo(T.key, T.form, true))}>もう1回 ▶</BeatQuestKitGo></div></>}</div><ViewCss>{BEAT_QUEST_SHIREN_CSS}</ViewCss></BeatQuestJukurenShell>;
};
// 試練の後に出す熟練の画面(戦いを閉じてから)
const BeatQuestShirenBack = ({ st, at, onBack }) => { const m = beatQuestFieldParty(st.party, st.starter).members.find((x) => beatQuestMemberKey(x) === at.key); return m ? <BeatQuestJukurenView st={st} m={m} first={at.form} onBack={onBack} /> : null; };
const useBeatQuestShirenAt = () => { const [, tick] = React.useState(0); React.useEffect(() => { const on = () => tick((n) => n + 1); BEAT_QUEST_SHIREN_AT.on = on; return () => { if (BEAT_QUEST_SHIREN_AT.on === on) BEAT_QUEST_SHIREN_AT.on = null; }; }, []); return BEAT_QUEST_SHIREN_AT.v; };
const BEAT_QUEST_SHIREN_CSS = `
.bqj.tri .road{flex:none;overflow:visible;padding:0;gap:7px}.bqj.tri .road .row>.at{display:none}.bqj.tri .road .rt .seal{display:none}
.bqj.tri .note .c{font-size:12px;line-height:18px;font-weight:900;color:#1d4a3a}.bqj.tri .goal{flex-wrap:wrap}.bqj.tri .goal b.sm{font-size:14px}.bqj.tri .rule.rule{overflow:hidden}.bqj.tri .rule .in{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:7px;padding-bottom:4px}.bqj.tri .rule .in>*{flex:none}.bqj.tri .goal .w{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.bqj.tri .goal .w b{margin:0}
.bqj.tri .note .big{font-size:20px;line-height:44px;font-weight:900;font-variant-numeric:tabular-nums}.bqj.tri .note .big b{font:900 44px/44px var(--bq-serif,serif);color:#b3261e}.bqj.tri .two{display:grid;grid-template-columns:1fr 1.5fr;gap:8px;margin-top:auto;align-items:end}.bqj.tri .two>*{width:100%;height:52px;min-height:52px}
`;
