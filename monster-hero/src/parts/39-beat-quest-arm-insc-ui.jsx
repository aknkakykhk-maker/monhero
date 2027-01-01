// ── ビートクエスト: 武器の刻印の画面と動かす所(社長 12/24・台帳 r1223-359・401)。形は防具とアクセの刻印(39-beat-quest-gear-craft-ui.jsx)と同じ ──
// 計算は 39-beat-quest-arm-insc.jsx、保存は 80-screen-rhythm-quest.jsx の BEAT_QUEST_STORE
const beatQuestAiMoveGo = async (fromUid, id, toUid, drop = '', store=BEAT_QUEST_STORE) => (beatQuestFarmOpen(await beatQuestStoryLoad(), 'insc') && store===BEAT_QUEST_STORE ? BEAT_QUEST_STORE.update((s) => (s.battle && !s.battle.over ? null : beatQuestAiMove(s, fromUid, id, toUid, drop))) : false);
const beatQuestAiName = (id) => (BEAT_QUEST_ARM_INSC[id] || {}).name || '';
const beatQuestAiSay = (x) => BEAT_QUEST_ARM_INSC[x.id].say(x.v);
// 「ダメージ +6%」のような終わりのひとまとまりを、途中で折らない
const BeatQuestAiText = ({ x }) => { const t = beatQuestAiSay(x), i = t.search(/(ダメージ|の量|たまる量|ゲージ) [+−]\d+%?$/); return i < 0 ? jaWrap(t) : <>{jaWrap(t.slice(0, i))}<span className="w">{t.slice(i)}</span></>; };
// 能力の並びの横に置く、短い効き目(v は刻印の数)
const BEAT_QUEST_AI_SHORT = Object.freeze({
  ring: 'EXゲージ獲得+v%',
  start: '初期EXゲージ+v',
  lead: '1手目ダメージ+v%',
  care: '回復量+v%',
  chase: '弱体特効+v%',
  brace: '被ダメージ−v%',
  light: '武器切替ダメージ+v%',
  linger: '弱体延長+1ラウンド',
  ready: '初期ガッツ+v',
  vessel: '最大ガッツ+v',
  pulse: '自動ガッツ回復+v%',
  thrift: '消費ガッツ−v%',
  spring: '自動ライフ回復+v%',
  drink: 'ライフ吸収v%',
  rest: 'ためる時回復v%',
  ward: '初期シールドv%',
  keen: 'クリティカル率+v',
  pride: '高ライフ時ダメージ+v%',
  grit: '低ライフ時ダメージ+v%',
  finish: 'とどめダメージ+v%',
  dash: '初回技ダメージ+v%',
  heavy: '大技ダメージ+v%',
  flow: '連続技ダメージ+v%',
  parry: '防御成功後ダメージ+v%',
  payback: '被弾後ダメージ+v%',
  swift: '素早さ+v',
});
const beatQuestAiShort = (x) => (BEAT_QUEST_AI_SHORT[x.id] || beatQuestAiName(x.id)).replace('v', x.v);
// 1本の刻印を見せる(装備の画面・武器の詳細)。short … 短い効き目だけ・無しなら名前と全文
const BeatQuestAiLines = ({ w, short = false }) => { const l = beatQuestAiOn() ? beatQuestArmInscOf(w) : []; return !l.length ? null : short ? <span className="ai" data-beat-quest-ai-names>{l.map((x) => <i key={x.id}>{beatQuestAiShort(x)}</i>)}</span>
  : <span className="ail" data-beat-quest-ai-lines>{l.map((x) => <span key={x.id}><i>{beatQuestAiName(x.id)}</i>{beatQuestAiSay(x)}</span>)}</span>; };
