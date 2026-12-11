// ==================== ビートクエストのターン制の戦い(T1・2026-12-11)の計算 ====================
// 台帳 r1211-023・r1211-026。案: docs/progress/beat-quest-turn-2026-12-11/PLAN.md
// ・技ごと・敵の技ごとに、約6秒の短い譜面を「新しく作る」(r1211-026 Q1)。曲から切り出さない。
//   作り手(beatQuestTechChart)は、技の id・型(habit)・威力・rank・段から、いつも同じ譜面を作る(同じ技は同じ譜面・覚えて上手くなれる)。
//   譜面は今週のボスの曲の拍に合わせて置く(音はその曲の、技ごとに決まった区間)
// ・ターン順は素早さ順・敵も含めて(Q3)。番が来た子の技(4つまで・Q6)を選ぶ
// ・成績 = 判定の重みの平均。味方: ダメージ = 攻撃 × 威力 × (0.5 + 成績)。敵: 傷 = 威力 × (1 − 成績)。全体の技と1体の技がある(Q5)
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
  //   モンヒロバトルの戦いの曲(モンヒロビートの曲ではないので BGM の id で鳴らす)。拍は tools/mode/rhythm-audio-tempo-v3.js で測った値
  bq_pro2: Object.freeze({ bpm: 173.86, zeroMs: 1230, endMs: 163000, bgm: 'original_pro_battle_02', name: 'プロ戦闘BGM 2' }),
  bq_battle: Object.freeze({ bpm: 152.99, zeroMs: 625, endMs: 58000, bgm: 'original_battle', name: 'バトルテーマ' }),
});
// 敵の種族 → 手下戦の曲(同じ敵はいつも同じ曲)。表に無い種族は種族の名前から決まった1曲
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
const BEAT_QUEST_TURN_LEN_MS = 6000; // 1つの技の譜面の長さの目安(Q2)
const BEAT_QUEST_TURN_LEAD_BEATS = 2; // 区間の頭から最初のノーツまでの助走(拍)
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
  ]),
});
const beatQuestTechsOf = (sp) => { const list = beatQuestTechTable()[sp]; return [...(Array.isArray(list) ? list : []), ...(BEAT_QUEST_MUSIC_TECHS[sp] || [])]; };
// 技表にも味方モンスターの表にもいない子(ジャック)の名前と絵。ジャックは敵の絵しか無いので、その絵を使う(描き方がほかの立ち絵とそろわない・報告済み)
const BEAT_QUEST_EXTRA_MONS = Object.freeze({
  Jack: Object.freeze({ id: 'Jack', name: 'ジャック', imgUrl: 'images/enemies/jack.png', faceIconUrl: 'images/raid/jack-icon.png', baseGuts: 130 }),
});
const beatQuestMonOf = (sp) => (typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[sp]) || BEAT_QUEST_EXTRA_MONS[sp] || null;
// レベルで覚える技(rank 1 は初めから・2 は Lv.5・3 は Lv.12・4 は Lv.22・5 は Lv.35)
const BEAT_QUEST_RANK_LV = Object.freeze({ 1: 1, 2: 5, 3: 12, 4: 22, 5: 35 });
const beatQuestLearnedTechs = (sp, lv) => beatQuestTechsOf(sp).filter((t) => (Number(lv) || 1) >= (BEAT_QUEST_RANK_LV[t.rank] || 99));
// 付ける4つ(段1は自動: 覚えた中から威力の大きい順に、型がかぶらないように)
const beatQuestAutoTechs = (sp, lv) => {
  const list = [...beatQuestLearnedTechs(sp, lv)].sort((a, b) => b.power - a.power);
  const out = []; const habits = new Set();
  for (const t of list) { if (out.length >= BEAT_QUEST_TECH_MAX) break; if (!habits.has(t.habit)) { out.push(t); habits.add(t.habit); } }
  for (const t of list) { if (out.length >= BEAT_QUEST_TECH_MAX) break; if (!out.includes(t)) out.push(t); }
  return out;
};
// 付けた技(②)。保存した4つのうち、いま覚えている物だけ。1つも無ければ自動で選ぶ
const beatQuestLoadout = (sp, lv, saved) => {
  const learned = beatQuestLearnedTechs(sp, lv);
  const picked = Array.isArray(saved) ? saved.map((id) => learned.find((t) => t.id === id)).filter(Boolean).slice(0, BEAT_QUEST_TECH_MAX) : [];
  return picked.length ? picked : beatQuestAutoTechs(sp, lv);
};
// ── ガッツ(②)。戦いの始めは満タン。技を使うと技表の guts だけ減り、ラウンドが回ると戻る。省エネは半分で済む ──
const BEAT_QUEST_GUTS_MAX = 100;
const BEAT_QUEST_GUTS_REGEN = 20; // ラウンドごとに戻る量
const BEAT_QUEST_GUTS_REST = 45; // 「ためる」で余分に戻る量
const BEAT_QUEST_REST_ID = '__rest';
// 使うガッツ = 技表の guts × 1.5(省エネは半分)。大技(guts 40 以上)は続けて撃てない
const beatQuestTechCost = (t) => { const g = Math.max(8, Math.round((Number(t && t.guts) || 20) * 1.5)); return t && t.habit === 'eco' ? Math.round(g / 2) : g; };
// 譜面の重さ(★1〜3)。威力と rank から
const beatQuestTechStars = (t) => Math.max(1, Math.min(3, Math.round(((Number(t.power) || 10) / 15 + (Number(t.rank) || 1) / 2) / 1.4)));
// 型の呼び名
const BEAT_QUEST_HABIT_NAME = Object.freeze({ sure: '精密', crit: '会心', heavy: '重撃', drain: '削り', eco: '省エネ' });
// 敵の技の当たり方(Q5): 遠い間合い・かしこさ技は全体に少しずつ / 近い・ちから技は1体に大きく
const beatQuestTechTarget = (t) => (t && (t.kind === 'wise' || (Array.isArray(t.dist) && t.dist.includes(3))) ? 'all' : 'one');

