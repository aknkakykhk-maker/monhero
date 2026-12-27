// ===== 相棒(モンヒロビートのマルチに呼べる、自分のマスモン)の計算 =====
// 仕様の正本: docs/spec/RHYTHM_BUDDY.md(2026-10-07・ユーザーと決めた)
// ここは保存も画面も持たない純粋な計算だけ。保存と画面は 77-screen-rhythm-multi.jsx。
//
// ・育ち具合はマスモン1体ごと(id ごと)。一度でも相棒として呼んだ子だけが持つ。マスモン本体の保存には触れない
// ・Lv(経験値)・曲のなじみ・難易度の熟練・性格(Lv.30で決まる)・その日の調子(朝4:00で変わる)
// ・演奏はしない。曲・難易度・育ち具合から、それらしい判定の数とスコアを作る

// 新しい保存キー(既存のキーは触らない)。中身は rhythmBuddyNormalize を必ず通す
const RHYTHM_BUDDY_KEY = 'mh_rhythm_buddy_v1';
// セッション券のアイテムid(data/breeder.js の一覧と同じ。所持数は mh_owned_items)
const RHYTHM_BUDDY_TICKET_ITEM_ID = 'session_ticket';
// 「マスモンを呼べるようになった」の一度きりの案内を見たか(新しい保存キー)
const RHYTHM_BUDDY_SEEN_KEY = 'mh_rhythm_buddy_seen_v1';
// 「マスモンランキングができた」「マスモンが話しかけてくる」の一度きりの案内(2026-10-08。新しい保存キー。値は true だけ)
const RHYTHM_BUDDY_RANK_SEEN_KEY = 'mh_rhythm_buddy_rank_seen_v1';
const RHYTHM_BUDDY_TALK_SEEN_KEY = 'mh_rhythm_buddy_talk_seen_v1';
// マスモン全体で1日に無料で呼べる回数(朝4:00で戻る)
const RHYTHM_BUDDY_FREE_PER_DAY = 3;
// 2026-10-07・ユーザー指示「レベルは100まで引き上げてもいい」
const RHYTHM_BUDDY_LEVEL_MAX = 100;
// 性格が決まるLv(育て方が見えるだけ一緒に遊んでから。2026-10-07 に 50 から 30 へ)
const RHYTHM_BUDDY_TRAIT_LEVEL = 30;
// 1体が覚えておく曲の数(なじみ)。超えたら回数の少ない曲から忘れる。
// 曲の数より大きくする(80 のときは115曲を順に遊ぶと、覚えた曲から忘れて「なじみ」が育たなかった・2026-12-22)
const RHYTHM_BUDDY_SONG_KEEP = 300;
// HELL は 2026-10-12 社長の決定で相棒にも入れる(保存の形は項目が1つ増えるだけ。既存の5難易度の値は変えない)。
// 画面とランキングへ出すのは公開の印が真のときだけ(rhythmBuddyShownDiffIds)
const RHYTHM_BUDDY_DIFF_IDS = Object.freeze(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL']);
// SINGULARITY は HELL と同じ譜面なので、相棒の上手さ・慣れ・記録は HELL として数える(2026-12-22)。前の版の記録と混ざらないよう、難易度の名前は増やさない
const rhythmBuddyDiffOf = (id) => (typeof rhythmChartDifficultyId === 'function' ? rhythmChartDifficultyId(id) : id);
const rhythmBuddyShownDiffIds = () => ((typeof rhythmHellReleased === 'function' && rhythmHellReleased())
  ? RHYTHM_BUDDY_DIFF_IDS : RHYTHM_BUDDY_DIFF_IDS.filter((id) => id !== 'HELL'));
// 相棒が取ったスコアを覚えておく回数(伸びのグラフ)
const RHYTHM_BUDDY_RECENT_KEEP = 30;
// 長い曲(のんびり屋が育つ・強い)のしきい
const RHYTHM_BUDDY_LONG_SONG_MS = 150000;

// 性格。上限は上げず、得意・不得意の形だけを変える
// 2026-10-07 ユーザー指示「性格一覧に各効果を設定して」で9つにした(はじめは4つ)。
// how … なりやすい育て方(画面に出す)
const RHYTHM_BUDDY_TRAITS = Object.freeze([
  Object.freeze({ id: 'jester', label: 'ひょうきん', note: '当たり外れが大きい。たまに大きく当てるが、たまに大きく外す', how: 'EXPERT・MASTERをよく遊ぶ' }),
  Object.freeze({ id: 'brave', label: '勇敢', note: '難しい譜面に強い(叩けるLv.を超えても落ちにくい)', how: '自分より難しい譜面によく挑む' }),
  Object.freeze({ id: 'clingy', label: '甘えん坊', note: '毎日呼ぶとご機嫌になりやすい。何日もあくと、すねて不機嫌になりやすい', how: '毎日続けて呼ぶ' }),
  Object.freeze({ id: 'smart', label: 'インテリ', note: '曲の得意が早くたまる', how: 'いろいろな曲を遊ぶ' }),
  Object.freeze({ id: 'serious', label: '真面目', note: 'ブレが小さく、調子の影響を受けにくい', how: 'EASY〜HARDをよく遊ぶ' }),
  Object.freeze({ id: 'proud', label: 'プライドが高い', note: '部屋に人が多いほど張り切って上手になる', how: '人の多い部屋でよく遊ぶ' }),
  Object.freeze({ id: 'worrier', label: '心配性', note: '大きなミスが少なく、コンボが切れにくい。最高判定はやや少ない', how: '調子の悪い日にもよく遊ぶ' }),
  Object.freeze({ id: 'stubborn', label: '頑固', note: 'よく遊ぶ難易度ではとても強いが、慣れていない難易度ではかなり落ちる', how: '同じ難易度ばかり遊ぶ' }),
  Object.freeze({ id: 'easygoing', label: 'のんびり屋', note: '長い曲に強いが、ノーツが詰まった譜面は苦手', how: '長い曲をよく遊ぶ' }),
  // 2026-11-06 社長「性格のバリエーションや決まり方を増やしたい」で10個足した(A 生まれつき+B Lv.10の芽+C 性格のたね)。
  // 上の9つで性格が決まっている子は、遊び方の見直しでは上の9つの中でしか変わらない(pool 'v1')。新しい10個になれるのは、
  // これから決まる子(pool 'v2')と、性格のたねを使った子だけ(既存の子の性格を急に書き換えない)
  Object.freeze({ id: 'fiery', label: '熱血', note: 'その日たくさん遊ぶほど燃えて上手くなる(その日の5曲目から)', how: '1日にたくさん続けて遊ぶ', v2: true }),
  Object.freeze({ id: 'cool', label: 'クール', note: 'ブレが小さく、ノーツが詰まった譜面に強い', how: '高いスコア(満点の9割以上)をよく出す', v2: true }),
  Object.freeze({ id: 'fickle', label: '気まぐれ', note: '日によって得意な難易度と苦手な難易度が入れかわる', how: '毎回ちがう難易度を遊ぶ', v2: true }),
  Object.freeze({ id: 'mellow', label: 'おっとり', note: '無理なく叩ける譜面では安定して強いが、難しすぎる譜面は少し苦手', how: '自分より易しい譜面をよく遊ぶ', v2: true }),
  Object.freeze({ id: 'hasty', label: 'せっかち', note: '短い曲に強いが、長い曲は少し苦手', how: '短い曲(2分未満)をよく遊ぶ', v2: true }),
  Object.freeze({ id: 'competitive', label: '負けず嫌い', note: '前の回(同じ曲・同じ難易度)がいまいちだと、次は燃えて上手くなる', how: '同じ曲を続けてもう1度遊ぶ', v2: true }),
  Object.freeze({ id: 'showoff', label: 'お調子者', note: '調子の良い日はさらに上手、悪い日はさらに下手(調子の波が大きい)', how: '調子の良い日によく遊ぶ', v2: true }),
  Object.freeze({ id: 'shy', label: '人見知り', note: '人の少ない部屋で強く、人が多いと少し落ちる', how: 'ひとり(ほかに人のいない部屋)でよく遊ぶ', v2: true }),
  Object.freeze({ id: 'hardworker', label: '努力家', note: '同じ曲を遊ぶほど、曲の得意がより深くたまる', how: '同じ曲をくり返し遊ぶ', v2: true }),
  Object.freeze({ id: 'romantic', label: 'ロマンチスト', note: '夜(22:00〜朝5:00)に強いが、昼は少し落ちる', how: '夜によく遊ぶ', v2: true }),
]);
const RHYTHM_BUDDY_TRAIT_IDS = Object.freeze(RHYTHM_BUDDY_TRAITS.map((t) => t.id));
// はじめの9つ(この中で決まっていた子は、見直しでもこの中でだけ変わる)
const RHYTHM_BUDDY_TRAIT_IDS_V1 = Object.freeze(RHYTHM_BUDDY_TRAITS.filter((t) => !t.v2).map((t) => t.id));
// 性格の芽が出るLv(2026-11-06 社長の決定 B)。Lv.30 までは遊び方で入れかわる
const RHYTHM_BUDDY_SPROUT_LEVEL = 10;
// 短い曲(せっかちが育つ・強い)のしきい
const RHYTHM_BUDDY_SHORT_SONG_MS = 120000;
// 性格のたね(2026-11-06 社長の決定 C)。使うと、性格を全部の中から選び直せる。選んだ性格は遊び方で変わらない
const RHYTHM_BUDDY_TRAIT_SEED_ITEM_ID = 'buddy_trait_seed';
// はじめの4つで決まっていた子の性格は、読み込むときに置き換える(保存データを壊さない)
const RHYTHM_BUDDY_OLD_TRAITS = Object.freeze({ steady: 'serious', burst: 'jester', stamina: 'easygoing', artisan: 'smart' });

// その日の調子。weight は出やすさ(%)、acc は判定の良さへの足し引き、spread はブレの倍率
const RHYTHM_BUDDY_MOODS = Object.freeze([
  Object.freeze({ id: 'great', label: '超ご機嫌', icon: '😆', weight: 10, acc: 0.06, spread: 0.7, exp: 1.3 }),
  Object.freeze({ id: 'good', label: 'ご機嫌', icon: '😊', weight: 25, acc: 0.03, spread: 0.9, exp: 1.15 }),
  Object.freeze({ id: 'normal', label: '普通', icon: '🙂', weight: 35, acc: 0, spread: 1, exp: 1 }),
  Object.freeze({ id: 'bad', label: '不機嫌', icon: '😒', weight: 20, acc: -0.03, spread: 1.1, exp: 0.85 }),
  Object.freeze({ id: 'awful', label: '超不機嫌', icon: '😠', weight: 10, acc: -0.06, spread: 1.35, exp: 0.7 }),
]);
// 前の日に一緒に遊んでいると、不機嫌・超不機嫌が出にくい(減ったぶんは「普通」へ)
const RHYTHM_BUDDY_MOOD_KEPT_WEIGHTS = Object.freeze({ great: 10, good: 25, normal: 47, bad: 13, awful: 5 });
// 甘えん坊は、前の日にも遊んでいるとご機嫌になりやすく、3日以上あくと不機嫌になりやすい
const RHYTHM_BUDDY_MOOD_CLINGY_KEPT_WEIGHTS = Object.freeze({ great: 22, good: 35, normal: 33, bad: 7, awful: 3 });
const RHYTHM_BUDDY_MOOD_CLINGY_SULK_WEIGHTS = Object.freeze({ great: 5, good: 15, normal: 30, bad: 30, awful: 20 });

const rhythmBuddyInt = (v, max = 1e9) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};
const rhythmBuddyStr = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, '').slice(0, max);

