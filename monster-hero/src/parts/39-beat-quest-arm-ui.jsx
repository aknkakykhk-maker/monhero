// ── ビートクエスト: 武器(mh_beat_quest_open_weapons_v3)を、名前・技・札で見せる小さい部品 ──
// 装備の画面は 39-beat-quest-gear-board.jsx、詳細の窓は 39-beat-quest-item-ui.jsx。計算は 39-beat-quest-arm.jsx、保存は beatQuestArmSet(80-screen-rhythm-quest.jsx)
// 札に出す役割のひとこと(全角7字まで。くわしい文は役割の表の say)
// 見比べの一覧で名前の下に出す、効果の短い字(社長 r1223-925: 話し言葉でなく「条件：数字」)。数字は武器の表(BEAT_QUEST_ARM_ROLES)から出す。横844の3列で1行に入る長さ(11px で93px)まで。防↓などは戦いの画面の印と同じ字
const beatQuestArmShort = (form, sp = '', line = 1, w = null) => {
  if (w && w.uniq === 'island_spear') return '追撃→軽減→強化';
  if (BEAT_QUEST_ARM_ALL_ON && Object.hasOwn(BEAT_QUEST_ARM_ALL, String(sp))) return beatQuestArmTech({ uid: '', tier: 1, rarity: 'N', ...(w || {}), form, line }, sp).say; // 28体は、その種族の技の文
  const R = beatQuestArmRoleOf(form, sp, line); if (!R) return '';
  // 鏡は実物のレア度とランクで反射率が変わる。詳細と同じ技の数字を出す。
  if (R.reflect && w) return beatQuestArmTech(w, sp).say;
  if (R.reload || R.comboUp || R.reflect || R.lastStand) return R.say;
  const p = (v) => `${Math.round(v * 100)}%`;
  if (beatQuestArmLineOf({ form, line }, sp) > 1) { // 2つめ・3つめの系統は、持っている効果の1つめ
    const [id, say] = [['stagger', '敵の次技：−'], ['crit', 'クリ率：+'], ['cover', 'かばう：'], ['pierce', '防御無視：'], ['atkDown', '敵の攻↓：'], ['defDown', '敵の防↓：'], ['perWeak', '弱体1つ：+'], ['calm', 'ヘイト：−'], ['regen', '継続回復：'], ['wall', '次の被弾：−'], ['heal', '回復：'], ['atkUp', '全員の攻↑：'], ['defUp', '全員の防↑：'], ['drain', '吸収：']].find(([k]) => R[k]);
    return say + (id === 'crit' || id === 'calm' ? R[id] : p(R[id]));
  }
  return ({ sword: () => `強化：+${R.longBuff}ラウンド`, dagger: () => `弱体1つ：+${p(R.perWeak)}`, stick: () => `全員ガッツ：+${R.teamGuts}`, bell: () => `継続回復：${p(R.regen)}`, staff: () => `有利属性：+${p(R.elWeak)}`,
    bow: () => `防御無視：${p(R.pierce)}`, gauntlet: () => `かばう：${p(R.cover)}`, spear: () => `1手目：+${p(R.first)}`, flute: () => `回復${p(R.heal)}・復活`, axe: () => `敵の防↓：${p(R.defDown)}`, fan: () => `全員の防↑：${p(R.defUp)}`,
    whip: () => `敵の攻↓：${p(R.atkDown)}`, baton: () => `全員の攻↑：${p(R.atkUp)}`, claw: () => `クリ率：+${R.crit}`, hammer: () => `敵の次技：−${p(R.stagger)}`, katana: () => `強化消費：+${p(R.spendBuff)}`, chakram: () => `弱体：+${R.longWeak}ラウンド`,
    greatsword: () => `防↓の敵：+${p(R.vsDefDown)}`, tome: () => `次の被弾：−${p(R.wall)}`, scythe: () => `弱体消費：+${p(R.spendWeak)}` }[form] || (() => ''))();
};
const BQA_NAMES = Object.freeze(['メイン', 'サブ1', 'サブ2', 'サブ3']);
const beatQuestArmKindName = (w) => (w.form === 'baton' ? '指揮棒' : (BEAT_QUEST_WEAPON_FORM_BY_ID[w.form] || {}).name || '武器'); // 仲間の「タクト」とまぎれないように(r1223-257)
const beatQuestArmBest = (sp, w) => !!w && beatQuestWeaponFormsOf(sp).includes(w.form);
const beatQuestArmName = (w, sp = '') => (w ? beatQuestArmTech(w, sp).name : 'なし'); // sp … 持つ子(技の名前は、その子の技)

