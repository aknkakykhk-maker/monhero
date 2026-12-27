// ビートクエストの戦いに勝った後の「戦利品を1つ選ぶ」(社長 r1226-223)。札・見比べ・選んでから受け取る操作をここに置く。
//   落ちる物・受け取りの計算は今のまま(beatQuestTakeDrop・beatQuestSkipDrop)。ここは見せ方だけ
//   枠と光の絵 images/ui/beat-quest-loot/* は、今ある絵から組んだ物(tools/mode/art/beat-quest-loot-frames.py)

// 見比べの行(今の装備 → 戦利品)。固定の数と割合を、変わる物から順に。{ k, label, text, d(差の字・無ければ ''), up }
const beatQuestLootRows = (next, now) => {
  const rows = [];
  const add = (k, label, a, b, unit) => { if (!a && !b) return; const d = a - b; rows.push({ k, label, text: a ? `${a > 0 ? '+' : '−'}${Math.abs(a)}${unit}` : 'なし', d: d ? `${Math.abs(d)}${unit}` : '', all: !b, up: d > 0, w: Math.abs(d) * (unit ? 3 : 1) }); };
  for (const [k, label] of BQG_FLAT_FX) add(k, label === '最大ライフ' ? 'ライフ' : label, bqgFlatVal(next[k]), bqgFlatVal(now[k]), '');
  const pct = (v) => (v < 0 ? -1 : 1) * bqgPctRound(v);
  for (const [k, label] of BQG_NUM_FX) add(k, BQG_FX_AIM[k] || label, pct(next[k]), pct(now[k]), '%');
  return rows.sort((a, b) => b.w - a.w);
};
// その戦利品を付けられるマスモンごとの見比べ
const beatQuestLootFits = (info, party, equip) => {
  const slot = info.item && BEAT_GEAR_SLOTS.find((x) => x.id === beatGearSlotOf(info.item));
  const kind = !info.w && equip.storyEquip ? beatQuestStoryEquipKind(info.item) : '';
  return party.filter((m) => !info.w || m.sp === info.w.sp).map((m) => {
    const acc = kind === 'acc' ? beatQuestResultAccIndex(equip, m, info.item) : 0;
    const worn = beatQuestResultWorn(equip, m, info.w ? 'weapon' : slot && slot.id, info.original.slot, acc);
    const rows = beatQuestLootRows(info.fx, (worn && worn.fx) || {}), ups = rows.filter((r) => r.d && r.up).length, downs = rows.filter((r) => r.d && !r.up).length;
    return { m, worn, rows, mark: ups && !downs ? 'up' : downs && !ups ? 'down' : ups ? 'mix' : 'same' };
  });
};
const BeatQuestLootDelta = ({ r }) => (r.d ? <em className={r.up ? 'up' : 'dn'}>{r.up ? '▲' : '▼'}{r.d}</em> : null);
const BeatQuestLootFace = ({ f, on = false }) => <span className={`face ${f.mark}${on ? ' on' : ''}`}><img src={beatQuestFaceSrc(f.m.sp)} alt={f.m.name || beatQuestMonName(f.m.sp)} draggable={false} /></span>;
const beatQuestLootText = (s) => jaWrap(String(s || '').replace(/体力/g, 'ライフ'));