// 朝4:00(JST)で区切った日付キー(jstDayKey4 と同じ。2026-11-07 に5:00からそろえた)
const rhythmBuddyDayKey = (nowMs) => {
  const now = Number.isFinite(nowMs) ? nowMs : 0;
  return new Date(now + 9 * 3600 * 1000 - 4 * 3600 * 1000).toISOString().slice(0, 10);
};
const rhythmBuddyPrevDayKey = (dayKey) => {
  const t = Date.parse(`${dayKey}T00:00:00Z`);
  return Number.isFinite(t) ? new Date(t - 86400000).toISOString().slice(0, 10) : '';
};

// ---- 保存の形 ----
// { day, used, mons: { [masuId]: { exp, lives, songs:{songId:回数}, diffs:{EASY:回数…}, best:{EASY:{score,songId}…}, longLives, trait, traitAt, lastRound, lastDay, firstAt } } }
const rhythmBuddyNormalizeMon = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const songs = {};
  if (o.songs && typeof o.songs === 'object' && !Array.isArray(o.songs)) {
    Object.keys(o.songs).slice(0, RHYTHM_BUDDY_SONG_KEEP * 2).forEach((id) => {
      const key = rhythmBuddyStr(id, 60);
      const n = rhythmBuddyInt(o.songs[id], 100000);
      if (key && n > 0) songs[key] = n;
    });
  }
  const diffs = {};
  RHYTHM_BUDDY_DIFF_IDS.forEach((id) => { diffs[id] = rhythmBuddyInt(o.diffs && o.diffs[id], 1e6); });
  // 難易度ごとの最高スコア(2026-10-07 追加。ランキング用)。{ EASY:{ score, songId }… }。
  // 無い人は、残っている最近のスコアから拾い直す(最近のスコアは30件までなので、それより前の最高は拾えない)
  const recent = (Array.isArray(o.recent) ? o.recent : []).filter((x) => x && typeof x === 'object').slice(0, RHYTHM_BUDDY_RECENT_KEEP).map((x) => ({
    at: rhythmBuddyInt(x.at, 9e15), songId: rhythmBuddyStr(x.songId, 60),
    diffId: RHYTHM_BUDDY_DIFF_IDS.includes(x.diffId) ? x.diffId : '',
    score: rhythmBuddyInt(x.score, 1e7), max: Math.max(1, rhythmBuddyInt(x.max, 1e7)),
  })).filter((x) => x.score <= x.max);
  const best = {};
  const takeBest = (diffId, score, songId) => {
    if (!RHYTHM_BUDDY_DIFF_IDS.includes(diffId) || !(score > 0)) return;
    if (!best[diffId] || score > best[diffId].score) best[diffId] = { score, songId: rhythmBuddyStr(songId, 60) };
  };
  if (o.best && typeof o.best === 'object' && !Array.isArray(o.best)) {
    RHYTHM_BUDDY_DIFF_IDS.forEach((id) => { const b = o.best[id]; if (b && typeof b === 'object') takeBest(id, rhythmBuddyInt(b.score, 1e7), b.songId); });
  }
  recent.forEach((x) => takeBest(x.diffId, x.score, x.songId));
  return {
    exp: rhythmBuddyInt(o.exp),
    lives: rhythmBuddyInt(o.lives),
    songs,
    diffs,
    best,
    longLives: rhythmBuddyInt(o.longLives),
    trait: RHYTHM_BUDDY_TRAIT_IDS.includes(o.trait) ? o.trait : (RHYTHM_BUDDY_OLD_TRAITS[o.trait] || ''),
    // 性格を決めるための記録(2026-10-07 追加。無ければ0)
    hardLives: rhythmBuddyInt(o.hardLives), crowdLives: rhythmBuddyInt(o.crowdLives), badMoodLives: rhythmBuddyInt(o.badMoodLives),
    streakDays: rhythmBuddyInt(o.streakDays, 9999), bestStreakDays: rhythmBuddyInt(o.bestStreakDays, 9999),
    traitAt: rhythmBuddyInt(o.traitAt),
    // 2026-11-06 追加(無い古い子は既定値)。pool: 性格がこの更新より前に決まっていた子は 'v1'(はじめの9つの中でだけ見直す)。
    // 決まっていない子・この更新のあとで決まった子は 'v2'。traitLock: 性格のたねで選んだ(遊び方の見直しで変えない)
    pool: o.pool === 'v2' ? 'v2' : o.pool === 'v1' ? 'v1' : (RHYTHM_BUDDY_TRAIT_IDS.includes(o.trait) || RHYTHM_BUDDY_OLD_TRAITS[o.trait]) ? 'v1' : 'v2',
    traitLock: o.traitLock === true && RHYTHM_BUDDY_TRAIT_IDS.includes(o.trait),
    // 生まれつきのなりやすい性格(はじめて一緒に遊んだときに1回だけ決めて覚える。種類のなりやすさ+運)
    born: RHYTHM_BUDDY_TRAIT_IDS.includes(o.born) ? o.born : '',
    // 新しい性格を決めるための記録(無ければ0)。dayLives はその日(lastDay)に遊んだ数
    dayLives: rhythmBuddyInt(o.dayLives, 9999), marathonLives: rhythmBuddyInt(o.marathonLives), highLives: rhythmBuddyInt(o.highLives),
    switchLives: rhythmBuddyInt(o.switchLives), easyLives: rhythmBuddyInt(o.easyLives), shortLives: rhythmBuddyInt(o.shortLives),
    retryLives: rhythmBuddyInt(o.retryLives), goodMoodLives: rhythmBuddyInt(o.goodMoodLives), soloLives: rhythmBuddyInt(o.soloLives),
    nightLives: rhythmBuddyInt(o.nightLives),
    // 前の回に遊んだ曲・難易度(負けず嫌い・気まぐれを決める。スコアが残らない回もあるので、最近のスコアとは別に覚える)
    lastSong: rhythmBuddyStr(o.lastSong, 60), lastDiff: RHYTHM_BUDDY_DIFF_IDS.includes(o.lastDiff) ? o.lastDiff : '',
    lastRound: rhythmBuddyStr(o.lastRound, 40),
    lastDay: rhythmBuddyStr(o.lastDay, 10),
    // lastDay の1つ前に遊んだ日(2026-12-22 追加・無ければ空)。今日もう遊んだ子の調子を、遊ぶ前と同じに決めるため
    prevDay: rhythmBuddyStr(o.prevDay, 10),
    firstAt: rhythmBuddyInt(o.firstAt, 9e15),
    // 最近のスコア(新しい順・2026-10-07 追加)。無い・壊れているときは空
    recent,
  };
};
// ---- 呼んだ1回ごとの控え(2026-10-09・ユーザー指示「曲を演奏しなかったらチケットや無料分を消費しない」→「1曲も始まらなければ返す」) ----
// calls: [{ id, masuId, paid:'free'|'ticket', day(払った日), at, load(呼んだときの起動), started }]。既存の保存(mh_rhythm_buddy_v1)へ項目を足す形(CLAUDE.md ⑦)。
// 部屋を出たとき(呼んだ人が抜けた・部屋が解散した)、1曲も始まっていなければ払ったものを返し、控えを消す。始まっていれば消すだけ。
// 控えを消すのと無料1回を返すのを同じ書き込みでするので、二重に返らない。アプリを閉じて残った控え(ほかの起動のもの)は、次に開いたとき一度だけ返す。
// 無料1回は、払った日と同じ日のときだけ返す(朝4:00を過ぎたら無料回数はもう戻っているので、返すと増えすぎる)
const RHYTHM_BUDDY_CALLS_KEEP = 40;
const rhythmBuddyNormalizeCalls = (raw) => (Array.isArray(raw) ? raw : [])
  .filter((x) => x && typeof x === 'object' && !Array.isArray(x))
  .slice(-RHYTHM_BUDDY_CALLS_KEEP)
  .map((x) => ({
    id: rhythmBuddyStr(x.id, 40), masuId: rhythmBuddyStr(x.masuId, 80),
    paid: x.paid === 'ticket' ? 'ticket' : x.paid === 'free' ? 'free' : '',
    day: rhythmBuddyStr(x.day, 10), at: rhythmBuddyInt(x.at, 9e15), load: rhythmBuddyStr(x.load, 40), started: x.started === true,
    // 2026-11-07 助手とのセッションで足した項目。無い控え(それより前のもの)はマスモンとして読む(⑦)
    kind: x.kind === 'assistant' ? 'assistant' : 'masu',
    assistantId: x.kind === 'assistant' ? rhythmBuddyStr(x.assistantId, 20) : '',
  }))
  .filter((x) => x.id && x.paid);
