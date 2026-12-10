// ===== モンヒロビート: ビートダンジョンの決まり(計算だけ・画面は別のファイル) =====
// 台帳 r1209-011・r1209-016・r1209-017。資料と止め絵は docs/progress/beat-dungeon-2026-12-10/README.md
//
// 社長の決めごと(2026-12-10 止め絵を見て・案2):
//  ・曲を「階」にして潜る。1曲クリアするごとに強化を3枚から1つ選ぶ(ボスの階を越えたら2つ)。ライフは次の階へ持ち越す。強化は6種類(回復2つを含む)
//  ・**ダンジョン**は難しさの段4つ: 初級 NORMAL〜HARD 5階 / 中級 HARD〜EXPERT 10階 / 上級 EXPERT〜MASTER 10階 / HELL 10階(HELL の譜面だけ)。
//    最後の階を越えたら踏破。段ごとに1日3回(4時に戻る・潜り始めたら1回)。ボスは5階ごと
//  ・**無限回廊**はダンジョンとは別の遊び方。終わりなく潜り、深くなるほど難しい。1日1回。深さを週間ランキングで競う
//  ・ごほうびはどちらも「多め」: 越えた階ごとにビートP +40、ボスの階は +100。**力尽きても全部もらえる**(越えた階ごとにその場で渡す)
//  ・今の全国ランキング・曲ごとの自己ベストには入れない・上書きしない(CLAUDE.md ⑦)。記録は新しいキーだけ
//
// 演奏そのもの(RhythmTapTest)へ渡すのは rhythmDungeonPlayConfig の3つだけ(始まりのライフ・減りの倍率・判定の持ち上げ)。
// 点数の倍率(×2・コンボ)は演奏を触らず、ここで曲の点数に後から掛ける(演奏の画面・全国ランキングの点数の数え方は変えない)。
//
// 公開の印: RHYTHM_DUNGEON_PUBLIC_RELEASE が偽のあいだは、デバッグの「ビートダンジョンを見る」の印(端末だけ)を入れた人にしか出さない。

// 2026-12-10 社長「これでよい」(実物の止め絵)・週間ランキングの表を窓口が用意・ミハリの確認つきで公開(r1209-017)
const RHYTHM_DUNGEON_PUBLIC_RELEASE = true;
// デバッグで見る印(端末だけ・mh_rhythm_dungeon_preview_proto)と rhythmDungeonOpen は 80-screen-rhythm-dungeon.jsx(ここは計算だけ)

// 保存キー(新しく足すだけ。今の mh_* は変えない)
const RHYTHM_DUNGEON_BEST_KEY = 'mh_rhythm_dungeon_best_v1';     // 道ごとの最深・合計点(通算と今週)
const RHYTHM_DUNGEON_RUN_KEY = 'mh_rhythm_dungeon_run_v1';       // 潜っている途中の状態(その日のうちなら続きから)
const RHYTHM_DUNGEON_TITLES_KEY = 'mh_rhythm_dungeon_titles_v1'; // 初めて踏破した印(称号を1回だけ渡すため)
const RHYTHM_DUNGEON_DAILY_KEY = 'mh_rhythm_dungeon_daily_v1';   // 今日潜った回数(段ごと・4時に戻る)

// 段(ダンジョン4つ + 無限回廊)。floors … 階の数(0 は終わりなし)・perDay … 1日の回数・need … 開くのに要る難易度(開いた曲が10曲)
const RHYTHM_DUNGEON_COURSES = Object.freeze({
  beginner: Object.freeze({ id: 'beginner', kind: 'dungeon', label: '初級', range: 'NORMAL〜HARD', low: 'NORMAL', high: 'HARD', floors: 5, perDay: 3, need: 'NORMAL' }),
  middle: Object.freeze({ id: 'middle', kind: 'dungeon', label: '中級', range: 'HARD〜EXPERT', low: 'HARD', high: 'EXPERT', floors: 10, perDay: 3, need: 'HARD' }),
  upper: Object.freeze({ id: 'upper', kind: 'dungeon', label: '上級', range: 'EXPERT〜MASTER', low: 'EXPERT', high: 'MASTER', floors: 10, perDay: 3, need: 'MASTER' }),
  hell: Object.freeze({ id: 'hell', kind: 'dungeon', label: 'HELL', range: 'HELL だけ', low: 'HELL', high: 'HELL', floors: 10, perDay: 3, need: 'HELL' }),
  endless: Object.freeze({ id: 'endless', kind: 'endless', label: '無限回廊', range: 'HARD→MASTER', low: 'HARD', high: 'MASTER', floors: 0, perDay: 1, need: 'HARD' }),
});
const RHYTHM_DUNGEON_TIER_IDS = Object.freeze(['beginner', 'middle', 'upper', 'hell']);
const RHYTHM_DUNGEON_COURSE_IDS = Object.freeze(Object.keys(RHYTHM_DUNGEON_COURSES));
const RHYTHM_DUNGEON_LIFE = 1000;          // 始まりのライフ・最大ライフ(ふつうの演奏と同じ)
const RHYTHM_DUNGEON_BOSS_EVERY = 5;       // ボスの階
const RHYTHM_DUNGEON_ENDLESS_TOP = 21;     // 無限回廊: B1〜B10 は中級、B11〜B20 は上級の並び、B21 から先は MASTER のいちばん上の帯
const RHYTHM_DUNGEON_REWARD = Object.freeze({ floor: 40, boss: 100 }); // 社長「多め」(2026-12-10)
const RHYTHM_DUNGEON_OFFER_COUNT = 3;

// 強化(6種類)。max … 持てる数(0 は上限なし)。once … 次の階だけ効く
const RHYTHM_DUNGEON_BOONS = Object.freeze([
  Object.freeze({ id: 'life200', mark: '+200', name: '最大ライフ +200', desc: '上限 +200。いまも200戻る', heal: true, max: 0 }),
  Object.freeze({ id: 'heal80', mark: '回復80', name: '階ごとに回復 80', desc: '階を越えるたびにライフ +80', heal: true, max: 0 }),
  Object.freeze({ id: 'wide', mark: '幅＋', name: '判定の幅 ＋', desc: 'BAD を GOOD に(2つめは GOOD を GREAT に)', max: 2 }),
  Object.freeze({ id: 'x2', mark: '×2', name: '点数 ×2', desc: '次の階だけ。MISS の減りも2倍', max: 1, once: true }),
  Object.freeze({ id: 'combo', mark: 'コンボ', name: 'コンボ倍率', desc: '100コンボごとに点数 +5%', max: 0 }),
  Object.freeze({ id: 'redraw', mark: '引直', name: '曲の引き直し', desc: '次の階の曲を1回だけ別の曲に', max: 1 }),
  // ここから下は「違う遊び」(r1210-101・r1210-102 段1)。v2 … 違う遊びの潜り(run.v2)でだけ出す
  Object.freeze({ id: 'bossguard', mark: 'ボス', name: 'ボス殺し', desc: 'ボスの階のライフの減りが半分', max: 1, v2: true }),
  Object.freeze({ id: 'foresight', mark: '予知', name: '予知', desc: '分かれ道で扉の先の曲の Lv. と中身が見える', max: 1, v2: true }),
  Object.freeze({ id: 'cursebreak', mark: '呪返', name: '呪い返し', desc: '呪いの階の点数 ×1.5・ごほうびも倍', max: 1, v2: true }),
  Object.freeze({ id: 'perfect', mark: '加護', name: '完璧の加護', desc: 'FULL COMBO で越えるとライフが満タン', max: 1, v2: true }),
]);
const RHYTHM_DUNGEON_BOON_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_BOONS.map((b) => [b.id, b])));

