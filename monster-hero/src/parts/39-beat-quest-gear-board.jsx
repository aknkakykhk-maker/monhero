// ── ビートクエストの装備の画面(社長 r1226-254・259・261・284・決め 292 絵が真ん中・293 選ぶ一覧は1行ずつ・294 金の錠前) ──
//   出るのは、物語・修行で新しい武器を持っている時(beatQuestArmsOn)。それ以外の時は 39-beat-quest-gear-ui.jsx の今までの画面
//   計算と保存は今の物をそのまま使う(beatQuestForceRows・beatQuestStoryEquipChange・beatQuestArmSet・BEAT_QUEST_STORE.equipStory)。ここは見せ方だけ
//   差の印・説明の札・見比べ・錠前・ボタンは共通の部品(39-beat-quest-kit.jsx)
// 今との差の1つ分 { label, now, next, d, good }。good … 1 は増えると良い・-1 は減ると良い
const bqgbRow = (label, now, next, good = 1) => ({ label, now, next, d: Math.round((next - now) * 10) / 10, good });
const BeatQuestGearBoard = ({ st, m, story, stats, mine, gc, gcByUid, storyLayout, baseGear, party, who, onBack, pick, setPick, onView, onBag, bagN, weekly = null, want }) => { // want … 開いた時に選んでおく物の uid(作った物の「身につける」から)
  const wide = useBqgWide(), key = beatQuestMemberKey(m), lv = beatQuestMemberStats(m).lv, reach = beatQuestArmReach(story), open = beatQuestArmSlotsAt(reach);
  const row = (Object.hasOwn(st.armWield, key) && st.armWield[key]) || [], arm = (u) => (u ? st.arms.items.find((w) => w.uid === u) || null : null);
  const slots = [...BQA_NAMES.map((name, i) => ({ id: `arm${i}`, name, at: i, shut: i >= open, w: i < open ? arm(row[i]) : null })),
    { id: 'armor', name: '防具', k: 'armor' }, ...[0, 1, 2].map((i) => ({ id: `acc${i}`, name: `アクセ${i + 1}`, k: i }))].map((s) => (s.k === undefined ? s : { ...s, it: gcByUid.get(mine[s.id]) || null }));
  // 空の枠(2026-12-29 社長「なにもついてないのにもちきとかもんたとか出るの何？」): 技の名前を武器のように出さず、枠そのものを「＋ 武器を選ぶ」のボタンにする。
  //   選べる物を1つも持っていない枠は、空の一覧を開かず、下の紙で「戦利品で手に入ります」と言う
  const kindOf = (s) => (s.at !== undefined ? '武器' : s.k === 'armor' ? '防具' : 'アクセ'), ownAny = (s) => (s.at !== undefined ? st.arms.items.length > 0 : (gc.gear.items || []).some((it) => beatQuestStoryEquipKind(it) === (s.k === 'armor' ? 'armor' : 'acc')));
  const cur = slots.find((s) => s.id === pick) || null, isArm = !!cur && cur.at !== undefined, now = cur ? (isArm ? cur.w : cur.it) : null;
  const [cand, setCand] = React.useState(undefined), [foc, setFoc] = React.useState('arm0'), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState('');
  const nameOf = (x) => (!x ? 'なし' : `${x.form ? beatQuestFxRarityName(x) + ' ' + beatQuestArmItemName(x) : x.from === 'dungeon' ? (beatGearBaseOf(x) || {}).name || '装備' : beatQuestItemName(x)}${x.plus ? ` +${x.plus}` : ''}`);
  const ownerOf = (uid) => {
    if (isArm) { const k = Object.keys(st.armWield).find((x) => st.armWield[x].includes(uid)), i = k ? st.armWield[k].indexOf(uid) : -1; return k ? { key: k, at: i } : null; }
    for (const [k, r] of Object.entries((storyLayout && storyLayout.record && storyLayout.record.members) || {})) { const i = [r.armor, ...r.acc].indexOf(uid); if (i >= 0) return { key: k, at: i }; } return null;
  };
  const kid = (k) => { const x = party.members.find((y) => beatQuestMemberKey(y) === k); return x ? x.name || beatQuestMonName(x.sp) : 'ほかの仲間'; };
  // その物を付けた時の装備一式(付けられない時は { no: 理由 })
  const wearing = (uid) => {
    if (isArm) {
      const w = arm(uid); if (uid && !beatQuestArmCanUse(m.sp, w)) { // だれなら使えるかまで言う
        const kind = ((w && BEAT_QUEST_WEAPON_FORMS.find((f) => f.id === w.form)) || { name: 'この武器' }).name, can = beatQuestFieldParty(party, st.starter).members.filter((x) => beatQuestArmCanUse(x.sp, w)).map((x) => kid(beatQuestMemberKey(x)));
        return { no: '装備できない', tell: `${kid(key)}は、${kind}を使えない|${can.length ? `使えるのは、${can.join('・')}` : '今の仲間では、だれも使えない'}` };
      }
      if (uid && beatQuestUqClash(st.armWield, st.arms, key, cur.at, uid)) return { no: '専用は1本まで', tell: '専用の武器は、1体に1本まで' };
      const twin = uid ? beatQuestArmTwinAt(st.armWield, st.arms, key, m.sp, cur.at, uid) : -1; if (twin >= 0) return { no: '同じ技は1本まで', tell: `同じ技の武器を、${BQA_NAMES[twin]}に装備している` };
      return { gear: { ...baseGear, armWield: beatQuestArmEquip(st.armWield, st.arms, key, cur.at, uid) } };
    }
    const r = beatQuestStoryEquipChange(storyLayout, gc, key, cur.k, uid, true);
    return r && r.ok ? { gear: { ...baseGear, storyEquip: r.record } } : r && r.reason === 'family' ? { no: '同じシリーズは1個まで', tell: '同じシリーズのアクセを、もう装備している' } : { no: '装備できない', tell: '装備の記録を読めなかった|画面を開き直すと、直る事がある' };
  };
  const base = React.useMemo(() => { const rows = beatQuestForceRows(st, baseGear), me = rows.find((r) => r.key === key); return { one: me ? me.v : 0, all: beatQuestForceTotal(rows) }; }, [st, key]);
  const judge = (x) => {
    const uid = x ? x.uid : null, own = uid ? ownerOf(uid) : null, on = !!now && !!x && now.uid === uid, W = on ? { gear: baseGear } : wearing(uid);
    if (!W.gear) return { x, uid, own, on, no: W.no, tell: W.tell || W.no, rows: [], one: -1, all: -1 };
    const rows = on ? [] : beatQuestForceRows(st, W.gear), me = rows.find((r) => r.key === key), one = on ? base.one : me ? me.v : 0, all = on ? base.all : beatQuestForceTotal(rows);
    const list = [];
    if (isArm) { const a = now ? beatQuestArmTech(now, m.sp) : null, b = x ? beatQuestArmTech(x, m.sp) : null; if (a || b) list.push(bqgbRow('威力', a ? a.power : 0, b ? b.power : 0), bqgbRow('ガッツ', a ? a.guts : 0, b ? b.guts : 0, -1)); }
    else { const s = bqgStatsOf(m, beatQuestMemberEquipFx(W.gear, key, m.sp, lv).fx, true, W.gear); for (const [k, label] of BQG_STAT_ROWS) list.push(bqgbRow(label, stats[k], s[k])); }
    return { x, uid, own, on, gear: W.gear, rows: list, one, all, force: bqgbRow('総合力', base.one, one), team: bqgbRow('チーム総合力', base.all, all) };
  };
  const items = !cur ? [] : isArm ? st.arms.items : (gc.gear.items || []).filter((it) => beatQuestStoryEquipKind(it) === (cur.k === 'armor' ? 'armor' : 'acc'));
  // 強い順(付けた時の総合力の高い順)。装備できない物は後ろ
  const list = React.useMemo(() => items.map(judge).sort((a, b) => b.one - a.one || b.all - a.all), [st, key, pick]);
  // おすすめ: 隊の総合力がいちばん上がる1つ(仲間から外す分も数える)
  const rec = [...list].filter((c) => !c.no && !c.on && c.team.d > 0).sort((a, b) => b.all - a.all || b.one - a.one)[0] || null;
  React.useEffect(() => { setCand(want); setBad(''); }, [pick, key]);
  React.useEffect(() => { const x = want && document.querySelector(`[data-beat-quest-board-list] [data-bq-practice-uid="${want}"]`), l = x && x.closest('[data-beat-quest-board-list]'); if (l) { const a = x.getBoundingClientRect(), b = l.getBoundingClientRect(); l.scrollTop += a.top + a.height / 2 - b.top - b.height / 2; } }, [pick, key]);
  const selId = cand !== undefined ? cand : rec ? rec.uid : now ? now.uid : list[0] ? list[0].uid : null;
  const sel = !cur || (!list.length && !now) ? null : selId === null ? judge(null) : list.find((c) => c.uid === selId) || null;
  const go = async () => {
    if (busy || !sel || sel.no || sel.on || (sel.uid === null && !now)) return; setBusy(true); setBad('');
    let ok = false;
    try { ok = isArm ? await beatQuestArmSet(key, cur.at, sel.uid) : (await BEAT_QUEST_STORE.equipStory(key, cur.k, sel.uid, sel.own && sel.own.key !== key ? sel.own.key : '')).ok; } finally { setBusy(false); }
    if (ok) { setCand(undefined); setPick(''); } else setBad('保存できませんでした。もう一度お試しください。');
  };
  // 戦いで出るボタン(技セットの窓と同じ読み方)。武器の枠ごとに、何番のボタンになるか。武器の無い枠には、代わりに出る自分の技を順に当てる
  const fset = React.useMemo(() => { const f = beatQuestFieldParty(party, st.starter); return beatQuestArmTechSet(f, baseGear, Math.max(0, f.members.indexOf(m))); }, [st, key]), fight = fset.list, kitOf = (t) => beatQuestKitTechNow(fset, t);
  const own = fight.map((t, i) => ({ t, n: i + 1 })).filter((x) => x.t.from !== 'arm');
  const duty = {}; { const rest = [...own]; for (const s of slots) if (s.at !== undefined && s.w) { const n = fight.findIndex((t) => t.uid === s.w.uid); duty[s.id] = { t: n >= 0 ? fight[n] : beatQuestArmTech(s.w, m.sp), n: n + 1 }; } for (const s of slots) if (s.at !== undefined && !s.w && rest.length) duty[s.id] = rest.shift(); }
  const best = slots.some((s) => s.w && beatQuestArmBest(m.sp, s.w));
  const art = (x) => (x.form ? <BeatQuestWeaponArt w={x} /> : x.from === 'dungeon' && typeof rhythmDungeonGearArtSrc === 'function' && rhythmDungeonGearArtSrc(x) ? <img src={rhythmDungeonGearArtSrc(x)} alt="" draggable={false} /> : <BeatQuestItemArt baseId={x.base} rank={bqgRank(x)} />);
  const rarOf = (x) => (x.form ? x.rarity : bqgRealRarity(x));
  const whose = (c) => (c.on ? '装備中' : c.own ? (c.own.key === key ? (isArm ? BQA_NAMES[c.own.at] : '装備中') : kid(c.own.key)) : '');
  // 選ぶ間、上に並べる小さい8つの枠
  const slotFig = (s) => {
    const x = s.at !== undefined ? s.w : s.it;
    return (
      <figure key={s.id} className={x ? `r${rarOf(x)}` : ''} data-beat-quest-board-slot={s.id}>
        <figcaption>{s.name}</figcaption>
        {s.shut ? <BeatQuestLock data-beat-quest-board-shut={s.at} label={`${s.name}は第${BEAT_QUEST_ARM_SLOT_AT[s.at]}話で開く`} /> : <button type="button" className={`mhqg-tile${x ? ` r${rarOf(x)}` : ' empty'}`} aria-pressed={pick === s.id} aria-label={x ? `${s.name} ${nameOf(x)}` : `${s.name}を選ぶ`} onClick={() => setPick(s.id)}>{x ? <span className="ic">{art(x)}</span> : null}</button>}
      </figure>);
  };
  // 装備ランク(Ⅰ・Ⅱ・Ⅲ)は、防具とアクセの絵の右下(案内「数字が大きいほど、強い装備です」が指す)
  const rankOf = (x) => { const v = x && !x.form ? bqgArmorRoman(x) : ''; return v ? <i className="tr num" data-bq-rank={v}>{v}</i> : null; };
  // 8つの枠(4列2段・全部同じ大きさ。社長 r1226-393「前の全部見えるのと、いいとこどりで」)。武器は枠の下に技の名前と役割の印、防具とアクセは名前と効果の短い言葉
  const cell = (s) => {
    const x = s.at !== undefined ? s.w : s.it, D = duty[s.id], T = x && D ? kitOf(D.t) : null, star = x && x.form ? beatQuestArmStar(x) : x && x.star > 1 ? x.star : 1;
    if (!x && !s.shut) return (
      <button key={s.id} type="button" className="bqgb-g none" data-beat-quest-board-slot={s.id} data-beat-quest-board-empty aria-label={`${s.name}の${kindOf(s)}を選ぶ`} aria-pressed={foc === s.id} onClick={() => { setFoc(s.id); if (ownAny(s)) setPick(s.id); }}>
        <span className="cp">{s.name}</span><span className="tl"><em className="plus">＋</em><b>{kindOf(s)}を<wbr />選ぶ</b></span>
      </button>);
    return (
      <button key={s.id} type="button" className={`bqgb-g${x ? ` r${rarOf(x)}` : ' none'}${s.shut ? ' shut' : ''}`} data-beat-quest-board-slot={s.id} {...(s.shut ? { 'data-beat-quest-board-shut': s.at } : {})} aria-pressed={foc === s.id} onClick={() => setFoc(s.id)}>
        <span className="cp">{s.name}</span>
        <span className="tl">{s.shut ? <BeatQuestLock label={`${s.name}は第${BEAT_QUEST_ARM_SLOT_AT[s.at]}話で開く`} /> : x ? <><span className="ic">{art(x)}</span>{x.form ? <><ViewCss>{BQAD_MARK_CSS}</ViewCss><BeatQuestArmMarks w={x} /></> : null}{x.form && beatQuestArmBest(m.sp, x) ? <i className="bqgb-fav">得意</i> : null}{x.plus ? <i className="pl num">+{x.plus}</i> : null}{star > 1 ? <i className="st">{'★'.repeat(star)}</i> : null}{rankOf(x)}</> : null}</span>
        <b className="nm">{s.shut ? `第${BEAT_QUEST_ARM_SLOT_AT[s.at]}話で開く` : T ? beatQuestNmCut(T.name) : beatQuestNmCut(nameOf({ ...x, plus: 0 }))}</b>
        {s.at !== undefined ? (T ? <BeatQuestRoles list={T.roles} /> : <small />) : <small>{beatQuestGearShort(x, st.farm)}</small>}
      </button>);
  };
  // 押した枠の中身。窓を重ねず、枠のすぐ下に出す
  const look = () => {
    const s = slots.find((y) => y.id === foc) || slots[0], x = s.at !== undefined ? s.w : s.it, D = duty[s.id], T = D ? kitOf(D.t) : null, star = x && x.form ? beatQuestArmStar(x) : 1;
    const fxs = x && !x.form ? beatQuestGearSays(x, st.farm) : [];
    if (!x && !s.shut) { const have = ownAny(s), kind = kindOf(s); return (
      <section className="bqgb-f bqk-paper none" data-beat-quest-board-look={s.id}>
        <div className="tx" ref={beatQuestMoreRef}><p className="hd"><i>{s.name}</i><span>{s.at !== undefined ? '武器なし' : ''}</span></p>
          {s.at === undefined ? <p className="say">{jaWrap('何も付いていません')}</p> : T ? <><p className="say">武器が無い間は、<wbr />自分の技<wbr /><span className="nw">「{T.name}」で</span><wbr />戦います</p><p className="nu sm"><BeatQuestPower T={T} /><span>ガッツ <b>{T.guts}</b></span></p></> : <p className="say">この枠には、<wbr />まだ武器が<wbr />ありません</p>}
          {have ? null : <p className="say get" data-beat-quest-board-get>{kind}は、<wbr />クエストの<wbr />戦利品で<wbr />手に入ります</p>}</div>
        {have ? <BeatQuestKitSub data-beat-quest-board-change onClick={() => setPick(s.id)}>{kind}を選ぶ ▶</BeatQuestKitSub> : null}
      </section>); }
    return (
      <section className="bqgb-f bqk-paper" data-beat-quest-board-look={s.id}>
        <div className="tx" ref={beatQuestMoreRef}><p className="hd"><i>{s.name}</i><span>{s.shut ? '' : beatQuestNmCut(`${nameOf(x)}${star > 1 ? ` ★${star}` : ''}`)}</span></p>
          {s.shut ? <b className="big">第{BEAT_QUEST_ARM_SLOT_AT[s.at]}話で開く</b>
            : s.at !== undefined ? <><p className="tn"><b>{T ? T.name : '—'}</b><BeatQuestRoles list={T ? T.roles : []} /></p><p className="say" style={JA_WRAP_STYLE}>{T ? jaWrap(T.say) : ''}</p>{T ? <p className="nu"><BeatQuestPower T={T} /><span>ガッツ <b>{T.guts}</b></span></p> : null}{x ? <p className="say" data-beat-quest-arm-stat>{beatQuestArmStatText(x).join(' ')}<BeatQuestAiLines w={x} /></p> : null}</>
              : <ul>{fxs.length ? fxs.map((v) => <li key={v}>{beatQuestFxCut(v)}</li>) : <li>能力だけが上がる</li>}</ul>}</div>
        {s.shut ? null : <BeatQuestKitSub data-beat-quest-board-change onClick={() => setPick(s.id)}>替える ▶</BeatQuestKitSub>}
      </section>);
  };
  // 技の付け替え・EX・合体技・アビリティ・経験値・名前・染めるは、ステータス(39-beat-quest-status.jsx)へ移した(社長 r1226-336「役割で分ける」)。ここは付け替えと育てるだけ
  const growOpen = beatQuestFarmOpen(story, 'plus'), extra = beatQuestTrialForm() ? [] : [['awake', '覚醒', () => onView('awake')], ['weekly', '今週のボス', weekly]]; // 体験版の形では出さない
  const buttons = <div className="bqgb-acts">{extra.map(([id, label, fn]) => <BeatQuestKitSub key={id} data-beat-quest-board-act={id} {...(id === 'awake' ? { 'data-beat-quest-awake-open': '' } : {})} onClick={fn}>{label}</BeatQuestKitSub>)}
    <BeatQuestKitSub data-beat-quest-board-act="bag" data-beat-quest-gear-inv-open onClick={onBag}>持ち物 {bagN}</BeatQuestKitSub>
    {typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON ? <BeatQuestKitSub data-beat-quest-board-act="items" aria-label="隊の道具" onClick={() => { void beatQuestItemsAsk('bag'); }}>道具</BeatQuestKitSub> : null}
    <BeatQuestKitGo data-beat-quest-board-act="grow" data-beat-quest-farm-open disabled={!growOpen} onClick={() => onView('grow', row[0] || '')}>{growOpen ? '育てる ▶' : `第${BEAT_QUEST_FARM_OPEN.plus}話の後に育てる`}</BeatQuestKitGo></div>;
  const mon = <div className="bqgb-mon"><img className="bg" src={beatQuestLabMode(story) ? BEAT_QUEST_LAB_BG : 'images/story-bg/forest_night.jpg'} alt="" draggable={false} /><div className="mon"><BeatQuestBody m={BEAT_QUEST_WIELD.dress(m, baseGear)} size={300} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /></div></div>;
  const bare = bqgStatsOf(m, {}, true), plus = (k) => stats[k] - bare[k]; // 装備で増えた分(武器・防具・アクセ。社長 r1226-611)
  const nums = <div className="bqgb-nums"><BeatQuestForceCells st={st} id={key} />{BQG_STAT_ROWS.map(([k, label]) => <div key={k}><span>{label}</span><b className="num">{stats[k].toLocaleString()}</b><small className={plus(k) < 0 ? 'dn' : plus(k) ? 'up' : ''} data-beat-quest-gear-plus={k}><i>装備</i>{plus(k) ? `${plus(k) > 0 ? '+' : '−'}${Math.abs(plus(k)).toLocaleString()}` : '—'}</small></div>)}</div>;
  const small = <div className="bqgb-strip">{slots.map(slotFig)}</div>;
  // 候補の1つ
  const fxBits = (v) => { const i = v.indexOf('：') + 1; return <>{beatQuestFxCut(v.slice(0, i))}<span style={{ display: 'inline-block', whiteSpace: 'nowrap' }}>{v.slice(i)}</span></>; }; // 「条件：効果」の間でだけ折る
  const fxText = (it) => { const v = beatQuestGearSays(it, st.farm); return v.length ? v.map((x, i) => <span key={x} className="fx">{fxBits(x)}</span>) : '能力だけが上がる'; };
  // 技の比べ物: 武器を外した時・持っていない時は、代わりに出る自分の技
  const spare = own[0] ? kitOf(own[0].t) : (() => { const t = beatQuestArmOwnTech(m.sp, beatQuestOwnTechs(m.sp)[0]); return t ? beatQuestKitTech(t) : null; })();
  const techOf = (x) => (x ? kitOf(beatQuestArmTech(x, m.sp)) : spare);
  const grown = (x) => (x ? beatQuestArmAtkUp(x) : 0);
  // どちらが良いかは、総合力の1つで決める。威力と逆を向いた時は、そのわけを1行で言う
  // 支える技(回復・強化・守る・敵の弱体)を、この付け替えで失う時は、総合力が上がってもそれを書く。ほかの枠に同じ働きの技が残るなら書かない
  const LOSE = { heal: '回復の技', guard: '守りの技', cheer: '応援の技', weak: '弱体の技' };
  const loses = (c) => {
    if (!isArm || !now || !c || c.no || c.on) return '';
    const kinds = (x) => (x ? beatQuestKitRoles(beatQuestArmTech(x, m.sp)).filter((k) => LOSE[k]) : []);
    const left = new Set([...slots.filter((s) => s.w && s.id !== cur.id && s.w.uid !== c.uid).flatMap((s) => kinds(s.w)), ...kinds(c.x)]), gone = kinds(now).find((k) => !left.has(k));
    return gone ? `${LOSE[gone]}「${techOf(now).say}」がなくなる` : '';
  };
  const why = (c) => {
    if (!c || c.no || c.on) return '';
    const d = c.force.d, up = isArm && c.x && now ? techOf(c.x).power - techOf(now).power : 0;
    if (c === rec && isArm && beatQuestArmBest(m.sp, c.x) && !best) return '得意な武器なので、EXが真EXになる';
    if (c === rec) return 'この中で、総合力が1番上がる';
    if (c.own && c.own.key !== key && c.team.d < 0) return `${kid(c.own.key)}が弱くなり、チームでは下がる`;
    if (!d) return '総合力は同じ。技の好みで選べる';
    if (!c.x) return '外すと弱くなる';
    if (!isArm || !now) return d > 0 ? '今より強くなる' : '今より弱くなる';
    if (d < 0) return up > 0 ? (grown(c.x) < grown(now) ? '威力は高いが、今の武器のほうが育っている' : '威力は高いが、合計では今のほうが強い') : '今より弱くなる';
    return up < 0 ? '威力は下がるが、合計では今より強い' : '今より強くなる';
  };
  const candBtn = (c) => {
    const T = isArm ? techOf(c.x) : null, o = whose(c);
    return (
    <button key={c.uid} type="button" data-bq-practice-uid={c.uid} className={`bqgb-c r${rarOf(c.x)}${c.no ? ' no' : ''}`} {...(isArm ? { 'data-beat-quest-arm-candidate': c.uid } : { 'data-beat-quest-story-candidate': c.x.base })} aria-pressed={!!sel && sel.uid === c.uid} onClick={() => { setBad(''); setCand(c.uid); }}>
      <span className="ic">{art(c.x)}{rankOf(c.x)}{isArm && beatQuestArmCustom(c.x) ? <><ViewCss>{BQAD_MARK_CSS}</ViewCss><i className="mei">銘</i></> : null}</span>
      <span className="tx">{T ? <span className="tn"><b>{beatQuestNmCut(T.name)}</b><BeatQuestRoles list={T.roles} /><BeatQuestPower T={T} /></span> : null}<b className="say">{T ? beatQuestFxCut(T.say) : fxText(c.x)}</b>{isArm ? <span className="sts" data-beat-quest-arm-stat>{beatQuestArmStatText(c.x).map((v) => <span key={v}>{v}</span>)}<BeatQuestAiLines w={c.x} short /></span> : null}<small>{beatQuestNmCut(nameOf(c.x))}{o ? <u className={c.on ? 'on' : ''}>{o}</u> : null}{isArm && beatQuestArmBest(m.sp, c.x) ? <u className="fav">得意</u> : null}</small></span>
      <span className="ds">{c.no ? <span className="ng">{c.no}</span> : c.on ? <span className="ng">今の装備</span> : <><span>総合力</span><BeatQuestDelta d={c.force.d} good={c.force.good} zero /></>}</span>
      {rec === c ? <span className="rec">おすすめ</span> : null}
    </button>); };
  const face = <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />;
  const side = (x, label) => {
    const T = isArm ? techOf(x) : null, extra = isArm && x && beatQuestArmTechs(x, m.sp)[1];
    return { label, guts: T ? T.guts : null, children: <>{isArm && x ? <p className="say" data-beat-quest-arm-stat style={{ fontSize: 11, lineHeight: '15px' }}>{beatQuestArmStatText(x).map((v) => <span key={v} style={{ display: 'inline-block', whiteSpace: 'nowrap', marginRight: 4 }}>{v}</span>)}<BeatQuestAiLines w={x} short /></p> : null}{extra ? <p className="say" data-beat-quest-other-tech style={{ fontSize: 11, lineHeight: '15px' }}>{[extra.name, extra.help ? '支援' : `威力${beatQuestPowText(extra)}`, `ガッツ${extra.guts}`].map((v) => <span key={v} style={{ display: 'inline-block', whiteSpace: 'nowrap', marginRight: 5 }}>{v}</span>)}</p> : null}</>, from: x ? nameOf(x) : isArm ? '自分の技' : 'なし', art: x ? art(x) : face, T: T || (x ? { say: beatQuestGearSays(x, st.farm).slice(0, 4).map((v) => <span key={v} className="ln">{fxBits(v)}</span>) } : null) }; };
  const detail = sel ? (
    <section className="bqgb-d bqk-paper" data-beat-quest-board-detail={sel.uid || ''}>
      <BeatQuestCompare now={side(now, '今')} next={sel.on ? null : side(sel.x, sel.uid === null ? '外す' : sel === rec ? 'おすすめ' : '候補')} />
      {sel.no ? <p className="msg" data-beat-quest-board-no style={JA_WRAP_STYLE}>{sel.tell.split('|').map((t, i) => <React.Fragment key={t}>{i ? <br /> : null}{jaWrap(t)}</React.Fragment>)}</p> : <div className="vd"><BeatQuestScore label="総合力" now={sel.force.now} next={sel.on ? null : sel.force.next} />
        {sel.on ? null : <><i hidden data-beat-quest-force-diff={sel.force.d} /><span className="tm" data-beat-quest-force-diff={sel.team.d}>チーム<BeatQuestDelta d={sel.team.d} zero /></span></>}{isArm || sel.on ? null : <span className="mo">{[...sel.rows].filter((r) => r.d).slice(0, 4).map((r) => <span key={r.label}>{r.label}<BeatQuestDelta d={r.d} good={r.good} zero /></span>)}</span>}</div>}
      {sel.no || bad ? null : <p className="why">{sel.on ? '今の装備' : why(sel)}</p>}{loses(sel) ? <p className="msg" data-beat-quest-board-lose style={JA_WRAP_STYLE}>{jaWrap(loses(sel))}</p> : null}
      {!sel.no && sel.own && sel.own.key !== key ? <p className="msg">{kid(sel.own.key)}から外して付け替える</p> : null}{bad ? <p className="msg" role="alert">{bad}</p> : null}
    </section>) : <section className="bqgb-d bqk-paper"><p className="msg">{list.length ? 'その装備は、もうありません。一覧から選び直せます。' : `${cur ? kindOf(cur) : '装備'}は、クエストの戦利品で手に入ります。`}</p></section>;
  const foot = <div className="bqgb-ft"><BeatQuestKitSub data-beat-quest-board-back onClick={() => setPick('')}>戻る</BeatQuestKitSub>{now ? <BeatQuestKitSub data-beat-quest-arm-off aria-pressed={!!sel && sel.uid === null} onClick={() => { setBad(''); setCand(null); }}>外す</BeatQuestKitSub> : null}
    <BeatQuestKitGo data-beat-quest-arm-go disabled={busy || !sel || !!sel.no || sel.on || (sel.uid === null && !now)} onClick={() => void go()}>{sel && sel.uid === null ? '外す ▶' : sel && sel.on ? '装備中' : '装備する ▶'}</BeatQuestKitGo></div>;
  // 着けた姿を見せる見本(39-beat-quest-gear-mirror.jsx。印が切の間は、上の detail のまま)
  const mir = cur ? beatQuestMirrorOn() : '';
  const mirror = () => {
    const ok = !!sel && !sel.no && !sel.on, x = sel ? sel.x : null, parts = [...new Set([now, x].map(beatQuestMirrorPart).filter(Boolean))], home = beatQuestMirrorDress(m, baseGear, parts), after = ok ? beatQuestMirrorDress(m, sel.gear, parts) : home;
    const lookOf = (q) => { const a = q.wield || q.worn ? BEAT_QUEST_WIELD.look(q) : null; return a ? a.look || a.key : ''; }, hid = ok && parts.some((p) => (p === 'weapon' ? !BEAT_QUEST_WIELD.shown({ ...home, tryOn: null }) : !beatQuestWearShown(key, p)));
    const cap = (y) => { const T = isArm ? techOf(y) : null; return T ? <><b className="nm">{T.name}</b><span>威力{beatQuestPowText(T)} ガッツ{T.guts}</span><span className="lo">{beatQuestFxCut(T.say)}</span>{y ? <span className="lo" data-beat-quest-arm-stat>{beatQuestArmStatText(y).join(' ')}</span> : null}</> : <><b className="nm">{y ? nameOf(y) : 'なし'}</b>{y ? beatQuestGearSays(y, st.farm).slice(0, 2).map((v, i) => <span key={v} className={i ? 'lo' : ''}>{beatQuestFxCut(v)}</span>) : null}</>; };
    const msgs = !sel ? [] : sel.no ? sel.tell.split('|') : [bad, sel.own && sel.own.key !== key ? `${kid(sel.own.key)}から外して付け替える` : '', loses(sel), bad ? '' : sel.on ? '今の装備' : why(sel)].filter(Boolean);
    return <BeatQuestMirror mode={mir} data-arm={isArm ? '1' : '0'} bg={beatQuestLabMode(story) ? BEAT_QUEST_LAB_BG : 'images/story-bg/forest_night.jpg'} data-beat-quest-board-detail={sel ? sel.uid || '' : ''} label={sel && sel.uid === null ? '外した後' : '替えた後'}
      now={{ m: home, cap: cap(now) }} next={{ m: after, uid: sel ? sel.uid || 'none' : 'none', cap: cap(x) }} hid={hid} why={!sel ? '' : sel.no ? sel.no : sel.on ? '今の装備' : beatQuestMirrorWhy({ m, now, next: x, sub: isArm && cur.at > 0, same: lookOf(home) === lookOf(after) })}
      score={sel && !sel.no ? <div className="vd"><BeatQuestScore label="総合力" now={sel.force.now} next={sel.on ? null : sel.force.next} />{sel.on ? null : <><i hidden data-beat-quest-force-diff={sel.force.d} /><span className="tm" data-beat-quest-force-diff={sel.team.d}>チーム<BeatQuestDelta d={sel.team.d} zero /></span></>}{isArm || sel.on ? null : <span className="mo">{[...sel.rows].filter((r) => r.d).slice(0, 2).map((r) => <span key={r.label}>{r.label}<BeatQuestDelta d={r.d} good={r.good} zero /></span>)}</span>}</div> : null}
      msg={msgs.slice(0, 2).map((t) => <p key={t} className={t === why(sel) || t === '今の装備' ? '' : 'msg'} {...(sel.no ? { 'data-beat-quest-board-no': '' } : t === loses(sel) ? { 'data-beat-quest-board-lose': '' } : {})}>{jaWrap(t)}</p>)} />;
  };
  const cands = <div className="bqgb-list" data-beat-quest-board-list ref={beatQuestMoreRef}>{list.map(candBtn)}</div>;
  return (
    <div data-mh-screen data-beat-quest-gear="board" data-wide={wide ? '1' : '0'} data-pick={cur ? '1' : '0'} {...(mir ? { 'data-mirror': mir } : {})} className="mhqg bqgb"><BeatQuestGearStyle /><BeatQuestKitStyle /><ViewCss>{BQG_FIT_CSS + BQGB_CSS + (wide ? BQGB_WIDE_CSS : BQGB_TALL_CSS) + BQGB_GRID_CSS + (wide ? BQGB_GRID_WIDE_CSS : BQGB_SHORT_CSS)}</ViewCss>
      <div className="mhqg-hd"><ScreenHead title={beatQuestLabTitle(story, '研究所', '装備工房')} onBack={onBack} backLabel="クエストへ" compact right={beatQuestGearHeadRight(null)} /></div>{who}
      {cur ? <main>{small}{mir ? mirror() : detail}{cands}{foot}</main>
        : <main>{mon}{nums}<div className="bqgb-gs" data-beat-quest-gear-slots>{slots.map(cell)}</div>{look()}{buttons}</main>}
    </div>
  );
};

