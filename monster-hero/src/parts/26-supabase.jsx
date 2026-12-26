// ===== Supabase shared ranking (REST API via fetch) =====
const SUPABASE_URL = 'https://zrzevudkbgtxlbvmuziy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_D4WJBXJ1xE97amndZarEPw_0M4LAwOp';
// sb_publishable_* は Data API の apikey 用であり、JWT ではない。Bearer にも設定すると
// PostgREST が publishable key を JWT として検証して 401 (Invalid JWT) にするため送らない。
// ログには秘密値そのものを出さず、公開設定を読み込めたことだけを記録する。
const SB_HEADERS = { 'apikey': SUPABASE_KEY, 'Content-Type': 'application/json' };

// ===== 自動操作のブラウザからは、本物の Supabase へ書き込まない(2026-10-07) =====
// 実ブラウザの検査やモンヒロくん(tools/playbot)は、名前「検査」などで起動してマスモンを持つ。
// ゲームは起動時と変化のたびに breeder_profiles / bond_levels へ自動で送るので、作業環境から
// Supabase へ届くようになった 2026-10-06 から、検査を回すたびに本物の総合力ランキングへ
// 「検査」「テスト」の行が増えていった(ユーザー報告「ランキングひどいことになってる」)。
// 自動操作のブラウザは navigator.webdriver が true になる(ふつうに遊ぶ人のブラウザでは必ず false)。
// そのときは書き込み(GET/HEAD 以外)を送らずに「保存できた」と返す。読み込みとランキングの集計(rpc)は通す。
// ★送信そのものを確かめる検査は、page.route で Supabase を差し替えたうえで
//   window.__mhSupabaseStubbed = true を入れる(差し替え先へは今までどおり届く)。
//   一部の表だけ差し替える検査は ['rankings', 'bond_levels'] のように表の名前(の頭)を並べ、
//   並べた表だけを通す(差し替えていない表への書き込みは、引き続き止める)
// rpc は集計を読むもの(rhythm_week_score_totals など)なので通すが、表へ書く rpc はここに並べて同じく止める
// (2026-10-27 カード部: マルチの強さの点数 card_battle_pvp_report が、検査のブラウザから本物へ届きうる形だった)
// ビートランク・カードランクの行を書く関数(2026-10-29)も、表へ書くのでここで止める
const SB_WRITE_RPCS = Object.freeze(['card_battle_pvp_report', 'rhythm_beat_rank_put', 'card_rank_put', 'card_deck_replay_put',
  // 個人杯のごほうび・参加費・主催仲間(99-card-cup-prize。2026-10-31)
  'card_cup_deposit', 'card_cup_join_pay', 'card_cup_claim', 'card_cup_prize_set', 'card_cup_cohost_invite', 'card_cup_cohost_answer', 'card_cup_cohost_remove',
  // モンサクのランキング・事件簿のランキング(2026-12-05 r1205-006: 撮影の道具の試しの記録が β2 のランキングに80件入っていた)
  'monsuc_rank_submit', 'monsuc_rank_submit_beta2', 'monsuc_rank_submit_beta3', 'monsuc_rank_submit_beta4', 'xmas_novel_rank_submit',
  // クラウドに預ける「比べて書く」(2026-12-11 r1211-014・26-cloud-auth.jsx)
  'cloud_save_put', 'cloud_save_forget', 'cloud_handoff_put', 'cloud_handoff_take',
  // ビートクエストのランキング(2026-12-12 ビート部・supabase/migrations/202612120001_beat_quest_rank.sql)
  'beat_quest_rank_put',
  // フレンドの書き込み(2026-12-25・34-friends-api.jsx)
  'friend_key_claim', 'friend_link_act', 'friend_profile_put', 'friend_details_put', 'friend_voice_send', 'friend_voice_accept']);
const sbAutomationWriteBlocked = (url, method) => {
  try {
    if (typeof navigator === 'undefined' || navigator.webdriver !== true) return false;
    const stubbed = typeof window !== 'undefined' ? window.__mhSupabaseStubbed : undefined;
    if (stubbed === true) return false;
    const m = String(method || 'GET').toUpperCase();
    if (m === 'GET' || m === 'HEAD') return false;
    const u = String(url || '');
    if (!u.startsWith(SUPABASE_URL)) return false;
    const path = u.slice(SUPABASE_URL.length).split('?')[0];
    if (path.startsWith('/rest/v1/rpc/') && !SB_WRITE_RPCS.includes(path.slice('/rest/v1/rpc/'.length))) return false;
    if (Array.isArray(stubbed)) {
      // 中継役(Edge Function)も同じ書き方で通せる(例: ['assistant-chat'] … 助手とおしゃべりの検査)
      if (stubbed.some((t) => typeof t === 'string' && t && (path.startsWith('/rest/v1/' + t) || path.startsWith('/rest/v1/rpc/' + t) || path.startsWith('/functions/v1/' + t)))) return false;
    }
    return true;
  } catch { return false; }
};
try {
  if (typeof window !== 'undefined' && typeof window.fetch === 'function' && !window.__mhSupabaseWriteGuard) {
    const realFetch = window.fetch.bind(window);
    window.__mhSupabaseWriteGuard = true;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const method = (init && init.method) || (input && typeof input === 'object' && input.method) || 'GET';
      if (sbAutomationWriteBlocked(url, method)) {
        try { console.info('[supabase] 自動操作のブラウザなので本物へは書き込まない:', String(method).toUpperCase(), String(url).split('?')[0].replace(SUPABASE_URL, '')); } catch {}
        return Promise.resolve(new Response('[]', { status: 201, headers: { 'Content-Type': 'application/json' } }));
      }
      return realFetch(input, init);
    };
  }
} catch {}

// 画面表示名とDB識別子を分離し、ランキング通信では必ず既存の難易度keyへ正規化する。
// プロのランキングはチャレンジと混ざらないよう、難易度キーの先頭へ Pro を付けて別枠にする。
// 既存のチャレンジの記録(difficulty='Hard' など)はそのままで、行の書き換えも変換も行わない。
// Supabaseの列(スキーマ)は変えず、difficulty へ入れる値だけで分ける
const PRO_RANKING_PREFIX = 'Pro';
// 極限チャレンジも同じやり方。難易度の並びが通常と別なので、極限の段階IDへ接頭辞を付ける
// (例: ExtremeEXTREME)。チャレンジ・プロの行は読みも書きもしない
const EXTREME_RANKING_PREFIX = 'Extreme';
// タクティクスバトル(id: tactics)も同じやり方。難易度キーの先頭へ Tactics を付ける
// (例: TacticsHard / TacticsEXTREME)。Pro / Extreme とは先頭が違うので取り違えは起きない。
// チャレンジ・プロ・極限の行は読みも書きもしない
const TACTICS_RANKING_PREFIX = 'Tactics';
// ★タクティクスプロは、β版のあいだだけ別の行(TacticsProBeta<難易度>)へ送る。
//   本公開でキーが TacticsPro<難易度> へ切り替わり、本番の順位は空から始まる。
//   β版の行は消さない(モンヒロビートの週間ランキングが週IDで区切るのと同じ考え方)
const TACTICS_PRO_RANKING_PREFIX = `${TACTICS_RANKING_PREFIX}${PRO_RANKING_PREFIX}`;
const TACTICS_PRO_BETA_SUFFIX = 'Beta';
const tacticsProRankingPrefix = () => (TACTICS_MODE_PUBLIC_RELEASE
  ? TACTICS_PRO_RANKING_PREFIX : `${TACTICS_PRO_RANKING_PREFIX}${TACTICS_PRO_BETA_SUFFIX}`);
const RANKING_DIFFICULTY_KEYS = Object.freeze([
  ...Object.keys(DIFFICULTY_SETTINGS),
  ...Object.keys(DIFFICULTY_SETTINGS).map(key => `${PRO_RANKING_PREFIX}${key}`),
  // タクティクスは通常9段階＋極限5段階(TACTICS_DIFFICULTY_IDS が正本)。
  // 極限もモードの中の難易度なので、極限チャレンジの Extreme* とは別の行になる
  ...TACTICS_DIFFICULTY_IDS.map(key => `${TACTICS_RANKING_PREFIX}${key}`),
  // 本公開ぶんとβ版ぶんの両方を通す。公開の前後で、片方が「知らない難易度」にならないように
  ...TACTICS_DIFFICULTY_IDS.map(key => `${TACTICS_PRO_RANKING_PREFIX}${key}`),
  ...TACTICS_DIFFICULTY_IDS.map(key => `${TACTICS_PRO_RANKING_PREFIX}${TACTICS_PRO_BETA_SUFFIX}${key}`),
  // GOD以降も同じ表(ALL_EXTREME_DIFFICULTIES)から作る。難易度を足すたびにここへ1行書き足すと
  // 書き忘れでランキングだけ落ちるので、正本を1つにしておく
  ...ALL_EXTREME_DIFFICULTIES.map(setting => `${EXTREME_RANKING_PREFIX}${setting.id}`),
]);
// 種族チャレンジは「種族(主血統) × 難易度」ごとに独立したランキングになる。
// 既存 rankings テーブルの difficulty 列(自由文字列)へ Species-<血統id>-<難易度id> の形で入れるだけなので、
// 新しいテーブルも列も要らない。区切りの「-」は既存キー(Normal / ProNormal / ExtremeEXTREME)に
// 一切現れないため、チャレンジ・プロ・極限の行と混ざることが構造上起きない。
const SPECIES_RANKING_PREFIX = 'Species';
const SPECIES_RANKING_SEPARATOR = '-';
// タクティクスバトルの種族チャレンジは、同じ3つ組のまま先頭だけを TacticsSpecies にする。
// 形が同じなので、読み書き・「全種族」の展開・種族名バッジはすべて同じ道を通る
const TACTICS_SPECIES_RANKING_PREFIX = `${TACTICS_RANKING_PREFIX}${SPECIES_RANKING_PREFIX}`;
const speciesRankingPrefixOf = (mode) => (mode === BATTLE_MODE_TACTICS_SPECIES
  ? TACTICS_SPECIES_RANKING_PREFIX : SPECIES_RANKING_PREFIX);
const speciesRankingModeOf = (prefix) => (String(prefix).toLowerCase() === TACTICS_SPECIES_RANKING_PREFIX.toLowerCase()
  ? BATTLE_MODE_TACTICS_SPECIES : BATTLE_MODE_SPECIES_CHALLENGE);
const isSpeciesRankingPrefix = (prefix) => {
  const lower = String(prefix).toLowerCase();
  return lower === SPECIES_RANKING_PREFIX.toLowerCase()
    || lower === TACTICS_SPECIES_RANKING_PREFIX.toLowerCase();
};
const speciesChallengeRankingDifficulty = (speciesId, difficultyId, mode = BATTLE_MODE_SPECIES_CHALLENGE) => {
  const lineage = speciesChallengeLineages().find(item => item.id === speciesId);
  if (!lineage || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)) return null;
  return `${speciesRankingPrefixOf(mode)}${SPECIES_RANKING_SEPARATOR}${lineage.id}${SPECIES_RANKING_SEPARATOR}${difficultyId}`;
};
// ランキングキーから種族と難易度へ戻す。知らない組み合わせはnull(既存キーとして扱う)
const parseSpeciesChallengeRankingDifficulty = (key) => {
  const parts = String(key ?? '').trim().split(SPECIES_RANKING_SEPARATOR);
  if (parts.length !== 3 || !isSpeciesRankingPrefix(parts[0])) return null;
  const lineage = speciesChallengeLineages().find(item => item.id.toLowerCase() === parts[1].toLowerCase());
  const difficultyId = SPECIES_CHALLENGE_DIFFICULTY_IDS.find(id => id.toLowerCase() === parts[2].toLowerCase());
  return lineage && difficultyId ? { speciesId:lineage.id, difficultyId, mode:speciesRankingModeOf(parts[0]) } : null;
};
// 種族をまたいだ「全種族」の全国ランキング。
//
// ★これは読み取り専用の合成キーで、この値をdifficultyへ保存することは一切ない。
//   実体は Species-<各血統>-<難易度> の行そのままで、取りにいくときだけ
//   その難易度の全種族ぶんのキーへ展開して1回のリクエストにまとめる(sbFetchRankings)。
//   新しい行も列も増やさないので、これまでに送られた記録がそのまま並ぶ。
//   別キーを新設して二重送信する方法もあるが、それだと過去の記録が1件も出ないうえ、
//   1周回につき送信が2回に増えて失敗する場所も増えるため採らない。
// 血統idに 'all' は存在しない(data/lineages.js)。実在する種族のキーと重ならないよう、
// 先に parseSpeciesChallengeRankingDifficulty を通してからこちらを見る。
const SPECIES_RANKING_ALL_ID = 'all';
// ランキング画面の種族タブのid。血統idとぶつからない名前にする
const SPECIES_RANK_TAB_ALL = 'allSpecies';
const SPECIES_RANK_TAB_SELF_BEST = 'selfBest';
const speciesChallengeAllRankingDifficulty = (difficultyId, mode = BATTLE_MODE_SPECIES_CHALLENGE) =>
  (SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)
    ? `${speciesRankingPrefixOf(mode)}${SPECIES_RANKING_SEPARATOR}${SPECIES_RANKING_ALL_ID}${SPECIES_RANKING_SEPARATOR}${difficultyId}`
    : null);
const parseSpeciesChallengeAllRankingDifficulty = (key) => {
  const parts = String(key ?? '').trim().split(SPECIES_RANKING_SEPARATOR);
  if (parts.length !== 3 || !isSpeciesRankingPrefix(parts[0])) return null;
  if (parts[1].toLowerCase() !== SPECIES_RANKING_ALL_ID) return null;
  // 実在する血統と同じidなら、そちらの解釈を優先する(取り違えを構造的に防ぐ)
  if (speciesChallengeLineages().some(item => item.id.toLowerCase() === SPECIES_RANKING_ALL_ID)) return null;
  const difficultyId = SPECIES_CHALLENGE_DIFFICULTY_IDS.find(id => id.toLowerCase() === parts[2].toLowerCase());
  return difficultyId ? { difficultyId, mode:speciesRankingModeOf(parts[0]) } : null;
};
// 「全種族」を、実際にDBへ入っている種族別キーの一覧へ展開する
const speciesChallengeAllRankingMembers = (difficultyId, mode = BATTLE_MODE_SPECIES_CHALLENGE) => speciesChallengeLineages()
  .map(lineage => speciesChallengeRankingDifficulty(lineage.id, difficultyId, mode))
  .filter(Boolean);
// 「全種族」の一覧で、1件ごとの記録がどの種族のものかを表示するための短いラベル。
// difficulty列(Species-<血統id>-<難易度id>)から血統名を戻すだけで、既存キーの意味は変えない。
// 知らないキーや列が来ていない古い記録ではnullを返し、呼び出し側でバッジごと出さない
const speciesRankingLabel = (difficultyKey) => {
  const parsed = parseSpeciesChallengeRankingDifficulty(difficultyKey);
  if (!parsed) return null;
  const lineage = speciesChallengeLineages().find(item => item.id === parsed.speciesId);
  return lineage ? `${lineage.name}種` : null;
};
// 極限の段階ID。知らない値が来ても実装済みの段階へ落として、ランキングのキーを壊さない
// 内部難易度も将来用の記録・ランキングIDへ正規化できる。通常UIへの公開可否はavailableで別管理し、
// デバッグ戦は送信入口で遮断するため、ここで未公開IDを別難易度へ混ぜない。
const normalizeExtremeDifficulty = (value) => (ALL_EXTREME_DIFFICULTIES
  .find(setting => setting.id === value) ? value : EXTREME_SETTING.id);
// そのモード・難易度の記録を置く難易度キー。チャレンジは従来どおりの値をそのまま使う。
// 極限チャレンジは diff に極限の段階ID(EXTREMEなど)を渡す
// 種族チャレンジだけは種族(主血統)も要るので、第3引数で受け取る
const rankingDifficultyForMode = (mode, diff, speciesId=null) => {
  // ★ジャック戦は全国ランキングへ送らない(与ダメージは raid_jack_hits へ別に送る)。
  //   ここまで来たら送信の分岐が漏れている。静かに Tactics<難易度> を返すと通常タクティクスの行を汚すので、例外で止める
  if (isRaidJackMode(mode)) throw new Error(`raid jack has no ranking difficulty: ${String(mode)}`);
  if (isSpeciesChallengeMode(mode)) {
    const key = speciesChallengeRankingDifficulty(speciesId, diff, mode);
    if (!key) throw new Error(`unknown species challenge ranking: ${String(speciesId)}/${String(diff)}`);
    return key;
  }
  if (typeof EXTREME_MODE !== 'undefined' && EXTREME_MODE && mode === EXTREME_MODE.id) {
    return `${EXTREME_RANKING_PREFIX}${normalizeExtremeDifficulty(diff)}`;
  }
  // ★タクティクスプロは Tactics と Pro を重ねた TacticsPro<難易度>(β版は末尾に Beta)。
  //   isTacticsMode より先に見る(あとに置くと Tactics<難易度> になってしまう)
  if (mode === BATTLE_MODE_TACTICS_PRO) {
    return `${tacticsProRankingPrefix()}${normalizeBattleDifficulty(diff)}`;
  }
  if (isTacticsMode(mode)) return `${TACTICS_RANKING_PREFIX}${normalizeBattleDifficulty(diff)}`;
  return isProMode(mode) ? `${PRO_RANKING_PREFIX}${normalizeBattleDifficulty(diff)}` : normalizeBattleDifficulty(diff);
};
// ランキングの難易度キーから、表示に使う素の難易度へ戻す
const rankingDifficultyBase = (key) => {
  const text = String(key || '');
  const species = parseSpeciesChallengeRankingDifficulty(text);
  if (species) return species.difficultyId;
  if (text.startsWith(EXTREME_RANKING_PREFIX)) return text.slice(EXTREME_RANKING_PREFIX.length);
  // TacticsProBeta → TacticsPro → Tactics の順で落とす
  // (順番を逆にすると 'ProHard' や 'BetaHard' が残る)
  if (text.startsWith(`${TACTICS_PRO_RANKING_PREFIX}${TACTICS_PRO_BETA_SUFFIX}`)) {
    return text.slice(TACTICS_PRO_RANKING_PREFIX.length + TACTICS_PRO_BETA_SUFFIX.length);
  }
  if (text.startsWith(TACTICS_PRO_RANKING_PREFIX)) return text.slice(TACTICS_PRO_RANKING_PREFIX.length);
  if (text.startsWith(TACTICS_RANKING_PREFIX)) return text.slice(TACTICS_RANKING_PREFIX.length);
  return text.startsWith(PRO_RANKING_PREFIX) ? text.slice(PRO_RANKING_PREFIX.length) : text;
};
const normalizeRankingDifficulty = (value) => {
  // 種族チャレンジのキーは種族×難易度の組で決まるので、固定リストではなく組み合わせで確かめる
  const species = parseSpeciesChallengeRankingDifficulty(value);
  if (species) return speciesChallengeRankingDifficulty(species.speciesId, species.difficultyId, species.mode);
  // 「全種族」は保存には使わない読み取り専用の合成キー。取得のときだけ種族別キーへ展開する
  const speciesAll = parseSpeciesChallengeAllRankingDifficulty(value);
  if (speciesAll) return speciesChallengeAllRankingDifficulty(speciesAll.difficultyId, speciesAll.mode);
  const compact = String(value ?? '').trim().replace(/\s+/g, '').toLowerCase();
  const canonical = RANKING_DIFFICULTY_KEYS.find(key => key.toLowerCase() === compact);
  if (!canonical) throw new Error(`unknown ranking difficulty: ${String(value)}`);
  return canonical;
};
// 通信、state、リクエスト管理、画面参照で共有する唯一のランキング内部キー。
// 表示ラベルや大文字小文字の異なる入力を、そのままオブジェクトキーにしない。
const rankingDifficultyKey = (value) => normalizeRankingDifficulty(value);

