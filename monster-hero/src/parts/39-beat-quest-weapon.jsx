// ==================== ビートクエストの血統の専用武器(段1: データと計算だけ・2026-12-14) ====================
// 台帳 r1213-001 追記1〜4(技は「その子自身の技」と「武器の技」の両方から選ぶ・血統ごとの専用武器・1本に技4つ・
//   持ち替えで技が変わる・上手に叩いて熟練がたまるとその武器の上で技が次の段へ進化・同じ武器がどのレア度でも落ちる)。
// 案: docs/progress/beat-quest-design-2026-12-11/LEVEL-AND-TECH-PLAN.md(§1〜3・§5・§6・§10)。決めてほしい事 Q1〜Q7 は先頭(推奨)で作る。
// ここは計算と形だけ(画面・保存の読み書きを持たない)。戦いで使うのは段2・熟練を書くのは段3・落とすのは段4。
// 新しいキー(読み書きは段3から): mh_beat_quest_open_weapons_v2(専用武器の持ち物と熟練)・mh_beat_quest_open_wield_v2(隊員ごとの持っている武器)。
//   今の装備のキー(mh_beat_quest_gear_v1・mh_gear_common_*_v1)は消さない・書き換えない。今の武器の枠の3品は「ふつうの武器」として読む(§6)。

const BEAT_QUEST_WEAPONS_KEY = 'mh_beat_quest_open_weapons_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_WIELD_KEY = 'mh_beat_quest_open_wield_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const BEAT_QUEST_WEAPON_BAG_MAX = 120;
const BEAT_QUEST_WEAPON_READ_MAX = 1000; // 読んでよい数。上は「受け取ってよい数」なので、超えて入っている記録も捨てずに全部見せる
const BEAT_QUEST_WEAPON_STAGE_MAX = 9;   // 流れの段(モンヒロバトルの9段)
const BEAT_QUEST_WEAPON_ROLE_LV_MAX = 5; // 形の技・添えの技の熟練の段(1段 +5%・5段まで)

// 新しい4種は切の間、種類の表・使い手・抽選・製作から外す。v3の保存では読めない武器としてそのまま残る。
const BEAT_QUEST_NEW4_ON = true;
// ── 20の形と追加の4種(§1-2)。n … 通常の流れの始まりの段 / u … 固有の流れの始まりの段 / freq … 出やすさ ──
//   type … 役割の型(台帳 r1216-001・PLAN.md §14)/ lean … メインに持つと能力が傾く割合(攻撃は ±3% まで・防御・体力・素早さは ±10% まで。Q14-6 案A・合計 0 はやめた)
//   f … 形の技(その形だけの技・レア以上)。habit は技の型(sure 精密・eco 省エネ・heavy 重撃・crit 会心・drain 弱体)。
//   role は形の技の役目(支える役目 heal・mend・guard・cheer・wind は当てずに効き目だけ)。fx … 追加の効果の1つ目・2つ目(3つ目は子の個性)
//   tank … その段だけ形の技がタンクの技になる(剣の騎士らしい段・§14-5)/ pw … 形の技の威力の倍率(タンクの技 ×1.1・Q14-9)
const BEAT_QUEST_WEAPON_LEAN = (atk, def, hp, spd) => Object.freeze({ atk: atk / 100, def: def / 100, hp: hp / 100, spd: spd / 100 });
const BEAT_QUEST_WEAPON_TANK_TECHS = Object.freeze({
  4: Object.freeze({ name: '騎士の守り', habit: 'sure', role: 'cover', pw: 1.1, fx: Object.freeze(['cover', 'defUp']) }),
  10: Object.freeze({ name: '聖騎士の誓い', habit: 'sure', role: 'cover', pw: 1.1, fx: Object.freeze(['cover', 'taunt']) }),
});
// flat … 形で決まる戦闘の固定値。攻撃の割合と冒険の成長式は別で、段・強化・★はここに掛けない。
const BEAT_QUEST_WEAPON_FORMS = Object.freeze([
  Object.freeze({ id: 'sword', name: '剣', n: 1, u: 1, freq: 'common', type: 'balance', flat: Object.freeze({ atkFlat: 18 }), lean: BEAT_QUEST_WEAPON_LEAN(0, 0, 0, 0), tank: BEAT_QUEST_WEAPON_TANK_TECHS, f: Object.freeze({ name: '切り返し', habit: 'sure', role: 'sure', fx: Object.freeze(['pierce', 'defDown']) }) }),
  Object.freeze({ id: 'dagger', name: '短剣', n: 2, u: 1, freq: 'common', type: 'swift', flat: Object.freeze({ atkFlat: 16 }), lean: BEAT_QUEST_WEAPON_LEAN(-2, -5, 0, 10), f: Object.freeze({ name: '二段突き', habit: 'eco', role: 'eco', fx: Object.freeze(['multi', 'guts']) }) }),
  Object.freeze({ id: 'stick', name: 'ばち', n: 1, u: 2, freq: 'common', type: 'tap', flat: Object.freeze({ atkFlat: 14, hpFlat: 15 }), lean: BEAT_QUEST_WEAPON_LEAN(0, -5, 0, 5), f: Object.freeze({ name: '連打', habit: 'eco', role: 'tap', fx: Object.freeze(['multi', 'guts']) }) }),
  Object.freeze({ id: 'bell', name: '鈴', n: 2, u: 2, freq: 'common', type: 'heal', flat: Object.freeze({ atkFlat: 10, hpFlat: 28 }), lean: BEAT_QUEST_WEAPON_LEAN(-3, 5, 5, 0), f: Object.freeze({ name: '清めの鈴', habit: 'eco', role: 'mend', fx: Object.freeze(['guts', 'regen']) }) }),
  Object.freeze({ id: 'staff', name: '杖', n: 3, u: 2, freq: 'common', type: 'power', flat: Object.freeze({ atkFlat: 22 }), lean: BEAT_QUEST_WEAPON_LEAN(3, 0, -5, -5), f: Object.freeze({ name: '魔力の奔流', habit: 'heavy', role: 'element', fx: Object.freeze(['elWeak', 'burn']) }) }),
  Object.freeze({ id: 'bow', name: '弓', n: 3, u: 3, freq: 'common', type: 'aim', flat: Object.freeze({ atkFlat: 18 }), lean: BEAT_QUEST_WEAPON_LEAN(2, -5, -5, 5), f: Object.freeze({ name: '狙い撃ち', habit: 'sure', role: 'outer', fx: Object.freeze(['pierce', 'stealth']) }) }),
  Object.freeze({ id: 'gauntlet', name: '手甲', n: 4, u: 3, freq: 'normal', type: 'tank', flat: Object.freeze({ atkFlat: 14, hpFlat: 20, defFlat: 10 }), lean: BEAT_QUEST_WEAPON_LEAN(-2, 5, 10, -10), f: Object.freeze({ name: '受け止め', habit: 'sure', role: 'cover', pw: 1.1, fx: Object.freeze(['cover', 'taunt']) }) }),
  Object.freeze({ id: 'spear', name: '槍', n: 4, u: 4, freq: 'normal', type: 'crit', flat: Object.freeze({ atkFlat: 20 }), lean: BEAT_QUEST_WEAPON_LEAN(2, 0, -10, 5), f: Object.freeze({ name: '突進', habit: 'crit', role: 'first', fx: Object.freeze(['first', 'crit']) }) }),
  Object.freeze({ id: 'flute', name: '笛', n: 5, u: 4, freq: 'normal', type: 'heal', flat: Object.freeze({ atkFlat: 10, hpFlat: 26, defFlat: 4 }), lean: BEAT_QUEST_WEAPON_LEAN(-3, 0, 10, 0), f: Object.freeze({ name: '癒しの調べ', habit: 'sure', role: 'heal', fx: Object.freeze(['regen', 'guts']) }) }),
  Object.freeze({ id: 'axe', name: '斧', n: 5, u: 5, freq: 'normal', type: 'power', flat: Object.freeze({ atkFlat: 24 }), lean: BEAT_QUEST_WEAPON_LEAN(3, 5, -5, -10), f: Object.freeze({ name: '叩き割り', habit: 'heavy', role: 'heavy', fx: Object.freeze(['defDown', 'atkDown']) }) }),
  Object.freeze({ id: 'fan', name: '扇', n: 6, u: 5, freq: 'normal', type: 'support', flat: Object.freeze({ atkFlat: 12, hpFlat: 18, defFlat: 6 }), lean: BEAT_QUEST_WEAPON_LEAN(-3, 5, 0, 5), f: Object.freeze({ name: '追い風の舞', habit: 'sure', role: 'wind', fx: Object.freeze(['first', 'defUp']) }) }),
  Object.freeze({ id: 'whip', name: '鞭', n: 6, u: 6, freq: 'normal', type: 'debuff', flat: Object.freeze({ atkFlat: 15, hpFlat: 12 }), lean: BEAT_QUEST_WEAPON_LEAN(-2, 0, 0, 5), f: Object.freeze({ name: '絡め取り', habit: 'drain', role: 'stall', fx: Object.freeze(['slow', 'atkDown']) }) }),
  Object.freeze({ id: 'baton', name: 'タクト', n: 7, u: 6, freq: 'rare', type: 'support', flat: Object.freeze({ atkFlat: 12, hpFlat: 20 }), lean: BEAT_QUEST_WEAPON_LEAN(-3, 0, 5, 5), f: Object.freeze({ name: '指揮', habit: 'sure', role: 'cheer', fx: Object.freeze(['atkUp', 'defUp']) }) }),
  Object.freeze({ id: 'claw', name: '爪', n: 7, u: 7, freq: 'rare', type: 'swift', flat: Object.freeze({ atkFlat: 17 }), lean: BEAT_QUEST_WEAPON_LEAN(0, -5, -5, 10), f: Object.freeze({ name: '引き裂き', habit: 'crit', role: 'crit', fx: Object.freeze(['crit', 'first']) }) }),
  Object.freeze({ id: 'hammer', name: '大槌', n: 8, u: 7, freq: 'rare', type: 'tank', flat: Object.freeze({ atkFlat: 16, hpFlat: 14, defFlat: 12 }), lean: BEAT_QUEST_WEAPON_LEAN(-2, 10, 5, -10), f: Object.freeze({ name: '地鳴り', habit: 'heavy', role: 'taunt', pw: 1.1, fx: Object.freeze(['taunt', 'defUp']) }) }),
  Object.freeze({ id: 'katana', name: '刀', n: 8, u: 8, freq: 'rare', type: 'crit', flat: Object.freeze({ atkFlat: 20 }), lean: BEAT_QUEST_WEAPON_LEAN(2, -10, 0, 5), f: Object.freeze({ name: '居合', habit: 'crit', role: 'flick', fx: Object.freeze(['crit', 'pierce']) }) }),
  Object.freeze({ id: 'chakram', name: '投げ輪', n: 9, u: 8, freq: 'rare', type: 'aim', flat: Object.freeze({ atkFlat: 18 }), lean: BEAT_QUEST_WEAPON_LEAN(2, -5, 0, 0), f: Object.freeze({ name: '返し刃', habit: 'heavy', role: 'twice', fx: Object.freeze(['multi', 'stealth']) }) }),
  Object.freeze({ id: 'greatsword', name: '大剣', n: 9, u: 9, freq: 'vrare', type: 'power', flat: Object.freeze({ atkFlat: 26 }), lean: BEAT_QUEST_WEAPON_LEAN(3, 0, 0, -10), f: Object.freeze({ name: '断ち切り', habit: 'heavy', role: 'heavy', fx: Object.freeze(['defDown', 'crit']) }) }),
  Object.freeze({ id: 'tome', name: '魔導書', n: 7, u: 9, freq: 'vrare', type: 'support', flat: Object.freeze({ atkFlat: 12, hpFlat: 16, defFlat: 8 }), lean: BEAT_QUEST_WEAPON_LEAN(-3, 5, 5, 0), f: Object.freeze({ name: '守護の詠唱', habit: 'sure', role: 'guard', fx: Object.freeze(['defUp', 'guts']) }) }),
  Object.freeze({ id: 'scythe', name: '鎌', n: 9, u: 7, freq: 'vrare', type: 'debuff', flat: Object.freeze({ atkFlat: 18 }), lean: BEAT_QUEST_WEAPON_LEAN(2, 0, -10, 5), f: Object.freeze({ name: '刈り取り', habit: 'drain', role: 'drain', fx: Object.freeze(['defDown', 'drain']) }) }),
  ...(BEAT_QUEST_NEW4_ON ? [
    Object.freeze({ id: 'cannon', name: '大砲', n: 9, u: 9, freq: 'vrare', type: 'power', flat: Object.freeze({ atkFlat: 10 }), lean: BEAT_QUEST_WEAPON_LEAN(3, -5, 0, -10), f: Object.freeze({ name: '一斉砲撃', habit: 'heavy', role: 'heavy', fx: Object.freeze([]) }) }),
    Object.freeze({ id: 'knuckle', name: '拳当て', n: 2, u: 2, freq: 'normal', type: 'swift', flat: Object.freeze({ atkFlat: 16 }), lean: BEAT_QUEST_WEAPON_LEAN(-2, -5, 0, 10), f: Object.freeze({ name: '連続突き', habit: 'eco', role: 'eco', fx: Object.freeze([]) }) }),
    Object.freeze({ id: 'mirror', name: '鏡', n: 5, u: 5, freq: 'rare', type: 'tank', flat: Object.freeze({ atkFlat: 12, defFlat: 8 }), lean: BEAT_QUEST_WEAPON_LEAN(-3, 5, 0, 0), f: Object.freeze({ name: '鏡返し', habit: 'sure', role: 'sure', fx: Object.freeze([]) }) }),
    Object.freeze({ id: 'flag', name: '旗', n: 4, u: 4, freq: 'normal', type: 'support', flat: Object.freeze({ atkFlat: 10, hpFlat: 26 }), lean: BEAT_QUEST_WEAPON_LEAN(-3, 0, 5, 0), f: Object.freeze({ name: '不屈の旗', habit: 'sure', role: 'guard', fx: Object.freeze([]) }) }),
  ] : []),
]);
// 型の呼び名(画面に出す)
const BEAT_QUEST_WEAPON_TYPE_NAME = Object.freeze({ power: '火力', swift: '速攻', crit: 'クリティカル', balance: '平均', aim: '精密', support: 'サポート', heal: '回復', debuff: '弱体', tap: '連打', tank: 'タンク' });
// 形の能力の傾き(無い形・壊れた id は 0)
const beatQuestWeaponLeanOf = (form) => { const f = BEAT_QUEST_WEAPON_FORMS.find((x) => x.id === form); return (f && f.lean) || BEAT_QUEST_WEAPON_LEAN(0, 0, 0, 0); };
// 札に出す1行(例「火力型・攻撃 +10%・素早さ −10%」)。メインに持つと効く
const beatQuestWeaponLeanText = (form) => {
  const f = BEAT_QUEST_WEAPON_FORMS.find((x) => x.id === form); if (!f) return '';
  const L = beatQuestWeaponLeanOf(form), parts = [['攻撃', L.atk], ['防御', L.def], ['体力', L.hp], ['素早さ', L.spd]].filter(([, v]) => v).map(([k, v]) => `${k} ${v > 0 ? '+' : '−'}${Math.round(Math.abs(v) * 100)}%`);
  return `${BEAT_QUEST_WEAPON_TYPE_NAME[f.type] || ''}型・${parts.length ? parts.join('・') : '傾きなし'}`;
};
const BEAT_QUEST_WEAPON_FORM_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_FORMS.map((f) => [f.id, f])));
// 出やすさの重み(よく出る 6形・ふつう 6形・まれ 5形・とてもまれ 3形)
const BEAT_QUEST_WEAPON_FREQ_W = Object.freeze({ common: 10, normal: 5, rare: 2, vrare: 1 });

