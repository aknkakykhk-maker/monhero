// モンヒロビートの週間ランキング／期間限定イベントの定義
// (docs/spec/RHYTHM_RANKING.md §6・§7。フェーズ3「週間ランキング(報酬なし)」)。
//
// ここに置くのは「いつの週か」と「その週の対象曲はどれか」だけ。
// 順位そのものは Supabase 側の関数(rhythm_event_song_bests / rhythm_event_totals)が集計する。
// 端末は集計済みの数十行を受け取って並べるだけなので、曲が増えても通信量は変わらない(§8.7)。
//
// ★期間の正本はサーバー(rhythm_week_window)。端末の時計を進めても週は変わらない(§6.1)。
//   ここにある週の計算は、①ランキングを開く前に「いまどの週か」を見当づける
//   ②残り時間を1秒ごとに数える(そのたびにサーバーへ聞きに行かないため)の2つにだけ使う。
// ★曲数・曲名をどこにも書き写さない(§5.1)。対象曲はIDで書き、表示名は実データから引く。

// 週の区切りは毎週月曜 4:00 JST(2026-11-09 から。それより前の週は月曜 5:00 JST)。
//   2026-11-07 社長「てかぜんぶ4時に統一して」→ 週は「次の週から月曜4:00」。
//   切り替えの週(2026-11-02 05:00 〜 2026-11-09 04:00)だけ1時間短い。週のID(月曜の日付)は前も後も変わらない。
//   サーバーのビュー rhythm_week_window も同じ日時で切り替わる(docs/sql/rankings/RHYTHM_WEEK_4AM_APPLY.sql)。
// 2026-09-14(月) 05:00 JST を基準点にして、そこから7日ずつ数える(切り替えより前)。
// 基準点を固定にしておくと、端末の地域設定や夏時間の有無に左右されない
// (JSTに夏時間は無いが、Dateの曜日計算を端末の時間帯に任せないためにこの形にする)。
const RHYTHM_WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const RHYTHM_WEEK_ANCHOR_MS = Date.UTC(2026, 8, 13, 20, 0, 0); // 2026-09-14 05:00 JST
const RHYTHM_JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const RHYTHM_WEEK_SWITCH_MS = Date.UTC(2026, 10, 8, 19, 0, 0); // 2026-11-09 04:00 JST。ここから月曜4:00区切り

// その時刻が属する週の始まり(月曜4:00 JST。切り替えより前は月曜5:00)。壊れた値は基準点へ倒す
// (null を Number() に通すと 0 = 1970年になってしまうので、先にはじく)
const rhythmWeekStartMs = (nowMs) => {
  const t = (nowMs === null || nowMs === undefined || nowMs === '') ? NaN : Number(nowMs);
  if (!Number.isFinite(t)) return RHYTHM_WEEK_ANCHOR_MS;
  if (t >= RHYTHM_WEEK_SWITCH_MS) return RHYTHM_WEEK_SWITCH_MS + Math.floor((t - RHYTHM_WEEK_SWITCH_MS) / RHYTHM_WEEK_MS) * RHYTHM_WEEK_MS;
  return RHYTHM_WEEK_ANCHOR_MS + Math.floor((t - RHYTHM_WEEK_ANCHOR_MS) / RHYTHM_WEEK_MS) * RHYTHM_WEEK_MS;
};
// その週の終わり(= 次の週の始まり)。切り替えの週だけ7日より1時間短い
const rhythmWeekEndMs = (startMs) => (startMs < RHYTHM_WEEK_SWITCH_MS ? Math.min(startMs + RHYTHM_WEEK_MS, RHYTHM_WEEK_SWITCH_MS) : startMs + RHYTHM_WEEK_MS);
// その週の1つ前の週の始まり(7日を引くと、切り替えをまたいだとき1時間ずれるので、こちらを使う)
const rhythmPrevWeekStartMs = (startMs) => rhythmWeekStartMs(startMs - 1);
// 週の始まりと終わり。終わりは次の週の始まりと同じ時刻(その瞬間は次の週に入る)
const rhythmWeekWindow = (nowMs) => {
  const startMs = rhythmWeekStartMs(nowMs);
  return { startMs, endMs: rhythmWeekEndMs(startMs) };
};
// 週のID。フェーズ4で報酬の受取フラグの一部になるので、**あとから形を変えない**(§7)。
// 週の始まり(月曜5:00 か 4:00 JST)の日付そのままで weekly_YYYY_MM_DD になる
const rhythmWeekId = (nowMs) => {
  const jst = new Date(rhythmWeekStartMs(nowMs) + RHYTHM_JST_OFFSET_MS);
  const pad = (n) => String(n).padStart(2, '0');
  return `weekly_${jst.getUTCFullYear()}_${pad(jst.getUTCMonth() + 1)}_${pad(jst.getUTCDate())}`;
};

// ===== 週間ランキング =====
//
// ★2026-09-11・ユーザー指示「週間ランキングはそれのみにして、対応曲があるのは
//   イベントのほうにして」。**週間に対象曲は無い**。公開曲すべてが対象で、
//   部門も分けない1本のランキングにする。
//   (それまでは3曲の組を週ごとに回していたが、対象曲の仕組みはイベント専用にした)
//
// 中身は「総合」ランキングの今週ぶん。曲ごとのベストを全曲ぶん合計して競う。
// 「総合」と違うのは数える期間だけ。
//   総合   … ずっと(はじめてからの全期間)
//   週間   … 今週だけ(月曜5:00 JST 区切り)
//
// ★曲の一覧をここに書かない。公開曲が増えれば、そのまま週間の対象も増える(§5.1)。
//
// ★2026-09-13・ユーザーが決めた: **週間は「累計」方式**へ変えた。
//   「曲別合算方式じゃなくて、どの曲でもやった分のスコア加算」。
//   その週に出した記録を**全部そのまま足す**(同じ曲を何回遊んでも、そのつど積み上がる)。
//     総合(常設) … 曲ごとのベストを全曲ぶん合計 = **うまさ**
//     週間       … その週に出した記録をぜんぶ足す = **やりこみ量**
//   難易度ごとに満点が違う(EASY 80万〜MASTER 100万。2026-10-13 までは EASY 60万から10万刻み)ので、足すだけで難易度差は自然に付く。
//   重み付けはしない。上限も付けない。
//   ★**回数ボーナス(イベントの playBonus)は週間には付けない。**
//     累計そのものが回数を反映しているので、二重になる。
//   集計はサーバーの rhythm_week_score_totals(docs/sql/rankings/RHYTHM_WEEK_TOTAL_APPLY.sql)。

// 期間限定イベント(kind:'limited')。
// 週間とは別のタブで、同時に動く(§7・2026-09-11にユーザーが決めた)。
// **対象曲を持つのはこちらだけ**。id は受取フラグの一部になるので、**あとから変えない**。
//
// banner … 告知用の画像(images/events/…)。イベントタブの上と曲えらびの案内に出す。
//   書かなければ画像は出ない(仕組みだけあって画像が無い状態でも画面は壊れない)。
//   ★入れる前に軽くすること(CLAUDE.md ⑥-2)。横1080px・JPEG・quality 80・mozjpeg で
//     150KB以内が目安。起動時には読まない(開いたときに初めて読む)ので、
//     index.html の SIZES には入らない。
// rewardLineageBySongId … その曲の部門の1〜5位へ配る超越の実の種族(主血統id)。
//   書かなければ、その部門の報酬はプシュケーだけになる。
// totalReward … 総合部門の1〜5位へ配るもの。'heroProof'(勇者の証) か 'rainbowFruit'(虹の超越の実)。
//   書かなければ総合もプシュケーだけ。
// ★週間(kind:'weekly')には報酬を付けていない(フェーズ3は報酬なし)。
//   報酬が要るのは、いまのところ期間限定イベントだけ。
// ===== 花の女3人のモンヒロビートイベント(2026-11-23〜11-30・台帳 r1119-101・台本 docs/progress/event-flower3/script.md) =====
// 社長「みゅあ・きき・ももの新曲3曲でモンビーイベント。毎日開く形(パンドラと同じ)」。
//   ・3曲は開始(11/23 10:00)から全部遊べる。毎日開くのはお話だけ(社長「新曲が1曲ずつ追加は意図と違う」・パンドラと同じ形)。
//     曲えらびに出る時刻は FLOWER3_SONG_SLOTS の openAt(3曲とも開始の時刻)を rhythm-mode.js の rhythmSongReleased が見る
//   ・3曲はイベントのあいだ無料、終わったら1曲 RHYTHM_SONG_DEFAULT_PRICE(500)のビートPで買う曲になる(39-rhythm-song-owned.jsx の rhythmSongPrice がここを見る)
//   ・開始はパンドラと同じ月曜12:00、終わりは週の区切り(月曜4:00・画面は 3:59 まで)
// ★曲の受け口: 曲は別の会話が rhythm-song-add で1曲ずつ入れる。入れたら songId の仮の名前を本物の id へ差し替える
//   (ここの1か所だけ。仮の名前のままでも、まだ公開曲に無い曲はイベントから外れるだけで画面は壊れない)。
//   short ver. を作った曲は FLOWER3_SONG_VERSIONS へ { 本編のid: ['本編のid_short'] } を足す(同じ曲として数える・パンドラと同じ)
// ★イベントは「公開曲に入っている受け口の曲」が1曲でもあるときだけ RHYTHM_EVENTS へ入る(曲の有無は読み込み時に決まる静的なデータ。時刻ではない)。
//   曲が増えたら部門・参加報酬の曲数も自動で増える
// id はイベント会話の既読・受取フラグに使うので、あとから変えない
const FLOWER3_EVENT_ID = 'flower3_2026_11_23';
// 期間は 2026-11-23 10:00 〜 11-30 0:00(社長・台帳 r1119-101 追記)。週(11/23 4:00〜11/30 4:00)の中に収まるので週をまたがない
const FLOWER3_START_AT = '2026-11-23T10:00:00+09:00';
const FLOWER3_END_AT = '2026-11-30T00:00:00+09:00';
const FLOWER3_DISPLAY_END_AT = '2026-11-29T23:59:00+09:00';
// 名前(台帳 r1119-101 追記・窓口が決めた)。札は2行(FLOWER3_EVENT_TITLE / FLOWER3_EVENT_SUBTITLE)
const FLOWER3_EVENT_TITLE = '咲かせて！ハナウタ・ノート';
const FLOWER3_EVENT_SUBTITLE = '花の3人、曲づくりに夢中！';
const FLOWER3_EVENT_NAME = `${FLOWER3_EVENT_TITLE} ～${FLOWER3_EVENT_SUBTITLE}～`;
// イベント曲を遊んだときのビートP(台帳 r1119-103「イベント曲だけ7倍」)。イベントの無い日の貯まり方(0.2)の7倍。
// ほかの公開曲はランキングイベントの計算どおり(1.0=いつもの5倍)。クイック周回は5倍のまま
const FLOWER3_TARGET_POINT_BOOST = 7;
const FLOWER3_SONG_SLOTS = Object.freeze([
  // 曲名は窓口から(BRAND NEW SKY / 全部必殺技でつ( `･ω･) / きみ待ち♡ループ)。id は曲を入れる会話の報告が届いたら差し替える
  // rewardLineage … その曲の部門の1〜5位へ配る超越の実の種族(社長 11-22: みゅあの曲=モッチー・ききの曲=ザン・ももの曲=ユグ)
  Object.freeze({ slot: 1, owner: 'mua', songId: 'brand_new_sky', openAt: FLOWER3_START_AT, rewardLineage: 'mocchi' }),
  Object.freeze({ slot: 2, owner: 'kiki', songId: 'zenbu_hissatsuwaza', openAt: FLOWER3_START_AT, rewardLineage: 'zan' }),
  Object.freeze({ slot: 3, owner: 'momosuke', songId: 'kimimachi_loop', openAt: FLOWER3_START_AT, rewardLineage: 'yggdrasil' }),
]);
const FLOWER3_SONG_VERSIONS = Object.freeze({});
// 告知の横長の絵(キービジュアル v2・社長 11-22。元は docs/progress/beat/event-flower3/assets/keyvisual-wide-v2.png を元の大きさのまま JPEG へ)。
// 絵を差し替えるときは同じ道のファイルを置き換えるだけ(?v= は build.js が打ち直す)。お知らせ(changelog.js)の予告・開始の2件も同じ道
const FLOWER3_BANNER = 'images/events/flower3-2026-wide.jpg?v=666d1c6a0683';
// 受け口の曲のうち、公開曲の一覧(rhythm-mode.js・先に読み込まれる)に入っているもの
const flower3PublishedSlots = () => {
  // 検査の道具が読む順番を変えて連結すると、まだ初期化されていない const を typeof でも触れずに止まるので、try で包む
  let published = [];
  try { published = (typeof RHYTHM_DEMO_SONG_IDS !== 'undefined' && Array.isArray(RHYTHM_DEMO_SONG_IDS)) ? RHYTHM_DEMO_SONG_IDS : []; } catch (_) { published = []; }
  return FLOWER3_SONG_SLOTS.filter(slot => published.includes(slot.songId));
};
// イベントで日ごとに開く曲の、開く時刻(ミリ秒)。受け口でない曲は null。short ver. は本編と同じ時刻
const rhythmEventSongOpenAtMs = (songId) => {
  const id = String(songId || '');
  const slot = FLOWER3_SONG_SLOTS.find(s => s.songId === id
    || (Array.isArray(FLOWER3_SONG_VERSIONS[s.songId]) && FLOWER3_SONG_VERSIONS[s.songId].includes(id)));
  const ms = slot ? Date.parse(slot.openAt) : NaN;
  return Number.isFinite(ms) ? ms : null;
};
// イベントのあいだだけ無料で、終わったらビートPで買う曲か。無料が終わる時刻(ミリ秒)を返す。受け口でない曲は null
const rhythmEventFreeSongUntilMs = (songId) => (rhythmEventSongOpenAtMs(songId) === null ? null : Date.parse(FLOWER3_END_AT));
const flower3RhythmEvent = (() => {
  const slots = flower3PublishedSlots();
  if (slots.length === 0) return null;
  const songIds = slots.map(slot => slot.songId);
  const versions = Object.fromEntries(songIds.filter(id => Array.isArray(FLOWER3_SONG_VERSIONS[id]))
    .map(id => [id, Object.freeze([...FLOWER3_SONG_VERSIONS[id]])]));
  return Object.freeze({
    id: FLOWER3_EVENT_ID,
    kind: 'limited',
    name: FLOWER3_EVENT_NAME,
    startAt: FLOWER3_START_AT,
    endAt: FLOWER3_END_AT,
    ...(FLOWER3_BANNER ? { banner: FLOWER3_BANNER } : {}),
    songIds: Object.freeze(songIds),
    ...(Object.keys(versions).length ? { songVersions: Object.freeze(versions) } : {}),
    // 超越の実の種族は受け口の rewardLineage(社長の決定)
    rewardLineageBySongId: Object.freeze(Object.fromEntries(slots.map(slot => [slot.songId, slot.rewardLineage]))),
    totalReward: 'heroProof',
    playBonus: true,
    // 対象曲のビートPの倍率(イベントの無い日の何倍か)。書かないイベントは今までどおり1.5(=7.5倍)
    targetPointBoost: FLOWER3_TARGET_POINT_BOOST,
    // 参加報酬は「対象曲をすべて遊ぶ」。曲数は入っている曲の数(3曲そろえば3)
    participationReward: Object.freeze({ songs: songIds.length, gold: 3000, psyche: 50 }),
  });
})();

