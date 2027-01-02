// ビートクエストの「戦利品を1つ選ぶ」(社長 r1226-248「案A 縦長を並べる」・231「押して選ぶ → 詳しい効果と今の装備との差 → 受け取る」)
//   戦いの中(39-beat-quest-battle.jsx)と、話を終えた画面(80-screen-rhythm-quest.jsx)の両方で、この1つを使う
//   落ちる物・受け取りの計算は今のまま(beatQuestTakeDrop・beatQuestSkipDrop)。ここは見せ方だけ。差の▲・効果の言葉・決めるボタンは装備の画面と同じ部品
//   枠と光の絵 images/ui/beat-quest-loot/* は、今ある絵から組んだ物(tools/mode/art/beat-quest-loot-frames.py)
const BEAT_QUEST_LOOT_UID = 'gloot'; // 見比べの時だけ使う仮の名前。保存しない
const BEAT_QUEST_LOOT_DONE = { key: '' }; // もう出し終えた戦利品。向きを替えても、落ちて来る動きをやり直さない

// 候補を1体に付けた時の総合力。{ m, now 今の装備の名前, no 付けられない理由, one 付けた後, d 差 }
//   アクセは3つの枠のうち、総合力が1番高くなる枠で比べる(空いた枠が有れば、そこ)
const beatQuestLootFits = (st, info, adventure) => {
  const equip = beatQuestEquipOf(st, adventure), base = beatQuestForceRows(st, equip);
  const c = equip.common, layout = adventure && c ? beatQuestStoryEquipRead(st.storyEquipRaw, c) : null;
  return base.filter((r) => !info.w || r.m.sp === info.w.sp).map((r) => {
    if (info.w || !layout || !layout.ok || !equip.storyEquip) return { m: r.m, key: r.key, v: r.v }; // 前の武器(今週のボス)は、総合力では比べない
    const uid = info.item.armorTier ? beatQuestArmorUidOf(BEAT_QUEST_LOOT_UID) : BEAT_QUEST_LOOT_UID, it = { ...info.item, uid }, items = [...c.gear.items, it], bag = { ...c, gear: { ...c.gear, items } };
    const row = (layout.record.members || {})[r.key] || { armor: null, acc: [null, null, null] }, armor = beatQuestStoryEquipKind(it) === 'armor';
    const tries = (armor ? ['armor'] : [0, 1, 2]).map((slot) => {
      const x = beatQuestStoryEquipChange(layout, bag, r.key, slot, uid, true); if (!x.ok) return { no: x.reason === 'family' ? '同じシリーズは1個まで' : '装備できない' };
      const rows = beatQuestForceRows(st, { ...equip, gear: { ...equip.gear, items: [...equip.gear.items, it] }, common: bag, storyEquip: x.record }), me = rows.find((y) => y.key === r.key), worn = items.find((y) => y.uid === (armor ? row.armor : row.acc[slot]));
      return { one: me ? me.v : 0, worn };
    });
    const ok = tries.filter((x) => !x.no).sort((x, y) => y.one - x.one || (x.worn ? 1 : 0) - (y.worn ? 1 : 0))[0];
    return ok ? { m: r.m, key: r.key, v: r.v, one: ok.one, d: ok.one - r.v, worn: ok.worn || null } : { m: r.m, key: r.key, v: r.v, no: tries[0].no };
  });
};
// おすすめ: 紙に出す▲の数字が1番大きい物(同じなら、仲間みんなの▲の合計が大きい物)。上がる物が無ければ null
const beatQuestLootBest = (cards) => {
  const up = (c) => c.fits.map((f) => (f.no || !(f.d > 0) ? 0 : f.d)), top = (c) => Math.max(0, ...up(c)), all = (c) => up(c).reduce((x, y) => x + y, 0);
  return cards.filter((c) => top(c) > 0).sort((x, y) => top(y) - top(x) || all(y) - all(x))[0] || null;
};
// 受け取れない理由('' なら受け取れる)。戦いの中と、話を終えた画面で同じ
const beatQuestLootNo = (st, run, id) => (typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && BEAT_QUEST_GEAR_BAG.armorState() === 'broken' && beatQuestRunArmorOffer(run, id) ? BEAT_QUEST_ARMOR_BROKEN_NOTE
  : beatQuestIsWeaponDrop(id) ? (!st.wok ? '武器の持ち物を確かめられないため、受け取れません。' : st.weapons && Array.isArray(st.weapons.items) && st.weapons.items.length >= BEAT_QUEST_WEAPON_BAG_MAX ? '武器の持ち物が上限です。' : '')
  : st.gear.items.length >= BEAT_QUEST_GEAR_MAX ? `持ち物が上限(${BEAT_QUEST_GEAR_MAX}個)です。` : '');
// 受け取る。書けて、この組が片づいた時だけ true
const beatQuestLootTake = async (run, id) => {
  const ok = await beatQuestTakeDrop(id, run.replayDropIndex, run.seed), now = BEAT_QUEST_STORE.get().battle?.run;
  return !!(ok && now && (now.dropTaken === id || (run.replayDrops && now.seed === run.seed && now.replayDropIndex === run.replayDropIndex + 1)));
};
const beatQuestLootKindNm = (info) => (info.w ? '武器' : beatQuestStoryEquipKind(info.item) === 'armor' ? '防具' : 'アクセ');
// 出る合図の音と、受け取った音
const beatQuestLootSe = (n, db = -4, rate = 1) => { try { if (typeof Audio_ === 'object' && Audio_ && typeof Audio_.fgPlaySeFile === 'function') void Audio_.fgPlaySeFile(beatQuestVanishFile(n), { db: db + BEAT_QUEST_SE.master, now: true, ...(rate !== 1 ? { rate } : {}), wanted: beatQuestSeSoon() }); } catch (_) { /* 鳴らなくても選べる */ } };