// ── 添えの技(④・エピック以上で初めから・ふつう/レアは改造で付け足す)。属性・全体・ガッツ・守りから1つ ──
const BEAT_QUEST_WEAPON_EXTRAS = Object.freeze([
  Object.freeze({ id: 'el', name: '属性の一撃', habit: 'heavy', role: 'element' }),
  Object.freeze({ id: 'all', name: '総攻撃', habit: 'sure', role: 'all' }),
  Object.freeze({ id: 'guts', name: '気合いの拍', habit: 'eco', role: 'guts' }),
  Object.freeze({ id: 'guard', name: '守りの構え', habit: 'sure', role: 'guard' }),
]);
const BEAT_QUEST_WEAPON_EXTRA_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_WEAPON_EXTRAS.map((x) => [x.id, x])));

// 武器の装備ランクと品名（r1215-010）。Ⅺ 霧の墓所、Ⅻ 夜の城、ⅩⅢ 楽団、ⅩⅣ 天空の舞台。
// 新しい品名は末尾に追加。保存は番号だけなので、並びは変えない(見える名前だけ替えてよい)。Ⅰ〜Ⅲ は第1章の土地と人の名前(社長 r1226-295。種類の名前をそのまま品の名前にしない)
//   保存は武器の tier(1〜)。無い・壊れている武器は1段目として読む(beatQuestNormalizeWeapon)
const BEAT_QUEST_WEAPON_TIERS = Object.freeze({
  sword: Object.freeze(['見習い兵の剣', '城下の守り剣', '祭り舞の銀剣', '王騎士の剣', '紅玉の宝剣', '蒼銀の魔法剣', '竜王の牙剣', '星降りの剣', '黎明の煌剣', '天奏の聖剣', '霧払いの聖剣', '夜警の騎士剣', '合奏の宝剣', '朝を告げる聖剣']),
  dagger: Object.freeze(['旅人の小刀', '夜道の護り刀', '祝い宴の銀短剣', '王家の懐剣', '瑠璃の短剣', '霜刃のダガー', '竜牙の短剣', '星影の短剣', '東雲の短剣', '刻み拍の短剣', '霧隠れの短剣', '黒猫のナイフ', '裏拍の短剣', '光走る短剣']),
  stick: Object.freeze(['稽古場の木ばち', '祭り番の鋲ばち', '音頭の銀ばち', '大祭のばち', '蒔絵のばち', '氷鳴りのばち', '竜吼のばち', '流星のばち', '日輪のばち', '万雷のばち', '霧鳴りのばち', '夜祭のばち', '大合奏のばち', '朝雷のばち']),
  bell: Object.freeze(['草原の迷子鈴', '城門の知らせ鈴', '前夜祭の銀鈴', '金色の大鈴', '宝冠の鈴', '水鏡の鈴', '逆鱗の鈴', '銀河の鈴', '暁の神楽鈴', '千響の大鈴', '霧露の鈴', '夜灯りの鈴', '和音の鈴', '朝告げの神楽鈴']),
  staff: Object.freeze(['草原の若枝杖', '夜番の青灯杖', '祈り葉の銀杖', '黄金の王笏', '賢者の宝杖', '月雫の杖', '竜眼の杖', '天球儀の杖', '暁鐘の杖', '天籟の大杖', '霧灯の杖', '夜空の王笏', '共鳴の宝杖', '光冠の大杖']),
  bow: Object.freeze(['見習いの狩り弓', '見張り塔の弓', '祭り矢の銀弓', '金翼の弓', '王者の大弓', '蒼穹の弓', '竜翼の弓', '彗星の弓', '曙光の弓', '凱歌の弓', '霧射の弓', '夜鷹の弓', '重奏の弓', '虹を架ける弓']),
  gauntlet: Object.freeze(['畑仕事の手甲', '麦倉番の鉄甲', '祭り守の銀甲', '獅子の籠手', '闘王の剛拳', '晶光の籠手', '鱗甲の籠手', '星核の籠手', '陽炎の籠手', '連拍の剛手甲', '霧銀の籠手', '夜叉の鉄拳', '拍子の籠手', '天門の剛手甲']),
  spear: Object.freeze(['城門番の槍', '草原巡りの鋼槍', '王城の銀槍', '近衛の槍', '宝珠の十字槍', '聖銀のランス', '飛竜の槍', '天狼の槍', '茜穂の槍', '高鳴りの神槍', '霧裂きの槍', '夜巡りの槍', '音叉の聖槍', '天を貫く神槍']),
  flute: Object.freeze(['風車小屋の笛', '渡り風の青笛', '祭り囃子の銀笛', '宮廷の笛', '楽聖の笛', '風花の笛', '竜笛', '宵星の笛', '朝霞の笛', '風詠みの笛', '霧渡りの笛', '夜啼きの笛', '二重奏の笛', '朝凪の横笛']),
  axe: Object.freeze(['まき割り場の斧', 'きこり頭の斧', '祭り大工の銀斧', '紅蓮の戦斧', '金剛の大斧', '白嶺の斧', '竜顎の大斧', '星砕きの斧', '烈日の斧', '轟きの大斧', '霧割りの斧', '黒月の戦斧', '轟音の戦斧', '雲断ちの大斧']),
  fan: Object.freeze(['草原の若葉扇', '風読みの青扇', '風祭りの銀扇', '錦の舞扇', '鳳凰の宝扇', '雪華の扇', '竜鰭の扇', '星河の扇', '瑞雲の扇', '舞楽の宝扇', '薄霧の舞扇', '夜桜の扇', '輪舞の扇', '朝焼けの宝扇']),
  whip: Object.freeze(['荷馬車の縄鞭', '牧番の革鞭', '興行師の紫鞭', '猛獣使いの鞭', '女王の鞭', '蒼雷の鞭', '鱗尾の鞭', '星鎖の鞭', '紅焔の鞭', '拍鳴りの鞭', '霧縫いの鞭', '夜影の鞭', '休符の鞭', '虹の光鞭']),
  baton: Object.freeze(['合唱隊の指揮棒', '村楽隊の指揮棒', '前夜祭の指揮棒', '金冠のタクト', '楽長のタクト', '水晶のタクト', '竜髭のタクト', '星導のタクト', '朝陽のタクト', '終曲のタクト', '霧導きのタクト', '夜会のタクト', '総奏のタクト', '開演のタクト']),
  claw: Object.freeze(['草原狩りの爪', '岩登りの鉤爪', '夜祭りの銀爪', '虎王の爪', '瑪瑙の剛爪', '幻狼の爪', '古竜の爪', '星裂きの爪', '曙の鉤爪', '爪弾きの神爪', '霧狼の鉤爪', '宵闇の爪', '早弾きの爪', '陽光の神爪']),
  hammer: Object.freeze(['杭打ちの槌', '石切り場の鉄槌', '祭り太鼓の銀槌', '戦王の大槌', '名工の大槌', '鐘打ちの大槌', '竜頭の大槌', '隕星の大槌', '旭日の大槌', '地響きの大槌', '霧鐘の大槌', '夜半の鉄槌', '大太鼓の槌', '朝を鳴らす大槌']),
  katana: Object.freeze(['稽古場の刀', '村守りの刀', '奉納舞の銀刀', '金鞘の太刀', '名匠の大太刀', '白露の刀', '昇竜の刀', '星斬りの刀', '紅暁の太刀', '桜響の刀', '霞切の太刀', '夜明かしの刀', '残響の刀', '光明の大太刀']),
  chakram: Object.freeze(['草刈り場の輪刃', '鳥追いの鋼輪', '月見祭の銀輪', '王冠の輪', '七宝の旋輪', '白鷺の輪', '竜巻の輪', '星辰の輪', '光輪の刃', '円舞の輪', '霧の月輪', '宵待ちの輪', '輪唱の旋輪', '天虹の輪']),
  greatsword: Object.freeze(['見張り塔の大剣', '岩原の大剣', '王城の銀大剣', '金焔の大剣', '覇王の大剣', '聖騎士の大剣', '巨牙の大剣', '極星の大剣', '夜明けの大剣', '終幕の大剣', '霧断ちの大剣', '黒騎士の大剣', '大楽章の大剣', '天開の大剣']),
  tome: Object.freeze(['記録所の控え帳', '夜なべの記録書', '楽譜綴りの銀書', '王家の魔典', '宝飾の大魔典', '月光の写本', '竜語の古書', '星図の書', '暁歌の書', '天譜の魔導書', '霧の写本', '夜想曲の書', '楽団の総譜', '始まりの魔導書']),
  scythe: Object.freeze(['麦刈りの鎌', '収穫頭の大鎌', '豊年祭の銀鎌', '紅刃の大鎌', '宝刃の大鎌', '氷月の鎌', '竜尾の鎌', '星屑の大鎌', '明星の鎌', '鎮魂歌の大鎌', '霧刈りの鎌', '夜曲の大鎌', '終止符の鎌', '暁天の大鎌']),
  ...(typeof BEAT_QUEST_NEW4_ON !== 'undefined' && BEAT_QUEST_NEW4_ON ? {
    cannon: Object.freeze(['城門の大砲', '城下の号砲', '祭りの祝砲', '王城の大砲', '紅玉の大砲', '氷結の大砲', '竜の咆哮砲', '流星の大砲', '暁の大砲', '終幕の大砲', '霧払いの大砲', '夜警の大砲', '楽団の大砲', '天響の大砲', '潮騒の真珠砲', 'はじまりの祝砲']),
    knuckle: Object.freeze(['麦打ちの拳当て', '村人の拳当て', '祭りの拳当て', '騎士の拳当て', '紅玉の拳当て', '氷晶の拳当て', '竜鱗の拳当て', '星の拳当て', '暁の拳当て', '拍子の拳当て', '霧の拳当て', '夜空の拳当て', '奏者の拳当て', '天舞の拳当て', '真珠の拳当て', '旋律の拳当て']),
    mirror: Object.freeze(['洞窟の手鏡', '城下の化粧鏡', '祝いの銀鏡', '王妃の手鏡', '紅玉の鏡', '氷の手鏡', '竜眼の鏡', '星映しの鏡', '夜明けの鏡', '残響の手鏡', '霧晴れの鏡', '月夜の鏡', '歌姫の手鏡', '天空の鏡', '潮騒の真珠鏡', 'はじまりの鏡']),
    flag: Object.freeze(['風車の小旗', '村の応援旗', '祭りの大旗', '王家の軍旗', '紅玉の旗', '氷雪の旗', '竜の軍旗', '星空の旗', '暁の大旗', '行進の旗', '霧払いの旗', '夜城の旗', '楽団の大旗', '天舞の旗', '潮騒の真珠旗', 'はじまりの旗']),
  } : {}),
});
const beatQuestWeaponTierMax = (form) => (Array.isArray(BEAT_QUEST_WEAPON_TIERS[form]) && BEAT_QUEST_WEAPON_TIERS[form].length) || 1;
const beatQuestWeaponTierClamp = (form, t) => Math.max(1, Math.min(beatQuestWeaponTierMax(form), Math.floor(Number(t)) || 1));
const beatQuestWeaponTierOf = (w) => beatQuestWeaponTierClamp(w && w.form, w && w.tier);
// 段の名前(札の大きい名前)。表に無い形は形の名前
const beatQuestWeaponTierName = (w) => { const list = w && BEAT_QUEST_WEAPON_TIERS[w.form]; const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form]; return (Array.isArray(list) && list[beatQuestWeaponTierOf(w) - 1]) || (f ? f.name : ''); };
// 札の小さい字「ピクシーの杖・3段」(だれの・形・段。台帳 r1215-010 ②)
// 段の数字は画面に出さない(社長 12/16「段表示はいらない。強さとかで位わかる」)。名前は「血統の形」だけ(段は名前・絵・強さの数字で分かる)
const beatQuestWeaponSubName = (w) => beatQuestWeaponName(w);
// 装備ランクは右下のローマ数字で示す。武器と防具・アクセの共通表。
const BEAT_QUEST_WEAPON_ROMAN = Object.freeze(['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ', 'ⅩⅢ', 'ⅩⅣ', ...(BEAT_QUEST_NEW4_ON ? ['ⅩⅤ', 'ⅩⅥ'] : [])]);
const beatQuestWeaponTierRoman = (w) => { const t = beatQuestWeaponTierOf(w); return BEAT_QUEST_WEAPON_ROMAN[t] || String(t); };
// 武器のレア度は札の枠の色と光で分ける(ふつう灰・レア青・エピック紫・伝説金・r1215-010 ⑥)。絵の色ではもう分けない
const BEAT_QUEST_WEAPON_RARITY_COLOR = Object.freeze({ N: '#9ca3af', U: '#60a5fa', R: '#c084fc', L: '#facc15' });
const beatQuestWeaponRarityColor = (rarity) => BEAT_QUEST_WEAPON_RARITY_COLOR[rarity] || BEAT_QUEST_WEAPON_RARITY_COLOR.N;

