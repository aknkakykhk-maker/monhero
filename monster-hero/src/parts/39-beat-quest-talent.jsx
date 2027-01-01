// ── ビートクエスト: 節目の能力・ボス専用武器・武器の刻印(社長 12/24・台帳 r1223-399〜402。設計 docs/progress/beat-quest-talent-2026-12-24/) ──
// 数字はこのファイルの表だけから読む。ここは計算と保存の形だけ(画面・読み書きは持たない)。
//   戦い(39-beat-quest-arm.jsx・ex.jsx・turn.jsx)は、equip.talent を渡した時だけここを呼ぶ。渡すのは武器の刻印の印(BEAT_QUEST_AI_ON)が入の時だけ。切の間、遊びは変わらない。
//   equip.talent = { perks: beatQuestPerksOf(farm) }。刻印(insc)と専用武器(uniq)は、装備している武器の1本ずつから読む
// 状態: 隊員 m.tl { fx 部品の並び・main メイン武器の技・uq 専用武器・数えている物 }/ 戦い st.tl { next 次に動く仲間へ・last 直前の武器の技・run 続けた数・roots・all・veil }
//
// 部品 fx の1つ = [種類, 数字…]
//   いつもの入れ物: gain EXゲージのたまる量 / start 始めのゲージ / tough 受けるダメージ(自分) / heal 自分の回復の量
//   up [条件, 割合, (回数の上限)] 攻撃の上乗せ・crit [条件, 点] クリティカル率・bolt [条件, 割合] 追い打ち。条件の中身は beatQuestTalentHit の cond
//   subFx サブ武器の効果 / subGain サブ武器の技の時のゲージ / endure 1戦に1回耐えて残るライフ / restHeal ためるで回復 / ear 成績60〜79%の効果を80%と同じに / encore EXの後に残るゲージ / exHit 自分のEXの一撃
//   teamTough 全員の受けるダメージ / dodge 始めにかわす回数 / pay 技のたびに払うライフ / foeSoft 弱体中の敵の攻撃 / nurse ラウンドの終わりに1番弱い1体を回復 / long 自分のかける強化が長い / linger 自分のかける弱体が長い(1戦に1回)
//   veil 回復の技の後、次の敵の番だけ全員の受けるダメージ / free 3回目の技がガッツなし・上乗せ / supGuts・supGauge 回復か強化の技で仲間へ / supHeal 強化の技で全員回復 / ear80 防ぐ番60%以上で全員回復
//   box 攻撃・ガッツ・ライフが順番に / shield 始めの守り / tails [回, 威力] 隊の技が何回目かに狐火 / ferry 次に動く仲間の攻撃
//   刻印だけ: gutsStart 始めのガッツ / gutsCap ガッツの上限 / gutsRound・lifeRound ラウンドの終わりに戻る割合(39-beat-quest-arm.jsx の beatQuestArmKeep) / thrift 武器の技のガッツ消費 / drink 与えたダメージで回復 / ward 自分だけの始めの守り / swift 素早さ
//   専用武器: eat 残りガッツを食べる / spill・pudding あふれた回復の守り / root 防御ダウンが深くなる / tailwind 次の仲間 / coverUp かばった後 / replay 直前の武器の効果 / echoNext 次の仲間の追い打ち / store・uguts 使わない番にためる・ガッツ / cheer 続けた数 / third 3回目
const beatQuestPerkRow = (name, way, say, fx) => Object.freeze({ name, way, say, fx: Object.freeze(fx.map(Object.freeze)) });
const beatQuestUniqueRow = (ep, form, name, say, fx) => Object.freeze({ ep, form, name, say, fx: Object.freeze(fx.map(Object.freeze)) });
// 刻印・アクセ・能力を合わせた上限(1体)
const BEAT_QUEST_TALENT_CAPS = Object.freeze({ up: 0.5, gain: 0.35, start: 18, tough: 0.15, heal: 0.4, crit: 60 });
// Ⅱ … 同じ能力を2つの節目で選んだ時、効き目の数字がこの倍になる(条件と回数の上限は変わらない)
const BEAT_QUEST_PERK_RULE = Object.freeze({ two: 1.5, redo: 20, freeChapter: 1 }); // redo … 第2章からの選び直しのかけら(r1223-402)
// 共通のアビリティ16種。way … 向き。効果の文の形は「条件:効果 数値」。2つある時は「・」でつなぐ。上限のある物は(最大 +◯%)
//   weakAny … 武器の弱体か、EX の「受けるダメージ+」「攻撃−」のどれか
const BEAT_QUEST_PERKS = Object.freeze({
  sub_stage: beatQuestPerkRow('二の太刀', 'サブ', 'サブ武器の技：ダメージ +18%', [['up', 'sub', 0.18]]),
  swap_beat: beatQuestPerkRow('持ちかえの拍子', 'サブ', '前の番と別の武器の技：ダメージ +10%', [['up', 'swap', 0.1]]),
  sub_craft: beatQuestPerkRow('名脇役', 'サブ', 'サブ武器の技：回復・強化・弱体の効果 +25%', [['subFx', 0.25]]),
  sub_light: beatQuestPerkRow('高まる伴奏', 'サブ', 'サブ武器の技：EXゲージ獲得 +18%', [['subGain', 0.18]]),
  quartet: beatQuestPerkRow('四重奏', 'サブ', '使った武器1種類ごと：ダメージ +4%(最大 +16%)', [['up', 'kinds', 0.04, 4]]),
  solo: beatQuestPerkRow('一本気', 'メイン', 'メイン武器の技：ダメージ +24%', [['up', 'main', 0.24]]),
  opening: beatQuestPerkRow('開幕のファンファーレ', 'メイン', '戦いの最初の攻撃：ダメージ +35%', [['up', 'opener', 0.35]]),
  heartbeat: beatQuestPerkRow('高鳴る鼓動', 'EX', 'EXゲージ獲得 +10%', [['gain', 0.1]]),
  prelude: beatQuestPerkRow('前奏のたくわえ', 'EX', '戦いの開始時：EXゲージ +10', [['start', 10]]),
  encore: beatQuestPerkRow('鳴りやまぬアンコール', 'EX', 'EXの後：EXゲージ +25', [['encore', 25]]),
  cloak: beatQuestPerkRow('旅人の外套', '守り', '被ダメージ −12%', [['tough', 0.12]]),
  last_note: beatQuestPerkRow('不屈', '守り', 'ライフが0になる攻撃：ライフ20%で耐える(1戦に1回)', [['endure', 0.2]]),
  breath: beatQuestPerkRow('深いひと呼吸', '守り', '「ガッツをためる」：ライフ15%回復・次の技のダメージ +20%', [['restHeal', 0.15], ['up', 'rested', 0.2]]),
  parry: beatQuestPerkRow('返しの一拍', '演奏', '防御の成績80%以上：次の技のダメージ +15%', [['up', 'parry', 0.15]]),
  ear: beatQuestPerkRow('慣れた手つき', '演奏', '成績60〜79%：技の効果が成績80%と同じ', [['ear', 1]]),
  dawn: beatQuestPerkRow('夜明け前の底力', '演奏', 'ライフ50%以下：ダメージ +25%', [['up', 'low', 0.25]]),
});
// 固有アビリティ31種(1体に1つ・Lv10 と Lv30 に並ぶ)
const BEAT_QUEST_PERK_OWN = Object.freeze({
  Mocchi: beatQuestPerkRow('力もち', '固有', 'ガッツ60以上：ダメージ +18%', [['up', 'rich', 0.18]]),
  KenshiMocchi: beatQuestPerkRow('抜きどころ', '固有', 'サブ武器の技：クリティカル率 +30', [['crit', 'sub', 30]]),
  Mitarashi: beatQuestPerkRow('売られた火花', '固有', '被弾直後の技：ダメージ +20%', [['up', 'hurt', 0.2]]),
  Tiger: beatQuestPerkRow('孤高の稲光', '固有', 'ラウンドの1手目：雷の追い打ち 12%', [['bolt', 'first', 0.12]]),
  Ham: beatQuestPerkRow('計算どおりの連打', '固有', '技の連続使用ごと：ダメージ +5%(最大 +15%)', [['up', 'streak', 0.05, 3]]),
  Suezo: beatQuestPerkRow('見抜く目', '固有', '敵が弱体中：ダメージ +20%', [['up', 'weakAny', 0.2]]),
  Golem: beatQuestPerkRow('大地をゆらす拳', '固有', '消費ガッツ40以上の技：ダメージ +25%', [['up', 'big', 0.25]]),
  Pixie: beatQuestPerkRow('とっておきの気まぐれ', '固有', '自分のEXの一撃：ダメージ +45%', [['exHit', 0.45]]),
  Mia: beatQuestPerkRow('みんなのコーラス', '固有', '回復・強化の技：仲間のガッツとEXゲージ +5', [['supGuts', 5], ['supGauge', 5]]),
  Pandora: beatQuestPerkRow('ふたつの声', '固有', '攻撃と支援の技を交互に使用：ダメージ +18%', [['up', 'alt', 0.18]]),
  Monol: beatQuestPerkRow('語りつぐ石碑', '固有', '全員の被ダメージ −5%', [['teamTough', 0.05]]),
  Zan: beatQuestPerkRow('見なかった影', '固有', '戦いの開始時：攻撃を1回かわす', [['dodge', 1]]),
  Eiki: beatQuestPerkRow('散りぎわの一閃', '固有', '敵のライフ30%以下：ダメージ +25%', [['up', 'foeLow', 0.25]]),
  Ark: beatQuestPerkRow('刮目の序章', '固有', '自分に強化2つ以上：ダメージ +18%', [['up', 'buffs', 0.18]]),
  Iblis: beatQuestPerkRow('闇との契り', '固有', 'ダメージ +8%・技ごとにライフ2%消費', [['pay', 0.02], ['up', 'always', 0.08]]),
  Floriel: beatQuestPerkRow('つぼみの約束', '固有', '仲間の技1回ごと：次の自分の技のダメージ +5%(最大 +10%)', [['up', 'mates', 0.05, 2]]),
  Snegurochka: beatQuestPerkRow('氷晶のしらべ', '固有', '敵が弱体中：敵の攻撃 −8%', [['foeSoft', 0.08]]),
  Undine: beatQuestPerkRow('湖のよりそい', '固有', 'ラウンドの終了時：ライフが最も低い仲間を4%回復', [['nurse', 0.04]]),
  Yaobikuni: beatQuestPerkRow('三百年のゆとり', '固有', '自分の強化：1ラウンド延長・次の技のダメージ +15%', [['long', 99], ['up', 'afterBuff', 0.15]]),
  Yggdrasil: beatQuestPerkRow('ふた枝の子守歌', '固有', '回復の技の後：次の敵の番だけ全員の被ダメージ −20%', [['veil', 0.2]]),
  MelWhip: beatQuestPerkRow('おかわりの魔法', '固有', '3回目の技ごと：ガッツ消費0・ダメージ +25%', [['free', 0.25]]),
  Melody: beatQuestPerkRow('やさしいオルゴール', '固有', '強化の技：全員のライフ7%回復', [['supHeal', 0.07]]),
  Kuromy: beatQuestPerkRow('黒い音符のいたずら', '固有', '弱体の技の直後の技：ダメージ +25%', [['up', 'afterWeak', 0.25]]),
  Oboro: beatQuestPerkRow('夜ふけの聞き役', '固有', '防御の成績60%以上：全員のライフ3%回復', [['ear80', 0.03]]),
  Plant: beatQuestPerkRow('ふかぶか大根っこ', '固有', 'ラウンド経過ごと：ダメージ +4%(最大 +16%)', [['up', 'round', 0.04, 4]]),
  Ghost: beatQuestPerkRow('たねなしの早がわり', '固有', '前の番と別の武器の技：クリティカル率 +30', [['crit', 'swap', 30]]),
  Spooky: beatQuestPerkRow('びっくり箱のカデンツ', '固有', '技ごとに順番：ダメージ +20%・ガッツ +10・ライフ8%回復', [['box', 0.2, 10, 0.08]]),
  Illumine: beatQuestPerkRow('無言の護衛', '固有', '仲間の被弾直後の技：ダメージ +15%', [['up', 'mateHurt', 0.15]]),
  Dreamy: beatQuestPerkRow('ひだまりの毛布', '固有', '戦いの開始時：全員にライフ12%分の守り', [['shield', 0.12]]),
  Kyubi: beatQuestPerkRow('九つめの狐火', '固有', '隊の技9回ごと：狐火の一撃(威力16)', [['tails', 9, 16]]),
  Orihime: beatQuestPerkRow('星をつなぐ舟', '固有', '次に動く仲間：ダメージ +10%', [['ferry', 0.1]]),
});
// 節目に並ぶ3つ
const BEAT_QUEST_PERK_STEPS = Object.freeze({
  5: Object.freeze(['sub_stage', 'heartbeat', 'cloak']),
  10: Object.freeze(['own', 'swap_beat', 'breath']),
  15: Object.freeze(['sub_craft', 'solo', 'last_note']),
  20: Object.freeze(['quartet', 'encore', 'parry']),
  25: Object.freeze(['sub_light', 'opening', 'ear']),
  30: Object.freeze(['own', 'prelude', 'dawn']),
  35: Object.freeze(['sub_stage', 'solo', 'cloak']),
  40: Object.freeze(['swap_beat', 'heartbeat', 'breath']),
  45: Object.freeze(['sub_craft', 'encore', 'parry']),
  50: Object.freeze(['quartet', 'opening', 'dawn']),
});
// ボス専用武器(エピック固定・1体に1本まで)。ep … 作れるようになる話
const BEAT_QUEST_UNIQUES = Object.freeze({
  u_spear: beatQuestUniqueRow(1, 'spear', 'まんぷく知らずの槍', '残ったガッツを全部食べ、10につきダメージ +25%(+100%まで)', [['eat', 0.25, 1]]),
  u_bell: beatQuestUniqueRow(2, 'bell', 'ぷるぷる鈴', 'あふれた回復が、ライフ25%までの守りになる。守りがある間はダメージ +10%', [['spill', 0.25], ['pudding', 0.1]]),
  u_axe: beatQuestUniqueRow(3, 'axe', '根しばりの戦斧', '防御ダウンの間、隊の攻撃が当たるたびに +6%ずつ深くなる(4回まで)', [['root', 0.06, 4]]),
  u_fan: beatQuestUniqueRow(4, 'fan', '追い風の大扇', '次に動く仲間は、技をガッツなしで撃てて、ダメージ +45%', [['tailwind', 1, 0.45]]),
  u_gauntlet: beatQuestUniqueRow(5, 'gauntlet', '迷路番の手甲', 'かばうたびに、次の自分の攻撃 +60%(3回まで)', [['coverUp', 0.6, 3]]),
  u_tome: beatQuestUniqueRow(6, 'tome', '消えない記録帳', '直前に仲間が使った武器の効果を、そっくりもう一度。自分の次の技も +35%', [['replay', 1], ['up', 'told', 0.35]]),
  u_stick: beatQuestUniqueRow(7, 'stick', 'こだまのばち', '次に動く仲間の攻撃がこだまして、50%の追い打ち', [['echoNext', 0.5]]),
  u_greatsword: beatQuestUniqueRow(8, 'greatsword', '歌をのむ大剣', '使わない番のたびに歌をのみ、ダメージ +75%(3回まで)。撃つと空になる。ガッツは −15', [['store', 0.75, 3], ['uguts', 15]]),
  u_baton: beatQuestUniqueRow(9, 'baton', '大歓声の指揮棒', '成績60%以上のたびに隊の攻撃 +3%(5回まで)。60%を切ると0に戻る', [['cheer', 0.03, 5]]),
  u_hammer: beatQuestUniqueRow(10, 'hammer', '大岩の大槌', 'ドン、ドドン。3回目の一撃は3倍で、防御ダウンも1ラウンド付く', [['third', 3, 0.2]]),
});
// 武器の刻印。v は 1 = 1%(はじまりは 1 = ゲージ1・長引くは回数)。lo〜hi … 1つの幅 / cap … 1体に合わせての上限。「身軽」の中身は r1223-401 で変えた
const BEAT_QUEST_ARM_INSC = Object.freeze({
  ring: Object.freeze({ name: 'ひびき', lo: 5, hi: 15, cap: 30, fx: (v) => ['gain', v / 100], say: (v) => `EXゲージ獲得 +${v}%` }),
  start: Object.freeze({ name: 'はじまり', lo: 3, hi: 8, cap: 16, fx: (v) => ['start', v], say: (v) => `初期EXゲージ +${v}` }),
  lead: Object.freeze({ name: '一番手', lo: 3, hi: 8, cap: 16, fx: (v) => ['up', 'first', v / 100], say: (v) => `1手目：ダメージ +${v}%` }),
  care: Object.freeze({ name: 'いたわり', lo: 5, hi: 15, cap: 30, fx: (v) => ['heal', v / 100], say: (v) => `回復量 +${v}%` }),
  chase: Object.freeze({ name: '追いうち', lo: 3, hi: 7, cap: 14, fx: (v) => ['up', 'chase', v / 100], say: (v) => `敵が弱体中：ダメージ +${v}%` }),
  brace: Object.freeze({ name: 'ふんばり', lo: 2, hi: 5, cap: 10, fx: (v) => ['tough', v / 100], say: (v) => `被ダメージ −${v}%` }),
  light: Object.freeze({ name: '身軽', lo: 3, hi: 6, cap: 12, fx: (v) => ['up', 'swap', v / 100], say: (v) => `前の番と別の武器の技：ダメージ +${v}%` }),
  // ガッツ(社長 r1226-613)
  ready: Object.freeze({ name: '気合い', lo: 5, hi: 15, cap: 30, fx: (v) => ['gutsStart', v], say: (v) => `初期ガッツ +${v}` }),
  vessel: Object.freeze({ name: '大きな器', lo: 5, hi: 15, cap: 30, fx: (v) => ['gutsCap', v], say: (v) => `最大ガッツ +${v}` }),
  pulse: Object.freeze({ name: '息づかい', lo: 1, hi: 3, cap: 6, fx: (v) => ['gutsRound', v / 100], say: (v) => `自動ガッツ回復 +${v}%（毎ラウンド）` }),
  thrift: Object.freeze({ name: '節約', lo: 3, hi: 8, cap: 15, fx: (v) => ['thrift', v / 100], say: (v) => `武器技の消費ガッツ −${v}%` }),
  // ライフ
  spring: Object.freeze({ name: '湧き水', lo: 1, hi: 2, cap: 4, fx: (v) => ['lifeRound', v / 100], say: (v) => `自動ライフ回復 +${v}%（毎ラウンド）` }),
  drink: Object.freeze({ name: '吸いとり', lo: 2, hi: 5, cap: 10, fx: (v) => ['drink', v / 100], say: (v) => `ライフ吸収 ${v}%` }),
  rest: Object.freeze({ name: 'ひと休み', lo: 4, hi: 10, cap: 20, fx: (v) => ['restHeal', v / 100], say: (v) => `「ガッツをためる」：ライフ${v}%回復` }),
  ward: Object.freeze({ name: '守りの衣', lo: 5, hi: 12, cap: 24, fx: (v) => ['ward', v / 100], say: (v) => `初期シールド：最大ライフの${v}%` }),
  // 攻め
  keen: Object.freeze({ name: '鋭さ', lo: 3, hi: 8, cap: 16, fx: (v) => ['crit', 'always', v], say: (v) => `クリティカル率 +${v}` }),
  pride: Object.freeze({ name: '余裕', lo: 3, hi: 7, cap: 14, fx: (v) => ['up', 'high', v / 100], say: (v) => `ライフ80%以上：ダメージ +${v}%` }),
  grit: Object.freeze({ name: '逆境', lo: 5, hi: 12, cap: 24, fx: (v) => ['up', 'low', v / 100], say: (v) => `ライフ50%以下：ダメージ +${v}%` }),
  finish: Object.freeze({ name: 'とどめ', lo: 5, hi: 12, cap: 24, fx: (v) => ['up', 'foeLow', v / 100], say: (v) => `敵のライフ30%以下：ダメージ +${v}%` }),
  dash: Object.freeze({ name: '先がけ', lo: 8, hi: 20, cap: 40, fx: (v) => ['up', 'opener', v / 100], say: (v) => `戦いで最初の技：ダメージ +${v}%` }),
  heavy: Object.freeze({ name: '大技', lo: 4, hi: 9, cap: 18, fx: (v) => ['up', 'big', v / 100], say: (v) => `消費ガッツ40以上の技：ダメージ +${v}%` }),
  flow: Object.freeze({ name: '連なり', lo: 1, hi: 3, cap: 5, fx: (v) => ['up', 'streak', v / 100, 3], say: (v) => `技の連続使用ごと：ダメージ +${v}%（最大3回）` }),
  // 受けて返す
  parry: Object.freeze({ name: '返し', lo: 5, hi: 12, cap: 24, fx: (v) => ['up', 'parry', v / 100], say: (v) => `防御の成績80%以上：次の技のダメージ +${v}%` }),
  payback: Object.freeze({ name: '仕返し', lo: 4, hi: 9, cap: 18, fx: (v) => ['up', 'hurt', v / 100], say: (v) => `被弾直後の技：ダメージ +${v}%` }),
  swift: Object.freeze({ name: '早足', lo: 1, hi: 4, cap: 8, fx: (v) => ['swift', v], say: (v) => `素早さ +${v}` }),
  linger: Object.freeze({ name: '長引く', lo: 1, hi: 1, cap: 1, only: 'L', fx: (v) => ['linger', v], say: () => '自分の弱体：1ラウンド延長（1戦1回）' }),
});
const BEAT_QUEST_ARM_INSC_MAX = 2; // 武器1本の枠
const beatQuestArmInscMax = (w) => BEAT_QUEST_ARM_INSC_MAX + (w && w.lb === true ? 1 : 0); // lb … パパス杉の丸太で枠を1つ増やした武器(39-beat-quest-hard.jsx)

