// ==================== ビートクエスト: 隊を見る(社長 r1226-920・923・932〜934) ====================
// フレンドのプロフィールとランキングの行から、その人の「今の隊」(3体の姿・総合力・Lv.・装備・技)を見る。見るだけで、変えるボタンは無い
//   公開の印は 10-core の BEAT_QUEST_VISIT_RELEASE の1つだけ。切の間は、画面も通信も出ない
//   送るのは番号だけで、絵は送らない。見る側の端末で描く。総合力と能力は、送った人の端末の数字をそのまま出す(計算し直さない)
//   見せる切り替えは2つ(フレンド / ランキングの人)。ブリーダーごとにサーバーで持ち、見せない相手には中身を返さない。「見せない」と「まだ届いていない」は、画面でも分けない
//   2台で遊ぶ人は、後から送った方が残る。データ1〜3は、今遊んでいるデータの隊
const beatQuestVisitOn = () => BEAT_QUEST_VISIT_RELEASE === true && beatQuestRecordRankOn();
const BEAT_QUEST_VISIT_KEY = 'mh_beat_quest_visit_sent_v1'; // 送った控え(データ1〜3で1つ)。{ v:1, owner, sum(中身のしるし), at }。無い・壊れていれば、もう1度送るだけ
const BEAT_QUEST_VISIT_GAP_MS = 3 * 60 * 1000, BEAT_QUEST_VISIT_AGAIN_MS = 24 * 3600 * 1000, BEAT_QUEST_VISIT_CACHE_MS = 60 * 1000;
// 送る・受け取る形(番号だけ)。{ v:2, t:'trial'(体験版)|'main'(本公開), m:[3体まで] }
//   1体 = { s:種族, n:付けた名前, c:[染めの色], a:覚醒の段, l:Lv, f:総合力, p:[攻撃,防御,ライフ,素早さ], o:開いた武器の枠, w:[武器か0 ×4], g:[防具か0, アクセか0 ×3], h:[見せない部位], q:[戦いで使う技の並び], k:[[節目のLv, 選んだアビリティ]] }
//   技の並び = 'w0'(0番の枠の武器の技)・'w0:2'(その武器の2つ目の技)・自分の技の番号。アビリティと刻印は、技の数に効くので、本人の画面と同じ数を出すために要る。q と k は版2で足した(版1の隊も読める)
//   武器 = [形, 装備ランク, レア度, 強化, 重ねた数, 付けた名前, [染め], [[刻印, 数]], 技の系統, 専用の番号] / 防具・アクセ = [土台, 装備ランク, レア度, 強化, ★, 重ねた数, [[刻印, 数]]]
//   形を替える時は、サーバーの確かめも一緒に替える(違う形は断られる)
const bqvInt = (v, hi) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0), bqvArr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
// ── 送る中身を作る ──
const bqvColors = (l, n) => bqvArr(l, n).map((c) => (typeof c === 'string' && /^[A-Za-z0-9_#:@.,-]{1,32}$/.test(c) ? c : null)), bqvInsc = (l) => bqvArr(l, 4).filter((x) => x && /^[A-Za-z0-9_]{1,24}$/.test(x.id) && Number.isFinite(x.v)).map((x) => [x.id, bqvInt(x.v, 999)]);
const BQV_TECH_RE = /^[A-Za-z0-9_:.-]{1,48}$/;
const bqvNick = (v) => beatQuestRecordName(beatQuestLookName(typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f]/g, '') : ''));
// 今の隊 → 送る形。隊が読めない時は null
const beatQuestVisitWire = (st, story) => {
  const field = beatQuestFieldParty(st.party, st.starter).members, equip = beatQuestEquipOf(st, true), force = beatQuestForceRows(st, equip), armsOn = beatQuestArmsOn(st); if (!force.length || !(beatQuestForceTotal(force) > 0)) return null;
  const items = new Map((((equip.common && equip.common.gear) || equip.gear || {}).items || []).map((x) => [x.uid, x])), worn = (equip.storyEquip && equip.storyEquip.members) || {}, see = beatQuestWearSee(), hold = beatQuestWieldSee();
  const P = beatQuestFieldParty(st.party, st.starter), perks = equip.talent ? equip.talent.perks : {};
  return { v: 2, t: beatQuestRecordRankSeason(), m: field.slice(0, 3).map((m, no) => {
    const key = beatQuestMemberKey(m), lv = beatQuestLevelOf(m.exp, m.aw).lv, s = bqgStatsOf(m, beatQuestMemberEquipFx(equip, key, m.sp, lv).fx, armsOn, equip), f = force.find((x) => x.key === key), row = (equip.arms && Object.hasOwn(equip.armWield || {}, key) && equip.armWield[key]) || [], g = Object.hasOwn(worn, key) ? worn[key] : null;
    const off = (Object.hasOwn(see.off, key) && see.off[key]) || [], open = Math.max(1, Math.min(4, beatQuestArmSlotsAt(beatQuestArmReach(story))));
    return { s: m.sp, n: bqvNick(m.name), c: bqvColors(m.colors, 8), a: bqvInt(m.aw, 9), l: Math.max(1, bqvInt(lv, 999)), f: bqvInt(f && f.v, 9999999), p: [s.atk, s.def, s.hp, s.speed].map((v) => bqvInt(v, 9999999)), o: open,
      w: [0, 1, 2, 3].map((i) => { const w = i < open && row[i] ? equip.arms.items.find((x) => x.uid === row[i]) : null; return w ? [w.form, bqvInt(w.tier, 99), w.rarity, bqvInt(w.plus, 999), bqvInt(w.dup, 999), bqvNick(w.nick), bqvColors(w.dye, 4), bqvInsc(w.insc), Math.max(1, bqvInt(w.line, 99)), typeof w.uniq === 'string' && /^[A-Za-z0-9_]{1,24}$/.test(w.uniq) ? w.uniq : ''] : 0; }),
      g: [g && g.armor, ...[0, 1, 2].map((i) => g && g.acc && g.acc[i])].map((u) => { const x = u ? items.get(u) : null; return x ? [x.base, bqvInt(x.armorTier, 99), x.rarity, bqvInt(x.plus, 999), Math.max(1, bqvInt(x.star, 99)), bqvInt(beatQuestGcDup(equip.farm || st.farm, x.uid), 999), bqvInsc(x.insc)] : 0; }),
      h: [...(!hold.all || hold.off.includes(key) ? ['weapon'] : []), ...BEAT_QUEST_WEAR_PARTS.map(([p]) => p).filter((p) => see.all.includes(p) || off.includes(p))],
      q: beatQuestArmTechSet(P, equip, no).list.map((t) => { const a = /^wa:([\w-]+?)(:2)?$/.exec(t.id), i = a ? row.indexOf(a[1]) : -1; return a ? (i >= 0 ? `w${i}${a[2] || ''}` : '') : t.id; }).filter((x) => BQV_TECH_RE.test(x)).slice(0, 4),
      k: beatQuestPerkList(perks, key, m.sp, lv).map((x) => [x.step, x.id]) };
  }) };
};
// 中身のしるし(同じ中身を2回送らないため)
const beatQuestVisitSum = (text) => { let a = 5381, b = 52711; for (let i = 0; i < text.length; i++) { const c = text.charCodeAt(i); a = (Math.imul(a, 33) ^ c) >>> 0; b = (Math.imul(b, 31) + c) >>> 0; } return `${text.length.toString(36)}-${a.toString(36)}-${b.toString(36)}`; };
const beatQuestNormalizeVisitSent = (raw) => { const o = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.v === 1 ? raw : {}; return { v: 1, owner: typeof o.owner === 'string' ? o.owner.slice(0, 100) : '', sum: typeof o.sum === 'string' ? o.sum.slice(0, 40) : '', at: bqvInt(o.at, 1e14) }; };
// 送るか。中身が変わった時だけ・前に送ってから3分あける。変わっていなくても1日に1回は送る(別の端末が後から送った時に、遊んでいる方の隊へ戻すため)
const beatQuestVisitNeed = (sent, owner, sum, now) => { const gone = Math.abs(now - sent.at); return sent.owner !== owner || (sent.sum !== sum ? gone >= BEAT_QUEST_VISIT_GAP_MS : gone >= BEAT_QUEST_VISIT_AGAIN_MS); };

// ── 通信 ──(34-friends-api.jsx の friendsPlayCall と同じ型。関数が無い(404)のを friendsWithKey へ渡さない。渡すと、ほかのフレンドの通信まで古い道へ戻る)
const BEAT_QUEST_VISIT_NET = { missing: false, job: null, rest: 0, cache: new Map() };
const beatQuestVisitCall = async (idRaw, name, args = {}) => {
  const id = friendsSafeId(idRaw), N = BEAT_QUEST_VISIT_NET; if (!beatQuestVisitOn() || N.missing || !id) return null;
  try {
    const { used, value } = await friendsWithKey(id, (key) => friendsRpc(name, { p_id: id, p_key: key, ...args }).catch((error) => { if (!friendsRpcMissing(error)) throw error; N.missing = true; return null; }));
    return !N.missing && used && value && typeof value === 'object' && !Array.isArray(value) ? value : null;
  } catch (_) { return null; }
};
// 今の隊を送る。入口を開いた時・話をクリアして地図へ戻った時・順位を開いた時(beatQuestRecordSend と同じ所)に呼ぶ。失敗しても遊びは止めない
const beatQuestVisitSend = (story) => {
  const N = BEAT_QUEST_VISIT_NET; if (!beatQuestVisitOn() || !beatQuestRecordRankSendOn() || !story || N.missing) return Promise.resolve(false);
  if (N.job) return N.job; if (Date.now() < N.rest) return Promise.resolve(false);
  const store = BEAT_QUEST_STORE, slot = beatQuestSlotToken(); if (!beatQuestSlotCanAct(slot)) return Promise.resolve(false);
  const job = (async () => {
    const id = friendsSafeId((await ensureBreederId()) || ''), sent = beatQuestNormalizeVisitSent(await storeGet(BEAT_QUEST_VISIT_KEY, null, false)); if (!id) return false;
    if (store !== BEAT_QUEST_STORE || !beatQuestSlotCanAct(slot)) return false; // 待っている間にデータ1〜3を替えた時は送らない
    const body = beatQuestVisitWire(store.get(), story); if (!body) return false;
    const sum = beatQuestVisitSum(JSON.stringify(body)); if (!beatQuestVisitNeed(sent, id, sum, Date.now())) return false;
    N.rest = Date.now() + BEAT_QUEST_VISIT_GAP_MS; // 届かなくても・断られても、同じだけ空ける
    const got = await beatQuestVisitCall(id, 'beat_quest_party_put', { p_body: body }); if (!got || got.ok !== true) return false;
    await storeSet(BEAT_QUEST_VISIT_KEY, { v: 1, owner: id, sum, at: Date.now() }, false); return true;
  })().catch(() => false).finally(() => { N.job = null; });
  N.job = job; return job;
};
// 1人ぶんを読む。{ body(無ければ null), friend, rank(自分の時だけ) }。通信できない時は null。同じ人は1分のあいだ読み直さない
const beatQuestVisitFetch = async (self, other, fresh = false) => {
  const C = BEAT_QUEST_VISIT_NET.cache, key = `${self}>${other}`, hit = C.get(key); if (!fresh && hit && Date.now() - hit.at < BEAT_QUEST_VISIT_CACHE_MS) return hit.v;
  const got = await beatQuestVisitCall(self, 'beat_quest_party_get', { p_other: other }); if (!got || got.ok !== true) return null;
  const v = { body: got.body && typeof got.body === 'object' ? got.body : null, friend: typeof got.friend === 'boolean' ? got.friend : null, rank: typeof got.rank === 'boolean' ? got.rank : null };
  C.set(key, { at: Date.now(), v }); while (C.size > 40) C.delete(C.keys().next().value); return v;
};
// 見せる切り替え。切り替えた後の本当の状態 { friend, rank } を返す。返事だけ失われることがあるので、失敗したら読み直す。分からない時は null
const beatQuestVisitShow = async (self, which, on) => {
  const got = await beatQuestVisitCall(self, 'beat_quest_party_show', { p_friend: which === 'friend' ? !!on : null, p_rank: which === 'rank' ? !!on : null }); BEAT_QUEST_VISIT_NET.cache.delete(`${self}>${self}`);
  if (got && got.ok === true && typeof got.friend === 'boolean' && typeof got.rank === 'boolean') return { friend: got.friend, rank: got.rank };
  const v = await beatQuestVisitFetch(self, self, true); return v && v.friend !== null && v.rank !== null ? { friend: v.friend, rank: v.rank } : null;
};

// ── 受け取った形 → 描く物 ──
const bqvKnown = (k, ...tables) => typeof k === 'string' && tables.some((t) => Object.hasOwn(t, k)); // 表に本当にある番号だけ('constructor' のような、どの物にもある名前を通さない)
const bqvInscRead = (l) => bqvArr(l, 4).filter((q) => Array.isArray(q) && typeof q[0] === 'string').map((q) => ({ id: q[0], v: bqvInt(q[1], 999) }));
const beatQuestVisitRead = (raw) => { try { return beatQuestVisitReadOf(raw); } catch (_) { return null; } }; // 知らない種族は並べず、知らない武器・品の枠は「なし」になる。読めない中身は「見られません」
const beatQuestVisitReadOf = (raw) => {
  if (!raw || typeof raw !== 'object' || (raw.v !== 1 && raw.v !== 2) || raw.t !== beatQuestRecordRankSeason()) return null; // 体験版と本公開の隊を混ぜない
  const ms = bqvArr(raw.m, 3).filter((x) => x && typeof x === 'object' && bqvKnown(x.s, BEAT_QUEST_SPECIES, ALL_PLAYER_MONSTERS) && beatQuestSpeciesOf(x.s)); if (!ms.length) return null;
  const arms = [], items = [], wield = {}, worn = {}, dup = {}, techs = {}, perks = {};
  const list = ms.map((x, i) => {
    const colors = bqvArr(x.c, 8).map((c) => (typeof c === 'string' && c.length <= 32 ? c : null)), name = beatQuestLookName(typeof x.n === 'string' ? x.n : ''), hide = bqvArr(x.h, 5), lv = Math.max(1, bqvInt(x.l, 999));
    const w = bqvArr(x.w, 4).map((a, k) => (Array.isArray(a) && BEAT_QUEST_WEAPON_FORMS.some((f) => f.id === a[0]) ? beatQuestNormalizeArm({ uid: `v${i}w${k}`, form: a[0], tier: a[1], rarity: a[2], plus: a[3], dup: a[4], nick: a[5], dye: a[6], insc: bqvInscRead(a[7]), line: a[8], ...(beatQuestUqOf({ form: a[0], uniq: a[9] }) ? { uniq: a[9] } : {}) }) : null));
    const g = [0, 1, 2, 3].map((k) => { const a = bqvArr(x.g, 4)[k], insc = Array.isArray(a) ? bqvInscRead(a[6]) : [], of = (from) => beatGearNormalizeItem({ uid: `v${i}g${k}`, base: a[0], from, armorTier: a[1], rarity: a[2], plus: a[3], star: a[4], insc, affixes: [], ...(insc.length > 2 ? { lb: true } : {}) }), it = Array.isArray(a) ? (bqvKnown(a[0], BEAT_QUEST_GEAR_BY_ID) && of('quest')) || (!(a[0] in {}) && of('dungeon')) || null : null; if (it && a[5]) dup[it.uid] = bqvInt(a[5], 99); if (it && beatQuestArmorTierOf(it)) { const n = Math.min(BEAT_QUEST_LIMIT_READ, bqvInt(a[3], 999)), d = Math.min(BEAT_QUEST_LIMIT.max, bqvInt(a[5], 99)); if (n) it.plus = n; if (d) it.dup = d; } return it; });
    const key = `m:v${i}`; arms.push(...w.filter(Boolean)); items.push(...g.filter(Boolean)); wield[key] = [0, 1, 2, 3].map((k) => (w[k] ? w[k].uid : null)); worn[key] = { armor: g[0] ? g[0].uid : null, acc: [1, 2, 3].map((k) => (g[k] ? g[k].uid : null)) };
    const q = bqvArr(x.q, 4).filter((t) => typeof t === 'string' && BQV_TECH_RE.test(t)).map((t) => t.replace(/^w([0-3])(:2)?$/, `wa:v${i}w$1$2`)); if (q.length) techs[key] = q.some((t) => t.startsWith('wa:')) ? q : [`wa:own:${q[0]}`, ...q.slice(1)]; // 保存の並びと同じ形(beatQuestArmTechPick)。知らない技は、読む側で落ちる
    perks[key] = Object.fromEntries(bqvArr(x.k, 10).filter((p) => Array.isArray(p) && Number.isInteger(p[0]) && typeof p[1] === 'string').map((p) => [p[0], p[1]]));
    return { m: { sp: x.s, from: `v${i}`, exp: beatQuestExpAtLv(lv), ...(bqvInt(x.a, 2) ? { aw: bqvInt(x.a, 2) } : {}), ...(name ? { name } : {}), ...(colors.some(Boolean) ? { colors } : {}) }, lv, force: bqvInt(x.f, 1e7), stats: bqvArr(x.p, 4).map((v) => bqvInt(v, 1e6)), open: Math.max(1, bqvInt(x.o, 4)), w: [0, 1, 2, 3].map((k) => w[k] || null), g, hide };
  });
  const farm = { raw: { gearDup: dup } }, equip = { arms: { items: arms }, armWield: wield, armSlots: 4, farm, gear: { items }, loadout: {}, common: { gear: { items }, loadout: { dungeon: {}, quest: {} } }, storyEquip: { v: 1, importedFrom: 'bag_loadout_v2', members: worn }, talent: { perks } }, party = { members: list.map((x) => x.m), techs };
  list.forEach((x, i) => { // 姿: 相手が見せている部位だけを着せる。見る人の側の「装備の表示」は使わない(tryOn)
    const d = beatQuestOutfit(x.m, equip); x.body = { ...d, ...(x.hide.includes('weapon') ? { wield: null } : {}), ...(d.worn ? { worn: d.worn.filter(([n]) => !x.hide.includes(beatQuestWearPart(n))) } : {}), tryOn: ['weapon', ...BEAT_QUEST_WEAR_PARTS.map(([p]) => p)] };
    x.set = beatQuestArmTechSet(party, equip, i); });
  return { list, farm, equip, party, force: list.reduce((a, x) => a + x.force, 0) };
};
const bqvName = (m) => m.name || beatQuestMonName(m.sp);
// tight … 長い武器のための決まった空きを取らず、本当に出ている大きさで枠いっぱいに合わせる(武器の先は切れない)
const BeatQuestVisitBody = ({ m, tight = false }) => <BeatQuestBody m={m} wear={!tight && (m.wield || m.worn) ? 'keep' : 'off'} firm style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />;
const bqvArt = (x) => (x.form ? <BeatQuestWeaponArt w={x} /> : <BeatQuestItemArt baseId={x.base} rank={bqgRank(x)} />), bqvRar = (x) => (x.form ? x.rarity : bqgRealRarity(x));
const BeatQuestVisitRarity = ({ x }) => { const id = bqvRar(x), R = BEAT_QUEST_RARITY_BY_ID[id]; return R ? <i className={`bqgb-rt r${id}`} data-bq-rarity={id}>{R.name}</i> : null; };
const BEAT_QUEST_VISIT_BG = 'images/story-bg/bq_village_night.webp';

// 隊の画面。D … 描く物(beatQuestVisitRead)/ at … 開いている1体(-1 は3体の画面)/ turn … 横画面のボタンを出すか / who … { name, face(描き終えた顔の絵) } / mine … 自分の隊 / best … ランキングに載っている記録 / state … ok・wait・none(届いていない・見せない)・error / foot … 下に足す物(申請・見せる切り替え)
const BeatQuestVisitScreen = ({ D, at, setAt, wide, who, mine = false, best = 0, state = 'ok', from, turn = true, onBack, onRetry, foot = null }) => {
  if (D && D.list[at]) return <BeatQuestVisitOne D={D} at={at} setAt={setAt} wide={wide} turn={turn} onBack={() => setAt(-1)} />;
  const none = { wait: ['', '読み込み中', ''], none: ['Golem', '今は、隊を見られません', 'まだ届いていないか、見せない設定です'], error: ['Suezo', '読み込めませんでした', '電波の良い場所でお試しください'] }[D ? '' : state];
  return (
    <div data-mh-screen data-beat-quest-gear="visit" data-wide={wide ? '1' : '0'} data-beat-quest-visit={D ? 'ready' : state} className="mhqg bqs bqv"><BeatQuestGearStyle /><BeatQuestKitStyle /><ViewCss>{BQG_FIT_CSS + BQS_CSS + BQV_CSS + (wide ? BQV_WIDE_CSS : '')}</ViewCss>
      <div className="mhqg-hd"><ScreenHead title={mine ? '自分の隊' : '隊を見る'} onBack={onBack} backLabel={from} compact right={turn ? beatQuestGearHeadRight(null) : null} /></div>
      <main>
        <div className="bqv-st" data-bq-room="row"><img className="bg" src={BEAT_QUEST_VISIT_BG} alt="" draggable={false} />
          <p className="nm"><span className="fc">{who.face}</span><b>{who.name}</b></p>
          {D || best ? <div className="tf"><small>{D ? 'チーム総合力' : 'ランキングの記録'}</small><b className="num">{(D ? D.force : best).toLocaleString()}</b>{D && best > 0 && best !== D.force ? <small className="bs">ランキングの記録 <i className="num">{best.toLocaleString()}</i></small> : null}</div> : null}
          {D ? D.list.map((x, i) => <button key={i} type="button" className={`mon p${i}`} tabIndex={-1} aria-hidden="true" onClick={() => setAt(i)}><BeatQuestVisitBody m={x.body} /></button>) : null}
          {none ? <div className="no" data-beat-quest-visit-none>{none[0] ? <img src={beatQuestFaceSrc(none[0])} alt="" draggable={false} /> : null}<b>{none[1]}</b>{none[2] ? <span style={JA_WRAP_STYLE}>{jaWrap(none[2])}</span> : null}{state === 'error' ? <BeatQuestKitSub onClick={onRetry}>もう1度読み込む</BeatQuestKitSub> : null}</div> : null}
        </div>
        {D ? <div className={`bqv-pl${D.list.some((x) => Array.from(bqvName(x.m)).length > 7) ? ' two' : ''}`}>{D.list.map((x, i) => { const inner = <><b className="nn" style={{ '--n': beatQuestNmFit(bqvName(x.m)).style['--n'] }}>{bqvName(x.m)}</b><span className="lv"><BeatQuestElementIcon el={beatQuestMemberStats(x.m).el} size={22} /><i className="num">Lv.{x.lv}</i></span><span className="fo"><small>総合力</small><i className="num">{x.force.toLocaleString()}</i></span>
          <span className="mini" aria-hidden="true">{[...x.w, ...x.g].map((y, k) => <i key={k} className={y ? `r${bqvRar(y)}` : 'e'}>{y ? bqvArt(y) : null}</i>)}</span></>;
          return <TapCard key={i} className="pl" data-beat-quest-visit-member={i} aria-label={`${bqvName(x.m)}の装備を見る`} onClick={() => setAt(i)}>{inner}</TapCard>; })}</div> : null}
        {state === 'wait' ? null : foot}
      </main>
    </div>
  );
};
// 1体の画面。研究所の画面と同じ並び(姿・能力・8つの枠・押した枠の中身)で、替えるボタンだけが無い。枠と紙の見た目は、研究所の画面の決まり(BQGB_CSS)をそのまま使う
const BeatQuestVisitOne = ({ D, at, setAt, wide, turn, onBack }) => {
  const [foc, setFoc] = React.useState('arm0'), x = D.list[at], sp = x.m.sp, fight = x.set.list, kitOf = (t) => beatQuestKitTechNow(x.set, t), spare = fight.filter((t) => t.from !== 'arm');
  const slots = [...BQA_NAMES.map((name, i) => ({ id: `arm${i}`, name, arm: true, shut: i >= x.open, it: i < x.open ? x.w[i] : null })), { id: 'armor', name: '防具', it: x.g[0] }, ...[0, 1, 2].map((i) => ({ id: `acc${i}`, name: `アクセ${i + 1}`, it: x.g[i + 1] }))];
  for (const s of slots) if (s.arm && !s.shut) s.t = s.it ? fight.find((t) => t.uid === s.it.uid) || beatQuestArmTech(s.it, sp) : spare.shift() || null;
  const star = beatQuestLimitMark, plain = (y) => (y.form ? beatQuestArmItemName(y) : beatQuestItemName(y)), rank = (y) => { const v = y.form ? '' : bqgArmorRoman(y); return v ? <i className="tr num" data-bq-rank={v}>{v}</i> : null; };
  const cell = (s) => { const y = s.it, T = s.t ? kitOf(s.t) : null, n = star(y); return (
    <button key={s.id} type="button" className={`bqgb-g${y ? ` r${bqvRar(y)}` : ' nil'}${s.shut ? ' shut' : ''}`} data-beat-quest-board-slot={s.id} aria-pressed={foc === s.id} onClick={() => setFoc(s.id)}>
      <span className="cp">{s.name}</span>
      <span className="tl">{s.shut ? <BeatQuestLock label={`${s.name}は、まだ開いていない`} /> : y ? <><span className="ic">{bqvArt(y)}</span><BeatQuestVisitRarity x={y} />{y.plus ? <i className="pl num">+{y.plus}</i> : null}{n ? <i className="st">{n}</i> : null}{rank(y)}</> : <em>なし</em>}</span>
      {y && T ? <b className="nm two" data-bq-arm-names><span style={{ '--n': beatQuestNmFit(plain(y)).style['--n'] }}>{plain(y)}</span><em style={{ '--n': beatQuestNmFit(T.name).style['--n'] }}>{beatQuestNmCut(T.name)}</em></b> : <b className="nm">{y ? beatQuestNmCut(plain(y)) : s.shut ? '未開放' : s.arm && T ? beatQuestNmCut(T.name) : '—'}</b>}
      {s.arm ? (T ? <BeatQuestRoles list={T.roles} /> : <small />) : <small>{y ? beatQuestGearShort(y, D.farm) : ''}</small>}
    </button>); };
  const look = () => { const s = slots.find((q) => q.id === foc) || slots[0], y = s.it, T = s.t ? kitOf(s.t) : null, n = star(y), says = y && !y.form ? beatQuestGearSays(y, D.farm) : [], best = !!y && !!y.form && beatQuestArmBest(sp, y); return (
    <section className="bqgb-f bqk-paper" data-beat-quest-board-look={s.id}><div className="tx" ref={beatQuestMoreRef}>
      <p className="hd"><i>{s.name}</i>{y ? <><BeatQuestVisitRarity x={y} /><span>{beatQuestNmCut(plain(y))}{y.plus ? ` +${y.plus}` : ''}{n ? ` ${n}` : ''}</span></> : <span>{s.shut ? '' : s.arm ? '武器なし' : ''}</span>}</p>
      {s.shut ? <p className="say">この枠は、まだ開いていません</p> : s.arm ? (T ? <><p className="tn"><b>{T.name}</b><BeatQuestRoles list={T.roles} />{best ? <small>得意な武器</small> : !y ? <small>自分の技</small> : null}</p><p className="say" style={JA_WRAP_STYLE}>{jaWrap(T.say)}</p><p className="nu"><BeatQuestPower T={T} /><span>ガッツ <b>{T.guts}</b></span></p>{y ? <p className="say" data-beat-quest-arm-stat>{beatQuestArmStatText(y).map((v) => <span key={v} className="nw" style={{ marginRight: 6 }}>{v}</span>)}<BeatQuestAiLines w={y} /></p> : null}</> : <p className="say">何も付いていません</p>)
        : y ? <ul>{(says.length ? says : ['能力だけが上がる']).map((v) => <li key={v}>{beatQuestFxCut(v)}</li>)}</ul> : <p className="say">何も付いていません</p>}</div></section>); };
  return (
    <div data-mh-screen data-beat-quest-gear="visit-one" data-wide={wide ? '1' : '0'} data-pick="0" className="mhqg bqgb bqvo"><BeatQuestGearStyle /><BeatQuestKitStyle /><ViewCss>{BQG_FIT_CSS + BQGB_CSS + (wide ? BQGB_WIDE_CSS : BQGB_TALL_CSS) + BQGB_GRID_CSS + (wide ? BQGB_GRID_WIDE_CSS : BQGB_SHORT_CSS) + BQAD_MARK_CSS + BQVO_CSS + (wide ? BQVO_WIDE_CSS : '')}</ViewCss>
      <div className="mhqg-hd"><ScreenHead title="装備と技" onBack={onBack} backLabel="隊へ" compact right={turn ? beatQuestGearHeadRight(null) : null} /></div>
      <div className="mhqg-who">{D.list.map((q, i) => <button key={i} type="button" data-beat-quest-visit-tab={i} aria-pressed={i === at} onClick={() => setAt(i)}><BeatQuestFace m={q.m} /><span><b {...beatQuestNmFit(bqvName(q.m))}>{bqvName(q.m)}</b><small className="num">Lv.{q.lv}</small></span></button>)}</div>
      <main><div className="bqgb-mon"><img className="bg" src={BEAT_QUEST_VISIT_BG} alt="" draggable={false} /><div className="mon" data-bq-room="one"><BeatQuestVisitBody m={x.body} tight /></div></div>
        <div className="bqgb-nums"><div className="force"><span>総合力</span><b className="num">{x.force.toLocaleString()}</b></div>{BQG_STAT_ROWS.map(([k, label], i) => <div key={k}><span>{label}</span><b className="num">{(x.stats[i] || 0).toLocaleString()}</b></div>)}</div>
        <div className="bqgb-gs">{slots.map(cell)}</div>{look()}</main>
    </div>
  );
};
// 自分の隊の下: 見せる相手の切り替え2つ。通信が切れて分からない時は、入とも切とも言わない
const BeatQuestVisitShow = ({ self }) => {
  const [v, setV] = React.useState(undefined), alive = React.useRef(true), load = () => { setV(undefined); void beatQuestVisitFetch(self, self, true).then((x) => { if (alive.current) setV(x && x.friend !== null && x.rank !== null ? x : null); }); }; // undefined … 確かめている / null … 分からない
  React.useEffect(() => { alive.current = true; load(); return () => { alive.current = false; }; }, [self]);
  const turn = (which, on) => { setV(undefined); void beatQuestVisitShow(self, which, on).then((x) => { if (alive.current) setV(x); }); };
  return <div className="bqv-ft show" data-beat-quest-visit-show={v === undefined ? 'wait' : v ? 'ready' : 'unknown'}><p><b>この隊を見せる相手</b><span>切っても、順位は残ります</span></p>
    {v === null ? <BeatQuestKitSub onClick={load}>もう1度確かめる</BeatQuestKitSub> : <div className="two">{[['friend', 'フレンド', 'フレンドに見せる'], ['rank', 'ランキングの人', 'ランキングの人に見せる']].map(([id, label, full]) => <LampToggle key={id} data-beat-quest-visit-turn={id} aria-label={full} on={!!v && v[id]} disabled={!v} onChange={(on) => turn(id, on)} label={label} />)}</div>}</div>;
};
// フレンドでない人の隊の下: 申請
const BeatQuestVisitAsk = ({ self, id }) => {
  const [say, setSay] = React.useState(''), [busy, setBusy] = React.useState(false);
  const go = async () => { if (busy) return; setBusy(true); const key = await Promise.resolve(sbSendFriendRequest(self, id)).catch(() => 'error'); setSay((FRIENDS_RESULT_TEXT[key] || FRIENDS_RESULT_TEXT.error)[0]); setBusy(false); };
  return <div className="bqv-ft ask" data-beat-quest-visit-ask>{say ? <p role="status" style={JA_WRAP_STYLE}>{jaWrap(say)}</p> : <BeatQuestKitSub disabled={busy} onClick={() => void go()}>フレンド申請</BeatQuestKitSub>}</div>;
};
// 1人の隊を開く。今の画面の上に全面で重ねる(閉じると、順位・プロフィールの元の所へ戻る)
//   target … { id, name, face(描き終えた顔の絵), best } / st・story … 自分の隊を出す時の元 / ask … フレンドでない人に申請のボタンを出すか
const BeatQuestVisitGate = ({ self, target, st = null, story = null, from, ask = false, turn = false, onClose }) => {
  const wide = useBqgWide(), [at, setAt] = React.useState(-1); // 画面の向きが変わると、重ねる先(windowOnTop)も変わって中身が作り直される。開いていた1体は、ここで覚えておく
  const mine = target.id === self, [got, setGot] = React.useState(undefined), [again, setAgain] = React.useState(0), [other, setOther] = React.useState(false);
  const own = React.useMemo(() => (mine && st ? beatQuestVisitWire(st, story) : null), [mine, st, story]);
  React.useEffect(() => {
    if (mine) return undefined; let alive = true; setGot(undefined);
    void beatQuestVisitFetch(self, target.id, again > 0).then((v) => { if (alive) setGot(v); });
    if (ask) void beatQuestRecordFriends(self).then((l) => { if (alive) setOther(Array.isArray(l) && !l.includes(target.id)); }); // フレンドの一覧が読めない時は、申請を出さない
    return () => { alive = false; };
  }, [self, target.id, again]);
  const raw = mine ? own : got && got.body, D = React.useMemo(() => (raw ? beatQuestVisitRead(raw) : null), [raw]), state = D ? 'ok' : raw || mine ? 'none' : got === undefined ? 'wait' : got ? 'none' : 'error';
  return windowOnTop(<div className="mh-ontop" data-beat-quest-visit-gate role="dialog" aria-modal="true" aria-label={`${target.name}の隊`} style={{ position: 'fixed', inset: 0, zIndex: MODAL_Z.dialog + 10, display: 'flex', flexDirection: 'column', background: '#1a1410' }}>
    <BeatQuestVisitScreen D={D} at={at} setAt={setAt} wide={wide} turn={turn} state={state} who={target} mine={mine} best={target.best || 0} from={from} onBack={onClose} onRetry={() => setAgain((n) => n + 1)} foot={mine ? <BeatQuestVisitShow self={self} /> : ask && other ? <BeatQuestVisitAsk self={self} id={target.id} /> : null} /></div>);
};
// フレンドのプロフィールに出す札(札そのものを押す)。届いていない人・見せない人・読めない時は、何も出さない
const BeatQuestVisitCard = ({ self, target }) => {
  const [raw, setRaw] = React.useState(null), [open, setOpen] = React.useState(false), D = React.useMemo(() => (raw ? beatQuestVisitRead(raw) : null), [raw]);
  React.useEffect(() => { let alive = true; setRaw(null); setOpen(false); if (beatQuestVisitOn() && self && target.id) void beatQuestVisitFetch(self, target.id).then((v) => { if (alive) setRaw(v ? v.body : null); }); return () => { alive = false; }; }, [self, target.id]);
  return D ? (
    <><ViewCss>{BQV_CARD_CSS}</ViewCss><TapCard className="bqv-card" data-beat-quest-visit-card aria-haspopup="dialog" onClick={() => setOpen(true)}><img className="bg" src={BEAT_QUEST_VISIT_BG} alt="" draggable={false} />
      <span className="t"><small>ビートクエストの隊</small><b className="num">{D.force.toLocaleString()}</b><small>チーム総合力</small></span>
      <span className="ms" data-bq-room="row">{D.list.map((x, i) => <span key={i} className="m"><span><BeatQuestVisitBody m={x.body} /></span><small className="num">Lv.{x.lv}</small></span>)}</span></TapCard>
      {open ? <BeatQuestVisitGate self={self} target={target} from="プロフィールへ" onClose={() => setOpen(false)} /> : null}</>) : null;
};
// 順位の行・自分の順位の板に重ねる、押す所。相手の番号が無い行には出さない
const BeatQuestVisitRow = ({ id, name, onOpen }) => (beatQuestVisitOn() && friendsSafeId(id) ? <button type="button" className="bqv-go" data-beat-quest-visit-row={id} aria-haspopup="dialog" aria-label={`${name}の隊を見る`} onClick={onOpen} /> : null);
const BQV_ROW_CSS = `
.bqrr .mhqb-rank li,.bqrr .me{position:relative}.bqrr .bqv-go{position:absolute;inset:0;z-index:1;width:100%;min-height:44px;margin:0;padding:0;border:0;background:none;cursor:pointer;touch-action:manipulation}.bqrr .bqv-go::after{content:'';position:absolute;right:0;bottom:0;width:14px;height:14px;background:linear-gradient(135deg,transparent 0 50%,#7a2c1b 50% 100%)}.bqrr .bqv-go:active{background:#7a2c1b22}.bqrr .mhqb-rank .ic{position:relative;z-index:2}`;

const BQV_CSS = `
.bqv i{font-style:normal}.bqv>main{gap:6px}
.bqv-st{position:relative;flex:1 1 0;min-height:230px;overflow:hidden;border:1px solid #826441;--mon:min(50%,calc(52cqh));container-type:size}.bqv-st>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:62% 100%}
.bqv-st .nm{position:absolute;z-index:4;left:0;top:8px;max-width:58%;box-sizing:border-box;display:flex;align-items:center;gap:7px;padding:2px 14px 2px 6px;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}.bqv-st .nm b{min-width:0;font-size:16px;line-height:24px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqv-st .nm .fc{flex:none;width:34px;height:34px;display:block}.bqv-st .nm .fc img{width:100%;height:100%;object-fit:cover;border-radius:50%}
.bqv-st .tf{position:absolute;z-index:4;right:10px;top:6px;display:grid;justify-items:end;color:#fff3cf;text-shadow:0 2px 0 #1a0d06,0 0 6px #1a0d06,0 0 2px #1a0d06}.bqv-st .tf small{font-size:12px;line-height:16px;font-weight:900}.bqv-st .tf b{font-size:38px;line-height:40px;font-weight:900;color:#ffe08a;letter-spacing:-.02em}.bqv-st .tf .bs{font-size:11px;line-height:15px;color:#fff}
.bqv-st .mon{position:absolute;padding:0;margin:0;border:0;background:none;display:block;width:80%;height:min(54%,calc(80cqw));bottom:1.5%;touch-action:manipulation}.bqv-st .mon img{display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 6px 4px #0a0502b0)}
.bqv-st .p0{left:-15%;z-index:3}.bqv-st .p2{right:-14%;z-index:3}.bqv-st .p1{left:10%;height:min(56%,calc(88cqw));bottom:calc(1.5% + min(36%,58cqw));z-index:2}.bqv-st::before{content:'';position:absolute;z-index:1;inset:0 0 auto;height:110px;background:linear-gradient(#0a0e24d0,#0a0e2400);pointer-events:none}button.mon:active{transform:translateY(2px)}
.bqv-st .no{position:absolute;z-index:3;left:50%;top:54%;transform:translate(-50%,-50%);width:min(300px,86%);box-sizing:border-box;padding:16px 14px 18px;display:grid;justify-items:center;gap:6px;text-align:center;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}.bqv-st .no img{width:88px;height:88px;object-fit:contain}.bqv-st .no b{font-size:17px;line-height:24px;font-weight:900}.bqv-st .no span{font-size:13px;line-height:19px;font-weight:700;color:#5a452c}.bqv-st .no .bqk-btn{margin-top:6px;height:46px;padding:0 18px}.bqv-st .no .bqk-btn span{color:inherit}
.bqv-pl{flex:none;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.bqv-pl .pl{box-sizing:border-box;min-width:0;margin:0;padding:6px 6px 8px;display:grid;justify-items:center;gap:1px;color:#302215;text-align:center;background:#d7b582 var(--gw-cloth) center/cover;border:1px solid #8a6c42;border-radius:0}.bqv-pl .pl.mhg-tap{--tap-mark:#7a2c1b;box-shadow:0 3px 0 #120b06}
.bqv-pl .nn{display:block;width:100%;font-size:clamp(11px,calc(104px / var(--n)),16px);line-height:21px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.bqv-pl.two .nn{height:36px;display:grid;align-content:center;white-space:normal;font-size:14px!important;line-height:18px!important}.bqv-pl .lv{display:flex;align-items:center;gap:3px;font-size:14px;line-height:20px;font-weight:900}.bqv-pl .lv img{width:20px;height:20px;object-fit:contain}
.bqv-pl .fo{display:flex;align-items:baseline;justify-content:center;gap:5px}.bqv-pl .fo small{font-size:11px;font-weight:700;color:#4c3823}.bqv-pl .fo i{font-size:22px;line-height:27px;font-weight:900;color:#7a2c1b}
.bqv-pl .mini{width:100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px;margin-top:3px}.bqv-pl .mini i{position:relative;display:block;aspect-ratio:1;background:#1b130c;border-bottom:2px solid #e8dcc4;overflow:hidden}.bqv-pl .mini i :is(img,svg,canvas){position:absolute;inset:4%;width:92%;height:92%;object-fit:contain}.bqv-pl .mini .e{background:#1b130c44;border-bottom-color:transparent}.bqv-pl .mini .rU{background:#123057;border-color:#8ec5ff}.bqv-pl .mini .rR{background:#3b1a5e;border-color:#d9a4ff}.bqv-pl .mini .rL{background:#63380a;border-color:#ffc46b}
.bqv-ft{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:5px 6px 5px 12px;color:#fff4de;background:#1d1610;border:1px solid #826441}.bqv-ft p{font-size:13px;line-height:18px;font-weight:700}.bqv-ft.ask{grid-template-columns:minmax(0,1fr)}.bqv-ft.ask p{padding:5px 6px 5px 0;text-align:center}.bqv-ft.show{grid-template-columns:minmax(0,1fr);gap:4px;padding:6px 8px}.bqv-ft.show p{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:0 8px}.bqv-ft.show p span{font-size:11px;color:#d9c6a2}.bqv-ft .two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.bqv-ft .two>*{width:100%;min-width:0}.mhqg.bqv .bqv-ft .bqk-btn{height:46px;min-height:46px;padding:0 14px;font-size:14px}.bqv-ft .mhg-tag{min-height:46px;color:#fff4de}
@media(max-width:345px){.bqv-st .nm b{font-size:14px;line-height:20px}.bqv-st .nm .fc{width:28px;height:28px}.bqv-st .tf{right:6px}.bqv-st .tf b{font-size:30px;line-height:32px}.bqv-st .tf small{font-size:11px;line-height:14px}.bqv-st .no{top:58%;padding-block:10px 12px}.bqv-st .no img{width:64px;height:64px}.bqv-pl{gap:4px}.bqv-pl .pl{padding:3px 4px 6px}.bqv-pl .nn{--nw:84px;font-size:clamp(10px,calc(88px / var(--n)),14px);line-height:18px}.bqv-pl .lv{font-size:13px;line-height:17px}.bqv-pl .fo{gap:3px}.bqv-pl .fo i{font-size:18px;line-height:21px}.bqv-pl .fo small{font-size:10px}.bqv-ft{padding-left:8px}.bqv-ft .two{gap:4px}.mhqg.bqv .bqv-ft .two>.mhg-tag{padding-inline:4px 2px;gap:5px;font-size:12px;letter-spacing:-.04em}.bqv-ft p{font-size:12px;line-height:16px}.mhqg.bqv .bqv-ft .bqk-btn{padding:0 10px;font-size:13px}}`;
const BQV_WIDE_CSS = `
.mhqg.bqv.bqv{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr);overflow:hidden}.mhqg.bqv.bqv>main{grid-area:2/1;display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;gap:6px 8px;overflow:hidden;padding-block:5px calc(6px + var(--mh-sa-bottom,0px))}
.bqv-st{grid-area:1/1/3/2;min-height:0}.bqv>main:has(.no)>.bqv-st{grid-column:1/3}.bqv-st>.bg{object-position:50% 88%}.bqv-st .nm{max-width:42%}.bqv-st .mon{width:46%;height:82%;bottom:1%}.bqv-st .p0{left:-6%}.bqv-st .p2{right:-6%}.bqv-st .p1{left:27%;height:80%;bottom:12%}.bqv-st .tf{z-index:5}.bqv-st .tf b{font-size:30px;line-height:32px}.bqv-st .no{top:56%;grid-template-columns:auto auto;column-gap:14px;width:auto;max-width:90%;padding:8px 18px 10px;align-items:center}.bqv-st .no img{width:64px;height:64px;grid-row:1/3}.bqv-st .no .bqk-btn{grid-column:1/3}
.bqv-pl{grid-area:1/2;grid-template-columns:minmax(0,1fr);grid-auto-rows:minmax(0,1fr);gap:6px;min-height:0}.bqv-pl .pl{grid-template-columns:minmax(0,1fr) auto;grid-template-rows:1fr 1fr;align-items:center;justify-items:start;padding:3px 10px 5px;text-align:left}.bqv-pl .nn{font-size:clamp(12px,calc(130px / var(--n)),17px)}.bqv-pl.two .nn{height:auto}.bqv-pl .fo{grid-area:1/2;justify-self:end}.bqv-pl .lv{grid-area:2/1}.bqv-pl .pl:has(.mini) .lv{grid-area:2/1}.bqv-pl .mini{grid-area:2/2;width:auto;grid-template-columns:repeat(8,21px);gap:2px;margin:0}
.bqv-ft{grid-area:2/2}
@media (max-height:345px){.bqv-pl .mini{grid-template-columns:repeat(8,15px);gap:1px}.bqv-pl .nn{font-size:clamp(11px,calc(96px / var(--n)),14px)}.bqv-pl .fo i{font-size:17px}.bqv-st .tf b{font-size:24px;line-height:26px}}`;
const BQVO_CSS = `
.bqvo.bqgb .bqgb-nums{grid-template-columns:1.35fr repeat(4,1fr)}.bqvo .bqgb-mon>.bg{object-position:50% 68%;filter:none}.bqvo .bqgb-mon .mon{inset:3px 0}.mhqg.bqvo .bqgb-f{grid-template-columns:minmax(0,1fr)}
.bqvo .bqgb-g .bqgb-rt{position:absolute;left:0;top:0;z-index:2;margin:0;padding:0 4px;border-radius:0;font-size:10px;line-height:15px}.bqvo .bqgb-g .tr{padding:0 5px;font-size:11px;line-height:15px}.bqvo .bqgb-g .st{right:auto;padding-left:3px;letter-spacing:-2px}.bqvo .bqgb-f .hd{align-items:center}.bqvo .bqgb-f .hd .bqgb-rt{color:#fff;background:#6f6557;font-size:11px;margin:0}.bqvo .bqgb-f .hd .rU{background:#1f63b8}.bqvo .bqgb-f .hd .rR{background:#8236bd}.bqvo .bqgb-f .hd .rL{background:#c4650a}
.bqvo .bqgb-g.nil .tl{display:grid;place-items:center;background:#1b130c66;border-bottom-color:#59422a}.bqvo .bqgb-g.nil .tl em{font-style:normal;font-size:12px;font-weight:700;color:#bfa984}.bqvo .bqgb-g.nil .nm{color:#d9c6a2}`;
const BQVO_WIDE_CSS = `
.bqgb.bqvo[data-pick="0"] .bqgb-f{min-height:84px;max-height:118px}.bqvo .bqgb-f>.tx{columns:2;column-gap:12px}.bqvo .bqgb-f>.tx>.hd{column-span:all}.bqvo .bqgb-f>.tx>*{break-inside:avoid}.bqvo .bqgb-f>.tx>ul{display:block}`;
const BQV_CARD_CSS = `
.mhg-tap.bqv-card{position:relative;overflow:hidden;height:132px;margin-top:12px;padding:0;border:1px solid #826441;border-radius:14px;background:#241c16;color:#fff3cf;text-align:left}.bqv-card .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 66%}
.bqv-card .t{position:absolute;z-index:3;left:10px;top:8px;display:grid;text-shadow:0 1px 0 #1a0d06,0 0 5px #1a0d06,0 0 2px #1a0d06}.bqv-card .t small{font-size:11px;line-height:15px;font-weight:900}.bqv-card .t small:first-child{font-size:13px;line-height:19px;color:#fff}.bqv-card .t b{font-size:26px;line-height:28px;font-weight:900;color:#ffe08a}
.bqv-card .ms{position:absolute;right:6px;bottom:5px;top:6px;left:31%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.bqv-card .m{position:relative;min-width:0}.bqv-card .m>span{position:absolute;inset:0 -12% 14px}.bqv-card .m img{display:block;width:100%;height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 4px 3px #0a0502a0)}.bqv-card .m small{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:11px;line-height:14px;font-weight:900;color:#fff;text-shadow:0 0 3px #000,0 1px 0 #000}
@media(max-width:345px){.mhg-tap.bqv-card{height:118px}.bqv-card .t b{font-size:22px;line-height:24px}.bqv-card .t small:first-child{font-size:12px}}@media(min-width:700px){.bqv-card .ms{left:46%}}`;