const BQGB_CSS = `
.mhqg.bqgb .bqgb-acts:has([data-beat-quest-board-act=items]) .bqk-btn{font-size:12px!important;padding-inline:0!important;letter-spacing:-.04em}.mhqg.bqgb .bqgb-acts:has([data-beat-quest-board-act=items]) [data-beat-quest-board-act=weekly]{flex-grow:1.35}
.bqgb>main{flex:1 1 0;min-height:0;min-width:0;display:flex;flex-direction:column;gap:6px;padding:6px 10px calc(8px + var(--mh-sa-bottom,0px))}
.bqgb em,.bqgb i,.bqgb u,.bqgb s{font-style:normal;text-decoration:none}
.bqgb .mhqg-tile .ic{position:absolute;inset:0;display:block}.bqgb :is(.mhqg-tile,.bqgb-c) .ic :is(img,svg,canvas){position:absolute;left:6%;top:4%;width:88%;height:88%;object-fit:contain;pointer-events:none}
.bqgb figure{margin:0;min-width:0;text-align:center;container-type:inline-size;--rc:#e8dcc4}
.bqgb figure.rU,.bqgb .bqgb-c.rU{--rc:#8ec5ff}.bqgb figure.rR,.bqgb .bqgb-c.rR{--rc:#d9a4ff}.bqgb figure.rL,.bqgb .bqgb-c.rL{--rc:#ffc46b}
.bqgb figcaption{height:14px;font-size:11px;line-height:14px;color:#ebd6b8;white-space:nowrap}
.bqgb .mhqg-tile{width:100%;height:var(--t);aspect-ratio:auto;min-width:0}
.bqgb figure .bqk-lock{height:var(--t)}
.bqgb .bqgb-fav{position:absolute;left:0;top:0;z-index:2;padding:0 4px;font-size:10px;line-height:15px;font-weight:900;color:#fff;background:#b3261e}
.bqgb-mon{position:relative;min-width:0;min-height:0;overflow:hidden;border:1px solid #826441}
.bqgb-mon>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:64% 30%;filter:brightness(.74)}
.bqgb-mon .mon{position:absolute;inset:6% 0 0;display:flex;align-items:flex-end;justify-content:center}
.bqgb-mon .mon img{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 4px 4px #04060c99)}
.bqgb-mon .mon img[data-wield]{transform-origin:50% 100%}.bqgb-mon .mon:has(img[data-wield]){inset:12% 5% 0}
.bqgb-nums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));color:#302215;background:#d7b582 var(--gw-cloth) center/cover}
.bqgb-nums>div{min-width:0;display:flex;flex-direction:column;justify-content:center;text-align:center;border:0 solid #8a6c4299}
.bqgb-nums small{font-size:11px;line-height:13px;font-weight:800;color:#6b5434;white-space:nowrap}.bqgb-nums small.up{color:#1c6b34}.bqgb-nums small.dn{color:#a32a1a}.bqgb-nums small i{font-style:normal}
@media(max-width:345px),(max-height:345px){.bqgb-nums small i{display:none}.bqgb-nums small{line-height:12px}.bqgb .bqgb-f .hd{line-height:14px}.bqgb .bqgb-f .tn>b{font-size:14px!important;line-height:17px!important}.bqgb .bqgb-f .say{font-size:11px!important;line-height:14px!important}.bqgb .bqgb-f .nu{line-height:15px}}
.bqgb-nums span{font-size:11px;line-height:13px;color:#4c3823;white-space:nowrap}.bqgb-nums b{font-size:18px;line-height:21px;font-weight:900}.bqgb-nums .force b{font-size:22px;line-height:25px}.bqgb-nums .force.team b{font-size:18px}
.bqgb-acts{flex:none;display:flex;gap:6px}.mhqg.bqgb .bqgb-acts .bqk-btn{flex:1 1 0;height:48px}.mhqg.bqgb .bqgb-acts .bqk-btn.go{flex:1.4 1 0}
.bqgb-strip{flex:none;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;--t:40px}
.bqgb-strip figcaption{font-size:10px;letter-spacing:-.04em}.bqgb-strip .bqgb-fav,.bqgb-strip .pl{display:none}
.mhqg.bqgb .bqgb-strip .mhqg-tile[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:-1px}
.bqgb-d{flex:none;color:#302214;padding:7px 9px;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}
.bqgb-d p{margin:0}.bqgb .bqk-card .say .ln{display:block;word-break:keep-all}
.bqgb-d .vd{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px;margin-top:4px;font-size:12px;white-space:nowrap}.bqgb-d .vd .mo{flex-basis:100%;display:flex;flex-wrap:wrap;gap:0 10px;line-height:17px}
.bqgb-d .why{font-size:12px;line-height:16px;font-weight:900;color:#5a2a12}
.bqgb-d .msg{font-size:12px;line-height:17px;font-weight:900;color:#8c3020}
.bqgb-list{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px 2px 4px}
.bqgb-c{position:relative;min-width:0;margin:0;color:#fff4de;background:#332c26;border:1px solid #8e7657;text-align:left;--rc:#e8dcc4}
.bqgb-c>.ic{position:relative;inset:auto;flex:none;background:#1d1712;border-bottom:2px solid var(--rc)}
.bqgb-c b{color:var(--rc);font-weight:900}.bqgb-c small{font-size:11px;line-height:14px;color:#e3d0b0;white-space:nowrap}.bqgb-c small u{margin-left:5px;padding:0 5px;border-radius:7px;font-size:10px;font-weight:900;color:#2c1a0c;background:#d8c79c}.bqgb-c small u.on{background:#ffe08a}
.bqgb-c .ds>span{white-space:nowrap;font-size:12px;line-height:16px;font-weight:700}.bqgb-c .ds em{margin-left:3px;font-size:13px}.bqgb-c .ds>span:first-child em{font-size:16px}.bqgb-c .ds .ng{color:#cbb896;font-size:11px}
.bqgb-c.no{opacity:.55}
.bqgb-c[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:-2px;background:#4d3f2d}
.bqgb-c>.rec{position:absolute;z-index:3;top:-8px;left:-2px;width:74px;height:19px;display:grid;place-items:center;font-size:11px;font-weight:900;line-height:1;color:#eaffd9;text-shadow:0 1px 2px #03240c;background:url('images/ui/battle-cards/plate-green.webp') center/100% 100% no-repeat}
.bqgb-c .say{display:block;font-size:13px;line-height:17px;color:#fff6df;white-space:normal;word-break:keep-all;overflow-wrap:anywhere}
.bqgb-c .sts{display:flex;flex-wrap:wrap;gap:0 7px;font-size:12px;line-height:16px;font-weight:700;color:#ffd98a}.bqgb-c .sts>span{white-space:nowrap}.bqgb .ai i,.bqgb .ail i{font-style:normal;font-weight:900}.bqgb .ai{display:inline}.bqgb .ai i{display:inline-block;max-width:100%;margin-right:6px;color:#1f5a7a}.bqgb-c .ai{display:contents}.bqgb-c .ai i{margin:0;color:#c9ecff}@media(max-width:340px){.bqgb-d :is(.why,.vd .tm){display:none}.bqgb-d .ai i{letter-spacing:-.07em;white-space:nowrap;margin-right:4px}}.bqgb-c .fx{display:inline-block;margin-right:9px;max-width:100%}.bqgb .ail{display:grid;font-size:11px;line-height:15px}.bqgb .ail i{margin-right:5px;color:#1f5a7a}.bqgb-c .tn{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px}.bqgb-c .tn b{font-size:12px;line-height:16px;color:#ffe08a}.bqgb-c small{overflow:hidden;text-overflow:ellipsis;color:var(--rc)}.bqgb-c small u.fav{color:#fff;background:#b3261e}
.bqgb-c .ds>em{margin:0;font-size:17px}.bqgb-c .ds>span{font-size:10px;line-height:13px}.bqgb .bqgb-list{display:grid;gap:7px;align-content:start;grid-auto-rows:max-content}.bqgb .bqgb-c{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:8px;align-items:center;min-height:62px;padding:5px 8px 5px 5px}.bqgb .bqgb-c>.ic{width:50px;height:50px}.bqgb .bqgb-c .tx{min-width:0;display:grid}.bqgb .bqgb-c .ds{display:grid;justify-items:end}.bqgb .bqgb-c>.rec{left:auto;right:6px}
.bqgb-ft{flex:none;display:flex;gap:6px}.mhqg.bqgb .bqgb-ft .bqk-btn{flex:1 1 0;height:48px}.mhqg.bqgb .bqgb-ft .bqk-btn.go{flex:2 1 0}`;
const BQGB_TALL_CSS = `.bqgb[data-pick="0"]>main{--t:clamp(34px,8dvh,76px)}.bqgb .bqgb-nums{flex:none;grid-template-columns:1.1fr 1.5fr repeat(4,1fr);padding:3px 0}.bqgb .bqgb-nums>div+div{border-left-width:1px}.bqgb .bqgb-nums b{font-size:15px;line-height:18px}.bqgb .bqgb-nums .force b{font-size:18px}.bqgb .bqgb-nums .force.team b{font-size:16px}
@media(max-width:345px){.bqgb>main{gap:4px;padding-inline:6px}.bqgb[data-pick="0"]>main{--t:35px}.bqgb-nums span{font-size:10px;line-height:11px}
 .bqgb-strip{--t:34px;gap:3px}.bqgb .bqk-cmp .bqk-roles{display:none}.bqgb .bqk-cmp .bd{grid-template-columns:32px minmax(0,1fr)}.bqgb .bqk-cmp .ic{width:32px;height:32px}.bqgb .bqk-cmp .nm>b{font-size:13px;line-height:16px}.bqgb .bqk-cmp .say{font-size:11px;line-height:15px}.bqgb-d{padding:4px 6px}.bqgb-d .vd{margin-top:1px}.bqgb .bqgb-c{min-height:56px;grid-template-columns:44px minmax(0,1fr) auto}.bqgb .bqgb-c>.ic{width:44px;height:44px}.bqgb .bqgb-c .say{font-size:12px;line-height:15px}.bqgb .bqgb-c .bqk-pw{display:none}.bqgb .bqgb-nums b{font-size:13px}.bqgb .bqgb-nums .force b{font-size:15px}.bqgb .bqgb-nums .force.team b{font-size:14px}}`;