const BQAI_CSS = `
.bqc .shop.ai p{margin:0}.bqc .own.ai{margin-top:0}
.bqc.pick.ai .ln>span b{font-size:16px}.bqc.pick.ai .ln small{display:block;font-size:12px;line-height:1.4}`;
const BeatQuestAiScreen = ({ story, first = '', wide = false, onBack, onTab, onKind, backLabel = beatQuestLabBack(story) }) => {
  const lab = beatQuestLabMode(story), show = useBeatQuestLabWork(useBeatQuestStore(), !!lab), st = show.st, [uid, setUid] = React.useState(first), [slot, setSlot] = React.useState(null), [take, setTake] = React.useState(''), [flash, setFlash] = React.useState(0), [res, setRes] = React.useState('移した'), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(false), list = React.useRef(null);
  const order = Object.keys(BEAT_QUEST_ARM_GROW.rarity), held = new Set(Object.values(st.armWield).flat().filter(Boolean)), ready = st.armOk && st.farmOk, shards = beatQuestShardTotal(st), canInsc = beatQuestFarmOpen(story, 'insc');
  const mine = st.arms.items.slice().sort((a, b) => held.has(b.uid) - held.has(a.uid) || order.indexOf(b.rarity) - order.indexOf(a.rarity) || b.plus - a.plus || (a.uid < b.uid ? -1 : 1)), w = mine.find((x) => x.uid === uid) || mine[0] || null;
  React.useEffect(() => { beatQuestListToPick(list.current); }, [uid, wide, slot]);
  const frame = (cls, r, title, back, body) => (<div data-mh-screen data-beat-quest-gear={`ai-${cls || 'insc'}`} className={`mhqg bqq bqc ai ${cls || 'crf'} bqf-${r}`}><BeatQuestGearStyle /><ViewCss>{BQF_CSS + BQQ_CSS + BQGC_CSS + BQAI_CSS + (wide ? BQQ_WIDE_CSS + BQGC_WIDE_CSS : '') + (lab ? BQL_CSS : '') + BQG_GROW_CSS + (wide ? BQG_GROW_WIDE_CSS : '')}</ViewCss>
    <div className="mhqg-hd"><ScreenHead title={title} onBack={back[1]} backLabel={back[0]} compact right={beatQuestGearHeadRight(<span className="mhqg-mat">{BQG_SHARD}<b className="num">{shards.toLocaleString()}</b></span>)} /></div>{body}</div>);
  const warn = !ready ? <p className="mhqg-warn" role="alert">武器の記録を読み込めません</p> : bad ? <p className="mhqg-warn" role="alert">できませんでした。もう一度お試しください。</p> : null, home = [backLabel, onBack], shop = `sc shop${lab ? ' lab' : ''}`, tabs = <BeatQuestGrowTabs tab="insc" story={story} onTab={onTab} insc />;
  if (!w) return frame('', 'N', beatQuestLabTitle(story, '刻印', '育てる'), home, <><BeatQuestGrowLeft kind="weapon" onKind={onKind}><div className={shop} data-beat-quest-lab={lab || undefined}>{lab ? <BeatQuestLabCrew /> : null}<div className="bql-tx"><h3>なし</h3><p>戦いで拾うか、作ると手に入ります</p></div></div></BeatQuestGrowLeft><div className="rt">{tabs}<div className="bd">{warn}</div></div></>);
  const insc = beatQuestArmInscOf(w), used = beatQuestAiList(w).length, title = `${beatQuestArmItemName(w)}${w.plus ? ` +${w.plus}` : ''}`;
  if (slot !== null) { // 移す刻印を選ぶ
    const moves = beatQuestAiMoves(st, w.uid, slot), idOf = (m) => `${m.it.uid}:${m.x.id}`, gone = insc.find((x) => x.id === slot), can = gone ? { emerald: beatQuestHmArmPool(w).length > 0, diamond: gone.v < beatQuestHmArmTop(w, gone.id) } : {}, hms = ['emerald', 'diamond'].filter((x) => can[x] && beatQuestHmHave(st, x) > 0), hm = hms.includes(take) ? take : moves.length ? '' : hms[0] || '', m = hm ? null : moves.find((v) => idOf(v) === take) || moves[0] || null, back = ['刻印へ', () => { setSlot(null); setBad(false); }];
    if (!m && !hm) return frame('pick', w.rarity, '刻印を選ぶ', back, <div className="none">移せる刻印がありません。<br />刻印は、武器を拾った時か作った時に付きます。<br />鍵のある武器からは移せません。</div>);
    const move = async () => { if (busy) return; setBusy(true); setBad(false); const ok = await show.run(() => beatQuestAiMoveGo(m.it.uid, m.x.id, w.uid, slot), undefined, { k: 'insc' }).catch(() => false); setBusy(false); setBad(!ok); if (ok) { setSlot(null); setRes('移した'); setFlash((n) => n + 1); } };
    const redo = async () => { if (busy) return; setBusy(true); setBad(false); const out = await show.run(() => beatQuestHmArmInscGo(w.uid, slot, hm), undefined, { k: 'insc' }).catch(() => null); setBusy(false); setBad(!out); if (out) { setSlot(null); setRes(hm === 'emerald' ? '替わった' : '引き直した'); setFlash((n) => n + 1); } };
    return frame('pick', w.rarity, '刻印を選ぶ', back, <>{hms.length ? <BeatQuestHmStyle /> : null}<div className="sc shop">{hm ? null : <><div className={`bqf-${m.it.rarity}`}><img src={bqgWeaponArt(m.it)} alt="" draggable={false} /><h3>{beatQuestArmItemName(m.it)}</h3></div><i className="ar" /></>}<div className={`bqf-${w.rarity}`}><img src={bqgWeaponArt(w)} alt="" draggable={false} /><h3>{beatQuestArmItemName(w)}</h3></div></div>
      <div className="rt"><div className="lns">{gone ? <BeatQuestHmInsc st={st} can={can} value={hm} onPick={(x) => { setTake(x); setBad(false); }} /> : null}{moves.map((v) => <button key={idOf(v)} type="button" className="ln" data-beat-quest-ai-take={idOf(v)} aria-pressed={v === m} onClick={() => { setTake(idOf(v)); setBad(false); }}><img src={bqgWeaponArt(v.it)} alt="" draggable={false} loading="lazy" /><span><b>{beatQuestAiName(v.x.id)}</b><small><BeatQuestAiText x={v.x} /></small><small>{beatQuestArmItemName(v.it)}{held.has(v.it.uid) ? '・装備中' : ''}</small></span><span>{BQG_SHARD}{v.cost}</span></button>)}</div>
        <div className="bd"><p className="nt">{hm === 'diamond' ? <BeatQuestAiText x={gone} /> : gone ? `今の「${beatQuestAiName(gone.id)}」は消えます` : `${beatQuestArmItemName(m.it)}は残ります`}</p>{warn}{hm ? <PlateButton data-beat-quest-hm-insc={hm} disabled={busy || !ready} onClick={() => void redo()}>{hm === 'emerald' ? '別の刻印に替える' : '数を引き直す'}</PlateButton> : <PlateButton data-beat-quest-ai-move disabled={busy || !ready || shards < m.cost} onClick={() => void move()}>{shards < m.cost ? `あと かけら ${m.cost - shards}` : `「${beatQuestAiName(m.x.id)}」を移す`}</PlateButton>}</div></div></>);
  }
  return frame('', w.rarity, beatQuestLabTitle(story, '刻印', '育てる'), home, <><BeatQuestGrowLeft kind="weapon" onKind={onKind}><div className={`${shop} ai`} data-beat-quest-lab={lab || undefined}>{lab ? <BeatQuestLabCrew target={w.uid} work={show.work} result={flash ? 'moved' : ''} n={flash} /> : null}<img key={show.work ? 'w' : flash} className={flash && !show.work ? 'pop' : ''} src={bqgWeaponArt(w)} alt="" draggable={false} /><div className="bql-tx"><h3>{title}</h3><p>{beatQuestArmKindName(w)}・{BEAT_QUEST_RARITY_BY_ID[w.rarity].name}</p><p>{beatQuestArmName(w)}</p></div>{flash && !show.work ? <div className="bqf"><i className="bqf-res" data-beat-quest-ai-result="moved">{res}</i></div> : null}</div></BeatQuestGrowLeft>
    <div className="rt">{tabs}
      {[...insc, ...Array(Math.max(0, beatQuestArmInscMax(w) - used)).fill(null)].map((x, i) => <div key={x ? x.id : `e${i}`} className="pw sl" data-beat-quest-ai-slot={x ? x.id : ''}><span className={`mk${x ? ' on' : ''}`} /><div>{x ? <><b>{beatQuestAiName(x.id)}</b><BeatQuestAiText x={x} /></> : <><b>空き</b><small>ほかの武器の刻印を移せます</small></>}</div><PlateButton thin={!!x} data-beat-quest-ai-pick={x ? x.id : 'empty'} disabled={!canInsc || !ready} onClick={() => { setSlot(x ? x.id : ''); setTake(''); setFlash(0); setBad(false); }}>{!canInsc ? `第${BEAT_QUEST_FARM_OPEN.insc}話で開く` : x ? '入れ替える' : '選ぶ'}</PlateButton></div>)}
      {canInsc ? <BeatQuestHmSlot st={st} done={!!w.lb} disabled={busy || !ready} onGo={() => { if (busy) return; setBusy(true); setBad(false); void show.run(() => beatQuestHmArmSlotGo(w.uid), undefined, { k: 'insc' }).catch(() => false).then((ok) => { setBusy(false); setBad(!ok); if (ok) { setRes('枠が増えた'); setFlash((n) => n + 1); } }); }} /> : null}
      <div className="bd"><div className="own ai" ref={list} aria-label="持っている武器">{mine.map((x) => { const n = beatQuestArmInscOf(x).length; return <button key={x.uid} type="button" className={`bqf-${x.rarity}`} data-beat-quest-ai-own={x.uid} aria-pressed={x === w} aria-label={beatQuestArmItemName(x)} onClick={() => { setUid(x.uid); setFlash(0); setBad(false); }}><img src={bqgWeaponArt(x)} alt="" draggable={false} loading="lazy" />{n ? <i>◆{n}</i> : null}</button>; })}<BeatQuestGrowMore /></div>{warn}</div></div></>);
};