const BeatQuestLoot = ({ look, b, run, st, full, wFull, onTake, onSkip, onDiscard }) => {
  const [sel, setSel] = React.useState(() => (typeof window !== 'undefined' && window.__mhLootSel) || '');
  const party = beatQuestFieldParty(st.party, st.starter).members, equip = beatQuestEquipOf(st, !!(run.story || run.train));
  const cards = run.drop.map((id) => ({ id, info: beatQuestResultDropInfo(id, beatQuestRunArmorOffer(run, id), beatQuestIsWeaponDrop(id) && beatQuestWeaponFresh(st, id)) })).filter((x) => x.info)
    .map((x) => { const fits = beatQuestLootFits(x.info, party, equip); return { ...x, fits, best: fits.find((f) => f.mark === 'up') || fits.find((f) => f.mark === 'mix') || fits[0], off: beatQuestIsWeaponDrop(x.id) ? wFull : full }; });
  // おすすめの印: 装備の画面の「おすすめで付ける」と同じ点数(beatQuestItemScore)。武器には点数が無いので、武器が混ざった時は付けない
  const rec = cards.some((c) => c.info.w) ? null : cards.filter((c) => !c.info.fx.healer && c.fits.some((f) => f.mark !== 'same' && f.mark !== 'down')).sort((x, y) => beatQuestItemScore(y.info.item) - beatQuestItemScore(x.info.item))[0];
  const cur = cards.find((c) => c.id === sel);
  const plain = (c) => c.info.original.gain && !/[+＋]\d+%?$/.test(c.info.original.gain) && !c.info.w ? c.info.original.gain : '';
  const card = (c) => {
    const { info, best } = c, rows = best ? best.rows : [], note = plain(c);
    return (
      <button key={c.id} type="button" className="bql-card" data-rarity={info.base.rarity} aria-pressed={sel === c.id} disabled={c.off} data-beat-quest-loot={c.id} onClick={() => setSel(c.id)}>
        <span className="frame" aria-hidden="true" />{rec === c ? <span className="rec">おすすめ</span> : null}
        <span className="art" aria-hidden="true"><i className="star" /><i className="halo" /><i className="spark" /><span className="it"><BeatQuestResultDropArt info={info} /></span></span>
        <span className="tx">
          <span className="hd"><i className="rar">{info.rarity.name}</i><b className="nm" style={JA_LABEL_STYLE}>{beatQuestFoeNameWrap(info.base.name)}</b></span>
          {info.w ? <span className="note">{beatQuestLootText(info.base.gain)}</span> : note ? <span className="note" style={JA_LABEL_STYLE}>{beatQuestLootText(note)}</span> : null}
          <span className="rows">{rows.slice(0, look === 'a' ? (note || info.w ? 1 : 3) : (note || info.w ? 2 : 3)).map((r) => <span key={r.k}><span>{r.label}</span>{r.all && r.d ? null : <strong>{r.text}</strong>}<BeatQuestLootDelta r={r} /></span>)}</span>
        </span>
        <span className="fits">{c.fits.length ? c.fits.map((f) => <BeatQuestLootFace key={beatQuestMemberKey(f.m)} f={f} />) : <small>付けられるマスモンなし</small>}</span>
      </button>
    );
  };
  return (<>
    <h3 className="bql-h" data-beat-quest-over><span>{b.foe.name} 撃破!</span></h3>
    <p className="mhqb-num bql-sub">戦利品を1つ選ぶ</p>
    <div className="bql-cards" data-beat-quest-drops>{cards.map(card)}</div>
    {look === 'a' ? <div className="bql-cmp">{cur ? <>
      <p><b>{cur.info.base.name}</b>{cur.info.original.cost && cur.info.original.cost !== '—' ? <small>{beatQuestLootText(cur.info.original.cost)}</small> : null}</p>
      <ul>{cur.fits.slice(0, 3).map((f) => <li key={beatQuestMemberKey(f.m)}><BeatQuestLootFace f={f} /><span className="was"><small>いまは</small>{f.worn ? f.worn.name : 'なし'}</span><span className="ds">{f.rows.filter((r) => r.d).slice(0, 2).map((r) => <span key={r.k}>{r.label}<BeatQuestLootDelta r={r} /></span>)}</span></li>)}</ul>
    </> : null}</div> : null}
    <PlateButton className="bql-take" disabled={!cur} data-beat-quest-loot-take onClick={() => { if (cur) onTake(cur.id); }}>{cur ? '受け取る ▶' : '戦利品を選ぶ'}</PlateButton>
  </>);
};

