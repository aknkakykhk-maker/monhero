// ── ビートクエスト: 装備の画面の「EX の帯・武器4本・武器を選ぶ窓」(社長 12/24・台帳 r1223-229〜241・315「この形で作る」) ──
// 出るのは、物語・修行の装備の画面で、新しい武器(mh_beat_quest_weapons_v3)を1本でも持っている時だけ(beatQuestArmsOn)。無ければ今までの画面のまま。
// 計算は 39-beat-quest-arm.jsx・39-beat-quest-ex.jsx、保存は beatQuestArmSet(80-screen-rhythm-quest.jsx)。枠と窓の形は 39-beat-quest-gear-ui.jsx の .mhqg-* を使う
// 札に出す役割のひとこと(全角7字まで。くわしい文は役割の表の say)
// 見比べの一覧で名前の下に出す、効果の短い字(社長 r1223-925: 話し言葉でなく「条件：数字」)。数字は武器の表(BEAT_QUEST_ARM_ROLES)から出す。横844の3列で1行に入る長さ(11px で93px)まで。防↓などは戦いの画面の印と同じ字
const beatQuestArmShort = (form) => {
  const R = beatQuestArmRoleOf(form); if (!R) return '';
  const p = (v) => `${Math.round(v * 100)}%`;
  return ({ sword: () => `強化：+${R.longBuff}ラウンド`, dagger: () => `弱体1つ：+${p(R.perWeak)}`, stick: () => `全員ガッツ：+${R.teamGuts}`, bell: () => `継続回復：${p(R.regen)}`, staff: () => `有利属性：+${p(R.elWeak)}`,
    bow: () => `防御無視：${p(R.pierce)}`, gauntlet: () => `かばう：${p(R.cover)}`, spear: () => `1手目：+${p(R.first)}`, flute: () => `回復${p(R.heal)}・復活`, axe: () => `敵の防↓：${p(R.defDown)}`, fan: () => `全員の防↑：${p(R.defUp)}`,
    whip: () => `敵の攻↓：${p(R.atkDown)}`, baton: () => `全員の攻↑：${p(R.atkUp)}`, claw: () => `クリ率：+${R.crit}`, hammer: () => `敵の次技：−${p(R.stagger)}`, katana: () => `強化消費：+${p(R.spendBuff)}`, chakram: () => `弱体：+${R.longWeak}ラウンド`,
    greatsword: () => `防↓の敵：+${p(R.vsDefDown)}`, tome: () => `次の被弾：−${p(R.wall)}`, scythe: () => `弱体消費：+${p(R.spendWeak)}` }[form] || (() => ''))();
};
const BQA_NAMES = Object.freeze(['メイン', 'サブ1', 'サブ2', 'サブ3']);
const beatQuestArmKindName = (w) => (w.form === 'baton' ? '指揮棒' : (BEAT_QUEST_WEAPON_FORM_BY_ID[w.form] || {}).name || '武器'); // 仲間の「タクト」とまぎれないように(r1223-257)
const beatQuestArmBest = (sp, w) => !!w && beatQuestWeaponFormsOf(sp).includes(w.form);
const beatQuestArmName = (w, sp = '') => (w ? beatQuestArmMoveName(sp, w.form, w.tier) : 'なし'); // sp … 持つ子(技の名前は、その子の技)

