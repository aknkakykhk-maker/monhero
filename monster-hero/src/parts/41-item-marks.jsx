// 品物の絵(2026-12-22 社長「石造りをやめて物ごとにちゃんと作りこんで」)。絵の無い品物は、絵文字の代わりに、立体で作り込んだ道具の絵で出す。
// ・絵の作り方は tools/ui/item-models/(Blender の部品で組み、216px の webp に縮める)。光の向き・見る角度・棚に立つ高さは全部そろえてある
// ・新しい品物を足したら、そこで1つ作って ITEM_ART にも1行足す(無い品物は、今までどおり絵文字で出る)
// ・値段の横などの小さい印は、つぶれるので平らな印のまま(GameMark・MarketCoin)
const ITEM_ART = Object.freeze({
  transcend_reset_scroll: 'images/home-refresh/items/star_reset_scroll.webp', unique_skill_reset_ticket: 'images/home-refresh/items/unique_skill_reset_ticket.webp',
  training_ticket_l: 'images/home-refresh/items/training_ticket_l.webp', dye_mock: 'images/home-refresh/items/dye_mock.webp',
  skip_ticket_jo: 'images/home-refresh/items/skip_ticket_jo.webp', skip_ticket_ha: 'images/home-refresh/items/skip_ticket_ha.webp',
  skip_ticket_kyu: 'images/home-refresh/items/skip_ticket_kyu.webp', skip_ticket_kiwami: 'images/home-refresh/items/skip_ticket_kiwami.webp',
  bond_reset_scroll: 'images/home-refresh/items/bond_reset_scroll.webp', soul_rank_respec_scroll: 'images/home-refresh/items/soul_rank_respec_scroll.webp',
  training_ticket: 'images/home-refresh/items/training_ticket.webp', skip_ticket_haou: 'images/home-refresh/items/skip_ticket_haou.webp',
  transcend_fruit_rainbow: 'images/home-refresh/items/fruit_rainbow.webp', rainbow_psyche: 'images/home-refresh/items/rainbow_psyche.webp',
  furn_bear: 'images/home-refresh/items/furn_bear.webp', furn_sofa: 'images/home-refresh/items/furn_sofa.webp',
  buddy_trait_seed: 'images/home-refresh/items/buddy_trait_seed.webp', hero_proof: 'images/home-refresh/items/hero_proof.webp',
  hero_proof_shard: 'images/home-refresh/items/hero_proof_shard.webp', session_ticket: 'images/home-refresh/items/session_ticket.webp',
  life_cure: 'images/home-refresh/items/life_cure.webp', diamond_300: 'images/home-refresh/items/diamond_300.webp',
  peer_gift: 'images/home-refresh/items/peer_gift.webp', peer_token: 'images/home-refresh/items/peer_token.webp',
  peer_cake: 'images/home-refresh/items/peer_cake.webp', peer_onigiri: 'images/home-refresh/items/peer_onigiri.webp',
  peer_tea: 'images/home-refresh/items/peer_tea.webp', peer_earphone: 'images/home-refresh/items/peer_earphone.webp',
  peer_puzzle: 'images/home-refresh/items/peer_puzzle.webp', peer_sleeve: 'images/home-refresh/items/peer_sleeve.webp',
  peer_cheki: 'images/home-refresh/items/peer_cheki.webp', peer_flower: 'images/home-refresh/items/peer_flower.webp',
  solo_letter: 'images/home-refresh/items/solo_letter.webp', solo_candy: 'images/home-refresh/items/solo_candy.webp',
  solo_keyholder: 'images/home-refresh/items/solo_keyholder.webp', solo_omamori: 'images/home-refresh/items/solo_omamori.webp',
  solo_monplush: 'images/home-refresh/items/solo_monplush.webp', furn_plant: 'images/home-refresh/items/furn_plant.webp',
  furn_record: 'images/home-refresh/items/furn_record.webp', furn_nyacushion: 'images/home-refresh/items/furn_nyacushion.webp',
  furn_starpic: 'images/home-refresh/items/furn_starpic.webp', furn_trophy: 'images/home-refresh/items/furn_trophy.webp',
  furn_bookshelf: 'images/home-refresh/items/furn_bookshelf.webp', furn_heartmirror: 'images/home-refresh/items/furn_heartmirror.webp',
  furn_lantern: 'images/home-refresh/items/furn_lantern.webp', furn_mirrorball: 'images/home-refresh/items/furn_mirrorball.webp',
  furn_windbell: 'images/home-refresh/items/furn_windbell.webp', furn_clock: 'images/home-refresh/items/furn_clock.webp',
  furn_map: 'images/home-refresh/items/furn_map.webp', furn_guitar: 'images/home-refresh/items/furn_guitar.webp',
  furn_tv: 'images/home-refresh/items/furn_tv.webp', furn_windowflower: 'images/home-refresh/items/furn_windowflower.webp',
  furn_fishbowl: 'images/home-refresh/items/furn_fishbowl.webp', furn_pendant: 'images/home-refresh/items/furn_pendant.webp',
  furn_garland: 'images/home-refresh/items/furn_garland.webp', beatPoint: 'images/home-refresh/items/beatPoint.webp',
  breederPoint: 'images/home-refresh/items/breederPoint.webp', breederXp: 'images/home-refresh/items/breederXp.webp',
  cardPackTicket: 'images/home-refresh/items/cardPackTicket.webp', soul_crystal: 'images/home-refresh/items/soul_crystal.webp',
  transcend_fruit_species: 'images/home-refresh/items/fruit_species.webp',
  mb_pasture: 'images/home-refresh/items/mb_pasture.webp', mb_auto: 'images/home-refresh/items/mb_auto.webp', // 品物ではなく、M/B管理の「放牧設定」「AUTO設定」の絵
});
const itemMarkOf = (id) => {
  const key = id === 'training_ticket_x3' ? 'training_ticket' : String(id || '').startsWith('transcend_fruit_species_') ? 'transcend_fruit_species' : id;
  return Object.prototype.hasOwnProperty.call(ITEM_ART, key) ? ITEM_ART[key] : null;
};
// 品物の絵を出す。className で大きさを決める(絵と同じ所へ入れる)。label は読み上げ用
const ItemSeal = ({ id, label = '', className = '' }) => {
  const src = itemMarkOf(id);
  return src ? <span className={`mhr-item ${className}`}><img src={src} alt={label} draggable={false} decoding="async"/></span> : null;
};
// お金の印。印が入の時だけ絵文字を GameMark に替える(切の時は今までの1文字のまま)。c = MARKET_CURRENCY_META の鍵
const MarketCoin = ({ c, emoji, size = 15 }) => {
  const mark = homeRefreshOn() && MARKET_CURRENCY_META[c] && MARKET_CURRENCY_META[c].mark;
  return mark ? <GameMark id={mark} size={size} className="shrink-0"/> : <span aria-hidden="true">{emoji}</span>;
};
// 値札の中身(新しい見た目)。ダイヤ・ブリーダーPは、今までどおりの絵を使うので対象にしない
const marketPriceHasMark = (item) => ['cardPoint', 'beatPoint', 'heroProofShard', 'heroProof', 'psyche'].includes(marketCurrencyOf(item));
const MarketPrice = ({ item }) => {
  const c = marketCurrencyOf(item), n = item.cost.toLocaleString(), name = { heroProofShard: '証片 ×', heroProof: '勇者の証 ×' }[c];
  return <><MarketCoin c={c} emoji={MARKET_CURRENCY_META[c].emoji}/><span className={name ? 'text-[10px]' : undefined}>{name}{n}</span></>;
};
