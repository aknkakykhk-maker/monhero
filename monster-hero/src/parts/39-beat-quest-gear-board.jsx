// ── ビートクエストの装備の画面の作り直し(社長 r1226-254・259・261)。見本 2案 ──
//   window.__mhGearLook に 'a' か 'b' を入れた時だけ出る。入れなければ今の画面のまま。出るのは、物語・修行で新しい武器を持っている時だけ
//   'a' … 絵と能力を1段に・枠を2段・候補は1行ずつ / 'b' … 絵の左右に枠・候補は札
//   計算と保存は今の物をそのまま使う(beatQuestForceRows・beatQuestStoryEquipChange・beatQuestArmSet・BEAT_QUEST_STORE.equipStory)。ここは見せ方だけ
const beatQuestGearLook = () => { const v = typeof window !== 'undefined' ? window.__mhGearLook : ''; return v === 'a' || v === 'b' ? v : ''; };
const BQGB_LOCK_ART = 'images/ui/beat-quest-gear/lock.webp';
// 今との差の1つ分 { label, now, next, d, good }。good … 1 は増えると良い・-1 は減ると良い
const bqgbRow = (label, now, next, good = 1) => ({ label, now, next, d: Math.round((next - now) * 10) / 10, good });
// 差の印は、戦利品を選ぶ画面と同じ(▲緑 / ▼赤 + 数)
const BqgbDelta = ({ r }) => (r.d ? <em className={r.d * r.good > 0 ? 'up' : 'dn'}>{r.d > 0 ? '▲' : '▼'}{Math.abs(r.d).toLocaleString()}</em> : <em className="eq">±0</em>);
// 武器の技を、何をする技か・だれに・威力の目安で見せる(r1226-284)。中身は役割の表(BEAT_QUEST_ARM_ROLES)から出す
const bqgbArmTags = (form) => {
  const R = beatQuestArmRoleOf(form) || {}, has = (l) => l.some((k) => R[k]), out = [['atk', '敵に攻撃']];
  if (has(['heal', 'regen', 'revive', 'drain'])) out.push(['heal', R.drain ? '自分を回復' : '味方を回復']);
  if (has(['atkUp', 'defUp', 'longBuff', 'teamGuts'])) out.push(['buff', '味方を強化']);
  if (has(['wall', 'cover'])) out.push(['buff', '味方を守る']);
  if (has(['defDown', 'atkDown', 'elWeak', 'stagger', 'longWeak'])) out.push(['weak', '敵を弱体']);
  return out;
};
const bqgbPips = (power) => [11, 16, 21, 27].filter((x) => power >= x).length + 1;
const BqgbPower = ({ v }) => <span className="pw" aria-label={`威力 ${Math.round(v)}`}>威力<span className="pips" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <i key={n} className={n <= bqgbPips(v) ? 'on' : ''} />)}</span></span>;
// 技1つ分 { name, say, tags, power }。自分の技は、型の言葉で説明する
const bqgbTechOf = (t) => (t.from === 'arm' ? { name: t.name, say: t.say, tags: bqgbArmTags(t.form), power: t.power } : { name: t.name, say: beatQuestHabitText(t.habit) || '敵にダメージ', tags: [['atk', '敵に攻撃']], power: t.power });
const BqgbShut = ({ at }) => <span className="mhqg-tile bqgb-shut" aria-label={`${BQA_NAMES[at]}は第${BEAT_QUEST_ARM_SLOT_AT[at]}話で開く`}><img src={BQGB_LOCK_ART} alt="" draggable={false} /></span>;