// ── 子ごとに持てる形(①・PLAN.md §1)。落ちる武器はその子の形から。子を足すときは1行足す。表に無い子は全部の形 ──
//   今持っている武器で、この表に無い形の物も持てるまま(消さない・落ちないだけ・窓口 12/15 Q4)
const BEAT_QUEST_WEAPON_FORMS_OF = Object.freeze({
  Mocchi: Object.freeze(['stick', 'bell', 'gauntlet']),
  Suezo: Object.freeze(['whip', 'tome']),
  Golem: Object.freeze(['hammer', 'axe', 'gauntlet']),
  Tiger: Object.freeze(['claw', 'chakram', 'spear']),
  Ham: Object.freeze(['gauntlet', 'dagger']),
  Pixie: Object.freeze(['staff', 'tome']),
  Mia: Object.freeze(['flute', 'bell', 'baton']),
  Pandora: Object.freeze(['staff', 'bell']),
  Monol: Object.freeze(['axe', 'hammer', 'tome']),
  Oboro: Object.freeze(['whip', 'fan']),
  Plant: Object.freeze(['whip', 'staff']),
  Zan: Object.freeze(['dagger', 'chakram', 'katana']),
  Eiki: Object.freeze(['katana', 'fan']),
  KenshiMocchi: Object.freeze(['sword', 'greatsword', 'katana']),
  Mitarashi: Object.freeze(['stick', 'spear', 'axe']),
  Ark: Object.freeze(['sword', 'greatsword', 'tome']),
  Iblis: Object.freeze(['scythe', 'tome', 'greatsword']),
  Snegurochka: Object.freeze(['bow', 'staff']),
  Undine: Object.freeze(['staff', 'whip', 'fan']),
  Yaobikuni: Object.freeze(['bell', 'spear', 'fan']),
  Yggdrasil: Object.freeze(['staff', 'hammer']),
  MelWhip: Object.freeze(['whip', 'baton']),
  Melody: Object.freeze(['baton', 'flute']),
  Kuromy: Object.freeze(['scythe', 'stick']),
  Ghost: Object.freeze(['scythe', 'hammer', 'chakram']),
  Spooky: Object.freeze(['chakram', 'tome', 'scythe']),
  Illumine: Object.freeze(['sword', 'tome']),
  Dreamy: Object.freeze(['claw', 'staff']),
  Kyubi: Object.freeze(['fan', 'bell', 'claw']),
  Orihime: Object.freeze(['bow', 'flute', 'fan']),
  // フロリエル(2026-12-19・公開の印 FLORIEL_OPEN)。花束が変わる花の剣・花束の杖・聖夜の鐘
  Floriel: Object.freeze(['sword', 'staff', 'bell']),
});
const beatQuestWeaponFormsOf = (sp) => { const l = BEAT_QUEST_WEAPON_FORMS_OF[sp]; const ok = Array.isArray(l) ? l.filter((f) => BEAT_QUEST_WEAPON_FORM_BY_ID[f]) : []; return ok.length ? ok : BEAT_QUEST_WEAPON_FORMS.map((f) => f.id); };

// ── 強さ(④・PLAN.md §3)。伸びの中心は強化。段は微差 ──
//   武器の攻撃 = レア度 + tierUp ×(段 − 1)+ plusUp × 強化 ×(1 + starUp ×(★ − 1))。★は強化の分だけに掛ける(窓口 12/15 Q5)
//   強化の上限 = plusBase + plusStep ×(段 − 1)(1段 +10・10段 +28)
const BEAT_QUEST_WEAPON_POWER = Object.freeze({ tierUp: 0.04, plusUp: 0.02, plusBase: 10, plusStep: 2, starUp: 0.3, plusCap: 99 });
// 第2章からの育つ道(社長 r1226-710・742「育てれば進める」)。第10話を終えて第2章が開いている人だけ、強化の上限が上がり、+10から先の成功率も上がる
//   読む時の上限(beatQuestWeaponPlusRead)は、だれでもいつでも広い方。話の記録を読む前や、データを替えた直後でも、育てた分を切り詰めて書かないため
const BEAT_QUEST_LIMIT_READ = 100; // 読む時の上限(いちばん広い +100)。レア度や凸で細かく切らない(数え違いで、育てた分を失わないため)
const BEAT_QUEST_DEEP = Object.freeze({ after: 10, plus: 20 }); // 武器は限界突破に替えたので使わない(防具とアクセだけ)
const beatQuestDeepNow = () => typeof beatQuestLastChapter === 'function' && beatQuestLastChapter() >= 2 && typeof beatQuestArmReachNow === 'number' && beatQuestArmReachNow > BEAT_QUEST_DEEP.after;
const beatQuestDeepPlus = () => (beatQuestDeepNow() ? BEAT_QUEST_DEEP.plus : 0);
const beatQuestWeaponPlusRead = () => BEAT_QUEST_LIMIT_READ;
// ── 限界突破(社長 r1226-940〜953)。強化の上限は、レア度と凸の数だけで決まる(装備ランクは関係ない) ──
//   base … 0凸の上限 / per … 1凸ごとに上がる数 / loot … 同じ装備が無い時に使う、ボスの素材の数(どの凸も同じ)
//   今の上限より上に育てた物は、そのまま(下げない)。上限が追いつくまで、強化だけができない
const BEAT_QUEST_LIMIT = Object.freeze({ max: 10, base: Object.freeze({ N: 10, U: 15, R: 20, L: 30 }), per: Object.freeze({ N: 3, U: 4, R: 5, L: 7 }), loot: Object.freeze({ N: 3, U: 5, R: 10, L: 30 }) });
const beatQuestLimitTop = (rarity, dup = 0) => (Object.hasOwn(BEAT_QUEST_LIMIT.base, rarity) ? BEAT_QUEST_LIMIT.base[rarity] + BEAT_QUEST_LIMIT.per[rarity] * Math.max(0, Math.min(BEAT_QUEST_LIMIT.max, Math.floor(Number(dup)) || 0)) : 0);
const BEAT_QUEST_LIMIT_ROMA = Object.freeze(['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ', 'ⅩⅢ', 'ⅩⅣ']);
const beatQuestWeaponPlusMax = (tier) => { const P = BEAT_QUEST_WEAPON_POWER; return Math.min(P.plusCap, P.plusBase + P.plusStep * (Math.max(1, Math.floor(Number(tier)) || 1) - 1)); };

