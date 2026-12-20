const SUPABASE_URL = 'https://zrzevudkbgtxlbvmuziy.supabase.co';
const SUPABASE_KEY = 'sb_publishable_D4WJBXJ1xE97amndZarEPw_0M4LAwOp';
const SB_HEADERS = {
  'apikey': SUPABASE_KEY,
  'Content-Type': 'application/json'
};
const SB_WRITE_RPCS = Object.freeze(['card_battle_pvp_report', 'rhythm_beat_rank_put', 'card_rank_put', 'card_deck_replay_put', 'card_cup_deposit', 'card_cup_join_pay', 'card_cup_claim', 'card_cup_prize_set', 'card_cup_cohost_invite', 'card_cup_cohost_answer', 'card_cup_cohost_remove', 'monsuc_rank_submit', 'monsuc_rank_submit_beta2', 'monsuc_rank_submit_beta3', 'monsuc_rank_submit_beta4', 'xmas_novel_rank_submit', 'cloud_save_put', 'cloud_save_forget', 'cloud_handoff_put', 'cloud_handoff_take', 'beat_quest_rank_put']);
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
      if (stubbed.some(t => typeof t === 'string' && t && (path.startsWith('/rest/v1/' + t) || path.startsWith('/rest/v1/rpc/' + t) || path.startsWith('/functions/v1/' + t)))) return false;
    }
    return true;
  } catch {
    return false;
  }
};
try {
  if (typeof window !== 'undefined' && typeof window.fetch === 'function' && !window.__mhSupabaseWriteGuard) {
    const realFetch = window.fetch.bind(window);
    window.__mhSupabaseWriteGuard = true;
    window.fetch = (input, init) => {
      const url = typeof input === 'string' ? input : input && input.url || '';
      const method = init && init.method || input && typeof input === 'object' && input.method || 'GET';
      if (sbAutomationWriteBlocked(url, method)) {
        try {
          console.info('[supabase] 自動操作のブラウザなので本物へは書き込まない:', String(method).toUpperCase(), String(url).split('?')[0].replace(SUPABASE_URL, ''));
        } catch {}
        return Promise.resolve(new Response('[]', {
          status: 201,
          headers: {
            'Content-Type': 'application/json'
          }
        }));
      }
      return realFetch(input, init);
    };
  }
} catch {}
const PRO_RANKING_PREFIX = 'Pro';
const EXTREME_RANKING_PREFIX = 'Extreme';
const TACTICS_RANKING_PREFIX = 'Tactics';
const TACTICS_PRO_RANKING_PREFIX = `${TACTICS_RANKING_PREFIX}${PRO_RANKING_PREFIX}`;
const TACTICS_PRO_BETA_SUFFIX = 'Beta';
const tacticsProRankingPrefix = () => TACTICS_MODE_PUBLIC_RELEASE ? TACTICS_PRO_RANKING_PREFIX : `${TACTICS_PRO_RANKING_PREFIX}${TACTICS_PRO_BETA_SUFFIX}`;
const RANKING_DIFFICULTY_KEYS = Object.freeze([...Object.keys(DIFFICULTY_SETTINGS), ...Object.keys(DIFFICULTY_SETTINGS).map(key => `${PRO_RANKING_PREFIX}${key}`), ...TACTICS_DIFFICULTY_IDS.map(key => `${TACTICS_RANKING_PREFIX}${key}`), ...TACTICS_DIFFICULTY_IDS.map(key => `${TACTICS_PRO_RANKING_PREFIX}${key}`), ...TACTICS_DIFFICULTY_IDS.map(key => `${TACTICS_PRO_RANKING_PREFIX}${TACTICS_PRO_BETA_SUFFIX}${key}`), ...ALL_EXTREME_DIFFICULTIES.map(setting => `${EXTREME_RANKING_PREFIX}${setting.id}`)]);
const SPECIES_RANKING_PREFIX = 'Species';
const SPECIES_RANKING_SEPARATOR = '-';
const TACTICS_SPECIES_RANKING_PREFIX = `${TACTICS_RANKING_PREFIX}${SPECIES_RANKING_PREFIX}`;
const speciesRankingPrefixOf = mode => mode === BATTLE_MODE_TACTICS_SPECIES ? TACTICS_SPECIES_RANKING_PREFIX : SPECIES_RANKING_PREFIX;
const speciesRankingModeOf = prefix => String(prefix).toLowerCase() === TACTICS_SPECIES_RANKING_PREFIX.toLowerCase() ? BATTLE_MODE_TACTICS_SPECIES : BATTLE_MODE_SPECIES_CHALLENGE;
const isSpeciesRankingPrefix = prefix => {
  const lower = String(prefix).toLowerCase();
  return lower === SPECIES_RANKING_PREFIX.toLowerCase() || lower === TACTICS_SPECIES_RANKING_PREFIX.toLowerCase();
};
const speciesChallengeRankingDifficulty = (speciesId, difficultyId, mode = BATTLE_MODE_SPECIES_CHALLENGE) => {
  const lineage = speciesChallengeLineages().find(item => item.id === speciesId);
  if (!lineage || !SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId)) return null;
  return `${speciesRankingPrefixOf(mode)}${SPECIES_RANKING_SEPARATOR}${lineage.id}${SPECIES_RANKING_SEPARATOR}${difficultyId}`;
};
const parseSpeciesChallengeRankingDifficulty = key => {
  const parts = String(key ?? '').trim().split(SPECIES_RANKING_SEPARATOR);
  if (parts.length !== 3 || !isSpeciesRankingPrefix(parts[0])) return null;
  const lineage = speciesChallengeLineages().find(item => item.id.toLowerCase() === parts[1].toLowerCase());
  const difficultyId = SPECIES_CHALLENGE_DIFFICULTY_IDS.find(id => id.toLowerCase() === parts[2].toLowerCase());
  return lineage && difficultyId ? {
    speciesId: lineage.id,
    difficultyId,
    mode: speciesRankingModeOf(parts[0])
  } : null;
};
const SPECIES_RANKING_ALL_ID = 'all';
const SPECIES_RANK_TAB_ALL = 'allSpecies';
const SPECIES_RANK_TAB_SELF_BEST = 'selfBest';
const speciesChallengeAllRankingDifficulty = (difficultyId, mode = BATTLE_MODE_SPECIES_CHALLENGE) => SPECIES_CHALLENGE_DIFFICULTY_IDS.includes(difficultyId) ? `${speciesRankingPrefixOf(mode)}${SPECIES_RANKING_SEPARATOR}${SPECIES_RANKING_ALL_ID}${SPECIES_RANKING_SEPARATOR}${difficultyId}` : null;
const parseSpeciesChallengeAllRankingDifficulty = key => {
  const parts = String(key ?? '').trim().split(SPECIES_RANKING_SEPARATOR);
  if (parts.length !== 3 || !isSpeciesRankingPrefix(parts[0])) return null;
  if (parts[1].toLowerCase() !== SPECIES_RANKING_ALL_ID) return null;
  if (speciesChallengeLineages().some(item => item.id.toLowerCase() === SPECIES_RANKING_ALL_ID)) return null;
  const difficultyId = SPECIES_CHALLENGE_DIFFICULTY_IDS.find(id => id.toLowerCase() === parts[2].toLowerCase());
  return difficultyId ? {
    difficultyId,
    mode: speciesRankingModeOf(parts[0])
  } : null;
};
const speciesChallengeAllRankingMembers = (difficultyId, mode = BATTLE_MODE_SPECIES_CHALLENGE) => speciesChallengeLineages().map(lineage => speciesChallengeRankingDifficulty(lineage.id, difficultyId, mode)).filter(Boolean);
const speciesRankingLabel = difficultyKey => {
  const parsed = parseSpeciesChallengeRankingDifficulty(difficultyKey);
  if (!parsed) return null;
  const lineage = speciesChallengeLineages().find(item => item.id === parsed.speciesId);
  return lineage ? `${lineage.name}種` : null;
};
const normalizeExtremeDifficulty = value => ALL_EXTREME_DIFFICULTIES.find(setting => setting.id === value) ? value : EXTREME_SETTING.id;
const rankingDifficultyForMode = (mode, diff, speciesId = null) => {
  if (isRaidJackMode(mode)) throw new Error(`raid jack has no ranking difficulty: ${String(mode)}`);
  if (isSpeciesChallengeMode(mode)) {
    const key = speciesChallengeRankingDifficulty(speciesId, diff, mode);
    if (!key) throw new Error(`unknown species challenge ranking: ${String(speciesId)}/${String(diff)}`);
    return key;
  }
  if (typeof EXTREME_MODE !== 'undefined' && EXTREME_MODE && mode === EXTREME_MODE.id) {
    return `${EXTREME_RANKING_PREFIX}${normalizeExtremeDifficulty(diff)}`;
  }
  if (mode === BATTLE_MODE_TACTICS_PRO) {
    return `${tacticsProRankingPrefix()}${normalizeBattleDifficulty(diff)}`;
  }
  if (isTacticsMode(mode)) return `${TACTICS_RANKING_PREFIX}${normalizeBattleDifficulty(diff)}`;
  return isProMode(mode) ? `${PRO_RANKING_PREFIX}${normalizeBattleDifficulty(diff)}` : normalizeBattleDifficulty(diff);
};
const rankingDifficultyBase = key => {
  const text = String(key || '');
  const species = parseSpeciesChallengeRankingDifficulty(text);
  if (species) return species.difficultyId;
  if (text.startsWith(EXTREME_RANKING_PREFIX)) return text.slice(EXTREME_RANKING_PREFIX.length);
  if (text.startsWith(`${TACTICS_PRO_RANKING_PREFIX}${TACTICS_PRO_BETA_SUFFIX}`)) {
    return text.slice(TACTICS_PRO_RANKING_PREFIX.length + TACTICS_PRO_BETA_SUFFIX.length);
  }
  if (text.startsWith(TACTICS_PRO_RANKING_PREFIX)) return text.slice(TACTICS_PRO_RANKING_PREFIX.length);
  if (text.startsWith(TACTICS_RANKING_PREFIX)) return text.slice(TACTICS_RANKING_PREFIX.length);
  return text.startsWith(PRO_RANKING_PREFIX) ? text.slice(PRO_RANKING_PREFIX.length) : text;
};
const normalizeRankingDifficulty = value => {
  const species = parseSpeciesChallengeRankingDifficulty(value);
  if (species) return speciesChallengeRankingDifficulty(species.speciesId, species.difficultyId, species.mode);
  const speciesAll = parseSpeciesChallengeAllRankingDifficulty(value);
  if (speciesAll) return speciesChallengeAllRankingDifficulty(speciesAll.difficultyId, speciesAll.mode);
  const compact = String(value ?? '').trim().replace(/\s+/g, '').toLowerCase();
  const canonical = RANKING_DIFFICULTY_KEYS.find(key => key.toLowerCase() === compact);
  if (!canonical) throw new Error(`unknown ranking difficulty: ${String(value)}`);
  return canonical;
};
const rankingDifficultyKey = value => normalizeRankingDifficulty(value);
const RANKING_SCORE_LIMIT = 50;
const RANKING_BULK_LIMIT = 20;
const rankingDebugEnabled = () => {
  try {
    return window.localStorage.getItem('mh_ranking_debug') === '1';
  } catch {
    return false;
  }
};
const rankingLog = (requestId, event, detail = {}) => {
  if (rankingDebugEnabled()) console.info('[ranking][diagnostic]', {
    requestId,
    event,
    at: new Date().toISOString(),
    ...detail
  });
};
const RANKING_LEVEL_FETCH_LIMIT = 120;
const BOND_RANKING_ORDERS = ['created_at.desc.nullslast', 'id.desc'];
const RANKING_BREEDER_PAGE_SIZE = 2000;
const RANKING_BREEDER_MAX_ROWS = 24000;
const RANKING_BREEDER_MAX_PAGES = 12;
const RANKING_SELECT_FULL = 'user_name,hero,party,score,level,icon,created_at';
const RANKING_SELECT_NO_PARTY = 'user_name,hero,score,level,icon,created_at';
const RANKING_SELECT_BREEDER = 'user_name,level,icon';
const RANKING_RUN_STATS_COLUMNS = 'turns,reached_wave';
let _rankingRunStatsUnavailable = false;
const rankingRunStatsUnavailable = () => _rankingRunStatsUnavailable;
const _isMissingColumnError = (status, body) => {
  if (status !== 400) return false;
  const text = String(body || '');
  if (!/turns|reached_wave/i.test(text)) return false;
  return /PGRST204|PGRST100|42703|does not exist|Could not find the/i.test(text);
};
let _rankingPlayedTurnsUnavailable = false;
const _isMissingPlayedTurnsError = (status, body) => {
  if (status !== 400) return false;
  const text = String(body || '');
  if (!/played_turns/i.test(text)) return false;
  return /PGRST204|PGRST100|42703|does not exist|Could not find the/i.test(text);
};
const rankingSelectWithRunStats = base => _rankingRunStatsUnavailable || !base || !base.includes('score') ? base : `${base},${RANKING_RUN_STATS_COLUMNS}`;
const RANKING_PROFILE_FRAME_COLUMN = 'profile_frame';
let _rankingProfileFrameUnavailable = false;
const rankingProfileFrameUnavailable = () => _rankingProfileFrameUnavailable;
const _isMissingProfileFrameError = (status, body) => {
  if (status !== 400 && status !== 404) return false;
  const text = String(body || '');
  if (!/profile_frame/i.test(text)) return false;
  return /PGRST202|PGRST204|PGRST205|PGRST200|PGRST100|42703|42883|does not exist|Could not find the/i.test(text);
};
const rankingSelectWithProfileFrame = base => _rankingProfileFrameUnavailable || !base ? base : `${base},${RANKING_PROFILE_FRAME_COLUMN}`;
const rankingSelectWithBreederId = base => _rankingBreederIdUnavailable || !base ? base : `${base},breeder_id`;
const rankingRowWithoutProfileFrame = row => {
  const {
    profile_frame,
    ...rest
  } = row || {};
  return rest;
};
const rankingProfileFrameFromRow = row => normalizeProfileFrameId(row?.profile_frame);
const bondLevelRowToEntry = row => applyLatestBreederProfile(bondLevelRowFromRow(row));
const bondLevelRowFromRow = row => {
  const monsterId = row?.monster_id || null;
  const monName = ALL_PLAYER_MONSTERS[monsterId]?.name || row?.mon_name || null;
  const bondLevel = Number(row?.bond_level);
  if (!monName || !Number.isFinite(bondLevel) || bondLevel <= 0) return null;
  const individualId = String(row?.individual_id || '');
  return {
    userName: row?.user_name || '名無しのブリーダー',
    breederId: typeof row?.breeder_id === 'string' && row.breeder_id ? row.breeder_id : null,
    icon: row?.icon ?? null,
    profileFrame: rankingProfileFrameFromRow(row),
    monName,
    bondLevel,
    monsterId,
    imgUrl: ALL_PLAYER_MONSTERS[monsterId]?.iconUrl || null,
    emoji: ALL_PLAYER_MONSTERS[monsterId]?.emoji || null,
    masuId: individualId.startsWith('legacy:') ? null : individualId || null,
    detail: row?.detail ?? null,
    colors: Array.isArray(row?.colors) ? row.colors : [],
    individualId
  };
};
const bondRankingIndividualOf = e => e?.individualId || (e?.masuId != null && String(e.masuId) !== '' ? String(e.masuId) : `legacy:${e?.monsterId || e?.monName}`);
const bondRankingKeyOf = (e, bridge = null) => {
  const id = resolveBreederIdFor(e, bridge);
  return id ? `id:${id}\u0000${bondRankingIndividualOf(e)}` : `name:${e?.userName}\u0000${bondRankingIndividualOf(e)}`;
};
const mergeBondRankingEntries = (primaryEntries, legacyEntries) => {
  const merged = new Map();
  const bridge = breederIdBridgeFrom([...(primaryEntries || []), ...(legacyEntries || [])]);
  const put = (e, onlyIfNew) => {
    if (!e) return;
    const key = bondRankingKeyOf(e, bridge);
    const current = merged.get(key);
    if (!current) {
      merged.set(key, e);
      return;
    }
    if (onlyIfNew) return;
    if ((Number(e.bondLevel) || 0) > (Number(current.bondLevel) || 0)) merged.set(key, e);
  };
  (primaryEntries || []).forEach(e => put(e, false));
  (legacyEntries || []).forEach(e => put(e, true));
  return [...merged.values()].sort((a, b) => b.bondLevel - a.bondLevel);
};
const pickTopPerBreederMonster = sortedEntries => {
  const list = Array.isArray(sortedEntries) ? sortedEntries : [];
  const bridge = breederIdBridgeFrom(list);
  const seen = new Set();
  return list.filter(e => {
    if (!e) return false;
    const id = resolveBreederIdFor(e, bridge);
    const key = `${id ? `id:${id}` : `name:${e.userName}`}\u0000${e.monsterId || e.monName || ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
const BOND_LEVELS_TABLE = 'bond_levels';
const BOND_LEVELS_SELECT = 'user_name,individual_id,monster_id,mon_name,bond_level,icon,detail,colors';
let _bondLevelsProfileFrameUnavailable = false;
const bondLevelsProfileFrameUnavailable = () => _bondLevelsProfileFrameUnavailable;
const bondLevelRowsWithoutProfileFrame = rows => (Array.isArray(rows) ? rows : []).map(row => rankingRowWithoutProfileFrame(row));
let _bondLevelsBreederIdUnavailable = false;
const bondLevelsBreederIdUnavailable = () => _bondLevelsBreederIdUnavailable;
const bondLevelRowsWithoutBreederId = rows => (Array.isArray(rows) ? rows : []).map(row => {
  const {
    breeder_id,
    ...rest
  } = row || {};
  return rest;
});
const bondLevelsSelectColumns = () => {
  let select = BOND_LEVELS_SELECT;
  if (!_bondLevelsProfileFrameUnavailable) select += `,${RANKING_PROFILE_FRAME_COLUMN}`;
  if (!_bondLevelsBreederIdUnavailable) select += ',breeder_id';
  return select;
};
const BOND_LEVELS_FETCH_LIMIT = 1000;
let _bondLevelsUnavailable = false;
const bondLevelsUnavailable = () => _bondLevelsUnavailable;
const _isMissingTableError = (status, body) => {
  if (status !== 404) return false;
  return /PGRST205|Could not find the table|does not exist/i.test(String(body || ''));
};
const sbFetchBondLevels = async (requestId = 'untracked') => {
  if (_bondLevelsUnavailable) return null;
  await ensureBreederProfiles(requestId);
  const select = bondLevelsSelectColumns();
  const url = `${SUPABASE_URL}/rest/v1/${BOND_LEVELS_TABLE}?select=${select}` + `&order=bond_level.desc.nullslast&limit=${BOND_LEVELS_FETCH_LIMIT}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok) {
      if (select.includes(RANKING_PROFILE_FRAME_COLUMN) && _isMissingProfileFrameError(res.status, body)) {
        _bondLevelsProfileFrameUnavailable = true;
        rankingLog(requestId, 'bond-levels-profile-frame-missing', {
          status: res.status
        });
        return sbFetchBondLevels(requestId);
      }
      if (select.includes(',breeder_id') && _isMissingBreederIdError(res.status, body)) {
        _bondLevelsBreederIdUnavailable = true;
        rankingLog(requestId, 'bond-levels-breeder-id-missing', {
          status: res.status
        });
        return sbFetchBondLevels(requestId);
      }
      if (_isMissingTableError(res.status, body)) {
        _bondLevelsUnavailable = true;
        rankingLog(requestId, 'bond-levels-missing', {
          status: res.status
        });
        return null;
      }
      throw new Error(`bond_levels ${res.status}: ${body || res.statusText}`);
    }
    const rows = JSON.parse(body || '[]');
    rankingLog(requestId, 'bond-levels-fetched', {
      received: Array.isArray(rows) ? rows.length : 0
    });
    rememberLooksFromRows(rows);
    return Array.isArray(rows) ? rows : [];
  } finally {
    clearTimeout(timer);
  }
};
const sbUpsertBondLevels = async rows => {
  if (_bondLevelsUnavailable || !Array.isArray(rows) || rows.length === 0) return false;
  let payload = _bondLevelsProfileFrameUnavailable ? bondLevelRowsWithoutProfileFrame(rows) : rows;
  if (_bondLevelsBreederIdUnavailable) payload = bondLevelRowsWithoutBreederId(payload);
  const url = `${SUPABASE_URL}/rest/v1/${BOND_LEVELS_TABLE}?on_conflict=user_name,individual_id`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    if (!res.ok) {
      const body = await res.text();
      if (!_bondLevelsProfileFrameUnavailable && _isMissingProfileFrameError(res.status, body)) {
        _bondLevelsProfileFrameUnavailable = true;
        return sbUpsertBondLevels(bondLevelRowsWithoutProfileFrame(rows));
      }
      if (!_bondLevelsBreederIdUnavailable && _isMissingBreederIdError(res.status, body)) {
        _bondLevelsBreederIdUnavailable = true;
        return sbUpsertBondLevels(bondLevelRowsWithoutBreederId(rows));
      }
      if (_isMissingTableError(res.status, body)) {
        _bondLevelsUnavailable = true;
        return false;
      }
      throw new Error(`bond_levels upsert ${res.status}: ${body || res.statusText}`);
    }
    return true;
  } finally {
    clearTimeout(timer);
  }
};
const bondLevelRowsFromParty = (userName, icon, party, profileFrame = null, breederId = null) => {
  const byIndividual = new Map();
  (Array.isArray(party) ? party : []).forEach(member => {
    const bondLevel = Number(member?.bondLevel);
    if (!member || !Number.isFinite(bondLevel) || bondLevel <= 0) return;
    const monsterId = member.baseId || member.monsterId || member.id || null;
    const monName = ALL_PLAYER_MONSTERS[monsterId]?.name || member.name || null;
    if (!monName) return;
    const individualId = member.masuId != null && String(member.masuId) !== '' ? String(member.masuId) : `legacy:${monsterId || monName}`;
    const current = byIndividual.get(individualId);
    if (current && current.bond_level >= bondLevel) return;
    byIndividual.set(individualId, {
      user_name: userName || '名無しのブリーダー',
      individual_id: individualId,
      ...(typeof breederId === 'string' && breederId ? {
        breeder_id: breederId
      } : {}),
      monster_id: monsterId,
      mon_name: monName,
      bond_level: Math.floor(bondLevel),
      icon: icon ?? null,
      ...(rankingProfileFrameValue(profileFrame) ? {
        profile_frame: rankingProfileFrameValue(profileFrame)
      } : {}),
      detail: member.detail ?? null,
      colors: Array.isArray(member.colors) ? member.colors : null
    });
  });
  return [...byIndividual.values()];
};
const BOND_LIVE_SYNC_KEY = 'mh_bond_live_sync_v1';
const BOND_LIVE_SYNC_DELAY_MS = 4000;
const BOND_LIVE_SYNC_MIN_INTERVAL_MS = 20000;
const BOND_LIVE_SYNC_CHUNK = 50;
const bondLevelRowsFromMasuMons = (userName, icon, masuMons, profileFrame = null, breederId = null) => {
  const members = (Array.isArray(masuMons) ? masuMons : []).map(masu => {
    if (!masu || masu.id == null || !ALL_PLAYER_MONSTERS[masu.baseId]) return null;
    const colors = rankingPartyColors(masu.baseId, getMasuColors(masu));
    const dyed = colors.some(Boolean);
    return {
      id: masu.baseId,
      baseId: masu.baseId,
      monsterId: masu.baseId,
      masuId: masu.id,
      name: ALL_PLAYER_MONSTERS[masu.baseId]?.name || null,
      bondLevel: masuBondLevelInfo(masu).level,
      ...(dyed ? {
        colors
      } : {}),
      detail: rankingMasuDetail(masu)
    };
  }).filter(Boolean);
  return bondLevelRowsFromParty(userName, icon, members, profileFrame, breederId);
};
const bondLevelRowSignature = row => {
  const source = JSON.stringify(row || null);
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
};
const normalizeBondLiveSync = raw => {
  const src = raw && typeof raw === 'object' && !Array.isArray(raw) && raw.sent && typeof raw.sent === 'object' && !Array.isArray(raw.sent) ? raw.sent : {};
  const sent = {};
  Object.keys(src).forEach(key => {
    if (typeof src[key] === 'string') sent[key] = src[key];
  });
  return {
    version: 1,
    sent
  };
};
const bondLiveSyncKeyOf = row => `${row.user_name}\u001f${row.individual_id}`;
const bondLevelRowsToSync = (rows, sent) => (Array.isArray(rows) ? rows : []).filter(row => (sent || {})[bondLiveSyncKeyOf(row)] !== bondLevelRowSignature(row));
const sbFetchRankings = async (diff, limit = RANKING_SCORE_LIMIT, order = 'score.desc.nullslast', offset = 0, requestId = 'untracked', selectColumns = RANKING_SELECT_FULL) => {
  await ensureBreederProfiles(requestId);
  const normalizedDifficulty = diff == null ? null : normalizeRankingDifficulty(diff);
  const baseSelect = selectColumns || RANKING_SELECT_FULL;
  const select = rankingSelectWithBreederId(rankingSelectWithProfileFrame(rankingSelectWithRunStats(baseSelect)));
  const speciesAllDifficulty = normalizedDifficulty == null ? null : parseSpeciesChallengeAllRankingDifficulty(normalizedDifficulty);
  const speciesAllMembers = speciesAllDifficulty ? speciesChallengeAllRankingMembers(speciesAllDifficulty.difficultyId, speciesAllDifficulty.mode) : [];
  const difficultyFilter = normalizedDifficulty == null ? '' : speciesAllDifficulty ? `&difficulty=in.(${speciesAllMembers.map(key => encodeURIComponent(`"${key}"`)).join(',')})` : `&difficulty=eq.${encodeURIComponent(normalizedDifficulty)}`;
  if (speciesAllDifficulty && speciesAllMembers.length === 0) return [];
  const selectWithDifficulty = speciesAllDifficulty ? `${select},difficulty` : select;
  const url = `${SUPABASE_URL}/rest/v1/rankings?select=${selectWithDifficulty}${difficultyFilter}&order=${order}&limit=${limit}&offset=${offset}`;
  const startedAt = Date.now();
  rankingLog(requestId, 'request-start', {
    difficulty: normalizedDifficulty,
    requestedDifficulty: diff,
    category: 'ranking',
    rankingType: order,
    table: 'rankings',
    columns: select,
    limit,
    offset,
    url,
    supabaseUrl: SUPABASE_URL,
    keyLoaded: Boolean(SUPABASE_KEY),
    keyType: SUPABASE_KEY.startsWith('sb_publishable_') ? 'publishable' : 'legacy'
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    rankingLog(requestId, 'supabase-response', {
      difficulty: normalizedDifficulty,
      endedAt: new Date().toISOString(),
      elapsedMs: Date.now() - startedAt,
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
      dataCount: res.ok ? (() => {
        try {
          const parsed = JSON.parse(body);
          return Array.isArray(parsed) ? parsed.length : null;
        } catch {
          return null;
        }
      })() : null,
      error: res.ok ? null : body
    });
    if (!res.ok) {
      if (select.includes(',breeder_id') && _isMissingBreederIdError(res.status, body)) {
        _rankingBreederIdUnavailable = true;
        rankingLog(requestId, 'breeder-id-column-missing-on-select', {
          status: res.status
        });
        return sbFetchRankings(diff, limit, order, offset, requestId, baseSelect);
      }
      if (select.includes(RANKING_PROFILE_FRAME_COLUMN) && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', {
          status: res.status
        });
        return sbFetchRankings(diff, limit, order, offset, requestId, baseSelect);
      }
      if (select !== baseSelect && _isMissingColumnError(res.status, body)) {
        _rankingRunStatsUnavailable = true;
        rankingLog(requestId, 'run-stats-columns-missing', {
          status: res.status
        });
        return sbFetchRankings(diff, limit, order, offset, requestId, baseSelect);
      }
      throw new Error(`fetch ${res.status} ${res.statusText}; url=${url}; response=${body || '(empty)'}`);
    }
    try {
      const rows = JSON.parse(body);
      rememberLooksFromRows(rows);
      return rows;
    } catch (e) {
      throw new Error(`invalid JSON; url=${url}; response=${body || '(empty)'}; error=${e.message}`);
    }
  } catch (error) {
    const normalized = error?.name === 'AbortError' ? new Error(`ranking request timed out after 8000ms; url=${url}`) : error;
    rankingLog(requestId, 'supabase-error', {
      difficulty: normalizedDifficulty,
      endedAt: new Date().toISOString(),
      elapsedMs: Date.now() - startedAt,
      timeout: error?.name === 'AbortError',
      networkError: error instanceof TypeError,
      name: normalized?.name,
      message: normalized?.message,
      stack: normalized?.stack
    });
    throw normalized;
  } finally {
    clearTimeout(timer);
  }
};
const aggregateBreederLevels = rows => {
  const byBreeder = new Map();
  const bridge = breederIdBridgeFrom(rows);
  (rows || []).forEach(r => {
    const name = r?.userName || '名無しのブリーダー';
    const id = resolveBreederIdFor(r, bridge);
    const key = id ? `id:${id}` : `name:${name}`;
    const lv = Number(r?.level) || 0;
    const cur = byBreeder.get(key);
    if (!cur || lv > cur.level) byBreeder.set(key, {
      ...r,
      userName: name,
      level: lv
    });
  });
  return [...byBreeder.values()].filter(x => x.level > 0).sort((a, b) => b.level - a.level);
};
const sbFetchAllBreederRows = async (requestId = 'untracked') => {
  const all = [];
  let pageSize = RANKING_BREEDER_PAGE_SIZE;
  let offset = 0;
  for (let page = 0; page < RANKING_BREEDER_MAX_PAGES && offset < RANKING_BREEDER_MAX_ROWS; page++) {
    const got = await sbFetchRankings(null, pageSize, 'level.desc.nullslast', offset, requestId, RANKING_SELECT_BREEDER);
    const rows = Array.isArray(got) ? got : [];
    all.push(...rows);
    rankingLog(requestId, 'breeder-page', {
      page,
      offset,
      pageSize,
      received: rows.length,
      total: all.length
    });
    if (rows.length === 0) break;
    if (page === 0 && rows.length < pageSize) pageSize = rows.length;
    if (rows.length < pageSize) break;
    offset += rows.length;
  }
  return all;
};
const sbInsertScore = async row => {
  if (typeof row?.clear_id !== 'string' || !row.clear_id.trim()) {
    throw new Error('ranking clear_id is required; unsafe insert skipped');
  }
  const normalizedRow = {
    ...row,
    difficulty: normalizeRankingDifficulty(row?.difficulty)
  };
  if (_rankingRunStatsUnavailable) {
    delete normalizedRow.turns;
    delete normalizedRow.reached_wave;
  }
  if (_rankingProfileFrameUnavailable) delete normalizedRow.profile_frame;
  if (_rankingPlayedTurnsUnavailable) delete normalizedRow.played_turns;
  const requestId = `insert-${normalizedRow.difficulty}-${Date.now()}`;
  const query = '?on_conflict=clear_id';
  const prefer = 'resolution=ignore-duplicates,return=minimal';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    rankingLog(requestId, 'insert-start', {
      difficulty: normalizedRow.difficulty,
      table: 'rankings',
      clearId: normalizedRow.clear_id,
      score: normalizedRow.score,
      userName: normalizedRow.user_name,
      level: normalizedRow.level,
      hasIcon: Boolean(normalizedRow.icon),
      columns: Object.keys(normalizedRow),
      payload: normalizedRow
    });
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rankings${query}`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': prefer
      },
      body: JSON.stringify(normalizedRow),
      signal: controller.signal
    });
    const body = await res.text();
    let errorCode = null;
    if (body) {
      try {
        errorCode = JSON.parse(body)?.code || null;
      } catch {}
    }
    const isUniqueViolation = res.status === 409 && errorCode === '23505';
    rankingLog(requestId, 'insert-response', {
      difficulty: normalizedRow.difficulty,
      clearId: normalizedRow.clear_id,
      status: res.status,
      statusText: res.statusText,
      ok: res.ok,
      errorCode,
      isUniqueViolation,
      error: res.ok ? null : body || res.statusText
    });
    if (!res.ok) {
      if (!_rankingPlayedTurnsUnavailable && normalizedRow.played_turns !== undefined && _isMissingPlayedTurnsError(res.status, body)) {
        _rankingPlayedTurnsUnavailable = true;
        rankingLog(requestId, 'played-turns-column-missing', {
          status: res.status
        });
        const {
          played_turns,
          ...withoutPlayedTurns
        } = normalizedRow;
        return sbInsertScore(withoutPlayedTurns);
      }
      if (!_rankingProfileFrameUnavailable && normalizedRow.profile_frame !== undefined && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', {
          status: res.status
        });
        return sbInsertScore(rankingRowWithoutProfileFrame(normalizedRow));
      }
      if (!_rankingRunStatsUnavailable && (normalizedRow.turns !== undefined || normalizedRow.reached_wave !== undefined) && _isMissingColumnError(res.status, body)) {
        _rankingRunStatsUnavailable = true;
        rankingLog(requestId, 'run-stats-columns-missing', {
          status: res.status
        });
        const {
          turns,
          reached_wave,
          ...withoutRunStats
        } = normalizedRow;
        return sbInsertScore(withoutRunStats);
      }
      const error = new Error(`insert ${res.status}: ${body || res.statusText}`);
      error.status = res.status;
      error.body = body;
      error.code = errorCode;
      error.isUniqueViolation = isUniqueViolation;
      throw error;
    }
    return {
      saved: true,
      status: res.status,
      body,
      row: normalizedRow
    };
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('ranking insert timed out after 8000ms');
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
try {
  if (typeof window !== 'undefined') window.__mhTestHooks = {
    ...(window.__mhTestHooks || {}),
    sbInsertScore,
    rankingRunStatsUnavailable
  };
} catch {}
const persistRankingScore = async ({
  row,
  insertScore = sbInsertScore,
  saveLocal
}) => {
  try {
    const response = await insertScore(row);
    return {
      nationalSaved: response?.saved === true,
      localSaved: false,
      response,
      error: null
    };
  } catch (error) {
    let localSaved = false;
    try {
      await saveLocal(error);
      localSaved = true;
    } catch (localError) {
      console.error('[ranking] local fallback also failed:', localError && localError.message ? localError.message : localError);
    }
    return {
      nationalSaved: false,
      localSaved,
      response: null,
      error
    };
  }
};
const RANKING_RESEND_LIMIT = 10;
const RANKING_RESEND_DELAY_MS = 4000;
const RHYTHM_RANKING_RETRY_DELAYS_MS = [12000, 45000, 150000];
const RHYTHM_RANKING_SUBMIT_WAIT_MS = 9000;
const RHYTHM_RANKING_RESEND_WAIT_MS = 10000;
const pendingLocalRankingEntries = list => (Array.isArray(list) ? list : []).filter(entry => entry && typeof entry === 'object' && entry.nationalSaved === false && typeof entry.clearId === 'string' && entry.clearId.length > 0 && Number.isFinite(Number(entry.score)));
const RANKING_CREATED_AT_MIN_MS = Date.UTC(2024, 0, 1);
const rankingCreatedAtFromLocal = atMs => {
  const ms = Number(atMs);
  if (!Number.isFinite(ms)) return null;
  if (ms < RANKING_CREATED_AT_MIN_MS || ms > Date.now() + 60 * 1000) return null;
  try {
    return new Date(ms).toISOString();
  } catch {
    return null;
  }
};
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
    ...(Number.isFinite(level) ? {
      level
    } : {}),
    ...(entry.icon ? {
      icon: entry.icon
    } : {}),
    clear_id: entry.clearId,
    ...(Number.isFinite(reachedWave) && reachedWave > 0 ? {
      reached_wave: reachedWave
    } : {}),
    ...(Number.isFinite(turns) && turns > 0 ? {
      turns
    } : {}),
    ...(Number.isFinite(playedTurns) && playedTurns > 0 ? {
      played_turns: playedTurns
    } : {}),
    ...(entry.breederId ? {
      breeder_id: entry.breederId
    } : {}),
    ...(entry.profileFrame ? {
      profile_frame: entry.profileFrame
    } : {}),
    ...(createdAt ? {
      created_at: createdAt
    } : {})
  };
};
const markLocalRankingEntriesSent = (list, sentClearIds) => {
  const sent = new Set(Array.isArray(sentClearIds) ? sentClearIds : []);
  if (!Array.isArray(list) || sent.size === 0) return Array.isArray(list) ? list : [];
  return list.map(entry => entry && sent.has(entry.clearId) ? {
    ...entry,
    nationalSaved: true,
    nationalError: undefined,
    resentAt: Date.now()
  } : entry);
};
const insertResentRankingRow = async (insert, row) => {
  try {
    return await insert(row);
  } catch (error) {
    if (!row || row.created_at === undefined) throw error;
    const playedMs = Date.parse(row.created_at);
    const week = typeof rhythmWeekWindow === 'function' ? rhythmWeekWindow(Date.now()) : null;
    const inThisWeek = Number.isFinite(playedMs) && week && playedMs >= Number(week.startMs) && playedMs < Number(week.endMs);
    if (!inThisWeek) {
      console.error('[ranking] resend kept pending (created_at rejected, old record):', error && error.message ? error.message : error);
      return {
        saved: false,
        keptPending: true
      };
    }
    const {
      created_at,
      ...withoutCreatedAt
    } = row;
    return await insert(withoutCreatedAt);
  }
};
const createRunId = () => globalThis.crypto?.randomUUID?.() || `run_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
const BREEDER_PROFILES_TABLE = 'breeder_profiles';
const BREEDER_PROFILES_SELECT = 'breeder_id,user_name,icon,profile_frame';
const BREEDER_PROFILES_FETCH_LIMIT = 5000;
const BREEDER_PROFILES_TTL_MS = 60 * 1000;
let _breederProfilesUnavailable = false;
const breederProfilesUnavailable = () => _breederProfilesUnavailable;
let _breederProfileById = new Map();
let _breederProfileByName = new Map();
let _breederProfilesFetchedAt = 0;
let _breederProfilesPending = null;
const setBreederProfiles = rows => {
  const byId = new Map(),
    nameCount = new Map(),
    byName = new Map();
  (Array.isArray(rows) ? rows : []).forEach(row => {
    const id = typeof row?.breeder_id === 'string' ? row.breeder_id.trim() : '';
    if (!id) return;
    const profile = {
      breederId: id,
      userName: typeof row?.user_name === 'string' && row.user_name.trim() ? row.user_name : null,
      icon: row?.icon ?? null,
      profileFrame: normalizeProfileFrameId(row?.profile_frame)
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
  return {
    ids: byId.size,
    names: byName.size
  };
};
const sbFetchBreederProfiles = async (requestId = 'untracked') => {
  const url = `${SUPABASE_URL}/rest/v1/${BREEDER_PROFILES_TABLE}?select=${BREEDER_PROFILES_SELECT}` + `&order=updated_at.desc&limit=${BREEDER_PROFILES_FETCH_LIMIT}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok) {
      if (_isMissingTableError(res.status, body)) {
        _breederProfilesUnavailable = true;
        rankingLog(requestId, 'breeder-profiles-missing', {
          status: res.status
        });
        return null;
      }
      throw new Error(`breeder_profiles ${res.status}: ${body || res.statusText}`);
    }
    const rows = JSON.parse(body || '[]');
    const counted = setBreederProfiles(rows);
    rankingLog(requestId, 'breeder-profiles-fetched', {
      received: Array.isArray(rows) ? rows.length : 0,
      ...counted
    });
    return Array.isArray(rows) ? rows : [];
  } finally {
    clearTimeout(timer);
  }
};
const ensureBreederProfiles = async (requestId = 'untracked', {
  force = false
} = {}) => {
  if (_breederProfilesUnavailable) return false;
  if (!force && Date.now() - _breederProfilesFetchedAt < BREEDER_PROFILES_TTL_MS) return true;
  if (_breederProfilesPending) {
    try {
      await _breederProfilesPending;
    } catch {}
    return true;
  }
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
const sbUpsertBreederProfile = async ({
  breederId,
  userName,
  icon,
  profileFrame
}) => {
  if (_breederProfilesUnavailable) return false;
  const id = typeof breederId === 'string' ? breederId.trim() : '';
  if (!id) return false;
  const row = {
    breeder_id: id,
    user_name: userName || '名無しのブリーダー',
    icon: icon ?? null,
    profile_frame: rankingProfileFrameValue(profileFrame)
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${BREEDER_PROFILES_TABLE}?on_conflict=breeder_id`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify([row]),
      signal: controller.signal
    });
    if (!res.ok) {
      const body = await res.text();
      if (_isMissingTableError(res.status, body)) {
        _breederProfilesUnavailable = true;
        return false;
      }
      throw new Error(`breeder_profiles upsert ${res.status}: ${body || res.statusText}`);
    }
    _breederProfileById.set(id, {
      userName: row.user_name,
      icon: row.icon,
      profileFrame: normalizeProfileFrameId(row.profile_frame)
    });
    return true;
  } finally {
    clearTimeout(timer);
  }
};
const BREEDER_LEVELS_TABLE = 'breeder_levels';
const BREEDER_LEVELS_SELECT = 'breeder_id,user_name,level,icon';
const BREEDER_LEVEL_PUBLISH_MIN = 2;
const BREEDER_LEVELS_PAGE_SIZE = 1000;
const BREEDER_LEVELS_MAX_PAGES = 30;
let _breederLevelsUnavailable = false;
const sbUpsertBreederLevel = async ({
  breederId,
  userName,
  icon,
  level
}) => {
  if (_breederLevelsUnavailable) return false;
  const id = typeof breederId === 'string' ? breederId.trim() : '';
  const lv = Math.floor(Number(level));
  if (!id || !Number.isFinite(lv) || lv < 1) return false;
  const row = {
    breeder_id: id,
    user_name: userName || '名無しのブリーダー',
    icon: icon ?? null,
    level: lv
  };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${BREEDER_LEVELS_TABLE}?on_conflict=breeder_id`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'resolution=merge-duplicates,return=minimal'
      },
      body: JSON.stringify([row]),
      signal: controller.signal
    });
    if (!res.ok) {
      const body = await res.text();
      if (_isMissingTableError(res.status, body)) {
        _breederLevelsUnavailable = true;
        return false;
      }
      throw new Error(`breeder_levels upsert ${res.status}: ${body || res.statusText}`);
    }
    return true;
  } finally {
    clearTimeout(timer);
  }
};
const sbFetchBreederLevelRows = async (requestId = 'untracked') => {
  if (_breederLevelsUnavailable) return [];
  const all = [];
  let pageSize = BREEDER_LEVELS_PAGE_SIZE;
  let offset = 0;
  for (let page = 0; page < BREEDER_LEVELS_MAX_PAGES; page++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const url = `${SUPABASE_URL}/rest/v1/${BREEDER_LEVELS_TABLE}?select=${BREEDER_LEVELS_SELECT}` + `&level=gte.${BREEDER_LEVEL_PUBLISH_MIN}&order=level.desc.nullslast,breeder_id.asc&limit=${pageSize}&offset=${offset}`;
      const res = await fetch(url, {
        headers: SB_HEADERS,
        cache: 'no-store',
        signal: controller.signal
      });
      const body = await res.text();
      if (!res.ok) {
        if (_isMissingTableError(res.status, body)) {
          _breederLevelsUnavailable = true;
          return [];
        }
        throw new Error(`breeder_levels ${res.status}: ${body || res.statusText}`);
      }
      const rows = JSON.parse(body || '[]');
      const got = Array.isArray(rows) ? rows : [];
      all.push(...got);
      rankingLog(requestId, 'breeder-levels-page', {
        page,
        offset,
        pageSize,
        received: got.length,
        total: all.length
      });
      if (got.length === 0) break;
      if (page === 0 && got.length < pageSize) pageSize = got.length;
      if (got.length < pageSize) break;
      offset += got.length;
    } catch (error) {
      console.error('[ranking] breeder_levels fetch failed:', error && error.message ? error.message : error);
      break;
    } finally {
      clearTimeout(timer);
    }
  }
  return all.filter(r => r && typeof r === 'object' && Number(r.level) >= BREEDER_LEVEL_PUBLISH_MIN);
};
let _recordLookById = new Map();
let _recordLookByName = new Map();
let _recordIdByName = new Map();
const recordLookCounts = () => ({
  ids: _recordLookById.size,
  names: _recordLookByName.size
});
const _rowIdentityOf = row => {
  const id = typeof row?.breeder_id === 'string' && row.breeder_id ? row.breeder_id : '';
  if (id) return id;
  const key = typeof row?.identity_key === 'string' ? row.identity_key : '';
  return key && !key.startsWith('name:') ? key : '';
};
const _rowLookAt = row => {
  const raw = row?.created_at ?? row?.last_created_at ?? row?.last_at ?? null;
  const ms = raw ? Date.parse(raw) : NaN;
  return Number.isFinite(ms) ? ms : -1;
};
const rememberLooksFromRows = rows => {
  (Array.isArray(rows) ? rows : []).forEach(row => {
    const name = typeof row?.user_name === 'string' && row.user_name ? row.user_name : '';
    const id = _rowIdentityOf(row);
    if (id && name) {
      if (!_recordIdByName.has(name)) _recordIdByName.set(name, id);else if (_recordIdByName.get(name) !== id) _recordIdByName.set(name, null);
    }
    const raw = typeof row?.profile_frame === 'string' ? row.profile_frame.trim() : '';
    if (!raw) return;
    const frame = typeof normalizeProfileFrameId === 'function' ? normalizeProfileFrameId(raw) : raw;
    const noneId = typeof PROFILE_FRAME_NONE_ID === 'string' ? PROFILE_FRAME_NONE_ID : 'none';
    if (!frame || frame === noneId) return;
    const at = _rowLookAt(row);
    if (id) {
      const cur = _recordLookById.get(id);
      if (!cur || at > cur.at) _recordLookById.set(id, {
        profileFrame: frame,
        at
      });
    }
    if (name) {
      const cur = _recordLookByName.get(name);
      if (cur === null) return;
      if (!cur) {
        _recordLookByName.set(name, {
          profileFrame: frame,
          at
        });
        return;
      }
      if (at > cur.at) _recordLookByName.set(name, {
        profileFrame: frame,
        at
      });
    }
  });
};
const recordFrameFor = entry => {
  if (!entry) return null;
  const name = typeof entry.userName === 'string' ? entry.userName : '';
  const id = directBreederIdOf(entry) || (name ? _recordIdByName.get(name) : null) || null;
  if (id && _recordLookById.has(id)) return _recordLookById.get(id).profileFrame;
  if (!name) return null;
  if (_recordIdByName.get(name) === null) return null;
  const byName = _recordLookByName.get(name);
  return byName && byName.profileFrame ? byName.profileFrame : null;
};
const latestBreederProfileFor = entry => {
  if (!entry) return null;
  const identity = typeof entry.breederId === 'string' && entry.breederId ? entry.breederId : typeof entry.identityKey === 'string' && entry.identityKey && !entry.identityKey.startsWith('name:') ? entry.identityKey : '';
  if (identity && _breederProfileById.has(identity)) return _breederProfileById.get(identity);
  const name = typeof entry.userName === 'string' ? entry.userName : '';
  return name && _breederProfileByName.has(name) ? _breederProfileByName.get(name) : null;
};
const directBreederIdOf = entry => {
  if (!entry) return null;
  if (typeof entry.breederId === 'string' && entry.breederId) return entry.breederId;
  const identity = typeof entry.identityKey === 'string' ? entry.identityKey : '';
  return identity && !identity.startsWith('name:') ? identity : null;
};
const breederIdBridgeFrom = entries => {
  const byName = new Map();
  (entries || []).forEach(entry => {
    const id = directBreederIdOf(entry);
    const name = typeof entry?.userName === 'string' ? entry.userName : '';
    if (!id || !name) return;
    if (!byName.has(name)) byName.set(name, id);else if (byName.get(name) !== id) byName.set(name, null);
  });
  return byName;
};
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
const applyLatestBreederProfile = entry => {
  const profile = latestBreederProfileFor(entry);
  if (profile) {
    return {
      ...entry,
      userName: profile.userName || entry.userName,
      icon: profile.icon ?? entry.icon ?? null,
      profileFrame: profile.profileFrame
    };
  }
  const frame = recordFrameFor(entry);
  return frame && frame !== entry.profileFrame ? {
    ...entry,
    profileFrame: frame
  } : entry;
};
const BREEDER_ID_KEY = 'mh_breeder_id_v1';
const createBreederId = () => globalThis.crypto?.randomUUID?.() || `bd_${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;
let _breederIdCache = null;
const ensureBreederId = async () => {
  if (typeof _breederIdCache === 'string' && _breederIdCache) return _breederIdCache;
  try {
    const saved = await storeGet(BREEDER_ID_KEY, null, false);
    if (typeof saved === 'string' && saved.trim()) {
      _breederIdCache = saved.trim();
      return _breederIdCache;
    }
    const created = createBreederId();
    await storeSet(BREEDER_ID_KEY, created, false);
    const confirmed = await storeGet(BREEDER_ID_KEY, null, false);
    if (typeof confirmed === 'string' && confirmed === created) {
      _breederIdCache = created;
      return created;
    }
    return null;
  } catch (error) {
    console.error('[ranking] breeder id unavailable:', error && error.message ? error.message : error);
    return null;
  }
};
let _rankingBreederIdUnavailable = false;
const rankingBreederIdUnavailable = () => _rankingBreederIdUnavailable;
const _isMissingBreederIdError = (status, body) => {
  if (status !== 400) return false;
  const text = String(body || '');
  if (!/breeder_id/i.test(text)) return false;
  return /PGRST204|PGRST100|42703|does not exist|Could not find the/i.test(text);
};
const RHYTHM_RANKING_SELECT = 'user_name,hero,party,score,level,icon,difficulty,created_at';
const sbInsertRhythmScore = async row => {
  if (typeof row?.clear_id !== 'string' || !row.clear_id.trim()) {
    throw new Error('rhythm ranking clear_id is required; unsafe insert skipped');
  }
  if (!String(row?.difficulty ?? '').startsWith(`${RHYTHM_RANKING_PREFIX}${RHYTHM_RANKING_SEPARATOR}`)) {
    throw new Error(`invalid rhythm ranking difficulty key: ${String(row?.difficulty)}`);
  }
  const query = '?on_conflict=clear_id';
  const prefer = 'resolution=ignore-duplicates,return=minimal';
  const requestId = `rhythm-insert-${row.difficulty}-${Date.now()}`;
  const payload = {
    ...row
  };
  if (_rankingBreederIdUnavailable) delete payload.breeder_id;
  if (_rankingProfileFrameUnavailable) delete payload.profile_frame;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    rankingLog(requestId, 'rhythm-insert-start', {
      difficulty: payload.difficulty,
      clearId: payload.clear_id,
      score: payload.score,
      userName: payload.user_name,
      hasBreederId: payload.breeder_id !== undefined
    });
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rankings${query}`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': prefer
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });
    const body = await res.text();
    rankingLog(requestId, 'rhythm-insert-response', {
      status: res.status,
      ok: res.ok,
      error: res.ok ? null : body || res.statusText
    });
    if (!res.ok) {
      if (!_rankingProfileFrameUnavailable && payload.profile_frame !== undefined && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', {
          status: res.status
        });
        return sbInsertRhythmScore(rankingRowWithoutProfileFrame(payload));
      }
      if (!_rankingBreederIdUnavailable && payload.breeder_id !== undefined && _isMissingBreederIdError(res.status, body)) {
        _rankingBreederIdUnavailable = true;
        rankingLog(requestId, 'breeder-id-column-missing', {
          status: res.status
        });
        const {
          breeder_id,
          ...withoutBreederId
        } = payload;
        return sbInsertRhythmScore(withoutBreederId);
      }
      const error = new Error(`rhythm ranking insert ${res.status}: ${body || res.statusText}`);
      error.status = res.status;
      error.body = body;
      throw error;
    }
    return {
      saved: true,
      status: res.status,
      body
    };
  } catch (error) {
    if (error?.name === 'AbortError') throw new Error('rhythm ranking insert timed out after 8000ms');
    throw error;
  } finally {
    clearTimeout(timer);
  }
};
const sbFetchRhythmRankings = async (difficultyKeys, limit = RHYTHM_RANKING_FETCH_LIMIT, offset = 0, requestId = 'untracked') => {
  const keys = (Array.isArray(difficultyKeys) ? difficultyKeys : [difficultyKeys]).filter(Boolean);
  if (keys.length === 0) return [];
  await ensureBreederProfiles(requestId);
  const select = rankingSelectWithBreederId(rankingSelectWithProfileFrame(RHYTHM_RANKING_SELECT));
  const url = `${SUPABASE_URL}/rest/v1/rankings?select=${select}&difficulty=in.(${keys.map(k => encodeURIComponent(`"${k}"`)).join(',')})&order=score.desc.nullslast,created_at.asc&limit=${limit}&offset=${offset}`;
  rankingLog(requestId, 'rhythm-request-start', {
    keys,
    limit,
    offset,
    url,
    table: 'rankings'
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok) {
      if (select.includes(',breeder_id') && _isMissingBreederIdError(res.status, body)) {
        _rankingBreederIdUnavailable = true;
        rankingLog(requestId, 'breeder-id-column-missing-on-select', {
          status: res.status
        });
        return sbFetchRhythmRankings(difficultyKeys, limit, offset, requestId);
      }
      if (select !== RHYTHM_RANKING_SELECT && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', {
          status: res.status
        });
        return sbFetchRhythmRankings(difficultyKeys, limit, offset, requestId);
      }
      throw new Error(`rhythm ranking fetch ${res.status} ${res.statusText}; url=${url}; response=${body || '(empty)'}`);
    }
    try {
      const rows = JSON.parse(body);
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
const RHYTHM_TOTAL_RANKING_SELECT = 'identity_key,user_name,total_score,song_count,level,icon';
const RHYTHM_TOTAL_RANKING_DISPLAY_LIMIT = 50;
const rhythmTotalRankingMissing = (status, body) => {
  if (status !== 404 && status !== 400) return false;
  const text = String(body || '');
  if (!/rhythm2?_total_rankings/i.test(text)) return false;
  return /PGRST205|PGRST200|42P01|does not exist|Could not find the/i.test(text);
};
const sbFetchRhythmTotalRankingsRaw = async ({
  limit = RHYTHM_TOTAL_RANKING_DISPLAY_LIMIT,
  identityKeys = null,
  requestId = 'untracked'
} = {}) => {
  await ensureBreederProfiles(requestId);
  const filter = Array.isArray(identityKeys) && identityKeys.length ? `&identity_key=in.(${identityKeys.map(k => encodeURIComponent(`"${k}"`)).join(',')})` : '';
  const select = rankingSelectWithProfileFrame(RHYTHM_TOTAL_RANKING_SELECT);
  const url = rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rhythm_total_rankings?select=${select}`) + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`;
  rankingLog(requestId, 'rhythm-total-request-start', {
    limit,
    identityKeys,
    url,
    view: 'rhythm_total_rankings'
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const body = await res.text();
    if (!res.ok) {
      if (select !== RHYTHM_TOTAL_RANKING_SELECT && _isMissingProfileFrameError(res.status, body)) {
        _rankingProfileFrameUnavailable = true;
        rankingLog(requestId, 'profile-frame-column-missing', {
          status: res.status
        });
        return sbFetchRhythmTotalRankingsRaw({
          limit,
          identityKeys,
          requestId
        });
      }
      if (rhythmTotalRankingMissing(res.status, body)) {
        rankingLog(requestId, 'rhythm-total-view-missing', {
          status: res.status
        });
        const error = new Error('rhythm total ranking view is not ready');
        error.notReady = true;
        throw error;
      }
      throw new Error(`rhythm total ranking fetch ${res.status} ${res.statusText}; url=${url}; response=${body || '(empty)'}`);
    }
    try {
      const rows = JSON.parse(body);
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
const rhythmTotalRankingEntryFromRow = row => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  totalScore: Number(row?.total_score) || 0,
  songCount: Number(row?.song_count) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row)
});
const rhythmTotalRankingSelfKeys = (breederId, breederName) => [typeof breederId === 'string' && breederId ? breederId : null, `name:${breederName || '名無しのブリーダー'}`].filter(Boolean);
const RHYTHM_EVENT_RANKING_DISPLAY_LIMIT = 50;
const RHYTHM_EVENT_SONG_SELECT_BASE = 'identity_key,user_name,song_id,difficulty_id,score,scored_at,level,icon';
const RHYTHM_EVENT_SONG_SELECT = `${RHYTHM_EVENT_SONG_SELECT_BASE},party`;
const RHYTHM_EVENT_TOTAL_SELECT = 'identity_key,user_name,total_score,song_count,last_scored_at,level,icon';
const RHYTHM_WEEK_TOTAL_SELECT = 'identity_key,user_name,total_score,play_count,song_count,last_scored_at,level,icon';
const RHYTHM_EVENT_SONG_BONUS_SELECT_BASE = `${RHYTHM_EVENT_SONG_SELECT},base_score,bonus_score,play_count`;
const RHYTHM_EVENT_SONG_BONUS_SELECT = `${RHYTHM_EVENT_SONG_BONUS_SELECT_BASE},play_counts`;
const RHYTHM_EVENT_TOTAL_BONUS_SELECT_BASE = `${RHYTHM_EVENT_TOTAL_SELECT},base_total,bonus_total,play_count`;
const RHYTHM_EVENT_TOTAL_BONUS_SELECT = `${RHYTHM_EVENT_TOTAL_BONUS_SELECT_BASE},play_counts`;
const rhythmEventRankingMissing = (status, body) => {
  if (status !== 404 && status !== 400) return false;
  const text = String(body || '');
  if (!/rhythm_week_window|rhythm2?_week_score_totals|rhythm2?_event_song_bests|rhythm2?_event_totals/i.test(text)) return false;
  return /PGRST202|PGRST205|PGRST200|42P01|42883|does not exist|Could not find the/i.test(text);
};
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
const sbFetchRhythmEventRows = async ({
  url,
  body = null,
  label,
  requestId = 'untracked'
}) => {
  await ensureBreederProfiles(requestId);
  rankingLog(requestId, `${label}-request-start`, {
    url,
    body
  });
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(url, body ? {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify(body),
      signal: controller.signal
    } : {
      headers: SB_HEADERS,
      cache: 'no-store',
      signal: controller.signal
    });
    const text = await res.text();
    if (!res.ok) {
      const profileFrameMissing = _isMissingProfileFrameError(res.status, text);
      if (!profileFrameMissing && rhythmEventRankingMissing(res.status, text)) {
        rankingLog(requestId, `${label}-not-ready`, {
          status: res.status
        });
        throw rhythmEventNotReadyError();
      }
      const failure = new Error(`${label} fetch ${res.status} ${res.statusText}; url=${url}; response=${text || '(empty)'}`);
      if (rhythmEventDetailColumnMissing(res.status, text)) failure.detailColumnMissing = true;
      if (profileFrameMissing) failure.profileFrameColumnMissing = true;
      throw failure;
    }
    try {
      const rows = JSON.parse(text);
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
const sbFetchRhythmWeekWindow = async ({
  requestId = 'untracked'
} = {}) => {
  const rows = await sbFetchRhythmEventRows({
    url: `${SUPABASE_URL}/rest/v1/rhythm_week_window?select=week_start,week_end&limit=1`,
    label: 'rhythm-week-window',
    requestId
  });
  const row = Array.isArray(rows) ? rows[0] : null;
  const startMs = Date.parse(String(row?.week_start || ''));
  const endMs = Date.parse(String(row?.week_end || ''));
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs) || endMs <= startMs) throw rhythmEventNotReadyError();
  const slackMs = 60 * 60 * 1000;
  const now = Date.now();
  if (now >= endMs + slackMs || now < startMs - slackMs) {
    throw new Error(`rhythm week window looks stale; window=${new Date(startMs).toISOString()}..${new Date(endMs).toISOString()}; now=${new Date(now).toISOString()}`);
  }
  return {
    startMs,
    endMs
  };
};
const sbFetchRhythmEventSongBestsRaw = async ({
  songId,
  fromMs,
  toMs,
  bonusRates = null,
  limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT,
  identityKeys = null,
  requestId = 'untracked',
  legacyView = false
}) => {
  const filter = Array.isArray(identityKeys) && identityKeys.length ? `&identity_key=in.(${identityKeys.map(k => encodeURIComponent(`"${k}"`)).join(',')})` : '';
  const body = {
    song_ids: rhythmEventQuerySongIds([songId], fromMs, toMs),
    from_at: new Date(fromMs).toISOString(),
    to_at: new Date(toMs).toISOString()
  };
  const askRaw = select => sbFetchRhythmEventRows({
    url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_song_bests?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView)) + `&order=score.desc,scored_at.asc&limit=${limit}${filter}`,
    body,
    label: 'rhythm-event-song',
    requestId
  });
  const ask = select => askWithProfileFrame(askRaw, select);
  if (bonusRates) {
    const askBonusRaw = select => sbFetchRhythmEventRows({
      url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_song_bests_bonus?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView)) + `&order=score.desc,scored_at.asc&limit=${limit}${filter}`,
      body: {
        ...body,
        bonus_rates: bonusRates
      },
      label: 'rhythm-event-song-bonus',
      requestId
    });
    const askBonus = select => askWithProfileFrame(askBonusRaw, select);
    try {
      return await askBonus(RHYTHM_EVENT_SONG_BONUS_SELECT);
    } catch (error) {
      if (error && error.detailColumnMissing) {
        try {
          return await askBonus(RHYTHM_EVENT_SONG_BONUS_SELECT_BASE);
        } catch (retryError) {
          rankingLog(requestId, 'rhythm-event-song-bonus-fallback', {
            message: retryError?.message || String(retryError)
          });
        }
      } else {
        rankingLog(requestId, 'rhythm-event-song-bonus-fallback', {
          message: error?.message || String(error)
        });
      }
    }
  }
  try {
    return await ask(RHYTHM_EVENT_SONG_SELECT);
  } catch (error) {
    if (error && error.notReady) throw error;
    if (!error || !error.detailColumnMissing) throw error;
    rankingLog(requestId, 'rhythm-event-song-retry-without-detail', {});
    return ask(RHYTHM_EVENT_SONG_SELECT_BASE);
  }
};
const sbFetchRhythmEventTotalsRaw = async ({
  songIds,
  fromMs,
  toMs,
  bonusRates = null,
  limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT,
  identityKeys = null,
  requestId = 'untracked',
  legacyView = false
}) => {
  const filter = Array.isArray(identityKeys) && identityKeys.length ? `&identity_key=in.(${identityKeys.map(k => encodeURIComponent(`"${k}"`)).join(',')})` : '';
  const body = {
    song_ids: rhythmEventQuerySongIds(songIds, fromMs, toMs),
    from_at: new Date(fromMs).toISOString(),
    to_at: new Date(toMs).toISOString()
  };
  if (bonusRates) {
    const askBonusRaw = select => sbFetchRhythmEventRows({
      url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_totals_bonus?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView)) + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`,
      body: {
        ...body,
        bonus_rates: bonusRates
      },
      label: 'rhythm-event-total-bonus',
      requestId
    });
    const askBonus = select => askWithProfileFrame(askBonusRaw, select);
    try {
      return await askBonus(RHYTHM_EVENT_TOTAL_BONUS_SELECT);
    } catch (error) {
      if (error && error.detailColumnMissing) {
        try {
          return await askBonus(RHYTHM_EVENT_TOTAL_BONUS_SELECT_BASE);
        } catch (retryError) {
          rankingLog(requestId, 'rhythm-event-total-bonus-fallback', {
            message: retryError?.message || String(retryError)
          });
        }
      } else {
        rankingLog(requestId, 'rhythm-event-total-bonus-fallback', {
          message: error?.message || String(error)
        });
      }
    }
  }
  return askWithProfileFrame(select => sbFetchRhythmEventRows({
    url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_event_totals?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView)) + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`,
    body,
    label: 'rhythm-event-total',
    requestId
  }), RHYTHM_EVENT_TOTAL_SELECT);
};
const rhythmEventBonusFields = (row, baseKey) => {
  const bonusKey = baseKey === 'base_total' ? 'bonus_total' : 'bonus_score';
  const base = Number(row?.[baseKey]);
  if (!Number.isFinite(base)) return {
    baseScore: null,
    bonusScore: 0,
    playCount: 0
  };
  return {
    baseScore: base,
    bonusScore: Number.isFinite(Number(row?.[bonusKey])) ? Number(row[bonusKey]) : 0,
    playCount: Number.isFinite(Number(row?.play_count)) ? Number(row.play_count) : 0,
    playCounts: rhythmEventPlayCountsFromRow(row?.play_counts)
  };
};
const rhythmEventPlayCountsFromRow = value => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const out = {};
  for (const [id, count] of Object.entries(value)) {
    const n = Math.floor(Number(count));
    if (typeof id === 'string' && id && Number.isFinite(n) && n > 0) out[id] = n;
  }
  return out;
};
const sbFetchRhythmWeekTotalsRaw = async ({
  fromMs,
  toMs,
  limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT,
  identityKeys = null,
  requestId = 'untracked',
  legacyView = false
}) => {
  const filter = Array.isArray(identityKeys) && identityKeys.length ? `&identity_key=in.(${identityKeys.map(k => encodeURIComponent(`"${k}"`)).join(',')})` : '';
  return askWithProfileFrame(select => sbFetchRhythmEventRows({
    url: rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/rhythm_week_score_totals?select=${select}`, rhythmRankingPeriodVersion(fromMs, toMs, legacyView)) + `&order=total_score.desc,last_scored_at.asc&limit=${limit}${filter}`,
    body: {
      from_at: new Date(fromMs).toISOString(),
      to_at: new Date(toMs).toISOString()
    },
    label: 'rhythm-week-total',
    requestId
  }), RHYTHM_WEEK_TOTAL_SELECT);
};
const RHYTHM_TIE_PAD = 20;
let _rhythmPreciseUnavailable = false;
const rhythmPreciseMissing = (status, text) => status === 404 || /PGRST202|42883|rhythm_(total|week|event)_precise/i.test(String(text || ''));
const sbFetchRhythmPreciseMap = async ({
  fn,
  body,
  identityKeys,
  requestId,
  version
}) => {
  if (_rhythmPreciseUnavailable || !identityKeys.length) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(rhythmRankingUrl(`${SUPABASE_URL}/rest/v1/rpc/${fn}?select=identity_key,total_precise`, version), {
      method: 'POST',
      headers: SB_HEADERS,
      body: JSON.stringify({
        ...(body || {}),
        identity_keys: identityKeys
      }),
      signal: controller.signal
    });
    const text = await res.text();
    if (!res.ok) {
      if (rhythmPreciseMissing(res.status, text)) _rhythmPreciseUnavailable = true;
      rankingLog(requestId, 'rhythm-precise-unavailable', {
        fn,
        status: res.status
      });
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
    rankingLog(requestId, 'rhythm-precise-failed', {
      fn,
      message: error?.message || String(error)
    });
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const rhythmTieSortRows = (rows, {
  scoreKey,
  timeKey,
  preciseOf
}) => rows.map((row, index) => ({
  row,
  index,
  score: Number(row?.[scoreKey]) || 0,
  precise: preciseOf(row),
  time: Date.parse(row?.[timeKey])
})).sort((a, b) => b.score - a.score || b.precise - a.precise || (Number.isFinite(a.time) && Number.isFinite(b.time) ? a.time - b.time : 0) || a.index - b.index).map(item => item.row);
const rhythmTieFix = async ({
  rows,
  limit,
  scoreKey,
  timeKey,
  fn = null,
  body = null,
  requestId,
  version = undefined
}) => {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length < 2) return list.slice(0, limit);
  const scores = list.map(row => Number(row?.[scoreKey]) || 0);
  if (new Set(scores).size === scores.length) return list.slice(0, limit);
  let preciseOf;
  if (fn) {
    const tied = new Set(scores.filter((score, i) => scores.indexOf(score) !== i));
    const keys = [...new Set(list.filter(row => tied.has(Number(row?.[scoreKey]) || 0)).map(row => row?.identity_key).filter(k => typeof k === 'string' && k))];
    const map = await sbFetchRhythmPreciseMap({
      fn,
      body,
      identityKeys: keys,
      requestId,
      version
    });
    if (!map) return list.slice(0, limit);
    preciseOf = row => map.get(row?.identity_key) || 0;
  } else {
    preciseOf = row => rhythmRankingRowPrecise(row);
  }
  return rhythmTieSortRows(list, {
    scoreKey,
    timeKey,
    preciseOf
  }).slice(0, limit);
};
const rhythmTieWanted = identityKeys => !(Array.isArray(identityKeys) && identityKeys.length);
const sbFetchRhythmTotalRankings = async (options = {}) => {
  const {
    limit = RHYTHM_TOTAL_RANKING_DISPLAY_LIMIT,
    identityKeys = null,
    requestId = 'untracked'
  } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmTotalRankingsRaw(options);
  const rows = await sbFetchRhythmTotalRankingsRaw({
    ...options,
    limit: limit + RHYTHM_TIE_PAD
  });
  return rhythmTieFix({
    rows,
    limit,
    scoreKey: 'total_score',
    timeKey: 'last_scored_at',
    fn: 'rhythm_total_precise',
    requestId
  });
};
const sbFetchRhythmWeekTotals = async (options = {}) => {
  const {
    fromMs,
    toMs,
    limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT,
    identityKeys = null,
    requestId = 'untracked'
  } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmWeekTotalsRaw(options);
  const rows = await sbFetchRhythmWeekTotalsRaw({
    ...options,
    limit: limit + RHYTHM_TIE_PAD
  });
  return rhythmTieFix({
    rows,
    limit,
    scoreKey: 'total_score',
    timeKey: 'last_scored_at',
    fn: 'rhythm_week_precise',
    body: {
      from_at: new Date(fromMs).toISOString(),
      to_at: new Date(toMs).toISOString()
    },
    requestId,
    version: rhythmRankingPeriodVersion(fromMs, toMs, options.legacyView === true)
  });
};
const sbFetchRhythmEventTotals = async (options = {}) => {
  const {
    songIds,
    fromMs,
    toMs,
    limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT,
    identityKeys = null,
    requestId = 'untracked'
  } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmEventTotalsRaw(options);
  const rows = await sbFetchRhythmEventTotalsRaw({
    ...options,
    limit: limit + RHYTHM_TIE_PAD
  });
  return rhythmTieFix({
    rows,
    limit,
    scoreKey: 'total_score',
    timeKey: 'last_scored_at',
    fn: 'rhythm_event_precise',
    body: {
      song_ids: rhythmEventQuerySongIds(songIds, fromMs, toMs),
      from_at: new Date(fromMs).toISOString(),
      to_at: new Date(toMs).toISOString()
    },
    requestId,
    version: rhythmRankingPeriodVersion(fromMs, toMs, options.legacyView === true)
  });
};
const sbFetchRhythmEventSongBests = async (options = {}) => {
  const {
    limit = RHYTHM_EVENT_RANKING_DISPLAY_LIMIT,
    identityKeys = null,
    requestId = 'untracked'
  } = options;
  if (!rhythmTieWanted(identityKeys)) return sbFetchRhythmEventSongBestsRaw(options);
  const rows = await sbFetchRhythmEventSongBestsRaw({
    ...options,
    limit: limit + RHYTHM_TIE_PAD
  });
  return rhythmTieFix({
    rows,
    limit,
    scoreKey: 'score',
    timeKey: 'scored_at',
    requestId
  });
};
const rhythmEventSongEntryFromRow = row => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  songId: typeof row?.song_id === 'string' ? row.song_id : '',
  difficultyId: typeof row?.difficulty_id === 'string' ? row.difficulty_id : '',
  score: Number(row?.score) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row),
  detail: Array.isArray(row?.party) && row.party[0] && typeof row.party[0] === 'object' ? row.party[0] : null,
  ...rhythmEventBonusFields(row, 'base_score')
});
const rhythmEventTotalEntryFromRow = row => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  totalScore: Number(row?.total_score) || 0,
  songCount: Number(row?.song_count) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row),
  ...rhythmEventBonusFields(row, 'base_total')
});
const rhythmWeekTotalEntryFromRow = row => applyLatestBreederProfile({
  identityKey: typeof row?.identity_key === 'string' ? row.identity_key : '',
  userName: row?.user_name || '名無しのブリーダー',
  totalScore: Number(row?.total_score) || 0,
  playCount: Number(row?.play_count) || 0,
  lastScoredAtMs: Number.isFinite(Date.parse(String(row?.last_scored_at || ''))) ? Date.parse(row.last_scored_at) : null,
  songCount: Number(row?.song_count) || 0,
  level: Number(row?.level) || 0,
  icon: row?.icon ?? null,
  profileFrame: rankingProfileFrameFromRow(row),
  baseScore: null,
  bonusScore: 0,
  playCounts: {}
});
try {
  if (typeof window !== 'undefined') window.__mhTestHooks = {
    ...(window.__mhTestHooks || {}),
    sbInsertRhythmScore,
    ensureBreederId,
    rankingBreederIdUnavailable,
    BREEDER_ID_KEY
  };
} catch {}
const beginNewRankingRun = ({
  runIdRef,
  scoreSubmittedRef,
  runFinalizingRef,
  rewardsAwardedRef,
  clearRecordedRef
}) => {
  runFinalizingRef.current = false;
  scoreSubmittedRef.current = false;
  rewardsAwardedRef.current = false;
  clearRecordedRef.current = false;
  runIdRef.current = createRunId();
  return runIdRef.current;
};
const RHYTHM_PLAY_LOG_TABLE = 'rhythm_play_logs';
let rhythmPlayLogDisabled = false;
const RHYTHM_TOUCH_DIAG_TABLE = 'rhythm_touch_diagnostics';
let rhythmTouchDiagDisabled = false;
const sbTelemetryLocal = () => {
  try {
    if (typeof location === 'undefined') return false;
    if (location.protocol === 'file:') return true;
    return ['localhost', '127.0.0.1', '[::1]', '::1', ''].includes(String(location.hostname || ''));
  } catch {
    return false;
  }
};
const sbSendRhythmTouchDiag = async row => {
  if (rhythmTouchDiagDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const post = body => fetch(`${SUPABASE_URL}/rest/v1/${RHYTHM_TOUCH_DIAG_TABLE}`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(body),
      ...(controller ? {
        signal: controller.signal
      } : {})
    });
    let res = await post(row);
    if (res.status === 400 && row.stats && typeof row.stats === 'object' && typeof RHYTHM_TOUCH_DIAG_TRIM_ORDER !== 'undefined') {
      const stats = {
          ...row.stats
        },
        dropped = [];
      for (const name of RHYTHM_TOUCH_DIAG_TRIM_ORDER) {
        if (!(name in stats)) continue;
        delete stats[name];
        dropped.push(name);
        stats.trim = dropped.join('+');
        stats.retry = dropped.length;
        res = await post({
          ...row,
          stats
        });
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
const RAID_BATTLE_LOG_TABLE = 'raid_battle_logs';
const BATTLE_LOG_SCHEMA_VERSION = 1;
let raidBattleLogDisabled = false;
const battleLogInt = (v, lo, hi) => {
  const n = Math.floor(Number(v));
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : null;
};
const battleLogId = v => typeof v === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(v) ? v : null;
const buildRaidBattleLogRow = input => {
  const src = input && typeof input === 'object' ? input : {};
  const rr = src.raid && typeof src.raid === 'object' ? src.raid : null;
  if (!rr || rr.kind !== 'a' && rr.kind !== 'b') return null;
  const eventId = typeof rr.event === 'string' && /^[A-Za-z0-9_-]{1,40}$/.test(rr.event) ? rr.event : null;
  const tier = battleLogInt(rr.tier, 1, 10);
  const source = rr.source === 'rhythm' ? 'rhythm' : 'battle';
  const party = Array.isArray(src.party) ? src.party : [];
  const heroSlot = party.find(p => p && p.role === 'hero') || party[0] || null;
  const hero = heroSlot ? battleLogId(heroSlot.monsterId) : null;
  if (!eventId || !tier || !hero && source !== 'rhythm') return null;
  const allies = party.filter(p => p && p !== heroSlot).map(p => battleLogId(p.monsterId)).filter(Boolean).slice(0, 3);
  const turns = battleLogInt(rr.turns, 0, 1000);
  const units = {};
  for (const [id, u] of Object.entries(src.units && typeof src.units === 'object' ? src.units : {})) {
    if (!battleLogId(id) || !u || typeof u !== 'object') continue;
    units[id] = {
      dmg: battleLogInt(u.dmg, 0, 1e12) || 0,
      ex: battleLogInt(u.ex, 0, 1000) || 0,
      unique: battleLogInt(u.unique, 0, 1000) || 0,
      taken: battleLogInt(u.taken, 0, 1e12) || 0
    };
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
    schema_version: BATTLE_LOG_SCHEMA_VERSION
  };
};
const TACTICS_PRO_LOG_TABLE = 'tactics_pro_logs';
const TACTICS_PRO_LOG_MAX_BYTES = 24000;
const TACTICS_PRO_LOG_MAX_EVENTS = 400;
const tpId = v => battleLogId(typeof v === 'string' ? v : v && (v.monsterId || v.id));
const tpIds = (list, max = 10) => (Array.isArray(list) ? list : []).map(tpId).filter(Boolean).slice(0, max);
const tacticsProLogStart = ({
  difficulty,
  hero,
  heroDistance,
  candidates,
  extreme
} = {}) => {
  if (!(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleLog === true)) return null;
  return {
    v: 1,
    startedAt: Date.now(),
    difficulty: typeof difficulty === 'string' ? difficulty.slice(0, 32) : '',
    extreme: typeof extreme === 'string' ? extreme.slice(0, 32) : null,
    hero: tpId(hero),
    heroDistance: battleLogInt(heroDistance, 0, 3),
    candidates: tpIds(candidates, 5),
    assists: [],
    waves: [],
    events: [],
    units: {},
    end: null
  };
};
const tpWave = log => log && log.waves.length ? log.waves[log.waves.length - 1] : null;
const tpUnit = (log, id) => {
  const k = tpId(id);
  if (!log || !k) return null;
  return log.units[k] = log.units[k] || {
    dmg: 0,
    taken: 0,
    ex: 0,
    unique: 0,
    downs: 0
  };
};
const tpPush = (log, ev) => {
  if (!log) return;
  log.events.push(ev);
  if (log.events.length > TACTICS_PRO_LOG_MAX_EVENTS) log.events.splice(0, log.events.length - TACTICS_PRO_LOG_MAX_EVENTS);
};
const tacticsProLogWaveStart = (log, {
  wave,
  party,
  enemy
} = {}) => {
  if (!log) return;
  log.waves.push({
    wave: battleLogInt(wave, 1, 99),
    party: (Array.isArray(party) ? party : []).map(p => p && {
      id: tpId(p),
      dist: battleLogInt(p.dist, 0, 3)
    }).filter(p => p && p.id).slice(0, 4),
    enemy: typeof enemy === 'string' ? enemy.slice(0, 40) : null,
    offered: null,
    picked: null,
    training: null,
    turns: null,
    lifeLeft: null
  });
};
const tacticsProLogOffer = (log, offered) => {
  const w = tpWave(log);
  if (w) w.offered = tpIds(offered, 4);
};
const tacticsProLogPick = (log, picked) => {
  const w = tpWave(log);
  if (w) w.picked = tpId(picked);
};
const tacticsProLogAssist = (log, assistId) => {
  if (log && typeof assistId === 'string') log.assists.push({
    wave: (tpWave(log) || {}).wave || 0,
    id: assistId.slice(0, 40)
  });
};
const tacticsProLogTraining = (log, picks) => {
  const w = tpWave(log);
  if (!w) return;
  w.training = (Array.isArray(picks) ? picks : []).slice(0, 8).map(p => p && typeof p === 'object' ? p.revive != null ? {
    revive: battleLogInt(p.revive, 0, 3)
  } : {
    slot: battleLogInt(p.slot, 0, 3),
    id: typeof p.id === 'string' ? p.id.slice(0, 40) : null
  } : typeof p === 'string' ? {
    id: p.slice(0, 40)
  } : null).filter(Boolean);
};
const tacticsProLogSkill = (log, kind, monsterId, turn) => {
  const u = tpUnit(log, monsterId);
  if (!u) return;
  if (kind === 'ex') u.ex++;else if (kind === 'unique') u.unique++;
  tpPush(log, [kind, (tpWave(log) || {}).wave || 0, battleLogInt(turn, 0, 999), tpId(monsterId)]);
};
const tacticsProLogDamage = (log, {
  by,
  to,
  amount,
  taken
} = {}) => {
  const n = battleLogInt(amount, 0, 1e12) || 0;
  if (!log || !n) return;
  const u = tpUnit(log, taken ? to : by);
  if (!u) return;
  if (taken) u.taken += n;else u.dmg += n;
};
const tacticsProLogDown = (log, monsterId, enemyKey, turn) => {
  const u = tpUnit(log, monsterId);
  if (!u) return;
  u.downs++;
  tpPush(log, ['down', (tpWave(log) || {}).wave || 0, battleLogInt(turn, 0, 999), tpId(monsterId), typeof enemyKey === 'string' ? enemyKey.slice(0, 40) : null]);
};
const tacticsProLogWaveEnd = (log, {
  turns,
  units
} = {}) => {
  const w = tpWave(log);
  if (!w) return;
  w.turns = battleLogInt(turns, 0, 999);
  w.lifeLeft = (Array.isArray(units) ? units : []).map(u => u && {
    id: tpId(u),
    hp: battleLogInt(u.hp, 0, 1e9),
    max: battleLogInt(u.maxHp, 0, 1e9)
  }).filter(u => u && u.id).slice(0, 4);
};
const tacticsProLogFinish = (log, {
  result,
  reachedWave,
  turns,
  score,
  cause
} = {}) => {
  if (!log) return null;
  log.end = {
    result: ['clear', 'lose', 'retire'].includes(result) ? result : 'lose',
    reachedWave: battleLogInt(reachedWave, 0, 99),
    turns: battleLogInt(turns, 0, 100000),
    score: battleLogInt(score, 0, 1e15),
    cause: typeof cause === 'string' ? cause.slice(0, 40) : null
  };
  return log;
};
const buildTacticsProLogRow = log => {
  if (!log || !log.end || !log.hero || !log.difficulty) return null;
  const detail = {
    v: log.v,
    extreme: log.extreme,
    heroDistance: log.heroDistance,
    candidates: log.candidates,
    assists: log.assists.slice(0, 20),
    waves: log.waves.slice(0, 20),
    units: log.units,
    events: log.events.slice()
  };
  while (detail.events.length && JSON.stringify(detail).length > TACTICS_PRO_LOG_MAX_BYTES) detail.events.splice(0, Math.ceil(detail.events.length / 4));
  if (JSON.stringify(detail).length > TACTICS_PRO_LOG_MAX_BYTES) return null;
  return {
    difficulty: log.difficulty,
    result: log.end.result,
    reached_wave: log.end.reachedWave,
    turns: log.end.turns,
    score: log.end.score,
    hero: log.hero,
    candidates: log.candidates,
    cause: log.end.cause,
    seconds: battleLogInt((Date.now() - log.startedAt) / 1000, 0, 86400),
    detail,
    app_build: (typeof BUILD_DATE === 'string' ? BUILD_DATE : '').slice(0, 32),
    schema_version: 1
  };
};
let tacticsProLogDisabled = false;
const sbSendTacticsProLog = async row => {
  if (!(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleLog === true)) return false;
  if (tacticsProLogDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${TACTICS_PRO_LOG_TABLE}`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(row),
      ...(controller ? {
        signal: controller.signal
      } : {})
    });
    if (res.status === 404 || res.status === 401 || res.status === 403) tacticsProLogDisabled = true;
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const sbSendRaidBattleLog = async row => {
  if (!(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.battleLog === true)) return false;
  if (raidBattleLogDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${RAID_BATTLE_LOG_TABLE}`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(row),
      ...(controller ? {
        signal: controller.signal
      } : {})
    });
    if (res.status === 404 || res.status === 401 || res.status === 403) raidBattleLogDisabled = true;
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const sbSendRhythmPlayLog = async row => {
  if (rhythmPlayLogDisabled || !row || typeof fetch !== 'function' || sbTelemetryLocal()) return false;
  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${RHYTHM_PLAY_LOG_TABLE}`, {
      method: 'POST',
      headers: {
        ...SB_HEADERS,
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify(row),
      ...(controller ? {
        signal: controller.signal
      } : {})
    });
    if (res.status === 404 || res.status === 401 || res.status === 403) rhythmPlayLogDisabled = true;
    return res.ok;
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
