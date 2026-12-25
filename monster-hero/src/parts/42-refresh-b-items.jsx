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
