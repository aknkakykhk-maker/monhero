// ==================== 無限回廊(ビートダンジョン)の週間ランキングの通信層(2026-12-10・r1209-017) ====================
// 表は rhythm_dungeon_weekly(1人1週1行)。表へは直接書かず、持ち主の鍵を確かめる関数 rhythm_dungeon_weekly_put だけで書く
// (ビートランクの 39-beat-rank-api.jsx と同じ形)。鍵は mh_rhythm_dungeon_best_v1 の k(端末で作る)。
// 既存の rankings などには一切書かない。表や関数がまだ無い環境でも壊れない(無いと分かったら以後アクセスしない)。
// SQL: docs/sql/rhythm-dungeon/RHYTHM_DUNGEON_WEEKLY_APPLY.sql
const RHYTHM_DUNGEON_WEEKLY_TABLE = 'rhythm_dungeon_weekly';
const RHYTHM_DUNGEON_WEEKLY_SELECT = 'breeder_id,week,user_name,icon,profile_frame,depth,score,updated_at';
const RHYTHM_DUNGEON_WEEKLY_SHOW_LIMIT = 100;
let _rhythmDungeonWeeklyUnavailable = false;
const rhythmDungeonWeeklyUnavailable = () => _rhythmDungeonWeeklyUnavailable;
// 装備あり(違う遊び・r1210-102): 表 rhythm_dungeon_weekly_gear と関数 *_gear_put・*_gear_place。素潜りは今の表のまま。
// 無い環境(SQL を流す前)では以後アクセスしない(素潜りとは別の印)。SQL: docs/sql/rhythm-dungeon/RHYTHM_DUNGEON_WEEKLY_GEAR_APPLY.sql
const RHYTHM_DUNGEON_WEEKLY_GEAR_TABLE = 'rhythm_dungeon_weekly_gear';
let _rhythmDungeonWeeklyGearUnavailable = false;
const rhythmDungeonWeeklyNames = (geared) => (geared
  ? { table: RHYTHM_DUNGEON_WEEKLY_GEAR_TABLE, put: 'rhythm_dungeon_weekly_gear_put', place: 'rhythm_dungeon_weekly_gear_place' }
  : { table: RHYTHM_DUNGEON_WEEKLY_TABLE, put: 'rhythm_dungeon_weekly_put', place: 'rhythm_dungeon_weekly_place' });
const rhythmDungeonWeeklyOff = (geared) => (geared ? _rhythmDungeonWeeklyGearUnavailable : _rhythmDungeonWeeklyUnavailable);
const rhythmDungeonWeeklySetOff = (geared) => { if (geared) _rhythmDungeonWeeklyGearUnavailable = true; else _rhythmDungeonWeeklyUnavailable = true; };

const rhythmDungeonWeeklyRow = (row) => ({
  breederId: typeof row.breeder_id === 'string' ? row.breeder_id : '',
  name: typeof row.user_name === 'string' && row.user_name ? row.user_name.slice(0, 40) : 'ブリーダー',
  icon: row.icon ?? null,
  profileFrame: row.profile_frame ?? null,
  depth: Math.max(0, Math.floor(Number(row.depth) || 0)),
  score: Math.max(0, Math.floor(Number(row.score) || 0)),
});
const rhythmDungeonWeeklyTimed = async (url, init) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try { return await fetch(url, { ...init, signal: controller.signal }); } finally { clearTimeout(timer); }
};
const rhythmDungeonWeeklyMissing = (status, body) => status === 404 && /PGRST20[25]|Could not find the (table|function)|does not exist/i.test(String(body || ''));
const rhythmDungeonWeeklyOk = (week) => typeof week === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(week);

// その週の上位100人(深さ → 合計点 → はやく着いた順)。表が無ければ null
const sbFetchRhythmDungeonWeekly = async (week, geared = false) => {
  if (rhythmDungeonWeeklyOff(geared) || !rhythmDungeonWeeklyOk(week) || typeof SUPABASE_URL === 'undefined') return null;
  const names = rhythmDungeonWeeklyNames(geared);
  const url = `${SUPABASE_URL}/rest/v1/${names.table}?select=${RHYTHM_DUNGEON_WEEKLY_SELECT}&week=eq.${week}`
    + `&order=depth.desc,score.desc,updated_at.asc&limit=${RHYTHM_DUNGEON_WEEKLY_SHOW_LIMIT}`;
  const res = await rhythmDungeonWeeklyTimed(url, { headers: SB_HEADERS, cache: 'no-store' });
  const body = await res.text();
  if (!res.ok) {
    if (rhythmDungeonWeeklyMissing(res.status, body)) { rhythmDungeonWeeklySetOff(geared); return null; }
    throw new Error(`${names.table} ${res.status}: ${body || res.statusText}`);
  }
  const rows = JSON.parse(body || '[]');
  return (Array.isArray(rows) ? rows : []).map(rhythmDungeonWeeklyRow);
};

// その週の自分の順位。行が無ければ null
const sbFetchRhythmDungeonWeeklyPlace = async (breederId, week, geared = false) => {
  if (rhythmDungeonWeeklyOff(geared) || typeof breederId !== 'string' || !breederId || !rhythmDungeonWeeklyOk(week) || typeof SUPABASE_URL === 'undefined') return null;
  const res = await rhythmDungeonWeeklyTimed(`${SUPABASE_URL}/rest/v1/rpc/${rhythmDungeonWeeklyNames(geared).place}`,
    { method: 'POST', headers: SB_HEADERS, body: JSON.stringify({ p_id: breederId, p_week: week }) });
  const body = await res.text();
  if (!res.ok) { if (rhythmDungeonWeeklyMissing(res.status, body)) rhythmDungeonWeeklySetOff(geared); return null; }
  const place = Number(JSON.parse(body || 'null'));
  return Number.isFinite(place) && place > 0 ? Math.floor(place) : null;
};

// 自分の行を書く(その週の良い方だけが残る)。返り値: 'ok' | 'bad' | 'locked' | null(表が無い・送れなかった)
const sbPutRhythmDungeonWeekly = async ({ breederId, key, week, name, icon, profileFrame, depth, score, geared = false }) => {
  if (rhythmDungeonWeeklyOff(geared) || typeof breederId !== 'string' || !breederId || typeof key !== 'string' || !key
    || !rhythmDungeonWeeklyOk(week) || typeof SUPABASE_URL === 'undefined') return null;
  const n = (v) => Math.max(0, Math.floor(Number(v) || 0));
  const res = await rhythmDungeonWeeklyTimed(`${SUPABASE_URL}/rest/v1/rpc/${rhythmDungeonWeeklyNames(geared).put}`, {
    method: 'POST', headers: SB_HEADERS,
    body: JSON.stringify({ p_id: breederId, p_key: key, p_week: week, p_name: String(name || '名無しのブリーダー').slice(0, 40),
      p_icon: icon ?? null, p_frame: profileFrame ?? null, p_depth: n(depth), p_score: n(score) }),
  });
  const body = await res.text();
  if (!res.ok) { if (rhythmDungeonWeeklyMissing(res.status, body)) rhythmDungeonWeeklySetOff(geared); return null; }
  try { const v = JSON.parse(body); return typeof v === 'string' ? v : null; } catch (_) { return null; }
};