const RHYTHM_EVENTS = Object.freeze([
  // 2026-09-11・ユーザー指示「試験イベントとしてゲリラで週末イベントみたいな形でやる」。
  // 金曜15:00から月曜5:00まで。
  //
  // ★終わりを週の区切り(月曜5:00)に合わせてあるのは、**イベントが週をまたがないようにする**ため。
  //   またぐと、そのイベントの記録が2つの週間ランキングへ割れる。
  //   「イベントで出した記録なのに、今週の週間ランキングに半分しか入っていない」ことになり、
  //   どちらを見ればいいのか分からなくなる。
  //   区切りに合わせておけば、イベントの期間はまるごと1つの週の中に収まる。
  //   ★以前ここに「終わった瞬間に週間ランキングへ戻る」と書いていたのは、週間を
  //     お休みさせる設計だったころの名残。いまは週間とイベントは別のタブで同時に動くので、
  //     お休みも空白も無い(2026-09-11・ユーザー指示「別々に作ったほうがいい」)。
  Object.freeze({
    id: 'weekend_2026_09_11',
    kind: 'limited',
    name: 'モンヒロビート 週末ゲリラ杯',
    startAt: '2026-09-11T15:00:00+09:00',
    endAt: '2026-09-14T05:00:00+09:00',
    // 告知画像(横長)。イベントタブの上に出す。起動時の告知は正方形のほうを使う
    // (更新履歴の image。縦に余裕がある場所なので、大きい絵のほうが映える)
    banner: 'images/events/monbeat-event-2026-09-11-wide.jpg?v=628fda574507',
    songIds: Object.freeze(['monster_hero', 'kaze_ga_soyogu', 'close_to_your_heart']),
    rewardLineageBySongId: Object.freeze({
      monster_hero: 'suezo',
      kaze_ga_soyogu: 'mocchi',
      close_to_your_heart: 'tiger',
    }),
    totalReward: 'heroProof',
    // 回数ボーナス(2026-09-11・ユーザー指示)。遊んだ回数ぶん自分のベストへ加点する。
    // 割合は RHYTHM_EVENT_PLAY_BONUS_RATES(難易度ごと)。イベントごとに入り切りできるよう、
    // ここに書いたときだけ効く(週間ランキングには付かない)
    playBonus: true,
    // 参加報酬(2026-09-11・ユーザー指示「3曲すべて遊んだらもらえる」)。
    // 入賞しなくても、対象曲を**すべて**遊べばもらえる。
    // songs は「何曲遊べば成立か」。書かなければ参加報酬は無し
    //
    // ★heroProof は 2026-09-13 にユーザーが足したお礼(「初のイベントで結構な数が
    //   参加してくれて感謝の気持ちとして参加賞に勇者の証を10個追加でプレゼント」)。
    //   閉幕の会話(monbeat_cup_2026_09_thanks)で同じ数を話しているので、
    //   ここを変えたら台本も直すこと(rhythm-event-thanks-check.js が突き合わせる)。
    participationReward: Object.freeze({ songs: 3, gold: 3000, psyche: 50, heroProof: 10 }),
  }),
  // 第2回(2026-09-17・ユーザー指示)。木曜12:00から月曜4:00まで。
  //
  // ★終わりは週の区切り(月曜5:00)の1時間前。週をまたがないので、この回の記録は
  //   まるごと 9/14 5:00〜9/21 5:00 の週の中に収まる(RHYTHM_EVENT_PLAYBOOK.md §0)。
  // ★対象3曲はすべて既存の公開曲。新曲は足していない
  //   (mou_hitotsu_no_sekai_e はドラさんのゲーム「CREATE MONSTERS」の曲で、
  //    2026-09-14 からモンヒロビートに入っている)。
  // ★ビートPは songIds に入れるだけで 1.5倍になる(rhythmEventPointAwardAt)。
  //   期間中は公開曲ならどれでも1.0倍で貯まり、対象3曲だけ1.5倍。ここに書くこと以外は無い。
  // ★報酬は 2026-09-17 にユーザーが決めた。曲ごとの超越の実の種族だけが今回ぶんで、
  //   順位ごとの個数(5/4/3/2/1)とプシュケー(1,000〜200)は全イベント共通の決めごと
  //   (RHYTHM_EVENT_REWARD_COUNTS / RHYTHM_EVENT_REWARD_PSYCHE)をそのまま使う。
  Object.freeze({
    id: 'symphony_2026_09_17',
    kind: 'limited',
    name: '第2回 モンヒロビート「異世界交響祭」',
    startAt: '2026-09-17T12:00:00+09:00',
    endAt: '2026-09-21T04:00:00+09:00',
    banner: 'images/events/monbeat-event-2026-09-17-wide.jpg?v=b2ff791693ca',
    songIds: Object.freeze(['mou_hitotsu_no_sekai_e', 'pandora_boss_remix', 'the_city_beneath_the_comets']),
    // 曲ごとの部門の1〜5位へ配る超越の実の種族(2026-09-17・ユーザー指示)。
    // Stay With Me は Pandora のエンディングテーマで、Pandora の主血統が pixie
    rewardLineageBySongId: Object.freeze({
      mou_hitotsu_no_sekai_e: 'golem',
      pandora_boss_remix: 'pixie',
      the_city_beneath_the_comets: 'ham',
    }),
    totalReward: 'heroProof',
    // 回数ボーナス。期間中に対象曲を遊んだ回数ぶん、ランキング用のスコアへ加点される
    // (ビートPとは無関係。ビートP側へ混ぜない・RHYTHM_EVENT_POINTS.md §8)
    playBonus: true,
    // 参加報酬。対象3曲を**すべて**遊べば、入賞しなくてももらえる
    participationReward: Object.freeze({ songs: 3, gold: 3000, psyche: 50 }),
  }),
  // 第3回(2026-11-01・社長)。「鍵の向こう側へ ～パンドラとふたつの翼～」。11/2(月) 12:00 〜 11/9(月) 4:00(画面は 3:59 まで)。
  // (2026-11-02 社長: 開始を 4:00 から 12:00 へ遅らせた)
  // ★報酬は今までのイベントと同じ(順位ごとの個数・プシュケーは共通の決めごと)。超越の実は3曲ともピクシー(パンドラの主血統)。
  // ★3曲目は「月が満ちる前に」から新曲「Altar of the World Tree, Beneath the White Night」へ差し替えた(2026-11-02 社長)。
  // ★原曲とショート版を「同じ曲」として数える(社長「イベント用のランキングだけ、原曲とショートを一緒に」)。
  //   songIds は原曲だけ(部門も3つ)。songVersions にショート版の id を書くと、
  //   ①集計の関数へショート版の id も渡し(サーバーは末尾の _short を外して1曲にまとめる・RHYTHM_EVENT_SONG_VERSIONS_APPLY.sql)
  //   ②ショート版を遊んでも対象曲として数える(ビートP・周回・イベントの曲の一覧)。
  //   ふだんの曲ごとのランキング・自己ベスト・週間は今までどおり別々。
  Object.freeze({
    id: 'pandora_wings_2026_11_02',
    kind: 'limited',
    name: '鍵の向こう側へ ～パンドラとふたつの翼～',
    startAt: '2026-11-02T12:00:00+09:00',
    endAt: '2026-11-09T04:00:00+09:00',
    banner: 'images/events/pandora-wings-2026-wide.jpg?v=f5e3cb59d945',
    songIds: Object.freeze(['stay_with_me', 'rebellion', 'altar_world_tree']),
    songVersions: Object.freeze({
      stay_with_me: Object.freeze(['stay_with_me_short']),
      rebellion: Object.freeze(['rebellion_short']),
      altar_world_tree: Object.freeze(['altar_world_tree_short']),
    }),
    rewardLineageBySongId: Object.freeze({
      stay_with_me: 'pixie',
      rebellion: 'pixie',
      altar_world_tree: 'pixie',
    }),
    totalReward: 'heroProof',
    playBonus: true,
    participationReward: Object.freeze({ songs: 3, gold: 3000, psyche: 50 }),
  }),
  // 第4回(2026-11-23〜11-30)。花の女3人の新曲3曲(上の flower3RhythmEvent)。受け口の曲がまだ1曲も公開曲に無いあいだは入らない
  ...(flower3RhythmEvent ? [flower3RhythmEvent] : []),
]);
// その曲の id と、同じ曲として数える版(ショート版)の id。songVersions を書いていないイベントは原曲だけ(これまでと同じ)
const rhythmEventSongVersionIds = (event, songId) => {
  const id = songId === null || songId === undefined ? '' : String(songId);
  if (!id) return [];
  const map = event && event.songVersions;
  const extra = map && Array.isArray(map[id]) ? map[id] : [];
  return [id, ...extra];
};
// イベントで遊ぶと対象曲として数える曲の id(原曲＋ショート版)
const rhythmEventPlaySongIds = (event) => (event && Array.isArray(event.songIds))
  ? event.songIds.flatMap(id => rhythmEventSongVersionIds(event, id)) : [];
const rhythmEventHasSong = (event, songId) => songId !== null && songId !== undefined && rhythmEventPlaySongIds(event).includes(String(songId));
// 集計の関数へ渡す曲の id。期間が songVersions を持つイベントと重なるときだけ、ショート版の id を足す
// (サーバーが原曲とショートを1曲にまとめる)。それ以外の期間(これまでのイベント・週間)は渡されたまま。
// ★期間で引くので、呼ぶ側はイベントを持っていなくてよい。見るたびに数え直す(CLAUDE.md ⑥-4)
const rhythmEventQuerySongIds = (songIds, fromMs, toMs) => {
  const ids = Array.isArray(songIds) ? songIds.map(String) : [];
  const from = Number(fromMs), to = Number(toMs);
  if (!Number.isFinite(from) || !Number.isFinite(to)) return ids;
  const event = RHYTHM_EVENTS.find(e => e && e.songVersions && Date.parse(e.startAt) < to && from < Date.parse(e.endAt));
  if (!event) return ids;
  return [...new Set(ids.flatMap(id => rhythmEventSongVersionIds(event, id)))];
};

// ===== イベントP（docs/spec/RHYTHM_EVENT_POINTS.md） =====
// 初期実装の正式式。ランキング用スコアや回数ボーナスとは完全に分離する。
const RHYTHM_EVENT_POINT_TARGET_MULTIPLIER = 1.5;
// ===== 80万〜100万点は「上ほど伸びる曲線」(2026-09-28・ユーザー指示「80万から100万までの増え幅を上げたい / 100万での200P最大のまま」) =====
// 以前の式(スコア÷1万 ＋ 95万点を超えたぶん÷500)は、80万〜95万のあいだが1万点で1Pしか増えず、差がほとんど付かなかった。
//   80万〜100万点: 80 ＋ 120 ×((スコア − 80万) ÷ 20万)² を四捨五入(80万で80P・90万で110P・95万で148P・100万で200P)
//   80万点より下: これまでどおり スコア÷1万 の切り捨て
// ★どの点数でも以前の式より減らない(80万〜100万は同じか多い)。100万点=200Pは変えない。
// ★2乗は整数のまま計算する(x² は最大 4×10¹⁰ で、小数の誤差が出ない範囲)
const RHYTHM_EVENT_POINT_CURVE_FROM = 800000;
const RHYTHM_EVENT_POINT_CURVE_SPAN = 200000;
const rhythmEventPointBaseForScore = (score) => {
  const n = Number(score);
  const safe = Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 0;
  if (safe < RHYTHM_EVENT_POINT_CURVE_FROM) return Math.floor(safe / 10000);
  const x = Math.min(RHYTHM_EVENT_POINT_CURVE_SPAN, safe - RHYTHM_EVENT_POINT_CURVE_FROM);
  // 曲線の出だし(81万〜82万点台)は スコア÷1万 より1P低くなるので、そこを下限にする
  return Math.max(Math.floor(safe / 10000), 80 + Math.round(120 * x * x / (RHYTHM_EVENT_POINT_CURVE_SPAN * RHYTHM_EVENT_POINT_CURVE_SPAN)));
};
// ★イベントが開いていない期間も、イベント中の1/5だけ貯まる(2026-09-24・ユーザー指示
//   「イベント限定でもらえるポイントをいつでももらえるように。ただしイベント時の1/5」)。
//   基本ビートPへ 0.2 を掛けて切り捨てる(100万点で40P・95万点で29P。2026-09-28 の曲線から)。
//   イベント中の計算(通常曲1.0倍・対象曲1.5倍)は変えない。
//   ★開催中かどうかは呼ばれるたびに数え直す(読み込み時に決めない・CLAUDE.md ⑥-4)。
const RHYTHM_EVENT_POINT_OFF_EVENT_MULTIPLIER = 0.2;

