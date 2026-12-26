// ===== 助手どうしのつながり(2026-11-07 社長「ガッツリ作りこんで」) =====
// 段階2 ペアの仲良し度 と 段階3 台本版の掛け合い。設計: docs/progress/assistant-peer-plan.md
// (段階1 会話の共有は 56-assistant-chat.jsx の assistantPeerMemosFor)
// ★公開の印 RELEASE_FLAGS.assistantPeer の後ろ。偽のあいだは上がりも掛け合いも出ない
// ★保存は新しいキーだけ(CLAUDE.md ⑦)。どれも壊れていたら空として読む
//   mh_assistant_peer_bond_v1        { "kiki-mua"(id の名前順): 点数 }
//   mh_assistant_peer_bond_day_v1    { day, got: { [ペア]: { [行動]: その日に上がった量 } } }  1日の上限を数える
//   mh_assistant_peer_talk_log_v1    [{ id, at }] 最近見た掛け合い(30件)
//   mh_assistant_peer_talk_day_v1    { day, home, other }  その日に流した数(HOME / ほかの画面)
//   mh_assistant_peer_special_seen_v1 [ペア] Lv5 の特別なお話を見たペア
//   mh_assistant_peer_talk_gen_v1    { day, asked, talks:[{ id, pair, lines }] }  API 版で作ったその日の掛け合い(段階3 API 版)
//   mh_assistant_peer_daily_v1       { day, pair, seen, done, lastDay, streak }  今日のペアと、続けてログインした日数(2026-11-07)
//   mh_assistant_peer_choice_v1      { [掛け合いid]: 選んだ返事の番号 }  掛け合いで返した返事
//   mh_assistant_peer_album_v1       { [ペア]: [掛け合いid] }  思い出アルバム(見た掛け合い。API 版で作ったものは入れない)
//   mh_assistant_peer_gift_v1        { day, gift, token }  その日に差し入れ・友情のしるしを渡したペア(どちらも全体で1日1回・②)
//   mh_assistant_peer_play_v1        { pair }  遊びに連れていくペア(②。ビート・バトル・カードを遊び終えると2人が上がる)
//   mh_assistant_peer_quarrel_v1     { pending: { id, pair, at } | null, done: [けんかid] }  ③ けんかを見て、まだ仲直りを見ていないもの・もう見たけんか
//   mh_assistant_peer_special2_seen_v1 [ペア] Lv10 の2本目の特別なお話を見たペア(③)
// プレイヤーと助手の親密度(mh_assistant_bond_*)は、60-app.jsx の addAssistantBondFor を通して、今の行動と同じように足すだけ
const ASSISTANT_PEER_BOND_STORE_KEY = 'mh_assistant_peer_bond_v1';
const ASSISTANT_PEER_BOND_DAY_KEY = 'mh_assistant_peer_bond_day_v1';
const ASSISTANT_PEER_TALK_LOG_KEY = 'mh_assistant_peer_talk_log_v1';
const ASSISTANT_PEER_TALK_DAY_KEY = 'mh_assistant_peer_talk_day_v1';
const ASSISTANT_PEER_SPECIAL_SEEN_KEY = 'mh_assistant_peer_special_seen_v1';
const ASSISTANT_PEER_TALK_GEN_KEY = 'mh_assistant_peer_talk_gen_v1';
const ASSISTANT_PEER_DAILY_KEY = 'mh_assistant_peer_daily_v1';
const ASSISTANT_PEER_CHOICE_KEY = 'mh_assistant_peer_choice_v1';
const ASSISTANT_PEER_ALBUM_KEY = 'mh_assistant_peer_album_v1';
const ASSISTANT_PEER_GIFT_KEY = 'mh_assistant_peer_gift_v1';
const ASSISTANT_PEER_PLAY_KEY = 'mh_assistant_peer_play_v1';
const ASSISTANT_PEER_QUARREL_KEY = 'mh_assistant_peer_quarrel_v1';
const ASSISTANT_PEER_SPECIAL2_SEEN_KEY = 'mh_assistant_peer_special2_seen_v1';
// HOME で印を押すまで待っている会話(2026-12-24 r1223-189)。[{ talk, special, reaction, paid }] 押さずに離れても消さない
//   paid … 「自動で進める」が入の人に、見る前に点を付けた印。読んだ時に2重に付けない(下の AssistantPeerTalk)
//   遊びのあとのひとこと1つ+会話。ふだんは、見ていない会話があるうちは次を選ばないので1つ。paid の会話は次を止めないので、合わせて ASSISTANT_PEER_HOME_WAIT_MAX まで
const ASSISTANT_PEER_HOME_WAIT_MAX = 6;
const ASSISTANT_PEER_HOME_WAIT_KEY = 'mh_assistant_peer_home_wait_v1';
const ASSISTANT_PEER_ITEM_IDS = Object.freeze({ gift: 'peer_gift', token: 'peer_token' });
const ASSISTANT_PEER_TALK_LOG_MAX = 30;
// 今日のペア: そのペアの掛け合いをこの回数見る(返事をした回も1回)と達成
const ASSISTANT_PEER_DAILY_GOAL = 3;
// API 版(段階3)。1日に頼める回数(サーバの1人の上限と同じ100回・2026-11-07 社長)と、作ったものを台本より先に出す割合。
//   頼むのは、その日に作ったものを見終えたときだけ(流すのは HOME 1日5回まで)なので、ふつうは1日1〜2回
const ASSISTANT_PEER_GEN_ASK_MAX = 100;
const ASSISTANT_PEER_GEN_RATE = 0.6;
const ASSISTANT_PEER_GEN_EXPRESSIONS = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'];
// 1日に流す数(社長「HOMEで1日5回程度、ほかの画面でもときどき」)と、画面に入ったときに流す割合
const ASSISTANT_PEER_TALK_HOME_MAX = 5;
const ASSISTANT_PEER_TALK_OTHER_MAX = 3;
const ASSISTANT_PEER_TALK_RATE = { home: 0.4, other: 0.25 };
// 続けて流さない間(ミリ秒)
const ASSISTANT_PEER_TALK_GAP_MS = 90 * 1000;
// 1行を出しておく時間(「自動で進める」を入れたときだけ使う。ふだんはタップで次へ)
const ASSISTANT_PEER_LINE_MS = 3600;
// 助手どうしの会話を自動で進めるか(2026-11-08 社長「勝手にコメントが進むのやめてほしい。設定でオフをデフォルトで」)。
//   保存: 新しいキー mh_assistant_peer_auto_v1 = true(入)/ 無い・true 以外なら切(タップで次へ)。既存のキーは触らない
//   HOME の掛け合い・特別なお話・助手ライフの場面・見返しは、どれも下の AssistantPeerTalk で流れるので、ここ1つで止まる
const ASSISTANT_PEER_AUTO_KEY = 'mh_assistant_peer_auto_v1';
const ASSISTANT_PEER_AUTO_STORE = (() => {
  let state = { on: false, loaded: false };
  let loading = null;
  const listeners = new Set();
  const emit = () => listeners.forEach((fn) => { try { fn(state); } catch (_) { /* 画面側の失敗で止めない */ } });
  return {
    get: () => state,
    load() {
      if (loading) return loading;
      loading = (async () => {
        let on = false;
        try { on = (await storeGet(ASSISTANT_PEER_AUTO_KEY, false, false)) === true; } catch (_) { on = false; }
        state = { on, loaded: true };
        emit();
      })();
      return loading;
    },
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    setOn(next) {
      state = { ...state, on: next === true, loaded: true };
      emit();
      try { void Promise.resolve(storeSet(ASSISTANT_PEER_AUTO_KEY, state.on)).catch(() => {}); } catch (_) { /* 保存できなくてもこの回は効く */ }
    },
  };
})();
const useAssistantPeerAuto = () => {
  const [state, setState] = React.useState(() => ASSISTANT_PEER_AUTO_STORE.get());
  React.useEffect(() => {
    const off = ASSISTANT_PEER_AUTO_STORE.subscribe(setState);
    setState(ASSISTANT_PEER_AUTO_STORE.get());
    void ASSISTANT_PEER_AUTO_STORE.load();
    return off;
  }, []);
  return state;
};
// 掛け合いを出す画面(gameState → 場面)
const ASSISTANT_PEER_SCENES = Object.freeze({ HOME: 'home', BREEDER_MARKET: 'market', RHYTHM_MODE_SELECT: 'rhythm', MASU_MONS: 'masu', CARD_TOP: 'card' });

const assistantPeerEnabled = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantPeer === true;
// API 版は、サーバ(assistant-chat の kind:'peer_talks')を窓口が配ってから真にする(RELEASE_FLAGS.assistantPeerApi)
const assistantPeerApiEnabled = () => assistantPeerEnabled() && typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantPeerApi === true;
const assistantPeerPairKey = (a, b) => [String(a), String(b)].sort().join('-');
// 助手たちの今(公開の印 assistantLife)が真なら、助手どうしの値は「友情Lv」と呼び、今日のペアはやめる(2026-11-07 社長)
const assistantPeerLifeOn = () => typeof assistantLifeEnabled === 'function' && assistantLifeEnabled();
const assistantPeerStageName = (stage) => (stage ? (assistantPeerLifeOn() && stage.lifeName ? stage.lifeName : stage.name) : '');
const assistantPeerPhotoTitle = (photo) => (photo ? (assistantPeerLifeOn() && photo.lifeTitle ? photo.lifeTitle : photo.title) : '');
const assistantPeerLvLabel = (lv) => (assistantPeerLifeOn() ? `友情Lv${lv}` : `仲良し度 Lv${lv}`);
// 助手たちの今(段階3): 公開の印 assistantLife が真のときだけ、今の台本を書き直しの表(ASSISTANT_PEER_REWRITES・ツムギ)の文で出す。
//   今の文は data の ASSISTANT_PEER_TALKS などに残したまま(公開中・思い出アルバムが id で覚えている)。id は変えない
//   表の doing・lv(1-3/4-6/7-10)は様子に合う台本を引く鍵(lifeDoing・lifeLv)/similar は新しい台本とほぼ同じ(新しい選び方では出さない・アルバムには残る)
const assistantPeerRewrite = (t) => {
  if (!t || !assistantPeerLifeOn()) return t;
  const x = (typeof ASSISTANT_PEER_REWRITES !== 'undefined' ? ASSISTANT_PEER_REWRITES : {})[t.id];
  if (!x) return t;
  const out = { ...t };
  if (x.lines) out.lines = x.lines;
  if (x.makeup && Array.isArray(t.makeup)) out.makeup = x.makeup;
  if (x.reply && Array.isArray(t.choice)) out.choice = t.choice.map((c, i) => (x.reply[i] ? { ...c, reply: x.reply[i] } : c));
  if (x.distance) out.distance = x.distance;
  if (x.doing) out.lifeDoing = x.doing;
  if (x.lv) out.lifeLv = x.lv;
  if (x.similar) out.similar = x.similar;
  return out;
};
// 一度作ったら使い回す(印が変わったら作り直す)
const assistantPeerTalkListCache = { on: null, list: null };
const assistantPeerTalkList = () => {
  const raw = (typeof ASSISTANT_PEER_TALKS !== 'undefined' && Array.isArray(ASSISTANT_PEER_TALKS)) ? ASSISTANT_PEER_TALKS : [];
  const on = assistantPeerLifeOn();
  if (!on) return raw;
  if (assistantPeerTalkListCache.on !== on || !assistantPeerTalkListCache.list) { assistantPeerTalkListCache.on = on; assistantPeerTalkListCache.list = raw.map(assistantPeerRewrite); }
  return assistantPeerTalkListCache.list;
};
// ③ ミニイベント・けんか/仲直り・3人の掛け合いを、掛け合いと同じ形(kind 付き)にして返す。一度作ったら使い回す
let assistantPeerExtraCache = null;
let assistantPeerExtraCacheOn = null;
const assistantPeerExtraTalks = () => {
  const on = assistantPeerLifeOn();
  if (assistantPeerExtraCache && assistantPeerExtraCacheOn === on) return assistantPeerExtraCache;
  const events = (typeof ASSISTANT_PEER_EVENTS !== 'undefined' ? ASSISTANT_PEER_EVENTS : []).map(assistantPeerRewrite).map(t => ({ ...t, pair: [...t.pair].sort(), kind: 'event', lv: t.lv || (typeof ASSISTANT_PEER_EVENT_LV !== 'undefined' ? ASSISTANT_PEER_EVENT_LV : 3), scene: 'any' }));
  // けんか・仲直りは 56-assistant-life-rel.jsx の1つの表から(段10。前からの言い合い・助手たちの今の言い合い・原因つきのけんか)
  const quarrels = typeof assistantLifeRelQuarrels === 'function' ? assistantLifeRelQuarrels(on) : [];
  const trios = (typeof ASSISTANT_PEER_TRIO_TALKS !== 'undefined' ? ASSISTANT_PEER_TRIO_TALKS : []).map(assistantPeerRewrite).map(t => ({ ...t, kind: 'trio', lv: 1, scene: 'any' }));
  assistantPeerExtraCache = { events, quarrels, trios };
  assistantPeerExtraCacheOn = on;
  return assistantPeerExtraCache;
};
// 思い出アルバムで見返せるもの全部(2人の掛け合い・ミニイベント・けんか/仲直り・3人の掛け合い)。印が真なら助手たちの今の2人・3人の台本も
const assistantPeerAllTalks = () => {
  const x = assistantPeerExtraTalks();
  const life = assistantPeerLifeOn() && typeof assistantLifeAlbumTalks === 'function' ? assistantLifeAlbumTalks() : [];
  return [...assistantPeerTalkList(), ...x.events, ...x.quarrels, ...x.trios, ...life];
};
// 掛け合いに出る助手(2人か3人)
const assistantPeerMembers = (t) => (t && Array.isArray(t.trio) ? t.trio : (t && Array.isArray(t.pair) ? t.pair : []));
// その掛け合いに出る助手どうしのペア(3人なら3組)
const assistantPeerPairsOf = (t) => {
  const m = assistantPeerMembers(t);
  const out = [];
  for (let i = 0; i < m.length; i++) for (let j = i + 1; j < m.length; j++) out.push([m[i], m[j]]);
  return out;
};
const assistantPeerLevelOf = (points) => (typeof assistantPeerBondLevel === 'function') ? assistantPeerBondLevel(points) : 1;

const normalizeAssistantPeerBond = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) {
    const n = Math.floor(Number(v));
    if (/^[a-z]+-[a-z]+$/.test(k) && Number.isFinite(n) && n > 0) out[k] = Math.min(n, 99999);
  }
  return out;
};
const normalizeAssistantPeerBondDay = (raw) => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.day !== 'string') return { day: null, got: {} };
  const got = {};
  if (raw.got && typeof raw.got === 'object' && !Array.isArray(raw.got)) {
    for (const [pair, acts] of Object.entries(raw.got)) {
      if (!acts || typeof acts !== 'object' || Array.isArray(acts)) continue;
      const one = {};
      for (const [a, v] of Object.entries(acts)) { const n = Math.floor(Number(v)); if (Number.isFinite(n) && n > 0) one[a] = n; }
      got[pair] = one;
    }
  }
  return { day: raw.day, got };
};
const normalizeAssistantPeerTalkLog = (raw) => (Array.isArray(raw) ? raw : [])
  .filter(x => x && typeof x.id === 'string').map(x => ({ id: x.id, at: Number.isFinite(x.at) ? x.at : 0 })).slice(-ASSISTANT_PEER_TALK_LOG_MAX);
