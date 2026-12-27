// ===== モンヒロビート: ビートダンジョンの決まり(計算だけ・画面は別のファイル) =====
// 台帳 r1209-011・r1209-016・r1209-017。資料と止め絵は docs/progress/beat-dungeon-2026-12-10/README.md
//
// 社長の決めごと(2026-12-10 止め絵を見て・案2):
//  ・曲を「階」にして潜る。1曲クリアするごとに強化を3枚から1つ選ぶ(ボスの階を越えたら2つ)。ライフは次の階へ持ち越す。強化は6種類(回復2つを含む)
//  ・**ダンジョン**は難しさの段4つ: 初級 NORMAL〜HARD 5階 / 中級 HARD〜EXPERT 10階 / 上級 EXPERT〜MASTER 10階(12/17 の更新から MASTER だけ 5階。更新の前に始めた回は前のまま) / HELL 10階(HELL の譜面だけ)。
//    最後の階を越えたら踏破。段ごとに1日3回(4時に戻る・潜り始めたら1回)。ボスは5階ごと
//    → 2026-12-17 社長: 更新が入った時点から(12/17 の変更で週の区切りは待たない) 初級3階・中級3階・上級5階・HELL5階、ボスは各難易度の最後の階。
//      各階は3曲から1つ選ぶ(rhythmDungeonPickChoices)。潜りの途中は階ごとに残り、4時を越えたら帰還したことにして拾った物を持ち帰る
//  ・**無限回廊**はダンジョンとは別の遊び方。終わりなく潜り、深くなるほど難しい。1日1回。深さを週間ランキングで競う
//  ・ごほうびはどちらも「多め」: 越えた階ごとにビートP +40、ボスの階は +100。**力尽きても全部もらえる**(越えた階ごとにその場で渡す)
//  ・今の全国ランキング・曲ごとの自己ベストには入れない・上書きしない(CLAUDE.md ⑦)。記録は新しいキーだけ
//    → 2026-12-19 社長(案A・称号と解放も数える): 装備・強化を除いた点(素の数え・39-rhythm-dungeon-effects.jsx)だけを新しいキー mh_rhythm_dungeon_bare_best_v1 に残し、
//      曲えらび・結果の BEST は「いつもの記録と高い方」で見せる。いつもの自己ベストのキーと全国ランキングには今も書かない
//
// 演奏そのもの(RhythmTapTest)へ渡すのは rhythmDungeonPlayConfig の3つだけ(始まりのライフ・減りの倍率・判定の持ち上げ)。
// 点数の倍率(×2・コンボ)は演奏を触らず、ここで曲の点数に後から掛ける(演奏の画面・全国ランキングの点数の数え方は変えない)。
//
// 公開の印: RHYTHM_DUNGEON_PUBLIC_RELEASE が偽のあいだは、デバッグの「ビートダンジョンを見る」の印(端末だけ)を入れた人にしか出さない。

// 2026-12-10 社長「これでよい」(実物の止め絵)・週間ランキングの表を窓口が用意・ミハリの確認つきで公開(r1209-017)
const RHYTHM_DUNGEON_PUBLIC_RELEASE = true;
// デバッグで見る印(端末だけ・mh_rhythm_dungeon_preview_proto)と rhythmDungeonOpen は 80-screen-rhythm-dungeon.jsx(ここは計算だけ)

// 保存キー(新しく足すだけ。今の mh_* は変えない)
const RHYTHM_DUNGEON_BEST_KEY = 'mh_rhythm_dungeon_best_v1';     // 道ごとの最深・合計点(通算と今週)
const RHYTHM_DUNGEON_RUN_KEY = 'mh_rhythm_dungeon_run_v1';       // 潜っている途中の状態(その日のうちなら続きから)
const RHYTHM_DUNGEON_TITLES_KEY = 'mh_rhythm_dungeon_titles_v1'; // 初めて踏破した印(称号を1回だけ渡すため)
const RHYTHM_DUNGEON_DAILY_KEY = 'mh_rhythm_dungeon_daily_v1';   // 今日潜った回数(段ごと・4時に戻る)
const RHYTHM_DUNGEON_GEAR_KEY = 'mh_rhythm_dungeon_gear_v1';     // 違う遊び(段3): 持ち帰った落とし物と音のかけら
const RHYTHM_DUNGEON_LOADOUT_KEY = 'mh_rhythm_dungeon_loadout_v1'; // 違う遊び(段3): 付けている3つ(枠 → uid)
// 2026-12-17 社長(階の数を変える): 新しい階の数の自己ベスト(初級〜HELL の段ごと)。前の形(5・10・10・10階)の記録は BEST_KEY に残し、上書きしない・読まないだけ。
// 無限回廊の記録と週間ランキングの鍵(k)は今までどおり BEST_KEY
const RHYTHM_DUNGEON_BEST_SHORT_KEY = 'mh_rhythm_dungeon_best_short_v1';
// 持ち帰った回の印(潜りの id を最近の20回ぶん)。持ち帰りを書いたあと、潜りを消す前に止まっても、次に開いたとき二重に持ち帰らない
const RHYTHM_DUNGEON_HOME_KEY = 'mh_rhythm_dungeon_home_v1';

// 段(ダンジョン4つ + 無限回廊)。floors … 階の数(0 は終わりなし)・perDay … 1日の回数・need … 開くのに要る難易度(開いた曲が10曲)
const RHYTHM_DUNGEON_COURSES = Object.freeze({
  beginner: Object.freeze({ id: 'beginner', kind: 'dungeon', label: '初級', range: 'NORMAL〜HARD', low: 'NORMAL', high: 'HARD', floors: 5, perDay: 3, need: 'NORMAL' }),
  middle: Object.freeze({ id: 'middle', kind: 'dungeon', label: '中級', range: 'HARD〜EXPERT', low: 'HARD', high: 'EXPERT', floors: 10, perDay: 3, need: 'HARD' }),
  // 2026-12-17 社長「上級はマスターのみにして」(r1217-006): 上級は MASTER の譜面だけ。新しい形の回(更新のあとに始めた回)だけ(社長 12/17「アプデ後からでもいい」)。
  //   区切りより前・前の形の回(total なし)はこの EXPERT〜MASTER のまま。新しい形の回は RHYTHM_DUNGEON_UPPER_MASTER(rhythmDungeonCourseFor)
  upper: Object.freeze({ id: 'upper', kind: 'dungeon', label: '上級', range: 'EXPERT〜MASTER', low: 'EXPERT', high: 'MASTER', floors: 10, perDay: 3, need: 'MASTER' }),
  hell: Object.freeze({ id: 'hell', kind: 'dungeon', label: 'HELL', range: 'HELL だけ', low: 'HELL', high: 'HELL', floors: 10, perDay: 3, need: 'HELL' }),
  endless: Object.freeze({ id: 'endless', kind: 'endless', label: '無限回廊', range: 'HARD→MASTER', low: 'HARD', high: 'MASTER', floors: 0, perDay: 1, need: 'HARD' }),
});
const RHYTHM_DUNGEON_TIER_IDS = Object.freeze(['beginner', 'middle', 'upper', 'hell']);
const RHYTHM_DUNGEON_COURSE_IDS = Object.freeze(Object.keys(RHYTHM_DUNGEON_COURSES));
const RHYTHM_DUNGEON_LIFE = 1000;
const RHYTHM_DUNGEON_LIFE_CUT_MAX = 60; // 装備で減らせる最大ライフの上限(ききのリボンの伝説 −60・お守りの枠は1つ)          // 始まりのライフ・最大ライフ(ふつうの演奏と同じ)
const RHYTHM_DUNGEON_BOSS_EVERY = 5;       // ボスの階
const RHYTHM_DUNGEON_ENDLESS_TOP = 21;     // 無限回廊: B1〜B10 は中級、B11〜B20 は上級の並び、B21 から先は MASTER のいちばん上の帯
// 無限回廊の B11〜B20 で使う「上級の並び」。上級の段が MASTER だけになった(r1217-006)あとも、無限回廊は前の上級(EXPERT〜MASTER)のまま。
// 段の一覧(RHYTHM_DUNGEON_COURSES)には入れない(選べる段・保存・ランキングには出ない。曲の選び方にだけ使う)
const RHYTHM_DUNGEON_ENDLESS_BANDS = Object.freeze({
  upper: Object.freeze({ id: 'upper', low: 'EXPERT', high: 'MASTER', floors: 10 }),
});
// 2026-12-17 社長「階の数」: 初級3階・中級3階・上級5階・HELL5階。ボスは各難易度の最後の階(無限回廊は今のまま5階ごと・終わりなし)。
// 切り替えは更新が入った時点(下の 0)。更新の前に始めた回は前の形のまま閉じる。
// 切り替える週はここ1か所: 階の数・ボスの階・自己ベストのキー(BEST_SHORT_KEY)・入口の表示が全部これを見る。公開が週をまたいだら、この時刻だけ次の月曜4時へ動かす
// 2026-12-17 社長の変更「これはアプデ後からでもいいや。ランキングはまだそこまで機能してないしいいでしょ」: 週の区切り(12/21 4時)を待たず、更新が入った時点から新しい形。
//   区切りの時刻は 0(いつでも新しい形)にした。更新の前に前の形で始めた回は total を持たないので、前の形の階の数・前の上級の並び・前の記録(best)のまま閉じる
const RHYTHM_DUNGEON_SHORT_AT = 0;
const RHYTHM_DUNGEON_SHORT_FLOORS = Object.freeze({ beginner: 3, middle: 3, upper: 5, hell: 5 });
const rhythmDungeonShortOn = (nowMs = Date.now()) => Number(nowMs) >= RHYTHM_DUNGEON_SHORT_AT;
// 新しい形の上級(MASTER だけ・r1217-006)。開く条件・回数は上級と同じ。新しい形の回(total あり)と、区切りのあとの入口の表示だけが使う
const RHYTHM_DUNGEON_UPPER_MASTER = Object.freeze({ ...RHYTHM_DUNGEON_COURSES.upper, range: 'MASTER だけ', low: 'MASTER', high: 'MASTER' });
const RHYTHM_DUNGEON_CHOICE_COUNT = 3; // 各階で出す曲の数(社長 12/17「3曲から1つ選ぶ」)
const RHYTHM_DUNGEON_REWARD = Object.freeze({ floor: 40, boss: 100 }); // 社長「多め」(2026-12-10)
const RHYTHM_DUNGEON_OFFER_COUNT = 3;

// 強化(6種類)。max … 持てる数(0 は上限なし)。once … 次の階だけ効く
const RHYTHM_DUNGEON_BOONS = Object.freeze([
  Object.freeze({ id: 'life200', mark: '+200', name: '最大ライフ +200', desc: '上限 +200。いまも200戻る', heal: true, max: 0 }),
  Object.freeze({ id: 'heal80', mark: '回復80', name: '階ごとに回復 80', desc: '曲をクリアするたびにライフ +80', heal: true, max: 0 }),
  Object.freeze({ id: 'wide', mark: '幅＋', name: '判定の幅 ＋', desc: 'BAD を GOOD に(2つめは GOOD を GREAT に)', max: 2 }),
  Object.freeze({ id: 'x2', mark: '×2', name: '点数 ×2', desc: '次の演奏だけ。BAD・MISS の減りも2倍', max: 1, once: true }),
  Object.freeze({ id: 'combo', mark: 'コンボ', name: 'コンボ倍率', desc: '100コンボごとに点数 +5%', max: 0 }),
  Object.freeze({ id: 'redraw', mark: '引直', name: '曲の引き直し', desc: '次の階の曲を1回だけ別の曲に', max: 1 }),
  // ここから下は「違う遊び」(r1210-101・r1210-102 段1)。v2 … 違う遊びの潜り(run.v2)でだけ出す
  Object.freeze({ id: 'bossguard', mark: 'ボス', name: 'ボス殺し', desc: 'ボスの階のライフの減りが半分', max: 1, v2: true }),
  Object.freeze({ id: 'foresight', mark: '予知', name: '予知', desc: '分かれ道で扉の先の曲の Lv. と中身が見える', max: 1, v2: true }),
  Object.freeze({ id: 'cursebreak', mark: '呪返', name: '呪い返し', desc: '呪いの階の点数 ×1.5・呪いで増えるビートPの分が2倍', max: 1, v2: true }),
  Object.freeze({ id: 'perfect', mark: '加護', name: '完璧の加護', desc: 'FULL COMBO で越えるとライフが満タン', max: 1, v2: true }),
  Object.freeze({ id: 'shield', mark: '盾', name: '盾', desc: 'MISS を1回だけ GOOD に(階ごとに戻る)', max: 2, v2: true }),
  Object.freeze({ id: 'revive', mark: '不屈', name: '不屈', desc: 'ライフが0になったら1度だけ3割で立ち上がる', max: 1, v2: true }),
  // 段4: 演奏の中でライフが戻る・点数が変わる
  Object.freeze({ id: 'marvheal', mark: '癒し', name: '癒やしの MARVELOUS', desc: 'MARVELOUS 10回ごとにライフ +10', max: 2, v2: true }),
  Object.freeze({ id: 'chainheal', mark: 'なぞ', name: 'なぞり回復', desc: 'CHAIN SLIDE をなぞり切るとライフ +20', max: 2, v2: true }),
  Object.freeze({ id: 'drain', mark: '吸収', name: '吸い取り', desc: '50コンボごとにライフ +15', max: 2, v2: true }),
  Object.freeze({ id: 'backwater', mark: '背水', name: '背水', desc: 'ライフ3割未満で越えると点数 +30%', max: 1, v2: true }),
  // 段5: 助手が1レーンを一緒に叩く(そのレーンのノーツの点数は半分)
  Object.freeze({ id: 'buddy', mark: '助手', name: '助手と一緒に', desc: '助手が1レーンを叩く(そのレーンの点数は半分)', max: 1, v2: true }),
]);
const RHYTHM_DUNGEON_BOON_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_BOONS.map((b) => [b.id, b])));

