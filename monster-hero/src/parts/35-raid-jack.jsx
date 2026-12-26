// ===== イベント・レイドボス「ジャック」の定義(純粋な計算とデータ) =====
// 設計の正本: docs/spec/RAID_BOSS_JACK.md
//
// 決めごと:
//  ・A(ベースモン協力戦)は難易度ごとに別の共有HP(全員で削る)。前の段階を倒すと次が開く。
//  ・B(マスモン)は共有HPを削らず、期間中の累計ダメージで競う。5段階で、ランキングは共有。
//  ・ライフ = ムーの基礎35,000 × 段階の倍率(power) × 10。
//  ・技は「再生」なし。段階3(A)/段階3(B)で全5本。低い段階ほど減らす(3/4/5/5/5)。
//  ・既存の保存キー(mh_*)・ランキングには触らない。保存は新しいキー mh_raid_jack_v1 だけ。
//  ・開催中かどうかは、モジュール定数にせず、見るたびに raidJackWindowAt(Date.now()) で数え直す。
//  ・公開フラグ RELEASE_FLAGS.raidJack が偽のあいだは、入口もヘルプ・更新履歴も出さない。

// 期間。開始は公開日時(2026-10-05 4:00・ユーザー指示)。RELEASE_FLAGS.raidJack もこの時刻まで偽を返す。終わりは週の区切り(月曜5:00)ではなく、
// ハロウィン・ナイトの終了(11/1 4:00)に合わせる。
const RAID_JACK_EVENT = Object.freeze({
  id: 'raid_jack_2026',
  name: 'カボチャの大王ジャック',
  startAt: '2026-10-05T04:00:00+09:00',   // 17-release-changelog-login-missions.jsx の RAID_JACK_START_AT と同じ値(更新履歴の公開判定が先に読むため、そちらにも置いてある。食い違いは raid-jack-check.js が見る)
  endAt: '2026-11-01T04:00:00+09:00',
});

const RAID_JACK_BASE = Object.freeze({ hp: 35000, atk: 700 });
const RAID_JACK_LIFE_MULTIPLIER = 10;
const RAID_JACK_TURNS = 20;   // 1回の戦闘のターン数(2026-10-04・ユーザー指示でレイドバトルもグランドスラムも20ターン)
const RAID_JACK_FREE_PER_DAY = 3;
// レイドバトル(A)の専用ルール。数字はここだけに置き、戦闘(60-app.jsx)・画面・ヘルプ・検査はここを読む
//   EXスキルは、EXを持つ味方ごとに2回まで(2026-10-04・ユーザー指示で1回から変更)。グランドスラム(B)と通常戦は今までどおり
const RAID_JACK_A_EX_MAX_USES = 2;
//   アシカは、レイドバトルもグランドスラムも3枚まで(2026-10-04・ユーザー指示)
const RAID_JACK_TEACHING_MAX = 3;
//   編成: 勇者モン1体 + 供モン最大3体
const RAID_JACK_ALLY_MAX = 3;
const RAID_JACK_EXTRA_COST_BEAT_P = 300;   // 2026-10-06・ユーザー指示で 100 から変更
const RAID_JACK_STORAGE_KEY = 'mh_raid_jack_v1';
// ぱんぷきん×ジャックのストーリー(台本は docs/spec/RAID_JACK_STORY.md、データは data/assistants.js の EVENT_REPLAYS)。
// 第1.5部=レイド開始 / 第2〜6部=段階(男爵〜大王)を倒したあと / 終章=期間終了後(大王まで倒せたかで2本)。
// 見たかどうかは、既存のイベント会話と同じ配列(rhythmEventStorySeen)へこの id を入れて持つ。新しい保存キーは作らない。
const RAID_JACK_STORY_START_ID = 'raid_jack_story_1b';
// 段階を倒したあとのストーリー。段階 a1(男爵)を倒すと第2部、a5(大王)を倒すと第6部
const RAID_JACK_STORY_AFTER_TIER = Object.freeze({
  a1: 'raid_jack_story_2', a2: 'raid_jack_story_3', a3: 'raid_jack_story_4', a4: 'raid_jack_story_5', a5: 'raid_jack_story_6',
});
const RAID_JACK_ENDING_CLEARED_ID = 'raid_jack_ending_cleared';
const RAID_JACK_ENDING_NOTCLEARED_ID = 'raid_jack_ending_notcleared';
const RAID_JACK_STORY_IDS = Object.freeze([
  RAID_JACK_STORY_START_ID, ...Object.values(RAID_JACK_STORY_AFTER_TIER), RAID_JACK_ENDING_CLEARED_ID, RAID_JACK_ENDING_NOTCLEARED_ID,
]);
// EVENT_REPLAYS の unlockedKey(例: raid_jack_story_2 → raidJackStory2Seen / raid_jack_ending_cleared → raidJackEndingClearedSeen)
const raidJackStoryUnlockKey = (id) => `${String(id).replace(/^raid_jack_/, 'raidJack_').replace(/_([a-z0-9])/g, (m, c) => c.toUpperCase()).replace(/^raidJack(\w)/, (m, c) => 'raidJack' + c.toUpperCase())}Seen`;
// イベント中のBGM(2026-10-04・ユーザー指示)。レイド画面・段階えらび・編成は、この曲に固定する(ジャック戦は 2026-10-05 から下の RAID_JACK_BATTLE_BGM_TRACK)。
// HOMEの曲は、ユーザーが自分で選んでいない(既定のまま)あいだだけ、期間中にこの曲へ替わる。終わると元に戻る
const RAID_JACK_BGM_TRACK = 'melo_crazy_party_night_full';   // Crazy Party Night ～ぱんぷきんの逆襲～ の全編版(2026-10-04・ユーザー指示「ハロウィンイベント関連はこの曲をデフォルトに」。1分34秒の版から替えた)
const RAID_JACK_BGM_STATES = Object.freeze(['RAID_JACK', 'RAID_JACK_PREP']);
// ジャックとの戦い(レイドバトルもグランドスラムも)だけは、ハロウィンの曲「Monster」の全編の版にする(2026-10-05・ユーザー指示
// 「フルはハロウィンイベント期間でのレイド戦用のデフォルト曲にして」。範囲は戦闘中だけ・ユーザー判断)。レイド画面・段階えらび・編成は上の曲のまま
const RAID_JACK_BATTLE_BGM_TRACK = 'melo_monster';
// 絵の大きさ合わせ(2026-10-04・ユーザー指示「本体を2枚目(両腕ポーズ)ぐらいのサイズ感に」)。
// 両腕ポーズの絵は腕が左右へ広がるので、同じ枠に収めると本体は幅の約49%。通常絵は本体が幅の約99%。
// ポーズ絵は枠いっぱい(1倍)、通常絵は半分(0.5倍)で描くと、切り替わっても本体の大きさがそろう。
const RAID_JACK_NORMAL_ART_SCALE = 0.5;
// 小さなぱんぷきん(顔アイコンの絵)の大きさ。ジャックの通常絵(0.5)より少し小さく描いて、「小さくなった」が分かるようにする
const RAID_JACK_PUMPKIN_ART_SCALE = 0.42;
// Aは、このターンになった時に、編成の全員の固有技が2段階ずつ・選んだアシカが1段階ずつ上がる(Bは成長しない)
const RAID_JACK_LEVEL_UP_TURNS = Object.freeze([3, 5, 8, 11]);
// 固有技は、このターンのたびに2段階ずつ上がる(3・5・8・11ターン目の4回で、最大の8段階までちょうど届く・2026-10-05・ユーザー指示)。
// アシカは同じターンに1段階ずつ上がるが、最大が2段階なので、3・5ターン目で最大になり、8・11ターン目は変わらない
const RAID_JACK_UNIQUE_LEVEL_STEP = 2;
const RAID_JACK_TEACHING_MAX_LEVEL = 2;
// レイドバトル(A)のターンごとの強化。2ターン目から、1ターン進むごとに味方全員の全ステータスが5%ずつ(掛け算で)上がり、
// ライフ・ガッツの自動回復の割合が1.5%ずつ上がる(ライフの初期値10%・ガッツはそれより5%低い)。
// 戦闘の中身(60-app.jsx の raidJackTurnGrowth)と、画面の「強化」の表示(71-screen-battle.jsx)が同じ数字を見る
const RAID_JACK_TURN_GROWTH = 1.05;
const RAID_JACK_TURN_REGEN_STEP = 0.015;
// turn ターン目にいるときの強化の状況。turn は 1 始まり。次の固有技・アシカの強化が無ければ nextLevelUpTurn は null
const raidJackGrowthAt = (turn) => {
  const t = Math.max(1, Math.floor(Number(turn) || 1));
  const steps = t - 1;
  const lifeRate = Math.round((0.1 + RAID_JACK_TURN_REGEN_STEP * steps) * 1000) / 10;
  const levelUps = RAID_JACK_LEVEL_UP_TURNS.filter((n) => n <= t).length;
  const next = RAID_JACK_LEVEL_UP_TURNS.find((n) => n > t);
  return {
    turn: t, steps,
    statPct: Math.round((Math.pow(RAID_JACK_TURN_GROWTH, steps) - 1) * 1000) / 10,   // ここまでの全ステータスの上がり(合計%)
    stepPct: Math.round((RAID_JACK_TURN_GROWTH - 1) * 1000) / 10,                      // 1ターンぶん(%)
    lifeRate, gutsRate: Math.round((lifeRate - 5) * 10) / 10,
    levelUps, levelUpMax: RAID_JACK_LEVEL_UP_TURNS.length,
    nextLevelUpTurn: next === undefined ? null : next,
    levelUpNow: RAID_JACK_LEVEL_UP_TURNS.includes(t),
    teachingUpNow: RAID_JACK_LEVEL_UP_TURNS.includes(t) && levelUps <= RAID_JACK_TEACHING_MAX_LEVEL,   // アシカも上がるターンか(最大に届いたあとは変わらない)
  };
};

