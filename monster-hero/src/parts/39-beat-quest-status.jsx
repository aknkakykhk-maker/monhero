// ── ビートクエストのステータス画面(社長 r1226-336「ホームからいけるステータス画面も作ったほうがいい 技の付替えはそこからとか」→「役割で分ける」) ──
//   ここ … 総合力と能力・Lvと共有経験値・技の付け替え・EXと合体技・アビリティ・名前・染める・武器の表示 / 研究所(第6話までは装備工房)… 武器・防具・アクセの付け替えと育てるだけ(39-beat-quest-gear-board.jsx)
//   入口は、ビートクエストのホームのモンスターと「ステータス」の札。計算と保存は今の物をそのまま使い、ここは見せ方だけ(保存のキーは足さない)
const BEAT_QUEST_STATUS_MATE_EP = 3; // 2体目が仲間になる話。共有経験値・合体技・アビリティは、仲間がそろい始めてから開く(beatQuestStarterLocked と同じ境目)
const BEAT_QUEST_STATUS_BG = 'images/story-bg/bq_village_day.webp';
const BeatQuestStatusTile = ({ art, name, say, n = 0, shut = false, ...rest }) => (shut
  ? <BeatQuestLock {...rest} text={name} sub={`第${BEAT_QUEST_STATUS_MATE_EP}話で開く`} />
  : <button type="button" {...rest} className="bqs-tile"><span className="pic">{art}</span><span className="tx"><b>{name}</b><small>{say}</small></span><BeatQuestPerkBadge n={n} className="at" /></button>);
