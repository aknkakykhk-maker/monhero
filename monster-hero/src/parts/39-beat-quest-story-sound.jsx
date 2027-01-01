// ビートクエスト第1章の「どこで何が鳴るか」(社長 r1226-215・243・274〜277)。
//   音を奪われた国の話なので、話の始まりは環境音だけ。ボスに勝つと、その土地の曲が戻る。戻った曲は、勝った後のお話と、地図でその場所を選んだ時に鳴る。
//   読む物語・選ぶ場面では、声ありの曲を使わない(見張り: tools/mode/beat-quest-story-sound-check.js)。
//   台本(data/assistants.js)の行は触らない。話の番号・背景・文の頭で決めるので、行を足しても順を変えても付いてくる。
//   第2章から先も、読む場面では曲を鳴らさず、場所の環境音だけ(r1226-745)。勝った後も同じ。data/assistants.js の BEAT_QUEST_STORY_MOOD の曲は、ゲームの外(広場)にだけ残る
const BEAT_QUEST_HUSH = '__silence_bgm__';
// 場所の音(背景 → 14-audio.jsx の NV_AMB_LAYERS の名前)。無い背景は空気の音だけ。草原(bq_field_gate)は「風に、音がない」ので空気だけ
const BEAT_QUEST_PLACE_AMB = Object.freeze({
  bq_room: 'bqRoom', bq_castle_hall: 'bqRoom', bq_town_shop: 'bqRoom', bq0_mua_room: 'bqRoom', bq_castle_cellar: 'bqCellar', bq_inn_room: 'bqInn',
  bq_village_day: 'bqWind', bq_wheat_maze: 'bqWind', bq_windmill_hill: 'bqGale', bq_watchtower: 'bqGale', bq_whisper_cave: 'bqCave', bq_village_night: 'bqNight', bq_great_rock: 'bqLow',
});
// 第2章から先の場所の音。左は、台本の場所の名前(<…・仮> の中)か、背景の名前。無い所は、上の表 → 空気の音
const BEAT_QUEST_FAR_AMB = Object.freeze(Object.fromEntries(Object.entries({
  bqHarbor: 'pier breakwater_dawn bq2_pier bq2_breakwater_dawn bq2_harbor_clear island_quay bq3_island_quay lighthouse bq2_lighthouse_day', bqHarborIn: 'harbor_inn harbor_inn_night bq2_harbor_inn bq2_inn_room_night',
  bqLight: 'rock_bridge bq2_fog_bridge bq2_lighthouse_night', bqAbyss: 'undersea_passage undersea_hall bq2_undersea_passage bq2_undersea_hall', bqIsland: 'island_beach bq3_beach', bqCape: 'chest_cape chest_cape_color bq3_chest_cape bq3_chest_cape_color',
  bqForest: 'island_grove herb_hill bq3_grove bq3_herb_hill forest_edge forest_square forest_shelf forest_counter forest_garden forest_gate forest_morning forest_evening mist_flower', bqInsects: 'forest_stump forest_red forest_deep mist_garden night_gate night_garden thunder_night tower_bench', bqBrook: 'forest_spring forest_brook mist_pond',
  bqSquare: 'bell_town bq3_bell_town belcanto_square bq4_square sand_market sand_square clock_street clock_workshop clock_bridge tower_square', bqCanal: 'belcanto_yard bq4_yard', bqCavern: 'forest_hollow sand_road sand_deep mist_stone',
  bqClock: 'clock_hall clock_box clock_spring clock_gate clock_factory', bqStars: 'night_star night_watch sky_stair sky_shelf sky_window sky_bridge sky_wall sky_lights sky_wings sky_stage',
  bqHall: 'belcanto_tower belcanto_gallery belcanto_bell bq4_tower bq4_gallery bq4_bell thunder_bell night_hall night_knight tower_practice sky_seats sky_bell bq0_bell_tower',
  bqInn: 'island_inn bq3_island_inn belcanto_inn bq4_inn forest_inn sand_inn thunder_tea thunder_inn clock_inn clock_table mist_rest night_inn tower_inn', bqRoom: 'library bq2_library clock_window mist_door night_load night_frame night_parlor tower_desk sky_door sky_return bq0_mother_song bq0_birthday_door',
  bqGale: 'belcanto_stairs belcanto_quarry belcanto_ledge belcanto_outlook bq4_stairs bq4_quarry bq4_ledge bq4_outlook forest_ridge sand_watch sand_ridge sand_slope thunder_slope thunder_path thunder_cliff thunder_ridge thunder_summit thunder_gorge thunder_chute thunder_shelter mist_castle mist_edge tower_ladder tower_lift tower_summit',
  bqCellar: 'chest_storehouse bq3_storehouse belcanto_flue belcanto_hut belcanto_chains bq4_flue bq4_hut bq4_chains thunder_wood thunder_dais clock_wire mist_stand night_stable night_platform night_back tower_store tower_core sand_cart',
  bqWind: 'belcanto_gate bq4_gate forest_exit sand_entrance sand_gate sand_well thunder_doorstep thunder_cargo thunder_dawn mist_gate mist_bridge mist_stage mist_dawn night_dawn sky_release',
}).flatMap(([amb, at]) => at.split(' ').map((x) => [x, amb]))));
// 第2章から先で、読む場面に曲が鳴るのは、この2か所だけ(社長 r1226-748「ここだけ曲を鳴らす」)。第2章第10話、ミーアの歌が戻る行から、その場面の終わりまで。それまでは環境音だけ
const BEAT_QUEST_FAR_SONG = Object.freeze({ 20: Object.freeze({ from: 'おかえりなさーい！ ……あっ。歌う前に、言っちゃった', bgm: 'monsuc_training' }),
  30: Object.freeze({ from: '今度は、ぼくにも聞こえるっちー！', bgm: 'monsuc_menu' }) }); // 第3章第10話、八つの音が箱に戻る行から場面の終わりまで(r1226-765)