// ===== ビートPアップキャンペーン(2026-09-28) =====
// 2026-09-28・ユーザー指示「今日の18時から来週の月曜までビートポイントアップキャンペーンみたいので
// 通常の5倍もらえるイベントを実施」。ランキングは開かず、ビートPの貯まり方だけを上げる。
//   boost … イベントが無い日の貯まり方(上の0.2)に掛ける倍率。5なら「いつもの5倍」で、
//           ちょうどランキングイベント開催中(通常曲)と同じ貯まり方になる(100万点で40P→200P)
// ★ランキングイベント(kind:'limited')と重なったときは、イベントの計算を使う(重ねがけしない)。
// ★終わりは週の区切り(月曜5:00)に合わせる。ランキングイベントと同じ決めごと。
// ★開催中かどうかは呼ばれるたびに数え直す(読み込み時に決めない・CLAUDE.md ⑥-4)。
// id はイベント会話の既読の記録にも使うので、あとから変えない。
const HALLOWEEN_NIGHT_START_AT = '2026-10-04T08:00:00+09:00';
const HALLOWEEN_NIGHT_END_AT = '2026-11-01T04:00:00+09:00';
const RHYTHM_EVENT_POINT_CAMPAIGNS = Object.freeze([
  // ユグドラシル・メルホイップをビートP交換所で先行公開するのに合わせた、貯めるための1週間
  Object.freeze({
    id: 'beat_point_up_2026_09_28',
    name: 'ビートPアップキャンペーン',
    startAt: '2026-09-28T18:00:00+09:00',
    endAt: '2026-10-05T05:00:00+09:00',
    boost: 5,
  }),
  // ハロウィンナイト(2026-10-04〜11-01)。2026-10-03・ユーザー指示「イベント期間はモンビーポイント5倍、
  // モンビー中のクイック周回5倍」。ビートPは上のキャンペーンと同じ5倍。
  //   loopScale … モンヒロビートを演奏したときに入るクイック周回の倍率(ふだんは2倍・ランキングイベントの対象曲は3倍)。
  //               曲を問わず全曲にかかる。書かないキャンペーンでは今までどおり
  // ★終わりは「3:59」までと案内しているので、endAt は 4:00(その分より前まで)。
  // ★ストーリーは HALLOWEEN_NIGHT_STORIES(下)。期間とは別に、決まった時刻で出る
  Object.freeze({
    id: 'halloween_night_2026',
    name: 'ハロウィン・ナイト',
    startAt: HALLOWEEN_NIGHT_START_AT,
    endAt: HALLOWEEN_NIGHT_END_AT,
    // 画面に出す終わりの時刻(案内は「3:59まで」。内部の endAt は 4:00 の前までと同じ意味)
    displayEndAt: '2026-11-01T03:59:00+09:00',
    boost: 5,
    // ふだんの2倍の5倍=10。「いつもの5倍」の指示(2026-10-04・ユーザー指示「クイック無限周回は普段の5倍にして」)。
    // loopBoost は画面に出す「いつもの◯倍」(loopScale ÷ ふだんの倍率)
    loopScale: 10,
    loopBoost: 5,
    // HOMEの札・バナー(2026-10-04・ユーザー指示「イベント開催中みたいなのを更新情報とかどこかしらに出しといて」)。
    // banner を書いたキャンペーンだけ出す。書かない(ビートPアップキャンペーン)は今までどおり何も出ない
    banner: Object.freeze({ emoji: '🎃', title: 'ハロウィン・ナイト', sub: '開催中 〜11/1 3:59' }),
  }),
  // 「鍵の向こう側へ ～パンドラとふたつの翼～」(2026-11-02〜11-09)。社長「周回5倍: ハロウィンと同じ」。
  // ランキングは RHYTHM_EVENTS の pandora_wings_2026_11_02。ビートPはランキングイベントの計算が先に効く(重ねがけしない)
  Object.freeze({
    id: 'pandora_wings_2026',
    name: '鍵の向こう側へ ～パンドラとふたつの翼～',
    startAt: '2026-11-02T12:00:00+09:00',
    endAt: '2026-11-09T04:00:00+09:00',
    displayEndAt: '2026-11-09T03:59:00+09:00',
    boost: 5,
    loopScale: 10,
    loopBoost: 5,
    banner: Object.freeze({ emoji: '🔑', title: '鍵の向こう側へ', sub: '開催中 〜11/9 3:59' }),
  }),
  // 本オープン記念キャンペーン(2026-11-09 10:00〜11-23 3:59)。社長「本オープン開始したら5倍キャンペーンもありで。いまのパンドライベントのやつ」・期間は2週間(社長が選択)。
  // パンドラ(〜11/9 3:59)と同じ形: 周回5倍(どの曲でも)・ビートP5倍。ランキングは無い。4:00〜10:00 のあいだは5倍なし。
  // 始まりは本オープンと同じ時刻(RHYTHM_GRAND_OPEN_START_AT と同じ値)。終わりは週の区切り(月曜4:00)
  Object.freeze({
    id: 'grand_open_2026',
    name: '本オープン記念キャンペーン',
    startAt: '2026-11-09T10:00:00+09:00',
    // 2026-11-22 社長(台帳 r1119-103): 咲かせて！ハナウタ・ノートの終わり(11/30 0:00)まで延ばす。ほかの曲の5倍・周回5倍がそのまま続く
    //   (イベントの帯 flower3_2026 があとから始まるので、重なっているあいだの札はそちら。ビートPはランキングイベントの計算が先に効く)
    endAt: '2026-11-30T00:00:00+09:00',
    displayEndAt: '2026-11-29T23:59:00+09:00',
    boost: 5,
    loopScale: 10,
    loopBoost: 5,
    // 札の題は2行(2026-11-14 社長「本オープン記念だけだと何の本オープンか分からない」→ 案B)
    banner: Object.freeze({ emoji: '🎉', title: 'モンヒロビート', title2: '本オープン記念', sub: '開催中 〜11/29 23:59' }),
  }),
  // 咲かせて！ハナウタ・ノート(2026-11-23 10:00〜11-29 23:59)。パンドラと同じ形: 周回5倍・HOMEの帯。ビートPはランキングイベントの計算が先に効く
  // (公開曲5倍・イベント曲7倍 = targetPointBoost)。
  // ランキングは RHYTHM_EVENTS の flower3_2026_11_23。イベントが入っていない(曲がまだ無い)あいだは帯も出さない
  ...(flower3RhythmEvent ? [Object.freeze({
    id: 'flower3_2026',
    name: FLOWER3_EVENT_NAME,
    startAt: FLOWER3_START_AT,
    endAt: FLOWER3_END_AT,
    displayEndAt: FLOWER3_DISPLAY_END_AT,
    boost: 5,
    loopScale: 10,
    loopBoost: 5,
    targetBoost: FLOWER3_TARGET_POINT_BOOST,
    banner: Object.freeze({ emoji: '🌸', title: FLOWER3_EVENT_TITLE, title2: FLOWER3_EVENT_SUBTITLE, sub: '開催中 〜11/29 23:59' }),
  })] : []),
  // クリスマスイベント(イベント本体は 2026-11-28 10:00〜12-31 3:59・ビートの5倍は 11-30 0:00〜12-31 3:59)。台帳 r1119-172 追記(期間中のボーナス)・追跡 r1125-044。
  // 社長「本オープン記念・パンドライベントと同じ形」= 周回5倍(どの曲でも)・ビートP5倍。ランキングのイベントを足したときは、ビートPはそちらの計算が先に効く(重ねがけしない)。
  // 開幕は 11/28 10:00 に早めたが(台帳 r1126-063)、5倍は咲かせて！ハナウタ・ノートが終わる 11/30 0:00 から(社長「重複無し」)。
  // 名前・帯の題はイベントの正式な名前が決まったら直す(id は既読の記録にも使うので変えない)。開始の前は数えないので外に出ない
  Object.freeze({
    id: 'xmas_2026',
    name: 'クリスマスイベント',
    startAt: '2026-11-30T00:00:00+09:00',
    endAt: '2026-12-31T04:00:00+09:00',
    displayEndAt: '2026-12-31T03:59:00+09:00',
    boost: 5,
    loopScale: 10,
    loopBoost: 5,
    banner: Object.freeze({ emoji: '🎄', title: 'クリスマスイベント', sub: '開催中 〜12/31 3:59' }),
  }),
]);
// ハロウィン・ナイトのストーリー(2026-10-03・ユーザー指示「開始と終了にストーリーイベントあり(長め)、
// 週ごとに更新の5部構成」)。時刻で出すのは第1部(開幕)だけ。第2部以降は、ジャックのストーリーとしてレイドの進み具合で開く(assistants.js)。
//   id は assistants.js の EVENT_REPLAYS の id と同じ。あとから変えない(見たかどうかの記録に使う)。
//   at より前には流さず、見ていない部は古いほうから1つずつ流す。期間が終わっても回想から見られる。
//   ★2026-10-04から、時刻で流すのは第1部だけ。第2部以降はジャックのストーリー(レイドの進捗で流れる)になった。
// ★出る時刻は見るたびに数え直す(CLAUDE.md ⑥-4)
const HALLOWEEN_NIGHT_STORIES = Object.freeze([
  Object.freeze({ id: 'halloween_night_2026_part1', part: 1, at: HALLOWEEN_NIGHT_START_AT }),
  // 第2部以降は、時刻ではなく**レイド(ジャック)の進捗**で流す(2026-10-04・ユーザー指示「ぱんぷきんのストーリーをレイドのストーリーと同じに扱う」)。
  // 第1.5部(ふくれあがる影)=レイド開始 / 第2〜6部=男爵〜大王を倒したあと / 終章=期間終了後。id・出し方は 35-raid-jack.jsx の RAID_JACK_STORY_IDS。
  // 旧い第2〜5部(時刻で流れる版)は、まだ誰も見ていない(10/11以降だった)ので、台本ごとやめた。第1部のidは変えない(見たかの記録があるため)
]);
// 「鍵の向こう側へ ～パンドラとふたつの翼～」のお話(2026-11-01 社長「第1〜7話を毎朝4:00、第8話はイベントが終わる時」→ 11-02 第1話は開始の12:00へ)。
//   第1話は開幕のお話(60-app.jsx の RHYTHM_EVENT_STORY_BY_EVENT)、第8話は閉幕のお話(RHYTHM_EVENT_THANKS_STORY_BY_EVENT)として流す。
//   第2〜7話は時刻で流す(下の pandoraWingsStoryIdsAt)。見ていない話は古いほうから1つずつ。期間が終わっても回想から見られる。
//   id は assistants.js の EVENT_REPLAYS の id と同じ。あとから変えない(見たかどうかの記録に使う)。
//   ★本文は社長の「この文で」をもらった話から入れる。回想の一覧(EVENT_REPLAYS)に本文が入っている話だけを流す
const PANDORA_WINGS_STORIES = Object.freeze([
  Object.freeze({ id: 'pandora_wings_2026_ep1', part: 1, at: '2026-11-02T12:00:00+09:00' }),
  Object.freeze({ id: 'pandora_wings_2026_ep2', part: 2, at: '2026-11-03T04:00:00+09:00' }),
  Object.freeze({ id: 'pandora_wings_2026_ep3', part: 3, at: '2026-11-04T04:00:00+09:00' }),
  Object.freeze({ id: 'pandora_wings_2026_ep4', part: 4, at: '2026-11-05T04:00:00+09:00' }),
  Object.freeze({ id: 'pandora_wings_2026_ep5', part: 5, at: '2026-11-06T04:00:00+09:00' }),
  Object.freeze({ id: 'pandora_wings_2026_ep6', part: 6, at: '2026-11-07T04:00:00+09:00' }),
  Object.freeze({ id: 'pandora_wings_2026_ep7', part: 7, at: '2026-11-08T04:00:00+09:00' }),
  Object.freeze({ id: 'pandora_wings_2026_ep8', part: 8, at: '2026-11-09T04:00:00+09:00' }),
]);
// 花の女3人のイベントのお話(パンドラと同じ形: 第1話は開幕・第2〜7話は各日の4:00(ゲームの日付変更線)・第8話は閉幕)。
//   id は assistants.js の EVENT_REPLAYS の id と同じ。あとから変えない。本文は社長の「この文で」をもらった話から EVENT_REPLAYS へ入れる
//   (入っていない話は流れない)
const FLOWER3_STORIES = Object.freeze([
  Object.freeze({ id: 'flower3_2026_ep1', part: 1, at: FLOWER3_START_AT }),
  Object.freeze({ id: 'flower3_2026_ep2', part: 2, at: '2026-11-24T04:00:00+09:00' }),
  Object.freeze({ id: 'flower3_2026_ep3', part: 3, at: '2026-11-25T04:00:00+09:00' }),
  Object.freeze({ id: 'flower3_2026_ep4', part: 4, at: '2026-11-26T04:00:00+09:00' }),
  Object.freeze({ id: 'flower3_2026_ep5', part: 5, at: '2026-11-27T04:00:00+09:00' }),
  Object.freeze({ id: 'flower3_2026_ep6', part: 6, at: '2026-11-28T04:00:00+09:00' }),
  Object.freeze({ id: 'flower3_2026_ep7', part: 7, at: '2026-11-29T04:00:00+09:00' }),
  Object.freeze({ id: 'flower3_2026_ep8', part: 8, at: FLOWER3_END_AT }),
]);
// 本文が回想の一覧に入っているお話か(静的なデータ。時刻ではない)
const rhythmEventStoryHasScript = (id) => {
  const replays = (typeof EVENT_REPLAYS !== 'undefined' && Array.isArray(EVENT_REPLAYS)) ? EVENT_REPLAYS : [];
  return replays.some(replay => replay && replay.id === id && Array.isArray(replay.script) && replay.script.length > 0);
};
// いま流してよい第2〜7話のid(時刻が来ていて、本文が入っているもの)。古いほうから。見るたびに数え直す(CLAUDE.md ⑥-4)
const flower3StoryIdsAt = (nowMs) => {
  const now = (nowMs === null || nowMs === undefined || nowMs === '') ? NaN : Number(nowMs);
  if (!Number.isFinite(now) || !flower3RhythmEvent) return [];
  return FLOWER3_STORIES
    .filter(story => story.part >= 2 && story.part <= 7 && now >= Date.parse(story.at))
    .filter(story => rhythmEventStoryHasScript(story.id))
    .map(story => story.id);
};
// いま流してよい第2〜7話のid(時刻が来ていて、本文が入っているもの)。古いほうから。見るたびに数え直す(CLAUDE.md ⑥-4)
const pandoraWingsStoryIdsAt = (nowMs) => {
  const now = (nowMs === null || nowMs === undefined || nowMs === '') ? NaN : Number(nowMs);
  if (!Number.isFinite(now)) return [];
  const replays = (typeof EVENT_REPLAYS !== 'undefined' && Array.isArray(EVENT_REPLAYS)) ? EVENT_REPLAYS : [];
  return PANDORA_WINGS_STORIES
    .filter(story => story.part >= 2 && story.part <= 7 && now >= Date.parse(story.at))
    .filter(story => replays.some(replay => replay && replay.id === story.id && Array.isArray(replay.script) && replay.script.length > 0))
    .map(story => story.id);
};
// いま読める(時刻が来ている)ハロウィン・ナイトの部のid。古いほうから
const halloweenNightStoryIdsAt = (nowMs) => {
  const now = (nowMs === null || nowMs === undefined || nowMs === '') ? NaN : Number(nowMs);
  if (!Number.isFinite(now)) return [];
  return HALLOWEEN_NIGHT_STORIES.filter(story => now >= Date.parse(story.at)).map(story => story.id);
};
const rhythmEventPointCampaignAt = (nowMs) => {
  const now = (nowMs === null || nowMs === undefined || nowMs === '') ? NaN : Number(nowMs);
  if (!Number.isFinite(now)) return null;
  // 重なっているときは、あとから始まったほうを使う(2つ重ねがけはしない)。
  // ハロウィンナイト(10/4 8:00〜)は、ビートPアップキャンペーン(〜10/5 5:00)と重なる
  const live = RHYTHM_EVENT_POINT_CAMPAIGNS.filter(campaign => {
    const startMs = Date.parse(campaign.startAt);
    const endMs = Date.parse(campaign.endAt);
    const boost = Number(campaign.boost);
    return Number.isFinite(startMs) && Number.isFinite(endMs) && Number.isFinite(boost) && boost > 0
      && now >= startMs && now < endMs;
  });
  // お正月のおみくじ(運勢で倍が違うので表に書けない。src/parts/17-newyear-omikuji-core.jsx。引いた人だけ・期間中だけ)
  if (live.length === 0) return typeof newyearBeatCampaignAt === 'function' ? newyearBeatCampaignAt(now) : null;
  return live.reduce((latest, campaign) => (Date.parse(campaign.startAt) >= Date.parse(latest.startAt) ? campaign : latest));
};
// ビートPが「いつもの1/5」ではなく満額で貯まる時間か(ランキングイベント開催中か、キャンペーン中か)。
// ラッキーラッシュのおまけビートPも、これを見て1/5にするかどうかを決める
// 対象曲のビートPの倍率の言い方(画面の札・リザルト)。targetPointBoost を持つイベントは「いつもの◯倍」、ほかは今までどおり「1.5倍」
const rhythmEventTargetPointLabel = (event) => {
  const boost = Number(event && event.targetPointBoost);
  return Number.isFinite(boost) && boost > 0 ? `いつもの${boost}倍` : '1.5倍';
};
const rhythmEventPointFullRateAt = (nowMs) => !!(rhythmLimitedEventAt(nowMs) || rhythmEventPointCampaignAt(nowMs));

