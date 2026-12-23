// 撮影用の保存データ(まっさらなブラウザの中だけ。本物の保存・ランキングには触れない)
const heroes = ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mia', 'Pandora', 'Monol', 'Oboro', 'Plant', 'Zan', 'Eiki', 'KenshiMocchi', 'Mitarashi', 'Ark', 'Floriel', 'Iblis', 'Snegurochka', 'Undine', 'Yaobikuni', 'Yggdrasil', 'MelWhip', 'Melody', 'Kuromy', 'Ghost', 'Spooky', 'Illumine', 'Dreamy', 'Kyubi', 'Orihime'];
const at = 1767225600000;
const masu = (id, baseId, name, x = {}) => ({ id: `promo-${id}`, baseId, name, bondXp: 9e5, colors: [], createdAt: at, ...x });
const top = { bondXp: 1e13, rebirthCount: 35, levelCap: 700, transcended: true, transcendPoints: 400, soulPointMaxReachedLevel: 1000 };
const mons = [
  masu('mocchi', 'Mocchi', 'モッチー', { ...top, soulRankStage: 2 }), masu('tiger', 'Tiger', 'ライガー', { ...top, soulRankStage: 5, levelCap: 1000 }), masu('eiki', 'Eiki', 'エイキ', { ...top, soulRankStage: 4, levelCap: 900 }),
  masu('pandora', 'Pandora', 'パンドラ', { ...top, soulRankStage: 3 }), masu('floriel', 'Floriel', 'フロリエル', { ...top, soulRankStage: 5, levelCap: 1000 }), masu('undine', 'Undine', 'ウンディーネ', { ...top, soulRankStage: 1 }),
  masu('suezo', 'Suezo', 'スエゾー'), masu('golem', 'Golem', 'ゴーレム'), masu('pixie', 'Pixie', 'ピクシー'), masu('kyubi', 'Kyubi', 'キュービ'), masu('orihime', 'Orihime', 'オリヒメ'), masu('ark', 'Ark', 'アーク'),
];
const storage = (more = {}) => ({
  mh_monster_roster_sets_migrated_v1: true, mh_monster_roster_sets_v1: { version: 1, activeIndex: 0, names: ['セット1', 'セット2', 'セット3', 'セット4', 'セット5'], rosters: [['masu:promo-tiger', 'masu:promo-eiki', 'masu:promo-pandora', 'masu:promo-mocchi', 'masu:promo-floriel', 'masu:promo-undine'], [], [], [], []] },
  mh_breeder_icon: 'Mocchi', mh_login_bonus: { currentDay: 1, lastGrantedPeriod: '9999-12-31', totalLoginDays: 1 }, mh_breeder_xp: 260000, mh_gold: 99999999, mh_masu_mons: mons, mh_owned_items: { rainbow_psyche: 6000, hero_proof: 300, dye_mock: 20 }, mh_home_pasture_ids: ['promo-tiger', 'promo-mocchi', 'promo-floriel', 'promo-pandora'],
  mh_rhythm_monsters_v1: ['promo-mocchi', 'promo-tiger', 'promo-floriel', 'promo-pandora'], ...more });
module.exports = { heroes, mons, masu, storage };