// ── レア度で変わる物(§1-3)。id は今の装備と同じ N・U・R・L(名前と色は BEAT_GEAR_RARITIES) ──
//   atk … 武器の攻撃 / slots … 技の枠 / off … 流れの技の始まりの段(形の段から)/ cap … 進化の上限(形の段から・9まで)/ add … 改造の付け足しの回数
const BEAT_QUEST_WEAPON_RARITY = Object.freeze({
  N: Object.freeze({ atk: 0.06, slots: Object.freeze(['n', 'u']), off: -2, cap: 0, add: 2, insc: Object.freeze([0, 1]), w: 55 }),
  U: Object.freeze({ atk: 0.10, slots: Object.freeze(['n', 'u', 'f']), off: -1, cap: 1, add: 1, insc: Object.freeze([1, 2]), w: 30 }),
  R: Object.freeze({ atk: 0.14, slots: Object.freeze(['n', 'u', 'f', 'x']), off: 0, cap: 2, add: 0, insc: Object.freeze([2, 3]), w: 12 }),
  L: Object.freeze({ atk: 0.18, slots: Object.freeze(['n', 'u', 'f', 'x', 'L']), off: 0, cap: 3, add: 0, insc: Object.freeze([3, 3]), w: 3 }),
});
const BEAT_QUEST_WEAPON_SLOTS = Object.freeze(['n', 'u', 'f', 'x', 'L']);
const BEAT_QUEST_WEAPON_SLOT_NAME = Object.freeze({ n: '通常', u: '固有', f: '形の技', x: '添えの技', L: '伝説の技' });

// ── 段 → 譜面の段と威力(§2・§3-3) ──
// 譜面の段(1〜5): 通常 1・2 → 1 / 3・4 → 2 / 5・6 → 3 / 7・8 → 4 / 9 → 5。固有 1〜3 → 3 / 4〜6 → 4 / 7〜9 → 5
const beatQuestWeaponDanOf = (flow, stage) => {
  const s = Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(stage)) || 1));
  return flow === 'u' || flow === 'L' ? (s <= 3 ? 3 : s <= 6 ? 4 : 5) : Math.min(5, Math.ceil(s / 2));
};
// 威力。設計 §3-3 の満点(段1 12・段2 21・段3 35・段4 54・段5 80)を、今の攻める番の倍率(満点 ×1.5・r1213-001 追記37)で割り戻した値。
//   同じ譜面の段の中では、流れの段が上の方が +10%(例: 通常の段7 と 8 はどちらも譜面の段4 で、段8 が少し強い)
const BEAT_QUEST_WEAPON_DAN_POWER = Object.freeze([0, 8, 14, 24, 36, 53]);
const BEAT_QUEST_WEAPON_DAN_GUTS = Object.freeze([0, 14, 20, 26, 34, 44]);
const beatQuestWeaponFirstStageOf = (flow, dan) => { for (let s = 1; s <= BEAT_QUEST_WEAPON_STAGE_MAX; s++) if (beatQuestWeaponDanOf(flow, s) === dan) return s; return 1; };
const beatQuestWeaponPowerOf = (flow, stage) => {
  const dan = beatQuestWeaponDanOf(flow, stage);
  const up = Math.max(0, Math.floor(Number(stage) || 1) - beatQuestWeaponFirstStageOf(flow, dan));
  return Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * (1 + 0.1 * up));
};
// 譜面の段から技の★(今の譜面の重さ・倍率の表 BEAT_QUEST_TECH_CURVE の 1〜3 に合わせる)
const beatQuestWeaponStarsOf = (dan) => (dan <= 1 ? 1 : dan <= 3 ? 2 : 3);

// ── 30種の技の名前(モンヒロバトルの通常攻撃9段 HERO_ATK_NAMES・固有技9段 ALL_PLAYER_MONSTERS[種].unique.names) ──
const beatQuestWeaponNamesOf = (sp) => {
  const n = typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES && Array.isArray(HERO_ATK_NAMES[sp]) ? HERO_ATK_NAMES[sp] : null;
  const m = typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  const u = m && m.unique && Array.isArray(m.unique.names) ? m.unique.names : null;
  return n && n.length >= 9 && u && u.length >= 9 ? { n, u } : null;
};
// 専用武器を持てる子(技の名前が両方そろっている子・ジャックは音楽の技を18に広げてから)
const beatQuestWeaponSpecies = () => (typeof HERO_ATK_NAMES === 'object' && HERO_ATK_NAMES ? Object.keys(HERO_ATK_NAMES).filter((sp) => !!beatQuestWeaponNamesOf(sp)) : []);
const beatQuestWeaponMonName = (sp) => {
  const m = typeof beatQuestMonOf === 'function' ? beatQuestMonOf(sp) : typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS ? ALL_PLAYER_MONSTERS[sp] : null;
  return (m && m.name) || sp;
};
const beatQuestWeaponName = (w) => { const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form]; return f ? `${beatQuestWeaponMonName(w.sp)}の${f.name}` : ''; };

// ── 段の幅(§1-3) ──
const beatQuestWeaponClampStage = (s) => Math.max(1, Math.min(BEAT_QUEST_WEAPON_STAGE_MAX, Math.floor(Number(s)) || 1));
// 段の土台(r1215-012・TECH-LEARN-PLAN.md §12-2): 上の段の武器ほど上の段のわざ。形は ±1 の味付けだけ(形の n・u が 7 以上の形は +1)
//   通常の流れ = 段(10段は 9)/ 固有の流れ = 段 − 2(1より下は 1)。前は形の n・u だけで決まり、1段目の大剣でもランク5が入った
const beatQuestWeaponBaseStage = (form, flow, tier = 1) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form]; if (!f) return 1;
  const t = Math.max(1, Math.floor(Number(tier)) || 1);
  return beatQuestWeaponClampStage(flow === 'u' ? Math.max(1, t - 2) + (f.u >= 7 ? 1 : 0) : Math.min(9, t) + (f.n >= 7 ? 1 : 0));
};
// 始まりの段(段の土台 + レア度の差)。伝説の技は固有の流れの土台の1つ上
const beatQuestWeaponStartStage = (form, rarity, slot, tier = 1) => {
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[form], R = BEAT_QUEST_WEAPON_RARITY[rarity]; if (!f || !R) return 1;
  if (slot === 'L') return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(form, 'u', tier) + 1);
  return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(form, slot === 'u' ? 'u' : 'n', tier) + R.off);
};
// 進化の上限(段の土台 + レア度の上げ幅 + ★の上げ幅・9まで)。形の技・添えの技は熟練の段の上限
const beatQuestWeaponCapStage = (w, slot) => {
  if (slot === 'f' || slot === 'x') return BEAT_QUEST_WEAPON_ROLE_LV_MAX;
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form], R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity]; if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1)), tier = beatQuestWeaponTierOf(w);
  if (slot === 'L') return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(w.form, 'u', tier) + 1 + R.cap + star);
  return beatQuestWeaponClampStage(beatQuestWeaponBaseStage(w.form, slot === 'u' ? 'u' : 'n', tier) + R.cap + star);
};
// 前の式(形の n・u だけ)の進化の上限。今持っている武器の保存の段を、新しい式で下げて読まないためだけに使う(⑦ 弱くしない)
const beatQuestWeaponCapStageOld = (w, slot) => {
  const f = w && BEAT_QUEST_WEAPON_FORM_BY_ID[w.form], R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity]; if (!f || !R) return 1;
  const star = Math.max(0, Math.min(2, (Math.floor(Number(w.star)) || 1) - 1));
  return beatQuestWeaponClampStage((slot === 'L' ? f.u + 1 : slot === 'u' ? f.u : f.n) + R.cap + star);
};

// ── 熟練(§3-1) ──
// 1回の技の成績から熟練(60% 未満 0 / 60〜80% 1 / 80〜90% 2 / 90〜95% 3 / 95% 以上 4・フルコンボで +1)
const beatQuestMasteryGain = (rate, full = false) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const g = r < 0.6 ? 0 : r < 0.8 ? 1 : r < 0.9 ? 2 : r < 0.95 ? 3 : 4;
  return g + (g > 0 && full === true ? 1 : 0);
};
// 次の段まで要る熟練(20 × いまの段)。形の技・添えの技は熟練の段(0〜5)を「いまの段 = 熟練の段 + 1」として数える
const beatQuestMasteryNeed = (stage) => 20 * Math.max(1, Math.floor(Number(stage)) || 1);

// 技1つ分を足す。返すのは新しい武器と、段が上がったか(上がった時は from → to)。上限に着いたら熟練は止める(あふれは捨てる)
const beatQuestWeaponAddMastery = (w0, slot, gain) => {
  const g = Math.max(0, Math.floor(Number(gain)) || 0);
  if (!w0 || !Array.isArray(w0.techs) || !g) return { weapon: w0, up: null };
  const w = { ...w0, techs: w0.techs.map((t) => ({ ...t })) };
  const t = w.techs.find((x) => x.slot === slot); if (!t) return { weapon: w0, up: null };
  const role = slot === 'f' || slot === 'x';
  const cap = beatQuestWeaponCapStage(w, slot);
  let lv = role ? t.lv || 0 : t.stage, m = (t.mastery || 0) + g; const from = lv;
  while (lv < cap && m >= beatQuestMasteryNeed(role ? lv + 1 : lv)) { m -= beatQuestMasteryNeed(role ? lv + 1 : lv); lv += 1; }
  if (lv >= cap) m = 0;
  if (role) t.lv = lv; else {
    // 選んでいた段がいちばん上だったら、進化した段をそのまま選ぶ。前の段を選んでいた人はそのまま(§3-2)
    if (!Number.isFinite(t.pick) || t.pick >= t.stage) t.pick = lv;
    t.stage = lv;
  }
  t.mastery = m;
  return { weapon: w, up: lv > from ? { slot, from, to: lv } : null };
};
// 使う段を選ぶ(進化した後も前の段を選べる・§3-2 Q4 ①)。始まりの段より下・いまの段より上は選べない
const beatQuestWeaponPick = (w0, slot, stage) => {
  if (!w0 || !Array.isArray(w0.techs) || slot === 'f' || slot === 'x') return w0;
  const t0 = w0.techs.find((x) => x.slot === slot); if (!t0) return w0;
  const lo = beatQuestWeaponStartStage(w0.form, w0.rarity, slot, beatQuestWeaponTierOf(w0));
  const s = Math.max(lo, Math.min(t0.stage, Math.floor(Number(stage)) || t0.stage));
  return { ...w0, techs: w0.techs.map((t) => (t.slot === slot ? { ...t, pick: s } : t)) };
};

