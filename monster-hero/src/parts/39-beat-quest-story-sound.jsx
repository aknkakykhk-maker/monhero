// ビートクエスト第1・2章の「どこで何が鳴るか」(社長 r1226-215・243・274〜277)。
//   音を奪われた国の話なので、話の始まりは環境音だけ。ボスに勝つと、その土地の曲が戻る。戻った曲は、勝った後のお話と、地図でその場所を選んだ時に鳴る。
//   読む物語・選ぶ場面では、声ありの曲を使わない(見張り: tools/mode/beat-quest-story-sound-check.js)。
//   台本(data/assistants.js)の行は触らない。話の番号・背景・文の頭で決めるので、行を足しても順を変えても付いてくる。
//   第3章から先は今までの決め方(data/assistants.js の BEAT_QUEST_STORY_MOOD)のまま。中の曲だけ声なしに替えてある
const BEAT_QUEST_HUSH = '__silence_bgm__';
// 場所の音(背景 → 14-audio.jsx の NV_AMB_LAYERS の名前)。無い背景は空気の音だけ。草原(bq_field_gate)は「風に、音がない」ので空気だけ
const BEAT_QUEST_PLACE_AMB = Object.freeze({
  bq2_fog_bridge: 'bqWind', bq2_lighthouse_day: 'bqGale', bq2_harbor_inn: 'bqInn', bq2_library: 'bqRoom',
  bq2_pier: 'bqWind', bq2_breakwater_dawn: 'bqGale', bq2_inn_room_night: 'bqNight', bq2_lighthouse_night: 'bqWind',
  bq2_undersea_passage: 'bqCave', bq2_undersea_hall: 'bqLow', bq2_harbor_clear: 'bqWind',
  bq_room: 'bqRoom', bq_castle_hall: 'bqRoom', bq_town_shop: 'bqRoom', bq0_mua_room: 'bqRoom', bq_castle_cellar: 'bqCellar', bq_inn_room: 'bqInn',
  bq_village_day: 'bqWind', bq_wheat_maze: 'bqWind', bq_windmill_hill: 'bqGale', bq_watchtower: 'bqGale', bq_whisper_cave: 'bqCave', bq_village_night: 'bqNight', bq_great_rock: 'bqLow',
});
const BEAT_QUEST_AIR = 'bqAir'; // 音を全部消す所にも、ごく小さい空気の音を残す(故障に聞こえないように)
// 話ごとの、戻る曲(back)と、勝った行で鳴る1回の音(win)。行の決め rows … [文の頭か一部, { bgm・amb・cue }]。
//   曲は打楽器の少ない物から順に。「村の太鼓は鳴らない」と何度も書いてあるので、打楽器の多い曲は第10話で初めて出す
const BEAT_QUEST_STORY_SOUND = Object.freeze({
  1: { at: 'bq_room', back: 'original_profile', rows: [
    ['シャンデリアが大きく振れたのに', { amb: BEAT_QUEST_AIR }],
    ['城の門の外に、色の抜けた草原が', { bgm: BEAT_QUEST_HUSH }], // 門の外の草原は、まだ音が無い
    ['鳴らないのに、指先がびりびり', { bgm: BEAT_QUEST_HUSH }],
  ] },
  2: { at: 'bq_field_gate', back: 'original_home_2', win: 'joinGrass' },
  3: { at: 'bq_village_day', back: 'monsuc_menu', win: 'joinClap' },
  4: { at: 'bq_windmill_hill', back: 'original_prep', rows: [['風車が、正しく回りはじめる', { cue: 'bqMill' }]] },
  5: { at: 'bq_wheat_maze', back: 'monsuc_rest', win: 'bqStick', rows: [['3回目。同じかかしが', { amb: BEAT_QUEST_AIR }]] },
  6: { at: 'bq_village_day', back: 'melo_erfolg_piano', rows: [['装置が勝手に動きだし', { cue: 'bqPots' }], ['記録帳をそっと受け取った', { cue: 'cloth' }]] },
  7: { at: 'bq_whisper_cave', back: 'original_home', win: 'bqTaiko', rows: [['ドン……ドン……と、かすかな音', { cue: 'bqTaikoFar' }]] },
  8: { at: 'bq_watchtower', back: 'monsuc_training', rows: [['ドン……ドン……と、低い音', { cue: 'bqTaikoFar' }]] },
  9: { at: 'bq_village_night', back: 'original_result', win: 'bqApplause' },
  10: { at: 'bq_great_rock', back: 'original_market', rows: [
    ['ドン……ドドン……と太鼓の音がもれる', { cue: 'bqTaikoFar' }],
    ['お腹から、ドン、ドドン、ドン！', { bgm: BEAT_QUEST_HUSH, amb: BEAT_QUEST_AIR, cue: 'bqTaiko' }], // 太鼓 → 曲 の順。大太鼓が鳴ってから、祭りの曲
    ['村の大太鼓が、ひとりでに', { bgm: BEAT_QUEST_HUSH, amb: BEAT_QUEST_AIR, cue: 'bqTaiko' }],
    ['収穫祭じゃ！', { bgm: 'back' }],
    ['低い鼻歌が一瞬だけ聞こえた', { bgm: BEAT_QUEST_HUSH, amb: BEAT_QUEST_AIR }],
  ] },
  11: { at: 'bq2_fog_bridge', back: 'original_home_2' },
  12: { at: 'bq2_lighthouse_day', back: 'original_profile' },
  13: { at: 'bq2_harbor_inn', back: 'monsuc_rest' },
  14: { at: 'bq2_library', back: 'monsuc_menu' },
  15: { at: 'bq2_pier', back: 'original_market' },
  16: { at: 'bq2_breakwater_dawn', back: 'original_home' },
  // 窓を開ける音、門の音、泡の音はそれぞれ聞かせてから曲を戻す。
  17: { at: 'bq2_lighthouse_night', back: 'melo_erfolg_piano' },
  18: { at: 'bq2_undersea_passage', back: 'close_to_your_heart_alt', rows: [
    ['門の先は、海の底の丸い広間', { bgm: 'back' }],
  ] },
  19: { at: 'bq2_undersea_hall', back: 'original_result' },
  20: { at: 'bq2_undersea_hall', back: 'monsuc_training' },
});
const beatQuestPlaceAmb = (bg) => BEAT_QUEST_PLACE_AMB[bg] || BEAT_QUEST_AIR;
// 1回の音の並びは、毎回同じ物を返す(60-app.jsx が「行の音が替わったか」を物の同じさで見るので、作り直すと鳴り直す)
const BEAT_QUEST_CUE_KEEP = new Map();
const beatQuestCueList = (list) => { const k = list.join(' '); if (!BEAT_QUEST_CUE_KEEP.has(k)) BEAT_QUEST_CUE_KEEP.set(k, Object.freeze([...list])); return BEAT_QUEST_CUE_KEEP.get(k); };
// 跳ねる動きの時刻(ミリ秒)。絵(39-beat-quest-story-act.jsx・39-beat-quest-story-big.jsx)と音の両方が使う
const BEAT_QUEST_HOP_AT = 350, BEAT_QUEST_HOP_STEP = 550; // 会話の横: 1体目が跳ねるまで / 次が跳ねるまで
const BEAT_QUEST_BIG_HOP = 300, BEAT_QUEST_BIG_STEP = 500, BEAT_QUEST_BIG_LAND = 390; // 大きい見せ場: 1体目が跳ねるまで / 次が跳ねるまで / 跳ねてから足が着くまで
// 「とん」を、足が地面に着く時に1回ずつ鳴らす(並べて書いただけでは、全部が同時に鳴る)。名前の後ろに「@遅らせるミリ秒」を付け、60-app.jsx の音の口が読む。大きい見せ場は「@足す dB」も付ける(最初の音量のままだと、戻った土地の曲に埋もれるため)。手拍子と麦の音は、最後の「とん」の後
const beatQuestCueTimed = (l, list) => {
  const big = String(l.big || ''), join = big.startsWith('join'), [at, gap] = big.startsWith('three') ? [BEAT_QUEST_BIG_HOP + BEAT_QUEST_BIG_LAND, BEAT_QUEST_BIG_STEP] : join ? [880, 1580] : typeof l.hop === 'string' ? [BEAT_QUEST_HOP_AT + 400, BEAT_QUEST_HOP_STEP] : [250, 420];
  const up = !big ? '' : typeof Audio_ !== 'undefined' && Audio_.setQuestMix ? '@11' : '@7'; // 曲を大きくする決め(#11235 の setQuestMix)が入ると、曲の方が大きく上がるので、その分も足す(目盛り100どうしで割れない所まで)
  let n = 0; return list.map((c) => (c === 'joinBeat' ? `${c}@${at + gap * n++}${up}` : n && (c === 'joinClap' || c === 'joinGrass') ? `${c}@${at + gap * (n - 1) + (join ? 450 : 0)}${up}` : c));
};
const beatQuestStoryLineKey = (l) => `${l.who || ''}|${l.fxText || ''}|${l.t || ''}`;
// 話 no の行(beatQuestStoryLines が並べ終えた物)へ、曲(bgm)・場所の音(bq0Amb)・1回の音(bq0Se)を付ける。
//   どの行にも付けるので、途中で切り分けて流しても(pre / post など)前の行を見に行かなくてよい
const beatQuestStorySoundOn = (no, which, lines, ep, ch, cast) => {
  const S = BEAT_QUEST_STORY_SOUND[no]; if (!S || !Array.isArray(lines)) return lines;
  // 渡される行は、相棒の名前や出し分けが入った後の物。元の台本の文と、名前を入れた後の文の両方で見比べる(元の文だけだと、通して読み返す時に、名前の入る行で曲の戻りが2行遅れた・2026-12-28 ミハリの気づき)
  const keys = (list) => { const L = (Array.isArray(list) ? list : []).filter(Boolean), said = typeof beatQuestStarterApply === 'function' ? beatQuestStarterApply(L, cast) : []; return new Set([...L, ...said].filter(Boolean).map(beatQuestStoryLineKey)); };
  const endKeys = keys(ep && ep.end), bossKeys = keys(ep && ep.boss), outKeys = keys(ch && ch.out0);
  const joins = lines.some((l) => l && Array.isArray(l.bq0Se) && l.bq0Se.some((c) => /^join/.test(c))); // 仲間になる流れの音がある台本では、勝った行の音は鳴らさない(同じ音が2回になる)
  let won = which === 'end', first = won, heart = false, bg = S.at, back = true, memory = false;
  return lines.map((l) => {
    if (!l) return l;
    const key = beatQuestStoryLineKey(l);
    if (typeof l.bg === 'string' && l.bg !== 'none') { bg = l.bg; if (memory && !l.memory) { memory = false; back = true; } }
    if (ch?.chapter !== 2 && !won && !endKeys.has(key) && outKeys.has(key) && !l.bandBig && !/^bq_/.test(bg)) return l; // ゲームの外(広場)は、今までの曲
    if (!won && endKeys.has(key)) { won = first = true; }
    const cue = Array.isArray(l.bq0Se) ? [...l.bq0Se] : [];
    let bgm = BEAT_QUEST_HUSH, amb = l.bandBig ? BEAT_QUEST_AIR : beatQuestPlaceAmb(bg);
    if (won) {
      // 台本が「ここは無音」「ここで曲」と書いている行は、その通りに。曲は必ずこの土地の曲にする
      if (l.bgm === BEAT_QUEST_HUSH) back = false; else if (typeof l.bgm === 'string' && !first) back = true;
      if (l.memory) { memory = true; back = false; }
      if (first) { first = false; if (S.win && !joins) cue.push(S.win); }
    } else if (bossKeys.has(key) && !heart) { heart = true; cue.push('bqHeart'); }
    for (const [head, r] of S.rows || []) if (`${l.fxText || ''}${l.t || ''}`.includes(head)) {
      if (r.bgm) back = r.bgm === 'back';
      if (r.amb) amb = r.amb;
      if (r.cue) cue.push(r.cue);
    }
    if (won && back) { bgm = S.back; amb = 'none'; }
    return { ...l, bgm, bq0Amb: amb, ...(cue.length ? { bq0Se: beatQuestCueList(beatQuestCueTimed(l, cue)) } : {}) };
  });
};
// 地図: 選んでいる場所(話)の音。クリアした場所は戻った曲、まだの場所は環境音。ほかの章・修行の場は、いつもの地図の曲
let beatQuestMapSpot = null; // { no, won }
const beatQuestSetMapSpot = (no, won) => {
  const next = BEAT_QUEST_STORY_SOUND[no] ? { no, won: !!won } : null;
  if ((beatQuestMapSpot && beatQuestMapSpot.no) === (next && next.no) && (beatQuestMapSpot && beatQuestMapSpot.won) === (next && next.won)) return;
  beatQuestMapSpot = next; beatQuestBgmTell();
};
// 勝って戻った土地の曲は、お話の間に開く「名前と色」の窓のあいだも続ける(窓はお話の外なので、放っておくと地図の環境音へ戻り、戻ったばかりの曲がまた消える)
let beatQuestLookSong = null;
const beatQuestLookSongKeep = (opts) => {
  const now = opts && typeof opts.onDone === 'function' && typeof Audio_ !== 'undefined' ? beatQuestLookSong || Audio_.currentBgmKey() : null; // onDone … お話の続きがある窓だけ
  const next = Object.values(BEAT_QUEST_STORY_SOUND).some((x) => x.back === now) ? now : null;
  if (next !== beatQuestLookSong) { beatQuestLookSong = next; beatQuestBgmTell(); }
};
// 技を選ぶ間の戦いの曲は、演奏の曲と同じ大きさ(2026-12-28 社長 r1226-324)。数字は音源の大きさをそろえる dB。
//   戦いの曲は演奏のたびに頭から流れ直すので、曲全体(-14 LUFS)ではなく、技を選ぶ間に聞こえる所(頭の2.5〜17.5秒: -15.0・-14.4・-15.2)を、演奏で流れる273か所の真ん中(-13.9)に合わせる。
//   ムーの曲は頭が -21.0・いちばん大きい所の山が -6.0 と差が大きく、目盛り100で割れない +5.0 まで(頭は 2dB ほど小さいまま・30〜70秒の所で同じ大きさ)
//   技が当たる場面・合体技の見返しは、小さくする(下の BEAT_QUEST_MIX。同じ大きさにすると、当たる音が曲に埋もれる)。技を選ぶ画面に戻ったら、なめらかに上げる。
//   ビートクエストの外の「ボステーマ」も前のまま。見張り: tools/mode/beat-quest-battle-loud-check.js
const BEAT_QUEST_BGM_EVEN = Object.freeze({ melo_first_clash: 1.1, melo_titans_march: 0.5, melo_fatebreaker: 1.3, original_boss: 5.0 });
// ビートクエストの間の、効果音と曲の大きさ(2026-12-28 社長 r1226-341「技の音も曲も、両方とも上げる」)。式は 14-audio.jsx の questMix。入れるのは 60-app.jsx(ビートクエストの画面と、そのお話を読む間だけ)。
//   技の当たり・敵の攻撃・守り・EX・合体技・演出・戦利品・お話の1回の音は、全部 効果音の口を通るので、同じだけ上がる。技ごとの大きさのそろえ(BEAT_QUEST_BOUT_TRIM)は、口が 1.0 の時に波の山が 1.0 になる数。
//   se 0.75 + 技が当たる間の戦いの曲(-8dB ＋ 音源のそろえ)を足しても、目盛り100どうしで 1.0 を超えない(音割れなし)。見張り: tools/mode/beat-quest-battle-loud-check.js
const BEAT_QUEST_MIX = Object.freeze({ se: 0.75, bgm: 0.65, songs: Object.freeze(Object.fromEntries(Object.entries(BEAT_QUEST_BGM_EVEN).map(([id, db]) => [id, db - 8]))) });
// 入口(ビートクエストの最初の画面)・クエストの画面・装備の間は、曲だけ控えめに(2026-12-28 社長 r1226-351「中くらいの大きさ」)。外の画面の曲(最初の設定で -58dB)と、地図・お話の曲(-24dB)の真ん中あたり。
//   入る時は 1.5秒かけて大きくする。地図・お話・戦いへ進むと、上の決めへ替わる(選ぶのは 60-app.jsx)
const BEAT_QUEST_MIX_GATE = Object.freeze({ ...BEAT_QUEST_MIX, songs: Object.freeze({ ...BEAT_QUEST_MIX.songs, [BEAT_QUEST_BGM.home]: -12, [BEAT_QUEST_BGM.gear]: -12 }), rise: 1.5 });
let beatQuestChoosing = false, beatQuestSongVolume = 100; // 後ろは「モンヒロビートの曲」の目盛り(60-app.jsx が入れる・r1226-335)
const beatQuestBgmEvenApply = () => { if (typeof Audio_ !== 'undefined' && Audio_ && Audio_.setBgmEven) { const on = beatQuestChoosing && !beatQuestViewScene; Audio_.setBgmEven(on ? BEAT_QUEST_BGM_EVEN : null, on ? 0.8 : 0.4, beatQuestSongVolume); } };
const beatQuestSetSongVolume = (pct) => { beatQuestSongVolume = Number.isFinite(pct) ? pct : 100; beatQuestBgmEvenApply(); };
const beatQuestSetChoosing = (on) => { beatQuestChoosing = !!on; beatQuestBgmEvenApply(); };
// 見返す場面(合体技の「見る」)のあいだだけ、戦いの曲へ替える。null で元へ戻る
let beatQuestViewScene = null;
const beatQuestSetViewScene = (scene) => { if (beatQuestViewScene === (scene || null)) return; beatQuestViewScene = scene || null; beatQuestBgmEvenApply(); beatQuestBgmTell(); };
// 合体技を見返す時の曲。3体の技はボスの曲、2体は手下の曲、当てない技(守り・支え)は中ボスの曲
const beatQuestComboBgmScene = (c) => (!c.parts.some((p) => p[0] === 'hit') ? 'mid' : c.sps.length >= 3 ? 'boss' : 'minion');
const beatQuestMapBgm = () => (beatQuestMapSpot ? (beatQuestMapSpot.won ? BEAT_QUEST_STORY_SOUND[beatQuestMapSpot.no].back : BEAT_QUEST_HUSH) : null);
// いまの画面(お話の外)の環境音。地図の、まだ音の戻っていない場所だけ
const beatQuestSceneAmb = () => (beatQuestBgmKey() === BEAT_QUEST_HUSH && beatQuestMapSpot ? beatQuestPlaceAmb(BEAT_QUEST_STORY_SOUND[beatQuestMapSpot.no].at) : 'none');
// 1回の音(60-app.jsx の行の音の口が、知らない名前をここへ聞く)。[ファイル, 大きさ dB, 遅らせる ms] の並び
const BEAT_QUEST_CUE_SE = Object.freeze({
  joinBeat: [['se-bq-s-beat', -8, 0]], joinGrass: [['se-bq-s-grass', -10, 200]], joinClap: [['se-bq-s-clap', -8, 250]],
  joinBell: [['se-xmas-bell-toll-omen', -18, 200]], joinSteps: [['se-xmas-steps-wood', -15, 200]],
  bqHeart: [['se-xmas-heartbeat-slow', -16, 300]], bqMill: [['se-bq-s-mill', -8, 300]], bqStick: [['se-bq-s-stick', -9, 200], ['se-bq-s-stick', -12, 420]], bqPots: [['se-bq-s-pots', -9, 250]],
  bqTaiko: [['se-bq-s-taiko', -8, 100], ['se-bq-s-taiko', -7, 650]], bqTaikoFar: [['se-bq-s-taiko', -22, 300], ['se-bq-s-taiko', -22, 1500]], bqApplause: [['se-flower-story-applause', -12, 100]],
});
// 戦いの前に読んでおく曲。地図・お話のあいだに、手下の曲だけ。ボスの曲は先に読まない(戦いのあいだに取り寄せると、遅い回線で、番の演奏の曲と取り合う。届くまでは前の曲が続く)
const beatQuestBgmNext = () => (beatQuestBgmSceneNow === 'map' ? BEAT_QUEST_BGM.minion : null);