const rhythmBuddyNormalize = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const mons = {};
  if (o.mons && typeof o.mons === 'object' && !Array.isArray(o.mons)) {
    Object.keys(o.mons).slice(0, 2000).forEach((id) => {
      const key = rhythmBuddyStr(id, 80);
      if (key) mons[key] = rhythmBuddyNormalizeMon(o.mons[id]);
    });
  }
  return { day: rhythmBuddyStr(o.day, 10), used: rhythmBuddyInt(o.used, 99), mons, calls: rhythmBuddyNormalizeCalls(o.calls) };
};

// ---- 1日の回数 ----
const rhythmBuddyFreeLeft = (state, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  const used = st.day === dayKey ? st.used : 0;
  return Math.max(0, RHYTHM_BUDDY_FREE_PER_DAY - used);
};
// 無料ぶんを1回使う。残っていなければ null(呼ぶ側がセッション券を使う)
const rhythmBuddyUseFree = (state, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  if (rhythmBuddyFreeLeft(st, dayKey) <= 0) return null;
  const used = st.day === dayKey ? st.used : 0;
  return { ...st, day: dayKey, used: used + 1 };
};

// 使った無料ぶんを1回返す(人が来て、呼んだマスモンが席をゆずったとき)。同じ日のときだけ
const rhythmBuddyRefundFree = (state, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  if (st.day !== dayKey || st.used <= 0) return null;
  return { ...st, used: st.used - 1 };
};

// 呼んだ1回を控えに足す。call = { id, masuId, paid, day, at, load }
const rhythmBuddyAddCall = (state, call) => {
  const st = rhythmBuddyNormalize(state);
  const [c] = rhythmBuddyNormalizeCalls([{ ...call, started: false }]);
  if (!c || st.calls.some((x) => x.id === c.id)) return null;
  return { ...st, calls: [...st.calls, c] };
};
// 無料1回を使って、同じ書き込みで控えも足す(途中で閉じても、使ったのに控えが無い、にならない)
const rhythmBuddyUseFreeWithCall = (state, dayKey, call) => {
  const used = rhythmBuddyUseFree(state, dayKey);
  return used ? rhythmBuddyAddCall(used, { ...call, paid: 'free', day: dayKey }) : null;
};
// 1曲始まった(その1回は使った扱い)。控えは部屋を出るまで残す(席をゆずったときに返すため)
const rhythmBuddyMarkStarted = (state, callId) => {
  const st = rhythmBuddyNormalize(state);
  if (!st.calls.some((x) => x.id === callId && !x.started)) return null;
  return { ...st, calls: st.calls.map((x) => (x.id === callId ? { ...x, started: true } : x)) };
};
// 「始まった」の印を外す(席をゆずった分を、まだ返せていないとき)
const rhythmBuddyUnmarkStarted = (state, callId) => {
  const st = rhythmBuddyNormalize(state);
  if (!st.calls.some((x) => x.id === callId && x.started)) return null;
  return { ...st, calls: st.calls.map((x) => (x.id === callId ? { ...x, started: false } : x)) };
};
// 控えを1つ片づける。how: 'bump'(人が来て席をゆずった。始まっていても返す・いままでどおり)/ 'end'(部屋を出た。始まっていなければ返す)。
// 戻り値 { next, refund:'free'|'ticket'|'' }。控えが無い(片づけ済み)なら null。無料1回は next の中で返す。券は呼ぶ側が1枚足す
const rhythmBuddySettleCall = (state, callId, how, dayKey) => {
  const st = rhythmBuddyNormalize(state);
  const call = st.calls.find((x) => x.id === callId);
  if (!call) return null;
  const give = how === 'bump' || !call.started;
  const calls = st.calls.filter((x) => x.id !== callId);
  if (!give) return { next: { ...st, calls }, refund: '' };
  if (call.paid === 'ticket') return { next: { ...st, calls }, refund: 'ticket' };
  // 無料1回: 払った日と同じ日だけ返す(日付が変わっていれば、もう戻っている)
  if (st.day === call.day && call.day === dayKey && st.used > 0) return { next: { ...st, calls, used: st.used - 1 }, refund: 'free' };
  return { next: { ...st, calls }, refund: '' };
};
// アプリを閉じて残った控え(いまの起動 load 以外のもの)をまとめて片づける。戻り値 { next, free, tickets }(片づけるものが無ければ null)
const rhythmBuddySettleLeftovers = (state, load, dayKey) => {
  let st = rhythmBuddyNormalize(state);
  const left = st.calls.filter((x) => x.load !== load);
  if (!left.length) return null;
  let free = 0, tickets = 0;
  left.forEach((call) => {
    const r = rhythmBuddySettleCall(st, call.id, 'end', dayKey);
    if (!r) return;
    st = rhythmBuddyNormalize(r.next);
    if (r.refund === 'free') free += 1; else if (r.refund === 'ticket') tickets += 1;
  });
  return { next: st, free, tickets };
};
// 返したときの一言
const rhythmBuddyRefundText = (free, tickets) => {
  const parts = [];
  if (free > 0) parts.push(`無料${free}回`);
  if (tickets > 0) parts.push(`セッション券${tickets}枚`);
  return parts.length ? `演奏しなかったので、${parts.join('と')}を返しました` : '';
};