const BQA_CSS = `
.mhqg .bqa-ex{grid-column:1/-1;display:grid;grid-template-columns:64px minmax(0,1fr);align-items:center;gap:10px;min-height:76px;padding:8px 10px;background:#2a1c12;border:1px solid #8a6a35;box-shadow:0 3px 0 #120b06;color:#fff4d8;margin-bottom:6px}
.mhqg .bqa-ex .lead{display:flex;flex-direction:column;align-items:center;gap:4px}.mhqg .bqa-ex .lead button{min-height:44px;padding:0 6px;font-size:12px}
.mhqg .bqa-ex .tag{font-size:20px;font-weight:900;font-style:italic;text-align:center;color:#d8b56a;white-space:nowrap}
.mhqg .bqa-ex b{display:block;font-size:16px;font-weight:900;line-height:21px;overflow-wrap:anywhere}
.mhqg .bqa-ex p{margin:0;height:auto;font-size:11px;line-height:1.5;text-align:left;white-space:normal;overflow:visible;color:inherit;word-break:auto-phrase}
.mhqg .bqa-ex .need{color:#d8b56a}
.mhqg .bqa-ex.best{background:#f3e3bd;border:2px solid #f5b942;color:#2c1a0c}
.mhqg .bqa-ex.best .tag{color:#b3261e}
.mhqg .bqa-ex.best .up{color:#b3261e;font-weight:900}
.mhqg .mhqg-tile .bqa-fav{position:absolute;left:0;top:0;z-index:2;font-size:10px;line-height:15px;padding:0 4px;font-style:normal;font-weight:900;color:#fff;background:#b3261e;border-radius:0 0 8px 0}
.mhqg .mhqg-tile .bqa-star{position:absolute;left:2px;bottom:2px;z-index:2;font-size:10px;line-height:14px;padding:0 3px;font-style:normal;letter-spacing:-1px;color:#fcd34d;background:#0d0905d9;border-radius:8px}
.mhqg .mhqg-slots .bqa-shut .mhqg-tile{opacity:.75;border-bottom-style:dashed;display:grid;place-items:center}
.mhqg .mhqg-slots .bqa-shut .mhqg-tile::after{content:none}
.mhqg .mhqg-slots .bqa-shut .mhqg-tile svg{position:static;margin:0;width:26px;height:26px}
.mhqg .mhqg-slots .bqa-shut .pv{color:#c9b68c}
.mhqg .mhqg-slots.arms figure:is(.rN,:not([class*=r]))>p{color:#fff4d8}
.mhqg figure.bqa-shut p{color:#c9b68c}
.mhqg:has(>.mhqg-compare) .mhqg-slots .bqa-ex{display:none}
.mhqg .mhqg-hero .grow{position:absolute;right:8px;bottom:60px;z-index:3}
@media(max-height:699px){.mhqg .mhqg-hero .grow{right:64px;bottom:8px}.mhqg .mhqg-hero .grow em{display:none}.mhqg .mhqg-hero:not(:has(.go)) .grow{right:8px}}
.mhqg .mhqg-hero .grow em{font-style:normal}
.mhqg .bqa-list button{position:relative}
.mhqg .bqa-list .who{display:block;font-size:11px;color:#f0d9a8}
.mhqg .bqa-list .fav{display:inline-block;font-size:10px;line-height:15px;padding:0 4px;margin-left:4px;color:#fff;background:#b3261e;font-style:normal;border-radius:8px}
.mhqg .bqa-role{margin:0;padding:6px 8px;background:#f4deb4;font-size:13px;line-height:1.45;word-break:auto-phrase}
.mhqg .bqa-role b{font-weight:900}
.mhqg .mhqg-wwin:has(.bqa-role) .tools{padding-bottom:8px}
.mhqg .mhqg-wwin .mhqg-compare-guide[data-beat-quest-arm-move]{margin:0;padding:4px 8px 10px}
@media(max-width:340px){.mhqg .bqa-ex{grid-template-columns:52px minmax(0,1fr);gap:6px;padding:6px 8px;min-height:68px}.mhqg .bqa-ex b{font-size:13px;line-height:18px}}
@media(max-height:699px) and (orientation:portrait){.mhqg:has(>.mhqg-compare) .mhqg-slots.arms :is(.bqa-fav,.bqa-star,.pl){display:none}}`;
// 横の時だけ(縦横ボタンで回した横も同じ)。帯と2段の枠が、能力の帯の下に収まる大きさにする
const BQA_WIDE_CSS = `
.mhqg[data-beat-quest-gear=loadout] .mhqg-slots.arms{align-self:start;gap:3px 3px;padding-block:2px}
.mhqg[data-beat-quest-gear=loadout] .mhqg-slots.arms .mhqg-tile{width:min(100%,58px);height:58px;min-height:0;aspect-ratio:auto}
.mhqg .mhqg-slots.arms figcaption{line-height:12px;height:12px}.mhqg .mhqg-slots.arms p{margin-top:0;line-height:14px;height:14px}
.mhqg .mhqg-slots.arms .bqa-ex{min-height:0;padding:3px 10px;margin-bottom:2px}.mhqg .mhqg-slots.arms .bqa-ex b{font-size:14px;line-height:17px}.mhqg .mhqg-slots.arms .bqa-ex p{line-height:14px;height:auto}
.mhqg .mhqg-wwin:has(.bqa-role) .tools{padding-block:0 2px}.mhqg .mhqg-wwin .bqa-role{padding:3px 8px;line-height:1.35}
.mhqg .mhqg-slots.arms .bqa-ex{grid-template-columns:auto minmax(0,1fr)}.mhqg .mhqg-slots.arms .bqa-ex .lead{flex-direction:row;gap:8px}`;