// 技の種類(再生なし)。増やす順は既存の TACTICS_EXTRA_ACTION_ORDER に合わせ、
// 減らすときは攻撃力アップ(roar)から先に落とす。
const RAID_JACK_ACTION_IDS = Object.freeze(['rush', 'sweep', 'roar', 'pierce', 'allout']);
const RAID_JACK_SKILL_NAMES = Object.freeze({
  normal: 'カボチャ張り手',
  special: 'めいどのトリート',
  sweep: 'おばけキッス',
  rush: 'ジャックラッシュ',
  pierce: 'かぼちゃ延髄斬り',
  roar: 'ハロウィンナイト',
  allout: 'おばけパレード',
});

// atkPower を渡したときは、攻撃力だけこの倍率で決める(ライフは power のまま)。渡さなければ power と同じ(グランドスラム)。
// hpOverride を渡したときは、ライフをその数字にする(2026-10-05・ユーザーが段階ごとに決めた。倍率 power は hp ÷ (35,000×10) に合わせる)。
const raidJackTier = (id, name, power, actionCount, atkPower = power, hpOverride = null) => {
  const fixedHp = Number.isFinite(hpOverride) && hpOverride > 0 ? Math.round(hpOverride) : null;
  const p = fixedHp ? fixedHp / (RAID_JACK_BASE.hp * RAID_JACK_LIFE_MULTIPLIER) : power;
  return Object.freeze({
    id, name, power: p, actionCount, atkPower,
    hp: fixedHp || Math.round(RAID_JACK_BASE.hp * power * RAID_JACK_LIFE_MULTIPLIER),
    atk: Math.round(RAID_JACK_BASE.atk * atkPower),
  });
};
// レイドバトル(A)の攻撃力の倍率(2026-10-04・ユーザー指示)。通常バトルの難易度 Easy / Normal / Hard / Expert / Master の
// 攻撃倍率(DIFFICULTY_SETTINGS の power: 0.5 / 1.0 / 1.5 / 3.0 / 5.0)と同じにする。ライフは変えない。
// 2026-10-05・ユーザーが段階ごとに決め直した(Easy〜Master と同じではなくなった): 男爵 350 / 子爵 500 / 伯爵 600 / 公爵 800 / 大王 1,000。
// 攻撃力の数字そのものを正本にし、倍率は基礎攻撃力 700 で割って出す(RAID_JACK_BASE.atk を掛けると元の数字へ戻る)
const RAID_JACK_A_ATKS = Object.freeze([350, 500, 600, 800, 1000]);
const RAID_JACK_A_ATK_POWERS = Object.freeze(RAID_JACK_A_ATKS.map((atk) => atk / RAID_JACK_BASE.atk));