// ---- レベル ----
// Lv n → n+1 に要る経験値。Lv.50 までおよそ1,800、Lv.100 までおよそ6,500。
// 1ライブ平均50前後なので、Lv.50 まで約37ライブ、Lv.100 まで約130ライブ(1日15ライブなら9日ほど)
// (2026-10-07・ユーザー指示「うまくなるデメリットがないからもっと早く」→「必要経験値を1/10」)
const rhythmBuddyNeedExp = (level) => Math.round(6 + 1.2 * Math.max(1, level));
const rhythmBuddyLevelInfo = (exp) => {
  let rest = rhythmBuddyInt(exp);
  let level = 1;
  while (level < RHYTHM_BUDDY_LEVEL_MAX && rest >= rhythmBuddyNeedExp(level)) { rest -= rhythmBuddyNeedExp(level); level += 1; }
  const need = level >= RHYTHM_BUDDY_LEVEL_MAX ? 0 : rhythmBuddyNeedExp(level);
  return { level, into: level >= RHYTHM_BUDDY_LEVEL_MAX ? 0 : rest, need };
};
// 1ライブの経験値。難しい難易度・高いチームランクほど多い
// MF(HELL の満点でだけ届く)は +50(2026-10-13 社長の決定)
const RHYTHM_BUDDY_RANK_EXP = Object.freeze({ MF: 50, M: 30, SS: 26, S: 22, A: 18, B: 14, C: 10, D: 7, E: 5, F: 3, G: 0 });
// 今日の調子で経験値(成長)が変わる(2026-10-07・ユーザー指示「成長率を機嫌によって変えたい」)。
// 真面目は「調子の影響を受けにくい」ので、倍率の差を半分にする。返り値は経験値にかける倍率
const rhythmBuddyMoodExpScale = (moodId, trait = '') => {
  const mood = RHYTHM_BUDDY_MOODS.find((x) => x.id === moodId);
  const scale = mood ? mood.exp : 1;
  return Math.round((trait === 'serious' ? 1 + (scale - 1) / 2 : scale) * 1000) / 1000;
};
const rhythmBuddyExpGain = (diffId, teamRank, moodId = '', trait = '') => {
  const d = Math.max(0, RHYTHM_BUDDY_DIFF_IDS.indexOf(rhythmBuddyDiffOf(diffId)));
  const base = 20 + d * 6 + (RHYTHM_BUDDY_RANK_EXP[teamRank] || 0);
  return Math.max(1, Math.round(base * rhythmBuddyMoodExpScale(moodId, trait)));
};

// ---- 曲のなじみ(星0〜5) ----
const RHYTHM_BUDDY_FAMILIAR_STEPS = Object.freeze([1, 3, 6, 10, 15]);
const rhythmBuddyFamiliarStars = (plays, trait) => {
  // インテリは1.5倍の速さでたまる
  const n = rhythmBuddyInt(plays) * (trait === 'smart' ? 1.5 : 1);
  return RHYTHM_BUDDY_FAMILIAR_STEPS.filter((step) => n >= step).length;
};
// 得意な曲(回数の多い順)
// 相棒が曲をえらぶときの理由(画面へ出すひとこと)。通信には文字の短いコードだけ流す
const RHYTHM_BUDDY_PICK_WHY = Object.freeze({
  fav: 'この曲が得意!', hard: 'ちょっと難しい曲に挑戦!', safe: '今日は慣れた曲で安心したい', long: '長い曲をのんびり楽しみたい',
  fun: '気分で選んだよ', new: 'はじめての曲にワクワク!',
  // 2026-11-06 の10個の性格
  short: '短い曲でサクッといきたい!', revenge: 'さっきの曲でリベンジ!', practice: '得意な曲をもっと練習!', easy: 'ゆっくり楽しめる曲がいいな',
  romance: 'この曲の世界にひたりたい',
  // 2026-11-07 助手とのセッション(33-rhythm-assistant-session.jsx)。助手の好きな曲
  love: 'この曲が大好き!',
});
// 新しい曲(まだ一緒に遊んでいない曲)に挑戦する確率。性格と今日の調子で変わる
const rhythmBuddyNewSongChance = (trait, moodId) => {
  const base = { jester: 0.25, brave: 0.2, stubborn: 0.04, serious: 0.08, fickle: 0.2, fiery: 0.15, hardworker: 0.06, shy: 0.08 }[trait];
  const mood = { great: 0.08, good: 0.04, bad: -0.04, awful: -0.08 }[moodId] || 0;
  return Math.round(Math.min(0.4, Math.max(0, (base == null ? 0.12 : base) + mood)) * 100) / 100;
};
// 相棒の選曲(2026-10-07・ユーザー指示「もうちょい選曲に意思をもたせる」)。本番の曲は人の選曲だけで決まるので、
// これはシャッフル画面で見せる「相棒の気持ち」。info(songId) → { level, durationMs } は曲の最高Lv.と長さ
// 返り値 { songId, why }。why は RHYTHM_BUDDY_PICK_WHY のキー。遊べる曲が無ければ songId は ''
const rhythmBuddyChooseSong = (mon, catalog, { mood = null, info = null, rand = Math.random } = {}) => {
  const m = rhythmBuddyNormalizeMon(mon);
  const list = Array.isArray(catalog) ? catalog.filter((id) => typeof id === 'string' && id) : [];
  if (!list.length) return { songId: '', why: '' };
  const pickOne = (arr) => arr[Math.min(arr.length - 1, Math.floor(rand() * arr.length))];
  const played = rhythmBuddyTopSongs(m, RHYTHM_BUDDY_SONG_KEEP).map((x) => x.songId).filter((id) => list.includes(id));
  if (!played.length) return { songId: pickOne(list), why: 'new' };
  const fresh = list.filter((id) => !played.includes(id));
  const moodId = mood && mood.id;
  if (fresh.length && rand() < rhythmBuddyNewSongChance(m.trait, moodId)) return { songId: pickOne(fresh), why: 'new' };
  const top = played.slice(0, 5);
  const stat = (id, key) => { try { return Number(info && info(id) && info(id)[key]) || 0; } catch (_) { return 0; } };
  const most = (arr, key) => arr.reduce((a, b) => (stat(b, key) > stat(a, key) ? b : a), arr[0]);
  if (m.trait === 'easygoing' && info) return { songId: most(top, 'durationMs'), why: 'long' };
  // 2026-11-06 の10個の性格
  if (m.trait === 'competitive' && m.recent[0] && top.includes(m.recent[0].songId)) return { songId: m.recent[0].songId, why: 'revenge' };
  if (m.trait === 'hasty' && info) return { songId: top.reduce((a, b) => (stat(b, 'durationMs') > 0 && (stat(a, 'durationMs') <= 0 || stat(b, 'durationMs') < stat(a, 'durationMs')) ? b : a), top[0]), why: 'short' };
  if (m.trait === 'hardworker') return { songId: top[0], why: 'practice' };
  if (m.trait === 'mellow' && info) return { songId: top.reduce((a, b) => (stat(b, 'level') > 0 && stat(b, 'level') < stat(a, 'level') ? b : a), top[0]), why: 'easy' };
  if (m.trait === 'fiery' && info) return { songId: most(top, 'level'), why: 'hard' };
  if (m.trait === 'fickle') return { songId: pickOne(top), why: 'fun' };
  if (m.trait === 'romantic') return { songId: pickOne(top.slice(0, 3)), why: 'romance' };
  if (moodId === 'bad' || moodId === 'awful' || m.trait === 'worrier') return { songId: top[0], why: 'safe' };
  if ((moodId === 'great' || moodId === 'good' || m.trait === 'brave') && info) return { songId: most(top, 'level'), why: 'hard' };
  if (m.trait === 'jester') return { songId: pickOne(top), why: 'fun' };
  return { songId: pickOne(top.slice(0, 3)), why: 'fav' };
};
const rhythmBuddyTopSongs = (mon, count = 5) => {
  const m = rhythmBuddyNormalizeMon(mon);
  return Object.keys(m.songs).map((songId) => ({ songId, plays: m.songs[songId], stars: rhythmBuddyFamiliarStars(m.songs[songId], m.trait) }))
    .sort((a, b) => (b.plays - a.plays) || (a.songId < b.songId ? -1 : 1)).slice(0, count);
};