// ── 能力の保存: mh_beat_quest_open_farm_v1 の perks { 隊員の鍵: { 節目のLv: 能力のid } }。固有アビリティは、どのモンスターも own ──
//   形が違う物・知らない id・並ばない id・Lv が足りない節目は、使わずに残す。書く時は選んだ1つだけを差し替える
const beatQuestPerkBox = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
// 共有のかけらを使う。能力はデータ1だけ以前の場所、2・3はそれぞれの記録で持つ。
const beatQuestPerkRaw = (farm) => farm && (Object.hasOwn(farm, 'slotPerks') ? farm.slotPerks : farm.raw && farm.raw.perks);
const beatQuestPerksOf = (farm) => { const p = beatQuestPerkRaw(farm); return beatQuestPerkBox(p) ? p : {}; };
const beatQuestPerkOf = (sp, id) => (id === 'own' ? (Object.hasOwn(BEAT_QUEST_PERK_OWN, sp) ? BEAT_QUEST_PERK_OWN[sp] : null) : typeof id === 'string' && Object.hasOwn(BEAT_QUEST_PERKS, id) ? BEAT_QUEST_PERKS[id] : null);
// そのモンスターが今使える能力: [{ step, id, two }]。two … 2つ目に選んだ物か
const beatQuestPerkList = (perks, key, sp, lv) => {
  const row = beatQuestPerkBox(perks) && Object.hasOwn(perks, key) && beatQuestPerkBox(perks[key]) ? perks[key] : {}, seen = new Set(), out = [];
  for (const [k, ids] of Object.entries(BEAT_QUEST_PERK_STEPS)) {
    const id = Object.hasOwn(row, k) ? row[k] : null; if (Number(k) > lv || !ids.includes(id) || !beatQuestPerkOf(sp, id)) continue;
    out.push({ step: Number(k), id, two: seen.has(id) }); seen.add(id);
  }
  return out;
};
// まだ選んでいない節目(下から)
const beatQuestPerkLeft = (perks, key, sp, lv) => { const done = beatQuestPerkList(perks, key, sp, lv).map((x) => x.step); return Object.keys(BEAT_QUEST_PERK_STEPS).map(Number).filter((k) => k <= lv && !done.includes(k)); };
// 能力の記録が読めるか。偽なら、画面は「アビリティの記録を読み込めません」と出す(黙って押せなくしない)
const beatQuestPerkReadable = (farm, key) => { const p = beatQuestPerkRaw(farm); return p === undefined || (beatQuestPerkBox(p) && (!Object.hasOwn(p, key) || beatQuestPerkBox(p[key]))); };
// 選ぶ・選び直す。chapter … 遊んでいる章(第1章の間は、選び直しも無料)。返すのは保存の1回分 { farm } か、できない時 null
//   BEAT_QUEST_STORE.update の中で、そのままの状態(beatQuestShardView を通さない物)を渡し、返った物をそのまま書く。かけらの分け方はこの中で済んでいるので、もう一度 beatQuestShardSplit を通さない(通すと、選んだ能力が捨てられる)
//   値段は画面から受け取らず、ここで今の状態から決める。同じ物をもう一度選んだ時と、戦いの途中は、何も起きない
const beatQuestPerkPick = (s, { key, sp, lv, step, id, chapter = 1 }) => {
  const raw = s.farm && s.farm.raw, ids = Object.hasOwn(BEAT_QUEST_PERK_STEPS, step) ? BEAT_QUEST_PERK_STEPS[step] : [];
  if (!s.farmOk || !raw || (s.battle && !s.battle.over) || typeof key !== 'string' || !key || key.length > 70 || !(step <= lv) || !ids.includes(id) || !beatQuestPerkOf(sp, id)) return null;
  const current = beatQuestPerkRaw(s.farm);
  if (current !== undefined && !beatQuestPerkBox(current)) return null;
  const all = current || {}, row = Object.hasOwn(all, key) ? all[key] : {}; if (!beatQuestPerkBox(row) || row[step] === id) return null;
  const cost = Object.hasOwn(row, step) && chapter > BEAT_QUEST_PERK_RULE.freeChapter ? BEAT_QUEST_PERK_RULE.redo : 0, farm = beatQuestShardPay(s, cost); if (!farm) return null;
  const perks = { ...all, [key]: { ...row, [step]: id } };
  return { farm: Object.hasOwn(s.farm, 'slotPerks') ? { ...farm, slotPerks: perks } : { ...farm, raw: { ...farm.raw, perks } } };
};