// ── 戦いで使う技の形(段2 で使う)。今の技表と同じ形 { id, name, kind, dist, power, guts, rank, habit } に dan・stars・from を足す ──
//   id は「武器の uid:枠」。同じ子が別の武器に持ち替えても、技の id がぶつからない
const BEAT_QUEST_WEAPON_TECH_RE = /^wq:([\w-]{1,40}):(n|u|f|x|L)$/;
const beatQuestWeaponTechId = (uid, slot) => `wq:${uid}:${slot}`;
// わざのランク(社長 12/14・案R1)。段から(通常の流れ 1・2→1 … 9→5・固有の流れ 1〜3→3 / 4〜6→4 / 7〜9→5)。
//   名前の家族(頭の 大・超・メガ・ギガ・テラ などを外した語が同じわざ)は、段の順(通常 1〜9 → 固有 1〜9)に必ず上がるように、上がらない所だけ1つ上げる(5まで)。
//   上げた後も、同じ流れの中で後ろの段は前の段より下げない。
//   下書きの道具 tools/mode/beat-quest-tech-kind-draft.js と同じ決め方(beat-quest-weapon-check.js が突き合わせる)
const BEAT_QUEST_WEAPON_NAME_PRE = Object.freeze(['超炎', '超蒼炎', '超', '大', 'メガ', 'ギガ', 'テラ', 'コズミック', 'コズミッグ', 'ビッグ', 'ダブル', 'トリプル', 'ドリル']);
const beatQuestWeaponStem = (n) => { for (const p of BEAT_QUEST_WEAPON_NAME_PRE) if (n.startsWith(p) && n.length > p.length + 1) return n.slice(p.length); return n; };
const BEAT_QUEST_WEAPON_RANKS = {}; // 種族 → [通常 1〜9, 固有 1〜9] のランク(使う時に作ってためる)
const beatQuestWeaponRankOf = (sp, flow, stage) => {
  const s = beatQuestWeaponClampStage(stage);
  const names = beatQuestWeaponNamesOf(sp); if (!names) return beatQuestWeaponDanOf(flow, s);
  if (!BEAT_QUEST_WEAPON_RANKS[sp]) {
    const rows = [...names.n.slice(0, 9).map((n, i) => ['n', i + 1, n]), ...names.u.slice(0, 9).map((n, i) => ['u', i + 1, n])];
    const rk = rows.map(([f2, s2]) => beatQuestWeaponDanOf(f2, s2)), fam = {};
    rows.forEach(([, , n], i) => { const k = beatQuestWeaponStem(n); (fam[k] = fam[k] || []).push(i); });
    // 家族で上げる → 同じ流れで後ろの段が下がらないようにそろえる、を変わらなくなるまで
    for (let loop = 0, moved = true; moved && loop < 20; loop++) {
      moved = false;
      for (const list of Object.values(fam)) for (let j = 1; j < list.length; j++) { const a = list[j - 1], b = list[j]; if (rk[b] <= rk[a] && rk[a] < 5) { rk[b] = rk[a] + 1; moved = true; } }
      for (const o of [0, 9]) for (let i = o + 1; i < o + 9; i++) if (rk[i] < rk[i - 1]) { rk[i] = rk[i - 1]; moved = true; }
    }
    BEAT_QUEST_WEAPON_RANKS[sp] = rk;
  }
  return BEAT_QUEST_WEAPON_RANKS[sp][(flow === 'n' ? 0 : 9) + s - 1];
};
// 追加の効果の熟練 fxMastery(0〜5・r1213-001 追記47 案A): 流れのわざは「選んでいる段 − 始まりの段」・形のわざ/添えのわざは熟練の段 lv。
//   今の進化と同じ物差し(保存は今の techs[].stage・pick・lv をそのまま読む・新しいキーは作らない)。上限の段が始まりと同じ武器は 0 のまま
const beatQuestWeaponTechOf = (w, slot) => {
  if (!w || !Array.isArray(w.techs)) return null;
  const t = w.techs.find((x) => x.slot === slot); if (!t) return null;
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form]; const names = beatQuestWeaponNamesOf(w.sp); if (!f || !names) return null;
  const id = beatQuestWeaponTechId(w.uid, slot);
  if (slot === 'n' || slot === 'u' || slot === 'L') {
    const flow = slot === 'n' ? 'n' : 'u';
    const s = beatQuestWeaponClampStage(Number.isFinite(t.pick) ? t.pick : t.stage);
    // ランク(名前の家族で上げた所はその値)は、見せ方・成績の曲線・譜面の難しさ(dan)に使う。威力とガッツは段のまま
    //   (上げた所でいきなり強くならない。ピクシーの固有の流れは段2からランク5になるが、威力は段2の物)
    const dan = beatQuestWeaponRankOf(w.sp, flow, s), dan0 = beatQuestWeaponDanOf(flow, s);
    return { id, name: (flow === 'n' ? names.n : names.u)[s - 1], kind: flow === 'n' ? 'pow' : 'wise', dist: [1], power: Math.round(beatQuestWeaponPowerOf(flow, s) * (slot === 'L' ? 1.1 : 1)),
      guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan0], rank: dan, habit: flow === 'n' ? f.f.habit : 'crit', dan, stars: beatQuestWeaponStarsOf(dan), slot, stage: s, from: 'weapon', sp: w.sp, rarity: w.rarity,
      fxMastery: Math.max(0, Math.min(5, s - beatQuestWeaponStartStage(w.form, w.rarity, slot, beatQuestWeaponTierOf(w)))) };
  }
  // 形の技・添えの技: 段は形の通常の流れの段の譜面。威力は熟練の段ごとに +5%
  // 新しく作ったわざ(BEAT_QUEST_NEW_TECHS・社長 12/14)がある子は、形のわざがそのわざになる(役目は種類から)
  const nt = slot === 'f' && typeof BEAT_QUEST_NEW_TECHS === 'object' && Array.isArray(BEAT_QUEST_NEW_TECHS[w.sp]) && BEAT_QUEST_NEW_TECHS[w.sp][0];
  const ff = slot === 'f' ? (f.tank && f.tank[beatQuestWeaponTierOf(w)]) || f.f : null; // 剣の騎士らしい段はタンクの技(§14-5)
  const base = nt ? { name: nt[0], habit: f.f.habit, role: BEAT_QUEST_ROLE_OF_SORT[nt[1]] || f.f.role } : ff || BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id]; if (!base) return null;
  const dan = Math.max(1, Math.min(5, beatQuestWeaponDanOf('n', beatQuestWeaponBaseStage(w.form, 'n', beatQuestWeaponTierOf(w)))));
  const lv = Math.max(0, Math.min(BEAT_QUEST_WEAPON_ROLE_LV_MAX, Math.floor(Number(t.lv)) || 0));
  return { id, name: base.name, kind: base.role === 'all' ? 'wise' : 'pow', dist: base.role === 'all' ? [3] : [1], power: Math.round(BEAT_QUEST_WEAPON_DAN_POWER[dan] * 1.05 * (Number(base.pw) || 1) * (1 + 0.05 * lv)), // pw … タンクの形の技は ×1.1(r1216-001 Q14-9)
    guts: BEAT_QUEST_WEAPON_DAN_GUTS[dan], rank: dan, habit: base.habit, role: base.role, ...(Array.isArray(base.fx) ? { fxIds: base.fx } : {}), dan, stars: beatQuestWeaponStarsOf(dan), slot, lv, from: 'weapon', sp: w.sp, rarity: w.rarity, fxMastery: lv };
};
// 武器の技の全部(枠の順)
const beatQuestWeaponTechs = (w) => (w && Array.isArray(w.techs) ? BEAT_QUEST_WEAPON_SLOTS.map((s) => beatQuestWeaponTechOf(w, s)).filter(Boolean) : []);
// 使える武器の技は1本1つ・伝説だけ2つ(社長の頼み・チャッピーの依頼03・窓口が合格 12/17)。ふつう=固有(u)・レア=形の技(f)・エピック=添えの技(x)・伝説=伝説の技(L)と添えの技(x)。
//   その枠が無い古い武器は並びの次の枠から。保存の techs(全部の枠・熟練・選んだ段)はそのまま残す(表示と戦いで使う物だけを絞る)
const BEAT_QUEST_ACTIVE_WEAPON_TECH_ORDER = Object.freeze({
  N: Object.freeze(['u', 'n', 'f', 'x', 'L']),
  U: Object.freeze(['f', 'u', 'n', 'x', 'L']),
  R: Object.freeze(['x', 'f', 'u', 'n', 'L']),
  L: Object.freeze(['L', 'x', 'f', 'u', 'n']),
});
const beatQuestWeaponActiveTechs = (w) => {
  if (!w) return [];
  const order = BEAT_QUEST_ACTIVE_WEAPON_TECH_ORDER[w.rarity] || BEAT_QUEST_ACTIVE_WEAPON_TECH_ORDER.N;
  return order.map((slot) => beatQuestWeaponTechOf(w, slot)).filter(Boolean).slice(0, w.rarity === 'L' ? 2 : 1);
};

// ── 武器の戦いの数字(レア度 + 段 + 強化 × ★・r1215-010 ④・BEAT_QUEST_WEAPON_POWER)。強化の上限は段で決まる ──
const beatQuestWeaponFx = (w) => {
  const R = w && BEAT_QUEST_WEAPON_RARITY[w.rarity]; if (!R) return {};
  const P = BEAT_QUEST_WEAPON_POWER, tier = beatQuestWeaponTierOf(w);
  const plus = Math.max(0, Math.min(beatQuestWeaponPlusMax(tier), Math.floor(Number(w.plus)) || 0)), star = Math.max(1, Math.min(3, Math.floor(Number(w.star)) || 1));
  const f = BEAT_QUEST_WEAPON_FORM_BY_ID[w.form];
  return { ...(f && f.flat), atk: Math.round((R.atk + P.tierUp * (tier - 1) + P.plusUp * plus * (1 + P.starUp * (star - 1))) * 1000) / 1000 };
};