// ---- 難易度の熟練(0〜1) ----
const rhythmBuddyMastery = (plays) => 1 - Math.exp(-rhythmBuddyInt(plays) / 15);

// ---- 種類ごとの、なりやすい性格 ----
// 基本の能力値のうち、全種類の中でいちばん抜けているもので決める
//   丈夫さ → 真面目 / ちから → 勇敢 / ライフ → のんびり屋 / ガッツ → ひょうきん
// allBases は全種類の { baseHp, baseAtk, baseDef, baseGuts } の一覧(新しい種類が増えても表を足さなくてよい)
const rhythmBuddySpeciesLean = (base, allBases) => {
  const list = Array.isArray(allBases) ? allBases.filter((b) => b && typeof b === 'object') : [];
  if (!base || !list.length) return 'serious';
  const keys = [['baseDef', 'serious'], ['baseAtk', 'brave'], ['baseHp', 'easygoing'], ['baseGuts', 'jester']];
  let best = 'serious';
  let bestZ = -Infinity;
  keys.forEach(([k, trait]) => {
    const vals = list.map((b) => Number(b[k]) || 0);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const z = max > min ? ((Number(base[k]) || 0) - min) / (max - min) : 0;
    if (z > bestZ) { bestZ = z; best = trait; }
  });
  return best;
};

// ---- 生まれつき(2026-11-06 社長の決定 A: 血統ごとのなりやすさ+運) ----
// 種類の基本の能力値でいちばん抜けているもの・2番目のものから、なりやすい性格の候補を出す(新しい種類が増えても表を足さなくてよい)。
//   丈夫さ → 真面目・クール / ちから → 勇敢・熱血 / ライフ → のんびり屋・おっとり / ガッツ → ひょうきん・お調子者
// 4回に3回は候補から、4回に1回は運(全部の中から)。マスモンの id で決まるので、何度計算しても同じ(はじめて遊んだときに覚える)
const RHYTHM_BUDDY_BORN_BY_STAT = Object.freeze({ baseDef: ['serious', 'cool'], baseAtk: ['brave', 'fiery'], baseHp: ['easygoing', 'mellow'], baseGuts: ['jester', 'showoff'] });
const rhythmBuddyBornTrait = (masuId, base, allBases) => {
  const list = Array.isArray(allBases) ? allBases.filter((b) => b && typeof b === 'object') : [];
  const r1 = rhythmBuddyHash(`${masuId}|born`);
  const r2 = rhythmBuddyHash(`${masuId}|born2`);
  if (!base || !list.length || r1 < 0.25) return RHYTHM_BUDDY_TRAIT_IDS[Math.floor(r2 * RHYTHM_BUDDY_TRAIT_IDS.length) % RHYTHM_BUDDY_TRAIT_IDS.length];
  const zs = Object.keys(RHYTHM_BUDDY_BORN_BY_STAT).map((k) => {
    const vals = list.map((b) => Number(b[k]) || 0);
    const min = Math.min(...vals); const max = Math.max(...vals);
    return [k, max > min ? ((Number(base[k]) || 0) - min) / (max - min) : 0];
  }).sort((a, b) => b[1] - a[1]);
  // いちばん抜けている能力の2つ(重み2)と、2番目の能力の2つ(重み1)
  const pool = [...RHYTHM_BUDDY_BORN_BY_STAT[zs[0][0]], ...RHYTHM_BUDDY_BORN_BY_STAT[zs[0][0]], ...RHYTHM_BUDDY_BORN_BY_STAT[zs[1][0]]];
  return pool[Math.floor(r2 * pool.length) % pool.length];
};

// ---- 性格を育ち方から決める ----
// 9つの点数(0〜1くらい)のいちばん高いもの。種類の傾向は、はじめに少しだけ点を足す(育て方で上書きできる)
const rhythmBuddyTraitScores = (mon, lean) => {
  const m = rhythmBuddyNormalizeMon(mon);
  const total = Math.max(1, m.lives);
  const share = (n) => Math.min(1, n / total);
  const low = share(m.diffs.EASY + m.diffs.NORMAL + m.diffs.HARD);
  const high = share(m.diffs.EXPERT + m.diffs.MASTER + m.diffs.HELL);
  const topDiff = share(Math.max(...RHYTHM_BUDDY_DIFF_IDS.map((id) => m.diffs[id])));
  const variety = Math.min(1, Object.keys(m.songs).length / total * 1.5);
  const scores = {
    jester: high * 0.9,
    brave: share(m.hardLives) * 1.2,
    clingy: Math.min(1, m.bestStreakDays / 10) * 0.9,
    smart: variety * 0.8,
    serious: low * 0.8,
    proud: share(m.crowdLives) * 1.1,
    worrier: share(m.badMoodLives) * 2,
    stubborn: Math.max(0, (topDiff - 0.6) / 0.4) * 0.9,
    easygoing: share(m.longLives) * 1.4,
    // 2026-11-06 の10個
    fiery: share(m.marathonLives) * 1.4,
    cool: share(m.highLives) * 1.3,
    fickle: share(m.switchLives) * 0.7,
    mellow: share(m.easyLives) * 1.0,
    hasty: share(m.shortLives) * 1.0,
    competitive: share(m.retryLives) * 1.1,
    showoff: share(m.goodMoodLives) * 1.4,
    shy: Math.max(0, share(m.soloLives) - 0.5) * 1.6,
    hardworker: Math.max(0, (share(Math.max(0, ...Object.values(m.songs))) - 0.2) / 0.8) * 1.3,
    romantic: share(m.nightLives) * 1.1,
  };
  // 生まれつき(覚えていればそれ。まだなら種類のなりやすさ)に少し足す。育て方で上書きできる
  const born = m.born || lean;
  if (RHYTHM_BUDDY_TRAIT_IDS.includes(born)) scores[born] += 0.25;
  return scores;
};
// 見直しの候補: この更新より前に決まっていた子(pool 'v1')は、はじめの9つの中でだけ
const rhythmBuddyTraitPool = (m) => (m.pool === 'v1' ? RHYTHM_BUDDY_TRAIT_IDS_V1 : RHYTHM_BUDDY_TRAIT_IDS);
const rhythmBuddyBestTrait = (scores, ids) => ids.slice().sort((a, b) => scores[b] - scores[a])[0];
// 性格の芽(Lv.10〜29 で、まだ性格が決まっていない子)。いまいちばん近い性格。保存しない(遊び方で入れかわる)
const rhythmBuddyTraitSprout = (mon, lean) => {
  const m = rhythmBuddyNormalizeMon(mon);
  if (m.trait) return '';
  const level = rhythmBuddyLevelInfo(m.exp).level;
  if (level < RHYTHM_BUDDY_SPROUT_LEVEL || level >= RHYTHM_BUDDY_TRAIT_LEVEL) return '';
  return rhythmBuddyBestTrait(rhythmBuddyTraitScores(m, lean), rhythmBuddyTraitPool(m));
};
// Lv.30 で決まる。決まったあとは、10ライブごとに見直し、別の性格が 0.3 以上上回ったときだけゆっくり変わる
const rhythmBuddyNextTrait = (mon, lean) => {
  const m = rhythmBuddyNormalizeMon(mon);
  // 性格のたねで選んだ性格は、遊び方では変えない
  if (m.traitLock && m.trait) return m.trait;
  if (rhythmBuddyLevelInfo(m.exp).level < RHYTHM_BUDDY_TRAIT_LEVEL) return m.trait || '';
  const scores = rhythmBuddyTraitScores(m, lean);
  const best = rhythmBuddyBestTrait(scores, rhythmBuddyTraitPool(m));
  if (!m.trait) return best;
  if (m.lives - m.traitAt < 10) return m.trait;
  return scores[best] >= scores[m.trait] + 0.3 ? best : m.trait;
};
const rhythmBuddyTraitOf = (id) => RHYTHM_BUDDY_TRAITS.find((t) => t.id === id) || null;
// 性格のたねを使う(2026-11-06 社長の決定 C)。全部の性格から1つ選んで決め直す。選んだ性格は遊び方の見直しで変えない(traitLock)。
// Lv.30 前の子にも使える(その場で決まる)。たねの数を減らすのは呼ぶ側(持ち物 mh_owned_items)。戻り値は新しい state(使えなければ null)
const rhythmBuddyUseTraitSeed = (state, masuId, traitId) => {
  const st = rhythmBuddyNormalize(state);
  const key = rhythmBuddyStr(masuId, 80);
  if (!key || !RHYTHM_BUDDY_TRAIT_IDS.includes(traitId)) return null;
  const before = rhythmBuddyNormalizeMon(st.mons[key]);
  if (before.trait === traitId && before.traitLock) return null;
  return { ...st, mons: { ...st.mons, [key]: { ...before, trait: traitId, traitAt: before.lives, traitLock: true, pool: 'v2' } } };
};