// ── 決まった乱数(同じ種からはいつも同じ並び) ──
const beatQuestHash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const beatQuestRng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// 技の区間(曲のどこを鳴らすか)。2小節の頭から。同じ技はいつも同じ区間
const beatQuestTechSection = (tech, songId) => {
  const g = BEAT_QUEST_SONG_GRID[songId]; if (!g) return null;
  const beatMs = 60000 / g.bpm, barMs = beatMs * 4;
  const firstBar = Math.ceil((8000 - g.zeroMs) / barMs), lastBar = Math.floor((g.endMs - BEAT_QUEST_TURN_LEN_MS - 2000 - g.zeroMs) / barMs);
  const count = Math.max(1, Math.floor((lastBar - firstBar) / 2));
  const k = beatQuestHash(`${tech.id}|${songId}`) % count;
  const startMs = g.zeroMs + (firstBar + k * 2) * barMs;
  const bars = Math.max(2, Math.round(BEAT_QUEST_TURN_LEN_MS / barMs));
  return { startMs, endMs: startMs + bars * barMs, beatMs, bars };
};

// ── 技の短い譜面の作り手(型ごとの形) ──
// tier … 段(1 やさしい〜3 むずかしい)。foe … 敵の技(左右の手で受ける形を多めに)
// 守る決まり: 同じ時刻は2つまで・同時の2つは左右に分ける・長押しの間はその側に置かない・最後のノーツは区間の終わりの1拍前まで
// 技の短い譜面を作る(r1211-037 社長「技の譜面はもっと全体的にむずく」「変な動きするとボス曲みたいのいれたり」で作り直し)。
// 同じ技・同じ曲・同じ段なら、いつも同じ譜面(覚えて上手くなれる)。通常の演奏の同じ段の譜面より明らかに難しく、段1でも気を抜くと崩れる程度。
// 刻み(4拍の中): 段1 = 4分・4分・8分・8分 / 段2 = 8分 / 段3 = 8分・8分・8分・16分。同時押しと空中は段が上がるほど多い。型ごとの形:
//   省エネ = 左右の手を持ち替えながらレーンを大きく跳ぶ連打 / 精密 = 隣り合う2レーンのトリル+拍の頭の同時押し
//   会心 = 3連符の山+空中のタップ+締めのフリック / 重撃 = 長押しの間に反対の手が刻む+同時押し / 削り = 片手のスライド+反対の手の刻み
// 手の決まり(rhythm-chart-hand-rules-check と同じ考え): 同時は2つまで・同時は左右に分ける・同じ側の押し始めは 90ms 以上・
//   同じ側の地上⇔空中は 150ms 以上・押さえている(長押し・スライドの)間はその側に置かない
// 変な動き(ボス曲の流れ方の演出 rhythmScrollFxChart): 型と技の強さで、止まる→一気に来る・行って戻る・遅く→速く・速さの段差を付ける。強い技・敵の大技ほど激しい
const BEAT_QUEST_HAND_GAP = 90, BEAT_QUEST_SKY_GAP = 150;
const beatQuestTechHeat = (tech, tier, foe) => Math.max(1, Math.min(3, tier)) + (beatQuestTechStars(tech) - 1) * 0.5 + (foe && (Number(tech.rank) || 1) >= 3 ? 0.5 : 0);
const beatQuestTechFx = (tech, sec, heat, foe, rnd) => {
  const b = sec.beatMs, mid = sec.startMs + (BEAT_QUEST_TURN_LEAD_BEATS + 4) * b, late = sec.startMs + (BEAT_QUEST_TURN_LEAD_BEATS + 8) * b;
  if (heat < 1.8 && !foe) return [];
  const k = Math.min(1, (heat - 1) / 3); const r = (x) => Math.round(x);
  const habit = tech.habit; const fx = [];
  if (foe && heat >= 3) { fx.push({ at: r(mid), kind: 'stop', len: r(b), hold: true }); fx.push({ at: r(mid + b), kind: 'rush', len: r(b * 0.6), peak: 0.3 }); fx.push({ at: r(late), kind: 'back', len: r(b * 2), amount: 0.18 + 0.1 * k }); return fx; }
  if (habit === 'crit') { fx.push({ at: r(mid), kind: 'stop', len: r(b * (0.6 + 0.4 * k)), hold: true }); fx.push({ at: r(mid + b * (0.6 + 0.4 * k)), kind: 'rush', len: r(b * 0.55), peak: 0.3 }); }
  else if (habit === 'heavy') fx.push({ at: r(mid), kind: 'back', len: r(b * 2), amount: 0.14 + 0.12 * k });
  else if (habit === 'drain') { fx.push({ at: r(mid), kind: 'ease', from: 1, to: 0.55, len: r(b) }); fx.push({ at: r(mid + b), kind: 'ease', from: 0.55, to: 1.35 + 0.35 * k, len: r(b), hold: true }); fx.push({ at: r(mid + b * 3), kind: 'speed', to: 1 }); }
  else if (habit === 'sure') { fx.push({ at: r(mid), kind: 'speed', to: 1.3 + 0.4 * k }); fx.push({ at: r(mid + b * 2), kind: 'speed', to: 1 }); }
  else if (heat >= 2.5) { fx.push({ at: r(mid), kind: 'speed', to: 1.5 + 0.3 * k }); fx.push({ at: r(mid + b * 1.5), kind: 'speed', to: 1 }); }
  if (foe && heat >= 2 && !fx.length) fx.push({ at: r(mid), kind: 'stop', len: r(b * 0.75) });
  return fx;
};
const beatQuestTechChart = (tech, songId, tier = 2, foe = false) => {
  const sec = beatQuestTechSection(tech, songId); if (!sec) return null;
  const rnd = beatQuestRng(beatQuestHash(`${tech.id}|${songId}|${tier}|${foe ? 'f' : 'a'}|v2`));
  const lv = Math.max(1, Math.min(3, tier));
  const heat = beatQuestTechHeat(tech, lv, foe);
  const b = sec.beatMs, t0 = sec.startMs + BEAT_QUEST_TURN_LEAD_BEATS * b, tEnd = sec.endMs - b / 2;
  const s16 = b / 4, s8 = b / 2;
  const sideOf = (l) => (l < 3 ? 0 : 1);
  const notes = [];
  const lastT = [-1e9, -1e9], lastSky = [null, null], busy = [-1e9, -1e9];
  const can = (side, t, sky) => {
    if (t > tEnd || t < t0 - 1) return false;
    if (busy[side] > t - 40) return false;
    if (t - lastT[side] < BEAT_QUEST_HAND_GAP) return false;
    if (lastSky[side] !== null && lastSky[side] !== sky && t - lastT[side] < BEAT_QUEST_SKY_GAP) return false;
    const same = notes.filter((n) => Math.abs(n.timeMs - t) < 30);
    if (same.length >= 2 || same.some((n) => sideOf(n.lane) === side)) return false;
    return true;
  };
  const put = (type, t, lane, extra = {}) => {
    const side = sideOf(lane), sky = !!extra.skyHeight; t = Math.round(t);
    if (!can(side, t, sky)) return false;
    notes.push({ type, timeMs: t, lane, subLane: lane * 2, subLaneWidth: 2, ...extra });
    lastT[side] = t; lastSky[side] = sky;
    if ((type === 'HOLD' || type === 'SLIDE') && extra.endTimeMs) busy[side] = extra.endTimeMs;
    return true;
  };
  const laneOn = (side, k) => (side === 0 ? 0 : 3) + (((k % 3) + 3) % 3);
  const habit = tech.habit;
  // 段の刻みの速さ: 段1 は 8分の中に 16分の山、段2・3 は 16分の流れ(片手は 8分 = 左右交互)
  // 4拍の中の刻み: 段1 = 4分・4分・8分・8分 / 段2 = 8分 / 段3 = 8分・8分・8分・16分
  const stepAt = (t) => { const beat = Math.floor((t - t0) / b + 1e-6) % 4; if (lv === 1) return beat < 2 ? b : s8; if (lv === 2) return s8; return beat === 3 ? s16 : s8; };
  const chord = (t) => { const l = laneOn(0, Math.floor(rnd() * 3)), r = laneOn(1, Math.floor(rnd() * 3)); put('TAP', t, l); put('TAP', t, r); };
  let side = rnd() < 0.5 ? 0 : 1, k = 0;
  for (let t = t0; t <= tEnd; k++) {
    const step = stepAt(t);
    if (habit === 'eco') { // 持ち替えの連打: 左右交互・同じ手はレーンを大きく跳ぶ
      put('TAP', t, laneOn(side, (k % 2) * 2 + Math.floor(k / 4)));
      if (lv >= 3 && k % 8 === 7) put('FLICK', t + step, laneOn(1 - side, 1));
      side = 1 - side; t += step;
    } else if (habit === 'sure') { // トリル: 片手ずつ隣り合う2レーンを行き来・拍の頭は同時押し
      if (lv >= 2 && Math.abs(((t - t0) / b) % 1) < 0.01 && k % 2 === 0) { chord(t); t += step; continue; }
      put('TAP', t, side === 0 ? 1 + (k % 2) : 3 + (k % 2)); side = 1 - side; t += step;
    } else if (habit === 'crit') { // 3連符の山・空中・締めのフリック
      const tri = b / 3;
      for (let q = 0; q < 3; q++) { const sd = (side + q) % 2; const sky = lv >= 2 && q === 1 ? { skyHeight: 1 } : {}; put('TAP', t + q * tri, laneOn(sd, q + k), sky); }
      put('FLICK', t + b, laneOn(side, k + 2));
      if (lv >= 2) put('TAP', t + b + s8, laneOn(1 - side, k), { skyHeight: 1 });
      side = 1 - side; t += b + (lv >= 3 ? b / 2 : lv === 2 ? b : 2 * b);
    } else if (habit === 'heavy') { // 長押しの間に反対の手が刻む・始まりは同時押し
      const hl = 2 * b, l = laneOn(side, k);
      put('TAP', t, laneOn(1 - side, k + 1));
      put('HOLD', t, l, { endTimeMs: Math.round(Math.min(tEnd, t + hl)) });
      const g = lv >= 3 ? b / 3 : lv === 2 ? s8 : b;
      for (let tt = t + g; tt < t + hl; tt += g) put('TAP', tt, laneOn(1 - side, Math.round((tt - t) / g) + k), lv >= 2 && Math.round((tt - t) / g) % 3 === 2 ? { skyHeight: 1 } : {});
      side = 1 - side; t += hl + s8;
    } else { // 削り: 片手のスライド(端から端へ)・反対の手の刻み
      const sl = 2 * b, from = side === 0 ? 0 : 5, to = side === 0 ? 2 : 3;
      const pts = [0, 0.5, 1].map((u) => ({ timeMs: Math.round(t + sl * u), lane: from + (to - from) * u, subLaneWidth: 2 }));
      put('SLIDE', t, from, { endTimeMs: Math.round(Math.min(tEnd, t + sl)), endLane: to, slidePoints: pts });
      for (let tt = t + s8; tt < t + sl; tt += lv >= 2 ? s8 : b) put('TAP', tt, laneOn(1 - side, Math.round((tt - t) / s8) + k));
      put('FLICK', t + sl + s8, laneOn(side, 1));
      side = 1 - side; t += sl + b;
    }
    if (foe && k % (lv >= 2 ? 4 : 8) === 3) chord(t); // 敵の技: 両手で受ける同時押しが多い
  }
  // 4つに満たないときだけ、空いた拍へ左右交互にタップを足す
  for (let t = t0, q = 0; notes.length < 4 && t <= tEnd; t += b, q++) put('TAP', t, q % 2 === 0 ? 1 : 4);
  notes.sort((a, z) => a.timeMs - z.timeMs || a.lane - z.lane);
  const level = [0, 12, 18, 24][lv] + beatQuestTechStars(tech) * 2;
  let chart = { notes: Object.freeze(notes.map((n) => Object.freeze(n))), totalNotes: notes.length, durationMs: Math.round(sec.endMs), laneCount: 6, level, section: sec };
  const fx = beatQuestTechFx(tech, sec, heat, foe, rnd);
  if (fx.length && typeof rhythmScrollFxChart === 'function') { const c2 = rhythmScrollFxChart(chart, fx); if (c2 && Array.isArray(c2.notes)) chart = { ...c2, section: sec, totalNotes: c2.notes.length }; }
  return Object.freeze({ ...chart, fx: Object.freeze(fx) });
};