const BEAT_QUEST_LOOT_CSS = `
/* 敵は消えきっている。隊の札はしまい、戦いの場は勝った3体だけにする */
[data-bql] :is(.bqp-party,.bqp-foe-art,.bqp-plate,.bqp-sub){display:none!important}
.bqv-camp [data-bql] .bqv-panel.bql{--g:#ffe08a;position:relative;max-height:none;gap:0;padding:10px max(8px,var(--mh-sa-right,0px)) max(10px,var(--mh-sa-bottom,0px)) max(8px,var(--mh-sa-left,0px));overflow:hidden;background:radial-gradient(90% 46% at 50% 34%,#a8702c 0,#a8702c00 100%),linear-gradient(#1c1009cc,#1c1009b0),#2b1a0e url('images/ui/beat-quest-battle/battle-command-desk.png') center/cover;box-shadow:inset 0 8px 10px -5px #000a}
.bql .bql-h.bql-h{flex:none;margin:0;padding:0 0 13px;text-align:center;color:#fff3cf;font:900 22px/1.2 var(--bq-serif);text-shadow:0 2px 0 #4a2408,0 0 12px #000;background:url('images/ui/battle-cards/rule-gold.webp') center bottom/192px 18px no-repeat}
.bql .bql-sub.bql-sub{flex:none;margin:0 0 8px;text-align:center;font-size:13px;line-height:1.4;color:#ffe6b0}
.bql-cards{flex:none;min-width:0;min-height:0;isolation:isolate}
.bql-card{--r:#e9d3a8;--n:#fff;position:relative;min-width:0;min-height:0;margin:0;padding:0;border:0;background:none;color:#fff8e6;font-family:inherit;text-align:center;transition:transform .18s ease-out,filter .18s}
.bql-card[data-rarity="U"]{--r:#9fd2ff}.bql-card[data-rarity="R"]{--r:#e3b1ff}.bql-card[data-rarity="L"]{--r:#ffe27a}
.bql-card>*{position:relative}
.bql-card .frame{position:absolute;inset:0;z-index:0;background:center/100% 100% no-repeat}
.bql-card[data-rarity="N"] .frame{inset:3px;background:none;border:0 solid transparent;border-image:url('images/success/kit/foot.webp') 34 fill / 15px / 0 stretch;filter:brightness(.82) drop-shadow(0 3px 3px #0009)}
.bql-card:not([data-rarity="N"]) .frame{filter:drop-shadow(0 4px 4px #000a)}
.bql-card .art{z-index:1;display:block}
.bql-card :where(.art>i){position:absolute;pointer-events:none;background:center/contain no-repeat;opacity:0}
.bql-card .it{position:absolute;inset:0 0 9%;display:block;animation:bqlFloat 2.6s ease-in-out infinite alternate}
.bql-card .it :is(img,canvas,svg){display:block;width:100%!important;height:100%!important;object-fit:contain;filter:drop-shadow(0 5px 3px #000a)}
.bql-card .star{left:50%;top:44%;width:150%;aspect-ratio:1;transform:translate(-50%,-50%)}
.bql-card .halo{left:8%;right:8%;bottom:0;height:20%;background-size:100% 100%}
.bql-card[data-rarity="N"] .halo{opacity:1;background:radial-gradient(50% 50%,#000b 0,#0006 55%,#0000);bottom:4%;height:14%}
.bql-card[data-rarity="U"] .halo{opacity:.8;background-image:url('images/ui/beat-quest-loot/ring-U.webp')}
.bql-card[data-rarity="R"] .halo{opacity:1;background-image:url('images/ui/beat-quest-loot/ring-R.webp')}
.bql-card[data-rarity="L"] .halo{opacity:1;background-image:url('images/ui/beat-quest-loot/ring-L.webp')}
.bql-card[data-rarity="U"] .star{opacity:.5;width:80%;background:radial-gradient(50% 50%,#8fd0ff 0,#4aa0ff66 45%,#4aa0ff00)}
.bql-card[data-rarity="R"] .star{opacity:.62;width:118%;background-image:url('images/ui/beat-quest-loot/star-R.webp')}
.bql-card[data-rarity="L"] .star{opacity:.95;width:150%;background-image:url('images/ui/beat-quest-loot/star-L.webp')}
.bql-card[data-rarity="L"] .spark{opacity:1;inset:-10% -6% 0;background-image:url('images/ui/beat-quest-loot/spark-L.webp');z-index:2}
.bql-card .tx{z-index:2;display:flex;flex-direction:column;min-width:0;text-shadow:0 1px 2px #000,0 0 3px #000}
.bql-card .rar{font:900 11px/1.2 sans-serif;color:var(--r)}
.bql-card .hd{display:flex;flex-direction:column;min-width:0}
.bql-card>.rec{position:absolute;z-index:4;top:-7px;left:50%;width:92px;height:21px;transform:translateX(-50%);display:grid;place-items:center;font:900 11px/1 sans-serif;color:#eaffd9;text-shadow:0 1px 2px #03240c,0 0 2px #03240c;background:url('images/ui/battle-cards/plate-green.webp') center/100% 100% no-repeat}
.bql-card .nm{font:900 15px/1.2 var(--bq-serif);color:var(--n)}
.bql-card .note{padding-inline:5px;font-size:11px;font-weight:700;line-height:1.3;color:#ffeec8}
.bql-card .rows{display:flex;flex-direction:column;gap:1px;font-size:12px;font-weight:700;line-height:1.25}
.bql-card .rows>span{display:flex;align-items:baseline;gap:3px;white-space:nowrap}
.bql-card .rows strong{font-size:13px;font-weight:900;color:#fff}
.bql em{font-style:normal;font-weight:900;font-size:12px;white-space:nowrap}.bql em.up{color:#7dfa8f}.bql em.dn{color:#ff9c8f}
.bql .face{position:relative;display:inline-block;flex:none;width:26px;height:26px;border-radius:50%;background:#f4e6c4;box-shadow:0 0 0 1px #6d4d27}
.bql .face img{display:block;width:100%;height:100%;object-fit:contain;border-radius:50%}
.bql .face.up::after,.bql .face.down::after{position:absolute;right:-5px;bottom:-4px;content:'▲';font:900 12px/1 sans-serif;color:#4be468;-webkit-text-stroke:3px #10331a;paint-order:stroke fill}
.bql .face.down::after{content:'▼';color:#ff8b7c;-webkit-text-stroke-color:#4a130c}
.bql-card .fits{z-index:2;display:flex;align-items:center;justify-content:center;gap:7px}.bql-card .fits small{font-size:10px;line-height:1.2;color:#ffd9b8}
.bql-cards:has([aria-pressed="true"]) .bql-card[aria-pressed="false"]{filter:brightness(.78);transform:scale(.96)}
.bql-card[aria-pressed="true"]{z-index:3;transform:scale(1.045)}
.bql-card[aria-pressed="true"]::before{position:absolute;inset:-12px;z-index:0;content:'';background:radial-gradient(closest-side,#ffe89ae0 40%,#ffe89a00);pointer-events:none}
.bql-card[aria-pressed="true"] .frame{filter:drop-shadow(0 0 2px #fff6cf) drop-shadow(0 0 7px #ffe27a)}
.bqv-camp .bqv-panel.bql>.bql-take{flex:none;align-self:center;width:min(100%,300px);min-height:50px;margin-top:8px;font-size:17px}
@keyframes bqlFloat{from{transform:translateY(3px)}to{transform:translateY(-4px)}}
/* 案A 縦の札を3枚 */
.bql[data-look="a"] .bql-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;height:262px}
.bql[data-look="a"] .bql-card{display:flex;flex-direction:column;padding:15px 11px 16px}
.bql[data-look="a"] .art{flex:1 1 0;min-height:0}
.bql[data-look="a"] .tx{align-items:center;gap:2px}
.bql[data-look="a"] .nm{font-size:14px}.bqp-wide .bql[data-look="a"] .nm{font-size:16px}
.bql[data-look="a"] .rows{align-items:center}
.bql[data-look="a"] .fits{margin-top:5px}
.bql[data-look="a"] .bql-card[data-rarity="U"] .frame{background-image:url('images/ui/beat-quest-loot/frame-U-tall.webp')}
.bql[data-look="a"] .bql-card[data-rarity="R"] .frame{background-image:url('images/ui/beat-quest-loot/frame-R-tall.webp')}
.bql[data-look="a"] .bql-card[data-rarity="L"] .frame{inset:-5px -3px;background-image:url('images/ui/beat-quest-loot/frame-L-tall.webp')}
.bql-cmp{flex:none;min-height:126px;margin-top:10px;padding:8px 12px;border:0 solid transparent;border-image:url('images/ui/beat-quest-battle/battle-foe-note.png') 24 fill / 12px / 0 stretch;color:#38271d}
.bql-cmp:empty{visibility:hidden}
.bql-cmp p{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 8px;margin:0 0 4px}.bql-cmp p b{font:900 15px/1.3 var(--bq-serif)}.bql-cmp p small{font-size:11px;font-weight:700;color:#8a3a20}
.bql-cmp ul{display:grid;gap:5px;margin:0;padding:0;list-style:none}
.bql-cmp li{display:grid;grid-template-columns:28px minmax(0,1fr) auto;align-items:center;gap:8px;font-size:12px;font-weight:800;line-height:1.2}
.bql-cmp .was small{margin-right:4px;font-size:10px;color:#6d553c}.bql-cmp .ds{display:flex;gap:8px;white-space:nowrap}
.bql-cmp em.up{color:#167a2c}.bql-cmp em.dn{color:#b3301d}
/* 案B 横長の札を3段 */
.bql[data-look="b"] .bql-cards{display:grid;grid-template-rows:repeat(3,minmax(0,1fr));gap:4px;height:324px}
.bql[data-look="b"] .bql-card{display:grid;grid-template-columns:27% minmax(0,1fr) auto;align-items:center;gap:0 8px;padding:9px 20px 9px 17px;text-align:left}
.bql[data-look="b"] .art{align-self:stretch}
.bql[data-look="b"] .fits{flex-direction:column;gap:3px}
.bql[data-look="b"] .note{padding:0}
.bql[data-look="b"] .it{inset:-5% -6% 3%}
.bql[data-look="b"] .rows{flex-flow:row wrap;gap:1px 10px}
.bql[data-look="b"] .hd{flex-flow:row wrap;align-items:baseline;gap:0 7px}
.bql[data-look="b"] .bql-card .nm{font-size:17px}
.bql[data-look="b"] .bql-card>.rec{left:15%;top:-6px}
.bql[data-look="b"] .bql-card[data-rarity="U"] .frame{background-image:url('images/ui/beat-quest-loot/frame-U-wide.webp')}
.bql[data-look="b"] .bql-card[data-rarity="R"] .frame{background-image:url('images/ui/beat-quest-loot/frame-R-wide.webp')}
.bql[data-look="b"] .bql-card[data-rarity="L"] .frame{inset:-3px 0;background-image:linear-gradient(90deg,#3d1a0000 24%,#3d1a00d0 42%,#3d1a00d0 88%,#3d1a0000 96%),url('images/ui/beat-quest-loot/frame-L-wide.webp');background-size:100% 62%,100% 100%}
.bql[data-look="b"] .star{width:auto;height:150%}.bql[data-look="b"] .bql-card[data-rarity="U"] .star{height:110%;width:auto}
/* 横向き */
.bqv-camp [data-bql].bqp-wide .bqv-panel.bql[data-look="a"]{grid-area:1/1/-1/-1;z-index:4;display:grid;grid-template-columns:minmax(0,1.72fr) minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr) auto;gap:0 16px;border-left:0;padding:8px max(16px,var(--mh-sa-right,0px)) max(10px,var(--mh-sa-bottom,0px)) max(16px,var(--mh-sa-left,0px));background:radial-gradient(46% 62% at 32% 54%,#a8702ccc,#a8702c00),linear-gradient(#1c1009d8,#1c1009e0)}
.bqp-wide .bql[data-look="a"] .bql-h{grid-area:1/2;font-size:20px}
.bqp-wide .bql[data-look="a"] .bql-sub{grid-area:2/2;margin:0}
.bqp-wide .bql[data-look="a"] .bql-cards{grid-area:1/1/5/2;height:auto;gap:12px;padding:4px 4px 2px}
.bqp-wide .bql[data-look="a"] .bql-card{padding:20px 16px 22px}
.bqp-wide .bql[data-look="a"] .bql-cmp{grid-area:3/2;align-self:center;margin-top:6px}
.bqv-camp .bqp-wide .bqv-panel.bql[data-look="a"]>.bql-take{grid-area:4/2;width:100%}
.bqv-camp [data-bql].bqp-wide{grid-template-columns:minmax(0,1fr) 52%}
.bqp-wide .bql[data-look="b"] .bql-h{padding-bottom:0;background:none;font-size:18px;text-align:left}
.bqp-wide .bql[data-look="b"] .bql-sub{position:absolute;right:14px;top:12px}
.bqp-wide .bql[data-look="b"] .bql-cards{flex:1 1 0;height:auto;margin-top:5px}
.bqp-wide .bql[data-look="b"] .bql-card{grid-template-columns:23% minmax(0,1fr) auto;padding-block:5px}
.bqp-wide .bql[data-look="b"] .fits{flex-direction:row}
.bqv-camp .bqp-wide .bqv-panel.bql[data-look="b"]{padding-block:7px 7px}.bqv-camp .bqp-wide .bqv-panel.bql[data-look="b"]>.bql-take{min-height:44px;margin-top:5px}
/* 選んだ札の光が、画面の端で切れない大きさに */
.bqp-wide .bql .bql-card[aria-pressed="true"],.bql[data-look="b"] .bql-card[aria-pressed="true"]{transform:none}
.bqp-wide .bql .bql-card[aria-pressed="true"]::before{inset:-7px}
.bqp-wide .bql[data-look="a"] .bql-cards{padding:9px 6px 5px}
.bqp-wide .bql[data-look="b"] .bql-cards{padding-inline:6px}
.bqp-wide .bql[data-look="b"] .bql-card .nm{font-size:15px;line-height:1.15}.bqp-wide .bql[data-look="b"] .bql-card :is(.note,.rows){line-height:1.15}
/*bql-end*/
`;