// ── 部品の並びを集める ──
// Ⅱ の分の足し算。up の回数の上限・狐火の回数は変えない。かわす回数は1回増える
const beatQuestPerkTwo = (fx) => fx.map((p) => p.map((v, i) => (!i || typeof v !== 'number' || (p[0] === 'up' && i === 3) || (p[0] === 'tails' && i === 1) || p[0] === 'long' ? v : p[0] === 'dodge' ? v + 1 : v * BEAT_QUEST_PERK_RULE.two)));
// 数の出し方(画面の文・技の札・戦いで同じ)。割合は小数1けたまで
const beatQuestPerkPct = (v) => `${Math.round(v * 1000) / 10}%`;
// 効果の文。two … 2つ目に選んだ時は「+18% → +27%」のように、1つ目だけの時と、合わせた後の本当の数(上限で止まる物は、止まった後の数)を並べる。条件の数(「：」の前)は変えない
const beatQuestPerkSay = (sp, id, two = false) => {
  const p = beatQuestPerkOf(sp, id); if (!p) return ''; if (!two) return p.say;
  const C = BEAT_QUEST_TALENT_CAPS, map = {}, cap = (k, v) => (Object.hasOwn(C, k) ? Math.min(C[k], v) : v);
  const put = (k, a, b) => { const pct = Math.abs(a) < 1; map[pct ? beatQuestPerkPct(a) : `${Math.round(a)}`] = pct ? beatQuestPerkPct(cap(k, b)) : `${Math.round(cap(k, b))}`; };
  p.fx.forEach((a) => { const b = beatQuestPerkTwo([a])[0]; a.forEach((v, i) => { if (i && typeof v === 'number' && b[i] !== v) put(a[0], v, b[i]); }); if (a[0] === 'up' && a[3]) put('up', a[2] * a[3], b[2] * b[3]); });
  const at = p.say.indexOf('：') + 1;
  return p.say.slice(0, at) + p.say.slice(at).replace(/([+−]?)(\d+(?:\.\d+)?%?)/g, (t, s, n) => (map[n] ? `${t}\u00a0→\u00a0${s}${map[n]}` : t)); // 矢印の所で行を折らない
};
const beatQuestPerkFx = (perks, key, sp, lv) => { const l = beatQuestPerkList(perks, key, sp, lv); return l.filter((x) => !x.two).flatMap(({ id }) => { const fx = beatQuestPerkOf(sp, id).fx; return l.some((x) => x.two && x.id === id) ? beatQuestPerkTwo(fx) : fx; }); };
// 武器1本の刻印のうち、使える物(知らない物・壊れた数は飛ばす・幅の外は幅の中へ)
const beatQuestArmInscOf = (w) => (w && Array.isArray(w.insc) ? w.insc : []).filter((x) => x && typeof x.id === 'string' && Object.hasOwn(BEAT_QUEST_ARM_INSC, x.id) && Number.isFinite(x.v) && (!BEAT_QUEST_ARM_INSC[x.id].only || BEAT_QUEST_ARM_INSC[x.id].only === w.rarity)).slice(0, beatQuestArmInscMax(w)).map(({ id, v }) => ({ id, v: Math.max(BEAT_QUEST_ARM_INSC[id].lo, Math.min(BEAT_QUEST_ARM_INSC[id].hi, Math.round(v))) }));
const beatQuestArmInscFx = (ws) => {
  const sum = {}; for (const w of ws) for (const { id, v } of beatQuestArmInscOf(w)) sum[id] = Math.min(BEAT_QUEST_ARM_INSC[id].cap, (sum[id] || 0) + v);
  return Object.entries(sum).map(([id, v]) => BEAT_QUEST_ARM_INSC[id].fx(v));
};
const beatQuestUniqueOf = (w) => (w && typeof w.uniq === 'string' && Object.hasOwn(BEAT_QUEST_UNIQUES, w.uniq) && BEAT_QUEST_UNIQUES[w.uniq].form === w.form ? BEAT_QUEST_UNIQUES[w.uniq] : null);
const beatQuestTalentSum = (fx, k) => fx.reduce((n, p) => n + (p[0] === k ? p[1] : 0), 0);
const beatQuestTalentPart = (fx, k) => (fx || []).find((p) => p[0] === k) || null;
const beatQuestTalentOwn = (m, k) => (m && m.tl ? beatQuestTalentSum(m.tl.fx, k) : 0);
// 立っている子の「全員の」部品を重ねて掛けた残り(5% と 5% なら 0.9025)
const beatQuestTalentTeam = (st, k) => st.members.reduce((n, m) => (m.hp > 0 ? n * (1 - beatQuestTalentOwn(m, k)) : n), 1);
const beatQuestTalentUp = (st) => st.members.filter((m) => m.hp > 0);
const beatQuestTalentHeal = (m, r) => { if (m.hp > 0 && r > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(m.hpMax * r * beatQuestItemsHealMul(m))); };
// 起きた事を、最後の記録に残す(画面はまだ読まない)
const beatQuestTalentNote = (st, ev) => { const l = st.log[st.log.length - 1]; if (l) l.tl = [...(l.tl || []), ev]; };