// A: ベースモン協力戦。段階ごとの共有HP。
// ライフ(2026-10-05・ユーザーが段階ごとに決めた): 男爵 1,750,000 / 子爵 3,200,000 / 伯爵 8,000,000 / 公爵 35,000,000 / 大王 80,000,000(2026-10-05 に伯爵・公爵・大王を何度か引き上げ、公爵・大王は最後に 3,500万・8,000万へ。男爵・子爵は開始済みなので変えない)
const RAID_JACK_A_TIERS = Object.freeze([
  raidJackTier('a1', 'ジャック男爵', 5.0, 3, RAID_JACK_A_ATK_POWERS[0], 1750000),    // 攻撃力 350
  raidJackTier('a2', 'ジャック子爵', 6.5, 4, RAID_JACK_A_ATK_POWERS[1], 3200000),    // 攻撃力 500
  raidJackTier('a3', 'ジャック伯爵', 8.0, 5, RAID_JACK_A_ATK_POWERS[2], 8000000),    // 攻撃力 600
  raidJackTier('a4', 'ジャック公爵', 10.0, 5, RAID_JACK_A_ATK_POWERS[3], 35000000),   // 攻撃力 800
  raidJackTier('a5', 'ジャック大王', 13.0, 5, RAID_JACK_A_ATK_POWERS[4], 80000000),   // 攻撃力 1,000
]);
// 大王を倒したあとの「ぱんぷきん」(2026-10-05・ユーザー指示)。大王を倒したら共有ライフは無限になり、敵は小さなぱんぷきんに替わる。
//   ・共有ライフは減らない。毎回ぜんかいのライフからはじめ、与えたダメージだけがスコア(累計)に足される
//   ・ライフは 4,550,000 の設定値(大王のライフとは連動しない。1戦で倒せるのはそこまで)/ 攻撃力は子爵と同じ / 技の名前は今までのまま(動きは絵に合わせる)
//   ・サーバーへ送る段階は大王(tier 5)のまま(表の制約が 1〜5 のため)。ID は a5 を引き継ぎ、raidJackPumpkin で見分ける
const RAID_JACK_PUMPKIN = raidJackTier('a6', 'ぱんぷきん', 13.0, 5, 1.0, 4550000);   // 攻撃力は 700(1.0倍・子爵を変えても連動しない・2026-10-05)/ ライフは 4,550,000(大王のライフを変えても連動しない・2026-10-05)
// ===== レイドバトルのモンヒロビート挑戦(2026-10-06・ユーザー指示。仕様の正本: docs/spec/RAID_JACK_RHYTHM_DAMAGE.md) =====
// レイドバトル(A)は、バトルのほかに「モンヒロビートを1曲遊んで、その結果をダメージに換える」挑み方ができる。
//   ・回数は、バトルと同じもの(side.used / extra)を使う。始めた時点で1回使い、途中でやめても戻らない
//   ・与えたダメージは、バトルと同じく共有ライフから引かれ、貢献ランキングに足される(kind:'a' の同じ表へ送る)
//   ・アシストモードで遊んだぶんはダメージにしない(ランキングと同じ扱い)
//   ・ダメージの換算は、ここの1か所だけ(下の式)。数字を変えたら、仕様書と tools/mode/raid-jack-check.js の期待値も直す
//
// ダメージ = floor( max(0, Σ(判定の数 × 判定の割合)) × 1000 × 難易度の補正 × (1 + 最大コンボ数 × 0.0005) )
//   ・判定の割合: ジャストマーベラス(MARVELOUS のうちズレ±20ms以内。result.precise)が最大基準 1.0。
//     MARVELOUS 0.95 / EXCELLENT 0.70 / GREAT 0.50 / GOOD 0.25 / BAD -0.15 / MISS -0.30(バッド以下はマイナス補正。合計は0で止まる)
//   ・基準 1000 = MASTER のジャスト1個。「ジャストマーベラス1000個で1,000,000」(最大コンボの補正はこの上に掛ける)
//   ・難易度の補正: MASTER を 1.0 として、低い難易度ほど大きく下げる(EASY 0.25 / NORMAL 0.40 / HARD 0.55 / EXPERT 0.75)
//   ・最大コンボの補正: コンボは割合ではなく**数そのもの**を使う。100コンボで +5%(1コンボあたり +0.05%)
//   ・スコアは使わない(判定の数・ジャストの数・最大コンボ数・難易度で決まる。ノーツの少ない曲は、同じ難易度でも少なくなる)
//   ・上限は、いまは設けない(2026-10-06「基準は一旦無視してジャスト1000で100万基準に」。30万の上限は一旦はずした)。
//     数字を見てから決め直す。決めたら RAID_JACK_RHYTHM_DAMAGE_LIMIT に数字を入れる(null = 上限なし。1回の送信の上限 1億 は別に効く)
const RAID_JACK_RHYTHM_JUDGMENT_RATES = Object.freeze({ JUST: 1.0, MARVELOUS: 0.95, EXCELLENT: 0.70, GREAT: 0.50, GOOD: 0.25, BAD: -0.15, MISS: -0.30 });
const RAID_JACK_RHYTHM_BASE = 1000;   // MASTER のジャスト1個
// HELL は 2026-10-17 に足した(それまでは表に無く、HELL で遊ぶとダメージが0だった)。はじめは MASTER と同じ 1.0。
// 2026-10-21 社長の決定で、レイドの曲えらびに HELL を出し、重みを 1.5 に上げた
const RAID_JACK_RHYTHM_DIFFICULTY_FACTORS = Object.freeze({ EASY: 0.25, NORMAL: 0.40, HARD: 0.55, EXPERT: 0.75, MASTER: 1.0, HELL: 1.5, SINGULARITY: 1.7 }); // SINGULARITY は 2026-12-22 社長の決定(表に無いとダメージが0になる)
const RAID_JACK_RHYTHM_COMBO_PER_COMBO = 0.0005;   // 1コンボあたりの上乗せ(100コンボで +5%)
// 達成の補正: ふつうの演奏は基準の0.35倍(半分からさらに30%下げた)。オールマーベラス=1.0(従来どおり)・オールエクセレント=0.9・フルコンボ=0.7(いずれも従来比)
const RAID_JACK_RHYTHM_ACHIEVE_FACTORS = Object.freeze({ NONE: 0.35, FULL_COMBO: 0.7, ALL_EXCELLENT: 0.9, ALL_MARVELOUS: 1.0 });
const RAID_JACK_RHYTHM_DAMAGE_LIMIT = null;   // null = 上限なし
const RAID_JACK_RHYTHM_SEND_MAX = 100000000;   // 1回の送信の上限(桁あふれを弾くだけ。ほかの挑み方と同じ)
// 判定1個あたりのダメージ(難易度ごと)= round(1000 × 難易度の補正) を基準に、判定の割合を掛けて四捨五入
const RAID_JACK_RHYTHM_DAMAGE_PER_JUDGMENT = Object.freeze(Object.fromEntries(Object.entries(RAID_JACK_RHYTHM_DIFFICULTY_FACTORS).map(([id, factor]) => {
  const base = Math.round(RAID_JACK_RHYTHM_BASE * factor);
  return [id, Object.freeze(Object.fromEntries(Object.entries(RAID_JACK_RHYTHM_JUDGMENT_RATES).map(([j, rate]) => [j, Math.round(base * rate)])))];
})));
// input = { judgments: { MARVELOUS: 数, EXCELLENT: 数, ... }, precise(MARVELOUS のうちジャストの数), maxCombo, difficultyId, assist }
const raidJackRhythmDamage = (input) => {
  const i = input && typeof input === 'object' ? input : {};
  if (i.assist === true) return 0;
  const table = RAID_JACK_RHYTHM_DAMAGE_PER_JUDGMENT[i.difficultyId];
  if (!table || !i.judgments || typeof i.judgments !== 'object') return 0;
  const num = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; };
  const marvelous = num(i.judgments.MARVELOUS);
  const just = Math.min(marvelous, num(i.precise));   // ジャストは MARVELOUS の中の数(多くても MARVELOUS の数まで)
  const counts = { JUST: just, MARVELOUS: marvelous - just, EXCELLENT: num(i.judgments.EXCELLENT), GREAT: num(i.judgments.GREAT), GOOD: num(i.judgments.GOOD), BAD: num(i.judgments.BAD), MISS: num(i.judgments.MISS) };
  let raw = 0;
  Object.keys(table).forEach((j) => { raw += counts[j] * table[j]; });
  if (raw <= 0) return 0;
  const combo = num(i.maxCombo);
  const F = RAID_JACK_RHYTHM_ACHIEVE_FACTORS;
    const achieve = i.allMarvelous === true ? F.ALL_MARVELOUS : i.allExcellent === true ? F.ALL_EXCELLENT : i.fullCombo === true ? F.FULL_COMBO : F.NONE;
    let damage = Math.floor(raw * (1 + combo * RAID_JACK_RHYTHM_COMBO_PER_COMBO) * achieve + 1e-9);
  if (Number.isFinite(RAID_JACK_RHYTHM_DAMAGE_LIMIT)) damage = Math.min(RAID_JACK_RHYTHM_DAMAGE_LIMIT, damage);
  return Math.max(0, Math.min(RAID_JACK_RHYTHM_SEND_MAX, damage));
};
// 演奏の結果(result・difficulty)から、ダメージを出す
const raidJackRhythmDamageOf = (result, difficulty) => {
  const r = result && typeof result === 'object' ? result : {};
  // 刻みの数え方(2026-10-17・社長の決定「レイドは係数そのままで、刻みも数える」): 取った刻みは JUST MARVELOUS、落とした刻みは MISS として判定の数へ足す。
  // 最大コンボはもともと刻み込み。刻みの無い記録(今までの数え方)はそのまま
  const tickJust = Math.max(0, Math.floor(Number(r.tickJust) || 0)), tickMiss = Math.max(0, Math.floor(Number(r.tickMiss) || 0));
  const judgments = (tickJust || tickMiss) && r.judgments && typeof r.judgments === 'object'
    ? { ...r.judgments, MARVELOUS: (Math.floor(Number(r.judgments.MARVELOUS) || 0)) + tickJust, MISS: (Math.floor(Number(r.judgments.MISS) || 0)) + tickMiss }
    : r.judgments;
  const precise = (Math.floor(Number(r.precise) || 0)) + tickJust;
  return raidJackRhythmDamage({ judgments, precise, maxCombo: r.maxCombo, difficultyId: difficulty && difficulty.id, assist: r.assist === true, fullCombo: r.fullCombo === true, allExcellent: r.allExcellent === true, allMarvelous: r.allMarvelous === true });
};