const BQGB_WIDE_CSS = `
.mhqg.bqgb.bqgb{display:grid;grid-template-columns:304px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.mhqg.bqgb.bqgb>main{grid-column:1 / -1;grid-row:2}
.bqgb>main{gap:5px;padding-block:5px calc(5px + var(--mh-sa-bottom,0px))}
[data-pick="0"]>main{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:6px 10px}
[data-pick="0"] .bqgb-acts{grid-column:1;grid-row:2}.bqgb[data-pick="0"]>main{--t:52px;grid-template-rows:minmax(0,1fr) auto auto}.bqgb .bqgb-nums{grid-column:1;grid-row:2;grid-template-columns:1.1fr 1.5fr repeat(4,1fr)}.bqgb .bqgb-nums b{font-size:14px;line-height:17px}.bqgb .bqgb-nums .force b{font-size:17px}.bqgb .bqgb-nums .force.team b{font-size:15px}.bqgb[data-pick="0"] .bqgb-acts{grid-row:3}
[data-pick="1"]>main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);grid-template-rows:auto minmax(0,1fr) auto;gap:5px 10px}
[data-pick="1"] .bqgb-strip{grid-column:1;grid-row:1}[data-pick="1"] .bqgb-d{grid-column:1;grid-row:2;min-height:0;overflow-y:auto}[data-pick="1"] .bqgb-ft{grid-column:1;grid-row:3}[data-pick="1"] .bqgb-list{grid-column:2;grid-row:1 / -1}
.bqgb-strip{--t:32px}.bqgb-strip figcaption{height:12px;line-height:12px}.bqgb-d{padding:3px 8px}.mhqg.bqgb .bqgb-ft .bqk-btn.bqk-btn.bqk-btn{height:44px;min-height:44px}
@media (orientation:landscape) and (max-height:345px),(orientation:portrait) and (max-width:345px){.mhqg.bqgb.bqgb{grid-template-columns:246px minmax(0,1fr)}.bqgb .bqgb-nums .team{display:none}.bqgb .bqgb-nums{grid-template-columns:1.2fr repeat(4,1fr)!important}
 .bqgb-nums .force b{font-size:16px;line-height:17px}.bqgb-nums b{font-size:13px;line-height:14px}.bqgb-nums span{font-size:10px;line-height:11px}.bqgb[data-pick="0"]>main{--t:38px}.bqgb .bqgb-nums b,.bqgb .bqgb-nums .force b{font-size:13px}.bqgb-strip{--t:26px;gap:2px}.bqgb-strip figcaption{letter-spacing:-.13em;transform:scaleX(.88)}.bqgb .bqk-card .say .ln{letter-spacing:-.06em}.bqgb-d .bqk-score s{font-size:13px}.bqgb-d .bqk-score b{font-size:18px}.bqgb-d .bqk-score .bqk-d{font-size:15px}.bqgb-d .bqk-score{gap:0 4px}.bqgb[data-pick="1"] .bqk-card .bd:not(:has(b)){display:none}.bqgb .bqk-cmp .bd{grid-template-columns:30px minmax(0,1fr);margin:1px 0}.bqgb .bqk-cmp .ic{width:30px;height:30px}.bqgb .bqk-cmp .nm>b{font-size:13px;line-height:15px}.bqgb .bqk-cmp .say{font-size:12px;line-height:15px}.bqgb .bqk-cmp .bqk-roles{display:none}.bqgb-d .vd{margin-top:1px}.bqgb-d .bqk-score{line-height:22px}.bqgb-d :is(.why,.msg){font-size:11px;line-height:14px}
 .bqgb-d .vd{margin-top:1px}.bqgb-d .bqk-card .bd{margin:1px 0}
 .bqgb-d .bqk-cmp .bqk-card .say,.bqgb-d .bqk-cmp .bqk-card .say .ln{font-size:11px;line-height:14px;word-break:normal;letter-spacing:-.05em}
 .bqgb-d{padding-inline:7px}.bqgb-d .bqk-cmp{gap:4px}.bqgb-d .bqk-score :is(s,i){display:none}.bqgb-d .vd{gap:0 5px}.bqgb-d .bqk-cmp .bqk-card{padding:2px 5px}.bqgb-d .bqk-cmp .bqk-card.next{padding:1px 4px}
 .bqgb-d .bqk-cmp .bqk-card:has(.pg){position:relative}.bqgb-d .bqk-cmp .bqk-card:has(.pg) .lb span{display:none}.bqgb-d .bqk-cmp .bqk-card:has(.pg) .lb i{padding:0 3px;letter-spacing:-.04em}.bqgb-d .bqk-cmp .pg .rk{position:absolute;right:5px;top:3px;font-size:10px;line-height:14px}.bqgb-d .bqk-cmp .pg .rk b{font-size:12px}}`; // 横のいちばん小さい画面は、武器の名前(右の一覧にある)と「今の総合力」を外し、技ランクを見出しの横へ。チームの差と理由が、送らずに見える