const normalizeAssistantPeerTalkDay = (raw) => {
  const ok = raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.day === 'string';
  const n = (v) => (Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  return ok ? { day: raw.day, home: n(raw.home), other: n(raw.other) } : { day: null, home: 0, other: 0 };
};
const normalizeAssistantPeerSpecialSeen = (raw) => (Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : []);
const normalizeAssistantPeerDaily = (raw) => {
  const n = (v) => (Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { day: null, pair: null, seen: 0, done: false, lastDay: null, streak: 0 };
  return { day: typeof raw.day === 'string' ? raw.day : null, pair: typeof raw.pair === 'string' && /^[a-z]+-[a-z]+$/.test(raw.pair) ? raw.pair : null,
    seen: n(raw.seen), done: raw.done === true, lastDay: typeof raw.lastDay === 'string' ? raw.lastDay : null, streak: n(raw.streak) };
};
const normalizeAssistantPeerChoice = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) if (typeof k === 'string' && Number.isInteger(v) && v >= 0 && v < 3) out[k] = v;
  return out;
};
const normalizeAssistantPeerGift = (raw) => {
  const ok = raw && typeof raw === 'object' && !Array.isArray(raw) && typeof raw.day === 'string';
  const pk = (v) => (typeof v === 'string' && /^[a-z]+-[a-z]+$/.test(v) ? v : null);
  return ok ? { day: raw.day, gift: pk(raw.gift), token: pk(raw.token) } : { day: null, gift: null, token: null };
};
const normalizeAssistantPeerQuarrel = (raw) => {
  const ok = raw && typeof raw === 'object' && !Array.isArray(raw);
  const p = ok && raw.pending && typeof raw.pending === 'object' && typeof raw.pending.id === 'string' && typeof raw.pending.pair === 'string' && /^[a-z]+-[a-z]+$/.test(raw.pending.pair)
    ? { id: raw.pending.id, pair: raw.pending.pair, at: Number.isFinite(raw.pending.at) ? raw.pending.at : 0 } : null;
  return { pending: p, done: ok && Array.isArray(raw.done) ? [...new Set(raw.done.filter(x => typeof x === 'string'))].slice(0, 100) : [] };
};
const normalizeAssistantPeerPlay = (raw) => ({ pair: raw && typeof raw === 'object' && typeof raw.pair === 'string' && /^[a-z]+-[a-z]+$/.test(raw.pair) ? raw.pair : null });
const normalizeAssistantPeerAlbum = (raw) => {
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  for (const [k, v] of Object.entries(raw)) if (/^[a-z]+-[a-z]+$/.test(k) && Array.isArray(v)) out[k] = [...new Set(v.filter(x => typeof x === 'string'))].slice(0, 200);
  return out;
};
// API 版で作った掛け合い。形の崩れたものは捨てる(ゲームは {c} だけを置きかえる)
const normalizeAssistantPeerGen = (raw) => {
  const empty = { day: null, asked: 0, talks: [] };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || typeof raw.day !== 'string') return empty;
  const ids = typeof ASSISTANT_PEER_CALLS !== 'undefined' ? Object.keys(ASSISTANT_PEER_CALLS) : [];
  const talks = (Array.isArray(raw.talks) ? raw.talks : []).filter(t => t && typeof t.id === 'string' && Array.isArray(t.pair) && t.pair.length === 2
    && t.pair.every(id => ids.includes(id)) && t.pair[0] !== t.pair[1] && Array.isArray(t.lines) && t.lines.length >= 2 && t.lines.length <= 4
    && t.lines.every(l => l && t.pair.includes(l.who) && ASSISTANT_PEER_GEN_EXPRESSIONS.includes(l.e) && typeof l.t === 'string' && l.t.length > 0 && l.t.length <= 80 && !/[{}]/.test(l.t.replace(/\{c\}|\{name\}/g, ''))))
    .slice(0, 16).map(t => ({ id: t.id, pair: [...t.pair].sort(), lv: 1, scene: 'any', gen: true, lines: t.lines.map(l => ({ who: l.who, e: l.e, t: l.t })) }));
  return { day: raw.day, asked: Number.isFinite(raw.asked) ? Math.max(0, Math.floor(raw.asked)) : 0, talks };
};

// 待っている会話。壊れた物・知らない助手の物は捨てる(既定は空)
const normalizeAssistantPeerHomeWait = (raw) => {
  const ids = typeof ASSISTANT_PEER_CALLS !== 'undefined' ? Object.keys(ASSISTANT_PEER_CALLS) : [];
  const linesOk = (l) => Array.isArray(l) && l.length > 0 && l.every(x => x && ids.includes(x.who) && typeof x.t === 'string' && x.t);
  const ok = (x) => {
    const t = x && x.talk;
    if (!t || typeof t !== 'object' || typeof t.id !== 'string' || !linesOk(t.lines)) return false;
    const ms = t.kind === 'trio' ? t.trio : t.pair;
    if (!Array.isArray(ms) || ms.length !== (t.kind === 'trio' ? 3 : 2) || !ms.every(id => ids.includes(id))) return false;
    return t.choice == null || (Array.isArray(t.choice) && t.choice.every(c => c && typeof c.label === 'string' && linesOk(c.reply)));
  };
  const list = (Array.isArray(raw) ? raw : []).filter(ok).map(x => ({ talk: x.talk, special: x.special === true, reaction: x.reaction === true, ...(x.paid === true ? { paid: true } : {}) }));
  const talks = list.filter((x, i) => !x.reaction && list.findIndex(y => !y.reaction && y.talk.id === x.talk.id) === i);
  return [list.find(x => x.reaction), ...talks.slice(-ASSISTANT_PEER_HOME_WAIT_MAX)].filter(Boolean);
};
const assistantPeerHomeWaitSave = (homeWait) => { ASSISTANT_PEER_STORE.set({ homeWait }); try { storeSet(ASSISTANT_PEER_HOME_WAIT_KEY, homeWait, false); } catch {} };
// 見終わった会話を待ちから外す。返事を選んだ会話は、その時に外す(返事の点はその場で入るので、残すと2回入る)
const assistantPeerHomeWaitDrop = (id) => { const now = ASSISTANT_PEER_STORE.state.homeWait || [], next = now.filter(x => x.talk.id !== id); if (next.length !== now.length) assistantPeerHomeWaitSave(next); };
// 遊びのあとのひとことは新しい物に入れ替える。会話は後ろへ足す(古い順に見る)
const assistantPeerHomeWaitAdd = (entry) => { const now = ASSISTANT_PEER_STORE.state.homeWait || []; assistantPeerHomeWaitSave(normalizeAssistantPeerHomeWait(entry.reaction ? [entry, ...now] : [...now, entry])); };

// ---------- 置き場(どの画面からも同じものを見る) ----------
const ASSISTANT_PEER_STORE = {
  state: { loaded: false, bond: {}, bondDay: { day: null, got: {} }, log: [], talkDay: { day: null, home: 0, other: 0 }, special: [], gen: { day: null, asked: 0, talks: [] },
    daily: { day: null, pair: null, seen: 0, done: false, lastDay: null, streak: 0 }, choice: {}, album: {},
    gift: { day: null, gift: null, token: null }, play: { pair: null }, playNote: null, lastShownAt: 0,
    quarrel: { pending: null, done: [] }, special2: [], homeWait: [] },
  loading: null,
  listeners: new Set(),
  emit() { for (const fn of this.listeners) { try { fn(this.state); } catch {} } },
  set(patch) { this.state = { ...this.state, ...patch }; this.emit(); },
  load() {
    if (this.state.loaded) return Promise.resolve(this.state);
    if (this.loading) return this.loading;
    this.loading = (async () => {
      const [bond, bondDay, log, talkDay, special, gen, daily, choice, album, gift, play, quarrel, special2, homeWait] = await Promise.all([
        storeGet(ASSISTANT_PEER_BOND_STORE_KEY, {}, false), storeGet(ASSISTANT_PEER_BOND_DAY_KEY, null, false),
        storeGet(ASSISTANT_PEER_TALK_LOG_KEY, [], false), storeGet(ASSISTANT_PEER_TALK_DAY_KEY, null, false),
        storeGet(ASSISTANT_PEER_SPECIAL_SEEN_KEY, [], false), storeGet(ASSISTANT_PEER_TALK_GEN_KEY, null, false),
        storeGet(ASSISTANT_PEER_DAILY_KEY, null, false), storeGet(ASSISTANT_PEER_CHOICE_KEY, {}, false), storeGet(ASSISTANT_PEER_ALBUM_KEY, {}, false),
        storeGet(ASSISTANT_PEER_GIFT_KEY, null, false), storeGet(ASSISTANT_PEER_PLAY_KEY, null, false),
        storeGet(ASSISTANT_PEER_QUARREL_KEY, null, false), storeGet(ASSISTANT_PEER_SPECIAL2_SEEN_KEY, [], false),
        storeGet(ASSISTANT_PEER_HOME_WAIT_KEY, [], false),
      ].map(p => Promise.resolve(p).catch(() => null)));
      this.set({ loaded: true, bond: normalizeAssistantPeerBond(bond), bondDay: normalizeAssistantPeerBondDay(bondDay),
        log: normalizeAssistantPeerTalkLog(log), talkDay: normalizeAssistantPeerTalkDay(talkDay), special: normalizeAssistantPeerSpecialSeen(special), gen: normalizeAssistantPeerGen(gen),
        daily: normalizeAssistantPeerDaily(daily), choice: normalizeAssistantPeerChoice(choice), album: normalizeAssistantPeerAlbum(album),
        gift: normalizeAssistantPeerGift(gift), play: normalizeAssistantPeerPlay(play),
        quarrel: normalizeAssistantPeerQuarrel(quarrel), special2: normalizeAssistantPeerSpecialSeen(special2), homeWait: normalizeAssistantPeerHomeWait(homeWait) });
      return this.state;
    })();
    return this.loading;
  },
};
const useAssistantPeerState = () => {
  const [st, setSt] = React.useState(ASSISTANT_PEER_STORE.state);
  React.useEffect(() => {
    ASSISTANT_PEER_STORE.listeners.add(setSt);
    ASSISTANT_PEER_STORE.load().then(s => setSt(s)).catch(() => {});
    return () => { ASSISTANT_PEER_STORE.listeners.delete(setSt); };
  }, []);
  return st;
};
const assistantPeerPoints = (st, a, b) => (st && st.bond && st.bond[assistantPeerPairKey(a, b)]) || 0;
const assistantPeerLevel = (st, a, b) => assistantPeerLevelOf(assistantPeerPoints(st, a, b));

// ---------- 仲良し度を上げる ----------
// 渡された状態から次の状態を作るだけ(保存しない)。検査からも呼べるように分けてある
// opts … 助手たちの今のにぎわい(56-assistant-life.jsx の assistantLifeGainOpts)。{ mult, cap } で1回の量と1日の上限が変わる。無ければ今のまま
const assistantPeerGainState = (st, a, b, action, day, opts = null) => {
  const actions = (typeof ASSISTANT_PEER_BOND_ACTIONS !== 'undefined' && ASSISTANT_PEER_BOND_ACTIONS) || {};
  const act = actions[action];
  if (!act || !a || !b || a === b) return { st, gained: 0 };
  const pair = assistantPeerPairKey(a, b);
  const bondDay = st.bondDay && st.bondDay.day === day ? st.bondDay : { day, got: {} };
  const got = { ...(bondDay.got[pair] || {}) };
  const usedAct = got[action] || 0;
  const pairMax = (opts && Number.isFinite(opts.cap)) ? opts.cap : ((typeof ASSISTANT_PEER_BOND_DAILY_MAX !== 'undefined' && ASSISTANT_PEER_BOND_DAILY_MAX) || 20);
  // にぎわいの倍率は、ふだんの行動だけに掛ける(差し入れ・しるし・今日のペアなど決まった量のものはそのまま)
  const mult = (opts && Number.isFinite(opts.mult) && !act.uncapped) ? opts.mult : 1;
  // 1回ぶんを呼ぶ側が決める行動(助手ライフの道具は好みで量が変わる)。その行動の1回の上限(act.amount)は超えない
  const amount = Math.round((opts && Number.isFinite(opts.amount) ? Math.min(opts.amount, act.amount) : act.amount) * mult);
  const actMax = Math.round(act.dailyMax * mult);
  // uncapped の行動(今日のペア・続けてログイン)はペアごとの1日の合計に数えず、合計の上限でも止めない
  const usedCapped = Object.entries(got).filter(([k]) => !(actions[k] && actions[k].uncapped)).reduce((s, [, v]) => s + v, 0);
  const gain = Math.max(0, Math.min(amount, actMax - usedAct, act.uncapped ? Infinity : pairMax - usedCapped));
  if (gain <= 0) return { st, gained: 0 };
  got[action] = usedAct + gain;
  const before = st.bond[pair] || 0;
  return {
    st: { ...st, bond: { ...st.bond, [pair]: before + gain }, bondDay: { day, got: { ...bondDay.got, [pair]: got } } },
    gained: gain, pair, levelBefore: assistantPeerLevelOf(before), levelAfter: assistantPeerLevelOf(before + gain),
  };
};
const assistantPeerSaveBond = () => {
  const st = ASSISTANT_PEER_STORE.state;
  try { storeSet(ASSISTANT_PEER_BOND_STORE_KEY, st.bond, false); storeSet(ASSISTANT_PEER_BOND_DAY_KEY, st.bondDay, false); } catch {}
};
// 2人の仲良し度を上げる。上がった結果を返す(上がらなければ gained:0)
const assistantPeerGain = async (a, b, action, amount = null) => {
  if (!assistantPeerEnabled()) return { gained: 0 };
  await ASSISTANT_PEER_STORE.load();
  // 助手たちの今(公開の印 assistantLife)が真なら、その日のにぎわいの段で仲良くなり方が変わる
  if (typeof assistantLifeEnabled === 'function' && assistantLifeEnabled()) { try { await ASSISTANT_LIFE_STORE.load(); } catch {} }
  const opts = typeof assistantLifeGainOptsNow === 'function' ? assistantLifeGainOptsNow() : null;
  const r = assistantPeerGainState(ASSISTANT_PEER_STORE.state, a, b, action, assistantPeerDayKey(), Number.isFinite(amount) ? { ...(opts || {}), amount } : opts);
  if (r.gained > 0) { ASSISTANT_PEER_STORE.set(r.st); assistantPeerSaveBond(); }
  // 友情Lv が上がった演出(44-growth-fx.jsx)。どの道で上がっても、ここ1か所から呼ぶ。道具のときは道具の演出の中で見せるので呼ばない。
  //   助手たちの今(印 assistantLife)の公開と一緒に出す。見た目だけ(保存・計算は触らない)
  if (r.gained > 0 && r.levelAfter > r.levelBefore && action !== 'gift' && action !== 'token' && action !== 'lifeItem' && assistantPeerLifeOn() && typeof growthFxPeerLevel === 'function') {
    try { growthFxPeerLevel({ pair: [a, b], levelBefore: r.levelBefore, levelAfter: r.levelAfter }); } catch {}
  }
  return r;
};
// お話を最後まで見たとき(60-app.jsx のお話の finish)。出た助手のペアぜんぶ
const assistantPeerGainStory = (ids) => {
  const list = [...new Set((ids || []).map(id => String(id || '').split('@')[0]))]
    .filter(id => typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS[id]);
  (async () => { for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) await assistantPeerGain(list[i], list[j], 'story'); })();
};
// 助手を切り替えたとき(60-app.jsx の chooseAssistant)。前の助手と次の助手のペア
const assistantPeerGainSwitch = (prev, next) => { if (prev && next && prev !== next) void assistantPeerGain(prev, next, 'switch'); };