// 共有の合計から「大王が倒されたか」を見る(totals は sbFetchRaidJackTierTotals の返り値)。見るたびに数え直す
const raidJackBossDown = (totals) => !!totals && !!totals.a && !!totals.a[5]
  && (Number(totals.a[5].total) || 0) >= RAID_JACK_A_TIERS[RAID_JACK_A_TIERS.length - 1].hp;
// B: マスモンの累計ダメージ。5段階(ランキングは共有)。
const RAID_JACK_B_TIERS = Object.freeze([
  raidJackTier('b1', '初級ジャック', 0.2, 3),
  raidJackTier('b2', '中級ジャック', 2, 4),
  raidJackTier('b3', '上級ジャック', 10, 5),
  raidJackTier('b4', '超級ジャック', 40, 5),
  raidJackTier('b5', '極級ジャック', 100, 5),
]);

const raidJackTiers = (kind) => (kind === 'b' ? RAID_JACK_B_TIERS : RAID_JACK_A_TIERS);
const raidJackTierAt = (kind, index) => {
  const list = raidJackTiers(kind);
  const i = Number.isFinite(index) ? Math.floor(index) : 0;
  return list[Math.min(Math.max(i, 0), list.length - 1)];
};

// 期間。見るたびに数え直す(読み込み時に1回だけ決まる値にしない)。
const raidJackWindowAt = (nowMs) => {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const start = Date.parse(RAID_JACK_EVENT.startAt);
  const end = Date.parse(RAID_JACK_EVENT.endAt);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'before';
  if (now < start) return 'before';
  if (now >= end) return 'after';
  return 'open';
};