const BeatQuestStatusScreen = ({ st, story, first = '', onBack, onGear = null }) => {
  const wide = useBqgWide(), party = beatQuestFieldParty(st.party, st.starter), field = party.members;
  const [key, setKey] = React.useState(first || beatQuestMemberKey(field[0])), [view, setView] = React.useState(''), [see, setSee] = React.useState(false), [tech, setTech] = React.useState(null); // tech … 技セットの窓(null 閉じている / 最初に見せる技の id・'' は1つめ)
  const at = Math.max(0, field.findIndex((x) => beatQuestMemberKey(x) === key)), m = field[at], id = beatQuestMemberKey(m), name = m.name || beatQuestMonName(m.sp);
  const equip = beatQuestEquipOf(st, true), lv = beatQuestLevelOf(m.exp, m.aw), shut = beatQuestStarterLocked(st.starter), armsOn = beatQuestArmsOn(st);
  const stats = bqgStatsOf(m, beatQuestMemberEquipFx(equip, id, m.sp, lv.lv).fx, armsOn), back = () => setView('');
  const set = React.useMemo(() => beatQuestArmTechSet(party, equip, at), [st, id]);
  if (view === 'share') return <BeatQuestShareScreen backLabel="ステータスへ" st={st} first={id} wide={wide} onBack={back} />;
  if (view === 'perk') return <BeatQuestPerkScreen backLabel="ステータスへ" st={st} story={story} first={id} wide={wide} onBack={back} />;
  if (view === 'combo') return <BeatQuestComboList backLabel="ステータスへ" st={st} onBack={back} />;
  const row = (Object.hasOwn(st.armWield, id) && st.armWield[id]) || [], arms = row.map((u) => st.arms.items.find((w) => w.uid === u)).filter(Boolean);
  const X = beatQuestExOf(m.sp), best = arms.some((w) => beatQuestArmBest(m.sp, w)), shared = st.farmOk ? st.farm.exp : 0;
  const plan = shut ? null : beatQuestSharedPlan(st.party, st.farm, id, field), canUp = !!plan && plan.max > plan.lv;
  const perkOn = beatQuestPerkOn(), perks = perkOn && st.farmOk ? beatQuestPerkList(beatQuestPerksOf(st.farm), id, m.sp, lv.lv) : [], wait = shut ? 0 : beatQuestPerkWaiting(st, m);
  const found = beatQuestComboShown().filter((c) => beatQuestComboFound(st.combo, c.id)).length;
  const look = (step) => beatQuestLookAsk({ key: id, steps: [step] });
  const change = <BeatQuestKitSub data-beat-quest-status-tech onClick={() => setTech('')}>{wide ? '技の付け替え' : '付け替える'}</BeatQuestKitSub>;
  return (
    <div data-mh-screen data-beat-quest-gear="status" data-beat-quest-status data-wide={wide ? '1' : '0'} className="mhqg bqs"><BeatQuestGearStyle /><BeatQuestKitStyle /><ViewCss>{BQG_FIT_CSS + BQS_CSS + (wide ? BQS_WIDE_CSS : '')}</ViewCss>
      <div className="mhqg-hd"><ScreenHead title="ステータス" onBack={onBack} backLabel="クエストへ" compact right={beatQuestGearHeadRight(null)} /></div>
      <div className="mhqg-who" data-beat-quest-status-who>{field.map((x) => { const k = beatQuestMemberKey(x); return (
        <button key={k} type="button" aria-pressed={k === id} style={{ position: 'relative', overflow: 'visible' }} onClick={() => setKey(k)}><BeatQuestFace m={x} /><span><b {...beatQuestNmFit(x.name || beatQuestMonName(x.sp))}>{x.name || beatQuestMonName(x.sp)}</b><small className="num">Lv.{beatQuestLevelOf(x.exp, x.aw).lv}</small></span>{shut ? null : <BeatQuestPerkBadge n={beatQuestPerkWaiting(st, x)} className="low" />}</button>); })}</div>
      <main ref={beatQuestMoreRef}>
        <div className="bqs-l">
          <div className="bqs-mon"><img className="bg" src={BEAT_QUEST_STATUS_BG} alt="" draggable={false} />
            <div className="mon"><BeatQuestBody m={BEAT_QUEST_WIELD.dress(m, equip)} size={300} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /></div>
            <p className="nm" style={{ '--n': Math.max(1, beatQuestNmFit(name).style['--n']) }}><BeatQuestElementIcon el={beatQuestMemberStats(m).el} size={40} /><b>{name}</b></p>
            <div className="ops"><BeatQuestKitSub data-beat-quest-gear-look="name" onClick={() => look('name')}>名前</BeatQuestKitSub><BeatQuestKitSub data-beat-quest-gear-look="dye" onClick={() => look('dye')}>染める</BeatQuestKitSub>
              {armsOn && BEAT_QUEST_WIELD.on() && BEAT_QUEST_GRIP.has(m.sp) ? <BeatQuestKitSub data-beat-quest-status-see onClick={() => setSee(true)}>武器の表示</BeatQuestKitSub> : null}</div></div>
          <div className="bqs-nums" data-beat-quest-gear-stats><BeatQuestForceCells st={st} id={id} />{BQG_STAT_ROWS.map(([k, label]) => <div key={k}><span>{label}</span><b className="num">{stats[k].toLocaleString()}</b></div>)}</div>
          <div className="bqs-exp" data-beat-quest-status-exp><div className="lv"><span>Lv.</span><b className="num">{lv.lv}</b></div>
            <div className="bar"><p><span>次の Lv まで</span><b className="num">{Math.max(0, lv.need - lv.into).toLocaleString()}</b></p><i><u style={{ width: `${Math.min(100, Math.round(lv.into / lv.need * 100))}%` }} /></i>{shut ? null : <p><span>共有経験値</span><b className="num">{shared.toLocaleString()}</b></p>}</div>
            {shut ? <BeatQuestLock text="共有経験値" sub={`第${BEAT_QUEST_STATUS_MATE_EP}話で開く`} /> : <BeatQuestKitGo data-beat-quest-share-open disabled={!canUp} onClick={() => setView('share')}>{canUp ? <>振る<span className="ar"> ▶</span></> : <><span className="lg">{plan && plan.lv >= plan.top ? '1番高い Lv' : '経験値不足'}</span><span className="sm">{plan && plan.lv >= plan.top ? '上限' : '不足'}</span></>}</BeatQuestKitGo>}</div>
        </div>
        <div className="bqs-r">
          <div className="bqs-h"><b>戦いで使う技</b>{wide ? null : change}</div>
          <div className="bqs-ts" data-beat-quest-status-techs>{set.list.map((t, i) => { const w = t.from === 'arm' ? st.arms.items.find((x) => x.uid === t.uid) : null; return (
            <BeatQuestTechStrip key={t.id} n={i + 1} stat className={w ? `r${w.rarity}` : 'own'} T={beatQuestKitTechNow(set, t)} lead={w ? `${beatQuestArmItemName(w)}${w.plus ? ` +${w.plus}` : ''}` : '自分の技'} art={w ? <BeatQuestWeaponArt w={w} /> : <BeatQuestFace m={m} size={44} />} onClick={() => setTech(t.id)} />); })}</div>
          {X ? <div className={`bqs-ex${best ? ' best' : ''}`} data-beat-quest-ex-band={best ? 'best' : 'base'}><i>{best ? '真EX' : 'EX'}</i><b>{X.name}</b><small style={JA_WRAP_STYLE}>{jaWrap(best ? `${X.say}・${X.up}` : X.say)}</small></div> : null}
          <div className="bqs-more">{wide ? change : null}<BeatQuestStatusTile data-beat-quest-combo-open shut={shut} name="合体技" say={`見つけた数 ${found}`} art={<span className="mix">{field.map((x) => <BeatQuestFace key={beatQuestMemberKey(x)} m={x} size={28} />)}</span>} onClick={() => setView('combo')} />
            {perkOn ? <BeatQuestStatusTile data-beat-quest-perk-entry shut={shut} name="アビリティ" n={wait} say={perks.length ? perks.map((x) => beatQuestPerkOf(m.sp, x.id).name).join('・') : wait ? '選べます' : `Lv.${BEAT_QUEST_STATUS_PERK_LV()} で選べる`} art={<img src={beatQuestPerkArt(perks.length ? perks[perks.length - 1].id : 'dawn')} alt="" draggable={false} />} onClick={() => setView('perk')} /> : null}</div>
        </div>
      </main>
      {tech !== null ? <BeatQuestTechSheet party={party} first={at} look={tech} equip={equip} onGear={onGear ? () => { setTech(null); onGear(); } : null} onClose={() => setTech(null)} /> : null}
      {see ? <ModalSheet title="武器の表示" onClose={() => setSee(false)}><div className="bqs-see"><BeatQuestWieldSeeLamps m={m} name={name} /></div></ModalSheet> : null}
      <BeatQuestLookHost />
    </div>
  );
};
const BEAT_QUEST_STATUS_PERK_LV = () => Math.min(...Object.keys(BEAT_QUEST_PERK_STEPS).map(Number)); // アビリティを初めて選べる Lv
// 入口の「ステータス」の札の絵。先頭のモンスターの顔を、研究所の札と同じ金の輪に入れる
const BeatQuestStatusCrest = ({ m }) => <span className="bqs-crest"><ViewCss>{`.bqs-crest{box-sizing:border-box;position:relative;display:block;width:46px;height:46px;margin:0 auto;border-radius:50%;overflow:hidden;border:3px solid #c98f35;background:#5a7d9a url(${BEAT_QUEST_STATUS_BG}) 50% 70%/auto 220%;box-shadow:0 0 0 1px #2b1a0c}[data-rhythm-hub] .mhbh .mhbh-utility .bqs-crest img{position:absolute;left:4%;top:8%;width:92%;height:92%;object-fit:contain}`}</ViewCss><BeatQuestFace m={m} size={42} /></span>;