// 8つの枠と、押した枠の中身
const BQGB_GRID_CSS = `
.bqgb[data-pick="0"]>main>.bqgb-mon{flex:1 1 0;min-height:84px}.bqgb[data-pick="0"] .bqgb-nums{flex:none}
.bqgb-gs{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px 6px;--g:66px}
.bqgb-g{position:relative;min-width:0;margin:0;padding:2px 2px 3px;display:grid;grid-template-rows:14px var(--g) 28px 19px;gap:1px;justify-items:stretch;text-align:center;color:#ffefd2;background:none;border:0;--rc:#e8dcc4}
.bqgb-g.rU{--rc:#8ec5ff}.bqgb-g.rR{--rc:#d9a4ff}.bqgb-g.rL{--rc:#ffc46b}.bqgb-g:active .tl{transform:translateY(2px)}
.bqgb-g .cp{font-size:11px;line-height:14px;color:#ebd6b8}.bqgb-g .tl{position:relative;display:block;height:var(--g);background:#1b130cd9;border-bottom:3px solid var(--rc);box-shadow:inset 0 0 0 1px #59422a;overflow:hidden}
.bqgb-g .ic{position:absolute;inset:0}.bqgb-g .ic :is(img,svg,canvas){position:absolute;left:10%;top:5%;width:80%;height:88%;object-fit:contain}.bqgb-g .pl{position:absolute;right:2px;top:2px;padding:0 4px;font:900 12px/16px sans-serif;color:#fff;background:#000b;border-radius:8px}.bqgb-g .st{position:absolute;left:0;right:0;bottom:0;font:900 11px/14px sans-serif;letter-spacing:-1px;color:#ffe08a;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 1px #000}
.bqgb :is(.bqgb-g,.bqgb-c) .tr{position:absolute;right:2px;bottom:2px;z-index:2;padding:0 6px;font:900 12px/17px sans-serif;color:#ffe08a;background:#000c;border-radius:8px}.bqgb .bqgb-c .tr{right:1px;bottom:1px;padding:0 4px;font-size:10px;line-height:14px}.bqgb-g.none .tl{grid-row:2 / 5;height:auto;margin-top:2px;padding:0 5px;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;background:none;box-shadow:none;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-btn.png') 24 fill/12px/0 stretch;color:#ffedc1}.bqgb-g.none .plus{font-size:26px;line-height:26px;font-weight:900;color:#ffe08a}.bqgb-g.none[aria-pressed="true"] .tl{outline-offset:-3px}.bqgb-g.none .tl b{max-width:100%;font-size:12px;line-height:14px;font-weight:900;word-break:keep-all;letter-spacing:-.04em}
.bqgb-g .nm{min-width:0;align-self:center;max-height:28px;font-size:12px;line-height:14px;font-weight:900;color:var(--rc);white-space:normal;word-break:keep-all;overflow-wrap:anywhere;letter-spacing:-.04em;overflow:hidden}.bqgb-g small{font-size:11px;line-height:18px;font-weight:700;color:#d9c6a2;white-space:nowrap;letter-spacing:-.03em;overflow:hidden}
.bqgb-g .bqk-roles{justify-content:center;flex-wrap:nowrap;gap:0 4px;align-self:center}.bqgb-g .bqk-roles i{gap:2px;font-size:11px;line-height:18px}.bqgb-g .bqk-roles u{width:17px;height:17px}
.bqgb-g[aria-pressed="true"] .tl{outline:3px solid #fde047;outline-offset:-1px}.bqgb-g.shut .nm{color:#ffe7b0}.bqgb-g .bqk-lock{height:100%}
.bqgb-f{flex:none;box-sizing:border-box;min-height:120px;display:grid;grid-template-columns:minmax(0,1fr) 96px;gap:8px;align-items:center;padding:3px 8px 4px 8px;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}.bqgb-f p,.bqgb-f ul{margin:0;padding:0;list-style:none}
.bqgb-f .hd{display:flex;align-items:flex-start;gap:6px;font-size:12px;line-height:18px;font-weight:700;color:#5a452c}.bqgb-f .hd i{flex:none;padding:0 6px;font-size:11px;font-weight:900;color:#fff3d6;background:#6b5137;border-radius:3px}.bqgb-f .hd span{min-width:0;word-break:keep-all;overflow-wrap:anywhere}
.bqgb-f .tn{display:flex;flex-wrap:wrap;align-items:center;gap:0 10px}.bqgb-f .tn>b,.bqgb-f .big{font:900 17px/23px var(--bq-serif,serif)}.bqgb-f .tn small{font-size:11px;font-weight:700;color:#6a5336}.bqgb-f .say{font-size:13px;line-height:18px;font-weight:900;word-break:keep-all;overflow-wrap:anywhere}.bqgb-f li{word-break:keep-all;overflow-wrap:anywhere}.bqgb-f .nw{white-space:nowrap}.bqgb-f .get{color:#8c3020}.bqgb-f.none{grid-template-columns:minmax(0,1fr) auto}.mhqg.bqgb .bqgb-f.none .bqk-btn{width:auto;padding:0 10px;white-space:nowrap}.bqgb-f .nu.sm b{font-size:12px}.bqgb-f .nu{display:flex;align-items:center;gap:6px;font-size:11px;line-height:19px;font-weight:700}.bqgb-f .nu b{font-size:15px;font-weight:900}.bqgb-f .nu>span:last-child{margin-left:8px}
.bqgb-f ul:has(li:nth-child(5)){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px}.bqgb-f li{font-size:13px;line-height:18px;font-weight:900}.mhqg.bqgb .bqgb-f .bqk-btn{width:100%;height:48px;padding:0;font-size:14px}
@media(max-width:345px){.bqgb[data-pick="0"]>main{gap:3px}.bqgb[data-pick="0"]>main>.bqgb-mon{min-height:70px}.bqgb-gs{gap:1px 4px;--g:41px}.bqgb-g{padding:0 0 1px;grid-template-rows:12px var(--g) 24px 16px;gap:0}.bqgb-g .cp{font-size:10px;line-height:12px}.bqgb-g .nm{font-size:11px;line-height:12px;max-height:24px;letter-spacing:-.05em}.bqgb-g small{font-size:10px;line-height:15px}.bqgb-g .bqk-roles{gap:0 2px}.bqgb-g .bqk-roles i{font-size:10px;gap:1px;line-height:16px;letter-spacing:-.06em}.bqgb-g .bqk-roles u{width:14px;height:14px}
 .bqgb-f{min-height:90px;padding-block:1px 2px;grid-template-columns:minmax(0,1fr) 82px;gap:5px}.bqgb-f .tn>b{font-size:15px;line-height:20px}.bqgb-f .say{font-size:12px;line-height:16px}.mhqg.bqgb .bqgb-f .bqk-btn{font-size:13px}.bqgb[data-pick="0"] .bqgb-nums b,.bqgb[data-pick="0"] .bqgb-nums .force b{line-height:16px}.mhqg.bqgb .bqgb-acts .bqk-btn{height:44px;min-height:44px}}`;