// ── 武器の鍛冶場(r1215-010 ④・PLAN.md §3)。強化の上限は段で決まる(1段 +10・10段 +28) ──
//   かけら = 2 ×(今の強化 + 1)(+10 → +11 は 22)。強化は必ず成功する(社長 r1226-950)
const BEAT_QUEST_WEAPON_FORGE = Object.freeze({ costPer: 2 });
const beatQuestWeaponForgeCost = (plus) => BEAT_QUEST_WEAPON_FORGE.costPer * (Math.max(0, Math.floor(Number(plus)) || 0) + 1);
const beatQuestWeaponForgeRate = () => 1; // 強化は失敗しない(社長 r1226-950)
const beatQuestWeaponStarMax = 3;
const beatQuestWeaponEvolveCost = (w) => { const star = Math.max(1, Math.floor(Number(w && w.star)) || 1); const E = typeof BEAT_QUEST_FORGE === 'object' && BEAT_QUEST_FORGE ? BEAT_QUEST_FORGE.evolve : null; return star < beatQuestWeaponStarMax && E ? E[star - 1] || null : null; };
// 1回鍛える。{ weapons, mats, result: 'ok' } か、できない時 null(上限・かけら不足・無い武器)
const beatQuestWeaponEnhance = (weapons, mats, uid) => {
  const items = (weapons && Array.isArray(weapons.items)) ? weapons.items : [];
  const w = items.find((x) => x && x.uid === uid); if (!w) return null;
  const plus = Math.max(0, Math.floor(Number(w.plus)) || 0); if (plus >= beatQuestWeaponPlusMax(beatQuestWeaponTierOf(w))) return null;
  const cost = beatQuestWeaponForgeCost(plus), have = Math.max(0, Math.floor(Number(mats && mats.shard)) || 0); if (have < cost) return null;
  return { weapons: { ...weapons, items: items.map((x) => (x === w ? { ...x, plus: plus + 1 } : x)) }, mats: { ...mats, shard: have - cost }, result: 'ok' };
};
// 進化(★+1)。その段の上限まで鍛えた武器だけ。進化の石とかけらは装備の進化と同じ表(BEAT_QUEST_FORGE.evolve)
const beatQuestWeaponEvolve = (weapons, mats, uid) => {
  const items = (weapons && Array.isArray(weapons.items)) ? weapons.items : [];
  const w = items.find((x) => x && x.uid === uid), cost = beatQuestWeaponEvolveCost(w); if (!w || !cost) return null;
  if ((Math.floor(Number(w.plus)) || 0) < beatQuestWeaponPlusMax(beatQuestWeaponTierOf(w))) return null;
  const stone = Math.max(0, Math.floor(Number(mats && mats.stone)) || 0), shard = Math.max(0, Math.floor(Number(mats && mats.shard)) || 0);
  if (stone < cost.stone || shard < cost.shard) return null;
  return { weapons: { ...weapons, items: items.map((x) => (x === w ? { ...x, star: (Math.floor(Number(w.star)) || 1) + 1 } : x)) }, mats: { ...mats, stone: stone - cost.stone, shard: shard - cost.shard } };
};