// ===== 違う遊び(r1210-101・社長の方向 r1210-102)。段1: 呪いの階・分かれ道・遊びの変わる強化 =====
// 公開の印: 偽のあいだは、デバッグの「違う遊びを見る」の印(端末だけ・80-screen-rhythm-dungeon.jsx の rhythmDungeonV2On)を入れた人だけ。
// 段1〜5 を全部そろえてから一度に真にする(社長の OK のあと)。印が偽のときに始めた潜りは今のまま(run.v2 が無い)
const RHYTHM_DUNGEON_V2_RELEASE = false;
// 呪い(段1は今ある仕組みで作れる5つ)。演奏へは rhythmDungeonPlayConfig の curses で渡し、設定の上書きは rhythmDungeonCurseSettings
const RHYTHM_DUNGEON_CURSES = Object.freeze([
  Object.freeze({ id: 'mirror', name: '左右反転', desc: '譜面が左右反対になる' }),
  Object.freeze({ id: 'sudden', name: '急に現れる', desc: 'レーンの奥を幕で隠す' }),
  Object.freeze({ id: 'fast', name: '速いノーツ', desc: 'ノーツの速さ +3' }),
  Object.freeze({ id: 'heavy', name: '重い一打', desc: 'ライフの減りが 1.5 倍' }),
  Object.freeze({ id: 'noheal', name: '回復なし', desc: 'この階はライフが戻らない' }),
]);
const RHYTHM_DUNGEON_CURSE_BY_ID = Object.freeze(Object.fromEntries(RHYTHM_DUNGEON_CURSES.map((c) => [c.id, c])));
const RHYTHM_DUNGEON_CURSE_COVER = 40;     // 急に現れる: 奥を隠す割合(%)
const RHYTHM_DUNGEON_CURSE_SPEED_UP = 3;   // 速いノーツ: 速さの上げ幅
const RHYTHM_DUNGEON_CURSE_HEAVY = 1.5;    // 重い一打: 減りの倍率
const RHYTHM_DUNGEON_DOUBLE_CURSE_AT = 20; // この階から呪いの部屋は呪い2つ(ごほうびも2つ分)
const RHYTHM_DUNGEON_REST_HEAL = 300;      // 休憩所の回復
// 扉の種類(段1)。歌わない部屋(休憩所・番人の前室)も1階として数える(越えた階・深さに入る。ビートPと強化は無し)
const RHYTHM_DUNGEON_ROOMS = Object.freeze({
  normal: Object.freeze({ id: 'normal', name: '普通の部屋', stamp: '曲', desc: 'いつもの1曲', gain: 'ふつう' }),
  curse: Object.freeze({ id: 'curse', name: '呪いの部屋', stamp: '呪', desc: '呪いつきの曲', gain: 'ほうび多め' }),
  rest: Object.freeze({ id: 'rest', name: '休憩所', stamp: '休', desc: '曲なし', gain: `ライフ +${RHYTHM_DUNGEON_REST_HEAL}` }),
  mystery: Object.freeze({ id: 'mystery', name: '謎の部屋', stamp: '謎', desc: '入るまで秘密', gain: '運しだい' }),
  ante: Object.freeze({ id: 'ante', name: '番人の前室', stamp: '前', desc: '曲なし', gain: '強化の入れ替え' }),
});
// 分かれ道が出る階: 違う遊びの潜りで、B2 から。ボスの階は1本道(番人の前に扉は無い)
const rhythmDungeonNeedsDoors = (state) => !!(state && state.v2 && !state.ended && !state.room && !state.next && !(state.picksLeft > 0) && !state.swap
  && Number(state.floor) >= 2 && !rhythmDungeonIsBoss(state.floor));