// 段階を倒したあと・期間が終わったあとに、みんなへ1回ずつ流すストーリーの候補(古い順)。
// totals は sbFetchRaidJackTierTotals の返り値({ a:{1:{total},...} })。取れていない(null)ときは段階の話を出さない。
// 段階を倒した = その段階の共有ライフ(hp)ぶん以上のダメージが集まった。
// 終章は期間が終わってから。大王(a5)まで倒せていれば「倒せた」、倒せていなければ「倒せなかった」。
// 見たかどうかの判定は呼ぶ側(まだ見ていない最初の1本を選ぶ)。読み込み時に決めず、見るたびに数え直す
const raidJackStoryCandidates = (totals, nowMs) => {
  const out = [];
  const a = totals && totals.a ? totals.a : null;
  const defeatedAt = (i) => !!a && !!a[i + 1] && (Number(a[i + 1].total) || 0) >= RAID_JACK_A_TIERS[i].hp;
  if (a) {
    RAID_JACK_A_TIERS.forEach((t, i) => { if (defeatedAt(i)) out.push(RAID_JACK_STORY_AFTER_TIER[t.id]); });
  }
  if (raidJackWindowAt(nowMs) === 'after' && a) {
    out.push(defeatedAt(RAID_JACK_A_TIERS.length - 1) ? RAID_JACK_ENDING_CLEARED_ID : RAID_JACK_ENDING_NOTCLEARED_ID);
  }
  return out.filter(Boolean);
};

// 終章を見終えた人へ、一度だけ流し直す(2026-11-01 社長「ハロウィン終了ストーリーにソラシドがいない」→ 足したら見た人にも1回だけ流す)。
//   流すのは前に見た方(倒せた/倒せなかった)。見た印(mh_rhythm_event_story_v1 の終章の id)と大王のフレームのギフトは触らない。
//   流し直したかは新しいキー mh_raid_jack_ending_replay_v1 に持つ(値は { at })。終章をはじめて見た人も、見終えたところで印を立てる(二度流さない)。
//   ★RAID_JACK_ENDING_REPLAY_READY が false のあいだは何もしない(ソラシドのセリフを入れた 2026-11-01 に true にした)
const RAID_JACK_ENDING_REPLAY_KEY = 'mh_raid_jack_ending_replay_v1';
const RAID_JACK_ENDING_REPLAY_READY = true;
// 流し直す終章の id。見た印の並びから、前に見た方を選ぶ(両方見ていれば倒せた方)。見ていなければ null(ふつうの流れで見る)
const raidJackEndingReplayIdFor = (seenStoryIds) => {
  const seen = Array.isArray(seenStoryIds) ? seenStoryIds : [];
  if (seen.includes(RAID_JACK_ENDING_CLEARED_ID)) return RAID_JACK_ENDING_CLEARED_ID;
  if (seen.includes(RAID_JACK_ENDING_NOTCLEARED_ID)) return RAID_JACK_ENDING_NOTCLEARED_ID;
  return null;
};

// 大王が倒されたのを見た印(2026-10-20)。フレーム「ハロウィン・恐」をマーケットで買えるようにする条件に使う。
// 倒されたことは取り消されないので、一度見たら持っておき、サーバーへ届かないときもそのまま使う。値は { at }
const RAID_JACK_BOSS_DOWN_KEY = 'mh_raid_jack_boss_down_v1';
// 大王まで倒せたときの終章を見た参加者へ、プロフィールフレーム「ハロウィン・妖」をギフトで1回だけ届ける(2026-10-20 社長の決定)。
// ★届けたかは新しいキー mh_raid_jack_frame_gift_v1 に持つ(ギフトの一覧は古いものから消えるので、それだけでは二重を防げない)。
// ★倒せなかったとき(終章が raid_jack_ending_notcleared)は届けない。期間が終わってから起動した参加者にも、終章を見たところで届く
const RAID_JACK_FRAME_GIFT_KEY = 'mh_raid_jack_frame_gift_v1';
const RAID_JACK_FRAME_GIFT_FRAME_ID = 'frame_halloween_pumpkin';
const raidJackFrameGift = () => ({
  id: `${RAID_JACK_EVENT.id}_frame_gift`,
  title: 'ハロウィン・ナイトのお礼',
  source: 'raidJack',
  rewards: [{ type: 'profileFrame', frameId: RAID_JACK_FRAME_GIFT_FRAME_ID, amount: 1 }],
});
// レイドに参加したか(この端末の記録で見る)。1回でも挑んだ日・グランドスラムの累計・倒した段階・受け取った報酬・送り待ちのどれかがあれば参加
const raidJackParticipated = (raw) => {
  const st = raidJackNormalizeState(raw);
  return !!(st.a.day || st.b.day || st.b.total > 0 || st.a.defeated.length || st.b.defeated.length || st.claimed.length || st.pending.length);
};

// 毎日4:00(JST)で回数が戻る。日付キー = 4時間引いたJSTの日付(jstDayKey4 と同じ。2026-11-07 に5:00からそろえた)
const raidJackDayKey = (nowMs) => {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  const jst = new Date(now + 9 * 3600 * 1000 - 4 * 3600 * 1000);
  return jst.toISOString().slice(0, 10);
};