// ===== 違う遊び(r1210-101・社長の方向 r1210-102)。段1: 呪いの階・分かれ道・遊びの変わる強化 =====
// 公開(社長 r1211-005): 段1〜5 の止め絵と動画を見て「この中身で公開」。始まりは週間ランキングの区切り 12/14(月)4:00 日本時間。
// 時刻で切り替える(読み込み時に1回だけ決めない。開きっぱなしの端末も、4時を過ぎてから始めた潜りから違う遊びになる)。
// 始まる前は、デバッグの「違う遊びを見る」の印(端末だけ・80-screen-rhythm-dungeon.jsx の rhythmDungeonV2On)を入れた人だけ。
// 始まる前に始めた潜りは今のまま(run.v2 が無い)。4時をまたいだ回は今週の記録とランキングに入れない(rhythmDungeonCrossedV2Start)
const RHYTHM_DUNGEON_V2_RELEASE = true;
const RHYTHM_DUNGEON_V2_START_AT = Date.parse('2026-12-13T19:00:00Z'); // 2026-12-14 04:00 JST(rhythmDungeonWeekKey の週の頭)
const rhythmDungeonV2Released = (nowMs = Date.now()) => RHYTHM_DUNGEON_V2_RELEASE === true && Number(nowMs) >= RHYTHM_DUNGEON_V2_START_AT;
// 始まりの時刻の前に始めて、後に終えた回(開きっぱなしの端末だけ。日が変わると続きは消えるので、ふつうは起きない)
const rhythmDungeonCrossedV2Start = (run, nowMs = Date.now()) => !!run && Number(run.startedAt) > 0 && Number(run.startedAt) < RHYTHM_DUNGEON_V2_START_AT && Number(nowMs) >= RHYTHM_DUNGEON_V2_START_AT;
// 呪い(段1は今ある仕組みで作れる5つ)。演奏へは rhythmDungeonPlayConfig の curses で渡し、設定の上書きは rhythmDungeonCurseSettings
const RHYTHM_DUNGEON_CURSES = Object.freeze([
  Object.freeze({ id: 'mirror', name: '左右反転', desc: '譜面が左右反対になる' }),
  Object.freeze({ id: 'sudden', name: '急に現れる', desc: 'レーンの奥を幕で隠す' }),
  Object.freeze({ id: 'fast', name: '速いノーツ', desc: 'ノーツの速さ +3' }),
  Object.freeze({ id: 'heavy', name: '重い一打', desc: 'ライフの減りが 1.5 倍' }),
  Object.freeze({ id: 'noheal', name: '回復なし', desc: 'この階はライフが戻らない' }),
  // 段4(演奏に小さな入口を足した物)
  Object.freeze({ id: 'hidden', name: '消えるノーツ', desc: '判定ラインの手前でノーツが見えなくなる' }),
  Object.freeze({ id: 'wobble', name: '速さが揺れる', desc: '流れが速くなったり遅くなったり' }),
  // 段5(譜面を作り変える。元の譜面は書き換えない・rhythmDungeonTransformChart)
  Object.freeze({ id: 'swap', name: 'レーン入れ替え', desc: '左の3レーンと右の3レーンが入れ替わる' }),
  Object.freeze({ id: 'onehand', name: '片手だけ', desc: 'ノーツが左の3レーンに集まる(重なる分は消える)' }),
]);
const RHYTHM_DUNGEON_CURSE_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_CURSES.map((c) => [c.id, c])));
const RHYTHM_DUNGEON_CURSE_COVER = 40;     // 急に現れる: 奥を隠す割合(%)
const RHYTHM_DUNGEON_CURSE_SPEED_UP = 3;   // 速いノーツ: 速さの上げ幅
const RHYTHM_DUNGEON_CURSE_HEAVY = 1.5;    // 重い一打: 減りの倍率
const RHYTHM_DUNGEON_DOUBLE_CURSE_AT = 20; // この階から呪いの部屋は呪い2つ(ごほうびも2つ分)
const RHYTHM_DUNGEON_REST_HEAL = 300;      // 休憩所の回復
// 扉の種類(段1)。歌わない部屋(休憩所・番人の前室)も1階として数える(越えた階・深さに入る。ビートPと強化は無し)
const RHYTHM_DUNGEON_ROOMS = Object.freeze({
  normal: Object.freeze({ id: 'normal', name: '普通の部屋', stamp: '曲', desc: 'いつもの1曲', gain: 'ふつう' }),
  curse: Object.freeze({ id: 'curse', name: '呪いの部屋', stamp: '呪', desc: '呪いつきの曲', gain: 'ほうび多め' }),
  rest: Object.freeze({ id: 'rest', name: '休憩所', stamp: '休', desc: '曲なし', gain: `ライフ +${RHYTHM_DUNGEON_REST_HEAL}` }),
  mystery: Object.freeze({ id: 'mystery', name: '謎の部屋', stamp: '謎', desc: '入るまで秘密', gain: '運しだい' }),
  ante: Object.freeze({ id: 'ante', name: '番人の前室', stamp: '前', desc: '曲なし', gain: '強化の入れ替え' }),
  treasure: Object.freeze({ id: 'treasure', name: '宝箱の部屋', stamp: '宝', desc: '短めの曲', gain: '落とし物 1つ' }),
  altar: Object.freeze({ id: 'altar', name: '祭壇', stamp: '祭', desc: 'ライフ −300', gain: 'レア以上' }),
  // 段5
  shop: Object.freeze({ id: 'shop', name: 'ビートPの店', stamp: '店', desc: '曲なし', gain: 'ビートPで買う' }),
  helper: Object.freeze({ id: 'helper', name: '助手の部屋', stamp: '助', desc: '曲なし', gain: '次の階を一緒に' }),
});
// 歌わない部屋(地図の行に曲を出さない)
const RHYTHM_DUNGEON_QUIET_ROOMS = Object.freeze(['rest', 'ante', 'altar', 'shop', 'helper']);
// ビートPの店(段5)。1回の潜りで1回だけ扉に出る。値段は社長が選ぶ(案A ふつう を仮に入れている)
const RHYTHM_DUNGEON_SHOP_PRICES = Object.freeze({ heal: 100, boon: 150, item: 250 }); // 社長「高め」(r1211-006)
const RHYTHM_DUNGEON_SHOP_HEAL = 300;
const RHYTHM_DUNGEON_ALTAR_COST = 300;     // 祭壇で払うライフ
const RHYTHM_DUNGEON_SINGING_ROOMS = Object.freeze(['normal', 'curse', 'treasure']);
// ボスの階の仕掛け(段4)。違う遊びの潜りのボスの階に1つ。番人の体力(点数で削る)はどのボスにも
// 'dark' … もとは「暗がり」(左右半分が暗くなる)。ノーツの色が見えずつらい(社長 2026-12-17)ので「重い足音」に作り替えた。
//   id は途中セーブ(run.room.fx)に入っているので変えない。中身(名前・説明・演奏)だけ替える。上に何も重ねず、色も形も隠さない
const RHYTHM_DUNGEON_BOSS_FX = Object.freeze([
  Object.freeze({ id: 'dark', name: '重い足音', desc: 'ときどき流れがぐっと遅くなり、すぐ元に戻る' }),
  Object.freeze({ id: 'tempo', name: '揺らぎのテンポ', desc: '曲の途中で流れが速くなる・遅くなる' }),
  Object.freeze({ id: 'roar', name: '咆哮', desc: 'ときどきレーンの奥が隠れる' }),
  Object.freeze({ id: 'sap', name: '吸い取り', desc: 'ノーツごとにライフが少しずつ減る' }),
  Object.freeze({ id: 'second', name: '第2形態', desc: '番人が呪いを1つかけてくる' }),
]);
const RHYTHM_DUNGEON_BOSS_FX_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_BOSS_FX.map((x) => [x.id, x])));
const RHYTHM_DUNGEON_GUARD_HP = 900000;     // 番人の体力: この点数で削り切ると撃破
// 難易度の満点の9割までで撃破(2026-12-22 総点検84番)。HARD は満点がちょうど90万点なので、全部 MARVELOUS のときしか撃破にならなかった。
// 81万(HARD)・85.5万(EXPERT)・90万(MASTER と HELL は今までどおり)。難易度が分からないときは 90万
const rhythmDungeonGuardHp = (diffId) => {
  const d = typeof RHYTHM_DIFFICULTIES !== 'undefined' && Array.isArray(RHYTHM_DIFFICULTIES) ? RHYTHM_DIFFICULTIES.find((x) => x.id === diffId) : null;
  const max = Number(d && d.maxScore);
  return max > 0 ? Math.min(RHYTHM_DUNGEON_GUARD_HP, Math.round(max * 0.9)) : RHYTHM_DUNGEON_GUARD_HP;
};
const RHYTHM_DUNGEON_GUARD_BONUS = 60;      // 撃破のビートP
const RHYTHM_DUNGEON_SAP = 1.5;             // 吸い取り: ノーツごとに減るライフ(演奏の中の 0〜1000)
const RHYTHM_DUNGEON_SAP_TOTAL = 500;       // 吸い取りで1曲に減る上限(2026-12-22 総点検85番)。ノーツが667個以上の曲は、全部ぴったりでも必ず力尽きていた。333個までの曲は今までと同じ
const rhythmDungeonSapOf = (notes) => (Number(notes) > 0 ? Math.min(RHYTHM_DUNGEON_SAP, RHYTHM_DUNGEON_SAP_TOTAL / Number(notes)) : RHYTHM_DUNGEON_SAP);
// ボスの階の仕掛けを決める(曲をめくるとき)。第2形態は呪いを1つ足す
const rhythmDungeonBossRoom = (state, rand = Math.random) => {
  if (!state || !state.v2 || !rhythmDungeonRunBoss(state)) return null;
  const fx = RHYTHM_DUNGEON_BOSS_FX[rhythmDungeonRandIndex(rand, RHYTHM_DUNGEON_BOSS_FX.length)].id;
  return { kind: 'boss', fx, curses: fx === 'second' ? rhythmDungeonPickCurses(1, rand) : [] };
};
// 速さの表(譜面の scrollChanges と同じ形)。揺れる … 2秒ごとに 0.75 と 1.3 の間をなめらかに / テンポ … 途中で速く・遅く
// 重い足音(ボスの仕掛け 'dark') … 10秒目から9秒ごとに、足音で流れが 0.5 まで落ち、1.2秒で 1.2 へ・2秒で 1 へ戻る。
//   止めない(0 にしない)ので、ノーツが判定ラインの上で重ならない。見た目の位置だけが変わり、判定の時刻は変わらない
const RHYTHM_DUNGEON_STOMP = Object.freeze({ start: 10000, every: 9000, low: 0.5, high: 1.2 });
const rhythmDungeonScrollTable = (kind) => {
  if (kind === 'stomp') { const s = RHYTHM_DUNGEON_STOMP, out = [[0, 1]]; for (let t = s.start; t <= 420000; t += s.every) out.push([t, 'LERP', s.low], [t + 1200, 'LERP', s.high], [t + 2000, 1]); return out; }
  if (kind === 'wobble') { const out = []; for (let t = 0, i = 0; t <= 420000; t += 2000, i++) out.push([t, 'LERP', i % 2 ? 0.75 : 1.3]); return out; }
  if (kind === 'tempo') return [[0, 1], [40000, 'LERP', 1], [44000, 1.35], [80000, 'LERP', 1.35], [84000, 0.85], [110000, 'LERP', 0.85], [114000, 1.3]];
  return null;
};
// 譜面が自分の速さの表を持つ曲(12曲)でも仕掛けが働くよう、2つの表を掛け合わせる(2026-12-22 総点検74番)。前は譜面の表だけが使われ、仕掛けの名前だけ出ていた。
// 譜面の表は rhythmScrollBuild(rhythm-mode.js)で「時刻と倍率の折れ線」に直してから、仕掛けの折れ線と掛ける。見た目の位置だけが変わり、判定の時刻は変わらない
const rhythmDungeonMixScroll = (chartTable, dungeonTable, travelMs) => {
  if (!Array.isArray(dungeonTable) || !dungeonTable.length) return chartTable || null;
  if (!Array.isArray(chartTable) || !chartTable.length || typeof rhythmScrollBuild !== 'function') return dungeonTable;
  const A = rhythmScrollBuild(chartTable, travelMs).points, B = rhythmScrollBuild(dungeonTable, travelMs).points;
  if (!A || !B) return chartTable;
  const seg = (pts, t) => { let i = -1; while (i + 1 < pts.length && pts[i + 1].t <= t) i++; return i; };
  const at = (pts, i, t) => { if (i < 0) return 1; /* 表が始まる前は倍率1 */ const p = pts[i], q = pts[i + 1]; return q && p.m1 !== p.m ? p.m + (p.m1 - p.m) * (t - p.t) / (q.t - p.t) : p.m; };
  const cuts = [...new Set([...A, ...B].map((p) => p.t))].sort((a, b) => a - b), out = [];
  const put = (t, m) => { const last = out[out.length - 1]; if (last && last[0] === t) last[2] = m; else out.push([t, 'LERP', m]); };
  cuts.forEach((t0, k) => {
    const t1 = k + 1 < cuts.length ? cuts[k + 1] : null, i = seg(A, t0), j = seg(B, t0);
    const val = (t) => at(A, i, t) * at(B, j, t);
    put(t0, val(t0));
    if (t1 === null) return;
    // 両方が変わり続ける区間は、折れ線を0.25秒ごとに足して掛け算の曲線に寄せる
    const n = i >= 0 && j >= 0 && A[i].m1 !== A[i].m && B[j].m1 !== B[j].m ? Math.max(1, Math.ceil((t1 - t0) / 250)) : 1;
    for (let x = 1; x < n; x++) put(t0 + (t1 - t0) * x / n, val(t0 + (t1 - t0) * x / n));
    // 次の区切りで倍率が飛ぶときは、直前(1ms 前)まで今の値を続ける
    const end = val(t1), next = at(A, seg(A, t1), t1) * at(B, seg(B, t1), t1);
    if (Math.abs(end - next) > 1e-9 && t1 - t0 > 2) put(t1 - 1, end);
  });
  return out;
};
// 演奏のはじめの仕掛けの表を、譜面の本体の表と組ごとの表へ掛ける。仕掛けが無ければ譜面のまま
const rhythmDungeonChartScroll = (chart, dungeonTable, travelMs) => {
  const changes = (chart && chart.scrollChanges) || null, groups = (chart && chart.scrollGroups) || null;
  if (!Array.isArray(dungeonTable)) return { changes, groups };
  if (!Array.isArray(changes) || !changes.length) return { changes: rhythmDungeonMixScroll(changes, dungeonTable, travelMs), groups };   // 表の無い曲は仕掛けの表だけ(戻る演出が無い)
  return { changes: rhythmDungeonMixScroll(changes, dungeonTable, travelMs),
    groups: { ...(groups && typeof groups === 'object' ? Object.fromEntries(Object.entries(groups).map(([k, t]) => [k, rhythmDungeonMixScroll(t, dungeonTable, travelMs)])) : null), [RHYTHM_DUNGEON_SCROLL_GROUP]: dungeonTable } };
};
// 仕掛けを掛けると、「行って戻る」演出の行きと戻りの長さがずれて、時刻より先に判定線へ触れて見えるノーツが出る(3曲で1〜2個・2026-12-22)。
// そのノーツだけ組 'dg'(仕掛けの速さだけの流れ・戻らない)へ移す。元の譜面・時刻・判定は変えない。移す物が無ければ同じ譜面を返す
const RHYTHM_DUNGEON_SCROLL_GROUP = 'dg';
const rhythmDungeonCalmNotes = (chart, dungeonTable, travelMs) => {
  if (!chart || !Array.isArray(dungeonTable) || !Array.isArray(chart.scrollChanges) || !chart.scrollChanges.length || !Array.isArray(chart.notes) || typeof rhythmScrollEarlyTouches !== 'function') return chart;
  const base = new Set(rhythmScrollEarlyTouches(chart.scrollChanges, chart.notes, travelMs, chart.scrollGroups || null));
  const mixed = rhythmDungeonChartScroll(chart, dungeonTable, travelMs);
  const early = new Set(rhythmScrollEarlyTouches(mixed.changes, chart.notes, travelMs, mixed.groups).filter((n) => !base.has(n)));
  if (!early.size) return chart;
  return { ...chart, notes: chart.notes.map((n) => (early.has(n) ? { ...n, scrollGroup: RHYTHM_DUNGEON_SCROLL_GROUP } : n)) };
};
// 演奏の中のライフの戻り(段4)。run … 演奏の中の控え(dgMarv・dgStreak を数える)。戻り値は 0〜1000 の中の値で足す量
const rhythmDungeonPlayGain = (dg, run, judgment, chainDone = false) => {
  if (!dg || !run) return 0;
  let gain = 0; const scale = Number(dg.healScale) > 0 ? Number(dg.healScale) : 1;
  if (judgment === 'MARVELOUS') { run.dgMarv = (run.dgMarv || 0) + 1; if (dg.marvHeal > 0 && run.dgMarv % 10 === 0) gain += 10 * dg.marvHeal; }
  if (judgment === 'BAD' || judgment === 'MISS') run.dgStreak = 0;
  else if (judgment) { run.dgStreak = (run.dgStreak || 0) + 1; if (dg.drain > 0 && run.dgStreak % 50 === 0) gain += 15 * dg.drain; }
  if (chainDone && dg.chainHeal > 0) gain += dg.chainHeal;
  const sap = dg.sap === true && judgment ? rhythmDungeonSapOf(Array.isArray(run.notes) ? run.notes.length : 0) : 0;
  return gain * scale - sap;
};
// 分かれ道が出る階: 違う遊びの潜りで、B2 から。ボスの階は1本道(番人の前に扉は無い)
const rhythmDungeonNeedsDoors = (state) => !!(state && state.v2 && !state.ended && !state.room && !state.next && !(state.picksLeft > 0) && !state.swap && !state.shop
  && Number(state.floor) >= 2 && !rhythmDungeonRunBoss(state));