const BQS_CSS = `
.mhqg.bqs{background:#241c16 url("images/ui/beat-quest-battle/battle-command-desk.png") center/cover}.mhqg.bqs>:is(.mhqg-hd,.mhqg-who){flex:none}
.bqs i,.bqs u{font-style:normal;text-decoration:none}.bqs p{margin:0}
.bqs>main{flex:1 1 0;min-height:0;min-width:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:6px;padding:6px 10px calc(10px + var(--mh-sa-bottom,0px))}
.bqs-l{flex:1 0 auto;display:flex;flex-direction:column;gap:6px;min-width:0}.bqs-r{flex:none;display:flex;flex-direction:column;gap:5px;min-width:0}
.bqs-mon{position:relative;flex:1 0 170px;overflow:hidden;border:1px solid #826441}.bqs-mon>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 78%}
.bqs-mon .mon{position:absolute;inset:44px 100px 4px 12px;display:flex;align-items:flex-end;justify-content:center}.bqs-mon .mon img{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 5px 3px #1a0d0699)}.bqs-mon .mon img[data-wield]{transform-origin:50% 100%}.bqs-mon .mon:has(img[data-wield]){inset:46px 118px 4px 28px}
.bqs-mon .nm{position:absolute;left:0;top:6px;max-width:calc(100% - 104px);display:flex;align-items:center;gap:4px;padding:2px 14px 2px 4px;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}.bqs-mon .nm b{font:900 clamp(11px,calc(var(--nw,160px)/var(--n)),17px)/24px var(--bq-serif,serif);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqs-mon .ops{position:absolute;right:6px;bottom:6px;width:88px;display:grid;gap:5px}.mhqg.bqs .bqs-mon .ops .bqk-btn{width:100%;height:46px;min-height:46px;padding:0;font-size:13px}
.bqs-nums{flex:none;display:grid;grid-template-columns:1.25fr repeat(4,minmax(0,1fr));padding:4px 0;color:#302215;background:#d7b582 var(--gw-cloth) center/cover}.bqs-nums .team{display:none}.bqs-nums>div{min-width:0;text-align:center}.bqs-nums>div+div:not(.team){border-left:1px solid #8a6c4299}
.bqs-nums span{display:block;font-size:11px;line-height:14px;color:#4c3823;white-space:nowrap}.bqs-nums b{display:block;font-size:18px;line-height:24px;font-weight:900}.bqs-nums .force b{font-size:23px}
.bqs-exp{flex:none;display:grid;grid-template-columns:auto minmax(0,1fr) 112px;gap:0 10px;align-items:center;padding:3px 6px 3px 12px;color:#fff4de;background:#1d1610;border:1px solid #826441}.bqs-exp .lv{display:flex;align-items:baseline;gap:1px;color:#ffe7b0}.bqs-exp .lv span{font-size:13px;font-weight:900}.bqs-exp .lv b{font-size:27px;line-height:34px;font-weight:900}
.bqs-exp .bar{min-width:0;display:grid;gap:2px}.bqs-exp .bar p{display:flex;justify-content:space-between;gap:6px;font-size:11px;line-height:15px;font-weight:700;white-space:nowrap;color:#e3d0b0}.bqs-exp .bar p b{font-size:13px;color:#fff}.bqs-exp .bar>i{display:block;height:9px;background:#0b0705;box-shadow:inset 0 0 0 1px #826441}.bqs-exp .bar>i u{display:block;height:100%;background:linear-gradient(#ffe48a 0 45%,#dd9a22 45%);box-shadow:inset 0 0 0 1px #5a3706}
.mhqg.bqs .bqs-exp .bqk-btn{height:48px;min-height:48px;padding:0}.bqs-exp .bqk-lock.line{min-height:48px;padding:2px 4px;gap:4px}.bqs-exp .bqk-lock.line>img{width:34px;height:34px}.bqs-exp .bqk-lock.line b{font-size:12px;line-height:15px;white-space:nowrap}.bqs-exp .bqk-lock.line small{font-size:10px}
.bqs-exp .sm{display:none}
.bqs-h{display:flex;align-items:center;justify-content:space-between}.bqs-h>b{font-size:15px;line-height:20px;font-weight:900;color:#fff3cf}.mhqg.bqs .bqs-h .bqk-btn{width:112px;height:44px;min-height:44px;font-size:13px}
.bqs-ts{display:grid;gap:3px}.bqs .bqk-strip.own .ic{background:#5a7d9a;border-color:#e8dcc4}.bqs .bqk-strip.own .ic img{left:0;top:0;width:100%;height:100%}
.bqs .bqk-strip .tx{grid-template-columns:minmax(0,1fr) auto;column-gap:8px}.bqs .bqk-strip .ld{grid-column:1;grid-row:1}.bqs .bqk-strip .st{grid-column:2;grid-row:1}.bqs .bqk-strip :is(.nm,.say){grid-column:1 / -1}.bqs .bqk-strip .nm{justify-content:space-between}
.bqs-ex{display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:10px;align-items:center;padding:4px 12px;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}.bqs-ex i{grid-row:1 / span 2;font:900 19px/1 var(--bq-serif,serif);color:#6a5336}.bqs-ex.best i{color:#b3261e}.bqs-ex b{font-size:14px;line-height:18px;font-weight:900}.bqs-ex small{font-size:12px;line-height:16px;font-weight:700}
.bqs-more{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.bqs-tile,.bqs-more .bqk-lock.line{position:relative;overflow:visible;box-sizing:border-box;min-width:0;height:56px;min-height:56px;margin:0;padding:3px 10px 3px 6px;display:grid;grid-template-columns:44px minmax(0,1fr);gap:6px;align-items:center;text-align:left;color:#fff4de;border:1px solid transparent;border-image:url("images/ui/beat-quest-battle/battle-btn.png") 32 fill / 15px stretch;background:none}
.bqs-tile:active{transform:translateY(2px)}.bqs-tile .pic{width:44px;height:44px;display:grid;place-items:center}.bqs-tile .pic img{max-width:100%;max-height:100%;object-fit:contain;filter:drop-shadow(0 1px 1px #0009)}.bqs-tile .tx{min-width:0;display:grid}.bqs-tile b{font-size:14px;line-height:19px;font-weight:900}.bqs-tile small{font-size:11px;line-height:15px;font-weight:700;color:#d6eadd;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bqs-more .bqk-lock.line{border:0;border-image:none;background:#1b130c url("images/ui/beat-quest-battle/battle-command-desk.png") center/220%}.bqs-more .bqk-lock.line>img{width:46px;height:46px;margin:0}
.bqs-tile .mix{position:relative;display:block;width:44px;height:42px}.bqs-tile .pic .mix img{position:absolute;box-sizing:border-box;width:26px;height:26px;border-radius:50%;border:1.5px solid #d9a441;background:#4a3b2b;filter:none}.bqs-tile .mix img:nth-child(1){left:0;bottom:0}.bqs-tile .mix img:nth-child(2){left:9px;top:0}.bqs-tile .mix img:nth-child(3){right:0;bottom:0}
.bqs-see .see{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px}
@media(max-width:345px){.bqs-mon .nm{--nw:142px}.bqs>main{padding-inline:6px;gap:5px}.bqs-mon{flex-basis:174px}.bqs-mon .ops{gap:4px;bottom:4px}.mhqg.bqs .bqs-mon .ops .bqk-btn{height:46px}.bqs-nums b{font-size:16px}.bqs-nums .force b{font-size:19px}.bqs-exp{grid-template-columns:auto minmax(0,1fr) 92px;gap:0 7px;padding-left:8px}.bqs-exp .lv b{font-size:22px}.bqs-exp .bqk-lock.line>img{display:none}.mhqg.bqs .bqs-exp .bqk-btn{font-size:14px}.bqs .bqk-strip .nm>b{font-size:14px}.bqs .bqk-strip .st{gap:6px}.bqs .bqk-strip .pips{gap:1px}.bqs .bqk-strip .pips i{width:6px}.bqs .bqk-strip .ld{letter-spacing:-.05em}.bqs-tile small{letter-spacing:-.02em}}`;
const BQS_WIDE_CSS = `
.mhqg.bqs.bqs{display:grid;grid-template-columns:304px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);overflow:hidden}.mhqg.bqs.bqs>main{grid-column:1 / -1;grid-row:2;display:grid;grid-template-columns:minmax(0,.7fr) minmax(0,1fr);gap:0 10px;overflow:hidden;padding-block:5px calc(6px + var(--mh-sa-bottom,0px))}
.bqs-l{min-height:0;gap:5px}.bqs-mon{flex:1 1 0;min-height:0}.bqs-r{min-height:0;overflow-y:auto;gap:4px}.mhqg.bqs .bqs-mon .ops .bqk-btn{height:44px;min-height:44px}.bqs-mon .ops{gap:3px}
.bqs-r{justify-content:space-between}.mhqg.bqs .bqs-h{margin:0}.bqs-ts{gap:2px}.bqs .bqk-strip{min-height:46px;padding-block:1px 2px;grid-template-columns:auto 40px minmax(0,1fr)}.bqs .bqk-strip .ic{width:40px;height:40px}.bqs .bqk-strip .ld{display:none}.bqs .bqk-strip .nm{display:contents}.bqs .bqk-strip .nm>b{grid-area:1/1}.bqs .bqk-strip .bqk-roles{grid-area:2/2;justify-self:end;flex-wrap:nowrap}.bqs .bqk-strip .say{grid-area:2/1;font-size:11px;line-height:14px;align-self:center}.bqs-ex{padding-block:3px}.bqs-tile,.bqs-more .bqk-lock.line{height:48px;min-height:48px}.bqs-tile .pic{height:38px;overflow:hidden}.bqs-tile .mix{transform:scale(.88)}.bqs-more{grid-template-columns:1.05fr 1fr 1fr}.bqs-tile,.bqs-more .bqk-lock.line{padding-inline:4px 6px;grid-template-columns:40px minmax(0,1fr);gap:3px}.mhqg.bqs .bqs-more .bqk-btn{height:48px;min-height:48px;padding:0;font-size:13px}.bqs-tile b{font-size:13px;line-height:17px}

@media (orientation:landscape) and (max-height:345px),(orientation:portrait) and (max-width:345px){.mhqg.bqs.bqs{grid-template-columns:246px minmax(0,1fr)}.mhqg.bqs .mhqg-hd .mh-screen-head :is(h1,h2){font-size:14px!important;letter-spacing:-.05em}.mhqg.bqs .mhqg-who button{padding-inline:3px}
 .mhqg.bqs.bqs>main{grid-template-columns:minmax(0,.72fr) minmax(0,1fr);gap:0 7px;padding-inline:8px}.bqs-mon .mon,.bqs-mon .mon:has(img[data-wield]){inset:26px 20px 50px}.bqs-mon .nm{top:2px;max-width:100%}.bqs-mon .nm{--nw:180px}.bqs-mon .nm b{font-size:clamp(11px,calc(var(--nw)/var(--n)),14px);line-height:18px}.bqs-mon .nm [data-beat-quest-el] img{width:26px!important;height:26px!important}
 .bqs-mon .ops{left:3px;right:3px;bottom:2px;width:auto;grid-template-columns:1fr 1fr 1.35fr;gap:3px}.mhqg.bqs .bqs-mon .ops .bqk-btn{font-size:12px;letter-spacing:-.04em}.bqs-nums{padding:1px 0}.bqs-nums b,.bqs-nums .force b{font-size:15px;line-height:18px}.bqs-nums span{font-size:10px;line-height:12px}
 .bqs-exp{grid-template-columns:auto minmax(0,1fr) 62px;gap:0 6px;padding:1px 3px 1px 6px}.bqs-exp .lv b{font-size:20px;line-height:26px}.bqs-exp .lv span{font-size:11px}.bqs-exp .bar p{font-size:10px;letter-spacing:-.04em;gap:2px}.bqs-exp .bar p b{font-size:11px}.mhqg.bqs .bqs-exp .bqk-btn{height:46px;min-height:46px;font-size:13px}.bqs-exp :is(.ar,.lg){display:none}.bqs-exp .sm{display:inline}
 .bqs-r{gap:2px}.bqs .bqk-strip{min-height:39px;padding-block:1px;grid-template-columns:auto 34px minmax(0,1fr)}.bqs .bqk-strip .ic{width:34px;height:34px}.bqs .bqk-strip .st{display:none}.bqs .bqk-strip .nm{display:flex;grid-area:1/1/2/3;justify-content:space-between}.bqs .bqk-strip .say{grid-area:2/1/3/3;line-height:13px;white-space:nowrap;letter-spacing:-.03em}
 .bqs-ex{display:flex;gap:8px;padding:1px 10px;min-height:24px;box-sizing:border-box}.bqs-ex i{font-size:15px}.bqs-ex b{font-size:13px}.bqs-ex small{display:none}.bqs-h>b{font-size:13px;line-height:16px}.bqs-tile,.bqs-more .bqk-lock.line{height:44px;min-height:44px}.mhqg.bqs .bqs-more .bqk-btn{height:44px;min-height:44px;font-size:11px}.bqs-tile,.bqs-more .bqk-lock.line{grid-template-columns:minmax(0,1fr)}.bqs-tile .pic,.bqs-more .bqk-lock.line>img{display:none}.bqs-tile b,.bqs-more .bqk-lock.line b{font-size:12px;line-height:15px;text-align:center}.bqs-tile small,.bqs-more .bqk-lock.line small{font-size:10px;text-align:center}}`;