const BeatQuestGearBoard = ({ look, st, m, story, stats, mine, gc, gcByUid, storyLayout, baseGear, party, who, head, pick, setPick, onView, onTech, onCombo, onLook }) => {
  const wide = useBqgWide(), key = beatQuestMemberKey(m), lv = beatQuestMemberStats(m).lv, reach = beatQuestArmReach(story), open = beatQuestArmSlotsAt(reach);
  const row = (Object.hasOwn(st.armWield, key) && st.armWield[key]) || [], arm = (u) => (u ? st.arms.items.find((w) => w.uid === u) || null : null);
  const slots = [...BQA_NAMES.map((name, i) => ({ id: `arm${i}`, name, at: i, shut: i >= open, w: i < open ? arm(row[i]) : null })),
    { id: 'armor', name: '防具', k: 'armor' }, ...[0, 1, 2].map((i) => ({ id: `acc${i}`, name: `アクセ${i + 1}`, k: i }))].map((s) => (s.k === undefined ? s : { ...s, it: gcByUid.get(mine[s.id]) || null }));
  const cur = slots.find((s) => s.id === pick) || null, isArm = !!cur && cur.at !== undefined, now = cur ? (isArm ? cur.w : cur.it) : null;
  const [cand, setCand] = React.useState(undefined), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(''), [see, setSee] = React.useState(false);
  const nameOf = (x) => (!x ? 'なし' : `${x.form ? beatQuestArmItemName(x) : x.from === 'dungeon' ? (beatGearBaseOf(x) || {}).name || '装備' : beatQuestItemName(x)}${x.plus ? ` +${x.plus}` : ''}`);
  const ownerOf = (uid) => {
    if (isArm) { const k = Object.keys(st.armWield).find((x) => st.armWield[x].includes(uid)), i = k ? st.armWield[k].indexOf(uid) : -1; return k ? { key: k, at: i } : null; }
    for (const [k, r] of Object.entries((storyLayout && storyLayout.record && storyLayout.record.members) || {})) { const i = [r.armor, ...r.acc].indexOf(uid); if (i >= 0) return { key: k, at: i }; } return null;
  };
  const kid = (k) => { const x = party.members.find((y) => beatQuestMemberKey(y) === k); return x ? x.name || beatQuestMonName(x.sp) : 'ほかの仲間'; };
  // その物を付けた時の装備一式(付けられない時は { no: 理由 })
  const wearing = (uid) => {
    if (isArm) {
      const w = arm(uid); if (uid && !beatQuestArmCanUse(m.sp, w)) return { no: '装備できない' };
      if (uid && beatQuestUqClash(st.armWield, st.arms, key, cur.at, uid)) return { no: '専用は1本まで' };
      return { gear: { ...baseGear, armWield: beatQuestArmEquip(st.armWield, st.arms, key, cur.at, uid) } };
    }
    const r = beatQuestStoryEquipChange(storyLayout, gc, key, cur.k, uid, true);
    return r && r.ok ? { gear: { ...baseGear, storyEquip: r.record } } : { no: r && r.reason === 'family' ? '同じシリーズは1個まで' : '装備できない' };
  };
  const base = React.useMemo(() => { const rows = beatQuestForceRows(st, baseGear), me = rows.find((r) => r.key === key); return { one: me ? me.v : 0, all: beatQuestForceTotal(rows) }; }, [st, key]);
  const judge = (x) => {
    const uid = x ? x.uid : null, own = uid ? ownerOf(uid) : null, on = !!now && !!x && now.uid === uid, W = on ? { gear: baseGear } : wearing(uid);
    if (!W.gear) return { x, uid, own, on, no: W.no, rows: [], one: -1, all: -1 };
    const rows = on ? [] : beatQuestForceRows(st, W.gear), me = rows.find((r) => r.key === key), one = on ? base.one : me ? me.v : 0, all = on ? base.all : beatQuestForceTotal(rows);
    const list = [];
    if (isArm) { const a = now ? beatQuestArmTech(now, m.sp) : null, b = x ? beatQuestArmTech(x, m.sp) : null; if (a || b) list.push(bqgbRow('威力', a ? a.power : 0, b ? b.power : 0), bqgbRow('ガッツ', a ? a.guts : 0, b ? b.guts : 0, -1)); }
    else { const s = bqgStatsOf(m, beatQuestMemberEquipFx(W.gear, key, m.sp, lv).fx, true); for (const [k, label] of BQG_STAT_ROWS) list.push(bqgbRow(label, stats[k], s[k])); }
    return { x, uid, own, on, rows: list, one, all, force: bqgbRow('総合力', base.one, one), team: bqgbRow('チーム総合力', base.all, all) };
  };
  const items = !cur ? [] : isArm ? st.arms.items : (gc.gear.items || []).filter((it) => beatQuestStoryEquipKind(it) === (cur.k === 'armor' ? 'armor' : 'acc'));
  // 強い順(付けた時の総合力の高い順)。装備できない物は後ろ
  const list = React.useMemo(() => items.map(judge).sort((a, b) => b.one - a.one || b.all - a.all), [st, key, pick]);
  // おすすめ: 隊の総合力がいちばん上がる1つ(仲間から外す分も数える)
  const rec = [...list].filter((c) => !c.no && !c.on && c.team.d > 0).sort((a, b) => b.all - a.all || b.one - a.one)[0] || null;
  React.useEffect(() => { setCand(undefined); setBad(''); }, [pick, key]);
  const selId = cand !== undefined ? cand : rec ? rec.uid : now ? now.uid : list[0] ? list[0].uid : null;
  const sel = !cur ? null : selId === null ? judge(null) : list.find((c) => c.uid === selId) || null;
  const go = async () => {
    if (busy || !sel || sel.no || sel.on || (sel.uid === null && !now)) return; setBusy(true); setBad('');
    let ok = false;
    try { ok = isArm ? await beatQuestArmSet(key, cur.at, sel.uid) : (await BEAT_QUEST_STORE.equipStory(key, cur.k, sel.uid, sel.own && sel.own.key !== key ? sel.own.key : '')).ok; } finally { setBusy(false); }
    if (ok) setCand(undefined); else setBad('保存できませんでした。もう一度お試しください。');
  };
  // 戦いで出るボタン(技セットの窓と同じ読み方)。武器の枠ごとに、何番のボタンになるか。武器の無い枠には、代わりに出る自分の技を順に当てる
  const fight = React.useMemo(() => { const f = beatQuestFieldParty(party, st.starter); return beatQuestArmTechSet(f, baseGear, Math.max(0, f.members.indexOf(m))).list; }, [st, key]);
  const own = fight.map((t, i) => ({ t, n: i + 1 })).filter((x) => x.t.from !== 'arm');
  const duty = {}; { const rest = [...own]; for (const s of slots) if (s.at !== undefined && s.w) { const n = fight.findIndex((t) => t.uid === s.w.uid); if (n >= 0) duty[s.id] = { t: fight[n], n: n + 1 }; } for (const s of slots) if (s.at !== undefined && !s.w && rest.length) duty[s.id] = rest.shift(); }
  const X = beatQuestExOf(m.sp), best = slots.some((s) => s.w && beatQuestArmBest(m.sp, s.w));
  const art = (x) => (x.form ? <BeatQuestWeaponArt w={x} /> : x.from === 'dungeon' && typeof rhythmDungeonGearArtSrc === 'function' && rhythmDungeonGearArtSrc(x) ? <img src={rhythmDungeonGearArtSrc(x)} alt="" draggable={false} /> : <BeatQuestItemArt baseId={x.base} rank={bqgRank(x)} />);
  const rarOf = (x) => (x.form ? x.rarity : bqgRealRarity(x)), rarName = (x) => (BEAT_QUEST_RARITY_BY_ID[rarOf(x)] || BEAT_QUEST_RARITIES[0]).name;
  const whose = (c) => (c.on ? '装備中' : c.own ? (c.own.key === key ? (isArm ? BQA_NAMES[c.own.at] : '装備中') : kid(c.own.key)) : '');
  const slotFig = (s, names = true) => {
    const x = s.at !== undefined ? s.w : s.it, on = pick === s.id;
    return (
      <figure key={s.id} className={`${x ? `r${rarOf(x)}` : ''}${s.shut ? ' shut' : ''}`} data-beat-quest-board-slot={s.id}>
        <figcaption>{s.name}</figcaption>
        {s.shut ? <BqgbShut at={s.at} /> : <button type="button" className={`mhqg-tile${x ? ` r${rarOf(x)}` : ' empty'}`} aria-pressed={on} aria-label={x ? `${s.name} ${nameOf(x)}` : `${s.name}を選ぶ`} onClick={() => setPick(on && !names ? '' : s.id)}>
          {x ? <><span className="ic">{art(x)}</span>{x.form && beatQuestArmBest(m.sp, x) ? <i className="bqgb-fav">得意</i> : null}{x.plus ? <i className="pl num">+{x.plus}</i> : null}</> : null}
        </button>}
        {names ? <p>{s.shut ? <b className="need">第{BEAT_QUEST_ARM_SLOT_AT[s.at]}話で開く</b> : <><b style={x ? bqgNameFit(nameOf(x)) : undefined}>{nameOf(x)}</b><small>{x && x.form ? beatQuestArmName(x, m.sp) : s.at !== undefined ? '自分の技' : ''}</small></>}</p> : null}
      </figure>);
  };
  const techCard = (s) => {
    const D = duty[s.id], T = D ? bqgbTechOf(D.t) : null, x = s.w;
    return (
      <button key={s.id} type="button" className={`bqgb-t${x ? ` r${x.rarity}` : ''}${s.shut ? ' shut' : ''}`} data-beat-quest-board-slot={s.id} disabled={s.shut} onClick={() => setPick(s.id)}>
        <span className="n">{D ? <i className="num">{D.n}</i> : null}{s.name}</span>
        <span className="ic">{s.shut ? <img className="lock" src={BQGB_LOCK_ART} alt="" draggable={false} /> : x ? <>{art(x)}{x.plus ? <u className="pl num">+{x.plus}</u> : null}</> : <em className="plus">＋</em>}</span>
        <span className="tx">{s.shut ? <b className="need">第{BEAT_QUEST_ARM_SLOT_AT[s.at]}話で開く</b> : x ? null : <b className="need">ここに武器を持たせる</b>}
          {T ? <>{x ? <b>{T.name}</b> : <small className="own">今は自分の技「{T.name}」</small>}{x ? <span className="say">{T.say}</span> : null}{x ? <BqgbPower v={T.power} /> : null}</> : null}</span>
      </button>);
  };
  const acts = [
    ['grow', '育てる', beatQuestFarmOpen(story, 'plus') ? () => onView('grow', (row[0]) || '') : null], ['tech', '技セット', onTech], ['combo', '合体技', onCombo],
    ['perk', 'アビリティ', beatQuestPerkOn() && !beatQuestStarterLocked(st.starter) ? () => onView('perk') : null, beatQuestPerkWaiting(st, m)],
    ['share', '経験値', st.farmOk && st.farm.exp > 0 && !beatQuestStarterLocked(st.starter) ? () => onView('share') : null],
    ['name', '名前', () => onLook('name')], ['dye', '染める', () => onLook('dye')], ['see', '武器の表示', BEAT_QUEST_WIELD.on() && BEAT_QUEST_GRIP.has(m.sp) ? () => setSee(true) : null],
  ];
  const buttons = <div className="bqgb-acts">{acts.map(([id, label, fn, n]) => <PlateButton key={id} thin data-beat-quest-board-act={id} disabled={!fn} onClick={fn || undefined}>{label}{n ? <BeatQuestPerkBadge n={n} className="at" /> : null}</PlateButton>)}</div>;
  const mon = <div className="bqgb-mon"><img className="bg" src={beatQuestLabMode(story) ? BEAT_QUEST_LAB_BG : 'images/story-bg/forest_night.jpg'} alt="" draggable={false} /><div className="mon"><BeatQuestBody m={BEAT_QUEST_WIELD.dress(m, baseGear)} size={300} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /></div></div>;
  const nums = <div className="bqgb-nums"><div className="f"><span>総合力</span><b className="num">{base.one.toLocaleString()}</b></div><div className="f t"><span>チーム</span><b className="num">{base.all.toLocaleString()}</b></div>{BQG_STAT_ROWS.map(([k, label]) => <div key={k}><span>{label}</span><b className="num">{stats[k].toLocaleString()}</b></div>)}</div>;
  const ex = X ? <div className={`bqgb-ex${best ? ' best' : ''}`}><i>{best ? '真EX' : 'EX'}</i><b>{X.name}</b><small style={JA_WRAP_STYLE}>{jaWrap(best ? `${X.say} ＋${X.up}` : X.say)}</small></div> : null;
  const small = <div className="bqgb-strip">{slots.map((s) => slotFig(s, false))}</div>;
  // 候補の1つ
  const fxText = (it) => { const fx = beatQuestGcOn() && beatQuestGcKind(it) ? beatQuestGcShowFx(it, st.farm) : beatGearBattleFx(it), pv = beatGearPassiveOf(it); return [...BQG_NUM_FX.filter(([k]) => fx[k]).map(([k, t]) => bqgFxText(k, fx[k], t)), pv ? bqgStatCaption(pv.text) : ''].filter(Boolean).slice(0, 2).join('・') || '能力だけが上がる'; };
  // 技の比べ物: 武器を外した時・持っていない時は、代わりに出る自分の技
  const spare = own[0] ? bqgbTechOf(own[0].t) : (() => { const t = beatQuestOwnTechs(m.sp)[0]; return t ? bqgbTechOf(t) : null; })();
  const techOf = (x) => (x ? bqgbTechOf(beatQuestArmTech(x, m.sp)) : spare);
  const grown = (x) => (x ? beatQuestArmTech(x).power / beatQuestArmRoleOf(x.form).power : 0);
  // どちらが良いかは、総合力の1つで決める。威力と逆を向いた時は、そのわけを1行で言う
  const why = (c) => {
    if (!c || c.no || c.on) return '';
    const d = c.force.d, up = isArm && c.x && now ? techOf(c.x).power - techOf(now).power : 0;
    if (c === rec && isArm && beatQuestArmBest(m.sp, c.x) && !best) return '得意な武器なので、EXが真EXになる';
    if (c === rec) return 'この中で、総合力がいちばん上がる';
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
    <button key={c.uid} type="button" className={`bqgb-c r${rarOf(c.x)}${c.no ? ' no' : ''}`} data-beat-quest-board-cand={c.uid} aria-pressed={!!sel && sel.uid === c.uid} onClick={() => { setBad(''); setCand(c.uid); }}>
      <span className="ic">{art(c.x)}</span>
      <span className="tx"><b className="say">{T ? T.say : fxText(c.x)}</b>{T ? <span className="tn"><b>{T.name}</b><BqgbPower v={T.power} /></span> : null}<small>{nameOf(c.x)}{o ? <u className={c.on ? 'on' : ''}>{o}</u> : null}{isArm && beatQuestArmBest(m.sp, c.x) ? <u className="fav">得意</u> : null}</small></span>
      <span className="ds">{c.no ? <span className="ng">{c.no}</span> : c.on ? <span className="ng">今の装備</span> : <><span>総合力</span><BqgbDelta r={c.force} /></>}</span>
      {rec === c ? <span className="rec">おすすめ</span> : null}
    </button>); };
  const side = (x, label) => { const T = isArm ? techOf(x) : null; return (
    <div className={`sd ${label === '今' ? 'now' : 'nx'}`}><p className="lb"><i>{label}</i><span>{x ? nameOf(x) : isArm ? '自分の技' : 'なし'}</span></p>
      <div className="bd"><span className="ic">{x ? art(x) : <img src={beatQuestFaceSrc(m.sp)} alt="" draggable={false} />}</span><b className="nm">{T ? T.name : x ? '' : 'なし'}{T ? <BqgbPower v={T.power} /> : null}</b></div>
      <p className="say">{T ? T.say : x ? fxText(x) : '—'}</p>{T ? <p className="tags">{T.tags.map(([k, t]) => <i key={t} className={k}>{t}</i>)}</p> : null}</div>); };
  const detail = sel ? (
    <section className="bqgb-d" data-beat-quest-board-detail={sel.uid || ''}>
      <div className={`cmp${sel.on ? ' one' : ''}`}>{side(now, '今')}{sel.on ? null : side(sel.x, sel.uid === null ? '外す' : sel === rec ? 'おすすめ' : '候補')}</div>
      {sel.no ? <p className="msg">{sel.no}</p> : <div className="vd"><span>総合力</span><s className="num">{sel.force.now.toLocaleString()}</s>{sel.on ? null : <><i>→</i><b className="num">{sel.force.next.toLocaleString()}</b><BqgbDelta r={sel.force} /></>}
        {isArm || sel.on ? null : <span className="mo">{[...sel.rows].filter((r) => r.d).slice(0, 4).map((r) => <span key={r.label}>{r.label}<BqgbDelta r={r} /></span>)}</span>}</div>}
      {sel.no ? null : <p className="why">{sel.on ? '今の装備' : why(sel)}</p>}
      {sel.own && sel.own.key !== key ? <p className="msg">{kid(sel.own.key)}から外して付け替える</p> : null}{bad ? <p className="msg" role="alert">{bad}</p> : null}
    </section>) : <section className="bqgb-d"><p className="msg">この枠の装備はありません。クエストの戦利品で入手できます。</p></section>;
  const foot = <div className="bqgb-ft"><PlateButton thin data-beat-quest-board-back onClick={() => setPick('')}>装備へ戻る</PlateButton>{now ? <PlateButton thin data-beat-quest-board-off aria-pressed={!!sel && sel.uid === null} onClick={() => { setBad(''); setCand(null); }}>外す</PlateButton> : null}
    <PlateButton className="go" data-beat-quest-board-go disabled={busy || !sel || !!sel.no || sel.on || (sel.uid === null && !now)} onClick={() => void go()}>{sel && sel.uid === null ? '外す ▶' : sel && sel.on ? '装備中' : '装備する ▶'}</PlateButton></div>;
  const cands = <div className="bqgb-list" data-beat-quest-board-list ref={beatQuestMoreRef}>{list.map(candBtn)}</div>;
  return (
    <div data-mh-screen data-beat-quest-gear="board" data-look={look} data-wide={wide ? '1' : '0'} data-pick={cur ? '1' : '0'} className="mhqg bqgb"><BeatQuestGearStyle /><style>{BQGB_CSS + (wide ? BQGB_WIDE_CSS : BQGB_TALL_CSS)}</style>
      {head}{who}
      {cur ? <main>{small}{detail}{cands}{foot}</main>
        : look === 'a' ? <main><div className="bqgb-top">{mon}{nums}</div><div className="bqgb-r"><p className="bqgb-h">戦いで使う技<small>番号は戦いのボタンの順</small></p><div className="bqgb-ts">{slots.slice(0, 4).map(techCard)}</div>{ex}<div className="bqgb-slots">{slots.slice(4).map((s) => slotFig(s))}</div></div>{buttons}</main>
          : <main><div className="bqgb-doll"><div className="col">{slots.slice(4, 6).map((s) => slotFig(s))}</div>{mon}<div className="col">{slots.slice(6).map((s) => slotFig(s))}</div></div>{nums}<div className="bqgb-r"><p className="bqgb-h">戦いで使う技<small>番号は戦いのボタンの順</small></p><div className="bqgb-ts">{slots.slice(0, 4).map(techCard)}</div>{ex}</div>{buttons}</main>}
      {see ? <ModalSheet title="武器の表示" onClose={() => setSee(false)}><div className="bqgb-see"><BeatQuestWieldSeeLamps m={m} name={m.name || beatQuestMonName(m.sp)} /></div></ModalSheet> : null}
    </div>
  );
};

