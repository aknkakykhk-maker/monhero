// ── ビートクエスト: 装備の画面の「EX の帯・武器4本・武器を選ぶ窓」(社長 12/24・台帳 r1223-229〜241・315「この形で作る」) ──
// 出るのは、物語・修行の装備の画面で、新しい武器(mh_beat_quest_weapons_v3)を1本でも持っている時だけ(beatQuestArmsOn)。無ければ今までの画面のまま。
// 計算は 39-beat-quest-arm.jsx・39-beat-quest-ex.jsx、保存は beatQuestArmSet(80-screen-rhythm-quest.jsx)。枠と窓の形は 39-beat-quest-gear-ui.jsx の .mhqg-* を使う
// 札に出す役割のひとこと(全角7字まで。くわしい文は役割の表の say)
// 見比べの一覧で名前の下に出す、効果の短い字(社長 r1223-925: 話し言葉でなく「条件：数字」)。数字は武器の表(BEAT_QUEST_ARM_ROLES)から出す。横844の3列で1行に入る長さ(11px で93px)まで。防↓などは戦いの画面の印と同じ字
const beatQuestArmShort = (form, sp = '', line = 1) => {
  const R = beatQuestArmRoleOf(form, sp, line); if (!R) return '';
  const p = (v) => `${Math.round(v * 100)}%`;
  if (beatQuestArmLineOf({ form, line }, sp) > 1) { // 2つめ・3つめの系統は、持っている効果の1つめ
    const [id, say] = [['stagger', '敵の次技：−'], ['crit', 'クリ率：+'], ['cover', 'かばう：'], ['pierce', '防御無視：'], ['atkDown', '敵の攻↓：'], ['defDown', '敵の防↓：'], ['perWeak', '弱体1つ：+'], ['calm', '狙われにくい'], ['regen', '継続回復：'], ['wall', '次の被弾：−'], ['heal', '回復：'], ['atkUp', '全員の攻↑：'], ['defUp', '全員の防↑：'], ['drain', '吸収：']].find(([k]) => R[k]);
    return id === 'calm' ? say : say + (id === 'crit' ? R[id] : p(R[id]));
  }
  return ({ sword: () => `強化：+${R.longBuff}ラウンド`, dagger: () => `弱体1つ：+${p(R.perWeak)}`, stick: () => `全員ガッツ：+${R.teamGuts}`, bell: () => `継続回復：${p(R.regen)}`, staff: () => `有利属性：+${p(R.elWeak)}`,
    bow: () => `防御無視：${p(R.pierce)}`, gauntlet: () => `かばう：${p(R.cover)}`, spear: () => `1手目：+${p(R.first)}`, flute: () => `回復${p(R.heal)}・復活`, axe: () => `敵の防↓：${p(R.defDown)}`, fan: () => `全員の防↑：${p(R.defUp)}`,
    whip: () => `敵の攻↓：${p(R.atkDown)}`, baton: () => `全員の攻↑：${p(R.atkUp)}`, claw: () => `クリ率：+${R.crit}`, hammer: () => `敵の次技：−${p(R.stagger)}`, katana: () => `強化消費：+${p(R.spendBuff)}`, chakram: () => `弱体：+${R.longWeak}ラウンド`,
    greatsword: () => `防↓の敵：+${p(R.vsDefDown)}`, tome: () => `次の被弾：−${p(R.wall)}`, scythe: () => `弱体消費：+${p(R.spendWeak)}` }[form] || (() => ''))();
};
const BQA_NAMES = Object.freeze(['メイン', 'サブ1', 'サブ2', 'サブ3']);
const beatQuestArmKindName = (w) => (w.form === 'baton' ? '指揮棒' : (BEAT_QUEST_WEAPON_FORM_BY_ID[w.form] || {}).name || '武器'); // 仲間の「タクト」とまぎれないように(r1223-257)
const beatQuestArmBest = (sp, w) => !!w && beatQuestWeaponFormsOf(sp).includes(w.form);
const beatQuestArmName = (w, sp = '') => (w ? beatQuestArmMoveName(sp, w.form, w.tier, beatQuestArmLineOf(w, sp)) : 'なし'); // sp … 持つ子(技の名前は、その子の技)