// 縦で背の低い画面(高さ710まで): 8つの枠も下のボタンも、送らずに見せる(「替える」「持ち物」「育てる」が下へ外れて押せなかった・ミハリ 2026-12-28)。
//   まず絵の枠を高さに合わせて縮め、620までは字の行も幅320と同じ詰め方にする
//   効き目の多い防具・アクセで中身が伸びても、下のボタンは押し出さない(紙の中だけが送れて、続きがある印を出す)
const BQGB_SHORT_CSS = `
.bqgb[data-pick="0"]>main>.bqgb-f{flex:0 1 auto;grid-template-rows:minmax(0,1fr)}.bqgb-f>.tx{min-height:0;max-height:100%;overflow-y:auto;align-self:center}.bqgb-f>.tx[data-more]{-webkit-mask-image:linear-gradient(#000 calc(100% - 20px),#0004);mask-image:linear-gradient(#000 calc(100% - 20px),#0004)}.bqgb-acts{flex:none}
@media(orientation:portrait) and (max-height:710px){.bqgb-f ul:has(li:nth-child(3)){display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 8px}.bqgb-f ul:has(li:nth-child(3)) li:last-child:nth-child(odd){grid-column:1/-1}.bqgb-f li{font-size:12px;line-height:15px}}
@media(orientation:portrait) and (max-width:345px){.bqgb-f li{line-height:14px}}
@media(orientation:portrait) and (max-height:710px) and (min-width:346px){.bqgb[data-pick="0"]>main{gap:4px;padding-top:4px}.bqgb[data-pick="0"]>main>.bqgb-mon{min-height:64px}.bqgb-gs{gap:3px 6px;--g:clamp(41px,calc(66px - (710px - var(--mh-vh)) * .32),66px)}.bqgb-f{min-height:108px;padding-block:1px 2px}}
@media(min-width:341px) and (max-width:374px){.mhqg.bqgb .mhqg-who button{padding:0 4px;gap:4px;font-size:12px}.mhqg.bqgb .mhqg-who img{width:30px;height:30px}} /* 幅360: 仲間の名前を切らない */
@media(orientation:portrait) and (max-height:620px) and (min-width:346px){.bqgb[data-pick="0"]>main{gap:3px}.bqgb[data-pick="0"]>main>.bqgb-mon{min-height:46px}.bqgb-gs{gap:1px 5px;--g:41px}.bqgb-g{padding:0 0 1px;grid-template-rows:12px var(--g) 24px 16px;gap:0}.bqgb-g .cp{font-size:10px;line-height:12px}.bqgb-g .nm{font-size:11px;line-height:12px;max-height:24px}.bqgb-g small{font-size:10px;line-height:15px}.bqgb-g .bqk-roles i{font-size:10px;line-height:16px}.bqgb-g .bqk-roles u{width:15px;height:15px}
 .bqgb-f{min-height:88px}.bqgb-f .tn>b{font-size:15px;line-height:20px}.bqgb-f .say{font-size:12px;line-height:16px}.bqgb[data-pick="0"] .bqgb-nums b,.bqgb[data-pick="0"] .bqgb-nums .force b{line-height:16px}.mhqg.bqgb .bqgb-acts .bqk-btn{height:44px;min-height:44px}.mhqg.bqgb .bqgb-f .bqk-btn{height:44px;min-height:44px}}`;
