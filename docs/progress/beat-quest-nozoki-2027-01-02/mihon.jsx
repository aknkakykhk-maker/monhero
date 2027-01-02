// ── 見本(まだゲームには入っていない): フレンドのビートクエストの隊を見る画面(社長 r1226-920・923) ──
//   撮る道具 tools/mode/beat-quest-nozoki-shots.js が、撮るページの中だけに足して開く。中の部品・絵・字の決まりは、本物の装備の画面・ステータスの画面の物
//   届いた番号だけから、見る側の端末で描く。総合力と能力は送った人の端末の数字をそのまま出す(計算し直さない)

// 受け取る形(番号だけ)。1体 = { s:種族, n:付けた名前, c:[染めの色], l:Lv, f:総合力, p:[攻撃,防御,ライフ,素早さ], o:開いた武器の枠, w:[武器か0 ×4], g:[防具か0, アクセか0 ×3], h:[見せない部位] }
//   武器 = [形, 装備ランク, レア度, 強化, 重ねた数, 付けた名前, [染め], [[刻印, 数]], 技の系統] / 防具・アクセ = [土台, 装備ランク, レア度, 強化, ★, 重ねた数]
const bqvInt = (v, hi) => (Number.isFinite(v) ? Math.max(0, Math.min(hi, Math.floor(v))) : 0), bqvArr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
const beatQuestVisitRead = (raw) => {
  const ms = bqvArr(raw && raw.m, 3).filter((x) => x && typeof x === 'object' && typeof x.s === 'string' && beatQuestSpeciesOf(x.s)); if (!ms.length) return null;
  const arms = [], items = [], wield = {}, worn = {}, dup = {};
  const list = ms.map((x, i) => {
    const colors = bqvArr(x.c, 8).map((c) => (typeof c === 'string' && c.length <= 32 ? c : null)), name = beatQuestLookName(typeof x.n === 'string' ? x.n : ''), hide = bqvArr(x.h, 5), lv = Math.max(1, bqvInt(x.l, 999));
    const w = bqvArr(x.w, 4).map((a, k) => (Array.isArray(a) ? beatQuestNormalizeArm({ uid: `v${i}w${k}`, form: a[0], tier: a[1], rarity: a[2], plus: a[3], dup: a[4], nick: a[5], dye: a[6], insc: bqvArr(a[7], 2).map((q) => ({ id: Array.isArray(q) ? q[0] : '', v: Array.isArray(q) ? q[1] : 0 })), line: a[8] }) : null));
    const g = [0, 1, 2, 3].map((k) => { const a = bqvArr(x.g, 4)[k], it = Array.isArray(a) ? beatGearNormalizeItem({ uid: `v${i}g${k}`, base: a[0], from: 'quest', armorTier: a[1], rarity: a[2], plus: a[3], star: a[4] }) : null; if (it && a[5]) dup[it.uid] = bqvInt(a[5], 99); return it; });
    arms.push(...w.filter(Boolean)); items.push(...g.filter(Boolean)); wield[x.s] = [0, 1, 2, 3].map((k) => (w[k] ? w[k].uid : null)); worn[x.s] = { armor: g[0] ? g[0].uid : null, acc: [1, 2, 3].map((k) => (g[k] ? g[k].uid : null)) };
    return { m: { sp: x.s, exp: beatQuestExpAtLv(lv), ...(name ? { name } : {}), ...(colors.some(Boolean) ? { colors } : {}) }, lv, force: bqvInt(x.f, 1e7), stats: bqvArr(x.p, 4).map((v) => bqvInt(v, 1e6)), open: Math.max(1, bqvInt(x.o, 4)), w: [0, 1, 2, 3].map((k) => w[k] || null), g, hide };
  });
  const farm = { raw: { gearDup: dup } }, equip = { arms: { items: arms }, armWield: wield, armSlots: 4, farm, gear: { items }, loadout: {}, common: { gear: { items }, loadout: { dungeon: {}, quest: {} } }, storyEquip: { v: 1, importedFrom: 'bag_loadout_v2', members: worn } }, party = { members: list.map((x) => x.m), techs: {} };
  list.forEach((x, i) => { // 姿: 相手が見せている部位だけを着せる。見る人の側の「装備の表示」は使わない(tryOn)
    const d = beatQuestOutfit(x.m, equip); x.body = { ...d, ...(x.hide.includes('weapon') ? { wield: null } : {}), ...(d.worn ? { worn: d.worn.filter(([n]) => !x.hide.includes(beatQuestWearPart(n))) } : {}), tryOn: ['weapon', ...BEAT_QUEST_WEAR_PARTS.map(([p]) => p)] };
    x.set = beatQuestArmTechSet(party, equip, i); });
  return { list, farm, equip, party, force: list.reduce((a, x) => a + x.force, 0), at: bqvInt(raw.at, 1e14) };
};
const bqvName = (m) => m.name || beatQuestMonName(m.sp);
// tight … 長い武器のための決まった空きを取らず、本当に出ている大きさで枠いっぱいに合わせる(武器の先は切れない)
const BeatQuestVisitBody = ({ m, tight = false }) => <BeatQuestBody m={m} wear={!tight && (m.wield || m.worn) ? 'keep' : 'off'} firm style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />;
const bqvArt = (x) => (x.form ? <BeatQuestWeaponArt w={x} /> : <BeatQuestItemArt baseId={x.base} rank={bqgRank(x)} />), bqvRar = (x) => (x.form ? x.rarity : bqgRealRarity(x));
const BeatQuestVisitRarity = ({ x }) => { const id = bqvRar(x), R = BEAT_QUEST_RARITY_BY_ID[id]; return R ? <i className={`bqgb-rt r${id}`} data-bq-rarity={id}>{R.name}</i> : null; };
const BEAT_QUEST_VISIT_BG = 'images/story-bg/bq_village_night.webp';

