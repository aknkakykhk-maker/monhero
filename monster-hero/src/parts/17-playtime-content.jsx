// ==================== 遊びごとのプレイ時間(2027-01-02 社長 r1226-883・884) ====================
// 今までの合計(mh_playtime_v1・17-release… の PLAYTIME)は変えない。同じ所で数えた時間を「いま開いている遊び」にも足すだけ。
//   画面が裏の時・スリープで飛んだ分を数えないのは、合計と同じ(60-app の1つの数え方に乗る)。
// 持ち方: 端末ごとの控えを並べて持つ。書き足すのは自分の端末の控えだけ。
//   mh_playtime_content_v1 … { v:1, b:ブリーダーの番号, d:{ [端末のID]: { s:数え始めた日, c:{ [遊び]: ms } } } }。データ引き継ぎ・クラウドでそのまま移る
//   mhdev_playtime_content_v1 … この端末の控えだけの写し(mh_ で始めないので引き継がれない)。古い控えを戻した時に、この端末で数えた分を減らさないため
//   ★合わせる時は、端末ごと・遊びごとに大きい方を取ってから足す。引き継ぎで同じ控えが何台にもコピーされても、二重に数えず、減りもしない
//   ★端末のID は mhdev_playtime_device_v1 の deviceId(端末ごとに1つ・引き継がれない)を使う
const PLAYTIME_CONTENT_RELEASE = true; // 記録の画面・フレンドの詳細に出すか(2027-01-02 社長 r1226-896「この形で進める」)。偽にすると、数えるだけで、送らない・読まない・出さない
const PLAYTIME_CONTENT_KEY = 'mh_playtime_content_v1';
const PLAYTIME_CONTENT_DEVICE_KEY = 'mhdev_playtime_content_v1';
const PLAYTIME_CONTENT_ID_RE = /^[a-z][a-zA-Z0-9]{1,23}$/;
const PLAYTIME_CONTENT_MAX = 40, PLAYTIME_CONTENT_DEVICE_MAX = 30;
// 遊びの表。★新しい遊びは、ここに1行足すだけで、数える・記録に出す・フレンドに見せるの全部に入る
//   at(s) … いまその遊びを開いているか。上から順に見て、最初に当たった行に数える(借りた画面があるので、細かい遊びほど上)
//     s = { screen:画面, novel:事件簿, success:モンサク, story:ビートクエストのお話, raid:レイドの戦い, raidRhythm / raidCard:レイドの曲えらび・カード, play:演奏の呼び出し元, endless:無限回廊, questTitle / rush:ビートクエストの題の画面・ラッシュ }
//   art … 札に敷く絵 [絵, 見せる所]。2つ目が空なら、切り抜きの絵として右に置く。絵が無い遊びは [] でよい(石の地だけ)
//   open() … その遊びが出ている版か。偽なら名前を出さず、時間は「そのほか」へ入れる(書いていない行はいつも出す)
const PLAYTIME_CONTENTS = Object.freeze([
  { id: 'case', label: 'モンヒロ事件簿', art: ['images/home-refresh/home/case-scene.webp', '50% 40%'], at: (s) => s.novel || s.screen === 'CASE_RECORDS', open: () => typeof casebookCasesAt === 'function' && casebookCasesAt().length > 0 },
  { id: 'success', label: 'モンヒロサクセス', art: ['images/home-refresh/scenes/success.webp', '40% 52%'], at: (s) => s.success, open: () => typeof msxReleased === 'function' && msxReleased() },
  { id: 'raid', label: 'レイドバトル', art: ['images/raid/jack-icon.png', ''], at: (s) => /^RAID_JACK(_PREP)?$/.test(s.screen) || (s.raid && /^(BATTLE$|WAVE_|REWARD_|UPGRADE_|CHAMPION)/.test(s.screen)) || (s.raidRhythm && /^RHYTHM_/.test(s.screen)) || (s.raidCard && /^CARD_/.test(s.screen)) },
  { id: 'quest', label: 'ビートクエスト', art: ['images/ui/beat-quest-title/hill.webp', '50% 52%'], at: (s) => s.screen === 'RHYTHM_QUEST' || s.questTitle || s.story || (s.rush && /^RHYTHM_/.test(s.screen)) || (s.screen === 'RHYTHM_PLAY' && s.play === 'quest'), open: () => typeof beatQuestOpen === 'function' && beatQuestOpen() },
  { id: 'endless', label: '無限回廊', art: ['images/story-bg/dark_void.jpg', '50% 45%'], at: (s) => s.screen === 'RHYTHM_ENDLESS' || (s.screen === 'RHYTHM_PLAY' && s.play === 'dungeon' && s.endless), open: () => typeof rhythmDungeonOpen === 'function' && rhythmDungeonOpen() },
  { id: 'dungeon', label: 'ビートダンジョン', art: ['images/story-bg/bq_whisper_cave.webp', '50% 48%'], at: (s) => s.screen === 'RHYTHM_DUNGEON' || (s.screen === 'RHYTHM_PLAY' && s.play === 'dungeon'), open: () => typeof rhythmDungeonOpen === 'function' && rhythmDungeonOpen() },
  { id: 'beat', label: 'モンヒロビート', art: ['images/home-refresh/scenes/beat.webp', '92% 60%'], at: (s) => /^RHYTHM_/.test(s.screen) },
  { id: 'card', label: 'MFバトルカード', art: ['images/home-refresh/scenes/card.webp', '50% 45%'], at: (s) => /^CARD_/.test(s.screen) },
  { id: 'battle', label: 'モンヒロバトル', art: ['images/home-refresh/home/arena.webp', '60% 55%'], at: (s) => s.screen !== 'BATTLE_SCORE_RANKING' && /^(BATTLE|PICK_|QUICK_|SKIP_|WAVE_|UPGRADE_|REWARD_|CHAMPION|EXTREME_|SPECIES_CHALLENGE_SELECT|AUTO_)/.test(s.screen) },
  { id: 'other', label: 'そのほか', art: ['images/story-bg/monhero_plaza.jpg', '50% 42%'], at: () => true },
]);
const playtimeContentIsOpen = (row) => { try { return !row.open || row.open() === true; } catch (error) { return false; } };
// いま開いている遊びの番号。ホーム・助手ライフ・マーケットなどは other
const playtimeContentOf = (state) => {
  const s = { ...(state || {}), screen: String((state && state.screen) || '') };
  const hit = PLAYTIME_CONTENTS.find((row) => { try { return !!row.at(s); } catch (error) { return false; } });
  return hit ? hit.id : 'other';
};
// 1台ぶんの控え { s, c }。壊れた値・知らない形は捨てる。知らない番号(新しい版で足した遊び)は、形が合えば残す
const normalizePlaytimeContentRow = (raw) => {
  const c = {}, from = raw && typeof raw === 'object' && raw.c && typeof raw.c === 'object' && !Array.isArray(raw.c) ? raw.c : {};
  Object.keys(from).filter((id) => PLAYTIME_CONTENT_ID_RE.test(id)).slice(0, PLAYTIME_CONTENT_MAX).forEach((id) => { const ms = typeof from[id] === 'number' ? from[id] : NaN; if (Number.isFinite(ms) && ms > 0) c[id] = ms; });
  return { s: playtimeDayValue(raw && raw.s), c };
};
// 全部の控え { b, d }。b(ブリーダーの番号)が今の人とちがう控えは使わない(同じ端末に別の人のデータを入れた時、前の人の時間を足さない)
const normalizePlaytimeContent = (raw, breederId = '') => {
  const value = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}, b = typeof value.b === 'string' ? value.b : '', d = {};
  if (b && breederId && b !== breederId) return { b: breederId, d };
  const rows = value.d && typeof value.d === 'object' && !Array.isArray(value.d) ? value.d : {};
  Object.keys(rows).filter((id) => PLAYTIME_DEVICE_ID_RE.test(id)).slice(0, PLAYTIME_CONTENT_DEVICE_MAX).forEach((id) => { d[id] = normalizePlaytimeContentRow(rows[id]); });
  return { b: breederId || b, d };
};
const playtimeContentDayMin = (a, b) => (a && b ? (a < b ? a : b) : a || b || null);
// 同じ端末の控えどうしを合わせる(遊びごとに大きい方)
const mergePlaytimeContentRow = (a, b) => {
  const x = normalizePlaytimeContentRow(a), y = normalizePlaytimeContentRow(b), c = { ...x.c };
  Object.keys(y.c).forEach((id) => { c[id] = Math.max(c[id] || 0, y.c[id]); });
  return { s: playtimeContentDayMin(x.s, y.s), c };
};
// 控えの並び { 端末: 控え } をいくつでも合わせる(端末の中の分・サーバーの分)
const mergePlaytimeContentRows = (...lists) => {
  const out = {};
  lists.forEach((rows) => { if (rows && typeof rows === 'object') Object.keys(rows).filter((id) => PLAYTIME_DEVICE_ID_RE.test(id)).forEach((id) => { out[id] = mergePlaytimeContentRow(out[id], rows[id]); }); });
  return out;
};
// 遊んだ分を、いまの遊びへ足す。足す時間は合計と同じ値を呼ぶ側から渡す
const advancePlaytimeContent = (row, id, deltaMs, now = Date.now()) => {
  const base = normalizePlaytimeContentRow(row), delta = Number(deltaMs);
  if (!(Number.isFinite(delta) && delta > 0) || !PLAYTIME_CONTENT_ID_RE.test(String(id || ''))) return base;
  return { s: base.s || playtimeDayKey(now), c: { ...base.c, [id]: (base.c[id] || 0) + delta } };
};
// 起動の時: 保存してある控え(mh_)・この端末の写し(mhdev_)・読み込む前に数えた分(early)を1つにする
const startPlaytimeContent = ({ saved, copy, early, deviceId, breederId = '' }) => {
  const all = normalizePlaytimeContent(saved, breederId), id = PLAYTIME_DEVICE_ID_RE.test(String(deviceId || '')) ? deviceId : '';
  const mine = copy && typeof copy === 'object' && copy.id === id && (!copy.b || !breederId || copy.b === breederId) ? copy : null;
  let own = mergePlaytimeContentRow(all.d[id], mine);
  const first = normalizePlaytimeContentRow(early);
  Object.keys(first.c).forEach((key) => { own = { ...own, c: { ...own.c, [key]: (own.c[key] || 0) + first.c[key] } }; });
  const rest = { ...all.d }; delete rest[id];
  return { id, b: all.b, own: { s: playtimeContentDayMin(own.s, first.s), c: own.c }, rest };
};
const playtimeContentRowsOf = (state) => ({ ...((state && state.rest) || {}), ...(state && state.id ? { [state.id]: normalizePlaytimeContentRow(state.own) } : {}) });
const playtimeContentRound = (row) => ({ s: row.s, c: Object.fromEntries(Object.keys(row.c).map((id) => [id, Math.round(row.c[id])])) });
const playtimeContentSaved = (state) => { const rows = playtimeContentRowsOf(state); return { v: 1, b: state.b || '', d: Object.fromEntries(Object.keys(rows).map((id) => [id, playtimeContentRound(rows[id])])) }; };
const loadPlaytimeContentCopy = (storage) => { try { const raw = JSON.parse(storage.getItem(PLAYTIME_CONTENT_DEVICE_KEY) || 'null'); return raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : null; } catch (error) { return null; } };
const savePlaytimeContentCopy = (storage, state) => {
  if (!state || !state.id) return false;
  try { storage.setItem(PLAYTIME_CONTENT_DEVICE_KEY, JSON.stringify({ v: 1, id: state.id, b: state.b || '', ...playtimeContentRound(normalizePlaytimeContentRow(state.own)) })); return true; } catch (error) { return false; }
};
// 画面に出す形。rows={ 端末: 控え } / totalMs=今までの合計。before=分けて数えていなかった分(合計との差)・since=数え始めた日
//   list … 出ている遊びだけを長い順に(そのほかは最後)。出ていない遊び・知らない番号の時間は、そのほかへ入れる
const playtimeContentView = (rows, totalMs) => {
  const sum = {}; let since = null;
  Object.keys(rows || {}).forEach((device) => { const row = normalizePlaytimeContentRow(rows[device]); since = playtimeContentDayMin(since, row.s); Object.keys(row.c).forEach((id) => { sum[id] = (sum[id] || 0) + row.c[id]; }); });
  const shown = PLAYTIME_CONTENTS.filter((row) => row.id !== 'other' && playtimeContentIsOpen(row)), names = new Set(shown.map((row) => row.id));
  const counted = Object.values(sum).reduce((a, ms) => a + ms, 0), other = Object.keys(sum).reduce((a, id) => (names.has(id) ? a : a + sum[id]), 0);
  const list = shown.map((row) => ({ id: row.id, label: row.label, ms: sum[row.id] || 0 })).sort((a, b) => b.ms - a.ms);
  // 古い控えを戻すと、今までの合計より遊びの足し算の方が大きいことがある。画面の合計(total)は大きい方(保存してある合計は書き換えない)
  const total = Math.max(counted, Number.isFinite(Number(totalMs)) ? Number(totalMs) : 0);
  return { list: [...list, { id: 'other', label: PLAYTIME_CONTENTS.find((row) => row.id === 'other').label, ms: other }], counted, total, before: total - counted, since };
};
const playtimeContentDayText = (day) => { const m = /^\d{4}-(\d{2})-(\d{2})$/.exec(String(day || '')); return m ? `${Number(m[1])}月${Number(m[2])}日` : ''; };