// 呪いを n 個選ぶ(重ならないように)
const rhythmDungeonRandIndex = (rand, n) => { const r = Number(rand()); return Math.min(n - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * n))); };
const rhythmDungeonPickCurses = (n, rand = Math.random, avoid = []) => {
  const pool = RHYTHM_DUNGEON_CURSES.map((c) => c.id).filter((id) => !avoid.includes(id));
  const out = [];
  while (pool.length && out.length < n) out.push(pool.splice(rhythmDungeonRandIndex(rand, pool.length), 1)[0]);
  return out;
};
const rhythmDungeonCurseCount = (floor) => (Number(floor) >= RHYTHM_DUNGEON_DOUBLE_CURSE_AT ? 2 : 1);
// 扉を2〜3つ作る。普通の部屋は必ず1つ(呪いを避けられるように)。番人の前室は次の階がボスで強化を持っているときだけ。
// pickSong(state) … 予知のとき扉の先の曲を先に決める(画面側が渡す。無ければ決めない)
const rhythmDungeonDoorChoices = (state, rand = Math.random, pickSong = null) => {
  if (!state) return [];
  const f = Number(state.floor) || 1;
  const kinds = ['normal'];
  const extra = ['curse', 'curse', 'rest', 'mystery', 'treasure', 'treasure'];
  if (rhythmDungeonRunBoss(state, f + 1) && Array.isArray(state.boons) && state.boons.length > 0) extra.push('ante', 'ante');
  // 拾った物がいっぱいのときは出さない(ライフだけ取られて落とし物が出なかった・2026-12-22 総点検86番)
  if (Number(state.life) > RHYTHM_DUNGEON_ALTAR_COST + 100 && (Array.isArray(state.loot) ? state.loot.length : 0) < RHYTHM_DUNGEON_LOOT_RUN_MAX) extra.push('altar');
  // 段5: 店は1回の潜りで1回(B3 から)・助手の部屋は「次の階を一緒に」がまだ付いていないとき
  if (!state.shopDone && f >= 3) extra.push('shop');
  if (!state.buddyNext) extra.push('helper');
  // 緑の影のかけら(装備)で扉が1つ増える(4つまで)
  const count = Math.min(4, (f <= 2 ? 2 : 3) + (rhythmDungeonGearStats(state).extraDoor > 0 ? 1 : 0));
  while (kinds.length < count && extra.length) {
    const k = extra.splice(rhythmDungeonRandIndex(rand, extra.length), 1)[0];
    if (k !== 'curse' && kinds.includes(k)) continue;
    if ((k === 'shop' && kinds.includes('helper')) || (k === 'helper' && kinds.includes('shop'))) continue; // 歌わない部屋ばかりにしない
    kinds.push(k);
  }
  // 並びをまぜる(普通の部屋がいつも左にならないように)
  for (let i = kinds.length - 1; i > 0; i--) { const j = rhythmDungeonRandIndex(rand, i + 1); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const usedCurses = [];
  const seeing = rhythmDungeonBoonCount(state.boons, 'foresight') > 0;
  let used = Array.isArray(state.used) ? [...state.used] : [];
  return kinds.map((kind) => {
    const door = { kind };
    if (kind === 'curse') { door.curses = rhythmDungeonPickCurses(rhythmDungeonCurseCount(f), rand, usedCurses); usedCurses.push(...door.curses); }
    if (kind === 'mystery') {
      // 入る前に中身を決めておく(開き直しても同じ)。予知が無ければ画面には出さない
      const inner = ['normal', 'curse', 'rest', 'treasure'][rhythmDungeonRandIndex(rand, 4)];
      door.inner = inner;
      if (inner === 'curse') door.curses = rhythmDungeonPickCurses(rhythmDungeonCurseCount(f), rand, usedCurses);
    }
    const sings = RHYTHM_DUNGEON_SINGING_ROOMS.includes(kind) || (kind === 'mystery' && RHYTHM_DUNGEON_SINGING_ROOMS.includes(door.inner));
    if (seeing && sings && typeof pickSong === 'function') {
      const p = pickSong({ ...state, used }, kind === 'treasure' || door.inner === 'treasure');
      if (p) { door.pick = p; used = [...used, p.owner]; }
    }
    return door;
  });
};
// 扉を選ぶ。歌う部屋は room に入れて曲をめくる(予知の曲があればそれ)。歌わない部屋はその場で効いて1階進む
//   戻り値 { state, note } … note は地図に一度だけ出す一言
const rhythmDungeonChooseDoor = (state, index, rand = Math.random) => {
  if (!rhythmDungeonNeedsDoors(state)) return { state, note: '' };
  const door = Array.isArray(state.doors) ? state.doors[index] : null;
  if (!door || !RHYTHM_DUNGEON_ROOMS[door.kind]) return { state, note: '' };
  const kind = door.kind === 'mystery' ? (door.inner || 'normal') : door.kind;
  const base = { ...state, doors: [] };
  if (kind === 'rest' || kind === 'ante' || kind === 'altar' || kind === 'shop' || kind === 'helper') {
    const row = { floor: state.floor, songId: '', diffId: '', level: 0, score: 0, cleared: true, room: kind };
    const next = { ...base, floors: [...state.floors, row], cleared: state.floor, floor: state.floor + 1, room: null };
    if (kind === 'altar') {
      // ライフを払って、レア以上の落とし物(伝説の見込みが高い)
      const item = rhythmDungeonRollItem(next, rand, { minRarity: 'R', legendChance: 0.35, uidSeed: `${state.floor}a` });
      return { state: { ...next, life: Math.max(1, state.life - RHYTHM_DUNGEON_ALTAR_COST), ...rhythmDungeonAddLoot(next, item) }, note: `祭壇にライフを ${RHYTHM_DUNGEON_ALTAR_COST} ささげた` };
    }
    if (kind === 'shop') {
      // 品物は入ったときに決める(開き直しても同じ)。強化3枚・落とし物1つ(めずらしい以上)
      const item = rhythmDungeonRollItem(next, rand, { minRarity: 'U', uidSeed: `${state.floor}s` });
      return { state: { ...next, shopDone: true, shop: { offer: rhythmDungeonBoonChoices(next, rand), item, bought: [] } }, note: '' };
    }
    if (kind === 'helper') return { state: { ...next, buddyNext: true }, note: '助手が次の階を一緒に叩いてくれる' };
    if (kind === 'rest') {
      const heal = RHYTHM_DUNGEON_REST_HEAL;
      const life = Math.min(state.maxLife, state.life + heal), got = life - state.life; // 実際に戻った分を出す(満タンの近くでは300より少ない)
      return { state: { ...next, life }, note: got > 0 ? `休憩所でライフ +${got}${life >= state.maxLife ? '(満タン)' : ''}` : '休憩所。ライフは満タンのまま' };
    }
    return { state: { ...next, swap: true }, note: '' };
  }
  const room = { kind, mystery: door.kind === 'mystery', short: kind === 'treasure', curses: kind === 'curse' && Array.isArray(door.curses) ? door.curses.filter((c) => RHYTHM_DUNGEON_CURSE_BY_ID[c]) : [] };
  const out = { ...base, room };
  if (door.pick && typeof door.pick.songId === 'string') { out.next = { ...door.pick, boss: false }; out.used = [...state.used, door.pick.owner]; }
  return { state: out, note: '' };
};
// 番人の前室: 強化を1つ手放して、3枚から1つ選び直す
const rhythmDungeonSwapBoon = (state, boonId) => {
  if (!state || !state.swap) return state;
  const i = Array.isArray(state.boons) ? state.boons.indexOf(boonId) : -1;
  if (i < 0) return state;
  const boons = [...state.boons.slice(0, i), ...state.boons.slice(i + 1)];
  const next = { ...state, boons, swap: false, picksLeft: 1, offer: [] };
  // 最大ライフ +200 を手放したら上限を戻す(いまのライフは上限まで)
  if (boonId === 'life200') { next.maxLife = Math.max(RHYTHM_DUNGEON_LIFE - rhythmDungeonGearStats(state).lifeCut, state.maxLife - 200); next.life = Math.min(next.maxLife, state.life); }
  return next;
};
const rhythmDungeonSkipSwap = (state) => (state && state.swap ? { ...state, swap: false } : state);
// ===== 段5: ビートPの店・助手が一緒に叩く・レーン入れ替え・片手だけ =====
// 店で買えるか(ビートPは画面側が払う。ここは潜りの状態だけを見る)。what … 'heal' | 'boon' | 'item'
const rhythmDungeonShopCan = (state, what, boonId = '') => {
  const sh = state && state.shop;
  if (!sh || !RHYTHM_DUNGEON_SHOP_PRICES[what] || (Array.isArray(sh.bought) && sh.bought.includes(what))) return false;
  if (what === 'heal') return Number(state.life) < Number(state.maxLife);
  if (what === 'boon') { const b = RHYTHM_DUNGEON_BOON_BY_ID[boonId]; return !!b && Array.isArray(sh.offer) && sh.offer.includes(boonId) && !(b.max && rhythmDungeonBoonCount(state.boons, boonId) >= b.max); }
  return !!sh.item && (Array.isArray(state.loot) ? state.loot.length : 0) < RHYTHM_DUNGEON_LOOT_RUN_MAX;
};
// 買った後の状態(払えたあとに呼ぶ)。落とし物は「拾った」画面を出す(found)
const rhythmDungeonShopBuy = (state, what, boonId = '') => {
  if (!rhythmDungeonShopCan(state, what, boonId)) return state;
  const shop = { ...state.shop, bought: [...(state.shop.bought || []), what] };
  if (what === 'heal') return { ...state, shop, life: Math.min(state.maxLife, state.life + RHYTHM_DUNGEON_SHOP_HEAL) };
  if (what === 'boon') {
    const next = { ...state, shop, boons: [...state.boons, boonId] };
    if (boonId === 'life200') { next.maxLife = state.maxLife + 200; next.life = Math.min(next.maxLife, state.life + 200); }
    return next;
  }
  return { ...state, shop, ...rhythmDungeonAddLoot(state, state.shop.item) };
};
const rhythmDungeonShopLeave = (state) => (state && state.shop ? { ...state, shop: null } : state);
// 助手が叩くレーン(階ごとに決まる。両はしより内側を多めに)
const RHYTHM_DUNGEON_BUDDY_LANES = Object.freeze([2, 3, 1, 4, 2, 3, 0, 5]);
const rhythmDungeonBuddyLane = (state) => {
  if (!state || !state.v2 || !(state.buddyNext || rhythmDungeonBoonCount(state.boons, 'buddy') > 0)) return null;
  return RHYTHM_DUNGEON_BUDDY_LANES[Math.max(0, Math.floor(Number(state.floor) || 0)) % RHYTHM_DUNGEON_BUDDY_LANES.length];
};
// 助手が叩くノーツ: 真ん中がそのレーンにある地上のタップ・フリック・ホールド(形の変わるホールド・スライド・空中は叩かない)
//   ★レーンの中に収まるノーツだけにすると、細いレーン(12本・幅1〜4)の譜面ではほとんどのノーツが隣へはみ出していて、
//   助手が何も叩かず、そのレーンを任せた人が MISS になった(12/14 遊んだ人の報告)。真ん中で決めると、どのノーツもちょうど1本のレーンに入る
const rhythmDungeonBuddyNotes = (notes, lane) => {
  if (!Array.isArray(notes) || !Number.isInteger(lane)) return [];
  return notes.filter((n) => {
    if (!n || !['TAP', 'FLICK', 'HOLD'].includes(n.type) || Array.isArray(n.holdPoints) || Number(n.skyHeight) > 0) return false;
    const w = Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2;
    const sub = Number(n.subLane);
    if (Number.isFinite(sub)) { const c = (sub + w / 2) / 2; return c >= lane && c < lane + 1; }
    return Number(n.lane) === lane;
  });
};
// 呪い「レーン入れ替え」「片手だけ」で譜面を作り変える。元の譜面は書き換えない。消したノーツの分だけ totalNotes も合わせる
//   レーンの位置は 0〜6 の座標で考える(レーン i の真ん中は i+0.5・サブレーン s は s/2)
const RHYTHM_DUNGEON_HALF = 3;
const rhythmDungeonNoteSpan = (n) => {
  const w = Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2;
  let lo = Infinity, hi = -Infinity;
  const put = (a, b) => { if (Number.isFinite(a) && Number.isFinite(b)) { lo = Math.min(lo, a, b); hi = Math.max(hi, a, b); } };
  if (n.type === 'SLIDE') {
    const c = (x, pw) => put(Number(x) + 0.5 - pw / 4, Number(x) + 0.5 + pw / 4);
    c(n.lane, w); c(n.endLane, w);
    for (const p of Array.isArray(n.slidePoints) ? n.slidePoints : []) if (p) c(p.lane, Number(p.subLaneWidth) > 0 ? Number(p.subLaneWidth) : w);
  } else if (Number.isFinite(Number(n.subLane))) {
    put(Number(n.subLane) / 2, (Number(n.subLane) + w) / 2);
    for (const p of Array.isArray(n.holdPoints) ? n.holdPoints : []) if (p && Number.isFinite(Number(p.subLane))) { const pw = Number(p.subLaneWidth) > 0 ? Number(p.subLaneWidth) : w; put(Number(p.subLane) / 2, (Number(p.subLane) + pw) / 2); }
  } else put(Number(n.lane), Number(n.lane) + 1);
  return Number.isFinite(lo) ? [lo, hi] : [0, 6];
};
// 座標の写し方 map(x) でノーツを動かす。flip … 左右が反対になる(払う向き・手の色も入れ替える)
const rhythmDungeonMoveNote = (n, map, flip) => {
  const next = { ...n };
  const laneOf = (x) => map(Number(x) + 0.5) - 0.5;
  const subOf = (s, w) => 2 * Math.min(map(s / 2), map((s + w) / 2));
  const w = Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2;
  if (Number.isFinite(Number(n.lane))) next.lane = laneOf(n.lane);
  if (Number.isFinite(Number(n.endLane))) next.endLane = laneOf(n.endLane);
  if (Number.isFinite(Number(n.subLane))) next.subLane = subOf(Number(n.subLane), w);
  if (Array.isArray(n.slidePoints)) next.slidePoints = n.slidePoints.map((p) => (p && Number.isFinite(Number(p.lane)) ? { ...p, lane: laneOf(p.lane) } : p));
  if (Array.isArray(n.holdPoints)) next.holdPoints = n.holdPoints.map((p) => { if (!p || !Number.isFinite(Number(p.subLane))) return p; const pw = Number(p.subLaneWidth) > 0 ? Number(p.subLaneWidth) : w; return { ...p, subLane: subOf(Number(p.subLane), pw) }; });
  if (Array.isArray(n.decor)) next.decor = n.decor.map((line) => (Array.isArray(line) ? line.map((p) => (p && Number.isFinite(Number(p.lane)) ? { ...p, lane: Math.max(0, Math.min(5, laneOf(p.lane))) } : p)) : line));
  if (flip) {
    if (n.flickDir === 'left') next.flickDir = 'right'; else if (n.flickDir === 'right') next.flickDir = 'left';
    if (n.hand === 'L') next.hand = 'R'; else if (n.hand === 'R') next.hand = 'L';
  }
  return next;
};
const rhythmDungeonTransformChart = (chart, curses) => {
  const list = Array.isArray(curses) ? curses : [];
  const swap = list.includes('swap'), one = list.includes('onehand');
  if (!chart || !Array.isArray(chart.notes) || (!swap && !one)) return chart;
  const H = RHYTHM_DUNGEON_HALF, eps = 1e-6;
  let notes = chart.notes;
  if (swap) notes = notes.map((n) => {
    if (!n || typeof n !== 'object') return n;
    const [lo, hi] = rhythmDungeonNoteSpan(n);
    if (hi <= H + eps) return rhythmDungeonMoveNote(n, (x) => x + H, false);
    if (lo >= H - eps) return rhythmDungeonMoveNote(n, (x) => x - H, false);
    return n; // 真ん中をまたぐノーツはそのまま
  });
  if (one) {
    // 右の半分は左へ折り返す(鏡写し)。真ん中をまたぐ形の変わらないノーツは左へ寄せる。またぐスライド・形の変わるホールドは消す
    const moved = [];
    for (const n of notes) {
      if (!n || typeof n !== 'object') continue;
      const [lo, hi] = rhythmDungeonNoteSpan(n);
      if (hi <= H + eps) { moved.push(n); continue; }
      if (lo >= H - eps) { moved.push(rhythmDungeonMoveNote(n, (x) => 2 * H - x, true)); continue; }
      if (n.type === 'SLIDE' || Array.isArray(n.holdPoints) || !Number.isFinite(Number(n.subLane))) continue;
      const w = Math.min(2 * H, Number(n.subLaneWidth) > 0 ? Number(n.subLaneWidth) : 2);
      const sub = Math.max(0, Math.min(Number(n.subLane), 2 * H - w));
      moved.push({ ...n, subLane: sub, subLaneWidth: w, lane: Math.min(H - 1, Math.floor(sub / 2)) });
    }
    // 重なる分を間引く(同じ所で 80ms 以内・押さえている帯の中に来る物)
    moved.sort((a, b) => Number(a.timeMs) - Number(b.timeMs));
    const kept = [], live = [];
    for (const n of moved) {
      const t = Number(n.timeMs), e = Number(n.endTimeMs) > t ? Number(n.endTimeMs) : t;
      const [lo, hi] = rhythmDungeonNoteSpan(n);
      for (let i = live.length - 1; i >= 0; i--) if (live[i].e + 80 < t) live.splice(i, 1);
      const clash = live.some((k) => lo < k.hi - eps && k.lo < hi - eps && (Math.abs(t - k.t) < 80 || (t >= k.t && t <= k.e + 40)));
      if (clash) continue;
      kept.push(n); live.push({ t, e, lo, hi });
    }
    notes = kept;
  }
  return { ...chart, notes, totalNotes: notes.length };
};
// ===== 落とし物(違う遊び 段2・r1210-102)。社長の方向: すべて持ち越し(保存は段3で mh_rhythm_dungeon_gear_v1 に足す) =====
// 1つの形: { uid, base, rarity:'N'|'U'|'R'|'L', affixes:[{k,v}], plus, floor, isNew }。決まった効果は base、刻印は affixes(ふつう0・めずらしい1・レア2・伝説2)
const RHYTHM_DUNGEON_RARITIES = Object.freeze([
  Object.freeze({ id: 'N', name: 'ふつう', affixes: 0, weight: 60 }),
  Object.freeze({ id: 'U', name: 'めずらしい', affixes: 1, weight: 28 }),
  Object.freeze({ id: 'R', name: 'レア', affixes: 2, weight: 10 }),
  Object.freeze({ id: 'L', name: '伝説', affixes: 2, weight: 2 }),
]);
const RHYTHM_DUNGEON_RARITY_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_RARITIES.map((r) => [r.id, r])));
const RHYTHM_DUNGEON_RARITY_ORDER = Object.freeze(['N', 'U', 'R', 'L']);
const RHYTHM_DUNGEON_SLOTS = Object.freeze([
  Object.freeze({ id: 'arm', name: '腕' }), Object.freeze({ id: 'chest', name: '胸' }), Object.freeze({ id: 'charm', name: 'お守り' }),
]);
// 決まった効果(fx)。art … 絵(src: モンスターの顔の絵 / assistant: 助手の id)。only … 落ちる所の決まり(boss10 … B10 から先のボス / deep50 … 無限回廊の B50 から先)。
// later … 演奏の中の入口(段4)ができるまで落とさない
const RHYTHM_DUNGEON_GEAR_BASES = Object.freeze([
  Object.freeze({ id: 'mochi_band', slot: 'arm', rarity: 'N', name: 'もち肌の腕輪', art: { src: 'images/monster-icons/face/mocchi.png' }, fx: { life: 100 }, desc: '最大ライフ +100' }),
  Object.freeze({ id: 'suezo_lens', slot: 'chest', rarity: 'N', name: '大目玉のレンズ', art: { src: 'images/monster-icons/face/suezo.png' }, fx: { coverHalf: 1 }, desc: '「急に現れる」の幕が半分' }),
  Object.freeze({ id: 'ham_pouch', slot: 'charm', rarity: 'N', name: 'ほお袋の巾着', art: { src: 'images/monster-icons/face/ham.png' }, fx: { drop: 5 }, desc: '落とし物の出る見込み +5%' }),
  Object.freeze({ id: 'oboro_leaf', slot: 'charm', rarity: 'N', name: '霧の葉', art: { src: 'images/monster-icons/oboro.png' }, fx: { heavyImmune: 1 }, desc: '「重い一打」の呪いが効かない' }),
  Object.freeze({ id: 'tiger_claw', slot: 'arm', rarity: 'U', name: '雷の爪', art: { src: 'images/monster-icons/face/tiger.png' }, fx: { claw: 3 }, desc: '50コンボごとに点数 +3%' }),
  Object.freeze({ id: 'pixie_feather', slot: 'chest', rarity: 'U', name: 'ピクシーの羽飾り', art: { src: 'images/monster-icons/face/pixie.png' }, fx: { chainHeal: 10 }, desc: 'CHAIN SLIDE をなぞり切るとライフ +10' }),
  Object.freeze({ id: 'mia_score', slot: 'charm', rarity: 'U', name: 'ミーアの歌譜', art: { src: 'images/monster-icons/face/mia.png' }, fx: { marvHeal: 15 }, desc: '越えたとき MARVELOUS 20回ごとにライフ +15' }),
  Object.freeze({ id: 'golem_plate', slot: 'chest', rarity: 'R', name: '番人の石の胸当て', art: { src: 'images/monster-icons/face/golem.png' }, fx: { shield: 1 }, desc: 'MISS を1回 GOOD に(階ごと)' }),
  Object.freeze({ id: 'zan_guard', slot: 'arm', rarity: 'R', name: '二刀の鍔', art: { src: 'images/monster-icons/face/zan.png' }, fx: { zanBoss: 1 }, desc: '無限回廊で、ボスの階を FULL COMBO で越えると強化をもう1つ' }),
  Object.freeze({ id: 'monol_mirror', slot: 'charm', rarity: 'L', name: '黒い鏡', art: { src: 'images/monster-icons/monol.png' }, fx: { reflect: 1 }, desc: '呪いを1つ跳ね返す(ほうびは残る)' }),
  Object.freeze({ id: 'guard_crown', slot: 'chest', rarity: 'L', name: '欠けた番人の冠', art: { src: 'images/monster-icons/face/golem.png' }, fx: { crown: 1 }, desc: 'ボスの階の点数 ×1.5・減りも +25%', only: 'boss10' }),
  Object.freeze({ id: 'green_shard', slot: 'charm', rarity: 'L', name: '緑の影のかけら', art: { src: 'images/monster-icons/face/plant.png' }, fx: { extraDoor: 1 }, desc: '分かれ道の扉が1つ増える', only: 'deep50' }),
  Object.freeze({ id: 'charm_mua', slot: 'charm', rarity: 'L', name: 'みゅあのお守り', art: { assistant: 'mua' }, fx: { shield: 3 }, desc: '1曲に3回、MISS を GOOD に拾ってくれる' }),
  Object.freeze({ id: 'charm_kiki', slot: 'charm', rarity: 'L', name: 'ききのお守り', art: { assistant: 'kiki' }, fx: { shield: 3 }, desc: '1曲に3回、MISS を GOOD に拾ってくれる' }),
  Object.freeze({ id: 'charm_momosuke', slot: 'charm', rarity: 'L', name: 'もものお守り', art: { assistant: 'momosuke' }, fx: { shield: 3 }, desc: '1曲に3回、MISS を GOOD に拾ってくれる' }),
  Object.freeze({ id: 'charm_atsu', slot: 'charm', rarity: 'L', name: 'あつのお守り', art: { assistant: 'atsu' }, fx: { shield: 3 }, desc: '1曲に3回、MISS を GOOD に拾ってくれる' }),
  // ききのリボン(社長 12/17・台帳 r1217-008・案A「押し切り」): おとなしいのに火力で押し切るききらしく、点数が上がるかわりに打たれ弱くなる。
  //   レア度ごとに1つずつ(落とし物はレア度の表から引くので、名前と絵が同じ品を4つ置く)。lifeCut … 最大ライフを減らす(鍛えても増えない)。
  //   ききのお守り(MISS を拾う)は並べて残す(案1)。ビートクエストにも同じ名前と絵の品がある(39-beat-quest-turn.jsx)
  Object.freeze({ id: 'kiki_ribbon_n', slot: 'charm', rarity: 'N', name: 'ききのリボン', art: { src: 'images/accessory/kiki-ribbon-N.webp' }, fx: { score: 2 }, desc: '点数 +2%' }),
  Object.freeze({ id: 'kiki_ribbon_u', slot: 'charm', rarity: 'U', name: 'ききのリボン', art: { src: 'images/accessory/kiki-ribbon-U.webp' }, fx: { score: 3, lifeCut: 20 }, desc: '点数 +3%・最大ライフ −20' }),
  Object.freeze({ id: 'kiki_ribbon_r', slot: 'charm', rarity: 'R', name: 'ききのリボン', art: { src: 'images/accessory/kiki-ribbon-R.webp' }, fx: { score: 4, lifeCut: 40 }, desc: '点数 +4%・最大ライフ −40' }),
  Object.freeze({ id: 'kiki_ribbon_l', slot: 'charm', rarity: 'L', name: 'ききのリボン', art: { src: 'images/accessory/kiki-ribbon-L.webp' }, fx: { score: 6, lifeCut: 60 }, desc: '点数 +6%・最大ライフ −60' }),
]);
const RHYTHM_DUNGEON_GEAR_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_GEAR_BASES.map((b) => [b.id, b])));
// 刻印(ランダムな効果)。lo〜hi の整数
const RHYTHM_DUNGEON_AFFIXES = Object.freeze([
  Object.freeze({ k: 'life', lo: 30, hi: 80, label: (v) => `最大ライフ +${v}` }),
  Object.freeze({ k: 'heal', lo: 10, hi: 30, label: (v) => `階ごとに回復 +${v}` }),
  Object.freeze({ k: 'score', lo: 1, hi: 3, label: (v) => `点数 +${v}%` }),
  Object.freeze({ k: 'boss', lo: 5, hi: 15, label: (v) => `ボスの階の減り −${v}%` }),
  Object.freeze({ k: 'curse', lo: 10, hi: 30, label: (v) => `呪いのほうび +${v}%` }),
]);
const RHYTHM_DUNGEON_AFFIX_BY_K = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_AFFIXES.map((a) => [a.k, a])));
const RHYTHM_DUNGEON_DROP_BASE = 15;       // 普通の階で落とし物が出る見込み(%)
const RHYTHM_DUNGEON_LOOT_RUN_MAX = 30;    // 1回の潜りで拾える数の上限(持ち物の上限は段3)
// いま付けている物(潜りの中の装備)。run.gear … { arm, chest, charm } に uid。run.loot の中から引く
const rhythmDungeonEquipped = (state) => {
  const loot = Array.isArray(state && state.loot) ? state.loot : [];
  const g = state && state.gear && typeof state.gear === 'object' ? state.gear : {};
  return RHYTHM_DUNGEON_SLOTS.map((sl) => loot.find((it) => it && it.uid === g[sl.id]) || null).filter(Boolean);
};
// 付けている物の効果を足し合わせる(鍛えた数 plus は段3。決まった効果の数字に +10%/段)
const rhythmDungeonGearStats = (state) => {
  const out = { life: 0, heal: 0, score: 0, boss: 0, curse: 0, drop: 0, shield: 0, coverHalf: 0, heavyImmune: 0, claw: 0, marvHeal: 0, zanBoss: 0, reflect: 0, crown: 0, extraDoor: 0, chainHeal: 0, lifeCut: 0 };
  for (const it of rhythmDungeonEquipped(state)) {
    const b = RHYTHM_DUNGEON_GEAR_BY_ID[it.base]; if (!b) continue;
    const up = 1 + 0.1 * Math.max(0, Math.min(5, Number(it.plus) || 0));
    for (const [k, v] of Object.entries(b.fx)) out[k] = (out[k] || 0) + (['life', 'drop', 'claw', 'marvHeal', 'chainHeal'].includes(k) ? Math.round(v * up) : v);
    if (b.fx.lifeCut > 0) out.life -= b.fx.lifeCut; // ききのリボン: 最大ライフを減らす分(鍛えても増えない)
    for (const a of Array.isArray(it.affixes) ? it.affixes : []) if (a && RHYTHM_DUNGEON_AFFIX_BY_K[a.k] && Number.isFinite(Number(a.v))) out[a.k] += Number(a.v);
  }
  out.boss = Math.min(60, out.boss);
  return out;
};
// 落とし物を1つ作る。opts: minRarity … これより下は出さない / up … レア度が1段上がる見込み(0〜1)/ legendChance … 伝説の見込みを上書き / boss … ボスの階 / uidSeed
const rhythmDungeonRollItem = (state, rand = Math.random, opts = {}) => {
  const r = () => { const v = Number(rand()); return Number.isFinite(v) ? v : 0; };
  let rarity;
  if (Number.isFinite(opts.legendChance) && r() < opts.legendChance) rarity = 'L';
  else {
    const total = RHYTHM_DUNGEON_RARITIES.reduce((n, x) => n + x.weight, 0);
    let t = r() * total; rarity = 'N';
    for (const x of RHYTHM_DUNGEON_RARITIES) { if (t < x.weight) { rarity = x.id; break; } t -= x.weight; }
  }
  let idx = RHYTHM_DUNGEON_RARITY_ORDER.indexOf(rarity);
  if (opts.up && r() < opts.up) idx = Math.min(3, idx + 1);
  idx = Math.max(idx, RHYTHM_DUNGEON_RARITY_ORDER.indexOf(opts.minRarity || 'N'));
  rarity = RHYTHM_DUNGEON_RARITY_ORDER[idx];
  const f = Number(state && state.floor) || 1;
  const endless = state && rhythmDungeonIsEndless(state.course);
  const can = (b) => !b.later && (!b.only || (b.only === 'boss10' && opts.boss && f >= 10) || (b.only === 'deep50' && endless && f >= 50));
  let pool = RHYTHM_DUNGEON_GEAR_BASES.filter((b) => b.rarity === rarity && can(b));
  if (!pool.length) pool = RHYTHM_DUNGEON_GEAR_BASES.filter((b) => b.rarity === 'N' && can(b));
  const base = pool[rhythmDungeonRandIndex(r, pool.length)];
  const keys = RHYTHM_DUNGEON_AFFIXES.map((a) => a.k);
  const affixes = [];
  for (let i = 0; i < RHYTHM_DUNGEON_RARITY_BY_ID[rarity].affixes && keys.length; i++) {
    const a = RHYTHM_DUNGEON_AFFIX_BY_K[keys.splice(rhythmDungeonRandIndex(r, keys.length), 1)[0]];
    affixes.push({ k: a.k, v: a.lo + Math.floor(r() * (a.hi - a.lo + 1)) });
  }
  const uid = `${Date.now().toString(36)}${String(opts.uidSeed || f)}${Math.floor(r() * 1e9).toString(36)}`.replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
  return { uid, base: base.id, rarity, affixes, plus: 0, floor: f, isNew: true };
};
// 越えた階で落とし物が出るか。宝箱の部屋・ボスはかならず(ボスはレア以上)。呪いの部屋はレア度が上がりやすい
const rhythmDungeonFloorDrop = (state, rand = Math.random) => {
  if (!state || !state.v2) return null;
  const room = state.room ? state.room.kind : 'normal';
  const boss = rhythmDungeonRunBoss(state);
  const cursed = rhythmDungeonRoomCurses(state) > 0;
  // 伝説の見込み: 前の形は B10 から(中級・上級・HELL の最後のボスと無限回廊の深い階)。新しい形はその段の最後のボス(初級は前と同じく無し)
  const deepBoss = boss && (Number(state.floor) >= 10 || (rhythmDungeonRunTotal(state) > 0 && state.course !== 'beginner'));
  const g = rhythmDungeonGearStats(state);
  if (!(boss || room === 'treasure')) { const v = Number(rand()); if (!((Number.isFinite(v) ? v : 1) * 100 < RHYTHM_DUNGEON_DROP_BASE + g.drop)) return null; }
  return rhythmDungeonRollItem(state, rand, { minRarity: boss ? 'R' : 'N', up: cursed || state.slainNow === true ? 0.5 : 0, boss, legendChance: deepBoss ? 0.25 : undefined });
};
// 拾った物を潜りの持ち物へ(上限を超えたら拾わない)。戻り値は state に足す項目
// 拾った物がいっぱい(もう拾えない)
const rhythmDungeonLootFull = (state) => (Array.isArray(state && state.loot) ? state.loot.length : 0) >= RHYTHM_DUNGEON_LOOT_RUN_MAX;
const rhythmDungeonAddLoot = (state, item) => {
  const loot = Array.isArray(state.loot) ? state.loot : [];
  if (!item || loot.length >= RHYTHM_DUNGEON_LOOT_RUN_MAX) return { loot, found: null };
  return { loot: [...loot, item], found: item };
};
// 付ける(同じ枠の物と入れ替え)。最大ライフの差はその場で上限といまのライフへ
const rhythmDungeonEquip = (state, uid) => {
  const it = (Array.isArray(state && state.loot) ? state.loot : []).find((x) => x && x.uid === uid);
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  if (!b) return state;
  const st0 = rhythmDungeonGearStats(state), before = st0.life;
  const next = { ...state, gear: { ...(state.gear || {}), [b.slot]: uid } };
  const st1 = rhythmDungeonGearStats(next), diff = st1.life - before;
  // 今のライフに足すのは、増やす物(life)が増えた分だけ。ききのリボンの減らす分(lifeCut)を外しても今のライフは増えない(付け替えで回復しない)
  const gain = (st1.life + st1.lifeCut) - (before + st0.lifeCut);
  // 下限は始まりのライフから、付けている物の減らす分(lifeCut)を引いた所(付け外しでライフが増えない)
  next.maxLife = Math.max(RHYTHM_DUNGEON_LIFE - rhythmDungeonGearStats(next).lifeCut, state.maxLife + diff);
  next.life = Math.max(1, Math.min(next.maxLife, state.life + Math.max(0, Math.min(diff, gain))));
  return next;
};
// 落とし物の説明の行(決まった効果 + 刻印)
const rhythmDungeonItemLines = (it) => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  if (!b) return [];
  return [{ kind: 'main', text: b.desc }, ...(Array.isArray(it.affixes) ? it.affixes : []).filter((a) => a && RHYTHM_DUNGEON_AFFIX_BY_K[a.k]).map((a) => ({ kind: 'sub', text: RHYTHM_DUNGEON_AFFIX_BY_K[a.k].label(a.v) }))];
};
// ===== 刻印の名前(ハクスラの追加 その2・台帳 r1211-012)。数字は変えず、名前だけ付ける =====
// 1つめの刻印 → 頭に付く言葉(接頭語)、2つめの刻印 → 後ろに付く言葉(接尾語)。保存はしない(刻印から毎回作る)
const RHYTHM_DUNGEON_AFFIX_NAMES = Object.freeze({ // 頭は4字まで・後ろは2字まで(拾った画面の題が 320 幅に収まるように)
  life: Object.freeze({ pre: '頑丈な', suf: '不屈' }),
  heal: Object.freeze({ pre: '癒やしの', suf: '泉' }),
  score: Object.freeze({ pre: '冴えた', suf: '星' }),
  boss: Object.freeze({ pre: '狩人の', suf: '討伐' }),
  curse: Object.freeze({ pre: '魔除けの', suf: '破魔' }),
});
// named … 名前を付けるか(公開の印。偽なら元の名前だけ)
const rhythmDungeonItemName = (it, named = true) => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  if (!b) return '';
  const af = named && Array.isArray(it.affixes) ? it.affixes.filter((a) => a && RHYTHM_DUNGEON_AFFIX_NAMES[a.k]) : [];
  const pre = af[0] ? `${RHYTHM_DUNGEON_AFFIX_NAMES[af[0].k].pre} ` : '';
  const suf = af[1] && af[1].k !== af[0].k ? `・${RHYTHM_DUNGEON_AFFIX_NAMES[af[1].k].suf}` : '';
  return `${pre}${b.name}${suf}`;
};
// ===== 付けている物との比べ(ハクスラの追加 その3) =====
// 1つだけ付けたときの効果を比べ、上がる所・下がる所を返す。[{ up: true|false, text }](数字の効果を先に・大きい順は付けない)
const RHYTHM_DUNGEON_COMPARE_NUM = Object.freeze([
  Object.freeze({ k: 'life', label: (v) => `最大ライフ ${v > 0 ? '+' : '−'}${Math.abs(v)}` }),
  Object.freeze({ k: 'heal', label: (v) => `階ごとの回復 ${v > 0 ? '+' : '−'}${Math.abs(v)}` }),
  Object.freeze({ k: 'score', label: (v) => `点数 ${v > 0 ? '+' : '−'}${Math.abs(v)}%` }),
  Object.freeze({ k: 'boss', label: (v) => `ボスの階の減り ${v > 0 ? '−' : '+'}${Math.abs(v)}%` }),
  Object.freeze({ k: 'curse', label: (v) => `呪いのほうび ${v > 0 ? '+' : '−'}${Math.abs(v)}%` }),
  Object.freeze({ k: 'drop', label: (v) => `落とし物の見込み ${v > 0 ? '+' : '−'}${Math.abs(v)}%` }),
  Object.freeze({ k: 'shield', label: (v) => `MISS を GOOD に ${v > 0 ? '+' : '−'}${Math.abs(v)}回` }),
  Object.freeze({ k: 'claw', label: (v) => `50コンボごとの点数 ${v > 0 ? '+' : '−'}${Math.abs(v)}%` }),
  Object.freeze({ k: 'marvHeal', label: (v) => `MARVELOUS の回復 ${v > 0 ? '+' : '−'}${Math.abs(v)}` }),
  Object.freeze({ k: 'chainHeal', label: (v) => `なぞり切りの回復 ${v > 0 ? '+' : '−'}${Math.abs(v)}` }),
]);
const RHYTHM_DUNGEON_COMPARE_FLAGS = Object.freeze(['coverHalf', 'heavyImmune', 'zanBoss', 'reflect', 'crown', 'extraDoor']);
const rhythmDungeonItemAlone = (it) => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base];
  return rhythmDungeonGearStats(b ? { loot: [it], gear: { [b.slot]: it.uid } } : {});
};
// next … 付けようとしている物 / now … いま付けている物(無ければ null)
const rhythmDungeonCompareItems = (next, now) => {
  const a = rhythmDungeonItemAlone(next), z = rhythmDungeonItemAlone(now);
  const out = [];
  for (const c of RHYTHM_DUNGEON_COMPARE_NUM) { const d = (a[c.k] || 0) - (z[c.k] || 0); if (d) out.push({ up: d > 0, text: c.label(d) }); }
  const nb = next && RHYTHM_DUNGEON_GEAR_BY_ID[next.base], zb = now && RHYTHM_DUNGEON_GEAR_BY_ID[now.base];
  const flagOf = (st) => RHYTHM_DUNGEON_COMPARE_FLAGS.filter((k) => st[k] > 0).join();
  if (flagOf(a) !== flagOf(z)) {
    if (nb && RHYTHM_DUNGEON_COMPARE_FLAGS.some((k) => a[k] > 0 && !(z[k] > 0))) out.push({ up: true, text: nb.desc });
    if (zb && RHYTHM_DUNGEON_COMPARE_FLAGS.some((k) => z[k] > 0 && !(a[k] > 0))) out.push({ up: false, text: zb.desc });
  }
  return out;
};
const rhythmDungeonNormalizeItem = (raw) => {
  if (!raw || typeof raw !== 'object' || !RHYTHM_DUNGEON_GEAR_BY_ID[raw.base] || typeof raw.uid !== 'string' || !/^[A-Za-z0-9]{4,40}$/.test(raw.uid)) return null;
  const rarity = RHYTHM_DUNGEON_RARITY_BY_ID[raw.rarity] ? raw.rarity : RHYTHM_DUNGEON_GEAR_BY_ID[raw.base].rarity;
  const affixes = (Array.isArray(raw.affixes) ? raw.affixes : []).filter((a) => a && RHYTHM_DUNGEON_AFFIX_BY_K[a.k] && Number.isFinite(Number(a.v)))
    .slice(0, 3).map((a) => { const d = RHYTHM_DUNGEON_AFFIX_BY_K[a.k]; return { k: a.k, v: Math.max(d.lo, Math.min(d.hi, Math.round(Number(a.v)))) }; });
  const n = (v, lo, hi) => (Number.isFinite(Number(v)) ? Math.max(lo, Math.min(hi, Math.floor(Number(v)))) : lo);
  return { uid: raw.uid, base: raw.base, rarity, affixes, plus: n(raw.plus, 0, 5), floor: n(raw.floor, 0, 9999), isNew: raw.isNew === true, ...(raw.lock === true ? { lock: true } : {}) };
};