// 呪いを n 個選ぶ(重ならないように)
const rhythmDungeonRandIndex = (rand, n) => { const r = Number(rand()); return Math.min(n - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * n))); };
const rhythmDungeonPickCurses = (n, rand = Math.random, avoid = []) => {
  const pool = RHYTHM_DUNGEON_CURSES.map((c) => c.id).filter((id) => !avoid.includes(id));
  const out = [];
  while (pool.length && out.length < n) out.push(pool.splice(rhythmDungeonRandIndex(rand, pool.length), 1)[0]);
  return out;
};
const rhythmDungeonCurseCount = (floor) => (Number(floor) >= RHYTHM_DUNGEON_DOUBLE_CURSE_AT ? 2 : 1);
// 扉を2〜3つ作る。普通の部屋は必ず1つ(呪いを避けられるように)。番人の前室は次の階がボスで強化を持っているときだけ。
// pickSong(state) … 予知のとき扉の先の曲を先に決める(画面側が渡す。無ければ決めない)
const rhythmDungeonDoorChoices = (state, rand = Math.random, pickSong = null) => {
  if (!state) return [];
  const f = Number(state.floor) || 1;
  const kinds = ['normal'];
  const extra = ['curse', 'curse', 'rest', 'mystery'];
  if (rhythmDungeonIsBoss(f + 1) && Array.isArray(state.boons) && state.boons.length > 0) extra.push('ante', 'ante');
  const count = f <= 2 ? 2 : 3;
  while (kinds.length < count && extra.length) {
    const k = extra.splice(rhythmDungeonRandIndex(rand, extra.length), 1)[0];
    if (k === 'rest' && kinds.includes('rest')) continue;
    if (k === 'ante' && kinds.includes('ante')) continue;
    kinds.push(k);
  }
  // 並びをまぜる(普通の部屋がいつも左にならないように)
  for (let i = kinds.length - 1; i > 0; i--) { const j = rhythmDungeonRandIndex(rand, i + 1); [kinds[i], kinds[j]] = [kinds[j], kinds[i]]; }
  const usedCurses = [];
  const seeing = rhythmDungeonBoonCount(state.boons, 'foresight') > 0;
  let used = Array.isArray(state.used) ? [...state.used] : [];
  return kinds.map((kind) => {
    const door = { kind };
    if (kind === 'curse') { door.curses = rhythmDungeonPickCurses(rhythmDungeonCurseCount(f), rand, usedCurses); usedCurses.push(...door.curses); }
    if (kind === 'mystery') {
      // 入る前に中身を決めておく(開き直しても同じ)。予知が無ければ画面には出さない
      const inner = ['normal', 'curse', 'rest'][rhythmDungeonRandIndex(rand, 3)];
      door.inner = inner;
      if (inner === 'curse') door.curses = rhythmDungeonPickCurses(rhythmDungeonCurseCount(f), rand, usedCurses);
    }
    const sings = kind === 'normal' || kind === 'curse' || (kind === 'mystery' && door.inner !== 'rest');
    if (seeing && sings && typeof pickSong === 'function') {
      const p = pickSong({ ...state, used });
      if (p) { door.pick = p; used = [...used, p.owner]; }
    }
    return door;
  });
};
// 扉を選ぶ。歌う部屋は room に入れて曲をめくる(予知の曲があればそれ)。歌わない部屋はその場で効いて1階進む
//   戻り値 { state, note } … note は地図に一度だけ出す一言
const rhythmDungeonChooseDoor = (state, index) => {
  if (!rhythmDungeonNeedsDoors(state)) return { state, note: '' };
  const door = Array.isArray(state.doors) ? state.doors[index] : null;
  if (!door || !RHYTHM_DUNGEON_ROOMS[door.kind]) return { state, note: '' };
  const kind = door.kind === 'mystery' ? (door.inner || 'normal') : door.kind;
  const base = { ...state, doors: [] };
  if (kind === 'rest' || kind === 'ante') {
    const row = { floor: state.floor, songId: '', diffId: '', level: 0, score: 0, cleared: true, room: kind };
    const next = { ...base, floors: [...state.floors, row], cleared: state.floor, floor: state.floor + 1, room: null };
    if (kind === 'rest') {
      const heal = RHYTHM_DUNGEON_REST_HEAL;
      return { state: { ...next, life: Math.min(state.maxLife, state.life + heal) }, note: `休憩所でライフ +${heal}` };
    }
    return { state: { ...next, swap: true }, note: '' };
  }
  const room = { kind, mystery: door.kind === 'mystery', curses: kind === 'curse' && Array.isArray(door.curses) ? door.curses.filter((c) => RHYTHM_DUNGEON_CURSE_BY_ID[c]) : [] };
  const out = { ...base, room };
  if (door.pick && typeof door.pick.songId === 'string') { out.next = { ...door.pick, boss: false }; out.used = [...state.used, door.pick.owner]; }
  return { state: out, note: '' };
};
// 番人の前室: 強化を1つ手放して、3枚から1つ選び直す
const rhythmDungeonSwapBoon = (state, boonId) => {
  if (!state || !state.swap) return state;
  const i = Array.isArray(state.boons) ? state.boons.indexOf(boonId) : -1;
  if (i < 0) return state;
  const boons = [...state.boons.slice(0, i), ...state.boons.slice(i + 1)];
  const next = { ...state, boons, swap: false, picksLeft: 1, offer: [] };
  // 最大ライフ +200 を手放したら上限を戻す(いまのライフは上限まで)
  if (boonId === 'life200') { next.maxLife = Math.max(RHYTHM_DUNGEON_LIFE, state.maxLife - 200); next.life = Math.min(next.maxLife, state.life); }
  return next;
};
const rhythmDungeonSkipSwap = (state) => (state && state.swap ? { ...state, swap: false } : state);
// 呪いの演奏の設定(元の設定は書き換えず新しい物を返す)
const rhythmDungeonCurseSettings = (settings, curses) => {
  const list = Array.isArray(curses) ? curses : [];
  if (!settings || !list.length) return settings;
  const out = { ...settings };
  if (list.includes('mirror')) out.mirrorChart = !settings.mirrorChart;
  if (list.includes('sudden')) out.laneCover = Math.max(Number(settings.laneCover) || 0, RHYTHM_DUNGEON_CURSE_COVER);
  if (list.includes('fast')) { const s = Number(settings.noteSpeed); out.noteSpeed = Math.min(12, (Number.isFinite(s) ? s : 6) + RHYTHM_DUNGEON_CURSE_SPEED_UP); }
  return out;
};

const rhythmDungeonIsBoss = (floor) => Number.isFinite(Number(floor)) && Number(floor) > 0 && Number(floor) % RHYTHM_DUNGEON_BOSS_EVERY === 0;
const rhythmDungeonCourse = (id) => RHYTHM_DUNGEON_COURSES[id] || RHYTHM_DUNGEON_COURSES.middle;
const rhythmDungeonIsEndless = (id) => rhythmDungeonCourse(id).floors === 0;

// 無限回廊の階を、どの段の何階目として選ぶか(B1〜10 → 中級、B11〜20 → 上級、B21〜 → 上級の最後の階のまま)
const rhythmDungeonEndlessAs = (floor) => {
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  if (f <= 10) return { courseId: 'middle', floor: f };
  if (f < RHYTHM_DUNGEON_ENDLESS_TOP) return { courseId: 'upper', floor: f - 10 };
  return { courseId: 'upper', floor: 10 };
};
// 階ごとの難易度。B1〜B3 は低い方、B4 は混ぜる、B5 から上の方(HELL の段はいつも HELL)
const rhythmDungeonFloorDiffs = (courseId, floor) => {
  if (rhythmDungeonIsEndless(courseId)) { const a = rhythmDungeonEndlessAs(floor); return rhythmDungeonFloorDiffs(a.courseId, a.floor); }
  const c = rhythmDungeonCourse(courseId);
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  if (c.low === c.high) return [c.high];
  if (f <= 3) return [c.low];
  if (f === 4) return [c.low, c.high];
  return [c.high];
};
// 階の難しさ(0〜1)。曲の Lv. の並びのどこから選ぶか。段の最後の階で 1
const rhythmDungeonFloorDepth = (courseId, floor) => {
  if (rhythmDungeonIsEndless(courseId)) { const a = rhythmDungeonEndlessAs(floor); return rhythmDungeonFloorDepth(a.courseId, a.floor); }
  const c = rhythmDungeonCourse(courseId);
  const f = Math.max(1, Math.floor(Number(floor) || 1));
  return Math.min(1, (f - 1) / Math.max(1, c.floors - 1));
};

