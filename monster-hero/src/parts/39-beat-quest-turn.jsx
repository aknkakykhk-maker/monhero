// ==================== ビートクエストのターン制の戦い(T1・2026-12-11)の計算 ====================
// 台帳 r1211-023・r1211-026。案: docs/progress/beat-quest-turn-2026-12-11/PLAN.md
// ・技ごと・敵の技ごとに、約6秒の短い譜面を「新しく作る」(r1211-026 Q1)。曲から切り出さない。
//   作り手(beatQuestTechChart・39-beat-quest-song-chart.jsx)は、流れる曲の音の出だしに合わせて作る。むずかしさは、物語・修行は技のランクと総合力の差、今週のボスは選んだ難易度と技のランクで決まる
//   曲・流れる所・並びは演奏のたびに引き直す(r1223-853・39-beat-quest-song-pick.jsx)
// ・ターン順は素早さ順・敵も含めて(Q3)。番が来た子の技(4つまで・Q6)を選ぶ
// ・成績 = 判定の重みの平均。効き目 = beatQuestEffOf(成績)(r1211-037・90% 以上で満点と同じ)。ダメージの式は 12/14 案A のモンサクバトルの式(BEAT_QUEST_FORMULA)。全体の技と1体の技がある(Q5)
// ・技の譜面は通常の演奏より大きく難しく、型ごとの「変な動き」(止まる・速くなる・戻る)が付く(r1211-037・docs/progress/beat-quest-tech-hard-2026-12-11/README.md)
// 技のデータは今ある技表(monster-hero/data/assistant-masmon-techs.js)を読むだけ。保存はしない(戦いの途中は画面が持つ)。

// ── 曲の拍(今週のボスの曲)。解析(tools/mode/authoring/*-v3-audio.json の timing)から写した値 ──
const BEAT_QUEST_SONG_GRID = Object.freeze({
  sheriruth: Object.freeze({ bpm: 184.99, zeroMs: 711.6, endMs: 127000 }),
  humanoid: Object.freeze({ bpm: 159.005, zeroMs: 1267.2, endMs: 95000 }),
  evans: Object.freeze({ bpm: 184.975, zeroMs: 2135, endMs: 104000 }),
  // 手下戦の曲(社長の決め r1211-035・追記「敵ごとに曲を変える」)。ゲームにある戦い向きの曲を、敵の種族ごとに決める(BEAT_QUEST_MINION_SONG_BY_SP)。
  //   配信中のモンヒロビートの曲は、解析(tools/mode/authoring/*-v3-audio.json の timing)の値を写した。拍の確からしさ 0.8 以上・4拍子・BPM 140〜200・80秒以上・短い版とボスの曲は外す
  sweet_trap: Object.freeze({ bpm: 170, zeroMs: 2072.6, endMs: 254000 }),
  midnight_studio: Object.freeze({ bpm: 147.969, zeroMs: 1490, endMs: 213000 }),
  nothing_without_you: Object.freeze({ bpm: 194.005, zeroMs: 83.1, endMs: 186000 }),
  thunderbolt: Object.freeze({ bpm: 188.004, zeroMs: 280, endMs: 120000 }),
  eiki_boss_remix: Object.freeze({ bpm: 154.164, zeroMs: 992.5, endMs: 214000 }),
  haruka: Object.freeze({ bpm: 199.96, zeroMs: 104, endMs: 94000 }),
  rising_hope: Object.freeze({ bpm: 190, zeroMs: 551.7, endMs: 86000 }),
  coconatsu: Object.freeze({ bpm: 174.94, zeroMs: 3492, endMs: 95000 }),
  neji_wa_ippon: Object.freeze({ bpm: 148.701, zeroMs: 1477.5, endMs: 139000 }),
  dr_wily_stage_1: Object.freeze({ bpm: 179.989, zeroMs: 2377.8, endMs: 162000 }),
  battle_5: Object.freeze({ bpm: 170.001, zeroMs: 423.9, endMs: 248000 }),
  light_player: Object.freeze({ bpm: 187.995, zeroMs: 1116.6, endMs: 265000 }),
  hopes_and_dreams: Object.freeze({ bpm: 170.68, zeroMs: 2057.8, endMs: 179000 }),
  sad_song: Object.freeze({ bpm: 172.009, zeroMs: 99.5, endMs: 215000 }),
  zenbu_hissatsuwaza: Object.freeze({ bpm: 193.367, zeroMs: 1236.1, endMs: 114000 }),
  dullahan_clockwork: Object.freeze({ bpm: 152.002, zeroMs: 99.8, endMs: 288000 }),
  three_y_three_s: Object.freeze({ bpm: 190.981, zeroMs: 1010.4, endMs: 121000 }),
  '4u_hitasura': Object.freeze({ bpm: 144.993, zeroMs: 1442.8, endMs: 116000 }),
  rpg: Object.freeze({ bpm: 174.998, zeroMs: 575.6, endMs: 241000 }),
  almagest: Object.freeze({ bpm: 178.028, zeroMs: 18.6, endMs: 96000 }),
  //   演奏のたびに曲を選ぶようにして足した曲(r1223-853。Glass Crown は BPM 138)。テンポが揺れる曲もあるので、拍は流す所ごとに測った値(39-beat-quest-song-beats.jsx)を使う
  monster_hero: Object.freeze({ bpm: 173.153, zeroMs: 206, endMs: 149000 }),
  emerald_rush: Object.freeze({ bpm: 151.507, zeroMs: 487.8, endMs: 142000 }),
  rebellion: Object.freeze({ bpm: 193.5, zeroMs: 2010.5, endMs: 250000 }),
  glass_crown: Object.freeze({ bpm: 138, zeroMs: 382, endMs: 209000 }),
  //   新曲(r1226-114「新曲が入ったら、技の演奏で流れる曲にも足す」)。足し方は rhythm-song-add スキル §9-4。さよならの前には 98 BPM の曲で、速い段の譜面を作れるよう倍で数える
  sayonara_no_mae_ni: Object.freeze({ bpm: 196, zeroMs: 2196, endMs: 145000 }),
  burning_flower: Object.freeze({ bpm: 132, zeroMs: 2515, endMs: 96000 }),
  //   short ver.(r1226-388「ショートがあるやつはショートのみ」)。くじはこちらだけを引く。上の原曲の行は、敵ごと・話ごとに決まっている曲として残す
  sweet_trap_short: Object.freeze({ bpm: 170, zeroMs: 2072.6, endMs: 107000 }),
  midnight_studio_short: Object.freeze({ bpm: 147.969, zeroMs: 1730, endMs: 70000 }),
  light_player_short: Object.freeze({ bpm: 187.995, zeroMs: 1116.6, endMs: 147000 }),
  hopes_and_dreams_short: Object.freeze({ bpm: 171.8, zeroMs: 1082.2, endMs: 136000 }),
  sad_song_short: Object.freeze({ bpm: 172.009, zeroMs: 99.5, endMs: 78000 }),
  rpg_short: Object.freeze({ bpm: 174.998, zeroMs: 575.6, endMs: 84000 }),
  rebellion_short: Object.freeze({ bpm: 193.5, zeroMs: 2010.5, endMs: 148000 }),
  glass_crown_short: Object.freeze({ bpm: 138, zeroMs: 382, endMs: 88000 }),
  //   Kanon は速さがゆれるので、伴奏だけの所(2分05秒〜2分22秒)の中の速さと小節の頭で書く
  hyouka_short: Object.freeze({ bpm: 182.7, zeroMs: 84275, endMs: 108800 }),
  kanon_short: Object.freeze({ bpm: 163.98, zeroMs: 124747, endMs: 149000 }),
  //   モンヒロバトルの戦いの曲(モンヒロビートの曲ではないので BGM の id で鳴らす)。拍は tools/mode/rhythm-audio-tempo-v3.js で測った値
  bq_pro2: Object.freeze({ bpm: 173.86, zeroMs: 1230, endMs: 163000, bgm: 'original_pro_battle_02', name: 'プロ戦闘BGM 2' }),
  bq_battle: Object.freeze({ bpm: 152.99, zeroMs: 625, endMs: 58000, bgm: 'original_battle', name: 'バトルテーマ' }),
});
// 敵の種族 → その敵の曲。ボス戦の最初の演奏だけがこの曲で、ほかの演奏は毎回くじ(r1223-853)。話ごとに決めた曲は、敵の表の song(80-screen-rhythm-quest.jsx)
const BEAT_QUEST_MINION_SONG_BY_SP = Object.freeze({
  Ark: 'almagest',
  Dreamy: 'midnight_studio',
  Eiki: 'eiki_boss_remix',
  Ghost: 'dullahan_clockwork',
  Golem: 'neji_wa_ippon',
  Ham: 'coconatsu',
  Iblis: 'nothing_without_you',
  Illumine: 'light_player',
  KenshiMocchi: 'zenbu_hissatsuwaza',
  Kuromy: 'sweet_trap',
  Kyubi: 'three_y_three_s',
  MelWhip: 'hopes_and_dreams',
  Melody: 'haruka',
  Mia: 'rpg',
  Mitarashi: 'rising_hope',
  Mocchi: 'bq_battle',
  Monol: 'dr_wily_stage_1',
  Oboro: 'sad_song',
  Orihime: 'haruka',
  Pandora: 'battle_5',
  Pixie: '4u_hitasura',
  Plant: 'bq_pro2',
  Snegurochka: 'coconatsu',
  Spooky: 'dullahan_clockwork',
  Suezo: 'rpg',
  Tiger: 'thunderbolt',
  Undine: 'rising_hope',
  Yaobikuni: 'sad_song',
  Yggdrasil: 'neji_wa_ippon',
  Zan: 'zenbu_hissatsuwaza',
  // フロリエル(2026-12-19・公開の印 FLORIEL_OPEN)。花が開く希望の曲(メルホイップと同じ曲)
  Floriel: 'hopes_and_dreams',
  // ビートクエストだけの敵(§E-3・2026-12-12)
  BqDrum: 'thunderbolt',
  BqHarp: 'haruka',
  BqTrumpet: 'rising_hope',
  BqOrgan: 'dr_wily_stage_1',
  BqMimic: 'battle_5',
  BqNoise: 'sweet_trap',
  BqBandMember: 'light_player',
  BqConductor: 'hopes_and_dreams',
  BqScore: 'almagest',
  // 第2章の章のボス(2026-12-13・今ある絵 zilla・歌もの)
  Zilla: 'sad_song',
});
const BEAT_QUEST_MINION_SONGS = Object.freeze([...new Set(Object.values(BEAT_QUEST_MINION_SONG_BY_SP))]);
const beatQuestMinionSongOf = (sp) => BEAT_QUEST_MINION_SONG_BY_SP[sp] || BEAT_QUEST_MINION_SONGS[beatQuestHash(String(sp)) % BEAT_QUEST_MINION_SONGS.length];
// ターン制の敵役(今週のボス)。実装済みのマスモン(絵と技表がそろう)と曲
const BEAT_QUEST_TURN_BOSSES = Object.freeze([
  Object.freeze({ id: 'kyubi', sp: 'Kyubi', name: 'キュービ', songId: 'sheriruth', hp: 1200, atk: 1.0, speed: 62 }),
  Object.freeze({ id: 'pandora', sp: 'Pandora', name: 'パンドラ', songId: 'humanoid', hp: 1300, atk: 1.05, speed: 58 }),
  Object.freeze({ id: 'undine', sp: 'Undine', name: 'ウンディーネ', songId: 'evans', hp: 1250, atk: 0.95, speed: 66 }),
]);
const beatQuestTurnWeeklyBoss = (week = typeof beatQuestWeekKey === 'function' ? beatQuestWeekKey() : '') => {
  let h = 0; for (const c of String(week)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return BEAT_QUEST_TURN_BOSSES[h % BEAT_QUEST_TURN_BOSSES.length];
};
const BEAT_QUEST_TECH_MAX = 4; // 1体に付ける技の数(Q6)

// ── 技 ──
const beatQuestTechTable = () => (typeof ASSISTANT_MASMON_TECHS === 'object' && ASSISTANT_MASMON_TECHS && ASSISTANT_MASMON_TECHS.species) || {};
// ビートクエストだけの音楽の技(社長「音楽と言ったらジャックとパンドラもいれたい」12/11)。技表と同じ形(id・名前・型・威力・rank・届く間合い・かしこさ/ちから)
//   ジャックは技表に無いので、この技だけを持つ。パンドラは技表の技に足す。名前は技の札に1行で入る9字まで
const BEAT_QUEST_MUSIC_TECHS = Object.freeze({
  Jack: Object.freeze([
    Object.freeze({ id: 'bq-jack-01', name: 'かぼちゃビート', kind: 'pow', dist: [0], power: 11, rank: 1, habit: 'eco' }),
    Object.freeze({ id: 'bq-jack-02', name: 'ドラムロール', kind: 'pow', dist: [1], power: 15, rank: 1, habit: 'crit' }),
    Object.freeze({ id: 'bq-jack-03', name: 'おばけのワルツ', kind: 'wise', dist: [2], power: 16, rank: 2, habit: 'sure' }),
    Object.freeze({ id: 'bq-jack-04', name: '真夜中のベース', kind: 'wise', dist: [3], power: 18, rank: 2, habit: 'drain' }),
    Object.freeze({ id: 'bq-jack-05', name: 'ランタンシャウト', kind: 'pow', dist: [1], power: 26, rank: 3, habit: 'heavy' }),
    Object.freeze({ id: 'bq-jack-06', name: 'パンプキングルーヴ', kind: 'pow', dist: [0], power: 34, rank: 4, habit: 'heavy' }),
    Object.freeze({ id: 'bq-jack-07', name: 'ジャックフィナーレ', kind: 'wise', dist: [3], power: 52, rank: 5, habit: 'crit' }),
  ]),
  Pandora: Object.freeze([
    Object.freeze({ id: 'bq-pandora-m1', name: '天使のアリア', kind: 'wise', dist: [3], power: 14, rank: 1, habit: 'sure' }),
    Object.freeze({ id: 'bq-pandora-m2', name: '悪魔のシャウト', kind: 'pow', dist: [1], power: 20, rank: 2, habit: 'heavy' }),
    Object.freeze({ id: 'bq-pandora-m3', name: '聖と魔のハーモニー', kind: 'wise', dist: [2], power: 22, rank: 3, habit: 'drain' }),
    Object.freeze({ id: 'bq-pandora-m4', name: '堕天のデュエット', kind: 'wise', dist: [3], power: 40, rank: 4, habit: 'crit' }),
  ]),  // ビートクエストだけの敵(§E-3・2026-12-12)。敵として使う技だけ(rank 1〜5 を1つずつ・名前は9字まで)
  BqDrum: Object.freeze([
    Object.freeze({ id: 'bq-drum-01', name: 'どんどこ連打', kind: 'pow', dist: [0], power: 12, rank: 1, habit: 'eco' }),
    Object.freeze({ id: 'bq-drum-02', name: 'ばちさばき', kind: 'pow', dist: [1], power: 16, rank: 2, habit: 'crit' }),
    Object.freeze({ id: 'bq-drum-03', name: '祭りばやし', kind: 'wise', dist: [2], power: 22, rank: 3, habit: 'sure' }),
    Object.freeze({ id: 'bq-drum-04', name: '大太鼓の一打', kind: 'pow', dist: [0], power: 36, rank: 4, habit: 'heavy' }),
    Object.freeze({ id: 'bq-drum-05', name: '百雷の乱れ打ち', kind: 'pow', dist: [1], power: 52, rank: 5, habit: 'crit' }),
  ]),
  // 第2章の章のボス グジラ(2026-12-13・敵だけ。数字はほかの敵と同じ並び)
  Zilla: Object.freeze([
    Object.freeze({ id: 'bq-zilla-01', name: 'しおふき', kind: 'pow', dist: [1], power: 12, rank: 1, habit: 'eco' }),
    Object.freeze({ id: 'bq-zilla-02', name: 'ひれビンタ', kind: 'pow', dist: [0], power: 17, rank: 2, habit: 'crit' }),
    Object.freeze({ id: 'bq-zilla-03', name: '大波のうねり', kind: 'wise', dist: [2], power: 23, rank: 3, habit: 'sure' }),
    Object.freeze({ id: 'bq-zilla-04', name: '深海のうた', kind: 'wise', dist: [3], power: 34, rank: 4, habit: 'drain' }),
    Object.freeze({ id: 'bq-zilla-05', name: 'グジラダイブ', kind: 'pow', dist: [0], power: 52, rank: 5, habit: 'heavy' }),
  ]),
  BqHarp: Object.freeze([
    Object.freeze({ id: 'bq-harp-01', name: 'しずくの調べ', kind: 'wise', dist: [3], power: 12, rank: 1, habit: 'sure' }),
    Object.freeze({ id: 'bq-harp-02', name: '弦のさざなみ', kind: 'wise', dist: [2], power: 16, rank: 2, habit: 'drain' }),
    Object.freeze({ id: 'bq-harp-03', name: '水晶のアルペジオ', kind: 'wise', dist: [3], power: 24, rank: 3, habit: 'crit' }),
    Object.freeze({ id: 'bq-harp-04', name: '竪琴の子守歌', kind: 'wise', dist: [2], power: 34, rank: 4, habit: 'drain' }),
    Object.freeze({ id: 'bq-harp-05', name: '天の川グリッサンド', kind: 'wise', dist: [3], power: 50, rank: 5, habit: 'heavy' }),
  ]),
  BqTrumpet: Object.freeze([
    Object.freeze({ id: 'bq-trumpet-01', name: 'ぷっぷラッパ', kind: 'pow', dist: [1], power: 13, rank: 1, habit: 'eco' }),
    Object.freeze({ id: 'bq-trumpet-02', name: '羽ばたきトリル', kind: 'wise', dist: [2], power: 16, rank: 2, habit: 'crit' }),
    Object.freeze({ id: 'bq-trumpet-03', name: '黄金ファンファーレ', kind: 'wise', dist: [3], power: 24, rank: 3, habit: 'sure' }),
    Object.freeze({ id: 'bq-trumpet-04', name: '突撃ラッパ', kind: 'pow', dist: [1], power: 36, rank: 4, habit: 'heavy' }),
    Object.freeze({ id: 'bq-trumpet-05', name: '天のファンファーレ', kind: 'wise', dist: [3], power: 52, rank: 5, habit: 'crit' }),
  ]),
  BqOrgan: Object.freeze([
    Object.freeze({ id: 'bq-organ-01', name: '歯車のうなり', kind: 'pow', dist: [0], power: 14, rank: 1, habit: 'heavy' }),
    Object.freeze({ id: 'bq-organ-02', name: '低音ペダル', kind: 'pow', dist: [1], power: 18, rank: 2, habit: 'heavy' }),
    Object.freeze({ id: 'bq-organ-03', name: 'パイプの咆哮', kind: 'wise', dist: [2], power: 24, rank: 3, habit: 'crit' }),
    Object.freeze({ id: 'bq-organ-04', name: '鍵盤プレス', kind: 'pow', dist: [0], power: 38, rank: 4, habit: 'heavy' }),
    Object.freeze({ id: 'bq-organ-05', name: '轟音トッカータ', kind: 'wise', dist: [3], power: 54, rank: 5, habit: 'drain' }),
  ]),
  BqMimic: Object.freeze([
    Object.freeze({ id: 'bq-mimic-01', name: 'かみつき', kind: 'pow', dist: [0], power: 13, rank: 1, habit: 'crit' }),
    Object.freeze({ id: 'bq-mimic-02', name: 'べろべろ舌', kind: 'pow', dist: [1], power: 17, rank: 2, habit: 'drain' }),
    Object.freeze({ id: 'bq-mimic-03', name: '金貨の雨', kind: 'wise', dist: [2], power: 23, rank: 3, habit: 'eco' }),
    Object.freeze({ id: 'bq-mimic-04', name: '大口ばくり', kind: 'pow', dist: [0], power: 37, rank: 4, habit: 'heavy' }),
    Object.freeze({ id: 'bq-mimic-05', name: '宝の山なだれ', kind: 'wise', dist: [2], power: 52, rank: 5, habit: 'heavy' }),
  ]),
  BqNoise: Object.freeze([
    Object.freeze({ id: 'bq-noise-01', name: 'ひそひそノイズ', kind: 'wise', dist: [2], power: 11, rank: 1, habit: 'drain' }),
    Object.freeze({ id: 'bq-noise-02', name: '音かじり', kind: 'pow', dist: [0], power: 15, rank: 2, habit: 'drain' }),
    Object.freeze({ id: 'bq-noise-03', name: '静寂の霧', kind: 'wise', dist: [3], power: 22, rank: 3, habit: 'sure' }),
    Object.freeze({ id: 'bq-noise-04', name: '音符のみこみ', kind: 'pow', dist: [1], power: 34, rank: 4, habit: 'drain' }),
    Object.freeze({ id: 'bq-noise-05', name: '無音の闇', kind: 'wise', dist: [3], power: 50, rank: 5, habit: 'crit' }),
  ]),
  BqBandMember: Object.freeze([
    Object.freeze({ id: 'bq-band-01', name: '不協和音', kind: 'wise', dist: [2], power: 12, rank: 1, habit: 'sure' }),
    Object.freeze({ id: 'bq-band-02', name: '黒弓の一閃', kind: 'pow', dist: [1], power: 16, rank: 2, habit: 'crit' }),
    Object.freeze({ id: 'bq-band-03', name: '仮面のカノン', kind: 'wise', dist: [3], power: 23, rank: 3, habit: 'drain' }),
    Object.freeze({ id: 'bq-band-04', name: '闇のカプリース', kind: 'wise', dist: [2], power: 36, rank: 4, habit: 'crit' }),
    Object.freeze({ id: 'bq-band-05', name: '葬送のソナタ', kind: 'wise', dist: [3], power: 52, rank: 5, habit: 'heavy' }),
  ]),
  BqConductor: Object.freeze([
    Object.freeze({ id: 'bq-conductor-01', name: '指揮棒の一振り', kind: 'pow', dist: [1], power: 13, rank: 1, habit: 'crit' }),
    Object.freeze({ id: 'bq-conductor-02', name: '黒い拍子', kind: 'wise', dist: [2], power: 17, rank: 2, habit: 'sure' }),
    Object.freeze({ id: 'bq-conductor-03', name: 'マントの旋風', kind: 'pow', dist: [0], power: 24, rank: 3, habit: 'heavy' }),
    Object.freeze({ id: 'bq-conductor-04', name: '沈黙の指揮', kind: 'wise', dist: [3], power: 38, rank: 4, habit: 'drain' }),
    Object.freeze({ id: 'bq-conductor-05', name: '黒の交響曲', kind: 'wise', dist: [3], power: 55, rank: 5, habit: 'crit' }),
  ]),
  BqScore: Object.freeze([
    Object.freeze({ id: 'bq-score-01', name: '五線のしばり', kind: 'wise', dist: [2], power: 12, rank: 1, habit: 'drain' }),
    Object.freeze({ id: 'bq-score-02', name: '紙吹雪', kind: 'pow', dist: [1], power: 16, rank: 2, habit: 'eco' }),
    Object.freeze({ id: 'bq-score-03', name: '休符の罠', kind: 'wise', dist: [3], power: 22, rank: 3, habit: 'sure' }),
    Object.freeze({ id: 'bq-score-04', name: '楽譜の嵐', kind: 'wise', dist: [2], power: 36, rank: 4, habit: 'heavy' }),
    Object.freeze({ id: 'bq-score-05', name: '終止線', kind: 'wise', dist: [3], power: 52, rank: 5, habit: 'crit' }),
  ]),
});
// 見た目(look)で技を替える敵(2026-12-19 社長「オリジナルモンスターはオリジナルわざ」「ヒノトリの技性能を参考にバランスはうまくとって」)。
//   戦いの種族(sp・曲・丈夫さ)は今のまま、敵の技だけをここから選ぶ。味方には付かない。
//   ヒノトリ … 資料(monster-skills-by-blood/14_ヒノトリ.json)の共通技16。数字は docs/progress/beat-quest-hinotori-techs-2026-12-19/make.js が作る
//   (段→数字は技表の中央値・型は技表と同じ決め方・威力は今のイブリースの技と1回の総ダメージがそろうよう rank ごとに合わせた)
const BEAT_QUEST_FOE_LOOK_TECHS = Object.freeze({
  BqPhoenix: Object.freeze([
    Object.freeze({ id: 'bq-phoenix-01', name: '雄叫び', kind: 'wise', dist: [2], power: 23, hit: -18, guts: 16, crit: 8, gd: 19, rank: 1, habit: 'eco' }),
    Object.freeze({ id: 'bq-phoenix-02', name: 'かぎづめ', kind: 'pow', dist: [1], power: 22, hit: -22, guts: 14, crit: 6, gd: 3, rank: 1, habit: 'heavy' }),
    Object.freeze({ id: 'bq-phoenix-03', name: 'くちばし', kind: 'pow', dist: [0], power: 23, hit: -8, guts: 13, crit: 6, gd: 3, rank: 1, habit: 'eco' }),
    Object.freeze({ id: 'bq-phoenix-04', name: 'フレイムビーム', kind: 'wise', dist: [3], power: 30, hit: -8, guts: 20, crit: 6, gd: 3, rank: 2, habit: 'eco' }),
    Object.freeze({ id: 'bq-phoenix-05', name: '爆裂落とし', kind: 'pow', dist: [2], power: 25, hit: -20, guts: 38, crit: 30, gd: 6, rank: 2, habit: 'crit' }),
    Object.freeze({ id: 'bq-phoenix-06', name: 'ファイヤキャノン', kind: 'wise', dist: [1], power: 14, hit: 18, guts: 18, crit: 10, gd: 19, rank: 2, habit: 'sure' }),
    Object.freeze({ id: 'bq-phoenix-07', name: 'ファイヤーバード', kind: 'pow', dist: [3], power: 47, hit: 3, guts: 40, crit: 10, gd: 9, rank: 3, habit: 'heavy' }),
    Object.freeze({ id: 'bq-phoenix-08', name: 'フレイムライン', kind: 'wise', dist: [2], power: 23, hit: 18, guts: 25, crit: 30, gd: 12, rank: 3, habit: 'crit' }),
    Object.freeze({ id: 'bq-phoenix-09', name: '連続かぎづめ', kind: 'pow', dist: [1], power: 28, hit: -13, guts: 25, crit: 10, gd: 19, rank: 3, habit: 'heavy' }),
    Object.freeze({ id: 'bq-phoenix-10', name: 'ヴェノムクロウ', kind: 'wise', dist: [0], power: 28, hit: 17, guts: 22, crit: 10, gd: 19, rank: 3, habit: 'eco' }),
    Object.freeze({ id: 'bq-phoenix-11', name: 'ファイアウェーブ', kind: 'wise', dist: [3], power: 43, hit: 3, guts: 43, crit: 12, gd: 12, rank: 4, habit: 'heavy' }),
    Object.freeze({ id: 'bq-phoenix-12', name: 'エタニティフレア', kind: 'wise', dist: [2], power: 24, hit: 9, guts: 45, crit: 10, gd: 12, rank: 4, habit: 'sure' }),
    Object.freeze({ id: 'bq-phoenix-13', name: 'フレイムタイフーン', kind: 'wise', dist: [1], power: 22, hit: 12, guts: 30, crit: 30, gd: 9, rank: 4, habit: 'sure' }),
    Object.freeze({ id: 'bq-phoenix-14', name: 'ファントムブレイク', kind: 'wise', dist: [0], power: 13, hit: -8, guts: 40, crit: 15, gd: 45, rank: 4, habit: 'drain' }),
    Object.freeze({ id: 'bq-phoenix-15', name: 'エボニーノヴァ', kind: 'wise', dist: [3], power: 68, hit: 7, guts: 54, crit: 30, gd: 3, rank: 5, habit: 'heavy' }),
    Object.freeze({ id: 'bq-phoenix-16', name: 'アブソリュートゼロ', kind: 'wise', dist: [1], power: 38, hit: -8, guts: 40, crit: 30, gd: 45, rank: 5, habit: 'drain' }),
  ]),
});
// 物語の山場専用技。lookを使い回す敵・lookのない敵も物語IDで分ける。味方・道中・修行・週ボスの技表には追加しない。
// 譜面用の旧ID、rank、威力、種類、間合い、型、命中、ガッツ、クリティカル、ガッツダウン、移動先。数値は従来戦から固定。
// 同じ数値の型は共有するが、技IDと札名は敵ごとに独立。ほかの種族の技表の編集でこの技に名前や威力が流れ込むことはない。
const BEAT_QUEST_STORY_FOE_SCORES = Object.freeze({
  Ham: [
    ["sk-0339",1,8,"pow",2,"eco",-6,10,6,5],
    ["sk-0340",1,9,"pow",0,"sure",2,19,10,5],
    ["sk-0338",1,11,"pow",3,"crit",-16,21,22,5,0],
    ["sk-0343",2,7,"wise",2,"heavy",-1,12,6,14],
    ["sk-0342",2,15,"pow",0,"sure",18,28,10,8],
    ["sk-0341",2,22,"pow",1,"eco",-21,15,10,5,0],
    ["sk-0347",3,7,"wise",2,"sure",12,23,10,26],
    ["sk-0346",3,16,"pow",0,"crit",-16,17,28,5],
    ["sk-0345",3,27,"pow",1,"sure",12,38,12,11,0],
    ["sk-0344",3,31,"pow",3,"crit",-12,26,28,5,0],
    ["sk-0351",4,29,"pow",0,"drain",10,42,10,27],
    ["sk-0350",4,34,"pow",1,"eco",-22,19,10,8,0],
    ["sk-0348",4,34,"pow",3,"sure",12,40,8,14,0],
    ["sk-0349",4,40,"pow",2,"crit",-16,41,30,14],
  ],
  Mocchi: [
    ["sk-0402",1,11,"pow",0,"eco",-3,13,6,3],
    ["sk-0400",1,12,"pow",2,"crit",-13,21,28,9,0],
    ["sk-0401",1,19,"pow",1,"crit",-13,24,18,3],
    ["sk-0405",2,6,"wise",1,"heavy",-7,21,10,24],
    ["sk-0404",2,10,"wise",2,"sure",5,26,18,9],
    ["sk-0406",2,16,"pow",0,"eco",7,17,8,3],
    ["sk-0403",2,20,"wise",3,"sure",11,25,6,6],
    ["sk-0409",3,20,"pow",0,"drain",13,24,8,22],
    ["sk-0408",3,22,"pow",1,"heavy",-20,26,6,9],
    ["sk-0407",3,22,"pow",2,"crit",-3,35,30,12,0],
    ["sk-0413",4,33,"pow",0,"heavy",2,35,10,19],
    ["sk-0411",4,34,"wise",2,"sure",21,43,12,0],
    ["sk-0410",4,36,"wise",3,"eco",7,33,10,9],
    ["sk-0412",4,38,"pow",1,"drain",-3,43,12,25],
    ["sk-0415",5,39,"wise",2,"sure",21,48,12,6],
    ["sk-0416",5,42,"pow",1,"crit",3,45,30,21],
    ["sk-0414",5,65,"wise",3,"heavy",-14,50,18,19],
  ],
  Plant: [
    ["sk-0448",1,8,"pow",0,"eco",3,11,6,0],
    ["sk-0446",1,10,"wise",3,"crit",-23,23,22,13],
    ["sk-0447",1,23,"pow",1,"eco",-3,10,6,3],
    ["sk-0450",2,8,"wise",2,"drain",3,22,6,29],
    ["sk-0452",2,10,"pow",0,"sure",18,18,8,7,1],
    ["sk-0449",2,18,"wise",3,"crit",-3,20,30,9,2],
    ["sk-0451",2,23,"wise",1,"eco",-25,18,8,6],
    ["sk-0453",3,30,"wise",3,"drain",-3,42,8,25],
    ["sk-0455",3,35,"pow",1,"heavy",-7,19,15,17],
    ["sk-0454",3,50,"wise",2,"heavy",-25,39,10,0],
    ["sk-0459",4,16,"wise",0,"sure",18,32,12,27],
    ["sk-0456",4,26,"wise",3,"crit",13,35,30,9],
    ["sk-0458",4,28,"pow",1,"eco",-13,26,8,6],
    ["sk-0457",4,30,"pow",2,"drain",3,38,18,34],
    ["sk-0824",5,44,"pow",1,"heavy",5,40,21,24],
  ],
  Spooky: [
    ["sk-0065",1,9,"wise",1,"sure",11,14,6,9],
    ["sk-0066",1,17,"pow",0,"heavy",-25,14,12,3],
    ["sk-0077",1,18,"wise",2,"eco",-25,19,16,12],
    ["sk-0067",2,8,"wise",2,"crit",-23,22,30,3],
    ["sk-0068",2,12,"wise",1,"heavy",-8,16,6,17],
    ["sk-0078",2,18,"wise",3,"eco",-3,17,16,12],
    ["sk-0082",2,21,"wise",3,"heavy",-7,28,10,12],
    ["sk-0069",2,27,"pow",0,"heavy",-5,21,14,12],
    ["sk-0070",3,17,"wise",3,"crit",-3,25,30,15],
    ["sk-0071",3,20,"wise",2,"crit",3,32,30,12],
    ["sk-0072",3,44,"pow",0,"heavy",-8,32,22,15],
    ["sk-0083",4,22,"pow",0,"drain",13,50,19,29],
    ["sk-0079",4,26,"wise",3,"crit",-13,40,30,9],
    ["sk-0080",4,27,"wise",1,"sure",11,34,23,24],
    ["sk-0074",4,28,"pow",0,"heavy",4,45,16,15],
    ["sk-0073",4,39,"wise",2,"drain",-3,34,22,34],
    ["sk-0084",5,22,"wise",1,"sure",18,38,23,19],
    ["sk-0076",5,42,"wise",2,"crit",8,43,30,12],
    ["sk-0075",5,52,"wise",3,"heavy",6,33,16,21],
  ],
  Tiger: [
    ["sk-0386",1,9,"pow",0,"eco",-3,10,8,5],
    ["sk-0385",1,9,"pow",1,"heavy",-18,14,6,5],
    ["sk-0384",1,18,"pow",2,"sure",15,18,8,2],
    ["sk-0390",2,10,"wise",0,"drain",-9,19,11,31],
    ["sk-0387",2,11,"pow",3,"crit",1,24,28,5,0],
    ["sk-0388",2,19,"wise",2,"heavy",-25,25,18,8],
    ["sk-0389",2,23,"pow",1,"eco",-15,16,8,5],
    ["sk-0391",3,24,"pow",3,"sure",22,27,15,8,1],
    ["sk-0393",3,25,"wise",1,"drain",-9,20,8,36],
    ["sk-0394",3,26,"pow",0,"crit",-9,30,30,17],
    ["sk-0392",3,35,"pow",2,"heavy",-22,23,12,5],
    ["sk-0395",4,28,"wise",3,"heavy",-13,31,18,8],
    ["sk-0396",4,28,"pow",2,"eco",-9,26,21,5],
    ["sk-0397",4,58,"pow",0,"heavy",-4,50,18,2],
    ["sk-0399",5,30,"pow",0,"drain",7,46,18,36],
    ["sk-0398",5,32,"wise",1,"crit",1,51,30,8],
  ],
  Undine: [
    ["sk-0477",1,6,"pow",0,"eco",-13,10,6,3],
    ["sk-0475",1,6,"wise",2,"sure",15,17,8,3],
    ["sk-0476",1,6,"pow",1,"drain",-3,21,8,29],
    ["sk-0480",2,6,"wise",1,"heavy",7,24,18,19],
    ["sk-0481",2,7,"wise",0,"eco",-13,13,8,15],
    ["sk-0478",2,8,"wise",3,"sure",15,19,10,3],
    ["sk-0479",2,13,"wise",2,"crit",-3,23,28,12],
    ["sk-0485",3,9,"wise",0,"crit",-13,25,28,27],
    ["sk-0484",3,18,"pow",1,"drain",-13,21,8,22,0],
    ["sk-0482",3,18,"wise",3,"sure",15,31,18,3],
    ["sk-0483",3,20,"wise",2,"eco",-18,18,10,9],
    ["sk-0487",4,14,"wise",2,"sure",22,26,10,19],
    ["sk-0488",4,28,"wise",1,"sure",15,32,8,19,3],
    ["sk-0486",4,32,"wise",3,"crit",-3,33,30,9],
    ["sk-0489",4,37,"wise",0,"heavy",-7,34,12,0],
    ["sk-0491",5,24,"wise",1,"sure",21,34,18,32,3],
    ["sk-0490",5,44,"wise",2,"heavy",4,43,12,19],
  ],
  Ark: [
    ["sk-0111",1,7,"wise",0,"heavy",-4,17,8,19,3],
    ["sk-0125",1,14,"wise",2,"heavy",-7,16,8,16],
    ["sk-0110",1,17,"pow",3,"eco",-15,14,8,7,1],
    ["sk-0113",2,9,"wise",1,"heavy",-12,21,10,16],
    ["sk-0114",2,18,"wise",0,"heavy",-13,22,15,23],
    ["sk-0112",2,24,"wise",2,"eco",-15,21,8,19],
    ["sk-0115",3,24,"wise",3,"eco",-9,24,10,19],
    ["sk-0118",3,27,"wise",0,"heavy",-4,31,10,28],
    ["sk-0117",3,30,"wise",1,"eco",-15,26,12,19],
    ["sk-0116",3,30,"wise",2,"eco",-9,29,18,23],
    ["sk-0120",4,27,"wise",1,"drain",1,42,12,33],
    ["sk-0119",4,33,"wise",2,"drain",1,45,11,38],
    ["sk-0122",5,29,"wise",2,"sure",22,42,12,19],
    ["sk-0124",5,36,"wise",0,"crit",1,44,30,25],
    ["sk-0123",5,39,"wise",1,"eco",7,38,15,23],
    ["sk-0121",5,43,"wise",3,"drain",1,50,25,38],
    ["sk-0129",5,43,"wise",3,"drain",1,50,25,38],
  ],
  Oboro: [
    ["sk-0448",1,7,"pow",0,"eco",3,11,6,0],
    ["sk-0446",1,11,"wise",3,"crit",-23,23,28,6],
    ["sk-0447",1,21,"pow",1,"eco",-3,10,6,3],
    ["sk-0450",2,7,"wise",2,"drain",3,22,6,29],
    ["sk-0452",2,10,"pow",0,"sure",18,18,14,0,1],
    ["sk-0449",2,17,"wise",3,"crit",-3,20,30,9,2],
    ["sk-0451",2,21,"wise",1,"eco",-25,18,8,6],
    ["sk-0455",3,24,"pow",1,"eco",-3,15,15,17],
    ["sk-0453",3,38,"wise",3,"heavy",-8,42,8,15],
    ["sk-0454",3,47,"wise",2,"heavy",-25,39,10,0],
    ["sk-0459",4,15,"wise",0,"sure",18,32,12,27],
    ["sk-0456",4,24,"wise",3,"crit",13,35,30,9],
    ["sk-0457",4,29,"pow",2,"drain",3,38,18,34],
    ["sk-0458",4,38,"pow",1,"heavy",-17,33,8,6],
    ["sk-0824",5,41,"pow",1,"heavy",6,40,21,24],
  ],
  MelWhip: [
    ["sk-0574",1,7,"wise",2,"sure",15,19,12,9],
    ["sk-0575",1,10,"wise",1,"drain",-9,17,15,25],
    ["sk-0576",1,13,"pow",0,"eco",-19,10,16,6,2],
    ["sk-0573",1,13,"pow",3,"sure",5,16,16,9,1],
    ["sk-0787",2,8,"wise",3,"crit",-3,26,20,19],
    ["sk-0577",2,9,"wise",2,"eco",-19,12,22,9],
    ["sk-0579",2,9,"wise",0,"sure",9,22,22,12],
    ["sk-0785",2,15,"wise",0,"crit",4,22,26,12],
    ["sk-0578",2,18,"pow",1,"heavy",-23,21,16,6],
    ["sk-0580",3,19,"pow",3,"eco",-15,21,22,9],
    ["sk-0582",3,19,"wise",1,"sure",9,32,16,12],
    ["sk-0581",3,23,"pow",2,"crit",-22,26,30,15,0],
    ["sk-0585",4,21,"pow",1,"drain",12,32,14,42],
    ["sk-0586",4,31,"pow",0,"eco",4,28,30,9],
    ["sk-0583",4,37,"wise",3,"crit",1,40,30,6],
    ["sk-0584",4,44,"wise",2,"heavy",1,38,22,12],
    ["sk-0788",4,51,"pow",0,"heavy",-4,42,25,9],
    ["sk-0588",5,29,"wise",2,"drain",1,39,16,45],
    ["sk-0587",5,32,"pow",3,"sure",20,42,22,15],
    ["sk-0589",5,51,"wise",1,"sure",1,41,19,9],
    ["sk-0590",5,56,"wise",0,"crit",-12,40,30,24],
  ],
  Snegurochka: [
    ["sk-0477",1,7,"pow",0,"eco",-18,10,6,10],
    ["sk-0475",1,7,"wise",2,"sure",10,17,8,10],
    ["sk-0476",1,7,"pow",1,"drain",-8,21,8,36],
    ["sk-0480",2,7,"wise",1,"heavy",2,25,18,19],
    ["sk-0481",2,9,"wise",0,"eco",-18,13,8,22],
    ["sk-0478",2,9,"wise",3,"sure",10,19,10,10],
    ["sk-0742",2,11,"wise",1,"crit",2,20,30,3],
    ["sk-0479",2,15,"wise",2,"crit",-8,24,28,12],
    ["sk-0485",3,10,"wise",0,"drain",-18,25,18,44],
    ["sk-0482",3,20,"wise",3,"sure",10,32,18,3],
    ["sk-0484",3,21,"pow",1,"drain",-18,21,8,29,0],
    ["sk-0483",3,25,"wise",2,"eco",-23,19,10,9],
    ["sk-0743",3,25,"wise",2,"eco",-18,20,8,9],
    ["sk-0487",4,13,"wise",2,"sure",22,26,10,26],
    ["sk-0489",4,30,"wise",0,"eco",-8,27,12,7],
    ["sk-0488",4,31,"wise",1,"sure",10,33,8,19,3],
    ["sk-0744",4,36,"wise",3,"crit",-8,36,28,9],
    ["sk-0486",4,38,"wise",3,"crit",-8,34,30,9],
    ["sk-0491",5,27,"wise",1,"drain",8,34,18,45,3],
    ["sk-0490",5,51,"wise",2,"heavy",-1,44,12,19],
  ],
  Yaobikuni: [
    ["sk-0477",1,7,"pow",0,"eco",-18,10,12,3],
    ["sk-0475",1,7,"wise",2,"sure",10,17,14,3],
    ["sk-0476",1,7,"pow",1,"drain",-8,21,14,29],
    ["sk-0480",2,7,"wise",1,"heavy",2,24,24,19],
    ["sk-0481",2,9,"wise",0,"eco",-18,13,14,15],
    ["sk-0478",2,9,"wise",3,"sure",10,19,16,3],
    ["sk-0479",2,15,"wise",2,"crit",-8,23,30,12],
    ["sk-0485",3,11,"wise",0,"crit",-18,25,30,27],
    ["sk-0482",3,19,"wise",3,"sure",10,31,24,3],
    ["sk-0484",3,21,"pow",1,"drain",-18,21,14,22,0],
    ["sk-0483",3,24,"wise",2,"eco",-23,18,16,9],
    ["sk-0487",4,14,"wise",2,"sure",22,26,16,19],
    ["sk-0488",4,30,"wise",1,"sure",10,32,14,19,3],
    ["sk-0486",4,38,"wise",3,"crit",-8,33,30,9],
    ["sk-0489",4,44,"wise",0,"heavy",-12,34,18,0],
    ["sk-0491",5,25,"wise",1,"sure",16,34,24,32,3],
    ["sk-0490",5,50,"wise",2,"heavy",-1,43,18,19],
  ],
  Pixie: [
    ["sk-0260",1,6,"pow",0,"eco",6,8,6,3],
    ["sk-0259",1,6,"wise",2,"drain",6,13,6,22],
    ["sk-0258",1,9,"wise",3,"crit",-14,17,28,3],
    ["sk-0262",2,8,"wise",2,"sure",20,20,8,6],
    ["sk-0261",2,15,"wise",3,"heavy",-14,24,21,3],
    ["sk-0263",2,17,"pow",1,"eco",2,12,8,6],
    ["sk-0264",3,6,"wise",2,"heavy",6,21,8,24],
    ["sk-0266",3,21,"pow",0,"eco",-4,17,8,19],
    ["sk-0265",3,23,"wise",1,"crit",-14,30,22,15],
    ["sk-0267",4,18,"wise",3,"sure",14,28,25,9],
    ["sk-0270",4,23,"pow",0,"drain",-4,30,8,34,3],
    ["sk-0268",4,23,"wise",2,"sure",20,38,10,17],
    ["sk-0269",4,29,"wise",1,"crit",-14,38,28,19],
    ["sk-0274",5,29,"wise",2,"sure",22,35,12,24],
    ["sk-0272",5,30,"wise",1,"drain",2,45,12,34],
    ["sk-0273",5,31,"pow",0,"crit",6,40,28,19],
    ["sk-0271",5,63,"wise",3,"heavy",-14,52,25,0],
  ],
  Ghost: [
    ["sk-0065",1,10,"wise",1,"sure",11,14,6,9],
    ["sk-0066",1,13,"pow",0,"heavy",-20,14,6,3],
    ["sk-0077",1,14,"wise",2,"eco",-20,19,10,12],
    ["sk-0067",2,6,"wise",2,"crit",-18,22,26,3],
    ["sk-0068",2,12,"wise",1,"heavy",-8,17,6,17],
    ["sk-0078",2,15,"wise",3,"eco",2,17,10,12],
    ["sk-0069",2,24,"pow",0,"heavy",0,21,8,12],
    ["sk-0071",3,18,"wise",2,"crit",8,32,26,12],
    ["sk-0070",3,22,"wise",3,"heavy",-7,26,23,15],
    ["sk-0072",3,38,"pow",0,"heavy",-3,32,16,15],
    ["sk-0074",4,22,"pow",0,"drain",10,46,16,25],
    ["sk-0079",4,27,"wise",3,"crit",-13,41,30,9],
    ["sk-0080",4,28,"wise",1,"sure",11,34,23,24],
    ["sk-0073",4,34,"wise",2,"drain",2,34,16,34],
    ["sk-0084",5,23,"wise",1,"sure",18,39,23,19],
    ["sk-0076",5,38,"wise",2,"crit",13,43,30,12],
    ["sk-0075",5,47,"wise",3,"heavy",11,33,10,21],
  ],
  Monol: [
    ["sk-0513",1,7,"pow",0,"eco",-8,7,7,3],
    ["sk-0511",1,7,"wise",3,"sure",16,17,9,6],
    ["sk-0512",1,9,"pow",1,"eco",-18,10,7,3],
    ["sk-0516",2,10,"pow",1,"crit",-18,14,19,19],
    ["sk-0515",2,15,"wise",2,"crit",-8,25,23,15],
    ["sk-0514",2,22,"pow",3,"drain",-8,25,9,34],
    ["sk-0517",2,23,"pow",0,"crit",-18,23,21,15],
    ["sk-0520",3,14,"wise",1,"sure",16,21,9,9,2],
    ["sk-0519",3,18,"pow",2,"eco",2,14,7,3],
    ["sk-0518",3,25,"wise",3,"eco",-8,24,13,19],
    ["sk-0521",3,58,"pow",0,"heavy",-25,43,13,6],
    ["sk-0524",4,27,"wise",0,"sure",22,34,9,15,3],
    ["sk-0523",4,29,"pow",2,"crit",5,45,29,19],
    ["sk-0522",4,37,"wise",3,"sure",0,37,19,12],
    ["sk-0526",5,28,"pow",2,"eco",-8,33,19,12],
    ["sk-0525",5,28,"wise",3,"sure",13,45,19,24],
  ],
  Illumine: [
    ["sk-0040",1,8,"pow",0,"heavy",6,12,10,0],
    ["sk-0039",1,13,"pow",2,"eco",-11,13,12,3],
    ["sk-0053",1,20,"pow",3,"eco",-24,18,12,9],
    ["sk-0041",2,9,"wise",3,"heavy",-5,24,6,19,0],
    ["sk-0064",2,13,"pow",1,"eco",-21,15,12,3,0],
    ["sk-0042",2,25,"pow",2,"eco",-21,21,10,3,0],
    ["sk-0045",3,20,"pow",1,"eco",2,18,6,12],
    ["sk-0044",3,22,"wise",2,"drain",-21,27,10,34],
    ["sk-0046",3,23,"pow",0,"crit",-1,27,28,15,2],
    ["sk-0043",3,29,"pow",3,"crit",-5,31,28,6],
    ["sk-0054",4,16,"pow",1,"crit",-1,39,30,12],
    ["sk-0048",4,21,"pow",2,"sure",18,35,18,24],
    ["sk-0049",4,22,"pow",0,"drain",5,36,15,34,3],
    ["sk-0047",4,25,"pow",3,"sure",13,33,10,0],
    ["sk-0050",5,25,"pow",3,"drain",-1,41,12,22],
    ["sk-0052",5,39,"pow",0,"heavy",3,43,18,24,1],
    ["sk-0051",5,58,"pow",2,"heavy",-10,44,21,15],
  ],
  Golem: [
    ["sk-0292",1,15,"pow",2,"drain",-13,23,6,29],
    ["sk-0293",1,20,"pow",1,"crit",-13,19,22,3],
    ["sk-0294",1,20,"pow",0,"eco",-9,15,6,3],
    ["sk-0298",2,14,"pow",0,"sure",15,21,8,3],
    ["sk-0296",2,21,"pow",2,"sure",21,30,6,0],
    ["sk-0295",2,22,"wise",3,"drain",-13,30,8,25],
    ["sk-0297",2,29,"pow",1,"crit",-13,30,21,3],
    ["sk-0302",3,24,"pow",0,"sure",5,22,8,15],
    ["sk-0301",3,25,"pow",1,"sure",-1,26,18,3],
    ["sk-0300",3,41,"pow",2,"eco",-18,28,18,19,0],
    ["sk-0299",3,45,"pow",3,"heavy",-20,36,25,9],
    ["sk-0305",4,39,"pow",1,"sure",5,48,6,32],
    ["sk-0303",4,47,"pow",3,"crit",-15,45,28,15],
    ["sk-0306",4,54,"pow",0,"sure",4,50,18,0],
    ["sk-0304",4,59,"pow",2,"drain",-15,53,15,34],
    ["sk-0307",5,57,"pow",1,"crit",-17,56,28,15],
  ],
  Mitarashi: [
    ["sk-0402",1,13,"pow",0,"eco",-8,13,12,3],
    ["sk-0400",1,15,"pow",2,"crit",-18,21,30,9,0],
    ["sk-0401",1,22,"pow",1,"crit",-18,24,24,3],
    ["sk-0405",2,7,"wise",1,"heavy",-12,21,16,24],
    ["sk-0404",2,12,"wise",2,"sure",0,26,24,9],
    ["sk-0406",2,17,"pow",0,"eco",2,17,14,3],
    ["sk-0403",2,21,"wise",3,"sure",6,25,12,6],
    ["sk-0409",3,21,"pow",0,"drain",8,24,14,22],
    ["sk-0407",3,26,"pow",2,"crit",-8,35,30,12,0],
    ["sk-0408",3,27,"pow",1,"heavy",-25,26,12,9],
    ["sk-0411",4,36,"wise",2,"sure",16,43,18,0],
    ["sk-0413",4,38,"pow",0,"heavy",-3,35,16,19],
    ["sk-0410",4,40,"wise",3,"eco",2,33,16,9],
    ["sk-0412",4,44,"pow",1,"drain",-8,43,18,25],
    ["sk-0415",5,41,"wise",2,"sure",16,48,18,6],
    ["sk-0416",5,49,"pow",1,"crit",-2,45,30,21],
    ["sk-0414",5,64,"wise",3,"heavy",-14,50,24,19],
  ],
  Eiki: [
    ["eiki_o02",1,11,"pow",2,"heavy",-2,14,10,8],
    ["eiki_o01",1,15,"pow",0,"heavy",-17,22,12,17],
    ["eiki_o04",1,15,"pow",3,"eco",2,16,13,5,1],
    ["eiki_o05",1,22,"pow",1,"eco",2,15,10,5],
    ["eiki_o03",2,10,"wise",1,"sure",13,16,16,8],
    ["eiki_o10",2,17,"pow",2,"crit",-2,24,30,5,0],
    ["eiki_o06",2,24,"wise",3,"drain",2,25,10,27],
    ["eiki_o07",2,24,"pow",0,"eco",-8,22,14,5,1],
    ["eiki_o11",3,18,"pow",0,"drain",0,27,21,17],
    ["eiki_o08",3,24,"pow",1,"drain",5,30,12,33],
    ["eiki_o12",3,26,"pow",3,"crit",-8,33,30,11],
    ["eiki_o13",3,38,"pow",2,"heavy",-13,31,12,2],
    ["eiki_o14",4,38,"pow",1,"heavy",-15,34,23,11],
    ["eiki_o09",4,39,"pow",0,"crit",2,40,30,26],
    ["eiki_o15",4,41,"wise",2,"heavy",2,42,14,11],
    ["eiki_o16",5,32,"pow",3,"crit",-18,48,30,8],
    ["eiki_o17",5,36,"pow",1,"sure",22,46,23,2],
    ["eiki_o18",5,62,"pow",2,"heavy",-15,45,23,11],
  ],
  Dreamy: [
    ["sk-0040",1,8,"pow",0,"heavy",8,12,10,0],
    ["sk-0039",1,13,"pow",2,"eco",-9,13,12,3],
    ["sk-0053",1,20,"pow",3,"eco",-22,18,12,9],
    ["sk-0055",1,20,"pow",3,"eco",-19,18,12,9],
    ["sk-0041",2,9,"wise",3,"heavy",-3,24,6,19,0],
    ["sk-0064",2,13,"pow",1,"eco",-19,15,12,3,0],
    ["sk-0042",2,25,"pow",2,"eco",-19,21,10,3,0],
    ["sk-0045",3,20,"pow",1,"eco",4,18,6,12],
    ["sk-0044",3,22,"wise",2,"drain",-19,28,10,34],
    ["sk-0046",3,23,"pow",0,"crit",1,27,28,15,2],
    ["sk-0043",3,29,"pow",3,"crit",-3,32,28,6],
    ["sk-0054",4,16,"pow",1,"crit",1,39,30,12],
    ["sk-0048",4,21,"pow",2,"sure",20,35,18,24],
    ["sk-0049",4,22,"pow",0,"drain",7,36,15,34,3],
    ["sk-0047",4,25,"pow",3,"sure",15,33,10,0],
    ["sk-0050",5,25,"pow",3,"drain",1,41,12,22],
    ["sk-0052",5,39,"pow",0,"heavy",5,43,18,24,1],
    ["sk-0051",5,58,"pow",2,"heavy",-8,44,21,15],
  ],
  Kuromy: [
    ["kuromy_o02",1,12,"pow",1,"drain",-7,17,11,25],
    ["kuromy_o03",1,12,"wise",2,"heavy",2,19,8,9],
    ["kuromy_o10",1,14,"wise",3,"sure",7,16,12,9,1],
    ["kuromy_o01",1,15,"pow",0,"eco",-17,10,12,6,2],
    ["kuromy_o07",2,11,"wise",2,"eco",-17,12,18,9],
    ["kuromy_o11",2,11,"pow",0,"sure",11,22,18,12],
    ["kuromy_o04",2,21,"pow",1,"heavy",-20,21,12,6],
    ["kuromy_o19",2,26,"wise",3,"heavy",-10,21,12,6],
    ["kuromy_o05",3,21,"pow",1,"sure",11,32,12,12],
    ["kuromy_o08",3,22,"wise",3,"eco",-13,21,18,9],
    ["kuromy_o13",3,25,"wise",2,"crit",-20,26,30,15,0],
    ["kuromy_o20",3,32,"pow",0,"heavy",-9,28,10,12],
    ["kuromy_o06",4,24,"pow",1,"drain",14,32,10,42],
    ["kuromy_o12",4,34,"wise",0,"eco",6,28,27,9],
    ["kuromy_o15",4,37,"wise",2,"drain",9,38,18,22],
    ["kuromy_o14",4,39,"wise",3,"crit",3,40,30,6],
    ["kuromy_o16",5,35,"wise",3,"sure",22,42,18,15],
    ["kuromy_o17",5,41,"wise",2,"heavy",-2,39,12,36],
    ["kuromy_o09",5,53,"wise",1,"sure",3,41,15,9],
    ["kuromy_o18",5,59,"wise",0,"crit",-10,40,30,24],
  ],
  Zan: [
    ["sk-0591",1,13,"pow",3,"sure",8,20,11,5,1],
    ["sk-0592",1,13,"pow",0,"heavy",-20,22,10,17],
    ["sk-0797",1,20,"pow",1,"eco",0,15,8,5],
    ["sk-0594",2,15,"pow",2,"crit",-4,24,28,5,0],
    ["sk-0595",2,20,"pow",0,"sure",-2,27,12,5,1],
    ["sk-0593",2,22,"wise",3,"drain",0,25,8,27],
    ["sk-0799",3,22,"wise",1,"drain",3,30,10,33],
    ["sk-0798",3,23,"pow",3,"crit",-10,33,30,11],
    ["sk-0596",4,28,"pow",2,"eco",6,34,12,11],
    ["sk-0597",4,35,"pow",0,"drain",0,40,25,36],
    ["sk-0599",5,33,"pow",1,"sure",21,46,21,2],
    ["sk-0598",5,35,"pow",3,"heavy",-23,48,27,8],
  ],
  Yggdrasil: [
    ["sk-0575",1,8,"wise",1,"drain",-4,17,9,25],
    ["sk-0574",1,8,"wise",2,"heavy",7,19,6,9],
    ["sk-0576",1,10,"pow",0,"eco",-14,10,10,6,2],
    ["sk-0573",1,12,"pow",3,"sure",10,16,10,9,1],
    ["sk-0577",2,7,"wise",2,"eco",-14,12,16,9],
    ["sk-0579",2,8,"wise",0,"sure",14,22,16,12],
    ["sk-0578",2,15,"pow",1,"heavy",-18,21,10,6],
    ["sk-0580",3,16,"pow",3,"eco",-10,21,16,9],
    ["sk-0581",3,18,"pow",2,"crit",-17,26,30,15,0],
    ["sk-0582",3,18,"wise",1,"sure",14,32,10,12],
    ["sk-0585",4,20,"pow",1,"drain",17,32,8,42],
    ["sk-0586",4,28,"pow",0,"eco",9,28,25,9],
    ["sk-0583",4,32,"wise",3,"crit",6,40,30,6],
    ["sk-0584",4,39,"wise",2,"heavy",6,38,16,12],
    ["sk-0588",5,26,"wise",2,"drain",6,39,10,45],
    ["sk-0587",5,32,"pow",3,"sure",22,42,16,15],
    ["sk-0589",5,52,"wise",1,"sure",1,41,13,9],
    ["sk-0590",5,56,"wise",0,"crit",-12,40,30,24],
  ],
  Iblis: [
    ["sk-0111",1,7,"wise",0,"heavy",-4,17,14,12,3],
    ["sk-0125",1,15,"wise",2,"heavy",-7,16,14,9],
    ["sk-0110",1,17,"pow",3,"eco",-15,14,14,0,1],
    ["sk-0113",2,9,"wise",1,"heavy",-12,21,16,9],
    ["sk-0114",2,18,"wise",0,"heavy",-13,22,21,16],
    ["sk-0112",2,24,"wise",2,"eco",-15,21,14,12],
    ["sk-0115",3,24,"wise",3,"eco",-9,24,16,12],
    ["sk-0118",3,27,"wise",0,"heavy",-4,31,16,21],
    ["sk-0117",3,31,"wise",1,"eco",-15,26,18,12],
    ["sk-0116",3,31,"wise",2,"eco",-9,29,24,16],
    ["sk-0120",4,27,"wise",1,"drain",1,42,18,26],
    ["sk-0119",4,34,"wise",2,"drain",1,45,17,31],
    ["sk-0122",5,30,"wise",2,"sure",22,42,18,12],
    ["sk-0124",5,38,"wise",0,"crit",1,44,30,18],
    ["sk-0123",5,40,"wise",1,"eco",7,38,21,16],
    ["sk-0121",5,44,"wise",3,"drain",1,50,30,31],
    ["sk-0129",5,44,"wise",3,"drain",1,50,30,31],
  ],
  KenshiMocchi: [
    ["kenshimocchi_o01",1,15,"pow",0,"eco",-6,13,8,3],
    ["kenshimocchi_o02",1,17,"pow",2,"crit",-16,21,30,9,0],
    ["kenshimocchi_o04",1,17,"pow",2,"crit",-16,21,30,9,0],
    ["kenshimocchi_o05",1,22,"pow",1,"eco",-16,19,10,3],
    ["kenshimocchi_o11",2,9,"pow",1,"heavy",-9,21,12,24],
    ["kenshimocchi_o10",2,14,"pow",2,"sure",2,26,20,9],
    ["kenshimocchi_o03",2,27,"pow",0,"heavy",-2,21,10,3],
    ["kenshimocchi_o08",2,34,"wise",3,"heavy",-5,25,8,6],
    ["kenshimocchi_o07",3,22,"pow",0,"sure",18,24,10,12],
    ["kenshimocchi_o09",3,22,"pow",1,"eco",-21,21,8,9],
    ["kenshimocchi_o12",3,29,"pow",2,"crit",-6,35,30,12,0],
    ["kenshimocchi_o15",4,41,"pow",0,"heavy",-1,35,12,19],
    ["kenshimocchi_o16",4,53,"pow",2,"heavy",3,43,14,0],
    ["kenshimocchi_o13",4,60,"pow",1,"eco",-15,34,14,15],
    ["kenshimocchi_o14",4,61,"wise",3,"eco",-7,33,12,9],
    ["kenshimocchi_o18",5,54,"pow",2,"sure",7,48,14,6],
    ["kenshimocchi_o17",5,61,"pow",1,"crit",-6,45,30,21],
    ["kenshimocchi_o06",5,66,"wise",3,"heavy",-12,50,20,19],
  ],
  Suezo: [
    ["sk-0461",1,7,"wise",1,"drain",-20,13,6,18],
    ["sk-0462",1,7,"pow",0,"eco",-17,11,6,5],
    ["sk-0460",1,8,"pow",2,"crit",9,18,18,5,0],
    ["sk-0463",2,11,"wise",2,"crit",-7,20,28,14],
    ["sk-0465",2,15,"wise",0,"drain",-7,27,8,28],
    ["sk-0464",2,20,"pow",1,"eco",-20,18,8,11],
    ["sk-0468",3,9,"wise",1,"sure",11,19,10,18],
    ["sk-0467",3,14,"wise",2,"sure",17,22,8,8],
    ["sk-0466",3,23,"wise",3,"crit",-17,29,30,11],
    ["sk-0469",3,36,"pow",0,"drain",-22,31,10,28],
    ["sk-0471",4,20,"wise",2,"sure",11,33,25,8],
    ["sk-0470",4,22,"wise",3,"drain",-7,26,6,41],
    ["sk-0472",4,27,"pow",1,"sure",17,40,12,14],
    ["sk-0473",4,29,"wise",0,"drain",3,33,10,33],
    ["sk-0474",5,52,"wise",3,"heavy",-3,39,27,11],
  ],
  Kyubi: [
    ["sk-0005",1,7,"pow",0,"eco",-22,11,6,3],
    ["sk-0001",1,7,"wise",3,"eco",-12,13,8,6,0],
    ["sk-0003",1,15,"wise",2,"heavy",-1,15,8,0],
    ["sk-0004",1,20,"wise",1,"eco",-22,15,6,9],
    ["sk-0010",2,11,"pow",1,"crit",-12,17,20,15],
    ["sk-0009",2,15,"pow",2,"crit",-2,20,20,9],
    ["sk-0008",2,25,"pow",3,"eco",-12,15,10,6],
    ["sk-0018",3,7,"wise",0,"drain",-2,24,18,42,2],
    ["sk-0015",3,14,"wise",3,"sure",19,25,8,6],
    ["sk-0017",3,25,"wise",1,"drain",-2,25,8,34],
    ["sk-0016",3,32,"wise",2,"eco",-12,22,10,15],
    ["sk-0028",4,26,"wise",0,"sure",19,38,10,15,2],
    ["sk-0026",4,32,"pow",2,"eco",-2,27,10,6],
    ["sk-0025",4,33,"wise",3,"sure",19,44,18,12],
    ["sk-0027",4,36,"wise",1,"crit",4,38,28,6],
    ["sk-0035",5,20,"wise",3,"sure",9,45,27,15],
    ["sk-0037",5,32,"wise",0,"crit",4,40,30,19],
    ["sk-0002",5,45,"wise",2,"heavy",-7,42,10,6],
    ["sk-0036",5,58,"wise",1,"heavy",-2,41,12,6],
  ],
  Zilla: [
    ["bq-zilla-01",1,12,"pow",1,"eco"],
    ["bq-zilla-02",2,17,"pow",0,"crit"],
    ["bq-zilla-03",3,23,"wise",2,"sure"],
    ["bq-zilla-04",4,34,"wise",3,"drain"],
    ["bq-zilla-05",5,52,"pow",0,"heavy"],
  ],
  Orihime: [
    ["sk-0005",1,7,"pow",0,"eco",-23,11,6,3],
    ["sk-0001",1,7,"wise",3,"eco",-13,13,8,6,0],
    ["sk-0003",1,15,"wise",2,"heavy",-2,15,8,0],
    ["sk-0004",1,20,"wise",1,"eco",-23,15,6,9],
    ["sk-0010",2,11,"pow",1,"crit",-13,17,20,15],
    ["sk-0009",2,15,"pow",2,"crit",-3,20,20,9],
    ["sk-0008",2,25,"pow",3,"eco",-13,15,10,6],
    ["sk-0015",3,14,"wise",3,"sure",18,25,8,6],
    ["sk-0496",3,15,"wise",0,"drain",10,18,6,34,2],
    ["sk-0023",3,21,"wise",3,"sure",18,22,9,6],
    ["sk-0017",3,25,"wise",1,"drain",-3,25,8,34],
    ["sk-0016",3,32,"wise",2,"eco",-13,22,10,15],
    ["sk-0028",4,26,"wise",0,"sure",18,38,10,15,2],
    ["sk-0026",4,32,"pow",2,"eco",-3,27,10,6],
    ["sk-0025",4,33,"wise",3,"sure",18,44,18,12],
    ["sk-0027",4,36,"wise",1,"crit",3,38,28,6],
    ["sk-0035",5,24,"wise",3,"crit",0,45,30,15],
    ["sk-0037",5,32,"wise",0,"crit",3,40,30,19],
    ["sk-0002",5,45,"wise",2,"heavy",-8,42,10,6],
    ["sk-0036",5,58,"wise",1,"heavy",-3,41,12,6],
  ],
  Melody: [
    ["melody_o02",1,12,"pow",1,"drain",-7,17,11,25],
    ["melody_o03",1,12,"wise",2,"heavy",2,19,8,9],
    ["melody_o10",1,14,"wise",3,"sure",7,16,12,9,1],
    ["melody_o01",1,15,"pow",0,"eco",-17,10,12,6,2],
    ["melody_o11",2,11,"wise",2,"eco",-17,12,18,9],
    ["melody_o12",2,11,"wise",0,"sure",11,22,18,12],
    ["melody_o04",2,21,"pow",1,"heavy",-20,21,12,6],
    ["melody_o19",2,26,"wise",3,"heavy",-10,21,12,6],
    ["melody_o05",3,21,"pow",1,"sure",11,32,12,12],
    ["melody_o08",3,22,"wise",3,"eco",-13,21,18,9],
    ["melody_o13",3,25,"wise",2,"crit",-20,26,30,15,0],
    ["melody_o20",3,32,"pow",0,"heavy",-9,28,10,12],
    ["melody_o07",4,24,"wise",1,"drain",14,32,10,42],
    ["melody_o06",4,34,"pow",0,"eco",6,28,27,9],
    ["melody_o09",4,37,"wise",2,"drain",9,38,18,22],
    ["melody_o14",4,39,"wise",3,"crit",3,40,30,6],
    ["melody_o16",5,35,"wise",3,"sure",22,42,18,15],
    ["melody_o17",5,41,"wise",2,"heavy",-2,39,12,36],
    ["melody_o15",5,52,"wise",1,"sure",4,41,15,9],
    ["melody_o18",5,58,"wise",0,"crit",-10,40,30,24],
  ],
});
// 名前は上の型と同じ順。rank上限1〜5で攻撃に選ばれる枠の和集合。
const BEAT_QUEST_STORY_FOE_NAMES = Object.freeze({
  bq_story_1: ["Ham", "丘越えワン・ツー 横綱正拳 飛び蹴り 地下のおなら 大耳後ろ蹴り 大耳バックナックル 腹鼓大砲屁 横綱ドラゴンパンチ 横綱回し蹴り 丘越え飛び蹴り 暗けい 横綱バックナックル どすこい瞬撃 ドラゴンキック"], // 大きなハム
  bq_story_2: ["Mocchi", "草原もんた 親分ローリンモッチ もちき 草原のぺろりん 親分さくら吹雪 大あばれガッチョ モッチ砲 花冠ガッチャー 草原もっちゃん 親分超ローリン 超ガッチョ 草原の枝垂ざくら 親分大モッチ砲 大あばれもっさま いらいら宵闇ざくら 花冠もっさまん 草原の超モッチ砲"], // 大きなモッチー
  bq_story_3: ["Plant", "村はずれ根っこ 村はずれ種ガン ばちつっつき 道草ミツ 連続根っこ 種マシンガン 道草葉っぱブレード 道草フラワービーム 夜道の連続つっつき 道草花吹雪 忍び蒼花爆散 乱れ咲き コンビネーション 村はずれ捕食 ばちデスブルーム"], // 村はずれの手下
  bq_story_6: ["Spooky", "涙のソウルビーム 帳面ハンマー 墨ハトのおとしもの すてきステッキ 墨びっくり 泣きカード 涙のカード・クラブ 盗みの体当たり 帳面連続カード ドクロビーム 大パンチ グリンネーション 墨スリーセブン 泣きびっくりドクロ コンビネーション 墨大きなおとしもの 帳面RSF 運命のコイン 墨Woフォーチュン"], // 記録帳どろぼう
  bq_story_9: ["Tiger", "祭りのかみつき 自慢のひっかき 体当たり 祭りの雷撃 村一番影撃 自慢の冷気弾 広場のワンツー 祭りの回転アタック 超雷撃 自慢の雷撃コンボ コンビネーション 祭りのブリザード 村一番突き刺し 広場の落雷共鳴 祭りの終狼咆哮 自慢のブースト"], // 村1番の力自慢
  bq_story_11: ["Undine", "波止のムチ 霧のパラボラビーム 水玉つきさし 水玉大砲 ゲルコプター 水玉パラボラビーム ぷるぷる大砲 霧のゲルコプター げんこつ 水玉ビーム 大砲 しずくゲルコプター ぷるぷるビーム 霧の大砲 水玉ゲルコプター パラボラビーム しずく大砲"], // 波止のつぶ
  bq_story_12: ["Ark", "我が渦の真理を見よ 潮風よ断罪を下せ 海原を揺らせ 翔べ泡沫の刃よ 青き誓い寄せる願い 潮騒よ汚れを祓え 今こそ深き目醒め 蒼き渦よ咎を穿て 導け巻き潮の道標 裁きの渦よ下れ 海天の剣よ降り立て 祈れ潮路の環よ 巻貝よ奇跡を灯せ 泡よ還りて波となれ 海の慈悲よ示されよ 荒波に救いを与えよ 夜明けよ海を照らせ"], // 巻き潮の番人
  bq_story_13: ["Tiger", "帆綱かみつき 甲板のひっかき 体当たり 潮風の雷撃 荒波影撃 荒波冷気弾 力持ちワンツー 帆綱回転アタック 超雷撃 甲板の雷撃コンボ コンビネーション 潮風のブリザード 荒波突き刺し 力持ち落雷共鳴 帆綱終狼咆哮 荒波ブースト"], // 帆綱の力持ち
  bq_story_14: ["Oboro", "しおり根っこ しおり種ガン 本棚のつっつき ページミツ 連続根っこ 種マシンガン 栞の葉っぱブレード しおり連続つっつき 栞のフラワービーム ページ花吹雪 本棚の蒼花爆散 乱れ咲き 本棚の捕食 コンビネーション しおりデスブルーム"], // しおりさらい
  bq_story_15: ["MelWhip", "踊るグリーンライト 踊るスターボム 網目頭突き 踊る空中脳天撃 ライスシャワー 拍子のブレイズ 踊るメニーウィング 踊るウィング・翠 ぴろぴろ舌 網引き月面水爆 踊るメテオストーム 網目大玉転がし 踊るキャンディボム くるくる苺大噴 ヘビーレイン 網目のパピヨン ケーキ入刀 踊るアーク 網目レギオン 踊るコスモフルーツ 踊るオーロラハック"], // 網目の踊り手
  bq_story_16: ["Snegurochka", "アイスブレード 夢のアクアウェイブ アクアウィップ 綱鳴りアクアキッス スプラッシュ 夢のダブルバレッド 夢のプレゼント 寝息のアイスアロー 夢のブラッドミスト クリスタルレイン ドルフィンブロー 夢のアイスコフィン 夢のジングルベル 夢のアクアブラスト 夢のアクアウォール ホワイトストーム うたた寝聖夜 夢のアロー 寝息のアクアドーム 綱鳴りエレジー"], // 綱鳴りの番人
  bq_story_18: ["Yaobikuni", "矛先アイスブレード 潮のアクアウェイブ 矛先アクアウィップ 門番のアクアキッス スプラッシュ 潮のダブルバレッド 潮のアイスアロー 潮のブラッドミスト 門番のレイン ドルフィンブロー アイスコフィン 潮のアクアブラスト 潮のストーム 引き波アロー 潮のアクアウォール アクアドーム 水門のエレジー"], // 引き波の門番
  bq_story_21: ["Yaobikuni", "砂溝チョキ さくさく砂かき 大ばさみ土寄せ 潮干の足拍子 乾き砂のマラカス 浜辺ちきちき 砂紋の小太鼓 砂山はさみ囃子 泡立ちの熊手 渚の横斬り 二挺ばさみの歌 砂粒ロール 白波さらい 甲羅の砂時雨 渚の千本ばさみ 満潮の鋏囃子 砂堤の大崩し"], // 砂かきの大ガニ
  bq_story_23: ["Pixie", "枝先つつき 軒先ぴいぴい 巣草のこすれ声 瓦琴ぽろん 雨樋の口笛 瓦の蹴返し 巣立ちの合図 枯れ枝フェイント 小枝の拍子木 棟木のさえずり 巣梁急降下 煙突の反響歌 藁巻きの鳥笛 屋根裏の大合唱 天窓に響く羽音 棟から一突き 巣守りの朝鳴き"], // 屋根の巣作り鳥
  bq_story_24: ["Ham", "八段ワン・ツー ひと跳び正拳 飛び蹴り 八段おなら 三段後ろ蹴り 跳ねバックナックル 着地の大砲屁 八段ドラゴンパンチ ひと跳び回し蹴り 超飛び蹴り 三段暗けい 跳ね超裏拳 八段瞬撃 三段ドラゴンキック"], // 八段跳びのハム
  bq_story_25: ["Ghost", "坂風のソウルビーム つむじハンマー 坂風のおとしもの すてきステッキ 風まきびっくり つむじ風カード 坂道の体当たり 坂風のドクロビーム ぐるぐる連続カード 大パンチ コンビネーション スリーセブン つむじ風ドクロ 坂風の大おとしもの ぐるぐるRSF 風まき運命のコイン Woフォーチュン"], // つむじ風のゴースト
  bq_story_26: ["Monol", "殻角こつり 空き殻ぽこぽこ 間借りの小突き 波止爪がえし 貝の戸ノック 足音ヤドヤド 殻口ふさぎ 巻貝のこもり声 渦殻ヘッド 殻鳴りカスタ 貝背負いプレス 港の殻太鼓 殻の横車 貝殻座の大波 桟橋割りの殻 港湾の低音螺旋"], // 波止場の大ヤドカリ
  bq_story_27: ["Illumine", "荷紐の小咬み 札角ぺちん 荷札ぱたぱた 遠荷の呼び鈴 尾印スタンプ 蛇結びの尻尾 宛名の目くらし 札束のささめき 荷札ひっかけ 綴り紐の蛇笛 結束の牙 紙縒り巻き 締め札落とし 宛先なき輪唱 千札大しけ 巻荷の大締め 終着の封緘牙"], // 荷札の大蛇
  bq_story_29: ["Golem", "浜辺のびーるパンチ 浜辺のでこぴん キック 名人のビンタ 競走大ビンタ 砂浜の地震 荷運びアッパー 浜辺のハエたたき 合掌 名人のプレス 競走大でこぴん 荷運び大ハエタタキ 浜辺の竜巻アタック 大キック 名人のぐるぐる 競走掌打"], // 浜の荷運び名人
  bq_story_31: ["Mitarashi", "火の粉もんた 石畳ローリンモッチ もちき 火の粉ぺろりん 朝のさくら吹雪 石畳ガッチョ モッチ砲 火の粉ガッチャー かじり超ローリン 縄とりもっちゃん 縄とり枝垂ざくら 超ガッチョ 火の粉大モッチ砲 火の粉もっさま 朝の宵闇ざくら かじりもっさまん 跳ね火超モッチ砲"], // 火の粉かじり
  bq_story_32: ["Monol", "熱石体当たり 湯気のおんば 焼け石たおれこみ ひっかき 熱波トリオビームX 水路のわらわら 熱石針ぶっさし 超おんば 焼け石大たおれこみ 熱波トリオビームY 赤熱超針ぶっさし 熱波オーロラゲート ドリルアタック 熱波トリオビームZ 熱石クリムゾン 赤熱トリオビーム∞"], // 熱石の見張り
  bq_story_33: ["Eiki", "石段パンチ 熱爪体当たり かみつき 赤いしっぽビンタ 石段の火炎 煙突ひざげり 煙突の砂キック 石段かみつき投げ 熱爪パンチ 体当たり 石段しっぽビンタ 炎の体当たり 熱爪ひざげり 火牙かみつき投げ 火炎 赤いかみつき 煙突しっぽビンタ 石段ひざげり"], // 石段の火蜥蜴
  bq_story_34: ["Golem", "炉端のびーるパンチ 石積みでこぴん キック 火床ビンタ 腕試し大ビンタ 炉端の地震 炉端のアッパー 石積みハエたたき 合掌 火床プレス 腕試し大でこぴん 炉端の大ハエタタキ 石積み竜巻アタック 大キック 火床ぐるぐる 腕試し掌打"], // 炉端の石運び
  bq_story_35: ["Spooky", "煙道の毒ギリ 煙道のつき すす魔空弾 ドレイン 岩の連続魔空弾 とぐろにらみ すす毒ギリ 岩肌はたき 黒煙魔空弾 黒煙ドレイン ボディーブロー 煙道のくしざし とぐろ連続魔空弾 煙道のにらみ 岩肌回転アタック 黒煙毒ギリ 岩の魔空弾 岩のドレイン 煙道の連続魔空弾"], // 煙道の岩ヘビ
  bq_story_36: ["Dreamy", "かぶとパンチ 火花キック ヨーヨー 赤鉄ロケットパンチ 火花レーザー かぶとブレード 火花パンチ 鉄火のキック 鉄火のキャノン 鉄火のヨーヨー 火花ロケットパンチ 二連かぶとパンチ 赤鉄ヨーヨー 焼き角ブレード 火花の鉄キック 赤鉄ロケット拳 火花ブレード 鉄火のパンチ"], // 火花のかぶと
  bq_story_37: ["Kuromy", "鎖のパンチ 溶岩火炎 大鐘の灰キック 溶岩体当たり 鎖の熱い息 かみつき 鎖引きしっぽビンタ 羽根の雄叫び 鎖のひざげり 大鐘の火炎 溶岩灰キック 溶岩かみつき投げ 大鐘パンチ 大鐘の熱い息 鎖の雄叫び 羽根の火炎 火の山灰キック 溶岩熱い息 大鐘の雄叫び 火炎"], // 鎖を引く火トカゲ
  bq_story_39: ["Tiger", "鐘つきかみつき 火番のひっかき 体当たり 夕鐘の雷撃 火消し影撃 火消し冷気弾 見張りワンツー 鐘つき回転アタック 超雷撃 火番の雷撃コンボ コンビネーション 夕鐘のブリザード 火消し突き刺し 見張り落雷共鳴 鐘つき終狼咆哮 火消しブースト"], // 鐘つき台の火番
  bq_story_41: ["Pixie", "羽虫のはり手 羽虫のサンダー こずえのレイ ライトニング りん粉メガレイ 葉っぱハイキック 群れのなげキッス ヒールレイド 羽虫のバン こずえのギガレイ 羽虫の投げ飛ばし ギガサンダー りん粉ビッグバン 群れのギガ電撃 コズミックバン ファイトクラウド アストラルレイ"], // こずえの羽虫
  bq_story_42: ["Plant", "落ち葉しっぽキック 落ち葉の毒煙幕 枯れ葉かみつき かくれ口笛 牙きり 枯れ葉のまゆ糸 石下の毒煙幕 落ち葉の口笛 落ち葉くしざし かくれまゆ糸 枯れ葉の毒煙幕 石下の口笛 バックドロップ 枯れ葉きりもみ 落ち葉回転アタック"], // 落ち葉のかくれ虫
  bq_story_43: ["Mocchi", "寝ぼけポカポカ 根っこごっちん ポッコ 寝ごとニャーにゃー 根っこのメーム ねむねむぺったん すやすや子守歌 寝ぼけボンバ 根っこぐるぐる どんぐりポカポカ ごっちん ニャーにゃー すやすやメーム 寝ぼけポッコ 寝ごと子守歌 根っこぺったん 大ニャーにゃー"], // 根を揺らすやまね
  bq_story_44: ["Ham", "尾根のワン・ツー 山風正拳 飛び蹴り 山風のおなら 杖つき後ろ蹴り 山風バックナックル 尾根の大砲屁 山風ドラゴンパンチ 山風回し蹴り 超飛び蹴り 杖つき暗けい 木の実超裏拳 尾根の瞬撃 山風ドラゴンキック"], // 尾根渡りのハム
  bq_story_45: ["Undine", "川石アイスブレード 石のアクアウェイブ 川石アクアウィップ こだまアクアキッス スプラッシュ 石のダブルバレッド 石のアイスアロー 石のブラッドミスト ドルフィンブロー こだまレイン アイスコフィン 石のアクアブラスト 石のストーム 川石のアロー 石のアクアウォール アクアドーム 川瀬のエレジー"], // 川石の音まね
  bq_story_46: ["Zan", "葉陰のシフト かぎ爪レッグアーク シングルショット 葉棚ソニックナイフ 葉陰のダブルサマー 葉陰のブリッツ 木の葉フォルター 葉棚メテオドライブ 葉棚アサルトレイド ライジングレイヴ 葉棚ダークホウスト アクシズバレット"], // 葉棚のかぎ爪
  bq_story_47: ["Yggdrasil", "若葉の砂キック 木の葉息吹 根穴のパンチ 葉っぱ体当たり 根穴の雄叫び 森のにらみ かみつき 根穴のしっぽビンタ 葉っぱひざげり 若葉の吹雪 寝床のかみつき投げ 葉っぱパンチ 木の葉砂キック 根穴の息吹 森の雄叫び 体当たり 若葉のにらみ 木の葉吹雪"], // 根穴の葉トカゲ
  bq_story_49: ["Ghost", "角笛のソウルビーム 角笛ハンマー こだまおとしもの すてきステッキ 森風のびっくり 角笛のカード 庭番の体当たり こだまドクロビーム 呼び声連続カード 大パンチ コンビネーション スリーセブン 角笛のドクロ こだま大おとしもの 呼び声RSF 森風の運命のコイン Woフォーチュン"], // 呼び声の番人
  bq_story_51: ["Yaobikuni", "はさみ拍子 砂棚さらさら 横歩きばさみ 棚鳴りの泡 砂粒マラカス 二粒つぶて 砂ふるいの鈴 ひと棚くずし 砂市の手拍子 小ガニの挟み足 砂絹の波音 砂粒の大合奏 日照りの砂笙 横波の砂嵐 砂棚の盆踊り 琥珀の砂時計 砂楼の喝采"], // 砂棚の小ガニ
  bq_story_52: ["Spooky", "大売りソウルビーム 呼び込みハンマー 大売りおとしもの すてきステッキ 値切りびっくり 名人のカード 売り声のカード 大売り体当たり おまけの連続カード ドクロビーム 大パンチ グリンネーション 値切りスリーセブン 名人のドクロ コンビネーション 値切り大おとしもの おまけのRSF 運命のコイン 値切りフォーチュン"], // 呼び込み名人
  bq_story_53: ["Eiki", "日除けパンチ 砂布体当たり かみつき 日陰のしっぽビンタ 日除けの砂キック 日除けひざげり 日除けの砂の息 日除けかみつき投げ 砂まきパンチ 体当たり 砂布しっぽビンタ 砂まき体当たり 日陰のかみつき 幌ごとひざげり 砂キック 幌ごとかみつき 幌ごとしっぽビンタ 砂まきひざげり"], // 日除けの砂ヤモリ
  bq_story_54: ["Plant", "砂まきしっぽキック 砂まき毒煙幕 砂まきかみつき ひも食いまゆ糸 牙きり 水袋の砂煙 水袋の毒煙幕 砂まきまゆ糸 ひも食いくしざし ひも食い砂煙 砂中の毒煙幕 水袋のまゆ糸 バックドロップ ひも食いきりもみ 砂まき回転アタック"], // ひも食いの砂虫
  bq_story_55: ["Golem", "底鳴りパンチ 砂底クロー ズームパンチ 重い地雷針 砂底ニードルターン 低音ニードル 砂底大旋風 低音パンチ クロー 底鳴りズームパンチ 砂底地雷針 低音ニードルターン 重い大旋風 パンチ 低音クロー 低音ズームパンチ"], // 底鳴りの甲虫
  bq_story_56: ["Monol", "井桁ばさみ 井底のこだま つるべ落とし 井縁の横足 からから滑車 たらいの波紋 縄挟み打ち 井の底の唱和 石枠おとし 井筒の石琴 水脈ばさみ 水桶の大うねり 井桁割り 井鳴り七返し 地下水の大鋏 天までつるべ"], // 井戸わきの砂カニ
  bq_story_57: ["Iblis", "砂穴の雷撃 三つ尾冷気弾 砂穴のかみつき 超雷撃 砂けむりブリザード 土ほり遠ぼえ 三つ尾雷撃 風穴の冷気弾 風穴の超雷撃 土ほりブリザード 砂穴の遠ぼえ 風穴の雷撃 砂けむり冷気弾 砂けむり超雷撃 砂穴のブリザード 三つ尾遠ぼえ 砂けむり雷撃"], // 砂穴の三つ尾
  bq_story_59: ["Golem", "砂地のびーるパンチ 砂地のでこぴん キック 息合わせビンタ 踏んばり大ビンタ 砂地の地震 荷押しアッパー 砂地のハエたたき 合掌 息合わせプレス 踏んばり大でこぴん 荷押し大ハエタタキ 砂地の竜巻アタック 大キック 息合わせぐるぐる 踏んばり掌打"], // 荷の押し手
  bq_story_60: ["Oboro", "大地のしっぽキック 砂海の毒煙幕 砂海かみつき 低音の地鳴り 牙きり 地底のうねり 砂山の大あくび 大地のくしざし 低音の毒煙幕 砂山の地鳴り 砂山のうねり 砂海の大あくび 砂海バックドロップ 地底きりもみ 大地の回転アタック"], // ワーム
  bq_story_61: ["Kuromy", "岩陰のパンチ 岩陰の雷の息 稲光の砂キック 稲光体当たり 逆さ雷雄叫び かみつき 岩陰のしっぽビンタ 坂道のにらみ 稲光ひざげり 稲光の雷の息 逆さ雷砂キック 雷尾のかみつき投げ 稲光パンチ 坂道の雄叫び 岩陰のにらみ 坂道の雷の息 坂道の砂キック 岩陰の雄叫び 稲光のにらみ 雷の息"], // 岩陰の雷ヤモリ
  bq_story_62: ["Zan", "百脚の雨音 節足はじき 雨粒踏み 雨筋またぎ 二節返し 足鈴の行列 雨足の軍楽 石段の豪雨 峠裂きの牙 百足走り抜き 雷雲の最後足 土砂降り百連鼓"], // 雨鳴りの大ムカデ
  bq_story_63: ["Monol", "標石体当たり 標石のおんば 石かつぎたおれこみ ひっかき トリオビームX 白角わらわら 標石針ぶっさし 超おんば 白角大たおれこみ トリオビームY 白角超針ぶっさし 石積みゲート ドリルアタック トリオビームZ 標石クリムゾン トリオビーム∞"], // 標石かつぎ
  bq_story_64: ["Undine", "杖のアイスブレード 沢のアクアウェイブ 杖のアクアウィップ 清流のアクアキッス スプラッシュ 沢のダブルバレッド 沢のアイスアロー 沢のブラッドミスト ドルフィンブロー 清流のレイン アイスコフィン 沢のアクアブラスト 沢のストーム 沢水のアロー 沢のアクアウォール アクアドーム 白岩のエレジー"], // 沢渡りの番人
  bq_story_65: ["KenshiMocchi", "雷樋のかみつき 稲妻ひっかき 体当たり 断崖ワンツー 走り影撃 雷樋の回転アタック 稲妻雷撃コンボ 雷樋の超雷撃 コンビネーション 断崖突き刺し 走り落雷共鳴 稲妻かみつき 逆雷ひっかき 逆雷体当たり 走り雷撃 走りワンツー 雷樋の影撃 超雷撃"], // 雷樋の走り獣
  bq_story_66: ["Mitarashi", "炭火もんた 赤炭ローリンモッチ もちき 薪の山ぺろりん 炭火のさくら吹雪 火の玉ガッチョ モッチ砲 あばれガッチャー 炭火超ローリン 炭火もっちゃん 枝垂れ炎 赤炭ガッチョ 大モッチ火砲 薪割りもっさま 焚き火の宵闇ざくら 赤炭もっさまん 薪の山超モッチ砲"], // 薪置き場のあばれミタラシ
  bq_story_67: ["Pixie", "稲妻くちばし 雷光ビーム 雷羽ウェーブ 雷雲リバー 稲妻ハリケーン 稲妻かぎづめ 峠風のタイフーン ツバメの急降下 雷光フレイムビーム 雷羽ハリケーン ツバメのくちばし 雷雲ウェーブ 稲妻タイフーン 雷羽ビーム 稲妻ウェーブ くちばし 稲妻リバー"], // 脊の雷ツバメ
  bq_story_69: ["Golem", "峠のびーるパンチ 峠のでこぴん キック 大荷物ビンタ 山道の大ビンタ 峠の地震 荷降ろしアッパー 峠のハエたたき 合掌 大荷物プレス 山道の大でこぴん 峠の大ハエタタキ 峠の竜巻アタック 大キック 大荷物ぐるぐる 山道の掌打"], // 峠の荷降ろし
  bq_story_71: ["Ark", "銅線のしゃくり 欠け歯の舌打ち 火花カノン 空回りの唄 断線シンバル はぐれ歯の輪唱 接点火花雨 空軸の逆回転 導線の泣き弦 錆歯の通電音 電輪フーガ 割れ軸の絶叫 放電の輪舞曲 千歯の独奏 浮遊の空歯輪 断線の終止符 はぐれ星の雷輪"], // 導線のはぐれ歯車
  bq_story_72: ["KenshiMocchi", "方位歯の小突き 矢羽とび 小道の歯踏み 右向きの歯返し 左向き噛合い 指針の早足 道角の軸打ち 分岐の歯車音 道標の逆回し 旅路の分け目 曲がり角の牙 十字歯のはさみ 針路つらぬき 道を穿つ矢輪 千路の回転奏 終点の歯止め 星北の一文字 岐路の大合奏"], // 道しるべの歯車
  bq_story_73: ["Spooky", "時報のソウルビーム 振り子ハンマー 振り子おとしもの すてきステッキ 秒針のびっくり 時報のカード 振り子カード 鍵束体当たり 鍵束の連続カード ドクロビーム 大パンチ グリンネーション 時報のスリーセブン 振り子ドクロ コンビネーション 鍵束の大おとしもの 秒針のRSF 運命のコイン 振り子フォーチュン"], // 置き時計の小番
  bq_story_74: ["Ark", "歯車の真理を見よ 工具よ断罪を下せ 仕分け台を揺らせ 翔べ真鍮の刃よ 油まみれの誓い 油よ汚れを祓え 今こそ動き出せ 歯車よ咎を穿て 導け正しき箱へ 裁きの工具よ下れ 真鍮の剣よ降り立て 祈れ回転の環よ 工場よ奇跡を灯せ 鉄よ還りて歯となれ 時計番の慈悲を示せ 欠け歯に油を与えよ 灯よ工場を照らせ"], // 歯車の仕分け番
  bq_story_75: ["MelWhip", "電流グリーンライト 電流スターボム 伝線頭突き 引っぱり空中脳天撃 ライスシャワー 名札のブレイズ 電流メニーウィング 電流ウィング・翠 ぴろぴろ舌 糸巻き月面水爆 電流メテオストーム 伝線大玉転がし 伝線キャンディボム しびれ苺大噴 ヘビーレイン 伝線のパピヨン ケーキ入刀 電流アーク 伝線レギオン 電流コスモフルーツ 電流オーロラハック"], // 伝線の引き手
  bq_story_76: ["Monol", "案内板体当たり 矢印のおんば 紙巻きたおれこみ ひっかき トリオビームX 曲がり角わらわら 案内板針ぶっさし 超おんば 紙巻き大たおれこみ トリオビームY 矢印超針ぶっさし 案内板ゲート ドリルアタック トリオビームZ 案内板クリムゾン トリオビーム∞"], // 紙巻きの案内板モノリス
  bq_story_77: ["Suezo", "逆針のツバはき 逆針しっぽアタック ねじ巻きテレポート 秒針のテレパシー キッス かみつき 見張りのひとなめ 見張りのサイコ 逆針の熱視線 逆針ベロビンタ 秒針のクロノ 巻き戻し歌う ねじ丸かじり ラブインパクト 逆針の超熱視線"], // 逆針の見張り
  bq_story_79: ["Golem", "歯車のびーるパンチ 歯車でこぴん キック 番人のビンタ ぜんまい大ビンタ 歯車の地震 歯車アッパー 巻き上げハエたたき 合掌 ぜんまいプレス 歯車大でこぴん 番人の大ハエタタキ 番人の竜巻アタック 大キック 歯車ぐるぐる 巻き上げ掌打"], // ぜんまいの番人
  bq_story_81: ["Pixie", "夜羽のはり手 夜羽のサンダー 月夜のレイ ライトニング 霧夜のメガレイ 月夜のハイキック 夜羽のなげキッス ヒールレイド 月夜のバン 門前のギガレイ 月夜の投げ飛ばし ギガサンダー 夜羽のビッグバン 月夜のギガ電撃 コズミックバン ファイトクラウド アストラルレイ"], // 門前の夜羽ピクシー
  bq_story_82: ["Spooky", "灯影のソウルビーム 石橋ハンマー 影絵のおとしもの すてきステッキ 闇夜のびっくり 灯影のカード 影絵のカード 灯影の体当たり 石橋の連続カード ドクロビーム 大パンチ グリンネーション 灯影のスリーセブン 影絵のドクロ コンビネーション 石橋の大おとしもの 闇夜のRSF 運命のコイン 影絵のフォーチュン"], // 石橋の灯の影
  bq_story_83: ["Ghost", "名残のソウルビーム かすれたハンマー 忘れ名のおとしもの すてきステッキ 花持ちびっくり かすれたカード 忘れ名の体当たり 名残のドクロビーム 名残の連続カード 大パンチ コンビネーション スリーセブン かすれたドクロ 名残の大おとしもの 名残のRSF 花持ち運命のコイン Woフォーチュン"], // かすれた名前の影
  bq_story_84: ["Snegurochka", "露のアイスブレード 露のアクアウェイブ 露のアクアウィップ 露のアクアキッス スプラッシュ 露のダブルバレッド 朝露のプレゼント 露のアイスアロー 露のブラッドミスト クリスタルレイン ドルフィンブロー 露のアイスコフィン 露のジングルベル 露のアクアブラスト 露のアクアウォール ホワイトストーム 露の聖夜 渡し守のアロー 花びらアクアドーム 朝露のエレジー"], // 露の渡し守り
  bq_story_85: ["Kyubi", "白いひっかき 白い神域移動 霧の狐火 ひのこ 花隠し下駄蹴り 提灯投げ 白い提灯落とし 白尾のゆうわく 白い超狐火 霧のなめろう 花隠し火炎車 九重神眼 花隠し陽炎 白い神狐蒼火 霧の神光石火 花隠し炸裂気泡陣 白尾の煉獄九尾陣 八嵐天衝 霧の天河天翔"], // 花を隠す白い尾
  bq_story_86: ["Dreamy", "灯守りプラズマ ヴェノムエッジ グレネード 寝不足爆弾 エーテルアイス シールドバッシュ 夜ふかしスター まくらストレート アルカナフレア アサシンクロウ アサルトアロー バスターソード まくらノクターン ブレードダンス アルスマグナ 夜ふかしノヴァ まくらクロウ 寝不足レクイエム"], // 眠れない灯守り
  bq_story_87: ["Monol", "石穴の体当たり 穴鳴りおんば 岩戸たおれこみ ひっかき トリオビームX 守り手わらわら 石穴の針ぶっさし 超おんば 岩戸大たおれこみ トリオビームY 苔むす超針ぶっさし 石穴のゲート ドリルアタック トリオビームZ 石穴のクリムゾン トリオビーム∞"], // 石穴のまもり手
  bq_story_89: ["Spooky", "灯籠のソウルビーム 灯籠ハンマー 常夜灯おとしもの すてきステッキ 道のびっくり 灯籠のカード 道のカード・クラブ 苔むす体当たり 庭先の連続カード ドクロビーム 大パンチ グリンネーション 灯籠のスリーセブン 道のびっくりドクロ コンビネーション 庭先の大おとしもの 道のRSF 運命のコイン 常夜灯フォーチュン"], // 灯籠の見守り
  bq_story_91: ["Ghost", "月門のソウルビーム 月門のハンマー 月影のおとしもの すてきステッキ 夜影のびっくり 月門のカード 夜影体当たり 月影のドクロビーム 三日月連続カード 大パンチ コンビネーション スリーセブン 月門のドクロ 月影の大おとしもの 三日月RSF 夜影の運命のコイン Woフォーチュン"], // 月門の見張り影
  bq_story_92: ["Iblis", "夜鳥のビーム 宵闇ウェーブ 夜鳥のくちばし 火炎砲 星空ハリケーン 月光タイフーン 夜鳥のリバー 宵闇ビーム 石庭のウェーブ 星空火炎砲 月光ハリケーン 夜鳥のタイフーン 宵闇リバー ビーム 星空ウェーブ 月光火炎砲 夜鳥のハリケーン"], // 石庭の夜鳥
  bq_story_93: ["Ham", "影ワン・ツー 宿裏の正拳 飛び蹴り 影のおなら 忍び足後ろ蹴り 夜のバックナックル 宿裏の大砲屁 影ドラゴンパンチ 宿裏の回し蹴り 超飛び蹴り 忍び足暗けい 影超バックナックル 影瞬撃 裏戸ドラゴンキック"], // 宿裏の影ネズミ
  bq_story_94: ["KenshiMocchi", "夜番エッジもんた 足音もちき・リープ 足音空中もっちゃん 夜番ガッチャー 見回りホリゾンタル 足音リープ ガッチョスラント 夜番の枝垂れクロス もっさんスピン 足音もっさま 夜番ヴォーパル 見回りチェイン 足音ナイトメア 夜番サーキュラー 見回りテンペスト 足音スターバースト 足音ジ・エクリプス 黒桜吹雪"], // 夜番の足音
  bq_story_96: ["Golem", "荷棚パンチ 荷札キック ヨーヨー 木箱ロケットパンチ 荷締めブレード 荷棚のレーザー 荷札パンチ 裏階段キック 裏階段ヨーヨー 荷棚ロケットパンチ 荷棚ブレード 裏階段パンチ 木箱キック 木箱ヨーヨー 荷札ロケットパンチ 荷札ブレード"], // 荷棚の鎧
  bq_story_97: ["Zan", "譜面パンチ 黒鉄キック ヨーヨー 五線ロケットパンチ 五線ブレード 譜面レーザー 黒鉄キャノン 黒鉄パンチ 額縁キック 額縁ヨーヨー 譜面ロケットパンチ 譜面ブレード"], // 譜面棚を守る鎧
  bq_story_99: ["KenshiMocchi", "明け方エッジもんた 朝番もちき・リープ 朝番空中もっちゃん 明け方ガッチャー 交代のホリゾンタル 朝番リープ ガッチョスラント 交代の枝垂れクロス もっさんスピン 朝番もっさま 明け方ヴォーパル 交代のチェイン 朝番ナイトメア 明け方サーキュラー 交代のテンペスト 朝番スターバースト 朝番ジ・エクリプス 黒桜吹雪"], // 夜番への引き継ぎ
  bq_story_100: ["KenshiMocchi", "夜王のVの字斬り 月下の乱れ突き 居合斬り 黒騎士まっぷたつ 城門冥王剣 夜王の最終奥義 月下のVの字斬り 夜王の風神剣 乱れ突き 黒騎士居合斬り 城門まっぷたつ 夜王の冥王剣 月下の最終奥義 Vの字斬り 月下の雷神剣 黒騎士乱れ突き 城門居合斬り 風神剣"], // デュラハン
  bq_story_101: ["Monol", "五線体当たり 五線のおんば 足場のたおれこみ ひっかき 音階トリオビームX 譜面わらわら 五線針ぶっさし 超おんば 足場の大たおれこみ 音階トリオビームY 音符超針ぶっさし 音階オーロラゲート ドリルアタック 音階トリオビームZ 五線クリムゾン 音階トリオビーム∞"], // 譜面の足場の番
  bq_story_103: ["Spooky", "名札のソウルビーム 名札ハンマー 連絡棚おとしもの すてきステッキ 棚引きびっくり 名札のカード 連絡棚カード 棚引き体当たり お知らせ連続カード ドクロビーム 大パンチ グリンネーション 名札のスリーセブン 連絡棚ドクロ コンビネーション 棚引き大おとしもの 棚引きRSF 運命のコイン 連絡棚フォーチュン"], // 連絡棚の引き手
  bq_story_104: ["Golem", "荷台のびーるパンチ 荷台のでこぴん キック 足場ビンタ ゆっくり大ビンタ 荷台の地震 綱持ちアッパー 荷台のハエたたき 合掌 足場プレス ゆっくり大でこぴん 綱持ち大ハエタタキ 荷台の竜巻アタック 大キック 足場ぐるぐる ゆっくり掌打"], // 荷台の綱持ち
  bq_story_106: ["Kuromy", "黒栓体当たり 黒栓のおんば 灯り吸いわらわら 宿口のたおれこみ 宿口のトリオビーム ひっかき 黒栓針ぶっさし 黒栓のゲート 黒栓ドリルアタック 灯り吸いおんば 宿口のわらわら ふさぎ体当たり 黒栓たおれこみ 黒栓のトリオビーム オーロラゲート 宿口のおんば 黒栓のわらわら トリオビーム 宿口のゲート おんば"], // 宿口の黒栓
  bq_story_107: ["Ghost", "譜面のソウルビーム 譜面ハンマー 紙吹雪おとしもの すてきステッキ 楽譜びっくり 譜面のカード 棚さらい体当たり 紙吹雪ドクロビーム 棚さらい連続カード 大パンチ コンビネーション スリーセブン 楽譜びっくりドクロ 紙吹雪大おとしもの 棚さらいRSF 楽譜運命のコイン Woフォーチュン"], // 譜面棚をさらうゴースト
  bq_story_109: ["Ham", "支え板ワン・ツー 板返し正拳 飛び蹴り 現場のおなら 足場後ろ蹴り 塔のバックナックル 足場の大砲屁 足場ドラゴンパンチ 板返し回し蹴り 超飛び蹴り 足場暗けい 塔の超裏拳 支え板瞬撃 足場ドラゴンキック"], // 支え板の返し手
  bq_story_110: ["Zilla", "塔門の顎打ち 階段砕き 塔芯の咆哮 天に送る重奏 天塔の大踏撃"], // ギガロン
  bq_story_111: ["Pixie", "風脚のはり手 風脚のサンダー 突風レイ ライトニング 追い風メガレイ 手すりハイキック 風脚のなげキッス ヒールレイド 突風バン 高台のギガレイ 風脚の投げ飛ばし ギガサンダー 風脚のビッグバン 突風ギガ電撃 突風コズミックバン ファイトクラウド 突風アストラルレイ"], // 風脚の見張り
  bq_story_112: ["Orihime", "預かりひっかき 預かり神域移動 棚番の狐火 ひのこ 棚番の下駄蹴り 提灯投げ 預かり提灯落とし 音箱超狐火 棚番の求愛 預かり超狐火・星 棚番のなめろう 鍵守りの火炎車 九重神眼 棚番の陽炎 預かり神狐蒼火 棚番の神光石火 鍵守りの炸裂気泡陣 音箱煉獄九尾陣 八嵐天衝 棚番の天河天翔"], // 預かり棚の番
  bq_story_113: ["Monol", "風除け体当たり 夜風のおんば 窓枠たおれこみ ひっかき トリオビームX 夜窓のわらわら 風除け針ぶっさし 超おんば 窓枠大たおれこみ トリオビームY 廊下の超針ぶっさし 窓辺のゲート ドリルアタック トリオビームZ 風除けクリムゾン トリオビーム∞"], // 廊下の風除け
  bq_story_114: ["Illumine", "合図のプラズマ 渡りヴェノムエッジ グレネード エーテルアイス シールドバッシュ 合図のスター 渡りストレート アルカナフレア 渡りアサシンクロウ アサルトアロー 渡りバスターソード 渡りノクターン 渡りブレードダンス 送り火アルスマグナ クリムゾンノヴァ 渡りクロウ 灯火のレクイエム"], // 合図の渡り
  bq_story_115: ["Golem", "石壁のびーるパンチ 壁守りでこぴん キック こだまビンタ 通せんぼ大ビンタ 音返し地震 音返しアッパー 壁守りハエたたき 合掌 こだまプレス 通せんぼ大でこぴん 音返し大ハエタタキ 壁守り竜巻アタック 大キック こだまぐるぐる 通せんぼ掌打"], // 音返しの壁守り
  bq_story_116: ["Spooky", "黒影のソウルビーム 黒影のハンマー 影のおとしもの すてきステッキ 舞台裏びっくり 黒影のカード 影のカード・クラブ むしり体当たり 目印の連続カード ドクロビーム 大パンチ グリンネーション 黒影のスリーセブン 影のびっくりドクロ コンビネーション 目印の大おとしもの 舞台裏RSF 運命のコイン 影のフォーチュン"], // 戻り口の黒い影
  bq_story_119: ["Melody", "音叉こつん 調律のラ 息合わせの笛 弓先あいさつ 客席のざわめき 調子笛の列 音栓はじき 第一声の合図 指揮棒の追い打ち 重なる基準音 序奏のうねり 糸巻き締め上げ 開演ベルの和音 弓返しの切先 空席の応唱 星舞台の共鳴 弦と管の嵐 全楽器の目覚め 幕開きの大和声 千の音の第一声"], // 開演の音合わせ
  bq_story_120: ["Iblis", "黒翼のささめき 拍手なき幕開け 黒雷の予鈴 裂けた譜の残響 歓声のまぼろし 暗幕の雷鳴 黒譜を縫う雷 千翼に満つ雷 忘れ唄の葬列 渦巻く黙祷 夜天の裂け目 星喰いの哀歌 天にほどける翼 終幕の黒雷 黒翼の大終止 天穹の独唱 休符に還る世界"], // ムー
});
const beatQuestStoryFoeOriginals = (() => {
  const cache = new Map();
  return (bossId, sp, kind) => {
    if (kind !== 'boss' || typeof bossId !== 'string' || !Object.hasOwn(BEAT_QUEST_STORY_FOE_NAMES, bossId)) return null;
    const [type, titles] = BEAT_QUEST_STORY_FOE_NAMES[bossId];
    if (sp !== type) return null;
    if (!cache.has(bossId)) {
      const names = titles.split(' '), no = bossId.slice('bq_story_'.length);
      cache.set(bossId, Object.freeze(BEAT_QUEST_STORY_FOE_SCORES[type].map(([chartId, rank, power, kind, range, habit, hit, guts, crit, gd, moveTo], i) =>
        Object.freeze({ id: 'bq-story-' + no + '-' + chartId, name: names[i], chartId, rank, power, kind, dist: Object.freeze([range]), habit,
          ...(hit == null ? {} : { hit, guts, crit, gd }), ...(moveTo == null ? {} : { moveTo }) }))));
    }
    return cache.get(bossId);
  };
})();
// 第40話 ヒノトリは絵を替えても技はヒノトリの表のまま(2026-12-22)
const BEAT_QUEST_LOOK_TECH_OF = Object.freeze({ BqStory40: 'BqPhoenix' });
const beatQuestFoeLookTechById = (id) => { for (const L of Object.values(BEAT_QUEST_FOE_LOOK_TECHS)) { const t = L.find((x) => x.id === id); if (t) return t; } return null; };
// ビークエ内だけのフロリエルの札。共通のマスモン技表と技IDは変えない。
// 旧17枠を決め打ちのIDで対応させる。18枠目を増やすと種族の能力比・敵の技抽選が変わる。
// 通常9段目は既存の武器の流れのまま。武器と同様、名前の正本は本編の通常9・固有9。
const BEAT_QUEST_FLORIEL_SELF_MOTION = Object.freeze({
  'sk-0125':'n1', 'sk-0111':'n2', 'sk-0110':'n3', 'sk-0113':'u2', 'sk-0114':'n4',
  'sk-0112':'u1', 'sk-0115':'u3', 'sk-0118':'n5', 'sk-0117':'n6', 'sk-0116':'u4',
  'sk-0120':'n8', 'sk-0119':'u5', 'sk-0122':'u6', 'sk-0124':'n7', 'sk-0123':'u7',
  'sk-0121':'u8', 'sk-0129':'u9',
});
const beatQuestFlorielSelfCard = (t, names) => {
  const motion = BEAT_QUEST_FLORIEL_SELF_MOTION[t.id], name = motion && names?.[motion[0]]?.[Number(motion[1]) - 1];
  // 表示・演出のみ専用化。種類・効果・同名技の保存読み替えには元の比較名を渡す。
  return name ? { ...t, name, bqRuleName:t.name, florielMotion:motion } : t;
};
const beatQuestTechRuleName = t => t?.bqRuleName ?? t?.name;
let beatQuestFlorielSelfCache = null;
const beatQuestTechsOf = (sp) => {
  const shared = beatQuestTechTable()[sp], list = Array.isArray(shared) ? shared : [];
  const names = sp === 'Floriel' && typeof beatQuestWeaponNamesOf === 'function' && beatQuestWeaponNamesOf(sp);
  if (names && (beatQuestFlorielSelfCache?.list !== list || beatQuestFlorielSelfCache.n !== names.n || beatQuestFlorielSelfCache.u !== names.u)) {
    beatQuestFlorielSelfCache = { list, n:names.n, u:names.u, rows:list.map(t => beatQuestFlorielSelfCard(t, names)) };
  }
  return [...(names ? beatQuestFlorielSelfCache.rows : list), ...(BEAT_QUEST_MUSIC_TECHS[sp] || [])];
};
// 技表にも味方モンスターの表にもいない子(ジャック)の名前と絵。ジャックは敵の絵しか無いので、その絵を使う(描き方がほかの立ち絵とそろわない・報告済み)
const BEAT_QUEST_EXTRA_MONS = Object.freeze({
  // 第60話の見た目だけ。戦闘の種族・技と仲間の一覧には使わない。
  Worm: Object.freeze({ id: 'Worm', name: 'ワーム', imgUrl: typeof MF_WORM_IMG === 'string' ? MF_WORM_IMG : 'images/monsters/worm.png', faceIconUrl: typeof MF_WORM_FACE_ICON === 'string' ? MF_WORM_FACE_ICON : 'images/monster-icons/face/worm.png' }),
  // 第10章の山場の見た目だけ。戦いの種族や技、仲間にできる子は変えない。
  Henger: Object.freeze({ id: 'Henger', name: 'ヘンガー', imgUrl: typeof MF_HENGER_IMG === 'string' ? MF_HENGER_IMG : 'images/monsters/henger.png', faceIconUrl: typeof MF_HENGER_FACE_ICON === 'string' ? MF_HENGER_FACE_ICON : 'images/monster-icons/face/henger.png' }),
  DarkHenger: Object.freeze({ id: 'DarkHenger', name: 'ダークヘンガー', imgUrl: typeof HYBRID_C038_IMG === 'string' ? HYBRID_C038_IMG : 'images/monsters/c038.png', faceIconUrl: typeof HYBRID_C038_FACE_ICON === 'string' ? HYBRID_C038_FACE_ICON : 'images/monster-icons/face/c038.png' }),
  Durahan: Object.freeze({ id: 'Durahan', name: 'デュラハン', imgUrl: typeof MF_DURAHAN_IMG === 'string' ? MF_DURAHAN_IMG : 'images/monsters/durahan.png', faceIconUrl: typeof MF_DURAHAN_FACE_ICON === 'string' ? MF_DURAHAN_FACE_ICON : 'images/monster-icons/face/durahan.png' }),
  // 第11章の山場の見た目だけ。戦いの種族や技、仲間にできる子は変えない。
  Gigalon: Object.freeze({ id: 'Gigalon', name: 'ギガロン', imgUrl: typeof HYBRID_C065_IMG === 'string' ? HYBRID_C065_IMG : 'images/monsters/c065.png', faceIconUrl: typeof HYBRID_C065_FACE_ICON === 'string' ? HYBRID_C065_FACE_ICON : 'images/monster-icons/face/c065.png' }),
  Jack: Object.freeze({ id: 'Jack', name: 'ジャック', imgUrl: 'images/enemies/jack.png', faceIconUrl: 'images/raid/jack-icon.png', baseGuts: 130 }),
  // ビートクエストだけの敵(設計 PLAN.md §E-3・2026-12-12 チャッピー作の全身の絵・色替えの型は images-enemy.js の BEAT_QUEST_FOE_DYE_MASKS)。
  //   味方には選べない(パーティの候補は技表と ALL_PLAYER_MONSTERS から)。baseGuts は素早さの元。
  //   絵の場所(?v= つき)は data/images/images-enemy.js の定数。部品だけを読む検査でも動くよう、無いときは素の場所
  BqDrum: Object.freeze({ id: 'BqDrum', name: '太鼓の付喪神', imgUrl: typeof BQ_TSUKUMO_DRUM_IMG === 'string' ? BQ_TSUKUMO_DRUM_IMG : 'images/monsters/bq-tsukumo-drum.png', baseGuts: 140 }),
  BqHarp: Object.freeze({ id: 'BqHarp', name: 'ハープの付喪神', imgUrl: typeof BQ_TSUKUMO_HARP_IMG === 'string' ? BQ_TSUKUMO_HARP_IMG : 'images/monsters/bq-tsukumo-harp.png', baseGuts: 125 }),
  BqTrumpet: Object.freeze({ id: 'BqTrumpet', name: 'ラッパの付喪神', imgUrl: typeof BQ_TSUKUMO_TRUMPET_IMG === 'string' ? BQ_TSUKUMO_TRUMPET_IMG : 'images/monsters/bq-tsukumo-trumpet.png', baseGuts: 150 }),
  BqOrgan: Object.freeze({ id: 'BqOrgan', name: 'オルガンの怪物', imgUrl: typeof BQ_ORGAN_IMG === 'string' ? BQ_ORGAN_IMG : 'images/monsters/bq-organ.png', baseGuts: 95 }),
  BqMimic: Object.freeze({ id: 'BqMimic', name: 'ミミック', imgUrl: typeof BQ_MIMIC_IMG === 'string' ? BQ_MIMIC_IMG : 'images/monsters/bq-mimic.png', baseGuts: 120 }),
  BqNoise: Object.freeze({ id: 'BqNoise', name: '音を食べる影', imgUrl: typeof BQ_NOISE_IMG === 'string' ? BQ_NOISE_IMG : 'images/monsters/bq-noise.png', baseGuts: 160 }),
  BqBandMember: Object.freeze({ id: 'BqBandMember', name: '黒い楽団の団員', imgUrl: typeof BQ_BLACKBAND_MEMBER_IMG === 'string' ? BQ_BLACKBAND_MEMBER_IMG : 'images/monsters/bq-blackband-member.png', baseGuts: 130 }),
  BqConductor: Object.freeze({ id: 'BqConductor', name: '黒い楽団の指揮者', imgUrl: typeof BQ_BLACKBAND_CONDUCTOR_IMG === 'string' ? BQ_BLACKBAND_CONDUCTOR_IMG : 'images/monsters/bq-blackband-conductor.png', baseGuts: 125 }),
  // 第2章の章のボス グジラ(2026-12-13)。絵は今ある MF_ZILLA_IMG(カードバトルと同じ全身・新しい絵は作らない)。味方には選べない
  Zilla: Object.freeze({ id: 'Zilla', name: 'グジラ', imgUrl: typeof MF_ZILLA_IMG === 'string' ? MF_ZILLA_IMG : 'images/monsters/zilla.png', faceIconUrl: typeof MF_ZILLA_FACE_ICON === 'string' ? MF_ZILLA_FACE_ICON : 'images/monster-icons/face/zilla.png', baseGuts: 100 }),
  BqScore: Object.freeze({ id: 'BqScore', name: '楽譜の化身', imgUrl: typeof BQ_SCORE_AVATAR_IMG === 'string' ? BQ_SCORE_AVATAR_IMG : 'images/monsters/bq-score-avatar.png', baseGuts: 110 }),
  // 第40話の絵と顔だけ。戦いの種族は Iblis のまま。
  BqPhoenix: Object.freeze({ id: 'BqPhoenix', name: 'ヒノトリ', imgUrl: typeof MF_PHOENIX_IMG === 'string' ? MF_PHOENIX_IMG : 'images/monsters/phoenix.png', faceIconUrl: typeof MF_PHOENIX_FACE_ICON === 'string' ? MF_PHOENIX_FACE_ICON : 'images/monster-icons/face/phoenix.png', baseGuts: 100 }),
  // 第3章の山場の敵の見た目だけ(2026-12-19 ぽっけ作)。戦いの種族(技・曲・丈夫さ)は BEAT_QUEST_STORY_FOES の sp のまま、絵だけをここから引く(look)。
  //   技表に無いので、味方・手下・今週のボスの候補には出ない
  BqSandShelfCrab: Object.freeze({ id: 'BqSandShelfCrab', name: '砂棚の小ガニ', imgUrl: typeof BQ6_SAND_SHELF_CRAB_IMG === 'string' ? BQ6_SAND_SHELF_CRAB_IMG : 'images/monsters/bq6-sand-shelf-crab.png', baseGuts: 100 }),
  BqSandCrab: Object.freeze({ id: 'BqSandCrab', name: '砂かきの大ガニ', imgUrl: typeof BQ3_SAND_CRAB_IMG === 'string' ? BQ3_SAND_CRAB_IMG : 'images/monsters/bq3-sand-crab.png', baseGuts: 100 }),
  BqNestBird: Object.freeze({ id: 'BqNestBird', name: '屋根の巣作り鳥', imgUrl: typeof BQ3_NEST_BIRD_IMG === 'string' ? BQ3_NEST_BIRD_IMG : 'images/monsters/bq3-nest-bird.png', baseGuts: 100 }),
  BqHermitCrab: Object.freeze({ id: 'BqHermitCrab', name: '波止場の大ヤドカリ', imgUrl: typeof BQ3_HERMIT_CRAB_IMG === 'string' ? BQ3_HERMIT_CRAB_IMG : 'images/monsters/bq3-hermit-crab.png', baseGuts: 100 }),
  BqTagSerpent: Object.freeze({ id: 'BqTagSerpent', name: '荷札の大蛇', imgUrl: typeof BQ3_TAG_SERPENT_IMG === 'string' ? BQ3_TAG_SERPENT_IMG : 'images/monsters/bq3-tag-serpent.png', baseGuts: 100 }),
  // 物語の山場の敵の見た目だけ(2026-12-22)。話の番号ごとに1枚(BEAT_QUEST_STORY_ART・images-enemy.js)。技表に無いので、味方・手下・今週のボスの候補には出ない
  ...(typeof BEAT_QUEST_STORY_ART === 'object' && BEAT_QUEST_STORY_ART ? Object.fromEntries(Object.keys(BEAT_QUEST_STORY_ART).map((no) => [`BqStory${no}`, Object.freeze({ id: `BqStory${no}`, name: '', imgUrl: BEAT_QUEST_STORY_ART[no], faceIconUrl: BEAT_QUEST_STORY_FACE[no], baseGuts: 100 })])) : {}),
  // 第120話の戦闘絵のみ。技は3姿とも同じ種族。戻りかけの絵が届くまでは覚醒の絵を縮める。
  BqMoo: Object.freeze({ id: 'BqMoo', name: 'ムー', imgUrl: 'images/enemies/moo.png', baseGuts: 100 }),
  BqAwakeMoo: Object.freeze({ id: 'BqAwakeMoo', name: 'ムー', imgUrl: 'images/enemies/awakened-moo.png', baseGuts: 100 }),
  BqFadingMoo: Object.freeze({ id: 'BqFadingMoo', name: 'ムー', imgUrl: 'images/enemies/moo-final.png', baseGuts: 100 }), // 第120話の最後の姿(表示名は「ムー」だけ・社長 12/19)
});
// 新しい敵を使う所(設計 §E-3 の表)。章の山場の戦いは物語の会話が話ごとに決める(第1章の台本がデータに入るときに、ここから引く)。
//   遠征ですでに使っている所: ミミック戦はいつも宝箱(BEAT_QUEST_MIMIC_SP)・手下のまれな顔ぶれに音を食べる影(BEAT_QUEST_RARE_MINION)
const BEAT_QUEST_FOE_USE = Object.freeze({
  BqDrum: '第1章の中ボス・第11章(闇)',
  BqHarp: '第2章の中ボス・第11章',
  BqTrumpet: '第7章の中ボス・第11章',
  BqOrgan: '第8章の中ボス・第11章',
  BqMimic: '全章のミミック戦・第3章の中ボス(大)',
  BqNoise: '全章のまれな手下・第9章の手下',
  BqBandMember: '第10・11章の手下',
  BqConductor: '第10章の中ボス',
  BqScore: '深層の番人(10階ごと)',
  Zilla: '第2章の章のボス(第10話の山場)',
});
const BEAT_QUEST_MIMIC_SP = 'BqMimic';
const BEAT_QUEST_RARE_MINION = Object.freeze({ sp: 'BqNoise', rate: 0.1 }); // 手下の1割が音を食べる影
const beatQuestMonOf = (sp) => (typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[sp]) || BEAT_QUEST_EXTRA_MONS[sp] || null;
// 技はレベルで覚えない(r1213-001 追記1・2: レベルは体力と攻撃の土台だけ。強い技ほど難しい譜面で、腕前が初めから効く)。
//   その子自身の技は全部初めから使える。BEAT_QUEST_RANK_LV は古い呼び方のために残す(もう縛りには使わない)
const BEAT_QUEST_RANK_LV = Object.freeze({ 1: 1, 2: 5, 3: 12, 4: 22, 5: 35 });
// 自身のわざと武器のわざが同じ名前のときは、武器の方に1つにまとめる(社長 12/14・r1213-001 追記41)。
//   武器の通常・固有・伝説の枠は、その子自身のわざと同じ名前の並び(HERO_ATK_NAMES・unique.names)から選ばれているので、同じ名前が2つ候補に出ないようにする。
//   武器を外せば自身のわざに戻る(保存は書き換えない・beatQuestLoadout が読むときに読み替える)
const beatQuestExtraTechs = (extra) => (Array.isArray(extra) ? extra.filter(Boolean) : []);
// その子自身のわざは初めの2つだけ(r1215-012・TECH-LEARN-PLAN.md §12-1)。ほかのわざは持っている武器(メイン・サブ)から入る。
//   2つ = 通常の流れ(HERO_ATK_NAMES)の段1・段2 と同じ名前の技表のわざ。技表に無い分はランク1を威力の小さい順で埋める(どれも技表の id = 今の保存のまま)。
//   武器を持てない子(ジャック・敵だけの子)は今のまま全部
// この4組だけ同じ技として照合する。画面名と保存IDは元のまま。似た別名や強化版はまとめない。
const beatQuestTechNameKey = (name) => {
  switch (name) {
    case 'ワン・ツー': return 'ワンツー';
    case 'ハエたたき': return 'ハエタタキ';
    case '針ぶっさし': return '針ぶっ刺し';
    case '超おんば': return '超おんぱ';
    default: return name;
  }
};
const beatQuestTechMatchKey = t => beatQuestTechNameKey(beatQuestTechRuleName(t));
const BEAT_QUEST_OWN_TECH_N = 2;
const BEAT_QUEST_OWN_TECH_IDS = {}; // 種族 → 自身の2つの id(使う時に作ってためる)
const beatQuestOwnTechs = (sp) => {
  const all = beatQuestTechsOf(sp);
  const names = typeof beatQuestWeaponNamesOf === 'function' ? beatQuestWeaponNamesOf(sp) : null;
  if (!names) return all;
  if (!BEAT_QUEST_OWN_TECH_IDS[sp]) {
    const out = [];
    for (const n of names.n.slice(0, BEAT_QUEST_OWN_TECH_N)) { const o = all.find((t) => Number(t.rank) === 1 && beatQuestTechMatchKey(t) === beatQuestTechNameKey(n)); if (o && !out.includes(o)) out.push(o); }
    const r1 = all.filter((t) => Number(t.rank) === 1 && !out.includes(t)).sort((a, b) => a.power - b.power);
    while (out.length < BEAT_QUEST_OWN_TECH_N && r1.length) out.push(r1.shift());
    BEAT_QUEST_OWN_TECH_IDS[sp] = out.map((t) => t.id);
  }
  return all.filter((t) => BEAT_QUEST_OWN_TECH_IDS[sp].includes(t.id));
};
// 同じ名前の武器の技は、候補だけを1つに絞る。武器・熟練・技IDは変更しない。
const beatQuestWeaponTechChoices = (extra) => {
  const list = beatQuestExtraTechs(extra), best = new Map(), used = new Set();
  const power = (t) => Number.isFinite(t.power) ? t.power : 0;
  const stage = (t) => Number.isFinite(t.stage) ? t.stage : beatQuestTechRank(t);
  const better = (a, b) => (power(a) - power(b) || stage(a) - stage(b) || beatQuestTechStars(a) - beatQuestTechStars(b) || Number(!!b.sub) - Number(!!a.sub)) > 0;
  // 完全同点は先にある方。元の並びはメイン、サブ1、サブ2、サブ3(beatQuestWeaponTechsFor)。
  for (const t of list) { const key = beatQuestTechMatchKey(t) || t.id, old = best.get(key); if (!old || better(t, old)) best.set(key, t); }
  return list.filter((t) => {
    if (best.get(beatQuestTechMatchKey(t) || t.id) !== t || used.has(t.id)) return false;
    used.add(t.id); return true;
  });
};
const beatQuestLearnedTechs = (sp, lv, extra = null) => {
  const ex = beatQuestWeaponTechChoices(extra), names = new Set(ex.map((t) => beatQuestTechMatchKey(t)));
  return [...beatQuestOwnTechs(sp).filter((t) => !names.has(beatQuestTechMatchKey(t))), ...ex];
};
// いま装備していて同名で隠れた技だけ、使う時に代表へ読み替える。外した武器の技は従来どおり読まない。
const beatQuestTechSelection = (sp, lv, extra) => {
  const choices = beatQuestLearnedTechs(sp, lv, extra);
  const byId = new Map(choices.map((t) => [t.id, t]));
  const weaponsByName = new Map(choices.filter((t) => t.from === 'weapon').map((t) => [beatQuestTechMatchKey(t), t]));
  const original = new Map([...beatQuestTechsOf(sp), ...beatQuestExtraTechs(extra)].map((t) => [t.id, t]));
  const read = (id) => byId.get(id) || weaponsByName.get(beatQuestTechMatchKey(original.get(id))) || null;
  return { byId, read };
};
// 付ける4つ(何も選んでいない時だけ自動)。おすすめは今までどおり Lv の目安(BEAT_QUEST_RANK_LV)の内から威力の大きい順に、型がかぶらないように
//   (強い技は自分で選べば Lv.1 から付く。自動で付く強さは変えない = 遠征の釣り合いを変えない)。extra … 持っている専用武器の技(いつも候補)
const beatQuestAutoTechs = (sp, lv, extra = null) => {
  const fits = (t) => t.from === 'weapon' || (Number(lv) || 1) >= (BEAT_QUEST_RANK_LV[t.rank] || 99);
  const list = beatQuestLearnedTechs(sp, lv, extra).filter(fits).sort((a, b) => b.power - a.power);
  const out = []; const habits = new Set();
  for (const t of list) { if (out.length >= BEAT_QUEST_TECH_MAX) break; if (!habits.has(t.habit)) { out.push(t); habits.add(t.habit); } }
  for (const t of list) { if (out.length >= BEAT_QUEST_TECH_MAX) break; if (!out.includes(t)) out.push(t); }
  return out;
};
// 付けた技(②)。保存した4つのうち、いま覚えている物だけ。1つも無ければ自動で選ぶ
//   技は「その子自身の技」と「持っている専用武器の技」(extra)の両方から選ぶ(r1213-001 追記1)。持ち替えて無くなった武器の技は外れる
const beatQuestLoadout = (sp, lv, saved, extra = null) => {
  const { read } = beatQuestTechSelection(sp, lv, extra);
  const picked = Array.isArray(saved) ? saved.map(read).filter((t, i, a) => t && a.findIndex((x) => x && x.id === t.id) === i).slice(0, BEAT_QUEST_TECH_MAX) : [];
  if (!picked.length) return beatQuestAutoTechs(sp, lv, extra);
  // もう使えないわざ(自身の3つ目から・外した武器のわざ)で空いた所は、戦いの時に自動のおすすめで埋める(窓口 12/15 Q12-4・知らないうちに弱くならないように)。
  //   保存(party.techs)は書き換えない。埋めた物は auto の印(技セットの窓に「自動」と出す)。選び直すと保存の並びが替わる
  //   空いた所 = 読めなかった保存の id の数(同名のわざを複数保存していた分は空きに数えない)
  const want = Math.min(BEAT_QUEST_TECH_MAX, picked.length + new Set(saved.filter((id) => typeof id === 'string' && !read(id))).size);
  if (picked.length >= want) return picked;
  const ids = new Set(picked.map((t) => t.id));
  const fill = beatQuestAutoTechs(sp, lv, extra).filter((t) => !ids.has(t.id)).slice(0, want - picked.length).map((t) => ({ ...t, auto: true }));
  return [...picked, ...fill];
};
// 保存にあるが、もう使えないわざ(名前の分かる物だけ・技セットの窓で「使えない」と出す)
const beatQuestLostTechs = (sp, lv, saved, extra = null) => {
  if (!Array.isArray(saved)) return [];
  const on = new Set(beatQuestLoadout(sp, lv, saved, extra).filter((t) => !t.auto).map((t) => t.id)), byName = new Set(beatQuestExtraTechs(extra).map((t) => beatQuestTechMatchKey(t)));
  const own = beatQuestTechsOf(sp), out = [];
  for (const id of saved) {
    if (typeof id !== 'string' || on.has(id) || id.startsWith('wq:')) continue;
    const o = own.find((t) => t.id === id); if (!o || byName.has(beatQuestTechMatchKey(o)) || out.some((x) => x.id === o.id)) continue;
    out.push(o);
  }
  return out;
};
// ── ガッツ(②)。戦いの始めは満タン。技を使うと技表の guts だけ減り、ラウンドが回ると戻る。省エネは半分で済む ──
const BEAT_QUEST_GUTS_MAX = 100;
// 1体のガッツの上限(装備の刻印で 100 より上がる。戦いの隊員の gutsMax・無ければ 100)
const beatQuestGutsMaxOf = (m) => (m && Number.isFinite(m.gutsMax) && m.gutsMax > 0 ? m.gutsMax : BEAT_QUEST_GUTS_MAX);
const BEAT_QUEST_GUTS_REGEN = 5; // ラウンドごとに戻る量(社長 12/14「20ずつ戻るのはでかすぎない？5ぐらいにしたほうがいい」・r1213-001 追記44)
const BEAT_QUEST_GUTS_REST = 45; // 「ためる」で余分に戻る量
const BEAT_QUEST_BOSS_ROUNDS = 4; // 今週のボスの上限。物語には設けない
const BEAT_QUEST_TRAIN_ROUNDS = 5; // 修行の場のボスの上限。成績の低い人が、倒れるより先に時間切れになっていたので、今週のボスより1つ長くする(ボスのライフは下げない。測り方 tools/mode/beat-quest-trial-balance.js --train)
const beatQuestRoundsOf = (st) => (st && st.run && st.run.train ? BEAT_QUEST_TRAIN_ROUNDS : BEAT_QUEST_BOSS_ROUNDS);
// (敵の技の倍率 BEAT_QUEST_FOE_HURT ×1.6 は 12/14 案A の式・敵のステータスに置き換えた。釣り合いは BEAT_QUEST_FORMULA.foeK)
const BEAT_QUEST_REST_ID = '__rest';
// 使うガッツは威力と追加の効果を合わせた強さで決める(社長 12/14「効果も含めてバランス取ったほうがいい」・台帳 r1213-001 追記45・46 Q7・下書き GUTS.md)。
//   威力の分 max(6, 技表の guts × 1.0) + 効果の分 Σ(効果の重み × (1 + 0.1 × 熟練) × レア度の倍率)。省エネは全部を半分・上限 95(満タンからなら必ず撃てる)。
//   威力の分の倍率は下書きの ×1.2 から ×1.0 へ直した(第10話の山場を成績50%で遊ぶと勝つ割合が 13% → 53%・窓口の判断 12/14 案A・r1213-001 追記48)
const BEAT_QUEST_TECH_COST = Object.freeze({ min: 6, mul: 1.0, cap: 95, mastery: 0.1 });
const beatQuestTechCost = (t) => {
  if (t && (t.from === 'arm' || t.own)) return t.guts; // 武器とそろえた元の技(own)と、 新しい武器の技(39-beat-quest-arm.jsx)はガッツが表のまま
  const C = BEAT_QUEST_TECH_COST;
  let g = Math.max(C.min, Math.round((Number(t && t.guts) || 20) * C.mul));
  for (const e of t ? beatQuestTechEffects(t) : []) g += e.w * (1 + C.mastery * e.mastery) * e.mul;
  g = Math.min(C.cap, Math.round(g));
  return t && t.habit === 'eco' ? Math.round(g / 2) : g;
};
// 譜面の重さ(★1〜3)。威力と rank から
//   専用武器の技は、武器の段から決めた★(t.stars)をそのまま使う
const beatQuestTechStars = (t) => (t && Number.isFinite(t.stars) ? Math.max(1, Math.min(3, Math.round(t.stars))) : Math.max(1, Math.min(3, Math.round(((Number(t.power) || 10) / 15 + (Number(t.rank) || 1) / 2) / 1.4))));
// ── わざの種類(社長 12/14「わざごとに管理」・台帳「わざの種類はわざごと」。下書き docs/progress/beat-quest-tech-kind-2026-12-14/DRAFT.md) ──
// 種類: atk 攻撃 / heal 回復 / buff 強化 / debuff 弱体 / guard 守り / guts ガッツ。名前 → [種類, 理由の一言]。書いていないわざは攻撃。
//   武器の18のわざ(通常の流れ・固有の流れ)も技表のわざも、名前で引く(同じ名前のわざは同じ種類)。わざを足すときはここに1行足す。
//   ボタンの色と紋章・専用の譜面の型・効き目(支援・回復は当てない)はこの種類から決まる。タイプでは縛らない(武器の持ち替えでどの子も役を変えられる)
const BEAT_QUEST_TECH_KINDS = Object.freeze({
  桜吹雪: ['debuff', '花びらで目をくらませる'], 枝垂れ桜: ['heal', '桜の下でひと休み'], 火の粉吹雪: ['debuff', '火の粉で目をくらませる'],
  合掌: ['guard', '手を合わせて身を固める'],
  おなら: ['debuff', 'においで敵がひるむ'], 大放屁: ['debuff', 'もっと強いにおいで弱らせる'], フラフラダンス: ['debuff', '踊って敵をふらつかせる'],
  ヒールレイド: ['heal', '名前のとおり癒しの光'], なげキッス: ['debuff', 'キスで敵の気をそらす'], ディープキッス: ['debuff', '深いキスで敵を骨抜きに'],
  ハミング: ['guts', '鼻歌で気持ちを上げる'], ヒールソング: ['heal', '癒しの歌'], アンコールキッス: ['buff', 'アンコールで味方をもう一度盛り上げる'],
  エクリプスキッス: ['debuff', '闇のキスで弱らせる'], デュアルキッス: ['debuff', '2つのキスで敵を惑わせる'], セイクリッドレイ: ['heal', '聖なる光で癒す'], ダイスキライライ: ['debuff', '好き嫌いで敵を混乱させる'],
  ツバはき: ['debuff', 'ツバで動きをにぶらせる'], なめる: ['debuff', 'なめて敵をひるませる'], テレポート: ['guard', '消えて攻撃をかわす'], 歌う: ['debuff', '歌で眠らせる'], 超歌う: ['debuff', 'もっと強い歌で眠らせる'],
  冷気弾: ['debuff', '冷気で動きを止める'], ライジングブースト: ['buff', '力を高める'],
  サケビ声: ['debuff', '叫び声でひるませる'], 超おんぱ: ['debuff', '音波で弱らせる'], ファームアルファ: ['guard', '固い形に変わる'], フォームガンマ: ['guard', '固い形に変わる'],
  花粉: ['debuff', '花粉でくしゃみ'], キンプン: ['debuff', '金粉で目をくらませる'], 雑草魂: ['guts', '踏まれても立ち上がる気合い'], クリスマスツリー: ['buff', '飾りの光で味方を励ます'],
  ミラージュシフト: ['guard', '分身でかわす'],
  終わりなき祈りよ響け: ['heal', '祈りで癒す'], 白き誓い切なる願い: ['buff', '誓いで味方を強くする'], 神光よ汚れを祓え: ['heal', '汚れを祓って癒す'], 祈れ輪廻の環よ: ['heal', '祈りで癒す'],
  聖夜の鐘を鳴響け: ['buff', '鐘で味方を奮い立たせる'], 今こそ真なる目醒め: ['buff', '目醒めて力を引き出す'], 聖光よ奇跡を灯せ: ['heal', '奇跡の光で癒す'], 天の慈悲を示されよ: ['heal', '慈悲で癒す'], 我が瞳の真理を見よ: ['debuff', '瞳で敵を見すくめる'],
  ブラッドミスト: ['debuff', '霧で弱らせる'], ジングルベル: ['buff', '鈴の音で味方を励ます'], プレゼントキッス: ['heal', '贈り物のキスで癒す'], アクアキッス: ['heal', '水のキスで癒す'], アクアドーム: ['guard', '水の壁で守る'], メリークリスマス: ['buff', 'お祝いで味方を盛り上げる'],
  グリーンライト: ['heal', '緑の光で癒す'], ぴろぴろ舌: ['debuff', '舌でからかってひるませる'], コスモフルーツ: ['heal', '果物で元気を取り戻す'], オーロラハック: ['debuff', 'オーロラで敵を惑わせる'], ライスシャワー: ['buff', 'お祝いで味方を盛り上げる'], メニーウィング: ['buff', '羽で味方を軽くする'],
  メロディタクトライト: ['buff', 'タクトの光で味方をそろえる'], ドリームパワー: ['buff', '夢の力で強くする'], メロメロハート: ['debuff', 'ハートで敵を骨抜きに'], ピアノワルツ: ['heal', 'やさしいワルツで癒す'], メロディタクト: ['buff', '指揮で味方をそろえる'], スウィートパレード: ['buff', 'パレードで盛り上げる'], キャンディレイン: ['heal', 'あめの雨で元気に'],
  ダークパワー: ['buff', '闇の力で強くする'], 夢くいウィング: ['debuff', '夢を食べて弱らせる'],
  ノクターン: ['debuff', '夜の曲で眠らせる'], ムーンライトヴェール: ['guard', '月の光の幕で守る'], ルミナスオーロラ: ['heal', '光のオーロラで癒す'],
  ララバイノクターン: ['debuff', '子守歌で眠らせる'], スウィートドリーム: ['heal', '甘い夢で癒す'], ドリーミィパレード: ['buff', 'パレードで盛り上げる'],
  ゆうわく: ['debuff', '誘惑で敵の気をそらす'], なめろう: ['guts', '好物を食べて元気'], 陽炎: ['guard', 'かげろうで身を隠す'], 求愛: ['debuff', '求愛で敵の気をそらす'], 織姫のくちづけ: ['heal', 'くちづけで癒す'],
  びっくり: ['debuff', '驚かせてひるませる'], グランドイリュージョン: ['debuff', '大きな幻で惑わせる'], すてきステッキ: ['buff', '魔法のステッキで味方を強くする'], スリーセブン: ['guts', '大当たりで元気'], Woフォーチュン: ['heal', '幸運で癒す'],
});
// 新しく作ったわざ(社長 12/14 下書きどおり)。その子の武器の「形のわざ」(レア以上の枠)として付く。[名前, 種類, 一言]
const BEAT_QUEST_NEW_TECHS = Object.freeze({
  Eiki: [['花鎮めの舞', 'buff', '桜の舞で味方の力をそろえる']],
  KenshiMocchi: [['もち心の構え', 'guard', '剣を立てて身を固める']],
  Golem: [['苔むす休息', 'heal', '岩に苔が生えるほどじっと休んで体力を戻す']],
  Zan: [['影走りの息継ぎ', 'guts', '影に隠れて息を整える']],
  Mocchi: [['もちもち応援', 'buff', 'もちもちの声で味方を励ます']],
  Tiger: [['たてがみの威嚇', 'debuff', 'たてがみを逆立てて敵をすくませる']],
});
// 武器の形のわざ・添えのわざは役目(role)で決まっている(heal / guts / cheer = 強化 / guard / drain・stall = 弱体)
const BEAT_QUEST_SORT_OF_ROLE = Object.freeze({ heal: 'heal', mend: 'heal', guts: 'guts', cheer: 'buff', wind: 'buff', guard: 'guard', drain: 'debuff', stall: 'debuff' });
const BEAT_QUEST_ROLE_OF_SORT = Object.freeze({ heal: 'heal', guts: 'guts', buff: 'cheer', guard: 'guard', debuff: 'drain' });
const beatQuestTechSort = (t) => {
  if (!t || t.from === 'arm') return 'atk';
  if (t.role && BEAT_QUEST_SORT_OF_ROLE[t.role]) return BEAT_QUEST_SORT_OF_ROLE[t.role];
  const k = BEAT_QUEST_TECH_KINDS[beatQuestTechRuleName(t)];
  return (k && k[0]) || 'atk';
};
// わざのランク(社長 12/14・案R1)。技表のわざは技表のランク(モンヒロサクセスと同じ 1〜5)・武器のわざは段から(家族で上がる所は上げた値が t.rank に入る)
// わざのランク → 段 D。ランク6から先は、ここに行を足せば増える(39-beat-quest-song-chart.jsx の BEAT_QUEST_DAN の形も、段6より先を使うなら足す)。表より大きいランクは、いちばん上の段
const BEAT_QUEST_RANK_DAN = Object.freeze([1, 2, 3, 4, 5]);
// ランクの上は、譜面の段の表(BEAT_QUEST_RANK_DAN)の行の数まで
const beatQuestTechRank = (t) => Math.max(1, Math.min(BEAT_QUEST_RANK_DAN.length, Math.round(Number(t && t.rank)) || 1));
// 型の呼び名
const BEAT_QUEST_HABIT_NAME = Object.freeze({ sure: '精密', crit: 'クリティカル', heavy: '重撃', drain: '弱体', eco: '省エネ' }); // 表示名だけ(id 'drain' は今のまま)。「削り」→「弱体」は r1212-001 追記14
// 敵の技の当たり方(Q5): 遠い間合い・かしこさ技は全体に少しずつ / 近い・ちから技は1体に大きく
const beatQuestTechTarget = (t) => t?.portMul ? t.target : (t && (t.kind === 'wise' || (Array.isArray(t.dist) && t.dist.includes(3))) ? 'all' : 'one');

// ── わざの追加の効果(社長 12/14「技にもっと効果つけたいね」・台帳 r1213-001 追記43・46。下書き docs/progress/beat-quest-tech-effects-2026-12-14/) ──
//   ここは表と数字の計算だけ(戦いに効かせるのは次の段)。下書きの道具 tools/mode/beat-quest-tech-effect-draft.js と検査 beat-quest-tech-effect-check.js はこの表を読む(二重に持たない)。
//   v … [熟練0, 熟練5] / turns … 続くラウンド(0 はその場だけ)/ side … foe 敵にかかる・ally 味方全員・self 自分 / w … 使うガッツの重み(追記45・GUTS.md)
const BEAT_QUEST_TECH_FX = Object.freeze({
  atkDown: Object.freeze({ name: '攻撃ダウン', s: '攻↓', side: 'foe', v: [10, 20], u: '%', turns: 2, w: 6, text: '敵の与ダメージ減少' }),
  defDown: Object.freeze({ name: '防御ダウン', s: '防↓', side: 'foe', v: [10, 20], u: '%', turns: 2, w: 6, text: '敵の被ダメージ増加' }),
  burn: Object.freeze({ name: '火傷', s: '火傷', side: 'foe', v: [8, 15], u: '%', turns: 3, w: 7, text: 'ラウンド終了時：敵に継続ダメージ' }),
  para: Object.freeze({ name: '麻痺', s: '麻痺', side: 'foe', v: [10, 20], u: '%', turns: 1, w: 6, text: '敵の行動順が最後・攻撃ダウン' }),
  slow: Object.freeze({ name: '鈍足', s: '鈍足', side: 'foe', v: [10, 30], u: '', turns: 2, w: 4, text: '敵の素早さ減少' }),
  pierce: Object.freeze({ name: '防御無視', s: '貫通', side: 'self', v: [20, 40], u: '%', turns: 0, w: 5, text: '敵の防御を一部無視' }),
  multi: Object.freeze({ name: '連撃', s: '連撃', side: 'self', v: [10, 20], u: '%', turns: 0, w: 6, text: '2回攻撃・合計ダメージ増加' }),
  crit: Object.freeze({ name: 'クリ率アップ', s: 'クリ率', side: 'self', v: [10, 20], u: 'ポイント', turns: 0, w: 4, text: 'クリティカル率増加' }),
  drain: Object.freeze({ name: '吸収', s: '吸収', side: 'self', v: [8, 15], u: '%', turns: 0, w: 5, text: '与ダメージの一部をライフ吸収' }),
  first: Object.freeze({ name: '先制', s: '先制', side: 'self', v: [10, 30], u: '', turns: 2, w: 3, text: '素早さ増加・先制' }),
  atkUp: Object.freeze({ name: '攻撃アップ', s: '攻↑', side: 'ally', v: [10, 20], u: '%', turns: 2, w: 8, text: '味方全員の与ダメージ増加' }),
  defUp: Object.freeze({ name: '防御アップ', s: '防↑', side: 'ally', v: [10, 20], u: '%', turns: 2, w: 7, text: '味方全員の被ダメージ減少' }),
  guts: Object.freeze({ name: 'ガッツ回復', s: 'ガッツ', side: 'self', v: [8, 16], u: '', turns: 0, w: 4, text: '自分のガッツ回復' }),
  regen: Object.freeze({ name: '自然回復', s: '回復', side: 'ally', v: [3, 6], u: '%', turns: 3, w: 8, text: 'ラウンド終了時：味方全員のライフ回復' }),
  // かばう(台帳 r1216-001 タンク型・PLAN.md §14-5): ほかの味方が受けるダメージの v% を代わりに受ける(1体を狙う技も全体の技も・自分が倒れていれば効かない)
  cover: Object.freeze({ name: 'かばう', s: 'かばう', side: 'self', v: [30, 50], u: '%', turns: 2, w: 5, text: 'ほかの味方の被ダメージを一部肩代わり' }),
  taunt: Object.freeze({ name: '挑発', s: '挑発', side: 'self', v: [20, 35], u: '', turns: 0, w: 2, text: 'ヘイト増加' }),
  stealth: Object.freeze({ name: '隠れ身', s: '隠れ', side: 'self', v: [20, 35], u: '', turns: 0, w: 2, text: 'ヘイト −25' }),
  // 属性の弱み(窓口の判断 12/14 案A・下書きで後回しにした分): 敵が受ける属性の相性が1段こちら寄り(苦手 ×0.8 → ×1.0・相性なし ×1.0 → ×1.3・得意はそのまま)。
  //   強さは段で決まっていて、熟練は続く長さに効く(v = ラウンド数 2 → 3・端数は切り捨て)。付くのは役目 element のわざ(魔導書の「詠唱」・添えの「属性の一撃」)だけ
  elWeak: Object.freeze({ name: '属性の弱み', s: '属弱', side: 'foe', v: [2, 3], u: 'ラウンド', turns: 0, w: 6, text: '敵が受ける属性の相性が1段こちら寄りになる' }),
});
// 1つ目 = 名前から(上から見て最初に当たった物)。[正規表現, 効果, 理由]
const BEAT_QUEST_FX_NAME_RULES = Object.freeze([
  [/桜吹雪|さくら吹雪|花吹雪|火の粉吹雪|キンプン|花粉/, 'atkDown', '舞う物で目をくらませる'],
  [/歌う|ララバイ|子守|ノクターン|眠|夢くい/, 'para', '眠らせて動きを止める'],
  [/炎|火|フレア|ブレイズ|煉獄|熱視線|聖火|クリムゾン|緋|バーン/, 'burn', '火で焼く'],
  [/サンダー|雷|ライトニング|プラズマ|スタナー|ビート/, 'para', '雷で痺れさせる'],
  [/アイス|氷|冷気|ブリザード|コフィン|ホワイト|雪|クリスタル|フリーズ/, 'slow', '冷たさで動きを鈍らせる'],
  [/ヒール|癒|祈|慈悲|奇跡|ミツ|フルーツ|ケーキ|苺|クッキー|キャンディ|グリーンライト|コスモ/, 'regen', '元気が戻る'],
  [/守|ガード|ウォール|ドーム|シールド|盾|ヴェール|合掌|フォーム|ファーム|構え/, 'defUp', '身を固めて守る'],
  [/陽炎|ミラージュ|^影|シャドウ|イリュージョン|テレポート|瞬間移動|神域移動|霞|ミスト/, 'stealth', '姿を消す・紛れる'],
  [/ゆうわく|求愛|ぴろぴろ|ベロ|メロメロ|ダイスキ|なげキッス/, 'taunt', '敵の気を引きつける'],
  [/キス|キッス|くちづけ|捕食|食う|かみつき|吸|ブラッド|ヴェノム|ぺろ|なめ/, 'drain', '吸い取る・食べる'],
  [/魂|気合|ガッツ|なめろう|スリーセブン|フォーチュン|コイン|ハミング|運命/, 'guts', '気持ちが上がる'],
  [/歌|ソング|メロディ|ライブ|ワルツ|ベル|鐘|ファンファーレ|パレード|アンコール|タクト|音符|ハーモニー|誓い|目醒め|ブースト|パワー|ステッキ|ツリー|クリスマス|シャワー/, 'atkUp', '味方を盛り上げる'],
  [/叫|おんぱ|おんば|咆哮|サケビ|びっくり|ドクロ|威嚇|ボイス|おなら|放屁|屁|花粉|キンプン|ツバ|タン|おとしもの|暗けい|フラフラ|オーロラハック|裁き|断罪|真理/, 'atkDown', 'ひるませて弱らせる'],
  [/連|ダブル|トリプル|ツイン|デュアル|2連|3連|乱れ|マシンガン|ワンツー|ワン・ツー|コンビネーション|グリンネーション|千|六華|乱舞|ストリーム|チェイン|ロール|5|双|ダンス|ラッシュ|∞/, 'multi', '何度も当たる'],
  [/突進|たいあたり|体当たり|瞬|ソニック|石火|リープ|ドライブ|空中|飛び|翔|ジャンプ/, 'first', '素早く飛び込む'],
  [/刺|針|ドリル|貫|穿|アロー|ショット|バレット|レイ|ビーム|光線|突き|ナイフ|荊/, 'pierce', '守りを貫く'],
  [/斬|刃|閃|爪|クロウ|牙|ブレード|ソード|エッジ|居合|ひっかき|スラント|クロス|ストライク|裂/, 'crit', '鋭い一撃'],
  [/岩|隕石|メテオ|落とし|落下|プレス|たおれこみ|大玉|転がし|地震|ハンマー|ボム|爆|バスター|砲|破壊|ノヴァ|バン|ビッグ|噴|揺らせ|水爆|スタンプ/, 'defDown', '重さで守りを崩す'],
]);
// 2つ目 = 種類・型から(重なったら FALLBACK の順に次へ)
const BEAT_QUEST_FX_BY_KIND = Object.freeze({ heal: 'regen', buff: 'atkUp', debuff: 'atkDown', guard: 'taunt', guts: 'first' });
const BEAT_QUEST_FX_BY_HABIT = Object.freeze({ sure: 'pierce', crit: 'crit', heavy: 'defDown', drain: 'atkDown', eco: 'guts' });
const BEAT_QUEST_FX_FALLBACK = Object.freeze({ atk: Object.freeze(['defDown', 'crit', 'atkDown', 'pierce', 'guts', 'first', 'drain']), sup: Object.freeze(['defUp', 'guts', 'regen', 'atkUp', 'first', 'stealth', 'atkDown']) });
// 3つ目 = モンスターの個性 [効果, 理由, 重なった時の効果, 理由]
const BEAT_QUEST_FX_SPECIES = Object.freeze({
  Mocchi: ['atkUp', 'みんなを元気づけるもち', 'guts', 'もちもちの粘り'], Golem: ['taunt', '大きな体で仲間をかばう', 'defUp', '岩の体'], Ham: ['multi', '拳法の連続技', 'first', '身軽な拳法家'],
  Pixie: ['para', '雷の妖精', 'pierce', '光線で貫く'], Mia: ['atkUp', '歌で盛り上げるアイドル', 'regen', '歌で癒す'], Pandora: ['drain', '天使と悪魔の両方の力を吸う', 'defDown', '光と闇で崩す'],
  Suezo: ['taunt', '大きな目で敵の気を引く', 'stealth', 'テレポートで消える'], Tiger: ['first', '素早い狼', 'crit', '鋭い牙'], Monol: ['defUp', '固い板の体', 'taunt', '大きな板で引きつける'],
  Oboro: ['drain', '食べて力にする花', 'atkDown', '花粉で弱らせる'], Plant: ['regen', '植物の生命力', 'drain', '根で吸い上げる'], Zan: ['stealth', '影に消える', 'crit', '影からの一撃'],
  Eiki: ['multi', '舞うように斬る剣士', 'crit', '桜の一閃'], Mitarashi: ['burn', '焼いた炎のもち', 'atkUp', 'みんなを元気づけるもち'], KenshiMocchi: ['crit', '剣の腕前', 'multi', '連続の剣技'],
  Ark: ['regen', '聖なる祈り', 'defUp', '聖なる守り'], Iblis: ['atkDown', '闇の力で弱らせる', 'drain', '闇が力を吸う'], Snegurochka: ['slow', '雪の娘', 'defUp', '氷の守り'],
  Undine: ['defUp', '水の守り', 'regen', '水の癒し'], Yaobikuni: ['regen', '不老の人魚', 'drain', '命を分けてもらう'], Yggdrasil: ['regen', '世界樹の命', 'guts', '大樹の力'],
  MelWhip: ['guts', '甘い物で元気', 'regen', 'お菓子で元気が戻る'], Melody: ['atkUp', 'メロディで盛り上げる', 'regen', 'やさしい調べ'], Kuromy: ['atkDown', '悪夢で弱らせる', 'para', '悪夢で動けなくする'],
  Illumine: ['pierce', '武器の達人', 'crit', '鋭い技'], Dreamy: ['para', '子守歌で眠らせる', 'regen', '甘い夢'], Kyubi: ['burn', '狐火', 'stealth', '化かして紛れる'],
  Orihime: ['taunt', '惹きつける織姫', 'regen', 'くちづけで癒す'], Ghost: ['crit', '運試しの大当たり', 'guts', '当たりで元気'], Spooky: ['atkDown', 'おどかしてひるませる', 'crit', '運試しの大当たり'],
  // フロリエル(2026-12-19・公開の印 FLORIEL_OPEN)。性能設計の「仲間を守りたい想い・守ると花が咲き、EXで仲間の固有技を呼ぶ支え役」から
  Floriel: ['atkUp', '仲間の力を花開かせる', 'defUp', '守るほど花が咲く'],
});
const BEAT_QUEST_FX_SPECIES_NONE = Object.freeze(['defDown', '', 'crit', '']);
// 武器の形のわざ・添えのわざは役目(role)から1つ目。支える役目(回復・ガッツ・応援・守り・調べ)は2つ目を支える並びから
const BEAT_QUEST_FX_BY_ROLE = Object.freeze({ sure: 'pierce', eco: 'multi', tap: 'multi', guts: 'guts', heal: 'regen', outer: 'pierce', streak: 'multi', first: 'first', hold: 'defUp', heavy: 'defDown', all: 'defDown', stall: 'slow', cheer: 'atkUp', crit: 'crit', flick: 'crit', twice: 'multi', element: 'elWeak', drain: 'drain', guard: 'defUp' });
const BEAT_QUEST_FX_SUP_ROLES = Object.freeze(['heal', 'mend', 'guts', 'cheer', 'wind', 'guard', 'hold']);
// 新しく作ったわざ(BEAT_QUEST_NEW_TECHS)は種類から1つ目
const BEAT_QUEST_FX_BY_SORT = Object.freeze({ buff: 'atkUp', guard: 'defUp', heal: 'regen', guts: 'guts', debuff: 'atkDown' });
// レア度ごとの数と数字の倍率(Q1: ふつう1・レア2・エピック2 ×1.25・伝説3 ×1.25)。自身のわざは1つ・×1・熟練0で固定(Q2)
const BEAT_QUEST_FX_RARITY = Object.freeze({ N: Object.freeze({ n: 1, mul: 1 }), U: Object.freeze({ n: 2, mul: 1 }), R: Object.freeze({ n: 2, mul: 1.25 }), L: Object.freeze({ n: 3, mul: 1.25 }) });
const BEAT_QUEST_FX_SELF = Object.freeze({ n: 1, mul: 1 });
const BEAT_QUEST_FX_SORT_NAME = Object.freeze({ atk: '攻撃', heal: '回復', buff: '強化', debuff: '弱体', guard: '守り', guts: 'ガッツ' });
const beatQuestFxNameRule = (n) => { for (const [re, fx, why] of BEAT_QUEST_FX_NAME_RULES) if (re.test(String(n || ''))) return [fx, why]; return null; };
const beatQuestFxSpecies = (sp) => BEAT_QUEST_FX_SPECIES[sp] || BEAT_QUEST_FX_SPECIES_NONE;
// 名前のわざ(自身のわざ・武器の流れのわざ)の3つ。[効果, 決め方, 理由]。同じ名前はどの子でも1つ目・2つ目が同じ・3つ目は子の個性
const beatQuestFxOfNamed = (sp, name, habit) => {
  const k = BEAT_QUEST_TECH_KINDS[name], kind = k ? k[0] : 'atk', out = [];
  const fb = BEAT_QUEST_FX_FALLBACK[kind === 'atk' || kind === 'debuff' ? 'atk' : 'sup'];
  const has = (f) => out.some((x) => x[0] === f);
  const push = (fx, how, why) => { if (!has(fx)) { out.push([fx, how, why]); return; } out.push([fb.find((x) => !has(x)), `${how}が重なり→次`, '']); };
  const nr = beatQuestFxNameRule(name);
  const hn = `型「${BEAT_QUEST_HABIT_NAME[habit] || '—'}」`;
  const second = kind !== 'atk' ? [BEAT_QUEST_FX_BY_KIND[kind], `種類「${BEAT_QUEST_FX_SORT_NAME[kind]}」`, k[1]] : [BEAT_QUEST_FX_BY_HABIT[habit] || 'defDown', hn, ''];
  if (nr) { push(nr[0], '名前', nr[1]); push(second[0], second[1], second[2]); } else {
    push(second[0], second[1], second[2]);
    push(kind !== 'atk' && BEAT_QUEST_FX_BY_HABIT[habit] ? BEAT_QUEST_FX_BY_HABIT[habit] : fb[0], kind !== 'atk' ? hn : '型の次', '');
  }
  const S = beatQuestFxSpecies(sp);
  if (!has(S[0])) out.push([S[0], '個性', S[1]]); else push(S[2], '個性', S[3]);
  return out;
};
// 役目のわざ(形のわざ・添えのわざ・新しく作ったわざ)の3つ。sort … 'sup'(支える)か 'atk'
const beatQuestFxOfRole = (sp, first, habit, sort) => {
  const out = [first], fb = BEAT_QUEST_FX_FALLBACK[sort === 'atk' ? 'atk' : 'sup'];
  const add = (f) => { out.push(out.includes(f) ? fb.find((x) => !out.includes(x)) : f); };
  add(sort === 'sup' ? BEAT_QUEST_FX_FALLBACK.sup.find((x) => !out.includes(x)) : BEAT_QUEST_FX_BY_HABIT[habit] || 'defDown');
  const S = beatQuestFxSpecies(sp); add(out.includes(S[0]) ? S[2] : S[0]);
  return out;
};
// わざ1つの効果の id の並び(3つ・付く数で切るのは beatQuestTechEffects)。sp … そのわざを使う子(武器のわざは武器の血統)
const beatQuestTechFxIds = (t, sp = null) => {
  if (!t || typeof t.name !== 'string') return [];
  const s = (t && t.sp) || sp;
  const nt = typeof BEAT_QUEST_NEW_TECHS === 'object' && Array.isArray(BEAT_QUEST_NEW_TECHS[s]) ? BEAT_QUEST_NEW_TECHS[s].find((x) => x[0] === beatQuestTechRuleName(t)) : null;
  if (nt) return beatQuestFxOfRole(s, BEAT_QUEST_FX_BY_SORT[nt[1]] || 'atkUp', 'sure', nt[1] === 'debuff' ? 'atk' : 'sup');
  // 役目で引くのは武器の形のわざ・添えのわざ(枠 f・x)だけ(技表のわざの role は light など別の意味)
  // 形のわざ(r1216-001・PLAN.md §14-2): 1つ目・2つ目は形で決め打ち(t.fxIds)、3つ目は子の個性(重なれば次)
  if (t.slot === 'f' && Array.isArray(t.fxIds) && t.fxIds.length) {
    const out = t.fxIds.filter((id) => BEAT_QUEST_TECH_FX[id]).slice(0, 2), fb = BEAT_QUEST_FX_FALLBACK[BEAT_QUEST_FX_SUP_ROLES.includes(t.role) ? 'sup' : 'atk'], S = beatQuestFxSpecies(s);
    const third = !out.includes(S[0]) ? S[0] : !out.includes(S[2]) ? S[2] : fb.find((x) => !out.includes(x));
    return third ? [...out, third] : out;
  }
  if ((t.slot === 'f' || t.slot === 'x') && t.role) return beatQuestFxOfRole(s, BEAT_QUEST_FX_BY_ROLE[t.role] || 'defDown', t.habit, BEAT_QUEST_FX_SUP_ROLES.includes(t.role) ? 'sup' : 'atk');
  return beatQuestFxOfNamed(s, beatQuestTechRuleName(t), t.habit).map((x) => x[0]);
};
// 効果の数字(熟練0〜5 の間をまっすぐ × レア度の倍率・小数1桁)
const beatQuestFxValue = (id, mastery = 0, mul = 1) => {
  const F = BEAT_QUEST_TECH_FX[id]; if (!F) return 0;
  const m = Math.max(0, Math.min(5, Number(mastery) || 0));
  return Math.round((F.v[0] + ((F.v[1] - F.v[0]) * m) / 5) * (Number(mul) || 1) * 10) / 10;
};
// わざ1つに付く効果。自身のわざは1つ(熟練0・×1)・武器のわざはレア度の数(t.rarity)。mastery … 熟練 0〜5(武器のわざだけ効く)
//   返す形: [{ id, name, s, side, turns, u, text, w, v(今の数字), mastery }]
const beatQuestTechEffects = (t, opt = {}) => {
  if (!t || t.from === 'arm' || t.own) return []; // 武器の技と、能力を決めた自分の技は、beatQuestTechRole の役割で効く
  const weapon = t.from === 'weapon';
  const R = weapon ? BEAT_QUEST_FX_RARITY[t.rarity] || BEAT_QUEST_FX_RARITY.N : BEAT_QUEST_FX_SELF;
  const m = weapon ? Math.max(0, Math.min(5, Math.floor(Number(opt && opt.mastery != null ? opt.mastery : t.fxMastery)) || 0)) : 0;
  return beatQuestTechFxIds(t, opt && opt.sp).slice(0, R.n).filter((id) => BEAT_QUEST_TECH_FX[id]).map((id) => {
    const F = BEAT_QUEST_TECH_FX[id];
    return { id, name: F.name, s: F.s, side: F.side, turns: F.turns, u: F.u, text: F.text, w: F.w, v: beatQuestFxValue(id, m, R.mul), mastery: m, mul: R.mul };
  });
};

// ── 追加の効果を戦いに効かせる(その2: 敵にかかる物 = 攻撃ダウン・防御ダウン・火傷・麻痺・鈍足) ──
//   かかり方(DRAFT.md ①): そのわざの成績が 60% 以上で必ずかかる・90% 以上なら1ラウンド長い・同じ効果は重ならない(強い数字・長い方)・
//   悪い物は1体に3つまで(4つ目は一番古い物と入れ替わる)・ボス(章の山場も)は数字が半分で1ラウンド短く(最短1)、麻痺・鈍足で番の順は変えない。
//   続く長さ: 攻撃ダウン・麻痺は敵の番ごとに1つ減る(「敵の次の○回の技」)/ 防御ダウン・鈍足・火傷はラウンドの終わりに1つ減る。
//   戦いの途中の状態なので保存しない(st.foe.buffs = [{ id, name, turns, bad, v, base? }]・印は beatQuestMarksOf がそのまま出す)
const BEAT_QUEST_FX_RULE = Object.freeze({ at: 0.6, longAt: 0.9, max: 3, bossMul: 0.5, bossCut: 1 });
// 物語の追加効果だけ、判定を足し合わせた時の浮動小数誤差を許す。
// 表示用の整数%には丸めない。実際の判定数に応じた誤差だけを見て、週ボス・修行・成績だけの入力は従来どおり。
const beatQuestStoryFxRateAt = (st, p, raw, line) => {
  if (raw >= line) return true;
  if (!(st.run && st.run.story) || !p || !p.jc || line - raw > 1e-12) return false;
  const count = Object.values(p.jc).reduce((n, c) => n + (Number.isSafeInteger(c) && c > 0 ? c : 0), 0);
  return line - raw <= Number.EPSILON * count;
};
const BEAT_QUEST_FX_BY_FOE_TURN = Object.freeze(['atkDown', 'para']);
const beatQuestFoeIsBoss = (foe) => !!foe && (foe.kind || 'boss') === 'boss';
// 物語の印は開始時に付け、遠征の次の戦いにも引き継ぐ。修行の場の主の制限は残す。
const beatQuestBossTimed = (st) => beatQuestFoeIsBoss(st.foe) && !(st.run && (st.run.story || st.run.mugen)); // 無限回廊の番人にも時間切れは無い
const beatQuestBossOverkill = (st) => beatQuestBossTimed(st) && BEAT_QUEST_TURN_BOSSES.some((x) => x.id === st.bossId);
const beatQuestFxOn = (who, id) => (who && Array.isArray(who.buffs) ? who.buffs.find((x) => x && x.id === id && x.turns > 0) || null : null);
const beatQuestFxNum = (who, id) => { const x = beatQuestFxOn(who, id); return x ? Math.max(0, Number(x.v) || 0) : 0; };
// 1つかける(同じ効果は強い数字・長い方。悪い物・良い物はそれぞれ max まで)
const beatQuestBuffPut = (who, b) => {
  const list = (Array.isArray(who.buffs) ? who.buffs : []).filter((x) => x && x.turns > 0);
  const same = list.find((x) => x.id === b.id);
  if (same) { same.v = Math.max(Number(same.v) || 0, b.v); same.turns = Math.max(same.turns, b.turns); if (b.base != null) same.base = Math.max(Number(same.base) || 0, b.base); }
  else {
    const kin = list.filter((x) => !!x.bad === !!b.bad);
    if (kin.length >= BEAT_QUEST_FX_RULE.max) list.splice(list.indexOf(kin[0]), 1);
    list.push(b);
  }
  who.buffs = list;
};
// 敵の弱り(攻撃ダウン・麻痺が残っている)。画面の「弱った」・敵の技の譜面の短さに使う(前の弱体の型 st.foe.drained と同じ読み方)
const beatQuestFoeWeak = (foe) => !!(beatQuestFxOn(foe, 'atkDown') || beatQuestFxOn(foe, 'para'));
const beatQuestFoeWeakSync = (st) => { st.foe.drained = beatQuestFoeWeak(st.foe); };
// わざ1つの敵にかかる効果をかける。dmg … そのわざで当てたダメージ(火傷の元)。返すのはかけた効果の id
const beatQuestFoeFxApply = (st, i, t, p, dmg = 0) => {
  const R = BEAT_QUEST_FX_RULE, raw = Math.max(0, Math.min(1, Number(p && p.rate) || 0));
  if (!t || !beatQuestStoryFxRateAt(st, p, raw, R.at) || !(st.foe.hp > 0)) return [];
  const m = st.members[i], boss = beatQuestFoeIsBoss(st.foe), out = [];
  for (const e of beatQuestTechEffects(t, { sp: m && m.sp })) {
    if (e.side !== 'foe') continue;
    // 属性の弱みは数字が続くラウンド(強さは1段で決まっている・ボスで半分にしない)
    const ew = e.id === 'elWeak';
    let turns = (ew ? Math.floor(e.v) : e.turns) + (beatQuestStoryFxRateAt(st, p, raw, R.longAt) ? 1 : 0), v = ew ? 1 : e.v;
    if (boss) { if (!ew) v = Math.round(v * R.bossMul * 10) / 10; turns = Math.max(1, turns - R.bossCut); }
    beatQuestBuffPut(st.foe, { id: e.id, name: e.s, turns, bad: true, v, ...(e.id === 'burn' ? { base: Math.max(0, Math.round(Number(dmg) || 0)) } : {}) });
    out.push(e.id);
  }
  // 麻痺: この番より後に敵の番が残っていれば、敵の番を最後へ回す(ボスは順を変えない)
  if (out.includes('para') && !boss) { const k = st.queue.findIndex((q, j) => j > 0 && q.who === 'foe'); if (k > 0) st.queue.push(...st.queue.splice(k, 1)); }
  beatQuestFoeWeakSync(st);
  return out;
};
// 敵の番が終わったら、攻撃ダウン・麻痺を1つ減らす
const beatQuestFoeFxAfterTurn = (st) => {
  if (!Array.isArray(st.foe.buffs)) return;
  st.foe.buffs = st.foe.buffs.map((x) => (BEAT_QUEST_FX_BY_FOE_TURN.includes(x.id) ? { ...x, turns: x.turns - 1 } : x)).filter((x) => x.turns > 0);
  beatQuestFoeWeakSync(st);
};
// ラウンドの終わり: 火傷のダメージ(当てたダメージ × 数字%)を与えて1つ減らす。返すのは与えたダメージ
const beatQuestFoeBurnTick = (st) => {
  const b = beatQuestFxOn(st.foe, 'burn'); if (!b || !(st.foe.hp > 0)) return 0;
  const v = Math.min(st.foe.hp, Math.max(1, Math.round((Number(b.base) || 0) * (Number(b.v) || 0) / 100)));
  st.foe.hp = Math.max(0, st.foe.hp - beatQuestPortShield(st, v)); st.dealt += v;
  b.turns -= 1; st.foe.buffs = st.foe.buffs.filter((x) => x.turns > 0);
  return v;
};
// 新しいラウンドの順を作った後: 防御ダウン・鈍足を1つ減らす(鈍足は次のラウンドの順に効いてから減る)
const beatQuestFoeFxRoundEnd = (st) => {
  if (!Array.isArray(st.foe.buffs)) return;
  st.foe.buffs = st.foe.buffs.map((x) => (['defDown', 'slow', 'elWeak'].includes(x.id) ? { ...x, turns: x.turns - 1 } : x)).filter((x) => x.turns > 0);
  beatQuestFoeWeakSync(st);
};

// ── 追加の効果を戦いに効かせる(その3: 自分・味方にかかる物) ──
//   その場(そのわざの1回): 防御無視・連撃・会心アップ・吸収・ガッツ回復・挑発・隠れ身 /
//   数ラウンド(m.buffs・ラウンドの終わりに1つ減る): 先制(自分)・攻撃アップ・防御アップ・自然回復(生きている味方全員)。
//   かかり方は敵にかかる物と同じ(成績60%以上・90%以上で1つ長い・同じ物は重ならない・良い物は3つまで)。ボスで半分にはしない(味方にかかる物なので)
//   ダメージが増える物(攻撃アップ・連撃・防御無視)は、装備の攻撃と同じ足し算で装備の上限の内側(beatQuestGearAtkMul)
const BEAT_QUEST_FX_BY_ROUND = Object.freeze(['first', 'cover', 'atkUp', 'defUp', 'regen']);
const BEAT_QUEST_FX_SELF_ROUND = Object.freeze(['first', 'cover']); // 自分だけにかかる数ラウンドの物(扇の追い風の先制だけは味方全員)
// そのわざの自分・味方にかかる効果 { id: 数字 }(成績60%未満は空)
const beatQuestSelfFxOf = (st, i, t, p) => {
  const raw = Math.max(0, Math.min(1, Number(p && p.rate) || 0)), out = {};
  if (!t || !beatQuestStoryFxRateAt(st, p, raw, BEAT_QUEST_FX_RULE.at)) return out;
  const m = st.members[i];
  for (const e of beatQuestTechEffects(t, { sp: m && m.sp })) if (e.side !== 'foe') out[e.id] = e.v;
  return out;
};
// 防御無視の上乗せ(敵の防御を v% 無視したときのダメージの増え分。足し算に入れる)
const beatQuestPierceAdd = (foe, kind, v) => (v > 0 ? Math.max(0, beatQuestDefFrac(foe, kind, 1 - Math.min(100, v) / 100) / Math.max(1e-6, beatQuestDefFrac(foe, kind)) - 1) : 0);
// その場の後の物と、数ラウンドの物をかける(dmg … 当てたダメージ・吸収の元)。返すのはかけた効果の id
const beatQuestSelfFxApply = (st, i, t, p, sf, dmg = 0) => {
  const ids = Object.keys(sf); if (!ids.length) return [];
  const m = st.members[i], raw = Math.max(0, Math.min(1, Number(p && p.rate) || 0)), long = beatQuestStoryFxRateAt(st, p, raw, BEAT_QUEST_FX_RULE.longAt) ? 1 : 0;
  if (sf.drain > 0 && dmg > 0 && m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.max(1, Math.round(dmg * sf.drain / 100 * beatQuestItemsHealMul(m))));
  if (sf.guts > 0 && Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + Math.round(sf.guts));
  if (sf.taunt > 0) beatQuestHateAdd(st, i, sf.taunt);
  if (sf.stealth > 0) beatQuestHateAdd(st, i, -sf.stealth);
  for (const id of BEAT_QUEST_FX_BY_ROUND) {
    if (!(sf[id] > 0)) continue;
    const F = BEAT_QUEST_TECH_FX[id], b = { id, name: F.s, turns: F.turns + long, bad: false, v: sf[id] };
    if (BEAT_QUEST_FX_SELF_ROUND.includes(id) && !(id === 'first' && t && t.role === 'wind')) { if (m.hp > 0) beatQuestBuffPut(m, { ...b }); } else st.members.forEach((x) => { if (x.hp > 0) beatQuestBuffPut(x, { ...b }); });
  }
  return ids;
};
// ラウンドの終わり: 自然回復(最大の v%)を戻し、数ラウンドの物を1つ減らす(新しいラウンドの順を作った後なので、先制は次のラウンドに効いてから減る)
const beatQuestAllyFxRoundEnd = (st) => {
  st.members.forEach((m) => {
    if (!Array.isArray(m.buffs) || !m.buffs.length) return;
    const rg = beatQuestFxNum(m, 'regen');
    if (rg > 0 && m.hp > 0) m.hp = Math.min(m.hpMax, m.hp + Math.max(1, Math.round(m.hpMax * rg / 100 * beatQuestItemsHealMul(m))));
    m.buffs = m.buffs.map((x) => (BEAT_QUEST_FX_BY_ROUND.includes(x.id) ? { ...x, turns: x.turns - 1 } : x)).filter((x) => x.turns > 0);
  });
};

// ── 決まった乱数(同じ種からはいつも同じ並び) ──
const beatQuestHash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const beatQuestRng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// 技の短い譜面の作り手・段 D・防ぐ譜面の長さは 39-beat-quest-song-chart.jsx、曲のくじと先読みは 39-beat-quest-song-pick.jsx
// 段ごとの敵の強さ・経験値・落とし物(r1213-001 追記14。添え字が段・0 は使わない)
//   hp/atk … 敵の体力・攻撃の倍率 / exp … 経験値の倍率 / rare … 落とし物のレア以上の出やすさ / legend … 伝説の上乗せ
const BEAT_QUEST_TIER_POWER = Object.freeze({
  hp: Object.freeze([0, 0.7, 1, 1.35, 1.7, 2.1]), atk: Object.freeze([0, 0.8, 1, 1.25, 1.5, 1.8]),
  exp: Object.freeze([0, 0.8, 1, 1.25, 1.5, 1.8]), rare: Object.freeze([0, 0.8, 1, 1.3, 1.7, 2.2]), legend: Object.freeze([0, 1, 1, 1, 1.5, 2]),
});
const BEAT_QUEST_TIER_MAX = 5;
const beatQuestTierOf = (tier) => Math.max(1, Math.min(BEAT_QUEST_TIER_MAX, Math.round(Number(tier)) || 2));
const beatQuestChartKindOf = (tech) => { const k = tech ? beatQuestTechSort(tech) : 'atk'; return k === 'atk' ? '' : k; }; // 種類の表から(攻撃は型のまま)

// ── 技の「変な動き」(ボス曲のような流れの演出・r1211-037)。今ある変動の口(rhythmScrollFxChart)の書き方で返す ──
// 型ごとの持ち味: 精密=だんだん速く(速さが変わる) / 省エネ=速い・遅いが拍ごとに揺れる / 削り=行って戻る(揺れる) / 重撃=重く遅く・止まる / 会心=止まって一気に来る。
// ランクが高い技・難しい段ほど激しく(重ねる・止まって一気に来る・逆へ戻ってから来る)。味方の技も敵の技も同じ(r1223-857)。
// 範囲は公開中のボス曲と同じ物差し(rhythm-scroll-fx-check.js ⑧): 一気に来るのは止まり始めから2.5拍以上・山15倍まで・続ける速さ0.5〜1.6倍。
//   なので「一気に来る」は長めに止まって(1.75拍)短く来る(0.9拍)。beat-quest-turn-check.js が全技で同じ物差しを当てる
// n … 演出の濃さ 0〜5(0 なし・1 型の演出を1回・2 二回・3 二回目を強く・4 二回とも強く・5 締めは「逆へ戻って止まり、奥から一気に来る」)
//   物語・修行は、HELL 並みの段より1つ上(段 D が4以上)から(社長 r1223-879)。段はわざのランク・章の頭打ち・総合力の差で決まる(r1223-894・895)。第1章は頭打ちが D3 までなので出ない
//   今週のボスは前のまま、難易度とランクで全部の技に付く(社長 12/19)
const beatQuestTechFxLevel = (tech, tier, plain, foe = false) => {
  if (plain) { const D = beatQuestTechDan(tech, tier, plain, foe); return D < 4 ? 0 : D < 4.5 ? 2 : D < 5 ? 3 : D < 5.5 ? 4 : 5; }
  const score = (beatQuestTierOf(tier) - 1) + (beatQuestTechRank(tech) - 1) * 0.75; return score <= 1 ? 1 : score < 3 ? 2 : score < 4 ? 3 : score < 4.25 ? 4 : 5;
};
const beatQuestTechFx = (tech, sec, n) => {
  const b = sec.beatMs, base = sec.t0;
  const at = (k) => Math.round(base + k * b);
  const span = Math.floor((sec.endMs - b - base) / b); // 使える拍の数
  const fx = [];
  const theme = (k, strong) => {
    if (k + 4 > span) return;
    const h = tech.habit;
    if (h === 'sure') { fx.push({ at: at(k), kind: 'ease', from: 1, to: strong ? 1.6 : 1.4, len: Math.round(2 * b) }, { at: at(k + 3), kind: 'ease', from: strong ? 1.6 : 1.4, to: 1, len: Math.round(b) }); }
    else if (h === 'eco') { fx.push({ at: at(k), kind: 'speed', to: 1.45 }, { at: at(k + 1), kind: 'speed', to: 0.7 }, { at: at(k + 2), kind: 'speed', to: strong ? 1.55 : 1.3 }, { at: at(k + 3), kind: 'speed', to: 1 }); }
    else if (h === 'drain') { fx.push({ at: at(k), kind: 'back', len: Math.round(3 * b), amount: strong ? 0.12 : 0.08 }); }
    else if (h === 'heavy') { fx.push(strong ? { at: at(k), kind: 'stop', len: Math.round(b) } : { at: at(k), kind: 'ease', from: 1, to: 0.6, len: Math.round(b) }); if (!strong) fx.push({ at: at(k + 2), kind: 'ease', from: 0.6, to: 1, len: Math.round(b) }); }
    else { fx.push({ at: at(k), kind: 'stop', len: Math.round(1.75 * b), hold: true }, { at: Math.round(base + (k + 1.75) * b), kind: 'rush', len: Math.round(0.9 * b) }); }
  };
  // 激しい大技: 逆へ戻ったまま止まり、奥から一気に来る(LAMIA の書き方と同じ並び)
  const wild = (k) => {
    if (k + 4 > span) return;
    fx.push({ at: at(k), kind: 'backHold', len: Math.round(b), amount: 0.25, hold: true }, { at: at(k + 1), kind: 'stop', len: Math.round(b), hold: true }, { at: at(k + 2), kind: 'rush', len: Math.round(0.9 * b) });
  };
  if (!(n > 0)) return Object.freeze([]);
  const late = Math.max(8, span - 6);
  if (n === 1) theme(Math.max(2, Math.floor(span / 2) - 2), false);
  else { theme(2, n >= 4); if (n >= 5) wild(late); else theme(late, n >= 3); }
  // 重ならない物だけ(念のため)
  return Object.freeze(fx.filter((f) => f.at >= sec.startMs && f.at < sec.endMs - b).map((f) => Object.freeze(f)));
};
// 演出を譜面へ付ける(ゲームでは rhythm-mode.js の変動の口がある。無いとき・演出が無いときはそのまま)
const beatQuestWithFx = (chart) => {
  if (!chart || !Array.isArray(chart.fx) || !chart.fx.length || typeof rhythmScrollFxChart !== 'function') return chart;
  return rhythmScrollFxChart(chart, chart.fx);
};

// ── 成績 ──
const BEAT_QUEST_RATE_W = Object.freeze({ MARVELOUS: 1, EXCELLENT: 0.95, GREAT: 0.7, GOOD: 0.4, BAD: 0, MISS: 0 });
// 演奏の結果(result.judgments は判定ごとの数)から成績 0〜1
const beatQuestRateOf = (result) => {
  const j = result && result.judgments && typeof result.judgments === 'object' ? result.judgments : {};
  let n = 0, w = 0;
  for (const [k, v] of Object.entries(BEAT_QUEST_RATE_W)) { const c = Math.max(0, Number(j[k]) || 0); n += c; w += c * v; }
  return n > 0 ? w / n : 0;
};

// 画面と記録に出す成績(%)。100 と出すのは満点(全部 MARVELOUS)の時だけ。四捨五入だと、EXCELLENT が1つ混ざっても 100% と出て、
//   「100% なのにスーパークリティカルにならない」ように見えた(2026-12-31 社長)。小数第1位まで出し、切り捨てる(99.96% を 100% と出さない・r1226-604)
const beatQuestRatePct = (r) => (r >= 1 ? 100 : Math.min(99.9, Math.floor((Number(r) || 0) * 1000 + 1e-6) / 10));

// 型ごとの成績(②)。精密は GREAT・GOOD を高く数える。会心は MARVELOUS が55%以上で会心(×1.5・12/14 案A でモンサクバトルにそろえた。前は2倍・r1211-037 で譜面が難しくなったので7割から下げた)
const BEAT_QUEST_CRIT_MARV = 0.55;
// 効き目(r1211-037): 譜面を大きく難しくしたので、満点でなくても戦えるよう、成績をそのまま使わず効き目へ直す。
//   成績 15% 以下は 0・90% 以上で満点と同じ効き目。その間はゆるい曲線(中くらいの成績でも効きやすい)。
//   例: 成績 50% → 効き目 0.54 / 70% → 0.78 / 80% → 0.89 / 85% → 0.95
const beatQuestEffOf = (rate) => { const r = Math.max(0, Math.min(1, Number(rate) || 0)); const x = Math.max(0, Math.min(1, (r - 0.15) / 0.75)); return Math.round(Math.pow(x, 0.8) * 1000) / 1000; };
// 冴え(社長 12/13「マーベラスほど強くなるように調整して」「ジャストマーベラスも含めればいいか」・台帳 r1213-001):
//   成績と効き目(上の曲線)はそのまま。ダメージの倍率 (0.5 + 効き目) に、MARVELOUS の割合(JUST MARVELOUS を含む)× 0.25 と
//   JUST MARVELOUS の割合 × 0.15 を足す。オール JUST MARVELOUS で ×1.9・JUST なしのオール MARVELOUS で ×1.75・オール EXCELLENT は ×1.5 のまま。
//   防ぐ番(敵の攻撃)は効き目だけで決める(変えない)
const BEAT_QUEST_SAE = Object.freeze({ marv: 0.25, just: 0.15 });
const beatQuestSaeOf = (p) => {
  const marv = p && Number.isFinite(p.marv) ? Math.max(0, Math.min(1, p.marv)) : 0;
  const just = p && Number.isFinite(p.just) ? Math.max(0, Math.min(marv, p.just)) : 0;
  return BEAT_QUEST_SAE.marv * marv + BEAT_QUEST_SAE.just * just;
};
// 技の強さで成功率の差(社長 12/13「強い技はけっこううまくいかないと弱くなる」・案B・台帳 r1213-001):
//   攻める番の倍率 = 土台 b + (1.5 − b) × 効き目。効き目 = ((成績 − lo) ÷ (hi − lo)) の k 乗(0〜1)。★1 は今のまま(beatQuestEffOf と同じ)。
//   満点(×1.5)と冴えの上乗せはどの★も同じなので、上手い人のいちばん上は変わらない。強い技ほど、成績が低いと弱い技より出なくなる
// ランク1〜5(社長 12/14・案R1)。技表のランク4・5 は前はどちらも ★3 だったので、ランク4 を前の ★3 と同じ曲線にし、
//   ランク5 はそれより少しきつくした(クエストの長さを前の ±15% に収める・tools/mode/beat-quest-run-length.js)。ランク1・3 は前の ★1・★2、2 はその間
const BEAT_QUEST_TECH_CURVE = Object.freeze({
  1: Object.freeze({ b: 0.5, lo: 0.15, hi: 0.90, k: 0.8 }),
  2: Object.freeze({ b: 0.25, lo: 0.30, hi: 0.94, k: 1.2 }),
  3: Object.freeze({ b: 0.12, lo: 0.42, hi: 0.955, k: 1.5 }),
  4: Object.freeze({ b: 0.05, lo: 0.50, hi: 0.97, k: 1.8 }),
  5: Object.freeze({ b: 0.03, lo: 0.55, hi: 0.98, k: 2.1 }),
});
// 防ぐ番(社長 12/13「少しだけ変える」→「もう少しきつく」): 敵の技の★が高いほど防ぐのが難しい(成績80%で受けるダメージ ★1 11%・★2 20%・★3 30%・満点は0%)。効き目は防ぐ番の補正(beatQuestGuardMul)に入る。★1 は今のまま
const BEAT_QUEST_GUARD_CURVE = Object.freeze({
  1: Object.freeze({ lo: 0.15, hi: 0.90, k: 0.8 }),
  2: Object.freeze({ lo: 0.17, hi: 0.96, k: 1.0 }),
  3: Object.freeze({ lo: 0.185, hi: 0.98, k: 1.12 }),
  4: Object.freeze({ lo: 0.20, hi: 1.00, k: 1.24 }),
  5: Object.freeze({ lo: 0.22, hi: 1.00, k: 1.35 }),
});
const beatQuestCurveEff = (rate, c) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  const x = Math.max(0, Math.min(1, (r - c.lo) / (c.hi - c.lo)));
  return Math.round(Math.pow(x, c.k) * 1000) / 1000;
};
// 成績の曲線の段 = わざのランク1〜5(社長 12/14 案R1。前は ★1〜3)
const beatQuestStarsOf = (t) => (t ? beatQuestTechRank(t) : 1);
// 従来の倍率。支援の効き目と80%以上の攻撃はそのまま。
const beatQuestTechMul = (rate, stars) => { const c = BEAT_QUEST_TECH_CURVE[stars] || BEAT_QUEST_TECH_CURVE[1]; return c.b + (1.5 - c.b) * beatQuestCurveEff(rate, c); };
// 味方の攻撃だけ。65%まではランク間の差を小さくし、そこから80%の元の倍率へつなぐ。
// 同じ威力に対する割合は高いランクほど低く、どのランクでも成績とともに上がる。
// 威力自体が逆の組や、80%ですでに逆の組まで揃えるために技の威力・装備の差を消すことはしない。
const BEAT_QUEST_ATTACK_65 = Object.freeze([0, 0.80, 0.79, 0.78, 0.63, 0.43]);
const beatQuestAttackMul = (rate, rank) => {
  const r = Math.max(0, Number(rate) || 0);
  if (r >= 0.8) return beatQuestTechMul(r, rank);
  const mid = BEAT_QUEST_ATTACK_65[rank] || BEAT_QUEST_ATTACK_65[1];
  if (r <= 0.65) return mid * (0.04 + 0.96 * r / 0.65);
  return mid + (beatQuestTechMul(0.8, rank) - mid) * ((r - 0.65) / 0.15);
};
// 防ぐ番の効き目(敵の技の★)
const beatQuestGuardEff = (rate, stars, story = false) => {
  const r = Math.max(0, Math.min(1, Number(rate) || 0));
  // 物語の防御だけ、54〜80%の間を連続的に補う。成績60%を71%相当としてから、敵の技に応じた曲線に通す。
  const adjusted = story ? r + Math.max(0, 0.80 - r) * 0.55 * Math.min(1, Math.max(0, (r - 0.54) / 0.06)) : r;
  return beatQuestCurveEff(adjusted, BEAT_QUEST_GUARD_CURVE[stars] || BEAT_QUEST_GUARD_CURVE[1]);
};
// 成績に合わせた技の選び方(自動で選ぶとき・検査): ガッツの足りる技のうち、威力 × その成績での倍率がいちばん大きい物。無ければ「ためる」
const beatQuestPickTechFor = (m, rate) => {
  if (!m || !Array.isArray(m.techs)) return BEAT_QUEST_REST_ID;
  const g = Number.isFinite(m.guts) ? m.guts : beatQuestGutsMaxOf(m);
  let best = null, bv = -1;
  for (const id of m.techs) { const t = beatQuestTechById(m.sp, id, m); if (!t || beatQuestTechCost(t) > g) continue; const v = (Number(t.power) || 0) * beatQuestAttackMul(rate, beatQuestStarsOf(t)); if (v > bv) { bv = v; best = id; } }
  return best || BEAT_QUEST_REST_ID;
};
const BEAT_QUEST_RATE_W_SURE = Object.freeze({ ...BEAT_QUEST_RATE_W, GREAT: 0.85, GOOD: 0.55 });
const beatQuestPerfOf = (result, habit) => {
  const j = result && result.judgments && typeof result.judgments === 'object' ? result.judgments : {};
  const W = habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  let n = 0, w = 0;
  for (const [k, v] of Object.entries(W)) { const c = Math.max(0, Number(j[k]) || 0); n += c; w += c * v; }
  const marv = Math.max(0, Number(j.MARVELOUS) || 0);
  // 判定ごとの数(攻撃の場面で「集まる光」に使う・r1211-036)
  const jc = {}; for (const k of Object.keys(BEAT_QUEST_RATE_W)) { const c = Math.max(0, Math.floor(Number(j[k]) || 0)); if (c) jc[k] = c; }
  // marv … MARVELOUS の割合(刻印 MARVELOUS で使う)。full … 演奏の結果のフルコンボ(BAD・MISS なし)を、終わりまで叩いた時だけ(刻印 フルコンボで使う)
  const full = n > 0 && !!result && result.fullCombo === true && result.cleared !== false;
  // just … JUST MARVELOUS の割合(演奏の結果の precise。MARVELOUS の内数なので MARVELOUS の数まで)。冴え(beatQuestSaeOf)で使う
  //   ホールド・スライドの刻み(押さえているだけで JUST になる run.tickJust)は judgments にも precise にも入らないので、割合は叩いたノーツだけで数える。
  //   必死で MARVELOUS に繰り上がった判定は、ずれが ±20ms に入ったときだけ precise になる(30-rhythm-play.jsx の rhythmJudgmentIsPrecise)
  const just = Math.min(marv, Math.max(0, Math.floor(Number(result && result.precise) || 0)));
  // クリティカル(台帳 r1218-002)の数え: mJ … MARVELOUS の数・nJ … 6種の判定の数(どちらも整数)/ done … 終わりまで叩いた /
  //   allMarv … 演奏の結果に ALL MARVELOUS の称号が付いた(ホールドの刻みの取りこぼし・アシストでは付かない)
  const mJ = Math.floor(marv), nJ = Object.keys(BEAT_QUEST_RATE_W).reduce((a, k) => a + Math.max(0, Math.floor(Number(j[k]) || 0)), 0);
  const done = !!result && result.cleared !== false;
  return { rate: n > 0 ? w / n : 0, crit: habit === 'crit' && n > 0 && marv / n >= BEAT_QUEST_CRIT_MARV, jc, marv: n > 0 ? Math.min(1, marv / n) : 0, just: n > 0 ? Math.min(1, just / n) : 0, full, mJ, nJ, done, allMarv: done && result.allMarvelous === true };
};
// ── クリティカル(台帳 r1218-002・社長 12/18 10:49〜10:57)。物語・修行・今週のボスの攻撃技(社長 12/18「今週のボスにも入れる」) ──
//   普通の攻撃技でも出る。MARVELOUS の割合 50% から抽選・95% 以上は確定・オール MARVELOUS(結果の称号)はスーパークリティカル確定。
//   倍率は 1.3・スーパーは 1.8。当選率 = 10 + 90 ×((割合 − 50)÷ 45)²(社長 12/18「50%を10%として95%を100%で曲線推移で上がるようにして」・80%→50%)。
//   試算は docs/progress/beat-quest-critical-2026-12-18/
//   クリ率 … クリティカルの型の技・技の「クリ率アップ」・装備(fx.critRate・合計の上限あり)が抽選の当選率に足す(95% 未満は cap まで)。
//   クリダメ … クリティカルの型の技・装備(fx.critDmg)が 1.3 に足す。スーパーには足さない。
//   抽選は手番ごとに1回きり(遠征の種・話・何戦目・ラウンド・だれ・記録の長さから決める。戦利品などの乱数は進めない)。ダメージ予測は抽選しない(critForce)
const BEAT_QUEST_CRIT = Object.freeze({
  mul: 1.3, superMul: 1.8,
  from: 50, sure: 95, // MARVELOUS の割合(%)
  p50: 10, cap: 99, // 当選率(%)= p50 + (100 − p50) ×((割合 − from)÷(sure − from))²。上乗せがあっても 95% 未満は cap まで
  habitRate: 10, habitDmg: 0.1, // クリティカルの型の技(仮)
  gearRateMax: 5, gearDmgMax: 0.05, // 装備の合計の上限(仮)
});
// 抽選の当選率(%)。pct … MARVELOUS の割合(%)・bonus … クリ率の上乗せ(ポイント)
const beatQuestCritChance = (pct, bonus = 0) => {
  const C = BEAT_QUEST_CRIT, x = Number(pct) || 0;
  if (x < C.from) return 0;
  if (x >= C.sure) return 100;
  const base = C.p50 + (100 - C.p50) * Math.pow((x - C.from) / (C.sure - C.from), 2);
  return Math.max(0, Math.min(C.cap, base + (Number(bonus) || 0)));
};
// その技のクリ率・クリダメの上乗せ(fxV … 技の「クリ率アップ」・m … 装備の fx を持つ子)
const beatQuestCritBonus = (t, m, fxV = 0) => {
  const C = BEAT_QUEST_CRIT, fx = (m && m.fx) || {}, own = !!(t && t.habit === 'crit' && !t.own);
  const gr = Math.max(0, Math.min(C.gearRateMax, Number(fx.critRate) || 0)), gd = Math.max(0, Math.min(C.gearDmgMax, Number(fx.critDmg) || 0));
  return { rate: (own ? C.habitRate : 0) + Math.max(0, Number(fxV) || 0) + gr, dmg: (own ? C.habitDmg : 0) + gd };
};
// k … 0 なし・1 クリティカル・2 スーパークリティカル / mul … ダメージの倍率 / chance … 当選率(%)
const beatQuestCritOf = (st, i, m, t, p, fxV = 0) => {
  const C = BEAT_QUEST_CRIT, bonus = beatQuestCritBonus(t, m, fxV);
  let k = 0, chance = 0;
  if (p && Number.isInteger(p.critForce)) k = Math.max(0, Math.min(2, p.critForce));
  else {
    const mm = p && p.mJ, nn = p && p.nJ;
    if (p && p.done === true && Number.isSafeInteger(mm) && Number.isSafeInteger(nn) && nn > 0 && mm >= 0 && mm <= nn && 2 * mm >= nn) {
      if (mm === nn && p.allMarv === true) k = 2;
      else if (100 * mm >= C.sure * nn) k = 1;
      else {
        chance = beatQuestCritChance((100 * mm) / nn, bonus.rate);
        const run = st.run || {};
        const roll = (beatQuestHash(`crit|${run.seed || 0}|${run.story || ''}|${run.train || ''}|${run.step || 0}|${st.round || 0}|${i}|${st.log.length}`) % 10000) / 100;
        k = roll < chance ? 1 : 0;
      }
    }
  }
  if (!(p && Number.isInteger(p.critForce))) k = beatQuestLessonCrit(st, k, chance > 0);
  if (k === 2) chance = 100; else if (k === 1 && !chance) chance = 100;
  return { k, chance, mul: k === 2 ? C.superMul : k === 1 ? Math.round((C.mul + bonus.dmg) * 1000) / 1000 : 1 };
};

// ── 属性の相性(§13)。計算の側に置く(戦いの画面 39-beat-quest-battle.jsx と検査の道具が読む) ──
const beatQuestElOf = (sp) => { const s = typeof beatQuestSpeciesOf === 'function' ? beatQuestSpeciesOf(sp) : null; return s && s.el ? s.el : ''; };
// 属性の相性(社長 12/13「属性で相性を作る」・設計 LEVEL-AND-TECH-PLAN.md §13-1 の表)。書き方 { water: 'fire' } … 水は火に強い(得意)。逆向きは苦手
//   4属性は回る輪: 水 → 火 → 風 → 土 → 水(向かいどうしの火と土・水と風は相性なし)。光と闇はお互いに得意(苦手は無い)。4属性と光・闇の間は相性なし
const BEAT_QUEST_EL_GOOD = Object.freeze({ water: 'fire', fire: 'wind', wind: 'earth', earth: 'water', light: 'dark', dark: 'light' });
// 倍率(§13-1): 攻める側 得意 ×1.3・苦手 ×0.8 / 敵の攻撃を受ける側は弱め(得意な相手から受ける ×1.15・苦手な相手から ×0.9)
const BEAT_QUEST_EL_MUL = Object.freeze({ good: 1.3, bad: 0.8, takeGood: 1.15, takeBad: 0.9 });
const beatQuestElVs = (a, d) => (!a || !d ? '' : BEAT_QUEST_EL_GOOD[a] === d ? 'good' : BEAT_QUEST_EL_GOOD[d] === a ? 'bad' : '');
const beatQuestElWeak = (d) => Object.keys(BEAT_QUEST_EL_GOOD).filter((a) => BEAT_QUEST_EL_GOOD[a] === d);
// 味方のわざ → 敵(攻める倍率)/ 敵のわざ → 味方(受ける側の弱めの倍率)。光と闇はお互いに得意なので、どちらも 'good' になる
// weak … 敵に「属性の弱み」がかかっている(相性が1段こちら寄り: 苦手 → なし・なし → 得意)。わざに属性が無い時は効かない
const beatQuestElAtkMul = (a, d, weak = false) => { const v0 = beatQuestElVs(a, d), v = weak && a && d ? (v0 === 'bad' ? '' : 'good') : v0; return v === 'good' ? BEAT_QUEST_EL_MUL.good : v === 'bad' ? BEAT_QUEST_EL_MUL.bad : 1; };
const beatQuestElTakeMul = (a, d) => { const v = beatQuestElVs(a, d); return v === 'good' ? BEAT_QUEST_EL_MUL.takeGood : v === 'bad' ? BEAT_QUEST_EL_MUL.takeBad : 1; };
// わざの属性(§13-3): 自身のわざ・武器の流れのわざ(通常・固有・伝説)はその子の属性 / 形のわざ・添えのわざは属性なし。ただし魔導書の「詠唱」と添えの「属性の一撃」(役目 element)はその子の属性
const beatQuestTechElOf = (t, el) => (!t || !el ? '' : t.from === 'weapon' && (t.slot === 'f' || t.slot === 'x') && t.role !== 'element' ? '' : el);
// ── ステータスと式(社長 12/14 案A・設計 LEVEL-AND-TECH-PLAN.md §16-8・16-9) ──
// 味方も敵も同じ並び: ライフ(体力)・ちから・かしこさ・丈夫さ(防御)・素早さ。画面には 攻撃・防御・体力・素早さ の数で出す
//   (攻撃 = ちからとかしこさの大きい方・防御 = 丈夫さ)。技の種類(ちから技 pow / かしこさ技 wise)で、使う能力と受ける能力が決まる。
// 式はモンサクバトル(data/assistant-masmon-battle.js の rawDamage・maxHpOf・CRIT_MULT)。命中と間合いは使わない(演奏の成績がその代わり)。
//   攻撃の値 = (20 + 能力 × 0.6) × 1.3 / 受ける割合 = 300 ÷ (300 + 丈夫さ × 0.9 + 受ける技と同じ種類の能力 × 0.45) / 体力 = 100 + ライフ × 1.5
//   ダメージ = 攻撃の値 × 受ける割合 × 威力 ÷ 20 × 釣り合いの数(allyK・foeK)× 演奏の補正 …
//   攻める番の補正 = ★の曲線の倍率(0.05〜1.5)+ 冴え / 防ぐ番の補正は受ける側の (丈夫さ・同じ種類の能力) に (0.3 + 2.7 × 効き目) をかける。クリティカルは BEAT_QUEST_CRIT(下の crit はモンサクバトルの CRIT_MULT を照らすための写し)
//   モンサクバトルの数字は tools/mode/beat-quest-formula-check.js が本物の rawDamage と照らす(二重に持つのはこの表だけ)
const BEAT_QUEST_FORMULA = Object.freeze({
  atkBase: 20, atkStat: 0.6, dmgAll: 1.3, defRef: 300, defTough: 0.9, defSame: 0.45, hpBase: 100, hpLife: 1.5, crit: 1.5,
  guardLo: 0.3, guardSpan: 2.7,
  // 釣り合いの数(今のクエストの長さ・手ごたえに合わせた・tools/mode/beat-quest-run-length.js で測る)
  allyK: 1.2, foeK: 1.6,
});
// 種族の土台(Lv.1)。今のビートクエストの種族の数(攻撃・体力・素早さ)から作る。ちから・かしこさの差は、その種族の技のちから技の割合から
//   main … 攻撃 1 あたりの能力 / low・swing … 少ない方の能力 = main × min(1, low + swing × 割合) / life・tough … 体力 1 あたりのライフ・丈夫さ
//   type … タイプ(モンヒロバトルの MONSTER_TYPE_OF・32-tactics-units.jsx をそのまま読む)ごとの丈夫さの倍率
const BEAT_QUEST_STAT_BASE = Object.freeze({ main: 20, low: 0.6, swing: 0.8, life: 3, tough: 2, type: Object.freeze({ tank: 1.3, shadow: 0.85 }), fallback: Object.freeze({ atk: 15, hp: 105, spd: 52 }) });
const beatQuestTypeOf = (sp) => (typeof monsterTypeOf === 'function' ? monsterTypeOf(sp) : { main: 'attacker', sub: null });
const beatQuestBaseStats = (sp) => {
  const B = BEAT_QUEST_STAT_BASE;
  const s = (typeof beatQuestSpeciesOf === 'function' && beatQuestSpeciesOf(sp)) || B.fallback;
  const techs = beatQuestTechsOf(sp);
  const share = techs.length ? techs.filter((t) => t.kind === 'pow').length / techs.length : 0.5;
  const main = (Number(s.atk) || B.fallback.atk) * B.main, hp = Number(s.hp) || B.fallback.hp;
  return {
    life: Math.round(hp * B.life), pow: Math.round(main * Math.min(1, B.low + B.swing * share)), wise: Math.round(main * Math.min(1, B.low + B.swing * (1 - share))),
    tough: Math.round(hp * B.tough * (B.type[beatQuestTypeOf(sp).main] || 1)), spd: Number.isFinite(s.spd) ? s.spd : B.fallback.spd,
  };
};
const beatQuestHpOfLife = (life) => Math.round(BEAT_QUEST_FORMULA.hpBase + Math.max(0, Number(life) || 0) * BEAT_QUEST_FORMULA.hpLife);
// レベルで伸ばす(ライフ・ちから・かしこさ・丈夫さは1レベル +1.2%・素早さは +1)。hp … 体力 / atk … 画面の攻撃 / def … 画面の防御
//   武器の作り直し(r1215-010・PLAN.md §3): 伸びの中心は武器の強化で、レベルは微差(前は +4%)
const BEAT_QUEST_LV_GROW = 0.012;
const beatQuestGrowStats = (b, lv) => {
  const g = (v) => Math.round(v * (1 + BEAT_QUEST_LV_GROW * (Math.max(1, Number(lv) || 1) - 1)));
  const out = { life: g(b.life), pow: g(b.pow), wise: g(b.wise), tough: g(b.tough), spd: Math.round(b.spd + (Math.max(1, Number(lv) || 1) - 1)) };
  return { ...out, hp: beatQuestHpOfLife(out.life), atk: Math.max(out.pow, out.wise), def: out.tough };
};
const beatQuestStatsAt = (sp, lv) => beatQuestGrowStats(beatQuestBaseStats(sp), lv);
// 覚醒の段の上乗せ(案A・段ごとに全部の能力 +5%)。ライフ・ちから・かしこさ・丈夫さ・素早さにかけ、体力・攻撃・防御を作り直す。段0 はそのまま
const beatQuestAwakeStats = (s, aw) => {
  const k = typeof beatQuestAwakeMul === 'function' ? beatQuestAwakeMul(aw) : 1; if (!s || k === 1) return s;
  const out = { life: Math.round(s.life * k), pow: Math.round(s.pow * k), wise: Math.round(s.wise * k), tough: Math.round(s.tough * k), spd: Math.round(s.spd * k) };
  return { ...s, ...out, hp: beatQuestHpOfLife(out.life), atk: Math.max(out.pow, out.wise), def: out.tough };
};
// 装備をかける(攻撃の数字 → ちから・かしこさ / 体力 → 体力 / 守り(guardUp)→ 防御 = 丈夫さ。重い盾なども防御の数への上乗せ・r1214-001)
//   形の傾き(r1216-001・PLAN.md §14-1): メインの武器の形で leanAtk・leanDef・leanHp・leanSpd(±0.1 まで)。装備の上限の外で、能力そのものに掛ける
const BEAT_QUEST_GEAR_ORDER_CAP = Object.freeze({ spdFlat: 5, hateBias: 0.15 });
const beatQuestGearOrderOf = (fx, k) => {
  const cap = BEAT_QUEST_GEAR_ORDER_CAP[k], v = fx && fx[k];
  return Number.isFinite(cap) && Number.isFinite(v) ? Math.max(-cap, Math.min(cap, v)) : 0;
};
const beatQuestLeanMul = (fx, k) => { const v = fx && fx[k]; return 1 + (Number.isFinite(v) ? Math.max(-0.1, Math.min(0.1, v)) : 0); };
const beatQuestStatsWithFx = (s, fx = {}) => {
  const la = beatQuestLeanMul(fx, 'leanAtk'), am = beatQuestGearAtkMul(fx) * la, dm = (1 + Math.min(BEAT_QUEST_GEAR_CAP.defUp, Math.max(0, Number.isFinite(fx && fx.guardUp) ? fx.guardUp : 0))) * beatQuestLeanMul(fx, 'leanDef');
  // 固定値を足した能力に今までの倍率を掛ける。固定値に強化・★・段をもう一度掛けない。
  const flat = (k) => Number.isFinite(fx && fx[k]) ? Math.max(0, fx[k]) : 0;
  const atkFlat = flat('atkFlat'), defFlat = flat('defFlat'), hpFlat = flat('hpFlat');
  const pow = Math.max(1, Math.round((s.pow + atkFlat) * am)), wise = Math.max(1, Math.round((s.wise + atkFlat) * am)), tough = Math.max(1, Math.round((s.tough + defFlat) * dm));
  // 素早さの装備は固定値なので、形の割合を掛けて丸めた後に足す。
  const spd = Number.isFinite(s.spd) ? Math.max(1, Math.round(s.spd * beatQuestLeanMul(fx, 'leanSpd')) + Math.round(beatQuestGearOrderOf(fx, 'spdFlat'))) : s.spd;
  return { ...s, pow, wise, tough, spd, hp: Math.max(1, Math.round((s.hp + hpFlat) * (1 + ((fx && fx.hp) || 0)) * beatQuestLeanMul(fx, 'leanHp'))), atk: Math.max(pow, wise), def: tough };
};
// 技の種類 → 使う能力の名前(ちから技 pow / かしこさ技 wise。無い・壊れた技はちから)
const beatQuestKindOf = (t) => (t && t.kind === 'wise' ? 'wise' : 'pow');
// 攻撃の値と、受ける割合(guard … 受ける側の丈夫さ・同じ種類の能力にかける数。攻める番は 1)
const beatQuestAtkValue = (a) => { const F = BEAT_QUEST_FORMULA; return (F.atkBase + Math.max(0, Number(a) || 0) * F.atkStat) * F.dmgAll; };
const beatQuestDefFrac = (u, kind, guard = 1) => {
  const F = BEAT_QUEST_FORMULA;
  const d = ((Number(u && u.tough) || 0) * F.defTough + (Number(u && u[kind]) || 0) * F.defSame) * Math.max(0, Number(guard) || 0);
  return F.defRef / (F.defRef + d);
};
// 冒険で伸びた火力は、今週のボスの点には持ち込まない。戦闘中の計算だけに使い、保存値は変えない。
const beatQuestAdventurePower = (lv, wpn, subs, exp = 0) => {
  const forge = (w) => {
    if (!w) return 0;
    const plus = Math.max(0, Math.min(28, Number(w.plus) || 0)), star = Math.max(1, Math.min(3, Number(w.star) || 1));
    // 通常の武器補正は全段の+に付く。冒険側の上積みを序盤と、上の段で開く+11以降に寄せる。
    const tier = Math.max(0, Math.min(3, (Number(w.tier) || 1) - 3));
    // 1段の+4〜5だけ伸びを少し抑える。+1〜3と、上の段の鍛え方はそのまま。
    const earlyForged = (Number(w.tier) || 1) === 1
      ? Math.min(3, plus) * 0.038 + Math.max(0, Math.min(5, plus) - 3) * 0.024
      : Math.min(5, plus) * 0.038;
    const forged = earlyForged + Math.min(5, Math.max(0, plus - 5)) * 0.001 + Math.max(0, plus - 10) * 0.04;
    // 持つだけの上積みは10ポイント。第2章の4〜6段で各8ポイント。上の段は鍛えた分だけ1.1〜1.3倍、星も鍛えた分にだけ掛ける。
    return 0.10 + tier * 0.08 + forged * (1 + tier * 0.10) * (1 + (star - 1) * 0.30);
  };
  // 装備・会心・支援と重ねられる。上限は85%から、メインの鍛冶で最大60ポイント、Lv13以降に最大30ポイントを追加。
  const n = Math.max(0, (Number(lv) || 1) - 1);
  const e = Math.max(0, Number(exp) || 0);
  // 章番号ではなく、この子が貯めた経験値。初期の大きな伸びは抑え、Lv13以降も緩やかに伸ばす。
  const early = 1 + 0.45 * Math.min(e / 100, 1) + 0.15 * Math.min(e / 340, 1);
  const late = 0.20 * Math.log1p(Math.max(0, n - 12) / 10);
  const highForgeCap = 0.60 * Math.min(1, Math.max(0, (Number(wpn && wpn.plus) || 0) - 10) / 18);
  const limit = 0.85 + highForgeCap + 0.30 * (1 - Math.exp(-Math.max(0, n - 12) / 6));
  const growth = 1 + Math.min(limit, Math.min(12, n) * 0.036 + forge(wpn) + subs.reduce((sum, x) => sum + forge(x.w) * 0.30, 0));
  return early * (growth + late);
};
// 物語と修行の、敵の防ぐ力。防御は数字のまま効く(190を超えた分を22%に弱める決まりは、社長 2026-12-31 r1226-564 でやめた)。攻撃の高さから来る守りだけ弱める
const beatQuestAdventureDefense = (foe) => {
  const soften = (n, knee, slope) => Math.min(n, knee) + Math.max(0, n - knee) * slope;
  return { ...foe, pow: soften(foe.pow, 50, 0.08), wise: soften(foe.wise, 50, 0.08) };
};
// 防ぐ番の補正(効き目 0〜1 → 0.3〜3.0)
const beatQuestGuardMul = (eff) => BEAT_QUEST_FORMULA.guardLo + BEAT_QUEST_FORMULA.guardSpan * Math.max(0, Math.min(1, Number(eff) || 0));
// 敵のステータス = 種族の土台 × 章(Lv)× 種類と章の強さ(boss.atk … 話の番号と手下・エリート・ミミックの倍率)× 難易度5段。
//   体力は今までの体力の表(boss.hp × 難易度)のまま。丈夫さは章の Lv で伸ばす(味方と同じ +4%/Lv の半分の伸び・味方の育ちが効くように)
//   lv が無い敵は boss.atk から章の Lv を見積もる(話の山場の式 0.45 + 0.055 × (話 − 1) の逆)
const beatQuestFoeLvOf = (boss) => (Number.isFinite(boss && boss.lv) ? Math.max(1, Math.round(boss.lv)) : Math.max(1, Math.round(1 + ((Number(boss && boss.atk) || 1) - 0.45) / 0.055)));
const beatQuestFoeStats = (boss, tier) => {
  const b = beatQuestBaseStats(boss.sp), lv = beatQuestFoeLvOf(boss), ti = beatQuestTierOf(tier);
  const am = (Number(boss.atk) || 1) * BEAT_QUEST_TIER_POWER.atk[ti];
  const pow = Math.max(1, Math.round(b.pow * am)), wise = Math.max(1, Math.round(b.wise * am));
  const tough = Math.max(1, Math.round(b.tough * (1 + 0.02 * (lv - 1))));
  return { lv, pow, wise, tough, atk: Math.max(pow, wise), def: tough, hpMax: Math.max(1, Math.round((Number(boss.hp) || 1) * BEAT_QUEST_TIER_POWER.hp[ti])) };
};

// ── ヘイト(社長 12/14 案A・§16-10): モンヒロバトル(32-tactics-units.jsx)の TACTICS_HATE・タイプ表・重みの曲線をそのまま読む ──
//   戦いの始め = tacticsHateStartOf(メイン + サブのタイプ)/ 行動のたび = 倍率 ×(行動の分 + 子の上乗せ)/
//   ラウンドの終わり = ヘイト × 0.7 + 倍率 × 15 × そのラウンドに与えたダメージの割合。上限 100・倒れたら 0
//   狙い = 重み (1 + 2 × 体力の減り) × ヘイトの倍率 の中から、戦いの種(ボスの id とラウンド)で決まった1つ。全体の技は今のまま全員
const beatQuestHateTable = () => (typeof TACTICS_HATE === 'object' && TACTICS_HATE ? TACTICS_HATE : { decay: 0.7, cap: 100, action: { atk: 2, unique: 4, dmgShare: 15, heal: 30, buff: 5, debuff: 8, taunt: 40 }, cardFlames: [15, 40] });
const beatQuestHateStart = (sp) => (typeof tacticsHateStartOf === 'function' ? tacticsHateStartOf(sp) : 0);
const beatQuestHateProfile = (sp) => (typeof tacticsHateProfile === 'function' ? tacticsHateProfile(sp) : { mult: 1, add: {}, always: 0 });
// 行動 → ヘイトの行動の名前(数えないときは null)。★3 の技は大技(unique)・弱体が効いた技は debuff・回復は heal
const beatQuestHateKind = (t, log) => {
  if (!log || log.k === 'rest') return null;
  if (log.k === 'heal') return 'heal';
  if (log.drain) return 'debuff';
  if (t && t.role === 'heal') return 'heal';
  return t && beatQuestTechStars(t) >= 3 ? 'unique' : 'atk';
};
// 1回で増える量(倍率まで掛けた物)。heal … 戻した量の割合(0〜1)
const beatQuestHateGain = (sp, kind, heal = 0) => {
  if (!kind) return 0;
  const H = beatQuestHateTable(), p = beatQuestHateProfile(sp);
  const base = kind === 'heal' ? (Number(H.action.heal) || 0) * Math.max(0, Math.min(1, Number(heal) || 0)) : Number(H.action[kind]) || 0;
  return (Number(p.mult) || 1) * (base + (Number(p.add && p.add[kind]) || 0) + (Number(p.always) || 0));
};
// 技の札に出す🔥の段(1〜3・0 は上がらない)。攻撃はラウンドのダメージの半分を出したとして見積もる(モンヒロバトルの札と同じ)
const beatQuestHateFlames = (sp, t) => {
  const H = beatQuestHateTable(); if (!t) return 0;
  const kind = t.role === 'heal' ? 'heal' : beatQuestTechStars(t) >= 3 ? 'unique' : 'atk';
  const v = beatQuestHateGain(sp, kind, kind === 'heal' ? 1 : 0) + (kind === 'heal' ? 0 : (Number(beatQuestHateProfile(sp).mult) || 1) * (Number(H.action.dmgShare) || 0) * (Number(H.cardDmgShareGuess) || 0.5));
  if (typeof tacticsHateGainLevel === 'function') return tacticsHateGainLevel(v);
  return v > 0 ? 1 + (H.cardFlames || [15, 40]).filter((x) => v >= x).length : 0;
};
// 今のヘイトの段(🔥0〜3・札に出す)。曲線の点(20・40)で区切る
const beatQuestHateLevel = (h) => { const v = Number(h) || 0; return v >= 60 ? 3 : v >= 40 ? 2 : v >= 20 ? 1 : 0; };
const beatQuestHateAdd = (st, i, v) => {
  const H = beatQuestHateTable();
  if (!Array.isArray(st.hate)) st.hate = st.members.map(() => 0);
  st.hate[i] = Math.max(0, Math.min(H.cap, Math.round(((Number(st.hate[i]) || 0) + v) * 10) / 10));
};
// ラウンドの終わり: 減らして、そのラウンドに与えたダメージの割合を足す。倒れた子は 0
const beatQuestHateRoundEnd = (st) => {
  const H = beatQuestHateTable(); if (!Array.isArray(st.hate)) return;
  const rd = Array.isArray(st.rd) ? st.rd : [], sum = rd.reduce((n, v) => n + (Number(v) || 0), 0);
  st.hate = st.members.map((m, i) => (m.hp > 0 ? Math.max(0, Math.min(H.cap, Math.round(((Number(st.hate[i]) || 0) * H.decay + (Number(beatQuestHateProfile(m.sp).mult) || 1) * (Number(H.action.dmgShare) || 0) * (sum > 0 ? (Number(rd[i]) || 0) / sum : 0)) * 10) / 10)) : 0));
  st.rd = st.members.map(() => 0);
};
// 狙いの重み(倒れた子は 0)。狙われやすさの装備は単体攻撃の重みだけに掛ける。
// ヘイトの点数・挑発や隠れ身で増減する量・全体技・かばうは元のまま。
const beatQuestAimWeights = (st) => {
  const bias = typeof TACTICS_TARGET_LOW_HP_BIAS === 'number' ? TACTICS_TARGET_LOW_HP_BIAS : 2;
  const hm = (i) => (typeof tacticsHateWeightMult === 'function' && Array.isArray(st.hate) ? tacticsHateWeightMult(st.hate, i) : 1);
  return st.members.map((m, i) => (m.hp > 0 ? (1 + bias * (1 - Math.max(0, Math.min(1, m.hp / Math.max(1, m.hpMax))))) * hm(i) * (1 + beatQuestGearOrderOf(m.fx, 'hateBias')) : 0));
};

// ── 戦いの組み立てと進め方(純粋な関数。状態を返す) ──
// 味方 3体 + 敵 1体。味方の素早さは種族のビートクエストの数字(beatQuestMemberStats の spd)。
// 敵(手下・物語の敵)の素早さ: 種族の元のガッツ(足の速さの代わり)とレベルから
const beatQuestSpeedOf = (sp, lv) => { const m = beatQuestMonOf(sp); const base = m ? Number(m.baseGuts) || 120 : 120; return Math.round(30 + base / 5 + (Number(lv) || 1)); };
// boss … 敵(今週のボス、または遠征の手下など。kind が無ければボス)。carry … 前の戦いから持ち越す体力([{hp}])
// 装備の重なりの上限と、攻撃の固有効果の数字(設計書 PLAN.md §B-4「いちばん強い組み合わせ」・窓口の答え 2026-12-12)。**数字はこの表だけから読む**。
//   装備がダメージを伸ばす物(攻撃の数字・連打の手甲・賭けの指輪の当たり)は同じ系統として足し、最後に上限をかける(掛け合わせない)。
//   atk … 守りを捨てた組みの上限(+140% = ×2.4)/ atkGuarded … 自分の守りが上限まである子の上限(+100% = ×2.0)。その間は守りの分だけまっすぐ下がる
//   guardDiv … 守りの積み具合の上限(攻めの上限を下げるのに使う) / streakStep・streakMax … 連打の手甲(1回ごとの足し算・回数)
//   gambleAt・gambleUp・gambleDown … 賭けの指輪(当たりの成績・当たりの足し算・外れの掛け算。外れは引き換えなので上限の外で掛ける)
//   defUp … 守り(guardUp)で上がる防御(丈夫さ)の上限(+100% = ×2・12/14 案A で「割る」から防御の数への上乗せに読み替えた)
const BEAT_QUEST_GEAR_CAP = Object.freeze({ atk: 1.4, atkGuarded: 1.0, guardDiv: 1.5, defUp: 1.0, streakStep: 0.06, streakMax: 3, gambleAt: 0.95, gambleUp: 0.15, gambleDown: 0.88, foeHurtMax: 0.18 });
// 道具でノーツを数え直す補正。技(精密など)の重みはそのまま。
const BEAT_QUEST_GEAR_NOTE_FACE = Object.freeze({ outer: 1.15, inner: 0.85, hold: 1.16, holdTap: 0.92, flick: 1.16, flickOther: 0.94 });
const beatQuestGearPct = (n) => Math.round(n * 100);
// 防具・アクセの伸び(社長 r1226-916・924・930 B案「装備ランクと強化で、数字がはっきり増える」)。数字はこの表だけ。読む時に計算するので、保存する物は無い
//   fxPlus・fxStar・fxMax … 通常装備の土台の割合(攻撃 +3% など)の、強化1段・★1つの増分と上限(基礎の何倍まで)
//   flat … 固定値の、強化1段の増分(+10 まで。+11 からは BEAT_QUEST_ARMOR_FIXED_GROWTH.plus)。いちばん大きい数字は、1段ごとに必ず1つ以上増える
//   rank … アクセの固定値の、装備ランクの足し増し 1+rank×(位−1)÷位(体の防具は、表の伸びがもう大きいので足さない)
//   pct・insc … 土台の割合と刻印の、装備ランクの伸び 1+□×√(位−1)。上の位ほどゆるやか
//   dup … 土台の割合と刻印の、限界突破1凸の伸び(強化は能力・凸は割合と刻印と強化の上限。社長 r1226-948)
// 今週のボス(ランキングの点になる)と、印を切ってある防具とアクセ作り(39-beat-quest-gear-craft.jsx)は、前の伸び(WEEK)のまま
const BEAT_QUEST_GEAR_GROW = Object.freeze({ fxPlus: 0.06, fxStar: 0.075, fxMax: 1.8, flat: 0.08, rank: 0.5, pct: 0.35, insc: 0.15, dup: 0.04 });
const BEAT_QUEST_GEAR_GROW_WEEK = Object.freeze({ week: true, fxPlus: 0.035, fxStar: 0.075, fxMax: 1.5, flat: 0.02, rank: 0, pct: 0, insc: 0, dup: 0 });
const beatQuestGearRankMul = (it, per) => 1 + per * Math.sqrt(Math.max(1, beatQuestArmorTierOf(it) || 1) - 1);
const beatQuestGearBaseFxMul = (it, G = BEAT_QUEST_GEAR_GROW) => {
  const p = Math.max(0, Math.min(BEAT_QUEST_FORGE.plusMax, Math.floor(Number(it && it.plus)) || 0));
  const s = Math.max(0, Math.min(BEAT_QUEST_FORGE.starMax - 1, (Math.floor(Number(it && it.star)) || 1) - 1));
  return Math.min(G.fxMax, 1 + G.fxPlus * p + G.fxStar * s) * beatQuestGearRankMul(it, G.pct) * (1 + G.dup * beatQuestGearDupOf(it));
};
// 守り(guardUp)の積み具合 1〜1.5。ダメージの足し算の上限を下げるのに使う(守りを積むほど攻めの上限が下がる)。受けるダメージは防御の数で減る(beatQuestStatsWithFx)
const beatQuestGuardDiv = (guardUp) => Math.min(BEAT_QUEST_GEAR_CAP.guardDiv, 1 + Math.max(0, Number.isFinite(guardUp) ? guardUp : 0));
// その子の、装備によるダメージの足し算の上限(守りを積むほど下がる: 守りなし +140% 〜 守りが上限 +100%)
const beatQuestGearDmgCap = (fx) => { const C = BEAT_QUEST_GEAR_CAP; return C.atk - (C.atk - C.atkGuarded) * ((beatQuestGuardDiv(fx && fx.guardUp) - 1) / (C.guardDiv - 1)); };
// 装備によるダメージの倍率。extra … その番だけの足し算(連打の手甲・賭けの指輪の当たり)。攻撃の数字と足してから上限(下は 0.05 で止める)
const beatQuestGearAtkMul = (fx, extra = 0) => Math.max(0.05, 1 + Math.min(beatQuestGearDmgCap(fx), (Number.isFinite(fx && fx.atk) ? fx.atk : 0) + (Number.isFinite(extra) ? Math.max(0, extra) : 0)));
// 経験値(12/18 12:07決定)。物語の遠征全体と修行の主1戦に同じ敵Lvの表を使う。
//   otherModeBase … 物語・修行の敵Lvが無い戦いの従来の基準。
//   早く倒すほど減る形(技を使った回数 × 12)はやめた。負けた戦いの分は入らない(そこまでに勝った戦いの分は残る)
const BEAT_QUEST_EXP = Object.freeze({ otherModeBase: 38, rateRef: 0.8, rateMin: 0.6, rateMax: 1, weight: Object.freeze({ minion: 1, elite: 2, mimic: 3, boss: 10 }) });
// kinds … この遠征の戦いの種類の並び(1戦だけの戦いは [その種類])
// 物語の通し話数と、修行で選んだLvを報酬の同じ物差しにする(他のモードは従来式)。
const beatQuestAdventureRewardLv = (run) => {
  const lv = run?.train ? Number(run.trainLv) : Number(run?.story);
  return Number.isInteger(lv) && lv > 0 ? lv : 0;
};
// 新しい武器の隊で、話より強すぎる時は経験値が減る(r1223-373)。隊の平均の Lv が2つ上までは減らず、そこから1つごとに2割ずつ・5% で止まる。初めてのクリアは減らさない
const BEAT_QUEST_EXP_FADE = Object.freeze({ free: 2, per: 0.2, floor: 0.05 });
const beatQuestExpFade = (st, rewardLv) => {
  if (st && st.run && st.run.ch >= 2) return 1; // 第2章からは、Lv が上がっても減らない(社長 r1226-710・742「育てれば進める」)
  const l = st && st.armed && rewardLv > 0 && !(st.run && st.run.firstClear === true) ? (st.members || []).map((m) => Number(m.lv)).filter(Number.isFinite) : [];
  return l.length ? Math.max(BEAT_QUEST_EXP_FADE.floor, Math.min(1, 1 - BEAT_QUEST_EXP_FADE.per * (l.reduce((a, b) => a + b, 0) / l.length - rewardLv - BEAT_QUEST_EXP_FADE.free))) : 1;
};
const beatQuestFightExp = (st, kinds) => {
  if (!st || st.over !== 'win') return 0;
  const W = BEAT_QUEST_EXP.weight, w = (k) => W[k] || W.boss;
  const list = Array.isArray(kinds) && kinds.length ? kinds : [st.foe.kind];
  const sum = list.reduce((n, k) => n + w(k), 0);
  // 攻める番に演奏した手は支援・回復も1回ずつ。防ぐ番の支援と「ためる」は数えない。
  // 第120話は復活の前に演奏した分も最後の1回にまとめる。
  const log = st.run?.phaseLog ? st.run.phaseLog.concat(st.log) : st.log;
  const hits = log.filter((x) => (x.k === 'ally' || (x.k === 'heal' && x.onAttack)) && Number.isFinite(x.rate));
  const avg = hits.length ? hits.reduce((n, x) => n + x.rate, 0) / hits.length / 100 : 0;
  const rate = Math.max(BEAT_QUEST_EXP.rateMin, Math.min(BEAT_QUEST_EXP.rateMax, avg));
  const rewardLv = beatQuestAdventureRewardLv(st.run);
  const base = rewardLv > 0 ? beatQuestAdventureBaseExp(rewardLv) : BEAT_QUEST_EXP.otherModeBase;
  const scale = beatQuestExpFade(st, rewardLv) * (rate / BEAT_QUEST_EXP.rateRef) * BEAT_QUEST_TIER_POWER.exp[beatQuestTierOf(st.tier)];
  const step = st.run?.step;
  if (rewardLv > 0 && st.run?.story && !st.run.train && Number.isInteger(step) && list[step] === st.foe.kind) {
    // 区切りごとの差で配る。同じ成績なら敵の組み合わせにかかわらず遠征全体で表の値になる。
    const prev = list.slice(0, step).reduce((n, k) => n + w(k), 0);
    const at = (n) => Math.round((base * n / sum) * scale);
    return Math.max(1, at(prev + w(st.foe.kind)) - at(prev));
  }
  return Math.max(1, Math.round((base * w(st.foe.kind) / sum) * scale));
};
// 隊員1体の装備の効き目 { fx, wpn, subs }。戦い(beatQuestTurnStart)と装備の画面で同じ数え方にする
//   equip … { gear, loadout, common?, weapons?, wield?, sub? }。key … 隊員の鍵 / sp … 種族 / lv … その子の Lv(サブ武器は開いた枠の数だけ効く・r1215-013)
const beatQuestMemberEquipFx = (equip, key, sp, lv) => {
  // 専用武器(r1213-001 追記3): 持たせていれば、今の装備の武器の枠の代わりに効く(攻撃 + 武器の技)。持っていなければ今の武器の枠のまま
  const wpn = equip && typeof beatQuestWieldOf === 'function' ? beatQuestWieldOf(equip.wield, equip.weapons, key, sp) : null;
  // 新しい武器(equip.arms)の時も、古い武器の枠は数えない
  const noWeapon = !!wpn || !!(equip && equip.arms);
  const lo = noWeapon && equip.loadout && equip.loadout[key] ? { ...equip.loadout, [key]: { ...equip.loadout[key], weapon: '' } } : equip && equip.loadout;
  // まとめた形(共通の5枠・equip.common)のときは、武器・腕・胸・お守り・楽器の5枠から数える(ダンジョン生まれの物は戦いの顔で効く)
  const grow = equip && equip.weekly ? BEAT_QUEST_GEAR_GROW_WEEK : BEAT_QUEST_GEAR_GROW; // 今週のボスとビートアタックは前の伸びのまま(ランキングの点が変わるため)
  const fx = equip?.storyEquip && equip.common && typeof beatQuestStoryEquipFx === 'function'
    ? equip.arms && typeof beatQuestGcOn === 'function' && beatQuestGcOn() ? beatQuestGcEquipFx(equip.common, equip.storyEquip, key, noWeapon, equip.farm) // 新しい武器の時は、防具とアクセも新しい育ち方で数える
    : beatQuestStoryEquipFx(equip.common, equip.storyEquip, key, noWeapon, (it) => beatGearBattleFx(it, grow))
    : equip && equip.common && typeof beatGearCommonFx === 'function' ? { ...beatGearCommonFx(equip.common, key, noWeapon, grow) } : equip ? { ...beatQuestGearFx(lo, equip.gear, key, grow) } : {};
  if (wpn) for (const [k, v] of Object.entries(beatQuestWeaponFx(wpn))) if (Number.isFinite(v) && v) fx[k] = (fx[k] || 0) + v;
  // 形の傾き(メインだけ・r1216-001 Q14-2)
  if (wpn && typeof beatQuestWeaponLeanOf === 'function') { const L = beatQuestWeaponLeanOf(wpn.form); for (const [k, v] of [['leanAtk', L.atk], ['leanDef', L.def], ['leanHp', L.hp], ['leanSpd', L.spd]]) if (v) fx[k] = v; }
  // サブ武器(社長 12/14 案A・直し): 1本につき選んだわざ1つ(威力はメインと同じ)と、その武器の数字の 30% の上乗せ
  const subs = equip && typeof beatQuestSubOf === 'function' ? beatQuestSubOf(equip.sub, equip.weapons, key, sp, lv).filter((x) => !wpn || x.w.uid !== wpn.uid) : [];
  if (subs.length) for (const [k, v] of Object.entries(beatQuestSubFx(subs))) if (v) fx[k] = (fx[k] || 0) + v;
  return { fx, wpn, subs };
};
// 持っている武器のわざ(メインの全部 + サブ1本につき選んだ1つ)。戦い(beatQuestTurnStart)と技セットの窓(BeatQuestTechSheet)で同じ物を使う
//   (窓と戦いで候補がずれないように・#9983 の残り)
const beatQuestWeaponTechsFor = (wpn, subs) => [...(wpn ? beatQuestWeaponActiveTechs(wpn) : []), ...(Array.isArray(subs) ? subs : []).map((x) => beatQuestSubTech(x.w, x.s)).filter(Boolean)];
// 同じ名前の自身のわざがある武器のわざは、威力を高い方にする(r1213-001 追記42・案A)。自身版の威力を使うときはガッツも自身版(威力とガッツは組)。ランク・譜面(stars)は武器版のまま
const beatQuestWeaponTechsMerged = (sp, wt) => { const own = beatQuestTechsOf(sp); return wt.map((t) => { const o = own.find((x) => beatQuestTechMatchKey(x) === beatQuestTechMatchKey(t)); return o && Number(o.power) > Number(t.power) ? { ...t, power: o.power, guts: o.guts } : t; }); };
const beatQuestMemberWeaponTechs = (equip, key, sp, lv) => { const { wpn, subs } = beatQuestMemberEquipFx(equip, key, sp, lv); return beatQuestWeaponTechsMerged(sp, beatQuestWeaponTechsFor(wpn, subs)); };
// 保存する技の id。武器のわざで、その子自身に同じ名前のわざがある物は自身のわざの id で残す(武器を外したら自身のわざに戻る・r1213-001 追記41)
const beatQuestTechSaveId = (sp, extra, t) => {
  if (!t || t.from !== 'weapon') return t && t.id;
  if (beatQuestExtraTechs(extra).filter((x) => beatQuestTechMatchKey(x) === beatQuestTechMatchKey(t)).length !== 1) return t.id;
  const o = beatQuestTechsOf(sp).find((x) => beatQuestTechMatchKey(x) === beatQuestTechMatchKey(t));
  return o ? o.id : t.id;
};
// 別の技を付け外ししても、同名で隠れていた選択は元のIDと順序で残す(依頼05・11・窓口が合格 12/17)。
// 同名の技そのものを「外す」ときだけ選択を外す。品物・熟練には触れない。
const beatQuestTechSaveIds = (sp, lv, saved, extra, ids) => {
  const { byId, read } = beatQuestTechSelection(sp, lv, extra);
  const next = new Set(ids.filter((id) => byId.has(id))), kept = new Set(), out = new Set();
  for (const id of Array.isArray(saved) ? saved : []) {
    const t = read(id);
    if (t && next.has(t.id)) { kept.add(t.id); out.add(id); }
  }
  for (const id of next) {
    if (!kept.has(id)) out.add(beatQuestTechSaveId(sp, extra, byId.get(id)));
  }
  // 選んであったIDを押し出して消さない。古い同名2枠で埋まっているときは、別の技を外してから付ける。
  return out.size <= BEAT_QUEST_TECH_MAX ? [...out] : null;
};
// equip … { gear, loadout }(装備・③)。無ければ装備なし
// ch … 物語・修行・クエストバトルの章(39-beat-quest-foe-set.jsx の技の組を使う)。今週のボス・ラッシュは渡さない
// ── 港町ミナトーン(第2章)。物語とクエストバトルは、同じ技・同じ仕掛けで戦う ──
// 道中1技と、山場の3技。港の主は戦況で次の技を選ぶ。全体かどうかは距離や種族に任せず、表で決める。
// 山場のライフは物語の表をそのまま使う。ここで別の値をかぶせない。atk はちからとかしこさの高い側。
const beatQuestPortMove = (name, power, target = 'one', mul = 1) => Object.freeze({ name, power, target, mul });
const beatQuestPortFoe = (atk, road, ...skills) => Object.freeze({ atk, road, skills: Object.freeze(skills) });
const BEAT_QUEST_PORT_FOES = Object.freeze({
  11: beatQuestPortFoe(222, beatQuestPortMove('霧つぶて', 12),
    beatQuestPortMove('浮きはじき', 18), beatQuestPortMove('長ぐつ返し', 30, 'all'), beatQuestPortMove('水のゆりかご', 26)),
  12: beatQuestPortFoe(360, beatQuestPortMove('階段流し', 18, 'all'),
    beatQuestPortMove('翔べ泡沫の刃よ', 20, 'all'), beatQuestPortMove('祈れ潮路の環よ', 32, 'all'), beatQuestPortMove('海よ時を巻きもどせ', 26, 'all')),
  13: beatQuestPortFoe(445, beatQuestPortMove('枕はこび', 13),
    beatQuestPortMove('綱さらい', 30), beatQuestPortMove('布団なだれ', 18), beatQuestPortMove('帆柱倒し', 42)),
  14: beatQuestPortFoe(415, beatQuestPortMove('背表紙打ち', 13),
    beatQuestPortMove('根のはさみ', 13), beatQuestPortMove('しおり抜き', 22, 'all'), beatQuestPortMove('花びらの嵐', 34, 'all')),
  15: beatQuestPortFoe(470, beatQuestPortMove('貝の拍子木', 20, 'all'),
    beatQuestPortMove('傘の石突き', 28), beatQuestPortMove('網渡り', 30, 'all'), beatQuestPortMove('投網の輪舞', 26, 'all')),
  16: beatQuestPortFoe(640, beatQuestPortMove('忍び足', 14),
    beatQuestPortMove('寝ぼけ投げ', 34), beatQuestPortMove('綱のうなり', 21, 'all'), beatQuestPortMove('寝返り大波', 26)),
  17: beatQuestPortFoe(449, beatQuestPortMove('影踏み', 14),
    beatQuestPortMove('爪弾き', 18), beatQuestPortMove('水晶のアルペジオ', 42, 'all'), beatQuestPortMove('三弦の和音', 27, 'all')),
  18: beatQuestPortFoe(560, beatQuestPortMove('魚群返し', 20, 'all'),
    beatQuestPortMove('三つ又突き', 28), beatQuestPortMove('逆風の門', 28, 'all'), beatQuestPortMove('沖つ波', 32, 'all')),
  19: beatQuestPortFoe(698, beatQuestPortMove('針走り', 15),
    beatQuestPortMove('黒弓の一閃', 30), beatQuestPortMove('仮面のカノン', 31, 'all'), beatQuestPortMove('影縫い', 26)),
  20: beatQuestPortFoe(615, beatQuestPortMove('泡の檻', 22, 'all'),
    beatQuestPortMove('ひれ返し', 11), beatQuestPortMove('深海のうた', 31, 'all'), beatQuestPortMove('天まで潮吹き', 29, 'all')),
});
const BEAT_QUEST_PORT_SECOND = Object.freeze({ elite: beatQuestPortMove('追い風蹴り', 18), mimic: beatQuestPortMove('からくり噛み', 20) });
const beatQuestPortBoss = (st) => st?.foe?.kind === 'boss' ? st.foe.port : null;
// 周回は物語より道中が1戦長く、オートでは防御しない。周回表を掛ける前に港のボスの土台を決める。
// 封印と潮吹きはこちらの手数が減る。終盤の周回だけ攻撃をもう一段下げる。
const BEAT_QUEST_PORT_LAP_BOSS = Object.freeze({ hp: 0.8, atk: 0.6, lastAtk: 0.5 });
// 予告を出すのは開戦時と敵が動いた直後だけ。編成画面の開閉、EXによる手番の
// 延期、演奏時間では引き直さない。戦いの区切りからの再開にも元の種を使う。
// 第2・3章のボスの行。宝箱の島の分は 39-beat-quest-island.jsx
const beatQuestPortRow = (no) => BEAT_QUEST_PORT_FOES[no] || (typeof BEAT_QUEST_ISLAND_FOES === 'object' && BEAT_QUEST_ISLAND_FOES[no]) || null;
const beatQuestPortPlans = (no) => no >= 11 && no <= 30;
const beatQuestPortIndex = (f) => f.port.next ?? (f.port.acts % f.techs.length);
const beatQuestPortPlan = (st, seed, used = null) => {
  const f = st.foe, p = f.port;
  const previous = p.last, twice = used != null && used === previous;
  p.last = used;
  const ready = used !== null && used !== 2, alive = st.members.filter(m => m.hp > 0);
  const low = f.hp * 2 < f.hpMax;
  let weights;
  if (p.no > 20) {
    weights = beatQuestIslandWeights(st, used); // 宝箱の島(39-beat-quest-island.jsx)
  } else if (p.no === 11) {
    const healthy = st.members.filter(m => 2 * m.hp > m.hpMax).length === 3;
    const weak = st.members.some(m => m.hp > 0 && 2 * m.hp <= m.hpMax);
    weights = [28, healthy ? 72 : 18, used === null || used === 2 ? 0 : weak ? 80 : 18];
  } else if (p.no === 12) {
    // 巻きもどしの対象と同じ二つの弱体欄。期限が切れたものは数えない。
    const count = [f.ad, f.xd].reduce((n, box) => n + Object.values(box || {}).filter(x => x.t > 0).length, 0);
    weights = [32, 32, used === null || used === 2 ? 0 : 24 + 40 * count];
  } else if (p.no === 13) {
    const cover = alive.some(m => m.ac?.t > 0 && m.ac.v > 0);
    weights = [low ? 15 : 40, 28, ready ? (cover ? 108 : 16) + (low ? 42 : 0) : 0];
  } else if (p.no === 14) {
    const buff = st.members.some((m) => m.hp > 0 && BEAT_QUEST_ARM_BUFFS.some((id) => beatQuestArmOn(m.ab, id)));
    // 嵐は初手と連発を避ける。栞を抜き終えた後なら、解除後の状態を見る。
    const storm = used === null || used === 2 ? 0 : (buff ? 12 : 34) * (previous === 2 ? .5 : 1) * (2 * f.hp < f.hpMax ? 2 : 1);
    weights = [32, buff ? 96 : 20, storm];
  } else if (p.no === 15) {
    const tired = alive.some(m => m.guts <= 25);
    const full = alive.length && alive.every(m => m.guts >= 60);
    weights = [tired ? 98 : 24, 36, ready ? (full ? 105 : 15) : 0];
  } else if (p.no === 16) {
    // 起床の予告は投げとうなりの二択。投げを続けた後も大波は65%のまま。
    const weak = alive.some(m => 2 * m.hp <= m.hpMax);
    if (used === null) weights = weak ? [75, 25, 0] : [55, 45, 0];
    else if (used === 0) {
      const again = twice ? 0 : weak ? 20 : 10;
      weights = [again, 35 - again, 65];
    } else {
      const waking = p.awake && st.round < p.awake + 2;
      weights = [24, 70, ready ? (waking ? 50 : 18) : 0];
    }
  } else if (p.no === 17) {
    weights = [25, p.open ? 18 : 76, ready ? (p.open ? 100 : 13) : 0];
  } else if (p.no === 18) {
    // 手を終えた時点で、次のラウンドの潮を読む。予告後の手番延期では引き直さない。
    const flood = used === null || st.round % 2 === 0;
    const one = alive.filter(m => 2 * m.hp <= m.hpMax).length === 1;
    weights = [one ? 125 : 25, flood ? 20 : 82, ready ? (flood ? 88 : 15) : 0];
  } else if (p.no === 19) {
    const seal = ready && !p.seal && beatQuestPortSealTarget(st) >= 0;
    weights = [low ? 56 : 25, low ? 66 : 30, seal ? (low ? 24 : 74) : 0];
  } else {
    // 潮吹きの直後に息を空に戻す。以後は実際に技を使うたびに一つためる。
    p.breath = used === null || used === 2 ? 0 : (p.breath || 0) + 1;
    const spout = [0, 0, 30, 50, 70, 100][p.breath];
    // 3体そろっていれば全体技を多めに。2連続の後は通常技の枠だけをもう一方へ渡す。
    const fin = twice ? (used === 0 ? 0 : 1) : st.members.every((m) => m.hp > 0) ? 0.3 : 0.65;
    weights = [(100 - spout) * fin, (100 - spout) * (1 - fin), spout];
  }
  // 直前の技もくじの種に含める。潮吹きは息ごとの同じくじで旧版と比較する。
  if (p.no !== 20 && used != null) seed ^= Math.imul(used + 1, 0x9e3779b1);
  if (twice) weights[used] = 0;
  const roll = beatQuestRng(seed ^ Math.imul(p.acts + 1, 0x6d2b79f5) ^ p.no)();
  const draw = roll * (weights[0] + weights[1] + weights[2]);
  p.next = draw < weights[0] ? 0 : draw < weights[0] + weights[1] ? 1 : 2;
};
const beatQuestPortSpoutPower = (p) => BEAT_QUEST_PORT_FOES[20].skills[2].power + 2 * ((p.breath ?? 2) - 2);
const beatQuestPortBegin = (st, no, pool, few, lap, seed) => {
  const f = st.foe, row = beatQuestPortRow(no), ti = beatQuestTierOf(st.tier);
  if (!row) return;
  const boss = f.kind === 'boss', elite = f.kind === 'elite', mimic = f.kind === 'mimic';
  const roadHp = Math.round((1050 + 75 * (no - 11)) * (elite ? 1.55 : mimic ? 1.2 : 1));
  const lapBoss = no > 20 ? beatQuestIslandLapBoss(no) : { hp: BEAT_QUEST_PORT_LAP_BOSS.hp, atk: no >= 19 ? BEAT_QUEST_PORT_LAP_BOSS.lastAtk : BEAT_QUEST_PORT_LAP_BOSS.atk };
  const [upHp, upAtk] = beatQuestArmFoeUp(no); // 味方の武器の能力の分(r1226-591)。山場のライフには、もう掛かっている
  const atk = (boss ? row.atk * (lap ? lapBoss.atk : 1) : Math.round((160 + 8 * (no - 11)) * (elite ? 1.35 : mimic ? 1.2 : 1))) * upAtk;
  const base = beatQuestBaseStats(f.sp), scale = atk * BEAT_QUEST_TIER_POWER.atk[ti] * few / Math.max(1, base.pow, base.wise);
  f.pow = Math.max(1, Math.round(base.pow * scale)); f.wise = Math.max(1, Math.round(base.wise * scale)); f.atk = Math.max(f.pow, f.wise);
  // 山場は人数と段の補正がすでに済んでいる。周回だけ手下が1戦多い分を調整する。
  const hp = boss ? f.hpMax * (lap ? lapBoss.hp : 1) : roadHp * BEAT_QUEST_TIER_POWER.hp[ti] * few * upHp;
  f.hp = f.hpMax = Math.max(1, Math.round(hp));
  // 譜面・音・動きは元の同じランクの技から。上の章で使うランクの技名を流用しない。
  const skills = boss ? row.skills : elite || mimic ? [row.road, BEAT_QUEST_PORT_SECOND[f.kind]] : [row.road];
  f.techs = skills.map((skill, i) => {
    const choices = pool.filter((t) => t.rank === i + 1);
    const t = choices.find((x) => beatQuestTechTarget(x) === skill.target) || choices[0] || pool[0];
    return t.chartId || t.id;
  });
  f.port = { no, acts: 0 };
  if (!boss) return;
  beatQuestPortShieldUp(f);
  // 眠り・弦・潮吹きで一時的に変わる割合だけを持つ。
  // 技とEXが同じ隙を狙えるようにし、周回では物語の分を重ねない。
  if (beatQuestPortPlans(no)) beatQuestPortPlan(st, seed);
  if (no > 20) { beatQuestIslandBegin(st, lap); return; }
  if (no === 16) f.port.awake = 0;
  if (no === 17) {
    f.port.open = false;
    f.port.marks = st.members.map(() => false);
    f.port.missing = st.members.map((m) => !m.techs.some((id) => beatQuestPortAttack(beatQuestTechById(m.sp, id, m))));
  }
  if (no === 18) f.el = 'water';
  if (no === 19) f.port.seal = null;
  if (no === 20) { f.port.rest = false; f.port.untied = false; }
  f.adventureTaken = no === 16 ? 0.6 : no === 17 ? BEAT_QUEST_PORT_TRAIT[17].closed : 1;
};
// ── 港のボスの特徴(社長 2026-12-31 r1226-581〜583「生き返りやシールドとかもモンスターの特徴であってもいいね」) ──
//   shield … シールドの厚み(最大ライフに対する割合)/ layers … 何枚か。1回の攻撃で割れるのは1枚まで / rage … 攻撃が上がる割合
const BEAT_QUEST_PORT_TRAIT = Object.freeze({
  11: Object.freeze({ shield: 0.35, layers: 1 }),                    // 泡のシールドをまとって始まる
  12: Object.freeze({ back: 0.5, rage: 0.25 }),                     // 倒した瞬間に1回だけ、時を巻きもどして立ち上がる
  13: Object.freeze({ shield: 0.07, layers: 3, rage: 0.2 }),       // 3枚重ね。割るごとに攻撃が上がる
  14: Object.freeze({ rage: 0.22, max: 0.6 }),                      // こちらの強化を抜き取って、自分の力にする
  15: Object.freeze({ heal: 0.001 }),                               // 吸ったガッツ1につき、最大ライフのこの割合だけ回復
  16: Object.freeze({ rage: 0.13, max: 1 }),                         // 起きてから、ラウンドごとに攻撃が上がり続ける
  17: Object.freeze({ closed: 0.4 }),                               // 全員の弦がそろうまで割れないシールド(受けるダメージの割合)
  18: Object.freeze({ shield: 0.04, layers: 1, again: true }),      // 満ち潮になるたびに張り直す
});
const beatQuestPortRage = (p) => { const r = BEAT_QUEST_PORT_TRAIT[p.no]; p.rage = Math.min(r.max || 9, (p.rage || 0) + r.rage); };
const beatQuestPortShieldUp = (f) => {
  const r = f.port && f.kind === 'boss' ? BEAT_QUEST_PORT_TRAIT[f.port.no] : null;
  if (r && r.shield) { f.port.shMax = Math.round(f.hpMax * r.shield); f.port.sh = f.port.shMax; f.port.layers = r.layers; }
};
// 戦いの始めにライフの倍率を掛けた後(話の強さ・周回・隊の道具の分)、シールドの厚みも今のライフに合わせる
const beatQuestPortShieldFit = (f) => {
  if (!f.port || !f.port.shMax || f.port.broke) return;
  const shMax = Math.round(f.hpMax * BEAT_QUEST_PORT_TRAIT[f.port.no].shield);
  f.port = { ...f.port, shMax, sh: shMax };
};
// 敵のライフを減らす前に、シールドで受ける。返す値 = ライフへ通る分。割った一撃の余りは通らない
const beatQuestPortShield = (st, v) => {
  const p = beatQuestPortBoss(st);
  if (!p || !(p.sh > 0) || !(v > 0)) return v;
  p.sh = Math.max(0, p.sh - v); p.shHit = p.sh ? 'hold' : 'break';
  if (!p.sh) {
    p.layers -= 1; p.broke = (p.broke || 0) + 1;
    if (BEAT_QUEST_PORT_TRAIT[p.no].rage) beatQuestPortRage(p);
    if (p.layers > 0) p.sh = p.shMax;
  }
  return 0;
};
const beatQuestPortRevive = (st) => {
  const f = st.foe, p = beatQuestPortBoss(st), r = p && BEAT_QUEST_PORT_TRAIT[p.no];
  if (!r || !r.back || f.hp > 0 || p.back) return false;
  p.back = 1; f.hp = Math.round(f.hpMax * r.back); f.ad = {}; f.xd = {}; beatQuestPortRage(p);
  const log = st.log[st.log.length - 1]; if (log) log.revive = f.hp;
  return true;
};
// 敵の札に出す、いまの特徴(シールドの残り・上がった攻撃)
const beatQuestPortTraitMarks = (st) => {
  const p = beatQuestPortBoss(st), r = p && BEAT_QUEST_PORT_TRAIT[p.no], out = []; if (p && p.no > 20) return beatQuestIslandMarks(st); if (!r || st.over) return out;
  if (p.sh > 0) out.push({ k: 'shield', t: r.layers > 1 ? `シールド ${p.layers}枚` : 'シールド' });
  if (r.closed && !p.open) out.push({ k: 'shield', t: '弦のシールド' });
  if (p.rage > 0) out.push({ k: 'up', t: `攻撃 +${Math.round(p.rage * 100)}%` });
  return out;
};
const beatQuestPortTech = (st, t) => {
  const f = st.foe, p = f.port, row = beatQuestPortRow(p.no), i = beatQuestPortIndex(f);
  const a = f.kind === 'boss' ? row.skills[i] : i ? BEAT_QUEST_PORT_SECOND[f.kind] : row.road;
  const element = f.kind === 'boss' && p.no === 18 ? { portEl: st.round % 2 ? 'water' : 'wind' } : {};
  const up = p.no > 20 ? beatQuestIslandMul(st) : (p.awake && st.round < p.awake + 2 ? 1.3 : 1) * (1 + (p.rage || 0));
  const story = st.armed && st.run?.ch >= 2 && beatQuestStoryPowerOf(st.run);
  const boss = f.kind === 'boss';
  const power = boss && p.no === 20 && i === 2 ? beatQuestPortSpoutPower(p)
    : story && !boss && i === 1 ? story.roadSecond ?? a.power : a.power;
  return { ...t, ...element, name: a.name, bqRuleName: t.name, target: p.no > 20 && f.kind === 'boss' ? beatQuestIslandTarget(p, i, a.target) : a.target, power, portMul: up, rank: i + 1, best: i === 2 };
};
// 眠りとひと休みに防御の番を出さない。敵より速い仲間の番は覚えておき、速度順の境目で処理する。
const beatQuestPortOrder = (st, order) => {
  const p = beatQuestPortBoss(st);
  if (!p) return order;
  if (p.no > 20) return beatQuestIslandTwice(st) ? [...order, { who: 'foe', i: 0 }] : order;
  if (p.no === 11 && !p.acts) return order.filter(q => q.who === 'foe').concat(order.filter(q => q.who !== 'foe'));
  if (p.no === 16 && !p.awake && st.round >= 4) {
    p.awake = st.round; st.foe.adventureTaken = 1;
    if (st.log.length) st.log[st.log.length - 1].port = 'wake';
  }
  if ((p.no !== 16 || p.awake) && !p.rest) return order;
  const at = order.findIndex((q) => q.who === 'foe');
  p.before = order.slice(0, at).map((q) => q.i);
  if (p.rest && !p.before.length) { p.rest = false; st.foe.adventureTaken = 1; }
  return order.filter((q) => q.who !== 'foe');
};
// 一撃ごとに適用。会心で布団を貫く。起きるかどうかは軽減前の値で調べる。
const beatQuestPortDamage = (st, v, crit) => {
  const p = beatQuestPortBoss(st);
  if (!p) return v;
  if (p.no === 11 && v > 450) return 450 + Math.round((v - 450) * 0.6);
  if (p.no === 13 && !crit) return Math.round(v * (1 - 0.3 * st.foe.hp / st.foe.hpMax));
  return v;
};
// ばち、指揮棒、かばう技、強化延長は支援。弱体を伴う攻撃、攻撃しながら回復する伝説は攻撃。
const beatQuestPortAttack = (t) => {
  if (!t || t.help || beatQuestSupportOf(t)) return false;
  if (t.from !== 'arm') return true;
  // 新しい技は同じ武器でも役割が違う（剣の強化延長・かばうは支援、会心は攻撃）。
  if (t.armRole) {
    const r = t.armRole;
    return !(r.teamGuts || r.atkUp || r.defUp || r.cover || r.longBuff || r.wall || r.regen || r.heal || r.revive || r.lastStand);
  }
  return !beatQuestArmGuardTech(t) && !['stick', 'baton', 'gauntlet', 'sword', 'flag'].includes(t.form);
};
// 札にも判定と同じ条件を使う。名前や威力が同じでも、味方だけを助ける技と支援の付随ダメージは対象外。
const beatQuestPortTechMark = (b, m, tech) => {
  const p = beatQuestPortBoss(b);
  if (p && p.no > 20) return beatQuestIslandTechMark(b, m, tech);
  if (!p || b.over || !m || m.hp <= 0 || !beatQuestPortAttack(tech)) return undefined;
  if (p.no === 17) return '弦';
  if (p.no === 20 && p.rest && !p.untied) return '的';
  return undefined;
};
const beatQuestPortMarks = (st) => st.members.map((m, i) => m.hp > 0 && !!st.foe.port?.marks?.[i]);
// 影縫いは使える攻撃のうち最も強い技を一度だけ外す。代わりの手を残せない子は除く。
const beatQuestPortSealPick = (st, skip = -1) => {
  let best = null;
  st.members.forEach((m, i) => {
    if (i === skip || m.hp <= 0 || m.techs.length < 2) return;
    const ready = m.techs.map((id, at) => ({ id, at, t: beatQuestTechById(m.sp, id, m) }))
      .filter(({t}) => t && m.guts >= (st.tl ? beatQuestTalentCost(st, i, t) : beatQuestTechCost(t)));
    if (ready.length < 2) return;
    for (const {id, at, t} of ready) {
      if (!t.help && t.power > (best?.power || 0)) best = {i, id, at, power: t.power};
    }
  });
  return best;
};
const beatQuestPortSealTarget = st => beatQuestPortSealPick(st)?.i ?? -1;
const beatQuestPortUnseal = (st, p, only = null) => {
  for (const k of ['seal', 'seal2']) if (p[k] && (only == null || p[k].i === only || st.members[p[k].i].hp <= 0)) { st.members[p[k].i].techs.splice(p[k].at || 0, 0, p[k].id); p[k] = null; }
};
const beatQuestPortAfterFoe = (st, log) => {
  const f = st.foe, p = f.port;
  const used = beatQuestPortIndex(f);
  p.acts = f.acts;
  if (f.kind !== 'boss') return;
  if (p.no > 20) { beatQuestIslandAfterFoe(st, log, used); beatQuestPortPlan(st, st.run?.seed, used); beatQuestIslandSync(st); return; }
  if (p.no === 12 && used === 2) {
    for (const box of [f.ad, f.xd]) {
      for (const [id, x] of Object.entries(box || {})) {
        x.t -= 1;
        if (x.t <= 0) delete box[id];
      }
    }
    log.port = 'rewind';
  }
  if (p.no === 14 && used === 1) {
    const id = BEAT_QUEST_ARM_BUFFS.find((k) => st.members.some((m) => m.hp > 0 && beatQuestArmOn(m.ab, k)));
    if (id) { for (const m of st.members) delete m.ab[id]; beatQuestPortRage(p); log.stole = id; }
    log.port = 'bookmark';
  }
  if (p.no === 19 && used === 2 && !p.seal && log.vs?.[log.aim] > 0) {
    const pick = beatQuestPortSealPick(st);
    if (pick && pick.i === log.aim) {
      const {i, id, at} = pick;
      st.members[i].techs.splice(at, 1);
      p.seal = { i, id, at };
      const b = beatQuestPortSealPick(st, i); // もう1体の強い技も封じる
      if (b) { st.members[b.i].techs.splice(b.at, 1); p.seal2 = { i: b.i, id: b.id, at: b.at }; }
      log.port = 'seal';
    }
  }
  if (p.no === 20 && used === 2 && st.members.some((m) => m.hp > 0)) {
    p.rest = true; p.before = null; f.adventureTaken = 1.5; log.breath = p.breath ?? 2; log.port = 'spout';
  }
  if (beatQuestPortPlans(p.no)) beatQuestPortPlan(st, st.run?.seed, used);
};
// 16話は目を覚ましたときに本来の番がまだなら、そこに戻す。20話は演奏時間によらず次の敵の番まで。
const beatQuestPortHit = (st, log, hit, attack) => {
  const f = st.foe, p = f.port;
  if (p.no === 16 && !p.awake && hit >= 500 * f.adventureTaken && f.hp > 0) {
    p.awake = st.round; f.adventureTaken = 1; log.port = 'wake';
    const at = st.queue.filter((q) => q.who === 'ally' && p.before.includes(q.i)).length;
    if (at && !st.foeSkip) st.queue.splice(at, 0, { who: 'foe', i: 0 });
    else if (at) st.foeSkip = 0;
  }
  if (p.no === 20 && p.rest && !p.untied && (attack || f.hp <= 0) && hit > 0) { p.untied = true; log.port = 'untie'; }
};
// EXの確定記録を読む。個別の攻撃と攻撃に参加した枠だけを点灯し、支援・反撃待ちを含めない。
const beatQuestPortEx = (st) => {
  const p = beatQuestPortBoss(st), log = st.log[st.log.length - 1];
  if (!p || log?.k !== 'ex') return;
  if (p.no > 20) { beatQuestIslandEx(st); if (st.over) beatQuestPortEnd(st); return; }
  if (p.no === 17) {
    const { hit, team, of } = beatQuestExPartsOf(st, log.list.map((x) => x.i));
    const attacks = (parts) => parts.some(([id]) => id === 'hit');
    for (const x of log.list) if (attacks(of(x.i))) p.marks[x.i] = true;
    if (hit && attacks(hit.c.parts)) for (const i of team) p.marks[i] = true;
  }
  beatQuestPortHit(st, log, Math.max(log.cv || 0, ...log.list.map((x) => x.v)), true);
  if (st.over) beatQuestPortEnd(st);
};
const beatQuestPortAfterAlly = (st, i, t) => {
  const p = st.foe.port, log = st.log[st.log.length - 1];
  if (p.no > 20) { beatQuestIslandAfterAlly(st, i, t); return; }
  if (p.shHit) { log.shield = p.shHit; delete p.shHit; } // 場面に「割れた・防がれた」を出す
  const attack = log.k === 'ally' && beatQuestPortAttack(t);
  if (p.no === 17 && attack) p.marks[i] = true;
  beatQuestPortUnseal(st, p, i);
  beatQuestPortHit(st, log, log.k === 'ally' ? log.v : log.dmg || 0, attack);
  if (p.rest && p.before && p.before[p.before.length - 1] === i) { p.rest = false; st.foe.adventureTaken = 1; }
};
const beatQuestPortRoundEnd = (st) => {
  const p = st.foe.port;
  if (p.no > 20) { beatQuestIslandRoundEnd(st); return; }
  if (p.no === 15) {
    let took = 0;
    for (const m of st.members) if (m.hp > 0) { const g = Math.min(10, m.guts); m.guts -= g; took += g; }
    const was = st.foe.hp;
    if (st.foe.hp > 0) st.foe.hp = Math.min(st.foe.hpMax, st.foe.hp + Math.round(st.foe.hpMax * BEAT_QUEST_PORT_TRAIT[15].heal * took));
    if (took > 0) st.log[st.log.length - 1].drain = { guts: took, hp: st.foe.hp - was }; // 場面に「ガッツを吸われた」を出す
  }
  if (p.no === 16 && p.awake) beatQuestPortRage(p);
  if (p.no === 17) {
    const up = st.members.filter((m) => m.hp > 0).length;
    p.open = up > 0 && st.members.every((m, i) => m.hp <= 0 || p.marks[i]);
    if (p.open) st.log[st.log.length - 1].port = 'chord';
    p.marks.fill(false);
    st.foe.adventureTaken = p.open ? 1.35 : BEAT_QUEST_PORT_TRAIT[17].closed;
  }
  if (p.no === 18) { st.foe.el = st.round % 2 ? 'wind' : 'water'; if (st.foe.el === 'water') { beatQuestPortShieldUp(st.foe); st.log[st.log.length - 1].tide = true; } }
};
const beatQuestPortEnd = (st) => {
  const p = st.foe.port;
  if (p.no > 20) { beatQuestIslandEnd(st); st.foe.adventureTaken = 1; return; }
  beatQuestPortUnseal(st, p);
  if (p.no === 17) { p.marks.fill(false); p.open = false; }
  if (p.no === 20) {
    if (st.over === 'win' && !p.untied) { p.untied = true; st.log[st.log.length - 1].port = 'finish'; }
    p.rest = false;
  }
  st.foe.adventureTaken = 1;
};
// 予告は実際の技の順、ラウンド末の条件と同じ状態から。端末の時計や演奏時間を使わない。
const beatQuestPortNotice = (st) => {
  const p = beatQuestPortBoss(st);
  if (!p || st.over) return null;
  if (p.no > 20) return beatQuestIslandNotice(st);
  const f = st.foe, cue = (name, text, hot = false) => ({ name, text, hot });
  const i = beatQuestPortIndex(f), move = BEAT_QUEST_PORT_FOES[p.no].skills[i].name;
  const warn = text => cue('次は' + move, text, i === 2);
  switch (p.no) {
    case 11: {
      const i = beatQuestPortIndex(f);
      return cue('次は' + BEAT_QUEST_PORT_FOES[11].skills[i].name, (i === 1 ? '全体' : '単体') + '攻撃・強い一撃を軽減', i !== 0);
    }
    case 12: {
      const i = beatQuestPortIndex(f);
      return cue(BEAT_QUEST_PORT_FOES[12].skills[i].name, i === 2 ? '全体攻撃・弱体を短縮' : '全体攻撃・全員防御', i === 2);
    }
    case 13: return warn('軽減' + Math.round(30 * f.hp / f.hpMax) + '%' + (i === 2 ? '・かばう味方を狙う' : '・会心で貫通'));
    case 14:
      if (beatQuestPortIndex(f) === 2) return cue('しおりの合図', '次は花びらの嵐・全員防御', true);
      if (beatQuestPortIndex(f) === 1) return cue('次はしおり抜き', '全体攻撃・強化を1種類解除', true);
      return cue('次は根のはさみ', '単体攻撃・仲間をかばおう');
    case 15: return warn((i === 0 ? '単体' : '全体') + '・ラウンド末ガッツ −10');
    case 16: return !p.awake ? cue('うたた寝', '強い一撃か第4ラウンドで起床')
      : warn(st.round < p.awake + 2 ? '寝起き・攻撃 +30%' : i === 1 ? '全員防御' : '単体攻撃');
    case 17: {
      const n = beatQuestPortMarks(st).filter(Boolean).length, up = st.members.filter(m => m.hp > 0).length;
      const missing = st.members.some((m, i) => m.hp > 0 && !p.marks[i] && p.missing[i]);
      return warn(missing ? '攻撃技なし・解除せず撃破可' : (p.open ? '守り低下・' : '') + '全員の「弦」' + n + '/' + up);
    }
    case 18: return warn(f.el === 'water' ? '満ち潮・土が有利' : '引き潮・火が有利');
    case 19: {
      if (p.seal && p.seal2) return warn('2体の強い技を1回封印');
      if (p.seal) return warn((beatQuestTechById(st.members[p.seal.i].sp, p.seal.id, st.members[p.seal.i])?.name || '技') + 'を1回封印');
      const aim = i === 2 ? beatQuestPortSealTarget(st) : -1;
      return warn(aim < 0 ? (i === 1 ? '全員防御' : '単体攻撃') : (aim + 1) + '番目の強い技を狙う');
    }
    case 20:
      if (p.rest) {
        if (p.untied) return cue('ひと休み', '泡に攻撃・威力1.5倍', true);
        const aim = st.members.some((m) => m.hp > 0 && m.techs.some((id) => beatQuestPortAttack(beatQuestTechById(m.sp, id, m))));
        return cue('ひと休み ×1.5', aim ? '「的」の技でひれの糸に攻撃' : '攻撃技なし・勝利でも解除', true);
      }
      if (beatQuestPortIndex(f) === 2) return cue('潮吹きの合図・威力' + beatQuestPortSpoutPower(p), '全員防御・直後に反撃', true);
      return cue('息こらえ ' + (p.breath ?? 0) + '/5', beatQuestPortIndex(f) ? '次は深海のうた・全体' : '次はひれ返し・単体');
    default: return null;
  }
};

const beatQuestTurnStart = ({ party, boss, tier = 2, carry = null, equip = null, progression = false, ch = 0, lap = false, seed = 1 }) => {
  const members = party.members.map((m, i) => {
    const st0 = typeof beatQuestMemberStats === 'function' ? beatQuestMemberStats(m) : { sp: m.sp, lv: 1 };
    // 新しい並び(ライフ・ちから・かしこさ・丈夫さ)が無い時(古い形を渡す検査など)は、種族とレベルから作る
    const st = Number.isFinite(st0.pow) ? st0 : { ...st0, ...beatQuestStatsAt(m.sp, st0.lv || 1) };
    const key = typeof beatQuestMemberKey === 'function' ? beatQuestMemberKey(m) : m.sp;
    const { fx, wpn, subs } = beatQuestMemberEquipFx(equip, key, m.sp, st.lv);
    const wt = beatQuestWeaponTechsMerged(m.sp, beatQuestWeaponTechsFor(wpn, subs));
    const adventurePower = progression ? beatQuestAdventurePower(st.lv, wpn, subs, m && m.exp) : 1;
    const sx = beatQuestStatsWithFx(st, fx);
    const atk = sx.atk, hpMax = sx.hp;
    const c = Array.isArray(carry) && carry[i] && Number.isFinite(carry[i].hp) ? Math.max(0, Math.min(hpMax, Math.round(carry[i].hp))) : hpMax;
    const saved = party.techs && party.techs[key];
    return { sp: m.sp, name: m.name || '', el: st0.el || beatQuestElOf(m.sp), ...(m.from ? { from: m.from } : {}), ...(m.colors ? { colors: m.colors } : {}), ...(Object.keys(fx).length ? { fx } : {}), lv: st.lv, atk, def: sx.def, pow: sx.pow, wise: sx.wise, tough: sx.tough, hpMax, hp: c, guts: BEAT_QUEST_GUTS_MAX, speed: Number.isFinite(sx.spd) ? sx.spd : beatQuestSpeedOf(m.sp, st.lv), techs: beatQuestLoadout(m.sp, st.lv, saved, wt).map((t) => t.id),
      ...(adventurePower > 1 ? { adventurePower } : {}), ...(wpn ? { wuid: wpn.uid } : {}), ...(subs.length ? { subs: subs.map((x) => x.w.uid) } : {}), ...(wt.length ? { wt: Object.fromEntries(wt.map((t) => [t.id, t])) } : {}) };
  });
  const kind = boss.kind || 'boss';
  // 港の修行は種族の技から選ぶ。物語の専用技と同じく、主もランク3まで。
  const portTrain = progression && (ch === 2 || ch === 3) && kind === 'boss' && /^bq_train_c[23]_/.test(boss.id);
  const maxRank = kind === 'minion' ? tier + 1 : portTrain ? Math.min(3, tier + 2) : tier + 2;
  // 戦闘途中の読み戻し・旧版への戻しのため、記録の抽選枠IDはこれまでと同じ。実際に振る技は専用IDから成る。
  const pool = beatQuestStoryFoeOriginals(boss.id, boss.sp, kind) || (boss.look && BEAT_QUEST_FOE_LOOK_TECHS[BEAT_QUEST_LOOK_TECH_OF[boss.look] || boss.look]) || beatQuestTechsOf(boss.sp);
  const foeTop = [...pool].filter((t) => t.rank <= maxRank).sort((a, b) => a.rank - b.rank || a.power - b.power).slice(kind === 'minion' ? -3 : -5), foeSet = ch ? beatQuestFoeSet(boss, ch, pool, foeTop) : null;
  const foeTechs = foeSet ? Object.keys(foeSet.rows) : foeTop.map((t) => t.chartId || t.id);
  const phase = boss.phases?.[boss.phase];
  const fs0 = beatQuestFoeStats(phase ? { ...boss, hp: phase.hp } : boss, tier);
  // 3体そろうまで(最初の相棒・12/14)は、敵の体力と攻撃を人数で下げる(1体 ×0.45・2体 ×0.7)。3体の時は今のまま
  const few = (typeof BEAT_QUEST_FEW_MUL !== 'undefined' && BEAT_QUEST_FEW_MUL[members.length]) || 1;
  const fs = few === 1 ? fs0 : { ...fs0, hpMax: Math.max(1, Math.round(fs0.hpMax * few)), pow: Math.max(1, Math.round(fs0.pow * few)), wise: Math.max(1, Math.round(fs0.wise * few)), atk: Math.max(1, Math.round(fs0.atk * few)) };
  const foe = { sp: boss.sp, ...(boss.look ? { look: boss.look } : {}), name: boss.name, kind, el: beatQuestElOf(boss.sp), ...(Number.isFinite(boss.adventureTaken) ? { adventureTaken: boss.adventureTaken } : {}), lv: fs.lv, hpMax: fs.hpMax, hp: 0, speed: boss.speed, techs: foeTechs, atk: fs.atk, def: fs.def, pow: fs.pow, wise: fs.wise, tough: fs.tough };
  if (phase) {
    foe.phase = boss.phase;
    foe.name = phase.name;
    if (phase.look) foe.look = phase.look;
  }
  foe.hp = foe.hpMax;
  if (foeSet) { foe.set = { n: foeSet.n, best: foeSet.best, rows: foeSet.rows }; for (const k of ['atk', 'pow', 'wise']) foe[k] = Math.max(1, Math.round(foe[k] * foeSet.atk)); }
  // ヘイト(戦いの間だけ・保存しない)。rd … そのラウンドに与えたダメージ(ラウンドの終わりの割合に使う)
  const hate = members.map((m) => (m.hp > 0 ? beatQuestHateStart(m.sp) : 0));
  const st = { v: 1, bossId: boss.id, songId: boss.songId, tier, members, foe, round: 1, queue: [], log: [], dealt: 0, over: null, hate, rd: members.map(() => 0) };
  if (equip && equip.arms && typeof beatQuestArmBegin === 'function') beatQuestArmBegin(st, party, equip, carry, ch); // 新しい武器で戦う時だけ
  if (st.armed && progression && ch >= 2) { // 第2章から
    const no = kind === 'boss' ? Number(/^bq_story_(\d+)$/.exec(boss.id)?.[1]) : boss.portNo;
    beatQuestPortBegin(st, no, pool, few, lap, seed);
  }
  st.queue = beatQuestTurnOrder(st);
  // 港の修行は5ラウンド。Lv21からは章末の攻撃補正を保ち、ライフの伸びを緩める。
  if (st.armed && portTrain) {
    const row = BEAT_QUEST_STORY_POWER[Math.min(20, boss.lv)];
    const isle = ch === 3 ? BEAT_QUEST_ISLAND_TRAIN : null, atk = (isle || row)?.[isle ? 'atk' : 'trainAtk']?.[boss.sp];
    const hp = row?.trainHp + Math.max(0, boss.lv - 20) * (isle ? isle.hp : 80);
    if (atk) return beatQuestFoePower(st, { bossHp: hp / boss.hp, bossAtk: atk }, false);
  }
  return st;
};
// 素早さ順(同じなら味方が先)。倒れた子は飛ばす
const beatQuestTurnOrder = (st) => {
  // 敵の鈍足(素早さ −数字)・麻痺(番が最後)はボスには効かない(番の順を崩さない・DRAFT.md ①)
  const boss = beatQuestFoeIsBoss(st.foe), slow = boss ? 0 : beatQuestFxNum(st.foe, 'slow'), para = !boss && !!beatQuestFxOn(st.foe, 'para');
  const list = [...st.members.map((m, i) => ({ who: 'ally', i, speed: (Number(m.speed) || 0) + beatQuestFxNum(m, 'first'), up: m.hp > 0 })), { who: 'foe', i: 0, speed: para ? -Infinity : (Number(st.foe.speed) || 0) - slow, up: st.foe.hp > 0 }];
  const order = list.filter((x) => x.up).sort((a, b) => b.speed - a.speed || (a.who === 'ally' ? -1 : 1)).map(({ who, i }) => ({ who, i }));
  return st.armed ? beatQuestArmOrder(st, st.foe.port ? beatQuestPortOrder(st, order) : order) : order;
};
// m … 戦いの隊員(専用武器の技 m.wt を引くため・無ければその子自身の技だけ)
// 元の技。新しい武器の式で戦っている子(m.ab がある)だけ、武器とそろえた威力とガッツ(39-beat-quest-arm.jsx の BEAT_QUEST_ARM_OWN)で使う
const beatQuestOwnTechNow = (sp, t, m) => (t && m && m.ab && typeof beatQuestArmOwnTech === 'function' ? beatQuestArmOwnTech(sp, t) : t);
// 敵の仕掛けでガッツが増減する技(第22・24話)。増える分は、払える所まで。使えない技にはしない
const beatQuestTechCosted = (t, m) => {
  const v = t && m && m.cost ? m.cost[t.id] ?? m.cost['*'] : 0; if (!v) return t;
  const g = v > 0 ? t.guts + Math.min(v, Math.max(0, (Number.isFinite(m.guts) ? m.guts : v + t.guts) - t.guts)) : beatQuestPortAttack(t) ? Math.max(0, t.guts + v) : t.guts;
  return g === t.guts ? t : { ...t, guts: g, guts0: t.guts };
};
const beatQuestTechById = (sp, id, m = null) => beatQuestTechCosted(beatQuestTechPlain(sp, id, m), m);
const beatQuestTechPlain = (sp, id, m = null) => (typeof id === 'string' && /^w[qa]:/.test(id) ? (m && m.wt && m.wt[id]) || null : beatQuestOwnTechNow(sp, beatQuestTechsOf(sp).find((t) => t.id === id), m) || beatQuestFoeLookTechById(id) || null);
// いまの番(だれ)
const beatQuestTurnNow = (st) => (st && !st.over && st.queue.length ? st.queue[0] : null);
// この番が、同じラウンドの2回目か(1ラウンドに2回動く敵だけ)。最後に動いたラウンド(foe.actAt)で見る。
//   動いた回数(foe.acts)の偶数・奇数では見ない: 1回しか動かない敵は、偶数のラウンドでいつも奇数になり、決め技が全部外れていた(12/28)
const beatQuestFoeSecond = (st) => !!st.armed && st.foe.actAt === st.round;
// 次に敵の番が来るラウンド。このラウンドの敵の番が終わっていたら次のラウンド。奇数ラウンドは食べている敵なら、その次
//   EX で次の番を先に止めてあれば(foeSkip)、もう1回ぶん先(2回動く敵は、残りの1回がある)
const beatQuestFoeRound = (st) => {
  if (st.queue.some((q) => q.who === 'foe')) return st.round;
  const has = (id) => !!st.armed && beatQuestQuirkHas(st, id), step = has('munch') ? 2 : 1, next = st.round + (step === 2 && st.round % 2 === 0 ? 2 : 1);
  return st.foeSkip && !(st.foe.port?.no > 20 && beatQuestIslandTwice(st)) && !(has('twice') && st.foe.hp < st.foe.hpMax * BEAT_QUEST_QUIRKS.twice.at) ? next + step : next;
};
// 敵が使う技。港では予告済みの技に対応した譜面を読む
const beatQuestFoeTechNow = (st) => {
  const ids = st.foe.techs; if (!ids.length) return null;
  // くじの '|2' は、同じラウンドの1回目と2回目で違う技を引くための物。続けて動く2回は偶数と奇数に必ず分かれるので、動いた回数で足りる(決め技の番は beatQuestFoeSecond で見る)
  const hash = beatQuestHash(`${st.bossId}|${st.round}${st.armed && st.foe.acts % 2 ? '|2' : ''}`), pick = st.foe.set ? beatQuestFoeSetPick(st, st.foe.set, hash) : null, id = st.foe.port ? ids[beatQuestPortIndex(st.foe)] : pick ? pick.id : ids[hash % ids.length];
  const originals = beatQuestStoryFoeOriginals(st.bossId, st.foe.sp, st.foe.kind);
  const t = (originals && originals.find((x) => x.chartId === id)) || beatQuestTechById(st.foe.sp, id);
  if (st.foe.port && t) return beatQuestPortTech(st, t);
  const call = pick && t && st.foe.kind === 'boss' ? beatQuestFoeCall(st.bossId, id) : '';
  return pick && t ? { ...t, ...(call ? { name: call, bqRuleName: t.name } : {}), rank: st.foe.set.rows[id][0], power: st.foe.set.rows[id][1], best: pick.best } : t;
};
// 敵の技の狙い(1体の技のとき・体力の多い子を狙う)
const beatQuestFoeAim = (st) => {
  const port = beatQuestPortBoss(st);
  if (port) {
    const move = beatQuestPortIndex(st.foe);
    let aim = -1;
    if (port.no === 13 && move === 2) aim = st.members.findIndex(m => m.hp > 0 && m.ac?.t > 0 && m.ac.v > 0);
    if (port.no === 15 && move === 0) aim = st.members.findIndex(m => m.hp > 0 && m.guts <= 25);
    if (port.no === 18 && move === 0) aim = st.members.findIndex(m => m.hp > 0 && 2 * m.hp <= m.hpMax);
    if (port.no === 19 && move === 2) aim = beatQuestPortSealTarget(st);
    if (aim >= 0) return aim;
  }
  if (st.armed && beatQuestQuirkHas(st, 'aimWeak')) return beatQuestArmWeakest(st);
  const w = beatQuestAimWeights(st), sum = w.reduce((n, v) => n + v, 0);
  if (!(sum > 0)) return Math.max(0, st.members.findIndex((m) => m.hp > 0));
  let r = ((beatQuestHash(`${st.bossId}|${st.round}|aim`) % 10000) / 10000) * sum;
  for (let i = 0; i < w.length; i++) { if (w[i] <= 0) continue; r -= w[i]; if (r < 0) return i; }
  return w.findIndex((v) => v > 0);
};
// 番を終える。perf … 成績 0〜1(数)か { rate, crit }。techId … 味方の技(敵の番は null・「ためる」は BEAT_QUEST_REST_ID)
// 遊び方を教える戦い(r1213-001 追記13): 物語の第1話は負けない(味方の体力は1より下がらない)・第2話の最初の手下戦は敵の攻撃が半分。
//   印は戦いの状態に持たず、遠征の run(story・step・firstClear・lap)から決める(保存しない・画面ではなく計算に置く。ダメージ予測にもそのまま効く)
const beatQuestLessonOf = (st) => {
  const run = (st && st.run) || {}, no = Number(run.story) || 0, first = run.firstClear === true;
  return { hpFloor: no === 1 && (first || run.lap === true) ? 1 : 0, foeAtk: no === 2 && first && run.step === 0 && st.foe.kind !== 'boss' ? 0.5 : 1 };
};
// 第1話を初めて遊ぶ時の3戦で、クリティカル → スーパークリティカル → EX の後の技でトドメ、を必ず見る(r1226-344・346)
//   印は戦いの状態に持たず、遠征の run と戦いの記録から決める(保存しない)。相棒・成績・「続きから」・やり直しのどれでも同じ順になる
//   1戦目 … 1回目の攻撃では倒れない(敵のライフは1まで)。止まる手前(ライフの9割から上)はなだらかに詰め、上手に叩くほど数字が大きくなる形を守る(beatQuestLessonSoft)。まだクリティカルが出ていなければ、次の攻撃で必ず出る。スーパーは2戦目で教えるので、ここではクリティカルまで
//   2戦目 … 1回目の攻撃が必ずスーパークリティカル
//   3戦目 … EX は exFrom から始まり、1回目の攻撃で必ず満タンになる。1回目の攻撃では bossKeep(割合)より下がらない。EX を撃った後の1つ目の技は、足りない時だけ残りのライフまで上げる(必ず倒す)
//   変えたダメージは、そのまま敵のライフから引き、画面にも出す(出た数字と減ったライフは、いつも同じ)
const BEAT_QUEST_LESSON3 = Object.freeze({ exFrom: 88, bossKeep: 0.1, hp: Object.freeze([320, 140, 800]), softFrom: 0.9, softBy: 120 }); // hp … 3戦の敵のライフ(0 … いつもの式のまま)。1戦目とボスは、1回目の攻撃の予測が「止まる所」に当たって1つの数字にならない大きさにする(「上手に叩くほど大きくなる」を見せる所なので)
const beatQuestLessonFight = (run) => (run && Number(run.story) === 1 && run.firstClear === true && !run.lap && !run.replayPlan && Array.isArray(run.foes) && run.foes.length === 3 ? run.step + 1 : 0);
// 抽選の結果 k(0・1・2)を、教える戦いの分に置き換える。luck … 必ずではなく、くじで当たった分(1回目の攻撃では外して、2回目に回す。95% 以上などの必ず出る分は外さない)
const beatQuestLessonCrit = (st, k, luck = false) => {
  const no = beatQuestLessonFight(st.run), mine = st.log.filter((l) => l.k === 'ally');
  if (no === 1) return !mine.length ? (luck ? 0 : Math.min(1, k)) : mine.some((l) => l.crit) ? Math.min(1, k) : 1;
  return no === 2 && !mine.length ? 2 : k;
};
// 次の攻撃で、敵のライフが止まる所(0 … 止めない)。演奏の間のライフの帯も、ここより下げない
const beatQuestLessonKeep = (st) => {
  const no = beatQuestLessonFight(st.run); return st.log.some((l) => l.k === 'ally') ? 0 : no === 1 ? 1 : no === 3 ? Math.round(st.foe.hpMax * BEAT_QUEST_LESSON3.bossKeep) : 0;
};
// 次の技でトドメになるか(ボスで EX を撃った後の1つ目の技)
const beatQuestLessonLast = (st) => {
  if (beatQuestLessonFight(st.run) !== 3 || !(st.foe.hp > 0)) return false; const ks = st.log.map((l) => l.k); return ks.includes('ex') && ks.lastIndexOf('ally') < ks.indexOf('ex');
};
// 1戦目の最初の攻撃: 敵のライフの softFrom(9割)を越えた分だけ、残りの幅に入るように詰める。越えない攻撃は1も変えない。いくら強くても top(= ライフ−1)には届かない
//   前は top でただ止めていたので、強い相棒は成績80%でも99%でも同じ数字だった
const beatQuestLessonSoft = (v, hp, top) => {
  const from = Math.round(hp * BEAT_QUEST_LESSON3.softFrom);
  return v <= from ? v : Math.min(top, from + Math.floor((top - from) * (1 - Math.exp(-(v - from) / BEAT_QUEST_LESSON3.softBy))));
};
// 与えるダメージ v を、教える戦いの分に合わせる(st … 技を当てる前)
const beatQuestLessonHit = (st, v) => {
  const keep = beatQuestLessonKeep(st); if (keep && beatQuestLessonFight(st.run) === 1) return beatQuestLessonSoft(v, st.foe.hp, Math.max(0, st.foe.hp - keep));
  if (keep) return Math.min(v, Math.max(0, st.foe.hp - keep));
  return beatQuestLessonLast(st) ? Math.max(v, st.foe.hp) : v;
};
// EX のたまり方。ボスの前で満タンにせず、ボスは全員そろえて始める(start … 戦いの始め)
const beatQuestLessonEx = (st, start = false) => {
  const no = beatQuestLessonFight(st.run), at = BEAT_QUEST_LESSON3.exFrom; if (!no || (no === 3 && !start)) return st;
  st.members.forEach((m) => { if (Number.isFinite(m.x)) m.x = no === 3 ? at : Math.min(at, m.x); }); return st;
};
// 戦いの始めに整える(遠征の始まりと、次の戦い)。1戦目は必ず味方から(案内の順 技を選ぶ → 攻撃する → 敵の番・r1226-280)。敵の素早さを味方と同じまで下げるだけ(同じなら味方が先)
const beatQuestLessonBegin = (st) => {
  const no = beatQuestLessonFight(st.run); if (!no) return st;
  const hp = BEAT_QUEST_LESSON3.hp[no - 1], low = Math.min(...st.members.map((m) => Number(m.speed) || 0)), next = beatQuestLessonEx({ ...st, foe: { ...st.foe, ...(hp > 0 ? { hpMax: hp, hp } : {}), ...(no === 1 ? { speed: Math.min(Number(st.foe.speed) || 0, low) } : {}) } }, true);
  if (no === 1) next.queue = beatQuestTurnOrder(next);
  return next;
};
// 物語の戦闘を作った直後に1回だけ反映。敵の一覧・武器の共通値・保存済みの戦闘には書き戻さない。
// 第1章の初戦は共通。港は道中の最初から話ごとの値を使う。修行は選んだLvの行で、主の技の違いを補う。
// bossHp は物語の目標ライフ ÷ BEAT_QUEST_ARM_FOE の共通ライフ。章末の差を大きくし、周回には掛けない。
const BEAT_QUEST_STORY_POWER = Object.freeze({
  3: Object.freeze({ roadHp: 1.18, roadAtk: 4.87, bossHp: 2000 / 1800, bossAtk: 2.36 }),
  4: Object.freeze({ roadHp: 1.1, roadAtk: 7.05, bossHp: 3500 / 3300, bossAtk: 3.14 }),
  5: Object.freeze({ roadHp: 1.17, roadAtk: 5.68, bossHp: 3900 / 3200, bossAtk: 1.8 }),
  6: Object.freeze({ roadHp: 1.09, roadAtk: 3.74, bossHp: 4600 / 3500, bossAtk: 1.52 }),
  7: Object.freeze({ roadHp: 1.19, roadAtk: 4.88, bossHp: 5250 / 4400, bossAtk: 1.48 }),
  8: Object.freeze({ roadHp: 1.13, roadAtk: 6.6, bossHp: 5900 / 4500, bossAtk: 2.12 }),
  9: Object.freeze({ roadHp: 1.51, roadAtk: 5.0, bossHp: 6500 / 5000, bossAtk: 2.65 }),
  10: Object.freeze({ roadHp: 1.19, roadAtk: 4.79, bossHp: 8400 / 4300, bossAtk: 2.5, bossDef: 478 }),
  // 港の主と道中は技ごとに対象と威力を決める。手数や初手で変えない。
  // 新たに抽選化した話の攻撃は仮値。支給品・防御60％で一撃に耐える範囲。丈夫さは移行前の素の値。道中の別技は元の威力。
  11: Object.freeze({ roadHp: 1.12, roadAtk: 5.5, roadSpeed: 68,
    bossHp: 1.166, bossDef: 295, bossAtk: 7.71, bossSpeed: 100 }),
  12: Object.freeze({ roadHp: 1.26, roadAtk: 8, roadSpeed: 70,
    bossHp: 1.094, bossDef: 440, bossAtk: 8.39, bossSpeed: 87, trainHp: 5235, trainAtk: Object.freeze({ Ark: 2.862 }) }),
  // 一定型
  13: Object.freeze({ roadHp: 1.25, roadAtk: 6.8, roadSpeed: 70,
    bossHp: 0.998, bossDef: 630, bossAtk: 2.36, bossSpeed: 87, trainHp: 5370, trainAtk: Object.freeze({ Ark: 3.013 }) }),
  // 追い込み型
  14: Object.freeze({ roadHp: 1.14, roadAtk: 9, roadSecond: 15, roadSpeed: 70,
    bossHp: 1.12, bossDef: 560, bossAtk: 10.51, bossSpeed: 80, trainHp: 5505, trainAtk: Object.freeze({ Ark: 1.495, MelWhip: 3.224 }) }),
  // 山場型
  15: Object.freeze({ roadHp: 1.28, roadAtk: 8.2, roadSpeed: 72,
    bossHp: 0.763, bossDef: 780, bossAtk: 4.73, bossSpeed: 84, trainHp: 5640, trainAtk: Object.freeze({ Ark: 1.577, MelWhip: 3.4 }) }),
  // 開幕型
  16: Object.freeze({ roadHp: 1.15, roadAtk: 11, roadSpeed: 70,
    bossHp: 1.028, bossDef: 630, bossAtk: 3.77, bossSpeed: 86, trainHp: 5775, trainAtk: Object.freeze({ Ark: 1.635, MelWhip: 3.526, Tiger: 1.022 }) }),
  // 一定型
  17: Object.freeze({ roadHp: 1.12, roadAtk: 5.8, roadSpeed: 71,
    bossHp: 1.155, bossDef: 272, bossAtk: 5.77, bossSpeed: 73, trainHp: 5910, trainAtk: Object.freeze({ Ark: 1.647, MelWhip: 3.551, Tiger: 1.029 }) }),
  // 一定型
  18: Object.freeze({ roadHp: 1.15, roadAtk: 10.1, roadSpeed: 71,
    bossHp: 1.018, bossDef: 417, bossAtk: 4.75, bossSpeed: 77, trainHp: 6045, trainAtk: Object.freeze({ Ark: 1.717, MelWhip: 3.703, Tiger: 1.073, Yaobikuni: 1.674 }) }),
  // 追い込み型
  19: Object.freeze({ roadHp: 1.08, roadAtk: 9.2, roadSpeed: 73,
    bossHp: 1.182, bossDef: 270, bossAtk: 3.72, bossSpeed: 92, trainHp: 6180, trainAtk: Object.freeze({ Ark: 1.437, MelWhip: 3.098, Tiger: 0.898, Yaobikuni: 1.401 }) }),
  // 山場型
  20: Object.freeze({ roadHp: 1.14, roadAtk: 7.8, roadSecond: 9, roadSpeed: 70,
    bossHp: 1.194, bossDef: 120, bossAtk: 7.14, bossSpeed: 82, trainHp: 6315, trainAtk: Object.freeze({ Ark: 1.296, MelWhip: 2.796, Tiger: 0.81, Yaobikuni: 1.264 }) }),
  // ── 第3章 宝箱の島。敵の総合の点は、章をまたいで同じ1本の線(社長 r1226-742)に乗せる ──
  21: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.5, bossDef: 380, bossAtk: 2.54, bossSpeed: 96 }),
  22: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.35, bossDef: 260, bossAtk: 2.30, bossSpeed: 104 }),
  23: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.33, bossDef: 240, bossAtk: 6.04, bossSpeed: 90 }),
  24: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.8, bossDef: 220, bossAtk: 6.30, bossSpeed: 98 }),
  25: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.1, bossDef: 300, bossAtk: 5.36, bossSpeed: 88 }),
  26: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.1, bossDef: 520, bossAtk: 2.95, bossSpeed: 78 }),
  27: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.38, bossDef: 280, bossAtk: 7.89, bossSpeed: 86 }),
  28: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.05, bossDef: 420, bossAtk: 4.32, bossSpeed: 92 }),
  29: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.42, bossDef: 420, bossAtk: 2.62, bossSpeed: 84 }),
  30: Object.freeze({ roadHp: 1.2, roadAtk: 8, roadSpeed: 72,
    bossHp: 1.2, bossDef: 360, bossAtk: 6.42, bossSpeed: 88 }),
});
// 3・4話は仲間が2体の時に、道中とボスで受ける攻撃の回数が逆転する。
// 人数による元の補正の後に使う、2体での物語専用の値。レベルや装備には連動させない。
const BEAT_QUEST_STORY_PAIR_POWER = Object.freeze({
  3: Object.freeze({ roadHp: 1.18, roadAtk: 4.45, bossHp: BEAT_QUEST_STORY_POWER[3].bossHp, bossAtk: 1.11 }),
  4: Object.freeze({ roadHp: 1.3, roadAtk: 3, bossHp: BEAT_QUEST_STORY_POWER[4].bossHp, bossAtk: 1.75 }),
});
const beatQuestStoryPowerOf = (run) => (run && !run.lap && !run.train && (run.story <= 10 || run.ch >= 2) && Object.hasOwn(BEAT_QUEST_STORY_POWER, run.story) ? BEAT_QUEST_STORY_POWER[run.story] : null);
// 第2話のボスの攻撃。第1話から第20話までの「敵の総合」の曲線に合わせた(社長 2026-12-31 r1226-562〜569)
const BEAT_QUEST_STORY_SECOND_ATK = 1.42;
const beatQuestStoryFightBegin = (st) => {
  const base = beatQuestStoryPowerOf(st.run);
  if (!base || !st.armed) {
    const next = beatQuestLessonBegin(st), up = st.run && !st.run.lap && !st.run.train && st.run.story === 2 && next.foe.kind === 'boss' ? BEAT_QUEST_STORY_SECOND_ATK : 1;
    return up === 1 ? next : { ...next, foe: { ...next.foe, atk: Math.round(next.foe.atk * up), pow: Math.round(next.foe.pow * up), wise: Math.round(next.foe.wise * up) } };
  }
  const row = (st.members.length === 2 && BEAT_QUEST_STORY_PAIR_POWER[st.run.story]) || base;
  return beatQuestFoePower(st, row, st.run.ch >= 2 || st.run.step === 1);
};
const beatQuestFoePower = (st, row, road) => {
  const f = st.foe, boss = f.kind === 'boss';
  const hp = Math.round(f.hpMax * (boss ? row.bossHp : road ? row.roadHp : 1.01));
  const k = boss ? row.bossAtk : road ? row.roadAtk : 1.05;
  const next = { ...st, foe: { ...f, hp, hpMax: hp, atk: Math.round(f.atk * k), pow: Math.round(f.pow * k), wise: Math.round(f.wise * k) } };
  beatQuestPortShieldFit(next.foe);
  // 港の手下は元から速い相手の個性を残す。速度は話ごとに固定。味方のLv・装備・成績では変えない。
  const speed = boss ? row.bossSpeed : row.roadSpeed && Math.max(f.speed, row.roadSpeed);
  // 物語の港だけ、主ごとの守りを反映。眠りや潮吹き中の隙はこの後に重なる。
  if (boss && row.bossDef != null) next.foe.tough = next.foe.def = row.bossDef;
  if (f.port && speed && speed !== f.speed) {
    next.foe.speed = speed;
    next.foe.port = { ...next.foe.port }; // 眠っている時の手番の控えも、初手から新しい順に揃える
    next.queue = beatQuestTurnOrder(next);
  }
  return next;
};
const beatQuestBossTaken = (st) => st.run?.story && st.foe.kind === 'boss'
  ? (st.foe.adventureTaken ?? 1) * (st.foe.port?.taken ?? 1) : 1;
// 敵の1撃に上限は設けない。強さは敵のステータスで合わせる(社長 r1226-518・610)
// ── 支援・回復のわざと、防ぐ番の別の行動(社長 12/14・台帳「防ぐ番の行動」「何もしない」) ──
// 支援・回復のわざは当てない(ダメージを出さない)。効き目は攻める番と同じ★の曲線(beatQuestTechMul ÷ 1.5 = 0〜1)で決まる
//   heal … 生きている全員の体力 + 最大の30% × 効き目 / guts … 生きている全員のガッツ + 40 × 効き目 /
//   cheer … 生きている全員の次の攻撃 ×(1 + 0.3 × 効き目)/ guard … 次に受ける攻撃の防御 ×(1 + 効き目)
//   mend … 鈴: 全員の体力 + 最大の15% × 効き目 と ガッツ + 20 × 効き目 / wind … 扇の追い風: 全員に先制(素早さ + 30 × 効き目・2ラウンド)(r1216-001・PLAN.md §14-2)
const BEAT_QUEST_SUPPORT = Object.freeze({ heal: 0.3, guts: 40, cheer: 0.3, guard: 1, mend: Object.freeze({ heal: 0.15, guts: 20 }), wind: 30 });
const BEAT_QUEST_HEALER_RATE = 0.04; // 癒しの花: 1回の技で戻る割合(成績で 0.5〜1.5倍)
const BEAT_QUEST_SUPPORT_HIT = 0.7; // 支えるわざ(攻める番)も威力の 70% を当てる(r1216-001 Q14-7 で 50%・Q14-9 で 70%)
const BEAT_QUEST_SUPPORT_OF_ROLE = Object.freeze({ mend: 'mend', wind: 'wind' }); // 形のわざだけの支え(役目から)
const beatQuestSupportOf = (t) => (t && (t.slot === 'f' || t.slot === 'x') && BEAT_QUEST_SUPPORT_OF_ROLE[t.role]) || (t && ({ heal: 'heal', guts: 'guts', buff: 'cheer', guard: 'guard' })[beatQuestTechSort(t)]) || ''; // 種類の表(BEAT_QUEST_TECH_KINDS)から
// 防ぐ番の「何もしない」(モンヒロバトルの緊急回復と同じ考え方): 生きている子の体力とガッツを最大の10%ずつ戻す(倒れた子は起き上がらない・社長 12/14)。敵の攻撃は防御なし(×0.3)で受ける
const BEAT_QUEST_IDLE = Object.freeze({ hp: 0.1, guts: 0.1 });
// 支援・回復のわざを1つ使う(st を書き換える)。記録は k: 'heal'(sup に種類)で残す(熟練もたまる)
const beatQuestSupportApply = (st, i, t, p, onAttack = false) => {
  const m = st.members[i], sup = beatQuestSupportOf(t), S = BEAT_QUEST_SUPPORT;
  const raw = Math.max(0, Math.min(1, Number(p && p.rate) || 0));
  const eff = Math.max(0, Math.min(1, beatQuestTechMul(p && p.rate, beatQuestStarsOf(t)) / 1.5));
  const up = st.members.filter((x) => x.hp > 0);
  let v = 0, heal = 0;
  if (sup === 'heal') { let room = 0; up.forEach((x) => { room += x.hpMax; const h = Math.min(x.hpMax - x.hp, Math.round(x.hpMax * S.heal * eff * beatQuestItemsHealMul(x))); x.hp += h; v += h; }); heal = room > 0 ? (v / room) * 3 : 0; }
  else if (sup === 'guts') { v = Math.round(S.guts * eff); up.forEach((x) => { if (Number.isFinite(x.guts)) x.guts = Math.min(beatQuestGutsMaxOf(x), x.guts + v); }); }
  else if (sup === 'cheer') { v = Math.round(S.cheer * eff * 100); up.forEach((x) => { x.cheer = Math.max(Number(x.cheer) || 1, 1 + S.cheer * eff); }); }
  else if (sup === 'guard') { v = Math.round(S.guard * eff * 100); st.wall = Math.max(Number(st.wall) || 1, 1 + S.guard * eff); }
  else if (sup === 'mend') { let room = 0; const g = Math.round(S.mend.guts * eff); up.forEach((x) => { room += x.hpMax; const h = Math.min(x.hpMax - x.hp, Math.round(x.hpMax * S.mend.heal * eff * beatQuestItemsHealMul(x))); x.hp += h; v += h; if (Number.isFinite(x.guts)) x.guts = Math.min(beatQuestGutsMaxOf(x), x.guts + g); }); heal = room > 0 ? (v / room) * 3 : 0; }
  else if (sup === 'wind') { v = Math.round(S.wind * eff); if (v > 0) up.forEach((x) => beatQuestBuffPut(x, { id: 'first', name: BEAT_QUEST_TECH_FX.first.s, turns: BEAT_QUEST_TECH_FX.first.turns, bad: false, v })); }
  st.log.push({ k: 'heal', sup, ...(onAttack ? { onAttack: true } : {}), i, tech: t.name, id: t.id, rate: beatQuestRatePct(raw), v, ...(p && p.full === true ? { full: true } : {}) });
  beatQuestHateAdd(st, i, beatQuestHateGain(m.sp, sup === 'heal' || sup === 'mend' ? 'heal' : 'buff', heal));
};
// 大砲は撃った技だけ、旗は隊全体で続けて使えない。手動・防御・オートで同じ判定を使う。
const beatQuestTechLocked = (st, m, t) => !!(t && typeof BEAT_QUEST_NEW4_ON !== 'undefined' && BEAT_QUEST_NEW4_ON &&
  ((t.form === 'cannon' && m.reload?.id === t.id && m.reload.round === st.round) ||
   (t.form === 'flag' && st.flag && st.round <= st.flag.until)));
// 防ぐ番に使える支援・回復のわざ [{ i, t }](生きている子の付けているわざから・ガッツが足りる物)
const beatQuestGuardActs = (st) => {
  const out = [];
  (st && Array.isArray(st.members) ? st.members : []).forEach((m, i) => {
    if (!(m.hp > 0) || !Array.isArray(m.techs)) return;
    for (const id of m.techs) { const t = beatQuestTechById(m.sp, id, m); if (t && !beatQuestTechLocked(st, m, t) && (beatQuestSupportOf(t) || (st.armed && beatQuestArmGuardTech(t))) && (!Number.isFinite(m.guts) || m.guts >= beatQuestTechCost(t))) out.push({ i, t }); }
  });
  return out;
};
// act … 防ぐ番の別の行動(敵の番だけ): { idle: true }(何もしない)/ { i, techId }(支援・回復のわざ)。無ければ今までどおり防御
// 敵の番の記録から、当たる前のライフ(m … その味方・i … 番号・hurt … 1体ぶんのダメージ)。h0 の無い前の記録は、今のライフにダメージを足して出す
const beatQuestHpBefore = (log, m, i, hurt) => (Array.isArray(log.h0) && Number.isFinite(log.h0[i]) ? Math.max(0, Math.min(m.hpMax, log.h0[i])) : Math.min(m.hpMax, m.hp + hurt));
// 敵の番の記録から、その味方が受けたダメージ(vs … 1体ごとの並び)。vs の無い前の記録は、全体の技なら合計の1/3
const beatQuestHurtOf = (log, i) => (!log || log.k !== 'foe' ? 0 : Array.isArray(log.vs) ? Math.max(0, Number(log.vs[i]) || 0) : log.target === 'all' ? Math.round(log.v / 3) : log.aim === i ? log.v : 0);
// 冒険の道具。戦いが始まる時にだけ隊員ごとの効果を受け取る。装備や次の戦いへの引継ぎには入れない。
const beatQuestItemsFightOn = () => typeof BEAT_QUEST_ITEMS_ON !== 'undefined' && BEAT_QUEST_ITEMS_ON;
const beatQuestItemsFightBegin = (st, effects) => {
  if (!beatQuestItemsFightOn() || !(st.run?.mugen || (st.run?.story && !st.run.train)) || !Array.isArray(effects)) return st;
  const el = st.foe.el || beatQuestElOf(st.foe.sp);
  st.members.forEach((m, i) => {
    const fx = effects[i];
    if (!fx || m.itemFight) return;
    const hero = fx.hero && beatQuestTypeOf(m.sp).main === 'attacker' ? fx.hero : 0;
    // 敵の技の属性は相性の計算と同じ。氷の属性が無いので、だんろ石は水に効く。
    const resist = el === 'water' ? fx.water : el === 'fire' ? fx.fire : 0;
    m.itemFight = { atk: (fx.atk || 0) + hero, take: (fx.take || 0) - (resist || 0), big: fx.big || 0, hit: fx.hit || 0, dodge: fx.dodge || 0, heal: fx.heal || 0 };
    if (fx.guts) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + fx.guts);
  });
  return st;
};
const beatQuestItemsFightFx = (m) => m?.itemFight && beatQuestItemsFightOn() ? m.itemFight : null;
const beatQuestItemsHealMul = (m) => 1 + (beatQuestItemsFightFx(m)?.heal || 0);
// 大技の条件は武器の刻印と共通。命中は演奏成績で代用し、攻撃の威力にだけ反映する。
const beatQuestItemsAttack = (m, t, dmg) => {
  const fx = beatQuestItemsFightFx(m);
  if (!fx) return dmg;
  const big = fx.big && t && beatQuestTechCost(t) >= 40 ? fx.big : 0;
  return Math.round(dmg * (1 + fx.atk + big));
};
// かばった分は肩代わりした隊員自身の効果で計算する。
const beatQuestItemsTaken = (m, v) => {
  const take = beatQuestItemsFightFx(m)?.take;
  return take ? Math.max(0, Math.round(v * (1 + take))) : v;
};
const beatQuestItemsDodge = (st, j) => {
  const chance = beatQuestItemsFightFx(st.members[j])?.dodge;
  if (!chance) return false;
  // 戦いをやり直しても予測画面で試しても同じ結果にする。戦利品のくじは進めない。
  const roll = beatQuestHash(`dodge|${st.run.seed}|${st.run.step}|${st.foe.phase || 0}|${st.round}|${beatQuestFoeSecond(st)}|${j}`);
  return (roll % 10000) / 10000 < chance;
};
const beatQuestTurnApply = (st0, perf, techId, act = null) => {
  const st = JSON.parse(JSON.stringify(st0));
  const now = beatQuestTurnNow(st); if (!now) return st;
  const port = beatQuestPortBoss(st), seal = port?.seal;
  if (seal && (now.who === 'ally' ? now.i === seal.i && techId === seal.id : act?.i === seal.i && act.techId === seal.id)) return st0;
  const p = perf && typeof perf === 'object' ? perf : { rate: perf, crit: false };
  const r = beatQuestEffOf(p.rate); // 効き目(成績そのものは log.rate に出す)
  const raw = Math.max(0, Math.min(1, Number(p.rate) || 0));
  if (st.armed && typeof BEAT_QUEST_NEW4_ON !== 'undefined' && BEAT_QUEST_NEW4_ON) {
    const ally = now.who === 'ally', i = ally ? now.i : act?.i, m = st.members[i];
    if (m && beatQuestTechLocked(st, m, m.wt?.[ally ? techId : act.techId])) return st0;
    if (ally) {
      delete m.reflect;
      if (st.flag?.i === i) st.flag.active = false;
      if (techId === BEAT_QUEST_REST_ID) delete m.fist;
    }
  }
  if (now.who === 'ally' && techId === BEAT_QUEST_REST_ID) {
    const m = st.members[now.i]; const g0 = Number.isFinite(m.guts) ? m.guts : beatQuestGutsMaxOf(m);
    m.guts = Math.min(beatQuestGutsMaxOf(m), g0 + BEAT_QUEST_GUTS_REST);
    st.log.push({ k: 'rest', i: now.i, v: m.guts - g0 }); if (st.tl) beatQuestTalentRest(st, now.i);
    if (port) beatQuestPortAfterAlly(st, now.i, null);
  } else if (now.who === 'ally') {
    const m = st.members[now.i]; const t = beatQuestTechById(m.sp, techId, m); const fx = m.fx || {};
    const adventure = !!(st.run && (st.run.story || st.run.train));
    const defense = adventure ? beatQuestAdventureDefense(st.foe) : st.foe;
    // HPを厚くした物語の山場は、敵ごとの受ける割合で調整。味方の装備・Lvにも、敵側の攻撃にも掛けない。
    const exposure = beatQuestBossTaken(st);
    const kind = beatQuestKindOf(t);
    const taken = beatQuestDefFrac(defense, kind);
    // 物語・修行で新しい武器を使う体験版3体は共通で5/3倍。武器を持つ前も同じ。
    // 技のランクや武器技かどうかではなく、相性・追加効果などを乗せた後の小さい一撃を補う。
    // 成績50〜60%で補助を開き、最大+50%。同じ装備と成績では、元が大きい一撃ほど補正後も大きい。
    const power = adventure ? (st.armed && beatQuestArmTrial(m.sp) ? 5 / 3 : 1.5) * (st.armed ? (t && t.from !== 'arm' && !t.own ? BEAT_QUEST_ARM_RULE.ownPower : 1) : m.adventurePower || 1) : 1;
    const arm = st.armed ? beatQuestArmHit(st, now.i, t, { good: beatQuestElVs(m.el || beatQuestElOf(m.sp), st.foe.el || beatQuestElOf(st.foe.sp)) === 'good' }) : null;
    const armMul = arm ? arm.mul * (1 + beatQuestPierceAdd(defense, kind, arm.pierce * 100)) * beatQuestQuirkTaken(st) * beatQuestExMul(st, now.i) : 1, dealt0 = st.dealt;
    // 第1話の初回案内は、成績0%でも決められた手順で3戦を終えられる従来の進み方を守る。
    const attackMul = beatQuestLessonFight(st.run) ? beatQuestTechMul : beatQuestAttackMul;
    const accuracy = beatQuestItemsFightFx(m)?.hit, attackRate = accuracy ? Math.min(1, raw + accuracy) : p.rate;
    const finishHit = (dmg) => {
      let hit = Math.round(dmg);
      if (adventure && raw > 0.5 && !(t && (t.from === 'arm' || t.own))) { // 新しい武器の技には下駄をはかせない(有利や応援の分が打ち消されるため)
        // 基準とする上限は成績の二乗で上げ、鍛冶などによる威力の伸びに沿わせる。
        const ideal = power * Math.min(250, 475 * raw * raw);
        const ratio = Math.min(st.armed ? BEAT_QUEST_ARM_RULE.ownLift : 0.5, Math.max(0, 1 - dmg / ideal)) * Math.min(1, (raw - 0.50) / 0.10);
        hit = Math.round(dmg * (1 + ratio));
      }
      // 貫通や相性を先に計算し、共通の割合を最後に掛ける。技同士の強さの順はこれで変わらない。
      return beatQuestItemsAttack(m, t, exposure === 1 ? hit : Math.round(hit * exposure));
    };
    if (Number.isFinite(m.guts) && t) m.guts = Math.max(0, m.guts - (st.tl ? beatQuestTalentCost(st, now.i, t) : beatQuestTechCost(t)));
    // 装備: 連打の手甲(同技が続くと足す)・賭けの指輪(成績による得と引き換え)。数字は BEAT_QUEST_GEAR_CAP
    //   攻撃の数字(m.atk に入っている)と同じ系統として足し、最後に上限をかける。m.atk に入っている分は割って戻す
    const GC = BEAT_QUEST_GEAR_CAP;
    const streak = fx.streak && t && m.lastTech === t.id ? Math.min(GC.streakMax, (m.streak || 0) + 1) : 0;
    m.lastTech = t ? t.id : ''; m.streak = streak;
    // 賭けの指輪は叩いた成績そのもの(効き目ではなく)で見る。装備で数え直した成績(GREAT 救い・長押しや外側の倍率)ではなく、数え直す前の素の成績(p.base)で見る
    //   (少ない音の倍率だけで 95% を超えて、指輪の引き換えが消える、を作らない・VERIFIED.md §5 の残り)
    const ringRate = Number.isFinite(p.base) ? Math.max(0, Math.min(1, p.base)) : raw;
    const gambleHit = !!fx.gamble && ringRate >= GC.gambleAt;
    // 刻印 MARVELOUS(その刻印の数字 × MARVELOUS の割合)・フルコンボ(フルコンボの時だけその刻印の数字)も、その番の足し算として同じ上限に入れる
    const num = (v) => (Number.isFinite(v) ? Math.max(0, v) : 0);
    // セット(打楽器の組 3品): 素の成績が 90% 以上の技が3回続いたら、次の技に BEAT_QUEST_SET_CHAIN.up を足す。ためるは数えない
    const SC = BEAT_QUEST_SET_CHAIN;
    const chainHit = !!fx.chain && t && (m.chain || 0) >= SC.need;
    if (fx.chain && t) m.chain = chainHit ? 0 : ringRate >= SC.at ? (m.chain || 0) + 1 : 0;
    // 敵の防御ダウン(追加の効果)も、装備の攻撃と同じ足し算で装備の上限の内側に入れる(ランキングの見積もりが跳ねない・DRAFT.md ①)
    // 自分・味方の効果(その3): 攻撃アップ(数ラウンド)・連撃・防御無視(その場)も同じ足し算。クリ率アップはクリティカルの当選率に足す(beatQuestCritOf)
    const sf = t && !st.armed && !beatQuestSupportOf(t) ? beatQuestSelfFxOf(st, now.i, t, p) : {};
    const fxAdd = beatQuestFxNum(st.foe, 'defDown') / 100 + beatQuestFxNum(m, 'atkUp') / 100 + num(sf.multi) / 100 + beatQuestPierceAdd(defense, kind, num(sf.pierce));
    const inscAdd = num(fx.marvUp) * Math.max(0, Math.min(1, num(p.marv))) + (p.full === true ? num(fx.fullUp) : 0) + (chainHit ? SC.up : 0) + fxAdd;
    const gearMul = (beatQuestGearAtkMul(fx, streak * GC.streakStep + (gambleHit ? GC.gambleUp : 0) + inscAdd) / beatQuestGearAtkMul(fx)) * (fx.gamble && !gambleHit ? GC.gambleDown : 1);
    // クリティカル(倍率はダメージが決まった後に掛ける)。物語・修行・今週のボスで同じ。前の会心(型の技だけ・MARVELOUS 55% で ×1.5)はやめた
    // 第1話の教える3戦では、守りながら攻める技(ザンの「ミラージュシフト」など)も、守りの効果を付けたまま、ふつうの攻撃として数える(クリティカル・スーパー・トドメの順を守る)
    const lessonSup = !!t && !t.help && !!beatQuestSupportOf(t) && beatQuestLessonFight(st.run) > 0;
    const crit2 = t && !t.help && (!beatQuestSupportOf(t) || lessonSup) ? beatQuestCritOf(st, now.i, m, t, p, num(sf.crit) + (arm ? arm.crit + beatQuestExCrit(st, now.i) : 0)) : null;
    const critHit = !!(crit2 && crit2.k > 0);
    const habitMul = t && t.habit === 'heavy' && !t.own ? 1.2 : 1;
    // 指揮(cheer)の上乗せは、その子の次の攻撃で使い切る
    const cheer = t && !beatQuestSupportOf(t) && Number(m.cheer) > 1 ? Number(m.cheer) : 1;
    if (cheer > 1) m.cheer = 0;
    if (lessonSup) { const n = st.log.length; beatQuestSupportApply(st, now.i, t, p, true); st.log.length = n; }
    if (t && beatQuestSupportOf(t) && !lessonSup) { // 支援・回復のわざ: 効き目と、威力の半分のダメージ(r1216-001 Q14-7・時間切れの山場で支える番が丸ごと損にならない)
      beatQuestSupportApply(st, now.i, t, p, true);
      const a = Number.isFinite(m[kind]) ? m[kind] : m.atk;
      const elMul = beatQuestElAtkMul(beatQuestTechElOf(t, m.el || beatQuestElOf(m.sp)), st.foe.el || beatQuestElOf(st.foe.sp), !!beatQuestFxOn(st.foe, 'elWeak'));
      const hit = st.foe.hp > 0 ? finishHit(beatQuestAtkValue(a) * power * taken * (t.power / 20) * BEAT_QUEST_FORMULA.allyK * (attackMul(attackRate, beatQuestStarsOf(t)) + beatQuestSaeOf(p)) * BEAT_QUEST_SUPPORT_HIT * gearMul * elMul * armMul) : 0;
      const dmg = port ? beatQuestPortDamage(st, hit, false) : hit;
      if (dmg > 0) {
        st.foe.hp = Math.max(0, st.foe.hp - beatQuestPortShield(st, dmg)); st.dealt += dmg;
        if (!Array.isArray(st.rd)) st.rd = st.members.map(() => 0);
        st.rd[now.i] = (Number(st.rd[now.i]) || 0) + dmg; st.log[st.log.length - 1].dmg = dmg;
      }
      const fxs = st.armed ? beatQuestArmApply(st, now.i, t, p, dmg) : [...beatQuestFoeFxApply(st, now.i, t, p, dmg), ...beatQuestSelfFxApply(st, now.i, t, p, beatQuestSelfFxOf(st, now.i, t, p), dmg)]; if (fxs.length) st.log[st.log.length - 1].fx = fxs;
      if (st.armed) beatQuestQuirkHit(st, now.i, dmg, fxs);
    } else {
      // モンサクバトルの式(案A): 攻撃の値(使う技の種類の能力・装備こみ)× 敵の受ける割合 × 威力 ÷ 20 × 攻める番の補正
      const a = Number.isFinite(m[kind]) ? m[kind] : m.atk;
      // 属性の相性(§13・会心や重撃と同じく装備の上限の外)。わざの属性 × 敵の属性。戦いの始めより前の状態(el が無い)は種族から
      const elMul = beatQuestElAtkMul(beatQuestTechElOf(t, m.el || beatQuestElOf(m.sp)), st.foe.el || beatQuestElOf(st.foe.sp), !!beatQuestFxOn(st.foe, 'elWeak'));
      const dmg0 = finishHit(beatQuestAtkValue(a) * power * taken * ((st.islandGear ? beatQuestIslandPower(st, m, t, p) : t ? t.power : 10) / 20) * BEAT_QUEST_FORMULA.allyK * (attackMul(attackRate, beatQuestStarsOf(t)) + beatQuestSaeOf(p)) * habitMul * gearMul * cheer * elMul * armMul * (lessonSup ? BEAT_QUEST_SUPPORT_HIT : 1));
      // クリティカルは、弱い一撃の補いや敵の受ける割合まで入れた後の数に掛ける(画面の 1.3 倍どおりになる)
      const hit = crit2 && crit2.k > 0 ? Math.round(dmg0 * crit2.mul) : dmg0;
      const dmg = arm && t?.form === 'flag' && BEAT_QUEST_NEW4_ON ? 0 : (port ? beatQuestPortDamage(st, hit, critHit) : beatQuestLessonHit(st, hit)) + (st.islandGear ? beatQuestIslandEcho(st, now.i, t) : 0); // まねっこ短剣の追加分
      st.foe.hp = Math.max(0, st.foe.hp - beatQuestPortShield(st, dmg)); st.dealt += dmg;
      if (!Array.isArray(st.rd)) st.rd = st.members.map(() => 0);
      st.rd[now.i] = (Number(st.rd[now.i]) || 0) + dmg;
      // 弱体の型の効き目(前は ×0.75)は、追加の効果の「攻撃ダウン」へ移した(社長 12/14 Q3・二重にかけない)。敵にかかる効果はここでかける
      const armFx = st.armed ? beatQuestArmApplyLog(st, now.i, t, p, dmg) : null, byArm = !!armFx, foeFx = byArm ? armFx.fx : beatQuestFoeFxApply(st, now.i, t, p, dmg)
      if (st.armed) beatQuestQuirkHit(st, now.i, dmg, foeFx);
      const fxs = byArm ? foeFx : [...foeFx, ...beatQuestSelfFxApply(st, now.i, t, p, sf, dmg)];
      const drain = foeFx.includes('atkDown') || foeFx.includes('para');
      // 癒しの花: 攻撃はそのまま。技を使うたびに、立っている全員のライフが少し戻る(前は攻撃の代わりに回復していた・窓口 12/27 N24)
      let bloom = 0; if (fx.healer && t) st.members.forEach((x) => { if (x.hp > 0) { const h = Math.min(x.hpMax - x.hp, Math.round(x.hpMax * BEAT_QUEST_HEALER_RATE * (0.5 + Math.min(1, r)) * beatQuestItemsHealMul(x))); x.hp += h; bloom += h; } });
      const healed = (armFx ? armFx.heal : 0) + bloom;
      st.log.push({ k: 'ally', i: now.i, tech: t ? t.name : '', id: t ? t.id : '', habit: t ? t.habit : '', rate: beatQuestRatePct(raw), v: dmg, ...(t && t.help ? { help: true } : {}), ...(p.jc ? { jc: p.jc } : {}), ...(critHit ? { crit: true } : {}), ...(crit2 && crit2.k === 2 ? { superCrit: true } : {}), ...(crit2 ? { critP: Math.round(crit2.chance) } : {}), ...(drain ? { drain: true } : {}), ...(fxs.length ? { fx: fxs } : {}), ...(healed > 0 ? { hl: healed } : {}), ...(armFx && armFx.rise >= 0 ? { rise: armFx.rise } : {}), ...(sf.multi > 0 ? { hits: 2 } : {}), ...(streak ? { streak } : {}), ...(p.full === true ? { full: true } : {}) });
      beatQuestHateAdd(st, now.i, beatQuestHateGain(m.sp, beatQuestHateKind(t, st.log[st.log.length - 1])));
    }
    if (st.armed && t) { const hit = st.dealt - dealt0; beatQuestExGain(m, 'own', raw, t); beatQuestLessonEx(st); beatQuestExAfterTech(st, now.i, hit); if (st.tl) beatQuestTalentAfter(st0, st, now.i, t, raw, hit); }
    if (st.islandGear && t) beatQuestIslandPlayed(st, now.i, t, st.log[st.log.length - 1], p);
    if (port) beatQuestPortAfterAlly(st, now.i, t);
  } else {
    const t = beatQuestFoeTechNow(st); const target = beatQuestTechTarget(t);
    // 攻撃ダウン・麻痺(追加の効果)で敵の技が弱まる。前の弱体の型(×0.75)の代わり。この番が終わると1つ減る
    const weakMul = (1 - Math.min(90, beatQuestFxNum(st.foe, 'atkDown')) / 100) * (1 - Math.min(90, beatQuestFxNum(st.foe, 'para')) / 100);
    const drained = weakMul < 1;
    // モンサクバトルの式(案A): 敵の攻撃の値 × 受ける子の受ける割合(丈夫さ・同じ種類の能力に 防ぐ番の補正 0.3〜3.0)× 威力 ÷ 20
    //   重い盾などの「守り」は丈夫さ(防御)に入っている(beatQuestStatsWithFx)。ムーの角笛と呪いの仮面は受けるダメージが増える。倒れた子の装備は効かない
    const up = st.members.filter((x) => x.hp > 0);
    // 装備由来の引き換えだけを抑える。敵・味方の技から来る攻撃や弱体はこの上限に入れない。
    const foeHurt = Math.min(BEAT_QUEST_GEAR_CAP.foeHurtMax, up.reduce((n, x) => n + ((x.fx && x.fx.foeHurt) || 0), 0));
    const kind = beatQuestKindOf(t), fa = Number.isFinite(st.foe[kind]) ? st.foe[kind] : st.foe.atk;
    // 防ぐ番の別の行動(社長 12/14「全部別々」): 何もしない・支援や回復のわざは先に効き、敵の攻撃は防御なし(効き目0 = ×0.3)で受ける
    let pre = '';
    if (act && act.idle) {
      const I = BEAT_QUEST_IDLE; let hp = 0;
      st.members.forEach((x) => { if (!(x.hp > 0)) return; const h = Math.min(x.hpMax - x.hp, Math.round(x.hpMax * I.hp * beatQuestItemsHealMul(x))); x.hp += h; hp += h; if (Number.isFinite(x.guts)) x.guts = Math.min(beatQuestGutsMaxOf(x), x.guts + Math.round(BEAT_QUEST_GUTS_MAX * I.guts)); });
      st.log.push({ k: 'idle', v: hp, g: Math.round(BEAT_QUEST_GUTS_MAX * I.guts) }); pre = 'idle';
    } else if (act && Number.isInteger(act.i) && st.members[act.i] && st.members[act.i].hp > 0) {
      const am = st.members[act.i], at = beatQuestTechById(am.sp, act.techId, am);
      if (at && st.armed && beatQuestArmGuardTech(at) && (!Number.isFinite(am.guts) || am.guts >= beatQuestTechCost(at))) {
        if (Number.isFinite(am.guts)) am.guts = Math.max(0, am.guts - beatQuestTechCost(at));
        const { fx: fxs, heal, rise } = beatQuestArmApplyLog(st, act.i, at, p); pre = 'sup';
        st.log.push({ k: 'heal', sup: 'arm', i: act.i, tech: at.name, id: at.id, rate: beatQuestRatePct(raw), v: heal, fx: fxs, ...(heal > 0 ? { hl: heal } : {}), ...(rise >= 0 ? { rise } : {}) }); beatQuestExAfterTech(st, act.i, 0); if (st.tl) beatQuestTalentAid(st, act.i, at, raw, st.tl.last);
      } else if (at && beatQuestSupportOf(at) && (!Number.isFinite(am.guts) || am.guts >= beatQuestTechCost(at))) {
        if (Number.isFinite(am.guts)) am.guts = Math.max(0, am.guts - beatQuestTechCost(at));
        beatQuestSupportApply(st, act.i, at, p); pre = 'sup';
        const fxs = st.armed ? [] : [...beatQuestFoeFxApply(st, act.i, at, p, 0), ...beatQuestSelfFxApply(st, act.i, at, p, beatQuestSelfFxOf(st, act.i, at, p), 0)]; if (fxs.length) st.log[st.log.length - 1].fx = fxs;
      }
    }
    const wall = Number(st.wall) > 1 ? Number(st.wall) : 1; st.wall = 0; // 守りの構えは次に受ける1回で使い切る
    const story = !!(st.run && st.run.story);
    const guarded = pre ? 0 : beatQuestGuardEff(raw, beatQuestStarsOf(t), story);
    const guard = beatQuestGuardMul(guarded) * wall;
    const lesson = beatQuestLessonOf(st);
    const hurtOn = (m) => Math.round(beatQuestAtkValue(fa) * beatQuestDefFrac(m, kind, guard) * ((t ? t.power : 15) / 20) * BEAT_QUEST_FORMULA.foeK * weakMul * (1 - Math.min(90, beatQuestFxNum(m, 'defUp')) / 100) * (1 + foeHurt) * lesson.foeAtk * beatQuestElTakeMul(t?.portEl || st.foe.el || beatQuestElOf(st.foe.sp), m.el || beatQuestElOf(m.sp)));
    let aim = -1; const vs = st.members.map(() => 0); // vs … 1体ごとの被ダメージ(かわした子は0・かばった子は代わりに受けた分も)
    const quirk = st.armed ? beatQuestQuirkFoe(st, target !== 'all') : null, exFoe = st.armed ? beatQuestExFoe(st) : 1;
    const hurtAt = (j) => (st.armed ? Math.round(hurtOn(st.members[j]) * beatQuestArmTake(st, j) * quirk.mul * exFoe * (t?.portMul || 1)) : hurtOn(st.members[j]));
    // 全体の技: 1体に当たる分は、1体を狙う技の 1/3
    // かばう(r1216-001 タンク型): ほかの子への分の v% を、かばう子(生きている・いちばん数字の大きい子)が代わりに受ける。記録の v は、受けたダメージ(vs)の合計
    let covered = 0;
    const hit = (j, e) => {
      if (e > 0 && beatQuestItemsDodge(st, j)) {
        if (st.armed) beatQuestExNote(st, { k: 'dodge', i: j });
        return;
      }
      if (st.armed) { covered += beatQuestArmHurt(st, j, e, lesson.hpFloor, vs); return; }
      let c = -1, cv = 0; st.members.forEach((x, k) => { const v = k !== j && x.hp > 0 ? beatQuestFxNum(x, 'cover') : 0; if (v > cv) { cv = v; c = k; } });
      const moved = c >= 0 ? Math.round(e * Math.min(100, cv) / 100) : 0;
      const direct = beatQuestItemsTaken(st.members[j], e - moved), cover = moved > 0 ? beatQuestItemsTaken(st.members[c], moved) : 0;
      st.members[j].hp = Math.max(lesson.hpFloor, st.members[j].hp - direct); vs[j] += direct;
      if (moved > 0) { st.members[c].hp = Math.max(lesson.hpFloor, st.members[c].hp - cover); vs[c] += cover; covered += cover; }
    };
    const h0 = st.members.map((m) => m.hp); // 当たる前のライフ。この技で倒れる子も場面に出し、前から倒れている子の帯は動かさない
    if (target === 'all') st.members.forEach((m, j) => { if (m.hp > 0) hit(j, Math.round(hurtAt(j) / 3)); });
    else { aim = beatQuestFoeAim(st); hit(aim, hurtAt(aim)); }
    st.log.push({ k: 'foe', tech: t ? t.name : '', ...(t && t.bqRuleName ? { mv: t.bqRuleName } : {}), target, aim, rate: pre ? 0 : beatQuestRatePct(story ? guarded : r), /* 防御の効き目(壁の強さ・見た目の段に使う。画面の字には出さない) */ ...(pre ? {} : { q: beatQuestRatePct(raw) }), /* 叩いた成績(画面に出す・r1223-878) */ v: 0, h0, ...(p.jc && !pre ? { jc: p.jc } : {}), ...(drained ? { drained: true } : {}), ...(pre ? { pre } : {}), ...(wall > 1 ? { wall: true } : {}), ...(covered > 0 ? { cover: covered } : {}) });
    beatQuestFoeFxAfterTurn(st);
    const foeLog = st.log[st.log.length - 1], ev = st.armed ? beatQuestQuirkAfter(st, lesson.hpFloor, vs, quirk.say) : [];
    Object.assign(foeLog, { v: vs.reduce((n, v) => n + v, 0), vs, h1: st.members.map((m) => m.hp), ...(pre && h0.some((v, j) => v !== st0.members[j].hp) ? { p0: st0.members.map((m) => m.hp) } : {}) }); // p0 … 先に回復した時の、回復する前のライフ(場面の札が読む)/ h1 … 当たった直後のライフ(ラウンドの終わりの回復が入る前)
    if (st.armed) { if (st.tl) beatQuestTalentFoeDone(st0, st, raw, !pre); beatQuestArmFoeDone(st); st.members.forEach((x) => beatQuestExGain(x, 'guard', raw)); beatQuestLessonEx(st); if (quirk.say || ev.length) foeLog.quirk = [...(quirk.say ? [quirk.say] : []), ...ev]; }
    if (st.foe.port) beatQuestPortAfterFoe(st, foeLog);
    if (st.islandGear) beatQuestIslandGearAfterFoe(st, foeLog);
  }
  { const hl = st.log[st.log.length - 1]; if (hl && (hl.k === 'heal' || hl.help) && !hl.h0) { hl.h0 = st0.members.map((m) => m.hp); hl.h1 = st.members.map((m) => m.hp); } } // 回復の前と後のライフ(場面の札が読む)
  if (st.armed) beatQuestExFlush(st);
  st.queue.shift();
  // 物語の山場は撃破か全滅で決着。修行の主は時間切れあり。撃破後も4ラウンド目の終わりまで数えるのは今週のボスだけ。
  // ラウンドの終わり(全員が動いた): 火傷のダメージ。最後の記録に burn として足す(画面は最後の記録を読む)
  if (!st.queue.length && st.foe.hp > 0) { const bv = beatQuestFoeBurnTick(st); if (bv && st.log.length) st.log[st.log.length - 1].burn = bv; }
  beatQuestPortRevive(st);
  if (st.foe.hp <= 0 && !st.killed) st.killed = true;
  if (st.foe.hp <= 0 && !beatQuestBossOverkill(st)) st.over = 'win';
  else if (st.members.every((m) => m.hp <= 0)) st.over = 'lose';
  else {
    st.queue = st.queue.filter((q) => (q.who === 'foe' ? st.foe.hp > 0 : st.members[q.i].hp > 0));
    if (!st.queue.length && beatQuestBossTimed(st) && st.round >= beatQuestRoundsOf(st)) st.over = st.killed ? 'win' : 'time';
    else if (!st.queue.length) {
      beatQuestHateRoundEnd(st);
      if (port) beatQuestPortRoundEnd(st);
      if (st.armed) beatQuestArmRoundEnd(st);
      if (st.islandGear) beatQuestIslandGearRoundEnd(st);
      st.round += 1; if (st.run && st.run.mugen) beatQuestMugenRage(st); st.queue = beatQuestTurnOrder(st);
      beatQuestFoeFxRoundEnd(st); beatQuestAllyFxRoundEnd(st);
      if (!st.armed) st.members.forEach((m) => { if (Number.isFinite(m.guts)) m.guts = Math.min(beatQuestGutsMaxOf(m), m.guts + Math.round(BEAT_QUEST_GUTS_REGEN * ((m.fx && m.fx.gutsUp) || 1))); });
    }
  }
  if (port && st.over) beatQuestPortEnd(st);
  return st;
};

// ── 遠征(3戦・r1211-022 Q4・約5〜6分)。1戦目 手下 → 2戦目 手下かエリートかミミック → 3戦目 今週のボス ──
// 曲は、手下戦(エリート・ミミックも)はゲームにある戦いの曲(BEAT_QUEST_MINION_SONGS から1つ・r1211-035)、ボス戦はボスの曲
// 体力は次の戦いへ持ち越し、合間に少し戻る。倒れたらそこで遠征は終わり(そこまでの経験値はもらえる)。
// ランキングの物差しは今週のボスへのダメージ(Q5)なので、ボス戦で与えた分だけを数える。遠征の途中は保存しない。
const BEAT_QUEST_RUN_KINDS = Object.freeze({
  minion: Object.freeze({ label: '手下', hp: 0.48, atk: 0.8, speed: 0, exp: 30 }),
  elite: Object.freeze({ label: 'エリート', hp: 0.75, atk: 1.1, speed: 6, exp: 60 }),
  mimic: Object.freeze({ label: 'ミミック', hp: 0.58, atk: 0.95, speed: 10, exp: 100 }),
  boss: Object.freeze({ label: 'ボス', hp: 1, atk: 1, speed: 0, exp: 60 }),
});
const BEAT_QUEST_RUN_HEAL = 0.25; // 戦いの合間に戻る体力(最大の割合)。倒れた子もこの分で起き上がる
// 2戦目の顔ぶれの出やすさ(エリート 3割・ミミック 2割・残りは手下)
const beatQuestRunSecondKind = (r) => (r < 0.2 ? 'mimic' : r < 0.5 ? 'elite' : 'minion');
// 道中の敵(社長 12/24 r1223-458「この案で作る」・docs/progress/beat-quest-playthrough-2026-12-24/FOES.md)。
// 話の通し番号 → お話の文と場所に合う種族。遠征・もう一度遊ぶ時・ビートラッシュ・クエストバトルが、同じこの表を読む。章を足す時は行を足すだけ
//   order … 島は、台本の文と合うように、並べた順に出す(隊にいる種族は飛ばして次へ)。周回とビートラッシュ(mix)は、これまで通りこの中から抽選 / noMimic … 2戦目にミミックを出さない(ボスが本物のミミックの話)
//   sps … 1戦目と2戦目に出る種族 / second … 2戦目の種類を決めておく話だけ(第8話は、お話の「宝箱がふたつ。どちらかが動いた」)
const BEAT_QUEST_STORY_MINIONS = Object.freeze({
  1: Object.freeze({ sps: Object.freeze(['BqNoise']) }), 2: Object.freeze({ sps: Object.freeze(['Mocchi', 'Plant', 'Ham']) }),
  3: Object.freeze({ sps: Object.freeze(['Plant', 'Ham', 'Mocchi']) }), 4: Object.freeze({ sps: Object.freeze(['Suezo', 'Ghost', 'Plant']) }),
  5: Object.freeze({ sps: Object.freeze(['Ham', 'Plant', 'Mocchi']) }), 6: Object.freeze({ sps: Object.freeze(['Ghost', 'Mocchi', 'Plant']) }),
  7: Object.freeze({ sps: Object.freeze(['Ghost', 'BqNoise', 'Monol']) }), 8: Object.freeze({ sps: Object.freeze(['BqBandMember', 'BqNoise']), second: 'mimic' }),
  9: Object.freeze({ sps: Object.freeze(['Ham', 'Golem', 'KenshiMocchi']) }), 10: Object.freeze({ sps: Object.freeze(['Monol', 'Plant', 'Mocchi']) }),
  21: Object.freeze({ order: true, sps: Object.freeze(['Ham', 'Plant', 'Ghost', 'Pixie', 'Monol', 'Tiger', 'Golem', 'KenshiMocchi', 'Mocchi']) }),
  22: Object.freeze({ order: true, sps: Object.freeze(['Ghost', 'Ham', 'Pixie', 'Plant', 'Monol', 'Tiger', 'Golem', 'KenshiMocchi', 'Mocchi']), noMimic: true }),
  23: Object.freeze({ order: true, sps: Object.freeze(['Golem', 'Ham', 'Plant', 'Monol', 'Tiger', 'KenshiMocchi', 'Mocchi', 'Ghost']) }),
  24: Object.freeze({ order: true, sps: Object.freeze(['Tiger', 'Golem', 'Mocchi', 'Ghost', 'Plant', 'Monol', 'KenshiMocchi']) }),
  25: Object.freeze({ order: true, sps: Object.freeze(['Monol', 'Plant', 'Tiger', 'Golem', 'KenshiMocchi', 'Mocchi', 'Pixie']) }),
  26: Object.freeze({ order: true, sps: Object.freeze(['Plant', 'Golem', 'Pixie', 'KenshiMocchi', 'Mocchi', 'Ham', 'Tiger']) }),
  27: Object.freeze({ order: true, sps: Object.freeze(['Golem', 'Ghost', 'Ham', 'KenshiMocchi', 'Mocchi', 'Pixie', 'Plant', 'Tiger']) }),
  28: Object.freeze({ order: true, sps: Object.freeze(['BqNoise', 'Golem', 'Monol', 'KenshiMocchi', 'Mocchi', 'Ham', 'Pixie', 'Ghost', 'Plant', 'Tiger']) }),
  29: Object.freeze({ order: true, sps: Object.freeze(['KenshiMocchi', 'Ham', 'Tiger', 'Pixie', 'Ghost', 'Plant', 'Monol', 'Mocchi']) }),
  30: Object.freeze({ order: true, sps: Object.freeze(['Ham', 'Pixie', 'Ghost', 'Plant', 'Monol', 'Tiger', 'KenshiMocchi', 'Mocchi']) }),
});
// その話の手下の種族(隊にいる種族 mine を除く。1つも残らなければ音を食べる影)。表に無い話は null(全種族からの抽選のまま)
const beatQuestStoryMinionPool = (no, mine = new Set()) => {
  const row = Object.hasOwn(BEAT_QUEST_STORY_MINIONS, no) ? BEAT_QUEST_STORY_MINIONS[no] : null; if (!row) return null;
  const left = row.sps.filter((sp) => !mine.has(sp)); return left.length ? left : [BEAT_QUEST_RARE_MINION.sp];
};
// 3戦の敵を決める。手下は上の表(物語)、表に無い話と今週のボスは、ボスとパーティの子以外の実装済みのマスモンから
const beatQuestRunPlan = ({ party, boss, seed = 1, mix = false }) => {
  const rnd = beatQuestRng(seed);
  const mine = new Set(party.members.map((m) => m.sp));
  const table = Object.keys(beatQuestTechTable());
  let pool = table.filter((sp) => sp !== boss.sp && !mine.has(sp) && beatQuestMonOf(sp) && beatQuestTechsOf(sp).length >= 3);
  if (pool.length < 2) pool = table.filter((sp) => sp !== boss.sp && !mine.has(sp));
  if (pool.length < 2) pool = table.filter((sp) => sp !== boss.sp);
  const storyNo = Number((/^bq_story_(\d+)$/.exec(String(boss.id || '')) || [])[1]) || 0, own = beatQuestStoryMinionPool(storyNo, mine);
  if (own) pool = own.slice();
  const line = own ? BEAT_QUEST_STORY_MINIONS[storyNo] : null;
  const pickSp = () => (pool.length ? pool.splice(line && line.order && !mix ? 0 : Math.floor(rnd() * pool.length), 1)[0] : own ? own[0] : boss.sp); // 1種だけの話は、2戦目も同じ種族
  const mk = (kind) => {
    // 個別に強さを決めた山場は話の Lv を保つ。指定のない敵は今までどおり攻撃から逆算する。
    if (kind === 'boss') return { kind, id: boss.id, sp: boss.sp, ...(boss.look ? { look: boss.look } : {}), name: boss.name, songId: boss.songId, hp: boss.hp, atk: boss.atk, speed: boss.speed, ...(Number.isFinite(boss.lv) ? { lv: boss.lv } : {}), ...(Number.isFinite(boss.adventureTaken) ? { adventureTaken: boss.adventureTaken } : {}) };
    // ミミック戦はいつも宝箱。手下はまれに音を食べる影(§E-3)
    const sp = kind === 'mimic' ? BEAT_QUEST_MIMIC_SP : kind === 'minion' && !own && rnd() < BEAT_QUEST_RARE_MINION.rate ? BEAT_QUEST_RARE_MINION.sp : pickSp();
    const k = BEAT_QUEST_RUN_KINDS[kind]; const m = beatQuestMonOf(sp);
    const songId = beatQuestMinionSongOf(sp);
    // 手下・2戦目の強さの元(boss.crowd があればそれ)。物語の山場だけを強くした話(80-screen-rhythm-quest.jsx の beatQuestStoryBossOf)で、手下まで硬くして遠征が長くならないように
    const c = boss.crowd && Number.isFinite(boss.crowd.hp) && Number.isFinite(boss.crowd.atk) ? boss.crowd : boss;
    return { kind, id: `${kind}-${sp}`, ...(beatQuestPortRow(storyNo) ? { portNo: storyNo } : {}), sp, name: (m && m.name) || sp, songId, hp: Math.round(c.hp * k.hp), atk: Math.round(c.atk * k.atk * 100) / 100, speed: beatQuestSpeedOf(sp, 1) + k.speed };
  };
  const foes = [mk('minion'), mk((line && line.second) || ((k) => (k === 'mimic' && line && line.noMimic ? 'elite' : k))(beatQuestRunSecondKind(rnd()))), mk('boss')];
  // 第120話のムーは山場1体分。山場だけの再戦でも魔王ムーから始める。
  const phases = boss.phases;
  if (boss.id === 'bq_story_120' && Array.isArray(phases) && phases.length === 3
    && phases.every((p) => Number.isSafeInteger(p?.hp) && p.hp > 0 && typeof p.name === 'string' && p.name)
    && phases.reduce((sum, p) => sum + p.hp, 0) === boss.hp) {
    foes[2] = { ...foes[2], phases, phase: 0 };
  }
  return foes;
};
const beatQuestRunStart = ({ party, boss, tier = 2, seed = 1, equip = null, progression = false, ch = 0 }) => {
  const foes = beatQuestRunPlan({ party, boss, seed });
  const battle = beatQuestTurnStart({ party, boss: foes[0], tier, equip, progression, ch });
  battle.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: seed >>> 0 };
  return battle;
};
// 修行で狙えるのは大まかな系統。武器の種族・レア度・位は抽選済みの値を維持する。
const BEAT_QUEST_TRAIN_FOCUS = Object.freeze({
  '': { label: 'おまかせ' }, weapon: { label: '武器' }, armor: { label: '防具' }, accessory: { label: 'アクセ' },
  blade: { label: '武器：剣・刃物', forms: ['sword', 'dagger', 'katana', 'greatsword', 'scythe'] },
  magic: { label: '武器：杖・魔導書', forms: ['staff', 'tome'] },
  ranged: { label: '武器：遠距離', forms: ['bow', 'spear', 'chakram', 'whip'] },
  music: { label: '武器：楽器・舞具', forms: ['stick', 'bell', 'flute', 'baton', 'fan'] },
  heavy: { label: '武器：重武器・手甲', forms: ['gauntlet', 'axe', 'claw', 'hammer'] },
});
const beatQuestTrainFocusKey = (x) => typeof x === 'string' && Object.hasOwn(BEAT_QUEST_TRAIN_FOCUS, x) ? x : '';
const beatQuestTrainSharedKind = (base) => {
  if (base.slot === 'weapon') return 'weapon';
  return /shield|vest|scarf/.test(base.id) ? 'armor' : ['charm', 'deco'].includes(base.slot) ? 'accessory' : '';
};
const beatQuestTrainLegacyForms = Object.freeze({ plain_sword: 'sword', combo_gauntlet: 'gauntlet', drum_stick: 'stick' });
const beatQuestTrainBiasDrop = (group, focus, rnd) => {
  const cfg = BEAT_QUEST_TRAIN_FOCUS[beatQuestTrainFocusKey(focus)];
  if (!focus || !group.drop.length || rnd() >= 0.20) return group;
  const drop = group.drop.slice(), armorOffers = group.armorOffers.slice();
  const matches = (base) => cfg.forms ? cfg.forms.includes(beatQuestTrainLegacyForms[base.id]) : beatQuestTrainSharedKind(base) === focus;
  const picked = drop.flatMap((id, at) => {
    const d = typeof beatQuestWeaponDropOf === 'function' && beatQuestWeaponDropOf(id);
    if (d) {
      if (!cfg.forms || cfg.forms.includes(d.form)) return [];
      const choices = beatQuestWeaponFormsOf(d.sp).filter((form) => cfg.forms.includes(form) && beatQuestWeaponTierMax(form) >= d.tier)
        .map((form) => `w:${d.sp}:${form}:${d.rarity}${d.x ? `:${d.x}` : ''}:t${d.tier}`)
        .filter((w) => !drop.includes(w) && beatQuestWeaponFromDrop(w));
      return choices.length ? [{ at, choices, offer: null }] : [];
    }
    const base = BEAT_QUEST_GEAR_BY_ID[id];
    if (!base || matches(base)) return [];
    const offer = armorOffers.find((o) => o.at === at);
    const choices = Object.values(BEAT_QUEST_GEAR_BY_ID).filter((b) => matches(b) && !drop.includes(b.id) && b.rarity === base.rarity
      && (!b.chapter || b.chapter <= group.chapter) && (!offer || beatQuestArmorDropMeta(b.id, offer.armorTier, offer.rarity))).map((b) => b.id);
    return choices.length ? [{ at, choices, offer }] : [];
  });
  if (!picked.length) return group;
  const { at, choices, offer } = picked[Math.floor(rnd() * picked.length)];
  drop[at] = choices[Math.floor(rnd() * choices.length)];
  if (offer) armorOffers[armorOffers.indexOf(offer)] = { ...offer, base: drop[at] };
  return { ...group, drop, armorOffers };
};
// 抽選は旧修行の各戦と同じ条件で3組。戦っていない手下戦を勝敗・経験値・記録には数えない。
// 修行は戦いを1回だけ解決する。候補の組は物語と同じ報酬計算から作る。
const beatQuestTrainDropGroups = (st) => {
  const won = st.over === 'win', run = st.run;
  const secondRng = beatQuestRng(run.seed || 1); secondRng();
  const kinds = won ? ['minion', beatQuestRunSecondKind(secondRng()), 'boss'] : ['minion'];
  return kinds.map((kind, step) => {
    const group = beatQuestRunReward({ ...st, foe: { ...st.foe, kind }, run: { ...run, step, weekFirst: false } }, false);
    return won && step === 2 ? beatQuestTrainBiasDrop({ ...group, chapter: run.ch }, run.trainFocus, beatQuestRng(((run.seed || 1) ^ 0x394ffda2) >>> 0)) : group;
  });
};
const beatQuestRunReward = (st, withExp = true) => {
  const gained = withExp ? beatQuestFightExp(st, st.run.foes.map((f) => f.kind)) : 0;
  const locationChapter = st.run.ch || 1;
  const enemyLv = beatQuestAdventureRewardLv(st.run);
  // 装備の位は敵Lvの章の範囲。実際に到達した章の上限は越えない。
  const rewardChapter = enemyLv > 0 ? Math.min(locationChapter, Math.ceil(enemyLv / 10)) : locationChapter;
  // 落とし物の候補(戦いのたび・③)。倒れたときもそこまでの分を1つ選べる。呪いの仮面で候補が増える
  const extra = st.members.reduce((n, m) => n + ((m.fx && m.fx.drop) || 0), 0);
  // 体験版(BEAT_QUEST_TRIAL_NO_GEAR・39-beat-quest.jsx)では落とし物を出さない
  //   試しの鍵の端末は体験版でも出す(beatQuestNoGear・80-screen-rhythm-quest.jsx・総点検 #1)
  const drop = (typeof beatQuestNoGear === 'function' ? beatQuestNoGear() : (typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR)) ? [] : beatQuestDropChoices({ won: st.over === 'win', mimic: st.over === 'win' && st.foe.kind === 'mimic', extra, tier: st.tier }, beatQuestRng(((st.run.seed || 1) ^ (st.run.step + 1) * 2654435761) >>> 0));
  // 物語と修行に限り、勝った戦いで同レア度の防具・お守りを1品候補にする。専用武器の札が入る最後の候補には触れない。
  if (drop.length > 1 && st.over === 'win' && (st.run.story || st.run.train)) {
    const offer = beatQuestAdventureGearOffer(drop, st.run.ch || 1, beatQuestRng(((st.run.seed || 1) ^ (st.run.step + 11) * 3266489917) >>> 0));
    if (offer) drop[offer.at] = offer.id;
  }
  // 勝った戦いの武器(段4・血統は全部の子からランダム・社長 12/14)。候補のいちばん後ろと入れ替える(装備の候補の並びは専用武器と別の乱数で決まる)
  //   新しい武器(1体4枠)で戦う物語・修行では出さない。武器は 39-beat-quest-farm.jsx の表で落ちる
  if (drop.length && typeof beatQuestWeaponDropRoll === 'function' && !(st.armed && (st.run.story || st.run.train))) {
    // 今週のボスを週に初めて倒した遠征(run.weekFirst・始めた時に決める)は、ボスの武器がエピック以上
    // 段は遠征の章から(run.ch・始めた時に決める。無ければ第1章・r1215-010 ③)
    const wd = beatQuestWeaponDropRoll({ foe: st.foe, won: st.over === 'win', weekFirst: !!st.run.weekFirst, chapter: rewardChapter }, beatQuestRng(((st.run.seed || 1) ^ (st.run.step + 7) * 2246822519) >>> 0));
    if (wd) drop[drop.length - 1] = wd;
  }
  // 物語と修行の防具・アクセの候補は全部、章の表で位とレア度を引いた品にする(台帳 r1217-009・候補と別の乱数)。
  //   公開の印と控え(beatQuestArmorNewDropsOn)が無い端末では今までの品のまま
  const armorOffers = [];
  if (drop.length && (st.run.story || st.run.train) && typeof beatQuestArmorNewDropsOn === 'function' && beatQuestArmorNewDropsOn()) {
    const chapter = rewardChapter, boss = st.foe.kind === 'boss';
    const rnd = beatQuestRng(((st.run.seed || 1) ^ (st.run.step + 17) * 668265263) >>> 0);
    drop.forEach((id, at) => { const o = BEAT_QUEST_GEAR_BY_ID[id] ? beatQuestArmorOfferRoll(id, chapter, boss, rnd, { no: Number(st.run.story) || 0, spot: st.run.train || '' }) : null; if (o) armorOffers.push({ at, ...o }); });
  }
  return { gained, drop, armorOffers };
};
// 落とし物を選ぶのは一組に1つ。次の組で同じ品が出ても、前のボタンが遅れて届いた操作は受け取らない。
const beatQuestRunDropGuard = (run, index, seed) => !run.replayDrops || (run.replayDropIndex === index && run.seed === seed);
const beatQuestRunDropDone = (run, taken) => {
  if (!run.replayDrops) return { ...run, dropTaken: taken };
  const i = run.replayDropIndex + 1, next = run.replayDrops[i];
  if (!next) return { ...run, replayDropIndex: i, dropTaken: taken };
  return { ...run, replayDropIndex: i, drop: next.drop, armorOffers: next.armorOffers, dropTaken: '' };
};
// 戦いが決まったとき: この戦いの経験値とボスへのダメージを遠征に足す。
const beatQuestRunSettle = (st) => {
  if (!st.over || !st.run || st.run.settled === st.run.step) return st;
  if (st.run.mugen) { const gained = st.over === 'win' ? Math.max(1, Math.round(beatQuestFightExp(st, ['boss']) * st.run.expK)) : 0; return { ...st, run: { ...st.run, exp: gained, gained, ended: true, settled: st.run.step, drop: [] } }; } // 無限回廊は1階ずつ(落とし物は 39-beat-quest-mugen.jsx)
  if (st.run.lap) return beatQuestLapSettle(st); // 周回の戦いは1戦ずつ受け取る(39-beat-quest-auto.jsx)
  const plan = st.run.replayPlan;
  // 復活を挟んでも山場は一つ。報酬の抽選も経験値の精算も最後の勝利だけ。
  if (st.run.story === 120 && st.over === 'win' && Number.isInteger(st.foe.phase)
    && st.run.foes[st.run.step]?.phases?.[st.foe.phase + 1]) {
    const phaseLog = (st.run.phaseLog || []).concat(st.log.filter((x) => Number.isFinite(x.rate)));
    return { ...st, run: { ...st.run, nextPhase: st.foe.phase + 1, phaseLog, settled: st.run.step,
      bossDealt: st.run.bossDealt + st.dealt, gained: 0, drop: [], dropTaken: '' } };
  }
  // クリア済みの話は山場の成績を各戦に当て、通して遊んだ場合と同じ回数・章・抽選で報酬を出す。
  // 負けたら山場1戦分だけ(経験値は0)。まだ戦っていない道中の分を先払いしない。
  const singleTrain = !!st.run.train && st.run.foes.length === 1 && beatQuestAdventureRewardLv(st.run) > 0;
  const steps = singleTrain ? beatQuestTrainDropGroups(st) : plan && st.over === 'win' ? plan.map((foe, step) => beatQuestRunReward({ ...st, foe, run: { ...st.run, foes: plan, step } })) : [beatQuestRunReward(plan ? { ...st, run: { ...st.run, foes: plan, step: plan.length - 1 } } : st)];
  const gained = singleTrain ? beatQuestFightExp(st, ['boss']) : steps.reduce((n, x) => n + x.gained, 0);
  const groups = steps.filter((x) => x.drop.length);
  const { drop, armorOffers } = groups[0] || steps[0];
  const last = st.run.step >= st.run.foes.length - 1;
  const run = { ...st.run, exp: st.run.exp + gained, gained, bossDealt: st.run.bossDealt + (st.foe.kind === 'boss' ? st.dealt : 0), ended: st.over === 'lose' || last, settled: st.run.step, drop, ...(armorOffers.length ? { armorOffers } : {}), ...(groups.length > 1 ? { replayDrops: groups, replayDropIndex: 0 } : {}), dropTaken: '' };
  return { ...st, run };
};
// 勝った戦いの次へ(体力は持ち越し、少し戻る)
const beatQuestRunNext = (st, party, equip = null) => {
  const run = st && st.run;
  if (!run || st.over !== 'win' || run.ended) return st;
  const heal = beatQuestItemsFightOn() && run.story ? BEAT_QUEST_RUN_HEAL * beatQuestItemRestHealMul(run) : BEAT_QUEST_RUN_HEAL;
  const carry = st.members.map((m) => ({ hp: Math.min(m.hpMax, m.hp + Math.round(m.hpMax * heal)), ...(st.armed ? { ab: beatQuestArmCarry(m), ...beatQuestExCarry(m) } : {}) }));
  // 復活時も通常の戦いの合間と同じだけ回復し、道中の数と報酬の順番は変えない。
  const step = run.nextPhase ? run.step : run.step + 1;
  const boss = run.nextPhase ? { ...run.foes[step], phase: run.nextPhase } : run.foes[step];
  const next = beatQuestTurnStart({ party, boss, tier: st.tier, carry, equip, seed: run.seed, lap: !!run.lap, progression: !!(run.story || run.train), ch: run.story || run.train ? Number(run.ch) || 1 : 0 });
  const { armorOffer: _armorOffer, armorOffers: _armorOffers, ...before } = run;
  next.run = { ...before, step, gained: 0, drop: [], dropTaken: '' };
  if (run.nextPhase) {
    // 形態が変わっても同じ戦い。新しい形態の1ラウンド目は前の続き。
    if (st.armed && typeof BEAT_QUEST_NEW4_ON !== 'undefined' && BEAT_QUEST_NEW4_ON) {
      if (st.flag) next.flag = { ...st.flag, until: st.flag.until - st.round };
      next.members.forEach((m, i) => {
        const prev = st.members[i];
        if (prev.flagSaved) m.flagSaved = true;
        if (prev.reflect) m.reflect = prev.reflect;
        if (prev.fist) m.fist = { ...prev.fist };
        if (prev.reload?.round > st.round) m.reload = { ...prev.reload, round: 1 };
      });
    }
    delete next.run.nextPhase;
    delete next.run.settled;
  }
  const fight = run.lap ? beatQuestLapFightBegin(next) : beatQuestStoryFightBegin(next);
  return beatQuestItemsFightOn() && run.story ? beatQuestItemBegin(fight, run.itemCharm, !!run.nextPhase) : fight;
};

// ── 装備(③で段3をターン制に入れ直し・r1211-022 Q6): 1体に4枠(武器・お守り・飾り・楽器。r1211-038) ──
// 効き目は「譜面の成績の数え方を変える」物と「得と引き換え」の物(PLAN.md §7)。数字だけ楽になる物は「ふつう」に少しだけ。
// 保存は新しいキー2つ(既存のキーは触らない): 持ち物 mh_beat_quest_gear_v1 { items:[{ uid, base, rarity }] } /
//   付け方 mh_beat_quest_loadout_v1 { [隊員のしまい場所]: { weapon?, charm?, deco?, inst? } }(inst は足した項目。古い値に無くてよい)
//   持ち物の1品には lock(鍵・true のときだけ持つ)・plus(強化の段)・star(進化の★ 2〜3 のときだけ持つ)・lb(限界突破・true のときだけ持つ)・insc(刻印 [{ id, v }]・あるときだけ持つ)を足した。無い物は 鍵なし・+0・★1・まだ・刻印なし
const BEAT_QUEST_GEAR_KEY = 'mh_beat_quest_gear_v1';
const BEAT_QUEST_LOADOUT_KEY = 'mh_beat_quest_loadout_v1';
const BEAT_QUEST_GEAR_MAX = 300;
const BEAT_QUEST_GEAR_READ_MAX = 1000; // 読んでよい数。上は「受け取ってよい数」なので、超えて入っている記録も捨てずに全部見せる
// 持ち物の画面の覚え(新しいキー): { sort: 'new'|'rarity'|'power', seen: [見た物の uid] }。壊れていれば既定値
const BEAT_QUEST_UI_KEY = 'mh_beat_quest_open_ui_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
// 図鑑(新しいキー・r1211-038): { got: { [土台の id]: 拾った数 } }。今のダンジョンの図鑑 mh_rhythm_dungeon_collection_v1 とは混ぜない。
// 知らない id も残す(後の章で足す土台を、古い版で開いても消さない)。壊れた値は落とす
const BEAT_QUEST_CODEX_KEY = 'mh_beat_quest_gear_book_v1';
const beatQuestNormalizeCodex = (raw) => {
  const got = {};
  if (raw && raw.got && typeof raw.got === 'object' && !Array.isArray(raw.got)) for (const [k, v] of Object.entries(raw.got)) {
    if (!/^[a-z0-9_]{1,40}$/.test(k) || !Number.isFinite(v) || v < 1) continue;
    got[k] = Math.min(9999, Math.floor(v));
    if (Object.keys(got).length >= 600) break;
  }
  return { got };
};
// 図鑑に載る土台の id(拾った覚え + いま持っている物。図鑑のキーを足す前に拾った物も載る)
const beatQuestCodexGot = (codex, gear) => new Set([...Object.keys((codex && codex.got) || {}), ...((gear && gear.items) || []).map((it) => it.base)]);
const BEAT_QUEST_GEAR_SORTS = Object.freeze(['new', 'rarity', 'power']);
const beatQuestNormalizeUi = (raw) => {
  const sort = raw && BEAT_QUEST_GEAR_SORTS.includes(raw.sort) ? raw.sort : 'new';
  const seen = raw && Array.isArray(raw.seen) ? [...new Set(raw.seen.filter((u) => typeof u === 'string' && /^[\w-]{1,40}$/.test(u)))].slice(-1200) : [];
  return { sort, seen };
};
const BEAT_QUEST_GEAR_SLOTS = Object.freeze([
  Object.freeze({ id: 'weapon', name: '武器' }), Object.freeze({ id: 'charm', name: 'お守り' }), Object.freeze({ id: 'deco', name: '飾り' }), Object.freeze({ id: 'inst', name: '楽器' }),
]);
const BEAT_QUEST_RARITIES = Object.freeze([
  // id はそのまま(保存を壊さない)。名前と色だけ r1211-038 の4段階に: ふつう 白 / レア 青 / エピック 紫 / 伝説 橙
  Object.freeze({ id: 'N', name: 'ふつう', weight: 55, color: '#e2e8f0' }), Object.freeze({ id: 'U', name: 'レア', weight: 30, color: '#60a5fa' }),
  Object.freeze({ id: 'R', name: 'エピック', weight: 12, color: '#c084fc' }), Object.freeze({ id: 'L', name: '伝説', weight: 3, color: '#fb923c' }),
]);
const BEAT_QUEST_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_RARITIES.map((r) => [r.id, r])));
// fx の読み方は beatQuestGearPerf・beatQuestTurnApply。gain … 得 / cost … 引き換え(無い物は数字だけの物)
// flat … 戦いの固定値。既存の特殊効果・割合(fx)とは別。装備に保存せず土台から引く。
const BEAT_QUEST_GEAR_BASES = Object.freeze([
  Object.freeze({ id: 'plain_sword', slot: 'weapon', rarity: 'N', name: '見習い兵の腕章', flat: Object.freeze({ atkFlat: 18 }), fx: { atk: 0.03 }, gain: '攻撃 +3%', cost: '' }),
  Object.freeze({ id: 'plain_charm', slot: 'charm', rarity: 'N', name: '草原の草守り', flat: Object.freeze({ hpFlat: 28, defFlat: 6 }), fx: { hp: 0.05 }, gain: '体力 +5%', cost: '' }),
  Object.freeze({ id: 'twin_bell', slot: 'inst', rarity: 'U', name: '連れそう二つ鈴', flat: Object.freeze({ atkFlat: 10, hpFlat: 14 }), fx: { outer: 1 }, gain: `外側レーンの成績の重み +${beatQuestGearPct(BEAT_QUEST_GEAR_NOTE_FACE.outer - 1)}%`, cost: `中央2レーンの重み −${beatQuestGearPct(1 - BEAT_QUEST_GEAR_NOTE_FACE.inner)}%` }),
  Object.freeze({ id: 'combo_gauntlet', slot: 'weapon', rarity: 'U', name: '連打の指ぬき', flat: Object.freeze({ atkFlat: 20 }), fx: { streak: 1 }, gain: `同じ技の連続使用：ダメージ +${beatQuestGearPct(BEAT_QUEST_GEAR_CAP.streakStep)}%(${BEAT_QUEST_GEAR_CAP.streakMax}回まで)`, cost: '別の技でリセット' }),
  Object.freeze({ id: 'hold_staff', slot: 'inst', rarity: 'U', name: '長押しの音叉', flat: Object.freeze({ hpFlat: 30 }), fx: { hold: 1 }, gain: `長押しの成績の重み +${beatQuestGearPct(BEAT_QUEST_GEAR_NOTE_FACE.hold - 1)}%`, cost: `タップの重み −${beatQuestGearPct(1 - BEAT_QUEST_GEAR_NOTE_FACE.holdTap)}%` }),
  Object.freeze({ id: 'flick_wing', slot: 'inst', rarity: 'U', name: 'フリックの羽ペン', flat: Object.freeze({ atkFlat: 15 }), fx: { flick: 1 }, gain: `フリックの成績の重み +${beatQuestGearPct(BEAT_QUEST_GEAR_NOTE_FACE.flick - 1)}%`, cost: `ほかの重み −${beatQuestGearPct(1 - BEAT_QUEST_GEAR_NOTE_FACE.flickOther)}%` }),
  Object.freeze({ id: 'heavy_shield', slot: 'charm', rarity: 'R', name: '王城の銀大盾', flat: Object.freeze({ hpFlat: 72, defFlat: 26, spdFlat: -2 }), fx: { guardUp: 0.08, atk: -0.04, hateBias: 0.08 }, gain: '防御 +8%', cost: '攻撃 −4%' }),
  Object.freeze({ id: 'gamble_ring', slot: 'deco', rarity: 'R', name: '興行師の賭け指輪', flat: Object.freeze({ atkFlat: 24 }), fx: { gamble: 1 }, gain: `成績${beatQuestGearPct(BEAT_QUEST_GEAR_CAP.gambleAt)}%以上：ダメージ +${beatQuestGearPct(BEAT_QUEST_GEAR_CAP.gambleUp)}%`, cost: `${beatQuestGearPct(BEAT_QUEST_GEAR_CAP.gambleAt)}%未満：ダメージ −${beatQuestGearPct(1 - BEAT_QUEST_GEAR_CAP.gambleDown)}%` }),
  Object.freeze({ id: 'heal_flower', slot: 'charm', rarity: 'R', name: '癒しの野花', flat: Object.freeze({ hpFlat: 52, defFlat: 12 }), fx: { healer: 1 }, gain: '技を使うごと：全員のライフ小回復', cost: '' }),
  Object.freeze({ id: 'mu_horn', slot: 'deco', rarity: 'L', name: 'ムーの角笛', flat: Object.freeze({ atkFlat: 15, defFlat: 12 }), fx: { gutsUp: 1.2, foeHurt: 0.06 }, gain: '自動ガッツ回復 +20%', cost: '相手技ダメージ +6%' }),
  Object.freeze({ id: 'cursed_mask', slot: 'deco', rarity: 'L', name: '楽団の呪い仮面', flat: Object.freeze({ hpFlat: 48, defFlat: 20 }), fx: { drop: 1, foeHurt: 0.08 }, gain: '戦利品候補 +1', cost: '相手技ダメージ +8%(呪い)' }),
  // 打楽器の組(セット・設計書 §A-5・2026-12-13 窓口の判断 r1211-038 追記13)。1品はレア(U)・攻撃 +3%。組の効き目は BEAT_QUEST_SETS
  Object.freeze({ id: 'drum_stick', slot: 'weapon', rarity: 'U', name: '祭り囃子の小太鼓', flat: Object.freeze({ atkFlat: 12 }), fx: { atk: 0.03 }, gain: '攻撃 +3%', cost: '', set: 'perc' }),
  Object.freeze({ id: 'stone_pendant', slot: 'charm', rarity: 'U', name: 'ひびき石の胸飾り', flat: Object.freeze({ hpFlat: 52, defFlat: 16 }), fx: { atk: 0.03 }, gain: '攻撃 +3%', cost: '', set: 'perc' }),
  Object.freeze({ id: 'metronome', slot: 'inst', rarity: 'U', name: '記録所の拍子計', flat: Object.freeze({ atkFlat: 8, hpFlat: 18 }), fx: { atk: 0.03 }, gain: '攻撃 +3%', cost: '', set: 'perc' }),
  // ききのリボン(社長 12/17・台帳 r1217-008・案b「割合と固定」): お守りの枠の攻めの品。レア度ごとに1つずつ(名前と絵が同じ・絵は images/accessory/kiki-ribbon-*.webp)。
  //   ダンジョンにも同じ名前と絵の品がある(39-rhythm-dungeon.jsx・点数が上がる)
  Object.freeze({ id: 'kiki_ribbon_n', slot: 'charm', rarity: 'N', name: 'ききのリボン', flat: Object.freeze({ atkFlat: 12 }), weekAtk: 6, fx: { atk: 0.03 }, gain: '攻撃 +3%', cost: '' }),
  Object.freeze({ id: 'kiki_ribbon_u', slot: 'charm', rarity: 'U', name: 'ききのリボン', flat: Object.freeze({ atkFlat: 15 }), weekAtk: 8, fx: { atk: 0.04 }, gain: '攻撃 +4%', cost: '' }),
  Object.freeze({ id: 'kiki_ribbon_r', slot: 'charm', rarity: 'R', name: 'ききのリボン', flat: Object.freeze({ atkFlat: 18 }), weekAtk: 10, fx: { atk: 0.05 }, gain: '攻撃 +5%', cost: '' }),
  Object.freeze({ id: 'kiki_ribbon_l', slot: 'charm', rarity: 'L', name: 'ききのリボン', flat: Object.freeze({ atkFlat: 22 }), weekAtk: 12, fx: { atk: 0.06 }, gain: '攻撃 +6%', cost: '' }),
]);
// 物語・修行の章別の落とし物。従来の土台の表に混ぜず、週ボス・合成の抽選をそのままにする。
// chapter … 初めて落ちる章。胸・腕は旧4枠の「飾り」で読めるようにし、共通5枠では各部位に分ける。
// 固定値の効果と落とし物に書く数字を同じ表から引く。刻印・強化で伸びる割合とは別。
const beatQuestAdventureGearBase = (id, name, slot, rarity, chapter, flat, fx = {}) => Object.freeze({
  id, name, slot, rarity, chapter, flat: Object.freeze(flat), fx: Object.freeze(fx),
  gain: Object.entries({ hpFlat: '体力', defFlat: '防御', atkFlat: '攻撃', spdFlat: '素早さ' })
    .filter(([key]) => Number.isFinite(flat[key]) && flat[key] > 0).map(([key, label]) => `${label} +${flat[key]}`).join('・'),
  cost: '',
});
const BEAT_QUEST_ADVENTURE_GEAR_BASES = Object.freeze([
  beatQuestAdventureGearBase('wood_shield', '見張り番の木盾', 'deco', 'N', 1, { hpFlat: 28, defFlat: 14 }),
  beatQuestAdventureGearBase('leather_vest', '旅立ちの革胸当て', 'deco', 'N', 1, { hpFlat: 46, defFlat: 7 }),
  beatQuestAdventureGearBase('traveler_scarf', '草原渡りの外套', 'deco', 'N', 1, { hpFlat: 26, defFlat: 8, atkFlat: 8, spdFlat: 2 }, { hateBias: -0.06 }),
  beatQuestAdventureGearBase('sailor_vest', '船乗りの胸当て', 'deco', 'U', 2, { hpFlat: 39, defFlat: 11, atkFlat: 13 }),
  beatQuestAdventureGearBase('reef_shield', '岩礁の盾', 'deco', 'R', 2, { hpFlat: 46, defFlat: 32 }),
  beatQuestAdventureGearBase('ribbon', '前夜祭のリボン', 'deco', 'N', 1, { hpFlat: 18, atkFlat: 8 }),
  beatQuestAdventureGearBase('wood_bangle', '草原の木腕輪', 'deco', 'N', 1, { hpFlat: 12, defFlat: 9 }),
  beatQuestAdventureGearBase('bell_charm', '鈴なり草の鈴守り', 'charm', 'U', 1, { hpFlat: 14, atkFlat: 12 }),
  beatQuestAdventureGearBase('acorn_charm', '迷路のどんぐり', 'charm', 'N', 1, { hpFlat: 35 }),
  beatQuestAdventureGearBase('feather_charm', '風車の羽根守り', 'charm', 'U', 1, { atkFlat: 17 }),
  beatQuestAdventureGearBase('moon_charm', '月のお守り', 'charm', 'R', 2, { hpFlat: 20, defFlat: 18 }),
  beatQuestAdventureGearBase('earring', '耳飾り', 'charm', 'U', 2, { hpFlat: 26, defFlat: 10 }),
  beatQuestAdventureGearBase('star_brooch', '星のブローチ', 'charm', 'R', 2, { hpFlat: 11, atkFlat: 21 }),
  beatQuestAdventureGearBase('flower_crown', '花の冠', 'charm', 'U', 2, { hpFlat: 53 }),
]);
const BEAT_QUEST_GEAR_BY_ID = Object.freeze(Object.fromEntries([...BEAT_QUEST_GEAR_BASES, ...BEAT_QUEST_ADVENTURE_GEAR_BASES].map((b) => [b.id, b])));
// 防具・アクセの装備ランク。旧品は指定なしのまま維持する（r1217-009）。
const BEAT_QUEST_ARMOR_TIER_MAX = 14;
// 新しく拾う段あり品だけ、旧版も保持する識別子の接頭辞を付ける。既存品の識別子は変えない。
const beatQuestArmorUidOk = (uid) => typeof uid === 'string' && /^bqa-[a-z0-9-]{1,36}$/.test(uid);
const beatQuestArmorUidOf = (seedUid) => beatQuestArmorUidOk(`bqa-${seedUid}`) ? `bqa-${seedUid}` : null;
const BEAT_QUEST_ARMOR_PROGRESS_RELEASE = true; // 装備ランクつきの防具・アクセを落とす(案A・12/27)。渡すのは、公開の印が入った時と「ビートクエストを試す」を入れた端末だけ。作る方は別の印 BEAT_QUEST_GC_ON(切のまま)
const beatQuestArmorTierOf = (it) => (it && it.from !== 'dungeon' && BEAT_QUEST_ARMOR_BASE_IDS.includes(it.base) && Number.isInteger(it.armorTier) && it.armorTier >= 1 && it.armorTier <= BEAT_QUEST_ARMOR_TIER_MAX ? it.armorTier : 0);
const beatQuestArmorRarityOf = (it) => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  return (beatQuestArmorTierOf(it) && Object.hasOwn(BEAT_QUEST_RARITY_BY_ID, it.rarity)) ? it.rarity : b ? b.rarity : (it && it.rarity) || 'N';
};
const beatQuestArmorDropMeta = (base, tier, rarity) => {
  const it = { base, armorTier: tier, rarity };
  return beatQuestArmorTierOf(it) && Object.hasOwn(BEAT_QUEST_RARITY_BY_ID, rarity) ? it : null;
};
const beatQuestArmorNewDropsOn = () => BEAT_QUEST_ARMOR_PROGRESS_RELEASE && ((typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true) || (typeof beatQuestTryOn === 'function' && beatQuestTryOn()))
  && !(typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR) && typeof BEAT_QUEST_GEAR_BAG !== 'undefined' && !!BEAT_QUEST_GEAR_BAG.get() && BEAT_QUEST_GEAR_BAG.armorState() === 'ok'; // 控えが読めない間は段の品を渡さない

// 旧候補の最後の1枚を除き、均等に1枚だけ置き換える。元のレア度と候補の数はそのまま。
// 新しい章で同レア度の品が増えたら、3回に2回はその章の品を優先。最新章に無ければ手に入る範囲から選ぶ。
const beatQuestAdventureGearOffer = (choices, chapter, rnd) => {
  const n = choices.length - 1;
  if (n < 1 || !Number.isInteger(chapter) || chapter < 1 || rnd() >= 0.40) return null;
  const at = Math.floor(rnd() * n) % n, old = BEAT_QUEST_GEAR_BY_ID[choices[at]];
  if (!old || old.rarity === 'L') return null;
  const all = BEAT_QUEST_ADVENTURE_GEAR_BASES.filter((b) => b.rarity === old.rarity && b.chapter <= chapter && !choices.includes(b.id));
  if (!all.length) return null;
  const latest = all.filter((b) => b.chapter === chapter), pool = latest.length && rnd() < 2 / 3 ? latest : all;
  return { at, id: pool[Math.floor(rnd() * pool.length) % pool.length].id };
};
// 防具・アクセは系統ごとに装備ランクⅠ〜ⅩⅣの品を持つ（r1217-009）。
// Ⅺ〜ⅩⅣの素材は霧銀・夜晶・共鳴・朝光。既存の品名はそのまま。
//   割合と刻印は位で少し伸びる(BEAT_QUEST_GEAR_GROW)。特殊効果は系統の個性で位では変えない。素早さ・狙われやすさも位で伸ばさない。強化・★・レア度は beatQuestArmorFlatOf
const BEAT_QUEST_RANK_MATS = Object.freeze({
  M: Object.freeze(['木', '鉄', '銀', '金', '宝玉', 'ミスリル', '竜', '星鉄', '暁', '天響', '霧銀', '夜晶', '共鳴', '朝光']),
  LV: Object.freeze(['布', '革', '銀', '金', '宝玉', 'ミスリル', '竜鱗', '星鉄', '暁', '天響', '霧銀', '夜晶', '共鳴', '朝光']),
  CS: Object.freeze(['布', '絹', '銀糸', '金糸', '宝玉', 'ミスリル', '竜鱗', '星鉄', '暁', '天響', '霧銀', '夜晶', '共鳴', '朝光']),
});
// 防具・アクセのⅠ〜Ⅴの品名(社長 r1226-295・310)。Ⅵから上は、第2章より先を開く前に付ける(それまでは素材の名前)
const BEAT_QUEST_GEAR_NAMES = Object.freeze({
  wood_shield: '見張り番の木盾|城門番の鋼盾|王城の銀盾|凱旋の金盾|王家の宝盾',
  leather_vest: '旅立ちの革胸当て|巡回兵の青胸当て|儀仗兵の銀胸当て|近衛の金胸当て|王家の宝胸当て',
  traveler_scarf: '草原渡りの外套|夜番の青外套|前夜祭の紫外套|祭り主の金外套|王家の宝外套',
  heavy_shield: '城門の大盾|岩原の鋼大盾|王城の銀大盾|凱旋の金大盾|王家の宝大盾',
  stone_pendant: '草石の胸飾り|ひびき石の胸飾り|夜空石の胸飾り|夕日石の胸飾り|王妃の胸飾り',
  cursed_mask: '下っぱの呪い仮面|楽士の呪い仮面|隊長の呪い仮面|楽団の呪い仮面|黒い楽章の仮面',
  plain_sword: '見習い兵の腕章|城下番の腕章|儀仗兵の腕章|近衛の腕章|英雄の腕章',
  drum_stick: '稽古場の小太鼓|祭り囃子の小太鼓|前夜祭の小太鼓|大祭の小太鼓|王宮の小太鼓',
  combo_gauntlet: '見習いの連打指ぬき|連打の指ぬき|名手の連打指ぬき|達人の連打指ぬき|無双の連打指ぬき',
  gamble_ring: '村市の賭け指輪|旅芸人の賭け指輪|興行師の賭け指輪|大勝ちの賭け指輪|黄金卓の賭け指輪',
  ribbon: '前夜祭のリボン|夜空色のリボン|銀糸のリボン|祭り姫のリボン|舞踏会のリボン',
  wood_bangle: '草原の木腕輪|水車番の青腕輪|月見の銀腕輪|夕焼けの金腕輪|王妃の宝腕輪',
  plain_charm: '草原の草守り|夜道の青守り|記録所の紫守り|豊年の金守り|王家の宝守り',
  heal_flower: '癒しの草花|癒しの青花|癒しの野花|癒しの陽だまり花|癒しの王宮花',
  mu_horn: '草原のムー角笛|見張りのムー角笛|銀のムー角笛|ムーの角笛|宝冠のムー角笛',
  bell_charm: '草原の鈴守り|鈴なり草の鈴守り|月夜の鈴守り|大祭の鈴守り|王宮の鈴守り',
  acorn_charm: '迷路のどんぐり|青露のどんぐり|紫夜のどんぐり|黄金どんぐり|森の王のどんぐり',
  feather_charm: '草原の羽根守り|風車の羽根守り|夜風の羽根守り|朝日の羽根守り|王鳥の羽根守り',
  twin_bell: '草結びの二つ鈴|連れそう二つ鈴|月夜の二つ鈴|大祭の二つ鈴|王宮の二つ鈴',
  hold_staff: '稽古場の長押し音叉|長押しの音叉|調律師の長押し音叉|名人の長押し音叉|王宮の長押し音叉',
  flick_wing: '草原のフリック羽ペン|フリックの羽ペン|詩人のフリック羽ペン|名筆のフリック羽ペン|王宮のフリック羽ペン',
  metronome: '稽古場の拍子計|記録所の拍子計|楽士の拍子計|楽長の拍子計|王宮の拍子計',
});
const beatQuestRankNames = (mats, noun, first = '') => { const own = BEAT_QUEST_GEAR_NAMES[first] ? BEAT_QUEST_GEAR_NAMES[first].split('|') : first ? [first] : []; return BEAT_QUEST_RANK_MATS[mats].map((m, i) => own[i] || `${m}の${noun}`); }; // first … 品の id(下の名前の表)か、Ⅰの名前
// 胸の6系統はⅩの体力・防御に新係数÷3.81を掛けて四捨五入。素早さ・狙われやすさはⅩを維持。
const beatQuestArmorSeries = (role, names, rows) => Object.freeze(rows.map(([hpFlat, defFlat, spdFlat, hateBias], i) => Object.freeze({
  name: names[i], role,
  flat: Object.freeze({ hpFlat, defFlat, ...(Number.isFinite(spdFlat) ? { spdFlat } : {}) }),
  fx: Object.freeze(Number.isFinite(hateBias) ? { hateBias } : {}),
})));
// 防具・アクセの22系統: 今の品の数字を「その品の位」に当て、ほかの位は胸の6系統の平均の伸び(BEAT_QUEST_RANK_CURVE)で決める。
//   持っている数字(体力・防御・攻撃)は全部、位で伸びる。assist … 助手の名前の品(同じ位・同じレア度のふつうの品 × 1.10・r1217-010)
const BEAT_QUEST_RANK_CURVE = Object.freeze([1, 1.22, 1.46, 1.72, 2.01, 2.32, 2.66, 3.01, 3.40, 3.81, 4.24, 4.69, 5.16, 5.65]);
const BEAT_QUEST_RANK_ASSIST_MUL = 1.10;
const beatQuestGearSeries = (id, rank, names, opt = {}) => {
  const b = BEAT_QUEST_GEAR_BY_ID[id], C = BEAT_QUEST_RANK_CURVE;
  return Object.freeze(names.map((name, i) => Object.freeze({
    name, role: '', ...(opt.assist ? { assist: true } : {}), ...(opt.fixedRarity ? { fixedRarity: true } : {}),
    flat: Object.freeze(Object.fromEntries(['hpFlat', 'defFlat', 'atkFlat'].filter((k) => Number.isFinite(b.flat[k]) && b.flat[k] > 0)
      .map((k) => [k, Math.max(1, Math.round(b.flat[k] / C[rank - 1] * C[i]))]))),
    fx: Object.freeze({}),
  })));
};
// 今ある品(位の項目が無い旧品)が当たる位。札の数字と名前はこの位の品で出す(数字と保存は旧品のまま)
const BEAT_QUEST_GEAR_BASE_RANK = Object.freeze({
  wood_shield: 1, leather_vest: 1, traveler_scarf: 1, sailor_vest: 4, reef_shield: 5, heavy_shield: 3,
  moon_charm: 4, earring: 4, star_brooch: 4, flower_crown: 4,
});
const BEAT_QUEST_ARMOR_SERIES = Object.freeze({
  wood_shield: beatQuestArmorSeries('均衡', beatQuestRankNames('M', '盾', 'wood_shield'), [[28, 14], [34, 17], [42, 20], [52, 24], [63, 28], [73, 33], [86, 37], [98, 42], [112, 47], [126, 53], [140, 59], [155, 65], [171, 72], [187, 79]]),
  leather_vest: beatQuestArmorSeries('体力', beatQuestRankNames('LV', '胸当て', 'leather_vest'), [[46, 7], [55, 9], [66, 11], [78, 14], [91, 17], [106, 20], [121, 23], [137, 26], [154, 29], [172, 33], [191, 37], [212, 41], [233, 45], [255, 49]]),
  traveler_scarf: beatQuestArmorSeries('軽装', beatQuestRankNames('CS', '外套', 'traveler_scarf'), [[26, 8, 2, -0.06], [32, 9, 2, -0.06], [38, 11, 2, -0.06], [44, 13, 2, -0.07], [51, 15, 3, -0.07], [58, 17, 3, -0.08], [65, 19, 3, -0.08], [72, 21, 3, -0.09], [80, 24, 4, -0.1], [88, 27, 4, -0.12], [98, 30, 4, -0.12], [108, 33, 4, -0.12], [119, 37, 4, -0.12], [130, 40, 4, -0.12]]),
  sailor_vest: beatQuestArmorSeries('攻め', beatQuestRankNames('LV', '闘衣'), [[25, 8], [31, 9], [35, 10], [41, 12], [49, 15], [58, 18], [70, 23], [82, 28], [96, 34], [111, 39], [124, 43], [137, 48], [150, 53], [165, 58]]),
  reef_shield: beatQuestArmorSeries('鉄壁', beatQuestRankNames('M', '壁盾'), [[22, 17, -1, 0.03], [27, 20, -1, 0.03], [33, 24, -1, 0.04], [40, 29, -1, 0.04], [48, 35, -1, 0.05], [55, 42, -1, 0.05], [63, 49, -1, 0.06], [71, 58, -1, 0.06], [80, 68, -1, 0.07], [90, 79, -1, 0.08], [100, 88, -1, 0.08], [111, 97, -1, 0.08], [122, 107, -1, 0.08], [133, 117, -1, 0.08]]),
  heavy_shield: beatQuestArmorSeries('守護', beatQuestRankNames('M', '重盾', 'heavy_shield'), [[49, 17, -2, 0.06], [59, 21, -2, 0.07], [72, 26, -2, 0.08], [78, 30, -2, 0.09], [86, 35, -2, 0.1], [95, 40, -2, 0.11], [104, 45, -2, 0.12], [113, 50, -3, 0.13], [122, 55, -3, 0.14], [132, 61, -3, 0.15], [147, 68, -3, 0.15], [162, 75, -3, 0.15], [179, 83, -3, 0.15], [196, 90, -3, 0.15]]),
  stone_pendant: beatQuestGearSeries('stone_pendant', 1, beatQuestRankNames('M', '胸飾り', 'stone_pendant')),
  cursed_mask: beatQuestGearSeries('cursed_mask', 1, beatQuestRankNames('M', '呪い仮面', 'cursed_mask')),
  plain_sword: beatQuestGearSeries('plain_sword', 1, beatQuestRankNames('M', '剣', 'plain_sword')),
  combo_gauntlet: beatQuestGearSeries('combo_gauntlet', 1, beatQuestRankNames('M', '連打手甲', 'combo_gauntlet')),
  drum_stick: beatQuestGearSeries('drum_stick', 1, beatQuestRankNames('M', '小太鼓', 'drum_stick')),
  gamble_ring: beatQuestGearSeries('gamble_ring', 1, beatQuestRankNames('M', '賭け指輪', 'gamble_ring')),
  ribbon: beatQuestGearSeries('ribbon', 1, beatQuestRankNames('CS', 'リボン', 'ribbon')),
  wood_bangle: beatQuestGearSeries('wood_bangle', 1, beatQuestRankNames('M', '腕輪', 'wood_bangle')),
  plain_charm: beatQuestGearSeries('plain_charm', 1, beatQuestRankNames('M', 'お守り', 'plain_charm')),
  heal_flower: beatQuestGearSeries('heal_flower', 1, beatQuestRankNames('M', '癒し花', 'heal_flower')),
  mu_horn: beatQuestGearSeries('mu_horn', 1, beatQuestRankNames('M', 'ムー角笛', 'mu_horn')),
  bell_charm: beatQuestGearSeries('bell_charm', 1, beatQuestRankNames('M', '鈴守り', 'bell_charm')),
  acorn_charm: beatQuestGearSeries('acorn_charm', 1, beatQuestRankNames('M', 'どんぐり', 'acorn_charm')),
  feather_charm: beatQuestGearSeries('feather_charm', 1, beatQuestRankNames('M', '羽守り', 'feather_charm')),
  moon_charm: beatQuestGearSeries('moon_charm', 4, beatQuestRankNames('M', '月守り')),
  earring: beatQuestGearSeries('earring', 4, beatQuestRankNames('M', '耳飾り')),
  star_brooch: beatQuestGearSeries('star_brooch', 4, beatQuestRankNames('M', '星ブローチ')),
  flower_crown: beatQuestGearSeries('flower_crown', 4, beatQuestRankNames('M', '花冠', '草の花冠')),
  // ききのリボン(r1217-008): レア度ごとに別の土台(n・u・r・l)なので、4つとも同じ名前の並びで、レア度はその土台のまま(fixedRarity)。助手の名前の品 ×1.10(r1217-010)
  ...Object.fromEntries(['kiki_ribbon_n', 'kiki_ribbon_u', 'kiki_ribbon_r', 'kiki_ribbon_l'].map((id) => [id, beatQuestGearSeries(id, 1, beatQuestRankNames('CS', 'ききのリボン', 'ききのリボン'), { assist: true, fixedRarity: true })])),
  twin_bell: beatQuestGearSeries('twin_bell', 1, beatQuestRankNames('M', '二刀鈴', 'twin_bell')),
  hold_staff: beatQuestGearSeries('hold_staff', 1, beatQuestRankNames('M', '長押し杖', 'hold_staff')),
  flick_wing: beatQuestGearSeries('flick_wing', 1, beatQuestRankNames('M', 'フリック羽ペン', 'flick_wing')),
  metronome: beatQuestGearSeries('metronome', 1, beatQuestRankNames('M', '拍子計', 'metronome')),
});
const BEAT_QUEST_CHEST_BASES = Object.freeze(['wood_shield', 'leather_vest', 'traveler_scarf', 'sailor_vest', 'reef_shield', 'heavy_shield', 'stone_pendant', 'cursed_mask']); // 体の防具(胸の枠)。ほかはアクセ
const BEAT_QUEST_ARMOR_BASE_IDS = Object.freeze(Object.keys(BEAT_QUEST_ARMOR_SERIES));
const beatQuestArmorProfileOf = (base, tier) => {
  if (typeof base !== 'string' || !Object.hasOwn(BEAT_QUEST_ARMOR_SERIES, base) || !Number.isSafeInteger(tier) || tier < 1) return null;
  return BEAT_QUEST_ARMOR_SERIES[base][tier - 1] || null;
};
// 武器と同じ幅で装備ランクを抽選する（r1219-001）。
// まれに出る +1・+2 も共通の上限で止める。
const BEAT_QUEST_ARMOR_DROP_TABLE = Object.freeze({
  road: Object.freeze([50, 33, 15, 1.5, 0.5]), boss: Object.freeze([30, 40, 26, 3, 1]),
  rarityRoad: Object.freeze([60, 28, 10, 2]), rarityBoss: Object.freeze([38, 40, 18, 4]),
});
// 候補の札(土台の id)に添えた位とレア度。前の形(armorOffer 1つ)も読む
const beatQuestRunArmorOffer = (run, baseId) => {
  if (!run) return null;
  const list = Array.isArray(run.armorOffers) ? run.armorOffers : [];
  return list.find((x) => x && x.base === baseId) || (run.armorOffer && run.armorOffer.base === baseId ? run.armorOffer : null);
};
const beatQuestArmorOfferSlot = (weights, roll) => {
  let rest = Math.max(0, Math.min(1, roll)) * 100;
  for (let i = 0; i < weights.length; i++) { if (rest < weights[i]) return i; rest -= weights[i]; }
  return weights.length - 1;
};
// 既に落ちた胸防具を段付きにする。別の品や候補の最後(専用武器)を書き換えず、段とレア度は別々に引く。
// at … { no 話の番号, spot 修行の場 }。第1章の始めの割合は武器と同じ表(BEAT_QUEST_RANK_EARLY)
const beatQuestArmorOfferRoll = (base, chapter, boss, rnd, at = {}) => {
  const T = BEAT_QUEST_ARMOR_DROP_TABLE;
  if (!beatQuestArmorProfileOf(base, 1) || !Number.isSafeInteger(chapter) || chapter < 1 || typeof beatQuestArmorDropMeta !== 'function') return null;
  const lo = beatQuestRankDropLo(chapter), early = beatQuestRankEarlyOf(chapter, at.no, at.spot);
  const tier = Math.min(BEAT_QUEST_RANK_DROP_TOP, BEAT_QUEST_ARMOR_TIER_MAX, lo + beatQuestArmorOfferSlot(boss ? (early ? early.boss : T.boss) : early ? early.w : T.road, rnd()));
  // レア度は同じ位の中の当たり外れ。系統で下限を付けない(台帳 r1217-009)
  const roll = BEAT_QUEST_RARITIES[beatQuestArmorOfferSlot(boss ? T.rarityBoss : T.rarityRoad, rnd())].id;
  const rarity = beatQuestArmorProfileOf(base, 1).fixedRarity ? BEAT_QUEST_GEAR_BY_ID[base].rarity : roll; // レア度ごとに別の土台の品(ききのリボン)は、その土台のレア度
  return beatQuestArmorDropMeta(base, tier, rarity);
};
// 刻印(r1211-038): 落とし物に付く、1品ごとに違う数字の力。**種類と数字はこの表だけから読む**(設計書 PLAN.md §A-3 の値。最終の数字が決まったらここだけ差し替える)
//   max … 伝説の最大値(%)。fx … 戦いの式で読む名前(装備の効き目に足す)。live: false … 式がまだ無いので落とし物に付けない(形だけ先に持つ)
const BEAT_QUEST_INSCS = Object.freeze([
  Object.freeze({ id: 'atk', name: '攻撃', max: 25, fx: 'atk', live: true }),
  Object.freeze({ id: 'hp', name: '体力', max: 30, fx: 'hp', live: true }),
  Object.freeze({ id: 'guard', name: '防御', max: 15, fx: 'guardUp', live: true }),
  Object.freeze({ id: 'hold', name: '長押し', max: 35, fx: 'holdUp', live: true }),
  Object.freeze({ id: 'flick', name: 'フリック', max: 35, fx: 'flickUp', live: true }),
  Object.freeze({ id: 'outer', name: '外側レーン', max: 30, fx: 'outerUp', live: true }),
  Object.freeze({ id: 'tech', name: '技の威力', max: 30, fx: '', live: false }),
  Object.freeze({ id: 'marv', name: 'MARVELOUS', max: 40, fx: 'marvUp', live: true }),
  Object.freeze({ id: 'great', name: 'GREAT 救い', max: 30, fx: 'greatUp', live: true }),
  Object.freeze({ id: 'full', name: 'フルコンボ', max: 50, fx: 'fullUp', live: true }),
  // ガッツとライフの刻印(社長 r1226-613)。効くのは物語と修行だけ(beatQuestArmBegin)。gstart・gcap は点(戦いの数 0.1 = 10点)、ほかは上限に対する割合
  Object.freeze({ id: 'gstart', name: '初期ガッツ', max: 60, fx: 'gutsStart', live: true }),
  Object.freeze({ id: 'gcap', name: '最大ガッツ', max: 60, fx: 'gutsCap', live: true }),
  Object.freeze({ id: 'ground', name: '自動ガッツ回復', max: 12, fx: 'gutsRound', live: true }),
  Object.freeze({ id: 'lround', name: '自動ライフ回復', max: 9, fx: 'lifeRound', live: true }),
]);
const BEAT_QUEST_INSC_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_INSCS.map((x) => [x.id, x])));
// レア度ごとの刻印の数(少〜多)と、強さの幅(上限に対する割合)
const BEAT_QUEST_INSC_RULE = Object.freeze({
  N: Object.freeze({ n: [0, 1], lo: 0.3, hi: 0.6 }), U: Object.freeze({ n: [1, 2], lo: 0.4, hi: 0.75 }),
  R: Object.freeze({ n: [2, 3], lo: 0.55, hi: 0.9 }), L: Object.freeze({ n: [3, 3], lo: 0.7, hi: 1 }),
});
const BEAT_QUEST_INSC_SLOTS = 3; // 1品の刻印の枠(限界突破で +1)
// 刻印を整える(知らない種類・壊れた数字・同じ種類の2つ目は落とす。数は枠まで)。古い装備(項目なし)は刻印なし
const beatQuestNormalizeInsc = (raw, lb = false) => {
  const out = [], seen = new Set();
  if (Array.isArray(raw)) for (const x of raw) {
    const d = x && BEAT_QUEST_INSC_BY_ID[x.id]; if (!d || seen.has(d.id) || !Number.isFinite(x.v) || x.v < 1) continue;
    seen.add(d.id); out.push({ id: d.id, v: Math.min(d.max, Math.floor(x.v)) });
    if (out.length >= BEAT_QUEST_INSC_SLOTS + (lb ? 1 : 0)) break;
  }
  return out;
};
// 落とし物・合成でできた物に刻印を付ける(レア度で数と強さが決まる)。rnd は 0〜1 を返す関数
const beatQuestRollInsc = (rarity, rnd = Math.random) => {
  const rule = BEAT_QUEST_INSC_RULE[rarity] || BEAT_QUEST_INSC_RULE.N;
  const n = rule.n[0] + Math.floor(rnd() * (rule.n[1] - rule.n[0] + 1)) % (rule.n[1] - rule.n[0] + 1);
  const pool = BEAT_QUEST_INSCS.filter((x) => x.live), out = [];
  for (let i = 0; i < n && pool.length; i++) {
    const d = pool.splice(Math.floor(rnd() * pool.length) % pool.length, 1)[0];
    out.push({ id: d.id, v: Math.max(1, Math.round(d.max * (rule.lo + rnd() * (rule.hi - rule.lo)))) });
  }
  return out;
};
// 鍛冶場の数字(強化・分解)。**数字はこの表だけから読む**(バランスの最終の数字が決まったら、ここだけ差し替える。いまは設計書 PLAN.md §A-3・§A-6 の値)
//   cost[n] … +n → +(n+1) のかけら。強化は必ず成功する(社長 r1226-950。前は +6 から失敗があった)
//   stepUp … 1段ごとに、数字の力(得の側)が伸びる割合 / salvage … 分解でもらえるかけら(レア度ごと)。強化に使ったかけらは戻らない
const BEAT_QUEST_FORGE = Object.freeze({
  plusMax: 10, stepUp: 0.08,
  cost: Object.freeze([2, 4, 6, 8, 10, 12, 14, 16, 18, 20]),
  salvage: Object.freeze({ N: 2, U: 4, R: 8, L: 15 }),
  // 進化(+10 の物を ★2・★3 へ。強化は +0 に戻り、鍛え直せる)。evolve[n] … ★(n+1) → ★(n+2) の費用。starUp … ★1つごとに数字の力が伸びる割合
  //   設計書は「進化の石 + かけら」とだけ決めている。石の数・かけらの数・starUp は仮の値(バランスの会話が決めたらここだけ直す)
  //   inscStarUp … ★1つごとに刻印が伸びる割合(設計書 §A-6「★ごとに刻印の上限 +10%」。土台の starUp は刻印に掛けない・窓口の答え 2026-12-12)
  starMax: 3, starUp: 0.3, inscStarUp: 0.1,
  evolve: Object.freeze([Object.freeze({ stone: 2, shard: 40 }), Object.freeze({ stone: 4, shard: 80 })]),
  // 合成: 同じレア度 fuseNeed 個 → 1つ上のレア度の物が1つ(部位は選べる)。伝説は合成で出ない(落とし物だけ)
  fuseNeed: 3, fuseUp: Object.freeze({ N: 'U', U: 'R' }),
  // 継承・作り直しのかけら = 分解のかけら × rerollMul(r1211-018 Q2: ふつう 6・レア 12・エピック 24・伝説 45)。継承は「渡す装備」のレア度で決まる
  rerollMul: 3,
});
// 素材(新しいキー): { shard: かけらの数 }。壊れていれば 0

// 防具の強化費用・成功率は専用武器と同じ。旧品・ダンジョンの上限はそのまま。
// 段が伸ばすのは体力・防御の土台だけ。攻撃・素早さ・狙われやすさ・割合・特殊効果は段/レアで増やさない。
const BEAT_QUEST_ARMOR_FIXED_GROWTH = Object.freeze({ plus: 0.02, star: 0.15, stepFallback: 0.08, rarity: Object.freeze({ N: 0, U: 0.03, R: 0.06, L: 0.09 }) });
// 強化の上限は、武器と同じ表(レア度と凸・39-beat-quest-weapon.jsx の BEAT_QUEST_LIMIT)。装備ランクの無い前の品は +10 のまま(限界突破もしない)
const beatQuestGearDupOf = (it) => (beatQuestArmorTierOf(it) && Number.isFinite(it.dup) ? Math.max(0, Math.min(BEAT_QUEST_LIMIT.max, Math.floor(it.dup))) : 0);
const beatQuestGearPlusMaxOf = (it) => (beatQuestArmorTierOf(it) ? beatQuestLimitTop(beatQuestArmorRarityOf(it), beatQuestGearDupOf(it)) : BEAT_QUEST_FORGE.plusMax);
// 袋と控えに書いてよい強化の数。前の版は、これを超える品が1つでもあると袋を全部読めなくなるので、**この式は変えない**。
//   これより上に育てた品の本当の数は、周回の記録の gearPlus に持つ(39-beat-quest-gear-craft.jsx の beatQuestGearLower・beatQuestGearLift)
const beatQuestGearPlusReadOf = (it) => (beatQuestArmorTierOf(it) ? 10 + 2 * (beatQuestArmorTierOf(it) - 1) + 20 : BEAT_QUEST_FORGE.plusMax);
const beatQuestGearForgeQuote = (it) => {
  const max = beatQuestGearPlusMaxOf(it), plus = it && Number.isFinite(it.plus) ? Math.max(0, Math.min(beatQuestArmorTierOf(it) ? BEAT_QUEST_LIMIT_READ : BEAT_QUEST_FORGE.plusMax, Math.floor(it.plus))) : 0;
  if (plus >= max) return { plus, max, cost: 0, rate: 0 };
  const cost = BEAT_QUEST_FORGE.cost[plus] || 2 * (plus + 1);
  return { plus, max, cost, rate: 1 }; // 強化は失敗しない(社長 r1226-950)
};
const beatQuestArmorProfileFor = (it) => {
  const tier = beatQuestArmorTierOf(it);
  return tier && typeof beatQuestArmorProfileOf === 'function' ? beatQuestArmorProfileOf(it.base, tier) : null;
};
const beatQuestArmorFlatOf = (it, grow = BEAT_QUEST_GEAR_GROW) => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base];
  if (!b) return {};
  const tier = beatQuestArmorTierOf(it), weekAtk = grow.week && b.weekAtk; // weekAtk … 前の元の数(元の数を上げた品だけ)
  if (!tier) return { ...b.flat, ...(weekAtk ? { atkFlat: weekAtk } : {}) };
  const profile = beatQuestArmorProfileFor(it);
  const G = BEAT_QUEST_ARMOR_FIXED_GROWTH, { plus } = beatQuestGearForgeQuote(it);
  const star = Number.isInteger(it.star) ? Math.max(1, Math.min(BEAT_QUEST_FORGE.starMax, it.star)) : 1;
  const mul = 1 + G.star * (star - 1) + G.rarity[beatQuestArmorRarityOf(it)], low = Math.min(10, plus), high = plus - low;
  const acc = !BEAT_QUEST_CHEST_BASES.includes(it.base), lift = acc ? 1 + grow.rank * (tier - 1) / tier : 1;
  const num = (k) => { const has = profile && profile.flat && Number.isFinite(profile.flat[k]); return weekAtk && k === 'atkFlat' ? Math.round(weekAtk * BEAT_QUEST_RANK_CURVE[tier - 1]) : has ? profile.flat[k] : (b.flat[k] || 0) * (1 + G.stepFallback * (tier - 1)); };
  const main = grow.week ? '' : ['atkFlat', 'hpFlat', 'defFlat'].reduce((x, k) => (num(k) > num(x) ? k : x), 'atkFlat'), least = (k) => (k === main ? 1 : 0);
  const out = { ...b.flat }, assist = profile && profile.assist ? BEAT_QUEST_RANK_ASSIST_MUL : 1;
  // 体力・防御は位で伸びる。攻撃は位の表に持つ系統(アクセ)だけ伸び、胸の6系統の攻撃は系統の個性のまま
  for (const k of ['hpFlat', 'defFlat', 'atkFlat']) {
    const has = profile && profile.flat && Number.isFinite(profile.flat[k]);
    if (!has && k === 'atkFlat') continue;
    const v = num(k) * lift * assist;
    if (grow.week) { if (v || has) out[k] = Math.round(num(k) * (1 + G.plus * plus + G.star * (star - 1) + G.rarity[beatQuestArmorRarityOf(it)]) * assist); continue; } // 前の式のまま(足す順と丸めの回数もそろえる。分けて足すと、1だけ違う品が出る)
    if (v || has) out[k] = Math.round(v * mul + Math.max(least(k), v * grow.flat) * low + Math.max(least(k), v * G.plus) * high);
  }
  if (profile && profile.flat && Number.isInteger(profile.flat.spdFlat)) out.spdFlat = beatQuestGearOrderOf(profile.flat, 'spdFlat');
  return out;
};

const BEAT_QUEST_MATS_KEY = 'mh_beat_quest_mats_v1';
const beatQuestMatNum = (v) => (Number.isFinite(v) ? Math.max(0, Math.min(9999999, Math.floor(v))) : 0);
// stone(進化の石)は足した項目。古い値に無ければ 0
//   soul(覚醒の魂)・keeper(番人の石)は 2026-12-12 に足した項目。古い値に無ければ 0
const beatQuestNormalizeMats = (raw) => ({ shard: beatQuestMatNum(raw && raw.shard), stone: beatQuestMatNum(raw && raw.stone), soul: beatQuestMatNum(raw && raw.soul), keeper: beatQuestMatNum(raw && raw.keeper) });
// ── 覚醒の素材の受け取り(2026-12-12 社長の選択: 魂は週3・石は週1・石は無限回廊) ──
// 覚醒の魂 … 遠征で今週のボスを倒すたび 1つ(週 soul まで)。番人の石 … 無限回廊で演奏した階が keeperDepth に届いた潜りで 1つ(週 keeper まで)
//   体験版の印 BEAT_QUEST_TRIAL のあいだは渡さない(公開の印を入れても、公開中の無限回廊は今のまま)。渡すのは装備を出した後だけ(公開の印 BEAT_QUEST_RELEASE が真で、体験版の印 BEAT_QUEST_TRIAL_NO_GEAR が偽)。見る印の端末・体験版では渡さない
const BEAT_QUEST_AWAKE_WEEKLY = Object.freeze({ soul: 3, keeper: 1, keeperDepth: 20 });
const beatQuestAwakeMatsOn = () => !(typeof BEAT_QUEST_TRIAL !== 'undefined' && BEAT_QUEST_TRIAL) && typeof BEAT_QUEST_RELEASE !== 'undefined' && BEAT_QUEST_RELEASE === true && !(typeof BEAT_QUEST_TRIAL_NO_GEAR !== 'undefined' && BEAT_QUEST_TRIAL_NO_GEAR);
// 週ごとに受け取った数(新しいキー): { v:1, week, soul, keeper }。週が替わったら 0 から。
//   値が無い時は「今週はまだ 0」。値はあるのに読めない(壊れている)時は「今週は受け取り済み」側に倒す(二重に受け取れないように)
const BEAT_QUEST_WEEKLY_KEY = 'mh_beat_quest_open_weekly_v2'; // 体験版の再開で全員1から(12/17・_v1 は消さず読まないだけ。BEAT_QUEST_FRESH_NOTE)
const beatQuestNormalizeWeekly = (raw, week) => {
  const fresh = { v: 1, week, soul: 0, keeper: 0 };
  if (raw === null || raw === undefined) return fresh;
  const okNum = (n) => Number.isFinite(n) && n >= 0;
  if (typeof raw !== 'object' || Array.isArray(raw) || typeof raw.week !== 'string' || !okNum(raw.soul) || !okNum(raw.keeper)) return { v: 1, week, soul: BEAT_QUEST_AWAKE_WEEKLY.soul, keeper: BEAT_QUEST_AWAKE_WEEKLY.keeper, broken: true };
  if (raw.week !== week) return fresh;
  return { v: 1, week, soul: Math.min(BEAT_QUEST_AWAKE_WEEKLY.soul, Math.floor(raw.soul)), keeper: Math.min(BEAT_QUEST_AWAKE_WEEKLY.keeper, Math.floor(raw.keeper)) };
};
// kind … 'soul' | 'keeper'。渡せたら { got: true, mats, weekly }。週の分を受け取り済みなら null(持ち物は変えない)。
//   壊れていた時は { got: false, weekly: 今週を受け取り済みにした値 } を返す(書き直しておけば、次の週は 0 から)
const beatQuestAwakeGrant = (mats, weeklyRaw, week, kind) => {
  const w = beatQuestNormalizeWeekly(weeklyRaw, week), cap = BEAT_QUEST_AWAKE_WEEKLY[kind];
  if (!cap) return null;
  if (w.broken) return { got: false, weekly: { v: 1, week, soul: w.soul, keeper: w.keeper } };
  if (w[kind] >= cap) return null;
  const m = beatQuestNormalizeMats(mats);
  return { got: true, mats: { ...m, [kind]: beatQuestMatNum(m[kind] + 1) }, weekly: { v: 1, week, soul: w.soul, keeper: w.keeper, [kind]: w[kind] + 1 } };
};
// 無限回廊の潜りの終わり(80-screen-rhythm-dungeon.jsx の last)が番人の石の条件に合うか。
//   週間ランキングに入る潜り(アシスト・見る印・週またぎでない)で、演奏した階(違う遊びは played・前の形は越えた階)が keeperDepth 以上
const beatQuestEndlessKeeperOk = (last) => {
  if (!last || last.course !== 'endless' || last.assisted || last.preview || last.crossed) return false;
  const depth = Number(last.v2 ? last.played : last.cleared);
  return Number.isFinite(depth) && depth >= BEAT_QUEST_AWAKE_WEEKLY.keeperDepth;
};
// 強化で伸びる数字(得の側だけ。引き換えの数字と、数字でない力は伸びない)
const BEAT_QUEST_PLUS_KEYS = Object.freeze(['atk', 'hp', 'guardUp', 'holdUp', 'flickUp', 'outerUp']);
const beatQuestPlusMul = (plus) => 1 + BEAT_QUEST_FORGE.stepUp * Math.max(0, Math.min(BEAT_QUEST_FORGE.plusMax, Math.floor(Number(plus) || 0)));
// 刻印は持ち物に書いた値をそのまま保持し、戦闘へ換算する時だけひかえめにする。
// 装備の比較表示にも同じ換算を使う。無効な刻印や効果未実装の刻印は 0 (%)。
const BEAT_QUEST_INSC_BATTLE_RATE = 1 / 6;
const beatQuestInscBattlePct = (insc, it = {}, grow = BEAT_QUEST_GEAR_GROW) => {
  const d = insc && BEAT_QUEST_INSC_BY_ID[insc.id];
  if (!d || !d.fx || !Number.isFinite(insc.v) || insc.v <= 0) return 0;
  const stars = Math.max(0, Math.min(BEAT_QUEST_FORGE.starMax - 1, (Number(it && it.star) || 1) - 1));
  const mul = beatQuestPlusMul(it && it.plus) * (1 + BEAT_QUEST_FORGE.inscStarUp * stars) * beatQuestGearRankMul(it, grow.insc) * (1 + grow.dup * beatQuestGearDupOf(it));
  return Math.round(Math.min(d.max, insc.v) * mul * BEAT_QUEST_INSC_BATTLE_RATE * 10) / 10;
};
// 1品の効き目(強化こみ)。grow … 伸びの表(今週のボスは BEAT_QUEST_GEAR_GROW_WEEK)
const beatQuestItemFx = (it, grow = BEAT_QUEST_GEAR_GROW) => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) return {};
  const mul = beatQuestGearBaseFxMul(it, grow), fx = beatQuestArmorFlatOf(it, grow);
  for (const [k, v] of Object.entries(b.fx)) fx[k] = BEAT_QUEST_PLUS_KEYS.includes(k) && v > 0 ? Math.round(v * mul * 1000) / 1000 : v;
  const profile = beatQuestArmorProfileFor(it);
  if (profile && profile.fx && Number.isFinite(profile.fx.hateBias)) fx.hateBias = beatQuestGearOrderOf(profile.fx, 'hateBias');
  // 刻印は換算してから土台の数字に足す(強化・進化は換算の中)。
  for (const x of Array.isArray(it.insc) ? it.insc : []) { const d = BEAT_QUEST_INSC_BY_ID[x.id]; if (d && d.fx) fx[d.fx] = Math.round(((fx[d.fx] || 0) + beatQuestInscBattlePct(x, it, grow) / 100) * 1000) / 1000; }
  return fx;
};
const beatQuestCanEnhance = (it) => { const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; return !!b && (beatQuestArmorTierOf(it) > 0 || BEAT_QUEST_PLUS_KEYS.some((k) => b.fx[k] > 0) || (Array.isArray(it.insc) && it.insc.some((x) => BEAT_QUEST_INSC_BY_ID[x.id] && BEAT_QUEST_INSC_BY_ID[x.id].fx))); };
// 1回鍛える。返すのは { gear, mats, result: 'ok' } か、できない時 null(上限・かけら不足・伸びる数字が無い)
const beatQuestEnhance = (gear, mats, uid) => {
  const it = gear.items.find((x) => x.uid === uid); if (!it || !beatQuestCanEnhance(it)) return null;
  const { plus, max, cost } = beatQuestGearForgeQuote(it);
  if (plus >= max || mats.shard < cost) return null;
  return { gear: { items: gear.items.map((x) => (x.uid === uid ? { ...x, plus: plus + 1 } : x)) }, mats: { ...mats, shard: mats.shard - cost }, result: 'ok' };
};
// 分解できる物(付けている物・鍵のある物はできない)と、もらえるかけら
const beatQuestSalvageGain = (it) => (it ? BEAT_QUEST_FORGE.salvage[it.rarity] || 0 : 0);
const beatQuestSalvage = (gear, loadout, mats, uids) => {
  const worn = new Set(Object.values(loadout || {}).flatMap((v) => Object.values(v))), want = new Set(uids);
  const gone = gear.items.filter((it) => want.has(it.uid) && !it.lock && !worn.has(it.uid)); if (!gone.length) return null;
  const goneSet = new Set(gone.map((it) => it.uid)), gained = gone.reduce((a, it) => a + beatQuestSalvageGain(it), 0);
  return { gear: { items: gear.items.filter((it) => !goneSet.has(it.uid)) }, mats: beatQuestNormalizeMats({ ...mats, shard: mats.shard + gained }), gained, count: gone.length };
};
// 進化・限界突破・合成(r1211-038)。どれも「できない時は null」を返し、持ち物を勝手に減らさない
// 旧品は名前と表示だけ該当する装備ランクに合わせ、能力と保存は変えない。
const beatQuestGearRankOf = (it) => {
  if (!it || it.from === 'dungeon' || !Object.hasOwn(BEAT_QUEST_ARMOR_SERIES, it.base)) return 0;
  return beatQuestArmorTierOf(it) || BEAT_QUEST_GEAR_BASE_RANK[it.base] || 1;
};
// 絵の位。装備ランクの付いた品はその位。付いていない前の品は、レア度に合わせる(伝説なのにいちばん地味な絵、にしない・r1226-295)。名前(beatQuestItemName)もこの位。数字・右下のローマ数字は beatQuestGearRankOf のまま
const beatQuestGearArtRankOf = (it) => { const r = beatQuestGearRankOf(it); return !r || beatQuestArmorTierOf(it) ? r : Math.max(r, ['N', 'U', 'R', 'L'].indexOf((BEAT_QUEST_GEAR_BY_ID[it.base] || {}).rarity) + 1); };
const beatQuestItemName = (it) => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) return '';
  const rank = beatQuestGearArtRankOf(it), profile = rank ? beatQuestArmorProfileOf(it.base, rank) : null; // 名前は絵と同じ位(前の品は、レア度に当たる所・r1226-310)
  return `${it.star === 3 ? '極・' : it.star === 2 ? '真・' : ''}${(profile && profile.name) || b.name}`;
};
// 進化: 上限まで鍛え、伸びる数字を持つ物だけ。段つき防具は武器と同じく強化を引き継ぐ。旧品の進化は従来どおり +0。
const beatQuestEvolveCost = (it) => (it ? BEAT_QUEST_FORGE.evolve[(it.star || 1) - 1] || null : null);
const beatQuestEvolve = (gear, mats, uid) => {
  const it = gear.items.find((x) => x.uid === uid), cost = beatQuestEvolveCost(it);
  if (!it || !cost || !beatQuestCanEnhance(it) || (it.plus || 0) < beatQuestGearPlusMaxOf(it) || mats.stone < cost.stone || mats.shard < cost.shard) return null;
  const items = gear.items.map((x) => {
    if (x.uid !== uid) return x;
    const { plus: _plus, ...rest } = x;
    return { ...(beatQuestArmorTierOf(x) ? x : rest), star: (x.star || 1) + 1 };
  });
  return { gear: { items }, mats: { ...mats, stone: mats.stone - cost.stone, shard: mats.shard - cost.shard } };
};
// 限界突破: 同じ土台をもう1つ重ねる(1回まで)。重ねる物は、付けていない・鍵なしの同じ土台から、いちばん育てていない物を選ぶ
const beatQuestLimitFodder = (gear, loadout, uid) => {
  const it = gear.items.find((x) => x.uid === uid); if (!it || it.lb) return null;
  const worn = new Set(Object.values(loadout || {}).flatMap((v) => Object.values(v)));
  // 見た目が同じ土台でも、新旧や段・レア度が違う品を誤って素材にしない。
  const same = (x) => x.base === it.base && beatQuestArmorTierOf(x) === beatQuestArmorTierOf(it) && x.rarity === it.rarity;
  const pool = gear.items.filter((x) => x.uid !== uid && same(x) && !x.lock && !worn.has(x.uid) && !x.lb);
  pool.sort((a, c) => ((a.star || 1) - (c.star || 1)) || ((a.plus || 0) - (c.plus || 0)));
  return pool[0] || null;
};
const beatQuestLimitBreak = (gear, loadout, uid) => {
  const f = beatQuestLimitFodder(gear, loadout, uid); if (!f) return null;
  return { gear: { items: gear.items.filter((x) => x.uid !== f.uid).map((x) => (x.uid === uid ? { ...x, lb: true } : x)) }, used: f.uid };
};
// 合成でできる部位(その1つ上のレア度の土台がある部位だけ)
const beatQuestFuseSlots = (rarity) => { const up = BEAT_QUEST_FORGE.fuseUp[rarity]; return up ? BEAT_QUEST_GEAR_SLOTS.filter((s) => BEAT_QUEST_GEAR_BASES.some((b) => b.rarity === up && b.slot === s.id)).map((s) => s.id) : []; };
// 合成: 同じレア度の物 fuseNeed 個(付けていない・鍵なし)→ 1つ上のレア度・選んだ部位の物が1つ。newUid … できた物の uid
const beatQuestFuse = (gear, loadout, uids, slot, newUid, rnd = Math.random) => {
  const worn = new Set(Object.values(loadout || {}).flatMap((v) => Object.values(v)));
  const ids = [...new Set(uids)], src = ids.map((u) => gear.items.find((x) => x.uid === u));
  // 新しい段は合成の生成表にまだない。旧品になる事故を避けるため段つきの品は素材候補に入れない。
  if (ids.length !== BEAT_QUEST_FORGE.fuseNeed || src.some((x) => !x || x.lock || worn.has(x.uid) || beatQuestArmorTierOf(x)) || !src.every((x) => x.rarity === src[0].rarity)) return null;
  const up = BEAT_QUEST_FORGE.fuseUp[src[0].rarity], pool = BEAT_QUEST_GEAR_BASES.filter((b) => b.rarity === up && b.slot === slot);
  if (!up || !pool.length || typeof newUid !== 'string' || !BEAT_QUEST_UID_RE.test(newUid) || gear.items.some((x) => x.uid === newUid)) return null;
  const base = pool[Math.floor(rnd() * pool.length) % pool.length], gone = new Set(ids);
  return { gear: { items: [...gear.items.filter((x) => !gone.has(x.uid)), { uid: newUid, base: base.id, rarity: base.rarity, insc: beatQuestRollInsc(base.rarity, rnd) }] }, base: base.id, uid: newUid };
};
// 継承・作り直し(刻印)。どちらも「できない時は null」を返す
const beatQuestInscSlots = (it) => BEAT_QUEST_INSC_SLOTS + (it && it.lb ? 1 : 0);
const beatQuestRerollCost = (it) => (it ? (BEAT_QUEST_FORGE.salvage[it.rarity] || 0) * BEAT_QUEST_FORGE.rerollMul : 0);
// 継承で渡せる装備(刻印を持つ・付けていない・鍵なし・受ける装備でない)
const beatQuestInheritDonors = (gear, loadout, toUid) => {
  const worn = new Set(Object.values(loadout || {}).flatMap((v) => Object.values(v)));
  return gear.items.filter((x) => x.uid !== toUid && !x.lock && !worn.has(x.uid) && Array.isArray(x.insc) && x.insc.length);
};
// 継承: 渡す装備の刻印1つを、受ける装備の空き枠へ移す(強さはそのまま・渡す装備は消える)。同じ種類をもう持っている・空き枠が無い時はできない
const beatQuestInherit = (gear, loadout, mats, fromUid, inscId, toUid) => {
  const to = gear.items.find((x) => x.uid === toUid), from = beatQuestInheritDonors(gear, loadout, toUid).find((x) => x.uid === fromUid);
  const x = from && from.insc.find((y) => y.id === inscId), have = (to && to.insc) || [];
  if (!to || !x || have.some((y) => y.id === inscId) || have.length >= beatQuestInscSlots(to)) return null;
  const cost = beatQuestRerollCost(from); if (mats.shard < cost) return null;
  return { gear: { items: gear.items.filter((y) => y.uid !== fromUid).map((y) => (y.uid === toUid ? { ...y, insc: [...have, { id: x.id, v: x.v }] } : y)) }, mats: { ...mats, shard: mats.shard - cost } };
};
// 作り直し: 刻印1つを振り直す(ほかは残る・今持っていない種類から選ぶ・強さはその装備のレア度の幅)。rnd は 0〜1 を返す関数
const beatQuestReroll = (gear, mats, uid, inscId, rnd = Math.random) => {
  const it = gear.items.find((x) => x.uid === uid), have = (it && it.insc) || [], at = have.findIndex((y) => y.id === inscId);
  const cost = beatQuestRerollCost(it); if (!it || at < 0 || mats.shard < cost) return null;
  const pool = BEAT_QUEST_INSCS.filter((d) => d.live && !have.some((y) => y.id === d.id)); if (!pool.length) return null;
  const d = pool[Math.floor(rnd() * pool.length) % pool.length], rule = BEAT_QUEST_INSC_RULE[it.rarity] || BEAT_QUEST_INSC_RULE.N;
  const next = { id: d.id, v: Math.max(1, Math.round(d.max * (rule.lo + rnd() * (rule.hi - rule.lo)))) };
  return { gear: { items: gear.items.map((y) => (y.uid === uid ? { ...y, insc: have.map((z, i) => (i === at ? next : z)) } : y)) }, mats: { ...mats, shard: mats.shard - cost }, made: next };
};
const BEAT_QUEST_UID_RE = /^[\w-]{1,40}$/;
// 持ち物を整える(知らない元・壊れた値は落とす・数の上限)
// この版の知らない刻印は、inscKeep に分けて持ったまま書き戻す(新しい版と古い版の窓を両方開いた時に、消さない)。知っている版で読むと、空いている枠へ戻る
const beatQuestInscKeep = (it, insc) => {
  const ids = new Set(insc.map((x) => x.id)), seen = new Set();
  return [...(Array.isArray(it.insc) ? it.insc.filter((x) => x && !Object.hasOwn(BEAT_QUEST_INSC_BY_ID, x.id)) : []), ...(Array.isArray(it.inscKeep) ? it.inscKeep : [])]
    .filter((x) => x && typeof x === 'object' && typeof x.id === 'string' && /^[\w-]{1,24}$/.test(x.id) && Number.isFinite(x.v) && !ids.has(x.id) && !seen.has(x.id) && seen.add(x.id)).slice(0, 8);
};
const beatQuestNormalizeGear = (raw) => {
  const list = raw && Array.isArray(raw.items) ? raw.items : [];
  const seen = new Set(); const items = [];
  for (const it of list) {
    if (!it || typeof it !== 'object' || typeof it.uid !== 'string' || !BEAT_QUEST_UID_RE.test(it.uid) || seen.has(it.uid)) continue;
    const b = BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) continue;
    const { plus } = beatQuestGearForgeQuote(it), armorTier = beatQuestArmorTierOf(it);
    const insc = beatQuestNormalizeInsc([...(Array.isArray(it.insc) ? it.insc : []), ...(Array.isArray(it.inscKeep) ? it.inscKeep : [])], it.lb === true), keep = beatQuestInscKeep(it, insc);
    const star = Number.isFinite(it.star) ? Math.max(1, Math.min(BEAT_QUEST_FORGE.starMax, Math.floor(it.star))) : 1;
    seen.add(it.uid); items.push({ uid: it.uid, base: b.id, rarity: beatQuestArmorRarityOf(it), ...(armorTier ? { armorTier } : {}), ...(it.lock === true ? { lock: true } : {}), ...(plus ? { plus } : {}), ...(star > 1 ? { star } : {}), ...(it.lb === true ? { lb: true } : {}), ...(insc.length ? { insc } : {}), ...(keep.length ? { inscKeep: keep } : {}) });
    if (items.length >= BEAT_QUEST_GEAR_READ_MAX) break;
  }
  return { items };
};
// 付け方を整える(持っていない物は外す・同じ物を2体に付けない)。枠の違う物は、その物の枠が空いていればそこへ寄せる(楽器の枠を足す前の値を読むため)
const beatQuestNormalizeLoadout = (raw, gear) => {
  const byUid = new Map((gear && gear.items ? gear.items : []).map((it) => [it.uid, it]));
  const used = new Set(); const out = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw)) {
    const keyOk = typeof beatQuestKeyOk === 'function' ? beatQuestKeyOk(k) : typeof k === 'string';
    if (!keyOk || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_QUEST_GEAR_SLOTS) { const it = byUid.get(v[s.id]); if (it && !used.has(it.uid) && BEAT_QUEST_GEAR_BY_ID[it.base].slot === s.id) { slots[s.id] = it.uid; used.add(it.uid); } }
    for (const s of BEAT_QUEST_GEAR_SLOTS) { const it = byUid.get(v[s.id]); const to = it && BEAT_QUEST_GEAR_BY_ID[it.base].slot; if (it && !used.has(it.uid) && to !== s.id && !slots[to]) { slots[to] = it.uid; used.add(it.uid); } }
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
// ── セット(同じ組の違う土台を同じ子に2つ・3つ付けると効く・設計書 §A-5)。章を足すたびに1組足す ──
//   two・three … 付けた数で足す効き目(3つなら two も残る)。tapUp … タップの成績 +% / chain … 3回続けて成績 chainAt 以上なら次の技の足し算 +chainUp(使うと 0 から)
const BEAT_QUEST_SET_CHAIN = Object.freeze({ at: 0.9, need: 3, up: 0.15 });
const BEAT_QUEST_SETS = Object.freeze([
  Object.freeze({ id: 'perc', name: '打楽器の組', bases: Object.freeze(['drum_stick', 'stone_pendant', 'metronome']), two: Object.freeze({ tapUp: 0.05 }), three: Object.freeze({ chain: 1 }), twoText: 'タップの成績 +5%', threeText: `${BEAT_QUEST_SET_CHAIN.need}回続けて成績${beatQuestGearPct(BEAT_QUEST_SET_CHAIN.at)}%以上で次の技のダメージ +${beatQuestGearPct(BEAT_QUEST_SET_CHAIN.up)}%`, twoShort: 'タップ +5%', threeShort: `連続で +${beatQuestGearPct(BEAT_QUEST_SET_CHAIN.up)}%` }),
]);
const BEAT_QUEST_SET_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_SETS.map((x) => [x.id, x])));
// 隊員1体が付けている組と数(違う土台だけ数える): [{ id, name, n, max }]
const beatQuestSetsOn = (loadout, gear, memberKey) => {
  const slots = (loadout && loadout[memberKey]) || {};
  const byUid = new Map((gear && gear.items ? gear.items : []).map((it) => [it.uid, it]));
  const got = {};
  for (const sl of BEAT_QUEST_GEAR_SLOTS) { const it = byUid.get(slots[sl.id]); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (b && b.set && BEAT_QUEST_SET_BY_ID[b.set]) (got[b.set] = got[b.set] || new Set()).add(b.id); }
  return BEAT_QUEST_SETS.filter((x) => got[x.id]).map((x) => ({ id: x.id, name: x.name, n: got[x.id].size, max: x.bases.length }));
};
// 効き目のうち、重ねると足す物(ほかは付けた物の値)。共通の5枠(39-beat-gear-common.jsx の beatGearCommonFx)も同じ決まりで数える
const BEAT_QUEST_FX_SUM_KEYS = Object.freeze(['atk', 'hp', 'atkFlat', 'hpFlat', 'defFlat', 'spdFlat', 'hateBias', 'drop', 'foeHurt', 'guardUp', 'holdUp', 'flickUp', 'outerUp', 'marvUp', 'fullUp', 'greatUp', 'tapUp', 'gutsStart', 'gutsCap', 'gutsRound', 'lifeRound']);
// 隊員1体が付けている装備の効き目をまとめる(数は足し、ほかは付けた物の値)。セットの効き目もここで足す
const beatQuestGearFx = (loadout, gear, memberKey, grow = BEAT_QUEST_GEAR_GROW) => {
  const slots = (loadout && loadout[memberKey]) || {};
  const byUid = new Map((gear && gear.items ? gear.items : []).map((it) => [it.uid, it]));
  const fx = {};
  const add = (k, v) => { fx[k] = BEAT_QUEST_FX_SUM_KEYS.includes(k) ? (fx[k] || 0) + v : v; };
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const it = byUid.get(slots[s.id]); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) continue;
    for (const [k, v] of Object.entries(beatQuestItemFx(it, grow))) add(k, v);
  }
  for (const on of beatQuestSetsOn(loadout, gear, memberKey)) {
    const d = BEAT_QUEST_SET_BY_ID[on.id];
    if (on.n >= 2) for (const [k, v] of Object.entries(d.two)) add(k, v);
    if (on.n >= 3) for (const [k, v] of Object.entries(d.three)) add(k, v);
  }
  return fx;
};
// 装備の強さの目安(おすすめで付ける・並べ替えの「強さ」)。レア度が上の物を先に、同じなら数字の大きい物
const BEAT_QUEST_RARITY_RANK = Object.freeze({ N: 0, U: 1, R: 2, L: 3 });
const beatQuestGearScore = (base) => (base ? (BEAT_QUEST_RARITY_RANK[base.rarity] || 0) * 100 + Math.round(((base.fx.atk || 0) + (base.fx.hp || 0) * 0.5 + (base.fx.guardUp || 0) * 0.5) * 100) : -1);
// 1品の強さの目安(強化・進化・刻印こみ)。並べ替えの「強さ」と「おすすめで付ける」は、この1つの物差しで比べる
//   レア度が上の物を先に、同じなら効き目の数字(攻撃 + 体力と守りと MARVELOUS は半分 + 長押し・フリック・外側レーン・フルコンボは4分の1)の大きい物
const beatQuestItemPowerScore = (it) => {
  const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) return -1;
  const fx = beatQuestItemFx(it), n = (k) => (Number.isFinite(fx[k]) ? fx[k] : 0);
  // 固定値は基準の攻撃500・体力650・防御225に対する割合で比べる(体力と防御は今までと同じ半分の重み)。
  const flatScore = n('atkFlat') / 500 + n('hpFlat') / 1300 + n('defFlat') / 450;
  return Math.round((flatScore + n('atk') + (n('hp') + n('guardUp') + n('marvUp')) * 0.5 + (n('holdUp') + n('flickUp') + n('outerUp') + n('fullUp') + n('greatUp')) * 0.25) * 1000) / 10;
};
const beatQuestItemScore = (it) => (it && BEAT_QUEST_GEAR_BY_ID[it.base] ? (BEAT_QUEST_RARITY_RANK[beatQuestArmorRarityOf(it)] || 0) * 1000 + beatQuestItemPowerScore(it) : -1);
// おすすめで付ける: 空いている枠・今より良い物がある枠に、ほかのモンスターが付けていない物から、総合力がいちばん伸びる1つを入れる(戦利品の「おすすめ」と同じ・r1226-402)。
//   癒しの品も候補に入れる。総合力が同じ時は1品の強さの目安で決め、良い物が無い枠では今付けている物を外さない。返すのは新しい付け方
//   force … その付け方({ loadout } など)でのその1体の総合力を返す物(80-screen の beatQuestAutoForce)。渡さない時・出せない時は、1品の強さの目安だけで比べる
const beatQuestAutoBetter = (a, b) => !b || (a.v !== b.v ? a.v > b.v : a.s > b.s);
const beatQuestAutoEquip = (loadout, gear, memberKey, force = null) => {
  const items = gear && Array.isArray(gear.items) ? gear.items : [];
  const scoreOf = beatQuestItemScore;
  const byUid = new Map(items.map((it) => [it.uid, it]));
  const others = new Set(Object.entries(loadout || {}).filter(([k]) => k !== memberKey).flatMap(([, v]) => Object.values(v)));
  const mine = { ...((loadout && loadout[memberKey]) || {}) }, rate = (it, slot) => ({ it, v: (force && force({ loadout: { ...(loadout || {}), [memberKey]: { ...mine, [slot]: it.uid } } })) || 0, s: scoreOf(it) });
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const cur = byUid.get(mine[s.id]); let best = cur ? rate(cur, s.id) : null;
    for (const it of items) { const b = BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b || b.slot !== s.id || it === cur || others.has(it.uid)) continue; const x = rate(it, s.id); if (beatQuestAutoBetter(x, best)) best = x; }
    if (best) mine[s.id] = best.it.uid; else delete mine[s.id];
  }
  return beatQuestNormalizeLoadout({ ...(loadout || {}), [memberKey]: mine }, gear);
};
// 装備で成績の数え方を変える(味方の番)。notes … 演奏の結果のノーツごとの判定 [{ lane, type, j }]。成績は 0〜1.5
//   habit … 技の型。精密は beatQuestPerfOf と同じ重み(GREAT 0.85・GOOD 0.55)で数え直す(装備を付けると精密の得が消えていたのを直した)
const beatQuestGearPerf = (perf, fx, notes, habit) => {
  if (!fx || !Array.isArray(notes) || !notes.length || !(fx.outer || fx.hold || fx.flick || fx.holdUp || fx.flickUp || fx.outerUp || fx.greatUp || fx.tapUp)) return perf;
  const W = habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  // 刻印 GREAT 救い: GREAT の重みを EXCELLENT へ p だけ寄せる(W_G + p×(W_EX − W_G)。p は 1 まで)。ほかの倍率の前に数える
  const gp = Number.isFinite(fx.greatUp) ? Math.max(0, Math.min(1, fx.greatUp)) : 0;
  const face = BEAT_QUEST_GEAR_NOTE_FACE;
  let sum = 0;
  for (const n of notes) {
    let v = n.j === 'GREAT' && gp > 0 ? W.GREAT + gp * (W.EXCELLENT - W.GREAT) : (W[n.j] || 0);
    if (fx.outer) v *= n.lane === 0 || n.lane === 5 ? face.outer : n.lane === 2 || n.lane === 3 ? face.inner : 1;
    if (fx.hold) v *= n.type === 'HOLD' ? face.hold : n.type === 'TAP' ? face.holdTap : 1;
    if (fx.flick) v *= n.type === 'FLICK' ? face.flick : face.flickOther;
    // 刻印: その種類のノーツ・外側のレーンの成績に足す(引き換えなし)
    if (fx.holdUp && n.type === 'HOLD') v *= 1 + fx.holdUp;
    if (fx.flickUp && n.type === 'FLICK') v *= 1 + fx.flickUp;
    if (fx.outerUp && (n.lane === 0 || n.lane === 5)) v *= 1 + fx.outerUp;
    if (fx.tapUp && n.type === 'TAP') v *= 1 + fx.tapUp; // セット(打楽器の組 2品)
    sum += v;
  }
  // base … 装備で数え直す前の素の成績(賭けの指輪の条件はこちらで見る・設計書 §B「95% を狙える技を選ぶ(腕前が出る)」)
  return { ...perf, rate: Math.max(0, Math.min(1.5, sum / notes.length)), base: perf && Number.isFinite(perf.rate) ? perf.rate : 0 };
};
// 落とし物の候補(3つ・呪いの仮面で増える)。勝ったら・ミミックならレア以上が出やすい。rnd は 0〜1 を返す関数
// tier … 段(難しいほどレア以上・伝説が出やすい・BEAT_QUEST_TIER_POWER)
const beatQuestDropChoices = ({ won = true, mimic = false, extra = 0, tier = 2 } = {}, rnd = Math.random) => {
  const n = 3 + Math.max(0, Math.min(2, Math.floor(Number(extra) || 0)));
  const T = beatQuestTierOf(tier);
  const boost = (mimic ? 3 : won ? 1.8 : 1) * BEAT_QUEST_TIER_POWER.rare[T];
  const weights = BEAT_QUEST_RARITIES.map((r) => (r.id === 'N' ? r.weight : r.weight * boost * (r.id === 'L' ? BEAT_QUEST_TIER_POWER.legend[T] : 1)));
  const total = weights.reduce((a, b) => a + b, 0);
  const out = [];
  for (let i = 0; i < n; i++) {
    let x = rnd() * total, rid = 'N';
    for (let k = 0; k < weights.length; k++) { if (x < weights[k]) { rid = BEAT_QUEST_RARITIES[k].id; break; } x -= weights[k]; }
    const pool = BEAT_QUEST_GEAR_BASES.filter((b) => b.rarity === rid && !out.includes(b.id));
    const pick = pool.length ? pool[Math.floor(rnd() * pool.length) % pool.length] : BEAT_QUEST_GEAR_BASES.find((b) => !out.includes(b.id));
    if (pick) out.push(pick.id);
  }
  return out;
};