// ===== 持ち帰り・持ち込み・分解・鍛える(段3・社長の方向「すべて持ち越し」) =====
const RHYTHM_DUNGEON_BAG_MAX = 60;          // 持ち物の上限。超えた分は持ち帰るときに音のかけらへ
const RHYTHM_DUNGEON_SHARD_GAIN = Object.freeze({ N: 2, U: 4, R: 8, L: 15 }); // 分解でもらう音のかけら
const RHYTHM_DUNGEON_FORGE_COST = Object.freeze({ N: 4, U: 6, R: 10, L: 16 }); // 鍛える1段ぶん(× 次の段の数)
const RHYTHM_DUNGEON_PLUS_MAX = 5;
const RHYTHM_DUNGEON_SHARD_MAX = 999999;
const rhythmDungeonNormalizeGear = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const seen = new Set(); const items = [];
  for (const it of Array.isArray(src.items) ? src.items : []) { const n = rhythmDungeonNormalizeItem(it); if (n && !seen.has(n.uid)) { seen.add(n.uid); items.push(n); } }
  const shards = Number.isFinite(Number(src.shards)) ? Math.max(0, Math.min(RHYTHM_DUNGEON_SHARD_MAX, Math.floor(Number(src.shards)))) : 0;
  return { items: items.slice(0, RHYTHM_DUNGEON_BAG_MAX), shards };
};
// 付けている3つ。持ち物に無い・枠が合わない物は外す
const rhythmDungeonNormalizeLoadout = (raw, gear) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const items = gear && Array.isArray(gear.items) ? gear.items : [];
  const out = {};
  for (const sl of RHYTHM_DUNGEON_SLOTS) { const it = typeof src[sl.id] === 'string' ? items.find((x) => x.uid === src[sl.id]) : null; if (it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base].slot === sl.id) out[sl.id] = it.uid; }
  return out;
};
// 潜り始めに付けている物を持ち込む。bare … 素潜り(無限回廊で選べる)。geared … 1つでも持ち込んだら真(週間ランキングを分ける)
const rhythmDungeonCarryIn = (run, gear, loadout, bare = false) => {
  if (!run || !run.v2) return run;
  const g = rhythmDungeonNormalizeGear(gear); const lo = bare ? {} : rhythmDungeonNormalizeLoadout(loadout, g);
  const carried = RHYTHM_DUNGEON_SLOTS.map((sl) => lo[sl.id]).filter(Boolean);
  const loot = carried.map((uid) => ({ ...g.items.find((x) => x.uid === uid), isNew: false }));
  const next = { ...run, loot, gear: { ...lo }, carried, geared: carried.length > 0, ...(bare ? { bare: true } : {}) };
  const life = rhythmDungeonGearStats(next).life;
  return { ...next, maxLife: RHYTHM_DUNGEON_LIFE + life, life: RHYTHM_DUNGEON_LIFE + life };
};
// 潜りを終えたら、拾った物(持ち込んだ物は除く)を持ち物へ。入りきらない分は音のかけらへ。戻り値 { gear, brought, overflow }
const rhythmDungeonBringHome = (gear, run) => {
  const g = rhythmDungeonNormalizeGear(gear);
  if (!run || !run.v2) return { gear: g, brought: 0, overflow: 0 };
  const carried = new Set(Array.isArray(run.carried) ? run.carried : []);
  const have = new Set(g.items.map((x) => x.uid));
  const found = (Array.isArray(run.loot) ? run.loot : []).map(rhythmDungeonNormalizeItem).filter((it) => it && !carried.has(it.uid) && !have.has(it.uid));
  const room = Math.max(0, RHYTHM_DUNGEON_BAG_MAX - g.items.length);
  const keep = found.slice(0, room).map((it) => ({ ...it, isNew: true }));
  const over = found.slice(room);
  const shards = Math.min(RHYTHM_DUNGEON_SHARD_MAX, g.shards + over.reduce((n, it) => n + RHYTHM_DUNGEON_SHARD_GAIN[it.rarity], 0));
  return { gear: { items: [...g.items, ...keep], shards }, brought: keep.length, overflow: over.length };
};
// 分解(付けている物・鍵をかけた物は分解しない)
const rhythmDungeonSalvage = (gear, loadout, uid) => {
  const g = rhythmDungeonNormalizeGear(gear);
  const it = g.items.find((x) => x.uid === uid);
  if (!it || it.lock || Object.values(loadout || {}).includes(uid)) return g;
  return { items: g.items.filter((x) => x.uid !== uid), shards: Math.min(RHYTHM_DUNGEON_SHARD_MAX, g.shards + RHYTHM_DUNGEON_SHARD_GAIN[it.rarity]) };
};
// 鍛えると上がる効果(rhythmDungeonGearStats の「+10%/段」と同じ5つ)。これを持たない装備は、鍛えても何も変わらないので鍛えられない(2026-12-22 総点検88番)
const RHYTHM_DUNGEON_FORGE_LABELS = Object.freeze({ life: (v) => `最大ライフ +${v}`, drop: (v) => `落とし物 +${v}%`, claw: (v) => `点数 +${v}%`, marvHeal: (v) => `ライフ +${v}`, chainHeal: (v) => `ライフ +${v}` });
const rhythmDungeonCanForge = (it) => { const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base]; return !!b && Object.keys(b.fx).some((k) => RHYTHM_DUNGEON_FORGE_LABELS[k]); };
// 鍛えた装備の、いまの効果の1行(鍛えていない・鍛えられない物は空)
const rhythmDungeonForgedText = (it) => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base]; const plus = Math.max(0, Math.min(RHYTHM_DUNGEON_PLUS_MAX, Number(it && it.plus) || 0));
  if (!b || !plus) return '';
  const now = Object.entries(b.fx).filter(([k]) => RHYTHM_DUNGEON_FORGE_LABELS[k]).map(([k, v]) => RHYTHM_DUNGEON_FORGE_LABELS[k](Math.round(v * (1 + 0.1 * plus))));
  return now.length ? `鍛えて いまは ${now.join('・')}` : '';
};
// 鍛える前に見せる「今 → 次」の1行。数字は演奏で使う計算(rhythmDungeonGearStats)から出す。整数に丸めて変わらない段は「変化なし」。鍛えられない物・+5 は空(2026-12-26)
const rhythmDungeonForgeNextText = (it) => {
  const b = it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base]; const plus = Math.max(0, Math.min(RHYTHM_DUNGEON_PLUS_MAX, Number(it && it.plus) || 0));
  if (!b || !rhythmDungeonCanForge(it) || plus >= RHYTHM_DUNGEON_PLUS_MAX) return '';
  const at = (n) => rhythmDungeonGearStats({ loot: [{ ...it, plus: n, affixes: [] }], gear: { [b.slot]: it.uid } });
  const now = at(plus), next = at(plus + 1);
  return `鍛えると ${Object.keys(b.fx).filter((k) => RHYTHM_DUNGEON_FORGE_LABELS[k]).map((k) => { const label = RHYTHM_DUNGEON_FORGE_LABELS[k]; return `${label(now[k])} → ${next[k] === now[k] ? '変化なし' : label(next[k]).replace(/^[^+]*/, '')}`; }).join('・')}`;
};
const rhythmDungeonForgeCost = (it) => (rhythmDungeonCanForge(it) && it.plus < RHYTHM_DUNGEON_PLUS_MAX ? RHYTHM_DUNGEON_FORGE_COST[it.rarity] * (it.plus + 1) : 0);
// 鍛える(+1。決まった効果の数字が +10%/段)
const rhythmDungeonForge = (gear, uid) => {
  const g = rhythmDungeonNormalizeGear(gear);
  const it = g.items.find((x) => x.uid === uid); const cost = rhythmDungeonForgeCost(it);
  if (!it || !cost || g.shards < cost) return g;
  return { items: g.items.map((x) => (x.uid === uid ? { ...x, plus: x.plus + 1 } : x)), shards: g.shards - cost };
};
// 持ち物の物を付ける・外す(付け替えの画面)
const rhythmDungeonSetLoadout = (gear, loadout, uid) => {
  const g = rhythmDungeonNormalizeGear(gear); const lo = rhythmDungeonNormalizeLoadout(loadout, g);
  const it = g.items.find((x) => x.uid === uid); if (!it) return lo;
  const slot = RHYTHM_DUNGEON_GEAR_BY_ID[it.base].slot;
  if (lo[slot] === uid) { const out = { ...lo }; delete out[slot]; return out; }
  return { ...lo, [slot]: uid };
};
const rhythmDungeonSeeItem = (gear, uid) => { const g = rhythmDungeonNormalizeGear(gear); return { ...g, items: g.items.map((x) => (x.uid === uid && x.isNew ? { ...x, isNew: false } : x)) }; };
const rhythmDungeonToggleLock = (gear, uid) => { const g = rhythmDungeonNormalizeGear(gear); return { ...g, items: g.items.map((x) => (x.uid === uid ? (x.lock ? (({ lock, ...rest }) => rest)(x) : { ...x, lock: true }) : x)) }; };