// 曲を並べる Lv.(2026-12-10 社長の決定 r1210-090): 表示の Lv. を刻みとスライドの動きも数える測り方に付け直した。
//   週の途中で並びが変わらないよう、次の週の区切り(2026-12-14 月曜4時・日本時間 = rhythmDungeonWeekKey の切り替わり)までは付け直す前の Lv.(控え)で並べる
const RHYTHM_DUNGEON_NEW_LEVEL_AT = Date.parse('2026-12-13T19:00:00Z');
const rhythmDungeonOrderLevel = (songId, diffId, chart, nowMs = Date.now()) => (
  Number(nowMs) < RHYTHM_DUNGEON_NEW_LEVEL_AT && typeof rhythmChartJudgeLevel === 'function'
    ? rhythmChartJudgeLevel(songId, diffId, chart) : Number(chart && chart.level));
// 選べる曲の札: [{ songId, owner, diffId, level, durationMs }]。songs は RHYTHM_SONGS の形、pickable は持っている・無料の曲の id
const rhythmDungeonPool = (songs, pickableIds, diffIds, unlocked = null) => {
  const allow = new Set(Array.isArray(pickableIds) ? pickableIds : []);
  const out = [];
  for (const song of Array.isArray(songs) ? songs : []) {
    if (!song || !allow.has(song.songId)) continue;
    for (const diffId of diffIds) {
      const d = song.difficulties && song.difficulties[diffId];
      const level = Number(d && d.level), order = d ? rhythmDungeonOrderLevel(song.songId, diffId, d) : NaN; // level は画面に出す Lv.・order は並べる Lv.
      if (!d || !Number.isFinite(level) || level <= 0 || !Number.isFinite(order) || order <= 0) continue;
      if (Array.isArray(d.notes) && d.notes.length === 0) continue;
      if (typeof unlocked === 'function' && !unlocked(song.songId, diffId)) continue; // 開いていない難易度は出さない
      const owner = typeof rhythmSongOwnerId === 'function' ? rhythmSongOwnerId(song.songId) : song.songId;
      out.push({ songId: song.songId, owner, diffId, level, order, durationMs: Number(d.durationMs) || 0 });
    }
  }
  return out.sort((a, b) => a.order - b.order || a.songId.localeCompare(b.songId) || a.diffId.localeCompare(b.diffId));
};

// 次の階の曲を選ぶ。usedOwners … この潜りで出た曲(短い版も同じ曲として数える)。rand … 0〜1 を返す関数
// 並びの中の位置で選ぶ: ふつうの階は depth のまわり、ボスの階はそれより上の帯で長い曲を優先
const rhythmDungeonPickSong = ({ songs, pickableIds, courseId, floor, usedOwners = [], unlocked = null, rand = Math.random }) => {
  let pool = rhythmDungeonPool(songs, pickableIds, rhythmDungeonFloorDiffs(courseId, floor), unlocked);
  // 開いている曲が少ないとき(EXPERT・MASTER をまだ開いていない人)は、道の低い方の難易度も混ぜる
  if (new Set(pool.map((p) => p.owner)).size < RHYTHM_DUNGEON_MIN_SONGS) {
    const low = rhythmDungeonCourse(rhythmDungeonIsEndless(courseId) ? rhythmDungeonEndlessAs(floor).courseId : courseId).low;
    if (!rhythmDungeonFloorDiffs(courseId, floor).includes(low)) pool = [...pool, ...rhythmDungeonPool(songs, pickableIds, [low], unlocked)].sort((a, b) => a.order - b.order || a.songId.localeCompare(b.songId) || a.diffId.localeCompare(b.diffId));
  }
  if (!pool.length) return null;
  const used = new Set(usedOwners);
  const fresh = pool.filter((p) => !used.has(p.owner));
  const list = fresh.length ? fresh : pool; // 全部出きったら、また最初から
  const n = list.length;
  const depth = rhythmDungeonFloorDepth(courseId, floor);
  const boss = rhythmDungeonIsBoss(floor);
  let lo = Math.floor(n * Math.max(0, depth - 0.2));
  let hi = Math.ceil(n * Math.min(1, depth + 0.15));
  if (boss) { lo = Math.floor(n * Math.max(0.6, depth)); hi = n; }
  lo = Math.min(lo, n - 1); hi = Math.max(hi, lo + 1);
  let band = list.slice(lo, hi);
  if (boss && band.length > 3) {
    // ボスの階は長い曲の上の半分から
    const byLen = [...band].sort((a, b) => b.durationMs - a.durationMs);
    band = byLen.slice(0, Math.max(3, Math.ceil(byLen.length / 2)));
  }
  const r = Number(rand()); const i = Math.min(band.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * band.length)));
  const pick = band[i];
  return { songId: pick.songId, owner: pick.owner, diffId: pick.diffId, level: pick.level, boss };
};

// 強化の数を数える
const rhythmDungeonBoonCount = (boons, id) => (Array.isArray(boons) ? boons.filter((b) => b === id).length : 0);
// 出せる強化(持てる数を超える物・使い残しの引き直しは出さない)
const rhythmDungeonBoonChoices = (state, rand = Math.random) => {
  const boons = Array.isArray(state && state.boons) ? state.boons : [];
  const can = RHYTHM_DUNGEON_BOONS.filter((b) => (!b.v2 || (state && state.v2)) && (!b.max || rhythmDungeonBoonCount(boons, b.id) < b.max));
  const pool = [...can]; const out = [];
  while (pool.length && out.length < RHYTHM_DUNGEON_OFFER_COUNT) {
    const r = Number(rand()); const i = Math.min(pool.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * pool.length)));
    out.push(pool.splice(i, 1)[0].id);
  }
  return out;
};

// 潜り始めの状態
// v2 … 違う遊び(分かれ道・呪い・新しい強化)で潜るか。潜り始めに決め、途中で変えない
const rhythmDungeonNewRun = (courseId, nowMs = Date.now(), dayKey = '', v2 = false) => ({
  // played … 演奏した階の数(歌わない部屋は数えない)。preview … 公開の印の前にデバッグの見る印で潜った回(記録・週間ランキングに入れない・ミハリの指摘)
  ...(v2 ? { v2: true, doors: [], room: null, swap: false, played: 0, ...(RHYTHM_DUNGEON_V2_RELEASE ? {} : { preview: true }) } : {}),
  v: 1, course: rhythmDungeonCourse(courseId).id, startedAt: nowMs, day: String(dayKey || ''),
  floor: 1, cleared: 0, life: RHYTHM_DUNGEON_LIFE, maxLife: RHYTHM_DUNGEON_LIFE, score: 0, boons: [], picksLeft: 0,
  used: [], floors: [], next: null, ended: false, down: false, points: 0, offer: [], assisted: false,
});