// 難易度ごとの記録を取得する。order を変えることで「スコア上位」と「レベル上位」を出し分ける
// 表示件数。rankingsテーブルにdifficulty+scoreの索引が無く、取得のたびに全行を走査して
// 並べ替えているため、件数を増やすとそのまま待ち時間になる。索引を追加するまでは20件にする。
// 一覧に見せる件数(難易度タブを選んだときは、その1難易度だけを取りにいく)。
// 20件→50件にしても、通信は1難易度ぶんで +24KB、描画は +14ms しか増えない
// (実測 tools/ranking-dye-cost-check.js)
const RANKING_SCORE_LIMIT = 50;
// 難易度を指定せずにまとめて取りにいくとき(いまは呼ぶ場所が無い)の1難易度あたりの件数。
// ここで50件にすると9難易度ぶん=450行(約367KB)になるので、控えめにしておく。
// ブリーダーLv・絆Lvは難易度で絞らない専用の取得(絆Lvは RANKING_LEVEL_FETCH_LIMIT の1回、
// ブリーダーLvは sbFetchAllBreederRows のページ送り)なので、この値の影響は受けない
const RANKING_BULK_LIMIT = 20;
// 取得ごとの詳細ログは切り分け用。常時出すと件数ぶんの文字列生成が毎回走るので、
// 必要なときだけ localStorage の mh_ranking_debug='1' で有効にする(エラーは常に出す)。
const rankingDebugEnabled = () => { try { return window.localStorage.getItem('mh_ranking_debug') === '1'; } catch { return false; } };
const rankingLog = (requestId, event, detail={}) => { if (rankingDebugEnabled()) console.info('[ranking][diagnostic]', { requestId, event, at: new Date().toISOString(), ...detail }); };
// レベル系ランキングは難易度で絞らず1回で取る。件数が多いほど並べ替えと転送に時間がかかるため、
// 表示に必要な範囲にとどめる。
// 絆Lvは編成(party)ごと取るので1行が重い。ただし60件では取得枠が狭すぎて、
// プレイ直後の自分の記録すら入らないことがあったため広げた
const RANKING_LEVEL_FETCH_LIMIT = 120;
// 絆Lvは「新しい記録」から取りたい。以前は order=id.desc だけを使っていたが、
// rankings.id が uuid の場合 id.desc は作成順にならず、毎回ばらばらの記録を拾ってしまう
// (スコアは score.desc、ブリーダーLvは level.desc なので影響が無く、絆Lvだけが
//  「プレイしても更新されない」ように見えていた)。
// 記録した時刻で並べ、その列が使えない環境では従来どおり id.desc へ落とす。
const BOND_RANKING_ORDERS = ['created_at.desc.nullslast', 'id.desc'];
// ブリーダーLvは「1人1行」ではなく、プレイのたびに増える記録(1プレイ=1行)から
// 名前ごとにまとめて出す。そのため「上位N行」を取る作りだと、よく遊ぶ人の過去の記録が
// 枠を食いつぶし、Lvの低い人は1行も取れずに一覧から丸ごと消えてしまう。
// (60行では7人いても3人しか出ず、400行へ増やしたあとも記録が貯まって再発した)
// 行数を増やして誤魔化すのではなく、行が尽きるまでページ送りして全員を必ず集計する。
// 取るのは name/level/icon の3列だけなので1行は数十バイトで、1万行でも数百KBに収まる。
const RANKING_BREEDER_PAGE_SIZE = 2000;
// 万一記録が想定以上に増えても通信が止まらないようにする上限。
// ここに達したときはLvの高い側から読めたぶんだけで集計する
const RANKING_BREEDER_MAX_ROWS = 24000;
const RANKING_BREEDER_MAX_PAGES = 12;
// ブリーダーLvは編成(party)を使わない。partyはJSONで1行あたりが大きいため、
// 使わない場面では取得しないだけで転送量と待ち時間がはっきり減る
const RANKING_SELECT_FULL = 'user_name,hero,party,score,level,icon,created_at';
const RANKING_SELECT_NO_PARTY = 'user_name,hero,score,level,icon,created_at';
// ブリーダーLvの一覧は名前・レベル・アイコンしか出さない。全件をページ送りで読むので、
// 使わない列(hero/score)まで運ばない
const RANKING_SELECT_BREEDER = 'user_name,level,icon';

// ==================== 周回の結果(ターン数・到達WAVE) ====================
// 「クリアしたときの累計ターン数」と「どのWAVEで終わったか」をスコアランキングに出すための列。
// rankings へ後から足す列なので、SQLをまだ適用していない環境が必ず存在する。
//
// 【なぜ気を付けるか】
// PostgRESTは知らない列を送る/選ぶと400を返す。ここを素通しにすると、列が無い環境では
// スコアの保存そのものが失敗し、ランキングも開けなくなる(既存の記録を壊しはしないが、
// 新しい記録が1件も残らなくなる)。そこで、一度400で気付いたらその後は列を外して動く。
// SQLを適用すればアプリ側は何もしなくても自動的に載りはじめる。
const RANKING_RUN_STATS_COLUMNS = 'turns,reached_wave';
let _rankingRunStatsUnavailable = false;
const rankingRunStatsUnavailable = () => _rankingRunStatsUnavailable;
// 「その列は無い」という応答かどうか。通信の失敗や権限の失敗と取り違えない
//   選ぶとき  … 400 + 42703 (column rankings.turns does not exist)
//   送るとき  … 400 + PGRST204 (Could not find the 'turns' column of 'rankings')
const _isMissingColumnError = (status, body) => {
  if (status !== 400) return false;
  const text = String(body || '');
  if (!/turns|reached_wave/i.test(text)) return false;
  return /PGRST204|PGRST100|42703|does not exist|Could not find the/i.test(text);
};
// 遊んだ累計ターン数の列 played_turns(2026-11-01 社長「負けたときもターン数を記録して」)。
// turns は「クリアしたときのターン数」で最速クリアの表示・並びに使うので意味を変えず、
// クリアでも負けでも入る値は別の列へ送る。送るだけで、取得・表示には使わない。
// 列がまだ無い環境(SQL適用前)では400になるので、一度気付いたら以後は外して送る(記録を落とさない)
let _rankingPlayedTurnsUnavailable = false;
const _isMissingPlayedTurnsError = (status, body) => {
  if (status !== 400) return false;
  const text = String(body || '');
  if (!/played_turns/i.test(text)) return false;
  return /PGRST204|PGRST100|42703|does not exist|Could not find the/i.test(text);
};
// 取得する列。ターン数を使う一覧(スコア)にだけ足す。ブリーダーLvの一覧は
// 全件をページ送りで読むので、使わない列を運ばせない
const rankingSelectWithRunStats = (base) =>
  (_rankingRunStatsUnavailable || !base || !base.includes('score')) ? base : `${base},${RANKING_RUN_STATS_COLUMNS}`;

// ==================== プロフィールフレーム(2026-09-15) ====================
// ランキングで「その人が選んでいる飾り枠」を出すための列。rankings へ後から足すNULL許容の
// 1列で、既存の行はNULLのまま(NULL = フレームなし)。順位・スコア・集計には一切関わらない。
//
// turns / reached_wave / breeder_id とまったく同じ構えにしてある。
// PostgRESTは知らない列を送る/選ぶと400を返すので、素通しにすると
//   ・送るとき … 記録が1件も保存できない
//   ・選ぶとき … ランキングが開けない
// になる。一度400で気付いたらその後は列を外して動き、SQLを適用すれば自動的に載りはじめる。
// これで「SQLの適用」と「アプリの公開」はどちらが先でもよい。
//
// ★ビューや関数(全曲合算・週間・イベント)も同じ列名で返すので、判定と旗はここで共有する。
const RANKING_PROFILE_FRAME_COLUMN = 'profile_frame';
let _rankingProfileFrameUnavailable = false;
const rankingProfileFrameUnavailable = () => _rankingProfileFrameUnavailable;
// 「profile_frame という列は無い」という応答かどうか。通信の失敗や権限の失敗と取り違えない
//   選ぶとき  … 400 + 42703 / PGRST100(column rankings.profile_frame does not exist)
//   送るとき  … 400 + PGRST204(Could not find the 'profile_frame' column of 'rankings')
//   関数      … 404 + PGRST202(関数の戻り値に無い)
const _isMissingProfileFrameError = (status, body) => {
  if (status !== 400 && status !== 404) return false;
  const text = String(body || '');
  if (!/profile_frame/i.test(text)) return false;
  return /PGRST202|PGRST204|PGRST205|PGRST200|PGRST100|42703|42883|does not exist|Could not find the/i.test(text);
};
// 取得する列へ profile_frame を足す。無いと分かっている間は足さない
const rankingSelectWithProfileFrame = (base) =>
  (_rankingProfileFrameUnavailable || !base) ? base : `${base},${RANKING_PROFILE_FRAME_COLUMN}`;
// 取得する列へ breeder_id を足す(2026-09-16)。
// 「いまの見た目」を引くときに、名前ではなく**IDで**その人を特定するために要る。
// 名前だけで引くと、名前を変えた人が自分の記録に当たらなくなる。
// 列がまだ無い環境では外す(そのときは名前で引く=これまでどおりの動き)。
const rankingSelectWithBreederId = (base) =>
  (_rankingBreederIdUnavailable || !base) ? base : `${base},breeder_id`;
// 送る行から profile_frame を落とす(列がまだ無い環境で記録を落とさないため)
const rankingRowWithoutProfileFrame = (row) => {
  const { profile_frame, ...rest } = row || {};
  return rest;
};
// 受け取った行から、画面へ出すフレームidを取り出す。
// 知らないid・未公開のid・NULL・壊れた値はすべて「フレームなし」へ倒れる
// (normalizeProfileFrameId が唯一の判定。data/breeder.js)
const rankingProfileFrameFromRow = (row) => normalizeProfileFrameId(row?.profile_frame);
// bond_levels の1行を、rankings から集計したものと同じ形のエントリへ直す。
// 表示側(renderBondRankingEntry)はどちらから来た行かを知らなくてよい
const bondLevelRowToEntry = (row) => applyLatestBreederProfile(bondLevelRowFromRow(row));
// 行を素直な形へ直すところ(見た目のかぶせは bondLevelRowToEntry が行う)
const bondLevelRowFromRow = (row) => {
  const monsterId = row?.monster_id || null;
  const monName = ALL_PLAYER_MONSTERS[monsterId]?.name || row?.mon_name || null;
  const bondLevel = Number(row?.bond_level);
  if (!monName || !Number.isFinite(bondLevel) || bondLevel <= 0) return null;
  const individualId = String(row?.individual_id || '');
  return {
    userName: row?.user_name || '名無しのブリーダー',
    // ブリーダーID(2026-09-16)。あれば「いまの見た目」も改名の見分けもこれで決まる。
    // 列を足す前の記録には無いので、そのときは今までどおり名前で見分ける
    breederId: (typeof row?.breeder_id === 'string' && row.breeder_id) ? row.breeder_id : null,
    icon: row?.icon ?? null,
    profileFrame: rankingProfileFrameFromRow(row),
    monName, bondLevel, monsterId,
    imgUrl: ALL_PLAYER_MONSTERS[monsterId]?.iconUrl || null,
    emoji: ALL_PLAYER_MONSTERS[monsterId]?.emoji || null,
    masuId: individualId.startsWith('legacy:') ? null : (individualId || null),
    // 詳細表示に使う育成スナップショット(古い記録には無い)
    detail: row?.detail ?? null,
    colors: Array.isArray(row?.colors) ? row.colors : [],
    individualId,
  };
};
// 正本テーブルの結果と、rankings から集計した結果を1つに束ねる。
// 同じ「人 × 個体」は正本テーブル側を採用し、正本にまだ載っていない人だけ
// 従来どおり rankings の集計で補う(テーブルを作った直後から一覧が欠けないようにするため)。
//
// ★「人」の見分けはブリーダーIDを最優先にする(2026-09-16)。
//   bond_levels の主キーは (user_name, individual_id) なので、名前を変えると
//   同じマスモンが古い名前と新しい名前の2行になって残る。行を消すのは危険なので消さず、
//   **ここで1行にまとめて見せる**(絆Lvの高いほう＝いまの値を採用する)。
//   IDが無い古い行は、これまでどおり名前で見分ける。
const bondRankingIndividualOf = (e) =>
  e?.individualId || (e?.masuId != null && String(e.masuId) !== '' ? String(e.masuId) : `legacy:${e?.monsterId || e?.monName}`);
