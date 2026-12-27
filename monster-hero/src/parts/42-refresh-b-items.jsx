// 全画面の一新 B組: 報酬と持ち物の絵の出し口(2026-12-22)。品物の絵そのものは、共通の表(41-item-marks.jsx の itemMarkOf)だけが持つ。ここでは出す大きさの写しにして出す。
// ・渡し方は報酬と同じ: <RfItemArt type="diamond"/> / <RfItemArt type="gameItem" itemId="skip_ticket_jo"/>。持ち物は itemId だけでもよい
// ・表にまだ無い物は、同じ意味の印(GameMark)、それも無ければ品物の表の絵文字を、同じ大きさの箱に出す。新しい品物が増えても空にならない
const RF_ITEM_ID = Object.freeze({ diamond: 'diamond_300', dyeMock: 'dye_mock', bondPointReset: 'bond_reset_scroll', uniqueSkillResetTicket: 'unique_skill_reset_ticket', rainbowPsyche: 'rainbow_psyche', rainbowTranscendFruit: 'transcend_fruit_rainbow',
  trainingTicket: 'training_ticket', trainingTicketLarge: 'training_ticket_l', skipTicketJo: 'skip_ticket_jo', skipTicketHa: 'skip_ticket_ha', skipTicketKyu: 'skip_ticket_kyu' });
const RF_ITEM_MARK = Object.freeze({ beatPoint: 'beat', breederPoint: 'star', breederXp: 'grow', cardPackTicket: 'card', soul_crystal: 'gem' });
const RfItemArt = ({ type = '', itemId = '', size = 48, className = '' }) => {
  const key = type && type !== 'gameItem' ? type : itemId || '', id = RF_ITEM_ID[key] || key, mark = RF_ITEM_MARK[key] || (String(key).startsWith('transcend_fruit_species_') ? 'shine' : '');
  const box = { width: size, height: size };
  if (itemMarkOf(id)) return <span className={`rfb-item ${className}`} style={box}><RfbArt src={itemMarkOf(id)} maxHeight={size * 1.18} className="art"/></span>;
  if (mark) return <span className={`rfb-item ${className}`} style={box}><RfbMark id={mark} size={Math.round(size * 0.72)}/></span>;
  const item = typeof giftItemRewardInfo === 'function' ? giftItemRewardInfo(itemId) : null;
  if (item && item.icon) return <img src={item.icon} alt="" draggable={false} className={className} style={{ ...box, objectFit: 'contain' }}/>;
  return <span aria-hidden="true" className={`rfb-item ${className}`} style={{ ...box, fontSize: Math.round(size * 0.72) }}>{(item && item.emoji) || <GameMark id="gift" size={Math.round(size * 0.8)}/>}</span>;
};
// 報酬1つの「名前」と「数」。名前に絵文字は付けない(絵があるため)
const rfRewardName = (r) => (r && r.type === 'gameItem' ? (giftItemRewardInfo(r.itemId) || {}).name : r && r.type === GIFT_FRAME_REWARD_TYPE ? (giftFrameRewardInfo(r.frameId) || {}).name : r && GIFT_REWARD_LABELS[r.type]) || giftRewardText(r);
// 台の下の名前は1行7字ほど。言葉の切れ目の道具では途中で折れる名前(「ほかほかおにぎ／り」「重トレーニン／グチケット」2026-12-26)だけ、折る所(|)を決めておく。
//   ほかの名前は jaWrap のまま。品物を足して折れたら ja-wrap-check.js が落ちるので、ここへ1つ足す
const RF_NAME_SPLIT = Object.freeze(Object.fromEntries(['ほかほか|おにぎり', 'くまの|ぬいぐるみ', 'レコード|プレーヤー', 'スキルポイント|リセット券', '重トレーニング|チケット']
  .map((n) => [n.replace('|', ''), n.split('|')])));
