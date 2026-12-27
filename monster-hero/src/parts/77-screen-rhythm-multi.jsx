// ===== モンヒロビート マルチ(みんなで対戦: 協力ライブ) =====
// 仕様の正本: docs/spec/RHYTHM_MULTI.md / 検査: node tools/mode/rhythm-multi-check.js
// プロセカの「みんなでライブ」を本家どおりの流れで真似した、最大5人の協力プレイ。
//
//   ルームえらび(フリー / ベテラン / プライベート)
//   → マッチング(5人そろう・部屋主が「メンバー確定」・公開ルームはしばらく待つと自動で確定)
//   → 選曲(30秒。全員が曲か「おまかせ」をえらぶ。全員そろうか時間切れで次へ)
//   → MUSIC SHUFFLE(全員の選曲から1曲を抽選する演出)
//   → 難易度えらび・準備完了(30秒。全員の準備完了か時間切れでライブ開始)
//   → ライブ(各自の端末で演奏。リスタート・リタイアなし)
//   → 結果(チームのランク・1人ずつのスコア・MVP)
//   → 同じメンバーのまま、次の選曲へ
//
// 通信は Supabase Realtime の「Broadcast」だけを使う。テーブルもSQLも要らず、ランキング(rankings)・
// 自己ベスト・ビートP・周回報酬には一切触れない。演奏は各自の端末で完結するので、通信の遅れは判定に影響しない。
//
// 作り:
//  ・サーバーは持たない。全員が2秒ごとに自分の状態を知らせ(hb)、7秒聞こえない人は抜けた扱い。
//    「部屋主」は、いる人の中でいちばん早く入った人(同時なら id の小さい人)。全員が同じ並びを計算できる。
//  ・部屋の進行(いまどの段か・何曲目か・残り時間)は部屋主の端末だけが決め、hb に載せて配る。
//    ほかの人はそれに従う。部屋主が抜けたら、次の部屋主が受け取っていた進行をそのまま引き継ぐ。
//    残り時間は「あと何秒」で配る(端末の時計がずれていても数え方がそろう)。
//  ・フリー/ベテランの「さがす」は、種類ごとの受付用の通信路(mhb-lobby-◯◯)で行う。
//    空きのある部屋の部屋主が2秒ごとに「ここにいるよ」と知らせ、探す人はそれを3.5秒聞いて入る。
//    探す人どうしが同時に部屋を作っても、1人きりの部屋は「コードの小さい部屋」へ引っ越して1つにまとまる。
//  ・画面を行き来しても部屋が切れないよう、状態は React の外(このファイルの RHYTHM_MULTI)に置く。
const RHYTHM_MULTI_ROOM_MAX = 5;
const RHYTHM_MULTI_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RHYTHM_MULTI_CODE_LENGTH = 4;
const RHYTHM_MULTI_HEARTBEAT_MS = 2000;
const RHYTHM_MULTI_ALIVE_MS = 7000;
const RHYTHM_MULTI_START_COUNTDOWN_SEC = 3;
const RHYTHM_MULTI_SHUFFLE_MS = 2400;
// 各段の制限時間(本家と同じく、時間切れになったら自動で次へ進む)
const RHYTHM_MULTI_SELECT_MS = 30000;
// 選曲の制限時間は部屋主が決められる(2026-10-07・ユーザー指示「30秒、60秒、時間設定なしなど」)。0 は「制限時間なし」。
// 古い端末の知らせには入っていないので、無いときは30秒と読む。決めた値は端末に残し、次の部屋のはじめの値にする
const RHYTHM_MULTI_SELECT_SEC_OPTIONS = Object.freeze([30, 60, 90, 0]);
const RHYTHM_MULTI_SELECT_SEC_DEFAULT = 30;
const RHYTHM_MULTI_SELECT_SEC_KEY = 'mh_rhythm_multi_select_sec_v1';
const rhythmMultiNormalizeSelectSec = (v) => (typeof v === 'number' && RHYTHM_MULTI_SELECT_SEC_OPTIONS.includes(v) ? v : RHYTHM_MULTI_SELECT_SEC_DEFAULT);
const rhythmMultiSelectSecLabel = (sec) => (sec > 0 ? `${sec}秒` : 'なし');
const RHYTHM_MULTI_READY_MS = 30000;
const RHYTHM_MULTI_READY_GRACE_MS = 3000;
const RHYTHM_MULTI_RESULT_MS = 45000;
// ライブが曲の長さを過ぎても終わらない人を待つ上限。
//   対戦の 3・2・1(3秒)+ 演奏画面の READY・3・2・1(0.8秒×4)= 曲が鳴りはじめるまで + 曲が終わってから10秒。
//   最後まで演奏した人は曲が終わった瞬間にスコアを送ってくるので、それ以上待っても届かない人は抜けた人
//   (2026-10-03・ユーザー指摘「演奏後30秒わからないのは不便」。以前は一律30秒だった)
//   2026-10-10 から曲の前の幕(RHYTHM_SONG_INTRO_MS・30-rhythm-play.jsx)のぶんも足す。マルチは全員がこの長さだけ待つ
//   (この部品だけを読み込む検査 rhythm-multi-check では 30 番が無いので、同じ値を控えに置く)
const RHYTHM_MULTI_PLAY_GRACE_MS = RHYTHM_MULTI_START_COUNTDOWN_SEC * 1000
  + (typeof RHYTHM_SONG_INTRO_MS === 'number' ? RHYTHM_SONG_INTRO_MS : 3000) + 4 * 800 + 10000;
// 演奏中に溜めておく知らせの上限(5人・数分のライブなら届かない量。超えたら古いものから捨てる)
const RHYTHM_MULTI_QUEUE_MAX = 300;
// 演奏中にほかの人の順位・スコア・コンボを見る札(2026-11-11 社長「演奏中もほかプレイヤーのスコア等みたい。ただし重くなるようならかんがえもの」)。
// 3秒に1回だけ、いまのスコアとコンボを小さい知らせ(pg)で送る。受けた側は数字の文字を書き換えるだけで、演奏画面は作り直さない
const RHYTHM_MULTI_LIVE_MS = 3000;
// 観戦(2026-11-11 社長「モンビーマルチも観戦できるように」・docs/progress/beat-multi-spectate/PLAN.md)
const RHYTHM_WATCH_MAX = 10;            // 1部屋で観戦できる人数(社長)
const RHYTHM_WATCH_PING_MS = 10000;     // 観戦の人が「見ています」を送る間隔
const RHYTHM_WATCH_TTL_MS = 25000;      // これだけ聞こえなければ、見ていない人として数える
const RHYTHM_WATCH_LIVE_MS = 1000;      // 見られている1人だけ、このあいだ隔で細かく送る
const RHYTHM_WATCH_RETRY_MS = 2000;     // 見ている人の細かい知らせが届かないあいだ、「見ています」を送り直す間隔(r1115-204)
const RHYTHM_WATCH_SWITCH_MS = 8000;    // これだけ届かなければ、ほかの人へ切り替える(自分で選んだ人のときは案内だけ)
const RHYTHM_WATCH_AD_MS = 10000;       // 演奏中の部屋を、観戦の一覧へ知らせる間隔
const RHYTHM_WATCH_KEY = 'mh_rhythm_multi_spectate_v1';   // { allow: boolean } 観戦を許すか(既定は許す)
// 観戦の人のひとこと(2026-11-15 r1115-189 社長「観戦中もチャットに参加できるようにしたい」)。部屋の通信路に新しい種類 wc で送る(古い版は知らない種類として読み飛ばす)
const RHYTHM_WATCH_CHAT_INTERVAL_MS = 3000;   // 観戦の人が続けて送れる間隔(部屋の人は0.8秒)
const RHYTHM_WATCH_CHAT_ROUND_MAX = 20;       // 観戦の人が1曲で送れる数(10人でも1曲200通まで)
const RHYTHM_WATCH_CHAT_HOLD_MAX = 20;        // 演奏中に届いた観戦の人のひとことを控えておく数(終わってからチャットに出す)
const RHYTHM_WATCH_CHAT_KEEP = 30;            // 観戦の画面で覚えておくやりとりの数(保存はしない)
const RHYTHM_MULTI_LIVE_SCORE_MAX = 1e12;
const RHYTHM_MULTI_LIVE_COMBO_MAX = 100000;
// 公開ルームは、2人以上いて、この時間だれも出入りしなければメンバー確定
const RHYTHM_MULTI_PUBLIC_MATCH_WAIT_MS = 15000;
const RHYTHM_MULTI_CHAT_MAX_LENGTH = 40;
const RHYTHM_MULTI_CHAT_KEEP = 50;
const RHYTHM_MULTI_CHAT_INTERVAL_MS = 800;
const RHYTHM_MULTI_CHAT_STAMPS = Object.freeze(['よろしく!', 'ナイス!', '準備OK!', 'もう1回!', 'ありがとう!']);
// 画面ごとに、先頭へ出す定型文(2026-10-03・ユーザー指示「チャット機能もっと使いやすく」
// 「結果画面でもチャットできるように。もういっかいとかありがとうとか意思疎通したい」)。
// 残りは共通の定型文を後ろへ並べる(同じ文は2度並べない)
const RHYTHM_MULTI_CHAT_STAMPS_BY_PHASE = Object.freeze({
  matching: ['よろしく!', 'はじめまして!', 'ちょっと待って!', 'マスモン入れて!', 'マスモン入れるね!'],
  select: ['この曲やりたい!', 'おまかせで!', 'なんでもOK!', 'マスモン入れるね!', 'マスモン入れて!'],
  ready: ['準備OK!', 'ちょっと待って!', 'がんばろう!', 'マスモン入れたよ!'],
  playing: ['おつかれ!', 'ナイス!', '待ってるね!'],
  // 観戦の人の定型文(2026-11-15 r1115-189)
  watch: ['がんばれ!', 'ナイス!', 'すごい!', 'おしい!', '見てるよ!', 'おつかれ!'],
  result: ['もう1回!', 'ありがとう!', 'おつかれ!', 'ナイス!', 'GG!', '次いこう!', 'ドンマイ!', 'またね!'],
});
// 呼んだマスモンに話しかける札(2026-10-08・ユーザー指示「マスモンに聞くボタン」)。押すと「{名前}、{text}」を送る。
// 何を聞くかはマスモンの会話(33-rhythm-buddy-convo.jsx)が読み取れるものだけ。名前は12文字までなので、40文字に収まる
const RHYTHM_BUDDY_ASK_CHIPS = Object.freeze([
  { label: '調子は?', text: '調子どう?' }, { label: '得意な曲は?', text: '得意な曲は?' }, { label: 'レベルは?', text: 'レベルいくつ?' },
  { label: 'さっきの話は?', text: 'さっきの話は?' }, { label: '何点だった?', text: '何点だった?' }, { label: '性格は?', text: 'どんな性格?' },
]);
// マスモンを呼ぶ遊びの定型文(2026-10-07・ユーザー指示「マスモンいれてーとかマスモン出せないとか」)。共通の最後に並べる
const RHYTHM_MULTI_CHAT_BUDDY_STAMPS = Object.freeze(['マスモン入れて!', 'マスモン入れたよ!', 'マスモンうまい!', 'マスモン出せない…', '無料おわった…', '券がない…', '席ゆずるね!']);
const RHYTHM_MULTI_CHAT_COMMON_STAMPS = Object.freeze(['よろしく!', 'ありがとう!', 'ナイス!', 'もう1回!', 'おつかれ!', 'すごい!', 'ドンマイ!', 'またね!', ...RHYTHM_MULTI_CHAT_BUDDY_STAMPS]);
const rhythmMultiStampsFor = (phase) => {
  const list = [...(RHYTHM_MULTI_CHAT_STAMPS_BY_PHASE[phase] || []), ...RHYTHM_MULTI_CHAT_COMMON_STAMPS, ...RHYTHM_MULTI_CHAT_STAMPS];
  return list.filter((text, i) => text.length <= RHYTHM_MULTI_CHAT_MAX_LENGTH && list.indexOf(text) === i);
};
// 発言は、その人のカードの上へ吹き出しでしばらく出す(チャットを開いていなくても気づける)
const RHYTHM_MULTI_CHAT_BUBBLE_MS = 6000;
// 呼んだマスモンのおしゃべり。同じ子が続けて話さない間隔と、人の発言へ返事をしてよい新しさ
const RHYTHM_MULTI_CPU_TALK_GAP_MS = 2500;
const RHYTHM_MULTI_CPU_REPLY_FRESH_MS = 8000;
// 部屋が静かなまま、これだけ過ぎると、ときどきひとりごとを言う
const RHYTHM_MULTI_CPU_IDLE_QUIET_MS = 15000;
// 聞き返して返事を待つ時間と、マスモンどうしが話す間隔(2026-10-08・会話らしくする)
const RHYTHM_MULTI_CPU_AWAIT_MS = 60000;
const RHYTHM_MULTI_CPU_BANTER_GAP_MS = 15000;
const RHYTHM_MULTI_ROOM_TOPIC = 'realtime:mhb-room-';
const RHYTHM_MULTI_LOBBY_TOPIC = 'realtime:mhb-lobby-';
// 刻みの数え方(2026-10-17・社長の決定「マルチは部屋の中で版をそろえる」)。新しい数え方の端末は、受付と部屋の通信路の名前に v2- を付けて分ける。
// 古い版のアプリとは同じ部屋に入らない(スコアの物差しが違う人どうしで比べないため)。プライベートの合言葉も版ごとに別の部屋になる
const rhythmMultiTopicTag = () => (typeof rhythmTickRulesActive === 'function' && rhythmTickRulesActive() ? 'v2-' : '');
const RHYTHM_MULTI_LOBBY_ANNOUNCE_MS = 2000;
const RHYTHM_MULTI_LOBBY_LISTEN_MS = 3500;
const RHYTHM_MULTI_LOBBY_FRESH_MS = 6000;
// 1人きりの部屋をほかの部屋へまとめるのは、最近この時間だれも見ていないときだけ(ライブ中の仲間とはぐれないため)
const RHYTHM_MULTI_MERGE_QUIET_MS = 5 * 60 * 1000;
// 途中でやめた人が公開ルームへ入れない時間。新しい保存キー(既存のキーは触らない)
const RHYTHM_MULTI_PENALTY_KEY = 'mh_rhythm_multi_penalty_v1';
const RHYTHM_MULTI_PENALTY_MS = 3 * 60 * 1000;
const RHYTHM_MULTI_MODES = Object.freeze(['private', 'free', 'veteran']);
const RHYTHM_MULTI_MODE_LABELS = Object.freeze({ private: 'プライベート', free: 'フリー', veteran: 'ベテラン' });
const RHYTHM_MULTI_PHASES = Object.freeze(['matching', 'select', 'ready', 'playing', 'result']);
// 「おまかせ」を選んだしるし(曲の id とぶつからない文字)
const RHYTHM_MULTI_OMAKASE = '*';
// 対戦のライブで重ねる見た目(オプションの見た目のおまかせ「軽さ優先」と同じ中身。保存してある設定は書き換えない)
// 対戦の演出の段階の選択肢(難易度えらびの画面に並べる)。id は RHYTHM_MULTI_LOOK_LEVELS と同じ
const RHYTHM_MULTI_LOOK_CHOICES = Object.freeze([
  { id: 'LIGHT', label: '軽め' }, { id: 'STANDARD', label: '標準' }, { id: 'VIVID', label: '華やか' }, { id: 'OWN', label: 'いつもの' },
]);
const RHYTHM_MULTI_LIGHT_LOOK = Object.freeze({ ...((RHYTHM_LOOK_PRESETS.find((preset) => preset.id === 'LIGHT') || {}).values || {}) });
// ライブの報酬(周回・ビートP)の人数ボーナス。参加した人が1人ふえるごとに+50%(2人1.5倍〜5人3倍。2026-10-02・ユーザー指示)
// 呼んだマスモン(CPU)は人より少なく、1体あたり+5%(2026-10-07・ユーザー指示「ボーナスが強すぎる。1体あたり5%ずつに」。はじめは+30/20/10/10%だった)。
// count は参加者の数(人+CPU)、cpus はそのうちの CPU の数
const RHYTHM_MULTI_REWARD_STEP = 0.5;
const RHYTHM_MULTI_CPU_REWARD_STEPS = Object.freeze([0.05, 0.05, 0.05, 0.05]);
const rhythmMultiRewardScale = (count, cpus = 0) => {
  const n = Math.max(1, Math.min(RHYTHM_MULTI_ROOM_MAX, Math.floor(Number(count) || 1)));
  const c = Math.max(0, Math.min(n - 1, Math.floor(Number(cpus) || 0)));
  const cpuBonus = RHYTHM_MULTI_CPU_REWARD_STEPS.slice(0, c).reduce((a, b) => a + b, 0);
  return Math.round((1 + RHYTHM_MULTI_REWARD_STEP * (n - c - 1) + cpuBonus) * 100) / 100;
};
// 連続ボーナス(2026-10-03・ユーザー指示「1曲毎に10%、上限100%」)。続けて遊んだライブの何曲目か(streak)で
// (前のライブの全員がまた参加していれば続く。メンバーが増えても続き、だれかが抜けたら1に戻る)、
// 2曲目+10%・3曲目+20%…11曲目より後は+100%。人数ボーナスに掛け合わせて、周回報酬とビートPに使う
const RHYTHM_MULTI_STREAK_STEP = 0.1;
// フリーマッチでひとりのまま待っているとき、プライベートルームを勧めるまでの時間
const RHYTHM_MULTI_ALONE_HINT_MS = 45000;
const RHYTHM_MULTI_STREAK_MAX_BONUS = 1;
const rhythmMultiStreakBonus = (streak) => {
  const v = Number(streak);
  const n = Number.isFinite(v) ? Math.max(1, Math.floor(v)) : 1;
  return Math.min(RHYTHM_MULTI_STREAK_MAX_BONUS, Math.round(RHYTHM_MULTI_STREAK_STEP * (n - 1) * 100) / 100);
};
// 部屋の見出しに出す回数ボーナスの文(2026-11-07)。いまの連続の曲数と、同じメンバーで続けたときの次の曲のごほうび
const rhythmMultiStreakNextText = (streak) => {
  const n = Math.max(1, Math.floor(Number(streak) || 1));
  const next = Math.round(rhythmMultiStreakBonus(n + 1) * 100);
  return n >= 2 ? `連続${n}曲 ・ 次の曲+${next}%` : `次の曲も続けると+${next}%`;
};
// 人数ボーナス × 連続ボーナス。表示に使うので小数2けたで丸める
const rhythmMultiTotalScale = (count, streak, cpus = 0) => Math.round(rhythmMultiRewardScale(count, cpus) * (1 + rhythmMultiStreakBonus(streak)) * 100) / 100;
// 「メンバーの成績」に出す判定の並び(演奏側の RHYTHM_JUDGMENT_IDS と同じ順)
const RHYTHM_MULTI_JUDGMENT_IDS = Object.freeze(['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD', 'BAD', 'MISS']);

const rhythmMultiMakeCode = () => {
  let code = '';
  for (let i = 0; i < RHYTHM_MULTI_CODE_LENGTH; i += 1) {
    code += RHYTHM_MULTI_CODE_CHARS[Math.floor(Math.random() * RHYTHM_MULTI_CODE_CHARS.length)];
  }
  return code;
};
// 入力されたコードを整える。使える文字だけを残し、4文字にそろわなければ空文字を返す
const rhythmMultiNormalizeCode = (text) => {
  const code = String(text == null ? '' : text).toUpperCase().split('')
    .filter((ch) => RHYTHM_MULTI_CODE_CHARS.includes(ch)).join('');
  return code.length === RHYTHM_MULTI_CODE_LENGTH ? code : '';
};
const rhythmMultiMakeId = (head = 'p') => `${head}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const rhythmMultiText = (value, max) => String(value == null ? '' : value).replace(/[\u0000-\u001f]/g, '').slice(0, max);
// 相棒の染め色(部位ごと)。濃さの「@NN」も通す(2026-10-19・消すと濃さを付けた部位の色が読めなくなっていた)。
// 染めていない部位は空のまま残す(詰めると、うしろの色が前の部位へずれる)
const rhythmMultiColorId = (c) => rhythmMultiText(c, 24).replace(/[^A-Za-z0-9_#:@.-]/g, '');
const rhythmMultiInt = (value, max) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};
// 部屋の並び(部屋主が先頭)。全員が同じ並びを得る
// 呼んだマスモン(CPU)は人のうしろに並べる。5人を超えたら、うしろの CPU から外れる(人が優先。2026-10-07・ユーザー指示「1人1体まで呼べる」)
const rhythmMultiSortMembers = (members) => members.slice().sort((a, b) =>
  ((a.cpu ? 1 : 0) - (b.cpu ? 1 : 0)) || (a.joinedAt - b.joinedAt) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

// ---- 保存(途中でやめたときの入室待ち。保存が壊れていても既定値で動く) ----
const rhythmMultiPenaltyLeftMs = async () => {
  try {
    const saved = await storeGet(RHYTHM_MULTI_PENALTY_KEY, null);
    const until = saved && typeof saved === 'object' ? Number(saved.until) : 0;
    return Number.isFinite(until) ? Math.max(0, Math.min(RHYTHM_MULTI_PENALTY_MS, until - Date.now())) : 0;
  } catch (_) { return 0; }
};
const rhythmMultiPenaltyMark = async () => {
  try { await storeSet(RHYTHM_MULTI_PENALTY_KEY, { until: Date.now() + RHYTHM_MULTI_PENALTY_MS }); } catch (_) { /* 保存できなくても対戦は続ける */ }
};

// ---- 結果の集計(協力スコア) ----
// 1曲ぶん。ライブに参加した人(participants)の平均スコアでチームのランクを決める。
// やめた人・途中で抜けた人は0点として平均に入れる。MVP は、最後まで演奏した人の最高スコア(同点は先に入った人)
const rhythmMultiTeamResult = (members, round, participants, closed = false) => {
  const ids = Array.isArray(participants) && participants.length ? participants : members.map((m) => m.id);
  const rows = ids.map((id) => {
    const m = members.find((x) => x.id === id) || { id, name: '(抜けた人)', icon: '', frame: '', gone: true };
    return { m, res: m.res && m.res.startId === round ? m.res : null };
  });
  // closed … 結果の段に入った(ホストが締めた・上限時間を過ぎた)。まだ結果の無い人は待たない
  const waiting = !closed && rows.some((r) => !r.res && !r.m.gone);
  const scores = rows.map((r) => (r.res && !r.res.quit ? r.res.score : 0));
  const average = scores.length ? Math.floor(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  let mvpId = null;
  let best = 0;
  rows.forEach((r) => { if (r.res && !r.res.quit && r.res.score > best) { best = r.res.score; mvpId = r.m.id; } });
  return { rows, waiting, average, mvpId, rank: scores.length ? rhythmRankForScore(average) : null };
};

// ---- 部屋の音(2026-11-20 音の点検 F2・F3)。鳴らすのはノーツの音と同じ出口(RHYTHM_NOTE_SE_RUNTIME.playCue)。守りもノーツの音と同じ ----
// F2 人・マスモンが加わった: 部屋ごとに一度でも見た人を覚え、初めて見た人(自分以外)が増えたら1回。部屋に入った直後・画面を開き直した直後は、
// いる人を覚えるだけで鳴らさない(自分が入ったときに、先にいた人の数だけ鳴らさない)。抜けて戻った人・通信のゆらぎで消えて戻った人でも鳴らさない
const rhythmMultiJoinCue = (memo, code, ids, selfId) => {
  if (!memo || !code) return false;
  const list = (Array.isArray(ids) ? ids : []).filter((id) => id && id !== selfId);
  if (memo.code !== code) { memo.code = code; memo.seen = new Set(list); return false; }
  let fresh = false;
  list.forEach((id) => { if (!memo.seen.has(id)) { memo.seen.add(id); fresh = true; } });
  return fresh;
};
// F3 みんなの結果で MVP を発表する音: 結果が出そろって MVP が決まったところで、ライブ(round)ごとに1回
const rhythmMultiMvpCueRound = (memo, round, shown, waiting, mvpId) => {
  if (!memo || !round || !shown || waiting || !mvpId || memo.round === round) return '';
  memo.round = round;
  return round;
};

// ---- 受け取った知らせを、安全な形へ作り直す。知らない形・壊れた値は捨てる ----
const rhythmMultiCleanRoom = (raw) => {
  if (!raw || typeof raw !== 'object' || !RHYTHM_MULTI_PHASES.includes(raw.ph)) return null;
  return {
    phase: raw.ph,
    round: rhythmMultiText(raw.rd, 40),
    songId: rhythmMultiText(raw.sg, 60),
    left: rhythmMultiInt(raw.lf, 600),
    // 残り0秒と「制限時間なし」を分ける(0秒を「なし」と読むと、時間切れの扱いが動かなくなる)
    hasDeadline: raw.dl === 1,
    selectSec: rhythmMultiNormalizeSelectSec(raw.ss),
    participants: Array.isArray(raw.pt) ? raw.pt.slice(0, RHYTHM_MULTI_ROOM_MAX).map((id) => rhythmMultiText(id, 40)).filter(Boolean) : [],
  };
};
const rhythmMultiCleanMessage = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const id = rhythmMultiText(raw.id, 40);
  if (!id) return null;
  const out = { t: raw.t, id };
  if (raw.t === 'hb') {
    out.name = rhythmMultiText(raw.name, 12) || '名無しのブリーダー';
    out.level = rhythmMultiInt(raw.level, 9999);
    out.joinedAt = rhythmMultiInt(raw.joinedAt, 9e15);
    out.icon = rhythmMultiText(raw.icon, 60);
    out.frame = rhythmMultiText(raw.frame, 40);
    // ブリーダーid(フレンド申請に使う。2026-10-03)。英数字と記号だけ通す
    out.bid = rhythmMultiText(raw.bid, 64).replace(/[^A-Za-z0-9_-]/g, '');
    out.pick = rhythmMultiText(raw.pick, 60);
    out.pickRound = rhythmMultiText(raw.pickRound, 40);
    out.readyRound = rhythmMultiText(raw.readyRound, 40);
    out.diff = rhythmMultiText(raw.diff, 20);
    out.playing = raw.playing === true;
    out.open = raw.open === true;
    out.mode = RHYTHM_MULTI_MODES.includes(raw.mode) ? raw.mode : 'private';
    if (raw.res && typeof raw.res === 'object') out.res = rhythmMultiCleanResult(raw.res);
    if (raw.room) out.room = rhythmMultiCleanRoom(raw.room);
    // 相棒(CPU。呼んだ人の端末が代わりに知らせる)。マスモンの種類(mb)と染色の色(mc)で、染めた姿を描く
    out.cpu = raw.cpu === 1 || raw.cpu === true;
    if (out.cpu) {
      out.owner = rhythmMultiText(raw.owner, 40);
      out.mb = rhythmMultiText(raw.mb, 40).replace(/[^A-Za-z0-9_-]/g, '');
      out.mc = Array.isArray(raw.mc) ? raw.mc.slice(0, 8).map(rhythmMultiColorId) : [];
      // 選んだ理由(相棒の気持ち。決まった短いコードだけ通す)
      out.pw = rhythmMultiText(raw.pw, 12).replace(/[^a-z]/g, '');
      // 助手(2026-11-07 助手とのセッション)。助手の id(小文字だけ)。マスモンなら空。古い端末はこの項目を捨てるだけ
      out.as = rhythmMultiText(raw.as, 20).replace(/[^a-z]/g, '');
    }
    return out;
  }
  if (raw.t === 'draw' || raw.t === 'start') {
    out.round = rhythmMultiText(raw.round, 40);
    out.songId = rhythmMultiText(raw.songId, 60);
    out.participants = Array.isArray(raw.participants) ? raw.participants.slice(0, RHYTHM_MULTI_ROOM_MAX).map((x) => rhythmMultiText(x, 40)).filter(Boolean) : [];
    // だれの希望の曲か(2026-11-10・おまかせのときは助手・マスモンの希望から)。古い端末は送らない・読み飛ばすだけ
    if (raw.t === 'draw') out.wb = rhythmMultiText(raw.wb, 40);
    return out.round && out.songId ? out : null;
  }
  if (raw.t === 'res') {
    out.res = rhythmMultiCleanResult(raw.res);
    return out.res ? out : null;
  }
  if (raw.t === 'chat') {
    out.name = rhythmMultiText(raw.name, 12) || '名無しのブリーダー';
    out.text = rhythmMultiText(raw.text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
    out.cid = rhythmMultiText(raw.cid, 40);
    // スタンプ(2026-11-11 で足した項目。顔 sf・言葉 sw の番号。古い版は送らない・知らない番号は捨てて言葉だけ出す)
    const sf = typeof multiStampCleanFace === 'function' ? multiStampCleanFace(raw.sf) : null;
    const sw = typeof multiStampCleanWord === 'function' ? multiStampCleanWord(raw.sw) : null;
    if (sf && sw) { out.sf = sf; out.sw = sw; }
    // 自由入力のスタンプ(sw が 'x')の文字は、受け取る側でも全角10文字へそろえる(2026-11-15 r1115-026。改造した相手が長い文字を送っても札に出さない)
    if (out.sw === 'x' && typeof multiStampCleanText === 'function') out.text = multiStampCleanText(out.text);
    return out.text && out.cid ? out : null;
  }
  if (raw.t === 'bye') return out;
  return null;
};
// 観戦の人のひとこと(wc)。中身はチャットと同じ形で確かめる(文字数・スタンプの番号・自由な言葉の長さ)。id は英数字だけ
const rhythmMultiCleanWatchChat = (raw) => {
  if (!raw || typeof raw !== 'object' || raw.t !== 'wc') return null;
  const m = rhythmMultiCleanMessage({ ...raw, t: 'chat' });
  if (!m) return null;
  const id = m.id.replace(/[^A-Za-z0-9_-]/g, '');
  return id ? { ...m, t: 'wc', id } : null;
};
const rhythmMultiCleanResult = (raw) => {
  if (!raw || typeof raw !== 'object') return null;
  const startId = rhythmMultiText(raw.startId, 40);
  if (!startId) return null;
  return {
    startId,
    score: rhythmMultiInt(raw.score, 1e12),
    maxCombo: rhythmMultiInt(raw.maxCombo, 100000),
    cleared: raw.cleared !== false,
    quit: raw.quit === true,
    diffId: rhythmMultiText(raw.diffId, 20),
    fc: rhythmMultiInt(raw.fc, 3),
    // 判定ごとの数(メンバーの成績)と FAST / SLOW。無ければ空
    j: Array.isArray(raw.j) ? RHYTHM_MULTI_JUDGMENT_IDS.map((_, k) => rhythmMultiInt(raw.j[k], 100000)) : null,
    fs: rhythmMultiInt(raw.fs, 100000),
    sl: rhythmMultiInt(raw.sl, 100000),
  };
};
// 受付用の通信路で流れる「ここに部屋があるよ」
const rhythmMultiCleanRoomNotice = (raw) => {
  if (!raw || typeof raw !== 'object' || raw.t !== 'room') return null;
  const code = rhythmMultiNormalizeCode(raw.code);
  const n = rhythmMultiInt(raw.n, RHYTHM_MULTI_ROOM_MAX);
  if (!(code && n >= 1 && n < RHYTHM_MULTI_ROOM_MAX)) return null;
  // 2026-11-07 社長「部屋に入るで一覧が見れるように」: 部屋主の名前・アイコン・ビートランク・段階を足した(hn/hi/hr/ph)。
  //   古い版は送らないので、無いときは空のまま(一覧では「部屋 ◯◯◯◯」と出す)。古い版はこの4つを読まずに捨てる
  // hb … 部屋主のブリーダーID(2026-11-08 モードえらびの「いまモンヒロビートにいる人」でフレンドの部屋を見分ける。足すだけ。古い版は送らない)
  return { code, n, hn: rhythmMultiText(raw.hn, 12), hi: rhythmMultiText(raw.hi, 60), hr: rhythmMultiInt(raw.hr, 9999),
    ph: raw.ph === 'select' ? 'select' : raw.ph === 'matching' ? 'matching' : '',
    hb: rhythmMultiText(raw.hb, 64).replace(/[^A-Za-z0-9_-]/g, '') };
};
// 部屋の一覧に並べる形(新しい順に聞いた部屋のうち、最近 freshMs 以内に知らせが来たもの)。人の多い順・同数は合言葉の順
const rhythmMultiRoomList = (rooms, now = Date.now(), freshMs = 8000, exceptCode = '') => Object.entries(rooms || {})
  .filter(([code, info]) => code !== exceptCode && info && now - info.seen <= freshMs)
  .map(([code, info]) => ({ code, n: info.n, hn: info.hn || '', hi: info.hi || '', hr: info.hr || 0, ph: info.ph || '', hb: info.hb || '' }))
  .sort((a, b) => (b.n - a.n) || (a.code < b.code ? -1 : 1));
// 受付で聞いた部屋のうち、いちばん人が多い部屋(同数ならコードの小さい順)。自分の部屋は除く
const rhythmMultiBestRoom = (rooms, exceptCode) => {
  const now = Date.now();
  const list = Object.entries(rooms)
    .filter(([code, info]) => code !== exceptCode && now - info.seen <= RHYTHM_MULTI_LOBBY_FRESH_MS)
    .map(([code, info]) => ({ code, n: info.n }));
  list.sort((a, b) => (b.n - a.n) || (a.code < b.code ? -1 : 1));
  return list.length ? list[0].code : null;
};

// ---- 通信(Supabase Realtime を Phoenix のことばで直接話す。ライブラリは足さない) ----
// 切れたら 2.5秒後につなぎ直す通信路(2026-12-22 総点検147番)。受付を聞くだけの所は、1度切れると「いま部屋はありません」のままだった。
//   openedAt() … つながった時刻(切れているあいだは 0)。onOpen はつながるたびに呼ぶ
const RHYTHM_MULTI_RECONNECT_MS = 2500;
const rhythmMultiKeepSocket = ({ topic, onOpen = () => {}, onMessage }) => {
  let sock = null; let timer = null; let stopped = false; let opened = 0;
  const connect = () => {
    if (stopped) return;
    sock = rhythmMultiOpenSocket({
      topic,
      onOpen: () => { if (stopped) return; opened = Date.now(); onOpen(); },
      onMessage,
      onClose: () => {
        opened = 0;
        if (stopped || timer) return;
        timer = setTimeout(() => { timer = null; try { if (sock) sock.close(); } catch (_) { /* 無視 */ } connect(); }, RHYTHM_MULTI_RECONNECT_MS);
      },
    });
  };
  connect();
  return {
    send(msg) { if (sock) sock.send(msg); },
    openedAt: () => opened,
    close() { stopped = true; opened = 0; if (timer) clearTimeout(timer); timer = null; if (sock) sock.close(); },
  };
};
// 部屋主の知らせは2秒ごと。つながってからこの時間は、0件でも「無い」と決めない(「探しています…」のまま)
const RHYTHM_MULTI_LOBBY_SETTLE_MS = 2500;
const rhythmMultiLobbySure = (sock) => { const at = sock.openedAt(); return at > 0 && Date.now() - at >= RHYTHM_MULTI_LOBBY_SETTLE_MS; };
const rhythmMultiOpenSocket = ({ topic, onOpen, onMessage, onClose }) => {
  let ws = null;
  let beatTimer = null;
  let ref = 0;
  let closed = false;
  const nextRef = () => String(++ref);
  const send = (event, payload, topicName) => {
    if (!ws || ws.readyState !== 1) return false;
    try { ws.send(JSON.stringify({ topic: topicName || topic, event, payload, ref: nextRef(), join_ref: '1' })); return true; } catch (_) { return false; }
  };
  try {
    ws = new WebSocket(`${SUPABASE_URL.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_KEY)}&vsn=1.0.0`);
  } catch (_) {
    setTimeout(() => { if (!closed) onClose(); }, 0);
    return { send: () => false, close: () => { closed = true; } };
  }
  ws.onopen = () => {
    // join_ref は join のときの ref('1')と同じにしておく
    try {
      ws.send(JSON.stringify({ topic, event: 'phx_join', payload: { config: { broadcast: { self: true, ack: false }, presence: { key: '' }, private: false } }, ref: '1', join_ref: '1' }));
    } catch (_) { /* 閉じたときに onClose が来る */ }
    beatTimer = setInterval(() => send('heartbeat', {}, 'phoenix'), 25000);
  };
  ws.onmessage = (event) => {
    let msg = null;
    try { msg = JSON.parse(event.data); } catch (_) { return; }
    if (!msg || msg.topic !== topic) return;
    if (msg.event === 'phx_reply' && msg.ref === '1') {
      if (msg.payload && msg.payload.status === 'ok') onOpen(); else onClose();
    } else if (msg.event === 'broadcast' && msg.payload && msg.payload.event === 'msg') {
      onMessage(msg.payload.payload);
    } else if (msg.event === 'phx_close' || msg.event === 'phx_error') {
      onClose();
    }
  };
  ws.onclose = () => { if (beatTimer) clearInterval(beatTimer); beatTimer = null; if (!closed) onClose(); };
  ws.onerror = () => { /* onclose がそのあとに来る */ };
  return {
    send: (payload) => send('broadcast', { type: 'broadcast', event: 'msg', payload }),
    close: () => {
      closed = true;
      if (beatTimer) clearInterval(beatTimer);
      beatTimer = null;
      try { ws.close(); } catch (_) { /* すでに閉じている */ }
    },
  };
};

// ---- 部屋の状態(React の外に置く) ----
// 結果のなかで、ミスが占める割合(判定の数がなければ 0)。マスモンが「ミス多めだったね」と励ますかの目安
const rhythmMultiMissRate = (res) => {
  const j = res && Array.isArray(res.j) ? res.j : null;
  if (!j || j.length < RHYTHM_MULTI_JUDGMENT_IDS.length) return 0;
  const total = j.reduce((sum, n) => sum + (Number(n) || 0), 0);
  return total > 0 ? (Number(j[RHYTHM_MULTI_JUDGMENT_IDS.length - 1]) || 0) / total : 0;
};
const RHYTHM_MULTI = (() => {
  const listeners = new Set();
  const startListeners = new Set();
  let s = null;
  let socket = null;
  let lobby = null; // { kind, socket, rooms, lastAnnounce }
  let hbTimer = null;
  let sweepTimer = null;
  let reconnectTimer = null;
  let catalog = []; // 抽選に使う曲の id(画面から渡してもらう)
  let durations = {}; // 曲の長さ(ミリ秒)。ライブが終わらない人を待ち続けないための上限に使う
  // 相棒(CPU)の演奏と選曲を作る関数(画面から渡してもらう)。play({ songId, diffId }) → 演奏の結果 / pick(catalog) → 曲の id
  let cpuBrain = null;
  // 部屋主として使う選曲の制限時間(端末に残した前回の値。無ければ30秒)
  let selectSecPref = RHYTHM_MULTI_SELECT_SEC_DEFAULT;
  let selectSecLoaded = false;
  const loadSelectSecPref = () => {
    if (selectSecLoaded) return;
    selectSecLoaded = true;
    Promise.resolve().then(() => storeGet(RHYTHM_MULTI_SELECT_SEC_KEY, null)).then((saved) => {
      selectSecPref = rhythmMultiNormalizeSelectSec(saved);
      // 部屋を作った直後に読み終えたとき、まだ自分で変えていなければ前回の値にそろえる
      if (s && !s.selectSecTouched && s.room.phase === 'matching') { s.room = { ...s.room, selectSec: selectSecPref }; emit(); }
    }).catch(() => {});
  };
  // アプリを閉じる・別のページへ移るときに「抜けます」を送る(ほかの人がすぐ気づけるように)。
  // 送れない閉じ方(強制終了など)のときは、上の上限時間で抜けた扱いになる
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => {
      if (s && socket) { socket.send({ t: 'bye', id: s.selfId }); s.cpus.forEach((c) => socket.send({ t: 'bye', id: c.id })); }
    });
  }
  const emit = () => { listeners.forEach((fn) => { try { fn(); } catch (_) { /* 画面側の失敗で通信を止めない */ } }); };
  // ライブ中の人は演奏のあいだ何も送ってこないので、ライブの上限時間(曲の長さ+ゆとり)までは抜けた扱いにしない
  // 自分が呼んだ相棒は、自分の端末が知らせているので、自分と同じく常にいる扱い
  const alive = () => (s ? Object.values(s.members).filter((m) => Date.now() - m.seen <= RHYTHM_MULTI_ALIVE_MS || m.id === s.selfId
    || s.cpus.some((c) => c.id === m.id)
    || (m.playing && s.room.phase === 'playing' && Date.now() < s.playUntil)) : []);
  const ordered = () => rhythmMultiSortMembers(alive()).slice(0, RHYTHM_MULTI_ROOM_MAX);
  const selfMember = () => (s ? s.members[s.selfId] : null);
  const isHostNow = () => { const o = ordered(); return !!s && o.length > 0 && o[0].id === s.selfId; };
  // ---- 演奏中の札(RhythmMultiLiveBoard)のための、スコアとコンボの知らせ ----
  // s.live = { round, ids(人の参加者・入った順), rows{id:{s,c}}, done }。部屋の画面の更新(emit)は起こさず、札だけへ知らせる
  let liveTimer = null;
  const liveListeners = new Set();
  const liveEmit = () => { liveListeners.forEach((fn) => { try { fn(); } catch (_) { /* 札の失敗で通信を止めない */ } }); };
  const liveStop = () => { if (liveTimer) clearInterval(liveTimer); liveTimer = null; };
  // 自分のいまのスコアとコンボを、演奏画面の「読むだけの窓」(RHYTHM_PLAY_WATCH)から読んで送る。前に送った値と同じなら送らない(ポーズ中など)
  const liveSend = () => {
    const me = selfMember();
    if (!s || !me || !me.playing || !s.live) { liveStop(); return; }
    const watch = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
    const h = watch && watch.hud ? watch.hud.get() : null;
    if (!h) return;
    const sc = rhythmMultiInt(h.score, RHYTHM_MULTI_LIVE_SCORE_MAX);
    const cb = rhythmMultiInt(h.combo, RHYTHM_MULTI_LIVE_COMBO_MAX);
    const mine = s.live.rows[s.selfId];
    if (mine && mine.s === sc && mine.c === cb) return;
    s.live.rows[s.selfId] = { s: sc, c: cb };
    if (socket) socket.send({ t: 'pg', id: s.selfId, r: s.live.round, s: sc, c: cb });
    liveEmit();
  };
  // ほかの人の pg。いまの回の、人の参加者のものだけ受ける(数は上限で切る)。自分のぶんは送るときに入れてあるので、返りは捨てる
  const liveReceive = (raw) => {
    if (!s || !s.live || s.live.done || raw.r !== s.live.round) return;
    const id = rhythmMultiText(raw.id, 40);
    if (!id || id === s.selfId || !s.live.ids.includes(id)) return;
    const sc = rhythmMultiInt(raw.s, RHYTHM_MULTI_LIVE_SCORE_MAX);
    const cb = rhythmMultiInt(raw.c, RHYTHM_MULTI_LIVE_COMBO_MAX);
    const prev = s.live.rows[id];
    if (prev && prev.s === sc && prev.c === cb) return;
    s.live.rows[id] = { s: sc, c: cb };
    liveEmit();
  };
  // ---- 観戦(送る側) ----
  // 演奏のループには一切触らない。見られている1人だけ、ループの外の setInterval(1秒)で、演奏画面の読むだけの窓(hud)から
  // スコア・コンボ・判定の数・ライフ・曲の位置を読んで pg に足して送る。観戦の人がいなければ何もしない(印を読むだけ)。
  // 観戦の人は部屋のメンバーではない(hb を送らない。5人の枠・結果・報酬・ランキングに入らない)
  let watchTimer = null; let watchAdTimer = null; let watchAdSocket = null; let watchFeed = null;
  let watchAllow = true; let watchAllowLoaded = false; let watchAllowPromise = null;
  // 保存の読み込みは1回。画面のつまみの表示を、読み終えてから合わせられるよう Promise を返す
  const loadWatchAllow = () => {
    if (watchAllowLoaded) return watchAllowPromise;
    watchAllowLoaded = true;
    watchAllowPromise = Promise.resolve().then(() => storeGet(RHYTHM_WATCH_KEY, null)).then((saved) => {
      watchAllow = !(saved && typeof saved === 'object' && saved.allow === false);
      return watchAllow;
    }).catch(() => watchAllow);
    return watchAllowPromise;
  };
  const watchersNow = () => {
    if (!s || !s.watchers) return [];
    const now = Date.now();
    return Object.keys(s.watchers).filter((id) => s.watchers[id].until > now);
  };
  // 譜面を送る(判定の束 j)は、見られている1人だけ。端末が重い(フレームが40枚/秒を切る状態が2秒続く)ときは、数字だけに落とす
  let watchLite = false; let watchLowCount = 0; let watchFrames = -1; let watchFramesAt = 0;
  const watchJdOff = () => { if (typeof RHYTHM_PLAY_WATCH !== 'undefined') { RHYTHM_PLAY_WATCH.jd = null; RHYTHM_PLAY_WATCH.jx = null; } };
  const watchStop = () => { if (watchTimer) clearInterval(watchTimer); watchTimer = null; watchJdOff(); watchLite = false; watchLowCount = 0; watchFrames = -1; };
  const watchAdStop = () => {
    if (watchAdTimer) { clearTimeout(watchAdTimer); clearInterval(watchAdTimer); }
    watchAdTimer = null;
    if (watchAdSocket) { try { watchAdSocket.close(); } catch (_) { /* 無視 */ } }
    watchAdSocket = null;
  };
  // 見られている1人が、1秒ごとに送る pg(スコア・コンボに、曲の位置 p・判定の数 k・ライフ l を足す)。fin=最後の1通
  const watchSend = (fin = false) => {
    if (!s || !s.live || s.live.done || !socket) { watchStop(); return; }
    const now = Date.now();
    if (!watchersNow().some((id) => s.watchers[id].f === s.selfId)) { watchStop(); return; }
    const watch = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
    const h = watch && watch.hud ? watch.hud.get() : null;
    if (!h) return;
    const msg = {
      t: 'pg', id: s.selfId, r: s.live.round,
      s: rhythmMultiInt(h.score, RHYTHM_MULTI_LIVE_SCORE_MAX), c: rhythmMultiInt(h.combo, RHYTHM_MULTI_LIVE_COMBO_MAX),
      p: rhythmMultiInt(watch.timeMs, 36e5), l: rhythmMultiInt(h.life, 100000), at: now,
    };
    if (h.counts) msg.k = RHYTHM_MULTI_JUDGMENT_IDS.map((id) => rhythmMultiInt(h.counts[id], 100000));
    // 端末の重さ: 1秒でフレームが何枚進んだか。40枚/秒を切る状態が2回続いたら、譜面は送らず数字だけにする(その回の終わりまで)
    if (watch && typeof watch.frames === 'number') {
      if (watchFrames >= 0 && now > watchFramesAt) {
        const moved = watch.frames - watchFrames;
        const fps = moved * 1000 / (now - watchFramesAt);
        // フレームが1枚も進んでいない間(曲の紹介・読み込み・ポーズ)は、重い端末とは数えない
        if (moved > 0) watchLowCount = fps < 40 ? watchLowCount + 1 : 0;
        if (watchLowCount >= 2) watchLite = true;
      }
      watchFrames = watch.frames; watchFramesAt = now;
    }
    // 判定をためる箱が消えていたら、用意し直す(2026-11-15 r1115-204 本番「タップしたときの判定が出てない」)。
    //   2曲目からは、曲の始まりで箱を用意した直後に、前の曲の演奏画面が閉じるときに箱を消していた(曲の位置・判定の数は届くのに、どのノーツをどう叩いたかが届かなかった)
    if (!watchLite && watch && watch.jd === null) { watch.jd = []; watch.jx = []; }
    if (watchLite) { watchJdOff(); msg.lt = 1; }
    else if (watch && Array.isArray(watch.jd)) {
      // ためた判定をまとめて1通に(ノーツ番号と判定の番号が交互に並ぶ。多すぎるときは新しい側だけ)
      const jd = watch.jd;
      if (jd.length > 240) jd.splice(0, jd.length - 240);
      if (jd.length) msg.j = jd.splice(0, jd.length);
      // 判定の文字(ぴったりの虹色・FAST/SLOW)を観戦でも同じに出すための印。別の配列にして、古い版は読み飛ばすだけ(判定の番号の並びは変えない)
      const jx = Array.isArray(watch.jx) ? watch.jx : null;
      if (jx && jx.length) { if (jx.length > 240) jx.splice(0, jx.length - 240); msg.jx = jx.splice(0, jx.length); }
    }
    if (fin === true) msg.fin = 1;
    socket.send(msg);
  };
  const watchSync = () => {
    const focused = !!s && !!s.live && !s.live.done && watchersNow().some((id) => s.watchers[id].f === s.selfId);
    if (focused && !watchTimer) {
      watchLite = false; watchLowCount = 0; watchFrames = -1;
      if (typeof RHYTHM_PLAY_WATCH !== 'undefined') { RHYTHM_PLAY_WATCH.jd = []; RHYTHM_PLAY_WATCH.jx = []; }   // ここから、判定を1件ずつためる(見られている間だけ)
      watchTimer = setInterval(watchSend, RHYTHM_WATCH_LIVE_MS); watchSend();
    }
    else if (!focused && watchTimer) watchStop();
  };
  // 観戦の人の「見ています」(wt)。演奏中でも pg と同じく先頭で受けて、印を1つ立てるだけ(部屋の画面の更新はしない)。
  // 演奏している人は、曲・参加者を教える wi を返す(観戦の人は途中から入るので、曲と顔ぶれを知らない)
  const watchHear = (raw) => {
    if (!s || !socket || !s.live || s.live.done) return;   // 自分が演奏していないあいだは何もしない(待機の人の「見ています」で枠を使わない)
    const id = rhythmMultiText(raw.id, 40).replace(/[^A-Za-z0-9_-]/g, '');
    if (!id || id === s.selfId) return;
    if (!watchAllow && !s.members[id]) return;   // 観戦を許していない部屋でも、部屋のメンバー(待機中の人)には見せる
    const now = Date.now();
    Object.keys(s.watchers).forEach((wid) => { if (s.watchers[wid].until <= now) delete s.watchers[wid]; });   // 期限が切れた人は消してから数える(戻ってきた人も10人の数え直しを通る)
    let w = s.watchers[id];
    if (!w) {
      if (watchersNow().length >= RHYTHM_WATCH_MAX) { if (s.live && !s.live.done) socket.send({ t: 'wi', id: s.selfId, to: id, full: 1 }); return; }
      w = { first: now, until: 0, f: '', repliedAt: 0 };
      s.watchers[id] = w;
    }
    w.until = now + RHYTHM_WATCH_TTL_MS;
    w.f = rhythmMultiText(raw.f, 40);
    if (s.live && !s.live.done && now - w.repliedAt >= 4000) {
      w.repliedAt = now;
      // 顔ぶれ(pt)は、その人への最初の1回と、回が変わったときだけ。ふだんの返事は曲と自分の点だけ(量を減らす)
      const sendPt = w.ptRound !== s.live.round;
      w.ptRound = s.live.round;
      // 値が変わらないあいだ pg は送らないので、新しく見に来た人が全員の点を知れるよう、自分のいまの点も添える
      const watchGlobal = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
      const nowHud = watchGlobal && watchGlobal.hud ? watchGlobal.hud.get() : null;
      socket.send({
        t: 'wi', id: s.selfId, to: id, r: s.live.round, sg: s.room.songId,
        ...(nowHud ? { sc: rhythmMultiInt(nowHud.score, RHYTHM_MULTI_LIVE_SCORE_MAX), cb: rhythmMultiInt(nowHud.combo, RHYTHM_MULTI_LIVE_COMBO_MAX) } : {}),
        ...(sendPt ? { pt: s.live.ids.slice(0, RHYTHM_MULTI_ROOM_MAX).map((pid) => {
          const m = s.members[pid] || {};
          return { i: pid, n: rhythmMultiText(m.name, 12), a: rhythmMultiText(m.icon, 60), f: rhythmMultiText(m.frame, 40), d: rhythmMultiText(m.diff, 20) };
        }) } : {}),
      });
    }
    watchSync();
  };
  // 観戦の人のひとこと(wc・r1115-189)。演奏のループには入れない。演奏中は小さな控えに入れるだけで画面は更新せず、終わってからチャットへ足す
  const watchChatAdd = (msg) => {
    if (!s || s.chat.some((c) => c.cid === msg.cid)) return false;
    s.chat.push({ cid: msg.cid, id: msg.id, name: msg.name, text: msg.text, at: Date.now(), w: 1, ...(msg.sf ? { sf: msg.sf, sw: msg.sw } : {}) });
    if (s.chat.length > RHYTHM_MULTI_CHAT_KEEP) s.chat.splice(0, s.chat.length - RHYTHM_MULTI_CHAT_KEEP);
    return true;
  };
  const watchChatHear = (raw) => {
    if (!s) return;
    const msg = rhythmMultiCleanWatchChat(raw);
    if (!msg || s.members[msg.id] || msg.id === s.selfId) return;   // 部屋の人の id を名乗る観戦のひとことは出さない
    if (msg.sf && !MULTI_STAMP.accept(msg.id)) return;   // スタンプは部屋の人と同じく1人2秒に1個まで
    const me = selfMember();
    if (me && me.playing) {
      const hold = s.watchChatHold || (s.watchChatHold = []);
      if (!hold.some((c) => c.cid === msg.cid)) hold.push(msg);
      if (hold.length > RHYTHM_WATCH_CHAT_HOLD_MAX) hold.shift();
      return;
    }
    if (watchChatAdd(msg)) emit();
  };
  // 演奏中の部屋を、観戦の一覧(受付の通信路)へ知らせる。人の参加者のうち id がいちばん小さい1人だけが、ライブが始まって少したってから
  // 受付へつなぎ、10秒ごとに「演奏中の部屋(wroom)」を送る。自分の演奏が終わったら閉じる。フリーの部屋で、観戦を許しているときだけ
  const watchAdStart = () => {
    watchAdStop();
    if (!s || !s.live || s.mode !== 'free' || !watchAllow) return;
    const first = s.live.ids.slice().sort()[0];
    if (first !== s.selfId) return;
    const code = s.code;
    watchAdTimer = setTimeout(() => {
      watchAdTimer = null;
      if (!s || s.code !== code || !s.live || s.live.done) return;
      const send = () => {
        const me = selfMember();
        if (!s || !me || !s.live || s.live.done || !watchAdSocket) { watchAdStop(); return; }
        watchAdSocket.send({ t: 'wroom', code: s.code, n: s.live.ids.length, hn: me.name, hi: me.icon, hr: me.level, hb: me.bid || undefined, sg: s.room.songId });
      };
      watchAdSocket = rhythmMultiKeepSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + 'free',
        onOpen: () => { if (watchAdTimer) clearInterval(watchAdTimer); watchAdTimer = setInterval(send, RHYTHM_WATCH_AD_MS); send(); },
        onMessage: () => {},
      });
    }, 4000);
  };
  const roomPayload = () => {
    const r = s.room;
    return { ph: r.phase, rd: r.round, sg: r.songId, lf: r.deadline ? Math.max(0, Math.ceil((r.deadline - Date.now()) / 1000)) : 0, dl: r.deadline ? 1 : 0, ss: rhythmMultiNormalizeSelectSec(r.selectSec), pt: r.participants };
  };
  // 演奏中は送らない(2026-10-03・ユーザー指示「演奏中の通信は止める」)。force はライブ開始の知らせだけ
  const sendHb = (force = false) => {
    const me = selfMember();
    if (!s || !socket || !me) return;
    if (me.playing && !force) return;
    socket.send({
      t: 'hb', id: s.selfId, name: me.name, level: me.level, joinedAt: me.joinedAt, icon: me.icon, frame: me.frame, bid: me.bid || undefined,
      pick: me.pick, pickRound: me.pickRound, readyRound: me.readyRound, diff: me.diff, playing: me.playing,
      open: me.open, mode: s.mode, res: me.res || undefined, room: isHostNow() ? roomPayload() : undefined,
    });
    sendCpuHb();
  };
  // 自分が呼んだ相棒のぶんの知らせ。相棒は部屋主にならない(呼んだ時刻が joinedAt なので、呼んだ人より必ず後)
  // 1人で何体も呼べる(2026-10-07・ユーザー指示「無料枠と券がある分だけ入れられる」)。s.cpus = [{ id, masuId, callId }](callId は呼んだ1回ごとの控えの id。曲が始まった・部屋を出たを cpuBrain へ知らせるときに渡す)
  const myCpu = (id) => (s && s.cpus.some((c) => c.id === id) ? s.members[id] : null);
  const sendCpuHb = () => { if (s) s.cpus.forEach((x) => sendOneCpuHb(x.id)); };
  const sendOneCpuHb = (cpuId) => {
    const c = myCpu(cpuId);
    if (!c || !socket) return;
    socket.send({
      t: 'hb', id: c.id, name: c.name, level: c.level, joinedAt: c.joinedAt, icon: '', frame: '',
      pick: c.pick, pickRound: c.pickRound, readyRound: c.readyRound, diff: c.diff, playing: c.playing,
      open: false, mode: s.mode, res: c.res || undefined, cpu: 1, owner: s.selfId, mb: c.mb, mc: c.mc, pw: c.pickWhy || '', as: c.as || undefined,
    });
  };
  // 相棒の結果を作って知らせる(自分の演奏が終わったとき。自分が参加していないライブなら始まってすぐ)
  const reportCpuResult = (round) => { if (s) s.cpus.slice().forEach((x) => reportOneCpuResult(round, x)); };
  const reportOneCpuResult = (round, x) => {
    const c = myCpu(x.id);
    if (!c || !round || !c.playing || (c.res && c.res.startId === round)) return;
    let result = null;
    const humans = Math.max(1, ordered().filter((m) => !m.cpu).length);
    try { result = cpuBrain && cpuBrain.play ? cpuBrain.play({ songId: s.room.songId, diffId: c.diff, masuId: x.masuId, round, humans }) : null; } catch (_) { result = null; }
    c.res = rhythmMultiCleanResult({
      startId: round, score: result && result.score, maxCombo: result && result.maxCombo, cleared: true, quit: false, diffId: c.diff,
      fc: result ? (result.allMarvelous ? 3 : result.allExcellent ? 2 : result.fullCombo ? 1 : 0) : 0,
      j: result && result.judgments ? RHYTHM_MULTI_JUDGMENT_IDS.map((id) => result.judgments[id]) : null,
      fs: result && result.fast, sl: result && result.slow,
    });
    c.playing = false;
    if (socket) socket.send({ t: 'res', id: c.id, res: c.res });
  };
  const stopTimers = () => {
    if (hbTimer) clearInterval(hbTimer);
    liveStop(); watchStop(); watchAdStop();
    if (sweepTimer) clearInterval(sweepTimer);
    if (reconnectTimer) clearTimeout(reconnectTimer);
    hbTimer = sweepTimer = reconnectTimer = null;
  };
  const closeLobby = () => { if (lobby) { try { lobby.socket.close(); } catch (_) { /* 無視 */ } lobby = null; } };

  // ---- 部屋主だけが進める部屋の進行 ----
  const setRoom = (next) => { s.room = { ...s.room, ...next }; sendHb(); emit(); };
  // 部屋にいる「人」の数(呼んだマスモン=CPU は数えない)。自分ひとりのときは、曲えらびの制限時間を進めない
  // (2026-10-07・ユーザー指示「人間がいないときは曲選びの時間制限を進めなくして」)。deadline が 0 のあいだは「制限時間なし」
  const humanCount = () => ordered().filter((m) => !m.cpu).length;
  // 選曲の制限時間(ミリ秒)。0 は制限なし(部屋主が「なし」にした)
  const selectLimitMs = () => (s && s.room.selectSec > 0 ? s.room.selectSec * 1000 : 0);
  const toSelect = () => setRoom({ phase: 'select', round: rhythmMultiMakeId('r'), songId: '', wishBy: '', deadline: humanCount() <= 1 || !selectLimitMs() ? 0 : Date.now() + selectLimitMs(), participants: [] });
  const doDraw = (members) => {
    const r = s.room;
    const pickOf = (list) => list.filter((m) => m.pickRound === r.round && m.pick && m.pick !== RHYTHM_MULTI_OMAKASE && catalog.includes(m.pick)).map((m) => m.pick);
    // 本番の曲は人の選んだ曲だけから決める。相棒(CPU)の選曲は演出(シャッフル画面の表示)だけで、抽選には入れない
    // (2026-10-07・ユーザー指示「マスモンが曲を選んでくるのは演出として残して、実際は自分が選んだ曲に」)。
    // 人がだれも曲を選んでいない(おまかせ)ときは、呼んだ助手・マスモンが希望している曲から引く
    // (2026-11-10 テスターの要望「おまかせを選んだら助手が希望している曲にしてあげてほしい」・社長「マスモンも同じで」)。
    // 助手・マスモンもいない・希望が無いときは、今までどおり全曲から引く。人が選んだ曲があれば、そちらが先(今までどおり)
    const picks = pickOf(members.filter((m) => !m.cpu));
    const wishes = picks.length ? [] : members.filter((m) => m.cpu && m.pickRound === r.round && m.pick && m.pick !== RHYTHM_MULTI_OMAKASE && catalog.includes(m.pick));
    const wish = wishes.length ? wishes[Math.floor(Math.random() * wishes.length)] : null;
    const pool = picks.length ? picks : catalog;
    if (!wish && !pool.length) return;
    const songId = wish ? wish.pick : pool[Math.floor(Math.random() * pool.length)];
    const wishBy = wish ? wish.id : '';
    if (socket) socket.send({ t: 'draw', id: s.selfId, round: r.round, songId, wb: wishBy || undefined });
    setRoom({ phase: 'ready', songId, wishBy, deadline: Date.now() + RHYTHM_MULTI_SHUFFLE_MS + RHYTHM_MULTI_READY_MS });
  };
  // everyone … ホストの「すぐ開始」。準備完了を押していない人も、いまえらんでいる難易度でいっしょに始める(時間切れと同じ扱い)
  const doStart = (members, everyone = false) => {
    const r = s.room;
    const participants = members.filter((m) => everyone || m.readyRound === r.round).map((m) => m.id);
    if (!participants.length) { toSelect(); return; }
    if (socket) socket.send({ t: 'start', id: s.selfId, round: r.round, songId: r.songId, participants });
    // ライブの上限時間: 曲の長さ+カウントダウンと読み込みのゆとり。過ぎても終わらない人はリタイア扱いで結果へ進む
    const songMs = Number(durations[r.songId]) > 0 ? Number(durations[r.songId]) : 240000;
    setRoom({ phase: 'playing', participants, deadline: Date.now() + songMs + RHYTHM_MULTI_PLAY_GRACE_MS });
  };
  const hostTick = () => {
    if (!s || !isHostNow() || s.status !== 'open') return;
    const members = ordered();
    const r = s.room;
    const now = Date.now();
    if (r.phase === 'matching') {
      if (members.length >= RHYTHM_MULTI_ROOM_MAX) toSelect();
      else if (s.mode !== 'private' && members.length >= 2 && now - s.lastMemberChange >= RHYTHM_MULTI_PUBLIC_MATCH_WAIT_MS) toSelect();
    } else if (r.phase === 'select') {
      if (members.length < 2) { setRoom({ phase: 'matching', deadline: 0 }); return; }
      const allPicked = members.every((m) => m.pickRound === r.round && m.pick);
      // 人がひとりだけのあいだは制限時間なし(deadline を 0 にして、全員が選ぶまで待つ)。人が入ってきたら、そこから数えはじめる
      if (humanCount() <= 1 || !selectLimitMs()) {
        if (r.deadline) { setRoom({ deadline: 0 }); return; }
        if (allPicked) doDraw(members);
        return;
      }
      if (!r.deadline) { setRoom({ deadline: now + selectLimitMs() }); return; }
      // ★締め切りのあと少しだけ(準備の猶予と同じ3秒)待つ。締め切り直前に選んだ人の選曲がまだ届いていないと、
      //   その曲が抽選から漏れ、部屋主がおまかせなら全曲から引いてしまう(2026-10-03・ユーザー指示
      //   「おまかせはみんなでの曲抽選のときは他の人のが優先されるように」)。時間切れの人は自分でおまかせを送ってくるので、
      //   ふつうはそろった時点(allPicked)で引く
      if (allPicked || now >= r.deadline + RHYTHM_MULTI_READY_GRACE_MS) doDraw(members);
    } else if (r.phase === 'ready') {
      const allReady = members.every((m) => m.readyRound === r.round);
      if (allReady || now >= r.deadline + RHYTHM_MULTI_READY_GRACE_MS) doStart(members);
    } else if (r.phase === 'playing') {
      const aliveIds = members.map((m) => m.id);
      const done = r.participants.every((id) => !aliveIds.includes(id) || (s.members[id] && s.members[id].res && s.members[id].res.startId === r.round));
      if (done || (r.deadline && now >= r.deadline)) setRoom({ phase: 'result', deadline: now + RHYTHM_MULTI_RESULT_MS });
    } else if (r.phase === 'result') {
      if (now >= r.deadline) toSelect();
    }
  };
  // だれもが自分のぶんだけ行う、時間切れの扱い(選んでいなければおまかせ・準備していなければ準備完了)
  const selfTick = () => {
    const me = selfMember();
    if (!s || !me) return;
    const r = s.room;
    if (!r.deadline || Date.now() < r.deadline) return;
    if (r.phase === 'select' && me.pickRound !== r.round) { me.pick = RHYTHM_MULTI_OMAKASE; me.pickRound = r.round; sendHb(); }
    if (r.phase === 'ready' && me.readyRound !== r.round) { me.readyRound = r.round; sendHb(); }
  };
  // 呼んだマスモンが、部屋のチャットへ一言を送る(2026-10-07・ユーザー指示「マスモンもチャットで話してくる」)。
  // セリフは cpuBrain.talk が用意したものから選ぶ。みんなが同時にしゃべらないよう、少しずらして送り、
  // 同じ子は RHYTHM_MULTI_CPU_TALK_GAP_MS あけて話す。部屋を出た・席をゆずったあとは送らない
  const cpuSay = (x, kind, vars = {}, opts = {}) => {
    if (!s || !x || !cpuBrain || typeof cpuBrain.talk !== 'function') return;
    const room = s;
    const run = () => {
      if (s !== room || !socket) return;
      const c = myCpu(x.id);
      if (!c) return;
      const now = Date.now();
      if (!opts.now && !opts.skipGap && now - (room.talk.at[x.id] || 0) < RHYTHM_MULTI_CPU_TALK_GAP_MS) return;
      let text = '';
      try { text = cpuBrain.talk({ masuId: x.masuId, baseId: c.mb || null, kind, me: c.name, ...vars }); } catch (_) { text = ''; }
      text = rhythmMultiText(text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
      if (!text) return;
      room.talk.at[x.id] = now;
      socket.send({ t: 'chat', id: c.id, name: c.name, text, cid: `c${now.toString(36)}${Math.random().toString(36).slice(2, 7)}` });
    };
    if (opts.now) { run(); return; }
    const index = Math.max(0, s.cpus.findIndex((c) => c.id === x.id));
    setTimeout(run, 600 + Math.floor(Math.random() * 1800) + index * 900 + (opts.extraDelay || 0));
  };
  const cpuPickOne = () => (s && s.cpus.length ? s.cpus[Math.floor(Math.random() * s.cpus.length)] : null);
  // 人(自分を含む)のチャットへの返事(2026-10-08・会話らしくする)。発言の意図を cpuBrain.understand で読んで、返す。
  //   名前を呼ばれた子が返す(「みんな」なら3体まで)/ 呼ばれていなければ1体だけ、ときどき返す
  //   質問には聞き返すことがある(「調子どう?」→「{名前}さんは?」)。次の発言を、その答えとして読む(60秒のあいだ)
  //   2体以上いるときは、ときどき別の子が話に加わる。マスモンの発言には返さない(返し合いにならない)
  const cpuNameOf = (x) => (x && s.members[x.id] ? s.members[x.id].name : '');
  const cpuReplyTo = (msg) => {
    if (!s || !s.cpus.length || !msg || (s.members[msg.id] && s.members[msg.id].cpu) || s.cpus.some((c) => c.id === msg.id)) return;
    // 届くのが遅れた(演奏中にたまっていた)発言には返さない。cid の先頭に送った時刻が入っている
    const sentAt = parseInt(String(msg.cid || '').slice(1, 9), 36);
    if (Number.isFinite(sentAt) && Date.now() - sentAt > RHYTHM_MULTI_CPU_REPLY_FRESH_MS) return;
    const now = Date.now();
    const aw = s.talk.awaiting && s.talk.awaiting.from === msg.id && now < s.talk.awaiting.until ? s.talk.awaiting : null;
    let parsed = null;
    try { parsed = cpuBrain && typeof cpuBrain.understand === 'function' ? cpuBrain.understand({ text: msg.text, names: s.cpus.map(cpuNameOf), awaiting: aw ? aw.kind : '' }) : null; } catch (_) { parsed = null; }
    if (!parsed) {
      const k = typeof rhythmBuddyTalkReplyKind === 'function' ? rhythmBuddyTalkReplyKind(msg.text) : '';
      parsed = k ? { kind: k, mentioned: [], all: false, ask: '', awaits: '', answered: false, isQuestion: false, songId: '' } : null;
    }
    if (!parsed || !parsed.kind || now - s.talk.replyAt < RHYTHM_MULTI_CPU_TALK_GAP_MS) return;
    // 呼ばれた・質問された・聞き返しの答えには必ず返す。ふつうの発言にはときどき
    const direct = parsed.mentioned.length > 0 || parsed.all || parsed.isQuestion || parsed.answered || parsed.kind === 'replyCall';
    if (!direct && Math.random() > 0.6) return;
    let responders;
    if (parsed.answered && aw) responders = s.cpus.filter((c) => c.id === aw.cpuId);
    else if (parsed.mentioned.length) responders = parsed.mentioned.map((i) => s.cpus[i]).filter(Boolean);
    else if (parsed.all) responders = s.cpus.slice(0, 3);
    else { const one = cpuPickOne(); responders = one ? [one] : []; }
    if (!responders.length) return;
    s.talk.replyAt = now;
    const mateOf = (x) => cpuNameOf(s.cpus.find((c) => c.id !== x.id));
    // 会話の記憶(直近4つの話題・10分のあいだ)。「さっきの話は?」には、ひとつ前の話題を答える
    const topics = (s.talk.topics || (s.talk.topics = [])).filter((t) => now - t.at < 10 * 60 * 1000);
    let kind = parsed.kind;
    let topicVars = {};
    if (kind === 'recallAsk') {
      const prev = topics[0];
      kind = prev ? 'recall' : 'recallNone';
      topicVars = prev ? { topicKind: prev.kind, topicSongId: prev.songId || '' } : {};
    } else if (parsed.songId && kind === 'songTalk') topics.unshift({ kind: 'songTalk', songId: parsed.songId, at: now });
    else if (typeof RHYTHM_BUDDY_CONVO_TOPIC !== 'undefined' && RHYTHM_BUDDY_CONVO_TOPIC[kind] && !(topics[0] && topics[0].kind === kind)) topics.unshift({ kind, songId: '', at: now });
    s.talk.topics = topics.slice(0, 4);
    // 呼ばれた・聞かれたときの返事は、直前に話していたとしても返す(返事をしない子になってしまうため)
    responders.forEach((x, i) => cpuSay(x, kind, { who: msg.name, mate: mateOf(x), songId: parsed.songId || '', ...topicVars }, { extraDelay: i * 1300, skipGap: direct }));
    if (aw && parsed.answered) s.talk.awaiting = null;
    const first = responders[0];
    // 1つの発言に質問がふたつ入っていたら、続けてふたつ目にも答える(「調子どう?あと得意な曲は?」)
    if (parsed.extra) cpuSay(first, parsed.extra, { who: msg.name, mate: mateOf(first), songId: parsed.songId || '' }, { extraDelay: 2200, skipGap: true });
    // 聞き返す頻度は性格で変わる(甘えん坊は何度も聞き、プライドは聞かない)
    const askRate = cpuBrain && typeof cpuBrain.style === 'function' ? cpuBrain.style(first.masuId).ask : 0.6;
    if (!parsed.extra && parsed.ask && parsed.awaits && Math.random() < askRate) {
      cpuSay(first, parsed.ask, { who: msg.name }, { extraDelay: 2600, skipGap: true });
      s.talk.awaiting = { cpuId: first.id, from: msg.id, kind: parsed.awaits, until: now + RHYTHM_MULTI_CPU_AWAIT_MS };
    } else if (responders.length === 1 && s.cpus.length > 1 && now - s.talk.banterAt > RHYTHM_MULTI_CPU_BANTER_GAP_MS && Math.random() < 0.3) {
      const other = s.cpus.find((c) => c.id !== first.id);
      s.talk.banterAt = now;
      // 2体の性格の相性で、張り合ったり和やかに話したりする
      const pairKind = cpuBrain && typeof cpuBrain.pair === 'function' ? cpuBrain.pair(first.masuId, other.masuId) : 'banter';
      cpuSay(other, pairKind, { mate: cpuNameOf(first) }, { extraDelay: 3400, skipGap: true });
    }
  };
  // 場面の変わり目で話す(曲が決まった・結果が出た)。1回の場面につき1度だけ
  // 自分(呼んだ人)の名前。マスモンが名前で呼びかけるときに使う
  const ownerName = () => { const me = selfMember(); return me ? me.name : ''; };
  // 部屋の人の入室・退室・選曲への反応(2026-10-08・ユーザー指示「自分以外のプレイヤーにも反応する」)。
  // はじめて見たときは黙って覚える。通信の乱れで一瞬いなくなって戻っただけなら、あいさつし直さない
  const reactToHumans = (r) => {
    const T = s.talk;
    const humans = ordered().filter((m) => !m.cpu);
    const now = Date.now();
    if (!T.seen) { T.seen = {}; T.left = {}; T.pickSeen = {}; T.pickRound = ''; humans.forEach((m) => { T.seen[m.id] = m.name; }); return; }
    humans.forEach((m) => {
      if (T.seen[m.id]) { T.seen[m.id] = m.name; return; }
      T.seen[m.id] = m.name;
      if (T.left[m.id] && now - T.left[m.id] < 60000) return;
      if (Math.random() < 0.9) cpuSay(cpuPickOne(), 'welcome', { who: m.name }, { skipGap: true });
    });
    Object.keys(T.seen).forEach((id) => {
      if (humans.some((m) => m.id === id)) return;
      const name = T.seen[id];
      delete T.seen[id];
      T.left[id] = now;
      if (Math.random() < 0.9) cpuSay(cpuPickOne(), 'farewell', { who: name }, { skipGap: true });
    });
    // ほかの人が曲を選んだ(おまかせにした)とき、ときどき一言(自分の選曲には言わない)
    if (r.phase === 'select') {
      if (T.pickRound !== r.round) { T.pickRound = r.round; T.pickSeen = {}; }
      humans.forEach((m) => {
        if (m.id === s.selfId || m.pickRound !== r.round || !m.pick || T.pickSeen[m.id]) return;
        T.pickSeen[m.id] = 1;
        if (Math.random() >= 0.35) return;
        if (m.pick === RHYTHM_MULTI_OMAKASE) cpuSay(cpuPickOne(), 'reactOmakase', { who: m.name }, { skipGap: true });
        else cpuSay(cpuPickOne(), 'reactPick', { who: m.name, songId: m.pick }, { skipGap: true });
      });
    }
  };
  const cpuTalkTick = () => {
    if (!s || !s.cpus.length) return;
    const r = s.room;
    if (r.phase === 'ready' && r.round && s.talk.songRound !== r.round) {
      s.talk.songRound = r.round;
      if (Math.random() < 0.9) cpuSay(cpuPickOne(), 'song', { songId: r.songId });
    }
    // 待ち合わせ・曲えらびで、しばらく静かなときのひとりごと(ときどき)
    if (r.phase === 'matching' || r.phase === 'select' || r.phase === 'result') {
      const lastChat = s.chat.length ? s.chat[s.chat.length - 1].at || 0 : 0;
      if (Date.now() - Math.max(lastChat, s.talk.idleAt) > RHYTHM_MULTI_CPU_IDLE_QUIET_MS && Math.random() < 0.3) {
        s.talk.idleAt = Date.now();
        // 人がいれば、話しかけて会話をはじめる(調子・好きな曲)。聞いた相手の次の発言を、その答えとして読む
        const humans = ordered().filter((m) => !m.cpu);
        const target = humans.length ? humans[Math.floor(Math.random() * humans.length)] : null;
        const starter = cpuPickOne();
        if (target && starter && Math.random() < 0.6) {
          // 何を話しかけるかは性格で変わる(甘えん坊・のんびりは調子、真面目・賢いは得意な曲、強気な子は呼びかけ)
          const w = cpuBrain && typeof cpuBrain.style === 'function' ? cpuBrain.style(starter.masuId).starter : [1, 1, 1];
          const roll = Math.random() * (w[0] + w[1] + w[2]);
          const how = roll < w[0];
          const fav = !how && roll < w[0] + w[1];
          if (how || fav) {
            cpuSay(starter, how ? 'qHow' : 'qFav', { who: target.name });
            s.talk.awaiting = { cpuId: starter.id, from: target.id, kind: how ? 'how' : 'fav', until: Date.now() + RHYTHM_MULTI_CPU_AWAIT_MS };
          } else cpuSay(starter, 'callOut', { who: target.name });
        } else cpuSay(starter, 'idle');
      }
    }
    if (r.phase === 'result' && r.round && s.talk.resultRound !== r.round) {
      s.talk.resultRound = r.round;
      const team = rhythmMultiTeamResult(Object.values(s.members), r.round, r.participants, true);
      s.cpus.forEach((x) => {
        const row = team.rows.find((q) => q.m.id === x.id);
        if (!row || !row.res || row.res.quit) return;
        const mvp = team.mvpId === x.id;
        cpuSay(x, 'result', { score: row.res.score, diffId: row.res.diffId, mvp, who: ownerName() });
      });
      // 部屋の人(自分を含む)の結果への反応。目立つ結果(MVP・フルコン・高得点・伸びなかった・途中でやめた)にだけ、2人まで。
      // 何を言うかは cpuBrain.talk の reactResult が決める(目立たない結果なら黙る)。MVPの人は先に
      const humanRows = team.rows.filter((q) => !q.m.cpu && !q.m.gone && q.res);
      humanRows.sort((a, b) => ((b.m.id === team.mvpId ? 2 : 0) + Math.random()) - ((a.m.id === team.mvpId ? 2 : 0) + Math.random()));
      humanRows.slice(0, 2).forEach((q, i) => {
        cpuSay(s.cpus[i % s.cpus.length], 'reactResult', { who: q.m.name, score: q.res.score, diffId: q.res.diffId, mvp: team.mvpId === q.m.id, fc: q.res.fc || 0, quit: !!q.res.quit, missRate: rhythmMultiMissRate(q.res) }, { extraDelay: 1800 + i * 1500, skipGap: true });
      });
    }
    reactToHumans(r);
  };
  // 人が入って5人を超えたら、呼んだマスモンは席をゆずって帰る。使った回数・券は呼んだ側へ返す(cpuBrain.refund)
  // (CPU どうしは呼んだ順に並ぶので、あとから呼んだ子から外れる)
  const dropCpuIfBumped = () => {
    if (!s || !s.cpus.length || s.room.phase === 'playing') return;
    const kept = new Set(ordered().map((m) => m.id));
    s.cpus.filter((c) => !kept.has(c.id)).forEach((gone) => {
      cpuSay(gone, 'bump', {}, { now: true });
      delete s.members[gone.id];
      s.cpus = s.cpus.filter((c) => c.id !== gone.id);
      if (socket) socket.send({ t: 'bye', id: gone.id });
      try { if (cpuBrain && cpuBrain.refund) cpuBrain.refund(gone.masuId, gone.callId); } catch (_) { /* 返せなくても部屋は続ける */ }
    });
  };
  // 相棒は、選曲の段に入ったらすぐ選び(得意な曲)、準備の段に入ったらすぐ準備完了にする。難易度は呼んだ人と同じ
  const cpuTick = () => { if (s) s.cpus.forEach((x) => oneCpuTick(x)); };
  const oneCpuTick = (x) => {
    const c = myCpu(x.id);
    const me = selfMember();
    if (!c || !me) return;
    const r = s.room;
    let changed = false;
    if (c.diff !== me.diff) { c.diff = me.diff; changed = true; }
    if (r.phase === 'select' && c.pickRound !== r.round) {
      let pick = '';
      let why = '';
      try {
        const r = cpuBrain && cpuBrain.pick ? cpuBrain.pick(catalog, x.masuId) : '';
        if (r && typeof r === 'object') { pick = String(r.songId || ''); why = String(r.why || ''); } else pick = String(r || '');
      } catch (_) { pick = ''; why = ''; }
      c.pick = pick && catalog.includes(pick) ? pick : RHYTHM_MULTI_OMAKASE;
      c.pickWhy = c.pick === RHYTHM_MULTI_OMAKASE ? '' : why;
      c.pickRound = r.round;
      changed = true;
      if (c.pick !== RHYTHM_MULTI_OMAKASE && Math.random() < 0.9) cpuSay(x, 'pick', { songId: c.pick });
    }
    if (r.phase === 'ready' && c.readyRound !== r.round) { c.readyRound = r.round; changed = true; }
    if (changed) sendOneCpuHb(x.id);
  };
  // 空きのある公開(または解放した)部屋の部屋主だけが、受付へ「ここにいるよ」と知らせる。
  // 自分1人だけの部屋は、受付で聞こえたコードの小さい部屋へ引っ越して、バラバラの部屋を1つにまとめる
  const syncLobby = () => {
    if (!s) { closeLobby(); return; }
    const order = ordered();
    const me = selfMember();
    // 呼んだマスモンは数えない(人が来れば席をゆずる)
    const humans = order.filter((m) => !m.cpu).length;
    const want = isHostNow() && !!me && me.open && humans < RHYTHM_MULTI_ROOM_MAX
      && (s.room.phase === 'matching' || s.room.phase === 'select') && s.status === 'open';
    if (!want) { closeLobby(); return; }
    const kind = s.mode === 'veteran' ? 'veteran' : 'free';
    if (lobby && lobby.kind !== kind) closeLobby();
    if (!lobby) {
      const rooms = {};
      lobby = {
        kind, rooms, lastAnnounce: 0,
        socket: rhythmMultiKeepSocket({
          topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + kind,
          onMessage: (raw) => { const n = rhythmMultiCleanRoomNotice(raw); if (n) rooms[n.code] = { ...n, seen: Date.now() }; },
        }),
      };
    }
    if (Date.now() - lobby.lastAnnounce >= RHYTHM_MULTI_LOBBY_ANNOUNCE_MS) {
      lobby.lastAnnounce = Date.now();
      lobby.socket.send({ t: 'room', code: s.code, n: humans, hn: me.name, hi: me.icon, hr: me.level, ph: s.room.phase, hb: me.bid || undefined });
    }
    // ★最近ほかの人を見ていた部屋はまとめない。ライブ中の人は何も送ってこないので、自分1人に見えても
    //   実はほかの人が演奏しているだけかもしれない(そこで引っ越すと、戻ってきた仲間とはぐれる)
    const recentlySawOthers = Object.values(s.members).some((m) => m.id !== s.selfId && Date.now() - m.seen < RHYTHM_MULTI_MERGE_QUIET_MS);
    if (order.length === 1 && !s.cpus.length && s.mode !== 'private' && !s.noMerge && !recentlySawOthers && Date.now() - s.createdAt > RHYTHM_MULTI_LOBBY_LISTEN_MS) {
      const other = rhythmMultiBestRoom(lobby.rooms, s.code);
      if (other && other < s.code) {
        api.join(other, { name: me.name, level: me.level, icon: me.icon, frame: me.frame, diff: me.diff }, s.mode);
      }
    }
  };
  const sweep = () => {
    if (!s) return;
    const me = selfMember();
    // 演奏中は、演奏の判定と描画に余計な仕事を割り込ませないよう、点検と画面更新を止める
    if (me && me.playing) return;
    const sig = ordered().map((m) => m.id).join(',');
    if (sig !== s.memberSig) { s.memberSig = sig; s.lastMemberChange = Date.now(); }
    selfTick();
    dropCpuIfBumped();
    cpuTick();
    cpuTalkTick();
    hostTick();
    if (s) syncLobby();
    emit();
  };
  const onMessage = (raw) => {
    if (!s) return;
    // 演奏中の札の知らせ(pg)だけは溜めずに、その場で数字へ入れる。部屋の状態・画面の更新には触らない(演奏していない人は捨てるだけ)
    if (raw && raw.t === 'pg') { liveReceive(raw); if (watchFeed) watchFeed(raw); return; }
    // 観戦の知らせ: 見ている人の wt は先頭で受けて印を立てるだけ。演奏している人から返る wi は、観戦の画面(待機中のメンバー)へ渡す
    if (raw && raw.t === 'wt') { watchHear(raw); return; }
    if (raw && raw.t === 'wi') { if (watchFeed) watchFeed(raw); return; }
    if (raw && raw.t === 'wc') { watchChatHear(raw); return; }   // 観戦の人のひとこと。溜める列(queue)には入れない
    if (raw && raw.t === 'res' && watchFeed) watchFeed(raw);   // 結果(res)も観戦の画面へ。ふつうの処理はこのまま続ける
    // 演奏中は、届いた知らせを処理せずに溜めておく(演奏の判定と描画に一切割り込ませない)。
    // 演奏が終わったら reportResult がまとめて処理する。溜めすぎないよう古いものから捨てる
    const playingNow = selfMember();
    if (playingNow && playingNow.playing) {
      s.queue.push(raw);
      if (s.queue.length > RHYTHM_MULTI_QUEUE_MAX) s.queue.shift();
      return;
    }
    const msg = rhythmMultiCleanMessage(raw);
    if (!msg) return;
    if (msg.t === 'bye') { delete s.members[msg.id]; emit(); return; }
    if (msg.t === 'chat') {
      // 同じ発言(cid)は2度出さない。覚えておくのは直近だけ(保存はしない)
      // スタンプは1人2秒に1個まで出す(それより早く届いた分は出さない。自分の分は部屋からの返りなので数えない)
      const stampOk = !msg.sf || msg.id === s.selfId || MULTI_STAMP.accept(msg.id);
      if (stampOk && !s.chat.some((c) => c.cid === msg.cid)) {
        s.chat.push({ cid: msg.cid, id: msg.id, name: msg.name, text: msg.text, at: Date.now(), ...(msg.sf ? { sf: msg.sf, sw: msg.sw } : {}) });
        if (s.chat.length > RHYTHM_MULTI_CHAT_KEEP) s.chat.splice(0, s.chat.length - RHYTHM_MULTI_CHAT_KEEP);
        cpuReplyTo(msg);
      }
      emit();
      return;
    }
    const fromHost = () => { const o = ordered(); return o.length > 0 && o[0].id === msg.id; };
    const prev = s.members[msg.id] || { id: msg.id, name: '', level: 0, joinedAt: 0, icon: '', frame: '', pick: '', pickRound: '', readyRound: '', diff: '', playing: false, open: false, res: null };
    if (msg.t === 'hb') {
      // 自分の状態は自分が持っているものが正しいので、自分の知らせでは上書きしない
      if (msg.id === s.selfId || myCpu(msg.id)) { prev.seen = Date.now(); emit(); return; }
      s.members[msg.id] = {
        ...prev, name: msg.name, level: msg.level, joinedAt: msg.joinedAt, icon: msg.icon, frame: msg.frame, bid: msg.bid,
        pick: msg.pick, pickRound: msg.pickRound, readyRound: msg.readyRound, diff: msg.diff, playing: msg.playing,
        open: msg.open, res: msg.res || prev.res, seen: Date.now(),
        cpu: msg.cpu, owner: msg.owner || '', mb: msg.mb || '', mc: msg.mc || [], pickWhy: msg.pw || '', as: msg.as || '',
      };
      // 部屋の進行は部屋主の知らせに従う(残り時間は受け取った時刻から数える)
      if (msg.room && fromHost()) {
        const r = msg.room;
        // だれの希望の曲か(wishBy)は draw の知らせで届く。部屋主の定期の知らせには載らないので、同じ回のあいだは持ち続ける
        s.room = { phase: r.phase, round: r.round, songId: r.songId, participants: r.participants, selectSec: r.selectSec, deadline: r.hasDeadline ? Date.now() + r.left * 1000 : 0, wishBy: s.room && s.room.round === r.round ? (s.room.wishBy || '') : '' };
      }
    } else if (msg.t === 'res') {
      if (myCpu(msg.id)) { emit(); return; }
      s.members[msg.id] = { ...prev, res: msg.res, playing: false, seen: Date.now() };
    } else if (msg.t === 'draw') {
      if (fromHost() && s.room.round === msg.round) s.room = { ...s.room, phase: 'ready', songId: msg.songId, wishBy: msg.wb || '', deadline: Date.now() + RHYTHM_MULTI_SHUFFLE_MS + RHYTHM_MULTI_READY_MS };
    } else if (msg.t === 'start') {
      // ライブ開始の合図は、部屋主から出たものだけ受ける。同じ合図は2度受けない
      if (fromHost() && s.startedRound !== msg.round) {
        s.startedRound = msg.round;
        s.room = { ...s.room, phase: 'playing', round: msg.round, songId: msg.songId, participants: msg.participants, deadline: 0 };
        // ライブに入った人は、ここから演奏が終わるまで何も送ってこない。抜けた扱いにしない期限を、曲の長さから決めておく
        const songMs = Number(durations[msg.songId]) > 0 ? Number(durations[msg.songId]) : 240000;
        s.playUntil = Date.now() + songMs + RHYTHM_MULTI_PLAY_GRACE_MS;
        msg.participants.forEach((pid) => { if (s.members[pid]) s.members[pid].playing = true; });
        s.cpus.forEach((c) => { if (s.members[c.id]) s.members[c.id].res = null; });
        // 呼んだマスモンが1曲目に入った: その1回は使った扱い(部屋を出ても返さない。2026-10-09・ユーザー指示「1曲も始まらなければ返す」)
        s.cpus.filter((c) => msg.participants.includes(c.id)).forEach((c) => { try { if (cpuBrain && cpuBrain.started) cpuBrain.started(c.masuId, c.callId); } catch (_) { /* 印が付けられなくても部屋は続ける */ } });
        const me = selfMember();
        if (me && msg.participants.includes(s.selfId)) {
          me.playing = true; me.res = null;
          // 演奏中の札: 人の参加者が2人以上のときだけ、3秒ごとに自分のスコアを送る(呼んだマスモンは演奏中のスコアを持たないので入れない)
          liveStop();
          s.live = { round: msg.round, ids: msg.participants.filter((pid) => s.members[pid] && !s.members[pid].cpu), rows: {}, done: false };
          if (s.live.ids.length >= 2) liveTimer = setInterval(liveSend, RHYTHM_MULTI_LIVE_MS);
          watchAdStart(); watchSync();   // 観戦: 演奏中の部屋の知らせ・すでに見ている人がいれば細かく送る
          const kept = s.liveIds.length > 0 && s.liveIds.every((pid) => msg.participants.includes(pid));
          s.liveStreak = kept ? s.liveStreak + 1 : 1;
          s.liveIds = msg.participants.slice();
          // 報酬の人数ボーナスは、人と呼んだマスモン(CPU)で分けて数える(rhythmMultiRewardScale)
          const cpus = msg.participants.filter((pid) => s.members[pid] && s.members[pid].cpu).length;
          startListeners.forEach((fn) => { try { fn({ round: msg.round, songId: msg.songId, count: msg.participants.length, cpus, streak: s.liveStreak }); } catch (_) { /* 無視 */ } });
        }
        // 「ライブに入った」を1回だけ知らせて、そこからは演奏が終わるまで送らない
        sendHb(true);
        // 自分は参加しないライブに相棒だけが入ったときは、相棒の結果をすぐ出す(自分の演奏の終わりを待てない)
        if (!msg.participants.includes(s.selfId)) s.cpus.filter((c) => msg.participants.includes(c.id)).forEach((c) => reportOneCpuResult(msg.round, c));
      }
    }
    emit();
  };
  const connect = () => {
    if (!s) return;
    s.status = 'connecting';
    emit();
    socket = rhythmMultiOpenSocket({
      topic: RHYTHM_MULTI_ROOM_TOPIC + rhythmMultiTopicTag() + s.code,
      onOpen: () => { if (!s) return; s.status = 'open'; sendHb(); emit(); },
      onMessage,
      onClose: () => {
        if (!s) return;
        s.status = 'reconnecting';
        emit();
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => { if (s) { if (socket) socket.close(); connect(); } }, 2500);
      },
    });
  };
  const api = {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    onStart(fn) { startListeners.add(fn); return () => startListeners.delete(fn); },
    // 演奏中の札が読む: 人の参加者(入った順)と、届いているスコア・コンボ。rows は書き換えずに読むだけ
    onLive(fn) { liveListeners.add(fn); return () => liveListeners.delete(fn); },
    // 観戦(2026-11-11)。観戦を許すか(部屋の上の帯のつまみ)。保存は新しいキー(RHYTHM_WATCH_KEY)だけ
    watchAllowed() { return watchAllow; },
    loadWatchAllow() { return loadWatchAllow(); },
    setWatchAllow(v) {
      watchAllow = v !== false;
      try { void storeSet(RHYTHM_WATCH_KEY, { allow: watchAllow }); } catch (_) { /* 保存できなくても、この起動のうちは効く */ }
      if (!watchAllow && s) {
        // 部屋のメンバー以外の観戦の人は外す。演奏の知らせの送り方も戻す
        Object.keys(s.watchers).forEach((id) => { if (!s.members[id]) delete s.watchers[id]; });
        watchAdStop(); watchSync();
      }
    },
    watcherCount() { return watchersNow().length; },
    // 部屋のメンバーとして観戦するとき(誘われて入ったら演奏中だった人)。同じ通信路で wt を送り、wi と pg を受ける
    setWatchFeed(fn) { watchFeed = typeof fn === 'function' ? fn : null; },
    sendRaw(msg) { if (s && socket && msg && typeof msg === 'object') socket.send(msg); },
    liveView() {
      if (!s || !s.live) return null;
      return {
        round: s.live.round, selfId: s.selfId, done: s.live.done === true, rows: s.live.rows,
        people: s.live.ids.map((id) => { const m = s.members[id] || {}; return { id, name: m.name || '', icon: m.icon || '' }; }),
      };
    },
    setCpuBrain(brain) { cpuBrain = brain && typeof brain === 'object' ? brain : null; },
    // いまマスモンを呼べるか(満員でない・ライブ中でない)。1人で何体でも呼べる(回数・券は呼ぶ側が数える。2026-10-07・ユーザー指示)
    canSummon() {
      if (!s || s.status !== 'open') return false;
      return ordered().length < RHYTHM_MULTI_ROOM_MAX && s.room.phase !== 'playing';
    },
    // 相棒を呼ぶ。buddy = { masuId, name, level, baseId, colors, assistantId }(助手は masuId 'as:<id>'・assistantId を付ける)。回数・セッション券は呼ぶ側が先に数える
    summon(buddy) {
      if (!this.canSummon() || !buddy) return false;
      const me = selfMember();
      const id = rhythmMultiMakeId('c');
      const masuId = rhythmMultiText(buddy.masuId, 80);
      if (s.cpus.some((c) => c.masuId === masuId)) return false; // 同じ子は2体呼べない
      s.cpus.push({ id, masuId, callId: rhythmMultiText(buddy.callId, 40) });
      s.members[id] = {
        id, cpu: true, owner: s.selfId, name: rhythmMultiText(buddy.name, 12) || 'マスモン', level: rhythmMultiInt(buddy.level, 9999),
        mb: rhythmMultiText(buddy.baseId, 40).replace(/[^A-Za-z0-9_-]/g, ''),
        mc: Array.isArray(buddy.colors) ? buddy.colors.slice(0, 8).map(rhythmMultiColorId) : [],
        // 助手を呼んだとき(2026-11-07)は助手の id。マスモンなら空
        as: rhythmMultiText(buddy.assistantId, 20).replace(/[^a-z]/g, ''),
        icon: '', frame: '', bid: '', joinedAt: Math.max(Date.now(), me ? me.joinedAt + 1 : 0),
        pick: '', pickRound: '', readyRound: '', diff: me ? me.diff : '', playing: false, open: false, res: null, seen: Date.now(),
      };
      oneCpuTick(s.cpus[s.cpus.length - 1]);
      sendOneCpuHb(id);
      cpuSay(s.cpus[s.cpus.length - 1], 'join', { who: ownerName() });
      emit();
      return true;
    },
    // いま自分が呼んでいるマスモン(呼んだ順)
    myBuddies() { return s ? s.cpus.filter((c) => s.members[c.id]).map((c) => ({ id: c.id, masuId: c.masuId, res: s.members[c.id].res })) : []; },
    setCatalog(songIds, songDurations) {
      catalog = Array.isArray(songIds) ? songIds.slice() : [];
      durations = songDurations && typeof songDurations === 'object' ? { ...songDurations } : {};
    },
    // 画面へ見せる形に直して返す。毎回新しい値を返すので、呼ぶ側は emit のたびに作り直してよい
    view() {
      if (!s) return null;
      const all = rhythmMultiSortMembers(alive());
      const selfIndex = all.findIndex((m) => m.id === s.selfId);
      const r = s.room;
      return {
        code: s.code, mode: s.mode, status: s.status, selfId: s.selfId,
        members: all.slice(0, RHYTHM_MULTI_ROOM_MAX),
        hostId: all.length ? all[0].id : s.selfId,
        full: selfIndex >= RHYTHM_MULTI_ROOM_MAX,
        room: { ...r, left: r.deadline ? Math.max(0, Math.ceil((r.deadline - Date.now()) / 1000)) : 0 },
        shuffleShown: s.shuffleShown,
        resultSeen: s.resultSeen,
        chat: s.chat.slice(),
        streak: s.liveStreak,
        // 自分が呼んだマスモン(呼んだ順)。{ id, masuId }
        myCpus: s.cpus.map((c) => ({ id: c.id, masuId: c.masuId })),
      };
    },
    // opts.create … フリーマッチで「部屋を作る」を選んだ(2026-11-07)。ひとりのままでも、ほかの部屋へまとめない
    join(code, profile, mode, opts = {}) {
      loadSelectSecPref();
      loadWatchAllow();
      this.leave({ silent: true });
      const now = Date.now();
      const id = rhythmMultiMakeId();
      const roomMode = RHYTHM_MULTI_MODES.includes(mode) ? mode : 'private';
      s = {
        code, mode: roomMode, noMerge: !!(opts && opts.create), status: 'connecting', selfId: id, members: {}, chat: [], lastChatAt: 0, createdAt: now,
        room: { phase: 'matching', round: '', songId: '', deadline: 0, participants: [], selectSec: selectSecPref },
        memberSig: '', lastMemberChange: now, startedRound: '', shuffleShown: '', resultSeen: '', queue: [], playUntil: 0,
        // 続けて遊んだライブの数(連続ボーナス)。前のライブの参加者が全員またいれば1つ増やす。
        // メンバーが増えただけなら続く(2026-10-03・ユーザー指示「メンバーが増える側のときはボーナス継続がいい」)。だれかが抜けたら1に戻る
        liveIds: [], liveStreak: 0,
        // 自分が呼んだマスモン(CPU)の一覧 [{ id, masuId }]。部屋を出たら消える(呼んだ1回ぶんはそこで使い切り)
        cpus: [],
        // 呼んだマスモンのおしゃべり(最後に話した時刻・場面ごとに1回だけ話すための印)
        talk: { at: {}, songRound: '', resultRound: '', replyAt: 0, idleAt: now, awaiting: null, banterAt: 0, topics: [] },
        watchers: {},
      };
      s.members[id] = {
        id, name: rhythmMultiText(profile && profile.name, 12) || '名無しのブリーダー', level: rhythmMultiInt(profile && profile.level, 9999),
        icon: rhythmMultiText(profile && profile.icon, 60), frame: rhythmMultiText(profile && profile.frame, 40),
        bid: rhythmMultiText(profile && profile.bid, 64).replace(/[^A-Za-z0-9_-]/g, ''),
        joinedAt: now, pick: '', pickRound: '', readyRound: '', diff: rhythmMultiText(profile && profile.diff, 20), playing: false,
        // フリー/ベテランの部屋は、はじめから公開(空きがあるあいだ受付へ知らせる)。プライベートは「ルーム解放」を押したときだけ
        open: roomMode !== 'private', res: null, seen: now,
      };
      connect();
      // 演奏中は sendHb が何も送らない(演奏中の通信は止める)
      hbTimer = setInterval(() => sendHb(), RHYTHM_MULTI_HEARTBEAT_MS);
      sweepTimer = setInterval(sweep, 1000);
      emit();
    },
    leave(opts = {}) {
      // 自分で抜けた部屋を覚えておく(2026-11-07 社長「途中抜けして戻ろうとしたときに部屋がなかった」)。
      //   演奏中・結果の部屋は受付へ知らせを出さないので、一覧にもおまかせにも出てこない。合言葉で直に戻れるようにする。
      //   部屋を移る(join の中の leave)ときは覚えない。保存はしない(このアプリを開いているあいだだけ)
      if (s && !(opts && opts.silent)) rhythmMultiLastRoom = { code: s.code, mode: s.mode, at: Date.now(), others: alive().filter((m) => !m.cpu && m.id !== s.selfId).length };
      // 呼んだマスモンも一緒に帰る。1曲も始まっていない子は、呼ぶ側(cpuBrain.ended)が払ったものを返す
      if (s) s.cpus.forEach((c) => { try { if (cpuBrain && cpuBrain.ended) cpuBrain.ended(c.masuId, c.callId); } catch (_) { /* 返せなくても抜ける */ } });
      if (socket) {
        try { socket.send({ t: 'bye', id: s && s.selfId }); if (s) s.cpus.forEach((c) => socket.send({ t: 'bye', id: c.id })); } catch (_) { /* 無視 */ }
        socket.close();
      }
      socket = null;
      closeLobby();
      stopTimers();
      s = null;
      emit();
    },
    // フリー/ベテランの部屋さがし。空きのある部屋のコードを返す(無ければ null)。呼ぶ側が見つからなければ自分で部屋を作る
    findRoom(kind) {
      return new Promise((resolve) => {
        const rooms = {};
        const sock = rhythmMultiOpenSocket({
          topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + (kind === 'veteran' ? 'veteran' : 'free'),
          onOpen: () => {},
          onMessage: (raw) => { const n = rhythmMultiCleanRoomNotice(raw); if (n) rooms[n.code] = { ...n, seen: Date.now() }; },
          onClose: () => {},
        });
        setTimeout(() => { sock.close(); resolve(rhythmMultiBestRoom(rooms, '')); }, RHYTHM_MULTI_LOBBY_LISTEN_MS);
      });
    },
    // フリーマッチの「部屋に入る」の一覧(2026-11-07 社長)。受付を聞いて、いま人を待っている部屋を onList(一覧) で1秒ごとに渡す。止める関数を返す。
    //   一覧に出るのは、部屋主が知らせを送っている部屋だけ(待合い・曲えらびのあいだ・空きがあるとき)。演奏中・満員の部屋は知らせが止まるので出ない
    watchRooms(kind, onList) {
      const rooms = {};
      const sock = rhythmMultiKeepSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + (kind === 'veteran' ? 'veteran' : 'free'),
        onMessage: (raw) => { const n = rhythmMultiCleanRoomNotice(raw); if (n) rooms[n.code] = { ...n, seen: Date.now() }; },
      });
      // つながっていない・つながった直後の0件は null(まだ分からない)を渡す
      const tick = () => { try { const list = rhythmMultiRoomList(rooms); onList(list.length || rhythmMultiLobbySure(sock) ? list : null); } catch (_) { /* 無視 */ } };
      const timer = setInterval(tick, 1000);
      tick();
      return () => { clearInterval(timer); try { sock.close(); } catch (_) { /* 無視 */ } };
    },
    // フリーマッチの受付を聞いて、いま人を待っている部屋の人数を数える(モードえらびの「いま◯人が待っています」・2026-10-03)。
    // 部屋主が2秒ごとに知らせる「ここにいるよ」を、最近8秒ぶんだけ数える。onCount(人数, 部屋数) を1秒ごとに呼ぶ。止める関数を返す
    watchLobby(kind, onCount) {
      const rooms = {};
      const sock = rhythmMultiKeepSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + (kind === 'veteran' ? 'veteran' : 'free'),
        onMessage: (raw) => { const n = rhythmMultiCleanRoomNotice(raw); if (n) rooms[n.code] = { ...n, seen: Date.now() }; },
      });
      const tick = () => {
        const now = Date.now();
        let people = 0; let count = 0;
        Object.keys(rooms).forEach((code) => { if (now - rooms[code].seen > 8000) { delete rooms[code]; return; } people += rooms[code].n; count += 1; });
        try { if (count || rhythmMultiLobbySure(sock)) onCount(people, count); else onCount(null, null); } catch (_) { /* 無視 */ }
      };
      const timer = setInterval(tick, 1000);
      return () => { clearInterval(timer); try { sock.close(); } catch (_) { /* 無視 */ } };
    },
    // 部屋主の「メンバー確定」(プライベートルーム)。2人以上いるときだけ
    confirmMembers() {
      if (!s || !isHostNow() || s.room.phase !== 'matching' || ordered().length < 2) return false;
      toSelect();
      return true;
    },
    // 選曲。曲の id か、おまかせ(RHYTHM_MULTI_OMAKASE)。抽選が始まるまでは選び直せる
    pick(songId) {
      const me = selfMember();
      if (!me || s.room.phase !== 'select') return;
      me.pick = songId === RHYTHM_MULTI_OMAKASE ? RHYTHM_MULTI_OMAKASE : rhythmMultiText(songId, 60);
      me.pickRound = s.room.round;
      sendHb(); emit();
    },
    setDiff(difficultyId) {
      const me = selfMember();
      if (!me) return;
      me.diff = rhythmMultiText(difficultyId, 20);
      sendHb(); emit();
    },
    // 準備完了(本家と同じく取り消しはできない)
    ready() {
      const me = selfMember();
      if (!me || s.room.phase !== 'ready') return;
      me.readyRound = s.room.round;
      sendHb(); emit();
    },
    // 「ルーム解放」。プライベートの部屋を、知らない人にも開く
    setOpen(open) {
      const me = selfMember();
      if (!me) return;
      me.open = open === true;
      sendHb(); syncLobby(); emit();
    },
    markShuffleShown(round) { if (s) { s.shuffleShown = round; emit(); } },
    // 結果画面の「次へ」。ホストが押したら、まだライブ中の人がいても待たずに次の選曲へ進める
    // (途中で抜けた人がいて先へ進めなくなる、を防ぐ。2026-10-03・ユーザー報告)
    nextFromResult(round) {
      if (!s) return;
      s.resultSeen = round;
      if (isHostNow() && (s.room.phase === 'result' || s.room.phase === 'playing') && s.room.round === round) toSelect();
      emit();
    },
    // 部屋主が選曲の制限時間を決める(30秒・60秒・90秒・なし)。ほかの人には部屋主の知らせで伝わる。
    // 選曲の最中に変えたら、いまの残り時間もその場から数え直す(なし にしたら、すぐ制限なしになる)
    setSelectSeconds(sec) {
      if (!s || !isHostNow() || s.status !== 'open') return false;
      const next = rhythmMultiNormalizeSelectSec(sec);
      selectSecPref = next;
      s.selectSecTouched = true;
      try { void Promise.resolve(storeSet(RHYTHM_MULTI_SELECT_SEC_KEY, next)).catch(() => {}); } catch (_) { /* 残せなくても部屋は続ける */ }
      if (s.room.phase === 'select') setRoom({ selectSec: next, deadline: next > 0 && humanCount() > 1 ? Date.now() + next * 1000 : 0 });
      else setRoom({ selectSec: next });
      return true;
    },
    // ホストの「待たずに進む」。マッチング → 選曲 → シャッフル → ライブ開始 を、時間を待たずに1段進める
    hostAdvance() {
      if (!s || !isHostNow() || s.status !== 'open') return false;
      const members = ordered();
      const ph = s.room.phase;
      if (ph === 'matching') { if (members.length < 2) return false; toSelect(); return true; }
      if (ph === 'select') { doDraw(members); return true; }
      if (ph === 'ready') {
        // 自分がまだ準備完了でなければ、いまの難易度で準備完了にしてから始める
        const me = selfMember();
        if (me && me.readyRound !== s.room.round) me.readyRound = s.room.round;
        doStart(members, true);
        return true;
      }
      return false;
    },
    // 曲が終わった(または途中でやめた)ときに、自分のスコアを部屋へ知らせる。同じ回の2度目は無視する。
    // 途中でやめたことが公開ルームで起きたら、しばらく公開ルームへ入れなくする(opts.noPenalty で外せる)
    reportResult(round, result, quit, opts) {
      const me = selfMember();
      if (!me || !round) return;
      if (me.res && me.res.startId === round) return;
      me.res = rhythmMultiCleanResult({
        // 部屋の順位と組のランクは、コンボボーナス(SINGULARITY)を抜いた点で比べる(人によって難易度が違うため)
        startId: round, score: result && rhythmBareScore(result.score, result), maxCombo: result && result.maxCombo,
        cleared: result ? result.cleared !== false : false, quit: quit === true, diffId: opts && opts.diffId,
        fc: result && result.cleared !== false ? (result.allMarvelous ? 3 : result.allExcellent ? 2 : result.fullCombo ? 1 : 0) : 0,
        j: result && result.judgments ? RHYTHM_MULTI_JUDGMENT_IDS.map((id) => result.judgments[id]) : null,
        fs: result && result.fast, sl: result && result.slow,
      });
      // 演奏中の札: 最後のスコアを1回送って止める(札はここで消える)
      if (s.live && s.live.round === round && liveTimer) liveSend();
      if (watchTimer) watchSend(true);   // 観戦の人へ、最後の1通
      liveStop(); watchStop(); watchAdStop();
      if (s.live && s.live.round === round) { s.live.done = true; liveEmit(); }
      me.playing = false;
      // 途中でやめた曲は連続ボーナスに数えない(2026-11-08 社長「やり直しして途中で曲をやめても連続ボーナスが増えてる」)。
      //   ライブの開始で足した1つを戻す。顔ぶれ(liveIds)はそのままなので、次の曲を最後まで演奏すれば、やめた曲の前から続く。
      //   部屋の中の数だけで、保存はしていない(すでに増えた分の記録は書き換えない)
      if (quit === true && round === s.startedRound && s.liveStreak > 0 && s.streakQuitRound !== round) {
        s.liveStreak -= 1;
        s.streakQuitRound = round;
      }
      // 演奏中に溜めておいた知らせを、ここでまとめて処理する
      const queued = s.queue;
      s.queue = [];
      queued.forEach((raw) => onMessage(raw));
      if (!s) return;
      // 演奏中に届いた観戦の人のひとことも、ここでチャットへ足す(r1115-189)
      const heldWatchChat = s.watchChatHold || [];
      s.watchChatHold = [];
      heldWatchChat.forEach((m) => watchChatAdd(m));
      if (quit === true && !(opts && opts.noPenalty) && s.mode !== 'private') void rhythmMultiPenaltyMark();
      if (socket) socket.send({ t: 'res', id: s.selfId, res: me.res });
      // 呼んだ相棒の結果も、自分の演奏が終わったこの場で出す(やめたときも、相棒は最後まで演奏した扱い)
      reportCpuResult(round);
      sendHb(); emit();
    },
    // 呼んだマスモンが結果で育ったとき(ビートLvが上がった・性格が決まった)、本人が一言祝う
    noteBuddyGrowth(masuId, growth) {
      if (!s || !growth) return;
      const x = s.cpus.find((c) => c.masuId === masuId);
      if (!x) return;
      if (growth.levelUp > 0) cpuSay(x, 'lvUp', { who: ownerName() }, { extraDelay: 800, skipGap: true });
      // 助手の苦手な曲の好み度が上がった(2026-11-07 助手とのセッション)
      else if (growth.likeUp > 0) cpuSay(x, 'likeUp', { who: ownerName() }, { extraDelay: 800, skipGap: true });
      if (growth.traitNew) cpuSay(x, 'traitNew', { who: ownerName() }, { extraDelay: growth.levelUp > 0 ? 3000 : 800, skipGap: true });
      // 性格の芽が出た(ビートLv.10・2026-11-06)
      else if (growth.sproutNew) cpuSay(x, 'sproutNew', { who: ownerName() }, { extraDelay: growth.levelUp > 0 ? 3000 : 800, skipGap: true });
    },
    // 部屋のチャット。自分の発言も部屋からの返りで表示する(=相手にも届いたと分かる)。続けて送るのは受けない
    sendChat(text, stamp = null) {
      if (!s || !socket) return false;
      const clean = rhythmMultiText(text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
      const me = selfMember();
      if (!clean || !me || Date.now() - s.lastChatAt < RHYTHM_MULTI_CHAT_INTERVAL_MS) return false;
      s.lastChatAt = Date.now();
      const st = stamp && multiStampCleanFace(stamp.f) && multiStampCleanWord(stamp.w) ? { sf: stamp.f, sw: stamp.w } : {};
      // 自由入力のスタンプ(sw が 'x')は、文字を全角10文字へそろえる(2026-11-15 r1115-026)
      const sendText = st.sw === 'x' ? multiStampCleanText(clean) : clean;
      if (!sendText) return false;
      return socket.send({ t: 'chat', id: s.selfId, name: me.name, text: sendText, cid: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, ...st });
    },
    hasReported(round) { const me = selfMember(); return !!(me && me.res && me.res.startId === round); },
    // 自分が選んだ難易度(演奏の結果へ添える)
    myDiff() { const me = selfMember(); return me ? me.diff : ''; },
  };
  return api;
})();

// ---- マルチの曲選びで、前に選んだ曲(2026-11-15 r1115-165 社長「開くたびに一番上に戻される」) ----
// 新しいキー mh_rhythm_multi_last_song_v1 に曲の id だけを覚える(既存のキーは触らない)。読めない・壊れているときは '' (いちばん上)
const RHYTHM_MULTI_LAST_SONG_KEY = 'mh_rhythm_multi_last_song_v1';
const rhythmMultiLastSongId = () => {
  try { const v = typeof localStorage !== 'undefined' ? localStorage.getItem(RHYTHM_MULTI_LAST_SONG_KEY) : null; return typeof v === 'string' && /^[a-z0-9_]{1,80}$/i.test(v) ? v : ''; } catch (_) { return ''; }
};
const rhythmMultiRememberSong = (id) => {
  if (typeof id !== 'string' || !/^[a-z0-9_]{1,80}$/i.test(id) || id === RHYTHM_MULTI_OMAKASE) return;
  try { if (typeof localStorage !== 'undefined') localStorage.setItem(RHYTHM_MULTI_LAST_SONG_KEY, id); } catch (_) { /* 覚えられなくても遊べる */ }
};

// ---- 観戦(見る側・2026-11-11) ----
// 部屋のメンバーではない。hb を送らない(5人の枠・結果・報酬・ランキング・周回に一切入らない)。送るのは「見ています」(wt)だけ。
//   (1) 外から: 部屋の通信路へ自分でつなぐ(member=false)。フレンドの部屋・公開の一覧から
//   (2) 待機中のメンバーとして: 誘われて入ったら演奏中だった人。部屋の通信路を借りる(member=true)。次の曲からは参加できる
// 見える物: 曲・全員の順位とスコアとコンボ・選んだ1人の判定の数とライフ(1秒ごと)。演奏している人の端末には、見られている間だけ
// 1人が1秒ごとに小さな pg を足して送る仕事が増える(ループの外・hud を読むだけ)
const rhythmWatchPhaseText = (phase) => ({ connecting: '部屋につないでいます…', waiting: 'いまは演奏していません。次の曲が始まるのを待っています', ended: 'この曲の演奏が終わりました', full: `この部屋は観戦がいっぱいです(最大${RHYTHM_WATCH_MAX}人)`, none: 'この部屋は見つかりませんでした。もう閉じたか、人がいないようです' }[phase] || '');
// 観戦の画面(部屋の画面とは別の層)から「この部屋に入る」を押したときに呼ぶ、部屋の画面の入る処理(部屋の画面が開いている間だけ入っている)
const RHYTHM_WATCH_JOIN = { fn: null };
const RHYTHM_WATCH = (() => {
  let st = null; let sock = null; let tickTimer = null;
  const listeners = new Set();
  const emit = () => { listeners.forEach((fn) => { try { fn(); } catch (_) { /* 画面側の失敗で通信を止めない */ } }); };
  const send = (msg) => { if (!st) return; if (st.member) RHYTHM_MULTI.sendRaw(msg); else if (sock) sock.send(msg); };
  const ping = () => { if (!st) return; st.lastPing = Date.now(); send({ t: 'wt', id: st.wid, f: st.focus }); };
  // 見る人を決める(2026-11-15 r1115-204)。manual=名前を押して選んだ。決めた時刻から、細かい知らせ(曲の位置・判定の数)が届くまでを数える
  const setFocus = (id, manual = false) => { if (!st) return; st.focus = id; st.focusAt = Date.now(); st.focusManual = !!manual; st.noDetail = false; ping(); };
  // 見ている人から、曲の位置つきの pg が4秒以内に届いているか(終わった人は届いた扱い)
  const focusLive = (now) => { const r = st && st.rows[st.focus]; return !!r && (r.fin === true || (r.pAt > 0 && now - r.pAt <= 4000)); };
  const intOf = (v, max) => rhythmMultiInt(v, max);
  const feed = (raw) => {
    if (!st || !raw || typeof raw !== 'object') return;
    const now = Date.now();
    if (raw.t === 'wi') {
      if (raw.to && raw.to !== st.wid) return;
      if (raw.full) { st.phase = 'full'; emit(); return; }
      const round = rhythmMultiText(raw.r, 40);
      const people = (Array.isArray(raw.pt) ? raw.pt : []).slice(0, RHYTHM_MULTI_ROOM_MAX).map((x) => ({
        id: rhythmMultiText(x && x.i, 40), name: rhythmMultiText(x && x.n, 12) || '名無しのブリーダー', icon: rhythmMultiText(x && x.a, 60),
        frame: rhythmMultiText(x && x.f, 40), diff: rhythmMultiText(x && x.d, 20),
      })).filter((x) => x.id);
      if (!round) return;
      // 顔ぶれ(pt)が無い返事は、同じ回の点の更新だけ(顔ぶれは最初の返事で受けている)
      if (!people.length && !(st.round === round && st.people.length)) return;
      if (st.round !== round) { st.round = round; st.rows = {}; st.judged = {}; st.marks = {}; st.tried = []; st.wiFrom = []; }
      st.songId = rhythmMultiText(raw.sg, 60);
      if (people.length) st.people = people;
      const from = rhythmMultiText(raw.id, 40);
      // 返事(wi)をくれた人は、見られれば細かい知らせを送る人。返事をくれない人(古い版・観戦を許していない)を見続けないよう、返事をくれた人を先に見る(r1115-204)
      const fromIn = !!from && st.people.some((x) => x.id === from);
      const heard = st.wiFrom || (st.wiFrom = []);
      if (fromIn && !heard.includes(from)) heard.push(from);
      if (!st.focus || !st.people.some((x) => x.id === st.focus)) setFocus(fromIn ? from : st.people[0].id);
      else if (fromIn && from !== st.focus && !st.focusManual && !heard.includes(st.focus) && !focusLive(now) && now - (st.focusAt || 0) >= 3000) setFocus(from);
      st.phase = 'playing'; st.lastPg = now;
      // 送ってきた人のいまの点(新しく見に来た人でも全員の行が出るように)
      if (raw.sc != null && st.people.some((x) => x.id === from)) {
        const prev = st.rows[from] || {};
        st.rows[from] = { ...prev, s: intOf(raw.sc, RHYTHM_MULTI_LIVE_SCORE_MAX), c: intOf(raw.cb, RHYTHM_MULTI_LIVE_COMBO_MAX), p: prev.p || 0, l: prev.l == null ? null : prev.l, k: prev.k || null, at: prev.at || now };
      }
      emit();
      return;
    }
    if (raw.t === 'pg') {
      const id = rhythmMultiText(raw.id, 40);
      if (st.phase !== 'playing' || rhythmMultiText(raw.r, 40) !== st.round || !st.people.some((x) => x.id === id)) return;
      const prev = st.rows[id] || {};
      const row = { s: intOf(raw.s, RHYTHM_MULTI_LIVE_SCORE_MAX), c: intOf(raw.c, RHYTHM_MULTI_LIVE_COMBO_MAX), p: prev.p || 0, l: prev.l == null ? null : prev.l, k: prev.k || null, fin: raw.fin === 1 || prev.fin === true };
      if (raw.p != null) row.p = intOf(raw.p, 36e5);
      if (raw.l != null) row.l = intOf(raw.l, 100000);
      if (Array.isArray(raw.k)) row.k = RHYTHM_MULTI_JUDGMENT_IDS.map((_, i) => intOf(raw.k[i], 100000));
      row.prevK = prev.k || null; row.at = now; row.pAt = raw.p != null ? now : (prev.pAt || 0); row.lt = raw.lt === 1;
      // 譜面: ためた判定(ノーツ番号, 判定の番号, …)を、その人の判定の表に入れる。数は上限で切る
      if (Array.isArray(raw.j)) {
        const jm = st.judged[id] || (st.judged[id] = new Map());
        for (let i = 0; i + 1 < raw.j.length && i < 240 && jm.size < 4000; i += 2) jm.set(intOf(raw.j[i], 100000), intOf(raw.j[i + 1], 5));   // 知らないノーツ番号は描かないだけ。表が大きくなりすぎないよう上限で切る
      }
      // 印(ぴったり・SLOW・FAST)。古い版の人からは来ない(そのときは金色のまま)
      if (Array.isArray(raw.jx)) {
        const mm = st.marks[id] || (st.marks[id] = new Map());
        for (let i = 0; i + 1 < raw.jx.length && i < 240 && mm.size < 4000; i += 2) mm.set(intOf(raw.jx[i], 100000), intOf(raw.jx[i + 1], 7));
      }
      st.rows[id] = row; st.lastPg = now;
      if (id === st.focus && raw.p != null) st.noDetail = false;
      if (st.people.every((x) => st.rows[x.id] && st.rows[x.id].fin)) { st.phase = 'ended'; st.endedAt = now; }
      emit();
      return;
    }
    if (raw.t === 'res') {
      // だれかの演奏が終わった(結果は全員が送る)。見られていない人も「終わった」と分かる
      const id = rhythmMultiText(raw.id, 40); const r = raw.res && typeof raw.res === 'object' ? raw.res : null;
      if (!r || rhythmMultiText(r.startId, 40) !== st.round || !st.people.some((x) => x.id === id)) return;
      const prev = st.rows[id] || {};
      st.rows[id] = { ...prev, s: intOf(r.score, RHYTHM_MULTI_LIVE_SCORE_MAX), c: prev.c || 0, p: prev.p || 0, l: prev.l == null ? null : prev.l, k: prev.k || null, fin: true, at: now };
      st.lastPg = now;
      if (st.people.every((x) => st.rows[x.id] && st.rows[x.id].fin)) { st.phase = 'ended'; st.endedAt = now; }
      emit();
      return;
    }
    if (st.member) return;
    // 部屋のチャット(chat)と、観戦の人のひとこと(wc)。外から見ている人の画面のチャットの欄へ(r1115-189)。待機中のメンバーは部屋のチャットを見る
    if (raw.t === 'chat' || raw.t === 'wc') {
      const m = raw.t === 'wc' ? rhythmMultiCleanWatchChat(raw) : rhythmMultiCleanMessage(raw);
      if (!m || st.chat.some((c) => c.cid === m.cid)) return;
      if (raw.t === 'wc' && (st.members[m.id] || st.people.some((x) => x.id === m.id))) return;   // 部屋の人の id を名乗る観戦のひとことは出さない
      if (m.sf && m.id !== st.wid && typeof MULTI_STAMP !== 'undefined' && !MULTI_STAMP.accept(m.id)) return;
      st.chat = [...st.chat, { cid: m.cid, id: m.id, name: m.name, text: m.text, at: now, w: raw.t === 'wc' ? 1 : 0, ...(m.sf ? { sf: m.sf, sw: m.sw } : {}) }].slice(-RHYTHM_WATCH_CHAT_KEEP);
      emit();
      return;
    }
    if (raw.t === 'hb') {
      const m = rhythmMultiCleanMessage(raw);
      if (!m) return;
      st.members[m.id] = { id: m.id, name: m.name, icon: m.icon, frame: m.frame, diff: m.diff, cpu: m.cpu === true };
      st.heard = true;
      const ph = m.room && m.room.phase;
      if (ph && ph !== 'playing' && (st.phase === 'connecting' || st.phase === 'none' || (st.phase === 'playing' && now - st.lastPg > 8000) || (st.phase === 'ended' && now - (st.endedAt || 0) > 8000))) { st.phase = 'waiting'; }
      emit();
      return;
    }
    if (raw.t === 'start') {
      const m = rhythmMultiCleanMessage(raw);
      if (!m) return;
      const people = m.participants.map((id) => st.members[id]).filter((x) => x && !x.cpu);
      if (!people.length) { ping(); return; }   // 顔ぶれが分からないときは、演奏している人に wi をもらう
      st.round = m.round; st.songId = m.songId; st.people = people; st.rows = {}; st.judged = {}; st.marks = {}; st.tried = []; st.wiFrom = []; st.phase = 'playing'; st.lastPg = now;
      // 曲が始まった合図。演奏する人の端末は、この合図を受けるまで「見ています」を聞かない(先に届くと捨てられる)ので、下の tick が届くまで送り直す
      if (!people.some((x) => x.id === st.focus)) setFocus(people[0].id, false); else { st.focusAt = now; st.noDetail = false; ping(); }
      emit();
    }
  };
  const tick = () => {
    if (!st) return;
    const now = Date.now();
    const since = now - st.openedAt;
    if (st.phase === 'playing' && now - st.lastPg > 20000) { st.phase = 'ended'; st.endedAt = now; emit(); }
    // 見ている人から細かい知らせ(曲の位置・判定の数)が届かない(2026-11-15 r1115-204 本番: ノーツが出ない・進みの棒が 0:00・曲が待機のまま)。
    //   ・曲の始まりに送った「見ています」は、まだ演奏に入っていない端末で捨てられることがある → 届くまで2秒ごとに送り直す(見る側だけ。演奏する人の通信は今のまま)
    //   ・8秒たっても届かない(古い版のアプリ・観戦を許していない人)→ 自分で選んでいなければ、ほかの人へ順に切り替える。だれからも届かなければ案内を出す
    if (st.phase === 'playing' && st.focus && st.people.length && !focusLive(now)) {
      if (now - st.lastPing >= (st.noDetail ? RHYTHM_WATCH_PING_MS : RHYTHM_WATCH_RETRY_MS)) ping();   // 案内を出したあとは、ふだんの10秒ごとへ戻す(ミハリ11)
      if (now - (st.focusAt || 0) >= RHYTHM_WATCH_SWITCH_MS) {
        const tried = st.tried || (st.tried = []);
        if (!tried.includes(st.focus)) tried.push(st.focus);
        const next = st.focusManual ? null : st.people.find((x) => !tried.includes(x.id) && x.id !== st.focus);
        if (next) { setFocus(next.id, false); emit(); }
        else if (!st.noDetail) { st.noDetail = true; emit(); }
      }
    }
    if (st.phase === 'connecting' && since > 12000) {
      if (st.quiet) { api.stop(); return; }   // 待機中の人が、見られる演奏が無いまま。静かにやめる
      st.phase = st.heard ? 'waiting' : 'none'; emit();
    }
    if (st.member) {
      // 待機中のメンバー: 入った直後の3回だけ「見ています」を送り(演奏中の部屋だと wi が返る)、見えてからは10秒ごと
      const marks = [1000, 6000, 15000];
      if (st.phase === 'playing' ? now - st.lastPing >= RHYTHM_WATCH_PING_MS : marks.some((m) => since >= m && st.lastPing < st.openedAt + m)) ping();
    } else if (now - st.lastPing >= RHYTHM_WATCH_PING_MS) ping();
  };
  const api = {
    // code の部屋を見る。member=true は部屋のメンバーが待機中に見るとき(quiet=演奏が見つからなければ何も出さずにやめる)
    // joinable=true … 公開の部屋の一覧から見たとき。観戦の画面に、別に「この部屋に入る」を出す(観戦そのものは見るだけで、次の曲にも入らない・2026-11-15 r1115-161)
    start(code, { member = false, quiet = false, joinable = false, name = '' } = {}) {
      const c = rhythmMultiNormalizeCode(code);
      if (!c) return false;
      api.stop();
      const v = RHYTHM_MULTI.view();
      if (member && !(v && v.code === c)) return false;
      const now = Date.now();
      st = { code: c, member, quiet, joinable: !member && joinable === true, wid: member ? v.selfId : rhythmMultiMakeId('w'), phase: 'connecting', round: '', songId: '', people: [], rows: {}, focus: '', focusAt: 0, focusManual: false, noDetail: false, tried: [], members: {}, judged: {}, marks: {}, openedAt: now, lastPing: 0, lastPg: 0, heard: false,
        chat: [], name: rhythmMultiText(name, 12) || '名無しのブリーダー', lastSayAt: 0, sayRound: '', sayCount: 0 };
      if (member) RHYTHM_MULTI.setWatchFeed(feed);
      else {
        sock = rhythmMultiOpenSocket({ topic: RHYTHM_MULTI_ROOM_TOPIC + rhythmMultiTopicTag() + c, onOpen: () => ping(), onMessage: feed, onClose: () => {} });
      }
      tickTimer = setInterval(tick, 1000);
      emit();
      return true;
    },
    stop() {
      if (tickTimer) clearInterval(tickTimer);
      tickTimer = null;
      if (sock) { try { sock.close(); } catch (_) { /* 無視 */ } }
      sock = null;
      if (st && st.member) RHYTHM_MULTI.setWatchFeed(null);
      const had = !!st;
      st = null;
      if (had) emit();
    },
    focus(id) { if (!st || !st.people.some((x) => x.id === id)) return; setFocus(id, true); emit(); },
    // 観戦の人のひとこと(r1115-189)。返すのは 'ok' / 'wait'(3秒たっていない) / 'max'(この曲は20回送った) / 'no'(送れない)。
    // 部屋のメンバーではないので hb は送らない。自分の分はすぐ欄に出す(部屋からの返りは同じ番号なので2度出ない)
    say(text, stamp = null) {
      if (!st || st.member || !sock) return 'no';
      const clean = rhythmMultiText(text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
      if (!clean) return 'no';
      const now = Date.now();
      const round = st.round || '';
      if (st.sayRound !== round) { st.sayRound = round; st.sayCount = 0; }
      if (st.sayCount >= RHYTHM_WATCH_CHAT_ROUND_MAX) return 'max';
      if (now - st.lastSayAt < RHYTHM_WATCH_CHAT_INTERVAL_MS) return 'wait';
      const sp = stamp && multiStampCleanFace(stamp.f) && multiStampCleanWord(stamp.w) ? { sf: stamp.f, sw: stamp.w } : {};
      const body = sp.sw === 'x' ? multiStampCleanText(clean) : clean;
      if (!body) return 'no';
      st.lastSayAt = now; st.sayCount += 1;
      const msg = { t: 'wc', id: st.wid, name: st.name, text: body, cid: `w${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`, ...sp };
      sock.send(msg);
      feed(msg);
      return 'ok';
    },
    view() { return st; },
    on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // 演奏中の部屋の一覧(受付の通信路で、演奏中の人が10秒ごとに知らせる wroom を聞く)。onList([{code,n,hn,hi,hr,hb,sg}])を1秒ごとに呼ぶ。止める関数を返す
    listRooms(onList) {
      const rooms = {};
      const lobbySock = rhythmMultiKeepSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + 'free',
        onMessage: (raw) => {
          if (!raw || raw.t !== 'wroom') return;
          const code = rhythmMultiNormalizeCode(raw.code);
          if (!code) return;
          rooms[code] = { code, n: rhythmMultiInt(raw.n, RHYTHM_MULTI_ROOM_MAX), hn: rhythmMultiText(raw.hn, 12), hi: rhythmMultiText(raw.hi, 60), hr: rhythmMultiInt(raw.hr, 9999), hb: rhythmMultiText(raw.hb, 64).replace(/[^A-Za-z0-9_-]/g, ''), sg: rhythmMultiText(raw.sg, 60), seen: Date.now() };
        },
      });
      const timer = setInterval(() => {
        const now = Date.now();
        Object.keys(rooms).forEach((k) => { if (now - rooms[k].seen > 2.2 * RHYTHM_WATCH_AD_MS) delete rooms[k]; });
        try { onList(Object.values(rooms).sort((a, b) => (b.n - a.n) || (a.code < b.code ? -1 : 1))); } catch (_) { /* 無視 */ }
      }, 1000);
      return () => { clearInterval(timer); try { lobbySock.close(); } catch (_) { /* 無視 */ } };
    },
  };
  return api;
})();

// ---- 対戦の記録(2026-10-03・ユーザー指示「一緒に遊んだ記録」) ----
// 新しい保存キー。ライブの回数・MVPの回数・いちばん高いチームの平均・いちばん長い連続・最近30回ぶん。
// 読むときは必ず rhythmMultiNormalizeRecord を通す(無い・壊れているときは0から)。同じ回(round)は2度数えない
const RHYTHM_MULTI_RECORD_KEY = 'mh_rhythm_multi_record_v1';
const RHYTHM_MULTI_RECORD_RECENT_MAX = 30;
const rhythmMultiNormalizeRecord = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const int = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0);
  const recent = (Array.isArray(o.recent) ? o.recent : []).filter((x) => x && typeof x === 'object').slice(0, RHYTHM_MULTI_RECORD_RECENT_MAX).map((x) => ({
    at: int(x.at), round: rhythmMultiText(x.round, 40), songId: rhythmMultiText(x.songId, 60),
    avg: int(x.avg), score: int(x.score), n: Math.min(RHYTHM_MULTI_ROOM_MAX, Math.max(1, int(x.n) || 1)), streak: Math.max(1, int(x.streak) || 1),
    mvp: x.mvp === true, quit: x.quit === true,
    names: (Array.isArray(x.names) ? x.names : []).slice(0, RHYTHM_MULTI_ROOM_MAX - 1).map((n) => rhythmMultiText(n, 12)).filter(Boolean),
  }));
  return { lives: int(o.lives), mvp: int(o.mvp), bestAvg: int(o.bestAvg), bestStreak: int(o.bestStreak), lastRound: rhythmMultiText(o.lastRound, 40), recent };
};
const rhythmMultiAddRecord = (record, entry) => {
  const rec = rhythmMultiNormalizeRecord(record);
  if (!entry || !entry.round || rec.lastRound === entry.round || rec.recent.some((x) => x.round === entry.round)) return rec;
  const one = rhythmMultiNormalizeRecord({ recent: [entry] }).recent[0];
  return {
    lives: rec.lives + 1, mvp: rec.mvp + (one.mvp ? 1 : 0), bestAvg: Math.max(rec.bestAvg, one.avg), bestStreak: Math.max(rec.bestStreak, one.streak),
    lastRound: one.round, recent: [one, ...rec.recent].slice(0, RHYTHM_MULTI_RECORD_RECENT_MAX),
  };
};

// 結果の帯(横)の曲名の字。全角2・半角1で数え、長い名前だけ小さくして2行に収める(省略はしない)
const rhythmMultiResultTitleSize = (name) => {
  const units = Array.from(String(name || '')).reduce((n, c) => n + (c.charCodeAt(0) > 255 ? 2 : 1), 0);
  return units > 52 ? 'landscape:text-[11px]' : units > 34 ? 'landscape:text-xs' : '';
};

const useRhythmMultiView = () => {
  const [view, setView] = React.useState(() => RHYTHM_MULTI.view());
  React.useEffect(() => {
    const refresh = () => setView(RHYTHM_MULTI.view());
    refresh();
    return RHYTHM_MULTI.subscribe(refresh);
  }, []);
  return view;
};

// 抽選された曲に、自分の希望の難易度が無いときは、希望より易しい中でいちばん難しいものへ(無ければ最も易しいもの)
const rhythmMultiPickDifficulty = (available, wishId, orderIds) => {
  if (!available.length) return null;
  const exact = available.find((d) => d.id === wishId);
  if (exact) return exact;
  const rank = (id) => orderIds.indexOf(id);
  const want = rank(wishId);
  const lower = available.filter((d) => rank(d.id) < want).sort((a, b) => rank(b.id) - rank(a.id));
  if (lower.length) return lower[0];
  return available.slice().sort((a, b) => rank(a.id) - rank(b.id))[0];
};

// ---- 画面 ----
// 部屋の中の状態は React の外(RHYTHM_MULTI)にあるので、画面を行き来しても部屋は切れない。
// チャット欄(2026-10-03・ユーザー指摘「チャットが使いにくい」で作り直し)。
// 上に見出しと✕、真ん中に発言の一覧(高さいっぱい)、下に定型文(折り返して全部見せる)と入力欄
// チャットの「◯◯に聞く」の札を開いておくか(2026-11-07)。新しいキーで端末に覚える。無い・壊れていれば畳む
const RHYTHM_MULTI_ASK_OPEN_KEY = 'mh_rhythm_multi_ask_open_v1';
const rhythmMultiAskOpenLoad = () => { try { return localStorage.getItem(RHYTHM_MULTI_ASK_OPEN_KEY) === '1'; } catch (_) { return false; } };
const rhythmMultiAskOpenSave = (on) => { try { localStorage.setItem(RHYTHM_MULTI_ASK_OPEN_KEY, on ? '1' : '0'); } catch (_) { /* 保存できなくても、その場では開け閉めできる */ } };
function RhythmMultiChatPanel({ view, phase = '', members = [], resolveIconUrl = null, onClose = null, talkTip = '', onTalkTipClose = null, askName = '' }) {
  const [chatText, setChatText] = React.useState('');
  const [waitNote, setWaitNote] = React.useState(false);
  const listRef = React.useRef(null);
  const count = view && view.chat ? view.chat.length : 0;
  React.useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);
  // 続けて押したときは「少し待ってね」を出す(送れなかったことが分からないと、何度も押してしまう)
  const send = (text) => {
    const ok = RHYTHM_MULTI.sendChat(text);
    setWaitNote(!ok && !!String(text || '').trim());
    return ok;
  };
  const submit = () => { if (send(chatText)) setChatText(''); };
  // スタンプ(2026-11-11)。ひとことの欄と切り替える。どちらを開いていたかは、その場だけ覚える
  const [stampOpen, setStampOpen] = React.useState(false);
  const [stampEdit, setStampEdit] = React.useState(false);
  const sendStamp = (x) => { const ok = RHYTHM_MULTI.sendChat(x.text, { f: x.f, w: x.w }); setWaitNote(false); return ok; };
  const memberOf = (id) => members.find((m) => m.id === id) || null;
  const [askOpen, setAskOpen] = React.useState(() => rhythmMultiAskOpenLoad());
  const toggleAsk = () => setAskOpen((v) => { const next = !v; rhythmMultiAskOpenSave(next); return next; });
  return (
    <section data-rhythm-multi-chat className="flex h-full min-h-0 flex-col">
      <div className="flex shrink-0 items-center gap-2 pb-1.5">
        <h3 className="min-w-0 flex-1 text-sm font-black text-cyan-100">💬 チャット<small className="ml-1.5 text-[10px] font-bold text-slate-400">ルームの{count}件</small></h3>
        {onClose && <button data-rhythm-multi-chat-close type="button" onClick={onClose} className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black text-slate-200">閉じる</button>}
      </div>
      {talkTip && (
        <div data-rhythm-buddy-talk-tip className="mb-1.5 flex shrink-0 items-start gap-2 rounded-xl border border-lime-300/50 bg-lime-950/80 p-2 landscape:p-1.5">
          <span aria-hidden="true" className="text-lg leading-none">🎵</span>
          <p className="min-w-0 flex-1 text-[11px] font-black leading-snug text-lime-100 landscape:line-clamp-2 landscape:text-[10px]">呼んだマスモンに話しかけてみよう。「{talkTip}、調子どう?」のように名前を付けて聞くと、そのマスモンの本当の調子で答えます。「みんな」と呼ぶと全員が返します</p>
          {onTalkTipClose && <button type="button" aria-label="案内を閉じる" onClick={onTalkTipClose} className="min-h-[36px] min-w-[36px] shrink-0 rounded-lg bg-slate-800 text-sm font-black">✕</button>}
        </div>
      )}
      {/* LINE のように、自分の発言は右、ほかの人は左(顔アイコンつき) */}
      <ul ref={listRef} data-rhythm-multi-chat-list className="min-h-[6rem] flex-1 space-y-1.5 overflow-y-auto rounded-xl bg-slate-950/70 p-2 text-[15px] font-bold">
        {count === 0 && <li className="text-[12px] text-slate-500">まだ発言はありません。下の定型文をタップすると、すぐに送れます</li>}
        {view.chat.map((c) => {
          const mine = c.id === view.selfId;
          const m = memberOf(c.id);
          return (
            <li key={c.cid} data-rhythm-multi-chat-line className={`flex items-end gap-1.5 ${mine ? 'justify-end' : ''}`}>
              {!mine && (m
                ? <RhythmMultiAvatar m={m} resolveIconUrl={resolveIconUrl} sizeClass="h-8 w-8 shrink-0" small />
                : <span aria-hidden="true" className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs ${c.w ? 'bg-amber-900' : 'bg-slate-800'}`}>{c.w ? '👁' : '🎵'}</span>)}
              <span className={`flex min-w-0 max-w-[80%] flex-col ${mine ? 'items-end' : 'items-start'}`}>
                {!mine && <b className={`max-w-full truncate text-[10px] ${c.w ? 'text-amber-300' : 'text-amber-200'}`}>{c.w && <span data-rhythm-multi-chat-watch-tag className="mr-1 rounded bg-amber-400 px-1 text-[9px] text-amber-950">👁 観戦</span>}{c.name}</b>}
                {c.sf
                  ? <MultiStampView f={c.sf} w={c.sw} text={c.text} size={72} className={MULTI_STAMP.prefs().pic ? '' : `break-words rounded-2xl px-3 py-1.5 leading-snug ${mine ? 'rounded-br-sm bg-cyan-600 text-white' : c.w ? 'rounded-bl-sm bg-amber-200 text-amber-950' : 'rounded-bl-sm bg-slate-100 text-slate-900'}`} />
                  : <span data-rhythm-multi-chat-text={c.w ? 'watch' : undefined} className={`break-words rounded-2xl px-3 py-1.5 leading-snug ${mine ? 'rounded-br-sm bg-cyan-600 text-white' : c.w ? 'rounded-bl-sm bg-amber-200 text-amber-950' : 'rounded-bl-sm bg-slate-100 text-slate-900'}`}>{c.text}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      {/* 「マスモンに聞く」札と定型文。縦は高さを抑えて中だけ上下にすべらせ、横向きは1行で横にすべらせる
          (チャットの発言と自由入力の欄を押しつぶさない。2026-10-08・ユーザー報告「定型文のゾーンが動かせず、下の自由入力が出せない」) */}
      <div data-rhythm-multi-chat-mode className="mt-2 grid shrink-0 grid-cols-2 gap-1 landscape:hidden [[data-mh-view-rotation=true]_&]:hidden">
        <button type="button" data-rhythm-multi-chat-mode-btn="text" aria-pressed={!stampOpen} onClick={() => setStampOpen(false)}
          className={`min-h-[34px] rounded-lg text-[12px] font-black ${!stampOpen ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`}>💬 ひとこと</button>
        <button type="button" data-rhythm-multi-chat-mode-btn="stamp" aria-pressed={stampOpen} onClick={() => setStampOpen(true)}
          className={`min-h-[34px] rounded-lg text-[12px] font-black ${stampOpen ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`}>😊 スタンプ</button>
      </div>
      {stampOpen && (
        <div data-rhythm-multi-chat-stamps className="mt-2 max-h-[13.5rem] shrink-0 overflow-y-auto landscape:max-h-[9.5rem] [[data-mh-view-rotation=true]_&]:max-h-[9.5rem]">
          {/* 横向きは切り替えの段を置かない(発言の一覧の高さを残す)。ここから「ひとこと」へ戻る */}
          <button type="button" data-rhythm-multi-chat-mode-chip="text" onClick={() => setStampOpen(false)}
            className="mb-1.5 hidden min-h-[30px] rounded-full border border-cyan-300/40 bg-slate-900 px-2.5 text-[11px] font-black text-cyan-100 landscape:inline-flex landscape:items-center [[data-mh-view-rotation=true]_&]:inline-flex [[data-mh-view-rotation=true]_&]:items-center">💬 ひとことへ</button>
          <MultiStampPalette onSend={sendStamp} onEdit={() => setStampEdit(true)} cols={5} />
        </div>
      )}
      {stampEdit && <MultiStampEditor onClose={() => setStampEdit(false)} />}
      {!stampOpen && <>
      <div data-rhythm-multi-chat-quick className="mt-2 flex max-h-[8.5rem] shrink-0 flex-col gap-2 overflow-y-auto landscape:max-h-none [[data-mh-view-rotation=true]_&]:max-h-none landscape:flex-row [[data-mh-view-rotation=true]_&]:flex-row landscape:items-center [[data-mh-view-rotation=true]_&]:items-center landscape:gap-1.5 [[data-mh-view-rotation=true]_&]:gap-1.5 landscape:overflow-x-auto [[data-mh-view-rotation=true]_&]:overflow-x-auto landscape:overflow-y-hidden [[data-mh-view-rotation=true]_&]:overflow-y-hidden landscape:[scrollbar-width:none] [[data-mh-view-rotation=true]_&]:[scrollbar-width:none]">
        <button type="button" data-rhythm-multi-chat-mode-chip="stamp" onClick={() => setStampOpen(true)}
          className="hidden min-h-[34px] shrink-0 whitespace-nowrap rounded-full border border-cyan-300/60 bg-cyan-600 px-2.5 text-[11px] font-black text-white active:scale-95 landscape:inline-flex landscape:items-center [[data-mh-view-rotation=true]_&]:inline-flex [[data-mh-view-rotation=true]_&]:items-center">😊 スタンプ</button>
        {askName && (
          <div data-rhythm-buddy-ask={askOpen ? 'open' : 'closed'} className="flex shrink-0 flex-wrap items-center gap-1.5 landscape:flex-nowrap [[data-mh-view-rotation=true]_&]:flex-nowrap">
            {/* 2026-11-07 社長「みゅあにきくみたいなやつは閉じたりできるようにしたい」。はじめは畳み、押すと開く。開いたかどうかは端末に覚える */}
            <button type="button" data-rhythm-buddy-ask-toggle aria-expanded={askOpen} onClick={toggleAsk}
              className="min-h-[34px] shrink-0 whitespace-nowrap rounded-full border border-lime-300/40 bg-slate-900 px-2.5 text-[11px] font-black text-lime-300 active:scale-95">🎵 {askName}に聞く {askOpen ? '◂' : '▸'}</button>
            {askOpen && RHYTHM_BUDDY_ASK_CHIPS.map((chip) => (
              <button key={chip.label} data-rhythm-buddy-ask-chip type="button" onClick={() => send(`${askName}、${chip.text}`)}
                className="min-h-[34px] shrink-0 whitespace-nowrap rounded-full border border-lime-300/50 bg-lime-950/70 px-2.5 text-[11px] font-black text-lime-100 transition active:scale-95">{chip.label}</button>
            ))}
          </div>
        )}
        <RhythmMultiStampBar phase={phase} onSend={send} wrap limit={10} className="shrink-0 landscape:flex-nowrap [[data-mh-view-rotation=true]_&]:flex-nowrap" />
      </div>
      {waitNote && <small data-rhythm-multi-chat-wait className="mt-1 block shrink-0 text-[11px] font-black text-amber-300">続けて送るときは、少し待ってね</small>}
      <form className="mt-2 flex shrink-0 gap-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <input data-rhythm-multi-chat-input value={chatText} maxLength={RHYTHM_MULTI_CHAT_MAX_LENGTH} autoComplete="off" enterKeyHint="send"
          onChange={(e) => setChatText(e.target.value)} placeholder={`ひとこと(${RHYTHM_MULTI_CHAT_MAX_LENGTH}文字まで)`}
          className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950 px-3 text-base font-bold text-white" />
        <button data-rhythm-multi-chat-send type="submit" disabled={!chatText.trim()} className="min-h-[46px] shrink-0 rounded-xl bg-gradient-to-b from-cyan-500 to-cyan-700 px-4 text-sm font-black disabled:opacity-40">送信</button>
      </form>
      </>}
    </section>
  );
}

// 定型文。wrap なら折り返して全部見せる(横にすべらせて探さなくていい)。そうでなければ横に並べてすべらせる。
// 押したら、その札が「✓ 送信」に一瞬変わる(届いたか分からないと何度も押してしまう)。続けて送れないときは「⏳」
function RhythmMultiStampBar({ phase, onSend, className = '', limit = 0, wrap = false, big = false }) {
  const stamps = rhythmMultiStampsFor(phase);
  const shown = limit > 0 ? stamps.slice(0, limit) : stamps;
  const [flash, setFlash] = React.useState(null); // { text, ok }
  React.useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(timer);
  }, [flash]);
  const press = (stamp) => { const ok = onSend(stamp) !== false; setFlash({ text: stamp, ok }); };
  return (
    <div data-rhythm-multi-stamps className={`${wrap ? 'flex flex-wrap' : 'flex overflow-x-auto pb-0.5'} gap-1.5 ${className}`} style={wrap ? undefined : { scrollbarWidth: 'none' }}>
      {shown.map((stamp) => {
        const hit = flash && flash.text === stamp;
        return (
          <button key={stamp} data-rhythm-multi-chat-stamp type="button" onClick={() => press(stamp)}
            className={`shrink-0 whitespace-nowrap rounded-full border font-black transition active:scale-95 ${big ? 'min-h-[42px] px-3.5 text-[13px] max-[359px]:min-h-[34px] max-[359px]:px-2.5 max-[359px]:text-[11px] landscape:min-h-[32px] landscape:px-2 landscape:text-[11px]' : 'min-h-[38px] px-3 text-xs'} ${hit ? (flash.ok ? 'border-emerald-300 bg-emerald-600 text-white' : 'border-amber-300 bg-amber-700 text-white') : 'border-white/15 bg-slate-700/90 text-white'}`}>
            {hit ? (flash.ok ? '✓ 送信' : '⏳ 少し待って') : stamp}
          </button>
        );
      })}
    </div>
  );
}


// 選曲の画面の発言は、参加者の札の外の1か所(左上の題字の場所)へ出す(2026-12-26)。
//   札の上に出すと、札が低いので名前と曲名が隠れ、言葉も途中で「…」と切れていた。
//   続けて何人も話した時は1つずつ順に出す(読み終わる前に次の人へ替わらない)。待ちが長くなった古い発言は飛ばす(チャットの欄には残る)
const RHYTHM_MULTI_SAY_WAIT_MAX_MS = 15000;
const rhythmMultiSayReadMs = (c) => 1500 + 75 * [...String(c.text || '')].length;
const useRhythmMultiSay = (chat, on) => {
  const [cur, setCur] = React.useState(null);
  const seen = React.useRef(null);
  if (!seen.current) seen.current = new Set();
  const last = chat.length ? chat[chat.length - 1].cid : '';
  React.useEffect(() => {
    // 出していないあいだの発言は、見せた物として数える(選曲に入った時に、前の画面の古い言葉がまとめて出ない)
    if (!on) { chat.forEach((c) => seen.current.add(c.cid)); if (cur) setCur(null); return undefined; }
    const now = Date.now();
    const next = chat.find((c) => !seen.current.has(c.cid) && now - (c.at || 0) <= RHYTHM_MULTI_SAY_WAIT_MAX_MS);
    const swap = () => { if (next) seen.current.add(next.cid); setCur(next ? { c: next, from: Date.now() } : null); };
    if (!cur) { if (next) swap(); return undefined; }
    const until = cur.from + (next ? rhythmMultiSayReadMs(cur.c) : RHYTHM_MULTI_CHAT_BUBBLE_MS);
    const timer = setTimeout(swap, Math.max(0, until - now));
    return () => clearTimeout(timer);
  }, [on, last, cur]);
  return on && cur ? cur.c : null;
};
// 題字の場所の吹き出し。全部が入る大きさを、顔つきの 12・11px → 顔なしの 12・11・10px の順にさがす(顔が無くても、だれかは札のふちで分かる)。
//   それでも入らない長い言葉(細い画面だけ)は、読む間をおいて続きへ送る
function RhythmMultiSayBox({ say, member, resolveIconUrl, layout }) {
  const box = React.useRef(null);
  const stamp = say ? rhythmMultiBubbleStamp(say) : null;
  React.useLayoutEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    let timer = 0;
    const fit = () => {
      clearTimeout(timer);
      el.scrollTop = 0; delete el.dataset.more; el.style.overflowWrap = 'normal'; // 言葉の途中では折らない大きさを先にさがす
      const fits = () => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1;
      for (const [face, px, line] of [['1', 12, 15], ['1', 11, 14], ['', 12, 15], ['', 11, 14], ['', 10, 12]]) {
        el.closest('[data-rhythm-multi-say]').dataset.face = face; el.style.fontSize = `${px}px`; el.style.lineHeight = `${line}px`;
        if (fits()) return;
      }
      el.style.overflowWrap = 'anywhere';
      if (fits()) return;
      el.dataset.more = '1';
      timer = setTimeout(() => { el.scrollTop = el.scrollHeight; }, 1600);
    };
    fit();
    window.addEventListener('resize', fit);
    return () => { clearTimeout(timer); window.removeEventListener('resize', fit); };
  }, [say && say.cid, layout]);
  if (!say) return null;
  return (
    <span data-rhythm-multi-say className="pointer-events-none">
      {member && <span data-rhythm-multi-say-face><RhythmMultiAvatar m={member} resolveIconUrl={resolveIconUrl} sizeClass="h-8 w-8" /></span>}
      <span data-rhythm-multi-say-box>
        {stamp && <img src={multiStampFaceSrc(stamp.sf) || undefined} alt="" draggable={false} decoding="async" />}
        <span ref={box} data-rhythm-multi-say-text>{rfbSay(say.text)}</span>
      </span>
    </span>
  );
}

// カードの上の吹き出し(発言してから少しのあいだだけ)。
// 席のカードの中に収める(2026-11-07 社長のスクショ: 横・🔄横で吹き出しが席の下の曲の一覧に重なっていた)。2行まで・字は縦横で同じ大きさ
// スタンプ(2026-11-11)は text が { text, sf, sw }。絵で出さない設定のときは言葉だけ
const rhythmMultiBubbleStamp = (text) => (text && typeof text === 'object' && text.sf && MULTI_STAMP.prefs().pic ? text : null);
const rhythmMultiBubbleText = (text) => (text && typeof text === 'object' ? text.text : text);
// 見えている向きが横か(🔄で回しているときも、回した見た目で決める)
const useRhythmWatchWide = () => {
  const [wide, setWide] = React.useState(() => (typeof orientationIsLandscape === 'function' ? orientationIsLandscape() : false));
  React.useEffect(() => {
    const on = () => setWide(typeof orientationIsLandscape === 'function' ? orientationIsLandscape() : false);
    window.addEventListener('resize', on);
    const off = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.subscribe ? RHYTHM_VIEW_ROTATION.subscribe(on) : null;
    on();
    return () => { window.removeEventListener('resize', on); if (typeof off === 'function') off(); };
  }, []);
  return wide;
};
function RhythmMultiChatBubble({ text: raw, strip = false }) {
  const wide = useRhythmWatchWide();
  if (!raw) return null;
  const stamp = rhythmMultiBubbleStamp(raw);
  const text = rhythmMultiBubbleText(raw);
  // 縦の細い帯(札の高さ60px)では、絵を札の中の名前の上に大きく置き、言葉は札の下へ出す(名前を隠さない・2026-11-15 r1115-039)
  if (stamp && strip && !wide) return (
    <span data-rhythm-multi-chat-bubble data-rhythm-multi-stamp-bubble data-rhythm-multi-stamp-strip className="mh-seat-stamp-strip pointer-events-none absolute inset-x-0.5 bottom-[17px] top-[3px] z-40 flex items-start justify-center [container-type:size]">
      <span className="relative flex h-full w-full justify-center">
        <img src={multiStampFaceSrc(stamp.sf) || undefined} alt="" draggable={false} decoding="async" className="mh-seat-stamp-strip-img block rounded-lg bg-white object-cover shadow-lg" />
        <b className="mh-seat-stamp-strip-word absolute inset-x-0 bottom-[3px] block whitespace-nowrap rounded-b-lg bg-white/90 px-0.5 text-center font-black leading-tight text-slate-900" style={{ fontSize: `${Math.max(6.5, Math.min(9, 62 / Math.max(1, Array.from(String(text || '')).length)))}px` }}>{text}</b>
      </span>
    </span>
  );
  if (stamp) return (
    <span data-rhythm-multi-chat-bubble data-rhythm-multi-stamp-bubble className="pointer-events-none absolute inset-x-0.5 bottom-0.5 top-3 z-40 flex items-start justify-center overflow-hidden landscape:top-0.5 [[data-mh-view-rotation=true]_&]:top-0.5 [container-type:size]">
      {/* 席のカードの高さに合わせて、絵の大きさを決める(CSS は index.html の mh-seat-stamp)。絵が大きすぎると下の言葉が切れ、
          横・🔄横の低いカードでは名前に重なっていた(2026-11-15 r1115-025)。縦は「絵の下に言葉」、横・🔄横は「絵の右に言葉」 */}
      <span className="mh-seat-stamp flex max-h-full max-w-full items-center rounded-xl bg-white p-0.5 shadow-lg">
        <img src={multiStampFaceSrc(stamp.sf) || undefined} alt="" draggable={false} decoding="async" className="mh-seat-stamp-img block shrink-0 rounded-lg object-cover" />
        <b className="mh-seat-stamp-word block min-w-0 text-[10px] font-black leading-tight text-slate-900">{text}</b>
      </span>
    </span>
  );
  return (
    <span data-rhythm-multi-chat-bubble className="pointer-events-none absolute inset-x-0.5 bottom-0.5 top-3 z-40 flex items-start justify-center overflow-hidden landscape:top-0.5 [[data-mh-view-rotation=true]_&]:top-0.5">
      {/* 席のカードが低い横(高さ38px)でも2行が白い箱に入るよう、箱の上の余白を詰める。字は言葉の切れ目(jaWrap)で折り、2行を超える分は「…」で省く(2026-11-14 社長の止め絵: 2行目が箱の下へはみ出して切れていた) */}
      <span className="line-clamp-2 max-h-full max-w-full overflow-hidden rounded-xl bg-white px-1.5 py-0.5 text-center text-[10px] font-black leading-tight text-slate-900 shadow-lg" style={typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : { wordBreak: 'keep-all', overflowWrap: 'anywhere' }}>{homeRefreshOn() ? rfbSay(text) : typeof jaWrap === 'function' ? jaWrap(text) : text}</span>
    </span>
  );
}

// 結果画面の吹き出し(2026-11-07 社長「モンビーマルチで結果画面で喋ったときも吹き出しだして」)。
// カードの中に重ねると「👑 MVP」の札を隠し、カードの枠で切れて吹き出しに見えなかった。カードの外の上へ出し、しっぽをカードへ向ける。
// 置き場所は結果画面の一覧(ul)の上の余白。カードと同じ5列に並べるので、だれの発言か分かる
function RhythmMultiResultBubble({ text: raw }) {
  if (!raw) return null;
  const stamp = rhythmMultiBubbleStamp(raw);
  const text = rhythmMultiBubbleText(raw);
  if (stamp) return (
    <span data-rhythm-multi-chat-bubble data-rhythm-multi-result-bubble data-rhythm-multi-stamp-bubble className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
      <span className="relative flex max-w-full flex-col items-center rounded-xl border-2 border-sky-300 bg-white p-0.5 shadow-[0_2px_10px_rgba(0,0,0,.5)]">
        <img src={multiStampFaceSrc(stamp.sf) || undefined} alt="" draggable={false} decoding="async" className="block h-12 w-12 rounded-lg object-cover landscape:h-10 landscape:w-10" />
        <b className="block max-w-full truncate text-[10px] font-black leading-tight text-slate-900">{text}</b>
        <i aria-hidden="true" className="absolute -bottom-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-sky-300 bg-white" />
      </span>
    </span>
  );
  return (
    <span data-rhythm-multi-chat-bubble data-rhythm-multi-result-bubble className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
      <span className="relative max-w-full rounded-xl border-2 border-sky-300 bg-white px-1.5 py-0.5 text-center text-[11px] font-black leading-tight text-slate-900 shadow-[0_2px_10px_rgba(0,0,0,.5)] landscape:text-xs" style={JA_WRAP_STYLE}>
        {/* 言葉の切れ目で折る(「セッションL / vが上が…」と途中で折れていた・2026-11-08 ミハリ) */}
        <span className="line-clamp-2 [@media(orientation:portrait)_and_(min-height:700px)]:line-clamp-3">{homeRefreshOn() ? rfbSay(text) : jaWrap(text)}</span>
        <i aria-hidden="true" className="absolute -bottom-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-sky-300 bg-white" />
      </span>
    </span>
  );
}

// ---- 2026-10-03・ユーザー指示「フレンド申請と待ち時間の目安」「ごほうびと記録」で足した小さな部品 ----
// 部品の中に自分の状態を持たせる(大きな画面の部品の途中で return するので、そこへ hooks を足さないため)

// ---- いまモンヒロビートにいる人(2026-11-08 社長「モンビーにいる場合どこで一緒にやれるかとかわかりやすくしてほしい」・決めごとは全部 A) ----
// モードえらびから「部屋を作って呼ぶ/誘う」を押したときの予約。部屋に入ると画面が作り直される(key=gameState)ので、画面の外に置く。
//   1分より古い予約は使わない(部屋を作れなかったときに、あとで別の部屋で急に窓が開かないように)
const RHYTHM_MULTI_PRESENCE_PENDING = { call: '', invite: '', at: 0 };
const rhythmMultiTakePresencePending = () => {
  const p = RHYTHM_MULTI_PRESENCE_PENDING;
  const fresh = Date.now() - p.at < 60000;
  const out = fresh ? { call: p.call, invite: p.invite } : { call: '', invite: '' };
  p.call = ''; p.invite = ''; p.at = 0;
  return out;
};
// フレンドの札の種類: room=フリーマッチの部屋を開いている / here=モンヒロビートにいる(部屋はまだ) / busy=部屋で遊び中(合言葉の部屋か演奏中で、いまは入れない)
// 助手の顔の絵(assistantFaceSrc は助手の中身を受け取る。id ではない)
const rhythmBeatAssistantFace = (id) => { try { const who = typeof assistantById === 'function' ? assistantById(id) : null; return who && typeof assistantFaceSrc === 'function' ? (assistantFaceSrc(who, 'happy') || '') : ''; } catch (_) { return ''; } };
const RHYTHM_BEAT_PRESENCE_KIND = Object.freeze({
  room: { tag: '🏠 部屋あり', color: '#34d399' },
  here: { tag: '💌 誘える', color: '#38bdf8' },
  busy: { tag: '🎮 部屋で遊び中', color: '#a78bfa' },
  // 合言葉(プライベート)の部屋にいる(2026-11-08 オトズレ3の roomPrivate)。いまは入れない
  private: { tag: '🔑 プライベート中', color: '#fbbf24' },
});
// フレンド(プレイヤー)の顔は、ほかの画面(フレンド一覧・プロフィール)と同じ部品 ProfileAvatar で出す(顔アイコン+プロフィールのフレーム)。
// フレームの無い人・まだ届いていない人も同じ部品(丸い顔だけ)。自前の四角い枠は使わない(2026-11-08 社長「顔アイコンとフレームと他の出し方と同じ作りにして」)
const rhythmBeatFriendFramed = (f, resolve) => !!(f && typeof ProfileAvatar === 'function' && typeof resolve === 'function');
const rhythmBeatFriendFrameId = (f) => (f && f.profileFrame && f.profileFrame !== 'none' ? f.profileFrame : null);
const rhythmBeatFriendFace = (f) => <span className="grid h-full w-full place-items-center rounded-full bg-slate-800 text-xs" aria-hidden="true">🙂</span>;
function RhythmBeatPresenceStrip({ assistants = [], friends = [], onPick, resolveIconUrl }) {
  // 助手は丸い枠(ここの face)。フレンド(プレイヤー)はほかの画面と同じ ProfileAvatar
  const face = (src, color, label, who) => (
    <span data-rhythm-beat-presence-face={who} className={`relative block h-11 w-11 overflow-hidden border-2 bg-slate-900 ${who === 'assistant' ? 'rounded-full' : 'rounded-lg'}`} style={{ borderColor: color }}>
      {src ? <img src={src} style={monsterArtStyle(src, undefined, "h-full w-full object-cover")} alt="" draggable={false} className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-lg" aria-hidden="true">{label}</span>}
    </span>
  );
  return (
    <section data-rhythm-beat-presence className="rounded-2xl border-[1.5px] border-amber-300/60 bg-gradient-to-r from-indigo-950/95 to-slate-900/95 px-2.5 py-2">
      <div className="flex items-center gap-1.5 text-[11px] font-black text-amber-200">
        <span className="min-w-0 break-keep truncate">🎵 いまモンヒロビートにいる人</span>
        <small className="ml-auto text-[10.5px] font-bold text-slate-200 max-[359px]:text-[9.5px]">押すと一緒に遊べる所</small>
      </div>
      {/* 助手とフレンドを分けて並べる。同じ名前のプレイヤーもいるので、見出し・札・枠の形でも見分ける(2026-11-08 社長「助手とプレイヤーで区別つくようにして」) */}
      {assistants.length > 0 && (
        <div data-rhythm-beat-presence-group="assistant" className="mt-1.5">
          <h4 className="text-[10px] font-black text-pink-300">🤖 助手 <small className="text-[9px] font-bold text-slate-300">練習中・券なしで呼べる</small></h4>
          <div className="mt-1 flex flex-wrap gap-2 pb-0.5">
            {assistants.map((a) => (
              <button key={`a-${a.id}`} type="button" data-rhythm-beat-presence-assistant={a.id} onClick={() => onPick({ kind: 'assistant', id: a.id })}
                className="flex w-[58px] shrink-0 flex-col items-center rounded-xl bg-pink-500/10 pt-1 text-center active:scale-95">
                {face(rhythmBeatAssistantFace(a.id), '#f472b6', '🎤', 'assistant')}
                <b data-rhythm-beat-presence-mark="assistant" className="mt-0.5 block whitespace-nowrap rounded bg-pink-300 px-1 text-[8px] font-black leading-tight text-slate-950">助手</b>
                <b className="mt-0.5 block w-full truncate text-[10px] font-black leading-tight text-white">{a.name}</b>
                <small className="block whitespace-nowrap text-[8.5px] font-black text-pink-300">🎤 呼べる</small>
              </button>
            ))}
          </div>
        </div>
      )}
      {friends.length > 0 && (
        <div data-rhythm-beat-presence-group="friend" className={`mt-1.5 ${assistants.length > 0 ? 'border-t border-white/15 pt-1.5' : ''}`}>
          <h4 className="text-[10px] font-black text-sky-300">👥 フレンド <small className="text-[9px] font-bold text-slate-300">プレイヤー</small></h4>
          <div className="mt-1 flex flex-wrap gap-2 pb-0.5">
            {friends.map((f) => {
              const k = RHYTHM_BEAT_PRESENCE_KIND[f.kind] || RHYTHM_BEAT_PRESENCE_KIND.here;
              return (
                <button key={`f-${f.otherId}`} type="button" data-rhythm-beat-presence-friend={f.otherId} data-rhythm-beat-presence-kind={f.kind} onClick={() => onPick({ kind: 'friend', id: f.otherId })}
                  className="flex w-[58px] shrink-0 flex-col items-center rounded-xl bg-sky-500/10 pt-1 text-center active:scale-95">
                  {rhythmBeatFriendFramed(f, resolveIconUrl) ? (
                    <span data-rhythm-beat-presence-face="friend" data-rhythm-beat-presence-framed={rhythmBeatFriendFrameId(f) || undefined} className="block h-11 w-11 shrink-0">
                      <ProfileAvatar src={f.icon ? resolveIconUrl(f.icon) : ''} id={f.icon} frameId={rhythmBeatFriendFrameId(f)} small fit alt="" className="h-11 w-11" fallback={rhythmBeatFriendFace(f)} />
                    </span>
                  ) : face(f.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(f.icon) : '', k.color, '🙂', 'friend')}
                  <b data-rhythm-beat-presence-mark="friend" className="mt-0.5 block whitespace-nowrap rounded bg-sky-300 px-1 text-[8px] font-black leading-tight text-slate-950">フレンド</b>
                  <b className="mt-0.5 block w-full truncate text-[10px] font-black leading-tight text-white">{f.userName}</b>
                  <small className="block whitespace-nowrap text-[8.5px] font-black" style={{ color: k.color }}>{k.tag}</small>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
// 「いまモンヒロビートにいる人」の顔の束(2026-11-08 社長「助手は立ち絵の端・プレイヤーはフリーマッチの所」)。
// 見出しの横にまとめて置くと、縦で「モードえらび」とビートランクの行に重なって切れた。
// 高さを使わない置き方(枠の角に重ねる)なので、立ち絵の枠も下の段のボタンも押し出さない。
// 顔を押すと、その人の窓(どこで一緒に遊べるか)。max を超えたぶんは「+N」で、押すと一覧の窓
// フリーマッチのボタンの中に置くので、ボタンの入れ子にしない(role="button" の span。押しても下のボタンへ伝えない)
// names … フレンドは顔の下に名前(2026-11-08 社長「プレイヤーは名前もないとわからない」)。長い名前は「…」で切る
function RhythmBeatVisitorFaces({ assistants = [], friends = [], max = 3, size = 26, where = '', names = false, onPick, onMore, resolveIconUrl, className = '' }) {
  const items = [
    ...assistants.map((a) => ({ kind: 'assistant', id: a.id, name: a.name, src: rhythmBeatAssistantFace(a.id), color: '#f472b6' })),
    ...friends.map((f) => ({ kind: 'friend', id: f.otherId, name: f.userName, f, src: f.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(f.icon) : '', color: (RHYTHM_BEAT_PRESENCE_KIND[f.kind] || RHYTHM_BEAT_PRESENCE_KIND.here).color })),
  ];
  if (!items.length) return null;
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  const tap = (fn) => (e) => { e.stopPropagation(); e.preventDefault(); if (typeof Audio_ !== 'undefined' && Audio_.fgSe) Audio_.fgSe.tap(); fn(); };
  const key = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') tap(fn)(e); };
  const px = `${size}px`;
  return (
    <span data-rhythm-beat-visitors={where} className={`flex items-center ${className}`} onClick={(e) => e.stopPropagation()}>
      {shown.map((it) => (
        <span key={`${it.kind}-${it.id}`} role="button" tabIndex={0} aria-label={`${it.kind === 'assistant' ? '助手' : 'フレンド'} ${it.name}`}
          data-rhythm-beat-visitor={it.kind} data-rhythm-beat-visitor-id={it.id} data-rhythm-beat-visitor-kind={it.kind === 'friend' ? it.f.kind : 'practice'}
          onClick={tap(() => onPick({ kind: it.kind, id: it.id }))} onKeyDown={key(() => onPick({ kind: it.kind, id: it.id }))}
          className={`relative shrink-0 cursor-pointer active:scale-90 ${names ? 'flex flex-col items-center' : 'block'}`} style={names ? { width: `${size + 18}px` } : { width: px, height: px }}>
          <span className="relative block shrink-0" style={{ width: px, height: px }}>
          {it.kind === 'friend' && rhythmBeatFriendFramed(it.f, resolveIconUrl) ? (
            <span data-rhythm-beat-presence-face="friend" data-rhythm-beat-presence-framed={rhythmBeatFriendFrameId(it.f) || undefined} className="block h-full w-full">
              <ProfileAvatar src={it.src} id={it.f.icon} frameId={rhythmBeatFriendFrameId(it.f)} small fit alt="" className="h-full w-full" fallback={rhythmBeatFriendFace(it.f)} />
            </span>
          ) : (
            <span data-rhythm-beat-presence-face={it.kind} className={`block h-full w-full overflow-hidden border-2 bg-slate-900 shadow ${it.kind === 'assistant' ? 'rounded-full' : 'rounded-md'}`} style={{ borderColor: it.color }}>
              {it.src ? <img src={it.src} style={monsterArtStyle(it.src, undefined, "h-full w-full object-cover")} alt="" draggable={false} className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-xs" aria-hidden="true">🙂</span>}
            </span>
          )}
          </span>
          {names && <b data-rhythm-beat-visitor-name className="block w-full truncate text-center text-[8px] font-black leading-[9px] text-slate-950">{it.name}</b>}
        </span>
      ))}
      {rest > 0 && (
        <span role="button" tabIndex={0} data-rhythm-beat-visitors-more={where} aria-label={`ほか${rest}人を見る`} onClick={tap(onMore)} onKeyDown={key(onMore)}
          className="grid shrink-0 cursor-pointer place-items-center rounded-full border-2 border-white/70 bg-slate-900/90 text-[10px] font-black text-white active:scale-90" style={{ width: px, height: px }}>+{rest}</span>
      )}
    </span>
  );
}
// フリーマッチの札の中の「いまモンヒロビートにいる人」(2026-12-20 社長「フリーマッチにいる人をもっと見やすくしてほしい」)。
// 前は札の右上・下の端に 20px の顔と 8px の名前で、名前が「キ…」と切れ、暗い地に暗い字で読めなかった。
// 札の幅いっぱいの行に、顔(24px)+ 名前(11px・白)の札を並べる。名前は切らない(10字まで。入らなければ札の中で2行に折る)。
// 見出し「モンヒロビートにいる人」を付け、上の「いま◯人が待っています」(フリーマッチの受付の数)と別の話だと分かるようにする。
// 入りきらない人は「ほか◯人」の札で、押すと一覧の窓。ボタンの入れ子にしないので role="button" の span
function RhythmFreeCardPeople({ assistants = [], friends = [], max = 3, onPick, onMore, resolveIconUrl }) {
  const items = [
    ...assistants.map((a) => ({ kind: 'assistant', id: a.id, name: a.name, src: rhythmBeatAssistantFace(a.id), color: '#f472b6' })),
    ...friends.map((f) => ({ kind: 'friend', id: f.otherId, name: f.userName, f, src: f.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(f.icon) : '', color: (RHYTHM_BEAT_PRESENCE_KIND[f.kind] || RHYTHM_BEAT_PRESENCE_KIND.here).color })),
  ];
  if (!items.length) return null;
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  const tap = (fn) => (e) => { e.stopPropagation(); e.preventDefault(); if (typeof Audio_ !== 'undefined' && Audio_.fgSe) Audio_.fgSe.tap(); fn(); };
  const key = (fn) => (e) => { if (e.key === 'Enter' || e.key === ' ') tap(fn)(e); };
  return (
    <span data-rhythm-free-people data-rhythm-beat-visitors="free" className="relative z-10 block w-full min-w-0" onClick={(e) => e.stopPropagation()}>
      <small data-rhythm-free-people-head className="block text-[10px] font-bold leading-tight">モンヒロビートにいる人</small>
      <span className="mt-1 flex min-w-0 flex-wrap gap-1">
        {shown.map((it) => (
          <span key={`${it.kind}-${it.id}`} role="button" tabIndex={0} aria-label={`${it.kind === 'assistant' ? '助手' : 'フレンド'} ${it.name}`}
            data-rhythm-beat-visitor={it.kind} data-rhythm-beat-visitor-id={it.id} data-rhythm-beat-visitor-kind={it.kind === 'friend' ? it.f.kind : 'practice'}
            onClick={tap(() => onPick({ kind: it.kind, id: it.id }))} onKeyDown={key(() => onPick({ kind: it.kind, id: it.id }))}
            data-rhythm-free-person className="flex min-h-[32px] min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-lg border py-0.5 pl-0.5 pr-1.5 active:translate-y-px" style={{ borderColor: it.color }}>
            <span className="relative block h-6 w-6 shrink-0">
              {it.kind === 'friend' && rhythmBeatFriendFramed(it.f, resolveIconUrl) ? (
                <span data-rhythm-beat-presence-face="friend" data-rhythm-beat-presence-framed={rhythmBeatFriendFrameId(it.f) || undefined} className="block h-full w-full">
                  <ProfileAvatar src={it.src} id={it.f.icon} frameId={rhythmBeatFriendFrameId(it.f)} small fit alt="" className="h-full w-full" fallback={rhythmBeatFriendFace(it.f)} />
                </span>
              ) : (
                <span data-rhythm-beat-presence-face={it.kind} className={`block h-full w-full overflow-hidden border bg-slate-900 ${it.kind === 'assistant' ? 'rounded-full' : 'rounded-md'}`} style={{ borderColor: it.color }}>
                  {it.src ? <img src={it.src} style={monsterArtStyle(it.src, undefined, "h-full w-full object-cover")} alt="" draggable={false} className="h-full w-full object-cover" /> : null}
                </span>
              )}
            </span>
            <b data-rhythm-beat-visitor-name className="min-w-0 text-[11px] font-black leading-[13px]">{it.name}</b>
          </span>
        ))}
        {rest > 0 && (
          <span role="button" tabIndex={0} data-rhythm-beat-visitors-more="free" aria-label={`ほか${rest}人を見る`} onClick={tap(onMore)} onKeyDown={key(onMore)}
            data-rhythm-free-person-more className="flex min-h-[32px] shrink-0 cursor-pointer items-center rounded-lg border px-1.5 text-[11px] font-black active:translate-y-px">ほか{rest}人</span>
        )}
      </span>
    </span>
  );
}
// 見出しのボタンから開く一覧。中身は帯と同じで、顔を押すと下の窓へ進む
function RhythmBeatPresenceList({ open, assistants, friends, onPick, onClose, resolveIconUrl }) {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-[85400] flex items-end justify-center p-3 landscape:items-center" data-rhythm-beat-presence-list>
      <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/70" onClick={onClose} />
      <div className="relative w-full max-w-sm space-y-2">
        <RhythmBeatPresenceStrip assistants={assistants} friends={friends} onPick={onPick} resolveIconUrl={resolveIconUrl} />
        <button type="button" data-rhythm-beat-presence-list-close className="block w-full rounded-xl bg-slate-700 py-2.5 text-sm font-black text-white active:scale-[.98]" onClick={onClose}>閉じる</button>
      </div>
    </div>
  );
}
// 帯の顔を押したときの窓。助手は「どこで一緒に演奏できるか」を1行で、フレンドは入る/誘う
function RhythmBeatPresenceSheet({ pick, friend = null, onClose, onCallAssistant, onJoinRoom, onInvite, resolveIconUrl }) {
  if (!pick) return null;
  const isAssistant = pick.kind === 'assistant';
  const who = isAssistant && typeof assistantById === 'function' ? assistantById(pick.id) : null;
  const name = isAssistant ? (who && who.name) || '助手' : (friend && friend.userName) || 'フレンド';
  const k = !isAssistant && friend ? (RHYTHM_BEAT_PRESENCE_KIND[friend.kind] || RHYTHM_BEAT_PRESENCE_KIND.here) : null;
  const src = isAssistant ? rhythmBeatAssistantFace(pick.id)
    : (friend && friend.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(friend.icon) : '');
  const title = isAssistant ? `${name} は いま練習中` : friend && friend.kind === 'room' ? `${name} さんが部屋を開いています` : friend && friend.kind === 'busy' ? `${name} さんは部屋で遊び中` : friend && friend.kind === 'private' ? `${name} さんは合言葉の部屋にいます` : `${name} さんが いまモンヒロビートにいます`;
  const sub = isAssistant ? 'モンヒロビートにいるあいだは券なし' : friend && friend.kind === 'room' && friend.room ? `フリーマッチ ${friend.room.n}/${RHYTHM_MULTI_ROOM_MAX}人${friend.room.ph === 'select' ? '・曲選び中' : '・待合い'}` : (k ? k.tag : '');
  const line = isAssistant
    ? 'フリーマッチかプライベートの部屋で「呼ぶ」と、セッション券なしで一緒に演奏できます(何曲でも)。ソロライブには来られません。'
    : friend && friend.kind === 'room' ? '「入る」で、その部屋へ入れます。'
      : friend && friend.kind === 'busy' ? '合言葉の部屋か、演奏中の部屋にいるので、いまは入れません。部屋に誘ってもらうか、終わってから誘ってみましょう。'
        : friend && friend.kind === 'private' ? '合言葉(プライベート)の部屋にいるので、いまは入れません。合言葉を教えてもらうか、終わってから誘ってみましょう。'
        : '部屋を作って 💌 で誘うと、一緒に遊べます。';
  const action = isAssistant ? { label: '部屋を作って呼ぶ', go: () => onCallAssistant(pick.id) }
    : friend && friend.kind === 'room' && friend.room ? { label: '入る', go: () => onJoinRoom(friend.room.code) }
      : friend && friend.kind === 'here' ? { label: '部屋を作って誘う', go: () => onInvite(pick.id) } : null;
  const accent = isAssistant ? '#f472b6' : (k ? k.color : '#38bdf8');
  return (
    <div className="absolute inset-0 z-[85500] flex items-end justify-center p-3 landscape:items-center" data-rhythm-beat-presence-sheet={pick.kind}>
      <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/70" onClick={onClose} />
      <div className="relative w-full max-w-sm rounded-2xl border-2 bg-slate-900 p-3.5 text-white shadow-2xl" style={{ borderColor: accent }}>
        <div className="flex items-center gap-2.5">
          {!isAssistant && rhythmBeatFriendFramed(friend, resolveIconUrl) ? (
            <span data-rhythm-beat-presence-sheet-framed={rhythmBeatFriendFrameId(friend) || 'none'} className="block h-[52px] w-[52px] shrink-0">
              <ProfileAvatar src={src} id={friend.icon} frameId={rhythmBeatFriendFrameId(friend)} fit alt="" className="h-[52px] w-[52px]" fallback={rhythmBeatFriendFace(friend)} />
            </span>
          ) : (
            <span className="block h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full border-2 bg-slate-950" style={{ borderColor: accent }}>
              {src ? <img src={src} style={monsterArtStyle(src, undefined, "h-full w-full object-cover")} alt="" draggable={false} className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center text-xl" aria-hidden="true">🙂</span>}
            </span>
          )}
          <span className="min-w-0 flex-1 leading-tight">
            <b data-rhythm-beat-presence-sheet-mark={isAssistant ? 'assistant' : 'friend'} className={`mb-0.5 inline-block rounded px-1 text-[9px] font-black leading-tight text-slate-950 ${isAssistant ? 'bg-pink-300' : 'bg-sky-300'}`}>{isAssistant ? '🤖 助手' : '👥 フレンド'}</b>
            <b className="block text-[14px] font-black" style={JA_WRAP_STYLE}>{jaWrap(title)}</b>
            {sub && <small className="mt-0.5 block text-[11px] font-bold text-slate-300" style={JA_WRAP_STYLE}>{jaWrap(sub)}</small>}
          </span>
        </div>
        <p data-rhythm-beat-presence-line className="mt-2.5 rounded-xl bg-slate-800 px-2.5 py-2 text-[12px] font-bold leading-relaxed text-slate-100" style={JA_WRAP_STYLE}>{jaWrap(line)}</p>
        <div className={`mt-2.5 grid gap-2 ${action ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button type="button" onClick={onClose} className="min-h-[44px] rounded-xl border border-white/20 text-sm font-black">閉じる</button>
          {action && <button type="button" data-rhythm-beat-presence-go onClick={action.go} className="min-h-[44px] rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 text-sm font-black">{action.label}</button>}
        </div>
      </div>
    </div>
  );
}

// フリーマッチの受付を聞いて「いま◯人が待っています」。モードえらびを開いているあいだだけ聞く
function RhythmMultiLobbyCount() {
  const [count, setCount] = React.useState(null);
  React.useEffect(() => RHYTHM_MULTI.watchLobby('free', (people) => setCount(people)), []);
  // 新しい見た目(公開の印の内側): 札の上の縁にかかる小さな印「待ち 3人」。数えている間も同じ形で、数の所だけ「–」(総点検5位)
  if (homeRefreshOn()) return <small data-rhythm-multi-lobby-count data-on={count > 0 ? '1' : undefined}>待ち<b>{count == null ? '–' : count}</b>人</small>;
  return (
    // 320幅では札の右の斜めの角に字がかかっていた(2026-10-26 ダメダシ)。札は3行目が入らない高さなので、細い端末では字を少し小さくして
    // 角の手前で1行に収める(折ると札の下で切れた)
    // 新しい配置のモード選び(#10438)はこの行を折ってよい形にしている。折るときは言葉の区切りで(「はい／ません」にしない)
    <small data-rhythm-multi-lobby-count className="block truncate pr-2.5 text-[10px] font-black leading-tight text-slate-950/80 max-[359px]:text-[8.5px]" style={JA_LABEL_STYLE}>
      {jaWrap(count == null ? '待っている人を数えています…' : count > 0 ? `いま${count}人が待っています` : 'いま待っている人はいません')}
    </small>
  );
}

const RHYTHM_MULTI_FREE_LOBBY_LOOK = `/* フリーマッチの窓だけ。入口の札・対戦中・プライベート・観戦画面には適用しない。 */
[data-rhythm-mode-free-sheet]{
  --fl-ink:#f2edff;--fl-muted:#cac1dd;--fl-rule:#625672;--fl-accent:#a8f0ff;--fl-gold:#f2d7a6;
  color:var(--fl-ink);background:#151126;border-color:#827399;border-radius:3px 3px 0 0;
  box-shadow:0 -4px #262039;gap:10px;padding-inline:clamp(12px,4vw,18px);overscroll-behavior:contain;
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head]{
  min-width:0;padding-bottom:8px;border-bottom:1px solid var(--fl-rule);
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head] b{font-size:19px;color:var(--fl-ink)}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head] small{font-size:11px;color:var(--fl-muted)}
[data-rhythm-mode-free-sheet] button:focus-visible{outline:2px solid var(--fl-accent);outline-offset:-3px;}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head] > button,
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-back]{
  min-width:65px;min-height:44px;border:1px solid #75688c;border-radius:2px;background:#231c36;color:var(--fl-ink);
  box-shadow:inset 0 -2px #171225;
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions]{gap:7px}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button{
  min-height:52px;padding:7px 10px;gap:10px;border:1px solid #75688c;border-radius:2px;
  border-inline-start:3px solid #847499;background:#211b34;box-shadow:inset 0 -2px #171225;
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button[aria-disabled="true"]{opacity:.6}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button[data-rhythm-multi-free-create-hot],
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-create]{
  color:var(--fl-ink);background:#392951;border:1px solid #9776b4;border-inline-start:3px solid #c8a4ed;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-free-list-open]:has([data-rhythm-multi-free-room-count]:not([data-rhythm-multi-free-room-count=""]):not([data-rhythm-multi-free-room-count="0"])){
  background:#203144;border-inline-start-color:var(--fl-accent);
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button > span:first-child{width:25px;flex:none;text-align:center;font-size:17px}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button small:not([data-rhythm-multi-free-room-count]){color:var(--fl-muted)}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-free-room-count]{min-width:0;flex-wrap:wrap;font-size:11px;line-height:1.35}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-free-room-count] > span:not([class="flex"]){color:var(--fl-gold)}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list]{gap:8px;min-width:0}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > div:first-child{gap:10px}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > div:first-child > b{color:var(--fl-ink)}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > p{
  color:var(--fl-muted);font-size:12px;line-height:1.4;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-empty]{
  border-radius:2px;border-color:#857893;background:#211a33;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > ul{
  min-width:0;gap:0;border-top:1px solid var(--fl-rule);
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row]{
  display:grid;grid-template-columns:36px minmax(0,1fr) max-content max-content max-content;
  border-bottom:1px solid var(--fl-rule);border-radius:0;background:#1c172e;gap:6px;padding:6px 4px;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row]:not(:has([data-rhythm-multi-room-watch])){
  grid-template-columns:36px minmax(0,1fr) max-content max-content;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row] > span:nth-child(2) > *{
  white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row] > span:nth-child(2) > small{
  color:var(--fl-muted);font-weight:600;line-height:1.35;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row] > span:nth-child(3){
  background:none;color:var(--fl-accent);border-inline-start:1px solid var(--fl-rule);
  border-radius:0;padding:2px 0 2px 5px;font-variant-numeric:tabular-nums;white-space:nowrap;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-watch],
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-join],
[data-rhythm-mode-free-sheet] [data-rhythm-watch-open],
[data-rhythm-mode-free-sheet] [data-rhythm-free-friend-join],
[data-rhythm-mode-free-sheet] [data-rhythm-free-friend-invite]{
  min-width:44px;min-height:44px;border:1px solid #6d89a7;border-radius:2px;color:var(--fl-ink);background:#253a52;padding-inline:6px;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-watch],
[data-rhythm-mode-free-sheet] [data-rhythm-watch-open]{
  border-color:#92774d;background:#342338;color:var(--fl-gold);
}
[data-rhythm-mode-free-sheet] [data-rhythm-watch-rooms],
[data-rhythm-mode-free-sheet] [data-rhythm-free-friends]{
  border:0;border-inline-start:2px solid #9b855a;border-bottom:1px solid var(--fl-rule);
  border-radius:2px;background:#21192f;padding-inline:8px;
}
[data-rhythm-mode-free-sheet] [data-rhythm-free-friends]{border-inline-start-color:#85c3ad}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-create]{border-radius:2px}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-message]{
  border-inline-start:2px solid #d98c9d;padding:5px 8px;background:#402538;color:#ffd1d9;
}
@media (orientation:landscape){
  [data-rhythm-mode-free-sheet]{border-radius:3px;box-shadow:-4px 0 #262039}
}`;

// フリーマッチの「部屋に入る」の一覧(2026-11-07 社長「部屋を作ると入るで一覧が見れるような感じ」)。
//   受付の知らせ(RHYTHM_MULTI.watchRooms)から作る。サーバーの表は使わない。古い版の部屋は名前が無いので「部屋 ◯◯◯◯」と出す
function RhythmMultiRoomList({ onJoin, onWatch = null, onCreate, onBack, resolveIconUrl }) {
  const [list, setList] = React.useState(null);
  React.useEffect(() => RHYTHM_MULTI.watchRooms('free', setList), []);
  return (
    <div data-rhythm-multi-room-list={list ? list.length : ''} className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <button type="button" data-rhythm-multi-room-list-back onClick={onBack} className="min-h-[44px] shrink-0 rounded-xl bg-slate-800 px-3 text-xs font-black">← 戻る</button>
        <b className="min-w-0 flex-1 truncate text-base font-black text-white">部屋に入る</b>
      </div>
      <p className="text-[11px] font-bold leading-snug text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('いま人を待っている部屋です。自動で新しくなります')}</p>
      {list == null
        ? <p className="px-1 py-2 text-[12px] font-bold text-slate-300">部屋を探しています…</p>
        : list.length === 0
          ? <p data-rhythm-multi-room-list-empty className="rounded-xl border border-dashed border-slate-500/60 p-3 text-left text-[12px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('いま開いている部屋はありません。部屋を作って待ってみましょう')}</p>
          : <ul className="flex flex-col gap-1.5">{list.map((r) => (
            <li key={r.code} data-rhythm-multi-room-row={r.code} className="flex items-center gap-2 rounded-xl bg-slate-800/80 px-2 py-1.5">
              <span className="h-9 w-9 shrink-0"><RhythmMultiAvatar m={{ icon: r.hi }} resolveIconUrl={resolveIconUrl} sizeClass="h-9 w-9" small /></span>
              <span className="min-w-0 flex-1 leading-tight">
                <b className="block truncate text-[13px] font-black text-white">{r.hn ? `${r.hn} の部屋` : `部屋 ${r.code}`}</b>
                <small className="block truncate text-[10px] font-bold text-slate-400">{[r.hr > 0 ? `ブリーダーLv.${r.hr}` : '', r.ph === 'select' ? '曲選び中' : '待っています'].filter(Boolean).join(' ・ ')}</small>
              </span>
              <span className="shrink-0 rounded-md bg-cyan-800/70 px-1.5 py-0.5 text-[10px] font-black text-cyan-100">{r.n}/{RHYTHM_MULTI_ROOM_MAX}人</span>
              {onWatch && <button type="button" data-rhythm-multi-room-watch={r.code} onClick={() => onWatch(r.code)} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-lg bg-amber-500 px-2.5 text-[13px] font-black text-slate-950 active:scale-[.97]">観戦</button>}
              <button type="button" data-rhythm-multi-room-join={r.code} onClick={() => onJoin(r.code)} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-lg bg-sky-600 px-3 text-[13px] font-black active:scale-[.97]">入る</button>
            </li>))}</ul>}
      <button type="button" data-rhythm-multi-room-list-create onClick={onCreate} className="min-h-[48px] w-full rounded-xl bg-gradient-to-b from-fuchsia-500 to-violet-700 text-sm font-black active:scale-[.98]">🏠 部屋を作る</button>
    </div>
  );
}

// フリーマッチで、しばらく自分ひとりのときの案内(人が来ないときはプライベートルームへ)
function RhythmMultiAloneHint({ alone, onLeave }) {
  const [since, setSince] = React.useState(() => Date.now());
  const [, tick] = React.useState(0);
  React.useEffect(() => { if (alone) setSince(Date.now()); }, [alone]);
  React.useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 1000); return () => clearInterval(t); }, []);
  if (!alone || Date.now() - since < RHYTHM_MULTI_ALONE_HINT_MS) return null;
  return (
    <div data-rhythm-multi-alone-hint className="mt-1.5 rounded-xl border border-amber-300/40 bg-amber-950/40 p-2 text-[11px] font-bold leading-snug text-amber-100">
      いまはメンバーが集まりにくいようです。このまま待つか、フレンドとプライベートルームで遊ぶのもおすすめです。
      {onLeave && <button type="button" onClick={onLeave} className="mt-1 block min-h-[36px] w-full rounded-lg bg-slate-700 text-[11px] font-black">モード選びへ戻る</button>}
    </div>
  );
}

// 招待の部屋を開いたまま、ほかの画面へ出ているあいだ、画面の上に出す帯
// (2026-10-29 社長「招待で部屋を作っている間は、何もできないのが不便」・案A「ほかの画面へ行っても部屋を閉じない。相手が来たら上に帯」)。
// 部屋(RHYTHM_MULTI)は画面の外に1つだけあるので、画面を移っても抜けない。ここは様子を聞いて知らせるだけ。
// hidden: 対戦の画面・モードえらび・演奏中など、部屋がもう見えている所では出さない
// busy: バトルの最中など、ここから画面を移ると途中のものが宙に浮く所。人が来たときだけ知らせ、「対戦へ」は出さない
// HOME の上に出す「フレンドから招待が届きました」の帯(2026-11-07 社長「招待が HOME の上の帯にも届く・3分で消える」)。
//   承認済みのフレンドからの3分以内の招待だけ(今のモードえらびと同じ決まり)。部屋に入っているあいだは出さない。
//   「入る」は、受けた招待を rhythmMultiPendingInvite に置いて onAccept(モンヒロビートのマルチを開く)を呼ぶ。開いた画面がそれを読んで入る
let rhythmMultiPendingInvite = null;
// ゲームの外へ送る「部屋に入れるリンク」(2026-11-11 社長「マルチ関係でゲーム外に招待する機能があるけどうまく機能してない？」)。
//   ビート: ?beatRoom=コード / カード: ?cardRoom=コード。開いたときは 60-app が引数を読んで消し、新しいキー(MH_ROOM_LINK_KEY)に
//   預けて、起動の流れ・はじめての案内が済んだHOMEで部屋へ入る。リンクを送る・読む道具はここに1か所だけ置く(カードの 91 もここを使う)
const MH_ROOM_LINK_KEY = 'mh_pending_room_link_v1';
const MH_ROOM_LINK_PARAMS = Object.freeze({ beat: 'beatRoom', card: 'cardRoom' });
const MH_ROOM_LINK_TTL_MS = 3 * 60 * 60 * 1000;
const MH_PRODUCTION_URL = 'https://aknkakykhk-maker.github.io/monhero/';
const mhRoomLinkUrl = (kind, code) => {
  const param = MH_ROOM_LINK_PARAMS[kind];
  const c = rhythmMultiNormalizeCode(code);
  if (!param || !c) return '';
  let base = MH_PRODUCTION_URL;
  try { if (typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)) base = `${window.location.origin}${window.location.pathname}`; } catch (_) { /* 本番のURLを使う */ }
  return `${base}?${param}=${encodeURIComponent(c)}`;
};
const mhRoomLinkFromSearch = (search) => {
  const text = String(search || '');
  for (const kind of Object.keys(MH_ROOM_LINK_PARAMS)) {
    const m = text.match(new RegExp(`[?&]${MH_ROOM_LINK_PARAMS[kind]}=([^&#]*)`));
    if (!m) continue;
    let raw = m[1];
    try { raw = decodeURIComponent(raw); } catch (_) { continue; }
    const code = rhythmMultiNormalizeCode(raw);
    if (code) return { kind, code };
  }
  return null;
};
// 預けた値の読み直し。壊れている・古い(3時間より前)・未来の時刻なら null
const mhNormalizeRoomLink = (v, now = Date.now()) => {
  if (!v || typeof v !== 'object' || !MH_ROOM_LINK_PARAMS[v.kind]) return null;
  const code = rhythmMultiNormalizeCode(v.code);
  const at = Number(v.at);
  if (!code || !Number.isFinite(at) || at > now + 60000 || now - at > MH_ROOM_LINK_TTL_MS) return null;
  return { kind: v.kind, code, at };
};
// リンクから来た人をビートのマルチへ入れる: 受けた招待と同じ入り口(HOME の「入る」と同じ)に預ける
// フレンドの一覧の「観戦」「参加」から来た時(60-app)。モードえらびが1回だけ読んで、フリーマッチの一覧の「見る」「入る」と同じ処理をする { kind:'watch'|'join', code }
let rhythmMultiFriendJump = null;
const mhBeatFriendJump = (kind, code) => { rhythmMultiFriendJump = { kind, code: rhythmMultiNormalizeCode(code) }; };
const mhBeatRoomLinkRequest = (code) => { rhythmMultiPendingInvite = { roomCode: rhythmMultiNormalizeCode(code), link: true }; };
// 自分で抜けた部屋(RHYTHM_MULTI.leave が書く)。10分のあいだだけ「↩ さっきの部屋に戻る」を出す
let rhythmMultiLastRoom = null;
const RHYTHM_MULTI_REJOIN_MS = 10 * 60 * 1000;
const rhythmMultiRejoinTarget = (now = Date.now()) => {
  const r = rhythmMultiLastRoom;
  if (!r || !r.code || !(now - r.at >= 0 && now - r.at < RHYTHM_MULTI_REJOIN_MS)) return null;
  return r.mode === 'private' ? null : r;   // プライベートは合言葉で入り直せるので、フリーだけ
};
function RhythmInviteHomeBar({ show = false, onAccept = null }) {
  const [invites, setInvites] = React.useState([]);
  const [names, setNames] = React.useState({});
  const [dismissed, setDismissed] = React.useState(() => new Set());
  const active = !!show && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.friends === true;
  React.useEffect(() => {
    if (!active) { setInvites([]); return undefined; }
    let alive = true; let selfId = ''; let roster = null;
    const poll = async () => {
      try {
        if (RHYTHM_MULTI.view()) { if (alive) setInvites([]); return; }
        if (!selfId) selfId = await ensureBreederId();
        if (!selfId || !alive) return;
        if (!roster) { roster = await sbFetchFriendRoster(selfId); if (alive) setNames(Object.fromEntries((roster || []).map((f) => [f.otherId, f.userName]))); }
        const ids = new Set((roster || []).map((f) => f.otherId));
        const list = await sbFetchRoomInvites(selfId, Date.now());
        if (alive) setInvites(list.filter((invite) => ids.has(invite.senderId)));
      } catch (_) { /* 通信できないときは、次の確認まで何も出さない */ }
    };
    poll();
    const timer = setInterval(poll, FRIEND_INVITE_POLL_MS);
    return () => { alive = false; clearInterval(timer); };
  }, [active]);
  const keyOf = (invite) => `${invite.senderId}:${invite.roomCode}:${invite.createdAt}`;
  const invite = invites.find((i) => !dismissed.has(keyOf(i)) && Date.now() - i.createdAt <= FRIEND_INVITE_TTL_MS);
  if (!active || !invite) return null;
  const hide = () => setDismissed((prev) => new Set([...prev, keyOf(invite)]));
  // お知らせの窓より前に出す。招待は3分で消えるので、窓に隠れて見逃さないように。
  //   画面の器の中に置くと、器の重なりの順に閉じ込められてお知らせの窓の下になったので、body へ直接出す
  const bar = (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[99000] flex justify-center px-2 pt-[max(env(safe-area-inset-top),6px)]">
      <div data-rhythm-invite-home-bar className="pointer-events-auto w-full max-w-md rounded-2xl border-2 border-pink-400 bg-pink-950/95 p-2.5 shadow-2xl">
        <b className="block truncate text-[13px] font-black text-white">💌 {names[invite.senderId] || 'フレンド'} から招待が届きました</b>
        <small className="block text-[11px] font-bold text-pink-200">モンヒロビートのマルチ</small>
        <div className="mt-2 flex gap-2">
          <button type="button" data-rhythm-invite-home-accept onClick={() => { rhythmMultiPendingInvite = invite; hide(); if (onAccept) onAccept(); }}
            className="min-h-[44px] flex-1 rounded-xl bg-pink-600 text-[14px] font-black text-white active:scale-[.98]">入る</button>
          <button type="button" data-rhythm-invite-home-later onClick={hide}
            className="min-h-[44px] flex-1 rounded-xl bg-slate-700 text-[14px] font-black text-white active:scale-[.98]">あとで</button>
        </div>
      </div>
    </div>
  );
  return typeof document !== 'undefined' && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(bar, document.body) : bar;
}
function RhythmMultiAwayBar({ hidden = false, busy = false, onReturn = null }) {
  const [view, setView] = React.useState(() => RHYTHM_MULTI.view());
  React.useEffect(() => RHYTHM_MULTI.subscribe(() => setView(RHYTHM_MULTI.view())), []);
  // 帯を出し始めたときにいた人。この人たちは「来ました」と言わない
  const seenRef = React.useRef(null);
  const [arrived, setArrived] = React.useState('');
  const others = view ? view.members.filter((m) => !m.cpu && m.id !== view.selfId) : [];
  const othersKey = others.map((m) => m.id).join(',');
  const shown = !!view && !hidden && !view.full;
  // フレンドの「いまの場所」を「部屋で待ち中」にする(2026-10-29 マルチ部ツナグくんの friendsSetRoomWaiting)。
  // 選曲が始まった・部屋を出たら戻す。カードの部屋も同じ口を使うので、ビートが立てたときだけ下ろす
  const roomWaiting = !!view && !view.full && (view.room ? view.room.phase : 'matching') === 'matching';
  const roomWaitingSetRef = React.useRef(false);
  React.useEffect(() => {
    if (typeof friendsSetRoomWaiting !== 'function') return;
    if (roomWaiting) { friendsSetRoomWaiting(true); roomWaitingSetRef.current = true; }
    else if (roomWaitingSetRef.current) { friendsSetRoomWaiting(false); roomWaitingSetRef.current = false; }
  }, [roomWaiting]);
  // 合言葉(プライベート)の部屋にいるあいだは「🔑 プライベート中」(2026-11-08 オトズレ3の friendsSetRoomPrivate)。演奏中は向こうで「演奏中」が先になる
  const inPrivate = !!view && view.mode === 'private';
  React.useEffect(() => {
    if (typeof friendsSetRoomPrivate !== 'function') return;
    friendsSetRoomPrivate(inPrivate);
  }, [inPrivate]);
  React.useEffect(() => {
    if (!shown) { seenRef.current = null; setArrived(''); return; }
    if (!seenRef.current) { seenRef.current = new Set(others.map((m) => m.id)); return; }
    const fresh = others.find((m) => !seenRef.current.has(m.id));
    others.forEach((m) => seenRef.current.add(m.id));
    if (fresh) setArrived(rhythmMultiText(fresh.name, 20) || 'メンバー');
  }, [othersKey, shown]);
  if (!shown) return null;
  const phase = view.room ? view.room.phase : 'matching';
  const hot = !!arrived || phase !== 'matching';
  if (busy && !hot) return null;
  const text = arrived ? `${arrived}さんが来ました` : phase !== 'matching' ? '対戦が始まります' : `部屋で待っています(${view.members.length}/${RHYTHM_MULTI_ROOM_MAX}人)`;
  return <MultiAwayBar text={text} hot={hot} busy={busy} onReturn={onReturn} onLeave={() => RHYTHM_MULTI.leave()} game="beat" />;
}

// 部屋を開いたままほかの画面にいるあいだの、画面の上の帯(見た目だけ。モンヒロビートとMFバトルカードで共通・2026-10-29 マルチ部ツナグくんと決めた)。
// 部屋の様子は呼ぶ側が読んで、文と「目立たせるか」だけを渡す。
//   text: 帯の文 / hot: 人が来た・始まるなど、すぐ戻ってほしいとき / busy: バトルの最中など、ここから画面を移れない所(「対戦へ」を出さない)
//   onReturn: 部屋へ戻る / onLeave: 部屋を出る(押したら先に確かめる) / icon: 文の頭の絵文字 / game: data 属性に載せるだけ(検査で見分ける用)
function MultiAwayBar({ text, hot = false, busy = false, onReturn = null, onLeave = null, icon = '🎵', game = '' }) {
  const leave = () => { if (onLeave && window.confirm('ルームを出ますか?')) onLeave(); };
  return (
    <div data-multi-away-bar={hot ? 'hot' : 'wait'} data-multi-away-game={game} className="pointer-events-none fixed inset-x-0 top-0 z-[1000] flex justify-center px-2 pt-[max(var(--mh-sa-top),6px)]">
      <div className={`pointer-events-auto flex w-full max-w-[420px] items-center gap-2 rounded-2xl border px-3 py-1.5 text-white shadow-lg ${hot ? 'border-amber-200/80 bg-fuchsia-800/95' : 'border-cyan-300/50 bg-slate-900/95'}`}>
        <span className={`min-w-0 flex-1 text-[12px] font-black leading-snug ${hot ? 'animate-pulse' : ''}`} style={JA_WRAP_STYLE}>{icon ? `${icon} ` : ''}{jaWrap(text)}</span>
        {busy ? <small className="shrink-0 text-[10px] font-bold text-amber-100">終わったら戻れます</small>
          : <button data-multi-away-return type="button" onClick={() => onReturn && onReturn()}
            className={`min-h-[40px] shrink-0 rounded-xl px-3 text-[12px] font-black ${hot ? 'bg-amber-300 text-slate-950' : 'bg-cyan-400 text-slate-950'}`}>{hot ? '対戦へ' : '戻る'}</button>}
        {onLeave && <button data-multi-away-leave type="button" aria-label="ルームを出る" onClick={leave}
          className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-slate-700 px-2.5 text-[11px] font-black">部屋を出る</button>}
      </div>
    </div>
  );
}

// 結果が出たら、対戦の記録へ1回ぶん足す(同じ回は2度数えない)
function RhythmMultiRecordSaver({ entry }) {
  React.useEffect(() => {
    if (!entry || !entry.round) return;
    let alive = true;
    (async () => {
      try {
        const saved = await storeGet(RHYTHM_MULTI_RECORD_KEY, null);
        if (!alive) return;
        const next = rhythmMultiAddRecord(saved, entry);
        if (next.lastRound === entry.round) await storeSet(RHYTHM_MULTI_RECORD_KEY, next);
      } catch (_) { /* 記録できなくても対戦は続ける */ }
    })();
    return () => { alive = false; };
  }, [entry && entry.round]);
  return null;
}

const RHYTHM_MULTI_RECORD_LOOK = `/* モード選びから開く「記録」だけ。全国ランキング・リザルトには触れない。 */
[data-rhythm-mode-select] [data-rhythm-multi-record]{
 --rec-ink:#f2f1ff;
 --rec-muted:#c1bad4;
 --rec-cyan:#a8f0ff;
 --rec-gold:#f2d7a6;
 --rec-spine:#575077;
 --rec-rule:#403a55;
 --rec-panel:#151225;
 color:var(--rec-ink);background:#131025;
 border-color:#807296;border-radius:3px 3px 0 0;
 box-shadow:0 -4px 0 #26213b;
 padding-inline:clamp(12px,4vw,20px) calc(clamp(12px,4vw,20px) + var(--mh-sa-right,0px));
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child{
 min-width:0;border-bottom:1px solid var(--rec-spine);padding:0 0 8px;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > h3{
 font-size:18px;font-weight:900;line-height:1.25;color:var(--rec-ink);text-shadow:none;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > button{
 min-width:65px;min-height:44px;
 border:1px solid #6b6081;border-radius:1px;background:#1d1833;color:#f1ecfa;
 box-shadow:inset 0 -2px #0f0b21;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > button:active{
 box-shadow:inset 0 -1px #0f0b21;background:#322746;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > button:focus-visible{
 outline:2px solid var(--rec-cyan);outline-offset:-3px;
}
/* ４枚の同じカードを、一枚の集計面に。左の３項目は目盛、最高ランクを右に大きく。 */
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2){
 display:grid;grid-template-columns:minmax(0,1fr) minmax(74px,.52fr);
 grid-template-rows:repeat(3,minmax(25px,auto));column-gap:10px;row-gap:0;
 padding:7px 8px 7px 10px;margin:9px 0 0;text-align:start;
 background:#201a34;border-inline-start:2px solid #9b91ba;border-bottom:1px solid var(--rec-spine);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div{
 min-width:0;display:flex;justify-content:space-between;align-items:baseline;gap:6px;
 padding:3px 3px 3px 1px;border-radius:0;background:none;border-bottom:1px solid #48415d;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div:nth-child(4){border-bottom:0}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) small{
 white-space:nowrap;font-size:11px;font-weight:700;line-height:1.25;color:var(--rec-muted);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) b{
 min-width:0;color:var(--rec-ink);font-size:15px;line-height:1.25;font-weight:900;
 font-variant-numeric:tabular-nums;overflow-wrap:anywhere;text-align:end;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div:nth-child(3){
 grid-row:1 / 4;grid-column:2;display:flex;justify-content:center;align-items:center;flex-direction:column;
 gap:0;padding:1px 2px;border-bottom:0;border-left:1px solid #544769;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div:nth-child(3) b{
 font-size:clamp(34px,11vw,49px);line-height:1.05;color:var(--rec-cyan);letter-spacing:-.045em;
}
/* 最初に日付・曲、下にメンバーと点。塗った角丸札を並べず記録の罫線で区切る。 */
[data-rhythm-mode-select] [data-rhythm-multi-record] > ul{
 min-width:0;margin:10px 0 0;padding:0 2px 3px 0;scrollbar-width:thin;scrollbar-color:#786b96 transparent;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > ul > li{margin-block:0}
[data-rhythm-mode-select] [data-rhythm-multi-record] > ul > li:not([data-rhythm-multi-record-row]){
 padding:12px 13px;color:var(--rec-muted);border-top:1px dashed #655879;line-height:1.6;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row]{
 position:relative;min-width:0;background:none;border-radius:0;border-bottom:1px solid var(--rec-rule);
 padding:7px 1px 7px 10px;color:var(--rec-ink);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row]::before{
 content:"";position:absolute;top:13px;left:2px;width:4px;height:4px;
 background:#8b80aa;transform:rotate(45deg);pointer-events:none;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div{
 display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;
 align-items:baseline;column-gap:6px;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div:has(>small:nth-of-type(2)){
 grid-template-columns:max-content minmax(0,1fr) max-content max-content;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > small:first-child{
 color:var(--rec-muted);font-size:10px;white-space:nowrap;font-variant-numeric:tabular-nums;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > b:first-of-type{
 font-size:13px;line-height:1.35;color:var(--rec-ink);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > b:last-child{
 min-width:19px;text-align:right;color:#ddddf2;font-size:14px;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > small:nth-of-type(2){
 color:var(--rec-gold);border:1px solid #9b7a51;border-radius:1px;background:#33252f;white-space:nowrap;
 padding:0 3px;font-size:9px;letter-spacing:.01em;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > small{
 color:var(--rec-muted);font-size:10px;white-space:normal;overflow-wrap:anywhere;line-height:1.35;text-overflow:clip;
}
@media(orientation:landscape){
 [data-rhythm-mode-select] [data-rhythm-multi-record]{border-radius:2px 0 0 2px;box-shadow:-4px 0 #26213b;}
 [data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2){grid-template-rows:repeat(3,minmax(22px,auto));}
 [data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row]{padding-block:5px;}
}

[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > b:first-of-type{
 white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-record-finish]{
 display:inline-block;white-space:nowrap;font-variant-numeric:tabular-nums;
}`;

// 対戦の記録(モードえらびの「記録」から開く)
function RhythmMultiRecordSheet({ songName, onClose }) {
  const [rec, setRec] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    (async () => { const saved = await storeGet(RHYTHM_MULTI_RECORD_KEY, null).catch(() => null); if (alive) setRec(rhythmMultiNormalizeRecord(saved)); })();
    return () => { alive = false; };
  }, []);
  const date = (ms) => { const d = new Date(ms); return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const rank = rec && rec.bestAvg > 0 && typeof rhythmRankForScore === 'function' ? rhythmRankForScore(rec.bestAvg) : '—';
  return (
    <div className="absolute inset-0 z-[85000]">
      <style data-monbeat-record-look>{RHYTHM_MULTI_RECORD_LOOK}</style>
      <button type="button" aria-label="記録を閉じる" className="absolute inset-0 bg-slate-950/60" onClick={onClose} />
      <div data-rhythm-multi-record className="absolute inset-x-0 bottom-0 flex h-[82%] flex-col rounded-t-2xl border-t border-cyan-400/40 bg-slate-900 p-3 shadow-2xl landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:h-full landscape:w-[55%] landscape:rounded-none landscape:rounded-l-2xl" style={{ paddingBottom: 'calc(.6rem + var(--mh-sa-bottom))' }}>
        <div className="flex shrink-0 items-center gap-2">
          <h3 className="min-w-0 flex-1 text-sm font-black text-cyan-100">📜 みんなで遊んだ記録</h3>
          <button type="button" onClick={onClose} className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black">閉じる</button>
        </div>
        {!rec ? <p className="mt-3 text-xs font-bold text-slate-400">読み込んでいます…</p> : <>
          <div className="mt-2 grid shrink-0 grid-cols-4 gap-1.5 text-center">
            {[['ライブ', `${rec.lives}回`], ['MVP', `${rec.mvp}回`], ['最高ランク', rank], ['最長連続', `${rec.bestStreak}曲`]].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-slate-800/80 px-1 py-1.5"><small className="block text-[9px] font-black text-slate-400">{k}</small><b className="block text-sm font-black text-white">{v}</b></div>
            ))}
          </div>
          <ul className="mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto">
            {rec.recent.length === 0 && <li className="text-[12px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('まだ記録はありません。「みんなで遊ぶ」で遊ぶと、ここに残ります')}</li>}
            {rec.recent.map((x) => (
              <li key={x.round} data-rhythm-multi-record-row className="rounded-xl bg-slate-800/70 px-2 py-1.5 text-[11px] font-bold leading-snug">
                <div className="flex items-center gap-2">
                  <small className="shrink-0 text-[10px] text-slate-400">{date(x.at)}</small>
                  <b className="min-w-0 flex-1 truncate text-white">{songName(x.songId)}</b>
                  {x.mvp && <small className="shrink-0 rounded-full bg-amber-300 px-1.5 text-[9px] font-black text-slate-950">👑 MVP</small>}
                  <b className="shrink-0 text-amber-200">{typeof rhythmRankForScore === 'function' ? rhythmRankForScore(x.avg) : ''}</b>
                </div>
                <small className="block truncate text-[10px] text-slate-400">{x.n}人{x.streak > 1 ? `・連続${x.streak}曲目` : ''}{x.names.length ? `・${x.names.join('、')}` : ''}<span data-rhythm-record-finish>{x.quit ? '・リタイア' : `・自分 ${x.score.toLocaleString()}`}</span></small>
              </li>
            ))}
          </ul>
        </>}
      </div>
    </div>
  );
}

// 結果画面でメンバーのカードを押したときのシート(名前・Lv・この曲のスコア・フレンド申請)
function RhythmMultiMemberSheet({ m, res, resolveIconUrl, friendsOn, friendSelfId, isFriend, onClose }) {
  const [state, setState] = React.useState(isFriend ? 'already' : '');
  const [busy, setBusy] = React.useState(false);
  const canAsk = friendsOn && !!friendSelfId && !!m.bid && m.bid !== friendSelfId;
  const send = async () => {
    if (!canAsk || busy) return;
    setBusy(true);
    try { setState(await sbSendFriendRequest(friendSelfId, m.bid)); } catch (_) { setState('error'); }
    setBusy(false);
  };
  const text = state && typeof FRIENDS_RESULT_TEXT !== 'undefined' && FRIENDS_RESULT_TEXT[state] ? FRIENDS_RESULT_TEXT[state][0]
    : state === 'error' ? '申請を送れませんでした。もう1度試してください' : '';
  return (
    <div className="absolute inset-0 z-[86000] flex items-center justify-center p-4">
      <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/70" onClick={onClose} />
      <div data-rhythm-multi-member-sheet className="relative w-full max-w-xs rounded-2xl border border-cyan-300/40 bg-slate-900 p-4 text-center shadow-2xl">
        <div className="mx-auto w-fit"><RhythmMultiAvatar m={m} resolveIconUrl={resolveIconUrl} sizeClass="h-16 w-16" /></div>
        <b className="mt-2 block truncate text-base font-black">{m.name}</b>
        <small className="block text-[11px] font-black text-slate-400">{m.cpu ? 'ビート' : 'ブリーダー'}Lv.{m.level}{res && !res.quit ? ` ・ この曲 ${res.score.toLocaleString()}` : ''}</small>
        {canAsk && !['already', 'accepted', 'sent', 'pending'].includes(state) && (
          <button data-rhythm-multi-friend-request type="button" disabled={busy} onClick={send} className="mt-3 min-h-[46px] w-full rounded-xl bg-gradient-to-b from-pink-500 to-fuchsia-700 text-sm font-black disabled:opacity-50">{busy ? '送っています…' : '🤝 フレンド申請'}</button>
        )}
        {m.cpu && <p data-rhythm-multi-cpu-note className="mt-3 text-[11px] font-bold leading-relaxed text-lime-200">メンバーが呼んだ、CPUのマスモンです</p>}
        {!m.cpu && !canAsk && !isFriend && <p className="mt-3 text-[11px] font-bold text-slate-400">{helpWrap(!friendsOn ? 'フレンド機能はいま使えません' : 'この人には、ここからはフレンド申請できません')}</p>}
        {text && <p data-rhythm-multi-friend-result className="mt-2 text-[12px] font-black text-amber-200">{text}</p>}
        <button type="button" onClick={onClose} className="mt-3 min-h-[42px] w-full rounded-xl bg-slate-700 text-sm font-black">閉じる</button>
      </div>
    </div>
  );
}

// 部屋の中で相棒(CPU)の札を押したときの窓(2026-10-09)。
// 自分が呼んだ子は、相棒の画面と同じ詳しい中身(RhythmBuddyDetail)をそのまま出す。
// ほかの人が呼んだ子は、通信で届いている分(名前・見た目・ビートLv)だけ出す。窓を開いていても部屋の流れは止めない
function RhythmMultiBuddyInfoSheet({ m, masu, songName, resolveIconUrl, onClose }) {
  const state = useRhythmBuddyState();
  const dayKey = useRhythmBuddyDayKey();
  if (masu) {
    return (
      <div className="absolute inset-0 z-[86000] flex items-end justify-center landscape:items-center">
        <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/75" onClick={onClose} />
        <section data-rhythm-multi-buddy-info className="relative flex max-h-[88%] w-full max-w-md flex-col rounded-t-3xl border border-lime-300/30 bg-slate-900 p-3 shadow-2xl landscape:max-h-[92%] landscape:max-w-xl landscape:rounded-3xl" style={{ paddingBottom: 'calc(.75rem + var(--mh-sa-bottom))' }}>
          <header className="mb-2 flex shrink-0 items-center gap-2">
            <h3 className="min-w-0 flex-1 text-base font-black text-lime-200">🎵 マスモンのステータス</h3>
            <button data-rhythm-multi-buddy-info-close type="button" onClick={onClose} className="min-h-[40px] shrink-0 whitespace-nowrap rounded-full bg-slate-800 px-3 text-[12px] font-black">閉じる</button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            <RhythmBuddyDetail masu={masu} mon={state.mons[masu.id]} dayKey={dayKey} songName={songName} ownerName={m && m.name} onBack={null} />
          </div>
          <button type="button" onClick={onClose} className="mt-2 min-h-[44px] w-full shrink-0 rounded-xl bg-slate-700 text-sm font-black">閉じる</button>
        </section>
      </div>
    );
  }
  return (
    <div className="absolute inset-0 z-[86000] flex items-center justify-center p-4">
      <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/70" onClick={onClose} />
      <div data-rhythm-multi-buddy-info data-rhythm-multi-buddy-info-other className="relative w-full max-w-xs rounded-2xl border border-lime-300/40 bg-slate-900 p-4 text-center shadow-2xl">
        <div className="mx-auto w-fit"><RhythmMultiAvatar m={m} resolveIconUrl={resolveIconUrl} sizeClass="h-16 w-16" /></div>
        <b className="mt-2 block truncate text-base font-black">{m.name}</b>
        <small className="block text-[12px] font-black text-lime-200">ビートLv.{m.level}</small>
        <p className="mt-3 text-[11px] font-bold leading-relaxed text-slate-300">ほかのメンバーが呼んだマスモンです。詳しいステータスは、呼んだ人だけが見られます</p>
        <button type="button" onClick={onClose} className="mt-3 min-h-[42px] w-full rounded-xl bg-slate-700 text-sm font-black">閉じる</button>
      </div>
    </div>
  );
}

// 参加者の顔。名前の横に、ブリーダーのアイコン(プロフィールフレーム付き)を出す
function RhythmMultiAvatar({ m, resolveIconUrl, sizeClass = 'h-10 w-10', small = false }) {
  // 相棒(CPU)は、呼んだ人のマスモンを染めた姿で描く(種類 mb と色 mc は知らせに載っている)
  // 呼んだ助手(2026-11-07 助手とのセッション)は助手の顔で描く。縁は桃色
  const asWho = m.cpu && m.as && typeof assistantById === 'function' ? assistantById(m.as) : null;
  if (asWho) {
    const src = typeof assistantFaceSrc === 'function' ? assistantFaceSrc(asWho, null) : null;
    return (
      <span data-rhythm-multi-cpu-avatar data-rhythm-multi-assist-avatar={m.as} className={`relative block shrink-0 overflow-hidden rounded-full border-2 border-pink-300/90 bg-slate-800 ${sizeClass}`}>
        {src
          ? <img src={src} style={monsterArtStyle(src, undefined, "h-full w-full object-cover")} alt="" draggable={false} className="h-full w-full object-cover" />
          : <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-lg">{asWho.emoji || '🎤'}</span>}
      </span>
    );
  }
  if (m.cpu) {
    const base = m.mb && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[m.mb] : null;
    // 染色は全身の絵に合わせて作ってあるので、顔アイコンではなく全身の絵を使う(2026-10-07 ユーザー指摘)
    const src = masuDisplayImageUrl(base);
    return (
      <span data-rhythm-multi-cpu-avatar className={`relative block shrink-0 overflow-hidden rounded-full border-2 border-lime-300/80 bg-slate-800 ${sizeClass}`}>
        {src
          ? <DyedMonsterImage artRoom={1} baseId={m.mb} src={src} alt="" masuColors={Array.isArray(m.mc) ? m.mc.map((c) => c || null) : []} draggable={false} className="h-full w-full object-contain p-0.5" />
          : <span aria-hidden="true" className="flex h-full w-full items-center justify-center text-lg">🐾</span>}
      </span>
    );
  }
  const src = resolveIconUrl ? resolveIconUrl(m.icon) : null;
  // small … 上の5人の細い帯(28px)とチャット(32px)。絵の枠(リースなど)は大きい絵をその場で縮めると細かい飾りが潰れて、
  //   アイコンの上に白とピンクの点が散ったように見えた(2026-10-19 社長「マスモンの染色ずれなおってない」・frame_mua_3)。
  //   いったん枠を外したが、社長「フレーム出なくしたの？」で、前もって縮めた小さい版(srcSmall)で出すことにした(同日)
  return (
    // fit … 枠ごと同じ四角に収める(2026-10-21 社長「フレームのサイズ感微妙？」。隣の名前・発言にかぶらない)
    <ProfileAvatar src={src} id={m.icon} frameId={m.frame} small={small} fit alt="" className={sizeClass}
      fallback={<span aria-hidden="true" className="flex h-full w-full items-center justify-center bg-slate-800 text-lg">🎵</span>} />
  );
}

// ===== 演奏中の札: ほかの人の順位・スコア・コンボ(2026-11-11) =====
// 演奏画面の外(60-app)から重ねる。演奏の仕組みには触れない。置き場所は左上の表示の下(道の外。呼んだ助手の顔があればその下)。
// ★重さの決まり: 行(アイコン・名前)は演奏の始まりに1回だけ作る。届くたびにやるのは文字の節の中身の書き換えと、
//   順位が入れ替わった行の transform だけ(React の描き直しなし)。演奏中に絵を読み込まない(待合室で出していた絵)
//   行に will-change を付けない(行ごとに重ね描きの層ができ、毎フレームの合成が増えた。2026-11-11 の計測)。箱は contain:strict で外へ影響させない
// 並べ方: スコアの高い順(同点は入った順)
const rhythmMultiLiveOrder = (people, rows) => people
  .map((p, i) => ({ id: p.id, i, s: rows && rows[p.id] ? Number(rows[p.id].s) || 0 : 0 }))
  .sort((a, b) => b.s - a.s || a.i - b.i).map((x) => x.id);
// 出す行: 全部は入らないとき、自分で終わる続きの順位(すぐ上の人たちと自分)。3行以上あって1位が外れるなら、先頭を1位に替える
const rhythmMultiLiveVisible = (order, selfId, max) => {
  if (max <= 0) return [];
  if (order.length <= max) return order.slice();
  const me = Math.max(0, order.indexOf(selfId));
  const start = Math.min(Math.max(0, me - (max - 1)), order.length - max);
  const out = order.slice(start, start + max);
  if (max >= 3 && start > 0) out[0] = order[0];
  return out;
};
// 道(台形)の左のふちは、上で画面の幅の約46%・下で左端。札の右下の角がふちの内へ入らない高さまでに収める
const RHYTHM_MULTI_LIVE_LANE_TOP = 0.46;
const rhythmMultiLiveMaxRows = ({ width, height, top, left, boardW, step, count }) => {
  if (!(width > 0) || !(height > 0)) return 0;
  const bottomMax = height * (1 - (left + boardW + 8) / (RHYTHM_MULTI_LIVE_LANE_TOP * width));
  return Math.max(0, Math.min(count, Math.floor((bottomMax - top + 2) / step)));
};
function RhythmMultiLiveBoard({ resolveIconUrl = null }) {
  const first = React.useMemo(() => RHYTHM_MULTI.liveView(), []);
  const people = first ? first.people : [];
  const selfId = first ? first.selfId : '';
  const round = first ? first.round : '';
  const boxRef = React.useRef(null);
  const rowRefs = React.useRef({});
  const [lay, setLay] = React.useState(null); // { top, left, land(横長の形か), max(出せる行の数) }
  const [ended, setEnded] = React.useState(false);
  const layRef = React.useRef(null);
  layRef.current = lay;
  const passRef = React.useRef(0); // 前の知らせのときの自分の順位(0 … まだ)
  const paint = React.useCallback(() => {
    const v = RHYTHM_MULTI.liveView();
    if (!v || v.round !== round) return;
    if (v.done) { setEnded(true); return; }
    const l = layRef.current;
    if (!l) return;
    const order = rhythmMultiLiveOrder(people, v.rows);
    const vis = rhythmMultiLiveVisible(order, selfId, l.max);
    // 抜いた・抜かれた(2026-12-05 r1205-066 ④-4)。3秒に1回の知らせで自分の順位が変わったときだけ、行を光らせる。
    // 抜いた → 自分の行が金に光り、抜かれた人の行が沈む / 抜かれた → 自分の行が赤く光り、抜いた人の行が光る。観戦(自分がいない)は光らせない
    const selfRank = order.indexOf(selfId) + 1;
    const prev = passRef.current;
    if (selfRank > 0 && prev > 0 && selfRank !== prev && typeof rhythmRestartAnimations === 'function') {
      const flash = []; const rowOf = (id) => (rowRefs.current[id] || {}).row;
      const up = selfRank < prev;
      if (rowOf(selfId)) flash.push({ el: rowOf(selfId), attr: 'rhythmMultiPass', value: up ? 'up' : 'down' });
      (up ? order.slice(selfRank, prev) : order.slice(prev - 1, selfRank - 1)).forEach((id) => { if (id !== selfId && rowOf(id)) flash.push({ el: rowOf(id), attr: 'rhythmMultiPass', value: up ? 'passed' : 'over' }); });
      if (flash.length) rhythmRestartAnimations(flash);
    }
    passRef.current = selfRank;
    const step = l.land ? 22 : 28;
    people.forEach((p) => {
      const r = rowRefs.current[p.id];
      if (!r || !r.row) return;
      const at = vis.indexOf(p.id);
      const show = at >= 0 ? 'visible' : 'hidden';
      if (r.show !== show) { r.show = show; r.row.style.visibility = show; }
      if (at < 0) return;
      const tf = `translateY(${at * step}px)`;
      if (r.tf !== tf) { r.tf = tf; r.row.style.transform = tf; }
      const mine = v.rows[p.id];
      rhythmSetText(r.rank, order.indexOf(p.id) + 1);
      rhythmSetText(r.score, (mine ? mine.s : 0).toLocaleString());
      rhythmSetText(r.combo, mine ? mine.c : 0);
    });
  }, [people, selfId, round]);
  React.useEffect(() => {
    if (people.length < 2) return undefined;
    const place = () => {
      const box = boxRef.current; const hud = document.querySelector('[data-rhythm-hud]');
      if (!box || !hud || !box.offsetParent) return;
      const parent = box.offsetParent;
      // 演奏画面ごと回して描くときも合うよう、画面上の位置ではなく offset の鎖で測る(助手の顔と同じ測り方)
      const at = (node) => { let top = 0; let left = 0; let el = node; while (el && el !== parent) { top += el.offsetTop; left += el.offsetLeft; el = el.offsetParent; } return el === parent ? { top, left } : null; };
      const hudAt = at(hud);
      if (!hudAt) return;
      let bottom = hudAt.top;
      document.querySelectorAll('[data-rhythm-hud] *, [data-rhythm-song-clock] *').forEach((el) => {
        if (el.children.length || !el.offsetHeight) return;
        const p = at(el);
        if (!p || p.left - hudAt.left > 150) return;
        bottom = Math.max(bottom, p.top + el.offsetHeight);
      });
      // 呼んだ助手の顔が同じ場所に出ているときは、その下
      const faces = document.querySelector('[data-rhythm-assist-play]');
      if (faces && faces.offsetHeight) { const p = at(faces); if (p) bottom = Math.max(bottom, p.top + faces.offsetHeight); }
      const width = parent.clientWidth; const height = parent.clientHeight;
      const top = Math.round(bottom + 6); const left = Math.round(hudAt.left + 12);
      // 形は2つ: 横長(1行に全部・幅196)と、縦長(2段・幅98)。縦画面はいつも縦長。横画面は横長で全員入るならそれ、入らないなら多く入るほう
      const maxTall = rhythmMultiLiveMaxRows({ width, height, top, left, boardW: 98, step: 28, count: people.length });
      const maxWide = width > height ? rhythmMultiLiveMaxRows({ width, height, top, left, boardW: 196, step: 22, count: people.length }) : 0;
      const land = maxWide > 0 && maxWide >= maxTall;
      const max = land ? maxWide : maxTall;
      setLay((q) => (q && q.top === top && q.left === left && q.land === land && q.max === max ? q : { top, left, land, max }));
    };
    // 置き場所は、演奏画面が出そろうころに数回と、画面の大きさが変わったときだけ測る(演奏中に測り続けない)
    let timers = [];
    const soon = (list) => { timers.forEach(clearTimeout); timers = list.map((ms) => setTimeout(place, ms)); };
    const onResize = () => soon([0, 300, 1000]);
    soon([0, 400, 1500, 7000]);
    window.addEventListener('resize', onResize);
    return () => { timers.forEach(clearTimeout); window.removeEventListener('resize', onResize); };
  }, [people.length]);
  React.useEffect(() => { paint(); return RHYTHM_MULTI.onLive(paint); }, [paint, lay]);
  if (people.length < 2 || ended) return null;
  const land = !!(lay && lay.land);
  const step = land ? 22 : 28;
  const shadow = { textShadow: '0 1px 3px rgba(2,6,23,.9)' };
  return (
    <div ref={boxRef} data-rhythm-multi-live aria-hidden="true" className="pointer-events-none absolute z-[58]"
      style={lay && lay.max > 0 ? { top: lay.top, left: lay.left, width: land ? 196 : 98, height: lay.max * step, contain: 'strict' } : { visibility: 'hidden', top: 0, left: 0, width: 98, height: 0 }}>
      {people.map((p) => {
        const src = resolveIconUrl ? resolveIconUrl(p.icon) : null;
        const self = p.id === selfId;
        const keep = (key) => (el) => { const r = rowRefs.current[p.id] || (rowRefs.current[p.id] = {}); r[key] = el; if (key === 'row') { r.show = ''; r.tf = ''; } };
        const icon = (
          <span className={`block shrink-0 overflow-hidden rounded-full border border-white/60 bg-slate-800 ${land ? 'h-[18px] w-[18px]' : 'h-[20px] w-[20px]'}`}>
            {/* 待合室のアイコン(RhythmMultiAvatar)と同じ絵・同じ切り出し。枠(プロフィールフレーム)はこの大きさでは潰れるので出さない */}
            {src ? <BreederIcon src={src} id={p.icon} alt="" roundedClass="rounded-full" className="h-full w-full" /> : <span className="flex h-full w-full items-center justify-center text-[10px]">🎵</span>}
          </span>
        );
        const rank = <b ref={keep('rank')} data-rhythm-multi-live-rank className={`shrink-0 text-center font-black leading-none text-amber-200 ${self ? 'w-[11px] text-[13px]' : 'w-[9px] text-[10px]'}`}>1</b>;
        const name = <span className="min-w-0 flex-1 truncate text-[9px] font-black leading-none text-slate-100">{p.name}</span>;
        const score = <b ref={keep('score')} data-rhythm-multi-live-score className={`shrink-0 font-black leading-none tabular-nums text-white ${land ? 'text-[10px]' : 'text-[9.5px]'}`}>0</b>;
        // コンボは 🔥 と数だけ(「コンボ」と字で書くと、縦長の形で名前が1文字しか残らなかった)
        const combo = <span className="shrink-0 whitespace-nowrap text-[7.5px] font-black leading-none text-amber-200">🔥<span ref={keep('combo')} data-rhythm-multi-live-combo className="tabular-nums">0</span></span>;
        return (
          <div key={p.id} ref={keep('row')} data-rhythm-multi-live-row={p.id} data-self={self ? '1' : undefined}
            className={`absolute left-0 top-0 flex items-center gap-1 rounded-l-full rounded-r-md border ${self ? 'border-cyan-300/90 bg-cyan-700/75' : 'border-white/15 bg-slate-950/65'} ${land ? 'pl-px pr-1.5' : 'pl-0.5 pr-0.5'}`}
            style={{ width: land ? 196 : 98, height: step - 2, visibility: 'hidden', ...shadow }}>
            {icon}
            {land
              ? <>{rank}{name}{score}<span className="flex w-[34px] shrink-0 justify-end">{combo}</span></>
              : <span className="flex min-w-0 flex-1 flex-col justify-center gap-[3px] overflow-hidden">
                  <span className="flex items-center gap-1">{rank}{name}</span>
                  <span className="flex items-center justify-between">{score}{combo}</span>
                </span>}
          </div>
        );
      })}
    </div>
  );
}

// 本家の上に並ぶ5人のカード。空いている枠も点線で見せる(何人で遊んでいるかがひと目で分かる)。
// size="tall" はマッチング・準備・待機の画面で、空いている高さいっぱいに大きく出す(横画面では画面の上半分以上)。
// size="strip" は曲えらびの上の細い帯。曲の一覧を狭めないよう、横画面ではアイコンと名前を横並びにして低くする
// onOpen があれば、相棒(CPU)の札を押すとステータスの窓を開く(2026-10-09・ユーザー指示「セッション中にもマスモンのステータスを見れるように」)
// 選曲の並び(2026-12-26 社長「縦をこの横仕様にしてもっとみやすくしたい」)。広い画面(折りたたみを開いた端末・タブレット・PC)は縦でも横でも、
//   左に曲の一覧・右に選んだ曲を並べる 'wide'。ふつうの縦は 'slim'(選んだ曲の欄を低くして一覧を広げる)。低い横と🔄横は 'low'(今の3列のまま)
const rhythmMultiSelectLayoutNow = () => {
  if (typeof window === 'undefined') return 'slim';
  if (RHYTHM_VIEW_ROTATION.active()) return 'low';
  const w = window.innerWidth, h = window.innerHeight;
  return w >= 640 && h >= 600 ? 'wide' : h > w ? 'slim' : 'low';
};
const useRhythmMultiSelectLayout = () => {
  const [layout, setLayout] = useState(rhythmMultiSelectLayoutNow);
  useEffect(() => {
    const update = () => setLayout(rhythmMultiSelectLayoutNow());
    update();
    window.addEventListener('resize', update);
    const off = RHYTHM_VIEW_ROTATION.subscribe(update);
    return () => { window.removeEventListener('resize', update); off(); };
  }, []);
  return layout;
};
function RhythmMultiMemberCards({ members, hostId, selfId, resolveIconUrl, badgeOf, size = 'tall', bubbleOf = null, onOpen = null, talkingId = '' }) {
  const tall = size === 'tall';
  return (
    <ul data-rhythm-multi-cards className={tall
      // 高い横画面(PC)は札を高さ約200pxまでにする(点検 N22・N31: 高さ480〜650pxの柱になり、中は丸と名前だけだった)
      ? 'grid min-h-[120px] max-h-[230px] flex-1 grid-cols-5 gap-1.5 bg-slate-900/40 px-2 pb-2 pt-3 landscape:max-h-none landscape:gap-2 landscape:px-3 landscape:[@media(min-height:600px)]:max-h-[210px]'
      : 'grid shrink-0 grid-cols-5 gap-1 border-b border-white/10 bg-slate-900/70 px-1.5 pb-1 pt-2 landscape:pt-1.5'}>
      {Array.from({ length: RHYTHM_MULTI_ROOM_MAX }).map((_, i) => {
        const m = members[i];
        if (!m) return <li key={i} className={`flex items-center justify-center rounded-xl border border-dashed border-white/10 text-[10px] font-black text-slate-600 ${tall ? '' : 'h-[60px] landscape:h-[38px]'}`}>募集中</li>;
        const badge = badgeOf(m);
        const self = m.id === selfId;
        const openable = !!(onOpen && m.cpu);
        const openProps = openable ? {
          role: 'button', tabIndex: 0, 'data-rhythm-multi-member-open': '', 'aria-label': `${m.name}のステータスを見る`,
          onClick: () => onOpen(m), onKeyDown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); onOpen(m); } },
        } : {};
        return (
          <li key={m.id} data-rhythm-multi-member data-talking={talkingId && m.id === talkingId ? '1' : undefined} {...openProps} className={`relative flex min-h-0 min-w-0 rounded-xl ${openable ? 'cursor-pointer active:brightness-125 ' : ''}${self ? 'border border-cyan-300/70 bg-cyan-950/50' : 'border border-white/10 bg-slate-950/70'} ${tall
            ? 'flex-col items-center justify-center px-1 pb-1.5 pt-3'
            : 'h-[60px] flex-col items-center px-0.5 pt-1.5 landscape:h-[38px] landscape:flex-row landscape:gap-1 landscape:px-1 landscape:pt-0'}`}>
            <RhythmMultiChatBubble text={bubbleOf ? bubbleOf(m.id) : ''} strip={!tall} />
            <small data-rhythm-multi-member-badge className={`absolute -top-1.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-px text-[9px] font-black leading-tight ${badge.cls}`}>{badge.text}</small>
            <span className="relative shrink-0">
              <RhythmMultiAvatar m={m} resolveIconUrl={resolveIconUrl} sizeClass={tall ? 'h-12 w-12 landscape:h-16 landscape:w-16 [@media(max-height:440px)]:h-11 [@media(max-height:440px)]:w-11 [[data-mh-view-rotation=true]_&]:h-11 [[data-mh-view-rotation=true]_&]:w-11' : 'h-7 w-7'} small={!tall} />
              {m.id === hostId && <span aria-hidden="true" className="absolute -right-1.5 -top-1.5 text-[11px]">👑</span>}
              {openable && <span aria-hidden="true" className={`absolute -bottom-1 -right-1.5 flex items-center justify-center rounded-full bg-lime-300 font-black leading-none text-slate-950 ${tall ? 'h-4 w-4 text-[10px]' : 'h-3 w-3 text-[8px]'}`}>i</span>}
            </span>
            <span className={`min-w-0 ${tall ? 'mt-1 w-full text-center' : 'mt-0.5 w-full text-center landscape:mt-0 landscape:flex-1 landscape:text-left'}`}>
              {/* 2026-11-08 社長「えるび/ん」: 「助手」「CPU」の札は名前の上の行へ出し、CPU(助手・マスモン)の名前は折らない(細い画面では字を少し小さく)。人の名前は今までどおり2行まで */}
              {m.cpu && tall && (m.as
                ? <b data-rhythm-multi-cpu-mark data-rhythm-multi-assist-mark className="mx-auto mb-0.5 block w-fit rounded bg-pink-300 px-0.5 text-[8px] font-black leading-[12px] text-slate-950">助手</b>
                : <b data-rhythm-multi-cpu-mark className="mx-auto mb-0.5 block w-fit rounded bg-lime-300 px-0.5 text-[8px] font-black leading-[12px] text-slate-950">CPU</b>)}
              {/* 人の名前は2行に折らず1行に(2026-11-22 r1119-094・点検 N25「モンヒロく/ん*」と途中で折れた)。長い名前は字を小さくし、それでも入らなければ「…」 */}
              <span data-rhythm-multi-member-name className={`block font-black leading-tight ${tall ? (m.cpu ? 'whitespace-nowrap text-[11px] max-[359px]:text-[9.5px] max-[359px]:tracking-[-0.04em] landscape:text-sm' : `truncate whitespace-nowrap ${[...String(m.name || '')].length + (self ? 1 : 0) > 7 ? 'text-[9px] tracking-[-0.04em]' : [...String(m.name || '')].length + (self ? 1 : 0) > 5 ? 'text-[10px]' : 'text-[11px]'} landscape:text-sm`) : 'truncate text-[10px]'}`}>{m.cpu && !tall && (m.as
                ? <b data-rhythm-multi-cpu-mark data-rhythm-multi-assist-mark className="mr-0.5 rounded bg-pink-300 px-0.5 text-[8px] font-black text-slate-950">助手</b>
                : <b data-rhythm-multi-cpu-mark className="mr-0.5 rounded bg-lime-300 px-0.5 text-[8px] font-black text-slate-950">CPU</b>)}{m.name}{self ? '*' : ''}</span>
              {/* 長い難易度の名前(SINGULARITY)は、細い札でも「…」にせず、字の幅だけを詰めて出す(subFit)。曲名は長さがまちまちなので、いつも「…」で切る
                  (字の数だけで決めていたら、長い曲名が切られず、隣の席に重なっていた・2026-12-24) */}
              {badge.sub && <small data-rhythm-multi-member-sub className={`block font-bold leading-tight text-slate-400 ${badge.subFit ? 'whitespace-nowrap' : 'truncate'} ${tall ? 'text-[9px] landscape:text-[11px]' : 'text-[8px]'}`}>{badge.subFit ? <span className="flex justify-center"><span className="origin-center scale-x-[.8] max-[359px]:scale-x-[.62] landscape:scale-x-100">{badge.sub}</span></span> : badge.sub}</small>}
            </span>
            {badge.art && <span data-rhythm-multi-member-art aria-hidden="true"><RhythmSongArt song={badge.art} marked={false} /></span>}
          </li>
        );
      })}
    </ul>
  );
}

const RHYTHM_MULTI_FC_LABELS = Object.freeze(['', 'FULL COMBO!', 'ALL EXCELLENT!', 'ALL MARVELOUS!']);
// 結果の枠の「FULL COMBO」「ALL MARVELOUS」の札: 1行に置き、枠の幅からはみ出す分だけ字を横に詰める(2行に折れてスコアの数字に重なっていた・2026-11-24 r1119-169)。
// 字の高さは変えないので、下のスコアの位置は動かない。測り直すのは枠の幅が変わったとき(向き・端末・人数)
function RhythmMultiFcLabel({ text }) {
  const box = React.useRef(null); const txt = React.useRef(null);
  const [k, setK] = React.useState(1);
  React.useLayoutEffect(() => {
    const fit = () => { const b = box.current; const t = txt.current; if (!b || !t) return; const w = t.scrollWidth; const W = b.clientWidth; setK(w > W && W > 0 ? Math.max(0.5, W / w) : 1); };
    fit();
    if (typeof ResizeObserver !== 'function' || !box.current) return undefined;
    const ro = new ResizeObserver(fit); ro.observe(box.current); return () => ro.disconnect();
  }, [text]);
  return <small data-rhythm-multi-fc-label ref={box} className="block h-3.5 w-full shrink-0 overflow-hidden whitespace-nowrap text-[10px] font-black italic leading-[14px] text-pink-300 landscape:text-[11px]"><span ref={txt} className="inline-block origin-left" style={k < 1 ? { transform: `scaleX(${k.toFixed(3)})` } : undefined}>{text}</span></small>;
}

// ---- モードえらびの見た目(2026-10-03・ユーザー指示「見た目自体の強化して」) ----
// ライブ会場の舞台のような背景(揺れるスポットライト・舞う音符・キラキラ・床の光)と、
// 角を切った札の形のボタン(光が流れる・英字の透かし)。
// ★CSSは <head> へ1回だけ入れる(HOMEのバッジと同じやり方。画面のDOMへ <style> を混ぜない)。
// ★動かすのは transform と opacity だけ(裏で回している周回や演奏の重さに響かないように)。
// ★動きを減らす設定の人には、すべて止める
// ★すりガラス(backdrop-filter)は使わない(2026-11-11 社長の選択 M1)。後ろで光が動くたびに、ぼかしを毎フレーム作り直していた。濃い半透明の色を敷く
// ★10秒さわらなければ飾りを止める(同 M3・html に mhms-idle を付ける。さわれば続きから動く)
const RHYTHM_MODE_SELECT_CSS = `
.mhms-stage{background:radial-gradient(120% 70% at 50% -10%,rgba(217,70,239,.32),transparent 60%),radial-gradient(90% 60% at 15% 110%,rgba(56,189,248,.22),transparent 65%),radial-gradient(90% 60% at 90% 105%,rgba(244,114,182,.22),transparent 65%),linear-gradient(160deg,#0b0620 0%,#1d0b3a 45%,#0a1030 100%);}
.mhms-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.mhms-beam{position:absolute;top:-20%;width:34%;height:130%;transform-origin:50% 0;background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,0) 75%);filter:blur(6px);opacity:.55;mix-blend-mode:screen;clip-path:polygon(42% 0,58% 0,100% 100%,0 100%)}
.mhms-beam.b1{left:8%;background:linear-gradient(180deg,rgba(244,114,182,.45),rgba(244,114,182,0) 75%);animation:mhmsSway 7s ease-in-out infinite}
.mhms-beam.b2{left:40%;background:linear-gradient(180deg,rgba(125,211,252,.4),rgba(125,211,252,0) 75%);animation:mhmsSway 9s ease-in-out -3s infinite reverse}
.mhms-beam.b3{left:70%;background:linear-gradient(180deg,rgba(250,204,21,.32),rgba(250,204,21,0) 75%);animation:mhmsSway 8s ease-in-out -5s infinite}
.mhms-floor{position:absolute;left:-10%;right:-10%;bottom:-18%;height:42%;background:radial-gradient(50% 50% at 50% 50%,rgba(232,121,249,.35),transparent 70%);animation:mhmsPulse 4s ease-in-out infinite}
.mhms-note{position:absolute;bottom:-8%;font-weight:900;color:rgba(255,255,255,.55);text-shadow:0 0 8px rgba(244,114,182,.9);animation:mhmsRise 9s linear infinite}
.mhms-spark{position:absolute;width:4px;height:4px;border-radius:9999px;background:#fff;box-shadow:0 0 8px 2px rgba(255,255,255,.8);animation:mhmsTwinkle 2.8s ease-in-out infinite}
.mhms-title{background:linear-gradient(90deg,#67e8f9,#f0abfc 55%,#fde68a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgba(240,171,252,.45))}
.mhms-glow{position:absolute;left:50%;top:46%;width:120%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(244,114,182,.45),rgba(168,85,247,.18) 55%,transparent 75%);animation:mhmsPulse 3.6s ease-in-out infinite}
.mhms-float{animation:mhmsFloat 4.5s ease-in-out infinite}
.mhms-art-box{container-type:size}
.mhms-art-img{width:var(--mhms-w)}
@supports (width:1cqh){.mhms-art-img{width:min(max(var(--mhms-w),var(--mhms-cover)),var(--mhms-cap))}}
@container (max-height:120px){.mhms-art-img{left:30%!important}}
/* 顔で寄せる立ち絵(stand-*)は、顔の真ん中を --mhms-fx に置く。背の低い枠では左へ寄せて、右下の「立ち絵ON」「コメントON」とぶつけない */
.mhms-art-box{--mhms-fx:50%;--mhms-fxw:50cqw}
/* PC(アプリが600pxの幅で、高さが十分ある横向き)は左の列が縦に細く高いので、少し広げて頭が入る大きさを稼ぐ(右のボタンは今の約9割の幅。2026-11-29 AT-2611E-119) */
@media (orientation:landscape) and (min-height:560px){[data-rhythm-mode-assistant]{width:38%!important}}
/* 横持ちは立ち絵の枠の右がそのまま札の並びに接していて、枠より幅の広い絵(みゅあのうさ耳・腕)が右の端でまっすぐ切られて見えた
   (2026-11-29 API総点検 AT-2611E-004)。顔の大きさ・位置は変えず、右の端だけ溶かして切り口を見せない */
@media (orientation:landscape){[data-rhythm-mode-assistant-art-box]>.mhms-float{-webkit-mask-image:linear-gradient(to right,#000 80%,transparent 100%);mask-image:linear-gradient(to right,#000 80%,transparent 100%)}}
@container (max-height:120px){.mhms-art-face{--mhms-fx:34%;--mhms-fxw:34cqw}}
/* 細い枠(縦持ちの375幅まで)では「立ち絵ON」「コメントON」を右の端に縦に並べ、体にかかる幅を狭くする(2026-10-26 カゲあつ「あつの手と胸に乗る」) */
@container (max-width:360px){.mhms-art-toggles{flex-direction:column;align-items:flex-end;gap:4px}.mhms-art-toggles>button{min-height:28px;padding-left:8px;padding-right:8px}}
.mhms-card{position:relative;overflow:hidden;clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,16px 100%,0 calc(100% - 16px));box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -3px 0 rgba(0,0,0,.18)}
.mhms-card::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-60%;width:40%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:mhmsShine 3.8s ease-in-out infinite}
.mhms-card.free::after{animation-delay:1.9s}
.mhms-card .mhms-mark{position:absolute;right:-4px;bottom:-6px;font-size:26px;line-height:1;font-style:italic;font-weight:900;letter-spacing:-.02em;color:rgba(255,255,255,.2);white-space:nowrap;pointer-events:none}
.mhms-card .mhms-ico{filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
/* 縦の画面の並び(社長 12/15「ソロライブ下の空白が気になる」): ビートクエストの帯 / ソロライブ・フリーマッチ / ダンジョン・(フリーマッチ) / ランキング・プライベート。
   フリーマッチだけ縦に2段分(顔は説明の下の広い所)。札の間は 12px(社長 12/15「全体的に縦に余裕を」)。印の無い端末は左の真ん中にダンジョン・無限回廊の2枚を上下に半分ずつ。横の画面は今のまま */
@media (orientation:portrait){
[data-rhythm-mode-grid]{grid-template-areas:"solo free" "dg free" "en free" "rank priv";grid-template-rows:auto;row-gap:12px;margin-bottom:8px}
[data-rhythm-mode-grid]:has(> [data-rhythm-mode-hub]){grid-template-areas:"q q" "solo free" "dg free" "en free" "rank priv"}
[data-rhythm-mode-grid] > [data-rhythm-mode-hub]{grid-area:q}
[data-rhythm-mode-grid] > [data-rhythm-mode-solo]{grid-area:solo}
[data-rhythm-mode-grid] > [data-rhythm-multi-free]{grid-area:free}
[data-rhythm-mode-grid] > [data-rhythm-mode-dungeon]{grid-area:dg!important}
[data-rhythm-mode-grid] > [data-rhythm-mode-dungeon-one]{grid-area:dg / dg / en / en!important}
[data-rhythm-mode-grid] > [data-rhythm-mode-endless]{grid-area:en}
[data-rhythm-mode-grid] > [data-rhythm-mode-private]{grid-area:priv}
[data-rhythm-mode-grid] > [data-rhythm-mode-ranking]{grid-area:rank}
[data-rhythm-mode-grid] > [data-rhythm-multi-free] small,[data-rhythm-mode-grid] > [data-rhythm-multi-free] small *{white-space:normal!important;text-overflow:clip!important;overflow:visible!important;-webkit-line-clamp:unset!important;word-break:auto-phrase}
}
/* 縦の画面は、印(音符・ゲーム機・鍵・トロフィー)を題の左の同じ行へ。印だけで1行を使っていた(社長 12/15「音符マークとかゲームマークとかで1行とってる」)。
   4枚とも印と題は札の上からの同じ高さ(上寄せ)・説明はその下へ続ける(説明の行数で題が動かない・社長 12/15「文字位置のずれはなに？」)。
   フリーマッチの顔(名前つき・2人まで)は、説明の下の行の右端へ(右上の角だと題と重なり、題を下へ押すことになる・rhythm-beat-presence-check.js) */
@media (orientation:portrait){.mhms-card:has(> .mhms-ico){flex-direction:row!important;align-items:center!important;column-gap:8px}.mhms-card:has(> .mhms-ico) > .mhms-ico{align-self:center;flex:none;width:28px;text-align:center}.mhms-card:has(> .mhms-ico) > span.relative.min-w-0{flex:1 1 auto}.mhms-card:has(> .mhms-ico) b{white-space:nowrap}.mhms-card:has(> .mhms-ico){align-items:flex-start!important;justify-content:flex-start!important;padding-top:var(--mhms-top,10px)!important;padding-bottom:8px!important}.mhms-card:has(> .mhms-ico) > .mhms-ico{align-self:flex-start}.mhms-card:has(> .mhms-ico) > span.relative.min-w-0 b{line-height:28px}.mhms-card.free:has(> .mhms-ico){flex-wrap:wrap!important;row-gap:2px}.mhms-card.free:has(> .mhms-ico) > span.relative.min-w-0{flex:1 1 0}.mhms-card.free:has(> .mhms-ico) > [data-rhythm-beat-visitors="free"]{position:static!important;order:3;flex:0 0 100%;justify-content:flex-end}}
@media (orientation:portrait) and (max-width:359px){.mhms-card:has(> .mhms-ico){column-gap:5px;padding-left:8px!important;padding-right:8px!important}.mhms-card:has(> .mhms-ico) > .mhms-ico{width:22px;font-size:20px}.mhms-card:has(> .mhms-ico) b{font-size:16px!important}}
/* 小さい横(568幅など)は札が177px幅で、絵文字の横に残る字の幅が108pxしかなく「プライ/ベート」「フリー/マッチ」と折れ、
   説明の最後の1語と「いま待っている人…」が切れていた(2026-11-29 API総点検 AT-2611E-003)。絵文字と札の内側の余白を詰めて字の幅を空け、題は折らない */
@media (orientation:landscape) and (max-width:700px){.mhms-card{padding-left:8px!important;padding-right:8px!important;column-gap:6px!important}.mhms-card .mhms-ico{font-size:22px}.mhms-card b{white-space:nowrap}.mhms-card [data-rhythm-multi-lobby-count]{font-size:9px;padding-right:4px}}
.mhms-glass{background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03)),rgba(18,10,44,.42);border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 8px 24px rgba(0,0,0,.25)}
.mhms-bubble::before{content:"";position:absolute;top:-8px;left:22px;width:14px;height:14px;transform:rotate(45deg);background:inherit;border-left:inherit;border-top:inherit}
.mhms-bubble-alone::before{display:none}
.mhbs-screen>*:not(.mhms-fx){position:relative;z-index:1}
.mhbs-tabs{display:grid;gap:3px;padding:3px;border-radius:14px;background:rgba(8,5,24,.6);border:1px solid rgba(255,255,255,.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.mhbs-tab{min-height:36px;border-radius:11px;font-weight:900;color:rgba(203,213,225,.75);transition:background .2s,color .2s}
.mhbs-tab.on{color:#fff;background:linear-gradient(135deg,rgba(232,121,249,.55),rgba(139,92,246,.55));box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 14px -4px rgba(217,70,239,.7)}
.mhbs-tab.on.x{background:linear-gradient(135deg,rgba(244,63,94,.6),rgba(217,70,239,.6))}
.mhbt-tile{position:relative;overflow:hidden;color:#0f172a;clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,22px 100%,0 calc(100% - 22px));background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 22%,white),color-mix(in srgb,var(--acc) 55%,white) 38%,var(--acc) 78%,color-mix(in srgb,var(--acc) 78%,black));box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}
.mhbt-tile::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-60%;width:38%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);animation:mhmsShine 4.6s ease-in-out infinite;pointer-events:none}
.mhbt-tile:not(.on)::after{display:none}
.mhbt-tile.dim{filter:grayscale(1)}
.mhbt-mark{position:absolute;right:-10px;top:112px;font-size:58px;line-height:1;font-style:italic;font-weight:900;letter-spacing:-.03em;color:rgba(255,255,255,.2);white-space:nowrap;transform:rotate(-6deg);pointer-events:none}
.mhbt-eyebrow{position:relative;font-size:9px;font-weight:900;letter-spacing:.3em;color:rgba(15,23,42,.58)}
.mhbt-name{position:relative;margin-top:2px;font-weight:900;font-style:italic;line-height:1.12;letter-spacing:.01em}
.mhbt-sub{position:relative;margin-top:4px;min-height:28px;font-size:11px;font-weight:800;line-height:1.35;color:rgba(15,23,42,.72);word-break:keep-all;overflow-wrap:anywhere}
.mhbt-score{position:relative;margin-top:8px}
.mhbt-score b{display:block;font-size:30px;line-height:1;font-style:italic;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbt-score small{display:block;margin-top:3px;font-size:10px;font-weight:900;color:rgba(15,23,42,.66);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbt-feats{position:relative;display:grid;gap:4px;margin-top:9px}
.mhbt-feats{gap:0}
.mhbt-score-hero{margin-top:12px}
.mhbt-score-hero b{font-size:40px}
.mhbt-feats li{display:flex;align-items:center;min-height:28px;padding:0 2px;font-size:11px;font-weight:900;word-break:keep-all;overflow-wrap:anywhere;border-top:1px solid rgba(15,23,42,.16)}
.mhbt-feats li:last-child{border-bottom:1px solid rgba(15,23,42,.16)}
.mhbt-cells{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:8px}
.mhbt-cells>div{border-radius:9px;padding:3px 0;text-align:center;font-size:8.5px;font-weight:900;color:rgba(15,23,42,.62);background:rgba(255,255,255,.38);white-space:nowrap}
.mhbt-cells b{display:block;font-size:13px;color:#0f172a}
.mhbt-note{position:relative;margin-top:5px;display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:9px;font-weight:900;color:rgba(15,23,42,.72);white-space:nowrap;overflow:hidden}
.mhbt-reward{position:relative;margin-top:6px;border-radius:10px;padding:5px 9px;background:rgba(15,23,42,.82);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.mhbt-ic{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:46px;min-height:50px;border-radius:12px;background:rgba(255,255,255,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.6);color:#0f172a;line-height:1}
.mhbt-ic b{font-size:17px}.mhbt-ic small{margin-top:3px;font-size:8.5px;font-weight:900}
.mhbt-ic:active,.mhbt-go:active{transform:scale(.96)}
.mhbt-go{position:relative;min-height:50px;padding:0 6px;white-space:nowrap;background:#0f172a;color:#fff;font-size:15px;font-style:italic;font-weight:900;letter-spacing:.02em;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.mhbt-tile[class*="mhbt-d-"]{background:var(--d-bg)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 0 0 var(--d-ringw,0px) var(--d-ring,transparent),inset 0 -40px 60px -30px var(--d-deep,transparent)}
.mhbt-tile[class*="mhbt-d-"] .mhbt-mark{color:var(--d-mark,rgba(255,255,255,.2))}
.mhbt-tile[class*="mhbt-d-"]::after{animation-duration:var(--d-shine,4.6s);background:linear-gradient(90deg,transparent,var(--d-sheen,rgba(255,255,255,.35)),transparent)}
.mhbt-tile.dark{color:#fff}
.mhbt-tile[class*="mhbt-d-"] .mhbt-name{color:var(--d-name,#0f172a)}
.mhbt-tile.dark .mhbt-eyebrow{color:var(--d-eyebrow,rgba(255,255,255,.7))}
.mhbt-tile.dark .mhbt-sub,.mhbt-tile.dark .mhbt-score small,.mhbt-tile.dark .mhbt-note{color:rgba(255,255,255,.78)}
.mhbt-tile.dark .mhbt-name{text-shadow:0 0 14px var(--d-ring,transparent),0 2px 0 rgba(0,0,0,.4)}
.mhbt-tile.dark .mhbt-cells>div{background:rgba(0,0,0,.32);color:rgba(255,255,255,.7);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.mhbt-tile.dark .mhbt-feats li{color:rgba(255,255,255,.78);border-color:rgba(255,255,255,.18)}
.mhbt-tile.dark .mhbt-cells b{color:#fff}
.mhbt-tile.dark .mhbt-reward{background:rgba(0,0,0,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.mhbt-tile.dark .mhbt-pb{color:#fff;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
.mhbt-tile.dark .mhbt-go{background:linear-gradient(135deg,#fff,var(--d-go,#e2e8f0));color:#0f172a}
.mhbt-d-Beginner{--d-name:#14532d;--d-bg:linear-gradient(150deg,#f0fdf4,#bbf7d0 45%,#86efac);--d-mark:rgba(22,101,52,.12);--d-shine:6s}
.mhbt-d-Easy{--d-name:#155e75;--d-bg:linear-gradient(150deg,#ecfeff,#a5f3fc 45%,#67e8f9);--d-mark:rgba(14,116,144,.13);--d-shine:5.6s}
.mhbt-d-Normal{--d-name:#1e3a8a;--d-bg:linear-gradient(150deg,#eff6ff,#93c5fd 42%,#3b82f6);--d-mark:rgba(255,255,255,.22);--d-shine:5.2s;--d-ring:rgba(59,130,246,.5);--d-ringw:1px}
.mhbt-d-Hard{--d-name:#7c2d12;--d-bg:linear-gradient(150deg,#fff7ed,#fdba74 38%,#f97316 78%,#c2410c);--d-mark:rgba(255,255,255,.26);--d-shine:4.6s;--d-ring:rgba(249,115,22,.65);--d-ringw:2px;--d-deep:rgba(154,52,18,.45)}
.mhbt-d-Expert{--d-name:#fee2e2;--d-bg:linear-gradient(150deg,#f87171,#dc2626 45%,#7f1d1d);--d-mark:rgba(255,255,255,.16);--d-shine:4s;--d-ring:rgba(254,202,202,.7);--d-ringw:2px;--d-deep:rgba(69,10,10,.6);--d-go:#fecaca}
.mhbt-d-Master{--d-name:#f3e8ff;--d-bg:linear-gradient(150deg,#c084fc,#7e22ce 45%,#3b0764);--d-mark:rgba(255,255,255,.16);--d-shine:3.6s;--d-ring:rgba(233,213,255,.75);--d-ringw:2px;--d-deep:rgba(30,6,60,.6);--d-go:#e9d5ff}
.mhbt-d-GrandMaster{--d-name:#fde68a;--d-bg:radial-gradient(90% 60% at 50% 0%,rgba(251,191,36,.28),transparent 60%),linear-gradient(150deg,#5b21b6,#2e1065 50%,#14072b);--d-mark:rgba(251,191,36,.18);--d-shine:3.2s;--d-ring:#fbbf24;--d-ringw:3px;--d-deep:rgba(10,3,24,.7);--d-eyebrow:#fcd34d;--d-sheen:rgba(253,230,138,.45);--d-go:#fde68a}
.mhbt-d-Hell{--d-name:#fecaca;--d-bg:radial-gradient(100% 55% at 50% 105%,rgba(220,38,38,.65),transparent 65%),radial-gradient(60% 40% at 80% 0%,rgba(127,29,29,.6),transparent 70%),linear-gradient(170deg,#2a0606,#0c0101 60%,#000);--d-mark:rgba(248,113,113,.2);--d-shine:2.8s;--d-ring:#dc2626;--d-ringw:3px;--d-eyebrow:#fca5a5;--d-sheen:rgba(248,113,113,.4);--d-go:#fca5a5}
.mhbt-d-Legend{--d-name:#78350f;--d-bg:linear-gradient(150deg,#fef3c7,#fbbf24 32%,#f59e0b 62%,#92400e);--d-mark:rgba(255,255,255,.4);--d-shine:2.4s;--d-ring:rgba(255,255,255,.85);--d-ringw:3px;--d-deep:rgba(120,53,15,.35);--d-sheen:rgba(255,255,255,.7)}
.mhbt-d-Legend::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(244,114,182,.7),rgba(250,204,21,.5),rgba(52,211,153,.6),rgba(96,165,250,.7),rgba(192,132,252,.7),rgba(244,114,182,.7));background-size:300% 100%;mix-blend-mode:overlay;opacity:.9;animation:mhbtRainbow 6s linear infinite}
.mhbt-d-EXTREME{--d-name:#f5d0fe;--d-bg:radial-gradient(90% 55% at 50% 0%,rgba(232,121,249,.45),transparent 62%),linear-gradient(160deg,#4a044e,#1e0322 60%,#0a010c);--d-mark:rgba(240,171,252,.22);--d-shine:2.6s;--d-ring:#e879f9;--d-ringw:4px;--d-eyebrow:#f5d0fe;--d-go:#f5d0fe}
.mhbt-d-NIGHTMARE{--d-name:#c7d2fe;--d-bg:radial-gradient(90% 55% at 50% 0%,rgba(129,140,248,.45),transparent 62%),linear-gradient(160deg,#1e1b4b,#0b0a24 60%,#020210);--d-mark:rgba(165,180,252,.22);--d-shine:2.4s;--d-ring:#818cf8;--d-ringw:4px;--d-eyebrow:#c7d2fe;--d-go:#c7d2fe}
.mhbt-d-CHAOS{--d-name:#fbcfe8;--d-bg:radial-gradient(70% 50% at 15% 10%,rgba(236,72,153,.55),transparent 65%),radial-gradient(70% 50% at 90% 95%,rgba(34,211,238,.5),transparent 65%),linear-gradient(160deg,#1a0420,#05010a);--d-mark:rgba(255,255,255,.18);--d-shine:2.1s;--d-ring:#f472b6;--d-ringw:4px;--d-eyebrow:#a5f3fc;--d-go:#fbcfe8}
.mhbt-d-ULTIMATE{--d-name:#f1f5f9;--d-bg:radial-gradient(90% 55% at 50% 0%,rgba(255,255,255,.35),transparent 60%),linear-gradient(160deg,#334155,#0f172a 55%,#000);--d-mark:rgba(255,255,255,.22);--d-shine:1.9s;--d-ring:#f8fafc;--d-ringw:4px;--d-eyebrow:#e2e8f0;--d-sheen:rgba(255,255,255,.55);--d-go:#e2e8f0}
.mhbt-d-INFINITY,.mhbt-d-GOD,.mhbt-d-RAGNAROK,.mhbt-d-HELHEIM,.mhbt-d-ETERNAL,.mhbt-d-INFERNO,.mhbt-d-EREBUS,.mhbt-d-ACHERON,.mhbt-d-COCYTUS{--d-name:#fef08a;--d-name:#99f6e4;--d-deep:rgba(250,204,21,.25);--d-bg:radial-gradient(2px 2px at 20% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 70% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 40% 75%,#fff,transparent),radial-gradient(90% 60% at 50% 0%,rgba(250,204,21,.4),transparent 60%),linear-gradient(160deg,#0c1445,#020617 60%,#000);--d-mark:rgba(253,224,71,.24);--d-shine:1.7s;--d-ring:#facc15;--d-ringw:5px;--d-eyebrow:#fde68a;--d-sheen:rgba(253,224,71,.5);--d-go:#fde68a}
.mhbt-d-GOD{--d-name:#fffbeb;--d-bg:radial-gradient(90% 60% at 50% 0%,rgba(255,255,255,.55),transparent 55%),radial-gradient(80% 50% at 50% 100%,rgba(250,204,21,.45),transparent 65%),linear-gradient(160deg,#78350f,#1c1003 55%,#000);--d-ring:#fff7d6;--d-ringw:6px;--d-shine:1.5s;--d-sheen:rgba(255,255,255,.7);--d-mark:rgba(255,247,214,.28)}
.mhbt-d-RAGNAROK{--d-name:#fed7aa;--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(239,68,68,.75),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(250,204,21,.45),transparent 65%),linear-gradient(170deg,#3b0505,#120000 55%,#000);--d-ring:#f59e0b;--d-ringw:6px;--d-shine:1.3s;--d-sheen:rgba(254,215,170,.65);--d-mark:rgba(252,165,165,.28);--d-eyebrow:#fed7aa;--d-go:#fed7aa}
.mhbt-d-HELHEIM{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(45,212,191,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(167,139,250,.45),transparent 65%),linear-gradient(170deg,#042f2e,#020617 55%,#000);--d-ring:#5eead4;--d-ringw:6px;--d-shine:1.2s;--d-sheen:rgba(204,251,241,.6);--d-mark:rgba(153,246,228,.26);--d-eyebrow:#99f6e4;--d-go:#ccfbf1}
.mhbt-d-ETERNAL{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(236,72,153,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(249,168,212,.45),transparent 65%),linear-gradient(170deg,#3b0a2a,#12030d 55%,#000);--d-ring:#f9a8d4;--d-ringw:6px;--d-shine:1.1s;--d-sheen:rgba(252,231,243,.6);--d-mark:rgba(249,168,212,.26);--d-eyebrow:#f9a8d4;--d-go:#fce7f3}
.mhbt-d-INFERNO{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(249,115,22,.6),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(253,186,116,.45),transparent 65%),linear-gradient(170deg,#431407,#120502 55%,#000);--d-ring:#fdba74;--d-ringw:6px;--d-shine:1.0s;--d-sheen:rgba(255,237,213,.6);--d-mark:rgba(253,186,116,.28);--d-eyebrow:#fdba74;--d-go:#ffedd5}
.mhbt-d-EREBUS{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(219,39,119,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(244,114,182,.45),transparent 65%),linear-gradient(170deg,#500724,#14020a 55%,#000);--d-ring:#f9a8d4;--d-ringw:6px;--d-shine:0.95s;--d-sheen:rgba(252,231,243,.6);--d-mark:rgba(249,168,212,.3);--d-eyebrow:#f9a8d4;--d-go:#fce7f3;--d-name:#fbcfe8}
.mhbt-d-ACHERON{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(99,102,241,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(165,180,252,.45),transparent 65%),linear-gradient(170deg,#1e1b4b,#030712 55%,#000);--d-ring:#a5b4fc;--d-ringw:6px;--d-shine:0.95s;--d-sheen:rgba(224,231,255,.6);--d-mark:rgba(165,180,252,.3);--d-eyebrow:#a5b4fc;--d-go:#e0e7ff;--d-name:#c7d2fe}
.mhbt-d-COCYTUS{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(103,232,249,.5),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(224,242,254,.45),transparent 65%),linear-gradient(170deg,#082f49,#020617 55%,#000);--d-ring:#a5f3fc;--d-ringw:6px;--d-shine:0.9s;--d-sheen:rgba(240,249,255,.65);--d-mark:rgba(165,243,252,.3);--d-eyebrow:#a5f3fc;--d-go:#e0f2fe}
@keyframes mhbtRainbow{from{background-position:0% 0}to{background-position:300% 0}}
@media (prefers-reduced-motion:reduce){.mhbt-tile::after,.mhbt-d-Legend::before{animation:none!important}}
.mhbt-go::after{content:" ▶";font-size:11px;font-style:normal}
.mhbt-go{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mhbt-go.sm{font-size:12px;letter-spacing:0}
.mhbt-pb{flex:1 1 0;min-width:0;min-height:36px;border-radius:10px;font-size:11px;font-weight:900;white-space:nowrap;color:#0f172a;background:rgba(255,255,255,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}
.mhbt-pb:active{transform:scale(.96)}
.mhbt-score small{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.3}
.mhbt-go.sm{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.15;font-size:11px;padding:2px 8px}
.mhbs-hint{text-align:center;font-size:8px;font-weight:900;letter-spacing:.24em;color:rgba(240,171,252,.7)}
.mhbs-arrow{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;color:#fff;background:rgba(14,9,38,.78);border:1px solid rgba(255,255,255,.18);box-shadow:0 4px 14px rgba(0,0,0,.4)}
.mhbs-dot{width:6px;height:6px;border-radius:9999px;background:rgba(255,255,255,.22);transition:all .2s}
.mhbs-dot.on{width:16px;background:linear-gradient(90deg,#f0abfc,#a78bfa)}
.mhms-in{animation:mhmsIn .45s cubic-bezier(.2,.9,.3,1.2) both}
/* MFバトルカードを初めて開いたとき、最初に押す所だけ光らせる縁(84-screen-card-battle.jsx。一度きり) */
.mhcard-first-glow{filter:drop-shadow(0 0 4px #fde047) drop-shadow(0 0 10px rgba(253,224,71,.8));animation:mhcardFirstGlow 1.3s ease-in-out infinite}
@keyframes mhcardFirstGlow{0%,100%{filter:drop-shadow(0 0 3px #fde047) drop-shadow(0 0 6px rgba(253,224,71,.5))}50%{filter:drop-shadow(0 0 6px #fff7b0) drop-shadow(0 0 16px rgba(253,224,71,1))}}
.mhmv-mvp{animation:mhmvGlow 1.8s ease-in-out infinite}
.mhmv-mvp::after{content:"";position:absolute;top:-30%;bottom:-30%;left:-70%;width:45%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,236,170,.45),transparent);animation:mhmsShine 2.6s ease-in-out infinite;pointer-events:none}
.mhmv-badge{animation:mhmvPop .5s cubic-bezier(.2,1.4,.4,1) both}
.mhmv-ring{box-shadow:0 0 0 3px #fcd34d,0 0 12px 2px rgba(252,211,77,.6)}
@keyframes mhmvGlow{0%,100%{box-shadow:0 0 10px 1px rgba(252,211,77,.55),inset 0 0 12px rgba(252,211,77,.25)}50%{box-shadow:0 0 22px 5px rgba(244,114,182,.75),inset 0 0 18px rgba(252,211,77,.4)}}
@keyframes mhmvPop{0%{transform:translateX(-50%) scale(.3);opacity:0}100%{transform:translateX(-50%) scale(1);opacity:1}}
.mhms-in-left{animation:mhmsInLeft .5s ease-out both}
@keyframes mhmsSway{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}
@keyframes mhmsPulse{0%,100%{opacity:.75}50%{opacity:1}}
@keyframes mhmsRise{0%{transform:translateY(0) rotate(-8deg);opacity:0}12%{opacity:1}100%{transform:translateY(-115vh) rotate(12deg);opacity:0}}
@keyframes mhmsTwinkle{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
@keyframes mhmsFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes mhmsShine{0%,55%{transform:translateX(0) skewX(-20deg)}100%{transform:translateX(420%) skewX(-20deg)}}
@keyframes mhmsIn{from{opacity:0;transform:translateX(24px) scale(.96)}to{opacity:1;transform:none}}
@keyframes mhmsInLeft{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}
.mhms-stage[data-mhms-rest] :is(.mhms-beam,.mhms-floor,.mhms-note,.mhms-spark,.mhms-glow,.mhms-float),.mhms-stage[data-mhms-rest] .mhms-card::after{animation-play-state:paused!important}
.mhms-idle .mhms-beam,.mhms-idle .mhms-floor,.mhms-idle .mhms-note,.mhms-idle .mhms-spark,.mhms-idle .mhms-glow,.mhms-idle .mhms-float,.mhms-idle .mhms-card::after{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.mhcard-first-glow{animation:none}.mhms-beam,.mhms-floor,.mhms-note,.mhms-spark,.mhms-glow,.mhms-float,.mhms-card::after,.mhms-in,.mhms-in-left,.mhmv-mvp,.mhmv-mvp::after,.mhmv-badge{animation:none!important}.mhms-note,.mhms-spark{display:none}}
`;
// 助手の立ち絵の切り出し方(2026-10-03・ユーザー指摘「もものアイコンが右側に変なの見えてる / 位置も調整して」)。
// みゅあ・ききの絵は横長(1536×1024)なので、枠いっぱいに広げて真ん中を切り出す(object-cover)。
// ももすけ・ドラの絵は正方形で、ももすけは右端に別の絵のかけらが入っている。顔の位置(cx, cy・絵の幅と高さに対する割合)を
// 枠の真ん中(横)・top(縦)に合わせ、枠の幅の zoom 倍に広げて、かけらを枠の外へ出す
// (高さで合わせると、縦画面の縦長の枠で大きくなりすぎて耳が切れた)
// 表に無い助手(みゅあ・きき・ソラシド・えるびん・着替えの絵)は、枠いっぱいに広げて切り出す。縦長の絵(高さ÷幅 1.1 より大きい)は、あふれる分をほぼ下へ逃がす(--mhms-y 0.03)。
//   横・横小・🔄横で ソラシド・えるびんの頭のてっぺん、ハロウィンのみゅあの帽子が切れていた(2026-11-11)
// show … 枠の背が低いときも、絵の高さのうち少なくともこの割合は枠に入れる(2026-10-26 社長「小さいスマホで立ち絵が頭だけ」)。
//   絵の幅は「いつもの幅(zoom)」と「絵の高さ×show が枠の高さに収まる幅」の小さいほう。枠が十分に高ければ今までと同じ見え方
const RHYTHM_MODE_ASSISTANT_FRAMES = Object.freeze({
  // ももすけ: いまの絵(512×512・体は真ん中・耳が左右の端まで)に合わせた(2026-11-11 社長「助手の立ち絵も見直して、使う場面全部でうまく表示させるようにして」)。
  //   前は、右や左の端に別の絵のかけらが入っていた古い絵に合わせて 1.5倍に広げ、表情ごとに横へずらしていた(cxBy)。絵を差し替えたあともその寄せ方が残り、
  //   耳が上で切れ(14〜24%)、横・横小・🔄横では顔だけの大写しになっていた。きゅうこと同じ置き方(絵の上端を枠の上から 2%・幅は枠いっぱい)にする
  momosuke: { zoom: 1, cx: 0.5, cy: 0, top: 0.02, show: 0.8 },
  dra: { zoom: 0.85, cx: 0.5, cy: 0.5, top: 0.4, show: 0.75 },
  // あつ(2026-10-22)。大きい絵は 768x1024(縦長・腰から上・頭に王冠)。絵の上端(王冠のてっぺん)を枠の上から3%に置き、頭の中心(絵の幅の48%)を真ん中へ。
  // 社長「左肩切れてるように見える」→ 引いて下と左右をぼかした形 →「もっとアップにして切れてる感じ無くしたほうがいい」で、
  // 絵の端がすべて枠の外へ出るよう 1.1 倍に広げた(切れるのは枠の左右と下だけ・両肩は同じくらい・王冠は枠の中)。
  // 顔の大きさと高さは みゅあ・きき と並べて合わせた(1.25 倍はききより顔が大きくなった)
  atsu: { zoom: 1.1, cx: 0.48, cy: 0, top: 0.02, show: 0.6 },
  // きゅうこ(2026-10-22)。大きい絵は 384x512(胸から上・髪のてっぺんが絵の上端近く)。
  // 社長「立ち絵もうちょい引かせたい」(2026-10-23)で、3案から「もう少し引く」を選んだ: 枠の幅の0.75倍。髪全体と胸元のフリルまで入る
  kyuko: { zoom: 0.75, cx: 0.5, cy: 0, top: 0.06, show: 0.8 },
  // ソラシド(2026-11-15 全身画の立ち絵 馬骨・横長の絵・髪のてっぺんが絵の上端近く)。ももすけと同じ置き方(絵の上端を枠の上から 6%・幅は枠いっぱい)
  sorashido: { zoom: 1, cx: 0.5, cy: 0, top: 0.06, show: 0.8 },
});
// 舞台の飾り(スポットライト3本・音符・キラキラ・床の光)。位置と遅れは固定(描くたびに変わらないように)
const RHYTHM_MODE_SELECT_NOTES = Object.freeze([
  { left: '6%', delay: '0s', size: 18, ch: '♪' }, { left: '22%', delay: '-3.2s', size: 14, ch: '♫' },
  { left: '41%', delay: '-6.1s', size: 20, ch: '♪' }, { left: '63%', delay: '-1.6s', size: 15, ch: '♬' },
  { left: '80%', delay: '-4.8s', size: 19, ch: '♫' }, { left: '93%', delay: '-7.4s', size: 13, ch: '♪' },
]);
const RHYTHM_MODE_SELECT_SPARKS = Object.freeze([
  { left: '12%', top: '18%', delay: '0s' }, { left: '34%', top: '9%', delay: '-.9s' }, { left: '57%', top: '22%', delay: '-1.8s' },
  { left: '76%', top: '12%', delay: '-.4s' }, { left: '88%', top: '34%', delay: '-2.2s' }, { left: '48%', top: '40%', delay: '-1.3s' },
]);
// 窓(お知らせなど)が上に重なっている間・画面(タブ)を離れている間は、飾りの動きを止める(見た目は変わらない)。
// 0.5秒ごとに見るだけ。画面を離れたら止め、タイマーは unref(Node の検査で残らないように)
function useMhmsRestWhenHidden(ref) {
  React.useEffect(() => {
    const stage = ref.current && ref.current.closest ? ref.current.closest('.mhms-stage') : null;
    if (!stage || typeof document === 'undefined') return undefined;
    const check = () => {
      let rest = false;
      try { rest = !!document.hidden || !!document.querySelector('[aria-modal="true"],[role="dialog"]'); } catch (e) { rest = false; }
      if (rest) { if (!stage.hasAttribute('data-mhms-rest')) stage.setAttribute('data-mhms-rest', ''); }
      else if (stage.hasAttribute('data-mhms-rest')) stage.removeAttribute('data-mhms-rest');
    };
    check();
    const t = setInterval(check, 500);
    if (t && typeof t.unref === 'function') t.unref();
    document.addEventListener('visibilitychange', check);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', check); if (stage.hasAttribute('data-mhms-rest')) stage.removeAttribute('data-mhms-rest'); };
  }, []);
}
const RHYTHM_MODE_SELECT_IDLE_MS = 10000;
function RhythmModeSelectStage({ notes = true }) {
  const fxRef = React.useRef(null);
  useMhmsRestWhenHidden(fxRef);
  // 10秒さわらなければ飾りを止める(置きっぱなしのときの電池と熱のため)。印を付け外しするだけで、画面は描き直さない
  React.useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return undefined;
    const root = document.documentElement;
    let timer = 0;
    const wake = () => { root.classList.remove('mhms-idle'); clearTimeout(timer); timer = setTimeout(() => root.classList.add('mhms-idle'), RHYTHM_MODE_SELECT_IDLE_MS); };
    const events = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
    events.forEach(name => window.addEventListener(name, wake, { passive: true, capture: true }));
    wake();
    return () => { clearTimeout(timer); events.forEach(name => window.removeEventListener(name, wake, { capture: true })); root.classList.remove('mhms-idle'); };
  }, []);
  return (
    <div className="mhms-fx" aria-hidden="true" ref={fxRef}>
      <span className="mhms-beam b1" /><span className="mhms-beam b2" /><span className="mhms-beam b3" />
      <span className="mhms-floor" />
      {RHYTHM_MODE_SELECT_SPARKS.map((sp, i) => <span key={`s${i}`} className="mhms-spark" style={{ left: sp.left, top: sp.top, animationDelay: sp.delay }} />)}
      {notes && RHYTHM_MODE_SELECT_NOTES.map((n, i) => <span key={`n${i}`} className="mhms-note" style={{ left: n.left, fontSize: `${n.size}px`, animationDelay: n.delay }}>{n.ch}</span>)}
    </div>
  );
}
// モンヒロバトルの「モード→難易度→ランキング」の画面の見出し。ScreenHead と同じ引数で、英字の小見出し(eyebrow)と
// 題名を舞台の上へ載せる作りにしたもの(モンヒロビートのモードえらびの見出しと同じ並び)
function BattleScreenHead({ eyebrow, title, accent = 'text-white', accentStyle = null, note = '', onBack = null, disabled = false, right = null, backLabel = '戻る' }) {
  // 2026-12-05 r1205-045(AIっぽさをなくす): 題の上の英字の飾り(eyebrow)は出さない(引数は呼ぶ側のために残す)。戻るは「← + 言葉」・名前は 20px の1行。
  //   高さは right の有無で変わらない(右の小ボタンは 32px で見出しの行に収まる。タブを替えても下の物が動かないように)
  return (
    <header className="relative z-10 -mx-4 mb-1.5 flex h-[52px] shrink-0 items-center gap-1.5 border-b border-fuchsia-300/20 bg-slate-950/70 px-2">
      {onBack && <button type="button" aria-label={backLabel} onClick={onBack} disabled={disabled} className="flex min-h-[44px] shrink-0 items-center gap-0.5 rounded-xl px-1.5 text-slate-300 active:scale-90 disabled:opacity-30"><ArrowLeft size={20}/><span className="whitespace-nowrap text-[11px] font-black">{backLabel}</span></button>}
      <div className="min-w-0 flex-1 leading-none">
        <b className={`block truncate text-xl font-black leading-tight tracking-wider ${accentStyle ? '' : accent}`} style={accentStyle || undefined}>{title}</b>
        {note && <small className="block truncate text-[10px] font-black text-slate-300/90">{note}</small>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </header>
  );
}
// 舞台のCSSは <head> へ1回だけ入れる。モンヒロビートとモンヒロバトルの入口が同じ札・舞台を使うので、入れる処理も1つにしてある
function useModeSelectStageCss() {
  React.useEffect(() => {
    ensureRefreshBeatCss(); // 新しい見た目(公開の印が入の時だけ入る)
    if (typeof document === 'undefined' || document.getElementById('mh-rhythm-mode-select-css')) return;
    const tag = document.createElement('style');
    tag.id = 'mh-rhythm-mode-select-css';
    tag.textContent = RHYTHM_MODE_SELECT_CSS;
    document.head.appendChild(tag);
  }, []);
}
// 助手の「立ち絵 ON/OFF」「コメント ON/OFF」の札。立ち絵があるときはその右下の角に重ねて(帽子や顔にかぶせず・行を増やさず、絵の枠を広く使う。
// 2026-10-04・ユーザー指摘「立絵エリアがせまくなってる」)、立ち絵が無いときは枠の中(両方オフなら右の列の上)に並べる
function ModeSelectAssistToggles({ assistant, showArt, showComment, onToggle, cls, withLabel }) {
  return onToggle ? (
    <div data-rhythm-mode-assistant-toggles role="group" aria-label="助手の表示" className={`flex items-center gap-1.5 ${cls}`}>
      {withLabel && <small className="mr-auto text-[10px] font-black text-slate-400">助手 {assistant ? assistant.name : ''}</small>}
      {[['modeSelectArt', showArt, '立ち絵', 'data-rhythm-mode-toggle-art'], ['modeSelectComment', showComment, 'コメント', 'data-rhythm-mode-toggle-comment']].map(([key, on, label, attr]) => (
        <button key={key} type="button" {...{ [attr]: '' }} aria-pressed={on} onClick={() => onToggle(key)}
          className={`min-h-[32px] rounded-full border px-2.5 text-[10px] font-black ${on ? 'border-emerald-300 bg-emerald-700/85 text-white' : 'border-white/25 bg-slate-900/75 text-slate-200'}`}><span className="whitespace-nowrap">{label}</span> <span className="whitespace-nowrap">{on ? 'ON' : 'OFF'}</span></button>
      ))}
    </div>
  ) : null;
}
// 助手の枠。上に立ち絵、その下にコメント(絵に重ねない。2026-10-04・ユーザー指摘「助手コメントが助手に被ってる」)。
// 立ち絵とコメントは別々にオン・オフできる。両方オフなら枠ごと出さない
// 表に無い助手(みゅあ・きき・ハロウィンの衣装など)は、枠いっぱいに広げて上から22%(横向きは30%)の所を中心に見せる。背の低い枠でも絵の高さの8割は入れる
const RHYTHM_MODE_ASSISTANT_DEFAULT_SHOW = 0.8;
// 立ち絵(助手の絵のフォルダの stand-*・全身絵からの切り出し)は、顔の位置と大きさで寄せる(2026-11-24 r1119-153 追記4)。
//   #7449 で全身絵から切り出し直したら、羽・上げた腕まで横に広く入り、枠いっぱいに絵を収める置き方では顔が前より小さくなった
//   (社長「モンバト助手の立ち絵こんなだったっけ？」→ 選択「新しい絵のまま・枠での大きさを直す」)。絵は替えず、枠での寄せ方だけを変える。
//   face … 顔の表(56-assistant-life-house.jsx の ASSISTANT_LIFE_STAND_FACE_OUTFIT。top・eye・chin は見えている体の上0〜下1、cx は左0〜右1)/box … 見えている体の範囲(assistantLifeStandBox)
//   顔(目の線〜顎の先)の長さ F を枠の高さの h 倍にする(枠の幅の w 倍まで・元の絵の顔の upMax 倍まで = 小さい絵を引き伸ばしてぼかさない)。
//   ただし絵の下の端は必ず枠の下まで届かせる(届かないときは F を大きくする。体が枠の途中で切れて見えないように)。
//   PC の縦に細く高い枠では、それでも枠の幅の w 倍まで(顔が大きくなりすぎた)。届かない分は絵を下へずらしてそろえる
//   目の線は、測った頭のてっぺんから F の 0.6 倍上を空けた所。見えている絵の上端(帽子・リボン・上げた手)は上から visCut までしか切らない所まで下げる。
//   顎の下にも F の below 倍(首と胸元)が入るよう、背の低い枠では F を小さくする。
//   数字は前後の止め絵 docs/progress/assistant-art/r1119-153-switch/frame/ で決めた(0.17 倍で帽子が切れ・あつがぼやけた → 帽子の余白と元の絵の上限を足して 0.16 倍)
//   背の低い枠(社長の写真の枠は高さ 90px ほど)では、胸元を見せる余裕がないので、顔を枠の高さの lowH 倍(lowPx まで)に寄せ、顎の下は F の lowBelow 倍だけ残す。
//   ただし頭のてっぺんの上の余白(耳・帽子)が枠に入る大きさまで(みゅあのうさ耳が上で2割切れた・assistant-art-scenes-check)
const RHYTHM_MODE_STAND_FACE = Object.freeze({ h: 0.16, w: 0.4, below: 2.0, eyeMin: 2.4, topPad: 0.6, headLen: 2.63, upMax: 1.5, lowH: 0.22, lowPx: 20, lowBelow: 0.8, visCut: 0.04 });
const rhythmModeStandFacePlace = (face, box, natH) => {
  if (!face || !box || !Number.isFinite(face.cx) || !Number.isFinite(face.eye) || !Number.isFinite(face.chin) || !(box.ar > 0)) return null;
  const vis = box.b - box.t, faceI = vis * (face.chin - face.eye);
  if (!(faceI > 0.005)) return null;
  const R = RHYTHM_MODE_STAND_FACE;
  const topK = Number.isFinite(face.top) ? (face.eye - face.top) / (face.chin - face.eye) : 1.63;
  // 見えている絵の上端(上げた手・耳の先)は、上から visCut(見えている絵の高さに対して)までしか切らない(assistant-art-scenes-check の「上が切れる」)
  const visTopK = (face.eye - R.visCut) / (face.chin - face.eye);
  // 帽子・大きなリボン・上げた手は、見えている絵の上端(visTopK)で入る。
  //   表情によっては上げた手などで normal より上まで描いてあるので、絵の画布(8表情ぶんが入る)の上端も、上から visCut までしか切らない(canvasTopK)
  const canvasTopK = (box.t + vis * face.eye - R.visCut) / faceI;
  const eyeK = Math.max(R.eyeMin, topK + R.topPad, visTopK, canvasTopK);
  const kh = Math.min(R.h, 1 / (eyeK + 1 + R.below));
  const eyeI = box.t + vis * face.eye, cxI = box.l + (box.r - box.l) * face.cx;
  const cap = natH > 0 ? ` ${(natH * faceI * R.upMax).toFixed(1)}px,` : '';
  // 絵の高さ = F / faceI。枠の下まで届く F は 枠の高さ × faceI
  // 頭(耳・リボン・ツインテールの上のほうまで)の左右の長さ hl・hr(顔の表・目から顎の長さ F の何倍か)が枠の幅に入る大きさまで。
  //   頭を --mhms-fxw(枠の幅の真ん中。背の低い枠は左寄り)に置くので、左右どちらか狭いほうの2倍を頭の幅で割る(2026-11-29 AT-2611E-119: 縦に細い枠で頭が右で切れた)。表に無いときは今までの w 倍だけ
  const hw = Number.isFinite(face.hl) && Number.isFinite(face.hr) && face.hl + face.hr > 0.5 ? { l: face.hl, r: face.hr } : null;
  const wCap = hw ? `min(${(R.w * 100).toFixed(1)}cqw, min(var(--mhms-fxw), 100cqw - var(--mhms-fxw)) * ${(2 / (hw.l + hw.r)).toFixed(4)})` : `${(R.w * 100).toFixed(1)}cqw`;
  const F = `max(min(${(kh * 100).toFixed(3)}cqh,${cap} ${wCap}), min(${(R.lowH * 100).toFixed(1)}cqh, ${R.lowPx}px, ${(100 / (eyeK + 1 + R.lowBelow)).toFixed(3)}cqh${hw ? ', ' + wCap : ''}), min(${(faceI * 100).toFixed(3)}cqh, ${wCap}))`;
  const wK = box.ar / faceI;
  return { width: `calc(${F} * ${wK.toFixed(4)})`, left: `calc(var(--mhms-fx) - ${F} * ${(cxI * wK + (hw ? (hw.r - hw.l) / 2 : 0)).toFixed(4)})`,
    // 目の線は eyeK の所。ただし顎の下に F の lowBelow 倍が残るよう、背の低い枠では上へ寄せる
    top: `max(calc(min(${F} * ${eyeK.toFixed(4)}, 100cqh - ${F} * ${(1 + R.lowBelow).toFixed(2)}) - ${F} * ${(eyeI / faceI).toFixed(4)}), calc(100cqh - ${F} * ${(1 / faceI).toFixed(4)}))` };
};
const RHYTHM_MODE_CQ_OK = typeof window !== 'undefined' && !!window.CSS && typeof window.CSS.supports === 'function' && window.CSS.supports('width', '1cqh');
// モード選びのソロライブの板の立ち絵。置き方は CSS(右下寄せ)のままで、次の2つに当たるときだけ寄せる・少し縮める。
//   ・題(ソロライブ)と下の説明の字に、絵の見える部分がかかる(2026-12-22 社長「耳をずらして公開」)
//   ・一言が長いと板が縦に伸びて立ち絵も大きくなり、ポーズによっては吹き出しが顔にかかる(rhythm-multi-layout-check)
//   足元は今までどおり吹き出しの後ろ(#10280)。顔＝見えている絵の上から40%(検査と同じ決め方)
const RHYTHM_MODE_HERO_FACE = 0.4;
const RHYTHM_MODE_HERO_SHAPE = new Map(); // 絵ごとの見えている形(行ごとの左端・右端。絵の幅・高さを1とした位置)
const rhythmModeHeroShape = (img) => {
  const key = img.currentSrc || img.src;
  if (RHYTHM_MODE_HERO_SHAPE.has(key)) return RHYTHM_MODE_HERO_SHAPE.get(key);
  let shape = null;
  try {
    const h = 200, w = Math.max(1, Math.round(h * img.naturalWidth / img.naturalHeight));
    const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
    const g = canvas.getContext('2d'); g.drawImage(img, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h).data;
    const rows = []; let top = -1, bottom = -1, right = 0;
    for (let y = 0; y < h; y++) {
      let l = -1, r = -1;
      for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 24) { if (l < 0) l = x; r = x + 1; }
      rows.push(l < 0 ? null : [l / w, r / w]);
      if (l < 0) continue;
      if (top < 0) top = y; bottom = y + 1; right = Math.max(right, r / w);
    }
    if (top >= 0) shape = { rows, top: top / h, bottom: bottom / h, right };
  } catch (_) { /* 画素が読めないときは寄せない(今までの置き方のまま) */ }
  RHYTHM_MODE_HERO_SHAPE.set(key, shape);
  return shape;
};
// 板の中の位置(offset をたどるので、画面を回していても向きが変わらない)
const rhythmModeHeroBox = (el, stage) => {
  let left = 0, top = 0;
  for (let e = el; e && e !== stage; e = e.offsetParent) { left += e.offsetLeft; top += e.offsetTop; }
  return { left, top, right: left + el.offsetWidth, bottom: top + el.offsetHeight };
};
// 絵を (x, y, w, h) に置いたとき、四角 r の中(maxY より上)に見える部分が入るか
const rhythmModeHeroHits = (shape, x, y, w, h, r, maxY) => {
  const step = h / shape.rows.length, end = Math.min(r.bottom, maxY);
  for (let i = Math.max(0, Math.floor((r.top - y) / step)); i < shape.rows.length && y + i * step < end; i++) {
    const row = shape.rows[i];
    if (row && x + row[0] * w < r.right && x + row[1] * w > r.left) return true;
  }
  return false;
};
// 置き場所を決める。いまの大きさのまま右・上へ寄せるのを先に試し、だめなら少しずつ縮める
const rhythmModeHeroPlace = (shape, box, stageWidth, texts, say) => {
  const scale = Math.min((box.right - box.left) / box.width, (box.bottom - box.top) / box.height); // object-fit:contain
  const w0 = box.width * scale, h0 = box.height * scale, x0 = box.right - w0, y0 = box.bottom - h0; // 右下寄せ
  const fits = (x, y, w, h) => !texts.some((r) => rhythmModeHeroHits(shape, x, y, w, h, r, Infinity))
    && !(say && rhythmModeHeroHits(shape, x, y, w, h, say, y + (shape.top + RHYTHM_MODE_HERO_FACE * (shape.bottom - shape.top)) * h));
  if (fits(x0, y0, w0, h0)) return null; // そのままでよい
  let last = null;
  for (let k = 1; k > 0.44; k -= 0.05) {
    const w = w0 * k, h = h0 * k, bx = box.right - w, by = box.bottom - h;
    const maxX = Math.max(0, stageWidth - 3 - (bx + shape.right * w)), maxY = Math.max(0, by + shape.top * h - 4);
    let best = null;
    for (let dy = 0; dy <= maxY && (!best || dy < best.cost); dy += 3) {
      for (let dx = 0; dx <= maxX + 2.9; dx += 3) {
        const x = bx + Math.min(dx, maxX);
        if (!fits(x, by - dy, w, h)) continue;
        if (!best || dx + dy < best.cost) best = { x, y: by - dy, w, h, cost: dx + dy };
        break;
      }
    }
    if (best) return best;
    last = { x: bx + maxX, y: by - maxY, w, h };
  }
  return last; // どうしても当たるときは、いちばん小さく右上へ
};
const rhythmModeHeroFit = (img) => {
  const stage = img && img.closest('[data-mode-v2-solo-stage]');
  if (!stage) return;
  ['left', 'top', 'right', 'bottom', 'height', 'width', 'max-width', 'mask-image', '-webkit-mask-image'].forEach((k) => img.style.removeProperty(k));
  if (!img.complete || !img.naturalHeight) return;
  const shape = rhythmModeHeroShape(img);
  if (!shape) return;
  const area = rhythmModeHeroBox(img, stage);
  const box = { ...area, width: img.naturalWidth, height: img.naturalHeight };
  const texts = [...stage.querySelectorAll('[data-mode-v2-hero-copy]>b,[data-mode-v2-hero-copy]>small')]
    .map((el) => { const r = rhythmModeHeroBox(el, stage); return { left: r.left - 3, top: r.top - 2, right: r.right + 3, bottom: r.bottom + 2 }; });
  const line = stage.querySelector('[data-rhythm-mode-assistant-line]');
  const say = line ? rhythmModeHeroBox(line, stage) : null;
  const key = JSON.stringify([img.currentSrc || img.src, area, stage.offsetWidth, texts, say]);
  if (!img.rhythmHeroFit || img.rhythmHeroFit.key !== key) img.rhythmHeroFit = { key, place: rhythmModeHeroPlace(shape, box, stage.offsetWidth, texts, say) };
  const place = img.rhythmHeroFit.place;
  if (!place) return;
  const left = area.left - img.offsetLeft, top = area.top - img.offsetTop; // 親の板の中の位置
  Object.assign(img.style, { left: `${place.x - left}px`, top: `${place.y - top}px`, right: 'auto', bottom: 'auto', width: `${place.w}px`, height: `${place.h}px`, maxWidth: 'none' });
  // 上へ寄せると絵の下端(体の切れ目)が板の中に出るので、下の端だけぼかす
  if (place.y + place.h < area.bottom - 2) ['mask-image', '-webkit-mask-image'].forEach((k) => img.style.setProperty(k, 'linear-gradient(to bottom, #000 calc(100% - 28px), transparent)'));
};
function RhythmModeHeroStand({ src }) {
  const ref = React.useRef(null);
  // 一言の出し入れ・差し替えでも測り直すので、描くたびに合わせる
  React.useLayoutEffect(() => { rhythmModeHeroFit(ref.current); });
  React.useLayoutEffect(() => {
    const img = ref.current, stage = img && img.closest('[data-mode-v2-solo-stage]');
    if (!stage || typeof ResizeObserver !== 'function') return undefined;
    const observer = new ResizeObserver(() => rhythmModeHeroFit(img));
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);
  return <img ref={ref} data-mode-v2-hero-stand data-rhythm-mode-assistant-art src={src} alt="" draggable={false} onLoad={(e) => rhythmModeHeroFit(e.currentTarget)}/>;
}
function ModeSelectAssistantPanel({ assistant, showArt, showComment, onToggle, artCorner = null }) {
  // 絵の縦横の比(読み込んでから分かる)。分かるまでは、いつもの幅で出す
  const [artRatio, setArtRatio] = React.useState(null);
  // 絵の元の高さ(px)。顔で寄せるとき、元の絵より大きく引き伸ばしすぎないように使う
  const [artNatH, setArtNatH] = React.useState(0);
  const artSrc = assistant && assistant.image;
  React.useEffect(() => { setArtRatio(null); setArtNatH(0); }, [artSrc]);
  // 立ち絵(stand-*)の顔の点と見えている体の範囲。測れるまでは、今までの置き方で出す
  const standFace = (assistant && RHYTHM_MODE_CQ_OK && /\/assistant\/stand-[a-z0-9-]+\//i.test(artSrc || '') && typeof assistantLifeStandFace === 'function') ? assistantLifeStandFace(assistant.id, artSrc) : null;
  const standFaceOk = !!(standFace && Number.isFinite(standFace.cx));
  const [standBox, setStandBox] = React.useState(null);
  React.useEffect(() => {
    setStandBox(null);
    if (!standFaceOk || typeof assistantLifeStandBox !== 'function') return undefined;
    let alive = true;
    assistantLifeStandBox(artSrc).then((b) => { if (alive) setStandBox(b || null); });
    return () => { alive = false; };
  }, [artSrc, standFaceOk]);
  const standPlace = standFaceOk && standBox ? rhythmModeStandFacePlace(standFace, standBox, artNatH) : null;
  if (!assistant || !(showArt || showComment)) return null;
  const onArtLoad = (e) => { const im = e.currentTarget; if (im.naturalWidth > 0) { setArtRatio(im.naturalHeight / im.naturalWidth); setArtNatH(im.naturalHeight); } };
  // 背の低い枠の上限(絵の高さ×show が枠の高さ)。cqh は枠の高さ(mhms-art-box の container-type:size)
  const capOf = (show) => (artRatio ? `${(100 / (artRatio * show)).toFixed(2)}cqh` : '9999px');
  return (
    <div data-rhythm-mode-assistant className={`mhms-glass mhms-in-left relative mx-3 mt-2 flex flex-col overflow-hidden rounded-3xl landscape:m-0 landscape:w-[32%] landscape:flex-none landscape:rounded-none landscape:border-0 landscape:bg-none landscape:shadow-none ${showArt ? 'min-h-[150px] flex-1' : 'flex-none'}`}>
      {showArt && (
        <div data-rhythm-mode-assistant-art-box className="mhms-art-box relative min-h-0 flex-1 overflow-hidden">
          <span aria-hidden="true" className="mhms-glow" />
          <ModeSelectAssistToggles assistant={assistant} showArt={showArt} showComment={showComment} onToggle={onToggle} cls="mhms-art-toggles absolute bottom-1.5 right-1.5 z-20" withLabel={false} />
          {/* 遊びに来ている助手(練習中)の顔。左上の角(右下の立ち絵ON/コメントONとぶつからない側) */}
          {artCorner}
          <div className="mhms-float pointer-events-none absolute inset-0">
            {standPlace
              ? <img data-rhythm-mode-assistant-art data-rhythm-mode-assistant-art-face src={assistant.image} alt="" draggable={false} onLoad={onArtLoad} className="mhms-art-face absolute max-w-none" style={{ width: standPlace.width, height: 'auto', left: standPlace.left, top: standPlace.top }} />
              : RHYTHM_MODE_ASSISTANT_FRAMES[assistant.id]
              ? (() => { const fr = RHYTHM_MODE_ASSISTANT_FRAMES[assistant.id]; const ex = (/_([a-z]+)\.(?:png|webp)$/i.exec(assistant.image || '') || [])[1]; const cx = (fr.cxBy && fr.cxBy[ex]) || fr.cx; const masks = [Number.isFinite(fr.fadeBottom) ? `linear-gradient(to bottom, #000 ${fr.fadeBottom * 100}%, transparent 100%)` : null, Number.isFinite(fr.fadeSides) ? `linear-gradient(to right, transparent 0%, #000 ${fr.fadeSides * 100}%, #000 ${100 - fr.fadeSides * 100}%, transparent 100%)` : null].filter(Boolean); const mask = masks.length ? { WebkitMaskImage: masks.join(', '), maskImage: masks.join(', '), WebkitMaskComposite: masks.length > 1 ? 'source-in' : undefined, maskComposite: masks.length > 1 ? 'intersect' : undefined } : {}; return <img data-rhythm-mode-assistant-art src={assistant.image} alt="" draggable={false} onLoad={onArtLoad} className="mhms-art-img absolute max-w-none" style={{ '--mhms-w': `${fr.zoom * 100}%`, '--mhms-cover': '0px', '--mhms-cap': capOf(fr.show || 1), height: 'auto', left: '50%', top: `${fr.top * 100}%`, transform: `translate(-${cx * 100}%, -${fr.cy * 100}%)`, ...mask }} />; })()
              : <img data-rhythm-mode-assistant-art src={assistant.image} alt="" draggable={false} onLoad={onArtLoad} className="mhms-art-img absolute max-w-none [--mhms-y:0.22] landscape:[--mhms-y:0.3]" style={{ ...(artRatio && artRatio > 1.1 ? { '--mhms-y': 0.03 } : null), '--mhms-w': '100%', '--mhms-cover': artRatio ? `${(100 / artRatio).toFixed(2)}cqh` : '0px', '--mhms-cap': capOf(RHYTHM_MODE_ASSISTANT_DEFAULT_SHOW), height: 'auto', left: '50%', top: 'calc(var(--mhms-y) * 100%)', transform: 'translate(-50%, calc(var(--mhms-y) * -100%))' }} />}
          </div>
        </div>
      )}
      {!showArt && <ModeSelectAssistToggles assistant={assistant} showArt={showArt} showComment={showComment} onToggle={onToggle} cls="mx-2 mt-2 justify-end" withLabel />}
      {showComment && (
        <p data-rhythm-mode-assistant-line className={`mhms-bubble ${showArt ? '' : 'mhms-bubble-alone'} relative z-10 m-1.5 shrink-0 rounded-2xl border-2 bg-slate-900/95 px-3 py-1.5 text-[12px] font-bold leading-snug text-white shadow-lg landscape:text-[11px]`} style={{ ...JA_WRAP_STYLE, borderColor: assistant.accent }}>
          {/* 台詞は言葉の切れ目で折る(320幅で「協力ラ／イブ」と折れていた・2026-10-26)。名前は台詞の頭に並べる(別の行にすると立ち絵の枠が縦画面の半分を割った・2026-10-30) */}
          <b className="mr-1.5 text-[10px]" style={{ color: assistant.accent }}>{assistant.name}</b><wbr/>{jaWrap(assistant.text)}
        </p>
      )}
    </div>
  );
}

// songs / difficultiesOf / difficultyList は曲えらびと同じ一覧(rhythmDemoSongs など)。
// onStartPlay は演奏画面へ入る処理を親が持つ。bestRecords は難易度の鍵(解放)の判定に使う
// 「マスモンを呼ぶ」を閉じてから「ルームを出る」を受け付けるまでの時間(ms)。二度押しの間隔(ふつう 100〜300ms)より長く、
// わざと出る人が待たされたと感じない長さ
const RHYTHM_BUDDY_LEAVE_GUARD_MS = 500;
// 裏でクイックの周回の札(モードえらび・マルチの部屋の見出し)。
// 負けた・やめたあとは押せるボタンにして、その場で1周目から始め直せるようにする(2026-10-10・社長の報告
// 「モンビーで裏周回を負けたときに再度挑戦ができない場面が多い」。それまでは札が文字だけで、始め直すにはソロの曲えらびの帯まで行く必要があり、
// マルチの部屋の中からは部屋を出ないかぎり始め直せなかった)。始め直す処理は曲えらびの帯の「⚔ 1周目から新しく始める」と同じもの
// 止まったが勝負はついていない(アプリが裏に回った・AUTOを切った)ときは「▶ 周回を再開する」(続きから)。曲えらびの帯の②③と同じ分け方
function RhythmQuickRunPill({ info, onRestart = null, onResume = null, widthClass = '' }) {
  const [failed, setFailed] = React.useState(false);
  if (!info) return null;
  const resumable = !!(info.finished && info.canResume && onResume);
  const restartable = !resumable && !!(info.finished && info.canRestart && onRestart);
  if (resumable || restartable) {
    const run = resumable ? onResume : onRestart;
    const label = resumable ? '▶ 周回を再開する' : '⚔ 周回を始め直す';
    return (
      <button type="button" data-rhythm-multi-quick-run data-rhythm-multi-quick-run-restart={restartable ? '' : undefined} data-rhythm-multi-quick-run-resume={resumable ? '' : undefined}
        disabled={restartable && !!info.processing}
        aria-label={`${info.reason}。${resumable ? '続きから再開する' : '1周目から始め直す'}`} title={failed ? 'いま周回を始められませんでした' : info.reason}
        onClick={() => { const ok = run(); setFailed(!ok); }}
        className={`${widthClass} min-h-[32px] shrink truncate rounded-full border px-2 py-1 text-[10px] font-black active:scale-[.97] disabled:opacity-50 ${failed ? 'border-red-300/60 bg-red-950/40 text-red-200' : resumable ? 'border-emerald-300/60 bg-emerald-900/40 text-emerald-100' : 'border-amber-300/60 bg-amber-900/40 text-amber-100'}`}>
        {restartable && info.processing ? '記録しています…' : failed ? '始められませんでした' : label}
      </button>
    );
  }
  return (
    <small data-rhythm-multi-quick-run data-long={info.finished || info.catchingUp ? '1' : undefined} className={`${widthClass} shrink truncate rounded-full border px-2 py-1 text-[10px] font-black ${info.finished ? 'border-amber-300/50 text-amber-200' : 'border-fuchsia-400/40 text-fuchsia-100'}`}>
      {info.finished ? info.reason : `🔁 WAVE ${info.wave}/10・${info.loops}周目${info.catchingUp ? '・追いつき中' : ''}`}
    </small>
  );
}
// ---- 観戦の画面(2026-11-11) ----
const RHYTHM_WATCH_JUDGMENT_VIEW = Object.freeze([
  { id: 'MARVELOUS', short: 'MARVELOUS', color: '#fde047' }, { id: 'EXCELLENT', short: 'EXCELLENT', color: '#fdba74' },
  { id: 'GREAT', short: 'GREAT', color: '#86efac' }, { id: 'GOOD', short: 'GOOD', color: '#93c5fd' },
  { id: 'BAD', short: 'BAD', color: '#c4b5fd' }, { id: 'MISS', short: 'MISS', color: '#fca5a5' },
]);
const rhythmWatchClock = (ms) => { const t = Math.max(0, Math.floor((Number(ms) || 0) / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
const useRhythmWatchView = () => {
  const [, bump] = React.useReducer((n) => n + 1, 0);
  React.useEffect(() => RHYTHM_WATCH.on(bump), []);
  return RHYTHM_WATCH.view();
};
// 見られている人の譜面(ノーツが流れる様子と判定)。見る側の端末だけで描く(30枚/秒・canvas 1枚)。
//   ノーツは譜面のデータ(見る側の端末にも入っている)から、曲の位置は1秒ごとの pg の p から合わせる。判定は演奏している人が束 j で送ってくる。
//   判定が届くまでの遅れ(送るのは1秒ごと)を吸収するため、1.5秒遅らせて流す。ミラー譜面で遊んでいる人は、レーンが左右逆に見える
const RHYTHM_WATCH_LANE_COLORS = Object.freeze({ TAP: '#38bdf8', HOLD: '#34d399', FLICK: '#f472b6', SLIDE: '#a78bfa' });
const RHYTHM_WATCH_LANE_SPAN_MS = 1800;
const RHYTHM_WATCH_LANE_DELAY_MS = 1500;
const rhythmWatchChartOf = (songs, songId, diffId) => {
  const song = (songs || []).find((x) => x.songId === songId);
  const chart = song && song.difficulties ? song.difficulties[diffId] : null;
  return chart && Array.isArray(chart.notes) && chart.notes.length ? chart : null;
};
function RhythmWatchLaneFlat({ chart }) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv || !chart) return undefined;
    const ctx = cv.getContext('2d');
    const notes = chart.notes;
    const lanes = Math.max(1, Math.min(8, Number(chart.laneCount) || 5));
    let raf = 0; let last = 0; let alive = true;
    // 流れの速さが変わる曲(止まる・戻る)は、演奏している人と同じ見え方にする(2026-11-11 社長が選択・ヘンドウ)。
    // 演奏中の画面の共有の表は使わず、この譜面だけの表で位置を出す。表の無い曲は今までどおり時刻をそのまま使う
    const scrollAt = typeof rhythmScrollLocal === 'function' ? rhythmScrollLocal(chart, RHYTHM_WATCH_LANE_SPAN_MS) : null;
    const firstFrom = (t) => { let lo = 0; let hi = notes.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (notes[mid].timeMs < t) lo = mid + 1; else hi = mid; } return lo; };
    const frame = (stamp) => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (stamp - last < 33) return;
      last = stamp;
      const v = RHYTHM_WATCH.view();
      if (!v || !ctx) return;
      const row = v.rows[v.focus];
      const w = cv.clientWidth; const h = cv.clientHeight;
      if (!(w > 0 && h > 0)) return;
      const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
      if (cv.width !== Math.round(w * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const hitY = h * 0.84; const lw = w / lanes;
      const now = (row && row.pAt ? row.p + (Date.now() - row.pAt) : 0) - RHYTHM_WATCH_LANE_DELAY_MS;
      const jm = v.judged[v.focus] || null;
      ctx.strokeStyle = 'rgba(148,163,184,.18)'; ctx.lineWidth = 1;
      for (let i = 1; i < lanes; i += 1) { ctx.beginPath(); ctx.moveTo(i * lw, 0); ctx.lineTo(i * lw, h); ctx.stroke(); }
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, hitY); ctx.lineTo(w, hitY); ctx.stroke();
      const yOf = scrollAt
        ? (t, g) => hitY - ((scrollAt(t, g) - scrollAt(now, g)) / RHYTHM_WATCH_LANE_SPAN_MS) * hitY
        : (t) => hitY - ((t - now) / RHYTHM_WATCH_LANE_SPAN_MS) * hitY;
      // 止まっている間は、時刻では先のノーツも道の上に見える。表のある曲は先まで見て、道の外のノーツは描かない
      const horizon = now + RHYTHM_WATCH_LANE_SPAN_MS * (scrollAt ? 4 : 1);
      let shown = null;
      for (let i = firstFrom(now - 4000); i < notes.length; i += 1) {
        const n = notes[i];
        if (n.timeMs > horizon) break;
        const end = Number(n.endTimeMs) > n.timeMs ? Number(n.endTimeMs) : n.timeMs;
        if (end < now - 400) continue;
        const code = jm && jm.has(i) ? jm.get(i) : -1;
        const x = Math.max(0, Math.min(lanes - 1, Number(n.lane) || 0)) * lw + lw * 0.1; const nw = lw * 0.8;
        const y = yOf(n.timeMs, n.scrollGroup);
        if (scrollAt && y < -12 && (end <= n.timeMs || yOf(end, n.scrollGroup) < -12)) continue;
        const passed = n.timeMs < now - 80;
        ctx.globalAlpha = code >= 0 ? (passed ? 0.25 : 0.9) : (passed ? 0.3 : 1);
        ctx.fillStyle = code >= 0 ? RHYTHM_WATCH_JUDGMENT_VIEW[code].color : (RHYTHM_WATCH_LANE_COLORS[n.type] || '#38bdf8');
        if (end > n.timeMs) { const yEnd = yOf(end, n.scrollGroup); ctx.fillRect(x + nw * 0.2, yEnd, nw * 0.6, Math.max(2, y - yEnd)); }
        ctx.fillRect(x, y - 6, nw, 12);
        ctx.globalAlpha = 1;
        // 叩いた瞬間の光(判定の色)
        if (code >= 0 && Math.abs(n.timeMs - now) < 250) {
          ctx.globalAlpha = 1 - Math.abs(n.timeMs - now) / 250; ctx.fillStyle = RHYTHM_WATCH_JUDGMENT_VIEW[code].color;
          ctx.beginPath(); ctx.arc(x + nw / 2, hitY, lw * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
        }
        if (code >= 0 && n.timeMs <= now && now - n.timeMs < 700) shown = { code, age: now - n.timeMs };
      }
      ctx.globalAlpha = 1;
      if (shown) {
        ctx.globalAlpha = 1 - shown.age / 700; ctx.fillStyle = RHYTHM_WATCH_JUDGMENT_VIEW[shown.code].color;
        ctx.font = 'italic 900 22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(RHYTHM_WATCH_JUDGMENT_VIEW[shown.code].short, w / 2, hitY - h * 0.18); ctx.globalAlpha = 1;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [chart]);
  return <canvas ref={ref} data-rhythm-watch-lane className="absolute inset-0 h-full w-full" />;
}
// ---- 観戦の道を、プレイ画面と同じ部品で描く(2026-11-15・r1115-021) ----
//   奥行きのレーン(rhythmProjectBoundary)・ノーツ(rhythmNoteCanvasGeometry + 描き手 drawNote の2D版)・判定ライン・判定の文字・コンボを、
//   プレイ画面と同じ式・同じ形で描く。見る側の端末だけで描き、演奏する人の端末・通信・保存は変えない。
//   ・曲の位置は1秒ごとの pg の p。届かなくなっても最長 RHYTHM_WATCH_RUN_ON_MS は時計で進め、そのあとは止めて「通信を待っています」を出す
//   ・判定は束 j(ノーツ番号 → 判定)。指の位置は再現しないので、ノーツは判定どおりに消える(HOLD/SLIDE は押さえたまま終わりまで判定ラインに乗る)
//   ・描き手が作れないときだけ、これまでの2D描き(RhythmWatchLaneFlat)へ戻す。
//     軽くする・演出量「最小」・省電力でも道は奥行きのまま(プレイ画面と同じ。光や背景が控えめになるだけ)。
//     以前はこの3つでも2Dへ落としていて、本番の iPhone で観戦だけ平らなレーンになった(2026-11-15 r1115-161)
const RHYTHM_WATCH_RUN_ON_MS = 3000;
const RHYTHM_WATCH_NOTE_H = 20;
const rhythmWatchSettings = () => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(RHYTHM_SETTINGS_KEY) : null;
    return normalizeRhythmSettings(raw ? JSON.parse(raw) : rhythmUnsavedSettingsNow());
  } catch (_) { return normalizeRhythmSettings(null); }
};
const rhythmWatchUseFlat = () => typeof rhythmBuildCanvasRenderer !== 'function' || typeof rhythmNoteCanvasGeometry !== 'function';
// 見られている人の「いまの曲の位置」。pg が止まったら最長3秒は時計で進める。waiting は、その3秒も過ぎて止めたとき
const rhythmWatchPosition = (row, nowMs = Date.now()) => {
  if (!row || !row.pAt) return { p: 0, waiting: false, known: false };
  const age = Math.max(0, nowMs - row.pAt);
  return { p: row.p + Math.min(age, RHYTHM_WATCH_RUN_ON_MS), waiting: age > RHYTHM_WATCH_RUN_ON_MS, known: true };
};
// ---- 観戦している曲を、画面と同じ位置で流す(2026-11-15 r1115-190 社長「観戦中の音楽が自分の待機画面の曲のまま」) ----
// 観戦の画面が自分で曲を鳴らす。位置は道の絵と同じ「見ている人の位置 − 1.5秒」。0.25秒ごとに確かめ、0.3秒より大きくずれたら合わせ直す。
// 通信が止まった(待っています)あいだは一時停止。鳴らしているあいだは RHYTHM_WATCH_AUDIO.on() が true になり、本体は待機の曲と試聴を止める
// (観戦をやめる・演奏が終わると false に戻り、本体が元の曲を流し直す)。演奏する人の端末・通信は何も変えない(届いている pg を読むだけ)
const RHYTHM_WATCH_AUDIO_TICK_MS = 250;
const RHYTHM_WATCH_AUDIO_DRIFT_MS = 300;
const RHYTHM_WATCH_AUDIO = (() => {
  let on = false;
  const listeners = new Set();
  return {
    on: () => on,
    set(next) { const v = !!next; if (v === on) return; on = v; listeners.forEach((fn) => { try { fn(on); } catch (_) { /* 画面側の失敗で止めない */ } }); },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  };
})();
// 本体(App)が「観戦の曲が鳴っているか」だけを知るための窓。切り替わったときだけ描き直す(1秒ごとの点の更新では描き直さない)
const useRhythmWatchAudioOn = () => {
  const [on, setOn] = React.useState(() => RHYTHM_WATCH_AUDIO.on());
  React.useEffect(() => { setOn(RHYTHM_WATCH_AUDIO.on()); return RHYTHM_WATCH_AUDIO.subscribe(setOn); }, []);
  return on;
};
// 見ている人の、画面に出している曲の位置(ms)。まだ分からないときは null
const rhythmWatchAudioTarget = () => {
  const st = RHYTHM_WATCH.view();
  if (!st || st.phase !== 'playing') return null;
  const pos = rhythmWatchPosition(st.rows ? st.rows[st.focus] : null);
  return pos.known ? { ms: pos.p - RHYTHM_WATCH_LANE_DELAY_MS, waiting: pos.waiting } : null;
};
const useRhythmWatchAudio = (trackId, round) => {
  React.useEffect(() => {
    if (!trackId || typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.startRhythmTrack !== 'function') return undefined;
    RHYTHM_WATCH_AUDIO.set(true);
    let alive = true; let handle = null; let busy = false; let failed = false;
    const volume = () => { const v = Number(rhythmWatchSettings().bgmVolume); return Number.isFinite(v) ? v : 100; };
    const step = async () => {
      if (!alive || busy || failed) return;
      const t = rhythmWatchAudioTarget();
      if (!t || t.ms < 0) return;   // 曲がまだ始まっていない(画面は1.5秒おくれ)
      busy = true;
      try {
        if (!handle) {
          const a = await Audio_.startRhythmTrack(trackId, volume(), { atMs: t.ms });
          if (!alive) { if (a) a.stop(); return; }
          if (!a) { failed = true; return; }   // 読めなかった曲は、この回は鳴らさない(無音のまま。待機の曲にも戻さない)
          handle = a;
          return;   // 読み込みに時間がかかった分のずれは、次の確かめで合わせる
        }
        if (t.waiting) { if (handle.started()) handle.pause(); return; }
        if (handle.paused()) { await handle.seek(t.ms); return; }
        if (handle.ended() && t.ms >= handle.durationMs) return;
        if (Math.abs(handle.songTimeMs() - t.ms) > RHYTHM_WATCH_AUDIO_DRIFT_MS) await handle.seek(t.ms);
      } catch (_) { failed = true; } finally { busy = false; }
    };
    const timer = setInterval(step, RHYTHM_WATCH_AUDIO_TICK_MS);
    step();
    return () => { alive = false; clearInterval(timer); if (handle) handle.stop(); handle = null; RHYTHM_WATCH_AUDIO.set(false); };
  }, [trackId, round]);
};
function RhythmWatchLane({ chart, song = null, diffId = '', wide = false, onWaiting = null, onMode = null }) {
  const [flat, setFlat] = React.useState(() => rhythmWatchUseFlat());
  React.useEffect(() => { if (onMode) onMode(!flat); return () => { if (onMode) onMode(false); }; }, [flat]);
  if (flat) return <RhythmWatchLaneFlat chart={chart} />;
  return <RhythmWatchLaneRoad chart={chart} song={song} diffId={diffId} wide={wide} onWaiting={onWaiting} onFail={() => setFlat(true)} />;
}
// 観戦でも、SINGULARITY の人の道は同じ動きで見せる。視点を読めない時は、動かない道のまま見せる(観戦では記録を残さないので、止めない)
const rhythmWatchSingularView = (on) => {
  if (!on || typeof mhSingularityView !== 'function') return null;
  try { return mhSingularityView(); } catch (e) { if (e && typeof e.then === 'function') throw e; return null; }
};
function RhythmWatchLaneRoad({ chart, song = null, diffId = '', wide = false, onWaiting, onFail }) {
  const hostRef = React.useRef(null);
  const noteRef = React.useRef(null);
  const fxRef = React.useRef(null);
  const lineRef = React.useRef(null);
  const bandRef = React.useRef(null);
  const judgeRef = React.useRef(null);
  const artRef = React.useRef(null);
  const waitingRef = React.useRef(false);
  const singularView = rhythmWatchSingularView(diffId === 'SINGULARITY');
  const settings = React.useMemo(() => singularView ? { ...rhythmWatchSettings(), laneStyle: 'ECLIPSE', stageTheme: 'MOONLIGHT' } : rhythmWatchSettings(), [singularView]);
  // 観戦者自身の見た目を使う。演奏者の判定や時刻、入力座標には触れない。
  const eclipse = rhythmEclipseOn(settings);
  const skyChart = React.useMemo(() => eclipse && rhythmChartHasSky(chart?.notes), [chart, eclipse]);
  // 道の傾きと視点演出は、演奏画面と同じく空中ノーツのある譜面だけで動かす。見やすい視点も含めて、演奏画面と同じ rhythmPlayView が決める
  const playView = React.useMemo(() => rhythmPlayView({ settings, hasSky: skyChart }), [settings, skyChart]);
  const clearView = playView.clear;
  const moving = playView.tilt;
  const viewing = playView.view;
  const camera = React.useMemo(() => singularView ? singularView.camera(song?.songId) : moving || viewing
    ? rhythmEclipseCamera(chart?.notes, { tilt: moving, view: viewing }) : null, [chart, moving, viewing, singularView, song?.songId]);
  const singular = !!camera?.singular;
  const rigs = useRhythmRigs(singular, hostRef);
  const [skyPlane, setSkyPlane] = React.useState(null);
  // 道・判定ライン・判定の帯・背景・コンボ・判定の文字・ライフは、プレイ画面と同じ部品・同じ CSS。見る側の値(hud)だけ観戦の知らせから入れる
  const hud = React.useMemo(() => rhythmCreateHud(), []);
  const stageLevel = typeof rhythmFxStageLevel === 'function' ? rhythmFxStageLevel(settings, rhythmStageLevel(settings)) : 'SIMPLE';
  const artSrc = stageLevel !== 'SIMPLE' && song && typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(song) : '';
  const artSize = typeof rhythmFxArtSize === 'function' ? rhythmFxArtSize(settings) : 256;
  const lineBottom = `${rhythmFiniteStep(settings.judgmentLineHeight, RHYTHM_JUDGMENT_LINE_HEIGHT_MIN, RHYTHM_JUDGMENT_LINE_HEIGHT_MAX, RHYTHM_JUDGMENT_LINE_HEIGHT_STEP, DEFAULT_RHYTHM_SETTINGS.judgmentLineHeight)}%`;
  React.useEffect(() => {
    const canvas = artRef.current;
    if (!canvas || !artSrc) return undefined;
    let alive = true; const img = new Image();
    img.onload = () => { if (!alive) return; try { const c = canvas.getContext('2d'); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(img, 0, 0, canvas.width, canvas.height); canvas.dataset.ready = '1'; } catch (_) { /* 何もしない */ } };
    img.src = artSrc;
    return () => { alive = false; img.onload = null; };
  }, [artSrc, artSize]);
  React.useEffect(() => {
    const host = hostRef.current; const noteCv = noteRef.current; const fxCv = fxRef.current; const line = lineRef.current;
    if (!host || !noteCv || !fxCv || !line || !chart) return undefined;
    let renderer = null;
    try {
      // ノーツの色の組・形も、プレイ画面を開くときと同じ順で当ててから、描き手を作る(作ってから当てると既定の色のまま)
      if (typeof rhythmApplyNotePalette === 'function') rhythmApplyNotePalette(settings.notePalette);
      if (typeof rhythmApplyNoteShape === 'function') rhythmApplyNoteShape(settings.noteShape);
      renderer = rhythmBuildCanvasRenderer();
      renderer.attach(noteCv, { webgl: false, gpuBand: false, eclipse, clearView });
      if (renderer.ready === false || !noteCv.getContext) throw new Error('no-renderer');
    } catch (_) { try { if (renderer) renderer.release(); } catch (__) { /* 何もしない */ } onFail(); return undefined; }
    const notes = chart.notes;
    const skyNotes = [], groundNotes = [];
    const canvasHits = eclipse && rhythmCanvasHitsActive() && typeof renderer.enableHits === 'function';
    const allowHits = !eclipse || rhythmFxOn(settings, 'burst', true);
    if (canvasHits && allowHits) renderer.enableHits(host);
    const fxOptions = rhythmFxRenderOptions(settings);
    let skyCover = null;
    const keepSky = { base: RHYTHM_SKY_LIFT.base, ratio: RHYTHM_SKY_LIFT.ratio, line: RHYTHM_JUDGMENT_LINE_Y.ratio,
      rise: RHYTHM_SKY_RISE_MODE.id, color: RHYTHM_SKY_SLIDE_COLOR_MODE.id };
    if (skyChart) {
      RHYTHM_SKY_RISE_MODE.set(settings.skyRiseType);
      RHYTHM_SKY_SLIDE_COLOR_MODE.set(settings.skySlideColor);
      RHYTHM_SKY_LIFT.set(wide);
    }
    const travelMs = rhythmTravelMsForSpeed(settings.noteSpeed);
    // 流れの速さの表・道の幅は、プレイ画面と同じ入れ方。見終わったら元へ戻す
    const keepScroll = { points: RHYTHM_SCROLL.points, back: RHYTHM_SCROLL.back, sufMin: RHYTHM_SCROLL.sufMin, groups: RHYTHM_SCROLL.groups, lerp: RHYTHM_SCROLL.lerp };
    rhythmScrollSet(Array.isArray(chart.scrollChanges) && chart.scrollChanges.length ? chart.scrollChanges : null, travelMs, chart.scrollGroups);
    const roadFactor = wide ? (RHYTHM_ROAD_WIDTHS[settings.roadWidth] || 1) : 1;
    RHYTHM_ROAD_WIDTH.set(roadFactor);
    const hasTable = !!RHYTHM_SCROLL.points;
    const firstFrom = (t) => { let lo = 0; let hi = notes.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (notes[mid].timeMs < t) lo = mid + 1; else hi = mid; } return lo; };
    // 4秒より長い帯も押している間は残す。すでに通り過ぎた範囲は終点時刻でまとめて飛ばす。
    const activeEnds = eclipse ? new Float64Array(notes.length) : null;
    if (activeEnds) {
      let end = 0;
      for (let i = 0; i < notes.length; i += 1) {
        const n = notes[i];
        end = Math.max(end, n.timeMs, Number(n.endTimeMs) || 0, rhythmReleaseTargetMs(n));
        activeEnds[i] = end;
      }
    }
    const recentMs = hasTable ? 4000 : Math.max(720, RHYTHM_CLEAR_FLASH_MS, travelMs * .2);
    const watchStart = (vis) => {
      if (!activeEnds) return firstFrom(vis - 4000);
      let lo = 0; let hi = activeEnds.length;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (activeEnds[mid] < vis - recentMs) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    };
    let raf = 0; let alive = true; let sizeKey = ''; let travel = null; let lastHud = '';
    const fired = new Set(); let prevVis = null;
    const noteH = RHYTHM_WATCH_NOTE_H;
    const frame = () => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const v = RHYTHM_WATCH.view();
      const w = host.clientWidth; const h = host.clientHeight;
      if (!v || !(w > 0 && h > 0)) return;
      if (`${w}x${h}/${roadFactor}` !== sizeKey) {
        sizeKey = `${w}x${h}/${roadFactor}`;
        RHYTHM_ROAD_WIDTH.set(roadFactor);
        rhythmLayoutPlayArea(host);
        const areaRect = RHYTHM_VIEW_ROTATION.rectOf(host); const lineRect = RHYTHM_VIEW_ROTATION.rectOf(line);
        const spawnY = -noteH + ((Number(settings.noteStartPosition) || 0) / 100) * areaRect.height * 0.2;
        const judgmentY = lineRect.top - areaRect.top + lineRect.height / 2 - noteH / 2;
        travel = { spawnY, judgmentY, travelPx: judgmentY - spawnY, playAreaHeight: areaRect.height, rect: { left: 0, top: 0, width: w, height: h }, noteHeight: noteH, hitY: lineRect.top + lineRect.height - areaRect.top };
        RHYTHM_JUDGMENT_LINE_Y.set((lineRect.top - areaRect.top + lineRect.height / 2) / areaRect.height);
        if (skyChart) {
          const plane = rhythmSkyPlane(eclipse, clearView);
          setSkyPlane(plane);
          skyCover = rhythmSkyCoverShape(plane);
        }
        fxCv.width = Math.round(w * 2); fxCv.height = Math.round(h * 2);
        const layout = rhythmJudgmentBandLayout(travel, travelMs); const band = bandRef.current;
        if (band && layout) {
          band.style.top = `${Math.round(layout.top)}px`; band.style.height = `${Math.round(layout.height)}px`; band.style.opacity = '1';
          const core = band.querySelector('[data-rhythm-judgment-core]');
          if (core) { core.style.top = `${Math.max(0, layout.marvelousTop - layout.top)}px`; core.style.height = `${Math.max(1, layout.marvelousBottom - layout.marvelousTop)}px`; }
        }
      }
      if (!travel) return;
      const row = v.rows[v.focus];
      const pos = rhythmWatchPosition(row);
      if (pos.waiting !== waitingRef.current) { waitingRef.current = pos.waiting; if (onWaiting) onWaiting(pos.waiting); }
      const vis = pos.p - RHYTHM_WATCH_LANE_DELAY_MS;
      if (prevVis !== null && (vis < prevVis - 2000 || vis > prevVis + 4000)) fired.clear();
      const jm = v.judged[v.focus] || null;
      const rect = travel.rect;
      if (camera && pos.known) camera.draw(host, vis, rect);
      const eclipseProjection = camera?.projection;
      const ready = renderer.begin(rect, { hasSky: !eclipse || skyChart, lateSkyHits: !!skyCover, eclipseProjection, visualTime: vis, nowMs: performance.now(), effect: settings.effectAmount, lightweight: settings.lightweightMode, maxDpr: 2, sizeScale: (Number(settings.noteSize) || 100) / 100, ...fxOptions });
      let shown = null;
      if (ready && pos.known) {
        const horizon = vis + travelMs * (hasTable ? 4 : 1.2);
        const sNow = (g) => rhythmScrollPos(vis, g);
        for (let i = watchStart(vis); i < notes.length; i += 1) {
          const n = notes[i];
          if (n.timeMs > horizon) break;
          const hasBody = rhythmNoteHasBody(n);
          const relMs = hasBody ? rhythmReleaseTargetMs(n) : n.timeMs;
          const endMs = hasBody ? Math.max(relMs, Number(n.endTimeMs) || 0, n.timeMs) : n.timeMs;
          if (eclipse && endMs < vis - recentMs) continue;
          const code = jm && jm.has(i) ? jm.get(i) : -1;
          if (code >= 0 && n.timeMs <= vis && vis - n.timeMs < 700) shown = { code, age: vis - n.timeMs, idx: i };
          const hit = code >= 0 && code < 5;
          // MISS の知らせは表示より早く届く(1.5秒おくれのため)。ノーツが判定ラインを過ぎるまでは、ふつうのノーツのまま流す
          const miss = code === 5 && vis >= n.timeMs + 100;
          // 叩いた瞬間の光は、プレイ画面と同じ部品(rhythmSpawnHitEffect)で、同じ引数(フリックの向き・長押しの終わり・モンスター)を渡す。
          // 頭に着いたとき1回(帯は終わりでもう1回)。届いた判定の色(MARVELOUS など)で出る
          const spawnHit = (key, extra) => {
            if (!allowHits || fired.has(key)) return;
            fired.add(key);
            try {
              const atMs = extra.finish ? relMs : n.timeMs;
              const y = eclipse ? RHYTHM_JUDGMENT_LINE_Y.ratio : travel.hitY / h;
              const air = skyChart && (rhythmNoteSkyHeight(n) > 0 || rhythmSlideHasSky(n));
              // 月蝕では幅広の板も変形する帯も、取った時点の実際の幅を使う。
              const at = !eclipse ? rhythmProjectLane(Number(n.lane) || 0, y)
                : rhythmNoteIsSlide(n) ? rhythmProjectSlideSpan(extra.finish ? rhythmReleaseLane(n) : n.lane, n, y, atMs)
                : rhythmNoteVisualSpan(n, n.lane, y, atMs);
              const widthRatio = !eclipse && rhythmNoteIsWide(n) ? at.width * 2 : at.width;
              const precise = eclipse && !!(v.marks?.[v.focus]?.get(i) & 1);
              rhythmSpawnHitEffect(host, { centerRatio: at.center, widthRatio, judgment: RHYTHM_WATCH_JUDGMENT_VIEW[code].id, precise, monster: !!rhythmNoteMonsterSlot(n), skyHeight: air ? rhythmNoteEffectHeight(n, true, atMs) : 0, ...extra }, canvasHits ? renderer : null);
            } catch (_) { /* 光が出せなくても流れは止めない */ }
          };
          if (hit && vis >= n.timeMs && vis - n.timeMs < 300) spawnHit(`${i}s`, { flick: n.type === 'FLICK' ? (n.flickDir === 'left' || n.flickDir === 'right' ? n.flickDir : 'up') : '' });
          if (hit && hasBody && vis >= endMs && vis - endMs < 300) spawnHit(`${i}e`, { finish: true });
          const holding = hit && hasBody && vis >= n.timeMs && vis < endMs;
          const clearAt = hit ? (hasBody ? endMs : n.timeMs) : 0;
          const clearing = hit && vis >= clearAt && vis - clearAt < RHYTHM_CLEAR_FLASH_MS;
          if (hit && vis >= clearAt && !clearing) continue;
          const failedTrail = (miss || (code < 0 && vis > n.timeMs + 220)) && hasBody && vis < endMs;
          const progress = 1 - (rhythmScrollPos(n.timeMs, n.scrollGroup) - sNow(n.scrollGroup)) / travelMs;
          const visible = holding || clearing || failedTrail || (progress >= -0.1 && progress <= 1.18);
          if (!visible) continue;
          let yPx = travel.spawnY + rhythmProjectTravelProgress(progress) * travel.travelPx;
          if (holding || clearing) yPx = travel.judgmentY;
          yPx = Math.round(yPx);
          const releaseProgress = 1 - (rhythmScrollPos(relMs, n.scrollGroup) - sNow(n.scrollGroup)) / travelMs;
          const releaseYpx = Math.round(travel.spawnY + rhythmProjectTravelProgress(releaseProgress) * travel.travelPx);
          const bodyPx = Math.max(0, yPx - releaseYpx);
          const lane = eclipse && (holding || clearing) && rhythmNoteIsSlide(n)
            ? rhythmSlideExpectedLane(n, Math.min(vis, relMs)) : n.lane;
          const geo = rhythmNoteCanvasGeometry(n, yPx, lane, rect, noteH, hasBody ? releaseYpx : null, { chartNowMs: vis, visualTime: vis, travelMs, spawnY: travel.spawnY, travelPx: travel.travelPx, gpu: false, eclipse, eclipseProjection }, hasBody ? bodyPx : 0);
          const depthScale = Math.round((0.56 + geo.scale * 0.44) * 100) / 100;
          const brightness = Math.round((0.72 + geo.scale * 0.28) * 100) / 100;
          const passedUnknown = code < 0 && vis > n.timeMs + 80;
          const options = {
            failed: miss || failedTrail, monster: !!rhythmNoteMonsterSlot(n), wide: rhythmNoteIsWide(n), pressed: holding, slideOff: false, heldMs: vis - n.timeMs,
            alpha: miss || failedTrail ? 0.34 : passedUnknown ? 0.5 : 1,
            pop: clearing ? Math.min(1, (vis - clearAt) / RHYTHM_CLEAR_FLASH_MS) : null, depthScale, brightness,
          };
          if (skyCover && rhythmNoteIsSky(n)) {
            // 高さの変わるスライドの、床に着いている所は、地上のノーツと同じ段で描く(見やすい視点。演奏の輪と同じ順番)
            if (renderer.splitsSlide(n)) groundNotes.push(n, geo, { ...options, slidePart: 1 });
            skyNotes.push(n, geo, options);
          } else if (skyCover || (canvasHits && allowHits)) groundNotes.push(n, geo, options);
          else renderer.drawNote(n, geo, options);
        }
        // そのコマに届いた光を奥へ敷き、地上の板 → ガラスと空中の線 → 空中の手元の光 → 空中の板の順で重ねる。
        if (canvasHits && allowHits) renderer.drawHits(travel.hitY);
        for (let i = 0; i < groundNotes.length; i += 3) {
          if (groundNotes[i + 2].slidePart) renderer.drawSlideLow(groundNotes[i], groundNotes[i + 1], groundNotes[i + 2]);
          else renderer.drawNote(groundNotes[i], groundNotes[i + 1], groundNotes[i + 2]);
        }
        groundNotes.length = 0;
        if (skyCover) {
          renderer.drawSkyCover(skyCover);
          if (canvasHits && allowHits) renderer.drawSkyHits(travel.hitY);
          for (let i = 0; i < skyNotes.length; i += 3) renderer.drawNote(skyNotes[i], skyNotes[i + 1], skyNotes[i + 2]);
          skyNotes.length = 0;
        }
      }
      prevVis = vis;
      renderer.end();
      // 画面の上に重ねる値(コンボ・ライフ・判定の文字)を、プレイ画面と同じ部品へ入れる(変わったときだけ)
      const k = row && row.k ? row.k : null;
      const counts = k ? { MARVELOUS: k[0], EXCELLENT: k[1], GREAT: k[2], GOOD: k[3], BAD: k[4], MISS: k[5] } : null;
      const last = shown ? RHYTHM_WATCH_JUDGMENT_VIEW[shown.code].id : '';
      // 判定の文字の虹色(ぴったり)と FAST/SLOW は、演奏する人が送った印から。印が来ない(古い版の人)ときは、ふつうの色のまま
      const marks = v.marks && v.marks[v.focus] ? v.marks[v.focus] : null;
      const mark = shown && marks ? marks.get(shown.idx) || 0 : 0;
      const precise = (mark & 1) === 1; const fastSlow = (mark & 2) ? 'SLOW' : (mark & 4) ? 'FAST' : '';
      const key = `${row ? row.c : 0}|${row && row.l != null ? row.l : ''}|${last}|${mark}|${k ? k.join(',') : ''}`;
      if (key !== lastHud) {
        lastHud = key;
        hud.set({ combo: row ? row.c || 0 : 0, life: row && row.l != null ? row.l : RHYTHM_LIFE_MAX, last, lastPrecise: precise, fastSlow, counts });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      alive = false; cancelAnimationFrame(raf);
      camera?.clear();
      RHYTHM_JUDGMENT_LINE_Y.ratio = keepSky.line; // 観戦の前に持っていた比(実測済み)へ戻すだけ。set は測った所の2か所だけで呼ぶ
      if (skyChart) {
        RHYTHM_SKY_LIFT.base = keepSky.base;
        RHYTHM_SKY_LIFT.ratio = keepSky.ratio;
        RHYTHM_SKY_RISE_MODE.set(keepSky.rise);
        RHYTHM_SKY_SLIDE_COLOR_MODE.set(keepSky.color);
      }
      try { renderer.release(); } catch (_) { /* 何もしない */ }
      RHYTHM_SCROLL.points = keepScroll.points; RHYTHM_SCROLL.back = keepScroll.back; RHYTHM_SCROLL.sufMin = keepScroll.sufMin; RHYTHM_SCROLL.groups = keepScroll.groups; RHYTHM_SCROLL.lerp = keepScroll.lerp;
      RHYTHM_ROAD_WIDTH.reset(); RHYTHM_PROJECTION_CAMERA.reset();
      if (waitingRef.current && onWaiting) onWaiting(false);
    };
  }, [chart, wide, eclipse, camera, skyChart, settings]);
  const light = settings.lightweightMode || settings.effectAmount === 'MINIMAL';
  return (
    <div ref={hostRef} data-rhythm-watch-lane data-rhythm-watch-lane-road data-rhythm-play-area
      data-rhythm-eclipse={eclipse ? '1' : undefined} data-eclipse-move={moving ? '1' : undefined} data-eclipse-view={camera?.hasView ? '1' : undefined} data-eclipse-singular={singular ? '1' : undefined}
      data-rhythm-watch-stars={settings.stageTheme === 'STARS' ? '1' : undefined} data-rhythm-lightweight={settings.lightweightMode ? 'true' : 'false'} data-rhythm-effect={settings.effectAmount}
      data-rhythm-judgment-fx={settings.judgmentFx === true && !light ? '1' : undefined} {...rhythmFxAttrs(settings)}
      className="absolute inset-0" style={{ position: 'absolute', overflow: 'hidden', touchAction: 'none', '--rhythm-note-size-scale': settings.noteSize / 100, '--mh-judgment-line-bottom': lineBottom, filter: settings.effectAmount === 'MINIMAL' ? 'saturate(.78)' : settings.effectAmount === 'LOW' ? 'saturate(.92)' : 'none' }}>
      <div className="pointer-events-none absolute inset-0 grid" style={{ gridTemplateColumns: `repeat(${RHYTHM_LANE_COUNT},minmax(0,1fr))` }}>
        {Array.from({ length: RHYTHM_LANE_COUNT }, (_, lane) => <div key={lane} data-rhythm-lane={lane} data-pressed="false" aria-hidden="true" className="relative border-r border-white/20 bg-slate-900/40" style={{ borderBottom: '3px solid transparent', boxSizing: 'border-box' }} />)}
      </div>
      <div className="pointer-events-none absolute inset-0" aria-hidden="true" data-rhythm-sublane-lines="">{Array.from({ length: RHYTHM_LANE_COUNT }, (_, index) => <i key={index} data-rhythm-sublane-boundary="" />)}</div>
      {rhythmMoonBackdrop(settings) && <RhythmMoonBackdrop looks={singular ? camera.looks : null} />}
      {stageLevel !== 'SIMPLE' && <div data-rhythm-stage={stageLevel} data-stage-tier="0" aria-hidden="true" style={rhythmFxStageStyle(settings)}>{artSrc && <canvas ref={artRef} data-rhythm-stage-art width={artSize} height={artSize} />}</div>}
      {rhythmStageThemeActive(settings) && <RhythmGrandStage settings={settings} />}
      {skyChart && skyPlane && rhythmInRig(rigs, 0, <RhythmSkyStage plane={skyPlane} still={light} />)}
      <RhythmHudCombo hud={hud} settings={settings} assistOn={false} comboPosition={RHYTHM_COMBO_POSITIONS.includes(settings.comboPosition) ? settings.comboPosition : 'CENTER'} isLandscape={wide} comboRef={null} comboRingRef={null} />
      {rhythmInRig(rigs, 0, <div ref={bandRef} data-rhythm-judgment-band aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0, opacity: 0, pointerEvents: 'none', zIndex: 2 }}>
        <i data-rhythm-judgment-core aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 0, background: 'linear-gradient(180deg,rgba(250,232,255,0),rgba(250,232,255,.26),rgba(250,232,255,0))' }} />
        <i data-rhythm-judgment-edge data-edge="top" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, top: 0, height: '1px', background: 'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))' }} />
        <i data-rhythm-judgment-edge data-edge="bottom" aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '1px', background: 'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))' }} />
      </div>)}
      {rhythmInRig(rigs, 1, <div ref={lineRef} data-rhythm-judgment-line style={{ position: 'absolute', left: 0, right: 0, bottom: 'var(--mh-judgment-line-bottom,12%)', height: '3px', background: 'linear-gradient(90deg,#f0abfc,#cffafe,#f0abfc)', boxShadow: light ? 'none' : settings.effectAmount === 'LOW' ? '0 0 8px #67e8f9' : '0 0 18px #67e8f9,0 0 30px #c084fc' }} />)}
      {rhythmInRig(rigs, 1, <canvas ref={noteRef} data-rhythm-note-canvas aria-hidden="true" />)}
      <div data-rhythm-judgment-display className="pointer-events-none absolute z-10 text-center" style={{ ...rhythmJudgeScaleStyle(settings), bottom: 'calc(var(--mh-judgment-line-bottom,12%) + 38px)' }}>
        <RhythmHudJudgment hud={hud} settings={settings} status="" haloKeys={null} timingDisplay="STANDARD" judgmentTextRef={judgeRef} />
      </div>
      <div data-rhythm-hud className={`pointer-events-none absolute z-10 ${wide ? 'left-1.5 top-9' : 'right-1.5 top-9'}`}><RhythmHudLife hud={hud} settings={settings} isLandscape={wide} lifeBoxRef={null} lifeDamageRef={null} /></div>
      <canvas ref={fxRef} className="pointer-events-none absolute inset-0 h-full w-full" />
    </div>
  );
}
// 観戦の画面のチャットの欄(2026-11-15 r1115-189)。外から見ている人は RHYTHM_WATCH.say(wc)で送り、部屋の人と観戦の人のやりとりを見る。
// 待機中のメンバー(部屋の人)が見ているときは、部屋のチャット(RHYTHM_MULTI.sendChat)をそのまま使う。観戦の人の言葉は琥珀色・👁 つき
// 背の低い縦の画面(高さ700未満)か。譜面の場の高さを残すため、チャットの欄を詰める(2026-11-15 r1115-189 ミハリ: 320×568 でライフとコンボが重なった)
const useRhythmWatchShort = (wide) => {
  const [h, setH] = React.useState(() => (typeof window !== 'undefined' ? window.innerHeight : 800));
  React.useEffect(() => { const on = () => setH(window.innerHeight); window.addEventListener('resize', on); on(); return () => window.removeEventListener('resize', on); }, []);
  return !wide && h < 700;
};
function RhythmWatchChat({ member = false, wide = false, short = false }) {
  const mv = useRhythmMultiView();
  const wv = RHYTHM_WATCH.view();
  const list = member ? (mv && Array.isArray(mv.chat) ? mv.chat : []) : (wv && Array.isArray(wv.chat) ? wv.chat : []);
  const selfId = member ? (mv ? mv.selfId : '') : (wv ? wv.wid : '');
  const [text, setText] = React.useState('');
  const [note, setNote] = React.useState('');
  const [stampOpen, setStampOpen] = React.useState(false);
  const listRef = React.useRef(null);
  const lastCid = list.length ? list[list.length - 1].cid : '';
  React.useEffect(() => { const el = listRef.current; if (el) el.scrollTop = el.scrollHeight; }, [lastCid]);
  React.useEffect(() => { if (!note) return undefined; const t = setTimeout(() => setNote(''), 2500); return () => clearTimeout(t); }, [note]);
  const send = (t, stamp = null) => {
    const r = member ? (RHYTHM_MULTI.sendChat(t, stamp) ? 'ok' : 'wait') : RHYTHM_WATCH.say(t, stamp);
    setNote(r === 'wait' ? '続けて送るときは、少し待ってね' : r === 'max' ? `この曲で送れるのは${RHYTHM_WATCH_CHAT_ROUND_MAX}回までです` : '');
    return r === 'ok';
  };
  const submit = () => { if (send(text)) setText(''); };
  return (
    <div data-rhythm-watch-chat className={`mt-1.5 flex shrink-0 flex-col gap-1 rounded-xl border border-slate-700 bg-slate-900/80 p-1.5 ${wide ? 'min-h-0' : ''}`}>
      <ul ref={listRef} data-rhythm-watch-chat-list className={`${wide ? 'max-h-[4.4rem]' : short ? 'max-h-[2.3rem]' : 'max-h-[4.2rem]'} min-h-[1.4rem] overflow-y-auto text-[11px] font-bold leading-snug`}>
        {!list.length && <li className="text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('観戦している人も、ひとことやスタンプを送れます')}</li>}
        {list.map((c) => {
          const mine = c.id === selfId;
          return (
            <li key={c.cid} data-rhythm-watch-chat-line={c.w ? 'watch' : 'room'} className="flex items-center gap-1 py-0.5">
              <b className={`max-w-[45%] shrink-0 truncate ${c.w ? 'text-amber-300' : 'text-cyan-200'}`}>{c.w ? '👁 ' : ''}{c.name}{mine ? '(自分)' : ''}</b>
              {c.sf && MULTI_STAMP.prefs().pic && multiStampFaceSrc(c.sf)
                ? <span data-rhythm-watch-chat-stamp className={`inline-flex min-w-0 items-center gap-1 rounded-lg py-0.5 pl-0.5 pr-1.5 ${c.w ? 'bg-amber-200 text-amber-950' : 'bg-slate-100 text-slate-900'}`}>
                    <img src={multiStampFaceSrc(c.sf)} alt="" draggable={false} decoding="async" className="block h-7 w-7 shrink-0 rounded-md bg-white object-cover" />
                    <span className="min-w-0 break-words">{(multiStampWord(c.sw) || {}).text || c.text}</span>
                  </span>
                : <span className={`min-w-0 break-words rounded-lg px-1.5 py-0.5 ${c.w ? 'bg-amber-200 text-amber-950' : 'bg-slate-100 text-slate-900'}`}>{c.text}</span>}
            </li>
          );
        })}
      </ul>
      {stampOpen && <div data-rhythm-watch-chat-stamps className={`${short ? 'max-h-[6rem]' : 'max-h-[7.5rem]'} overflow-y-auto`}><MultiStampPalette onSend={(x) => send(x.text, { f: x.f, w: x.w })} cols={wide ? 4 : 5} /></div>}
      {/* 背の低い縦の画面では、定型の言葉はスタンプの一覧と一緒に開く(ふだんは、やりとりと入力の欄だけ) */}
      {(short ? stampOpen : !stampOpen) && (
          <div data-rhythm-watch-chat-phrases className="grid shrink-0 grid-cols-4 gap-1">
            {rhythmMultiStampsFor('watch').slice(0, 4).map((t) => (
              <button key={t} type="button" data-rhythm-watch-chat-phrase onClick={() => send(t)}
                className="min-h-[34px] min-w-0 truncate rounded-full border border-white/20 bg-slate-800 px-1 text-[11px] font-black text-white active:scale-95">{t}</button>
            ))}
          </div>
      )}
      {note && <small data-rhythm-watch-chat-wait className="block text-[11px] font-black text-amber-300">{note}</small>}
      <form className="flex shrink-0 gap-1.5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <button type="button" data-rhythm-watch-chat-stamp-toggle aria-pressed={stampOpen} aria-label={short ? (stampOpen ? '定型とスタンプを閉じる' : '定型とスタンプを選ぶ') : stampOpen ? '定型の言葉へ' : 'スタンプを選ぶ'} onClick={() => setStampOpen((x) => !x)}
          className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border px-2 text-[12px] font-black ${stampOpen ? 'border-cyan-300 bg-cyan-600 text-white' : 'border-cyan-300/50 bg-slate-950 text-cyan-100'}`}>{wide ? (stampOpen ? '💬' : '😊') : short ? (stampOpen ? '✕ 閉じる' : '😊 定型・スタンプ') : (stampOpen ? '💬 定型' : '😊 スタンプ')}</button>
        <input data-rhythm-watch-chat-input value={text} maxLength={RHYTHM_MULTI_CHAT_MAX_LENGTH} autoComplete="off" enterKeyHint="send"
          onChange={(e) => setText(e.target.value)} placeholder="ひとこと"
          className="min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950 px-2 text-base font-bold text-white" />
        <button data-rhythm-watch-chat-send type="submit" disabled={!text.trim()} className="min-h-[40px] shrink-0 rounded-xl bg-gradient-to-b from-cyan-500 to-cyan-700 px-3 text-[13px] font-black disabled:opacity-40">送信</button>
      </form>
    </div>
  );
}
// 観戦の表示だけ。演奏・通信・同期待ちの処理は上のまま。
const RHYTHM_WATCH_VIEW_CSS=`[data-rhythm-watch] [data-rhythm-watch-band] { border-bottom:1px solid #554b69; }
[data-rhythm-watch] :is([data-rhythm-watch-close],[data-rhythm-watch-join],[data-rhythm-watch-row],[data-rhythm-watch-chat-stamp-toggle],[data-rhythm-watch-chat-send],[data-rhythm-watch-chat-input]) { min-height:44px; }
[data-rhythm-watch] [data-rhythm-watch-close] { background:#201a31;color:#eee8fa;border:1px solid #685d80;border-radius:4px; }
[data-rhythm-watch] [data-rhythm-watch-join] { background:#166681;border:1px solid #60b9ce;border-radius:4px; }
[data-rhythm-watch] [data-rhythm-watch-message] { max-width:32rem;padding:14px 16px;border-block:1px solid #71608d;background:#171426;border-radius:4px; }
[data-rhythm-watch] [data-rhythm-watch-row][aria-pressed="true"] { border-inline-start-width:3px; }
[data-rhythm-watch] :is([data-rhythm-watch-close],[data-rhythm-watch-join],[data-rhythm-watch-row],[data-rhythm-watch-chat-stamp-toggle],[data-rhythm-watch-chat-send]):focus-visible { outline:2px solid #bcf9ff;outline-offset:-3px; }
/* 背が低い縦でスタンプを開いても、画面に必要な縦幅を譜面・判定の側へ先に残す。
   5人分の順位は切り捨てない。順位の欄の中を送って同じボタンを選べる。 */
[data-rhythm-watch] [data-rhythm-watch-side="short"]:has([data-rhythm-watch-chat-stamps]) { max-height:calc(100% - 205px); }
[data-rhythm-watch] [data-rhythm-watch-side="short"]:has([data-rhythm-watch-chat-stamps]) [data-rhythm-watch-standings] { min-height:0; flex:1 1 auto; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; }
[data-rhythm-watch] [data-rhythm-watch-side="short"]:has([data-rhythm-watch-chat-stamps]) [data-rhythm-watch-chat-stamps] { max-height:clamp(46px, calc(var(--mh-vh) - 470px), 96px); }
`;
function RhythmWatchScreen({ songs = [], resolveIconUrl = null }) {
  const v = useRhythmWatchView();
  const [waiting, setWaiting] = React.useState(false);
  const [roadMode, setRoadMode] = React.useState(false);
  const wide = useRhythmWatchWide();
  const short = useRhythmWatchShort(wide);
  const focusRow = v && v.rows ? v.rows[v.focus] : null;
  // 観戦している曲を、画面と同じ位置で流す(r1115-190)。演奏中の回だけ。終わった・やめたら止めて、本体が元の曲へ戻す
  const audioSong = v && v.phase === 'playing' && v.songId ? songs.find((x) => x.songId === v.songId) : null;
  useRhythmWatchAudio(audioSong && audioSong.bgmTrackId ? audioSong.bgmTrackId : '', v ? v.round : '');
  if (!v) return null;
  // 待機中のメンバーは、演奏が見つかったときだけ出す(見つからないあいだは、ふつうの待合いのまま)
  if (v.quiet && v.phase !== 'playing' && v.phase !== 'ended') return null;
  if (typeof document === 'undefined' || typeof ReactDOM === 'undefined' || !ReactDOM.createPortal) return null;
  const song = songs.find((x) => x.songId === v.songId) || null;
  const songName = song && typeof rhythmSongFullName === 'function' ? rhythmSongFullName(song) : '';
  const playing = v.phase === 'playing' || v.phase === 'ended';
  const rank = playing ? v.people.slice().sort((a, b) => ((v.rows[b.id] ? v.rows[b.id].s : -1) - (v.rows[a.id] ? v.rows[a.id].s : -1))) : [];
  const chartOf = rhythmWatchChartOf(songs, v.songId, (v.people.find((x) => x.id === v.focus) || {}).diff);
  const total = chartOf && Number(chartOf.durationMs) > 0 ? Number(chartOf.durationMs) : (song ? Number(song.playDurationMs) || 0 : 0);
  const lite = !!(focusRow && focusRow.lt);
  const pos = focusRow ? focusRow.p : 0;
  const lifeMax = typeof RHYTHM_LIFE_MAX === 'number' ? RHYTHM_LIFE_MAX : 1000;
  const who = v.people.find((x) => x.id === v.focus);
  const close = () => RHYTHM_WATCH.stop();
  const canJoin = !!(v.joinable && !v.member && RHYTHM_WATCH_JOIN.fn);
  const joinRoom = () => { const fn = RHYTHM_WATCH_JOIN.fn, code = v.code; RHYTHM_WATCH.stop(); if (fn) fn(code); };
  const icon = (x, size) => (
    <span className="block shrink-0 overflow-hidden rounded-full border border-white/40 bg-slate-700" style={{ width: size, height: size }}>
      {x && x.icon && typeof resolveIconUrl === 'function' ? <img src={resolveIconUrl(x.icon)} alt="" draggable={false} className="h-full w-full object-cover" /> : null}
    </span>
  );
  const body = (
    <div data-rhythm-watch data-rhythm-watch-phase={v.phase} className="fixed inset-0 z-[95000] flex flex-col bg-slate-950 text-white" style={{ paddingTop: 'max(var(--mh-sa-top), 6px)', paddingBottom: 'max(var(--mh-sa-bottom), 6px)', paddingLeft: 'var(--mh-sa-left, 0px)', paddingRight: 'var(--mh-sa-right, 0px)' }}>
      {/* コンボの上端は場の高さの割合(14%)で決まるので、場が低い(背の低い縦の画面)とライフ(上から決まった位置)に重なる。観戦の画面だけ、ライフの下より上へ来ないようにする(r1115-189 ミハリ・320×568) */}
      <style>{'@keyframes mhWatchPop{0%{opacity:0;transform:translateY(8px)}15%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}[data-rhythm-watch] [data-combo-pos="AUTO"],[data-rhythm-watch] [data-combo-pos="HUD"]{top:max(14%,64px)}'}</style>
      <style data-rhythm-watch-view-css>{RHYTHM_WATCH_VIEW_CSS}</style>
      <header data-rhythm-watch-band className="flex shrink-0 items-center gap-2 px-3 max-[359px]:gap-1 max-[359px]:px-2">
        <button data-rhythm-watch-close type="button" aria-label="観戦をやめる" onClick={close} className="min-h-[40px] shrink-0 rounded-xl bg-slate-700 px-3 text-[12px] font-black text-slate-100 max-[359px]:px-2 max-[359px]:text-[11px]">観戦をやめる</button>
        {/* 縦横の切り替え(プレイ画面・部屋の見出しと同じ部品。2026-11-15 r1115-190②) */}
        <div data-rhythm-watch-orientation className="shrink-0"><RhythmOrientationButton /></div>
        <div className="min-w-0 flex-1 leading-tight"><b className="block whitespace-nowrap text-[13px] font-black text-amber-300 max-[359px]:text-[11px]">👁 観戦中</b>
          <small className="block truncate text-[11px] font-bold text-slate-300">{songName || (playing ? '' : `部屋 ${v.code}`)}</small></div>
        {canJoin && <button data-rhythm-watch-join type="button" onClick={joinRoom} className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-sky-600 px-3 text-[12px] font-black text-white max-[359px]:px-2 max-[359px]:text-[11px]">この部屋に入る</button>}
      </header>
      {!playing && (
        <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
          <p data-rhythm-watch-message role="status" className="text-[14px] font-black leading-snug text-amber-100" style={JA_WRAP_STYLE}>{jaWrap(rhythmWatchPhaseText(v.phase))}</p>
          {/* 観戦の出口は見出しの左上だけにそろえる(戻る系ボタン統一・2026-11-18 社長決定)。
              待機中の真ん中にも同じボタンがあったのを廃止した */}
        </div>
      )}
      {playing && (
        <div className={`flex min-h-0 flex-1 gap-2 px-3 pb-1 ${wide ? 'flex-row' : 'flex-col'}`}>
          <section data-rhythm-watch-detail className="flex min-h-0 min-w-0 flex-1 flex-col gap-1.5">
            <div data-rhythm-watch-stage className="relative min-h-[120px] flex-1 overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
              {chartOf && !lite && <RhythmWatchLane chart={chartOf} song={song} diffId={(v.people.find((x) => x.id === v.focus) || {}).diff || ''} wide={wide} onWaiting={setWaiting} onMode={setRoadMode} />}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1.5 px-1.5 pt-1">
                {icon(who, 22)}
                <b className="min-w-0 flex-1 truncate text-[11px] font-black text-cyan-200" style={{ textShadow: '0 1px 3px #000' }}>{who ? `${who.name} さん` : ''}{who && who.diff ? ` ・ ${who.diff}` : ''}</b>
                <span data-rhythm-watch-delay className="shrink-0 rounded-full border border-amber-300/60 bg-slate-950/70 px-2 py-0.5 text-[10px] font-black text-amber-200">1.5秒おくれ</span>
              </div>
              {lite && <p data-rhythm-watch-lite className="absolute inset-x-2 top-9 text-center text-[11px] font-black text-amber-200" style={JA_WRAP_STYLE}>{jaWrap('この人の端末が重くなったので、譜面は出さず、数字だけにしています')}</p>}
              {v.noDetail && v.phase === 'playing' && !lite && <p data-rhythm-watch-nodetail className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-xl border border-amber-300/50 bg-slate-950/85 px-3 py-2 text-center text-[12px] font-black text-amber-200" style={JA_WRAP_STYLE}>{jaWrap(v.focusManual ? 'この人の譜面はまだ届いていません。順位と点は見られます' : 'この部屋の譜面は届いていません(アプリの版が古いときなど)。順位と点は見られます')}</p>}
              {waiting && !v.noDetail && v.phase === 'playing' && <p data-rhythm-watch-waiting className="absolute inset-x-2 top-9 text-center text-[12px] font-black text-amber-200" style={{ ...JA_WRAP_STYLE, textShadow: '0 1px 3px #000' }}>{jaWrap('通信を待っています…')}</p>}
            </div>
            <div className="grid grid-cols-6 gap-1">
              {RHYTHM_WATCH_JUDGMENT_VIEW.map((j, i) => (
                <div key={j.id} data-rhythm-watch-count={j.id} className="min-w-0 rounded-lg bg-slate-900/80 px-0.5 py-0.5 text-center">
                  <small className="block whitespace-nowrap text-[7px] font-black tracking-tighter" style={{ color: j.color }}>{j.short}</small>
                  <b className="block text-[13px] font-black tabular-nums">{focusRow && focusRow.k ? focusRow.k[i] : '-'}</b>
                </div>
              ))}
            </div>
            {!roadMode && <div className="flex items-center gap-2 text-[10px] font-black text-slate-300"><span>LIFE</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-800"><div data-rhythm-watch-life className="h-full rounded-full bg-emerald-400" style={{ width: `${focusRow && focusRow.l != null ? Math.max(0, Math.min(100, (focusRow.l / lifeMax) * 100)) : 100}%` }} /></div></div>}
            {v.phase === 'ended' && <p className="text-center text-[12px] font-black text-amber-200">この曲の演奏が終わりました</p>}
          </section>
          <section data-rhythm-watch-side={short ? 'short' : wide ? 'wide' : 'normal'} className={`flex min-w-0 shrink-0 flex-col ${wide ? 'min-h-0 w-[36%]' : ''}`}>
            <div data-rhythm-watch-standings className={wide ? 'min-h-0 flex-1 overflow-y-auto' : ''}>
            <div className="flex items-center gap-2 text-[11px] font-black tabular-nums text-slate-300">
              <span>{rhythmWatchClock(pos)}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800"><div data-rhythm-watch-progress className="h-full rounded-full bg-cyan-400" style={{ width: `${total > 0 ? Math.min(100, (pos / total) * 100) : 0}%` }} /></div>
              <span>{total > 0 ? rhythmWatchClock(total) : ''}</span>
            </div>
            <div className={`mt-1.5 grid gap-1 ${wide ? 'grid-cols-1' : 'grid-cols-2'}`}>
              {rank.map((x, n) => {
                const r = v.rows[x.id];
                const on = x.id === v.focus;
                return (
                  <button key={x.id} type="button" data-rhythm-watch-row={x.id} aria-pressed={on} onClick={() => RHYTHM_WATCH.focus(x.id)}
                    className={`flex min-h-[40px] min-w-0 items-center gap-1.5 rounded-xl border px-1.5 text-left ${on ? 'border-cyan-300 bg-cyan-950' : 'border-slate-700 bg-slate-900'}`}>
                    <b className="w-3 shrink-0 text-center text-[12px] font-black">{n + 1}</b>
                    {icon(x, 22)}
                    <span className="min-w-0 flex-1 leading-tight"><span className="block truncate text-[11px] font-black">{x.name}</span>
                      <span className="block truncate text-[11px] font-black tabular-nums text-slate-200">{r ? r.s.toLocaleString() : '-'}</span></span>
                    <span className="shrink-0 text-right text-[12px] font-black tabular-nums text-amber-300">{r ? r.c : ''}</span>
                  </button>
                );
              })}
            </div>
            {!short && <p className="mt-1 text-[10px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap(`名前を押すと、その人の判定を見られます${v.member ? '。次の曲から、いっしょに遊べます' : canJoin ? '。観戦は見るだけです。遊ぶときは「この部屋に入る」' : ''}`)}</p>}
            </div>
            <RhythmWatchChat member={!!v.member} wide={wide} short={short} />
          </section>
        </div>
      )}
    </div>
  );
  // 画面を回して遊んでいるときは、回した器の中へ出す(保存できない知らせ・新しい版の知らせと同じ出し先)
  const target = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : document.body;
  return ReactDOM.createPortal(body, target);
}
// 演奏中の部屋の一覧(観戦できる部屋)。フリーマッチの窓を開いているあいだだけ受付を聞く。フレンドの部屋は🤝を付けて先に並べる
function RhythmWatchRoomList({ songs = [], friendIds = null, resolveIconUrl = null, onWatch }) {
  const [rooms, setRooms] = React.useState([]);
  React.useEffect(() => RHYTHM_WATCH.listRooms(setRooms), []);
  if (!rooms.length) return null;
  const mine = friendIds instanceof Set ? friendIds : new Set();
  const list = rooms.slice().sort((a, b) => (mine.has(b.hb) - mine.has(a.hb)) || (b.n - a.n));
  return (
    <section data-rhythm-watch-rooms className="rounded-2xl border border-amber-300/50 bg-amber-950/40 px-3 py-2">
      <b className="block text-[11px] font-black text-amber-200">👁 演奏中の部屋(観戦できます)</b>
      {list.map((r) => {
        const song = songs.find((x) => x.songId === r.sg);
        const friend = r.hb && mine.has(r.hb);
        return (
          <div key={r.code} data-rhythm-watch-room={r.code} className="mt-1.5 flex items-center gap-2">
            <span className="block h-[30px] w-[30px] shrink-0 overflow-hidden rounded-full border border-white/40 bg-slate-950">
              {r.hi && typeof resolveIconUrl === 'function' ? <img src={resolveIconUrl(r.hi)} alt="" draggable={false} className="h-full w-full object-cover" /> : null}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <b className="block truncate text-[12px] font-black text-white">{friend ? '🤝 ' : ''}{r.hn ? `${r.hn} さんたち` : `部屋 ${r.code}`}</b>
              <small className="block truncate text-[10px] font-bold text-slate-300">{r.n}人が演奏中{song && typeof rhythmSongFullName === 'function' ? `・${rhythmSongFullName(song)}` : ''}</small>
            </span>
            <button type="button" data-rhythm-watch-open={r.code} onClick={() => onWatch(r.code)} className="min-h-[40px] shrink-0 rounded-xl bg-amber-500 px-3 text-[13px] font-black text-slate-950">観戦</button>
          </div>
        );
      })}
    </section>
  );
}
// 観戦の画面は部屋の画面とは別の層(body)に出す。部屋の画面はそのまま下で動く
// モード選びの静止意匠。この画面以外ではスタイルを挿さない。
const RHYTHM_MODE_SELECT_V2_CSS=`/* モンヒロビートのモード選びのみ。部屋・曲選び・演奏には使わない。 */
[data-rhythm-mode-select].mhms-stage{
  --mode-ink:#f8f3ff;
  --mode-muted:#ccbfdd;
  --mode-edge:#65567e;
  --mode-top:#241942;
  --mode-bottom:#18112d;
  --mode-cyan:#8cf2ff;
  color:var(--mode-ink);
  background:#140a2b;
}
[data-rhythm-mode-select]>.mhms-fx{display:none}
[data-rhythm-mode-select]>header{
  background:#130923!important;
  border-bottom-color:#665581!important;
  box-shadow:inset 0 -2px #2d1b48;
}
[data-rhythm-mode-select]>header .mhms-title{
  background:none;color:var(--mode-ink);filter:none;letter-spacing:.025em;
}
[data-rhythm-mode-select]>header .mhms-title::before{content:none}
[data-rhythm-mode-select]>header small:has(+.mhms-title){color:#aa9ac1!important}
[data-rhythm-mode-select]>header [data-rhythm-back],
[data-rhythm-mode-select]>header [data-rhythm-orientation-toggle]{
  color:#e9e0f6!important;background-color:#231738!important;box-shadow:inset 0 0 0 1px #5f507a,inset 0 -3px #0f0920;
  border-radius:5px;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant]{
  background:#180e30;box-shadow:inset 0 0 0 1px #4b3665;
  border-color:#4b3665;border-radius:10px;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]{
  /* 舞台の奥行きは助手の後ろにだけ。静止した一枚絵のように扱う。 */
  background:
    linear-gradient(147deg,transparent 64%,#101e53 64.3% 65.1%,transparent 65.4%),
    linear-gradient(19deg,transparent 52%,#442156 52.3% 52.8%,transparent 53.2%),
    radial-gradient(ellipse at 53% 48%,#43215e 0%,#271044 47%,#100920 78%);
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]::before{
  content:"";position:absolute;pointer-events:none;inset:0;
  background:repeating-linear-gradient(0deg,transparent 0 27px,#9973c20e 27px 28px);
  border-top:1px solid #52376a;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-glow{display:none}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-float{animation:none!important}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-line]{
  background:#211532!important;
  box-shadow:0 2px 0 #080610, inset 0 1px 0 #60456b!important;border-radius:6px;
}
[data-rhythm-mode-select] .mhms-card:not([data-rhythm-mode-hub]){
  --mode-trim:#65567e;--mode-stamp:#d5c5eb;
  clip-path:none;
  border-radius:6px;
  color:var(--mode-ink)!important;
  background:linear-gradient(180deg,var(--mode-top) 58%,var(--mode-bottom) 58%)!important;
  box-shadow:inset 0 0 0 1px var(--mode-trim),inset 0 2px 0 #fff1,inset 0 -4px #080616,0 2px 0 #0b0617!important;
}
[data-rhythm-mode-select] .mhms-card>span.relative.min-w-0>b{
  color:#f8f3ff!important;font-style:normal;
}
[data-rhythm-mode-select] .mhms-card>span.relative.min-w-0>small{color:var(--mode-muted)!important}
[data-rhythm-mode-select] .mhms-card .mhms-mark,
[data-rhythm-mode-select] .mhms-card:not([data-rhythm-mode-hub])::after{display:none}
[data-rhythm-mode-select] [data-rhythm-mode-solo].mhms-card:not([data-rhythm-mode-hub]){
  --mode-top:#13264e;--mode-bottom:#0b1530;--mode-trim:#83e8fb;--mode-stamp:#b4f6ff;
  box-shadow:inset 0 0 0 1px #a4f1ff,inset 0 0 0 3px #2d5a82,inset 0 -4px #071122,0 1px 8px #2cd9ff2d!important;
}
[data-rhythm-mode-select] [data-rhythm-mode-solo].mhms-card>span.relative.min-w-0>b{color:#f8fdff!important}
[data-rhythm-mode-select] [data-rhythm-multi-free]{--mode-stamp:#eac4ee}
[data-rhythm-mode-select] [data-rhythm-mode-dungeon]{--mode-stamp:#dac8f4}
[data-rhythm-mode-select] [data-rhythm-mode-ranking]{--mode-stamp:#f0dbaa}
[data-rhythm-mode-select] [data-rhythm-mode-private]{--mode-stamp:#c0d9fa}
[data-rhythm-mode-select] [data-rhythm-multi-lobby-count]{
  color:#f7edff!important;background-color:#130e27!important;border-color:#776584!important;
}
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-solo] .mhms-ico,
[data-rhythm-mode-select] .mhms-card[data-rhythm-multi-free] .mhms-ico,
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-private] .mhms-ico,
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-ranking] .mhms-ico{
  position:relative;
  filter:none;
  color:transparent;
  text-shadow:none;
  font-family:sans-serif;
}
[data-rhythm-mode-select] .mhms-card:not([data-rhythm-mode-dungeon]) .mhms-ico::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:var(--mode-stamp);
  -webkit-mask:var(--mode-icon) center/contain no-repeat;
  mask:var(--mode-icon) center/contain no-repeat;
}
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-dungeon] .mhms-ico svg{
  color:var(--mode-stamp);fill:none;filter:none;
}
[data-rhythm-mode-select] [data-rhythm-mode-solo]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%2019V6l15-2v12M4%207l15-2M4%2019c0%201-2%202-3%201s0-3%203-3m15-1c0%201-2%202-3%201s0-3%203-3%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-multi-free]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%208h16l2%209-4%201-3-4H9l-3%204-4-1%202-9ZM7%2010v5m-2-2h4m7-2h.01m2%202h.01%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-private]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M12%206a4%204%200%201%200%204%204l-2%202h-3l-6%206H3v-3l6-6%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-ranking]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M7%204h10v6a5%205%200%200%201-10%200V4ZM7%206H3v2a4%204%200%200%200%204%204m10-6h4v2a4%204%200%200%201-4%204m-5%203v4m-4%201h8%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] :is([data-rhythm-demo-monsters],[data-rhythm-demo-help],[data-rhythm-mode-record],[data-rhythm-mode-buddy],[data-rhythm-mode-options]).mhms-glass{
  background:#211737!important;color:#f0e5f8;
  border-color:#5f4f76;border-radius:6px;box-shadow:inset 0 1px #ffffff19,inset 0 -3px #0c0918,0 2px #080511;
}
[data-rhythm-mode-select] :is([data-rhythm-demo-help],[data-rhythm-mode-record],[data-rhythm-mode-buddy],[data-rhythm-mode-options])>span[aria-hidden]{
  position:relative;color:transparent;
}
[data-rhythm-mode-select] :is([data-rhythm-demo-help],[data-rhythm-mode-record],[data-rhythm-mode-buddy],[data-rhythm-mode-options])>span[aria-hidden]::after{
  content:"";position:absolute;inset:0;pointer-events:none;background:#d4c2eb;
  -webkit-mask:var(--mode-icon) center/contain no-repeat;
  mask:var(--mode-icon) center/contain no-repeat;
}
[data-rhythm-mode-select] [data-rhythm-demo-help]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M12%206c-2-2-5-3-8-2v14c3-1%206%200%208%202%202-2%205-3%208-2V4c-3-1-6%200-8%202Zm0%200v14%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-record]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M6%204h12v16H6V4Zm3%204h6m-6%204h6m-6%204h4%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-buddy]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%2019V5m0%2014h16M7%2015l4-4%203%202%205-6m-3%200h3v3%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-options]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M3%206h18M3%2012h18M3%2018h18M8%204v4m8%202v4m-6%202v4%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] :is(.mhms-card,.mhms-glass):focus-visible,
[data-rhythm-mode-select]>header button:focus-visible{outline:2px solid var(--mode-cyan);outline-offset:-3px}
[data-rhythm-mode-select] :is(.mhms-card,.mhms-glass):active{
  box-shadow:inset 0 1px 0 #090518,inset 0 0 0 1px var(--mode-trim,#83709b)!important;
}
@media(forced-colors:active){
  [data-rhythm-mode-select] .mhms-card,[data-rhythm-mode-select] button.mhms-glass{outline:1px solid ButtonText;outline-offset:-2px}
  [data-rhythm-mode-select] .mhms-ico::before,[data-rhythm-mode-select] button>span[aria-hidden]::after{background:ButtonText;forced-color-adjust:none}
}
@media(prefers-reduced-motion:reduce){[data-rhythm-mode-select] .mhms-in,[data-rhythm-mode-select] .mhms-in-left{animation:none!important}}

[data-rhythm-mode-select] [data-rhythm-mode-private]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M7%2010V7a5%205%200%200%201%2010%200v3m-1%2010H8a3%203%200%200%201-3-3v-4a3%203%200%200%201%203-3h8a3%203%200%200%201%203%203v4a3%203%200%200%201-3%203Zm-4-6v3%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-dungeon]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M5%2021V8a7%207%200%200%201%2014%200v13M3%2021h18M8%2021V8a4%204%200%200%201%208%200v13m-3-7h.01%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-dungeon] .mhms-ico svg{visibility:hidden}
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-dungeon] .mhms-ico::before{
  content:"";position:absolute;inset:0;pointer-events:none;background:var(--mode-stamp);
  -webkit-mask:var(--mode-icon) center/contain no-repeat;
  mask:var(--mode-icon) center/contain no-repeat;
}
[data-rhythm-mode-select] [data-rhythm-demo-monsters-faces]:not(:has(img))>span{
  color:transparent;position:relative;
}
[data-rhythm-mode-select] [data-rhythm-demo-monsters-faces]:not(:has(img))>span::after{
  content:"";position:absolute;inset:0;pointer-events:none;background:#d4c2eb;
  --mask-mon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%2012v7h16v-7l-4-4V4l-4%203-4-3v4l-4%204Zm4%201h.01m8%200h.01m-5%203h2%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E");
  -webkit-mask:var(--mask-mon) center/contain no-repeat;mask:var(--mask-mon) center/contain no-repeat;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-toggles] button{
  color:#eadef4;background:#211733!important;border-color:#615075!important;
  border-radius:5px;box-shadow:inset 0 -2px #0b0816;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-toggles] button[aria-pressed="true"]{
  color:#f1fff9;background:#173137!important;border-color:#74bfba!important;
}
/* 見出しの既存の英字は表示しない。背の比と配置は維持する。 */
[data-rhythm-mode-select]>header small:has(+.mhms-title){visibility:hidden}


/* モード選びV2。ルートカード、みんなの遊び、挑戦、道具の順。 */
[data-rhythm-mode-select] [data-mode-v2-board]{display:flex;flex-direction:column;justify-content:flex-start!important;gap:8px;min-width:0;padding:10px 12px}
[data-rhythm-mode-select] [data-mode-v2-board]>*{margin-block-start:0!important}
[data-rhythm-mode-select] [data-mode-v2-grid]{display:flex!important;flex-direction:column;gap:10px;width:100%;margin:0!important}
[data-rhythm-mode-select] [data-mode-v2-group]{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 8px;
}
[data-rhythm-mode-select] [data-mode-v2-group]>h2{
  grid-column:1/-1;font-size:11px;font-weight:800;color:#c1afd7;letter-spacing:.04em;
  display:flex;align-items:center;gap:8px;line-height:1.2;padding:0 1px;margin:0;
}
[data-rhythm-mode-select] [data-mode-v2-group]>h2::after{content:"";height:1px;background:#4d3b66;flex:1;pointer-events:none}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{
  position:relative;min-height:139px!important;padding:19px!important;justify-content:flex-end!important;
  display:flex!important;align-items:flex-start!important;flex-direction:column!important;
  background:radial-gradient(ellipse at 76% 43%,#203573,#101a3a 47%,#0b1028 80%)!important;
  box-shadow:inset 0 0 0 1px #a4f1ff,inset 0 0 0 3px #2d5a82,inset 0 -4px #071122,0 1px 8px #2cd9ff27!important;
  isolation:isolate;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]::before{
  position:absolute;inset:0;pointer-events:none;content:"";z-index:-1;
  background-image:linear-gradient(90deg,#090e20 1%,#0b1229 26%,#0b122922 69%),var(--mode-hero-art,none);
  background-position:center,right center;background-size:100% 100%,cover;background-repeat:no-repeat;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo] .mhms-ico{display:none}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]>.mode-hero-target{
  position:absolute;right:12px;bottom:12px;color:#bef4ff;pointer-events:none;z-index:2;
  width:28px;height:28px;border:1px solid #79c8de;border-radius:3px;
  background:#07152be8;display:grid;place-items:center;font-size:22px;font-weight:700;line-height:1;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo] .mode-hero-target+span b{
  font-size:clamp(23px,6.4vw,29px)!important;letter-spacing:.03em;line-height:1.18;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo] .mode-hero-target+span small{
  font-size:11px!important;color:#deebff!important;margin-top:4px;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{
  min-height:57px!important;min-width:0!important;
  align-items:center!important;justify-content:flex-start!important;flex-direction:row!important;
  column-gap:7px!important;padding:7px 8px!important;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card.mhdg-one{grid-column:auto!important}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card .mhms-ico{
  width:20px!important;height:22px!important;align-self:center!important;flex:0 0 20px;
  font-size:21px!important;line-height:22px!important;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:14px!important;line-height:1.2!important}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card small{font-size:9px!important;line-height:1.25!important}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{
  min-height:65px!important;overflow:visible;
}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free] .mhms-ico{align-self:flex-start!important;margin-top:2px}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-lobby-count]{
  font-size:9px!important;border:none!important;background:none!important;padding:0!important;
  display:block!important;text-align:left!important;line-height:1.15!important;
}
[data-rhythm-mode-select] [data-mode-v2-group="solo-side"] .mhms-card{
  background:#17112b!important;
  box-shadow:inset 0 0 0 1px #504467,inset 0 -3px #0c091b!important;
}
[data-rhythm-mode-select] [data-mode-v2-dock]{
  border-top:1px solid #56456b;padding-top:7px;margin-top:2px!important;
  gap:0!important;background:none!important;
}
[data-rhythm-mode-select] [data-mode-v2-dock] button.mhms-glass{
  padding:3px 1px!important;
  background:#170f29!important;border:0!important;border-right:1px solid #39294e!important;
  box-shadow:none!important;border-radius:0;
}
[data-rhythm-mode-select] [data-mode-v2-dock] button.mhms-glass:last-child{border-right:none!important}
[data-rhythm-mode-select] [data-rhythm-mode-session]{white-space:normal;min-height:12px}
@media(orientation:portrait){
  [data-rhythm-mode-select] [data-rhythm-mode-assistant]{
    order:2;flex:none!important;
    width:auto!important;min-height:0!important;margin:0 12px 10px;
    display:grid!important;grid-template-columns:78px minmax(0,1fr);
    gap:0;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant]:not(:has([data-rhythm-mode-assistant-art-box])){display:block!important}
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]{min-height:98px!important;max-height:116px}
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-float{
    inset:0 0 30px!important;max-height:65px;overflow:hidden;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] [data-rhythm-mode-assistant-art]{
    width:110%!important;height:auto!important;top:0!important;left:48%!important;transform:translate(-50%,-8%)!important;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles{
    inset:auto 2px 2px 2px;display:flex;flex-direction:column;align-items:stretch;gap:2px;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles>button{
    min-height:26px!important;padding:0 2px!important;font-size:9px;white-space:nowrap;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-line]{
    align-self:center;font-size:11px;margin:5px 6px;padding:6px;line-height:1.45;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-line].mhms-bubble::before{display:none}
}
@media(orientation:landscape){
  [data-rhythm-mode-select] [data-mode-v2-board]{padding:6px 12px;gap:5px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{gap:6px}
  [data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{min-height:97px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:47px!important;padding:5px 9px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:51px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:15px!important}
  [data-rhythm-mode-select] [data-mode-v2-dock]{padding-top:3px}
}

[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{
  --mode-hero-art:url('images/ui/monbee-solo-mode-hero.webp');
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]::before{inset:3px;border-radius:4px}
@media(orientation:portrait){
  [data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{
    min-height:clamp(142px,26dvh,219px)!important;
    justify-content:flex-end!important; padding-bottom:24px!important;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant]{
    grid-template-columns:108px minmax(0,1fr);
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]{
    min-height:clamp(108px,20dvh,170px)!important;max-height:none;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-float{
    inset:0 0 47px!important;max-height:none;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] [data-rhythm-mode-assistant-art]{
    width:126%!important;height:auto!important;transform:translate(-50%,-5%)!important;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles{
    inset:auto 2px 2px 2px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles>button{
    min-height:44px!important;min-width:44px!important;padding:1px 2px!important;white-space:normal;
  }
}
@media(orientation:portrait) and (min-height:730px){
  [data-rhythm-mode-select] [data-mode-v2-board]{gap:10px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{gap:12px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:62px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:70px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:16px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card small{font-size:10px!important}
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-line]{font-size:12px}
}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-lobby-count]{
  padding-right:0!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;
}
[data-rhythm-mode-select] [data-rhythm-mode-session]{
  white-space:nowrap;flex-wrap:wrap;column-gap:6px;row-gap:3px;
}
[data-rhythm-mode-select] [data-rhythm-mode-session]>b{white-space:nowrap}
@media(orientation:landscape){
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles>button{
    min-height:44px!important;min-width:44px!important;
  }
}
/* ソロライブの看板に助手を戻す。絵と操作は同じ板、ソロと助手操作は別々の対象。 */
[data-rhythm-mode-select] [data-mode-v2-body]{overflow-x:hidden;overflow-y:auto}
/* 画面を回している間は、指の向きで送れるかが決まるので、横を hidden にすると縦に送れない(下のメニューが押せなくなる) */
[data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-body]{overflow-x:auto}
[data-rhythm-mode-select] [data-mode-v2-board]{width:100%}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]{
  position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-width:0;
  min-height:clamp(156px,calc(var(--mh-vh) * .29),235px);padding:88px 10px 8px;
}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:124px}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]>[data-rhythm-mode-solo]{
  position:absolute;inset:0;min-height:0!important;width:100%;height:100%;padding:0!important;
}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]>[data-rhythm-mode-solo]::before{
  background-image:linear-gradient(90deg,#090e20 2%,#0b1229 32%,#0b122918 74%),var(--mode-hero-art,none);
}
[data-rhythm-mode-select] [data-mode-v2-hero-copy]{
  position:absolute;left:15px;top:17px;max-width:calc(100% - 110px);z-index:1;
}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:58px}
[data-rhythm-mode-select] [data-mode-v2-hero-copy] b{font-size:clamp(20px,5.7vw,30px);letter-spacing:.025em}
[data-rhythm-mode-select] [data-mode-v2-hero-copy] small{color:#e2ebff;margin-top:3px;font-size:11px}
/* 立ち絵がよける幅を字の幅にする(rhythmModeHeroFit) */
[data-rhythm-mode-select] [data-mode-v2-hero-copy]>*{width:fit-content;max-width:100%}
[data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target{right:9px;top:9px;bottom:auto}
/* 助手は今の画面と同じ全身絵(立ち絵)を、ソロライブの絵の右に立たせる(社長 12/19)。足元は下の吹き出しの後ろへ */
[data-rhythm-mode-select] [data-mode-v2-hero-stand]{
  position:absolute;right:6%;bottom:0;top:8px;height:calc(100% - 8px);width:auto;max-width:56%;
  object-fit:contain;object-position:right bottom;pointer-events:none;
  filter:drop-shadow(0 6px 10px #04061acc);
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot]{
  position:relative;z-index:2;display:flex;align-items:flex-end;gap:6px;min-width:0;pointer-events:none;
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{
  min-width:0;flex:1;margin:0;border:1px solid #5e527d;border-inline-start:2px solid var(--mode-assist-accent);
  padding:5px 6px;background:#13152aeF!important;line-height:1.35;font-size:11px;
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]>b{margin-inline-end:5px}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-toggles]{
  margin-left:auto;gap:3px;flex-shrink:0;pointer-events:auto;
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-toggles]>button{
  min-height:44px;min-width:44px;padding:1px 4px;white-space:nowrap;
}
[data-rhythm-mode-select] [data-mode-v2-hero-visitors]{
  position:absolute;top:5px;left:12px;z-index:3;display:flex;align-items:center;gap:3px;
}
[data-rhythm-mode-select] [data-mode-v2-hero-visitors] [role="button"]{
  min-height:44px;min-width:44px;display:grid;place-items:center;
}
[data-rhythm-mode-select] [data-mode-v2-hero-visitors] [data-rhythm-beat-visitors]{gap:2px}
[data-rhythm-mode-select] > header button[data-rhythm-multi-quick-run]{min-height:44px;white-space:normal;overflow-wrap:anywhere}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card small{font-size:10px!important}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-lobby-count]{white-space:normal;font-size:10px!important}
/* フリーマッチの札の「モンヒロビートにいる人」(2026-12-20)。札の幅いっぱいの行で、顔 + 白い名前の札。名前は切らず、入らなければ札の中で折る */
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card[data-rhythm-multi-free]:has([data-rhythm-free-people]),
[data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card[data-rhythm-multi-free]:has([data-rhythm-free-people]){flex-wrap:wrap!important;align-content:flex-start;row-gap:6px!important;padding-bottom:10px!important}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card[data-rhythm-multi-free] > [data-rhythm-free-people]{flex:1 0 100%!important;width:100%!important;order:9}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-people] [data-rhythm-free-people-head]{font-size:10px!important;line-height:1.2!important;color:#cac1dd!important;white-space:nowrap}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person],
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person-more]{background:#0f0b1f;color:#fff}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person-more]{border-color:#75688c;color:#f2edff}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person] [data-rhythm-beat-visitor-name]{
  font-size:11px!important;line-height:13px!important;color:#fff!important;font-style:normal;
  white-space:normal!important;overflow-wrap:anywhere;word-break:normal;overflow:visible;text-overflow:clip;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{overflow-wrap:normal}
[data-rhythm-mode-select] [data-mode-v2-dock]>button{min-width:44px}
@media (orientation:portrait) and (min-height:730px){
  [data-mh-view-rotation="false"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]{min-height:clamp(250px,calc(var(--mh-vh) - 460px),352px)}
}
@media (orientation:portrait) and (max-height:660px){
  [data-rhythm-mode-select] [data-mode-v2-board]{padding:6px 8px;gap:5px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{gap:6px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{min-height:144px;padding-top:84px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:114px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:52px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:61px!important}
}
/* 画面そのものの横向きと、アプリ内で回した横向き。どちらも下のナビまで見える二列。 */
@media (orientation:landscape){
  [data-rhythm-mode-select] [data-mode-v2-body]{container-type:inline-size}
  [data-rhythm-mode-select] [data-mode-v2-board]{min-height:100%;padding:6px 12px calc(6px + var(--mh-sa-bottom,0px));gap:5px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.06fr);grid-template-areas:"solo multi" "solo challenge";gap:5px 10px}
  [data-rhythm-mode-select] [data-mode-v2-grid]:has(>[data-rhythm-mode-hub]){grid-template-areas:"hub hub" "solo multi" "solo challenge"}
  [data-rhythm-mode-select] [data-mode-v2-grid]>[data-rhythm-mode-hub]{grid-area:hub}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{grid-area:solo;min-height:149px;padding-top:87px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:112px}
  [data-rhythm-mode-select] [data-mode-v2-group]{align-content:start;grid-auto-rows:max-content;gap:4px 8px}
  [data-rhythm-mode-select] [data-mode-v2-group="multi"]{grid-area:multi}
  [data-rhythm-mode-select] [data-mode-v2-group="solo-side"]{grid-area:challenge}
  [data-rhythm-mode-select] [data-mode-v2-hero-copy] b{font-size:clamp(20px,3vw,27px)}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:52px!important;padding-block:4px!important;flex-wrap:nowrap!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:58px!important}
  [data-rhythm-mode-select] [data-mode-v2-dock]{padding-top:2px;margin-block-start:auto!important}
  [data-rhythm-mode-select] [data-mode-v2-dock]>button{min-height:44px}
}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-body]{container-type:inline-size}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-board]{min-height:100%;padding:6px 12px calc(6px + var(--mh-sa-bottom,0px));gap:5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.06fr);grid-template-areas:"solo multi" "solo challenge";gap:5px 10px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]:has(>[data-rhythm-mode-hub]){grid-template-areas:"hub hub" "solo multi" "solo challenge"}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]>[data-rhythm-mode-hub]{grid-area:hub}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]{grid-area:solo;min-height:149px;padding-top:87px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:112px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group]{align-content:start;grid-auto-rows:max-content;gap:4px 8px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group="multi"]{grid-area:multi}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group="solo-side"]{grid-area:challenge}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-copy] b{font-size:clamp(20px,3vw,27px)}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:52px!important;padding-block:4px!important;flex-wrap:nowrap!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:58px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-dock]{padding-top:2px;margin-block-start:auto!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-dock]>button{min-height:44px}
@media (orientation:landscape) and (max-width:660px){
  [data-rhythm-mode-select] [data-mode-v2-board]{padding:4px 8px calc(4px + var(--mh-sa-bottom,0px));gap:3px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{padding:78px 7px 5px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:95px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:49px}
  [data-rhythm-mode-select] [data-mode-v2-group]{gap:3px 6px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:48px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:56px!important}
  [data-rhythm-mode-select] [data-mode-v2-grid]{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);column-gap:6px}
  [data-rhythm-mode-select] [data-mode-v2-hero-copy]{left:10px;max-width:calc(100% - 82px)}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] b{font-size:22px!important;line-height:1.12}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] small{margin-top:2px;line-height:1.14}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target{width:21px;height:21px;right:5px}
  [data-rhythm-mode-select] [data-mode-v2-hero-foot]{display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch;gap:3px}
  [data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{align-self:stretch;font-size:10px;padding:3px 5px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{column-gap:4px!important;padding-inline:5px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:13px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card .mhms-ico{width:16px!important;flex-basis:16px!important}
}
@container (max-width:660px){
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-board]{padding:4px 8px calc(4px + var(--mh-sa-bottom,0px));gap:3px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]{padding:78px 7px 5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:95px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:49px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group]{gap:3px 6px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:48px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:56px!important}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{padding:78px 7px 5px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:95px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:49px}
  [data-rhythm-mode-select] [data-mode-v2-group]{gap:3px 6px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:48px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:56px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);column-gap:6px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-copy]{left:10px;max-width:calc(100% - 82px)}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] b{font-size:22px!important;line-height:1.12}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] small{margin-top:2px;line-height:1.14}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target{width:21px;height:21px;right:5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-foot]{display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch;gap:3px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{align-self:stretch;font-size:10px;padding:3px 5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{column-gap:4px!important;padding-inline:5px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:13px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card .mhms-ico{width:16px!important;flex-basis:16px!important}
}
@media (orientation:landscape){
  [data-rhythm-mode-select]>header small:has(+.mhms-title){display:none}
}
/* 狭い横画面(と回した縦画面)では、一言の右端が立ち絵の髪・首にかかる(667×375・2026-12-21 rhythm-multi-layout-check)。
   一言の右に間をあけて、立ち絵の手前で止める(切り替えのボタンは今の位置のまま) */
@media (orientation:landscape) and (max-width:700px){
  [data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{margin-inline-end:18px}
}
@container (max-width:700px){
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{margin-inline-end:18px}
}
[data-mh-view-rotation="true"] [data-rhythm-mode-select]>header small:has(+.mhms-title){display:none}
/* 演奏帰りの会話はモード選びの横だけ、右のボタンと下のナビを覆わない。 */
@media (orientation:landscape){
  .fixed[data-assistant-peer-place="beat-top"]{
    justify-content:flex-start;padding-left:calc(12px + var(--mh-sa-left,0px));bottom:calc(70px + var(--mh-sa-bottom,0px))!important;
  }
  .fixed[data-assistant-peer-place="beat-top"]>div{width:min(340px,40%);min-width:0}
  .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk]{padding:5px 6px;border-radius:9px}
  .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk] [data-assistant-peer-line]{font-size:12px;line-height:1.35;margin-top:2px}
  .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk] [data-assistant-peer-face]>div{width:34px!important;height:34px!important}
  .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk] [data-assistant-peer-close]{min-width:44px;min-height:44px}
}
  [data-mh-view-rotation="true"] .fixed[data-assistant-peer-place="beat-top"]{
    justify-content:flex-start;padding-left:calc(12px + var(--mh-sa-left,0px));bottom:calc(70px + var(--mh-sa-bottom,0px))!important;
  }
  [data-mh-view-rotation="true"] .fixed[data-assistant-peer-place="beat-top"]>div{width:min(340px,40%);min-width:0}
  [data-mh-view-rotation="true"] .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk]{padding:5px 6px;border-radius:9px}
  [data-mh-view-rotation="true"] .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk] [data-assistant-peer-line]{font-size:12px;line-height:1.35;margin-top:2px}
  [data-mh-view-rotation="true"] .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk] [data-assistant-peer-face]>div{width:34px!important;height:34px!important}
  [data-mh-view-rotation="true"] .fixed[data-assistant-peer-place="beat-top"] [data-assistant-peer-talk] [data-assistant-peer-close]{min-width:44px;min-height:44px}

/* 縦(ゲーム内の横を除く): ソロライブの板は固定の高さで取らず、画面の残りの高さに合わせて伸び縮みする。
   見出し・みんなで遊ぶ・挑戦と順位・セッションの行・下の5つの段が、スクロールなしで1画面に収まるように(社長 12/19 14:23 iPhone の実機)。
   全身絵は板の中で縮む。残りが下限より狭い端末だけ、本文を送れる */
@media (orientation:portrait){
  /* 縦向き(画面を回していないとき)。body:not(:has(…)) と書くと、Chrome は BODY の中が変わるたびに全体を調べ直す印を付け、演奏画面に移っても残る
     (判定の文字が出る・消えるたびに、縦向きだけ画面全体の見た目を計算し直していた。2026-12-22)。先祖に回した枠が無いことを、この要素の側で見る */
  body [data-rhythm-mode-select]:not([data-mh-view-rotation="true"] *) [data-mode-v2-board]{flex:1 0 auto}
  body [data-rhythm-mode-select]:not([data-mh-view-rotation="true"] *) [data-mode-v2-grid]{flex:1 1 auto;min-height:0}
  body [data-rhythm-mode-select]:not([data-mh-view-rotation="true"] *) [data-mode-v2-solo-stage]{flex:1 1 0;min-height:148px;max-height:360px}
  body [data-rhythm-mode-select]:not([data-mh-view-rotation="true"] *) [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){min-height:172px}
}

/* 入口刷新: 土台の画像と全身絵を分離し、操作/顔/字を重ねない。 */
[data-rhythm-mode-select].mhbr-refit{--beat-ink:#fff5dc;background:#171a2c;color:var(--beat-ink)}
[data-rhythm-mode-select].mhbr-refit>header{background:#191d31!important;border-bottom-color:#564b5c!important;box-shadow:none}
/* 題字の上の空きは、モンヒロバトルの頭と同じくらいに(2026-12-22 社長)。「モード選び」は題字の横に置き、そのぶんを上の余白へ回す */
[data-rhythm-mode-select].mhbr-refit>header{padding-top:calc(12px + var(--mh-sa-top))!important;padding-bottom:6px}
.mhbr-refit .mhbr-title-row{display:flex;align-items:baseline;gap:8px;min-width:0}
.mhbr-refit .mhbr-title-row>.mhms-title{flex:0 1 auto;min-width:0}
.mhbr-refit .mhbr-subtitle{flex:none;color:#cabddd;font-size:11px;font-weight:700;line-height:1.2;white-space:nowrap}
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-solo-stage],
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){
  /* 上の縦画面の決まり(flex:1 1 0・min-height)のほうが強く、小さい縦で「ソロライブ」の字の段が切れて消えた */
  position:relative;padding:0;min-height:0!important;max-height:none!important;display:flex;flex:0 0 auto!important;justify-content:flex-start;gap:5px
}
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-solo-stage]>[data-rhythm-mode-solo]{
  position:relative;inset:auto;width:100%;height:auto;min-height:0!important;display:block!important;
  padding:0!important;overflow:hidden;border:2px solid #cdb384;border-radius:14px;
  color:#171a2c!important;background:#eadaae!important;box-shadow:0 3px 0 #604d36!important;
  /* iPhone の Safari は、block の button でも align-items を中身に使う。上の古い決まり(左寄せ・縦並び)が残っていて、絵と「ソロライブ」が札の左半分に縮んだ(2026-12-23 社長の実機。Chromium では出ない) */
  align-items:stretch!important
}
[data-rhythm-mode-select].mhbr-refit [data-rhythm-mode-solo]::before{content:none}
.mhbr-refit .mhbr-stage{position:relative;display:block;width:100%;height:clamp(130px,27dvh,239px);overflow:hidden;background:#191729}
.mhbr-refit .mhbr-scene{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:61% center}
[data-rhythm-mode-select].mhbr-refit .mhbr-stage>[data-mode-v2-hero-stand]{
  position:absolute;inset:auto auto 2% 4%;width:38%;max-width:none;height:95%;
  object-fit:contain;object-position:center bottom;filter:drop-shadow(0 3px 2px #17131b7f)
}
.mhbr-refit .mhbr-guest{
  position:absolute;left:35%;bottom:3%;width:27%;height:52%;object-fit:contain;object-position:center bottom;
  filter:drop-shadow(0 2px 1px #1b14247f);pointer-events:none
}
.mhbr-refit .mhbr-name{
  position:absolute;left:6px;top:6px;color:#fff1d5;background:#252033;border:1px solid #8d7992;
  border-radius:5px;padding:3px 4px;font-size:10px;font-weight:800;letter-spacing:.02em;line-height:1.15
}
.mhbr-refit .mhbr-entry-line{display:flex;align-items:center;min-height:62px;padding:6px 11px;gap:9px;text-align:left}
[data-rhythm-mode-select].mhbr-refit .mhbr-entry-line>[data-mode-v2-hero-copy]{
  display:block;position:static;min-width:0;max-width:none;color:#1b2035;font-weight:850
}
[data-rhythm-mode-select].mhbr-refit .mhbr-entry-line>[data-mode-v2-hero-copy] b{font-size:clamp(18px,6vw,29px);line-height:1.12;letter-spacing:.02em}
[data-rhythm-mode-select].mhbr-refit .mhbr-entry-line>[data-mode-v2-hero-copy] small{font-size:11px;color:#4b3c32;margin-top:4px;line-height:1.2}
.mhbr-refit .mhbr-entry-arrow{margin-left:auto;flex:none;font-size:24px;line-height:1;color:#413044}
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-hero-visitors]{position:static;left:auto;top:auto;padding:0 3px}
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-hero-foot]{display:flex;align-items:flex-end;flex-wrap:wrap;padding:0 2px;gap:4px}
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{margin-inline-end:0}
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-group] .mhms-card:not([data-rhythm-mode-hub]){
  border-radius:10px;background:#292a43!important;
  box-shadow:inset 0 0 0 1px #5c5270,inset 0 -3px #1b1a2c!important
}
[data-rhythm-mode-select].mhbr-refit [data-mode-v2-group="solo-side"] .mhms-card:not([data-rhythm-mode-hub]){
  background:#343041!important;box-shadow:inset 0 0 0 1px #6a5a69,inset 0 -3px #241f30!important
}
@media(max-width:355px){.mhbr-refit .mhbr-name{left:auto;right:6px}} /* 小さい縦では名札が助手の髪にかかる */
@media(orientation:landscape){
 /* 助手の一言と立ち絵・コメントの切り替えまで、下の共通メニューの上に収める */
 .mhbr-refit .mhbr-stage{height:clamp(76px,26dvh,145px)}
 .mhbr-refit .mhbr-entry-line{min-height:44px;padding-block:3px}
 [data-rhythm-mode-select].mhbr-refit .mhbr-entry-line>[data-mode-v2-hero-copy] b{font-size:20px}
 [data-rhythm-mode-select].mhbr-refit .mhbr-entry-line>[data-mode-v2-hero-copy] small{margin-top:1px}
}
[data-mh-view-rotation="true"] .mhbr-refit .mhbr-stage{height:clamp(76px,calc(var(--mh-vh,390px) * .26),143px)}
[data-mh-view-rotation="true"] .mhbr-refit .mhbr-entry-line{min-height:44px;padding-block:3px}
[data-mh-view-rotation="true"] [data-rhythm-mode-select].mhbr-refit .mhbr-entry-line>[data-mode-v2-hero-copy] b{font-size:20px}
[data-mh-view-rotation="true"] [data-rhythm-mode-select].mhbr-refit .mhbr-entry-line>[data-mode-v2-hero-copy] small{margin-top:1px}
`;
function RhythmMultiScreen(props) {
  return (<><RhythmMultiScreenBody {...props} /><RhythmWatchScreen songs={props.songs} resolveIconUrl={props.resolveIconUrl} /></>);
}
function RhythmMultiScreenBody({ profile, songs, difficultiesOf, difficultyList, bestRecords, resolveIconUrl, quickRunInfo = null, onRestartQuickRun = null, onResumeQuickRun = null, onPreviewSong = null, onUserGesture = null, multiLook = 'LIGHT', onChangeMultiLook = null, multiLiveBoard = true, onChangeMultiLiveBoard = null, multiMemberBubble = true, onBack, onStartPlay, modeSelect = null, onRoomEntered = null, rankingSupport = null, masuMons = [], masuPicker = null, buddyTickets = 0, onUseBuddyTicket = null, onRefundBuddyTicket = null, onBuddySaveFailed = null, onOpenMasuBeat = null, onStepAway = null, sessionAssistants = [], guideAssistantId = '', onOpenOptions = null, onCloseOptions = null }) {
  const selectLayout = useRhythmMultiSelectLayout();
  const view = useRhythmMultiView();
  // 助手が選ぶ曲を「無料+持っている曲」にするため、持っている曲を先に読んでおく(2026-11-13。マルチで何かを止めるわけではない)
  useRhythmOwnedSongs();
  // 観戦(2026-11-11): 誘われて入ったら演奏中だった人は、待機のあいだ、その演奏を見られる。入った直後と演奏中の部屋で、静かに「見ています」を送る
  // (演奏が見つからなければ何も出さない)。自分が演奏に入るときは止める。外から見ていた人が部屋へ入ったら、外からの観戦はやめる
  React.useEffect(() => {
    if (!view) { const w0 = RHYTHM_WATCH.view(); if (w0 && w0.member) RHYTHM_WATCH.stop(); return; }
    const w = RHYTHM_WATCH.view();
    if (w && !w.member) { RHYTHM_WATCH.stop(); }
    const playingMe = view.room.phase === 'playing' && (view.room.participants || []).includes(view.selfId);
    if (playingMe) { if (RHYTHM_WATCH.view()) RHYTHM_WATCH.stop(); return; }
    const w2 = RHYTHM_WATCH.view();
    if (!w2 || w2.code !== view.code || (w2.phase === 'ended' && view.room.phase === 'playing')) RHYTHM_WATCH.start(view.code, { member: true, quiet: true });
  }, [view && view.code, view && view.room.phase, view && view.room.round]);
  React.useEffect(() => () => { RHYTHM_WATCH.stop(); }, []);
  const [watchAllowUi, setWatchAllowUi] = React.useState(() => RHYTHM_MULTI.watchAllowed());
  // 保存の読み込みが済んだら、つまみの表示を保存に合わせる(読み込みは部屋に入るまで遅れるので)
  React.useEffect(() => { let alive = true; Promise.resolve(RHYTHM_MULTI.loadWatchAllow()).then((v) => { if (alive && typeof v === 'boolean') setWatchAllowUi(v); }); return () => { alive = false; }; }, []);
  const toggleWatchAllow = () => { const next = !watchAllowUi; RHYTHM_MULTI.setWatchAllow(next); setWatchAllowUi(next); };
  useModeSelectStageCss();
  const difficultyIds = difficultyList.map((d) => d.id);
  const songIds = songs.map((song) => song.songId);
  React.useEffect(() => {
    const lengths = {};
    songs.forEach((song) => { const ms = Number(song.playDurationMs); if (ms > 0) lengths[song.songId] = ms; });
    RHYTHM_MULTI.setCatalog(songIds, lengths);
  }, [songIds.join(',')]);
  const [codeInput, setCodeInput] = React.useState('');
  const [beatRankOpen, setBeatRankOpen] = React.useState(false); // モードえらびの上のビートランクを押した先(ごほうびの一覧)
  const [message, setMessage] = React.useState('');
  const [searching, setSearching] = React.useState(null);
  const [countdown, setCountdown] = React.useState(null);
  // 曲が始まる(カウントダウン)ときは、部屋の上に開いたオプションを閉じる(2026-11-07 社長「マルチでもオプションボタン」)
  React.useEffect(() => { if (countdown && onCloseOptions) onCloseOptions(); }, [!!countdown]);
  const [copied, setCopied] = React.useState(false);
  const [chatOpen, setChatOpen] = React.useState(false);
  // 未読の数(チャットを閉じているあいだに届いた、ほかの人の発言)。開いたら既読にする
  const [chatSeenAt, setChatSeenAt] = React.useState(() => Date.now());
  const chatList = view && view.chat ? view.chat : [];
  const lastChatAt = chatList.length ? chatList[chatList.length - 1].at || 0 : 0;
  React.useEffect(() => { if (chatOpen) setChatSeenAt(Math.max(Date.now(), lastChatAt)); }, [chatOpen, lastChatAt]);
  const chatUnread = chatOpen ? 0 : chatList.filter((c) => c.id !== (view && view.selfId) && (c.at || 0) > chatSeenAt).length;
  // 吹き出しは時間が来たら消す。新しい発言が来るたびに、消す時刻で1回だけ描き直す
  const [, setBubbleTick] = React.useState(0);
  React.useEffect(() => {
    if (!lastChatAt) return undefined;
    const wait = lastChatAt + RHYTHM_MULTI_CHAT_BUBBLE_MS - Date.now();
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setBubbleTick((n) => n + 1), wait + 50);
    return () => clearTimeout(timer);
  }, [lastChatAt]);
  const chatBubbleOf = (id) => {
    const now = Date.now();
    for (let k = chatList.length - 1; k >= 0; k--) {
      const c = chatList[k];
      if (now - (c.at || 0) > RHYTHM_MULTI_CHAT_BUBBLE_MS) return '';
      // スタンプは { text, sf, sw } で渡す(吹き出しが絵で出す)
      if (c.id === id) return c.sf ? { text: c.text, sf: c.sf, sw: c.sw } : c.text;
    }
    return '';
  };
  // メンバー札の上の吹き出しは、設定「部屋のメンバーの吹き出しを出す」が切なら出さない(2026-11-23 r1119-135)。チャットの欄(chatList)はそのまま
  const cardBubbleOf = (id) => (multiMemberBubble ? chatBubbleOf(id) : '');
  const say = useRhythmMultiSay(chatList, !!(multiMemberBubble && homeRefreshOn() && view && view.room && view.room.phase === 'select'));
  const [statsOpen, setStatsOpen] = React.useState(false);
  const [memberSheetId, setMemberSheetId] = React.useState('');
  const [rankingOpen, setRankingOpen] = React.useState(false);
  // モードえらびの「プライベートルーム」の入室シートと、「ランキング」(全国/マスモン)の重ね画面(2026-10-07)
  const [privateOpen, setPrivateOpen] = React.useState(false);
  // フリーマッチのシート(部屋を作る/部屋に入る/おまかせ・2026-11-07)。freeList … 部屋の一覧を出しているか
  const [freeOpen, setFreeOpen] = React.useState(false);
  const [freeList, setFreeList] = React.useState(false);
  const [rankHubOpen, setRankHubOpen] = React.useState(false);
  const [rankHubTab, setRankHubTab] = React.useState('national');
  const [recordOpen, setRecordOpen] = React.useState(false);
  // マスモンを呼ぶ(docs/spec/RHYTHM_BUDDY.md)。'' / 'pick'(部屋へ呼ぶ選択の画面)
  const [buddySheet, setBuddySheet] = React.useState('');
  const buddySongKey = songs.map((song) => song.songId).join(',');
  // モードえらびに出す、今日の無料のセッション残り回数(2026-10-07・ユーザー指示「この画面で無料セッション分と券の枚数を見れるように」)
  const buddyStoreState = useRhythmBuddyState();
  const buddyDayKey = useRhythmBuddyDayKey();
  // 「マスモンを呼べるようになった」の一度きりの案内(新しい保存キー。既存のキーは触らない)
  const [buddyIntroSeen, setBuddyIntroSeen] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    (async () => { try { const seen = await storeGet(RHYTHM_BUDDY_SEEN_KEY, false); if (alive) setBuddyIntroSeen(seen === true); } catch (_) { /* 読めなければ出さない */ } })();
    return () => { alive = false; };
  }, []);
  const closeBuddyIntro = (open) => {
    setBuddyIntroSeen(true);
    void storeSet(RHYTHM_BUDDY_SEEN_KEY, true).catch(() => {});
    if (open && onOpenMasuBeat) onOpenMasuBeat();
  };
  // 「マスモンランキングができた」の一度きりの案内と、「マスモンに話しかけてみよう」の一度きりの案内(新しい保存キー)。
  // 読めなければ出さない。先に「マスモンを呼べるようになった」案内を出し、それを閉じてから出す(2枚が重ならない)
  const [rankIntroSeen, setRankIntroSeen] = React.useState(true);
  const [talkTipSeen, setTalkTipSeen] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try { const seen = await storeGet(RHYTHM_BUDDY_RANK_SEEN_KEY, false); if (alive) setRankIntroSeen(seen === true); } catch (_) { /* 出さない */ }
      try { const seen = await storeGet(RHYTHM_BUDDY_TALK_SEEN_KEY, false); if (alive) setTalkTipSeen(seen === true); } catch (_) { /* 出さない */ }
    })();
    return () => { alive = false; };
  }, []);
  const closeRankIntro = (open) => {
    setRankIntroSeen(true);
    void storeSet(RHYTHM_BUDDY_RANK_SEEN_KEY, true).catch(() => {});
    if (open) openRankHub('buddy');
  };
  const closeTalkTip = () => { setTalkTipSeen(true); void storeSet(RHYTHM_BUDDY_TALK_SEEN_KEY, true).catch(() => {}); };
  // 払ったものは、呼んだ1回ごとの控え(mh_rhythm_buddy_v1 の calls)で数える(2026-10-09・ユーザー指示「1曲も始まらなければ返す」)。
  //   人が来て席をゆずった … いままでどおり返す(cpuBrain.refund)
  //   部屋を出た(呼んだ人が抜けた・部屋が解散した) … 1曲も始まっていなければ返す(cpuBrain.ended)。1曲始まったら使った扱い(cpuBrain.started)
  //   アプリを閉じて残った控え … 次にモンヒロビートを開いたとき一度だけ返す(rhythmBuddySettleLeftoversOnce)
  //   端末に書けなかったら 'save' が返る。何も動いていないので、画面の上の赤い知らせ(60-app.jsx)で伝える
  const buddySaveNg = (text) => { if (onBuddySaveFailed) onBuddySaveFailed(text); };
  const refundBuddy = (masuId, callId) => {
    void rhythmBuddySettle(callId, 'bump', onRefundBuddyTicket).then((paid) => {
      setBuddyBumped(paid === 'save' ? 'unsaved' : 'back');
      if (paid === 'save') buddySaveNg(RHYTHM_BUDDY_REFUND_NG_TEXT);
    });
  };
  const endBuddy = (masuId, callId) => {
    RHYTHM_BUDDY_USED_NOTE.clear();
    void rhythmBuddySettle(callId, 'end', onRefundBuddyTicket).then((paid) => { if (paid === 'save') buddySaveNg(RHYTHM_BUDDY_REFUND_NG_TEXT); else RHYTHM_BUDDY_REFUND_NOTE.add(paid); });
  };
  const startBuddy = (masuId, callId) => { void RHYTHM_BUDDY_STORE.update((st) => rhythmBuddyMarkStarted(st, callId)); };
  const [buddyBumped, setBuddyBumped] = React.useState(''); // '' / 'back'(返した)/ 'unsaved'(まだ返せていない)
  // 寝ている助手に断られたとき、呼ぶシートに出す一言 { id, line, at }
  const [buddyRefused, setBuddyRefused] = React.useState(null);
  React.useEffect(() => { RHYTHM_MULTI.setCpuBrain({ ...rhythmAssistSessionWrapBrain(rhythmBuddyMakeBrain(songs), songs), refund: refundBuddy, ended: endBuddy, started: startBuddy }); }, [buddySongKey]);
  React.useEffect(() => { void rhythmBuddySettleLeftoversOnce(onRefundBuddyTicket); }, []);
  const buddyRefundNote = useRhythmBuddyRefundNote();
  const buddyUsedNote = useRhythmBuddyUsedNote(buddyTickets);
  const buddyUsedLayer = buddyUsedNote ? <div data-rhythm-buddy-used role="status" className="pointer-events-none absolute inset-x-3 top-3 z-[86000] mx-auto max-w-sm landscape:ml-[170px] landscape:mr-auto landscape:w-fit rounded-xl border border-lime-300/60 bg-slate-950 px-3 py-2 text-center text-[13px] font-black leading-snug text-lime-100" style={{ marginTop: 'var(--mh-sa-top)' }}>{buddyUsedNote}</div> : null;
  // 呼ぶ: 先に今日の無料ぶん、なければセッション券を1枚使ってから部屋へ入れる。払ったのと同時に控えを残す
  const callBuddy = async (masu) => {
    if (!masu || !RHYTHM_MULTI.canSummon()) { setBuddySheet(''); return; }
    const day = rhythmBuddyDayKey(Date.now());
    const call = { id: rhythmBuddyCallId(), masuId: masu.id, at: Date.now(), load: RHYTHM_BUDDY_LOAD_ID };
    const paid = await rhythmBuddyPay(call, day, onUseBuddyTicket);
    if (paid === 'save') { buddySaveNg(RHYTHM_BUDDY_PAY_NG_TEXT); return 'save'; }
    if (!paid) return;
    setBuddyBumped('');
    const mon = RHYTHM_BUDDY_STORE.get().mons[masu.id];
    const joined = RHYTHM_MULTI.summon({ masuId: masu.id, callId: call.id, name: rhythmBuddyMasuName(masu), level: mon ? rhythmBuddyLevelInfo(mon.exp).level : 1, baseId: masu.baseId, colors: getMasuColors(masu) });
    // 払っているあいだに満員・ライブ中になって入れなかったら、払ったぶんをすぐ返す
    if (!joined) endBuddy(masu.id, call.id);
    else if (paid === 'ticket') RHYTHM_BUDDY_USED_NOTE.add();
    setBuddySheet('');
  };
  // 助手を呼ぶ(2026-11-07 助手とのセッション)。払い方・控え・返し方はマスモンと同じ1本(控えに kind・assistantId を足す)
  const callAssistant = async (who) => {
    if (!who || !rhythmAssistSessionEnabled() || !RHYTHM_MULTI.canSummon()) { setBuddySheet(''); return 'full'; }
    const key = rhythmAssistSessionKey(who.id);
    if ((view && view.myCpus ? view.myCpus : []).some((c) => c.masuId === key)) return 'already'; // 同じ助手は2人呼べない
    const day = rhythmBuddyDayKey(Date.now());
    const call = { id: rhythmBuddyCallId(), masuId: key, at: Date.now(), load: RHYTHM_BUDDY_LOAD_ID, kind: 'assistant', assistantId: who.id };
    // モンビーに出かけている助手は回数を使わない(社長の決定 2026-11-07)。払っていないので控えも残さない(返すものが無い)
    let paid = rhythmAssistSessionVisitFree(who.id) ? 'visit' : '';
    // 寝ている助手は、来てくれるときと断られるときがある(社長 2026-11-07)。断られたら払わずに、シートに一言を出して呼ばない
    let wokeUp = false;
    if (!paid && rhythmAssistSessionAsleep(who.id)) {
      const woke = rhythmAssistSessionTryWake(who.id);
      wokeUp = woke.came;
      if (!woke.came) { setBuddyRefused({ id: who.id, line: woke.line, at: Date.now() }); return 'refused'; }
    }
    if (!paid) paid = await rhythmBuddyPay(call, day, onUseBuddyTicket);
    if (paid === 'save') { buddySaveNg(RHYTHM_BUDDY_PAY_NG_TEXT); return 'save'; }
    if (!paid) return 'no_ticket';
    setBuddyBumped('');
    const joined = RHYTHM_MULTI.summon({ masuId: key, callId: call.id, name: rhythmAssistSessionName(who.id), level: rhythmAssistSessionLevel(RHYTHM_ASSIST_SESSION_STORE.get(), who.id), baseId: '', colors: [], assistantId: who.id });
    if (!joined) endBuddy(key, call.id);
    else if (wokeUp) rhythmAssistSessionNoteWoken(who.id);
    if (joined && paid === 'ticket') RHYTHM_BUDDY_USED_NOTE.add();
    setBuddySheet('');
    return joined ? 'ok' : 'full';
  };
  // 助手ライフから「モンビーへ誘う」で来たとき(rhythmAssistSessionInvite・2026-11-07)。部屋が無ければ自分だけの部屋を作り、
  //   入れたらその助手を呼ぶ。払えなかった・満員だったら onResult で知らせて呼ばない。誘いは1回だけ使う
  //   画面がもう開いているときに誘われても気づけるよう、誘いの知らせ(rhythmAssistSessionOnInvite)でも見直す
  const [inviteTick, setInviteTick] = React.useState(0);
  React.useEffect(() => (typeof rhythmAssistSessionOnInvite === 'function' ? rhythmAssistSessionOnInvite(() => setInviteTick((n) => n + 1)) : undefined), []);
  const inviteRoomReady = !!(view && view.status === 'open' && view.selfId);
  React.useEffect(() => {
    if (!inviteRoomReady || typeof rhythmAssistSessionTakeInvite !== 'function' || !rhythmAssistSessionPeekInvite()) return;
    const p = rhythmAssistSessionTakeInvite();
    const who = (sessionAssistants || []).find((x) => x && x.id === p.id);
    const done = (ok, reason) => rhythmAssistSessionInviteDone(p.onResult, { ok, reason });
    if (!who) { done(false, 'locked'); return; }
    // 誘ってから部屋に入るまでに、無料が無くなった・助手が帰って、券が要るようになっていたら、黙って使わずに呼ぶ窓を開く
    if (!p.ticketOk && rhythmAssistSessionCost(p.id).kind === 'ticket') { setCallPreselect(p.id); setBuddySheet('pick'); done(false, 'ask'); return; }
    void callAssistant(who).then((r) => done(r === 'ok' || r === 'already', r || 'full'));
  }, [inviteRoomReady, inviteTick]);
  const sessionAssistantsOn = rhythmAssistSessionEnabled() && (sessionAssistants || []).length > 0;
  const buddySongName = (id) => { const song = songs.find((x) => x.songId === id); return song ? rhythmSongFullName(song) : '(曲)'; };
  // 呼ぶ窓で最初から印を付けておく助手(モードえらびの「いまモンヒロビートにいる人」から・2026-11-08)
  const [callPreselect, setCallPreselect] = React.useState('');
  // 部屋の中で相棒の札を押したときの窓。開いているのは札の id(呼んだ子が帰ったら自然に消える)
  const [buddyInfoId, setBuddyInfoId] = React.useState('');
  const openBuddyInfo = (m) => { if (m && m.cpu) setBuddyInfoId(m.id); };
  const buddyInfoMember = buddyInfoId && view ? (view.members || []).find((x) => x && x.id === buddyInfoId) : null;
  const buddyInfoMine = buddyInfoMember && view && view.myCpus ? view.myCpus.find((c) => c.id === buddyInfoMember.id) : null;
  const buddyInfoLayer = buddyInfoMember ? (
    <RhythmMultiBuddyInfoSheet m={buddyInfoMember} songName={buddySongName} resolveIconUrl={resolveIconUrl} onClose={() => setBuddyInfoId('')}
      masu={buddyInfoMine ? (masuMons || []).find((x) => x && x.id === buddyInfoMine.masuId) || null : null} />
  ) : null;
  // 自分のライブが始まったら閉じる(演奏から戻ったときに窓が残らないように)
  const buddyInfoPhase = view && view.room ? view.room.phase : '';
  React.useEffect(() => { if (buddyInfoPhase === 'playing') setBuddyInfoId(''); }, [buddyInfoPhase]);
  // 寝ている助手に断られたら、ほかの助手やマスモンが入ってシートが閉じても、もう一度開いて一言を見せる(閉じたら消す。呼び直したら消す)
  React.useEffect(() => { if (buddyRefused && !buddySheet) setBuddySheet('pick'); }, [buddyRefused, buddySheet]);
  const buddySheetLayer = buddySheet === 'pick' ? (
    <RhythmBuddySheet masuMons={masuMons} masuPicker={masuPicker} assistants={sessionAssistants} pickAssistant={callAssistant} guideAssistantId={guideAssistantId} preselectAssistant={callPreselect} freeSeats={view ? Math.max(0, RHYTHM_MULTI_ROOM_MAX - (view.members || []).length) : 0} breederName={profile && profile.name} songName={buddySongName} tickets={buddyTickets} pick={callBuddy} onClose={() => { setBuddySheet(''); setBuddyRefused(null); }} refused={buddyRefused} onCallStart={() => setBuddyRefused(null)}
      calledIds={(view && view.myCpus ? view.myCpus : []).map((c) => c.masuId)} />
  ) : null;
  const buddyCallButton = (extra = '') => (view && RHYTHM_MULTI.canSummon() && (masuMons.length > 0 || sessionAssistantsOn) ? (
    <button data-rhythm-buddy-open type="button" onClick={() => setBuddySheet('pick')}
      className={`mhg-plate thin wide ${extra}`}>
      {/* グラデーション・🎵・ボタンの中の2行の説明をやめ、薄い板1行 + 注(見た目の決まり §3・2026-12-06 束6) */}
      <span>{sessionAssistantsOn ? 'マスモン・助手を呼ぶ' : 'マスモンを呼ぶ'}</span><small className="mhg-gain">CPUで一緒に</small>
    </button>
  ) : null);
  const mine = view ? view.members.find((m) => m.id === view.selfId) : null;
  const [selSongId, setSelSongIdRaw] = React.useState(() => (mine && mine.pick && mine.pick !== RHYTHM_MULTI_OMAKASE ? mine.pick : '') || rhythmMultiLastSongId());
  // 選んだ曲は覚えておき、次の曲を選ぶとき(画面を開き直したときも)その曲を選んだ状態・その位置で開く(2026-11-15 r1115-165)
  const setSelSongId = (id) => { setSelSongIdRaw(id); rhythmMultiRememberSong(id); };
  const [selectView, setSelectView] = React.useState(null);
  // SINGULARITY を初めて選んだ時の一言(ひとりの曲えらびと同じ・RhythmSingularityNotice)
  const [singularityAsk, setSingularityAsk] = React.useState(false);
  const songById = (songId) => songs.find((song) => song.songId === songId) || null;
  const defaultDiff = difficultyIds.includes('NORMAL') ? 'NORMAL' : difficultyIds[0] || '';
  const me = mine;
  const isHost = !!view && view.hostId === view.selfId;
  const room = view ? view.room : null;
  const myDiffId = me && me.diff ? me.diff : defaultDiff;
  // SINGULARITY の視点の動きは、選んだ時に先に読んでおく(始まる時に、ほかの人を待たせない)
  React.useEffect(() => { if (myDiffId === 'SINGULARITY' && typeof mhSingularityLoad === 'function') mhSingularityLoad(true); }, [myDiffId]);
  // 抽選された曲で、自分が遊べる難易度(ソロと同じく、鍵の掛かった難易度は選べない)
  const drawnSong = room && room.songId ? songById(room.songId) : null;
  const drawnDiffs = drawnSong ? difficultiesOf(drawnSong) : [];
  const drawnOpenDiffs = drawnSong ? drawnDiffs.filter((d) => rhythmDifficultyUnlocked(drawnSong.songId, d.id, bestRecords)) : [];
  const pickPlayDifficulty = () => rhythmMultiPickDifficulty(drawnOpenDiffs.length ? drawnOpenDiffs : drawnDiffs, RHYTHM_MULTI.myDiff() || defaultDiff, difficultyIds);

  // ---- フレンド(公開前はすべて動かない) ----
  // 招待は Supabase の friend_invites へ書く。受ける側は、ルームに入っていないあいだだけ数秒ごとに読む。
  // 出すのは「承認済みのフレンド」からの3分以内の招待だけ。保存データ・ランキングには触れない
  const friendsOn = RELEASE_FLAGS.friends === true;
  const [friendSelfId, setFriendSelfId] = React.useState('');
  const [roster, setRoster] = React.useState(null);        // フレンド名簿(承認済みのみ)。null=まだ読んでいない
  const [friendInvites, setFriendInvites] = React.useState([]);
  const [invitePanel, setInvitePanel] = React.useState(false);
  // 💌 のシート(2026-11-07)。フレンドの今(居場所)は、待合いの欄と同じく、このシートを開いているあいだも読む
  const [inviteSheet, setInviteSheet] = React.useState(false);
  const [invitedIds, setInvitedIds] = React.useState({});
  const [inviteMessage, setInviteMessage] = React.useState('');
  // 招待の行に出すフレンドの今(34 の friendsPresenceFor・75 の FriendPresenceTag。2026-10-29 社長「相手がいま何をしているかが見えると誘いやすい」)
  const [presence, setPresence] = React.useState({});
  React.useEffect(() => {
    // ★2026-11-07 まで 💌 のシートでは読んでいなかった(社長「招待の画面でフレンドがなにをしてるかわからない」。「◯分前に開きました」だけが出ていた)
    if (!(invitePanel || inviteSheet) || !roster || !roster.length || typeof friendsPresenceFor !== 'function') return undefined;
    let alive = true;
    const load = () => { void friendsPresenceFor(roster.map((f) => f.otherId)).then((p) => { if (alive) setPresence(p || {}); }); };
    load();
    const t = setInterval(load, 60000);
    return () => { alive = false; clearInterval(t); };
  }, [invitePanel, inviteSheet, roster]);
  const loadRoster = React.useCallback(async (id) => {
    try { setRoster(await sbFetchFriendRoster(id)); } catch (_) { setRoster([]); }
  }, []);
  React.useEffect(() => {
    if (!friendsOn) return undefined;
    let cancelled = false;
    (async () => {
      const id = await ensureBreederId();
      if (cancelled || !id) return;
      setFriendSelfId(id);
      await loadRoster(id);
    })();
    return () => { cancelled = true; };
  }, [friendsOn]);
  // 同じ部屋にいた人を「最近いっしょに遊んだ人」として端末に覚える(あとからフレンド画面で申請できる)。
  // 相手のブリーダーIDは知らせ(hb)に載ってくる。自分と同じ・IDの無い人は覚えない。サーバーへは送らない
  const recentSig = view ? view.members.map((m) => `${m.bid || ''}:${m.name || ''}`).join(',') : '';
  React.useEffect(() => {
    if (!friendsOn || !view || !friendSelfId) return;
    const others = view.members.filter((m) => m.bid && m.bid !== friendSelfId && m.id !== view.selfId).map((m) => ({ id: m.bid, name: m.name }));
    if (others.length) friendsRememberRecent(others);
  }, [friendsOn, recentSig, friendSelfId]);
  const hasRoster = !!(roster && roster.length);
  React.useEffect(() => {
    if (!friendsOn || view || !friendSelfId || !hasRoster) { setFriendInvites([]); return undefined; }
    let cancelled = false;
    const ids = new Set(roster.map((friend) => friend.otherId));
    const poll = async () => {
      try {
        const list = await sbFetchRoomInvites(friendSelfId, Date.now());
        if (!cancelled) setFriendInvites(list.filter((invite) => ids.has(invite.senderId)));
      } catch (_) { /* 通信できないときは、次の確認まで何も出さない */ }
    };
    poll();
    const timer = setInterval(poll, FRIEND_INVITE_POLL_MS);
    return () => { cancelled = true; clearInterval(timer); };
  }, [friendsOn, !!view, friendSelfId, roster]);
  const friendNameOf = (id) => ((roster || []).find((friend) => friend.otherId === id) || {}).userName || 'フレンド';
  const openInvitePanel = () => {
    const next = !invitePanel;
    setInvitePanel(next);
    setInviteMessage('');
    if (next && friendSelfId) loadRoster(friendSelfId);   // 直前に承認したフレンドも出せるよう、開くたびに読み直す
  };
  const inviteFriend = async (friendId) => {
    if (!view || !friendSelfId) return;
    const result = await sbSendRoomInvite(friendSelfId, friendId, view.code);
    if (result === 'invited') { setInvitedIds((prev) => ({ ...prev, [friendId]: true })); setInviteMessage(''); }
    else setInviteMessage(result === 'notready' ? 'フレンド機能はただいま準備中です' : '招待を送れませんでした。もう1度試してください');
  };

  // ライブ開始の合図が来たら 3・2・1 を数えて演奏へ入る。数えるのは受け取った時刻から(端末の時計のずれに左右されない)
  React.useEffect(() => RHYTHM_MULTI.onStart((info) => {
    setCountdown({ info, left: RHYTHM_MULTI_START_COUNTDOWN_SEC });
    setChatOpen(false);
    setRankingOpen(false);
  }), []);
  React.useEffect(() => {
    if (!countdown) return undefined;
    if (countdown.left <= 0) {
      refreshRoomSeStop(0.1); // 演奏へ移る前に、数え下げの音を残さない
      const song = songById(countdown.info.songId);
      const diffs = song ? difficultiesOf(song) : [];
      const open = song ? diffs.filter((d) => rhythmDifficultyUnlocked(song.songId, d.id, bestRecords)) : [];
      const diff = song ? rhythmMultiPickDifficulty(open.length ? open : diffs, RHYTHM_MULTI.myDiff() || defaultDiff, difficultyIds) : null;
      setCountdown(null);
      if (song && diff) onStartPlay(song, diff, countdown.info.round, countdown.info.count, countdown.info.streak, countdown.info.cpus || 0);
      else RHYTHM_MULTI.reportResult(countdown.info.round, null, true, { noPenalty: true });
      return undefined;
    }
    refreshRoomCountSe(countdown.left);
    const timer = setTimeout(() => setCountdown((c) => (c ? { ...c, left: c.left - 1 } : c)), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // MUSIC SHUFFLE: 全員の選曲を早送りで回し、最後に決まった曲で止める(本家の演出を参考)
  const shuffleRound = room && room.phase === 'ready' && view.shuffleShown !== room.round ? room.round : '';
  const [shuffleIndex, setShuffleIndex] = React.useState(0);
  const [shuffleStopped, setShuffleStopped] = React.useState(false);
  React.useEffect(() => {
    if (!shuffleRound) return undefined;
    setShuffleStopped(false);
    let over = false;
    refreshRoomShuffleSe(RHYTHM_MULTI_SHUFFLE_MS - 800);
    const tick = setInterval(() => setShuffleIndex((n) => n + 1), 110);
    const stop = setTimeout(() => { clearInterval(tick); setShuffleStopped(true); }, RHYTHM_MULTI_SHUFFLE_MS - 800);
    const done = setTimeout(() => { over = true; RHYTHM_MULTI.markShuffleShown(shuffleRound); }, RHYTHM_MULTI_SHUFFLE_MS);
    return () => { clearInterval(tick); clearTimeout(stop); clearTimeout(done); if (!over) refreshRoomSeStop(); }; // 途中で部屋を出たら、残りの音も止める
  }, [shuffleRound]);

  // 曲の試聴(本体が鳴らす)へ、いま鳴らしたい曲を知らせる。
  //   選曲中 … 曲えらびで見ている曲(まだ触っていなければ一覧の先頭)
  //   シャッフル・難易度選択・ライブの直前 … 決まった曲
  //   それ以外 … '' (本体はソロで選んでいた曲を鳴らし続ける)
  const previewPhase = room ? room.phase : '';
  // シャッフルの演出中は、まだ答えを鳴らさない(選曲中の曲のまま)
  const selectPreviewId = selSongId || (songs[0] ? songs[0].songId : '');
  // 曲が決まった瞬間(シャッフルの始まり)から、決まった曲を流す。ライブが始まるまで切り替えない
  // (2026-10-03・ユーザー報告「難易度設定で音が一回なくなって最初からになる」「一瞬モンスターヒーローが流れる」)
  const previewId = previewPhase === 'select' ? selectPreviewId
    : (previewPhase === 'ready' || previewPhase === 'playing') && room.songId ? room.songId : '';
  // 観戦中の曲は、観戦の画面が画面と同じ位置で流す(useRhythmWatchAudio・r1115-190)。本体はそのあいだ試聴を止める
  React.useEffect(() => { if (onPreviewSong) onPreviewSong(previewId); }, [previewId]);

  const myProfile = () => ({ name: profile.name, level: profile.level, icon: profile.icon, frame: profile.frame, diff: defaultDiff, bid: friendSelfId });
  const createPrivate = () => { setMessage(''); RHYTHM_MULTI.join(rhythmMultiMakeCode(), myProfile(), 'private'); };
  const joinFromInvite = (invite) => {
    setMessage('');
    RHYTHM_MULTI.join(invite.roomCode, myProfile(), 'private');
  };
  // HOME の帯で「入る」を押してから開いたとき(2026-11-07)。1回だけ使って消す
  React.useEffect(() => {
    const pending = rhythmMultiPendingInvite;
    if (!pending) return;
    rhythmMultiPendingInvite = null;
    if (!RHYTHM_MULTI.view()) { joinFromInvite(pending); if (pending.link) setLinkWatch(pending.roomCode); }
  }, []);
  // リンクから入った部屋に、数秒たってもだれもいない・つながらないときは、分かる言葉で知らせる(閉じた・期限切れの部屋へも入れてしまうため)
  const [linkWatch, setLinkWatch] = React.useState('');
  React.useEffect(() => {
    if (!linkWatch) return undefined;
    const timer = setTimeout(() => {
      setLinkWatch('');
      const v = RHYTHM_MULTI.view();
      if (!v || v.code !== linkWatch || v.full) return;
      if (v.status !== 'open') { setMessage('部屋へつなげませんでした。電波のよい所で、もう1度リンクを開いてください'); return; }
      if (v.members.filter((m) => !m.cpu).length <= 1) setMessage('この部屋にはだれもいませんでした。もう閉じたか、期限が切れたようです。送ってくれた人に、新しいリンクをもらってください');
    }, 8000);
    return () => clearTimeout(timer);
  }, [linkWatch]);
  // 助手ライフから「モンビーへ誘う」で開いたとき。部屋に入っていなければ、自分だけのプライベートの部屋を作る(呼ぶのは入れてから)
  React.useEffect(() => {
    if (typeof rhythmAssistSessionPeekInvite !== 'function' || !rhythmAssistSessionPeekInvite() || RHYTHM_MULTI.view()) return;
    createPrivate();
  }, [inviteTick]);
  const joinPrivate = () => {
    const code = rhythmMultiNormalizeCode(codeInput);
    if (!code) { setMessage(`部屋コードは${RHYTHM_MULTI_CODE_LENGTH}文字です`); return; }
    setMessage('');
    RHYTHM_MULTI.join(code, myProfile(), 'private');
  };
  // フリー: 空きのある部屋を探して入る(ベテランは2026-10-03に画面から外した。部屋さがしの仕組みは残してある)。無ければ自分で部屋を作って、人が来るのを待つ
  // フリーマッチで、自分で部屋を作る/一覧から選んだ部屋に入る(2026-11-07)。途中でやめた人の待ち時間は、おまかせと同じく守る
  const freePenaltyOk = async () => {
    const left = await rhythmMultiPenaltyLeftMs();
    if (left > 0) { setMessage(`途中でやめたため、あと${Math.ceil(left / 60000)}分は公開ルームに入れません`); return false; }
    return true;
  };
  const createFree = async () => {
    setMessage('');
    if (!(await freePenaltyOk())) return;
    setFreeOpen(false); setFreeList(false);
    RHYTHM_MULTI.join(rhythmMultiMakeCode(), myProfile(), 'free', { create: true });
  };
  // ↩ さっきの部屋に戻る(2026-11-07)。抜けた部屋へ合言葉で直に入る。同じ部屋へ戻るときは、途中でやめたときの入室待ちをかけない。
  //   戻った部屋が演奏中でも、待合いで待って次の曲から一緒に遊べる。ひとりに見えても、ほかの部屋へまとめない(create)
  const rejoinLast = () => {
    const r = rhythmMultiRejoinTarget();
    if (!r) return;
    setMessage('');
    setFreeOpen(false); setFreeList(false);
    rhythmMultiLastRoom = null;
    RHYTHM_MULTI.join(r.code, myProfile(), r.mode, { create: true });
  };
  // シートを開いているあいだ、いま人を待っている部屋を聞く(2026-11-07 社長「誰かが部屋を作ってるかを分かりやすくして」)
  const [freeRooms, setFreeRooms] = React.useState(null);
  React.useEffect(() => {
    if (!freeOpen) { setFreeRooms(null); return undefined; }
    return RHYTHM_MULTI.watchRooms('free', setFreeRooms);
  }, [freeOpen]);
  const freeRoomCount = Array.isArray(freeRooms) ? freeRooms.length : null;
  // ---- いまモンヒロビートにいる人(2026-11-08)。モードえらびを開いているあいだだけ数える ----
  //   助手: 助手ライフで「練習」している(モンヒロビートにいる)助手。呼べる助手(sessionAssistants)だけ
  //   フレンド: 友だちの今(friendsPresenceFor の place)。フリーマッチの部屋を開いていれば部屋の知らせの hb で見分ける
  //   読み直しは60秒ごと(友だちの今)。フレンドがいるときだけ部屋の知らせを聞く(通信を増やさない)
  const modeSelectShown = !view && !searching && !!modeSelect;
  const [beatTick, setBeatTick] = React.useState(0);
  const [beatPresence, setBeatPresence] = React.useState({});
  const [beatRooms, setBeatRooms] = React.useState([]);
  const [beatPick, setBeatPick] = React.useState(null);
  const [beatListOpen, setBeatListOpen] = React.useState(false);
  const [inviteFirstId, setInviteFirstId] = React.useState('');
  const rosterIds = (roster || []).map((f) => f.otherId).join(',');
  React.useEffect(() => {
    if (!modeSelectShown) return undefined;
    const t = setInterval(() => setBeatTick((x) => x + 1), 60000);
    return () => clearInterval(t);
  }, [modeSelectShown]);
  React.useEffect(() => {
    if (!modeSelectShown || !friendsOn || !rosterIds || typeof friendsPresenceFor !== 'function') return undefined;
    let alive = true;
    void friendsPresenceFor(rosterIds.split(',')).then((p) => { if (alive) setBeatPresence(p || {}); });
    return () => { alive = false; };
  }, [modeSelectShown, friendsOn, rosterIds, beatTick]);
  const BEAT_PLACES = ['rhythm', 'rhythmPlay', 'multi', 'room'];
  const beatFriendNear = modeSelectShown && friendsOn && (roster || []).some((f) => { const p = beatPresence[f.otherId]; return !!(p && p.online && BEAT_PLACES.includes(p.place)); });
  React.useEffect(() => {
    if (!beatFriendNear) { setBeatRooms([]); return undefined; }
    return RHYTHM_MULTI.watchRooms('free', (list) => setBeatRooms(Array.isArray(list) ? list : []));
  }, [beatFriendNear]);
  const beatAssistants = (() => {
    void beatTick;
    if (!modeSelectShown || !sessionAssistantsOn || typeof assistantLifeBeatIds !== 'function') return [];
    try {
      const ids = assistantLifeBeatIds();
      return (sessionAssistants || []).filter((a) => a && ids.includes(a.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    } catch (_) { return []; }
  })();
  // フレンドの札。部屋を開いている人 → いる人 → 部屋で遊び中 の順。「部屋で待ち中(room)」はカードの部屋と同じ値なので、部屋の知らせで見つけたときだけ出す
  const friendRoomsBy = (list) => { const by = {}; (list || []).forEach((r) => { if (r && r.hb && !by[r.hb]) by[r.hb] = r; }); return by; };
  const beatFriendsOf = (rooms) => {
    if (!friendsOn) return [];
    const by = friendRoomsBy(rooms);
    const order = { room: 0, here: 1, busy: 2, private: 3 };
    return (roster || []).map((f) => {
      const room = by[f.otherId];
      if (room) return { ...f, kind: 'room', room };
      const p = beatPresence[f.otherId];
      if (!p || !p.online) return null;
      if (p.place === 'rhythm') return { ...f, kind: 'here' };
      if (p.place === 'multi' || p.place === 'rhythmPlay') return { ...f, kind: 'busy' };
      if (p.place === 'roomPrivate') return { ...f, kind: 'private' };
      return null;
    }).filter(Boolean).map((f, i) => [f, i]).sort(([a, ia], [b, ib]) => (order[a.kind] - order[b.kind]) || (ia - ib)).map(([f]) => f);
  };
  const beatFriends = modeSelectShown ? beatFriendsOf(beatRooms) : [];
  const beatPickFriend = beatPick && beatPick.kind === 'friend' ? (beatFriendsOf(freeOpen && Array.isArray(freeRooms) ? freeRooms : beatRooms).find((f) => f.otherId === beatPick.id) || null) : null;
  // 「部屋を作って呼ぶ/誘う」: 予約を置いてからフリーマッチの部屋を作る。部屋に入ったら(画面が作り直されたあと)、呼ぶ窓・💌の窓を開く
  const beatCallAssistant = (id) => { setBeatPick(null); Object.assign(RHYTHM_MULTI_PRESENCE_PENDING, { call: id, invite: '', at: Date.now() }); createFree(); };
  const beatInviteFriend = (id) => { setBeatPick(null); Object.assign(RHYTHM_MULTI_PRESENCE_PENDING, { call: '', invite: id, at: Date.now() }); createFree(); };
  const beatJoinRoom = (code) => { setBeatPick(null); joinFreeRoom(code); };
  const rejoinTarget = !view ? rhythmMultiRejoinTarget() : null;
  const rejoinButton = rejoinTarget && (
    <button type="button" data-rhythm-multi-rejoin={rejoinTarget.code} onClick={rejoinLast}
      className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 border-amber-300/80 bg-amber-950/70 px-4 text-left active:scale-[.98]">
      <span aria-hidden="true" className="text-xl">↩</span>
      <span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px] font-black text-amber-100">さっきの部屋に戻る</b>
        <small className="block text-[11px] font-bold text-amber-200/90" style={JA_WRAP_STYLE}>{jaWrap(`部屋 ${rejoinTarget.code}。演奏中なら、次の曲から一緒に遊べます`)}</small></span>
    </button>
  );
  const joinFreeRoom = async (code) => {
    setMessage('');
    if (!(await freePenaltyOk())) return;
    setFreeOpen(false); setFreeList(false);
    RHYTHM_MULTI.join(code, myProfile(), 'free');
  };
  React.useEffect(() => {
    const go = rhythmMultiFriendJump; rhythmMultiFriendJump = null;
    if (!go || !go.code || RHYTHM_MULTI.view()) return;
    if (go.kind === 'watch') RHYTHM_WATCH.start(go.code, { joinable: true, name: profile.name }); else void joinFreeRoom(go.code);
  }, []);
  // 観戦の画面の「この部屋に入る」は、ここの入る処理を通す(入れない時間などの確かめも同じ)
  React.useEffect(() => { RHYTHM_WATCH_JOIN.fn = joinFreeRoom; return () => { if (RHYTHM_WATCH_JOIN.fn === joinFreeRoom) RHYTHM_WATCH_JOIN.fn = null; }; });
  const searchRoom = async (kind) => {
    setMessage('');
    const left = await rhythmMultiPenaltyLeftMs();
    if (left > 0) { setMessage(`途中でやめたため、あと${Math.ceil(left / 60000)}分は公開ルームに入れません`); return; }
    setSearching(kind);
  };
  React.useEffect(() => {
    if (!searching) return undefined;
    let alive = true;
    RHYTHM_MULTI.findRoom(searching).then((code) => {
      if (!alive) return;
      RHYTHM_MULTI.join(code || rhythmMultiMakeCode(), myProfile(), searching);
      setSearching(null);
    });
    return () => { alive = false; };
  }, [searching]);
  React.useEffect(() => { if (view && view.code) refreshRoomSeLoad(); }, [view && view.code]); // 抽選と数え下げの音を、部屋に入った時に先に読んでおく
  const leaveRoom = () => { RHYTHM_MULTI.leave(); refreshRoomSeStop(); setCountdown(null); setChatOpen(false); setRankingOpen(false); setSearching(null); };
  // 「マスモンを呼ぶ」を閉じた直後の「ルームを出る」は受け付けない(2026-10-07・モンヒロくんの反応の点検で見つけた)。
  // 呼ぶ画面の「呼ぶ」(右下)のちょうど真下に「ルームを出る」(横いっぱい)があり、「呼ぶ」を二度押しすると
  // 2回目が「ルームを出る」に当たって、呼んだマスモンごと部屋から出てしまっていた。閉じてから少しのあいだだけ無視する
  const buddySheetClosedAtRef = React.useRef(0);
  const buddySheetWasOpenRef = React.useRef(false);
  React.useEffect(() => {
    // マスモンのステータスの窓(下の「閉じる」)も同じ場所にあるので、同じように守る
    if (buddySheet || buddyInfoId) { buddySheetWasOpenRef.current = true; return; }
    if (buddySheetWasOpenRef.current) { buddySheetWasOpenRef.current = false; buddySheetClosedAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now(); }
  }, [buddySheet, buddyInfoId]);
  const leaveRoomAfterTap = () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (buddySheetClosedAtRef.current > 0 && now - buddySheetClosedAtRef.current < RHYTHM_BUDDY_LEAVE_GUARD_MS) return;
    leaveRoom();
  };
  // モードえらび(modeSelect あり)で部屋に入れたら、対戦の画面(RHYTHM_MULTI)へ移る。
  // 対戦の画面で部屋が無くなったら(出た・満員で抜けた)、モードえらびへ戻る
  const inRoom = !!view;
  React.useEffect(() => {
    if (modeSelect) { if (inRoom && onRoomEntered) onRoomEntered(); return; }
    if (!inRoom && !searching && onBack) onBack();
  }, [inRoom, !!searching]);
  // チャットを開いて文字を打つとき(キーボードが出たとき)、チャットの板を「いま見えている範囲(visualViewport)」へ合わせる(2026-11-15 r1115-024)。
  // iPhone はキーボードが出ると、画面の大きさは変えずに、ページを上へずらして入力欄を見せる。そのせいで板の見出し・やりとりが画面の外へ出ていた。
  // 縦画面(🔄横でない)だけ。キーボードが出ていない・横画面のときは null(今までの置き方のまま)
  const [chatVV, setChatVV] = React.useState(null);
  React.useEffect(() => {
    if (!chatOpen) { setChatVV(null); return undefined; }
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv || typeof vv.addEventListener !== 'function') return undefined;
    const update = () => {
      const rotated = !!document.querySelector('[data-mh-view-rotation="true"]');
      const portrait = window.innerHeight >= window.innerWidth;
      const lost = window.innerHeight - vv.height;
      setChatVV(!rotated && portrait && Number.isFinite(lost) && lost > 100
        ? { top: Math.max(0, vv.offsetTop || 0), left: Math.max(0, vv.offsetLeft || 0), width: vv.width, height: vv.height } : null);
    };
    update();
    // 見える範囲が変わったら、いちばん新しい発言が見えるよう、やりとりを下までずらす
    const toBottom = () => requestAnimationFrame(() => { const l = document.querySelector('[data-rhythm-multi-chat-list]'); if (l) l.scrollTop = l.scrollHeight; });
    const onResize = () => { update(); toBottom(); };
    vv.addEventListener('resize', onResize); vv.addEventListener('scroll', update);
    return () => { vv.removeEventListener('resize', onResize); vv.removeEventListener('scroll', update); };
  }, [chatOpen]);
  // 「フレンドに送る」: 押すとゲームが開いてこの部屋に入れるリンクを送る(2026-11-11)。コードも添える(ホーム画面のアプリでは、コードを打って入れる)
  const shareCode = async () => {
    if (!view) return;
    const url = mhRoomLinkUrl('beat', view.code);
    const text = `モンヒロビートの「みんなで遊ぶ」で一緒に遊ぼう! 部屋コード: ${view.code}${url ? `\n下のリンクを押すと、この部屋に入れるよ\n${url}` : ''}`;
    try {
      if (navigator.share) await navigator.share({ text });
      else if (navigator.clipboard) await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) { /* 共有をやめたときは何もしない */ }
  };

  const card = 'rounded-2xl border border-white/15 bg-slate-900/85 p-3';
  const btn = 'min-h-[48px] rounded-xl px-3 font-black disabled:opacity-40';
  const shell = 'relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-white';
  // 選曲の制限時間を、次の候補へ切り替える(部屋主だけ)
  const cycleSelectSec = () => {
    const list = RHYTHM_MULTI_SELECT_SEC_OPTIONS;
    const now = room ? rhythmMultiNormalizeSelectSec(room.selectSec) : RHYTHM_MULTI_SELECT_SEC_DEFAULT;
    RHYTHM_MULTI.setSelectSeconds(list[(list.indexOf(now) + 1) % list.length]);
  };
  // 見出しの右に置く「マスモンを呼ぶ」。選曲中は縦も横も、画面の上にいつも見えるようにする(2026-10-07・ユーザー指示
  // 「横画面だとマスモンも呼ぶがわかりづらい」。曲の一覧の注意書きの中にあったので、横画面では隠れていた)。呼んでいる数も出す
  const selectTimeButton = (extra = '', narrow = false) => (
    <button {...(narrow ? { 'data-rhythm-multi-select-time-narrow': true } : { 'data-rhythm-multi-select-time': true })} type="button" aria-label={`選曲の制限時間 ${rhythmMultiSelectSecLabel(room.selectSec)}。押すと切り替え`} onClick={cycleSelectSec}
      className={`min-h-[40px] shrink-0 rounded-xl border border-amber-300/50 bg-amber-950/40 px-2 text-[11px] font-black leading-tight text-amber-100 ${extra}`}><span className="whitespace-nowrap">制限</span><br /><span className="whitespace-nowrap">{rhythmMultiSelectSecLabel(room.selectSec)}</span></button>
  );
  const buddyHeaderButton = (extra = '') => (view && RHYTHM_MULTI.canSummon() && (masuMons.length > 0 || sessionAssistantsOn) ? (
    <button data-rhythm-buddy-open data-rhythm-buddy-header type="button" aria-label={sessionAssistantsOn ? 'マスモン・助手を呼ぶ' : 'マスモンを呼ぶ'} onClick={() => setBuddySheet('pick')}
      className={`relative flex min-h-[44px] min-w-[52px] max-[480px]:min-w-[46px] max-[380px]:min-w-[42px] shrink-0 flex-col items-center justify-center rounded-xl border border-lime-200 bg-lime-500 px-1.5 max-[480px]:px-1 leading-none text-slate-950 ${extra}`}>
      {/* 2026-11-07 社長「表示を変えたい」: 文字は「呼ぶ」、絵はマスモンと助手の小さな顔を重ねる(どちらも呼べると分かるように) */}
      {(() => {
        const masu = (masuMons || [])[0] || null;
        const base = masu && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
        const masuSrc = base && typeof masuDisplayImageUrl === 'function' ? masuDisplayImageUrl(base) : '';
        const who = sessionAssistantsOn && typeof assistantById === 'function' ? (assistantById(guideAssistantId) || (sessionAssistants || [])[0] || null) : null;
        const whoSrc = who && typeof assistantFaceSrc === 'function' ? assistantFaceSrc(who, 'happy') : '';
        if (!masuSrc && !whoSrc) return <span aria-hidden="true" className="text-base">🎵</span>;
        return (
          <span data-rhythm-buddy-header-faces aria-hidden="true" className="relative flex h-[18px] items-center">
            {masuSrc && <span className="block h-[18px] w-[18px] overflow-hidden rounded-full border border-white/80 bg-slate-800"><img src={masuSrc} style={monsterArtStyle(masuSrc, undefined, "h-full w-full object-contain", 1)} alt="" draggable={false} className="h-full w-full object-contain" /></span>}
            {whoSrc && <span className={`block h-[18px] w-[18px] overflow-hidden rounded-full border border-white/80 bg-slate-800 ${masuSrc ? '-ml-1.5' : ''}`}><img src={whoSrc} alt="" draggable={false} className="h-full w-full object-cover" /></span>}
          </span>
        );
      })()}
      <span className="mt-0.5 text-[10px] font-black">呼ぶ</span>
      {view.myCpus && view.myCpus.length > 0 && <b className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-slate-950 px-1 text-[10px] font-black leading-[18px] text-lime-200">{view.myCpus.length}</b>}
    </button>
  ) : null);
  // 本家の左上の題字(MULTI LIVE)と、その下の小さな段の名前。右に残り時間とチャット
  const header = (step, onBackClick, opts = {}) => (
    <header className="z-10 flex shrink-0 flex-wrap items-center justify-end gap-2 max-[480px]:gap-1.5 max-[380px]:gap-1 border-b border-cyan-400/15 bg-slate-950/95 px-2 max-[380px]:px-1 py-1" style={{ paddingTop: 'calc(0.25rem + var(--mh-sa-top))' }}>
      {/* opts.exitLabel: 曲えらびでは、左上が部屋から出る1つの出口(下の「ルームを出る」は外した・点検 N18)。「出る」と書いて、ほかのボタンと違う形にする */}
      {opts.exitLabel
        ? <button data-rhythm-multi-back data-rhythm-multi-exit type="button" aria-label={opts.exitLabel} className="flex min-h-[44px] min-w-[44px] max-[380px]:min-w-[40px] shrink-0 flex-col items-center justify-center rounded-xl border border-rose-300/40 bg-rose-950/40 font-black leading-none text-rose-100" onClick={onBackClick}><span className="text-base">←</span><span className="mt-0.5 text-[11px]">出る</span></button>
        : <button data-rhythm-multi-back type="button" aria-label="戻る" className="min-h-[44px] min-w-[44px] max-[380px]:min-w-[36px] shrink-0 rounded-xl text-lg font-black text-slate-300" onClick={onBackClick}>←</button>}
      {/* 題字には最低の幅を残す。右のボタンが入りきらない細い画面では、ボタンのほうを2段目へ回す(「…」で切らない) */}
      <div className="min-w-[7.5rem] flex-1 leading-none">
        <b className="block whitespace-nowrap text-base font-black italic tracking-wider text-cyan-200">MULTI LIVE</b>
        {/* 折れるときは「・」の手前で折る(「・」で行が終わらないように・2026-11-07 ミハリ B3) */}
        <small className="mt-0.5 block break-keep text-[10px] font-black leading-tight text-fuchsia-200"><span className="whitespace-nowrap">▶ {step}</span>{view ? <> <span className="whitespace-nowrap">・{view.mode === 'private' ? 'フレンド' : RHYTHM_MULTI_MODE_LABELS[view.mode]}{opts.noCode ? '' : ` ${view.code}`}</span></> : ''}</small>
        {/* 回数ボーナス(連続ボーナス)を部屋の中でも(2026-11-07 社長「回数ボーナスの表示がクリアにしか見れないから不便」)。
            同じメンバーで続けると、次の曲のごほうびが上がる。結果画面の「🔥 連続◯曲目」と同じ数え方 */}
        {view && room && room.round && <small data-rhythm-multi-streak-next className="mt-0.5 inline-block whitespace-nowrap rounded-full bg-orange-600 px-1.5 text-[10px] font-black leading-4 text-white">{rhythmMultiStreakNextText(view.streak)}</small>}
        {opts.say}
      </div>
      {/* クイック∞周回を裏で回しているときの進み具合(曲えらびの帯と同じ中身)。対戦の待ち時間も周回は進む */}
      {quickRunInfo && <RhythmQuickRunPill info={quickRunInfo} onRestart={onRestartQuickRun} onResume={onResumeQuickRun} widthClass="max-w-[38%] max-[480px]:max-w-[24%]" />}
      {/* ホストだけの「待たずに進む」(2026-10-03・ユーザー指示「時間を待たずに先に進めるボタンもほしい」) */}
      {opts.buddy && buddyHeaderButton()}
      {opts.advance && isHost && <button data-rhythm-multi-advance type="button" onClick={() => { if (opts.gesture && onUserGesture) onUserGesture(); RHYTHM_MULTI.hostAdvance(); }}
        className="min-h-[40px] shrink-0 rounded-xl bg-fuchsia-700 px-2 max-[380px]:px-1 text-[11px] font-black">{opts.advance}</button>}
      {/* 部屋主だけの、選曲の制限時間の切り替え(押すたびに 30秒 → 60秒 → 90秒 → なし)。横画面でも見えるようヘッダーに置く */}
      {/* 残り時間(⏱)が動いている間も出す(2026-12-20 社長「待ち時間を設定できなくなった」。N17 で消していた)。
          2つの時間に見えないよう、札の字は「制限」(決めた長さ)・⏱ は残りの秒 */}
      {opts.selectTime && view && room && isHost && selectTimeButton('max-[480px]:hidden landscape:block')}
      {opts.timer != null && <b data-rhythm-multi-timer className={`shrink-0 rounded-full px-2 py-1 text-sm font-black tabular-nums ${opts.timer <= 5 ? 'bg-rose-600 text-white' : 'bg-slate-800 text-amber-200'}`}>⏱ {opts.timer}</b>}
      {/* 縦⇄横の切り替え(曲えらびと同じボタン。2026-10-03・ユーザー報告「縦横が変えられない」) */}
      <RhythmOrientationButton/>
      {view && liveBoardButton()}
      {view && optionsButton()}
      {/* 🏆 は上の帯から外した(2026-11-14 社長「ランキングボタンを曲側の方にうつせばいいんじゃない？」。🔄横で上の帯に入りきらず、💬が下の段へ落ちていた)。曲の側(曲えらびの詳しい欄の下・待ちの出る段・準備の曲の札・待機の段)に置く */}
      {view && inviteButton()}
      {view && chatButton()}
    </header>
  );
  // ⚙ オプション(2026-11-07 社長「マルチでもオプションボタンつけて」)。ソロと同じ画面を部屋の上に重ねて開く(画面は移らないので、部屋の知らせは止まらない)。
  // 保存もソロと同じ。演奏を始める項目(タイミング調整・判定ラインを実際の画面で合わせる)は、部屋の中では出さない
  // 📊 演奏中の札(ほかの人の順位・スコア・コンボ)の入/切。部屋のどの画面からでも切り替えられる(2026-11-11 社長「マルチ画面でもオンオフできるようにしたい」)。
  // 設定の「みんなで対戦の演奏中に、みんなのスコアを出す」・難易度えらびの切り替えと同じ値
  const liveBoardButton = (extra = '') => onChangeMultiLiveBoard && (
    <button data-rhythm-multi-live-header type="button" aria-label="演奏中のみんなのスコア" aria-pressed={multiLiveBoard} onClick={() => onChangeMultiLiveBoard(!multiLiveBoard)}
      className={`flex min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 flex-col items-center justify-center rounded-xl border leading-none ${multiLiveBoard ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'} ${extra}`}>
      {/* 入/切は「ON/OFF」の字でなくランプで見せる(見た目の決まり §3-3・曲えらびのアシスト・ミラーと同じ玉。2026-12-06 束6) */}
      <span aria-hidden="true" data-rhythm-multi-live-lamp={multiLiveBoard ? 'on' : 'off'} className={`block h-3 w-3 rounded-full ${multiLiveBoard ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`} /><b className="mt-1 whitespace-nowrap text-[11px] font-black leading-none">スコア</b>
    </button>
  );
  const optionsButton = (extra = '') => onOpenOptions && (
    <button data-rhythm-multi-options-open type="button" aria-label="オプション" onClick={() => { setChatOpen(false); onOpenOptions(); }}
      className={`min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 whitespace-nowrap rounded-xl border border-white/15 bg-slate-900/80 px-1 text-[11px] font-black leading-none text-slate-200 ${extra}`}>設定</button>
  );
  // 💬 ボタン。閉じているあいだに届いた発言の数を赤い丸で出す
  const chatButton = (extra = '') => (
    <button data-rhythm-multi-chat-open type="button" aria-label={chatUnread ? `チャット(未読${chatUnread}件)` : 'チャット'} onClick={() => setChatOpen((v) => !v)}
      className={`relative min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 whitespace-nowrap rounded-xl border border-white/15 bg-slate-900/80 px-0.5 text-[10px] font-black leading-none tracking-tighter text-slate-200 max-[380px]:px-0 ${extra}`}>
      {/* 記号だけ(💬)にしない(見た目の決まり §3-5・2026-12-06 束6)。未読は赤い丸 */}
      チャット
      {chatUnread > 0 && <b data-rhythm-multi-chat-unread className="absolute -right-1.5 -top-1.5 min-w-[20px] rounded-full bg-rose-500 px-1 text-[11px] font-black leading-5 text-white">{chatUnread > 9 ? '9+' : chatUnread}</b>}
    </button>
  );
  // 🏆 全国ランキング(部屋の中。2026-10-04・ユーザー指示「マルチ中にもランキングボタンいれて」)。
  // 見る曲は、選曲中なら見ている曲、決まったあと(難易度えらび・結果)ならその曲、まだ無ければ一覧の先頭
  const rankingSongId = (room && room.phase !== 'select' && room.songId) ? room.songId : (selSongId || (songs[0] ? songs[0].songId : ''));
  const openRanking = () => {
    const song = songById(rankingSongId);
    if (!song || !rankingSupport) return;
    rankingSupport.open(song);
    setChatOpen(false);
    setRankingOpen(true);
  };
  // モードえらびの「ランキング」。全国ランキング(いつもの画面)とマスモンランキングを切り替える。
  // 全国のほうは曲ごとの順位なので、見る曲は部屋の中のときと同じ決め方
  const openRankHub = (tab) => {
    const song = songById(rankingSongId);
    if (rankingSupport && song) rankingSupport.open(song, { hub: true }); // モード選びから開いた時は、最初のタブ「みんな」から
    setRankHubTab(tab === 'buddy' ? 'buddy' : 'national');
    setRankHubOpen(true);
  };
  // 字を添える(点検 N48: 🏆だけで何のボタンか分からなかった)。横(🔄横も)は🏆を小さくして高さ34pxに収める(高くなると下の育ちの欄が縮み、🔄横 375×667 で友情Lv の行が隠れた)
  const rankingButton = (extra = '') => rankingSupport && (
    <button data-rhythm-multi-ranking type="button" aria-label="全国ランキング" onClick={openRanking}
      className={`flex min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 flex-col items-center justify-center rounded-xl border border-amber-400/50 bg-amber-950/40 px-1 leading-none ${extra}`}>{/* 狭い所に置く物なので、ソロの曲えらびの「順位」と同じ言葉(🏆 + 8px の字をやめた・2026-12-06 束6) */}<span className="whitespace-nowrap text-[11px] font-black text-amber-100">順位</span></button>
  );
  // 曲の側に置く 🏆 ランキング(字つき)。上の帯の 🏆 は外した
  const rankingWideButton = (extra = '') => rankingSupport && (
    <button data-rhythm-multi-ranking type="button" aria-label="全国ランキング" onClick={openRanking}
      className={`flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-950/40 px-1 text-[11px] font-black text-amber-100 landscape:min-h-[34px] ${extra}`}>ランキング</button>
  );
  // ランキングは対戦の画面の上へ重ねる(画面を移すと、ライブ開始の合図を受ける側が外れて取り逃すため)
  const rankingLayer = rankingOpen && rankingSupport && view && (
    <div data-rhythm-multi-ranking-layer className="absolute inset-0 z-[88000] flex min-h-0 flex-col bg-slate-950">
      {rankingSupport.render(() => setRankingOpen(false))}
    </div>
  );
  // 最新の発言を添えた💬(結果画面用)。押すとチャット欄が開く
  // plain: 結果画面では最新の発言を札に出さない(カードの上の吹き出しと同じ文が2か所に出て、どちらも「…」で切れた・点検 N47)
  const chatLatestButton = (extra = '', plain = false) => {
    const last = !plain && chatList.length ? chatList[chatList.length - 1] : null;
    return (
      <button data-rhythm-multi-chat-open type="button" onClick={() => setChatOpen(true)} aria-label={chatUnread ? `チャット(未読${chatUnread}件)` : 'チャット'}
        className={`relative flex min-h-[42px] w-[30%] max-w-[200px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/80 px-2 text-left ${plain ? 'landscape:w-[calc(50%-180px)] landscape:min-w-[88px]' : 'landscape:w-[22%]'} landscape:max-w-[160px] ${extra}`}>
        {/* 💬 の絵文字と「タップで開く」の字をやめた(見た目の決まり §0b-8・§3-5・2026-12-06 束6)。発言があるときは名前と最新の1行 */}
        <span className="min-w-0 flex-1 leading-tight">
          {last
            ? <><small className="block truncate text-[10px] font-black text-cyan-200">{last.name}</small><b data-rhythm-multi-chat-latest className="block truncate text-[13px] font-black text-white">{last.text}</b></>
            : <b data-rhythm-multi-chat-latest className="block whitespace-nowrap text-center text-[13px] font-black text-cyan-100">チャット</b>}
        </span>
        {chatUnread > 0 && <b data-rhythm-multi-chat-unread className="absolute -right-1.5 -top-1.5 min-w-[20px] rounded-full bg-rose-500 px-1 text-[11px] font-black leading-5 text-white">{chatUnread > 9 ? '9+' : chatUnread}</b>}
      </button>
    );
  };
  // 招待のフレンド一覧(待合いの欄と、どの段階でも開ける💌のシートで同じものを使う・2026-11-07)
  const inviteListBody = (
    <div className="mt-2 space-y-1">
                      {roster === null && <p className="text-[11px] font-bold text-slate-400">フレンドを読み込んでいます…</p>}
                      {roster !== null && roster.length === 0 && (
                        <p className="text-[11px] font-bold leading-relaxed text-slate-400">まだフレンドがいません。プロフィールの「フレンド」から、フレンドコードで申請できます。</p>
                      )}
                      {((list) => (inviteFirstId ? [...list.filter((f) => f.otherId === inviteFirstId), ...list.filter((f) => f.otherId !== inviteFirstId)] : list))(typeof friendsPresenceSort === 'function' ? friendsPresenceSort(roster || [], presence) : (roster || [])).map((friend) => (
                        <div key={friend.otherId} data-rhythm-multi-friend-row className="flex items-center gap-2 rounded-lg bg-slate-950/60 px-2 py-1.5">
                          <span className="min-w-0 flex-1">
                            <b className="block truncate text-sm font-black">{friend.userName}</b>
                            {presence[friend.otherId] && typeof FriendPresenceTag === 'function' ? <FriendPresenceTag info={presence[friend.otherId]}/>
                              : <small className="block truncate text-[10px] font-bold text-slate-400">{friendsLastSeenText(friend.lastSeenAt, Date.now())}</small>}
                          </span>
                          <button data-rhythm-multi-friend-send type="button" disabled={!!invitedIds[friend.otherId]} onClick={() => inviteFriend(friend.otherId)}
                            className={`${btn} shrink-0 text-xs ${invitedIds[friend.otherId] ? 'bg-slate-700' : 'bg-pink-700'}`}>{invitedIds[friend.otherId] ? '招待ずみ' : '招待する'}</button>
                        </div>
                      ))}
                      {inviteMessage && <p data-rhythm-multi-friend-message className="text-[11px] font-black text-rose-300">{inviteMessage}</p>}
                      <p className="text-[10px] font-bold leading-relaxed text-slate-400">招待は3分のあいだ届きます。相手がマルチの入口を開くと「参加する」が出ます。</p>
                    </div>
  );
  // 💌 フレンドを招待する(2026-11-07 社長「フリーマッチでも招待できる」「あとから誘えるように」)。部屋にいるあいだはいつでも開ける
  const openInviteSheet = () => {
    setInviteMessage('');
    setChatOpen(false);
    setInviteSheet(true);
    if (friendSelfId) loadRoster(friendSelfId);   // 直前に承認したフレンドも出せるよう、開くたびに読み直す
  };
  // モードえらびの「部屋を作って呼ぶ/誘う」の予約を、部屋に入ってから受け取る(2026-11-08)。モードえらびの画面(modeSelect)では受け取らない
  const viewSelfId = view ? view.selfId : '';
  React.useEffect(() => {
    if (!viewSelfId || modeSelect) return;
    const p = rhythmMultiTakePresencePending();
    // 部屋に入った直後はまだつながっていない(canSummon が偽)ことがあるので、窓だけ先に開く。呼ぶのは窓のボタンを押したとき
    if (p.call) { setCallPreselect(p.call); setBuddySheet('pick'); }
    else if (p.invite) { setInviteFirstId(p.invite); openInviteSheet(); }
  }, [viewSelfId]);
  // 窓を閉じたら印を消す(開く前は消さない。開くのと同じ時に動くと、付けたばかりの印を消してしまう)
  const buddySheetWasOpen = React.useRef(false);
  React.useEffect(() => { if (buddySheet) buddySheetWasOpen.current = true; else if (buddySheetWasOpen.current) { buddySheetWasOpen.current = false; setCallPreselect(''); } }, [buddySheet]);
  const inviteButton = (extra = '') => friendsOn && view && (
    <button data-rhythm-multi-invite-open type="button" aria-label="フレンド一覧から呼ぶ" onClick={openInviteSheet}
      className={`min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 whitespace-nowrap rounded-xl border border-white/15 bg-slate-900/80 px-1 text-[11px] font-black leading-none text-slate-200 ${extra}`}>誘う</button>
  );
  const inviteSheetLayer = inviteSheet && friendsOn && view && (
    <div className="absolute inset-0 z-[80500]">
      <button type="button" aria-label="招待を閉じる" className="absolute inset-0 bg-slate-950/55" onClick={() => setInviteSheet(false)} />
      <div data-rhythm-multi-invite-sheet className="absolute inset-x-0 bottom-0 flex max-h-[80%] flex-col gap-2 overflow-y-auto rounded-t-2xl border-t border-pink-400/40 bg-slate-900 p-3 shadow-2xl landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:max-h-full landscape:w-[min(420px,55%)] landscape:rounded-none landscape:rounded-l-2xl landscape:border-l landscape:border-t-0" style={{ paddingBottom: 'calc(.75rem + var(--mh-sa-bottom))' }}>
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="text-xl">💌</span>
          <b className="min-w-0 flex-1 truncate text-base font-black text-pink-100">フレンド一覧から呼ぶ</b>
          <button type="button" onClick={() => setInviteSheet(false)} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black">閉じる</button>
        </div>
        {inviteListBody}
      </div>
    </div>
  );
  // チャット欄。外側(暗いところ)を押しても閉じる。縦画面は下から8割、横画面は右半分を高さいっぱい
  // 「◯◯に聞く」の相手は、呼んだマスモンだけ。助手(m.as がある)には、そこで答える会話が無いので外す(2026-11-07 マモリと決めた)
  const askBuddy = view ? (view.myCpus || []).map((c) => view.members.find((m) => m.id === c.id)).find((m) => m && !m.as) : null;
  const askBuddyName = askBuddy ? (askBuddy.name || 'マスモン') : '';
  const chatSheet = chatOpen && view && (
    <div data-rhythm-multi-chat-layer {...(chatVV ? { 'data-kb': '1', ...(chatVV.height < 420 ? { 'data-kb-small': '1' } : {}) } : {})} className="absolute inset-0 z-[80000]" style={chatVV ? { position: 'fixed', top: chatVV.top, left: chatVV.left, width: chatVV.width, height: chatVV.height, right: 'auto', bottom: 'auto' } : undefined}>
      <button type="button" aria-label="チャットを閉じる" className="absolute inset-0 bg-slate-950/55" onClick={() => setChatOpen(false)} />
      <div data-rhythm-multi-chat-sheet style={chatVV ? { height: '100%', maxHeight: '100%', borderRadius: 0 } : undefined} className="absolute inset-x-0 bottom-0 flex h-[80%] flex-col rounded-t-2xl border-t border-cyan-400/40 bg-slate-900 p-2.5 shadow-2xl landscape:inset-y-0 [[data-mh-view-rotation=true]_&]:inset-y-0 landscape:left-auto [[data-mh-view-rotation=true]_&]:left-auto landscape:right-0 [[data-mh-view-rotation=true]_&]:right-0 landscape:h-full [[data-mh-view-rotation=true]_&]:h-full landscape:w-[50%] [[data-mh-view-rotation=true]_&]:w-[50%] landscape:rounded-none [[data-mh-view-rotation=true]_&]:rounded-none landscape:rounded-l-2xl [[data-mh-view-rotation=true]_&]:rounded-l-2xl landscape:border-l [[data-mh-view-rotation=true]_&]:border-l landscape:border-t-0 [[data-mh-view-rotation=true]_&]:border-t-0 landscape:pt-[calc(.6rem+var(--mh-sa-top))] [[data-mh-view-rotation=true]_&]:pt-[calc(.6rem+var(--mh-sa-top))]" style={{ paddingBottom: 'calc(.6rem + var(--mh-sa-bottom))' }}>
        <RhythmMultiChatPanel view={view} phase={room ? room.phase : ''} members={view.members} resolveIconUrl={resolveIconUrl} onClose={() => setChatOpen(false)} askName={askBuddyName} talkTip={!talkTipSeen && askBuddyName ? askBuddyName : ''} onTalkTipClose={closeTalkTip} />
      </div>
    </div>
  );
  const countdownLayer = countdown && (
    <div data-rhythm-multi-countdown className="absolute inset-0 z-[90000] flex flex-col items-center justify-center bg-slate-950/90">
      <small className="text-[11px] font-black tracking-widest text-slate-400">LIVE START</small>
      <p className="px-4 text-center text-base font-black text-cyan-200">{songById(countdown.info.songId) ? <RhythmSongName song={songById(countdown.info.songId)}/> : ''}</p>
      <b className="text-8xl font-black text-white">{Math.max(1, countdown.left)}</b>
    </div>
  );

  const members = view ? view.members : [];
  const phase = room ? room.phase : 'matching';
  const participant = !!room && room.participants.includes(view.selfId);
  const team = room && room.round && (phase === 'playing' || phase === 'result') ? rhythmMultiTeamResult(members, room.round, room.participants, phase === 'result') : null;
  // 結果を見せる: 自分が参加したライブで、だれかが終わっていて、まだ「次へ」を押していないとき
  const showResult = !!team && participant && view.resultSeen !== room.round && (phase === 'result' || (me && me.res && me.res.startId === room.round));
  // 部屋の音(F2 人・マスモンが加わった / F3 MVP の発表)。部屋の全員の画面で、それぞれ1回
  const joinCueRef = React.useRef({ code: '', seen: new Set() });
  const memberIdsKey = view ? view.members.map((m) => m.id).join(',') : '';
  React.useEffect(() => {
    if (!view) return;
    if (rhythmMultiJoinCue(joinCueRef.current, view.code, view.members.map((m) => m.id), view.selfId)) { try { RHYTHM_NOTE_SE_RUNTIME.playCue('join'); } catch (_) { /* 音が出なくても続ける */ } }
  }, [view && view.code, memberIdsKey]);
  const mvpCueRef = React.useRef({ round: '' });
  const mvpCueKey = rhythmMultiMvpCueRound({ round: mvpCueRef.current.round }, room && room.round, showResult, !!(team && team.waiting), team && team.mvpId);
  React.useEffect(() => {
    if (!mvpCueKey || mvpCueRef.current.round === mvpCueKey) return;
    mvpCueRef.current.round = mvpCueKey;
    try { RHYTHM_NOTE_SE_RUNTIME.playCue('mvp'); } catch (_) { /* 音が出なくても続ける */ }
  }, [mvpCueKey]);
  // ①モードえらび(2026-10-03・ユーザー指示「モンビーを始めたときにまずモード選択画面」「ソロモード、マルチモード、
  // マスモン選択などいれられる場所を作る」「マルチのベテランはなくしていい」。参考はプロセカの SELECT ROOM)。
  // ここは RHYTHM_MODE_SELECT の画面として描く(modeSelect を受け取ったとき)。部屋に入ったら onRoomEntered で
  // RHYTHM_MULTI へ移る。RHYTHM_MULTI で部屋を出たら(view が無くなったら)モードえらびへ戻す(下の useEffect)。
  // 横画面では左にソロライブ（助手とひとこと）、右にほかの遊び方を並べる
  if (!view && !searching && modeSelect) {
    const ms = modeSelect;
    // この舞台に立つのは選択中の助手(41-home-refresh-battle.jsx の homeRefreshEntryStandSrc)。立ち絵表示の設定・コメント・部屋の枠には触れない。
    const entryArt = !!(ms.showArt && ms.assistant);
    const entryNav = !ms.backgroundRun && !ms.exiting && !ms.overlayOpen && !beatRankOpen &&
      !freeOpen && !privateOpen && !recordOpen && !beatListOpen && !beatPick && !beatPickFriend &&
      typeof ms.onHomeRefreshNavigate === 'function' && typeof HomeRefreshNav === 'function';
    const tile = 'flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 leading-none';
    const assistToggles = (cls, withLabel) => <ModeSelectAssistToggles assistant={ms.assistant} showArt={ms.showArt} showComment={ms.showComment} onToggle={ms.onToggleAssistant} cls={cls} withLabel={withLabel} />;
    // 横画面の切り欠き(カメラの欠け)に、左の助手の欄・戻る・🔄 が入らないよう、左右に安全な余白(--mh-sa-left/right)を取る(2026-11-28)。
    //   縦・PC・🔄横は 0 なので今までどおり。舞台の飾り(RhythmModeSelectStage)は absolute なので画面いっぱいのまま
    return (
      <main data-rhythm-mode-select data-rhythm-multi-step="rooms" data-rbt-hub={homeRefreshOn() && rankHubOpen ? '1' : undefined} className={`${shell} mhms-stage${homeRefreshOn() ? ' mhbr-refit' : ''}`} style={{ paddingLeft: 'var(--mh-sa-left, 0px)', paddingRight: 'var(--mh-sa-right, 0px)' }}>
        <style data-rhythm-mode-v2-skin>{RHYTHM_MODE_SELECT_V2_CSS}</style>
        <RhythmModeSelectStage />
        <header className="relative z-10 flex shrink-0 items-center gap-1.5 border-b border-fuchsia-300/20 bg-slate-950/70 px-2 py-1" style={{ paddingTop: 'calc(0.25rem + var(--mh-sa-top))' }}>
          {/* 戻るとHOMEへ。裏でクイック∞周回が回っているときは、締めてから戻る(曲えらびにあった戻るボタンの役目をここへ移した) */}
          <button data-rhythm-back data-quick-run-finishing={ms.backgroundRun ? '1' : undefined} data-quick-run-exiting={ms.exiting ? '1' : undefined} disabled={!!ms.exiting}
            type="button" aria-label={ms.exiting ? '周回を終えています' : ms.backgroundRun ? '周回を終えてホームへ戻る' : '戻る'} onClick={ms.onExit}
            className={`min-h-[44px] min-w-[44px] shrink-0 rounded-xl font-black ${ms.exiting ? 'text-amber-300/60' : ms.backgroundRun ? 'text-amber-200' : 'text-lg text-slate-300'}`}>
            {ms.backgroundRun ? <span className="text-[10px] leading-tight">⏹<br />終了</span> : '←'}
          </button>
          <div className="min-w-0 flex-1 leading-none">
            {homeRefreshOn() ? <div className="mhbr-title-row">
            <b className="mhms-title block truncate text-lg font-black leading-tight tracking-wider">モンヒロビート</b>
            <small className="mhbr-subtitle">モード選び</small>
            </div> : <>
            <small className="block truncate text-[8px] font-black tracking-[0.2em] text-fuchsia-300 max-[359px]:tracking-normal">MONBEAT ・ SELECT MODE</small>
            <b className="mhms-title block truncate text-lg font-black leading-tight tracking-wider">モード選び</b>
            </>}
            {/* ビートランク(2026-10-29 社長)。立ち絵を小さくしないよう、上の帯に細い1行で出す(ボタンの列には置かない)。
                ビートPと同じ行に、小さい札で並べる(2段にすると帯が高くなり、縦画面で立ち絵の枠が画面の半分を割った・2026-10-30)。
                押すと詳しい画面(ランクごとのごほうびの一覧)が開く(2026-10-30 社長「報酬が全部見れるように」。カードランクと同じ) */}
            {(ms.beatPointText || Number.isFinite(ms.beatRankXp)) && (
              <div className="mt-0.5 flex min-w-0 items-center gap-2">
                {ms.beatPointText && <small data-rhythm-beat-point-balance className="block min-w-0 shrink truncate text-[9px] font-black text-violet-200/90">{ms.beatPointText}</small>}
                {Number.isFinite(ms.beatRankXp) && <div role="button" tabIndex={0} data-beat-rank-open aria-label="ビートランク。詳しく見る" className="min-w-0 flex-1 cursor-pointer active:scale-[.98] [&_[role=progressbar]]:min-w-[12px]"
                  onClick={() => { Audio_.fgSe.tap(); setBeatRankOpen(true); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); Audio_.fgSe.tap(); setBeatRankOpen(true); } }}><PlayerRankStrip kind="beat" xp={ms.beatRankXp} size="xs"/></div>}
              </div>
            )}
          </div>
          {quickRunInfo && <RhythmQuickRunPill info={quickRunInfo} onRestart={onRestartQuickRun} onResume={onResumeQuickRun} widthClass="max-w-[42%]" />}
          <RhythmOrientationButton/>
        </header>
        {beatRankOpen && Number.isFinite(ms.beatRankXp) && <PlayerRankDetail kind="beat" xp={ms.beatRankXp} rewardsOf={beatRankRewardItems}
          how="曲を遊ぶと経験値がたまります。難しい難易度ほど多く、HELL が1番多くたまります。その日初めてクリアした1曲は +30 です。" onClose={() => setBeatRankOpen(false)}/>}
        {ms.exiting && <div data-quick-run-exit-overlay className="absolute inset-0 z-[90000] flex items-center justify-center bg-slate-950/60 px-6 text-center"><b className="text-sm font-black text-amber-200">周回を終えています…</b></div>}
        {/* 縦は1列、横は左のソロライブと右の遊び方。情報が増えたときは本文だけ送れる。 */}
        <div data-mode-v2-body className="relative z-[1] flex min-h-0 flex-1 flex-col overflow-y-auto">
          <div data-mode-v2-board className="shrink-0">
            {friendsOn && friendInvites.length > 0 && (
              <section data-rhythm-multi-friend-invites className={`${card} space-y-2 border-pink-400/60`}>
                <h3 className="text-xs font-black text-pink-200">フレンドからの招待</h3>
                {friendInvites.map((invite) => (
                  <div key={invite.senderId} className="flex items-center gap-2 rounded-lg bg-slate-950/60 px-2 py-1.5">
                    <span className="min-w-0 flex-1 break-words text-[13px] font-black leading-snug">{friendNameOf(invite.senderId)}さんが部屋に誘っています</span>
                    <button data-rhythm-multi-friend-join type="button" className={`${btn} shrink-0 bg-pink-700 text-xs`} onClick={() => joinFromInvite(invite)}>参加する</button>
                  </div>
                ))}
              </section>
            )}
            <div data-mode-v2-grid data-rhythm-mode-grid={ms.multi ? '1' : undefined} className={`grid gap-2 ${ms.multi ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {/* ビートクエスト(見る印の端末だけ・本体が onHub を渡す): ボタンの並びの先頭(社長 12/13)。印が無い端末は今の並びのまま */}
              {ms.multi && ms.onDungeon && ms.onHub && typeof RhythmBeatHubTile === 'function' ? <RhythmBeatHubTile onHub={ms.onHub} /> : null}
              {/* ソロ: いつもの曲えらびへ */}
              <div data-mode-v2-solo-stage>
                {homeRefreshOn() ? (
                <button data-rhythm-mode-solo type="button" onClick={ms.onSolo} aria-label="ソロライブ：曲を選ぶ"
                  className="mhms-card mhms-in text-left active:scale-[.99]" style={{ animationDelay: '.05s' }}>
                  <span className="mhbr-stage" aria-hidden="true">
                    <img className="mhbr-scene" src="images/home-refresh/scenes/beat.webp" alt="" draggable={false}/>
                    {entryArt && <>
                      <EntranceStand data-mode-v2-hero-stand data-rhythm-mode-assistant-art src={homeRefreshEntryStandSrc(ms.assistant)}/>
                      <img data-beat-entry-illumine className="mhbr-guest" src={ILLUMINE_IMG} alt="" draggable={false}/>
                      <span className="mhbr-name">{ms.assistant.name}</span>
                    </>}
                  </span>
                  <span className="mhbr-entry-line">
                    <span data-mode-v2-hero-copy><b className="block">ソロライブ</b><small className="block">{jaWrap('ひとりで、好きな曲を演奏')}</small></span>
                    <span aria-hidden="true" className="mhbr-entry-arrow">›</span>
                  </span>
                </button>
                ) : (
                <button data-rhythm-mode-solo type="button" onClick={ms.onSolo}
                  className="mhms-card mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br from-yellow-200 via-amber-300 to-orange-400 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2" style={{ animationDelay: '.05s' }}>
                  <span aria-hidden="true" className="mhms-mark">SOLO LIVE</span>
                  <span aria-hidden="true" className="mhms-ico relative text-3xl leading-none portrait:text-2xl">🎵</span>
                  <span aria-hidden="true" className="mode-hero-target">›</span>
                  <span data-mode-v2-hero-copy><b className="block font-black leading-tight">ソロライブ</b><small className="block font-black leading-tight">ひとりで好きな曲を演奏</small></span>
                  {ms.assistant && ms.showArt && ms.assistant.image
                    ? <RhythmModeHeroStand src={ms.assistant.image}/> : null}
                </button>
                )}
                {ms.multi && beatAssistants.length > 0 && ms.assistant && ms.showArt && (
                  <div data-mode-v2-hero-visitors data-rhythm-beat-art-corner>
                    <small className="whitespace-nowrap text-[10px] font-black text-pink-100">練習中</small>
                    <RhythmBeatVisitorFaces where="art" assistants={beatAssistants} max={3} size={32} onPick={setBeatPick} onMore={() => setBeatListOpen(true)} />
                  </div>
                )}
                {(ms.onToggleAssistant || (ms.assistant && ms.showComment)) && (
                  <div data-mode-v2-hero-foot>
                    {ms.assistant && ms.showComment && (
                      <p data-rhythm-mode-assistant-line className="text-white" style={{ ...JA_WRAP_STYLE, '--mode-assist-accent': ms.assistant.accent }}>
                        {/* 名前のあとに折り目を置く。無いと「名前+台詞の頭」がひと続きの長い言葉になり、320幅で「ソロライブなら／、」と読点が行の頭に来た(2026-12-22) */}
                        <b style={{ color: ms.assistant.accent }}>{ms.assistant.name}</b><wbr/>{jaWrap(ms.assistant.text)}
                      </p>
                    )}
                    {assistToggles('justify-end', false)}
                  </div>
                )}
              </div>
              {ms.multi && <section data-mode-v2-group="multi" aria-label="みんなで遊ぶ">
                <h2>みんなで遊ぶ</h2>
                {/* マルチ: フリーマッチ(だれとでも)。ベテランは無くした(2026-10-03・ユーザー指示) */}
                {ms.multi && <button data-rhythm-multi-free type="button" onClick={() => { setMessage(''); setFreeList(false); setFreeOpen(true); }}
                  className="mhms-card free mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 max-[359px]:gap-0.5 bg-gradient-to-br from-pink-300 via-fuchsia-400 to-violet-500 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2" style={{ animationDelay: '.12s' }}>
                  <span aria-hidden="true" className="mhms-mark">FREE MATCH</span>
                  {/* 320幅では3行(題・説明・待ち人数)が札の下の端で切れていた。細い端末だけ絵文字を小さくし、間を詰める(2026-10-26 カゲあつ) */}
                  <span aria-hidden="true" className="mhms-ico relative text-3xl leading-none portrait:text-2xl">🎮</span>
                  <span className="relative min-w-0"><b className="block text-[18px] font-black italic leading-tight">フリーマッチ</b><small className="block text-[10px] font-black leading-tight text-slate-900/80" style={JA_LABEL_STYLE}>{homeRefreshOn() ? jaWrap(`最大${RHYTHM_MULTI_ROOM_MAX}人で協力`) : jaWrap(`だれとでも最大${RHYTHM_MULTI_ROOM_MAX}人で協力`)}</small>{!homeRefreshOn() && <RhythmMultiLobbyCount />}</span>
                  {homeRefreshOn() && <RhythmMultiLobbyCount />}
                  {/* いまモンヒロビートにいる人(フレンド・立ち絵を出していないときは練習中の助手も)。札の幅いっぱいの行に、顔と名前の札で(2026-12-20 社長「もっと見やすく」) */}
                  <RhythmFreeCardPeople assistants={ms.assistant && ms.showArt ? [] : beatAssistants} friends={beatFriends} max={3}
                    onPick={setBeatPick} onMore={() => setBeatListOpen(true)} resolveIconUrl={resolveIconUrl} />
                </button>}
                {/* プライベートルーム: 友だちと遊ぶ。作成と、コードを入れての入室は、押すと開くシートへ(2026-10-07・「ダサいので一新して」) */}
                {ms.multi && <button data-rhythm-mode-private data-rhythm-mode-private-open type="button" onClick={() => { setMessage(''); setPrivateOpen(true); }}
                  className="mhms-card private mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br from-sky-200 via-sky-400 to-blue-500 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2" style={{ animationDelay: '.2s' }}>
                  <span aria-hidden="true" className="mhms-mark">PRIVATE</span>
                  <span aria-hidden="true" className="mhms-ico relative text-3xl leading-none portrait:text-2xl">🔑</span>
                  <span className="relative min-w-0"><b className="block text-[18px] font-black italic leading-tight">プライベート</b><small className="block text-[10px] font-black leading-tight text-slate-900/80" style={JA_LABEL_STYLE}>{homeRefreshOn() ? jaWrap('フレンドと遊ぶ') : jaWrap('合言葉でフレンドと遊ぶ')}</small></span>
                </button>}
              </section>}
              {ms.multi && <section data-mode-v2-group="solo-side" aria-label="挑戦と順位">
                <h2>挑戦と順位</h2>
                {/* ビートダンジョン(2026-12-10): ダンジョンと無限回廊の2枚。公開の印かデバッグの見る印のときだけ(本体が onDungeon を渡す) */}
                {/* ビートクエスト(2026-12-11 段1・r1211-022): 見る印の端末だけ、2枚を「ビートダンジョン」1枚にまとめる(本体が onHub を渡す) */}
                {/* 見る印の端末は、ビートクエストの帯をいちばん上に出す(社長 12/13「ビートクエストを1番上にして、その下にソロライブとか」)ので、ここには出さない */}
                {/* 追記53(社長 12/15・本番も「今まとめる」): 無限回廊をダンジョンの段「無限」にまとめた「ダンジョン」1枚 */}
                {ms.multi && ms.onDungeon && ms.onHub && typeof RhythmBeatHubTile === 'function' ? (typeof RhythmDungeonModeTiles === 'function' ? <RhythmDungeonModeTiles one onDungeon={ms.onDungeon} onEndless={ms.onEndless} bestRecords={ms.bestRecords} /> : null)
                  : ms.multi && ms.onDungeon && typeof RhythmDungeonModeTiles === 'function' && <RhythmDungeonModeTiles one onDungeon={ms.onDungeon} onEndless={ms.onEndless} bestRecords={ms.bestRecords} />}
                {/* ランキング: 全国ランキングとマスモンランキング */}
                {ms.multi && <button data-rhythm-mode-ranking type="button" onClick={() => openRankHub('national')}
                  className="mhms-card rank mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br from-lime-200 via-emerald-300 to-teal-500 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2" style={{ animationDelay: '.24s' }}>
                  <span aria-hidden="true" className="mhms-mark">RANKING</span>
                  <span aria-hidden="true" className="mhms-ico relative text-3xl leading-none portrait:text-2xl">🏆</span>
                  <span className="relative min-w-0"><b className="block text-[18px] font-black italic leading-tight">ランキング</b><small className="block text-[10px] font-black leading-tight text-slate-900/80" style={JA_LABEL_STYLE}>{homeRefreshOn() ? jaWrap('全国とマスモン') : jaWrap('全国とマスモンの順位')}</small></span>
                </button>}
              </section>}
            </div>
            {message && !privateOpen && <p data-rhythm-multi-message className="text-[12px] font-black text-rose-300">{message}</p>}
            {ms.multi && !buddyIntroSeen && masuMons.length > 0 && (
              <section data-rhythm-buddy-intro className="mhms-in flex flex-wrap items-center gap-2 rounded-2xl border border-lime-300/60 bg-lime-950/80 p-2.5">
                <span aria-hidden="true" className="text-2xl leading-none">🎵</span>
                <p className="min-w-[15em] flex-1 text-[11px] font-black leading-snug text-lime-100" style={JA_WRAP_STYLE}>{jaWrap('マスモンを、マルチの部屋に呼べるようになりました。部屋の中の「マスモンを呼ぶ」から呼べて、一緒に遊ぶほどビートLvが上がります')}</p>
                <span className="ml-auto flex shrink-0 gap-2">
                  <button type="button" onClick={() => closeBuddyIntro(true)} className="min-h-[44px] shrink-0 rounded-xl bg-lime-400 px-2.5 text-xs font-black text-slate-950">育ち具合を見る</button>
                  <button type="button" onClick={() => closeBuddyIntro(false)} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-2.5 text-[11px] font-black">閉じる</button>
                </span>
              </section>
            )}
            {ms.multi && buddyIntroSeen && !rankIntroSeen && (
              <section data-rhythm-buddy-rank-intro className="mhms-in flex flex-wrap items-center gap-2 rounded-2xl border border-lime-300/60 bg-lime-950/80 p-2.5">
                <span aria-hidden="true" className="text-2xl leading-none">🏆</span>
                <p className="min-w-[15em] flex-1 text-[11px] font-black leading-snug text-lime-100" style={JA_WRAP_STYLE}>{jaWrap('「ランキング」に「マスモンランキング」ができました。育てたマスモンのビートLvと最高スコアの順位が見られます')}</p>
                <span className="ml-auto flex shrink-0 gap-2">
                  <button type="button" onClick={() => closeRankIntro(true)} className="min-h-[44px] shrink-0 rounded-xl bg-lime-400 px-2.5 text-xs font-black text-slate-950">見てみる</button>
                  <button type="button" onClick={() => closeRankIntro(false)} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-2.5 text-[11px] font-black">閉じる</button>
                </span>
              </section>
            )}
            {/* マスモンを呼べる回数。1日の無料ぶんの残りと、セッション券の枚数(部屋の「マスモンを呼ぶ」で使う) */}
            {ms.multi && (
              <div data-rhythm-mode-session className="mhms-in -my-1 flex items-center justify-center gap-x-2 whitespace-nowrap px-1 text-[10px] leading-none">
                <b className="font-black text-lime-200">🎶 マスモンのセッション</b>
                <RhythmBuddyAllowance freeLeft={rhythmBuddyFreeLeft(buddyStoreState, buddyDayKey)} tickets={buddyTickets} compact className="text-slate-200" />
              </div>
            )}
            {/* マスモン・遊びかた・オプション(曲えらびの上の帯から、マスモンと遊びかたをここへ移した) */}
            <div data-mode-v2-dock aria-label="メニュー" className={`mhms-in grid gap-2 ${ms.multi ? 'grid-cols-5 gap-1.5' : 'grid-cols-3'}`} style={{ animationDelay: '.28s' }}>
              <button data-rhythm-demo-monsters type="button" aria-label={`マスモン設定(${ms.monsterCount}/${ms.monsterMax}体)`} onClick={ms.onMonsters} className={`${tile} mhms-glass min-w-0 text-fuchsia-100`}>
                <span data-rhythm-demo-monsters-faces aria-hidden="true" className="flex h-6 items-center">{ms.monsterFaces.length
                  ? ms.monsterFaces.map((face, i) => <span key={face.id} className="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-fuchsia-200/70 bg-slate-950" style={i ? { marginLeft: '-7px' } : undefined}>{face.src && <img src={face.src} style={monsterArtStyle(face.src, undefined, "h-full w-full object-cover")} alt="" draggable={false} className="h-full w-full object-cover" />}</span>)
                  : <span className="text-lg leading-none">👾</span>}</span>
                <span className="whitespace-nowrap text-[10px] font-black">マスモン {ms.monsterCount}/{ms.monsterMax}</span>
              </button>
              <button data-rhythm-demo-help type="button" onClick={ms.onHelp} className={`${tile} mhms-glass min-w-0 text-amber-100`}>
                <span aria-hidden="true" className="text-lg leading-none">📖</span><span className="text-[11px] font-black">遊びかた</span>
              </button>
              {ms.multi && <button data-rhythm-mode-record type="button" onClick={() => setRecordOpen(true)} className={`${tile} mhms-glass min-w-0 text-emerald-100`}>
                <span aria-hidden="true" className="text-lg leading-none">📜</span><span className="text-[11px] font-black">記録</span>
              </button>}
              {ms.multi && onOpenMasuBeat && <button data-rhythm-mode-buddy type="button" onClick={onOpenMasuBeat} className={`${tile} mhms-glass min-w-0 text-lime-100`}>
                <span aria-hidden="true" className="text-lg leading-none">📈</span><span className="text-[11px] font-black">ビートLv</span>
              </button>}
              <button data-rhythm-mode-options type="button" onClick={ms.onOptions} className={`${tile} mhms-glass min-w-0 text-cyan-100`}>
                <span aria-hidden="true" className="text-lg leading-none">⚙️</span><span className="whitespace-nowrap text-[11px] font-black">オプション</span>
              </button>
            </div>
          </div>
        </div>
        {entryNav ? <HomeRefreshNav active={null} onNavigate={ms.onHomeRefreshNavigate}/>
          : <div aria-hidden="true" className="shrink-0" style={{ height: 'var(--mh-sa-bottom)' }}/>}
        {recordOpen && <RhythmMultiRecordSheet songName={(id) => { const song = songById(id); return song ? rhythmSongFullName(song) : '(曲)'; }} onClose={() => setRecordOpen(false)} />}
        {buddySheetLayer}
        {buddyRefundNote && <div data-rhythm-buddy-refund role="status" className="pointer-events-none absolute inset-x-3 top-3 z-[86000] mx-auto max-w-sm rounded-xl border border-lime-300/60 bg-slate-950/90 px-3 py-2 text-center text-xs font-black leading-snug text-lime-100 shadow-lg" style={{ marginTop: 'var(--mh-sa-top)' }}>{buddyRefundNote}</div>}
        <RhythmBeatPresenceList open={beatListOpen} assistants={beatAssistants} friends={beatFriends} resolveIconUrl={resolveIconUrl}
          onClose={() => setBeatListOpen(false)} onPick={(p) => { setBeatListOpen(false); setBeatPick(p); }} />
        <RhythmBeatPresenceSheet pick={beatPick} friend={beatPickFriend} onClose={() => setBeatPick(null)} onCallAssistant={beatCallAssistant}
          onJoinRoom={beatJoinRoom} onInvite={beatInviteFriend} resolveIconUrl={resolveIconUrl} />
        {/* フリーマッチ: 部屋を作る / 部屋に入る(一覧) / おまかせで入る(2026-11-07 社長「部屋を作ると入るで一覧が見れるような感じ」) */}
        {freeOpen && (
          <div className="absolute inset-0 z-[85000]">
            <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/70" onClick={() => { setFreeOpen(false); setFreeList(false); }} />
            {/* 横は右に浮かせた札で、高さは中身に合わせる(点検 N31: 画面の高さいっぱいで下の6〜7割が空いていた)。右の切り欠きもよける */}
            <div data-rhythm-mode-free-sheet className="absolute inset-x-0 bottom-0 flex max-h-[90%] flex-col gap-3 overflow-y-auto rounded-t-3xl border-t border-fuchsia-300/40 bg-slate-900 p-4 shadow-2xl landscape:inset-y-auto landscape:bottom-auto landscape:left-auto landscape:top-3 landscape:right-[calc(.75rem+var(--mh-sa-right))] landscape:max-h-[calc(100%-1.5rem)] landscape:w-[min(420px,60%)] landscape:rounded-3xl landscape:border" style={{ paddingBottom: 'calc(1rem + var(--mh-sa-bottom))' }}>
              <style data-monbeat-lobby-look>{RHYTHM_MULTI_FREE_LOBBY_LOOK}</style>
              <div data-monbeat-lobby-head className="flex items-center gap-2">
                <span aria-hidden="true" className="text-2xl leading-none">🎮</span>
                <div className="min-w-0 flex-1 leading-tight"><b className="block text-base font-black text-fuchsia-100">フリーマッチ</b><small className="block text-[11px] font-bold text-slate-400">だれとでも最大{RHYTHM_MULTI_ROOM_MAX}人で協力</small></div>
                <button type="button" onClick={() => { setFreeOpen(false); setFreeList(false); }} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black">閉じる</button>
              </div>
              {rejoinButton}
              {/* フレンドがいます(2026-11-08)。部屋を開いているフレンドは「入る」、いるが部屋の無いフレンドは「作って誘う」 */}
              {!freeList && (() => {
                const list = beatFriendsOf(Array.isArray(freeRooms) ? freeRooms : []).filter((f) => f.kind === 'room' || f.kind === 'here');
                if (!list.length) return null;
                return (
                  <section data-rhythm-free-friends className="rounded-2xl border-2 border-emerald-400/80 bg-emerald-950/60 px-3 py-2">
                    <b className="block text-[11px] font-black text-emerald-300">🤝 フレンドがいます</b>
                    {list.map((f) => (
                      <div key={f.otherId} data-rhythm-free-friend={f.otherId} data-rhythm-free-friend-kind={f.kind} className="mt-1.5 flex items-center gap-2">
                        <span className="block h-[34px] w-[34px] shrink-0 overflow-hidden rounded-full border-2 bg-slate-950" style={{ borderColor: f.kind === 'room' ? '#34d399' : '#38bdf8' }}>
                          {f.icon && typeof resolveIconUrl === 'function' ? <img src={resolveIconUrl(f.icon)} alt="" draggable={false} className="h-full w-full object-cover" /> : <span className="grid h-full w-full place-items-center" aria-hidden="true">🙂</span>}
                        </span>
                        <span className="min-w-0 flex-1 leading-tight">
                          <b className="block truncate text-[13px] font-black text-white">{f.kind === 'room' ? `${f.userName} さんの部屋` : `${f.userName} さん`}</b>
                          <small className="block truncate text-[10px] font-bold text-slate-300">{f.kind === 'room' ? `${f.room.n}/${RHYTHM_MULTI_ROOM_MAX}人${f.room.ph === 'select' ? '・曲選び中' : '・待合い'}` : 'モンヒロビートにいる・部屋はまだ'}</small>
                        </span>
                        {f.kind === 'room'
                          ? <button type="button" data-rhythm-free-friend-join={f.room.code} onClick={() => joinFreeRoom(f.room.code)} className="min-h-[40px] shrink-0 rounded-xl bg-emerald-500 px-4 text-[13px] font-black text-white">入る</button>
                          : <button type="button" data-rhythm-free-friend-invite={f.otherId} onClick={() => beatInviteFriend(f.otherId)} className="min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-sky-600 px-3 text-[13px] font-black text-white">作って誘う</button>}
                      </div>
                    ))}
                  </section>
                );
              })()}
              {!freeList && <RhythmWatchRoomList songs={songs} resolveIconUrl={resolveIconUrl} friendIds={new Set((roster || []).map((f) => f.otherId))}
                onWatch={(code) => { setMessage(''); setFreeOpen(false); setFreeList(false); RHYTHM_WATCH.start(code, { joinable: true, name: profile.name }); }} />}
              {freeList
                ? <RhythmMultiRoomList onJoin={joinFreeRoom} onWatch={(code) => { setMessage(''); RHYTHM_WATCH.start(code, { joinable: true, name: profile.name }); }} onCreate={createFree} onBack={() => setFreeList(false)} resolveIconUrl={resolveIconUrl} />
                : <div data-monbeat-lobby-actions className="flex flex-col gap-2">
                  <button type="button" data-rhythm-multi-free-create data-rhythm-multi-free-create-hot={freeRoomCount === 0 ? '1' : undefined} onClick={createFree} className={`flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-gradient-to-b from-fuchsia-500 to-violet-700 px-4 text-left active:scale-[.98] ${freeRoomCount === 0 ? 'ring-4 ring-amber-300 shadow-[0_0_18px_rgba(252,211,77,.6)]' : ''}`}>
                    <span aria-hidden="true" className="text-2xl">🏠</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-base font-black">部屋を作る</b><small className="block text-[11px] font-bold opacity-90" style={JA_WRAP_STYLE}>{jaWrap('自分の部屋を作って、人が来るのを待つ')}</small></span></button>
                  <button type="button" data-rhythm-multi-free-list-open onClick={() => setFreeList(true)} className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-gradient-to-b from-sky-500 to-blue-700 px-4 text-left active:scale-[.98]">
                    <span aria-hidden="true" className="text-2xl">🚪</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-base font-black">部屋に入る</b><small className="block text-[11px] font-bold opacity-90" style={JA_WRAP_STYLE}>{jaWrap('いま開いている部屋の一覧から選ぶ')}</small>
                      <small data-rhythm-multi-free-room-count={freeRoomCount == null ? '' : String(freeRoomCount)} className="mt-1 flex items-center gap-1.5 text-[12px] font-black">
                        {freeRoomCount == null ? <span className="text-sky-100/80">部屋を探しています…</span>
                          : freeRoomCount === 0 ? <span className="text-amber-200">いま部屋はありません → 部屋を作ろう</span>
                          : <><span className="flex">{freeRooms.slice(0, 3).map((r, n) => <span key={r.code} className="h-6 w-6 shrink-0 overflow-hidden rounded-full border border-white/70 bg-slate-900" style={n ? { marginLeft: '-6px' } : undefined}><RhythmMultiAvatar m={{ icon: r.hi }} resolveIconUrl={resolveIconUrl} sizeClass="h-6 w-6" small /></span>)}</span>
                            <span className="text-lime-200">🟢 {freeRoomCount}部屋 待っています</span></>}
                      </small></span></button>
                  <button type="button" data-rhythm-multi-free-auto onClick={() => { setFreeOpen(false); searchRoom('free'); }} className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-slate-700 px-4 text-left active:scale-[.98]">
                    <span aria-hidden="true" className="text-xl">⚡</span><span className="min-w-0 flex-1 leading-tight"><b className="block text-[15px] font-black">おまかせで入る</b><small className="block text-[11px] font-bold opacity-90" style={JA_WRAP_STYLE}>{jaWrap('空いている部屋に自動で入る')}</small></span></button>
                </div>}
              {message && <p data-rhythm-multi-message className="text-[12px] font-black text-rose-300">{message}</p>}
            </div>
          </div>
        )}
        {/* プライベートルーム: 部屋をつくる / 合言葉で入る(2026-10-07。もとは欄の中に作成・コード・入室を並べていた) */}
        {privateOpen && (
          <div className="absolute inset-0 z-[85000]">
            <button type="button" aria-label="閉じる" className="absolute inset-0 bg-slate-950/70" onClick={() => setPrivateOpen(false)} />
            <div data-rhythm-mode-private-sheet className="absolute inset-x-0 bottom-0 flex max-h-[90%] flex-col gap-3 overflow-y-auto rounded-t-3xl border-t border-sky-300/40 bg-slate-900 p-4 shadow-2xl landscape:inset-y-auto landscape:bottom-auto landscape:left-auto landscape:top-3 landscape:right-[calc(.75rem+var(--mh-sa-right))] landscape:max-h-[calc(100%-1.5rem)] landscape:w-[min(440px,62%)] landscape:rounded-3xl landscape:border" style={{ paddingBottom: 'calc(1rem + var(--mh-sa-bottom))' }}>
              <div className="flex items-center gap-2">
                <span aria-hidden="true" className="text-2xl leading-none">🔑</span>
                <div className="min-w-0 flex-1 leading-tight"><b className="block text-base font-black text-sky-100">プライベートルーム</b><small className="block text-[11px] font-bold text-slate-400">合言葉で、フレンドだけと遊べます</small></div>
                <button type="button" onClick={() => setPrivateOpen(false)} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black">閉じる</button>
              </div>
              <section className="space-y-1.5 rounded-2xl border border-sky-300/25 bg-slate-950/50 p-3">
                <b className="block text-[13px] font-black text-white">部屋を作る</b>
                <p className="text-[11px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('合言葉(ルームコード)ができます。フレンドに伝えて入ってもらいましょう')}</p>
                <button data-rhythm-multi-create type="button" onClick={createPrivate} className="min-h-[48px] w-full rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 text-sm font-black shadow-[inset_0_1px_0_rgba(255,255,255,.35)] active:scale-[.98]">＋ 部屋を作る</button>
              </section>
              <section className="space-y-1.5 rounded-2xl border border-violet-300/25 bg-slate-950/50 p-3">
                <b className="block text-[13px] font-black text-white">合言葉で入る</b>
                <input id="rhythm-multi-code" data-rhythm-multi-code-input aria-label="ルームコード" value={codeInput} maxLength={8} autoCapitalize="characters" autoComplete="off" spellCheck={false}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  className="min-h-[52px] w-full rounded-xl border border-violet-300/30 bg-slate-950/80 px-2 text-center text-xl font-black tracking-[0.35em] text-white" placeholder="ABCD" />
                <button data-rhythm-multi-join type="button" onClick={joinPrivate} className="min-h-[48px] w-full rounded-xl bg-gradient-to-b from-violet-500 to-purple-700 text-sm font-black shadow-[inset_0_1px_0_rgba(255,255,255,.35)] active:scale-[.98]">入室する</button>
              </section>
              {message && <p data-rhythm-multi-message className="text-[12px] font-black text-rose-300">{message}</p>}
            </div>
          </div>
        )}
        {/* ランキング: 全国ランキング(いつもの画面)とマスモンランキングを、下のタブで切り替える */}
        {rankHubOpen && (
          <div data-rhythm-mode-ranking-layer className="absolute inset-0 z-[88000] flex min-h-0 flex-col bg-slate-950">
            <div className="flex min-h-0 flex-1 flex-col">
              {rankHubTab === 'national'
                ? (rankingSupport ? rankingSupport.render(() => setRankHubOpen(false)) : null)
                : rankHubTab === 'beatRank'
                ? (
                  // ビートランク(2026-10-29 社長「ビートランクは下のタブのほうがいい」)。中身は共通の PlayerRankBoard(43)
                  <div data-rhythm-beat-rank-ranking className="flex min-h-0 flex-1 flex-col" style={{ paddingTop: 'var(--mh-sa-top)' }}>
                    <div className="flex shrink-0 items-center gap-2 px-3 pt-2">
                      <button type="button" aria-label="戻る" onClick={() => setRankHubOpen(false)} className="min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300">←</button>
                      <div className="min-w-0 flex-1 leading-tight">
                        <b className="block truncate text-base font-black text-white">ビートランク</b>
                        <small className="block text-[10px] font-bold text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('モンヒロビートを遊ぶほど上がる、あなた自身のランクの順位です')}</small>
                      </div>
                    </div>
                    <div className="min-h-0 flex-1 overflow-y-auto">
                      <PlayerRankBoard kind="beat" fetchTop={sbFetchBeatRanks} fetchMine={async () => sbFetchBeatRankMine(await ensureBreederId())}
                        renderIcon={rankingSupport && rankingSupport.breederIcon} selfXp={Number(ms.beatRankXp) || 0} onPlay={ms.onSolo ? () => { setRankHubOpen(false); ms.onSolo(); } : null} />
                    </div>
                  </div>
                )
                : <RhythmBuddyRankingBoard renderBreederIcon={rankingSupport && rankingSupport.breederIcon} selfName={myProfile().name} onClose={() => setRankHubOpen(false)} friendIds={friendsOn ? (roster || []).map((f) => f.otherId) : null} onGoRoom={() => { setRankHubOpen(false); setMessage(''); setFreeList(false); setFreeOpen(true); }} />}
            </div>
            <div data-rhythm-mode-ranking-tabs className="flex shrink-0 gap-2 border-t border-white/10 bg-slate-900 px-3 pt-2" style={{ paddingBottom: 'calc(0.5rem + var(--mh-sa-bottom))' }}>
              {/* 320幅で「マスモンランキ／ング」と言葉の途中で折れていた。細い端末では字を11pxにして1行に収める(2026-10-26)。
                  ビートランクを3つ目に足した(2026-10-29)ので、入らないときは言葉の切れ目(全国／ランキング・マスモン／ランキング)でだけ2行に分ける */}
              {/* 2026-12-05 社長(本番 iPhone):「絵文字も字として折り返されて、2行・1行がばらばら」→ 飾りの絵文字をやめ(この3つに合うゲームの絵が無いので字だけ・見た目の決まり §3-5)、
                  3つとも「上の段 / 下の段」の決まった2行・同じ高さにそろえる。どの段も折らない(whitespace-nowrap)。選んでいるタブは黄のふち(§6) */}
              {[['national', ['全国', 'ランキング']], ['buddy', ['マスモン', 'ランキング']], ['beatRank', ['ビート', 'ランク']]].map(([id, words]) => (
                <button key={id} type="button" data-rhythm-mode-ranking-tab={id} aria-pressed={rankHubTab === id} aria-label={words.join('')} onClick={() => setRankHubTab(id)}
                  className={`flex h-[48px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl border px-1 text-[11px] font-black leading-[1.25] min-[360px]:text-[13px] ${rankHubTab === id ? 'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]' : 'border-white/10 bg-slate-800/70 text-slate-300'}`}>
                  {words.map((w) => <span key={w} className="block max-w-full whitespace-nowrap">{w}</span>)}</button>
              ))}
            </div>
          </div>
        )}
      </main>
    );
  }
  // RHYTHM_MULTI で部屋にいない(出た・閉じられた)ときは、すぐモードえらびへ戻す(下の useEffect が戻す。そのあいだは空の画面)
  if (!view && !searching) return <main data-rhythm-multi data-rhythm-multi-step="leaving" className={shell} />;


  // ②マッチング。上半分に5人のカード、下に部屋の情報とボタン(横画面では左右に並べる)
  if (!view || view.full || (phase === 'matching' && !countdown)) {
    const publicRoom = !!view && view.mode !== 'private';
    return (
      <main data-rhythm-multi data-rhythm-multi-step="matching" className={shell}>
        {/* 部屋の画面は下の箱に大きくコードが出るので、見出しには出さない(2026-11-22 r1119-094・点検 N23「2か所に出る」) */}
        {header('マッチング', leaveRoom, { buddy: true, noCode: true })}
        {view && view.full
          ? <div className="min-h-0 flex-1 overflow-y-auto p-3"><section data-rhythm-multi-full className={card}>
            <p className="text-sm font-black text-rose-300">このルームは満員です(最大{RHYTHM_MULTI_ROOM_MAX}人)</p>
            <button type="button" className="mhg-plate thin wide mt-2" onClick={leaveRoom}>モード選びへ戻る</button>
          </section></div>
          : <>
            <RhythmMultiMemberCards onOpen={openBuddyInfo} bubbleOf={cardBubbleOf} members={members} hostId={view ? view.hostId : ''} selfId={view ? view.selfId : ''} resolveIconUrl={resolveIconUrl} size="tall"
              badgeOf={(m) => ({ text: view && m.id === view.hostId ? 'ホスト' : '入室', cls: view && m.id === view.hostId ? 'bg-amber-400 text-slate-950' : 'bg-cyan-500 text-slate-950', sub: `Lv.${m.level}` })} />
            {/* 縦向きでは、下の欄を枠のすぐ下へ寄せる(2026-10-20 改善部 M5。390 で枠と欄のあいだが約300px 空いていた)。
                高さの上限も広げ、320×568 で「ルームを出る」が画面の外へ切れないようにする。横向きは今のまま */}
            {/* 下の欄は、上のメンバーの札の残りに縮む(2026-11-08 社長「下が少し切れてる」。札と欄の7割を足すと画面より高くなり、「ルームを出る」が下で切れていた)。入りきらないぶんは中で送る */}
            <div data-rhythm-multi-wait-panel className="max-h-[70%] min-h-0 shrink overflow-y-auto border-t border-white/10 bg-slate-950/90 p-2 landscape:mt-auto landscape:grid landscape:max-h-[58%] landscape:grid-cols-2 landscape:gap-2 landscape:[@media(min-height:600px)]:mt-0 landscape:[@media(min-height:600px)]:max-h-none" style={{ paddingBottom: 'calc(.5rem + var(--mh-sa-bottom))' }}>
              {/* 探している間は枠に入れない(入力欄のようで押せそうに見えた・点検 N33) */}
              <section data-rhythm-multi-matching className={view ? 'rounded-2xl border border-white/15 bg-slate-900/85 p-2' : 'px-1 py-2'}>
                {/* 2人以上そろったら「待っています…」のままにしない(2026-11-22 r1119-094・点検 N21) */}
                <p data-rhythm-multi-matching-title className={`text-sm font-black ${view && members.length >= 2 ? 'text-lime-200' : 'animate-pulse text-amber-200'}`}>{!view ? `${RHYTHM_MULTI_MODE_LABELS[searching]}ルームを探しています…` : members.length < 2 ? 'メンバーを待っています…' : isHost ? (view.mode === 'private' ? '「メンバー確定」で始められます' : '「このメンバーで始める」で始められます') : 'メンバーがそろいました'}</p>
                <p className="mt-0.5 text-[10px] font-bold leading-snug text-slate-400">
                  {!view ? '' : publicRoom ? `${RHYTHM_MULTI_ROOM_MAX}人そろうか、2人以上でしばらく待つとメンバーが確定します` : isHost ? '2人以上そろったら「メンバー確定」を押してください' : 'ホストがメンバーを確定するのを待っています'}
                </p>
                <RhythmMultiAloneHint alone={!!view && publicRoom && members.length <= 1} onLeave={leaveRoom} />
                {view && <div className="mt-1 flex items-center gap-2">
                  <div className="min-w-0 flex-1">
                    <small className="block text-[9px] font-black text-slate-400">ルームコード</small>
                    <b data-rhythm-multi-room-code className="block text-2xl font-black leading-none tracking-[0.3em] text-cyan-200">{view.code}</b>
                    {view.status !== 'open' && <small className="block text-[9px] font-black text-amber-300">{view.status === 'connecting' ? 'ルームへつないでいます…' : 'つなぎ直しています…'}</small>}
                  </div>
                  <button data-rhythm-multi-share type="button" className="mhg-plate thin shrink-0" onClick={shareCode}>{copied ? 'コピーした!' : 'コードを送る'}</button>
                </div>}
                {/* 観戦の入/切はランプ(見た目の決まり §3-3・2026-12-06 束6)。絵文字と言い直しの字をやめ、説明は2行目に1行 */}
                {view && <button data-rhythm-multi-watch-allow type="button" aria-pressed={watchAllowUi} onClick={toggleWatchAllow}
                  className="mhg-tag lamp mt-1.5 w-full">
                  <span className="mhg-lamp-dot" aria-hidden="true" />
                  <span className="mhg-tag-text"><b>観戦を許す</b><small>演奏中、ほかの人が見られます</small></span></button>}
                {/* 選曲の制限時間。部屋主が決める(ほかの人には、決まった時間だけ見せる)。2026-10-07・ユーザー指示 */}
                {view && room && <div data-rhythm-multi-select-time-row className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <small className="shrink-0 text-[10px] font-black text-slate-400">選曲の<wbr/>制限時間</small>
                  {isHost
                    ? <div className="mhg-seg" role="group">{RHYTHM_MULTI_SELECT_SEC_OPTIONS.map((sec) => (
                      <button key={sec} type="button" data-rhythm-multi-select-sec={sec} aria-pressed={rhythmMultiNormalizeSelectSec(room.selectSec) === sec} onClick={() => RHYTHM_MULTI.setSelectSeconds(sec)}
                        className="min-w-[52px] max-[359px]:min-w-[44px] max-[359px]:px-1.5">{rhythmMultiSelectSecLabel(sec)}</button>))}</div>
                    : <b data-rhythm-multi-select-sec-view className="text-[11px] font-black text-amber-200">{rhythmMultiSelectSecLabel(rhythmMultiNormalizeSelectSec(room.selectSec))}<small className="ml-1 text-[10px] font-bold text-slate-400">(ホストが決めます)</small></b>}
                </div>}
              </section>
              <div className="mt-2 space-y-2 landscape:mt-0">
                {view && isHost && view.mode !== 'private' && (
                  <button data-rhythm-multi-confirm type="button" disabled={members.length < 2} onClick={() => RHYTHM_MULTI.confirmMembers()}
                    className="mhg-plate wide">このメンバーで始める</button>
                )}
                {view && isHost && view.mode === 'private' && me && (
                  // 次に押す「メンバー確定」を全幅・いちばん大きく。「ルーム解放」はその下に小さく(2026-11-22 r1119-094・点検 N20「同じ半分幅」)
                  <div className="space-y-1.5">
                    <button data-rhythm-multi-confirm type="button" disabled={members.length < 2} onClick={() => RHYTHM_MULTI.confirmMembers()}
                      className="mhg-plate wide">メンバー確定</button>
                    <button data-rhythm-multi-open type="button" aria-pressed={!!me.open} onClick={() => RHYTHM_MULTI.setOpen(!me.open)}
                      className="mhg-tag lamp w-full">
                      <span className="mhg-lamp-dot" aria-hidden="true" />
                      <span className="mhg-tag-text"><b>{me.open ? 'ルーム解放中' : 'ルーム解放'}</b><small>知らない人も入れます</small></span>
                    </button>
                  </div>
                )}
              {/* 招待はプライベートでもフリーでも(2026-11-07 社長「フリーマッチでも招待できるように」) */}
              {/* 横・🔄横では、上の帯の 💌 と同じなので隠す(右の欄に「ルームを出る」を収めるため・2026-11-07 ミハリ B1) */}
              {friendsOn && view && (
                <section data-rhythm-multi-friend-invite className={`${card} landscape:hidden`}>
                  <button data-rhythm-multi-friend-invite-toggle type="button" className="mhg-plate thin wide" onClick={openInvitePanel}>{invitePanel ? 'フレンド一覧を閉じる' : 'フレンド一覧から呼ぶ'}</button>
                  {invitePanel && inviteListBody}
                </section>
              )}
                {buddyBumped && <p data-rhythm-buddy-bumped className="text-[11px] font-black leading-snug text-amber-200">人が入ってきたので、呼んだマスモンは席をゆずって帰りました{buddyBumped === 'back' ? '(使った回数・券は戻りました)' : ''}</p>}
                {/* 横・🔄横では、上の帯の「呼ぶ」と同じなので隠す(B1) */}
                <div className="landscape:hidden">{buddyCallButton()}</div>
                {/* 招待の部屋は、開いたままほかの画面へ出られる(2026-10-29 社長・案A)。相手が来たら上の帯(RhythmMultiAwayBar)で知らせる */}
                {/* 横・🔄横では、出る2つを横に並べて右の欄に収める(2026-11-07 ミハリ B1「開いたときは画面の外で、なでられると分からない」) */}
                {/* 出る段は欄の下に貼り付ける(2026-12-08)。呼ぶ・ランキングなどのボタンが増えて、縦でも横でも「ルームを出る」が欄の下へ押し出され、なでないと見えなかった */}
                {/* 横では「ほかの画面へ・ランキング・ルームを出る」を3列の1段にまとめ、小さい横(高さ375)でも右の欄に貼らずに収める(2026-12-08 窓口「ルーム解放の札に半分かぶっている」) */}
                <div data-rhythm-multi-exit-row className={`sticky bottom-0 z-10 -mb-2 grid grid-cols-2 gap-2 border-t border-white/10 bg-slate-950 pb-2 pt-2 shadow-[0_-10px_14px_rgba(2,6,23,.92)] ${view && !publicRoom && !view.full && onStepAway ? 'landscape:grid-cols-[1.5fr_1fr_1fr]' : ''}`}>
                {view && rankingWideButton('w-full')}
                {view && !publicRoom && !view.full && onStepAway && <button data-rhythm-multi-step-away type="button" className="mhg-plate thin wide order-first col-span-2 landscape:col-span-1 landscape:!text-[11px] landscape:!leading-tight" style={JA_WRAP_STYLE} onClick={onStepAway}><span className="block text-center"><span className="inline-block">部屋はそのままで、</span><wbr/><span className="inline-block">ほかの画面へ</span></span></button>}
                <button data-rhythm-multi-leave type="button" className={`mhg-plate thin wide ${!view || !rankingSupport ? 'col-span-2' : ''}`} onClick={leaveRoomAfterTap}>ルームを出る</button>
                </div>
                {message && <p className="text-[12px] font-black text-rose-300">{message}</p>}
              </div>
            </div>
          </>}
        {chatSheet}{inviteSheetLayer}{rankingLayer}{buddyInfoLayer}{buddySheetLayer}{buddyUsedLayer}
      </main>
    );
  }

  // ⑥結果(本家の RESULT 画面: 上に曲とスコアランク、真ん中に5人の縦長カード、右下に「メンバーの成績」「次へ」)
  if (showResult) {
    const fill = Math.min(1, Math.max(0, team.average / 1000000));
    const marks = ['C', 'B', 'A', 'S', 'SS'].map((id) => ({ id, pos: (RHYTHM_RANKS.find((r) => r.id === id) || { min: 0 }).min / 1000000 }));
    const drawnLevel = (diffId) => (drawnSong && drawnSong.difficulties && drawnSong.difficulties[diffId] ? Number(drawnSong.difficulties[diffId].level) || 0 : 0);
    // 列は「いる人数」だけ出す(2026-11-22 r1119-094・点検 N41)。3人でも5人分の列が並び、空き枠2つが幅の約4割を取って名前が「モンヒロ…」と切れていた。
    // 1列は広がりすぎないよう 200px までにし、まん中へ寄せる
    const resultCols = Math.max(1, Math.min(RHYTHM_MULTI_ROOM_MAX, team.rows.length || 1));
    const resultGridStyle = { gridTemplateColumns: `repeat(${resultCols}, minmax(0, 1fr))` };
    const resultWidthStyle = { maxWidth: `${resultCols * 200}px` };
    return (
      <main data-rhythm-multi data-rhythm-multi-step="result" className={`${shell} bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950`}>
        <b aria-hidden="true" className="pointer-events-none absolute left-2 top-0 text-6xl font-black italic tracking-widest text-white/[0.06]" style={{ top: 'var(--mh-sa-top)' }}>RESULT</b>
        <section data-rhythm-multi-results className="relative mx-2 mt-2 flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/90 p-2 [@media(max-height:440px)]:py-1 [[data-mh-view-rotation=true]_&]:py-1" style={{ marginTop: 'calc(.4rem + var(--mh-sa-top))' }}>
          {drawnSong && <span className="h-12 w-12 shrink-0 landscape:h-14 landscape:w-14"><RhythmSongArt song={drawnSong} marked={false} /></span>}
          <div className="min-w-0 flex-1 landscape:max-w-[34%]">
            {/* 曲名は「…」で切らずに、言葉の切れ目で折る(320幅で「… MF × ICHIKA MIX」が切れて、どの曲か分からなかった・2026-10-26) */}
            {/* 横は長い曲名だけ字を小さくして2行に収める。3行になると帯が伸び、下の友情Lv の行が半分隠れた(2026-12-22) */}
            <b data-rhythm-multi-result-title className={`block text-sm font-black leading-tight ${rhythmMultiResultTitleSize(drawnSong ? rhythmSongFullName(drawnSong) : '')}`} style={JA_WRAP_STYLE}>{drawnSong ? jaWrap(rhythmSongFullName(drawnSong)) : ''}</b>
            <small className="block text-[10px] font-black text-slate-400">{team.waiting ? 'ほかの人のライブが終わるのを待っています…' : `チームの平均 ${team.average.toLocaleString()}`}</small>
            {/* 同じメンバーで続けたライブ(連続ボーナス・2026-10-03) */}
            {view.streak >= 2 && <small data-rhythm-multi-streak className="mt-0.5 inline-block landscape:hidden rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2 text-[10px] font-black text-white">🔥 連続{view.streak}曲目 ・ ごほうび+{Math.round(rhythmMultiStreakBonus(view.streak) * 100)}%</small>}
          </div>
          <div className="hidden min-w-0 flex-1 landscape:block">
            <div data-rhythm-multi-gauge className="relative mt-3 h-3 rounded-full bg-slate-800">
              <div className="h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-300 via-emerald-300 to-violet-400" style={{ width: `${Math.round(fill * 100)}%` }} />
              {marks.map((mk) => (
                <span key={mk.id} className="absolute top-0 h-3 w-px bg-white/70" style={{ left: `${Math.round(mk.pos * 100)}%` }}>
                  <small className="absolute -top-3.5 -translate-x-1/2 text-[9px] font-black text-slate-300">{mk.id}</small>
                </span>
              ))}
            </div>
            {/* 横は「連続◯曲目」をゲージの下の空きに置く。曲名の下に足すと帯が 17px 伸びて、下の友情Lv の行が隠れた(2026-12-22) */}
            {view.streak >= 2 && <small data-rhythm-multi-streak-wide className="mt-1.5 inline-block whitespace-nowrap rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2 text-[10px] leading-[16px] font-black text-white">🔥 連続{view.streak}曲目 ・ ごほうび+{Math.round(rhythmMultiStreakBonus(view.streak) * 100)}%</small>}
          </div>
          {/* 縦⇄横の切り替え(部屋の見出しと同じ部品。2026-10-10・社長「マルチの演奏後の結果画面でも縦横切り替えボタンほしい」)。
              結果画面には見出しが無いので、いちばん上の帯の右(部屋と同じ右上)へ置く。向きは RHYTHM_VIEW_ROTATION が画面をまたいで持つので、
              部屋で横 → 演奏 → 結果でも横のまま。結果で変えた向きも、部屋へ戻ればそのまま */}
          <div data-rhythm-multi-result-orientation className="shrink-0 self-start"><RhythmOrientationButton/></div>
          <div className="flex w-16 shrink-0 flex-col items-center landscape:flex-col-reverse">
            {/* 横は下の端に吹き出しが重なるので、「チームのランク」を上に出す */}
            <b data-rhythm-multi-team-rank className="text-5xl font-black leading-none text-amber-300 drop-shadow">{team.waiting ? '…' : team.rank}</b>
            {/* だれのランクか分かるように「チーム」と書く(MVP がフルコンボでも D と出て、自分が D だと思った・点検 N42) */}
            <small data-rhythm-multi-team-rank-label className="whitespace-nowrap text-[9px] font-black leading-none text-slate-300">チームのランク</small>
          </div>
        </section>
        {/* 縦画面ではゲージを曲の下へ1段で出す(横画面では上の帯の中) */}
        <div className="mx-3 mt-4 shrink-0 landscape:hidden">
          <div className="relative h-2.5 rounded-full bg-slate-800">
            <div className="h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-300 via-emerald-300 to-violet-400" style={{ width: `${Math.round(fill * 100)}%` }} />
            {marks.map((mk) => (
              <span key={mk.id} className="absolute top-0 h-2.5 w-px bg-white/70" style={{ left: `${Math.round(mk.pos * 100)}%` }}>
                <small className="absolute -top-3.5 -translate-x-1/2 text-[9px] font-black text-slate-300">{mk.id}</small>
              </span>
            ))}
          </div>
        </div>
        {/* カード・あいさつ・育ちの札をまとめた欄。入りきらない縦の小さい画面では、この欄の中で縦に送る(下の「メンバーの成績」「次へ」を押し出さない・2026-11-08)。
            横向き(🔄横も)は送らない: カードの上の吹き出しが欄の上で切れるため。横は育ちの札の欄が中で送る */}
        <div data-rhythm-multi-result-body className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden landscape:overflow-visible">
        {/* カードに最低の高さを持たせる。下の育ちの札・友情Lv の欄やあいさつの段に押しつぶされて、MVP の顔と「HELL Lv.◯」が切れた(2026-11-08 社長・🔄横。320幅の縦ではカードがほぼ消えていた) */}
        <ul data-rhythm-multi-result-cards={resultCols} style={{ ...resultWidthStyle, ...resultGridStyle }} className="relative mx-auto grid w-full max-h-[300px] min-h-[184px] flex-1 grid-cols-5 gap-1.5 px-2 pb-1 pt-11 [@media(orientation:portrait)_and_(min-height:700px)]:pt-[58px] landscape:min-h-[136px] landscape:pt-4 landscape:max-h-none landscape:gap-2 landscape:px-3 [@media(max-height:440px)]:pt-2 [[data-mh-view-rotation=true]_&]:pt-2">
          {/* 吹き出しの段は高い縦(700px以上)で3行まで入る高さ(58px)にする(全文を出す・点検 N47) */}
          {/* 吹き出しの段: カードの上の余白に、カードと同じ5列で重ねる(高さは ul の上の余白と同じ。下の端=カードの上の端) */}
          <li aria-hidden="true" data-rhythm-multi-result-bubbles className="pointer-events-none absolute inset-x-2 top-0 z-40 grid h-11 [@media(orientation:portrait)_and_(min-height:700px)]:h-[58px] grid-cols-5 gap-1.5 landscape:inset-x-3 landscape:h-4 landscape:gap-2 [@media(max-height:440px)]:h-2 [[data-mh-view-rotation=true]_&]:h-2" style={resultGridStyle}>
            {Array.from({ length: resultCols }).map((_, i) => {
              const r = team.rows[i];
              return <span key={r ? r.m.id : `b${i}`} className="relative min-w-0">{r ? <RhythmMultiResultBubble text={cardBubbleOf(r.m.id)} /> : null}</span>;
            })}
          </li>
          {Array.from({ length: resultCols }).map((_, i) => {
            const r = team.rows[i];
            if (!r) return <li key={`empty${i}`} aria-hidden="true" className="rounded-xl border border-dashed border-white/5" />;
            const isMvp = r.m.id === team.mvpId && !team.waiting;
            const lv = r.res ? drawnLevel(r.res.diffId) : 0;
            return (
              <li key={r.m.id} data-rhythm-multi-result-row style={rhythmAssistSessionCardStyle(r.m, isMvp)} role={r.m.id !== view.selfId ? 'button' : undefined} onClick={r.m.id !== view.selfId ? () => (r.m.cpu ? setBuddyInfoId(r.m.id) : setMemberSheetId(r.m.id)) : undefined} className={`relative flex ${r.m.id !== view.selfId ? 'cursor-pointer active:brightness-125' : ''} min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl px-0.5 pb-1.5 text-center ${isMvp ? 'mhmv-mvp z-10 border-2 border-amber-300 bg-gradient-to-b from-amber-500/35 via-pink-600/25 to-slate-900 pt-4 [@media(max-height:440px)]:pt-3.5 [[data-mh-view-rotation=true]_&]:pt-3.5' : 'border border-white/10 bg-slate-900/80 pt-3 [@media(max-height:440px)]:pt-1.5 [[data-mh-view-rotation=true]_&]:pt-1.5'}`}>
                {/* 助手のセッションLv.90 からは、カードの下に助手の名前を薄く入れる(2026-11-07 助手とのセッション) */}
                <RhythmAssistSessionCardBack m={r.m} />
                {/* MVP は札をアイコンより前に出し、王冠・金色の光で目立たせる(2026-10-03・ユーザー指摘「MVPが裏に回ってる / もっと強調して」) */}
                {isMvp && <b data-rhythm-multi-mvp className="mhmv-badge absolute left-1/2 top-1 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-400 px-2.5 py-0.5 text-[11px] font-black tracking-wider text-slate-950 shadow-[0_0_12px_rgba(252,211,77,.9)] landscape:text-[13px]">👑 MVP</b>}
                <span className={`relative z-10 shrink-0 rounded-full ${isMvp ? 'mhmv-ring' : ''}`}>
                  <RhythmMultiAvatar m={r.m} resolveIconUrl={resolveIconUrl} sizeClass="h-12 w-12 landscape:h-16 landscape:w-16 [@media(max-height:440px)]:h-11 [[data-mh-view-rotation=true]_&]:h-11 [@media(max-height:440px)]:w-11 [[data-mh-view-rotation=true]_&]:w-11" />
                  {/* 新しい見た目: 名前の後ろの「(あなた)」は細い札で名前ごと切れたので、顔の下の縁の札にする(2026-12-23) */}
                  {r.m.id === view.selfId && homeRefreshOn() && <b data-rhythm-multi-self-mark>あなた</b>}
                </span>
                <span className={`relative z-20 mt-1 w-full shrink-0 truncate text-[10px] font-black landscape:text-xs ${isMvp ? 'text-amber-100' : ''}`}>{r.m.name}{r.m.id === view.selfId && !homeRefreshOn() ? '(あなた)' : ''}</span>
                <RhythmMultiFcLabel text={r.res && !r.res.quit && r.res.cleared && r.res.fc > 0 ? RHYTHM_MULTI_FC_LABELS[r.res.fc].replace('!', '') : ''} />
                <b data-rhythm-multi-score className={`block w-full shrink-0 text-[10px] font-black leading-tight tracking-tighter tabular-nums landscape:text-base landscape:tracking-normal [@media(max-height:440px)]:text-sm [[data-mh-view-rotation=true]_&]:text-sm ${isMvp ? 'text-amber-200' : ''}`}>{r.res ? (r.res.quit ? 'リタイア' : (Number(r.res.score) || 0).toLocaleString()) : r.m.gone ? '—' : 'ライブ中…'}</b>
                {r.res && !r.res.quit && <>
                  <small className="mt-1 shrink-0 rounded bg-slate-800 px-1 text-[8px] font-black text-slate-300 landscape:text-[10px] [@media(max-height:440px)]:mt-0.5 [[data-mh-view-rotation=true]_&]:mt-0.5">{r.res.diffId || '-'}{lv ? ` Lv.${lv}` : ''}</small>
                  {!r.res.cleared && <small className="text-[8px] font-black text-rose-300">失敗</small>}
                </>}
              </li>
            );
          })}
        </ul>
        {/* 結果を見ながら、ワンタップで「もう一回!」「ありがとう!」(2026-10-03・ユーザー指示) */}
        {/* 定型文は折り返して6つだけ(すべらせて探さない)。右の💬に最新の発言を出す(2026-10-03・ユーザー指摘「チャットが使いにくい」) */}
        <div data-rhythm-multi-result-chat className="flex shrink-0 items-center gap-2 px-2 pt-1.5 landscape:px-3 [@media(max-height:440px)]:pt-1 [[data-mh-view-rotation=true]_&]:pt-1">
          {/* ★画面を自前で回している間(data-mh-view-rotation)は、端末の向きが縦のままなので `portrait:` も `max-height` の指定も
              縦画面のほうが効いてしまう。回転中の写し(`[[data-mh-view-rotation=true]_&]:`)を並べて書く(2026-10-04・ユーザー報告「画面切れしてる」)。
              ★折り返さない。実機の横画面は左右と下に余白(切り欠き・ホームバー)があって狭く、2段になるとカードが押しつぶされて
              アイコンと難易度が切れた(2026-10-03・ユーザー報告)。入りきらないぶんは横にすべらせる */}
          {/* 横向き(🔄横も)は札を小さくして6つを1列に収める(6つ目が半分切れ、🏆とチャットが詰まっていた・2026-11-08 社長) */}
          <RhythmMultiStampBar phase="result" onSend={(text) => RHYTHM_MULTI.sendChat(text)} big limit={6} className="min-w-0 flex-1 portrait:flex-wrap landscape:gap-1 [[data-mh-view-rotation=true]_&]:flex-nowrap" />
          {/* 横向きは🏆とチャットも少し低く(この段の高さが育ちの札・友情Lv の欄を削っていた・2026-11-08) */}
          {rankingButton('landscape:min-h-[34px]')}
          {chatLatestButton('landscape:min-h-[34px]', true)}
        </div>
        {(() => {
          // 自分が呼んだマスモンがこのライブに出ていたら、1体ずつ育てて見せる(全員の結果がそろってから)
          if (team.waiting) return null;
          // 自分が途中でやめたライブでは、呼んだマスモンも育てない(やめたのにクリア扱いで経験値が入っていた。2026-10-07・ユーザー指摘)
          const myRow = team.rows.find((row) => row.m.id === view.selfId);
          if (!myRow || !myRow.res || myRow.res.quit) return null;
          const song = songById(room.songId);
          const grown = (view.myCpus || []).map((c) => {
            const cpuRow = team.rows.find((row) => row.m.id === c.id);
            const masu = cpuRow && cpuRow.res ? masuMons.find((x) => x && x.id === c.masuId) : null;
            // 呼んだ助手(2026-11-07)は助手の育ち(セッションLv)へ
            const assistantId = cpuRow && cpuRow.res ? rhythmAssistSessionIdOf(c.masuId) : '';
            return masu ? { masu, cpuRow } : assistantId ? { assistantId, cpuRow } : null;
          }).filter(Boolean);
          if (!grown.length) return null;
          // 育ちの札と友情Lv は、入りきらなければこの欄の中で送る(カードの列を押しつぶさない)。
          // 横向きは欄が残りの高さぴったりに縮む(最低の高さを持たせると、下の「次へ」の段の裏へ潜って半分隠れた・2026-11-08 ミハリ)
          // 回した画面(375×667)は上の余白 4px のぶん、端の友情Lv の行が 3px 欠けていたので、回したときは上の余白を外す(2026-12-08 夜の全検査)
          return <div data-rhythm-buddy-growth-list className="grid min-h-[44px] shrink grid-cols-1 landscape:min-h-0 content-start gap-1 landscape:gap-0.5 overflow-y-auto px-3 pt-1 landscape:grid-cols-2 [[data-mh-view-rotation=true]_&]:grid-cols-2 [[data-mh-view-rotation=true]_&]:pt-0">{grown.map(({ masu, assistantId, cpuRow }) => (masu ? (
            <RhythmBuddyGrowth key={masu.id} masu={masu} round={room.round} songId={room.songId} diffId={cpuRow.res.diffId} durationMs={song ? Number(song.playDurationMs) || 0 : 0} teamRank={team.rank}
              chartLevel={song && song.difficulties && song.difficulties[cpuRow.res.diffId] ? (typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(song.songId, cpuRow.res.diffId, song.difficulties[cpuRow.res.diffId]) : Number(song.difficulties[cpuRow.res.diffId].level) || 0) : 0}
              humans={team.rows.filter((row) => !row.m.cpu).length}
              score={cpuRow.res.score} maxScore={((typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === cpuRow.res.diffId) || {}).maxScore || 0} />
            ) : (
            <RhythmAssistSessionGrowth key={assistantId} assistantId={assistantId} ownerRes={myRow.res} onTickets={onRefundBuddyTicket} onTicketsHeld={buddySaveNg} round={room.round} songId={room.songId} diffId={cpuRow.res.diffId} durationMs={song ? Number(song.playDurationMs) || 0 : 0} teamRank={team.rank}
              chartLevel={song && song.difficulties && song.difficulties[cpuRow.res.diffId] ? (typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(song.songId, cpuRow.res.diffId, song.difficulties[cpuRow.res.diffId]) : Number(song.difficulties[cpuRow.res.diffId].level) || 0) : 0}
              humans={team.rows.filter((row) => !row.m.cpu).length}
              score={cpuRow.res.score} maxScore={((typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find((d) => d.id === cpuRow.res.diffId) || {}).maxScore || 0} />
            )))}
            {/* 助手が2人以上このライブに出ていたら、デュオの2人のひとことと友情Lv +3(2026-11-07 助手とのセッション) */}
            <RhythmAssistSessionDuoResult round={room.round} ids={grown.map((g) => g.assistantId).filter(Boolean)} />
          </div>;
        })()}
        </div>
        <div className="mt-auto flex shrink-0 gap-2 border-t border-white/10 bg-slate-950/90 px-3 pt-2 landscape:justify-end landscape:border-t-0 landscape:bg-transparent [@media(max-height:440px)]:pt-1 [[data-mh-view-rotation=true]_&]:pt-1" style={{ paddingBottom: 'calc(.4rem + var(--mh-sa-bottom))' }}>
          <button data-rhythm-multi-member-stats type="button" onClick={() => setStatsOpen(true)}
            className="mhg-plate thin short shrink-0 landscape:w-36 landscape:flex-none">メンバーの成績</button>
          <button data-rhythm-multi-result-next type="button" onClick={() => RHYTHM_MULTI.nextFromResult(room.round)}
            className="mhg-plate short min-w-0 flex-1 landscape:w-64 landscape:flex-none">{team.waiting ? (isHost ? '待たずに次の曲へ' : '次へ(ほかの人を待たない)') : '次へ'}</button>
        </div>
        {/* 結果が出たら対戦の記録へ足す(自分が参加して、全員の結果がそろってから) */}
        {(() => {
          const mine = team.rows.find((row) => row.m.id === view.selfId);
          if (team.waiting || !mine || !mine.res) return null;
          return <RhythmMultiRecordSaver entry={{ at: Date.now(), round: room.round, songId: room.songId, avg: team.average, score: mine.res.score, n: room.participants.length,
            streak: view.streak || 1, mvp: team.mvpId === view.selfId, quit: !!mine.res.quit, names: team.rows.filter((row) => row.m.id !== view.selfId).map((row) => row.m.name) }} />;
        })()}
        {memberSheetId && (() => {
          const row = team.rows.find((x) => x.m.id === memberSheetId);
          if (!row) return null;
          const isFriend = !!(row.m.bid && (roster || []).some((f) => f.otherId === row.m.bid));
          return <RhythmMultiMemberSheet m={row.m} res={row.res} resolveIconUrl={resolveIconUrl} friendsOn={friendsOn} friendSelfId={friendSelfId} isFriend={isFriend} onClose={() => setMemberSheetId('')} />;
        })()}
        {statsOpen && (
          <div data-rhythm-multi-stats className="absolute inset-0 z-[85000] flex flex-col bg-slate-950" style={{ paddingTop: 'var(--mh-sa-top)', paddingBottom: 'var(--mh-sa-bottom)' }}>
            <div className="flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-2">
              <b className="min-w-0 flex-1 truncate text-sm font-black">メンバーの成績{drawnSong ? ` ・ ${rhythmSongFullName(drawnSong)}` : ''}</b>
              <button type="button" className="min-h-[44px] shrink-0 rounded-xl bg-slate-700 px-4 text-sm font-black" onClick={() => setStatsOpen(false)}>閉じる</button>
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-2">
              <table className="w-full min-w-[640px] border-separate border-spacing-y-1 text-center text-[11px] font-black">
                <thead>
                  <tr className="text-[10px] text-slate-400">
                    <th className="px-1 text-left">メンバー</th><th className="px-1">難易度</th><th className="px-1">スコア</th><th className="px-1">最大コンボ</th>
                    {RHYTHM_MULTI_JUDGMENT_IDS.map((id) => <th key={id} className="px-1" style={{ color: rhythmJudgmentColor(id) }}>{id}</th>)}
                    <th className="px-1">FAST / SLOW</th>
                  </tr>
                </thead>
                <tbody>
                  {team.rows.map((r) => (
                    <tr key={r.m.id} data-rhythm-multi-stats-row className={r.m.id === team.mvpId ? 'bg-pink-950/50' : 'bg-slate-900/80'}>
                      <td className="rounded-l-lg px-1 py-1.5 text-left">
                        <span className="flex items-center gap-1.5"><RhythmMultiAvatar m={r.m} resolveIconUrl={resolveIconUrl} sizeClass="h-7 w-7" /><span className="max-w-[7rem] truncate">{r.m.name}</span>{r.m.id === team.mvpId && <small className="rounded bg-pink-500 px-1 text-[8px] text-white">MVP</small>}</span>
                      </td>
                      <td className="px-1">{r.res ? r.res.diffId || '-' : '-'}</td>
                      <td className="px-1 tabular-nums">{r.res ? (r.res.quit ? 'リタイア' : r.res.score.toLocaleString()) : '—'}</td>
                      <td className="px-1 tabular-nums">{r.res && !r.res.quit ? r.res.maxCombo : '—'}</td>
                      {RHYTHM_MULTI_JUDGMENT_IDS.map((id, k) => <td key={id} className="px-1 tabular-nums">{r.res && !r.res.quit && r.res.j ? r.res.j[k] : '—'}</td>)}
                      <td className="rounded-r-lg px-1 tabular-nums">{r.res && !r.res.quit ? `${r.res.fs} / ${r.res.sl}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
        {chatSheet}{inviteSheetLayer}{rankingLayer}{buddyInfoLayer}
      </main>
    );
  }

  // ライブ中(自分は参加していない・または結果のあと次の選曲を待っているとき)
  if (phase === 'playing' || phase === 'result') {
    return (
      <main data-rhythm-multi data-rhythm-multi-step="waiting" className={shell}>
        {header(phase === 'playing' ? 'ライブ中' : '次の選曲を待っています', leaveRoom)}
        <RhythmMultiMemberCards onOpen={openBuddyInfo} bubbleOf={cardBubbleOf} members={members} hostId={view.hostId} selfId={view.selfId} resolveIconUrl={resolveIconUrl} size="tall"
          badgeOf={(m) => (m.playing ? { text: 'ライブ中', cls: 'bg-amber-400 text-slate-950' } : { text: '待機中', cls: 'bg-slate-600 text-white' })} />
        <RhythmMultiStampBar phase={phase} onSend={(text) => RHYTHM_MULTI.sendChat(text)} wrap big limit={6} className="shrink-0 px-2 pt-1" />
        <div className="mt-auto flex shrink-0 flex-col gap-2 border-t border-white/10 bg-slate-950/90 p-2 landscape:flex-row landscape:items-center" style={{ paddingBottom: 'calc(.5rem + var(--mh-sa-bottom))' }}>
          <p className="min-w-0 flex-1 text-sm font-black text-amber-200">{phase === 'playing' ? 'いまライブ中です。次の曲から参加できます' : 'ホストが次へ進むのを待っています'}{drawnSong ? <small className="block truncate text-[11px] font-bold text-slate-300">{rhythmSongFullName(drawnSong)}</small> : null}</p>
          {rankingWideButton('landscape:w-36')}
          <button data-rhythm-multi-leave type="button" className="mhg-plate thin landscape:w-48" onClick={leaveRoomAfterTap}>ルームを出る</button>
        </div>
        {chatSheet}{inviteSheetLayer}{rankingLayer}{buddyInfoLayer}
        {countdownLayer}
      </main>
    );
  }

  // ④MUSIC SHUFFLE の演出(準備の画面へ入る前に一度だけ)。横画面ではジャケットを左、全員の選曲を右に並べる
  if (shuffleRound) {
    const picked = members.map((m) => ({ m, song: m.pickRound === room.round && m.pick !== RHYTHM_MULTI_OMAKASE ? songById(m.pick) : null }));
    const pool = picked.filter((x) => x.song);
    const spinning = pool.length ? pool[shuffleIndex % pool.length] : null;
    const shown = shuffleStopped ? drawnSong : (spinning ? spinning.song : songs[shuffleIndex % Math.max(1, songs.length)]);
    return (
      <main data-rhythm-multi data-rhythm-multi-step="shuffle" className={shell}>
        {header('楽曲シャッフル', leaveRoom)}
        <div className="flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto p-3 landscape:flex-row landscape:items-stretch landscape:justify-center">
          <div data-rhythm-multi-shuffle className={`flex w-full max-w-xs shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border p-3 landscape:w-[42%] ${shuffleStopped ? 'border-amber-300 bg-amber-950/30' : 'border-fuchsia-400/40 bg-slate-900/80'}`}>
            <b className="text-lg font-black italic tracking-widest text-fuchsia-200">MUSIC SHUFFLE</b>
            {shown && <span className="h-32 w-32 landscape:h-36 landscape:w-36"><RhythmSongArt song={shown} large marked={false} /></span>}
            <b className="w-full truncate text-center text-base font-black">{shown ? rhythmSongFullName(shown) : ''}</b>
            <small className={`text-xs font-black text-amber-200 ${shuffleStopped ? '' : 'invisible'}`}>この曲に決まりました!</small>
          </div>
          <ul className="w-full max-w-sm space-y-1 landscape:flex landscape:max-w-md landscape:flex-col landscape:justify-center">
            {picked.map(({ m, song }) => (
              <li key={m.id} className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${shuffleStopped && song && drawnSong && song.songId === drawnSong.songId ? 'bg-amber-500/25' : 'bg-slate-900/80'}`}>
                <RhythmMultiAvatar m={m} resolveIconUrl={resolveIconUrl} sizeClass="h-8 w-8" />
                <span className="w-20 shrink-0 truncate text-[11px] font-black text-slate-300">{m.name}</span>
                {song && <img src={rhythmSongArtSrc(song)} alt="" draggable={false} className="h-8 w-8 shrink-0 rounded-md object-cover" />}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[12px] font-black">{song ? rhythmSongFullName(song) : 'おまかせ'}</span>
                  {m.cpu && song && RHYTHM_BUDDY_PICK_WHY[m.pickWhy] && <small data-rhythm-buddy-pick-why className="block truncate text-[10px] font-bold text-lime-200">「{RHYTHM_BUDDY_PICK_WHY[m.pickWhy]}」</small>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </main>
    );
  }

  // ⑤難易度えらび・準備完了(本家: 上に5人の大きなカード、下の帯に曲・難易度・「準備完了」)
  if (phase === 'ready') {
    const iAmReady = !!me && me.readyRound === room.round;
    const shownDiffId = (drawnOpenDiffs.find((d) => d.id === myDiffId) || pickPlayDifficulty() || {}).id;
    return (
      <main data-rhythm-multi data-rhythm-multi-step="ready" className={shell}>
        {/* 部屋主の「すぐ開始」は下の準備完了のボタンへまとめた(2026-11-22 r1119-094・点検 N36「次に押す物が2つ」) */}
        {header('難易度選択', leaveRoom, { timer: room.left })}
        {singularityAsk && !iAmReady && <RhythmSingularityNotice onClose={() => setSingularityAsk(false)} onPick={() => { setSingularityAsk(false); RHYTHM_MULTI.setDiff('SINGULARITY'); }} />}
        <RhythmMultiMemberCards onOpen={openBuddyInfo} bubbleOf={cardBubbleOf} members={members} hostId={view.hostId} selfId={view.selfId} resolveIconUrl={resolveIconUrl} size="tall"
          badgeOf={(m) => (m.readyRound === room.round ? { text: '準備完了', cls: 'bg-emerald-400 text-slate-950', sub: m.diff, subFit: m.diff === 'SINGULARITY' } : { text: '準備中', cls: 'bg-slate-600 text-white', sub: m.diff, subFit: m.diff === 'SINGULARITY' })} />
        <div className="mt-auto flex shrink-0 flex-col gap-2 border-t border-white/10 bg-slate-950/95 p-2 landscape:min-h-[72px] landscape:shrink landscape:flex-row landscape:items-center landscape:gap-3" style={{ paddingBottom: 'calc(.5rem + var(--mh-sa-bottom))' }}>
          {drawnSong && (
            // 縦は札の下が約250px空いていたので、これから遊ぶ曲を大きく出す(ジャケット120px・2026-11-22 r1119-094・点検 N34)。横・🔄横は今までの大きさ。高さの低い縦(SE)は少し小さく
            // 低い横画面(320 の高さ)では札が欄より高くなり、演出と「みんなのスコア」が画面の外で押せなかった。札の中で送る(2026-12-22)
            <div data-rhythm-multi-drawn-box className="flex min-w-0 items-center gap-3 rounded-xl bg-slate-900/90 p-2 [@media(max-height:620px)]:gap-2 [@media(max-height:620px)]:p-1.5 landscape:gap-2 landscape:p-1.5 landscape:w-[32%] landscape:max-h-full landscape:items-start landscape:overflow-y-auto">
              <span className="h-[120px] w-[120px] shrink-0 [@media(max-height:760px)]:h-20 [@media(max-height:760px)]:w-20 [@media(max-height:620px)]:!h-12 [@media(max-height:620px)]:!w-12 landscape:!h-12 landscape:!w-12"><RhythmSongArt song={drawnSong} large marked={false} /></span>
              <div className="min-w-0 flex-1">
                <small className="block text-[10px] font-black text-slate-400 landscape:text-[9px]">ライブする曲</small>
                <b data-rhythm-multi-drawn className="line-clamp-2 text-lg font-black leading-tight [@media(max-height:760px)]:text-base [@media(max-height:620px)]:line-clamp-1 [@media(max-height:620px)]:text-sm landscape:block landscape:truncate landscape:text-sm">{rhythmSongFullName(drawnSong)}</b>
                {/* おまかせで、助手・マスモンの希望から決まったとき(2026-11-10) */}
                {(() => { const w = room.wishBy ? members.find((m) => m.id === room.wishBy) : null; return w ? <small data-rhythm-multi-wish={w.as ? 'assistant' : 'masmon'} className="mt-0.5 block truncate text-[10px] font-black text-lime-200">🎵 {w.name}の希望の曲にしたよ</small> : null; })()}
                {/* 演出の段階(2026-10-03・ユーザー指示「完全に軽くじゃないやつも切り替えられるように」)。
                    軽め・標準・華やか は見た目のおまかせを対戦のあいだだけ重ねる。いつもの は自分の設定のまま */}
                {onChangeMultiLook && <div data-rhythm-multi-light-look role="group" aria-label="対戦の演出" className="mt-1 flex flex-wrap items-center gap-0.5">
                  <small className="mr-0.5 shrink-0 text-[10px] font-black text-slate-400">演出</small>
                  {RHYTHM_MULTI_LOOK_CHOICES.map((c) => (
                    <button key={c.id} type="button" data-rhythm-multi-look={c.id} aria-pressed={multiLook === c.id} onClick={() => onChangeMultiLook(c.id)}
                      className={`min-h-[26px] whitespace-nowrap rounded-full border px-1.5 text-[10px] font-black leading-none ${multiLook === c.id ? 'translate-y-px border-yellow-300 bg-slate-950 text-yellow-200' : 'border-white/20 bg-slate-800 text-slate-300'}`}>{c.label}</button>
                  ))}
                </div>}
                {/* 演奏中の札(ほかの人の順位・スコア・コンボ)の出し入れ(2026-11-11 社長「消せる・はじめは入」) */}
                {onChangeMultiLiveBoard && <button type="button" data-rhythm-multi-live-toggle aria-pressed={multiLiveBoard} onClick={() => onChangeMultiLiveBoard(!multiLiveBoard)}
                  className={`mt-1 flex min-h-[26px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-2 text-[10px] font-black leading-none ${multiLiveBoard ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/20 bg-slate-900/80 text-slate-300'}`}>
                  {/* 「ON/OFF」の字でなくランプ(見た目の決まり §3-3・2026-12-06 束6) */}
                  <span aria-hidden="true" className={`block h-2.5 w-2.5 shrink-0 rounded-full ${multiLiveBoard ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`} /><span>演奏中のみんなのスコア</span>
                </button>}
              </div>
              {/* 🏆 は上の帯から曲の側へ移した(2026-11-14)。ライブする曲のランキング */}
              <div className="shrink-0">{rankingButton('landscape:min-h-[40px]')}</div>
            </div>
          )}
          {/* 難易度のボタン。HELL のある曲は6つ並ぶ(2026-10-13 社長「マルチも通常と同じ仕様にして」)。鍵つきは、ひとりのときと同じく「◯◯で解放」を出す */}
          <div data-rhythm-multi-difficulties={drawnDiffs.length} className={`grid gap-1.5 landscape:flex-1${drawnDiffs.some((d) => d.id === 'SINGULARITY') ? ' [@media(max-height:340px)]:self-start' : ''}`} style={{ gridTemplateColumns: `repeat(${Math.max(1, drawnDiffs.filter((d) => d.id !== 'SINGULARITY').length)},minmax(0,1fr))` }}>
            {drawnDiffs.map((d) => {
              const open = drawnOpenDiffs.some((x) => x.id === d.id);
              const need = open ? null : rhythmDifficultyUnlockRequirement(d.id, drawnSong ? drawnSong.songId : '');
              const level = drawnSong && drawnSong.difficulties && drawnSong.difficulties[d.id] ? Number(drawnSong.difficulties[d.id].level) || 0 : 0;
              const active = shownDiffId === d.id;
              // SINGULARITY はほかの札の下に、横いっぱいの1段(ひとりの曲えらびと同じ札)。初めての時は「視点が激しく動く」の一言をはさむ
              if (d.id === 'SINGULARITY') return <RhythmSingularityPlate key={d.id} attrs={{ 'data-rhythm-multi-difficulty': d.id, 'data-rhythm-multi-difficulty-locked': open ? '0' : '1' }} level={level || '-'} on={active} open={open} disabled={iAmReady} need={need || ''}
                onPick={() => { if (rhythmSingularityNoticeNeeded()) setSingularityAsk(true); else RHYTHM_MULTI.setDiff(d.id); }} />;
              return (
                <button key={d.id} type="button" data-rhythm-multi-difficulty={d.id} data-rhythm-multi-difficulty-locked={open ? '0' : '1'} disabled={!open || iAmReady} onClick={() => RHYTHM_MULTI.setDiff(d.id)} title={need ? `${need}をクリアすると挑めます` : undefined}
                  className={`flex min-h-[52px] flex-col items-center justify-center rounded-full border-2 text-[9px] font-black disabled:opacity-40 ${active ? 'border-fuchsia-300 bg-fuchsia-600 text-white' : 'border-white/20 bg-slate-800 text-slate-200'}`}>
                  <span className="text-base leading-none">{level || '-'}</span>
                  <span className="leading-tight">{open || homeRefreshOn() ? d.id : `🔒${d.id}`}</span>
                  {need && <small data-rhythm-multi-difficulty-need={d.id} className="block max-w-full whitespace-normal text-center text-[7px] leading-[1.05] opacity-80 [word-break:keep-all]">{need}で<wbr />解放</small>}
                </button>
              );
            })}
          </div>
          {/* 押す前は「準備完了」。押した後は、部屋主は「待たずに始める」(前の上の帯の「すぐ開始」)、ほかの人は押せない札で「✓ 準備OK」と出す(押せるのか分からなかった・N36) */}
          {iAmReady && isHost
            ? <button data-rhythm-multi-advance type="button" onClick={() => { if (onUserGesture) onUserGesture(); RHYTHM_MULTI.hostAdvance(); }}
                className="mhg-plate px-2 landscape:w-[22%]">待たずに始める</button>
            : iAmReady
              ? <p data-rhythm-multi-ready-done role="status" className="flex min-h-[52px] flex-col items-center justify-center rounded-xl border border-emerald-300/50 bg-emerald-950/60 px-3 text-center text-sm font-black text-emerald-200 landscape:w-[22%]">✓ 準備OK<small className="block text-[11px] font-bold text-emerald-100/80">ほかのメンバーを待っています</small></p>
              : <button data-rhythm-multi-ready type="button" onClick={() => { if (onUserGesture) onUserGesture(); if (shownDiffId) RHYTHM_MULTI.setDiff(shownDiffId); RHYTHM_MULTI.ready(); }}
                  className="mhg-plate px-2 landscape:w-[22%]">準備完了</button>}
        </div>
        {chatSheet}{inviteSheetLayer}{rankingLayer}{buddyInfoLayer}
        {countdownLayer}
      </main>
    );
  }

  // ③選曲(ソロと同じ曲えらびの画面。上に5人の細いカードで「選曲中 / 選曲済(何をえらんだか)」)
  const myPick = me && me.pickRound === room.round ? me.pick : '';
  const pickLabel = (m) => {
    if (m.pickRound !== room.round || !m.pick) return { text: '選曲中', cls: 'bg-slate-600 text-white' };
    const song = m.pick === RHYTHM_MULTI_OMAKASE ? null : songById(m.pick);
    return { text: '選曲済', cls: 'bg-fuchsia-400 text-slate-950', sub: song ? rhythmSongFullName(song) : 'おまかせ', art: selectLayout === 'wide' ? song : null };
  };
  return (
    <main data-rhythm-multi data-rhythm-multi-step="select" data-mls={selectLayout} data-rbt-songs={homeRefreshOn() ? '1' : undefined} className={shell}>
      {header('楽曲シャッフル ・ 選曲', leaveRoom, { timer: room.deadline ? room.left : null, advance: '締め切る', buddy: true, selectTime: true, exitLabel: 'ルームを出る', say: <RhythmMultiSayBox say={say} member={say ? members.find((m) => m.id === say.id) : null} resolveIconUrl={resolveIconUrl} layout={selectLayout} /> })}
      <RhythmMultiMemberCards onOpen={openBuddyInfo} bubbleOf={homeRefreshOn() ? null : cardBubbleOf} talkingId={say ? say.id : ''} members={members} hostId={view.hostId} selfId={view.selfId} resolveIconUrl={resolveIconUrl} badgeOf={pickLabel} size="strip" />
      <RhythmSongSelect roomPanel roomLayout={selectLayout === 'low' || !homeRefreshOn() ? '' : selectLayout}
        songs={songs}
        difficulties={difficultyList}
        bestRecords={bestRecords}
        songId={selSongId}
        difficultyId={myDiffId}
        onSongId={(id) => setSelSongId(id)}
        onDifficultyId={(id) => RHYTHM_MULTI.setDiff(id)}
        view={selectView}
        onView={setSelectView}
        onPlay={(song, difficulty) => { rhythmMultiRememberSong(song.songId); RHYTHM_MULTI.setDiff(difficulty.id); RHYTHM_MULTI.pick(song.songId); }}
        scrollToSelected
        playLabel={myPick ? 'この曲に変更' : 'この曲で決定'}
        hideRandom
        notice={(
          <div className="flex items-center gap-1.5">
            <p className="min-w-0 flex-1 rounded-lg bg-slate-900/80 px-2 py-1 text-[10px] font-bold leading-snug text-slate-300" style={JA_WRAP_STYLE}>{/* 短くして曲の一覧を広く(点検 N16: 縦で一覧が3曲半しか見えなかった) */}{jaWrap('全員の選曲からシャッフルで1曲に決まります')}{!room.deadline && jaWrap('(いまは時間の制限なし)')}</p>
            {/* 狭い画面では、制限時間の切り替えを注意書きの右に置く(行を増やさない。広い画面はヘッダーに出る) */}
            {isHost && selectTimeButton('min-[481px]:hidden', true)}
          </div>
        )}
        footer={() => (
          // 幅のせまい欄(🔄横・横画面・幅320)では2列にして、おまかせを下の1行まるごとにする(3つ並べると「ラン/キン/グ」「おまか/せ」と言葉の途中で折れた。2026-11-15 r1115-020)
          <div className="mh-multi-select-footer-box"><div data-rhythm-multi-select-footer className="mh-multi-select-footer">
            {rankingWideButton('whitespace-nowrap')}
            <button data-rhythm-multi-omakase type="button" aria-pressed={myPick === RHYTHM_MULTI_OMAKASE} onClick={() => RHYTHM_MULTI.pick(RHYTHM_MULTI_OMAKASE)}
              className={`mh-multi-select-omakase flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1 text-[11px] font-black leading-tight landscape:min-h-[34px] ${myPick === RHYTHM_MULTI_OMAKASE ? 'border-amber-300 bg-amber-600/80 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'}`}>おまかせ{myPick === RHYTHM_MULTI_OMAKASE ? '(選曲済)' : ''}<small data-rhythm-multi-omakase-note className="block text-[8px] font-bold opacity-80">{members.some((m) => m.cpu) ? (members.some((m) => m.cpu && m.as) ? '助手・マスモンの希望の曲に' : 'マスモンの希望の曲に') : 'ほかの人の曲が優先'}</small></button>
          </div>
          </div>
        )} />
      {chatSheet}{inviteSheetLayer}{rankingLayer}{buddyInfoLayer}{buddySheetLayer}{buddyUsedLayer}
      {countdownLayer}
    </main>
  );
}