// 保存データの正規化(新キーだけ。無い・壊れているときは既定値)
const raidJackDefaultState = () => ({
  a: { day: '', used: 0, extra: 0, defeated: [] },
  b: { day: '', used: 0, extra: 0, defeated: [], total: 0 },
  claimed: [],
  pending: [],
  repaired: false,   // デバッグで付いた「倒した」印をサーバーの記録と突き合わせて直したか(1回だけ・raidJackRepairState)
  giftsChecked: false,   // 倒していない段階の初討伐報酬(ギフト・受け取り済みの印)を取り下げたか(1回だけ・raidJackRevokeUnearned)
});
const raidJackNormalizeSide = (raw, withTotal) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {
    day: typeof src.day === 'string' ? src.day : '',
    used: Number.isFinite(src.used) && src.used >= 0 ? Math.floor(src.used) : 0,
    extra: Number.isFinite(src.extra) && src.extra >= 0 ? Math.floor(src.extra) : 0,
    defeated: Array.isArray(src.defeated) ? src.defeated.filter((v) => typeof v === 'string').slice(0, 16) : [],
  };
  if (withTotal) out.total = Number.isFinite(src.total) && src.total >= 0 ? Math.floor(src.total) : 0;
  return out;
};
// 送れなかった与ダメージ(再送待ち)。同じ hit_id で何度送っても二重に数えられない(サーバー側が1行にする)
const raidJackNormalizePending = (raw) => (Array.isArray(raw) ? raw : []).map((h) => {
  const x = h && typeof h === 'object' ? h : {};
  const tier = Number.isFinite(x.tier) ? Math.floor(x.tier) : 0;
  const damage = Number.isFinite(x.damage) ? Math.floor(x.damage) : -1;
  if (typeof x.hitId !== 'string' || !/^[0-9A-Za-z_-]{8,64}$/.test(x.hitId)) return null;
  if (x.kind !== 'a' && x.kind !== 'b') return null;
  if (tier < 1 || tier > 5 || damage < 0 || damage > 100000000) return null;
  return { hitId: x.hitId, kind: x.kind, tier, damage, defeated: x.defeated === true, source: (x.source === 'rhythm' || x.source === 'card') ? x.source : 'battle' };   // card はクリスマスのレイド(MFバトルカード)。ジャックは送らない
}).filter(Boolean).slice(0, 30);
const raidJackNormalizeState = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    a: raidJackNormalizeSide(src.a, false),
    b: raidJackNormalizeSide(src.b, true),
    claimed: Array.isArray(src.claimed) ? src.claimed.filter((v) => typeof v === 'string').slice(0, 64) : [],
    pending: raidJackNormalizePending(src.pending),
    repaired: src.repaired === true,
    giftsChecked: src.giftsChecked === true,
  };
};

// 今日の残りの無料回数(日が変わっていたら used は 0 扱い)。extra はビートPで買った分(その日のうち)。
const raidJackRemaining = (side, nowMs) => {
  const s = raidJackNormalizeSide(side, false);
  const today = raidJackDayKey(nowMs);
  const used = s.day === today ? s.used : 0;
  const extra = s.day === today ? s.extra : 0;
  return Math.max(0, RAID_JACK_FREE_PER_DAY + extra - used);
};

// 使った1回を戻した端末の記録を返す(曲を読めず、一度も始まらなかった挑戦だけ。39-raid-rhythm.jsx の raidRhythmGiveBack が1回だけ呼ぶ)。
// 戻すのは「使った日」の数だけ。日が替わっていたら、その日の数には触らない(もう新しい回数になっている)。戻せないときは null
const raidJackGiveBackState = (state, usedDay) => {
  const next = raidJackNormalizeState(state);
  if (!usedDay || next.a.day !== usedDay || next.a.used < 1) return null;
  next.a.used -= 1;
  return next;
};

// B: 前の段階を倒すと次が開く(初級は最初から)。A は共有HPが0になった段階までが開く。
const raidJackUnlockedCount = (kind, defeatedIds) => {
  const list = raidJackTiers(kind);
  const defeated = Array.isArray(defeatedIds) ? defeatedIds : [];
  let n = 1;
  for (let i = 0; i < list.length - 1; i += 1) {
    if (defeated.includes(list[i].id)) n = i + 2;
    else break;
  }
  return n;
};

// 戦闘に出すジャック本体。ライフ・攻撃は段階の値をそのまま使う(35,000×倍率×10 の端数ずれを避けるため上書きする)。
// 技の本数は actionCount で直接指定する(再生なし。3/4/5/5/5)。createBattleEnemy は 22-enemy-and-bond-entries.jsx
// opts.ev === 'xmas' のときはクリスマスのボス(段階は 35-raid-xmas.jsx・絵は RAID_XMAS_BOSS_IMG)。技の数字・本数・当たり方はジャックと同じ。
//   技の動きとエフェクトは raidXmas の印で 71-screen-battle.jsx の santa の組み合わせへ分かれる(tacticsEnemyMotionKey・r1126-075)
const raidJackMakeEnemy = (kind, tierIndex, mode, opts = {}) => {
  if (opts.ev === 'xmas') {
    const xt = raidXmasTierAt(kind, tierIndex);
    const base = createBattleEnemy(1, 'Normal', 'Jack', xt.power, 1, { mode, actionCount: xt.actionCount });
    if (!base) return null;
    const after = opts.pumpkin === true && kind === 'a' && tierIndex === RAID_XMAS_A_TIERS.length - 1;
    const t = after ? RAID_XMAS_AFTER_BOSS : xt;
    // 技の名前はサンタの物(35-raid-xmas.jsx の RAID_XMAS_SKILL_NAMES)。バトル中の見出し・ログ・敵の詳細はこの敵の normal / special / actions を読む
    const sn = RAID_XMAS_SKILL_NAMES;
    return { ...base, name: t.name, maxHp: t.hp, hp: t.hp, atk: t.atk, raidJackTier: xt.id, raidXmas: true, emoji: '🎅',
      normal: sn.normal, special: sn.special,
      actions: { ...(base.actions || {}), sweep: sn.sweep, rush: sn.rush, pierce: sn.pierce, roar: sn.roar, allout: sn.allout },
      // 最後の段階を倒したあと(after)は、正気に戻った普通のサンタの絵(ジャックのぱんぷきんと同じ形・社長決定 r1126-024)
      imgUrl: (after
        ? (typeof RAID_XMAS_SANTA_IMG !== 'undefined' ? RAID_XMAS_SANTA_IMG : base.imgUrl)
        : (typeof RAID_XMAS_BOSS_IMG !== 'undefined' ? RAID_XMAS_BOSS_IMG : base.imgUrl)), poseImgUrl: null };
  }
  const tier = raidJackTierAt(kind, tierIndex);
  const enemy = createBattleEnemy(1, 'Normal', 'Jack', tier.power, 1, { mode, actionCount: tier.actionCount });
  if (!enemy) return null;
  // 大王を倒したあとのレイドバトル(大王の段階だけ): 小さなぱんぷきん。絵は通常絵のみ(ポーズ絵なし)・動きは pumpkin
  if (opts.pumpkin === true && kind === 'a' && tierIndex === RAID_JACK_A_TIERS.length - 1) {
    const p = RAID_JACK_PUMPKIN;
    return { ...enemy, name: p.name, maxHp: p.hp, hp: p.hp, atk: p.atk, raidJackTier: tier.id, raidJackPumpkin: true,
      imgUrl: (typeof PUMPKIN_ICON_IMG !== 'undefined' ? PUMPKIN_ICON_IMG : enemy.imgUrl), poseImgUrl: null };
  }
  // 名前は段階の名前(ジャック男爵・初級ジャックなど)。バトル画面のボスバーやログにそのまま出る
  return { ...enemy, name: tier.name, maxHp: tier.hp, hp: tier.hp, atk: tier.atk, raidJackTier: tier.id };
};