// 品だけを見せる所(戦利品・持ち物・育てる・作る)で「だれが持つと、何の技か」を出す。持っている子がいればその子だけ、いなければ隊で持てる子(得意な子が先)
const beatQuestArmUsersOf = (st, w) => {
  const field = beatQuestFieldParty(st.party, st.starter).members, key = Object.keys(st.armWield || {}).find((k) => st.armWield[k].includes(w.uid)), own = key && st.party.members.find((m) => beatQuestMemberKey(m) === key);
  return own ? [own] : field.filter((m) => beatQuestArmCanUse(m.sp, w)).sort((a, b) => beatQuestArmBest(b.sp, w) - beatQuestArmBest(a.sp, w));
};
// 1行の形(戦利品の札): 1番合う子の顔と、技の名前・働きのひとこと。持てる子がいない時は働きだけ
const BeatQuestArmTechLine = ({ w, style = null }) => {
  const m = beatQuestArmUsersOf(BEAT_QUEST_STORE.get(), w)[0], tech = m && beatQuestArmTech(w, m.sp), say = beatQuestPortLegend(w)?.say || (beatQuestArmBySp(tech) ? tech.say : beatQuestArmLineSay(m ? { form: w.form, line: beatQuestArmLineOf(w, m.sp) } : w));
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
    {list.length ? list.map((m) => <span key={beatQuestMemberKey(m)} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><BeatQuestFace m={m} size={24} style={bqaFaceStyle(24)} /><span style={JA_WRAP_STYLE}><b style={BQA_NB}>{beatQuestArmName(w, m.sp)}</b> <span style={BQA_NB}>{beatQuestArmTrial(m.sp) ? beatQuestArmTech(w, m.sp).say : beatQuestArmShort(w.form, m.sp, w.line, w)}</span></span></span>) : <span>今の隊では持てません（{beatQuestArmLineSay(w)}）</span>}
  </div>;
};

// 持ち物の一覧の武器の札。持っている仲間の顔(holder)・新着の点・何をする武器かの印(右下)。sp … その印を決めるモンスター
const BeatQuestArmTile = ({ w, sp, holder = null, isNew = false, dim = false, chk = false, onClick, ...rest }) => (
  <button type="button" {...rest} className={`mhqg-tile wpn r${w.rarity} bag${beatQuestArmCustom(w) ? ' cus' : ''}${dim ? ' dim' : ''}`} aria-label={`${beatQuestArmItemName(w)}「${beatQuestArmName(w, sp)}」`} onClick={onClick}>
    <ViewCss>{BQAD_MARK_CSS}</ViewCss><BeatQuestWeaponArt w={w} /><BeatQuestArmMarks w={w} />
    {w.plus ? <i className="pl num">+{w.plus}</i> : null}
    {w.dup ? <i className="st num">{beatQuestLimitMark(w)}</i> : null}
    {w.lock ? BQG_LOCK : null}
    {holder ? <BeatQuestFace className="own" m={holder} size={32} /> : null}
    <BeatQuestRoles bare list={beatQuestKitRoles(beatQuestArmTech(w, sp))} />
    {isNew ? <i className="dot" /> : null}
    {chk ? <i className="chk">✓</i> : null}
  </button>
);