// 強化を1つ取る。life200 はその場で上限といまのライフを上げる
const rhythmDungeonTakeBoon = (state, boonId) => {
  const boon = RHYTHM_DUNGEON_BOON_BY_ID[boonId];
  if (!state || !boon || !(state.picksLeft > 0)) return state;
  if (boon.max && rhythmDungeonBoonCount(state.boons, boonId) >= boon.max) return state;
  const next = { ...state, boons: [...state.boons, boonId], picksLeft: state.picksLeft - 1, offer: [] };
  if (boonId === 'life200') { next.maxLife = state.maxLife + 200; next.life = Math.min(next.maxLife, state.life + 200); }
  return next;
};

// 演奏へ渡す値。中のライフは 0〜1000 のまま(ふつうの演奏の決まりをそのまま使う)で、実際のライフを割合に直して渡す
//   startLife … 演奏の始まりの値(0〜1000) / damageScale … ライフの減りに掛ける倍率 / judgeLift … 判定を上げる段の数
const rhythmDungeonPlayConfig = (state) => {
  if (!state) return null;
  const maxLife = Math.max(1, Number(state.maxLife) || RHYTHM_DUNGEON_LIFE);
  const life = Math.max(0, Math.min(maxLife, Number(state.life) || 0));
  const x2 = rhythmDungeonBoonCount(state.boons, 'x2') > 0;
  // 違う遊び: 呪い(重い一打・回復なし)とボス殺し。呪いの無い階・違う遊びでない潜りは今と同じ値
  const curses = state.room && Array.isArray(state.room.curses) ? state.room.curses.filter((c) => RHYTHM_DUNGEON_CURSE_BY_ID[c]) : [];
  const boss = rhythmDungeonIsBoss(state.floor);
  const heavy = curses.includes('heavy') ? RHYTHM_DUNGEON_CURSE_HEAVY : 1;
  const guard = boss && rhythmDungeonBoonCount(state.boons, 'bossguard') > 0 ? 0.5 : 1;
  return {
    startLife: Math.max(1, Math.round(life * RHYTHM_DUNGEON_LIFE / maxLife)),
    damageScale: (RHYTHM_DUNGEON_LIFE / maxLife) * (x2 ? 2 : 1) * heavy * guard,
    judgeLift: Math.min(2, rhythmDungeonBoonCount(state.boons, 'wide')),
    floor: state.floor, boss, boons: [...state.boons],
    ...(curses.length ? { curses, noHeal: curses.includes('noheal') } : {}),
  };
};
// 判定を上げる(演奏の applyJudgment から呼ぶ)。MISS は上げない
const rhythmDungeonLiftJudgment = (judgment, lift) => {
  const n = Number(lift) || 0;
  if (n >= 1 && judgment === 'BAD') return 'GOOD';
  if (n >= 2 && judgment === 'GOOD') return 'GREAT';
  return judgment;
};
// 演奏のライフの変わり方に減りの倍率を掛ける(増えるとき・倍率1は そのまま)。noHeal … 呪い「回復なし」の階は増えない
const rhythmDungeonScaleLife = (before, after, scale, noHeal = false) => {
  if (noHeal === true && after > before) return before;
  const s = Number(scale);
  if (!Number.isFinite(s) || s === 1 || !(after < before)) return after;
  return Math.max(0, before - (before - after) * s);
};

// 階のごほうび(越えた1階ぶん)
const rhythmDungeonFloorReward = (floor) => (rhythmDungeonIsBoss(floor) ? RHYTHM_DUNGEON_REWARD.boss : RHYTHM_DUNGEON_REWARD.floor);
// 呪いの数(いまの階)。呪い1つにつきビートP ×1.5 ぶん(呪い返しで ×2 ぶん)
const rhythmDungeonRoomCurses = (state) => (state && state.room && Array.isArray(state.room.curses) ? state.room.curses.length : 0);
const rhythmDungeonCurseRewardRate = (state) => {
  const n = rhythmDungeonRoomCurses(state);
  if (!n) return 1;
  return 1 + n * (rhythmDungeonBoonCount(state.boons, 'cursebreak') > 0 ? 1 : 0.5);
};
// この階の点数(倍率を掛けた物)
const rhythmDungeonFloorScore = (state, result) => {
  const raw = Math.max(0, Math.floor(Number(result && result.score) || 0));
  const x2 = rhythmDungeonBoonCount(state && state.boons, 'x2') > 0 ? 2 : 1;
  const comboSteps = Math.floor((Number(result && result.maxCombo) || 0) / 100);
  const combo = 1 + 0.05 * comboSteps * rhythmDungeonBoonCount(state && state.boons, 'combo');
  const cursed = rhythmDungeonRoomCurses(state) > 0 && rhythmDungeonBoonCount(state && state.boons, 'cursebreak') > 0 ? 1.5 : 1;
  return Math.floor(raw * x2 * combo * cursed + 1e-9);
};

// 道を選べるか: 開いている曲が10曲以上あること
const RHYTHM_DUNGEON_MIN_SONGS = 10;
// 初級・中級・無限回廊は NORMAL・HARD(いつも開いている)で数えるので、だれでも遊べる。上級は MASTER、HELL の段は HELL が開いた曲が要る
const rhythmDungeonCourseReady = (songs, pickableIds, courseId, unlocked = null) => {
  const c = rhythmDungeonCourse(courseId);
  const need = c.need;
  const n = new Set(rhythmDungeonPool(songs, pickableIds, [need], unlocked).map((p) => p.owner)).size;
  return n >= RHYTHM_DUNGEON_MIN_SONGS;
};