// ===== 図鑑(ハクスラの追加 その1・台帳 r1211-012) =====
// 拾ったことのある装備の元(base)ごとに、拾った数を持つ。新しいキー mh_rhythm_dungeon_collection_v1 に { seen: { base: 数 } } だけ。
// 今の持ち物(mh_rhythm_dungeon_gear_v1)にある物は、記録が無くても拾ったことにして数える(前からの持ち物も図鑑に載る)
const RHYTHM_DUNGEON_CODEX_KEY = 'mh_rhythm_dungeon_collection_v1';
const RHYTHM_DUNGEON_CODEX_COUNT_MAX = 99999;
// 図鑑に並べる元(落ちない物 later は出さない)。レア度の順 → 枠の順
const rhythmDungeonCodexBases = () => RHYTHM_DUNGEON_GEAR_BASES.filter((b) => !b.later)
  .slice().sort((a, b) => RHYTHM_DUNGEON_RARITY_ORDER.indexOf(a.rarity) - RHYTHM_DUNGEON_RARITY_ORDER.indexOf(b.rarity)
    || RHYTHM_DUNGEON_SLOTS.findIndex((x) => x.id === a.slot) - RHYTHM_DUNGEON_SLOTS.findIndex((x) => x.id === b.slot));
const rhythmDungeonNormalizeCodex = (raw, gear = null) => {
  const src = raw && typeof raw === 'object' && raw.seen && typeof raw.seen === 'object' && !Array.isArray(raw.seen) ? raw.seen : {};
  const seen = {};
  for (const [k, v] of Object.entries(src)) {
    if (!RHYTHM_DUNGEON_GEAR_BY_ID[k]) continue;
    const n = Number(v);
    if (Number.isFinite(n) && n >= 1) seen[k] = Math.min(RHYTHM_DUNGEON_CODEX_COUNT_MAX, Math.floor(n));
  }
  for (const it of gear && Array.isArray(gear.items) ? gear.items : []) if (it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base] && !seen[it.base]) seen[it.base] = 1;
  return { seen };
};
// 潜りを終えたら、拾った物(持ち込んだ物は除く・入りきらずかけらにした物も含む)を図鑑へ数える
const rhythmDungeonCodexAddRun = (codex, run) => {
  const c = rhythmDungeonNormalizeCodex(codex);
  if (!run || !run.v2) return c;
  const carried = new Set(Array.isArray(run.carried) ? run.carried : []);
  const seen = { ...c.seen };
  for (const it of Array.isArray(run.loot) ? run.loot : []) {
    if (!it || carried.has(it.uid) || !RHYTHM_DUNGEON_GEAR_BY_ID[it.base]) continue;
    seen[it.base] = Math.min(RHYTHM_DUNGEON_CODEX_COUNT_MAX, (seen[it.base] || 0) + 1);
  }
  return { seen };
};
const rhythmDungeonCodexCount = (codex) => { const all = rhythmDungeonCodexBases(); const seen = (codex && codex.seen) || {}; return { have: all.filter((b) => seen[b.id] > 0).length, all: all.length }; };
// まだ拾っていない物の手がかり(どこで出るか)。数字や確率は書かない
const rhythmDungeonCodexHint = (b) => {
  if (!b) return '';
  if (b.only === 'boss10') return 'B10 から先のボスの階で見つかる';
  if (b.only === 'deep50') return '無限回廊の B50 から先で見つかる';
  if (b.rarity === 'L') return 'ごくまれ。B10 から先のボスで出やすい';
  if (b.rarity === 'R') return 'ボスの階・祭壇で見つかりやすい';
  return 'どの階でも見つかる';
};

// 呪いの演奏の設定(元の設定は書き換えず新しい物を返す)
// coverHalf … 大目玉のレンズ(装備)で「急に現れる」の幕が半分
const rhythmDungeonCurseSettings = (settings, curses, coverHalf = false) => {
  const list = Array.isArray(curses) ? curses : [];
  if (!settings || !list.length) return settings;
  const out = { ...settings };
  if (list.includes('mirror')) out.mirrorChart = !settings.mirrorChart;
  if (list.includes('sudden')) out.laneCover = Math.max(Number(settings.laneCover) || 0, coverHalf ? RHYTHM_DUNGEON_CURSE_COVER / 2 : RHYTHM_DUNGEON_CURSE_COVER);
  if (list.includes('fast')) { const s = Number(settings.noteSpeed); out.noteSpeed = Math.min(12, (Number.isFinite(s) ? s : 6) + RHYTHM_DUNGEON_CURSE_SPEED_UP); }
  return out;
};

// ボスの階(前の形・無限回廊は5階ごと)。引数は階だけ(配列の every などに渡しても2つ目の引数を読まない)
const rhythmDungeonIsBoss = (floor) => { const f = Number(floor); return Number.isFinite(f) && f > 0 && f % RHYTHM_DUNGEON_BOSS_EVERY === 0; };
// total … 新しい形の回の階の数(最後の階がボス・12/17)。0 は前の形
const rhythmDungeonIsBossOf = (floor, total = 0) => {
  const f = Number(floor); const t = Math.floor(Number(total) || 0);
  if (!Number.isFinite(f) || f <= 0) return false;
  return t > 0 ? f === t : rhythmDungeonIsBoss(f);
};
const rhythmDungeonCourse = (id) => RHYTHM_DUNGEON_COURSES[id] || RHYTHM_DUNGEON_COURSES.middle;
const rhythmDungeonIsEndless = (id) => rhythmDungeonCourse(id).floors === 0;
// 曲の選び方に使う段。新しい形の回(total あり・更新のあとに始めた回)の上級は MASTER だけ。前の形の回・無限回廊の帯は今のまま
const rhythmDungeonCourseFor = (id, total = 0) => (rhythmDungeonCourse(id).id === 'upper' && Math.floor(Number(total) || 0) > 0 ? RHYTHM_DUNGEON_UPPER_MASTER : rhythmDungeonCourse(id));
// 入口に出す段(区切りのあと・新しい形を見る印のときは上級を「MASTER だけ」と出す)
const rhythmDungeonCourseShown = (id, short = false) => (short ? rhythmDungeonCourseFor(id, 1) : rhythmDungeonCourse(id));
// これから潜る回の階の数(入口の表示・潜り始め)。更新のあとは新しい階の数。無限回廊は 0
//   preview … デバッグの「新しい階の数を見る」の印(区切りの前でも新しい階の数)
const rhythmDungeonFloorsOf = (courseId, nowMs = Date.now(), preview = false) => {
  const c = rhythmDungeonCourse(courseId);
  return c.floors > 0 && (rhythmDungeonShortOn(nowMs) || preview === true) ? (RHYTHM_DUNGEON_SHORT_FLOORS[c.id] || c.floors) : c.floors;
};
// 潜りの階の数。total は潜り始めに決めて保存する(新しい形の回だけ)。無い回は前の形(段の表の階の数)
const rhythmDungeonRunTotal = (run) => (run && Number(run.total) > 0 ? Math.floor(Number(run.total)) : 0);
const rhythmDungeonRunFloors = (run) => rhythmDungeonRunTotal(run) || rhythmDungeonCourse(run && run.course).floors;
const rhythmDungeonRunBoss = (run, floor = run && run.floor) => rhythmDungeonIsBossOf(floor, rhythmDungeonRunTotal(run));

// 無限回廊の階を、どの段の何階目として選ぶか(B1〜10 → 中級、B11〜20 → 上級、B21〜 → 上級の最後の階のまま)
const rhythmDungeonEndlessAs = (floor) => {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  if (f <= 10) return { courseId: 'middle', floor: f };
  if (f < RHYTHM_DUNGEON_ENDLESS_TOP) return { courseId: 'upper', floor: f - 10 };
  return { courseId: 'upper', floor: 10 };
};
// 無限回廊の階で使う段の並び(上級だけは無限回廊用の EXPERT〜MASTER。中級は段と同じ)
const rhythmDungeonEndlessBand = (courseId) => RHYTHM_DUNGEON_ENDLESS_BANDS[courseId] || rhythmDungeonCourse(courseId);
// 階ごとの難易度。B1〜B3 は低い方、B4 は混ぜる、B5 から上の方(HELL の段はいつも HELL)
// total … 新しい形の回の階の数(12/17)。B1 は低い方、最後の階(ボス)は上の方、そのあいだは混ぜる
const rhythmDungeonFloorDiffs = (courseId, floor, total = 0) => {
  const a = rhythmDungeonIsEndless(courseId) ? rhythmDungeonEndlessAs(floor) : null;
  const c = a ? rhythmDungeonEndlessBand(a.courseId) : rhythmDungeonCourseFor(courseId, total);
  const f = Math.max(1, Math.floor(Number(a ? a.floor : floor) || 1));
  if (c.low === c.high) return [c.high];
  const t = a ? 0 : Math.floor(Number(total) || 0);
  if (t > 0) return f <= 1 ? [c.low] : f >= t ? [c.high] : [c.low, c.high];
  if (f <= 3) return [c.low];
  if (f === 4) return [c.low, c.high];
  return [c.high];
};
// 階の難しさ(0〜1)。曲の Lv. の並びのどこから選ぶか。段の最後の階で 1
const rhythmDungeonFloorDepth = (courseId, floor, total = 0) => {
  const a = rhythmDungeonIsEndless(courseId) ? rhythmDungeonEndlessAs(floor) : null;
  const c = a ? rhythmDungeonEndlessBand(a.courseId) : rhythmDungeonCourseFor(courseId, total);
  const f = Math.max(1, Math.floor(Number(a ? a.floor : floor) || 1));
  const t = a ? 0 : Math.floor(Number(total) || 0);
  return Math.min(1, (f - 1) / Math.max(1, (t > 0 ? t : c.floors) - 1));
};

// 曲を並べる Lv.: 表示の Lv. を付け直したとき(2026-12-10 r1210-090・2026-12-22)、週の途中で並びが変わらないよう、
//   次の週の区切り(2026-12-28 月曜4時・日本時間 = rhythmDungeonWeekKey の切り替わり)までは付け直す前の Lv. で並べる
const RHYTHM_DUNGEON_NEW_LEVEL_AT = Date.parse('2026-12-27T19:00:00Z');
const rhythmDungeonOrderLevel = (songId, diffId, chart, nowMs = Date.now()) => {
  const before = Number(nowMs) < RHYTHM_DUNGEON_NEW_LEVEL_AT && typeof RHYTHM_CHART_LEVELS_BEFORE_20261228 !== 'undefined'
    ? RHYTHM_CHART_LEVELS_BEFORE_20261228[songId] : null;
  return before && Number.isFinite(before[diffId]) ? before[diffId] : Number(chart && chart.level);
};
// 選べる曲の札: [{ songId, owner, diffId, level, durationMs }]。songs は RHYTHM_SONGS の形、pickable は持っている・無料の曲の id
const rhythmDungeonPool = (songs, pickableIds, diffIds, unlocked = null) => {
  const allow = new Set(Array.isArray(pickableIds) ? pickableIds : []);
  const out = [];
  for (const song of Array.isArray(songs) ? songs : []) {
    if (!song || !allow.has(song.songId)) continue;
    for (const diffId of diffIds) {
      const d = song.difficulties && song.difficulties[diffId];
      const level = Number(d && d.level), order = d ? rhythmDungeonOrderLevel(song.songId, diffId, d) : NaN; // level は画面に出す Lv.・order は並べる Lv.
      if (!d || !Number.isFinite(level) || level <= 0 || !Number.isFinite(order) || order <= 0) continue;
      // 遅延譜面は個数だけを見る。notes を持たない札の扱いはそのまま。
      const lazy = typeof mhChartLazyOf === 'function' && mhChartLazyOf(d);
      if (lazy ? d.totalNotes === 0 : Array.isArray(d.notes) && d.notes.length === 0) continue;
      if (typeof unlocked === 'function' && !unlocked(song.songId, diffId)) continue; // 開いていない難易度は出さない
      const owner = typeof rhythmSongOwnerId === 'function' ? rhythmSongOwnerId(song.songId) : song.songId;
      out.push({ songId: song.songId, owner, diffId, level, order, durationMs: Number(d.durationMs) || 0 });
    }
  }
  if (typeof rhythmDungeonDropLongOriginals === 'function') rhythmDungeonDropLongOriginals(out); // ショートがある曲は原曲を外す(2026-12-17 社長・39-rhythm-dungeon-effects.jsx)
  return out.sort((a, b) => a.order - b.order || a.songId.localeCompare(b.songId) || a.diffId.localeCompare(b.diffId));
};