const rfRewardNameNodes = (name) => (RF_NAME_SPLIT[name] ? <>{RF_NAME_SPLIT[name][0]}<wbr/>{RF_NAME_SPLIT[name][1]}</> : jaWrap(name));
const RfRewardArt = ({ reward: r, size = 48 }) => {
  const frame = r && r.type === GIFT_FRAME_REWARD_TYPE ? giftFrameRewardInfo(r.frameId) : null;
  return frame ? <ProfileAvatar src={null} frameId={r.frameId} alt="" fit small className="rfb-frame" fallback={null}/> : <RfItemArt type={r && r.type} itemId={r && r.itemId} size={size}/>;
};
// もらえる物1つ: 円い石の台に絵、下に数。名前は小さく添える
const RfReward = ({ reward: r, size = 44, className = '', ...rest }) => (
  <span {...rest} className={`rfb-reward ${className}`}>
    <span className="rfb-disc"><RfRewardArt reward={r} size={size}/></span>
    {r.type !== GIFT_FRAME_REWARD_TYPE && <b className={`rfb-count${Number(r.amount) >= 1000000 ? ' long' : ''}`}>×{Number(r.amount || 0).toLocaleString()}</b>}
    <small className={`rfb-rname${RF_NAME_SPLIT[rfRewardName(r)] ? ' wide' : ''}`} style={JA_LABEL_STYLE}>{rfRewardNameNodes(rfRewardName(r))}</small>
  </span>
);
// 持ち物の画面の、小さい升(絵・数・名前)と押した時の窓(2026-12-27 社長「1個がでかくて全部探すのが大変」)。大きい札は 42-refresh-b.jsx の .rfb-good
//   絵は石の棚に立ち、数は棚の縁の値札、名前は押せる石の板。画面は 54-screen-item-inventory.jsx
const refreshItemBagCss = () => `
/* 2品までの棚は、2つを横に並べる(棚ごとの空きを減らす) */
.rfb-bag{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;column-gap:0}.rfb-bag>.rfb-shelf{grid-column:1/-1;margin-bottom:11px}.rfb-bag>.rfb-shelf.half{grid-column:auto}.rfb-bag>.rfb-shelf>h3{min-height:27px;margin-bottom:6px;padding-block:0;white-space:nowrap}.rfb-bag>.rfb-shelf.half>h3{padding-inline:7px;font-size:12px;letter-spacing:-.03em}
.rfb-shelf>.tiles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 0}.rfb-shelf.half>.tiles{grid-template-columns:repeat(2,minmax(0,1fr))}
.rfb-tile{position:relative;display:flex;min-width:0;flex-direction:column;align-items:center;padding:0 3px 3px;background:radial-gradient(60% 44px at 50% 34px,#ffe2a34d,#0000),linear-gradient(#060c0a 0,#14241e 58px,#0000 58px) no-repeat}
.rfb-tile::before{content:"";position:absolute;left:0;right:0;top:55px;height:19px;background:linear-gradient(#ffffff66,#fff0 3px,#0000 60%,#0007),var(--rf-st) 0 0/240px,#8a9a8f;box-shadow:0 4px 5px #000a}
.rfb-tile>.art{position:relative;z-index:1;display:flex;height:60px;align-items:flex-end;justify-content:center;filter:drop-shadow(0 3px 2px #000c);transition:transform 60ms ease-out}
.rfb-tile>.own,.rfb-bag-win .own,.rfb-tray .own{position:relative;z-index:2;padding:0 6px;border-radius:5px;background:#0b1512;box-shadow:0 0 0 1px #0a0d0c,0 0 0 2px #e0ad45;color:#ffd96a;font-size:13px;font-weight:900;line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap}
.rfb-tile>.own{margin-top:-3px}.rfb-tile>.own.long{padding:0 4px;font-size:11px;letter-spacing:-.02em}
.rfb-tile>b{display:flex;width:100%;min-height:34px;flex:1;flex-wrap:wrap;align-items:center;justify-content:center;margin-top:7px;padding:2px 0;border:1.5px solid transparent;border-radius:8px;background:${rfStone('#33564a', 60, 0, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 0 #14201b;color:#fff6dc;font-size:11px;font-weight:900;line-height:1.25;letter-spacing:-.03em;text-align:center;text-shadow:0 1px 1px #000c;transition:transform 60ms ease-out}
.rfb-tile:active>b{transform:translateY(3px);box-shadow:0 0 0 1px #0a0d0c}.rfb-tile:active>.art{transform:translateY(2px)}
.rfb-bag-win{display:flex;flex-direction:column;align-items:center;gap:10px}
.rfb-bag-win>.stand{position:relative;display:flex;width:100%;height:132px;flex-direction:column;align-items:center;background:radial-gradient(130px 96px at 50% 62px,#ffe2a357,#0000),linear-gradient(#060c0a 0,#14241e 112px,#0000 112px)}
.rfb-bag-win>.stand::before{content:"";position:absolute;left:0;right:0;top:106px;height:24px;background:linear-gradient(#ffffff66,#fff0 3px,#0000 60%,#0007),var(--rf-st) 0 0/240px,#8a9a8f;box-shadow:0 5px 6px #000b}
.rfb-bag-win .art{position:relative;z-index:1;display:flex;height:112px;align-items:flex-end;filter:drop-shadow(0 4px 2px #000c)}
.rfb-bag-win .own{padding:0 10px;margin-top:-4px;font-size:16px;line-height:21px}
${RF_H} [data-item-window] .mh-msheet-ft>.mhg-row{width:100%}
.rfb-bag-win>p{width:100%;color:#e6ead9;font-size:13px;font-weight:700;line-height:1.6}
.rfb-bag-win>p.where,.rfb-tray>.where{padding:7px 10px;border-radius:8px;background:#070d0b;box-shadow:inset 0 1px 3px #000,0 0 0 1px #47574f;color:#ffe9a0;font-size:13px;font-weight:900;line-height:1.35;text-align:center}.rfb-bag-win>p.where>small{margin-right:8px;color:#9fb0a6;font-size:11px}
${RF_H} [data-item-size-switch].mhg-seg.mhg-seg{margin-top:-2px}${RF_H} [data-item-size-switch].mhg-seg.mhg-seg>button{min-width:54px;padding:0 4px;font-size:12px}
/* 見本B: 絵と数だけの升 + 選んだ品の台 */
[data-item-size="b"] .rfb-shelf>.tiles{grid-template-columns:repeat(5,minmax(0,1fr));gap:6px 0}[data-item-size="b"] .rfb-shelf{margin-bottom:9px}[data-item-size="b"] .rfb-shelf>h3{min-height:24px;margin-bottom:4px;padding-block:0}
[data-item-size="b"] .rfb-shelf.half>.tiles{grid-template-columns:repeat(auto-fill,minmax(68px,1fr))}[data-item-size="b"] .rfb-tile{padding-bottom:0}[data-item-size="b"] .rfb-tile>.art{height:52px}[data-item-size="b"] .rfb-tile::before{top:47px}[data-item-size="b"] .rfb-tile{min-height:68px;background:radial-gradient(60% 40px at 50% 30px,#ffe2a34d,#0000),linear-gradient(#060c0a 0,#14241e 50px,#0000 50px) no-repeat}
[data-item-size="b"] .rfb-tile.on{border-radius:7px;box-shadow:inset 0 0 0 2px #fde047}
.rfb-tray{position:relative;display:grid;flex:none;grid-template-columns:86px minmax(0,1fr) 92px;grid-template-rows:auto 1fr;gap:3px 8px;height:142px;margin:2px 5px 10px;padding:8px;border-radius:9px;background:radial-gradient(70px 60px at 50px 50px,#ffe2a34d,#0000),#0e1f19;box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c}
.rfb-tray>.art{grid-row:1/3;align-self:center;justify-self:center;filter:drop-shadow(0 4px 2px #000c)}
.rfb-tray>div{grid-column:2/4;display:flex;min-width:0;align-items:center;gap:10px}.rfb-tray>div>b{flex:1;color:#fff6dc;font-size:14px;font-weight:900;line-height:1.25}
.rfb-tray>p{grid-column:2;overflow-y:auto;color:#cdd8cb;font-size:11px;font-weight:700;line-height:1.5}
${RF_H} .rfb-tray>:is(.where,.mhg-plate.mhg-plate){grid-column:3;align-self:center;width:100%;padding-inline:3px;font-size:12px}
@media(max-width:359px){.rfb-bag>.rfb-shelf.half{grid-column:1/-1}.rfb-shelf>.tiles,.rfb-shelf.half>.tiles{grid-template-columns:repeat(3,minmax(0,1fr))}[data-item-size="b"] .rfb-shelf>.tiles.tiles{grid-template-columns:repeat(4,minmax(0,1fr))}.rfb-tray{grid-template-columns:62px minmax(0,1fr) 76px;gap:3px 6px;height:112px;padding:6px}.rfb-tray>.art{transform:scale(.86)}${RF_H} [data-item-size-switch].mhg-seg.mhg-seg>button{min-width:44px;font-size:11px}}
${rfLand(`R .rfb-shelf:first-child{padding-top:9px}R .rfb-bag{column-gap:0}R .rfb-shelf>.tiles{grid-template-columns:repeat(6,minmax(0,1fr))}R .rfb-shelf.half>.tiles{grid-template-columns:repeat(3,minmax(0,1fr))}R .rfb-bag>.rfb-shelf.half:nth-child(2){padding-top:9px}R [data-item-size="b"] .rfb-shelf>.tiles.tiles{grid-template-columns:repeat(7,minmax(0,1fr))}R .rfb-bag-win{display:grid;grid-template-columns:150px minmax(0,1fr);gap:8px 14px}R .rfb-bag-win>.stand{grid-row:1/3}R [data-item-size="b"]::after{display:none}R [data-item-size="b"] .rfb-shelf.half>.tiles.tiles{grid-template-columns:repeat(3,minmax(0,1fr))}R .rfb-tray{height:auto;max-height:158px;grid-template-columns:66px minmax(0,1fr) 72px;padding:6px}R .rfb-tile>b{letter-spacing:-.06em}R [data-rfb="items"] .rfb-bag-tabs{gap:5px}R [data-rfb="items"] .rfb-bag-tabs .mh-tab.mh-tab{padding-inline:0;font-size:12px;letter-spacing:-.04em}R [data-item-size-switch].mhg-seg.mhg-seg>button{min-width:44px;padding:0 1px;font-size:11px}`)}
`;