// ===== 曲の長さの補正(2026-09-28・ユーザー指示「2分以上の曲は10秒毎に10%の補正が掛かるようにして」) =====
// 長い曲は1回に時間がかかるので、2分を超えたぶんの10秒ごとに +10%。上限は付けない(4分34秒なら +150%)。
// 長さは曲えらびに出ている長さと同じ(曲の再生時間。無ければ譜面の長さ)を、秒へ四捨五入してから数える。
//   2分00秒 → +0% / 2分09秒 → +0% / 2分10秒 → +10% / 2分25秒 → +20% / 3分00秒 → +60%
// ★倍率は「10 + 段数」を10で割った整数の比で掛け、小数の誤差で1つ少なく切り捨てないようにする
const RHYTHM_EVENT_POINT_LENGTH_FROM_SEC = 120;
const RHYTHM_EVENT_POINT_LENGTH_STEP_SEC = 10;
const RHYTHM_EVENT_POINT_LENGTH_STEP_PERCENT = 10;
const rhythmEventPointLengthSteps = (durationMs) => {
  const ms = Number(durationMs);
  if (!Number.isFinite(ms) || ms <= 0) return 0;
  const sec = Math.round(ms / 1000);
  return sec > RHYTHM_EVENT_POINT_LENGTH_FROM_SEC ? Math.floor((sec - RHYTHM_EVENT_POINT_LENGTH_FROM_SEC) / RHYTHM_EVENT_POINT_LENGTH_STEP_SEC) : 0;
};
const rhythmEventPointAwardAt = (nowMs, songId, score, durationMs = 0) => {
  const published = (typeof RHYTHM_DEMO_SONG_IDS !== 'undefined' && Array.isArray(RHYTHM_DEMO_SONG_IDS)) ? RHYTHM_DEMO_SONG_IDS : [];
  const id = typeof songId === 'string' ? songId : '';
  if (!id || !published.includes(id)) return null;
  const event = rhythmLimitedEventAt(nowMs);
  const base = rhythmEventPointBaseForScore(score);
  const lengthSteps = rhythmEventPointLengthSteps(durationMs);
  const lengthBonusPercent = lengthSteps * RHYTHM_EVENT_POINT_LENGTH_STEP_PERCENT;
  // 長さの倍率 = L ÷ 10(L = 10 + 段数)。補正が無いとき(L=10)は、これまでとまったく同じ値になる
  const L = 10 + lengthSteps;
  const length = { lengthSteps, lengthBonusPercent };
  if (!event) {
    const campaign = rhythmEventPointCampaignAt(nowMs);
    if (campaign) {
      const boost = Number(campaign.boost);
      // 0.2×boost を先に掛けると2進数の誤差で1つ少なく切り捨てることがあるので、boost倍してから5で割る
      // floor(base × boost × L ÷ 50)。boost が小数のときの誤差に備えて、ごく小さい値を足してから切り捨てる
      // (分母は50なので、整数でない答えの端数は 0.02 より小さくならない)
      return Object.freeze({ eventId:null, campaignId:campaign.id, campaign:true, boost, base, target:false, offEvent:false, ...length,
        multiplier:RHYTHM_EVENT_POINT_OFF_EVENT_MULTIPLIER * boost, amount:Math.floor(base * boost * L / 50 + 1e-9) });
    }
    const multiplier = RHYTHM_EVENT_POINT_OFF_EVENT_MULTIPLIER;
    // 0.2 は2進数で割り切れないので、先に5で割って切り捨てる(floor(base×0.2)と同じ値)
    return Object.freeze({ eventId:null, base, target:false, offEvent:true, ...length, multiplier, amount:Math.floor(base * L / 50) });
  }
  // ショート版も対象曲として数える(songVersions・2026-11-01)
  const target = rhythmEventHasSong(event, id);
  // 対象曲の倍率をイベントが持っていれば、イベントの無い日の貯まり方(0.2)の boost 倍(キャンペーンと同じ式: floor(base × boost × L ÷ 50))
  const targetBoost = Number(event.targetPointBoost);
  if (target && Number.isFinite(targetBoost) && targetBoost > 0) {
    return Object.freeze({ eventId:event.id, base, target, targetBoost, offEvent:false, ...length,
      multiplier:RHYTHM_EVENT_POINT_OFF_EVENT_MULTIPLIER * targetBoost, amount:Math.floor(base * targetBoost * L / 50 + 1e-9) });
  }
  const multiplier = target ? RHYTHM_EVENT_POINT_TARGET_MULTIPLIER : 1;
  // 対象曲1.5倍は 3/2 として整数で掛ける: floor(base × (3 or 2) × L ÷ 20)
  return Object.freeze({ eventId:event.id, base, target, offEvent:false, ...length, multiplier, amount:Math.floor(base * (target ? 3 : 2) * L / 20) });
};