const BEAT_QUEST_AIR = 'bqAir'; // 音を全部消す所にも、ごく小さい空気の音を残す(故障に聞こえないように)
// 話ごとの、戻る曲(back)と、勝った行で鳴る1回の音(win)。行の決め rows … [文の頭か一部, { bgm・amb・cue }]。
//   曲は打楽器の少ない物から順に。「村の太鼓は鳴らない」と何度も書いてあるので、打楽器の多い曲は第10話で初めて出す
const BEAT_QUEST_STORY_SOUND = Object.freeze({
  1: { at: 'bq_room', back: 'bq_the_first_echo', rows: [
    ['その時、地面がぐらりと揺れた', { amb: BEAT_QUEST_AIR }],
  ] },
  2: { at: 'bq_field_gate', back: 'original_home_2', win: 'joinGrass' },
  3: { at: 'bq_village_day', back: 'monsuc_menu', win: 'joinClap' },
  4: { at: 'bq_windmill_hill', back: 'original_prep', rows: [['風車が、正しく回りはじめた', { cue: 'bqMill' }]] },
  5: { at: 'bq_wheat_maze', back: 'monsuc_rest', win: 'bqStick', rows: [['左へ進むと、同じかかしが', { amb: BEAT_QUEST_AIR }]] },
  6: { at: 'bq_village_day', back: 'melo_erfolg_piano', rows: [['装置が勝手に動きだし', { cue: 'bqPots' }], ['こくりとうなずいて、記録帳を返した', { cue: 'cloth' }]] },
  7: { at: 'bq_whisper_cave', back: 'bq_forgotten_resonance', win: 'bqTaiko', rows: [['ドン……ドン……と、かすかな音', { cue: 'bqTaikoFar' }]] },
  8: { at: 'bq_watchtower', back: 'monsuc_training' },
  9: { at: 'bq_village_night', back: 'original_result', win: 'bqApplause' },
  10: { at: 'bq_great_rock', back: 'original_market', rows: [
    ['ドン……ドドン……と太鼓の音がもれる', { cue: 'bqTaikoFar' }],
    ['お腹から太鼓の音が飛び出し', { bgm: BEAT_QUEST_HUSH, amb: BEAT_QUEST_AIR, cue: 'bqTaiko' }], // 太鼓 → 曲 の順。大太鼓が鳴ってから、祭りの曲
    ['村の大太鼓が、ひとりでに', { bgm: BEAT_QUEST_HUSH, amb: BEAT_QUEST_AIR, cue: 'bqTaiko' }],
    ['収穫祭じゃ！', { bgm: 'back' }],
    ['低い鼻歌が一瞬だけ聞こえた', { bgm: BEAT_QUEST_HUSH, amb: BEAT_QUEST_AIR }],
  ] },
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
  const up = big ? '@7' : '';
  let n = 0; return list.map((c) => (c === 'joinBeat' ? `${c}@${at + gap * n++}${up}` : n && (c === 'joinClap' || c === 'joinGrass') ? `${c}@${at + gap * (n - 1) + (join ? 450 : 0)}${up}` : c));
};
const beatQuestStoryLineKey = (l) => `${l.who || ''}|${l.fxText || ''}|${l.t || ''}`;
// 話 no の行(beatQuestStoryLines が並べ終えた物)へ、曲(bgm)・場所の音(bq0Amb)・1回の音(bq0Se)を付ける。
//   どの行にも付けるので、途中で切り分けて流しても(pre / post など)前の行を見に行かなくてよい
const beatQuestStorySoundOn = (no, which, lines, ep, ch, cast) => {
  const S = BEAT_QUEST_STORY_SOUND[no]; if (!Array.isArray(lines)) return lines;
  if (!S) { // 第2章から先: ゲームの外(広場)のほかは、曲なし・場所の音だけ
    const song = BEAT_QUEST_FAR_SONG[no]; let at = '', amb = BEAT_QUEST_AIR, sung = false;
    return lines.map((l) => {
      if (!l) return l; if (typeof l.bg === 'string' && l.bg !== 'none') { at = l.bg; amb = BEAT_QUEST_FAR_AMB[l.bqPlace] || BEAT_QUEST_FAR_AMB[at] || beatQuestPlaceAmb(at); }
      if (song && song.from === l.t) sung = true;
      return at === 'monhero_plaza' ? { ...l, bq0Amb: 'none' } : sung ? { ...l, bgm: song.bgm, bq0Amb: 'none' } : { ...l, bgm: BEAT_QUEST_HUSH, bq0Amb: l.bandBig ? BEAT_QUEST_AIR : amb };
    });
  }
  // 渡される行は、相棒の名前や出し分けが入った後の物。元の台本の文と、名前を入れた後の文の両方で見比べる(元の文だけだと、通して読み返す時に、名前の入る行で曲の戻りが2行遅れた・2026-12-28 ミハリの気づき)
  const keys = (list) => { const L = (Array.isArray(list) ? list : []).filter(Boolean), said = typeof beatQuestStarterApply === 'function' ? beatQuestStarterApply(L, cast) : []; return new Set([...L, ...said].filter(Boolean).map(beatQuestStoryLineKey)); };
  const endKeys = keys(ep && ep.end), bossKeys = keys(ep && ep.boss), outKeys = keys(ch && ch.out0);
  const joins = lines.some((l) => l && Array.isArray(l.bq0Se) && l.bq0Se.some((c) => /^join/.test(c))); // 仲間になる流れの音がある台本では、勝った行の音は鳴らさない(同じ音が2回になる)
  let won = which === 'end', first = won, heart = false, bg = S.at, back = true, memory = false;
  return lines.map((l) => {
    if (!l) return l;
    const key = beatQuestStoryLineKey(l);
    if (typeof l.bg === 'string' && l.bg !== 'none') { bg = l.bg; if (memory && !l.memory) { memory = false; back = true; } }
    if (!won && !endKeys.has(key) && outKeys.has(key) && !l.bandBig && !/^bq_/.test(bg)) return l; // ゲームの外(広場)は、今までの曲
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
// 地図: 選んでいる場所(話)の音。クリアした場所は戻った曲、まだの場所は環境音。修行の場は、同じ土地の話と同じ音。ほかの章は、いつもの地図の曲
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
// 大きさは、ゲームの音量の設定のまま(2026-12-29 社長 r1226-414「設定してなきゃ通常設定の音量のままにして」「戦いの中も全部」)。入口・地図・お話・育成・戦いのどこでも、ほかの画面と同じ式で鳴る。
//   前の「技の音も曲も、両方とも上げる」(r1226-341)・「入口の曲は中くらい」(r1226-351)・「技を選ぶ間は演奏と同じ大きさ」(r1226-324)の持ち上げは、これで取り消し。
//   「専用にする」を選んでいる間だけ、下の決めを 14-audio.jsx の questMix へ渡す(入れるのは 60-app.jsx)。つまみをいちばん上まで上げると、前に持ち上げていた大きさになる。
//   戦いの曲の数字は、音源の大きさをそろえる dB(技を選ぶ間に聞こえる頭の2.5〜17.5秒を、演奏で流れる所の真ん中 -13.9 LUFS に合わせた数。ムーの曲は、割れない +5.0 まで)。曲のつまみが100より上の時だけ効く。
//   技ごとの大きさのそろえ(BEAT_QUEST_BOUT_TRIM)は、口が 1.0 の時に波の山が 1.0 になる数。見張り: tools/mode/beat-quest-battle-loud-check.js
const BEAT_QUEST_BGM_EVEN = Object.freeze({ melo_first_clash: 1.1, melo_titans_march: 0.5, melo_fatebreaker: 1.3, original_boss: 5.0 });
const BEAT_QUEST_MIX = Object.freeze({ songs: BEAT_QUEST_BGM_EVEN, rise: 1.5 });
let beatQuestChoosing = false; // 技を選ぶ画面か
const beatQuestChoosingTell = () => { if (typeof Audio_ !== 'undefined' && Audio_ && Audio_.setQuestChoosing) Audio_.setQuestChoosing(beatQuestChoosing && !beatQuestViewScene); };
const beatQuestSetChoosing = (on) => { beatQuestChoosing = !!on; beatQuestChoosingTell(); };
// 見返す場面(合体技の「見る」)のあいだだけ、戦いの曲へ替える。null で元へ戻る
let beatQuestViewScene = null;
const beatQuestSetViewScene = (scene) => { if (beatQuestViewScene === (scene || null)) return; beatQuestViewScene = scene || null; beatQuestChoosingTell(); beatQuestBgmTell(); };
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
  bqDock: [['se-bq-s-ship-dock', -10, 0]], bqCart: [['se-bq-s-cart-run', -14, 0]], // 第3章: 夜の船が桟橋に着く(「ごつん」は 1.2 秒。画面のゆれ shakeAt と合わせる)/ 荷車が走る
});
// 戦いの前に読んでおく曲。地図・お話のあいだに、手下の曲だけ。ボスの曲は先に読まない(戦いのあいだに取り寄せると、遅い回線で、番の演奏の曲と取り合う。届くまでは前の曲が続く)
const beatQuestBgmNext = () => (beatQuestBgmSceneNow === 'map' ? BEAT_QUEST_BGM.minion : null);