const BQGB_GRID_WIDE_CSS = `
.bqgb[data-pick="0"]>main{display:grid;grid-template-columns:minmax(0,.72fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto auto;gap:5px 10px}
.bqgb[data-pick="0"]>main>.bqgb-mon{grid-area:1/1;min-height:0}.bqgb[data-pick="0"] .bqgb-nums{grid-area:2/1}.bqgb[data-pick="0"] .bqgb-acts{grid-area:3/1}
.bqgb[data-pick="0"]>main::after{content:none}.bqgb[data-pick="0"] .bqgb-gs{grid-column:2;grid-row:1 / 4;align-self:start;gap:2px 8px;--g:56px}.bqgb-g{grid-template-rows:14px var(--g) 16px 19px}.bqgb-f{min-height:112px}.bqgb[data-pick="0"] .bqgb-f{grid-column:2;grid-row:1 / 4;align-self:end}
.bqgb-g{padding:0 0 1px}
@media (orientation:landscape) and (max-height:345px),(orientation:portrait) and (max-width:345px){.mhqg.bqgb .mhqg-hd .mh-screen-head :is(h1,h2){font-size:14px!important;letter-spacing:-.05em}.bqgb-g .pl,.bqgb .bqgb-g .tr{font-size:10px;line-height:13px;padding:0 4px}.bqgb-g .pl{top:1px}.bqgb .bqgb-g .tr{bottom:1px}.bqgb[data-pick="0"] .bqgb-gs{--g:32px;gap:0 5px}.bqgb-g{grid-template-rows:12px var(--g) 24px 15px;gap:0}.bqgb-g .cp{font-size:10px;line-height:12px}.bqgb-g .nm{font-size:11px;line-height:12px;max-height:24px;letter-spacing:-.05em}.bqgb-g small{font-size:10px;line-height:14px}.bqgb-g .bqk-roles{gap:0 2px}.bqgb-g .bqk-roles i{font-size:10px;gap:1px;line-height:15px;letter-spacing:-.06em}.bqgb-g .bqk-roles u{width:14px;height:14px}
 .bqgb-f{min-height:84px;padding-block:0 1px;grid-template-columns:minmax(0,1fr) 78px;gap:4px}.bqgb-f .hd{line-height:15px;font-size:11px}.bqgb-f .tn>b{font-size:14px;line-height:18px}.bqgb-f .say{font-size:11px;line-height:14px}.bqgb-f .nu{line-height:16px}.bqgb-f li{font-size:12px;line-height:15px}.mhqg.bqgb .bqgb-f .bqk-btn{height:44px;min-height:44px;font-size:13px}}
@media(orientation:portrait) and (max-width:345px){.bqgb-f{min-height:100px}.bqgb-f .hd{font-size:11px;line-height:14px;letter-spacing:-.03em}}`;