// 次の階の曲を選ぶ帯。usedOwners … この潜りで出た曲(短い版も同じ曲として数える)。rand … 0〜1 を返す関数
// 並びの中の位置で選ぶ: ふつうの階は depth のまわり、ボスの階はそれより上の帯で長い曲を優先
// short … 宝箱の部屋(違う遊び)。選ぶ帯の中で短い方の半分から / total … 新しい形の回の階の数(12/17・最後の階がボス)
//   戻り値 { band, list, boss } … band は選ぶ帯、list は帯を切り出した元の並び(出た曲を除いた物)
const rhythmDungeonSongBand = ({ songs, pickableIds, courseId, floor, usedOwners = [], unlocked = null, short = false, total = 0 }) => {
  let pool = rhythmDungeonPool(songs, pickableIds, rhythmDungeonFloorDiffs(courseId, floor, total), unlocked);
  // 開いている曲が少ないとき(EXPERT・MASTER をまだ開いていない人)は、道の低い方の難易度も混ぜる
  if (new Set(pool.map((p) => p.owner)).size < RHYTHM_DUNGEON_MIN_SONGS) {
    const low = (rhythmDungeonIsEndless(courseId) ? rhythmDungeonEndlessBand(rhythmDungeonEndlessAs(floor).courseId) : rhythmDungeonCourseFor(courseId, total)).low;
    if (!rhythmDungeonFloorDiffs(courseId, floor, total).includes(low)) pool = [...pool, ...rhythmDungeonPool(songs, pickableIds, [low], unlocked)].sort((a, b) => a.order - b.order || a.songId.localeCompare(b.songId) || a.diffId.localeCompare(b.diffId));
  }
  if (!pool.length) return null;
  const used = new Set(usedOwners);
  const fresh = pool.filter((p) => !used.has(p.owner));
  const list = fresh.length ? fresh : pool; // 全部出きったら、また最初から
  const n = list.length;
  const depth = rhythmDungeonFloorDepth(courseId, floor, total);
  const boss = rhythmDungeonIsBossOf(floor, rhythmDungeonIsEndless(courseId) ? 0 : total);
  let lo = Math.floor(n * Math.max(0, depth - 0.2));
  let hi = Math.ceil(n * Math.min(1, depth + 0.15));
  if (boss) { lo = Math.floor(n * Math.max(0.6, depth)); hi = n; }
  lo = Math.min(lo, n - 1); hi = Math.max(hi, lo + 1);
  let band = list.slice(lo, hi);
  if (boss && band.length > 3) {
    // ボスの階は長い曲の上の半分から
    const byLen = [...band].sort((a, b) => b.durationMs - a.durationMs);
    band = byLen.slice(0, Math.max(3, Math.ceil(byLen.length / 2)));
  }
  if (short && !boss && band.length > 3) {
    const byLen = [...band].sort((a, b) => a.durationMs - b.durationMs);
    band = byLen.slice(0, Math.max(3, Math.ceil(byLen.length / 2)));
  }
  return { band, list, lo, hi, boss };
};
// 出せる曲が1曲も無くて進めない階(2026-12-26 社長 r1226-038「EXPERT が要ると案内」)。戻り値は開くのに要る難易度(進めるなら '')
//   無限回廊の B11 から先は EXPERT か MASTER。どちらもその曲の HARD をクリアすると開くので、EXPERT が1曲あればどの階でも曲が出る
const RHYTHM_DUNGEON_ENDLESS_NEED_AT = 11;
const rhythmDungeonFloorNeed = ({ songs, pickableIds, courseId, floor, total = 0, unlocked = null }) => (
  rhythmDungeonSongBand({ songs, pickableIds, courseId, floor, total, unlocked }) ? '' : rhythmDungeonIsEndless(courseId) ? 'EXPERT' : rhythmDungeonFloorDiffs(courseId, floor, total)[0]);
// その難易度の開き方(ソロライブで1曲クリアする・アシストの記録は数えない)
const rhythmDungeonNeedHow = (need) => {
  const by = typeof RHYTHM_DIFFICULTY_UNLOCK_BY !== 'undefined' ? RHYTHM_DIFFICULTY_UNLOCK_BY[need] : '';
  return by ? `ソロライブで、どれか1曲の ${by} をアシストなしでクリアすると、その曲の ${need} が開きます。` : '';
};
const rhythmDungeonPickOf = (p, boss) => ({ songId: p.songId, owner: p.owner, diffId: p.diffId, level: p.level, boss });
// 次の階の曲を1つ選ぶ(予知の扉・前の形の潜りの続き)
const rhythmDungeonPickSong = (args) => {
  const b = rhythmDungeonSongBand(args || {});
  if (!b || !b.band.length) return null;
  const rand = (args && typeof args.rand === 'function') ? args.rand : Math.random;
  const r = Number(rand()); const i = Math.min(b.band.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * b.band.length)));
  return rhythmDungeonPickOf(b.band[i], b.boss);
};
// 2026-12-17 社長「各階で、その難易度の範囲から3曲を出して1つ選ぶ」。呪い・祝福は今のまま(選んだ曲に掛かる)。
//   同じ回で同じ曲は出さない: 演奏した曲(usedOwners)と、1つ前に出した3曲(avoidOwners)を避ける。足りないときは1つ前の3曲だけ戻す。
//   ボスの階は、ボスの帯(上の方の長い曲)から3曲。帯に3曲ないときは、帯のまわりから近い順に足す(同じ曲は2つ出さない)
//   keep … 先に決まっている1曲(予知で扉に見えていた曲)。3曲のいちばん前に入れる
const rhythmDungeonPickChoices = (args) => {
  const a = args || {};
  const rand = typeof a.rand === 'function' ? a.rand : Math.random;
  const count = Math.max(1, Math.floor(Number(a.count) || RHYTHM_DUNGEON_CHOICE_COUNT));
  const used = Array.isArray(a.usedOwners) ? a.usedOwners : [];
  const avoid = Array.isArray(a.avoidOwners) ? a.avoidOwners : [];
  const keep = a.keep && typeof a.keep.songId === 'string' ? a.keep : null;
  const out = keep ? [{ ...keep }] : [];
  const have = new Set(out.map((p) => p.owner));
  let b = rhythmDungeonSongBand({ ...a, usedOwners: [...used, ...avoid, ...have] });
  const distinct = (list) => new Set((list || []).filter((p) => !have.has(p.owner)).map((p) => p.owner)).size;
  if (!b || distinct(b.list) < count - out.length) b = rhythmDungeonSongBand({ ...a, usedOwners: [...used, ...have] }) || b;
  if (!b) return out;
  const take = (cands) => {
    const pool = cands.filter((p) => !have.has(p.owner));
    while (out.length < count && pool.length) {
      const p = pool.splice(rhythmDungeonRandIndex(rand, pool.length), 1)[0];
      if (have.has(p.owner)) continue;
      have.add(p.owner); out.push(rhythmDungeonPickOf(p, b.boss));
    }
  };
  take(b.band);
  if (out.length < count) {
    // 帯のまわりから近い順(ボスの階は上の方から)
    const mid = (b.lo + b.hi) / 2;
    const near = b.list.map((p, i) => ({ p, d: b.boss ? b.list.length - i : Math.abs(i - mid) })).sort((x, y) => x.d - y.d).map((x) => x.p);
    for (const p of near) { if (out.length >= count) break; if (!have.has(p.owner)) { have.add(p.owner); out.push(rhythmDungeonPickOf(p, b.boss)); } }
  }
  return out;
};
// 3曲から1つ選ぶ(選んだ曲を次の階の曲にし、出た曲として数える)
const rhythmDungeonChooseSong = (state, index) => {
  const list = state && Array.isArray(state.choices) ? state.choices : [];
  const p = list[index];
  if (!state || state.ended || state.next || !p || typeof p.songId !== 'string') return state;
  return { ...state, next: { ...p }, used: [...(Array.isArray(state.used) ? state.used : []), p.owner], choices: null, offered: list.map((x) => x.owner) };
};

// 強化の数を数える
const rhythmDungeonBoonCount = (boons, id) => (Array.isArray(boons) ? boons.filter((b) => b === id).length : 0);
// 画面に出す強化のまとまり。同じ種類は1つにして数を付ける(取った順)。[{ id, n }]
const rhythmDungeonBoonGroups = (boons) => {
  const out = [];
  for (const id of Array.isArray(boons) ? boons : []) { const g = out.find((x) => x.id === id); if (g) g.n++; else if (RHYTHM_DUNGEON_BOON_BY_ID[id]) out.push({ id, n: 1 }); }
  return out;
};
// 出せる強化(持てる数を超える物・使い残しの引き直しは出さない)
// 次が最後の階のときは、もう働く場面の無い強化(階を越えたあとの回復・扉の先が見える)を出さない(2026-12-22 総点検83番)
const RHYTHM_DUNGEON_BOONS_AFTER_ONLY = Object.freeze(['heal80', 'foresight', 'perfect']);
const rhythmDungeonBoonChoices = (state, rand = Math.random) => {
  const floorsOfRun = state ? rhythmDungeonRunFloors(state) : 0;
  const lastNext = floorsOfRun > 0 && Number(state.floor) >= floorsOfRun;
  const boons = Array.isArray(state && state.boons) ? state.boons : [];
  const can = RHYTHM_DUNGEON_BOONS.filter((b) => !(lastNext && RHYTHM_DUNGEON_BOONS_AFTER_ONLY.includes(b.id)) && (!b.v2 || (state && state.v2)) && (!b.max || rhythmDungeonBoonCount(boons, b.id) < b.max));
  const pool = [...can]; const out = [];
  while (pool.length && out.length < RHYTHM_DUNGEON_OFFER_COUNT) {
    const r = Number(rand()); const i = Math.min(pool.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * pool.length)));
    out.push(pool.splice(i, 1)[0].id);
  }
  return out;
};

// 潜り始めの状態
// v2 … 違う遊び(分かれ道・呪い・新しい強化)で潜るか。潜り始めに決め、途中で変えない
// total … 階の数(新しい形の回だけ持つ・12/17)。更新のあと(RHYTHM_DUNGEON_SHORT_AT=0)に始めた 初級〜HELL の回に入れる
//   shortPreview … 区切りの前に、デバッグの「新しい階の数を見る」の印で潜った回。新しい形で潜るが preview の印を付ける(記録・ランキングに入れない)
const rhythmDungeonNewRun = (courseId, nowMs = Date.now(), dayKey = '', v2 = false, shortPreview = false) => ({
  ...(RHYTHM_DUNGEON_SHORT_FLOORS[rhythmDungeonCourse(courseId).id] && (rhythmDungeonShortOn(nowMs) || shortPreview === true)
    ? { total: RHYTHM_DUNGEON_SHORT_FLOORS[rhythmDungeonCourse(courseId).id], ...(rhythmDungeonShortOn(nowMs) ? {} : { preview: true }) } : {}),
  // played … 演奏した階の数(歌わない部屋は数えない)。preview … 公開の印の前にデバッグの見る印で潜った回(記録・週間ランキングに入れない・ミハリの指摘)
  ...(v2 ? { v2: true, doors: [], room: null, swap: false, loot: [], gear: {}, found: null, played: 0, ...(rhythmDungeonV2Released(nowMs) ? {} : { preview: true }) } : {}),
  v: 1, course: rhythmDungeonCourse(courseId).id, startedAt: nowMs, day: String(dayKey || ''),
  floor: 1, cleared: 0, life: RHYTHM_DUNGEON_LIFE, maxLife: RHYTHM_DUNGEON_LIFE, score: 0, boons: [], picksLeft: 0,
  used: [], floors: [], next: null, ended: false, down: false, points: 0, offer: [], assisted: false,
});

// 強化を1つ取る。life200 はその場で上限といまのライフを上げる
const rhythmDungeonTakeBoon = (state, boonId) => {
  const boon = RHYTHM_DUNGEON_BOON_BY_ID[boonId];
  if (!state || !boon || !(state.picksLeft > 0)) return state;
  if (boon.max && rhythmDungeonBoonCount(state.boons, boonId) >= boon.max) return state;
  const next = { ...state, boons: [...state.boons, boonId], picksLeft: state.picksLeft - 1, offer: [] };
  if (boonId === 'life200') { next.maxLife = state.maxLife + 200; next.life = Math.min(next.maxLife, state.life + 200); }
  return next;
};

// 効いている呪い(黒い鏡で跳ね返した分・霧の葉で効かない分を除く)。演奏・階を越えた計算・結果の画面が同じ物を見る(2026-12-22 総点検89番)
const rhythmDungeonActiveCurses = (state, g = state && state.v2 ? rhythmDungeonGearStats(state) : null) => {
  let curses = state && state.room && Array.isArray(state.room.curses) ? state.room.curses.filter((c) => RHYTHM_DUNGEON_CURSE_BY_ID[c]) : [];
  if (g && g.reflect > 0) curses = curses.slice(Math.min(curses.length, g.reflect));
  if (g && g.heavyImmune > 0) curses = curses.filter((c) => c !== 'heavy');
  return curses;
};
// 演奏へ渡す値。中のライフは 0〜1000 のまま(ふつうの演奏の決まりをそのまま使う)で、実際のライフを割合に直して渡す
//   startLife … 演奏の始まりの値(0〜1000) / damageScale … ライフの減りに掛ける倍率 / judgeLift … 判定を上げる段の数
const rhythmDungeonPlayConfig = (state) => {
  if (!state) return null;
  const maxLife = Math.max(1, Number(state.maxLife) || RHYTHM_DUNGEON_LIFE);
  const life = Math.max(0, Math.min(maxLife, Number(state.life) || 0));
  const x2 = rhythmDungeonBoonCount(state.boons, 'x2') > 0;
  // 違う遊び: 呪い(重い一打・回復なし)とボス殺し。呪いの無い階・違う遊びでない潜りは今と同じ値
  // 装備(段2): 黒い鏡は呪いを1つ跳ね返す(効き目だけ消える・ほうびは残る)・霧の葉は重い一打が効かない・冠と刻印はボスの階の減り
  const g = state.v2 ? rhythmDungeonGearStats(state) : null;
  const curses = rhythmDungeonActiveCurses(state, g);
  const boss = rhythmDungeonRunBoss(state);
  const heavy = curses.includes('heavy') ? RHYTHM_DUNGEON_CURSE_HEAVY : 1;
  const guard = boss && rhythmDungeonBoonCount(state.boons, 'bossguard') > 0 ? 0.5 : 1;
  const bossGear = g && boss ? (1 - g.boss / 100) * (g.crown > 0 ? 1.25 : 1) : 1;
  const shield = state.v2 ? rhythmDungeonBoonCount(state.boons, 'shield') + (g ? g.shield : 0) : 0;
  const revive = state.v2 && rhythmDungeonBoonCount(state.boons, 'revive') > 0;
  return {
    startLife: Math.max(1, Math.round(life * RHYTHM_DUNGEON_LIFE / maxLife)),
    damageScale: (RHYTHM_DUNGEON_LIFE / maxLife) * (x2 ? 2 : 1) * heavy * guard * bossGear,
    judgeLift: Math.min(2, rhythmDungeonBoonCount(state.boons, 'wide')),
    floor: state.floor, boss, boons: [...state.boons],
    ...(curses.length ? { curses, noHeal: curses.includes('noheal'), ...(g && g.coverHalf > 0 ? { coverHalf: true } : {}) } : {}),
    ...(shield > 0 ? { shield } : {}),
    ...(revive ? { revive: true } : {}),
    ...rhythmDungeonPlayExtras(state, g, curses),
  };
};
// 段4: 演奏の中の回復・ボスの仕掛け・消えるノーツ・速さの表
const rhythmDungeonPlayExtras = (state, g, curses) => {
  if (!state || !state.v2) return {};
  const out = {};
  const marvHeal = rhythmDungeonBoonCount(state.boons, 'marvheal'); if (marvHeal) out.marvHeal = marvHeal;
  const drain = rhythmDungeonBoonCount(state.boons, 'drain'); if (drain) out.drain = drain;
  const chain = 20 * rhythmDungeonBoonCount(state.boons, 'chainheal') + (g ? g.chainHeal : 0); if (chain) out.chainHeal = chain;
  if (marvHeal || drain || chain) out.healScale = RHYTHM_DUNGEON_LIFE / Math.max(1, Number(state.maxLife) || RHYTHM_DUNGEON_LIFE);
  const fx = state.room && state.room.kind === 'boss' ? state.room.fx : '';
  if (fx === 'sap') out.sap = true;
  const play = [];
  if (curses.includes('hidden')) play.push('hidden');
  if (fx === 'roar') play.push(fx);
  if (play.length) out.fx = play;
  const scroll = curses.includes('wobble') ? 'wobble' : fx === 'tempo' ? 'tempo' : fx === 'dark' ? 'stomp' : '';
  if (scroll) out.scroll = rhythmDungeonScrollTable(scroll);
  // 段5: 助手が一緒に叩くレーン(強化「助手と一緒に」・助手の部屋の次の階)
  const buddyLane = rhythmDungeonBuddyLane(state); if (buddyLane !== null) out.buddyLane = buddyLane;
  return out;
};
// 判定を上げる(演奏の applyJudgment から呼ぶ)。MISS は上げない
const rhythmDungeonLiftJudgment = (judgment, lift) => {
  const n = Number(lift) || 0;
  if (n >= 1 && judgment === 'BAD') return 'GOOD';
  if (n >= 2 && judgment === 'GOOD') return 'GREAT';
  return judgment;
};
// 演奏のライフの変わり方に減りの倍率を掛ける(増えるとき・倍率1は そのまま)。noHeal … 呪い「回復なし」の階は増えない
const rhythmDungeonScaleLife = (before, after, scale, noHeal = false) => {
  if (noHeal === true && after > before) return before;
  const s = Number(scale);
  if (!Number.isFinite(s) || s === 1 || !(after < before)) return after;
  return Math.max(0, before - (before - after) * s);
};