// ── 落とし物の作り(段4 で使う)。形は出やすさの重み・レア度は今の重み。sp は落ちる場所が決める ──
const beatQuestWeaponPickW = (list, rnd) => { const sum = list.reduce((n, x) => n + x.w, 0); let r = rnd() * sum; for (const x of list) { r -= x.w; if (r < 0) return x.v; } return list[list.length - 1].v; };
const beatQuestWeaponRollForm = (rnd = Math.random, freqs = null) => beatQuestWeaponPickW(BEAT_QUEST_WEAPON_FORMS.filter((f) => !freqs || freqs.includes(f.freq)).map((f) => ({ v: f.id, w: BEAT_QUEST_WEAPON_FREQ_W[f.freq] })), rnd);
const beatQuestWeaponRollRarity = (rnd = Math.random, min = 'N') => {
  const lo = ['N', 'U', 'R', 'L'].indexOf(min);
  return beatQuestWeaponPickW(['N', 'U', 'R', 'L'].filter((_, i) => i >= Math.max(0, lo)).map((id) => ({ v: id, w: BEAT_QUEST_WEAPON_RARITY[id].w })), rnd);
};
// 1本を作る。添えの技はエピック以上で、4つから1つ(厳選の的)
const beatQuestWeaponMake = ({ uid, sp, form, rarity, tier = 1 }, rnd = Math.random) => {
  const R = BEAT_QUEST_WEAPON_RARITY[rarity]; if (!R || !BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  const techs = R.slots.map((slot) => {
    if (slot === 'f') return { slot, lv: 0, mastery: 0 };
    if (slot === 'x') return { slot, id: BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id, lv: 0, mastery: 0 };
    const s = beatQuestWeaponStartStage(form, rarity, slot, tier);
    return { slot, stage: s, pick: s, mastery: 0 };
  });
  return { uid: String(uid), sp, form, rarity, tier: beatQuestWeaponTierClamp(form, tier), plus: 0, star: 1, insc: [], lock: false, isNew: true, techs };
};

// ── 戦いに勝つと落ちる武器(段4・設計 §4「この武器が出たからこの子を使ってみたい」) ──
// 武器が落とし物の候補の1つ(いちばん後ろ)に入る。血統は武器を持てる全部の子からランダム(社長 12/14「武器は血統別完全ランダムがいい。
//   この武器を手に入れたからこいつやってみたいになるだろうし」→ 全部ランダム)。倒した敵の子の武器、という結び付きはやめた。負けた時は落ちない。
//   落ちる割合とレア度・形は敵の種類(手下・エリート・ミミック・ボス)の表のまま
//   rate … 落ちる割合(ボスは確定)/ forms … 出る形の出やすさ(手下・エリートは「よく出る・ふつう」の形だけ・ボスは全部)/ min … いちばん低いレア度
const BEAT_QUEST_WEAPON_DROP = Object.freeze({
  minion: Object.freeze({ rate: 0.2, forms: Object.freeze(['common', 'normal']), min: 'N' }),
  elite: Object.freeze({ rate: 0.5, forms: Object.freeze(['common', 'normal']), min: 'N' }),
  mimic: Object.freeze({ rate: 0.5, forms: null, min: 'U' }),
  boss: Object.freeze({ rate: 1, forms: null, min: 'U' }),
});
// 落ちる装備ランク（r1219-001）。第1章 Ⅰ〜Ⅲ、第2章 Ⅱ〜Ⅳ、… 第12章 Ⅻ〜ⅩⅣ。
// 武器も防具・アクセも通常の幅は章 c で c〜c+2。ごくまれに上 +1・+2、最大ⅩⅣ。
//   w … [幅の下, 中, 上, 上 +1, 上 +2] の重み(合計 100)。boss … 山場・修行の場の主・今週のボス
// 抽選の上限は武器の品名数と防具・アクセの装備ランク数に合わせる。
const BEAT_QUEST_RANK_DROP_TOP = 14;
const BEAT_QUEST_WEAPON_TIER_DROP = Object.freeze({
  width: 3, top: BEAT_QUEST_RANK_DROP_TOP,
  w: Object.freeze([50, 33, 15, 1.5, 0.5]),
  boss: Object.freeze([30, 40, 26, 3, 1]),
});
// 第1章の始めだけの割合(社長 r1226-297・305)。武器も防具・アクセも同じ。第7話からと第2章からは、上の表のまま
//   to … この話まで / w・boss … Ⅰから順の重み。修行の場は spot の場所で決める(BEAT_QUEST_RANK_EARLY_SPOT。書いていない場所は上の表)
const BEAT_QUEST_RANK_EARLY = Object.freeze([
  Object.freeze({ to: 3, w: Object.freeze([60, 40]), boss: Object.freeze([40, 60]) }),
  Object.freeze({ to: 6, w: Object.freeze([55, 37, 6, 1.5, 0.5]), boss: Object.freeze([35, 47, 14, 3, 1]) }),
]);
const BEAT_QUEST_RANK_EARLY_SPOT = Object.freeze({ c1_gate: 3, c1_windmill: 6, c1_wheat: 6 });
const beatQuestRankEarlyOf = (chapter, no, spot) => { const at = chapter > 1 ? 0 : spot ? BEAT_QUEST_RANK_EARLY_SPOT[spot] : Number(no); return at > 0 ? BEAT_QUEST_RANK_EARLY.find((x) => at <= x.to) || null : null; };
// 第12章以降は最後の3つの装備ランクを使う。
const beatQuestRankDropLo = (chapter) => { const T = BEAT_QUEST_WEAPON_TIER_DROP, c = Math.max(1, Math.floor(Number(chapter)) || 1); return Math.min(c, T.top - T.width + 1); };
const beatQuestRankDropHi = (chapter) => beatQuestRankDropLo(chapter) + BEAT_QUEST_WEAPON_TIER_DROP.width - 1;
// no・spot … 物語の話・修行の場(第1章の始めの割合を使う所だけが渡す)
const beatQuestWeaponRollTier = ({ chapter = 1, boss = false, cap = 0, no = 0, spot = '' } = {}, rnd = Math.random) => {
  const T = BEAT_QUEST_WEAPON_TIER_DROP, lo = beatQuestRankDropLo(chapter), early = beatQuestRankEarlyOf(chapter, no, spot);
  const weights = (early || T)[boss ? 'boss' : 'w'];
  const slot = beatQuestWeaponPickW(weights.map((w, i) => ({ v: i, w })), rnd);
  const top = Math.floor(Number(cap)) || 0;
  // 回廊で章の抽選範囲が上限を越えたら、通常3枠を上限の直下3段へ戻す。
  // 上限段になるのは希少な2枠だけ(通常2%・ボス4%)。乱数は引き直さない。
  if (top > 0 && lo + weights.length - 1 > top) return Math.max(1, Math.min(T.top, top - T.width + Math.min(slot, T.width)));
  return Math.min(T.top, lo + slot);
};
// ── ビートクエストの無限回廊(いま準備中・窓口 12/15 Q3: 式だけ入れて、回廊を作るときに使う) ──
//   深さ d の階 = 物語の第 d 話と同じ強さの敵(深いほど強い・上限なし)。落ちる装備ランクは深さの章(10階ごと)の幅で、上限は「クリアした章の上限 + 2」(ⅩⅣまで)
const BEAT_QUEST_CORRIDOR = Object.freeze({ floorsPerChapter: 10, capPlus: 2 });
const beatQuestCorridorChapter = (depth) => 1 + Math.floor((Math.max(1, Math.floor(Number(depth)) || 1) - 1) / BEAT_QUEST_CORRIDOR.floorsPerChapter);
const beatQuestCorridorTierCap = (cleared) => { const c = Math.max(0, Math.floor(Number(cleared)) || 0); return Math.min(BEAT_QUEST_WEAPON_TIER_DROP.top, (c ? beatQuestRankDropHi(c) : 0) + BEAT_QUEST_CORRIDOR.capPlus); };
const beatQuestCorridorFoeK = (depth) => 0.45 + 0.055 * (Math.max(1, Math.floor(Number(depth)) || 1) - 1);
// 候補の印(run.drop に入る字。装備の土台の id と混ざらないよう w: で始める)。w:種族:形:レア度[:添えの技][:t段]。
//   戦いの状態は保存しないので、この字も保存されない(持ち物へ入るのは beatQuestWeaponFromDrop で作った1本だけ)
const BEAT_QUEST_WEAPON_DROP_RE = /^w:([A-Za-z0-9_]{1,30}):([a-z]{1,12}):(N|U|R|L)(?::([a-z]{1,8}))?(?::t(\d{1,2}))?$/;
const beatQuestWeaponDropOf = (id) => {
  const m = typeof id === 'string' ? BEAT_QUEST_WEAPON_DROP_RE.exec(id) : null; if (!m) return null;
  const [, sp, form, rarity, x, t] = m;
  if (!BEAT_QUEST_WEAPON_FORM_BY_ID[form] || !beatQuestWeaponNamesOf(sp)) return null;
  if (x && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[x]) return null;
  // 段が無い印は1段目(r1215-010 の前の形)
  return { sp, form, rarity, x: x || '', tier: beatQuestWeaponTierClamp(form, t || 1) };
};
const beatQuestIsWeaponDrop = (id) => !!beatQuestWeaponDropOf(id);
// 倒した敵(foe.kind)の種類で割合とレア度を決め、血統は全部の子からランダムに1本。落ちなければ ''
// weekFirst … 今週のボスを、その週に初めて倒した時(設計 §4「週の初めて倒した時にエピック以上が確定」)。レア度の下限をエピック(R)に上げる
const BEAT_QUEST_WEAPON_WEEK_FIRST_MIN = 'R';
// chapter … この遠征の章(物語の話・修行の場はその章・今週のボスは進んでいる章)。段は章の幅から(beatQuestWeaponRollTier)
//   cap … 段の上限(無限回廊の「クリアした章の上限 + 2段」・物語は無し)
//   形はその子の形の表から(r1215-010 ①)。手下・エリートの「よく出る・ふつうの形だけ」は、その子の形に当たる物があるときだけ絞る
const beatQuestWeaponDropRoll = ({ foe, won, weekFirst = false, chapter = 1, cap = 0 }, rnd = Math.random) => {
  const D = foe && BEAT_QUEST_WEAPON_DROP[foe.kind];
  const sps = beatQuestWeaponSpecies();
  if (!won || !D || !sps.length) return '';
  if (D.rate < 1 && rnd() >= D.rate) return '';
  const sp = sps[Math.floor(rnd() * sps.length) % sps.length];
  const first = !!weekFirst && foe.kind === 'boss';
  const mine = beatQuestWeaponFormsOf(sp), narrow = D.forms ? mine.filter((id) => D.forms.includes(BEAT_QUEST_WEAPON_FORM_BY_ID[id].freq)) : mine;
  const pool = narrow.length ? narrow : mine;
  const form = beatQuestWeaponPickW(pool.map((id) => ({ v: id, w: BEAT_QUEST_WEAPON_FREQ_W[BEAT_QUEST_WEAPON_FORM_BY_ID[id].freq] })), rnd);
  const rarity = beatQuestWeaponRollRarity(rnd, first ? BEAT_QUEST_WEAPON_WEEK_FIRST_MIN : D.min);
  const x = BEAT_QUEST_WEAPON_RARITY[rarity].slots.includes('x') ? BEAT_QUEST_WEAPON_EXTRAS[Math.floor(rnd() * BEAT_QUEST_WEAPON_EXTRAS.length) % BEAT_QUEST_WEAPON_EXTRAS.length].id : '';
  // 回廊は形ごとの最終段も抽選前に上限へ反映し、最後の丸めで最終段に集中させない。
  const ceiling = cap > 0 ? Math.min(cap, beatQuestWeaponTierMax(form)) : 0;
  const tier = beatQuestWeaponTierClamp(form, beatQuestWeaponRollTier({ chapter, boss: foe.kind === 'boss', cap: ceiling }, rnd));
  return `w:${sp}:${form}:${rarity}${x ? `:${x}` : ''}:t${tier}`;
};
// 候補の印から1本を作る(札に出した技と同じ物ができる)。uid が無ければ見せるだけの1本
const beatQuestWeaponFromDrop = (id, uid = 'drop') => {
  const d = beatQuestWeaponDropOf(id); if (!d) return null;
  const w = beatQuestWeaponMake({ uid, sp: d.sp, form: d.form, rarity: d.rarity, tier: d.tier }, () => 0); if (!w) return null;
  return d.x ? { ...w, techs: w.techs.map((t) => (t.slot === 'x' ? { ...t, id: d.x } : t)) } : w;
};

// ── 保存の形の正規化(§10・読み書きは段3)。壊れた1品は読まない(ほかは残す)。数は型を確かめてから使う ──
const beatQuestWeaponNum = (v, lo, hi, d) => (Number.isFinite(Number(v)) && v !== null && v !== '' && typeof v !== 'boolean' ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : d);
const beatQuestNormalizeWeapon = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const uid = typeof raw.uid === 'string' && /^[\w-]{1,40}$/.test(raw.uid) ? raw.uid : null;
  const sp = typeof raw.sp === 'string' && beatQuestWeaponNamesOf(raw.sp) ? raw.sp : null;
  const form = typeof raw.form === 'string' && BEAT_QUEST_WEAPON_FORM_BY_ID[raw.form] ? raw.form : null;
  const rarity = typeof raw.rarity === 'string' && BEAT_QUEST_WEAPON_RARITY[raw.rarity] ? raw.rarity : null;
  if (!uid || !sp || !form || !rarity) return null;
  // 段(r1215-010 で足した項目)。無い・壊れている武器は1段目。強化はその段の上限まで(上は上限へ下げて読む)
  const tier = beatQuestWeaponTierClamp(form, beatQuestWeaponNum(raw.tier, 1, 99, 1));
  const w = { uid, sp, form, rarity, tier, plus: beatQuestWeaponNum(raw.plus, 0, beatQuestWeaponPlusMax(tier), 0), star: beatQuestWeaponNum(raw.star, 1, 3, 1),
    insc: Array.isArray(raw.insc) ? (typeof beatQuestNormalizeInsc === 'function' ? beatQuestNormalizeInsc(raw.insc) : []) : [], lock: raw.lock === true, isNew: raw.isNew === true, techs: [] };
  // 枠: レア度の枠 + 改造で付け足した枠(③④・ふつうは2回・レアは1回まで)。同じ枠は1つ
  const R = BEAT_QUEST_WEAPON_RARITY[rarity], seen = new Set();
  const allowed = new Set([...R.slots, ...(R.add >= 1 ? ['x'] : []), ...(R.add >= 2 ? ['f'] : [])]);
  for (const t of Array.isArray(raw.techs) ? raw.techs : []) {
    if (!t || typeof t !== 'object' || !allowed.has(t.slot) || seen.has(t.slot)) continue;
    if (t.slot === 'x' && !BEAT_QUEST_WEAPON_EXTRA_BY_ID[t.id]) continue;
    seen.add(t.slot);
    if (t.slot === 'f' || t.slot === 'x') { const lv = beatQuestWeaponNum(t.lv, 0, BEAT_QUEST_WEAPON_ROLE_LV_MAX, 0); w.techs.push({ slot: t.slot, ...(t.slot === 'x' ? { id: t.id } : {}), lv, mastery: lv >= BEAT_QUEST_WEAPON_ROLE_LV_MAX ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0) }); continue; }
    // 段の幅は今の段の式(r1215-012)。前の式の方が上限が高い今の武器は、その上限まで保存の段のまま読む(弱くしない・それより上へは育たない)
    const lo = Math.min(beatQuestWeaponStartStage(form, rarity, t.slot, tier), beatQuestWeaponNum(t.stage, 1, 9, 9)), cap = Math.max(beatQuestWeaponCapStage(w, t.slot), beatQuestWeaponCapStageOld(w, t.slot));
    const stage = Math.max(lo, Math.min(cap, beatQuestWeaponNum(t.stage, 1, 9, lo)));
    const pick = Math.max(lo, Math.min(stage, beatQuestWeaponNum(t.pick, 1, 9, stage)));
    w.techs.push({ slot: t.slot, stage, pick, mastery: stage >= cap ? 0 : beatQuestWeaponNum(t.mastery, 0, 9999, 0) });
  }
  // 流れの2つ(①②)は武器の芯。無ければ始まりの段で補う(伝説の技も同じ)
  for (const slot of R.slots) if (!seen.has(slot) && slot !== 'f' && slot !== 'x') { const s = beatQuestWeaponStartStage(form, rarity, slot, tier); w.techs.push({ slot, stage: s, pick: s, mastery: 0 }); }
  w.techs.sort((a, b) => BEAT_QUEST_WEAPON_SLOTS.indexOf(a.slot) - BEAT_QUEST_WEAPON_SLOTS.indexOf(b.slot));
  return w;
};
// 今の武器の枠の物(木の剣など)を「ふつうの武器」として持つときの熟練(§6)。どの子も持てる・①通常の流れ 段1〜2 で始まり、進化で段3まで
const BEAT_QUEST_PLAIN_WEAPON = Object.freeze({ start: 1, cap: 3 });
const beatQuestNormalizePlainMastery = (raw) => {
  const stage = beatQuestWeaponNum(raw && raw.stage, BEAT_QUEST_PLAIN_WEAPON.start, BEAT_QUEST_PLAIN_WEAPON.cap, BEAT_QUEST_PLAIN_WEAPON.start);
  return { stage, pick: Math.max(1, Math.min(stage, beatQuestWeaponNum(raw && raw.pick, 1, 9, stage))), mastery: stage >= BEAT_QUEST_PLAIN_WEAPON.cap ? 0 : beatQuestWeaponNum(raw && raw.mastery, 0, 9999, 0) };
};
const beatQuestNormalizeWeapons = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = [], seen = new Set();
  for (const x of Array.isArray(src.items) ? src.items : []) { const w = beatQuestNormalizeWeapon(x); if (w && !seen.has(w.uid) && items.length < BEAT_QUEST_WEAPON_READ_MAX) { seen.add(w.uid); items.push(w); } }
  // 技の譜(分解で出る・入れ替えの素材 §5): { 形の id か添えの技の id: 数 }
  const scores = {};
  if (src.scores && typeof src.scores === 'object') for (const [k, v] of Object.entries(src.scores)) if ((BEAT_QUEST_WEAPON_FORM_BY_ID[k] || BEAT_QUEST_WEAPON_EXTRA_BY_ID[k]) && beatQuestWeaponNum(v, 0, 9999, 0) > 0) scores[k] = beatQuestWeaponNum(v, 0, 9999, 0);
  // ふつうの武器の熟練: { 今の装備の uid: { stage, pick, mastery } }
  const plain = {};
  if (src.plain && typeof src.plain === 'object') for (const [k, v] of Object.entries(src.plain)) if (/^[\w-]{1,40}$/.test(k) && v && typeof v === 'object') plain[k] = beatQuestNormalizePlainMastery(v);
  return { v: 1, items, scores, plain };
};
// 隊員ごとの持っている専用武器 { 隊員の鍵: 武器の uid }。持ち物に無い uid・その子が持てない武器は読まない(今の装備の武器の枠へ戻る)
//   spOf … 隊員の鍵から種族を引く関数(育てたマスモンの鍵 m:〜 は種族が字に入っていないので、呼ぶ側が渡す)
const beatQuestNormalizeWield = (raw, weapons, spOf = null) => {
  const out = {}; if (!raw || typeof raw !== 'object') return out;
  const byUid = new Map(((weapons && weapons.items) || []).map((w) => [w.uid, w]));
  for (const [k, uid] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || typeof uid !== 'string') continue;
    const w = byUid.get(uid); if (!w) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    if (sp && sp !== w.sp) continue;
    out[k] = uid;
  }
  // 同じ1本を2体で持たない(先の鍵を残す)
  const used = new Set(); for (const k of Object.keys(out)) { if (used.has(out[k])) delete out[k]; else used.add(out[k]); }
  return out;
};
// その隊員がいま持っている専用武器(無ければ null)
const beatQuestWieldOf = (wield, weapons, memberKey, sp) => {
  const uid = wield && typeof wield === 'object' ? wield[memberKey] : null; if (!uid) return null;
  const w = ((weapons && weapons.items) || []).find((x) => x.uid === uid) || null;
  return w && (!sp || w.sp === sp) ? w : null;
};