// 品だけを見せる所(戦利品・持ち物・育てる・作る)で「だれが持つと、何の技か」を出す。持っている子がいればその子だけ、いなければ隊で持てる子(得意な子が先)
const beatQuestArmUsersOf = (st, w) => {
  const field = beatQuestFieldParty(st.party, st.starter).members, key = Object.keys(st.armWield || {}).find((k) => st.armWield[k].includes(w.uid)), own = key && st.party.members.find((m) => beatQuestMemberKey(m) === key);
  return own ? [own] : field.filter((m) => beatQuestArmCanUse(m.sp, w)).sort((a, b) => beatQuestArmBest(b.sp, w) - beatQuestArmBest(a.sp, w));
};
// 1行の形(戦利品の札): 1番合う子の顔と、技の名前・働きのひとこと。持てる子がいない時は働きだけ
const BeatQuestArmTechLine = ({ w, style = null }) => {
  const m = beatQuestArmUsersOf(BEAT_QUEST_STORE.get(), w)[0], say = beatQuestArmLineSay(m ? { form: w.form, line: beatQuestArmLineOf(w, m.sp) } : w);
  return <small className="bqa-tl" data-beat-quest-arm-tech-line={w.uid} style={{ ...BQA_TL_STYLE, ...style }}>{m ? <BeatQuestFace m={m} size={18} style={bqaFaceStyle(18)} /> : null}<span style={JA_WRAP_STYLE}>{m ? <><span style={BQA_NB}>{beatQuestArmName(w, m.sp)}</span> </> : null}<span style={BQA_NB}>{say}</span></span></small>;
};
const BQA_NB = Object.freeze({ whiteSpace: 'nowrap' });
const BQA_TL_STYLE = Object.freeze({ display: 'flex', whiteSpace: 'normal', alignItems: 'center', justifySelf: 'start', gridColumn: '1/-1', gap: 4, fontSize: 11, lineHeight: 1.35, textAlign: 'left' });
const BQA_TL_STAGE = Object.freeze({ gridColumn: '1', fontSize: 12, lineHeight: '18px', whiteSpace: 'nowrap' }); // 育てる・作るの、品の名前の下
const bqaFaceStyle = (n) => ({ width: n, height: n, maxWidth: n, maxHeight: n, minWidth: 0, margin: 0, flex: 'none' }); // 札の中の絵の大きさの決まり(戦利品の絵は32pxなど)に負けないよう、じかに決める
// 並べる形(持ち物の詳細・育てる・作る): 持てる子ごとに1行。技の名前と効果
const BeatQuestArmTechRows = ({ st, w }) => {
  const list = beatQuestArmUsersOf(st, w);
  return <div className="bqa-tr" data-beat-quest-arm-tech-rows={list.length} style={{ display: 'grid', gap: 4, fontSize: 12, lineHeight: 1.4, textAlign: 'left' }}>
    {list.length ? list.map((m) => <span key={beatQuestMemberKey(m)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><BeatQuestFace m={m} size={24} style={bqaFaceStyle(24)} /><span style={JA_WRAP_STYLE}><b style={BQA_NB}>{beatQuestArmName(w, m.sp)}</b> <span style={BQA_NB}>{beatQuestArmShort(w.form, m.sp, w.line)}</span></span></span>) : <span>今の隊では持てません（{beatQuestArmLineSay(w)}）</span>}
  </div>;
};

const BQA_CSS = `
.mhqg .bqa-ex{grid-column:1/-1;display:grid;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:10px;min-height:76px;padding:8px 10px;background:#2a1c12;border:1px solid #8a6a35;box-shadow:0 3px 0 #120b06;color:#fff4d8;margin-bottom:6px}
.mhqg .bqa-ex .lead{display:flex;flex-direction:column;align-items:center;gap:4px}.mhqg .bqa-ex .lead button{min-height:44px;padding:0 6px;font-size:12px}
.mhqg .bqa-ex .tq{min-height:44px;padding:0 8px;font-size:12px;white-space:nowrap}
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
.mhqg :is(.bqa-list,.mhqg-compare-actions) .kp{display:inline-block}
.mhqg .bqa-role{margin:0;padding:6px 8px;background:#f4deb4;font-size:13px;line-height:1.45;word-break:auto-phrase}
.mhqg .bqa-role b{font-weight:900}
.mhqg .mhqg-wwin:has(.bqa-role) .tools{padding-bottom:8px}
.mhqg .mhqg-wwin .mhqg-compare-guide[data-beat-quest-arm-move]{margin:0;padding:4px 8px 10px}
@media(max-width:340px){.mhqg .bqa-ex{grid-template-columns:52px minmax(0,1fr) auto;gap:6px;padding:6px 8px;min-height:68px}.mhqg .bqa-ex b{font-size:13px;line-height:18px}}
@media(max-height:699px) and (orientation:portrait){.mhqg:has(>.mhqg-compare) .mhqg-slots.arms :is(.bqa-fav,.bqa-star,.pl){display:none}}`;
// 横の時だけ(縦横ボタンで回した横も同じ)。帯と2段の枠が、能力の帯の下に収まる大きさにする
const BQA_WIDE_CSS = `
.mhqg[data-beat-quest-gear=loadout] .mhqg-slots.arms{align-self:start;gap:3px 3px;padding-block:2px}
.mhqg[data-beat-quest-gear=loadout] .mhqg-slots.arms .mhqg-tile{width:min(100%,58px);height:58px;min-height:0;aspect-ratio:auto}
.mhqg .mhqg-slots.arms figcaption{line-height:12px;height:12px}.mhqg .mhqg-slots.arms p{margin-top:0;line-height:14px;height:14px}
.mhqg .mhqg-slots.arms .bqa-ex{min-height:0;padding:3px 10px;margin-bottom:2px}.mhqg .mhqg-slots.arms .bqa-ex b{font-size:14px;line-height:17px}.mhqg .mhqg-slots.arms .bqa-ex p{line-height:14px;height:auto}
/* 3列の札では、技の名前(9文字まで)を1行に置く */
.mhqg .bqa-list .tn{display:block;font-size:10px;white-space:nowrap}.mhqg .bqa-list .dt{display:none}
.mhqg .mhqg-wwin:has(.bqa-role) .tools{padding-block:0 2px}.mhqg .mhqg-wwin .bqa-role{padding:3px 8px;line-height:1.35}
.mhqg .mhqg-slots.arms .bqa-ex{grid-template-columns:auto minmax(0,1fr) auto}.mhqg .mhqg-slots.arms .bqa-ex .lead{flex-direction:row;gap:8px}`;

// bag … 持ち物の一覧。得意の印の代わりに、持っている子の顔(holder)と新着の点を出す
const BeatQuestArmTile = ({ w, sp, on = false, bag = false, holder = null, isNew = false, onClick, ...rest }) => (
  <button type="button" {...rest} className={`mhqg-tile wpn r${w.rarity}${bag ? ' bag' : ''}`} aria-pressed={on} aria-label={`${beatQuestArmItemName(w)}「${beatQuestArmName(w, sp)}」`} onClick={onClick}>
    <BeatQuestWeaponArt w={w} />
    {!bag && beatQuestArmBest(sp, w) ? <i className="bqa-fav">得意</i> : null}
    {w.plus ? <i className="pl num">+{w.plus}</i> : null}
    {beatQuestArmStar(w) > 1 ? bag ? <i className="st num">★{beatQuestArmStar(w)}</i> : <i className="bqa-star">{'★'.repeat(beatQuestArmStar(w))}</i> : null}
    {w.lock ? BQG_LOCK : null}
    {holder ? <BeatQuestFace className="own" m={holder} size={32} /> : null}
    {isNew ? <i className="dot" /> : null}
  </button>
);
// 持ち物で武器を押した時の詳細。持たせるのは装備の画面の枠から(防具・アクセの詳細と同じ)
const BeatQuestArmDetail = ({ st, w, onClose, onGrow = null }) => {
  const k = Object.keys(st.armWield).find((x) => st.armWield[x].includes(w.uid)), m = k ? st.party.members.find((x) => beatQuestMemberKey(x) === k) : null, sp = m ? m.sp : '';
  const t = beatQuestArmTech(w, sp), star = beatQuestArmStar(w), u = typeof beatQuestUqOf === 'function' && beatQuestUqOf(w);
  return (
    <ModalSheet title="武器の詳細" onClose={onClose} dataProps={{ 'data-beat-quest-arm-detail': w.uid }}
      footer={<div className="mhqg-d foot2"><ModalSheetButton back onClick={onClose}>閉じる</ModalSheetButton>{onGrow ? <ModalSheetButton kind="go" data-beat-quest-arm-detail-grow onClick={() => onGrow(w.uid)}>育てる</ModalSheetButton> : null}</div>}>
      <BeatQuestGearStyle /><style>{BQA_CSS}</style>
      <div className={`mhqg mhqg-d r${w.rarity}`} style={{ height: 'auto', background: 'none' }}>
        <div className="top">
          <BeatQuestArmTile w={{ ...w, lock: false }} sp="" bag />
          <div className="nm"><b>{beatQuestArmItemName(w)}</b><span>{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}・{beatQuestArmKindName(w)}{star > 1 ? `・★${star}` : ''}{w.plus ? `・+${w.plus}` : ''}</span><span>{k ? `${m ? m.name || beatQuestMonName(m.sp) : 'ほかの仲間'}が装備中` : '誰も持っていない'}</span></div>
          {onGrow ? <div className="ops"><ChipButton data-beat-quest-arm-detail-lock className={w.lock ? 'on' : ''} aria-pressed={!!w.lock} onClick={() => void beatQuestArmLock(w.uid)}>鍵</ChipButton></div> : null}
        </div>
        {t && !k ? <div className="fx"><p><i>技</i><span><BeatQuestArmTechRows st={st} w={w} />{u ? jaWrap(u.say) : null}</span></p></div> : t ? <div className="fx"><p><i>技</i><span>{beatQuestArmName(w, sp)}</span></p><p><i>力</i><span style={JA_WRAP_STYLE}>{jaWrap(t.say)}{u ? <><br />{jaWrap(u.say)}</> : null}</span></p></div> : null}
      </div>
    </ModalSheet>
  );
};
// 装備の枠の中に並べる: EX の帯(全幅)+ 武器の4枠
const BeatQuestArmSlots = ({ st, m, reach, pick, wide, onPick, onCombo, onTech = null }) => {
  const key = beatQuestMemberKey(m), open = beatQuestArmSlotsAt(reach), row = (Object.hasOwn(st.armWield, key) && st.armWield[key]) || [], X = beatQuestExOf(m.sp);
  const best = beatQuestArmsOf(st.armWield, st.arms, key, open).some((w) => beatQuestArmBest(m.sp, w));
  return (<>
    <style>{BQA_CSS + (wide ? BQA_WIDE_CSS : '') + BQG_FIT_CSS + (wide ? BQG_FIT_WIDE_CSS : '')}</style>
    {X ? <div className={`bqa-ex${best ? ' best' : ''}`} data-beat-quest-ex-band={best ? 'best' : 'base'}>
      <div className="lead"><span className="tag">{best ? '真EX' : 'EX'}</span>{onCombo ? <ChipButton data-beat-quest-combo-open onClick={onCombo}>合体技</ChipButton> : null}</div>
      <div><b>{X.name}</b><p style={JA_WRAP_STYLE}>{jaWrap(X.say)}</p>
        {best ? <p className="up" style={JA_WRAP_STYLE}>＋ {jaWrap(X.up)}</p> : <p className="need">{beatQuestWeaponFormsOf(m.sp).map((f) => BEAT_QUEST_WEAPON_FORM_BY_ID[f].name).join('・')}のどれかで 真EX</p>}</div>
      {onTech ? <ChipButton className="tq" data-beat-quest-gear-tech-set onClick={onTech}>技セット</ChipButton> : null}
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
  const T = (w) => (w ? beatQuestArmTech(w, m.sp) : null), a = T(cur), b = T(next), rows = [['威力', 'power', 1], ['ガッツ', 'guts', -1], ['技のランク', 'rank', 0]];
  const full = (w) => (w ? `${beatQuestArmItemName(w)}${w.plus ? ` +${w.plus}` : ''}` : 'なし'), from = next ? holder(next) : '', move = !!from;
  const same = (w) => beatQuestArmTwinAt(st.armWield, st.arms, key, m.sp, at, w.uid) >= 0, dup = !!next && same(next); // 同じ種類・同じ系統の武器は1体に1本(同じ名前の技を並べない)
  const twin = !!next && typeof beatQuestUqClash === 'function' && beatQuestUqClash(st.armWield, st.arms, key, at, next.uid), no = !!next && (twin || dup || !beatQuestArmCanUse(m.sp, next)); // この子は持てない(r1223-422)・専用武器は1体に1本
  const go = async () => { if (busy || no) return; setBusy(true); setBad(false); const ok = await beatQuestArmSet(key, at, cand); setBusy(false); if (ok) { setCand(undefined); if (onDone) onDone(); } else setBad(true); };
  return (
    <section ref={boxRef} className="mhqg-pick mhqg-compare mhqg-wwin" data-beat-quest-arm-window={at} aria-label="武器を見比べる">
      <div className="tools"><b>{BQA_NAMES[at]}の武器</b>{onGrow && cur ? <ChipButton data-beat-quest-farm-open="slot" onClick={() => onGrow(cur.uid)}>育てる</ChipButton> : null}<ChipButton onClick={onClose}>閉じる</ChipButton></div>
      <div className="mhqg-compare-scroll" ref={beatQuestMoreRef}>
        {diff ? null : <div className="mhqg-story-choices bqa-list" aria-label="武器の候補">
          {list.map((w) => <button key={w.uid} type="button" className={'r' + w.rarity} data-beat-quest-arm-candidate={w.uid} aria-pressed={(cand === undefined ? cur && cur.uid : cand) === w.uid} onClick={() => { setBad(false); setCand(w.uid); }}>
            <span className="art"><BeatQuestWeaponArt w={w} /></span>
            <span className="label"><b>{full(w)}</b><small>{beatQuestArmCanUse(m.sp, w) ? <span className="kp tn">{beatQuestArmName(w, m.sp)}<span className="dt">・</span></span> : null}<span className="kp">{beatQuestArmKindName(w)}・</span><span className="kp">{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}{'★'.repeat(beatQuestArmStar(w))}</span>{beatQuestArmBest(m.sp, w) ? <i className="fav">得意</i> : null}</small><small className="who">{!beatQuestArmCanUse(m.sp, w) ? '装備できない' : <>{holder(w) ? <span className="kp">{holder(w)}・</span> : null}<span className="kp">{beatQuestArmShort(w.form, m.sp, w.line)}</span></>}</small></span>
          </button>)}
        </div>}
        {diff ? <table className="mhqg-compare-table" aria-label="武器による技の変化">
          <colgroup><col /><col /><col /><col /></colgroup>
          <thead><tr><th scope="col">項目</th><th scope="col"><small>今</small><strong>{full(cur)}</strong></th><th scope="col"><small>候補</small><strong>{next ? full(next) : '外す'}</strong></th><th scope="col">差</th></tr></thead>
          <tbody><BeatQuestForceDiff rows={beatQuestForceDiffRows(st, key, no ? null : { ...beatQuestEquipOf(st, true), armWield: beatQuestArmEquip(st.armWield, st.arms, key, at, cand) })} />{rows.map(([label, k, good]) => { const v = (t) => (k === 'power' ? beatQuestPowText(t) : t ? t[k] : '—'), d = a && b ? Math.round(b[k]) - Math.round(a[k]) : 0; return <tr key={k}><th scope="row">{label}</th><td>{v(a)}</td><td>{v(b)}</td><td className={!d || !good ? 'same' : d * good > 0 ? 'gain' : 'loss'}>{d ? `${d > 0 ? '+' : '−'}${Math.abs(d)}` : '—'}</td></tr>; })}</tbody>
        </table> : null}
        {(diff ? [['今', a, cur], ['候補', b, next]] : [['', a, cur]]).map(([label, t, x]) => { const u = typeof beatQuestUqOf === 'function' && beatQuestUqOf(x); return <p key={label || 'one'} className="bqa-role">{label ? `${label}: ` : ''}{t ? <span style={BQA_NB}>「{t.name}」</span> : null}<b>{t ? t.say : '自分の技で戦う'}</b>{u ? <><br />{u.say}</> : null}</p>; })}
        {diff && move ? <p className="mhqg-compare-guide" data-beat-quest-arm-move>今は「{from}」が持っています。ここへ移します。</p> : null}
        {bad ? <p className="mhqg-compare-guide" role="alert">保存できませんでした。もう一度お試しください。</p> : null}
      </div>
      <div className="mhqg-compare-actions">
        {diff ? <><ChipButton data-beat-quest-arm-reselect onClick={() => setCand(undefined)}>選び直す</ChipButton><PlateButton data-beat-quest-arm-go disabled={busy || no} onClick={() => void go()}>{twin ? '専用は1本まで' : dup ? <><span className="kp">同じ技は</span><span className="kp">1本まで</span></> : no ? '装備できない' : next ? '持たせる' : '武器を外す'}</PlateButton></>
          : cur ? <ChipButton data-beat-quest-arm-off onClick={() => setCand(null)}>外す</ChipButton> : null}
      </div>
    </section>
  );
};