const BQGB_CSS = `
.bqgb{--up:#7dfa8f;--dn:#ff9c8f}
.bqgb>main{flex:1 1 0;min-height:0;min-width:0;display:flex;flex-direction:column;gap:6px;padding:6px 10px calc(8px + var(--mh-sa-bottom,0px))}
.bqgb em,.bqgb i,.bqgb u,.bqgb s{font-style:normal;text-decoration:none}
.bqgb em{font-weight:900;white-space:nowrap}.bqgb em.up{color:var(--up)}.bqgb em.dn{color:var(--dn)}.bqgb em.eq{color:#b9a98c}
.bqgb .ic{position:absolute;inset:0;display:block}.bqgb .ic :is(img,svg,canvas){position:absolute;left:6%;top:4%;width:88%;height:88%;object-fit:contain;pointer-events:none}
.bqgb figure{margin:0;min-width:0;text-align:center;container-type:inline-size;--rc:#e8dcc4}
.bqgb figure.rU,.bqgb .bqgb-c.rU{--rc:#8ec5ff}.bqgb figure.rR,.bqgb .bqgb-c.rR{--rc:#d9a4ff}.bqgb figure.rL,.bqgb .bqgb-c.rL{--rc:#ffc46b}
.bqgb figcaption{height:14px;font-size:11px;line-height:14px;color:#ebd6b8;white-space:nowrap}
.bqgb .mhqg-tile{width:100%;height:var(--t);aspect-ratio:auto;min-width:0}
.bqgb figure p{margin:2px 0 0;line-height:14px;overflow:hidden}
.bqgb figure p b{display:block;height:14px;font-size:11px;font-weight:900;color:var(--rc);white-space:nowrap;overflow:hidden}
.bqgb figure p small{display:block;height:13px;font-size:10px;line-height:13px;color:#ffe08a;white-space:nowrap;overflow:hidden}
.bqgb figure p b.need{font-size:12px;height:27px;line-height:27px;color:#ffe7b0;letter-spacing:-.02em}
.bqgb .mhqg-tile.bqgb-shut{display:block;overflow:hidden;border:0;background:#1b130c url("images/ui/beat-quest-battle/battle-command-desk.png") center/220%;box-shadow:inset 0 0 0 2px #59422a,inset 0 0 14px #000}
.bqgb .bqgb-shut img{position:absolute;left:50%;top:50%;width:calc(var(--t) * 1.3);height:calc(var(--t) * 1.3);max-width:none;transform:translate(-50%,-50%);object-fit:contain}
.bqgb .bqgb-fav{position:absolute;left:0;top:0;z-index:2;padding:0 4px;font-size:10px;line-height:15px;font-weight:900;color:#fff;background:#b3261e}
.bqgb-mon{position:relative;min-width:0;min-height:0;overflow:hidden;border:1px solid #826441}
.bqgb-mon>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:64% 30%;filter:brightness(.74)}
.bqgb-mon .mon{position:absolute;inset:6% 0 0;display:flex;align-items:flex-end;justify-content:center}
.bqgb-mon .mon img{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 4px 4px #04060c99)}
.bqgb-mon .mon img[data-wield]{transform-origin:50% 100%}.bqgb-mon .mon:has(img[data-wield]){inset:20% 13% 0}
.bqgb-nums{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));color:#302215;background:#d7b582 var(--gw-cloth) center/cover}
.bqgb-nums>div{min-width:0;display:flex;flex-direction:column;justify-content:center;text-align:center;border:0 solid #8a6c4299}
.bqgb-nums span{font-size:11px;line-height:13px;color:#4c3823;white-space:nowrap}.bqgb-nums b{font-size:18px;line-height:21px;font-weight:900}.bqgb-nums .f b{font-size:22px;line-height:25px}.bqgb-nums .f.t b{font-size:18px}
.bqgb-acts{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.mhqg.bqgb .bqgb-acts .mhg-plate{position:relative;overflow:visible;width:100%;height:44px;min-height:44px;margin:0;padding:0;font-size:13px;line-height:1.1;white-space:nowrap;border-image-source:var(--gw-button)}
.bqgb-ex{flex:none;display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:8px;align-items:center;padding:4px 10px;background:#2a1c12;border:1px solid #8a6a35;color:#fff4d8}
.bqgb-ex i{grid-row:1 / span 2;font-size:18px;font-weight:900;color:#d8b56a}.bqgb-ex b{font-size:14px;line-height:18px}.bqgb-ex small{font-size:11px;line-height:14px}
.bqgb-ex.best{background:#f3e3bd;color:#2c1a0c;border-color:#f5b942}.bqgb-ex.best i{color:#b3261e}
.bqgb-strip{flex:none;display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px;--t:40px}
.bqgb-strip figcaption{font-size:10px;letter-spacing:-.04em}.bqgb-strip .bqgb-fav,.bqgb-strip .pl{display:none}
.mhqg.bqgb .bqgb-strip .mhqg-tile[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:-1px}
.bqgb-d{flex:none;color:#302214;padding:7px 9px;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch;--up:#1c6b34;--dn:#a3301c}
.bqgb-d p{margin:0}.bqgb-d em.eq{color:#7a6547}
.bqgb-d .cmp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.bqgb-d .cmp.one{grid-template-columns:minmax(0,1fr)}
.bqgb-d .sd{min-width:0;padding:4px 6px;border:1px solid #aa906c;background:#fff6dd66}.bqgb-d .sd.nx{border:2px solid #b3261e;background:#fffaf0}
.bqgb-d .lb{display:flex;gap:5px;align-items:center;font-size:11px;line-height:16px;color:#5a452c;white-space:nowrap;overflow:hidden}.bqgb-d .lb i{flex:none;padding:0 5px;font-weight:900;color:#fff3d6;background:#6b5137}.bqgb-d .nx .lb i{background:#b3261e}.bqgb-d .lb span{overflow:hidden;text-overflow:ellipsis}
.bqgb-d .bd{display:grid;grid-template-columns:40px minmax(0,1fr);gap:6px;align-items:center;margin:3px 0}.bqgb-d .bd .ic{position:relative;inset:auto;width:40px;height:40px;background:#2a2019}
.bqgb-d .nm{min-width:0;font:900 15px/17px var(--bq-serif,serif);color:#2c1a0c;overflow-wrap:anywhere}.bqgb-d .nm .pw{display:flex;margin-top:2px;font-family:sans-serif}
.bqgb-d .say{font-size:13px;line-height:17px;font-weight:900;min-height:34px;color:#2c1a0c;word-break:auto-phrase;overflow-wrap:anywhere}
.bqgb-d .tags{display:flex;flex-wrap:wrap;gap:3px}.bqgb-d .tags i{padding:0 5px;font-size:10px;line-height:15px;font-weight:900;color:#fff;background:#8c3020;white-space:nowrap}.bqgb-d .tags i.heal{background:#1c6b34}.bqgb-d .tags i.buff{background:#1f5c86}.bqgb-d .tags i.weak{background:#64408a}
.bqgb-d .vd{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px;margin-top:4px;font-size:12px;line-height:26px;white-space:nowrap}.bqgb-d .vd s{font-size:15px;color:#6a5336}.bqgb-d .vd b{font-size:22px;font-weight:900}.bqgb-d .vd>em{font-size:18px}.bqgb-d .vd .mo{flex-basis:100%;display:flex;flex-wrap:wrap;gap:0 10px;line-height:17px}
.bqgb-d .why{font-size:12px;line-height:16px;font-weight:900;color:#5a2a12}
.bqgb-d .msg{font-size:12px;line-height:17px;font-weight:900;color:#8c3020}
.bqgb .pw{display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;white-space:nowrap}.bqgb .pips{display:inline-flex;gap:2px}.bqgb .pips i{width:8px;height:9px;background:#0003;box-shadow:inset 0 0 0 1px #8a6c42;transform:skewX(-14deg)}.bqgb .pips i.on{background:#f08a24;box-shadow:inset 0 0 0 1px #7a3a08}
.bqgb-h{flex:none;margin:0;display:flex;align-items:baseline;gap:8px;font-size:13px;line-height:17px;font-weight:900;color:#fff3cf}.bqgb-h small{font-size:10px;color:#d9c6a2}
.bqgb-r{min-width:0;min-height:0;display:flex;flex-direction:column;gap:5px}
.bqgb-ts{display:grid;gap:5px}
.bqgb-t{position:relative;min-width:0;margin:0;padding:3px 6px 4px 4px;display:grid;grid-template-columns:var(--w) minmax(0,1fr);grid-template-rows:15px minmax(0,1fr);column-gap:7px;text-align:left;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch;background:none;--rc:#e8dcc4}
.bqgb-t:active:enabled{transform:translateY(2px)}
.bqgb-t.rU{--rc:#8ec5ff}.bqgb-t.rR{--rc:#d9a4ff}.bqgb-t.rL{--rc:#ffc46b}
.bqgb-t .n{grid-column:1 / -1;display:flex;align-items:center;gap:4px;font-size:10px;line-height:15px;color:#6a5336;white-space:nowrap}.bqgb-t .n i{width:15px;height:15px;display:grid;place-items:center;border-radius:50%;font-size:10px;font-weight:900;color:#fff3d6;background:#b3261e}
.bqgb-t .ic{position:relative;inset:auto;width:var(--w);height:var(--w);align-self:center;background:#2a2019;border-bottom:2px solid var(--rc)}
.bqgb-t .ic .lock{left:-14%;top:-14%;width:128%;height:128%}.bqgb-t .ic{overflow:hidden}
.bqgb-t .plus{position:absolute;inset:0;display:grid;place-items:center;font-size:24px;color:#ffe08a}.bqgb-t .pl{position:absolute;right:1px;top:1px;padding:0 3px;font-size:10px;line-height:13px;font-weight:900;color:#fff;background:#000a}
.bqgb-t .tx{min-width:0;align-self:center;display:flex;flex-direction:column;gap:1px}.bqgb-t .tx b{font-size:14px;line-height:17px;font-weight:900;overflow-wrap:anywhere}.bqgb-t .say{font-size:11px;line-height:14px;font-weight:700;word-break:auto-phrase;overflow-wrap:anywhere}
.bqgb-t .tx b.need{font-size:12px;line-height:16px;color:#8c3020;word-break:auto-phrase}.bqgb-t .own{font-size:10px;line-height:14px;color:#5a452c}
.bqgb-t.shut{color:#f3dfb8;border:0;background:#1b130c url("images/ui/beat-quest-battle/battle-command-desk.png") center/200%;box-shadow:inset 0 0 0 2px #59422a,inset 0 0 14px #000}.bqgb-t.shut .n,.bqgb-t.shut .own{color:#d9c6a2}.bqgb-t.shut .ic{background:none;border:0}.bqgb-t.shut .tx b.need{font-size:13px;color:#ffe7b0}
.bqgb-list{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px 2px 4px}
.bqgb-c{position:relative;min-width:0;margin:0;color:#fff4de;background:#332c26;border:1px solid #8e7657;text-align:left;--rc:#e8dcc4}
.bqgb-c>.ic{position:relative;inset:auto;flex:none;background:#1d1712;border-bottom:2px solid var(--rc)}
.bqgb-c b{color:var(--rc);font-weight:900}.bqgb-c small{font-size:11px;line-height:14px;color:#e3d0b0;white-space:nowrap}.bqgb-c u{margin-left:5px;padding:0 5px;border-radius:7px;font-size:10px;font-weight:900;color:#2c1a0c;background:#d8c79c}.bqgb-c u.on{background:#ffe08a}
.bqgb-c .ds>span{white-space:nowrap;font-size:12px;line-height:16px;font-weight:700}.bqgb-c .ds em{margin-left:3px;font-size:13px}.bqgb-c .ds>span:first-child em{font-size:16px}.bqgb-c .ds .ng{color:#cbb896;font-size:11px}
.bqgb-c.no{opacity:.55}
.bqgb-c[aria-pressed="true"]{outline:3px solid #fde047;outline-offset:-2px;background:#4d3f2d}
.bqgb-c>.rec{position:absolute;z-index:3;top:-8px;left:-2px;width:74px;height:19px;display:grid;place-items:center;font-size:11px;font-weight:900;line-height:1;color:#eaffd9;text-shadow:0 1px 2px #03240c;background:url('images/ui/battle-cards/plate-green.webp') center/100% 100% no-repeat}
.bqgb-c .say{display:block;font-size:13px;line-height:17px;color:#fff6df;white-space:normal;word-break:auto-phrase;overflow-wrap:anywhere}
.bqgb-c .tn{display:flex;flex-wrap:wrap;align-items:center;gap:0 8px}.bqgb-c .tn b{font-size:12px;line-height:16px;color:#ffe08a}.bqgb-c small{overflow:hidden;text-overflow:ellipsis;color:var(--rc)}.bqgb-c u.fav{color:#fff;background:#b3261e}
.bqgb-c .ds>em{margin:0;font-size:17px}.bqgb-c .ds>span{font-size:10px;line-height:13px}.bqgb-c .pips i{background:#fff2}
[data-look="a"] .bqgb-list{display:grid;gap:7px;align-content:start}
[data-look="a"] .bqgb-c{display:grid;grid-template-columns:50px minmax(0,1fr) auto;gap:8px;align-items:center;min-height:62px;padding:5px 8px 5px 5px}
[data-look="a"] .bqgb-c>.ic{width:50px;height:50px}[data-look="a"] .bqgb-c .tx{min-width:0;display:grid}[data-look="a"] .bqgb-c .ds{display:grid;justify-items:end}[data-look="a"] .bqgb-c>.rec{left:auto;right:6px}
[data-look="b"] .bqgb-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 6px;align-content:start}
[data-look="b"] .bqgb-c{display:grid;grid-template-columns:44px minmax(0,1fr);gap:3px 6px;align-content:start;padding:6px}
[data-look="b"] .bqgb-c>.ic{width:44px;height:44px;grid-row:1}[data-look="b"] .bqgb-c .ds{grid-column:2;grid-row:1;display:grid;justify-items:end;align-content:center}[data-look="b"] .bqgb-c .tx{grid-column:1 / -1;min-width:0;display:grid;gap:1px}[data-look="b"] .bqgb-c .say{min-height:34px}
.bqgb-ft{flex:none;display:flex;gap:6px}.mhqg.bqgb .bqgb-ft .mhg-plate{flex:1 1 0;min-width:0;height:48px;min-height:48px;margin:0;padding:0 4px;font-size:13px;white-space:nowrap}.mhqg.bqgb .bqgb-ft .mhg-plate:not(.go){border-image-source:var(--gw-button)}.mhqg.bqgb .bqgb-ft .go{flex:2 1 0;font-size:16px}
.bqgb-see .see{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px}
.bqgb-doll{flex:1 1 0;min-height:0;display:grid;gap:6px}.bqgb-doll .col{min-width:0;min-height:0}`;
const BQGB_TALL_CSS = `
[data-look="a"] .bqgb-top{flex:1 1 0;min-height:84px;max-height:230px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr)}
[data-look="a"] .bqgb-nums .f{grid-column:1/-1}[data-look="a"] .bqgb-nums>div{border-bottom-width:1px}
[data-look="a"] .bqgb-r{flex:none}[data-look="a"] .bqgb-ts{--w:46px;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(82px,auto)}
[data-look="a"] .bqgb-slots{--t:clamp(42px,7dvh,62px);display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}
[data-look="b"][data-pick="0"]>main{--t:clamp(40px,7.4dvh,70px)}
[data-look="b"] .bqgb-doll{flex:1 1 0;min-height:120px;max-height:240px;grid-template-columns:76px minmax(0,1fr) 76px}[data-look="b"] .bqgb-doll .col{display:grid;align-content:space-between}
[data-look="b"] .bqgb-r{flex:none}[data-look="b"] .bqgb-ts{--w:42px;grid-auto-rows:minmax(50px,auto);gap:4px}
[data-look="b"] .bqgb-t{grid-template-columns:52px var(--w) minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-items:center}[data-look="b"] .bqgb-t .n{grid-column:1;flex-direction:column;gap:2px;font-size:11px}[data-look="b"] .bqgb-t .n i{width:20px;height:20px;font-size:13px}
[data-look="b"] .bqgb-t .tx{flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:0 8px}[data-look="b"] .bqgb-t .say{flex-basis:100%;order:3}
[data-look="b"] .bqgb-nums{flex:none;grid-template-columns:1.3fr 1.2fr repeat(4,1fr);padding:3px 0}[data-look="b"] .bqgb-nums>div+div{border-left-width:1px}[data-look="b"] .bqgb-nums b{font-size:15px;line-height:18px}[data-look="b"] .bqgb-nums .f b{font-size:18px}[data-look="b"] .bqgb-nums .f.t b{font-size:16px}
@media(max-width:345px){.bqgb>main{gap:4px;padding-inline:6px}[data-look="a"] .bqgb-nums b{font-size:14px;line-height:15px}[data-look="a"] .bqgb-nums .f b{font-size:17px;line-height:17px}[data-look="a"] .bqgb-nums .f.t b{font-size:14px;line-height:14px}.bqgb-nums span{font-size:10px;line-height:11px}
 .mhqg.bqgb .bqgb-acts{gap:3px}.mhqg.bqgb .bqgb-acts .mhg-plate{font-size:12px}.bqgb-strip{--t:34px;gap:3px}.bqgb-r{gap:3px}.bqgb-h small{display:none}
 [data-look="a"] .bqgb-ts{--w:36px;gap:3px;grid-auto-rows:minmax(66px,auto)}.bqgb-t .tx b{font-size:12px;line-height:14px}.bqgb-t .say{font-size:10px;line-height:12px}[data-look="a"] .bqgb-ex{display:none}[data-look="a"] .bqgb-slots figure p{display:none}
 [data-look="b"] .bqgb-doll{grid-template-columns:60px minmax(0,1fr) 60px;min-height:104px}[data-look="b"] .bqgb-doll figure p{display:none}[data-look="b"] .bqgb-ts{--w:34px;grid-auto-rows:minmax(40px,auto);gap:3px}[data-look="b"] .bqgb-ex{display:none}[data-look="b"] .bqgb-nums b{font-size:13px}[data-look="b"] .bqgb-nums .f b{font-size:15px}[data-look="b"] .bqgb-nums .f.t b{font-size:14px}}`;
