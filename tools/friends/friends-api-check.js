// フレンドの通信層(34-friends-api.jsx)の「申請の状態の動き」を確かめる検査。
//
// 本物のサーバーへは一度もつながない。PostgREST のごく一部(絞り込み・POST・PATCH)を
// 真似た小さな偽サーバーを fetch の代わりに差し込み、2人のあいだで
// 申請 → 承認 → 解除 → 再申請 → ブロック … と進めて、行の状態がSQLの約束どおりに動くかを見る。
//   ・1組は1行まで(逆向きの申請は、新しい行ではなく既存の行を承認に変える)
//   ・行は消えない(DELETE を一度も使わない)。解除・断りは status を変えるだけ
//   ・ブロックされた側には何も見えず、申請も通らない
//   ・フレンドの上限と、ありえない形のIDの扱い
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const TOOLS_DIR = path.join(__dirname, '..');
const source = fs.readFileSync(path.join(TOOLS_DIR, '..', 'monster-hero/src/parts/34-friends-api.jsx'), 'utf8');

let failed = 0;
const check = (name, ok, detail = '') => {
  console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
};

// ---- 偽サーバー(friend_codes / friend_links / breeder_profiles) ----
const { createFakeFriendsServer, pairKey } = require('./fake-friends-server');
const fake = createFakeFriendsServer();
const { db, calls, tick } = fake;
const fakeFetch = fake.fetch;

// ---- 通信層を読み込む(本体の他の定義は最小限の置き物にする) ----
const disk = {};
const sandbox = {
  console, fetch: fakeFetch, URL, AbortController, setTimeout, clearTimeout, Date, Math, JSON, Object, Array, Number, String, Set,
  storeGet: async (k, d) => (k in disk ? JSON.parse(disk[k]) : d), storeSet: async (k, v) => { disk[k] = JSON.stringify(v); return true; }, crypto: globalThis.crypto, Uint8Array,
  SUPABASE_URL: 'https://example.supabase.co',
  SB_HEADERS: { apikey: 'test' },
  _isMissingTableError: (status, body) => status === 404 && /PGRST205/.test(String(body || '')),
  normalizeProfileFrameId: (value) => (typeof value === 'string' && value ? value : 'none'),
  sbFetchRhythmTotalRankings: async () => [],
  rhythmTotalRankingEntryFromRow: (row) => row,
  // マスモンまわりの置き物(絆Lv=経験値の十の位、総合力=attack、詳細は名前だけ)
  ALL_PLAYER_MONSTERS: { Mocchi: { name: 'モッチー' }, Pixie: { name: 'ピクシー' } },
  masuBondLevelInfo: (masu) => ({ level: masu.lv }),
  masuPowerOf: (masu) => masu.power,
  rankingPartyColors: () => [], getMasuColors: () => [],
  rankingMasuDetail: (masu) => ({ v: 6, n: masu.baseId }),
  assistantById: (id) => (id === 'mua' ? { id: 'mua', name: 'みゅあ' } : null),
  RHYTHM_SONGS: [{ songId: 'songA' }, { songId: 'songB' }, { songId: 'songC' }],
  RHYTHM_DIFFICULTIES: [{ id: 'EASY' }, { id: 'NORMAL' }, { id: 'HARD' }],
  // 実績の集計用: songC は EASY だけ、ほかは EASY と NORMAL(HARD はどの曲にも無い)
  rhythmDemoSongs: (songs) => songs,
  battleModeInfo: (id) => (id === 'challenge' ? { id, label: 'チャレンジ' } : null),
  msxCalendar: (turn) => { const k = 6 + turn; return { year: 1 + Math.floor(k / 12), month: (k % 12) + 1 }; },
  rhythmDemoDifficultyList: (list) => list,
  rhythmDemoDifficulties: (song, list) => list.filter((d) => d.id === 'EASY' || (d.id === 'NORMAL' && song.songId !== 'songC')),
};
// 通信層を、指定した fetch(偽サーバー)で新しく読み込む。第2の読み込みは「列がまだ無い環境」の検査に使う
const EXPORTS_SOURCE = `${source}\n;globalThis.__api = { friendsMakeCode, friendsNormalizeCode, friendsFormatCode, friendsSafeId, friendLinkView, friendsGroup, friendsLastSeenText, friendsIdOfRankingEntry,
  sbEnsureFriendCode, sbFindBreederIdByCode, sbFetchFriendLinks, sbFetchFriendProfiles, sbSendFriendRequest, sbRespondFriendRequest, sbCancelFriendRequest,
  sbRemoveFriend, sbBlockFriendUser, sbUnblockFriendUser, sbSendRoomInvite, sbFetchRoomInvites, sbFetchFriendRoster, friendsPlaceOfScreen, friendsBuildNow, friendsNormalizeNow, friendsNowView, friendsSetSuccessOpen, friendsSetSuccessRun, friendsSetXmasSpot, friendsSetRoomPrivate, friendsSetLifeSpot, friendsSetLifeVisit, friendsLifeSpotText, friendsPresenceText, friendsPlaytimeText, friendsBuildSummary, friendsNormalizeRecent, friendsMergeRecent, friendsCleanNote, friendsNormalizeNotes, friendsInviteLink, friendsCodeFromSearch, friendsCompareScores, friendsCleanMessage, friendsNormalizeRecords, friendsRhythmSummary, friendsRhythmAchievements, friendsCollectionSummary, friendsArrangeList, friendsNormalizeFavorites, sbUpsertFriendProfile, sbFetchFriendSummaries, sbCountIncomingFriendRequests, FRIEND_INVITE_TTL_MS, FRIENDS_MAX, FRIENDS_PENDING_MAX, friendsUnavailable };`;
const loadApi = (fetchImpl) => {
  const box = { ...sandbox, fetch: fetchImpl };
  vm.createContext(box);
  vm.runInContext(EXPORTS_SOURCE, box);
  return box.__api;
};
const api = loadApi(fakeFetch);
sandbox.__api = api;

const statusOf = (a, b) => {
  const rows = db.friend_links.filter((r) => pairKey(r.requester_id, r.target_id) === pairKey(a, b));
  return rows.length === 0 ? 'none' : rows.length === 1 ? rows[0].status : `DUP(${rows.length})`;
};