const bondRankingKeyOf = (e, bridge = null) => {
  const id = resolveBreederIdFor(e, bridge);
  return id ? `id:${id}\u0000${bondRankingIndividualOf(e)}`
            : `name:${e?.userName}\u0000${bondRankingIndividualOf(e)}`;
};
const mergeBondRankingEntries = (primaryEntries, legacyEntries) => {
  const merged = new Map();
  // 「名前 → ID」の橋は、正本と旧経路の両方を見てから作る
  // (IDの付いた行と付いていない行が混ざっていても、同じ人なら1つに束ねるため)
  const bridge = breederIdBridgeFrom([...(primaryEntries || []), ...(legacyEntries || [])]);
  // 同じ鍵が重なったら、絆Lvの高いほうを残す(改名で2行になっている人はここで1行になる)
  const put = (e, onlyIfNew) => {
    if (!e) return;
    const key = bondRankingKeyOf(e, bridge);
    const current = merged.get(key);
    if (!current) { merged.set(key, e); return; }
    if (onlyIfNew) return;
    if ((Number(e.bondLevel) || 0) > (Number(current.bondLevel) || 0)) merged.set(key, e);
  };
  (primaryEntries || []).forEach(e => put(e, false));
  (legacyEntries || []).forEach(e => put(e, true));
  return [...merged.values()].sort((a, b) => b.bondLevel - a.bondLevel);
};
// 同じ人の同じモンスターは、いちばん上の1体だけを見せる(2026-10-07 ユーザー指示
// 「1人同モンスター1体。モッチー、ミタラシは並ぶけどモッチー、モッチーとはならない」)。
// マーケットで同じ種族を何体も持つ人は、まだ育てていない絆Lv.1の子まで1体ずつ並び、
// 種族のタブが同じ人で埋まっていた(ユーザー報告「ききがランキングにいっぱいいる」)。
// ★並べ替え済みの一覧を受け取り、先に出てきた(＝その一覧の物差しでいちばん上の)1体を残す。
//   絆Lvの一覧なら絆Lvの、総合力の一覧なら総合力のいちばん高い子が残る
// ★「人」は束ねるときと同じくブリーダーIDで見分ける(名前で束ねると同名の別人が消える)。
//   違うモンスター(モッチーとミタラシ・ケンシモッチー)は別に並ぶ
// ★見せ方だけを変える。bond_levels の行は1行も消さない
const pickTopPerBreederMonster = (sortedEntries) => {
  const list = Array.isArray(sortedEntries) ? sortedEntries : [];
  const bridge = breederIdBridgeFrom(list);
  const seen = new Set();
  return list.filter((e) => {
    if (!e) return false;
    const id = resolveBreederIdFor(e, bridge);
    const key = `${id ? `id:${id}` : `name:${e.userName}`}\u0000${e.monsterId || e.monName || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
// ==================== 絆Lvの正本テーブル(bond_levels) ====================
// 絆Lvは編成(party)のJSONの中にあるため、rankings からはDB側で「絆Lvの高い順」に
// 並べられない。そのため新着順に RANKING_LEVEL_FETCH_LIMIT 行だけ取ってアプリ側で
// 集計しており、よく遊ぶ人の記録で枠が埋まると、しばらく遊んでいない人が一覧から
// 丸ごと消える(ブリーダーLvで2度起きたのと同じ構造の問題)。
// そこで「1人 × 1個体で必ず1行」の専用テーブルへ、プレイ終了時に上書き保存する。
//
// テーブルがまだ無い環境でも動くようにしてある(適用前・適用中でも壊れない)。
// 1度でも「テーブルが無い」と分かったら、そのセッションでは以後アクセスしない。
const BOND_LEVELS_TABLE = 'bond_levels';
const BOND_LEVELS_SELECT = 'user_name,individual_id,monster_id,mon_name,bond_level,icon,detail,colors';
// プロフィールフレーム(2026-09-15)。bond_levels は rankings とは別のテーブルなので、
// 「列があるかどうか」も別に覚える(片方だけSQLを当てた環境で取り違えないため)。
// 判定そのもの(_isMissingProfileFrameError)と正規化は rankings と同じものを使う。
let _bondLevelsProfileFrameUnavailable = false;
const bondLevelsProfileFrameUnavailable = () => _bondLevelsProfileFrameUnavailable;
const bondLevelRowsWithoutProfileFrame = (rows) =>
  (Array.isArray(rows) ? rows : []).map(row => rankingRowWithoutProfileFrame(row));
// ブリーダーID(2026-09-16)。bond_levels は主キーが (user_name, individual_id) ＝
// 「名前 × 個体」なので、人を見分ける手がかりが名前しか無かった。そのため
// 改名すると同じマスモンが2行に分かれて並び、同名の人がいるとどれが誰か決められなかった
// (ユーザー指摘「名前管理はさすがにだめだろ」)。rankings と同じ breeder_id を持たせて、
// **表示ではIDで見分ける**。★主キーは変えない(既存の行を壊さないため)。
// 増えてしまった古い行は mergeBondRankingEntries がIDでまとめて1行に見せる。
// 列があるかどうかは rankings ともフレームとも別に覚える(どれか1つだけ当たっていても取り違えない)。
let _bondLevelsBreederIdUnavailable = false;
const bondLevelsBreederIdUnavailable = () => _bondLevelsBreederIdUnavailable;
const bondLevelRowsWithoutBreederId = (rows) =>
  (Array.isArray(rows) ? rows : []).map(row => { const { breeder_id, ...rest } = row || {}; return rest; });
// いま取れる列の並び。無いと分かっている列は最初から外す
const bondLevelsSelectColumns = () => {
  let select = BOND_LEVELS_SELECT;
  if (!_bondLevelsProfileFrameUnavailable) select += `,${RANKING_PROFILE_FRAME_COLUMN}`;
  if (!_bondLevelsBreederIdUnavailable) select += ',breeder_id';
  return select;
};
// 1行が数百バイトなので、種類別タブぶんまで含めて1回で取り切れる余裕を持たせる
const BOND_LEVELS_FETCH_LIMIT = 1000;
// 「テーブルが無い」と分かったあとは、毎回404を出しにいかない
let _bondLevelsUnavailable = false;
const bondLevelsUnavailable = () => _bondLevelsUnavailable;
// PostgRESTはテーブルが無いとき404 + PGRST205 を返す。権限や通信の失敗と取り違えない
const _isMissingTableError = (status, body) => {
  if (status !== 404) return false;
  return /PGRST205|Could not find the table|does not exist/i.test(String(body || ''));
};
// 絆Lvの正本を読む。テーブルが無ければ null を返し、呼び出し側は今までどおり
// rankings から集計する(新旧併用)
const sbFetchBondLevels = async (requestId='untracked') => {
  if (_bondLevelsUnavailable) return null;
  await ensureBreederProfiles(requestId);
  const select = bondLevelsSelectColumns();
  const url = `${SUPABASE_URL}/rest/v1/${BOND_LEVELS_TABLE}?select=${select}`
    + `&order=bond_level.desc.nullslast&limit=${BOND_LEVELS_FETCH_LIMIT}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    const body = await res.text();
    if (!res.ok) {
      // プロフィールフレームの列がまだ無い環境。外して取り直せば今までどおり出せる
      // (飾り枠が出ないだけで、絆Lv・総合力の順位は変わらない)
      if (select.includes(RANKING_PROFILE_FRAME_COLUMN) && _isMissingProfileFrameError(res.status, body)) {
        _bondLevelsProfileFrameUnavailable = true;
        rankingLog(requestId, 'bond-levels-profile-frame-missing', { status: res.status });
        return sbFetchBondLevels(requestId);
      }
      // ブリーダーIDの列がまだ無い環境。外して取り直せば今までどおり出せる
      // (名前で見分けるだけに戻り、絆Lv・総合力の順位は変わらない)
      if (select.includes(',breeder_id') && _isMissingBreederIdError(res.status, body)) {
        _bondLevelsBreederIdUnavailable = true;
        rankingLog(requestId, 'bond-levels-breeder-id-missing', { status: res.status });
        return sbFetchBondLevels(requestId);
      }
      if (_isMissingTableError(res.status, body)) {
        _bondLevelsUnavailable = true;
        rankingLog(requestId, 'bond-levels-missing', { status: res.status });
        return null;
      }
      throw new Error(`bond_levels ${res.status}: ${body || res.statusText}`);
    }
    const rows = JSON.parse(body || '[]');
    rankingLog(requestId, 'bond-levels-fetched', { received: Array.isArray(rows) ? rows.length : 0 });
    rememberLooksFromRows(rows);
    return Array.isArray(rows) ? rows : [];
  } finally {
    clearTimeout(timer);
  }
};
// 絆Lvの正本を書く。同じ個体は何度書いても1行のまま、最新の絆Lvで上書きされる
// (転生で下がった場合もそのまま反映する。いまの状態を映すのが正しいため)。
// ランキング送信の付随処理なので、失敗しても周回の進行は止めない。
const sbUpsertBondLevels = async (rows) => {
  if (_bondLevelsUnavailable || !Array.isArray(rows) || rows.length === 0) return false;
  // 列がまだ無いと分かっている間は、最初から外して送る
  let payload = _bondLevelsProfileFrameUnavailable ? bondLevelRowsWithoutProfileFrame(rows) : rows;
  if (_bondLevelsBreederIdUnavailable) payload = bondLevelRowsWithoutBreederId(payload);
  const url = `${SUPABASE_URL}/rest/v1/${BOND_LEVELS_TABLE}?on_conflict=user_name,individual_id`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { ...SB_HEADERS, 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(payload), signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text();
      // プロフィールフレームの列がまだ無い環境。飾り枠のために絆Lvの記録を落とさない。
      // その列だけ外して必ず送り直す(一度気付けば以後は最初から外して送る)
      if (!_bondLevelsProfileFrameUnavailable && _isMissingProfileFrameError(res.status, body)) {
        _bondLevelsProfileFrameUnavailable = true;
        return sbUpsertBondLevels(bondLevelRowsWithoutProfileFrame(rows));
      }
      // ブリーダーIDの列がまだ無い環境。IDのために絆Lvの記録を落とさない。
      // その列だけ外して必ず送り直す(一度気付けば以後は最初から外して送る)
      if (!_bondLevelsBreederIdUnavailable && _isMissingBreederIdError(res.status, body)) {
        _bondLevelsBreederIdUnavailable = true;
        return sbUpsertBondLevels(bondLevelRowsWithoutBreederId(rows));
      }
      if (_isMissingTableError(res.status, body)) { _bondLevelsUnavailable = true; return false; }
      throw new Error(`bond_levels upsert ${res.status}: ${body || res.statusText}`);
    }
    return true;
  } finally {
    clearTimeout(timer);
  }
};
// ランキングへ送る編成から、絆Lvの正本へ入れる行を作る。
// 個体が特定できる記録は masuId、できない古い形は legacy:種ID でまとめる
// (どちらも rankings 側の集計と同じ考え方)。
const bondLevelRowsFromParty = (userName, icon, party, profileFrame = null, breederId = null) => {
  const byIndividual = new Map();
  (Array.isArray(party) ? party : []).forEach(member => {
    const bondLevel = Number(member?.bondLevel);
    if (!member || !Number.isFinite(bondLevel) || bondLevel <= 0) return;
    const monsterId = member.baseId || member.monsterId || member.id || null;
    const monName = ALL_PLAYER_MONSTERS[monsterId]?.name || member.name || null;
    if (!monName) return;
    const individualId = (member.masuId != null && String(member.masuId) !== '')
      ? String(member.masuId) : `legacy:${monsterId || monName}`;
    // 同じ周回に同じ個体が2枠入ることは無いが、万一重なったら高い方を残す
    const current = byIndividual.get(individualId);
    if (current && current.bond_level >= bondLevel) return;
    byIndividual.set(individualId, {
      user_name: userName || '名無しのブリーダー',
      individual_id: individualId,
      // ブリーダーID。作れない端末では列ごと付けない(既存の行と同じくNULLのまま)
      ...(typeof breederId === 'string' && breederId ? { breeder_id: breederId } : {}),
      monster_id: monsterId, mon_name: monName,
      bond_level: Math.floor(bondLevel),
      icon: icon ?? null,
      // プロフィールフレーム。選んでいなければ列ごと付けない(既存の行と同じくNULLのまま)
      ...(rankingProfileFrameValue(profileFrame) ? { profile_frame: rankingProfileFrameValue(profileFrame) } : {}),
      detail: member.detail ?? null,
      colors: Array.isArray(member.colors) ? member.colors : null,
    });
  });
  return [...byIndividual.values()];
};
// ==================== 絆Lv・総合力のリアルタイム更新(2026-09-27) ====================
// これまでは周回の終わりに「編成にいたマスモン」の行だけを書いていたため、
// アイテム・融合・強化・モンヒロビートで育てた分は、その子を次に周回へ連れて行くまで
// 順位に出なかった(ユーザー指示「リアルタイムで」)。手持ちのマスモン全員から、周回の終わりと
// まったく同じ形の行を作り、前に送った内容から変わった行だけを上書きする。
// 送った内容は新しい保存キーへ指紋だけ残す(起動のたびに全員を送り直さないため)。
const BOND_LIVE_SYNC_KEY = 'mh_bond_live_sync_v1';
// 変化が落ち着いてから送るまでの待ち時間と、送る間隔の下限。
// 絆経験値は周回やアイテムのたびに細かく動くので、1回ごとに送らない
const BOND_LIVE_SYNC_DELAY_MS = 4000;
const BOND_LIVE_SYNC_MIN_INTERVAL_MS = 20000;
// 1回の送信に詰める行数の上限(1行が数百バイト〜1KB程度。手持ちが多い人でも分けて送る)
const BOND_LIVE_SYNC_CHUNK = 50;
// 周回の終わりの party[] と同じ形の要素をマスモン1体から作り、同じ bondLevelRowsFromParty を通す
// (行の作り方を2通りにしない)
const bondLevelRowsFromMasuMons = (userName, icon, masuMons, profileFrame = null, breederId = null) => {
  const members = (Array.isArray(masuMons) ? masuMons : []).map(masu => {
    if (!masu || masu.id == null || !ALL_PLAYER_MONSTERS[masu.baseId]) return null;
    const colors = rankingPartyColors(masu.baseId, getMasuColors(masu));
    const dyed = colors.some(Boolean);
    return {
      id: masu.baseId, baseId: masu.baseId, monsterId: masu.baseId, masuId: masu.id,
      name: ALL_PLAYER_MONSTERS[masu.baseId]?.name || null,
      bondLevel: masuBondLevelInfo(masu).level,
      ...(dyed ? { colors } : {}),
      detail: rankingMasuDetail(masu),
    };
  }).filter(Boolean);
  return bondLevelRowsFromParty(userName, icon, members, profileFrame, breederId);
};
// 行の指紋。名前・アイコン・フレームも含めるので、どれが変わっても送り直す
const bondLevelRowSignature = (row) => {
  const source = JSON.stringify(row || null);
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) { hash ^= source.charCodeAt(i); hash = Math.imul(hash, 16777619); }
  return (hash >>> 0).toString(36);
};
// 保存した指紋の一覧を読む。壊れていたら空から(全員を1回送り直すだけで、記録は壊れない)
const normalizeBondLiveSync = (raw) => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.sent && typeof raw.sent === 'object' && !Array.isArray(raw.sent)
    ? raw.sent : {};
  const sent = {};
  Object.keys(src).forEach(key => { if (typeof src[key] === 'string') sent[key] = src[key]; });
  return { version: 1, sent };
};
// 指紋の見出し。主キー (user_name, individual_id) と同じ組み合わせにする
const bondLiveSyncKeyOf = (row) => `${row.user_name}\u001f${row.individual_id}`;
// 前に送った指紋と違う行だけを返す
const bondLevelRowsToSync = (rows, sent) =>
  (Array.isArray(rows) ? rows : []).filter(row => (sent || {})[bondLiveSyncKeyOf(row)] !== bondLevelRowSignature(row));
