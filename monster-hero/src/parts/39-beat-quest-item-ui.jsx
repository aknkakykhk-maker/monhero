// ── ビートクエスト: 持ち物で押した物の詳細の窓(武器・防具・アクセ)。技セットの窓・装備の画面と同じ紙と印で見せる(社長 r1226-393「この形で作り込む」) ──
//   持たせる・付けるのは装備の画面の枠から。ここでするのは、読む・鍵・分解・育てる(強化)へ進む事だけ
// 防具・アクセの効き目を、短い文の並びにする(強化・刻印こみの数字)。同じ能力を2回書かない
const BQG_FLAT_PCT = Object.freeze({ atkFlat: 'atk', hpFlat: 'hp', defFlat: 'guardUp' }); // 決まった数で増える物と、割合で増える物。同じ能力は1行にまとめる
const beatQuestGearFxNow = (it, farm) => (beatQuestGcOn() && beatQuestGcKind(it) ? beatQuestGcShowFx(it, farm) : beatGearBattleFx(it));
const beatQuestGearSays = (it, farm) => {
  if (!it) return []; const fx = beatQuestGearFxNow(it, farm), pv = beatGearPassiveOf(it), out = [], put = new Set();
  for (const [k, label] of BQG_FLAT_FX) if (bqgFlatVal(fx[k])) { const p = BQG_FLAT_PCT[k], same = p && fx[p]; if (same) put.add(p); out.push(`${label.replace('最大', '')} ${bqgFlatText(bqgFlatVal(fx[k]))}${same ? ` / ${bqgFxVal(p, fx[p])}` : ''}`); }
  const aims = [...BQG_NUM_FX, ['tapUp', 'タップ'], ['hateBias', 'ヘイト']].filter(([k]) => fx[k]); for (const [k, t] of aims) if (!put.has(k)) out.push(bqgFxText(k, fx[k], t));
  if (fx.healer && beatQuestGcOn()) out.push(beatQuestGcHealSay());
  else if (pv) { const rest = bqgStatCaption(pv.text).replace(/[-－](?=\d)/g, '−').split('・').filter((x) => { const s = /^(.+?)\s*[+−]\s*\d+(?:\.\d+)?%$/.exec(x); return !s || !aims.some(([, t]) => t === s[1].trim()); }); out.push(...rest); }
  return out.map((x) => x.replace(/([+−])(?=\d)/g, '$1\u2060').replace(' / ', '\u00a0/\u00a0').replace(/^(\S{2,4}) (?=[+−])/, '$1\u00a0')); // 「+」と数の間で折らない
};
// 枠の下に出す、いちばん短い1つ(割合の効果が先。無ければ決まった数)
const beatQuestGearShort = (it, farm) => { const fx = beatQuestGearFxNow(it, farm), a = BQG_NUM_FX.find(([k]) => fx[k] > 0); return a ? bqgFxText(a[0], fx[a[0]], a[1]).replace('の成績 ', '成績').replace('のダメージ ', ' ') : (beatQuestGearSays(it, farm)[0] || ''); };
const BeatQuestItemSheet = ({ title, data, r, art, rank = '', plus = 0, mark = '', lock = false, name, meta, m = null, holder, ops = null, go = null, onClose, children }) => (
  <ModalSheet title={title} onClose={onClose} dataProps={{ 'data-bq-adventure-sheet': 'item', ...data }} footer={<><ModalSheetButton back onClick={onClose}>閉じる</ModalSheetButton>{go}</>}>
    <ViewCss>{BEAT_QUEST_ADVENTURE_SHEET_CSS + BQDT_CSS}</ViewCss><BeatQuestKitStyle />
    <div className={`bqdt bqk-paper r${r}`}>
      <div className="top"><span className="pic">{art}{plus ? <i className="pl num">+{plus}</i> : null}{mark ? <i className="st num">{mark}</i> : null}{rank ? <i className="tr num">{rank}</i> : null}{lock ? BQG_LOCK : null}</span>
        <div className="tx nm"><b>{name}</b><p>{meta.map((x) => <span key={x}>{x}</span>)}</p><p className="who">{m ? <BeatQuestFace m={m} size={28} /> : null}<span>{holder}</span></p></div></div>
      <div className="body">{children}</div>
      {ops ? <div className="ops">{ops}</div> : null}
    </div>
  </ModalSheet>
);
// 武器
const BeatQuestArmDetail = ({ st, w, onClose, onGrow = null }) => {
  const k = Object.keys(st.armWield).find((x) => st.armWield[x].includes(w.uid)), m = k ? st.party.members.find((x) => beatQuestMemberKey(x) === k) : null, u = typeof beatQuestUqOf === 'function' && beatQuestUqOf(w);
  const used = beatQuestSlotWornText(st, 'arms', w.uid), [look, setLook] = React.useState('');
  const field = beatQuestFieldParty(st.party, st.starter), equip = beatQuestEquipOf(st, true), users = beatQuestArmUsersOf(st, w);
  if (look) return <BeatQuestArmLook w={w} mode={look} onEnd={() => setLook('')} />;
  return (
    <BeatQuestItemSheet title="武器の詳細" data={{ 'data-beat-quest-arm-detail': w.uid }} onClose={onClose} r={w.rarity} art={<BeatQuestWeaponArt w={w} />} plus={w.plus} mark={beatQuestLimitMark(w)} lock={w.lock} name={beatQuestArmItemName(w)}
      meta={[BEAT_QUEST_RARITY_BY_ID[w.rarity].name, beatQuestArmKindName(w), ...(w.nick ? [beatQuestArmBaseName(w)] : [])]} m={m} holder={used || (k ? `${m ? m.name || beatQuestMonName(m.sp) : 'ほかの仲間'}が装備中` : '誰も持っていない')}
      ops={onGrow ? <><BeatQuestKitSub data-beat-quest-arm-detail-lock aria-pressed={!!w.lock} onClick={() => void beatQuestArmLock(w.uid)}>{w.lock ? '鍵を外す' : '鍵をかける'}</BeatQuestKitSub><BeatQuestKitSub data-beat-quest-arm-detail-name onClick={() => setLook('name')}>名前</BeatQuestKitSub><BeatQuestKitSub data-beat-quest-arm-detail-dye onClick={() => setLook('dye')}>染める</BeatQuestKitSub></> : null}
      go={onGrow ? <ModalSheetButton kind="go" data-beat-quest-arm-detail-grow onClick={() => onGrow(w.uid)}>育てる</ModalSheetButton> : null}>
      <h4>能力</h4><p data-beat-quest-arm-stat style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 16px', margin: 0, fontSize: 16, fontWeight: 900, lineHeight: 1.3 }}>{beatQuestArmStatText(w).map((x) => <span key={x} style={{ whiteSpace: 'nowrap' }}>{x}</span>)}</p>
      <h4>{k ? '使える技' : '持たせると使える技'}</h4>
      <div className="ts" data-beat-quest-arm-tech-rows={users.length}>
        {users.length ? users.flatMap((x) => beatQuestArmTechs(w, x.sp).map((t) => { const i = field.members.indexOf(x), T = beatQuestKitTechNow(i >= 0 ? beatQuestArmTechSet(field, equip, i) : null, t); return (
          <div key={beatQuestMemberKey(x) + t.id} className="t"><BeatQuestFace m={x} size={40} /><div><p className="nm"><b>{T.name}</b><BeatQuestRoles list={T.roles} />{beatQuestArmBest(x.sp, w) ? <i className="fav">得意</i> : null}</p><p className="say" style={JA_WRAP_STYLE}>{jaWrap(T.say)}</p><p className="nu"><BeatQuestPower T={T} /><span>ガッツ <b>{T.guts}</b></span></p></div></div>); }))
          : <p className="say" style={JA_WRAP_STYLE}>{jaWrap(`今の隊では持てない。${beatQuestArmLineSay(w)}`)}</p>}
      </div>
      {beatQuestAiOn() && beatQuestArmInscOf(w).length ? <><h4>刻印</h4>{beatQuestArmInscOf(w).map((x) => <p key={x.id} className="say" data-beat-quest-arm-insc-line={x.id} style={JA_WRAP_STYLE}><b>{beatQuestAiName(x.id)}</b>　{jaWrap(beatQuestAiSay(x))}</p>)}</> : null}
      {u ? <><h4>この武器だけの力</h4><p className="say" style={JA_WRAP_STYLE}>{jaWrap(u.say)}</p></> : null}
    </BeatQuestItemSheet>
  );
};
// 防具・アクセ(物語・修行)。今週のボスの装備は 39-beat-quest-gear-ui.jsx の BeatQuestGearDetail の前からの窓
const BeatQuestStoryGearDetail = ({ st, it: raw, kind, owner, onClose, onForge = null, forgeName }) => {
  const used = beatQuestSlotWornText(st, 'gear', raw.uid);
  const it = { ...raw, from: 'quest' }, [sure, setSure] = React.useState(false), b = BEAT_QUEST_GEAR_BY_ID[it.base], r = bqgRealRarity(it), rank = bqgArmorRoman(it), says = beatQuestGearSays(it, st.farm), insc = (it.insc || []).filter((x) => BEAT_QUEST_INSC_BY_ID[x.id]), set = b.set ? BEAT_QUEST_SET_BY_ID[b.set] : null;
  return (
    <BeatQuestItemSheet title="装備の詳細" data={{ 'data-beat-quest-gear-detail': b.id }} onClose={onClose} r={r} art={<BeatQuestItemArt baseId={b.id} rank={bqgRank(it)} />} rank={rank} plus={it.plus} mark={beatQuestLimitMark(it)} lock={it.lock} name={beatQuestItemName(it)}
      meta={[BEAT_QUEST_RARITY_BY_ID[r].name, kind, ...(rank ? [`装備ランク ${rank}`] : []), ...(it.dup ? [`${it.dup}凸`] : []), ...(it.lb ? ['刻印の枠+1'] : [])]} m={owner} holder={used || (owner ? `${owner.name || beatQuestMonName(owner.sp)}が装備中` : '誰も付けていない')}
      ops={<><BeatQuestKitSub data-beat-quest-gear-lock aria-pressed={!!it.lock} onClick={() => void beatQuestSetGearLock(it.uid, !it.lock)}>{it.lock ? '鍵を外す' : '鍵をかける'}</BeatQuestKitSub>
        <BeatQuestKitSub data-beat-quest-gear-discard disabled={!!used || !!owner || !!it.lock} onClick={() => { if (!sure) { setSure(true); return; } void beatQuestDiscardGear(it.uid); onClose(); }}>{sure ? '本当に分解' : '分解'}</BeatQuestKitSub></>}
      go={onForge ? <ModalSheetButton kind="go" data-beat-quest-gear-forge-open onClick={() => { onClose(); onForge(it.uid); }}>{forgeName}</ModalSheetButton> : null}>
      <h4>効果</h4><ul>{(says.length ? says : ['能力だけが上がる']).map((x) => <li key={x} style={JA_WRAP_STYLE}>{jaWrap(x)}</li>)}</ul>
      {insc.length ? <div data-beat-quest-gear-insc><h4>刻印(効果に入っている)</h4><ul>{insc.map((x, i) => <li key={i}>{bqgInscFx(x, it)}</li>)}</ul></div> : null}
      {set ? <div data-beat-quest-gear-set-row={set.id}><h4>{set.name}</h4><ul><li>2つ {bqgStatCaption(set.twoShort)}</li><li>3つ {bqgStatCaption(set.threeShort)}</li></ul></div> : null}
    </BeatQuestItemSheet>
  );
};
const BQDT_CSS = `
.bqdt{display:flex;flex-direction:column;gap:8px;color:#2c1a0c;--rc:#8a7a5c}.bqdt.rU{--rc:#2b6cb0}.bqdt.rR{--rc:#7a3fb0}.bqdt.rL{--rc:#b35a00}.bqdt :is(p,ul,h4){margin:0;padding:0;list-style:none}.bqdt i{font-style:normal}
.bqdt .top{display:grid;grid-template-columns:92px minmax(0,1fr);gap:12px;align-items:center}.bqdt .pic{position:relative;display:block;height:92px;background:#1b130c;border-bottom:4px solid var(--rc);overflow:hidden}.bqdt .pic>:is(img,canvas,svg:not([class*=lock])){position:absolute;left:8%;top:5%;width:84%;height:86%;object-fit:contain}
.bqdt .pic i{position:absolute;font-weight:900;color:#fff;background:#000b;border-radius:8px}.bqdt .pic .pl{right:2px;top:2px;padding:0 5px;font-size:13px;line-height:18px}.bqdt .pic .tr{right:2px;bottom:2px;padding:0 6px;font-size:13px;line-height:18px;color:#ffe08a}.bqdt .pic .st{left:0;right:0;bottom:2px;background:none;font-size:14px;line-height:16px;text-align:center;letter-spacing:-1px;color:#ffe08a;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 1px #000}.bqdt .pic>svg:last-child:not(:first-child){position:absolute;left:4px;bottom:4px;right:auto;top:auto;width:18px;height:18px;color:#ffe08a}
.bqdt .top .tx>b{display:block;font:900 19px/25px var(--bq-serif,serif);color:var(--rc);overflow-wrap:anywhere}.bqdt .top p{font-size:12px;line-height:18px;font-weight:700;color:#5a452c}.bqdt .top p>span{display:inline-block;margin-right:10px;white-space:nowrap}.bqdt .top .who>span{white-space:normal;word-break:auto-phrase}.bqdt .top .who{display:flex;align-items:center;gap:6px;min-height:28px;font-size:13px;color:#2c1a0c}.bqdt .top .who img{width:28px;height:28px;flex:none;border-radius:50%;object-fit:cover;background:#4a3b2b}
.bqdt h4{font-size:12px;line-height:18px;font-weight:900;color:#6a5336;border-bottom:1px solid #aa906c}.bqdt .body{display:grid;gap:6px;align-content:start}.bqdt li{padding:3px 0;font-size:15px;line-height:21px;font-weight:900}.bqdt .say{font-size:13px;line-height:18px;font-weight:900}
.bqdt .t{display:grid;grid-template-columns:40px minmax(0,1fr);gap:8px;align-items:center;padding:5px 0}.bqdt .t+.t{border-top:1px solid #aa906c80}.bqdt .t>img{width:40px;height:40px;object-fit:contain}.bqdt .t .nm{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px}.bqdt .t .nm b{font-size:16px;line-height:22px;font-weight:900}.bqdt .t .fav{padding:0 5px;font-size:11px;line-height:16px;font-weight:900;color:#fff;background:#b3261e}.bqdt .t .nu{display:flex;align-items:center;gap:14px;font-size:11px;line-height:17px;font-weight:700}.bqdt .t .nu b{font-size:14px;font-weight:900}
.bqdt .ops{display:grid;grid-template-columns:repeat(auto-fit,minmax(84px,1fr));gap:8px}[data-bq-adventure-sheet] .bqdt .ops .mhg-plate.mhg-plate.mhg-plate.bqk-btn{width:100%;height:46px;min-height:46px;padding:0;font-size:14px;color:#fff0d7}
@container bqSheet (max-width:350px){.bqdt .top{grid-template-columns:76px minmax(0,1fr);gap:8px}.bqdt .pic{height:76px}.bqdt .top .tx>b{font-size:17px;line-height:22px}.bqdt .t .nm b{font-size:15px}}
@container bqSheet (min-aspect-ratio:1/1){[data-bq-adventure-sheet=item] .mh-msheet-box{max-width:680px}.bqdt{display:grid;grid-template-columns:minmax(0,.9fr) minmax(0,1fr);grid-template-rows:auto 1fr;gap:8px 14px}.bqdt .top{grid-area:1/1}.bqdt .ops{grid-area:2/1;align-self:end}.bqdt .body{grid-area:1/2/3/3}}`;
