const MONSUC_RANK_SENT_KEY = 'mh_monsuc_rank_sent_v1';
const MONSUC_RANK_QUEUE_KEY = 'mh_monsuc_rank_queue_v1';
const MONSUC_RANK_PENDING_KEY = 'mh_monsuc_rank_pending_v1';
const MONSUC_RANK_MIGRATED_KEY = 'mh_monsuc_rank_pending_migrated_v1';
const MONSUC_RANK_PENDING_B4_KEY = 'mh_monsuc_rank_pending_beta4_v1';
const MONSUC_RANK_SENT_B4_KEY = 'mh_monsuc_rank_sent_beta4_v1';
const MONSUC_RANK_PENDING_MAX = 50;
const MONSUC_RANK_SENT_MAX = 50;
const MONSUC_RANK_QUEUE_MAX = 5;
const MONSUC_RANK_TIMEOUT_MS = 12000;
const MONSUC_RANK_LIMIT_ALL = 100;
const MONSUC_RANK_LIMIT_LINEAGE = 50;
const MONSUC_RANK_STAT_KEYS = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const MONSUC_RANK_STAT_LABEL = {
  life: '❤️ライフ',
  pow: '🏋️ちから',
  wise: '📖かしこさ',
  hit: '🎯命中',
  eva: '👣回避',
  tough: '🛡️丈夫さ'
};
const MONSUC_RANK_GRADE_COLOR = {
  M: '#f472b6',
  SSS: '#f472b6',
  SS: '#fb923c',
  S: '#fbbf24',
  A: '#f472b6',
  B: '#a78bfa',
  C: '#38bdf8',
  D: '#94a3b8',
  E: '#94a3b8',
  F: '#94a3b8',
  G: '#94a3b8'
};
const MONSUC_RANK_REASON_TEXT = Object.freeze({
  off: 'ランキングは準備中です',
  network: 'つながりませんでした。次に開いたときにもう1度送ります',
  busy: '少し待ってから送り直します',
  bad: 'この記録はランキングに載せられませんでした',
  locked: 'この端末ではランキングに送れません',
  over_cap: 'この記録はランキングに載せられませんでした',
  skip: 'この育成はランキングの対象外です',
  no_id: 'この端末ではまだ送れません'
});
const monsucRankReasonText = reason => MONSUC_RANK_REASON_TEXT[reason] || MONSUC_RANK_REASON_TEXT.network;
const monsucRankOn = () => typeof RELEASE_FLAGS !== 'undefined' && !!RELEASE_FLAGS && RELEASE_FLAGS.monheroSuccess === true;
const monsucRankNum = (v, d = 0) => Number.isFinite(Number(v)) && v !== null && v !== '' ? Number(v) : d;
const monsucRankClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const monsucRankLineageOf = species => {
  const m = typeof MONSTER_LINEAGE_MAP !== 'undefined' && MONSTER_LINEAGE_MAP ? MONSTER_LINEAGE_MAP[species] : null;
  return m && typeof m.main === 'string' ? m.main : 'unknown';
};
const monsucRankLineageName = id => {
  const l = typeof MONSTER_LINEAGES !== 'undefined' && MONSTER_LINEAGES ? MONSTER_LINEAGES[id] : null;
  return l && l.name ? l.name : '？？？';
};
const monsucRankVersionOk = (beta, version) => {
  if (beta === 4) return Number.isInteger(version) && version >= 10 && version <= 1000;
  return [1, 2, 3].includes(beta) && Number.isInteger(version) && version >= 1 && version <= 9;
};
const monsucRankMonOf = species => {
  if (typeof species !== 'string' || typeof ALL_PLAYER_MONSTERS === 'undefined' || !ALL_PLAYER_MONSTERS || typeof ALL_PLAYER_MONSTERS !== 'object') return null;
  const m = Object.prototype.hasOwnProperty.call(ALL_PLAYER_MONSTERS, species) ? ALL_PLAYER_MONSTERS[species] : null;
  return m && typeof m === 'object' ? m : null;
};
const monsucRankDyeOf = dye => Array.isArray(dye) ? dye.slice(0, 6).map(c => typeof c === 'string' && c.length <= 40 ? c : null) : null;
const monsucRankTechDetailOf = v => {
  if (!Array.isArray(v)) return null;
  const out = [];
  const seen = new Set();
  for (const e of v.slice(0, 99)) {
    if (!e || typeof e !== 'object') continue;
    const id = typeof e.id === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(e.id) ? e.id : null;
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({
      id,
      m: monsucRankClamp(Math.round(monsucRankNum(e.m)), 0, 100)
    });
  }
  return out.length ? out : null;
};
const monsucRankCapDetailOf = v => {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return null;
  const out = {};
  for (const k of MONSUC_RANK_STAT_KEYS) {
    const n = monsucRankNum(v[k], NaN);
    if (!Number.isFinite(n)) return null;
    out[k] = monsucRankClamp(Math.round(n), 999, 99999);
  }
  return out;
};
const monsucRankAptDetailOf = v => {
  if (!Array.isArray(v) || v.length !== 4) return null;
  return v.every(g => MONSUC_RANK_APT.includes(g)) ? v.slice() : null;
};
const monsucRankTailOf = rawId => {
  let tail = String(rawId === undefined || rawId === null ? '' : rawId).replace(/[^A-Za-z0-9]/g, '').slice(-32);
  if (tail.length < 6) tail = (tail + '000000').slice(0, 6);
  return tail;
};
const monsucRankRunId = (owner, rawId) => `${owner}-${monsucRankTailOf(rawId)}`;
const monsucRankSentHas = (sentList, rawId) => {
  const t = monsucRankTailOf(rawId);
  return sentList.some(id => typeof id === 'string' && id.endsWith(`-${t}`));
};
const monsucRankSentKey = beta => beta === 4 ? MONSUC_RANK_SENT_B4_KEY : MONSUC_RANK_SENT_KEY;
const monsucRankPendingKey = beta => beta === 4 ? MONSUC_RANK_PENDING_B4_KEY : MONSUC_RANK_PENDING_KEY;
const monsucRankSentList = async beta => {
  try {
    const v = await storeGet(monsucRankSentKey(beta), [], false);
    return Array.isArray(v) ? v.filter(x => typeof x === 'string').slice(-MONSUC_RANK_SENT_MAX) : [];
  } catch (_) {
    return [];
  }
};
const monsucRankMarkSent = async (runId, beta) => {
  const list = await monsucRankSentList(beta);
  if (list.includes(runId)) return;
  try {
    await storeSet(monsucRankSentKey(beta), list.concat([runId]).slice(-MONSUC_RANK_SENT_MAX), false);
  } catch (_) {}
};
const monsucRankQueue = async () => {
  try {
    const v = await storeGet(MONSUC_RANK_QUEUE_KEY, [], false);
    return Array.isArray(v) ? v.filter(x => x && typeof x === 'object' && typeof x.run_id === 'string').slice(-MONSUC_RANK_QUEUE_MAX) : [];
  } catch (_) {
    return [];
  }
};
const monsucRankQueueSave = async list => {
  try {
    await storeSet(MONSUC_RANK_QUEUE_KEY, list.slice(-MONSUC_RANK_QUEUE_MAX), false);
  } catch (_) {}
};
const monsucRankPendingList = async beta => {
  try {
    const v = await storeGet(monsucRankPendingKey(beta), [], false);
    return Array.isArray(v) ? v.filter(x => x && typeof x === 'object' && typeof x.raw_id === 'string' && (!x.run_id || typeof x.run_id === 'string') && beta === 4 === (x.rank_beta === 4) && monsucRankVersionOk(x.rank_beta === undefined ? 1 : x.rank_beta, x.engine_version === undefined ? 1 : x.engine_version)).slice(-MONSUC_RANK_PENDING_MAX) : [];
  } catch (_) {
    return [];
  }
};
const monsucRankPendingSave = async (list, beta) => {
  try {
    await storeSet(monsucRankPendingKey(beta), list.slice(-MONSUC_RANK_PENDING_MAX), false);
  } catch (_) {}
};
const monsucRankPendingDrop = async (rawId, beta) => {
  const t = monsucRankTailOf(rawId);
  const list = await monsucRankPendingList(beta);
  const next = list.filter(x => monsucRankTailOf(x.raw_id) !== t);
  if (next.length !== list.length) await monsucRankPendingSave(next, beta);
};
let monsucRankMigratedCache = false;
const monsucRankMigrate = async () => {
  if (monsucRankMigratedCache) return;
  monsucRankMigratedCache = true;
  try {
    if (await storeGet(MONSUC_RANK_MIGRATED_KEY, false, false)) return;
    const queue = await monsucRankQueue();
    if (queue.length) {
      const sent = await monsucRankSentList();
      const pending = await monsucRankPendingList();
      const have = new Set(pending.map(x => monsucRankTailOf(x.raw_id)));
      for (const q of queue) {
        const tail = q.run_id.slice(q.run_id.lastIndexOf('-') + 1);
        if (sent.includes(q.run_id) || have.has(tail)) continue;
        pending.push({
          ...q,
          raw_id: tail
        });
        have.add(tail);
      }
      await monsucRankPendingSave(pending);
    }
    await storeSet(MONSUC_RANK_MIGRATED_KEY, true, false);
  } catch (_) {}
};
const monsucRankPendingCount = async () => {
  await monsucRankMigrate();
  return (await monsucRankPendingList()).length + (await monsucRankPendingList(4)).length;
};
const monsucRankStatusOf = async (rawId, beta) => {
  if (beta !== 4) await monsucRankMigrate();
  const t = monsucRankTailOf(rawId);
  for (const group of beta == null ? [1, 4] : [beta]) {
    if (monsucRankSentHas(await monsucRankSentList(group), rawId)) return 'sent';
    if ((await monsucRankPendingList(group)).some(x => monsucRankTailOf(x.raw_id) === t)) return 'pending';
  }
  return null;
};
const MONSUC_RANK_B2_AIDS = Object.freeze(['mua']);
const monsucRankB3Ok = run => {
  if (!run || run.afit !== 1 || run.hp3 !== 1 || run.uk3 !== 1) return false;
  const ax = !!(run.ax3 && typeof run.ax3 === 'object' && !Array.isArray(run.ax3));
  if (run.aid === 'mua') return ax && run.mh05 === 1 && run.ar3 === undefined;
  if (run.aid === 'kiki') return ax && run.mh05 === undefined && run.ar3 === undefined;
  if (run.aid === 'atsu') return run.ar3 === 1 && !ax && run.mh05 === undefined;
  return false;
};
const monsucRankB3Rel = () => typeof msxBeta3Rel === 'function' && msxBeta3Rel();
const monsucRankBetaNow = () => typeof msxBeta4Rel === 'function' && msxBeta4Rel() ? 4 : monsucRankB3Rel() ? 3 : 2;
const monsucRankBetaTabs = () => [4, 3, 2, 1].slice(4 - monsucRankBetaNow());
const MONSUC_RANK_APT = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'S+', 'SS', 'SS+', 'M'];
const monsucRankRowOf = ({
  owner,
  run,
  ev,
  name,
  colors,
  userName
}) => {
  if (!run || typeof run !== 'object' || run.rankInvalid === 1) return null;
  if (!['done', 'lost'].includes(run.over) && run.retired !== true) return null;
  if (run.over === 'gameover') return null;
  const beta = run.rankBeta === undefined ? 1 : run.rankBeta;
  const version = run.v === undefined ? 1 : run.v;
  if (!monsucRankVersionOk(beta, version)) return null;
  if (beta === 3 || beta === 4) {
    if (!monsucRankB3Ok(run)) return null;
  } else {
    if (run.afit !== undefined) return null;
    if (run.mh05 !== undefined) return null;
    if (run.hp3 !== undefined) return null;
    if (run.ax3 !== undefined) return null;
    if (run.uk3 !== undefined) return null;
    if (run.ar3 !== undefined) return null;
    if (typeof run.aid === 'string' && !MONSUC_RANK_B2_AIDS.includes(run.aid)) return null;
  }
  const st = run.stats && typeof run.stats === 'object' ? run.stats : {};
  const stats = {};
  MONSUC_RANK_STAT_KEYS.forEach(k => {
    stats[k] = monsucRankClamp(Math.round(monsucRankNum(st[k])), 0, 99999);
  });
  const rows = ev && Array.isArray(ev.techRows) ? ev.techRows : null;
  const techs = rows ? rows.slice(0, 99).map(x => ({
    r: monsucRankClamp(Math.round(monsucRankNum(x && x.r, 1)), 1, 5),
    a: MONSUC_RANK_APT.includes(x && x.a) ? x.a : 'C'
  })) : (Array.isArray(run.techs) ? run.techs : []).slice(0, 8).map(t => monsucRankClamp(Math.round(monsucRankNum(run.mastery && run.mastery[t])), 0, 100));
  const species = typeof run.species === 'string' && /^[A-Za-z]{2,32}$/.test(run.species) ? run.species : null;
  if (!species) return null;
  const e = ev && typeof ev === 'object' ? ev : {};
  const dyeOk = monsucRankDyeOf(colors) || [];
  const tech_detail = monsucRankTechDetailOf((Array.isArray(run.techs) ? run.techs : []).map(id => ({
    id,
    m: run.mastery && run.mastery[id]
  })));
  const SUC = monsucRankSuc();
  const cap_detail = monsucRankCapDetailOf(SUC && typeof SUC.statCapOf === 'function' ? Object.fromEntries(MONSUC_RANK_STAT_KEYS.map(k => [k, SUC.statCapOf(run, k)])) : run.cap && typeof run.cap === 'object' ? Object.fromEntries(MONSUC_RANK_STAT_KEYS.map(k => [k, Math.max(999, monsucRankNum(run.cap[k], 999))])) : null);
  const apt_detail = monsucRankAptDetailOf(SUC && typeof SUC.aptGradesOf === 'function' ? SUC.aptGradesOf(run) : null);
  return {
    run_id: monsucRankRunId(owner, run.id),
    user_name: String(userName || '').slice(0, 40),
    child_name: String(name || '').slice(0, 24),
    species,
    lineage: monsucRankLineageOf(species),
    dye: dyeOk,
    stats,
    techs,
    tech_detail,
    cap_detail,
    apt_detail,
    lv: monsucRankClamp(Math.round(monsucRankNum(e.lv !== undefined ? e.lv : run.lv, 1)), 1, 99),
    loyal: monsucRankClamp(Math.round(monsucRankNum(e.loyal)), 0, 100),
    pop: monsucRankClamp(Math.round(monsucRankNum(e.pop !== undefined ? e.pop : run.pop)), 0, 100),
    engine_version: version,
    rank_beta: beta,
    coach: typeof run.aid === 'string' && /^[a-z]{1,16}$/.test(run.aid) ? run.aid : null
  };
};
const monsucRankPost = async (owner, key, row) => {
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), MONSUC_RANK_TIMEOUT_MS) : null;
  try {
    const rpc = row.rank_beta === 4 ? 'monsuc_rank_submit_beta4' : row.rank_beta === 3 ? 'monsuc_rank_submit_beta3' : row.rank_beta === 2 ? 'monsuc_rank_submit_beta2' : 'monsuc_rank_submit';
    const r = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${rpc}`, {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify({
        p_owner: owner,
        p_key: key,
        p_row: row
      }),
      signal: ac ? ac.signal : undefined
    });
    if (!r.ok) return {
      ok: false,
      reason: 'network'
    };
    let j = null;
    try {
      j = await r.json();
    } catch (_) {
      j = null;
    }
    if (!j || typeof j !== 'object') return {
      ok: false,
      reason: 'network'
    };
    return j;
  } catch (_) {
    return {
      ok: false,
      reason: 'network'
    };
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const MONSUC_RANK_ROW_KEYS = ['run_id', 'user_name', 'child_name', 'species', 'lineage', 'dye', 'stats', 'techs', 'tech_detail', 'cap_detail', 'apt_detail', 'lv', 'loyal', 'pop', 'engine_version', 'rank_beta', 'coach'];
const monsucRankCleanRow = e => {
  const r = {};
  for (const k of MONSUC_RANK_ROW_KEYS) r[k] = e[k];
  return r;
};
const monsucRankSendPending = async (me, entry) => {
  const row = monsucRankCleanRow(entry);
  if (!row.run_id) row.run_id = monsucRankRunId(me.owner, entry.raw_id);
  const r = await monsucRankPost(me.owner, me.key, row);
  if (r.ok) {
    await monsucRankMarkSent(row.run_id, row.rank_beta);
    await monsucRankPendingDrop(entry.raw_id, row.rank_beta);
    return {
      ok: true,
      power: r.power,
      grade: r.grade,
      placeAll: r.place_all || null,
      placeLineage: r.place_lineage || null,
      lineage: row.lineage
    };
  }
  if (['bad', 'over_cap', 'locked'].includes(r.reason)) await monsucRankPendingDrop(entry.raw_id, row.rank_beta);
  return {
    ok: false,
    reason: r.reason || 'network'
  };
};
const monsucRankUserName = async () => {
  try {
    return String((await storeGet('mh_breeder_name', '', false)) || '');
  } catch (_) {
    return '';
  }
};
const monsucRankSubmit = async ({
  run,
  ev,
  name,
  colors,
  debug
} = {}) => {
  try {
    if (!monsucRankOn()) return {
      ok: false,
      reason: 'off'
    };
    if (debug) return {
      ok: false,
      reason: 'skip'
    };
    const draft = monsucRankRowOf({
      owner: '',
      run,
      ev,
      name,
      colors,
      userName: await monsucRankUserName()
    });
    if (!draft) return {
      ok: false,
      reason: 'skip'
    };
    const beta = draft.rank_beta;
    if (beta !== 4) await monsucRankMigrate();
    const rawId = String(run.id);
    if (monsucRankSentHas(await monsucRankSentList(beta), rawId)) return {
      ok: false,
      reason: 'skip'
    };
    const pending = await monsucRankPendingList(beta);
    let entry = pending.find(x => monsucRankTailOf(x.raw_id) === monsucRankTailOf(rawId));
    if (!entry) {
      entry = {
        ...draft,
        run_id: null,
        raw_id: rawId
      };
      await monsucRankPendingSave(pending.concat([entry]), beta);
    }
    const me = typeof masmonPvpSelf === 'function' ? await masmonPvpSelf(true) : null;
    if (!me) return {
      ok: false,
      reason: 'no_id',
      pending: true
    };
    if (entry.run_id && !entry.run_id.startsWith(`${me.owner}-`)) return {
      ok: false,
      reason: 'no_id',
      pending: true
    };
    const r = await monsucRankSendPending(me, entry);
    return r.ok ? r : {
      ...r,
      pending: !['bad', 'over_cap', 'locked'].includes(r.reason)
    };
  } catch (_) {
    return {
      ok: false,
      reason: 'network',
      pending: true
    };
  }
};
const monsucRankFlush = async preferredBeta => {
  try {
    if (!monsucRankOn()) return {
      ok: false,
      reason: 'off'
    };
    await monsucRankMigrate();
    let me = null;
    for (const group of preferredBeta === 4 ? [4, 1] : [1, 4]) {
      const pending = await monsucRankPendingList(group);
      if (!pending.length) continue;
      const sent = await monsucRankSentList(group);
      const rest = pending.filter(x => !(x.run_id && sent.includes(x.run_id)) && !monsucRankSentHas(sent, x.raw_id));
      let changed = rest.length !== pending.length;
      if (!me && rest.length && typeof masmonPvpSelf === 'function') me = await masmonPvpSelf(true);
      let target = null;
      if (me) {
        for (const e of rest) {
          if (e.run_id && !e.run_id.startsWith(`${me.owner}-`)) {
            if (!e.held) {
              e.held = true;
              changed = true;
            }
            continue;
          }
          target = e;
          break;
        }
      }
      if (changed) await monsucRankPendingSave(rest, group);
      if (!rest.length) continue;
      if (!me) break;
      if (!target) continue;
      const r = await monsucRankSendPending(me, target);
      return {
        ...r,
        left: await monsucRankPendingCount()
      };
    }
    const left = await monsucRankPendingCount();
    return left ? {
      ok: false,
      reason: 'no_id',
      left
    } : {
      ok: true,
      left: 0
    };
  } catch (_) {
    return {
      ok: false,
      reason: 'network'
    };
  }
};
const MONSUC_RANK_COLS_V7 = 'run_id,user_name,child_name,species,lineage,dye,stats,tech_count,lv,power,grade,place,loyal,pop,techs,tech_detail,cap_detail,apt_detail,coach';
const MONSUC_RANK_COLS = 'run_id,user_name,child_name,species,lineage,dye,stats,tech_count,lv,power,grade,place,loyal,pop,techs,tech_detail,cap_detail,apt_detail';
const MONSUC_RANK_COLS_V5 = 'run_id,user_name,child_name,species,lineage,dye,stats,tech_count,lv,power,grade,place,loyal,pop,techs,tech_detail';
const MONSUC_RANK_COLS_LEGACY = 'run_id,user_name,child_name,species,lineage,dye,stats,tech_count,lv,power,grade,place';
const MONSUC_RANK_COLS_TRY = [MONSUC_RANK_COLS_V7, MONSUC_RANK_COLS, MONSUC_RANK_COLS_V5, MONSUC_RANK_COLS_LEGACY];
const monsucRankGet = async (path, withCount) => {
  try {
    const headers = withCount ? {
      ...SB_HEADERS,
      Prefer: 'count=exact'
    } : SB_HEADERS;
    const r = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      headers,
      cache: 'no-store'
    });
    if (!r.ok) return null;
    const rows = await r.json();
    if (!Array.isArray(rows)) return null;
    let total = null;
    if (withCount) {
      const m = /\/(\d+)$/.exec(r.headers.get('content-range') || '');
      total = m ? Number(m[1]) : null;
    }
    return {
      rows,
      total
    };
  } catch (_) {
    return null;
  }
};
const monsucRankViewOf = (lineage, beta) => {
  const lin = typeof lineage === 'string' && /^[A-Za-z_]{1,32}$/.test(lineage) ? lineage : null;
  return {
    lin,
    view: (lin ? 'monsuc_rank_lineage' : 'monsuc_rank_all') + (beta === 4 ? '_beta4' : beta === 3 ? '_beta3' : beta === 2 ? '_beta2' : ''),
    where: lin ? `&lineage=eq.${lin}` : '',
    limit: lin ? MONSUC_RANK_LIMIT_LINEAGE : MONSUC_RANK_LIMIT_ALL
  };
};
const monsucRankReadTop = async ({
  beta = monsucRankBetaNow(),
  lineage = null
} = {}) => {
  const {
    view,
    where,
    limit
  } = monsucRankViewOf(lineage, beta);
  let top = null;
  for (const cols of MONSUC_RANK_COLS_TRY) {
    top = await monsucRankGet(`${view}?select=${cols}${where}&order=place.asc,run_id.asc&limit=${limit}`, true);
    if (top) break;
  }
  if (!top) return null;
  const sent = (await monsucRankSentList(beta)).filter(id => /^[A-Za-z0-9_-]{1,64}-[A-Za-z0-9]{6,32}$/.test(id));
  return {
    rows: top.rows,
    total: top.total,
    sent
  };
};
const monsucRankReadMine = async ({
  beta = monsucRankBetaNow(),
  lineage = null,
  sent = []
} = {}) => {
  const ids = (Array.isArray(sent) ? sent : []).filter(id => /^[A-Za-z0-9_-]{1,64}-[A-Za-z0-9]{6,32}$/.test(id));
  if (ids.length === 0) return null;
  const {
    view,
    where
  } = monsucRankViewOf(lineage, beta);
  let m = null;
  for (const cols of MONSUC_RANK_COLS_TRY) {
    m = await monsucRankGet(`${view}?select=${cols}${where}&run_id=in.(${ids.map(encodeURIComponent).join(',')})&order=place.asc&limit=1`, false);
    if (m) break;
  }
  return m && m.rows[0] ? m.rows[0] : null;
};
const monsucRankReadRun = async (rawId, beta) => {
  const sent = (await monsucRankSentList(beta)).filter(id => monsucRankSentHas([id], rawId));
  return monsucRankReadMine({
    beta,
    sent
  });
};
const monsucRankRead = async ({
  beta = monsucRankBetaNow(),
  lineage = null
} = {}) => {
  const top = await monsucRankReadTop({
    beta,
    lineage
  });
  if (!top) return null;
  const mine = await monsucRankReadMine({
    beta,
    lineage,
    sent: top.sent
  });
  return {
    rows: top.rows,
    total: top.total,
    mine,
    sent: top.sent
  };
};
function MonsucRankMonImg({
  species,
  dye,
  size = 36
}) {
  const mon = monsucRankMonOf(species);
  if (!mon) return React.createElement("div", {
    style: {
      width: size,
      height: size
    },
    className: "rounded-lg bg-slate-700/60 flex items-center justify-center text-slate-400 text-xs"
  }, "？");
  return React.createElement("div", {
    style: {
      width: size,
      height: size
    },
    className: "shrink-0 flex items-center justify-center"
  }, typeof MonsterFaceImage === 'function' ? React.createElement(MonsterFaceImage, {
    baseId: mon.id,
    src: mon.imgUrl,
    faceSrc: mon.faceIconUrl || mon.iconUrl,
    alt: mon.name || '',
    masuColors: monsucRankDyeOf(dye),
    className: "w-full h-full object-contain",
    draggable: false
  }) : React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: mon.iconUrl || mon.imgUrl,
    alt: mon.name || '',
    masuColors: monsucRankDyeOf(dye),
    className: "w-full h-full object-contain",
    draggable: false
  }));
}
function MonsucRankGrade({
  grade
}) {
  const g = typeof grade === 'string' && /^[A-Z]{1,3}[0-9]{0,3}$/.test(grade) ? grade : 'G';
  const letter = /^M/.test(g) ? 'M' : g.replace(/[0-9]+$/, '');
  return React.createElement("span", {
    className: "inline-flex items-center justify-center min-w-[26px] h-[22px] px-1 rounded-md text-[12px] font-black text-slate-900",
    style: {
      background: MONSUC_RANK_GRADE_COLOR[letter] || '#94a3b8'
    }
  }, g);
}
function MonsucRankStats({
  stats
}) {
  const st = stats && typeof stats === 'object' ? stats : {};
  return React.createElement("div", {
    className: "grid grid-cols-6 gap-1 mt-2"
  }, MONSUC_RANK_STAT_KEYS.map(k => React.createElement("div", {
    key: k,
    className: "rounded-md bg-slate-950/60 py-1 text-center"
  }, React.createElement("div", {
    className: "text-[9px] text-slate-300 whitespace-nowrap"
  }, MONSUC_RANK_STAT_LABEL[k]), React.createElement("div", {
    className: "text-[13px] font-black text-white"
  }, Math.round(monsucRankNum(st[k]))))));
}
function MonsucRankRow({
  row,
  onOpen,
  mine,
  pinned
}) {
  const top = row.place <= 3;
  const cls = pinned ? 'border-pink-400/80 bg-pink-900/40' : mine ? 'border-pink-400/60 bg-slate-800/80' : 'border-slate-600/60 bg-slate-800/70';
  return React.createElement(TapCard, {
    onClick: onOpen,
    markColor: pinned || mine ? '#f472b6' : '',
    className: `rounded-xl border px-3 py-2 ${cls}`,
    style: {
      paddingRight: 16
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("div", {
    className: `w-8 text-center font-black ${top ? 'text-yellow-300 text-lg' : 'text-slate-200 text-base'}`
  }, row.place), React.createElement(MonsucRankMonImg, {
    species: row.species,
    dye: row.dye
  }), React.createElement("div", {
    className: "flex-1 min-w-0"
  }, React.createElement("div", {
    className: "text-[14px] font-black text-white truncate"
  }, row.child_name || (monsucRankMonOf(row.species) || {}).name || '？？？'), React.createElement("div", {
    className: "text-[10px] text-slate-300 truncate"
  }, "育てた人: ", pinned ? 'あなた' : row.user_name || 'ななしのブリーダー')), React.createElement(MonsucRankGrade, {
    grade: row.grade
  }), React.createElement("div", {
    className: "w-[64px] text-right text-[15px] font-black text-yellow-300"
  }, Math.round(monsucRankNum(row.power)).toLocaleString())));
}
const monsucRankSuc = () => {
  try {
    return typeof msxSuc !== 'undefined' && msxSuc && msxSuc.SUC ? msxSuc.SUC : null;
  } catch (_) {
    return null;
  }
};
function MonsucRankDetail({
  row,
  pinned,
  onBack
}) {
  const mon = monsucRankMonOf(row.species) || {};
  const [, setSucTick] = React.useState(0);
  React.useEffect(() => {
    if (monsucRankSuc() || typeof msxLoad !== 'function') return undefined;
    let alive = true;
    msxLoad().then(() => {
      if (alive) setSucTick(1);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const SUC = monsucRankSuc();
  if (SUC && typeof MsxMonDetail === 'function') {
    try {
      const detail = monsucRankTechDetailOf(row.tech_detail);
      const known = detail ? detail.map(d => d.id) : null;
      const mastery = detail ? Object.fromEntries(detail.map(d => [d.id, d.m])) : null;
      const capDetail = monsucRankCapDetailOf(row.cap_detail);
      const aptDetail = monsucRankAptDetailOf(row.apt_detail);
      let grades = null;
      let peak = '';
      let type = null;
      const peek = typeof SUC.newRun === 'function' ? SUC.newRun({
        id: 'peek',
        species: row.species
      }) : null;
      if (aptDetail) grades = aptDetail;else if (peek && typeof SUC.aptGradesOf === 'function') grades = SUC.aptGradesOf(peek);
      if (peek && typeof SUC.peakInfo === 'function' && typeof SUC.periodOf === 'function') {
        const pk = SUC.peakInfo(peek);
        if (pk && Number.isInteger(pk.from) && Number.isInteger(pk.to)) {
          const a = SUC.periodOf(pk.from).name;
          const b = SUC.periodOf(pk.to).name;
          peak = a === b ? a : `${a}〜${b}`;
        }
      }
      if (typeof SUC.speciesType === 'function') type = SUC.speciesType(row.species);
      const apt = typeof msxAptOf === 'function' ? msxAptOf(row.species) : ['C', 'C', 'C', 'C', 'C', 'C'];
      const info = [['順位', `${Math.round(monsucRankNum(row.place))}位`], ['育てた人', pinned ? 'あなた' : row.user_name || 'ななしのブリーダー'], ['Lv', String(Math.round(monsucRankNum(row.lv)))], ...(row.loyal != null ? [['忠誠度', String(Math.round(monsucRankNum(row.loyal)))]] : []), ...(row.pop != null ? [['人気', String(Math.round(monsucRankNum(row.pop)))]] : []), ['習得技数', String(Math.round(monsucRankNum(row.tech_count, detail ? detail.length : 0)))], ...(typeof msxCoachRows === 'function' ? msxCoachRows(row.coach) : [])];
      if (!detail) {
        if (Array.isArray(row.techs) && row.techs.length) info.push(['技の内訳(ランク・適性)', row.techs.slice(0, 99).map(t => t && typeof t === 'object' ? `ランク${monsucRankClamp(Math.round(monsucRankNum(t.r, 1)), 1, 5)}(${MONSUC_RANK_APT.includes(t.a) ? t.a : 'C'})` : `熟練${monsucRankClamp(Math.round(monsucRankNum(t)), 0, 100)}`).join('・')]);
        info.push(['技の名前と熟練', 'この登録には技の名前が保存されていないため、出せません(新しい登録から出ます)']);
      }
      if (!capDetail) info.push(['能力の上限', 'この登録には上限が保存されていないため、目安の上限で出しています(新しい登録から実際の上限が出ます)']);
      if (!aptDetail) info.push(['間合い適性', 'この登録には適性が保存されていないため、種類の素の適性を出しています(新しい登録から実際の適性が出ます)']);
      const art = mon.id ? React.createElement(DyedMonsterImage, {
        baseId: mon.id,
        src: mon.iconUrl || mon.imgUrl,
        alt: "",
        masuColors: monsucRankDyeOf(row.dye),
        draggable: false,
        style: {
          width: '100%',
          height: '100%',
          objectFit: 'contain'
        }
      }) : undefined;
      return React.createElement("div", {
        "data-monsuc-rank-detail": true,
        style: {
          position: 'fixed',
          inset: 0,
          zIndex: 60,
          display: 'flex',
          justifyContent: 'center',
          background: '#0b0920',
          padding: 'env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'
        }
      }, React.createElement("div", {
        className: "msx"
      }, React.createElement(MsxMonDetail, {
        species: row.species,
        name: row.child_name || mon.name || '？？？',
        art: art,
        st: row.stats || {},
        cap: capDetail,
        apt: apt,
        type: type,
        peak: peak,
        grades: grades,
        known: known,
        mastery: mastery,
        power: Math.round(monsucRankNum(row.power)),
        grade: row.grade || null,
        sub: `${mon.name || row.species}・${monsucRankLineageName(row.lineage)}系・Lv ${Math.round(monsucRankNum(row.lv))}`,
        info: info,
        onClose: onBack,
        SUC: SUC
      })));
    } catch (_) {}
  }
  return React.createElement("div", {
    className: "fixed inset-0 z-[60] flex flex-col text-white",
    style: {
      background: 'linear-gradient(180deg,#1e1b4b 0%,#0f172a 100%)',
      paddingTop: 'var(--mh-sa-top)',
      paddingBottom: 'var(--mh-sa-bottom)'
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2 px-3 pt-3"
  }, React.createElement("button", {
    type: "button",
    onClick: onBack,
    "data-mh-back": true,
    className: "min-h-[44px] rounded-full bg-slate-700/80 px-4 text-[12px] font-bold active:scale-95"
  }, "← 戻る"), React.createElement("div", {
    className: "text-[13px] font-black text-pink-300"
  }, "🌱 モンヒロサクセス")), React.createElement("div", {
    className: "px-3 pt-2"
  }, React.createElement("div", {
    className: "text-[18px] font-black"
  }, "🏆 モンスター詳細")), React.createElement("div", {
    className: "flex-1 overflow-y-auto px-3 py-3"
  }, React.createElement("div", {
    className: "rounded-2xl border border-slate-600/60 bg-slate-800/70 px-4 py-4"
  }, React.createElement("div", {
    className: "flex items-start gap-3"
  }, React.createElement(MonsucRankMonImg, {
    species: row.species,
    dye: row.dye,
    size: 92
  }), React.createElement("div", {
    className: "flex-1 min-w-0"
  }, React.createElement("div", {
    className: "text-[19px] font-black text-white leading-tight"
  }, row.child_name || mon.name || '？？？'), React.createElement("div", {
    className: "text-[12px] text-slate-300 mt-0.5"
  }, "育てた人: ", pinned ? 'あなた' : row.user_name || 'ななしのブリーダー'), React.createElement("div", {
    className: "text-[12px] text-slate-300"
  }, mon.name || row.species, "・", monsucRankLineageName(row.lineage), "系"), React.createElement("div", {
    className: "flex items-center gap-2 mt-2"
  }, React.createElement("span", {
    className: "text-[12px] font-bold text-slate-200"
  }, "Lv ", Math.round(monsucRankNum(row.lv))), React.createElement(MonsucRankGrade, {
    grade: row.grade
  }), React.createElement("span", {
    className: "text-[12px] font-bold text-slate-200"
  }, row.place, "位")))), React.createElement("div", {
    className: "flex items-baseline gap-2 mt-3"
  }, React.createElement("span", {
    className: "text-[12px] font-bold text-slate-300"
  }, "総合力"), React.createElement("span", {
    className: "text-[24px] font-black text-yellow-300"
  }, Math.round(monsucRankNum(row.power)).toLocaleString())), React.createElement("div", {
    className: "text-[12px] font-bold text-slate-300 mt-3"
  }, "6能力"), React.createElement(MonsucRankStats, {
    stats: row.stats
  }), React.createElement("div", {
    className: "text-[12px] text-slate-200 mt-3"
  }, "習得技数: ", React.createElement("span", {
    className: "font-black text-white"
  }, Math.round(monsucRankNum(row.tech_count)))), row.loyal != null && React.createElement("div", {
    className: "text-[12px] text-slate-200 mt-1"
  }, "忠誠度: ", React.createElement("span", {
    className: "font-black text-white"
  }, Math.round(monsucRankNum(row.loyal))), " ・ 人気: ", React.createElement("span", {
    className: "font-black text-white"
  }, Math.round(monsucRankNum(row.pop)))))), React.createElement("div", {
    className: "pb-3"
  }));
}
const monsucRankLineageTabs = () => {
  const map = typeof MONSTER_LINEAGE_MAP !== 'undefined' && MONSTER_LINEAGE_MAP ? MONSTER_LINEAGE_MAP : {};
  const out = [];
  Object.keys(map).forEach(sp => {
    const l = map[sp] && map[sp].main;
    if (typeof l === 'string' && l !== 'unknown' && !out.includes(l) && monsucRankMonOf(sp)) out.push(l);
  });
  return out;
};
function MonsucRankLineageSheet({
  lineages,
  tab,
  lineage,
  q,
  setQ,
  onPick,
  onClose
}) {
  const match = texts => typeof msxMatchQ === 'function' ? msxMatchQ(q, ...texts) : !q;
  const allShown = match(['全て', '全モンスター']);
  const shown = lineages.filter(l => match([`${monsucRankLineageName(l)}系`, monsucRankLineageName(l)]));
  const allSel = tab === 'all';
  const iconOf = l => typeof lineageIconUrl === 'function' && typeof MONSTER_LINEAGES !== 'undefined' && MONSTER_LINEAGES && MONSTER_LINEAGES[l] ? lineageIconUrl({
    id: l,
    ...MONSTER_LINEAGES[l]
  }) : null;
  return React.createElement(PickerSheet, {
    title: "血統を選ぶ",
    note: "血統は 種類のまとまりです",
    accent: "border-amber-400",
    search: q,
    onSearch: setQ,
    searchPlaceholder: "血統を名前で探す",
    onClose: onClose,
    dataPicker: "monsuc-rank-lineage"
  }, React.createElement("div", {
    className: "flex flex-col gap-1.5"
  }, allShown && React.createElement("button", {
    type: "button",
    onClick: () => onPick(null),
    "aria-pressed": allSel,
    className: `relative flex items-center gap-2 min-h-[48px] rounded-xl px-3 text-left active:translate-y-[1px] ${allSel ? 'border-2 border-[#fde047] bg-amber-950/60' : 'border border-slate-700 bg-slate-950/40'}`
  }, React.createElement("span", {
    className: "h-9 w-9 shrink-0",
    "aria-hidden": "true"
  }), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("span", {
    className: "block truncate text-[13px] font-black text-white"
  }, "全て"), React.createElement("span", {
    className: "block text-[10px] font-bold text-slate-400"
  }, "全モンスター")), allSel && React.createElement(PickerCheckMark, null)), shown.map(l => {
    const sel = tab === 'lineage' && lineage === l;
    return React.createElement("button", {
      key: l,
      type: "button",
      onClick: () => onPick(l),
      "aria-pressed": sel,
      className: `relative flex items-center gap-2 min-h-[48px] rounded-xl px-3 text-left active:translate-y-[1px] ${sel ? 'border-2 border-[#fde047] bg-amber-950/60' : 'border border-slate-700 bg-slate-950/40'}`
    }, React.createElement("span", {
      className: "flex h-9 w-9 shrink-0 items-center justify-center"
    }, iconOf(l) ? React.createElement("img", {
      src: iconOf(l),
      alt: "",
      className: "h-9 w-9 object-contain",
      loading: "lazy"
    }) : null), React.createElement("span", {
      className: "min-w-0 flex-1 truncate text-[13px] font-black text-white"
    }, monsucRankLineageName(l), "系"), sel && React.createElement(PickerCheckMark, null));
  }), !allShown && shown.length === 0 && React.createElement("p", {
    className: "py-6 text-center text-[11px] font-bold text-slate-500"
  }, "当てはまる血統がいません")));
}
function MonsucRankScreen({
  onBack
}) {
  const [beta, setBeta] = React.useState(monsucRankBetaNow);
  const [tab, setTab] = React.useState('all');
  const lineages = React.useMemo(() => monsucRankLineageTabs(), []);
  const [lineage, setLineage] = React.useState(() => lineages[0] || 'mocchi');
  const [lineagePickerOpen, setLineagePickerOpen] = React.useState(false);
  const [lineagePickerQ, setLineagePickerQ] = React.useState('');
  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(true);
  const [failed, setFailed] = React.useState(false);
  const [retryN, setRetryN] = React.useState(0);
  const [detail, setDetail] = React.useState(null);
  const [ruleOpen, setRuleOpen] = React.useState(false);
  const [pendLeft, setPendLeft] = React.useState(0);
  const [flushed, setFlushed] = React.useState(false);
  const cacheRef = React.useRef({});
  const listRef = React.useRef(null);
  const savedScrollRef = React.useRef(0);
  const on = monsucRankOn();
  React.useEffect(() => {
    let alive = true;
    if (!on) {
      setFlushed(true);
      return undefined;
    }
    (async () => {
      try {
        await monsucRankFlush();
      } catch (_) {}
      if (!alive) return;
      try {
        setPendLeft(await monsucRankPendingCount());
      } catch (_) {}
      setFlushed(true);
    })();
    return () => {
      alive = false;
    };
  }, [on]);
  React.useEffect(() => {
    let alive = true;
    if (!on) {
      setLoading(false);
      return undefined;
    }
    if (!flushed) return undefined;
    const lin = tab === 'lineage' ? lineage : null;
    const key = `${beta}:${tab}:${lin || ''}`;
    const cached = cacheRef.current[key] || null;
    if (cached) {
      setData(cached);
      setLoading(false);
    } else {
      setData(null);
      setLoading(true);
    }
    setFailed(false);
    monsucRankReadTop({
      beta,
      lineage: lin
    }).then(top => {
      if (!alive) return;
      if (!top) {
        setLoading(false);
        setFailed(true);
        return;
      }
      const merged = {
        rows: top.rows,
        total: top.total,
        sent: top.sent,
        mine: cached && cached.sent === top.sent ? cached.mine : null
      };
      cacheRef.current[key] = merged;
      setData(merged);
      setLoading(false);
      monsucRankReadMine({
        beta,
        lineage: lin,
        sent: top.sent
      }).then(mine => {
        if (!alive || !mine) return;
        const cur = cacheRef.current[key];
        if (!cur) return;
        const withMine = {
          ...cur,
          mine
        };
        cacheRef.current[key] = withMine;
        setData(withMine);
      });
    });
    return () => {
      alive = false;
    };
  }, [on, flushed, beta, tab, lineage, retryN]);
  React.useEffect(() => {
    if (!detail && listRef.current) listRef.current.scrollTop = savedScrollRef.current;
  }, [detail]);
  const openDetail = (row, pinned) => {
    savedScrollRef.current = listRef.current ? listRef.current.scrollTop : 0;
    setDetail({
      row,
      pinned: !!pinned
    });
  };
  const closeLineagePicker = () => {
    setLineagePickerOpen(false);
    setLineagePickerQ('');
  };
  const pickLineage = l => {
    if (l) {
      setTab('lineage');
      setLineage(l);
    } else setTab('all');
    closeLineagePicker();
  };
  const rows = data && Array.isArray(data.rows) ? data.rows : [];
  const sent = data && Array.isArray(data.sent) ? data.sent : [];
  const mine = data ? data.mine : null;
  const scopeName = tab === 'lineage' ? `${monsucRankLineageName(lineage)}系` : '全体';
  const totalText = data && Number.isFinite(data.total) ? `${data.total.toLocaleString()}${tab === 'lineage' ? '体' : '件'}` : '';
  if (detail) return React.createElement(MonsucRankDetail, {
    row: detail.row,
    pinned: detail.pinned,
    onBack: () => setDetail(null)
  });
  return React.createElement("div", {
    className: "fixed inset-0 z-[60] flex flex-col text-white",
    style: {
      background: 'linear-gradient(180deg,#1e1b4b 0%,#0f172a 100%)',
      paddingTop: 'var(--mh-sa-top)',
      paddingBottom: 'var(--mh-sa-bottom)'
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2 px-3 pt-3"
  }, React.createElement("button", {
    type: "button",
    onClick: onBack,
    "data-mh-back": true,
    className: "min-h-[44px] shrink-0 rounded-full bg-slate-700/80 px-3 text-[11px] font-black active:scale-95"
  }, "← 戻る"), React.createElement("div", {
    className: "min-w-0 flex-1 whitespace-nowrap font-black leading-tight",
    style: {
      fontSize: 'clamp(16px, 5vw, 20px)'
    }
  }, "総合力ランキング"), React.createElement(ChipButton, {
    icon: React.createElement(GameIcon, {
      mark: "?",
      size: 20
    }),
    onClick: () => setRuleOpen(true),
    "data-monsuc-rank-rule-open": true
  }, "決まり")), React.createElement("div", {
    className: "px-3 pt-2"
  }, React.createElement("div", {
    className: "relative overflow-hidden rounded-[14px] border-2",
    style: {
      aspectRatio: '2.6 / 1',
      maxHeight: '22vh',
      borderColor: '#fde68a',
      background: '#3b2a6b',
      boxShadow: '0 4px 0 #2a1d52'
    },
    "data-monsuc-rank-hero": true
  }, React.createElement("img", {
    src: "images/success/scenes/venue-hero.png",
    alt: "",
    draggable: false,
    className: "absolute left-0 top-0 w-full h-auto max-w-none",
    style: {
      transform: 'translateY(-13%)'
    }
  }), React.createElement("div", {
    className: "absolute inset-x-0 bottom-0 truncate px-2 py-1 text-center text-[11px] font-black text-white",
    style: {
      background: '#0b0920cc'
    }
  }, "育て終えたときの総合力で並びます")), React.createElement("div", {
    className: "mt-3"
  }, React.createElement(SegSwitch, {
    "aria-label": "育成ルール",
    style: {
      display: 'flex',
      width: '100%'
    },
    items: monsucRankBetaTabs().map(b => ({
      id: b,
      label: `β${b}`
    })),
    value: beta,
    onChange: b => {
      if (b !== beta) {
        setData(null);
        setLoading(true);
        setBeta(b);
      }
    }
  })), React.createElement("button", {
    type: "button",
    "data-monsuc-rank-lineage-open": true,
    onClick: () => setLineagePickerOpen(true),
    className: "w-full min-h-[44px] rounded-xl px-3 mt-2 flex items-center gap-2 border bg-slate-800/70 border-slate-600 active:translate-y-px"
  }, React.createElement("span", {
    className: "shrink-0 text-[11px] font-black text-slate-400"
  }, "血統"), React.createElement("span", {
    className: "flex-1 text-center text-[13px] font-black text-white"
  }, tab === 'lineage' ? `${monsucRankLineageName(lineage)}系` : '全て'), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0 w-5 text-center text-[13px] font-black text-slate-300"
  }, "▾")), React.createElement("div", {
    className: "text-[11px] font-bold text-slate-200 mt-2"
  }, scopeName, " ", totalText, mine ? React.createElement(React.Fragment, null, " ・ あなたの順位 ", React.createElement("span", {
    className: "text-yellow-300 font-black"
  }, mine.place, "位")) : null), pendLeft > 0 && React.createElement("div", {
    className: "text-[11px] font-black text-amber-300 mt-1"
  }, "全ての版で登録待ち ", pendLeft, "件")), React.createElement("div", {
    ref: listRef,
    className: "flex-1 overflow-y-auto px-3 py-2 space-y-1.5"
  }, !on && React.createElement("div", {
    className: "text-center text-slate-300 text-[13px] py-8"
  }, monsucRankReasonText('off')), on && loading && React.createElement("div", {
    className: "text-center text-slate-300 text-[13px] py-8"
  }, "読みこみ中…"), on && !loading && failed && !data && React.createElement("div", {
    className: "text-center text-slate-300 text-[13px] py-8"
  }, React.createElement("span", {
    className: "block"
  }, "つながりませんでした。"), React.createElement("span", {
    className: "block"
  }, "少し待ってからもう1度開いてね"), React.createElement("button", {
    type: "button",
    onClick: () => setRetryN(n => n + 1),
    className: "mt-3 rounded-full bg-yellow-300 text-slate-900 px-4 py-2 text-[13px] font-black"
  }, "もう1度読む")), on && !loading && data && rows.length === 0 && React.createElement("div", {
    className: "flex min-h-full flex-col items-center justify-center gap-2 py-4 text-center",
    "data-monsuc-rank-empty": true
  }, typeof msxMonImg === 'function' ? React.createElement("img", {
    src: msxMonImg('Mocchi'),
    alt: "",
    draggable: false,
    className: "h-[180px] w-[180px] object-contain",
    style: {
      maxHeight: '26vh'
    }
  }) : null, React.createElement("span", {
    className: "block text-[16px] font-black text-white"
  }, "まだだれも載っていません"), React.createElement("span", {
    className: "block text-[13px] font-bold text-slate-300"
  }, beta === monsucRankBetaNow() ? '育て終えると、ここに載ります' : `β${beta}で始めた育成の記録です`)), on && !loading && failed && data && React.createElement("div", {
    className: "flex items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-amber-900/30 px-3 py-2 text-[12px] font-bold text-amber-200"
  }, "新しい順位を読めませんでした", React.createElement("button", {
    type: "button",
    onClick: () => setRetryN(n => n + 1),
    className: "rounded-full bg-yellow-300 text-slate-900 px-3 py-1 text-[12px] font-black"
  }, "もう1度読む")), rows.map(r => React.createElement(MonsucRankRow, {
    key: r.run_id,
    row: r,
    mine: sent.includes(r.run_id),
    onOpen: () => openDetail(r, false)
  }))), mine && React.createElement("div", {
    className: "px-3 pb-1"
  }, React.createElement(MonsucRankRow, {
    row: mine,
    pinned: true,
    onOpen: () => openDetail(mine, true)
  })), ruleOpen && React.createElement(ModalSheet, {
    title: "ランキングの決まり",
    onClose: () => setRuleOpen(false)
  }, React.createElement("ul", {
    className: "space-y-2 text-[13px] font-bold leading-relaxed text-slate-100",
    style: typeof JA_LABEL_STYLE !== 'undefined' ? JA_LABEL_STYLE : undefined
  }, React.createElement("li", null, "育て終えたモンスターが、育てたときの総合力で並びます"), monsucRankBetaNow() === 4 && React.createElement("li", null, "β4から、編成の仲間の高い能力が次の育成に与える効果が緩やかになりました。順位は育成を始めた版ごとに分かれます。以前の記録はβ3・β2・β1で見られます。"), React.createElement("li", null, "育てたモンスターごとに全部載ります(同じ人が何体でも)"), React.createElement("li", null, "助手マスモンのランキングとは別です"), React.createElement("li", null, "血統は、モンスターの種類のまとまりです"))), lineagePickerOpen && React.createElement(MonsucRankLineageSheet, {
    lineages: lineages,
    tab: tab,
    lineage: lineage,
    q: lineagePickerQ,
    setQ: setLineagePickerQ,
    onPick: pickLineage,
    onClose: closeLineagePicker
  }));
}
const MLAB_STATS = Object.freeze([['life', 'ライフ'], ['pow', 'ちから'], ['wise', 'かしこさ'], ['hit', '命中'], ['eva', '回避'], ['tough', '丈夫さ']]);
const MLAB_DIST = Object.freeze([['遠', 3, 'bg-blue-500'], ['中', 2, 'bg-green-500'], ['近', 1, 'bg-amber-500'], ['零', 0, 'bg-red-500']]);
const MLAB_SIZE = Object.freeze({
  S: '小さい',
  M: 'ふつう',
  L: '大きい'
});
const MLAB_WAIT = '資料待ち';
const mlabMon = id => typeof ALL_PLAYER_MONSTERS === 'object' && ALL_PLAYER_MONSTERS && ALL_PLAYER_MONSTERS[id] || null;
const mlabThumb = id => {
  const m = mlabMon(id);
  return m ? m.faceIconUrl || m.iconUrl || m.imgUrl || '' : '';
};
const mlabFull = id => {
  const m = mlabMon(id);
  return m ? m.imgUrl || m.iconUrl || '' : '';
};
const mlabSpeciesList = () => {
  const init = typeof AMG_INIT === 'object' && AMG_INIT ? AMG_INIT : {};
  return Object.keys(init).filter(id => {
    const m = mlabMon(id);
    return m && !m.debugOnly && Array.isArray(init[id]) && init[id].length === 6;
  });
};
const mlabBaseStats = sp => {
  const a = typeof AMG_INIT === 'object' && AMG_INIT && AMG_INIT[sp];
  return Array.isArray(a) && a.length === 6 ? a.map(n => Number.isFinite(n) ? n : 0) : null;
};
const mlabApt = sp => {
  const s = typeof AMG_APT === 'object' && AMG_APT && AMG_APT[sp];
  return typeof s === 'string' && s.length === 6 ? s.split('') : null;
};
const mlabTraits = (engine, sp) => {
  if (!engine) return null;
  const t = engine.SPECIES_TRAITS && engine.SPECIES_TRAITS[sp];
  return t && typeof t === 'object' ? {
    g: t.g,
    m: t.m,
    z: t.z
  } : null;
};
const mlabTechs = sp => {
  const t = typeof ASSISTANT_MASMON_TECHS === 'object' && ASSISTANT_MASMON_TECHS && ASSISTANT_MASMON_TECHS.species;
  return t && Array.isArray(t[sp]) ? t[sp] : [];
};
const mlabLineageName = sp => {
  const m = typeof MONSTER_LINEAGE_MAP === 'object' && MONSTER_LINEAGE_MAP && MONSTER_LINEAGE_MAP[sp];
  if (!m) return null;
  const nm = k => {
    const mm = mlabMon(k.charAt(0).toUpperCase() + k.slice(1));
    return mm ? mm.name : k;
  };
  return m.main === m.sub ? `${nm(m.main)}(純血)` : `${nm(m.main)} × ${nm(m.sub)}`;
};
const mlabReadMasmon = async () => {
  try {
    if (typeof msxR3ReadBox !== 'function') return [];
    const box = await msxR3ReadBox();
    const all = (box.mons || []).filter(m => m && typeof m.species === 'string' && mlabMon(m.species));
    return {
      mas: all.filter(m => m.raised !== false).sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0)),
      fuse: all.filter(m => m.raised === false)
    };
  } catch (_) {
    return {
      mas: [],
      fuse: []
    };
  }
};
const MlabBtn = ({
  on,
  onClick,
  children,
  cls = ''
}) => React.createElement("button", {
  type: "button",
  onClick: onClick,
  className: `flex-1 rounded-xl px-2 py-1.5 text-[12px] font-black active:scale-95 ${on ? 'bg-amber-500 text-amber-950' : 'bg-indigo-900/70 text-indigo-200'} ${cls}`
}, children);
const MlabBox = ({
  title,
  children
}) => React.createElement("div", {
  className: "mx-2.5 my-2 rounded-xl bg-indigo-950/80 p-2.5 text-[12px]"
}, title && React.createElement("div", {
  className: "mb-1.5 text-[11px] font-black text-amber-300"
}, title), children);
const MlabWait = () => React.createElement("span", {
  className: "text-[11px] font-bold text-indigo-300/70"
}, MLAB_WAIT);
function MlabCard({
  sp,
  mon,
  fuse,
  onClick
}) {
  const m = mlabMon(sp);
  return React.createElement("button", {
    type: "button",
    onClick: onClick,
    className: `relative rounded-xl border-2 bg-indigo-900/60 p-1 text-center active:scale-95 ${fuse ? 'border-purple-400/80' : mon ? 'border-indigo-400/60' : 'border-dashed border-sky-300/70'}`
  }, fuse ? React.createElement("span", {
    className: "absolute left-0.5 top-0.5 rounded bg-purple-500 px-1 text-[9px] font-black text-white"
  }, "合体") : mon ? React.createElement("span", {
    className: "absolute right-1 top-0.5 text-[11px] font-black text-pink-300"
  }, mon.rank || '') : React.createElement("span", {
    className: "absolute left-0.5 top-0.5 rounded bg-sky-500 px-1 text-[9px] font-black text-white"
  }, "ベース"), typeof MonsterFaceImage === 'function' && m ? React.createElement(MonsterFaceImage, {
    baseId: sp,
    src: m.imgUrl,
    faceSrc: mlabThumb(sp),
    masuColors: mon && Array.isArray(mon.colors) ? mon.colors : null,
    alt: "",
    draggable: false,
    className: "mx-auto h-16 w-full object-contain"
  }) : React.createElement("img", {
    src: mlabThumb(sp),
    alt: "",
    className: "mx-auto h-16 w-full object-contain",
    draggable: false
  }), React.createElement("div", {
    className: "truncate text-[10px] font-bold text-white"
  }, mon ? mon.nick || m && m.name : m && m.name), React.createElement("div", {
    className: "text-[9px] font-bold text-amber-200"
  }, fuse ? '育成前' : mon ? `Lv.${Math.round(Number(mon.lv) || 1)}` : 'もとの値'));
}
function MlabDetail({
  sp,
  mon,
  fuse,
  engine,
  onBack
}) {
  const [tab, setTab] = useState('basic');
  const [sub, setSub] = useState('tech');
  const m = mlabMon(sp);
  const base = mlabBaseStats(sp);
  const apt = mlabApt(sp);
  const tr = mlabTraits(engine, sp);
  const dist = m && Array.isArray(m.distAptitude) && m.distAptitude.length === 4 ? m.distAptitude : null;
  const techs = mlabTechs(sp);
  const own = mon && !fuse && Array.isArray(mon.techs) ? mon.techs : null;
  const mine = mon && !fuse ? MLAB_STATS.map(([k]) => Number(mon.st && mon.st[k]) || 0) : null;
  const fuseVals = fuse && mon && mon.st && MLAB_STATS.some(([k]) => Number(mon.st[k]) > 0) ? MLAB_STATS.map(([k]) => Number(mon.st[k]) || 0) : null;
  const vals = mine || fuseVals || base;
  return React.createElement("div", {
    className: "flex h-full flex-col overflow-y-auto"
  }, React.createElement("div", {
    className: "flex gap-2 px-2.5 pt-2"
  }, React.createElement("img", {
    src: mlabFull(sp),
    alt: "",
    className: "h-32 w-28 shrink-0 rounded-xl bg-indigo-800/60 object-contain",
    draggable: false
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "truncate text-[15px] font-black text-white"
  }, mon ? mon.nick || m && m.name : m && m.name), React.createElement("div", {
    className: "mb-1.5 text-[10px] font-bold text-indigo-300"
  }, fuse ? `${m && m.name} / 合体円盤石(育成前)` : mon ? `${m && m.name}${mon.rank ? ` / ランク ${mon.rank}` : ''}${mon.score ? ` / 総合力 ${Math.round(mon.score).toLocaleString('ja-JP')}` : ''}` : 'ベースモン(種類ごとのもとの値)'), React.createElement("div", {
    className: "flex gap-1"
  }, [['basic', '基礎'], ['feature', '特徴'], ['apt', '適性']].map(([id, t]) => React.createElement(MlabBtn, {
    key: id,
    on: tab === id,
    onClick: () => setTab(id)
  }, t))))), tab === 'basic' && React.createElement(MlabBox, {
    title: mine ? '基礎ステータス(青い線 = ベースモン)' : '基礎ステータス'
  }, !vals ? React.createElement(MlabWait, null) : MLAB_STATS.map(([k, label], i) => React.createElement("div", {
    key: k,
    className: "my-1"
  }, React.createElement("div", {
    className: "grid grid-cols-[62px_1fr_40px_20px] items-center gap-1.5"
  }, React.createElement("span", null, label), React.createElement("span", {
    className: "relative h-[7px] overflow-hidden rounded bg-indigo-950"
  }, React.createElement("i", {
    className: "block h-full bg-emerald-400",
    style: {
      width: `${Math.min(100, vals[i] / 9.99)}%`
    }
  }), mine && base && React.createElement("u", {
    className: "absolute top-0 h-full w-[2px] bg-sky-300",
    style: {
      left: `${Math.min(100, base[i] / 9.99)}%`
    }
  })), React.createElement("b", {
    className: "text-right"
  }, vals[i]), React.createElement("span", {
    className: "text-center font-black text-pink-300",
    title: "素質"
  }, apt ? apt[i] : '')), mine && base && React.createElement("div", {
    className: "text-right text-[10px] text-indigo-300"
  }, "ベースモン ", base[i], " → ", React.createElement("b", {
    className: vals[i] >= base[i] ? 'text-emerald-300' : 'text-rose-300'
  }, vals[i] >= base[i] ? '▲' : '▼', Math.abs(vals[i] - base[i]))))), React.createElement("div", {
    className: "mt-1 text-[10px] text-indigo-300/80"
  }, "右の文字は素質(種類ごとの伸びやすさ)")), tab === 'feature' && React.createElement(MlabBox, {
    title: "特徴"
  }, React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, React.createElement("div", {
    className: "flex justify-between rounded-lg bg-indigo-900/70 px-2 py-1"
  }, React.createElement("span", null, "ガッツ回復力"), tr ? React.createElement("b", {
    className: "text-pink-300"
  }, tr.g) : React.createElement(MlabWait, null)), React.createElement("div", {
    className: "flex justify-between rounded-lg bg-indigo-900/70 px-2 py-1"
  }, React.createElement("span", null, "移動速度"), tr ? React.createElement("b", {
    className: "text-pink-300"
  }, tr.m) : React.createElement(MlabWait, null)), React.createElement("div", {
    className: "flex justify-between rounded-lg bg-indigo-900/70 px-2 py-1"
  }, React.createElement("span", null, "サイズ"), tr ? React.createElement("b", null, MLAB_SIZE[tr.z] || tr.z) : React.createElement(MlabWait, null)), React.createElement("div", {
    className: "flex justify-between rounded-lg bg-indigo-900/70 px-2 py-1"
  }, React.createElement("span", null, "血統"), React.createElement("b", {
    className: "truncate"
  }, mlabLineageName(sp) || '—')))), tab === 'apt' && React.createElement(React.Fragment, null, React.createElement(MlabBox, {
    title: "間合い適性"
  }, !dist ? React.createElement(MlabWait, null) : React.createElement("div", {
    className: "flex justify-around"
  }, MLAB_DIST.map(([l, di, bg]) => React.createElement("div", {
    key: l,
    className: "text-center"
  }, React.createElement("span", {
    className: `rounded-full px-2.5 py-0.5 text-[11px] font-black text-white ${bg}`
  }, l), React.createElement("div", {
    className: "text-[22px] font-black text-pink-300"
  }, dist[di]))))), React.createElement(MlabBox, {
    title: "地形適性"
  }, React.createElement(MlabWait, null))), React.createElement("div", {
    className: "mx-2.5 mt-1 flex gap-1"
  }, (mon && !fuse ? [['tech', '技'], ['skill', '能力'], ['nature', '性格'], ['history', '経歴']] : [['tech', '技'], ['skill', '能力'], ['nature', '性格'], ['event', 'イベント']]).map(([id, t]) => React.createElement(MlabBtn, {
    key: id,
    on: sub === id,
    onClick: () => setSub(id)
  }, t))), sub === 'tech' && React.createElement(MlabBox, {
    title: mon && !fuse ? '技(覚えている技に ● )' : '技'
  }, !techs.length ? React.createElement(MlabWait, null) : React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, techs.map(t => React.createElement("div", {
    key: t.id,
    className: "rounded-lg bg-indigo-900/70 px-2 py-1 text-[11px]"
  }, React.createElement("b", null, own && own.includes(t.id) ? '● ' : '', t.name), React.createElement("div", {
    className: "text-[10px] text-indigo-300"
  }, t.kind === 'wise' ? 'かしこさ' : 'ちから', " / ガッツ ", t.guts)))), React.createElement("div", {
    className: "mt-1.5 text-[10px] text-indigo-300/80"
  }, "血統ごとの技とオリジナル技・技能力は", MLAB_WAIT, "(技表の作り直しのあと)")), sub === 'skill' && React.createElement(MlabBox, {
    title: "アシスト能力"
  }, mon && Array.isArray(mon.assists) && mon.assists.length ? mon.assists.map((a, i) => React.createElement("div", {
    key: i,
    className: "text-[12px]"
  }, a.name || a.id || a.kind || '—')) : React.createElement(MlabWait, null)), sub === 'nature' && React.createElement(MlabBox, {
    title: "性格"
  }, React.createElement(MlabWait, null)), sub === 'event' && React.createElement(MlabBox, {
    title: "イベント"
  }, React.createElement(MlabWait, null)), sub === 'history' && React.createElement(MlabBox, {
    title: "経歴"
  }, React.createElement("div", null, "世代: ", mon && mon.gen ? `${mon.gen}代目` : '—'), React.createElement("div", null, "引退した日: ", mon && mon.endAt ? new Date(mon.endAt).toLocaleDateString('ja-JP') : '—'), React.createElement("div", null, "称号: ", mon && Array.isArray(mon.titles) && mon.titles.length ? `${mon.titles.length}個` : 'なし')), React.createElement("div", {
    className: "mt-auto p-2.5 text-center"
  }, React.createElement("button", {
    type: "button",
    onClick: onBack,
    className: "rounded-xl bg-amber-400 px-8 py-2 text-[13px] font-black text-amber-950 active:scale-95"
  }, "戻る")));
}
function MonsterLabScreen({
  onClose,
  onOpenDex
}) {
  const [view, setView] = useState('door');
  const [from, setFrom] = useState('door');
  const [sel, setSel] = useState(null);
  const [box, setBox] = useState(null);
  const [engine, setEngine] = useState(null);
  useEffect(() => {
    let alive = true;
    mlabReadMasmon().then(l => {
      if (alive) setBox(l);
    });
    if (typeof ambwLoadEngine === 'function') ambwLoadEngine().then(e => {
      if (alive && e) setEngine(e);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const title = view === 'door' ? '研究所' : view === 'mas' ? 'マスモン一覧' : view === 'fuse' ? '合体円盤石一覧' : view === 'base' ? 'ベースモン一覧' : sel && sel.fuse ? '合体円盤石詳細' : sel && sel.mon ? 'マスモン詳細' : 'ベースモン詳細';
  const back = () => {
    if (view === 'detail') setView(from);else if (view === 'door') onClose();else setView('door');
  };
  const species = mlabSpeciesList();
  return React.createElement("div", {
    className: "fixed inset-0 z-[300] flex flex-col bg-[#141a33] text-white",
    style: {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    },
    "data-monster-lab": true
  }, React.createElement("div", {
    className: "flex items-center justify-between border-b-2 border-indigo-500/60 bg-indigo-950 px-3 py-2.5"
  }, React.createElement("button", {
    type: "button",
    onClick: back,
    className: "text-[13px] font-black text-pink-200 active:scale-95"
  }, "← 戻る"), React.createElement("span", {
    className: "text-[15px] font-black"
  }, title), React.createElement("span", {
    className: "w-10"
  })), React.createElement("div", {
    className: "min-h-0 flex-1 overflow-y-auto"
  }, view === 'door' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "m-2.5 rounded-xl bg-[#f5ead0] p-2.5 text-[13px] font-bold text-[#3b2a10]"
  }, "研究所へようこそ。どちらを見ますか?"), React.createElement("div", {
    className: "grid grid-cols-2 gap-2.5 px-2.5"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setView('mas'),
    className: "rounded-2xl border-2 border-pink-400 bg-[#7c3a6b] px-2 py-5 text-[15px] font-black active:scale-95"
  }, "マスモン", React.createElement("small", {
    className: "mt-1 block text-[11px] font-bold"
  }, "育成を終えた1体")), React.createElement("button", {
    type: "button",
    onClick: () => setView('fuse'),
    className: "rounded-2xl border-2 border-purple-300 bg-[#5b2a8a] px-2 py-5 text-[15px] font-black active:scale-95"
  }, "合体円盤石", React.createElement("small", {
    className: "mt-1 block text-[11px] font-bold"
  }, "合体で生まれた円盤石")), React.createElement("button", {
    type: "button",
    onClick: () => setView('base'),
    className: "col-span-2 rounded-2xl border-2 border-sky-300 bg-[#1d4e7a] px-2 py-5 text-[15px] font-black active:scale-95"
  }, "ベースモン", React.createElement("small", {
    className: "mt-1 block text-[11px] font-bold"
  }, "種類ごとのもとの値")), React.createElement("button", {
    type: "button",
    onClick: () => {
      if (onOpenDex) onOpenDex();
    },
    disabled: !onOpenDex,
    className: "col-span-2 rounded-2xl border-2 border-indigo-400/70 bg-indigo-900/70 px-2 py-3 text-[14px] font-black opacity-70 active:scale-95"
  }, "図鑑", React.createElement("small", {
    className: "ml-2 text-[11px] font-bold"
  }, "いまのまま")))), view === 'mas' && (box === null ? React.createElement("div", {
    className: "p-6 text-center text-[12px] text-indigo-300"
  }, "読み込み中…") : !box.mas.length ? React.createElement("div", {
    className: "p-6 text-center text-[12px] font-bold text-indigo-300"
  }, "まだマスモンがいません。モンヒロサクセスで育成を終えると、ここに並びます。") : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "grid grid-cols-4 gap-2 p-2.5"
  }, box.mas.map(mm => React.createElement(MlabCard, {
    key: mm.id,
    sp: mm.species,
    mon: mm,
    onClick: () => {
      setSel({
        sp: mm.species,
        mon: mm,
        fuse: false
      });
      setFrom('mas');
      setView('detail');
    }
  }))), React.createElement("div", {
    className: "p-2 text-center text-[11px] text-indigo-300"
  }, "マスモンボックス ", box.mas.length + box.fuse.length, "体のうち マスモン ", box.mas.length, "体"))), view === 'fuse' && (box === null ? React.createElement("div", {
    className: "p-6 text-center text-[12px] text-indigo-300"
  }, "読み込み中…") : !box.fuse.length ? React.createElement("div", {
    className: "p-6 text-center text-[12px] font-bold text-indigo-300"
  }, "合体円盤石はまだありません。マスモンボックスのマスモン2体を合体させると生まれます。") : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "grid grid-cols-4 gap-2 p-2.5"
  }, box.fuse.map(mm => React.createElement(MlabCard, {
    key: mm.id,
    sp: mm.species,
    mon: mm,
    fuse: true,
    onClick: () => {
      setSel({
        sp: mm.species,
        mon: mm,
        fuse: true
      });
      setFrom('fuse');
      setView('detail');
    }
  }))), React.createElement("div", {
    className: "p-2 text-center text-[11px] text-indigo-300"
  }, "マスモンボックス ", box.mas.length + box.fuse.length, "体のうち 合体円盤石 ", box.fuse.length, "体"))), view === 'base' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "grid grid-cols-4 gap-2 p-2.5"
  }, species.map(sp => React.createElement(MlabCard, {
    key: sp,
    sp: sp,
    onClick: () => {
      setSel({
        sp,
        mon: null
      });
      setFrom('base');
      setView('detail');
    }
  }))), React.createElement("div", {
    className: "p-2 text-center text-[11px] text-indigo-300"
  }, "図鑑とは別。ベースモンは種類ごとのもとの値です")), view === 'detail' && sel && React.createElement(MlabDetail, {
    sp: sel.sp,
    mon: sel.mon,
    fuse: sel.fuse,
    engine: engine,
    onBack: back
  })));
}
function MonsterLabDebugEntry({
  onOpenDex
}) {
  const [open, setOpen] = useState(false);
  return React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    "data-debug-monster-lab": true,
    onClick: () => setOpen(true),
    className: "w-full min-h-[58px] rounded-2xl border-2 border-sky-400/60 bg-sky-950/40 px-3 py-2 text-left text-[12px] font-black text-sky-50 active:scale-95"
  }, "🔬 モンスター(試す)", React.createElement("small", {
    className: "mt-0.5 block text-[9px] font-bold leading-relaxed text-sky-200/80"
  }, "公開前のモンスター画面。マスモンとベースモンの値を見る。読むだけで何も保存しない")), open && React.createElement(MonsterLabScreen, {
    onClose: () => setOpen(false),
    onOpenDex: onOpenDex
  }));
}