const sbFetchRankings = async (diff, limit=RANKING_SCORE_LIMIT, order='score.desc.nullslast', offset=0, requestId='untracked', selectColumns=RANKING_SELECT_FULL) => {
  // 行を組み立てる前に「いまの見た目」をそろえておく(失敗しても投げない・TTLで間引く)
  await ensureBreederProfiles(requestId);
  // diff を省略(null)すると難易度で絞らず、全難易度をまとめて取る
  const normalizedDifficulty = diff == null ? null : normalizeRankingDifficulty(diff);
  // 必要な列だけを受け取り、過去記録が多い難易度でもレスポンスを不用意に大きくしない。
  // ターン数・到達WAVEはSQLをまだ適用していない環境では選べないので、そのときは外れる。
  const baseSelect = selectColumns || RANKING_SELECT_FULL;
  const select = rankingSelectWithBreederId(rankingSelectWithProfileFrame(rankingSelectWithRunStats(baseSelect)));
  // DBに保存する正規keyと同じ値をeqで取得する。ilikeによる別系統の
  // 取得条件を残さず、NormalもHardと完全に同じSELECT経路にする。
  //
  // 種族チャレンジの「全種族」だけは、その難易度の種族別キーをすべて並べた in.(...) にする。
  // これも前方一致(ilike)ではなく実在するキーの完全一致の並びなので、
  // 他モードの行(Normal / ProNormal / ExtremeEXTREME)が紛れ込むことは構造上ない。
  // 並べ替えと件数の絞り込みはDB側で効くので、通信は他のタブと同じ1回で済む。
  const speciesAllDifficulty = normalizedDifficulty == null ? null : parseSpeciesChallengeAllRankingDifficulty(normalizedDifficulty);
  const speciesAllMembers = speciesAllDifficulty ? speciesChallengeAllRankingMembers(speciesAllDifficulty.difficultyId, speciesAllDifficulty.mode) : [];
  const difficultyFilter = normalizedDifficulty == null
    ? ''
    : speciesAllDifficulty
      // 値ごとに符号化し、区切りのカンマだけを生のまま残す(値に「-」以外の記号は入らない)
      ? `&difficulty=in.(${speciesAllMembers.map(key => encodeURIComponent(`"${key}"`)).join(',')})`
      : `&difficulty=eq.${encodeURIComponent(normalizedDifficulty)}`;
  // 展開先が1件も無いときに in.() を送るとDB側の構文エラーになるので、その前に空で返す
  if (speciesAllDifficulty && speciesAllMembers.length === 0) return [];
  // 「全種族」だけは difficulty 列(Species-<血統id>-<難易度id>)も一緒に受け取る。
  // 展開した種族別キーがまとめて返るので、この列が無いとどの行がどの種族のものか
  // 一覧側で区別できない。他の難易度は元々1本のキーしか要求しないので不要
  const selectWithDifficulty = speciesAllDifficulty ? `${select},difficulty` : select;
  const url = `${SUPABASE_URL}/rest/v1/rankings?select=${selectWithDifficulty}${difficultyFilter}&order=${order}&limit=${limit}&offset=${offset}`;
  const startedAt = Date.now();
  rankingLog(requestId, 'request-start', {
    difficulty: normalizedDifficulty, requestedDifficulty: diff, category: 'ranking', rankingType: order, table: 'rankings',
    columns: select, limit, offset, url, supabaseUrl: SUPABASE_URL,
    keyLoaded: Boolean(SUPABASE_KEY), keyType: SUPABASE_KEY.startsWith('sb_publishable_') ? 'publishable' : 'legacy'
  });
  // モバイル回線などで接続だけが残り続けても、ランキング画面を永久に待機させない。
  const controller = new AbortController();
  // 8秒では「遅いだけで成功する取得」まで失敗扱いになり、そのたびに端末内の復旧表示へ
  // 落ちていた。回線が細くても待てる範囲まで伸ばす(それでも返らなければ打ち切る)
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    const body = await res.text();
    rankingLog(requestId, 'supabase-response', { difficulty: normalizedDifficulty, endedAt: new Date().toISOString(), elapsedMs: Date.now() - startedAt, status: res.status, statusText: res.statusText, ok: res.ok, dataCount: res.ok ? (() => { try { const parsed = JSON.parse(body); return Array.isArray(parsed) ? parsed.length : null; } catch { return null; } })() : null, error: res.ok ? null : body });
    if (!res.ok) {
      // ブリーダーIDの列がまだ無い環境。外して取り直す(そのときは名前で引く)
      if (select.includes(',breeder_id') && _isMissingBreederIdError(res.status, body)) {
        _rankingBreederIdUnavailable = true;
        rankingLog(requestId, 'breeder-id-column-missing-on-select', { status: res.status });
        return sbFetchRankings(diff, limit, order, offset, requestId, baseSelect);
      }
      // プロフィールフレームの列がまだ無い環境。外して取り直せば今までどおり表示できる
      // (飾り枠が出ないだけで、順位もスコアも変わらない)
      if (select.includes(RANKING_PROFILE_FRAME_COLUMN) && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', { status: res.status });
        return sbFetchRankings(diff, limit, order, offset, requestId, baseSelect);
      }
      // ターン数・到達WAVEの列がまだ無い環境。列を外して取り直せば今までどおり表示できる。
      // 一度気付いたら以後は最初から外して送るので、この寄り道は多くても1回きり
      if (select !== baseSelect && _isMissingColumnError(res.status, body)) {
        _rankingRunStatsUnavailable = true;
        rankingLog(requestId, 'run-stats-columns-missing', { status: res.status });
        return sbFetchRankings(diff, limit, order, offset, requestId, baseSelect);
      }
      throw new Error(`fetch ${res.status} ${res.statusText}; url=${url}; response=${body || '(empty)'}`);
    }
    try {
      const rows = JSON.parse(body);
      // 記録から分かる「その人の枠」を覚えておく(登録がまだ無い人の受け皿)
      rememberLooksFromRows(rows);
      return rows;
    } catch (e) {
      throw new Error(`invalid JSON; url=${url}; response=${body || '(empty)'}; error=${e.message}`);
    }
  } catch (error) {
    const normalized = error?.name === 'AbortError'
      ? new Error(`ranking request timed out after 8000ms; url=${url}`)
      : error;
    rankingLog(requestId, 'supabase-error', { difficulty: normalizedDifficulty, endedAt: new Date().toISOString(), elapsedMs: Date.now() - startedAt, timeout: error?.name === 'AbortError', networkError: error instanceof TypeError, name: normalized?.name, message: normalized?.message, stack: normalized?.stack });
    throw normalized;
  } finally {
    clearTimeout(timer);
  }
};
// ブリーダーLvの記録を名前ごとに1件へまとめ、最も高いレベルを採用する。
// 1プレイ=1行なので同じ人が何行も持つ。取得直後にここでまとめておくと、
// 端末へ残すキャッシュも人数ぶんの大きさで収まる
const aggregateBreederLevels = (rows) => {
  // ★束ねる単位はブリーダーID(2026-09-16)。名前で束ねると、改名した人が2行に分かれ、
  //   同名の別人が1行に混ざる。IDが決められない古い記録だけ、これまでどおり名前で束ねる
  const byBreeder = new Map();
  // 先に全行を見て「名前 → ID」の橋を作る。
  // モンビーの記録にはIDが付いていて、これまでのバトルの記録には付いていない。
  // 橋が無いと、同じ人がIDの行と名前の行に割れて2行並ぶ
  const bridge = breederIdBridgeFrom(rows);
  (rows || []).forEach(r => {
    const name = r?.userName || '名無しのブリーダー';
    const id = resolveBreederIdFor(r, bridge);
    const key = id ? `id:${id}` : `name:${name}`;
    const lv = Number(r?.level) || 0;
    const cur = byBreeder.get(key);
    if (!cur || lv > cur.level) byBreeder.set(key, { ...r, userName: name, level: lv });
  });
  return [...byBreeder.values()].filter(x => x.level > 0).sort((a, b) => b.level - a.level);
};
// ブリーダーLv用に、rankingsの全行をページ送りで読む。
// 1プレイ=1行なので同じ人が何行も持つ。「上位N行」では下位の人が消えるため、
// 行が尽きる(空のページが返る)まで読み進めてから名前ごとにまとめる。
const sbFetchAllBreederRows = async (requestId='untracked') => {
  const all = [];
  // 1ページの実際の件数はサーバー側の上限で要求より少なくなることがある。
  // 1ページ目の件数を「そのサーバーでの1ページ分」とみなし、それより少なくなったら最後のページとする
  let pageSize = RANKING_BREEDER_PAGE_SIZE;
  let offset = 0;
  for (let page = 0; page < RANKING_BREEDER_MAX_PAGES && offset < RANKING_BREEDER_MAX_ROWS; page++) {
    const got = await sbFetchRankings(null, pageSize, 'level.desc.nullslast', offset, requestId, RANKING_SELECT_BREEDER);
    const rows = Array.isArray(got) ? got : [];
    all.push(...rows);
    rankingLog(requestId, 'breeder-page', { page, offset, pageSize, received: rows.length, total: all.length });
    if (rows.length === 0) break;
    if (page === 0 && rows.length < pageSize) pageSize = rows.length;
    if (rows.length < pageSize) break;
    offset += rows.length;
  }
  return all;
};
// 記録を1件挿入する(1プレイ=1件)
const sbInsertScore = async (row) => {
  // 全国ランキングの書き込みは常にclear_id必須とする。呼び出し側の指定漏れで通常POSTへ
  // 戻る経路を残すと、タイムアウト後の再送などが同じクリアを別行として保存してしまう。
  if (typeof row?.clear_id !== 'string' || !row.clear_id.trim()) {
    throw new Error('ranking clear_id is required; unsafe insert skipped');
  }
  const normalizedRow = { ...row, difficulty: normalizeRankingDifficulty(row?.difficulty) };
  // ターン数・到達WAVEの列がまだ無い環境では、その2つを送ると400になり
  // 記録そのものが保存できない。無いと分かっている間は最初から外して送る
  if (_rankingRunStatsUnavailable) { delete normalizedRow.turns; delete normalizedRow.reached_wave; }
  // プロフィールフレームの列も同じ。無いと分かっている間は最初から外して送る
  if (_rankingProfileFrameUnavailable) delete normalizedRow.profile_frame;
  if (_rankingPlayedTurnsUnavailable) delete normalizedRow.played_turns;
  const requestId = `insert-${normalizedRow.difficulty}-${Date.now()}`;
  const query = '?on_conflict=clear_id';
  const prefer = 'resolution=ignore-duplicates,return=minimal';
  // 結果画面はこのPOSTが確定するまで入力をロックするため、通信が切れかけた端末でも
  // 永久に「処理中」にならないようGETと同じ上限を設ける。タイムアウト後はclear_id付きの
  // ローカル記録へ退避し、同じクリアを非冪等なPOSTで再送しない。
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    rankingLog(requestId, 'insert-start', {
      difficulty: normalizedRow.difficulty, table: 'rankings', clearId: normalizedRow.clear_id,
      score: normalizedRow.score, userName: normalizedRow.user_name, level: normalizedRow.level,
      hasIcon: Boolean(normalizedRow.icon), columns: Object.keys(normalizedRow), payload: normalizedRow
    });
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rankings${query}`, { method:'POST', headers:{...SB_HEADERS, 'Prefer':prefer}, body: JSON.stringify(normalizedRow), signal: controller.signal });
    const body = await res.text();
    let errorCode = null;
    if (body) {
      try { errorCode = JSON.parse(body)?.code || null; } catch {}
    }
    const isUniqueViolation = res.status === 409 && errorCode === '23505';
    rankingLog(requestId, 'insert-response', {
      difficulty: normalizedRow.difficulty, clearId: normalizedRow.clear_id,
      status: res.status, statusText: res.statusText, ok: res.ok,
      errorCode, isUniqueViolation, error: res.ok ? null : (body || res.statusText)
    });
    if (!res.ok) {
      // 遊んだターン数の列がまだ無い環境。その列だけを外して送り直す。
      // ★turns の判定(_isMissingColumnError)は「turns」を含む応答に反応するので、必ずこちらを先に見る
      if (!_rankingPlayedTurnsUnavailable && normalizedRow.played_turns !== undefined
          && _isMissingPlayedTurnsError(res.status, body)) {
        _rankingPlayedTurnsUnavailable = true;
        rankingLog(requestId, 'played-turns-column-missing', { status: res.status });
        const { played_turns, ...withoutPlayedTurns } = normalizedRow;
        return sbInsertScore(withoutPlayedTurns);
      }
      // プロフィールフレームの列がまだ無い環境。飾り枠のためにスコアを落とさない。
      // その列だけを外して必ず送り直す(一度気付けば以後は最初から外して送る)
      if (!_rankingProfileFrameUnavailable && normalizedRow.profile_frame !== undefined
          && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', { status: res.status });
        return sbInsertScore(rankingRowWithoutProfileFrame(normalizedRow));
      }
      // ターン数・到達WAVEの列がまだ無い環境。ここで諦めるとスコアが1件も残らなくなるので、
      // その2つを外して必ず送り直す(記録を落とさないことを最優先にする)。
      // 一度気付けば以後は最初から外して送るので、この寄り道は多くても1回きり
      if (!_rankingRunStatsUnavailable
          && (normalizedRow.turns !== undefined || normalizedRow.reached_wave !== undefined)
          && _isMissingColumnError(res.status, body)) {
        _rankingRunStatsUnavailable = true;
        rankingLog(requestId, 'run-stats-columns-missing', { status: res.status });
        const { turns, reached_wave, ...withoutRunStats } = normalizedRow;
        return sbInsertScore(withoutRunStats);
      }
      const error = new Error(`insert ${res.status}: ${body || res.statusText}`);
      error.status = res.status;
      error.body = body;
      error.code = errorCode;
      error.isUniqueViolation = isUniqueViolation;
      throw error;
    }
    return { saved: true, status: res.status, body, row: normalizedRow };
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('ranking insert timed out after 8000ms');
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

// 検査(tools/ranking-run-stats-check.js)からスコア送信だけを呼べるようにしておく。
// 「turns/reached_wave の列がまだ無い環境でもスコアが保存できること」は、
// 実際に1周遊ばないと通らない経路だと確かめるのに何分もかかるうえ、
// 落ちたときの被害(記録が1件も残らない)が大きいので、ここだけ直接叩けるようにする。
// 読み出し専用の参照を1つ足すだけで、ゲーム側の動きは何も変わらない。
try { if (typeof window !== 'undefined') window.__mhTestHooks = { ...(window.__mhTestHooks || {}), sbInsertScore, rankingRunStatsUnavailable }; } catch {}

// 全国保存と端末内フォールバックの成否を混同しない共通送信経路。
// insertが失敗しても診断情報を端末側の行へ残すが、全国保存成功としては返さない。
const persistRankingScore = async ({ row, insertScore=sbInsertScore, saveLocal }) => {
  try {
    const response = await insertScore(row);
    return { nationalSaved: response?.saved === true, localSaved: false, response, error: null };
  } catch (error) {
    let localSaved = false;
    try {
      await saveLocal(error);
      localSaved = true;
    } catch (localError) {
      console.error('[ranking] local fallback also failed:', localError && localError.message ? localError.message : localError);
    }
    return { nationalSaved: false, localSaved, response: null, error };
  }
};

// ===== 送れなかった記録を、あとで送り直すための道具(2026-09-13) =====
//
// 全国ランキングへの送信が失敗すると、これまでは端末へ退避するだけで終わっていた。
// 画面にも何も出ないので、プレイヤーからは「出したのに載らない」としか見えない。
// 実際に、rankings.score が int4 だったころの 45,054,226,345(約450億)が
// 22003 で拒否され、そのまま端末に眠っていた。
//
// ここは「退避した記録を読んで、送り直す形へ戻す」ところだけを純粋な関数にしてある。
// 通信も保存もしないので、tools/ranking/pending-resend-check.js から直接呼んで確かめられる。

// 一度に送る上限と、HOMEへ着いてから送り直しを始めるまでの待ち時間。
// 起動直後はランキングの取得や絵の読み込みが重なるので、少し待ってから始める。
const RANKING_RESEND_LIMIT = 10;
const RANKING_RESEND_DELAY_MS = 4000;
// 曲を終えた直後の送信が通らなかったとき、アプリを開いたまま送り直す間隔(2026-09-29)。
// これまで送り直しは「アプリを開いたとき1回」だけで、電波の弱い場所で遊んだ記録は、アプリを閉じて開き直すまで
// 全国ランキングに出なかった(ユーザー報告「スコアがランキングに反映されない」)
const RHYTHM_RANKING_RETRY_DELAYS_MS = [12000, 45000, 150000];
// ランキングを開くとき、直前の送信がまだ終わっていなければ待つ長さ(送信の待ち時間の上限8秒より少し長く)
const RHYTHM_RANKING_SUBMIT_WAIT_MS = 9000;
// ランキングを開くときの送り直しを待つ長さ。待ちきれなければ、いま入っているぶんだけ見せる
const RHYTHM_RANKING_RESEND_WAIT_MS = 10000;

// 退避した一覧から、まだ送れていないものだけを拾う。
//   ・nationalSaved が false のものだけ(true や、フラグの無い古い記録は触らない)
//   ・clearId が無いものは送らない。重複を防ぐ鍵が無く、二重登録になってしまうため
//   ・スコアが数値として読めないものも送らない
const pendingLocalRankingEntries = (list) => (Array.isArray(list) ? list : []).filter(entry =>
  entry && typeof entry === 'object'
  && entry.nationalSaved === false
  && typeof entry.clearId === 'string' && entry.clearId.length > 0
  && Number.isFinite(Number(entry.score)));

// 送り直すときは、遊んだ時刻を行に入れて送る(2026-09-14)。
//
// rankings.created_at の既定値は now() なので、この列を付けずに送ると
// **送り直した瞬間**が記録の時刻になる。週間ランキング(月曜4:00区切り)は
// created_at で期間を数えているため、先週以前の未送信記録を送り直すと
// 遊んでいない今週の合計へ足されてしまう。
// 実際に 2026-09-14 6:22 にアプリを開いただけで、4曲ぶんが今週の週間ランキングへ載った
// (ユーザー指摘「この時間は開いた時間なんだけどそれがスコアとして何かしらの方法でカウントされてる？」)。
//
// ★既にあるデータの created_at は書き換えない。これから入れる行に、
//   端末が控えていた本当の時刻(entry.at)を入れるだけ(CLAUDE.md ⑦)。
// ★端末の時計が狂っていることもあるので、ありえない値のときは付けない
//   (付けなければ従来どおり now() になる)。
const RANKING_CREATED_AT_MIN_MS = Date.UTC(2024, 0, 1);
const rankingCreatedAtFromLocal = (atMs) => {
  const ms = Number(atMs);
  if (!Number.isFinite(ms)) return null;
  if (ms < RANKING_CREATED_AT_MIN_MS || ms > Date.now() + 60 * 1000) return null;
  try { return new Date(ms).toISOString(); } catch { return null; }
};

// 退避した記録から、送信するときの行を組み立て直す。
// submitLocalScore が作る row と同じ形にそろえること(列が増えたらここも足す)。
// 値が無い列は付けない(0やnullを入れて「0ターンでクリア」に見せないため)。
const rankingRowFromLocalEntry = (entry, difficulty) => {
  if (!entry) return null;
  const diff = difficulty || entry.diff;
  if (!diff) return null;
  const reachedWave = Number(entry.reachedWave);
  const turns = Number(entry.turns);
  const playedTurns = Number(entry.playedTurns);
  const level = Number(entry.level);
  const createdAt = rankingCreatedAtFromLocal(entry.at);
  return {
    difficulty: diff,
    user_name: entry.userName || '名無しのブリーダー',
    hero: entry.hero || 'Unknown',
    party: Array.isArray(entry.party) ? entry.party : [],
    score: Number(entry.score),
    ...(Number.isFinite(level) ? { level } : {}),
    ...(entry.icon ? { icon: entry.icon } : {}),
    clear_id: entry.clearId,
    ...(Number.isFinite(reachedWave) && reachedWave > 0 ? { reached_wave: reachedWave } : {}),
    ...(Number.isFinite(turns) && turns > 0 ? { turns } : {}),
    ...(Number.isFinite(playedTurns) && playedTurns > 0 ? { played_turns: playedTurns } : {}),
    ...(entry.breederId ? { breeder_id: entry.breederId } : {}),
    // プロフィールフレーム。退避した時点で選んでいたものをそのまま送り直す
    // (未選択・古い退避データには入っていないので、その場合は列ごと付けない)
    ...(entry.profileFrame ? { profile_frame: entry.profileFrame } : {}),
    ...(createdAt ? { created_at: createdAt } : {}),
  };
};

// 送れたものに「送信済み」の印を付ける。行は消さないし、ほかの項目も触らない。
// (記録そのものはブリーダーLv・絆Lvの集計にも使われているため)
const markLocalRankingEntriesSent = (list, sentClearIds) => {
  const sent = new Set(Array.isArray(sentClearIds) ? sentClearIds : []);
  if (!Array.isArray(list) || sent.size === 0) return Array.isArray(list) ? list : [];
  return list.map(entry => (entry && sent.has(entry.clearId))
    ? { ...entry, nationalSaved: true, nationalError: undefined, resentAt: Date.now() }
    : entry);
};

// サーバーが中身を断った記録(400)の控え(2026-12-26 r1226-089)。
//   断られる記録が10件あると、1回に送る数を毎回それで使い切り、ほかの送れなかった記録がずっと後回しになっていた。
//   ここに載った記録は、ほかを送り終えてから回す。記録そのものには触れない(消さない・印も付けない)。
//   サーバーの側が直れば(点の上限を広げた時など)送れるように、飛ばしっぱなしにはしない: 前に試したのが古い順に送り、断られたらその回はそこで止める
//   形は { <clearId>: 最後に断られた時刻(ms) }。★キーの頭を mh_rank_ にしない(難易度ごとの記録の一覧に混ざる)
const RANKING_REFUSED_KEY = 'mh_ranking_refused_v1';
const normalizeRankingRefused = (raw) => Object.fromEntries(Object.entries(raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {})
  .filter(([id, at]) => id && Number.isFinite(at)));
// 送る順に並べる。jobs の1件は { id, status, … }(status … 退避した時に控えた、断られたわけの番号)。refused … 断られた事のある記録か
const orderRankingResendJobs = (jobs, refused) => {
  const marks = normalizeRankingRefused(refused), has = (job) => Object.prototype.hasOwnProperty.call(marks, job.id) || Number(job.status) === 400;
  return [...jobs.filter(job => !has(job)).map(job => ({ ...job, refused: false })),
    ...jobs.filter(has).sort((a, b) => (marks[a.id] || 0) - (marks[b.id] || 0)).map(job => ({ ...job, refused: true }))];
};

// 送り直しの1件を実際に送る。
//
// created_at を明示して送るのが本筋だが、その列を書けない環境も考えられる。
// そこで拒まれたときは、**今週ぶんに限って** created_at を外して送り直す
// (どのみち今週として数えられるので、週間ランキングは歪まない)。
// 先週以前の記録は、付けずに送ると遊んでいない週の合計へ足されてしまうため、
// 送らずに端末へ残したままにする(次の起動でまた試す。記録は消えない)。
const insertResentRankingRow = async (insert, row) => {
  try {
    return await insert(row);
  } catch (error) {
    if (!row || row.created_at === undefined) throw error;
    // 値そのものが断られた(桁あふれ・読めない数・決めた範囲の外)なら、created_at を外しても通らない
    if (['22003', '22P02', '23514'].includes(error && error.code)) throw error;
    const playedMs = Date.parse(row.created_at);
    const week = (typeof rhythmWeekWindow === 'function') ? rhythmWeekWindow(Date.now()) : null;
    const inThisWeek = Number.isFinite(playedMs) && week
      && playedMs >= Number(week.startMs) && playedMs < Number(week.endMs);
    if (!inThisWeek) {
      console.error('[ranking] resend kept pending (created_at rejected, old record):',
        error && error.message ? error.message : error);
      return { saved: false, keptPending: true };
    }
    const { created_at, ...withoutCreatedAt } = row;
    return await insert(withoutCreatedAt);
  }
};

const createRunId = () => globalThis.crypto?.randomUUID?.() || `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;

// ===== ブリーダーの「いまの見た目」(2026-09-16) =====
//
// ランキングは「1プレイ＝1行」で、その瞬間の名前・アイコン・フレームを記録へ写している。
// そのため、あとから見た目を変えても過去の行は古いままだった
// (2026-09-16・ユーザー指摘「アイコンとフレームは更新時じゃなくて常に設定してるやつが
//  ランキングに出るようにできないの？」)。
//
// 記録(rankings / bond_levels)は**1行も書き換えない**。かわりに「1人1行」の小さな表を持ち、
// **表示に使う見た目だけ**をそこから引く。順位・スコア・集計には一切関わらない。
//
// ★引く順番は ① ブリーダーID ② 名前 ③ 記録に写した値。
//   ②は「その名前の人が1人だけ」のときしか使わない(同名の別人へ他人の見た目を出さないため。
//   全曲合算の rhythm_identity_map と同じ考え方・docs/spec/RHYTHM_RANKING.md §4.4)。
// ★表がまだ無い環境(SQL未適用)では404が返る。エラーではなく「まだ準備中」として扱い、
//   そのセッションでは以後アクセスしない(記録に写した値で今までどおり出る)。
const BREEDER_PROFILES_TABLE = 'breeder_profiles';
const BREEDER_PROFILES_SELECT = 'breeder_id,user_name,icon,profile_frame';
// 1人1行しか増えないので、全部読んでも小さい。上限はいちおうの保険
const BREEDER_PROFILES_FETCH_LIMIT = 5000;
// 取り直す間隔。ランキングを開くたびに読み直さない
const BREEDER_PROFILES_TTL_MS = 60 * 1000;
let _breederProfilesUnavailable = false;
const breederProfilesUnavailable = () => _breederProfilesUnavailable;
let _breederProfileById = new Map();
let _breederProfileByName = new Map();
let _breederProfilesFetchedAt = 0;
let _breederProfilesPending = null;

// 受け取った行から、IDで引く表と名前で引く表を作る。
// 名前の表は「その名前がちょうど1人」のときだけ入れる(同名の別人には使わない)。
const setBreederProfiles = (rows) => {
  const byId = new Map(), nameCount = new Map(), byName = new Map();
  (Array.isArray(rows) ? rows : []).forEach(row => {
    const id = typeof row?.breeder_id === 'string' ? row.breeder_id.trim() : '';
    if (!id) return;
    const profile = {
      // 「誰か」も一緒に持つ。IDの無い古い記録を、その人の行として束ねるのに使う
      breederId: id,
      userName: (typeof row?.user_name === 'string' && row.user_name.trim()) ? row.user_name : null,
      icon: row?.icon ?? null,
      profileFrame: normalizeProfileFrameId(row?.profile_frame),
    };
    byId.set(id, profile);
    if (profile.userName) {
      nameCount.set(profile.userName, (nameCount.get(profile.userName) || 0) + 1);
      byName.set(profile.userName, profile);
    }
  });
  for (const [name, count] of nameCount) if (count > 1) byName.delete(name);
  _breederProfileById = byId;
  _breederProfileByName = byName;
  return { ids: byId.size, names: byName.size };
};
const sbFetchBreederProfiles = async (requestId = 'untracked') => {
  const url = `${SUPABASE_URL}/rest/v1/${BREEDER_PROFILES_TABLE}?select=${BREEDER_PROFILES_SELECT}`
    + `&order=updated_at.desc&limit=${BREEDER_PROFILES_FETCH_LIMIT}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    const body = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, body)) {
        _breederProfilesUnavailable = true;
        rankingLog(requestId, 'breeder-profiles-missing', { status: res.status });
        return null;
      }
      throw new Error(`breeder_profiles ${res.status}: ${body || res.statusText}`);
    }
    const rows = JSON.parse(body || '[]');
    const counted = setBreederProfiles(rows);
    rankingLog(requestId, 'breeder-profiles-fetched', { received: Array.isArray(rows) ? rows.length : 0, ...counted });
    return Array.isArray(rows) ? rows : [];
  } finally {
    clearTimeout(timer);
  }
};
// ランキングを組み立てる前に呼ぶ。一定時間は読み直さないので、何度呼んでも重くならない。
// 失敗しても投げない(見た目が古いままになるだけで、順位は出る)。
const ensureBreederProfiles = async (requestId = 'untracked', { force = false } = {}) => {
  if (_breederProfilesUnavailable) return false;
  if (!force && Date.now() - _breederProfilesFetchedAt < BREEDER_PROFILES_TTL_MS) return true;
  if (_breederProfilesPending) { try { await _breederProfilesPending; } catch {} return true; }
  _breederProfilesPending = (async () => {
    try {
      await sbFetchBreederProfiles(requestId);
      _breederProfilesFetchedAt = Date.now();
    } catch (error) {
      console.error('[ranking] breeder profiles fetch failed:', error && error.message ? error.message : error);
    } finally {
      _breederProfilesPending = null;
    }
  })();
  await _breederProfilesPending;
  return true;
};
// 自分の行を上書きする。1人1行なので、何度呼んでも行は増えない。
// 見た目を変えたときと、記録を送ったときに呼ぶ。失敗しても進行は止めない。
const sbUpsertBreederProfile = async ({ breederId, userName, icon, profileFrame }) => {
  if (_breederProfilesUnavailable) return false;
  const id = typeof breederId === 'string' ? breederId.trim() : '';
  if (!id) return false;   // IDが作れていない端末では何もしない(今までどおり記録の値で出る)
  const row = {
    breeder_id: id,
    user_name: userName || '名無しのブリーダー',
    icon: icon ?? null,
    profile_frame: rankingProfileFrameValue(profileFrame),
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${BREEDER_PROFILES_TABLE}?on_conflict=breeder_id`, {
      method: 'POST',
      headers: { ...SB_HEADERS, 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([row]), signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text();
      if (_isMissingTableError(res.status, body)) { _breederProfilesUnavailable = true; return false; }
      throw new Error(`breeder_profiles upsert ${res.status}: ${body || res.statusText}`);
    }
    // 自分の変更はすぐ画面へ出したいので、手元の表も更新しておく
    _breederProfileById.set(id, { userName: row.user_name, icon: row.icon, profileFrame: normalizeProfileFrameId(row.profile_frame) });
    return true;
  } finally {
    clearTimeout(timer);
  }
};
// ===== ブリーダーLvを1人1行で持つ表 breeder_levels(2026-10-27) =====
//
// ブリーダーLvのランキングは、これまで rankings の level を全部読んで並べていた。
// そのため、裏周回やMFバトルカードだけで遊んで rankings に1行も送っていない人は、Lvが高くても載らなかった
// (社長の決定「ブリーダーLvランキングに、裏周回・MFバトルカードだけの人も載るようにする」)。
// そこで「レベルが上がった時」と「ゲームを開いた時」の2回だけ、今のLvを1人1行の表へ送る
// (Supabaseの無料分を気にするため、送るきっかけはこの2つに限る)。
// ★ランキングはこの表から並べ、まだ表に来ていない人は今までどおり rankings の level で補う。
//   rankings は一切変えない・消さない(CLAUDE.md ⑦)。
// ★表がまだ無い環境(SQL未適用)では何もせず、今までどおりの表示になる。
const BREEDER_LEVELS_TABLE = 'breeder_levels';
const BREEDER_LEVELS_SELECT = 'breeder_id,user_name,level,icon';
// これ未満のLvは表へ送らない(Lv.1の端末が行を積み上げないように。送る側=60-app.jsx の effect が使う)
const BREEDER_LEVEL_PUBLISH_MIN = 2;
const BREEDER_LEVELS_PAGE_SIZE = 1000;
const BREEDER_LEVELS_MAX_PAGES = 30;
let _breederLevelsUnavailable = false;
// 1人1行をupsertする。何度呼んでも行は増えない。失敗しても進行は止めない
const sbUpsertBreederLevel = async ({ breederId, userName, icon, level }) => {
  if (_breederLevelsUnavailable) return false;
  const id = typeof breederId === 'string' ? breederId.trim() : '';
  const lv = Math.floor(Number(level));
  if (!id || !Number.isFinite(lv) || lv < 1) return false;   // IDが作れていない端末・壊れた値は何もしない
  const row = {
    breeder_id: id,
    user_name: userName || '名無しのブリーダー',
    icon: icon ?? null,
    level: lv,
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${BREEDER_LEVELS_TABLE}?on_conflict=breeder_id`, {
      method: 'POST',
      headers: { ...SB_HEADERS, 'Prefer': 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([row]), signal: controller.signal,
    });
    if (!res.ok) {
      const body = await res.text();
      if (_isMissingTableError(res.status, body)) { _breederLevelsUnavailable = true; return false; }
      throw new Error(`breeder_levels upsert ${res.status}: ${body || res.statusText}`);
    }
    return true;
  } finally {
    clearTimeout(timer);
  }
};
// 表の全行を読み、rankings の行と同じ形(user_name / level / icon / breeder_id)で返す。
// 表が無い・読めないときは空の配列(呼び出し側は rankings だけで並べる)
const sbFetchBreederLevelRows = async (requestId = 'untracked') => {
  if (_breederLevelsUnavailable) return [];
  const all = [];
  let pageSize = BREEDER_LEVELS_PAGE_SIZE;
  let offset = 0;
  for (let page = 0; page < BREEDER_LEVELS_MAX_PAGES; page++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const url = `${SUPABASE_URL}/rest/v1/${BREEDER_LEVELS_TABLE}?select=${BREEDER_LEVELS_SELECT}`
        + `&level=gte.${BREEDER_LEVEL_PUBLISH_MIN}&order=level.desc.nullslast,breeder_id.asc&limit=${pageSize}&offset=${offset}`;
      const res = await fetch(url, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
      const body = await res.text();
      if (!res.ok) {
        if (_isMissingTableError(res.status, body)) { _breederLevelsUnavailable = true; return []; }
        throw new Error(`breeder_levels ${res.status}: ${body || res.statusText}`);
      }
      const rows = JSON.parse(body || '[]');
      const got = Array.isArray(rows) ? rows : [];
      all.push(...got);
      rankingLog(requestId, 'breeder-levels-page', { page, offset, pageSize, received: got.length, total: all.length });
      if (got.length === 0) break;
      // サーバー側の上限で1ページの件数が要求より少ないことがある。1ページ目の件数をそのサーバーの1ページ分とみなす
      if (page === 0 && got.length < pageSize) pageSize = got.length;
      if (got.length < pageSize) break;
      offset += got.length;
    } catch (error) {
      // 読めなかったときは、読めたぶんだけ返す(足りない人は rankings の level で補われる)
      console.error('[ranking] breeder_levels fetch failed:', error && error.message ? error.message : error);
      break;
    } finally {
      clearTimeout(timer);
    }
  }
  // 送る側(Lv.2から)と同じ線。表に残っている Lv.1 の行(検査・試しの端末が足した「テスト」など)は、
  // 消さずに、ランキングを作るときだけ外す(2026-10-27・社長「消さない」)。上の &level=gte でも外しているが、念のためここでも
  return all.filter(r => r && typeof r === 'object' && Number(r.level) >= BREEDER_LEVEL_PUBLISH_MIN);
};
// ===== 記録そのものから拾う「その人の最後に分かっている枠」(2026-09-16) =====
//
// breeder_profiles に登録があるのは、この版のゲームを開いた人だけ。まだ開いていない人は
// 引き当てようが無く、**同じ人の行なのに枠が出たり出なかったりする**
// (ユーザー指摘「過去のランキングにフレームが対応されてない」。チャレンジの一覧で
//  同じ♪みゅあ♪さんの5行のうち1行だけ枠が出た)。
//
// ★フレームの列は 2026-09-15 に足したもの。**値が入っている行は必ずそれ以降のプレイ**なので、
//   その人の新しい姿として使ってよい。時刻(created_at)が取れる一覧では新しいほうを選ぶ。
// ★登録がある人は breeder_profiles が優先(いま設定しているものが正)。ここは登録が無い人の受け皿。
// ★同じ名前の人が2人以上いるときは使わない(他人の枠を出さないため)。
let _recordLookById = new Map();     // ブリーダーID → { profileFrame, at }
let _recordLookByName = new Map();   // 名前 → { profileFrame, at } / null(あいまい)
let _recordIdByName = new Map();     // 名前 → ブリーダーID / null(あいまい)
const recordLookCounts = () => ({ ids: _recordLookById.size, names: _recordLookByName.size });
const _rowIdentityOf = (row) => {
  const id = typeof row?.breeder_id === 'string' && row.breeder_id ? row.breeder_id : '';
  if (id) return id;
  const key = typeof row?.identity_key === 'string' ? row.identity_key : '';
  return (key && !key.startsWith('name:')) ? key : '';
};
const _rowLookAt = (row) => {
  const raw = row?.created_at ?? row?.last_created_at ?? row?.last_at ?? null;
  const ms = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(ms) ? ms : -1;
};
// 取ってきた行から、枠の手がかりと「名前 → ID」の橋を覚えておく。
// 画面をまたいで貯まるので、モンビーの記録で分かった枠をバトルの一覧でも使える。
const rememberLooksFromRows = (rows) => {
  (Array.isArray(rows) ? rows : []).forEach(row => {
    const name = (typeof row?.user_name === 'string' && row.user_name) ? row.user_name : '';
    const id = _rowIdentityOf(row);
    if (id && name) {
      if (!_recordIdByName.has(name)) _recordIdByName.set(name, id);
      else if (_recordIdByName.get(name) !== id) _recordIdByName.set(name, null);
    }
    // 正規化は data/breeder.js の関数。まだ読めていない場面でも落ちないように包む
    const raw = typeof row?.profile_frame === 'string' ? row.profile_frame.trim() : '';
    if (!raw) return;
    const frame = (typeof normalizeProfileFrameId === 'function') ? normalizeProfileFrameId(raw) : raw;
    const noneId = (typeof PROFILE_FRAME_NONE_ID === 'string') ? PROFILE_FRAME_NONE_ID : 'none';
    if (!frame || frame === noneId) return;
    const at = _rowLookAt(row);
    if (id) {
      const cur = _recordLookById.get(id);
      if (!cur || at > cur.at) _recordLookById.set(id, { profileFrame: frame, at });
    }
    if (name) {
      const cur = _recordLookByName.get(name);
      if (cur === null) return;                       // あいまいな名前には使わない
      if (!cur) { _recordLookByName.set(name, { profileFrame: frame, at }); return; }
      if (at > cur.at) _recordLookByName.set(name, { profileFrame: frame, at });
    }
  });
};
// 登録が無い人のための、記録から拾った枠。見つからなければ null。
const recordFrameFor = (entry) => {
  if (!entry) return null;
  const name = typeof entry.userName === 'string' ? entry.userName : '';
  const id = directBreederIdOf(entry) || (name ? _recordIdByName.get(name) : null) || null;
  if (id && _recordLookById.has(id)) return _recordLookById.get(id).profileFrame;
  if (!name) return null;
  // 名前しか手がかりが無いときは、その名前が1人に定まるときだけ使う
  if (_recordIdByName.get(name) === null) return null;
  const byName = _recordLookByName.get(name);
  return (byName && byName.profileFrame) ? byName.profileFrame : null;
};
// ランキングの1行へ「いまの見た目」をかぶせる。見つからなければ記録に写した値のまま。
// ★ここだけが差し替えを決める。画面ごとに書かない
const latestBreederProfileFor = (entry) => {
  if (!entry) return null;
  // ① ブリーダーID。モンビーの合算・週間・イベントは identityKey に入っている
  //    (IDが無かった時代の記録は 'name:<名前>' なので、そのときは②へ回す)
  const identity = typeof entry.breederId === 'string' && entry.breederId ? entry.breederId
    : (typeof entry.identityKey === 'string' && entry.identityKey && !entry.identityKey.startsWith('name:')
      ? entry.identityKey : '');
  if (identity && _breederProfileById.has(identity)) return _breederProfileById.get(identity);
  // ② 名前。その名前の人が1人だけのときしか使わない
  const name = typeof entry.userName === 'string' ? entry.userName : '';
  return (name && _breederProfileByName.has(name)) ? _breederProfileByName.get(name) : null;
};
// 記録そのものに付いているブリーダーID。無ければ null。
const directBreederIdOf = (entry) => {
  if (!entry) return null;
  if (typeof entry.breederId === 'string' && entry.breederId) return entry.breederId;
  const identity = typeof entry.identityKey === 'string' ? entry.identityKey : '';
  return (identity && !identity.startsWith('name:')) ? identity : null;
};
// 一覧のなかだけで通じる「名前 → ブリーダーID」の橋を作る。
//
// ★これが無いと同じ人が2行に分かれる(2026-09-16・ユーザー指摘「ランキングが重複で出てる」)。
//   モンヒロビートの記録にはIDが付いているが、これまでのバトルの記録には付いていない。
//   IDのある行は id で、無い行は名前で束ねると、**同じ人が id の行と名前の行に割れる**。
//   そこで「この一覧のなかで、その名前に1つのIDしかぶら下がっていない」なら、
//   IDの無い行もその人のものとみなす(記録そのものから橋を架けるので、
//   breeder_profiles にまだ登録が無い人にも効く)。
// ★同じ名前に2つ以上のIDがぶら下がっていたら、別人の可能性があるので橋を架けない。
const breederIdBridgeFrom = (entries) => {
  const byName = new Map();   // 名前 → ID(1つに定まるとき) / null(あいまい)
  (entries || []).forEach(entry => {
    const id = directBreederIdOf(entry);
    const name = typeof entry?.userName === 'string' ? entry.userName : '';
    if (!id || !name) return;
    if (!byName.has(name)) byName.set(name, id);
    else if (byName.get(name) !== id) byName.set(name, null);
  });
  return byName;
};
// ランキングの1行が「誰のものか」を決める。
// ① 記録に付いているブリーダーID
// ② その一覧のなかで、その名前に1つのIDしかぶら下がっていないとき、そのID
// ③ プロフィール表でその名前が1人に定まるときのID
// ④ 決められない(名前で束ねるしかない)
// ★同じ人の行を1つに束ねるのはこのIDで行う(名前で束ねると、改名で分かれ、同名で混ざる)。
const resolveBreederIdFor = (entry, bridge = null) => {
  if (!entry) return null;
  const direct = directBreederIdOf(entry);
  if (direct) return direct;
  const name = typeof entry.userName === 'string' ? entry.userName : '';
  if (!name) return null;
  if (bridge && bridge.get(name)) return bridge.get(name);
  const profile = _breederProfileByName.get(name);
  if (profile && profile.breederId) return profile.breederId;
  return _recordIdByName.get(name) || null;
};
const applyLatestBreederProfile = (entry) => {
  const profile = latestBreederProfileFor(entry);
  // ① プロフィール表に登録があれば、それが「いま設定しているもの」。名前もアイコンも枠もこれ
  if (profile) {
    return {
      ...entry,
      userName: profile.userName || entry.userName,
      icon: profile.icon ?? entry.icon ?? null,
      profileFrame: profile.profileFrame,
    };
  }
  // ② 登録が無い人(この版をまだ開いていない人)は、記録から分かる最後の枠でそろえる。
  //    同じ人の行なのに枠が出たり出なかったりするのを防ぐ
  const frame = recordFrameFor(entry);
  return (frame && frame !== entry.profileFrame) ? { ...entry, profileFrame: frame } : entry;
};

// ===== ブリーダーを見分けるID(2026-09-11) =====
//
// これまで全国ランキングは user_name だけで人を見分けていた。曲別ランキング(その名前の
// 最高1件を見せるだけ)なら同名がいても大きな害は無いが、これから作る「全曲合算」は
// その人の全曲を足すため、同名の人がいると**別人の点まで足されてしまう**。
// 報酬を配るならここが曖昧なままでは進められないので、端末ごとのIDを送ることにした
// (docs/spec/RHYTHM_RANKING.md §4)。
//
// ★保存キーは新設のみ。既存の mh_* は読みも書きも変えない(CLAUDE.md ⑦)。
// ★名前を変えてもIDは変えない。端末を変えると別IDになるのは現行と同じ状況で、悪くならない。
const BREEDER_ID_KEY = 'mh_breeder_id_v1';
const createBreederId = () => globalThis.crypto?.randomUUID?.() || `bd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
let _breederIdCache = null;
// 端末のIDを返す。まだ無ければ1回だけ作って保存する。
// 保存できなかったときは null を返し、breeder_id を付けずに送る(=これまでどおりの動き)。
// 初回プレイのプレビュー中は storeSet が丸ごと止まる(_storageWriteBlocked)ため、
// ここで確かめずに返すと「その場かぎりのIDが毎回変わって送られる」ことになる。
// 書いたあとに読み直して、端末に残ったIDだけを使う。
const ensureBreederId = async () => {
  if (typeof _breederIdCache === 'string' && _breederIdCache) return _breederIdCache;
  try {
    const saved = await storeGet(BREEDER_ID_KEY, null, false);
    if (typeof saved === 'string' && saved.trim()) { _breederIdCache = saved.trim(); return _breederIdCache; }
    const created = createBreederId();
    await storeSet(BREEDER_ID_KEY, created, false);
    const confirmed = await storeGet(BREEDER_ID_KEY, null, false);
    if (typeof confirmed === 'string' && confirmed === created) { _breederIdCache = created; return created; }
    return null;
  } catch (error) {
    console.error('[ranking] breeder id unavailable:', error && error.message ? error.message : error);
    return null;
  }
};
// breeder_id の列がまだ無い環境で送ると400になり、記録が1件も残らなくなる。
// turns / reached_wave と同じで、一度400で気付いたらその後は列を外して送る。
// SQLを適用すればアプリ側は何もしなくても自動的に載りはじめる。
let _rankingBreederIdUnavailable = false;
const rankingBreederIdUnavailable = () => _rankingBreederIdUnavailable;
const _isMissingBreederIdError = (status, body) => {
  if (status !== 400) return false;
  const text = String(body || '');
  if (!/breeder_id/i.test(text)) return false;
  return /PGRST204|PGRST100|42703|does not exist|Could not find the/i.test(text);
};

// モンビー(音ゲー)の全国ランキング専用の送受信(2026-09-04)。
//
// 既存の sbInsertScore / sbFetchRankings は、difficulty列の値を必ず
// normalizeRankingDifficulty で検証しており、そこで認めているのは通常バトル・プロ・極限・
// 種族チャレンジの固定パターンだけ。Rhythm-<songId>-<難易度id> をそのまま渡すと
// 「unknown ranking difficulty」で例外になる。normalizeRankingDifficultyやその一覧
// (RANKING_DIFFICULTY_KEYS)は全モードの送受信が経由する共通処理なので、モンビーのために
// そこを緩めると他モードの検証まで一緒に緩んでしまう。そのため触らず、モンビー専用の
// 送受信をここへ分けて持つ。テーブル・列は既存の rankings をそのまま使う
// (difficulty列の値だけで区別する、種族チャレンジと同じ考え方)。
const RHYTHM_RANKING_SELECT = 'user_name,hero,party,score,level,icon,difficulty,created_at';
// profile_frame は列がある環境でだけ足す(rankingSelectWithProfileFrame)
const sbInsertRhythmScore = async (row) => {
  if (typeof row?.clear_id !== 'string' || !row.clear_id.trim()) {
    throw new Error('rhythm ranking clear_id is required; unsafe insert skipped');
  }
  if (!String(row?.difficulty ?? '').startsWith(`${RHYTHM_RANKING_PREFIX}${RHYTHM_RANKING_SEPARATOR}`)) {
    throw new Error(`invalid rhythm ranking difficulty key: ${String(row?.difficulty)}`);
  }
  const query = '?on_conflict=clear_id';
  const prefer = 'resolution=ignore-duplicates,return=minimal';
  const requestId = `rhythm-insert-${row.difficulty}-${Date.now()}`;
  // breeder_id の列がまだ無いと分かっている間は、最初から外して送る
  const payload = { ...row };
  if (_rankingBreederIdUnavailable) delete payload.breeder_id;
  // プロフィールフレームの列も同じ扱い(無いと分かっている間は最初から外して送る)
  if (_rankingProfileFrameUnavailable) delete payload.profile_frame;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    rankingLog(requestId, 'rhythm-insert-start', { difficulty: payload.difficulty, clearId: payload.clear_id, score: payload.score, userName: payload.user_name, hasBreederId: payload.breeder_id !== undefined });
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rankings${query}`, { method:'POST', headers:{...SB_HEADERS,'Prefer':prefer}, body: JSON.stringify(payload), signal: controller.signal });
    const body = await res.text();
    rankingLog(requestId, 'rhythm-insert-response', { status: res.status, ok: res.ok, error: res.ok ? null : (body || res.statusText) });
    if (!res.ok) {
      // breeder_id の列がまだ無い環境。ここで諦めるとスコアが1件も残らなくなるので、
      // その列を外して必ず送り直す(記録を落とさないことを最優先にする)。
      // 一度気付けば以後は最初から外して送るので、この寄り道は多くても1回きり。
      // 最初のPOSTは400で入っていないため、同じclear_idで送り直しても重複にならない
      if (!_rankingProfileFrameUnavailable && payload.profile_frame !== undefined
          && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', { status: res.status });
        return sbInsertRhythmScore(rankingRowWithoutProfileFrame(payload));
      }
      if (!_rankingBreederIdUnavailable && payload.breeder_id !== undefined
          && _isMissingBreederIdError(res.status, body)) {
        _rankingBreederIdUnavailable = true;
        rankingLog(requestId, 'breeder-id-column-missing', { status: res.status });
        const { breeder_id, ...withoutBreederId } = payload;
        return sbInsertRhythmScore(withoutBreederId);
      }
      const error = new Error(`rhythm ranking insert ${res.status}: ${body || res.statusText}`);
      error.status = res.status; error.body = body;
      throw error;
    }
    return { saved: true, status: res.status, body };
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('rhythm ranking insert timed out after 8000ms');
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
// 難易度合算表示のため、複数のdifficultyキーをin.(...)でまとめて1回のリクエストにする
// (種族チャレンジの「全種族」がsbFetchRankings内で行っているのと同じ考え方だが、
// あちらは既存モードの検証を経由するため触らず、こちらは完全に独立させる)
const sbFetchRhythmRankings = async (difficultyKeys, limit=RHYTHM_RANKING_FETCH_LIMIT, offset=0, requestId='untracked') => {
  const keys = (Array.isArray(difficultyKeys) ? difficultyKeys : [difficultyKeys]).filter(Boolean);
  if (keys.length === 0) return [];
  await ensureBreederProfiles(requestId);
  const select = rankingSelectWithBreederId(rankingSelectWithProfileFrame(RHYTHM_RANKING_SELECT));
  const url = `${SUPABASE_URL}/rest/v1/rankings?select=${select}&difficulty=in.(${keys.map(k=>encodeURIComponent(`"${k}"`)).join(',')})&order=score.desc.nullslast,created_at.asc&limit=${limit}&offset=${offset}`;
  rankingLog(requestId, 'rhythm-request-start', { keys, limit, offset, url, table: 'rankings' });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    const body = await res.text();
    if (!res.ok) {
      // ブリーダーIDの列がまだ無い環境。外して取り直す(そのときは名前で引く)
      if (select.includes(',breeder_id') && _isMissingBreederIdError(res.status, body)) {
        _rankingBreederIdUnavailable = true;
        rankingLog(requestId, 'breeder-id-column-missing-on-select', { status: res.status });
        return sbFetchRhythmRankings(difficultyKeys, limit, offset, requestId);
      }
      // プロフィールフレームの列がまだ無い環境。外して取り直す(飾り枠が出ないだけ)
      if (select !== RHYTHM_RANKING_SELECT && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', { status: res.status });
        return sbFetchRhythmRankings(difficultyKeys, limit, offset, requestId);
      }
      throw new Error(`rhythm ranking fetch ${res.status} ${res.statusText}; url=${url}; response=${body || '(empty)'}`);
    }
    try {
      const rows = JSON.parse(body);
      // 記録から分かる「その人の枠」を覚えておく(登録がまだ無い人の受け皿)
      rememberLooksFromRows(rows);
      return rows;
    } catch (e) {
      throw new Error(`invalid JSON; url=${url}; response=${body || '(empty)'}; error=${e.message}`);
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('rhythm ranking fetch timed out after 15000ms');
    throw error;
  } finally {
    clearTimeout(timer);
  }
};

// ===== ブリーダー別 全曲合算ランキング(2026-09-11) =====
//
// 「曲ごとのベスト1件(難易度は問わない)を全曲ぶん足した合計」で競う
// (docs/spec/RHYTHM_RANKING.md §3)。集計は Supabase 側のビュー rhythm_total_rankings が行う。
//
// ★端末側で合算しない理由: 合算には全曲・全難易度の記録が要る。1プレイ=1行で増え続ける
//   うえ曲も増えるので、端末が全部取りにいく作りにすると、記録が貯まるほど確実に
//   「読み込みが終わらない」状態へ近づく(2026-07に実際に起きている)。集計済みの数十行だけを
//   受け取る形なら、曲が何曲増えても通信量は変わらない。
//
// ★ビューがまだ無い環境(SQL未適用)では404が返る。これはエラーではなく「まだ準備中」として
//   扱う。そうしておけば、SQLの適用とアプリの公開の順番が前後しても画面が壊れない。
const RHYTHM_TOTAL_RANKING_SELECT = 'identity_key,user_name,total_score,song_count,level,icon';
const RHYTHM_TOTAL_RANKING_DISPLAY_LIMIT = 50;
// 「そのビューはまだ無い」という応答かどうか。通信の失敗や権限の失敗と取り違えない
//   PGRST205 … Could not find the table 'public.rhythm_total_rankings' in the schema cache
//   42P01    … relation "public.rhythm_total_rankings" does not exist
const rhythmTotalRankingMissing = (status, body) => {
  if (status !== 404 && status !== 400) return false;
  const text = String(body || '');
  if (!/rhythm2?_total_rankings/i.test(text)) return false;
  return /PGRST205|PGRST200|42P01|does not exist|Could not find the/i.test(text);
};
const sbFetchRhythmTotalRankingsRaw = async ({ limit=RHYTHM_TOTAL_RANKING_DISPLAY_LIMIT, identityKeys=null, requestId='untracked' } = {}) => {
  await ensureBreederProfiles(requestId);
  // identityKeys を渡すと、その人の行だけを取りにいく(50位圏外の自分を出すため)
  const filter = Array.isArray(identityKeys) && identityKeys.length
    ? `&identity_key=in.(${identityKeys.map(k=>encodeURIComponent(`"${k}"`)).join(',')})`
    : '';
  const select = rankingSelectWithProfileFrame(RHYTHM_TOTAL_RANKING_SELECT);
  const url = rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rhythm_total_rankings?select=${select}`)
    + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`;
  rankingLog(requestId, 'rhythm-total-request-start', { limit, identityKeys, url, view: 'rhythm_total_rankings' });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    const body = await res.text();
    if (!res.ok) {
      // ビューはあるが profile_frame をまだ返さない環境。その列だけ外して取り直す
      if (select !== RHYTHM_TOTAL_RANKING_SELECT && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', { status: res.status });
        return sbFetchRhythmTotalRankingsRaw({ limit, identityKeys, requestId });
      }
      if (rhythmTotalRankingMissing(res.status, body)) {
        rankingLog(requestId, 'rhythm-total-view-missing', { status: res.status });
        const error = new Error('rhythm total ranking view is not ready');
        error.notReady = true;
        throw error;
      }
      throw new Error(`rhythm total ranking fetch ${res.status} ${res.statusText}; url=${url}; response=${body || '(empty)'}`);
    }
    try {
      const rows = JSON.parse(body);
      // 記録から分かる「その人の枠」を覚えておく(登録がまだ無い人の受け皿)
      rememberLooksFromRows(rows);
      return rows;
    } catch (e) {
      throw new Error(`invalid JSON; url=${url}; response=${body || '(empty)'}; error=${e.message}`);
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('rhythm total ranking fetch timed out after 15000ms');
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
// Supabaseの生の行を画面用の形へ整える。合計点・曲数は数として確かめてから使う
const rhythmTotalRankingEntryFromRow = (row) => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  totalScore: Number(row?.total_score) || 0,
  songCount: Number(row?.song_count) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row),
});
// 自分がどの行かを見分けるためのキー。IDがある人はそのID、IDが付く前からの人は name:<名前>。
// どちらの記録も持っている人がいるので、両方を候補として渡す(§4.4)
const rhythmTotalRankingSelfKeys = (breederId, breederName) => [
  typeof breederId === 'string' && breederId ? breederId : null,
  `name:${breederName || '名無しのブリーダー'}`,
].filter(Boolean);

// ===== 週間ランキング / イベントランキング(2026-09-11) =====
//
// 週間は「その週のあいだに出した記録だけ」で競う(docs/spec/RHYTHM_RANKING.md §6)。
// 常設の合算(rhythm_total_rankings)とは別枠で、互いに影響しない。
//
// ★期間の正本はサーバー。rhythm_week_window から今週の始まり・終わりを受け取る。
//   端末の時計を進めても週は変わらない(§6.1)。残り時間の見た目だけ端末時計で数える。
// ★対象曲はクライアント側の静的データ(data/rhythm-event.js)。Supabase側は
//   「期間×曲ごとの集計」までを汎用に返し、どの曲を対象にするかは知らない(§6.4)。
//   そのおかげで、イベントを差し替えるのにSQLを触らなくて済む。
// ★関数がまだ無い環境(SQL未適用)では404が返る。合算と同じく「準備中」として扱い、
//   SQLの適用とアプリの公開の順番が前後しても画面が壊れないようにする。
const RHYTHM_EVENT_RANKING_DISPLAY_LIMIT = 50;
// ★party(判定の内訳)は、SQLを適用した環境でだけ返ってくる。
//   未適用の環境へ頼むと PostgREST が「そんな列は無い」と断ってくるので、
//   そのときは party 無しでもう一度取りにいく(詳細ボタンが出ないだけで、順位は出る)。
//   こうしておけば、SQLの適用とアプリの公開はどちらが先でもよい
//   (docs/sql/rankings/RHYTHM_EVENT_DETAIL_IPHONE_STEPS.md)。
const RHYTHM_EVENT_SONG_SELECT_BASE = 'identity_key,user_name,song_id,difficulty_id,score,scored_at,level,icon';
const RHYTHM_EVENT_SONG_SELECT = `${RHYTHM_EVENT_SONG_SELECT_BASE},party`;
const RHYTHM_EVENT_TOTAL_SELECT = 'identity_key,user_name,total_score,song_count,last_scored_at,level,icon';
// 週間ランキングは**累計スコア方式**(2026-09-13・ユーザーが決めた)。
// 曲ごとのベストではなく、その週に出した記録をぜんぶ足す。対象曲は無いので期間だけ渡す。
// play_count は参加報酬(その週に3回遊ぶ)の判定にも使う。
const RHYTHM_WEEK_TOTAL_SELECT = 'identity_key,user_name,total_score,play_count,song_count,last_scored_at,level,icon';
// 回数ボーナス込みの集計(2026-09-11・ユーザー指示)。
// score / total_score は**加点込み**の値で返ってくるので、並べ替え(order=score.desc)も
// 上位50件の切り出しも加点込みで行われる。素点と加点は別の列で受け取り、「内訳」に出す。
// ★関数がまだ無い環境(SQL未適用)では、加点なしのこれまでの関数へ戻って順位を出す。
//   加点と内訳が出ないだけで画面は壊れない(docs/sql/rankings/RHYTHM_EVENT_BONUS_IPHONE_STEPS.md)。
// ★play_counts(難易度ごとの回数)は、そこまで入れたSQLを流した環境でだけ返る。
//   party と同じく、無ければ1段落として取り直す(内訳の難易度の行が出ないだけ)
const RHYTHM_EVENT_SONG_BONUS_SELECT_BASE = `${RHYTHM_EVENT_SONG_SELECT},base_score,bonus_score,play_count`;
const RHYTHM_EVENT_SONG_BONUS_SELECT = `${RHYTHM_EVENT_SONG_BONUS_SELECT_BASE},play_counts`;
const RHYTHM_EVENT_TOTAL_BONUS_SELECT_BASE = `${RHYTHM_EVENT_TOTAL_SELECT},base_total,bonus_total,play_count`;
const RHYTHM_EVENT_TOTAL_BONUS_SELECT = `${RHYTHM_EVENT_TOTAL_BONUS_SELECT_BASE},play_counts`;
// 「そのビュー・関数はまだ無い」という応答かどうか。通信の失敗や権限の失敗と取り違えない
//   PGRST202 … Could not find the function public.rhythm_event_totals(...) in the schema cache
//   PGRST205 … Could not find the table 'public.rhythm_week_window' in the schema cache
//   42P01 / 42883 … relation / function does not exist
// ★_bonus 付きの関数名も rhythm_event_song_bests / rhythm_event_totals を含むので、
//   この判定でそのまま拾える。呼ぶ側は「加点なしへ戻す」ためにこれを捕まえる
const rhythmEventRankingMissing = (status, body) => {
  if (status !== 404 && status !== 400) return false;
  const text = String(body || '');
  if (!/rhythm_week_window|rhythm2?_week_score_totals|rhythm2?_event_song_bests|rhythm2?_event_totals/i.test(text)) return false;
  return /PGRST202|PGRST205|PGRST200|42P01|42883|does not exist|Could not find the/i.test(text);
};
// 「party という列は無い」という応答かどうか(SQL未適用の環境)。
// ビューや関数そのものが無い場合(rhythmEventRankingMissing)とは別に見る。
const rhythmEventDetailColumnMissing = (status, body) => {
  if (status !== 400 && status !== 404) return false;
  const text = String(body || '');
  return /party|play_counts/i.test(text) && /PGRST100|PGRST202|42703|does not exist|column|Could not find/i.test(text);
};
const rhythmEventNotReadyError = () => {
  const error = new Error('rhythm event ranking is not ready');
  error.notReady = true;
  return error;
};
// 取得の共通部分。集計済みの行しか返ってこないので、待ち時間は合算と同じ15秒で足りる
const sbFetchRhythmEventRows = async ({ url, body = null, label, requestId = 'untracked' }) => {
  await ensureBreederProfiles(requestId);
  rankingLog(requestId, `${label}-request-start`, { url, body });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    // ★GETは必ずサーバーへ聞きに行く(cache:'no-store')。
    //   2026-09-14・ユーザー指摘「5時過ぎてモンヒロビート見たら週間ランキングにスコアが入ってた /
    //   確実に5時以降にはやってないから何かしらの不具合だと思うよ」。
    //   今週の期間(rhythm_week_window)はGETで聞いているが、キャッシュを止めていなかった。
    //   ブラウザが前に取った答えを使い回すと、5:00をまたいでも**先週の期間**のまま集計され、
    //   先週のスコアが今週の順位として出る。時刻で変わる答えをキャッシュから読ませない。
    //   POSTのほう(集計そのもの)はもともとキャッシュされない。
    const res = await fetch(url, body
      ? { method: 'POST', headers: SB_HEADERS, body: JSON.stringify(body), signal: controller.signal }
      : { headers: SB_HEADERS, cache: 'no-store', signal: controller.signal });
    const text = await res.text();
    if (!res.ok) {
      // ★profile_frame の判定を先に見る。関数・ビューそのものが無いときの本文には
      //   profile_frame という語が出てこないので、取り違えない
      const profileFrameMissing = _isMissingProfileFrameError(res.status, text);
      if (!profileFrameMissing && rhythmEventRankingMissing(res.status, text)) {
        rankingLog(requestId, `${label}-not-ready`, { status: res.status });
        throw rhythmEventNotReadyError();
      }
      const failure = new Error(`${label} fetch ${res.status} ${res.statusText}; url=${url}; response=${text || '(empty)'}`);
      // 「party という列は無い」だけなら、呼んだ側が party 無しで取り直せるように印を付ける
      if (rhythmEventDetailColumnMissing(res.status, text)) failure.detailColumnMissing = true;
      // 「profile_frame という列は無い」だけなら、その列を外して取り直せるように印を付ける
      if (profileFrameMissing) failure.profileFrameColumnMissing = true;
      throw failure;
    }
    try {
      const rows = JSON.parse(text);
      // 記録から分かる「その人の枠」を覚えておく(登録がまだ無い人の受け皿)
      rememberLooksFromRows(rows);
      return rows;
    } catch (e) {
      throw new Error(`invalid JSON; url=${url}; response=${text || '(empty)'}; error=${e.message}`);
    }
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error(`${label} fetch timed out after 15000ms`);
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
// profile_frame を足して頼み、その列がまだ無い環境なら外してもう一度だけ頼む。
// ビュー・関数のどれでも同じ形で使えるように、select を受け取る関数のほうを包む
const askWithProfileFrame = async (askFn, select) => {
  const wanted = rankingSelectWithProfileFrame(select);
  try {
    return await askFn(wanted);
  } catch (error) {
    if (wanted === select || !error || !error.profileFrameColumnMissing) throw error;
    _rankingProfileFrameUnavailable = true;
    return askFn(select);
  }
};
// 今週の始まり・終わり(月曜4:00 JST区切り。2026-11-09 より前の週は5:00)。1行だけ返る
const sbFetchRhythmWeekWindow = async ({ requestId = 'untracked' } = {}) => {
  const rows = await sbFetchRhythmEventRows({
    url: `${SUPABASE_URL}/rest/v1/rhythm_week_window?select=week_start,week_end&limit=1`,
    label: 'rhythm-week-window', requestId,
  });
  const row = Array.isArray(rows) ? rows[0] : null;
  const startMs = Date.parse(String(row?.week_start || ''));
  const endMs = Date.parse(String(row?.week_end || ''));
  // 値が読めないときは「準備中」に倒す。端末時計で代用すると、サーバーと違う期間の
  // 順位を「今週」として見せてしまう(期間の正本はサーバー・§6.1)
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) throw rhythmEventNotReadyError();
  // ★受け取った期間が、もう終わっている/まだ始まっていないときは使わない(2026-09-14)。
  //   上の cache:'no-store' で普通は起きないが、端末やWebViewがそれを無視して
  //   前に取った答えを返すことがある。古い期間のまま集計すると、
  //   **先週のスコアが今週の順位として出る**(実際にそう見えた)。
  //   ここで気づいたら、期間を当てずっぽうで補わずエラーにして「更新」でやり直してもらう
  //   (端末の時計で代用すると、時計を進めるだけで別の週を見られてしまう・§6.1)。
  //   端末の時計のほうがずれていることもあるので、1時間の余裕をみる
  const slackMs = 60 * 60 * 1000;
  const now = Date.now();
  if (now >= endMs + slackMs || now < startMs - slackMs) {
    throw new Error(`rhythm week window looks stale; window=${new Date(startMs).toISOString()}..${new Date(endMs).toISOString()}; now=${new Date(now).toISOString()}`);
  }
  return { startMs, endMs };
};
// 期間×対象曲の「曲ごとベスト」。部門1つぶん(=曲1つぶん)を取りにいく
const sbFetchRhythmEventSongBestsRaw = async ({ songId, fromMs, toMs, bonusRates = null, limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT, identityKeys = null, requestId = 'untracked' , legacyView = false}) => {
  const filter = Array.isArray(identityKeys) && identityKeys.length
    ? `&identity_key=in.(${identityKeys.map(k => encodeURIComponent(`"${k}"`)).join(',')})`
    : '';
  // 原曲とショート版を1曲として数えるイベントでは、ショート版の id も渡す(rhythmEventQuerySongIds・2026-11-01)
  const body = { song_ids: rhythmEventQuerySongIds([songId], fromMs, toMs), from_at: new Date(fromMs).toISOString(), to_at: new Date(toMs).toISOString() };
  const askRaw = (select) => sbFetchRhythmEventRows({
    url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_song_bests?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView))
      + `&order=score.desc,scored_at.asc&limit=${limit}${filter}`,
    body, label: 'rhythm-event-song', requestId,
  });
  const ask = (select) => askWithProfileFrame(askRaw, select);
  // 回数ボーナスを使うイベントでは、加点込みの関数を先に試す。
  // 関数がまだ無い環境では加点なしへ戻す(順位は出る。加点と内訳だけ出ない)
  if (bonusRates) {
    const askBonusRaw = (select) => sbFetchRhythmEventRows({
      url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_song_bests_bonus?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView))
        + `&order=score.desc,scored_at.asc&limit=${limit}${filter}`,
      body: { ...body, bonus_rates: bonusRates }, label: 'rhythm-event-song-bonus', requestId,
    });
    const askBonus = (select) => askWithProfileFrame(askBonusRaw, select);
    try {
      return await askBonus(RHYTHM_EVENT_SONG_BONUS_SELECT);
    } catch (error) {
      // 「play_counts という列は無い」だけなら、その列を外してもう一度頼む。
      // 関数そのものが無いときは、下の加点なしの経路へ落ちる
      if (error && error.detailColumnMissing) {
        try { return await askBonus(RHYTHM_EVENT_SONG_BONUS_SELECT_BASE); }
        catch (retryError) { rankingLog(requestId, 'rhythm-event-song-bonus-fallback', { message: retryError?.message || String(retryError) }); }
      } else {
        rankingLog(requestId, 'rhythm-event-song-bonus-fallback', { message: error?.message || String(error) });
      }
    }
  }
  try {
    return await ask(RHYTHM_EVENT_SONG_SELECT);
  } catch (error) {
    // ★party が無い環境(SQL未適用)なら、party 無しで取り直す。
    //   「まだ準備中(notReady)」はそのまま投げ直す。取り違えると、
    //   本当に土台が無いときまで2回問い合わせることになる
    if (error && error.notReady) throw error;
    if (!error || !error.detailColumnMissing) throw error;
    rankingLog(requestId, 'rhythm-event-song-retry-without-detail', {});
    return ask(RHYTHM_EVENT_SONG_SELECT_BASE);
  }
};
// 期間×対象曲の「総合」。対象曲それぞれのその週のベストを単純合算したもの(§6.3)
const sbFetchRhythmEventTotalsRaw = async ({ songIds, fromMs, toMs, bonusRates = null, limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT, identityKeys = null, requestId = 'untracked' , legacyView = false}) => {
  const filter = Array.isArray(identityKeys) && identityKeys.length
    ? `&identity_key=in.(${identityKeys.map(k => encodeURIComponent(`"${k}"`)).join(',')})`
    : '';
  const body = { song_ids: rhythmEventQuerySongIds(songIds, fromMs, toMs), from_at: new Date(fromMs).toISOString(), to_at: new Date(toMs).toISOString() };
  // 曲の部門と同じく、加点込みの関数を先に試して、無ければ加点なしへ戻す
  if (bonusRates) {
    const askBonusRaw = (select) => sbFetchRhythmEventRows({
      url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_totals_bonus?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView))
        + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`,
      body: { ...body, bonus_rates: bonusRates }, label: 'rhythm-event-total-bonus', requestId,
    });
    const askBonus = (select) => askWithProfileFrame(askBonusRaw, select);
    try {
      return await askBonus(RHYTHM_EVENT_TOTAL_BONUS_SELECT);
    } catch (error) {
      if (error && error.detailColumnMissing) {
        try { return await askBonus(RHYTHM_EVENT_TOTAL_BONUS_SELECT_BASE); }
        catch (retryError) { rankingLog(requestId, 'rhythm-event-total-bonus-fallback', { message: retryError?.message || String(retryError) }); }
      } else {
        rankingLog(requestId, 'rhythm-event-total-bonus-fallback', { message: error?.message || String(error) });
      }
    }
  }
  return askWithProfileFrame((select) => sbFetchRhythmEventRows({
    url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_totals?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView))
      + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`,
    body, label: 'rhythm-event-total', requestId,
  }), RHYTHM_EVENT_TOTAL_SELECT);
};
// 回数ボーナスの内訳(素点・加点・回数)を取り出す。加点なしの関数から取った行には
// これらの列が無いので、baseScore を null にして「内訳を出さない」と伝える。
// 曲の部門は base_score/bonus_score、総合は base_total/bonus_total という名前で返る
const rhythmEventBonusFields = (row, baseKey) => {
  const bonusKey = baseKey === 'base_total' ? 'bonus_total' : 'bonus_score';
  const base = Number(row?.[baseKey]);
  if (!Number.isFinite(base)) return { baseScore: null, bonusScore: 0, playCount: 0 };
  return {
    baseScore: base,
    bonusScore: Number.isFinite(Number(row?.[bonusKey])) ? Number(row[bonusKey]) : 0,
    playCount: Number.isFinite(Number(row?.play_count)) ? Number(row.play_count) : 0,
    // 難易度ごとの回数({MASTER:2, HARD:1} の形)。返ってこない環境では空にして、
    // 内訳の難易度の行を出さない(0回と書かないため)
    playCounts: rhythmEventPlayCountsFromRow(row?.play_counts),
  };
};
// 難易度ごとの回数。壊れた値・知らない難易度が混ざっていても落ちないように通す
const rhythmEventPlayCountsFromRow = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  for (const [id, count] of Object.entries(value)) {
    const n = Math.floor(Number(count));
    if (typeof id === 'string' && id && Number.isFinite(n) && n > 0) out[id] = n;
  }
  return out;
};
// 週間ランキング(累計スコア)。対象曲を持たないので、渡すのは期間だけ
const sbFetchRhythmWeekTotalsRaw = async ({ fromMs, toMs, limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT, identityKeys = null, requestId = 'untracked' , legacyView = false}) => {
  const filter = Array.isArray(identityKeys) && identityKeys.length
    ? `&identity_key=in.(${identityKeys.map(k => encodeURIComponent(`"${k}"`)).join(',')})`
    : '';
  return askWithProfileFrame((select) => sbFetchRhythmEventRows({
    url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_week_score_totals?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView))
      + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`,
    body: { from_at: new Date(fromMs).toISOString(), to_at: new Date(toMs).toISOString() },
    label: 'rhythm-week-total', requestId,
  }), RHYTHM_WEEK_TOTAL_SELECT);
};
// ── 同点を JUST MARVELOUS で分ける(2026-10-15・社長の決定「案2: 総合・週間・イベントも この曲 とそろえる」) ──
// 合計点の並びはいままでのビュー・関数のまま。上位を少し多めに取り、同じ点の中だけを
// 「JUST MARVELOUS の多い順 → 先に出した順」に並べ直してから表示の件数に切る。
// JUST MARVELOUS の合計は新しい関数(docs/sql/rankings/RHYTHM_JM_TIEBREAK_APPLY.sql)から聞く。
// 関数がまだ無い環境(SQL 適用前)・通信の失敗では、いままでの並び(合計点 → 先に出した順)のまま出す。
// 曲の部門(イベントの曲ごと)は行の party に内訳があるので、関数を使わずに行から読む(「この曲」と同じ)
const RHYTHM_TIE_PAD = 20;
let _rhythmPreciseUnavailable = false;
const rhythmPreciseMissing = (status, text) => status === 404 || /PGRST202|42883|rhythm_(total|week|event)_precise/i.test(String(text || ''));
const sbFetchRhythmPreciseMap = async ({ fn, body, identityKeys, requestId, version }) => {
  if (_rhythmPreciseUnavailable || !identityKeys.length) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/${fn}?select=identity_key,total_precise`, version), {
      method: 'POST', headers: SB_HEADERS, body: JSON.stringify({ ...(body || {}), identity_keys: identityKeys }), signal: controller.signal,
    });
    const text = await res.text();
    if (!res.ok) {
      if (rhythmPreciseMissing(res.status, text)) _rhythmPreciseUnavailable = true;
      rankingLog(requestId, 'rhythm-precise-unavailable', { fn, status: res.status });
      return null;
    }
    const rows = JSON.parse(text);
    const map = new Map();
    for (const row of Array.isArray(rows) ? rows : []) {
      const n = Number(row?.total_precise);
      if (typeof row?.identity_key === 'string' && Number.isFinite(n) && n > 0) map.set(row.identity_key, Math.floor(n));
    }
    return map;
  } catch (error) {
    rankingLog(requestId, 'rhythm-precise-failed', { fn, message: error?.message || String(error) });
    return null;
  } finally {
    clearTimeout(timer);
  }
};
// 合計点 → JUST MARVELOUS → 先に出した順。同じなら受け取った順のまま
const rhythmTieSortRows = (rows, { scoreKey, timeKey, preciseOf }) => rows
  .map((row, index) => ({ row, index, score: Number(row?.[scoreKey]) || 0, precise: preciseOf(row), time: Date.parse(row?.[timeKey]) }))
  .sort((a, b) => (b.score - a.score) || (b.precise - a.precise)
    || ((Number.isFinite(a.time) && Number.isFinite(b.time)) ? a.time - b.time : 0) || (a.index - b.index))
  .map(item => item.row);
const rhythmTieFix = async ({ rows, limit, scoreKey, timeKey, fn = null, body = null, requestId, version = undefined }) => {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length < 2) return list.slice(0, limit);
  // 同じ点の人がいなければ、聞きに行かずにそのまま返す
  const scores = list.map(row => Number(row?.[scoreKey]) || 0);
  if (new Set(scores).size === scores.length) return list.slice(0, limit);
  let preciseOf;
  if (fn) {
    const tied = new Set(scores.filter((score, i) => scores.indexOf(score) !== i));
    const keys = [...new Set(list.filter(row => tied.has(Number(row?.[scoreKey]) || 0)).map(row => row?.identity_key).filter(k => typeof k === 'string' && k))];
    const map = await sbFetchRhythmPreciseMap({ fn, body, identityKeys: keys, requestId, version });
    if (!map) return list.slice(0, limit);
    preciseOf = row => map.get(row?.identity_key) || 0;
  } else {
    preciseOf = row => rhythmRankingRowPrecise(row);
  }
  return rhythmTieSortRows(list, { scoreKey, timeKey, preciseOf }).slice(0, limit);
};
const rhythmTieWanted = (identityKeys) => !(Array.isArray(identityKeys) && identityKeys.length);
const sbFetchRhythmTotalRankings = async (options = {}) => {
  const { limit = RHYTHM_TOTAL_RANKING_DISPLAY_LIMIT, identityKeys = null, requestId = 'untracked' } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmTotalRankingsRaw(options);
  const rows = await sbFetchRhythmTotalRankingsRaw({ ...options, limit: limit + RHYTHM_TIE_PAD });
  return rhythmTieFix({ rows, limit, scoreKey: 'total_score', timeKey: 'last_scored_at', fn: 'rhythm_total_precise', requestId });
};
const sbFetchRhythmWeekTotals = async (options = {}) => {
  const { fromMs, toMs, limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT, identityKeys = null, requestId = 'untracked' } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmWeekTotalsRaw(options);
  const rows = await sbFetchRhythmWeekTotalsRaw({ ...options, limit: limit + RHYTHM_TIE_PAD });
  return rhythmTieFix({ rows, limit, scoreKey: 'total_score', timeKey: 'last_scored_at', fn: 'rhythm_week_precise',
    body: { from_at: new Date(fromMs).toISOString(), to_at: new Date(toMs).toISOString() }, requestId, version: rhythmRankingPeriodVersion(fromMs, toMs, options.legacyView === true) });
};
const sbFetchRhythmEventTotals = async (options = {}) => {
  const { songIds, fromMs, toMs, limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT, identityKeys = null, requestId = 'untracked' } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmEventTotalsRaw(options);
  const rows = await sbFetchRhythmEventTotalsRaw({ ...options, limit: limit + RHYTHM_TIE_PAD });
  return rhythmTieFix({ rows, limit, scoreKey: 'total_score', timeKey: 'last_scored_at', fn: 'rhythm_event_precise',
    body: { song_ids: rhythmEventQuerySongIds(songIds, fromMs, toMs), from_at: new Date(fromMs).toISOString(), to_at: new Date(toMs).toISOString() }, requestId, version: rhythmRankingPeriodVersion(fromMs, toMs, options.legacyView === true) });
};
const sbFetchRhythmEventSongBests = async (options = {}) => {
  const { limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT, identityKeys = null, requestId = 'untracked' } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmEventSongBestsRaw(options);
  const rows = await sbFetchRhythmEventSongBestsRaw({ ...options, limit: limit + RHYTHM_TIE_PAD });
  return rhythmTieFix({ rows, limit, scoreKey: 'score', timeKey: 'scored_at', requestId });
};
// 生の行を画面用の形へ整える。壊れた値でも落ちないよう、数として確かめてから使う
const rhythmEventSongEntryFromRow = (row) => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  songId: typeof row?.song_id === 'string' ? row.song_id : '',
  difficultyId: typeof row?.difficulty_id === 'string' ? row.difficulty_id : '',
  score: Number(row?.score) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row),
  // 判定の内訳。「この曲」タブと同じく party の先頭要素を読む(rhythmRankingEntryFromRow と同じ形)。
  // SQL未適用の環境・内訳が保存される前の古い記録では null になり、詳細ボタンが出ないだけ
  detail: (Array.isArray(row?.party) && row.party[0] && typeof row.party[0] === 'object') ? row.party[0] : null,
  // 回数ボーナスの内訳。加点なしの関数から取ったときは列そのものが無いので null になり、
  // 画面は内訳の枠を出さない(加点していないのに「+0」と出さないため)
  ...rhythmEventBonusFields(row, 'base_score'),
});
const rhythmEventTotalEntryFromRow = (row) => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  totalScore: Number(row?.total_score) || 0,
  songCount: Number(row?.song_count) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row),
  ...rhythmEventBonusFields(row, 'base_total'),
});
// 週間の行。イベントの総合と形をそろえておくと、画面側で分岐が増えない。
// 違うのは playCount(遊んだ回数)を必ず持つことだけ
const rhythmWeekTotalEntryFromRow = (row) => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  totalScore: Number(row?.total_score) || 0,
  playCount: Number(row?.play_count) || 0,
  // 最後に記録した日時。画面に出して「その週のものかどうか」を目で確かめられるようにする
  // (2026-09-14・ユーザー指摘「普通に朝起きたらスコア残ってたからそこが気になる」)
  lastScoredAtMs: Number.isFinite(Date.parse(String(row?.last_scored_at || ''))) ? Date.parse(row.last_scored_at) : null,
  songCount: Number(row?.song_count) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row),
  // 週間に回数ボーナスは無いので、内訳の枠は出さない(CLAUDE.md の決めごとどおり)
  baseScore: null, bonusScore: 0, playCounts: {},
});

// 検査(tools/ranking/rhythm-breeder-id-check.js)からモンビーの送信だけを直接叩けるようにする。
// 「breeder_id の列がまだ無い環境でもスコアが保存できること」は、実際に1曲遊ばないと通らない
// 経路だと確かめるのに何分もかかるうえ、落ちたときの被害(記録が1件も残らない)が大きい。
// 読み出し専用の参照を足すだけで、ゲーム側の動きは何も変わらない(sbInsertScore と同じ扱い)。
try { if (typeof window !== 'undefined') window.__mhTestHooks = { ...(window.__mhTestHooks || {}), sbInsertRhythmScore, ensureBreederId, rankingBreederIdUnavailable, BREEDER_ID_KEY }; } catch {}

// 難易度に依存しない周回開始処理。Normalだけ前周のclear_idや送信ロックを引き継ぐ
// 分岐が生まれないよう、タイトル復帰と再挑戦の両方からこの1か所を呼ぶ。
const beginNewRankingRun = ({ runIdRef, scoreSubmittedRef, runFinalizingRef, rewardsAwardedRef, clearRecordedRef }) => {
  runFinalizingRef.current = false;
  scoreSubmittedRef.current = false;
  rewardsAwardedRef.current = false;
  clearRecordedRef.current = false;
  runIdRef.current = createRunId();
  return runIdRef.current;
};

// ===== モンヒロビートの遊んだ記録(2026-09-28) =====
// ユーザー指示「人間が関与しないで完璧なツールに仕上がる仕組みを」「全プレイヤーから送る」。
// 公開中の曲をふつうに最後まで遊んだとき、ノーツごとの判定のずれを縮めて rhythm_play_logs へ1行送る。
// 譜面生成ツール(tools/mode/rhythm-play-log.js)が週1回これを読み、「音に合わせて押せているか」を測って
// 次に足す曲の作り方を決める(docs/spec/RHYTHM_PLAY_LOG.md)。
//   ・名前・ブリーダーID・セーブデータは送らない。端末ごとのでたらめなID(mh_rhythm_play_log_device_v1)だけ
//     (1人の記録が多すぎるときに重みをならすため)
//   ・送れなくてもゲームは何も変わらない(黙って捨てる。やり直さない)
//   ・置き場所(表)がまだ無い(404)・権限が無い(401/403)と分かったら、そのページを閉じるまで送らない
//   ・表の作り方は docs/sql/rankings/RHYTHM_PLAY_LOG_APPLY.sql(先にアプリを公開しても壊れない)
const RHYTHM_PLAY_LOG_TABLE = 'rhythm_play_logs';
let rhythmPlayLogDisabled = false;
// タッチの診断(2026-09-30・docs/spec/RHYTHM_TOUCH_DIAG.md)。遊んだ記録と同じく、表が無い・権限が無いと分かったら、ページを閉じるまで送らない
const RHYTHM_TOUCH_DIAG_TABLE = 'rhythm_touch_diagnostics';
let rhythmTouchDiagDisabled = false;
// 手元のサーバー(検査・ローカル確認)で開いたゲームからは、タッチの診断・遊んだ記録を送らない(2026-10-01)。
// 検査は本物の曲を最後まで流すので、送ると本番の表へ検査の行が混ざり、iPhone と Android の比べが狂う
const sbTelemetryLocal = () => {
  try {
    if (typeof location === 'undefined') return false;
    if (location.protocol === 'file:') return true;
    return ['localhost', '127.0.0.1', '[::1]', '::1', ''].includes(String(location.hostname || ''));
  } catch { return false; }
};
const sbSendRhythmTouchDiag = async (row) => {
  if (rhythmTouchDiagDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const post = body => fetch(`${SUPABASE_URL}/rest/v1/${RHYTHM_TOUCH_DIAG_TABLE}`, {
      method: 'POST', headers: { ...SB_HEADERS, 'Prefer': 'return=minimal' }, body: JSON.stringify(body),
      ...(controller ? { signal: controller.signal } : {})
    });
    let res = await post(row);
    // 【2026-11-24】行の形・大きさの決まりで断られた(400)ときは、大きい物を外して1回ずつ送り直す(モンスターノーツの前後 → 画面の出来事 → 1コマの重さ)。
    // それまでは断られた行が黙って消えていた(11/17〜11/23 の iPhone の診断)。外した物の名前は stats.trim、断られた回数は stats.retry に残る
    if (res.status === 400 && row.stats && typeof row.stats === 'object' && typeof RHYTHM_TOUCH_DIAG_TRIM_ORDER !== 'undefined') {
      const stats = { ...row.stats }, dropped = [];
      for (const name of RHYTHM_TOUCH_DIAG_TRIM_ORDER) {
        if (!(name in stats)) continue;
        delete stats[name]; dropped.push(name); stats.trim = dropped.join('+'); stats.retry = dropped.length;
        res = await post({ ...row, stats });
        if (res.status !== 400) break;
      }
    }
    if (res.status === 404 || res.status === 401 || res.status === 403) rhythmTouchDiagDisabled = true;
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
// ===== レイドの1回ごとの記録(2026-10-21・下準備) =====
// 社長「ティア表がそのモンスターの勇者モンの評価に寄りすぎ」→ 実戦の中身を集める仕組み。
// 記録するのはレイド(レイドバトル・グランドスラム・モンヒロビート挑戦)と、下のタクティクスプロ(ベースモンだけの回)の2つだけ
// (2026-10-21 社長「レイド、タクティクスプロのベースモンを使ったもののデータでいい。育てたモンスターははかれない」)。通常のバトルは送らない。
// ★RELEASE_FLAGS.battleLog が真になるまで何も送らない(いまは偽)。表 raid_battle_logs もまだ作っていない(docs/sql/battle-log/BATTLE_LOGS_APPLY.sql)。
// ★送るのは数字と monsterId と段階だけ。名前・ブリーダーID・アイコン・マスモンの個体名や育て方は送らない。
// ★raid_jack_hits(与ダメージ・討伐の正本)・ランキング・討伐報酬とは別。送れなくてもゲームは何も変わらない(黙って捨てる。やり直さない)。
//   表が無い(404)・権限が無い(401/403)と分かったら、ページを閉じるまで送らない。手元のサーバーからは送らない(sbTelemetryLocal)。設計: docs/spec/BATTLE_LOG.md
const RAID_BATTLE_LOG_TABLE = 'raid_battle_logs';
const BATTLE_LOG_SCHEMA_VERSION = 1;
let raidBattleLogDisabled = false;
const battleLogInt = (v, lo, hi) => { const n = Math.floor(Number(v)); return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null; };
const battleLogId = (v) => (typeof v === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(v) ? v : null);
// 1行の形を作る(純粋な関数。送るかどうかは決めない)。
//   input: { party:[{ role, monsterId }], score, units:{ [monsterId]: { dmg, ex, unique, taken } },
//            raid:{ event, kind:'a'|'b', tier, source:'battle'|'rhythm', damage, defeated, turns } }
//   a=レイドバトル・b=グランドスラム・source rhythm=モンヒロビート挑戦(編成が無いので勇者モンが無くても作る)。
//   units は「次の段」で数え始める(いまは渡さないので空)。決めた4つの数だけ通し、ほかの項目は捨てる
const buildRaidBattleLogRow = (input) => {
  const src = input && typeof input === 'object' ? input : {};
  const rr = src.raid && typeof src.raid === 'object' ? src.raid : null;
  if (!rr || (rr.kind !== 'a' && rr.kind !== 'b')) return null;
  const eventId = typeof rr.event === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(rr.event) ? rr.event : null;
  const tier = battleLogInt(rr.tier, 1, 10);
  const source = rr.source === 'rhythm' ? 'rhythm' : 'battle';
  const party = Array.isArray(src.party) ? src.party : [];
  const heroSlot = party.find(p => p && p.role === 'hero') || party[0] || null;
  const hero = heroSlot ? battleLogId(heroSlot.monsterId) : null;
  if (!eventId || !tier || (!hero && source !== 'rhythm')) return null;
  const allies = party.filter(p => p && p !== heroSlot).map(p => battleLogId(p.monsterId)).filter(Boolean).slice(0, 3);
  const turns = battleLogInt(rr.turns, 0, 1000);
  const units = {};
  for (const [id, u] of Object.entries(src.units && typeof src.units === 'object' ? src.units : {})) {
    if (!battleLogId(id) || !u || typeof u !== 'object') continue;
    units[id] = { dmg: battleLogInt(u.dmg, 0, 1e12) || 0, ex: battleLogInt(u.ex, 0, 1000) || 0, unique: battleLogInt(u.unique, 0, 1000) || 0, taken: battleLogInt(u.taken, 0, 1e12) || 0 };
  }
  return {
    event_id: eventId,
    kind: rr.kind,
    tier,
    source,
    result: rr.defeated === true ? 'defeated' : 'end',
    damage: battleLogInt(rr.damage, 0, 1e12),
    turns: turns && turns > 0 ? turns : null,
    score: battleLogInt(src.score, 0, 1e15),
    hero,
    allies,
    units,
    app_build: (typeof BUILD_DATE === 'string' ? BUILD_DATE : '').slice(0, 32),
    schema_version: BATTLE_LOG_SCHEMA_VERSION,
  };
};
// ===== タクティクスプロの1回ぶんの記録(2026-10-21 社長「タクティクスバトルのプロモード仕様は全部取ってほしい」・下準備) =====
// 勝ち・負け・途中でやめた回のどれも、プロモードの仕様で決まるものを漏れなく1回1行にする(表 tactics_pro_logs・docs/spec/BATTLE_LOG.md)。
// ★ベースモン(育てていない基本の強さ)で戦う回だけ。入れ物を作るかは 60-app.jsx の confirmProParty が決める(マスモンが混ざれば作らない)
// ★RELEASE_FLAGS.battleLog が偽のあいだは、入れ物も作らない(tacticsProLogStart が null を返す)ので、何も貯めず何も送らない。
// ★入れるのは monsterId・アシカの id・数・難易度だけ。名前・ブリーダーID・マスモンの中身は入れない。
// ★大きさの上限: 1回 TACTICS_PRO_LOG_MAX_BYTES。超えそうなら古い出来事(events)から捨てる(WAVE ごとのまとめは残す)
const TACTICS_PRO_LOG_TABLE = 'tactics_pro_logs';
const TACTICS_PRO_LOG_MAX_BYTES = 24000;
const TACTICS_PRO_LOG_MAX_EVENTS = 400;
const tpId = (v) => battleLogId(typeof v === 'string' ? v : (v && (v.monsterId || v.id)));
const tpIds = (list, max = 10) => (Array.isArray(list) ? list : []).map(tpId).filter(Boolean).slice(0, max);
// 1回ぶんの入れ物を作る。印が偽なら null(呼ぶ側は null なら何もしない)
const tacticsProLogStart = ({ difficulty, hero, heroDistance, candidates, extreme } = {}) => {
  if (!(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleLog === true)) return null;
  return {
    v: 1, startedAt: Date.now(),
    difficulty: typeof difficulty === 'string' ? difficulty.slice(0, 32) : '',
    extreme: typeof extreme === 'string' ? extreme.slice(0, 32) : null,
    hero: tpId(hero), heroDistance: battleLogInt(heroDistance, 0, 3),
    candidates: tpIds(candidates, 5),       // 始める前に選んだ供モンの候補5体
    assists: [],                            // 選んだアシカ [{ wave, id }]
    waves: [],                              // WAVE ごとのまとめ(下の tacticsProLogWaveStart / WaveEnd)
    events: [],                             // そのほかの出来事 [type, wave, turn, ...]
    units: {},                              // { monsterId: { dmg, taken, ex, unique, downs } }(次の段で数える)
    end: null,
  };
};
const tpWave = (log) => (log && log.waves.length ? log.waves[log.waves.length - 1] : null);
const tpUnit = (log, id) => { const k = tpId(id); if (!log || !k) return null; return (log.units[k] = log.units[k] || { dmg: 0, taken: 0, ex: 0, unique: 0, downs: 0 }); };
const tpPush = (log, ev) => { if (!log) return; log.events.push(ev); if (log.events.length > TACTICS_PRO_LOG_MAX_EVENTS) log.events.splice(0, log.events.length - TACTICS_PRO_LOG_MAX_EVENTS); };
// WAVE の始まり: 並び(勇者モン・供モンと立っている間合い)と敵
const tacticsProLogWaveStart = (log, { wave, party, enemy } = {}) => {
  if (!log) return;
  log.waves.push({ wave: battleLogInt(wave, 1, 99), party: (Array.isArray(party) ? party : []).map(p => p && { id: tpId(p), dist: battleLogInt(p.dist, 0, 3) }).filter(p => p && p.id).slice(0, 4),
    enemy: typeof enemy === 'string' ? enemy.slice(0, 40) : null, offered: null, picked: null, training: null, turns: null, lifeLeft: null });
};
// 供モンの候補として見せた3体と、選んだ1体
const tacticsProLogOffer = (log, offered) => { const w = tpWave(log); if (w) w.offered = tpIds(offered, 4); };
const tacticsProLogPick = (log, picked) => { const w = tpWave(log); if (w) w.picked = tpId(picked); };
// アシカ(アシストカード)の選択
const tacticsProLogAssist = (log, assistId) => { if (log && typeof assistId === 'string') log.assists.push({ wave: (tpWave(log) || {}).wave || 0, id: assistId.slice(0, 40) }); };
// トレーニングの選び方(選んだ枠と中身。起こした枠も)
const tacticsProLogTraining = (log, picks) => {
  const w = tpWave(log); if (!w) return;
  w.training = (Array.isArray(picks) ? picks : []).slice(0, 8).map(p => p && typeof p === 'object'
    ? (p.revive != null ? { revive: battleLogInt(p.revive, 0, 3) } : { slot: battleLogInt(p.slot, 0, 3), id: typeof p.id === 'string' ? p.id.slice(0, 40) : null })
    : (typeof p === 'string' ? { id: p.slice(0, 40) } : null)).filter(Boolean);
};
// EX・固有技を使った(誰が・何ターン目)
const tacticsProLogSkill = (log, kind, monsterId, turn) => {
  const u = tpUnit(log, monsterId); if (!u) return;
  if (kind === 'ex') u.ex++; else if (kind === 'unique') u.unique++;
  tpPush(log, [kind, (tpWave(log) || {}).wave || 0, battleLogInt(turn, 0, 999), tpId(monsterId)]);
};
// ダメージ(与えた・受けた)。from/to は monsterId(味方)か敵のキー
const tacticsProLogDamage = (log, { by, to, amount, taken } = {}) => {
  const n = battleLogInt(amount, 0, 1e12) || 0; if (!log || !n) return;
  const u = tpUnit(log, taken ? to : by); if (!u) return;
  if (taken) u.taken += n; else u.dmg += n;
};
// 味方が倒れた(倒した敵のキーも)
const tacticsProLogDown = (log, monsterId, enemyKey, turn) => {
  const u = tpUnit(log, monsterId); if (!u) return; u.downs++;
  tpPush(log, ['down', (tpWave(log) || {}).wave || 0, battleLogInt(turn, 0, 999), tpId(monsterId), typeof enemyKey === 'string' ? enemyKey.slice(0, 40) : null]);
};
// WAVE の終わり: かかったターンと、1体ずつの残りライフ
const tacticsProLogWaveEnd = (log, { turns, units } = {}) => {
  const w = tpWave(log); if (!w) return;
  w.turns = battleLogInt(turns, 0, 999);
  w.lifeLeft = (Array.isArray(units) ? units : []).map(u => u && { id: tpId(u), hp: battleLogInt(u.hp, 0, 1e9), max: battleLogInt(u.maxHp, 0, 1e9) }).filter(u => u && u.id).slice(0, 4);
};
// 終わり: 結果('clear'・'lose'・'retire')、届いた WAVE、累計ターン、スコア、負けた原因の敵
const tacticsProLogFinish = (log, { result, reachedWave, turns, score, cause } = {}) => {
  if (!log) return null;
  log.end = { result: ['clear', 'lose', 'retire'].includes(result) ? result : 'lose', reachedWave: battleLogInt(reachedWave, 0, 99), turns: battleLogInt(turns, 0, 100000), score: battleLogInt(score, 0, 1e15),
    cause: typeof cause === 'string' ? cause.slice(0, 40) : null };
  return log;
};
// 送る1行の形。大きすぎるときは出来事(events)の古いほうから捨てる
const buildTacticsProLogRow = (log) => {
  if (!log || !log.end || !log.hero || !log.difficulty) return null;
  const detail = { v: log.v, extreme: log.extreme, heroDistance: log.heroDistance, candidates: log.candidates, assists: log.assists.slice(0, 20), waves: log.waves.slice(0, 20), units: log.units, events: log.events.slice() };
  while (detail.events.length && JSON.stringify(detail).length > TACTICS_PRO_LOG_MAX_BYTES) detail.events.splice(0, Math.ceil(detail.events.length / 4));
  if (JSON.stringify(detail).length > TACTICS_PRO_LOG_MAX_BYTES) return null;
  return {
    difficulty: log.difficulty, result: log.end.result, reached_wave: log.end.reachedWave, turns: log.end.turns, score: log.end.score,
    hero: log.hero, candidates: log.candidates, cause: log.end.cause,
    seconds: battleLogInt((Date.now() - log.startedAt) / 1000, 0, 86400),
    detail, app_build: (typeof BUILD_DATE === 'string' ? BUILD_DATE : '').slice(0, 32), schema_version: 1,
  };
};
let tacticsProLogDisabled = false;
const sbSendTacticsProLog = async (row) => {
  if (!(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleLog === true)) return false;
  if (tacticsProLogDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${TACTICS_PRO_LOG_TABLE}`, {
      method: 'POST', headers: { ...SB_HEADERS, 'Prefer': 'return=minimal' }, body: JSON.stringify(row),
      ...(controller ? { signal: controller.signal } : {})
    });
    if (res.status === 404 || res.status === 401 || res.status === 403) tacticsProLogDisabled = true;
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const sbSendRaidBattleLog = async (row) => {
  if (!(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleLog === true)) return false;
  if (raidBattleLogDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${RAID_BATTLE_LOG_TABLE}`, {
      method: 'POST', headers: { ...SB_HEADERS, 'Prefer': 'return=minimal' }, body: JSON.stringify(row),
      ...(controller ? { signal: controller.signal } : {})
    });
    if (res.status === 404 || res.status === 401 || res.status === 403) raidBattleLogDisabled = true;
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const sbSendRhythmPlayLog = async (row) => {
  if (rhythmPlayLogDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${RHYTHM_PLAY_LOG_TABLE}`, {
      method: 'POST', headers: { ...SB_HEADERS, 'Prefer': 'return=minimal' }, body: JSON.stringify(row),
      ...(controller ? { signal: controller.signal } : {})
    });
    if (res.status === 404 || res.status === 401 || res.status === 403) rhythmPlayLogDisabled = true;
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