// ---- その日の調子 ----
// マスモンの id と日付から決める(その日のうちは何度見ても同じ。端末をまたいでも同じ)
const rhythmBuddyHash = (text) => {
  let h = 2166136261;
  const s = String(text);
  for (let i = 0; i < s.length; i += 1) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0) / 4294967296;
};
const rhythmBuddyMood = (masuId, dayKey, mon) => {
  const m = rhythmBuddyNormalizeMon(mon);
  // 今日もう遊んだ子は「今日より前に最後に遊んだ日」で決める(1曲遊ぶとその日の調子が変わっていた・2026-12-22)。
  // prevDay を持たない古い記録は、続けて遊んだ日数が2日以上なら昨日も遊んでいる
  const yesterday = rhythmBuddyPrevDayKey(dayKey);
  const before = m.lastDay !== dayKey ? m.lastDay : (m.prevDay || (m.streakDays >= 2 ? yesterday : ''));
  const kept = !!before && before === yesterday;
  // 甘えん坊: 毎日呼ぶとご機嫌になりやすく、3日以上あくと、すねて不機嫌になりやすい
  const lastT = Date.parse(`${before}T00:00:00Z`);
  const nowT = Date.parse(`${dayKey}T00:00:00Z`);
  const gapDays = Number.isFinite(lastT) && Number.isFinite(nowT) ? Math.round((nowT - lastT) / 86400000) : 0;
  const table = m.trait === 'clingy' && kept ? RHYTHM_BUDDY_MOOD_CLINGY_KEPT_WEIGHTS
    : m.trait === 'clingy' && gapDays >= 3 ? RHYTHM_BUDDY_MOOD_CLINGY_SULK_WEIGHTS
      : kept ? RHYTHM_BUDDY_MOOD_KEPT_WEIGHTS : null;
  const weights = RHYTHM_BUDDY_MOODS.map((mood) => (table ? table[mood.id] : mood.weight));
  const sum = weights.reduce((a, b) => a + b, 0);
  let r = rhythmBuddyHash(`${masuId}|${dayKey}`) * sum;
  for (let i = 0; i < RHYTHM_BUDDY_MOODS.length; i += 1) { r -= weights[i]; if (r < 0) return RHYTHM_BUDDY_MOODS[i]; }
  return RHYTHM_BUDDY_MOODS[2];
};

// ---- うまさ(判定の良さ 0〜1) ----
// 相棒の育ち具合から「無理なく叩ける譜面のLv.」を決め、それより上の譜面ほど落ちる(2026-10-07・ユーザー指示
// 「曲の難易度補正」→ 譜面のLv.とノーツの密度で補正)。譜面のLv.は配信中の曲で EASY 4〜15 / MASTER 17〜47。
// 密度(1秒あたりのノーツ数)は平均で「1 + Lv.÷10」くらいなので、それより詰まっている譜面はさらに少し落ちる
// 画面に出す「無理なく叩ける譜面のLv.」(曲の得意を入れない値。得意な曲は最大+5)
const rhythmBuddyComfortLevelOf = (mon) => {
  const m = rhythmBuddyNormalizeMon(mon);
  return Math.floor(rhythmBuddyComfortLevel(rhythmBuddyLevelInfo(m.exp).level, 0, m.trait));
};
const rhythmBuddyComfortLevel = (level, songPlays, trait) => 14 + 40 * rhythmBuddyGrowthRate(level) + 50 * rhythmBuddySongSkill(songPlays, trait);
const rhythmBuddyAccuracy = ({ mon, songId, diffId: askedDiff, durationMs, mood, chartLevel, density, humans = 1, nowMs = 0 }) => {
  const diffId = rhythmBuddyDiffOf(askedDiff);
  const m = rhythmBuddyNormalizeMon(mon);
  const { level } = rhythmBuddyLevelInfo(m.exp);
  const d = Math.max(0, RHYTHM_BUDDY_DIFF_IDS.indexOf(diffId));
  const mastery = rhythmBuddyMastery(m.diffs[RHYTHM_BUDDY_DIFF_IDS[d]]);
  // 譜面のLv.が分からないときは、難易度の種類からだいたいの値を使う
  const chartLv = Number(chartLevel) > 0 ? Number(chartLevel) : [7, 9, 14, 19, 26, 32][d];
  // はじめのうちほど大きく伸び、育ちきると人より上手
  let acc = 0.68 + 0.27 * rhythmBuddyGrowthRate(level);
  // 遊んだ曲ほど得意になる(2026-10-07・ユーザー指示)。最大 +0.06(無理なく叩けるLv.も最大+5)
  acc += 0.6 * rhythmBuddySongSkill(m.songs[songId], m.trait);
  // 難易度の種類ごとの慣れ(譜面のLv.と役目が重なるので小さめ)
  // 頑固は、慣れた難易度でとても強く、慣れていない難易度でかなり落ちる(効き目2倍)
  const masteryRate = m.trait === 'stubborn' ? 2 : 1;
  acc += (0.03 * mastery - d * 0.012 * (1 - mastery)) * masteryRate;
  // 譜面のLv.: 無理なく叩けるLv.を超えたぶん1つごとに -0.015(最大 -0.35)。下回るぶんは少しだけ楽(最大 +0.02)
  const over = chartLv - rhythmBuddyComfortLevel(level, m.songs[songId], m.trait);
  // 勇敢は、超えたぶんの落ち方が7割
  // 勇敢は、超えたぶんの落ち方が7割。おっとりは1.15倍で、無理なく叩けるLv.以下なら +0.025
  acc -= over > 0 ? Math.min(0.35, over * 0.015) * (m.trait === 'brave' ? 0.7 : m.trait === 'mellow' ? 1.15 : 1) : -Math.min(0.02, -over * 0.002);
  if (m.trait === 'mellow' && over <= 0) acc += 0.025;
  // 密度: Lv.の割に詰まっているぶん(1秒あたり1つ多いごとに -0.04)
  const dens = Number(density);
  if (Number.isFinite(dens) && dens > 0) {
    const extra = dens - (1 + chartLv / 10);
    // のんびり屋は、詰まった譜面が苦手(1.5倍落ちる)
    // クールは、詰まった譜面に強い(半分しか落ちない)
    if (extra > 0) acc -= extra * 0.04 * (m.trait === 'easygoing' ? 1.5 : m.trait === 'cool' ? 0.5 : 1);
  }
  if (m.trait === 'easygoing') acc += Number(durationMs) >= RHYTHM_BUDDY_LONG_SONG_MS ? 0.025 : -0.01;
  // プライドが高い: 部屋の人(呼んだマスモンを除く)が多いほど張り切る。ひとりだと少し手を抜く
  if (m.trait === 'proud') acc += Math.max(-0.01, Math.min(0.04, 0.012 * (Math.floor(Number(humans) || 1) - 1) - (Number(humans) <= 1 ? 0.01 : 0)));
  // ---- 2026-11-06 の10個 ----
  const dur = Number(durationMs);
  // せっかち: 短い曲(2分未満)に強い・長い曲(2分30秒以上)は少し苦手
  if (m.trait === 'hasty' && dur > 0) acc += dur < RHYTHM_BUDDY_SHORT_SONG_MS ? 0.025 : dur >= RHYTHM_BUDDY_LONG_SONG_MS ? -0.015 : 0;
  // 人見知り: ほかに人のいない部屋で強く、3人以上だと少し落ちる
  if (m.trait === 'shy') { const h = Math.floor(Number(humans) || 1); acc += h <= 1 ? 0.025 : h >= 3 ? -0.02 : 0; }
  // 熱血: その日の5曲目から燃える(1曲ごとに+0.008、最大+0.03)。dayLives はその日に一緒に遊んだ数
  const t = Number(nowMs) > 0 ? Number(nowMs) : 0;
  const today = t ? rhythmBuddyDayKey(t) : '';
  if (m.trait === 'fiery' && today && m.lastDay === today) acc += Math.min(0.03, Math.max(0, m.dayLives - 3) * 0.008);
  // 気まぐれ: その日の「当たりの難易度」は +0.035、「はずれの難易度」は -0.025(日と個体で決まる)
  if (m.trait === 'fickle' && today) {
    const ids = rhythmBuddyShownDiffIds();
    const hit = ids[Math.floor(rhythmBuddyHash(`${m.firstAt}|${today}|hit`) * ids.length) % ids.length];
    const miss = ids[Math.floor(rhythmBuddyHash(`${m.firstAt}|${today}|miss`) * ids.length) % ids.length];
    acc += diffId === hit ? 0.035 : diffId === miss ? -0.025 : 0;
  }
  // 負けず嫌い: 前の回が同じ曲・同じ難易度で、その難易度の最高の9割7分に届かなかったら、次は +0.03
  if (m.trait === 'competitive' && m.recent[0] && m.recent[0].songId === songId && m.recent[0].diffId === diffId) {
    const bestScore = m.best[diffId] ? m.best[diffId].score : 0;
    if (bestScore > 0 && m.recent[0].score < bestScore * 0.97) acc += 0.03;
  }
  // ロマンチスト: 夜(22:00〜朝4:59)は +0.025、昼(10:00〜16:59)は -0.01(日本の時刻)
  if (m.trait === 'romantic' && t) {
    const hour = new Date(t + 9 * 3600 * 1000).getUTCHours();
    acc += hour >= 22 || hour < 5 ? 0.025 : hour >= 10 && hour < 17 ? -0.01 : 0;
  }
  const moodAcc = mood ? mood.acc : 0;
  // 真面目は調子の影響が半分、お調子者は1.6倍(良い日はさらに上手・悪い日はさらに下手)
  acc += m.trait === 'serious' ? moodAcc * 0.5 : m.trait === 'showoff' ? moodAcc * 1.6 : moodAcc;
  // 上限は満点(判定の良さ1)。満点まで届くかは、うまさとブレしだい
  return Math.max(0.1, Math.min(1, acc));
};
// Lv の伸び(0〜1)。はじめのうちほど大きく伸びる
const rhythmBuddyGrowthRate = (level) => Math.pow((Math.max(1, level) - 1) / (RHYTHM_BUDDY_LEVEL_MAX - 1), 0.7);
// その曲の得意(0〜0.10)。遊んだ回数でなだらかに増える。インテリは1.5倍の速さ
// 努力家は、たまる量の上限が1.4倍(何度も遊ぶほど深く得意になる。たまる早さはふつう)
const rhythmBuddySongSkill = (plays, trait) => (trait === 'hardworker' ? 0.14 : 0.1) * (1 - Math.exp(-rhythmBuddyInt(plays) * (trait === 'smart' ? 1.5 : 1) / 12));
// ブレ(標準偏差)。うまくなるほど小さくなる(育てはじめは日によって大きく外す)。性格と調子でも変わる
const rhythmBuddySpread = (trait, mood, level = 1) => {
  const base = trait === 'serious' ? 0.02 : trait === 'jester' ? 0.055 : trait === 'cool' ? 0.026 : 0.035;
  return base * (1.6 - 1.1 * rhythmBuddyGrowthRate(level)) * (mood ? mood.spread : 1);
};