// 支える技(パンドラの「交互に」で数える)・弱体の技・強化の技・回復の技
const BEAT_QUEST_TALENT_SUPPORT = Object.freeze(['stick', 'bell', 'flute', 'fan', 'baton', 'tome', 'whip', 'staff', 'axe', 'hammer', 'sword', 'gauntlet']);
const BEAT_QUEST_TALENT_AIDS = Object.freeze(['teamGuts', 'atkUp', 'defUp', 'longBuff', 'cover', 'atkDown', 'defDown', 'elWeak', 'longWeak', 'stagger']);
const beatQuestTalentKind = (t) => {
  const R = beatQuestTechRole(t) || {}, any = (l) => l.some((k) => R[k]);
  const sup = beatQuestArmBySp(t) ? !!t.help || beatQuestArmHasFx(t, BEAT_QUEST_TALENT_AIDS) : BEAT_QUEST_TALENT_SUPPORT.includes(t && t.form); // 28体は、武器の種類でなく能力で見る
  return { sup, weak: any(BEAT_QUEST_ARM_WEAKS), buff: any(BEAT_QUEST_ARM_BUFFS), heal: any(['heal', 'regen']) };
};

// ── 戦いの流れからの呼び出し口(どれも st.tl がある時だけ呼ばれる) ──
const beatQuestTalentBegin = (st, party, equip) => {
  const perks = equip.talent.perks, C = BEAT_QUEST_TALENT_CAPS;
  const rows = st.members.map((m, i) => {
    const key = beatQuestMemberKey(party.members[i]), ws = beatQuestArmsOf(equip.armWield, equip.arms, key, equip.armSlots || 1), row = Object.hasOwn(equip.armWield || {}, key) ? equip.armWield[key] : [];
    const w = ws.find(beatQuestUniqueOf) || null; // 専用武器は1体に1本まで
    return { fx: [...beatQuestPerkFx(perks, key, m.sp, m.lv), ...beatQuestArmInscFx(ws), ...(w ? beatQuestUniqueOf(w).fx : [])], main: row[0] ? `wa:${row[0]}` : '', uq: w ? `wa:${w.uid}` : '' };
  });
  if (!rows.some((r) => r.fx.length)) return;
  st.tl = { next: null, last: null, run: 0, roots: 0, all: 0, veil: 0 };
  const shield = rows.reduce((n, r) => Math.max(n, beatQuestTalentSum(r.fx, 'shield')), 0);
  st.members.forEach((m, i) => {
    const r = rows[i], s = (k) => beatQuestTalentSum(r.fx, k);
    m.tl = { ...r, prev: '', kinds: [], acted: 0, streak: 0, parry: 0, hurt: 0, mate: 0, mates: 0, weak: 0, buff: 0, told: 0, sup: null, rest: 0, free: 0, box: 0, cover: 0, store: 0, third: 0, end: 0, linger: s('linger') };
    for (const t of Object.values(m.wt || {})) if (t.from === 'arm') { if (beatQuestTalentArmId(t) !== r.main && s('subFx')) t.fxUp *= 1 + s('subFx'); if (beatQuestTalentArmId(t) === r.uq && s('uguts')) t.guts = Math.max(5, t.guts - s('uguts')); if (s('thrift') && t.guts > 0) t.guts = Math.max(1, Math.round(t.guts * (1 - s('thrift')))); }
    if (s('swift') && Number.isFinite(m.speed)) m.speed += s('swift');
    if (!(m.hp > 0)) return;
    if (Number.isFinite(m.x)) m.x = Math.min(BEAT_QUEST_EX_RULE.max, m.x + Math.min(C.start, s('start')));
    if (s('dodge')) m.dodge = (Number(m.dodge) || 0) + s('dodge');
    { const own = Math.max(shield, s('ward')); if (own) m.sh = Math.max(Number(m.sh) || 0, Math.round(m.hpMax * own)); }
  });
};
// ゲージのたまる量に掛ける数。t … 自分の番の技(防ぐ番は無し)
// 伝説の2つ目の技も同じ武器。持ち替え・専用効果・メインの判定は武器単位で行う。
const beatQuestTalentArmId = (t) => t.from === 'arm' && t.uid ? `wa:${t.uid}` : t.id;
const beatQuestTalentGain = (m, t) => 1 + Math.min(BEAT_QUEST_TALENT_CAPS.gain, beatQuestTalentOwn(m, 'gain') + (t && t.from === 'arm' && beatQuestTalentArmId(t) !== m.tl.main ? beatQuestTalentOwn(m, 'subGain') : 0));
// 仲間から渡された物(自分が置いた物は使えない)
const beatQuestTalentNext = (st, i) => (st.tl.next && st.tl.next.by !== i ? st.tl.next : null);
const beatQuestTalentFree = (m) => !!beatQuestTalentPart(m.tl.fx, 'free') && (m.tl.free + 1) % 3 === 0;
// この技にかかるガッツ
const beatQuestTalentCost = (st, i, t) => { const c = beatQuestTechCost(t), n = st.tl && beatQuestTalentNext(st, i); return !st.tl ? c : beatQuestTalentFree(st.members[i]) ? 0 : n && n.wind ? Math.round(c * (1 - n.wind)) : c; };
// この技の倍率(状態は変えない)。mul … ダメージ / crit … クリティカル率 / bolt … 追い打ちの割合 / eat … 食べるガッツ
const beatQuestTalentHit = (st, i, t) => {
  const m = st.members[i], L = m.tl, G = st.tl, foe = st.foe, C = BEAT_QUEST_TALENT_CAPS; if (!t) return { mul: 1, crit: 0, bolt: 0, eat: 0 };
  const arm = t.from === 'arm', weaks = beatQuestArmCount(foe.ad, BEAT_QUEST_ARM_WEAKS), n = beatQuestTalentNext(st, i), mine = arm && beatQuestTalentArmId(t) === L.uq, K = beatQuestTalentKind(t);
  const cond = {
    main: arm && beatQuestTalentArmId(t) === L.main, sub: arm && beatQuestTalentArmId(t) !== L.main, swap: arm && !!L.prev && L.prev !== beatQuestTalentArmId(t), kinds: arm ? new Set([...L.kinds, t.form]).size : L.kinds.length, low: m.hp <= m.hpMax * 0.5, high: m.hp >= m.hpMax * 0.8, opener: !L.acted, rested: L.rest,
    rich: m.guts >= 60, big: beatQuestTechCost(t) >= 40, buffs: beatQuestArmCount(m.ab, BEAT_QUEST_ARM_BUFFS) >= 2, weaks: weaks >= 2, chase: weaks > 0, weakAny: weaks > 0 || beatQuestArmCount(foe.xd, ['taken', 'atkDown']) > 0, foeLow: foe.hp <= foe.hpMax * 0.3, streak: L.streak, parry: L.parry, hurt: L.hurt, mateHurt: L.mate,
    afterWeak: L.weak, afterBuff: L.buff, alt: L.sup !== null && L.sup !== K.sup, mates: L.mates, round: st.round - 1, always: 1, first: !st.armActed, told: L.told,
  };
  let up = 0, crit = 0, bolt = 0, more = 0, eat = 0;
  for (const [k, c, v, max] of L.fx) { if (k === 'up') up += v * Math.min(max || 1, Number(cond[c]) || 0); else if (k === 'crit' && cond[c]) crit += v; else if (k === 'bolt' && cond[c]) bolt += v; }
  up = Math.min(C.up, up);
  const box = beatQuestTalentPart(L.fx, 'box'); if (box && L.box % 3 === 0) up += box[1];
  if (beatQuestTalentFree(m)) up += beatQuestTalentPart(L.fx, 'free')[1];
  const part = (k) => beatQuestTalentPart(L.fx, k), team = (k) => beatQuestTalentUp(st).map((x) => beatQuestTalentPart(x.tl.fx, k)).find(Boolean);
  if (mine && part('eat')) { eat = Math.max(0, m.guts - beatQuestTalentCost(st, i, t)); more += Math.min(part('eat')[2], Math.floor(eat / 10) * part('eat')[1]); }
  if (mine && part('store')) more += L.store * part('store')[1];
  if (mine && part('third') && L.third % 3 === 2) more += part('third')[1] - 1;
  if (part('coverUp')) more += L.cover * part('coverUp')[1];
  if (team('pudding') && m.sh > 0) more += team('pudding')[1];
  if (team('cheer')) more += team('cheer')[1] * Math.min(team('cheer')[2], G.run);
  if (team('root') && beatQuestArmOn(foe.ad, 'defDown') > 0) more += team('root')[1] * Math.min(team('root')[2], G.roots);
  if (n) bolt += n.echo;
  return { mul: (1 + up) * (1 + more) * (1 + (n ? n.ferry : 0)), crit: Math.min(C.crit, crit), bolt, eat };
};
// 効果をかける時の成績(旅の耳)・回復の量・続くラウンドの足し分
const beatQuestTalentRate = (m, rate) => (beatQuestTalentPart(m.tl.fx, 'ear') && rate + 1e-9 >= 0.6 && rate < 0.8 ? 0.8 : rate);
const beatQuestTalentHealUp = (m) => 1 + Math.min(BEAT_QUEST_TALENT_CAPS.heal, beatQuestTalentOwn(m, 'heal'));
const beatQuestTalentLong = (m) => (beatQuestTalentPart(m.tl.fx, 'long') ? 1 : 0);
const beatQuestTalentLinger = (m) => { if (!(m.tl.linger > 0)) return 0; m.tl.linger -= 1; return 1; };
// 技の効果の後に起きる、支える側の部品(防ぐ番に使った時も同じ)。last … 直前の武器の技
const beatQuestTalentAid = (st, i, t, raw, last) => {
  const m = st.members[i], G = st.tl, K = beatQuestTalentKind(t), mine = beatQuestTalentArmId(t) === m.tl.uq, own = (k) => beatQuestTalentOwn(m, k);
  if (K.buff || K.heal) st.members.forEach((x, k) => { if (k === i || !(x.hp > 0)) return; if (own('supGuts')) x.guts = Math.min(beatQuestGutsMaxOf(x), x.guts + Math.round(own('supGuts'))); if (own('supGauge') && Number.isFinite(x.x)) x.x = Math.min(BEAT_QUEST_EX_RULE.max, x.x + Math.round(own('supGauge'))); });
  if (K.buff && own('supHeal')) st.members.forEach((x) => beatQuestTalentHeal(x, own('supHeal')));
  if (K.heal) G.veil = Math.max(G.veil, own('veil'));
  // ぷるぷる鈴: 続く間の回復のうち、入り切らない分が守りになる
  if (mine && own('spill')) st.members.forEach((x) => { const r = x.hp > 0 && x.ab && x.ab.regen; if (r) x.sh = Math.max(Number(x.sh) || 0, Math.round(Math.min(x.hpMax * own('spill'), Math.max(0, x.hpMax * r.v * r.t - (x.hpMax - x.hp))))); });
  // 消えない記録帳: 直前の仲間の武器の効果をもう一度(使い切る技の「使い切り」はくり返さない)
  const R = last && last.i !== i ? beatQuestTechRole(last.t) : null;
  if (mine && own('replay') && R && last.t.form !== t.form && !R.spendBuff && !R.spendWeak && !beatQuestTechLocked(st, m, last.t)) { beatQuestArmApply(st, i, last.t, raw, 0); beatQuestTalentNote(st, { k: 'replay', i, form: last.t.form }); }
};
// 自分の番の技の後。st0 … 技を使う前の状態 / dmg … その技で与えたダメージ
const beatQuestTalentAfter = (st0, st, i, t, raw, dmg) => {
  const h = beatQuestTalentHit(st0, i, t), m = st.members[i], L = m.tl, G = st.tl, K = beatQuestTalentKind(t), arm = t.from === 'arm', mine = arm && beatQuestTalentArmId(t) === L.uq, own = (k) => beatQuestTalentOwn(m, k), part = (k) => beatQuestTalentPart(L.fx, k);
  if (h.bolt > 0 && dmg > 0) { const v = beatQuestExDeal(st, i, Math.round(dmg * h.bolt)); if (v) beatQuestExNote(st, { k: 'bolt', i, v, n: 1 }); }
  if (h.eat) m.guts = Math.max(0, m.guts - h.eat);
  if (own('drink') && dmg > 0 && m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.round(Math.min(m.hpMax * 0.15, dmg * own('drink') * beatQuestItemsHealMul(m)))); // 1回に戻るのは最大ライフの15%まで
  if (own('pay') && m.hp > 0) m.hp = Math.max(1, m.hp - Math.round(m.hpMax * own('pay')));
  if (part('box')) { if (L.box % 3 === 1) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + Math.round(part('box')[2])); if (L.box % 3 === 2) beatQuestTalentHeal(m, part('box')[3]); L.box += 1; }
  if (part('free')) L.free += 1;
  if (arm) beatQuestTalentAid(st, i, t, raw, G.last);
  if (mine && part('third')) { if (L.third % 3 === 2 && st.foe.hp > 0) beatQuestArmPut(st.foe.ad, 'defDown', part('third')[2], 1); L.third += 1; }
  if (part('store')) L.store = mine ? 0 : Math.min(part('store')[2], L.store + 1);
  if (part('coverUp')) L.cover = 0;
  G.next = { by: i, ferry: own('ferry') + (mine && part('tailwind') ? part('tailwind')[2] : 0), echo: mine && part('echoNext') ? part('echoNext')[1] : 0, wind: mine && part('tailwind') ? part('tailwind')[1] : 0 };
  G.roots = beatQuestArmOn(st0.foe.ad, 'defDown') > 0 ? G.roots + 1 : 0; G.run = raw + 1e-9 >= 0.6 ? G.run + 1 : 0; G.all += 1;
  st.members.forEach((x, k) => { const f = x.hp > 0 && beatQuestTalentPart(x.tl.fx, 'tails'); if (f && G.all % f[1] === 0) { const v = beatQuestExHit(st, k, f[2], raw); if (v) beatQuestExNote(st, { k: 'bolt', i: k, v, n: 1 }); } if (k !== i) x.tl.mates += 1; });
  Object.assign(L, { acted: 1, streak: L.streak + 1, sup: K.sup, weak: K.weak ? 1 : 0, buff: K.buff ? 1 : 0, told: mine && part('replay') ? 1 : 0, parry: 0, hurt: 0, mate: 0, mates: 0, rest: 0 });
  if (arm) { L.prev = beatQuestTalentArmId(t); if (!L.kinds.includes(t.form)) L.kinds.push(t.form); G.last = { i, t: { id: t.id, from: 'arm', form: t.form, by: t.by, line: t.line, armRole: t.armRole, fxUp: t.fxUp, ...(t.legend ? { legend: t.legend } : {}), ...(t.reflect ? { reflect: t.reflect } : {}) } }; }
};
// 「ガッツをためる」の後
const beatQuestTalentRest = (st, i) => { const m = st.members[i], L = m.tl, store = beatQuestTalentPart(L.fx, 'store'); beatQuestTalentHeal(m, beatQuestTalentOwn(m, 'restHeal')); if (store) L.store = Math.min(store[2], L.store + 1); Object.assign(L, { streak: 0, rest: 1, hurt: 0, mate: 0, mates: 0 }); };
// 受けるダメージに掛ける数(隊員 j)
const beatQuestTalentTake = (st, j) => (1 - Math.min(BEAT_QUEST_TALENT_CAPS.tough, beatQuestTalentOwn(st.members[j], 'tough'))) * beatQuestTalentTeam(st, 'teamTough') * (beatQuestArmCount(st.foe.ad, BEAT_QUEST_ARM_WEAKS) ? beatQuestTalentTeam(st, 'foeSoft') : 1) * (1 - st.tl.veil);
// 敵の番の後。st0 … 敵の番の前の状態 / guarded … 演奏で防いだ番か(支える技・何もしないを選んだ番は偽)
const beatQuestTalentFoeDone = (st0, st, raw, guarded) => {
  st.members.forEach((m, i) => { const r = beatQuestTalentOwn(m, 'endure'); if (r && !m.tl.end && st0.members[i].hp > 0 && !(m.hp > 0)) { m.hp = Math.max(1, Math.round(m.hpMax * r)); m.tl.end = 1; beatQuestTalentNote(st, { k: 'endure', i }); } });
  st.members.forEach((m, i) => { if (st0.members[i].hp > m.hp) st.members.forEach((x, k) => { if (k === i) x.tl.hurt = 1; else x.tl.mate = 1; }); });
  st.members.forEach((m) => {
    const L = m.tl, c = beatQuestTalentPart(L.fx, 'coverUp'); L.parry = guarded && raw + 1e-9 >= 0.8 ? 1 : 0;
    if (L.cov) { if (c) L.cover = Math.min(c[2], L.cover + 1); delete L.cov; }
    if (m.hp > 0 && guarded && raw + 1e-9 >= 0.6 && beatQuestTalentOwn(m, 'ear80')) st.members.forEach((x) => beatQuestTalentHeal(x, beatQuestTalentOwn(m, 'ear80')));
  });
  st.tl.veil = 0;
};
const beatQuestTalentRoundEnd = (st) => st.members.forEach((m) => { const v = m.hp > 0 ? beatQuestTalentOwn(m, 'nurse') : 0, k = v ? beatQuestArmWeakest(st) : -1; if (k >= 0) beatQuestTalentHeal(st.members[k], v); });
// 自分の技(空いた枠の技)で、今の部品が本当に増やす割合の [小さい方, 大きい方]。弱い一撃の補い(ownLift)が後に掛かり、強くなった分だけ補いが減るので、式の数より小さくなり、成績でも変わる。
//   ダメージ予測と同じ成績85%〜100%を、部品あり・なしで打って比べる。敵は倒れない体力にする(割合は変えない)
const beatQuestPerkReal = (st, i, t) => {
  const foe = { ...st.foe, hp: st.foe.hp * 1e6, hpMax: st.foe.hpMax * 1e6 }, on = { ...st, over: null, queue: [{ who: 'ally', i }], foe }, off = { ...on, members: st.members.map((m) => (m.tl ? { ...m, tl: { ...m.tl, fx: [] } } : m)), tl: { ...st.tl, next: null } }, out = [];
  for (const rate of [0.85, 0.9, 0.95, 1]) for (const marv of [0.5, 0.75, 1]) {
    const hit = (s) => beatQuestTurnApply(s, { rate, base: rate, crit: false, critForce: 0, marv, just: marv === 1 ? 1 : 0, full: rate === 1 }, t.id).dealt - st.dealt, a = hit(off); if (a > 0) out.push(hit(on) / a - 1);
  }
  return out.length ? [Math.min(...out), Math.max(...out)] : [0, 0];
};
// 技の札に出す、今この技で効いている能力(「アビリティ +18%」)。追い打ちだけの時は「追い打ち +12%」(この技のダメージの数字には入らないため)。無ければ空
const beatQuestPerkBoost = (st, i, t) => {
  if (!st.tl || !t) return ''; const h = beatQuestTalentHit(st, i, t), v = h.mul * (1 + h.bolt) - 1, name = h.mul > 1 ? 'アビリティ' : '追い打ち'; if (!(v > 0.0005)) return '';
  if (t.from !== 'arm') { // 式の数と1点より離れる時だけ、幅で出す(それより近い差は、ダメージの端数の丸め)
    const [a, z] = beatQuestPerkReal(st, i, t).map((r) => Math.max(0, Math.round(r * 100)));
    if (Math.abs(a - v * 100) > 1.5 || Math.abs(z - v * 100) > 1.5) return z > 0 ? `${name} +${a < z ? `${a}〜` : ''}${z}%` : '';
  }
  return `${name} +${beatQuestPerkPct(v)}`;
};
// 戦いの記録の文(1戦に1回だけ耐えた)
const beatQuestTalentLogText = (l) => ((Array.isArray(l.tl) ? l.tl : []).some((e) => e.k === 'endure') ? `・アビリティ「${BEAT_QUEST_PERKS.last_note.name}」で耐えた` : '');
// 技の札に出す「今の数」(大槌「ドン 1/3」など)。{ name, n, max } か null
const beatQuestTalentCount = (st, i, t) => {
  const L = st.tl && st.members[i].tl; if (!L || !t || beatQuestTalentArmId(t) !== L.uq) return null; const part = (k) => beatQuestTalentPart(L.fx, k);
  if (part('third')) return { name: 'ドン', n: (L.third % 3) + 1, max: 3 };
  if (part('store')) return { name: '歌', n: L.store, max: part('store')[2] };
  if (part('coverUp')) return { name: '怒り', n: L.cover, max: part('coverUp')[2] };
  if (part('cheer')) return { name: '歓声', n: Math.min(part('cheer')[2], st.tl.run), max: part('cheer')[2] };
  if (part('root')) return { name: '根', n: Math.min(part('root')[2], st.tl.roots), max: part('root')[2] };
  if (part('eat')) return { name: '余り', n: beatQuestTalentHit(st, i, t).eat, max: 100 };
  return null;
};