// 隊の画面。who … { name, icon(絵) } / mode … friend(全部見られる)・rank(フレンドでない人。姿と総合力だけ)・me(自分) / best … ランキングに載っている記録 / state … ok・wait・none(届いていない・見せない)・error
const BeatQuestVisitScreen = ({ raw, who, mode = 'friend', best = 0, state = 'ok', from = 'ランキングへ', first = -1, slot = 'arm0', onBack = () => {}, onAsk = () => {}, onRetry = () => {}, show = true, onShow = () => {} }) => {
  const wide = useBqgWide(), D = React.useMemo(() => (state === 'ok' ? beatQuestVisitRead(raw) : null), [raw, state]), [at, setAt] = React.useState(first), full = mode !== 'rank';
  if (D && at >= 0 && full) return <BeatQuestVisitOne D={D} at={at} setAt={setAt} slot={slot} wide={wide} onBack={() => setAt(-1)} />;
  const none = { wait: ['', '読み込み中', ''], none: ['Golem', '今は、隊を見られません', 'まだ届いていないか、見せない設定です'], error: ['Suezo', '読み込めませんでした', '電波の良い場所でお試しください'] }[D ? '' : state === 'ok' ? 'none' : state];
  return (
    <div data-mh-screen data-beat-quest-gear="visit" data-wide={wide ? '1' : '0'} data-mode={mode} className="mhqg bqs bqv"><BeatQuestGearStyle /><BeatQuestKitStyle /><ViewCss>{BQG_FIT_CSS + BQS_CSS + BQV_CSS + (wide ? BQV_WIDE_CSS : '')}</ViewCss>
      <div className="mhqg-hd"><ScreenHead title={mode === 'me' ? '自分の隊' : '隊を見る'} onBack={onBack} backLabel={from} compact right={beatQuestGearHeadRight(null)} /></div>
      <main>
        <div className="bqv-st" data-bq-room="row"><img className="bg" src={BEAT_QUEST_VISIT_BG} alt="" draggable={false} />
          <p className="nm"><span className="fc">{who.icon}</span><b>{who.name}</b></p>
          {D || best ? <div className="tf"><small>{D ? 'チーム総合力' : 'ランキングの記録'}</small><b className="num">{(D ? D.force : best).toLocaleString()}</b>{D && best > D.force ? <small className="bs">ランキングの記録 <i className="num">{best.toLocaleString()}</i></small> : null}</div> : null}
          {D ? D.list.map((x, i) => (full
            ? <button key={i} type="button" className={`mon p${i}`} tabIndex={-1} aria-hidden="true" onClick={() => setAt(i)}><BeatQuestVisitBody m={x.body} /></button>
            : <div key={i} className={`mon p${i}`}><BeatQuestVisitBody m={x.body} /></div>)) : null}
          {none ? <div className="no" data-bqv-none={state}>{none[0] ? <img src={beatQuestFaceSrc(none[0])} alt="" draggable={false} /> : null}<b>{none[1]}</b>{none[2] ? <span style={JA_WRAP_STYLE}>{jaWrap(none[2])}</span> : null}{state === 'error' ? <BeatQuestKitSub onClick={onRetry}>もう1度読み込む</BeatQuestKitSub> : null}</div> : null}
        </div>
        {D ? <div className={`bqv-pl${D.list.some((x) => Array.from(bqvName(x.m)).length > 7) ? ' two' : ''}`}>{D.list.map((x, i) => { const inner = <><b className="nn" style={{ '--n': beatQuestNmFit(bqvName(x.m)).style['--n'] }}>{bqvName(x.m)}</b><span className="lv"><BeatQuestElementIcon el={beatQuestMemberStats(x.m).el} size={22} /><i className="num">Lv.{x.lv}</i></span><span className="fo"><small>総合力</small><i className="num">{x.force.toLocaleString()}</i></span>
          {full ? <span className="mini" aria-hidden="true">{[...x.w, ...x.g].map((y, k) => <i key={k} className={y ? `r${bqvRar(y)}` : 'e'}>{y ? bqvArt(y) : null}</i>)}</span> : null}</>;
          return full ? <TapCard key={i} className="pl" data-bqv-member={i} aria-label={`${bqvName(x.m)}の装備を見る`} onClick={() => setAt(i)}>{inner}</TapCard> : <div key={i} className="pl" data-bqv-member={i}>{inner}</div>; })}</div> : null}
        {D && mode === 'rank' ? <div className="bqv-ft"><p style={JA_WRAP_STYLE}>{jaWrap('武器や技は、フレンドになると見られます')}</p><BeatQuestKitSub data-bqv-ask onClick={onAsk}>フレンド申請</BeatQuestKitSub></div> : null}
        {D && mode === 'me' ? <div className="bqv-ft"><p style={JA_WRAP_STYLE}>{jaWrap('切っても、ランキングの順位は残ります')}</p><LampToggle data-bqv-show on={show} onChange={onShow} label="この隊を見せる" /></div> : null}
      </main>
    </div>
  );
};
// 1体の画面。研究所の画面と同じ並び(姿・能力・8つの枠・押した枠の中身)で、替えるボタンだけが無い。本番では BeatQuestGearBoard の枠と紙を共通の部品に切り出して、両方で使う
const BeatQuestVisitOne = ({ D, at, setAt, slot = 'arm0', wide, onBack }) => {
  const [foc, setFoc] = React.useState(slot), x = D.list[at], sp = x.m.sp, fight = x.set.list, kitOf = (t) => beatQuestKitTechNow(x.set, t), spare = fight.filter((t) => t.from !== 'arm');
  const slots = [...BQA_NAMES.map((name, i) => ({ id: `arm${i}`, name, arm: true, shut: i >= x.open, it: i < x.open ? x.w[i] : null })), { id: 'armor', name: '防具', it: x.g[0] }, ...[0, 1, 2].map((i) => ({ id: `acc${i}`, name: `アクセ${i + 1}`, it: x.g[i + 1] }))];
  for (const s of slots) if (s.arm && !s.shut) s.t = s.it ? fight.find((t) => t.uid === s.it.uid) || beatQuestArmTech(s.it, sp) : spare.shift() || null;
  const star = (y) => (!y ? 1 : y.form ? beatQuestArmStar(y) : y.star > 1 ? y.star : 1), plain = (y) => (y.form ? beatQuestArmItemName(y) : beatQuestItemName(y)), rank = (y) => { const v = y.form ? '' : bqgArmorRoman(y); return v ? <i className="tr num" data-bq-rank={v}>{v}</i> : null; };
  const cell = (s) => { const y = s.it, T = s.t ? kitOf(s.t) : null, n = star(y); return (
    <button key={s.id} type="button" className={`bqgb-g${y ? ` r${bqvRar(y)}` : ' nil'}${s.shut ? ' shut' : ''}`} data-beat-quest-board-slot={s.id} aria-pressed={foc === s.id} onClick={() => setFoc(s.id)}>
      <span className="cp">{s.name}</span>
      <span className="tl">{s.shut ? <BeatQuestLock label={`${s.name}は、まだ開いていない`} /> : y ? <><span className="ic">{bqvArt(y)}</span><BeatQuestVisitRarity x={y} />{y.plus ? <i className="pl num">+{y.plus}</i> : null}{n > 1 ? <i className="st">{'★'.repeat(n)}</i> : null}{rank(y)}</> : <em>なし</em>}</span>
      {y && T ? <b className="nm two" data-bq-arm-names><span style={{ '--n': beatQuestNmFit(plain(y)).style['--n'] }}>{plain(y)}</span><em style={{ '--n': beatQuestNmFit(T.name).style['--n'] }}>{beatQuestNmCut(T.name)}</em></b> : <b className="nm">{y ? beatQuestNmCut(plain(y)) : s.shut ? '未開放' : s.arm && T ? beatQuestNmCut(T.name) : '—'}</b>}
      {s.arm ? (T ? <BeatQuestRoles list={T.roles} /> : <small />) : <small>{y ? beatQuestGearShort(y, D.farm) : ''}</small>}
    </button>); };
  const look = () => { const s = slots.find((q) => q.id === foc) || slots[0], y = s.it, T = s.t ? kitOf(s.t) : null, n = star(y), says = y && !y.form ? beatQuestGearSays(y, D.farm) : [], best = !!y && !!y.form && beatQuestArmBest(sp, y); return (
    <section className="bqgb-f bqk-paper" data-beat-quest-board-look={s.id}><div className="tx" ref={beatQuestMoreRef}>
      <p className="hd"><i>{s.name}</i>{y ? <><BeatQuestVisitRarity x={y} /><span>{beatQuestNmCut(plain(y))}{y.plus ? ` +${y.plus}` : ''}{n > 1 ? ` ${'★'.repeat(n)}` : ''}</span></> : <span>{s.shut ? '' : s.arm ? '武器なし' : ''}</span>}</p>
      {s.shut ? <p className="say">この枠は、まだ開いていません</p> : s.arm ? (T ? <><p className="tn"><b>{T.name}</b><BeatQuestRoles list={T.roles} />{best ? <small>得意な武器</small> : !y ? <small>自分の技</small> : null}</p><p className="say" style={JA_WRAP_STYLE}>{jaWrap(T.say)}</p><p className="nu"><BeatQuestPower T={T} /><span>ガッツ <b>{T.guts}</b></span></p>{y ? <p className="say" data-beat-quest-arm-stat>{beatQuestArmStatText(y).map((v) => <span key={v} className="nw" style={{ marginRight: 6 }}>{v}</span>)}<BeatQuestAiLines w={y} /></p> : null}</> : <p className="say">何も付いていません</p>)
        : y ? <ul>{(says.length ? says : ['能力だけが上がる']).map((v) => <li key={v}>{beatQuestFxCut(v)}</li>)}</ul> : <p className="say">何も付いていません</p>}</div></section>); };
  return (
    <div data-mh-screen data-beat-quest-gear="visit-one" data-wide={wide ? '1' : '0'} data-pick="0" className="mhqg bqgb bqvo"><BeatQuestGearStyle /><BeatQuestKitStyle /><ViewCss>{BQG_FIT_CSS + BQGB_CSS + (wide ? BQGB_WIDE_CSS : BQGB_TALL_CSS) + BQGB_GRID_CSS + (wide ? BQGB_GRID_WIDE_CSS : BQGB_SHORT_CSS) + BQAD_MARK_CSS + BQVO_CSS + (wide ? BQVO_WIDE_CSS : '')}</ViewCss>
      <div className="mhqg-hd"><ScreenHead title="装備と技" onBack={onBack} backLabel="隊へ" compact right={beatQuestGearHeadRight(null)} /></div>
      <div className="mhqg-who">{D.list.map((q, i) => <button key={i} type="button" data-bqv-tab={i} aria-pressed={i === at} onClick={() => setAt(i)}><BeatQuestFace m={q.m} /><span><b {...beatQuestNmFit(bqvName(q.m))}>{bqvName(q.m)}</b><small className="num">Lv.{q.lv}</small></span></button>)}</div>
      <main><div className="bqgb-mon"><img className="bg" src={BEAT_QUEST_VISIT_BG} alt="" draggable={false} /><div className="mon" data-bq-room="one"><BeatQuestVisitBody m={x.body} tight /></div></div>
        <div className="bqgb-nums"><div className="force"><span>総合力</span><b className="num">{x.force.toLocaleString()}</b></div>{BQG_STAT_ROWS.map(([k, label], i) => <div key={k}><span>{label}</span><b className="num">{(x.stats[i] || 0).toLocaleString()}</b></div>)}</div>
        <div className="bqgb-gs">{slots.map(cell)}</div>{look()}</main>
    </div>
  );
};
// フレンドのプロフィールに出す札(札そのものを押す)。届いていない人・見せない人には出さない
const BeatQuestVisitCard = ({ raw, onOpen }) => { const D = React.useMemo(() => beatQuestVisitRead(raw), [raw]); return D ? (
  <><ViewCss>{BQV_CARD_CSS}</ViewCss><TapCard className="bqv-card" data-bqv-card onClick={onOpen}><img className="bg" src={BEAT_QUEST_VISIT_BG} alt="" draggable={false} />
    <span className="t"><small>ビートクエストの隊</small><b className="num">{D.force.toLocaleString()}</b><small>チーム総合力</small></span>
    <span className="ms" data-bq-room="row">{D.list.map((x, i) => <span key={i} className="m"><span><BeatQuestVisitBody m={x.body} /></span><small className="num">Lv.{x.lv}</small></span>)}</span></TapCard></>) : null; };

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
.bqv-ft{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;padding:5px 6px 5px 12px;color:#fff4de;background:#1d1610;border:1px solid #826441}.bqv-ft p{font-size:13px;line-height:18px;font-weight:700}.mhqg.bqv .bqv-ft .bqk-btn{height:46px;min-height:46px;padding:0 14px;font-size:14px}.bqv-ft .mhg-tag{min-height:46px;color:#fff4de}
@media(max-width:345px){.bqv-st .nm b{font-size:14px;line-height:20px}.bqv-st .nm .fc{width:28px;height:28px}.bqv-st .tf{right:6px}.bqv-st .tf b{font-size:30px;line-height:32px}.bqv-st .tf small{font-size:11px;line-height:14px}.bqv-st .no{top:58%;padding-block:10px 12px}.bqv-st .no img{width:64px;height:64px}.bqv-pl{gap:4px}.bqv-pl .pl{padding:3px 4px 6px}.bqv-pl .nn{--nw:84px;font-size:clamp(10px,calc(88px / var(--n)),14px);line-height:18px}.bqv-pl .lv{font-size:13px;line-height:17px}.bqv-pl .fo{gap:3px}.bqv-pl .fo i{font-size:18px;line-height:21px}.bqv-pl .fo small{font-size:10px}.bqv-ft{padding-left:8px}.bqv-ft p{font-size:12px;line-height:16px}.mhqg.bqv .bqv-ft .bqk-btn{padding:0 10px;font-size:13px}}`;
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