// 演奏画面へ渡す「曲」(その技の短い譜面だけを持つ)。音は今週のボスの曲。atMs から鳴らし、playDurationMs で終わる
// short … 削られた敵の技(②)。譜面の頭から6割だけ
const beatQuestShortChart = (chart) => {
  const cut = chart.section.startMs + (chart.section.endMs - chart.section.startMs) * 0.6;
  const notes = chart.notes.filter((n) => (Number(n.endTimeMs) || n.timeMs) <= cut);
  return { ...chart, notes: Object.freeze(notes), totalNotes: notes.length, durationMs: Math.round(cut), section: { ...chart.section, endMs: cut } };
};
const beatQuestTechSong = (tech, boss, tier, foe, diffId, short = false) => {
  const rs = typeof RHYTHM_SONGS !== 'undefined' ? RHYTHM_SONGS.find((s) => s.songId === boss.songId) : null;
  const g = BEAT_QUEST_SONG_GRID[boss.songId];
  // 手下戦の曲はモンヒロビートの曲ではないので、BGM の id で鳴らす(ジャケットは無し)
  const song = rs || (g && g.bgm ? { bgmTrackId: g.bgm, artwork: '' } : null);
  const full = beatQuestTechChart(tech, boss.songId, tier, foe);
  const chart = full && short ? beatQuestShortChart(full) : full;
  if (!song || !chart) return null;
  // 演奏は最後のノーツのすぐあとで終える(r1211-036・間を空けずに戦いの画面へ戻る)
  return {
    song: Object.freeze({ songId: `beat_quest_${boss.songId}`, displayName: tech.name, bgmTrackId: song.bgmTrackId, artwork: song.artwork, playDurationMs: Math.min(chart.section.endMs + 300, Math.max(0, ...chart.notes.map((n) => Number(n.endTimeMs) || n.timeMs)) + 260), difficulties: Object.freeze({ [diffId]: Object.freeze(chart) }) }),
    atMs: Math.max(0, Math.round(chart.section.startMs - 400)),
    chart,
  };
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

// 型ごとの成績(②)。精密は GREAT・GOOD を高く数える。会心は MARVELOUS が7割以上で会心(2倍)
const BEAT_QUEST_RATE_W_SURE = Object.freeze({ ...BEAT_QUEST_RATE_W, GREAT: 0.85, GOOD: 0.55 });
const beatQuestPerfOf = (result, habit) => {
  const j = result && result.judgments && typeof result.judgments === 'object' ? result.judgments : {};
  const W = habit === 'sure' ? BEAT_QUEST_RATE_W_SURE : BEAT_QUEST_RATE_W;
  let n = 0, w = 0;
  for (const [k, v] of Object.entries(W)) { const c = Math.max(0, Number(j[k]) || 0); n += c; w += c * v; }
  const marv = Math.max(0, Number(j.MARVELOUS) || 0);
  // 判定ごとの数(攻撃の場面で「集まる光」に使う・r1211-036)
  const jc = {}; for (const k of Object.keys(BEAT_QUEST_RATE_W)) { const c = Math.max(0, Math.floor(Number(j[k]) || 0)); if (c) jc[k] = c; }
  return { rate: n > 0 ? w / n : 0, crit: habit === 'crit' && n > 0 && marv / n >= 0.7, jc };
};

// ── 戦いの組み立てと進め方(純粋な関数。状態を返す) ──
// 味方 3体 + 敵 1体。素早さ: 種族の元のガッツ(足の速さの代わり)とレベルから
const beatQuestSpeedOf = (sp, lv) => { const m = beatQuestMonOf(sp); const base = m ? Number(m.baseGuts) || 120 : 120; return Math.round(30 + base / 5 + (Number(lv) || 1)); };
// boss … 敵(今週のボス、または遠征の手下など。kind が無ければボス)。carry … 前の戦いから持ち越す体力([{hp}])
// equip … { gear, loadout }(装備・③)。無ければ装備なし
const beatQuestTurnStart = ({ party, boss, tier = 2, carry = null, equip = null }) => {
  const members = party.members.map((m, i) => {
    const st = typeof beatQuestMemberStats === 'function' ? beatQuestMemberStats(m) : { sp: m.sp, lv: 1, atk: 14, hp: 100 };
    const key = typeof beatQuestMemberKey === 'function' ? beatQuestMemberKey(m) : m.sp;
    const fx = equip ? beatQuestGearFx(equip.loadout, equip.gear, key) : {};
    const atk = Math.max(1, Math.round(st.atk * (1 + (fx.atk || 0)))), hpMax = Math.max(1, Math.round(st.hp * (1 + (fx.hp || 0))));
    const c = Array.isArray(carry) && carry[i] && Number.isFinite(carry[i].hp) ? Math.max(0, Math.min(hpMax, Math.round(carry[i].hp))) : hpMax;
    const saved = party.techs && party.techs[key];
    return { sp: m.sp, name: m.name || '', ...(m.from ? { from: m.from } : {}), ...(m.colors ? { colors: m.colors } : {}), ...(Object.keys(fx).length ? { fx } : {}), lv: st.lv, atk, hpMax, hp: c, guts: BEAT_QUEST_GUTS_MAX, speed: beatQuestSpeedOf(m.sp, st.lv), techs: beatQuestLoadout(m.sp, st.lv, saved).map((t) => t.id) };
  });
  const kind = boss.kind || 'boss';
  const maxRank = kind === 'minion' ? tier + 1 : kind === 'boss' ? tier + 2 : tier + 2;
  const foeTechs = [...beatQuestTechsOf(boss.sp)].filter((t) => t.rank <= maxRank).sort((a, b) => a.rank - b.rank || a.power - b.power).slice(kind === 'minion' ? -3 : -5).map((t) => t.id);
  const foe = { sp: boss.sp, name: boss.name, kind, hpMax: Math.round(boss.hp * [0, 0.7, 1, 1.35][tier]), hp: 0, speed: boss.speed, techs: foeTechs, atk: boss.atk };
  foe.hp = foe.hpMax;
  const st = { v: 1, bossId: boss.id, songId: boss.songId, tier, members, foe, round: 1, queue: [], log: [], dealt: 0, over: null };
  st.queue = beatQuestTurnOrder(st);
  return st;
};
// 素早さ順(同じなら味方が先)。倒れた子は飛ばす
const beatQuestTurnOrder = (st) => {
  const list = [...st.members.map((m, i) => ({ who: 'ally', i, speed: m.speed, up: m.hp > 0 })), { who: 'foe', i: 0, speed: st.foe.speed, up: st.foe.hp > 0 }];
  return list.filter((x) => x.up).sort((a, b) => b.speed - a.speed || (a.who === 'ally' ? -1 : 1)).map(({ who, i }) => ({ who, i }));
};
const beatQuestTechById = (sp, id) => beatQuestTechsOf(sp).find((t) => t.id === id) || null;
// いまの番(だれ)
const beatQuestTurnNow = (st) => (st && !st.over && st.queue.length ? st.queue[0] : null);
// 敵が使う技(決まった順で回す。予告に出す)
const beatQuestFoeTechNow = (st) => { const ids = st.foe.techs; if (!ids.length) return null; const k = beatQuestHash(`${st.bossId}|${st.round}`) % ids.length; return beatQuestTechById(st.foe.sp, ids[k]); };
// 敵の技の狙い(1体の技のとき・体力の多い子を狙う)
const beatQuestFoeAim = (st) => { let best = -1, i0 = 0; st.members.forEach((m, i) => { if (m.hp > best) { best = m.hp; i0 = i; } }); return i0; };
// 番を終える。perf … 成績 0〜1(数)か { rate, crit }。techId … 味方の技(敵の番は null・「ためる」は BEAT_QUEST_REST_ID)
const beatQuestTurnApply = (st0, perf, techId) => {
  const st = JSON.parse(JSON.stringify(st0));
  const now = beatQuestTurnNow(st); if (!now) return st;
  const p = perf && typeof perf === 'object' ? perf : { rate: perf, crit: false };
  const r = Math.max(0, Math.min(1, Number(p.rate) || 0));
  if (now.who === 'ally' && techId === BEAT_QUEST_REST_ID) {
    const m = st.members[now.i]; const g0 = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX;
    m.guts = Math.min(BEAT_QUEST_GUTS_MAX, g0 + BEAT_QUEST_GUTS_REST);
    st.log.push({ k: 'rest', i: now.i, v: m.guts - g0 });
  } else if (now.who === 'ally') {
    const m = st.members[now.i]; const t = beatQuestTechById(m.sp, techId); const fx = m.fx || {};
    if (Number.isFinite(m.guts) && t) m.guts = Math.max(0, m.guts - beatQuestTechCost(t));
    // 装備: 連打の手甲(同じ技を続けると +20%ずつ・3回まで)・賭けの指輪(95%以上で ×1.6・未満は半分)
    const streak = fx.streak && t && m.lastTech === t.id ? Math.min(3, (m.streak || 0) + 1) : 0;
    m.lastTech = t ? t.id : ''; m.streak = streak;
    const gearMul = (1 + streak * 0.2) * (fx.gamble ? (r >= 0.95 ? 1.6 : 0.5) : 1);
    const habitMul = (t && t.habit === 'heavy' ? 1.2 : 1) * (p.crit ? 2 : 1);
    if (fx.healer) { // 癒しの花: 攻撃の代わりに全員の体力が戻る
      let healed = 0;
      st.members.forEach((x) => { if (x.hp > 0) { const h = Math.min(x.hpMax - x.hp, Math.round(x.hpMax * 0.12 * (0.5 + Math.min(1, r)))); x.hp += h; healed += h; } });
      st.log.push({ k: 'heal', i: now.i, tech: t ? t.name : '', rate: Math.round(r * 100), v: healed });
    } else {
      // 成績の効き方(r1211-037): 譜面を難しくしたので、満点でなくても戦えるよう差を縮めた(前は 0.5 + 成績)
    const dmg = Math.round(m.atk * (t ? t.power : 10) * 0.5 * (0.75 + 0.65 * r) * habitMul * gearMul);
      st.foe.hp = Math.max(0, st.foe.hp - dmg); st.dealt += dmg;
      const drain = !!(t && t.habit === 'drain' && r >= 0.6);
      if (drain) st.foe.drained = true;
      st.log.push({ k: 'ally', i: now.i, tech: t ? t.name : '', habit: t ? t.habit : '', rate: Math.round(r * 100), v: dmg, ...(p.jc ? { jc: p.jc } : {}), ...(p.crit ? { crit: true } : {}), ...(drain ? { drain: true } : {}), ...(streak ? { streak } : {}) });
    }
  } else {
    const t = beatQuestFoeTechNow(st); const target = beatQuestTechTarget(t);
    const drained = !!st.foe.drained; st.foe.drained = false;
    // 装備: 重い盾(敵の番の成績 +15%)・ムーの角笛と呪いの仮面(敵の技の傷が増える)。倒れた子の装備は効かない
    const up = st.members.filter((x) => x.hp > 0);
    const guardUp = Math.max(0, ...up.map((x) => (x.fx && x.fx.guardUp) || 0));
    const foeHurt = up.reduce((n, x) => n + ((x.fx && x.fx.foeHurt) || 0), 0);
    const rg = Math.min(1, r * 1.1 + guardUp); // 防ぐ: 9割ほどでほぼ防ぎきれる(r1211-037)
    const power = Math.round((t ? t.power : 15) * 2.2 * st.foe.atk * [0, 0.8, 1, 1.25][st.tier] * (drained ? 0.75 : 1) * (1 + foeHurt));
    const hurt = Math.round(power * (1 - rg));
    if (target === 'all') { const each = Math.round(hurt / 3); st.members.forEach((m) => { if (m.hp > 0) m.hp = Math.max(0, m.hp - each); }); }
    let aim = -1;
    if (target !== 'all') { aim = beatQuestFoeAim(st); st.members[aim].hp = Math.max(0, st.members[aim].hp - hurt); }
    st.log.push({ k: 'foe', tech: t ? t.name : '', target, aim, rate: Math.round(r * 100), v: hurt, ...(p.jc ? { jc: p.jc } : {}), ...(drained ? { drained: true } : {}) });
  }
  st.queue.shift();
  if (st.foe.hp <= 0) st.over = 'win';
  else if (st.members.every((m) => m.hp <= 0)) st.over = 'lose';
  else {
    st.queue = st.queue.filter((q) => (q.who === 'foe' ? st.foe.hp > 0 : st.members[q.i].hp > 0));
    if (!st.queue.length) {
      st.round += 1; st.queue = beatQuestTurnOrder(st);
      st.members.forEach((m) => { if (Number.isFinite(m.guts)) m.guts = Math.min(BEAT_QUEST_GUTS_MAX, m.guts + Math.round(BEAT_QUEST_GUTS_REGEN * ((m.fx && m.fx.gutsUp) || 1))); });
    }
  }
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
// 3戦の敵を決める。手下はボスとパーティの子以外の、実装済みのマスモンから
const beatQuestRunPlan = ({ party, boss, seed = 1 }) => {
  const rnd = beatQuestRng(seed);
  const mine = new Set(party.members.map((m) => m.sp));
  const table = Object.keys(beatQuestTechTable());
  let pool = table.filter((sp) => sp !== boss.sp && !mine.has(sp) && beatQuestMonOf(sp) && beatQuestTechsOf(sp).length >= 3);
  if (pool.length < 2) pool = table.filter((sp) => sp !== boss.sp && !mine.has(sp));
  if (pool.length < 2) pool = table.filter((sp) => sp !== boss.sp);
  const pickSp = () => (pool.length ? pool.splice(Math.floor(rnd() * pool.length), 1)[0] : boss.sp);
  const mk = (kind) => {
    if (kind === 'boss') return { kind, id: boss.id, sp: boss.sp, name: boss.name, songId: boss.songId, hp: boss.hp, atk: boss.atk, speed: boss.speed };
    const sp = pickSp(); const k = BEAT_QUEST_RUN_KINDS[kind]; const m = beatQuestMonOf(sp);
    const songId = beatQuestMinionSongOf(sp);
    return { kind, id: `${kind}-${sp}`, sp, name: (m && m.name) || sp, songId, hp: Math.round(boss.hp * k.hp), atk: Math.round(boss.atk * k.atk * 100) / 100, speed: beatQuestSpeedOf(sp, 1) + k.speed };
  };
  return [mk('minion'), mk(beatQuestRunSecondKind(rnd())), mk('boss')];
};
const beatQuestRunStart = ({ party, boss, tier = 2, seed = 1, equip = null }) => {
  const foes = beatQuestRunPlan({ party, boss, seed });
  const battle = beatQuestTurnStart({ party, boss: foes[0], tier, equip });
  battle.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: seed >>> 0 };
  return battle;
};
// 戦いが決まったとき: この戦いの経験値とボスへのダメージを遠征に足し、遠征が終わったかを決める
const beatQuestRunSettle = (st) => {
  if (!st.over || !st.run || st.run.settled === st.run.step) return st;
  const kind = BEAT_QUEST_RUN_KINDS[st.foe.kind] || BEAT_QUEST_RUN_KINDS.boss;
  const gained = Math.round(st.log.filter((x) => x.k === 'ally').length * 12 + (st.over === 'win' ? kind.exp : 0));
  const last = st.run.step >= st.run.foes.length - 1;
  // 落とし物の候補(戦いのたび・③)。倒れたときもそこまでの分を1つ選べる。呪いの仮面で候補が増える
  const extra = st.members.reduce((n, m) => n + ((m.fx && m.fx.drop) || 0), 0);
  const drop = beatQuestDropChoices({ won: st.over === 'win', mimic: st.over === 'win' && st.foe.kind === 'mimic', extra }, beatQuestRng(((st.run.seed || 1) ^ (st.run.step + 1) * 2654435761) >>> 0));
  const run = { ...st.run, exp: st.run.exp + gained, gained, bossDealt: st.run.bossDealt + (st.foe.kind === 'boss' ? st.dealt : 0), ended: st.over === 'lose' || last, settled: st.run.step, drop, dropTaken: '' };
  return { ...st, run };
};
// 勝った戦いの次へ(体力は持ち越し、少し戻る)
const beatQuestRunNext = (st, party, equip = null) => {
  const run = st && st.run;
  if (!run || st.over !== 'win' || run.ended) return st;
  const carry = st.members.map((m) => ({ hp: Math.min(m.hpMax, m.hp + Math.round(m.hpMax * BEAT_QUEST_RUN_HEAL)) }));
  const next = beatQuestTurnStart({ party, boss: run.foes[run.step + 1], tier: st.tier, carry, equip });
  next.run = { ...run, step: run.step + 1, gained: 0, drop: [], dropTaken: '' };
  return next;
};

// ── 装備(③で段3をターン制に入れ直し・r1211-022 Q6): 1体に3枠(武器・お守り・飾り) ──
// 効き目は「譜面の成績の数え方を変える」物と「得と引き換え」の物(PLAN.md §7)。数字だけ楽になる物は「ふつう」に少しだけ。
// 保存は新しいキー2つ(既存のキーは触らない): 持ち物 mh_beat_quest_gear_v1 { items:[{ uid, base, rarity }] } /
//   付け方 mh_beat_quest_loadout_v1 { [隊員のしまい場所]: { weapon?, charm?, deco? } }
const BEAT_QUEST_GEAR_KEY = 'mh_beat_quest_gear_v1';
const BEAT_QUEST_LOADOUT_KEY = 'mh_beat_quest_loadout_v1';
const BEAT_QUEST_GEAR_MAX = 60;
const BEAT_QUEST_GEAR_SLOTS = Object.freeze([
  Object.freeze({ id: 'weapon', name: '武器' }), Object.freeze({ id: 'charm', name: 'お守り' }), Object.freeze({ id: 'deco', name: '飾り' }),
]);
const BEAT_QUEST_RARITIES = Object.freeze([
  Object.freeze({ id: 'N', name: 'ふつう', weight: 55, color: '#94a3b8' }), Object.freeze({ id: 'U', name: 'めずらしい', weight: 30, color: '#34d399' }),
  Object.freeze({ id: 'R', name: 'レア', weight: 12, color: '#60a5fa' }), Object.freeze({ id: 'L', name: '伝説', weight: 3, color: '#fbbf24' }),
]);
const BEAT_QUEST_RARITY_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_RARITIES.map((r) => [r.id, r])));
// fx の読み方は beatQuestGearPerf・beatQuestTurnApply。gain … 得 / cost … 引き換え(無い物は数字だけの物)
const BEAT_QUEST_GEAR_BASES = Object.freeze([
  Object.freeze({ id: 'plain_sword', slot: 'weapon', rarity: 'N', name: '木の剣', fx: { atk: 0.08 }, gain: '攻撃 +8%', cost: '' }),
  Object.freeze({ id: 'plain_charm', slot: 'charm', rarity: 'N', name: '草のお守り', fx: { hp: 0.1 }, gain: '体力 +10%', cost: '' }),
  Object.freeze({ id: 'twin_bell', slot: 'weapon', rarity: 'U', name: '二刀の鈴', fx: { outer: 1 }, gain: '外側のレーンの成績を2倍に数える', cost: '内側のレーンは0に数える' }),
  Object.freeze({ id: 'combo_gauntlet', slot: 'weapon', rarity: 'U', name: '連打の手甲', fx: { streak: 1 }, gain: '同じ技を続けると威力 +20%ずつ', cost: '別の技で戻る' }),
  Object.freeze({ id: 'hold_staff', slot: 'weapon', rarity: 'U', name: '長押しの杖', fx: { hold: 1 }, gain: '長押しの成績を2倍に数える', cost: 'タップは半分に数える' }),
  Object.freeze({ id: 'flick_wing', slot: 'deco', rarity: 'U', name: 'フリックの羽', fx: { flick: 1 }, gain: 'フリックの成績を2倍に数える', cost: 'ほかは 0.8倍に数える' }),
  Object.freeze({ id: 'heavy_shield', slot: 'charm', rarity: 'R', name: '重い盾', fx: { guardUp: 0.15, atk: -0.2 }, gain: '敵の番の成績 +15%', cost: '攻撃 −20%' }),
  Object.freeze({ id: 'gamble_ring', slot: 'deco', rarity: 'R', name: '賭けの指輪', fx: { gamble: 1 }, gain: '成績95%以上でダメージ ×1.6', cost: '未満は半分' }),
  Object.freeze({ id: 'heal_flower', slot: 'charm', rarity: 'R', name: '癒しの花', fx: { healer: 1 }, gain: '技で全員の体力が戻る', cost: '攻撃できない' }),
  Object.freeze({ id: 'mu_horn', slot: 'deco', rarity: 'L', name: 'ムーの角笛', fx: { gutsUp: 1.5, foeHurt: 0.2 }, gain: 'ガッツの戻り 1.5倍', cost: '敵の技の傷 +20%' }),
  Object.freeze({ id: 'cursed_mask', slot: 'deco', rarity: 'L', name: '呪いの仮面', fx: { drop: 1, foeHurt: 0.3 }, gain: '落とし物の候補が1つ増える', cost: '敵の技の傷 +30%(呪い)' }),
]);
const BEAT_QUEST_GEAR_BY_ID = Object.freeze(Object.fromEntries(BEAT_QUEST_GEAR_BASES.map((b) => [b.id, b])));
const BEAT_QUEST_UID_RE = /^[\w-]{1,40}$/;
// 持ち物を整える(知らない元・壊れた値は落とす・数の上限)
const beatQuestNormalizeGear = (raw) => {
  const list = raw && Array.isArray(raw.items) ? raw.items : [];
  const seen = new Set(); const items = [];
  for (const it of list) {
    if (!it || typeof it !== 'object' || typeof it.uid !== 'string' || !BEAT_QUEST_UID_RE.test(it.uid) || seen.has(it.uid)) continue;
    const b = BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) continue;
    seen.add(it.uid); items.push({ uid: it.uid, base: b.id, rarity: b.rarity });
    if (items.length >= BEAT_QUEST_GEAR_MAX) break;
  }
  return { items };
};
// 付け方を整える(持っていない物・枠の違う物は外す・同じ物を2体に付けない)
const beatQuestNormalizeLoadout = (raw, gear) => {
  const byUid = new Map((gear && gear.items ? gear.items : []).map((it) => [it.uid, it]));
  const used = new Set(); const out = {};
  if (raw && typeof raw === 'object') for (const [k, v] of Object.entries(raw)) {
    const keyOk = typeof beatQuestKeyOk === 'function' ? beatQuestKeyOk(k) : typeof k === 'string';
    if (!keyOk || !v || typeof v !== 'object') continue;
    const slots = {};
    for (const s of BEAT_QUEST_GEAR_SLOTS) { const it = byUid.get(v[s.id]); if (it && !used.has(it.uid) && BEAT_QUEST_GEAR_BY_ID[it.base].slot === s.id) { slots[s.id] = it.uid; used.add(it.uid); } }
    if (Object.keys(slots).length) out[k] = slots;
  }
  return out;
};
// 隊員1体が付けている装備の効き目をまとめる(数は足し、ほかは付けた物の値)
const beatQuestGearFx = (loadout, gear, memberKey) => {
  const slots = (loadout && loadout[memberKey]) || {};
  const byUid = new Map((gear && gear.items ? gear.items : []).map((it) => [it.uid, it]));
  const fx = {};
  for (const s of BEAT_QUEST_GEAR_SLOTS) {
    const it = byUid.get(slots[s.id]); const b = it && BEAT_QUEST_GEAR_BY_ID[it.base]; if (!b) continue;
    for (const [k, v] of Object.entries(b.fx)) fx[k] = ['atk', 'hp', 'drop', 'foeHurt', 'guardUp'].includes(k) ? (fx[k] || 0) + v : v;
  }
  return fx;
};
// 装備で成績の数え方を変える(味方の番)。notes … 演奏の結果のノーツごとの判定 [{ lane, type, j }]。成績は 0〜1.5
const beatQuestGearPerf = (perf, fx, notes) => {
  if (!fx || !Array.isArray(notes) || !notes.length || !(fx.outer || fx.hold || fx.flick)) return perf;
  const W = BEAT_QUEST_RATE_W;
  let sum = 0;
  for (const n of notes) {
    let v = W[n.j] || 0;
    if (fx.outer) v *= n.lane === 0 || n.lane === 5 ? 2 : n.lane === 2 || n.lane === 3 ? 0 : 1;
    if (fx.hold) v *= n.type === 'HOLD' ? 2 : n.type === 'TAP' ? 0.5 : 1;
    if (fx.flick) v *= n.type === 'FLICK' ? 2 : 0.8;
    sum += v;
  }
  return { ...perf, rate: Math.max(0, Math.min(1.5, sum / notes.length)) };
};
// 落とし物の候補(3つ・呪いの仮面で増える)。勝ったら・ミミックならレア以上が出やすい。rnd は 0〜1 を返す関数
const beatQuestDropChoices = ({ won = true, mimic = false, extra = 0 } = {}, rnd = Math.random) => {
  const n = 3 + Math.max(0, Math.min(2, Math.floor(Number(extra) || 0)));
  const boost = mimic ? 3 : won ? 1.8 : 1;
  const weights = BEAT_QUEST_RARITIES.map((r) => (r.id !== 'N' ? r.weight * boost : r.weight));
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