// ---------- プレイヤーと助手の親密度(2026-11-07 社長「助手の親密度を上げる何かがもっとほしい」) ----------
// 60-app.jsx が addAssistantBondFor(助手id, 行動) を渡しておく。行動は data/assistants.js の ASSISTANT_BOND_ACTIONS の peer*
let assistantPeerPlayerBondAdder = null;
const assistantPeerSetPlayerBondAdder = (fn) => { assistantPeerPlayerBondAdder = typeof fn === 'function' ? fn : null; };
// 台本の {name} を、話している助手がプレイヤーを呼ぶ呼び方にする(60-app.jsx が assistantCallName を渡す)。渡される前は「あなた」
let assistantPeerPlayerCaller = null;
const assistantPeerSetPlayerCaller = (fn) => { assistantPeerPlayerCaller = typeof fn === 'function' ? fn : null; };
const assistantPeerPlayerCall = (who) => { try { const c = assistantPeerPlayerCaller ? assistantPeerPlayerCaller(who) : ''; return c || 'あなた'; } catch { return 'あなた'; } };
// amount … 1回ぶんを呼ぶ側が決めるとき(助手ライフの見守るは約75%。行動の1回ぶんは超えない)。null は今までどおり
const assistantPeerAddPlayerBond = (ids, action, amount = null) => {
  if (!assistantPeerEnabled() || !assistantPeerPlayerBondAdder) return;
  for (const id of [...new Set(ids || [])]) { try { if (Number.isFinite(amount)) assistantPeerPlayerBondAdder(id, action, amount); else assistantPeerPlayerBondAdder(id, action); } catch {} }
};

// ---------- その日の出来事(台本の when) ----------
// today … その日の遊び方 { battles, clears, enhances }(60-app.jsx がミッションの数から渡す)。streak … 続けてログインした日数
const assistantPeerWhenOk = (when, { now = Date.now(), today = {}, streak = 0 } = {}) => {
  if (!when) return true;
  const d = new Date(Number(now) + 9 * 3600000); // 日本時間
  const h = d.getUTCHours(), m = d.getUTCMonth() + 1, day = d.getUTCDate();
  switch (when) {
    case 'morning': return h >= 5 && h <= 10;
    case 'night': return h >= 21 || h <= 4;
    case 'winter': return m === 12 || m <= 2;
    case 'christmas': return m === 12 && day >= 20 && day <= 25;
    case 'newyear': return m === 1 && day <= 7;
    case 'battle': return (Number(today.battles) || 0) > 0;
    case 'clear': return (Number(today.clears) || 0) > 0;
    case 'enhance': return (Number(today.enhances) || 0) > 0;
    case 'streak': return streak >= 3;
    default: return false;
  }
};