// ===== イベントP交換所 STEP3 =====
// 初期価格は docs/spec/RHYTHM_EVENT_POINTS.md §20.1 が正本。
// ★2026-09-17・ユーザー指示「勇者の証片・虹の超越の実・勇者の証**以外**の単価を5倍に」。
//   ダイヤ 1→5 / トレーニングチケット 1→5 / 重トレーニングチケット 3→15 /
//   虹のプシュケー 1→5 / スキップチケット 序10→50・破16→80・急23→115・極50→250・覇100→500。
//   高額の3つ(証片500 / 虹の超越の実5,000 / 勇者の証10,000)は**据え置き**。
//   そのため「証片×20個=勇者の証1個」の価値の対応(500×20=10,000)もそのまま保たれる。
// アイコンは価格(2,000P)だけ決まっており対象IDが未決定なので、ここへは推測で追加しない。
const RHYTHM_EVENT_POINT_SHOP_OFFERS = Object.freeze([
  Object.freeze({ id:'diamond_300', name:'ダイヤ', emoji:'💎', kind:'diamond', grantAmount:300, unit:'ダイヤ', cost:5 }),
  Object.freeze({ id:'training_ticket_x3', name:'トレーニングチケット', emoji:'🎫', kind:'item', itemId:'training_ticket', grantAmount:3, unit:'枚', cost:5 }),
  Object.freeze({ id:'training_ticket_l', name:'重トレーニングチケット', emoji:'🎟️', kind:'item', itemId:'training_ticket_l', grantAmount:1, unit:'枚', cost:15 }),
  Object.freeze({ id:'rainbow_psyche', name:'虹のプシュケー', emoji:'🌈', kind:'item', itemId:'rainbow_psyche', grantAmount:1, unit:'個', cost:5 }),
  Object.freeze({ id:'skip_ticket_jo', name:'スキップチケット・序', emoji:'⏩', kind:'item', itemId:'skip_ticket_jo', grantAmount:1, unit:'枚', cost:50 }),
  Object.freeze({ id:'skip_ticket_ha', name:'スキップチケット・破', emoji:'⏩', kind:'item', itemId:'skip_ticket_ha', grantAmount:1, unit:'枚', cost:80 }),
  Object.freeze({ id:'skip_ticket_kyu', name:'スキップチケット・急', emoji:'⏩', kind:'item', itemId:'skip_ticket_kyu', grantAmount:1, unit:'枚', cost:115 }),
  Object.freeze({ id:'skip_ticket_kiwami', name:'スキップチケット・極', emoji:'⏩', kind:'item', itemId:'skip_ticket_kiwami', grantAmount:1, unit:'枚', cost:250 }),
  Object.freeze({ id:'skip_ticket_haou', name:'スキップチケット・覇', emoji:'⏩', kind:'item', itemId:'skip_ticket_haou', grantAmount:1, unit:'枚', cost:500 }),
  // セッション券(2026-10-07・docs/spec/RHYTHM_BUDDY.md)。1回呼べば何曲も一緒に遊べるので、イベント中の1〜2曲ぶん
  Object.freeze({ id:'session_ticket', name:'セッション券', emoji:'🎶', kind:'item', itemId:'session_ticket', grantAmount:1, unit:'枚', cost:150 }),
  // 性格のたね(2026-11-06 社長・マスモンの性格 案1)。マスモンの性格を19個から選び直す。何個でも交換できる
  Object.freeze({ id:'buddy_trait_seed', name:'性格のたね', emoji:'🌱', kind:'item', itemId:'buddy_trait_seed', grantAmount:1, unit:'個', cost:1000 }),
  // 助手どうしの差し入れ・友情のしるし(2026-11-07 社長)。公開の印 assistantPeer が立つまで並べない(releaseFlag)
  Object.freeze({ id:'peer_gift', name:'おやつバスケット', emoji:'🧺', kind:'item', itemId:'peer_gift', grantAmount:1, unit:'個', cost:200, releaseFlag:'assistantPeer' }),
  Object.freeze({ id:'peer_token', name:'おそろいのミサンガ', emoji:'🤝', kind:'item', itemId:'peer_token', grantAmount:1, unit:'個', cost:500, releaseFlag:'assistantPeer' }),
  // 助手ライフで2人に贈る道具(2026-11-08 社長「交換所に10種類全部」)。公開の印 assistantLife が立つまで並べない
  Object.freeze({ id:'peer_cake', name:'半分こケーキ', emoji:'🍰', kind:'item', itemId:'peer_cake', grantAmount:1, unit:'個', cost:300, releaseFlag:'assistantLife' }),
  Object.freeze({ id:'peer_onigiri', name:'ほかほかおにぎり', emoji:'🍙', kind:'item', itemId:'peer_onigiri', grantAmount:1, unit:'個', cost:150, releaseFlag:'assistantLife' }),
  Object.freeze({ id:'peer_tea', name:'午後のティーセット', emoji:'🫖', kind:'item', itemId:'peer_tea', grantAmount:1, unit:'個', cost:250, releaseFlag:'assistantLife' }),
  Object.freeze({ id:'peer_earphone', name:'片耳イヤホン', emoji:'🎧', kind:'item', itemId:'peer_earphone', grantAmount:1, unit:'個', cost:400, releaseFlag:'assistantLife' }),
  Object.freeze({ id:'peer_puzzle', name:'二人で解くパズル', emoji:'🧩', kind:'item', itemId:'peer_puzzle', grantAmount:1, unit:'個', cost:350, releaseFlag:'assistantLife' }),
  Object.freeze({ id:'peer_sleeve', name:'おそろいスリーブ', emoji:'🃏', kind:'item', itemId:'peer_sleeve', grantAmount:1, unit:'個', cost:400, releaseFlag:'assistantLife' }),
  Object.freeze({ id:'peer_cheki', name:'思い出チェキ', emoji:'📸', kind:'item', itemId:'peer_cheki', grantAmount:1, unit:'個', cost:450, releaseFlag:'assistantLife' }),
  Object.freeze({ id:'peer_flower', name:'小さな花束', emoji:'🌷', kind:'item', itemId:'peer_flower', grantAmount:1, unit:'個', cost:250, releaseFlag:'assistantLife' }),
  // 助手1人に贈る道具(2026-11-08 社長 SOLO-GIFT-PLAN.md)。公開の印 assistantLifeSolo が立つまで並べない
  Object.freeze({ id:'solo_letter', name:'手書きの手紙', emoji:'✉️', kind:'item', itemId:'solo_letter', grantAmount:1, unit:'個', cost:100, releaseFlag:'assistantLifeSolo' }),
  Object.freeze({ id:'solo_candy', name:'ひとつぶキャンディ', emoji:'🍬', kind:'item', itemId:'solo_candy', grantAmount:1, unit:'個', cost:80, releaseFlag:'assistantLifeSolo' }),
  Object.freeze({ id:'solo_keyholder', name:'キーホルダー', emoji:'🔑', kind:'item', itemId:'solo_keyholder', grantAmount:1, unit:'個', cost:250, releaseFlag:'assistantLifeSolo' }),
  Object.freeze({ id:'solo_omamori', name:'小さなお守り', emoji:'🧿', kind:'item', itemId:'solo_omamori', grantAmount:1, unit:'個', cost:300, releaseFlag:'assistantLifeSolo' }),
  Object.freeze({ id:'solo_monplush', name:'モンスターのぬいぐるみ', emoji:'🧸', kind:'item', itemId:'solo_monplush', grantAmount:1, unit:'個', cost:300, releaseFlag:'assistantLifeTaste' }),
  // 🏥 特別な治療(2026-11-12 社長)。助手ライフの病院の回に1枚使うと、重いけが・病気でもその場で治る。公開の印 assistantLifeBody が立つまで並べない
  Object.freeze({ id:'life_cure', name:'特別な治療', emoji:'🏥', kind:'item', itemId:'life_cure', grantAmount:1, unit:'枚', cost:300, releaseFlag:'assistantLifeBody' }),
  // 助手ライフの家具(2026-11-08 社長「交換所に家具の段を足すだけ」)。交換所の「家具」タブに並ぶ。公開の印 assistantLifeFurniture が立つまで並べない
  Object.freeze({ id:'furn_sofa', name:'ふかふかソファ', emoji:'🛋️', kind:'item', itemId:'furn_sofa', grantAmount:1, unit:'個', cost:1200, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_bear', name:'くまのぬいぐるみ', emoji:'🧸', kind:'item', itemId:'furn_bear', grantAmount:1, unit:'個', cost:600, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_plant', name:'観葉植物', emoji:'🪴', kind:'item', itemId:'furn_plant', grantAmount:1, unit:'個', cost:500, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_record', name:'レコードプレーヤー', emoji:'📻', kind:'item', itemId:'furn_record', grantAmount:1, unit:'個', cost:1000, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_nyacushion', name:'ニャーのクッション', emoji:'🐈', kind:'item', itemId:'furn_nyacushion', grantAmount:1, unit:'個', cost:700, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_starpic', name:'星空の絵', emoji:'🖼️', kind:'item', itemId:'furn_starpic', grantAmount:1, unit:'個', cost:800, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_trophy', name:'トロフィー棚', emoji:'🏆', kind:'item', itemId:'furn_trophy', grantAmount:1, unit:'個', cost:900, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_bookshelf', name:'小さな本棚', emoji:'📚', kind:'item', itemId:'furn_bookshelf', grantAmount:1, unit:'個', cost:700, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_heartmirror', name:'ハートの鏡', emoji:'🪞', kind:'item', itemId:'furn_heartmirror', grantAmount:1, unit:'個', cost:700, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_lantern', name:'星のランタン', emoji:'🏮', kind:'item', itemId:'furn_lantern', grantAmount:1, unit:'個', cost:700, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_mirrorball', name:'ミラーボール', emoji:'🪩', kind:'item', itemId:'furn_mirrorball', grantAmount:1, unit:'個', cost:1000, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_windbell', name:'風鈴', emoji:'🎐', kind:'item', itemId:'furn_windbell', grantAmount:1, unit:'個', cost:400, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_clock', name:'振り子時計', emoji:'🕰️', kind:'item', itemId:'furn_clock', grantAmount:1, unit:'個', cost:900, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_map', name:'冒険の地図', emoji:'🗺️', kind:'item', itemId:'furn_map', grantAmount:1, unit:'個', cost:800, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_guitar', name:'ギター', emoji:'🎸', kind:'item', itemId:'furn_guitar', grantAmount:1, unit:'個', cost:1100, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_tv', name:'レトロテレビ', emoji:'📺', kind:'item', itemId:'furn_tv', grantAmount:1, unit:'個', cost:1200, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_windowflower', name:'窓辺の花', emoji:'🌷', kind:'item', itemId:'furn_windowflower', grantAmount:1, unit:'個', cost:500, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_fishbowl', name:'金魚鉢', emoji:'🐠', kind:'item', itemId:'furn_fishbowl', grantAmount:1, unit:'個', cost:600, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_pendant', name:'ペンダントライト', emoji:'💡', kind:'item', itemId:'furn_pendant', grantAmount:1, unit:'個', cost:700, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'furn_garland', name:'ガーランド', emoji:'🎏', kind:'item', itemId:'furn_garland', grantAmount:1, unit:'個', cost:400, releaseFlag:'assistantLifeFurniture' }),
  Object.freeze({ id:'hero_proof_shard', name:'勇者の証片', emoji:'🎖️', kind:'item', itemId:'hero_proof_shard', grantAmount:1, unit:'個', cost:75 }),
  Object.freeze({ id:'transcend_fruit_rainbow', name:'虹の超越の実', emoji:'🍇', kind:'item', itemId:'transcend_fruit_rainbow', grantAmount:1, unit:'個', cost:3000 }),
  Object.freeze({ id:'hero_proof', name:'勇者の証', emoji:'🏅', kind:'item', itemId:'hero_proof', grantAmount:1, unit:'個', cost:1500 }),
]);
// ===== レジェンドブリーダー優待パス(2026-11-05 社長) =====
// ブリーダーレベル1000に届いた人へ、HOMEのお話「レジェンドブリーダーへの招待状」で優待パスが届く。
// お話を見た(印 mh_beat_shop_vip_letter_seen_v1 が立った)あとは、下の3つの交換の還元が良くなる(いつもの約83倍・3つとも同じ比率)。
//   ダイヤ 5P→300 は 1P→5,000 / トレーニングチケット 5P→3枚 は 1P→50枚 / 重トレーニングチケット 15P→1枚 は 9P→50枚
// ★品物のidは同じまま、値段(cost)と受け取る数(grantAmount)だけを差し替える(保存の形は変わらない)。
// ★「値下げ」「安く」とは言わない(社長)。画面の札は「🎫 優待パス還元」
const LEGEND_BREEDER_PASS_LEVEL = 1000;
const LEGEND_BREEDER_PASS_OFFERS = Object.freeze({
  diamond_300:        Object.freeze({ cost:1, grantAmount:5000 }),
  training_ticket_x3: Object.freeze({ cost:1, grantAmount:50 }),
  training_ticket_l:  Object.freeze({ cost:9, grantAmount:50 }),
});
// 優待パスを持っているときの品物(持っていない・対象外の品物はそのまま返す)。baseCost / baseGrantAmount にいつもの交換を残す(札の取り消し線用)
const rhythmEventPointShopOfferWithPass = (offer, hasPass) => {
  const pass = hasPass === true && offer && LEGEND_BREEDER_PASS_OFFERS[offer.id];
  if (!pass) return offer;
  return Object.freeze({ ...offer, cost:pass.cost, grantAmount:pass.grantAmount, legendPass:true, baseCost:offer.cost, baseGrantAmount:offer.grantAmount });
};
// 近日公開予定の商品(2026-09-28 ユーザー指示「ビートポイントの方にも追加で、どっちも1500P」)。
// ★同じ日に「円盤石交換のビートポイントは仮に10000に変更しといて」と指示があり、10,000Pにした(仮の値)。
// ★さらに同じ日に「新モンスターの予定販売ビートポイントはやっぱり1500に変更しといて」と指示があり、1,500Pへ戻した。
// ★2026-09-29 ユーザー指示「進めて」で本体(能力値・技・特性)が入ったので、予告から**交換できる円盤石**へ移した。
//   ダイヤショップより先にここで公開する(ユーザー指示「新モンスター先行実装はビートポイントから」)。
// 円盤石は1体につき1回だけ交換できる(持っていれば交換できない)。交換するとモンスターが解放される
// (保存先はダイヤショップで買ったときと同じ mh_unlocked_monsters。保存の形は変えない)。
// ★消耗品の一覧(RHYTHM_EVENT_POINT_SHOP_OFFERS)とは分けて持つ。個数を選べず、渡すものが「解放」なので
// 絵はここに書かない。画面が monsterId と同じidの円盤石(data/breeder.js の BREEDER_MARKET_ITEMS)から引く
// (このファイルは検査で単独で読まれることがあり、breeder.js の定数を参照すると落ちるため)。
// ★2026-10-03 ユーザー指示「ビート交換所に実装されてる円盤石と全アシカも追加して。全部1500ビートポイント」。
//   ダイヤショップに並んでいる実装済みの円盤石12体を、ここにも並べた(全部1,500P)。並びはダイヤショップと同じ。
//   アシストカードは下の RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS。
const RHYTHM_EVENT_POINT_DISC_COST = 1500;
// opts.availableWhen … 条件がそろうまで近日追加(見るたびに数え直す。キュービ・オリヒメはソラシドのお話を見たあと)
// opts.available:false … 予告中(まだ仲間にできない)の子。札は「近日追加」で出し、交換できない(2026-10-27 キュービ・オリヒメ)
const rhythmEventDiscOffer = (monsterId, name, opts = {}) => Object.freeze(Object.defineProperties({ id:`disc_${monsterId.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase()}`, name:`${name}の円盤石`, kind:'disc', monsterId, grantAmount:1, unit:'個', cost:RHYTHM_EVENT_POINT_DISC_COST, ...(opts.available === false ? { available:false } : {}) }, typeof opts.availableWhen === 'function' ? { available:{ enumerable:true, get() { return opts.availableWhen() ? undefined : false; } } } : {}));
// ★2026-10-05 ゴースト・スプーキーを正式実装し、ユグドラシル種と同じくここで先行公開した(1,500P。いちばん新しいので先頭)
// ★2026-10-08 メロディー・クロミーをここで先行公開し、同じ日にいったん取り下げたあと、ユーザー指示「公開して」で再公開した(1,500P。いちばん新しいので先頭)
// ★2026-10-23 イルミネ・ドリーミィを正式実装し、ゴースト・スプーキーと同じくここで先行公開した(社長「ダイヤでは近日で、まずはビートポイントでしか買えない」。1,500P。いちばん新しいので先頭)
const RHYTHM_EVENT_POINT_SHOP_DISC_OFFERS = Object.freeze([
  // ★2026-12-20 フロリエル(クリスマス特別編)。社長「ビートポイントで先行販売してダイヤはあとにする」。1,500P。いちばん新しいので先頭
  rhythmEventDiscOffer('Floriel', 'フロリエル'),
  rhythmEventDiscOffer('Illumine', 'イルミネ'),
  rhythmEventDiscOffer('Dreamy', 'ドリーミィ'),
  rhythmEventDiscOffer('Melody', 'メロディー'),
  rhythmEventDiscOffer('Kuromy', 'クロミー'),
  rhythmEventDiscOffer('Ghost', 'ゴースト'),
  rhythmEventDiscOffer('Spooky', 'スプーキー'),
  rhythmEventDiscOffer('Yggdrasil', 'ユグドラシル'),
  rhythmEventDiscOffer('MelWhip', 'メルホイップ'),
  rhythmEventDiscOffer('Zan', 'ザン'),
  rhythmEventDiscOffer('Mitarashi', 'ミタラシ'),
  rhythmEventDiscOffer('Ark', 'アーク'),
  rhythmEventDiscOffer('Iblis', 'イブリース'),
  rhythmEventDiscOffer('Snegurochka', 'スネグーラチカ'),
  rhythmEventDiscOffer('Undine', 'ウンディーネ'),
  rhythmEventDiscOffer('Yaobikuni', 'ヤオビクニ'),
  rhythmEventDiscOffer('Plant', 'プラント'),
  rhythmEventDiscOffer('Mia', 'ミーア'),
  rhythmEventDiscOffer('Pandora', 'パンドラ'),
  rhythmEventDiscOffer('Eiki', 'エイキ'),
  rhythmEventDiscOffer('KenshiMocchi', '剣士モッチー'),
  rhythmEventDiscOffer('Kyubi', 'キュービ', { availableWhen:() => typeof sorashidoCardOnSale === 'function' && sorashidoCardOnSale() }),
  rhythmEventDiscOffer('Orihime', 'オリヒメ', { availableWhen:() => typeof sorashidoCardOnSale === 'function' && sorashidoCardOnSale() }),
]);
// アシストカード(2026-10-03)。1枚につき1回だけ交換できる(持っていれば交換できない)。
// 交換するとアシストカードが解放される(保存先はダイヤショップで買ったときと同じ mh_unlocked_teachings)。
// 絵と効果は、画面が cardId と同じidのアシストカード商品(data/breeder.js の BREEDER_MARKET_ITEMS)から引く。
// ★足す・減らすのは、ダイヤショップに並ぶアシストカードと同じ(BREEDER_MARKET_ITEMS の type:'assist')。
const RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS = Object.freeze([
  Object.freeze({ id:'assist_kiki', name:'アシストカード「きき」', kind:'assist', cardId:'kiki', grantAmount:1, unit:'枚', cost:RHYTHM_EVENT_POINT_DISC_COST }),
  Object.freeze({ id:'assist_meloso', name:'アシストカード「メロソ」', kind:'assist', cardId:'meloso', grantAmount:1, unit:'枚', cost:RHYTHM_EVENT_POINT_DISC_COST }),
  Object.freeze({ id:'assist_momosuke', name:'アシストカード「ももすけ」', kind:'assist', cardId:'momosuke', grantAmount:1, unit:'枚', cost:RHYTHM_EVENT_POINT_DISC_COST }),
  Object.freeze({ id:'assist_poltz', name:'アシストカード「ポルツ」', kind:'assist', cardId:'poltz', grantAmount:1, unit:'枚', cost:RHYTHM_EVENT_POINT_DISC_COST }),
]);
// プロフィールフレーム(2026-10-03 ユーザー指示「フレームも販売実装を予定してるから、ブリーダーポイントとビートポイントのとこに実装できる準備をしといて」)。
// ★まだ売る枠は無い。枠(data/breeder.js の PROFILE_FRAMES)に `unlock:{ shop:'beatPoint', cost:◯◯ }` を書くと、
//   ここへ自動で並ぶ(手で書き写さない)。1枠につき1回、持っていれば交換できない。
//   交換すると mh_profile_frame_owned_v1 にidが入る(助手の仲良し度でもらったときと同じ入れ物)。
// ★breeder.js が読み込まれていない環境(この定義だけを取り出す検査)では空になる。
const RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS = Object.freeze(
  (typeof PROFILE_FRAMES !== 'undefined' && typeof profileFrameSaleIn === 'function')
    ? PROFILE_FRAMES.filter(frame => frame.released === true && profileFrameSaleIn(frame, 'beatPoint'))
        .map(frame => Object.freeze({ id:`frame_${frame.id}`, name:`${frame.name}のフレーム`, kind:'frame', frameId:frame.id, grantAmount:1, unit:'枚', cost:profileFrameSaleIn(frame, 'beatPoint').cost }))
    : []);
// 助手の着替え(2026-10-03 ユーザー指示「着替え自体はマーケットに販売する予定」)。
// ★まだ売る服は無い。服(data/breeder.js の ASSISTANT_COSTUMES)に `price:{ beatPoint:◯◯ }` を書くと、ここへ自動で並ぶ。
//   1着につき1回、持っていれば交換できない。交換すると mh_assistant_costume_owned_v1 にidが入る。
// ★breeder.js が読み込まれていない環境(この定義だけを取り出す検査)では空になる。
const RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS = Object.freeze(
  (typeof ASSISTANT_COSTUMES !== 'undefined' && typeof assistantCostumeEverSellsIn === 'function')
    // 期間で売り方が変わる服(ハロウィン・ナイトの衣装)のために、枠は読み込み時に作り、いま売れるかは available を見るたびに数え直す
    ? ASSISTANT_COSTUMES.filter(costume => assistantCostumeEverSellsIn(costume, 'beatPoint'))
        .map(costume => Object.freeze({ id:`costume_${costume.id}`, name:costume.name, kind:'costume', costumeId:costume.id, assistantId:costume.assistantId, grantAmount:1, unit:'着', cost:assistantCostumeSaleEverCost(costume, 'beatPoint'),
          get available() { return costume.released === true && !!assistantCostumeSaleIn(costume, 'beatPoint'); } }))
    : []);
