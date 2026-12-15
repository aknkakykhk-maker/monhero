const RHYTHM_MODE_PUBLIC_RELEASE = true;
const QUICK_RHYTHM_LINK_PUBLIC_RELEASE = true;
const RHYTHM_CANVAS_NOTES_PUBLIC_RELEASE = true;
const RHYTHM_MULTI_PUBLIC_RELEASE = true;
const BATTLE_FX_RENEW_PUBLIC_RELEASE = true;
const BATTLE_FX_RENEW_ALL_PUBLIC_RELEASE = true;
const MONSUC_FX_RENEW_PUBLIC_RELEASE = true;
const FRIENDS_PUBLIC_RELEASE = true;
const RAID_JACK_START_AT = '2026-10-05T04:00:00+09:00';
const RAID_JACK_END_AT = '2026-11-01T04:00:00+09:00';
const XMAS_COSTUME_START_AT = '2026-11-28T10:00:00+09:00';
const RAID_XMAS_START_AT = '2026-11-28T10:00:00+09:00';
const RAID_XMAS_END_AT = '2026-12-31T04:00:00+09:00';
const BATTLE5_RELEASE_AT = '2026-11-28T10:00:00+09:00';
const RAID_JACK_PUBLIC_RELEASE = true;
const RAID_JACK_RHYTHM_PUBLIC_RELEASE = true;
const RHYTHM_TOTAL_RANKING_PUBLIC_RELEASE = true;
const RHYTHM_WEEKLY_RANKING_PUBLIC_RELEASE = true;
const RHYTHM_EVENT_POINTS_PUBLIC_RELEASE = true;
const RHYTHM_GRAND_OPEN_RELEASE = true;
const RHYTHM_GRAND_OPEN_START_AT = '2026-11-09T10:00:00+09:00';
const RHYTHM_GRAND_OPEN_TEASER_RELEASE = true;
const QUICK_RUN_ANYWHERE_RELEASE = true;
const RELEASE_FLAGS = {
  speciesChallenge: SPECIES_CHALLENGE_PUBLIC_RELEASE,
  tactics: TACTICS_MODE_PUBLIC_RELEASE,
  rhythmHell: true,
  get rhythmDungeon() {
    try {
      return typeof rhythmDungeonOpen === 'function' && rhythmDungeonOpen();
    } catch (_) {
      return false;
    }
  },
  get rhythmDungeonV2() {
    try {
      return typeof rhythmDungeonV2On === 'function' && rhythmDungeonV2On();
    } catch (_) {
      return false;
    }
  },
  get rhythmDungeonStory() {
    try {
      return typeof rhythmDungeonStoryOpen === 'function' && rhythmDungeonStoryOpen();
    } catch (_) {
      return false;
    }
  },
  get beatQuestStory() {
    try {
      return typeof beatQuestOpen === 'function' && beatQuestOpen();
    } catch (_) {
      return false;
    }
  },
  get beatQuestTrial() {
    if (BEAT_QUEST_TRIAL_NOTICE_RELEASE !== true) return false;
    try {
      return BEAT_QUEST_RELEASE === true;
    } catch (_) {
      return true;
    }
  },
  get cloudBackup() {
    try {
      return CLOUD_BACKUP_PUBLIC_RELEASE === true;
    } catch (_) {
      return false;
    }
  },
  get cloudBackupNotice() {
    try {
      return CLOUD_BACKUP_NOTICE_RELEASE === true;
    } catch (_) {
      return false;
    }
  },
  get battle5() {
    return Date.now() >= Date.parse(typeof BATTLE5_RELEASE_AT === 'string' ? BATTLE5_RELEASE_AT : '2026-11-28T10:00:00+09:00');
  },
  battleLog: true,
  battleCardArt: true,
  assistantChat: true,
  assistantChatRanking: true,
  assistantDailyLines: true,
  assistantAtsu: true,
  assistantKyuko: true,
  assistantPeer: true,
  assistantPeerApi: true,
  assistantCallname: true,
  assistantLife: true,
  assistantLifeFurniture: true,
  assistantLifeRoomEdit: true,
  assistantLifeSolo: true,
  assistantLifeTopHouse: true,
  assistantLifeDailyScene: true,
  assistantLifeFriend: true,
  alfMasmonShareSend: true,
  assistantLifeFriendBond: true,
  assistantMasmonBattleBeta: true,
  assistantMasmonBattlePvp: true,
  assistantLifeBody: true,
  assistantLifePlan: true,
  assistantMasmonTrain: true,
  assistantMasmonCheer: true,
  assistantMasmonRanchTicket: true,
  assistantMasmonPlan: true,
  assistantMasmonSleep: true,
  assistantLifeTaste: true,
  assistantMasmonBond: true,
  assistantMasmonFuse: true,
  assistantMasmonSuggest: true,
  assistantMasmonGrow: true,
  assistantMasmonNamesApi: true,
  assistantLifeFriendApi: true,
  rhythmAssistantSession: true,
  assistantSorashido: true,
  assistantErubin: true,
  assistantLifeProfile: true,
  assistantPartnerUnlock: true,
  cardBattle: true,
  monheroSuccess: true,
  monsucStoryEp1: true,
  monsucBeta3: true,
  monsucMoveAttack: true,
  monsucPlayMerge: true,
  monsucLineageEvents: true,
  cardAssistantTalk: true,
  missionDailyLine: true,
  cardGrowStyle: true,
  tacticsBattle: TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE,
  tacticsHate: true,
  tacticsExSkills: (TACTICS_MODE_PUBLIC_RELEASE || TACTICS_BETA_PRO_RELEASE) && TACTICS_EX_SKILLS_RELEASE,
  rhythmMode: RHYTHM_MODE_PUBLIC_RELEASE,
  get rhythmGrandOpen() {
    try {
      return RHYTHM_GRAND_OPEN_RELEASE === true && Date.now() >= Date.parse(RHYTHM_GRAND_OPEN_START_AT);
    } catch (e) {
      return false;
    }
  },
  get rhythmXmasBoost() {
    try {
      const c = typeof rhythmEventPointCampaignAt === 'function' ? rhythmEventPointCampaignAt(Date.now()) : null;
      return !!c && c.id === 'xmas_2026';
    } catch (e) {
      return false;
    }
  },
  rhythmGrandOpenTeaser: RHYTHM_GRAND_OPEN_TEASER_RELEASE,
  rhythmMulti: RHYTHM_MULTI_PUBLIC_RELEASE,
  friends: FRIENDS_PUBLIC_RELEASE,
  raidJackRhythm: RAID_JACK_RHYTHM_PUBLIC_RELEASE,
  get raidJack() {
    try {
      return RAID_JACK_PUBLIC_RELEASE === true && Date.now() >= Date.parse(RAID_JACK_START_AT);
    } catch (e) {
      return false;
    }
  },
  get raidJackLive() {
    try {
      return RAID_JACK_PUBLIC_RELEASE === true && Date.now() >= Date.parse(RAID_JACK_START_AT) && Date.now() < Date.parse(RAID_JACK_END_AT);
    } catch (e) {
      return false;
    }
  },
  get halloweenNightLive() {
    try {
      const from = typeof HALLOWEEN_NIGHT_START_AT === 'string' ? HALLOWEEN_NIGHT_START_AT : '2026-10-04T08:00:00+09:00';
      const until = typeof HALLOWEEN_NIGHT_END_AT === 'string' ? HALLOWEEN_NIGHT_END_AT : '2026-11-01T04:00:00+09:00';
      return Date.now() >= Date.parse(from) && Date.now() < Date.parse(until);
    } catch (e) {
      return false;
    }
  },
  get xmasBattleBonus() {
    try {
      return typeof xmasBattleBonusRateAt === 'function' && xmasBattleBonusRateAt(Date.now()) > 1;
    } catch (e) {
      return false;
    }
  },
  get raidXmas() {
    try {
      return Date.now() >= Date.parse(RAID_XMAS_START_AT);
    } catch (e) {
      return false;
    }
  },
  get xmasEnded() {
    try {
      return Date.now() >= Date.parse(RAID_XMAS_END_AT);
    } catch (e) {
      return false;
    }
  },
  get xmasStoryPrologue() {
    try {
      return Date.now() >= Date.parse(XMAS_STORY_PROLOGUE_OPEN_AT);
    } catch (e) {
      return false;
    }
  },
  get xmasCostume() {
    try {
      return Date.now() >= Date.parse(XMAS_COSTUME_START_AT);
    } catch (e) {
      return false;
    }
  },
  get cardXmasBonus() {
    try {
      return typeof cardEventBonusOn === 'function' && cardEventBonusOn() === true;
    } catch (e) {
      return false;
    }
  },
  quickRhythmLink: QUICK_RHYTHM_LINK_PUBLIC_RELEASE,
  rhythmCanvasNotes: RHYTHM_CANVAS_NOTES_PUBLIC_RELEASE,
  rhythmTotalRanking: RHYTHM_TOTAL_RANKING_PUBLIC_RELEASE,
  rhythmWeeklyRanking: RHYTHM_WEEKLY_RANKING_PUBLIC_RELEASE,
  rhythmEventPoints: RHYTHM_EVENT_POINTS_PUBLIC_RELEASE
};
const releasedForPlayers = item => !item || (!item.releaseFlag || RELEASE_FLAGS[item.releaseFlag] === true) && (!item.unreleasedFlag || RELEASE_FLAGS[item.unreleasedFlag] !== true);
const CHANGELOG_TYPES = ['update', 'issue'];
const changelogEntryId = entry => {
  if (typeof entry.fixedId === 'string' && entry.fixedId) return entry.fixedId;
  const source = entry.id || [entry.type, entry.idTitle || entry.title, ...(entry.items || [])].join('\u001f');
  let hash = 2166136261;
  for (let i = 0; i < source.length; i++) {
    hash ^= source.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${entry.type || 'notice'}-${(hash >>> 0).toString(36)}`;
};
const changelogVisibleNow = (entry, nowMs) => {
  if (!entry || typeof entry.visibleFrom !== 'string') return true;
  const from = Date.parse(entry.visibleFrom);
  if (!Number.isFinite(from)) return true;
  const now = Number.isFinite(nowMs) ? nowMs : Date.now();
  return now >= from;
};
const changelogForPlayers = (entry, nowMs) => !!entry && entry.dev !== true && releasedForPlayers(entry) && changelogVisibleNow(entry, nowMs);
const changelogSortKey = entry => typeof entry?.date === 'string' ? entry.date : '';
const CHANGELOG_READ_AT_MS = Date.now();
const CHANGELOG_ENTRIES = (typeof CHANGELOG !== 'undefined' ? CHANGELOG : []).filter(entry => changelogForPlayers(entry, CHANGELOG_READ_AT_MS)).map(entry => Object.freeze({
  ...entry,
  id: changelogEntryId(entry)
})).slice().sort((a, b) => changelogSortKey(b) > changelogSortKey(a) ? 1 : changelogSortKey(b) < changelogSortKey(a) ? -1 : 0);
const HIDDEN_UPDATE_NOTICE_IDS = new Set((typeof CHANGELOG !== 'undefined' ? CHANGELOG : []).filter(entry => !(entry && entry.dev !== true && releasedForPlayers(entry)) && typeof entry?.assistantNotice?.id === 'string').map(entry => entry.assistantNotice.id.trim()));
const CHANGELOG_TIMED_SEEN_FIX_KEY = 'mh_changelog_timed_seen_fix_v1';
const CHANGELOG_ISSUE_TAB_TYPES = Object.freeze(['issue', 'fix']);
const changelogEntriesOfTab = tab => CHANGELOG_ENTRIES.filter(entry => CHANGELOG_ISSUE_TAB_TYPES.includes(entry.type) === (tab === 'issue'));
const CHANGELOG_GROUPS = Object.freeze([{
  id: 'success',
  label: 'モンヒロサクセス',
  emoji: '🌱',
  match: /モンヒロサクセス/
}, {
  id: 'monster',
  label: '新モンスター',
  emoji: '🐣',
  match: /新モンスター|新しいモンスター|新しい仲間|新血統/
}, {
  id: 'cardBattle',
  label: 'MFバトルカード',
  emoji: '🃏',
  match: /MFバトルカード/
}, {
  id: 'novel',
  label: 'モンヒロ事件簿',
  emoji: '🕯',
  match: /事件簿/
}, {
  id: 'rhythm',
  label: 'モンヒロビート',
  emoji: '🎵',
  match: /モンヒロビート|モンビー|音ゲー|譜面|ノーツ|レーン|コンボ|判定|新曲|曲えらび|演奏|リズム/
}, {
  id: 'masu',
  label: 'マスモンの育成',
  emoji: '💜',
  match: /マスモン|強化|転生|限界突破|超越|魂格|合体|絆|トレーニング|育成|再生|染色|ブリーダー|オート強化/
}, {
  id: 'battle',
  label: 'バトル',
  emoji: '⚔',
  match: /バトル|WAVE|難易度|勇者モン|供モン|カード|AUTO|クイック|極限|種族チャレンジ|スキップ|敵/
}, {
  id: 'items',
  label: 'アイテム・マーケット',
  emoji: '🎁',
  match: /マーケット|アイテム|ギフト|チケット|ダイヤ|ログインボーナス|ミッション|プシュケー/
}, {
  id: 'ranking',
  label: 'ランキング',
  emoji: '🏆',
  match: /ランキング/
}, {
  id: 'assistant',
  label: '助手',
  emoji: '🎀',
  match: /助手|みゅあ|きき|ももすけ/
}, {
  id: 'ui',
  label: '画面・操作',
  emoji: '🖥',
  match: /画面|表示|ボタン|レイアウト|ヘルプ|設定|HOME|更新情報|お知らせ|バナー|図鑑/
}, {
  id: 'event',
  label: 'イベント',
  emoji: '🎉',
  match: null
}, {
  id: 'other',
  label: 'その他',
  emoji: '✦',
  match: null
}]);
const CHANGELOG_GROUP_BY_ID = Object.freeze(Object.fromEntries(CHANGELOG_GROUPS.map(group => [group.id, group])));
const changelogGroupInfo = id => CHANGELOG_GROUP_BY_ID[id] || CHANGELOG_GROUP_BY_ID.other;
const changelogGroupMatch = text => {
  if (!text) return null;
  const hit = CHANGELOG_GROUPS.find(group => group.match && group.match.test(text));
  return hit ? hit.id : null;
};
const changelogGroupIdOf = entry => {
  if (entry && entry.type === 'event') return 'event';
  const written = typeof entry?.group === 'string' ? entry.group.trim() : '';
  if (written && CHANGELOG_GROUP_BY_ID[written]) return written;
  const byTitle = changelogGroupMatch(String(entry?.title || ''));
  if (byTitle) return byTitle;
  const body = (Array.isArray(entry?.items) ? entry.items.join(' ') : '').slice(0, 200);
  return changelogGroupMatch(body) || 'other';
};
const groupChangelogEntries = entries => {
  const rows = [];
  const index = new Map();
  (Array.isArray(entries) ? entries : []).forEach(entry => {
    const day = typeof entry?.date === 'string' ? entry.date.slice(0, 10) : '';
    const groupId = changelogGroupIdOf(entry);
    const key = `${day}::${groupId}`;
    let row = index.get(key);
    if (!row) {
      const info = changelogGroupInfo(groupId);
      row = {
        key,
        day,
        groupId,
        label: info.label,
        emoji: info.emoji,
        entries: []
      };
      index.set(key, row);
      rows.push(row);
    }
    row.entries.push(entry);
  });
  return rows;
};
const _changelogRowsByTab = new Map();
const changelogRowsOfTab = tab => {
  const key = tab === 'issue' ? 'issue' : 'update';
  if (!_changelogRowsByTab.has(key)) _changelogRowsByTab.set(key, groupChangelogEntries(changelogEntriesOfTab(key)));
  return _changelogRowsByTab.get(key);
};
const CHANGELOG_ALL_IDS = new Set(CHANGELOG_ENTRIES.map(entry => entry.id));
const changelogItemHeading = x => typeof x === 'string' && x.charAt(0) === '■' && x.length > 1 ? x.slice(1) : null;
const CHANGELOG_ID_OF_ALIAS = new Map();
CHANGELOG_ENTRIES.forEach(entry => (Array.isArray(entry.seenAliases) ? entry.seenAliases : []).forEach(alias => {
  if (typeof alias === 'string' && alias && !CHANGELOG_ALL_IDS.has(alias) && !CHANGELOG_ID_OF_ALIAS.has(alias)) CHANGELOG_ID_OF_ALIAS.set(alias, entry.id);
}));
const changelogSeenNormalize = ids => Array.from(new Set((Array.isArray(ids) ? ids : []).map(id => CHANGELOG_ALL_IDS.has(id) ? id : CHANGELOG_ID_OF_ALIAS.get(id)).filter(id => typeof id === 'string' && CHANGELOG_ALL_IDS.has(id))));
const CHANGELOG_TYPE_LABELS = Object.freeze({
  fix: {
    label: '不具合修正',
    tone: 'fix'
  },
  feature: {
    label: '新機能',
    tone: 'feature'
  },
  update: {
    label: '改善',
    tone: 'update'
  },
  market: {
    label: 'マーケット',
    tone: 'market'
  },
  issue: {
    label: '調査中',
    tone: 'issue'
  },
  mode: {
    label: '新モード',
    tone: 'mode'
  },
  content: {
    label: '新コンテンツ',
    tone: 'content'
  },
  event: {
    label: 'イベント',
    tone: 'event'
  }
});
const changelogTypeOf = entry => CHANGELOG_TYPE_LABELS[entry?.type] || CHANGELOG_TYPE_LABELS.update;
const changelogEventUpcoming = (entry, nowMs = Date.now()) => {
  const startMs = Date.parse(entry && typeof entry.eventStartAt === 'string' ? entry.eventStartAt : '');
  return Number.isFinite(startMs) && Number(nowMs) < startMs;
};
const changelogEventLive = (entry, nowMs = Date.now()) => {
  if (entry && entry.pinTop && typeof entry.pinTop === 'object' && entry.type !== 'event') {
    const pinFrom = Date.parse(entry.visibleFrom || '');
    const dayMs = Number(entry.pinTop.days) > 0 && /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(entry.date || '')) ? Date.parse(`${String(entry.date).replace(' ', 'T')}:00+09:00`) + Number(entry.pinTop.days) * 86400e3 : NaN;
    const pinEnd = entry.pinTop.until ? Date.parse(entry.pinTop.until) : dayMs;
    return Number.isFinite(pinEnd) && nowMs < pinEnd && (!Number.isFinite(pinFrom) || nowMs >= pinFrom);
  }
  const notice = entry && entry.type === 'event' ? entry.assistantNotice : null;
  if (!notice || !notice.notifyUntil) return false;
  const from = Date.parse(notice.notifyFrom || entry.visibleFrom || '');
  const until = Date.parse(notice.notifyUntil);
  const pinUntil = Date.parse(entry.pinUntil || '');
  if (Number.isFinite(pinUntil) && nowMs >= pinUntil) return false;
  return Number.isFinite(until) && nowMs < until && (!Number.isFinite(from) || nowMs >= from);
};
const changelogEventPeriod = entry => {
  const ms = value => typeof value === 'string' ? Date.parse(value) : NaN;
  let from = ms(entry && entry.eventStartAt),
    until = ms(entry && entry.eventEndAt);
  if (entry && entry.type === 'event' && entry.assistantNotice) {
    if (!Number.isFinite(from)) from = ms(entry.assistantNotice.notifyFrom || entry.visibleFrom);
    if (!Number.isFinite(until) && !entry.pinUntil) until = ms(entry.assistantNotice.notifyUntil);
  } else if (entry && entry.pinTop && typeof entry.pinTop === 'object' && entry.pinTop.until) {
    if (!Number.isFinite(from)) from = ms(entry.visibleFrom);
    if (!Number.isFinite(until)) until = ms(entry.pinTop.until);
  }
  return {
    from: Number.isFinite(from) ? from : NaN,
    until: Number.isFinite(until) ? until : NaN
  };
};
const changelogEventTimeLabel = (ms, isEnd = false) => {
  if (!Number.isFinite(ms)) return '';
  const shown = isEnd && ms % 3600000 === 0 ? ms - 60000 : ms;
  const d = new Date(shown + 9 * 3600000);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${'日月火水木金土'[d.getUTCDay()]}) ${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
};
const changelogEventPeriodLabel = entry => {
  const {
    from,
    until
  } = changelogEventPeriod(entry);
  return Number.isFinite(from) && Number.isFinite(until) ? `${changelogEventTimeLabel(from)} 〜 ${changelogEventTimeLabel(until, true)}` : '';
};
const changelogEventRemainLabel = (entry, nowMs = Date.now()) => {
  const {
    from,
    until
  } = changelogEventPeriod(entry);
  const upcoming = changelogEventUpcoming(entry, nowMs);
  const target = upcoming ? from : until;
  if (!Number.isFinite(target) || target <= nowMs) return '';
  const left = target - nowMs;
  const text = left >= 86400000 ? `あと${Math.floor(left / 86400000)}日` : left >= 3600000 ? `あと${Math.floor(left / 3600000)}時間` : `あと${Math.max(1, Math.ceil(left / 60000))}分`;
  return upcoming ? `開幕まで${text}` : text;
};
const changelogEventListTitle = entry => {
  if (entry && typeof entry.listTitle === 'string' && entry.listTitle) return entry.listTitle;
  if (entry && typeof entry.pinTitle === 'string' && entry.pinTitle) return entry.pinTitle;
  return String(entry && entry.title || '').replace(/^【[^】]*】/, '').replace(/\s*(が|を)?(はじまりました|始まりました|開催します|開催)[!！]?$/, '').trim();
};
const changelogPinnedEntries = (nowMs = Date.now()) => {
  const live = CHANGELOG_ENTRIES.filter(entry => changelogEventLive(entry, nowMs));
  const by = key => (a, b) => {
    const x = changelogEventPeriod(a)[key],
      y = changelogEventPeriod(b)[key];
    if (Number.isFinite(x) && Number.isFinite(y)) return x - y;
    return Number.isFinite(x) ? -1 : Number.isFinite(y) ? 1 : 0;
  };
  return [...live.filter(entry => !changelogEventUpcoming(entry, nowMs)).sort(by('until')), ...live.filter(entry => changelogEventUpcoming(entry, nowMs)).sort(by('from'))];
};
const changelogSafeLink = link => {
  const url = link && typeof link.url === 'string' ? link.url.trim() : '';
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' ? parsed.href : '';
  } catch {
    return '';
  }
};
const CHANGELOG_TAB_OF_ID = new Map(CHANGELOG_ENTRIES.map(entry => [entry.id, CHANGELOG_ISSUE_TAB_TYPES.includes(entry.type) ? 'issue' : 'update']));
const changelogKindLabelInTab = (info, tab) => (tab === 'issue' ? {
  fix: '修正済み',
  issue: '調べています'
}[info && info.tone] : null) || info && info.label || '';
const CHANGELOG_IDS_BY_TYPE = Object.fromEntries(CHANGELOG_TYPES.map(type => [type, changelogEntriesOfTab(type).map(entry => entry.id)]));
const MONSTER_LIST_SORT_KEYS = ['base', 'masu', 'lineage', 'bond', 'power', 'name', 'active', 'fused', 'reborn'];
const DEFAULT_MONSTER_LIST_SETTINGS = {
  version: 1,
  modalTab: 'sort',
  sortKey: 'lineage',
  sortDir: 'asc',
  lineage: 'all',
  display: {
    base: true,
    masu: true,
    fused: true,
    active: true,
    reborn: true
  }
};
const DEFAULT_FUSION_SORT_SETTINGS = {
  version: 1,
  sortKey: 'bond',
  sortDir: 'desc'
};
const DEFAULT_DONATION_SORT_SETTINGS = {
  version: 1,
  sortKey: 'bondXp',
  sortDir: 'desc'
};
const normalizeMonsterListSettings = value => {
  const displayKeys = ['base', 'masu', 'fused', 'active', 'reborn'];
  if (!value || value.version !== 1 || !MONSTER_LIST_SORT_KEYS.includes(value.sortKey) || !['asc', 'desc'].includes(value.sortDir) || !['sort', 'lineage', 'display'].includes(value.modalTab) || !value.display) return DEFAULT_MONSTER_LIST_SETTINGS;
  const lineage = typeof value.lineage === 'string' && (value.lineage === 'all' || typeof MONSTER_LINEAGES !== 'undefined' && MONSTER_LINEAGES[value.lineage]) ? value.lineage : 'all';
  return {
    version: 1,
    modalTab: value.modalTab,
    sortKey: value.sortKey,
    sortDir: value.sortDir,
    lineage,
    display: Object.fromEntries(displayKeys.map(key => [key, typeof value.display[key] === 'boolean' ? value.display[key] : DEFAULT_MONSTER_LIST_SETTINGS.display[key]]))
  };
};
const normalizeFusionSortSettings = value => {
  if (!value || value.version !== 1 || !['bond', 'lineage', 'name', 'fused'].includes(value.sortKey) || !['asc', 'desc'].includes(value.sortDir)) return DEFAULT_FUSION_SORT_SETTINGS;
  return {
    version: 1,
    sortKey: value.sortKey,
    sortDir: value.sortDir
  };
};
const normalizeDonationSortSettings = value => {
  if (!value || value.version !== 1 || !['bondXp', 'bond', 'power', 'name', 'lineage', 'newest', 'active'].includes(value.sortKey) || !['asc', 'desc'].includes(value.sortDir)) return DEFAULT_DONATION_SORT_SETTINGS;
  return value;
};
const CHANGELOG_STATUS = {
  fixed: {
    label: '修正済み',
    cls: 'bg-emerald-900/70 text-emerald-300 border-emerald-500/50'
  },
  investigating: {
    label: '調査中',
    cls: 'bg-amber-900/70 text-amber-300 border-amber-500/50'
  },
  known: {
    label: '判明済み',
    cls: 'bg-slate-800 text-slate-300 border-slate-500/50'
  }
};
const DEFAULT_VOLUME = 30;
const normalizeVolumePct = (v, fallback = DEFAULT_VOLUME) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback;
};
const VOLUME_CURVE_MIGRATED_KEY = 'mh_volume_curve_migrated_v1';
const VOLUME_CURVE_PREV_KEY = 'mh_volume_curve_prev_v1';
const volumeCurveMigratePct = (v, kind) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  const p = Math.max(0, Math.min(100, n));
  if (p <= 0) return 0;
  if (p >= 100) return 100;
  const q = kind === 'bgm' ? 100 * Math.pow(10, (-55 + p * 0.55) / 80) : 100 * Math.pow(10, (-40 + p * 0.4) / 60);
  return Math.max(1, Math.min(100, Math.round(q)));
};
const LOGIN_BONUS_REWARDS = [[{
  type: 'diamond',
  amount: 500
}, {
  type: 'skipTicketJo',
  amount: 1
}], [{
  type: 'dyeMock',
  amount: 1
}, {
  type: 'skipTicketJo',
  amount: 1
}], [{
  type: 'trainingTicket',
  amount: 5
}, {
  type: 'skipTicketJo',
  amount: 1
}], [{
  type: 'breederXp',
  amount: 200
}, {
  type: 'skipTicketJo',
  amount: 1
}], [{
  type: 'uniqueSkillResetTicket',
  amount: 1
}, {
  type: 'skipTicketJo',
  amount: 1
}], [{
  type: 'diamond',
  amount: 2000
}, {
  type: 'rainbowPsyche',
  amount: 10
}, {
  type: 'skipTicketJo',
  amount: 1
}], [{
  type: 'bondPointReset',
  amount: 1
}, {
  type: 'trainingTicketLarge',
  amount: 1
}, {
  type: 'skipTicketJo',
  amount: 1
}, {
  type: 'gameItem',
  itemId: 'session_ticket',
  amount: 2
}]];
const GIFT_REWARD_LABELS = {
  diamond: 'ダイヤ',
  breederPoint: 'ブリーダーP',
  breederXp: 'ブリーダー経験値',
  dyeMock: '染色もどき',
  bondPointReset: '絆ポイントリセットの書',
  uniqueSkillResetTicket: 'スキルポイントリセット券',
  rainbowPsyche: '虹のプシュケー',
  rainbowTranscendFruit: '虹の超越の実',
  trainingTicket: 'トレーニングチケット',
  trainingTicketLarge: '重トレーニングチケット',
  skipTicketJo: 'スキップチケット・序',
  skipTicketHa: 'スキップチケット・破',
  skipTicketKyu: 'スキップチケット・急',
  beatPoint: 'ビートP',
  cardPackTicket: 'カードパック券'
};
const LOGIN_BONUS_DEFAULT = {
  currentDay: 1,
  lastGrantedPeriod: null,
  totalLoginDays: 0
};
const loginBonusPeriodKey = (now = Date.now()) => new Date(Number(now) + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
const jstDayKey4 = (now = Date.now()) => new Date(Number(now) + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
const jstDayCarry = (saved, today) => {
  if (typeof saved !== 'string' || typeof today !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(saved)) return today;
  const t = Date.parse(`${today}T00:00:00Z`);
  return Number.isFinite(t) && saved === new Date(t + 86400000).toISOString().slice(0, 10) ? saved : today;
};
const DAY_RESET_20261107_FLAG = 'mh_day_reset_20261107_v1';
const DAY_RESET_20261107_ITEMS = Object.freeze([['mh_card_daily_v1', 'day'], ['mh_card_level_v1', 'day'], ['mh_rhythm_rank_v1', 'day'], ['mh_daily_masu_advice_date_v1', '']]);
const dayReset20261107Value = (v, field) => {
  if (field === '') return v === '2026-11-07' ? '2026-11-06' : null;
  if (!v || typeof v !== 'object' || Array.isArray(v) || v[field] !== '2026-11-07') return null;
  return {
    ...v,
    [field]: '2026-11-06'
  };
};
const runDayReset20261107 = async ({
  storeGet,
  storeSet,
  now = Date.now()
}) => {
  try {
    if (jstDayKey4(now) !== '2026-11-07') return 0;
    if (await storeGet(DAY_RESET_20261107_FLAG, false, false)) return 0;
    await storeSet(DAY_RESET_20261107_FLAG, true, false);
    let n = 0;
    for (const [key, field] of DAY_RESET_20261107_ITEMS) {
      const next = dayReset20261107Value(await storeGet(key, null, false), field);
      if (next !== null) {
        await storeSet(key, next, false);
        n += 1;
      }
    }
    return n;
  } catch (_) {
    return 0;
  }
};
const ASSISTANT_SELECTED_KEY = 'mh_assistant_selected_v1';
const KIKI_INTRO_SEEN_KEY = 'mh_kiki_intro_seen_v1';
const MOMOSUKE_INTRO_SEEN_KEY = 'mh_momosuke_intro_seen_v1';
const TACTICS_INTRO_SEEN_KEY = 'mh_tactics_intro_seen_v1';
const RHYTHM_HELL_STORY_SEEN_KEY = 'mh_rhythm_hell_story_seen_v1';
const RHYTHM_HELL_STORY_ID = 'rhythm_hell_story';
const RHYTHM_HELL_STORY_SEEN_PREVIEW_KEY = 'mh_rhythm_hell_story_seen_preview_proto';
const rhythmHellStorySeenKey = () => typeof rhythmHellReleased === 'function' && rhythmHellReleased() ? RHYTHM_HELL_STORY_SEEN_KEY : RHYTHM_HELL_STORY_SEEN_PREVIEW_KEY;
const RHYTHM_HELL_STORY_TRIGGER = 'release';
const ASSISTANT_CHAT_STORY_SEEN_KEY = 'mh_story_assistant_chat_seen_v1';
const ASSISTANT_CHAT_STORY_ID = 'assistant_chat_story';
const ATSU_JOIN_STORY_ID = 'atsu_join_2026_10_22';
const KYUKO_JOIN_STORY_ID = 'kyuko_join_2026_10_22';
const SORASHIDO_JOIN_STORY_ID = 'sorashido_join_2026_10_27';
const ERUBIN_JOIN_STORY_ID = 'erubin_join_2026_11';
const LEGEND_BREEDER_PASS_STORY_ID = 'legend_breeder_pass_2026_11';
const LEGEND_BREEDER_PASS_SEEN_KEY = 'mh_beat_shop_vip_letter_seen_v1';
const BEAT_RANK_PASS_STORY_ID = 'beat_rank_pass_2026_11';
const BEAT_RANK_PASS_SEEN_KEY = 'mh_rhythm_rank_pass_seen_v1';
const HELP_PLAYER_FLAGS = {
  legendBreederPass: false,
  beatRankPass: false
};
const helpPlayerFlagOn = name => !!name && HELP_PLAYER_FLAGS[name] === true;
const CARD_CUP_STORY_ID = 'card_cup_2026_10_31';
const RHYTHM_GRAND_OPEN_TEASER_STORY_ID = 'rhythm_grand_open_teaser';
const MONSUC_BETA_EP1_STORY_ID = 'monsuc_beta_ep1';
const BEAT_QUEST_TRIAL_NOTICE_STORY_ID = 'beat_quest_trial_notice';
const MONSUC_BETA_EP2_STORY_ID = 'monsuc_beta_ep2';
const MONSUC_STORY_SKIP_SEEN_KEY = 'mh_monsuc_story_skip_seen_v1';
const SPARKLING_PINK_STORY_ID = 'sparkling_pink_kiki_story';
const KYUKO_WINTER_STORY_ID = 'kyuko_winter_2026_11';
const KIKI_TWINTAIL_STORY_ID = 'kiki_twintail_2026_11';
const BEYOND_SAME_SKY_STORY_ID = 'beyond_same_sky_story';
const DESERT_CROWN_STORY_ID = 'desert_crown_story';
const DESERT_CROWN_AFTER_STORY_ID = 'beyond_same_sky_story';
const NEJI_WA_IPPON_STORY_ID = 'neji_wa_ippon_story';
const RHYTHM_DUNGEON_STORY_IDS = ['rhythm_dungeon_story_1', 'rhythm_dungeon_story_2', 'rhythm_dungeon_story_3', 'rhythm_dungeon_story_4', 'rhythm_dungeon_story_5'];
const RHYTHM_GRAND_OPEN_STORY_ID = 'rhythm_grand_open';
const SORASHIDO_GIFT_KEY = 'mh_sorashido_gift_v1';
const SORASHIDO_GIFT_BEAT_POINTS = 10000;
const sorashidoJoinGift = () => ({
  id: 'sorashido_join_gift_2026_10_27',
  title: 'ソラシドの沖縄のおみやげ',
  source: 'assistantStory',
  rewards: [{
    type: 'beatPoint',
    amount: SORASHIDO_GIFT_BEAT_POINTS
  }]
});
const TACTICS_TYPES_STORY_SEEN_KEY = 'mh_story_tactics_types_seen_v1';
const TACTICS_TYPES_STORY_ID = 'tactics_types';
const CARD_BATTLE_INTRO_STORY_SEEN_KEY = 'mh_story_card_battle_seen_v1';
const STORY_ONE_AT_A_TIME_KEY = 'mh_story_one_at_a_time_v1';
const FIRST_BATTLE_DONE_KEY = 'mh_first_battle_done_v1';
const FIRST_STEPS_KEY = 'mh_first_steps_v1';
const CARD_BATTLE_INTRO_STORY_ID = 'card_battle_intro_2026';
const normalizeAssistantId = value => typeof assistantIdOrDefault === 'function' ? assistantIdOrDefault(typeof value === 'string' ? value : null) : typeof DEFAULT_ASSISTANT_ID !== 'undefined' && DEFAULT_ASSISTANT_ID || 'mua';
const ASSISTANT_BOND_KEY = 'mh_assistant_bond_v1';
const assistantBondKeyFor = assistantId => {
  const id = normalizeAssistantId(assistantId);
  return id === (typeof DEFAULT_ASSISTANT_ID !== 'undefined' && DEFAULT_ASSISTANT_ID || 'mua') ? ASSISTANT_BOND_KEY : `mh_assistant_bond_${id}_v1`;
};
const assistantIdOfAssistCard = cardId => {
  const id = String(cardId == null ? '' : cardId);
  const list = typeof ASSISTANTS !== 'undefined' && Array.isArray(ASSISTANTS) ? ASSISTANTS : [];
  if (typeof assistantReleased === 'function' && !assistantReleased(id)) return null;
  return list.some(a => a && a.id === id) ? id : null;
};
const ASSISTANT_CALL_STYLE_KEY = 'mh_assistant_call_style';
const assistantCallStyleKeyFor = assistantId => {
  const id = normalizeAssistantId(assistantId);
  return id === (typeof DEFAULT_ASSISTANT_ID !== 'undefined' && DEFAULT_ASSISTANT_ID || 'mua') ? ASSISTANT_CALL_STYLE_KEY : `mh_assistant_call_style_${id}`;
};
const ASSISTANT_BOND_EMPTY = {
  points: 0,
  day: null,
  daily: {},
  dailyTotal: 0
};
const normalizeAssistantBond = value => {
  const raw = value && typeof value === 'object' ? value : {};
  const daily = {};
  if (raw.daily && typeof raw.daily === 'object') {
    for (const [k, v] of Object.entries(raw.daily)) {
      const n = Math.floor(Number(v));
      if (Number.isFinite(n) && n > 0) daily[k] = n;
    }
  }
  return {
    points: Math.max(0, Math.floor(Number(raw.points) || 0)),
    day: typeof raw.day === 'string' ? raw.day : null,
    daily,
    dailyTotal: Math.max(0, Math.floor(Number(raw.dailyTotal) || 0))
  };
};
const gainAssistantBond = (state, actionKey, now = Date.now(), amount = null) => {
  const cur = normalizeAssistantBond(state);
  const actions = typeof ASSISTANT_BOND_ACTIONS !== 'undefined' && ASSISTANT_BOND_ACTIONS || {};
  const action = actions[actionKey];
  const day = loginBonusPeriodKey(now);
  const sameDay = cur.day === day;
  const daily = sameDay ? {
    ...cur.daily
  } : {};
  const dailyTotal = sameDay ? cur.dailyTotal : 0;
  if (!action) return {
    changed: false,
    state: {
      ...cur,
      day,
      daily,
      dailyTotal
    },
    gained: 0
  };
  const used = Math.max(0, Math.floor(Number(daily[actionKey]) || 0));
  const totalMax = typeof ASSISTANT_BOND_DAILY_MAX !== 'undefined' && ASSISTANT_BOND_DAILY_MAX || 30;
  const base = Math.max(0, Math.floor(Number(action.amount) || 0));
  const once = Number.isFinite(amount) ? Math.min(Math.max(0, Math.floor(amount)), base) : base;
  const gain = Math.min(once, Math.max(0, Math.floor(Number(action.dailyMax) || 0) - used), Math.max(0, totalMax - dailyTotal));
  if (gain <= 0) return {
    changed: !sameDay,
    state: {
      ...cur,
      day,
      daily,
      dailyTotal
    },
    gained: 0
  };
  daily[actionKey] = used + gain;
  return {
    changed: true,
    state: {
      points: cur.points + gain,
      day,
      daily,
      dailyTotal: dailyTotal + gain
    },
    gained: gain
  };
};
const assistantBondLevelOf = points => typeof assistantBondLevel === 'function' ? assistantBondLevel(points) : 1;
const ASSISTANT_BOND_REWARDS_KEY = 'mh_assistant_bond_rewards_v1';
const ASSISTANT_BOND_REWARDS_V2_KEY = 'mh_assistant_bond_rewards_v2';
const normalizeAssistantBondRewardsDelivered = value => {
  const raw = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const out = {};
  for (const [id, levels] of Object.entries(raw)) {
    if (!Array.isArray(levels)) continue;
    const list = [...new Set(levels.map(n => Math.floor(Number(n))).filter(n => Number.isFinite(n) && n > 0))].sort((a, b) => a - b);
    if (list.length) out[id] = list;
  }
  return out;
};
const assistantBondRewardGiftId = (assistantId, level) => `gift_assistant_bond_${assistantId}_lv${level}`;
const assistantBondRewardV2GiftId = (assistantId, level, topup = false) => `gift_assistant_bond_v2_${assistantId}_lv${level}${topup ? '_topup' : ''}`;
const assistantBondRewardRemainder = (next, given) => {
  const keyOf = r => `${r && r.type}:${r && r.itemId || ''}`;
  const had = {};
  for (const r of Array.isArray(given) ? given : []) had[keyOf(r)] = (had[keyOf(r)] || 0) + Math.max(0, Math.floor(Number(r && r.amount) || 0));
  return (Array.isArray(next) ? next : []).map(r => ({
    ...r,
    amount: Math.max(0, Math.floor(Number(r.amount) || 0) - (had[keyOf(r)] || 0))
  })).filter(r => r.amount > 0);
};
const buildAssistantBondRewardGrant = ({
  gifts,
  delivered,
  deliveredV2,
  levels,
  now = Date.now()
} = {}) => {
  const table = typeof ASSISTANT_BOND_LEVEL_REWARDS !== 'undefined' && ASSISTANT_BOND_LEVEL_REWARDS || {};
  const tableV1 = typeof ASSISTANT_BOND_LEVEL_REWARDS_V1 !== 'undefined' && ASSISTANT_BOND_LEVEL_REWARDS_V1 || {};
  const milestones = Object.keys(table).map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  const list = typeof ASSISTANTS !== 'undefined' && Array.isArray(ASSISTANTS) ? ASSISTANTS : [];
  let nextGifts = Array.isArray(gifts) ? gifts : [];
  const v1 = normalizeAssistantBondRewardsDelivered(delivered);
  const nextDelivered = normalizeAssistantBondRewardsDelivered(deliveredV2);
  const granted = [];
  let changed = false;
  for (const who of list) {
    const id = who && who.id;
    if (!id) continue;
    const level = Math.floor(Number(levels && levels[id]) || 0);
    for (const lv of milestones) {
      if (lv > level || (nextDelivered[id] || []).includes(lv)) continue;
      const topup = !!tableV1[lv] && ((v1[id] || []).includes(lv) || nextGifts.some(g => g && g.id === assistantBondRewardGiftId(id, lv)));
      const rewards = topup ? assistantBondRewardRemainder(table[lv], tableV1[lv]) : table[lv].map(r => ({
        ...r
      }));
      const mark = () => {
        nextDelivered[id] = [...(nextDelivered[id] || []), lv].sort((a, b) => a - b);
        changed = true;
      };
      if (!rewards.length) {
        mark();
        continue;
      }
      const gift = {
        id: assistantBondRewardV2GiftId(id, lv, topup),
        source: 'assistantBond',
        title: topup ? `${who.name}との仲良し度 Lv${lv} のごほうび(追加ぶん)` : `${who.name}との仲良し度 Lv${lv} のごほうび`,
        description: topup ? `ごほうびの量が増えたので、前に受け取ったぶんとの差をお届けします。` : `${who.name}との仲良し度が Lv${lv} になりました。いつもありがとう！`,
        rewards
      };
      const already = nextGifts.some(g => g && g.id === gift.id);
      const grant = grantGiftOnce(nextGifts, gift, now);
      if (!grant.granted && !already) continue;
      if (grant.granted) {
        nextGifts = grant.gifts;
        granted.push({
          assistantId: id,
          level: lv,
          topup
        });
      }
      mark();
    }
  }
  return {
    changed,
    gifts: nextGifts,
    deliveredV2: nextDelivered,
    granted
  };
};
const normalizeLoginBonus = value => ({
  currentDay: Number.isInteger(value?.currentDay) && value.currentDay >= 1 && value.currentDay <= 7 ? value.currentDay : 1,
  lastGrantedPeriod: typeof value?.lastGrantedPeriod === 'string' ? value.lastGrantedPeriod : null,
  totalLoginDays: Math.max(0, Math.floor(Number(value?.totalLoginDays) || 0))
});
const grantLoginBonus = (loginBonus, gifts, now = Date.now()) => {
  const state = normalizeLoginBonus(loginBonus);
  const period = loginBonusPeriodKey(now);
  if (state.lastGrantedPeriod && period <= state.lastGrantedPeriod) return {
    granted: false,
    loginBonus: state,
    gifts: Array.isArray(gifts) ? gifts : []
  };
  const day = state.currentDay;
  const createdAt = new Date(now).toISOString();
  const gift = {
    id: `gift_login_${period}`,
    source: 'loginBonus',
    title: `ログインボーナス ${day}日目`,
    description: 'ログインボーナスです。',
    rewards: LOGIN_BONUS_REWARDS[day - 1].map(r => ({
      ...r
    })),
    createdAt,
    expiresAt: new Date(Number(now) + 30 * 24 * 60 * 60 * 1000).toISOString(),
    claimedAt: null
  };
  const list = Array.isArray(gifts) ? gifts : [];
  if (list.some(item => item?.id === gift.id)) return {
    granted: false,
    loginBonus: {
      ...state,
      lastGrantedPeriod: period
    },
    gifts: list
  };
  return {
    granted: true,
    day,
    gift,
    gifts: [gift, ...list],
    loginBonus: {
      currentDay: day === 7 ? 1 : day + 1,
      lastGrantedPeriod: period,
      totalLoginDays: state.totalLoginDays + 1
    }
  };
};
const COMPENSATION_GIFTS = [{
  id: 'gift_compensation_20260731_battle',
  title: 'お詫びのしるし',
  description: 'バトルが進行できなくなる不具合のお詫びです。ご迷惑をおかけしました。',
  rewards: [{
    type: 'diamond',
    amount: 1000
  }, {
    type: 'skipTicketJo',
    amount: 1
  }, {
    type: 'skipTicketHa',
    amount: 1
  }, {
    type: 'skipTicketKyu',
    amount: 1
  }]
}, {
  id: 'gift_compensation_20260801_points',
  title: 'お詫びのしるし',
  description: 'ログインボーナスの報酬が、ブリーダー経験値ではなくブリーダーポイントになっていた不具合のお詫びです。ご迷惑をおかけしました。',
  rewards: [{
    type: 'skipTicketJo',
    amount: 1
  }, {
    type: 'skipTicketHa',
    amount: 1
  }, {
    type: 'skipTicketKyu',
    amount: 1
  }]
}, {
  id: 'gift_compensation_20260823_skip',
  title: 'お詫びのしるし',
  description: 'クイックモードの報酬方針を「プシュケー優先」「ダイヤ優先」にしたままスキップすると、経験値も絆経験値も入らないままチケットだけ減っていた不具合のお詫びです。ご迷惑をおかけしました。',
  rewards: [{
    type: 'skipTicketKyu',
    amount: 5
  }]
}, {
  id: 'gift_compensation_20260807_dye',
  title: 'お詫びのしるし',
  description: 'アークの染色で、色が入らなかったり濃く出すぎたりしていた不具合のお詫びです。染めなおしにお使いください。ご迷惑をおかけしました。',
  rewards: [{
    type: 'dyeMock',
    amount: 5
  }]
}];
const LOGIN_PT_TO_XP_KEY = 'mh_login_pt_to_xp_v1';
const MISTAKEN_LOGIN_PT = 100;
const mistakenLoginPoints = gifts => (Array.isArray(gifts) ? gifts : []).filter(g => g?.source === 'loginBonus' && g.claimedAt && Array.isArray(g.rewards)).reduce((sum, g) => sum + g.rewards.filter(r => r?.type === 'breederPoint' && Math.floor(Number(r.amount)) === MISTAKEN_LOGIN_PT).reduce((a, r) => a + Math.floor(Number(r.amount)), 0), 0);
const applyLoginPointFix = (points, xp, gifts) => {
  const wrong = mistakenLoginPoints(gifts);
  const nowPoints = Math.max(0, Math.floor(Number(points) || 0));
  const nowXp = Math.max(0, Math.floor(Number(xp) || 0));
  if (wrong <= 0) return {
    changed: false,
    points: nowPoints,
    xp: nowXp,
    moved: 0
  };
  const moved = Math.min(wrong, nowPoints);
  return {
    changed: true,
    points: nowPoints - moved,
    xp: nowXp + wrong,
    moved,
    granted: wrong
  };
};
const GIFT_HISTORY_LIMIT = 50;
const GIFT_HISTORY_KEEP_SOURCES = Object.freeze(['loginBonus', 'compensation']);
const giftHistoryPrunable = gift => !!gift?.claimedAt && !GIFT_HISTORY_KEEP_SOURCES.includes(gift?.source);
const pruneGiftHistory = (gifts, limit = GIFT_HISTORY_LIMIT) => {
  const list = Array.isArray(gifts) ? gifts : [];
  const prunable = list.filter(giftHistoryPrunable);
  if (prunable.length <= limit) return list;
  const claimedAtOf = gift => Date.parse(gift?.claimedAt || '') || 0;
  const keep = new Set(prunable.slice().sort((a, b) => claimedAtOf(b) - claimedAtOf(a)).slice(0, limit));
  return list.filter(gift => !giftHistoryPrunable(gift) || keep.has(gift));
};
const COMPENSATION_WAIVED_KEY = 'mh_compensation_waived_v1';
const NEW_PLAYER_WAIVED_COMPENSATION_IDS = Object.freeze(['gift_compensation_20260731_battle', 'gift_compensation_20260801_points', 'gift_compensation_20260823_skip', 'gift_compensation_20260807_dye']);
const normalizeWaivedCompensationIds = value => Array.isArray(value) ? [...new Set(value.filter(id => typeof id === 'string' && id))] : [];
const compensationIdsToWaive = (gifts, waivedIds) => {
  const list = Array.isArray(gifts) ? gifts : [];
  const waived = normalizeWaivedCompensationIds(waivedIds);
  return NEW_PLAYER_WAIVED_COMPENSATION_IDS.filter(id => !waived.includes(id) && !list.some(item => item?.id === id));
};
const waivedCompensationRewards = (gifts, waivedIds) => {
  const list = Array.isArray(gifts) ? gifts : [];
  const waived = normalizeWaivedCompensationIds(waivedIds);
  const totals = new Map();
  COMPENSATION_GIFTS.filter(def => NEW_PLAYER_WAIVED_COMPENSATION_IDS.includes(def.id) && waived.includes(def.id) && !list.some(item => item?.id === def.id)).forEach(def => def.rewards.forEach(r => totals.set(r.type, (totals.get(r.type) || 0) + Math.floor(Number(r.amount) || 0))));
  return [...totals.entries()].map(([type, amount]) => ({
    type,
    amount
  }));
};
const grantCompensationGifts = (gifts, now = Date.now(), waivedIds = []) => {
  const list = Array.isArray(gifts) ? gifts : [];
  const waived = normalizeWaivedCompensationIds(waivedIds);
  const missing = COMPENSATION_GIFTS.filter(def => !waived.includes(def.id) && !list.some(item => item?.id === def.id));
  if (missing.length === 0) return {
    granted: false,
    gifts: list
  };
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(Number(now) + 30 * 24 * 60 * 60 * 1000).toISOString();
  const added = missing.map(def => ({
    ...def,
    source: 'compensation',
    rewards: def.rewards.map(r => ({
      ...r
    })),
    createdAt,
    expiresAt,
    claimedAt: null
  }));
  return {
    granted: true,
    gifts: [...added, ...list]
  };
};
const OUTAGE_COMPENSATION_20261119 = Object.freeze({
  id: 'gift_compensation_20261119_outage',
  title: 'お詫びのしるし',
  description: '11月19日のサーバー障害のお詫びです。ご迷惑をおかけしました。対象は11月19日13:00までにログインされた方です。',
  rewards: Object.freeze([{
    type: 'diamond',
    amount: 50000000
  }]),
  windowStartMs: Date.parse('2026-11-19T00:00:00+09:00'),
  windowEndMs: Date.parse('2026-11-19T13:00:00+09:00')
});
const OUTAGE_COMPENSATION_20261119_EXTRA = Object.freeze({
  id: 'gift_compensation_20261119_outage_extra',
  title: 'お詫びのしるし',
  description: '11月19日のサーバー障害のお詫びの増額ぶんです。すでに500万ダイヤをお受け取りいただいた方へ、差額をお届けします。'
});
const giftTimestampInOutageWindow = value => {
  const t = Date.parse(value || '');
  return Number.isFinite(t) && t >= OUTAGE_COMPENSATION_20261119.windowStartMs && t <= OUTAGE_COMPENSATION_20261119.windowEndMs;
};
const outageCompensationEligible = gifts => (Array.isArray(gifts) ? gifts : []).some(gift => giftTimestampInOutageWindow(gift?.createdAt) || giftTimestampInOutageWindow(gift?.claimedAt));
const grantOutageCompensationGift = (gifts, now = Date.now()) => {
  const list = Array.isArray(gifts) ? gifts : [];
  const def = OUTAGE_COMPENSATION_20261119;
  const newAmount = def.rewards.find(r => r.type === 'diamond')?.amount || 0;
  const diamondAmountOf = gift => (Array.isArray(gift?.rewards) ? gift.rewards : []).filter(r => r?.type === 'diamond').reduce((sum, r) => sum + Math.floor(Number(r.amount) || 0), 0);
  const existing = list.find(item => item?.id === def.id);
  if (existing) {
    const currentAmount = diamondAmountOf(existing);
    if (currentAmount >= newAmount) return {
      granted: false,
      gifts: list
    };
    if (!existing.claimedAt) {
      if (!existing.rewards?.some(r => r?.type === 'diamond')) return {
        granted: false,
        gifts: list
      };
      const upgraded = {
        ...existing,
        rewards: existing.rewards.map(r => r?.type === 'diamond' ? {
          ...r,
          amount: newAmount
        } : r)
      };
      return {
        granted: true,
        gifts: list.map(item => item === existing ? upgraded : item)
      };
    }
    const extraDef = OUTAGE_COMPENSATION_20261119_EXTRA;
    if (list.some(item => item?.id === extraDef.id)) return {
      granted: false,
      gifts: list
    };
    const createdAt = new Date(now).toISOString();
    const expiresAt = new Date(Number(now) + 30 * 24 * 60 * 60 * 1000).toISOString();
    const extra = {
      id: extraDef.id,
      source: 'compensation',
      title: extraDef.title,
      description: extraDef.description,
      rewards: [{
        type: 'diamond',
        amount: newAmount - currentAmount
      }],
      createdAt,
      expiresAt,
      claimedAt: null
    };
    return {
      granted: true,
      gifts: [extra, ...list]
    };
  }
  if (!outageCompensationEligible(list)) return {
    granted: false,
    gifts: list
  };
  const createdAt = new Date(now).toISOString();
  const expiresAt = new Date(Number(now) + 30 * 24 * 60 * 60 * 1000).toISOString();
  const gift = {
    id: def.id,
    source: 'compensation',
    title: def.title,
    description: def.description,
    rewards: def.rewards.map(r => ({
      ...r
    })),
    createdAt,
    expiresAt,
    claimedAt: null
  };
  return {
    granted: true,
    gifts: [gift, ...list]
  };
};
const PLAYER_COMPENSATION_GIFTS = [{
  id: 'gift_player_compensation_20260921_rebirth_xp',
  playerIds: ['MH-O65J-BWBP'],
  title: 'お詫びのしるし',
  description: '転生200回ぶんの経験値が失われる不具合のお詫びです。ご迷惑をおかけしました。',
  rewards: [{
    type: 'diamond',
    amount: 200000000
  }]
}];
const normalizePlayerIdForGift = value => typeof value === 'string' ? value.trim().toUpperCase() : '';
const grantPlayerCompensationGifts = (gifts, playerId, now = Date.now()) => {
  const list = Array.isArray(gifts) ? gifts : [];
  const id = normalizePlayerIdForGift(playerId);
  if (!id) return {
    granted: false,
    gifts: list
  };
  const missing = PLAYER_COMPENSATION_GIFTS.filter(def => (Array.isArray(def.playerIds) ? def.playerIds : []).some(target => normalizePlayerIdForGift(target) === id) && !list.some(item => item?.id === def.id));
  if (missing.length === 0) return {
    granted: false,
    gifts: list
  };
  const createdAt = new Date(now).toISOString();
  const added = missing.map(({
    playerIds,
    ...def
  }) => ({
    ...def,
    source: 'compensation',
    rewards: def.rewards.map(r => ({
      ...r
    })),
    createdAt,
    claimedAt: null
  }));
  return {
    granted: true,
    gifts: [...added, ...list]
  };
};
const NEW_PLAYER_CAMPAIGN_ENABLED = true;
const NEW_PLAYER_CAMPAIGN_KEY = 'mh_monhiro_beat_preopen_new_player_campaign_v1';
const NEW_PLAYER_CAMPAIGN_GIFT = Object.freeze({
  id: 'monhiro_beat_preopen_new_player_v1',
  title: 'モンヒロビート プレオープン記念',
  description: '新規プレイヤーキャンペーンのプレゼントです。モンヒロビートのプレオープンを記念して、始めた方へお贈りします。',
  rewards: [{
    type: 'diamond',
    amount: 100000
  }, {
    type: 'rainbowPsyche',
    amount: 100
  }]
});
const NEW_PLAYER_CAMPAIGN_GIFT_GRAND = Object.freeze({
  id: 'monhiro_beat_grand_open_new_player_v1',
  title: 'モンヒロビート 本オープン記念',
  description: '新規プレイヤーキャンペーンのプレゼントです。モンヒロビートの本オープンを記念して、始めた方へお贈りします。',
  rewards: [{
    type: 'diamond',
    amount: 149000
  }, {
    type: 'rainbowPsyche',
    amount: 150
  }, {
    type: 'skipTicketJo',
    amount: 1
  }, {
    type: 'skipTicketHa',
    amount: 1
  }, {
    type: 'skipTicketKyu',
    amount: 3
  }, {
    type: 'gameItem',
    itemId: 'session_ticket',
    amount: 10
  }, {
    type: 'gameItem',
    itemId: 'buddy_trait_seed',
    amount: 3
  }]
});
const rhythmGrandOpenReleased = (now = Date.now()) => {
  try {
    return typeof RHYTHM_GRAND_OPEN_RELEASE !== 'undefined' && RHYTHM_GRAND_OPEN_RELEASE === true && typeof RHYTHM_GRAND_OPEN_START_AT !== 'undefined' && Number(now) >= Date.parse(RHYTHM_GRAND_OPEN_START_AT);
  } catch (e) {
    return false;
  }
};
const newPlayerCampaignGiftDef = () => rhythmGrandOpenReleased() ? NEW_PLAYER_CAMPAIGN_GIFT_GRAND : NEW_PLAYER_CAMPAIGN_GIFT;
const grantNewPlayerCampaignGift = (gifts, now = Date.now(), extraRewards = []) => {
  const list = Array.isArray(gifts) ? gifts : [];
  if (!NEW_PLAYER_CAMPAIGN_ENABLED) return {
    granted: false,
    gifts: list
  };
  const def = newPlayerCampaignGiftDef();
  if (list.some(item => item?.id === NEW_PLAYER_CAMPAIGN_GIFT.id || item?.id === NEW_PLAYER_CAMPAIGN_GIFT_GRAND.id)) return {
    granted: false,
    gifts: list
  };
  const rewards = def.rewards.map(r => ({
    ...r
  }));
  (Array.isArray(extraRewards) ? extraRewards : []).forEach(extra => {
    const amount = Math.floor(Number(extra?.amount) || 0);
    if (!extra?.type || amount <= 0) return;
    const same = extra.type === 'gameItem' ? null : rewards.find(r => r.type === extra.type && !r.itemId);
    if (same) same.amount += amount;else rewards.push({
      type: extra.type,
      amount
    });
  });
  const gift = {
    ...def,
    source: 'campaign',
    rewards,
    createdAt: new Date(now).toISOString(),
    claimedAt: null
  };
  return {
    granted: true,
    gifts: [gift, ...list]
  };
};
const GRAND_OPEN_ALL_GIFT_KEY = 'mh_rhythm_grand_open_gift_v1';
const GRAND_OPEN_ALL_GIFT = Object.freeze({
  id: 'monhiro_beat_grand_open_all_v1',
  title: 'モンヒロビート 本オープン記念',
  description: 'モンヒロビートの本オープンを記念して、遊んでくださっている皆さんへお贈りします。いつもありがとうございます。',
  rewards: [{
    type: 'diamond',
    amount: 10000000
  }, {
    type: 'rainbowPsyche',
    amount: 150
  }, {
    type: 'skipTicketJo',
    amount: 3
  }, {
    type: 'skipTicketHa',
    amount: 3
  }, {
    type: 'skipTicketKyu',
    amount: 10
  }, {
    type: 'dyeMock',
    amount: 5
  }, {
    type: 'gameItem',
    itemId: 'session_ticket',
    amount: 10
  }, {
    type: 'gameItem',
    itemId: 'buddy_trait_seed',
    amount: 3
  }]
});
const grantGrandOpenAllGift = (gifts, {
  done = false,
  onboarded = false
} = {}, now = Date.now()) => {
  const list = Array.isArray(gifts) ? gifts : [];
  if (!rhythmGrandOpenReleased() || done === true || onboarded !== true) return {
    granted: false,
    gifts: list
  };
  if (list.some(item => item?.id === GRAND_OPEN_ALL_GIFT.id || item?.id === NEW_PLAYER_CAMPAIGN_GIFT_GRAND.id)) return {
    granted: false,
    gifts: list
  };
  const gift = {
    ...GRAND_OPEN_ALL_GIFT,
    source: 'campaign',
    rewards: GRAND_OPEN_ALL_GIFT.rewards.map(r => ({
      ...r
    })),
    createdAt: new Date(now).toISOString(),
    claimedAt: null
  };
  return {
    granted: true,
    gifts: [gift, ...list]
  };
};
const GIFT_ITEM_REWARD_TYPE = 'gameItem';
const GIFT_FRAME_REWARD_TYPE = 'profileFrame';
const giftFrameRewardInfo = frameId => {
  const frame = typeof profileFrameById === 'function' ? profileFrameById(frameId) : null;
  return frame && frame.released === true ? frame : null;
};
const giftItemRewardInfo = itemId => {
  const id = typeof itemId === 'string' ? itemId : '';
  if (!id) return null;
  if (typeof HERO_PROOF_ITEM !== 'undefined' && id === HERO_PROOF_ITEM.id) return HERO_PROOF_ITEM;
  if (typeof HERO_PROOF_SHARD_ITEM !== 'undefined' && id === HERO_PROOF_SHARD_ITEM.id) return HERO_PROOF_SHARD_ITEM;
  if (typeof RAINBOW_TRANSCEND_FRUIT_ITEM !== 'undefined' && id === RAINBOW_TRANSCEND_FRUIT_ITEM.id) return RAINBOW_TRANSCEND_FRUIT_ITEM;
  if (typeof SOUL_CRYSTAL_ITEM !== 'undefined' && id === SOUL_CRYSTAL_ITEM.id) return SOUL_CRYSTAL_ITEM;
  if (typeof speciesTranscendFruitItems === 'function') {
    const found = Object.values(speciesTranscendFruitItems()).find(item => item && item.id === id);
    if (found) return found;
  }
  const market = typeof BREEDER_MARKET_ITEMS !== 'undefined' && BREEDER_MARKET_ITEMS || [];
  return market.find(item => item && item.type === 'item' && item.id === id) || null;
};
const grantGiftOnce = (gifts, gift, now = Date.now()) => {
  const list = Array.isArray(gifts) ? gifts : [];
  if (!gift || typeof gift.id !== 'string' || !gift.id) return {
    granted: false,
    gifts: list
  };
  if (list.some(item => item?.id === gift.id)) return {
    granted: false,
    gifts: list
  };
  const next = {
    ...gift,
    createdAt: new Date(now).toISOString(),
    claimedAt: null
  };
  if (!normalizeGiftRewards(next)) return {
    granted: false,
    gifts: list
  };
  return {
    granted: true,
    gifts: [next, ...list]
  };
};
const normalizeGiftRewards = gift => {
  if (!gift || !Array.isArray(gift.rewards) || gift.rewards.length === 0) return null;
  const supported = Object.keys(GIFT_REWARD_LABELS);
  const rewards = gift.rewards.map(r => r?.type === GIFT_ITEM_REWARD_TYPE ? {
    type: GIFT_ITEM_REWARD_TYPE,
    itemId: typeof r?.itemId === 'string' ? r.itemId : '',
    amount: Math.floor(Number(r?.amount))
  } : r?.type === GIFT_FRAME_REWARD_TYPE ? {
    type: GIFT_FRAME_REWARD_TYPE,
    frameId: typeof r?.frameId === 'string' ? r.frameId : '',
    amount: 1
  } : {
    type: r?.type,
    amount: Math.floor(Number(r?.amount))
  });
  return rewards.every(r => (r.type === GIFT_ITEM_REWARD_TYPE ? !!giftItemRewardInfo(r.itemId) : r.type === GIFT_FRAME_REWARD_TYPE ? !!giftFrameRewardInfo(r.frameId) : supported.includes(r.type)) && Number.isFinite(r.amount) && r.amount > 0) ? rewards : null;
};
const giftIsExpired = (gift, now = Date.now()) => {
  if (!gift) return true;
  if (gift.expiresAt == null) return false;
  const at = Date.parse(gift.expiresAt);
  return !Number.isFinite(at) || at <= Number(now);
};
const giftIsClaimable = (gift, now = Date.now()) => !!gift && !gift.claimedAt && !giftIsExpired(gift, now) && !!normalizeGiftRewards(gift);
const giftClaimableCount = (gifts, now = Date.now()) => (Array.isArray(gifts) ? gifts : []).filter(g => giftIsClaimable(g, now)).length;
const summarizeClaimedGiftRewards = gifts => {
  const totals = new Map();
  (Array.isArray(gifts) ? gifts : []).forEach(gift => {
    (normalizeGiftRewards(gift) || []).forEach(reward => {
      const key = reward.type === GIFT_ITEM_REWARD_TYPE ? `${reward.type}:${reward.itemId}` : reward.type === GIFT_FRAME_REWARD_TYPE ? `${reward.type}:${reward.frameId}` : reward.type;
      const prev = totals.get(key);
      totals.set(key, prev ? {
        ...prev,
        amount: prev.amount + reward.amount
      } : {
        ...reward
      });
    });
  });
  return [...totals.values()];
};
const buildGiftClaim = (gift, balances, now = Date.now()) => {
  if (!gift || gift.claimedAt || giftIsExpired(gift, now)) return {
    ok: false,
    reason: gift?.claimedAt ? 'claimed' : 'expired'
  };
  const rewards = normalizeGiftRewards(gift);
  if (!rewards) return {
    ok: false,
    reason: 'invalidReward'
  };
  const next = {
    gold: Math.max(0, Number(balances?.gold) || 0),
    breederPoints: Math.max(0, Number(balances?.breederPoints) || 0),
    breederXp: Math.max(0, Number(balances?.breederXp) || 0),
    ownedItems: {
      ...(balances?.ownedItems || {})
    },
    ownedProfileFrames: Array.isArray(balances?.ownedProfileFrames) ? [...balances.ownedProfileFrames] : [],
    beatPoints: Math.max(0, Math.floor(Number(balances?.beatPoints)) || 0),
    cardPackTickets: Math.max(0, Math.floor(Number(balances?.cardPackTickets)) || 0)
  };
  const itemIds = {
    dyeMock: 'dye_mock',
    bondPointReset: 'bond_reset_scroll',
    uniqueSkillResetTicket: 'unique_skill_reset_ticket',
    rainbowPsyche: 'rainbow_psyche',
    rainbowTranscendFruit: 'transcend_fruit_rainbow',
    trainingTicket: 'training_ticket',
    trainingTicketLarge: 'training_ticket_l',
    skipTicketJo: 'skip_ticket_jo',
    skipTicketHa: 'skip_ticket_ha',
    skipTicketKyu: 'skip_ticket_kyu'
  };
  rewards.forEach(({
    type,
    itemId,
    frameId,
    amount
  }) => {
    if (type === GIFT_FRAME_REWARD_TYPE) {
      if (!next.ownedProfileFrames.includes(frameId)) next.ownedProfileFrames.push(frameId);
      return;
    }
    if (type === 'diamond') next.gold += amount;else if (type === 'breederPoint') next.breederPoints += amount;else if (type === 'breederXp') next.breederXp += amount;else if (type === 'beatPoint') next.beatPoints += amount;else if (type === 'cardPackTicket') next.cardPackTickets += amount;else {
      const id = type === GIFT_ITEM_REWARD_TYPE ? itemId : itemIds[type];
      next.ownedItems[id] = (next.ownedItems[id] || 0) + amount;
    }
  });
  return {
    ok: true,
    balances: next,
    gift: {
      ...gift,
      claimedAt: new Date(now).toISOString()
    }
  };
};
const giftRewardText = reward => {
  if (reward && reward.type === GIFT_FRAME_REWARD_TYPE) {
    const frame = giftFrameRewardInfo(reward.frameId);
    return `🖼️ プロフィールフレーム「${frame ? frame.name : reward.frameId}」`;
  }
  if (reward && reward.type === GIFT_ITEM_REWARD_TYPE) {
    const info = giftItemRewardInfo(reward.itemId);
    const name = info ? `${info.emoji ? `${info.emoji} ` : ''}${info.name}` : reward.itemId;
    return `${name} ×${Number(reward.amount).toLocaleString()}`;
  }
  return `${GIFT_REWARD_LABELS[reward.type] || reward.type} ×${Number(reward.amount).toLocaleString()}`;
};
const giftTitleDisplay = gift => {
  const fallback = '名称なしギフト';
  const title = typeof gift?.title === 'string' && gift.title.trim() ? gift.title.trim() : fallback;
  if (gift?.source === 'compensation') return {
    label: 'お詫び',
    title
  };
  if (gift?.source === 'campaign') return {
    label: 'キャンペーン',
    title
  };
  if (gift?.source === 'rhythmEvent') return {
    label: 'ランキング報酬',
    title
  };
  if (gift?.source === 'raidJack') return {
    label: 'ジャック報酬',
    title
  };
  if (gift?.source === 'raidXmas') return {
    label: 'レイド報酬',
    title
  };
  if (gift?.source === 'assistantBond') return {
    label: '仲良し度',
    title
  };
  if (gift?.source === 'assistantStory') return {
    label: 'おみやげ',
    title
  };
  if (gift?.source === 'cardCup') return {
    label: '個人杯',
    title
  };
  if (gift?.source !== 'mission') return {
    label: null,
    title
  };
  const missionTitle = title.replace(/^ミッション報酬[「『]?/, '').replace(/[」』]$/, '').trim();
  return {
    label: 'ミッション',
    title: missionTitle || title
  };
};
const missionDailyPeriod = loginBonusPeriodKey;
const PLAYTIME_KEY = 'mh_playtime_v1';
const PLAYTIME_TICK_MS = 15000;
const PLAYTIME_SAVE_MS = 60000;
const PLAYTIME_MAX_STEP_MS = 60000;
const playtimeDayKey = (now = Date.now()) => new Date(Number(now) + 5 * 60 * 60 * 1000).toISOString().slice(0, 10);
const PLAYTIME_DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const playtimeDayOf = (savedDay, now = Date.now()) => {
  const day = playtimeDayKey(now);
  return savedDay === playtimeDayKey(Number(now) + 86400000) ? savedDay : day;
};
const playtimeDayValue = value => typeof value === 'string' && PLAYTIME_DAY_PATTERN.test(value) ? value : null;
const playtimeSpan = value => {
  const ms = Number(value?.ms);
  return {
    day: playtimeDayValue(value?.day),
    ms: Number.isFinite(ms) && ms >= 0 ? ms : 0
  };
};
const normalizePlaytime = value => {
  const totalMs = Number(value?.totalMs);
  const days = Number(value?.days);
  return {
    totalMs: Number.isFinite(totalMs) && totalMs >= 0 ? totalMs : 0,
    since: playtimeDayValue(value?.since),
    days: Number.isFinite(days) && days >= 0 ? Math.floor(days) : 0,
    today: playtimeSpan(value?.today),
    longest: playtimeSpan(value?.longest)
  };
};
const advancePlaytime = (current, deltaMs, now = Date.now()) => {
  const base = normalizePlaytime(current);
  const delta = Number(deltaMs);
  if (!(Number.isFinite(delta) && delta > 0)) return base;
  const day = playtimeDayOf(base.today.day, now);
  const sameDay = base.today.day === day;
  const todayMs = (sameDay ? base.today.ms : 0) + delta;
  return {
    totalMs: base.totalMs + delta,
    since: base.since || day,
    days: sameDay ? Math.max(1, base.days) : base.days + 1,
    today: {
      day,
      ms: todayMs
    },
    longest: todayMs > base.longest.ms ? {
      day,
      ms: todayMs
    } : base.longest
  };
};
const playtimeTodayMs = (value, now = Date.now()) => {
  const base = normalizePlaytime(value);
  return base.today.day === playtimeDayOf(base.today.day, now) ? base.today.ms : 0;
};
const PLAYTIME_DEVICE_KEY = 'mhdev_playtime_device_v1';
const PLAYTIME_DEVICE_ID_RE = /^[a-z0-9]{12,40}$/;
const normalizePlaytimeDevice = value => {
  if (!value || typeof value !== 'object' || !PLAYTIME_DEVICE_ID_RE.test(String(value.deviceId || ''))) return null;
  const ms = x => {
    const n = Number(x);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  return {
    deviceId: String(value.deviceId),
    baseMs: ms(value.baseMs),
    ownMs: ms(value.ownMs),
    since: playtimeDayValue(value.since)
  };
};
const newPlaytimeDeviceId = () => {
  let id = '';
  try {
    const bytes = new Uint8Array(12);
    globalThis.crypto.getRandomValues(bytes);
    id = Array.from(bytes, b => b.toString(36).padStart(2, '0')).join('');
  } catch (error) {
    id = '';
  }
  while (id.length < 20) id += Math.random().toString(36).slice(2);
  return id.slice(0, 24);
};
const loadPlaytimeDevice = storage => {
  try {
    return normalizePlaytimeDevice(JSON.parse(storage.getItem(PLAYTIME_DEVICE_KEY) || 'null'));
  } catch (error) {
    return null;
  }
};
const savePlaytimeDevice = (storage, value) => {
  const device = normalizePlaytimeDevice(value);
  if (!device) return false;
  try {
    storage.setItem(PLAYTIME_DEVICE_KEY, JSON.stringify({
      ...device,
      baseMs: Math.round(device.baseMs),
      ownMs: Math.round(device.ownMs)
    }));
    return true;
  } catch (error) {
    return false;
  }
};
const combineDevicePlaytime = rows => {
  const list = (Array.isArray(rows) ? rows : []).filter(row => row && typeof row === 'object');
  if (!list.length) return null;
  const sec = x => {
    const n = Number(x);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  };
  const base = list.reduce((max, row) => Math.max(max, sec(row.base_seconds)), 0);
  const own = list.reduce((sum, row) => sum + sec(row.own_seconds), 0);
  const days = list.map(row => playtimeDayValue(row.started_on)).filter(Boolean).sort();
  return {
    seconds: base + own,
    startedOn: days[0] || null,
    devices: list.length
  };
};
const formatPlaytime = ms => {
  const seconds = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds % 3600 / 60);
  if (hours > 0) return `${hours}時間${String(minutes).padStart(2, '0')}分`;
  if (minutes > 0) return `${minutes}分`;
  return '1分未満';
};
const missionWeeklyPeriod = (now = Date.now()) => {
  const d = new Date(Number(now) + 5 * 60 * 60 * 1000);
  const day = d.getUTCDay();
  d.setUTCDate(d.getUTCDate() - (day + 6) % 7);
  return d.toISOString().slice(0, 10);
};
const missionMonthlyPeriod = (now = Date.now()) => new Date(Number(now) + 5 * 60 * 60 * 1000).toISOString().slice(0, 7);
const MISSION_WEEK_ROTATION_EPOCH = '2026-08-24';
const missionPeriodWeekday = (now = Date.now()) => new Date(`${missionDailyPeriod(now)}T00:00:00Z`).getUTCDay();
const missionWeekRotationIndex = (now = Date.now(), n = MISSION_WEEKLY_ROTATION_COUNT) => {
  const periodMs = Date.parse(`${missionWeeklyPeriod(now)}T00:00:00Z`),
    epochMs = Date.parse(`${MISSION_WEEK_ROTATION_EPOCH}T00:00:00Z`);
  const index = Math.floor((periodMs - epochMs) / (7 * 24 * 60 * 60 * 1000));
  return (index % n + n) % n;
};
const MISSION_MONTH_ROTATION_EPOCH = '2026-11';
const missionMonthRotationIndex = (now = Date.now(), n = 12) => {
  const [y, m] = missionMonthlyPeriod(now).split('-').map(Number),
    [ey, em] = MISSION_MONTH_ROTATION_EPOCH.split('-').map(Number);
  const index = (y - ey) * 12 + (m - em);
  return (index % n + n) % n;
};
const MISSION_BATTLE_BOTH = '（クラシック・タクティクスどちらでも）';
const missionItemReward = (itemId, amount) => ({
  type: 'gameItem',
  itemId,
  amount
});
const MISSION_TAG_ANY = '⚔️🎵🃏',
  MISSION_TAG_BATTLE = '⚔️',
  MISSION_TAG_BEAT = '🎵 または ⚔️',
  MISSION_TAG_CARD = '🃏 または ⚔️',
  MISSION_TAG_ASSIST = '🏡',
  MISSION_TAG_FRIEND = '🤝';
const MISSION_DAILY_ASSIST_ITEMS = Object.freeze(['peer_tea', 'peer_onigiri', 'peer_tea', 'peer_flower', 'peer_cake', 'peer_gift', 'peer_onigiri']);
const MISSION_WEEKLY_ASSIST_ITEMS = Object.freeze(['peer_cake', 'peer_puzzle', 'peer_earphone', 'peer_cheki', 'peer_sleeve']);
const MISSION_MONTHLY_FURNITURE = Object.freeze(['furn_sofa', 'furn_bear', 'furn_plant', 'furn_record', 'furn_nyacushion', 'furn_starpic', 'furn_trophy', 'furn_bookshelf', 'furn_heartmirror', 'furn_lantern', 'furn_mirrorball', 'furn_windbell']);
const DAILY_ROTATION_MISSIONS = Object.freeze({
  1: {
    id: 'daily_rotation',
    name: '本日のミッション',
    tag: MISSION_TAG_BEAT,
    condition: 'モンヒロビートを1曲クリアする(またはバトルを1回クリア)',
    key: 'beatClears',
    alt: {
      key: 'battleClears',
      target: 1
    },
    target: 1,
    rewards: [{
      type: 'beatPoint',
      amount: 150
    }]
  },
  2: {
    id: 'daily_rotation',
    name: '本日のミッション',
    tag: MISSION_TAG_CARD,
    condition: 'MFバトルカードで1回勝つ(またはバトルを1回クリア)',
    key: 'cardWins',
    alt: {
      key: 'battleClears',
      target: 1
    },
    target: 1,
    rewards: [{
      type: 'cardPackTicket',
      amount: 1
    }]
  },
  3: {
    id: 'daily_rotation',
    name: '本日のミッション',
    tag: MISSION_TAG_BATTLE,
    condition: 'クイックモードを1回クリアする',
    key: 'quickClears',
    target: 1,
    rewards: [{
      type: 'diamond',
      amount: 3000
    }]
  },
  4: {
    id: 'daily_rotation',
    name: '本日のミッション',
    tag: MISSION_TAG_BATTLE,
    condition: `プロモードを1回クリアする${MISSION_BATTLE_BOTH}`,
    key: 'proClears',
    target: 1,
    rewards: [missionItemReward('hero_proof_shard', 2)]
  },
  5: {
    id: 'daily_rotation',
    name: '本日のミッション',
    tag: MISSION_TAG_BATTLE,
    condition: `種族チャレンジを1回クリアする${MISSION_BATTLE_BOTH}`,
    key: 'speciesClears',
    target: 1,
    rewards: [{
      type: 'rainbowPsyche',
      amount: 15
    }]
  },
  6: {
    id: 'daily_rotation',
    name: '本日のミッション',
    condition: 'アイテムを1個使う',
    key: 'itemUses',
    target: 1,
    rewards: [{
      type: 'dyeMock',
      amount: 2
    }]
  },
  0: {
    id: 'daily_rotation',
    name: '本日のミッション',
    tag: MISSION_TAG_FRIEND,
    condition: 'フレンドの家へ行く(または助手と1回ふれあう)',
    key: 'friendVisits',
    alt: {
      key: 'assistantTouches',
      target: 1
    },
    target: 1,
    rewards: [missionItemReward('session_ticket', 1)]
  }
});
const WEEKLY_ROTATION_MISSIONS = Object.freeze([{
  id: 'weekly_rotation',
  name: '今週のミッション',
  tag: MISSION_TAG_BATTLE,
  condition: `プロモードを3回クリアする${MISSION_BATTLE_BOTH}`,
  key: 'proClears',
  target: 3,
  rewards: [missionItemReward('hero_proof_shard', 3)]
}, {
  id: 'weekly_rotation',
  name: '今週のミッション',
  tag: MISSION_TAG_BATTLE,
  condition: '極限チャレンジを1回クリアする（未解放ならクイックモードを10回クリア）',
  key: 'extremeOrQuick',
  target: 1,
  rewards: [{
    type: 'rainbowPsyche',
    amount: 30
  }]
}, {
  id: 'weekly_market',
  name: '今週のミッション',
  condition: 'マーケットで3回買う',
  key: 'marketTrades',
  target: 3,
  rewards: [{
    type: 'dyeMock',
    amount: 2
  }]
}, {
  id: 'weekly_rotation',
  name: '今週のミッション',
  tag: MISSION_TAG_BATTLE,
  condition: `種族チャレンジを3回クリアする${MISSION_BATTLE_BOTH}`,
  key: 'speciesClears',
  target: 3,
  rewards: [{
    type: 'trainingTicketLarge',
    amount: 2
  }]
}, {
  id: 'weekly_rotation',
  name: '今週のミッション',
  tag: MISSION_TAG_FRIEND,
  condition: 'フレンドの家へ3回行く',
  key: 'friendVisits',
  target: 3,
  rewards: [missionItemReward('peer_token', 1)]
}, {
  id: 'weekly_rotation',
  name: '今週のミッション',
  condition: 'アイテムを10個使う',
  key: 'itemUses',
  target: 10,
  rewards: [{
    type: 'bondPointReset',
    amount: 1
  }]
}, {
  id: 'weekly_daily_claims',
  name: '今週のミッション',
  condition: 'アイテムを5個使う',
  key: 'itemUses',
  target: 5,
  rewards: [{
    type: 'uniqueSkillResetTicket',
    amount: 1
  }]
}]);
const MISSION_WEEKLY_ROTATION_COUNT = WEEKLY_ROTATION_MISSIONS.length;
const MISSION_SWITCH_KEPT = Object.freeze({
  weekly: Object.freeze([{
    id: 'weekly_market',
    name: 'マーケット常連',
    condition: 'マーケットで3回買う',
    key: 'marketTrades',
    target: 3,
    rewards: [{
      type: 'dyeMock',
      amount: 2
    }]
  }, {
    id: 'weekly_daily_claims',
    name: 'アイテム活用',
    condition: 'アイテムを5個使う',
    key: 'itemUses',
    target: 5,
    rewards: [{
      type: 'uniqueSkillResetTicket',
      amount: 1
    }]
  }]),
  monthly: Object.freeze([{
    id: 'monthly_market',
    name: 'マーケット月間',
    condition: 'マーケットで10回買い物する',
    key: 'marketTrades',
    target: 10,
    rewards: [{
      type: 'dyeMock',
      amount: 5
    }]
  }, {
    id: 'monthly_mode_runs',
    name: 'モードプレイヤー',
    condition: 'どのモードでも合わせて30回遊ぶ',
    key: 'modeRuns',
    target: 30,
    rewards: [{
      type: 'bondPointReset',
      amount: 2
    }]
  }])
});
const MISSION_SWITCH_OLD_COMPLETE = Object.freeze({
  daily: 4,
  weekly: 6,
  monthly: 8
});
const MISSION_RENEW_KEY = 'mh_mission_renew_v1';
let missionRenewMark = null;
const normalizeMissionRenewMark = v => v && typeof v === 'object' && !Array.isArray(v) && typeof v.daily === 'string' && typeof v.weekly === 'string' && typeof v.monthly === 'string' ? {
  at: Number.isFinite(Number(v.at)) ? Number(v.at) : 0,
  daily: v.daily,
  weekly: v.weekly,
  monthly: v.monthly
} : null;
const missionRenewMarkAt = (now = Date.now()) => ({
  at: Number(now),
  daily: missionDailyPeriod(now),
  weekly: missionWeeklyPeriod(now),
  monthly: missionMonthlyPeriod(now)
});
const setMissionRenewMark = v => {
  missionRenewMark = normalizeMissionRenewMark(v);
  return missionRenewMark;
};
const missionPeriodOf = (type, now = Date.now()) => type === 'daily' ? missionDailyPeriod(now) : type === 'weekly' ? missionWeeklyPeriod(now) : missionMonthlyPeriod(now);
const missionInSwitch = (type, now = Date.now(), mark = missionRenewMark) => !!mark && mark[type] === missionPeriodOf(type, now);
const missionWithComplete = (type, normal, complete, now) => {
  const inSwitch = missionInSwitch(type, now);
  const list = [...normal];
  if (inSwitch) (MISSION_SWITCH_KEPT[type] || []).forEach(m => {
    if (!list.some(x => x.id === m.id)) list.push({
      ...m
    });
  });
  const target = inSwitch ? Math.min(complete.target, MISSION_SWITCH_OLD_COMPLETE[type]) : complete.target;
  const label = type === 'daily' ? 'デイリー' : type === 'weekly' ? 'ウィークリー' : 'マンスリー';
  const when = type === 'daily' ? '日' : type === 'weekly' ? '週' : '月';
  return [...list, {
    ...complete,
    target,
    condition: `通常${label}${list.length}個のうち${target}個を達成する${inSwitch ? `(切り替えの${when}だけ)` : ''}`
  }];
};
const missionDailyDefinitions = (now = Date.now()) => missionWithComplete('daily', [{
  id: 'daily_login',
  name: '今日もMonster Hero！',
  condition: '今日ログインする',
  key: 'login',
  target: 1,
  rewards: [{
    type: 'diamond',
    amount: 2000
  }]
}, {
  id: 'daily_battles',
  name: '好きな遊びを3回',
  tag: MISSION_TAG_ANY,
  condition: 'バトル・モンヒロビート1曲・カード1戦のどれでも',
  key: 'anyPlays',
  target: 3,
  rewards: [{
    type: 'beatPoint',
    amount: 50
  }]
}, {
  id: 'daily_wins',
  name: 'デイリーチャレンジ',
  tag: MISSION_TAG_BATTLE,
  condition: `チャレンジモードを1回クリアする${MISSION_BATTLE_BOTH}`,
  key: 'challengeClears',
  target: 1,
  rewards: [{
    type: 'rainbowPsyche',
    amount: 10
  }]
}, {
  id: 'daily_enhance',
  name: 'モンスター育成',
  condition: 'モンスターを1回強化する',
  key: 'enhances',
  target: 1,
  rewards: [{
    type: 'diamond',
    amount: 3000
  }]
}, {
  id: 'daily_assistant',
  name: '助手とふれあう',
  tag: MISSION_TAG_ASSIST,
  condition: '助手と1回ふれあう(助手ライフで誘う・会う・渡す/おしゃべり/フレンドの家 のどれか)',
  key: 'assistantTouches',
  target: 1,
  rewards: [missionItemReward(MISSION_DAILY_ASSIST_ITEMS[missionPeriodWeekday(now)], 1)]
}, {
  ...DAILY_ROTATION_MISSIONS[missionPeriodWeekday(now)]
}], {
  id: 'daily_complete',
  name: 'デイリーコンプリート',
  key: 'complete',
  target: 5,
  rewards: [{
    type: 'diamond',
    amount: 5000
  }, {
    type: 'beatPoint',
    amount: 100
  }, {
    type: 'skipTicketHa',
    amount: 1
  }, missionItemReward('session_ticket', 1)],
  complete: true
}, now);
const missionWeeklyDefinitions = (now = Date.now()) => missionWithComplete('weekly', [{
  id: 'weekly_logins',
  name: '継続は力なり',
  condition: '5日ログインする(同じ日は1回)',
  key: 'loginDays',
  target: 5,
  rewards: [{
    type: 'diamond',
    amount: 10000
  }]
}, {
  id: 'weekly_battles',
  name: '好きな遊び週間',
  tag: MISSION_TAG_ANY,
  condition: '好きな遊びを20回(バトル・モンヒロビート1曲・カード1戦のどれでも)',
  key: 'anyPlays',
  target: 20,
  rewards: [{
    type: 'diamond',
    amount: 10000
  }, {
    type: 'beatPoint',
    amount: 500
  }]
}, {
  id: 'weekly_enhance',
  name: '育成週間',
  condition: 'モンスターを10回強化する',
  key: 'enhances',
  target: 10,
  rewards: [{
    type: 'trainingTicketLarge',
    amount: 3
  }]
}, {
  id: 'weekly_wins',
  name: 'クイック育成',
  tag: MISSION_TAG_BATTLE,
  condition: 'クイックモードを5回クリアする',
  key: 'quickClears',
  target: 5,
  rewards: [{
    type: 'rainbowPsyche',
    amount: 50
  }]
}, {
  id: 'weekly_donations',
  name: 'チャレンジャー',
  tag: MISSION_TAG_BATTLE,
  condition: `チャレンジモードを3回クリアする${MISSION_BATTLE_BOTH}`,
  key: 'challengeClears',
  target: 3,
  rewards: [missionItemReward('hero_proof_shard', 3)]
}, {
  id: 'weekly_beat',
  name: 'モンヒロビート週間',
  tag: MISSION_TAG_BEAT,
  condition: 'モンヒロビートを10曲遊ぶ(またはバトルを10回)',
  key: 'beatPlays',
  alt: {
    key: 'battles',
    target: 10
  },
  target: 10,
  rewards: [{
    type: 'beatPoint',
    amount: 500
  }]
}, {
  id: 'weekly_card',
  name: 'カード週間',
  tag: MISSION_TAG_CARD,
  condition: 'MFバトルカードで5回勝つ(またはバトルで10回勝つ)',
  key: 'cardWins',
  alt: {
    key: 'wins',
    target: 10
  },
  target: 5,
  rewards: [{
    type: 'cardPackTicket',
    amount: 2
  }]
}, {
  id: 'weekly_assistant',
  name: 'ふれあい週間',
  tag: MISSION_TAG_ASSIST,
  condition: '助手と5日ふれあう(同じ日は1回)',
  key: 'assistantDays',
  target: 5,
  rewards: [missionItemReward(MISSION_WEEKLY_ASSIST_ITEMS[missionWeekRotationIndex(now, MISSION_WEEKLY_ASSIST_ITEMS.length)], 1)]
}, {
  ...WEEKLY_ROTATION_MISSIONS[missionWeekRotationIndex(now)]
}], {
  id: 'weekly_complete',
  name: 'ウィークリーコンプリート',
  key: 'complete',
  target: 7,
  rewards: [{
    type: 'diamond',
    amount: 30000
  }, {
    type: 'beatPoint',
    amount: 1000
  }, {
    type: 'rainbowPsyche',
    amount: 50
  }, missionItemReward('hero_proof_shard', 5), {
    type: 'skipTicketKyu',
    amount: 1
  }, missionItemReward('session_ticket', 3)],
  complete: true
}, now);
const missionMonthlyDefinitions = (now = Date.now()) => missionWithComplete('monthly', [{
  id: 'monthly_logins',
  name: '月間ログイン',
  condition: '20日ログインする(同じ日は1回)',
  key: 'loginDays',
  target: 20,
  rewards: [{
    type: 'diamond',
    amount: 50000
  }]
}, {
  id: 'monthly_battles',
  name: '月間プレイ',
  tag: MISSION_TAG_ANY,
  condition: '好きな遊びを100回(バトル・モンヒロビート1曲・カード1戦のどれでも)',
  key: 'anyPlays',
  target: 100,
  rewards: [{
    type: 'rainbowPsyche',
    amount: 100
  }]
}, {
  id: 'monthly_wins',
  name: '月間勝利',
  tag: MISSION_TAG_ANY,
  condition: '好きな遊びで200回勝つ(バトル・カードの勝ち・モンヒロビートのクリア)',
  key: 'anyWins',
  target: 200,
  rewards: [{
    type: 'trainingTicketLarge',
    amount: 10
  }]
}, {
  id: 'monthly_daily_completes',
  name: 'デイリーマスター',
  condition: 'デイリーコンプリートを20回達成する',
  key: 'dailyCompletes',
  target: 20,
  rewards: [{
    type: 'diamond',
    amount: 50000
  }]
}, {
  id: 'monthly_weekly_completes',
  name: 'ウィークリーマスター',
  condition: 'ウィークリーコンプリートを3回達成する',
  key: 'weeklyCompletes',
  target: 3,
  rewards: [{
    type: 'rainbowPsyche',
    amount: 200
  }]
}, {
  id: 'monthly_quick_runs',
  name: 'クイック月間',
  tag: MISSION_TAG_BATTLE,
  condition: 'クイックモードを20回遊ぶ',
  key: 'quickRuns',
  target: 20,
  rewards: [{
    type: 'skipTicketKyu',
    amount: 2
  }]
}, {
  id: 'monthly_challenge_runs',
  name: 'チャレンジ月間',
  tag: MISSION_TAG_BATTLE,
  condition: `チャレンジモードを10回プレイする${MISSION_BATTLE_BOTH}`,
  key: 'challengeRuns',
  target: 10,
  rewards: [{
    type: 'rainbowPsyche',
    amount: 100
  }]
}, {
  id: 'monthly_pro_clears',
  name: 'プロ月間',
  tag: MISSION_TAG_BATTLE,
  condition: `プロモードを10回クリアする${MISSION_BATTLE_BOTH}`,
  key: 'proClears',
  target: 10,
  rewards: [missionItemReward('hero_proof_shard', 10)]
}, {
  id: 'monthly_enhances',
  name: '育成月間',
  condition: 'モンスターを30回強化する',
  key: 'enhances',
  target: 30,
  rewards: [{
    type: 'uniqueSkillResetTicket',
    amount: 2
  }]
}, {
  id: 'monthly_beat',
  name: 'モンヒロビート月間',
  tag: MISSION_TAG_BEAT,
  condition: 'モンヒロビートを50曲遊ぶ(またはバトルを50回)',
  key: 'beatPlays',
  alt: {
    key: 'battles',
    target: 50
  },
  target: 50,
  rewards: [{
    type: 'beatPoint',
    amount: 2000
  }]
}, {
  id: 'monthly_card',
  name: 'カード月間',
  tag: MISSION_TAG_CARD,
  condition: 'MFバトルカードで20回勝つ(またはバトルで50回勝つ)',
  key: 'cardWins',
  alt: {
    key: 'wins',
    target: 50
  },
  target: 20,
  rewards: [{
    type: 'cardPackTicket',
    amount: 5
  }]
}, {
  id: 'monthly_assistant',
  name: 'ふれあい月間',
  tag: MISSION_TAG_ASSIST,
  condition: '助手と20日ふれあう(同じ日は1回)',
  key: 'assistantDays',
  target: 20,
  rewards: [missionItemReward('buddy_trait_seed', 1)]
}], {
  id: 'monthly_complete',
  name: 'マンスリーコンプリート',
  key: 'complete',
  target: 9,
  rewards: [{
    type: 'diamond',
    amount: 100000
  }, {
    type: 'beatPoint',
    amount: 3000
  }, {
    type: 'rainbowPsyche',
    amount: 300
  }, {
    type: 'rainbowTranscendFruit',
    amount: 1
  }, missionItemReward('skip_ticket_kiwami', 1), missionItemReward('session_ticket', 10), missionItemReward(MISSION_MONTHLY_FURNITURE[missionMonthRotationIndex(now, MISSION_MONTHLY_FURNITURE.length)], 1)],
  complete: true
}, now);
const MISSION_DEFS = {
  get daily() {
    return missionDailyDefinitions();
  },
  get weekly() {
    return missionWeeklyDefinitions();
  },
  get monthly() {
    return missionMonthlyDefinitions();
  }
};
const emptyMissionCounts = () => ({
  login: 0,
  battles: 0,
  wins: 0,
  enhances: 0,
  dailyClaims: 0,
  dailyCompletes: 0,
  weeklyCompletes: 0,
  marketTrades: 0,
  donations: 0,
  challengeRuns: 0,
  quickRuns: 0,
  modeRuns: 0,
  challengeClears: 0,
  quickClears: 0,
  proClears: 0,
  extremeClears: 0,
  itemUses: 0,
  speciesClears: 0,
  beatPlays: 0,
  beatClears: 0,
  cardPlays: 0,
  cardWins: 0,
  assistantTouches: 0,
  friendVisits: 0
});
const missionDayList = (same, v) => same && Array.isArray(v) ? v.filter(d => typeof d === 'string') : [];
const normalizeMissions = (value, now = Date.now()) => {
  const dailyPeriod = missionDailyPeriod(now),
    weeklyPeriod = missionWeeklyPeriod(now),
    monthlyPeriod = missionMonthlyPeriod(now),
    old = value && typeof value === 'object' ? value : {};
  const dailySame = old.dailyPeriod === dailyPeriod,
    weeklySame = old.weeklyPeriod === weeklyPeriod,
    monthlySame = old.monthlyPeriod === monthlyPeriod;
  const counts = (same, v) => {
    const base = emptyMissionCounts();
    if (!same || !v || typeof v !== 'object') return base;
    const o = {
      ...base,
      ...v
    };
    Object.keys(base).forEach(k => {
      const n = Number(o[k]);
      o[k] = Number.isFinite(n) && n > 0 ? n : 0;
    });
    return o;
  };
  const state = {
    version: 2,
    dailyPeriod,
    weeklyPeriod,
    monthlyPeriod,
    daily: counts(dailySame, old.daily),
    weekly: counts(weeklySame, old.weekly),
    monthly: counts(monthlySame, old.monthly),
    sentDaily: dailySame && Array.isArray(old.sentDaily) ? old.sentDaily : [],
    sentWeekly: weeklySame && Array.isArray(old.sentWeekly) ? old.sentWeekly : [],
    sentMonthly: monthlySame && Array.isArray(old.sentMonthly) ? old.sentMonthly : [],
    weeklyLoginDays: missionDayList(weeklySame, old.weeklyLoginDays),
    monthlyLoginDays: missionDayList(monthlySame, old.monthlyLoginDays),
    monthlyDailyCompletePeriods: missionDayList(monthlySame, old.monthlyDailyCompletePeriods),
    monthlyWeeklyCompletePeriods: missionDayList(monthlySame, old.monthlyWeeklyCompletePeriods),
    weeklyAssistantDays: missionDayList(weeklySame, old.weeklyAssistantDays),
    monthlyAssistantDays: missionDayList(monthlySame, old.monthlyAssistantDays)
  };
  if (!monthlySame) {
    const completed = type => {
      const defs = missionDefsAt(type, now),
        c = defs.find(m => m.complete);
      return !!c && missionValue(state, type, c, defs) >= c.target;
    };
    if (dailySame && completed('daily')) state.monthlyDailyCompletePeriods = [dailyPeriod];
    if (weeklySame && completed('weekly')) state.monthlyWeeklyCompletePeriods = [weeklyPeriod];
  }
  return state;
};
const missionDefsAt = (type, now = Date.now()) => type === 'daily' ? missionDailyDefinitions(now) : type === 'weekly' ? missionWeeklyDefinitions(now) : missionMonthlyDefinitions(now);
const missionCountOf = (state, type, key) => {
  const c = state && state[type] || {};
  const n = k => {
    const v = Number(c[k]);
    return Number.isFinite(v) && v > 0 ? v : 0;
  };
  if (key === 'loginDays') return ((type === 'monthly' ? state.monthlyLoginDays : state.weeklyLoginDays) || []).length;
  if (key === 'assistantDays') return ((type === 'monthly' ? state.monthlyAssistantDays : state.weeklyAssistantDays) || []).length;
  if (key === 'anyPlays') return n('battles') + n('beatPlays') + n('cardPlays');
  if (key === 'anyWins') return n('wins') + n('cardWins') + n('beatClears');
  if (key === 'battleClears') return n('challengeClears') + n('quickClears') + n('proClears') + n('speciesClears') + n('extremeClears');
  return n(key);
};
const missionValue = (state, type, mission, defs = null) => {
  if (mission.complete) {
    const normal = (defs || MISSION_DEFS[type]).filter(m => !m.complete);
    return normal.filter(m => missionValue(state, type, m) >= m.target).length;
  }
  const sent = type === 'daily' ? state.sentDaily : type === 'weekly' ? state.sentWeekly : state.sentMonthly;
  if (Array.isArray(sent) && sent.includes(mission.id)) return mission.target;
  if (type === 'weekly' && mission.key === 'extremeOrQuick') return (Number(state.weekly?.extremeClears) || 0) >= 1 || (Number(state.weekly?.quickClears) || 0) >= 10 ? 1 : 0;
  const own = missionCountOf(state, type, mission.key);
  if (mission.alt && Number(mission.alt.target) > 0) {
    const alt = missionCountOf(state, type, mission.alt.key);
    return Math.max(own, Math.floor(alt * mission.target / mission.alt.target));
  }
  return own;
};
const missionFurnitureSwap = (itemId, ownedItems, room) => {
  if (typeof itemId !== 'string' || !itemId.startsWith('furn_')) return null;
  const offer = (typeof RHYTHM_EVENT_POINT_SHOP_OFFERS !== 'undefined' ? RHYTHM_EVENT_POINT_SHOP_OFFERS : []).find(o => o && o.itemId === itemId);
  const cost = offer && Number.isFinite(offer.cost) && offer.cost > 0 ? offer.cost : 0;
  if (!cost) return null;
  const owned = ownedItems && typeof ownedItems === 'object' ? Number(ownedItems[itemId]) : 0;
  const ids = typeof ASSISTANT_LIFE_HOUSE_ORDER !== 'undefined' && Array.isArray(ASSISTANT_LIFE_HOUSE_ORDER) ? ASSISTANT_LIFE_HOUSE_ORDER : [];
  const key = itemId.slice(5);
  const allGot = !!room && typeof room === 'object' && ids.length > 0 && ids.every(who => room[who] && room[who].got && room[who].got[key]);
  return Number.isFinite(owned) && owned > 0 || allGot ? {
    type: 'beatPoint',
    amount: cost
  } : null;
};
const missionRewardsFor = (rewards, {
  ownedItems = null,
  room = null
} = {}) => (Array.isArray(rewards) ? rewards : []).map(r => {
  const swap = r && r.type === 'gameItem' ? missionFurnitureSwap(r.itemId, ownedItems, room) : null;
  return swap ? {
    ...swap,
    amount: swap.amount * Math.max(1, Math.floor(Number(r.amount) || 1)),
    swappedFrom: r.itemId
  } : {
    ...r
  };
});
const missionClaimableList = (state, type) => {
  const sent = type === 'daily' ? state.sentDaily : type === 'weekly' ? state.sentWeekly : state.sentMonthly;
  return MISSION_DEFS[type].filter(m => missionValue(state, type, m) >= m.target && !sent.includes(m.id));
};
const missionClaimableCount = state => ['daily', 'weekly', 'monthly'].reduce((sum, type) => sum + missionClaimableList(state, type).length, 0);
const missionNextReset = (type, now = Date.now()) => {
  const shifted = new Date(Number(now) + 5 * 60 * 60 * 1000);
  shifted.setUTCHours(0, 0, 0, 0);
  if (type === 'monthly') shifted.setUTCMonth(shifted.getUTCMonth() + 1, 1);else shifted.setUTCDate(shifted.getUTCDate() + (type === 'daily' ? 1 : 7 - (shifted.getUTCDay() + 6) % 7));
  return shifted.getTime() - 5 * 60 * 60 * 1000;
};
const reconcileMonthlyMissionCompletions = (value, now = Date.now()) => {
  const dailyDefs = missionDefsAt('daily', now),
    weeklyDefs = missionDefsAt('weekly', now);
  const state = normalizeMissions(value, now),
    dailyComplete = dailyDefs.find(m => m.complete),
    weeklyComplete = weeklyDefs.find(m => m.complete);
  if (dailyComplete && missionValue(state, 'daily', dailyComplete, dailyDefs) >= dailyComplete.target && !state.monthlyDailyCompletePeriods.includes(state.dailyPeriod)) {
    state.monthlyDailyCompletePeriods = [...state.monthlyDailyCompletePeriods, state.dailyPeriod];
    state.monthly.dailyCompletes = (Number(state.monthly.dailyCompletes) || 0) + 1;
  }
  if (weeklyComplete && missionValue(state, 'weekly', weeklyComplete, weeklyDefs) >= weeklyComplete.target && !state.monthlyWeeklyCompletePeriods.includes(state.weeklyPeriod)) {
    state.monthlyWeeklyCompletePeriods = [...state.monthlyWeeklyCompletePeriods, state.weeklyPeriod];
    state.monthly.weeklyCompletes = (Number(state.monthly.weeklyCompletes) || 0) + 1;
  }
  return state;
};