const BQGB_WIDE_CSS = `
.mhqg.bqgb.bqgb{display:grid;grid-template-columns:304px minmax(0,1fr);grid-template-rows:auto minmax(0,1fr)}.mhqg.bqgb.bqgb>main{grid-column:1 / -1;grid-row:2}
.bqgb>main{gap:5px;padding-block:5px calc(5px + var(--mh-sa-bottom,0px))}
[data-pick="0"]>main{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:6px 10px}
[data-pick="0"] .bqgb-acts{grid-column:1;grid-row:2}[data-pick="0"] .bqgb-r{grid-column:2;grid-row:1 / -1;justify-content:space-between}
[data-look="a"] .bqgb-top{grid-column:1;grid-row:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}[data-look="a"] .bqgb-nums .f{grid-column:1/-1}
[data-look="a"] .bqgb-ts{--w:44px;grid-template-columns:repeat(2,minmax(0,1fr));grid-auto-rows:minmax(70px,auto)}[data-look="a"] .bqgb-slots{--t:44px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px 6px}
[data-look="a"] .bqgb-slots figure p small{display:none}
[data-look="b"][data-pick="0"]>main{--t:52px;grid-template-rows:minmax(0,1fr) auto auto}[data-look="b"] .bqgb-doll{grid-column:1;grid-row:1;grid-template-columns:72px minmax(0,1fr) 72px}[data-look="b"] .bqgb-doll .col{display:grid;align-content:space-between}[data-look="b"] .bqgb-doll figure p small{display:none}
[data-look="b"] .bqgb-nums{grid-column:1;grid-row:2;grid-template-columns:1.3fr 1.2fr repeat(4,1fr)}[data-look="b"] .bqgb-nums b{font-size:14px;line-height:17px}[data-look="b"] .bqgb-nums .f b{font-size:17px}[data-look="b"] .bqgb-nums .f.t b{font-size:15px}[data-look="b"][data-pick="0"] .bqgb-acts{grid-row:3}
[data-look="b"] .bqgb-ts{--w:44px;grid-auto-rows:minmax(54px,auto);gap:4px}[data-look="b"] .bqgb-t{grid-template-columns:52px var(--w) minmax(0,1fr);grid-template-rows:minmax(0,1fr);align-items:center}[data-look="b"] .bqgb-t .n{grid-column:1;flex-direction:column;gap:2px;font-size:11px}[data-look="b"] .bqgb-t .n i{width:20px;height:20px;font-size:13px}
[data-look="b"] .bqgb-t .tx{flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:0 8px}[data-look="b"] .bqgb-t .say{flex-basis:100%;order:3;font-size:12px}
[data-pick="1"]>main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);grid-template-rows:auto minmax(0,1fr) auto;gap:5px 10px}
[data-pick="1"] .bqgb-strip{grid-column:1;grid-row:1}[data-pick="1"] .bqgb-d{grid-column:1;grid-row:2;min-height:0;overflow-y:auto}[data-pick="1"] .bqgb-ft{grid-column:1;grid-row:3}[data-pick="1"] .bqgb-list{grid-column:2;grid-row:1 / -1}
.bqgb-strip{--t:32px}.bqgb-strip figcaption{height:12px;line-height:12px}.bqgb-d{padding:3px 8px}.mhqg.bqgb .bqgb-ft .mhg-plate{height:44px;min-height:44px}
@media (orientation:landscape) and (max-height:345px),(orientation:portrait) and (max-width:345px){.bqgb-ex{display:none}.bqgb-h small{display:none}[data-look="a"] .bqgb-ts{--w:36px;gap:3px;grid-auto-rows:minmax(58px,auto)}[data-look="a"] .bqgb-slots{--t:38px}.bqgb-t .tx b{font-size:12px;line-height:14px}.bqgb-t .say{font-size:10px!important;line-height:12px}
 .bqgb-nums .f b{font-size:16px;line-height:17px}.bqgb-nums b{font-size:13px;line-height:14px}.bqgb-nums span{font-size:10px;line-height:11px}.mhqg.bqgb .bqgb-acts .mhg-plate{font-size:11px}[data-look="b"] .bqgb-ts{--w:36px;grid-auto-rows:minmax(42px,auto);gap:3px}[data-look="b"][data-pick="0"]>main{--t:38px}[data-look="b"] .bqgb-doll figure p{display:none}[data-look="b"] .bqgb-doll{grid-template-columns:46px minmax(0,1fr) 46px}
 [data-look="b"] .bqgb-nums b,[data-look="b"] .bqgb-nums .f b{font-size:13px}.bqgb-strip{--t:26px;gap:2px}}`;