// ハロウィン・ナイトの衣装のアイコン(2026-10-04・ユーザー指示「ビートポイント1000」)。同じキャラの8表情を1つにまとめて1回で交換する。
//   売る期間は data/breeder.js の halloweenIconSale が決める(イベント中だけビートP交換所。終わったあとはブリーダーP交換所の1pt)。
//   持っていれば交換できない(まとめのどれか1つでも持っていれば全部持っている扱い)。交換すると mh_market_icons に中身が全部入る。
// ★breeder.js が読み込まれていない環境(この定義だけを取り出す検査)では空になる。
const RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS = Object.freeze(
  (typeof HALLOWEEN_ICON_SETS !== 'undefined' && typeof halloweenIconSale === 'function')
    ? HALLOWEEN_ICON_SETS.map(set => Object.freeze({ id:`icon_${set.groupId}`, name:`${set.name}のアイコン`, kind:'icon', groupId:set.groupId, assistantId:set.assistantId,
        memberIds:set.memberIds, grantAmount:1, unit:'セット', cost:1000,
        get available() { return halloweenIconSale() === 'beatPoint'; } }))
    : []).concat(
  // クリスマスのサンタ服の助手の顔アイコン(2026-11-28・台帳 r1126-096)。ハロウィンと同じ形で、売る期間は data/breeder.js の xmasIconSale が決める
  (typeof XMAS_ICON_SETS !== 'undefined' && typeof xmasIconSale === 'function')
    ? XMAS_ICON_SETS.map(set => Object.freeze({ id:`icon_${set.groupId}`, name:`${set.name}のアイコン`, kind:'icon', groupId:set.groupId, assistantId:set.assistantId,
        memberIds:set.memberIds, grantAmount:1, unit:'セット', cost:1000,
        get available() { return xmasIconSale() === 'beatPoint'; } }))
    : []);