// ---------- 今日のペア ----------
// その日に会った助手のペアから1組を決める(日付から決まるので、同じ日はだれでも同じ組。会った助手が違えば変わる)
const assistantPeerDayBefore = (day) => new Date(Date.parse(`${day}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
const assistantPeerTodayPairOf = (metIds, day) => {
  const ids = [...new Set(metIds || [])].filter(id => typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS[id]).sort();
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push(`${ids[i]}-${ids[j]}`);
  if (!pairs.length) return null;
  let h = 0;
  for (const ch of String(day)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pairs[h % pairs.length];
};
// その日はじめてなら、今日のペアを決め、続けてログインした日数を数える。2日以上続いたら今日のペアに +2
const assistantPeerEnsureDaily = (metIds, now = Date.now()) => {
  if (!assistantPeerEnabled() || assistantPeerLifeOn()) return null;
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey(now);
  if (st.daily.day === day && st.daily.pair) return st.daily;
  const pair = assistantPeerTodayPairOf(metIds, day);
  if (!pair) return null;
  const streak = st.daily.lastDay === assistantPeerDayBefore(day) ? st.daily.streak + 1 : 1;
  const daily = { day, pair, seen: 0, done: false, lastDay: day, streak };
  ASSISTANT_PEER_STORE.set({ daily });
  try { storeSet(ASSISTANT_PEER_DAILY_KEY, daily, false); } catch {}
  if (streak >= 2) { const [a, b] = pair.split('-'); void assistantPeerGain(a, b, 'streak'); }
  return daily;
};
// 今日のペアの掛け合いを見た(返事をした)。達成したら { done:true } を返す
const assistantPeerDailyProgress = async (talk) => {
  // 3人の掛け合い・けんかは今日のペアに数えない
  if (!talk || !Array.isArray(talk.pair) || talk.kind === 'trio' || talk.kind === 'quarrel') return { done: false };
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey();
  const pair = assistantPeerPairKey(talk.pair[0], talk.pair[1]);
  if (st.daily.day !== day || st.daily.pair !== pair || st.daily.done) return { done: false };
  const seen = st.daily.seen + 1;
  const done = seen >= ASSISTANT_PEER_DAILY_GOAL;
  const daily = { ...st.daily, seen, done };
  ASSISTANT_PEER_STORE.set({ daily });
  try { storeSet(ASSISTANT_PEER_DAILY_KEY, daily, false); } catch {}
  if (done) {
    await assistantPeerGain(talk.pair[0], talk.pair[1], 'daily');
    assistantPeerAddPlayerBond(talk.pair, 'peerDaily');
  }
  return { done, seen };
};
// 思い出アルバムに入れる(台本だけ。API 版で作ったものは見返せないので入れない)。3人の掛け合いは3組のペアそれぞれに入れる
const assistantPeerAlbumAdd = (talk) => {
  if (!talk || talk.gen) return;
  const st = ASSISTANT_PEER_STORE.state;
  const album = { ...st.album };
  let changed = false;
  for (const [a, b] of assistantPeerPairsOf(talk)) {
    const pair = assistantPeerPairKey(a, b);
    const list = album[pair] || [];
    if (list.includes(talk.id)) continue;
    album[pair] = [...list, talk.id];
    changed = true;
  }
  if (!changed) return;
  ASSISTANT_PEER_STORE.set({ album });
  try { storeSet(ASSISTANT_PEER_ALBUM_KEY, album, false); } catch {}
};
const assistantPeerSaveChoice = (talkId, index) => {
  const choice = { ...ASSISTANT_PEER_STORE.state.choice, [talkId]: index };
  ASSISTANT_PEER_STORE.set({ choice });
  try { storeSet(ASSISTANT_PEER_CHOICE_KEY, choice, false); } catch {}
};

// ---------- ② 差し入れ・友情のしるし・ペアで遊ぶ ----------
// 2人のひとこと(ASSISTANT_PEER_REACTIONS)を、掛け合いの形にして返す(見返しと同じ流れで流す。何も増やさない)
const assistantPeerReactionTalk = (kind, pair) => {
  const R = typeof ASSISTANT_PEER_REACTIONS !== 'undefined' ? ASSISTANT_PEER_REACTIONS : {};
  const [a, b] = pair;
  const RW = assistantPeerLifeOn() && typeof ASSISTANT_PEER_REACTION_REWRITES !== 'undefined' ? ASSISTANT_PEER_REACTION_REWRITES : {};
  const pickR = (who) => (RW[who] && RW[who][kind]) || (R[who] && R[who][kind]) || null;
  const line = (who) => (pickR(who) ? { who, e: pickR(who).e, t: pickR(who).t } : null);
  const lines = [line(a), line(b)].filter(Boolean);
  return lines.length === 2 ? { id: `react-${kind}-${assistantPeerPairKey(a, b)}`, pair: [a, b], lv: 1, scene: 'any', reaction: kind, lines } : null;
};
// 今日その品物をまだ使っていないか(差し入れ・友情のしるしは、それぞれ全体で1日1回)
const assistantPeerItemUsedToday = (st, kind, now = Date.now()) => {
  const g = st.gift;
  return !!(g && g.day === assistantPeerDayKey(now) && g[kind]);
};
// 品物を使った(持ち物はもう1個減らしてある)。仲良し度を上げ、2人のひとことの掛け合いを返す
// 助手ライフ(印 assistantLife)が真なら、道具は10種類・2人の好みで上がる量が変わる(56-assistant-life-gifts.jsx・2026-11-08 社長)。
//   同じ道具は1日1回・合わせて1日3回。🧺🤝 は前のキー(mh_assistant_peer_gift_v1)にも書く(前の版と同じ日に二重に使えないように)
const assistantPeerUseItem = async (kind, pair) => {
  const lifeGifts = assistantPeerLifeOn() && typeof assistantLifeGiftOf === 'function';
  const old = kind === 'gift' || kind === 'token';
  if (!assistantPeerEnabled() || !Array.isArray(pair) || pair.length !== 2 || pair[0] === pair[1]) return null;
  if (!old && !(lifeGifts && assistantLifeGiftOf(kind))) return null;
  await ASSISTANT_PEER_STORE.load();
  if (lifeGifts) { await ASSISTANT_LIFE_GIFT_STORE.load(); if (assistantLifeGiftReason(kind, ASSISTANT_PEER_STORE.state, 1)) return null; }
  else if (assistantPeerItemUsedToday(ASSISTANT_PEER_STORE.state, kind)) return null;
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey();
  if (old) {
    const g = st.gift && st.gift.day === day ? st.gift : { day, gift: null, token: null };
    const next = { ...g, [kind]: assistantPeerPairKey(pair[0], pair[1]) };
    ASSISTANT_PEER_STORE.set({ gift: next });
    try { storeSet(ASSISTANT_PEER_GIFT_KEY, next, false); } catch {}
  }
  const pointsBefore = assistantPeerPoints(ASSISTANT_PEER_STORE.state, pair[0], pair[1]);
  let r, playerGains, likes = null, bondBefore = [], bondAfter = [];
  if (lifeGifts) {
    const amt = assistantLifeGiftAmounts(kind, pair);
    likes = amt.likes;
    r = await assistantPeerGain(pair[0], pair[1], 'lifeItem', amt.peer);
    playerGains = amt.player;
    const bondPts = () => pair.map(id => (typeof assistantLifeBondPointsOf === 'function' ? assistantLifeBondPointsOf(id) : null));
    bondBefore = bondPts();
    pair.forEach((id, i) => { if (assistantPeerPlayerBondAdder) { try { assistantPeerPlayerBondAdder(id, 'lifeGift', amt.player[i]); } catch {} } });
    bondAfter = bondPts();
    await assistantLifeGiftRecord(kind, pair);
  } else {
    r = await assistantPeerGain(pair[0], pair[1], kind);
    assistantPeerAddPlayerBond(pair, kind === 'gift' ? 'peerGift' : 'peerToken');
    const pa = typeof ASSISTANT_BOND_ACTIONS !== 'undefined' && ASSISTANT_BOND_ACTIONS[kind === 'gift' ? 'peerGift' : 'peerToken'];
    playerGains = [pa ? pa.amount : 0, pa ? pa.amount : 0];
  }
  // 品物を渡した演出(44-growth-fx.jsx)。名前と絵は演出の側が持ち物の表から取る。好みは1人ずつ(likes)
  // 助手ライフで裏クイックが回っているあいだは、全面の演出はためられて、助手ライフを閉じるまで出ない(44-growth-fx の GROWTH_FX_HOLD_SHEET_SELECTOR)。
  //   贈ったのはその場の操作なので、そのときはすぐ出る小さな札で「2人の友情Lv」と「2人それぞれとの仲良し度」を出す
  //   (2026-11-09 社長「ここで親密度上がる演出なかったよ」。演出の部品と置き場所は触らない)
  const quickLive = typeof document !== 'undefined' && !!document.querySelector('[data-life-quick-run="live"]');
  if (assistantPeerLifeOn() && quickLive && lifeGifts && typeof growthFxPush === 'function') {
    const after = pointsBefore + ((r && r.gained) || 0);
    try {
      if (after > pointsBefore) growthFxPush({ tier: 'small', kind: 'friend', who: assistantPeerPairKey(pair[0], pair[1]), name: pair.map(id => (assistantById(id) || {}).name || id).join('・'),
        gain: after - pointsBefore, pctFrom: typeof growthFxPeerPct === 'function' ? growthFxPeerPct(pointsBefore) : 0, pctTo: typeof growthFxPeerPct === 'function' ? growthFxPeerPct(after) : 100 });
      if (typeof growthFxPeerLevel === 'function') growthFxPeerLevel({ pair: [...pair], levelBefore: assistantPeerLevelOf(pointsBefore), levelAfter: assistantPeerLevelOf(after) });
      pair.forEach((id, i) => { if (typeof growthFxAssistantBond === 'function' && Number.isFinite(bondBefore[i]) && Number.isFinite(bondAfter[i])) growthFxAssistantBond(id, bondBefore[i], bondAfter[i]); });
    } catch {}
  } else if (assistantPeerLifeOn() && typeof growthFxPeerItem === 'function') {
    const after = pointsBefore + ((r && r.gained) || 0);
    const reaction = likes ? (likes.includes('like') && !likes.includes('bad') ? 'like' : likes.includes('bad') && !likes.includes('like') ? 'dislike' : null) : null;
    const itemId = lifeGifts ? assistantLifeGiftOf(kind).itemId : ASSISTANT_PEER_ITEM_IDS[kind];
    try { growthFxPeerItem({ pair: [...pair], itemId, pointsBefore, pointsAfter: after,
      levelBefore: assistantPeerLevelOf(pointsBefore), levelAfter: assistantPeerLevelOf(after), reaction, playerGain: Math.max(...playerGains),
      playerGains, likes }); } catch {}
  }
  // 助手たちの今: もらった2人はしばらくごきげんで、一緒に過ごしやすい
  if (typeof assistantLifeNote === 'function') void assistantLifeNote('gift', { pair: assistantPeerPairKey(pair[0], pair[1]) });
  if (typeof assistantLifeAddPlay === 'function') void assistantLifeAddPlay('peer');
  // けんか中の2人に道具を贈る → その場で仲直り(56-assistant-life-rel.jsx)。仲直りでなければ道具のひとこと
  const mend = typeof assistantLifeRelOnGift === 'function' ? await assistantLifeRelOnGift(kind, pair) : null;
  return mend || (lifeGifts ? assistantLifeGiftTalk(kind, pair) : assistantPeerReactionTalk(kind, pair));
};
// 遊びに連れていくペアを決める(null でやめる)
const assistantPeerSetPlayPair = (pair) => {
  const play = { pair: Array.isArray(pair) && pair.length === 2 ? assistantPeerPairKey(pair[0], pair[1]) : null };
  ASSISTANT_PEER_STORE.set({ play });
  try { storeSet(ASSISTANT_PEER_PLAY_KEY, play, false); } catch {}
};
// ビート・バトル・カードを1回遊び終えた(60-app.jsx と 84-screen-card-battle.jsx から呼ぶ)。連れていくペアがいれば2人が上がり、
// 次に掛け合いを出せる画面で2人がひとこと言う
const assistantPeerOnPlay = async (kind) => {
  if (!assistantPeerEnabled()) return;
  // 助手たちの今: 遊んだ量でにぎわいがたまる(印が偽なら何もしない)
  if (typeof assistantLifeAddPlay === 'function') void assistantLifeAddPlay(kind);
  await ASSISTANT_PEER_STORE.load();
  const pk = ASSISTANT_PEER_STORE.state.play && ASSISTANT_PEER_STORE.state.play.pair;
  if (!pk) return;
  const pair = pk.split('-');
  const r = await assistantPeerGain(pair[0], pair[1], 'play');
  assistantPeerAddPlayerBond(pair, 'peerPlay');
  if (r && r.gained > 0) ASSISTANT_PEER_STORE.set({ playNote: { pair, kind } });
};

// ---------- 掛け合いを選ぶ ----------
// metIds … 会った助手(選べる助手)。selectedId … いま一緒にいる助手(その助手が入るペアを出やすくする)
// 返すのは { talk, special } か null。rand は検査から決めた値を渡せる
// HOME では、割合や1日の数に関係なく、次の順で先に流す: けんかのあとの仲直り → Lv5 の特別なお話 → Lv10 の2本目の特別なお話
const assistantPeerPickTalk = (st, { scene, metIds, selectedId, now = Date.now(), rand = Math.random, today = {} }) => {
  const met = new Set(metIds || []);
  const whenCtx = { now, today, streak: (st.daily && st.daily.streak) || 0 };
  const ok = (t) => t && assistantPeerMembers(t).length >= 2 && assistantPeerMembers(t).every(id => met.has(id)) && assistantPeerWhenOk(t.when, whenCtx);
  const all = assistantPeerTalkList().filter(ok);
  const extra = assistantPeerExtraTalks();
  const lvOf = (t) => assistantPeerLevel(st, t.pair[0], t.pair[1]);
  const quarrel = st.quarrel || { pending: null, done: [] };
  const lifeOn = assistantPeerLifeOn();
  // 助手たちの今: いま一緒に過ごしている顔ぶれ(56-assistant-life.jsx の様子)
  const lifeGroups = (lifeOn && typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state.life && ASSISTANT_LIFE_STORE.state.life.groups) || [];
  const together = (ms) => lifeGroups.some(g => ms.every(id => g.ids.includes(id)));
  if (scene === 'home') {
    // けんかを見たあと、次に HOME を開いたとき(続けて流さない間をあけて)仲直りを流す。
    //   助手たちの今では、2人がまた一緒に過ごしているとき(引き合わせた・自然に戻った)だけ
    if (quarrel.pending && now - (quarrel.pending.at || 0) >= ASSISTANT_PEER_TALK_GAP_MS && (!lifeOn || together(String(quarrel.pending.pair || '').split('-')))) {
      const mk = extra.quarrels.find(t => t.kind === 'makeup' && t.quarrelId === quarrel.pending.id);
      if (mk && ok(mk)) return { talk: mk, special: false };
    }
    const sp = all.find(t => t.special && (t.lv || 5) < 10 && lvOf(t) >= 5 && !st.special.includes(assistantPeerPairKey(t.pair[0], t.pair[1])));
    if (sp) return { talk: sp, special: true };
    const sp2 = all.find(t => t.special && (t.lv || 5) >= 10 && lvOf(t) >= t.lv && (st.special2 || []).indexOf(assistantPeerPairKey(t.pair[0], t.pair[1])) < 0);
    if (sp2) return { talk: sp2, special: true };
  }
  const day = assistantPeerDayKey(now);
  const td = st.talkDay.day === day ? st.talkDay : { day, home: 0, other: 0 };
  const isHome = scene === 'home';
  if (isHome ? td.home >= ASSISTANT_PEER_TALK_HOME_MAX : td.other >= ASSISTANT_PEER_TALK_OTHER_MAX) return null;
  if (now - (st.lastShownAt || 0) < ASSISTANT_PEER_TALK_GAP_MS) return null;
  if (rand() >= (isHome ? ASSISTANT_PEER_TALK_RATE.home : ASSISTANT_PEER_TALK_RATE.other)) return null;
  // API 版で作ったその日の掛け合い(まだ見ていないもの)を、HOME では台本より先に出す(6割)
  if (isHome && st.gen && st.gen.day === day) {
    const seen = st.log.map(x => x.id);
    const gen = st.gen.talks.filter(t => ok(t) && !seen.includes(t.id));
    if (gen.length && rand() < ASSISTANT_PEER_GEN_RATE) {
      const mine = gen.filter(t => t.pair.includes(selectedId));
      return { talk: (mine.length ? mine : gen)[0], special: false };
    }
  }
  // 助手たちの今: いま一緒にいる顔ぶれの、様子に合う台本(7割5分)。無ければ下の今までの選び方
  if (lifeOn && isHome && typeof assistantLifePickHomeTalk === 'function' && rand() < 0.75) {
    const t = assistantLifePickHomeTalk(st, { selectedId, metIds, rand });
    if (t) return { talk: t, special: false };
  }
  // ③ の台本の出る条件
  const trioLv = typeof ASSISTANT_PEER_TRIO_LV !== 'undefined' ? ASSISTANT_PEER_TRIO_LV : 2;
  const qLv = typeof ASSISTANT_PEER_QUARREL_LV !== 'undefined' ? ASSISTANT_PEER_QUARREL_LV : { min: 2, max: 3 };
  const pairLvs = (t) => assistantPeerPairsOf(t).map(([a, b]) => assistantPeerLevel(st, a, b));
  const fits = (t) => {
    if (t.special) return false;
    // 助手たちの今: 新しい台本とほぼ同じもの(similar)は出さない。言い合いは様子から起きる(ここでは引かない)
    if (lifeOn && (t.similar || t.kind === 'quarrel')) return false;
    if (t.kind === 'trio') return pairLvs(t).every(lv => lv >= trioLv);
    if (t.kind === 'makeup') return false;
    if (t.kind === 'quarrel') { const lv = lvOf(t); return isHome && lv >= qLv.min && lv <= qLv.max && !quarrel.pending && !quarrel.done.includes(t.id) && !(typeof assistantLifeRelCooling === 'function' && assistantLifeRelCooling(assistantPeerPairKey(t.pair[0], t.pair[1]))); }
    return lvOf(t) >= (t.lv || 1);
  };
  const cand = [...all, ...extra.events.filter(ok), ...extra.quarrels.filter(ok), ...extra.trios.filter(ok)];
  // ほかの画面はその画面の台本を先に。無ければどこでもの台本
  let pool = isHome ? cand.filter(t => fits(t) && (t.scene === 'any' || t.scene === 'home')) : cand.filter(t => fits(t) && t.scene === scene);
  if (!pool.length && !isHome) pool = cand.filter(t => fits(t) && t.scene === 'any');
  if (!pool.length) return null;
  // 最近見たものは外す(全部見たなら、いちばん前に見たものから)
  const recent = st.log.map(x => x.id);
  const fresh = pool.filter(t => !recent.includes(t.id));
  if (fresh.length) pool = fresh;
  else pool = [...pool].sort((x, y) => recent.indexOf(x.id) - recent.indexOf(y.id)).slice(0, Math.max(1, Math.ceil(pool.length / 3)));
  // 重み: いまの助手が入るペアは3倍。仲良し度Lv2から掛け合いが増える(Lv が上がるほど出やすい)。
  //   今日のペア(まだ達成していない)は4倍、その日の出来事に合う掛け合いは6倍。
  //   ③ ミニイベントは Lv6 から3倍・3人の掛け合いはどれかのペアが Lv7 なら6倍・けんかは「たまに」なので半分
  const dailyPair = !assistantPeerLifeOn() && st.daily && st.daily.day === day && !st.daily.done ? st.daily.pair : null;
  // 助手たちの今: いま一緒に過ごしている顔ぶれの掛け合いを6倍(together は上で作った)
  const evBoost = typeof ASSISTANT_PEER_EVENT_BOOST_LV !== 'undefined' ? ASSISTANT_PEER_EVENT_BOOST_LV : 6;
  const trioBoost = typeof ASSISTANT_PEER_TRIO_BOOST_LV !== 'undefined' ? ASSISTANT_PEER_TRIO_BOOST_LV : 7;
  const weight = (t) => {
    const lvs = pairLvs(t);
    const lv = Math.min(...lvs);
    const base = (assistantPeerMembers(t).includes(selectedId) ? 3 : 1) * (1 + 0.5 * (lv - 1));
    // 3人は、どれかのペアが Lv7 になると6倍(ペアの Lv が上がってほかの掛け合いも増えるので、それより強く押す)
    if (t.kind === 'trio') return base * (lvs.some(x => x >= trioBoost) ? 6 : 1) * (together(assistantPeerMembers(t)) ? 6 : 1);
    const pk = assistantPeerPairKey(t.pair[0], t.pair[1]);
    return base * (dailyPair && pk === dailyPair ? 4 : 1) * (t.when ? 6 : 1) * (together(t.pair) ? 6 : 1)
      * (t.kind === 'event' && lv >= evBoost ? 3 : 1) * (t.kind === 'quarrel' ? 0.5 : 1);
  };
  const sum = pool.reduce((s, t) => s + weight(t), 0);
  let r = rand() * sum;
  for (const t of pool) { r -= weight(t); if (r <= 0) return { talk: t, special: false }; }
  return { talk: pool[pool.length - 1], special: false };
};
// 流したことを残す(1日の数・最近の記録・特別なお話・けんか)
const assistantPeerMarkShown = (talk, { scene, special, now = Date.now() }) => {
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey(now);
  const td = st.talkDay.day === day ? { ...st.talkDay } : { day, home: 0, other: 0 };
  // 特別なお話と仲直りは1日の数に入れない
  if (!special && talk.kind !== 'makeup') { if (scene === 'home') td.home += 1; else td.other += 1; }
  const log = [...st.log.filter(x => x.id !== talk.id), { id: talk.id, at: now }].slice(-ASSISTANT_PEER_TALK_LOG_MAX);
  const patch = { talkDay: td, log, lastShownAt: now };
  try {
    storeSet(ASSISTANT_PEER_TALK_DAY_KEY, td, false);
    storeSet(ASSISTANT_PEER_TALK_LOG_KEY, log, false);
  } catch {}
  if (special && Array.isArray(talk.pair)) {
    const pair = assistantPeerPairKey(talk.pair[0], talk.pair[1]);
    const lv10 = (talk.lv || 5) >= 10;
    const list = lv10 ? (st.special2 || []) : st.special;
    if (!list.includes(pair)) {
      const next = [...list, pair];
      patch[lv10 ? 'special2' : 'special'] = next;
      try { storeSet(lv10 ? ASSISTANT_PEER_SPECIAL2_SEEN_KEY : ASSISTANT_PEER_SPECIAL_SEEN_KEY, next, false); } catch {}
    }
  }
  // けんかを見たら、次に HOME を開いたときの仲直りを待つ(同じけんかは2度出さない)
  if (talk.kind === 'quarrel') {
    const q = st.quarrel || { pending: null, done: [] };
    const quarrel = { pending: { id: talk.id, pair: assistantPeerPairKey(talk.pair[0], talk.pair[1]), at: now }, done: [...new Set([...q.done, talk.id])] };
    patch.quarrel = quarrel;
    try { storeSet(ASSISTANT_PEER_QUARREL_KEY, quarrel, false); } catch {}
    // 今日あったことに「💢 ◯◯・◯◯がけんか(原因)」。押すとけんかの場面(2026-11-15 r1115-137)
    if (typeof assistantLifeDiaryAdd === 'function') { try { const cause = typeof assistantLifeRelCauseOf === 'function' ? assistantLifeRelCauseOf(talk.id) : null; void assistantLifeDiaryAdd(`💢 ${talk.pair.map(assistantLifeName).join('・')}が喧嘩${cause ? `(${cause})` : ''}`, [...talk.pair], { kind: 'quarrel', now, tid: talk.id }); } catch {} }
  }
  ASSISTANT_PEER_STORE.set(patch);
  // 助手たちの今: 見守った分のにぎわい・言い合いのあとは2人が距離をおく・見た台本は14日出さない(公開の印 assistantLife の後ろ)
  if (typeof assistantLifeAddPlay === 'function') void assistantLifeAddPlay('peer', now);
  if (typeof assistantLifeMarkSeen === 'function') assistantLifeMarkSeen(talk, now);
  if (talk.kind === 'quarrel' && typeof assistantLifeNote === 'function') void assistantLifeNote('quarrel', { pair: assistantPeerPairKey(talk.pair[0], talk.pair[1]), now });
};
// 仲直りを最後まで見た(または閉じた)。待っていた仲直りを消す
const assistantPeerMakeupDone = (talk) => {
  const q = ASSISTANT_PEER_STORE.state.quarrel || { pending: null, done: [] };
  if (!q.pending || q.pending.id !== talk.quarrelId) return false;
  const quarrel = { pending: null, done: q.done };
  ASSISTANT_PEER_STORE.set({ quarrel });
  try { storeSet(ASSISTANT_PEER_QUARREL_KEY, quarrel, false); } catch {}
  if (typeof assistantLifeNote === 'function' && Array.isArray(talk.pair)) void assistantLifeNote('makeup', { pair: assistantPeerPairKey(talk.pair[0], talk.pair[1]) });
  if (typeof assistantLifeRelOnMakeup === 'function') { try { assistantLifeRelOnMakeup(talk); } catch {} } // 仲直りの記録・間に入った助手(56-assistant-life-rel.jsx)
  return true;
};
// 台本の {c} を、話している助手が相手を呼ぶ呼び方へ置きかえる(呼び方は仲良し度では変えない・2026-11-07 社長)
//   3人の掛け合いは {c:kiki} の形(話している助手が kiki を呼ぶ呼び方)
const assistantPeerLineText = (line, talk) => {
  // どの3人でもの台本(anyTrio)は、話す2人(pair)のあいだで呼ぶ
  const members = talk && talk.anyTrio && Array.isArray(talk.pair) ? talk.pair : assistantPeerMembers(talk);
  const partner = members.find(id => id !== line.who) || members[0];
  const callOf = (to) => (typeof assistantPeerCall === 'function' ? assistantPeerCall(line.who, to) : to);
  // 前に端末へ保存した AI 版の掛け合い(gen)は「ブリーダー」と書いてあるので、表示のときに呼び名へ直す
  const raw0 = String(line.t || '');
  const raw = talk && talk.gen ? raw0.replace(/ブリーダー(さん)?(?!Lv|P|ランク|ポイント|レベル|経験|の教え|アイコン)/g, '{name}') : raw0;
  const text = raw.replace(/\{c:([a-z]+)\}/g, (m, id) => callOf(id)).replace(/\{c\}/g, callOf(partner)).replace(/\{name\}/g, () => assistantPeerPlayerCall(line.who));
  // 助手たちの今の台本の穴 {place}・{doing}・{doing_te}(いまの様子の場所・していること。56-assistant-life.jsx)
  return text.includes('{') && typeof assistantLifeFillHoles === 'function' ? assistantLifeFillHoles(text, talk) : text;
};

// ---------- 掛け合いの表示 ----------
// 画面の下に、2人の顔と1行ずつのセリフを出す。押すと次へ、×で閉じる。ゲームの操作はふさがない(この帯だけが押せる)
// 返事を選ぶ掛け合い(choice)は、最後の行のあとに3つの返事を出す。選ぶと2人の反応が続く(選ぶまでは自動で進まない)
// replay … 関係図・アルバムから見返すときの台本(1日の数に入れず、仲良し度も上げない。返事は選び直せる)
// today … その日の遊び方 { battles, clears, enhances }(その日の出来事の掛け合いを選ぶのに使う)
function AssistantPeerTalk({ screen = '', scene, metIds, selectedId, replay = null, onReplayEnd = null, today = null }) {
  // 💬▲▼ で畳む・開く(2026-11-23 台帳 r1119-135)。画面ごとに覚える(今の mh_bubble_collapsed_v1 に peer:<画面> を足す。無ければ開いている)。
  //   畳んでいる間も掛け合いは始まり、右下に「💬▼」だけ出る(押すと開いて続きから読める)。見返しは畳まない
  const [peerFolded, setPeerFolded] = useBubbleCollapse(scene ? `peer:${scene}` : null);
  const st = useAssistantPeerState();
  const auto = useAssistantPeerAuto();
  const [cur, setCur] = React.useState(null); // { talk, special, step, phase:'lines'|'choice'|'reply', pick, replay }
  // HOME では窓を勝手に開かない(2026-11-27 台帳 r1126-073・HOME の作り直しの直し1)。掛け合いが始まっても、HOME の助手の顔の丸に💬の印だけを出し
  //   (ASSISTANT_PEER_STORE.state.homeWaiting)、押されたら(homeOpenAt)その掛け合いの窓を開く。
  //   2026-12-24 r1223-189: 遊びのあとのひとことも同じ。HOME で出す会話は、まず待ち(homeWait・保存する)に入れ、印を押した時だけ cur にする。押さずに離れても残る
  //   窓が入口・イベントの帯・ボスを隠していた(点検 r1126-070 で 24枚中10枚)。見返し(replay)はこれまでどおりすぐ開く
  // 10:00 より前(前の HOME)は今までどおりすぐ開く(r1126-086 追記1)
  const homeV2Now = typeof homeV2At === 'function' ? homeV2At() : true;
  const homeHold = homeV2Now && scene === 'home' && !replay;
  const homeWaiting = homeHold && assistantPeerEnabled() && st.loaded && !cur && (st.homeWait || []).length > 0;
  React.useEffect(() => { if (!!ASSISTANT_PEER_STORE.state.homeWaiting !== homeWaiting) ASSISTANT_PEER_STORE.set({ homeWaiting }); }, [homeWaiting]);
  React.useEffect(() => () => { if (ASSISTANT_PEER_STORE.state.homeWaiting) ASSISTANT_PEER_STORE.set({ homeWaiting: false }); }, []);
  const homeOpenRef = React.useRef(st.homeOpenAt || 0);
  React.useEffect(() => {
    const at = st.homeOpenAt || 0;
    if (at === homeOpenRef.current) return;
    homeOpenRef.current = at;
    const next = (ASSISTANT_PEER_STORE.state.homeWait || [])[0];
    if (!homeHold || cur || !next) return; // 待ちから外すのは見終わった時(finish)。途中で離れても、次にまた印から見られる
    setCur({ talk: next.talk, special: next.special, step: 0, phase: 'lines', pick: null, ...(next.reaction ? { replay: true, reaction: true } : {}), ...(next.paid ? { paid: true } : {}) });
  }, [st.homeOpenAt]);
  // HOME で窓を開いたら、押した顔の近くに出す(2026-11-28 台帳 r1126-073 追記3。前は画面の下のまん中に出て、入口の札にかぶった)。
  //   出す位置だけを HOME の部品の位置から測って決める(中身は変えない)。縦とタブレットは顔の下、背の低い横は帯の右。
  //   下の入口(ドック)の上端までに収め、収まらない分は窓の中で送る。測れないときは今までどおり画面の下
  const [homeBox, setHomeBox] = React.useState(null);
  const homeShown = homeV2Now && scene === 'home' && !!cur;
  const homePanel = homeShown && typeof HomeTalkPanel === 'function' && homeRefreshOn(); // 金ふちと石の板(69-home-talk.jsx)
  React.useEffect(() => {
    if (!homeShown || typeof document === 'undefined') { setHomeBox(null); return undefined; }
    const measure = () => {
      const face = document.querySelector('main.mh-home-scene .mh-home-assistant-fold, main.mh-home-scene .mh-home-assistant');
      const dock = document.querySelector('main.mh-home-scene .mh-home-dock');
      const band = document.querySelector('main.mh-home-scene .mh-home-band');
      if (!face || !dock) { setHomeBox(null); return; }
      const f = face.getBoundingClientRect(), d = dock.getBoundingClientRect(), b = band ? band.getBoundingClientRect() : null;
      const W = window.innerWidth, low = W > window.innerHeight && window.innerHeight < 600;
      const left = Math.round(low ? Math.max(f.right, b ? b.right : 0) + 8 : Math.max(8, f.left));
      const top = Math.round(low ? (b ? b.top : f.top) : f.bottom + 6);
      const width = Math.round(Math.min(448, W - left - 8));
      const maxH = Math.round(d.top - top - 6);
      if (width < 240 || maxH < 120) { setHomeBox(null); return; }
      setHomeBox((p) => (p && p.left === left && p.top === top && p.width === width && p.maxH === maxH ? p : { left, top, width, maxH }));
    };
    measure();
    const t = setInterval(measure, 800);
    window.addEventListener('resize', measure);
    return () => { clearInterval(t); window.removeEventListener('resize', measure); };
  }, [homeShown]);
  // 掛け合いが流れているあいだは、助手たちの今の帯(56-assistant-life.jsx)を隠す(HOME で印だけのあいだは隠さない)
  const talkingNow = !!cur;
  React.useEffect(() => { if (ASSISTANT_PEER_STORE.state.talking !== talkingNow) ASSISTANT_PEER_STORE.set({ talking: talkingNow }); }, [talkingNow]);
  const decidedRef = React.useRef('');
  const metKey = (metIds || []).join(',');
  React.useEffect(() => {
    if (replay) { setCur({ talk: replay, special: !!replay.special, step: 0, phase: 'lines', pick: null, replay: true }); return; }
    if (!assistantPeerEnabled() || !st.loaded || !scene) return;
    assistantPeerEnsureDaily(metIds);
    // 画面に入ったときに1回だけ決める
    const key = `${scene}:${selectedId}`;
    if (decidedRef.current === key) return;
    decidedRef.current = key;
    if (homeHold && (ASSISTANT_PEER_STORE.state.homeWait || []).some(x => !x.reaction && !x.paid)) return; // まだ見ていない会話が待っている(次は、それを見てから)
    const picked = assistantPeerPickTalk(ASSISTANT_PEER_STORE.state, { scene, metIds, selectedId, today: today || {} });
    if (!picked) return;
    assistantPeerMarkShown(picked.talk, { scene, special: picked.special });
    if (homeHold) { assistantPeerHomeWaitAdd({ talk: picked.talk, special: picked.special, reaction: false }); return; }
    setCur({ talk: picked.talk, special: picked.special, step: 0, phase: 'lines', pick: null });
  }, [scene, selectedId, st.loaded, replay, metKey]);
  // 連れていったペアが遊びのあとにひとこと言う(次に掛け合いを出せる画面で1回だけ。何も増やさない)
  React.useEffect(() => {
    if (!scene || !st.loaded || !st.playNote || cur) return;
    const talk = assistantPeerReactionTalk('play', st.playNote.pair);
    ASSISTANT_PEER_STORE.set({ playNote: null });
    if (talk && homeHold) assistantPeerHomeWaitAdd({ talk, special: false, reaction: true });
    else if (talk) setCur({ talk, special: false, step: 0, phase: 'lines', pick: null, replay: true, reaction: true });
  }, [scene, st.playNote, st.loaded]);
  // ほかの画面で出ていたひとことを閉じずに HOME へ来たときも、窓のまま持ち込まずに印にする
  React.useEffect(() => { if (homeHold && cur && cur.reaction) { assistantPeerHomeWaitAdd({ talk: cur.talk, special: false, reaction: true }); setCur(null); } }, [homeHold]);
  // 画面が変わったら閉じる(見返しは閉じない)。次にその画面へ入ったときに、もう一度決める
  React.useEffect(() => { decidedRef.current = decidedRef.current.startsWith(`${scene}:`) ? decidedRef.current : ''; setCur(c => (c && !c.replay ? null : c)); }, [scene]);
  const [toast, setToast0] = React.useState(null); // { kind:'level'|'daily', pair, level }
  // 友情Lv が上がった知らせは、印 assistantLife が真なら画面いっぱいの祝い(44-growth-fx.jsx・assistantPeerGain から)が出すので、トーストは出さない(同じことを2回言わない)
  const setToast = React.useCallback((t) => { if (t && t.kind === 'level' && assistantPeerLifeOn() && typeof growthFxPeerLevel === 'function') return; setToast0(t); }, []);
  const finish = React.useCallback(async (c) => {
    setCur(null);
    // 開いた直後の隙間で先に点が付いた時も2重に足さないよう、待ちの側の印も見る(外す前に)
    const paid = c.paid || (!replay && (ASSISTANT_PEER_STORE.state.homeWait || []).some(x => x.talk.id === c.talk.id && x.paid));
    if (!replay) assistantPeerHomeWaitDrop(c.talk.id); // 点を足す前に外す(同じ会話で2回足さない)
    // 見返し・ひとこと(reaction)は何も増やさない。遊びのあとのひとこと(replay を渡されていないとき)は onReplayEnd を呼ばない
    if (c.replay) { if ((!c.reaction || replay) && typeof onReplayEnd === 'function') onReplayEnd(); return; }
    if (paid) return; // 点はもう付けてある
    await reward(c);
  }, [onReplayEnd, replay]);
  // 見終えた分の点と記録(1つの会話に1回だけ)
  const reward = React.useCallback(async (c) => {
    const t = c.talk;
    assistantPeerAlbumAdd(t);
    // 3人の掛け合い: 3組のペアそれぞれに「掛け合いを見た」・3人それぞれの親密度(peerTrio)
    if (t.kind === 'trio') {
      let up = null;
      for (const [a, b] of assistantPeerPairsOf(t)) { const r = await assistantPeerGain(a, b, 'talk'); if (!up && r && r.gained > 0 && r.levelAfter > r.levelBefore) up = { kind: 'level', pair: [a, b], level: r.levelAfter }; }
      assistantPeerAddPlayerBond(t.trio, 'peerTrio');
      if (up) setToast(up);
      return;
    }
    // けんかは何も増やさない(次に HOME を開いたときの仲直りで増える)
    if (t.kind === 'quarrel') return;
    let r = null;
    if (t.kind === 'makeup') {
      // 仲直りは1回のけんかにつき1回だけ(待っていた仲直りを消せたときだけ増やす)
      if (!assistantPeerMakeupDone(t)) return;
      r = await assistantPeerGain(t.pair[0], t.pair[1], 'makeup');
      assistantPeerAddPlayerBond(t.pair, 'peerMakeup');
      setToast({ kind: 'makeup', pair: t.pair });
      return;
    }
    if (t.kind === 'event') {
      r = await assistantPeerGain(t.pair[0], t.pair[1], 'event');
      assistantPeerAddPlayerBond(t.pair, 'peerEvent');
    } else {
      r = await assistantPeerGain(t.pair[0], t.pair[1], 'talk');
      assistantPeerAddPlayerBond(t.pair, 'peerTalk');
    }
    const d = await assistantPeerDailyProgress(t);
    if (d.done) setToast({ kind: 'daily', pair: t.pair });
    else if (r && r.gained > 0 && r.levelAfter > r.levelBefore) setToast({ kind: 'level', pair: t.pair, level: r.levelAfter });
  }, []);
  // 「自動で進める」が入の人は、前は印のまま見なくても裏で会話が進み、終わりに点が付いていた。減らさないように、同じだけ HOME にいたら点だけ先に付け、会話は残す
  //   (返事を選ぶ会話は、前も返事の所で止まって付かなかったので付けない)。付けた印(paid)を先に保存してから足す=2重に付けない
  const autoNext = homeWaiting && auto.on ? (st.homeWait || []).find(x => !x.reaction && !x.paid && !(Array.isArray(x.talk.choice) && x.talk.choice.length)) : null;
  const autoId = autoNext ? autoNext.talk.id : null;
  React.useEffect(() => {
    if (!autoId) return undefined;
    const t = setTimeout(() => {
      const now = ASSISTANT_PEER_STORE.state.homeWait || [], x = now.find(y => !y.reaction && !y.paid && y.talk.id === autoId);
      if (!x) return;
      assistantPeerHomeWaitSave(now.map(y => (y === x ? { ...y, paid: true } : y)));
      void reward({ talk: x.talk, special: x.special });
    }, autoNext.talk.lines.length * (ASSISTANT_PEER_LINE_MS + (autoNext.special ? 1200 : 0)));
    return () => clearTimeout(t);
  }, [autoId, reward]);
  // 返事を選んだ(見返しでは何も増やさない)。加算は状態の更新の外で1回だけ
  const choose = (index) => {
    const c = cur;
    if (!c || c.phase !== 'choice') return;
    if (!c.replay) {
      assistantPeerHomeWaitDrop(c.talk.id);
      assistantPeerSaveChoice(c.talk.id, index);
      // ミニイベントの判定は、見終えたときの「ミニイベント」で増やす(返事のぶんは重ねない)
      if (c.talk.kind !== 'event') {
        void assistantPeerGain(c.talk.pair[0], c.talk.pair[1], 'choice');
        assistantPeerAddPlayerBond(c.talk.pair, 'peerChoice');
      }
    }
    setCur({ ...c, phase: 'reply', pick: index, step: 0 });
  };
  const linesOf = (c) => (c.phase === 'reply' ? c.talk.choice[c.pick].reply : c.talk.lines);
  const advance = React.useCallback((c) => {
    if (!c) return;
    const list = linesOf(c);
    if (c.phase === 'choice') return;
    if (c.step + 1 < list.length) { setCur(x => x && ({ ...x, step: x.step + 1 })); return; }
    if (c.phase === 'lines' && Array.isArray(c.talk.choice) && c.talk.choice.length) { setCur(x => x && ({ ...x, phase: 'choice' })); return; }
    finish(c);
  }, [finish]);
  // 場面を閉じたら、流れている掛け合いも閉じる(自動で進まないので、残ると横で部屋に重なって押せなかった)。
  //   ASSISTANT_PEER_STORE.set({ stopTalkAt: Date.now() }) で止める(56-assistant-life-house.jsx の場面の「←」)
  const stopRef = React.useRef(st.stopTalkAt || 0);
  React.useEffect(() => {
    const at = st.stopTalkAt || 0;
    if (at === stopRef.current) return;
    stopRef.current = at;
    if (cur) finish(cur);
  }, [st.stopTalkAt]);
  // 自動で進めるのは設定を入れたときだけ(既定は切=タップで次へ)
  React.useEffect(() => {
    if (!cur || cur.phase === 'choice' || !auto.on) return undefined;
    const t = setTimeout(() => advance(cur), ASSISTANT_PEER_LINE_MS + (cur.special ? 1200 : 0));
    return () => clearTimeout(t);
  }, [cur, advance, auto.on]);
  React.useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);

  const wrap = (children, attrs = {}) => (homeBox && homeShown ? (
    // HOME: 顔の近く(上の homeBox)
    <div data-assistant-peer-home-box className="fixed pointer-events-none" style={{ zIndex: 8500, left: homeBox.left, top: homeBox.top, width: homeBox.width }} {...attrs}>
      <div className="pointer-events-auto w-full" style={{ maxHeight: homeBox.maxH, overflowY: 'auto', overscrollBehavior: 'contain' }}>{children}</div>
    </div>
  ) : (
    // 助手ライフの画面(z 9000)を開いているときは、その上の場面で流す
    <div className="fixed inset-x-0 flex justify-center px-2 pointer-events-none" style={{ zIndex: (typeof ASSISTANT_LIFE_STORE !== 'undefined' && ASSISTANT_LIFE_STORE.state.open) ? 9150 : 8500, bottom: 'calc(5.5rem + env(safe-area-inset-bottom))' }} {...attrs}>
      <div className="pointer-events-auto w-full max-w-md">{children}</div>
    </div>
  ));
  if (!cur) {
    if (!toast) return null;
    const [a, b] = toast.pair.map(id => assistantById(id));
    const stage = (typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : []).find(s => s.level === toast.level);
    return wrap(
      <div data-assistant-peer-toast={toast.kind} className="mx-auto w-fit rounded-full border border-pink-300/60 bg-slate-950/90 px-4 py-1.5 text-[11px] font-black text-pink-200 shadow-xl">
        {toast.kind === 'daily' ? `今日のペア達成！ ${a.name}と${b.name}がもっと仲良くなりました`
          : toast.kind === 'makeup' ? `${a.name}と${b.name}が仲直りしました`
          : assistantPeerLifeOn() ? `${a.name}と${b.name}の友情Lvが ${toast.level}${stage ? `「${assistantPeerStageName(stage)}」` : ''}になりました`
          : `${a.name}と${b.name}の仲良し度が Lv${toast.level}${stage ? `「${stage.name}」` : ''}になりました`}
      </div>);
  }
  if (peerFolded && !cur.replay && !homeShown) {
    return wrap(
      <div data-assistant-peer-folded className="flex justify-end">
        <BubbleFoldButton open={false} onToggle={() => setPeerFolded(false)} data-assistant-peer-fold=""/>
      </div>);
  }
  const { talk } = cur;
  const list = linesOf(cur);
  const line = cur.phase === 'choice' ? talk.lines[talk.lines.length - 1] : list[cur.step];
  // 左は最初に話す助手、右はその相手。3人の掛け合いは左に3人の顔を並べる
  const isTrio = talk.kind === 'trio';
  const left = assistantById(talk.lines[0].who);
  // ひとりごと(助手たちの今)は相手がいないので、右の顔は出さない
  const rightId = isTrio ? null : talk.pair.find(id => id !== left.id);
  const right = rightId ? assistantById(rightId) : null;
  const speaker = assistantById(line.who);
  const pairKey = isTrio ? null : assistantPeerPairKey(talk.pair[0], talk.pair[1]);
  const daily = pairKey && talk.kind !== 'quarrel' && st.daily && st.daily.day === assistantPeerDayKey() && st.daily.pair === pairKey ? st.daily : null;
  const face = (who, size = 44) => {
    const speaking = who.id === line.who;
    return (
      <div className={`shrink-0 transition-all duration-200 ${speaking ? 'opacity-100 scale-100' : 'opacity-50 scale-90'}`} data-assistant-peer-face={who.id}>
        <AssistantFace who={who} size={size} accent={who.accent} expression={speaking ? line.e : 'normal'}/>
      </div>);
  };
  const names = assistantPeerMembers(talk).map(id => assistantById(id).name);
  const chip = talk.kind === 'event' ? `ミニイベント「${talk.title || ''}」` : talk.kind === 'trio' ? `${names.join('・')}の掛け合い`
    : talk.kind === 'quarrel' ? 'ちょっと言い合い中…' : talk.kind === 'makeup' ? `${names.join('と')}の仲直り` : null;
  const total = talk.lines.length + (cur.phase === 'reply' ? list.length : 0);
  if (homePanel) {
    const special = cur.special ? `✦ ${names.join('と')}の特別なお話${(talk.lv || 5) >= 10 ? '・その2' : ''}` : isTrio ? '3人の掛け合い' : chip;
    const today1 = daily && !cur.replay ? `今日のペア ${daily.done ? '達成！' : `${Math.min(daily.seen + 1, ASSISTANT_PEER_DAILY_GOAL)}/${ASSISTANT_PEER_DAILY_GOAL}`}` : null;
    return (
      <HomeTalkPanel fixed who={speaker} expression={line.e} others={assistantPeerMembers(talk).filter(id => id !== speaker.id && talk.lines.some(l => l.who === id))}
        head={[special, today1].filter(Boolean).join(' ・ ') || null} onNext={cur.phase === 'choice' ? null : () => advance(cur)} onClose={() => finish(cur)}
        rootProps={{ 'data-assistant-peer-home-box': '', 'data-assistant-peer-talk': talk.id, 'data-assistant-peer-step': cur.step, 'data-assistant-peer-phase': cur.phase }}
        closeProps={{ 'data-assistant-peer-close': '', 'aria-label': '会話を閉じる' }}
        foot={cur.phase === 'choice' ? (
          <div data-assistant-peer-choices className="mh-talk-choices">
            {talk.choice.map((o, i) => <button key={i} type="button" data-assistant-peer-choice={i} onClick={ev => { ev.stopPropagation(); choose(i); }}>{o.label}</button>)}
          </div>) : null}>
        <span data-assistant-peer-line>{helpWrap(assistantPeerLineText(line, talk))}</span>
      </HomeTalkPanel>);
  }
  const pos = cur.phase === 'reply' ? talk.lines.length + cur.step + 1 : cur.phase === 'choice' ? talk.lines.length : cur.step + 1;
  return wrap(
    <div data-assistant-peer-talk={talk.id} data-assistant-peer-step={cur.step} data-assistant-peer-phase={cur.phase} role="button" tabIndex={0} onClick={() => advance(cur)}
      onKeyDown={ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); advance(cur); } }}
      className="relative rounded-2xl border-2 bg-slate-950/92 px-2 py-2 shadow-2xl cursor-pointer select-none"
      style={{ borderColor: speaker.accent || '#f472b6', backgroundColor: '#020617' }}>
      {cur.special && <p data-assistant-peer-special className="mb-1 text-center text-[10px] font-black tracking-wider text-amber-200">✦ {names.join('と')}の特別なお話{(talk.lv || 5) >= 10 ? '・その2' : ''} ✦</p>}
      {chip && <p data-assistant-peer-kind={talk.kind} className="mb-1 text-center text-[10px] font-black tracking-wider text-sky-200">{chip}</p>}
      {daily && !cur.replay && <p data-assistant-peer-daily-chip className="mb-1 w-fit rounded-full bg-amber-400/15 px-2 py-0.5 text-[9px] font-black text-amber-200">今日のペア {daily.done ? '達成！' : `${Math.min(daily.seen + 1, ASSISTANT_PEER_DAILY_GOAL)}/${ASSISTANT_PEER_DAILY_GOAL}`}</p>}
      <div className="flex items-center gap-2">
        {isTrio ? (
          <div data-assistant-peer-trio className="flex shrink-0 -space-x-2">{talk.trio.map(id => <React.Fragment key={id}>{face(assistantById(id), 38)}</React.Fragment>)}</div>
        ) : face(left)}
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-black leading-none" style={{ color: speaker.accent || '#f472b6' }}>{speaker.name}</p>
          <p data-assistant-peer-line className="mt-1 text-[12px] font-bold leading-snug text-white">{helpWrap(assistantPeerLineText(line, talk))}</p>
        </div>
        {right && face(right)}
      </div>
      {cur.phase === 'choice' && (
        <div data-assistant-peer-choices className="mt-2 grid gap-1.5">
          {talk.choice.map((o, i) => (
            <button key={i} type="button" data-assistant-peer-choice={i} onClick={ev => { ev.stopPropagation(); choose(i); }}
              className="min-h-[40px] rounded-xl border border-pink-300/50 bg-[#2a1030] px-3 py-1.5 text-left text-[12px] font-black text-pink-100 active:scale-[.98]">
              {o.label}
            </button>))}
        </div>)}
      <div className="mt-1 flex items-center justify-between">
        <span className="text-[9px] font-bold text-slate-500">{cur.phase === 'choice' ? '返事をえらんでね' : `${pos}/${total}・タップで次へ`}</span>
        <span className="flex shrink-0 items-center gap-1.5">
        {scene && !cur.replay && <BubbleFoldButton open onToggle={() => setPeerFolded(true)} size="sm" data-assistant-peer-fold=""/>}
        <button type="button" data-assistant-peer-close onClick={ev => { ev.stopPropagation(); finish(cur); }}
          className="min-h-[28px] shrink-0 whitespace-nowrap rounded-full border border-slate-600 px-2.5 text-[11px] font-black text-slate-300 active:scale-95">閉じる</button>
        </span>
      </div>
    </div>,
    // 演奏帰りの会話をモードえらびで出す時の目印(横画面の置き場は 77-screen-rhythm-multi.jsx の CSS)
    screen === 'RHYTHM_MODE_SELECT' && String(talk.id).startsWith('react-play-') ? { 'data-assistant-peer-place': 'beat-top' } : undefined);
}

// ---------- 思い出アルバム(ペアごと) ----------
// 写真は既存の記録から開く。絵の番号は tools/art-sources/life-album/received/ と共通。
// 1〜7は元の友情Lv、8〜19は見た掛け合いの種類数、20〜24はチェキの日付。
const LIFE_ALBUM_PLACES = [
  { title: '町の広場', src: 'images/life-album/01.webp' },
  { title: '朝の市場', src: 'images/life-album/02.webp' },
  { title: '光の神殿', src: 'images/life-album/03.webp' },
  { title: '舞台の幕開け', src: 'images/life-album/04.webp' },
  { title: '風の牧場', src: 'images/life-album/05.webp' },
  { title: '夏の海', src: 'images/life-album/06.webp' },
  { title: '雪の村', src: 'images/life-album/07.webp' },
  { title: '湯けむり', src: 'images/life-album/08.webp' },
  { title: 'おやつの台所', src: 'images/life-album/09.webp' },
  { title: '夜の屋上', src: 'images/life-album/10.webp' },
  { title: '桜の小道', src: 'images/life-album/11.webp' },
  { title: '夏の花火', src: 'images/life-album/12.webp' },
  { title: '紅葉の庭', src: 'images/life-album/13.webp' },
  { title: '星空の丘', src: 'images/life-album/14.webp' },
  { title: '花の温室', src: 'images/life-album/15.webp' },
  { title: '大図書館', src: 'images/life-album/16.webp' },
  { title: 'ひまわり畑', src: 'images/life-album/17.webp' },
  { title: '夕暮れの湖', src: 'images/life-album/18.webp' },
  { title: '水晶の洞窟', src: 'images/life-album/19.webp' },
  { title: '雨のカフェ', src: 'images/life-album/20.webp' },
  { title: '空の船旅', src: 'images/life-album/21.webp' },
  { title: '収穫祭', src: 'images/life-album/22.webp' },
  { title: '冬の贈り物', src: 'images/life-album/23.webp' },
  { title: '天文台', src: 'images/life-album/24.webp' },
];
const lifeAlbumLayout = (scene, count) => {
  const layouts = [
    { x: [0.30, 0.70], h: 0.82 },
    { x: [0.24, 0.63], h: 0.72 },
    { x: [0.27, 0.73], close: true },
    { x: [0.36, 0.74], h: 0.75 },
    { x: [0.31, 0.69], h: 0.66, swap: true },
    { x: [0.26, 0.74], close: true, swap: true },
  ];
  const layout = layouts[(scene - 1) % layouts.length];
  return count === 1 ? { ...layout, x: [0.5] } : layout;
};

// 全身がそろえば、透明余白を除いた下端を同じ床に合わせる。片方が上半身のみなら
// 2人とも胸から上を撮る。顔だけの助手には下端に接する影を敷く。
function LifeAlbumCast({ pair, scene, expressions }) {
  const plan = lifeAlbumLayout(scene, pair.length);
  const ids = plan.swap ? [...pair].reverse() : pair;
  const faces = plan.swap ? [...expressions].reverse() : expressions;
  const people = ids.map(id => assistantById(id));
  const full = people.map((a, i) => !plan.close && assistantFullBodyImage(a, faces[i]));
  const wide = full.every(Boolean);
  const sources = wide ? full : people.map((a, i) => assistantFullImage(a, faces[i]));
  const key = sources.join('|');
  const [fit, setFit] = React.useState(null);
  React.useEffect(() => {
    let active = true;
    Promise.all(sources.map(assistantLifeStandBox)).then(boxes => { if (active) setFit({ key, boxes }); });
    return () => { active = false; };
  }, [key]);
  if (fit?.key !== key) return null;
  const boxes = fit.boxes;
  const height = wide ? Math.min(plan.h, ...boxes.map(b => b ? 0.49 * 4 / 3 * (b.b - b.t) / ((b.r - b.l) * b.ar) : 1)) : 0;
  const pct = n => `${100 * n}%`;
  return sources.map((src, i) => {
    const box = boxes[i], cx = wide ? plan.x[i] : (i + 0.5) / ids.length;
    if (!box) return <img key={src} alt="" className="absolute" src={src} style={{ left: pct(cx - 0.23), width: '46%', height: '80%', bottom: '6%', objectFit: 'contain', objectPosition: 'bottom' }}/>;
    const face = assistantLifeStandFace(ids[i], src);
    const foot = wide ? 0.93 : 0.98;
    const grounded = wide || face.head;
    const pose = grounded ? null : assistantLifeStandRule({ face, box, F: 0.36 / ASSISTANT_LIFE_STAND_FACE_LEN, topY: 0.28, cx: cx * 4 / 3 });
    const h = pose ? pose.height : (wide ? height : 0.54) / (box.b - box.t);
    const w = h * box.ar * 0.75;
    const y = pose ? Math.max(0.01 - box.t * h, pose.top, 1 - box.b * h) : foot - box.b * h;
    const left = cx - w * (box.l + box.r) / 2;
    return <React.Fragment key={src}>
      {grounded && <span className="absolute rounded-full" style={{ left: pct(cx - 0.12), width: '24%', top: pct(foot - 0.025), height: '5%', background: 'radial-gradient(ellipse,#29172fad,transparent 72%)' }}/>}
      <img src={src} alt="" draggable={false} decoding="async" className="absolute"
        style={{ left: pct(left), top: pct(y), width: pct(w), height: pct(h), maxWidth: 'none', zIndex: face.head ? 2 : 1 }}/>
    </React.Fragment>;
  });
}

function LifeAlbumPicture({ pair, scene, expressions, caption, large = false }) {
  const [visible, setVisible] = React.useState(large);
  const ref = React.useRef(null);
  React.useEffect(() => {
    if (visible) return;
    if (typeof IntersectionObserver === 'undefined') { setVisible(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) { setVisible(true); observer.disconnect(); }
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [visible]);
  return <span ref={ref} data-life-album-large={large ? scene : undefined} className="relative block w-full overflow-hidden bg-slate-800" style={{ aspectRatio: '4 / 3' }}>
    {visible && <>
      <img className="absolute inset-0 h-full w-full object-cover" src={LIFE_ALBUM_PLACES[scene - 1].src} alt={caption} decoding="async" draggable={false}/>
      <LifeAlbumCast pair={pair} scene={scene} expressions={expressions}/>
    </>}
  </span>;
}

function LifeAlbumPrint({ pair, scene, expressions = ['happy', 'happy'], label, cheki = false, ...attrs }) {
  const [large, setLarge] = React.useState(false);
  const caption = LIFE_ALBUM_PLACES[scene - 1].title;
  const picture = { pair, scene, expressions, caption };
  const title = `${pair.map(assistantLifeName).join('と')} ・ ${caption}`;
  const modal = large && <div role="dialog" aria-modal="true" aria-label={title}
    className="fixed inset-0 flex items-center justify-center bg-black/90 p-2" style={{ zIndex: MODAL_Z.dialog + 5 }}
    onClick={e => { e.stopPropagation(); setLarge(false); }}>
    <div className="w-full rounded-xl bg-white p-2 text-slate-900" style={{maxWidth:'min(816px, var(--mh-vh))'}}>
      <LifeAlbumPicture {...picture} large/>
      <div className="flex items-center gap-2 text-[13px] font-black">
        <span className="min-w-0 flex-1">{title}<br/>{label}</span>
        <button type="button" data-mh-back aria-label="写真を閉じる" className="h-11 w-11 text-[20px]">×</button>
      </div>
    </div>
  </div>;
  return <>
    <button type="button" data-life-album-open={scene} {...attrs} onClick={() => setLarge(true)} aria-label={`${label} ・ ${caption}を拡大`}
      className={`block w-full min-w-0 overflow-hidden text-[11px] font-black leading-snug ${cheki ? 'rounded-lg bg-white p-1 text-slate-900' : 'rounded-xl border border-amber-300/60 bg-slate-900 text-amber-100'}`}>
      <LifeAlbumPicture {...picture}/>
      <span className="block py-1">{label}</span>
    </button>
    {large && ReactDOM.createPortal(modal, (typeof rotationAwarePortalTarget === 'function' && rotationAwarePortalTarget()) || document.body)}
  </>;
}

function AssistantPeerPhoto({ pair, photo, open }) {
  const scene = photo.scene || ASSISTANT_PEER_PHOTOS.findIndex(p => p.lv === photo.lv) + 1;
  const attrs = { 'data-assistant-peer-photo': photo.lv || `talk-${photo.count}`, 'data-assistant-peer-photo-open': open ? '1' : '0' };
  if (!open) return <div {...attrs} className="flex items-center justify-center rounded-xl border border-white/15 bg-slate-800/60 text-[11px] font-bold text-slate-300" style={{ minHeight: 48 }}>
    {photo.lv ? `友情Lv${photo.lv}` : `掛け合い ${photo.count}種類`}
  </div>;
  return <LifeAlbumPrint pair={pair} scene={scene} expressions={photo.e} label={assistantPeerPhotoTitle(photo)} {...attrs}/>;
}

function AssistantPeerAlbum({ pair, onClose, onReplay, peerItems = null, onUseItem = null, onGivePair = null }) {
  const st = useAssistantPeerState();
  const giftSt = useAssistantLifeGiftState();
  const meeting = useAssistantLifeMeeting();
  const [give, setGive] = React.useState(null);
  const [useMsg, setUseMsg] = React.useState('');
  const lifeOn = assistantPeerLifeOn() && pair.every(id => typeof assistantLifePartnerOk !== 'function' || assistantLifePartnerOk(id));
  const haveOf = kind => Number(peerItems?.[kind]) || 0;
  const left = assistantLifeGiftLeft(st, giftSt);
  const step = assistantLifeFriendStep(st, ...pair);
  const openGift = () => {
    if (onGivePair) { onGivePair(pair); return; }
    const items = assistantLifeGiftKinds();
    const free = items.filter(g => !assistantLifeGiftReason(g.kind, st, 1, giftSt));
    const first = free.find(g => haveOf(g.kind)) || free[0] || items[0];
    if (first) setGive({ ids: pair, pair, kind: first.kind, pairOnly: true });
  };
  const send = async opts => {
    const talk = await onUseItem(give.kind, pair);
    if (!talk) {
      setGive(null);
      setUseMsg(assistantLifeGiftReason(give.kind, ASSISTANT_PEER_STORE.state, haveOf(give.kind)) ||
        (opts?.bought ? '購入した道具は持ち物に残っています' : '持ち物・贈れる回数を確認'));
    }
  };
  const [a, b] = pair.map(id => assistantById(id));
  const key = assistantPeerPairKey(pair[0], pair[1]);
  const lv = assistantPeerLevel(st, pair[0], pair[1]);
  const photos = typeof ASSISTANT_PEER_PHOTOS !== 'undefined' ? ASSISTANT_PEER_PHOTOS : [];
  const seen = new Set(st.album[key] || []);
  // 特別なお話は見たら(Lv5 で流れたら)アルバムに入る。前に見た人の分は special の記録からも拾う(Lv10 の2本目は special2)。
  //   ミニイベント・けんかと仲直り・その2人が入る3人の掛け合いも入る
  const mine = assistantPeerAllTalks().filter(t => { const m = assistantPeerMembers(t); return m.includes(pair[0]) && m.includes(pair[1]); });
  const spSeen = (t) => t.special && ((t.lv || 5) >= 10 ? (st.special2 || []).includes(key) : st.special.includes(key));
  const talks = mine.filter(t => seen.has(t.id) || spSeen(t));
  const all = mine.length;
  const firstLine = (t) => assistantPeerLineText(t.lines[0], t);
  // 窓は body(回転中は回した器)へ出す(2026-11-19 r1119-013 ⑥ A-0)。助手ライフの本文の箱(.mhl-body・z-index:2)の中に描くと、
  //   9100 がその箱の中でしか効かず、上の帯と下のタブがアルバムの上に出て押せた(押すと町や家へ移った)。
  //   閉じるは送り箱の下に貼り付け、送っても見える所に置く。送り箱は端で裏へ送らない(overscroll-contain)
  const albumNode = give ? (
    <div className="fixed inset-0 text-white" style={{ zIndex: MODAL_Z.dialog }} role="dialog" aria-label="2人に贈る">
      <AssistantLifeGiftSheet give={give} setGive={setGive} life={ASSISTANT_LIFE_STORE.state.life}
        peerSt={st} haveOf={haveOf} nameOf={assistantLifeName} onGive={send}/>
    </div>
  ) : (
    <div data-assistant-peer-album={key} role="dialog" aria-modal="true" aria-label={`${a.name}と${b.name}の思い出アルバム`} className="fixed inset-0 flex items-end sm:items-center justify-center bg-black/80 p-2" style={{ zIndex: MODAL_Z.dialog, paddingTop: 'max(8px, env(safe-area-inset-top))', paddingBottom: 'max(8px, env(safe-area-inset-bottom))' }} onClick={onClose}>
      <div className="w-full max-w-md max-h-full overflow-y-auto overscroll-contain mh-scroll rounded-2xl border-2 border-amber-300/60 bg-slate-950 p-3" onClick={ev => ev.stopPropagation()}>
        <div className="mb-2 flex items-center gap-2">
          <p className="min-w-0 flex-1 text-[13px] font-black text-amber-200">{a.name}と{b.name}の思い出アルバム</p>
        </div>
        <p className="mb-2 text-[10px] text-slate-400">{assistantPeerLvLabel(lv)}・見た掛け合い {talks.length}/{all}</p>
        {lifeOn && <div data-assistant-peer-actions className="mb-3 text-[13px] font-bold text-white">
          <div className="mb-2 flex items-center gap-2">
            <AssistantLifeFaces ids={pair} size={36}/>
            <div className="flex-1">
              {step.nextLv ? `あと${step.need}で友情Lv${step.nextLv}` : '友情Lv 最高'}
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-700"><div className="h-full bg-pink-400" style={{width: `${100 * step.rate}%`}}/></div>
            </div>
          </div>
          {onUseItem && <PlateButton wide tone="pink" data-assistant-peer-give-sheet onClick={openGift}
            gain={left ? `今日あと${left}回` : '上限・朝4時に回復'}>この2人に贈る</PlateButton>}
          {useMsg && <p role="status" data-assistant-peer-use-msg>{useMsg}</p>}
          <p role="status" className="mb-1 mt-3 text-center text-[11px] text-sky-100">{meeting.label}</p>
          <PlateButton thin wide disabled={!!meeting.next} data-peer-introduce={key} onClick={() => meeting.reserve(pair)}>引き合わせる</PlateButton>
        </div>}
        <div className="grid grid-cols-2 gap-2">
          <div className="col-span-2">
            {typeof AssistantLifeChekiRow === 'function' && <AssistantLifeChekiRow pair={pair}/>}
            <p className="mt-2 text-[12px] font-black text-amber-200">友情の写真　{photos.filter(p => lv >= p.lv).length}/{photos.length}</p>
          </div>
          {photos.map(ph => <AssistantPeerPhoto key={ph.lv} pair={pair} photo={ph} open={lv >= ph.lv}/>)}
          <p className="col-span-2 mt-2 text-[12px] font-black text-amber-200">掛け合いの写真　{Math.min(12, talks.length)}/12</p>
          {LIFE_ALBUM_PLACES.slice(7, 19).slice(0, talks.length + 1).map(({ title }, i) => (
            <AssistantPeerPhoto key={title} pair={pair} open={talks.length > i}
              photo={{ title, count: i + 1, scene: i + 8, e: i % 2 ? ['happy', 'wink'] : ['excited', 'happy'] }}/>
          ))}
        </div>
        {typeof onUseItem === 'function' && (() => {
          const playing = st.play && st.play.pair === key;
          return (
            <div className="mt-3">
              {!assistantPeerLifeOn() && ['gift', 'token'].map(kind => (
                <button type="button" key={kind} data-assistant-peer-use={kind} className="min-h-[44px] w-full text-[13px] text-white disabled:opacity-50"
                  disabled={!haveOf(kind) || assistantPeerItemUsedToday(st, kind)} onClick={() => onUseItem(kind, pair)}>
                  {kind === 'gift' ? 'おやつバスケット' : 'おそろいのミサンガ'}　{assistantPeerItemUsedToday(st, kind) ? '使用済み・朝4時に回復' : `持ち ${haveOf(kind)}個`}
                </button>))}
              <button type="button" data-assistant-peer-play={playing ? 'on' : 'off'} onClick={() => assistantPeerSetPlayPair(playing ? null : pair)}
                className="mt-1.5 min-h-[44px] w-full rounded-xl border border-sky-300/50 bg-sky-400/10 px-2 py-1 text-left active:scale-[.98]">
                <span className="block text-[11px] font-black text-sky-100">{playing ? '🎮 遊びに連れていく(いま連れています。押すとやめます)' : '🎮 遊びに連れていく'}</span>
                <span className="block text-[9px] font-bold text-slate-400">遊び終えるたびに、2人が仲良くなります</span>
                <span className="block text-[9px] font-bold text-slate-400">(モンヒロビート・モンヒロバトル・MFバトルカード)</span>
              </button>
            </div>);
        })()}
        <p className="mb-1 mt-3 text-[11px] font-black text-pink-200">見た掛け合い</p>
        {talks.length === 0 && <p className="text-[10px] text-slate-500">2人の掛け合いを見ると、ここに集まります。</p>}
        <div className="space-y-1">
          {talks.map(t => (
            <button key={t.id} type="button" data-assistant-peer-replay={t.id} onClick={() => onReplay && onReplay(t)}
              className="flex w-full items-center gap-2 rounded-lg bg-slate-900/80 px-2 py-1.5 text-left active:scale-[.98]">
              <span className="shrink-0 text-[10px]" aria-hidden="true">{t.special ? '✦' : t.kind === 'event' ? '🎪' : t.kind === 'trio' ? '👥' : t.kind === 'quarrel' || t.kind === 'makeup' ? '🤝' : t.choice ? '💬' : '▶'}</span>
              <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-slate-200">{t.special ? ((t.lv || 5) >= 10 ? '特別なお話・その2' : '特別なお話')
                : t.kind === 'event' ? `ミニイベント「${t.title}」` : t.kind === 'makeup' ? '仲直り' : t.kind === 'quarrel' ? `言い合い: ${firstLine(t)}` : firstLine(t)}</span>
            </button>))}
        </div>
        <div className="sticky -bottom-3 -mx-3 -mb-3 mt-3 bg-slate-950 px-3 pb-3 pt-2" style={{ boxShadow: '0 -10px 12px -4px #020617' }}>
          <button type="button" data-assistant-peer-album-close data-mh-back onClick={onClose} className="min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]">閉じる</button>
        </div>
      </div>
    </div>);
  const albumHost = typeof rotationAwarePortalTarget === 'function' ? rotationAwarePortalTarget() : (typeof document !== 'undefined' ? document.body : null);
  return albumHost && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(albumNode, albumHost) : albumNode;
}

// ---------- プロフィールの関係図(Lv3 から線が出る) ----------
// 会った助手を円に並べ、Lv3 以上のペアを線で結ぶ(太さ・色が Lv で変わる)。下に今日のペアと全部のペアの Lv。行を押すと思い出アルバム
function AssistantPeerMap({ metIds, onReplay, peerItems = null, onUseItem = null, v2 = false, onGivePair = null }) {
  const meeting = useAssistantLifeMeeting();
  const st = useAssistantPeerState();
  // 一覧は仲良し度の高い6組だけ出し、残りは「全部のペアを見る」で広げる
  const [showAll, setShowAll] = React.useState(false);
  const [albumPair, setAlbumPair] = React.useState(null);
  const mapRef = React.useRef(null); const [mapW, setMapW] = React.useState(0); // 新UI: 関係図の幅を画面に合わせる(札が顔・名前に重ならないよう、できるだけ大きく)
  React.useLayoutEffect(() => { const w = mapRef.current && mapRef.current.parentElement ? mapRef.current.parentElement.clientWidth : 0; if (w && w !== mapW) setMapW(w); });
  const ids = (metIds || []).filter(id => assistantById(id) && assistantById(id).id === id);
  if (ids.length < 2) return null;
  const size = v2 ? Math.max(240, Math.min(320, mapW || 260)) : 260, cx = size / 2, cy = v2 ? size / 2 + 2 : size / 2, r = v2 ? Math.round((size - 58) / 2) : 98;
  const boxH = v2 ? size + 12 : size;
  const pos = Object.fromEntries(ids.map((id, i) => {
    const a = -Math.PI / 2 + (2 * Math.PI * i) / ids.length;
    return [id, { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }];
  }));
  const pairs = [];
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) pairs.push([ids[i], ids[j]]);
  const levels = (typeof ASSISTANT_PEER_BOND_LEVELS !== 'undefined' ? ASSISTANT_PEER_BOND_LEVELS : []);
  const lineColor = (lv) => (lv >= 11 ? '#f0abfc' : lv >= 9 ? '#fde68a' : lv >= 7 ? '#fcd34d' : lv >= 5 ? '#f9a8d4' : lv >= 4 ? '#c4b5fd' : '#93c5fd');
  const rows = pairs.map(([a, b]) => ({ a, b, pts: assistantPeerPoints(st, a, b), lv: assistantPeerLevel(st, a, b) }))
    .sort((x, y) => y.pts - x.pts);
  const canMeet = x => assistantPeerLifeOn() && [x.a, x.b].every(id => typeof assistantLifePartnerOk !== 'function' || assistantLifePartnerOk(id));
  const soon = rows.filter(canMeet).map(x => assistantLifeFriendStep(st, x.a, x.b))
    .filter(x => x.nextLv).sort((a, b) => a.need - b.need)[0];
  const daily = st.daily && st.daily.day === assistantPeerDayKey() && st.daily.pair ? st.daily : null;
  const dailyPair = daily ? daily.pair.split('-') : null;
  return (
    <div data-assistant-peer-map className="rounded-2xl border border-white/10 bg-slate-950/85 p-3">
      <p className={v2 ? 'text-[14px] font-black text-pink-200' : 'text-[12px] font-black text-pink-200'}>{v2 ? '🤝 助手どうしの友情Lv' : '助手どうしの関係図'}</p>
      <p className={v2 ? 'mb-2 text-[11.5px] font-bold leading-snug text-slate-200' : 'mb-2 text-[10px] leading-tight text-slate-400'} style={v2 ? { wordBreak: 'auto-phrase' } : undefined}>助手どうしも仲良くなります。{assistantPeerLvLabel(3)} になった2人は線で結ばれます。ペアを押すと思い出アルバムが開きます。</p>
      {soon && <div className="mb-2 border-y border-white/15 py-2 text-[13px] font-bold text-amber-100">
        <p>次のLvにいちばん近い2人</p>
        <button type="button" data-peer-recommend onClick={() => setAlbumPair([soon.a, soon.b])}
          className="flex min-h-[48px] w-full items-center gap-2 text-left text-white">
          <AssistantLifeFaces ids={[soon.a, soon.b]} size={32}/>
          <span>{assistantLifeName(soon.a)}と{assistantLifeName(soon.b)}<br/>
            <span className="text-[11px] text-pink-200">あと{soon.need}でLv{soon.nextLv} ・ {assistantLifeGiftLeft(st) && onUseItem ? '贈る' : '遊びに連れていく'} ▶</span>
          </span>
        </button>
        <p role="status" className="mb-1 text-[11px] text-sky-100">{meeting.label}</p>
        <PlateButton thin wide data-peer-introduce={soon.pk} disabled={!!meeting.next} onClick={() => meeting.reserve([soon.a, soon.b])}>引き合わせる</PlateButton>
      </div>}
      {v2 && (<div data-assistant-peer-legend className="mb-2 rounded-xl border border-white/10 bg-slate-900/70 px-2.5 py-2">
        <p className="text-[11.5px] font-black text-slate-100">線の見方(太さ・色=友情Lv。数字は Lv)</p>
        <div className="mt-1 flex flex-wrap gap-1">
          {[['Lv3', '#93c5fd', 3], ['Lv4', '#c4b5fd', 4], ['Lv5〜6', '#f9a8d4', 5], ['Lv7〜8', '#fcd34d', 7], ['Lv9〜10', '#fde68a', 9], ['Lv11〜', '#f0abfc', 11]].map(([t, c, n]) => (
            <span key={t} className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[11px] font-black text-slate-100"><i className="inline-block w-5 rounded-full" style={{ background: c, height: Math.min(8, n * 0.9) }}/>{t}</span>))}
        </div>
        <p className="mt-1 text-[11.5px] font-bold leading-snug text-slate-200" style={{ wordBreak: 'auto-phrase' }}>Lv1〜2 はまだ線がありません。Lv3 で線が結ばれます。線や下のペアを押すと、そのペアの思い出アルバムが開きます。</p>
        <p className="mt-1 text-[11.5px] font-bold leading-snug text-emerald-200" style={{ wordBreak: 'auto-phrase' }}>友情ポイントがたまる: 掛け合いを見る +2・返事をする +3・おやつ屋さんや広場で一緒に過ごす +2・贈り物(いちばん多くて +45)。「あと」はこのポイントです。</p>
      </div>)}
      {!assistantPeerLifeOn() && dailyPair && dailyPair.every(id => ids.includes(id)) && (
        <button type="button" data-assistant-peer-daily onClick={() => setAlbumPair(dailyPair)}
          className="mb-2 flex w-full items-center gap-2 rounded-xl border border-amber-300/50 bg-amber-400/10 px-2 py-1.5 text-left active:scale-[.98]">
          <span className="text-[10px] font-black text-amber-200">今日のペア</span>
          <span className="min-w-0 flex-1 truncate text-[11px] font-black text-white">{assistantById(dailyPair[0]).name} × {assistantById(dailyPair[1]).name}</span>
          <span className="text-[10px] font-black text-amber-200">{daily.done ? '達成！' : `掛け合い ${daily.seen}/${ASSISTANT_PEER_DAILY_GOAL}`}</span>
        </button>)}
      {st.play && st.play.pair && st.play.pair.split('-').every(id => ids.includes(id)) && (
        <p data-assistant-peer-playing className="mb-2 text-[10px] font-bold text-sky-200">🎮 遊びに連れているペア: {st.play.pair.split('-').map(id => assistantById(id).name).join(' × ')}</p>)}
      <div ref={mapRef} className="relative mx-auto" style={{ width: size, height: boxH }}>
        <svg width={size} height={boxH} className="absolute inset-0" style={v2 ? { pointerEvents: 'none' } : undefined} aria-hidden="true">
          {rows.filter(x => x.lv >= 3).map(x => (
            <line key={`${x.a}-${x.b}`} data-assistant-peer-link={assistantPeerPairKey(x.a, x.b)} x1={pos[x.a].x} y1={pos[x.a].y} x2={pos[x.b].x} y2={pos[x.b].y}
              stroke={lineColor(x.lv)} strokeWidth={Math.min(12, x.lv * 0.8)} strokeLinecap="round" opacity="0.85"/>))}
        </svg>
        {ids.map(id => { const who = assistantById(id); return (
          <div key={id} data-assistant-peer-node={id} className="absolute flex flex-col items-center" style={{ left: pos[id].x - 24, top: pos[id].y - 24, width: 48 }}>
            <AssistantFace who={who} size={48} accent={who.accent}/>
            <span className={`mt-0.5 whitespace-nowrap ${v2 ? 'text-[10.5px]' : 'text-[9px]'} font-black text-slate-200`}>{who.name}</span>
          </div>); })}
        {v2 && (<svg width={size} height={boxH} className="absolute inset-0" style={{ pointerEvents: 'none' }}>
          {v2 && (() => { const put = []; return rows.filter(x => x.lv >= 3).map(x => {
              // 札(Lv)は、顔と名前・ほかの札に重ならない位置(線の上の 50%→40%→60%…)に置く
              const at = (t) => ({ x: pos[x.a].x + (pos[x.b].x - pos[x.a].x) * t, y: pos[x.a].y + (pos[x.b].y - pos[x.a].y) * t });
              const hit = (q) => ids.some(id => Math.abs(q.x - pos[id].x) < 40 && q.y > pos[id].y - 34 && q.y < pos[id].y + 52) || put.some(o => Math.abs(q.x - o.x) < 30 && Math.abs(q.y - o.y) < 18);
              const dx = pos[x.b].x - pos[x.a].x, dy = pos[x.b].y - pos[x.a].y, dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl;
              const cand = []; for (const t of [0.5, 0.45, 0.55, 0.4, 0.6, 0.35, 0.65, 0.3, 0.7, 0.25, 0.75, 0.2, 0.8]) for (const o of [0, 14, -14, 24, -24, 34, -34]) { const c = at(t); cand.push({ x: c.x + nx * o, y: c.y + ny * o }); }
              const inside = (c) => c.x > 16 && c.x < size - 16 && c.y > 8 && c.y < boxH - 8;
              const q = cand.find(c => inside(c) && !hit(c)) || at(0.5); put.push(q); const mx = q.x, my = q.y; return (
            <g key={`t-${x.a}-${x.b}`} data-assistant-peer-link-lv={assistantPeerPairKey(x.a, x.b)} style={{ pointerEvents: 'auto', cursor: 'pointer' }} onClick={() => setAlbumPair([x.a, x.b])}>
              <line x1={pos[x.a].x} y1={pos[x.a].y} x2={pos[x.b].x} y2={pos[x.b].y} stroke="transparent" strokeWidth="22"/>
              <rect x={mx - 13} y={my - 8} width="26" height="16" rx="8" fill="#0f172a" stroke={lineColor(x.lv)} strokeWidth="1.5"/>
              <text x={mx} y={my + 3.5} textAnchor="middle" fontSize="10" fontWeight="900" fill="#fff">Lv{x.lv}</text>
            </g>); }); })()}
        </svg>)}
      </div>
      <div className="mt-3 space-y-1">
        {(showAll ? rows : rows.slice(0, 6)).map(x => { const A = assistantById(x.a), B = assistantById(x.b); const stage = levels.find(s => s.level === x.lv); const nextStage = levels.find(s => s.level === x.lv + 1);
          // 新UI(助手ライフの「きずな」): 押せる高さの行に、次の段まであといくつ・そこで何が開くか(2026-11-11 改善案6)
          const row = button => (
            <div key={assistantPeerPairKey(x.a, x.b)} className="pb-2">
              {button}
              {canMeet(x) && <div className="flex items-center gap-2 px-1 pt-1">
                <span className="min-w-0 flex-1 text-[11px] font-bold text-sky-100">{meeting.label}</span>
                <PlateButton thin data-peer-introduce={assistantPeerPairKey(x.a, x.b)} disabled={!!meeting.next}
                  onClick={() => meeting.reserve([x.a, x.b])}>引き合わせる</PlateButton>
              </div>}
            </div>);
          if (v2 || assistantPeerLifeOn()) { const opens = nextStage && typeof assistantLifePeerNextOpens === 'function' ? assistantLifePeerNextOpens(x.a, x.b, nextStage.level) : ''; return row(
            <button key={`${x.a}-${x.b}`} type="button" data-assistant-peer-row={assistantPeerPairKey(x.a, x.b)} data-assistant-peer-row-v2 onClick={() => setAlbumPair([x.a, x.b])}
              className="block w-full min-h-[48px] rounded-xl border border-white/15 bg-slate-900/80 px-2.5 py-1.5 text-left active:scale-[.98]">
              <span className="flex items-baseline gap-2">
                <b className="min-w-0 flex-1 truncate text-[13px] text-white">{A.name} × {B.name}</b>
                <span className="whitespace-nowrap text-[12px] font-black text-pink-200">Lv{x.lv}{stage ? ` ${assistantPeerStageName(stage)}` : ''}</span>
                <span className="text-[12px] font-black text-slate-300" aria-hidden="true">›</span>
              </span>
              <span className="mt-1 flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-slate-700" aria-hidden="true"><span className="block h-full bg-pink-400" style={{ width: `${nextStage ? Math.min(100, Math.round(100 * (x.pts - stage.min) / (nextStage.min - stage.min))) : 100}%` }}/></span>
<span data-assistant-peer-next className="min-w-0 flex-1 text-[11.5px] font-bold leading-snug text-emerald-300" style={{ wordBreak: 'auto-phrase' }}>{nextStage ? <>あと<b className="text-amber-200">{nextStage.min - x.pts}ポイント</b>で Lv{nextStage.level}「{assistantPeerStageName(nextStage)}」{(() => { const gain = (typeof ASSISTANT_LIFE_PEER_LV_GAIN !== 'undefined' && ASSISTANT_LIFE_PEER_LV_GAIN[nextStage.level]) || opens; return gain ? <span data-assistant-peer-gain className="block text-emerald-200">Lv{nextStage.level}になると → {gain}</span> : null; })()}</> : '1番上まで来ました'}</span>
              </span>
            </button>); }
          return (
            <button key={`${x.a}-${x.b}`} type="button" data-assistant-peer-row={assistantPeerPairKey(x.a, x.b)} onClick={() => setAlbumPair([x.a, x.b])}
              className="flex w-full items-center gap-2 rounded-lg bg-slate-900/70 px-2 py-1 text-left active:scale-[.98]">
              <span className="min-w-0 flex-1 truncate text-[10px] font-bold text-slate-200">{A.name} × {B.name}</span>
              <span className="whitespace-nowrap text-[10px] font-black text-pink-200">Lv{x.lv}{stage ? ` ${assistantPeerStageName(stage)}` : ''}</span>
              {/* 助手たちの今: あと何点で次の段か(UX-REVIEW の3) */}
              {assistantPeerLifeOn() && nextStage && <span data-assistant-peer-next className="whitespace-nowrap text-[9px] font-bold text-slate-400">あと{nextStage.min - x.pts}</span>}
              <span className="w-14 h-1.5 shrink-0 overflow-hidden rounded-full bg-slate-700" aria-hidden="true">
                <span className="block h-full bg-pink-400" style={{ width: `${nextStage ? Math.min(100, Math.round(100 * (x.pts - stage.min) / (nextStage.min - stage.min))) : 100}%` }}/>
              </span>
            </button>); })}
        {rows.length > 6 && (
          <button type="button" data-assistant-peer-more onClick={() => setShowAll(v => !v)}
            className={v2 ? 'min-h-[44px] w-full rounded-xl border border-white/20 text-[12px] font-black text-slate-200 active:scale-[.98]' : 'w-full rounded-lg border border-white/10 py-1.5 text-[10px] font-bold text-slate-300 active:scale-[.98]'}>
            {showAll ? 'たたむ' : `全部のペアを見る(${rows.length}組)`}
          </button>)}
      </div>
      {albumPair && <AssistantPeerAlbum pair={albumPair} onClose={() => setAlbumPair(null)} onReplay={(t) => { setAlbumPair(null); if (onReplay) onReplay(t); }}
        onGivePair={onGivePair ? (p) => { setAlbumPair(null); onGivePair(p); } : null}
        peerItems={peerItems} onUseItem={onUseItem ? async (kind, pair) => { const talk = await onUseItem(kind, pair); if (talk) { setAlbumPair(null); if (onReplay) onReplay(talk); } return talk; } : null}/>}
    </div>
  );
}

// ---------- API 版の掛け合いを頼む(段階3・kind:'peer_talks') ----------
// HOME に入ったときに呼ぶ。その日にまだ見ていない作った掛け合いが無く、頼んだ回数が上限より少ないときだけ頼む。
// 失敗・上限・オフラインのときは何もしない(台本版だけで流れる)。送るのは、会ったペアと呼び方・仲良し度、
// 遊んだ記録(数字だけ・buildAssistantDailyStats)、30日以内に話した助手の思い出メモ(ないしょを除く)。会話の本文は送らない
let assistantPeerGenBusy = false;
const assistantPeerRequestGen = async ({ metIds, stats }) => {
  if (!assistantPeerApiEnabled() || assistantPeerGenBusy) return 'skip';
  await ASSISTANT_PEER_STORE.load();
  const st = ASSISTANT_PEER_STORE.state;
  const day = assistantPeerDayKey();
  const gen = st.gen && st.gen.day === day ? st.gen : { day, asked: 0, talks: [] };
  const met = (metIds || []).filter(id => typeof ASSISTANT_PEER_CALLS !== 'undefined' && ASSISTANT_PEER_CALLS[id]);
  const seen = st.log.map(x => x.id);
  if (gen.talks.some(t => !seen.includes(t.id) && t.pair.every(id => met.includes(id)))) return 'cached';
  if (gen.asked >= ASSISTANT_PEER_GEN_ASK_MAX || met.length < 2) return 'skip';
  const pairs = [];
  for (let i = 0; i < met.length; i++) for (let j = i + 1; j < met.length; j++) {
    const a = met[i], b = met[j], lv = assistantPeerLevel(st, a, b);
    pairs.push({ a, b, lv, ab: assistantPeerCall(a, b), ba: assistantPeerCall(b, a) });
  }
  assistantPeerGenBusy = true;
  const asked = { ...gen, asked: gen.asked + 1 };
  ASSISTANT_PEER_STORE.set({ gen: asked });
  try { storeSet(ASSISTANT_PEER_TALK_GEN_KEY, asked, false); } catch {}
  try {
    const [rawMemo, rawMemoV2, rawLast] = await Promise.all([storeGet(ASSISTANT_CHAT_MEMO_KEY, {}, false), storeGet(ASSISTANT_CHAT_MEMO_V2_KEY, {}, false), storeGet(ASSISTANT_CHAT_LAST_KEY, {}, false)]);
    const peerMemos = assistantPeerMemosFor(null, normalizeAssistantChatMemo(rawMemoV2, rawMemo), normalizeAssistantChatLast(rawLast));
    const breederId = await ensureBreederId();
    const res = await assistantChatPost({ kind: 'peer_talks', breederId: breederId || 'unknown', pairs, peerMemos, stats }, ASSISTANT_CHAT_MAKE_TIMEOUT_MS);
    if (!res || res.ok !== true || !Array.isArray(res.talks)) return 'failed';
    const stamp = `${day.replace(/-/g, '')}-${asked.asked}`;
    const next = normalizeAssistantPeerGen({ day, asked: asked.asked, talks: [...asked.talks, ...res.talks.map((t, i) => ({ ...t, id: `gen-${stamp}-${i + 1}` }))] });
    ASSISTANT_PEER_STORE.set({ gen: next });
    try { storeSet(ASSISTANT_PEER_TALK_GEN_KEY, next, false); } catch {}
    return next.talks.length > asked.talks.length ? 'ok' : 'failed';
  } catch { return 'failed'; } finally { assistantPeerGenBusy = false; }
};
