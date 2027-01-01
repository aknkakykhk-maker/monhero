// 武器の熟練の見本(画面②: 1種類を開いた画面)。本体の部品・絵・CSS をそのまま使い、本体の画面の上に重ねる。本体には入れていない
const JK_ICON = { toku: '特性', nou: '能力', waza: '技', sodachi: '育ち' };
const JK_CSS = `
.jk{z-index:5}.jk i,.jk em,.jk u{font-style:normal;text-decoration:none}.jk p{margin:0}
.jk .hero{position:relative;flex:none;height:var(--jkh,272px);overflow:hidden;border-bottom:2px solid #826441;background:#1a120c}
.jk .hero>.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 62%}
.jk .hero::after{content:"";position:absolute;inset:auto 0 0;height:96px;background:linear-gradient(#1a120c00,#1a120cd9);pointer-events:none}
.jk .hero .mon{position:absolute;right:2px;top:4px;bottom:30px;width:62%;display:flex;align-items:flex-end;justify-content:center}.jk .hero .mon img{max-width:100%;max-height:100%;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 6px 4px #1a0d0699)}
.jk .lvp{position:absolute;left:0;top:10px;z-index:2;min-width:128px;padding:5px 20px 8px 12px;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}
.jk .lvp span{display:flex;align-items:center;gap:5px;font-size:13px;line-height:18px;font-weight:900}.jk .lvp .lv{font-size:16px;font-weight:900}.jk .lvp b{font:900 44px/46px var(--bq-serif,serif);font-variant-numeric:tabular-nums;letter-spacing:-.02em}
.jk .sum{position:absolute;left:12px;top:112px;z-index:2;display:grid;gap:5px;justify-items:start}.jk .sum p{display:flex;align-items:center;gap:7px;padding:3px 10px 3px 4px;color:#fff4de;background:#1d1610e6;border:1px solid #826441;font-size:13px;line-height:18px;font-weight:900}
.jk .exp{position:absolute;left:12px;right:12px;bottom:9px;z-index:3;color:#fff4de}.jk .exp p{display:flex;justify-content:space-between;align-items:baseline;font-size:12px;line-height:18px;font-weight:700}.jk .exp p b{font-size:16px;font-variant-numeric:tabular-nums}
.jk .exp>i{display:block;height:12px;margin-top:2px;padding:1px;background:#0b0705;border:1px solid #b98a45}.jk .exp>i u{display:block;height:100%;background:linear-gradient(#ffe08a 0 45%,#d9972c 45%)}
.jk .mk{flex:none;display:inline-grid;place-items:center;box-sizing:border-box;min-width:34px;height:20px;padding:0 6px;font-size:11px;line-height:18px;font-weight:900;white-space:nowrap;border-radius:3px}
.jk .mk.on{color:#eafff0;background:#1d5a31;border:1px solid #6fc48a}.jk .mk.hold{color:#fff3d6;background:#6b2018;border:1px solid #d98b6c}
.jk .road{position:relative;flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:8px 10px calc(14px + var(--mh-sa-bottom,0px)) 46px;display:grid;align-content:start;gap:5px}
.jk .row{position:relative;box-sizing:border-box;min-width:0}
.jk .row>.at{position:absolute;left:-40px;top:0;bottom:0;width:32px;display:grid;place-items:center;font:900 13px/1 sans-serif;font-variant-numeric:tabular-nums;color:#a8977a}
.jk .row>.at::before{content:"";position:absolute;left:14px;top:-5px;bottom:0;width:4px;background:#4b3a28;z-index:0}.jk .row.got>.at::before{background:#d9a441}.jk .row:first-child>.at::before{top:50%}
.jk .row>.at b{position:relative;z-index:1;min-width:28px;height:24px;display:grid;place-items:center;box-sizing:border-box;border-radius:12px;background:#2a2019;border:2px solid #4b3a28}.jk .row.got>.at b{color:#2c1a0c;background:#f0c765;border-color:#8a5a1c}.jk .row.next>.at b{color:#fff;background:#b3261e;border-color:#ffd9a0}
.jk .row.got>.at{color:#2c1a0c}
.jk .pap{display:grid;grid-template-columns:40px minmax(0,1fr) auto;gap:0 9px;align-items:center;min-height:50px;padding:3px 9px 4px 6px;box-sizing:border-box;color:#2c1a0c;border:1px solid transparent;border-image:var(--gw-paper) 24 fill / 11px stretch}
.jk .pap .ic{width:40px;height:40px;position:relative;background:#2a2019;border-bottom:2px solid #c98f35;box-sizing:border-box}.jk .pap .ic img{position:absolute;left:5%;top:4%;width:90%;height:90%;object-fit:contain}
.jk .pap .nm{font-size:15px;line-height:20px;font-weight:900}.jk .pap .say{font-size:12px;line-height:16px;font-weight:700}
.jk .bar{display:grid;grid-template-columns:28px minmax(0,1fr) auto;gap:0 8px;align-items:center;min-height:36px;padding:2px 9px 2px 6px;color:#fff1cd;background:url("images/ui/beat-quest-battle/battle-header.png") center/cover;border:1px solid #b98a45;box-shadow:0 2px 0 #0d0906,inset 0 0 0 1px #0d2318}
.jk .bar img{width:26px;height:26px;object-fit:contain}.jk .bar .nm{font-size:17px;line-height:22px;font-weight:900;font-variant-numeric:tabular-nums}
.jk .sword{display:grid;grid-template-columns:58px minmax(0,1fr);gap:0 10px;align-items:center;min-height:74px;padding:6px 10px 7px 7px;box-sizing:border-box;color:#2c1a0c;border:2px solid transparent;border-image:var(--gw-paper) 24 fill / 13px stretch;position:relative}
.jk .sword .rk{width:58px;height:58px;display:grid;place-content:center;justify-items:center;color:#fff0d0;background:#8e2417;box-shadow:inset 0 0 0 2px #e8b962,inset 0 0 0 4px #5f140c;font-weight:900}.jk .sword .rk small{font-size:11px;line-height:13px}.jk .sword .rk b{font:900 30px/30px var(--bq-serif,serif)}
.jk .sword .nm{font:900 19px/24px var(--bq-serif,serif)}.jk .sword .say{font-size:12px;line-height:17px;font-weight:700}.jk .sword .st{display:flex;flex-wrap:wrap;gap:0 12px;font-size:12px;line-height:17px;font-weight:700}.jk .sword .st b{font-size:14px;font-weight:900}
.jk .seal{position:absolute;right:8px;top:7px;padding:1px 8px;font-size:12px;line-height:18px;font-weight:900;color:#b3261e;border:2px solid #b3261e;border-radius:3px;transform:rotate(-4deg)}
.jk .tk{position:absolute;right:9px;top:8px}.jk .seal.in{position:static}
.jk .row.wait :is(.pap,.sword){filter:brightness(.76) saturate(.45)}.jk .row.wait .bar{filter:brightness(.72) saturate(.5)}
.jk .row.next :is(.bar,.pap){outline:2px solid #ffb25c;outline-offset:1px}.jk .left{font-size:12px;line-height:16px;font-weight:900;white-space:nowrap;color:#ffe08a}.jk .pap .left{color:#b3261e}
@media(max-width:345px){.jk{--jkh:206px}.jk .lvp{min-width:104px;padding:3px 16px 5px 9px}.jk .lvp b{font-size:32px;line-height:34px}.jk .sum{top:84px;gap:3px;left:8px}.jk .sum p{font-size:12px;padding:1px 7px 1px 3px}.jk .road{padding-left:42px;padding-right:6px}.jk .pap{gap:0 6px;padding-right:6px}}`;
const JkMark = ({ on, all }) => <em className={`mk ${on || all ? 'on' : 'hold'}`}>{on ? 'いつも' : all ? 'どの武器でも' : '刀'}</em>;
const jkSay = (t) => t.split(/([+−]?\d+%?)/).map((x, i) => (i % 2 ? <span key={i} style={{ whiteSpace: 'nowrap' }}>{x}</span> : jaWrap(x)));
const JkRow = ({ x, sp, lv, got, next, need, art }) => {
  const cls = `row ${got ? 'got' : next ? 'next' : 'wait'}`, at = <span className="at"><b>{x.lv}</b></span>, left = next ? <span className="left">あと {need.toLocaleString()}</span> : null;
  if (x.rank) { const T = JUKUREN_KATANA.tech(sp, x.rank); return <div className={cls} data-jk={x.lv}>{at}<div className="sword"><span className="rk"><small>ランク</small><b>{T.rank}</b></span><div><p className="nm">{T.name}</p><p className="say" style={JA_WRAP_STYLE}>{jkSay(T.say)}</p><p className="st"><span>威力 <b>{T.power}</b></span><span>ガッツ <b>{T.guts}</b></span></p></div>{x.trial && !got ? <span className="seal">試練</span> : <span className="tk"><JkMark all={lv >= 30} /></span>}</div></div>; }
  if (x.always) return <div className={cls} data-jk={x.lv}>{at}<div className="bar"><img src={/素早さ/.test(x.name) ? 'images/beat-quest-armor/charm-feathercharm-R.webp' : BQK_ROLES.atk.art} alt="" draggable={false} /><span className="nm">{x.name}</span>{left || <JkMark on />}</div></div>;
  return <div className={cls} data-jk={x.lv}>{at}<div className="pap"><span className="ic"><img src={art} alt="" draggable={false} /></span><div><p className="nm">{x.name}</p><p className="say" style={JA_WRAP_STYLE}>{jkSay(x.say)}</p></div>{left || (x.trial && !got ? <span className="seal in">試練</span> : <JkMark all={x.name === '免許'} />)}</div></div>;
};
const JukurenOne = ({ m, equip, lv = 34, into = 3180, need = 4420 }) => {
  const K = JUKUREN_KATANA, L = K.LIST, nextAt = L.findIndex((x) => x.lv > lv), road = React.useRef(null);
  const sum = L.filter((x, i) => i < nextAt && x.always).reduce((n, x) => n + Number(x.name.match(/\d+/)[0]), 0), hold = L.filter((x, i) => i < nextAt && !x.always && !x.rank).length;
  let tier = 0; const arts = L.map((x) => (x.always || x.rank ? '' : bqgWeaponArt({ form: 'katana', rarity: 'R', tier: Math.min(16, 1 + tier++) })));
  React.useLayoutEffect(() => { const r = road.current, el = r && r.querySelector('.row.next'); if (el && !window.__jkTop) r.scrollTop += el.getBoundingClientRect().top - r.getBoundingClientRect().top - r.clientHeight * 0.5; }, []);
  return (<div data-mh-screen data-beat-quest-gear="jukuren" className="mhqg jk" style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', background: '#241c16 url("images/ui/beat-quest-battle/battle-command-desk.png") center/cover' }}><BeatQuestGearStyle /><BeatQuestKitStyle /><ViewCss>{JK_CSS}</ViewCss>
    <div className="mhqg-hd"><ScreenHead title="刀の熟練" onBack={() => {}} backLabel="熟練へ" compact right={beatQuestGearHeadRight(null)} /></div>
    <div className="hero"><img className="bg" src="images/story-bg/bq_village_festival.webp" alt="" draggable={false} />
      <div className="mon"><BeatQuestBody m={BEAT_QUEST_WIELD.dress(m, equip)} size={300} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} /></div>
      <div className="lvp"><span>{m.name || beatQuestMonName(m.sp)}の刀</span><span className="lv">Lv.<b>{lv}</b></span></div>
      <div className="sum"><p><JkMark on />攻撃 +{sum}</p><p><JkMark />特性など {hold}</p></div>
      <div className="exp"><p><span>熟練値</span><b>{into.toLocaleString()} / {need.toLocaleString()}</b></p><i><u style={{ width: `${Math.round(into / need * 100)}%` }} /></i></div>
    </div>
    <div className="road" ref={road}>{L.map((x, i) => <JkRow key={i} x={x} sp={m.sp} lv={lv} got={i < nextAt} next={i === nextAt} need={(need - into) + (x.lv - lv - 1) * need} art={arts[i]} />)}</div>
  </div>);
};
window.__jkMount = (sp) => {
  const host = document.createElement('div'); host.id = 'jk-host'; host.style.cssText = 'position:fixed;inset:0;z-index:2147483000'; document.body.appendChild(host);
  const st = BEAT_QUEST_STORE.get(), m = st.party.members.find((x) => x.sp === sp) || { sp, exp: 0 }, equip = beatQuestEquipOf(st, true);
  const el = <JukurenOne m={m} equip={equip} />; if (ReactDOM.createRoot) ReactDOM.createRoot(host).render(el); else ReactDOM.render(el, host);
};