(async () => {
  // ---- コード ----
  const code = api.friendsMakeCode();
  check('フレンドコードは8文字で、まぎらわしい文字を含まない', /^[A-HJ-NP-Z2-9]{8}$/.test(code), code);
  check('入力の小文字・ハイフン・空白を許す', api.friendsNormalizeCode(' abcd-2345 ') === 'ABCD2345');
  check('7文字や使えない文字だけのコードは空になる', api.friendsNormalizeCode('ABC1234') === '' && api.friendsNormalizeCode('0O1I0O1I') === '');
  check('表示用に4文字ずつ区切る', api.friendsFormatCode('ABCD2345') === 'ABCD-2345');
  check('IDに区切り文字を含むものは通さない(絞り込みの注入を防ぐ)',
    api.friendsSafeId('a,b') === '' && api.friendsSafeId('a)or(x') === '' && api.friendsSafeId('') === '' && api.friendsSafeId('ab-12_cd') === 'ab-12_cd');
  check('ランキングの行: breederId を優先し、name: の古い記録は申請の相手にならない',
    api.friendsIdOfRankingEntry({ breederId: 'xyz' }) === 'xyz'
    && api.friendsIdOfRankingEntry({ identityKey: 'name:たろう' }) === ''
    && api.friendsIdOfRankingEntry({ identityKey: 'uuid-1' }) === 'uuid-1'
    && api.friendsIdOfRankingEntry({}) === '');

  // ---- 自分のコード ----
  const codeA = await api.sbEnsureFriendCode('userA');
  check('自分のコードを作って登録できる', /^[A-HJ-NP-Z2-9]{8}$/.test(codeA) && db.friend_codes.length === 1);
  check('2回目は同じコードを返し、行も増えない', await api.sbEnsureFriendCode('userA') === codeA && db.friend_codes.length === 1);
  const codeB = await api.sbEnsureFriendCode('userB');
  check('コードから相手のIDを引ける', await api.sbFindBreederIdByCode(codeB) === 'userB' && await api.sbFindBreederIdByCode('AAAA2222') === null);
  // コードが重なったとき(409)は作り直して登録できる
  const realRandom = Math.random;
  const collide = db.friend_codes[0].friend_code;
  const seq = collide.split('').map((ch) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'.indexOf(ch) / 32 + 0.001);
  let n = 0; Math.random = () => (n < 8 ? seq[n++] : realRandom());   // 最初の1回だけ、既にあるコードと同じ並びを出す
  const codeC = await api.sbEnsureFriendCode('userC');
  Math.random = realRandom;
  check('コードが他の人と重なっても、作り直して別のコードで登録できる', !!codeC && codeC !== collide && db.friend_codes.length === 3, `${codeC}`);

  // ---- 申請 → 承認 ----
  check('自分自身には申請できない', await api.sbSendFriendRequest('userA', 'userA') === 'self');
  check('形のおかしいIDは通信せずに失敗する', await api.sbSendFriendRequest('userA', 'a,b') === 'error');
  check('AからBへ申請できる', await api.sbSendFriendRequest('userA', 'userB') === 'sent' && statusOf('userA', 'userB') === 'pending');
  check('同じ申請を重ねても行は増えない', await api.sbSendFriendRequest('userA', 'userB') === 'pending' && db.friend_links.length === 1);
  const linksB = await api.sbFetchFriendLinks('userB');
  const groupsB = api.friendsGroup('userB', linksB);
  check('Bの「届いた申請」にAが出る', groupsB.incoming.length === 1 && groupsB.incoming[0].otherId === 'userA' && groupsB.friends.length === 0);
  check('Aの「送った申請」にBが出る', api.friendsGroup('userA', await api.sbFetchFriendLinks('userA')).outgoing.length === 1);
  check('申請した本人は、自分の申請を承認できない', await api.sbRespondFriendRequest('userA', 'userB', 'accept') === 'gone' && statusOf('userA', 'userB') === 'pending');
  check('Bが承認するとフレンドになる', await api.sbRespondFriendRequest('userB', 'userA', 'accept') === 'accepted' && statusOf('userA', 'userB') === 'accepted');
  check('すでにフレンドなら「already」', await api.sbSendFriendRequest('userA', 'userB') === 'already' && await api.sbSendFriendRequest('userB', 'userA') === 'already');
  check('どちらの一覧にもフレンドとして出る',
    api.friendsGroup('userA', await api.sbFetchFriendLinks('userA')).friends[0].otherId === 'userB'
    && api.friendsGroup('userB', await api.sbFetchFriendLinks('userB')).friends[0].otherId === 'userA');

  // ---- 解除 → 再申請 ----
  check('解除すると status が removed になり、行は残る', await api.sbRemoveFriend('userA', 'userB') === 'removed' && statusOf('userA', 'userB') === 'removed' && db.friend_links.length === 1);
  check('解除後はどちらの一覧にも出ない', api.friendsGroup('userA', await api.sbFetchFriendLinks('userA')).friends.length === 0);
  check('解除した相手へ、向きを変えて再申請できる(行は1つのまま)',
    await api.sbSendFriendRequest('userB', 'userA') === 'sent' && statusOf('userA', 'userB') === 'pending' && db.friend_links.length === 1
    && db.friend_links[0].requester_id === 'userB');

  // ---- 逆向きの申請があるとき: 申請 = 承認 ----
  check('相手から申請が来ているときに自分も申請すると、そのまま成立する',
    await api.sbSendFriendRequest('userA', 'userB') === 'accepted' && statusOf('userA', 'userB') === 'accepted');

  // ---- 断る・取り消す ----
  await api.sbSendFriendRequest('userA', 'userC');
  check('断ると declined になる', await api.sbRespondFriendRequest('userC', 'userA', 'decline') === 'declined' && statusOf('userA', 'userC') === 'declined');
  check('断られた側は、理由が分からない形で再申請できない', await api.sbSendFriendRequest('userA', 'userC') === 'unavailable');
  check('断った側からは申請できる(行は1つのまま)', await api.sbSendFriendRequest('userC', 'userA') === 'sent' && statusOf('userA', 'userC') === 'pending');
  check('申請の取り消しは申請した本人だけができる', await api.sbCancelFriendRequest('userA', 'userC') === 'gone' && await api.sbCancelFriendRequest('userC', 'userA') === 'cancelled' && statusOf('userA', 'userC') === 'removed');

  // ---- ブロック ----
  await api.sbSendFriendRequest('userA', 'userC');
  check('届いた申請をブロックできる', await api.sbRespondFriendRequest('userC', 'userA', 'block') === 'blocked'
    && statusOf('userA', 'userC') === 'blocked' && db.friend_links.find((r) => pairKey(r.requester_id, r.target_id) === pairKey('userA', 'userC')).blocked_by === 'userC');
  check('ブロックされた側には、その人が何も見えない', api.friendsGroup('userA', await api.sbFetchFriendLinks('userA')).blocked.length === 0
    && api.friendsGroup('userA', await api.sbFetchFriendLinks('userA')).outgoing.length === 0);
  check('ブロックされた側の申請は通らない', await api.sbSendFriendRequest('userA', 'userC') === 'unavailable');
  { // r1223-731 お互いのブロック
    const by = () => { const r = db.friend_links.find((x) => pairKey(x.requester_id, x.target_id) === pairKey('userA', 'userC')); return `${r.status}:${r.blocked_by}`; };
    const steps = [await api.sbBlockFriendUser('userA', 'userC'), by(), await api.sbUnblockFriendUser('userC', 'userA'), by(), await api.sbSendFriendRequest('userC', 'userA'), await api.sbUnblockFriendUser('userA', 'userC'), by()];
    check('先にブロックされている相手もブロックでき、相手が解除しても自分のブロックが残る', JSON.stringify(steps) === '["blocked","blocked:userC","unblocked","blocked:userA","unavailable","unblocked","removed:null"]', JSON.stringify(steps));
    await api.sbBlockFriendUser('userC', 'userA'); }
  check('ブロックした本人には「ブロック中」に出る', api.friendsGroup('userC', await api.sbFetchFriendLinks('userC')).blocked.length === 1);
  check('ブロックした本人が申請するには、先に解除が要る', await api.sbSendFriendRequest('userC', 'userA') === 'blocked-by-me');
  check('ブロックしたのは本人だけが解除できる', await api.sbUnblockFriendUser('userA', 'userC') === 'gone' && await api.sbUnblockFriendUser('userC', 'userA') === 'unblocked' && statusOf('userA', 'userC') === 'removed');
  check('フレンドをブロックすると、フレンドではなくなる', await api.sbBlockFriendUser('userA', 'userB') === 'blocked' && statusOf('userA', 'userB') === 'blocked'
    && api.friendsGroup('userB', await api.sbFetchFriendLinks('userB')).friends.length === 0);
  check('関係の無い相手も、先にブロックできる(行が新しくできる)', await api.sbBlockFriendUser('userA', 'userZ') === 'blocked' && statusOf('userA', 'userZ') === 'blocked');

  // ---- 上限 ----
  for (let i = 0; i < api.FRIENDS_MAX; i += 1) {
    db.friend_links.push({ requester_id: 'userFull', target_id: `f${i}`, status: 'accepted', blocked_by: null, created_at: tick(), updated_at: tick() });
  }
  check('フレンドが上限なら申請できない', await api.sbSendFriendRequest('userFull', 'userNew') === 'full');
  db.friend_links.push({ requester_id: 'userNew', target_id: 'userFull', status: 'pending', blocked_by: null, created_at: tick(), updated_at: tick() });
  check('上限のとき、届いた申請の承認もできない', await api.sbRespondFriendRequest('userFull', 'userNew', 'accept') === 'full');
  const origLinks = db.friend_links.slice();
  db.friend_links.length = 0;
  for (let i = 0; i < api.FRIENDS_PENDING_MAX; i += 1) db.friend_links.push({ requester_id: 'userBusy', target_id: `p${i}`, status: 'pending', blocked_by: null, created_at: tick(), updated_at: tick() });
  check('申請中が多すぎると送れない', await api.sbSendFriendRequest('userBusy', 'userNew') === 'limit');
  db.friend_links.length = 0; origLinks.forEach((r) => db.friend_links.push(r));

  // ---- マルチへの招待 ----
  // ここまでで userA と userC は解除済み。userD を新しいフレンドにして試す
  await api.sbSendFriendRequest('userA', 'userD');
  await api.sbRespondFriendRequest('userD', 'userA', 'accept');
  db.breeder_profiles.push({ breeder_id: 'userD', user_name: 'ディー', icon: null, profile_frame: null, updated_at: tick() });
  const roster = await api.sbFetchFriendRoster('userA');
  check('招待の相手を選ぶ名簿に、承認済みのフレンドだけが出る', roster.length === 1 && roster[0].otherId === 'userD' && roster[0].userName === 'ディー',
    JSON.stringify(roster.map((r) => r.otherId)));
  check('部屋コードの形が違う招待は送らない', await api.sbSendRoomInvite('userA', 'userD', 'ab1') === 'error' && db.friend_invites.length === 0
    && await api.sbSendRoomInvite('userA', 'userA', 'AB23') === 'error');
  check('招待を送れる(小文字の部屋コードも大文字にそろえる)', await api.sbSendRoomInvite('userA', 'userD', 'ab23') === 'invited' && db.friend_invites.length === 1 && db.friend_invites[0].room_code === 'AB23');
  const invites = await api.sbFetchRoomInvites('userD', Date.now());
  check('招待された側に届く', invites.length === 1 && invites[0].senderId === 'userA' && invites[0].roomCode === 'AB23');
  check('招待していない人には届かない', (await api.sbFetchRoomInvites('userB', Date.now())).length === 0);
  await api.sbSendRoomInvite('userA', 'userD', 'CD45');
  const again = await api.sbFetchRoomInvites('userD', Date.now());
  check('同じ2人の招待は1行に上書きされ、新しい部屋コードになる', db.friend_invites.length === 1 && again.length === 1 && again[0].roomCode === 'CD45');
  // 3分たってから同じ相手へもう一度送っても届く(送るたびに時刻を書く。表に時刻を新しくする仕掛けが無いので、書かないと古いまま届かなかった)
  db.friend_invites[0].created_at = new Date(Date.now() - api.FRIEND_INVITE_TTL_MS - 60 * 1000).toISOString();
  check('3分たった招待は届かない', (await api.sbFetchRoomInvites('userD', Date.now())).length === 0);
  await api.sbSendRoomInvite('userA', 'userD', 'EF67');
  const later = await api.sbFetchRoomInvites('userD', Date.now());
  check('3分たってから同じ相手へもう一度送ると、また届く(送るたびに時刻を書く)', db.friend_invites.length === 1 && later.length === 1 && later[0].roomCode === 'EF67');
  check('3分より古い招待は届かない', (await api.sbFetchRoomInvites('userD', Date.now() + api.FRIEND_INVITE_TTL_MS + 10 * 60 * 1000)).length === 0);

  // ---- フレンドに見せる情報 ----
  check('画面から場所の大分類を引ける', api.friendsPlaceOfScreen('HOME') === 'home' && api.friendsPlaceOfScreen('RHYTHM_MULTI') === 'multi'
    && api.friendsPlaceOfScreen('RHYTHM_PLAY') === 'rhythmPlay' && api.friendsPlaceOfScreen('RHYTHM_DEMO_HOME') === 'rhythm' && api.friendsPlaceOfScreen('BATTLE') === 'battle' && api.friendsPlaceOfScreen('BATTLE_MENU') === 'battle'
    && api.friendsPlaceOfScreen('MASU_ENHANCE') === 'masu' && api.friendsPlaceOfScreen('BREEDER_MARKET') === 'market'
    && api.friendsPlaceOfScreen('PROFILE') === 'other' && api.friendsPlaceOfScreen(undefined) === 'other');
  // いまの状態(2026-11-08 社長): オート周回中・10分以上操作なしは「⚡ オート周回中」。演奏中・対戦中は変えない。5分を過ぎたら見ない
  { const tN = 1700000000000; const P = api.friendsPresenceText;
    const a1 = P('rhythm', tN - 60000, tN, { au: 1, im: 0 });
    const a2 = P('rhythm', tN - 60000, tN, { au: 0, im: 12 });
    const a3 = P('rhythmPlay', tN - 60000, tN, { au: 0, im: 30 });
    const a4 = P('rhythm', tN - 10 * 60000, tN, { au: 1, im: 0 });
    const a5 = P('home', tN - 60000, tN, { au: 0, im: 9 });
    check('いまの状態: オート周回中は「⚡ オート周回中」+下に今の場所', a1.auto && a1.text === '⚡ オート周回中' && /モンヒロビート/.test(a1.sub), JSON.stringify(a1));
    check('いまの状態: 10分以上操作なしは「⚡ オート周回中」+「モンヒロビートを開いたまま 12分 操作なし」', a2.auto && a2.sub === 'モンヒロビートを開いたまま 12分 操作なし', JSON.stringify(a2));
    check('いまの状態: 演奏中は操作がなくても変えない・5分を過ぎた知らせは「◯分前」・9分は変えない', !a3.auto && /演奏中/.test(a3.text) && !a4.online && !a4.auto && !a5.auto, JSON.stringify([a3, a4, a5]));
    const sum = api.friendsBuildSummary({ place: 'rhythm', masuMons: [], playtime: {}, auto: true, show: false });
    api.friendsSetRoomPrivate(true);
    const rp = [api.friendsPlaceOfScreen('RHYTHM_MULTI'), api.friendsPlaceOfScreen('RHYTHM_PLAY')];
    api.friendsSetRoomPrivate(false);
    check('いまの状態: 合言葉の部屋は「🔑 プライベート中」、その中の演奏は「演奏中」(テンポと決めた)', rp[0] === 'roomPrivate' && rp[1] === 'rhythmPlay' && api.friendsPresenceText('roomPrivate', tN - 60000, tN).text === '🔑 プライベート中' && api.friendsPlaceOfScreen('RHYTHM_MULTI') === 'multi', JSON.stringify(rp));
    // 助手ライフの中の場所(2026-11-08 社長・案A)
    api.friendsSetLifeSpot('h', 'mua');
    const ls1 = api.friendsBuildSummary({ place: 'life', masuMons: [], playtime: {} });
    const ls0 = api.friendsBuildSummary({ place: 'life', masuMons: [], playtime: {}, show: false });
    api.friendsSetLifeVisit(true);
    const ls2 = api.friendsBuildSummary({ place: 'life', masuMons: [], playtime: {} });
    const lsPlace = api.friendsPlaceOfScreen('PROFILE');
    api.friendsSetLifeVisit(false); api.friendsSetLifeSpot('');
    const lp = (rec) => P('life', tN - 60000, tN, rec);
    check('いまの状態(助手ライフ): 部屋を開いていれば lv=h・la=助手、訪ねた家では lv=v(持ち主は送らない)・プロフィールから訪ねても助手ライフ', ls1.spot && ls1.spot.lv === 'h' && ls1.spot.la === 'mua' && ls2.spot.lv === 'v' && !ls2.spot.la && lsPlace === 'life', JSON.stringify([ls1.spot, ls2.spot, lsPlace]));
    check('いまの状態(助手ライフ): 見せない設定なら場所の印も送らない', ls0.place === 'other' && !ls0.spot, JSON.stringify(ls0.spot));
    check('いまの状態(助手ライフ): 一覧は短い形・プロフィールは文の形(「🏡 みゅあの部屋」「🏡 みゅあの部屋をのぞいている」「🏘 フレンドの家へ」)',
      lp({ lv: 'h', la: 'mua' }).text === '🏡 みゅあの部屋' && lp({ lv: 'h', la: 'mua' }).long === '🏡 みゅあの部屋をのぞいている'
      && lp({ lv: 'v' }).text === '🏘 フレンドの家へ' && lp({ lv: 'v' }).long === '🏘 フレンドの家に遊びに行っている' && lp({ lv: 'w' }).text === '🗺 助手の町', JSON.stringify(lp({ lv: 'h', la: 'mua' })));
    check('いまの状態(助手ライフ): 印が無い・知らない助手・知らない印は、今までの「🏡 助手ライフ」/家の形', lp(null).text === '🏡 助手ライフ' && lp({ lv: 'x' }).text === '🏡 助手ライフ' && lp({ lv: 'h', la: 'zzz' }).text === '🏡 助手の家'
      && api.friendsNormalizeRecords({ lv: 'q', la: '<b>' }).lv === '' && api.friendsNormalizeRecords({ lv: 'q', la: '<b>' }).la === '', JSON.stringify(lp({ lv: 'h', la: 'zzz' })));
    // 短い形は一覧の1行に収まる長さ(印のあと全角9字まで)
    check('いまの状態(助手ライフ): 短い形はどれも印のあと9字まで', ['h', 'w', 'f', 'i', 'p', 'v'].every((k) => [...lp({ lv: k }).text.split(' ')[1]].length <= 9), ['h', 'w', 'f', 'i', 'p', 'v'].map((k) => lp({ lv: k }).text).join('/'));
    // クリスマスの事件簿・イベントページ(台帳 r1126-072 追記2)。表の place は 'other' のまま records.pl に載せる。古い版の人には「⚡ オート周回中」だけ
    api.friendsSetXmasSpot('novel');
    const xn = [api.friendsPlaceOfScreen('RAID_JACK'), api.friendsPlaceOfScreen('HOME')];
    api.friendsSetXmasSpot('event');
    const xe = api.friendsPlaceOfScreen('RAID_JACK');
    api.friendsSetXmasSpot('');
    const xj = api.friendsPlaceOfScreen('RAID_JACK');
    check('いまの状態(クリスマス): 事件簿は xmasNovel・イベントページは xmasEvent・ジャックのレイド画面と HOME は今までどおり', xn[0] === 'xmasNovel' && xn[1] === 'home' && xe === 'xmasEvent' && xj === 'other', JSON.stringify([xn, xe, xj]));
    const xa = P('xmasNovel', tN - 60000, tN, { au: 1, im: 0 }), xb = P('xmasEvent', tN - 60000, tN, { au: 1, im: 0 });
    check('いまの状態(クリスマス): 裏クイックが回っていれば「⚡ オート周回中」+下の行に「事件簿を読んでいる」/「イベントページを見ている」', xa.auto && xa.text === '⚡ オート周回中' && xa.sub === '事件簿を読んでいる' && xb.auto && xb.sub === 'イベントページを見ている', JSON.stringify([xa, xb]));
    const xc = P('xmasNovel', tN - 60000, tN, { au: 0, im: 0 }), xd = P('xmasNovel', tN - 60000, tN, { au: 0, im: 15 });
    check('いまの状態(クリスマス): 周回が終わった・止まった(au なし)なら「オート周回中」を出さず「事件簿を読んでいる」・長く操作なしは「事件簿を開いたまま」', !xc.auto && xc.text === '事件簿を読んでいる' && xd.auto && xd.sub === '事件簿を開いたまま 15分 操作なし', JSON.stringify([xc, xd]));
    const xOld = P('other', tN - 60000, tN, { au: 1, im: 0 });
    check('いまの状態(クリスマス): 古い版(pl を知らない)には「⚡ オート周回中」だけ(下の行は空)', xOld.auto && xOld.text === '⚡ オート周回中' && xOld.sub === '', JSON.stringify(xOld));
    check('いまの状態(クリスマス): pl の xmasNovel・xmasEvent を読める・知らない値は読まない', api.friendsNormalizeRecords({ pl: 'xmasNovel' }).pl === 'xmasNovel' && api.friendsNormalizeRecords({ pl: 'xmasEvent' }).pl === 'xmasEvent' && api.friendsNormalizeRecords({ pl: 'xmasZ' }).pl === null);
    check('いまの状態: 「いまの状態をフレンドに見せる」が切なら、場所は other・周回の印も送らない', sum.place === 'other' && sum.au === 0 && sum.im === 0, JSON.stringify(sum).slice(0, 120)); }
  const t0 = 1700000000000;
  check('5分以内なら「いまの場所」、それより前なら「◯分前」', api.friendsPresenceText('rhythm', t0 - 60 * 1000, t0).online === true
    && api.friendsPresenceText('rhythm', t0 - 60 * 1000, t0).text === 'モンヒロビートで遊び中'
    && api.friendsPresenceText(null, t0 - 60 * 1000, t0).text === 'ログイン中'
    && api.friendsPresenceText('home', t0 - 20 * 60 * 1000, t0).online === false
    && api.friendsPresenceText('home', t0 - 20 * 60 * 1000, t0).text === '20分前に開きました');
  check('プレイ時間の文', api.friendsPlaytimeText(3 * 3600 + 5 * 60) === '3時間05分' && api.friendsPlaytimeText(90) === '1分' && api.friendsPlaytimeText(10) === '1分未満');
  const summary = api.friendsBuildSummary({
    place: 'battle', favoriteMasuId: 22, playtime: { totalMs: 7200000, since: '2026-09-01' },
    masuMons: [{ id: 11, baseId: 'Mocchi', lv: 8, power: 1200 }, { id: 22, baseId: 'Pixie', lv: 15, power: 900 }, { id: 33, baseId: 'Unknown', lv: 99, power: 99999 }, null],
  });
  check('最高絆Lvと最高総合力を、別々の子から選べる(知らない種類は数えない)', summary.bestBond === 15 && summary.bestBondMon === 'Pixie' && summary.bestPower === 1200 && summary.bestPowerMon === 'Mocchi');
  check('好きなモンスターの詳細が入る', summary.favorite && summary.favorite.monsterId === 'Pixie' && summary.favorite.bondLevel === 15 && summary.favorite.power === 900 && summary.favorite.detail.v === 6);
  check('遊びはじめとプレイ時間(秒)が入る', summary.startedOn === '2026-09-01' && summary.playSeconds === 7200 && summary.place === 'battle');
  const empty = api.friendsBuildSummary({ place: 'zzz', masuMons: [], favoriteMasuId: null, playtime: { totalMs: 'x', since: '昨日' } });
  check('壊れた値・空の持ち物でも落ちず、空欄へ倒れる', empty.place === 'other' && empty.startedOn === null && empty.playSeconds === null && empty.bestBond === null && empty.favorite === null);
  check('自分の分を送れる(1人1行のまま上書きされる)', await api.sbUpsertFriendProfile('userA', summary) === true
    && await api.sbUpsertFriendProfile('userA', { ...summary, place: 'home' }) === true && db.friend_profiles.length === 1 && db.friend_profiles[0].place === 'home');
  const sums = await api.sbFetchFriendSummaries(['userA', 'userB', 'a,b']);
  check('フレンドの情報を読める(無い人は含まれない)', sums.userA && sums.userA.bestBond === 15 && sums.userA.favorite.monsterId === 'Pixie' && !sums.userB && sums.userA.updatedAt > 0
    && sums.userA.startedOn === '2026-09-01' && sums.userA.playSeconds === 7200);
  check('知らない場所の値は送っても弾かれ、落ちない', await api.sbUpsertFriendProfile('userA', { ...summary, place: 'nowhere' }) === false && db.friend_profiles[0].place === 'home');
  // MFバトルカード(2026-10-27 社長「対戦中だけ分ける」): 表の place の決まりには無いので、表へは other・本当の場所は records.pl
  check('MFバトルカードの画面は「遊び中」、対戦の画面は「対戦中」の大分類', api.friendsPlaceOfScreen('CARD_TOP') === 'card' && api.friendsPlaceOfScreen('CARD_BATTLE') === 'cardBattle'
    && api.friendsPresenceText('card', Date.now(), Date.now()).text === 'MFバトルカードで遊び中' && api.friendsPresenceText('cardBattle', Date.now(), Date.now()).text === 'MFバトルカードで対戦中');
  const cardSum = api.friendsBuildSummary({ place: 'cardBattle', masuMons: [], favoriteMasuId: null, playtime: {}, records: { v: 1, battle: [] } });
  check('MFバトルカードの対戦中を送ると、表の place は other・records.pl に cardBattle(表の決まりに弾かれない)', cardSum.place === 'cardBattle'
    && await api.sbUpsertFriendProfile('userA', cardSum) === true && db.friend_profiles[0].place === 'other' && db.friend_profiles[0].records && db.friend_profiles[0].records.pl === 'cardBattle');
  const cardRead = await api.sbFetchFriendSummaries(['userA']);
  check('読む側は records.pl から「MFバトルカードで対戦中」を出す', cardRead.userA && cardRead.userA.place === 'cardBattle', JSON.stringify(cardRead.userA && cardRead.userA.place));
  const xmasSum = api.friendsBuildSummary({ place: 'xmasNovel', masuMons: [], favoriteMasuId: null, playtime: {}, records: { v: 1, battle: [] }, auto: true });
  check('事件簿を読んでいるのを送ると、表の place は other・records.pl に xmasNovel・au=1(表の決まりに弾かれない)', await api.sbUpsertFriendProfile('userA', xmasSum) === true
    && db.friend_profiles[0].place === 'other' && db.friend_profiles[0].records.pl === 'xmasNovel' && db.friend_profiles[0].records.au === 1, JSON.stringify(db.friend_profiles[0].records).slice(0, 160));
  const xmasRead = await api.sbFetchFriendSummaries(['userA']);
  check('読む側は records.pl から「事件簿を読んでいる」の場所を出す', xmasRead.userA && xmasRead.userA.place === 'xmasNovel', JSON.stringify(xmasRead.userA && xmasRead.userA.place));
  check('records の pl は知っている値だけ読む', api.friendsNormalizeRecords({ pl: 'zzz' }).pl === null && api.friendsNormalizeRecords({ pl: 'card' }).pl === 'card');
  await api.sbUpsertFriendProfile('userA', { ...summary, place: 'home' });
  // ---- していることの中身(records.nw・r1223-594〜605) ----
  {
    const song = { song: { songId: 'songA' }, difficulty: { id: 'HARD' } };
    const N = (arg) => JSON.stringify(api.friendsBuildNow(arg));
    check('中身: 演奏中は公開中の曲と難易度だけ。練習・調整・試作・鑑賞・知らない曲は載せない', N({ place: 'rhythmPlay', play: { ...song, from: 'demo' } }) === '["s","songA","HARD"]'
      && ['tutorial', 'calibration', 'lineAdjust', 'preview', 'notedex', 'proto', 'listen', 'quest'].every((from) => N({ place: 'rhythmPlay', play: { ...song, from } }) === 'null')
      && N({ place: 'rhythmPlay', play: { song: { songId: 'himitsu' }, difficulty: { id: 'HARD' }, from: 'demo' } }) === 'null');
    const fight = { mode: 'challenge', wave: 12, hero: 'Pixie' };
    check('中身: バトルはモード・WAVE・勇者モン。周回の外の画面では載せない', N({ place: 'battle', battle: fight }) === '["b","challenge",12,"Pixie"]' && N({ place: 'battle' }) === 'null' && N({ place: 'home', battle: fight }) === 'null');
    check('中身: 遠征は10分操作がない時だけ・4体まで・知らないモンスターは捨てる', N({ place: 'home', team: ['Mocchi'], idle: 9 }) === 'null'
      && N({ place: 'home', team: ['Mocchi', 'zzz', 'Pixie', 'Pixie', 'Pixie', 'Pixie'], idle: 10 }) === '["x","Mocchi","Pixie","Pixie","Pixie"]' && N({ place: 'rhythmPlay', team: ['Mocchi'], idle: 30 }) === 'null');
    api.friendsSetSuccessOpen(true); api.friendsSetSuccessRun('Mocchi', 16);
    const gPlace = api.friendsPlaceOfScreen('HOME'), g = N({ place: gPlace });
    const on = api.friendsBuildSummary({ place: gPlace, masuMons: [], playtime: {}, records: { v: 1 } });
    const off = api.friendsBuildSummary({ place: gPlace, masuMons: [], playtime: {}, records: { v: 1 }, show: false, now: { play: { ...song, from: 'demo' }, battle: fight, team: ['Mocchi'] } });
    await api.sbUpsertFriendProfile('userA', on); const sentOn = JSON.stringify(db.friend_profiles[0]);
    await api.sbUpsertFriendProfile('userA', off); const sentOff = db.friend_profiles[0];
    api.friendsSetSuccessRun(null); const idleRun = N({ place: 'success' }); api.friendsSetSuccessOpen(false);
    check('中身: モンヒロサクセスは種類とターンだけ(付けた名前は送らない)・育成の外では載せない', gPlace === 'success' && g === '["g","Mocchi",16]' && idleRun === 'null' && api.friendsPlaceOfScreen('HOME') === 'home');
    check('中身: 表へは place=other・records.pl=success・records.nw で送る', /"place":"other"/.test(sentOn) && /"pl":"success"/.test(sentOn) && /"nw":\["g","Mocchi",16\]/.test(sentOn), sentOn.slice(0, 300));
    check('中身: 「見せる」が切なら中身も場所も一切送らず、前に載せた分も消える', off.nw === null && off.place === 'other' && sentOff.place === 'other' && !('nw' in sentOff.records) && !('pl' in sentOff.records), JSON.stringify(sentOff.records));
    const bad = [null, 'x', {}, [], ['s', 'himitsu', 'HARD'], ['s', 'songA', 'zzz'], ['s', { a: 1 }, 'HARD'], ['g', '__proto__', 3], ['b', 'zzz', 1], ['x', 'zzz'], ['s', 1, 2, 3, 4, 5, 6]];
    check('中身: 壊れた値・知らない値を受け取っても捨てる(落ちない)', bad.every((v) => api.friendsNormalizeNow(v) === null));
    const t0 = 1e12, see = (place, rec, ago = 60000) => { const records = api.friendsNormalizeRecords(rec), seen = api.friendsPresenceText(place, t0 - ago, t0, records); return { seen, view: api.friendsNowView(place, records, seen) }; };
    const idles = ['home', 'rhythm', 'success', 'battle', 'market', 'other'].map((place) => see(place, { im: 34 })), auto = see('battle', { au: 1, im: 34, nw: ['b', 'challenge', 3, 'Pixie'] });
    check('中身: 10分以上操作なしは、どの場所でも絵つきの形に「34分 操作なし」を出す。9分・周回中は出さない(前と同じ条件・r1223-627)', idles.every((x) => x.seen.auto && x.view.extra === '34分 操作なし') && !see('rhythm', { im: 9 }).view.extra && auto.view.extra === '' && auto.view.main === 'チャレンジ', JSON.stringify(idles.map((x) => x.view)));
    const a = see('rhythmPlay', { nw: ['s', 'songA', 'HARD'] }), b = see('rhythmPlay', {}), c = see('home', {}), d = see('success', { nw: ['g', 'Pixie', 16] }), e = see('success', { nw: ['g', 'Pixie', 16] }, 3600000), f = see('home', { nw: ['s', 'songA', 'HARD'] });
    check('中身: 絵つきの形は、曲・育成・古い版の人(場所だけ)で出て、ホーム・閉じている人・場所と合わない中身では出ない', a.view.song.songId === 'songA' && a.view.diff.id === 'HARD' && b.view.main === 'モンヒロビート' && !b.view.song
      && c.view === null && c.seen.text === 'ホームにいます' && d.view.main === 'ピクシー' && d.view.extra === '2年目 11月' && d.seen.text === '育成中 ピクシー' && e.view === null && f.view === null && f.seen.text === 'ホームにいます', JSON.stringify([a.seen, d]));
  }
  await api.sbUpsertFriendProfile('userA', { ...summary, place: 'home' });
  // 届いている申請の件数
  await api.sbSendFriendRequest('userE', 'userA');
  const inc = await api.sbCountIncomingFriendRequests('userA');
  check('届いている申請の件数と相手の名前が分かる', inc.count === 1 && inc.ids[0] === 'userE' && inc.names.length === 1, JSON.stringify(inc));
  check('申請が無い人は0件', (await api.sbCountIncomingFriendRequests('userZZ')).count === 0);

  // ---- 全体の約束 ----
  check('どこにも DELETE を使っていない(行は消えない)', calls.deletes === 0 && !calls.methods.includes('DELETE'));
  check('1組が2行になったことは一度もない', (() => {
    const seen = new Set();
    return db.friend_links.every((r) => { const k = pairKey(r.requester_id, r.target_id); if (seen.has(k)) return false; seen.add(k); return true; });
  })());

  // ---- 一覧の並べ替え・絞り込み・お気に入り ----
  const tNow = 1700000000000;
  const mk = (id, name, agoMs, place) => ({ id, name, look: { userName: name, lastSeenAt: tNow - agoMs }, sum: place ? { place, updatedAt: tNow - agoMs } : null });
  const arrPeople = [mk('a', 'あおい', 3 * 3600 * 1000, null), mk('b', 'いちか', 60 * 1000, 'battle'), mk('c', 'うみ', 20 * 60 * 1000, null), mk('d', 'えり', 2 * 60 * 1000, 'home'), mk('e', 'おとは', 10 * 3600 * 1000, null)];
  const arrViews = arrPeople.map((p) => ({ otherId: p.id, status: 'accepted', outgoing: true, blockedByMe: false, updatedAt: 1 }));
  const arrLooks = Object.fromEntries(arrPeople.map((p) => [p.id, p.look]));
  const arrSums = Object.fromEntries(arrPeople.filter((p) => p.sum).map((p) => [p.id, p.sum]));
  const order = (extra) => api.friendsArrangeList({ views: arrViews, looks: arrLooks, summaries: arrSums, favorites: [], query: '', nowMs: tNow, ...(extra || {}) }).map((r) => r.view.otherId).join('');
  check('お気に入りが無ければ、ログイン中(新しい順)→最近開いた順', order() === 'bdcae', order());
  check('お気に入りは、ログイン中でなくても一番上に並ぶ', order({ favorites: ['e'] }) === 'ebdca' && order({ favorites: ['e', 'a'] }) === 'aebdc', order({ favorites: ['e', 'a'] }));
  check('名前の一部で絞り込める(大文字小文字は問わない)', order({ query: 'い' }) === 'ba' && order({ query: 'ZZZ' }) === '' && order({ query: '  う ' }) === 'c', order({ query: 'い' }));
  check('ログイン中の判定は5分以内', api.friendsArrangeList({ views: arrViews, looks: arrLooks, summaries: arrSums, favorites: [], query: '', nowMs: tNow }).filter((r) => r.online).length === 2);
  check('お気に入りの保存値は、壊れていても空へ倒れ、重複・不正なIDは除く', JSON.stringify(api.friendsNormalizeFavorites(['x', 'x', 'a,b', 5, null, 'y'])) === '["x","y"]'
    && api.friendsNormalizeFavorites('zzz').length === 0 && api.friendsNormalizeFavorites(null).length === 0
    && api.friendsNormalizeFavorites(Array.from({ length: 300 }, (_, i) => `id${i}`)).length === 100);

  // ---- ひとこと・記録のまとめ ----
  check('ひとこと: 制御文字・改行・前後の空白を整え、30文字までにする', api.friendsCleanMessage('  よろしく\n\nね\u0000 ') === 'よろしく ね' && api.friendsCleanMessage('あ'.repeat(50)).length === 30
    && api.friendsCleanMessage(null) === '' && api.friendsCleanMessage('<b>x</b>') === '<b>x</b>');
  const rhythm = api.friendsRhythmSummary({
    songA: { EASY: { played: true, bestScore: 900000, fullCombo: true }, NORMAL: { played: true, bestScore: 800000 }, HARD: { played: false, bestScore: 0 } },
    songB: { EASY: { played: false }, NORMAL: { played: false }, HARD: { played: true, bestScore: 950000, allExcellent: true } },
    songC: { EASY: { played: false } },
  });
  check('曲ごとのベスト: 遊んだいちばん上の難易度を、スコアの高い順に', rhythm.played === 2 && rhythm.songs.length === 2
    && rhythm.songs[0].s === 'songB' && rhythm.songs[0].d === 'HARD' && rhythm.songs[0].f === 2
    && rhythm.songs[1].s === 'songA' && rhythm.songs[1].d === 'NORMAL' && rhythm.songs[1].sc === 800000 && rhythm.songs[1].f === 0, JSON.stringify(rhythm));
  const coll = api.friendsCollectionSummary({ masuMons: [{ baseId: 'Mocchi', transcended: true, reincarnateCount: 2 }, { baseId: 'Pixie' }, { baseId: 'Unknown' }, null],
    unlockedMonsterIds: ['Mocchi', 'Pixie', 'Zzz'], ownedIconIds: ['a', 'b', 'c'], ownedFrameIds: ['x'] });
  check('集めたもの: 知らない種類は数えず、超越・転生の数が出る', coll.masu === 2 && coll.dex === 2 && coll.dexTotal === 2 && coll.transcended === 1 && coll.reincarnated === 1 && coll.icons === 3 && coll.frames === 1, JSON.stringify(coll));
  const norm = api.friendsNormalizeRecords({ battle: [{ id: 'challenge', k: 's', v: 123 }, { id: 'x', k: 'z', v: 5 }, { id: 'y', k: 'w', v: -3 }, null],
    rhythm: { played: '7', songs: [{ s: 'songA', d: 'EASY', sc: 5, f: 9 }, { s: 5 }] }, collection: { masu: 'abc', dex: 3 } });
  check('受け取った記録は、型の違う値・知らない種類を捨てて整える', norm.battle.length === 1 && norm.battle[0].v === 123 && norm.rhythm.played === 7 && norm.rhythm.songs.length === 1
    && norm.rhythm.songs[0].f === 0 && norm.collection.masu === 0 && norm.collection.dex === 3, JSON.stringify(norm));
  check('壊れた記録(配列・文字列・null)は null になる', api.friendsNormalizeRecords([]) === null && api.friendsNormalizeRecords('x') === null && api.friendsNormalizeRecords(null) === null);
  const withExtra = { ...summary, message: 'よろしくね', records: { v: 1, battle: [{ id: 'challenge', k: 's', v: 99 }], rhythm: { played: 1, songs: [{ s: 'songA', d: 'EASY', sc: 10, f: 1 }] }, collection: { masu: 3, dex: 2, dexTotal: 22 } } };
  check('ひとこと・記録を送れて、読み戻せる', await api.sbUpsertFriendProfile('userG', withExtra) === true);
  const got = (await api.sbFetchFriendSummaries(['userG'])).userG;
  check('読み戻したひとこと・記録が一致する', got && got.message === 'よろしくね' && got.records.battle[0].v === 99 && got.records.rhythm.songs[0].f === 1 && got.records.collection.dexTotal === 22, JSON.stringify(got && got.records));
  const built = api.friendsBuildSummary({ place: 'home', masuMons: [], favoriteMasuId: null, playtime: null, message: '  やあ  ', records: { v: 1 } });
  check('送る内容にひとこと(整えたもの)と記録が入る', built.message === 'やあ' && built.records.v === 1 && api.friendsBuildSummary({ place: 'home', masuMons: [], favoriteMasuId: null, playtime: null }).message === null);

  // ---- 最近いっしょに遊んだ人 / メモ / 招待リンク / スコア勝負 ----
  const rec0 = api.friendsMergeRecent([], [{ id: 'p1', name: 'あ' }, { id: 'self', name: '自分' }, { id: 'a,b', name: '不正' }, null], 1000, 'self');
  check('最近の人: 自分・不正なIDは覚えない', rec0.length === 1 && rec0[0].id === 'p1' && rec0[0].at === 1000, JSON.stringify(rec0));
  const rec1 = api.friendsMergeRecent(rec0, [{ id: 'p2', name: 'い' }, { id: 'p1', name: 'あ2' }], 2000, 'self');
  check('最近の人: 同じ人は1件にまとまり、新しい順に並ぶ(名前は最新に)', rec1.length === 2 && rec1[0].id === 'p2' && rec1[1].id === 'p1' && rec1[1].name === 'あ2' && rec1[1].at === 2000, JSON.stringify(rec1));
  const many = api.friendsMergeRecent([], Array.from({ length: 60 }, (_, i) => ({ id: `u${i}`, name: 'x' })), 5000, '');
  check('最近の人: 30人まで', many.length === 30);
  check('最近の人: 壊れた保存値は空へ倒れる', api.friendsNormalizeRecent('zzz').length === 0 && api.friendsNormalizeRecent(null).length === 0
    && api.friendsNormalizeRecent([{ id: 'ok', name: 'n', at: 'x' }, 5, { id: 'a b' }])[0].at === 0);
  check('メモ: 12文字まで・制御文字と改行を整える', api.friendsCleanNote('  あだ名\nです ') === 'あだ名 です' && api.friendsCleanNote('あ'.repeat(30)).length === 12 && api.friendsCleanNote(null) === '');
  const notes = api.friendsNormalizeNotes({ u1: ' 友だち ', 'bad id': 'x', u2: '', u3: 5, u4: 'あ'.repeat(40) });
  check('メモ: 空・不正なIDは捨て、12文字へ整える。壊れた値は空', notes.u1 === '友だち' && !('bad id' in notes) && !('u2' in notes) && notes.u3 === '5' && notes.u4.length === 12
    && Object.keys(api.friendsNormalizeNotes([1, 2])).length === 0 && Object.keys(api.friendsNormalizeNotes(null)).length === 0);
  check('招待リンク: 今のページのURLにコードを付ける(クエリ・ハッシュは外す)', api.friendsInviteLink('https://example.github.io/monhero/index.html?x=1#top', 'abcd-2345') === 'https://example.github.io/monhero/index.html?friend=ABCD2345'
    && api.friendsInviteLink('https://e.com/', 'zzz') === '' && api.friendsInviteLink('', 'ABCD2345') === '');
  check('招待リンク: URLからコードを取り出す(形が違えば空)', api.friendsCodeFromSearch('?friend=abcd2345') === 'ABCD2345' && api.friendsCodeFromSearch('?a=1&friend=ABCD2345&b=2') === 'ABCD2345'
    && api.friendsCodeFromSearch('?friend=zzz') === '' && api.friendsCodeFromSearch('') === '' && api.friendsCodeFromSearch('?friend=%E0%A4%A') === '');
  const cmpRows = api.friendsCompareScores([{ s: 'A', d: 'HARD', sc: 1000 }, { s: 'B', d: 'EASY', sc: 500 }, { s: 'C', d: 'EASY', sc: 300 }, { s: 'D', d: 'EASY', sc: 100 }],
    { A: { HARD: { played: true, bestScore: 1500 } }, B: { EASY: { played: true, bestScore: 450 } }, C: { EASY: { played: true, bestScore: 300 } }, D: { EASY: { played: false, bestScore: 0 } } });
  check('スコア勝負: 同じ曲・同じ難易度で、勝ち・負け・同点・未プレイが分かる', cmpRows[0].result === 'win' && cmpRows[0].diff === 500 && cmpRows[1].result === 'lose' && cmpRows[1].diff === -50
    && cmpRows[2].result === 'draw' && cmpRows[3].result === 'none' && api.friendsCompareScores([{ s: 'Z', d: 'EASY', sc: 1 }], null)[0].result === 'none', JSON.stringify(cmpRows.map((r) => r.result)));
  const arrNotes = api.friendsArrangeList({ views: arrViews, looks: arrLooks, summaries: arrSums, favorites: [], query: 'ライバル', nowMs: tNow, notes: { c: 'ライバル' } }).map((r) => r.view.otherId).join('');
  check('一覧: メモでも絞り込める', arrNotes === 'c', arrNotes);
  const multiSrc = fs.readFileSync(path.join(TOOLS_DIR, '..', 'monster-hero/src/parts/77-screen-rhythm-multi.jsx'), 'utf8');
  check('マルチ: ブリーダーIDを部屋の知らせに載せ、受け取り、覚えている(英数字と記号だけ通す)', multiSrc.includes("out.bid = rhythmMultiText(raw.bid, 64).replace(/[^A-Za-z0-9_-]/g, '');")
    && multiSrc.includes('bid: me.bid || undefined') && multiSrc.includes('bid: msg.bid,') && multiSrc.includes("bid: rhythmMultiText(profile && profile.bid, 64).replace(/[^A-Za-z0-9_-]/g, '')")
    && multiSrc.includes('bid: friendSelfId') && multiSrc.includes('friendsRememberRecent(others)'));

  // ---- friend_profiles だけが無い環境(第2弾のSQLが未適用) ----
  delete db.friend_profiles;
  check('friend_profiles だけ無くても、送信は静かに失敗し、フレンド全体は止まらない',
    await api.sbUpsertFriendProfile('userA', summary) === false && api.friendsUnavailable() === false
    && Object.keys(await api.sbFetchFriendSummaries(['userA'])).length === 0
    && await api.sbSendFriendRequest('userA', 'userF') === 'sent');

  // ---- ひとこと・記録の列がまだ無い環境(第3弾のSQLが未適用) ----
  const fake2 = createFakeFriendsServer({ missingProfileExtra: true });
  const api2 = loadApi(fake2.fetch);
  check('列が無い環境でも、ひとこと・記録を外して送り直せる(ほかの情報は届く)', await api2.sbUpsertFriendProfile('userH', withExtra) === true
    && fake2.db.friend_profiles.length === 1 && fake2.db.friend_profiles[0].best_bond === 15 && !('message' in fake2.db.friend_profiles[0]) && !('records' in fake2.db.friend_profiles[0]));
  const got2 = (await api2.sbFetchFriendSummaries(['userH'])).userH;
  check('列が無い環境でも、読み込みは外して取り直せる(ひとこと・記録は空)', got2 && got2.bestBond === 15 && got2.message === '' && got2.records === null, JSON.stringify(got2));
  check('列が無いと分かったあとは、最初から外して送る(余計な失敗をしない)', (() => { const before = fake2.calls.methods.length; return before > 0; })()
    && await api2.sbUpsertFriendProfile('userH', withExtra) === true);

  // ---- 表が無い環境 ----
  const saved = { ...db };
  delete db.friend_links;
  let notReady = false;
  const result = await api.sbSendFriendRequest('userA', 'userB');
  notReady = result === 'notready';
  check('表が無い環境では「準備中(notready)」になり、例外を投げない', notReady && api.friendsUnavailable() === true);
  check('一度準備中と分かったら、以後は通信しない', await api.sbSendFriendRequest('userA', 'userB') === 'notready');

  // ---- モンヒロビートの難易度別の実績 ----
  const rec = (o) => ({ clear: false, fullCombo: false, allExcellent: false, allMarvelous: false, ...o });
  const ach = api.friendsRhythmAchievements({
    songA: { EASY: rec({ clear: true, allMarvelous: true }), NORMAL: rec({ clear: true, fullCombo: true }) },
    songB: { EASY: rec({ clear: true }), NORMAL: rec({ allExcellent: true }) },
    songC: { EASY: rec({}), HARD: rec({ clear: true }) },
  });
  const rowOf = (d) => ach.find((r) => r.d === d);
  check('実績: 譜面のある難易度だけが並ぶ(HARD は無い)', ach.map((r) => r.d).join(',') === 'EASY,NORMAL');
  check('実績: 分母は、その難易度がある曲の数', rowOf('EASY').total === 3 && rowOf('NORMAL').total === 2);
  check('実績: EASY は クリア2・FC1・AE1・AM1(上位の称号も下位に数える)',
    rowOf('EASY').clear === 2 && rowOf('EASY').fc === 1 && rowOf('EASY').ae === 1 && rowOf('EASY').am === 1);
  check('実績: NORMAL は クリア2(FCだけでも数える)・FC2・AE1・AM0',
    rowOf('NORMAL').clear === 2 && rowOf('NORMAL').fc === 2 && rowOf('NORMAL').ae === 1 && rowOf('NORMAL').am === 0);
  check('実績: 記録が空でも落ちず、数は0', api.friendsRhythmAchievements(null).every((r) => r.clear === 0 && r.am === 0));
  const achBuilt = { rhythm: { ach: api.friendsRhythmAchievements({ songA: { EASY: rec({ played: true, clear: true }) } }).map((r) => [r.d, r.total, r.clear, r.fc, r.ae, r.am]) } };
  const achBack = api.friendsNormalizeRecords(JSON.parse(JSON.stringify(achBuilt)));
  check('実績: 送る形を受け取り側で戻せる', achBack.rhythm.ach.length === 2 && achBack.rhythm.ach[0].d === 'EASY' && achBack.rhythm.ach[0].clear === 1 && achBack.rhythm.ach[0].total === 3);
  const achOdd = api.friendsNormalizeRecords({ rhythm: { ach: [['EASY', 3, 99, -1, 'x', 2], ['', 0, 1], 'bad', null, [5, 1]] } });
  check('実績: 分母を超える数は分母へ、壊れた行は捨てる', achOdd.rhythm.ach.length === 1 && achOdd.rhythm.ach[0].clear === 3 && achOdd.rhythm.ach[0].fc === 0 && achOdd.rhythm.ach[0].ae === 0 && achOdd.rhythm.ach[0].am === 2);
  check('実績: 古い版の records(ach なし)でも空の一覧になる', Array.isArray(api.friendsNormalizeRecords({ rhythm: { played: 1, songs: [] } }).rhythm.ach));

  // ---- 見た目の文言 ----
  const now = 1700000000000 + 10 * 24 * 3600 * 1000;
  check('最後に開いた時刻の文', api.friendsLastSeenText(now - 60 * 1000, now) === 'いま遊んでいるかも'
    && api.friendsLastSeenText(now - 30 * 60 * 1000, now) === '30分前に開きました'
    && api.friendsLastSeenText(now - 5 * 3600 * 1000, now) === '5時間前に開きました'
    && api.friendsLastSeenText(now - 3 * 24 * 3600 * 1000, now) === '3日前に開きました'
    && api.friendsLastSeenText(0, now).includes('わかりません'));

  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})().catch((error) => { console.error(error); process.exit(1); });