Object.freeze(RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS);
// 近日公開予定の商品(交換ボタンは出さず「先行公開予定」と出す)。いまは無い。
// 次に新しいモンスターを先に予告するときは、ここへ available:false で並べ、本体が入ったら上の一覧へ移す
const RHYTHM_EVENT_POINT_SHOP_COMING_SOON = Object.freeze([]);
// unlockedMonsterIds … 解放済みのモンスターid(円盤石の交換のときだけ使う)
// unlockedTeachingIds … 解放済みのアシストカードid(アシストカードの交換のときだけ使う)
// ownedProfileFrames … 持っているフレームid(フレームの交換のときだけ使う)
// ownedAssistantCostumes … 持っている着替えのid(着替えの交換のときだけ使う)
// ownedMarketIcons … 持っているアイコンのid(アイコンの交換のときだけ使う。まとめを広げた形で渡してよい)
const rhythmEventPointExchangePreview = ({ offer, eventPoints=0, gold=0, ownedItems={}, quantity=1, unlockedMonsterIds=[], unlockedTeachingIds=[], ownedProfileFrames=[], ownedAssistantCostumes=[], ownedMarketIcons=[] } = {}) => {
  const max = Number.MAX_SAFE_INTEGER;
  const safeInt = (value) => {
    const n = Number(value);
    return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.floor(n))) : 0;
  };
  const q = Math.max(1, safeInt(quantity));
  const points = safeInt(eventPoints);
  const beforeGold = safeInt(gold);
  const sourceItems = ownedItems && typeof ownedItems === 'object' && !Array.isArray(ownedItems) ? ownedItems : {};
  const unitCost = safeInt(offer?.cost);
  const grantAmount = safeInt(offer?.grantAmount);
  if (!offer || !unitCost || !grantAmount || !['diamond','item','disc','assist','frame','costume','icon'].includes(offer.kind)) {
    return { ok:false, reason:'invalidOffer', quantity:q, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
  }
  // 円盤石: 1回に1つ。持っているモンスターは交換できない。ダイヤ・所持品は変えない
  if (offer.kind === 'disc') {
    const monsterId = typeof offer.monsterId === 'string' ? offer.monsterId : '';
    const unlocked = Array.isArray(unlockedMonsterIds) ? unlockedMonsterIds.filter(id => typeof id === 'string') : [];
    if (!monsterId || offer.available === false) return { ok:false, reason:'invalidOffer', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (unlocked.includes(monsterId)) return { ok:false, reason:'owned', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (points < unitCost) return { ok:false, reason:'points', quantity:1, cost:unitCost, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    return { ok:true, reason:null, quantity:1, cost:unitCost, eventPoints:points-unitCost, gold:beforeGold, ownedItems:sourceItems,
      monsterId, unlockedMonsterIds:[...unlocked, monsterId] };
  }
  // アシストカード: 1回に1枚。持っているカードは交換できない。ダイヤ・所持品は変えない
  if (offer.kind === 'assist') {
    const cardId = typeof offer.cardId === 'string' ? offer.cardId : '';
    const unlocked = Array.isArray(unlockedTeachingIds) ? unlockedTeachingIds.filter(id => typeof id === 'string') : [];
    if (!cardId || offer.available === false) return { ok:false, reason:'invalidOffer', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (unlocked.includes(cardId)) return { ok:false, reason:'owned', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (points < unitCost) return { ok:false, reason:'points', quantity:1, cost:unitCost, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    return { ok:true, reason:null, quantity:1, cost:unitCost, eventPoints:points-unitCost, gold:beforeGold, ownedItems:sourceItems,
      cardId, unlockedTeachingIds:[...unlocked, cardId] };
  }
  // フレーム: 1回に1枚。持っているフレームは交換できない。ダイヤ・所持品は変えない
  if (offer.kind === 'frame') {
    const frameId = typeof offer.frameId === 'string' ? offer.frameId : '';
    const owned = Array.isArray(ownedProfileFrames) ? ownedProfileFrames.filter(id => typeof id === 'string') : [];
    if (!frameId || offer.available === false) return { ok:false, reason:'invalidOffer', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (owned.includes(frameId)) return { ok:false, reason:'owned', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (points < unitCost) return { ok:false, reason:'points', quantity:1, cost:unitCost, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    return { ok:true, reason:null, quantity:1, cost:unitCost, eventPoints:points-unitCost, gold:beforeGold, ownedItems:sourceItems,
      frameId, ownedProfileFrames:[...owned, frameId] };
  }
  // アイコン(まとめ): 1回に1セット。まとめの中身のどれか1つでも持っていれば交換できない。ダイヤ・所持品は変えない
  if (offer.kind === 'icon') {
    const memberIds = Array.isArray(offer.memberIds) ? offer.memberIds.filter(id => typeof id === 'string' && id) : [];
    const owned = Array.isArray(ownedMarketIcons) ? ownedMarketIcons.filter(id => typeof id === 'string') : [];
    if (!memberIds.length || offer.available === false) return { ok:false, reason:'invalidOffer', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (memberIds.some(id => owned.includes(id))) return { ok:false, reason:'owned', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (points < unitCost) return { ok:false, reason:'points', quantity:1, cost:unitCost, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    return { ok:true, reason:null, quantity:1, cost:unitCost, eventPoints:points-unitCost, gold:beforeGold, ownedItems:sourceItems,
      ownedMarketIcons:[...new Set([...owned, ...memberIds])] };
  }
  // 着替え: 1回に1着。持っている服は交換できない。ダイヤ・所持品は変えない
  if (offer.kind === 'costume') {
    const costumeId = typeof offer.costumeId === 'string' ? offer.costumeId : '';
    const owned = Array.isArray(ownedAssistantCostumes) ? ownedAssistantCostumes.filter(id => typeof id === 'string') : [];
    if (!costumeId || offer.available === false) return { ok:false, reason:'invalidOffer', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (owned.includes(costumeId)) return { ok:false, reason:'owned', quantity:1, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    if (points < unitCost) return { ok:false, reason:'points', quantity:1, cost:unitCost, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    return { ok:true, reason:null, quantity:1, cost:unitCost, eventPoints:points-unitCost, gold:beforeGold, ownedItems:sourceItems,
      costumeId, ownedAssistantCostumes:[...owned, costumeId] };
  }
  const totalCost = Math.min(max, unitCost * q);
  if (points < totalCost) {
    return { ok:false, reason:'points', quantity:q, cost:totalCost, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
  }
  const grantTotal = Math.min(max, grantAmount * q);
  const nextItems = { ...sourceItems };
  let nextGold = beforeGold;
  if (offer.kind === 'diamond') nextGold = Math.min(max, beforeGold + grantTotal);
  else {
    const itemId = typeof offer.itemId === 'string' ? offer.itemId : '';
    if (!itemId) return { ok:false, reason:'invalidOffer', quantity:q, eventPoints:points, gold:beforeGold, ownedItems:sourceItems };
    nextItems[itemId] = Math.min(max, safeInt(sourceItems[itemId]) + grantTotal);
  }
  return { ok:true, reason:null, quantity:q, cost:totalCost, eventPoints:points-totalCost, gold:nextGold, ownedItems:nextItems };
};

// ===== 回数ボーナス(2026-09-11・ユーザー指示) =====
//
// 「ただスコアを競うだけだと、うまい人が毎回上位に行く。それはそれでいいけど、
//   頑張った人が報われるシステムにもしたい」。
// 期間中にその曲を遊んだ回数ぶん、自分のベストスコアへ加点する。
//
//   加点 = ベストスコア × (期間中の1回ごとの割合の合計)
//
// ★1回あたりの割合は、**その回を遊んだ難易度**で決まる(下の表)。
//   EASYを何度も回すより、MASTERを1回のほうが大きい。
// ★上限は付けない(2026-09-11・ユーザー指示「回数で抜かれたら抜き返せばいいから、
//   上限とかはいらないと思う」)。
// ★数えるのは**その部門の曲**を遊んだ回数。総合部門は対象曲それぞれの
//   「加点込みのスコア」を足したものなので、結局その3曲ぶんの回数が効く。
// ★足し算は**サーバー(SQL)側**で行う。端末で足すと、上位50件を切り出したあとの加点になり、
//   「加点すれば50位以内に入るはずの人」が一覧から消える(並べ替えはサーバーがしている)。
//   実体は docs/sql/rankings/RHYTHM_EVENT_BONUS_APPLY.sql。
// ★ここの数字を変えても**SQLは流し直さない**。割合は問い合わせのたびに渡している。
// HELL(2026-10-12 社長の決定でイベントの上乗せにも入れる)は MASTER の次の段(+0.2%刻みの続き)。
// HELL の行は公開の印が真になるまで送られないので、それまでは効かない
const RHYTHM_EVENT_PLAY_BONUS_RATES = Object.freeze({
  EASY: 0.001, NORMAL: 0.002, HARD: 0.003, EXPERT: 0.005, MASTER: 0.007, HELL: 0.009,
  SINGULARITY: 0.010, // HELL より少し多く(2026-12-22 社長の決定)
});
// そのイベントで回数ボーナスを使うか。使わないイベント(週間など)では null を返し、
// 呼ぶ側は加点なしの集計へ回る
const rhythmEventPlayBonusRates = (event) =>
  (event && event.playBonus === true) ? RHYTHM_EVENT_PLAY_BONUS_RATES : null;
// 画面・ヘルプへ出す割合の文字列。書かれていない難易度は「なし」
const rhythmEventPlayBonusPercentText = (difficultyId) => {
  const rate = Number(RHYTHM_EVENT_PLAY_BONUS_RATES[difficultyId]);
  if (!Number.isFinite(rate) || rate <= 0) return 'なし';
  return `1回ごとに +${(rate * 100).toFixed(1)}%`;
};
// 内訳の1行へ添える短いほう(「+0.7%」だけ)。幅の無い場所で使う
const rhythmEventPlayBonusRateText = (difficultyId) => {
  const rate = Number(RHYTHM_EVENT_PLAY_BONUS_RATES[difficultyId]);
  if (!Number.isFinite(rate) || rate <= 0) return '';
  return `+${(rate * 100).toFixed(1)}%`;
};
// 難易度ごとの回数を、画面へ出す並び(EASY→MASTER)へそろえる。
// 0回の難易度は出さない。知らない難易度が混ざっていたら最後にそのまま並べる
// (2026-09-12・ユーザー指示「難易度別回数の内訳もあったほうがいい」)
const rhythmEventPlayCountRows = (playCounts, difficultyIds) => {
  const counts = (playCounts && typeof playCounts === 'object') ? playCounts : {};
  const known = Array.isArray(difficultyIds) ? difficultyIds : [];
  const rest = Object.keys(counts).filter(id => !known.includes(id)).sort();
  return [...known, ...rest]
    .map(id => ({ id, count: Math.max(0, Math.floor(Number(counts[id]) || 0)), rateText: rhythmEventPlayBonusRateText(id) }))
    .filter(row => row.count > 0);
};

// ===== 報酬(docs/spec/RHYTHM_RANKING.md §9) =====
//
// 1位から5位まで。個数は 5 / 4 / 3 / 2 / 1、プシュケーは 1,000 / 800 / 600 / 400 / 200。
// 6位以下は無し。ここは「何位に何個」だけを持ち、**アイテムの実体(id)はゲーム本体側で解決する**
// (アイテムの定義は 11-masu-progression.jsx にあり、このファイルより後で読み込まれるため)。
const RHYTHM_EVENT_REWARD_COUNTS = Object.freeze([5, 4, 3, 2, 1]);
const RHYTHM_EVENT_REWARD_PSYCHE = Object.freeze([1000, 800, 600, 400, 200]);
const RHYTHM_EVENT_REWARD_RANKS = RHYTHM_EVENT_REWARD_COUNTS.length;

// ===== 週間ランキングの報酬(2026-09-13・ユーザーが決めた) =====
//
// 1位から10位まで。**勇者の証片**を主軸にして、プシュケーとダイヤを添える。
// 数字を10行書き写すのではなく、**式で出す**(幅を変えるのがここ1か所で済む)。
//
//   勇者の証片 = 11 − 順位   (1位=10片 … 10位=1片)
//   虹のプシュケー = 片 × 50
//   ダイヤ         = 片 × 3,000
//
// ★勇者の証片は20個で「勇者の証」1個とマーケットで交換できる(新アイテム)。
//   20個未満でも無駄にならず貯まる。証は魂格進化に合計200個要るので、週間ぶんは補助。
// ★イベント(1〜5位・超越の実/勇者の証)とは別の体系。混ぜない。
const RHYTHM_WEEKLY_REWARD_RANKS = 10;
const RHYTHM_WEEKLY_REWARD_PSYCHE_PER_SHARD = 50;
const RHYTHM_WEEKLY_REWARD_GOLD_PER_SHARD = 3000;
// ★ビートP(2026-10-29 社長の決定「中」)。片 × 300(1位3,000P … 10位300P)・参加報酬100P。
//   渡すのはギフトの beatPoint(受け取りの記録は今のまま。新しい保存キーは作らない)。
//   配り始めるのは 2026-10-26 05:00 JST に始まった週から(RHYTHM_WEEKLY_BEAT_POINT_FROM_MS)。それより前に始まった週へは、さかのぼって配らない
const RHYTHM_WEEKLY_REWARD_BEAT_POINT_PER_SHARD = 300;
const RHYTHM_WEEKLY_BEAT_POINT_FROM_MS = Date.UTC(2026, 9, 25, 20, 0, 0); // 2026-10-26 05:00 JST
// この週の報酬にビートPを付けるか。週の始まり(startMs)を持たない・壊れた値なら付けない
const rhythmWeeklyBeatPointActive = (week) => !!week && week.kind === 'weekly'
  && Number.isFinite(Number(week.startMs)) && Number(week.startMs) >= RHYTHM_WEEKLY_BEAT_POINT_FROM_MS;
const rhythmWeeklyRewardForRank = (rank) => {
  const place = Number(rank);
  if (!Number.isInteger(place) || place < 1 || place > RHYTHM_WEEKLY_REWARD_RANKS) return null;
  const count = RHYTHM_WEEKLY_REWARD_RANKS + 1 - place;
  return Object.freeze({
    kind: 'heroProofShard',
    count,
    psyche: count * RHYTHM_WEEKLY_REWARD_PSYCHE_PER_SHARD,
    gold: count * RHYTHM_WEEKLY_REWARD_GOLD_PER_SHARD,
    beatPoint: count * RHYTHM_WEEKLY_REWARD_BEAT_POINT_PER_SHARD,
  });
};
// 参加報酬(2026-09-13・ユーザーが決めた「条件は3回遊ぶ」「10位より軽く」)。
// 週間に対象曲は無いので、イベントの「何曲遊んだか」ではなく**何回遊んだか**で見る。
const RHYTHM_WEEKLY_PARTICIPATION = Object.freeze({ plays: 3, count: 1, psyche: 30, gold: 2000, beatPoint: 100 });

// 週間の報酬を配りはじめた時刻。**これより前に終わった週は対象にしない**。
// 入れておかないと、公開した瞬間に「先週・先々週ぶん」がまとめて配られる(CLAUDE.md ⑦)。
const RHYTHM_WEEKLY_REWARD_FROM_MS = Date.UTC(2026, 8, 13, 20, 0, 0); // 2026-09-14 05:00 JST

// その部門で配るものの種類。報酬を持たないイベント(週間)では null を返す
const rhythmEventDivisionReward = (event, divisionId) => {
  if (!event) return null;
  const songId = rhythmEventDivisionSongId(divisionId);
  if (songId) {
    const lineageId = event.rewardLineageBySongId ? event.rewardLineageBySongId[songId] : null;
    return lineageId ? { kind: 'speciesFruit', lineageId } : null;
  }
  return event.totalReward === 'heroProof' ? { kind: 'heroProof' }
    : event.totalReward === 'rainbowFruit' ? { kind: 'rainbowFruit' }
    : null;
};
// 何位に何個か。順位が範囲外・壊れた値なら null(=報酬なし)。
// ★週間は別の体系(1〜10位・勇者の証片)なので、そちらへ回す
const rhythmEventRewardForRank = (event, divisionId, rank) => {
  if (event && event.kind === 'weekly') return rhythmWeeklyRewardForRank(rank);
  const place = Number(rank);
  if (!Number.isInteger(place) || place < 1 || place > RHYTHM_EVENT_REWARD_RANKS) return null;
  const reward = rhythmEventDivisionReward(event, divisionId);
  if (!reward) return null;
  return {
    ...reward,
    count: RHYTHM_EVENT_REWARD_COUNTS[place - 1],
    psyche: RHYTHM_EVENT_REWARD_PSYCHE[place - 1],
  };
};
// 何位まで報酬があるか。週間は1〜10位、イベントは1〜5位。
// 画面はこの数だけ順位の行を作るので、数字を書き写さずに済む
const rhythmEventRewardRankCount = (event) =>
  (event && event.kind === 'weekly') ? RHYTHM_WEEKLY_REWARD_RANKS : RHYTHM_EVENT_REWARD_RANKS;
// 参加報酬。入賞しなくても、対象曲を決まった数だけ遊べばもらえる(§9.2)。
// 書かれていないイベント(週間など)では null を返す
const rhythmEventParticipationReward = (event) => {
  // 週間は「何曲」ではなく「何回遊んだか」で成立する(対象曲が無いため)
  if (event && event.kind === 'weekly') return RHYTHM_WEEKLY_PARTICIPATION;
  const reward = event && event.participationReward;
  if (!reward || typeof reward !== 'object') return null;
  const songs = Math.max(1, Math.floor(Number(reward.songs) || 0));
  const gold = Math.max(0, Math.floor(Number(reward.gold) || 0));
  const psyche = Math.max(0, Math.floor(Number(reward.psyche) || 0));
  // 勇者の証。書いていないイベントでは0(これまでのイベントの形をそのまま読める)
  const heroProof = Math.max(0, Math.floor(Number(reward.heroProof) || 0));
  if (!(gold > 0 || psyche > 0 || heroProof > 0)) return null;
  // 対象曲より多い数を書いてしまうと、誰も成立しない報酬になる。対象曲の数で頭打ちにする
  const songIds = (event && Array.isArray(event.songIds)) ? event.songIds : [];
  return { songs: Math.min(songs, songIds.length || songs), gold, psyche, heroProof };
};
// 参加報酬が成立しているか。
// イベントは遊んだ曲数(総合部門の songCount)、週間は遊んだ回数(playCount)で見る
const rhythmEventParticipationCleared = (event, playedCount) => {
  const reward = rhythmEventParticipationReward(event);
  if (!reward) return false;
  const played = Math.max(0, Math.floor(Number(playedCount) || 0));
  const need = (event && event.kind === 'weekly') ? reward.plays : reward.songs;
  return played >= Math.max(1, Math.floor(Number(need) || 0));
};
// そのイベントが報酬を持っているか(画面に報酬の表を出すかどうかの判定)
const rhythmEventHasRewards = (event) => {
  if (!event) return false;
  if (event.kind === 'weekly') return true;   // 週間は1〜10位＋参加報酬をいつも持つ
  const divisions = [...(Array.isArray(event.songIds) ? event.songIds.map(rhythmEventSongDivisionId) : []),
    RHYTHM_EVENT_TOTAL_DIVISION];
  return divisions.some(divisionId => !!rhythmEventDivisionReward(event, divisionId));
};

// 公開曲の一覧(data/rhythm-mode.js)。読み込みの順番が前後しても落ちないよう、
// 見つからないときは絞り込みをせず、書いてある組をそのまま使う
const rhythmEventPublishedSongIds = () =>
  (typeof RHYTHM_DEMO_SONG_IDS !== 'undefined' && Array.isArray(RHYTHM_DEMO_SONG_IDS)) ? RHYTHM_DEMO_SONG_IDS : null;

// その週の週間ランキング。対象は**公開曲すべて**で、部門は分けない(§6.3)。
// 公開曲の一覧が読めないときだけ null を返す(データの読み込み順が前後したとき)
const rhythmWeeklyEvent = (nowMs) => {
  const published = rhythmEventPublishedSongIds();
  if (!published || published.length === 0) return null;
  return Object.freeze({
    id: rhythmWeekId(nowMs),
    kind: 'weekly',
    name: '今週のモンヒロビート',
    songIds: Object.freeze([...published]),
  });
};

// 期間限定イベントの日時。書き間違いで画面が壊れないよう、読めない値は無いものとして扱う
const rhythmEventTimeMs = (value) => {
  const t = Date.parse(String(value || ''));
  return Number.isFinite(t) ? t : null;
};
// 「終わった直後の期間限定イベント」。閉幕の会話を流すのに使う。
// ★見るたびに数え直す(読み込みのときに1回だけ決まる値を使わない・CLAUDE.md ⑥-4)。
//   終了時刻をまたいだ瞬間に、開きっぱなしの端末でもここが true に変わる。
// ★いつまでも流さないよう、報酬の受取期限(2週間)と同じ幅で切る。
//   それより後に初めて起動した人には、もう「おつかれさま」を言わない(回想からは見られる)。
const rhythmLimitedEventJustEnded = (nowMs) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  const list = Array.isArray(RHYTHM_EVENTS) ? RHYTHM_EVENTS : [];
  return list.find(event => {
    if (!event || event.kind !== 'limited') return false;
    const endMs = rhythmEventTimeMs(event.endAt);
    return endMs !== null && now >= endMs && now < endMs + RHYTHM_EVENT_REWARD_CLAIM_MS;
  }) || null;
};
// 「終わった直後の期間限定イベント」を**全部**、新しく終わったものから順に。閉幕の会話に使う。
// ★単数の rhythmLimitedEventJustEnded は「最初に見つかった1件」なので、受取期限(2週間)が
//   重なっていると**前の回**が返り続ける。第2回が終わる 2026-09-21 04:00 の時点では
//   第1回(9/14終了)もまだ期限内で、そのままでは第2回の閉幕の会話が8日間も出てこなかった
//   (2026-09-20に見つけた)。閉幕の会話は回ごとに1本あるので、終わった回を全部見て、
//   まだ見ていないものを流す。
// ★ここも見るたびに数え直す(読み込みのときに1回だけ決まる値を使わない・CLAUDE.md ⑥-4)。
const rhythmLimitedEventsJustEnded = (nowMs) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  const list = Array.isArray(RHYTHM_EVENTS) ? RHYTHM_EVENTS : [];
  return list.filter(event => {
    if (!event || event.kind !== 'limited') return false;
    const endMs = rhythmEventTimeMs(event.endAt);
    return endMs !== null && now >= endMs && now < endMs + RHYTHM_EVENT_REWARD_CLAIM_MS;
  }).sort((a, b) => (rhythmEventTimeMs(b.endAt) || 0) - (rhythmEventTimeMs(a.endAt) || 0));
};
const rhythmLimitedEventAt = (nowMs) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  const list = Array.isArray(RHYTHM_EVENTS) ? RHYTHM_EVENTS : [];
  return list.find(event => {
    if (!event || event.kind !== 'limited' || !Array.isArray(event.songIds) || event.songIds.length === 0) return false;
    const startMs = rhythmEventTimeMs(event.startAt);
    const endMs = rhythmEventTimeMs(event.endAt);
    return startMs !== null && endMs !== null && now >= startMs && now < endMs;
  }) || null;
};

// ★rhythmActiveEvent は廃止した(2026-09-11)。週間と期間限定は別のタブで同時に動くので、
//   「いま成立しているのはどちらか」を1つに決める必要がなくなった。
//   曲えらびの案内は期間限定のときだけ出す(週間は対象曲を持たないので、知らせることが無い)。

// そのイベントの期間。週間はサーバーの週の窓、期間限定は定義に書いた日時
const rhythmEventWindow = (event, weekWindow) => {
  if (event && event.kind === 'limited') {
    const startMs = rhythmEventTimeMs(event.startAt);
    const endMs = rhythmEventTimeMs(event.endAt);
    if (startMs !== null && endMs !== null) return { startMs, endMs };
    return null;
  }
  if (weekWindow && Number.isFinite(Number(weekWindow.startMs)) && Number.isFinite(Number(weekWindow.endMs))) {
    return { startMs: Number(weekWindow.startMs), endMs: Number(weekWindow.endMs) };
  }
  return null;
};

// 残り時間の文字列。1秒ごとの書き換えでも読みやすいよう、出す単位は2つまでにする
const rhythmEventRemainingText = (remainMs) => {
  const ms = Number(remainMs);
  if (!Number.isFinite(ms) || ms <= 0) return '終了しました';
  const totalMinutes = Math.floor(ms / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  if (days > 0) return `残り ${days}日 ${hours}時間`;
  if (hours > 0) return `残り ${hours}時間 ${minutes}分`;
  if (minutes > 0) return `残り ${minutes}分`;
  return '残り 1分未満';
};

// ===== 部門(対象曲ごと＋総合) =====
//
// 部門の数は対象曲の数から作る(§7)。3曲でも5曲でも画面を書き換えずに済む。
const RHYTHM_EVENT_TOTAL_DIVISION = 'total';
const rhythmEventSongDivisionId = (songId) => `song:${songId}`;
const rhythmEventDivisionSongId = (divisionId) => {
  const id = String(divisionId || '');
  return id.startsWith('song:') ? id.slice('song:'.length) : null;
};
// 対象曲の曲データ。**名前の出し方はここで決めない**。
// 副題まで入れて1つの名前にする決まりは画面側の rhythmSongFullName が持っているので、
// そちらへ渡す(「綺季一閃」と「綺季一閃 ～花雪に舞う詠姫～ battle remix」は別の曲で、
// displayName だけだと見分けがつかない)。2か所に名前の作り方を書かない。
const rhythmEventSong = (songId, songs) =>
  (Array.isArray(songs) ? songs : []).find(entry => entry && entry.songId === songId) || null;
// 部門の一覧。**対象曲を持つのはイベントだけ**なので、週間は総合1つだけになる
// (2026-09-11・ユーザー指示)。数は対象曲の数から作るので、3曲でも5曲でも画面は変えない
const rhythmEventDivisions = (event, songs) => {
  const songIds = (event && event.kind === 'limited' && Array.isArray(event.songIds)) ? event.songIds : [];
  return [
    ...songIds.map(songId => ({
      id: rhythmEventSongDivisionId(songId),
      songId,
      ...(() => {
        // 日ごとに開く曲(FLOWER3_SONG_SLOTS)は、開く前は名前を出さず「◯/◯ 4:00 に開く曲」と出す(先の曲名を見せない)。見るたびに数え直す
        const openMs = rhythmEventSongOpenAtMs(songId);
        return (openMs !== null && Date.now() < openMs)
          ? { song: null, lockedText: `🔒 ${rhythmEventJstText(openMs)} に開く曲` }
          : { song: rhythmEventSong(songId, songs) };
      })(),
    })),
    { id: RHYTHM_EVENT_TOTAL_DIVISION, songId: null, song: null },
  ];
};
// 対象曲すべてでMASTER満点を取ったときの合計。曲数は対象曲の配列から数える(§5.1)
const rhythmEventMaxScore = (event, difficulties) => {
  const songIds = event && Array.isArray(event.songIds) ? event.songIds : [];
  const best = (Array.isArray(difficulties) ? difficulties : [])
    .reduce((max, difficulty) => Math.max(max, Number(difficulty && difficulty.maxScore) || 0), 0);
  return songIds.length * best;
};
// 並べ替え・自分の行えらびで使う点数。曲の部門は score、総合の部門は totalScore を持つ
const rhythmEventEntryScore = (entry) => {
  if (!entry || typeof entry !== 'object') return 0;
  const value = entry.totalScore !== undefined && entry.totalScore !== null ? entry.totalScore : entry.score;
  return Number(value) || 0;
};

// 画面へ出す期間の文。期間限定は開始と終了そのものを出す。
// ★週間も**その週の日付を出す**(2026-09-14・ユーザー指摘
//   「5時過ぎてモンヒロビート見たら週間ランキングにスコアが入ってた」)。
//   「毎週 月曜 5:00 に切り替わります」だけだと、いま見ているのが今週なのか
//   先週のまま残っているのかが画面から分からなかった。日付が出ていれば一目で分かる。
//   期間が取れていないときは、これまでどおりの文へ倒す。
// 以前ここに書いていた説明:  週間は「毎週 月曜 5:00 に切り替わります」で足りるが、
// 期間限定は終わりの日時そのものを出さないと、いつまでか分からない。
// 端末の時間帯に左右されないよう、JST(+9時間)へ寄せてから組み立てる。
const RHYTHM_EVENT_WEEKDAY_LABELS = Object.freeze(['日', '月', '火', '水', '木', '金', '土']);
const rhythmEventJstText = (ms) => {
  const t = Number(ms);
  if (!Number.isFinite(t)) return '—';
  const d = new Date(t + RHYTHM_JST_OFFSET_MS);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${RHYTHM_EVENT_WEEKDAY_LABELS[d.getUTCDay()]}) ${d.getUTCHours()}:${pad(d.getUTCMinutes())}`;
};
const rhythmEventPeriodText = (event, range) => {
  if (event && event.kind === 'limited' && range) {
    return `${rhythmEventJstText(range.startMs)} 〜 ${rhythmEventJstText(range.endMs)}`;
  }
  if (range && Number.isFinite(Number(range.startMs)) && Number.isFinite(Number(range.endMs))) {
    return `今週 ${rhythmEventJstText(range.startMs)} 〜 ${rhythmEventJstText(range.endMs)}`;
  }
  return '毎週 月曜 4:00 に切り替わります';
};
// 対象曲の見出し。対象曲を持つのは期間限定だけなので、いつも「対象曲」でよい
const rhythmEventSongsLabel = (event) => '対象曲';

// 告知用の画像。書かれていない・形がおかしいときは null(画像を出さない)
const rhythmEventBanner = (event) => {
  const banner = event && event.banner;
  return (typeof banner === 'string' && /^images\/[^\s]+\.(png|jpe?g|webp)(\?v=[0-9a-f]+)?$/i.test(banner))
    ? banner : null;
};

// ===== 報酬の受け取り(docs/spec/RHYTHM_RANKING.md §9.1) =====
//
// このゲームはサーバー処理を持たない(Supabaseは記録の保存と閲覧だけ)ので、
// イベントが終わったあとに端末が順位を問い合わせ、その場で受け取る形にする。
// 受け取ったイベントのIDは mh_rhythm_event_reward_v1 へ残して二重受取を防ぐ(CLAUDE.md ⑦)。
//
// ★受け取れるのは終了から2週間まで(2026-09-11・ユーザーが決めた)。
//   順位は終了した時点で固まっているので、遅れても内容は変わらない。
//   期限を切ってあるのは、古いイベントの問い合わせが溜まり続けないようにするため。
const RHYTHM_EVENT_REWARD_CLAIM_MS = 14 * 24 * 60 * 60 * 1000;
// 終わっていて、まだ受け取っておらず、受取期限の中にあるイベント(先に終わったものから順)
const rhythmEventsAwaitingReward = (nowMs, claimedIds) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  // 保存値が壊れている(配列でない)ときは「1つも受け取っていない」ではなく
  // 「分からないので何もしない」に倒す。受け取り済みを取りこぼして二重に配らないため
  if (!Array.isArray(claimedIds)) return [];
  const list = Array.isArray(RHYTHM_EVENTS) ? RHYTHM_EVENTS : [];
  return list
    .filter(event => event && event.kind === 'limited' && rhythmEventHasRewards(event))
    .filter(event => !claimedIds.includes(event.id))
    .filter(event => {
      const endMs = rhythmEventTimeMs(event.endAt);
      return endMs !== null && now >= endMs && now < endMs + RHYTHM_EVENT_REWARD_CLAIM_MS;
    })
    .sort((a, b) => rhythmEventTimeMs(a.endAt) - rhythmEventTimeMs(b.endAt));
};
// 終わっていて、まだ受け取っておらず、受取期限の中にある**週**(先に終わった週から順)。
// ★受取フラグはイベントと同じ配列(mh_rhythm_event_reward_v1)へ入れる。
//   週のidは weekly_YYYY_MM_DD、イベントのidは weekend_… なので取り違えない。
//   新しい保存キーを作らない(CLAUDE.md ⑦)。
// ★RHYTHM_WEEKLY_REWARD_FROM_MS より前に終わった週は対象にしない。
//   入れておかないと、公開した瞬間に過去の週ぶんがまとめて配られる。
const rhythmWeeksAwaitingReward = (nowMs, claimedIds) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  // 保存値が壊れている(配列でない)ときは「分からないので何もしない」に倒す(二重に配らないため)
  if (!Array.isArray(claimedIds)) return [];
  const weeks = [];
  // 受取期限は2週間なので、遡るのは直前の2週で足りる
  let startMs = rhythmWeekStartMs(now);
  for (let back = 1; back <= 2; back++) {
    startMs = rhythmPrevWeekStartMs(startMs);
    const endMs = rhythmWeekEndMs(startMs);
    if (startMs < RHYTHM_WEEKLY_REWARD_FROM_MS) continue;      // 始める前の週
    if (now < endMs) continue;                                  // まだ終わっていない
    if (now >= endMs + RHYTHM_EVENT_REWARD_CLAIM_MS) continue;  // 期限切れ
    const id = rhythmWeekId(startMs);
    if (claimedIds.includes(id)) continue;
    weeks.push(Object.freeze({ id, kind: 'weekly', name: '週間ランキング', startMs, endMs }));
  }
  return weeks.sort((a, b) => a.startMs - b.startMs);           // 先に終わった週から
};
// 受け取り済みの一覧。保存値が壊れていても落ちないように通す
const normalizeRhythmEventRewardClaims = (value) =>
  Array.isArray(value) ? value.filter(id => typeof id === 'string' && id) : [];
// そのイベントの部門の並び(対象曲ごと→総合)。受け取りの問い合わせにも画面にも同じ順で使う
const rhythmEventDivisionIds = (event) => [
  ...((event && Array.isArray(event.songIds)) ? event.songIds.map(rhythmEventSongDivisionId) : []),
  RHYTHM_EVENT_TOTAL_DIVISION,
];

// ===== 終わった回をあとから見る(履歴) =====
//
// 2026-09-13・ユーザー依頼「モンビーのイベントや週間ランキングの終わったものを
// ヒストリー的に見れる機能」。置き場所はプロフィール(ユーザーが決めた。
// ランキング画面は"いま競っている場所"なので、自分の足あとはプロフィールへ置く)。
//
// 【なぜ件数が増えても平気か】
// 一覧は**ここで計算して作るだけ**で、サーバーへは一度も聞きに行かない。
// 週は年52件ずつ増えるが、増えて困るのは「一覧の各行に順位を出す」ようにしたときで、
// そうすると件数ぶんの問い合わせが要る。行に出すのは日付だけにして、
// **選んで開いた回だけ1回集計を呼ぶ**(いまのランキングを1回開くのと同じ)。
//
// 【どこまでさかのぼれるか】
// 週間ランキングが遊べるようになった週(2026-09-07 05:00 JST)まで。
// それより前は誰も週間の順位を見ていないので、出しても意味がない。
const rhythmHistoryWeekFromMs = () => RHYTHM_WEEKLY_HISTORY_FROM_MS;

// どこまで遡るか(2026-09-14・ユーザー依頼「先週の記録は過去の記録に
// 今からでも載せたりはできない？」)。
//
// 週間ランキングが遊べるようになったのは 2026-09-11。その週の始まり(9/07 5:00)より
// 前の週は、そもそも誰も順位を見ていないので載せない。
//
// ★集計は**どの週も累計方式**でよい(2026-09-14・ユーザー指摘
//   「なんで先週の記録は計算方法違うのを出すの？ 先週の終了段階の方式の
//     ランキングを出すだけじゃだめなの？」)。
//   累計方式へ変えたのは 2026-09-13 の昼で、9/07〜9/14 の週の**途中**。
//   つまりその週が終わった時点で画面に出ていたのは累計のほうなので、
//   累計で出すのが「そのとき見えていた順位」と一致する。
//   いったん「当時はベスト合算だった」と考えて数え方を分けたが、
//   切り替えた時刻を取り違えていた。
const RHYTHM_WEEKLY_HISTORY_FROM_MS = Date.UTC(2026, 8, 6, 20, 0, 0); // 2026-09-07 05:00 JST

// 終わった週(新しい順)。limit>0 でその件数まで
const rhythmHistoryWeeks = (nowMs, limit = 0) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  const max = Number.isFinite(Number(limit)) ? Math.floor(Number(limit)) : 0;
  const fromMs = rhythmHistoryWeekFromMs();
  const out = [];
  // 今週の1つ前から、始まりの週まで1週ずつさかのぼる。
  // 境界(fromMs)で必ず止まるので、数え続けることはない
  let startMs = rhythmWeekStartMs(now);
  for (;;) {
    startMs = rhythmPrevWeekStartMs(startMs);
    if (startMs < fromMs) break;
    const endMs = rhythmWeekEndMs(startMs);
    if (now < endMs) continue;                       // まだ終わっていない週は出さない
    out.push(Object.freeze({ id: rhythmWeekId(startMs), kind: 'weekly', startMs, endMs, event: null }));
    if (max > 0 && out.length >= max) break;
  }
  return out;
};

// 終わった期間限定イベント(新しい順)。定義はイベントが終わっても残るので、そこから作る
const rhythmHistoryEvents = (nowMs) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  const list = Array.isArray(RHYTHM_EVENTS) ? RHYTHM_EVENTS : [];
  return list
    .filter(event => event && event.kind === 'limited' && Array.isArray(event.songIds) && event.songIds.length > 0)
    .map(event => ({ event, startMs: rhythmEventTimeMs(event.startAt), endMs: rhythmEventTimeMs(event.endAt) }))
    .filter(row => row.startMs !== null && row.endMs !== null && now >= row.endMs)
    .map(row => Object.freeze({ id: row.event.id, kind: 'limited', startMs: row.startMs, endMs: row.endMs, event: row.event }))
    .sort((a, b) => b.endMs - a.endMs);
};

// ===== イベントタブの「今回」と「前回」(2026-09-14・ユーザー依頼) =====
//
// 「イベントタブを常設して、前回のランキングと今回のランキングを見れるようにしたい。
//   前回や今回がない場合はそのような文言をいれとく」。
//
// これまでイベントのタブは**開催しているあいだしか出していなかった**ので、
// 終わった瞬間に順位を見る場所が消えていた(プロフィールの「これまでの記録」からは見られるが、
// ランキングの画面からは辿れない)。タブは常に出し、中で「今回／前回」を切り替える。
//
// ★どちらも**見るたびに数え直す**(読み込みのときに1回だけ決まる値を使わない・CLAUDE.md ⑥-4)。
//   開きっぱなしの端末でも、開始・終了の時刻をまたいだ瞬間に中身が入れ替わる。

// 前回の期間限定イベント。いちばん最近に終わったもの。まだ1回も終わっていなければ null
const rhythmPreviousLimitedEvent = (nowMs) => rhythmHistoryEvents(nowMs)[0] || null;

// 次に始まる期間限定イベント。まだ始まっていないもののうち、いちばん早いもの。無ければ null。
// 「いまは開催していません」の下に、決まっている次の予定を出すために使う
const rhythmNextLimitedEvent = (nowMs) => {
  const now = Number.isFinite(Number(nowMs)) ? Number(nowMs) : 0;
  const list = Array.isArray(RHYTHM_EVENTS) ? RHYTHM_EVENTS : [];
  return list
    .filter(event => event && event.kind === 'limited' && Array.isArray(event.songIds) && event.songIds.length > 0)
    .map(event => ({ event, startMs: rhythmEventTimeMs(event.startAt) }))
    .filter(row => row.startMs !== null && row.startMs > now)
    .sort((a, b) => a.startMs - b.startMs)
    .map(row => Object.freeze({ id: row.event.id, kind: 'limited', startMs: row.startMs, event: row.event }))[0] || null;
};

// 履歴の一覧(終わったのが新しい順)。イベントと週をまぜて1本にする
const rhythmHistoryEntries = (nowMs, weekLimit = 0) =>
  [...rhythmHistoryEvents(nowMs), ...rhythmHistoryWeeks(nowMs, weekLimit)]
    .sort((a, b) => b.endMs - a.endMs);

// 順位を集計してもらうときに渡すイベント。週はその週ぶんを組み立て、イベントは定義そのもの。
// ★週の songIds は「いま公開されている曲」になるが、週間は部門を分けない(総合だけ)ので
//   順位には関わらない。曲の部門を持つのはイベントだけ(§6.3)
const rhythmHistoryBoardEvent = (entry) => {
  if (!entry) return null;
  if (entry.kind === 'limited') return entry.event || null;
  return rhythmWeeklyEvent(entry.startMs);
};
// その回の期間。履歴は終わっているので、サーバーへ週の窓を聞きに行く必要がない
const rhythmHistoryRange = (entry) => {
  const startMs = Number(entry && entry.startMs);
  const endMs = Number(entry && entry.endMs);
  return (Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs) ? { startMs, endMs } : null;
};

// 画面に出す日付。履歴は年をまたぐので、年まで入れる(rhythmEventJstText は年を出さない)
const rhythmHistoryDateText = (ms) => {
  const t = Number(ms);
  if (!Number.isFinite(t)) return '—';
  const d = new Date(t + RHYTHM_JST_OFFSET_MS);
  return `${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}(${RHYTHM_EVENT_WEEKDAY_LABELS[d.getUTCDay()]})`;
};
// 見出し。週は「◯/◯の週」、イベントは付けた名前をそのまま出す
const rhythmHistoryName = (entry) => {
  if (!entry) return '';
  if (entry.kind === 'limited') return (entry.event && entry.event.name) || 'イベント';
  return `${rhythmHistoryDateText(entry.startMs)} の週`;
};
// 期間の文。終わった回なので、始まりと終わりの両方を出す
const rhythmHistoryPeriodText = (entry) =>
  entry ? `${rhythmHistoryDateText(entry.startMs)} 〜 ${rhythmHistoryDateText(entry.endMs)}` : '—';