// ---- 演奏の結果を作る ----
// rand は 0〜1 を返す関数(呼ぶ側が渡す)。戻り値は演奏側の result と同じ形の一部
const rhythmBuddyNormal = (rand) => {
  const u = Math.max(1e-9, rand());
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const rhythmBuddyPlay = ({ mon, songId, diffId, totalNotes, maxScore, durationMs, mood, rand, chartLevel = 0, humans = 1, nowMs = 0 }) => {
  const r = typeof rand === 'function' ? rand : Math.random;
  const m = rhythmBuddyNormalizeMon(mon);
  const total = Math.max(1, rhythmBuddyInt(totalNotes, 100000));
  const max = Number(maxScore) > 0 ? Number(maxScore) : 1000000;
  const level = rhythmBuddyLevelInfo(m.exp).level;
  const density = Number(durationMs) > 0 ? total / (Number(durationMs) / 1000) : 0;
  let acc = rhythmBuddyAccuracy({ mon: m, songId, diffId, durationMs, mood, chartLevel, density, humans, nowMs }) + rhythmBuddyNormal(r) * rhythmBuddySpread(m.trait, mood, level);
  // ひょうきんは、たまに(8%)大きく当て、たまに(8%)大きく外す
  if (m.trait === 'jester') { const roll = r(); if (roll < 0.08) acc += 0.06; else if (roll < 0.16) acc -= 0.06; }
  acc = Math.max(0.1, Math.min(1, acc));
  const miss = 1 - acc;
  // 心配性は、大きなミス(MISS・BAD)が少ないかわりに、GOOD・GREATが多い
  const share = m.trait === 'worrier'
    ? { MISS: miss * 0.25, BAD: miss * 0.1, GOOD: miss * 0.35, GREAT: miss * 0.3 }
    : { MISS: miss * 0.45, BAD: miss * 0.15, GOOD: miss * 0.2, GREAT: miss * 0.2 };
  const counts = { MARVELOUS: 0, EXCELLENT: 0, GREAT: 0, GOOD: 0, BAD: 0, MISS: 0 };
  ['MISS', 'BAD', 'GOOD', 'GREAT'].forEach((id) => { counts[id] = Math.round(total * share[id]); });
  const rest = Math.max(0, total - counts.MISS - counts.BAD - counts.GOOD - counts.GREAT);
  // 心配性は、最高判定がやや少ない
  counts.MARVELOUS = Math.round(rest * acc * (m.trait === 'worrier' ? 0.92 : 1));
  counts.EXCELLENT = rest - counts.MARVELOUS;
  const breaks = counts.MISS + counts.BAD;
  // 切れた数で割った長さに、ばらつきを少し(いちばん長いつながりは平均より長い)
  const maxCombo = breaks === 0 ? total : Math.min(total - breaks, Math.round((total - breaks) / (breaks + 1) * (1.6 + r() * 1.4)));
  const rates = { MARVELOUS: 1, EXCELLENT: 0.98, GREAT: 0.9, GOOD: 0.7, BAD: 0.3, MISS: 0 };
  const judged = Object.keys(counts).reduce((sum, id) => sum + counts[id] * rates[id], 0);
  const score = Math.min(max, Math.round((judged / total * 0.9 + maxCombo / total * 0.1) * max));
  const offBeat = counts.EXCELLENT + counts.GREAT + counts.GOOD + counts.BAD;
  const fast = Math.round(offBeat * (0.35 + r() * 0.3));
  return {
    score, maxCombo, cleared: true, judgments: counts, fast, slow: offBeat - fast,
    fullCombo: breaks === 0, allExcellent: breaks === 0 && counts.GREAT + counts.GOOD === 0, allMarvelous: false,
  };
};

// ---- 1ライブぶん育てる ----
// 同じ回(round)は2度数えない。戻り値の gain/levelUp/familiarUp/traitNew は結果画面に出す
const rhythmBuddyApplyLive = (mon, { round, songId, diffId, durationMs, teamRank, dayKey, lean, nowMs, score, maxScore, chartLevel = 0, humans = 1, moodId = '' }) => {
  diffId = rhythmBuddyDiffOf(diffId);
  const before = rhythmBuddyNormalizeMon(mon);
  if (!round || before.lastRound === round) return { mon: before, gain: 0, levelUp: 0, familiarUp: false, traitNew: '', sproutNew: '' };
  const gain = rhythmBuddyExpGain(diffId, teamRank, moodId, before.trait);
  const songs = { ...before.songs };
  const sid = rhythmBuddyStr(songId, 60);
  if (sid) songs[sid] = (songs[sid] || 0) + 1;
  // 覚えておく曲の数を超えたら、回数の少ない曲から忘れる(いま遊んだ曲は残す)
  const ids = Object.keys(songs);
  if (ids.length > RHYTHM_BUDDY_SONG_KEEP) {
    ids.filter((id) => id !== sid).sort((a, b) => songs[a] - songs[b]).slice(0, ids.length - RHYTHM_BUDDY_SONG_KEEP).forEach((id) => { delete songs[id]; });
  }
  const diffs = { ...before.diffs };
  if (RHYTHM_BUDDY_DIFF_IDS.includes(diffId)) diffs[diffId] += 1;
  const after = {
    ...before, exp: before.exp + gain, lives: before.lives + 1, songs, diffs,
    longLives: before.longLives + (Number(durationMs) >= RHYTHM_BUDDY_LONG_SONG_MS ? 1 : 0),
    // 性格を決めるための記録: 自分より難しい譜面 / 人が3人以上の部屋 / 調子の悪い日 / 毎日続けて呼んだ日数
    hardLives: before.hardLives + (Number(chartLevel) > rhythmBuddyComfortLevel(rhythmBuddyLevelInfo(before.exp).level, before.songs[sid] || 0, before.trait) ? 1 : 0),
    crowdLives: before.crowdLives + (Number(humans) >= 3 ? 1 : 0),
    badMoodLives: before.badMoodLives + (moodId === 'bad' || moodId === 'awful' ? 1 : 0),
    streakDays: before.lastDay === dayKey ? Math.max(1, before.streakDays) : before.lastDay && before.lastDay === rhythmBuddyPrevDayKey(dayKey) ? before.streakDays + 1 : 1,
    lastRound: rhythmBuddyStr(round, 40), lastDay: rhythmBuddyStr(dayKey, 10),
    prevDay: before.lastDay === dayKey ? before.prevDay : before.lastDay,
    firstAt: before.firstAt || rhythmBuddyInt(nowMs, 9e15),
    recent: Number.isFinite(Number(score)) && Number(maxScore) > 0
      ? [{ at: rhythmBuddyInt(nowMs, 9e15), songId: sid, diffId: RHYTHM_BUDDY_DIFF_IDS.includes(diffId) ? diffId : '', score: Math.min(rhythmBuddyInt(score, 1e7), rhythmBuddyInt(maxScore, 1e7)), max: rhythmBuddyInt(maxScore, 1e7) }, ...before.recent].slice(0, RHYTHM_BUDDY_RECENT_KEEP)
      : before.recent,
  };
  after.bestStreakDays = Math.max(before.bestStreakDays, after.streakDays);
  // 2026-11-06 の10個の性格を決めるための記録
  {
    const dur = Number(durationMs);
    const prevSong = before.lastSong || (before.recent[0] ? before.recent[0].songId : '');
    const prevDiff = before.lastDiff || (before.recent[0] ? before.recent[0].diffId : '');
    const comfort = rhythmBuddyComfortLevel(rhythmBuddyLevelInfo(before.exp).level, before.songs[sid] || 0, before.trait);
    const ratio = Number(maxScore) > 0 && Number.isFinite(Number(score)) ? Number(score) / Number(maxScore) : 0;
    const t = rhythmBuddyInt(nowMs, 9e15);
    const hour = t ? new Date(t + 9 * 3600 * 1000).getUTCHours() : 12;
    after.dayLives = (before.lastDay === dayKey ? before.dayLives : 0) + 1;
    after.marathonLives = before.marathonLives + (after.dayLives >= 5 ? 1 : 0);
    after.highLives = before.highLives + (ratio >= 0.9 ? 1 : 0);
    after.switchLives = before.switchLives + (prevDiff && RHYTHM_BUDDY_DIFF_IDS.includes(diffId) && prevDiff !== diffId ? 1 : 0);
    after.easyLives = before.easyLives + (Number(chartLevel) > 0 && Number(chartLevel) <= comfort - 5 ? 1 : 0);
    after.shortLives = before.shortLives + (dur > 0 && dur < RHYTHM_BUDDY_SHORT_SONG_MS ? 1 : 0);
    after.retryLives = before.retryLives + (prevSong && sid && prevSong === sid ? 1 : 0);
    after.lastSong = sid; after.lastDiff = RHYTHM_BUDDY_DIFF_IDS.includes(diffId) ? diffId : '';
    after.goodMoodLives = before.goodMoodLives + (moodId === 'great' || moodId === 'good' ? 1 : 0);
    after.soloLives = before.soloLives + (Math.floor(Number(humans) || 1) <= 1 ? 1 : 0);
    after.nightLives = before.nightLives + (t && (hour >= 22 || hour < 5) ? 1 : 0);
    // 生まれつきは、はじめて一緒に遊んだときに1回だけ覚える(呼ぶ側が lean に渡す)
    if (!before.born && RHYTHM_BUDDY_TRAIT_IDS.includes(lean)) after.born = lean;
  }
  if (RHYTHM_BUDDY_DIFF_IDS.includes(diffId) && Number(maxScore) > 0 && Number.isFinite(Number(score))) {
    const got = Math.min(rhythmBuddyInt(score, 1e7), rhythmBuddyInt(maxScore, 1e7));
    if (got > ((before.best[diffId] && before.best[diffId].score) || 0)) after.best = { ...before.best, [diffId]: { score: got, songId: sid } };
  }
  const trait = rhythmBuddyNextTrait(after, lean);
  const traitNew = trait && trait !== before.trait ? trait : '';
  // 新しく決まった性格は、この更新のあとで決まったもの(pool 'v2')。pool 'v1' の子の見直しは、はじめの9つの中でだけ
  if (traitNew) { after.trait = traitNew; after.traitAt = after.lives; if (!before.trait) after.pool = 'v2'; }
  const levelUp = rhythmBuddyLevelInfo(after.exp).level - rhythmBuddyLevelInfo(before.exp).level;
  const familiarUp = !!sid && rhythmBuddyFamiliarStars(songs[sid], after.trait) > rhythmBuddyFamiliarStars(before.songs[sid] || 0, before.trait);
  // ビートLv.10 を越えたとき、まだ性格が決まっていなければ「性格の芽」が出た(2026-11-06 案A: チャットで一言)
  const sproutNew = levelUp > 0 && rhythmBuddyLevelInfo(before.exp).level < RHYTHM_BUDDY_SPROUT_LEVEL && rhythmBuddyLevelInfo(after.exp).level >= RHYTHM_BUDDY_SPROUT_LEVEL
    ? rhythmBuddyTraitSprout(after, after.born || lean) : '';
  return { mon: after, gain, levelUp, familiarUp, traitNew, sproutNew };
};

// ---- 保存の窓口の作り(マスモンの RHYTHM_BUDDY_STORE・助手の RHYTHM_ASSIST_SESSION_STORE が使う) ----
// 読み書きは1本の列に並べ、同時に書いて片方が消えることを防ぐ。読むときは必ず正規化する
// 呼んだ1回を払う・返すときの保存。entries を全部書けたら true、1つでも書けなければ全部を前の値へ戻して 'save'
const rhythmBuddySaveTogether = async (entries) => ((await saveStoredValuesOrRollback(entries, storeGet, msxSetOrThrow)) ? true : 'save');
const rhythmBuddyMakeStore = (storeKey, normalize) => {
  let state = normalize(null);
  let kept = null; // 最後に読んだ・書いた中身。save が書けなかったとき、ここへ戻す
  let loaded = false;
  let chain = Promise.resolve();
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (_) { /* 画面側の失敗で保存を止めない */ } });
  const read = async () => {
    try { kept = await storeGet(storeKey, null); state = normalize(kept); } catch (_) { /* 読めなければ既定値のまま */ }
    loaded = true;
  };
  const api = {
    get: () => state,
    load() {
      chain = chain.then(async () => {
        await read();
        emit();
      });
      return chain;
    },
    // fn(いまの状態) → 次の状態。null を返したら何もしない。戻り値の Promise は保存まで待つ(結果は fn の戻り値)
    update(fn) {
      let out = null;
      chain = chain.then(async () => {
        if (!loaded) await read();
        const next = fn(state);
        if (!next) return;
        out = normalize(next);
        state = out; kept = out;
        try { await storeSet(storeKey, state); } catch (_) { /* 保存できなくても遊びは続ける */ }
        emit();
      });
      return chain.then(() => out);
    },
    // 払う・返すとき用の update。端末に書けたときだけ状態を進める(書けなければ前のまま)。
    //   saver(entries) … 券も一緒に動くとき、60-app.jsx の consumeBuddyTicket・refundBuddyTicket へ渡して、控えと券をひとまとまりで書く
    //   戻り値: true / false(fn が null を返した・券が無い)/ 'save'(書けなかった)
    save(fn, saver = rhythmBuddySaveTogether) {
      let out = false;
      chain = chain.then(async () => {
        if (!loaded) await read();
        const next = fn(state);
        if (!next) return;
        const after = normalize(next);
        try { out = await saver([{ key: storeKey, before: kept, next: after }]); } catch (_) { out = 'save'; }
        if (out !== true) return;
        state = after; kept = after;
        emit();
      });
      return chain.then(() => out);
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
  return api;
};