// title … 上の見出し(無ければ出さない)/ lead … 選ぶ前に紙に書く文 / blocked(id) … 受け取れない理由('' なら受け取れる)/ had … もう手に入れた物の札
// hold … 前の場面がまだ画面を覆っている間は真。並びだけ先に出しておき、カードは覆いが取れてから落ちて来る
// onTake(id) … 受け取る(真偽を返す約束)/ onSkip … 受け取らない(渡した時だけボタンが出る)/ onDiscard … 持ち物を捨てに行く
const BeatQuestLoot = ({ st, run, adventure, title = '', lead = '戦利品を1つ選ぶ', blocked, had = null, onTake, onSkip = null, onDiscard = null, dropProps = null, coach = '', hold: covered = false }) => {
  const doneKey = `${run.seed}|${run.step}|${run.replayDropIndex ?? 0}`;
  const quick = beatQuestFxLen() !== 'full' || (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [ready, setReady] = React.useState(() => quick || BEAT_QUEST_LOOT_DONE.key === doneKey), [sel, setSel] = React.useState(''), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(''), [ask, setAsk] = React.useState(false);
  const [boxed, setBoxed] = React.useState(ready), box = React.useRef(null), rowRef = React.useRef(null), hold = covered || !boxed; // 宝箱が開くまでは、並びを出さずに待つ(39-beat-quest-celebrate.jsx)
  const ids = run.drop, wide = useBeatQuestWideView(), flight = React.useRef(false);
  const cards = React.useMemo(() => ids.map((id) => { const info = beatQuestResultDropInfo(id, beatQuestRunArmorOffer(run, id), beatQuestIsWeaponDrop(id) && beatQuestWeaponFresh(st, id)); return info ? { id, info, fits: beatQuestLootFits(st, info, adventure) } : null; }).filter(Boolean), [ids, st.gear, st.storyEquipRaw]);
  const best = beatQuestLootBest(cards.filter((c) => !blocked(c.id))), rec = best && best.id;
  React.useEffect(() => { setSel(''); setBad(''); }, [doneKey]);
  // いちばん良い物の段階の宝箱が出て、開いた所からカードが飛び出す
  const tier = ['L', 'R', 'U'].find((r) => cards.some((c) => c.info.base.rarity === r)) || 'N';
  React.useEffect(() => { if (!boxed) beatQuestCelWarm('chest', tier); }, []);
  React.useEffect(() => {
    if (covered || boxed) return undefined;
    const run = box.current = beatQuestCelChest({ tier, onOpen: () => {
      const row = rowRef.current; if (row) { const R = row.getBoundingClientRect(), W = row.offsetWidth, H = row.offsetHeight; if (R.width) row.querySelectorAll('.bqlo-card').forEach((e) => { e.style.setProperty('--dx', `${Math.round(W / 2 - e.offsetLeft + row.offsetLeft - e.offsetWidth / 2)}px`); e.style.setProperty('--dy', `${Math.round(H * 0.72 - e.offsetTop + row.offsetTop - e.offsetHeight / 2)}px`); }); }
      setBoxed(true);
    } });
    return () => { box.current = null; run.stop(); };
  }, [covered, doneKey]);
  React.useEffect(() => {
    if (hold) return undefined;
    if (ready) { BEAT_QUEST_LOOT_DONE.key = doneKey; return undefined; }
    const T = [...cards.map((c, i) => setTimeout(() => beatQuestLootSe('bit-note', -4, [1, 1.12, 1.26, 1.5, 1.68][i] || 1), 250 + i * 110)), setTimeout(() => setReady(true), 560 + cards.length * 110)];
    if (cards.some((c) => c.info.base.rarity === 'L')) T.push(setTimeout(() => beatQuestLootSe('xmas-love-shimmer', -6), 330 + cards.length * 110));
    return () => T.forEach(clearTimeout);
  }, [ready, doneKey, hold]);
  const jump = () => { if (box.current) box.current.skip(); setBoxed(true); setReady(true); }; // 待たずに選べる所まで飛ばす
  const cur = cards.find((c) => c.id === sel) || null, why = cur ? blocked(cur.id) : '';
  const take = async () => {
    if (flight.current || !cur || why) return; flight.current = true; setBusy(true); setBad('');
    beatQuestCelWarm('item', cur.info.base.rarity);
    try { if (await onTake(cur.id)) { if (beatQuestLvupMode() === 'still') beatQuestLootSe('crit-ring', -10); else void beatQuestCelItem({ tier: cur.info.base.rarity, art: <BeatQuestResultDropArt info={cur.info} />, name: cur.info.base.name }); /* 記録に書けた後で見せる。見せ場の間に閉じても、品は残る */ } else setBad('受け取れませんでした。もう一度お試しください。'); } catch (_) { setBad('受け取れませんでした。もう一度お試しください。'); } finally { flight.current = false; setBusy(false); }
  };
  const says = (info) => (info.w ? [String(info.base.gain || '')] : beatQuestGearSays(info.item, st.farm)).filter(Boolean);
  // カードに出すのは、短い数字の効果を2行まで(長い効果と条件は紙だけ)。長さは、全角を1・半角を0.55で数える
  const short = (info) => (info.w ? says(info) : says(info).flatMap((x) => String(x).split('・')).map((x) => x.replace(/ と[\s\u00a0].*$/, '')).filter((x) => /^\S+[\s\u00a0]*[+−]\u2060?\d+%?$/.test(x)))
    .filter((x) => [...x.replace(/\u2060/g, '')].reduce((n, c) => n + (c > '\u2fff' ? 1 : 0.55), 0) <= 6.8).slice(0, 2);
  // 紙には1つずつ分けて全部。引き換えは赤い字で1回だけ
  const cost = (info) => String(info.original.cost || '').replace(/体力/g, 'ライフ').split('・').filter((x) => x && x !== '—'), flat = (x) => String(x).replace(/[\s\u2060]/g, '').replace(/−/g, '-');
  const full = (info) => { const no = cost(info).map(flat); return [...new Set(says(info).flatMap((x) => String(x).split('・')))].filter((x) => x && !no.includes(flat(x))); };
  const roman = (info) => { const v = info.item ? bqgArmorRoman(info.item) : ''; return v ? <i className="tr num" data-bq-rank={v}>{v}</i> : null; };
  // 並び終わる前に押したカードは、飛ばすのと同時に選ぶ(前は飛ばすだけで、もう1回押すまで「受け取る」が押せなかった)。覆いの後ろや、まだ見えていないカードは選ばない
  const seen = (el) => { try { return Number(getComputedStyle(el).opacity) > 0.5; } catch (_) { return true; } };
  const pick = (id, el) => { if (covered) return; if (!ready) { const on = boxed && seen(el); jump(); if (!on) return; } setBad(''); setSel(id); const c = cards.find((x) => x.id === id); if (c) beatQuestCelWarm('item', c.info.base.rarity); /* 選んだ時に、見せ場の絵と音を読んでおく */ };
  const nm = (m) => m.name || beatQuestMonName(m.sp);
  const card = (c, i) => (
    <button key={c.id} type="button" className={`bqlo-card${blocked(c.id) ? ' no' : ''}`} style={{ '--i': i }} data-rarity={c.info.base.rarity} aria-pressed={sel === c.id} aria-label={`${c.info.rarity.name} ${c.info.base.name}`} data-beat-quest-loot={c.id} {...(c.info.w ? { 'data-beat-quest-drop-weapon': c.id } : {})} {...(dropProps ? { [dropProps]: c.id } : {})} onClick={(e) => pick(c.id, e.currentTarget)}>
      <span className="frame" aria-hidden="true" />{rec === c.id ? <span className="rec">おすすめ</span> : null}
      <span className="art" aria-hidden="true"><i className="star" /><i className="halo" /><i className="spark" /><span className="it"><BeatQuestResultDropArt info={c.info} /></span>{roman(c.info)}</span>
      <span className="tx"><i className="rar">{c.info.rarity.name}</i><b className="nm" data-long={String(c.info.base.name).length > 6 ? '' : undefined} style={JA_LABEL_STYLE}>{beatQuestNmCut(c.info.base.name)}</b><span className="say">{short(c.info).map((x) => <span key={x}>{x}</span>)}</span></span>
      <span className="fits">{c.fits.length ? c.fits.map((f) => <span key={f.key} className="f"><BeatQuestFace m={f.m} size={32} />{f.no ? <em className="bqk-d dn">×</em> : f.d ? <em className={`bqk-d ${f.d > 0 ? 'up' : 'dn'}`}>{f.d > 0 ? '▲' : '▼'}</em> : null}</span>) : null}</span>
    </button>);
  const paper = cur ? (<>
    <p className="hd"><b data-long={String(cur.info.base.name).length > 5 ? '' : undefined}>{beatQuestNmCut(cur.info.base.name)}</b>{roman(cur.info)}<i data-rarity={cur.info.base.rarity}>{cur.info.rarity.name}</i><u>{beatQuestLootKindNm(cur.info)}</u></p>
    <p className="fx">{full(cur.info).map((x) => <span key={x}>{x}</span>)}{cur.info.w ? beatQuestWeaponActiveTechs(cur.info.w).map((t) => <span key={t.id} className="tec" data-beat-quest-loot-tech={t.id}>{t.name}<BeatQuestRoles list={beatQuestKitRoles(t)} />{`技ランク ${beatQuestTechRank(t)}・${t.help ? '攻撃しない' : `威力 ${beatQuestPowText(t)}`}`}</span>) : null}{cost(cur.info).map((x) => <span key={x} className="cost">{x}</span>)}</p>
    {why || bad ? <p className="msg" role={bad ? 'alert' : undefined} data-beat-quest-loot-no style={JA_WRAP_STYLE}>{jaWrap(bad || why)}</p> : null}
    <ul>{cur.fits.map((f) => (
      <li key={f.key} data-beat-quest-loot-fit={f.key} data-d={f.no || f.d === undefined ? undefined : f.d}><span className="who"><BeatQuestFace m={f.m} size={32} /><span>{nm(f.m)}</span></span>
        {f.no ? <span className="ng">{f.no}</span> : f.d === undefined ? <span className="was">装備できる</span> : <><span className="sc">総合力 <BeatQuestDelta d={f.d} zero /></span><span className="was"><i className="lg">今の装備</i><i className="sm">今:</i> {f.worn ? beatQuestItemName(f.worn) : 'なし'}</span></>}</li>))}</ul>
  </>) : (<><p className="lead">{lead}</p>{had}</>);
  return (<>
    <BeatQuestKitStyle />
    <section className="bqlo" data-wide={wide ? '1' : '0'} data-n={cards.length} data-ready={ready ? '1' : hold ? 'hold' : '0'} data-sel={cur ? '1' : '0'} data-full={onDiscard ? '1' : undefined} onClick={() => { if (!ready && !covered) jump(); }}>
      <div className="bqlo-in">
        {title ? <h3 className="bqlo-h" data-beat-quest-over>{title}</h3> : null}
        <div className="bqlo-cards" ref={rowRef} data-beat-quest-drops data-bq-drop-capacity-coach={coach || undefined} {...(ready && !hold ? { 'data-beat-quest-loot-ready': '' } : {})}>{cards.map(card)}</div>
        <div className="bqlo-paper bqk-paper" data-beat-quest-loot-detail={sel} aria-live="polite" ref={beatQuestMoreRef}>{paper}</div>
        <div className="bqlo-ft">
          {onSkip ? <BeatQuestKitSub data-beat-quest-result-skip disabled={busy || hold || !ready} onClick={() => setAsk(true)}>受け取らない</BeatQuestKitSub> : null}
          {onDiscard ? <BeatQuestKitSub data-beat-quest-drop-gear disabled={busy || hold || !ready} onClick={() => { setSel(''); setBad(''); onDiscard(); /* 選んでいたカードは外す。分解して戻った時、同じ場所の「受け取る」を続けて押しても、選び直すまで受け取らない */ }}>持ち物を減らす</BeatQuestKitSub> : null}
          <BeatQuestKitGo data-beat-quest-loot-take disabled={busy || hold || !ready || !cur || !!why} onClick={() => { void take(); }}>受け取る ▶</BeatQuestKitGo>
        </div>
      </div>
    </section>
    {ask ? <ModalSheet title="受け取らない" onClose={() => setAsk(false)} dataProps={{ 'data-beat-quest-loot-skip-ask': '' }} footer={<PlateRow><ModalSheetButton data-beat-quest-loot-skip-yes onClick={() => { setAsk(false); onSkip(); }}>受け取らない</ModalSheetButton><ModalSheetButton kind="go" data-beat-quest-loot-skip-no onClick={() => setAsk(false)}>戻る</ModalSheetButton></PlateRow>}><p style={{ margin: 0, textAlign: 'center', fontSize: 15, fontWeight: 700, lineHeight: 1.7 }}>この戦利品は、もう選べなくなります。</p></ModalSheet> : null}
  </>);
};

const BEAT_QUEST_LOOT_CSS = `
.bqlo{container:bqlo/size;position:relative;flex:1 1 0;min-height:0;min-width:0;color:#fff4db;background:radial-gradient(90% 46% at 50% 34%,#a8702c 0,#a8702c00 100%),linear-gradient(#1c1009cc,#1c1009b0),#2b1a0e url('images/ui/beat-quest-battle/battle-command-desk.png') center/cover}
.bqlo em,.bqlo i,.bqlo u{font-style:normal;text-decoration:none}.bqlo :is(p,h3,ul){margin:0;padding:0;list-style:none}
.bqlo-in{position:absolute;inset:0;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:10px max(10px,var(--mh-sa-right,0px)) max(10px,var(--mh-sa-bottom,0px)) max(10px,var(--mh-sa-left,0px))}
.bqlo .bqlo-h.bqlo-h{flex:none;padding:0 0 12px;text-align:center;color:#fff3cf;font:900 21px/1.2 var(--bq-serif,"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif);text-shadow:0 2px 0 #4a2408,0 0 12px #000;background:url('images/ui/battle-cards/rule-gold.webp') center bottom/180px 16px no-repeat}
.bqlo-cards{flex:1 1 0;min-height:0;min-width:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:minmax(0,1fr);gap:8px 6px;padding:7px 2px 2px;isolation:isolate;justify-content:center}
.bqlo:not([data-n="1"]):not([data-n="2"]):not([data-n="3"]) .bqlo-cards{grid-template-columns:repeat(6,minmax(0,1fr))}.bqlo:not([data-n="1"]):not([data-n="2"]):not([data-n="3"]) .bqlo-card{grid-column:span 2}
.bqlo[data-n="4"] .bqlo-card{grid-column:span 3!important}.bqlo[data-n="5"] .bqlo-card:nth-child(4){grid-column:2 / span 2!important}
.bqlo[data-n="1"] .bqlo-cards{grid-template-columns:minmax(0,46%)}.bqlo[data-n="2"] .bqlo-cards{grid-template-columns:repeat(2,minmax(0,42%))}
.bqlo-card{--r:#e9d3a8;--n:#fff;position:relative;min-width:0;min-height:0;margin:0;padding:0;border:0;background:none;color:#fff8e6;font-family:inherit;text-align:center;transition:transform .18s ease-out,filter .18s}
.bqlo-card[data-rarity="U"]{--r:#9fd2ff}.bqlo-card[data-rarity="R"]{--r:#e3b1ff}.bqlo-card[data-rarity="L"]{--r:#ffe27a}
.bqlo-card>*{position:relative}
.bqlo-card .frame{position:absolute;inset:0;z-index:0;background:center/100% 100% no-repeat}
.bqlo-card[data-rarity="N"] .frame{inset:3px;background:none;border:0 solid transparent;border-image:url('images/success/kit/foot.webp') 34 fill / 15px / 0 stretch;filter:brightness(.82) drop-shadow(0 3px 3px #0009)}
.bqlo-card:not([data-rarity="N"]) .frame{filter:drop-shadow(0 4px 4px #000a)}
.bqlo-card .art{z-index:1;display:block}
.bqlo-card :where(.art>i){position:absolute;pointer-events:none;background:center/contain no-repeat;opacity:0}
.bqlo-card .it{position:absolute;inset:0 0 9%;display:block;animation:bqloFloat 2.6s ease-in-out infinite alternate}
.bqlo-card .it :is(img,canvas,svg){display:block;width:100%!important;height:100%!important;object-fit:contain;filter:drop-shadow(0 5px 3px #000a)}
.bqlo-card .star{left:50%;top:44%;width:150%;aspect-ratio:1;transform:translate(-50%,-50%)}
.bqlo-card .halo{left:8%;right:8%;bottom:0;aspect-ratio:3.4;background-size:100% 100%}
.bqlo-card[data-rarity="N"] .halo{opacity:1;background:radial-gradient(50% 50%,#000b 0,#0006 55%,#0000);bottom:4%;aspect-ratio:4.4}
.bqlo-card[data-rarity="U"] .halo{opacity:.8;background-image:url('images/ui/beat-quest-loot/ring-U.webp')}
.bqlo-card[data-rarity="R"] .halo{opacity:1;background-image:url('images/ui/beat-quest-loot/ring-R.webp')}
.bqlo-card[data-rarity="L"] .halo{opacity:1;background-image:url('images/ui/beat-quest-loot/ring-L.webp')}
.bqlo-card[data-rarity="U"] .star{opacity:.5;width:80%;background:radial-gradient(50% 50%,#8fd0ff 0,#4aa0ff66 45%,#4aa0ff00)}
.bqlo-card[data-rarity="R"] .star{opacity:.62;width:118%;background-image:url('images/ui/beat-quest-loot/star-R.webp')}
.bqlo-card[data-rarity="L"] .star{opacity:.95;width:150%;background-image:url('images/ui/beat-quest-loot/star-L.webp')}
.bqlo-card[data-rarity="L"] .spark{opacity:1;inset:-10% -6% 0;background-image:url('images/ui/beat-quest-loot/spark-L.webp');z-index:2}
.bqlo-card{display:flex;flex-direction:column;padding:15px 9px 15px}.bqlo-card .art{flex:1 1 0;min-height:0}
/* 字の段の高さをそろえて、どの品でも絵を同じ大きさで見せる(--tx … レア度・名前2行・効果2行)。字は、枠の線の内側に収める */
.bqlo-card:not([data-rarity="N"]) .tx{padding-inline:max(4px,5.5%)}.bqlo:is([data-n="4"],[data-n="5"]){--tx:46px}
.bqlo-card.no{filter:grayscale(.75) brightness(.8)}
.bqlo-paper .hd .tr{min-width:18px;padding:0 3px;border-radius:3px;background:#1a0f07;border:1px solid #d9b25c;color:#ffe9b0;font:900 12px/1.3 serif;text-align:center}.bqlo-card .art .tr{position:absolute;pointer-events:auto;z-index:3;right:5px;bottom:4px;opacity:1;min-width:20px;padding:1px 4px;border-radius:3px;background:#1a0f07d9;border:1px solid #d9b25c;color:#ffe9b0;font:900 13px/1.2 serif;text-align:center}
.bqlo-card .tx{box-sizing:border-box;min-height:var(--tx,78px);z-index:2;display:flex;flex-direction:column;align-items:center;gap:1px;min-width:0;text-shadow:0 1px 2px #000,0 0 3px #000}
.bqlo-card .rar{font:900 11px/1.2 sans-serif;color:var(--r)}.bqlo-card .nm{font:900 14px/1.2 var(--bq-serif,"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif);color:var(--n)}
.bqlo-card .say{display:flex;flex-direction:column;align-items:center;font-size:11px;font-weight:700;line-height:1.3;color:#ffeec8}.bqlo-card .say>span{word-break:auto-phrase}
.bqlo-card>.rec{position:absolute;z-index:4;top:-7px;left:50%;width:90px;height:21px;transform:translateX(-50%);display:grid;place-items:center;font:900 11px/1 sans-serif;color:#eaffd9;text-shadow:0 1px 2px #03240c,0 0 2px #03240c;background:url('images/ui/battle-cards/plate-green.webp') center/100% 100% no-repeat}
.bqlo-card .fits{z-index:2;flex:none;display:flex;justify-content:center;gap:3px;margin-top:4px}.bqlo-card .f{position:relative;width:26px;height:26px;border-radius:50%;background:#f4e6c4;box-shadow:0 0 0 1px #6d4d27}.bqlo-card .f img{display:block;width:100%;height:100%;object-fit:contain;border-radius:50%}
.bqlo-card .f .bqk-d{position:absolute;right:-4px;bottom:-5px;font:900 12px/1 sans-serif;color:#4be468;-webkit-text-stroke:3px #10331a;paint-order:stroke fill}.bqlo-card .f .bqk-d.dn{color:#ff8b7c;-webkit-text-stroke-color:#4a130c}
.bqlo[data-sel="1"] .bqlo-card[aria-pressed="false"]{filter:brightness(.72)}.bqlo[data-sel="1"] .bqlo-card.no[aria-pressed="false"]{filter:grayscale(.75) brightness(.6)}.bqlo-card[aria-pressed="true"]{z-index:3}
.bqlo-card[aria-pressed="true"]::before{position:absolute;inset:-9px;z-index:0;content:'';background:radial-gradient(closest-side,#ffe89ae0 40%,#ffe89a00);pointer-events:none}
.bqlo-card[aria-pressed="true"] .frame{filter:drop-shadow(0 0 2px #fff6cf) drop-shadow(0 0 7px #ffe27a)}
.bqlo-card[data-rarity="U"] .frame{background-image:url('images/ui/beat-quest-loot/frame-U-tall.webp')}.bqlo-card[data-rarity="R"] .frame{background-image:url('images/ui/beat-quest-loot/frame-R-tall.webp')}.bqlo-card[data-rarity="L"] .frame{inset:-5px -3px;background-image:url('images/ui/beat-quest-loot/frame-L-tall.webp')}
.bqlo-paper{flex:none;box-sizing:border-box;height:154px;overflow-y:auto;overscroll-behavior:contain;padding:8px 12px;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch;color:#38271d}
.bqlo-paper .lead{display:grid;place-items:center;min-height:36%;font:900 17px/1.4 var(--bq-serif,"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif)}.bqlo-paper .lead:last-child{min-height:100%}
.bqlo-paper .hd{display:flex;flex-wrap:wrap;align-items:center;gap:2px 6px}.bqlo-paper .hd b{font:900 16px/1.3 var(--bq-serif,"Yu Mincho","Hiragino Mincho ProN","Noto Serif CJK JP",serif)}
.bqlo-paper .hd :is(i,u){flex:none;font-size:12px;font-weight:900;line-height:1.5;color:#5e4836}.bqlo-paper .hd [data-rarity="U"]{color:#174a8c}.bqlo-paper .hd [data-rarity="R"]{color:#7a35a8}.bqlo-paper .hd [data-rarity="L"]{color:#7e4200}
.bqlo-paper .fx{word-break:auto-phrase;display:flex;flex-wrap:wrap;gap:0 12px;margin-top:3px;font-size:13px;font-weight:800;line-height:1.45}.bqlo-paper .fx .cost,.bqlo-paper .msg{color:#9a2a18}.bqlo-paper .fx .tec{display:inline-flex;align-items:center;gap:0 6px}.bqlo-paper .msg{font-size:12px;font-weight:800;line-height:1.4}
.bqlo-paper ul{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;gap:6px;margin-top:6px;padding-top:6px;border-top:1px solid #8a6a4366}
.bqlo-paper li{display:grid;justify-items:center;gap:1px;min-width:0;font-size:11px;font-weight:800;line-height:1.35;text-align:center}.bqlo-paper .who{display:flex;align-items:center;gap:4px;min-width:0;max-width:100%}.bqlo-paper .who>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.bqlo-paper .who img{flex:none;width:24px;height:24px;border-radius:50%;background:#f4e6c4;object-fit:contain}
.bqlo-paper .sc{white-space:nowrap}.bqlo-paper .sc .bqk-d{font-size:16px}.bqlo-paper .was{color:#5e4831;word-break:auto-phrase}.bqlo-paper .was .lg{display:none}.bqlo-paper .ng{color:#9a2a18;word-break:auto-phrase}
.bqlo-paper .note{margin-top:4px;font-size:11px;font-weight:700;line-height:1.4;text-align:center;color:#5e4831;word-break:auto-phrase}.bqlo-paper .had b{display:inline-flex;align-items:center;gap:2px}.bqlo-paper .had b>i{display:block;width:24px;height:24px}.bqlo-paper .had b>i>*{width:100%!important;height:100%!important;object-fit:contain}
.bqlo-paper .had{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:2px 8px;font-size:12px;font-weight:800}
.bqlo-ft{flex:none;display:flex;gap:8px}.bqlo-ft>*{flex:1 1 0;min-width:0;min-height:50px}.bqlo-ft>.go{flex:2 1 0}
/* 戦利品の下の操作ボタン。縦で幅が足りないのは左の6字と、3つ並ぶ場合。横は右の列に収める。 */
@container bqlo (max-width:388px){
 .bqlo-ft>[data-beat-quest-result-skip],.bqlo-ft:has(>:nth-child(3))>.bqk-btn{-webkit-text-size-adjust:100%;text-size-adjust:100%}
}
@container bqlo (min-aspect-ratio:1/1) and (max-width:800px){
 .bqlo-ft>.bqk-btn{-webkit-text-size-adjust:100%;text-size-adjust:100%}
}
@container bqlo (min-aspect-ratio:1/1) and (max-width:530px){
 .bqlo-ft>[data-beat-quest-loot-take]>span{font-size:13px}
}
/* 持ち物が上限の時は3つ並ぶ。字がはみ出さない幅に分ける。紙は、理由の1行の分だけ今の装備を外す */
.bqlo .bqlo-ft:has(>:nth-child(3))>.bqk-btn.bqk-btn{padding:0 2px;font-size:12px}.bqlo-ft>[data-beat-quest-drop-gear]{flex-grow:1.2}.bqlo-ft:has(>:nth-child(3))>.go{flex-grow:1.3}.bqlo-paper:has(.msg) .was{display:none!important}
@container bqlo (max-height:500px){.bqlo-in{gap:5px;padding-block:6px}.bqlo .bqlo-h.bqlo-h{padding-bottom:9px;font-size:18px;background-size:150px 13px}.bqlo-card{padding:11px 8px 12px}.bqlo-card .nm{font-size:13px}.bqlo-paper{height:142px;padding:5px 10px}.bqlo-paper .fx{font-size:12px;margin-top:1px}.bqlo-paper ul{margin-top:3px;padding-top:3px}.bqlo-ft>*{min-height:44px}}
/* 4つ以上はカードが小さいので、効果は紙だけに書き、絵を大きく見せる */
.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .say{display:none}
@container bqlo (max-width:380px){.bqlo .bqlo-card .nm{font-size:13px}}
.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .nm{font-size:13px}.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .nm[data-long]{font-size:12px;letter-spacing:-.04em}
/* 小さいカード: 光より品が見えるように、光を弱く小さく、品を大きく */
.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .it{inset:-9% 0 6%}.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .star{width:84%;opacity:.4}.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .spark{opacity:.45;inset:0}.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card:not([data-rarity="N"]) .it :is(img,canvas,svg){filter:drop-shadow(0 0 2px #1a0d04) drop-shadow(0 0 3px #1a0d04)}
@container bqlo (max-width:345px){.bqlo .bqlo-paper{height:174px}.bqlo .bqlo-card .say{font-size:10px}}
@container bqlo (max-height:535px) and (max-aspect-ratio:1/1){.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card{padding-block:8px 11px}.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .rar{display:none}.bqlo:is([data-n="4"],[data-n="5"]) .tx{min-height:32px}}
@container bqlo (max-height:570px){.bqlo:is([data-n="4"],[data-n="5"]) .bqlo-card .fits{display:none}}
/* 横: 札は左・詳しい中身は右 */
@container bqlo (min-aspect-ratio:1/1){
 .bqlo-in{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;gap:6px 14px;padding:8px max(12px,var(--mh-sa-right,0px)) max(8px,var(--mh-sa-bottom,0px)) max(12px,var(--mh-sa-left,0px))}
 .bqlo-cards{grid-area:1/1/-1/2;gap:10px;padding:9px 6px 5px}.bqlo-in>.bqlo-h.bqlo-h{grid-area:1/2;font-size:18px;padding-bottom:9px;background-size:150px 13px}.bqlo-paper{grid-area:2/2;height:auto;min-height:0}.bqlo-ft{grid-area:3/2}.bqlo-ft>*{flex:none;min-height:46px}.bqlo-ft>.go{flex:1 1 0}.bqlo-ft:has(>:nth-child(3)){flex-wrap:wrap}.bqlo-ft:has(>:nth-child(3))>*{flex:1 1 0;min-height:44px}.bqlo-ft:has(>:nth-child(3))>.go{flex:1 1 100%;order:-1}
 .bqlo .bqlo-ft>.bqk-btn:not(.go){padding:0 8px;font-size:13px}
 .bqlo-card{padding:18px 13px 18px}.bqlo-card .nm{font-size:15px}
 .bqlo-in:not(:has(>.bqlo-h))>.bqlo-paper{grid-row:1/3}
 .bqlo-paper ul{grid-auto-flow:row;grid-template-columns:minmax(0,1fr);gap:5px}.bqlo-paper li{grid-template-columns:minmax(0,1fr) auto;justify-items:start;text-align:left;gap:0 6px}.bqlo-paper .was .lg{display:inline}.bqlo-paper .was .sm{display:none}.bqlo-paper .was{grid-column:1/-1;padding-left:28px;margin-top:-4px}
}
@container bqlo (min-aspect-ratio:1/1) and (max-height:300px){.bqlo-paper .hd{flex-wrap:nowrap;white-space:nowrap;gap:0 4px}.bqlo-paper .hd b{font-size:15px}.bqlo-paper .hd b[data-long]{font-size:13px;letter-spacing:-.04em}.bqlo-paper .hd:has(b[data-long]) .tr{display:none}.bqlo-ft>.go.go.go{font-size:14px;padding:0 6px}.bqlo .bqlo-ft:not(:has(>:nth-child(3)))>.bqk-btn.bqk-btn:not(.go){padding:0 5px;font-size:12px;letter-spacing:-.03em}.bqlo-card{padding:12px 9px 12px}.bqlo-card .nm{font-size:13px}.bqlo-card .nm[data-long]{font-size:12px;letter-spacing:-.05em}.bqlo-paper .was{display:none}.bqlo-paper{padding:4px 9px}}
@container bqlo (min-aspect-ratio:1/1) and (max-height:300px) and (max-width:600px){.bqlo-in>.bqlo-h.bqlo-h{display:none}.bqlo-in>.bqlo-paper.bqlo-paper{grid-row:1/3}}
/* 持ち物が上限の時の、せまい画面。ボタンの字を1段小さく、低い横は仲間を1行に並べて理由の場所を空ける */
@container bqlo (max-width:600px){.bqlo[data-full] .bqlo-ft>.bqk-btn.bqk-btn.bqk-btn:not(.go){padding:0;font-size:11px;letter-spacing:-.05em}}
@container bqlo (min-aspect-ratio:1/1) and (max-height:350px){.bqlo-paper:has(.msg) ul{grid-auto-flow:column;grid-template-columns:none;grid-auto-columns:minmax(0,1fr)}.bqlo-paper:has(.msg) li{grid-template-columns:auto auto;justify-content:start;align-items:center}.bqlo-paper:has(.msg) .who>span{display:none}.bqlo-paper:has(.msg) .who{min-width:24px}.bqlo-paper:has(.msg) .sc .bqk-d{font-size:14px}.bqlo-paper:has(.msg) .sc{font-size:0}}
@container bqlo (min-aspect-ratio:1/1) and (max-width:600px){.bqlo-paper:has(.msg) ul{gap:4px}.bqlo-paper:has(.msg) li{gap:0 3px}.bqlo-paper:has(.msg) .who{min-width:20px}.bqlo-paper:has(.msg) .who img{width:20px;height:20px}.bqlo-paper:has(.msg) .sc .bqk-d{font-size:12px}}
@container bqlo (min-aspect-ratio:1/1) and (max-height:300px){.bqlo[data-full] .bqlo-paper .lead{min-height:0;font-size:14px;line-height:1.2}.bqlo[data-full] .bqlo-paper .had{gap:0 8px;line-height:1.3}.bqlo[data-full] .bqlo-paper .had b>i{width:20px;height:20px}.bqlo[data-full] .bqlo-in>.bqlo-h.bqlo-h{display:none}.bqlo[data-full] .bqlo-in>.bqlo-paper.bqlo-paper{grid-row:1/3}}
/* 出方: 宝箱から飛び出して、開いて止まる。押せば飛ばす */
.bqlo[data-ready="hold"] .bqlo-card{opacity:0}[data-bqlo] .bqp-allies :is(.f,.f *){transition:none!important}
.bqlo[data-ready="0"] .bqlo-card{animation:bqloDrop .52s cubic-bezier(.2,.9,.3,1.18) calc(var(--i)*.11s) both}.bqlo[data-ready="0"] .bqlo-card :is(.tx,.fits,.rec){animation:bqloIn .22s ease-out calc(var(--i)*.11s + .32s) both}
@keyframes bqloDrop{0%{opacity:0;transform:translate(var(--dx,0),var(--dy,-70%)) rotateY(88deg) scale(.24)}14%{opacity:1}58%{opacity:1;transform:translateY(-9%) rotateY(0) scale(1.05)}80%{transform:translateY(2%)}100%{opacity:1;transform:none}}
@keyframes bqloIn{from{opacity:0}to{opacity:1}}
@keyframes bqloFloat{from{transform:translateY(3px)}to{transform:translateY(-4px)}}
@media (prefers-reduced-motion:reduce){.bqlo-card .it{animation:none}}
/* 話を終えた画面: 縦に余る時は、上に隊が立つ */
.bqlo-scene{position:relative;flex:1 1 0;min-height:0;display:flex;align-items:flex-end;justify-content:center;padding:0 2% 14px;overflow:hidden;background:#758467 var(--bq-ch2-battle-bg,url('images/ui/beat-quest-battle/battle-bg.png')) center 65%/cover no-repeat}.bqlo-scene .m{flex:1 1 0;min-width:0;height:64%;animation:bqloHop 1.5s ease-in-out infinite}.bqlo-scene .m:nth-child(1){order:2;height:80%;flex-grow:1.25}.bqlo-scene .m:nth-child(2){order:1;animation-delay:-.5s}.bqlo-scene .m:nth-child(3){order:3;animation-delay:-1s}.bqlo-scene .m>*{width:100%!important;height:100%!important;object-fit:contain;object-position:center bottom}
.mhbq-wide .bqlo-scene{display:none}.mhbq-result:not(.mhbq-wide) .bqlo-scene~.bqlo{flex:none;height:560px}
@media (max-height:720px){.bqlo-scene{display:none}.mhbq-result:not(.mhbq-wide) .bqlo-scene~.bqlo{flex:1 1 0;height:auto}}
@keyframes bqloHop{0%,60%,100%{transform:none}78%{transform:translateY(-7%)}}
@media (prefers-reduced-motion:reduce){.bqlo-scene .m{animation:none}}
/* 戦いの中: 敵は消えきっている。隊の札はしまい、場には勝った隊だけが立つ */
[data-bqlo] :is(.bqp-party,.bqp-foe-art,.bqp-plate,.bqp-sub){display:none!important}
.bqv-camp [data-bqlo] .bqv-panel.bqlop{display:flex;flex:none;height:min(70.5cqh,580px);max-height:none;min-height:0;padding:0;background:none;border:0}
.bqv-camp :is([data-bqlo="4"],[data-bqlo="5"]) .bqv-panel.bqlop{height:min(84cqh,640px)}
/* 勝った隊は、前の仲間を真ん中にして横に並ぶ */
[data-bqlo]:not(.bqp-wide) .bqp-allies.bqp-allies .f{--b:16cqh!important;--w:31cqw!important;--h:44cqh!important}[data-bqlo]:not(.bqp-wide) .bqp-allies.bqp-allies .p0{--l:26cqw!important;--b:7cqh!important;--w:48cqw!important;--h:58cqh!important}
[data-bqlo]:not(.bqp-wide) .bqp-allies.bqp-allies .p1{--l:1cqw!important}[data-bqlo]:not(.bqp-wide) .bqp-allies.bqp-allies .p2{--l:68cqw!important}
/* 場が低くても、勝った仲間は出す(39-beat-quest-ex-ui.jsx の、低い場では絵をしまう決まりより強く) */
.bqv-camp [data-bqlo]:not(.bqp-wide) .bqp-field.bqp-field>.bqp-allies{display:block}
/* 低い縦: 場を残すと中身が狭くなるので、全部を選ぶ画面に使う */
@container bqcamp (max-height:600px){.bqv-camp [data-bqlo]:not(.bqp-wide) .bqv-panel.bqlop.bqlop{height:100%}.bqv-camp [data-bqlo]:not(.bqp-wide) .bqp-field{display:none}}
@container bqcamp (max-height:720px){.bqv-camp [data-bqlo]:is([data-bqlo="4"],[data-bqlo="5"]):not(.bqp-wide) .bqv-panel.bqlop.bqlop{height:100%}.bqv-camp [data-bqlo]:is([data-bqlo="4"],[data-bqlo="5"]):not(.bqp-wide) .bqp-field{display:none}}
.bqv-camp [data-bqlo].bqp-wide{display:block}.bqv-camp [data-bqlo].bqp-wide .bqv-panel.bqlop{position:absolute;inset:0;z-index:6;height:auto}
`;