// 1曲終えたあと。endLife … 演奏の終わりのライフ(0〜1000)。戻り値 { state, reward, cleared }
//   クリア: 階を越え、回復80を足し、×2 を外し、強化を選ぶ数を入れる。ごほうびはこの階のぶん(その場で渡す)
//   力尽きた: 潜りは終わり(越えた階は1つ前まで)。ごほうびはもう渡してあるので足さない
const rhythmDungeonAfterFloor = (state, result, endLife, pick = null) => {
  if (!state || state.ended) return { state, reward: 0, cleared: false };
  const cleared = !!result && result.cleared !== false && Number(endLife) > 0;
  const floorScore = rhythmDungeonFloorScore(state, result);
  const row = { floor: state.floor, songId: pick && pick.songId || '', diffId: pick && pick.diffId || '', level: pick && pick.level || 0, score: floorScore, cleared,
    ...(state.room ? { room: state.room.kind, ...(state.room.curses && state.room.curses.length ? { curses: [...state.room.curses] } : {}) } : {}) };
  // アシストモードで遊んだ階が1つでもあれば、その回に印(assisted)。ごほうびは入るが、記録・称号・週間ランキングには入れない(社長 2026-12-10・ふつうの曲と同じ考え)
  const base = { ...state, score: state.score + floorScore, floors: [...state.floors, row], next: null, ...(state.v2 ? { room: null, doors: [], note: '' } : {}), assisted: !!state.assisted || (!!result && result.assist === true) };
  if (!cleared) return { state: { ...base, life: 0, ended: true, down: true }, reward: 0, cleared: false };
  const maxLife = state.maxLife;
  let life = Math.round(Math.max(0, Math.min(RHYTHM_DUNGEON_LIFE, Number(endLife))) * maxLife / RHYTHM_DUNGEON_LIFE);
  const noHeal = !!(state.room && Array.isArray(state.room.curses) && state.room.curses.includes('noheal'));
  if (!noHeal) life = Math.min(maxLife, life + 80 * rhythmDungeonBoonCount(state.boons, 'heal80'));
  if (rhythmDungeonBoonCount(state.boons, 'perfect') > 0 && result && result.fullCombo === true) life = maxLife; // 完璧の加護
  const boons = state.boons.filter((b) => !RHYTHM_DUNGEON_BOON_BY_ID[b] || !RHYTHM_DUNGEON_BOON_BY_ID[b].once);
  const reward = Math.round(rhythmDungeonFloorReward(state.floor) * rhythmDungeonCurseRewardRate(state));
  const floors = rhythmDungeonCourse(state.course).floors;
  // 段の最後の階を越えたら踏破(潜りは終わり・強化は選ばない)
  if (floors > 0 && state.floor >= floors) return { state: { ...base, life: Math.max(1, life), boons, cleared: state.floor, picksLeft: 0, points: state.points + reward, ended: true, down: false, conquered: true, ...(state.v2 ? { played: (Number(state.played) || 0) + 1 } : {}) }, reward, cleared: true };
  const picks = rhythmDungeonIsBoss(state.floor) ? 2 : 1;
  return { state: { ...base, life: Math.max(1, life), boons, cleared: state.floor, floor: state.floor + 1, picksLeft: picks, points: state.points + reward, ...(state.v2 ? { played: (Number(state.played) || 0) + 1 } : {}) }, reward, cleared: true };
};
// 引き直しを使う(次の階の曲を別の曲に)
const rhythmDungeonUseRedraw = (state) => {
  if (!state || rhythmDungeonBoonCount(state.boons, 'redraw') < 1) return state;
  const i = state.boons.indexOf('redraw');
  return { ...state, boons: [...state.boons.slice(0, i), ...state.boons.slice(i + 1)], next: null };
};
// 帰還
const rhythmDungeonRetreat = (state) => (state && !state.ended ? { ...state, ended: true, down: false } : state);