// 階のごほうび(越えた1階ぶん)
// total … 新しい形の回の階の数(最後の階がボス・12/17)。0 は前の形(5階ごと)
const rhythmDungeonFloorReward = (floor, total = 0) => (rhythmDungeonIsBossOf(floor, total) ? RHYTHM_DUNGEON_REWARD.boss : RHYTHM_DUNGEON_REWARD.floor);
// 呪いの数(いまの階)。呪い1つにつきビートP ×1.5 ぶん(呪い返しで ×2 ぶん)
const rhythmDungeonRoomCurses = (state) => (state && state.room && Array.isArray(state.room.curses) ? state.room.curses.length : 0);
const rhythmDungeonCurseRewardRate = (state) => {
  const n = rhythmDungeonRoomCurses(state);
  if (!n) return 1;
  const g = state.v2 ? rhythmDungeonGearStats(state) : null;
  return (1 + n * (rhythmDungeonBoonCount(state.boons, 'cursebreak') > 0 ? 1 : 0.5)) * (1 + (g ? g.curse : 0) / 100);
};
// この階の点数(倍率を掛けた物)
const rhythmDungeonFloorScore = (state, result) => {
  const raw = Math.max(0, Math.floor(Number(result && result.score) || 0));
  const x2 = rhythmDungeonBoonCount(state && state.boons, 'x2') > 0 ? 2 : 1;
  const comboSteps = Math.floor((Number(result && result.maxCombo) || 0) / 100);
  const combo = 1 + 0.05 * comboSteps * rhythmDungeonBoonCount(state && state.boons, 'combo');
  const cursed = rhythmDungeonRoomCurses(state) > 0 && rhythmDungeonBoonCount(state && state.boons, 'cursebreak') > 0 ? 1.5 : 1;
  // 装備(段2): 刻印の点数 +%・雷の爪(50コンボごと)・冠(ボスの階 ×1.5)
  let gear = 1;
  if (state && state.v2) {
    const g = rhythmDungeonGearStats(state);
    gear = (1 + g.score / 100 + (g.claw / 100) * Math.floor((Number(result && result.maxCombo) || 0) / 50)) * (g.crown > 0 && rhythmDungeonRunBoss(state) ? 1.5 : 1);
  }
  // 背水(段4): ライフ3割未満で越えたら +30%
  const low = state && state.v2 && rhythmDungeonBoonCount(state.boons, 'backwater') > 0 && result && result.cleared !== false
    && Number.isFinite(Number(result.dungeonEndLife)) && Number(result.dungeonEndLife) > 0 && Number(result.dungeonEndLife) < RHYTHM_DUNGEON_LIFE * 0.3 ? 1.3 : 1;
  // 助手が一緒に叩いた(段5): 助手が叩いたノーツの割合の半分だけ点数を下げる
  const share = state && state.v2 && result && Number.isFinite(Number(result.dungeonBuddyShare)) ? Math.max(0, Math.min(1, Number(result.dungeonBuddyShare))) : 0;
  return Math.floor(raw * x2 * combo * cursed * gear * low * (1 - share / 2) + 1e-9);
};

// 道を選べるか: 開いている曲が10曲以上あること
const RHYTHM_DUNGEON_MIN_SONGS = 10;
// 初級・中級・無限回廊は NORMAL・HARD(いつも開いている)で数えるので、だれでも遊べる。上級は MASTER、HELL の段は HELL が開いた曲が要る
const rhythmDungeonCourseReady = (songs, pickableIds, courseId, unlocked = null) => {
  const c = rhythmDungeonCourse(courseId);
  const need = c.need;
  const n = new Set(rhythmDungeonPool(songs, pickableIds, [need], unlocked).map((p) => p.owner)).size;
  return n >= RHYTHM_DUNGEON_MIN_SONGS;
};

// 1曲終えたあと。endLife … 演奏の終わりのライフ(0〜1000)。戻り値 { state, reward, cleared }
//   クリア: 階を越え、回復80を足し、×2 を外し、強化を選ぶ数を入れる。ごほうびはこの階のぶん(その場で渡す)
//   力尽きた: 潜りは終わり(越えた階は1つ前まで)。ごほうびはもう渡してあるので足さない
const rhythmDungeonAfterFloor = (state, result, endLife, pick = null, rand = Math.random) => {
  if (!state || state.ended) return { state, reward: 0, cleared: false };
  const cleared = !!result && result.cleared !== false && Number(endLife) > 0;
  const floorScore = rhythmDungeonFloorScore(state, result);
  const row = { floor: state.floor, songId: pick && pick.songId || '', diffId: pick && pick.diffId || '', level: pick && pick.level || 0, score: floorScore, cleared,
    ...(state.room ? { room: state.room.kind, ...(state.room.curses && state.room.curses.length ? { curses: [...state.room.curses] } : {}) } : {}) };
  // アシストモードで遊んだ階が1つでもあれば、その回に印(assisted)。ごほうびは入るが、記録・称号・週間ランキングには入れない(社長 2026-12-10・ふつうの曲と同じ考え)
  const base = { ...state, score: state.score + floorScore, floors: [...state.floors, row], next: null, choices: null, ...(state.v2 ? { room: null, doors: [], note: '', buddyNext: false } : {}), assisted: !!state.assisted || (!!result && result.assist === true) };
  if (!cleared) return { state: { ...base, life: 0, ended: true, down: true }, reward: 0, cleared: false };
  const maxLife = state.maxLife;
  let life = Math.round(Math.max(0, Math.min(RHYTHM_DUNGEON_LIFE, Number(endLife))) * maxLife / RHYTHM_DUNGEON_LIFE);
  const noHeal = rhythmDungeonActiveCurses(state).includes('noheal');
  const g = state.v2 ? rhythmDungeonGearStats(state) : null;
  if (!noHeal) life = Math.min(maxLife, life + 80 * rhythmDungeonBoonCount(state.boons, 'heal80') + (g ? g.heal : 0)
    + (g && g.marvHeal > 0 ? g.marvHeal * Math.floor((Number(result && result.judgments && result.judgments.MARVELOUS) || 0) / 20) : 0));
  // 完璧の加護。呪い「回復なし」の階では満タンにもしない(呪いの説明「この階はライフが戻らない」が先・アストラ第4弾 7)
  if (!noHeal && rhythmDungeonBoonCount(state.boons, 'perfect') > 0 && result && result.fullCombo === true) life = maxLife;
  // 不屈を使った(演奏の中で立ち上がった)ら外す
  let boons = state.boons.filter((b) => !RHYTHM_DUNGEON_BOON_BY_ID[b] || !RHYTHM_DUNGEON_BOON_BY_ID[b].once);
  if (result && result.dungeonRevived === true) { const i = boons.indexOf('revive'); if (i >= 0) boons = [...boons.slice(0, i), ...boons.slice(i + 1)]; }
  // 落とし物(違う遊び)
  // 番人の体力(段4): ボスの階を点数で削り切ったら撃破(ビートP +60・落とし物のレア度が上がりやすい)
  const bossNow = rhythmDungeonRunBoss(state);
  const slain = !!(state.v2 && bossNow && result && Number(result.score) >= rhythmDungeonGuardHp(pick && pick.diffId));
  const reward = Math.round(rhythmDungeonFloorReward(state.floor, rhythmDungeonRunTotal(state)) * rhythmDungeonCurseRewardRate(state)) + (slain ? RHYTHM_DUNGEON_GUARD_BONUS : 0);
  const loot = state.v2 ? rhythmDungeonAddLoot(state, rhythmDungeonFloorDrop(slain ? { ...state, slainNow: true } : state, rand)) : null;
  if (slain) { base.slainCount = (Number(state.slainCount) || 0) + 1; base.note = `番人を撃破！ ビートP +${RHYTHM_DUNGEON_GUARD_BONUS}`; }
  const floors = rhythmDungeonRunFloors(state);
  // 段の最後の階を越えたら踏破(潜りは終わり・強化は選ばない)
  if (floors > 0 && state.floor >= floors) return { state: { ...base, ...(loot || {}), life: Math.max(1, life), boons, cleared: state.floor, picksLeft: 0, points: state.points + reward, ended: true, down: false, conquered: true, ...(state.v2 ? { played: (Number(state.played) || 0) + 1 } : {}) }, reward, cleared: true };
  const zan = g && g.zanBoss > 0 && bossNow && result && result.fullCombo === true ? 1 : 0;
  const picks = (bossNow ? 2 : 1) + zan;
  return { state: { ...base, ...(loot || {}), life: Math.max(1, life), boons, cleared: state.floor, floor: state.floor + 1, picksLeft: picks, points: state.points + reward, ...(state.v2 ? { played: (Number(state.played) || 0) + 1 } : {}) }, reward, cleared: true };
};
// ---- 無限回廊: 演奏の途中で閉じて戻れるのは、1つの階で1回だけ(2026-12-26 社長 r1226-045) ----
//   run.play … { floor(どの階の数か), back(その階で戻った回数), on(曲が鳴り始めて、まだ終わっていない) }。無い回(前からある保存)は0回から数える
//   付けるのは曲が本当に鳴り始めた時だけ(曲を読めずに始まらなかった時は数えない)。ほかの段には付けない
const RHYTHM_DUNGEON_BACK_MAX = 1;
const rhythmDungeonPlayOf = (run) => (run && rhythmDungeonIsEndless(run.course) && run.play && run.play.floor === run.floor ? run.play : null);
const rhythmDungeonBackCount = (run) => { const p = rhythmDungeonPlayOf(run); return p ? p.back : 0; };
// 曲が鳴り始めた。変わらないときは同じ物を返す
const rhythmDungeonPlayBegan = (run) => {
  if (!run || run.ended || !run.next || !rhythmDungeonIsEndless(run.course)) return run;
  const p = rhythmDungeonPlayOf(run);
  return p && p.on ? run : { ...run, play: { floor: run.floor, back: p ? p.back : 0, on: true } };
};
// ダンジョンの画面へ戻った時に呼ぶ。演奏の途中で閉じていたら1回と数え、決まりの回数を越えたら、その階は失敗(力尽きた時と同じ計算)
const rhythmDungeonPlayResume = (run) => {
  const p = rhythmDungeonPlayOf(run);
  if (!p || !p.on || !run.next || run.ended) return run;
  if (p.back < RHYTHM_DUNGEON_BACK_MAX) return { ...run, play: { floor: run.floor, back: p.back + 1, on: false } };
  return { ...rhythmDungeonAfterFloor(run, { cleared: false, score: 0 }, 0, run.next).state, play: null, closedOut: true };
};
const rhythmDungeonNormalizePlay = (raw) => {
  const p = raw && raw.play; const n = (v) => (Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0);
  if (!p || typeof p !== 'object' || !rhythmDungeonIsEndless(raw.course) || n(p.floor) !== Math.max(1, n(raw.floor))) return {};
  return { play: { floor: n(p.floor), back: Math.min(RHYTHM_DUNGEON_BACK_MAX, n(p.back)), on: p.on === true } };
};
// 引き直しを使う(次の階の曲を別の曲に)
const rhythmDungeonUseRedraw = (state) => {
  if (!state || rhythmDungeonBoonCount(state.boons, 'redraw') < 1) return state;
  const i = state.boons.indexOf('redraw');
  // 3曲から選ぶ形(12/17)は、出ている3曲を出し直す(いま出ていた3曲は、次の3曲に出さない)
  const shown = Array.isArray(state.choices) ? state.choices.map((x) => x && x.owner).filter((o) => typeof o === 'string') : [];
  return { ...state, boons: [...state.boons.slice(0, i), ...state.boons.slice(i + 1)], next: null, choices: null, ...(shown.length ? { offered: shown } : {}) };
};
// 帰還
const rhythmDungeonRetreat = (state) => (state && !state.ended ? { ...state, ended: true, down: false } : state);

// ---- 保存の形を整える(壊れていても既定へ) ----
const rhythmDungeonWeekKey = (nowMs) => {
  // 月曜4時(日本時間)で切り替わる週の印。日本時間へ寄せ、4時間戻して月曜を週の頭にする
  const t = new Date(Number(nowMs) + 9 * 3600e3 - 4 * 3600e3);
  const day = (t.getUTCDay() + 6) % 7; // 月=0
  const monday = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - day);
  return new Date(monday).toISOString().slice(0, 10);
};
const rhythmDungeonNormalizeBestRow = (row) => {
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0);
  const r = row && typeof row === 'object' ? row : {};
  // lastRun … 最後に数えた潜りの印(`${course}:${startedAt}`・12/17 ミハリ)。同じ潜りを二度数えない(片付けの途中で止まって、次に開いた時にもう一度片付けても runs・clears が増えない)
  const last = typeof r.lastRun === 'string' && /^[a-z]+:\d+$/.test(r.lastRun) ? { lastRun: r.lastRun } : {};
  return { depth: n(r.depth), score: n(r.score), week: typeof r.week === 'string' ? r.week : '', weekDepth: n(r.weekDepth), weekScore: n(r.weekScore), runs: n(r.runs), ...last };
};
const rhythmDungeonNormalizeBest = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  // 項目の並びはいつも …runs, clears, lastRun(読み直しても書き直しても同じ形の文字になる)
  const withClears = (row, clears) => { const { lastRun, ...r } = rhythmDungeonNormalizeBestRow(row); return { ...r, clears, ...(lastRun ? { lastRun } : {}) }; };
  const rows = Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map((id) => [id, withClears(src[id], rhythmDungeonNormalizeBestRow({ depth: src[id] && src[id].clears }).depth)]));
  // 無限回廊の装備あり(違う遊び 段3・週間ランキングを分ける)。endless は素潜り(今までの記録はこちらのまま)
  if (src.endlessGear && typeof src.endlessGear === 'object') rows.endlessGear = withClears(src.endlessGear, 0);
  // k … 週間ランキング(無限回廊)へ書くときの持ち主の鍵(端末で作る・24〜128字)。無い・形が違うときは持たない
  return typeof src.k === 'string' && /^[A-Za-z0-9_-]{24,128}$/.test(src.k) ? { ...rows, k: src.k } : rows;
};
// 記録・週間ランキングに入れる深さ。無限回廊の違う遊びの潜りは「演奏した階だけ」(社長 r1211-002)。地図の階の番号(cleared)はそのまま
const rhythmDungeonRecordDepth = (run) => Math.max(0, Math.floor(Number(run && run.v2 && rhythmDungeonIsEndless(run.course) ? run.played : run && run.cleared) || 0));
// 深さ → 合計点の順で比べる
const rhythmDungeonBetter = (aDepth, aScore, bDepth, bScore) => aDepth > bDepth || (aDepth === bDepth && aScore > bScore);
// 終わった潜りを記録へ入れる(通算と今週)。best は整えた後の形
const rhythmDungeonMergeBest = (best, run, nowMs = Date.now()) => {
  const all = rhythmDungeonNormalizeBest(best);
  if (!run || !RHYTHM_DUNGEON_COURSES[run.course]) return all;
  if (run.assisted) return all; // アシストを使った回は記録に入れない
  if (run.preview) return all;  // 公開の前にデバッグの見る印で潜った回も入れない
  if (run.crossed) return all;  // 違う遊びの始まり(週の区切り)をまたいだ回も入れない(週の途中で記録の数え方が混ざらないように)
  const rowKey = run.course === 'endless' && run.geared ? 'endlessGear' : run.course;
  const row = all[rowKey] || { ...rhythmDungeonNormalizeBestRow(null), clears: 0 }; const depth = rhythmDungeonRecordDepth(run); const score = Math.max(0, Math.floor(Number(run.score) || 0));
  // もう数えた潜り(同じ印)なら何も足さない。記録(このキー)と印を同じ書き込みで残すので、片付けがどこで止まっても二重に数えない
  const runId = rhythmDungeonRunId(run);
  if (runId && row.lastRun === runId) return all;
  const week = rhythmDungeonWeekKey(nowMs);
  const next = { ...row, runs: row.runs + 1, clears: row.clears + (run.conquered ? 1 : 0), ...(runId ? { lastRun: runId } : {}) };
  if (rhythmDungeonBetter(depth, score, row.depth, row.score)) { next.depth = depth; next.score = score; }
  if (row.week !== week) { next.week = week; next.weekDepth = depth; next.weekScore = score; }
  else if (rhythmDungeonBetter(depth, score, row.weekDepth, row.weekScore)) { next.weekDepth = depth; next.weekScore = score; }
  return { ...all, [rowKey]: next };
};
// 潜っている途中の状態。形が合わない・日が変わった物は捨てる(null)
const rhythmDungeonNormalizeRun = (raw, dayKey = '') => {
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !RHYTHM_DUNGEON_COURSES[raw.course] || raw.ended) return null;
  if (dayKey && raw.day && raw.day !== dayKey) return null;
  const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const boons = Array.isArray(raw.boons) ? raw.boons.filter((b) => RHYTHM_DUNGEON_BOON_BY_ID[b]) : [];
  const maxLife = Math.max(RHYTHM_DUNGEON_LIFE - RHYTHM_DUNGEON_LIFE_CUT_MAX, n(raw.maxLife, RHYTHM_DUNGEON_LIFE)); // ききのリボンで減った最大ライフも読み直せる
  return {
    ...rhythmDungeonNewRun(raw.course, n(raw.startedAt, 0), raw.day),
    floor: Math.max(1, Math.floor(n(raw.floor, 1))), cleared: Math.max(0, Math.floor(n(raw.cleared, 0))),
    life: Math.max(1, Math.min(maxLife, n(raw.life, maxLife))), maxLife, score: Math.max(0, Math.floor(n(raw.score, 0))),
    boons, picksLeft: Math.max(0, Math.min(3, Math.floor(n(raw.picksLeft, 0)))),
    used: Array.isArray(raw.used) ? raw.used.filter((s) => typeof s === 'string') : [],
    floors: Array.isArray(raw.floors) ? raw.floors.filter((f) => f && typeof f === 'object').slice(-200) : [],
    next: raw.next && typeof raw.next === 'object' && typeof raw.next.songId === 'string' ? raw.next : null,
    points: Math.max(0, Math.floor(n(raw.points, 0))),
    assisted: raw.assisted === true,
    offer: Array.isArray(raw.offer) ? raw.offer.filter((b) => RHYTHM_DUNGEON_BOON_BY_ID[b]).slice(0, RHYTHM_DUNGEON_OFFER_COUNT) : [],
    ...(raw.v2 === true ? rhythmDungeonNormalizeV2(raw) : {}),
    ...rhythmDungeonNormalizeShort(raw),
    ...rhythmDungeonNormalizePlay(raw),
    ...(Number.isInteger(raw.useNo) && raw.useNo > 0 && raw.useNo <= 99 ? { useNo: raw.useNo } : {}),
  };
};
// 新しい形(12/17)の項目。階の数は保存の値をそのまま使う(区切りの前に始めた回は前の形のまま・時刻で決め直さない)
//   total … その段の新しい階の数と同じときだけ / choices … 出ている3曲 / offered … 1つ前に出した3曲(次の3曲に出さない)/ preview … 見る印の回
const rhythmDungeonNormalizePick = (p) => (p && typeof p === 'object' && typeof p.songId === 'string' && typeof p.diffId === 'string' && typeof p.owner === 'string'
  ? { songId: p.songId, owner: p.owner, diffId: p.diffId, level: Number.isFinite(Number(p.level)) ? Number(p.level) : 0, boss: p.boss === true } : null);