// ── サブ武器(社長 12/14 案A・LEVEL-AND-TECH-PLAN.md §16-3) ──
// メインの1本のほかに3本まで。サブ1本につき、その武器の ①通常 か ②固有 のどちらか選んだ方のわざを1つ(威力はメインと同じ)。
// 社長 12/14「サブのわざの威力は変えずに、装備したときのステータスへの影響を変えたほうが良さそう」: 差はステータスの上乗せで付ける。
// サブ1本の数字(攻撃・あとで足す体力や刻印の数字も)は、その武器の数字の 30% だけ効く(stat)。熟練はサブで使ったわざにもたまる(わざの id がメインと同じ形なので段3の書き方がそのまま効く)。
// 新しいキー(読み書きは段3から): mh_beat_quest_open_wield_sub_v2 { 隊員の鍵: [{ u: 武器の uid, s: 'n'|'u' }] }。メインの持ち方 mh_beat_quest_open_wield_v2 は変えない
const BEAT_QUEST_WIELD_SUB_KEY = 'mh_beat_quest_open_wield_sub_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
// 枠はレベルで開く(r1215-013・社長 12/15「レベルで3枠まで増やす」): 初め0枠 → lv の Lv で1枠ずつ(1枠目は第1章のうち・推奨Lv は第n話で Lv n)。
//   Lv の数字は測る道具で決めた(tools/mode/beat-quest-run-length.js --story の「サブ1本」の列・PLAN.md §13)
//   保存(mh_beat_quest_open_wield_sub_v2)は枠より多く付けていても消さない。並びの先から枠の数だけ効き、残りは枠が開くまで付けたまま効かない
const BEAT_QUEST_SUB = Object.freeze({ max: 3, stat: 0.3, slots: Object.freeze(['n', 'u']), lv: Object.freeze([5, 15, 25]) });
// その Lv で開いているサブの枠の数(0〜3)
const beatQuestSubSlots = (lv) => { const v = Number(lv); const l = Number.isFinite(v) ? v : 1; return BEAT_QUEST_SUB.lv.filter((x) => l >= x).length; };
// 持ち物に無い・その子が持てない・メインと同じ・ほかの子が持っている武器は読まない。並びは先の物を残す
const beatQuestNormalizeWieldSub = (raw, weapons, wield = {}, spOf = null) => {
  const out = {}; if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const byUid = new Map(((weapons && weapons.items) || []).map((w) => [w.uid, w]));
  const used = new Set(Object.values(wield && typeof wield === 'object' ? wield : {}).filter((u) => typeof u === 'string'));
  for (const [k, list] of Object.entries(raw)) {
    if (typeof k !== 'string' || !k || k.length > 70 || !Array.isArray(list)) continue;
    const sp = typeof spOf === 'function' ? spOf(k) : null;
    const main = wield && typeof wield[k] === 'string' ? byUid.get(wield[k]) : null;
    const mine = [];
    for (const x of list) {
      if (mine.length >= BEAT_QUEST_SUB.max || !x || typeof x !== 'object' || typeof x.u !== 'string') continue;
      const w = byUid.get(x.u); if (!w || used.has(w.uid)) continue;
      if ((sp && sp !== w.sp) || (main && main.sp !== w.sp)) continue;
      used.add(w.uid); mine.push({ u: w.uid, s: BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n' });
    }
    if (mine.length) out[k] = mine;
  }
  return out;
};
// その隊員のサブ武器 [{ w, s }](持ち物に無い物・ほかの種族の物は飛ばす)
//   lv … その子の Lv。渡すと開いた枠の数だけ(並びの先から)。渡さないときは3本(付けている物を全部見せる所・検査)。戦いと数字の窓は必ず渡す
const beatQuestSubOf = (sub, weapons, memberKey, sp, lv) => {
  const list = sub && typeof sub === 'object' && Array.isArray(sub[memberKey]) ? sub[memberKey] : [];
  const byUid = new Map(((weapons && weapons.items) || []).map((w) => [w.uid, w]));
  return list.slice(0, lv === undefined ? BEAT_QUEST_SUB.max : beatQuestSubSlots(lv)).map((x) => ({ w: x && byUid.get(x.u), s: x && BEAT_QUEST_SUB.slots.includes(x.s) ? x.s : 'n' })).filter((x) => x.w && (!sp || x.w.sp === sp));
};
// サブのわざ(sub の印だけ)。威力・譜面の段・ガッツはメインで持つときと同じ(強いわざは難しいまま)
// 保存の s('n'|'u')は「何番目を選ぶか」の意味だけにする(使える技は1本1つ・伝説だけ2つ)。②は伝説の2つ目。それ以外はどちらでも1つ目
const beatQuestSubTech = (w, s) => {
  const list = beatQuestWeaponActiveTechs(w);
  const t = (s === 'u' ? list[1] : null) || list[0];
  return t ? { ...t, sub: true } : null;
};
// サブの数字の上乗せ { atk, … }(その武器の数字 × 30% の合計)。メインと同じ系統として装備の上限の中に入る
//   足すのは足し算の数字(BEAT_QUEST_FX_SUM_KEYS)だけ。有る/無しの印(gamble・healer・chain など)は 30% にしない(ミハリ 12/14 の気がかり)
const beatQuestSubSumKey = (k) => (typeof BEAT_QUEST_FX_SUM_KEYS !== 'undefined' ? BEAT_QUEST_FX_SUM_KEYS.includes(k) : ['atk', 'hp', 'guardUp', 'atkFlat', 'hpFlat', 'defFlat'].includes(k));
const beatQuestSubFx = (subs) => {
  const out = {};
  for (const x of subs) for (const [k, v] of Object.entries(beatQuestWeaponFx(x.w))) if (Number.isFinite(v) && beatQuestSubSumKey(k)) out[k] = (out[k] || 0) + v * BEAT_QUEST_SUB.stat;
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 1000) / 1000;
  return out;
};
// 専用武器の状態 { weapons, wield, wsub, wkeep, wok }(BEAT_QUEST_STORE が読む・段3から書く)。隊員の鍵から種族を引けない子は種族を確かめない
//   wkeep … 保存にあるが今は読めない武器(先の版で増えた種族など)。書くときは後ろへそのまま戻す(消さない)
//   wok … 3つのキーがどれも「無い」か「物の形」で読めたか。false のときは書かない(読めない時に既定値で上書きしない・ミハリ 12/14)
const beatQuestWeaponState = (wRaw, wieldRaw, subRaw, party, readOk = true) => {
  const weapons = beatQuestNormalizeWeapons(wRaw);
  const members = party && Array.isArray(party.members) ? party.members : [];
  const spOf = (k) => { const m = members.find((x) => beatQuestMemberKey(x) === k); return m ? m.sp : null; };
  const wield = beatQuestNormalizeWield(wieldRaw, weapons, spOf);
  const got = new Set(weapons.items.map((w) => w.uid));
  const wkeep = wRaw && Array.isArray(wRaw.items) ? wRaw.items.filter((x) => x && typeof x === 'object' && !(typeof x.uid === 'string' && got.has(x.uid))) : [];
  const shape = (v) => v === null || v === undefined || (typeof v === 'object' && !Array.isArray(v));
  const wok = readOk === true && shape(wRaw) && shape(wieldRaw) && shape(subRaw) && !(wRaw && wRaw.items !== undefined && !Array.isArray(wRaw.items));
  return { weapons, wield, wsub: beatQuestNormalizeWieldSub(subRaw, weapons, wield, spOf), wkeep, wok };
};
// 保存に書く武器の形(読めなかった物を後ろへ戻す)
const beatQuestWeaponsForSave = (weapons, wkeep) => ({ ...weapons, items: [...((weapons && weapons.items) || []), ...(Array.isArray(wkeep) ? wkeep : [])] });
// 持たせる(メイン)。uid が null なら外す。同じ1本をほかの子のメイン・サブから外す
const beatQuestWieldApply = (wield, sub, key, uid) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => k !== key && u !== uid));
  if (uid) nw[key] = uid;
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) { const l = (list || []).filter((x) => x && x.u !== uid); if (l.length) ns[k] = l; }
  return { wield: nw, sub: ns };
};
// サブの i 本目を替える(uid が null なら外す)。s … 'n' | 'u'(①か②)。ほかの子のメイン・サブからは外す
const beatQuestSubApply = (wield, sub, key, i, uid, s) => {
  const nw = Object.fromEntries(Object.entries(wield || {}).filter(([k, u]) => !(uid && u === uid && k !== key)));
  if (uid && nw[key] === uid) return null; // メインと同じ1本はサブにしない
  const ns = {};
  for (const [k, list] of Object.entries(sub || {})) { const l = (list || []).filter((x) => x && !(uid && x.u === uid && !(k === key))); if (l.length) ns[k] = l; }
  const mine = [...(ns[key] || [])];
  const idx = Math.max(0, Math.min(BEAT_QUEST_SUB.max - 1, Math.floor(Number(i)) || 0));
  const flow = BEAT_QUEST_SUB.slots.includes(s) ? s : 'n';
  const j = uid ? mine.findIndex((x) => x.u === uid) : -1;
  if (j >= 0) mine[j] = { u: uid, s: flow }; // もう持っている1本は、その場所のまま(①②の切り替え)
  else if (uid) { if (idx < mine.length) mine[idx] = { u: uid, s: flow }; else mine.push({ u: uid, s: flow }); } else mine.splice(idx, 1);
  if (mine.length) ns[key] = mine.slice(0, BEAT_QUEST_SUB.max); else delete ns[key];
  return { wield: nw, sub: ns };
};
// 戦いの記録(新しく足された分)から熟練を足す。返すのは新しい武器の持ち物と、段が上がった技 [{ uid, slot, from, to }]
//   記録の id が wq:<uid>:<枠> の味方の手だけ。成績は rate(%)・フルコンボは full
const beatQuestWeaponsAddFromLog = (weapons, logs) => {
  let items = (weapons && weapons.items) || []; const ups = [];
  for (const x of Array.isArray(logs) ? logs : []) {
    if (!x || (x.k !== 'ally' && x.k !== 'heal') || typeof x.id !== 'string') continue; // 支援・回復のわざ(k: 'heal')も熟練がたまる
    const mm = BEAT_QUEST_WEAPON_TECH_RE.exec(x.id); if (!mm) continue;
    const gain = beatQuestMasteryGain((Number(x.rate) || 0) / 100, x.full === true); if (!gain) continue;
    const i = items.findIndex((w) => w.uid === mm[1]); if (i < 0) continue;
    const r = beatQuestWeaponAddMastery(items[i], mm[2], gain);
    if (r.weapon !== items[i]) { items = items.map((w, j) => (j === i ? r.weapon : w)); if (r.up) ups.push({ uid: mm[1], ...r.up }); }
  }
  return { weapons: items === ((weapons && weapons.items) || []) ? weapons : { ...weapons, items }, ups };
};