// ---- 保存の形を整える(壊れていても既定へ) ----
const rhythmDungeonWeekKey = (nowMs) => {
  // 月曜4時(日本時間)で切り替わる週の印。日本時間へ寄せ、4時間戻して月曜を週の頭にする
  const t = new Date(Number(nowMs) + 9 * 3600e3 - 4 * 3600e3);
  const day = (t.getUTCDay() + 6) % 7; // 月=0
  const monday = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() - day);
  return new Date(monday).toISOString().slice(0, 10);
};
const rhythmDungeonNormalizeBestRow = (row) => {
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0);
  const r = row && typeof row === 'object' ? row : {};
  return { depth: n(r.depth), score: n(r.score), week: typeof r.week === 'string' ? r.week : '', weekDepth: n(r.weekDepth), weekScore: n(r.weekScore), runs: n(r.runs) };
};
const rhythmDungeonNormalizeBest = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rows = Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map((id) => [id, { ...rhythmDungeonNormalizeBestRow(src[id]), clears: rhythmDungeonNormalizeBestRow({ depth: src[id] && src[id].clears }).depth }]));
  // k … 週間ランキング(無限回廊)へ書くときの持ち主の鍵(端末で作る・24〜128字)。無い・形が違うときは持たない
  return typeof src.k === 'string' && /^[A-Za-z0-9_-]{24,128}$/.test(src.k) ? { ...rows, k: src.k } : rows;
};
// 記録・週間ランキングに入れる深さ。無限回廊の違う遊びの潜りは「演奏した階だけ」(社長 r1211-002)。地図の階の番号(cleared)はそのまま
const rhythmDungeonRecordDepth = (run) => Math.max(0, Math.floor(Number(run && run.v2 && rhythmDungeonIsEndless(run.course) ? run.played : run && run.cleared) || 0));
// 深さ → 合計点の順で比べる
const rhythmDungeonBetter = (aDepth, aScore, bDepth, bScore) => aDepth > bDepth || (aDepth === bDepth && aScore > bScore);
// 終わった潜りを記録へ入れる(通算と今週)。best は整えた後の形
const rhythmDungeonMergeBest = (best, run, nowMs = Date.now()) => {
  const all = rhythmDungeonNormalizeBest(best);
  if (!run || !RHYTHM_DUNGEON_COURSES[run.course]) return all;
  if (run.assisted) return all; // アシストを使った回は記録に入れない
  if (run.preview) return all;  // 公開の前にデバッグの見る印で潜った回も入れない
  const row = all[run.course]; const depth = rhythmDungeonRecordDepth(run); const score = Math.max(0, Math.floor(Number(run.score) || 0));
  const week = rhythmDungeonWeekKey(nowMs);
  const next = { ...row, runs: row.runs + 1, clears: row.clears + (run.conquered ? 1 : 0) };
  if (rhythmDungeonBetter(depth, score, row.depth, row.score)) { next.depth = depth; next.score = score; }
  if (row.week !== week) { next.week = week; next.weekDepth = depth; next.weekScore = score; }
  else if (rhythmDungeonBetter(depth, score, row.weekDepth, row.weekScore)) { next.weekDepth = depth; next.weekScore = score; }
  return { ...all, [run.course]: next };
};
// 潜っている途中の状態。形が合わない・日が変わった物は捨てる(null)
const rhythmDungeonNormalizeRun = (raw, dayKey = '') => {
  if (!raw || typeof raw !== 'object' || raw.v !== 1 || !RHYTHM_DUNGEON_COURSES[raw.course] || raw.ended) return null;
  if (dayKey && raw.day && raw.day !== dayKey) return null;
  const n = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d);
  const boons = Array.isArray(raw.boons) ? raw.boons.filter((b) => RHYTHM_DUNGEON_BOON_BY_ID[b]) : [];
  const maxLife = Math.max(RHYTHM_DUNGEON_LIFE, n(raw.maxLife, RHYTHM_DUNGEON_LIFE));
  return {
    ...rhythmDungeonNewRun(raw.course, n(raw.startedAt, 0), raw.day),
    floor: Math.max(1, Math.floor(n(raw.floor, 1))), cleared: Math.max(0, Math.floor(n(raw.cleared, 0))),
    life: Math.max(1, Math.min(maxLife, n(raw.life, maxLife))), maxLife, score: Math.max(0, Math.floor(n(raw.score, 0))),
    boons, picksLeft: Math.max(0, Math.min(2, Math.floor(n(raw.picksLeft, 0)))),
    used: Array.isArray(raw.used) ? raw.used.filter((s) => typeof s === 'string') : [],
    floors: Array.isArray(raw.floors) ? raw.floors.filter((f) => f && typeof f === 'object').slice(-200) : [],
    next: raw.next && typeof raw.next === 'object' && typeof raw.next.songId === 'string' ? raw.next : null,
    points: Math.max(0, Math.floor(n(raw.points, 0))),
    assisted: raw.assisted === true,
    offer: Array.isArray(raw.offer) ? raw.offer.filter((b) => RHYTHM_DUNGEON_BOON_BY_ID[b]).slice(0, RHYTHM_DUNGEON_OFFER_COUNT) : [],
    ...(raw.v2 === true ? rhythmDungeonNormalizeV2(raw) : {}),
  };
};
// 違う遊びの項目(扉・いまの部屋・前室)。形が違う物は捨てる
const rhythmDungeonNormalizeCurses = (list) => (Array.isArray(list) ? list.filter((c) => RHYTHM_DUNGEON_CURSE_BY_ID[c]).slice(0, 2) : []);
const rhythmDungeonNormalizeV2 = (raw) => {
  const doors = (Array.isArray(raw.doors) ? raw.doors : []).filter((d) => d && typeof d === 'object' && RHYTHM_DUNGEON_ROOMS[d.kind]).slice(0, 3).map((d) => ({
    kind: d.kind,
    ...(d.kind === 'curse' || d.inner === 'curse' ? { curses: rhythmDungeonNormalizeCurses(d.curses) } : {}),
    ...(d.kind === 'mystery' ? { inner: ['normal', 'curse', 'rest'].includes(d.inner) ? d.inner : 'normal' } : {}),
    ...(d.pick && typeof d.pick === 'object' && typeof d.pick.songId === 'string' && typeof d.pick.diffId === 'string' ? { pick: d.pick } : {}),
  }));
  const r = raw.room && typeof raw.room === 'object' && ['normal', 'curse'].includes(raw.room.kind) ? raw.room : null;
  const played = Number.isFinite(Number(raw.played)) ? Math.max(0, Math.min(100000, Math.floor(Number(raw.played)))) : 0;
  return { v2: true, played, ...(raw.preview === true ? { preview: true } : {}), doors, room: r ? { kind: r.kind, mystery: r.mystery === true, curses: rhythmDungeonNormalizeCurses(r.curses) } : null, swap: raw.swap === true, ...(typeof raw.note === 'string' ? { note: raw.note.slice(0, 40) } : {}) };
};
// 初めての印(称号)。ダンジョンの段は 'clear'(初めての踏破)、無限回廊は 10・20・30 階を初めて越えた
const RHYTHM_DUNGEON_TITLE_MARKS = Object.freeze(['clear', 10, 20, 30]);
const rhythmDungeonNormalizeTitles = (raw) => {
  const src = raw && typeof raw === 'object' ? raw : {};
  return Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map((id) => [id, Array.isArray(src[id]) ? src[id].filter((m) => RHYTHM_DUNGEON_TITLE_MARKS.includes(m)) : []]));
};
const rhythmDungeonNewTitles = (titles, run) => {
  const t = rhythmDungeonNormalizeTitles(titles);
  if (!run || !RHYTHM_DUNGEON_COURSES[run.course] || run.assisted || run.preview) return [];
  if (!rhythmDungeonIsEndless(run.course)) return run.conquered && !t[run.course].includes('clear') ? ['clear'] : [];
  return [10, 20, 30].filter((m) => rhythmDungeonRecordDepth(run) >= m && !t[run.course].includes(m));
};

// 今日潜った回数(段ごと)。day が今日でなければ0から
const rhythmDungeonNormalizeDaily = (raw, dayKey) => {
  const src = raw && typeof raw === 'object' && raw.day === dayKey ? raw.counts : null;
  const n = (v) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.floor(Number(v)) : 0);
  return { day: String(dayKey || ''), counts: Object.fromEntries(RHYTHM_DUNGEON_COURSE_IDS.map((id) => [id, n(src && src[id])])) };
};
const rhythmDungeonLeft = (daily, courseId) => Math.max(0, rhythmDungeonCourse(courseId).perDay - ((daily && daily.counts && daily.counts[courseId]) || 0));
const rhythmDungeonUseOne = (daily, courseId) => ({ ...daily, counts: { ...daily.counts, [courseId]: ((daily.counts && daily.counts[courseId]) || 0) + 1 } });