const rhythmDungeonNormalizeShort = (raw) => {
  const want = RHYTHM_DUNGEON_SHORT_FLOORS[raw.course];
  const total = want && Number(raw.total) === want ? want : 0;
  const choices = (Array.isArray(raw.choices) ? raw.choices : []).map(rhythmDungeonNormalizePick).filter(Boolean).slice(0, RHYTHM_DUNGEON_CHOICE_COUNT);
  const offered = (Array.isArray(raw.offered) ? raw.offered : []).filter((o) => typeof o === 'string').slice(0, RHYTHM_DUNGEON_CHOICE_COUNT);
  return {
    total: total || undefined,
    ...(choices.length && !(raw.next && typeof raw.next === 'object') ? { choices } : { choices: null }),
    ...(offered.length ? { offered } : {}),
    ...(raw.preview === true ? { preview: true } : {}),
  };
};
// 4時を越えた潜り(12/17 社長「帰還したことにして、拾った物は持ち帰る」)。保存の日と今日が違う潜りを、帰還で終えた形にして返す
//   週も変わっていたら crossed の印(記録・ランキングに入れない・週の途中で数え方が混ざらないように)。形が壊れていたら null(続きからを出さない)
const rhythmDungeonStaleRun = (raw, dayKey, nowMs = Date.now()) => {
  if (!raw || typeof raw !== 'object' || !dayKey || !raw.day || raw.day === dayKey) return null;
  const run = rhythmDungeonNormalizeRun(raw, '');
  if (!run) return null;
  const crossed = rhythmDungeonWeekKey(Number(run.startedAt) || 0) !== rhythmDungeonWeekKey(nowMs);
  return { ...rhythmDungeonRetreat({ ...run, next: null, choices: null, picksLeft: 0, offer: [] }), stale: true, ...(crossed ? { crossed: true } : {}) };
};
// 持ち帰りの印(二重に持ち帰らない)。終えた潜りの印 `${course}:${startedAt}` を新しい順に20まで
const RHYTHM_DUNGEON_HOME_MAX = 20;
const rhythmDungeonRunId = (run) => (run && RHYTHM_DUNGEON_COURSES[run.course] && Number(run.startedAt) > 0 ? `${run.course}:${Math.floor(Number(run.startedAt))}` : '');
const rhythmDungeonNormalizeHome = (raw) => (Array.isArray(raw) ? raw.filter((s) => typeof s === 'string' && /^[a-z]+:\d+$/.test(s)).slice(0, RHYTHM_DUNGEON_HOME_MAX) : []);
const rhythmDungeonMarkHome = (home, run) => { const id = rhythmDungeonRunId(run); const list = rhythmDungeonNormalizeHome(home); return id ? [id, ...list.filter((x) => x !== id)].slice(0, RHYTHM_DUNGEON_HOME_MAX) : list; };
const rhythmDungeonHomeHas = (home, run) => { const id = rhythmDungeonRunId(run); return !!id && rhythmDungeonNormalizeHome(home).includes(id); };
// 違う遊びの項目(扉・いまの部屋・前室)。形が違う物は捨てる
const rhythmDungeonNormalizeCurses = (list) => (Array.isArray(list) ? list.filter((c) => RHYTHM_DUNGEON_CURSE_BY_ID[c]).slice(0, 2) : []);
const rhythmDungeonNormalizeV2 = (raw) => {
  const doors = (Array.isArray(raw.doors) ? raw.doors : []).filter((d) => d && typeof d === 'object' && RHYTHM_DUNGEON_ROOMS[d.kind]).slice(0, 4).map((d) => ({
    kind: d.kind,
    ...(d.kind === 'curse' || d.inner === 'curse' ? { curses: rhythmDungeonNormalizeCurses(d.curses) } : {}),
    ...(d.kind === 'mystery' ? { inner: ['normal', 'curse', 'rest', 'treasure'].includes(d.inner) ? d.inner : 'normal' } : {}),
    ...(d.pick && typeof d.pick === 'object' && typeof d.pick.songId === 'string' && typeof d.pick.diffId === 'string' ? { pick: d.pick } : {}),
  }));
  const r = raw.room && typeof raw.room === 'object' && (RHYTHM_DUNGEON_SINGING_ROOMS.includes(raw.room.kind) || (raw.room.kind === 'boss' && RHYTHM_DUNGEON_BOSS_FX_BY_ID[raw.room.fx])) ? raw.room : null;
  const loot = (Array.isArray(raw.loot) ? raw.loot : []).map(rhythmDungeonNormalizeItem).filter(Boolean).slice(0, RHYTHM_DUNGEON_LOOT_RUN_MAX);
  const has = (uid) => typeof uid === 'string' && loot.some((it) => it.uid === uid);
  const gear = {}; const rg = raw.gear && typeof raw.gear === 'object' ? raw.gear : {};
  for (const sl of RHYTHM_DUNGEON_SLOTS) { const it = has(rg[sl.id]) ? loot.find((x) => x.uid === rg[sl.id]) : null; if (it && RHYTHM_DUNGEON_GEAR_BY_ID[it.base].slot === sl.id) gear[sl.id] = it.uid; }
  const found = raw.found && has(raw.found.uid) ? loot.find((x) => x.uid === raw.found.uid) : null;
  const played = Number.isFinite(Number(raw.played)) ? Math.max(0, Math.min(100000, Math.floor(Number(raw.played)))) : 0;
  const carried = (Array.isArray(raw.carried) ? raw.carried : []).filter((uid) => has(uid)).slice(0, 3);
  const slainCount = Number.isFinite(Number(raw.slainCount)) ? Math.max(0, Math.min(9999, Math.floor(Number(raw.slainCount)))) : 0;
  // 段5: 店の中(品物・買った物)・店に入った印・助手の部屋の印
  const rs = raw.shop && typeof raw.shop === 'object' ? raw.shop : null;
  const shop = rs ? {
    offer: (Array.isArray(rs.offer) ? rs.offer : []).filter((b) => RHYTHM_DUNGEON_BOON_BY_ID[b]).slice(0, RHYTHM_DUNGEON_OFFER_COUNT),
    item: rhythmDungeonNormalizeItem(rs.item),
    bought: (Array.isArray(rs.bought) ? rs.bought : []).filter((w) => RHYTHM_DUNGEON_SHOP_PRICES[w]).slice(0, 3),
  } : null;
  const v5 = { ...(shop ? { shop } : {}), ...(raw.shopDone === true || shop ? { shopDone: true } : {}), ...(raw.buddyNext === true ? { buddyNext: true } : {}) };
  return { v2: true, ...v5, played, ...(raw.preview === true ? { preview: true } : {}), carried, geared: raw.geared === true, ...(slainCount ? { slainCount } : {}), ...(raw.bare === true ? { bare: true } : {}), doors, room: r ? { kind: r.kind, mystery: r.mystery === true, ...(r.kind === 'treasure' ? { short: true } : {}), ...(r.kind === 'boss' ? { fx: r.fx } : {}), curses: rhythmDungeonNormalizeCurses(r.curses) } : null, swap: raw.swap === true, loot, gear, found, ...(typeof raw.note === 'string' ? { note: raw.note.slice(0, 40) } : {}) };
};
// 初めての印(称号)。ダンジョンの段は 'clear'(初めての踏破)、無限回廊は 10・20・30 階を初めて越えた
const RHYTHM_DUNGEON_TITLE_MARKS = Object.freeze(['clear', 10, 20, 30]);
const rhythmDungeonNormalizeTitles = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  return Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map((id) => [id, Array.isArray(src[id]) ? src[id].filter((m) => RHYTHM_DUNGEON_TITLE_MARKS.includes(m)) : []]));
};
const rhythmDungeonNewTitles = (titles, run) => {
  const t = rhythmDungeonNormalizeTitles(titles);
  // 公開の区切りをまたいだ回(crossed)も、記録と同じく称号に入れない(アストラ第4弾 8)
  if (!run || !RHYTHM_DUNGEON_COURSES[run.course] || run.assisted || run.preview || run.crossed) return [];
  if (!rhythmDungeonIsEndless(run.course)) return run.conquered && !t[run.course].includes('clear') ? ['clear'] : [];
  return [10, 20, 30].filter((m) => rhythmDungeonRecordDepth(run) >= m && !t[run.course].includes(m));
};

// 今日潜った回数(段ごと)。day が今日でなければ0から
const rhythmDungeonNormalizeDaily = (raw, dayKey) => {
  const src = raw && typeof raw === 'object' && raw.day === dayKey ? raw.counts : null;
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return { day: String(dayKey || ''), counts: Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map((id) => [id, n(src && src[id])])) };
};
const rhythmDungeonLeft = (daily, courseId) => Math.max(0, rhythmDungeonCourse(courseId).perDay - ((daily && daily.counts && daily.counts[courseId]) || 0));
// 潜りに残した「今日の何回目か」(run.useNo)と、今日の回数をそろえる。回数の方が少なければ、潜りの数に合わせる(同じなら同じ物を返す)
const rhythmDungeonDailyWithRun = (daily, run) => {
  const no = run && Number(run.useNo); const c = run && run.course;
  if (!daily || !(no > 0) || !RHYTHM_DUNGEON_COURSES[c] || (run.day && run.day !== daily.day) || ((daily.counts && daily.counts[c]) || 0) >= no) return daily;
  return { ...daily, counts: { ...daily.counts, [c]: no } };
};
// 今日の残りの合計。いま入れる段だけを数える(まだ開いていない段の回数は入れない・2026-12-26)。ready … { 段の id: 入れるか }
const rhythmDungeonLeftAll = (daily, ready) => RHYTHM_DUNGEON_COURSE_IDS.reduce((n, id) => n + (ready && ready[id] ? rhythmDungeonLeft(daily, id) : 0), 0);
const rhythmDungeonUseOne = (daily, courseId) => ({ ...daily, counts: { ...daily.counts, [courseId]: ((daily.counts && daily.counts[courseId]) || 0) + 1 } });

// ===== ビートダンジョンのお話(2026-12-10 社長 r1210-084・089・091。台本の全文は docs/progress/beat-dungeon-story-2026-12-10/story-script.md) =====
// 主になるのは HOME で流れる5話(台本は data/assistants.js の RHYTHM_DUNGEON_STORY_1〜5)。ダンジョンの中は、ボスの階の前の1行と、無限回廊の10階ごとの帯だけ(曲は足さない)。
// 公開の印(2026-12-10 真にした): 偽のあいだは、デバッグの「ビートダンジョンのお話を見る」の印(端末だけ・80-screen-rhythm-dungeon.jsx の rhythmDungeonStoryOpen)を入れた人にしか出さない。
const RHYTHM_DUNGEON_STORY_PUBLIC_RELEASE = true; // 2026-12-10 社長が止め絵と台詞を見て「このまま公開」(r1210-094)
const RHYTHM_DUNGEON_STORY_ID_LIST = Object.freeze(['rhythm_dungeon_story_1', 'rhythm_dungeon_story_2', 'rhythm_dungeon_story_3', 'rhythm_dungeon_story_4', 'rhythm_dungeon_story_5']);
// 次に HOME で流す1話。第1話はだれにでも。第2〜5話は 初級・中級・上級・HELL の初めての踏破(best の clears)のあと。見ていない最初の1話だけを返す(1回に1話)
const rhythmDungeonStoryNextId = (seen, best) => {
  if (!Array.isArray(seen)) return null;
  const idx = RHYTHM_DUNGEON_STORY_ID_LIST.findIndex((id) => !seen.includes(id));
  if (idx < 0) return null;
  if (idx === 0) return RHYTHM_DUNGEON_STORY_ID_LIST[0];
  const row = best && typeof best === 'object' ? best[RHYTHM_DUNGEON_TIER_IDS[idx - 1]] : null;
  return row && Number.isFinite(Number(row.clears)) && Number(row.clears) > 0 ? RHYTHM_DUNGEON_STORY_ID_LIST[idx] : null;
};
// お話の開き方に使う「踏破した回数」。前の形の記録(best)と新しい階の数の記録(best2・12/17)を足す(どちらかで踏破していれば次の話)
const rhythmDungeonStoryBest = (best, best2) => {
  const a = best && typeof best === 'object' ? best : {}; const b = best2 && typeof best2 === 'object' ? best2 : {};
  return Object.fromEntries(RHYTHM_DUNGEON_TIER_IDS.map((id) => [id, { clears: (Number(a[id] && a[id].clears) || 0) + (Number(b[id] && b[id].clears) || 0) }]));
};
// ③ ボスの階の前の1行(ダンジョンは段と階で決まった1行・無限回廊は5階ごとに4人が順に)
const RHYTHM_DUNGEON_STORY_BOSS_LINES = Object.freeze({
  'beginner:5': { who: 'atsu', t: '次はボスだね笑 部屋の主、出てくるかも笑' },
  'middle:5': { who: 'momosuke', t: 'ここの主、さっきより大きい音してない？ w' },
  'middle:10': { who: 'kiki', t: '奥から、重い音がしまつ……。気を引きしめて、でつ' },
  'upper:5': { who: 'mua', t: '影の気配、まぢで近いぢゃん……！' },
  'upper:10': { who: 'atsu', t: 'ここまで来たら、ボスくらい笑って行こ笑' },
  'hell:5': { who: 'kiki', t: 'ここは部屋の中心に近いでつ。曲の音が、体にひびきまつ' },
  'hell:10': { who: 'mua', t: '最後の番人ぢゃん！ ここを越えたら、あの子に会えるかも！' },
});
const RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES = Object.freeze([
  { who: 'mua', t: 'また番人ぢゃん！' },
  { who: 'momosuke', t: '部屋が増えたぶん、番人も増えた？ w' },
  { who: 'kiki', t: '気を引きしめまつ、でつ' },
  { who: 'atsu', t: 'いつもの番人だよ笑 いつも通りいこ笑' },
]);
// ④ 無限回廊の10階ごとの帯(10・20・30・40・50 は決まった文。60 以降は みゅあ→きき→もも→あつ の順にくり返し、100階ごとは4人そろえる)
const RHYTHM_DUNGEON_STORY_MILESTONE_LINES = Object.freeze({
  10: { who: 'kiki', t: 'もう10階でつ……。部屋が、あとから増えているようでつ' },
  20: { who: 'mua', t: '20階！ まぢどこまで続くのこれ！ ……でも曲、ずっと聞こえる！' },
  30: { who: 'momosuke', t: '30階だって w 部屋、ももたちが降りるたびに増えてない？' },
  40: { who: 'atsu', t: '40階か笑 ここまで来たら、もう住めそうだよね笑' },
  50: { who: 'mua', t: '50階……！ 緑の子も、どこかで聞いててくれてるかな' },
});
const RHYTHM_DUNGEON_STORY_MILESTONE_POOL = Object.freeze({
  kiki: Object.freeze(['{f}階でつ……。曲は、ずっとやさしいままでつね', '部屋の数を、数えるのをやめました。……でも、曲は数えられまつ', 'ここまで潜ったことを、ちゃんと覚えておきたいでつ']),
  momosuke: Object.freeze(['{f}階って w もうただの旅じゃん', 'ねえ、緑の子、どこかで聞いてるかな。聞こえてたらうれしいんだけど', '部屋、増えるの早くない？ w ももたちが追いつけないじゃん']),
  atsu: Object.freeze(['{f}階笑 ここまで来たら、もう家だね笑', '曲が鳴ってるかぎり、まだ行けるよね笑', '疲れたら帰ればいいしね笑 でも、あと1階だけ笑']),
  mua: Object.freeze(['{f}階！ まぢすごいぢゃん、あたしたち！', 'どこまで続くか分かんないけど、この曲があれば怖くないぢゃん！', '曲、さっきよりちょっと嬉しそうぢゃん？ 気のせいかな']),
});
const RHYTHM_DUNGEON_STORY_MILESTONE_ORDER = Object.freeze(['kiki', 'momosuke', 'atsu', 'mua']); // 60 階から。50 の みゅあ の次は きき
const RHYTHM_DUNGEON_STORY_HUNDRED = Object.freeze([
  { who: 'kiki', t: '{f}階でつ……。みなさんのおかげでつ' },
  { who: 'momosuke', t: '{f}階だって w ここ、もうももたちの部屋じゃん' },
  { who: 'atsu', t: '{f}階笑 おつかれ笑' },
  { who: 'mua', t: '全員そろって{f}階ぢゃん！ いえーい！' },
]);
// 地図の上に出す帯。nextFloor … これから潜る階。返すのは { kind:'boss'|'milestone', head, rows:[{who,t}] } か null
// total … 新しい形の回の階の数(12/17)。最後の階のボスは、前の形の最後のボスの言葉(例: 中級3階 → 'middle:10')
const rhythmDungeonStoryBand = (courseId, nextFloor, total = 0) => {
  const c = RHYTHM_DUNGEON_COURSES[courseId]; const f = Math.floor(Number(nextFloor));
  if (!c || !Number.isFinite(f) || f < 1) return null;
  const t = c.kind === 'endless' ? 0 : Math.max(0, Math.floor(Number(total) || 0));
  if (rhythmDungeonIsBossOf(f, t)) {
    const row = c.kind === 'endless' ? RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES[(f / RHYTHM_DUNGEON_BOSS_EVERY - 1) % RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES.length] : RHYTHM_DUNGEON_STORY_BOSS_LINES[`${courseId}:${t > 0 ? c.floors : f}`];
    return row ? { kind: 'boss', head: '', rows: [row] } : null;
  }
  const done = f - 1;
  if (c.kind !== 'endless' || done < 10 || done % 10 !== 0) return null;
  const fill = (t) => String(t).replace('{f}', String(done));
  if (done % 100 === 0) return { kind: 'milestone', head: `${done}階に到達`, rows: RHYTHM_DUNGEON_STORY_HUNDRED.map((r) => ({ who: r.who, t: fill(r.t) })) };
  const fixed = RHYTHM_DUNGEON_STORY_MILESTONE_LINES[done];
  if (fixed) return { kind: 'milestone', head: `${done}階に到達`, rows: [fixed] };
  const n = done / 10; // 6 から
  const who = RHYTHM_DUNGEON_STORY_MILESTONE_ORDER[(n - 6) % RHYTHM_DUNGEON_STORY_MILESTONE_ORDER.length];
  const pool = RHYTHM_DUNGEON_STORY_MILESTONE_POOL[who];
  return { kind: 'milestone', head: `${done}階に到達`, rows: [{ who, t: fill(pool[Math.floor((n - 6) / RHYTHM_DUNGEON_STORY_MILESTONE_ORDER.length) % pool.length]) }] };
};