// bag … 持ち物の一覧。得意の印の代わりに、持っている子の顔(holder)と新着の点を出す
const BeatQuestArmTile = ({ w, sp, on = false, bag = false, holder = null, isNew = false, onClick, ...rest }) => (
  <button type="button" {...rest} className={`mhqg-tile wpn r${w.rarity}${bag ? ' bag' : ''}`} aria-pressed={on} aria-label={`${beatQuestArmItemName(w)}「${beatQuestArmName(w, sp)}」`} onClick={onClick}>
    <BeatQuestWeaponArt w={w} />
    {!bag && beatQuestArmBest(sp, w) ? <i className="bqa-fav">得意</i> : null}
    {w.plus ? <i className="pl num">+{w.plus}</i> : null}
    {beatQuestArmStar(w) > 1 ? bag ? <i className="st num">★{beatQuestArmStar(w)}</i> : <i className="bqa-star">{'★'.repeat(beatQuestArmStar(w))}</i> : null}
    <i className="tr num">{beatQuestWeaponTierRoman(w)}</i>
    {w.lock ? BQG_LOCK : null}
    {holder ? <BeatQuestFace className="own" m={holder} size={32} /> : null}
    {isNew ? <i className="dot" /> : null}
  </button>
);
// 持ち物で武器を押した時の詳細(社長 r1226-315「窓が小さく字も細い」)。装備の画面と同じく絵を真ん中に置き、左右に育ち、下に技の札。持たせるのは装備の画面の枠から(防具・アクセの詳細と同じ)
const BeatQuestArmDetail = ({ st, w, wide = false, onClose, onGrow = null }) => {
  const k = Object.keys(st.armWield).find((x) => st.armWield[x].includes(w.uid)), m = k ? st.party.members.find((x) => beatQuestMemberKey(x) === k) : null, sp = m ? m.sp : '';
  const t = beatQuestArmTech(w, sp), star = beatQuestArmStar(w), u = typeof beatQuestUqOf === 'function' && beatQuestUqOf(w), good = beatQuestFieldParty(st.party, st.starter).members.filter((x) => beatQuestArmBest(x.sp, w));
  const cell = (label, v) => <div><span>{label}</span><b className="num">{v}</b></div>;
  return (
    <ModalSheet title="武器の詳細" onClose={onClose} dataProps={{ 'data-beat-quest-arm-detail': w.uid }}
      footer={<div className="bqa-dt-ft"><BeatQuestSubButton data-beat-quest-arm-detail-close onClick={onClose}>閉じる</BeatQuestSubButton>{onGrow ? <><BeatQuestSubButton data-beat-quest-arm-detail-lock aria-pressed={!!w.lock} onClick={() => void beatQuestArmLock(w.uid)}>{w.lock ? '鍵を外す' : '鍵をかける'}</BeatQuestSubButton><BeatQuestGoButton data-beat-quest-arm-detail-grow onClick={() => onGrow(w.uid)}>育てる ▶</BeatQuestGoButton></> : null}</div>}>
      <BeatQuestKitStyle /><style>{BQA_DETAIL_CSS}</style>
      <div className={`bqa-dt r${w.rarity}${wide ? ' wide' : ''}`}>
        <div className="top"><div className="col">{cell('装備ランク', beatQuestWeaponTierRoman(w))}{cell('重ねた星', `★${star}`)}</div>
          <span className="pic"><BeatQuestWeaponArt w={w} />{w.lock ? BQG_LOCK : null}</span>
          <div className="col">{cell('強化', `+${w.plus || 0}`)}{cell('攻撃', `+${Math.round((beatQuestArmAtkUp(w) - 1) * 100)}%`)}</div></div>
        <div className="tx"><h3 style={JA_WRAP_STYLE}>{jaWrap(beatQuestArmItemName(w))}</h3>
          <p>{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}・{beatQuestArmKindName(w)}・{k ? `${m ? m.name || beatQuestMonName(m.sp) : 'ほかの仲間'}が装備中` : '誰も持っていない'}</p>
          {t ? <BeatQuestTechCard T={{ ...beatQuestKitTech(t), name: beatQuestArmName(w, sp) }} label="使える技" from={sp ? '' : '持つモンスターで名前が変わる'} guts={beatQuestTechCost(t)} /> : null}
          {u ? <p className="more" style={JA_WRAP_STYLE}>{jaWrap(u.say)}</p> : null}
          {good.length ? <p className="good"><i>得意</i>{good.map((x) => x.name || beatQuestMonName(x.sp)).join('・')}が持つと、EX が真EX になる</p> : null}</div>
      </div>
    </ModalSheet>
  );
};
const BQA_DETAIL_CSS = `
.bqa-dt{--rc:#e8dcc4;display:grid;gap:8px;color:#fff4de}.bqa-dt.rU{--rc:#8ec5ff}.bqa-dt.rR{--rc:#d9a4ff}.bqa-dt.rL{--rc:#ffc46b}.bqa-dt p,.bqa-dt h3{margin:0}
.bqa-dt .top{display:grid;grid-template-columns:78px minmax(0,1fr) 78px;gap:8px}.bqa-dt .col{display:grid;gap:8px}.bqa-dt .col>div{display:grid;align-content:center;text-align:center;color:#302215;background:#d7b582 url("images/ui/beat-quest-battle/battle-party-cloth.png") center/cover}.bqa-dt .col span{font-size:12px;line-height:16px;font-weight:700}.bqa-dt .col b{font-size:22px;line-height:26px;font-weight:900}
.bqa-dt .pic{position:relative;height:176px;background:#17120c url("images/story-bg/bq_town_shop.jpg") center/cover;box-shadow:inset 0 0 0 100px #17120c99;border-bottom:4px solid var(--rc)}.bqa-dt .pic>:is(img,svg):not(.lk){position:absolute;inset:4%;width:92%;height:92%;object-fit:contain}.bqa-dt .pic .lk{position:absolute;right:6px;bottom:6px;width:22px;height:22px}
.bqa-dt .tx{min-width:0;display:grid;gap:7px;align-content:start}.bqa-dt h3{font:900 22px/28px var(--bq-serif,serif);color:var(--rc);text-align:center}.bqa-dt .tx>p{font-size:13px;line-height:19px;font-weight:700;text-align:center}
.bqa-dt .bqk-card{padding:8px 10px 10px}.bqa-dt .bqk-card .nm{gap:4px}.bqa-dt .bqk-card .nm>b{font-size:20px;line-height:25px}.bqa-dt .bqk-card .say{margin:6px 0;font-size:15px;line-height:21px}.bqa-dt .bqk-card .lb{font-size:12px}.bqa-dt .bqk-pw,.bqa-dt .bqk-card .gt{font-size:13px;line-height:18px}.bqa-dt .bqk-pw .pips i{width:13px;height:12px}.bqa-dt .bqk-card .nm .gt b{font-size:18px;line-height:18px}
.bqa-dt .tx>.more{padding:6px 10px;color:#2c1a0c;background:#f3e3bd;text-align:left}.bqa-dt .tx>.good i{margin-right:6px;padding:0 6px;font-style:normal;font-weight:900;color:#fff;background:#b3261e}
.bqa-dt.wide{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);gap:12px}.bqa-dt.wide .top{grid-template-columns:62px minmax(0,1fr) 62px;gap:5px}.bqa-dt.wide .pic{height:100%;min-height:132px}.bqa-dt.wide h3{font-size:18px;line-height:22px}.bqa-dt.wide .tx{gap:4px}.bqa-dt.wide .col b{font-size:18px;line-height:22px}
.bqa-dt-ft{display:flex;gap:8px;width:100%}.bqa-dt-ft .bqk-btn{flex:1 1 0}.bqa-dt-ft .bqk-btn.go{flex:1.5 1 0}
@media(max-width:340px){.bqa-dt .top{grid-template-columns:66px minmax(0,1fr) 66px;gap:5px}.bqa-dt .pic{height:140px}}`;
// 装備の枠の中に並べる: EX の帯(全幅)+ 武器の4枠
const BeatQuestArmSlots = ({ st, m, reach, pick, wide, onPick, onCombo }) => {
  const key = beatQuestMemberKey(m), open = beatQuestArmSlotsAt(reach), row = (Object.hasOwn(st.armWield, key) && st.armWield[key]) || [], X = beatQuestExOf(m.sp);
  const best = beatQuestArmsOf(st.armWield, st.arms, key, open).some((w) => beatQuestArmBest(m.sp, w));
  return (<>
    <style>{BQA_CSS + (wide ? BQA_WIDE_CSS : '') + BQG_FIT_CSS + (wide ? BQG_FIT_WIDE_CSS : '')}</style>
    {X ? <div className={`bqa-ex${best ? ' best' : ''}`} data-beat-quest-ex-band={best ? 'best' : 'base'}>
      <div className="lead"><span className="tag">{best ? '真EX' : 'EX'}</span>{onCombo ? <ChipButton data-beat-quest-combo-open onClick={onCombo}>合体技</ChipButton> : null}</div>
      <div><b>{X.name}</b><p style={JA_WRAP_STYLE}>{jaWrap(X.say)}</p>
        {best ? <p className="up" style={JA_WRAP_STYLE}>＋ {jaWrap(X.up)}</p> : <p className="need">{beatQuestWeaponFormsOf(m.sp).map((f) => BEAT_QUEST_WEAPON_FORM_BY_ID[f].name).join('・')}のどれかで 真EX</p>}</div>
    </div> : null}
    {BQA_NAMES.map((name, i) => {
      const w = row[i] ? st.arms.items.find((x) => x.uid === row[i]) : null, shut = i >= open;
      return (
        <figure key={name} className={`${w ? `wpn r${w.rarity}` : ''}${shut ? ' bqa-shut' : ''}`} data-beat-quest-arm-slot={i}>
          <figcaption>{name}</figcaption>
          {shut ? <span className="mhqg-tile empty shut" aria-label={`${name}は第${BEAT_QUEST_ARM_SLOT_AT[i]}話で開く`}>{BQG_LOCK}</span>
            : w ? <BeatQuestArmTile w={w} sp={m.sp} on={pick === `arm${i}`} onClick={() => onPick(`arm${i}`)} />
              : <button type="button" className="mhqg-tile empty" aria-pressed={pick === `arm${i}`} aria-label={`${name}を選ぶ`} onClick={() => onPick(`arm${i}`)} />}
          <p style={w && !shut ? bqgNameFit(beatQuestArmItemName(w)) : undefined}>{shut ? `第${BEAT_QUEST_ARM_SLOT_AT[i]}話` : w ? beatQuestArmItemName(w) : 'なし'}</p>
          <b className="pv" style={w && !shut ? JA_LABEL_STYLE : undefined}>{shut ? 'で開く' : w ? beatQuestNmCut(beatQuestArmName(w, m.sp)) : '自分の技'}</b>
        </figure>
      );
    })}
  </>);
};
// 武器を選ぶ窓: 候補 → 今と候補の見比べ → 持たせる。ほかの仲間が持つ武器は、だれが持っているかを出し、移すと書く
const BeatQuestArmWindow = ({ st, m, at, boxRef, wide, onClose, onDone, onGrow = null }) => {
  const [cand, setCand] = React.useState(undefined), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(false); // cand … undefined 選ぶ前 / null 外す / uid
  const key = beatQuestMemberKey(m), row = (Object.hasOwn(st.armWield, key) && st.armWield[key]) || [], find = (u) => (u ? st.arms.items.find((w) => w.uid === u) || null : null);
  const cur = find(row[at]), next = cand === undefined ? null : find(cand), diff = cand !== undefined && cand !== (cur ? cur.uid : null), order = Object.keys(BEAT_QUEST_ARM_GROW.rarity);
  // 縦では、見比べる表に替わると窓が伸びるので、下のボタンまで見える所へ画面を送る
  React.useEffect(() => { const el = boxRef && boxRef.current, box = el && el.parentElement; if (!wide && box && box.scrollHeight > box.clientHeight) box.scrollTop += el.getBoundingClientRect().top - box.getBoundingClientRect().top; }, [cand, wide]);
  const holder = (w) => { const k = Object.keys(st.armWield).find((x) => st.armWield[x].includes(w.uid)); if (!k) return ''; if (k === key) return BQA_NAMES[st.armWield[k].indexOf(w.uid)]; const x = st.party.members.find((y) => beatQuestMemberKey(y) === k); return x ? x.name || beatQuestMonName(x.sp) : 'ほかの仲間'; };
  const list = st.arms.items.slice().sort((a, b) => beatQuestArmBest(m.sp, b) - beatQuestArmBest(m.sp, a) || order.indexOf(b.rarity) - order.indexOf(a.rarity) || b.dup - a.dup || b.plus - a.plus);
  const T = (w) => (w ? beatQuestArmTech(w) : null), a = T(cur), b = T(next), rows = [['威力', 'power', 1], ['ガッツ', 'guts', -1], ['技のランク', 'rank', 0]];
  const full = (w) => (w ? `${beatQuestArmItemName(w)}${w.plus ? ` +${w.plus}` : ''}` : 'なし'), from = next ? holder(next) : '', move = !!from;
  const twin = !!next && typeof beatQuestUqClash === 'function' && beatQuestUqClash(st.armWield, st.arms, key, at, next.uid), no = !!next && (twin || !beatQuestArmCanUse(m.sp, next)); // この子は持てない(r1223-422)・専用武器は1体に1本
  const go = async () => { if (busy || no) return; setBusy(true); setBad(false); const ok = await beatQuestArmSet(key, at, cand); setBusy(false); if (ok) { setCand(undefined); if (onDone) onDone(); } else setBad(true); };
  return (
    <section ref={boxRef} className="mhqg-pick mhqg-compare mhqg-wwin" data-beat-quest-arm-window={at} aria-label="武器を見比べる">
      <div className="tools"><b>{BQA_NAMES[at]}の武器</b>{onGrow && cur ? <ChipButton data-beat-quest-farm-open="slot" onClick={() => onGrow(cur.uid)}>育てる</ChipButton> : null}<ChipButton onClick={onClose}>閉じる</ChipButton></div>
      <div className="mhqg-compare-scroll" ref={beatQuestMoreRef}>
        {diff ? null : <div className="mhqg-story-choices bqa-list" aria-label="武器の候補">
          {list.map((w) => <button key={w.uid} type="button" className={'r' + w.rarity} data-beat-quest-arm-candidate={w.uid} aria-pressed={(cand === undefined ? cur && cur.uid : cand) === w.uid} onClick={() => { setBad(false); setCand(w.uid); }}>
            <span className="art"><BeatQuestWeaponArt w={w} /></span>
            <span className="label"><b>{full(w)}</b><small>{beatQuestArmName(w, m.sp)}・{beatQuestArmKindName(w)}・{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}{'★'.repeat(beatQuestArmStar(w))}{beatQuestArmBest(m.sp, w) ? <i className="fav">得意</i> : null}</small><small className="who">{!beatQuestArmCanUse(m.sp, w) ? '装備できない' : holder(w) || beatQuestArmShort(w.form)}</small></span>
          </button>)}
        </div>}
        {diff ? <table className="mhqg-compare-table" aria-label="武器による技の変化">
          <colgroup><col /><col /><col /><col /></colgroup>
          <thead><tr><th scope="col">項目</th><th scope="col"><small>今</small><strong>{full(cur)}</strong></th><th scope="col"><small>候補</small><strong>{next ? full(next) : '外す'}</strong></th><th scope="col">差</th></tr></thead>
          <tbody><BeatQuestForceDiff rows={beatQuestForceDiffRows(st, key, no ? null : { ...beatQuestEquipOf(st, true), armWield: beatQuestArmEquip(st.armWield, st.arms, key, at, cand) })} />{rows.map(([label, k, good]) => { const d = a && b ? Math.round((b[k] - a[k]) * 10) / 10 : 0; return <tr key={k}><th scope="row">{label}</th><td>{a ? a[k] : '—'}</td><td>{b ? b[k] : '—'}</td><td className={!d || !good ? 'same' : d * good > 0 ? 'gain' : 'loss'}>{d ? `${d > 0 ? '+' : '−'}${Math.abs(d)}` : '—'}</td></tr>; })}</tbody>
        </table> : null}
        {(diff ? [['今', a, cur], ['候補', b, next]] : [['', a, cur]]).map(([label, t, x]) => { const u = typeof beatQuestUqOf === 'function' && beatQuestUqOf(x); return <p key={label || 'one'} className="bqa-role">{label ? `${label}: ` : ''}<b>{t ? t.say : '自分の技で戦う'}</b>{u ? <><br />{u.say}</> : null}</p>; })}
        {diff && move ? <p className="mhqg-compare-guide" data-beat-quest-arm-move>今は「{from}」が持っています。ここへ移します。</p> : null}
        {bad ? <p className="mhqg-compare-guide" role="alert">保存できませんでした。もう一度お試しください。</p> : null}
      </div>
      <div className="mhqg-compare-actions">
        {diff ? <><ChipButton data-beat-quest-arm-reselect onClick={() => setCand(undefined)}>選び直す</ChipButton><PlateButton data-beat-quest-arm-go disabled={busy || no} onClick={() => void go()}>{twin ? '専用は1本まで' : no ? '装備できない' : next ? '持たせる' : '武器を外す'}</PlateButton></>
          : cur ? <ChipButton data-beat-quest-arm-off onClick={() => setCand(null)}>外す</ChipButton> : null}
      </div>
    </section>
  );
};