// ===== ビートダンジョンのお話(2026-12-10 社長 r1210-084・089・091。台本の全文は docs/progress/beat-dungeon-story-2026-12-10/story-script.md) =====
// 主になるのは HOME で流れる5話(台本は data/assistants.js の RHYTHM_DUNGEON_STORY_1〜5)。ダンジョンの中は、ボスの階の前の1行と、無限回廊の10階ごとの帯だけ(曲は足さない)。
// 公開の印(2026-12-10 真にした): 偽のあいだは、デバッグの「ビートダンジョンのお話を見る」の印(端末だけ・80-screen-rhythm-dungeon.jsx の rhythmDungeonStoryOpen)を入れた人にしか出さない。
const RHYTHM_DUNGEON_STORY_PUBLIC_RELEASE = true; // 2026-12-10 社長が止め絵と台詞を見て「このまま公開」(r1210-094)
const RHYTHM_DUNGEON_STORY_ID_LIST = Object.freeze(['rhythm_dungeon_story_1', 'rhythm_dungeon_story_2', 'rhythm_dungeon_story_3', 'rhythm_dungeon_story_4', 'rhythm_dungeon_story_5']);
// 次に HOME で流す1話。第1話はだれにでも。第2〜5話は 初級・中級・上級・HELL の初めての踏破(best の clears)のあと。見ていない最初の1話だけを返す(1回に1話)
const rhythmDungeonStoryNextId = (seen, best) => {
  if (!Array.isArray(seen)) return null;
  const idx = RHYTHM_DUNGEON_STORY_ID_LIST.findIndex((id) => !seen.includes(id));
  if (idx < 0) return null;
  if (idx === 0) return RHYTHM_DUNGEON_STORY_ID_LIST[0];
  const row = best && typeof best === 'object' ? best[RHYTHM_DUNGEON_TIER_IDS[idx - 1]] : null;
  return row && Number.isFinite(Number(row.clears)) && Number(row.clears) > 0 ? RHYTHM_DUNGEON_STORY_ID_LIST[idx] : null;
};
// ③ ボスの階の前の1行(ダンジョンは段と階で決まった1行・無限回廊は5階ごとに4人が順に)
const RHYTHM_DUNGEON_STORY_BOSS_LINES = Object.freeze({
  'beginner:5': { who: 'atsu', t: '次はボスだね笑 部屋の主、出てくるかも笑' },
  'middle:5': { who: 'momosuke', t: 'ここの主、さっきより大きい音してない？ w' },
  'middle:10': { who: 'kiki', t: '奥から、重い音がしまつ……。気を引きしめて、でつ' },
  'upper:5': { who: 'mua', t: '影の気配、まぢで近いぢゃん……！' },
  'upper:10': { who: 'atsu', t: 'ここまで来たら、ボスくらい笑って行こ笑' },
  'hell:5': { who: 'kiki', t: 'ここは部屋の中心に近いでつ。曲の音が、体にひびきまつ' },
  'hell:10': { who: 'mua', t: '最後の番人ぢゃん！ ここを越えたら、あの子に会えるかも！' },
});
const RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES = Object.freeze([
  { who: 'mua', t: 'また番人ぢゃん！' },
  { who: 'momosuke', t: '部屋が増えたぶん、番人も増えた？ w' },
  { who: 'kiki', t: '気を引きしめまつ、でつ' },
  { who: 'atsu', t: 'いつもの番人だよ笑 いつも通りいこ笑' },
]);
// ④ 無限回廊の10階ごとの帯(10・20・30・40・50 は決まった文。60 以降は みゅあ→きき→もも→あつ の順にくり返し、100階ごとは4人そろえる)
const RHYTHM_DUNGEON_STORY_MILESTONE_LINES = Object.freeze({
  10: { who: 'kiki', t: 'もう10階でつ……。部屋が、あとから増えているようでつ' },
  20: { who: 'mua', t: '20階！ まぢどこまで続くぢゃん！ ……でも曲、ずっと聞こえる！' },
  30: { who: 'momosuke', t: '30階だって w 部屋、わたしたちが降りるたびに増えてない？' },
  40: { who: 'atsu', t: '40階か笑 ここまで来たら、もう住めそうだよね笑' },
  50: { who: 'mua', t: '50階……！ 緑の子も、どこかで聞いててくれてるかな' },
});
const RHYTHM_DUNGEON_STORY_MILESTONE_POOL = Object.freeze({
  kiki: Object.freeze(['{f}階でつ……。曲は、ずっとやさしいままでつね', '部屋の数を、数えるのをやめまちた。……でも、曲は数えられまつ', 'ここまで潜ったことを、ちゃんと覚えておきたいでつ']),
  momosuke: Object.freeze(['{f}階って w もうただの旅じゃん', 'ねえ、緑の子、どこかで聞いてるかな。聞こえてたらうれしいんだけど', '部屋、増えるの早くない？ w わたしたちが追いつけないじゃん']),
  atsu: Object.freeze(['{f}階笑 ここまで来たら、もう家だね笑', '曲が鳴ってるかぎり、まだ行けるよね笑', '疲れたら帰ればいいしね笑 でも、あと1階だけ笑']),
  mua: Object.freeze(['{f}階！ まぢすごいぢゃん、あたしたち！', 'どこまで続くか分かんないけど、この曲があれば怖くないぢゃん！', '曲、さっきよりちょっと嬉しそうぢゃん？ 気のせいかな']),
});
const RHYTHM_DUNGEON_STORY_MILESTONE_ORDER = Object.freeze(['kiki', 'momosuke', 'atsu', 'mua']); // 60 階から。50 の みゅあ の次は きき
const RHYTHM_DUNGEON_STORY_HUNDRED = Object.freeze([
  { who: 'kiki', t: '{f}階でつ……。みなさんのおかげでつ' },
  { who: 'momosuke', t: '{f}階だって w ここ、もうわたしたちの部屋じゃん' },
  { who: 'atsu', t: '{f}階笑 おつかれ笑' },
  { who: 'mua', t: '全員そろって{f}階ぢゃん！ いえーい！' },
]);
// 地図の上に出す帯。nextFloor … これから潜る階。返すのは { kind:'boss'|'milestone', head, rows:[{who,t}] } か null
const rhythmDungeonStoryBand = (courseId, nextFloor) => {
  const c = RHYTHM_DUNGEON_COURSES[courseId]; const f = Math.floor(Number(nextFloor));
  if (!c || !Number.isFinite(f) || f < 1) return null;
  if (rhythmDungeonIsBoss(f)) {
    const row = c.kind === 'endless' ? RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES[(f / RHYTHM_DUNGEON_BOSS_EVERY - 1) % RHYTHM_DUNGEON_STORY_ENDLESS_BOSS_LINES.length] : RHYTHM_DUNGEON_STORY_BOSS_LINES[`${courseId}:${f}`];
    return row ? { kind: 'boss', head: '', rows: [row] } : null;
  }
  const done = f - 1;
  if (c.kind !== 'endless' || done < 10 || done % 10 !== 0) return null;
  const fill = (t) => String(t).replace('{f}', String(done));
  if (done % 100 === 0) return { kind: 'milestone', head: `${done}階に到達`, rows: RHYTHM_DUNGEON_STORY_HUNDRED.map((r) => ({ who: r.who, t: fill(r.t) })) };
  const fixed = RHYTHM_DUNGEON_STORY_MILESTONE_LINES[done];
  if (fixed) return { kind: 'milestone', head: `${done}階に到達`, rows: [fixed] };
  const n = done / 10; // 6 から
  const who = RHYTHM_DUNGEON_STORY_MILESTONE_ORDER[(n - 6) % RHYTHM_DUNGEON_STORY_MILESTONE_ORDER.length];
  const pool = RHYTHM_DUNGEON_STORY_MILESTONE_POOL[who];
  return { kind: 'milestone', head: `${done}階に到達`, rows: [{ who, t: fill(pool[Math.floor((n - 6) / RHYTHM_DUNGEON_STORY_MILESTONE_ORDER.length) % pool.length]) }] };
};