// ===== 報酬の表(2026-10-04・ユーザーが1つずつ決めた。設計書「報酬の表」と同じ数字) =====
// 中身は 5 つ: diamond=ダイヤ / psyche=虹のプシュケー / crystal=魂格の結晶 / fruit=虹の超越の実 / proof=勇者の証。
// 勇者の証片・限定アイコン・称号は使わない。届け方はギフト(raidJackRewardGiftItems)。
// 配りすぎていないかは公開後に見て、表をここで直せる形にしてある(受け取り済みIDは数字に依らない)。
const raidJackReward = ({ diamond = 0, psyche = 0, crystal = 0, fruit = 0, proof = 0 } = {}) =>
  Object.freeze({ diamond, psyche, crystal, fruit, proof });
const RAID_JACK_REWARDS = Object.freeze({
  // A・Bそれぞれ、1回でも挑戦した全員へ1回
  participation: raidJackReward({ diamond: 30000, psyche: 50 }),
  // A 討伐: その段階が倒れたとき、その段階に1回でも与えた全員へ(男爵→大王)
  aClear: Object.freeze([
    raidJackReward({ diamond: 100000, psyche: 50 }),
    raidJackReward({ diamond: 200000, psyche: 60 }),
    raidJackReward({ diamond: 300000, psyche: 70 }),
    raidJackReward({ diamond: 400000, psyche: 80 }),
    raidJackReward({ diamond: 1000000, psyche: 100, proof: 5 }),
  ]),
  // A 順位: 段階ごとの貢献1〜5位(男爵〜公爵は倒れたとき・大王は期間終了のとき)
  aRank: Object.freeze([
    Object.freeze([
      raidJackReward({ diamond: 1000000, psyche: 3000, crystal: 3, fruit: 50 }),
      raidJackReward({ diamond: 800000, psyche: 2500, crystal: 2, fruit: 40 }),
      raidJackReward({ diamond: 600000, psyche: 2000, crystal: 2, fruit: 30 }),
      raidJackReward({ diamond: 400000, psyche: 1500, crystal: 1, fruit: 20 }),
      raidJackReward({ diamond: 200000, psyche: 1000, crystal: 1, fruit: 10 }),
    ]),
    Object.freeze([
      raidJackReward({ diamond: 2000000, psyche: 6000, crystal: 6, fruit: 100 }),
      raidJackReward({ diamond: 1600000, psyche: 5000, crystal: 4, fruit: 80 }),
      raidJackReward({ diamond: 1200000, psyche: 4000, crystal: 4, fruit: 60 }),
      raidJackReward({ diamond: 800000, psyche: 3000, crystal: 2, fruit: 40 }),
      raidJackReward({ diamond: 400000, psyche: 2000, crystal: 2, fruit: 20 }),
    ]),
    Object.freeze([
      raidJackReward({ diamond: 3000000, psyche: 8000, crystal: 8, fruit: 150, proof: 5 }),
      raidJackReward({ diamond: 2400000, psyche: 6500, crystal: 6, fruit: 120, proof: 4 }),
      raidJackReward({ diamond: 1800000, psyche: 5000, crystal: 5, fruit: 100, proof: 3 }),
      raidJackReward({ diamond: 1200000, psyche: 4000, crystal: 3, fruit: 80, proof: 2 }),
      raidJackReward({ diamond: 600000, psyche: 3000, crystal: 2, fruit: 60, proof: 1 }),
    ]),
    Object.freeze([
      raidJackReward({ diamond: 5000000, psyche: 12000, crystal: 12, fruit: 250, proof: 10 }),
      raidJackReward({ diamond: 4000000, psyche: 10000, crystal: 10, fruit: 200, proof: 8 }),
      raidJackReward({ diamond: 3000000, psyche: 8000, crystal: 8, fruit: 150, proof: 6 }),
      raidJackReward({ diamond: 2000000, psyche: 6000, crystal: 6, fruit: 100, proof: 4 }),
      raidJackReward({ diamond: 1000000, psyche: 4000, crystal: 4, fruit: 50, proof: 2 }),
    ]),
    Object.freeze([
      raidJackReward({ diamond: 6000000, psyche: 14000, crystal: 15, fruit: 300, proof: 15 }),
      raidJackReward({ diamond: 5000000, psyche: 12000, crystal: 12, fruit: 250, proof: 12 }),
      raidJackReward({ diamond: 4000000, psyche: 10000, crystal: 10, fruit: 200, proof: 9 }),
      raidJackReward({ diamond: 3000000, psyche: 8000, crystal: 8, fruit: 150, proof: 6 }),
      raidJackReward({ diamond: 2000000, psyche: 6000, crystal: 6, fruit: 100, proof: 3 }),
    ]),
  ]),
  // B 討伐: 各難易度を初めて倒したとき1回(初級→極級)
  bClear: Object.freeze([
    raidJackReward({ diamond: 1000000, psyche: 5000, crystal: 1, fruit: 20 }),
    raidJackReward({ diamond: 2000000, psyche: 7000, crystal: 2, fruit: 40, proof: 5 }),
    raidJackReward({ diamond: 3000000, psyche: 9000, crystal: 3, fruit: 60, proof: 10 }),
    raidJackReward({ diamond: 4000000, psyche: 11000, crystal: 4, fruit: 80, proof: 15 }),
    raidJackReward({ diamond: 5000000, psyche: 13000, crystal: 5, fruit: 100, proof: 20 }),
  ]),
  // B 順位: 期間中の累計ダメージ(5難易度の合算)の最終1〜5位。期間終了のときに確定
  bFinal: Object.freeze([
    raidJackReward({ crystal: 25, fruit: 100, proof: 10 }),
    raidJackReward({ crystal: 20, fruit: 90, proof: 8 }),
    raidJackReward({ crystal: 15, fruit: 80, proof: 6 }),
    raidJackReward({ crystal: 10, fruit: 70, proof: 4 }),
    raidJackReward({ crystal: 5, fruit: 60, proof: 2 }),
  ]),
});
const RAID_JACK_REWARD_RANKS = 5;

