const RHYTHM_MULTI_ROOM_MAX = 5;
const RHYTHM_MULTI_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const RHYTHM_MULTI_CODE_LENGTH = 4;
const RHYTHM_MULTI_HEARTBEAT_MS = 2000;
const RHYTHM_MULTI_ALIVE_MS = 7000;
const RHYTHM_MULTI_START_COUNTDOWN_SEC = 3;
const RHYTHM_MULTI_SHUFFLE_MS = 2400;
const RHYTHM_MULTI_SELECT_MS = 30000;
const RHYTHM_MULTI_SELECT_SEC_OPTIONS = Object.freeze([30, 60, 90, 0]);
const RHYTHM_MULTI_SELECT_SEC_DEFAULT = 30;
const RHYTHM_MULTI_SELECT_SEC_KEY = 'mh_rhythm_multi_select_sec_v1';
const rhythmMultiNormalizeSelectSec = v => typeof v === 'number' && RHYTHM_MULTI_SELECT_SEC_OPTIONS.includes(v) ? v : RHYTHM_MULTI_SELECT_SEC_DEFAULT;
const rhythmMultiSelectSecLabel = sec => sec > 0 ? `${sec}秒` : 'なし';
const RHYTHM_MULTI_READY_MS = 30000;
const RHYTHM_MULTI_READY_GRACE_MS = 3000;
const RHYTHM_MULTI_RESULT_MS = 45000;
const RHYTHM_MULTI_PLAY_GRACE_MS = RHYTHM_MULTI_START_COUNTDOWN_SEC * 1000 + (typeof RHYTHM_SONG_INTRO_MS === 'number' ? RHYTHM_SONG_INTRO_MS : 3000) + 4 * 800 + 10000;
const RHYTHM_MULTI_QUEUE_MAX = 300;
const RHYTHM_MULTI_LIVE_MS = 3000;
const RHYTHM_WATCH_MAX = 10;
const RHYTHM_WATCH_PING_MS = 10000;
const RHYTHM_WATCH_TTL_MS = 25000;
const RHYTHM_WATCH_LIVE_MS = 1000;
const RHYTHM_WATCH_RETRY_MS = 2000;
const RHYTHM_WATCH_SWITCH_MS = 8000;
const RHYTHM_WATCH_AD_MS = 10000;
const RHYTHM_WATCH_KEY = 'mh_rhythm_multi_spectate_v1';
const RHYTHM_WATCH_CHAT_INTERVAL_MS = 3000;
const RHYTHM_WATCH_CHAT_ROUND_MAX = 20;
const RHYTHM_WATCH_CHAT_HOLD_MAX = 20;
const RHYTHM_WATCH_CHAT_KEEP = 30;
const RHYTHM_MULTI_LIVE_SCORE_MAX = 1e12;
const RHYTHM_MULTI_LIVE_COMBO_MAX = 100000;
const RHYTHM_MULTI_PUBLIC_MATCH_WAIT_MS = 15000;
const RHYTHM_MULTI_CHAT_MAX_LENGTH = 40;
const RHYTHM_MULTI_CHAT_KEEP = 50;
const RHYTHM_MULTI_CHAT_INTERVAL_MS = 800;
const RHYTHM_MULTI_CHAT_STAMPS = Object.freeze(['よろしく!', 'ナイス!', '準備OK!', 'もう1回!', 'ありがとう!']);
const RHYTHM_MULTI_CHAT_STAMPS_BY_PHASE = Object.freeze({
  matching: ['よろしく!', 'はじめまして!', 'ちょっと待って!', 'マスモン入れて!', 'マスモン入れるね!'],
  select: ['この曲やりたい!', 'おまかせで!', 'なんでもOK!', 'マスモン入れるね!', 'マスモン入れて!'],
  ready: ['準備OK!', 'ちょっと待って!', 'がんばろう!', 'マスモン入れたよ!'],
  playing: ['おつかれ!', 'ナイス!', '待ってるね!'],
  watch: ['がんばれ!', 'ナイス!', 'すごい!', 'おしい!', '見てるよ!', 'おつかれ!'],
  result: ['もう1回!', 'ありがとう!', 'おつかれ!', 'ナイス!', 'GG!', '次いこう!', 'ドンマイ!', 'またね!']
});
const RHYTHM_BUDDY_ASK_CHIPS = Object.freeze([{
  label: '調子は?',
  text: '調子どう?'
}, {
  label: '得意な曲は?',
  text: '得意な曲は?'
}, {
  label: 'レベルは?',
  text: 'レベルいくつ?'
}, {
  label: 'さっきの話は?',
  text: 'さっきの話は?'
}, {
  label: '何点だった?',
  text: '何点だった?'
}, {
  label: '性格は?',
  text: 'どんな性格?'
}]);
const RHYTHM_MULTI_CHAT_BUDDY_STAMPS = Object.freeze(['マスモン入れて!', 'マスモン入れたよ!', 'マスモンうまい!', 'マスモン出せない…', '無料おわった…', '券がない…', '席ゆずるね!']);
const RHYTHM_MULTI_CHAT_COMMON_STAMPS = Object.freeze(['よろしく!', 'ありがとう!', 'ナイス!', 'もう1回!', 'おつかれ!', 'すごい!', 'ドンマイ!', 'またね!', ...RHYTHM_MULTI_CHAT_BUDDY_STAMPS]);
const rhythmMultiStampsFor = phase => {
  const list = [...(RHYTHM_MULTI_CHAT_STAMPS_BY_PHASE[phase] || []), ...RHYTHM_MULTI_CHAT_COMMON_STAMPS, ...RHYTHM_MULTI_CHAT_STAMPS];
  return list.filter((text, i) => text.length <= RHYTHM_MULTI_CHAT_MAX_LENGTH && list.indexOf(text) === i);
};
const RHYTHM_MULTI_CHAT_BUBBLE_MS = 6000;
const RHYTHM_MULTI_CPU_TALK_GAP_MS = 2500;
const RHYTHM_MULTI_CPU_REPLY_FRESH_MS = 8000;
const RHYTHM_MULTI_CPU_IDLE_QUIET_MS = 15000;
const RHYTHM_MULTI_CPU_AWAIT_MS = 60000;
const RHYTHM_MULTI_CPU_BANTER_GAP_MS = 15000;
const RHYTHM_MULTI_ROOM_TOPIC = 'realtime:mhb-room-';
const RHYTHM_MULTI_LOBBY_TOPIC = 'realtime:mhb-lobby-';
const rhythmMultiTopicTag = () => typeof rhythmTickRulesActive === 'function' && rhythmTickRulesActive() ? 'v2-' : '';
const RHYTHM_MULTI_LOBBY_ANNOUNCE_MS = 2000;
const RHYTHM_MULTI_LOBBY_LISTEN_MS = 3500;
const RHYTHM_MULTI_LOBBY_FRESH_MS = 6000;
const RHYTHM_MULTI_MERGE_QUIET_MS = 5 * 60 * 1000;
const RHYTHM_MULTI_PENALTY_KEY = 'mh_rhythm_multi_penalty_v1';
const RHYTHM_MULTI_PENALTY_MS = 3 * 60 * 1000;
const RHYTHM_MULTI_MODES = Object.freeze(['private', 'free', 'veteran']);
const RHYTHM_MULTI_MODE_LABELS = Object.freeze({
  private: 'プライベート',
  free: 'フリー',
  veteran: 'ベテラン'
});
const RHYTHM_MULTI_PHASES = Object.freeze(['matching', 'select', 'ready', 'playing', 'result']);
const RHYTHM_MULTI_OMAKASE = '*';
const RHYTHM_MULTI_LOOK_CHOICES = Object.freeze([{
  id: 'LIGHT',
  label: '軽め'
}, {
  id: 'STANDARD',
  label: '標準'
}, {
  id: 'VIVID',
  label: '華やか'
}, {
  id: 'OWN',
  label: 'いつもの'
}]);
const RHYTHM_MULTI_LIGHT_LOOK = Object.freeze({
  ...((RHYTHM_LOOK_PRESETS.find(preset => preset.id === 'LIGHT') || {}).values || {})
});
const RHYTHM_MULTI_REWARD_STEP = 0.5;
const RHYTHM_MULTI_CPU_REWARD_STEPS = Object.freeze([0.05, 0.05, 0.05, 0.05]);
const rhythmMultiRewardScale = (count, cpus = 0) => {
  const n = Math.max(1, Math.min(RHYTHM_MULTI_ROOM_MAX, Math.floor(Number(count) || 1)));
  const c = Math.max(0, Math.min(n - 1, Math.floor(Number(cpus) || 0)));
  const cpuBonus = RHYTHM_MULTI_CPU_REWARD_STEPS.slice(0, c).reduce((a, b) => a + b, 0);
  return Math.round((1 + RHYTHM_MULTI_REWARD_STEP * (n - c - 1) + cpuBonus) * 100) / 100;
};
const RHYTHM_MULTI_STREAK_STEP = 0.1;
const RHYTHM_MULTI_ALONE_HINT_MS = 45000;
const RHYTHM_MULTI_STREAK_MAX_BONUS = 1;
const rhythmMultiStreakBonus = streak => {
  const v = Number(streak);
  const n = Number.isFinite(v) ? Math.max(1, Math.floor(v)) : 1;
  return Math.min(RHYTHM_MULTI_STREAK_MAX_BONUS, Math.round(RHYTHM_MULTI_STREAK_STEP * (n - 1) * 100) / 100);
};
const rhythmMultiStreakNextText = streak => {
  const n = Math.max(1, Math.floor(Number(streak) || 1));
  const next = Math.round(rhythmMultiStreakBonus(n + 1) * 100);
  return n >= 2 ? `連続${n}曲 ・ 次の曲+${next}%` : `次の曲も続けると+${next}%`;
};
const rhythmMultiTotalScale = (count, streak, cpus = 0) => Math.round(rhythmMultiRewardScale(count, cpus) * (1 + rhythmMultiStreakBonus(streak)) * 100) / 100;
const RHYTHM_MULTI_JUDGMENT_IDS = Object.freeze(['MARVELOUS', 'EXCELLENT', 'GREAT', 'GOOD', 'BAD', 'MISS']);
const rhythmMultiMakeCode = () => {
  let code = '';
  for (let i = 0; i < RHYTHM_MULTI_CODE_LENGTH; i += 1) {
    code += RHYTHM_MULTI_CODE_CHARS[Math.floor(Math.random() * RHYTHM_MULTI_CODE_CHARS.length)];
  }
  return code;
};
const rhythmMultiNormalizeCode = text => {
  const code = String(text == null ? '' : text).toUpperCase().split('').filter(ch => RHYTHM_MULTI_CODE_CHARS.includes(ch)).join('');
  return code.length === RHYTHM_MULTI_CODE_LENGTH ? code : '';
};
const rhythmMultiMakeId = (head = 'p') => `${head}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
const rhythmMultiText = (value, max) => String(value == null ? '' : value).replace(/[\u0000-\u001f]/g, '').slice(0, max);
const rhythmMultiColorId = c => rhythmMultiText(c, 24).replace(/[^A-Za-z0-9_#:@.-]/g, '');
const rhythmMultiInt = (value, max) => {
  const n = Math.floor(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};
const rhythmMultiSortMembers = members => members.slice().sort((a, b) => (a.cpu ? 1 : 0) - (b.cpu ? 1 : 0) || a.joinedAt - b.joinedAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const rhythmMultiPenaltyLeftMs = async () => {
  try {
    const saved = await storeGet(RHYTHM_MULTI_PENALTY_KEY, null);
    const until = saved && typeof saved === 'object' ? Number(saved.until) : 0;
    return Number.isFinite(until) ? Math.max(0, Math.min(RHYTHM_MULTI_PENALTY_MS, until - Date.now())) : 0;
  } catch (_) {
    return 0;
  }
};
const rhythmMultiPenaltyMark = async () => {
  try {
    await storeSet(RHYTHM_MULTI_PENALTY_KEY, {
      until: Date.now() + RHYTHM_MULTI_PENALTY_MS
    });
  } catch (_) {}
};
const rhythmMultiTeamResult = (members, round, participants, closed = false) => {
  const ids = Array.isArray(participants) && participants.length ? participants : members.map(m => m.id);
  const rows = ids.map(id => {
    const m = members.find(x => x.id === id) || {
      id,
      name: '(抜けた人)',
      icon: '',
      frame: '',
      gone: true
    };
    return {
      m,
      res: m.res && m.res.startId === round ? m.res : null
    };
  });
  const waiting = !closed && rows.some(r => !r.res && !r.m.gone);
  const scores = rows.map(r => r.res && !r.res.quit ? r.res.score : 0);
  const average = scores.length ? Math.floor(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  let mvpId = null;
  let best = 0;
  rows.forEach(r => {
    if (r.res && !r.res.quit && r.res.score > best) {
      best = r.res.score;
      mvpId = r.m.id;
    }
  });
  return {
    rows,
    waiting,
    average,
    mvpId,
    rank: scores.length ? rhythmRankForScore(average) : null
  };
};
const rhythmMultiJoinCue = (memo, code, ids, selfId) => {
  if (!memo || !code) return false;
  const list = (Array.isArray(ids) ? ids : []).filter(id => id && id !== selfId);
  if (memo.code !== code) {
    memo.code = code;
    memo.seen = new Set(list);
    return false;
  }
  let fresh = false;
  list.forEach(id => {
    if (!memo.seen.has(id)) {
      memo.seen.add(id);
      fresh = true;
    }
  });
  return fresh;
};
const rhythmMultiMvpCueRound = (memo, round, shown, waiting, mvpId) => {
  if (!memo || !round || !shown || waiting || !mvpId || memo.round === round) return '';
  memo.round = round;
  return round;
};
const rhythmMultiCleanRoom = raw => {
  if (!raw || typeof raw !== 'object' || !RHYTHM_MULTI_PHASES.includes(raw.ph)) return null;
  return {
    phase: raw.ph,
    round: rhythmMultiText(raw.rd, 40),
    songId: rhythmMultiText(raw.sg, 60),
    left: rhythmMultiInt(raw.lf, 600),
    hasDeadline: raw.dl === 1,
    selectSec: rhythmMultiNormalizeSelectSec(raw.ss),
    participants: Array.isArray(raw.pt) ? raw.pt.slice(0, RHYTHM_MULTI_ROOM_MAX).map(id => rhythmMultiText(id, 40)).filter(Boolean) : []
  };
};
const rhythmMultiCleanMessage = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const id = rhythmMultiText(raw.id, 40);
  if (!id) return null;
  const out = {
    t: raw.t,
    id
  };
  if (raw.t === 'hb') {
    out.name = rhythmMultiText(raw.name, 12) || '名無しのブリーダー';
    out.level = rhythmMultiInt(raw.level, 9999);
    out.joinedAt = rhythmMultiInt(raw.joinedAt, 9e15);
    out.icon = rhythmMultiText(raw.icon, 60);
    out.frame = rhythmMultiText(raw.frame, 40);
    out.bid = rhythmMultiText(raw.bid, 64).replace(/[^A-Za-z0-9_-]/g, '');
    out.pick = rhythmMultiText(raw.pick, 60);
    out.pickRound = rhythmMultiText(raw.pickRound, 40);
    out.readyRound = rhythmMultiText(raw.readyRound, 40);
    out.diff = rhythmMultiText(raw.diff, 20);
    out.playing = raw.playing === true;
    out.open = raw.open === true;
    out.mode = RHYTHM_MULTI_MODES.includes(raw.mode) ? raw.mode : 'private';
    if (raw.res && typeof raw.res === 'object') out.res = rhythmMultiCleanResult(raw.res);
    if (raw.room) out.room = rhythmMultiCleanRoom(raw.room);
    out.cpu = raw.cpu === 1 || raw.cpu === true;
    if (out.cpu) {
      out.owner = rhythmMultiText(raw.owner, 40);
      out.mb = rhythmMultiText(raw.mb, 40).replace(/[^A-Za-z0-9_-]/g, '');
      out.mc = Array.isArray(raw.mc) ? raw.mc.slice(0, 8).map(rhythmMultiColorId) : [];
      out.pw = rhythmMultiText(raw.pw, 12).replace(/[^a-z]/g, '');
      out.as = rhythmMultiText(raw.as, 20).replace(/[^a-z]/g, '');
    }
    return out;
  }
  if (raw.t === 'draw' || raw.t === 'start') {
    out.round = rhythmMultiText(raw.round, 40);
    out.songId = rhythmMultiText(raw.songId, 60);
    out.participants = Array.isArray(raw.participants) ? raw.participants.slice(0, RHYTHM_MULTI_ROOM_MAX).map(x => rhythmMultiText(x, 40)).filter(Boolean) : [];
    if (raw.t === 'draw') out.wb = rhythmMultiText(raw.wb, 40);
    return out.round && out.songId ? out : null;
  }
  if (raw.t === 'res') {
    out.res = rhythmMultiCleanResult(raw.res);
    return out.res ? out : null;
  }
  if (raw.t === 'chat') {
    out.name = rhythmMultiText(raw.name, 12) || '名無しのブリーダー';
    out.text = rhythmMultiText(raw.text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
    out.cid = rhythmMultiText(raw.cid, 40);
    const sf = typeof multiStampCleanFace === 'function' ? multiStampCleanFace(raw.sf) : null;
    const sw = typeof multiStampCleanWord === 'function' ? multiStampCleanWord(raw.sw) : null;
    if (sf && sw) {
      out.sf = sf;
      out.sw = sw;
    }
    if (out.sw === 'x' && typeof multiStampCleanText === 'function') out.text = multiStampCleanText(out.text);
    return out.text && out.cid ? out : null;
  }
  if (raw.t === 'bye') return out;
  return null;
};
const rhythmMultiCleanWatchChat = raw => {
  if (!raw || typeof raw !== 'object' || raw.t !== 'wc') return null;
  const m = rhythmMultiCleanMessage({
    ...raw,
    t: 'chat'
  });
  if (!m) return null;
  const id = m.id.replace(/[^A-Za-z0-9_-]/g, '');
  return id ? {
    ...m,
    t: 'wc',
    id
  } : null;
};
const rhythmMultiCleanResult = raw => {
  if (!raw || typeof raw !== 'object') return null;
  const startId = rhythmMultiText(raw.startId, 40);
  if (!startId) return null;
  return {
    startId,
    score: rhythmMultiInt(raw.score, 1e12),
    maxCombo: rhythmMultiInt(raw.maxCombo, 100000),
    cleared: raw.cleared !== false,
    quit: raw.quit === true,
    diffId: rhythmMultiText(raw.diffId, 20),
    fc: rhythmMultiInt(raw.fc, 3),
    j: Array.isArray(raw.j) ? RHYTHM_MULTI_JUDGMENT_IDS.map((_, k) => rhythmMultiInt(raw.j[k], 100000)) : null,
    fs: rhythmMultiInt(raw.fs, 100000),
    sl: rhythmMultiInt(raw.sl, 100000)
  };
};
const rhythmMultiCleanRoomNotice = raw => {
  if (!raw || typeof raw !== 'object' || raw.t !== 'room') return null;
  const code = rhythmMultiNormalizeCode(raw.code);
  const n = rhythmMultiInt(raw.n, RHYTHM_MULTI_ROOM_MAX);
  if (!(code && n >= 1 && n < RHYTHM_MULTI_ROOM_MAX)) return null;
  return {
    code,
    n,
    hn: rhythmMultiText(raw.hn, 12),
    hi: rhythmMultiText(raw.hi, 60),
    hr: rhythmMultiInt(raw.hr, 9999),
    ph: raw.ph === 'select' ? 'select' : raw.ph === 'matching' ? 'matching' : '',
    hb: rhythmMultiText(raw.hb, 64).replace(/[^A-Za-z0-9_-]/g, '')
  };
};
const rhythmMultiRoomList = (rooms, now = Date.now(), freshMs = 8000, exceptCode = '') => Object.entries(rooms || {}).filter(([code, info]) => code !== exceptCode && info && now - info.seen <= freshMs).map(([code, info]) => ({
  code,
  n: info.n,
  hn: info.hn || '',
  hi: info.hi || '',
  hr: info.hr || 0,
  ph: info.ph || '',
  hb: info.hb || ''
})).sort((a, b) => b.n - a.n || (a.code < b.code ? -1 : 1));
const rhythmMultiBestRoom = (rooms, exceptCode) => {
  const now = Date.now();
  const list = Object.entries(rooms).filter(([code, info]) => code !== exceptCode && now - info.seen <= RHYTHM_MULTI_LOBBY_FRESH_MS).map(([code, info]) => ({
    code,
    n: info.n
  }));
  list.sort((a, b) => b.n - a.n || (a.code < b.code ? -1 : 1));
  return list.length ? list[0].code : null;
};
const rhythmMultiOpenSocket = ({
  topic,
  onOpen,
  onMessage,
  onClose
}) => {
  let ws = null;
  let beatTimer = null;
  let ref = 0;
  let closed = false;
  const nextRef = () => String(++ref);
  const send = (event, payload, topicName) => {
    if (!ws || ws.readyState !== 1) return false;
    try {
      ws.send(JSON.stringify({
        topic: topicName || topic,
        event,
        payload,
        ref: nextRef(),
        join_ref: '1'
      }));
      return true;
    } catch (_) {
      return false;
    }
  };
  try {
    ws = new WebSocket(`${SUPABASE_URL.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(SUPABASE_KEY)}&vsn=1.0.0`);
  } catch (_) {
    setTimeout(() => {
      if (!closed) onClose();
    }, 0);
    return {
      send: () => false,
      close: () => {
        closed = true;
      }
    };
  }
  ws.onopen = () => {
    try {
      ws.send(JSON.stringify({
        topic,
        event: 'phx_join',
        payload: {
          config: {
            broadcast: {
              self: true,
              ack: false
            },
            presence: {
              key: ''
            },
            private: false
          }
        },
        ref: '1',
        join_ref: '1'
      }));
    } catch (_) {}
    beatTimer = setInterval(() => send('heartbeat', {}, 'phoenix'), 25000);
  };
  ws.onmessage = event => {
    let msg = null;
    try {
      msg = JSON.parse(event.data);
    } catch (_) {
      return;
    }
    if (!msg || msg.topic !== topic) return;
    if (msg.event === 'phx_reply' && msg.ref === '1') {
      if (msg.payload && msg.payload.status === 'ok') onOpen();else onClose();
    } else if (msg.event === 'broadcast' && msg.payload && msg.payload.event === 'msg') {
      onMessage(msg.payload.payload);
    } else if (msg.event === 'phx_close' || msg.event === 'phx_error') {
      onClose();
    }
  };
  ws.onclose = () => {
    if (beatTimer) clearInterval(beatTimer);
    beatTimer = null;
    if (!closed) onClose();
  };
  ws.onerror = () => {};
  return {
    send: payload => send('broadcast', {
      type: 'broadcast',
      event: 'msg',
      payload
    }),
    close: () => {
      closed = true;
      if (beatTimer) clearInterval(beatTimer);
      beatTimer = null;
      try {
        ws.close();
      } catch (_) {}
    }
  };
};
const rhythmMultiMissRate = res => {
  const j = res && Array.isArray(res.j) ? res.j : null;
  if (!j || j.length < RHYTHM_MULTI_JUDGMENT_IDS.length) return 0;
  const total = j.reduce((sum, n) => sum + (Number(n) || 0), 0);
  return total > 0 ? (Number(j[RHYTHM_MULTI_JUDGMENT_IDS.length - 1]) || 0) / total : 0;
};
const RHYTHM_MULTI = (() => {
  const listeners = new Set();
  const startListeners = new Set();
  let s = null;
  let socket = null;
  let lobby = null;
  let hbTimer = null;
  let sweepTimer = null;
  let reconnectTimer = null;
  let catalog = [];
  let durations = {};
  let cpuBrain = null;
  let selectSecPref = RHYTHM_MULTI_SELECT_SEC_DEFAULT;
  let selectSecLoaded = false;
  const loadSelectSecPref = () => {
    if (selectSecLoaded) return;
    selectSecLoaded = true;
    Promise.resolve().then(() => storeGet(RHYTHM_MULTI_SELECT_SEC_KEY, null)).then(saved => {
      selectSecPref = rhythmMultiNormalizeSelectSec(saved);
      if (s && !s.selectSecTouched && s.room.phase === 'matching') {
        s.room = {
          ...s.room,
          selectSec: selectSecPref
        };
        emit();
      }
    }).catch(() => {});
  };
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('pagehide', () => {
      if (s && socket) {
        socket.send({
          t: 'bye',
          id: s.selfId
        });
        s.cpus.forEach(c => socket.send({
          t: 'bye',
          id: c.id
        }));
      }
    });
  }
  const emit = () => {
    listeners.forEach(fn => {
      try {
        fn();
      } catch (_) {}
    });
  };
  const alive = () => s ? Object.values(s.members).filter(m => Date.now() - m.seen <= RHYTHM_MULTI_ALIVE_MS || m.id === s.selfId || s.cpus.some(c => c.id === m.id) || m.playing && s.room.phase === 'playing' && Date.now() < s.playUntil) : [];
  const ordered = () => rhythmMultiSortMembers(alive()).slice(0, RHYTHM_MULTI_ROOM_MAX);
  const selfMember = () => s ? s.members[s.selfId] : null;
  const isHostNow = () => {
    const o = ordered();
    return !!s && o.length > 0 && o[0].id === s.selfId;
  };
  let liveTimer = null;
  const liveListeners = new Set();
  const liveEmit = () => {
    liveListeners.forEach(fn => {
      try {
        fn();
      } catch (_) {}
    });
  };
  const liveStop = () => {
    if (liveTimer) clearInterval(liveTimer);
    liveTimer = null;
  };
  const liveSend = () => {
    const me = selfMember();
    if (!s || !me || !me.playing || !s.live) {
      liveStop();
      return;
    }
    const watch = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
    const h = watch && watch.hud ? watch.hud.get() : null;
    if (!h) return;
    const sc = rhythmMultiInt(h.score, RHYTHM_MULTI_LIVE_SCORE_MAX);
    const cb = rhythmMultiInt(h.combo, RHYTHM_MULTI_LIVE_COMBO_MAX);
    const mine = s.live.rows[s.selfId];
    if (mine && mine.s === sc && mine.c === cb) return;
    s.live.rows[s.selfId] = {
      s: sc,
      c: cb
    };
    if (socket) socket.send({
      t: 'pg',
      id: s.selfId,
      r: s.live.round,
      s: sc,
      c: cb
    });
    liveEmit();
  };
  const liveReceive = raw => {
    if (!s || !s.live || s.live.done || raw.r !== s.live.round) return;
    const id = rhythmMultiText(raw.id, 40);
    if (!id || id === s.selfId || !s.live.ids.includes(id)) return;
    const sc = rhythmMultiInt(raw.s, RHYTHM_MULTI_LIVE_SCORE_MAX);
    const cb = rhythmMultiInt(raw.c, RHYTHM_MULTI_LIVE_COMBO_MAX);
    const prev = s.live.rows[id];
    if (prev && prev.s === sc && prev.c === cb) return;
    s.live.rows[id] = {
      s: sc,
      c: cb
    };
    liveEmit();
  };
  let watchTimer = null;
  let watchAdTimer = null;
  let watchAdSocket = null;
  let watchFeed = null;
  let watchAllow = true;
  let watchAllowLoaded = false;
  let watchAllowPromise = null;
  const loadWatchAllow = () => {
    if (watchAllowLoaded) return watchAllowPromise;
    watchAllowLoaded = true;
    watchAllowPromise = Promise.resolve().then(() => storeGet(RHYTHM_WATCH_KEY, null)).then(saved => {
      watchAllow = !(saved && typeof saved === 'object' && saved.allow === false);
      return watchAllow;
    }).catch(() => watchAllow);
    return watchAllowPromise;
  };
  const watchersNow = () => {
    if (!s || !s.watchers) return [];
    const now = Date.now();
    return Object.keys(s.watchers).filter(id => s.watchers[id].until > now);
  };
  let watchLite = false;
  let watchLowCount = 0;
  let watchFrames = -1;
  let watchFramesAt = 0;
  const watchJdOff = () => {
    if (typeof RHYTHM_PLAY_WATCH !== 'undefined') {
      RHYTHM_PLAY_WATCH.jd = null;
      RHYTHM_PLAY_WATCH.jx = null;
    }
  };
  const watchStop = () => {
    if (watchTimer) clearInterval(watchTimer);
    watchTimer = null;
    watchJdOff();
    watchLite = false;
    watchLowCount = 0;
    watchFrames = -1;
  };
  const watchAdStop = () => {
    if (watchAdTimer) {
      clearTimeout(watchAdTimer);
      clearInterval(watchAdTimer);
    }
    watchAdTimer = null;
    if (watchAdSocket) {
      try {
        watchAdSocket.close();
      } catch (_) {}
    }
    watchAdSocket = null;
  };
  const watchSend = (fin = false) => {
    if (!s || !s.live || s.live.done || !socket) {
      watchStop();
      return;
    }
    const now = Date.now();
    if (!watchersNow().some(id => s.watchers[id].f === s.selfId)) {
      watchStop();
      return;
    }
    const watch = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
    const h = watch && watch.hud ? watch.hud.get() : null;
    if (!h) return;
    const msg = {
      t: 'pg',
      id: s.selfId,
      r: s.live.round,
      s: rhythmMultiInt(h.score, RHYTHM_MULTI_LIVE_SCORE_MAX),
      c: rhythmMultiInt(h.combo, RHYTHM_MULTI_LIVE_COMBO_MAX),
      p: rhythmMultiInt(watch.timeMs, 36e5),
      l: rhythmMultiInt(h.life, 100000),
      at: now
    };
    if (h.counts) msg.k = RHYTHM_MULTI_JUDGMENT_IDS.map(id => rhythmMultiInt(h.counts[id], 100000));
    if (watch && typeof watch.frames === 'number') {
      if (watchFrames >= 0 && now > watchFramesAt) {
        const moved = watch.frames - watchFrames;
        const fps = moved * 1000 / (now - watchFramesAt);
        if (moved > 0) watchLowCount = fps < 40 ? watchLowCount + 1 : 0;
        if (watchLowCount >= 2) watchLite = true;
      }
      watchFrames = watch.frames;
      watchFramesAt = now;
    }
    if (!watchLite && watch && watch.jd === null) {
      watch.jd = [];
      watch.jx = [];
    }
    if (watchLite) {
      watchJdOff();
      msg.lt = 1;
    } else if (watch && Array.isArray(watch.jd)) {
      const jd = watch.jd;
      if (jd.length > 240) jd.splice(0, jd.length - 240);
      if (jd.length) msg.j = jd.splice(0, jd.length);
      const jx = Array.isArray(watch.jx) ? watch.jx : null;
      if (jx && jx.length) {
        if (jx.length > 240) jx.splice(0, jx.length - 240);
        msg.jx = jx.splice(0, jx.length);
      }
    }
    if (fin === true) msg.fin = 1;
    socket.send(msg);
  };
  const watchSync = () => {
    const focused = !!s && !!s.live && !s.live.done && watchersNow().some(id => s.watchers[id].f === s.selfId);
    if (focused && !watchTimer) {
      watchLite = false;
      watchLowCount = 0;
      watchFrames = -1;
      if (typeof RHYTHM_PLAY_WATCH !== 'undefined') {
        RHYTHM_PLAY_WATCH.jd = [];
        RHYTHM_PLAY_WATCH.jx = [];
      }
      watchTimer = setInterval(watchSend, RHYTHM_WATCH_LIVE_MS);
      watchSend();
    } else if (!focused && watchTimer) watchStop();
  };
  const watchHear = raw => {
    if (!s || !socket || !s.live || s.live.done) return;
    const id = rhythmMultiText(raw.id, 40).replace(/[^A-Za-z0-9_-]/g, '');
    if (!id || id === s.selfId) return;
    if (!watchAllow && !s.members[id]) return;
    const now = Date.now();
    Object.keys(s.watchers).forEach(wid => {
      if (s.watchers[wid].until <= now) delete s.watchers[wid];
    });
    let w = s.watchers[id];
    if (!w) {
      if (watchersNow().length >= RHYTHM_WATCH_MAX) {
        if (s.live && !s.live.done) socket.send({
          t: 'wi',
          id: s.selfId,
          to: id,
          full: 1
        });
        return;
      }
      w = {
        first: now,
        until: 0,
        f: '',
        repliedAt: 0
      };
      s.watchers[id] = w;
    }
    w.until = now + RHYTHM_WATCH_TTL_MS;
    w.f = rhythmMultiText(raw.f, 40);
    if (s.live && !s.live.done && now - w.repliedAt >= 4000) {
      w.repliedAt = now;
      const sendPt = w.ptRound !== s.live.round;
      w.ptRound = s.live.round;
      const watchGlobal = typeof RHYTHM_PLAY_WATCH !== 'undefined' ? RHYTHM_PLAY_WATCH : null;
      const nowHud = watchGlobal && watchGlobal.hud ? watchGlobal.hud.get() : null;
      socket.send({
        t: 'wi',
        id: s.selfId,
        to: id,
        r: s.live.round,
        sg: s.room.songId,
        ...(nowHud ? {
          sc: rhythmMultiInt(nowHud.score, RHYTHM_MULTI_LIVE_SCORE_MAX),
          cb: rhythmMultiInt(nowHud.combo, RHYTHM_MULTI_LIVE_COMBO_MAX)
        } : {}),
        ...(sendPt ? {
          pt: s.live.ids.slice(0, RHYTHM_MULTI_ROOM_MAX).map(pid => {
            const m = s.members[pid] || {};
            return {
              i: pid,
              n: rhythmMultiText(m.name, 12),
              a: rhythmMultiText(m.icon, 60),
              f: rhythmMultiText(m.frame, 40),
              d: rhythmMultiText(m.diff, 20)
            };
          })
        } : {})
      });
    }
    watchSync();
  };
  const watchChatAdd = msg => {
    if (!s || s.chat.some(c => c.cid === msg.cid)) return false;
    s.chat.push({
      cid: msg.cid,
      id: msg.id,
      name: msg.name,
      text: msg.text,
      at: Date.now(),
      w: 1,
      ...(msg.sf ? {
        sf: msg.sf,
        sw: msg.sw
      } : {})
    });
    if (s.chat.length > RHYTHM_MULTI_CHAT_KEEP) s.chat.splice(0, s.chat.length - RHYTHM_MULTI_CHAT_KEEP);
    return true;
  };
  const watchChatHear = raw => {
    if (!s) return;
    const msg = rhythmMultiCleanWatchChat(raw);
    if (!msg || s.members[msg.id] || msg.id === s.selfId) return;
    if (msg.sf && !MULTI_STAMP.accept(msg.id)) return;
    const me = selfMember();
    if (me && me.playing) {
      const hold = s.watchChatHold || (s.watchChatHold = []);
      if (!hold.some(c => c.cid === msg.cid)) hold.push(msg);
      if (hold.length > RHYTHM_WATCH_CHAT_HOLD_MAX) hold.shift();
      return;
    }
    if (watchChatAdd(msg)) emit();
  };
  const watchAdStart = () => {
    watchAdStop();
    if (!s || !s.live || s.mode !== 'free' || !watchAllow) return;
    const first = s.live.ids.slice().sort()[0];
    if (first !== s.selfId) return;
    const code = s.code;
    watchAdTimer = setTimeout(() => {
      watchAdTimer = null;
      if (!s || s.code !== code || !s.live || s.live.done) return;
      const send = () => {
        const me = selfMember();
        if (!s || !me || !s.live || s.live.done || !watchAdSocket) {
          watchAdStop();
          return;
        }
        watchAdSocket.send({
          t: 'wroom',
          code: s.code,
          n: s.live.ids.length,
          hn: me.name,
          hi: me.icon,
          hr: me.level,
          hb: me.bid || undefined,
          sg: s.room.songId
        });
      };
      watchAdSocket = rhythmMultiOpenSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + 'free',
        onOpen: () => {
          send();
          watchAdTimer = setInterval(send, RHYTHM_WATCH_AD_MS);
        },
        onMessage: () => {},
        onClose: () => {}
      });
    }, 4000);
  };
  const roomPayload = () => {
    const r = s.room;
    return {
      ph: r.phase,
      rd: r.round,
      sg: r.songId,
      lf: r.deadline ? Math.max(0, Math.ceil((r.deadline - Date.now()) / 1000)) : 0,
      dl: r.deadline ? 1 : 0,
      ss: rhythmMultiNormalizeSelectSec(r.selectSec),
      pt: r.participants
    };
  };
  const sendHb = (force = false) => {
    const me = selfMember();
    if (!s || !socket || !me) return;
    if (me.playing && !force) return;
    socket.send({
      t: 'hb',
      id: s.selfId,
      name: me.name,
      level: me.level,
      joinedAt: me.joinedAt,
      icon: me.icon,
      frame: me.frame,
      bid: me.bid || undefined,
      pick: me.pick,
      pickRound: me.pickRound,
      readyRound: me.readyRound,
      diff: me.diff,
      playing: me.playing,
      open: me.open,
      mode: s.mode,
      res: me.res || undefined,
      room: isHostNow() ? roomPayload() : undefined
    });
    sendCpuHb();
  };
  const myCpu = id => s && s.cpus.some(c => c.id === id) ? s.members[id] : null;
  const sendCpuHb = () => {
    if (s) s.cpus.forEach(x => sendOneCpuHb(x.id));
  };
  const sendOneCpuHb = cpuId => {
    const c = myCpu(cpuId);
    if (!c || !socket) return;
    socket.send({
      t: 'hb',
      id: c.id,
      name: c.name,
      level: c.level,
      joinedAt: c.joinedAt,
      icon: '',
      frame: '',
      pick: c.pick,
      pickRound: c.pickRound,
      readyRound: c.readyRound,
      diff: c.diff,
      playing: c.playing,
      open: false,
      mode: s.mode,
      res: c.res || undefined,
      cpu: 1,
      owner: s.selfId,
      mb: c.mb,
      mc: c.mc,
      pw: c.pickWhy || '',
      as: c.as || undefined
    });
  };
  const reportCpuResult = round => {
    if (s) s.cpus.slice().forEach(x => reportOneCpuResult(round, x));
  };
  const reportOneCpuResult = (round, x) => {
    const c = myCpu(x.id);
    if (!c || !round || !c.playing || c.res && c.res.startId === round) return;
    let result = null;
    const humans = Math.max(1, ordered().filter(m => !m.cpu).length);
    try {
      result = cpuBrain && cpuBrain.play ? cpuBrain.play({
        songId: s.room.songId,
        diffId: c.diff,
        masuId: x.masuId,
        round,
        humans
      }) : null;
    } catch (_) {
      result = null;
    }
    c.res = rhythmMultiCleanResult({
      startId: round,
      score: result && result.score,
      maxCombo: result && result.maxCombo,
      cleared: true,
      quit: false,
      diffId: c.diff,
      fc: result ? result.allMarvelous ? 3 : result.allExcellent ? 2 : result.fullCombo ? 1 : 0 : 0,
      j: result && result.judgments ? RHYTHM_MULTI_JUDGMENT_IDS.map(id => result.judgments[id]) : null,
      fs: result && result.fast,
      sl: result && result.slow
    });
    c.playing = false;
    if (socket) socket.send({
      t: 'res',
      id: c.id,
      res: c.res
    });
  };
  const stopTimers = () => {
    if (hbTimer) clearInterval(hbTimer);
    liveStop();
    watchStop();
    watchAdStop();
    if (sweepTimer) clearInterval(sweepTimer);
    if (reconnectTimer) clearTimeout(reconnectTimer);
    hbTimer = sweepTimer = reconnectTimer = null;
  };
  const closeLobby = () => {
    if (lobby) {
      try {
        lobby.socket.close();
      } catch (_) {}
      lobby = null;
    }
  };
  const setRoom = next => {
    s.room = {
      ...s.room,
      ...next
    };
    sendHb();
    emit();
  };
  const humanCount = () => ordered().filter(m => !m.cpu).length;
  const selectLimitMs = () => s && s.room.selectSec > 0 ? s.room.selectSec * 1000 : 0;
  const toSelect = () => setRoom({
    phase: 'select',
    round: rhythmMultiMakeId('r'),
    songId: '',
    wishBy: '',
    deadline: humanCount() <= 1 || !selectLimitMs() ? 0 : Date.now() + selectLimitMs(),
    participants: []
  });
  const doDraw = members => {
    const r = s.room;
    const pickOf = list => list.filter(m => m.pickRound === r.round && m.pick && m.pick !== RHYTHM_MULTI_OMAKASE && catalog.includes(m.pick)).map(m => m.pick);
    const picks = pickOf(members.filter(m => !m.cpu));
    const wishes = picks.length ? [] : members.filter(m => m.cpu && m.pickRound === r.round && m.pick && m.pick !== RHYTHM_MULTI_OMAKASE && catalog.includes(m.pick));
    const wish = wishes.length ? wishes[Math.floor(Math.random() * wishes.length)] : null;
    const pool = picks.length ? picks : catalog;
    if (!wish && !pool.length) return;
    const songId = wish ? wish.pick : pool[Math.floor(Math.random() * pool.length)];
    const wishBy = wish ? wish.id : '';
    if (socket) socket.send({
      t: 'draw',
      id: s.selfId,
      round: r.round,
      songId,
      wb: wishBy || undefined
    });
    setRoom({
      phase: 'ready',
      songId,
      wishBy,
      deadline: Date.now() + RHYTHM_MULTI_SHUFFLE_MS + RHYTHM_MULTI_READY_MS
    });
  };
  const doStart = (members, everyone = false) => {
    const r = s.room;
    const participants = members.filter(m => everyone || m.readyRound === r.round).map(m => m.id);
    if (!participants.length) {
      toSelect();
      return;
    }
    if (socket) socket.send({
      t: 'start',
      id: s.selfId,
      round: r.round,
      songId: r.songId,
      participants
    });
    const songMs = Number(durations[r.songId]) > 0 ? Number(durations[r.songId]) : 240000;
    setRoom({
      phase: 'playing',
      participants,
      deadline: Date.now() + songMs + RHYTHM_MULTI_PLAY_GRACE_MS
    });
  };
  const hostTick = () => {
    if (!s || !isHostNow() || s.status !== 'open') return;
    const members = ordered();
    const r = s.room;
    const now = Date.now();
    if (r.phase === 'matching') {
      if (members.length >= RHYTHM_MULTI_ROOM_MAX) toSelect();else if (s.mode !== 'private' && members.length >= 2 && now - s.lastMemberChange >= RHYTHM_MULTI_PUBLIC_MATCH_WAIT_MS) toSelect();
    } else if (r.phase === 'select') {
      if (members.length < 2) {
        setRoom({
          phase: 'matching',
          deadline: 0
        });
        return;
      }
      const allPicked = members.every(m => m.pickRound === r.round && m.pick);
      if (humanCount() <= 1 || !selectLimitMs()) {
        if (r.deadline) {
          setRoom({
            deadline: 0
          });
          return;
        }
        if (allPicked) doDraw(members);
        return;
      }
      if (!r.deadline) {
        setRoom({
          deadline: now + selectLimitMs()
        });
        return;
      }
      if (allPicked || now >= r.deadline + RHYTHM_MULTI_READY_GRACE_MS) doDraw(members);
    } else if (r.phase === 'ready') {
      const allReady = members.every(m => m.readyRound === r.round);
      if (allReady || now >= r.deadline + RHYTHM_MULTI_READY_GRACE_MS) doStart(members);
    } else if (r.phase === 'playing') {
      const aliveIds = members.map(m => m.id);
      const done = r.participants.every(id => !aliveIds.includes(id) || s.members[id] && s.members[id].res && s.members[id].res.startId === r.round);
      if (done || r.deadline && now >= r.deadline) setRoom({
        phase: 'result',
        deadline: now + RHYTHM_MULTI_RESULT_MS
      });
    } else if (r.phase === 'result') {
      if (now >= r.deadline) toSelect();
    }
  };
  const selfTick = () => {
    const me = selfMember();
    if (!s || !me) return;
    const r = s.room;
    if (!r.deadline || Date.now() < r.deadline) return;
    if (r.phase === 'select' && me.pickRound !== r.round) {
      me.pick = RHYTHM_MULTI_OMAKASE;
      me.pickRound = r.round;
      sendHb();
    }
    if (r.phase === 'ready' && me.readyRound !== r.round) {
      me.readyRound = r.round;
      sendHb();
    }
  };
  const cpuSay = (x, kind, vars = {}, opts = {}) => {
    if (!s || !x || !cpuBrain || typeof cpuBrain.talk !== 'function') return;
    const room = s;
    const run = () => {
      if (s !== room || !socket) return;
      const c = myCpu(x.id);
      if (!c) return;
      const now = Date.now();
      if (!opts.now && !opts.skipGap && now - (room.talk.at[x.id] || 0) < RHYTHM_MULTI_CPU_TALK_GAP_MS) return;
      let text = '';
      try {
        text = cpuBrain.talk({
          masuId: x.masuId,
          baseId: c.mb || null,
          kind,
          me: c.name,
          ...vars
        });
      } catch (_) {
        text = '';
      }
      text = rhythmMultiText(text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
      if (!text) return;
      room.talk.at[x.id] = now;
      socket.send({
        t: 'chat',
        id: c.id,
        name: c.name,
        text,
        cid: `c${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`
      });
    };
    if (opts.now) {
      run();
      return;
    }
    const index = Math.max(0, s.cpus.findIndex(c => c.id === x.id));
    setTimeout(run, 600 + Math.floor(Math.random() * 1800) + index * 900 + (opts.extraDelay || 0));
  };
  const cpuPickOne = () => s && s.cpus.length ? s.cpus[Math.floor(Math.random() * s.cpus.length)] : null;
  const cpuNameOf = x => x && s.members[x.id] ? s.members[x.id].name : '';
  const cpuReplyTo = msg => {
    if (!s || !s.cpus.length || !msg || s.members[msg.id] && s.members[msg.id].cpu || s.cpus.some(c => c.id === msg.id)) return;
    const sentAt = parseInt(String(msg.cid || '').slice(1, 9), 36);
    if (Number.isFinite(sentAt) && Date.now() - sentAt > RHYTHM_MULTI_CPU_REPLY_FRESH_MS) return;
    const now = Date.now();
    const aw = s.talk.awaiting && s.talk.awaiting.from === msg.id && now < s.talk.awaiting.until ? s.talk.awaiting : null;
    let parsed = null;
    try {
      parsed = cpuBrain && typeof cpuBrain.understand === 'function' ? cpuBrain.understand({
        text: msg.text,
        names: s.cpus.map(cpuNameOf),
        awaiting: aw ? aw.kind : ''
      }) : null;
    } catch (_) {
      parsed = null;
    }
    if (!parsed) {
      const k = typeof rhythmBuddyTalkReplyKind === 'function' ? rhythmBuddyTalkReplyKind(msg.text) : '';
      parsed = k ? {
        kind: k,
        mentioned: [],
        all: false,
        ask: '',
        awaits: '',
        answered: false,
        isQuestion: false,
        songId: ''
      } : null;
    }
    if (!parsed || !parsed.kind || now - s.talk.replyAt < RHYTHM_MULTI_CPU_TALK_GAP_MS) return;
    const direct = parsed.mentioned.length > 0 || parsed.all || parsed.isQuestion || parsed.answered || parsed.kind === 'replyCall';
    if (!direct && Math.random() > 0.6) return;
    let responders;
    if (parsed.answered && aw) responders = s.cpus.filter(c => c.id === aw.cpuId);else if (parsed.mentioned.length) responders = parsed.mentioned.map(i => s.cpus[i]).filter(Boolean);else if (parsed.all) responders = s.cpus.slice(0, 3);else {
      const one = cpuPickOne();
      responders = one ? [one] : [];
    }
    if (!responders.length) return;
    s.talk.replyAt = now;
    const mateOf = x => cpuNameOf(s.cpus.find(c => c.id !== x.id));
    const topics = (s.talk.topics || (s.talk.topics = [])).filter(t => now - t.at < 10 * 60 * 1000);
    let kind = parsed.kind;
    let topicVars = {};
    if (kind === 'recallAsk') {
      const prev = topics[0];
      kind = prev ? 'recall' : 'recallNone';
      topicVars = prev ? {
        topicKind: prev.kind,
        topicSongId: prev.songId || ''
      } : {};
    } else if (parsed.songId && kind === 'songTalk') topics.unshift({
      kind: 'songTalk',
      songId: parsed.songId,
      at: now
    });else if (typeof RHYTHM_BUDDY_CONVO_TOPIC !== 'undefined' && RHYTHM_BUDDY_CONVO_TOPIC[kind] && !(topics[0] && topics[0].kind === kind)) topics.unshift({
      kind,
      songId: '',
      at: now
    });
    s.talk.topics = topics.slice(0, 4);
    responders.forEach((x, i) => cpuSay(x, kind, {
      who: msg.name,
      mate: mateOf(x),
      songId: parsed.songId || '',
      ...topicVars
    }, {
      extraDelay: i * 1300,
      skipGap: direct
    }));
    if (aw && parsed.answered) s.talk.awaiting = null;
    const first = responders[0];
    if (parsed.extra) cpuSay(first, parsed.extra, {
      who: msg.name,
      mate: mateOf(first),
      songId: parsed.songId || ''
    }, {
      extraDelay: 2200,
      skipGap: true
    });
    const askRate = cpuBrain && typeof cpuBrain.style === 'function' ? cpuBrain.style(first.masuId).ask : 0.6;
    if (!parsed.extra && parsed.ask && parsed.awaits && Math.random() < askRate) {
      cpuSay(first, parsed.ask, {
        who: msg.name
      }, {
        extraDelay: 2600,
        skipGap: true
      });
      s.talk.awaiting = {
        cpuId: first.id,
        from: msg.id,
        kind: parsed.awaits,
        until: now + RHYTHM_MULTI_CPU_AWAIT_MS
      };
    } else if (responders.length === 1 && s.cpus.length > 1 && now - s.talk.banterAt > RHYTHM_MULTI_CPU_BANTER_GAP_MS && Math.random() < 0.3) {
      const other = s.cpus.find(c => c.id !== first.id);
      s.talk.banterAt = now;
      const pairKind = cpuBrain && typeof cpuBrain.pair === 'function' ? cpuBrain.pair(first.masuId, other.masuId) : 'banter';
      cpuSay(other, pairKind, {
        mate: cpuNameOf(first)
      }, {
        extraDelay: 3400,
        skipGap: true
      });
    }
  };
  const ownerName = () => {
    const me = selfMember();
    return me ? me.name : '';
  };
  const reactToHumans = r => {
    const T = s.talk;
    const humans = ordered().filter(m => !m.cpu);
    const now = Date.now();
    if (!T.seen) {
      T.seen = {};
      T.left = {};
      T.pickSeen = {};
      T.pickRound = '';
      humans.forEach(m => {
        T.seen[m.id] = m.name;
      });
      return;
    }
    humans.forEach(m => {
      if (T.seen[m.id]) {
        T.seen[m.id] = m.name;
        return;
      }
      T.seen[m.id] = m.name;
      if (T.left[m.id] && now - T.left[m.id] < 60000) return;
      if (Math.random() < 0.9) cpuSay(cpuPickOne(), 'welcome', {
        who: m.name
      }, {
        skipGap: true
      });
    });
    Object.keys(T.seen).forEach(id => {
      if (humans.some(m => m.id === id)) return;
      const name = T.seen[id];
      delete T.seen[id];
      T.left[id] = now;
      if (Math.random() < 0.9) cpuSay(cpuPickOne(), 'farewell', {
        who: name
      }, {
        skipGap: true
      });
    });
    if (r.phase === 'select') {
      if (T.pickRound !== r.round) {
        T.pickRound = r.round;
        T.pickSeen = {};
      }
      humans.forEach(m => {
        if (m.id === s.selfId || m.pickRound !== r.round || !m.pick || T.pickSeen[m.id]) return;
        T.pickSeen[m.id] = 1;
        if (Math.random() >= 0.35) return;
        if (m.pick === RHYTHM_MULTI_OMAKASE) cpuSay(cpuPickOne(), 'reactOmakase', {
          who: m.name
        }, {
          skipGap: true
        });else cpuSay(cpuPickOne(), 'reactPick', {
          who: m.name,
          songId: m.pick
        }, {
          skipGap: true
        });
      });
    }
  };
  const cpuTalkTick = () => {
    if (!s || !s.cpus.length) return;
    const r = s.room;
    if (r.phase === 'ready' && r.round && s.talk.songRound !== r.round) {
      s.talk.songRound = r.round;
      if (Math.random() < 0.9) cpuSay(cpuPickOne(), 'song', {
        songId: r.songId
      });
    }
    if (r.phase === 'matching' || r.phase === 'select' || r.phase === 'result') {
      const lastChat = s.chat.length ? s.chat[s.chat.length - 1].at || 0 : 0;
      if (Date.now() - Math.max(lastChat, s.talk.idleAt) > RHYTHM_MULTI_CPU_IDLE_QUIET_MS && Math.random() < 0.3) {
        s.talk.idleAt = Date.now();
        const humans = ordered().filter(m => !m.cpu);
        const target = humans.length ? humans[Math.floor(Math.random() * humans.length)] : null;
        const starter = cpuPickOne();
        if (target && starter && Math.random() < 0.6) {
          const w = cpuBrain && typeof cpuBrain.style === 'function' ? cpuBrain.style(starter.masuId).starter : [1, 1, 1];
          const roll = Math.random() * (w[0] + w[1] + w[2]);
          const how = roll < w[0];
          const fav = !how && roll < w[0] + w[1];
          if (how || fav) {
            cpuSay(starter, how ? 'qHow' : 'qFav', {
              who: target.name
            });
            s.talk.awaiting = {
              cpuId: starter.id,
              from: target.id,
              kind: how ? 'how' : 'fav',
              until: Date.now() + RHYTHM_MULTI_CPU_AWAIT_MS
            };
          } else cpuSay(starter, 'callOut', {
            who: target.name
          });
        } else cpuSay(starter, 'idle');
      }
    }
    if (r.phase === 'result' && r.round && s.talk.resultRound !== r.round) {
      s.talk.resultRound = r.round;
      const team = rhythmMultiTeamResult(Object.values(s.members), r.round, r.participants, true);
      s.cpus.forEach(x => {
        const row = team.rows.find(q => q.m.id === x.id);
        if (!row || !row.res || row.res.quit) return;
        const mvp = team.mvpId === x.id;
        cpuSay(x, 'result', {
          score: row.res.score,
          diffId: row.res.diffId,
          mvp,
          who: ownerName()
        });
      });
      const humanRows = team.rows.filter(q => !q.m.cpu && !q.m.gone && q.res);
      humanRows.sort((a, b) => (b.m.id === team.mvpId ? 2 : 0) + Math.random() - ((a.m.id === team.mvpId ? 2 : 0) + Math.random()));
      humanRows.slice(0, 2).forEach((q, i) => {
        cpuSay(s.cpus[i % s.cpus.length], 'reactResult', {
          who: q.m.name,
          score: q.res.score,
          diffId: q.res.diffId,
          mvp: team.mvpId === q.m.id,
          fc: q.res.fc || 0,
          quit: !!q.res.quit,
          missRate: rhythmMultiMissRate(q.res)
        }, {
          extraDelay: 1800 + i * 1500,
          skipGap: true
        });
      });
    }
    reactToHumans(r);
  };
  const dropCpuIfBumped = () => {
    if (!s || !s.cpus.length || s.room.phase === 'playing') return;
    const kept = new Set(ordered().map(m => m.id));
    s.cpus.filter(c => !kept.has(c.id)).forEach(gone => {
      cpuSay(gone, 'bump', {}, {
        now: true
      });
      delete s.members[gone.id];
      s.cpus = s.cpus.filter(c => c.id !== gone.id);
      if (socket) socket.send({
        t: 'bye',
        id: gone.id
      });
      try {
        if (cpuBrain && cpuBrain.refund) cpuBrain.refund(gone.masuId, gone.callId);
      } catch (_) {}
    });
  };
  const cpuTick = () => {
    if (s) s.cpus.forEach(x => oneCpuTick(x));
  };
  const oneCpuTick = x => {
    const c = myCpu(x.id);
    const me = selfMember();
    if (!c || !me) return;
    const r = s.room;
    let changed = false;
    if (c.diff !== me.diff) {
      c.diff = me.diff;
      changed = true;
    }
    if (r.phase === 'select' && c.pickRound !== r.round) {
      let pick = '';
      let why = '';
      try {
        const r = cpuBrain && cpuBrain.pick ? cpuBrain.pick(catalog, x.masuId) : '';
        if (r && typeof r === 'object') {
          pick = String(r.songId || '');
          why = String(r.why || '');
        } else pick = String(r || '');
      } catch (_) {
        pick = '';
        why = '';
      }
      c.pick = pick && catalog.includes(pick) ? pick : RHYTHM_MULTI_OMAKASE;
      c.pickWhy = c.pick === RHYTHM_MULTI_OMAKASE ? '' : why;
      c.pickRound = r.round;
      changed = true;
      if (c.pick !== RHYTHM_MULTI_OMAKASE && Math.random() < 0.9) cpuSay(x, 'pick', {
        songId: c.pick
      });
    }
    if (r.phase === 'ready' && c.readyRound !== r.round) {
      c.readyRound = r.round;
      changed = true;
    }
    if (changed) sendOneCpuHb(x.id);
  };
  const syncLobby = () => {
    if (!s) {
      closeLobby();
      return;
    }
    const order = ordered();
    const me = selfMember();
    const humans = order.filter(m => !m.cpu).length;
    const want = isHostNow() && !!me && me.open && humans < RHYTHM_MULTI_ROOM_MAX && (s.room.phase === 'matching' || s.room.phase === 'select') && s.status === 'open';
    if (!want) {
      closeLobby();
      return;
    }
    const kind = s.mode === 'veteran' ? 'veteran' : 'free';
    if (lobby && lobby.kind !== kind) closeLobby();
    if (!lobby) {
      const rooms = {};
      lobby = {
        kind,
        rooms,
        lastAnnounce: 0,
        socket: rhythmMultiOpenSocket({
          topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + kind,
          onOpen: () => {},
          onMessage: raw => {
            const n = rhythmMultiCleanRoomNotice(raw);
            if (n) rooms[n.code] = {
              ...n,
              seen: Date.now()
            };
          },
          onClose: () => {}
        })
      };
    }
    if (Date.now() - lobby.lastAnnounce >= RHYTHM_MULTI_LOBBY_ANNOUNCE_MS) {
      lobby.lastAnnounce = Date.now();
      lobby.socket.send({
        t: 'room',
        code: s.code,
        n: humans,
        hn: me.name,
        hi: me.icon,
        hr: me.level,
        ph: s.room.phase,
        hb: me.bid || undefined
      });
    }
    const recentlySawOthers = Object.values(s.members).some(m => m.id !== s.selfId && Date.now() - m.seen < RHYTHM_MULTI_MERGE_QUIET_MS);
    if (order.length === 1 && !s.cpus.length && s.mode !== 'private' && !s.noMerge && !recentlySawOthers && Date.now() - s.createdAt > RHYTHM_MULTI_LOBBY_LISTEN_MS) {
      const other = rhythmMultiBestRoom(lobby.rooms, s.code);
      if (other && other < s.code) {
        api.join(other, {
          name: me.name,
          level: me.level,
          icon: me.icon,
          frame: me.frame,
          diff: me.diff
        }, s.mode);
      }
    }
  };
  const sweep = () => {
    if (!s) return;
    const me = selfMember();
    if (me && me.playing) return;
    const sig = ordered().map(m => m.id).join(',');
    if (sig !== s.memberSig) {
      s.memberSig = sig;
      s.lastMemberChange = Date.now();
    }
    selfTick();
    dropCpuIfBumped();
    cpuTick();
    cpuTalkTick();
    hostTick();
    if (s) syncLobby();
    emit();
  };
  const onMessage = raw => {
    if (!s) return;
    if (raw && raw.t === 'pg') {
      liveReceive(raw);
      if (watchFeed) watchFeed(raw);
      return;
    }
    if (raw && raw.t === 'wt') {
      watchHear(raw);
      return;
    }
    if (raw && raw.t === 'wi') {
      if (watchFeed) watchFeed(raw);
      return;
    }
    if (raw && raw.t === 'wc') {
      watchChatHear(raw);
      return;
    }
    if (raw && raw.t === 'res' && watchFeed) watchFeed(raw);
    const playingNow = selfMember();
    if (playingNow && playingNow.playing) {
      s.queue.push(raw);
      if (s.queue.length > RHYTHM_MULTI_QUEUE_MAX) s.queue.shift();
      return;
    }
    const msg = rhythmMultiCleanMessage(raw);
    if (!msg) return;
    if (msg.t === 'bye') {
      delete s.members[msg.id];
      emit();
      return;
    }
    if (msg.t === 'chat') {
      const stampOk = !msg.sf || msg.id === s.selfId || MULTI_STAMP.accept(msg.id);
      if (stampOk && !s.chat.some(c => c.cid === msg.cid)) {
        s.chat.push({
          cid: msg.cid,
          id: msg.id,
          name: msg.name,
          text: msg.text,
          at: Date.now(),
          ...(msg.sf ? {
            sf: msg.sf,
            sw: msg.sw
          } : {})
        });
        if (s.chat.length > RHYTHM_MULTI_CHAT_KEEP) s.chat.splice(0, s.chat.length - RHYTHM_MULTI_CHAT_KEEP);
        cpuReplyTo(msg);
      }
      emit();
      return;
    }
    const fromHost = () => {
      const o = ordered();
      return o.length > 0 && o[0].id === msg.id;
    };
    const prev = s.members[msg.id] || {
      id: msg.id,
      name: '',
      level: 0,
      joinedAt: 0,
      icon: '',
      frame: '',
      pick: '',
      pickRound: '',
      readyRound: '',
      diff: '',
      playing: false,
      open: false,
      res: null
    };
    if (msg.t === 'hb') {
      if (msg.id === s.selfId || myCpu(msg.id)) {
        prev.seen = Date.now();
        emit();
        return;
      }
      s.members[msg.id] = {
        ...prev,
        name: msg.name,
        level: msg.level,
        joinedAt: msg.joinedAt,
        icon: msg.icon,
        frame: msg.frame,
        bid: msg.bid,
        pick: msg.pick,
        pickRound: msg.pickRound,
        readyRound: msg.readyRound,
        diff: msg.diff,
        playing: msg.playing,
        open: msg.open,
        res: msg.res || prev.res,
        seen: Date.now(),
        cpu: msg.cpu,
        owner: msg.owner || '',
        mb: msg.mb || '',
        mc: msg.mc || [],
        pickWhy: msg.pw || '',
        as: msg.as || ''
      };
      if (msg.room && fromHost()) {
        const r = msg.room;
        s.room = {
          phase: r.phase,
          round: r.round,
          songId: r.songId,
          participants: r.participants,
          selectSec: r.selectSec,
          deadline: r.hasDeadline ? Date.now() + r.left * 1000 : 0,
          wishBy: s.room && s.room.round === r.round ? s.room.wishBy || '' : ''
        };
      }
    } else if (msg.t === 'res') {
      if (myCpu(msg.id)) {
        emit();
        return;
      }
      s.members[msg.id] = {
        ...prev,
        res: msg.res,
        playing: false,
        seen: Date.now()
      };
    } else if (msg.t === 'draw') {
      if (fromHost() && s.room.round === msg.round) s.room = {
        ...s.room,
        phase: 'ready',
        songId: msg.songId,
        wishBy: msg.wb || '',
        deadline: Date.now() + RHYTHM_MULTI_SHUFFLE_MS + RHYTHM_MULTI_READY_MS
      };
    } else if (msg.t === 'start') {
      if (fromHost() && s.startedRound !== msg.round) {
        s.startedRound = msg.round;
        s.room = {
          ...s.room,
          phase: 'playing',
          round: msg.round,
          songId: msg.songId,
          participants: msg.participants,
          deadline: 0
        };
        const songMs = Number(durations[msg.songId]) > 0 ? Number(durations[msg.songId]) : 240000;
        s.playUntil = Date.now() + songMs + RHYTHM_MULTI_PLAY_GRACE_MS;
        msg.participants.forEach(pid => {
          if (s.members[pid]) s.members[pid].playing = true;
        });
        s.cpus.forEach(c => {
          if (s.members[c.id]) s.members[c.id].res = null;
        });
        s.cpus.filter(c => msg.participants.includes(c.id)).forEach(c => {
          try {
            if (cpuBrain && cpuBrain.started) cpuBrain.started(c.masuId, c.callId);
          } catch (_) {}
        });
        const me = selfMember();
        if (me && msg.participants.includes(s.selfId)) {
          me.playing = true;
          me.res = null;
          liveStop();
          s.live = {
            round: msg.round,
            ids: msg.participants.filter(pid => s.members[pid] && !s.members[pid].cpu),
            rows: {},
            done: false
          };
          if (s.live.ids.length >= 2) liveTimer = setInterval(liveSend, RHYTHM_MULTI_LIVE_MS);
          watchAdStart();
          watchSync();
          const kept = s.liveIds.length > 0 && s.liveIds.every(pid => msg.participants.includes(pid));
          s.liveStreak = kept ? s.liveStreak + 1 : 1;
          s.liveIds = msg.participants.slice();
          const cpus = msg.participants.filter(pid => s.members[pid] && s.members[pid].cpu).length;
          startListeners.forEach(fn => {
            try {
              fn({
                round: msg.round,
                songId: msg.songId,
                count: msg.participants.length,
                cpus,
                streak: s.liveStreak
              });
            } catch (_) {}
          });
        }
        sendHb(true);
        if (!msg.participants.includes(s.selfId)) s.cpus.filter(c => msg.participants.includes(c.id)).forEach(c => reportOneCpuResult(msg.round, c));
      }
    }
    emit();
  };
  const connect = () => {
    if (!s) return;
    s.status = 'connecting';
    emit();
    socket = rhythmMultiOpenSocket({
      topic: RHYTHM_MULTI_ROOM_TOPIC + rhythmMultiTopicTag() + s.code,
      onOpen: () => {
        if (!s) return;
        s.status = 'open';
        sendHb();
        emit();
      },
      onMessage,
      onClose: () => {
        if (!s) return;
        s.status = 'reconnecting';
        emit();
        if (reconnectTimer) clearTimeout(reconnectTimer);
        reconnectTimer = setTimeout(() => {
          if (s) {
            if (socket) socket.close();
            connect();
          }
        }, 2500);
      }
    });
  };
  const api = {
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    onStart(fn) {
      startListeners.add(fn);
      return () => startListeners.delete(fn);
    },
    onLive(fn) {
      liveListeners.add(fn);
      return () => liveListeners.delete(fn);
    },
    watchAllowed() {
      return watchAllow;
    },
    loadWatchAllow() {
      return loadWatchAllow();
    },
    setWatchAllow(v) {
      watchAllow = v !== false;
      try {
        void storeSet(RHYTHM_WATCH_KEY, {
          allow: watchAllow
        });
      } catch (_) {}
      if (!watchAllow && s) {
        Object.keys(s.watchers).forEach(id => {
          if (!s.members[id]) delete s.watchers[id];
        });
        watchAdStop();
        watchSync();
      }
    },
    watcherCount() {
      return watchersNow().length;
    },
    setWatchFeed(fn) {
      watchFeed = typeof fn === 'function' ? fn : null;
    },
    sendRaw(msg) {
      if (s && socket && msg && typeof msg === 'object') socket.send(msg);
    },
    liveView() {
      if (!s || !s.live) return null;
      return {
        round: s.live.round,
        selfId: s.selfId,
        done: s.live.done === true,
        rows: s.live.rows,
        people: s.live.ids.map(id => {
          const m = s.members[id] || {};
          return {
            id,
            name: m.name || '',
            icon: m.icon || ''
          };
        })
      };
    },
    setCpuBrain(brain) {
      cpuBrain = brain && typeof brain === 'object' ? brain : null;
    },
    canSummon() {
      if (!s || s.status !== 'open') return false;
      return ordered().length < RHYTHM_MULTI_ROOM_MAX && s.room.phase !== 'playing';
    },
    summon(buddy) {
      if (!this.canSummon() || !buddy) return false;
      const me = selfMember();
      const id = rhythmMultiMakeId('c');
      const masuId = rhythmMultiText(buddy.masuId, 80);
      if (s.cpus.some(c => c.masuId === masuId)) return false;
      s.cpus.push({
        id,
        masuId,
        callId: rhythmMultiText(buddy.callId, 40)
      });
      s.members[id] = {
        id,
        cpu: true,
        owner: s.selfId,
        name: rhythmMultiText(buddy.name, 12) || 'マスモン',
        level: rhythmMultiInt(buddy.level, 9999),
        mb: rhythmMultiText(buddy.baseId, 40).replace(/[^A-Za-z0-9_-]/g, ''),
        mc: Array.isArray(buddy.colors) ? buddy.colors.slice(0, 8).map(rhythmMultiColorId) : [],
        as: rhythmMultiText(buddy.assistantId, 20).replace(/[^a-z]/g, ''),
        icon: '',
        frame: '',
        bid: '',
        joinedAt: Math.max(Date.now(), me ? me.joinedAt + 1 : 0),
        pick: '',
        pickRound: '',
        readyRound: '',
        diff: me ? me.diff : '',
        playing: false,
        open: false,
        res: null,
        seen: Date.now()
      };
      oneCpuTick(s.cpus[s.cpus.length - 1]);
      sendOneCpuHb(id);
      cpuSay(s.cpus[s.cpus.length - 1], 'join', {
        who: ownerName()
      });
      emit();
      return true;
    },
    myBuddies() {
      return s ? s.cpus.filter(c => s.members[c.id]).map(c => ({
        id: c.id,
        masuId: c.masuId,
        res: s.members[c.id].res
      })) : [];
    },
    setCatalog(songIds, songDurations) {
      catalog = Array.isArray(songIds) ? songIds.slice() : [];
      durations = songDurations && typeof songDurations === 'object' ? {
        ...songDurations
      } : {};
    },
    view() {
      if (!s) return null;
      const all = rhythmMultiSortMembers(alive());
      const selfIndex = all.findIndex(m => m.id === s.selfId);
      const r = s.room;
      return {
        code: s.code,
        mode: s.mode,
        status: s.status,
        selfId: s.selfId,
        members: all.slice(0, RHYTHM_MULTI_ROOM_MAX),
        hostId: all.length ? all[0].id : s.selfId,
        full: selfIndex >= RHYTHM_MULTI_ROOM_MAX,
        room: {
          ...r,
          left: r.deadline ? Math.max(0, Math.ceil((r.deadline - Date.now()) / 1000)) : 0
        },
        shuffleShown: s.shuffleShown,
        resultSeen: s.resultSeen,
        chat: s.chat.slice(),
        streak: s.liveStreak,
        myCpus: s.cpus.map(c => ({
          id: c.id,
          masuId: c.masuId
        }))
      };
    },
    join(code, profile, mode, opts = {}) {
      loadSelectSecPref();
      loadWatchAllow();
      this.leave({
        silent: true
      });
      const now = Date.now();
      const id = rhythmMultiMakeId();
      const roomMode = RHYTHM_MULTI_MODES.includes(mode) ? mode : 'private';
      s = {
        code,
        mode: roomMode,
        noMerge: !!(opts && opts.create),
        status: 'connecting',
        selfId: id,
        members: {},
        chat: [],
        lastChatAt: 0,
        createdAt: now,
        room: {
          phase: 'matching',
          round: '',
          songId: '',
          deadline: 0,
          participants: [],
          selectSec: selectSecPref
        },
        memberSig: '',
        lastMemberChange: now,
        startedRound: '',
        shuffleShown: '',
        resultSeen: '',
        queue: [],
        playUntil: 0,
        liveIds: [],
        liveStreak: 0,
        cpus: [],
        talk: {
          at: {},
          songRound: '',
          resultRound: '',
          replyAt: 0,
          idleAt: now,
          awaiting: null,
          banterAt: 0,
          topics: []
        },
        watchers: {}
      };
      s.members[id] = {
        id,
        name: rhythmMultiText(profile && profile.name, 12) || '名無しのブリーダー',
        level: rhythmMultiInt(profile && profile.level, 9999),
        icon: rhythmMultiText(profile && profile.icon, 60),
        frame: rhythmMultiText(profile && profile.frame, 40),
        bid: rhythmMultiText(profile && profile.bid, 64).replace(/[^A-Za-z0-9_-]/g, ''),
        joinedAt: now,
        pick: '',
        pickRound: '',
        readyRound: '',
        diff: rhythmMultiText(profile && profile.diff, 20),
        playing: false,
        open: roomMode !== 'private',
        res: null,
        seen: now
      };
      connect();
      hbTimer = setInterval(() => sendHb(), RHYTHM_MULTI_HEARTBEAT_MS);
      sweepTimer = setInterval(sweep, 1000);
      emit();
    },
    leave(opts = {}) {
      if (s && !(opts && opts.silent)) rhythmMultiLastRoom = {
        code: s.code,
        mode: s.mode,
        at: Date.now(),
        others: alive().filter(m => !m.cpu && m.id !== s.selfId).length
      };
      if (s) s.cpus.forEach(c => {
        try {
          if (cpuBrain && cpuBrain.ended) cpuBrain.ended(c.masuId, c.callId);
        } catch (_) {}
      });
      if (socket) {
        try {
          socket.send({
            t: 'bye',
            id: s && s.selfId
          });
          if (s) s.cpus.forEach(c => socket.send({
            t: 'bye',
            id: c.id
          }));
        } catch (_) {}
        socket.close();
      }
      socket = null;
      closeLobby();
      stopTimers();
      s = null;
      emit();
    },
    findRoom(kind) {
      return new Promise(resolve => {
        const rooms = {};
        const sock = rhythmMultiOpenSocket({
          topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + (kind === 'veteran' ? 'veteran' : 'free'),
          onOpen: () => {},
          onMessage: raw => {
            const n = rhythmMultiCleanRoomNotice(raw);
            if (n) rooms[n.code] = {
              ...n,
              seen: Date.now()
            };
          },
          onClose: () => {}
        });
        setTimeout(() => {
          sock.close();
          resolve(rhythmMultiBestRoom(rooms, ''));
        }, RHYTHM_MULTI_LOBBY_LISTEN_MS);
      });
    },
    watchRooms(kind, onList) {
      const rooms = {};
      const sock = rhythmMultiOpenSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + (kind === 'veteran' ? 'veteran' : 'free'),
        onOpen: () => {},
        onMessage: raw => {
          const n = rhythmMultiCleanRoomNotice(raw);
          if (n) rooms[n.code] = {
            ...n,
            seen: Date.now()
          };
        },
        onClose: () => {}
      });
      const tick = () => {
        try {
          onList(rhythmMultiRoomList(rooms));
        } catch (_) {}
      };
      const timer = setInterval(tick, 1000);
      tick();
      return () => {
        clearInterval(timer);
        try {
          sock.close();
        } catch (_) {}
      };
    },
    watchLobby(kind, onCount) {
      const rooms = {};
      const sock = rhythmMultiOpenSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + (kind === 'veteran' ? 'veteran' : 'free'),
        onOpen: () => {},
        onMessage: raw => {
          const n = rhythmMultiCleanRoomNotice(raw);
          if (n) rooms[n.code] = {
            ...n,
            seen: Date.now()
          };
        },
        onClose: () => {}
      });
      const tick = () => {
        const now = Date.now();
        let people = 0;
        let count = 0;
        Object.keys(rooms).forEach(code => {
          if (now - rooms[code].seen > 8000) {
            delete rooms[code];
            return;
          }
          people += rooms[code].n;
          count += 1;
        });
        try {
          onCount(people, count);
        } catch (_) {}
      };
      const timer = setInterval(tick, 1000);
      return () => {
        clearInterval(timer);
        try {
          sock.close();
        } catch (_) {}
      };
    },
    confirmMembers() {
      if (!s || !isHostNow() || s.room.phase !== 'matching' || ordered().length < 2) return false;
      toSelect();
      return true;
    },
    pick(songId) {
      const me = selfMember();
      if (!me || s.room.phase !== 'select') return;
      me.pick = songId === RHYTHM_MULTI_OMAKASE ? RHYTHM_MULTI_OMAKASE : rhythmMultiText(songId, 60);
      me.pickRound = s.room.round;
      sendHb();
      emit();
    },
    setDiff(difficultyId) {
      const me = selfMember();
      if (!me) return;
      me.diff = rhythmMultiText(difficultyId, 20);
      sendHb();
      emit();
    },
    ready() {
      const me = selfMember();
      if (!me || s.room.phase !== 'ready') return;
      me.readyRound = s.room.round;
      sendHb();
      emit();
    },
    setOpen(open) {
      const me = selfMember();
      if (!me) return;
      me.open = open === true;
      sendHb();
      syncLobby();
      emit();
    },
    markShuffleShown(round) {
      if (s) {
        s.shuffleShown = round;
        emit();
      }
    },
    nextFromResult(round) {
      if (!s) return;
      s.resultSeen = round;
      if (isHostNow() && (s.room.phase === 'result' || s.room.phase === 'playing') && s.room.round === round) toSelect();
      emit();
    },
    setSelectSeconds(sec) {
      if (!s || !isHostNow() || s.status !== 'open') return false;
      const next = rhythmMultiNormalizeSelectSec(sec);
      selectSecPref = next;
      s.selectSecTouched = true;
      try {
        void Promise.resolve(storeSet(RHYTHM_MULTI_SELECT_SEC_KEY, next)).catch(() => {});
      } catch (_) {}
      if (s.room.phase === 'select') setRoom({
        selectSec: next,
        deadline: next > 0 && humanCount() > 1 ? Date.now() + next * 1000 : 0
      });else setRoom({
        selectSec: next
      });
      return true;
    },
    hostAdvance() {
      if (!s || !isHostNow() || s.status !== 'open') return false;
      const members = ordered();
      const ph = s.room.phase;
      if (ph === 'matching') {
        if (members.length < 2) return false;
        toSelect();
        return true;
      }
      if (ph === 'select') {
        doDraw(members);
        return true;
      }
      if (ph === 'ready') {
        const me = selfMember();
        if (me && me.readyRound !== s.room.round) me.readyRound = s.room.round;
        doStart(members, true);
        return true;
      }
      return false;
    },
    reportResult(round, result, quit, opts) {
      const me = selfMember();
      if (!me || !round) return;
      if (me.res && me.res.startId === round) return;
      me.res = rhythmMultiCleanResult({
        startId: round,
        score: result && result.score,
        maxCombo: result && result.maxCombo,
        cleared: result ? result.cleared !== false : false,
        quit: quit === true,
        diffId: opts && opts.diffId,
        fc: result && result.cleared !== false ? result.allMarvelous ? 3 : result.allExcellent ? 2 : result.fullCombo ? 1 : 0 : 0,
        j: result && result.judgments ? RHYTHM_MULTI_JUDGMENT_IDS.map(id => result.judgments[id]) : null,
        fs: result && result.fast,
        sl: result && result.slow
      });
      if (s.live && s.live.round === round && liveTimer) liveSend();
      if (watchTimer) watchSend(true);
      liveStop();
      watchStop();
      watchAdStop();
      if (s.live && s.live.round === round) {
        s.live.done = true;
        liveEmit();
      }
      me.playing = false;
      if (quit === true && round === s.startedRound && s.liveStreak > 0 && s.streakQuitRound !== round) {
        s.liveStreak -= 1;
        s.streakQuitRound = round;
      }
      const queued = s.queue;
      s.queue = [];
      queued.forEach(raw => onMessage(raw));
      if (!s) return;
      const heldWatchChat = s.watchChatHold || [];
      s.watchChatHold = [];
      heldWatchChat.forEach(m => watchChatAdd(m));
      if (quit === true && !(opts && opts.noPenalty) && s.mode !== 'private') void rhythmMultiPenaltyMark();
      if (socket) socket.send({
        t: 'res',
        id: s.selfId,
        res: me.res
      });
      reportCpuResult(round);
      sendHb();
      emit();
    },
    noteBuddyGrowth(masuId, growth) {
      if (!s || !growth) return;
      const x = s.cpus.find(c => c.masuId === masuId);
      if (!x) return;
      if (growth.levelUp > 0) cpuSay(x, 'lvUp', {
        who: ownerName()
      }, {
        extraDelay: 800,
        skipGap: true
      });else if (growth.likeUp > 0) cpuSay(x, 'likeUp', {
        who: ownerName()
      }, {
        extraDelay: 800,
        skipGap: true
      });
      if (growth.traitNew) cpuSay(x, 'traitNew', {
        who: ownerName()
      }, {
        extraDelay: growth.levelUp > 0 ? 3000 : 800,
        skipGap: true
      });else if (growth.sproutNew) cpuSay(x, 'sproutNew', {
        who: ownerName()
      }, {
        extraDelay: growth.levelUp > 0 ? 3000 : 800,
        skipGap: true
      });
    },
    sendChat(text, stamp = null) {
      if (!s || !socket) return false;
      const clean = rhythmMultiText(text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
      const me = selfMember();
      if (!clean || !me || Date.now() - s.lastChatAt < RHYTHM_MULTI_CHAT_INTERVAL_MS) return false;
      s.lastChatAt = Date.now();
      const st = stamp && multiStampCleanFace(stamp.f) && multiStampCleanWord(stamp.w) ? {
        sf: stamp.f,
        sw: stamp.w
      } : {};
      const sendText = st.sw === 'x' ? multiStampCleanText(clean) : clean;
      if (!sendText) return false;
      return socket.send({
        t: 'chat',
        id: s.selfId,
        name: me.name,
        text: sendText,
        cid: `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        ...st
      });
    },
    hasReported(round) {
      const me = selfMember();
      return !!(me && me.res && me.res.startId === round);
    },
    myDiff() {
      const me = selfMember();
      return me ? me.diff : '';
    }
  };
  return api;
})();
const RHYTHM_MULTI_LAST_SONG_KEY = 'mh_rhythm_multi_last_song_v1';
const rhythmMultiLastSongId = () => {
  try {
    const v = typeof localStorage !== 'undefined' ? localStorage.getItem(RHYTHM_MULTI_LAST_SONG_KEY) : null;
    return typeof v === 'string' && /^[a-z0-9_]{1,80}$/i.test(v) ? v : '';
  } catch (_) {
    return '';
  }
};
const rhythmMultiRememberSong = id => {
  if (typeof id !== 'string' || !/^[a-z0-9_]{1,80}$/i.test(id) || id === RHYTHM_MULTI_OMAKASE) return;
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(RHYTHM_MULTI_LAST_SONG_KEY, id);
  } catch (_) {}
};
const rhythmWatchPhaseText = phase => ({
  connecting: '部屋につないでいます…',
  waiting: 'いまは演奏していません。次の曲が始まるのを待っています',
  ended: 'この曲の演奏が終わりました',
  full: `この部屋は観戦がいっぱいです(最大${RHYTHM_WATCH_MAX}人)`,
  none: 'この部屋は見つかりませんでした。もう閉じたか、人がいないようです'
})[phase] || '';
const RHYTHM_WATCH_JOIN = {
  fn: null
};
const RHYTHM_WATCH = (() => {
  let st = null;
  let sock = null;
  let tickTimer = null;
  const listeners = new Set();
  const emit = () => {
    listeners.forEach(fn => {
      try {
        fn();
      } catch (_) {}
    });
  };
  const send = msg => {
    if (!st) return;
    if (st.member) RHYTHM_MULTI.sendRaw(msg);else if (sock) sock.send(msg);
  };
  const ping = () => {
    if (!st) return;
    st.lastPing = Date.now();
    send({
      t: 'wt',
      id: st.wid,
      f: st.focus
    });
  };
  const setFocus = (id, manual = false) => {
    if (!st) return;
    st.focus = id;
    st.focusAt = Date.now();
    st.focusManual = !!manual;
    st.noDetail = false;
    ping();
  };
  const focusLive = now => {
    const r = st && st.rows[st.focus];
    return !!r && (r.fin === true || r.pAt > 0 && now - r.pAt <= 4000);
  };
  const intOf = (v, max) => rhythmMultiInt(v, max);
  const feed = raw => {
    if (!st || !raw || typeof raw !== 'object') return;
    const now = Date.now();
    if (raw.t === 'wi') {
      if (raw.to && raw.to !== st.wid) return;
      if (raw.full) {
        st.phase = 'full';
        emit();
        return;
      }
      const round = rhythmMultiText(raw.r, 40);
      const people = (Array.isArray(raw.pt) ? raw.pt : []).slice(0, RHYTHM_MULTI_ROOM_MAX).map(x => ({
        id: rhythmMultiText(x && x.i, 40),
        name: rhythmMultiText(x && x.n, 12) || '名無しのブリーダー',
        icon: rhythmMultiText(x && x.a, 60),
        frame: rhythmMultiText(x && x.f, 40),
        diff: rhythmMultiText(x && x.d, 20)
      })).filter(x => x.id);
      if (!round) return;
      if (!people.length && !(st.round === round && st.people.length)) return;
      if (st.round !== round) {
        st.round = round;
        st.rows = {};
        st.judged = {};
        st.marks = {};
        st.tried = [];
        st.wiFrom = [];
      }
      st.songId = rhythmMultiText(raw.sg, 60);
      if (people.length) st.people = people;
      const from = rhythmMultiText(raw.id, 40);
      const fromIn = !!from && st.people.some(x => x.id === from);
      const heard = st.wiFrom || (st.wiFrom = []);
      if (fromIn && !heard.includes(from)) heard.push(from);
      if (!st.focus || !st.people.some(x => x.id === st.focus)) setFocus(fromIn ? from : st.people[0].id);else if (fromIn && from !== st.focus && !st.focusManual && !heard.includes(st.focus) && !focusLive(now) && now - (st.focusAt || 0) >= 3000) setFocus(from);
      st.phase = 'playing';
      st.lastPg = now;
      if (raw.sc != null && st.people.some(x => x.id === from)) {
        const prev = st.rows[from] || {};
        st.rows[from] = {
          ...prev,
          s: intOf(raw.sc, RHYTHM_MULTI_LIVE_SCORE_MAX),
          c: intOf(raw.cb, RHYTHM_MULTI_LIVE_COMBO_MAX),
          p: prev.p || 0,
          l: prev.l == null ? null : prev.l,
          k: prev.k || null,
          at: prev.at || now
        };
      }
      emit();
      return;
    }
    if (raw.t === 'pg') {
      const id = rhythmMultiText(raw.id, 40);
      if (st.phase !== 'playing' || rhythmMultiText(raw.r, 40) !== st.round || !st.people.some(x => x.id === id)) return;
      const prev = st.rows[id] || {};
      const row = {
        s: intOf(raw.s, RHYTHM_MULTI_LIVE_SCORE_MAX),
        c: intOf(raw.c, RHYTHM_MULTI_LIVE_COMBO_MAX),
        p: prev.p || 0,
        l: prev.l == null ? null : prev.l,
        k: prev.k || null,
        fin: raw.fin === 1 || prev.fin === true
      };
      if (raw.p != null) row.p = intOf(raw.p, 36e5);
      if (raw.l != null) row.l = intOf(raw.l, 100000);
      if (Array.isArray(raw.k)) row.k = RHYTHM_MULTI_JUDGMENT_IDS.map((_, i) => intOf(raw.k[i], 100000));
      row.prevK = prev.k || null;
      row.at = now;
      row.pAt = raw.p != null ? now : prev.pAt || 0;
      row.lt = raw.lt === 1;
      if (Array.isArray(raw.j)) {
        const jm = st.judged[id] || (st.judged[id] = new Map());
        for (let i = 0; i + 1 < raw.j.length && i < 240 && jm.size < 4000; i += 2) jm.set(intOf(raw.j[i], 100000), intOf(raw.j[i + 1], 5));
      }
      if (Array.isArray(raw.jx)) {
        const mm = st.marks[id] || (st.marks[id] = new Map());
        for (let i = 0; i + 1 < raw.jx.length && i < 240 && mm.size < 4000; i += 2) mm.set(intOf(raw.jx[i], 100000), intOf(raw.jx[i + 1], 7));
      }
      st.rows[id] = row;
      st.lastPg = now;
      if (id === st.focus && raw.p != null) st.noDetail = false;
      if (st.people.every(x => st.rows[x.id] && st.rows[x.id].fin)) {
        st.phase = 'ended';
        st.endedAt = now;
      }
      emit();
      return;
    }
    if (raw.t === 'res') {
      const id = rhythmMultiText(raw.id, 40);
      const r = raw.res && typeof raw.res === 'object' ? raw.res : null;
      if (!r || rhythmMultiText(r.startId, 40) !== st.round || !st.people.some(x => x.id === id)) return;
      const prev = st.rows[id] || {};
      st.rows[id] = {
        ...prev,
        s: intOf(r.score, RHYTHM_MULTI_LIVE_SCORE_MAX),
        c: prev.c || 0,
        p: prev.p || 0,
        l: prev.l == null ? null : prev.l,
        k: prev.k || null,
        fin: true,
        at: now
      };
      st.lastPg = now;
      if (st.people.every(x => st.rows[x.id] && st.rows[x.id].fin)) {
        st.phase = 'ended';
        st.endedAt = now;
      }
      emit();
      return;
    }
    if (st.member) return;
    if (raw.t === 'chat' || raw.t === 'wc') {
      const m = raw.t === 'wc' ? rhythmMultiCleanWatchChat(raw) : rhythmMultiCleanMessage(raw);
      if (!m || st.chat.some(c => c.cid === m.cid)) return;
      if (raw.t === 'wc' && (st.members[m.id] || st.people.some(x => x.id === m.id))) return;
      if (m.sf && m.id !== st.wid && typeof MULTI_STAMP !== 'undefined' && !MULTI_STAMP.accept(m.id)) return;
      st.chat = [...st.chat, {
        cid: m.cid,
        id: m.id,
        name: m.name,
        text: m.text,
        at: now,
        w: raw.t === 'wc' ? 1 : 0,
        ...(m.sf ? {
          sf: m.sf,
          sw: m.sw
        } : {})
      }].slice(-RHYTHM_WATCH_CHAT_KEEP);
      emit();
      return;
    }
    if (raw.t === 'hb') {
      const m = rhythmMultiCleanMessage(raw);
      if (!m) return;
      st.members[m.id] = {
        id: m.id,
        name: m.name,
        icon: m.icon,
        frame: m.frame,
        diff: m.diff,
        cpu: m.cpu === true
      };
      st.heard = true;
      const ph = m.room && m.room.phase;
      if (ph && ph !== 'playing' && (st.phase === 'connecting' || st.phase === 'none' || st.phase === 'playing' && now - st.lastPg > 8000 || st.phase === 'ended' && now - (st.endedAt || 0) > 8000)) {
        st.phase = 'waiting';
      }
      emit();
      return;
    }
    if (raw.t === 'start') {
      const m = rhythmMultiCleanMessage(raw);
      if (!m) return;
      const people = m.participants.map(id => st.members[id]).filter(x => x && !x.cpu);
      if (!people.length) {
        ping();
        return;
      }
      st.round = m.round;
      st.songId = m.songId;
      st.people = people;
      st.rows = {};
      st.judged = {};
      st.marks = {};
      st.tried = [];
      st.wiFrom = [];
      st.phase = 'playing';
      st.lastPg = now;
      if (!people.some(x => x.id === st.focus)) setFocus(people[0].id, false);else {
        st.focusAt = now;
        st.noDetail = false;
        ping();
      }
      emit();
    }
  };
  const tick = () => {
    if (!st) return;
    const now = Date.now();
    const since = now - st.openedAt;
    if (st.phase === 'playing' && now - st.lastPg > 20000) {
      st.phase = 'ended';
      st.endedAt = now;
      emit();
    }
    if (st.phase === 'playing' && st.focus && st.people.length && !focusLive(now)) {
      if (now - st.lastPing >= (st.noDetail ? RHYTHM_WATCH_PING_MS : RHYTHM_WATCH_RETRY_MS)) ping();
      if (now - (st.focusAt || 0) >= RHYTHM_WATCH_SWITCH_MS) {
        const tried = st.tried || (st.tried = []);
        if (!tried.includes(st.focus)) tried.push(st.focus);
        const next = st.focusManual ? null : st.people.find(x => !tried.includes(x.id) && x.id !== st.focus);
        if (next) {
          setFocus(next.id, false);
          emit();
        } else if (!st.noDetail) {
          st.noDetail = true;
          emit();
        }
      }
    }
    if (st.phase === 'connecting' && since > 12000) {
      if (st.quiet) {
        api.stop();
        return;
      }
      st.phase = st.heard ? 'waiting' : 'none';
      emit();
    }
    if (st.member) {
      const marks = [1000, 6000, 15000];
      if (st.phase === 'playing' ? now - st.lastPing >= RHYTHM_WATCH_PING_MS : marks.some(m => since >= m && st.lastPing < st.openedAt + m)) ping();
    } else if (now - st.lastPing >= RHYTHM_WATCH_PING_MS) ping();
  };
  const api = {
    start(code, {
      member = false,
      quiet = false,
      joinable = false,
      name = ''
    } = {}) {
      const c = rhythmMultiNormalizeCode(code);
      if (!c) return false;
      api.stop();
      const v = RHYTHM_MULTI.view();
      if (member && !(v && v.code === c)) return false;
      const now = Date.now();
      st = {
        code: c,
        member,
        quiet,
        joinable: !member && joinable === true,
        wid: member ? v.selfId : rhythmMultiMakeId('w'),
        phase: 'connecting',
        round: '',
        songId: '',
        people: [],
        rows: {},
        focus: '',
        focusAt: 0,
        focusManual: false,
        noDetail: false,
        tried: [],
        members: {},
        judged: {},
        marks: {},
        openedAt: now,
        lastPing: 0,
        lastPg: 0,
        heard: false,
        chat: [],
        name: rhythmMultiText(name, 12) || '名無しのブリーダー',
        lastSayAt: 0,
        sayRound: '',
        sayCount: 0
      };
      if (member) RHYTHM_MULTI.setWatchFeed(feed);else {
        sock = rhythmMultiOpenSocket({
          topic: RHYTHM_MULTI_ROOM_TOPIC + rhythmMultiTopicTag() + c,
          onOpen: () => ping(),
          onMessage: feed,
          onClose: () => {}
        });
      }
      tickTimer = setInterval(tick, 1000);
      emit();
      return true;
    },
    stop() {
      if (tickTimer) clearInterval(tickTimer);
      tickTimer = null;
      if (sock) {
        try {
          sock.close();
        } catch (_) {}
      }
      sock = null;
      if (st && st.member) RHYTHM_MULTI.setWatchFeed(null);
      const had = !!st;
      st = null;
      if (had) emit();
    },
    focus(id) {
      if (!st || !st.people.some(x => x.id === id)) return;
      setFocus(id, true);
      emit();
    },
    say(text, stamp = null) {
      if (!st || st.member || !sock) return 'no';
      const clean = rhythmMultiText(text, RHYTHM_MULTI_CHAT_MAX_LENGTH).trim();
      if (!clean) return 'no';
      const now = Date.now();
      const round = st.round || '';
      if (st.sayRound !== round) {
        st.sayRound = round;
        st.sayCount = 0;
      }
      if (st.sayCount >= RHYTHM_WATCH_CHAT_ROUND_MAX) return 'max';
      if (now - st.lastSayAt < RHYTHM_WATCH_CHAT_INTERVAL_MS) return 'wait';
      const sp = stamp && multiStampCleanFace(stamp.f) && multiStampCleanWord(stamp.w) ? {
        sf: stamp.f,
        sw: stamp.w
      } : {};
      const body = sp.sw === 'x' ? multiStampCleanText(clean) : clean;
      if (!body) return 'no';
      st.lastSayAt = now;
      st.sayCount += 1;
      const msg = {
        t: 'wc',
        id: st.wid,
        name: st.name,
        text: body,
        cid: `w${now.toString(36)}${Math.random().toString(36).slice(2, 7)}`,
        ...sp
      };
      sock.send(msg);
      feed(msg);
      return 'ok';
    },
    view() {
      return st;
    },
    on(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    listRooms(onList) {
      const rooms = {};
      const lobbySock = rhythmMultiOpenSocket({
        topic: RHYTHM_MULTI_LOBBY_TOPIC + rhythmMultiTopicTag() + 'free',
        onOpen: () => {},
        onClose: () => {},
        onMessage: raw => {
          if (!raw || raw.t !== 'wroom') return;
          const code = rhythmMultiNormalizeCode(raw.code);
          if (!code) return;
          rooms[code] = {
            code,
            n: rhythmMultiInt(raw.n, RHYTHM_MULTI_ROOM_MAX),
            hn: rhythmMultiText(raw.hn, 12),
            hi: rhythmMultiText(raw.hi, 60),
            hr: rhythmMultiInt(raw.hr, 9999),
            hb: rhythmMultiText(raw.hb, 64).replace(/[^A-Za-z0-9_-]/g, ''),
            sg: rhythmMultiText(raw.sg, 60),
            seen: Date.now()
          };
        }
      });
      const timer = setInterval(() => {
        const now = Date.now();
        Object.keys(rooms).forEach(k => {
          if (now - rooms[k].seen > 2.2 * RHYTHM_WATCH_AD_MS) delete rooms[k];
        });
        try {
          onList(Object.values(rooms).sort((a, b) => b.n - a.n || (a.code < b.code ? -1 : 1)));
        } catch (_) {}
      }, 1000);
      return () => {
        clearInterval(timer);
        try {
          lobbySock.close();
        } catch (_) {}
      };
    }
  };
  return api;
})();
const RHYTHM_MULTI_RECORD_KEY = 'mh_rhythm_multi_record_v1';
const RHYTHM_MULTI_RECORD_RECENT_MAX = 30;
const rhythmMultiNormalizeRecord = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const int = v => Number.isFinite(Number(v)) && Number(v) >= 0 ? Math.floor(Number(v)) : 0;
  const recent = (Array.isArray(o.recent) ? o.recent : []).filter(x => x && typeof x === 'object').slice(0, RHYTHM_MULTI_RECORD_RECENT_MAX).map(x => ({
    at: int(x.at),
    round: rhythmMultiText(x.round, 40),
    songId: rhythmMultiText(x.songId, 60),
    avg: int(x.avg),
    score: int(x.score),
    n: Math.min(RHYTHM_MULTI_ROOM_MAX, Math.max(1, int(x.n) || 1)),
    streak: Math.max(1, int(x.streak) || 1),
    mvp: x.mvp === true,
    quit: x.quit === true,
    names: (Array.isArray(x.names) ? x.names : []).slice(0, RHYTHM_MULTI_ROOM_MAX - 1).map(n => rhythmMultiText(n, 12)).filter(Boolean)
  }));
  return {
    lives: int(o.lives),
    mvp: int(o.mvp),
    bestAvg: int(o.bestAvg),
    bestStreak: int(o.bestStreak),
    lastRound: rhythmMultiText(o.lastRound, 40),
    recent
  };
};
const rhythmMultiAddRecord = (record, entry) => {
  const rec = rhythmMultiNormalizeRecord(record);
  if (!entry || !entry.round || rec.lastRound === entry.round || rec.recent.some(x => x.round === entry.round)) return rec;
  const one = rhythmMultiNormalizeRecord({
    recent: [entry]
  }).recent[0];
  return {
    lives: rec.lives + 1,
    mvp: rec.mvp + (one.mvp ? 1 : 0),
    bestAvg: Math.max(rec.bestAvg, one.avg),
    bestStreak: Math.max(rec.bestStreak, one.streak),
    lastRound: one.round,
    recent: [one, ...rec.recent].slice(0, RHYTHM_MULTI_RECORD_RECENT_MAX)
  };
};
const useRhythmMultiView = () => {
  const [view, setView] = React.useState(() => RHYTHM_MULTI.view());
  React.useEffect(() => {
    const refresh = () => setView(RHYTHM_MULTI.view());
    refresh();
    return RHYTHM_MULTI.subscribe(refresh);
  }, []);
  return view;
};
const rhythmMultiPickDifficulty = (available, wishId, orderIds) => {
  if (!available.length) return null;
  const exact = available.find(d => d.id === wishId);
  if (exact) return exact;
  const rank = id => orderIds.indexOf(id);
  const want = rank(wishId);
  const lower = available.filter(d => rank(d.id) < want).sort((a, b) => rank(b.id) - rank(a.id));
  if (lower.length) return lower[0];
  return available.slice().sort((a, b) => rank(a.id) - rank(b.id))[0];
};
const RHYTHM_MULTI_ASK_OPEN_KEY = 'mh_rhythm_multi_ask_open_v1';
const rhythmMultiAskOpenLoad = () => {
  try {
    return localStorage.getItem(RHYTHM_MULTI_ASK_OPEN_KEY) === '1';
  } catch (_) {
    return false;
  }
};
const rhythmMultiAskOpenSave = on => {
  try {
    localStorage.setItem(RHYTHM_MULTI_ASK_OPEN_KEY, on ? '1' : '0');
  } catch (_) {}
};
function RhythmMultiChatPanel({
  view,
  phase = '',
  members = [],
  resolveIconUrl = null,
  onClose = null,
  talkTip = '',
  onTalkTipClose = null,
  askName = ''
}) {
  const [chatText, setChatText] = React.useState('');
  const [waitNote, setWaitNote] = React.useState(false);
  const listRef = React.useRef(null);
  const count = view && view.chat ? view.chat.length : 0;
  React.useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [count]);
  const send = text => {
    const ok = RHYTHM_MULTI.sendChat(text);
    setWaitNote(!ok && !!String(text || '').trim());
    return ok;
  };
  const submit = () => {
    if (send(chatText)) setChatText('');
  };
  const [stampOpen, setStampOpen] = React.useState(false);
  const [stampEdit, setStampEdit] = React.useState(false);
  const sendStamp = x => {
    const ok = RHYTHM_MULTI.sendChat(x.text, {
      f: x.f,
      w: x.w
    });
    setWaitNote(false);
    return ok;
  };
  const memberOf = id => members.find(m => m.id === id) || null;
  const [askOpen, setAskOpen] = React.useState(() => rhythmMultiAskOpenLoad());
  const toggleAsk = () => setAskOpen(v => {
    const next = !v;
    rhythmMultiAskOpenSave(next);
    return next;
  });
  return React.createElement("section", {
    "data-rhythm-multi-chat": true,
    className: "flex h-full min-h-0 flex-col"
  }, React.createElement("div", {
    className: "flex shrink-0 items-center gap-2 pb-1.5"
  }, React.createElement("h3", {
    className: "min-w-0 flex-1 text-sm font-black text-cyan-100"
  }, "💬 チャット", React.createElement("small", {
    className: "ml-1.5 text-[10px] font-bold text-slate-400"
  }, "ルームの", count, "件")), onClose && React.createElement("button", {
    "data-rhythm-multi-chat-close": true,
    type: "button",
    onClick: onClose,
    className: "min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black text-slate-200"
  }, "閉じる")), talkTip && React.createElement("div", {
    "data-rhythm-buddy-talk-tip": true,
    className: "mb-1.5 flex shrink-0 items-start gap-2 rounded-xl border border-lime-300/50 bg-lime-950/80 p-2 landscape:p-1.5"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-lg leading-none"
  }, "🎵"), React.createElement("p", {
    className: "min-w-0 flex-1 text-[11px] font-black leading-snug text-lime-100 landscape:line-clamp-2 landscape:text-[10px]"
  }, "呼んだマスモンに話しかけてみよう。「", talkTip, "、調子どう?」のように名前を付けて聞くと、そのマスモンの本当の調子で答えます。「みんな」と呼ぶと全員が返します"), onTalkTipClose && React.createElement("button", {
    type: "button",
    "aria-label": "案内を閉じる",
    onClick: onTalkTipClose,
    className: "min-h-[36px] min-w-[36px] shrink-0 rounded-lg bg-slate-800 text-sm font-black"
  }, "✕")), React.createElement("ul", {
    ref: listRef,
    "data-rhythm-multi-chat-list": true,
    className: "min-h-[6rem] flex-1 space-y-1.5 overflow-y-auto rounded-xl bg-slate-950/70 p-2 text-[15px] font-bold"
  }, count === 0 && React.createElement("li", {
    className: "text-[12px] text-slate-500"
  }, "まだ発言はありません。下の定型文をタップすると、すぐに送れます"), view.chat.map(c => {
    const mine = c.id === view.selfId;
    const m = memberOf(c.id);
    return React.createElement("li", {
      key: c.cid,
      "data-rhythm-multi-chat-line": true,
      className: `flex items-end gap-1.5 ${mine ? 'justify-end' : ''}`
    }, !mine && (m ? React.createElement(RhythmMultiAvatar, {
      m: m,
      resolveIconUrl: resolveIconUrl,
      sizeClass: "h-8 w-8 shrink-0",
      small: true
    }) : React.createElement("span", {
      "aria-hidden": "true",
      className: `flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs ${c.w ? 'bg-amber-900' : 'bg-slate-800'}`
    }, c.w ? '👁' : '🎵')), React.createElement("span", {
      className: `flex min-w-0 max-w-[80%] flex-col ${mine ? 'items-end' : 'items-start'}`
    }, !mine && React.createElement("b", {
      className: `max-w-full truncate text-[10px] ${c.w ? 'text-amber-300' : 'text-amber-200'}`
    }, c.w && React.createElement("span", {
      "data-rhythm-multi-chat-watch-tag": true,
      className: "mr-1 rounded bg-amber-400 px-1 text-[9px] text-amber-950"
    }, "👁 観戦"), c.name), c.sf ? React.createElement(MultiStampView, {
      f: c.sf,
      w: c.sw,
      text: c.text,
      size: 72,
      className: MULTI_STAMP.prefs().pic ? '' : `break-words rounded-2xl px-3 py-1.5 leading-snug ${mine ? 'rounded-br-sm bg-cyan-600 text-white' : c.w ? 'rounded-bl-sm bg-amber-200 text-amber-950' : 'rounded-bl-sm bg-slate-100 text-slate-900'}`
    }) : React.createElement("span", {
      "data-rhythm-multi-chat-text": c.w ? 'watch' : undefined,
      className: `break-words rounded-2xl px-3 py-1.5 leading-snug ${mine ? 'rounded-br-sm bg-cyan-600 text-white' : c.w ? 'rounded-bl-sm bg-amber-200 text-amber-950' : 'rounded-bl-sm bg-slate-100 text-slate-900'}`
    }, c.text)));
  })), React.createElement("div", {
    "data-rhythm-multi-chat-mode": true,
    className: "mt-2 grid shrink-0 grid-cols-2 gap-1 landscape:hidden [[data-mh-view-rotation=true]_&]:hidden"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-multi-chat-mode-btn": "text",
    "aria-pressed": !stampOpen,
    onClick: () => setStampOpen(false),
    className: `min-h-[34px] rounded-lg text-[12px] font-black ${!stampOpen ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`
  }, "💬 ひとこと"), React.createElement("button", {
    type: "button",
    "data-rhythm-multi-chat-mode-btn": "stamp",
    "aria-pressed": stampOpen,
    onClick: () => setStampOpen(true),
    className: `min-h-[34px] rounded-lg text-[12px] font-black ${stampOpen ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'}`
  }, "😊 スタンプ")), stampOpen && React.createElement("div", {
    "data-rhythm-multi-chat-stamps": true,
    className: "mt-2 max-h-[13.5rem] shrink-0 overflow-y-auto landscape:max-h-[9.5rem] [[data-mh-view-rotation=true]_&]:max-h-[9.5rem]"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-multi-chat-mode-chip": "text",
    onClick: () => setStampOpen(false),
    className: "mb-1.5 hidden min-h-[30px] rounded-full border border-cyan-300/40 bg-slate-900 px-2.5 text-[11px] font-black text-cyan-100 landscape:inline-flex landscape:items-center [[data-mh-view-rotation=true]_&]:inline-flex [[data-mh-view-rotation=true]_&]:items-center"
  }, "💬 ひとことへ"), React.createElement(MultiStampPalette, {
    onSend: sendStamp,
    onEdit: () => setStampEdit(true),
    cols: 5
  })), stampEdit && React.createElement(MultiStampEditor, {
    onClose: () => setStampEdit(false)
  }), !stampOpen && React.createElement(React.Fragment, null, React.createElement("div", {
    "data-rhythm-multi-chat-quick": true,
    className: "mt-2 flex max-h-[8.5rem] shrink-0 flex-col gap-2 overflow-y-auto landscape:max-h-none [[data-mh-view-rotation=true]_&]:max-h-none landscape:flex-row [[data-mh-view-rotation=true]_&]:flex-row landscape:items-center [[data-mh-view-rotation=true]_&]:items-center landscape:gap-1.5 [[data-mh-view-rotation=true]_&]:gap-1.5 landscape:overflow-x-auto [[data-mh-view-rotation=true]_&]:overflow-x-auto landscape:overflow-y-hidden [[data-mh-view-rotation=true]_&]:overflow-y-hidden landscape:[scrollbar-width:none] [[data-mh-view-rotation=true]_&]:[scrollbar-width:none]"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-multi-chat-mode-chip": "stamp",
    onClick: () => setStampOpen(true),
    className: "hidden min-h-[34px] shrink-0 whitespace-nowrap rounded-full border border-cyan-300/60 bg-cyan-600 px-2.5 text-[11px] font-black text-white active:scale-95 landscape:inline-flex landscape:items-center [[data-mh-view-rotation=true]_&]:inline-flex [[data-mh-view-rotation=true]_&]:items-center"
  }, "😊 スタンプ"), askName && React.createElement("div", {
    "data-rhythm-buddy-ask": askOpen ? 'open' : 'closed',
    className: "flex shrink-0 flex-wrap items-center gap-1.5 landscape:flex-nowrap [[data-mh-view-rotation=true]_&]:flex-nowrap"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-buddy-ask-toggle": true,
    "aria-expanded": askOpen,
    onClick: toggleAsk,
    className: "min-h-[34px] shrink-0 whitespace-nowrap rounded-full border border-lime-300/40 bg-slate-900 px-2.5 text-[11px] font-black text-lime-300 active:scale-95"
  }, "🎵 ", askName, "に聞く ", askOpen ? '◂' : '▸'), askOpen && RHYTHM_BUDDY_ASK_CHIPS.map(chip => React.createElement("button", {
    key: chip.label,
    "data-rhythm-buddy-ask-chip": true,
    type: "button",
    onClick: () => send(`${askName}、${chip.text}`),
    className: "min-h-[34px] shrink-0 whitespace-nowrap rounded-full border border-lime-300/50 bg-lime-950/70 px-2.5 text-[11px] font-black text-lime-100 transition active:scale-95"
  }, chip.label))), React.createElement(RhythmMultiStampBar, {
    phase: phase,
    onSend: send,
    wrap: true,
    limit: 10,
    className: "shrink-0 landscape:flex-nowrap [[data-mh-view-rotation=true]_&]:flex-nowrap"
  })), waitNote && React.createElement("small", {
    "data-rhythm-multi-chat-wait": true,
    className: "mt-1 block shrink-0 text-[11px] font-black text-amber-300"
  }, "続けて送るときは、少し待ってね"), React.createElement("form", {
    className: "mt-2 flex shrink-0 gap-2",
    onSubmit: e => {
      e.preventDefault();
      submit();
    }
  }, React.createElement("input", {
    "data-rhythm-multi-chat-input": true,
    value: chatText,
    maxLength: RHYTHM_MULTI_CHAT_MAX_LENGTH,
    autoComplete: "off",
    enterKeyHint: "send",
    onChange: e => setChatText(e.target.value),
    placeholder: `ひとこと(${RHYTHM_MULTI_CHAT_MAX_LENGTH}文字まで)`,
    className: "min-h-[46px] min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950 px-3 text-base font-bold text-white"
  }), React.createElement("button", {
    "data-rhythm-multi-chat-send": true,
    type: "submit",
    disabled: !chatText.trim(),
    className: "min-h-[46px] shrink-0 rounded-xl bg-gradient-to-b from-cyan-500 to-cyan-700 px-4 text-sm font-black disabled:opacity-40"
  }, "送信"))));
}
function RhythmMultiStampBar({
  phase,
  onSend,
  className = '',
  limit = 0,
  wrap = false,
  big = false
}) {
  const stamps = rhythmMultiStampsFor(phase);
  const shown = limit > 0 ? stamps.slice(0, limit) : stamps;
  const [flash, setFlash] = React.useState(null);
  React.useEffect(() => {
    if (!flash) return undefined;
    const timer = setTimeout(() => setFlash(null), 900);
    return () => clearTimeout(timer);
  }, [flash]);
  const press = stamp => {
    const ok = onSend(stamp) !== false;
    setFlash({
      text: stamp,
      ok
    });
  };
  return React.createElement("div", {
    "data-rhythm-multi-stamps": true,
    className: `${wrap ? 'flex flex-wrap' : 'flex overflow-x-auto pb-0.5'} gap-1.5 ${className}`,
    style: wrap ? undefined : {
      scrollbarWidth: 'none'
    }
  }, shown.map(stamp => {
    const hit = flash && flash.text === stamp;
    return React.createElement("button", {
      key: stamp,
      "data-rhythm-multi-chat-stamp": true,
      type: "button",
      onClick: () => press(stamp),
      className: `shrink-0 whitespace-nowrap rounded-full border font-black transition active:scale-95 ${big ? 'min-h-[42px] px-3.5 text-[13px] max-[359px]:min-h-[34px] max-[359px]:px-2.5 max-[359px]:text-[11px] landscape:min-h-[32px] landscape:px-2 landscape:text-[11px]' : 'min-h-[38px] px-3 text-xs'} ${hit ? flash.ok ? 'border-emerald-300 bg-emerald-600 text-white' : 'border-amber-300 bg-amber-700 text-white' : 'border-white/15 bg-slate-700/90 text-white'}`
    }, hit ? flash.ok ? '✓ 送信' : '⏳ 少し待って' : stamp);
  }));
}
const rhythmMultiBubbleStamp = text => text && typeof text === 'object' && text.sf && MULTI_STAMP.prefs().pic ? text : null;
const rhythmMultiBubbleText = text => text && typeof text === 'object' ? text.text : text;
const useRhythmWatchWide = () => {
  const [wide, setWide] = React.useState(() => typeof orientationIsLandscape === 'function' ? orientationIsLandscape() : false);
  React.useEffect(() => {
    const on = () => setWide(typeof orientationIsLandscape === 'function' ? orientationIsLandscape() : false);
    window.addEventListener('resize', on);
    const off = typeof RHYTHM_VIEW_ROTATION !== 'undefined' && RHYTHM_VIEW_ROTATION.subscribe ? RHYTHM_VIEW_ROTATION.subscribe(on) : null;
    on();
    return () => {
      window.removeEventListener('resize', on);
      if (typeof off === 'function') off();
    };
  }, []);
  return wide;
};
function RhythmMultiChatBubble({
  text: raw,
  strip = false
}) {
  const wide = useRhythmWatchWide();
  if (!raw) return null;
  const stamp = rhythmMultiBubbleStamp(raw);
  const text = rhythmMultiBubbleText(raw);
  if (stamp && strip && !wide) return React.createElement("span", {
    "data-rhythm-multi-chat-bubble": true,
    "data-rhythm-multi-stamp-bubble": true,
    "data-rhythm-multi-stamp-strip": true,
    className: "mh-seat-stamp-strip pointer-events-none absolute inset-x-0.5 bottom-[17px] top-[3px] z-40 flex items-start justify-center [container-type:size]"
  }, React.createElement("span", {
    className: "relative flex h-full w-full justify-center"
  }, React.createElement("img", {
    src: multiStampFaceSrc(stamp.sf) || undefined,
    alt: "",
    draggable: false,
    decoding: "async",
    className: "mh-seat-stamp-strip-img block rounded-lg bg-white object-cover shadow-lg"
  }), React.createElement("b", {
    className: "mh-seat-stamp-strip-word absolute inset-x-0 bottom-[3px] block whitespace-nowrap rounded-b-lg bg-white/90 px-0.5 text-center font-black leading-tight text-slate-900",
    style: {
      fontSize: `${Math.max(6.5, Math.min(9, 62 / Math.max(1, Array.from(String(text || '')).length)))}px`
    }
  }, text)));
  if (stamp) return React.createElement("span", {
    "data-rhythm-multi-chat-bubble": true,
    "data-rhythm-multi-stamp-bubble": true,
    className: "pointer-events-none absolute inset-x-0.5 bottom-0.5 top-3 z-40 flex items-start justify-center overflow-hidden landscape:top-0.5 [[data-mh-view-rotation=true]_&]:top-0.5 [container-type:size]"
  }, React.createElement("span", {
    className: "mh-seat-stamp flex max-h-full max-w-full items-center rounded-xl bg-white p-0.5 shadow-lg"
  }, React.createElement("img", {
    src: multiStampFaceSrc(stamp.sf) || undefined,
    alt: "",
    draggable: false,
    decoding: "async",
    className: "mh-seat-stamp-img block shrink-0 rounded-lg object-cover"
  }), React.createElement("b", {
    className: "mh-seat-stamp-word block min-w-0 text-[10px] font-black leading-tight text-slate-900"
  }, text)));
  return React.createElement("span", {
    "data-rhythm-multi-chat-bubble": true,
    className: "pointer-events-none absolute inset-x-0.5 bottom-0.5 top-3 z-40 flex items-start justify-center overflow-hidden landscape:top-0.5 [[data-mh-view-rotation=true]_&]:top-0.5"
  }, React.createElement("span", {
    className: "line-clamp-2 max-h-full max-w-full overflow-hidden rounded-xl bg-white px-1.5 py-0.5 text-center text-[10px] font-black leading-tight text-slate-900 shadow-lg",
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : {
      wordBreak: 'keep-all',
      overflowWrap: 'anywhere'
    }
  }, typeof jaWrap === 'function' ? jaWrap(text) : text));
}
function RhythmMultiResultBubble({
  text: raw
}) {
  if (!raw) return null;
  const stamp = rhythmMultiBubbleStamp(raw);
  const text = rhythmMultiBubbleText(raw);
  if (stamp) return React.createElement("span", {
    "data-rhythm-multi-chat-bubble": true,
    "data-rhythm-multi-result-bubble": true,
    "data-rhythm-multi-stamp-bubble": true,
    className: "pointer-events-none absolute inset-x-0 bottom-0 flex justify-center"
  }, React.createElement("span", {
    className: "relative flex max-w-full flex-col items-center rounded-xl border-2 border-sky-300 bg-white p-0.5 shadow-[0_2px_10px_rgba(0,0,0,.5)]"
  }, React.createElement("img", {
    src: multiStampFaceSrc(stamp.sf) || undefined,
    alt: "",
    draggable: false,
    decoding: "async",
    className: "block h-12 w-12 rounded-lg object-cover landscape:h-10 landscape:w-10"
  }), React.createElement("b", {
    className: "block max-w-full truncate text-[10px] font-black leading-tight text-slate-900"
  }, text), React.createElement("i", {
    "aria-hidden": "true",
    className: "absolute -bottom-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-sky-300 bg-white"
  })));
  return React.createElement("span", {
    "data-rhythm-multi-chat-bubble": true,
    "data-rhythm-multi-result-bubble": true,
    className: "pointer-events-none absolute inset-x-0 bottom-0 flex justify-center"
  }, React.createElement("span", {
    className: "relative max-w-full rounded-xl border-2 border-sky-300 bg-white px-1.5 py-0.5 text-center text-[11px] font-black leading-tight text-slate-900 shadow-[0_2px_10px_rgba(0,0,0,.5)] landscape:text-xs",
    style: JA_WRAP_STYLE
  }, React.createElement("span", {
    className: "line-clamp-2 [@media(orientation:portrait)_and_(min-height:700px)]:line-clamp-3"
  }, jaWrap(text)), React.createElement("i", {
    "aria-hidden": "true",
    className: "absolute -bottom-[6px] left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-sky-300 bg-white"
  })));
}
const RHYTHM_MULTI_PRESENCE_PENDING = {
  call: '',
  invite: '',
  at: 0
};
const rhythmMultiTakePresencePending = () => {
  const p = RHYTHM_MULTI_PRESENCE_PENDING;
  const fresh = Date.now() - p.at < 60000;
  const out = fresh ? {
    call: p.call,
    invite: p.invite
  } : {
    call: '',
    invite: ''
  };
  p.call = '';
  p.invite = '';
  p.at = 0;
  return out;
};
const rhythmBeatAssistantFace = id => {
  try {
    const who = typeof assistantById === 'function' ? assistantById(id) : null;
    return who && typeof assistantFaceSrc === 'function' ? assistantFaceSrc(who, 'happy') || '' : '';
  } catch (_) {
    return '';
  }
};
const RHYTHM_BEAT_PRESENCE_KIND = Object.freeze({
  room: {
    tag: '🏠 部屋あり',
    color: '#34d399'
  },
  here: {
    tag: '💌 誘える',
    color: '#38bdf8'
  },
  busy: {
    tag: '🎮 部屋で遊び中',
    color: '#a78bfa'
  },
  private: {
    tag: '🔑 プライベート中',
    color: '#fbbf24'
  }
});
const rhythmBeatFriendFramed = (f, resolve) => !!(f && typeof ProfileAvatar === 'function' && typeof resolve === 'function');
const rhythmBeatFriendFrameId = f => f && f.profileFrame && f.profileFrame !== 'none' ? f.profileFrame : null;
const rhythmBeatFriendFace = f => React.createElement("span", {
  className: "grid h-full w-full place-items-center rounded-full bg-slate-800 text-xs",
  "aria-hidden": "true"
}, "🙂");
function RhythmBeatPresenceStrip({
  assistants = [],
  friends = [],
  onPick,
  resolveIconUrl
}) {
  const face = (src, color, label, who) => React.createElement("span", {
    "data-rhythm-beat-presence-face": who,
    className: `relative block h-11 w-11 overflow-hidden border-2 bg-slate-900 ${who === 'assistant' ? 'rounded-full' : 'rounded-lg'}`,
    style: {
      borderColor: color
    }
  }, src ? React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    className: "h-full w-full object-cover"
  }) : React.createElement("span", {
    className: "grid h-full w-full place-items-center text-lg",
    "aria-hidden": "true"
  }, label));
  return React.createElement("section", {
    "data-rhythm-beat-presence": true,
    className: "rounded-2xl border-[1.5px] border-amber-300/60 bg-gradient-to-r from-indigo-950/95 to-slate-900/95 px-2.5 py-2"
  }, React.createElement("div", {
    className: "flex items-center gap-1.5 text-[11px] font-black text-amber-200"
  }, React.createElement("span", {
    className: "min-w-0 break-keep truncate"
  }, "🎵 いまモンヒロビートにいる人"), React.createElement("small", {
    className: "ml-auto text-[10.5px] font-bold text-slate-200 max-[359px]:text-[9.5px]"
  }, "押すと一緒に遊べる所")), assistants.length > 0 && React.createElement("div", {
    "data-rhythm-beat-presence-group": "assistant",
    className: "mt-1.5"
  }, React.createElement("h4", {
    className: "text-[10px] font-black text-pink-300"
  }, "🤖 助手 ", React.createElement("small", {
    className: "text-[9px] font-bold text-slate-300"
  }, "練習中・券なしで呼べる")), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-2 pb-0.5"
  }, assistants.map(a => React.createElement("button", {
    key: `a-${a.id}`,
    type: "button",
    "data-rhythm-beat-presence-assistant": a.id,
    onClick: () => onPick({
      kind: 'assistant',
      id: a.id
    }),
    className: "flex w-[58px] shrink-0 flex-col items-center rounded-xl bg-pink-500/10 pt-1 text-center active:scale-95"
  }, face(rhythmBeatAssistantFace(a.id), '#f472b6', '🎤', 'assistant'), React.createElement("b", {
    "data-rhythm-beat-presence-mark": "assistant",
    className: "mt-0.5 block whitespace-nowrap rounded bg-pink-300 px-1 text-[8px] font-black leading-tight text-slate-950"
  }, "助手"), React.createElement("b", {
    className: "mt-0.5 block w-full truncate text-[10px] font-black leading-tight text-white"
  }, a.name), React.createElement("small", {
    className: "block whitespace-nowrap text-[8.5px] font-black text-pink-300"
  }, "🎤 呼べる"))))), friends.length > 0 && React.createElement("div", {
    "data-rhythm-beat-presence-group": "friend",
    className: `mt-1.5 ${assistants.length > 0 ? 'border-t border-white/15 pt-1.5' : ''}`
  }, React.createElement("h4", {
    className: "text-[10px] font-black text-sky-300"
  }, "👥 フレンド ", React.createElement("small", {
    className: "text-[9px] font-bold text-slate-300"
  }, "プレイヤー")), React.createElement("div", {
    className: "mt-1 flex flex-wrap gap-2 pb-0.5"
  }, friends.map(f => {
    const k = RHYTHM_BEAT_PRESENCE_KIND[f.kind] || RHYTHM_BEAT_PRESENCE_KIND.here;
    return React.createElement("button", {
      key: `f-${f.otherId}`,
      type: "button",
      "data-rhythm-beat-presence-friend": f.otherId,
      "data-rhythm-beat-presence-kind": f.kind,
      onClick: () => onPick({
        kind: 'friend',
        id: f.otherId
      }),
      className: "flex w-[58px] shrink-0 flex-col items-center rounded-xl bg-sky-500/10 pt-1 text-center active:scale-95"
    }, rhythmBeatFriendFramed(f, resolveIconUrl) ? React.createElement("span", {
      "data-rhythm-beat-presence-face": "friend",
      "data-rhythm-beat-presence-framed": rhythmBeatFriendFrameId(f) || undefined,
      className: "block h-11 w-11 shrink-0"
    }, React.createElement(ProfileAvatar, {
      src: f.icon ? resolveIconUrl(f.icon) : '',
      id: f.icon,
      frameId: rhythmBeatFriendFrameId(f),
      small: true,
      fit: true,
      alt: "",
      className: "h-11 w-11",
      fallback: rhythmBeatFriendFace(f)
    })) : face(f.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(f.icon) : '', k.color, '🙂', 'friend'), React.createElement("b", {
      "data-rhythm-beat-presence-mark": "friend",
      className: "mt-0.5 block whitespace-nowrap rounded bg-sky-300 px-1 text-[8px] font-black leading-tight text-slate-950"
    }, "フレンド"), React.createElement("b", {
      className: "mt-0.5 block w-full truncate text-[10px] font-black leading-tight text-white"
    }, f.userName), React.createElement("small", {
      className: "block whitespace-nowrap text-[8.5px] font-black",
      style: {
        color: k.color
      }
    }, k.tag));
  }))));
}
function RhythmBeatVisitorFaces({
  assistants = [],
  friends = [],
  max = 3,
  size = 26,
  where = '',
  names = false,
  onPick,
  onMore,
  resolveIconUrl,
  className = ''
}) {
  const items = [...assistants.map(a => ({
    kind: 'assistant',
    id: a.id,
    name: a.name,
    src: rhythmBeatAssistantFace(a.id),
    color: '#f472b6'
  })), ...friends.map(f => ({
    kind: 'friend',
    id: f.otherId,
    name: f.userName,
    f,
    src: f.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(f.icon) : '',
    color: (RHYTHM_BEAT_PRESENCE_KIND[f.kind] || RHYTHM_BEAT_PRESENCE_KIND.here).color
  }))];
  if (!items.length) return null;
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  const tap = fn => e => {
    e.stopPropagation();
    e.preventDefault();
    if (typeof Audio_ !== 'undefined' && Audio_.fgSe) Audio_.fgSe.tap();
    fn();
  };
  const key = fn => e => {
    if (e.key === 'Enter' || e.key === ' ') tap(fn)(e);
  };
  const px = `${size}px`;
  return React.createElement("span", {
    "data-rhythm-beat-visitors": where,
    className: `flex items-center ${className}`,
    onClick: e => e.stopPropagation()
  }, shown.map(it => React.createElement("span", {
    key: `${it.kind}-${it.id}`,
    role: "button",
    tabIndex: 0,
    "aria-label": `${it.kind === 'assistant' ? '助手' : 'フレンド'} ${it.name}`,
    "data-rhythm-beat-visitor": it.kind,
    "data-rhythm-beat-visitor-id": it.id,
    "data-rhythm-beat-visitor-kind": it.kind === 'friend' ? it.f.kind : 'practice',
    onClick: tap(() => onPick({
      kind: it.kind,
      id: it.id
    })),
    onKeyDown: key(() => onPick({
      kind: it.kind,
      id: it.id
    })),
    className: `relative shrink-0 cursor-pointer active:scale-90 ${names ? 'flex flex-col items-center' : 'block'}`,
    style: names ? {
      width: `${size + 18}px`
    } : {
      width: px,
      height: px
    }
  }, React.createElement("span", {
    className: "relative block shrink-0",
    style: {
      width: px,
      height: px
    }
  }, it.kind === 'friend' && rhythmBeatFriendFramed(it.f, resolveIconUrl) ? React.createElement("span", {
    "data-rhythm-beat-presence-face": "friend",
    "data-rhythm-beat-presence-framed": rhythmBeatFriendFrameId(it.f) || undefined,
    className: "block h-full w-full"
  }, React.createElement(ProfileAvatar, {
    src: it.src,
    id: it.f.icon,
    frameId: rhythmBeatFriendFrameId(it.f),
    small: true,
    fit: true,
    alt: "",
    className: "h-full w-full",
    fallback: rhythmBeatFriendFace(it.f)
  })) : React.createElement("span", {
    "data-rhythm-beat-presence-face": it.kind,
    className: `block h-full w-full overflow-hidden border-2 bg-slate-900 shadow ${it.kind === 'assistant' ? 'rounded-full' : 'rounded-md'}`,
    style: {
      borderColor: it.color
    }
  }, it.src ? React.createElement("img", {
    src: it.src,
    alt: "",
    draggable: false,
    className: "h-full w-full object-cover"
  }) : React.createElement("span", {
    className: "grid h-full w-full place-items-center text-xs",
    "aria-hidden": "true"
  }, "🙂"))), names && React.createElement("b", {
    "data-rhythm-beat-visitor-name": true,
    className: "block w-full truncate text-center text-[8px] font-black leading-[9px] text-slate-950"
  }, it.name))), rest > 0 && React.createElement("span", {
    role: "button",
    tabIndex: 0,
    "data-rhythm-beat-visitors-more": where,
    "aria-label": `ほか${rest}人を見る`,
    onClick: tap(onMore),
    onKeyDown: key(onMore),
    className: "grid shrink-0 cursor-pointer place-items-center rounded-full border-2 border-white/70 bg-slate-900/90 text-[10px] font-black text-white active:scale-90",
    style: {
      width: px,
      height: px
    }
  }, "+", rest));
}
function RhythmFreeCardPeople({
  assistants = [],
  friends = [],
  max = 3,
  onPick,
  onMore,
  resolveIconUrl
}) {
  const items = [...assistants.map(a => ({
    kind: 'assistant',
    id: a.id,
    name: a.name,
    src: rhythmBeatAssistantFace(a.id),
    color: '#f472b6'
  })), ...friends.map(f => ({
    kind: 'friend',
    id: f.otherId,
    name: f.userName,
    f,
    src: f.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(f.icon) : '',
    color: (RHYTHM_BEAT_PRESENCE_KIND[f.kind] || RHYTHM_BEAT_PRESENCE_KIND.here).color
  }))];
  if (!items.length) return null;
  const shown = items.slice(0, max);
  const rest = items.length - shown.length;
  const tap = fn => e => {
    e.stopPropagation();
    e.preventDefault();
    if (typeof Audio_ !== 'undefined' && Audio_.fgSe) Audio_.fgSe.tap();
    fn();
  };
  const key = fn => e => {
    if (e.key === 'Enter' || e.key === ' ') tap(fn)(e);
  };
  return React.createElement("span", {
    "data-rhythm-free-people": true,
    "data-rhythm-beat-visitors": "free",
    className: "relative z-10 block w-full min-w-0",
    onClick: e => e.stopPropagation()
  }, React.createElement("small", {
    "data-rhythm-free-people-head": true,
    className: "block text-[10px] font-bold leading-tight"
  }, "モンヒロビートにいる人"), React.createElement("span", {
    className: "mt-1 flex min-w-0 flex-wrap gap-1"
  }, shown.map(it => React.createElement("span", {
    key: `${it.kind}-${it.id}`,
    role: "button",
    tabIndex: 0,
    "aria-label": `${it.kind === 'assistant' ? '助手' : 'フレンド'} ${it.name}`,
    "data-rhythm-beat-visitor": it.kind,
    "data-rhythm-beat-visitor-id": it.id,
    "data-rhythm-beat-visitor-kind": it.kind === 'friend' ? it.f.kind : 'practice',
    onClick: tap(() => onPick({
      kind: it.kind,
      id: it.id
    })),
    onKeyDown: key(() => onPick({
      kind: it.kind,
      id: it.id
    })),
    "data-rhythm-free-person": true,
    className: "flex min-h-[32px] min-w-0 max-w-full cursor-pointer items-center gap-1 rounded-lg border py-0.5 pl-0.5 pr-1.5 active:translate-y-px",
    style: {
      borderColor: it.color
    }
  }, React.createElement("span", {
    className: "relative block h-6 w-6 shrink-0"
  }, it.kind === 'friend' && rhythmBeatFriendFramed(it.f, resolveIconUrl) ? React.createElement("span", {
    "data-rhythm-beat-presence-face": "friend",
    "data-rhythm-beat-presence-framed": rhythmBeatFriendFrameId(it.f) || undefined,
    className: "block h-full w-full"
  }, React.createElement(ProfileAvatar, {
    src: it.src,
    id: it.f.icon,
    frameId: rhythmBeatFriendFrameId(it.f),
    small: true,
    fit: true,
    alt: "",
    className: "h-full w-full",
    fallback: rhythmBeatFriendFace(it.f)
  })) : React.createElement("span", {
    "data-rhythm-beat-presence-face": it.kind,
    className: `block h-full w-full overflow-hidden border bg-slate-900 ${it.kind === 'assistant' ? 'rounded-full' : 'rounded-md'}`,
    style: {
      borderColor: it.color
    }
  }, it.src ? React.createElement("img", {
    src: it.src,
    alt: "",
    draggable: false,
    className: "h-full w-full object-cover"
  }) : null)), React.createElement("b", {
    "data-rhythm-beat-visitor-name": true,
    className: "min-w-0 text-[11px] font-black leading-[13px]"
  }, it.name))), rest > 0 && React.createElement("span", {
    role: "button",
    tabIndex: 0,
    "data-rhythm-beat-visitors-more": "free",
    "aria-label": `ほか${rest}人を見る`,
    onClick: tap(onMore),
    onKeyDown: key(onMore),
    "data-rhythm-free-person-more": true,
    className: "flex min-h-[32px] shrink-0 cursor-pointer items-center rounded-lg border px-1.5 text-[11px] font-black active:translate-y-px"
  }, "ほか", rest, "人")));
}
function RhythmBeatPresenceList({
  open,
  assistants,
  friends,
  onPick,
  onClose,
  resolveIconUrl
}) {
  if (!open) return null;
  return React.createElement("div", {
    className: "absolute inset-0 z-[85400] flex items-end justify-center p-3 landscape:items-center",
    "data-rhythm-beat-presence-list": true
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-slate-950/70",
    onClick: onClose
  }), React.createElement("div", {
    className: "relative w-full max-w-sm space-y-2"
  }, React.createElement(RhythmBeatPresenceStrip, {
    assistants: assistants,
    friends: friends,
    onPick: onPick,
    resolveIconUrl: resolveIconUrl
  }), React.createElement("button", {
    type: "button",
    "data-rhythm-beat-presence-list-close": true,
    className: "block w-full rounded-xl bg-slate-700 py-2.5 text-sm font-black text-white active:scale-[.98]",
    onClick: onClose
  }, "閉じる")));
}
function RhythmBeatPresenceSheet({
  pick,
  friend = null,
  onClose,
  onCallAssistant,
  onJoinRoom,
  onInvite,
  resolveIconUrl
}) {
  if (!pick) return null;
  const isAssistant = pick.kind === 'assistant';
  const who = isAssistant && typeof assistantById === 'function' ? assistantById(pick.id) : null;
  const name = isAssistant ? who && who.name || '助手' : friend && friend.userName || 'フレンド';
  const k = !isAssistant && friend ? RHYTHM_BEAT_PRESENCE_KIND[friend.kind] || RHYTHM_BEAT_PRESENCE_KIND.here : null;
  const src = isAssistant ? rhythmBeatAssistantFace(pick.id) : friend && friend.icon && typeof resolveIconUrl === 'function' ? resolveIconUrl(friend.icon) : '';
  const title = isAssistant ? `${name} は いま練習中` : friend && friend.kind === 'room' ? `${name} さんが部屋を開いています` : friend && friend.kind === 'busy' ? `${name} さんは部屋で遊び中` : friend && friend.kind === 'private' ? `${name} さんは合言葉の部屋にいます` : `${name} さんが いまモンヒロビートにいます`;
  const sub = isAssistant ? 'モンヒロビートにいるあいだは券なし' : friend && friend.kind === 'room' && friend.room ? `フリーマッチ ${friend.room.n}/${RHYTHM_MULTI_ROOM_MAX}人${friend.room.ph === 'select' ? '・曲選び中' : '・待合い'}` : k ? k.tag : '';
  const line = isAssistant ? 'フリーマッチかプライベートの部屋で「呼ぶ」と、セッション券なしで一緒に演奏できます(何曲でも)。ソロライブには来られません。' : friend && friend.kind === 'room' ? '「入る」で、その部屋へ入れます。' : friend && friend.kind === 'busy' ? '合言葉の部屋か、演奏中の部屋にいるので、いまは入れません。部屋に誘ってもらうか、終わってから誘ってみましょう。' : friend && friend.kind === 'private' ? '合言葉(プライベート)の部屋にいるので、いまは入れません。合言葉を教えてもらうか、終わってから誘ってみましょう。' : '部屋を作って 💌 で誘うと、一緒に遊べます。';
  const action = isAssistant ? {
    label: '部屋を作って呼ぶ',
    go: () => onCallAssistant(pick.id)
  } : friend && friend.kind === 'room' && friend.room ? {
    label: '入る',
    go: () => onJoinRoom(friend.room.code)
  } : friend && friend.kind === 'here' ? {
    label: '部屋を作って誘う',
    go: () => onInvite(pick.id)
  } : null;
  const accent = isAssistant ? '#f472b6' : k ? k.color : '#38bdf8';
  return React.createElement("div", {
    className: "absolute inset-0 z-[85500] flex items-end justify-center p-3 landscape:items-center",
    "data-rhythm-beat-presence-sheet": pick.kind
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-slate-950/70",
    onClick: onClose
  }), React.createElement("div", {
    className: "relative w-full max-w-sm rounded-2xl border-2 bg-slate-900 p-3.5 text-white shadow-2xl",
    style: {
      borderColor: accent
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2.5"
  }, !isAssistant && rhythmBeatFriendFramed(friend, resolveIconUrl) ? React.createElement("span", {
    "data-rhythm-beat-presence-sheet-framed": rhythmBeatFriendFrameId(friend) || 'none',
    className: "block h-[52px] w-[52px] shrink-0"
  }, React.createElement(ProfileAvatar, {
    src: src,
    id: friend.icon,
    frameId: rhythmBeatFriendFrameId(friend),
    fit: true,
    alt: "",
    className: "h-[52px] w-[52px]",
    fallback: rhythmBeatFriendFace(friend)
  })) : React.createElement("span", {
    className: "block h-[52px] w-[52px] shrink-0 overflow-hidden rounded-full border-2 bg-slate-950",
    style: {
      borderColor: accent
    }
  }, src ? React.createElement("img", {
    src: src,
    alt: "",
    draggable: false,
    className: "h-full w-full object-cover"
  }) : React.createElement("span", {
    className: "grid h-full w-full place-items-center text-xl",
    "aria-hidden": "true"
  }, "🙂")), React.createElement("span", {
    className: "min-w-0 flex-1 leading-tight"
  }, React.createElement("b", {
    "data-rhythm-beat-presence-sheet-mark": isAssistant ? 'assistant' : 'friend',
    className: `mb-0.5 inline-block rounded px-1 text-[9px] font-black leading-tight text-slate-950 ${isAssistant ? 'bg-pink-300' : 'bg-sky-300'}`
  }, isAssistant ? '🤖 助手' : '👥 フレンド'), React.createElement("b", {
    className: "block text-[14px] font-black",
    style: JA_WRAP_STYLE
  }, jaWrap(title)), sub && React.createElement("small", {
    className: "mt-0.5 block text-[11px] font-bold text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap(sub)))), React.createElement("p", {
    "data-rhythm-beat-presence-line": true,
    className: "mt-2.5 rounded-xl bg-slate-800 px-2.5 py-2 text-[12px] font-bold leading-relaxed text-slate-100",
    style: JA_WRAP_STYLE
  }, jaWrap(line)), React.createElement("div", {
    className: `mt-2.5 grid gap-2 ${action ? 'grid-cols-2' : 'grid-cols-1'}`
  }, React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "min-h-[44px] rounded-xl border border-white/20 text-sm font-black"
  }, "閉じる"), action && React.createElement("button", {
    type: "button",
    "data-rhythm-beat-presence-go": true,
    onClick: action.go,
    className: "min-h-[44px] rounded-xl bg-gradient-to-r from-pink-600 to-violet-600 text-sm font-black"
  }, action.label))));
}
function RhythmMultiLobbyCount() {
  const [count, setCount] = React.useState(null);
  React.useEffect(() => RHYTHM_MULTI.watchLobby('free', people => setCount(people)), []);
  return (React.createElement("small", {
      "data-rhythm-multi-lobby-count": true,
      className: "block truncate pr-2.5 text-[10px] font-black leading-tight text-slate-950/80 max-[359px]:text-[8.5px]"
    }, count == null ? '待っている人を数えています…' : count > 0 ? `いま${count}人が待っています` : 'いま待っている人はいません')
  );
}
const RHYTHM_MULTI_FREE_LOBBY_LOOK = `/* フリーマッチの窓だけ。入口の札・対戦中・プライベート・観戦画面には適用しない。 */
[data-rhythm-mode-free-sheet]{
  --fl-ink:#f2edff;--fl-muted:#cac1dd;--fl-rule:#625672;--fl-accent:#a8f0ff;--fl-gold:#f2d7a6;
  color:var(--fl-ink);background:#151126;border-color:#827399;border-radius:3px 3px 0 0;
  box-shadow:0 -4px #262039;gap:10px;padding-inline:clamp(12px,4vw,18px);overscroll-behavior:contain;
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head]{
  min-width:0;padding-bottom:8px;border-bottom:1px solid var(--fl-rule);
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head] b{font-size:19px;color:var(--fl-ink)}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head] small{font-size:11px;color:var(--fl-muted)}
[data-rhythm-mode-free-sheet] button:focus-visible{outline:2px solid var(--fl-accent);outline-offset:-3px;}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-head] > button,
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-back]{
  min-width:65px;min-height:44px;border:1px solid #75688c;border-radius:2px;background:#231c36;color:var(--fl-ink);
  box-shadow:inset 0 -2px #171225;
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions]{gap:7px}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button{
  min-height:52px;padding:7px 10px;gap:10px;border:1px solid #75688c;border-radius:2px;
  border-inline-start:3px solid #847499;background:#211b34;box-shadow:inset 0 -2px #171225;
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button[aria-disabled="true"]{opacity:.6}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button[data-rhythm-multi-free-create-hot],
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-create]{
  color:var(--fl-ink);background:#392951;border:1px solid #9776b4;border-inline-start:3px solid #c8a4ed;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-free-list-open]:has([data-rhythm-multi-free-room-count]:not([data-rhythm-multi-free-room-count=""]):not([data-rhythm-multi-free-room-count="0"])){
  background:#203144;border-inline-start-color:var(--fl-accent);
}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button > span:first-child{width:25px;flex:none;text-align:center;font-size:17px}
[data-rhythm-mode-free-sheet] [data-monbeat-lobby-actions] > button small:not([data-rhythm-multi-free-room-count]){color:var(--fl-muted)}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-free-room-count]{min-width:0;flex-wrap:wrap;font-size:11px;line-height:1.35}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-free-room-count] > span:not([class="flex"]){color:var(--fl-gold)}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list]{gap:8px;min-width:0}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > div:first-child{gap:10px}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > div:first-child > b{color:var(--fl-ink)}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > p{
  color:var(--fl-muted);font-size:12px;line-height:1.4;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-empty]{
  border-radius:2px;border-color:#857893;background:#211a33;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list] > ul{
  min-width:0;gap:0;border-top:1px solid var(--fl-rule);
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row]{
  display:grid;grid-template-columns:36px minmax(0,1fr) max-content max-content max-content;
  border-bottom:1px solid var(--fl-rule);border-radius:0;background:#1c172e;gap:6px;padding:6px 4px;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row]:not(:has([data-rhythm-multi-room-watch])){
  grid-template-columns:36px minmax(0,1fr) max-content max-content;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row] > span:nth-child(2) > *{
  white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row] > span:nth-child(2) > small{
  color:var(--fl-muted);font-weight:600;line-height:1.35;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-row] > span:nth-child(3){
  background:none;color:var(--fl-accent);border-inline-start:1px solid var(--fl-rule);
  border-radius:0;padding:2px 0 2px 5px;font-variant-numeric:tabular-nums;white-space:nowrap;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-watch],
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-join],
[data-rhythm-mode-free-sheet] [data-rhythm-watch-open],
[data-rhythm-mode-free-sheet] [data-rhythm-free-friend-join],
[data-rhythm-mode-free-sheet] [data-rhythm-free-friend-invite]{
  min-width:44px;min-height:44px;border:1px solid #6d89a7;border-radius:2px;color:var(--fl-ink);background:#253a52;padding-inline:6px;
}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-watch],
[data-rhythm-mode-free-sheet] [data-rhythm-watch-open]{
  border-color:#92774d;background:#342338;color:var(--fl-gold);
}
[data-rhythm-mode-free-sheet] [data-rhythm-watch-rooms],
[data-rhythm-mode-free-sheet] [data-rhythm-free-friends]{
  border:0;border-inline-start:2px solid #9b855a;border-bottom:1px solid var(--fl-rule);
  border-radius:2px;background:#21192f;padding-inline:8px;
}
[data-rhythm-mode-free-sheet] [data-rhythm-free-friends]{border-inline-start-color:#85c3ad}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-room-list-create]{border-radius:2px}
[data-rhythm-mode-free-sheet] [data-rhythm-multi-message]{
  border-inline-start:2px solid #d98c9d;padding:5px 8px;background:#402538;color:#ffd1d9;
}
@media (orientation:landscape){
  [data-rhythm-mode-free-sheet]{border-radius:3px;box-shadow:-4px 0 #262039}
}`;
function RhythmMultiRoomList({
  onJoin,
  onWatch = null,
  onCreate,
  onBack,
  resolveIconUrl
}) {
  const [list, setList] = React.useState(null);
  React.useEffect(() => RHYTHM_MULTI.watchRooms('free', setList), []);
  return React.createElement("div", {
    "data-rhythm-multi-room-list": list ? list.length : '',
    className: "flex flex-col gap-2"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-multi-room-list-back": true,
    onClick: onBack,
    className: "min-h-[44px] shrink-0 rounded-xl bg-slate-800 px-3 text-xs font-black"
  }, "← 戻る"), React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-base font-black text-white"
  }, "部屋に入る")), React.createElement("p", {
    className: "text-[11px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('いま人を待っている部屋です。自動で新しくなります')), list == null ? React.createElement("p", {
    className: "px-1 py-2 text-[12px] font-bold text-slate-300"
  }, "部屋を探しています…") : list.length === 0 ? React.createElement("p", {
    "data-rhythm-multi-room-list-empty": true,
    className: "rounded-xl border border-dashed border-slate-500/60 p-3 text-left text-[12px] font-bold leading-snug text-slate-300",
    style: JA_WRAP_STYLE
  }, jaWrap('いま開いている部屋はありません。部屋を作って待ってみましょう')) : React.createElement("ul", {
    className: "flex flex-col gap-1.5"
  }, list.map(r => React.createElement("li", {
    key: r.code,
    "data-rhythm-multi-room-row": r.code,
    className: "flex items-center gap-2 rounded-xl bg-slate-800/80 px-2 py-1.5"
  }, React.createElement("span", {
    className: "h-9 w-9 shrink-0"
  }, React.createElement(RhythmMultiAvatar, {
    m: {
      icon: r.hi
    },
    resolveIconUrl: resolveIconUrl,
    sizeClass: "h-9 w-9",
    small: true
  })), React.createElement("span", {
    className: "min-w-0 flex-1 leading-tight"
  }, React.createElement("b", {
    className: "block truncate text-[13px] font-black text-white"
  }, r.hn ? `${r.hn} の部屋` : `部屋 ${r.code}`), React.createElement("small", {
    className: "block truncate text-[10px] font-bold text-slate-400"
  }, [r.hr > 0 ? `ブリーダーLv.${r.hr}` : '', r.ph === 'select' ? '曲選び中' : '待っています'].filter(Boolean).join(' ・ '))), React.createElement("span", {
    className: "shrink-0 rounded-md bg-cyan-800/70 px-1.5 py-0.5 text-[10px] font-black text-cyan-100"
  }, r.n, "/", RHYTHM_MULTI_ROOM_MAX, "人"), onWatch && React.createElement("button", {
    type: "button",
    "data-rhythm-multi-room-watch": r.code,
    onClick: () => onWatch(r.code),
    className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-lg bg-amber-500 px-2.5 text-[13px] font-black text-slate-950 active:scale-[.97]"
  }, "観戦"), React.createElement("button", {
    type: "button",
    "data-rhythm-multi-room-join": r.code,
    onClick: () => onJoin(r.code),
    className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-lg bg-sky-600 px-3 text-[13px] font-black active:scale-[.97]"
  }, "入る")))), React.createElement("button", {
    type: "button",
    "data-rhythm-multi-room-list-create": true,
    onClick: onCreate,
    className: "min-h-[48px] w-full rounded-xl bg-gradient-to-b from-fuchsia-500 to-violet-700 text-sm font-black active:scale-[.98]"
  }, "🏠 部屋を作る"));
}
function RhythmMultiAloneHint({
  alone,
  onLeave
}) {
  const [since, setSince] = React.useState(() => Date.now());
  const [, tick] = React.useState(0);
  React.useEffect(() => {
    if (alone) setSince(Date.now());
  }, [alone]);
  React.useEffect(() => {
    const t = setInterval(() => tick(n => n + 1), 1000);
    return () => clearInterval(t);
  }, []);
  if (!alone || Date.now() - since < RHYTHM_MULTI_ALONE_HINT_MS) return null;
  return React.createElement("div", {
    "data-rhythm-multi-alone-hint": true,
    className: "mt-1.5 rounded-xl border border-amber-300/40 bg-amber-950/40 p-2 text-[11px] font-bold leading-snug text-amber-100"
  }, "いまはメンバーが集まりにくいようです。このまま待つか、フレンドとプライベートルームで遊ぶのもおすすめです。", onLeave && React.createElement("button", {
    type: "button",
    onClick: onLeave,
    className: "mt-1 block min-h-[36px] w-full rounded-lg bg-slate-700 text-[11px] font-black"
  }, "モード選びへ戻る"));
}
let rhythmMultiPendingInvite = null;
const MH_ROOM_LINK_KEY = 'mh_pending_room_link_v1';
const MH_ROOM_LINK_PARAMS = Object.freeze({
  beat: 'beatRoom',
  card: 'cardRoom'
});
const MH_ROOM_LINK_TTL_MS = 3 * 60 * 60 * 1000;
const MH_PRODUCTION_URL = 'https://aknkakykhk-maker.github.io/monhero/';
const mhRoomLinkUrl = (kind, code) => {
  const param = MH_ROOM_LINK_PARAMS[kind];
  const c = rhythmMultiNormalizeCode(code);
  if (!param || !c) return '';
  let base = MH_PRODUCTION_URL;
  try {
    if (typeof window !== 'undefined' && /^https?:$/.test(window.location.protocol)) base = `${window.location.origin}${window.location.pathname}`;
  } catch (_) {}
  return `${base}?${param}=${encodeURIComponent(c)}`;
};
const mhRoomLinkFromSearch = search => {
  const text = String(search || '');
  for (const kind of Object.keys(MH_ROOM_LINK_PARAMS)) {
    const m = text.match(new RegExp(`[?&]${MH_ROOM_LINK_PARAMS[kind]}=([^&#]*)`));
    if (!m) continue;
    let raw = m[1];
    try {
      raw = decodeURIComponent(raw);
    } catch (_) {
      continue;
    }
    const code = rhythmMultiNormalizeCode(raw);
    if (code) return {
      kind,
      code
    };
  }
  return null;
};
const mhNormalizeRoomLink = (v, now = Date.now()) => {
  if (!v || typeof v !== 'object' || !MH_ROOM_LINK_PARAMS[v.kind]) return null;
  const code = rhythmMultiNormalizeCode(v.code);
  const at = Number(v.at);
  if (!code || !Number.isFinite(at) || at > now + 60000 || now - at > MH_ROOM_LINK_TTL_MS) return null;
  return {
    kind: v.kind,
    code,
    at
  };
};
const mhBeatRoomLinkRequest = code => {
  rhythmMultiPendingInvite = {
    roomCode: rhythmMultiNormalizeCode(code),
    link: true
  };
};
let rhythmMultiLastRoom = null;
const RHYTHM_MULTI_REJOIN_MS = 10 * 60 * 1000;
const rhythmMultiRejoinTarget = (now = Date.now()) => {
  const r = rhythmMultiLastRoom;
  if (!r || !r.code || !(now - r.at >= 0 && now - r.at < RHYTHM_MULTI_REJOIN_MS)) return null;
  return r.mode === 'private' ? null : r;
};
function RhythmInviteHomeBar({
  show = false,
  onAccept = null
}) {
  const [invites, setInvites] = React.useState([]);
  const [names, setNames] = React.useState({});
  const [dismissed, setDismissed] = React.useState(() => new Set());
  const active = !!show && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.friends === true;
  React.useEffect(() => {
    if (!active) {
      setInvites([]);
      return undefined;
    }
    let alive = true;
    let selfId = '';
    let roster = null;
    const poll = async () => {
      try {
        if (RHYTHM_MULTI.view()) {
          if (alive) setInvites([]);
          return;
        }
        if (!selfId) selfId = await ensureBreederId();
        if (!selfId || !alive) return;
        if (!roster) {
          roster = await sbFetchFriendRoster(selfId);
          if (alive) setNames(Object.fromEntries((roster || []).map(f => [f.otherId, f.userName])));
        }
        const ids = new Set((roster || []).map(f => f.otherId));
        const list = await sbFetchRoomInvites(selfId, Date.now());
        if (alive) setInvites(list.filter(invite => ids.has(invite.senderId)));
      } catch (_) {}
    };
    poll();
    const timer = setInterval(poll, FRIEND_INVITE_POLL_MS);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [active]);
  const keyOf = invite => `${invite.senderId}:${invite.roomCode}:${invite.createdAt}`;
  const invite = invites.find(i => !dismissed.has(keyOf(i)) && Date.now() - i.createdAt <= FRIEND_INVITE_TTL_MS);
  if (!active || !invite) return null;
  const hide = () => setDismissed(prev => new Set([...prev, keyOf(invite)]));
  const bar = React.createElement("div", {
    className: "pointer-events-none fixed inset-x-0 top-0 z-[99000] flex justify-center px-2 pt-[max(env(safe-area-inset-top),6px)]"
  }, React.createElement("div", {
    "data-rhythm-invite-home-bar": true,
    className: "pointer-events-auto w-full max-w-md rounded-2xl border-2 border-pink-400 bg-pink-950/95 p-2.5 shadow-2xl"
  }, React.createElement("b", {
    className: "block truncate text-[13px] font-black text-white"
  }, "💌 ", names[invite.senderId] || 'フレンド', " から招待が届きました"), React.createElement("small", {
    className: "block text-[11px] font-bold text-pink-200"
  }, "モンヒロビートのマルチ"), React.createElement("div", {
    className: "mt-2 flex gap-2"
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-invite-home-accept": true,
    onClick: () => {
      rhythmMultiPendingInvite = invite;
      hide();
      if (onAccept) onAccept();
    },
    className: "min-h-[44px] flex-1 rounded-xl bg-pink-600 text-[14px] font-black text-white active:scale-[.98]"
  }, "入る"), React.createElement("button", {
    type: "button",
    "data-rhythm-invite-home-later": true,
    onClick: hide,
    className: "min-h-[44px] flex-1 rounded-xl bg-slate-700 text-[14px] font-black text-white active:scale-[.98]"
  }, "あとで"))));
  return typeof document !== 'undefined' && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(bar, document.body) : bar;
}
function RhythmMultiAwayBar({
  hidden = false,
  busy = false,
  onReturn = null
}) {
  const [view, setView] = React.useState(() => RHYTHM_MULTI.view());
  React.useEffect(() => RHYTHM_MULTI.subscribe(() => setView(RHYTHM_MULTI.view())), []);
  const seenRef = React.useRef(null);
  const [arrived, setArrived] = React.useState('');
  const others = view ? view.members.filter(m => !m.cpu && m.id !== view.selfId) : [];
  const othersKey = others.map(m => m.id).join(',');
  const shown = !!view && !hidden && !view.full;
  const roomWaiting = !!view && !view.full && (view.room ? view.room.phase : 'matching') === 'matching';
  const roomWaitingSetRef = React.useRef(false);
  React.useEffect(() => {
    if (typeof friendsSetRoomWaiting !== 'function') return;
    if (roomWaiting) {
      friendsSetRoomWaiting(true);
      roomWaitingSetRef.current = true;
    } else if (roomWaitingSetRef.current) {
      friendsSetRoomWaiting(false);
      roomWaitingSetRef.current = false;
    }
  }, [roomWaiting]);
  const inPrivate = !!view && view.mode === 'private';
  React.useEffect(() => {
    if (typeof friendsSetRoomPrivate !== 'function') return;
    friendsSetRoomPrivate(inPrivate);
  }, [inPrivate]);
  React.useEffect(() => {
    if (!shown) {
      seenRef.current = null;
      setArrived('');
      return;
    }
    if (!seenRef.current) {
      seenRef.current = new Set(others.map(m => m.id));
      return;
    }
    const fresh = others.find(m => !seenRef.current.has(m.id));
    others.forEach(m => seenRef.current.add(m.id));
    if (fresh) setArrived(rhythmMultiText(fresh.name, 20) || 'メンバー');
  }, [othersKey, shown]);
  if (!shown) return null;
  const phase = view.room ? view.room.phase : 'matching';
  const hot = !!arrived || phase !== 'matching';
  if (busy && !hot) return null;
  const text = arrived ? `${arrived}さんが来ました` : phase !== 'matching' ? '対戦が始まります' : `部屋で待っています(${view.members.length}/${RHYTHM_MULTI_ROOM_MAX}人)`;
  return React.createElement(MultiAwayBar, {
    text: text,
    hot: hot,
    busy: busy,
    onReturn: onReturn,
    onLeave: () => RHYTHM_MULTI.leave(),
    game: "beat"
  });
}
function MultiAwayBar({
  text,
  hot = false,
  busy = false,
  onReturn = null,
  onLeave = null,
  icon = '🎵',
  game = ''
}) {
  const leave = () => {
    if (onLeave && window.confirm('ルームを出ますか?')) onLeave();
  };
  return React.createElement("div", {
    "data-multi-away-bar": hot ? 'hot' : 'wait',
    "data-multi-away-game": game,
    className: "pointer-events-none fixed inset-x-0 top-0 z-[1000] flex justify-center px-2 pt-[max(var(--mh-sa-top),6px)]"
  }, React.createElement("div", {
    className: `pointer-events-auto flex w-full max-w-[420px] items-center gap-2 rounded-2xl border px-3 py-1.5 text-white shadow-lg ${hot ? 'border-amber-200/80 bg-fuchsia-800/95' : 'border-cyan-300/50 bg-slate-900/95'}`
  }, React.createElement("span", {
    className: `min-w-0 flex-1 text-[12px] font-black leading-snug ${hot ? 'animate-pulse' : ''}`,
    style: JA_WRAP_STYLE
  }, icon ? `${icon} ` : '', jaWrap(text)), busy ? React.createElement("small", {
    className: "shrink-0 text-[10px] font-bold text-amber-100"
  }, "終わったら戻れます") : React.createElement("button", {
    "data-multi-away-return": true,
    type: "button",
    onClick: () => onReturn && onReturn(),
    className: `min-h-[40px] shrink-0 rounded-xl px-3 text-[12px] font-black ${hot ? 'bg-amber-300 text-slate-950' : 'bg-cyan-400 text-slate-950'}`
  }, hot ? '対戦へ' : '戻る'), onLeave && React.createElement("button", {
    "data-multi-away-leave": true,
    type: "button",
    "aria-label": "ルームを出る",
    onClick: leave,
    className: "min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-slate-700 px-2.5 text-[11px] font-black"
  }, "部屋を出る")));
}
function RhythmMultiRecordSaver({
  entry
}) {
  React.useEffect(() => {
    if (!entry || !entry.round) return;
    let alive = true;
    (async () => {
      try {
        const saved = await storeGet(RHYTHM_MULTI_RECORD_KEY, null);
        if (!alive) return;
        const next = rhythmMultiAddRecord(saved, entry);
        if (next.lastRound === entry.round) await storeSet(RHYTHM_MULTI_RECORD_KEY, next);
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, [entry && entry.round]);
  return null;
}
const RHYTHM_MULTI_RECORD_LOOK = `/* モード選びから開く「記録」だけ。全国ランキング・リザルトには触れない。 */
[data-rhythm-mode-select] [data-rhythm-multi-record]{
 --rec-ink:#f2f1ff;
 --rec-muted:#c1bad4;
 --rec-cyan:#a8f0ff;
 --rec-gold:#f2d7a6;
 --rec-spine:#575077;
 --rec-rule:#403a55;
 --rec-panel:#151225;
 color:var(--rec-ink);background:#131025;
 border-color:#807296;border-radius:3px 3px 0 0;
 box-shadow:0 -4px 0 #26213b;
 padding-inline:clamp(12px,4vw,20px);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child{
 min-width:0;border-bottom:1px solid var(--rec-spine);padding:0 0 8px;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > h3{
 font-size:18px;font-weight:900;line-height:1.25;color:var(--rec-ink);text-shadow:none;text-wrap:pretty;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > button{
 min-width:65px;min-height:44px;
 border:1px solid #6b6081;border-radius:1px;background:#1d1833;color:#f1ecfa;
 box-shadow:inset 0 -2px #0f0b21;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > button:active{
 box-shadow:inset 0 -1px #0f0b21;background:#322746;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:first-child > button:focus-visible{
 outline:2px solid var(--rec-cyan);outline-offset:-3px;
}
/* ４枚の同じカードを、一枚の集計面に。左の３項目は目盛、最高ランクを右に大きく。 */
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2){
 display:grid;grid-template-columns:minmax(0,1fr) minmax(74px,.52fr);
 grid-template-rows:repeat(3,minmax(25px,auto));column-gap:10px;row-gap:0;
 padding:7px 8px 7px 10px;margin:9px 0 0;text-align:start;
 background:#201a34;border-inline-start:2px solid #9b91ba;border-bottom:1px solid var(--rec-spine);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div{
 min-width:0;display:flex;justify-content:space-between;align-items:baseline;gap:6px;
 padding:3px 3px 3px 1px;border-radius:0;background:none;border-bottom:1px solid #48415d;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div:nth-child(4){border-bottom:0}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) small{
 white-space:nowrap;font-size:11px;font-weight:700;line-height:1.25;color:var(--rec-muted);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) b{
 min-width:0;color:var(--rec-ink);font-size:15px;line-height:1.25;font-weight:900;
 font-variant-numeric:tabular-nums;overflow-wrap:anywhere;text-align:end;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div:nth-child(3){
 grid-row:1 / 4;grid-column:2;display:flex;justify-content:center;align-items:center;flex-direction:column;
 gap:0;padding:1px 2px;border-bottom:0;border-left:1px solid #544769;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2) > div:nth-child(3) b{
 font-size:clamp(34px,11vw,49px);line-height:1.05;color:var(--rec-cyan);letter-spacing:-.045em;
}
/* 最初に日付・曲、下にメンバーと点。塗った角丸札を並べず記録の罫線で区切る。 */
[data-rhythm-mode-select] [data-rhythm-multi-record] > ul{
 min-width:0;margin:10px 0 0;padding:0 2px 3px 0;scrollbar-width:thin;scrollbar-color:#786b96 transparent;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] > ul > li{margin-block:0}
[data-rhythm-mode-select] [data-rhythm-multi-record] > ul > li:not([data-rhythm-multi-record-row]){
 padding:12px 13px;color:var(--rec-muted);border-top:1px dashed #655879;line-height:1.6;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row]{
 position:relative;min-width:0;background:none;border-radius:0;border-bottom:1px solid var(--rec-rule);
 padding:7px 1px 7px 10px;color:var(--rec-ink);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row]::before{
 content:"";position:absolute;top:13px;left:2px;width:4px;height:4px;
 background:#8b80aa;transform:rotate(45deg);pointer-events:none;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div{
 display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;
 align-items:baseline;column-gap:6px;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div:has(>small:nth-of-type(2)){
 grid-template-columns:max-content minmax(0,1fr) max-content max-content;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > small:first-child{
 color:var(--rec-muted);font-size:10px;white-space:nowrap;font-variant-numeric:tabular-nums;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > b:first-of-type{
 font-size:13px;line-height:1.35;color:var(--rec-ink);
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > b:last-child{
 min-width:19px;text-align:right;color:#ddddf2;font-size:14px;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > small:nth-of-type(2){
 color:var(--rec-gold);border:1px solid #9b7a51;border-radius:1px;background:#33252f;white-space:nowrap;
 padding:0 3px;font-size:9px;letter-spacing:.01em;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > small{
 color:var(--rec-muted);font-size:10px;white-space:normal;overflow-wrap:anywhere;line-height:1.35;text-overflow:clip;
}
@media(orientation:landscape){
 [data-rhythm-mode-select] [data-rhythm-multi-record]{border-radius:2px 0 0 2px;box-shadow:-4px 0 #26213b;}
 [data-rhythm-mode-select] [data-rhythm-multi-record] > div:nth-of-type(2){grid-template-rows:repeat(3,minmax(22px,auto));}
 [data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row]{padding-block:5px;}
}

[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-multi-record-row] > div > b:first-of-type{
 white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip;
}
[data-rhythm-mode-select] [data-rhythm-multi-record] [data-rhythm-record-finish]{
 display:inline-block;white-space:nowrap;font-variant-numeric:tabular-nums;
}`;
function RhythmMultiRecordSheet({
  songName,
  onClose
}) {
  const [rec, setRec] = React.useState(null);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      const saved = await storeGet(RHYTHM_MULTI_RECORD_KEY, null).catch(() => null);
      if (alive) setRec(rhythmMultiNormalizeRecord(saved));
    })();
    return () => {
      alive = false;
    };
  }, []);
  const date = ms => {
    const d = new Date(ms);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  const rank = rec && rec.bestAvg > 0 && typeof rhythmRankForScore === 'function' ? rhythmRankForScore(rec.bestAvg) : '—';
  return React.createElement("div", {
    className: "absolute inset-0 z-[85000]"
  }, React.createElement("style", {
    "data-monbeat-record-look": true
  }, RHYTHM_MULTI_RECORD_LOOK), React.createElement("button", {
    type: "button",
    "aria-label": "記録を閉じる",
    className: "absolute inset-0 bg-slate-950/60",
    onClick: onClose
  }), React.createElement("div", {
    "data-rhythm-multi-record": true,
    className: "absolute inset-x-0 bottom-0 flex h-[82%] flex-col rounded-t-2xl border-t border-cyan-400/40 bg-slate-900 p-3 shadow-2xl landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:h-full landscape:w-[55%] landscape:rounded-none landscape:rounded-l-2xl",
    style: {
      paddingBottom: 'calc(.6rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("div", {
    className: "flex shrink-0 items-center gap-2"
  }, React.createElement("h3", {
    className: "min-w-0 flex-1 text-sm font-black text-cyan-100"
  }, "📜 みんなで対戦の記録"), React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black"
  }, "閉じる")), !rec ? React.createElement("p", {
    className: "mt-3 text-xs font-bold text-slate-400"
  }, "読み込んでいます…") : React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mt-2 grid shrink-0 grid-cols-4 gap-1.5 text-center"
  }, [['ライブ', `${rec.lives}回`], ['MVP', `${rec.mvp}回`], ['最高ランク', rank], ['最長連続', `${rec.bestStreak}曲`]].map(([k, v]) => React.createElement("div", {
    key: k,
    className: "rounded-xl bg-slate-800/80 px-1 py-1.5"
  }, React.createElement("small", {
    className: "block text-[9px] font-black text-slate-400"
  }, k), React.createElement("b", {
    className: "block text-sm font-black text-white"
  }, v)))), React.createElement("ul", {
    className: "mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto"
  }, rec.recent.length === 0 && React.createElement("li", {
    className: "text-[12px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('まだ記録はありません。みんなで対戦を遊ぶと、ここに残ります')), rec.recent.map(x => React.createElement("li", {
    key: x.round,
    "data-rhythm-multi-record-row": true,
    className: "rounded-xl bg-slate-800/70 px-2 py-1.5 text-[11px] font-bold leading-snug"
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("small", {
    className: "shrink-0 text-[10px] text-slate-400"
  }, date(x.at)), React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-white"
  }, songName(x.songId)), x.mvp && React.createElement("small", {
    className: "shrink-0 rounded-full bg-amber-300 px-1.5 text-[9px] font-black text-slate-950"
  }, "👑 MVP"), React.createElement("b", {
    className: "shrink-0 text-amber-200"
  }, typeof rhythmRankForScore === 'function' ? rhythmRankForScore(x.avg) : '')), React.createElement("small", {
    className: "block truncate text-[10px] text-slate-400"
  }, x.n, "人", x.streak > 1 ? `・連続${x.streak}曲目` : '', x.names.length ? `・${x.names.join('、')}` : '', React.createElement("span", {
    "data-rhythm-record-finish": true
  }, x.quit ? '・リタイア' : `・自分 ${x.score.toLocaleString()}`))))))));
}
function RhythmMultiMemberSheet({
  m,
  res,
  resolveIconUrl,
  friendsOn,
  friendSelfId,
  isFriend,
  onClose
}) {
  const [state, setState] = React.useState(isFriend ? 'already' : '');
  const [busy, setBusy] = React.useState(false);
  const canAsk = friendsOn && !!friendSelfId && !!m.bid && m.bid !== friendSelfId;
  const send = async () => {
    if (!canAsk || busy) return;
    setBusy(true);
    try {
      setState(await sbSendFriendRequest(friendSelfId, m.bid));
    } catch (_) {
      setState('error');
    }
    setBusy(false);
  };
  const text = state && typeof FRIENDS_RESULT_TEXT !== 'undefined' && FRIENDS_RESULT_TEXT[state] ? FRIENDS_RESULT_TEXT[state][0] : state === 'error' ? '申請を送れませんでした。もう1度試してください' : '';
  return React.createElement("div", {
    className: "absolute inset-0 z-[86000] flex items-center justify-center p-4"
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-slate-950/70",
    onClick: onClose
  }), React.createElement("div", {
    "data-rhythm-multi-member-sheet": true,
    className: "relative w-full max-w-xs rounded-2xl border border-cyan-300/40 bg-slate-900 p-4 text-center shadow-2xl"
  }, React.createElement("div", {
    className: "mx-auto w-fit"
  }, React.createElement(RhythmMultiAvatar, {
    m: m,
    resolveIconUrl: resolveIconUrl,
    sizeClass: "h-16 w-16"
  })), React.createElement("b", {
    className: "mt-2 block truncate text-base font-black"
  }, m.name), React.createElement("small", {
    className: "block text-[11px] font-black text-slate-400"
  }, m.cpu ? 'ビート' : 'ブリーダー', "Lv.", m.level, res && !res.quit ? ` ・ この曲 ${res.score.toLocaleString()}` : ''), canAsk && !['already', 'accepted', 'sent', 'pending'].includes(state) && React.createElement("button", {
    "data-rhythm-multi-friend-request": true,
    type: "button",
    disabled: busy,
    onClick: send,
    className: "mt-3 min-h-[46px] w-full rounded-xl bg-gradient-to-b from-pink-500 to-fuchsia-700 text-sm font-black disabled:opacity-50"
  }, busy ? '送っています…' : '🤝 フレンド申請'), m.cpu && React.createElement("p", {
    "data-rhythm-multi-cpu-note": true,
    className: "mt-3 text-[11px] font-bold leading-relaxed text-lime-200"
  }, "メンバーが呼んだ、CPUのマスモンです"), !m.cpu && !canAsk && !isFriend && React.createElement("p", {
    className: "mt-3 text-[11px] font-bold text-slate-400"
  }, helpWrap(!friendsOn ? 'フレンド機能はいま使えません' : 'この人には、ここからはフレンド申請できません')), text && React.createElement("p", {
    "data-rhythm-multi-friend-result": true,
    className: "mt-2 text-[12px] font-black text-amber-200"
  }, text), React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "mt-3 min-h-[42px] w-full rounded-xl bg-slate-700 text-sm font-black"
  }, "閉じる")));
}
function RhythmMultiBuddyInfoSheet({
  m,
  masu,
  songName,
  resolveIconUrl,
  onClose
}) {
  const state = useRhythmBuddyState();
  const dayKey = useRhythmBuddyDayKey();
  if (masu) {
    return React.createElement("div", {
      className: "absolute inset-0 z-[86000] flex items-end justify-center landscape:items-center"
    }, React.createElement("button", {
      type: "button",
      "aria-label": "閉じる",
      className: "absolute inset-0 bg-slate-950/75",
      onClick: onClose
    }), React.createElement("section", {
      "data-rhythm-multi-buddy-info": true,
      className: "relative flex max-h-[88%] w-full max-w-md flex-col rounded-t-3xl border border-lime-300/30 bg-slate-900 p-3 shadow-2xl landscape:max-h-[92%] landscape:max-w-xl landscape:rounded-3xl",
      style: {
        paddingBottom: 'calc(.75rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("header", {
      className: "mb-2 flex shrink-0 items-center gap-2"
    }, React.createElement("h3", {
      className: "min-w-0 flex-1 text-base font-black text-lime-200"
    }, "🎵 マスモンのステータス"), React.createElement("button", {
      "data-rhythm-multi-buddy-info-close": true,
      type: "button",
      onClick: onClose,
      className: "min-h-[40px] shrink-0 whitespace-nowrap rounded-full bg-slate-800 px-3 text-[12px] font-black"
    }, "閉じる")), React.createElement("div", {
      className: "min-h-0 flex-1 overflow-y-auto"
    }, React.createElement(RhythmBuddyDetail, {
      masu: masu,
      mon: state.mons[masu.id],
      dayKey: dayKey,
      songName: songName,
      ownerName: m && m.name,
      onBack: null
    })), React.createElement("button", {
      type: "button",
      onClick: onClose,
      className: "mt-2 min-h-[44px] w-full shrink-0 rounded-xl bg-slate-700 text-sm font-black"
    }, "閉じる")));
  }
  return React.createElement("div", {
    className: "absolute inset-0 z-[86000] flex items-center justify-center p-4"
  }, React.createElement("button", {
    type: "button",
    "aria-label": "閉じる",
    className: "absolute inset-0 bg-slate-950/70",
    onClick: onClose
  }), React.createElement("div", {
    "data-rhythm-multi-buddy-info": true,
    "data-rhythm-multi-buddy-info-other": true,
    className: "relative w-full max-w-xs rounded-2xl border border-lime-300/40 bg-slate-900 p-4 text-center shadow-2xl"
  }, React.createElement("div", {
    className: "mx-auto w-fit"
  }, React.createElement(RhythmMultiAvatar, {
    m: m,
    resolveIconUrl: resolveIconUrl,
    sizeClass: "h-16 w-16"
  })), React.createElement("b", {
    className: "mt-2 block truncate text-base font-black"
  }, m.name), React.createElement("small", {
    className: "block text-[12px] font-black text-lime-200"
  }, "ビートLv.", m.level), React.createElement("p", {
    className: "mt-3 text-[11px] font-bold leading-relaxed text-slate-300"
  }, "ほかのメンバーが呼んだマスモンです。詳しいステータスは、呼んだ人だけが見られます"), React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "mt-3 min-h-[42px] w-full rounded-xl bg-slate-700 text-sm font-black"
  }, "閉じる")));
}
function RhythmMultiAvatar({
  m,
  resolveIconUrl,
  sizeClass = 'h-10 w-10',
  small = false
}) {
  const asWho = m.cpu && m.as && typeof assistantById === 'function' ? assistantById(m.as) : null;
  if (asWho) {
    const src = typeof assistantFaceSrc === 'function' ? assistantFaceSrc(asWho, null) : null;
    return React.createElement("span", {
      "data-rhythm-multi-cpu-avatar": true,
      "data-rhythm-multi-assist-avatar": m.as,
      className: `relative block shrink-0 overflow-hidden rounded-full border-2 border-pink-300/90 bg-slate-800 ${sizeClass}`
    }, src ? React.createElement("img", {
      src: src,
      alt: "",
      draggable: false,
      className: "h-full w-full object-cover"
    }) : React.createElement("span", {
      "aria-hidden": "true",
      className: "flex h-full w-full items-center justify-center text-lg"
    }, asWho.emoji || '🎤'));
  }
  if (m.cpu) {
    const base = m.mb && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[m.mb] : null;
    const src = masuDisplayImageUrl(base);
    return React.createElement("span", {
      "data-rhythm-multi-cpu-avatar": true,
      className: `relative block shrink-0 overflow-hidden rounded-full border-2 border-lime-300/80 bg-slate-800 ${sizeClass}`
    }, src ? React.createElement(DyedMonsterImage, {
      baseId: m.mb,
      src: src,
      alt: "",
      masuColors: Array.isArray(m.mc) ? m.mc.map(c => c || null) : [],
      draggable: false,
      className: "h-full w-full object-contain p-0.5"
    }) : React.createElement("span", {
      "aria-hidden": "true",
      className: "flex h-full w-full items-center justify-center text-lg"
    }, "🐾"));
  }
  const src = resolveIconUrl ? resolveIconUrl(m.icon) : null;
  return (React.createElement(ProfileAvatar, {
      src: src,
      id: m.icon,
      frameId: m.frame,
      small: small,
      fit: true,
      alt: "",
      className: sizeClass,
      fallback: React.createElement("span", {
        "aria-hidden": "true",
        className: "flex h-full w-full items-center justify-center bg-slate-800 text-lg"
      }, "🎵")
    })
  );
}
const rhythmMultiLiveOrder = (people, rows) => people.map((p, i) => ({
  id: p.id,
  i,
  s: rows && rows[p.id] ? Number(rows[p.id].s) || 0 : 0
})).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.id);
const rhythmMultiLiveVisible = (order, selfId, max) => {
  if (max <= 0) return [];
  if (order.length <= max) return order.slice();
  const me = Math.max(0, order.indexOf(selfId));
  const start = Math.min(Math.max(0, me - (max - 1)), order.length - max);
  const out = order.slice(start, start + max);
  if (max >= 3 && start > 0) out[0] = order[0];
  return out;
};
const RHYTHM_MULTI_LIVE_LANE_TOP = 0.46;
const rhythmMultiLiveMaxRows = ({
  width,
  height,
  top,
  left,
  boardW,
  step,
  count
}) => {
  if (!(width > 0) || !(height > 0)) return 0;
  const bottomMax = height * (1 - (left + boardW + 8) / (RHYTHM_MULTI_LIVE_LANE_TOP * width));
  return Math.max(0, Math.min(count, Math.floor((bottomMax - top + 2) / step)));
};
function RhythmMultiLiveBoard({
  resolveIconUrl = null
}) {
  const first = React.useMemo(() => RHYTHM_MULTI.liveView(), []);
  const people = first ? first.people : [];
  const selfId = first ? first.selfId : '';
  const round = first ? first.round : '';
  const boxRef = React.useRef(null);
  const rowRefs = React.useRef({});
  const [lay, setLay] = React.useState(null);
  const [ended, setEnded] = React.useState(false);
  const layRef = React.useRef(null);
  layRef.current = lay;
  const passRef = React.useRef(0);
  const paint = React.useCallback(() => {
    const v = RHYTHM_MULTI.liveView();
    if (!v || v.round !== round) return;
    if (v.done) {
      setEnded(true);
      return;
    }
    const l = layRef.current;
    if (!l) return;
    const order = rhythmMultiLiveOrder(people, v.rows);
    const vis = rhythmMultiLiveVisible(order, selfId, l.max);
    const selfRank = order.indexOf(selfId) + 1;
    const prev = passRef.current;
    if (selfRank > 0 && prev > 0 && selfRank !== prev && typeof rhythmRestartAnimations === 'function') {
      const flash = [];
      const rowOf = id => (rowRefs.current[id] || {}).row;
      const up = selfRank < prev;
      if (rowOf(selfId)) flash.push({
        el: rowOf(selfId),
        attr: 'rhythmMultiPass',
        value: up ? 'up' : 'down'
      });
      (up ? order.slice(selfRank, prev) : order.slice(prev - 1, selfRank - 1)).forEach(id => {
        if (id !== selfId && rowOf(id)) flash.push({
          el: rowOf(id),
          attr: 'rhythmMultiPass',
          value: up ? 'passed' : 'over'
        });
      });
      if (flash.length) rhythmRestartAnimations(flash);
    }
    passRef.current = selfRank;
    const step = l.land ? 22 : 28;
    people.forEach(p => {
      const r = rowRefs.current[p.id];
      if (!r || !r.row) return;
      const at = vis.indexOf(p.id);
      const show = at >= 0 ? 'visible' : 'hidden';
      if (r.show !== show) {
        r.show = show;
        r.row.style.visibility = show;
      }
      if (at < 0) return;
      const tf = `translateY(${at * step}px)`;
      if (r.tf !== tf) {
        r.tf = tf;
        r.row.style.transform = tf;
      }
      const mine = v.rows[p.id];
      rhythmSetText(r.rank, order.indexOf(p.id) + 1);
      rhythmSetText(r.score, (mine ? mine.s : 0).toLocaleString());
      rhythmSetText(r.combo, mine ? mine.c : 0);
    });
  }, [people, selfId, round]);
  React.useEffect(() => {
    if (people.length < 2) return undefined;
    const place = () => {
      const box = boxRef.current;
      const hud = document.querySelector('[data-rhythm-hud]');
      if (!box || !hud || !box.offsetParent) return;
      const parent = box.offsetParent;
      const at = node => {
        let top = 0;
        let left = 0;
        let el = node;
        while (el && el !== parent) {
          top += el.offsetTop;
          left += el.offsetLeft;
          el = el.offsetParent;
        }
        return el === parent ? {
          top,
          left
        } : null;
      };
      const hudAt = at(hud);
      if (!hudAt) return;
      let bottom = hudAt.top;
      document.querySelectorAll('[data-rhythm-hud] *, [data-rhythm-song-clock] *').forEach(el => {
        if (el.children.length || !el.offsetHeight) return;
        const p = at(el);
        if (!p || p.left - hudAt.left > 150) return;
        bottom = Math.max(bottom, p.top + el.offsetHeight);
      });
      const faces = document.querySelector('[data-rhythm-assist-play]');
      if (faces && faces.offsetHeight) {
        const p = at(faces);
        if (p) bottom = Math.max(bottom, p.top + faces.offsetHeight);
      }
      const width = parent.clientWidth;
      const height = parent.clientHeight;
      const top = Math.round(bottom + 6);
      const left = Math.round(hudAt.left + 12);
      const maxTall = rhythmMultiLiveMaxRows({
        width,
        height,
        top,
        left,
        boardW: 98,
        step: 28,
        count: people.length
      });
      const maxWide = width > height ? rhythmMultiLiveMaxRows({
        width,
        height,
        top,
        left,
        boardW: 196,
        step: 22,
        count: people.length
      }) : 0;
      const land = maxWide > 0 && maxWide >= maxTall;
      const max = land ? maxWide : maxTall;
      setLay(q => q && q.top === top && q.left === left && q.land === land && q.max === max ? q : {
        top,
        left,
        land,
        max
      });
    };
    let timers = [];
    const soon = list => {
      timers.forEach(clearTimeout);
      timers = list.map(ms => setTimeout(place, ms));
    };
    const onResize = () => soon([0, 300, 1000]);
    soon([0, 400, 1500, 7000]);
    window.addEventListener('resize', onResize);
    return () => {
      timers.forEach(clearTimeout);
      window.removeEventListener('resize', onResize);
    };
  }, [people.length]);
  React.useEffect(() => {
    paint();
    return RHYTHM_MULTI.onLive(paint);
  }, [paint, lay]);
  if (people.length < 2 || ended) return null;
  const land = !!(lay && lay.land);
  const step = land ? 22 : 28;
  const shadow = {
    textShadow: '0 1px 3px rgba(2,6,23,.9)'
  };
  return React.createElement("div", {
    ref: boxRef,
    "data-rhythm-multi-live": true,
    "aria-hidden": "true",
    className: "pointer-events-none absolute z-[58]",
    style: lay && lay.max > 0 ? {
      top: lay.top,
      left: lay.left,
      width: land ? 196 : 98,
      height: lay.max * step,
      contain: 'strict'
    } : {
      visibility: 'hidden',
      top: 0,
      left: 0,
      width: 98,
      height: 0
    }
  }, people.map(p => {
    const src = resolveIconUrl ? resolveIconUrl(p.icon) : null;
    const self = p.id === selfId;
    const keep = key => el => {
      const r = rowRefs.current[p.id] || (rowRefs.current[p.id] = {});
      r[key] = el;
      if (key === 'row') {
        r.show = '';
        r.tf = '';
      }
    };
    const icon = React.createElement("span", {
      className: `block shrink-0 overflow-hidden rounded-full border border-white/60 bg-slate-800 ${land ? 'h-[18px] w-[18px]' : 'h-[20px] w-[20px]'}`
    }, src ? React.createElement(BreederIcon, {
      src: src,
      id: p.icon,
      alt: "",
      roundedClass: "rounded-full",
      className: "h-full w-full"
    }) : React.createElement("span", {
      className: "flex h-full w-full items-center justify-center text-[10px]"
    }, "🎵"));
    const rank = React.createElement("b", {
      ref: keep('rank'),
      "data-rhythm-multi-live-rank": true,
      className: `shrink-0 text-center font-black leading-none text-amber-200 ${self ? 'w-[11px] text-[13px]' : 'w-[9px] text-[10px]'}`
    }, "1");
    const name = React.createElement("span", {
      className: "min-w-0 flex-1 truncate text-[9px] font-black leading-none text-slate-100"
    }, p.name);
    const score = React.createElement("b", {
      ref: keep('score'),
      "data-rhythm-multi-live-score": true,
      className: `shrink-0 font-black leading-none tabular-nums text-white ${land ? 'text-[10px]' : 'text-[9.5px]'}`
    }, "0");
    const combo = React.createElement("span", {
      className: "shrink-0 whitespace-nowrap text-[7.5px] font-black leading-none text-amber-200"
    }, "🔥", React.createElement("span", {
      ref: keep('combo'),
      "data-rhythm-multi-live-combo": true,
      className: "tabular-nums"
    }, "0"));
    return React.createElement("div", {
      key: p.id,
      ref: keep('row'),
      "data-rhythm-multi-live-row": p.id,
      "data-self": self ? '1' : undefined,
      className: `absolute left-0 top-0 flex items-center gap-1 rounded-l-full rounded-r-md border ${self ? 'border-cyan-300/90 bg-cyan-700/75' : 'border-white/15 bg-slate-950/65'} ${land ? 'pl-px pr-1.5' : 'pl-0.5 pr-0.5'}`,
      style: {
        width: land ? 196 : 98,
        height: step - 2,
        visibility: 'hidden',
        ...shadow
      }
    }, icon, land ? React.createElement(React.Fragment, null, rank, name, score, React.createElement("span", {
      className: "flex w-[34px] shrink-0 justify-end"
    }, combo)) : React.createElement("span", {
      className: "flex min-w-0 flex-1 flex-col justify-center gap-[3px] overflow-hidden"
    }, React.createElement("span", {
      className: "flex items-center gap-1"
    }, rank, name), React.createElement("span", {
      className: "flex items-center justify-between"
    }, score, combo)));
  }));
}
function RhythmMultiMemberCards({
  members,
  hostId,
  selfId,
  resolveIconUrl,
  badgeOf,
  size = 'tall',
  bubbleOf = null,
  onOpen = null
}) {
  const tall = size === 'tall';
  return React.createElement("ul", {
    "data-rhythm-multi-cards": true,
    className: tall ? 'grid min-h-[120px] max-h-[230px] flex-1 grid-cols-5 gap-1.5 bg-slate-900/40 px-2 pb-2 pt-3 landscape:max-h-none landscape:gap-2 landscape:px-3 landscape:[@media(min-height:600px)]:max-h-[210px]' : 'grid shrink-0 grid-cols-5 gap-1 border-b border-white/10 bg-slate-900/70 px-1.5 pb-1 pt-2 landscape:pt-1.5'
  }, Array.from({
    length: RHYTHM_MULTI_ROOM_MAX
  }).map((_, i) => {
    const m = members[i];
    if (!m) return React.createElement("li", {
      key: i,
      className: `flex items-center justify-center rounded-xl border border-dashed border-white/10 text-[10px] font-black text-slate-600 ${tall ? '' : 'h-[60px] landscape:h-[38px]'}`
    }, "募集中");
    const badge = badgeOf(m);
    const self = m.id === selfId;
    const openable = !!(onOpen && m.cpu);
    const openProps = openable ? {
      role: 'button',
      tabIndex: 0,
      'data-rhythm-multi-member-open': '',
      'aria-label': `${m.name}のステータスを見る`,
      onClick: () => onOpen(m),
      onKeyDown: ev => {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          onOpen(m);
        }
      }
    } : {};
    return React.createElement("li", _extends({
      key: m.id,
      "data-rhythm-multi-member": true
    }, openProps, {
      className: `relative flex min-h-0 min-w-0 rounded-xl ${openable ? 'cursor-pointer active:brightness-125 ' : ''}${self ? 'border border-cyan-300/70 bg-cyan-950/50' : 'border border-white/10 bg-slate-950/70'} ${tall ? 'flex-col items-center justify-center px-1 pb-1.5 pt-3' : 'h-[60px] flex-col items-center px-0.5 pt-1.5 landscape:h-[38px] landscape:flex-row landscape:gap-1 landscape:px-1 landscape:pt-0'}`
    }), React.createElement(RhythmMultiChatBubble, {
      text: bubbleOf ? bubbleOf(m.id) : '',
      strip: !tall
    }), React.createElement("small", {
      "data-rhythm-multi-member-badge": true,
      className: `absolute -top-1.5 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-full px-1.5 py-px text-[9px] font-black leading-tight ${badge.cls}`
    }, badge.text), React.createElement("span", {
      className: "relative shrink-0"
    }, React.createElement(RhythmMultiAvatar, {
      m: m,
      resolveIconUrl: resolveIconUrl,
      sizeClass: tall ? 'h-12 w-12 landscape:h-16 landscape:w-16 [@media(max-height:440px)]:h-11 [@media(max-height:440px)]:w-11 [[data-mh-view-rotation=true]_&]:h-11 [[data-mh-view-rotation=true]_&]:w-11' : 'h-7 w-7',
      small: !tall
    }), m.id === hostId && React.createElement("span", {
      "aria-hidden": "true",
      className: "absolute -right-1.5 -top-1.5 text-[11px]"
    }, "👑"), openable && React.createElement("span", {
      "aria-hidden": "true",
      className: `absolute -bottom-1 -right-1.5 flex items-center justify-center rounded-full bg-lime-300 font-black leading-none text-slate-950 ${tall ? 'h-4 w-4 text-[10px]' : 'h-3 w-3 text-[8px]'}`
    }, "i")), React.createElement("span", {
      className: `min-w-0 ${tall ? 'mt-1 w-full text-center' : 'mt-0.5 w-full text-center landscape:mt-0 landscape:flex-1 landscape:text-left'}`
    }, m.cpu && tall && (m.as ? React.createElement("b", {
      "data-rhythm-multi-cpu-mark": true,
      "data-rhythm-multi-assist-mark": true,
      className: "mx-auto mb-0.5 block w-fit rounded bg-pink-300 px-0.5 text-[8px] font-black leading-[12px] text-slate-950"
    }, "助手") : React.createElement("b", {
      "data-rhythm-multi-cpu-mark": true,
      className: "mx-auto mb-0.5 block w-fit rounded bg-lime-300 px-0.5 text-[8px] font-black leading-[12px] text-slate-950"
    }, "CPU")), React.createElement("span", {
      "data-rhythm-multi-member-name": true,
      className: `block font-black leading-tight ${tall ? m.cpu ? 'whitespace-nowrap text-[11px] max-[359px]:text-[9.5px] max-[359px]:tracking-[-0.04em] landscape:text-sm' : `truncate whitespace-nowrap ${[...String(m.name || '')].length + (self ? 1 : 0) > 7 ? 'text-[9px] tracking-[-0.04em]' : [...String(m.name || '')].length + (self ? 1 : 0) > 5 ? 'text-[10px]' : 'text-[11px]'} landscape:text-sm` : 'truncate text-[10px]'}`
    }, m.cpu && !tall && (m.as ? React.createElement("b", {
      "data-rhythm-multi-cpu-mark": true,
      "data-rhythm-multi-assist-mark": true,
      className: "mr-0.5 rounded bg-pink-300 px-0.5 text-[8px] font-black text-slate-950"
    }, "助手") : React.createElement("b", {
      "data-rhythm-multi-cpu-mark": true,
      className: "mr-0.5 rounded bg-lime-300 px-0.5 text-[8px] font-black text-slate-950"
    }, "CPU")), m.name, self ? '*' : ''), badge.sub && React.createElement("small", {
      className: `block truncate font-bold leading-tight text-slate-400 ${tall ? 'text-[9px] landscape:text-[11px]' : 'text-[8px]'}`
    }, badge.sub)));
  }));
}
const RHYTHM_MULTI_FC_LABELS = Object.freeze(['', 'FULL COMBO!', 'ALL EXCELLENT!', 'ALL MARVELOUS!']);
function RhythmMultiFcLabel({
  text
}) {
  const box = React.useRef(null);
  const txt = React.useRef(null);
  const [k, setK] = React.useState(1);
  React.useLayoutEffect(() => {
    const fit = () => {
      const b = box.current;
      const t = txt.current;
      if (!b || !t) return;
      const w = t.scrollWidth;
      const W = b.clientWidth;
      setK(w > W && W > 0 ? Math.max(0.5, W / w) : 1);
    };
    fit();
    if (typeof ResizeObserver !== 'function' || !box.current) return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(box.current);
    return () => ro.disconnect();
  }, [text]);
  return React.createElement("small", {
    "data-rhythm-multi-fc-label": true,
    ref: box,
    className: "block h-3.5 w-full shrink-0 overflow-hidden whitespace-nowrap text-[10px] font-black italic leading-[14px] text-pink-300 landscape:text-[11px]"
  }, React.createElement("span", {
    ref: txt,
    className: "inline-block origin-left",
    style: k < 1 ? {
      transform: `scaleX(${k.toFixed(3)})`
    } : undefined
  }, text));
}
const RHYTHM_MODE_SELECT_CSS = `
.mhms-stage{background:radial-gradient(120% 70% at 50% -10%,rgba(217,70,239,.32),transparent 60%),radial-gradient(90% 60% at 15% 110%,rgba(56,189,248,.22),transparent 65%),radial-gradient(90% 60% at 90% 105%,rgba(244,114,182,.22),transparent 65%),linear-gradient(160deg,#0b0620 0%,#1d0b3a 45%,#0a1030 100%);}
.mhms-fx{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:0}
.mhms-beam{position:absolute;top:-20%;width:34%;height:130%;transform-origin:50% 0;background:linear-gradient(180deg,rgba(255,255,255,.22),rgba(255,255,255,0) 75%);filter:blur(6px);opacity:.55;mix-blend-mode:screen;clip-path:polygon(42% 0,58% 0,100% 100%,0 100%)}
.mhms-beam.b1{left:8%;background:linear-gradient(180deg,rgba(244,114,182,.45),rgba(244,114,182,0) 75%);animation:mhmsSway 7s ease-in-out infinite}
.mhms-beam.b2{left:40%;background:linear-gradient(180deg,rgba(125,211,252,.4),rgba(125,211,252,0) 75%);animation:mhmsSway 9s ease-in-out -3s infinite reverse}
.mhms-beam.b3{left:70%;background:linear-gradient(180deg,rgba(250,204,21,.32),rgba(250,204,21,0) 75%);animation:mhmsSway 8s ease-in-out -5s infinite}
.mhms-floor{position:absolute;left:-10%;right:-10%;bottom:-18%;height:42%;background:radial-gradient(50% 50% at 50% 50%,rgba(232,121,249,.35),transparent 70%);animation:mhmsPulse 4s ease-in-out infinite}
.mhms-note{position:absolute;bottom:-8%;font-weight:900;color:rgba(255,255,255,.55);text-shadow:0 0 8px rgba(244,114,182,.9);animation:mhmsRise 9s linear infinite}
.mhms-spark{position:absolute;width:4px;height:4px;border-radius:9999px;background:#fff;box-shadow:0 0 8px 2px rgba(255,255,255,.8);animation:mhmsTwinkle 2.8s ease-in-out infinite}
.mhms-title{background:linear-gradient(90deg,#67e8f9,#f0abfc 55%,#fde68a);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 6px rgba(240,171,252,.45))}
.mhms-glow{position:absolute;left:50%;top:46%;width:120%;aspect-ratio:1;transform:translate(-50%,-50%);background:radial-gradient(closest-side,rgba(244,114,182,.45),rgba(168,85,247,.18) 55%,transparent 75%);animation:mhmsPulse 3.6s ease-in-out infinite}
.mhms-float{animation:mhmsFloat 4.5s ease-in-out infinite}
.mhms-art-box{container-type:size}
.mhms-art-img{width:var(--mhms-w)}
@supports (width:1cqh){.mhms-art-img{width:min(max(var(--mhms-w),var(--mhms-cover)),var(--mhms-cap))}}
@container (max-height:120px){.mhms-art-img{left:30%!important}}
/* 顔で寄せる立ち絵(stand-*)は、顔の真ん中を --mhms-fx に置く。背の低い枠では左へ寄せて、右下の「立ち絵ON」「コメントON」とぶつけない */
.mhms-art-box{--mhms-fx:50%;--mhms-fxw:50cqw}
/* PC(アプリが600pxの幅で、高さが十分ある横向き)は左の列が縦に細く高いので、少し広げて頭が入る大きさを稼ぐ(右のボタンは今の約9割の幅。2026-11-29 AT-2611E-119) */
@media (orientation:landscape) and (min-height:560px){[data-rhythm-mode-assistant]{width:38%!important}}
/* 横持ちは立ち絵の枠の右がそのまま札の並びに接していて、枠より幅の広い絵(みゅあのうさ耳・腕)が右の端でまっすぐ切られて見えた
   (2026-11-29 API総点検 AT-2611E-004)。顔の大きさ・位置は変えず、右の端だけ溶かして切り口を見せない */
@media (orientation:landscape){[data-rhythm-mode-assistant-art-box]>.mhms-float{-webkit-mask-image:linear-gradient(to right,#000 80%,transparent 100%);mask-image:linear-gradient(to right,#000 80%,transparent 100%)}}
@container (max-height:120px){.mhms-art-face{--mhms-fx:34%;--mhms-fxw:34cqw}}
/* 細い枠(縦持ちの375幅まで)では「立ち絵ON」「コメントON」を右の端に縦に並べ、体にかかる幅を狭くする(2026-10-26 カゲあつ「あつの手と胸に乗る」) */
@container (max-width:360px){.mhms-art-toggles{flex-direction:column;align-items:flex-end;gap:4px}.mhms-art-toggles>button{min-height:28px;padding-left:8px;padding-right:8px}}
.mhms-card{position:relative;overflow:hidden;clip-path:polygon(0 0,calc(100% - 16px) 0,100% 16px,100% 100%,16px 100%,0 calc(100% - 16px));box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -3px 0 rgba(0,0,0,.18)}
.mhms-card::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-60%;width:40%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.55),transparent);animation:mhmsShine 3.8s ease-in-out infinite}
.mhms-card.free::after{animation-delay:1.9s}
.mhms-card .mhms-mark{position:absolute;right:-4px;bottom:-6px;font-size:26px;line-height:1;font-style:italic;font-weight:900;letter-spacing:-.02em;color:rgba(255,255,255,.2);white-space:nowrap;pointer-events:none}
.mhms-card .mhms-ico{filter:drop-shadow(0 2px 0 rgba(0,0,0,.25))}
/* 縦の画面の並び(社長 12/15「ソロライブ下の空白が気になる」): ビートクエストの帯 / ソロライブ・フリーマッチ / ダンジョン・(フリーマッチ) / ランキング・プライベート。
   フリーマッチだけ縦に2段分(顔は説明の下の広い所)。札の間は 12px(社長 12/15「全体的に縦に余裕を」)。印の無い端末は左の真ん中にダンジョン・無限回廊の2枚を上下に半分ずつ。横の画面は今のまま */
@media (orientation:portrait){
[data-rhythm-mode-grid]{grid-template-areas:"solo free" "dg free" "en free" "rank priv";grid-template-rows:auto;row-gap:12px;margin-bottom:8px}
[data-rhythm-mode-grid]:has(> [data-rhythm-mode-hub]){grid-template-areas:"q q" "solo free" "dg free" "en free" "rank priv"}
[data-rhythm-mode-grid] > [data-rhythm-mode-hub]{grid-area:q}
[data-rhythm-mode-grid] > [data-rhythm-mode-solo]{grid-area:solo}
[data-rhythm-mode-grid] > [data-rhythm-multi-free]{grid-area:free}
[data-rhythm-mode-grid] > [data-rhythm-mode-dungeon]{grid-area:dg!important}
[data-rhythm-mode-grid] > [data-rhythm-mode-dungeon-one]{grid-area:dg / dg / en / en!important}
[data-rhythm-mode-grid] > [data-rhythm-mode-endless]{grid-area:en}
[data-rhythm-mode-grid] > [data-rhythm-mode-private]{grid-area:priv}
[data-rhythm-mode-grid] > [data-rhythm-mode-ranking]{grid-area:rank}
[data-rhythm-mode-grid] > [data-rhythm-multi-free] small,[data-rhythm-mode-grid] > [data-rhythm-multi-free] small *{white-space:normal!important;text-overflow:clip!important;overflow:visible!important;-webkit-line-clamp:unset!important;word-break:auto-phrase}
}
/* 縦の画面は、印(音符・ゲーム機・鍵・トロフィー)を題の左の同じ行へ。印だけで1行を使っていた(社長 12/15「音符マークとかゲームマークとかで1行とってる」)。
   4枚とも印と題は札の上からの同じ高さ(上寄せ)・説明はその下へ続ける(説明の行数で題が動かない・社長 12/15「文字位置のずれはなに？」)。
   フリーマッチの顔(名前つき・2人まで)は、説明の下の行の右端へ(右上の角だと題と重なり、題を下へ押すことになる・rhythm-beat-presence-check.js) */
@media (orientation:portrait){.mhms-card:has(> .mhms-ico){flex-direction:row!important;align-items:center!important;column-gap:8px}.mhms-card:has(> .mhms-ico) > .mhms-ico{align-self:center;flex:none;width:28px;text-align:center}.mhms-card:has(> .mhms-ico) > span.relative.min-w-0{flex:1 1 auto}.mhms-card:has(> .mhms-ico) b{white-space:nowrap}.mhms-card:has(> .mhms-ico){align-items:flex-start!important;justify-content:flex-start!important;padding-top:var(--mhms-top,10px)!important;padding-bottom:8px!important}.mhms-card:has(> .mhms-ico) > .mhms-ico{align-self:flex-start}.mhms-card:has(> .mhms-ico) > span.relative.min-w-0 b{line-height:28px}.mhms-card.free:has(> .mhms-ico){flex-wrap:wrap!important;row-gap:2px}.mhms-card.free:has(> .mhms-ico) > span.relative.min-w-0{flex:1 1 0}.mhms-card.free:has(> .mhms-ico) > [data-rhythm-beat-visitors="free"]{position:static!important;order:3;flex:0 0 100%;justify-content:flex-end}}
@media (orientation:portrait) and (max-width:359px){.mhms-card:has(> .mhms-ico){column-gap:5px;padding-left:8px!important;padding-right:8px!important}.mhms-card:has(> .mhms-ico) > .mhms-ico{width:22px;font-size:20px}.mhms-card:has(> .mhms-ico) b{font-size:16px!important}}
/* 小さい横(568幅など)は札が177px幅で、絵文字の横に残る字の幅が108pxしかなく「プライ/ベート」「フリー/マッチ」と折れ、
   説明の最後の1語と「いま待っている人…」が切れていた(2026-11-29 API総点検 AT-2611E-003)。絵文字と札の内側の余白を詰めて字の幅を空け、題は折らない */
@media (orientation:landscape) and (max-width:700px){.mhms-card{padding-left:8px!important;padding-right:8px!important;column-gap:6px!important}.mhms-card .mhms-ico{font-size:22px}.mhms-card b{white-space:nowrap}.mhms-card [data-rhythm-multi-lobby-count]{font-size:9px;padding-right:4px}}
.mhms-glass{background:linear-gradient(160deg,rgba(255,255,255,.09),rgba(255,255,255,.03)),rgba(18,10,44,.42);border:1px solid rgba(255,255,255,.14);box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 8px 24px rgba(0,0,0,.25)}
.mhms-bubble::before{content:"";position:absolute;top:-8px;left:22px;width:14px;height:14px;transform:rotate(45deg);background:inherit;border-left:inherit;border-top:inherit}
.mhms-bubble-alone::before{display:none}
.mhbs-screen>*:not(.mhms-fx){position:relative;z-index:1}
.mhbs-tabs{display:grid;gap:3px;padding:3px;border-radius:14px;background:rgba(8,5,24,.6);border:1px solid rgba(255,255,255,.1);box-shadow:inset 0 1px 0 rgba(255,255,255,.06)}
.mhbs-tab{min-height:36px;border-radius:11px;font-weight:900;color:rgba(203,213,225,.75);transition:background .2s,color .2s}
.mhbs-tab.on{color:#fff;background:linear-gradient(135deg,rgba(232,121,249,.55),rgba(139,92,246,.55));box-shadow:inset 0 1px 0 rgba(255,255,255,.25),0 4px 14px -4px rgba(217,70,239,.7)}
.mhbs-tab.on.x{background:linear-gradient(135deg,rgba(244,63,94,.6),rgba(217,70,239,.6))}
.mhbt-tile{position:relative;overflow:hidden;color:#0f172a;clip-path:polygon(0 0,calc(100% - 22px) 0,100% 22px,100% 100%,22px 100%,0 calc(100% - 22px));background:linear-gradient(150deg,color-mix(in srgb,var(--acc) 22%,white),color-mix(in srgb,var(--acc) 55%,white) 38%,var(--acc) 78%,color-mix(in srgb,var(--acc) 78%,black));box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}
.mhbt-tile::after{content:"";position:absolute;top:-20%;bottom:-20%;left:-60%;width:38%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,255,255,.35),transparent);animation:mhmsShine 4.6s ease-in-out infinite;pointer-events:none}
.mhbt-tile:not(.on)::after{display:none}
.mhbt-tile.dim{filter:grayscale(1)}
.mhbt-mark{position:absolute;right:-10px;top:112px;font-size:58px;line-height:1;font-style:italic;font-weight:900;letter-spacing:-.03em;color:rgba(255,255,255,.2);white-space:nowrap;transform:rotate(-6deg);pointer-events:none}
.mhbt-eyebrow{position:relative;font-size:9px;font-weight:900;letter-spacing:.3em;color:rgba(15,23,42,.58)}
.mhbt-name{position:relative;margin-top:2px;font-weight:900;font-style:italic;line-height:1.12;letter-spacing:.01em}
.mhbt-sub{position:relative;margin-top:4px;min-height:28px;font-size:11px;font-weight:800;line-height:1.35;color:rgba(15,23,42,.72);word-break:keep-all;overflow-wrap:anywhere}
.mhbt-score{position:relative;margin-top:8px}
.mhbt-score b{display:block;font-size:30px;line-height:1;font-style:italic;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbt-score small{display:block;margin-top:3px;font-size:10px;font-weight:900;color:rgba(15,23,42,.66);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mhbt-feats{position:relative;display:grid;gap:4px;margin-top:9px}
.mhbt-feats{gap:0}
.mhbt-score-hero{margin-top:12px}
.mhbt-score-hero b{font-size:40px}
.mhbt-feats li{display:flex;align-items:center;min-height:28px;padding:0 2px;font-size:11px;font-weight:900;word-break:keep-all;overflow-wrap:anywhere;border-top:1px solid rgba(15,23,42,.16)}
.mhbt-feats li:last-child{border-bottom:1px solid rgba(15,23,42,.16)}
.mhbt-cells{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;margin-top:8px}
.mhbt-cells>div{border-radius:9px;padding:3px 0;text-align:center;font-size:8.5px;font-weight:900;color:rgba(15,23,42,.62);background:rgba(255,255,255,.38);white-space:nowrap}
.mhbt-cells b{display:block;font-size:13px;color:#0f172a}
.mhbt-note{position:relative;margin-top:5px;display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:9px;font-weight:900;color:rgba(15,23,42,.72);white-space:nowrap;overflow:hidden}
.mhbt-reward{position:relative;margin-top:6px;border-radius:10px;padding:5px 9px;background:rgba(15,23,42,.82);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}
.mhbt-ic{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;width:46px;min-height:50px;border-radius:12px;background:rgba(255,255,255,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.6);color:#0f172a;line-height:1}
.mhbt-ic b{font-size:17px}.mhbt-ic small{margin-top:3px;font-size:8.5px;font-weight:900}
.mhbt-ic:active,.mhbt-go:active{transform:scale(.96)}
.mhbt-go{position:relative;min-height:50px;padding:0 6px;white-space:nowrap;background:#0f172a;color:#fff;font-size:15px;font-style:italic;font-weight:900;letter-spacing:.02em;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 12px,100% 100%,12px 100%,0 calc(100% - 12px));box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.mhbt-tile[class*="mhbt-d-"]{background:var(--d-bg)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 0 0 var(--d-ringw,0px) var(--d-ring,transparent),inset 0 -40px 60px -30px var(--d-deep,transparent)}
.mhbt-tile[class*="mhbt-d-"] .mhbt-mark{color:var(--d-mark,rgba(255,255,255,.2))}
.mhbt-tile[class*="mhbt-d-"]::after{animation-duration:var(--d-shine,4.6s);background:linear-gradient(90deg,transparent,var(--d-sheen,rgba(255,255,255,.35)),transparent)}
.mhbt-tile.dark{color:#fff}
.mhbt-tile[class*="mhbt-d-"] .mhbt-name{color:var(--d-name,#0f172a)}
.mhbt-tile.dark .mhbt-eyebrow{color:var(--d-eyebrow,rgba(255,255,255,.7))}
.mhbt-tile.dark .mhbt-sub,.mhbt-tile.dark .mhbt-score small,.mhbt-tile.dark .mhbt-note{color:rgba(255,255,255,.78)}
.mhbt-tile.dark .mhbt-name{text-shadow:0 0 14px var(--d-ring,transparent),0 2px 0 rgba(0,0,0,.4)}
.mhbt-tile.dark .mhbt-cells>div{background:rgba(0,0,0,.32);color:rgba(255,255,255,.7);box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.mhbt-tile.dark .mhbt-feats li{color:rgba(255,255,255,.78);border-color:rgba(255,255,255,.18)}
.mhbt-tile.dark .mhbt-cells b{color:#fff}
.mhbt-tile.dark .mhbt-reward{background:rgba(0,0,0,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16)}
.mhbt-tile.dark .mhbt-pb{color:#fff;background:rgba(255,255,255,.14);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
.mhbt-tile.dark .mhbt-go{background:linear-gradient(135deg,#fff,var(--d-go,#e2e8f0));color:#0f172a}
.mhbt-d-Beginner{--d-name:#14532d;--d-bg:linear-gradient(150deg,#f0fdf4,#bbf7d0 45%,#86efac);--d-mark:rgba(22,101,52,.12);--d-shine:6s}
.mhbt-d-Easy{--d-name:#155e75;--d-bg:linear-gradient(150deg,#ecfeff,#a5f3fc 45%,#67e8f9);--d-mark:rgba(14,116,144,.13);--d-shine:5.6s}
.mhbt-d-Normal{--d-name:#1e3a8a;--d-bg:linear-gradient(150deg,#eff6ff,#93c5fd 42%,#3b82f6);--d-mark:rgba(255,255,255,.22);--d-shine:5.2s;--d-ring:rgba(59,130,246,.5);--d-ringw:1px}
.mhbt-d-Hard{--d-name:#7c2d12;--d-bg:linear-gradient(150deg,#fff7ed,#fdba74 38%,#f97316 78%,#c2410c);--d-mark:rgba(255,255,255,.26);--d-shine:4.6s;--d-ring:rgba(249,115,22,.65);--d-ringw:2px;--d-deep:rgba(154,52,18,.45)}
.mhbt-d-Expert{--d-name:#fee2e2;--d-bg:linear-gradient(150deg,#f87171,#dc2626 45%,#7f1d1d);--d-mark:rgba(255,255,255,.16);--d-shine:4s;--d-ring:rgba(254,202,202,.7);--d-ringw:2px;--d-deep:rgba(69,10,10,.6);--d-go:#fecaca}
.mhbt-d-Master{--d-name:#f3e8ff;--d-bg:linear-gradient(150deg,#c084fc,#7e22ce 45%,#3b0764);--d-mark:rgba(255,255,255,.16);--d-shine:3.6s;--d-ring:rgba(233,213,255,.75);--d-ringw:2px;--d-deep:rgba(30,6,60,.6);--d-go:#e9d5ff}
.mhbt-d-GrandMaster{--d-name:#fde68a;--d-bg:radial-gradient(90% 60% at 50% 0%,rgba(251,191,36,.28),transparent 60%),linear-gradient(150deg,#5b21b6,#2e1065 50%,#14072b);--d-mark:rgba(251,191,36,.18);--d-shine:3.2s;--d-ring:#fbbf24;--d-ringw:3px;--d-deep:rgba(10,3,24,.7);--d-eyebrow:#fcd34d;--d-sheen:rgba(253,230,138,.45);--d-go:#fde68a}
.mhbt-d-Hell{--d-name:#fecaca;--d-bg:radial-gradient(100% 55% at 50% 105%,rgba(220,38,38,.65),transparent 65%),radial-gradient(60% 40% at 80% 0%,rgba(127,29,29,.6),transparent 70%),linear-gradient(170deg,#2a0606,#0c0101 60%,#000);--d-mark:rgba(248,113,113,.2);--d-shine:2.8s;--d-ring:#dc2626;--d-ringw:3px;--d-eyebrow:#fca5a5;--d-sheen:rgba(248,113,113,.4);--d-go:#fca5a5}
.mhbt-d-Legend{--d-name:#78350f;--d-bg:linear-gradient(150deg,#fef3c7,#fbbf24 32%,#f59e0b 62%,#92400e);--d-mark:rgba(255,255,255,.4);--d-shine:2.4s;--d-ring:rgba(255,255,255,.85);--d-ringw:3px;--d-deep:rgba(120,53,15,.35);--d-sheen:rgba(255,255,255,.7)}
.mhbt-d-Legend::before{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(115deg,rgba(244,114,182,.7),rgba(250,204,21,.5),rgba(52,211,153,.6),rgba(96,165,250,.7),rgba(192,132,252,.7),rgba(244,114,182,.7));background-size:300% 100%;mix-blend-mode:overlay;opacity:.9;animation:mhbtRainbow 6s linear infinite}
.mhbt-d-EXTREME{--d-name:#f5d0fe;--d-bg:radial-gradient(90% 55% at 50% 0%,rgba(232,121,249,.45),transparent 62%),linear-gradient(160deg,#4a044e,#1e0322 60%,#0a010c);--d-mark:rgba(240,171,252,.22);--d-shine:2.6s;--d-ring:#e879f9;--d-ringw:4px;--d-eyebrow:#f5d0fe;--d-go:#f5d0fe}
.mhbt-d-NIGHTMARE{--d-name:#c7d2fe;--d-bg:radial-gradient(90% 55% at 50% 0%,rgba(129,140,248,.45),transparent 62%),linear-gradient(160deg,#1e1b4b,#0b0a24 60%,#020210);--d-mark:rgba(165,180,252,.22);--d-shine:2.4s;--d-ring:#818cf8;--d-ringw:4px;--d-eyebrow:#c7d2fe;--d-go:#c7d2fe}
.mhbt-d-CHAOS{--d-name:#fbcfe8;--d-bg:radial-gradient(70% 50% at 15% 10%,rgba(236,72,153,.55),transparent 65%),radial-gradient(70% 50% at 90% 95%,rgba(34,211,238,.5),transparent 65%),linear-gradient(160deg,#1a0420,#05010a);--d-mark:rgba(255,255,255,.18);--d-shine:2.1s;--d-ring:#f472b6;--d-ringw:4px;--d-eyebrow:#a5f3fc;--d-go:#fbcfe8}
.mhbt-d-ULTIMATE{--d-name:#f1f5f9;--d-bg:radial-gradient(90% 55% at 50% 0%,rgba(255,255,255,.35),transparent 60%),linear-gradient(160deg,#334155,#0f172a 55%,#000);--d-mark:rgba(255,255,255,.22);--d-shine:1.9s;--d-ring:#f8fafc;--d-ringw:4px;--d-eyebrow:#e2e8f0;--d-sheen:rgba(255,255,255,.55);--d-go:#e2e8f0}
.mhbt-d-INFINITY,.mhbt-d-GOD,.mhbt-d-RAGNAROK,.mhbt-d-HELHEIM,.mhbt-d-ETERNAL,.mhbt-d-INFERNO,.mhbt-d-EREBUS,.mhbt-d-ACHERON,.mhbt-d-COCYTUS{--d-name:#fef08a;--d-name:#99f6e4;--d-deep:rgba(250,204,21,.25);--d-bg:radial-gradient(2px 2px at 20% 30%,#fff,transparent),radial-gradient(1.5px 1.5px at 70% 20%,#fff,transparent),radial-gradient(1.5px 1.5px at 40% 75%,#fff,transparent),radial-gradient(90% 60% at 50% 0%,rgba(250,204,21,.4),transparent 60%),linear-gradient(160deg,#0c1445,#020617 60%,#000);--d-mark:rgba(253,224,71,.24);--d-shine:1.7s;--d-ring:#facc15;--d-ringw:5px;--d-eyebrow:#fde68a;--d-sheen:rgba(253,224,71,.5);--d-go:#fde68a}
.mhbt-d-GOD{--d-name:#fffbeb;--d-bg:radial-gradient(90% 60% at 50% 0%,rgba(255,255,255,.55),transparent 55%),radial-gradient(80% 50% at 50% 100%,rgba(250,204,21,.45),transparent 65%),linear-gradient(160deg,#78350f,#1c1003 55%,#000);--d-ring:#fff7d6;--d-ringw:6px;--d-shine:1.5s;--d-sheen:rgba(255,255,255,.7);--d-mark:rgba(255,247,214,.28)}
.mhbt-d-RAGNAROK{--d-name:#fed7aa;--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(239,68,68,.75),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(250,204,21,.45),transparent 65%),linear-gradient(170deg,#3b0505,#120000 55%,#000);--d-ring:#f59e0b;--d-ringw:6px;--d-shine:1.3s;--d-sheen:rgba(254,215,170,.65);--d-mark:rgba(252,165,165,.28);--d-eyebrow:#fed7aa;--d-go:#fed7aa}
.mhbt-d-HELHEIM{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(45,212,191,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(167,139,250,.45),transparent 65%),linear-gradient(170deg,#042f2e,#020617 55%,#000);--d-ring:#5eead4;--d-ringw:6px;--d-shine:1.2s;--d-sheen:rgba(204,251,241,.6);--d-mark:rgba(153,246,228,.26);--d-eyebrow:#99f6e4;--d-go:#ccfbf1}
.mhbt-d-ETERNAL{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(236,72,153,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(249,168,212,.45),transparent 65%),linear-gradient(170deg,#3b0a2a,#12030d 55%,#000);--d-ring:#f9a8d4;--d-ringw:6px;--d-shine:1.1s;--d-sheen:rgba(252,231,243,.6);--d-mark:rgba(249,168,212,.26);--d-eyebrow:#f9a8d4;--d-go:#fce7f3}
.mhbt-d-INFERNO{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(249,115,22,.6),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(253,186,116,.45),transparent 65%),linear-gradient(170deg,#431407,#120502 55%,#000);--d-ring:#fdba74;--d-ringw:6px;--d-shine:1.0s;--d-sheen:rgba(255,237,213,.6);--d-mark:rgba(253,186,116,.28);--d-eyebrow:#fdba74;--d-go:#ffedd5}
.mhbt-d-EREBUS{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(219,39,119,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(244,114,182,.45),transparent 65%),linear-gradient(170deg,#500724,#14020a 55%,#000);--d-ring:#f9a8d4;--d-ringw:6px;--d-shine:0.95s;--d-sheen:rgba(252,231,243,.6);--d-mark:rgba(249,168,212,.3);--d-eyebrow:#f9a8d4;--d-go:#fce7f3;--d-name:#fbcfe8}
.mhbt-d-ACHERON{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(99,102,241,.55),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(165,180,252,.45),transparent 65%),linear-gradient(170deg,#1e1b4b,#030712 55%,#000);--d-ring:#a5b4fc;--d-ringw:6px;--d-shine:0.95s;--d-sheen:rgba(224,231,255,.6);--d-mark:rgba(165,180,252,.3);--d-eyebrow:#a5b4fc;--d-go:#e0e7ff;--d-name:#c7d2fe}
.mhbt-d-COCYTUS{--d-bg:radial-gradient(90% 60% at 50% 100%,rgba(103,232,249,.5),transparent 62%),radial-gradient(70% 45% at 50% 0%,rgba(224,242,254,.45),transparent 65%),linear-gradient(170deg,#082f49,#020617 55%,#000);--d-ring:#a5f3fc;--d-ringw:6px;--d-shine:0.9s;--d-sheen:rgba(240,249,255,.65);--d-mark:rgba(165,243,252,.3);--d-eyebrow:#a5f3fc;--d-go:#e0f2fe}
@keyframes mhbtRainbow{from{background-position:0% 0}to{background-position:300% 0}}
@media (prefers-reduced-motion:reduce){.mhbt-tile::after,.mhbt-d-Legend::before{animation:none!important}}
.mhbt-go::after{content:" ▶";font-size:11px;font-style:normal}
.mhbt-go{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mhbt-go.sm{font-size:12px;letter-spacing:0}
.mhbt-pb{flex:1 1 0;min-width:0;min-height:36px;border-radius:10px;font-size:11px;font-weight:900;white-space:nowrap;color:#0f172a;background:rgba(255,255,255,.45);box-shadow:inset 0 1px 0 rgba(255,255,255,.6)}
.mhbt-pb:active{transform:scale(.96)}
.mhbt-score small{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.3}
.mhbt-go.sm{white-space:normal;word-break:keep-all;overflow-wrap:anywhere;line-height:1.15;font-size:11px;padding:2px 8px}
.mhbs-hint{text-align:center;font-size:8px;font-weight:900;letter-spacing:.24em;color:rgba(240,171,252,.7)}
.mhbs-arrow{display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:9999px;color:#fff;background:rgba(14,9,38,.78);border:1px solid rgba(255,255,255,.18);box-shadow:0 4px 14px rgba(0,0,0,.4)}
.mhbs-dot{width:6px;height:6px;border-radius:9999px;background:rgba(255,255,255,.22);transition:all .2s}
.mhbs-dot.on{width:16px;background:linear-gradient(90deg,#f0abfc,#a78bfa)}
.mhms-in{animation:mhmsIn .45s cubic-bezier(.2,.9,.3,1.2) both}
/* MFバトルカードを初めて開いたとき、最初に押す所だけ光らせる縁(84-screen-card-battle.jsx。一度きり) */
.mhcard-first-glow{filter:drop-shadow(0 0 4px #fde047) drop-shadow(0 0 10px rgba(253,224,71,.8));animation:mhcardFirstGlow 1.3s ease-in-out infinite}
@keyframes mhcardFirstGlow{0%,100%{filter:drop-shadow(0 0 3px #fde047) drop-shadow(0 0 6px rgba(253,224,71,.5))}50%{filter:drop-shadow(0 0 6px #fff7b0) drop-shadow(0 0 16px rgba(253,224,71,1))}}
.mhmv-mvp{animation:mhmvGlow 1.8s ease-in-out infinite}
.mhmv-mvp::after{content:"";position:absolute;top:-30%;bottom:-30%;left:-70%;width:45%;transform:skewX(-20deg);background:linear-gradient(90deg,transparent,rgba(255,236,170,.45),transparent);animation:mhmsShine 2.6s ease-in-out infinite;pointer-events:none}
.mhmv-badge{animation:mhmvPop .5s cubic-bezier(.2,1.4,.4,1) both}
.mhmv-ring{box-shadow:0 0 0 3px #fcd34d,0 0 12px 2px rgba(252,211,77,.6)}
@keyframes mhmvGlow{0%,100%{box-shadow:0 0 10px 1px rgba(252,211,77,.55),inset 0 0 12px rgba(252,211,77,.25)}50%{box-shadow:0 0 22px 5px rgba(244,114,182,.75),inset 0 0 18px rgba(252,211,77,.4)}}
@keyframes mhmvPop{0%{transform:translateX(-50%) scale(.3);opacity:0}100%{transform:translateX(-50%) scale(1);opacity:1}}
.mhms-in-left{animation:mhmsInLeft .5s ease-out both}
@keyframes mhmsSway{0%,100%{transform:rotate(-14deg)}50%{transform:rotate(14deg)}}
@keyframes mhmsPulse{0%,100%{opacity:.75}50%{opacity:1}}
@keyframes mhmsRise{0%{transform:translateY(0) rotate(-8deg);opacity:0}12%{opacity:1}100%{transform:translateY(-115vh) rotate(12deg);opacity:0}}
@keyframes mhmsTwinkle{0%,100%{opacity:0;transform:scale(.4)}50%{opacity:1;transform:scale(1)}}
@keyframes mhmsFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
@keyframes mhmsShine{0%,55%{transform:translateX(0) skewX(-20deg)}100%{transform:translateX(420%) skewX(-20deg)}}
@keyframes mhmsIn{from{opacity:0;transform:translateX(24px) scale(.96)}to{opacity:1;transform:none}}
@keyframes mhmsInLeft{from{opacity:0;transform:translateX(-24px)}to{opacity:1;transform:none}}
.mhms-stage[data-mhms-rest] :is(.mhms-beam,.mhms-floor,.mhms-note,.mhms-spark,.mhms-glow,.mhms-float),.mhms-stage[data-mhms-rest] .mhms-card::after{animation-play-state:paused!important}
.mhms-idle .mhms-beam,.mhms-idle .mhms-floor,.mhms-idle .mhms-note,.mhms-idle .mhms-spark,.mhms-idle .mhms-glow,.mhms-idle .mhms-float,.mhms-idle .mhms-card::after{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.mhcard-first-glow{animation:none}.mhms-beam,.mhms-floor,.mhms-note,.mhms-spark,.mhms-glow,.mhms-float,.mhms-card::after,.mhms-in,.mhms-in-left,.mhmv-mvp,.mhmv-mvp::after,.mhmv-badge{animation:none!important}.mhms-note,.mhms-spark{display:none}}
`;
const RHYTHM_MODE_ASSISTANT_FRAMES = Object.freeze({
  momosuke: {
    zoom: 1,
    cx: 0.5,
    cy: 0,
    top: 0.02,
    show: 0.8
  },
  dra: {
    zoom: 0.85,
    cx: 0.5,
    cy: 0.5,
    top: 0.4,
    show: 0.75
  },
  atsu: {
    zoom: 1.1,
    cx: 0.48,
    cy: 0,
    top: 0.02,
    show: 0.6
  },
  kyuko: {
    zoom: 0.75,
    cx: 0.5,
    cy: 0,
    top: 0.06,
    show: 0.8
  },
  sorashido: {
    zoom: 1,
    cx: 0.5,
    cy: 0,
    top: 0.06,
    show: 0.8
  }
});
const RHYTHM_MODE_SELECT_NOTES = Object.freeze([{
  left: '6%',
  delay: '0s',
  size: 18,
  ch: '♪'
}, {
  left: '22%',
  delay: '-3.2s',
  size: 14,
  ch: '♫'
}, {
  left: '41%',
  delay: '-6.1s',
  size: 20,
  ch: '♪'
}, {
  left: '63%',
  delay: '-1.6s',
  size: 15,
  ch: '♬'
}, {
  left: '80%',
  delay: '-4.8s',
  size: 19,
  ch: '♫'
}, {
  left: '93%',
  delay: '-7.4s',
  size: 13,
  ch: '♪'
}]);
const RHYTHM_MODE_SELECT_SPARKS = Object.freeze([{
  left: '12%',
  top: '18%',
  delay: '0s'
}, {
  left: '34%',
  top: '9%',
  delay: '-.9s'
}, {
  left: '57%',
  top: '22%',
  delay: '-1.8s'
}, {
  left: '76%',
  top: '12%',
  delay: '-.4s'
}, {
  left: '88%',
  top: '34%',
  delay: '-2.2s'
}, {
  left: '48%',
  top: '40%',
  delay: '-1.3s'
}]);
function useMhmsRestWhenHidden(ref) {
  React.useEffect(() => {
    const stage = ref.current && ref.current.closest ? ref.current.closest('.mhms-stage') : null;
    if (!stage || typeof document === 'undefined') return undefined;
    const check = () => {
      let rest = false;
      try {
        rest = !!document.hidden || !!document.querySelector('[aria-modal="true"],[role="dialog"]');
      } catch (e) {
        rest = false;
      }
      if (rest) {
        if (!stage.hasAttribute('data-mhms-rest')) stage.setAttribute('data-mhms-rest', '');
      } else if (stage.hasAttribute('data-mhms-rest')) stage.removeAttribute('data-mhms-rest');
    };
    check();
    const t = setInterval(check, 500);
    if (t && typeof t.unref === 'function') t.unref();
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', check);
      if (stage.hasAttribute('data-mhms-rest')) stage.removeAttribute('data-mhms-rest');
    };
  }, []);
}
const RHYTHM_MODE_SELECT_IDLE_MS = 10000;
function RhythmModeSelectStage({
  notes = true
}) {
  const fxRef = React.useRef(null);
  useMhmsRestWhenHidden(fxRef);
  React.useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return undefined;
    const root = document.documentElement;
    let timer = 0;
    const wake = () => {
      root.classList.remove('mhms-idle');
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.add('mhms-idle'), RHYTHM_MODE_SELECT_IDLE_MS);
    };
    const events = ['pointerdown', 'touchstart', 'keydown', 'wheel'];
    events.forEach(name => window.addEventListener(name, wake, {
      passive: true,
      capture: true
    }));
    wake();
    return () => {
      clearTimeout(timer);
      events.forEach(name => window.removeEventListener(name, wake, {
        capture: true
      }));
      root.classList.remove('mhms-idle');
    };
  }, []);
  return React.createElement("div", {
    className: "mhms-fx",
    "aria-hidden": "true",
    ref: fxRef
  }, React.createElement("span", {
    className: "mhms-beam b1"
  }), React.createElement("span", {
    className: "mhms-beam b2"
  }), React.createElement("span", {
    className: "mhms-beam b3"
  }), React.createElement("span", {
    className: "mhms-floor"
  }), RHYTHM_MODE_SELECT_SPARKS.map((sp, i) => React.createElement("span", {
    key: `s${i}`,
    className: "mhms-spark",
    style: {
      left: sp.left,
      top: sp.top,
      animationDelay: sp.delay
    }
  })), notes && RHYTHM_MODE_SELECT_NOTES.map((n, i) => React.createElement("span", {
    key: `n${i}`,
    className: "mhms-note",
    style: {
      left: n.left,
      fontSize: `${n.size}px`,
      animationDelay: n.delay
    }
  }, n.ch)));
}
function BattleScreenHead({
  eyebrow,
  title,
  accent = 'text-white',
  accentStyle = null,
  note = '',
  onBack = null,
  disabled = false,
  right = null,
  backLabel = '戻る'
}) {
  return React.createElement("header", {
    className: "relative z-10 -mx-4 mb-1.5 flex h-[52px] shrink-0 items-center gap-1.5 border-b border-fuchsia-300/20 bg-slate-950/70 px-2"
  }, onBack && React.createElement("button", {
    type: "button",
    "aria-label": backLabel,
    onClick: onBack,
    disabled: disabled,
    className: "flex min-h-[44px] shrink-0 items-center gap-0.5 rounded-xl px-1.5 text-slate-300 active:scale-90 disabled:opacity-30"
  }, React.createElement(ArrowLeft, {
    size: 20
  }), React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black"
  }, backLabel)), React.createElement("div", {
    className: "min-w-0 flex-1 leading-none"
  }, React.createElement("b", {
    className: `block truncate text-xl font-black leading-tight tracking-wider ${accentStyle ? '' : accent}`,
    style: accentStyle || undefined
  }, title), note && React.createElement("small", {
    className: "block truncate text-[10px] font-black text-slate-300/90"
  }, note)), right && React.createElement("div", {
    className: "shrink-0"
  }, right));
}
function useModeSelectStageCss() {
  React.useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-rhythm-mode-select-css')) return;
    const tag = document.createElement('style');
    tag.id = 'mh-rhythm-mode-select-css';
    tag.textContent = RHYTHM_MODE_SELECT_CSS;
    document.head.appendChild(tag);
  }, []);
}
function ModeSelectAssistToggles({
  assistant,
  showArt,
  showComment,
  onToggle,
  cls,
  withLabel
}) {
  return onToggle ? React.createElement("div", {
    "data-rhythm-mode-assistant-toggles": true,
    role: "group",
    "aria-label": "助手の表示",
    className: `flex items-center gap-1.5 ${cls}`
  }, withLabel && React.createElement("small", {
    className: "mr-auto text-[10px] font-black text-slate-400"
  }, "助手 ", assistant ? assistant.name : ''), [['modeSelectArt', showArt, '立ち絵', 'data-rhythm-mode-toggle-art'], ['modeSelectComment', showComment, 'コメント', 'data-rhythm-mode-toggle-comment']].map(([key, on, label, attr]) => React.createElement("button", {
    key: key,
    type: "button",
    [attr]: '',
    "aria-pressed": on,
    onClick: () => onToggle(key),
    className: `min-h-[32px] rounded-full border px-2.5 text-[10px] font-black ${on ? 'border-emerald-300 bg-emerald-700/85 text-white' : 'border-white/25 bg-slate-900/75 text-slate-200'}`
  }, label, " ", on ? 'ON' : 'OFF'))) : null;
}
const RHYTHM_MODE_ASSISTANT_DEFAULT_SHOW = 0.8;
const RHYTHM_MODE_STAND_FACE = Object.freeze({
  h: 0.16,
  w: 0.4,
  below: 2.0,
  eyeMin: 2.4,
  topPad: 0.6,
  headLen: 2.63,
  upMax: 1.5,
  lowH: 0.22,
  lowPx: 20,
  lowBelow: 0.8,
  visCut: 0.04
});
const rhythmModeStandFacePlace = (face, box, natH) => {
  if (!face || !box || !Number.isFinite(face.cx) || !Number.isFinite(face.eye) || !Number.isFinite(face.chin) || !(box.ar > 0)) return null;
  const vis = box.b - box.t,
    faceI = vis * (face.chin - face.eye);
  if (!(faceI > 0.005)) return null;
  const R = RHYTHM_MODE_STAND_FACE;
  const topK = Number.isFinite(face.top) ? (face.eye - face.top) / (face.chin - face.eye) : 1.63;
  const visTopK = (face.eye - R.visCut) / (face.chin - face.eye);
  const canvasTopK = (box.t + vis * face.eye - R.visCut) / faceI;
  const eyeK = Math.max(R.eyeMin, topK + R.topPad, visTopK, canvasTopK);
  const kh = Math.min(R.h, 1 / (eyeK + 1 + R.below));
  const eyeI = box.t + vis * face.eye,
    cxI = box.l + (box.r - box.l) * face.cx;
  const cap = natH > 0 ? ` ${(natH * faceI * R.upMax).toFixed(1)}px,` : '';
  const hw = Number.isFinite(face.hl) && Number.isFinite(face.hr) && face.hl + face.hr > 0.5 ? {
    l: face.hl,
    r: face.hr
  } : null;
  const wCap = hw ? `min(${(R.w * 100).toFixed(1)}cqw, min(var(--mhms-fxw), 100cqw - var(--mhms-fxw)) * ${(2 / (hw.l + hw.r)).toFixed(4)})` : `${(R.w * 100).toFixed(1)}cqw`;
  const F = `max(min(${(kh * 100).toFixed(3)}cqh,${cap} ${wCap}), min(${(R.lowH * 100).toFixed(1)}cqh, ${R.lowPx}px, ${(100 / (eyeK + 1 + R.lowBelow)).toFixed(3)}cqh${hw ? ', ' + wCap : ''}), min(${(faceI * 100).toFixed(3)}cqh, ${wCap}))`;
  const wK = box.ar / faceI;
  return {
    width: `calc(${F} * ${wK.toFixed(4)})`,
    left: `calc(var(--mhms-fx) - ${F} * ${(cxI * wK + (hw ? (hw.r - hw.l) / 2 : 0)).toFixed(4)})`,
    top: `max(calc(min(${F} * ${eyeK.toFixed(4)}, 100cqh - ${F} * ${(1 + R.lowBelow).toFixed(2)}) - ${F} * ${(eyeI / faceI).toFixed(4)}), calc(100cqh - ${F} * ${(1 / faceI).toFixed(4)}))`
  };
};
const RHYTHM_MODE_CQ_OK = typeof window !== 'undefined' && !!window.CSS && typeof window.CSS.supports === 'function' && window.CSS.supports('width', '1cqh');
function ModeSelectAssistantPanel({
  assistant,
  showArt,
  showComment,
  onToggle,
  artCorner = null
}) {
  const [artRatio, setArtRatio] = React.useState(null);
  const [artNatH, setArtNatH] = React.useState(0);
  const artSrc = assistant && assistant.image;
  React.useEffect(() => {
    setArtRatio(null);
    setArtNatH(0);
  }, [artSrc]);
  const standFace = assistant && RHYTHM_MODE_CQ_OK && /\/assistant\/stand-[a-z0-9-]+\//i.test(artSrc || '') && typeof assistantLifeStandFace === 'function' ? assistantLifeStandFace(assistant.id, artSrc) : null;
  const standFaceOk = !!(standFace && Number.isFinite(standFace.cx));
  const [standBox, setStandBox] = React.useState(null);
  React.useEffect(() => {
    setStandBox(null);
    if (!standFaceOk || typeof assistantLifeStandBox !== 'function') return undefined;
    let alive = true;
    assistantLifeStandBox(artSrc).then(b => {
      if (alive) setStandBox(b || null);
    });
    return () => {
      alive = false;
    };
  }, [artSrc, standFaceOk]);
  const standPlace = standFaceOk && standBox ? rhythmModeStandFacePlace(standFace, standBox, artNatH) : null;
  if (!assistant || !(showArt || showComment)) return null;
  const onArtLoad = e => {
    const im = e.currentTarget;
    if (im.naturalWidth > 0) {
      setArtRatio(im.naturalHeight / im.naturalWidth);
      setArtNatH(im.naturalHeight);
    }
  };
  const capOf = show => artRatio ? `${(100 / (artRatio * show)).toFixed(2)}cqh` : '9999px';
  return React.createElement("div", {
    "data-rhythm-mode-assistant": true,
    className: `mhms-glass mhms-in-left relative mx-3 mt-2 flex flex-col overflow-hidden rounded-3xl landscape:m-0 landscape:w-[32%] landscape:flex-none landscape:rounded-none landscape:border-0 landscape:bg-none landscape:shadow-none ${showArt ? 'min-h-[150px] flex-1' : 'flex-none'}`
  }, showArt && React.createElement("div", {
    "data-rhythm-mode-assistant-art-box": true,
    className: "mhms-art-box relative min-h-0 flex-1 overflow-hidden"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "mhms-glow"
  }), React.createElement(ModeSelectAssistToggles, {
    assistant: assistant,
    showArt: showArt,
    showComment: showComment,
    onToggle: onToggle,
    cls: "mhms-art-toggles absolute bottom-1.5 right-1.5 z-20",
    withLabel: false
  }), artCorner, React.createElement("div", {
    className: "mhms-float pointer-events-none absolute inset-0"
  }, standPlace ? React.createElement("img", {
    "data-rhythm-mode-assistant-art": true,
    "data-rhythm-mode-assistant-art-face": true,
    src: assistant.image,
    alt: "",
    draggable: false,
    onLoad: onArtLoad,
    className: "mhms-art-face absolute max-w-none",
    style: {
      width: standPlace.width,
      height: 'auto',
      left: standPlace.left,
      top: standPlace.top
    }
  }) : RHYTHM_MODE_ASSISTANT_FRAMES[assistant.id] ? (() => {
    const fr = RHYTHM_MODE_ASSISTANT_FRAMES[assistant.id];
    const ex = (/_([a-z]+)\.(?:png|webp)$/i.exec(assistant.image || '') || [])[1];
    const cx = fr.cxBy && fr.cxBy[ex] || fr.cx;
    const masks = [Number.isFinite(fr.fadeBottom) ? `linear-gradient(to bottom, #000 ${fr.fadeBottom * 100}%, transparent 100%)` : null, Number.isFinite(fr.fadeSides) ? `linear-gradient(to right, transparent 0%, #000 ${fr.fadeSides * 100}%, #000 ${100 - fr.fadeSides * 100}%, transparent 100%)` : null].filter(Boolean);
    const mask = masks.length ? {
      WebkitMaskImage: masks.join(', '),
      maskImage: masks.join(', '),
      WebkitMaskComposite: masks.length > 1 ? 'source-in' : undefined,
      maskComposite: masks.length > 1 ? 'intersect' : undefined
    } : {};
    return React.createElement("img", {
      "data-rhythm-mode-assistant-art": true,
      src: assistant.image,
      alt: "",
      draggable: false,
      onLoad: onArtLoad,
      className: "mhms-art-img absolute max-w-none",
      style: {
        '--mhms-w': `${fr.zoom * 100}%`,
        '--mhms-cover': '0px',
        '--mhms-cap': capOf(fr.show || 1),
        height: 'auto',
        left: '50%',
        top: `${fr.top * 100}%`,
        transform: `translate(-${cx * 100}%, -${fr.cy * 100}%)`,
        ...mask
      }
    });
  })() : React.createElement("img", {
    "data-rhythm-mode-assistant-art": true,
    src: assistant.image,
    alt: "",
    draggable: false,
    onLoad: onArtLoad,
    className: "mhms-art-img absolute max-w-none [--mhms-y:0.22] landscape:[--mhms-y:0.3]",
    style: {
      ...(artRatio && artRatio > 1.1 ? {
        '--mhms-y': 0.03
      } : null),
      '--mhms-w': '100%',
      '--mhms-cover': artRatio ? `${(100 / artRatio).toFixed(2)}cqh` : '0px',
      '--mhms-cap': capOf(RHYTHM_MODE_ASSISTANT_DEFAULT_SHOW),
      height: 'auto',
      left: '50%',
      top: 'calc(var(--mhms-y) * 100%)',
      transform: 'translate(-50%, calc(var(--mhms-y) * -100%))'
    }
  }))), !showArt && React.createElement(ModeSelectAssistToggles, {
    assistant: assistant,
    showArt: showArt,
    showComment: showComment,
    onToggle: onToggle,
    cls: "mx-2 mt-2 justify-end",
    withLabel: true
  }), showComment && React.createElement("p", {
    "data-rhythm-mode-assistant-line": true,
    className: `mhms-bubble ${showArt ? '' : 'mhms-bubble-alone'} relative z-10 m-1.5 shrink-0 rounded-2xl border-2 bg-slate-900/95 px-3 py-1.5 text-[12px] font-bold leading-snug text-white shadow-lg landscape:text-[11px]`,
    style: {
      ...JA_WRAP_STYLE,
      borderColor: assistant.accent
    }
  }, React.createElement("b", {
    className: "mr-1.5 text-[10px]",
    style: {
      color: assistant.accent
    }
  }, assistant.name), jaWrap(assistant.text)));
}
const RHYTHM_BUDDY_LEAVE_GUARD_MS = 500;
function RhythmQuickRunPill({
  info,
  onRestart = null,
  onResume = null,
  widthClass = ''
}) {
  const [failed, setFailed] = React.useState(false);
  if (!info) return null;
  const resumable = !!(info.finished && info.canResume && onResume);
  const restartable = !resumable && !!(info.finished && info.canRestart && onRestart);
  if (resumable || restartable) {
    const run = resumable ? onResume : onRestart;
    const label = resumable ? '▶ 周回を再開する' : '⚔ 周回を始め直す';
    return React.createElement("button", {
      type: "button",
      "data-rhythm-multi-quick-run": true,
      "data-rhythm-multi-quick-run-restart": restartable ? '' : undefined,
      "data-rhythm-multi-quick-run-resume": resumable ? '' : undefined,
      disabled: restartable && !!info.processing,
      "aria-label": `${info.reason}。${resumable ? '続きから再開する' : '1周目から始め直す'}`,
      title: failed ? 'いま周回を始められませんでした' : info.reason,
      onClick: () => {
        const ok = run();
        setFailed(!ok);
      },
      className: `${widthClass} min-h-[32px] shrink truncate rounded-full border px-2 py-1 text-[10px] font-black active:scale-[.97] disabled:opacity-50 ${failed ? 'border-red-300/60 bg-red-950/40 text-red-200' : resumable ? 'border-emerald-300/60 bg-emerald-900/40 text-emerald-100' : 'border-amber-300/60 bg-amber-900/40 text-amber-100'}`
    }, restartable && info.processing ? '記録しています…' : failed ? '始められませんでした' : label);
  }
  return React.createElement("small", {
    "data-rhythm-multi-quick-run": true,
    className: `${widthClass} shrink truncate rounded-full border px-2 py-1 text-[10px] font-black ${info.finished ? 'border-amber-300/50 text-amber-200' : 'border-fuchsia-400/40 text-fuchsia-100'}`
  }, info.finished ? info.reason : `🔁 WAVE ${info.wave}/10・${info.loops}周目${info.catchingUp ? '・追いつき中' : ''}`);
}
const RHYTHM_WATCH_JUDGMENT_VIEW = Object.freeze([{
  id: 'MARVELOUS',
  short: 'MARVELOUS',
  color: '#fde047'
}, {
  id: 'EXCELLENT',
  short: 'EXCELLENT',
  color: '#fdba74'
}, {
  id: 'GREAT',
  short: 'GREAT',
  color: '#86efac'
}, {
  id: 'GOOD',
  short: 'GOOD',
  color: '#93c5fd'
}, {
  id: 'BAD',
  short: 'BAD',
  color: '#c4b5fd'
}, {
  id: 'MISS',
  short: 'MISS',
  color: '#fca5a5'
}]);
const rhythmWatchClock = ms => {
  const t = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
const useRhythmWatchView = () => {
  const [, bump] = React.useReducer(n => n + 1, 0);
  React.useEffect(() => RHYTHM_WATCH.on(bump), []);
  return RHYTHM_WATCH.view();
};
const RHYTHM_WATCH_LANE_COLORS = Object.freeze({
  TAP: '#38bdf8',
  HOLD: '#34d399',
  FLICK: '#f472b6',
  SLIDE: '#a78bfa'
});
const RHYTHM_WATCH_LANE_SPAN_MS = 1800;
const RHYTHM_WATCH_LANE_DELAY_MS = 1500;
const rhythmWatchChartOf = (songs, songId, diffId) => {
  const song = (songs || []).find(x => x.songId === songId);
  const chart = song && song.difficulties ? song.difficulties[diffId] : null;
  return chart && Array.isArray(chart.notes) && chart.notes.length ? chart : null;
};
function RhythmWatchLaneFlat({
  chart
}) {
  const ref = React.useRef(null);
  React.useEffect(() => {
    const cv = ref.current;
    if (!cv || !chart) return undefined;
    const ctx = cv.getContext('2d');
    const notes = chart.notes;
    const lanes = Math.max(1, Math.min(8, Number(chart.laneCount) || 5));
    let raf = 0;
    let last = 0;
    let alive = true;
    const scrollAt = typeof rhythmScrollLocal === 'function' ? rhythmScrollLocal(chart, RHYTHM_WATCH_LANE_SPAN_MS) : null;
    const firstFrom = t => {
      let lo = 0;
      let hi = notes.length;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        if (notes[mid].timeMs < t) lo = mid + 1;else hi = mid;
      }
      return lo;
    };
    const frame = stamp => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      if (stamp - last < 33) return;
      last = stamp;
      const v = RHYTHM_WATCH.view();
      if (!v || !ctx) return;
      const row = v.rows[v.focus];
      const w = cv.clientWidth;
      const h = cv.clientHeight;
      if (!(w > 0 && h > 0)) return;
      const dpr = Math.min(2, typeof window !== 'undefined' && window.devicePixelRatio || 1);
      if (cv.width !== Math.round(w * dpr)) {
        cv.width = Math.round(w * dpr);
        cv.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const hitY = h * 0.84;
      const lw = w / lanes;
      const now = (row && row.pAt ? row.p + (Date.now() - row.pAt) : 0) - RHYTHM_WATCH_LANE_DELAY_MS;
      const jm = v.judged[v.focus] || null;
      ctx.strokeStyle = 'rgba(148,163,184,.18)';
      ctx.lineWidth = 1;
      for (let i = 1; i < lanes; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * lw, 0);
        ctx.lineTo(i * lw, h);
        ctx.stroke();
      }
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, hitY);
      ctx.lineTo(w, hitY);
      ctx.stroke();
      const yOf = scrollAt ? (t, g) => hitY - (scrollAt(t, g) - scrollAt(now, g)) / RHYTHM_WATCH_LANE_SPAN_MS * hitY : t => hitY - (t - now) / RHYTHM_WATCH_LANE_SPAN_MS * hitY;
      const horizon = now + RHYTHM_WATCH_LANE_SPAN_MS * (scrollAt ? 4 : 1);
      let shown = null;
      for (let i = firstFrom(now - 4000); i < notes.length; i += 1) {
        const n = notes[i];
        if (n.timeMs > horizon) break;
        const end = Number(n.endTimeMs) > n.timeMs ? Number(n.endTimeMs) : n.timeMs;
        if (end < now - 400) continue;
        const code = jm && jm.has(i) ? jm.get(i) : -1;
        const x = Math.max(0, Math.min(lanes - 1, Number(n.lane) || 0)) * lw + lw * 0.1;
        const nw = lw * 0.8;
        const y = yOf(n.timeMs, n.scrollGroup);
        if (scrollAt && y < -12 && (end <= n.timeMs || yOf(end, n.scrollGroup) < -12)) continue;
        const passed = n.timeMs < now - 80;
        ctx.globalAlpha = code >= 0 ? passed ? 0.25 : 0.9 : passed ? 0.3 : 1;
        ctx.fillStyle = code >= 0 ? RHYTHM_WATCH_JUDGMENT_VIEW[code].color : RHYTHM_WATCH_LANE_COLORS[n.type] || '#38bdf8';
        if (end > n.timeMs) {
          const yEnd = yOf(end, n.scrollGroup);
          ctx.fillRect(x + nw * 0.2, yEnd, nw * 0.6, Math.max(2, y - yEnd));
        }
        ctx.fillRect(x, y - 6, nw, 12);
        ctx.globalAlpha = 1;
        if (code >= 0 && Math.abs(n.timeMs - now) < 250) {
          ctx.globalAlpha = 1 - Math.abs(n.timeMs - now) / 250;
          ctx.fillStyle = RHYTHM_WATCH_JUDGMENT_VIEW[code].color;
          ctx.beginPath();
          ctx.arc(x + nw / 2, hitY, lw * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        if (code >= 0 && n.timeMs <= now && now - n.timeMs < 700) shown = {
          code,
          age: now - n.timeMs
        };
      }
      ctx.globalAlpha = 1;
      if (shown) {
        ctx.globalAlpha = 1 - shown.age / 700;
        ctx.fillStyle = RHYTHM_WATCH_JUDGMENT_VIEW[shown.code].color;
        ctx.font = 'italic 900 22px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(RHYTHM_WATCH_JUDGMENT_VIEW[shown.code].short, w / 2, hitY - h * 0.18);
        ctx.globalAlpha = 1;
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
    };
  }, [chart]);
  return React.createElement("canvas", {
    ref: ref,
    "data-rhythm-watch-lane": true,
    className: "absolute inset-0 h-full w-full"
  });
}
const RHYTHM_WATCH_RUN_ON_MS = 3000;
const RHYTHM_WATCH_NOTE_H = 20;
const rhythmWatchSettings = () => {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(RHYTHM_SETTINGS_KEY) : null;
    return normalizeRhythmSettings(raw ? JSON.parse(raw) : null);
  } catch (_) {
    return normalizeRhythmSettings(null);
  }
};
const rhythmWatchUseFlat = () => typeof rhythmBuildCanvasRenderer !== 'function' || typeof rhythmNoteCanvasGeometry !== 'function';
const rhythmWatchPosition = (row, nowMs = Date.now()) => {
  if (!row || !row.pAt) return {
    p: 0,
    waiting: false,
    known: false
  };
  const age = Math.max(0, nowMs - row.pAt);
  return {
    p: row.p + Math.min(age, RHYTHM_WATCH_RUN_ON_MS),
    waiting: age > RHYTHM_WATCH_RUN_ON_MS,
    known: true
  };
};
const RHYTHM_WATCH_AUDIO_TICK_MS = 250;
const RHYTHM_WATCH_AUDIO_DRIFT_MS = 300;
const RHYTHM_WATCH_AUDIO = (() => {
  let on = false;
  const listeners = new Set();
  return {
    on: () => on,
    set(next) {
      const v = !!next;
      if (v === on) return;
      on = v;
      listeners.forEach(fn => {
        try {
          fn(on);
        } catch (_) {}
      });
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    }
  };
})();
const useRhythmWatchAudioOn = () => {
  const [on, setOn] = React.useState(() => RHYTHM_WATCH_AUDIO.on());
  React.useEffect(() => {
    setOn(RHYTHM_WATCH_AUDIO.on());
    return RHYTHM_WATCH_AUDIO.subscribe(setOn);
  }, []);
  return on;
};
const rhythmWatchAudioTarget = () => {
  const st = RHYTHM_WATCH.view();
  if (!st || st.phase !== 'playing') return null;
  const pos = rhythmWatchPosition(st.rows ? st.rows[st.focus] : null);
  return pos.known ? {
    ms: pos.p - RHYTHM_WATCH_LANE_DELAY_MS,
    waiting: pos.waiting
  } : null;
};
const useRhythmWatchAudio = (trackId, round) => {
  React.useEffect(() => {
    if (!trackId || typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.startRhythmTrack !== 'function') return undefined;
    RHYTHM_WATCH_AUDIO.set(true);
    let alive = true;
    let handle = null;
    let busy = false;
    let failed = false;
    const volume = () => {
      const v = Number(rhythmWatchSettings().bgmVolume);
      return Number.isFinite(v) ? v : 100;
    };
    const step = async () => {
      if (!alive || busy || failed) return;
      const t = rhythmWatchAudioTarget();
      if (!t || t.ms < 0) return;
      busy = true;
      try {
        if (!handle) {
          const a = await Audio_.startRhythmTrack(trackId, volume(), {
            atMs: t.ms
          });
          if (!alive) {
            if (a) a.stop();
            return;
          }
          if (!a) {
            failed = true;
            return;
          }
          handle = a;
          return;
        }
        if (t.waiting) {
          if (handle.started()) handle.pause();
          return;
        }
        if (handle.paused()) {
          await handle.seek(t.ms);
          return;
        }
        if (handle.ended() && t.ms >= handle.durationMs) return;
        if (Math.abs(handle.songTimeMs() - t.ms) > RHYTHM_WATCH_AUDIO_DRIFT_MS) await handle.seek(t.ms);
      } catch (_) {
        failed = true;
      } finally {
        busy = false;
      }
    };
    const timer = setInterval(step, RHYTHM_WATCH_AUDIO_TICK_MS);
    step();
    return () => {
      alive = false;
      clearInterval(timer);
      if (handle) handle.stop();
      handle = null;
      RHYTHM_WATCH_AUDIO.set(false);
    };
  }, [trackId, round]);
};
function RhythmWatchLane({
  chart,
  song = null,
  wide = false,
  onWaiting = null,
  onMode = null
}) {
  const [flat, setFlat] = React.useState(() => rhythmWatchUseFlat());
  React.useEffect(() => {
    if (onMode) onMode(!flat);
    return () => {
      if (onMode) onMode(false);
    };
  }, [flat]);
  if (flat) return React.createElement(RhythmWatchLaneFlat, {
    chart: chart
  });
  return React.createElement(RhythmWatchLaneRoad, {
    chart: chart,
    song: song,
    wide: wide,
    onWaiting: onWaiting,
    onFail: () => setFlat(true)
  });
}
function RhythmWatchLaneRoad({
  chart,
  song = null,
  wide = false,
  onWaiting,
  onFail
}) {
  const hostRef = React.useRef(null);
  const noteRef = React.useRef(null);
  const fxRef = React.useRef(null);
  const lineRef = React.useRef(null);
  const bandRef = React.useRef(null);
  const judgeRef = React.useRef(null);
  const artRef = React.useRef(null);
  const waitingRef = React.useRef(false);
  const settings = React.useMemo(() => rhythmWatchSettings(), []);
  const eclipse = rhythmEclipseOn(settings);
  const moving = eclipse && rhythmEclipseCanMove(settings);
  const skyChart = React.useMemo(() => eclipse && rhythmChartHasSky(chart?.notes), [chart, eclipse]);
  const [skyPlane, setSkyPlane] = React.useState(null);
  const hud = React.useMemo(() => rhythmCreateHud(), []);
  const stageLevel = typeof rhythmFxStageLevel === 'function' ? rhythmFxStageLevel(settings, rhythmStageLevel(settings)) : 'SIMPLE';
  const artSrc = stageLevel !== 'SIMPLE' && song && typeof rhythmSongArtSrc === 'function' ? rhythmSongArtSrc(song) : '';
  const artSize = typeof rhythmFxArtSize === 'function' ? rhythmFxArtSize(settings) : 256;
  const lineBottom = `${rhythmFiniteStep(settings.judgmentLineHeight, RHYTHM_JUDGMENT_LINE_HEIGHT_MIN, RHYTHM_JUDGMENT_LINE_HEIGHT_MAX, RHYTHM_JUDGMENT_LINE_HEIGHT_STEP, DEFAULT_RHYTHM_SETTINGS.judgmentLineHeight)}%`;
  React.useEffect(() => {
    const canvas = artRef.current;
    if (!canvas || !artSrc) return undefined;
    let alive = true;
    const img = new Image();
    img.onload = () => {
      if (!alive) return;
      try {
        const c = canvas.getContext('2d');
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.dataset.ready = '1';
      } catch (_) {}
    };
    img.src = artSrc;
    return () => {
      alive = false;
      img.onload = null;
    };
  }, [artSrc, artSize]);
  React.useEffect(() => {
    const host = hostRef.current;
    const noteCv = noteRef.current;
    const fxCv = fxRef.current;
    const line = lineRef.current;
    if (!host || !noteCv || !fxCv || !line || !chart) return undefined;
    let renderer = null;
    try {
      if (typeof rhythmApplyNotePalette === 'function') rhythmApplyNotePalette(settings.notePalette);
      if (typeof rhythmApplyNoteShape === 'function') rhythmApplyNoteShape(settings.noteShape);
      renderer = rhythmBuildCanvasRenderer();
      renderer.attach(noteCv, {
        webgl: false,
        gpuBand: false,
        eclipse
      });
      if (renderer.ready === false || !noteCv.getContext) throw new Error('no-renderer');
    } catch (_) {
      try {
        if (renderer) renderer.release();
      } catch (__) {}
      onFail();
      return undefined;
    }
    const notes = chart.notes;
    const camera = moving ? rhythmEclipseCamera(notes) : null;
    const skyNotes = [];
    let skyCover = null;
    const keepSky = {
      base: RHYTHM_SKY_LIFT.base,
      ratio: RHYTHM_SKY_LIFT.ratio,
      line: RHYTHM_JUDGMENT_LINE_Y.ratio,
      rise: RHYTHM_SKY_RISE_MODE.id,
      color: RHYTHM_SKY_SLIDE_COLOR_MODE.id
    };
    if (skyChart) {
      RHYTHM_SKY_RISE_MODE.set(settings.skyRiseType);
      RHYTHM_SKY_SLIDE_COLOR_MODE.set(settings.skySlideColor);
      RHYTHM_SKY_LIFT.set(wide);
    }
    const travelMs = rhythmTravelMsForSpeed(settings.noteSpeed);
    const keepScroll = {
      points: RHYTHM_SCROLL.points,
      back: RHYTHM_SCROLL.back,
      sufMin: RHYTHM_SCROLL.sufMin,
      groups: RHYTHM_SCROLL.groups,
      lerp: RHYTHM_SCROLL.lerp
    };
    rhythmScrollSet(Array.isArray(chart.scrollChanges) && chart.scrollChanges.length ? chart.scrollChanges : null, travelMs, chart.scrollGroups);
    const roadFactor = wide ? RHYTHM_ROAD_WIDTHS[settings.roadWidth] || 1 : 1;
    RHYTHM_ROAD_WIDTH.set(roadFactor);
    const hasTable = !!RHYTHM_SCROLL.points;
    const firstFrom = t => {
      let lo = 0;
      let hi = notes.length;
      while (lo < hi) {
        const mid = lo + hi >> 1;
        if (notes[mid].timeMs < t) lo = mid + 1;else hi = mid;
      }
      return lo;
    };
    let raf = 0;
    let alive = true;
    let sizeKey = '';
    let travel = null;
    let lastHud = '';
    const fired = new Set();
    let prevVis = null;
    const noteH = RHYTHM_WATCH_NOTE_H;
    const frame = () => {
      if (!alive) return;
      raf = requestAnimationFrame(frame);
      const v = RHYTHM_WATCH.view();
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (!v || !(w > 0 && h > 0)) return;
      if (`${w}x${h}/${roadFactor}` !== sizeKey) {
        sizeKey = `${w}x${h}/${roadFactor}`;
        RHYTHM_ROAD_WIDTH.set(roadFactor);
        rhythmLayoutPlayArea(host);
        const areaRect = RHYTHM_VIEW_ROTATION.rectOf(host);
        const lineRect = RHYTHM_VIEW_ROTATION.rectOf(line);
        const spawnY = -noteH + (Number(settings.noteStartPosition) || 0) / 100 * areaRect.height * 0.2;
        const judgmentY = lineRect.top - areaRect.top + lineRect.height / 2 - noteH / 2;
        travel = {
          spawnY,
          judgmentY,
          travelPx: judgmentY - spawnY,
          playAreaHeight: areaRect.height,
          rect: {
            left: 0,
            top: 0,
            width: w,
            height: h
          },
          noteHeight: noteH,
          hitY: lineRect.top + lineRect.height - areaRect.top
        };
        RHYTHM_JUDGMENT_LINE_Y.set((lineRect.top - areaRect.top + lineRect.height / 2) / areaRect.height);
        if (skyChart) {
          const plane = rhythmSkyPlane(eclipse);
          setSkyPlane(plane);
          skyCover = rhythmSkyCoverShape(plane);
        }
        fxCv.width = Math.round(w * 2);
        fxCv.height = Math.round(h * 2);
        const layout = rhythmJudgmentBandLayout(travel, travelMs);
        const band = bandRef.current;
        if (band && layout) {
          band.style.top = `${Math.round(layout.top)}px`;
          band.style.height = `${Math.round(layout.height)}px`;
          band.style.opacity = '1';
          const core = band.querySelector('[data-rhythm-judgment-core]');
          if (core) {
            core.style.top = `${Math.max(0, layout.marvelousTop - layout.top)}px`;
            core.style.height = `${Math.max(1, layout.marvelousBottom - layout.marvelousTop)}px`;
          }
        }
      }
      if (!travel) return;
      const row = v.rows[v.focus];
      const pos = rhythmWatchPosition(row);
      if (pos.waiting !== waitingRef.current) {
        waitingRef.current = pos.waiting;
        if (onWaiting) onWaiting(pos.waiting);
      }
      const vis = pos.p - RHYTHM_WATCH_LANE_DELAY_MS;
      if (prevVis !== null && (vis < prevVis - 2000 || vis > prevVis + 4000)) fired.clear();
      const jm = v.judged[v.focus] || null;
      const rect = travel.rect;
      if (camera && pos.known) camera.draw(host, vis, rect);
      const ready = renderer.begin(rect, {
        nowMs: performance.now(),
        effect: settings.effectAmount,
        lightweight: settings.lightweightMode,
        maxDpr: 2,
        sizeScale: (Number(settings.noteSize) || 100) / 100,
        ...rhythmFxRenderOptions(settings)
      });
      let shown = null;
      if (ready && pos.known) {
        const horizon = vis + travelMs * (hasTable ? 4 : 1.2);
        const sNow = g => rhythmScrollPos(vis, g);
        for (let i = firstFrom(vis - 4000); i < notes.length; i += 1) {
          const n = notes[i];
          if (n.timeMs > horizon) break;
          const hasBody = rhythmNoteHasBody(n);
          const relMs = hasBody ? rhythmReleaseTargetMs(n) : n.timeMs;
          const endMs = hasBody ? Math.max(relMs, Number(n.endTimeMs) || 0, n.timeMs) : n.timeMs;
          const code = jm && jm.has(i) ? jm.get(i) : -1;
          if (code >= 0 && n.timeMs <= vis && vis - n.timeMs < 700) shown = {
            code,
            age: vis - n.timeMs,
            idx: i
          };
          const hit = code >= 0 && code < 5;
          const miss = code === 5 && vis >= n.timeMs + 100;
          const spawnHit = (key, extra) => {
            if (fired.has(key)) return;
            fired.add(key);
            try {
              const at = rhythmProjectLane(Number(n.lane) || 0, travel.hitY / h);
              rhythmSpawnHitEffect(host, {
                centerRatio: at.center,
                widthRatio: at.width * (rhythmNoteIsWide(n) ? 2 : 1),
                judgment: RHYTHM_WATCH_JUDGMENT_VIEW[code].id,
                monster: !!rhythmNoteMonsterSlot(n),
                sky: skyChart && rhythmNoteSkyHeight(n) > 0,
                ...extra
              });
            } catch (_) {}
          };
          if (hit && vis >= n.timeMs && vis - n.timeMs < 300) spawnHit(`${i}s`, {
            flick: n.type === 'FLICK' ? n.flickDir === 'left' || n.flickDir === 'right' ? n.flickDir : 'up' : ''
          });
          if (hit && hasBody && vis >= endMs && vis - endMs < 300) spawnHit(`${i}e`, {
            finish: true
          });
          const holding = hit && hasBody && vis >= n.timeMs && vis < endMs;
          const clearAt = hit ? hasBody ? endMs : n.timeMs : 0;
          const clearing = hit && vis >= clearAt && vis - clearAt < RHYTHM_CLEAR_FLASH_MS;
          if (hit && vis >= clearAt && !clearing) continue;
          const failedTrail = (miss || code < 0 && vis > n.timeMs + 220) && hasBody && vis < endMs;
          const progress = 1 - (rhythmScrollPos(n.timeMs, n.scrollGroup) - sNow(n.scrollGroup)) / travelMs;
          const visible = holding || clearing || failedTrail || progress >= -0.1 && progress <= 1.18;
          if (!visible) continue;
          let yPx = travel.spawnY + rhythmProjectTravelProgress(progress) * travel.travelPx;
          if (holding || clearing) yPx = travel.judgmentY;
          yPx = Math.round(yPx);
          const releaseProgress = 1 - (rhythmScrollPos(relMs, n.scrollGroup) - sNow(n.scrollGroup)) / travelMs;
          const releaseYpx = Math.round(travel.spawnY + rhythmProjectTravelProgress(releaseProgress) * travel.travelPx);
          const bodyPx = Math.max(0, yPx - releaseYpx);
          const geo = rhythmNoteCanvasGeometry(n, yPx, n.lane, rect, noteH, hasBody ? releaseYpx : null, {
            chartNowMs: vis,
            visualTime: vis,
            travelMs,
            spawnY: travel.spawnY,
            travelPx: travel.travelPx,
            gpu: false
          }, hasBody ? bodyPx : 0);
          const depthScale = Math.round((0.56 + geo.scale * 0.44) * 100) / 100;
          const brightness = Math.round((0.72 + geo.scale * 0.28) * 100) / 100;
          const passedUnknown = code < 0 && vis > n.timeMs + 80;
          const options = {
            failed: miss || failedTrail,
            monster: !!rhythmNoteMonsterSlot(n),
            wide: rhythmNoteIsWide(n),
            pressed: holding,
            slideOff: false,
            heldMs: vis - n.timeMs,
            alpha: miss || failedTrail ? 0.34 : passedUnknown ? 0.5 : 1,
            pop: clearing ? Math.min(1, (vis - clearAt) / RHYTHM_CLEAR_FLASH_MS) : null,
            depthScale,
            brightness
          };
          if (skyCover && rhythmNoteIsSky(n)) skyNotes.push({
            n,
            geo,
            options
          });else renderer.drawNote(n, geo, options);
        }
        if (skyCover) {
          renderer.drawSkyCover(skyCover);
          for (const note of skyNotes) renderer.drawNote(note.n, note.geo, note.options);
          skyNotes.length = 0;
        }
      }
      prevVis = vis;
      renderer.end();
      const k = row && row.k ? row.k : null;
      const counts = k ? {
        MARVELOUS: k[0],
        EXCELLENT: k[1],
        GREAT: k[2],
        GOOD: k[3],
        BAD: k[4],
        MISS: k[5]
      } : null;
      const last = shown ? RHYTHM_WATCH_JUDGMENT_VIEW[shown.code].id : '';
      const marks = v.marks && v.marks[v.focus] ? v.marks[v.focus] : null;
      const mark = shown && marks ? marks.get(shown.idx) || 0 : 0;
      const precise = (mark & 1) === 1;
      const fastSlow = mark & 2 ? 'SLOW' : mark & 4 ? 'FAST' : '';
      const key = `${row ? row.c : 0}|${row && row.l != null ? row.l : ''}|${last}|${mark}|${k ? k.join(',') : ''}`;
      if (key !== lastHud) {
        lastHud = key;
        hud.set({
          combo: row ? row.c || 0 : 0,
          life: row && row.l != null ? row.l : RHYTHM_LIFE_MAX,
          last,
          lastPrecise: precise,
          fastSlow,
          counts
        });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      camera?.clear();
      RHYTHM_JUDGMENT_LINE_Y.ratio = keepSky.line;
      if (skyChart) {
        RHYTHM_SKY_LIFT.base = keepSky.base;
        RHYTHM_SKY_LIFT.ratio = keepSky.ratio;
        RHYTHM_SKY_RISE_MODE.set(keepSky.rise);
        RHYTHM_SKY_SLIDE_COLOR_MODE.set(keepSky.color);
      }
      try {
        renderer.release();
      } catch (_) {}
      RHYTHM_SCROLL.points = keepScroll.points;
      RHYTHM_SCROLL.back = keepScroll.back;
      RHYTHM_SCROLL.sufMin = keepScroll.sufMin;
      RHYTHM_SCROLL.groups = keepScroll.groups;
      RHYTHM_SCROLL.lerp = keepScroll.lerp;
      RHYTHM_ROAD_WIDTH.reset();
      RHYTHM_PROJECTION_CAMERA.reset();
      if (waitingRef.current && onWaiting) onWaiting(false);
    };
  }, [chart, wide, eclipse, moving, skyChart, settings]);
  const light = settings.lightweightMode || settings.effectAmount === 'MINIMAL';
  return React.createElement("div", _extends({
    ref: hostRef,
    "data-rhythm-watch-lane": true,
    "data-rhythm-watch-lane-road": true,
    "data-rhythm-play-area": true,
    "data-rhythm-eclipse": eclipse ? '1' : undefined,
    "data-eclipse-move": moving ? '1' : undefined,
    "data-rhythm-watch-stars": settings.stageTheme === 'STARS' ? '1' : undefined,
    "data-rhythm-lightweight": settings.lightweightMode ? 'true' : 'false',
    "data-rhythm-effect": settings.effectAmount,
    "data-rhythm-judgment-fx": settings.judgmentFx === true && !light ? '1' : undefined
  }, rhythmFxAttrs(settings), {
    className: "absolute inset-0",
    style: {
      position: 'absolute',
      overflow: 'hidden',
      touchAction: 'none',
      '--rhythm-note-size-scale': settings.noteSize / 100,
      '--mh-judgment-line-bottom': lineBottom,
      filter: settings.effectAmount === 'MINIMAL' ? 'saturate(.78)' : settings.effectAmount === 'LOW' ? 'saturate(.92)' : 'none'
    }
  }), React.createElement("div", {
    className: "pointer-events-none absolute inset-0 grid",
    style: {
      gridTemplateColumns: `repeat(${RHYTHM_LANE_COUNT},minmax(0,1fr))`
    }
  }, Array.from({
    length: RHYTHM_LANE_COUNT
  }, (_, lane) => React.createElement("div", {
    key: lane,
    "data-rhythm-lane": lane,
    "data-pressed": "false",
    "aria-hidden": "true",
    className: "relative border-r border-white/20 bg-slate-900/40",
    style: {
      borderBottom: '3px solid transparent',
      boxSizing: 'border-box'
    }
  }))), React.createElement("div", {
    className: "pointer-events-none absolute inset-0",
    "aria-hidden": "true"
  }, Array.from({
    length: RHYTHM_LANE_COUNT
  }, (_, index) => React.createElement("i", {
    key: index,
    "data-rhythm-sublane-boundary": ""
  }))), rhythmMoonBackdrop(settings) && React.createElement(RhythmMoonBackdrop, null), stageLevel !== 'SIMPLE' && React.createElement("div", {
    "data-rhythm-stage": stageLevel,
    "data-stage-tier": "0",
    "aria-hidden": "true",
    style: rhythmFxStageStyle(settings)
  }, artSrc && React.createElement("canvas", {
    ref: artRef,
    "data-rhythm-stage-art": true,
    width: artSize,
    height: artSize
  })), rhythmStageThemeActive(settings) && React.createElement(RhythmGrandStage, {
    settings: settings
  }), skyChart && skyPlane && React.createElement(RhythmSkyStage, {
    plane: skyPlane,
    still: light
  }), React.createElement(RhythmHudCombo, {
    hud: hud,
    settings: settings,
    assistOn: false,
    comboPosition: RHYTHM_COMBO_POSITIONS.includes(settings.comboPosition) ? settings.comboPosition : 'CENTER',
    isLandscape: wide,
    comboRef: null,
    comboRingRef: null
  }), React.createElement("div", {
    ref: bandRef,
    "data-rhythm-judgment-band": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 0,
      opacity: 0,
      pointerEvents: 'none',
      zIndex: 2
    }
  }, React.createElement("i", {
    "data-rhythm-judgment-core": true,
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: 0,
      background: 'linear-gradient(180deg,rgba(250,232,255,0),rgba(250,232,255,.26),rgba(250,232,255,0))'
    }
  }), React.createElement("i", {
    "data-rhythm-judgment-edge": true,
    "data-edge": "top",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      top: 0,
      height: '1px',
      background: 'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))'
    }
  }), React.createElement("i", {
    "data-rhythm-judgment-edge": true,
    "data-edge": "bottom",
    "aria-hidden": "true",
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: '1px',
      background: 'linear-gradient(90deg,rgba(103,232,249,0),rgba(103,232,249,.55),rgba(103,232,249,0))'
    }
  })), React.createElement("div", {
    ref: lineRef,
    "data-rhythm-judgment-line": true,
    style: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 'var(--mh-judgment-line-bottom,12%)',
      height: '3px',
      background: 'linear-gradient(90deg,#f0abfc,#cffafe,#f0abfc)',
      boxShadow: light ? 'none' : settings.effectAmount === 'LOW' ? '0 0 8px #67e8f9' : '0 0 18px #67e8f9,0 0 30px #c084fc'
    }
  }), React.createElement("canvas", {
    ref: noteRef,
    "data-rhythm-note-canvas": true,
    "aria-hidden": "true"
  }), React.createElement("div", {
    "data-rhythm-judgment-display": true,
    className: "pointer-events-none absolute left-1/2 z-10 w-[88%] -translate-x-1/2 text-center",
    style: {
      ...rhythmJudgeScaleStyle(settings),
      bottom: 'calc(var(--mh-judgment-line-bottom,12%) + 38px)'
    }
  }, React.createElement(RhythmHudJudgment, {
    hud: hud,
    settings: settings,
    status: "",
    haloKeys: null,
    timingDisplay: "STANDARD",
    judgmentTextRef: judgeRef
  })), React.createElement("div", {
    "data-rhythm-hud": true,
    className: `pointer-events-none absolute z-10 ${wide ? 'left-1.5 top-9' : 'right-1.5 top-9'}`
  }, React.createElement(RhythmHudLife, {
    hud: hud,
    settings: settings,
    isLandscape: wide,
    lifeBoxRef: null,
    lifeDamageRef: null
  })), React.createElement("canvas", {
    ref: fxRef,
    className: "pointer-events-none absolute inset-0 h-full w-full"
  }));
}
const useRhythmWatchShort = wide => {
  const [h, setH] = React.useState(() => typeof window !== 'undefined' ? window.innerHeight : 800);
  React.useEffect(() => {
    const on = () => setH(window.innerHeight);
    window.addEventListener('resize', on);
    on();
    return () => window.removeEventListener('resize', on);
  }, []);
  return !wide && h < 700;
};
function RhythmWatchChat({
  member = false,
  wide = false,
  short = false
}) {
  const mv = useRhythmMultiView();
  const wv = RHYTHM_WATCH.view();
  const list = member ? mv && Array.isArray(mv.chat) ? mv.chat : [] : wv && Array.isArray(wv.chat) ? wv.chat : [];
  const selfId = member ? mv ? mv.selfId : '' : wv ? wv.wid : '';
  const [text, setText] = React.useState('');
  const [note, setNote] = React.useState('');
  const [stampOpen, setStampOpen] = React.useState(false);
  const listRef = React.useRef(null);
  const lastCid = list.length ? list[list.length - 1].cid : '';
  React.useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lastCid]);
  React.useEffect(() => {
    if (!note) return undefined;
    const t = setTimeout(() => setNote(''), 2500);
    return () => clearTimeout(t);
  }, [note]);
  const send = (t, stamp = null) => {
    const r = member ? RHYTHM_MULTI.sendChat(t, stamp) ? 'ok' : 'wait' : RHYTHM_WATCH.say(t, stamp);
    setNote(r === 'wait' ? '続けて送るときは、少し待ってね' : r === 'max' ? `この曲で送れるのは${RHYTHM_WATCH_CHAT_ROUND_MAX}回までです` : '');
    return r === 'ok';
  };
  const submit = () => {
    if (send(text)) setText('');
  };
  return React.createElement("div", {
    "data-rhythm-watch-chat": true,
    className: `mt-1.5 flex shrink-0 flex-col gap-1 rounded-xl border border-slate-700 bg-slate-900/80 p-1.5 ${wide ? 'min-h-0' : ''}`
  }, React.createElement("ul", {
    ref: listRef,
    "data-rhythm-watch-chat-list": true,
    className: `${wide ? 'max-h-[4.4rem]' : short ? 'max-h-[2.3rem]' : 'max-h-[4.2rem]'} min-h-[1.4rem] overflow-y-auto text-[11px] font-bold leading-snug`
  }, !list.length && React.createElement("li", {
    className: "text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap('観戦している人も、ひとことやスタンプを送れます')), list.map(c => {
    const mine = c.id === selfId;
    return React.createElement("li", {
      key: c.cid,
      "data-rhythm-watch-chat-line": c.w ? 'watch' : 'room',
      className: "flex items-center gap-1 py-0.5"
    }, React.createElement("b", {
      className: `max-w-[45%] shrink-0 truncate ${c.w ? 'text-amber-300' : 'text-cyan-200'}`
    }, c.w ? '👁 ' : '', c.name, mine ? '(自分)' : ''), c.sf && MULTI_STAMP.prefs().pic && multiStampFaceSrc(c.sf) ? React.createElement("span", {
      "data-rhythm-watch-chat-stamp": true,
      className: `inline-flex min-w-0 items-center gap-1 rounded-lg py-0.5 pl-0.5 pr-1.5 ${c.w ? 'bg-amber-200 text-amber-950' : 'bg-slate-100 text-slate-900'}`
    }, React.createElement("img", {
      src: multiStampFaceSrc(c.sf),
      alt: "",
      draggable: false,
      decoding: "async",
      className: "block h-7 w-7 shrink-0 rounded-md bg-white object-cover"
    }), React.createElement("span", {
      className: "min-w-0 break-words"
    }, (multiStampWord(c.sw) || {}).text || c.text)) : React.createElement("span", {
      className: `min-w-0 break-words rounded-lg px-1.5 py-0.5 ${c.w ? 'bg-amber-200 text-amber-950' : 'bg-slate-100 text-slate-900'}`
    }, c.text));
  })), stampOpen && React.createElement("div", {
    "data-rhythm-watch-chat-stamps": true,
    className: `${short ? 'max-h-[6rem]' : 'max-h-[7.5rem]'} overflow-y-auto`
  }, React.createElement(MultiStampPalette, {
    onSend: x => send(x.text, {
      f: x.f,
      w: x.w
    }),
    cols: wide ? 4 : 5
  })), (short ? stampOpen : !stampOpen) && React.createElement("div", {
    "data-rhythm-watch-chat-phrases": true,
    className: "grid shrink-0 grid-cols-4 gap-1"
  }, rhythmMultiStampsFor('watch').slice(0, 4).map(t => React.createElement("button", {
    key: t,
    type: "button",
    "data-rhythm-watch-chat-phrase": true,
    onClick: () => send(t),
    className: "min-h-[34px] min-w-0 truncate rounded-full border border-white/20 bg-slate-800 px-1 text-[11px] font-black text-white active:scale-95"
  }, t))), note && React.createElement("small", {
    "data-rhythm-watch-chat-wait": true,
    className: "block text-[11px] font-black text-amber-300"
  }, note), React.createElement("form", {
    className: "flex shrink-0 gap-1.5",
    onSubmit: e => {
      e.preventDefault();
      submit();
    }
  }, React.createElement("button", {
    type: "button",
    "data-rhythm-watch-chat-stamp-toggle": true,
    "aria-pressed": stampOpen,
    "aria-label": short ? stampOpen ? '定型とスタンプを閉じる' : '定型とスタンプを選ぶ' : stampOpen ? '定型の言葉へ' : 'スタンプを選ぶ',
    onClick: () => setStampOpen(x => !x),
    className: `min-h-[40px] shrink-0 whitespace-nowrap rounded-xl border px-2 text-[12px] font-black ${stampOpen ? 'border-cyan-300 bg-cyan-600 text-white' : 'border-cyan-300/50 bg-slate-950 text-cyan-100'}`
  }, wide ? stampOpen ? '💬' : '😊' : short ? stampOpen ? '✕ 閉じる' : '😊 定型・スタンプ' : stampOpen ? '💬 定型' : '😊 スタンプ'), React.createElement("input", {
    "data-rhythm-watch-chat-input": true,
    value: text,
    maxLength: RHYTHM_MULTI_CHAT_MAX_LENGTH,
    autoComplete: "off",
    enterKeyHint: "send",
    onChange: e => setText(e.target.value),
    placeholder: "ひとこと",
    className: "min-h-[40px] min-w-0 flex-1 rounded-xl border border-white/20 bg-slate-950 px-2 text-base font-bold text-white"
  }), React.createElement("button", {
    "data-rhythm-watch-chat-send": true,
    type: "submit",
    disabled: !text.trim(),
    className: "min-h-[40px] shrink-0 rounded-xl bg-gradient-to-b from-cyan-500 to-cyan-700 px-3 text-[13px] font-black disabled:opacity-40"
  }, "送信")));
}
const RHYTHM_WATCH_VIEW_CSS = `[data-rhythm-watch] [data-rhythm-watch-band] { border-bottom:1px solid #554b69; }
[data-rhythm-watch] :is([data-rhythm-watch-close],[data-rhythm-watch-join],[data-rhythm-watch-row],[data-rhythm-watch-chat-stamp-toggle],[data-rhythm-watch-chat-send],[data-rhythm-watch-chat-input]) { min-height:44px; }
[data-rhythm-watch] [data-rhythm-watch-close] { background:#201a31;color:#eee8fa;border:1px solid #685d80;border-radius:4px; }
[data-rhythm-watch] [data-rhythm-watch-join] { background:#166681;border:1px solid #60b9ce;border-radius:4px; }
[data-rhythm-watch] [data-rhythm-watch-message] { max-width:32rem;padding:14px 16px;border-block:1px solid #71608d;background:#171426;border-radius:4px; }
[data-rhythm-watch] [data-rhythm-watch-row][aria-pressed="true"] { border-inline-start-width:3px; }
[data-rhythm-watch] :is([data-rhythm-watch-close],[data-rhythm-watch-join],[data-rhythm-watch-row],[data-rhythm-watch-chat-stamp-toggle],[data-rhythm-watch-chat-send]):focus-visible { outline:2px solid #bcf9ff;outline-offset:-3px; }
/* 背が低い縦でスタンプを開いても、画面に必要な縦幅を譜面・判定の側へ先に残す。
   5人分の順位は切り捨てない。順位の欄の中を送って同じボタンを選べる。 */
[data-rhythm-watch] [data-rhythm-watch-side="short"]:has([data-rhythm-watch-chat-stamps]) { max-height:calc(100% - 205px); }
[data-rhythm-watch] [data-rhythm-watch-side="short"]:has([data-rhythm-watch-chat-stamps]) [data-rhythm-watch-standings] { min-height:0; flex:1 1 auto; overflow-y:auto; overscroll-behavior:contain; scrollbar-width:thin; }
[data-rhythm-watch] [data-rhythm-watch-side="short"]:has([data-rhythm-watch-chat-stamps]) [data-rhythm-watch-chat-stamps] { max-height:clamp(46px, calc(var(--mh-vh) - 470px), 96px); }
`;
function RhythmWatchScreen({
  songs = [],
  resolveIconUrl = null
}) {
  const v = useRhythmWatchView();
  const [waiting, setWaiting] = React.useState(false);
  const [roadMode, setRoadMode] = React.useState(false);
  const wide = useRhythmWatchWide();
  const short = useRhythmWatchShort(wide);
  const focusRow = v && v.rows ? v.rows[v.focus] : null;
  const audioSong = v && v.phase === 'playing' && v.songId ? songs.find(x => x.songId === v.songId) : null;
  useRhythmWatchAudio(audioSong && audioSong.bgmTrackId ? audioSong.bgmTrackId : '', v ? v.round : '');
  if (!v) return null;
  if (v.quiet && v.phase !== 'playing' && v.phase !== 'ended') return null;
  if (typeof document === 'undefined' || typeof ReactDOM === 'undefined' || !ReactDOM.createPortal) return null;
  const song = songs.find(x => x.songId === v.songId) || null;
  const songName = song && typeof rhythmSongFullName === 'function' ? rhythmSongFullName(song) : '';
  const playing = v.phase === 'playing' || v.phase === 'ended';
  const rank = playing ? v.people.slice().sort((a, b) => (v.rows[b.id] ? v.rows[b.id].s : -1) - (v.rows[a.id] ? v.rows[a.id].s : -1)) : [];
  const chartOf = rhythmWatchChartOf(songs, v.songId, (v.people.find(x => x.id === v.focus) || {}).diff);
  const total = chartOf && Number(chartOf.durationMs) > 0 ? Number(chartOf.durationMs) : song ? Number(song.playDurationMs) || 0 : 0;
  const lite = !!(focusRow && focusRow.lt);
  const pos = focusRow ? focusRow.p : 0;
  const lifeMax = typeof RHYTHM_LIFE_MAX === 'number' ? RHYTHM_LIFE_MAX : 1000;
  const who = v.people.find(x => x.id === v.focus);
  const close = () => RHYTHM_WATCH.stop();
  const canJoin = !!(v.joinable && !v.member && RHYTHM_WATCH_JOIN.fn);
  const joinRoom = () => {
    const fn = RHYTHM_WATCH_JOIN.fn,
      code = v.code;
    RHYTHM_WATCH.stop();
    if (fn) fn(code);
  };
  const icon = (x, size) => React.createElement("span", {
    className: "block shrink-0 overflow-hidden rounded-full border border-white/40 bg-slate-700",
    style: {
      width: size,
      height: size
    }
  }, x && x.icon && typeof resolveIconUrl === 'function' ? React.createElement("img", {
    src: resolveIconUrl(x.icon),
    alt: "",
    draggable: false,
    className: "h-full w-full object-cover"
  }) : null);
  const body = React.createElement("div", {
    "data-rhythm-watch": true,
    "data-rhythm-watch-phase": v.phase,
    className: "fixed inset-0 z-[95000] flex flex-col bg-slate-950 text-white",
    style: {
      paddingTop: 'max(var(--mh-sa-top), 6px)',
      paddingBottom: 'max(var(--mh-sa-bottom), 6px)'
    }
  }, React.createElement("style", null, '@keyframes mhWatchPop{0%{opacity:0;transform:translateY(8px)}15%{opacity:1;transform:none}85%{opacity:1}100%{opacity:0}}[data-rhythm-watch] [data-combo-pos="AUTO"],[data-rhythm-watch] [data-combo-pos="HUD"]{top:max(14%,64px)}'), React.createElement("style", {
    "data-rhythm-watch-view-css": true
  }, RHYTHM_WATCH_VIEW_CSS), React.createElement("header", {
    "data-rhythm-watch-band": true,
    className: "flex shrink-0 items-center gap-2 px-3"
  }, React.createElement("button", {
    "data-rhythm-watch-close": true,
    type: "button",
    "aria-label": "観戦をやめる",
    onClick: close,
    className: "min-h-[40px] shrink-0 rounded-xl bg-slate-700 px-3 text-[12px] font-black text-slate-100 max-[359px]:px-2 max-[359px]:text-[11px]"
  }, "観戦をやめる"), React.createElement("div", {
    "data-rhythm-watch-orientation": true,
    className: "shrink-0"
  }, React.createElement(RhythmOrientationButton, null)), React.createElement("div", {
    className: "min-w-0 flex-1 leading-tight"
  }, React.createElement("b", {
    className: "block whitespace-nowrap text-[13px] font-black text-amber-300 max-[359px]:text-[11px]"
  }, "👁 観戦中"), React.createElement("small", {
    className: "block truncate text-[11px] font-bold text-slate-300"
  }, songName || (playing ? '' : `部屋 ${v.code}`))), canJoin && React.createElement("button", {
    "data-rhythm-watch-join": true,
    type: "button",
    onClick: joinRoom,
    className: "min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-sky-600 px-3 text-[12px] font-black text-white max-[359px]:px-2 max-[359px]:text-[11px]"
  }, "この部屋に入る")), !playing && React.createElement("div", {
    className: "flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center"
  }, React.createElement("p", {
    "data-rhythm-watch-message": true,
    role: "status",
    className: "text-[14px] font-black leading-snug text-amber-100",
    style: JA_WRAP_STYLE
  }, jaWrap(rhythmWatchPhaseText(v.phase)))), playing && React.createElement("div", {
    className: `flex min-h-0 flex-1 gap-2 px-3 pb-1 ${wide ? 'flex-row' : 'flex-col'}`
  }, React.createElement("section", {
    "data-rhythm-watch-detail": true,
    className: "flex min-h-0 min-w-0 flex-1 flex-col gap-1.5"
  }, React.createElement("div", {
    "data-rhythm-watch-stage": true,
    className: "relative min-h-[120px] flex-1 overflow-hidden rounded-xl border border-slate-700 bg-slate-950"
  }, chartOf && !lite && React.createElement(RhythmWatchLane, {
    chart: chartOf,
    song: song,
    wide: wide,
    onWaiting: setWaiting,
    onMode: setRoadMode
  }), React.createElement("div", {
    className: "pointer-events-none absolute inset-x-0 top-0 flex items-center gap-1.5 px-1.5 pt-1"
  }, icon(who, 22), React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-[11px] font-black text-cyan-200",
    style: {
      textShadow: '0 1px 3px #000'
    }
  }, who ? `${who.name} さん` : '', who && who.diff ? ` ・ ${who.diff}` : ''), React.createElement("span", {
    "data-rhythm-watch-delay": true,
    className: "shrink-0 rounded-full border border-amber-300/60 bg-slate-950/70 px-2 py-0.5 text-[10px] font-black text-amber-200"
  }, "1.5秒おくれ")), lite && React.createElement("p", {
    "data-rhythm-watch-lite": true,
    className: "absolute inset-x-2 top-9 text-center text-[11px] font-black text-amber-200",
    style: JA_WRAP_STYLE
  }, jaWrap('この人の端末が重くなったので、譜面は出さず、数字だけにしています')), v.noDetail && v.phase === 'playing' && !lite && React.createElement("p", {
    "data-rhythm-watch-nodetail": true,
    className: "absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-xl border border-amber-300/50 bg-slate-950/85 px-3 py-2 text-center text-[12px] font-black text-amber-200",
    style: JA_WRAP_STYLE
  }, jaWrap(v.focusManual ? 'この人の譜面はまだ届いていません。順位と点は見られます' : 'この部屋の譜面は届いていません(アプリの版が古いときなど)。順位と点は見られます')), waiting && !v.noDetail && v.phase === 'playing' && React.createElement("p", {
    "data-rhythm-watch-waiting": true,
    className: "absolute inset-x-2 top-9 text-center text-[12px] font-black text-amber-200",
    style: {
      ...JA_WRAP_STYLE,
      textShadow: '0 1px 3px #000'
    }
  }, jaWrap('通信を待っています…'))), React.createElement("div", {
    className: "grid grid-cols-6 gap-1"
  }, RHYTHM_WATCH_JUDGMENT_VIEW.map((j, i) => React.createElement("div", {
    key: j.id,
    "data-rhythm-watch-count": j.id,
    className: "min-w-0 rounded-lg bg-slate-900/80 px-0.5 py-0.5 text-center"
  }, React.createElement("small", {
    className: "block whitespace-nowrap text-[7px] font-black tracking-tighter",
    style: {
      color: j.color
    }
  }, j.short), React.createElement("b", {
    className: "block text-[13px] font-black tabular-nums"
  }, focusRow && focusRow.k ? focusRow.k[i] : '-')))), !roadMode && React.createElement("div", {
    className: "flex items-center gap-2 text-[10px] font-black text-slate-300"
  }, React.createElement("span", null, "LIFE"), React.createElement("div", {
    className: "h-2 flex-1 overflow-hidden rounded-full bg-slate-800"
  }, React.createElement("div", {
    "data-rhythm-watch-life": true,
    className: "h-full rounded-full bg-emerald-400",
    style: {
      width: `${focusRow && focusRow.l != null ? Math.max(0, Math.min(100, focusRow.l / lifeMax * 100)) : 100}%`
    }
  }))), v.phase === 'ended' && React.createElement("p", {
    className: "text-center text-[12px] font-black text-amber-200"
  }, "この曲の演奏が終わりました")), React.createElement("section", {
    "data-rhythm-watch-side": short ? 'short' : wide ? 'wide' : 'normal',
    className: `flex min-w-0 shrink-0 flex-col ${wide ? 'min-h-0 w-[36%]' : ''}`
  }, React.createElement("div", {
    "data-rhythm-watch-standings": true,
    className: wide ? 'min-h-0 flex-1 overflow-y-auto' : ''
  }, React.createElement("div", {
    className: "flex items-center gap-2 text-[11px] font-black tabular-nums text-slate-300"
  }, React.createElement("span", null, rhythmWatchClock(pos)), React.createElement("div", {
    className: "h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800"
  }, React.createElement("div", {
    "data-rhythm-watch-progress": true,
    className: "h-full rounded-full bg-cyan-400",
    style: {
      width: `${total > 0 ? Math.min(100, pos / total * 100) : 0}%`
    }
  })), React.createElement("span", null, total > 0 ? rhythmWatchClock(total) : '')), React.createElement("div", {
    className: `mt-1.5 grid gap-1 ${wide ? 'grid-cols-1' : 'grid-cols-2'}`
  }, rank.map((x, n) => {
    const r = v.rows[x.id];
    const on = x.id === v.focus;
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "data-rhythm-watch-row": x.id,
      "aria-pressed": on,
      onClick: () => RHYTHM_WATCH.focus(x.id),
      className: `flex min-h-[40px] min-w-0 items-center gap-1.5 rounded-xl border px-1.5 text-left ${on ? 'border-cyan-300 bg-cyan-950' : 'border-slate-700 bg-slate-900'}`
    }, React.createElement("b", {
      className: "w-3 shrink-0 text-center text-[12px] font-black"
    }, n + 1), icon(x, 22), React.createElement("span", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("span", {
      className: "block truncate text-[11px] font-black"
    }, x.name), React.createElement("span", {
      className: "block truncate text-[11px] font-black tabular-nums text-slate-200"
    }, r ? r.s.toLocaleString() : '-')), React.createElement("span", {
      className: "shrink-0 text-right text-[12px] font-black tabular-nums text-amber-300"
    }, r ? r.c : ''));
  })), !short && React.createElement("p", {
    className: "mt-1 text-[10px] font-bold text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`名前を押すと、その人の判定を見られます${v.member ? '。次の曲から、いっしょに遊べます' : canJoin ? '。観戦は見るだけです。遊ぶときは「この部屋に入る」' : ''}`))), React.createElement(RhythmWatchChat, {
    member: !!v.member,
    wide: wide,
    short: short
  }))));
  const target = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : document.body;
  return ReactDOM.createPortal(body, target);
}
function RhythmWatchRoomList({
  songs = [],
  friendIds = null,
  resolveIconUrl = null,
  onWatch
}) {
  const [rooms, setRooms] = React.useState([]);
  React.useEffect(() => RHYTHM_WATCH.listRooms(setRooms), []);
  if (!rooms.length) return null;
  const mine = friendIds instanceof Set ? friendIds : new Set();
  const list = rooms.slice().sort((a, b) => mine.has(b.hb) - mine.has(a.hb) || b.n - a.n);
  return React.createElement("section", {
    "data-rhythm-watch-rooms": true,
    className: "rounded-2xl border border-amber-300/50 bg-amber-950/40 px-3 py-2"
  }, React.createElement("b", {
    className: "block text-[11px] font-black text-amber-200"
  }, "👁 演奏中の部屋(観戦できます)"), list.map(r => {
    const song = songs.find(x => x.songId === r.sg);
    const friend = r.hb && mine.has(r.hb);
    return React.createElement("div", {
      key: r.code,
      "data-rhythm-watch-room": r.code,
      className: "mt-1.5 flex items-center gap-2"
    }, React.createElement("span", {
      className: "block h-[30px] w-[30px] shrink-0 overflow-hidden rounded-full border border-white/40 bg-slate-950"
    }, r.hi && typeof resolveIconUrl === 'function' ? React.createElement("img", {
      src: resolveIconUrl(r.hi),
      alt: "",
      draggable: false,
      className: "h-full w-full object-cover"
    }) : null), React.createElement("span", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("b", {
      className: "block truncate text-[12px] font-black text-white"
    }, friend ? '🤝 ' : '', r.hn ? `${r.hn} さんたち` : `部屋 ${r.code}`), React.createElement("small", {
      className: "block truncate text-[10px] font-bold text-slate-300"
    }, r.n, "人が演奏中", song && typeof rhythmSongFullName === 'function' ? `・${rhythmSongFullName(song)}` : '')), React.createElement("button", {
      type: "button",
      "data-rhythm-watch-open": r.code,
      onClick: () => onWatch(r.code),
      className: "min-h-[40px] shrink-0 rounded-xl bg-amber-500 px-3 text-[13px] font-black text-slate-950"
    }, "観戦"));
  }));
}
const RHYTHM_MODE_SELECT_V2_CSS = `/* モンヒロビート・モード選びだけ。見た目の試作。外部素材・JS・保存なし。 */
[data-rhythm-mode-select].mhms-stage{
  --mode-ink:#f8f3ff;
  --mode-muted:#ccbfdd;
  --mode-edge:#65567e;
  --mode-top:#241942;
  --mode-bottom:#18112d;
  --mode-cyan:#8cf2ff;
  color:var(--mode-ink);
  background:#140a2b;
}
[data-rhythm-mode-select]>.mhms-fx{display:none}
[data-rhythm-mode-select]>header{
  background:#130923!important;
  border-bottom-color:#665581!important;
  box-shadow:inset 0 -2px #2d1b48;
}
[data-rhythm-mode-select]>header .mhms-title{
  background:none;color:var(--mode-ink);filter:none;letter-spacing:.025em;
}
[data-rhythm-mode-select]>header .mhms-title::before{content:none}
[data-rhythm-mode-select]>header small:has(+.mhms-title){color:#aa9ac1!important}
[data-rhythm-mode-select]>header [data-rhythm-back],
[data-rhythm-mode-select]>header [data-rhythm-orientation-toggle]{
  color:#e9e0f6!important;background-color:#231738!important;box-shadow:inset 0 0 0 1px #5f507a,inset 0 -3px #0f0920;
  border-radius:5px;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant]{
  background:#180e30;box-shadow:inset 0 0 0 1px #4b3665;
  border-color:#4b3665;border-radius:10px;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]{
  /* 舞台の奥行きは助手の後ろにだけ。静止した一枚絵のように扱う。 */
  background:
    linear-gradient(147deg,transparent 64%,#101e53 64.3% 65.1%,transparent 65.4%),
    linear-gradient(19deg,transparent 52%,#442156 52.3% 52.8%,transparent 53.2%),
    radial-gradient(ellipse at 53% 48%,#43215e 0%,#271044 47%,#100920 78%);
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]::before{
  content:"";position:absolute;pointer-events:none;inset:0;
  background:repeating-linear-gradient(0deg,transparent 0 27px,#9973c20e 27px 28px);
  border-top:1px solid #52376a;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-glow{display:none}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-float{animation:none!important}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-line]{
  background:#211532!important;
  box-shadow:0 2px 0 #080610, inset 0 1px 0 #60456b!important;border-radius:6px;
}
[data-rhythm-mode-select] .mhms-card:not([data-rhythm-mode-hub]){
  --mode-trim:#65567e;--mode-stamp:#d5c5eb;
  clip-path:none;
  border-radius:6px;
  color:var(--mode-ink)!important;
  background:linear-gradient(180deg,var(--mode-top) 58%,var(--mode-bottom) 58%)!important;
  box-shadow:inset 0 0 0 1px var(--mode-trim),inset 0 2px 0 #fff1,inset 0 -4px #080616,0 2px 0 #0b0617!important;
}
[data-rhythm-mode-select] .mhms-card>span.relative.min-w-0>b{
  color:#f8f3ff!important;font-style:normal;
}
[data-rhythm-mode-select] .mhms-card>span.relative.min-w-0>small{color:var(--mode-muted)!important}
[data-rhythm-mode-select] .mhms-card .mhms-mark,
[data-rhythm-mode-select] .mhms-card:not([data-rhythm-mode-hub])::after{display:none}
[data-rhythm-mode-select] [data-rhythm-mode-solo].mhms-card:not([data-rhythm-mode-hub]){
  --mode-top:#13264e;--mode-bottom:#0b1530;--mode-trim:#83e8fb;--mode-stamp:#b4f6ff;
  box-shadow:inset 0 0 0 1px #a4f1ff,inset 0 0 0 3px #2d5a82,inset 0 -4px #071122,0 1px 8px #2cd9ff2d!important;
}
[data-rhythm-mode-select] [data-rhythm-mode-solo].mhms-card>span.relative.min-w-0>b{color:#f8fdff!important}
[data-rhythm-mode-select] [data-rhythm-multi-free]{--mode-stamp:#eac4ee}
[data-rhythm-mode-select] [data-rhythm-mode-dungeon]{--mode-stamp:#dac8f4}
[data-rhythm-mode-select] [data-rhythm-mode-ranking]{--mode-stamp:#f0dbaa}
[data-rhythm-mode-select] [data-rhythm-mode-private]{--mode-stamp:#c0d9fa}
[data-rhythm-mode-select] [data-rhythm-multi-lobby-count]{
  color:#f7edff!important;background-color:#130e27!important;border-color:#776584!important;
}
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-solo] .mhms-ico,
[data-rhythm-mode-select] .mhms-card[data-rhythm-multi-free] .mhms-ico,
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-private] .mhms-ico,
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-ranking] .mhms-ico{
  position:relative;
  filter:none;
  color:transparent;
  text-shadow:none;
  font-family:sans-serif;
}
[data-rhythm-mode-select] .mhms-card:not([data-rhythm-mode-dungeon]) .mhms-ico::before{
  content:"";position:absolute;inset:0;pointer-events:none;
  background:var(--mode-stamp);
  -webkit-mask:var(--mode-icon) center/contain no-repeat;
  mask:var(--mode-icon) center/contain no-repeat;
}
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-dungeon] .mhms-ico svg{
  color:var(--mode-stamp);fill:none;filter:none;
}
[data-rhythm-mode-select] [data-rhythm-mode-solo]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%2019V6l15-2v12M4%207l15-2M4%2019c0%201-2%202-3%201s0-3%203-3m15-1c0%201-2%202-3%201s0-3%203-3%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-multi-free]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%208h16l2%209-4%201-3-4H9l-3%204-4-1%202-9ZM7%2010v5m-2-2h4m7-2h.01m2%202h.01%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-private]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M12%206a4%204%200%201%200%204%204l-2%202h-3l-6%206H3v-3l6-6%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-ranking]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M7%204h10v6a5%205%200%200%201-10%200V4ZM7%206H3v2a4%204%200%200%200%204%204m10-6h4v2a4%204%200%200%201-4%204m-5%203v4m-4%201h8%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] :is([data-rhythm-demo-monsters],[data-rhythm-demo-help],[data-rhythm-mode-record],[data-rhythm-mode-buddy],[data-rhythm-mode-options]).mhms-glass{
  background:#211737!important;color:#f0e5f8;
  border-color:#5f4f76;border-radius:6px;box-shadow:inset 0 1px #ffffff19,inset 0 -3px #0c0918,0 2px #080511;
}
[data-rhythm-mode-select] :is([data-rhythm-demo-help],[data-rhythm-mode-record],[data-rhythm-mode-buddy],[data-rhythm-mode-options])>span[aria-hidden]{
  position:relative;color:transparent;
}
[data-rhythm-mode-select] :is([data-rhythm-demo-help],[data-rhythm-mode-record],[data-rhythm-mode-buddy],[data-rhythm-mode-options])>span[aria-hidden]::after{
  content:"";position:absolute;inset:0;pointer-events:none;background:#d4c2eb;
  -webkit-mask:var(--mode-icon) center/contain no-repeat;
  mask:var(--mode-icon) center/contain no-repeat;
}
[data-rhythm-mode-select] [data-rhythm-demo-help]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M12%206c-2-2-5-3-8-2v14c3-1%206%200%208%202%202-2%205-3%208-2V4c-3-1-6%200-8%202Zm0%200v14%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-record]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M6%204h12v16H6V4Zm3%204h6m-6%204h6m-6%204h4%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-buddy]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%2019V5m0%2014h16M7%2015l4-4%203%202%205-6m-3%200h3v3%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-options]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M3%206h18M3%2012h18M3%2018h18M8%204v4m8%202v4m-6%202v4%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] :is(.mhms-card,.mhms-glass):focus-visible,
[data-rhythm-mode-select]>header button:focus-visible{outline:2px solid var(--mode-cyan);outline-offset:-3px}
[data-rhythm-mode-select] :is(.mhms-card,.mhms-glass):active{
  box-shadow:inset 0 1px 0 #090518,inset 0 0 0 1px var(--mode-trim,#83709b)!important;
}
@media(forced-colors:active){
  [data-rhythm-mode-select] .mhms-card,[data-rhythm-mode-select] button.mhms-glass{outline:1px solid ButtonText;outline-offset:-2px}
  [data-rhythm-mode-select] .mhms-ico::before,[data-rhythm-mode-select] button>span[aria-hidden]::after{background:ButtonText;forced-color-adjust:none}
}
@media(prefers-reduced-motion:reduce){[data-rhythm-mode-select] .mhms-in,[data-rhythm-mode-select] .mhms-in-left{animation:none!important}}

[data-rhythm-mode-select] [data-rhythm-mode-private]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M7%2010V7a5%205%200%200%201%2010%200v3m-1%2010H8a3%203%200%200%201-3-3v-4a3%203%200%200%201%203-3h8a3%203%200%200%201%203%203v4a3%203%200%200%201-3%203Zm-4-6v3%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-dungeon]{--mode-icon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M5%2021V8a7%207%200%200%201%2014%200v13M3%2021h18M8%2021V8a4%204%200%200%201%208%200v13m-3-7h.01%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E")}
[data-rhythm-mode-select] [data-rhythm-mode-dungeon] .mhms-ico svg{visibility:hidden}
[data-rhythm-mode-select] .mhms-card[data-rhythm-mode-dungeon] .mhms-ico::before{
  content:"";position:absolute;inset:0;pointer-events:none;background:var(--mode-stamp);
  -webkit-mask:var(--mode-icon) center/contain no-repeat;
  mask:var(--mode-icon) center/contain no-repeat;
}
[data-rhythm-mode-select] [data-rhythm-demo-monsters-faces]:not(:has(img))>span{
  color:transparent;position:relative;
}
[data-rhythm-mode-select] [data-rhythm-demo-monsters-faces]:not(:has(img))>span::after{
  content:"";position:absolute;inset:0;pointer-events:none;background:#d4c2eb;
  --mask-mon:url("data:image/svg+xml,%3Csvg%20viewBox%3D%220%200%2024%2024%22%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Cpath%20d%3D%22M4%2012v7h16v-7l-4-4V4l-4%203-4-3v4l-4%204Zm4%201h.01m8%200h.01m-5%203h2%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%221.65%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%2F%3E%3C%2Fsvg%3E");
  -webkit-mask:var(--mask-mon) center/contain no-repeat;mask:var(--mask-mon) center/contain no-repeat;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-toggles] button{
  color:#eadef4;background:#211733!important;border-color:#615075!important;
  border-radius:5px;box-shadow:inset 0 -2px #0b0816;
}
[data-rhythm-mode-select] [data-rhythm-mode-assistant-toggles] button[aria-pressed="true"]{
  color:#f1fff9;background:#173137!important;border-color:#74bfba!important;
}
/* 見出しの既存の英字は表示しない。背の比と配置は維持する。 */
[data-rhythm-mode-select]>header small:has(+.mhms-title){visibility:hidden}


/* モード選びV2。ルートカード、みんなの遊び、挑戦、道具の順。 */
[data-rhythm-mode-select] [data-mode-v2-board]{display:flex;flex-direction:column;justify-content:flex-start!important;gap:8px;min-width:0;padding:10px 12px}
[data-rhythm-mode-select] [data-mode-v2-board]>*{margin-block-start:0!important}
[data-rhythm-mode-select] [data-mode-v2-grid]{display:flex!important;flex-direction:column;gap:10px;width:100%;margin:0!important}
[data-rhythm-mode-select] [data-mode-v2-group]{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px 8px;
}
[data-rhythm-mode-select] [data-mode-v2-group]>h2{
  grid-column:1/-1;font-size:11px;font-weight:800;color:#c1afd7;letter-spacing:.04em;
  display:flex;align-items:center;gap:8px;line-height:1.2;padding:0 1px;margin:0;
}
[data-rhythm-mode-select] [data-mode-v2-group]>h2::after{content:"";height:1px;background:#4d3b66;flex:1;pointer-events:none}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{
  position:relative;min-height:139px!important;padding:19px!important;justify-content:flex-end!important;
  display:flex!important;align-items:flex-start!important;flex-direction:column!important;
  background:radial-gradient(ellipse at 76% 43%,#203573,#101a3a 47%,#0b1028 80%)!important;
  box-shadow:inset 0 0 0 1px #a4f1ff,inset 0 0 0 3px #2d5a82,inset 0 -4px #071122,0 1px 8px #2cd9ff27!important;
  isolation:isolate;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]::before{
  position:absolute;inset:0;pointer-events:none;content:"";z-index:-1;
  background-image:linear-gradient(90deg,#090e20 1%,#0b1229 26%,#0b122922 69%),var(--mode-hero-art,none);
  background-position:center,right center;background-size:100% 100%,cover;background-repeat:no-repeat;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo] .mhms-ico{display:none}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]>.mode-hero-target{
  position:absolute;right:12px;bottom:12px;color:#bef4ff;pointer-events:none;z-index:2;
  width:28px;height:28px;border:1px solid #79c8de;border-radius:3px;
  background:#07152be8;display:grid;place-items:center;font-size:22px;font-weight:700;line-height:1;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo] .mode-hero-target+span b{
  font-size:clamp(23px,6.4vw,29px)!important;letter-spacing:.03em;line-height:1.18;
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo] .mode-hero-target+span small{
  font-size:11px!important;color:#deebff!important;margin-top:4px;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{
  min-height:57px!important;min-width:0!important;
  align-items:center!important;justify-content:flex-start!important;flex-direction:row!important;
  column-gap:7px!important;padding:7px 8px!important;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card.mhdg-one{grid-column:auto!important}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card .mhms-ico{
  width:20px!important;height:22px!important;align-self:center!important;flex:0 0 20px;
  font-size:21px!important;line-height:22px!important;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:14px!important;line-height:1.2!important}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card small{font-size:9px!important;line-height:1.25!important}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{
  min-height:65px!important;overflow:visible;
}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free] .mhms-ico{align-self:flex-start!important;margin-top:2px}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-lobby-count]{
  font-size:9px!important;border:none!important;background:none!important;padding:0!important;
  display:block!important;text-align:left!important;line-height:1.15!important;
}
[data-rhythm-mode-select] [data-mode-v2-group="solo-side"] .mhms-card{
  background:#17112b!important;
  box-shadow:inset 0 0 0 1px #504467,inset 0 -3px #0c091b!important;
}
[data-rhythm-mode-select] [data-mode-v2-dock]{
  border-top:1px solid #56456b;padding-top:7px;margin-top:2px!important;
  gap:0!important;background:none!important;
}
[data-rhythm-mode-select] [data-mode-v2-dock] button.mhms-glass{
  padding:3px 1px!important;
  background:#170f29!important;border:0!important;border-right:1px solid #39294e!important;
  box-shadow:none!important;border-radius:0;
}
[data-rhythm-mode-select] [data-mode-v2-dock] button.mhms-glass:last-child{border-right:none!important}
[data-rhythm-mode-select] [data-rhythm-mode-session]{white-space:normal;min-height:12px}
@media(orientation:portrait){
  [data-rhythm-mode-select] [data-rhythm-mode-assistant]{
    order:2;flex:none!important;
    width:auto!important;min-height:0!important;margin:0 12px 10px;
    display:grid!important;grid-template-columns:78px minmax(0,1fr);
    gap:0;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant]:not(:has([data-rhythm-mode-assistant-art-box])){display:block!important}
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]{min-height:98px!important;max-height:116px}
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-float{
    inset:0 0 30px!important;max-height:65px;overflow:hidden;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] [data-rhythm-mode-assistant-art]{
    width:110%!important;height:auto!important;top:0!important;left:48%!important;transform:translate(-50%,-8%)!important;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles{
    inset:auto 2px 2px 2px;display:flex;flex-direction:column;align-items:stretch;gap:2px;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles>button{
    min-height:26px!important;padding:0 2px!important;font-size:9px;white-space:nowrap;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-line]{
    align-self:center;font-size:11px;margin:5px 6px;padding:6px;line-height:1.45;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-line].mhms-bubble::before{display:none}
}
@media(orientation:landscape){
  [data-rhythm-mode-select] [data-mode-v2-board]{padding:6px 12px;gap:5px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{gap:6px}
  [data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{min-height:97px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:47px!important;padding:5px 9px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:51px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:15px!important}
  [data-rhythm-mode-select] [data-mode-v2-dock]{padding-top:3px}
}

[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{
  --mode-hero-art:url('images/ui/monbee-solo-mode-hero.webp');
}
[data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]::before{inset:3px;border-radius:4px}
@media(orientation:portrait){
  [data-rhythm-mode-select] [data-mode-v2-grid] [data-rhythm-mode-solo]{
    min-height:clamp(142px,26dvh,219px)!important;
    justify-content:flex-end!important; padding-bottom:24px!important;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant]{
    grid-template-columns:108px minmax(0,1fr);
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box]{
    min-height:clamp(108px,20dvh,170px)!important;max-height:none;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-float{
    inset:0 0 47px!important;max-height:none;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] [data-rhythm-mode-assistant-art]{
    width:126%!important;height:auto!important;transform:translate(-50%,-5%)!important;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles{
    inset:auto 2px 2px 2px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;
  }
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles>button{
    min-height:44px!important;min-width:44px!important;padding:1px 2px!important;white-space:normal;
  }
}
@media(orientation:portrait) and (min-height:730px){
  [data-rhythm-mode-select] [data-mode-v2-board]{gap:10px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{gap:12px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:62px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:70px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:16px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card small{font-size:10px!important}
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-line]{font-size:12px}
}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-lobby-count]{
  padding-right:0!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;
}
[data-rhythm-mode-select] [data-rhythm-mode-session]{
  white-space:nowrap;flex-wrap:wrap;column-gap:6px;row-gap:3px;
}
[data-rhythm-mode-select] [data-rhythm-mode-session]>b{white-space:nowrap}
@media(orientation:landscape){
  [data-rhythm-mode-select] [data-rhythm-mode-assistant-art-box] .mhms-art-toggles>button{
    min-height:44px!important;min-width:44px!important;
  }
}
/* ソロライブの看板に助手を戻す。絵と操作は同じ板、ソロと助手操作は別々の対象。 */
[data-rhythm-mode-select] [data-mode-v2-body]{overflow-x:hidden;overflow-y:auto}
[data-rhythm-mode-select] [data-mode-v2-board]{width:100%}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]{
  position:relative;display:flex;flex-direction:column;justify-content:flex-end;min-width:0;
  min-height:clamp(156px,calc(var(--mh-vh) * .29),235px);padding:88px 10px 8px;
}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:124px}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]>[data-rhythm-mode-solo]{
  position:absolute;inset:0;min-height:0!important;width:100%;height:100%;padding:0!important;
}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]>[data-rhythm-mode-solo]::before{
  background-image:linear-gradient(90deg,#090e20 2%,#0b1229 32%,#0b122918 74%),var(--mode-hero-art,none);
}
[data-rhythm-mode-select] [data-mode-v2-hero-copy]{
  position:absolute;left:15px;top:17px;max-width:calc(100% - 110px);z-index:1;
}
[data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:58px}
[data-rhythm-mode-select] [data-mode-v2-hero-copy] b{font-size:clamp(20px,5.7vw,30px);letter-spacing:.025em}
[data-rhythm-mode-select] [data-mode-v2-hero-copy] small{color:#e2ebff;margin-top:3px;font-size:11px}
[data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target{right:9px;top:9px;bottom:auto}
/* 助手は今の画面と同じ全身絵(立ち絵)を、ソロライブの絵の右に立たせる(社長 12/19)。足元は下の吹き出しの後ろへ */
[data-rhythm-mode-select] [data-mode-v2-hero-stand]{
  position:absolute;right:6%;bottom:0;top:8px;height:calc(100% - 8px);width:auto;max-width:56%;
  object-fit:contain;object-position:right bottom;pointer-events:none;
  filter:drop-shadow(0 6px 10px #04061acc);
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot]{
  position:relative;z-index:2;display:flex;align-items:flex-end;gap:6px;min-width:0;pointer-events:none;
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{
  min-width:0;flex:1;margin:0;border:1px solid #5e527d;border-inline-start:2px solid var(--mode-assist-accent);
  padding:5px 6px;background:#13152aeF!important;line-height:1.35;font-size:11px;
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]>b{margin-inline-end:5px}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-toggles]{
  margin-left:auto;gap:3px;flex-shrink:0;pointer-events:auto;
}
[data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-toggles]>button{
  min-height:44px;min-width:44px;padding:1px 4px;white-space:nowrap;
}
[data-rhythm-mode-select] [data-mode-v2-hero-visitors]{
  position:absolute;top:5px;left:12px;z-index:3;display:flex;align-items:center;gap:3px;
}
[data-rhythm-mode-select] [data-mode-v2-hero-visitors] [role="button"]{
  min-height:44px;min-width:44px;display:grid;place-items:center;
}
[data-rhythm-mode-select] [data-mode-v2-hero-visitors] [data-rhythm-beat-visitors]{gap:2px}
[data-rhythm-mode-select] > header button[data-rhythm-multi-quick-run]{min-height:44px;white-space:normal;overflow-wrap:anywhere}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card small{font-size:10px!important}
[data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-lobby-count]{white-space:normal;font-size:10px!important}
/* フリーマッチの札の「モンヒロビートにいる人」(2026-12-20)。札の幅いっぱいの行で、顔 + 白い名前の札。名前は切らず、入らなければ札の中で折る */
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card[data-rhythm-multi-free]:has([data-rhythm-free-people]),
[data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card[data-rhythm-multi-free]:has([data-rhythm-free-people]){flex-wrap:wrap!important;align-content:flex-start;row-gap:6px!important;padding-bottom:10px!important}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card[data-rhythm-multi-free] > [data-rhythm-free-people]{flex:1 0 100%!important;width:100%!important;order:9}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-people] [data-rhythm-free-people-head]{font-size:10px!important;line-height:1.2!important;color:#cac1dd!important;white-space:nowrap}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person],
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person-more]{background:#0f0b1f;color:#fff}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person-more]{border-color:#75688c;color:#f2edff}
[data-rhythm-mode-select] [data-rhythm-multi-free] [data-rhythm-free-person] [data-rhythm-beat-visitor-name]{
  font-size:11px!important;line-height:13px!important;color:#fff!important;font-style:normal;
  white-space:normal!important;overflow-wrap:anywhere;word-break:normal;overflow:visible;text-overflow:clip;
}
[data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{overflow-wrap:normal}
[data-rhythm-mode-select] [data-mode-v2-dock]>button{min-width:44px}
@media (orientation:portrait) and (min-height:730px){
  [data-mh-view-rotation="false"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]{min-height:clamp(250px,calc(var(--mh-vh) - 460px),352px)}
}
@media (orientation:portrait) and (max-height:660px){
  [data-rhythm-mode-select] [data-mode-v2-board]{padding:6px 8px;gap:5px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{gap:6px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{min-height:144px;padding-top:84px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:114px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:52px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:61px!important}
}
/* 画面そのものの横向きと、アプリ内で回した横向き。どちらも下のナビまで見える二列。 */
@media (orientation:landscape){
  [data-rhythm-mode-select] [data-mode-v2-body]{container-type:inline-size}
  [data-rhythm-mode-select] [data-mode-v2-board]{min-height:100%;padding:6px 12px calc(6px + var(--mh-sa-bottom,0px));gap:5px}
  [data-rhythm-mode-select] [data-mode-v2-grid]{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.06fr);grid-template-areas:"solo multi" "solo challenge";gap:5px 10px}
  [data-rhythm-mode-select] [data-mode-v2-grid]:has(>[data-rhythm-mode-hub]){grid-template-areas:"hub hub" "solo multi" "solo challenge"}
  [data-rhythm-mode-select] [data-mode-v2-grid]>[data-rhythm-mode-hub]{grid-area:hub}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{grid-area:solo;min-height:149px;padding-top:87px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:112px}
  [data-rhythm-mode-select] [data-mode-v2-group]{align-content:start;grid-auto-rows:max-content;gap:4px 8px}
  [data-rhythm-mode-select] [data-mode-v2-group="multi"]{grid-area:multi}
  [data-rhythm-mode-select] [data-mode-v2-group="solo-side"]{grid-area:challenge}
  [data-rhythm-mode-select] [data-mode-v2-hero-copy] b{font-size:clamp(20px,3vw,27px)}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:52px!important;padding-block:4px!important;flex-wrap:nowrap!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:58px!important}
  [data-rhythm-mode-select] [data-mode-v2-dock]{padding-top:2px;margin-block-start:auto!important}
  [data-rhythm-mode-select] [data-mode-v2-dock]>button{min-height:44px}
}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-body]{container-type:inline-size}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-board]{min-height:100%;padding:6px 12px calc(6px + var(--mh-sa-bottom,0px));gap:5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1.06fr);grid-template-areas:"solo multi" "solo challenge";gap:5px 10px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]:has(>[data-rhythm-mode-hub]){grid-template-areas:"hub hub" "solo multi" "solo challenge"}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]>[data-rhythm-mode-hub]{grid-area:hub}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]{grid-area:solo;min-height:149px;padding-top:87px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:112px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group]{align-content:start;grid-auto-rows:max-content;gap:4px 8px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group="multi"]{grid-area:multi}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group="solo-side"]{grid-area:challenge}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-copy] b{font-size:clamp(20px,3vw,27px)}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:52px!important;padding-block:4px!important;flex-wrap:nowrap!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:58px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-dock]{padding-top:2px;margin-block-start:auto!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-dock]>button{min-height:44px}
@media (orientation:landscape) and (max-width:660px){
  [data-rhythm-mode-select] [data-mode-v2-board]{padding:4px 8px calc(4px + var(--mh-sa-bottom,0px));gap:3px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{padding:78px 7px 5px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:95px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:49px}
  [data-rhythm-mode-select] [data-mode-v2-group]{gap:3px 6px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:48px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:56px!important}
  [data-rhythm-mode-select] [data-mode-v2-grid]{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);column-gap:6px}
  [data-rhythm-mode-select] [data-mode-v2-hero-copy]{left:10px;max-width:calc(100% - 82px)}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] b{font-size:22px!important;line-height:1.12}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] small{margin-top:2px;line-height:1.14}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target{width:21px;height:21px;right:5px}
  [data-rhythm-mode-select] [data-mode-v2-hero-foot]{display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch;gap:3px}
  [data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{align-self:stretch;font-size:10px;padding:3px 5px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{column-gap:4px!important;padding-inline:5px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:13px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card .mhms-ico{width:16px!important;flex-basis:16px!important}
}
@container (max-width:660px){
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-board]{padding:4px 8px calc(4px + var(--mh-sa-bottom,0px));gap:3px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]{padding:78px 7px 5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:95px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:49px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group]{gap:3px 6px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:48px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:56px!important}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]{padding:78px 7px 5px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){padding-top:95px}
  [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]) [data-mode-v2-hero-copy]{top:49px}
  [data-rhythm-mode-select] [data-mode-v2-group]{gap:3px 6px}
  [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{min-height:48px!important}
  [data-rhythm-mode-select] [data-mode-v2-group] [data-rhythm-multi-free]{min-height:56px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-grid]{grid-template-columns:minmax(0,.9fr) minmax(0,1.1fr);column-gap:6px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-copy]{left:10px;max-width:calc(100% - 82px)}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] b{font-size:22px!important;line-height:1.12}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target+[data-mode-v2-hero-copy] small{margin-top:2px;line-height:1.14}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-solo-stage] .mode-hero-target{width:21px;height:21px;right:5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-foot]{display:grid;grid-template-columns:minmax(0,1fr);align-items:stretch;gap:3px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-hero-foot] [data-rhythm-mode-assistant-line]{align-self:stretch;font-size:10px;padding:3px 5px}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card{column-gap:4px!important;padding-inline:5px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card b{font-size:13px!important}
  [data-mh-view-rotation="true"] [data-rhythm-mode-select] [data-mode-v2-group] .mhms-card .mhms-ico{width:16px!important;flex-basis:16px!important}
}
@media (orientation:landscape){
  [data-rhythm-mode-select]>header small:has(+.mhms-title){display:none}
}
[data-mh-view-rotation="true"] [data-rhythm-mode-select]>header small:has(+.mhms-title){display:none}
/* 演奏帰りの会話はモード選びの横だけ、右のボタンと下のナビを覆わない。 */
@media (orientation:landscape){
  body:has([data-rhythm-mode-select]) .fixed:has(>div>[data-assistant-peer-talk^="react-play-"]){
    justify-content:flex-start;padding-left:calc(12px + var(--mh-sa-left,0px));bottom:calc(70px + var(--mh-sa-bottom,0px))!important;
  }
  body:has([data-rhythm-mode-select]) .fixed>div:has(>[data-assistant-peer-talk^="react-play-"]){width:min(340px,40%);min-width:0}
  body:has([data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"]{padding:5px 6px;border-radius:9px}
  body:has([data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"] [data-assistant-peer-line]{font-size:12px;line-height:1.35;margin-top:2px}
  body:has([data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"] [data-assistant-peer-face]>div{width:34px!important;height:34px!important}
  body:has([data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"] [data-assistant-peer-close]{min-width:44px;min-height:44px}
}
  body:has([data-mh-view-rotation="true"] [data-rhythm-mode-select]) .fixed:has(>div>[data-assistant-peer-talk^="react-play-"]){
    justify-content:flex-start;padding-left:calc(12px + var(--mh-sa-left,0px));bottom:calc(70px + var(--mh-sa-bottom,0px))!important;
  }
  body:has([data-mh-view-rotation="true"] [data-rhythm-mode-select]) .fixed>div:has(>[data-assistant-peer-talk^="react-play-"]){width:min(340px,40%);min-width:0}
  body:has([data-mh-view-rotation="true"] [data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"]{padding:5px 6px;border-radius:9px}
  body:has([data-mh-view-rotation="true"] [data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"] [data-assistant-peer-line]{font-size:12px;line-height:1.35;margin-top:2px}
  body:has([data-mh-view-rotation="true"] [data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"] [data-assistant-peer-face]>div{width:34px!important;height:34px!important}
  body:has([data-mh-view-rotation="true"] [data-rhythm-mode-select]) [data-assistant-peer-talk^="react-play-"] [data-assistant-peer-close]{min-width:44px;min-height:44px}

/* 縦(ゲーム内の横を除く): ソロライブの板は固定の高さで取らず、画面の残りの高さに合わせて伸び縮みする。
   見出し・みんなで遊ぶ・挑戦と順位・セッションの行・下の5つの段が、スクロールなしで1画面に収まるように(社長 12/19 14:23 iPhone の実機)。
   全身絵は板の中で縮む。残りが下限より狭い端末だけ、本文を送れる */
@media (orientation:portrait){
  body:not(:has([data-mh-view-rotation="true"])) [data-rhythm-mode-select] [data-mode-v2-board]{flex:1 0 auto}
  body:not(:has([data-mh-view-rotation="true"])) [data-rhythm-mode-select] [data-mode-v2-grid]{flex:1 1 auto;min-height:0}
  body:not(:has([data-mh-view-rotation="true"])) [data-rhythm-mode-select] [data-mode-v2-solo-stage]{flex:1 1 0;min-height:148px;max-height:360px}
  body:not(:has([data-mh-view-rotation="true"])) [data-rhythm-mode-select] [data-mode-v2-solo-stage]:has([data-mode-v2-hero-visitors]){min-height:172px}
}
`;
function RhythmMultiScreen(props) {
  return React.createElement(React.Fragment, null, React.createElement(RhythmMultiScreenBody, props), React.createElement(RhythmWatchScreen, {
    songs: props.songs,
    resolveIconUrl: props.resolveIconUrl
  }));
}
function RhythmMultiScreenBody({
  profile,
  songs,
  difficultiesOf,
  difficultyList,
  bestRecords,
  resolveIconUrl,
  quickRunInfo = null,
  onRestartQuickRun = null,
  onResumeQuickRun = null,
  onPreviewSong = null,
  onUserGesture = null,
  multiLook = 'LIGHT',
  onChangeMultiLook = null,
  multiLiveBoard = true,
  onChangeMultiLiveBoard = null,
  multiMemberBubble = true,
  onBack,
  onStartPlay,
  modeSelect = null,
  onRoomEntered = null,
  rankingSupport = null,
  masuMons = [],
  masuPicker = null,
  buddyTickets = 0,
  onUseBuddyTicket = null,
  onRefundBuddyTicket = null,
  onOpenMasuBeat = null,
  onStepAway = null,
  sessionAssistants = [],
  guideAssistantId = '',
  onOpenOptions = null,
  onCloseOptions = null
}) {
  const view = useRhythmMultiView();
  useRhythmOwnedSongs();
  React.useEffect(() => {
    if (!view) {
      const w0 = RHYTHM_WATCH.view();
      if (w0 && w0.member) RHYTHM_WATCH.stop();
      return;
    }
    const w = RHYTHM_WATCH.view();
    if (w && !w.member) {
      RHYTHM_WATCH.stop();
    }
    const playingMe = view.room.phase === 'playing' && (view.room.participants || []).includes(view.selfId);
    if (playingMe) {
      if (RHYTHM_WATCH.view()) RHYTHM_WATCH.stop();
      return;
    }
    const w2 = RHYTHM_WATCH.view();
    if (!w2 || w2.code !== view.code || w2.phase === 'ended' && view.room.phase === 'playing') RHYTHM_WATCH.start(view.code, {
      member: true,
      quiet: true
    });
  }, [view && view.code, view && view.room.phase, view && view.room.round]);
  React.useEffect(() => () => {
    RHYTHM_WATCH.stop();
  }, []);
  const [watchAllowUi, setWatchAllowUi] = React.useState(() => RHYTHM_MULTI.watchAllowed());
  React.useEffect(() => {
    let alive = true;
    Promise.resolve(RHYTHM_MULTI.loadWatchAllow()).then(v => {
      if (alive && typeof v === 'boolean') setWatchAllowUi(v);
    });
    return () => {
      alive = false;
    };
  }, []);
  const toggleWatchAllow = () => {
    const next = !watchAllowUi;
    RHYTHM_MULTI.setWatchAllow(next);
    setWatchAllowUi(next);
  };
  useModeSelectStageCss();
  const difficultyIds = difficultyList.map(d => d.id);
  const songIds = songs.map(song => song.songId);
  React.useEffect(() => {
    const lengths = {};
    songs.forEach(song => {
      const ms = Number(song.playDurationMs);
      if (ms > 0) lengths[song.songId] = ms;
    });
    RHYTHM_MULTI.setCatalog(songIds, lengths);
  }, [songIds.join(',')]);
  const [codeInput, setCodeInput] = React.useState('');
  const [beatRankOpen, setBeatRankOpen] = React.useState(false);
  const [message, setMessage] = React.useState('');
  const [searching, setSearching] = React.useState(null);
  const [countdown, setCountdown] = React.useState(null);
  React.useEffect(() => {
    if (countdown && onCloseOptions) onCloseOptions();
  }, [!!countdown]);
  const [copied, setCopied] = React.useState(false);
  const [chatOpen, setChatOpen] = React.useState(false);
  const [chatSeenAt, setChatSeenAt] = React.useState(() => Date.now());
  const chatList = view && view.chat ? view.chat : [];
  const lastChatAt = chatList.length ? chatList[chatList.length - 1].at || 0 : 0;
  React.useEffect(() => {
    if (chatOpen) setChatSeenAt(Math.max(Date.now(), lastChatAt));
  }, [chatOpen, lastChatAt]);
  const chatUnread = chatOpen ? 0 : chatList.filter(c => c.id !== (view && view.selfId) && (c.at || 0) > chatSeenAt).length;
  const [, setBubbleTick] = React.useState(0);
  React.useEffect(() => {
    if (!lastChatAt) return undefined;
    const wait = lastChatAt + RHYTHM_MULTI_CHAT_BUBBLE_MS - Date.now();
    if (wait <= 0) return undefined;
    const timer = setTimeout(() => setBubbleTick(n => n + 1), wait + 50);
    return () => clearTimeout(timer);
  }, [lastChatAt]);
  const chatBubbleOf = id => {
    const now = Date.now();
    for (let k = chatList.length - 1; k >= 0; k--) {
      const c = chatList[k];
      if (now - (c.at || 0) > RHYTHM_MULTI_CHAT_BUBBLE_MS) return '';
      if (c.id === id) return c.sf ? {
        text: c.text,
        sf: c.sf,
        sw: c.sw
      } : c.text;
    }
    return '';
  };
  const cardBubbleOf = id => multiMemberBubble ? chatBubbleOf(id) : '';
  const [statsOpen, setStatsOpen] = React.useState(false);
  const [memberSheetId, setMemberSheetId] = React.useState('');
  const [rankingOpen, setRankingOpen] = React.useState(false);
  const [privateOpen, setPrivateOpen] = React.useState(false);
  const [freeOpen, setFreeOpen] = React.useState(false);
  const [freeList, setFreeList] = React.useState(false);
  const [rankHubOpen, setRankHubOpen] = React.useState(false);
  const [rankHubTab, setRankHubTab] = React.useState('national');
  const [recordOpen, setRecordOpen] = React.useState(false);
  const [buddySheet, setBuddySheet] = React.useState('');
  const buddySongKey = songs.map(song => song.songId).join(',');
  const buddyStoreState = useRhythmBuddyState();
  const buddyDayKey = useRhythmBuddyDayKey();
  const [buddyIntroSeen, setBuddyIntroSeen] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const seen = await storeGet(RHYTHM_BUDDY_SEEN_KEY, false);
        if (alive) setBuddyIntroSeen(seen === true);
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const closeBuddyIntro = open => {
    setBuddyIntroSeen(true);
    void storeSet(RHYTHM_BUDDY_SEEN_KEY, true).catch(() => {});
    if (open && onOpenMasuBeat) onOpenMasuBeat();
  };
  const [rankIntroSeen, setRankIntroSeen] = React.useState(true);
  const [talkTipSeen, setTalkTipSeen] = React.useState(true);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const seen = await storeGet(RHYTHM_BUDDY_RANK_SEEN_KEY, false);
        if (alive) setRankIntroSeen(seen === true);
      } catch (_) {}
      try {
        const seen = await storeGet(RHYTHM_BUDDY_TALK_SEEN_KEY, false);
        if (alive) setTalkTipSeen(seen === true);
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const closeRankIntro = open => {
    setRankIntroSeen(true);
    void storeSet(RHYTHM_BUDDY_RANK_SEEN_KEY, true).catch(() => {});
    if (open) openRankHub('buddy');
  };
  const closeTalkTip = () => {
    setTalkTipSeen(true);
    void storeSet(RHYTHM_BUDDY_TALK_SEEN_KEY, true).catch(() => {});
  };
  const refundBuddy = (masuId, callId) => {
    void rhythmBuddySettle(callId, 'bump', onRefundBuddyTicket);
    setBuddyBumped(true);
  };
  const endBuddy = (masuId, callId) => {
    void rhythmBuddySettle(callId, 'end', onRefundBuddyTicket).then(paid => {
      if (paid) RHYTHM_BUDDY_REFUND_NOTE.add(paid);
    });
  };
  const startBuddy = (masuId, callId) => {
    void RHYTHM_BUDDY_STORE.update(st => rhythmBuddyMarkStarted(st, callId));
  };
  const [buddyBumped, setBuddyBumped] = React.useState(false);
  const [buddyRefused, setBuddyRefused] = React.useState(null);
  React.useEffect(() => {
    RHYTHM_MULTI.setCpuBrain({
      ...rhythmAssistSessionWrapBrain(rhythmBuddyMakeBrain(songs), songs),
      refund: refundBuddy,
      ended: endBuddy,
      started: startBuddy
    });
  }, [buddySongKey]);
  React.useEffect(() => {
    void rhythmBuddySettleLeftoversOnce(onRefundBuddyTicket);
  }, []);
  const buddyRefundNote = useRhythmBuddyRefundNote();
  const callBuddy = async masu => {
    if (!masu || !RHYTHM_MULTI.canSummon()) {
      setBuddySheet('');
      return;
    }
    const day = rhythmBuddyDayKey(Date.now());
    const call = {
      id: rhythmBuddyCallId(),
      masuId: masu.id,
      at: Date.now(),
      load: RHYTHM_BUDDY_LOAD_ID
    };
    let paid = (await RHYTHM_BUDDY_STORE.update(st => rhythmBuddyUseFreeWithCall(st, day, call))) ? 'free' : '';
    if (!paid && onUseBuddyTicket) {
      try {
        paid = (await onUseBuddyTicket()) === true ? 'ticket' : '';
      } catch (_) {
        paid = '';
      }
      if (paid) await RHYTHM_BUDDY_STORE.update(st => rhythmBuddyAddCall(st, {
        ...call,
        paid: 'ticket',
        day
      }));
    }
    if (!paid) return;
    setBuddyBumped(false);
    const mon = RHYTHM_BUDDY_STORE.get().mons[masu.id];
    const joined = RHYTHM_MULTI.summon({
      masuId: masu.id,
      callId: call.id,
      name: rhythmBuddyMasuName(masu),
      level: mon ? rhythmBuddyLevelInfo(mon.exp).level : 1,
      baseId: masu.baseId,
      colors: getMasuColors(masu)
    });
    if (!joined) endBuddy(masu.id, call.id);
    setBuddySheet('');
  };
  const callAssistant = async who => {
    if (!who || !rhythmAssistSessionEnabled() || !RHYTHM_MULTI.canSummon()) {
      setBuddySheet('');
      return 'full';
    }
    const key = rhythmAssistSessionKey(who.id);
    if ((view && view.myCpus ? view.myCpus : []).some(c => c.masuId === key)) return 'already';
    const day = rhythmBuddyDayKey(Date.now());
    const call = {
      id: rhythmBuddyCallId(),
      masuId: key,
      at: Date.now(),
      load: RHYTHM_BUDDY_LOAD_ID,
      kind: 'assistant',
      assistantId: who.id
    };
    let paid = rhythmAssistSessionVisitFree(who.id) ? 'visit' : '';
    let wokeUp = false;
    if (!paid && rhythmAssistSessionAsleep(who.id)) {
      const woke = rhythmAssistSessionTryWake(who.id);
      wokeUp = woke.came;
      if (!woke.came) {
        setBuddyRefused({
          id: who.id,
          line: woke.line,
          at: Date.now()
        });
        return 'refused';
      }
    }
    if (!paid) paid = (await RHYTHM_BUDDY_STORE.update(st => rhythmBuddyUseFreeWithCall(st, day, call))) ? 'free' : '';
    if (!paid && onUseBuddyTicket) {
      try {
        paid = (await onUseBuddyTicket()) === true ? 'ticket' : '';
      } catch (_) {
        paid = '';
      }
      if (paid) await RHYTHM_BUDDY_STORE.update(st => rhythmBuddyAddCall(st, {
        ...call,
        paid: 'ticket',
        day
      }));
    }
    if (!paid) return 'no_ticket';
    setBuddyBumped(false);
    const joined = RHYTHM_MULTI.summon({
      masuId: key,
      callId: call.id,
      name: rhythmAssistSessionName(who.id),
      level: rhythmAssistSessionLevel(RHYTHM_ASSIST_SESSION_STORE.get(), who.id),
      baseId: '',
      colors: [],
      assistantId: who.id
    });
    if (!joined) endBuddy(key, call.id);else if (wokeUp) rhythmAssistSessionNoteWoken(who.id);
    setBuddySheet('');
    return joined ? 'ok' : 'full';
  };
  const [inviteTick, setInviteTick] = React.useState(0);
  React.useEffect(() => typeof rhythmAssistSessionOnInvite === 'function' ? rhythmAssistSessionOnInvite(() => setInviteTick(n => n + 1)) : undefined, []);
  const inviteRoomReady = !!(view && view.status === 'open' && view.selfId);
  React.useEffect(() => {
    if (!inviteRoomReady || typeof rhythmAssistSessionTakeInvite !== 'function' || !rhythmAssistSessionPeekInvite()) return;
    const p = rhythmAssistSessionTakeInvite();
    const who = (sessionAssistants || []).find(x => x && x.id === p.id);
    const done = (ok, reason) => rhythmAssistSessionInviteDone(p.onResult, {
      ok,
      reason
    });
    if (!who) {
      done(false, 'locked');
      return;
    }
    void callAssistant(who).then(r => done(r === 'ok' || r === 'already', r || 'full'));
  }, [inviteRoomReady, inviteTick]);
  const sessionAssistantsOn = rhythmAssistSessionEnabled() && (sessionAssistants || []).length > 0;
  const buddySongName = id => {
    const song = songs.find(x => x.songId === id);
    return song ? rhythmSongFullName(song) : '(曲)';
  };
  const [callPreselect, setCallPreselect] = React.useState('');
  const [buddyInfoId, setBuddyInfoId] = React.useState('');
  const openBuddyInfo = m => {
    if (m && m.cpu) setBuddyInfoId(m.id);
  };
  const buddyInfoMember = buddyInfoId && view ? (view.members || []).find(x => x && x.id === buddyInfoId) : null;
  const buddyInfoMine = buddyInfoMember && view && view.myCpus ? view.myCpus.find(c => c.id === buddyInfoMember.id) : null;
  const buddyInfoLayer = buddyInfoMember ? React.createElement(RhythmMultiBuddyInfoSheet, {
    m: buddyInfoMember,
    songName: buddySongName,
    resolveIconUrl: resolveIconUrl,
    onClose: () => setBuddyInfoId(''),
    masu: buddyInfoMine ? (masuMons || []).find(x => x && x.id === buddyInfoMine.masuId) || null : null
  }) : null;
  const buddyInfoPhase = view && view.room ? view.room.phase : '';
  React.useEffect(() => {
    if (buddyInfoPhase === 'playing') setBuddyInfoId('');
  }, [buddyInfoPhase]);
  React.useEffect(() => {
    if (buddyRefused && !buddySheet) setBuddySheet('pick');
  }, [buddyRefused, buddySheet]);
  const buddySheetLayer = buddySheet === 'pick' ? React.createElement(RhythmBuddySheet, {
    masuMons: masuMons,
    masuPicker: masuPicker,
    assistants: sessionAssistants,
    pickAssistant: callAssistant,
    guideAssistantId: guideAssistantId,
    preselectAssistant: callPreselect,
    freeSeats: view ? Math.max(0, RHYTHM_MULTI_ROOM_MAX - (view.members || []).length) : 0,
    breederName: profile && profile.name,
    songName: buddySongName,
    tickets: buddyTickets,
    pick: callBuddy,
    onClose: () => {
      setBuddySheet('');
      setBuddyRefused(null);
    },
    refused: buddyRefused,
    onCallStart: () => setBuddyRefused(null),
    calledIds: (view && view.myCpus ? view.myCpus : []).map(c => c.masuId)
  }) : null;
  const buddyCallButton = (extra = '') => view && RHYTHM_MULTI.canSummon() && (masuMons.length > 0 || sessionAssistantsOn) ? React.createElement("button", {
    "data-rhythm-buddy-open": true,
    type: "button",
    onClick: () => setBuddySheet('pick'),
    className: `mhg-plate thin wide ${extra}`
  }, React.createElement("span", null, sessionAssistantsOn ? 'マスモン・助手を呼ぶ' : 'マスモンを呼ぶ'), React.createElement("small", {
    className: "mhg-gain"
  }, "CPUで一緒に")) : null;
  const mine = view ? view.members.find(m => m.id === view.selfId) : null;
  const [selSongId, setSelSongIdRaw] = React.useState(() => (mine && mine.pick && mine.pick !== RHYTHM_MULTI_OMAKASE ? mine.pick : '') || rhythmMultiLastSongId());
  const setSelSongId = id => {
    setSelSongIdRaw(id);
    rhythmMultiRememberSong(id);
  };
  const [selectView, setSelectView] = React.useState(null);
  const songById = songId => songs.find(song => song.songId === songId) || null;
  const defaultDiff = difficultyIds.includes('NORMAL') ? 'NORMAL' : difficultyIds[0] || '';
  const me = mine;
  const isHost = !!view && view.hostId === view.selfId;
  const room = view ? view.room : null;
  const myDiffId = me && me.diff ? me.diff : defaultDiff;
  const drawnSong = room && room.songId ? songById(room.songId) : null;
  const drawnDiffs = drawnSong ? difficultiesOf(drawnSong) : [];
  const drawnOpenDiffs = drawnSong ? drawnDiffs.filter(d => rhythmDifficultyUnlocked(drawnSong.songId, d.id, bestRecords)) : [];
  const pickPlayDifficulty = () => rhythmMultiPickDifficulty(drawnOpenDiffs.length ? drawnOpenDiffs : drawnDiffs, RHYTHM_MULTI.myDiff() || defaultDiff, difficultyIds);
  const friendsOn = RELEASE_FLAGS.friends === true;
  const [friendSelfId, setFriendSelfId] = React.useState('');
  const [roster, setRoster] = React.useState(null);
  const [friendInvites, setFriendInvites] = React.useState([]);
  const [invitePanel, setInvitePanel] = React.useState(false);
  const [inviteSheet, setInviteSheet] = React.useState(false);
  const [invitedIds, setInvitedIds] = React.useState({});
  const [inviteMessage, setInviteMessage] = React.useState('');
  const [presence, setPresence] = React.useState({});
  React.useEffect(() => {
    if (!(invitePanel || inviteSheet) || !roster || !roster.length || typeof friendsPresenceFor !== 'function') return undefined;
    let alive = true;
    const load = () => {
      void friendsPresenceFor(roster.map(f => f.otherId)).then(p => {
        if (alive) setPresence(p || {});
      });
    };
    load();
    const t = setInterval(load, 60000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [invitePanel, inviteSheet, roster]);
  const loadRoster = React.useCallback(async id => {
    try {
      setRoster(await sbFetchFriendRoster(id));
    } catch (_) {
      setRoster([]);
    }
  }, []);
  React.useEffect(() => {
    if (!friendsOn) return undefined;
    let cancelled = false;
    (async () => {
      const id = await ensureBreederId();
      if (cancelled || !id) return;
      setFriendSelfId(id);
      await loadRoster(id);
    })();
    return () => {
      cancelled = true;
    };
  }, [friendsOn]);
  const recentSig = view ? view.members.map(m => `${m.bid || ''}:${m.name || ''}`).join(',') : '';
  React.useEffect(() => {
    if (!friendsOn || !view || !friendSelfId) return;
    const others = view.members.filter(m => m.bid && m.bid !== friendSelfId && m.id !== view.selfId).map(m => ({
      id: m.bid,
      name: m.name
    }));
    if (others.length) friendsRememberRecent(others);
  }, [friendsOn, recentSig, friendSelfId]);
  const hasRoster = !!(roster && roster.length);
  React.useEffect(() => {
    if (!friendsOn || view || !friendSelfId || !hasRoster) {
      setFriendInvites([]);
      return undefined;
    }
    let cancelled = false;
    const ids = new Set(roster.map(friend => friend.otherId));
    const poll = async () => {
      try {
        const list = await sbFetchRoomInvites(friendSelfId, Date.now());
        if (!cancelled) setFriendInvites(list.filter(invite => ids.has(invite.senderId)));
      } catch (_) {}
    };
    poll();
    const timer = setInterval(poll, FRIEND_INVITE_POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [friendsOn, !!view, friendSelfId, roster]);
  const friendNameOf = id => ((roster || []).find(friend => friend.otherId === id) || {}).userName || 'フレンド';
  const openInvitePanel = () => {
    const next = !invitePanel;
    setInvitePanel(next);
    setInviteMessage('');
    if (next && friendSelfId) loadRoster(friendSelfId);
  };
  const inviteFriend = async friendId => {
    if (!view || !friendSelfId) return;
    const result = await sbSendRoomInvite(friendSelfId, friendId, view.code);
    if (result === 'invited') {
      setInvitedIds(prev => ({
        ...prev,
        [friendId]: true
      }));
      setInviteMessage('');
    } else setInviteMessage(result === 'notready' ? 'フレンド機能はただいま準備中です' : '招待を送れませんでした。もう1度試してください');
  };
  React.useEffect(() => RHYTHM_MULTI.onStart(info => {
    setCountdown({
      info,
      left: RHYTHM_MULTI_START_COUNTDOWN_SEC
    });
    setChatOpen(false);
    setRankingOpen(false);
  }), []);
  React.useEffect(() => {
    if (!countdown) return undefined;
    if (countdown.left <= 0) {
      const song = songById(countdown.info.songId);
      const diffs = song ? difficultiesOf(song) : [];
      const open = song ? diffs.filter(d => rhythmDifficultyUnlocked(song.songId, d.id, bestRecords)) : [];
      const diff = song ? rhythmMultiPickDifficulty(open.length ? open : diffs, RHYTHM_MULTI.myDiff() || defaultDiff, difficultyIds) : null;
      setCountdown(null);
      if (song && diff) onStartPlay(song, diff, countdown.info.round, countdown.info.count, countdown.info.streak, countdown.info.cpus || 0);else RHYTHM_MULTI.reportResult(countdown.info.round, null, true, {
        noPenalty: true
      });
      return undefined;
    }
    const timer = setTimeout(() => setCountdown(c => c ? {
      ...c,
      left: c.left - 1
    } : c), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);
  const shuffleRound = room && room.phase === 'ready' && view.shuffleShown !== room.round ? room.round : '';
  const [shuffleIndex, setShuffleIndex] = React.useState(0);
  const [shuffleStopped, setShuffleStopped] = React.useState(false);
  React.useEffect(() => {
    if (!shuffleRound) return undefined;
    setShuffleStopped(false);
    const tick = setInterval(() => setShuffleIndex(n => n + 1), 110);
    const stop = setTimeout(() => {
      clearInterval(tick);
      setShuffleStopped(true);
    }, RHYTHM_MULTI_SHUFFLE_MS - 800);
    const done = setTimeout(() => RHYTHM_MULTI.markShuffleShown(shuffleRound), RHYTHM_MULTI_SHUFFLE_MS);
    return () => {
      clearInterval(tick);
      clearTimeout(stop);
      clearTimeout(done);
    };
  }, [shuffleRound]);
  const previewPhase = room ? room.phase : '';
  const selectPreviewId = selSongId || (songs[0] ? songs[0].songId : '');
  const previewId = previewPhase === 'select' ? selectPreviewId : (previewPhase === 'ready' || previewPhase === 'playing') && room.songId ? room.songId : '';
  React.useEffect(() => {
    if (onPreviewSong) onPreviewSong(previewId);
  }, [previewId]);
  const myProfile = () => ({
    name: profile.name,
    level: profile.level,
    icon: profile.icon,
    frame: profile.frame,
    diff: defaultDiff,
    bid: friendSelfId
  });
  const createPrivate = () => {
    setMessage('');
    RHYTHM_MULTI.join(rhythmMultiMakeCode(), myProfile(), 'private');
  };
  const joinFromInvite = invite => {
    setMessage('');
    RHYTHM_MULTI.join(invite.roomCode, myProfile(), 'private');
  };
  React.useEffect(() => {
    const pending = rhythmMultiPendingInvite;
    if (!pending) return;
    rhythmMultiPendingInvite = null;
    if (!RHYTHM_MULTI.view()) {
      joinFromInvite(pending);
      if (pending.link) setLinkWatch(pending.roomCode);
    }
  }, []);
  const [linkWatch, setLinkWatch] = React.useState('');
  React.useEffect(() => {
    if (!linkWatch) return undefined;
    const timer = setTimeout(() => {
      setLinkWatch('');
      const v = RHYTHM_MULTI.view();
      if (!v || v.code !== linkWatch || v.full) return;
      if (v.status !== 'open') {
        setMessage('部屋へつなげませんでした。電波のよい所で、もう1度リンクを開いてください');
        return;
      }
      if (v.members.filter(m => !m.cpu).length <= 1) setMessage('この部屋にはだれもいませんでした。もう閉じたか、期限が切れたようです。送ってくれた人に、新しいリンクをもらってください');
    }, 8000);
    return () => clearTimeout(timer);
  }, [linkWatch]);
  React.useEffect(() => {
    if (typeof rhythmAssistSessionPeekInvite !== 'function' || !rhythmAssistSessionPeekInvite() || RHYTHM_MULTI.view()) return;
    createPrivate();
  }, [inviteTick]);
  const joinPrivate = () => {
    const code = rhythmMultiNormalizeCode(codeInput);
    if (!code) {
      setMessage(`部屋コードは${RHYTHM_MULTI_CODE_LENGTH}文字です`);
      return;
    }
    setMessage('');
    RHYTHM_MULTI.join(code, myProfile(), 'private');
  };
  const freePenaltyOk = async () => {
    const left = await rhythmMultiPenaltyLeftMs();
    if (left > 0) {
      setMessage(`途中でやめたため、あと${Math.ceil(left / 60000)}分は公開ルームに入れません`);
      return false;
    }
    return true;
  };
  const createFree = async () => {
    setMessage('');
    if (!(await freePenaltyOk())) return;
    setFreeOpen(false);
    setFreeList(false);
    RHYTHM_MULTI.join(rhythmMultiMakeCode(), myProfile(), 'free', {
      create: true
    });
  };
  const rejoinLast = () => {
    const r = rhythmMultiRejoinTarget();
    if (!r) return;
    setMessage('');
    setFreeOpen(false);
    setFreeList(false);
    rhythmMultiLastRoom = null;
    RHYTHM_MULTI.join(r.code, myProfile(), r.mode, {
      create: true
    });
  };
  const [freeRooms, setFreeRooms] = React.useState(null);
  React.useEffect(() => {
    if (!freeOpen) {
      setFreeRooms(null);
      return undefined;
    }
    return RHYTHM_MULTI.watchRooms('free', setFreeRooms);
  }, [freeOpen]);
  const freeRoomCount = Array.isArray(freeRooms) ? freeRooms.length : null;
  const modeSelectShown = !view && !searching && !!modeSelect;
  const [beatTick, setBeatTick] = React.useState(0);
  const [beatPresence, setBeatPresence] = React.useState({});
  const [beatRooms, setBeatRooms] = React.useState([]);
  const [beatPick, setBeatPick] = React.useState(null);
  const [beatListOpen, setBeatListOpen] = React.useState(false);
  const [inviteFirstId, setInviteFirstId] = React.useState('');
  const rosterIds = (roster || []).map(f => f.otherId).join(',');
  React.useEffect(() => {
    if (!modeSelectShown) return undefined;
    const t = setInterval(() => setBeatTick(x => x + 1), 60000);
    return () => clearInterval(t);
  }, [modeSelectShown]);
  React.useEffect(() => {
    if (!modeSelectShown || !friendsOn || !rosterIds || typeof friendsPresenceFor !== 'function') return undefined;
    let alive = true;
    void friendsPresenceFor(rosterIds.split(',')).then(p => {
      if (alive) setBeatPresence(p || {});
    });
    return () => {
      alive = false;
    };
  }, [modeSelectShown, friendsOn, rosterIds, beatTick]);
  const BEAT_PLACES = ['rhythm', 'rhythmPlay', 'multi', 'room'];
  const beatFriendNear = modeSelectShown && friendsOn && (roster || []).some(f => {
    const p = beatPresence[f.otherId];
    return !!(p && p.online && BEAT_PLACES.includes(p.place));
  });
  React.useEffect(() => {
    if (!beatFriendNear) {
      setBeatRooms([]);
      return undefined;
    }
    return RHYTHM_MULTI.watchRooms('free', list => setBeatRooms(Array.isArray(list) ? list : []));
  }, [beatFriendNear]);
  const beatAssistants = (() => {
    void beatTick;
    if (!modeSelectShown || !sessionAssistantsOn || typeof assistantLifeBeatIds !== 'function') return [];
    try {
      const ids = assistantLifeBeatIds();
      return (sessionAssistants || []).filter(a => a && ids.includes(a.id)).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    } catch (_) {
      return [];
    }
  })();
  const friendRoomsBy = list => {
    const by = {};
    (list || []).forEach(r => {
      if (r && r.hb && !by[r.hb]) by[r.hb] = r;
    });
    return by;
  };
  const beatFriendsOf = rooms => {
    if (!friendsOn) return [];
    const by = friendRoomsBy(rooms);
    const order = {
      room: 0,
      here: 1,
      busy: 2,
      private: 3
    };
    return (roster || []).map(f => {
      const room = by[f.otherId];
      if (room) return {
        ...f,
        kind: 'room',
        room
      };
      const p = beatPresence[f.otherId];
      if (!p || !p.online) return null;
      if (p.place === 'rhythm') return {
        ...f,
        kind: 'here'
      };
      if (p.place === 'multi' || p.place === 'rhythmPlay') return {
        ...f,
        kind: 'busy'
      };
      if (p.place === 'roomPrivate') return {
        ...f,
        kind: 'private'
      };
      return null;
    }).filter(Boolean).map((f, i) => [f, i]).sort(([a, ia], [b, ib]) => order[a.kind] - order[b.kind] || ia - ib).map(([f]) => f);
  };
  const beatFriends = modeSelectShown ? beatFriendsOf(beatRooms) : [];
  const beatPickFriend = beatPick && beatPick.kind === 'friend' ? beatFriendsOf(freeOpen && Array.isArray(freeRooms) ? freeRooms : beatRooms).find(f => f.otherId === beatPick.id) || null : null;
  const beatCallAssistant = id => {
    setBeatPick(null);
    Object.assign(RHYTHM_MULTI_PRESENCE_PENDING, {
      call: id,
      invite: '',
      at: Date.now()
    });
    createFree();
  };
  const beatInviteFriend = id => {
    setBeatPick(null);
    Object.assign(RHYTHM_MULTI_PRESENCE_PENDING, {
      call: '',
      invite: id,
      at: Date.now()
    });
    createFree();
  };
  const beatJoinRoom = code => {
    setBeatPick(null);
    joinFreeRoom(code);
  };
  const rejoinTarget = !view ? rhythmMultiRejoinTarget() : null;
  const rejoinButton = rejoinTarget && React.createElement("button", {
    type: "button",
    "data-rhythm-multi-rejoin": rejoinTarget.code,
    onClick: rejoinLast,
    className: "flex min-h-[52px] w-full items-center gap-3 rounded-2xl border-2 border-amber-300/80 bg-amber-950/70 px-4 text-left active:scale-[.98]"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-xl"
  }, "↩"), React.createElement("span", {
    className: "min-w-0 flex-1 leading-tight"
  }, React.createElement("b", {
    className: "block text-[15px] font-black text-amber-100"
  }, "さっきの部屋に戻る"), React.createElement("small", {
    className: "block text-[11px] font-bold text-amber-200/90",
    style: JA_WRAP_STYLE
  }, jaWrap(`部屋 ${rejoinTarget.code}。演奏中なら、次の曲から一緒に遊べます`))));
  const joinFreeRoom = async code => {
    setMessage('');
    if (!(await freePenaltyOk())) return;
    setFreeOpen(false);
    setFreeList(false);
    RHYTHM_MULTI.join(code, myProfile(), 'free');
  };
  React.useEffect(() => {
    RHYTHM_WATCH_JOIN.fn = joinFreeRoom;
    return () => {
      if (RHYTHM_WATCH_JOIN.fn === joinFreeRoom) RHYTHM_WATCH_JOIN.fn = null;
    };
  });
  const searchRoom = async kind => {
    setMessage('');
    const left = await rhythmMultiPenaltyLeftMs();
    if (left > 0) {
      setMessage(`途中でやめたため、あと${Math.ceil(left / 60000)}分は公開ルームに入れません`);
      return;
    }
    setSearching(kind);
  };
  React.useEffect(() => {
    if (!searching) return undefined;
    let alive = true;
    RHYTHM_MULTI.findRoom(searching).then(code => {
      if (!alive) return;
      RHYTHM_MULTI.join(code || rhythmMultiMakeCode(), myProfile(), searching);
      setSearching(null);
    });
    return () => {
      alive = false;
    };
  }, [searching]);
  const leaveRoom = () => {
    RHYTHM_MULTI.leave();
    setCountdown(null);
    setChatOpen(false);
    setRankingOpen(false);
    setSearching(null);
  };
  const buddySheetClosedAtRef = React.useRef(0);
  const buddySheetWasOpenRef = React.useRef(false);
  React.useEffect(() => {
    if (buddySheet || buddyInfoId) {
      buddySheetWasOpenRef.current = true;
      return;
    }
    if (buddySheetWasOpenRef.current) {
      buddySheetWasOpenRef.current = false;
      buddySheetClosedAtRef.current = typeof performance !== 'undefined' ? performance.now() : Date.now();
    }
  }, [buddySheet, buddyInfoId]);
  const leaveRoomAfterTap = () => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (buddySheetClosedAtRef.current > 0 && now - buddySheetClosedAtRef.current < RHYTHM_BUDDY_LEAVE_GUARD_MS) return;
    leaveRoom();
  };
  const inRoom = !!view;
  React.useEffect(() => {
    if (modeSelect) {
      if (inRoom && onRoomEntered) onRoomEntered();
      return;
    }
    if (!inRoom && !searching && onBack) onBack();
  }, [inRoom, !!searching]);
  const [chatVV, setChatVV] = React.useState(null);
  React.useEffect(() => {
    if (!chatOpen) {
      setChatVV(null);
      return undefined;
    }
    const vv = typeof window !== 'undefined' ? window.visualViewport : null;
    if (!vv || typeof vv.addEventListener !== 'function') return undefined;
    const update = () => {
      const rotated = !!document.querySelector('[data-mh-view-rotation="true"]');
      const portrait = window.innerHeight >= window.innerWidth;
      const lost = window.innerHeight - vv.height;
      setChatVV(!rotated && portrait && Number.isFinite(lost) && lost > 100 ? {
        top: Math.max(0, vv.offsetTop || 0),
        left: Math.max(0, vv.offsetLeft || 0),
        width: vv.width,
        height: vv.height
      } : null);
    };
    update();
    const toBottom = () => requestAnimationFrame(() => {
      const l = document.querySelector('[data-rhythm-multi-chat-list]');
      if (l) l.scrollTop = l.scrollHeight;
    });
    const onResize = () => {
      update();
      toBottom();
    };
    vv.addEventListener('resize', onResize);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', onResize);
      vv.removeEventListener('scroll', update);
    };
  }, [chatOpen]);
  const shareCode = async () => {
    if (!view) return;
    const url = mhRoomLinkUrl('beat', view.code);
    const text = `モンヒロビートの「みんなでライブ」で一緒に遊ぼう! 部屋コード: ${view.code}${url ? `\n下のリンクを押すと、この部屋に入れるよ\n${url}` : ''}`;
    try {
      if (navigator.share) await navigator.share({
        text
      });else if (navigator.clipboard) await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (_) {}
  };
  const card = 'rounded-2xl border border-white/15 bg-slate-900/85 p-3';
  const btn = 'min-h-[48px] rounded-xl px-3 font-black disabled:opacity-40';
  const shell = 'relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-slate-950 text-white';
  const cycleSelectSec = () => {
    const list = RHYTHM_MULTI_SELECT_SEC_OPTIONS;
    const now = room ? rhythmMultiNormalizeSelectSec(room.selectSec) : RHYTHM_MULTI_SELECT_SEC_DEFAULT;
    RHYTHM_MULTI.setSelectSeconds(list[(list.indexOf(now) + 1) % list.length]);
  };
  const selectTimeButton = (extra = '', narrow = false) => React.createElement("button", _extends({}, narrow ? {
    'data-rhythm-multi-select-time-narrow': true
  } : {
    'data-rhythm-multi-select-time': true
  }, {
    type: "button",
    "aria-label": `選曲の制限時間 ${rhythmMultiSelectSecLabel(room.selectSec)}。押すと切り替え`,
    onClick: cycleSelectSec,
    className: `min-h-[40px] shrink-0 rounded-xl border border-amber-300/50 bg-amber-950/40 px-2 text-[11px] font-black leading-tight text-amber-100 ${extra}`
  }), React.createElement("span", {
    className: "whitespace-nowrap"
  }, "制限"), React.createElement("br", null), React.createElement("span", {
    className: "whitespace-nowrap"
  }, rhythmMultiSelectSecLabel(room.selectSec)));
  const buddyHeaderButton = (extra = '') => view && RHYTHM_MULTI.canSummon() && (masuMons.length > 0 || sessionAssistantsOn) ? React.createElement("button", {
    "data-rhythm-buddy-open": true,
    "data-rhythm-buddy-header": true,
    type: "button",
    "aria-label": sessionAssistantsOn ? 'マスモン・助手を呼ぶ' : 'マスモンを呼ぶ',
    onClick: () => setBuddySheet('pick'),
    className: `relative flex min-h-[44px] min-w-[52px] max-[480px]:min-w-[46px] max-[380px]:min-w-[42px] shrink-0 flex-col items-center justify-center rounded-xl border border-lime-200 bg-lime-500 px-1.5 max-[480px]:px-1 leading-none text-slate-950 ${extra}`
  }, (() => {
    const masu = (masuMons || [])[0] || null;
    const base = masu && typeof ALL_PLAYER_MONSTERS !== 'undefined' ? ALL_PLAYER_MONSTERS[masu.baseId] : null;
    const masuSrc = base && typeof masuDisplayImageUrl === 'function' ? masuDisplayImageUrl(base) : '';
    const who = sessionAssistantsOn && typeof assistantById === 'function' ? assistantById(guideAssistantId) || (sessionAssistants || [])[0] || null : null;
    const whoSrc = who && typeof assistantFaceSrc === 'function' ? assistantFaceSrc(who, 'happy') : '';
    if (!masuSrc && !whoSrc) return React.createElement("span", {
      "aria-hidden": "true",
      className: "text-base"
    }, "🎵");
    return React.createElement("span", {
      "data-rhythm-buddy-header-faces": true,
      "aria-hidden": "true",
      className: "relative flex h-[18px] items-center"
    }, masuSrc && React.createElement("span", {
      className: "block h-[18px] w-[18px] overflow-hidden rounded-full border border-white/80 bg-slate-800"
    }, React.createElement("img", {
      src: masuSrc,
      alt: "",
      draggable: false,
      className: "h-full w-full object-contain"
    })), whoSrc && React.createElement("span", {
      className: `block h-[18px] w-[18px] overflow-hidden rounded-full border border-white/80 bg-slate-800 ${masuSrc ? '-ml-1.5' : ''}`
    }, React.createElement("img", {
      src: whoSrc,
      alt: "",
      draggable: false,
      className: "h-full w-full object-cover"
    })));
  })(), React.createElement("span", {
    className: "mt-0.5 text-[10px] font-black"
  }, "呼ぶ"), view.myCpus && view.myCpus.length > 0 && React.createElement("b", {
    className: "absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-slate-950 px-1 text-[10px] font-black leading-[18px] text-lime-200"
  }, view.myCpus.length)) : null;
  const header = (step, onBackClick, opts = {}) => React.createElement("header", {
    className: "z-10 flex shrink-0 flex-wrap items-center justify-end gap-2 max-[480px]:gap-1.5 border-b border-cyan-400/15 bg-slate-950/95 px-2 py-1",
    style: {
      paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
    }
  }, opts.exitLabel ? React.createElement("button", {
    "data-rhythm-multi-back": true,
    "data-rhythm-multi-exit": true,
    type: "button",
    "aria-label": opts.exitLabel,
    className: "flex min-h-[44px] min-w-[44px] max-[380px]:min-w-[40px] shrink-0 flex-col items-center justify-center rounded-xl border border-rose-300/40 bg-rose-950/40 font-black leading-none text-rose-100",
    onClick: onBackClick
  }, React.createElement("span", {
    className: "text-base"
  }, "←"), React.createElement("span", {
    className: "mt-0.5 text-[11px]"
  }, "出る")) : React.createElement("button", {
    "data-rhythm-multi-back": true,
    type: "button",
    "aria-label": "戻る",
    className: "min-h-[44px] min-w-[44px] max-[380px]:min-w-[36px] shrink-0 rounded-xl text-lg font-black text-slate-300",
    onClick: onBackClick
  }, "←"), React.createElement("div", {
    className: "min-w-[7.5rem] flex-1 leading-none"
  }, React.createElement("b", {
    className: "block whitespace-nowrap text-base font-black italic tracking-wider text-cyan-200"
  }, "MULTI LIVE"), React.createElement("small", {
    className: "mt-0.5 block break-keep text-[10px] font-black leading-tight text-fuchsia-200"
  }, React.createElement("span", {
    className: "whitespace-nowrap"
  }, "▶ ", step), view ? React.createElement(React.Fragment, null, " ", React.createElement("span", {
    className: "whitespace-nowrap"
  }, "・", view.mode === 'private' ? 'フレンド' : RHYTHM_MULTI_MODE_LABELS[view.mode], opts.noCode ? '' : ` ${view.code}`)) : ''), view && room && room.round && React.createElement("small", {
    "data-rhythm-multi-streak-next": true,
    className: "mt-0.5 inline-block whitespace-nowrap rounded-full bg-orange-600 px-1.5 text-[10px] font-black leading-4 text-white"
  }, rhythmMultiStreakNextText(view.streak))), quickRunInfo && React.createElement(RhythmQuickRunPill, {
    info: quickRunInfo,
    onRestart: onRestartQuickRun,
    onResume: onResumeQuickRun,
    widthClass: "max-w-[38%] max-[480px]:max-w-[24%]"
  }), opts.buddy && buddyHeaderButton(), opts.advance && isHost && React.createElement("button", {
    "data-rhythm-multi-advance": true,
    type: "button",
    onClick: () => {
      if (opts.gesture && onUserGesture) onUserGesture();
      RHYTHM_MULTI.hostAdvance();
    },
    className: "min-h-[40px] shrink-0 rounded-xl bg-fuchsia-700 px-2 text-[11px] font-black"
  }, opts.advance), opts.selectTime && view && room && isHost && selectTimeButton('max-[480px]:hidden landscape:block'), opts.timer != null && React.createElement("b", {
    "data-rhythm-multi-timer": true,
    className: `shrink-0 rounded-full px-2 py-1 text-sm font-black tabular-nums ${opts.timer <= 5 ? 'bg-rose-600 text-white' : 'bg-slate-800 text-amber-200'}`
  }, "⏱ ", opts.timer), React.createElement(RhythmOrientationButton, null), view && liveBoardButton(), view && optionsButton(), view && inviteButton(), view && chatButton());
  const liveBoardButton = (extra = '') => onChangeMultiLiveBoard && React.createElement("button", {
    "data-rhythm-multi-live-header": true,
    type: "button",
    "aria-label": "演奏中のみんなのスコア",
    "aria-pressed": multiLiveBoard,
    onClick: () => onChangeMultiLiveBoard(!multiLiveBoard),
    className: `flex min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 flex-col items-center justify-center rounded-xl border leading-none ${multiLiveBoard ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'} ${extra}`
  }, React.createElement("span", {
    "aria-hidden": "true",
    "data-rhythm-multi-live-lamp": multiLiveBoard ? 'on' : 'off',
    className: `block h-3 w-3 rounded-full ${multiLiveBoard ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`
  }), React.createElement("b", {
    className: "mt-1 whitespace-nowrap text-[11px] font-black leading-none"
  }, "スコア"));
  const optionsButton = (extra = '') => onOpenOptions && React.createElement("button", {
    "data-rhythm-multi-options-open": true,
    type: "button",
    "aria-label": "オプション",
    onClick: () => {
      setChatOpen(false);
      onOpenOptions();
    },
    className: `min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 whitespace-nowrap rounded-xl border border-white/15 bg-slate-900/80 px-1 text-[11px] font-black leading-none text-slate-200 ${extra}`
  }, "設定");
  const chatButton = (extra = '') => React.createElement("button", {
    "data-rhythm-multi-chat-open": true,
    type: "button",
    "aria-label": chatUnread ? `チャット(未読${chatUnread}件)` : 'チャット',
    onClick: () => setChatOpen(v => !v),
    className: `relative min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 whitespace-nowrap rounded-xl border border-white/15 bg-slate-900/80 px-0.5 text-[10px] font-black leading-none tracking-tighter text-slate-200 max-[380px]:px-0 ${extra}`
  }, "チャット", chatUnread > 0 && React.createElement("b", {
    "data-rhythm-multi-chat-unread": true,
    className: "absolute -right-1.5 -top-1.5 min-w-[20px] rounded-full bg-rose-500 px-1 text-[11px] font-black leading-5 text-white"
  }, chatUnread > 9 ? '9+' : chatUnread));
  const rankingSongId = room && room.phase !== 'select' && room.songId ? room.songId : selSongId || (songs[0] ? songs[0].songId : '');
  const openRanking = () => {
    const song = songById(rankingSongId);
    if (!song || !rankingSupport) return;
    rankingSupport.open(song);
    setChatOpen(false);
    setRankingOpen(true);
  };
  const openRankHub = tab => {
    const song = songById(rankingSongId);
    if (rankingSupport && song) rankingSupport.open(song);
    setRankHubTab(tab === 'buddy' ? 'buddy' : 'national');
    setRankHubOpen(true);
  };
  const rankingButton = (extra = '') => rankingSupport && React.createElement("button", {
    "data-rhythm-multi-ranking": true,
    type: "button",
    "aria-label": "全国ランキング",
    onClick: openRanking,
    className: `flex min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 flex-col items-center justify-center rounded-xl border border-amber-400/50 bg-amber-950/40 px-1 leading-none ${extra}`
  }, React.createElement("span", {
    className: "whitespace-nowrap text-[11px] font-black text-amber-100"
  }, "順位"));
  const rankingWideButton = (extra = '') => rankingSupport && React.createElement("button", {
    "data-rhythm-multi-ranking": true,
    type: "button",
    "aria-label": "全国ランキング",
    onClick: openRanking,
    className: `flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-amber-400/50 bg-amber-950/40 px-1 text-[11px] font-black text-amber-100 landscape:min-h-[34px] ${extra}`
  }, "ランキング");
  const rankingLayer = rankingOpen && rankingSupport && view && React.createElement("div", {
    "data-rhythm-multi-ranking-layer": true,
    className: "absolute inset-0 z-[88000] flex min-h-0 flex-col bg-slate-950"
  }, rankingSupport.render(() => setRankingOpen(false)));
  const chatLatestButton = (extra = '', plain = false) => {
    const last = !plain && chatList.length ? chatList[chatList.length - 1] : null;
    return React.createElement("button", {
      "data-rhythm-multi-chat-open": true,
      type: "button",
      onClick: () => setChatOpen(true),
      "aria-label": chatUnread ? `チャット(未読${chatUnread}件)` : 'チャット',
      className: `relative flex min-h-[42px] w-[30%] max-w-[200px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-slate-900/80 px-2 text-left landscape:w-[22%] landscape:max-w-[160px] ${extra}`
    }, React.createElement("span", {
      className: "min-w-0 flex-1 leading-tight"
    }, last ? React.createElement(React.Fragment, null, React.createElement("small", {
      className: "block truncate text-[10px] font-black text-cyan-200"
    }, last.name), React.createElement("b", {
      "data-rhythm-multi-chat-latest": true,
      className: "block truncate text-[13px] font-black text-white"
    }, last.text)) : React.createElement("b", {
      "data-rhythm-multi-chat-latest": true,
      className: "block whitespace-nowrap text-center text-[13px] font-black text-cyan-100"
    }, "チャット")), chatUnread > 0 && React.createElement("b", {
      "data-rhythm-multi-chat-unread": true,
      className: "absolute -right-1.5 -top-1.5 min-w-[20px] rounded-full bg-rose-500 px-1 text-[11px] font-black leading-5 text-white"
    }, chatUnread > 9 ? '9+' : chatUnread));
  };
  const inviteListBody = React.createElement("div", {
    className: "mt-2 space-y-1"
  }, roster === null && React.createElement("p", {
    className: "text-[11px] font-bold text-slate-400"
  }, "フレンドを読み込んでいます…"), roster !== null && roster.length === 0 && React.createElement("p", {
    className: "text-[11px] font-bold leading-relaxed text-slate-400"
  }, "まだフレンドがいません。プロフィールの「フレンド」から、フレンドコードで申請できます。"), (list => inviteFirstId ? [...list.filter(f => f.otherId === inviteFirstId), ...list.filter(f => f.otherId !== inviteFirstId)] : list)(typeof friendsPresenceSort === 'function' ? friendsPresenceSort(roster || [], presence) : roster || []).map(friend => React.createElement("div", {
    key: friend.otherId,
    "data-rhythm-multi-friend-row": true,
    className: "flex items-center gap-2 rounded-lg bg-slate-950/60 px-2 py-1.5"
  }, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block truncate text-sm font-black"
  }, friend.userName), presence[friend.otherId] && typeof FriendPresenceTag === 'function' ? React.createElement(FriendPresenceTag, {
    info: presence[friend.otherId]
  }) : React.createElement("small", {
    className: "block truncate text-[10px] font-bold text-slate-400"
  }, friendsLastSeenText(friend.lastSeenAt, Date.now()))), React.createElement("button", {
    "data-rhythm-multi-friend-send": true,
    type: "button",
    disabled: !!invitedIds[friend.otherId],
    onClick: () => inviteFriend(friend.otherId),
    className: `${btn} shrink-0 text-xs ${invitedIds[friend.otherId] ? 'bg-slate-700' : 'bg-pink-700'}`
  }, invitedIds[friend.otherId] ? '招待ずみ' : '招待する'))), inviteMessage && React.createElement("p", {
    "data-rhythm-multi-friend-message": true,
    className: "text-[11px] font-black text-rose-300"
  }, inviteMessage), React.createElement("p", {
    className: "text-[10px] font-bold leading-relaxed text-slate-400"
  }, "招待は3分のあいだ届きます。相手がマルチの入口を開くと「参加する」が出ます。"));
  const openInviteSheet = () => {
    setInviteMessage('');
    setChatOpen(false);
    setInviteSheet(true);
    if (friendSelfId) loadRoster(friendSelfId);
  };
  const viewSelfId = view ? view.selfId : '';
  React.useEffect(() => {
    if (!viewSelfId || modeSelect) return;
    const p = rhythmMultiTakePresencePending();
    if (p.call) {
      setCallPreselect(p.call);
      setBuddySheet('pick');
    } else if (p.invite) {
      setInviteFirstId(p.invite);
      openInviteSheet();
    }
  }, [viewSelfId]);
  const buddySheetWasOpen = React.useRef(false);
  React.useEffect(() => {
    if (buddySheet) buddySheetWasOpen.current = true;else if (buddySheetWasOpen.current) {
      buddySheetWasOpen.current = false;
      setCallPreselect('');
    }
  }, [buddySheet]);
  const inviteButton = (extra = '') => friendsOn && view && React.createElement("button", {
    "data-rhythm-multi-invite-open": true,
    type: "button",
    "aria-label": "フレンド一覧から呼ぶ",
    onClick: openInviteSheet,
    className: `min-h-[44px] min-w-[44px] max-[380px]:min-w-[38px] shrink-0 whitespace-nowrap rounded-xl border border-white/15 bg-slate-900/80 px-1 text-[11px] font-black leading-none text-slate-200 ${extra}`
  }, "誘う");
  const inviteSheetLayer = inviteSheet && friendsOn && view && React.createElement("div", {
    className: "absolute inset-0 z-[80500]"
  }, React.createElement("button", {
    type: "button",
    "aria-label": "招待を閉じる",
    className: "absolute inset-0 bg-slate-950/55",
    onClick: () => setInviteSheet(false)
  }), React.createElement("div", {
    "data-rhythm-multi-invite-sheet": true,
    className: "absolute inset-x-0 bottom-0 flex max-h-[80%] flex-col gap-2 overflow-y-auto rounded-t-2xl border-t border-pink-400/40 bg-slate-900 p-3 shadow-2xl landscape:inset-y-0 landscape:left-auto landscape:right-0 landscape:max-h-full landscape:w-[min(420px,55%)] landscape:rounded-none landscape:rounded-l-2xl landscape:border-l landscape:border-t-0",
    style: {
      paddingBottom: 'calc(.75rem + var(--mh-sa-bottom))'
    }
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    "aria-hidden": "true",
    className: "text-xl"
  }, "💌"), React.createElement("b", {
    className: "min-w-0 flex-1 truncate text-base font-black text-pink-100"
  }, "フレンド一覧から呼ぶ"), React.createElement("button", {
    type: "button",
    onClick: () => setInviteSheet(false),
    className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black"
  }, "閉じる")), inviteListBody));
  const askBuddy = view ? (view.myCpus || []).map(c => view.members.find(m => m.id === c.id)).find(m => m && !m.as) : null;
  const askBuddyName = askBuddy ? askBuddy.name || 'マスモン' : '';
  const chatSheet = chatOpen && view && React.createElement("div", _extends({
    "data-rhythm-multi-chat-layer": true
  }, chatVV ? {
    'data-kb': '1',
    ...(chatVV.height < 420 ? {
      'data-kb-small': '1'
    } : {})
  } : {}, {
    className: "absolute inset-0 z-[80000]",
    style: chatVV ? {
      position: 'fixed',
      top: chatVV.top,
      left: chatVV.left,
      width: chatVV.width,
      height: chatVV.height,
      right: 'auto',
      bottom: 'auto'
    } : undefined
  }), React.createElement("button", {
    type: "button",
    "aria-label": "チャットを閉じる",
    className: "absolute inset-0 bg-slate-950/55",
    onClick: () => setChatOpen(false)
  }), React.createElement("div", {
    "data-rhythm-multi-chat-sheet": true,
    style: chatVV ? {
      height: '100%',
      maxHeight: '100%',
      borderRadius: 0
    } : undefined,
    className: "absolute inset-x-0 bottom-0 flex h-[80%] flex-col rounded-t-2xl border-t border-cyan-400/40 bg-slate-900 p-2.5 shadow-2xl landscape:inset-y-0 [[data-mh-view-rotation=true]_&]:inset-y-0 landscape:left-auto [[data-mh-view-rotation=true]_&]:left-auto landscape:right-0 [[data-mh-view-rotation=true]_&]:right-0 landscape:h-full [[data-mh-view-rotation=true]_&]:h-full landscape:w-[50%] [[data-mh-view-rotation=true]_&]:w-[50%] landscape:rounded-none [[data-mh-view-rotation=true]_&]:rounded-none landscape:rounded-l-2xl [[data-mh-view-rotation=true]_&]:rounded-l-2xl landscape:border-l [[data-mh-view-rotation=true]_&]:border-l landscape:border-t-0 [[data-mh-view-rotation=true]_&]:border-t-0 landscape:pt-[calc(.6rem+var(--mh-sa-top))] [[data-mh-view-rotation=true]_&]:pt-[calc(.6rem+var(--mh-sa-top))]",
    style: {
      paddingBottom: 'calc(.6rem + var(--mh-sa-bottom))'
    }
  }, React.createElement(RhythmMultiChatPanel, {
    view: view,
    phase: room ? room.phase : '',
    members: view.members,
    resolveIconUrl: resolveIconUrl,
    onClose: () => setChatOpen(false),
    askName: askBuddyName,
    talkTip: !talkTipSeen && askBuddyName ? askBuddyName : '',
    onTalkTipClose: closeTalkTip
  })));
  const countdownLayer = countdown && React.createElement("div", {
    "data-rhythm-multi-countdown": true,
    className: "absolute inset-0 z-[90000] flex flex-col items-center justify-center bg-slate-950/90"
  }, React.createElement("small", {
    className: "text-[11px] font-black tracking-widest text-slate-400"
  }, "LIVE START"), React.createElement("p", {
    className: "px-4 text-center text-base font-black text-cyan-200"
  }, songById(countdown.info.songId) ? React.createElement(RhythmSongName, {
    song: songById(countdown.info.songId)
  }) : ''), React.createElement("b", {
    className: "text-8xl font-black text-white"
  }, Math.max(1, countdown.left)));
  const members = view ? view.members : [];
  const phase = room ? room.phase : 'matching';
  const participant = !!room && room.participants.includes(view.selfId);
  const team = room && room.round && (phase === 'playing' || phase === 'result') ? rhythmMultiTeamResult(members, room.round, room.participants, phase === 'result') : null;
  const showResult = !!team && participant && view.resultSeen !== room.round && (phase === 'result' || me && me.res && me.res.startId === room.round);
  const joinCueRef = React.useRef({
    code: '',
    seen: new Set()
  });
  const memberIdsKey = view ? view.members.map(m => m.id).join(',') : '';
  React.useEffect(() => {
    if (!view) return;
    if (rhythmMultiJoinCue(joinCueRef.current, view.code, view.members.map(m => m.id), view.selfId)) {
      try {
        RHYTHM_NOTE_SE_RUNTIME.playCue('join');
      } catch (_) {}
    }
  }, [view && view.code, memberIdsKey]);
  const mvpCueRef = React.useRef({
    round: ''
  });
  const mvpCueKey = rhythmMultiMvpCueRound({
    round: mvpCueRef.current.round
  }, room && room.round, showResult, !!(team && team.waiting), team && team.mvpId);
  React.useEffect(() => {
    if (!mvpCueKey || mvpCueRef.current.round === mvpCueKey) return;
    mvpCueRef.current.round = mvpCueKey;
    try {
      RHYTHM_NOTE_SE_RUNTIME.playCue('mvp');
    } catch (_) {}
  }, [mvpCueKey]);
  if (!view && !searching && modeSelect) {
    const ms = modeSelect;
    const tile = 'flex min-h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 leading-none';
    const assistToggles = (cls, withLabel) => React.createElement(ModeSelectAssistToggles, {
      assistant: ms.assistant,
      showArt: ms.showArt,
      showComment: ms.showComment,
      onToggle: ms.onToggleAssistant,
      cls: cls,
      withLabel: withLabel
    });
    return React.createElement("main", {
      "data-rhythm-mode-select": true,
      "data-rhythm-multi-step": "rooms",
      className: `${shell} mhms-stage`,
      style: {
        paddingLeft: 'var(--mh-sa-left, 0px)',
        paddingRight: 'var(--mh-sa-right, 0px)'
      }
    }, React.createElement("style", {
      "data-rhythm-mode-v2-skin": true
    }, RHYTHM_MODE_SELECT_V2_CSS), React.createElement(RhythmModeSelectStage, null), React.createElement("header", {
      className: "relative z-10 flex shrink-0 items-center gap-1.5 border-b border-fuchsia-300/20 bg-slate-950/70 px-2 py-1",
      style: {
        paddingTop: 'calc(0.25rem + var(--mh-sa-top))'
      }
    }, React.createElement("button", {
      "data-rhythm-back": true,
      "data-quick-run-finishing": ms.backgroundRun ? '1' : undefined,
      "data-quick-run-exiting": ms.exiting ? '1' : undefined,
      disabled: !!ms.exiting,
      type: "button",
      "aria-label": ms.exiting ? '周回を終えています' : ms.backgroundRun ? '周回を終えてホームへ戻る' : '戻る',
      onClick: ms.onExit,
      className: `min-h-[44px] min-w-[44px] shrink-0 rounded-xl font-black ${ms.exiting ? 'text-amber-300/60' : ms.backgroundRun ? 'text-amber-200' : 'text-lg text-slate-300'}`
    }, ms.backgroundRun ? React.createElement("span", {
      className: "text-[10px] leading-tight"
    }, "⏹", React.createElement("br", null), "終了") : '←'), React.createElement("div", {
      className: "min-w-0 flex-1 leading-none"
    }, React.createElement("small", {
      className: "block truncate text-[8px] font-black tracking-[0.2em] text-fuchsia-300 max-[359px]:tracking-normal"
    }, "MONBEAT ・ SELECT MODE"), React.createElement("b", {
      className: "mhms-title block truncate text-lg font-black leading-tight tracking-wider"
    }, "モード選び"), (ms.beatPointText || Number.isFinite(ms.beatRankXp)) && React.createElement("div", {
      className: "mt-0.5 flex min-w-0 items-center gap-2"
    }, ms.beatPointText && React.createElement("small", {
      "data-rhythm-beat-point-balance": true,
      className: "block min-w-0 shrink truncate text-[9px] font-black text-violet-200/90"
    }, ms.beatPointText), Number.isFinite(ms.beatRankXp) && React.createElement("div", {
      role: "button",
      tabIndex: 0,
      "data-beat-rank-open": true,
      "aria-label": "ビートランク。詳しく見る",
      className: "min-w-0 flex-1 cursor-pointer active:scale-[.98] [&_[role=progressbar]]:min-w-[12px]",
      onClick: () => {
        Audio_.fgSe.tap();
        setBeatRankOpen(true);
      },
      onKeyDown: e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          Audio_.fgSe.tap();
          setBeatRankOpen(true);
        }
      }
    }, React.createElement(PlayerRankStrip, {
      kind: "beat",
      xp: ms.beatRankXp,
      size: "xs"
    })))), quickRunInfo && React.createElement(RhythmQuickRunPill, {
      info: quickRunInfo,
      onRestart: onRestartQuickRun,
      onResume: onResumeQuickRun,
      widthClass: "max-w-[42%]"
    }), React.createElement(RhythmOrientationButton, null)), beatRankOpen && Number.isFinite(ms.beatRankXp) && React.createElement(PlayerRankDetail, {
      kind: "beat",
      xp: ms.beatRankXp,
      rewardsOf: beatRankRewardItems,
      how: "曲を遊ぶと経験値がたまります。難しい難易度ほど多く、HELL が1番多くたまります。その日初めてクリアした1曲は +30 です。",
      onClose: () => setBeatRankOpen(false)
    }), ms.exiting && React.createElement("div", {
      "data-quick-run-exit-overlay": true,
      className: "absolute inset-0 z-[90000] flex items-center justify-center bg-slate-950/60 px-6 text-center"
    }, React.createElement("b", {
      className: "text-sm font-black text-amber-200"
    }, "周回を終えています…")), React.createElement("div", {
      "data-mode-v2-body": true,
      className: "relative z-[1] flex min-h-0 flex-1 flex-col overflow-y-auto"
    }, React.createElement("div", {
      "data-mode-v2-board": true,
      className: "shrink-0"
    }, friendsOn && friendInvites.length > 0 && React.createElement("section", {
      "data-rhythm-multi-friend-invites": true,
      className: `${card} space-y-2 border-pink-400/60`
    }, React.createElement("h3", {
      className: "text-xs font-black text-pink-200"
    }, "フレンドからの招待"), friendInvites.map(invite => React.createElement("div", {
      key: invite.senderId,
      className: "flex items-center gap-2 rounded-lg bg-slate-950/60 px-2 py-1.5"
    }, React.createElement("span", {
      className: "min-w-0 flex-1 break-words text-[13px] font-black leading-snug"
    }, friendNameOf(invite.senderId), "さんが部屋に誘っています"), React.createElement("button", {
      "data-rhythm-multi-friend-join": true,
      type: "button",
      className: `${btn} shrink-0 bg-pink-700 text-xs`,
      onClick: () => joinFromInvite(invite)
    }, "参加する")))), React.createElement("div", {
      "data-mode-v2-grid": true,
      "data-rhythm-mode-grid": ms.multi ? '1' : undefined,
      className: `grid gap-2 ${ms.multi ? 'grid-cols-2' : 'grid-cols-1'}`
    }, ms.multi && ms.onDungeon && ms.onHub && typeof RhythmBeatHubTile === 'function' ? React.createElement(RhythmBeatHubTile, {
      onHub: ms.onHub
    }) : null, React.createElement("div", {
      "data-mode-v2-solo-stage": true
    }, React.createElement("button", {
      "data-rhythm-mode-solo": true,
      type: "button",
      onClick: ms.onSolo,
      className: "mhms-card mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br from-yellow-200 via-amber-300 to-orange-400 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2",
      style: {
        animationDelay: '.05s'
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "SOLO LIVE"), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-ico relative text-3xl leading-none portrait:text-2xl"
    }, "🎵"), React.createElement("span", {
      "aria-hidden": "true",
      className: "mode-hero-target"
    }, "›"), React.createElement("span", {
      "data-mode-v2-hero-copy": true
    }, React.createElement("b", {
      className: "block font-black leading-tight"
    }, "ソロライブ"), React.createElement("small", {
      className: "block font-black leading-tight"
    }, "ひとりで好きな曲を演奏")), ms.assistant && ms.showArt && ms.assistant.image ? React.createElement("img", {
      "data-mode-v2-hero-stand": true,
      "data-rhythm-mode-assistant-art": true,
      src: ms.assistant.image,
      alt: "",
      draggable: false
    }) : null), ms.multi && beatAssistants.length > 0 && ms.assistant && ms.showArt && React.createElement("div", {
      "data-mode-v2-hero-visitors": true,
      "data-rhythm-beat-art-corner": true
    }, React.createElement("small", {
      className: "whitespace-nowrap text-[10px] font-black text-pink-100"
    }, "練習中"), React.createElement(RhythmBeatVisitorFaces, {
      where: "art",
      assistants: beatAssistants,
      max: 3,
      size: 32,
      onPick: setBeatPick,
      onMore: () => setBeatListOpen(true)
    })), (ms.onToggleAssistant || ms.assistant && ms.showComment) && React.createElement("div", {
      "data-mode-v2-hero-foot": true
    }, ms.assistant && ms.showComment && React.createElement("p", {
      "data-rhythm-mode-assistant-line": true,
      className: "text-white",
      style: {
        ...JA_WRAP_STYLE,
        '--mode-assist-accent': ms.assistant.accent
      }
    }, React.createElement("b", {
      style: {
        color: ms.assistant.accent
      }
    }, ms.assistant.name), jaWrap(ms.assistant.text)), assistToggles('justify-end', false))), ms.multi && React.createElement("section", {
      "data-mode-v2-group": "multi",
      "aria-label": "みんなで遊ぶ"
    }, React.createElement("h2", null, "みんなで遊ぶ"), ms.multi && React.createElement("button", {
      "data-rhythm-multi-free": true,
      type: "button",
      onClick: () => {
        setMessage('');
        setFreeList(false);
        setFreeOpen(true);
      },
      className: "mhms-card free mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 max-[359px]:gap-0.5 bg-gradient-to-br from-pink-300 via-fuchsia-400 to-violet-500 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2",
      style: {
        animationDelay: '.12s'
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "FREE MATCH"), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-ico relative text-3xl leading-none portrait:text-2xl"
    }, "🎮"), React.createElement("span", {
      className: "relative min-w-0"
    }, React.createElement("b", {
      className: "block text-[18px] font-black italic leading-tight"
    }, "フリーマッチ"), React.createElement("small", {
      className: "block text-[10px] font-black leading-tight text-slate-900/80"
    }, "だれとでも最大", RHYTHM_MULTI_ROOM_MAX, "人で協力"), React.createElement(RhythmMultiLobbyCount, null)), React.createElement(RhythmFreeCardPeople, {
      assistants: ms.assistant && ms.showArt ? [] : beatAssistants,
      friends: beatFriends,
      max: 3,
      onPick: setBeatPick,
      onMore: () => setBeatListOpen(true),
      resolveIconUrl: resolveIconUrl
    })), ms.multi && React.createElement("button", {
      "data-rhythm-mode-private": true,
      "data-rhythm-mode-private-open": true,
      type: "button",
      onClick: () => {
        setMessage('');
        setPrivateOpen(true);
      },
      className: "mhms-card private mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br from-sky-200 via-sky-400 to-blue-500 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2",
      style: {
        animationDelay: '.2s'
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "PRIVATE"), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-ico relative text-3xl leading-none portrait:text-2xl"
    }, "🔑"), React.createElement("span", {
      className: "relative min-w-0"
    }, React.createElement("b", {
      className: "block text-[18px] font-black italic leading-tight"
    }, "プライベート"), React.createElement("small", {
      className: "block text-[10px] font-black leading-tight text-slate-900/80"
    }, "合言葉でフレンドと遊ぶ")))), ms.multi && React.createElement("section", {
      "data-mode-v2-group": "solo-side",
      "aria-label": "挑戦と順位"
    }, React.createElement("h2", null, "挑戦と順位"), ms.multi && ms.onDungeon && ms.onHub && typeof RhythmBeatHubTile === 'function' ? typeof RhythmDungeonModeTiles === 'function' ? React.createElement(RhythmDungeonModeTiles, {
      one: true,
      onDungeon: ms.onDungeon,
      onEndless: ms.onEndless
    }) : null : ms.multi && ms.onDungeon && typeof RhythmDungeonModeTiles === 'function' && React.createElement(RhythmDungeonModeTiles, {
      one: true,
      onDungeon: ms.onDungeon,
      onEndless: ms.onEndless
    }), ms.multi && React.createElement("button", {
      "data-rhythm-mode-ranking": true,
      type: "button",
      onClick: () => openRankHub('national'),
      className: "mhms-card rank mhms-in flex min-h-[58px] min-w-0 flex-col items-start justify-center gap-1 bg-gradient-to-br from-lime-200 via-emerald-300 to-teal-500 px-3 text-left text-slate-950 active:scale-[.97] landscape:min-h-[76px] landscape:flex-row landscape:items-center landscape:gap-2",
      style: {
        animationDelay: '.24s'
      }
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-mark"
    }, "RANKING"), React.createElement("span", {
      "aria-hidden": "true",
      className: "mhms-ico relative text-3xl leading-none portrait:text-2xl"
    }, "🏆"), React.createElement("span", {
      className: "relative min-w-0"
    }, React.createElement("b", {
      className: "block text-[18px] font-black italic leading-tight"
    }, "ランキング"), React.createElement("small", {
      className: "block text-[10px] font-black leading-tight text-slate-900/80"
    }, "全国とマスモンの順位"))))), message && !privateOpen && React.createElement("p", {
      "data-rhythm-multi-message": true,
      className: "text-[12px] font-black text-rose-300"
    }, message), ms.multi && !buddyIntroSeen && masuMons.length > 0 && React.createElement("section", {
      "data-rhythm-buddy-intro": true,
      className: "mhms-in flex items-center gap-2 rounded-2xl border border-lime-300/60 bg-lime-950/80 p-2.5"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-2xl leading-none"
    }, "🎵"), React.createElement("p", {
      className: "min-w-0 flex-1 text-[11px] font-black leading-snug text-lime-100",
      style: JA_WRAP_STYLE
    }, jaWrap('マスモンを、マルチの部屋に呼べるようになりました。部屋の中の「マスモンを呼ぶ」から呼べて、一緒に遊ぶほどビートLvが上がります')), React.createElement("button", {
      type: "button",
      onClick: () => closeBuddyIntro(true),
      className: "min-h-[44px] shrink-0 rounded-xl bg-lime-400 px-2.5 text-xs font-black text-slate-950"
    }, "育ち具合を見る"), React.createElement("button", {
      type: "button",
      onClick: () => closeBuddyIntro(false),
      className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-2.5 text-[11px] font-black"
    }, "閉じる")), ms.multi && buddyIntroSeen && !rankIntroSeen && React.createElement("section", {
      "data-rhythm-buddy-rank-intro": true,
      className: "mhms-in flex items-center gap-2 rounded-2xl border border-lime-300/60 bg-lime-950/80 p-2.5"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-2xl leading-none"
    }, "🏆"), React.createElement("p", {
      className: "min-w-0 flex-1 text-[11px] font-black leading-snug text-lime-100"
    }, "「ランキング」に「マスモンランキング」ができました。育てたマスモンのビートLvと最高スコアの順位が見られます"), React.createElement("button", {
      type: "button",
      onClick: () => closeRankIntro(true),
      className: "min-h-[44px] shrink-0 rounded-xl bg-lime-400 px-2.5 text-xs font-black text-slate-950"
    }, "見てみる"), React.createElement("button", {
      type: "button",
      onClick: () => closeRankIntro(false),
      className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-2.5 text-[11px] font-black"
    }, "閉じる")), ms.multi && React.createElement("div", {
      "data-rhythm-mode-session": true,
      className: "mhms-in -my-1 flex items-center justify-center gap-x-2 whitespace-nowrap px-1 text-[10px] leading-none"
    }, React.createElement("b", {
      className: "font-black text-lime-200"
    }, "🎶 マスモンのセッション"), React.createElement(RhythmBuddyAllowance, {
      freeLeft: rhythmBuddyFreeLeft(buddyStoreState, buddyDayKey),
      tickets: buddyTickets,
      compact: true,
      className: "text-slate-200"
    })), React.createElement("div", {
      "data-mode-v2-dock": true,
      "aria-label": "メニュー",
      className: `mhms-in grid gap-2 ${ms.multi ? 'grid-cols-5 gap-1.5' : 'grid-cols-3'}`,
      style: {
        animationDelay: '.28s'
      }
    }, React.createElement("button", {
      "data-rhythm-demo-monsters": true,
      type: "button",
      "aria-label": `マスモン設定(${ms.monsterCount}/${ms.monsterMax}体)`,
      onClick: ms.onMonsters,
      className: `${tile} mhms-glass min-w-0 text-fuchsia-100`
    }, React.createElement("span", {
      "data-rhythm-demo-monsters-faces": true,
      "aria-hidden": "true",
      className: "flex h-6 items-center"
    }, ms.monsterFaces.length ? ms.monsterFaces.map((face, i) => React.createElement("span", {
      key: face.id,
      className: "h-6 w-6 shrink-0 overflow-hidden rounded-full border border-fuchsia-200/70 bg-slate-950",
      style: i ? {
        marginLeft: '-7px'
      } : undefined
    }, face.src && React.createElement("img", {
      src: face.src,
      alt: "",
      draggable: false,
      className: "h-full w-full object-cover"
    }))) : React.createElement("span", {
      className: "text-lg leading-none"
    }, "👾")), React.createElement("span", {
      className: "whitespace-nowrap text-[10px] font-black"
    }, "マスモン ", ms.monsterCount, "/", ms.monsterMax)), React.createElement("button", {
      "data-rhythm-demo-help": true,
      type: "button",
      onClick: ms.onHelp,
      className: `${tile} mhms-glass min-w-0 text-amber-100`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-lg leading-none"
    }, "📖"), React.createElement("span", {
      className: "text-[11px] font-black"
    }, "遊びかた")), ms.multi && React.createElement("button", {
      "data-rhythm-mode-record": true,
      type: "button",
      onClick: () => setRecordOpen(true),
      className: `${tile} mhms-glass min-w-0 text-emerald-100`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-lg leading-none"
    }, "📜"), React.createElement("span", {
      className: "text-[11px] font-black"
    }, "記録")), ms.multi && onOpenMasuBeat && React.createElement("button", {
      "data-rhythm-mode-buddy": true,
      type: "button",
      onClick: onOpenMasuBeat,
      className: `${tile} mhms-glass min-w-0 text-lime-100`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-lg leading-none"
    }, "📈"), React.createElement("span", {
      className: "text-[11px] font-black"
    }, "ビートLv")), React.createElement("button", {
      "data-rhythm-mode-options": true,
      type: "button",
      onClick: ms.onOptions,
      className: `${tile} mhms-glass min-w-0 text-cyan-100`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-lg leading-none"
    }, "⚙️"), React.createElement("span", {
      className: "whitespace-nowrap text-[11px] font-black"
    }, "オプション"))))), React.createElement("div", {
      "aria-hidden": "true",
      className: "shrink-0",
      style: {
        height: 'var(--mh-sa-bottom)'
      }
    }), recordOpen && React.createElement(RhythmMultiRecordSheet, {
      songName: id => {
        const song = songById(id);
        return song ? rhythmSongFullName(song) : '(曲)';
      },
      onClose: () => setRecordOpen(false)
    }), buddySheetLayer, buddyRefundNote && React.createElement("div", {
      "data-rhythm-buddy-refund": true,
      role: "status",
      className: "pointer-events-none absolute inset-x-3 top-3 z-[86000] mx-auto max-w-sm rounded-xl border border-lime-300/60 bg-slate-950/90 px-3 py-2 text-center text-xs font-black leading-snug text-lime-100 shadow-lg",
      style: {
        marginTop: 'var(--mh-sa-top)'
      }
    }, buddyRefundNote), React.createElement(RhythmBeatPresenceList, {
      open: beatListOpen,
      assistants: beatAssistants,
      friends: beatFriends,
      resolveIconUrl: resolveIconUrl,
      onClose: () => setBeatListOpen(false),
      onPick: p => {
        setBeatListOpen(false);
        setBeatPick(p);
      }
    }), React.createElement(RhythmBeatPresenceSheet, {
      pick: beatPick,
      friend: beatPickFriend,
      onClose: () => setBeatPick(null),
      onCallAssistant: beatCallAssistant,
      onJoinRoom: beatJoinRoom,
      onInvite: beatInviteFriend,
      resolveIconUrl: resolveIconUrl
    }), freeOpen && React.createElement("div", {
      className: "absolute inset-0 z-[85000]"
    }, React.createElement("button", {
      type: "button",
      "aria-label": "閉じる",
      className: "absolute inset-0 bg-slate-950/70",
      onClick: () => {
        setFreeOpen(false);
        setFreeList(false);
      }
    }), React.createElement("div", {
      "data-rhythm-mode-free-sheet": true,
      className: "absolute inset-x-0 bottom-0 flex max-h-[90%] flex-col gap-3 overflow-y-auto rounded-t-3xl border-t border-fuchsia-300/40 bg-slate-900 p-4 shadow-2xl landscape:inset-y-auto landscape:bottom-auto landscape:left-auto landscape:top-3 landscape:right-[calc(.75rem+var(--mh-sa-right))] landscape:max-h-[calc(100%-1.5rem)] landscape:w-[min(420px,60%)] landscape:rounded-3xl landscape:border",
      style: {
        paddingBottom: 'calc(1rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("style", {
      "data-monbeat-lobby-look": true
    }, RHYTHM_MULTI_FREE_LOBBY_LOOK), React.createElement("div", {
      "data-monbeat-lobby-head": true,
      className: "flex items-center gap-2"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-2xl leading-none"
    }, "🎮"), React.createElement("div", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("b", {
      className: "block text-base font-black text-fuchsia-100"
    }, "フリーマッチ"), React.createElement("small", {
      className: "block text-[11px] font-bold text-slate-400"
    }, "だれとでも最大", RHYTHM_MULTI_ROOM_MAX, "人で協力")), React.createElement("button", {
      type: "button",
      onClick: () => {
        setFreeOpen(false);
        setFreeList(false);
      },
      className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black"
    }, "閉じる")), rejoinButton, !freeList && (() => {
      const list = beatFriendsOf(Array.isArray(freeRooms) ? freeRooms : []).filter(f => f.kind === 'room' || f.kind === 'here');
      if (!list.length) return null;
      return React.createElement("section", {
        "data-rhythm-free-friends": true,
        className: "rounded-2xl border-2 border-emerald-400/80 bg-emerald-950/60 px-3 py-2"
      }, React.createElement("b", {
        className: "block text-[11px] font-black text-emerald-300"
      }, "🤝 フレンドがいます"), list.map(f => React.createElement("div", {
        key: f.otherId,
        "data-rhythm-free-friend": f.otherId,
        "data-rhythm-free-friend-kind": f.kind,
        className: "mt-1.5 flex items-center gap-2"
      }, React.createElement("span", {
        className: "block h-[34px] w-[34px] shrink-0 overflow-hidden rounded-full border-2 bg-slate-950",
        style: {
          borderColor: f.kind === 'room' ? '#34d399' : '#38bdf8'
        }
      }, f.icon && typeof resolveIconUrl === 'function' ? React.createElement("img", {
        src: resolveIconUrl(f.icon),
        alt: "",
        draggable: false,
        className: "h-full w-full object-cover"
      }) : React.createElement("span", {
        className: "grid h-full w-full place-items-center",
        "aria-hidden": "true"
      }, "🙂")), React.createElement("span", {
        className: "min-w-0 flex-1 leading-tight"
      }, React.createElement("b", {
        className: "block truncate text-[13px] font-black text-white"
      }, f.kind === 'room' ? `${f.userName} さんの部屋` : `${f.userName} さん`), React.createElement("small", {
        className: "block truncate text-[10px] font-bold text-slate-300"
      }, f.kind === 'room' ? `${f.room.n}/${RHYTHM_MULTI_ROOM_MAX}人${f.room.ph === 'select' ? '・曲選び中' : '・待合い'}` : 'モンヒロビートにいる・部屋はまだ')), f.kind === 'room' ? React.createElement("button", {
        type: "button",
        "data-rhythm-free-friend-join": f.room.code,
        onClick: () => joinFreeRoom(f.room.code),
        className: "min-h-[40px] shrink-0 rounded-xl bg-emerald-500 px-4 text-[13px] font-black text-white"
      }, "入る") : React.createElement("button", {
        type: "button",
        "data-rhythm-free-friend-invite": f.otherId,
        onClick: () => beatInviteFriend(f.otherId),
        className: "min-h-[40px] shrink-0 whitespace-nowrap rounded-xl bg-sky-600 px-3 text-[13px] font-black text-white"
      }, "作って誘う"))));
    })(), !freeList && React.createElement(RhythmWatchRoomList, {
      songs: songs,
      resolveIconUrl: resolveIconUrl,
      friendIds: new Set((roster || []).map(f => f.otherId)),
      onWatch: code => {
        setMessage('');
        setFreeOpen(false);
        setFreeList(false);
        RHYTHM_WATCH.start(code, {
          joinable: true,
          name: profile.name
        });
      }
    }), freeList ? React.createElement(RhythmMultiRoomList, {
      onJoin: joinFreeRoom,
      onWatch: code => {
        setMessage('');
        RHYTHM_WATCH.start(code, {
          joinable: true,
          name: profile.name
        });
      },
      onCreate: createFree,
      onBack: () => setFreeList(false),
      resolveIconUrl: resolveIconUrl
    }) : React.createElement("div", {
      "data-monbeat-lobby-actions": true,
      className: "flex flex-col gap-2"
    }, React.createElement("button", {
      type: "button",
      "data-rhythm-multi-free-create": true,
      "data-rhythm-multi-free-create-hot": freeRoomCount === 0 ? '1' : undefined,
      onClick: createFree,
      className: `flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-gradient-to-b from-fuchsia-500 to-violet-700 px-4 text-left active:scale-[.98] ${freeRoomCount === 0 ? 'ring-4 ring-amber-300 shadow-[0_0_18px_rgba(252,211,77,.6)]' : ''}`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-2xl"
    }, "🏠"), React.createElement("span", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("b", {
      className: "block text-base font-black"
    }, "部屋を作る"), React.createElement("small", {
      className: "block text-[11px] font-bold opacity-90",
      style: JA_WRAP_STYLE
    }, jaWrap('自分の部屋を作って、人が来るのを待つ')))), React.createElement("button", {
      type: "button",
      "data-rhythm-multi-free-list-open": true,
      onClick: () => setFreeList(true),
      className: "flex min-h-[60px] w-full items-center gap-3 rounded-2xl bg-gradient-to-b from-sky-500 to-blue-700 px-4 text-left active:scale-[.98]"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-2xl"
    }, "🚪"), React.createElement("span", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("b", {
      className: "block text-base font-black"
    }, "部屋に入る"), React.createElement("small", {
      className: "block text-[11px] font-bold opacity-90",
      style: JA_WRAP_STYLE
    }, jaWrap('いま開いている部屋の一覧から選ぶ')), React.createElement("small", {
      "data-rhythm-multi-free-room-count": freeRoomCount == null ? '' : String(freeRoomCount),
      className: "mt-1 flex items-center gap-1.5 text-[12px] font-black"
    }, freeRoomCount == null ? React.createElement("span", {
      className: "text-sky-100/80"
    }, "部屋を探しています…") : freeRoomCount === 0 ? React.createElement("span", {
      className: "text-amber-200"
    }, "いま部屋はありません → 部屋を作ろう") : React.createElement(React.Fragment, null, React.createElement("span", {
      className: "flex"
    }, freeRooms.slice(0, 3).map((r, n) => React.createElement("span", {
      key: r.code,
      className: "h-6 w-6 shrink-0 overflow-hidden rounded-full border border-white/70 bg-slate-900",
      style: n ? {
        marginLeft: '-6px'
      } : undefined
    }, React.createElement(RhythmMultiAvatar, {
      m: {
        icon: r.hi
      },
      resolveIconUrl: resolveIconUrl,
      sizeClass: "h-6 w-6",
      small: true
    })))), React.createElement("span", {
      className: "text-lime-200"
    }, "🟢 ", freeRoomCount, "部屋 待っています"))))), React.createElement("button", {
      type: "button",
      "data-rhythm-multi-free-auto": true,
      onClick: () => {
        setFreeOpen(false);
        searchRoom('free');
      },
      className: "flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-slate-700 px-4 text-left active:scale-[.98]"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-xl"
    }, "⚡"), React.createElement("span", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("b", {
      className: "block text-[15px] font-black"
    }, "おまかせで入る"), React.createElement("small", {
      className: "block text-[11px] font-bold opacity-90",
      style: JA_WRAP_STYLE
    }, jaWrap('空いている部屋に自動で入る'))))), message && React.createElement("p", {
      "data-rhythm-multi-message": true,
      className: "text-[12px] font-black text-rose-300"
    }, message))), privateOpen && React.createElement("div", {
      className: "absolute inset-0 z-[85000]"
    }, React.createElement("button", {
      type: "button",
      "aria-label": "閉じる",
      className: "absolute inset-0 bg-slate-950/70",
      onClick: () => setPrivateOpen(false)
    }), React.createElement("div", {
      "data-rhythm-mode-private-sheet": true,
      className: "absolute inset-x-0 bottom-0 flex max-h-[90%] flex-col gap-3 overflow-y-auto rounded-t-3xl border-t border-sky-300/40 bg-slate-900 p-4 shadow-2xl landscape:inset-y-auto landscape:bottom-auto landscape:left-auto landscape:top-3 landscape:right-[calc(.75rem+var(--mh-sa-right))] landscape:max-h-[calc(100%-1.5rem)] landscape:w-[min(440px,62%)] landscape:rounded-3xl landscape:border",
      style: {
        paddingBottom: 'calc(1rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: "text-2xl leading-none"
    }, "🔑"), React.createElement("div", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("b", {
      className: "block text-base font-black text-sky-100"
    }, "プライベートルーム"), React.createElement("small", {
      className: "block text-[11px] font-bold text-slate-400"
    }, "合言葉で、フレンドだけと遊べます")), React.createElement("button", {
      type: "button",
      onClick: () => setPrivateOpen(false),
      className: "min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-slate-800 px-3 text-[12px] font-black"
    }, "閉じる")), React.createElement("section", {
      className: "space-y-1.5 rounded-2xl border border-sky-300/25 bg-slate-950/50 p-3"
    }, React.createElement("b", {
      className: "block text-[13px] font-black text-white"
    }, "部屋を作る"), React.createElement("p", {
      className: "text-[11px] font-bold leading-snug text-slate-300",
      style: JA_WRAP_STYLE
    }, jaWrap('合言葉(ルームコード)ができます。フレンドに伝えて入ってもらいましょう')), React.createElement("button", {
      "data-rhythm-multi-create": true,
      type: "button",
      onClick: createPrivate,
      className: "min-h-[48px] w-full rounded-xl bg-gradient-to-b from-sky-400 to-blue-600 text-sm font-black shadow-[inset_0_1px_0_rgba(255,255,255,.35)] active:scale-[.98]"
    }, "＋ 部屋を作る")), React.createElement("section", {
      className: "space-y-1.5 rounded-2xl border border-violet-300/25 bg-slate-950/50 p-3"
    }, React.createElement("b", {
      className: "block text-[13px] font-black text-white"
    }, "合言葉で入る"), React.createElement("input", {
      id: "rhythm-multi-code",
      "data-rhythm-multi-code-input": true,
      "aria-label": "ルームコード",
      value: codeInput,
      maxLength: 8,
      autoCapitalize: "characters",
      autoComplete: "off",
      spellCheck: false,
      onChange: e => setCodeInput(e.target.value.toUpperCase()),
      className: "min-h-[52px] w-full rounded-xl border border-violet-300/30 bg-slate-950/80 px-2 text-center text-xl font-black tracking-[0.35em] text-white",
      placeholder: "ABCD"
    }), React.createElement("button", {
      "data-rhythm-multi-join": true,
      type: "button",
      onClick: joinPrivate,
      className: "min-h-[48px] w-full rounded-xl bg-gradient-to-b from-violet-500 to-purple-700 text-sm font-black shadow-[inset_0_1px_0_rgba(255,255,255,.35)] active:scale-[.98]"
    }, "入室する")), message && React.createElement("p", {
      "data-rhythm-multi-message": true,
      className: "text-[12px] font-black text-rose-300"
    }, message))), rankHubOpen && React.createElement("div", {
      "data-rhythm-mode-ranking-layer": true,
      className: "absolute inset-0 z-[88000] flex min-h-0 flex-col bg-slate-950"
    }, React.createElement("div", {
      className: "flex min-h-0 flex-1 flex-col"
    }, rankHubTab === 'national' ? rankingSupport ? rankingSupport.render(() => setRankHubOpen(false)) : null : rankHubTab === 'beatRank' ? React.createElement("div", {
      "data-rhythm-beat-rank-ranking": true,
      className: "flex min-h-0 flex-1 flex-col",
      style: {
        paddingTop: 'var(--mh-sa-top)'
      }
    }, React.createElement("div", {
      className: "flex shrink-0 items-center gap-2 px-3 pt-2"
    }, React.createElement("button", {
      type: "button",
      "aria-label": "戻る",
      onClick: () => setRankHubOpen(false),
      className: "min-h-[44px] min-w-[44px] shrink-0 rounded-xl text-lg font-black text-slate-300"
    }, "←"), React.createElement("div", {
      className: "min-w-0 flex-1 leading-tight"
    }, React.createElement("b", {
      className: "block truncate text-base font-black text-white"
    }, "ビートランク"), React.createElement("small", {
      className: "block text-[10px] font-bold text-slate-400",
      style: JA_WRAP_STYLE
    }, jaWrap('モンヒロビートを遊ぶほど上がる、あなた自身のランクの順位です')))), React.createElement("div", {
      className: "min-h-0 flex-1 overflow-y-auto"
    }, React.createElement(PlayerRankBoard, {
      kind: "beat",
      fetchTop: sbFetchBeatRanks,
      fetchMine: async () => sbFetchBeatRankMine(await ensureBreederId()),
      renderIcon: rankingSupport && rankingSupport.breederIcon,
      selfXp: Number(ms.beatRankXp) || 0
    }))) : React.createElement(RhythmBuddyRankingBoard, {
      renderBreederIcon: rankingSupport && rankingSupport.breederIcon,
      selfName: myProfile().name,
      onClose: () => setRankHubOpen(false),
      friendIds: friendsOn ? (roster || []).map(f => f.otherId) : null
    })), React.createElement("div", {
      "data-rhythm-mode-ranking-tabs": true,
      className: "flex shrink-0 gap-2 border-t border-white/10 bg-slate-900 px-3 pt-2",
      style: {
        paddingBottom: 'calc(0.5rem + var(--mh-sa-bottom))'
      }
    }, [['national', ['全国', 'ランキング']], ['buddy', ['マスモン', 'ランキング']], ['beatRank', ['ビート', 'ランク']]].map(([id, words]) => React.createElement("button", {
      key: id,
      type: "button",
      "data-rhythm-mode-ranking-tab": id,
      "aria-pressed": rankHubTab === id,
      "aria-label": words.join(''),
      onClick: () => setRankHubTab(id),
      className: `flex h-[48px] min-w-0 flex-1 flex-col items-center justify-center rounded-xl border px-1 text-[11px] font-black leading-[1.25] min-[360px]:text-[13px] ${rankHubTab === id ? 'border-amber-200 bg-slate-800 text-amber-100 shadow-[inset_0_0_0_1px_#fde047]' : 'border-white/10 bg-slate-800/70 text-slate-300'}`
    }, words.map(w => React.createElement("span", {
      key: w,
      className: "block max-w-full whitespace-nowrap"
    }, w)))))));
  }
  if (!view && !searching) return React.createElement("main", {
    "data-rhythm-multi": true,
    "data-rhythm-multi-step": "leaving",
    className: shell
  });
  if (!view || view.full || phase === 'matching' && !countdown) {
    const publicRoom = !!view && view.mode !== 'private';
    return React.createElement("main", {
      "data-rhythm-multi": true,
      "data-rhythm-multi-step": "matching",
      className: shell
    }, header('マッチング', leaveRoom, {
      buddy: true,
      noCode: true
    }), view && view.full ? React.createElement("div", {
      className: "min-h-0 flex-1 overflow-y-auto p-3"
    }, React.createElement("section", {
      "data-rhythm-multi-full": true,
      className: card
    }, React.createElement("p", {
      className: "text-sm font-black text-rose-300"
    }, "このルームは満員です(最大", RHYTHM_MULTI_ROOM_MAX, "人)"), React.createElement("button", {
      type: "button",
      className: "mhg-plate thin wide mt-2",
      onClick: leaveRoom
    }, "モード選びへ戻る"))) : React.createElement(React.Fragment, null, React.createElement(RhythmMultiMemberCards, {
      onOpen: openBuddyInfo,
      bubbleOf: cardBubbleOf,
      members: members,
      hostId: view ? view.hostId : '',
      selfId: view ? view.selfId : '',
      resolveIconUrl: resolveIconUrl,
      size: "tall",
      badgeOf: m => ({
        text: view && m.id === view.hostId ? 'ホスト' : '入室',
        cls: view && m.id === view.hostId ? 'bg-amber-400 text-slate-950' : 'bg-cyan-500 text-slate-950',
        sub: `Lv.${m.level}`
      })
    }), React.createElement("div", {
      "data-rhythm-multi-wait-panel": true,
      className: "max-h-[70%] min-h-0 shrink overflow-y-auto border-t border-white/10 bg-slate-950/90 p-2 landscape:mt-auto landscape:grid landscape:max-h-[58%] landscape:grid-cols-2 landscape:gap-2 landscape:[@media(min-height:600px)]:mt-0 landscape:[@media(min-height:600px)]:max-h-none",
      style: {
        paddingBottom: 'calc(.5rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("section", {
      "data-rhythm-multi-matching": true,
      className: view ? 'rounded-2xl border border-white/15 bg-slate-900/85 p-2' : 'px-1 py-2'
    }, React.createElement("p", {
      "data-rhythm-multi-matching-title": true,
      className: `text-sm font-black ${view && members.length >= 2 ? 'text-lime-200' : 'animate-pulse text-amber-200'}`
    }, !view ? `${RHYTHM_MULTI_MODE_LABELS[searching]}ルームを探しています…` : members.length < 2 ? 'メンバーを待っています…' : isHost ? view.mode === 'private' ? '「メンバー確定」で始められます' : '「このメンバーで始める」で始められます' : 'メンバーがそろいました'), React.createElement("p", {
      className: "mt-0.5 text-[10px] font-bold leading-snug text-slate-400"
    }, !view ? '' : publicRoom ? `${RHYTHM_MULTI_ROOM_MAX}人そろうか、2人以上でしばらく待つとメンバーが確定します` : isHost ? '2人以上そろったら「メンバー確定」を押してください' : 'ホストがメンバーを確定するのを待っています'), React.createElement(RhythmMultiAloneHint, {
      alone: !!view && publicRoom && members.length <= 1,
      onLeave: leaveRoom
    }), view && React.createElement("div", {
      className: "mt-1 flex items-center gap-2"
    }, React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("small", {
      className: "block text-[9px] font-black text-slate-400"
    }, "ルームコード"), React.createElement("b", {
      "data-rhythm-multi-room-code": true,
      className: "block text-2xl font-black leading-none tracking-[0.3em] text-cyan-200"
    }, view.code), view.status !== 'open' && React.createElement("small", {
      className: "block text-[9px] font-black text-amber-300"
    }, view.status === 'connecting' ? 'ルームへつないでいます…' : 'つなぎ直しています…')), React.createElement("button", {
      "data-rhythm-multi-share": true,
      type: "button",
      className: "mhg-plate thin shrink-0",
      onClick: shareCode
    }, copied ? 'コピーした!' : 'コードを送る')), view && React.createElement("button", {
      "data-rhythm-multi-watch-allow": true,
      type: "button",
      "aria-pressed": watchAllowUi,
      onClick: toggleWatchAllow,
      className: "mhg-tag lamp mt-1.5 w-full"
    }, React.createElement("span", {
      className: "mhg-lamp-dot",
      "aria-hidden": "true"
    }), React.createElement("span", {
      className: "mhg-tag-text"
    }, React.createElement("b", null, "観戦を許す"), React.createElement("small", null, "演奏中、ほかの人が見られます"))), view && room && React.createElement("div", {
      "data-rhythm-multi-select-time-row": true,
      className: "mt-1.5 flex flex-wrap items-center gap-1.5"
    }, React.createElement("small", {
      className: "shrink-0 text-[10px] font-black text-slate-400"
    }, "選曲の制限時間"), isHost ? React.createElement("div", {
      className: "mhg-seg",
      role: "group"
    }, RHYTHM_MULTI_SELECT_SEC_OPTIONS.map(sec => React.createElement("button", {
      key: sec,
      type: "button",
      "data-rhythm-multi-select-sec": sec,
      "aria-pressed": rhythmMultiNormalizeSelectSec(room.selectSec) === sec,
      onClick: () => RHYTHM_MULTI.setSelectSeconds(sec),
      className: "min-w-[52px] max-[359px]:min-w-[44px] max-[359px]:px-1.5"
    }, rhythmMultiSelectSecLabel(sec)))) : React.createElement("b", {
      "data-rhythm-multi-select-sec-view": true,
      className: "text-[11px] font-black text-amber-200"
    }, rhythmMultiSelectSecLabel(rhythmMultiNormalizeSelectSec(room.selectSec)), React.createElement("small", {
      className: "ml-1 text-[10px] font-bold text-slate-400"
    }, "(ホストが決めます)")))), React.createElement("div", {
      className: "mt-2 space-y-2 landscape:mt-0"
    }, view && isHost && view.mode !== 'private' && React.createElement("button", {
      "data-rhythm-multi-confirm": true,
      type: "button",
      disabled: members.length < 2,
      onClick: () => RHYTHM_MULTI.confirmMembers(),
      className: "mhg-plate wide"
    }, "このメンバーで始める"), view && isHost && view.mode === 'private' && me && React.createElement("div", {
      className: "space-y-1.5"
    }, React.createElement("button", {
      "data-rhythm-multi-confirm": true,
      type: "button",
      disabled: members.length < 2,
      onClick: () => RHYTHM_MULTI.confirmMembers(),
      className: "mhg-plate wide"
    }, "メンバー確定"), React.createElement("button", {
      "data-rhythm-multi-open": true,
      type: "button",
      "aria-pressed": !!me.open,
      onClick: () => RHYTHM_MULTI.setOpen(!me.open),
      className: "mhg-tag lamp w-full"
    }, React.createElement("span", {
      className: "mhg-lamp-dot",
      "aria-hidden": "true"
    }), React.createElement("span", {
      className: "mhg-tag-text"
    }, React.createElement("b", null, me.open ? 'ルーム解放中' : 'ルーム解放'), React.createElement("small", null, "知らない人も入れます")))), friendsOn && view && React.createElement("section", {
      "data-rhythm-multi-friend-invite": true,
      className: `${card} landscape:hidden`
    }, React.createElement("button", {
      "data-rhythm-multi-friend-invite-toggle": true,
      type: "button",
      className: "mhg-plate thin wide",
      onClick: openInvitePanel
    }, invitePanel ? 'フレンド一覧を閉じる' : 'フレンド一覧から呼ぶ'), invitePanel && inviteListBody), buddyBumped && React.createElement("p", {
      "data-rhythm-buddy-bumped": true,
      className: "text-[11px] font-black leading-snug text-amber-200"
    }, "人が入ってきたので、呼んだマスモンは席をゆずって帰りました(使った回数・券は戻りました)"), React.createElement("div", {
      className: "landscape:hidden"
    }, buddyCallButton()), React.createElement("div", {
      "data-rhythm-multi-exit-row": true,
      className: `sticky bottom-0 z-10 -mb-2 grid grid-cols-2 gap-2 border-t border-white/10 bg-slate-950 pb-2 pt-2 shadow-[0_-10px_14px_rgba(2,6,23,.92)] ${view && !publicRoom && !view.full && onStepAway ? 'landscape:grid-cols-[1.5fr_1fr_1fr]' : ''}`
    }, view && rankingWideButton('w-full'), view && !publicRoom && !view.full && onStepAway && React.createElement("button", {
      "data-rhythm-multi-step-away": true,
      type: "button",
      className: "mhg-plate thin wide order-first col-span-2 landscape:col-span-1 landscape:!text-[11px] landscape:!leading-tight",
      style: JA_WRAP_STYLE,
      onClick: onStepAway
    }, React.createElement("span", {
      className: "block text-center"
    }, React.createElement("span", {
      className: "inline-block"
    }, "部屋はそのままで、"), React.createElement("wbr", null), React.createElement("span", {
      className: "inline-block"
    }, "ほかの画面へ"))), React.createElement("button", {
      "data-rhythm-multi-leave": true,
      type: "button",
      className: `mhg-plate thin wide ${!view || !rankingSupport ? 'col-span-2' : ''}`,
      onClick: leaveRoomAfterTap
    }, "ルームを出る")), message && React.createElement("p", {
      className: "text-[12px] font-black text-rose-300"
    }, message)))), chatSheet, inviteSheetLayer, rankingLayer, buddyInfoLayer, buddySheetLayer);
  }
  if (showResult) {
    const fill = Math.min(1, Math.max(0, team.average / 1000000));
    const marks = ['C', 'B', 'A', 'S', 'SS'].map(id => ({
      id,
      pos: (RHYTHM_RANKS.find(r => r.id === id) || {
        min: 0
      }).min / 1000000
    }));
    const drawnLevel = diffId => drawnSong && drawnSong.difficulties && drawnSong.difficulties[diffId] ? Number(drawnSong.difficulties[diffId].level) || 0 : 0;
    const resultCols = Math.max(1, Math.min(RHYTHM_MULTI_ROOM_MAX, team.rows.length || 1));
    const resultGridStyle = {
      gridTemplateColumns: `repeat(${resultCols}, minmax(0, 1fr))`
    };
    const resultWidthStyle = {
      maxWidth: `${resultCols * 200}px`
    };
    return React.createElement("main", {
      "data-rhythm-multi": true,
      "data-rhythm-multi-step": "result",
      className: `${shell} bg-gradient-to-b from-slate-900 via-indigo-950 to-slate-950`
    }, React.createElement("b", {
      "aria-hidden": "true",
      className: "pointer-events-none absolute left-2 top-0 text-6xl font-black italic tracking-widest text-white/[0.06]",
      style: {
        top: 'var(--mh-sa-top)'
      }
    }, "RESULT"), React.createElement("section", {
      "data-rhythm-multi-results": true,
      className: "relative mx-2 mt-2 flex shrink-0 items-center gap-3 rounded-2xl border border-white/15 bg-slate-900/90 p-2 [@media(max-height:440px)]:py-1 [[data-mh-view-rotation=true]_&]:py-1",
      style: {
        marginTop: 'calc(.4rem + var(--mh-sa-top))'
      }
    }, drawnSong && React.createElement("span", {
      className: "h-12 w-12 shrink-0 landscape:h-14 landscape:w-14"
    }, React.createElement(RhythmSongArt, {
      song: drawnSong,
      marked: false
    })), React.createElement("div", {
      className: "min-w-0 flex-1 landscape:max-w-[34%]"
    }, React.createElement("b", {
      className: "block text-sm font-black leading-tight",
      style: JA_WRAP_STYLE
    }, drawnSong ? jaWrap(rhythmSongFullName(drawnSong)) : ''), React.createElement("small", {
      className: "block text-[10px] font-black text-slate-400"
    }, team.waiting ? 'ほかの人のライブが終わるのを待っています…' : `チームの平均 ${team.average.toLocaleString()}`), view.streak >= 2 && React.createElement("small", {
      "data-rhythm-multi-streak": true,
      className: "mt-0.5 inline-block rounded-full bg-gradient-to-r from-orange-500 to-rose-500 px-2 text-[10px] font-black text-white"
    }, "🔥 連続", view.streak, "曲目 ・ ごほうび+", Math.round(rhythmMultiStreakBonus(view.streak) * 100), "%")), React.createElement("div", {
      className: "hidden min-w-0 flex-1 landscape:block"
    }, React.createElement("div", {
      "data-rhythm-multi-gauge": true,
      className: "relative mt-3 h-3 rounded-full bg-slate-800"
    }, React.createElement("div", {
      className: "h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-300 via-emerald-300 to-violet-400",
      style: {
        width: `${Math.round(fill * 100)}%`
      }
    }), marks.map(mk => React.createElement("span", {
      key: mk.id,
      className: "absolute top-0 h-3 w-px bg-white/70",
      style: {
        left: `${Math.round(mk.pos * 100)}%`
      }
    }, React.createElement("small", {
      className: "absolute -top-3.5 -translate-x-1/2 text-[9px] font-black text-slate-300"
    }, mk.id))))), React.createElement("div", {
      "data-rhythm-multi-result-orientation": true,
      className: "shrink-0 self-start"
    }, React.createElement(RhythmOrientationButton, null)), React.createElement("div", {
      className: "flex w-16 shrink-0 flex-col items-center landscape:flex-col-reverse"
    }, React.createElement("b", {
      "data-rhythm-multi-team-rank": true,
      className: "text-5xl font-black leading-none text-amber-300 drop-shadow"
    }, team.waiting ? '…' : team.rank), React.createElement("small", {
      "data-rhythm-multi-team-rank-label": true,
      className: "whitespace-nowrap text-[9px] font-black leading-none text-slate-300"
    }, "チームのランク"))), React.createElement("div", {
      className: "mx-3 mt-4 shrink-0 landscape:hidden"
    }, React.createElement("div", {
      className: "relative h-2.5 rounded-full bg-slate-800"
    }, React.createElement("div", {
      className: "h-full rounded-full bg-gradient-to-r from-rose-400 via-amber-300 via-emerald-300 to-violet-400",
      style: {
        width: `${Math.round(fill * 100)}%`
      }
    }), marks.map(mk => React.createElement("span", {
      key: mk.id,
      className: "absolute top-0 h-2.5 w-px bg-white/70",
      style: {
        left: `${Math.round(mk.pos * 100)}%`
      }
    }, React.createElement("small", {
      className: "absolute -top-3.5 -translate-x-1/2 text-[9px] font-black text-slate-300"
    }, mk.id))))), React.createElement("div", {
      "data-rhythm-multi-result-body": true,
      className: "flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden landscape:overflow-visible"
    }, React.createElement("ul", {
      "data-rhythm-multi-result-cards": resultCols,
      style: {
        ...resultWidthStyle,
        ...resultGridStyle
      },
      className: "relative mx-auto grid w-full max-h-[300px] min-h-[184px] flex-1 grid-cols-5 gap-1.5 px-2 pb-1 pt-11 [@media(orientation:portrait)_and_(min-height:700px)]:pt-[58px] landscape:min-h-[136px] landscape:pt-4 landscape:max-h-none landscape:gap-2 landscape:px-3 [@media(max-height:440px)]:pt-2 [[data-mh-view-rotation=true]_&]:pt-2"
    }, React.createElement("li", {
      "aria-hidden": "true",
      "data-rhythm-multi-result-bubbles": true,
      className: "pointer-events-none absolute inset-x-2 top-0 z-40 grid h-11 [@media(orientation:portrait)_and_(min-height:700px)]:h-[58px] grid-cols-5 gap-1.5 landscape:inset-x-3 landscape:h-4 landscape:gap-2 [@media(max-height:440px)]:h-2 [[data-mh-view-rotation=true]_&]:h-2",
      style: resultGridStyle
    }, Array.from({
      length: resultCols
    }).map((_, i) => {
      const r = team.rows[i];
      return React.createElement("span", {
        key: r ? r.m.id : `b${i}`,
        className: "relative min-w-0"
      }, r ? React.createElement(RhythmMultiResultBubble, {
        text: cardBubbleOf(r.m.id)
      }) : null);
    })), Array.from({
      length: resultCols
    }).map((_, i) => {
      const r = team.rows[i];
      if (!r) return React.createElement("li", {
        key: `empty${i}`,
        "aria-hidden": "true",
        className: "rounded-xl border border-dashed border-white/5"
      });
      const isMvp = r.m.id === team.mvpId && !team.waiting;
      const lv = r.res ? drawnLevel(r.res.diffId) : 0;
      return React.createElement("li", {
        key: r.m.id,
        "data-rhythm-multi-result-row": true,
        style: rhythmAssistSessionCardStyle(r.m, isMvp),
        role: r.m.id !== view.selfId ? 'button' : undefined,
        onClick: r.m.id !== view.selfId ? () => r.m.cpu ? setBuddyInfoId(r.m.id) : setMemberSheetId(r.m.id) : undefined,
        className: `relative flex ${r.m.id !== view.selfId ? 'cursor-pointer active:brightness-125' : ''} min-h-0 min-w-0 flex-col items-center justify-center overflow-hidden rounded-xl px-0.5 pb-1.5 text-center ${isMvp ? 'mhmv-mvp z-10 border-2 border-amber-300 bg-gradient-to-b from-amber-500/35 via-pink-600/25 to-slate-900 pt-4 [@media(max-height:440px)]:pt-3.5 [[data-mh-view-rotation=true]_&]:pt-3.5' : 'border border-white/10 bg-slate-900/80 pt-3 [@media(max-height:440px)]:pt-1.5 [[data-mh-view-rotation=true]_&]:pt-1.5'}`
      }, React.createElement(RhythmAssistSessionCardBack, {
        m: r.m
      }), isMvp && React.createElement("b", {
        "data-rhythm-multi-mvp": true,
        className: "mhmv-badge absolute left-1/2 top-1 z-30 -translate-x-1/2 whitespace-nowrap rounded-full bg-gradient-to-r from-amber-300 via-yellow-100 to-amber-400 px-2.5 py-0.5 text-[11px] font-black tracking-wider text-slate-950 shadow-[0_0_12px_rgba(252,211,77,.9)] landscape:text-[13px]"
      }, "👑 MVP"), React.createElement("span", {
        className: `relative z-10 shrink-0 rounded-full ${isMvp ? 'mhmv-ring' : ''}`
      }, React.createElement(RhythmMultiAvatar, {
        m: r.m,
        resolveIconUrl: resolveIconUrl,
        sizeClass: "h-12 w-12 landscape:h-16 landscape:w-16 [@media(max-height:440px)]:h-11 [[data-mh-view-rotation=true]_&]:h-11 [@media(max-height:440px)]:w-11 [[data-mh-view-rotation=true]_&]:w-11"
      })), React.createElement("span", {
        className: `relative z-20 mt-1 w-full shrink-0 truncate text-[10px] font-black landscape:text-xs ${isMvp ? 'text-amber-100' : ''}`
      }, r.m.name, r.m.id === view.selfId ? '(あなた)' : ''), React.createElement(RhythmMultiFcLabel, {
        text: r.res && !r.res.quit && r.res.cleared && r.res.fc > 0 ? RHYTHM_MULTI_FC_LABELS[r.res.fc].replace('!', '') : ''
      }), React.createElement("b", {
        "data-rhythm-multi-score": true,
        className: `block w-full shrink-0 text-[10px] font-black leading-tight tracking-tighter tabular-nums landscape:text-base landscape:tracking-normal [@media(max-height:440px)]:text-sm [[data-mh-view-rotation=true]_&]:text-sm ${isMvp ? 'text-amber-200' : ''}`
      }, r.res ? r.res.quit ? 'リタイア' : (Number(r.res.score) || 0).toLocaleString() : r.m.gone ? '—' : 'ライブ中…'), r.res && !r.res.quit && React.createElement(React.Fragment, null, React.createElement("small", {
        className: "mt-1 shrink-0 rounded bg-slate-800 px-1 text-[8px] font-black text-slate-300 landscape:text-[10px] [@media(max-height:440px)]:mt-0.5 [[data-mh-view-rotation=true]_&]:mt-0.5"
      }, r.res.diffId || '-', lv ? ` Lv.${lv}` : ''), !r.res.cleared && React.createElement("small", {
        className: "text-[8px] font-black text-rose-300"
      }, "失敗")));
    })), React.createElement("div", {
      "data-rhythm-multi-result-chat": true,
      className: "flex shrink-0 items-center gap-2 px-2 pt-1.5 landscape:px-3 [@media(max-height:440px)]:pt-1 [[data-mh-view-rotation=true]_&]:pt-1"
    }, React.createElement(RhythmMultiStampBar, {
      phase: "result",
      onSend: text => RHYTHM_MULTI.sendChat(text),
      big: true,
      limit: 6,
      className: "min-w-0 flex-1 portrait:flex-wrap landscape:gap-1 [[data-mh-view-rotation=true]_&]:flex-nowrap"
    }), rankingButton('landscape:min-h-[34px]'), chatLatestButton('landscape:min-h-[34px]', true)), (() => {
      if (team.waiting) return null;
      const myRow = team.rows.find(row => row.m.id === view.selfId);
      if (!myRow || !myRow.res || myRow.res.quit) return null;
      const song = songById(room.songId);
      const grown = (view.myCpus || []).map(c => {
        const cpuRow = team.rows.find(row => row.m.id === c.id);
        const masu = cpuRow && cpuRow.res ? masuMons.find(x => x && x.id === c.masuId) : null;
        const assistantId = cpuRow && cpuRow.res ? rhythmAssistSessionIdOf(c.masuId) : '';
        return masu ? {
          masu,
          cpuRow
        } : assistantId ? {
          assistantId,
          cpuRow
        } : null;
      }).filter(Boolean);
      if (!grown.length) return null;
      return React.createElement("div", {
        "data-rhythm-buddy-growth-list": true,
        className: "grid min-h-[44px] shrink grid-cols-1 landscape:min-h-0 content-start gap-1 landscape:gap-0.5 overflow-y-auto px-3 pt-1 landscape:grid-cols-2 [[data-mh-view-rotation=true]_&]:grid-cols-2 [[data-mh-view-rotation=true]_&]:pt-0"
      }, grown.map(({
        masu,
        assistantId,
        cpuRow
      }) => masu ? React.createElement(RhythmBuddyGrowth, {
        key: masu.id,
        masu: masu,
        round: room.round,
        songId: room.songId,
        diffId: cpuRow.res.diffId,
        durationMs: song ? Number(song.playDurationMs) || 0 : 0,
        teamRank: team.rank,
        chartLevel: song && song.difficulties && song.difficulties[cpuRow.res.diffId] ? typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(song.songId, cpuRow.res.diffId, song.difficulties[cpuRow.res.diffId]) : Number(song.difficulties[cpuRow.res.diffId].level) || 0 : 0,
        humans: team.rows.filter(row => !row.m.cpu).length,
        score: cpuRow.res.score,
        maxScore: ((typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === cpuRow.res.diffId) || {}).maxScore || 0
      }) : React.createElement(RhythmAssistSessionGrowth, {
        key: assistantId,
        assistantId: assistantId,
        ownerRes: myRow.res,
        onTickets: n => {
          for (let i = 0; i < n; i += 1) {
            if (onRefundBuddyTicket) void onRefundBuddyTicket();
          }
        },
        round: room.round,
        songId: room.songId,
        diffId: cpuRow.res.diffId,
        durationMs: song ? Number(song.playDurationMs) || 0 : 0,
        teamRank: team.rank,
        chartLevel: song && song.difficulties && song.difficulties[cpuRow.res.diffId] ? typeof rhythmChartJudgeLevel === 'function' ? rhythmChartJudgeLevel(song.songId, cpuRow.res.diffId, song.difficulties[cpuRow.res.diffId]) : Number(song.difficulties[cpuRow.res.diffId].level) || 0 : 0,
        humans: team.rows.filter(row => !row.m.cpu).length,
        score: cpuRow.res.score,
        maxScore: ((typeof RHYTHM_PLAY_DIFFICULTIES !== 'undefined' ? RHYTHM_PLAY_DIFFICULTIES : []).find(d => d.id === cpuRow.res.diffId) || {}).maxScore || 0
      })), React.createElement(RhythmAssistSessionDuoResult, {
        round: room.round,
        ids: grown.map(g => g.assistantId).filter(Boolean)
      }));
    })()), React.createElement("div", {
      className: "mt-auto flex shrink-0 gap-2 border-t border-white/10 bg-slate-950/90 px-3 pt-2 landscape:justify-end landscape:border-t-0 landscape:bg-transparent [@media(max-height:440px)]:pt-1 [[data-mh-view-rotation=true]_&]:pt-1",
      style: {
        paddingBottom: 'calc(.4rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("button", {
      "data-rhythm-multi-member-stats": true,
      type: "button",
      onClick: () => setStatsOpen(true),
      className: "mhg-plate thin short shrink-0 landscape:w-36 landscape:flex-none"
    }, "メンバーの成績"), React.createElement("button", {
      "data-rhythm-multi-result-next": true,
      type: "button",
      onClick: () => RHYTHM_MULTI.nextFromResult(room.round),
      className: "mhg-plate short min-w-0 flex-1 landscape:w-64 landscape:flex-none"
    }, team.waiting ? isHost ? '待たずに次の曲へ' : '次へ(ほかの人を待たない)' : '次へ')), (() => {
      const mine = team.rows.find(row => row.m.id === view.selfId);
      if (team.waiting || !mine || !mine.res) return null;
      return React.createElement(RhythmMultiRecordSaver, {
        entry: {
          at: Date.now(),
          round: room.round,
          songId: room.songId,
          avg: team.average,
          score: mine.res.score,
          n: room.participants.length,
          streak: view.streak || 1,
          mvp: team.mvpId === view.selfId,
          quit: !!mine.res.quit,
          names: team.rows.filter(row => row.m.id !== view.selfId).map(row => row.m.name)
        }
      });
    })(), memberSheetId && (() => {
      const row = team.rows.find(x => x.m.id === memberSheetId);
      if (!row) return null;
      const isFriend = !!(row.m.bid && (roster || []).some(f => f.otherId === row.m.bid));
      return React.createElement(RhythmMultiMemberSheet, {
        m: row.m,
        res: row.res,
        resolveIconUrl: resolveIconUrl,
        friendsOn: friendsOn,
        friendSelfId: friendSelfId,
        isFriend: isFriend,
        onClose: () => setMemberSheetId('')
      });
    })(), statsOpen && React.createElement("div", {
      "data-rhythm-multi-stats": true,
      className: "absolute inset-0 z-[85000] flex flex-col bg-slate-950",
      style: {
        paddingTop: 'var(--mh-sa-top)',
        paddingBottom: 'var(--mh-sa-bottom)'
      }
    }, React.createElement("div", {
      className: "flex shrink-0 items-center gap-2 border-b border-white/10 px-3 py-2"
    }, React.createElement("b", {
      className: "min-w-0 flex-1 truncate text-sm font-black"
    }, "メンバーの成績", drawnSong ? ` ・ ${rhythmSongFullName(drawnSong)}` : ''), React.createElement("button", {
      type: "button",
      className: "min-h-[44px] shrink-0 rounded-xl bg-slate-700 px-4 text-sm font-black",
      onClick: () => setStatsOpen(false)
    }, "閉じる")), React.createElement("div", {
      className: "min-h-0 flex-1 overflow-auto p-2"
    }, React.createElement("table", {
      className: "w-full min-w-[640px] border-separate border-spacing-y-1 text-center text-[11px] font-black"
    }, React.createElement("thead", null, React.createElement("tr", {
      className: "text-[10px] text-slate-400"
    }, React.createElement("th", {
      className: "px-1 text-left"
    }, "メンバー"), React.createElement("th", {
      className: "px-1"
    }, "難易度"), React.createElement("th", {
      className: "px-1"
    }, "スコア"), React.createElement("th", {
      className: "px-1"
    }, "最大コンボ"), RHYTHM_MULTI_JUDGMENT_IDS.map(id => React.createElement("th", {
      key: id,
      className: "px-1",
      style: {
        color: rhythmJudgmentColor(id)
      }
    }, id)), React.createElement("th", {
      className: "px-1"
    }, "FAST / SLOW"))), React.createElement("tbody", null, team.rows.map(r => React.createElement("tr", {
      key: r.m.id,
      "data-rhythm-multi-stats-row": true,
      className: r.m.id === team.mvpId ? 'bg-pink-950/50' : 'bg-slate-900/80'
    }, React.createElement("td", {
      className: "rounded-l-lg px-1 py-1.5 text-left"
    }, React.createElement("span", {
      className: "flex items-center gap-1.5"
    }, React.createElement(RhythmMultiAvatar, {
      m: r.m,
      resolveIconUrl: resolveIconUrl,
      sizeClass: "h-7 w-7"
    }), React.createElement("span", {
      className: "max-w-[7rem] truncate"
    }, r.m.name), r.m.id === team.mvpId && React.createElement("small", {
      className: "rounded bg-pink-500 px-1 text-[8px] text-white"
    }, "MVP"))), React.createElement("td", {
      className: "px-1"
    }, r.res ? r.res.diffId || '-' : '-'), React.createElement("td", {
      className: "px-1 tabular-nums"
    }, r.res ? r.res.quit ? 'リタイア' : r.res.score.toLocaleString() : '—'), React.createElement("td", {
      className: "px-1 tabular-nums"
    }, r.res && !r.res.quit ? r.res.maxCombo : '—'), RHYTHM_MULTI_JUDGMENT_IDS.map((id, k) => React.createElement("td", {
      key: id,
      className: "px-1 tabular-nums"
    }, r.res && !r.res.quit && r.res.j ? r.res.j[k] : '—')), React.createElement("td", {
      className: "rounded-r-lg px-1 tabular-nums"
    }, r.res && !r.res.quit ? `${r.res.fs} / ${r.res.sl}` : '—'))))))), chatSheet, inviteSheetLayer, rankingLayer, buddyInfoLayer);
  }
  if (phase === 'playing' || phase === 'result') {
    return React.createElement("main", {
      "data-rhythm-multi": true,
      "data-rhythm-multi-step": "waiting",
      className: shell
    }, header(phase === 'playing' ? 'ライブ中' : '次の選曲を待っています', leaveRoom), React.createElement(RhythmMultiMemberCards, {
      onOpen: openBuddyInfo,
      bubbleOf: cardBubbleOf,
      members: members,
      hostId: view.hostId,
      selfId: view.selfId,
      resolveIconUrl: resolveIconUrl,
      size: "tall",
      badgeOf: m => m.playing ? {
        text: 'ライブ中',
        cls: 'bg-amber-400 text-slate-950'
      } : {
        text: '待機中',
        cls: 'bg-slate-600 text-white'
      }
    }), React.createElement(RhythmMultiStampBar, {
      phase: phase,
      onSend: text => RHYTHM_MULTI.sendChat(text),
      wrap: true,
      big: true,
      limit: 6,
      className: "shrink-0 px-2 pt-1"
    }), React.createElement("div", {
      className: "mt-auto flex shrink-0 flex-col gap-2 border-t border-white/10 bg-slate-950/90 p-2 landscape:flex-row landscape:items-center",
      style: {
        paddingBottom: 'calc(.5rem + var(--mh-sa-bottom))'
      }
    }, React.createElement("p", {
      className: "min-w-0 flex-1 text-sm font-black text-amber-200"
    }, phase === 'playing' ? 'いまライブ中です。次の曲から参加できます' : 'ホストが次へ進むのを待っています', drawnSong ? React.createElement("small", {
      className: "block truncate text-[11px] font-bold text-slate-300"
    }, rhythmSongFullName(drawnSong)) : null), rankingWideButton('landscape:w-36'), React.createElement("button", {
      "data-rhythm-multi-leave": true,
      type: "button",
      className: "mhg-plate thin landscape:w-48",
      onClick: leaveRoomAfterTap
    }, "ルームを出る")), chatSheet, inviteSheetLayer, rankingLayer, buddyInfoLayer, countdownLayer);
  }
  if (shuffleRound) {
    const picked = members.map(m => ({
      m,
      song: m.pickRound === room.round && m.pick !== RHYTHM_MULTI_OMAKASE ? songById(m.pick) : null
    }));
    const pool = picked.filter(x => x.song);
    const spinning = pool.length ? pool[shuffleIndex % pool.length] : null;
    const shown = shuffleStopped ? drawnSong : spinning ? spinning.song : songs[shuffleIndex % Math.max(1, songs.length)];
    return React.createElement("main", {
      "data-rhythm-multi": true,
      "data-rhythm-multi-step": "shuffle",
      className: shell
    }, header('楽曲シャッフル', leaveRoom), React.createElement("div", {
      className: "flex min-h-0 flex-1 flex-col items-center gap-3 overflow-y-auto p-3 landscape:flex-row landscape:items-stretch landscape:justify-center"
    }, React.createElement("div", {
      "data-rhythm-multi-shuffle": true,
      className: `flex w-full max-w-xs shrink-0 flex-col items-center justify-center gap-2 rounded-2xl border p-3 landscape:w-[42%] ${shuffleStopped ? 'border-amber-300 bg-amber-950/30' : 'border-fuchsia-400/40 bg-slate-900/80'}`
    }, React.createElement("b", {
      className: "text-lg font-black italic tracking-widest text-fuchsia-200"
    }, "MUSIC SHUFFLE"), shown && React.createElement("span", {
      className: "h-32 w-32 landscape:h-36 landscape:w-36"
    }, React.createElement(RhythmSongArt, {
      song: shown,
      large: true,
      marked: false
    })), React.createElement("b", {
      className: "w-full truncate text-center text-base font-black"
    }, shown ? rhythmSongFullName(shown) : ''), React.createElement("small", {
      className: `text-xs font-black text-amber-200 ${shuffleStopped ? '' : 'invisible'}`
    }, "この曲に決まりました!")), React.createElement("ul", {
      className: "w-full max-w-sm space-y-1 landscape:flex landscape:max-w-md landscape:flex-col landscape:justify-center"
    }, picked.map(({
      m,
      song
    }) => React.createElement("li", {
      key: m.id,
      className: `flex items-center gap-2 rounded-lg px-2 py-1.5 ${shuffleStopped && song && drawnSong && song.songId === drawnSong.songId ? 'bg-amber-500/25' : 'bg-slate-900/80'}`
    }, React.createElement(RhythmMultiAvatar, {
      m: m,
      resolveIconUrl: resolveIconUrl,
      sizeClass: "h-8 w-8"
    }), React.createElement("span", {
      className: "w-20 shrink-0 truncate text-[11px] font-black text-slate-300"
    }, m.name), song && React.createElement("img", {
      src: rhythmSongArtSrc(song),
      alt: "",
      draggable: false,
      className: "h-8 w-8 shrink-0 rounded-md object-cover"
    }), React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("span", {
      className: "block truncate text-[12px] font-black"
    }, song ? rhythmSongFullName(song) : 'おまかせ'), m.cpu && song && RHYTHM_BUDDY_PICK_WHY[m.pickWhy] && React.createElement("small", {
      "data-rhythm-buddy-pick-why": true,
      className: "block truncate text-[10px] font-bold text-lime-200"
    }, "「", RHYTHM_BUDDY_PICK_WHY[m.pickWhy], "」")))))));
  }
  if (phase === 'ready') {
    const iAmReady = !!me && me.readyRound === room.round;
    const shownDiffId = (drawnOpenDiffs.find(d => d.id === myDiffId) || pickPlayDifficulty() || {}).id;
    return React.createElement("main", {
      "data-rhythm-multi": true,
      "data-rhythm-multi-step": "ready",
      className: shell
    }, header('難易度選択', leaveRoom, {
      timer: room.left
    }), React.createElement(RhythmMultiMemberCards, {
      onOpen: openBuddyInfo,
      bubbleOf: cardBubbleOf,
      members: members,
      hostId: view.hostId,
      selfId: view.selfId,
      resolveIconUrl: resolveIconUrl,
      size: "tall",
      badgeOf: m => m.readyRound === room.round ? {
        text: '準備完了',
        cls: 'bg-emerald-400 text-slate-950',
        sub: m.diff
      } : {
        text: '準備中',
        cls: 'bg-slate-600 text-white',
        sub: m.diff
      }
    }), React.createElement("div", {
      className: "mt-auto flex shrink-0 flex-col gap-2 border-t border-white/10 bg-slate-950/95 p-2 landscape:flex-row landscape:items-center landscape:gap-3",
      style: {
        paddingBottom: 'calc(.5rem + var(--mh-sa-bottom))'
      }
    }, drawnSong && React.createElement("div", {
      "data-rhythm-multi-drawn-box": true,
      className: "flex min-w-0 items-center gap-3 rounded-xl bg-slate-900/90 p-2 [@media(max-height:620px)]:gap-2 [@media(max-height:620px)]:p-1.5 landscape:gap-2 landscape:p-1.5 landscape:w-[32%]"
    }, React.createElement("span", {
      className: "h-[120px] w-[120px] shrink-0 [@media(max-height:760px)]:h-20 [@media(max-height:760px)]:w-20 [@media(max-height:620px)]:!h-12 [@media(max-height:620px)]:!w-12 landscape:!h-12 landscape:!w-12"
    }, React.createElement(RhythmSongArt, {
      song: drawnSong,
      large: true,
      marked: false
    })), React.createElement("div", {
      className: "min-w-0 flex-1"
    }, React.createElement("small", {
      className: "block text-[10px] font-black text-slate-400 landscape:text-[9px]"
    }, "ライブする曲"), React.createElement("b", {
      "data-rhythm-multi-drawn": true,
      className: "line-clamp-2 text-lg font-black leading-tight [@media(max-height:760px)]:text-base [@media(max-height:620px)]:line-clamp-1 [@media(max-height:620px)]:text-sm landscape:block landscape:truncate landscape:text-sm"
    }, rhythmSongFullName(drawnSong)), (() => {
      const w = room.wishBy ? members.find(m => m.id === room.wishBy) : null;
      return w ? React.createElement("small", {
        "data-rhythm-multi-wish": w.as ? 'assistant' : 'masmon',
        className: "mt-0.5 block truncate text-[10px] font-black text-lime-200"
      }, "🎵 ", w.name, "の希望の曲にしたよ") : null;
    })(), onChangeMultiLook && React.createElement("div", {
      "data-rhythm-multi-light-look": true,
      role: "group",
      "aria-label": "対戦の演出",
      className: "mt-1 flex flex-wrap items-center gap-0.5"
    }, React.createElement("small", {
      className: "mr-0.5 shrink-0 text-[10px] font-black text-slate-400"
    }, "演出"), RHYTHM_MULTI_LOOK_CHOICES.map(c => React.createElement("button", {
      key: c.id,
      type: "button",
      "data-rhythm-multi-look": c.id,
      "aria-pressed": multiLook === c.id,
      onClick: () => onChangeMultiLook(c.id),
      className: `min-h-[26px] whitespace-nowrap rounded-full border px-1.5 text-[10px] font-black leading-none ${multiLook === c.id ? 'translate-y-px border-yellow-300 bg-slate-950 text-yellow-200' : 'border-white/20 bg-slate-800 text-slate-300'}`
    }, c.label))), onChangeMultiLiveBoard && React.createElement("button", {
      type: "button",
      "data-rhythm-multi-live-toggle": true,
      "aria-pressed": multiLiveBoard,
      onClick: () => onChangeMultiLiveBoard(!multiLiveBoard),
      className: `mt-1 flex min-h-[26px] items-center gap-1.5 whitespace-nowrap rounded-xl border px-2 text-[10px] font-black leading-none ${multiLiveBoard ? 'translate-y-px border-amber-200 bg-slate-800 text-white' : 'border-white/20 bg-slate-900/80 text-slate-300'}`
    }, React.createElement("span", {
      "aria-hidden": "true",
      className: `block h-2.5 w-2.5 shrink-0 rounded-full ${multiLiveBoard ? 'bg-amber-300 shadow-[inset_0_0_0_1px_#a16207,0_0_6px_1px_rgba(253,224,71,.6)]' : 'bg-slate-950 shadow-[inset_0_0_0_2px_#55618a]'}`
    }), React.createElement("span", null, "演奏中のみんなのスコア"))), React.createElement("div", {
      className: "shrink-0"
    }, rankingButton('landscape:min-h-[40px]'))), React.createElement("div", {
      "data-rhythm-multi-difficulties": drawnDiffs.length,
      className: "grid gap-1.5 landscape:flex-1",
      style: {
        gridTemplateColumns: `repeat(${Math.max(1, drawnDiffs.length)},minmax(0,1fr))`
      }
    }, drawnDiffs.map(d => {
      const open = drawnOpenDiffs.some(x => x.id === d.id);
      const need = open ? null : rhythmDifficultyUnlockRequirement(d.id, drawnSong ? drawnSong.songId : '');
      const level = drawnSong && drawnSong.difficulties && drawnSong.difficulties[d.id] ? Number(drawnSong.difficulties[d.id].level) || 0 : 0;
      const active = shownDiffId === d.id;
      return React.createElement("button", {
        key: d.id,
        type: "button",
        "data-rhythm-multi-difficulty": d.id,
        "data-rhythm-multi-difficulty-locked": open ? '0' : '1',
        disabled: !open || iAmReady,
        onClick: () => RHYTHM_MULTI.setDiff(d.id),
        title: need ? `${need}をクリアすると挑めます` : undefined,
        className: `flex min-h-[52px] flex-col items-center justify-center rounded-full border-2 text-[9px] font-black disabled:opacity-40 ${active ? 'border-fuchsia-300 bg-fuchsia-600 text-white' : 'border-white/20 bg-slate-800 text-slate-200'}`
      }, React.createElement("span", {
        className: "text-base leading-none"
      }, level || '-'), React.createElement("span", {
        className: "leading-tight"
      }, open ? d.id : `🔒${d.id}`), need && React.createElement("small", {
        "data-rhythm-multi-difficulty-need": d.id,
        className: "block max-w-full whitespace-normal text-center text-[7px] leading-[1.05] opacity-80 [word-break:keep-all]"
      }, need, "で", React.createElement("wbr", null), "解放"));
    })), iAmReady && isHost ? React.createElement("button", {
      "data-rhythm-multi-advance": true,
      type: "button",
      onClick: () => {
        if (onUserGesture) onUserGesture();
        RHYTHM_MULTI.hostAdvance();
      },
      className: "mhg-plate px-2 landscape:w-[22%]"
    }, "待たずに始める") : iAmReady ? React.createElement("p", {
      "data-rhythm-multi-ready-done": true,
      role: "status",
      className: "flex min-h-[52px] flex-col items-center justify-center rounded-xl border border-emerald-300/50 bg-emerald-950/60 px-3 text-center text-sm font-black text-emerald-200 landscape:w-[22%]"
    }, "✓ 準備OK", React.createElement("small", {
      className: "block text-[11px] font-bold text-emerald-100/80"
    }, "ほかのメンバーを待っています")) : React.createElement("button", {
      "data-rhythm-multi-ready": true,
      type: "button",
      onClick: () => {
        if (onUserGesture) onUserGesture();
        if (shownDiffId) RHYTHM_MULTI.setDiff(shownDiffId);
        RHYTHM_MULTI.ready();
      },
      className: "mhg-plate px-2 landscape:w-[22%]"
    }, "準備完了")), chatSheet, inviteSheetLayer, rankingLayer, buddyInfoLayer, countdownLayer);
  }
  const myPick = me && me.pickRound === room.round ? me.pick : '';
  const pickLabel = m => {
    if (m.pickRound !== room.round || !m.pick) return {
      text: '選曲中',
      cls: 'bg-slate-600 text-white'
    };
    const song = m.pick === RHYTHM_MULTI_OMAKASE ? null : songById(m.pick);
    return {
      text: '選曲済',
      cls: 'bg-fuchsia-400 text-slate-950',
      sub: song ? rhythmSongFullName(song) : 'おまかせ'
    };
  };
  return React.createElement("main", {
    "data-rhythm-multi": true,
    "data-rhythm-multi-step": "select",
    className: shell
  }, header('楽曲シャッフル ・ 選曲', leaveRoom, {
    timer: room.deadline ? room.left : null,
    advance: '締め切る',
    buddy: true,
    selectTime: true,
    exitLabel: 'ルームを出る'
  }), React.createElement(RhythmMultiMemberCards, {
    onOpen: openBuddyInfo,
    bubbleOf: cardBubbleOf,
    members: members,
    hostId: view.hostId,
    selfId: view.selfId,
    resolveIconUrl: resolveIconUrl,
    badgeOf: pickLabel,
    size: "strip"
  }), React.createElement(RhythmSongSelect, {
    songs: songs,
    difficulties: difficultyList,
    bestRecords: bestRecords,
    songId: selSongId,
    difficultyId: myDiffId,
    onSongId: id => setSelSongId(id),
    onDifficultyId: id => RHYTHM_MULTI.setDiff(id),
    view: selectView,
    onView: setSelectView,
    onPlay: (song, difficulty) => {
      rhythmMultiRememberSong(song.songId);
      RHYTHM_MULTI.setDiff(difficulty.id);
      RHYTHM_MULTI.pick(song.songId);
    },
    scrollToSelected: true,
    playLabel: myPick ? 'この曲に変更' : 'この曲で決定',
    hideRandom: true,
    notice: React.createElement("div", {
      className: "flex items-center gap-1.5"
    }, React.createElement("p", {
      className: "min-w-0 flex-1 rounded-lg bg-slate-900/80 px-2 py-1 text-[10px] font-bold leading-snug text-slate-300",
      style: JA_WRAP_STYLE
    }, jaWrap('全員の選曲からシャッフルで1曲に決まります'), !room.deadline && jaWrap('(いまは時間の制限なし)')), isHost && selectTimeButton('min-[481px]:hidden', true)),
    footer: () => React.createElement("div", {
      className: "mh-multi-select-footer-box"
    }, React.createElement("div", {
      "data-rhythm-multi-select-footer": true,
      className: "mh-multi-select-footer"
    }, rankingWideButton('whitespace-nowrap'), React.createElement("button", {
      "data-rhythm-multi-omakase": true,
      type: "button",
      "aria-pressed": myPick === RHYTHM_MULTI_OMAKASE,
      onClick: () => RHYTHM_MULTI.pick(RHYTHM_MULTI_OMAKASE),
      className: `mh-multi-select-omakase flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-1 text-[11px] font-black leading-tight landscape:min-h-[34px] ${myPick === RHYTHM_MULTI_OMAKASE ? 'border-amber-300 bg-amber-600/80 text-white' : 'border-white/15 bg-slate-900/80 text-slate-300'}`
    }, "🔀 おまかせ", myPick === RHYTHM_MULTI_OMAKASE ? '(選曲済)' : '', React.createElement("small", {
      "data-rhythm-multi-omakase-note": true,
      className: "block text-[8px] font-bold opacity-80"
    }, members.some(m => m.cpu) ? members.some(m => m.cpu && m.as) ? '助手・マスモンの希望の曲に' : 'マスモンの希望の曲に' : 'ほかの人の曲が優先'))))
  }), chatSheet, inviteSheetLayer, rankingLayer, buddyInfoLayer, buddySheetLayer, countdownLayer);
}