// 報酬1つぶんの中身を、表示用の行にする(ダイヤ・プシュケー・結晶・虹の超越の実・勇者の証。0は出さない)
const raidJackRewardParts = (reward) => {
  const r = reward && typeof reward === 'object' ? reward : {};
  const defs = [
    ['diamond', '💎', 'ダイヤ'],
    ['psyche', '💗', '虹のプシュケー'],
    ['crystal', '🔮', '魂格の結晶'],
    ['fruit', '🌈', '虹の超越の実'],
    ['proof', '🏅', '勇者の証'],
  ];
  return defs.map(([key, emoji, label]) => ({ key, emoji, label, amount: Math.max(0, Math.floor(Number(r[key]) || 0)) })).filter((p) => p.amount > 0);
};
const raidJackRewardText = (reward) => raidJackRewardParts(reward).map((p) => `${p.emoji} ${p.label}×${p.amount.toLocaleString()}`).join(' ／ ');
// ギフト1件ぶんの中身(既存の diamond / rainbowPsyche と、アイテムidそのままの gameItem)
const raidJackRewardGiftItems = (reward) => {
  const r = reward && typeof reward === 'object' ? reward : {};
  const out = [];
  const add = (item) => { if (item.amount > 0) out.push(item); };
  add({ type: 'diamond', amount: Math.max(0, Math.floor(Number(r.diamond) || 0)) });
  add({ type: 'rainbowPsyche', amount: Math.max(0, Math.floor(Number(r.psyche) || 0)) });
  add({ type: 'gameItem', itemId: SOUL_CRYSTAL_ITEM_ID, amount: Math.max(0, Math.floor(Number(r.crystal) || 0)) });
  add({ type: 'gameItem', itemId: RAINBOW_TRANSCEND_FRUIT_ITEM_ID, amount: Math.max(0, Math.floor(Number(r.fruit) || 0)) });
  add({ type: 'gameItem', itemId: HERO_PROOF_ITEM_ID, amount: Math.max(0, Math.floor(Number(r.proof) || 0)) });
  return out;
};
// 受け取り済みの印(mh_raid_jack_v1 の claimed)に入れるid。1つの報酬に1つ。数字を変えても変わらない
const raidJackClaimId = (kind, tierIndex, rank) => {
  const n = Math.floor(Number(tierIndex)) + 1;
  if (kind === 'part_a' || kind === 'part_b') return kind;
  if (kind === 'final_b') return 'final_b';
  return `${kind}${n}`;   // clear_a1 / rank_a1 / clear_b1
};
// 受け取り済みの印のうち、「順位に入っていなかった」ことを覚えておく印(毎回サーバーへ問い合わせ直さないため)
const raidJackNoneId = (id) => `${id}_none`;
// 順位の報酬は、何位でギフトに届いたかも印に残す(報酬一覧で、その順位の行に印を付けるため。2026-10-05・ユーザー指摘「貢献順位のバッジが表示ミス?」)。
// 順位ごとの行に印を付けるには、届けた順位が要る。これが無い古い印(rank_a1 だけ)は、行ではなく段階の下の一言で伝える
const raidJackPlaceId = (rankId, place) => `${rankId}_p${Math.max(1, Math.floor(Number(place)) || 1)}`;
// 1つの報酬の題名(ギフトの見出し)
const raidJackRewardTitle = (kind, tierIndex, rank) => {
  const aName = RAID_JACK_A_TIERS[Math.min(Math.max(tierIndex || 0, 0), 4)].name;
  const bName = RAID_JACK_B_TIERS[Math.min(Math.max(tierIndex || 0, 0), 4)].name;
  if (kind === 'part_a') return 'ジャック レイドバトル 参加賞';
  if (kind === 'part_b') return 'ジャック グランドスラム 参加賞';
  if (kind === 'clear_a') return `${aName} 討伐報酬`;
  if (kind === 'rank_a') return `${aName} 貢献${rank}位の報酬`;
  if (kind === 'clear_b') return `${bName} 初討伐報酬`;
  return `グランドスラム 累計ダメージ${rank}位の報酬`;
};

// ===== ジャック戦を遊んだぶんを、クイック周回の報酬にする(2026-10-05・ユーザー指示) =====
// プロモードのランぶんと同じ立て付け(docs/spec/QUICK_RHYTHM_LINK.md §13): 終わったときに「クイック何周ぶんか」を数えて、
// その報酬(経験値・ダイヤなど)だけを配る。裏で2つ目のバトルを動かすのではない。与ダメージの記録(共有ライフ・ランキング)は一切動かさない。
// ジャック戦にはWAVEがないので、プロの「進んだWAVE数」の代わりに「使ったターン数」で決める。
//   周回数 = 使ったターン数 × 2(20ターン使い切れば40周ぶん。レイドバトルもグランドスラムも同じ式で、段階による違いは無い)
//   全滅・リタイアも、使ったターン数ぶんだけ入る。1ターンも使っていなければ0。
const RAID_JACK_QUICK_LOOPS_PER_TURN = 2;
const raidJackQuickLoops = (turnsUsed) => {
  const turns = Math.max(0, Math.min(RAID_JACK_TURNS, Math.trunc(Number(turnsUsed) || 0)));
  return turns * RAID_JACK_QUICK_LOOPS_PER_TURN;
};
