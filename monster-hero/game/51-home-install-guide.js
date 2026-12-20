const MH_HOME_SCREEN_GUIDE_KEY = 'mh_home_screen_guide_v1';
const MH_HOME_SCREEN_GUIDE_GAP_MS = 14 * 24 * 60 * 60 * 1000;
const MH_HOME_SCREEN_GUIDE_MAX_AUTO = 3;
const MH_HOME_SCREEN_GUIDE_FIRST_WAIT_MS = 60 * 60 * 1000;
function mhIsIphoneSafariBrowser(ua) {
  try {
    if (typeof window === 'undefined' || !window.navigator) return false;
    if (typeof mhIsIosHomeScreenApp === 'function' && mhIsIosHomeScreenApp()) return false;
    const text = String(ua == null ? window.navigator.userAgent || '' : ua);
    if (!/iPhone|iPod/.test(text)) return false;
    if (!/Safari\//.test(text) || !/Version\//.test(text)) return false;
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|YJApp|DuckDuckGo|Line\/|FBAN|FBAV|Instagram|Twitter|MicroMessenger|KAKAOTALK/i.test(text)) return false;
    return true;
  } catch (_) {
    return false;
  }
}
function mhIsIphoneInAppBrowser(ua) {
  try {
    if (typeof window === 'undefined' || !window.navigator) return false;
    if (typeof mhIsIosHomeScreenApp === 'function' && mhIsIosHomeScreenApp()) return false;
    const text = String(ua == null ? window.navigator.userAgent || '' : ua);
    if (!/iPhone|iPod/.test(text)) return false;
    if (/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|DuckDuckGo/i.test(text)) return false;
    if (/Line\/|FBAN|FBAV|Instagram|Twitter|MicroMessenger|KAKAOTALK|GSA\/|YJApp/i.test(text)) return true;
    return !(/Safari\//.test(text) && /Version\//.test(text));
  } catch (_) {
    return false;
  }
}
function mhHomeScreenGuideMode(ua) {
  if (mhIsIphoneSafariBrowser(ua)) return 'safari';
  if (mhIsIphoneInAppBrowser(ua)) return 'inapp';
  return null;
}
const MH_HOME_SCREEN_HOWTO_STEPS_IMAGE = 'images/guide/home-screen-howto-steps.jpg';
const MH_HOME_SCREEN_HOWTO_ADD_IMAGE = 'images/guide/home-screen-howto-add.jpg';
const MH_HOME_SCREEN_RESTORE_TEXT = '遊び始める前に、タイトルの設定から戻します。ホーム画面のアイコンから開き、タイトル画面の「設定」→「データ引き継ぎ」→「復元」で、保存したファイル(またはコピーしたコード)を読み込みます。';
function normalizeHomeScreenGuideState(value) {
  const src = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const num = v => Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0;
  return {
    firstSeenAt: num(src.firstSeenAt),
    lastShownAt: num(src.lastShownAt),
    autoCount: Math.min(99, Math.floor(num(src.autoCount))),
    never: src.never === true
  };
}
function readHomeScreenGuideState() {
  try {
    return normalizeHomeScreenGuideState(JSON.parse(window.localStorage.getItem(MH_HOME_SCREEN_GUIDE_KEY) || 'null'));
  } catch (_) {
    return normalizeHomeScreenGuideState(null);
  }
}
function writeHomeScreenGuideState(next) {
  try {
    window.localStorage.setItem(MH_HOME_SCREEN_GUIDE_KEY, JSON.stringify(normalizeHomeScreenGuideState(next)));
  } catch (_) {}
}
function homeScreenGuideAutoDue(state, now) {
  const s = normalizeHomeScreenGuideState(state);
  if (s.never || s.autoCount >= MH_HOME_SCREEN_GUIDE_MAX_AUTO) return false;
  if (!s.firstSeenAt || now - s.firstSeenAt < MH_HOME_SCREEN_GUIDE_FIRST_WAIT_MS) return false;
  if (s.lastShownAt && now - s.lastShownAt < MH_HOME_SCREEN_GUIDE_GAP_MS) return false;
  return true;
}
function HomeScreenGuideSheet({
  onClose,
  onNever = null,
  onOpenBackup,
  mode = null
}) {
  const kind = mode || mhHomeScreenGuideMode() || 'safari';
  const inApp = kind === 'inapp';
  const w = x => typeof x === 'string' && typeof jaWrap === 'function' ? React.createElement("span", {
    style: typeof JA_WRAP_STYLE !== 'undefined' ? JA_WRAP_STYLE : undefined
  }, jaWrap(x)) : x;
  const step = (no, title, body) => React.createElement("li", {
    "data-home-screen-guide-step": no,
    className: "flex gap-2.5 rounded-2xl border border-white/10 bg-slate-950/70 p-3 text-left"
  }, React.createElement("span", {
    className: "flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-400 text-[12px] font-black text-slate-950"
  }, no), React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("div", {
    className: "text-[12px] font-black leading-snug text-white"
  }, w(title)), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold leading-relaxed text-slate-300"
  }, w(body))));
  const backupText = inApp ? ['「データ引き継ぎ」の「バックアップコードを作成」→「コードをコピー」で控え、メモなどに貼って残します。', '(「バックアップファイルを保存(.mhsave)」でも作れます)'] : ['「データ引き継ぎ」の「バックアップファイルを保存(.mhsave)」を押し、「ファイルに保存」を選びます。', '(「バックアップコードを作成」→「コードをコピー」でも作れます)'];
  const backupBody = React.createElement(React.Fragment, null, w(backupText[0]), React.createElement("br", null), w(backupText[1]), React.createElement("button", {
    type: "button",
    "data-home-screen-guide-backup": true,
    onClick: onOpenBackup,
    className: "mt-2 block min-h-[44px] w-full rounded-xl bg-indigo-600 px-3 text-[12px] font-black text-white active:scale-95"
  }, "💾 データ引き継ぎを開く"));
  const addBody = 'Safari の下にある共有ボタン(四角から上向きの矢印)を押し、「ホーム画面に追加」→ 右上の「追加」。';
  return React.createElement("div", {
    "data-home-screen-guide": kind,
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "ホーム画面に追加",
    className: "fixed inset-0 flex items-center justify-center p-4",
    style: {
      position: 'fixed',
      inset: 0,
      zIndex: 85000,
      backgroundColor: 'rgba(0,0,0,0.82)'
    }
  }, React.createElement("div", {
    className: "w-full max-w-sm max-h-full overflow-y-auto mh-scroll rounded-3xl border border-amber-300/60 bg-slate-900 p-4 shadow-2xl"
  }, React.createElement("div", {
    className: "mh-dialog-head flex items-start justify-between gap-2"
  }, React.createElement("h3", {
    className: "text-[16px] font-black leading-snug text-white"
  }, w(inApp ? '📲 Safari で開いて、ホーム画面に追加しよう' : '📲 ホーム画面に追加して遊ぼう'))), React.createElement("p", {
    className: "mt-1 text-[11px] font-bold leading-relaxed text-slate-300"
  }, w(inApp ? 'いまは X や LINE などのアプリの中で開いています。Safari で開いてホーム画面に追加すると、アプリのように画面が広くなり、ブラウザの操作が出なくなります。' : 'アプリのように画面が広くなり、ブラウザの操作(画面の左端をなぞると戻る、など)が出なくなります。')), React.createElement("div", {
    "data-home-screen-guide-warning": true,
    className: "mt-3 rounded-2xl border border-red-300/70 bg-red-950/60 p-3 text-left"
  }, React.createElement("div", {
    className: "text-[12px] font-black text-red-200"
  }, w(inApp ? '⚠ 開き直す前に、必ずバックアップを作ってください' : '⚠ 追加する前に、必ずバックアップを作ってください')), React.createElement("div", {
    className: "mt-1 text-[11px] font-bold leading-relaxed text-red-100/90"
  }, w(inApp ? 'アプリの中の画面と、Safari・ホーム画面のアプリでは、保存データが別々です。そのまま開き直すと、初めからになります。' : 'iPhone では、ホーム画面のアプリと Safari で保存データが別々です。そのまま追加すると、アプリのほうは 初めからになります。'))), inApp && React.createElement("img", {
    "data-home-screen-guide-image": "steps",
    src: MH_HOME_SCREEN_HOWTO_STEPS_IMAGE,
    alt: "ホーム画面に追加する方法(リンクを押す → ブラウザで開く → ホーム画面に追加)",
    loading: "lazy",
    className: "mt-3 block w-full rounded-2xl"
  }), React.createElement("ol", {
    className: "mt-3 space-y-2"
  }, inApp ? React.createElement(React.Fragment, null, step(1, 'いまの画面でバックアップを作る', backupBody), step(2, 'ブラウザ(Safari)で開く', 'アプリの画面の「⋮」や共有のボタンから「ブラウザで開く」(または「Safari で開く」)を選びます。X なら、画面の下の「github.io」の右にある「⋮」から選べます(絵の③)。'), step(3, 'ホーム画面に追加する', addBody + '(絵の④)'), step(4, '追加したアイコンから開いて、データを戻す', MH_HOME_SCREEN_RESTORE_TEXT)) : React.createElement(React.Fragment, null, step(1, 'いまの Safari でバックアップを作る', backupBody), step(2, 'ホーム画面に追加する', React.createElement(React.Fragment, null, addBody, React.createElement("img", {
    "data-home-screen-guide-image": "add",
    src: MH_HOME_SCREEN_HOWTO_ADD_IMAGE,
    alt: "共有ボタンから「ホーム画面に追加」を選ぶ",
    loading: "lazy",
    className: "mx-auto mt-2 block w-full max-w-[220px] rounded-xl"
  }))), step(3, '追加したアイコンから開いて、データを戻す', MH_HOME_SCREEN_RESTORE_TEXT))), React.createElement("p", {
    className: "mt-3 text-[10px] font-bold leading-relaxed text-slate-400"
  }, w(inApp ? '戻したあとは、ホーム画面のアイコンから遊んでください。アプリの中の画面とホーム画面のアプリの両方で遊ぶと、進み方が別々になります。' : '戻したあとは、ホーム画面のアイコンから遊んでください。Safari とアプリの両方で遊ぶと、進み方が別々になります。')), React.createElement("div", {
    className: "mt-3 flex gap-2"
  }, onNever && React.createElement("button", {
    type: "button",
    "data-home-screen-guide-never": true,
    onClick: onNever,
    className: "min-h-[44px] flex-1 rounded-xl border border-white/10 bg-slate-800 px-2 text-[11px] font-black text-slate-300 active:scale-95"
  }, "もう表示しない"), React.createElement("button", {
    type: "button",
    "data-home-screen-guide-close": true,
    onClick: onClose,
    className: "mh-button min-h-[44px] flex-1 rounded-xl bg-amber-400 px-2 text-[12px] font-black text-slate-950 active:scale-95"
  }, "閉じる"))));
}
function HomeScreenGuideAuto({
  onOpenBackup
}) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!mhHomeScreenGuideMode()) return undefined;
    const first = readHomeScreenGuideState();
    if (!first.firstSeenAt) writeHomeScreenGuideState({
      ...first,
      firstSeenAt: Date.now()
    });
    let tries = 0,
      timer = null,
      alive = true;
    const busy = () => {
      try {
        return [...document.querySelectorAll('.fixed, [role="dialog"], .mh-title-modal')].some(el => {
          if (el.closest('[data-home-screen-guide]')) return false;
          const st = window.getComputedStyle(el);
          if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) === 0) return false;
          const z = Number(st.zIndex);
          const r = el.getBoundingClientRect();
          return Number.isFinite(z) && z >= 40 && r.width * r.height >= window.innerWidth * window.innerHeight * 0.3;
        });
      } catch (_) {
        return true;
      }
    };
    const tick = () => {
      if (!alive) return;
      const now = Date.now();
      if (!homeScreenGuideAutoDue(readHomeScreenGuideState(), now)) return;
      if (busy()) {
        if (++tries < 20) timer = setTimeout(tick, 3000);
        return;
      }
      const s = readHomeScreenGuideState();
      writeHomeScreenGuideState({
        ...s,
        lastShownAt: now,
        autoCount: s.autoCount + 1
      });
      setOpen(true);
    };
    timer = setTimeout(tick, 4000);
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, []);
  if (!open) return null;
  return React.createElement(HomeScreenGuideSheet, {
    onClose: () => setOpen(false),
    onNever: () => {
      writeHomeScreenGuideState({
        ...readHomeScreenGuideState(),
        never: true
      });
      setOpen(false);
    },
    onOpenBackup: onOpenBackup
  });
}
const MISSION_PROGRESS_EVENT = 'mh:mission-progress';
const missionNotify = (event, amount = 1) => {
  try {
    if (typeof window !== 'undefined' && typeof CustomEvent === 'function') window.dispatchEvent(new CustomEvent(MISSION_PROGRESS_EVENT, {
      detail: {
        event,
        amount
      }
    }));
  } catch (_) {}
};
const MISSION_DAILY_LINE_URL = `${typeof SUPABASE_URL !== 'undefined' ? SUPABASE_URL : ''}/functions/v1/mission-daily-line`;
const MISSION_DAILY_LINE_KEY = 'mh_mission_daily_line_v1';
const MISSION_DAILY_LINE_IDS = Object.freeze(['mua', 'kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin']);
const MISSION_DAILY_LINE_TRIES = 3,
  MISSION_DAILY_LINE_RETRY_MS = 10 * 60 * 1000,
  MISSION_DAILY_LINE_WAIT_MS = 8000;
const MISSION_WEEKDAY_NAMES = Object.freeze(['日', '月', '火', '水', '木', '金', '土']);
const MISSION_DAILY_LINE_TASKS = Object.freeze({
  0: 'フレンドの家へ行く',
  1: 'モンヒロビートを1曲クリアする',
  2: 'MFバトルカードで1回勝つ',
  3: 'クイックモードを1回クリアする',
  4: 'プロモードを1回クリアする',
  5: '種族チャレンジを1回クリアする',
  6: 'アイテムを1個使う'
});
const MISSION_DAILY_LINE_FALLBACK = Object.freeze({
  mua: '今日は{day}曜日！{task}と、{reward}がもらえるよ♪',
  kiki: '今日は{day}曜日でつ。{task}と、{reward}がもらえまつよ♪',
  momosuke: '今日は{day}曜日！！ {task}と{reward}もらえるよ♡ ももと一緒にやろ！！',
  dra: '今日は{day}曜日だな。{task}と、{reward}がもらえるからな。えへへ',
  atsu: '今日は{day}曜日！ とりあえず{task}と{reward}もらえるよ笑',
  kyuko: 'ほい！ 今日は{day}曜日ぃ。{task}と{reward}もらえるよ〜',
  sorashido: '今日は{day}曜日ですねー！ {task}と{reward}がもらえます笑',
  erubin: '今日は{day}曜日だね。{task}と、{reward}がもらえるよ。無理しない程度にね'
});
const missionLineRewardText = r => {
  const n = Math.max(0, Math.floor(Number(r && r.amount) || 0)).toLocaleString();
  if (!r) return '';
  if (r.type === 'diamond') return `ダイヤ${n}`;
  if (r.type === 'beatPoint') return `ビートP${n}`;
  const name = r.type === 'gameItem' ? (typeof giftItemRewardInfo === 'function' && giftItemRewardInfo(r.itemId) || {}).name || '' : typeof GIFT_REWARD_LABELS !== 'undefined' && GIFT_REWARD_LABELS[r.type] || '';
  if (!name) return '';
  return `${name}${n}${/(券|チケット)$/.test(name) ? '枚' : '個'}`;
};
const missionDailyLineFacts = (now = Date.now()) => {
  const wd = typeof missionPeriodWeekday === 'function' ? missionPeriodWeekday(now) : new Date(Number(now) + 5 * 3600000).getUTCDay();
  const m = typeof DAILY_ROTATION_MISSIONS !== 'undefined' ? DAILY_ROTATION_MISSIONS[wd] : null;
  const reward = m ? m.rewards.map(missionLineRewardText).filter(Boolean).join('と') : '';
  return {
    weekday: wd,
    day: MISSION_WEEKDAY_NAMES[wd] || '',
    task: MISSION_DAILY_LINE_TASKS[wd] || '',
    reward
  };
};
const missionDailyLineValid = t => typeof t === 'string' && t.length > 0 && t.length <= 90 && t.split('{task}').length === 2 && t.split('{reward}').length === 2 && !/[0-9０-９]/.test(t) && !/[\r\n]/.test(t) && !/https?:|www\./i.test(t) && !/[<>]/.test(t);
const missionDailyLineFill = (template, facts) => String(template).split('{day}').join(facts.day).split('{task}').join(facts.task).split('{reward}').join(facts.reward);
const missionDailyLineFor = (who, aiLines, facts = missionDailyLineFacts()) => {
  const id = MISSION_DAILY_LINE_IDS.includes(who) ? who : 'mua';
  if (!facts.task || !facts.reward) return null;
  const ai = aiLines && typeof aiLines === 'object' ? aiLines[id] : null;
  return {
    who: id,
    text: missionDailyLineFill(missionDailyLineValid(ai) ? ai : MISSION_DAILY_LINE_FALLBACK[id], facts),
    ai: missionDailyLineValid(ai)
  };
};
const normalizeMissionDailyLine = v => {
  const r = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const lines = {};
  if (r.lines && typeof r.lines === 'object' && !Array.isArray(r.lines)) MISSION_DAILY_LINE_IDS.forEach(id => {
    if (missionDailyLineValid(r.lines[id])) lines[id] = r.lines[id];
  });
  const tries = Number.isFinite(Number(r.tries)) ? Math.max(0, Math.floor(Number(r.tries))) : 0;
  return {
    day: typeof r.day === 'string' ? r.day : '',
    lines,
    tries,
    at: Number.isFinite(Number(r.at)) ? Number(r.at) : 0
  };
};
const missionDailyLineShouldFetch = (saved, today, now = Date.now()) => {
  const s = normalizeMissionDailyLine(saved);
  if (s.day !== today) return true;
  if (Object.keys(s.lines).length) return false;
  return s.tries < MISSION_DAILY_LINE_TRIES && now - s.at >= MISSION_DAILY_LINE_RETRY_MS;
};
const missionDailyLineOpen = () => typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.missionDailyLine === true;
const missionDailyLineFetch = async () => {
  if (!missionDailyLineOpen() || typeof fetch === 'undefined') return null;
  const ac = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => {
    if (ac) ac.abort();
  }, MISSION_DAILY_LINE_WAIT_MS);
  try {
    const r = await fetch(MISSION_DAILY_LINE_URL, {
      method: 'POST',
      headers: typeof SB_HEADERS !== 'undefined' ? SB_HEADERS : {
        'Content-Type': 'application/json'
      },
      body: '{}',
      signal: ac ? ac.signal : undefined
    });
    const res = r.ok ? await r.json() : null;
    return res && res.ok === true && res.lines && typeof res.lines === 'object' ? normalizeMissionDailyLine({
      lines: res.lines
    }).lines : null;
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
};
const useMissionDailyLines = () => {
  const [lines, setLines] = useState({});
  useEffect(() => {
    let live = true;
    (async () => {
      const today = typeof jstDayKey4 === 'function' ? jstDayKey4() : '';
      let saved = null;
      try {
        saved = await storeGet(MISSION_DAILY_LINE_KEY, null, false);
      } catch (e) {
        saved = null;
      }
      const s = normalizeMissionDailyLine(saved);
      if (s.day === today && live) setLines(s.lines);
      if (!missionDailyLineOpen() || !missionDailyLineShouldFetch(saved, today)) return;
      const got = await missionDailyLineFetch();
      const next = got && Object.keys(got).length ? {
        day: today,
        lines: got,
        tries: (s.day === today ? s.tries : 0) + 1,
        at: Date.now()
      } : {
        day: today,
        lines: {},
        tries: (s.day === today ? s.tries : 0) + 1,
        at: Date.now()
      };
      try {
        await storeSet(MISSION_DAILY_LINE_KEY, next, false);
      } catch (e) {}
      if (live) setLines(next.lines);
    })();
    return () => {
      live = false;
    };
  }, []);
  return lines;
};
const missionRewardChipText = r => giftRewardText(r);
function MissionsScreen({
  gifts,
  missions,
  missionTab,
  onSelectTab,
  onBack,
  onClaim,
  onClaimAll,
  ownedItems = null
}) {
  const state = normalizeMissions(missions),
    defs = MISSION_DEFS[missionTab];
  const bond = typeof useAssistantBond === 'function' ? useAssistantBond() : null;
  const aiLines = useMissionDailyLines();
  const dailyLine = missionDailyLineFor(bond && bond.assistantId, aiLines);
  const [room, setRoom] = useState(() => typeof ASSISTANT_LIFE_GIFT_STORE !== 'undefined' && ASSISTANT_LIFE_GIFT_STORE.loaded ? ASSISTANT_LIFE_GIFT_STORE.state.room : null);
  useEffect(() => {
    let live = true;
    if (typeof ASSISTANT_LIFE_GIFT_STORE !== 'undefined') void ASSISTANT_LIFE_GIFT_STORE.load().then(st => {
      if (live) setRoom(st.room || null);
    }).catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const sent = missionTab === 'daily' ? state.sentDaily : missionTab === 'weekly' ? state.sentWeekly : state.sentMonthly;
  const resetAt = missionNextReset(missionTab);
  const periodNow = missionTab === 'daily' ? state.dailyPeriod : missionTab === 'weekly' ? state.weeklyPeriod : state.monthlyPeriod;
  const inGiftBox = m => (Array.isArray(gifts) ? gifts : []).some(g => g?.id === `gift_mission_${missionTab}_${periodNow}_${m.id}` && !g.claimedAt);
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ミッション",
    onBack: onBack,
    backLabel: "ホームへ戻る"
  }), (() => {
    const claimable = missionClaimableCount(state) > 0;
    const allDone = ['daily', 'weekly', 'monthly'].every(t => MISSION_DEFS[t].every(m => missionValue(state, t, m) >= m.target));
    return React.createElement("div", {
      className: "shrink-0 w-full max-w-md mx-auto mb-2"
    }, dailyLine && missionTab === 'daily' ? React.createElement("div", {
      "data-mission-daily-line": true
    }, React.createElement(AssistantBubble, {
      key: `line-${dailyLine.who}`,
      assistantId: dailyLine.who,
      line: dailyLine.text,
      helpRef: "items/missions",
      expression: "happy",
      compact: true,
      collapseKey: "screen:missions"
    })) : React.createElement(AssistantBubble, {
      key: claimable ? 'claim' : 'normal',
      scene: claimable ? 'missionsClaimable' : 'missionsNormal',
      condition: claimable && allDone ? 'allDone' : null,
      compact: true
    }));
  })(), React.createElement(ScreenTabs, {
    value: missionTab,
    onChange: onSelectTab,
    items: [{
      id: 'daily',
      label: React.createElement(React.Fragment, null, "デイリー", tabCountBadge(missionClaimableList(state, 'daily').length))
    }, {
      id: 'weekly',
      label: React.createElement(React.Fragment, null, "ウィークリー", tabCountBadge(missionClaimableList(state, 'weekly').length))
    }, {
      id: 'monthly',
      label: React.createElement(React.Fragment, null, "マンスリー", tabCountBadge(missionClaimableList(state, 'monthly').length))
    }]
  }), (() => {
    const nowMs = Date.now();
    const backlog = (Array.isArray(gifts) ? gifts : []).filter(g => g?.source === 'mission' && !g.claimedAt && giftIsClaimable(g, nowMs)).length;
    const total = missionClaimableCount(state) + backlog;
    return React.createElement("div", {
      className: "shrink-0 mb-1"
    }, React.createElement(PlateButton, {
      wide: true,
      "data-mission-claim-all": true,
      disabled: !total,
      onClick: () => onClaimAll()
    }, total > 0 ? `${total}件まとめて受け取る` : '全て受け取る'));
  })(), React.createElement("p", {
    className: "mb-2 shrink-0 text-right text-[11px] font-bold tabular-nums text-slate-400"
  }, "次回更新 ", new Date(resetAt).toLocaleString('ja-JP', {
    timeZone: 'Asia/Tokyo',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit'
  })), React.createElement("div", {
    className: `${SCREEN_LIST_CLASS} space-y-2 pb-4`
  }, defs.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🗒️",
    lines: ['このタブのミッションはありません', 'ほかのタブに受け取れるものがあるかもしれません']
  }) : [...defs].map((m, i) => ({
    m,
    i,
    rank: missionValue(state, missionTab, m) >= m.target && !sent.includes(m.id) ? 0 : 1
  })).sort((a, b) => a.rank - b.rank || a.i - b.i).map(({
    m
  }) => {
    const shownRewards = missionRewardsFor(m.rewards, {
        ownedItems,
        room
      }),
      swapped = shownRewards.filter(r => r.swappedFrom),
      value = missionValue(state, missionTab, m),
      done = value >= m.target,
      isSent = sent.includes(m.id),
      ready = done && !isSent,
      pct = Math.min(100, Math.floor(value / m.target * 100));
    return React.createElement("article", {
      key: m.id,
      "data-mission-state": isSent ? 'sent' : ready ? 'ready' : 'open',
      className: `rounded-2xl p-3 ${ready ? 'border-2 border-[#fde047] bg-amber-950/40' : isSent ? 'border border-white/5 bg-slate-950/60 opacity-70' : 'border border-white/10 bg-slate-900'}`
    }, React.createElement("div", {
      className: "flex items-baseline justify-between gap-2"
    }, React.createElement("h3", {
      className: "min-w-0 text-[13px] font-black leading-snug text-white",
      style: JA_WRAP_STYLE
    }, jaWrap(m.name)), React.createElement("b", {
      className: `shrink-0 text-[13px] font-black tabular-nums ${ready ? 'text-[#fde047]' : 'text-slate-300'}`
    }, Math.min(value, m.target), React.createElement("span", {
      className: "text-[11px] text-slate-500"
    }, " / ", m.target))), React.createElement("p", {
      className: "mt-0.5 text-[11px] font-bold leading-snug text-slate-400",
      style: JA_WRAP_STYLE
    }, m.tag && React.createElement("span", {
      "data-mission-tag": true,
      className: "mr-1 whitespace-nowrap text-slate-300"
    }, m.tag), jaWrap(m.condition)), React.createElement("div", {
      className: "my-2 h-1.5 overflow-hidden rounded-full bg-black/50"
    }, React.createElement("div", {
      className: `h-full rounded-full transition-[width] ease-out ${done ? 'bg-[#fde047]' : 'bg-cyan-500'}`,
      style: {
        width: `${pct}%`
      }
    })), React.createElement("div", {
      className: "flex items-center justify-between gap-2"
    }, React.createElement("div", {
      className: "min-w-0 flex-1",
      "data-mission-rewards": true
    }, React.createElement("div", {
      className: "flex flex-wrap items-center gap-1"
    }, shownRewards.map((r, i) => React.createElement("span", {
      key: i,
      "data-mission-reward-chip": true,
      className: "whitespace-nowrap rounded-lg border border-white/10 bg-black/30 px-2 py-0.5 text-[11px] font-black text-amber-100"
    }, missionRewardChipText(r)))), swapped.length > 0 && React.createElement("p", {
      "data-mission-furniture-swap": true,
      className: "mt-1 text-[10px] font-bold leading-snug text-slate-400"
    }, swapped.map(r => giftItemRewardInfo(r.swappedFrom)?.name || '家具').join('・'), "は持っているので、ビートPに替えて届きます")), isSent ? React.createElement("button", {
      type: "button",
      disabled: true,
      "data-mission-sent": true,
      className: "shrink-0 min-h-[44px] px-1 text-[11px] font-black text-slate-400"
    }, inGiftBox(m) ? 'ギフトボックスに届いています' : '受け取り済み') : ready ? React.createElement(PlateButton, {
      thin: true,
      className: "fit shrink-0",
      style: {
        minWidth: 96
      },
      onClick: () => onClaim(missionTab, m)
    }, "受け取る") : null));
  })));
}
function GiftBoxScreen({
  gifts,
  giftTab,
  onSelectTab,
  onBack,
  onClaim,
  onOpenLoginBonusList
}) {
  const now = Date.now();
  const unclaimed = gifts.filter(g => !g?.claimedAt);
  const history = gifts.filter(g => g?.claimedAt);
  const shown = giftTab === 'unclaimed' ? unclaimed : history;
  const claimable = unclaimed.filter(g => giftIsClaimable(g, now));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "ギフトボックス",
    onBack: onBack,
    backLabel: "ホームへ戻る"
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    key: claimable.length > 0 ? 'claim' : 'empty',
    scene: claimable.length > 0 ? 'giftClaimable' : 'giftEmpty',
    compact: true
  })), React.createElement(ScreenTabs, {
    value: giftTab,
    onChange: onSelectTab,
    items: [{
      id: 'unclaimed',
      label: React.createElement(React.Fragment, null, "未受取", tabCountBadge(claimable.length))
    }, {
      id: 'history',
      label: `受取済み (${history.length})`
    }]
  }), React.createElement("div", {
    className: "mb-2 grid shrink-0 gap-2",
    style: {
      gridTemplateColumns: giftTab === 'unclaimed' ? 'minmax(0,1.4fr) minmax(0,1fr)' : 'minmax(0,1fr)'
    }
  }, giftTab === 'unclaimed' && React.createElement(PlateButton, {
    wide: true,
    "data-gift-claim-all": true,
    disabled: !claimable.length,
    onClick: () => onClaim(claimable.map(g => g.id))
  }, claimable.length > 0 ? `${claimable.length}件 全て受け取る` : '全て受け取る'), React.createElement(PlateButton, {
    thin: true,
    wide: true,
    className: "fit",
    style: {
      minHeight: 48
    },
    onClick: onOpenLoginBonusList
  }, "ログインボーナス")), React.createElement("div", {
    className: `mh-gift-list ${SCREEN_LIST_CLASS} pb-4`
  }, shown.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🎁",
    lines: giftTab === 'unclaimed' ? ['未受取のギフトはありません', 'ミッションやログインボーナスを達成すると、ここに届きます'] : ['受取済みのギフトはありません', '受け取ったギフトは、ここに残ります']
  }) : shown.map(g => {
    const expired = giftIsExpired(g, now);
    const valid = !!normalizeGiftRewards(g);
    const display = giftTitleDisplay(g);
    return React.createElement("article", {
      key: g.id,
      title: g.description || g.title || undefined,
      className: `mh-gift-card rounded-2xl border ${g.claimedAt ? 'bg-[#111329] border-white/10' : expired ? 'bg-[#250a1e] border-red-500/60' : 'bg-[#131630] border-cyan-400/60'}`
    }, React.createElement("div", {
      className: "mh-gift-heading"
    }, React.createElement("h3", null, display.label && React.createElement("span", null, display.label), React.createElement("b", {
      style: JA_WRAP_STYLE
    }, typeof display.title === 'string' && /\s/.test(display.title.trim()) ? display.title.trim().split(/\s+/).map((seg, i) => React.createElement(React.Fragment, {
      key: i
    }, i > 0 && ' ', React.createElement("i", {
      style: {
        display: 'inline-block',
        maxWidth: '100%',
        fontStyle: 'normal'
      }
    }, jaWrap(seg)))) : jaWrap(display.title))), (() => {
      if (!g.claimedAt && !expired && valid) {
        const left = (g.expiresAt ? new Date(g.expiresAt).getTime() : NaN) - now;
        if (!Number.isFinite(left) || left <= 0 || left > 3 * 86400000) return null;
        const hours = Math.ceil(left / 3600000);
        return React.createElement("em", {
          "data-gift-deadline-soon": true,
          className: "bg-red-700 text-white"
        }, hours < 24 ? `あと${hours}時間` : `あと${Math.ceil(left / 86400000)}日`);
      }
      return React.createElement("em", {
        className: `${g.claimedAt ? 'bg-slate-700 text-slate-300' : expired ? 'bg-red-900 text-red-200' : 'bg-amber-900 text-amber-200'}`
      }, g.claimedAt ? '受取済み' : expired ? '期限切れ' : '要確認');
    })()), React.createElement("div", {
      className: "mh-gift-main"
    }, React.createElement("div", {
      className: "mh-gift-rewards"
    }, Array.isArray(g.rewards) && g.rewards.map((r, i) => React.createElement("span", {
      key: i
    }, giftRewardText(r)))), !g.claimedAt && React.createElement(PlateButton, {
      thin: true,
      className: "fit",
      style: {
        minWidth: 96
      },
      disabled: expired || !valid,
      onClick: () => onClaim([g.id])
    }, "受け取る")), React.createElement("div", {
      className: "mh-gift-deadline"
    }, g.claimedAt ? `受取日時: ${new Date(g.claimedAt).toLocaleString('ja-JP')}` : `受取期限: ${g.expiresAt ? new Date(g.expiresAt).toLocaleString('ja-JP') : '期限なし'}`));
  })));
}
const InventoryItemDescription = ({
  text
}) => React.useMemo(() => helpWrap(text), [text]);
function ItemInventoryScreen({
  ownedItems,
  onBack,
  onUseItem
}) {
  const inventoryItems = [...BREEDER_MARKET_ITEMS.filter(item => item.type === 'item' && (ownedItems[item.id] || 0) > 0), ...((ownedItems[HERO_PROOF_ITEM_ID] || 0) > 0 ? [HERO_PROOF_ITEM] : []), ...((ownedItems[HERO_PROOF_SHARD_ITEM_ID] || 0) > 0 ? [HERO_PROOF_SHARD_ITEM] : []), ...((ownedItems[SOUL_CRYSTAL_ITEM_ID] || 0) > 0 ? [SOUL_CRYSTAL_ITEM] : []), ...Object.values(speciesTranscendFruitItems()).filter(item => (ownedItems[item.id] || 0) > 0)];
  const usageNoteClass = 'shrink-0 w-[84px] text-center text-[10px] font-black leading-tight text-slate-400';
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "アイテム",
    icon: React.createElement(Package, {
      size: 20
    }),
    accent: "text-teal-300",
    onBack: onBack
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "inventory",
    compact: true
  })), React.createElement(ScreenLead, null, "所持しているアイテムです。使う場所が決まっているアイテムは右側に表示します。"), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, inventoryItems.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🎒",
    lines: ['まだアイテムを持っていません。', 'マーケットの「アイテム」タブから購入できます。']
  }) : React.createElement("div", {
    className: "flex flex-col gap-2 pb-4"
  }, inventoryItems.map(item => React.createElement("div", {
    key: item.id,
    className: "rounded-2xl border border-teal-500/30 bg-slate-900 p-3 flex items-center gap-3 min-h-[76px]"
  }, React.createElement("div", {
    className: "w-12 h-12 rounded-full overflow-hidden border-2 border-white/10 shrink-0 flex items-center justify-center bg-black/30"
  }, item.icon ? React.createElement("img", {
    src: item.icon,
    alt: item.name,
    className: "w-full h-full object-cover"
  }) : React.createElement("span", {
    className: "text-2xl"
  }, item.emoji)), React.createElement("div", {
    className: "flex-1 min-w-0"
  }, React.createElement("div", {
    className: "flex items-start gap-2"
  }, React.createElement("div", {
    className: "flex-1 min-w-0 text-[13px] leading-snug font-black text-white"
  }, item.name), React.createElement("span", {
    className: "shrink-0 rounded-full bg-slate-950/60 px-2.5 py-0.5 text-[11px] font-black tabular-nums text-teal-300"
  }, "所持数: ", ownedItems[item.id])), React.createElement("div", {
    className: "text-[10px] text-slate-400 leading-relaxed mt-1"
  }, React.createElement(InventoryItemDescription, {
    text: typeof assistantLifeItemDesc === 'function' ? assistantLifeItemDesc(item) : item.desc
  }))), item.usage === 'battleSkip' ? React.createElement("div", {
    className: usageNoteClass
  }, "バトルの", React.createElement("br", null), DIFFICULTY_SETTINGS[item.skipDifficulty]?.label, React.createElement("br", null), "スキップで使用") : item.usage === 'breakthrough' ? React.createElement("div", {
    className: usageNoteClass
  }, "神殿の", React.createElement("br", null), "限界突破で", React.createElement("br", null), "使用") : item.usage === 'uniqueSkillReset' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "固有技強化で", React.createElement("br", null), "使用") : item.usage === 'transcendReset' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "超越強化で", React.createElement("br", null), "使用") : item.usage === 'transcendFruit' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "超越強化で", React.createElement("br", null), "使用") : item.usage === 'soulRank' ? React.createElement("div", {
    className: usageNoteClass
  }, "神殿の", React.createElement("br", null), "魂格進化で", React.createElement("br", null), "使用") : item.usage === 'heroProofShard' ? React.createElement("div", {
    className: usageNoteClass
  }, "マーケットで", React.createElement("br", null), HERO_PROOF_SHARD_PER_PROOF, "個→", React.createElement("br", null), "勇者の証1個") : item.usage === 'rhythmBuddy' ? React.createElement("div", {
    className: usageNoteClass
  }, "モンヒロビートの", React.createElement("br", null), "マルチで", React.createElement("br", null), "マスモンを呼ぶ") : item.usage === 'assistantPeer' && typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() ? React.createElement("button", {
    type: "button",
    "data-assistant-life-item-use": item.id,
    onClick: () => assistantLifeOpenScreen(),
    className: "shrink-0 w-[84px] min-h-[44px] rounded-xl border border-amber-300/60 bg-amber-400/15 text-[12px] font-black text-amber-100 active:scale-95"
  }, "使う ▸") : item.usage === 'assistantPeer' ? React.createElement("div", {
    className: usageNoteClass
  }, "プロフィールの", React.createElement("br", null), "助手どうしの", React.createElement("br", null), "関係図で使う") : item.usage === 'soulRankRespec' || item.usage === 'soulCrystal' ? React.createElement("div", {
    className: usageNoteClass
  }, "マスモン詳細の", React.createElement("br", null), "魂格特性で", React.createElement("br", null), "使用") : React.createElement("button", {
    onClick: () => onUseItem(item.id),
    className: "shrink-0 w-[84px] min-h-[44px] rounded-xl bg-teal-600 text-[12px] font-black text-white active:scale-95"
  }, "使う"))))));
}
const marketPartnerRibbon = cardId => cardId && typeof assistantPartnerLockedNow === 'function' && assistantPartnerLockedNow(cardId) && typeof ASSISTANTS !== 'undefined' && ASSISTANTS.some(a => a && a.id === cardId) ? '🤝 使うと助手になります' : null;
const CARD_SHOP_ROW_ATTRS = ['data-card-shop-pack', 'data-card-shop-starter', 'data-card-shop-disc', 'data-card-shop-assist'];
const cardShopScrollMemo = {
  pending: false,
  tab: null,
  top: 0,
  row: null
};
function BreederMarketScreen({
  gold,
  breederPoints,
  ownedItems,
  marketTab,
  marketExchangeError,
  purchaseProcessing,
  isItemOwned,
  previewIcon = null,
  onBack,
  onSelectTab,
  onZoomIcon,
  onBuy,
  onOpenDetail,
  onOpenItemDetail,
  onExchangeSoulRankRespec,
  onExchangeHeroProof,
  eventPoints = 0,
  onExchangeEventPoints,
  legendPassActive = false,
  legendPassLetterAvailable = false,
  onReadLegendPassLetter = null,
  onOpenUpcomingDetail,
  frameConditionOf = null,
  cardShop = null,
  initialSection = null,
  initialTab = null
}) {
  const [marketSection, setMarketSection] = useState(initialSection);
  const [cardShopLine] = useState(() => typeof MUA_CARD_SHOP_LINES !== 'undefined' && MUA_CARD_SHOP_LINES.length ? MUA_CARD_SHOP_LINES[Math.floor(Math.random() * MUA_CARD_SHOP_LINES.length)] : {
    e: 'normal',
    t: ''
  });
  const [sheet, setSheet] = useState(null);
  const shortLandscapeQuery = '(orientation: landscape) and (max-height: 600px)';
  const [shortLandscape, setShortLandscape] = useState(() => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(shortLandscapeQuery).matches);
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined;
    const mql = window.matchMedia(shortLandscapeQuery);
    const on = () => setShortLandscape(mql.matches);
    on();
    if (mql.addEventListener) {
      mql.addEventListener('change', on);
      return () => mql.removeEventListener('change', on);
    }
    mql.addListener(on);
    return () => mql.removeListener(on);
  }, []);
  const [sheetQuantity, setSheetQuantity] = useState(1);
  const [sheetPending, setSheetPending] = useState(false);
  const [perkTick, setPerkTick] = useState(0);
  React.useEffect(() => {
    let alive = true;
    Promise.resolve(assistantMarketPerkLoad()).then(() => {
      if (alive) setPerkTick(n => n + 1);
    });
    return () => {
      alive = false;
    };
  }, []);
  const perkToday = (() => {
    void perkTick;
    const p = assistantMarketPerkToday();
    return p && !p.used ? p : null;
  })();
  const [rebirth, setRebirth] = useState(null);
  const [sectionTabs, setSectionTabs] = useState(() => initialSection === 'card' && cardShopScrollMemo.pending && cardShopScrollMemo.tab ? {
    card: cardShopScrollMemo.tab
  } : initialSection && initialTab ? {
    [initialSection]: initialTab
  } : {});
  const cardListRef = React.useRef(null);
  React.useEffect(() => {
    if (!(initialSection === 'event' && initialTab === 'item')) return;
    let n = 0;
    const t = setInterval(() => {
      const el = document.querySelector('[data-event-point-life-gift]');
      n++;
      if (el) {
        clearInterval(t);
        let box = el.parentElement;
        while (box && !(/(auto|scroll)/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight)) box = box.parentElement;
        if (box) {
          const r = el.getBoundingClientRect(),
            b = box.getBoundingClientRect();
          box.scrollTop += r.top - b.top - Math.max(0, (b.height - r.height) / 2);
        }
      } else if (n > 40) clearInterval(t);
    }, 50);
    return () => clearInterval(t);
  }, []);
  const cardPressedRowRef = React.useRef(null);
  const mountedRef = React.useRef(true);
  React.useEffect(() => () => {
    mountedRef.current = false;
  }, []);
  React.useLayoutEffect(() => {
    const memo = cardShopScrollMemo;
    if (!(initialSection === 'card' && memo.pending)) return;
    memo.pending = false;
    let tries = 0,
      raf = 0;
    const apply = () => {
      const box = cardListRef.current;
      const row = box && memo.row ? box.querySelector(`[${memo.row.attr}="${String(memo.row.value).replace(/"/g, '')}"]`) : null;
      const ready = box && (row || !memo.row && box.scrollHeight - box.clientHeight >= memo.top);
      if (box && (ready || tries >= 40)) {
        box.scrollTop = memo.top;
        if (row) {
          const b = box.getBoundingClientRect(),
            r = row.getBoundingClientRect();
          if (r.top < b.top || r.bottom > b.bottom) box.scrollTop += r.top - b.top - (b.height - r.height) / 2;
        }
        return;
      }
      tries++;
      raf = requestAnimationFrame(apply);
    };
    apply();
    return () => cancelAnimationFrame(raf);
  }, []);
  const rememberCardShop = tab => {
    const box = cardListRef.current;
    Object.assign(cardShopScrollMemo, {
      pending: true,
      tab,
      top: box ? box.scrollTop : 0,
      row: cardPressedRowRef.current
    });
  };
  const withCardShopMemo = (tab, fn) => fn ? async (...args) => {
    rememberCardShop(tab);
    let r;
    try {
      r = await fn(...args);
    } catch (e) {
      cardShopScrollMemo.pending = false;
      throw e;
    }
    if (!(r && (r === true || r.ok))) cardShopScrollMemo.pending = false;else setTimeout(() => {
      if (mountedRef.current) cardShopScrollMemo.pending = false;
    }, 1500);
    return r;
  } : fn;
  const safeEventPoints = normalizeRhythmEventPoints(eventPoints);
  const psycheHave = ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID);
  const shardHave = ownedItemCount(ownedItems, HERO_PROOF_SHARD_ITEM_ID);
  const proofHave = ownedItemCount(ownedItems, HERO_PROOF_ITEM_ID);
  const marketItems = BREEDER_MARKET_ITEMS.filter(item => item.shop !== false).map(item => perkToday && item.id === perkToday.itemId ? {
    ...item,
    cost: perkToday.discountedCost,
    perk: true,
    perkBaseCost: item.cost
  } : item);
  const costumeItems = marketItems.filter(item => item.type === 'costume');
  const diamondTabs = [{
    key: 'disc',
    label: '円盤石'
  }, {
    key: 'assist',
    label: 'アシスト'
  }, {
    key: 'item',
    label: 'アイテム'
  }, ...(costumeItems.length ? [{
    key: 'costume',
    label: '着替え'
  }] : [])];
  const activeDiamondTab = diamondTabs.some(tab => tab.key === marketTab) ? marketTab : 'disc';
  const diamondItems = marketItems.filter(item => item.type === activeDiamondTab && item.type !== 'icon' && item.currency !== 'psyche');
  const breederPointItems = (() => {
    const icons = marketItems.filter(item => item.type === 'icon');
    const iconById = new Map();
    for (const icon of icons) if (!iconById.has(icon.id)) iconById.set(icon.id, icon);
    const seen = new Set();
    const out = [];
    icons.forEach(item => {
      const group = breederIconGroupOf(item.id);
      if (!group) {
        out.push(item);
        return;
      }
      if (seen.has(group.id)) return;
      seen.add(group.id);
      const members = group.memberIds.map(id => iconById.get(id)).filter(Boolean);
      out.push({
        ...members[0],
        name: `${group.name}のアイコン`,
        groupMembers: members,
        groupId: group.id
      });
    });
    return out;
  })();
  const hasDiscIconCards = breederPointItems.some(item => /_disc_icon$/.test(item.id));
  const giftFrameItems = (typeof releasedProfileFrames === 'function' ? releasedProfileFrames() : []).filter(frame => profileFrameGift(frame)).map(frame => ({
    id: frame.id,
    name: `${frame.name}のフレーム`,
    emoji: '🖼️',
    type: 'frame',
    currency: 'breederPoint',
    cost: 0,
    desc: frame.desc || '',
    giftOnly: true,
    giftHow: PROFILE_FRAME_GIFT_LABELS[profileFrameGift(frame)] || 'プレゼントで届きます'
  }));
  const breederFrameItems = [...marketItems.filter(item => item.type === 'frame'), ...giftFrameItems];
  const itemExchangeItems = marketItems.filter(item => item.currency === 'psyche');
  const SECTION_TABS = {
    breeder: {
      color: '#d97706',
      tabs: [{
        key: 'face',
        label: 'アイコン'
      }, ...(hasDiscIconCards ? [{
        key: 'disc',
        label: '円盤石アイコン'
      }] : []), ...(breederFrameItems.length ? [{
        key: 'frame',
        label: 'フレーム'
      }] : [])]
    },
    exchange: {
      color: '#059669',
      tabs: [{
        key: 'psyche',
        label: 'プシュケー'
      }, {
        key: 'proof',
        label: '勇者の証'
      }]
    },
    card: {
      color: '#ea580c',
      tabs: [{
        key: 'pack',
        label: 'パック'
      }, {
        key: 'tactics',
        label: '戦術カード'
      }, {
        key: 'starter',
        label: 'スターター'
      }, {
        key: 'disc',
        label: '円盤石'
      }, {
        key: 'assist',
        label: 'アシスト'
      }]
    },
    event: {
      color: '#7c3aed',
      tabs: [{
        key: 'disc',
        label: '円盤石'
      }, {
        key: 'assist',
        label: 'アシスト'
      }, ...(RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS.length ? [{
        key: 'frame',
        label: 'フレーム'
      }] : []), ...(RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS.some(offer => offer.available !== false) ? [{
        key: 'costume',
        label: '着替え'
      }] : []), ...(RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS.some(offer => offer.available !== false) ? [{
        key: 'icon',
        label: 'アイコン'
      }] : []), {
        key: 'item',
        label: 'アイテム'
      }, ...(typeof monsucShopOpen === 'function' && monsucShopOpen() ? [{
        key: 'monsuc',
        label: 'モンサク'
      }] : []), {
        key: 'stamp',
        label: 'スタンプ'
      }, ...(typeof rhythmPaidSongList === 'function' && rhythmPaidSongList().length ? [{
        key: 'song',
        label: '曲'
      }] : []), ...(typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS.assistantLife === true && RELEASE_FLAGS.assistantLifeFurniture === true ? [{
        key: 'furniture',
        label: '家具'
      }] : []), {
        key: 'material',
        label: '強化素材'
      }]
    }
  };
  const activeSectionTab = section => {
    const tabs = SECTION_TABS[section]?.tabs || [];
    return tabs.some(tab => tab.key === sectionTabs[section]) ? sectionTabs[section] : tabs[0]?.key || null;
  };
  const selectSectionTab = (section, key) => setSectionTabs(prev => ({
    ...prev,
    [section]: key
  }));
  const breederTab = activeSectionTab('breeder');
  const breederTabItems = breederTab === 'frame' ? breederFrameItems : breederPointItems.filter(item => breederTab === 'disc' === /_disc_icon$/.test(item.id));
  const exchangeTab = activeSectionTab('exchange');
  const eventTab = activeSectionTab('event');
  const BEAT_POINT_MATERIAL_ITEM_IDS = ['rainbow_psyche', 'hero_proof_shard', 'transcend_fruit_rainbow', 'hero_proof'];
  const eventItemOffers = RHYTHM_EVENT_POINT_SHOP_OFFERS.filter(offer => !offer.releaseFlag || typeof RELEASE_FLAGS !== 'undefined' && RELEASE_FLAGS[offer.releaseFlag] === true).filter(offer => {
    const furn = String(offer.itemId || '').startsWith('furn_');
    if (eventTab === 'furniture') return furn;
    if (furn) return false;
    return eventTab === 'material' === BEAT_POINT_MATERIAL_ITEM_IDS.includes(offer.itemId);
  }).map(offer => rhythmEventPointShopOfferWithPass(offer, legendPassActive === true));
  const legendPassSlot = eventItemOffers.some(offer => offer.legendPass === true);
  const lifeNoteOf = offer => typeof assistantLifeShopNoteOf === 'function' ? assistantLifeShopNoteOf(offer.itemId) : null;
  const noteSlotOn = legendPassSlot || eventItemOffers.some(offer => !!lifeNoteOf(offer));
  const renderSectionTabs = (section, scroll = false) => {
    const items = SECTION_TABS[section].tabs.map(tab => ({
      id: tab.key,
      label: tab.label,
      color: SECTION_TABS[section].color
    }));
    const value = activeSectionTab(section);
    const tight = section === 'card' || section === 'event';
    if (section === 'event' && items.length >= 6) return React.createElement("div", {
      role: "tablist",
      "data-market-tabs-grid": section,
      className: `mb-2 grid w-full min-w-0 max-w-full shrink-0 gap-1 ${items.length <= 6 ? 'grid-cols-3' : 'grid-cols-4'}`
    }, items.map(tab => {
      const on = tab.id === value;
      return React.createElement("button", {
        key: tab.id,
        type: "button",
        role: "tab",
        "aria-selected": on,
        onClick: () => selectSectionTab(section, tab.id),
        className: `mh-tab relative min-h-[40px] min-w-0 rounded-xl px-0 text-[10.5px] font-black leading-tight whitespace-nowrap active:scale-95 ${on ? 'text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
        style: on ? {
          background: tab.color
        } : undefined
      }, tab.label);
    }));
    if (!scroll || items.length < (tight ? 5 : 6)) return React.createElement(ScreenTabs, {
      value: value,
      onChange: key => selectSectionTab(section, key),
      items: items
    });
    return React.createElement("div", {
      role: "tablist",
      "data-market-tabs-scroll": section,
      className: `mb-2 flex shrink-0 overflow-x-auto pb-0.5 ${tight ? 'gap-1.5' : 'gap-2'}`
    }, items.map(tab => {
      const on = tab.id === value;
      return React.createElement("button", {
        key: tab.id,
        type: "button",
        role: "tab",
        "aria-selected": on,
        onClick: () => selectSectionTab(section, tab.id),
        className: `mh-tab relative min-h-[44px] shrink-0 rounded-xl text-[11px] ${tight ? 'min-w-[56px] flex-auto whitespace-nowrap px-1.5' : 'min-w-[68px] px-2.5'} font-black leading-tight active:scale-95 ${on ? 'text-white' : 'border border-white/10 bg-slate-900 text-slate-400'}`,
        style: on ? {
          background: tab.color
        } : undefined
      }, tab.label);
    }));
  };
  const soulRankRespecItem = marketItems.find(item => item.id === SOUL_RANK_RESPEC_ITEM_ID) || null;
  const sectionMeta = {
    diamond: {
      label: 'ダイヤショップ',
      emoji: '💎'
    },
    breeder: {
      label: 'ブリーダーP交換所',
      emoji: '🪙'
    },
    exchange: {
      label: 'アイテム交換所',
      emoji: '🔄'
    },
    event: {
      label: 'ビートP交換所',
      emoji: '🎟️'
    },
    card: {
      label: 'MFバトルカード',
      emoji: '🃏'
    }
  };
  const balanceOf = currency => currency === 'psyche' ? psycheHave : currency === 'heroProofShard' ? shardHave : currency === 'heroProof' ? proofHave : currency === 'beatPoint' ? safeEventPoints : currency === 'cardPoint' ? cardShop ? cardShop.point : 0 : currency === 'breederPoint' ? breederPoints : gold;
  const busy = purchaseProcessing || sheetPending;
  const openSheet = next => {
    setSheetQuantity(1);
    setSheet(next);
  };
  const closeSheet = () => {
    if (!sheetPending) setSheet(null);
  };
  const sheetBusyRef = React.useRef(false);
  const confirmSheet = async count => {
    if (!sheet || sheetPending || sheetBusyRef.current) return;
    sheetBusyRef.current = true;
    setSheetPending(true);
    try {
      const result = await sheet.confirm(count);
      if (result === true || result?.ok) {
        if (sheet.rebirth && ALL_PLAYER_MONSTERS[sheet.rebirth.monsterId]) setRebirth(sheet.rebirth);
        if (sheet.item && sheet.item.perk) {
          await assistantMarketPerkMarkUsed();
          setPerkTick(n => n + 1);
        }
        setSheet(null);
      }
    } finally {
      sheetBusyRef.current = false;
      setSheetPending(false);
    }
  };
  const ownedMiddle = (count, detailItem, extraDetail = null) => React.createElement(React.Fragment, null, React.createElement("span", {
    className: `text-[11px] font-black ${count > 0 ? 'text-cyan-300' : 'text-slate-400'}`
  }, "×", count), detailItem?.desc && React.createElement(MarketDetailChip, {
    label: `${detailItem.name}の効果を見る`,
    onClick: () => onOpenItemDetail(extraDetail ? {
      ...detailItem,
      ...extraDetail
    } : detailItem)
  }));
  const renderMarketItem = (item, {
    showBase = true,
    showHeroProofExchange = false,
    row = false
  } = {}) => {
    const comingSoon = item.available === false;
    const owned = !comingSoon && isItemOwned(item);
    const frameCondition = item.type === 'frame' && frameConditionOf ? frameConditionOf(item.id, 'breederPoint') : null;
    const frameLocked = !!frameCondition && !frameCondition.met && !owned;
    const giftLocked = !!item.giftOnly && !owned;
    const balance = balanceOf(marketCurrencyOf(item));
    const canBuy = !comingSoon && !frameLocked && !owned && !item.giftOnly && balance >= item.cost && !busy;
    const detailMon = item.type === 'disc' ? ALL_PLAYER_MONSTERS[item.id] || (comingSoon && typeof UPCOMING_MONSTER_DRAFTS !== 'undefined' ? UPCOMING_MONSTER_DRAFTS[item.id] : null) || null : null;
    const detailTeaching = item.type === 'assist' ? TEACHING_CARDS.find(t => t.id === item.id) : null;
    const isSoulRankRespec = item.id === SOUL_RANK_RESPEC_ITEM_ID;
    const exchangeItem = isSoulRankRespec ? {
      ...item,
      currency: 'heroProof',
      cost: 1
    } : null;
    const rowCard = !row ? null : item.groupMembers || item.type === 'icon' || item.giftOnly || item.type === 'item' && item.desc || item.type === 'costume' ? () => onOpenItemDetail(item) : item.type === 'frame' && frameCondition ? () => onOpenItemDetail({
      ...item,
      frameCondition
    }) : detailMon || detailTeaching ? () => detailMon?.draft && onOpenUpcomingDetail ? onOpenUpcomingDetail(item) : onOpenDetail(item, detailMon, detailTeaching) : null;
    return React.createElement(React.Fragment, {
      key: item.id
    }, showBase && React.createElement(MarketProductCard, {
      row: row,
      onCard: rowCard,
      rowNote: row && item.type === 'item' ? `所持 ${ownedItems[item.id] || 0}` : null,
      previewIcon: previewIcon,
      ribbon: item.perk ? '🛍 助手のおすすめ 1割引き' : marketPartnerRibbon(item.type === 'assist' ? item.id : null),
      item: item,
      owned: owned,
      comingSoon: comingSoon || frameLocked || giftLocked,
      comingSoonLabel: giftLocked ? String(item.giftHow || 'プレゼントで届きます').split(/(?<=を)/) : item.type === 'costume' && comingSoon ? marketCostumeSoonLabel(item) : frameLocked ? profileFrameConditionShort(profileFrameById(item.id), 'breederPoint') || '条件を達成すると買えます' : undefined,
      canBuy: canBuy,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        stackable: item.type === 'item' && !item.perk,
        confirm: count => onBuy(item, count),
        rebirth: item.type === 'disc' ? {
          monsterId: item.id,
          discIcon: item.icon
        } : null
      }),
      detail: detailMon || detailTeaching,
      onDetail: () => detailMon?.draft && onOpenUpcomingDetail ? onOpenUpcomingDetail(item) : onOpenDetail(item, detailMon, detailTeaching),
      middle: item.groupMembers ? React.createElement(MarketDetailChip, {
        label: `${item.name}の中身を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : item.type === 'icon' ? React.createElement(MarketDetailChip, {
        label: `${item.name}の詳細を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : item.giftOnly ? React.createElement(MarketDetailChip, {
        label: `${item.name}の手に入れ方を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : item.type === 'frame' && frameCondition ? React.createElement(MarketDetailChip, {
        label: `${item.name}の買える条件を見る`,
        onClick: () => onOpenItemDetail({
          ...item,
          frameCondition
        })
      }) : item.type === 'item' ? React.createElement(React.Fragment, null, React.createElement("span", {
        className: `whitespace-nowrap text-[11px] font-black ${(ownedItems[item.id] || 0) > 0 ? 'text-cyan-300' : 'text-slate-400'}`
      }, "所持 ", ownedItems[item.id] || 0), item.desc && React.createElement(MarketDetailChip, {
        label: `${item.name}の効果を見る`,
        onClick: () => onOpenItemDetail(item)
      })) : item.type === 'costume' ? React.createElement(MarketDetailChip, {
        label: `${item.name}の詳細を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : null
    }), showHeroProofExchange && exchangeItem && React.createElement(MarketProductCard, {
      item: exchangeItem,
      owned: false,
      comingSoon: false,
      canBuy: proofHave > 0 && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item: exchangeItem,
        stackable: true,
        confirm: count => onExchangeSoulRankRespec(count)
      }),
      middle: ownedMiddle(ownedItemCount(ownedItems, SOUL_RANK_RESPEC_ITEM_ID), item)
    }));
  };
  const beatPointItemOf = offer => {
    const base = offer.itemId ? BREEDER_MARKET_ITEMS.find(item => item.id === offer.itemId) || [HERO_PROOF_ITEM, HERO_PROOF_SHARD_ITEM].find(item => item.id === offer.itemId) || null : null;
    return {
      id: offer.id,
      name: offer.grantAmount > 1 ? `${offer.name} ×${offer.grantAmount.toLocaleString()}` : offer.name,
      emoji: offer.emoji,
      icon: base?.icon,
      type: 'item',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: (typeof assistantLifeItemDesc === 'function' ? assistantLifeItemDesc(base) : base?.desc) || '',
      base
    };
  };
  const headerTitle = marketSection ? sectionMeta[marketSection].label : 'マーケット';
  const handleBack = () => {
    if (marketSection && !(initialSection && marketSection === initialSection)) {
      setMarketSection(null);
      return;
    }
    onBack();
  };
  const eventFlow = marketSection === 'event' && !shortLandscape;
  const [eventBubbleCollapsed, setEventBubbleCollapsed] = useBubbleCollapse('market:event');
  const eventTopEl = React.createElement(React.Fragment, null, !eventBubbleCollapsed && React.createElement("div", {
    className: "w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    key: "market-event",
    scene: "market",
    compact: true,
    collapseKey: "market:event",
    collapseHidden: true,
    condition: "shopEvent"
  })), React.createElement("div", {
    "data-market-balances": true,
    "data-market-event-balance-line": true,
    className: "mb-1 flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 pl-3 pr-1"
  }, React.createElement("span", {
    "data-market-balance": "beatPoint",
    className: "flex min-w-0 flex-1 items-center gap-1.5 whitespace-nowrap"
  }, React.createElement("span", {
    className: "text-[11px] font-bold text-slate-400"
  }, MARKET_CURRENCY_META.beatPoint.have), React.createElement("span", {
    "aria-hidden": "true",
    className: "text-[13px]"
  }, MARKET_CURRENCY_META.beatPoint.emoji), React.createElement("b", {
    className: "text-[16px] font-black tabular-nums text-violet-100"
  }, safeEventPoints.toLocaleString())), typeof BubbleFoldButton === 'function' && React.createElement(BubbleFoldButton, {
    open: !eventBubbleCollapsed,
    onToggle: () => setEventBubbleCollapsed(!eventBubbleCollapsed),
    size: "sm",
    "data-bubble-collapse": eventBubbleCollapsed ? undefined : ''
  })));
  const eventListRef = React.useRef(null);
  const eventTabsRef = React.useRef(null);
  React.useEffect(() => {
    const list = eventListRef.current;
    if (!list) return;
    const tabsTop = eventFlow && eventTabsRef.current ? eventTabsRef.current.offsetTop : 0;
    if (list.scrollTop > tabsTop) list.scrollTop = tabsTop;
  }, [eventTab]);
  const assistantBubbleEl = React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, marketSection === 'card' ? React.createElement(AssistantBubble, {
    key: "card-shop",
    assistantId: "mua",
    line: cardShopLine.t,
    expression: cardShopLine.e,
    compact: true,
    collapseKey: "market:card"
  }) : React.createElement(AssistantBubble, {
    key: `market-${marketSection || 'top'}`,
    scene: "market",
    compact: true,
    collapseKey: `market:${marketSection || 'top'}`,
    condition: {
      breeder: 'shopBreeder',
      exchange: 'shopExchange',
      event: 'shopEvent'
    }[marketSection] || (Number.isFinite(CHEAPEST_GOLD_ITEM_COST) && gold < CHEAPEST_GOLD_ITEM_COST ? 'lowGold' : null)
  }));
  const balanceBarEl = marketSection && marketSection !== 'card' ? React.createElement(MarketBalanceBar, {
    balances: marketSection === 'diamond' ? [{
      currency: 'diamond',
      value: gold
    }] : marketSection === 'breeder' ? [{
      currency: 'breederPoint',
      value: breederPoints
    }] : marketSection === 'exchange' ? [{
      currency: 'psyche',
      value: psycheHave
    }, {
      currency: 'heroProofShard',
      value: shardHave
    }, {
      currency: 'heroProof',
      value: proofHave
    }] : [{
      currency: 'beatPoint',
      value: safeEventPoints
    }]
  }) : null;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: headerTitle,
    accent: "text-amber-400",
    onBack: handleBack,
    icon: marketSection ? React.createElement("span", {
      "aria-hidden": "true"
    }, sectionMeta[marketSection].emoji) : null
  }), marketSection !== 'event' && assistantBubbleEl, !marketSection && React.createElement(PlaceHero, {
    src: "images/home/market-scene.webp",
    pos: "50% 42%",
    className: "short w-full max-w-md mx-auto",
    "data-market-hero": true
  }), !marketSection && (() => {
    const shops = [{
      key: 'breeder',
      label: 'ブリーダーP交換所',
      short: 'ブリーダーP',
      sub: `所持 ${compactCount(breederPoints)}`
    }, {
      key: 'exchange',
      label: 'アイテム交換所',
      short: 'アイテム交換',
      sub: `プシュケー ${compactCount(ownedItemCount(ownedItems, BREAKTHROUGH_ITEM_ID))}`
    }, {
      key: 'event',
      label: 'ビートP交換所',
      short: 'ビートP',
      sub: `所持 ${compactCount(safeEventPoints)}`
    }, ...(cardShop ? [{
      key: 'card',
      label: 'MFバトルカード',
      short: 'MFバトルカード',
      sub: `ビートP ${compactCount(cardShop.point)}`
    }] : [])];
    const tile = (x, shape, pic = null) => React.createElement(PlaceTile, {
      key: x.key,
      tone: "wood",
      shape: shape,
      pic: pic,
      label: x.short,
      sub: x.sub,
      "aria-label": x.label,
      "data-market-section": x.key,
      onClick: () => setMarketSection(x.key)
    });
    return React.createElement("div", {
      "data-market-top": true,
      className: `w-full max-w-md mx-auto ${SCREEN_LIST_CLASS} flex-initial`
    }, React.createElement("div", {
      "data-market-top-list": true
    }, React.createElement(PlaceRow, {
      cols: 1
    }, tile({
      key: 'diamond',
      label: 'ダイヤショップ',
      short: 'ダイヤショップ',
      sub: `所持 ${compactCount(gold)}`
    }, 'big', React.createElement("span", {
      "aria-hidden": "true",
      style: {
        fontSize: 'clamp(26px,9vw,34px)',
        lineHeight: 1
      }
    }, MARKET_CURRENCY_META.diamond.emoji))), React.createElement(PlaceRow, {
      cols: shops.length <= 3 ? shops.length : 2
    }, shops.map(x => tile(x, 'small')))));
  })(), marketSection && React.createElement(React.Fragment, null, marketSection !== 'event' && balanceBarEl, marketSection === 'event' && !eventFlow && React.createElement("div", {
    className: "mb-1 w-full max-w-md mx-auto shrink-0"
  }, eventTopEl), !eventFlow && marketExchangeError && !sheet && React.createElement(MarketNotice, null, marketExchangeError)), marketSection === 'diamond' && React.createElement(React.Fragment, null, React.createElement(ScreenTabs, {
    value: activeDiamondTab,
    onChange: onSelectTab,
    items: diamondTabs.map(tab => ({
      id: tab.key,
      label: tab.label,
      color: '#0891b2'
    }))
  }), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, diamondItems.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🛒",
    lines: ['まだ商品がありません']
  }) : React.createElement(React.Fragment, null, React.createElement("div", {
    "data-market-row-grid": true,
    className: "grid grid-cols-2 gap-2 pb-4 max-[359px]:grid-cols-1 min-[900px]:grid-cols-3 [@media(orientation:landscape)_and_(max-width:760px)]:grid-cols-1"
  }, diamondItems.map(item => renderMarketItem(item, {
    row: true
  })))))), marketSection === 'breeder' && React.createElement(React.Fragment, null, renderSectionTabs('breeder'), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, breederTabItems.length === 0 ? React.createElement(ScreenEmpty, {
    emoji: "🛒",
    lines: ['まだ商品がありません']
  }) : React.createElement("div", {
    className: MARKET_GRID_CLASS
  }, breederTabItems.map(item => renderMarketItem(item))))), marketSection === 'exchange' && React.createElement(React.Fragment, null, renderSectionTabs('exchange'), React.createElement("div", {
    className: SCREEN_LIST_CLASS
  }, React.createElement("div", {
    className: MARKET_GRID_CLASS
  }, exchangeTab === 'psyche' && itemExchangeItems.map(item => renderMarketItem(item)), exchangeTab === 'proof' && soulRankRespecItem && renderMarketItem(soulRankRespecItem, {
    showBase: false,
    showHeroProofExchange: true
  }), exchangeTab === 'proof' && (() => {
    const shardExchange = {
      ...HERO_PROOF_ITEM,
      type: 'item',
      currency: 'heroProofShard',
      cost: HERO_PROOF_SHARD_PER_PROOF
    };
    return React.createElement(MarketProductCard, {
      item: shardExchange,
      owned: false,
      comingSoon: false,
      canBuy: shardHave >= HERO_PROOF_SHARD_PER_PROOF && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(HERO_PROOF_ITEM),
      onBuy: () => openSheet({
        item: shardExchange,
        stackable: true,
        confirm: count => onExchangeHeroProof(count)
      }),
      middle: ownedMiddle(proofHave, HERO_PROOF_ITEM)
    });
  })()))), marketSection === 'card' && cardShop && (() => {
    const tab = activeSectionTab('card');
    const cp = cardShop.point;
    return React.createElement(React.Fragment, null, renderSectionTabs('card', true), tab === 'pack' && cardShop.onExchangeCatalog && typeof CardShopGachaBand === 'function' ? React.createElement(CardShopGachaBand, {
      db: CARD_BATTLE_DATA,
      point: cp,
      gacha: cardShop.gacha,
      catalogs: cardShop.catalogs,
      collection: cardShop.collection,
      busy: busy || cardShop.busy,
      onExchangeCatalog: cardShop.onExchangeCatalog,
      onUseCatalog: cardShop.onUseCatalog
    }) : tab === 'tactics' && typeof CardTacticsBand === 'function' ? React.createElement(CardTacticsBand, {
      point: cp,
      busy: busy || cardShop.busy,
      onBuy: cardShop.onBuyTactics,
      onExchange: cardShop.onExchangeTactics
    }) : React.createElement(MarketBalanceBar, {
      balances: [{
        currency: 'cardPoint',
        value: cp
      }]
    }), React.createElement("div", {
      ref: cardListRef,
      className: SCREEN_LIST_CLASS,
      "data-card-shop": true,
      "data-card-shop-tab": tab,
      onClickCapture: e => {
        const el = e.target && e.target.closest ? e.target.closest(CARD_SHOP_ROW_ATTRS.map(k => `[${k}]`).join(',')) : null;
        const attr = el && CARD_SHOP_ROW_ATTRS.find(k => el.hasAttribute(k));
        if (attr) cardPressedRowRef.current = {
          attr,
          value: el.getAttribute(attr)
        };
      }
    }, tab === 'pack' && React.createElement(CardShopPacks, {
      db: CARD_BATTLE_DATA,
      point: cp,
      busy: busy || cardShop.busy,
      collection: cardShop.collection,
      onBuyPack: withCardShopMemo('pack', cardShop.onBuyPack)
    }), tab === 'tactics' && typeof CardTacticsShop === 'function' && React.createElement(CardTacticsShop, {
      point: cp,
      busy: busy || cardShop.busy,
      onBuy: cardShop.onBuyTactics
    }), tab === 'starter' && React.createElement(CardShopStarters, {
      db: CARD_BATTLE_DATA,
      point: cp,
      collection: cardShop.collection,
      busy: busy || cardShop.busy,
      starter: cardShop.starter,
      shop: cardShop.shop,
      onBuyStarter: withCardShopMemo('starter', cardShop.onBuyStarter)
    }), (tab === 'disc' || tab === 'assist') && React.createElement("div", {
      className: MARKET_GRID_CLASS
    }, tab === 'disc' && RHYTHM_EVENT_POINT_SHOP_DISC_OFFERS.map(offer => {
      const disc = BREEDER_MARKET_ITEMS.find(item => item.id === offer.monsterId && item.type === 'disc');
      const mon = ALL_PLAYER_MONSTERS[offer.monsterId] || null;
      const item = {
        id: offer.id,
        name: offer.name,
        emoji: '💿',
        icon: disc?.icon,
        type: 'disc',
        currency: 'cardPoint',
        cost: offer.cost
      };
      const soon = offer.available === false;
      const owned = isItemOwned({
        id: offer.monsterId,
        type: 'disc'
      });
      return React.createElement(MarketProductCard, {
        key: offer.id,
        dataAttrs: {
          'data-card-shop-disc': offer.id
        },
        item: item,
        owned: owned,
        comingSoon: soon,
        canBuy: !soon && !owned && cp >= offer.cost && !busy,
        disabled: purchaseProcessing,
        onZoom: () => onZoomIcon(disc || item),
        onBuy: () => openSheet({
          item,
          confirm: () => cardShop.onExchange(offer),
          rebirth: {
            monsterId: offer.monsterId,
            discIcon: disc?.icon || item.icon
          }
        }),
        detail: mon,
        onDetail: () => mon && onOpenDetail(disc || item, mon, null)
      });
    }), tab === 'assist' && RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS.map(offer => {
      const card = BREEDER_MARKET_ITEMS.find(item => item.id === offer.cardId && item.type === 'assist');
      const teaching = TEACHING_CARDS.find(t => t.id === offer.cardId) || null;
      const item = {
        id: offer.id,
        name: offer.name,
        emoji: '🃏',
        icon: card?.icon,
        type: 'assist',
        currency: 'cardPoint',
        cost: offer.cost
      };
      const owned = isItemOwned({
        id: offer.cardId,
        type: 'assist'
      });
      return React.createElement(MarketProductCard, {
        key: offer.id,
        dataAttrs: {
          'data-card-shop-assist': offer.id
        },
        ribbon: marketPartnerRibbon(offer.cardId),
        item: item,
        owned: owned,
        comingSoon: false,
        canBuy: !owned && cp >= offer.cost && !busy,
        disabled: purchaseProcessing,
        onZoom: () => onZoomIcon(card ? {
          ...card,
          name: offer.name
        } : item),
        onBuy: () => openSheet({
          item,
          confirm: () => cardShop.onExchange(offer)
        }),
        detail: teaching,
        onDetail: () => teaching && onOpenDetail(card || item, null, teaching)
      });
    }))));
  })(), marketSection === 'event' && React.createElement(React.Fragment, null, !eventFlow && renderSectionTabs('event', true), React.createElement("div", {
    ref: eventListRef,
    className: `${SCREEN_LIST_CLASS} relative`,
    "data-market-event-flow": eventFlow ? '' : undefined
  }, eventFlow && React.createElement(React.Fragment, null, eventTopEl, marketExchangeError && !sheet && React.createElement(MarketNotice, null, marketExchangeError), React.createElement("div", {
    ref: eventTabsRef,
    "aria-hidden": "true",
    className: "h-0"
  }), React.createElement("div", {
    "data-market-event-tabs-sticky": true,
    className: "sticky top-0 z-10 pt-1",
    style: {
      background: 'var(--mh-bg, #0b1020)'
    }
  }, renderSectionTabs('event', true))), (() => {
    const campaign = typeof rhythmEventPointCampaignAt === 'function' && !rhythmLimitedEventAt(Date.now()) ? rhythmEventPointCampaignAt(Date.now()) : null;
    return campaign ? React.createElement(MarketNotice, {
      tone: "info",
      "data-event-point-campaign": true
    }, jaWrap(`🎟️ ${campaign.name}中：公開曲のビートPが${campaign.boost}倍${Number(campaign.targetBoost) > 0 ? `(イベント曲は${campaign.targetBoost}倍)` : ''}${Number(campaign.loopBoost) > 0 ? `・演奏のクイック周回も${campaign.loopBoost}倍` : ''}（${rhythmEventJstText(Date.parse(campaign.displayEndAt || campaign.endAt))}まで）`)) : null;
  })(), legendPassLetterAvailable && typeof onReadLegendPassLetter === 'function' && (eventTab === 'item' || eventTab === 'material') && React.createElement("button", {
    type: "button",
    "data-legend-pass-letter": true,
    onClick: onReadLegendPassLetter,
    className: "mh-button mb-2 w-full rounded-xl border border-amber-300/70 bg-amber-400/15 px-3 py-2.5 text-[13px] font-black text-amber-100 active:scale-95"
  }, "🎫 優待パスの手紙を読む"), React.createElement("div", {
    "data-event-point-shop": true,
    "data-event-point-tab": eventTab,
    className: MARKET_GRID_CLASS
  }, (eventTab === 'item' || eventTab === 'material' || eventTab === 'furniture') && eventItemOffers.map(offer => {
    const item = beatPointItemOf(offer);
    const grantText = `${offer.grantAmount.toLocaleString()}${offer.unit}`;
    const middle = offer.kind === 'diamond' ? null : ownedMiddle(ownedItemCount(ownedItems, offer.itemId), item.base ? {
      ...item.base,
      cost: offer.cost,
      currency: 'beatPoint'
    } : null, {
      grantText
    });
    const passNote = offer.legendPass ? React.createElement(React.Fragment, null, React.createElement("span", {
      "data-legend-pass-ribbon": true,
      className: "whitespace-nowrap rounded-full bg-amber-400 px-1.5 text-[9px] font-black leading-[14px] text-slate-900"
    }, "優待パス還元"), React.createElement("span", {
      "data-legend-pass-offer": true,
      className: "whitespace-nowrap text-[9px] font-bold text-slate-400 line-through tabular-nums"
    }, offer.baseCost.toLocaleString(), "P→", offer.baseGrantAmount.toLocaleString(), offer.unit), React.createElement("span", {
      className: "whitespace-nowrap text-[10px] max-[359px]:text-[9px] font-black text-amber-200 tabular-nums"
    }, offer.cost.toLocaleString(), "P→", offer.grantAmount.toLocaleString(), offer.unit)) : null;
    const lifeNoteDef = offer.legendPass ? null : lifeNoteOf(offer);
    const lifeNote = lifeNoteDef ? React.createElement(React.Fragment, null, React.createElement("span", {
      "data-market-life-mark": true,
      className: `whitespace-nowrap rounded-full px-1.5 text-[9px] font-black leading-[14px] ${lifeNoteDef.tone === 'f' ? 'bg-emerald-200 text-emerald-950' : lifeNoteDef.tone === 'p' ? 'bg-pink-300 text-pink-950' : 'bg-amber-400 text-slate-900'}`
    }, lifeNoteDef.mark), lifeNoteDef.lines.map((t, i) => React.createElement("span", {
      key: i,
      className: `whitespace-nowrap text-[10px] max-[359px]:text-[9px] font-bold tabular-nums ${i === 1 && lifeNoteDef.tone !== 'a' ? 'text-slate-400' : 'text-amber-200'}`
    }, t))) : null;
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-offer': offer.id,
        ...(/^peer_/.test(String(offer.itemId || '')) ? {
          'data-event-point-life-gift': offer.itemId
        } : {})
      },
      item: item,
      owned: false,
      comingSoon: false,
      noteSlot: noteSlotOn,
      note: passNote || lifeNote,
      canBuy: safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        stackable: true,
        countUnit: '回',
        grantAmount: offer.grantAmount,
        grantUnit: offer.unit,
        confirm: count => onExchangeEventPoints ? onExchangeEventPoints(offer, count) : false
      }),
      middle: middle
    });
  }), eventTab === 'disc' && RHYTHM_EVENT_POINT_SHOP_DISC_OFFERS.map(offer => {
    const disc = BREEDER_MARKET_ITEMS.find(item => item.id === offer.monsterId && item.type === 'disc');
    const mon = ALL_PLAYER_MONSTERS[offer.monsterId] || null;
    const item = {
      id: offer.id,
      name: offer.name,
      emoji: '💿',
      icon: disc?.icon,
      type: 'disc',
      currency: 'beatPoint',
      cost: offer.cost
    };
    const soon = offer.available === false;
    const owned = isItemOwned({
      id: offer.monsterId,
      type: 'disc'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-disc': offer.id
      },
      item: item,
      owned: owned,
      comingSoon: soon,
      canBuy: !soon && !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(disc || item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false,
        rebirth: {
          monsterId: offer.monsterId,
          discIcon: disc?.icon || item.icon
        }
      }),
      detail: mon,
      onDetail: () => mon && onOpenDetail(disc || item, mon, null)
    });
  }), eventTab === 'assist' && RHYTHM_EVENT_POINT_SHOP_ASSIST_OFFERS.map(offer => {
    const card = BREEDER_MARKET_ITEMS.find(item => item.id === offer.cardId && item.type === 'assist');
    const teaching = TEACHING_CARDS.find(t => t.id === offer.cardId) || null;
    const item = {
      id: offer.id,
      name: offer.name,
      emoji: '🃏',
      icon: card?.icon,
      type: 'assist',
      currency: 'beatPoint',
      cost: offer.cost
    };
    const owned = isItemOwned({
      id: offer.cardId,
      type: 'assist'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-assist': offer.id
      },
      ribbon: marketPartnerRibbon(offer.cardId),
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(card ? {
        ...card,
        name: offer.name
      } : item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      detail: teaching,
      onDetail: () => teaching && onOpenDetail(card || item, null, teaching)
    });
  }), eventTab === 'song' && React.createElement(RhythmSongShopList, {
    points: safeEventPoints,
    busy: busy,
    disabled: purchaseProcessing,
    openSheet: openSheet,
    onExchange: onExchangeEventPoints,
    onZoomIcon: onZoomIcon
  }), eventTab === 'monsuc' && typeof MonsucShopList === 'function' && React.createElement(MonsucShopList, {
    points: safeEventPoints,
    busy: busy,
    disabled: purchaseProcessing,
    openSheet: openSheet,
    onExchange: onExchangeEventPoints
  }), eventTab === 'stamp' && React.createElement(MultiStampShopList, {
    points: safeEventPoints,
    busy: busy,
    disabled: purchaseProcessing,
    openSheet: openSheet,
    onExchange: onExchangeEventPoints,
    onZoomIcon: onZoomIcon
  }), eventTab === 'costume' && RHYTHM_EVENT_POINT_SHOP_COSTUME_OFFERS.filter(offer => offer.available !== false).map(offer => {
    const costume = assistantCostumeById(offer.costumeId);
    const who = assistantById(offer.assistantId);
    const item = {
      id: offer.costumeId,
      name: offer.name,
      emoji: '👗',
      icon: costume?.icon,
      type: 'costume',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: `${who?.name || ''}の着替え。${costume?.desc || ''}`
    };
    const owned = isItemOwned({
      id: offer.costumeId,
      type: 'costume'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-costume': offer.id
      },
      previewIcon: previewIcon,
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      middle: item.desc ? React.createElement(MarketDetailChip, {
        label: `${offer.name}の説明を見る`,
        onClick: () => onOpenItemDetail(item)
      }) : null
    });
  }), eventTab === 'icon' && RHYTHM_EVENT_POINT_SHOP_ICON_OFFERS.filter(offer => offer.available !== false).map(offer => {
    const members = offer.memberIds.map(id => BREEDER_MARKET_ITEMS.find(m => m.id === id)).filter(Boolean);
    const item = {
      ...members[0],
      name: offer.name,
      groupMembers: members,
      groupId: offer.groupId,
      type: 'icon',
      currency: 'beatPoint',
      cost: offer.cost
    };
    const owned = isItemOwned({
      id: members[0]?.id,
      type: 'icon'
    });
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-icon': offer.id
      },
      previewIcon: previewIcon,
      item: item,
      owned: owned,
      comingSoon: false,
      canBuy: !owned && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      middle: React.createElement(MarketDetailChip, {
        label: `${item.name}の中身を見る`,
        onClick: () => onOpenItemDetail(item)
      })
    });
  }), eventTab === 'frame' && RHYTHM_EVENT_POINT_SHOP_FRAME_OFFERS.map(offer => {
    const frame = profileFrameById(offer.frameId);
    const item = {
      id: offer.frameId,
      name: offer.name,
      emoji: '🖼️',
      type: 'frame',
      currency: 'beatPoint',
      cost: offer.cost,
      desc: frame?.desc || ''
    };
    const owned = isItemOwned({
      id: offer.frameId,
      type: 'frame'
    });
    const frameCondition = frameConditionOf ? frameConditionOf(offer.frameId, 'beatPoint') : null;
    const frameLocked = !!frameCondition && !frameCondition.met && !owned;
    const detailItem = frameCondition ? {
      ...item,
      frameCondition
    } : item;
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-frame': offer.id
      },
      previewIcon: previewIcon,
      item: item,
      owned: owned,
      comingSoon: frameLocked,
      comingSoonLabel: frameLocked ? profileFrameConditionShort(frame, 'beatPoint') || '条件を達成すると買えます' : undefined,
      canBuy: !owned && !frameLocked && safeEventPoints >= offer.cost && !busy,
      disabled: purchaseProcessing,
      onZoom: () => onZoomIcon(item),
      onBuy: () => openSheet({
        item,
        confirm: () => onExchangeEventPoints ? onExchangeEventPoints(offer, 1) : false
      }),
      middle: item.desc || frameCondition ? React.createElement(MarketDetailChip, {
        label: `${offer.name}の説明を見る`,
        onClick: () => onOpenItemDetail(detailItem)
      }) : null
    });
  }), eventTab === 'disc' && RHYTHM_EVENT_POINT_SHOP_COMING_SOON.map(offer => {
    const disc = BREEDER_MARKET_ITEMS.find(item => item.id === offer.monsterId && item.type === 'disc');
    const item = {
      id: offer.id,
      name: offer.name,
      emoji: '💿',
      icon: disc?.icon,
      type: 'disc',
      currency: 'beatPoint',
      cost: offer.cost
    };
    return React.createElement(MarketProductCard, {
      key: offer.id,
      dataAttrs: {
        'data-event-point-coming-soon': offer.id
      },
      item: item,
      comingSoon: true,
      comingSoonLabel: "先行公開予定",
      onZoom: () => onZoomIcon(disc || item),
      detail: disc && onOpenUpcomingDetail ? disc : null,
      onDetail: () => disc && onOpenUpcomingDetail && onOpenUpcomingDetail(disc)
    });
  })))), sheet && React.createElement(MarketPurchaseSheet, {
    item: sheet.item,
    balance: balanceOf(marketCurrencyOf(sheet.item)),
    stackable: !!sheet.stackable,
    countUnit: sheet.countUnit || '個',
    grantAmount: sheet.grantAmount || 0,
    grantUnit: sheet.grantUnit || '',
    quantity: sheetQuantity,
    onQuantity: setSheetQuantity,
    pending: sheetPending || purchaseProcessing,
    error: marketExchangeError,
    onConfirm: confirmSheet,
    onCancel: closeSheet
  }), rebirth && React.createElement(DiscRebirthFx, {
    mon: ALL_PLAYER_MONSTERS[rebirth.monsterId],
    discIcon: rebirth.discIcon,
    onClose: () => setRebirth(null)
  }));
}
function RhythmAchievementPanel({
  rows,
  who = 'self'
}) {
  const list = Array.isArray(rows) ? rows : [];
  if (list.length === 0) return null;
  const heads = [[['クリア'], 'text-emerald-300'], [['フル', 'コンボ'], 'text-sky-300'], [['オール', 'エクセレント'], 'text-amber-300'], [['オール', 'マーベラス'], 'text-pink-300']];
  return React.createElement("section", {
    "data-rhythm-achievements": who,
    className: `${SCREEN_PANEL_FLAT_CLASS} mb-3`
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-amber-100"
  }, "モンヒロビートの実績"), React.createElement("small", {
    className: "mb-2 block text-[10px] font-bold text-slate-400"
  }, "難易度ごとの達成した曲の数"), React.createElement("div", {
    className: "grid grid-cols-[auto_repeat(4,minmax(0,1fr))] items-center gap-x-1 gap-y-1 text-center"
  }, React.createElement("span", null), heads.map(([t, c]) => React.createElement("span", {
    key: t.join(''),
    "data-rhythm-achievement-head": true,
    className: `text-[10px] font-black leading-tight ${c}`
  }, t.map(line => React.createElement("span", {
    key: line,
    className: "block whitespace-nowrap"
  }, line)))), list.map(r => React.createElement(React.Fragment, {
    key: r.d
  }, React.createElement("b", {
    "data-rhythm-achievement-row": r.d,
    className: "pr-1 text-left text-[11px] font-black text-white"
  }, r.d), [r.clear, r.fc, r.ae, r.am].map((n, i) => React.createElement("span", {
    key: i,
    className: `rounded-lg bg-black/30 py-1 text-[11px] font-black tabular-nums ${n >= r.total ? 'text-amber-200' : n > 0 ? 'text-white' : 'text-slate-500'}`
  }, n, React.createElement("span", {
    className: "text-[10px] font-bold text-slate-400"
  }, "/", r.total)))))));
}
const assistantBondRewardRows = assistantId => {
  const table = typeof ASSISTANT_BOND_LEVEL_REWARDS !== 'undefined' && ASSISTANT_BOND_LEVEL_REWARDS || {};
  const levels = (typeof ASSISTANT_BOND_LEVELS !== 'undefined' && ASSISTANT_BOND_LEVELS || []).map(s => s.level).filter(lv => lv >= 2);
  const callLv = typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL !== 'undefined' && ASSISTANT_CALL_STYLE_UNLOCK_LEVEL || 6;
  const frames = (typeof releasedProfileFrames === 'function' ? releasedProfileFrames() : []).filter(frame => {
    const u = typeof profileFrameUnlock === 'function' ? profileFrameUnlock(frame) : null;
    return u && u.assistantId === assistantId;
  });
  return levels.map(lv => ({
    level: lv,
    title: (typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(lv, assistantId) : null)?.title || '',
    rewards: (table[lv] || []).map(r => typeof giftRewardText === 'function' ? giftRewardText(r) : '').filter(Boolean),
    frames: frames.filter(frame => profileFrameUnlock(frame).bondLevel === lv),
    callStyle: lv === callLv
  }));
};
const AssistantBondRewardList = ({
  who,
  level,
  breederIcon,
  resolveIconUrl,
  onClose
}) => {
  const rows = assistantBondRewardRows(who.id);
  const accent = who.accent || '#f472b6';
  const nextLv = rows.find(r => r.level > level)?.level || null;
  const milestones = typeof ASSISTANT_BOND_REWARD_MILESTONES !== 'undefined' && ASSISTANT_BOND_REWARD_MILESTONES || [];
  const nowRef = React.useRef(null);
  const listRef = React.useRef(null);
  React.useEffect(() => {
    const box = listRef.current,
      row = nowRef.current;
    if (box && row) box.scrollTop = Math.max(0, row.offsetTop - (box.clientHeight - row.offsetHeight) / 2);
  }, []);
  return React.createElement(ModalFrame, {
    label: `${who.name}との仲良し度のごほうび一覧`,
    border: "border-pink-400/70",
    onClose: onClose
  }, React.createElement("div", {
    "data-assistant-bond-reward-list": who.id
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement(AssistantFace, {
    who: who,
    size: 36,
    accent: accent,
    expression: "happy"
  }), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("h2", {
    className: "text-[15px] font-black leading-tight text-white"
  }, React.createElement("span", {
    className: "inline-block"
  }, who.name, "との仲良し度"), " ", React.createElement("span", {
    className: "inline-block"
  }, "ごほうび一覧")), React.createElement("div", {
    className: "text-[11px] font-black",
    style: {
      color: accent
    }
  }, "いまは Lv.", level, nextLv ? `・次は Lv.${nextLv}` : '・全部もらいました'))), React.createElement("p", {
    className: "mt-2 text-[10px] font-bold leading-snug text-slate-400",
    style: JA_WRAP_STYLE
  }, jaWrap(`Lvが上がると、そのLvのごほうびがギフトボックスへ届きます。助手ごとに1回ずつです。${milestones.length ? `節目の Lv${milestones.join('・')} はほかのLvより豪華です。` : ''}`)), React.createElement("ol", {
    ref: listRef,
    className: "relative mt-2 max-h-[58vh] space-y-1.5 overflow-y-auto pr-0.5"
  }, rows.map(r => {
    const got = r.level <= level;
    const isNext = r.level === nextLv;
    return React.createElement("li", {
      key: r.level,
      ref: r.level === Math.max(2, level) ? nowRef : undefined,
      "data-bond-reward-level": r.level,
      "data-bond-reward-state": got ? 'got' : isNext ? 'next' : 'later',
      className: `rounded-xl border px-2.5 py-2 ${got ? 'border-white/10 bg-slate-900/60' : isNext ? 'bg-pink-950/50' : 'border-white/10 bg-slate-950'}`,
      style: isNext ? {
        borderColor: accent
      } : undefined
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement("b", {
      className: "shrink-0 text-[13px] font-black",
      style: {
        color: got ? '#94a3b8' : accent
      }
    }, "Lv.", r.level), milestones.includes(r.level) && React.createElement("span", {
      "data-bond-reward-milestone": true,
      className: "shrink-0 rounded-md bg-amber-500/90 px-1.5 py-px text-[9px] font-black text-slate-950"
    }, "節目"), React.createElement("span", {
      className: "min-w-0 flex-1 text-[11px] font-black text-slate-300",
      style: JA_LABEL_STYLE
    }, jaWrap(r.title)), React.createElement("em", {
      className: `shrink-0 rounded-full px-2 py-0.5 text-[10px] font-black not-italic ${got ? 'bg-slate-700 text-slate-300' : isNext ? 'text-white' : 'bg-slate-800 text-slate-400'}`,
      style: isNext ? {
        backgroundColor: accent
      } : undefined
    }, got ? '✓ もらった' : isNext ? '次はここ' : 'まだ')), React.createElement("div", {
      className: `mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-[11px] font-black leading-tight ${got ? 'text-slate-400' : 'text-amber-200'}`
    }, r.rewards.map((t, i) => React.createElement("span", {
      key: i,
      style: JA_WRAP_STYLE
    }, jaWrap(t)))), r.frames.map(frame => React.createElement("div", {
      key: frame.id,
      "data-bond-reward-frame": frame.id,
      className: "mt-1.5 flex items-center gap-2"
    }, React.createElement(ProfileAvatar, {
      src: resolveIconUrl(breederIcon),
      id: breederIcon,
      frameId: frame.id,
      alt: frame.name,
      fit: true,
      small: true,
      className: "h-9 w-9 shrink-0",
      fallback: null
    }), React.createElement("span", {
      className: `min-w-0 text-[11px] font-black ${got ? 'text-slate-400' : 'text-pink-200'}`,
      style: JA_WRAP_STYLE
    }, jaWrap(`飾り枠「${frame.name}」`)))), r.callStyle && React.createElement("div", {
      className: `mt-1 text-[11px] font-black ${got ? 'text-slate-400' : 'text-cyan-200'}`,
      style: JA_WRAP_STYLE
    }, jaWrap('呼び方を自由に決められるようになる')));
  })), React.createElement("div", {
    className: "mt-3"
  }, React.createElement(ModalCloseButton, {
    onClick: onClose
  }))));
};
const profilePageMemo = {
  page: 'top'
};
const PROFILE_HEAD_STYLE = Object.freeze({
  fontSize: '15px',
  paddingRight: '2px'
});
const PROFILE_SUB_PAGES = Object.freeze({
  records: {
    title: '記録',
    accent: 'text-amber-300'
  },
  assistant: {
    title: '助手',
    accent: 'text-pink-300'
  },
  looks: {
    title: '見た目',
    accent: 'text-indigo-300'
  }
});
function ProfileTitleChip() {
  const state = typeof useRhythmAssistSessionState === 'function' ? useRhythmAssistSessionState() : null;
  if (!state || typeof rhythmAssistSessionEnabled !== 'function' || !rhythmAssistSessionEnabled()) return null;
  const list = typeof rhythmAssistSessionBadges === 'function' ? rhythmAssistSessionBadges(state) : [];
  if (!Array.isArray(list) || !list.some(x => x && x.master)) return null;
  return React.createElement("div", {
    "data-profile-title": true,
    className: "mt-2 flex flex-wrap items-center gap-1.5 rounded-xl border border-amber-300/50 bg-amber-400/10 px-2.5 py-1.5"
  }, React.createElement("span", {
    className: "whitespace-nowrap text-[10px] font-black text-amber-300"
  }, "🎖 称号"), React.createElement("b", {
    className: "min-w-0 text-[12px] font-black leading-tight text-amber-100",
    style: JA_LABEL_STYLE
  }, jaWrap('セッションマスター')));
}
function ProfileHighlights({
  highScores,
  rhythmAchRows,
  assistantBonds,
  assistantChoices
}) {
  const best = highestModeScore(highScores || {}, Object.keys(DIFFICULTY_SETTINGS));
  const fc = (Array.isArray(rhythmAchRows) ? rhythmAchRows : []).reduce((sum, row) => sum + (Number(row && row.fc) || 0), 0);
  let top = null;
  (Array.isArray(assistantChoices) ? assistantChoices : []).forEach(who => {
    const lv = assistantBondLevelOf(normalizeAssistantBond((assistantBonds || {})[who.id]).points);
    if (!top || lv > top.lv) top = {
      who,
      lv
    };
  });
  const cell = (key, label, value) => React.createElement("div", {
    key: key,
    "data-profile-highlight": key,
    className: "flex min-h-[58px] min-w-0 flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("small", {
    className: "block text-[11px] font-bold leading-tight text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(label)), React.createElement("b", {
    className: "mt-0.5 block max-w-full text-[16px] font-black leading-tight text-white max-[359px]:text-[13px]",
    style: JA_LABEL_STYLE
  }, value));
  return React.createElement("div", {
    className: "mb-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-slate-900",
    "data-profile-highlights": true
  }, cell('challenge', 'チャレンジ最高', best > 0 ? React.createElement("span", {
    className: "tabular-nums"
  }, best.toLocaleString()) : '記録なし'), cell('beat', 'フルコンボ', fc > 0 ? `${fc}譜面` : '記録なし'), cell('bond', '1番の仲良し', top ? React.createElement(React.Fragment, null, React.createElement("span", {
    className: "inline-block"
  }, top.who.name), " ", React.createElement("span", {
    className: "inline-block whitespace-nowrap"
  }, "Lv.", top.lv)) : '―'));
}
function ProfileDoors({
  setPage,
  friendsEnabled,
  friendRequestCount,
  onOpenFriends,
  onOpenItems,
  ownedItems,
  onOpenEventReplayList,
  isEventReplayUnlocked,
  activeAssistant = null
}) {
  const replays = typeof eventReplayList === 'function' ? eventReplayList() : [];
  const seen = replays.filter(isEventReplayUnlocked).length;
  const requests = Number(friendRequestCount) || 0;
  const items = Object.values(ownedItems || {}).reduce((sum, n) => sum + (Number(n) || 0), 0);
  const faceSrc = activeAssistant && typeof assistantFaceSrc === 'function' ? assistantFaceSrc(activeAssistant, 'happy') : null;
  const big = [{
    id: 'records',
    label: '記録',
    note: '遊びごとの記録',
    onClick: () => setPage('records')
  }, {
    id: 'assistant',
    label: '助手',
    note: '仲良し度・関係図',
    onClick: () => setPage('assistant'),
    face: faceSrc
  }];
  const small = [replays.length > 0 && {
    id: 'memories',
    label: '思い出',
    note: `${seen}/${replays.length}`,
    onClick: onOpenEventReplayList
  }, {
    id: 'looks',
    label: '見た目',
    note: '',
    onClick: () => setPage('looks')
  }, friendsEnabled && {
    id: 'friends',
    label: 'フレンド',
    note: requests > 0 ? `申請${requests}` : '',
    onClick: onOpenFriends,
    badge: requests
  }, {
    id: 'items',
    label: 'アイテム',
    note: `${items}個`,
    onClick: onOpenItems
  }].filter(Boolean);
  const friendAttrs = d => d.id === 'friends' ? {
    'data-profile-friends': true,
    'data-friend-requests': requests
  } : {};
  const badge = d => d.badge > 0 ? React.createElement("span", {
    "data-friend-badge": true,
    "aria-hidden": "true",
    className: "absolute -right-1 -top-2 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-black text-white"
  }, Math.min(99, d.badge)) : null;
  return React.createElement("div", {
    className: "mb-3",
    "data-profile-doors": true
  }, React.createElement("div", {
    className: "mb-2 grid grid-cols-2 gap-2"
  }, big.map(d => React.createElement(TapCard, {
    key: d.id,
    "data-profile-door": d.id,
    onClick: d.onClick,
    className: "min-w-0 rounded-2xl border border-white/10 bg-slate-900 px-3 py-2"
  }, React.createElement("span", {
    className: "flex min-h-[48px] items-center gap-2"
  }, d.face ? React.createElement(GameIcon, {
    src: d.face,
    size: 44,
    round: true
  }) : null, React.createElement("span", {
    className: "min-w-0"
  }, React.createElement("b", {
    className: "block whitespace-nowrap text-[16px] font-black leading-tight text-white"
  }, d.label), React.createElement("small", {
    className: "mt-0.5 block text-[11px] font-bold leading-tight text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap(d.note))))))), React.createElement("div", {
    className: `grid gap-2 ${small.length >= 4 ? 'grid-cols-4 max-[359px]:grid-cols-2' : 'grid-cols-3'}`
  }, small.map(d => React.createElement("span", {
    key: d.id,
    className: "relative block min-w-0"
  }, React.createElement(PlateButton, _extends({
    thin: true,
    wide: true,
    "data-profile-door": d.id
  }, friendAttrs(d), {
    onClick: d.onClick,
    style: {
      minHeight: 48,
      flexDirection: 'column',
      gap: 0,
      lineHeight: 1.2,
      padding: '4px 2px'
    }
  }), React.createElement("b", {
    className: "block whitespace-nowrap text-[13px] font-black max-[359px]:text-[11px]"
  }, d.label), d.note ? React.createElement("small", _extends({}, d.id === 'friends' ? {
    'data-profile-friends-note': true
  } : {}, {
    className: `block whitespace-nowrap text-[10px] font-bold ${d.badge ? 'text-rose-200' : 'text-slate-400'}`
  }), d.note) : null), badge(d)))));
}
function ProfileScreen({
  onCardShareGo = null,
  activeAssistant,
  assistantBond,
  assistantBondLevelNow,
  assistantBonds,
  assistantCallStyle,
  attemptCounts,
  breederIcon,
  breederLevel,
  breederName,
  breederPoints,
  extremeBestScores,
  extremeClearCounts,
  finishOnboarding,
  gold,
  highScores,
  isEventReplayUnlocked,
  modeRecordFor,
  onboarded,
  onboardingIcon,
  onboardingName,
  onboardingPreview,
  ownedItems,
  playtimeView,
  playtimeAllDevicesMs = 0,
  proHighScores,
  profileBattleMode,
  profileFrameId,
  ownedProfileFrames,
  quickHighestWaves,
  resolveIconUrl,
  selectedAssistantId,
  speciesChallengeProgress,
  tacticsRecordsOf,
  speciesChallengeProgressOf,
  costumeEnabled = false,
  wornCostume = null,
  onOpenCostumePicker = null,
  onBack,
  onOpenNameEdit,
  onOpenIconPicker,
  onOpenFramePicker,
  onOpenDex,
  onOpenItems,
  onOpenCallStylePicker,
  onOpenAssistantPicker,
  talkedCallname = null,
  onSelectBattleMode,
  onOpenEventReplayList,
  onOpenSpeciesRecords,
  rhythmHistoryCount,
  onOpenRhythmHistory,
  friendsEnabled = false,
  onOpenFriends,
  friendRequestCount = 0,
  favoriteMasu = null,
  onOpenFavoritePicker,
  profileMessage = '',
  onOpenMessageEditor,
  breederGender = 'none',
  onSelectBreederGender = null,
  unlockedAssistants,
  onReplayPeerTalk = null,
  peerItems = null,
  onUsePeerItem = null
}) {
  const [rhythmAchRows, setRhythmAchRows] = React.useState([]);
  const [bondRewardListOpen, setBondRewardListOpen] = React.useState(false);
  const [page, setPageRaw] = React.useState(() => !onboarded || onboardingPreview ? 'top' : profileBattleMode ? 'records' : profilePageMemo.page);
  const listRef = React.useRef(null);
  const setPage = next => {
    profilePageMemo.page = next;
    setPageRaw(next);
    if (listRef.current) listRef.current.scrollTop = 0;
  };
  const subPage = PROFILE_SUB_PAGES[page] || null;
  React.useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const best = await loadRhythmBestRecordsNow();
        if (alive) setRhythmAchRows(friendsRhythmAchievements(best));
      } catch (error) {}
    })();
    return () => {
      alive = false;
    };
  }, []);
  const assistantChoices = Array.isArray(unlockedAssistants) && unlockedAssistants.length ? unlockedAssistants : ASSISTANT_LIST.filter(a => typeof assistantReleased !== 'function' || assistantReleased(a.id));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS,
    style: onboardingPreview ? {
      paddingTop: '3.25rem'
    } : undefined
  }, React.createElement(ScreenHead, {
    title: subPage ? subPage.title : 'プロフィール',
    accent: subPage ? subPage.accent : 'text-indigo-400',
    accentStyle: PROFILE_HEAD_STYLE,
    wrapTitle: true,
    right: typeof TimeOfDayClock === 'function' ? React.createElement(TimeOfDayClock, null) : null,
    onBack: onboarded && !onboardingPreview ? subPage ? () => setPage('top') : () => {
      profilePageMemo.page = 'top';
      onBack();
    } : null,
    backLabel: subPage ? 'プロフィールへ戻る' : 'ホームへ戻る'
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-3"
  }, React.createElement(AssistantBubble, {
    scene: "profile",
    compact: true
  })), React.createElement("div", {
    ref: listRef,
    "data-profile-page": page,
    className: `${SCREEN_LIST_CLASS} pb-4`
  }, (!onboarded || onboardingPreview) && (() => {
    const hasName = !!(onboardingName || '').trim();
    const hasIcon = !!onboardingIcon;
    const ready = hasName && hasIcon;
    const step = typeof findAssistantOnboarding === 'function' ? findAssistantOnboarding(hasName, hasIcon, selectedAssistantId) : null;
    return React.createElement("div", {
      className: "mb-4 rounded-2xl border border-indigo-400/60 bg-indigo-950/50 p-3"
    }, onboardingPreview && React.createElement("div", {
      className: "-mx-3 -mt-3 mb-2 px-3 py-1.5 rounded-t-xl bg-fuchsia-700 text-white text-[10px] font-black tracking-widest"
    }, "DEBUG・見るだけの表示です。名前もアイコンも保存されません"), React.createElement("div", {
      className: "mb-2"
    }, React.createElement(ScreenSectionLabel, null, "初めての設定")), React.createElement(AssistantBubble, {
      line: step?.t || null,
      expression: step?.e || null,
      helpRef: "basics/onboarding",
      compact: true
    }), React.createElement("div", {
      className: "grid grid-cols-2 gap-2 mt-3"
    }, React.createElement("button", {
      onClick: () => onOpenNameEdit(hasName ? breederName : ''),
      className: `min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 ${hasName ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200' : 'bg-slate-900 border-indigo-400/60 text-white'}`
    }, hasName ? '✓ 名前' : '名前を決める'), React.createElement("button", {
      onClick: onOpenIconPicker,
      className: `min-h-[44px] rounded-xl border text-[11px] font-black active:scale-95 ${hasIcon ? 'bg-emerald-950/60 border-emerald-400/60 text-emerald-200' : 'bg-slate-900 border-indigo-400/60 text-white'}`
    }, hasIcon ? '✓ アイコン' : 'アイコンを選ぶ')), React.createElement("button", {
      disabled: !ready,
      onClick: finishOnboarding,
      className: "w-full mt-2 min-h-[52px] rounded-xl bg-pink-400 font-black text-sm text-black disabled:opacity-40 active:scale-[.98]"
    }, "決定！"), React.createElement("div", {
      className: "text-[10px] text-slate-400 text-center mt-1.5"
    }, "名前もアイコンも、あとからこの画面でいつでも変えられます"));
  })(), page === 'top' && React.createElement("div", {
    "data-profile-top": true
  }, React.createElement("div", {
    className: "min-w-0"
  }, React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} mb-3`,
    "data-profile-card": true
  }, React.createElement("div", {
    className: "flex items-center gap-3"
  }, React.createElement("button", {
    onClick: onOpenIconPicker,
    "aria-label": "ブリーダーアイコンを変える",
    className: `relative h-20 w-20 shrink-0 rounded-full bg-slate-800 border-2 flex items-center justify-center active:scale-95 ${hasProfileFrame(profileFrameId) ? 'border-transparent' : 'border-indigo-400/50'}`
  }, React.createElement(ProfileAvatar, {
    src: resolveIconUrl(breederIcon),
    id: breederIcon,
    frameId: profileFrameId,
    alt: "icon",
    className: "w-full h-full",
    fallback: React.createElement(User, {
      size: 36,
      className: "text-indigo-400"
    }),
    badge: React.createElement("span", {
      className: "absolute bottom-0 inset-x-0 bg-black/60 py-0.5 flex items-center justify-center"
    }, React.createElement(Edit3, {
      size: 12,
      className: "text-white"
    }))
  })), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("button", {
    onClick: () => onOpenNameEdit(breederName),
    className: "flex min-h-[40px] max-w-full items-center gap-1.5 active:scale-95"
  }, React.createElement("span", {
    "data-profile-name": true,
    className: "min-w-0 break-words text-left text-lg font-black leading-tight text-white max-[359px]:text-base",
    style: JA_LABEL_STYLE
  }, jaWrap(breederName)), React.createElement(Edit3, {
    size: 13,
    className: "shrink-0 text-slate-400"
  })), React.createElement("div", {
    className: "flex items-center gap-1.5"
  }, React.createElement(Crown, {
    size: 14,
    className: "text-amber-300"
  }), React.createElement("span", {
    className: "text-base font-black text-indigo-200"
  }, "LV.", breederLevel.level)), React.createElement("div", {
    className: "mt-1.5"
  }, React.createElement("div", {
    className: "h-2 rounded-full border border-white/5 bg-black/40 overflow-hidden"
  }, React.createElement("div", {
    className: "h-full bg-gradient-to-r from-indigo-500 to-purple-400",
    style: {
      width: `${Math.min(100, breederLevel.xpIntoLevel / breederLevel.xpForNext * 100)}%`
    }
  })), React.createElement("div", {
    className: "mt-0.5 text-[10px] text-slate-400 font-mono"
  }, breederLevel.xpIntoLevel.toLocaleString(), " / ", breederLevel.xpForNext.toLocaleString(), " XP")))), React.createElement(ProfileTitleChip, null), onboarded && !onboardingPreview && friendsEnabled && React.createElement("div", {
    className: "mt-2"
  }, React.createElement("button", {
    type: "button",
    "data-profile-message": true,
    onClick: onOpenMessageEditor,
    className: "flex w-full min-h-[44px] items-center gap-2 rounded-xl border border-pink-400/30 bg-black/30 px-3 py-2 text-left active:scale-[.98]"
  }, React.createElement("span", {
    className: "text-lg",
    "aria-hidden": "true"
  }, "💬"), React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("small", {
    className: "block text-[10px] font-black text-pink-300"
  }, "ひとこと"), React.createElement("b", {
    className: "block break-words text-[12px] font-black leading-snug text-white",
    style: JA_LABEL_STYLE
  }, profileMessage ? `「${profileMessage}」` : React.createElement(React.Fragment, null, "まだ", React.createElement("wbr", null), "書いていません"))), React.createElement(Edit3, {
    size: 13,
    className: "shrink-0 text-slate-400"
  })))), onboarded && !onboardingPreview && React.createElement(ProfileHighlights, {
    highScores: highScores,
    rhythmAchRows: rhythmAchRows,
    assistantBonds: assistantBonds,
    assistantChoices: assistantChoices
  })), React.createElement("div", {
    className: "min-w-0"
  }, onboarded && !onboardingPreview && friendsEnabled && (() => {
    const base = favoriteMasu ? ALL_PLAYER_MONSTERS[favoriteMasu.baseId] : null;
    const face = base ? friendsFaceIconOf(favoriteMasu.baseId) : null;
    return React.createElement("section", {
      className: "mb-3",
      "data-profile-showcase": true
    }, React.createElement("div", {
      className: "mb-1"
    }, React.createElement(ScreenSectionLabel, null, "見せる欄（フレンドにもこう見えます）")), React.createElement("div", {
      className: "grid grid-cols-2 gap-2"
    }, React.createElement("button", {
      type: "button",
      "data-profile-favorite-masu": true,
      onClick: onOpenFavoritePicker,
      className: "flex min-h-[132px] flex-col items-start gap-1 rounded-2xl border-2 border-amber-600/60 bg-indigo-950/50 p-2 text-left active:scale-[.98]"
    }, React.createElement("small", {
      className: "text-[10px] font-black text-amber-300",
      style: JA_LABEL_STYLE
    }, jaWrap('好きなモンスター')), face ? React.createElement(ProfileAvatar, {
      src: face.src,
      id: face.id,
      className: "h-14 w-14 shrink-0"
    }) : React.createElement("span", {
      className: "flex h-14 w-14 items-center justify-center text-3xl",
      "aria-hidden": "true"
    }, "💗"), React.createElement("b", {
      className: "block w-full break-words text-[13px] font-black leading-tight text-white"
    }, base ? base.name : React.createElement(React.Fragment, null, "まだ", React.createElement("wbr", null), "選んでいません")), base && React.createElement("small", {
      className: "text-[10px] font-black text-pink-300"
    }, "絆Lv.", masuBondLevelInfo(favoriteMasu).level)), typeof CardShareDeckTile === 'function' && React.createElement(CardShareDeckTile, {
      mode: "self",
      onOpen: () => {
        if (typeof onCardShareGo === 'function') onCardShareGo({
          kind: 'register'
        });
      }
    })));
  })(), onboarded && !onboardingPreview && React.createElement(ProfileDoors, {
    setPage: setPage,
    friendsEnabled: friendsEnabled,
    friendRequestCount: friendRequestCount,
    onOpenFriends: onOpenFriends,
    onOpenItems: onOpenItems,
    ownedItems: ownedItems,
    onOpenEventReplayList: onOpenEventReplayList,
    isEventReplayUnlocked: isEventReplayUnlocked,
    activeAssistant: activeAssistant
  }), React.createElement("div", {
    className: "mb-3 grid grid-cols-3 divide-x divide-white/10 rounded-2xl border border-white/10 bg-slate-900",
    "data-profile-stats": true
  }, React.createElement("div", {
    className: "flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("span", {
    className: "flex items-center gap-1 text-[11px] font-bold text-slate-400"
  }, React.createElement(Gem, {
    size: 11
  }), "ダイヤ"), React.createElement(CompactCount, {
    value: gold,
    className: "text-[13px] font-black text-white tabular-nums"
  })), React.createElement("div", {
    className: "flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("span", {
    className: "flex items-center gap-1 text-[11px] font-bold text-slate-400"
  }, React.createElement(Coins, {
    size: 11
  }), "ブリーダーP"), React.createElement(CompactCount, {
    value: breederPoints,
    className: "text-[13px] font-black text-white tabular-nums"
  })), React.createElement("div", {
    className: "flex min-h-[56px] flex-col items-center justify-center px-1 py-1.5 text-center"
  }, React.createElement("span", {
    className: "flex items-center gap-1 text-[11px] font-bold text-slate-400"
  }, React.createElement(Timer, {
    size: 11
  }), "プレイ時間"), React.createElement("span", {
    className: "text-[13px] font-black text-white tabular-nums"
  }, formatPlaytime(Math.max(playtimeView.totalMs, Number(playtimeAllDevicesMs) || 0))))))), page === 'looks' && React.createElement("div", {
    className: `${SCREEN_PANEL_CLASS} mb-3`,
    "data-profile-looks": true
  }, React.createElement("div", {
    "data-profile-looks-stage": true,
    className: "mb-3 flex items-center justify-center rounded-xl bg-black/25",
    style: {
      height: 'clamp(120px, calc(var(--mh-vh) - 480px), 340px)'
    }
  }, React.createElement("button", {
    type: "button",
    "data-profile-looks-hero": true,
    onClick: onOpenIconPicker,
    "aria-label": "ブリーダーアイコンを変える",
    className: `block rounded-full bg-slate-800 active:translate-y-0.5 ${hasProfileFrame(profileFrameId) ? '' : 'border-2 border-indigo-400/50'}`,
    style: {
      height: 'min(220px, calc(100% - 16px))',
      aspectRatio: '1 / 1'
    }
  }, React.createElement(ProfileAvatar, {
    src: resolveIconUrl(breederIcon),
    id: breederIcon,
    frameId: profileFrameId,
    alt: "icon",
    className: "w-full h-full",
    fallback: React.createElement(User, {
      size: 44,
      className: "text-indigo-400"
    })
  }))), onSelectBreederGender && !onboardingPreview && React.createElement("div", {
    className: "mb-3",
    "data-profile-gender": true
  }, React.createElement("div", {
    className: "flex items-center gap-2"
  }, React.createElement("small", {
    className: "w-9 shrink-0 text-[11px] font-black leading-tight text-slate-300"
  }, "性別"), React.createElement("div", {
    className: "mhg-seg flex-1",
    role: "radiogroup",
    "aria-label": "性別"
  }, [['male', '男の子'], ['female', '女の子'], ['none', '答えない']].map(([id, label]) => React.createElement("button", {
    key: id,
    type: "button",
    role: "radio",
    "aria-checked": breederGender === id,
    "aria-pressed": breederGender === id,
    "data-gender": id,
    onClick: () => onSelectBreederGender(id),
    className: "whitespace-nowrap text-[11px] font-black max-[359px]:px-1"
  }, label)))), React.createElement("p", {
    className: "mt-1 pl-11 text-[10px] font-bold leading-tight text-slate-400"
  }, "ほかの人には見せません")), (() => {
    const frameName = (profileFrameById(normalizeProfileFrameId(profileFrameId)) || {}).name || 'フレームなし';
    const tile = 'min-h-[68px] min-w-0 rounded-2xl border border-white/10 bg-slate-900 px-2.5 py-2 text-left max-[359px]:px-2';
    const art = 'flex h-11 w-11 shrink-0 items-center justify-center max-[359px]:h-8 max-[359px]:w-8';
    const body = (head, value) => React.createElement("span", {
      className: "min-w-0 flex-1"
    }, React.createElement("small", {
      className: "block text-[11px] font-black text-slate-400"
    }, head), React.createElement("b", {
      className: "block break-words text-[13px] max-[359px]:text-[11px] font-black leading-tight text-white",
      style: JA_LABEL_STYLE
    }, value));
    return React.createElement("div", {
      className: "grid grid-cols-2 gap-2",
      "data-profile-settings": true
    }, React.createElement(TapCard, {
      "data-profile-tile": "icon",
      onClick: onOpenIconPicker,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2 max-[359px]:gap-1.5"
    }, React.createElement("span", {
      className: art
    }, React.createElement(ProfileAvatar, {
      src: resolveIconUrl(breederIcon),
      id: breederIcon,
      alt: "",
      fit: true,
      small: true,
      className: "h-full w-full",
      fallback: React.createElement(User, {
        size: 24,
        className: "text-indigo-400"
      })
    })), body('アイコン', React.createElement(React.Fragment, null, "選び", React.createElement("wbr", null), "なおす")))), React.createElement(TapCard, {
      "data-profile-tile": "frame",
      onClick: onOpenFramePicker,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2 max-[359px]:gap-1.5"
    }, React.createElement("span", {
      className: art
    }, React.createElement(ProfileAvatar, {
      src: resolveIconUrl(breederIcon),
      id: breederIcon,
      frameId: profileFrameId,
      alt: "",
      fit: true,
      small: true,
      className: "h-full w-full",
      fallback: React.createElement(User, {
        size: 24,
        className: "text-indigo-400"
      })
    })), body('フレーム', jaWrap(frameName)))), onboarded && !onboardingPreview && onOpenDex && React.createElement(TapCard, {
      "data-profile-tile": "dex",
      onClick: onOpenDex,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2"
    }, body('図鑑', React.createElement(React.Fragment, null, "アイコン・", React.createElement("wbr", null), "フレーム")))), costumeEnabled && onOpenCostumePicker && React.createElement(TapCard, {
      "data-profile-tile": "costume",
      onClick: onOpenCostumePicker,
      className: tile
    }, React.createElement("span", {
      className: "flex items-center gap-2"
    }, activeAssistant && React.createElement("span", {
      className: art
    }, React.createElement(AssistantFace, {
      who: activeAssistant,
      size: 40,
      accent: activeAssistant.accent,
      expression: "happy"
    })), body('着替え', wornCostume ? wornCostume.name : typeof assistantDefaultOutfitName === 'function' ? assistantDefaultOutfitName(selectedAssistantId) : '元の服'))));
  })()), page === 'records' && React.createElement("details", {
    "data-profile-playtime": true,
    className: "mb-3 rounded-xl border border-indigo-500/20 bg-indigo-950/30 px-3 py-2"
  }, React.createElement("summary", {
    className: "cursor-pointer text-[11px] font-black text-indigo-200"
  }, "プレイ時間の詳しい記録"), React.createElement("div", {
    className: "mt-2 flex flex-col items-center gap-1"
  }, React.createElement("div", {
    className: "flex items-center gap-2 text-[11px] font-black text-indigo-300"
  }, React.createElement("span", null, "今日 ", React.createElement("span", {
    className: "text-white font-mono"
  }, formatPlaytime(playtimeTodayMs(playtimeView)))), React.createElement("span", {
    className: "text-slate-400"
  }, "/"), React.createElement("span", null, "遊んだ日 ", React.createElement("span", {
    className: "text-white font-mono"
  }, playtimeView.days), "日")), playtimeView.longest.day && React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold"
  }, "1番長かった日 ", formatPlaytime(playtimeView.longest.ms), "（", playtimeView.longest.day, "）"), React.createElement("div", {
    className: "text-[10px] text-slate-400 font-bold"
  }, playtimeView.since ? `${playtimeView.since} から数えています` : 'いま数え始めたところです'), (Number(playtimeAllDevicesMs) || 0) > playtimeView.totalMs && React.createElement("div", {
    "data-profile-playtime-devices": true,
    className: "text-[10px] text-sky-300 font-bold"
  }, "ほかの端末で遊んだぶんも合わせた合計です（この端末だけでは ", formatPlaytime(playtimeView.totalMs), "）"))), page === 'assistant' && onboarded && !onboardingPreview && (() => {
    const stage = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(assistantBondLevelNow, selectedAssistantId) : null;
    const next = typeof assistantBondNext === 'function' ? assistantBondNext(assistantBond.points) : null;
    const from = stage ? stage.need : 0;
    const width = next ? Math.max(0, Math.min(100, (assistantBond.points - from) / Math.max(1, next.need - from) * 100)) : 100;
    const accent = activeAssistant.accent || '#f472b6';
    return React.createElement("div", {
      className: "mb-4 rounded-2xl bg-slate-900/70 p-3",
      style: {
        border: `1px solid ${accent}66`
      }
    }, React.createElement("div", {
      className: "flex items-center gap-2"
    }, React.createElement(AssistantFace, {
      who: activeAssistant,
      size: 40,
      accent: accent,
      expression: assistantBondLevelNow >= 4 ? 'excited' : assistantBondLevelNow >= 2 ? 'happy' : 'normal'
    }), React.createElement("div", {
      className: "flex-1 min-w-0"
    }, React.createElement("div", {
      className: "text-[11px] font-black tracking-widest",
      style: {
        color: accent
      }
    }, React.createElement("span", {
      className: "inline-block"
    }, activeAssistant.name, "との"), React.createElement("span", {
      className: "inline-block"
    }, "仲良し度")), React.createElement("div", {
      className: "flex flex-wrap gap-x-2 text-[12px] font-black text-white"
    }, React.createElement("span", {
      className: "whitespace-nowrap"
    }, "Lv.", assistantBondLevelNow), stage && stage.title ? React.createElement("span", {
      className: "whitespace-nowrap"
    }, stage.title) : null)), assistantBondLevelNow >= (typeof ASSISTANT_CALL_STYLE_UNLOCK_LEVEL !== 'undefined' && ASSISTANT_CALL_STYLE_UNLOCK_LEVEL || 6) || !!talkedCallname ? React.createElement("button", {
      type: "button",
      "data-profile-call-style": true,
      onClick: onOpenCallStylePicker,
      className: "min-w-0 max-w-[45%] min-h-[44px] rounded-xl px-2 text-right active:scale-95"
    }, React.createElement("div", {
      className: "text-[10px] text-slate-400 flex items-center justify-end gap-0.5"
    }, "呼び方", React.createElement(Edit3, {
      size: 12
    })), React.createElement("div", {
      className: "text-[12px] font-black leading-tight",
      style: {
        color: accent,
        ...JA_LABEL_STYLE
      }
    }, jaWrap(assistantSpeakText('{name}', breederName, assistantBondLevelNow, assistantCallStyle, selectedAssistantId)))) : React.createElement("div", {
      className: "min-w-0 max-w-[45%] px-2 text-right"
    }, React.createElement("div", {
      className: "text-[10px] text-slate-400"
    }, "呼び方"), React.createElement("div", {
      className: "text-[12px] font-black leading-tight",
      style: {
        color: accent,
        ...JA_LABEL_STYLE
      }
    }, jaWrap(assistantSpeakText('{name}', breederName, assistantBondLevelNow, assistantCallStyle, selectedAssistantId))))), React.createElement("div", {
      className: "mt-2 h-2 rounded-full border border-white/5 bg-black/40 overflow-hidden"
    }, React.createElement("i", {
      className: "block h-full rounded-full",
      style: {
        width: `${width}%`,
        backgroundColor: accent
      }
    })), React.createElement("div", {
      className: "text-[10px] text-slate-400 font-bold mt-1 text-right"
    }, next ? `次のLv.${next.level}まで あと${next.remain}` : '1番仲良し！'), React.createElement(PlateButton, {
      thin: true,
      wide: true,
      "data-assistant-bond-reward-open": true,
      onClick: () => setBondRewardListOpen(true),
      className: "mt-2"
    }, "ごほうび一覧"), bondRewardListOpen && React.createElement(AssistantBondRewardList, {
      who: activeAssistant,
      level: assistantBondLevelNow,
      breederIcon: breederIcon,
      resolveIconUrl: resolveIconUrl,
      onClose: () => setBondRewardListOpen(false)
    }), (() => {
      const nextFrame = typeof nextProfileFrameForAssistant === 'function' ? nextProfileFrameForAssistant(selectedAssistantId, assistantBondLevelNow, ownedProfileFrames) : null;
      if (!nextFrame) return null;
      const unlock = profileFrameUnlock(nextFrame);
      return React.createElement(TapCard, {
        "data-assistant-next-frame": nextFrame.id,
        onClick: onOpenFramePicker,
        className: "mt-2 w-full min-h-[56px] rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2 text-left"
      }, React.createElement("span", {
        className: "flex items-center gap-3"
      }, React.createElement(ProfileAvatar, {
        src: resolveIconUrl(breederIcon),
        id: breederIcon,
        frameId: nextFrame.id,
        alt: nextFrame.name,
        fit: true,
        small: true,
        className: "w-11 h-11 shrink-0",
        fallback: null
      }), React.createElement("span", {
        className: "flex-1 min-w-0"
      }, React.createElement("span", {
        className: "block text-[11px] font-black text-slate-400 leading-tight"
      }, "Lv.", unlock.bondLevel, "でもらえる飾り枠"), React.createElement("span", {
        className: "block text-[13px] font-black text-white leading-tight truncate"
      }, nextFrame.name))));
    })(), assistantChoices.length > 1 && React.createElement("div", {
      className: "mt-2.5 pt-2.5 border-t border-white/10"
    }, React.createElement("div", {
      className: "mb-1.5"
    }, React.createElement(ScreenSectionLabel, null, "いっしょに遊ぶ助手")), React.createElement("div", {
      className: "grid grid-cols-2 gap-1.5"
    }, assistantChoices.map(who => {
      const active = who.id === selectedAssistantId;
      const lv = assistantBondLevelOf(normalizeAssistantBond(assistantBonds[who.id]).points);
      const t = typeof assistantBondStageByLevel === 'function' ? assistantBondStageByLevel(lv, who.id) : null;
      return React.createElement("button", {
        key: who.id,
        type: "button",
        onClick: () => {
          if (!active) onOpenAssistantPicker();
        },
        "aria-pressed": active,
        className: `min-h-[52px] rounded-xl px-2 py-1.5 flex items-center gap-1.5 text-left active:scale-95 ${active ? '' : 'opacity-60'}`,
        style: {
          border: active ? '2px solid #fde047' : '1px solid rgba(255,255,255,.1)',
          backgroundColor: active ? `${who.accent}22` : 'rgba(15,23,42,.6)'
        }
      }, React.createElement(AssistantFace, {
        who: who,
        size: 30,
        accent: who.accent,
        expression: active ? 'happy' : 'normal'
      }), React.createElement("span", {
        className: "min-w-0 flex-1"
      }, React.createElement("b", {
        className: "block text-[12px] font-black leading-tight text-white break-words [text-wrap:balance]"
      }, who.name), React.createElement("small", {
        className: "flex flex-wrap gap-x-1 text-[10px] leading-snug text-slate-400"
      }, React.createElement("span", {
        className: "whitespace-nowrap"
      }, "Lv.", lv), t && t.title ? React.createElement("span", {
        className: "whitespace-nowrap"
      }, t.title) : null)));
    })), React.createElement("div", {
      className: "mt-1 text-[11px] font-bold text-slate-400"
    }, "仲良し度は助手ごとに貯まります"), typeof AssistantPeerMap === 'function' && assistantPeerEnabled() && React.createElement("div", {
      className: "mt-3"
    }, typeof assistantLifeEnabled === 'function' && assistantLifeEnabled() && React.createElement(PlateButton, {
      thin: true,
      wide: true,
      "data-assistant-life-open-profile": true,
      onClick: assistantLifeOpenScreen,
      className: "mb-2"
    }, "助手ライフを開く ▶"), React.createElement(AssistantPeerMap, {
      metIds: assistantChoices.map(w => w.id),
      onReplay: onReplayPeerTalk,
      peerItems: peerItems,
      onUseItem: onUsePeerItem
    }))));
  })(), page === 'records' && (() => {
    const difficultyIds = Object.keys(DIFFICULTY_SETTINGS);
    const modes = [...PUBLIC_BATTLE_MODES, EXTREME_MODE, SPECIES_CHALLENGE_MODE, ...[TACTICS_MODE, TACTICS_SPECIES_MODE, TACTICS_PRO_MODE].filter(mode => battleModePlayable(mode.id))];
    const selected = modes.find(mode => mode.id === profileBattleMode) || null;
    const progressOf = mode => typeof speciesChallengeProgressOf === 'function' ? speciesChallengeProgressOf(mode) : speciesChallengeProgress;
    const speciesSummaryOf = mode => speciesChallengeProfileSummary(progressOf(mode));
    const speciesSummary = speciesSummaryOf(BATTLE_MODE_SPECIES_CHALLENGE);
    const speciesDifficultyLabel = id => DIFFICULTY_SETTINGS[id]?.label || ALL_EXTREME_DIFFICULTIES.find(setting => setting.id === id)?.label || id;
    const tacticsHsOf = modeId => typeof tacticsRecordsOf === 'function' ? tacticsRecordsOf(modeId).hs : {};
    const scoreMapFor = mode => isTacticsMode(mode.id) ? tacticsHsOf(mode.id) : isProMode(mode.id) ? proHighScores : highScores;
    const representativeFor = mode => {
      if (isSpeciesChallengeMode(mode.id)) {
        const summary = speciesSummaryOf(mode.id);
        return summary.bestScore > 0 ? `最高スコア: ${summary.bestScore.toLocaleString()} pt` : '最高スコア: 記録なし';
      }
      if (isQuickMode(mode.id)) {
        const wave = highestModeWave(quickHighestWaves, difficultyIds);
        return wave > 0 ? `最高到達 WAVE ${wave}` : '未記録';
      }
      const scores = mode.id === EXTREME_MODE.id ? extremeBestScores : scoreMapFor(mode);
      const ids = mode.id === EXTREME_MODE.id ? PUBLIC_EXTREME_DIFFICULTIES.map(item => item.id) : isTacticsMode(mode.id) ? TACTICS_DIFFICULTY_IDS : difficultyIds;
      const best = highestModeScore(scores, ids);
      return best > 0 ? `最高スコア ${best.toLocaleString()} pt` : '未記録';
    };
    return React.createElement(React.Fragment, null, React.createElement("section", {
      className: "mb-4",
      "data-profile-battle-records": true
    }, React.createElement(ScreenSectionLabel, null, "バトル記録"), !selected ? React.createElement("div", {
      className: "flex flex-col gap-1.5"
    }, modes.map(mode => {
      const species = isSpeciesChallengeMode(mode.id);
      return React.createElement(TapCard, {
        key: mode.id,
        "data-profile-mode": mode.id,
        onClick: () => species ? onOpenSpeciesRecords(mode.id) : onSelectBattleMode(mode.id),
        className: "w-full min-h-[52px] rounded-2xl border border-white/10 bg-slate-900 px-3 py-2 text-left"
      }, React.createElement("span", {
        className: "flex items-center gap-2"
      }, React.createElement("i", {
        "aria-hidden": "true",
        className: "block w-1 self-stretch shrink-0 rounded-full",
        style: {
          backgroundColor: mode.color
        }
      }), React.createElement("span", {
        className: "min-w-0 flex-1"
      }, React.createElement("b", {
        className: "block whitespace-nowrap text-[13px] font-black text-white"
      }, mode.label), React.createElement("small", {
        className: "block text-[11px] font-black",
        style: {
          color: mode.color
        }
      }, representativeFor(mode)), species && React.createElement(React.Fragment, null, React.createElement("small", {
        className: "block truncate text-[11px] font-black text-slate-300"
      }, "最高記録: ", speciesSummary.bestScore > 0 ? `${speciesChallengeSpeciesName(speciesSummary.bestSpeciesId)} / ${speciesDifficultyLabel(speciesSummary.bestDifficultyId)}` : '記録なし'), React.createElement("small", {
        className: "block text-[11px] font-black text-slate-300"
      }, "クリア: ", speciesSummary.clearedCount, " / ", speciesSummary.totalCount)))));
    })) : React.createElement("div", {
      className: SCREEN_PANEL_CLASS,
      style: {
        borderColor: `${selected.color}66`
      }
    }, React.createElement("button", {
      type: "button",
      onClick: () => onSelectBattleMode(null),
      className: `${SCREEN_PANEL_FLAT_CLASS} mb-3 flex min-h-[44px] w-full items-center gap-2 text-left active:scale-[.98]`
    }, React.createElement(ArrowLeft, {
      size: 16,
      className: "shrink-0 text-slate-400"
    }), React.createElement("span", {
      className: "text-lg",
      "aria-hidden": "true"
    }, selected.emoji), React.createElement("span", {
      className: "font-black text-[13px]"
    }, selected.label, "の記録")), React.createElement("div", {
      className: "flex flex-col gap-2"
    }, selected.id === EXTREME_MODE.id ? (() => {
      const row = setting => {
        const score = extremeBestScores[setting.id] || 0;
        const clears = extremeClearCounts[setting.id] || 0;
        const played = score > 0 || clears > 0;
        return React.createElement("div", {
          key: setting.id,
          className: "rounded-xl border border-white/10 bg-black/30 p-3"
        }, React.createElement("b", {
          className: "block text-[13px] text-fuchsia-200"
        }, setting.label), played ? React.createElement("div", {
          className: "mt-2 grid grid-cols-2 gap-2 text-center"
        }, React.createElement("div", null, React.createElement("small", {
          className: "block text-[10px] text-slate-400"
        }, "最高スコア"), React.createElement("strong", {
          className: "text-[12px] text-amber-300"
        }, score.toLocaleString(), " pt")), React.createElement("div", null, React.createElement("small", {
          className: "block text-[10px] text-slate-400"
        }, "クリア回数"), React.createElement("strong", {
          className: "text-[12px] text-emerald-300"
        }, clears, "回"))) : React.createElement("div", {
          className: "mt-2 text-center text-[11px] font-black text-slate-400"
        }, "未記録"));
      };
      return React.createElement(React.Fragment, null, PUBLIC_EXTREME_TAB_DIFFICULTIES.map(row), PUBLIC_UNDERWORLD_DIFFICULTIES.length > 0 && React.createElement("p", {
        "data-profile-underworld": true,
        className: "mt-1 text-[11px] font-black text-cyan-200"
      }, "🛡 冥界チャレンジ"), PUBLIC_UNDERWORLD_DIFFICULTIES.map(row));
    })() : (isTacticsMode(selected.id) ? TACTICS_DIFFICULTY_IDS.map(id => [id, DIFFICULTY_SETTINGS[id] || EXTREME_DIFFICULTIES.find(setting => setting.id === id) || EXTREME_SETTING]) : Object.entries(DIFFICULTY_SETTINGS)).map(([key, setting]) => {
      const record = modeRecordFor(selected.id, key);
      const quick = isQuickMode(selected.id);
      const challenge = selected.id === BATTLE_MODE_CHALLENGE;
      const attempts = challenge ? attemptCounts[key] || 0 : 0;
      const played = record.score > 0 || record.wave > 0 || record.clears > 0 || attempts > 0;
      return React.createElement("div", {
        key: key,
        className: "rounded-xl border border-white/10 bg-black/30 p-3"
      }, React.createElement("div", {
        className: "px-2 py-1 rounded-xl text-[11px] font-black text-center",
        style: difficultyStyle(setting, true)
      }, setting.label), played ? React.createElement("div", {
        className: `mt-2 grid gap-2 text-center ${quick ? 'grid-cols-2' : challenge ? 'grid-cols-2' : 'grid-cols-3'}`
      }, challenge && React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "挑戦回数"), React.createElement("strong", {
        className: "text-[12px] text-white"
      }, attempts, "回")), !quick && React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "最高スコア"), React.createElement("strong", {
        className: "text-[12px] text-amber-300"
      }, record.score.toLocaleString(), " pt")), React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "最高到達WAVE"), React.createElement("strong", {
        className: "text-[12px] text-indigo-200"
      }, "WAVE ", record.wave)), React.createElement("div", null, React.createElement("small", {
        className: "block text-[10px] text-slate-400"
      }, "クリア回数"), React.createElement("strong", {
        className: "text-[12px] text-emerald-300"
      }, record.clears, "回"))) : React.createElement("div", {
        className: "mt-2 text-center text-[11px] font-black text-slate-400"
      }, "未記録"));
    })))));
  })(), page === 'records' && onboarded && !onboardingPreview && rhythmAchRows.some(r => r.clear > 0) && React.createElement(RhythmAchievementPanel, {
    rows: rhythmAchRows,
    who: "self"
  }), page === 'records' && onboarded && !onboardingPreview && React.createElement(CardBattleStatsSelf, null), page === 'records' && onboarded && !onboardingPreview && typeof CardTourHistoryButton === 'function' && typeof onCardShareGo === 'function' && React.createElement(CardTourHistoryButton, {
    onOpen: (tourId, tab) => onCardShareGo({
      kind: 'tour',
      tourId,
      tab
    })
  }), page === 'records' && onboarded && !onboardingPreview && Number(rhythmHistoryCount) > 0 && React.createElement(TapCard, {
    "data-profile-rhythm-history": true,
    onClick: onOpenRhythmHistory,
    className: "mb-4 w-full min-h-[64px] rounded-2xl border border-white/10 bg-slate-900 px-3 py-2 text-left"
  }, React.createElement("span", {
    className: "flex items-center gap-2"
  }, React.createElement("span", {
    className: "min-w-0 flex-1"
  }, React.createElement("b", {
    className: "block text-[13px] font-black text-white"
  }, "モンヒロビート これまでの記録"), React.createElement("small", {
    className: "block text-[11px] font-bold text-slate-400",
    style: JA_LABEL_STYLE
  }, jaWrap('終わった週間ランキングとイベントの順位'))), React.createElement("b", {
    className: "shrink-0 text-[16px] font-black tabular-nums text-amber-200"
  }, rhythmHistoryCount, React.createElement("small", {
    className: "ml-0.5 text-[11px] text-slate-400"
  }, "件")))), page === 'records' && onboarded && !onboardingPreview && typeof RhythmAssistSessionProfileBadges === 'function' && React.createElement(RhythmAssistSessionProfileBadges, null)));
}
const DEX_IDLE_MOTION_KEY = 'mh_dex_idle_motion_v1';
function DexListIcon({
  children
}) {
  const ref = React.useRef(null);
  const [show, setShow] = React.useState(typeof IntersectionObserver !== 'function');
  React.useEffect(() => {
    if (show) return;
    const el = ref.current;
    const root = el && el.closest('[data-dex-list]');
    if (!root) {
      setShow(true);
      return;
    }
    const io = new IntersectionObserver(entries => {
      if (entries.some(e => e.isIntersecting)) {
        io.disconnect();
        setShow(true);
      }
    }, {
      root,
      rootMargin: '264px 0px'
    });
    io.observe(el);
    return () => io.disconnect();
  }, [show]);
  return show ? children() : React.createElement("span", {
    ref: ref,
    "aria-hidden": "true",
    "data-dex-pending": "",
    className: "w-14 h-14 rounded-full overflow-hidden border border-amber-400/30 shrink-0 bg-black/40"
  });
}
const useDexIdleMotion = () => {
  const [motion, setMotion] = useState(true);
  useEffect(() => {
    let alive = true;
    storeGet(DEX_IDLE_MOTION_KEY, true).then(v => {
      if (alive) setMotion(v !== false);
    });
    return () => {
      alive = false;
    };
  }, []);
  const toggle = () => setMotion(prev => {
    const next = !prev;
    storeSet(DEX_IDLE_MOTION_KEY, next);
    return next;
  });
  return [motion, toggle];
};
const dexMasuListOf = (masuMons, monId) => {
  if (!Array.isArray(masuMons) || !monId) return [];
  const list = masuMons.filter(masu => masu && masu.baseId === monId);
  const colored = masu => {
    const c = getMasuColors(masu);
    return Array.isArray(c) && c.some(x => typeof x === 'string' && x);
  };
  return [...list.filter(colored), ...list.filter(masu => !colored(masu))];
};
const dexHasColors = colors => Array.isArray(colors) && colors.some(c => typeof c === 'string' && c);
const dexSelectedColors = (masuMons, monId, colorKey) => {
  if (!colorKey || typeof colorKey !== 'object') return null;
  if (Array.isArray(colorKey.colors) || Array.isArray(colorKey.colorsBefore)) {
    const after = Array.isArray(colorKey.colors) ? colorKey.colors : [];
    const before = Array.isArray(colorKey.colorsBefore) ? colorKey.colorsBefore : [];
    if (!dexHasColors(after) && !dexHasColors(before)) return null;
    return typeof withMonsterBeforeColors === 'function' && before.length ? withMonsterBeforeColors(after, before) : after;
  }
  if (colorKey.masuId == null) return null;
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  const colors = masu ? getMasuColors(masu) : null;
  return dexHasColors(colors) ? colors : null;
};
const dexColorLabel = (masuMons, monId, colorKey) => {
  if (!dexSelectedColors(masuMons, monId, colorKey)) return '元の色';
  if (Array.isArray(colorKey.colors)) return '染めてみた色';
  const masu = dexMasuListOf(masuMons, monId).find(m => String(m.id) === String(colorKey.masuId));
  return masu?.name || 'マスモン';
};
const DexColorSwatches = ({
  colors
}) => dexHasColors(colors) ? React.createElement("span", {
  className: "flex -space-x-1 shrink-0",
  "aria-hidden": "true"
}, colors.filter(Boolean).slice(0, 7).map((c, i) => React.createElement("span", {
  key: i,
  className: "w-3.5 h-3.5 rounded-full border border-black/40",
  style: {
    background: getColorSwatchHex(c)
  }
}))) : React.createElement("span", {
  className: "w-3.5 h-3.5 rounded-full border border-white/40 bg-gradient-to-br from-white/70 to-slate-500 shrink-0",
  "aria-hidden": "true"
});
const DexSideLabel = ({
  text
}) => {
  const i = String(text).indexOf(' ');
  const icon = i > 0 ? text.slice(0, i) : '';
  const label = i > 0 ? text.slice(i + 1) : text;
  return React.createElement(React.Fragment, null, icon && React.createElement("span", {
    className: "text-[12px] leading-none",
    "aria-hidden": "true"
  }, icon), React.createElement("span", {
    className: "text-[10px] leading-tight whitespace-nowrap"
  }, label));
};
const DexColorPickButton = ({
  masuMons,
  mon,
  value,
  onOpen
}) => React.createElement("button", {
  type: "button",
  "data-dex-color-open": true,
  "aria-label": `色の見本: ${dexColorLabel(masuMons, mon.id, value)}(押すとマスモンを選べます)`,
  onClick: () => {
    Audio_.se.tap();
    onOpen();
  },
  className: `w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black active:scale-95 ${dexSelectedColors(masuMons, mon.id, value) ? 'border-amber-300 bg-amber-700 text-white' : 'border-white/15 bg-slate-900 text-amber-100/90'}`
}, React.createElement("span", {
  className: "flex items-center gap-1 text-[10px] text-amber-200/90"
}, React.createElement(DexColorSwatches, {
  colors: dexSelectedColors(masuMons, mon.id, value)
}), "色 ▾"), React.createElement("span", {
  className: "block w-full truncate text-[10px] leading-tight"
}, dexColorLabel(masuMons, mon.id, value)));
const DexMasuColorSheet = ({
  masuMons,
  mon,
  value,
  onSelect,
  onClose
}) => {
  const list = dexMasuListOf(masuMons, mon.id);
  const current = dexSelectedColors(masuMons, mon.id, value) ? value : null;
  const row = (key, on, disabled, icon, title, sub, onClick) => React.createElement("button", {
    key: key,
    type: "button",
    "data-dex-color-choice": key,
    "aria-pressed": on,
    disabled: disabled,
    onClick: onClick,
    className: `w-full min-h-[56px] px-3 py-2 rounded-2xl border flex items-center gap-3 text-left active:scale-[.98] ${on ? 'border-amber-300 bg-amber-700/70' : 'border-white/10 bg-slate-900'} ${disabled ? 'opacity-45' : ''}`
  }, React.createElement("span", {
    className: "w-11 h-11 rounded-full overflow-hidden border border-white/20 bg-black/40 shrink-0 flex items-center justify-center"
  }, icon), React.createElement("span", {
    className: "flex-1 min-w-0"
  }, React.createElement("span", {
    className: "block text-[13px] font-black text-white truncate"
  }, title), React.createElement("span", {
    className: "mt-0.5 flex items-center gap-1.5 text-[10px] font-bold text-slate-300 min-w-0"
  }, sub)), on && React.createElement("span", {
    className: "shrink-0 text-amber-200 text-[11px] font-black"
  }, "表示中"));
  const faceSrc = typeof isMonsterBeforeArt === 'function' && isMonsterBeforeArt(mon.id, mon.iconUrl) ? mon.imgUrl || mon.iconUrl : mon.iconUrl || mon.imgUrl;
  const face = (colors, alt) => React.createElement(DyedMonsterImage, {
    baseId: mon.id,
    src: faceSrc,
    alt: alt,
    masuColors: dexHasColors(colors) ? colors : [],
    draggable: false,
    className: "w-full h-full object-cover"
  });
  const pick = key => {
    Audio_.se.tap();
    onSelect(key);
    onClose();
  };
  return React.createElement("div", {
    "data-dex-color-sheet": true,
    className: "fixed inset-0 flex items-end justify-center",
    style: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      zIndex: 31400
    },
    role: "dialog",
    "aria-modal": "true",
    "aria-label": "色の見本にするマスモンを選ぶ",
    onClick: onClose
  }, React.createElement("div", {
    className: "w-full max-w-md max-h-[75dvh] flex flex-col rounded-t-3xl border-2 border-b-0 border-amber-500/70 bg-slate-950 p-4 gap-3",
    style: {
      paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
    },
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "flex items-center justify-between shrink-0"
  }, React.createElement("h3", {
    className: "text-sm font-black text-amber-100"
  }, "色の見本にするマスモン")), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll space-y-1.5"
  }, row('base', !current, false, face(null, mon.name), '元の色', React.createElement("span", null, "もとのイラストの色"), () => pick(null)), Array.isArray(value?.colors) && dexHasColors(value.colors) && row('try', true, false, face(value.colors, '染めてみた色'), '染めてみた色', React.createElement(React.Fragment, null, React.createElement(DexColorSwatches, {
    colors: value.colors
  }), React.createElement("span", null, "「染めてみる」で決めた色")), () => pick(value)), list.map(masu => {
    const colors = getMasuColors(masu);
    const has = dexHasColors(colors);
    const on = !!current && current.masuId != null && String(current.masuId) === String(masu.id);
    return row(`masu-${masu.id}`, on, !has, face(colors, masu.name || mon.name), masu.name || mon.name, has ? React.createElement(React.Fragment, null, React.createElement(DexColorSwatches, {
      colors: colors
    }), React.createElement("span", {
      className: "truncate"
    }, "このマスモンの色")) : React.createElement("span", null, "まだ色を付けていません"), () => pick({
      masuId: masu.id
    }));
  }), list.length === 0 && React.createElement("p", {
    className: "text-center text-[11px] font-bold text-slate-400 py-3"
  }, "この種のマスモンはまだいません。「染めてみる」で好きな色を試せます。")), React.createElement("button", {
    type: "button",
    onClick: onClose,
    className: "shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
  }, "閉じる")));
};
const DexTryDyeSheet = ({
  mon,
  draft,
  onChange,
  onCustom,
  onApply,
  onReset,
  onClose,
  src = null,
  before = false
}) => React.createElement("div", {
  "data-dex-try-dye": true,
  className: "fixed inset-0 flex items-center justify-center p-4",
  style: {
    position: 'fixed',
    inset: 0,
    backgroundColor: 'rgba(0,0,0,0.9)',
    zIndex: 31500,
    paddingTop: 'calc(1rem + env(safe-area-inset-top))',
    paddingBottom: 'calc(1rem + env(safe-area-inset-bottom))'
  },
  role: "dialog",
  "aria-modal": "true",
  "aria-label": `${mon.name}を染めてみる`
}, React.createElement("div", {
  className: "bg-slate-900 border-2 border-fuchsia-500 rounded-3xl p-4 w-full max-w-sm [@media(orientation:landscape)_and_(max-height:500px)]:max-w-3xl [@media(orientation:landscape)_and_(max-height:500px)]:p-3 flex flex-col gap-2.5 shadow-2xl max-h-full overflow-hidden"
}, React.createElement("div", {
  className: "flex items-center justify-between shrink-0"
}, React.createElement("h3", {
  className: "text-sm font-black text-white"
}, "🎨 ", mon.name, "を染めてみる")), React.createElement("div", {
  "data-dex-try-dye-body": true,
  className: "flex-1 min-h-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:gap-3"
}, React.createElement("div", {
  className: "shrink-0 flex flex-col gap-2.5 [@media(orientation:landscape)_and_(max-height:500px)]:w-[40%] [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0"
}, React.createElement("div", {
  className: "h-36 shrink-0 flex items-center justify-center rounded-2xl bg-black/30 border border-white/5 [@media(orientation:landscape)_and_(max-height:500px)]:h-auto [@media(orientation:landscape)_and_(max-height:500px)]:flex-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-h-0"
}, React.createElement(DyedMonsterImage, {
  baseId: mon.id,
  src: src || mon.imgUrl || mon.iconUrl,
  alt: mon.name,
  masuColors: before && typeof withMonsterBeforeColors === 'function' ? withMonsterBeforeColors([], draft) : draft,
  draggable: false,
  className: "h-full aspect-square max-w-full object-contain"
})), React.createElement("div", {
  className: "text-[10px] text-fuchsia-200 font-bold text-center shrink-0"
}, "見るだけの機能です。マスモンの色は変わらず、アイテムも使いません。"), dyeRegionCount(mon.id) === 1 && React.createElement("div", {
  className: "text-[9px] text-slate-400 font-bold text-center shrink-0"
}, "このモンスターは全身をまとめて染めます")), React.createElement("div", {
  className: "flex-1 min-h-0 min-w-0 flex flex-col gap-2.5"
}, React.createElement("div", {
  className: "flex-1 min-h-0 overflow-y-auto mh-scroll"
}, React.createElement(DyeRegionColorControls, {
  baseId: mon.id,
  colors: draft,
  onChange: onChange,
  onCustom: onCustom,
  count: src && typeof dyeRegionCountForArt === 'function' ? dyeRegionCountForArt(mon.id, src) : null
})), React.createElement("div", {
  className: "flex gap-2 shrink-0"
}, React.createElement("button", {
  type: "button",
  onClick: onReset,
  className: "flex-1 min-h-[44px] bg-slate-800 text-slate-300 rounded-xl font-black text-xs"
}, "元の色に戻す"), React.createElement("button", {
  type: "button",
  "data-dex-try-apply": true,
  onClick: onApply,
  className: "flex-1 min-h-[44px] rounded-xl font-black text-xs bg-fuchsia-600 text-white active:scale-95"
}, "この色で見る")))), React.createElement("button", {
  type: "button",
  onClick: onClose,
  className: "shrink-0 min-h-[48px] w-full rounded-xl bg-slate-800 text-[13px] font-black text-slate-200 active:scale-[.98]"
}, "閉じる")));
const DEX_SKILL_STAGE_CSS = `
[data-dex-skill-stage]{padding:8px;gap:6px;min-width:0}
[data-dex-skill-stage] .mh-screen-head{margin:0;padding-bottom:4px}
[data-dex-skill-stage] [data-attack-preview-stage]{flex:1 1 0;min-width:0;min-height:0;position:relative;isolation:isolate;overflow:hidden;border:1px solid #7c6950;border-radius:16px;background:#101a28}
[data-dex-skill-stage] [data-dex-detached-flower]{--dex-body-x:var(--dex-flower-x);--dex-body-y:var(--dex-flower-y);--dex-hit-x:var(--dex-flower-hit-x);--dex-hit-y:var(--dex-flower-hit-y);--dex-sheet-unit:var(--dex-flower-unit)}
[data-dex-skill-stage] [data-attack-preview-art]{position:absolute;left:var(--dex-body-x,50%);top:var(--dex-body-y,var(--dex-base-y,66%));width:var(--dex-body,176px);height:var(--dex-body,176px);transform:translate(-50%,-50%) scale(var(--dex-motion-fit,1));transform-origin:center}
[data-dex-skill-stage] [data-dex-skill-target]{position:absolute;pointer-events:none;left:var(--dex-hit-x,50%);top:var(--dex-hit-y,var(--dex-base-hit,48%));width:var(--dex-sheet-unit,120px);height:0;transform:translateX(-50%)}
[data-dex-skill-stage] .spm__gather{left:var(--dex-body-x,50%);top:var(--dex-body-y,var(--dex-base-y));scale:var(--dex-charge-fit,1)}
[data-dex-skill-stage] .spm__finish,[data-dex-skill-stage] .spm__shock{left:var(--dex-hit-x,50%);top:var(--dex-hit-y,var(--dex-base-hit));scale:var(--dex-impact-fit,1)}
[data-dex-skill-stage] .spm__finish:has(.fin-col,.fin-bolt,.fin-spike,.fin-fall){scale:var(--dex-column-fit,1)}
[data-dex-skill-stage] .spm__flash{--spm-tx:var(--dex-hit-x,50%);--spm-ty:var(--dex-hit-y,var(--dex-base-hit))}
[data-dex-skill-stage] .spm__shade{--spm-fx:var(--dex-body-x,50%);--spm-fy:var(--dex-body-y,var(--dex-base-y))}
[data-dex-skill-stage] .spm__band{top:6%;gap:6px;padding-inline:calc(10% + 8px)}
[data-dex-skill-stage] .spm__text{flex:1}
[data-dex-skill-stage] .spm__name{white-space:normal;overflow-wrap:anywhere;line-height:1.08}
[data-dex-skill-stage] .dex-skill-shelf{display:grid;gap:6px;flex:none;min-width:0}
[data-dex-skill-stage] .dex-skill-row{display:flex;align-items:stretch;gap:6px;min-width:0}
[data-dex-skill-stage] .dex-skill-strip{display:flex;flex:1;min-width:0;gap:6px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;overscroll-behavior:contain;scroll-snap-type:x proximity;align-items:stretch}
/* 縦の画面: 技の名前を1行にして段の高さに収め、縦には動かさない(2026-12-20 社長「縦にスライドしちゃう」) */
[data-dex-skill-stage] .dex-skill-strip .dex-skill-button{white-space:nowrap}
[data-dex-skill-stage] .dex-skill-button{min-width:44px;min-height:44px;flex:none;border:1px solid #494b52;border-radius:8px;padding:3px 9px;background:#242d39;color:#f1f2f4;font-size:13px;font-weight:800;line-height:1.18;scroll-snap-align:start}
[data-dex-skill-stage] .dex-skill-button small{display:block;font-size:11px;font-weight:700;line-height:1.3;color:#c7ced7}
[data-dex-skill-stage] .dex-skill-basic{width:72px;background:#39475b;border-color:#708296;box-shadow:inset 0 -2px #202937}
[data-dex-skill-stage] .dex-skill-row[data-kind=unique] .dex-skill-basic{background:#5c4934;border-color:#8c7454;box-shadow:inset 0 -2px #3d3025}
[data-dex-skill-stage] .dex-skill-button[aria-current=true]{border-color:#f3cf85;outline:1px solid #f3cf85;outline-offset:-2px;color:#ffe6a9}
[data-dex-skill-stage] .dex-skill-button:focus-visible{outline:2px solid white;outline-offset:-3px}
[data-dex-skill-stage] .dex-skill-button:active:not(:disabled){transform:translateY(1px)}
@media(orientation:landscape) and (min-width:540px){
  [data-dex-skill-stage]{display:grid;grid-template-columns:minmax(0,1fr) minmax(156px,31%);grid-template-rows:auto minmax(0,1fr);gap:8px}
  [data-dex-skill-stage] .mh-screen-head{grid-column:2;grid-row:1;flex-wrap:wrap;align-items:center}
  [data-dex-skill-stage] .mh-screen-head>div{flex-basis:100%}
  [data-dex-skill-stage] .mh-screen-head h2{font-size:16px}
  [data-dex-skill-stage] [data-attack-preview-stage]{grid-column:1;grid-row:1/3;height:100%}
  [data-dex-skill-stage] .dex-skill-shelf{grid-column:2;grid-row:2;display:flex;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:2px}
  [data-dex-skill-stage] .dex-skill-row{display:block}
  [data-dex-skill-stage] .dex-skill-basic{width:100%;text-align:left}
  [data-dex-skill-stage] .dex-skill-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,84px),1fr));overflow:visible;margin-top:4px;gap:4px}
  [data-dex-skill-stage] .dex-skill-strip{overflow:visible;touch-action:auto}
  [data-dex-skill-stage] .dex-skill-strip .dex-skill-button{min-width:0;padding:3px 4px;overflow-wrap:anywhere;white-space:normal}
}
`;
function useDexSkillStageFit(caster) {
  const ref = React.useRef(null);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth,
        h = el.clientHeight;
      if (!w || !h) return;
      const blade = caster === 'KenshiMocchi' || caster === 'Eiki',
        thunder = caster === 'Pandora',
        rain = caster === 'Ark' || caster === 'Iblis' || caster === 'Floriel';
      const body = Math.min(w * (blade ? .59 : .69), h * .54, 330);
      let motion = Math.min(w / 365, h / 410, 1.36);
      if (blade) motion = Math.min(motion, w / 1000, (w / 2 - 10 - .468 * body) / 94);
      if (rain) motion = Math.min(motion, (h - body - 24) / 270);
      if (thunder) motion = Math.min(motion, (h - 60) / 655, w / 480);
      const flower = caster === 'Floriel',
        across = flower && w > h * 1.18;
      const attackerX = across ? w * .29 : w * .5,
        hitX = across ? w * .72 : w * .5;
      const sheet = Math.min(170, (2 * Math.min(hitX, w - hitX) - 16) / 1.9, (h - 16) / 2.4, flower && !across ? h * .24 : 170);
      const hit = Math.max(8 + sheet * 1.15, Math.min(h * (flower && !across ? .25 : .48), h - 8 - sheet * 1.2));
      const center = flower ? h - 10 - body / 2 : Math.min(h - 8 - body / 2, Math.max(hit + 120 * motion, rain ? body / 2 + 270 * motion + 12 : 0));
      const defaultHit = h * .48,
        defaultCenter = thunder ? Math.min(h * .73, h - 8 - body / 2) : Math.min(h - 8 - body / 2, Math.max(defaultHit + 120 * motion, rain ? body / 2 + 270 * motion + 12 : 0));
      const v = {
        '--dex-flower-x': attackerX + 'px',
        '--dex-flower-hit-x': hitX + 'px',
        '--dex-flower-y': center + 'px',
        '--dex-flower-hit-y': hit + 'px',
        '--dex-flower-unit': sheet + 'px',
        '--dex-body': body / motion + 'px',
        '--dex-base-y': defaultCenter + 'px',
        '--dex-base-hit': defaultHit + 'px',
        '--dex-motion-fit': motion,
        '--dex-impact-fit': Math.min(1, (w - 16) / 720, hit / 205, (h - hit - 8) / 205),
        '--dex-column-fit': Math.min(1, (w - 16) / 470, (hit - 8) / 500),
        '--dex-charge-fit': Math.min(1, (w - 16) / 336, (h - center - 8) / 168)
      };
      Object.entries(v).forEach(([key, val]) => el.style.setProperty(key, String(val)));
    };
    fit();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(fit);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [caster]);
  return ref;
}
function MonsterAttackPreviewScreen({
  dexMonsterId,
  dexAttackPreview,
  unlockedMonsterIds,
  masuMons,
  dexColorKey,
  getAtkSkillLevels,
  getUniqueSkillLevels,
  onMissing,
  onBackToDetail,
  onStopPreview,
  onPlayPreview
}) {
  const [idleMotion] = useDexIdleMotion();
  const stageRef = useDexSkillStageFit(dexMonsterId);
  const monsters = dexMonsterList();
  const mon = monsters.find(m => m.id === dexMonsterId) || null;
  if (!mon || !unlockedMonsterIds.includes(mon.id)) {
    onMissing();
    return null;
  }
  const atkMotion = mon.atkMotion || 'default';
  const playing = dexAttackPreview?.monsterId === mon.id ? dexAttackPreview : null;
  const previewAnim = playing ? playing.anim : null;
  const playingKind = playing ? playing.kind : null;
  const backToDetail = () => {
    onStopPreview();
    onBackToDetail();
  };
  const playAttackPreview = async (kind, skillName = null) => {
    if (playingKind) return;
    await onPlayPreview(mon, kind, atkMotion, skillName);
  };
  const skillMotionLists = skillMotionListsOf(mon);
  const detachedFlower = mon.id === 'Floriel' && !!playing?.skillName && typeof battleFxRenewOn === 'function' && battleFxRenewOn() && (typeof battleFxRenewFlorielKeyOf === 'function' && !!battleFxRenewFlorielKeyOf(mon.id, playing.skillName, playingKind === 'unique') || playingKind === 'unique' && typeof battleFxRenewIsFlorielU6 === 'function' && battleFxRenewIsFlorielU6(mon.id, playing.skillName));
  const play = (kind, name = null) => {
    Audio_.se.tap();
    playAttackPreview(kind, name);
  };
  const previewHasForms = typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(mon.id) && !!mon.imgUrl;
  const previewFormSrc = previewHasForms && typeof monsterBattleFormSrc === 'function' ? monsterBattleFormSrc(mon.id, mon.imgUrl, !!previewAnim) : null;
  return React.createElement("div", {
    "data-mh-screen": true,
    "data-dex-skill-stage": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement("style", null, DEX_SKILL_STAGE_CSS), React.createElement(ScreenHead, {
    title: mon.name,
    accent: "text-amber-100",
    note: "攻撃アクション",
    onBack: backToDetail,
    backLabel: "図鑑の詳細へ戻る",
    compact: true,
    wrapTitle: true
  }), React.createElement("div", {
    ref: stageRef,
    "data-attack-preview-stage": true,
    "data-dex-detached-flower": detachedFlower ? '' : undefined
  }, React.createElement("div", {
    "data-attack-preview-art": true
  }, React.createElement(BattleAttackMotionPreview, {
    image: mon.imgUrl ? withMonsterIdleArt(mon.id, dexMonsterArtImage(mon, mon.name, false, dexSelectedColors(masuMons, mon.id, dexColorKey), previewFormSrc, previewHasForms), {
      enabled: idleMotion && monsterIdleAllowedDuring(previewAnim),
      fill: true,
      own: true
    }) : React.createElement(DexMonsterArt, {
      mon: mon,
      alt: mon.name
    }),
    anim: previewAnim,
    baseId: mon.id
  })), React.createElement("span", {
    "data-dex-skill-target": true,
    "aria-hidden": "true"
  }), typeof BattleFxRenewPreloader === 'function' && React.createElement(BattleFxRenewPreloader, {
    ids: [mon.id]
  }), previewAnim && typeof BattleFxRenewLayer === 'function' && React.createElement(BattleFxRenewLayer, {
    anim: previewAnim,
    attackerId: mon.id,
    skillName: playing.skillName || null,
    only: typeof BATTLE_FX_RENEW_DEX_KINDS !== 'undefined' ? BATTLE_FX_RENEW_DEX_KINDS : ['florielU6Charge', 'florielU6'],
    target: "[data-dex-skill-target]"
  }), playingKind === 'unique' && previewAnim && React.createElement(SpecialMoveFx, {
    compact: true,
    slotSkill: {
      slotIndex: -1,
      name: playing.skillName || mon.unique?.names?.[0] || '必殺技',
      type: 'unique',
      sig: !playing.skillName
    },
    attackAnim: previewAnim,
    mon: mon,
    ownerId: mon.id
  })), React.createElement("div", {
    className: "dex-skill-shelf",
    "data-skill-motion-picker": true,
    role: "group",
    "aria-label": "再生する技"
  }, [['normal', '通常攻撃'], ['unique', '固有技']].map(([kind, label]) => {
    const names = skillMotionLists?.find(row => row[0] === kind)?.[2] || [];
    return React.createElement("div", {
      key: kind,
      "data-kind": kind,
      className: "dex-skill-row"
    }, React.createElement(PlateButton, {
      thin: true,
      "data-attack-preview-play": kind,
      className: "dex-skill-button dex-skill-basic",
      "aria-current": playingKind === kind && !playing?.skillName ? true : undefined,
      disabled: !!playingKind,
      onClick: () => play(kind)
    }, label), names.length > 0 && React.createElement("div", {
      className: "dex-skill-strip mh-scroll",
      role: "group",
      "aria-label": kind === 'unique' ? '固有技の一覧' : '通常技の一覧'
    }, names.map((name, lvl) => React.createElement("button", {
      type: "button",
      key: name,
      "data-skill-motion": name,
      "data-monster-check-skill-motion": name,
      className: "dex-skill-button",
      "aria-current": playingKind === kind && playing?.skillName === name ? true : undefined,
      disabled: !!playingKind,
      onClick: () => play(kind, name)
    }, React.createElement("span", null, name), React.createElement("small", null, "Lv.", lvl)))));
  })));
}
function MonsterTypeBadge({
  monId,
  size = 'sm',
  compact = false
}) {
  if (!monsterTypeProtoOn()) return null;
  const t = monsterTypeOf(monId);
  const chip = (key, isSub) => {
    const d = MONSTER_TYPES[key];
    const iconOnly = isSub && compact;
    return React.createElement("span", {
      key: `${isSub ? 'sub' : 'main'}-${key}`,
      "data-monster-type": key,
      "data-monster-type-sub": isSub ? 'true' : undefined,
      title: `${isSub ? 'サブ' : 'メイン'}タイプ：${d.label}(${d.note})`,
      className: `inline-flex items-center gap-0.5 rounded-full border ${compact ? 'px-1' : 'px-1.5'} py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${isSub ? 'border-white/15 bg-white/5 text-slate-300' : 'border-amber-300/50 bg-amber-500/15 text-amber-100'}`
    }, React.createElement("span", {
      "aria-hidden": "true"
    }, cardIconNode(d.icon, 10)), iconOnly ? React.createElement("span", {
      className: "sr-only"
    }, d.label) : d.label);
  };
  return React.createElement("span", {
    "data-monster-type-badge": monId,
    className: `inline-flex max-w-full flex-wrap items-center justify-center ${compact ? 'gap-0.5' : 'gap-1'}`
  }, chip(t.main, false), t.sub && chip(t.sub, true));
}
const DEX_STATUS_STYLE = {
  owned: 'border-amber-300/60 bg-amber-500/15 text-amber-100',
  locked: 'border-sky-300/50 bg-sky-500/15 text-sky-100',
  draft: 'border-fuchsia-300/50 bg-fuchsia-500/15 text-fuchsia-100'
};
const DexStatusTag = ({
  status,
  size = 'sm',
  announced = false
}) => {
  const found = DEX_ENTRY_STATUSES.find(s => s.id === status) || DEX_ENTRY_STATUSES[0];
  const def = announced && found.id === 'draft' ? {
    ...found,
    label: '近日実装'
  } : found;
  return React.createElement("span", {
    "data-dex-status-tag": def.id,
    className: `inline-flex items-center rounded-full border px-1.5 py-px font-black leading-none whitespace-nowrap ${size === 'md' ? 'text-[11px]' : 'text-[10px]'} ${DEX_STATUS_STYLE[def.id]}`
  }, def.label);
};
const dexListScrollMemo = {
  filter: null,
  top: 0
};
function MonsterDexScreen({
  dexLineageFilter,
  unlockedMonsterIds,
  onSelectLineage,
  onOpenDetail,
  onBackToManagement
}) {
  const monsters = dexMonsterList();
  const unlockedCount = monsters.filter(mon => unlockedMonsterIds.includes(mon.id)).length;
  const entries = dexScreenEntries(unlockedMonsterIds);
  const filters = dexScreenMainLineages();
  const shown = dexLineageFilter === 'all' ? entries : entries.filter(mon => dexEntryLineageOf(mon).main.id === dexLineageFilter);
  const idsByPath = shown.length >= 4 && typeof monsterArtIdsByPath === 'function' ? monsterArtIdsByPath() : null;
  const sections = DEX_ENTRY_STATUSES.map(s => ({
    ...s,
    list: shown.filter(mon => dexEntryStatusOf(mon, unlockedMonsterIds) === s.id)
  })).filter(s => s.list.length > 0);
  const chipClass = on => `shrink-0 snap-start min-h-[44px] px-3 rounded-xl border text-[11px] font-black whitespace-nowrap active:scale-95 ${on ? 'bg-amber-600 border-amber-300 text-white' : 'bg-slate-900 border-white/10 text-amber-200/80'}`;
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "モンスター図鑑",
    accent: "text-amber-300",
    onBack: () => {
      dexListScrollMemo.top = 0;
      onBackToManagement();
    },
    backLabel: "M/B管理"
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2"
  }, React.createElement(AssistantBubble, {
    scene: "monsterDex",
    compact: true
  })), React.createElement(MbBand, {
    plate: React.createElement(React.Fragment, null, React.createElement("span", {
      "data-dex-count": true
    }, "図鑑登録数 ", React.createElement("b", {
      className: "tabular-nums"
    }, unlockedCount), " / ", entries.length), React.createElement("span", {
      "data-dex-count-breakdown": true,
      className: "text-[11px]"
    }, DEX_ENTRY_STATUSES.map(st => {
      const n = entries.filter(mon => dexEntryStatusOf(mon, unlockedMonsterIds) === st.id).length;
      return n > 0 ? `${st.label} ${n}` : null;
    }).filter(Boolean).join('・')))
  }), React.createElement("div", {
    className: "shrink-0 w-full max-w-md mx-auto mb-2 flex gap-1.5 overflow-x-auto snap-x snap-mandatory pb-1",
    role: "group",
    "aria-label": "主血統で絞り込む",
    "data-dex-lineage-chips": true,
    style: {
      WebkitMaskImage: 'linear-gradient(to right,#000 82%,transparent)',
      maskImage: 'linear-gradient(to right,#000 82%,transparent)'
    }
  }, React.createElement("button", {
    type: "button",
    "aria-pressed": dexLineageFilter === 'all',
    onClick: () => onSelectLineage('all'),
    className: chipClass(dexLineageFilter === 'all')
  }, "全て"), filters.map(lineage => React.createElement("button", {
    key: lineage.id,
    type: "button",
    "aria-pressed": dexLineageFilter === lineage.id,
    onClick: () => onSelectLineage(lineage.id),
    className: chipClass(dexLineageFilter === lineage.id)
  }, lineage.name)), React.createElement("span", {
    "aria-hidden": "true",
    className: "shrink-0",
    ref: el => {
      if (!el || !el.parentElement || !el.previousElementSibling) return;
      el.style.width = `${Math.max(0, el.parentElement.clientWidth - el.previousElementSibling.offsetWidth - 6)}px`;
    }
  })), React.createElement("div", {
    "data-dex-list": true,
    className: `${SCREEN_LIST_CLASS} w-full max-w-md mx-auto`,
    ref: el => {
      if (!el || el.dataset.dexScrollRestored) return;
      el.dataset.dexScrollRestored = '1';
      if (dexListScrollMemo.filter === dexLineageFilter && dexListScrollMemo.top > 0) el.scrollTop = dexListScrollMemo.top;
    }
  }, sections.map(section => React.createElement("section", {
    key: section.id,
    "data-dex-section": section.id,
    className: "pb-3"
  }, React.createElement("div", {
    className: "flex items-center gap-2 mb-1.5"
  }, React.createElement(DexStatusTag, {
    status: section.id,
    size: "md"
  }), React.createElement("span", {
    "data-dex-section-count": true,
    className: "text-[11px] font-mono font-black text-amber-100 tabular-nums"
  }, section.list.length, React.createElement("span", {
    className: "text-slate-400 text-[10px]"
  }, "体")), React.createElement("span", {
    className: "flex-1 h-px bg-amber-500/25",
    "aria-hidden": "true"
  })), React.createElement("div", {
    className: "grid grid-cols-3 gap-2"
  }, section.list.map(mon => {
    const unlocked = section.id === 'owned';
    const iconSrc = mon.iconUrl || mon.imgUrl || '';
    const category = unlocked ? monsterCategoryOf(mon.id) : null;
    return React.createElement("button", {
      key: mon.id,
      type: "button",
      "data-dex-entry": true,
      "data-dex-entry-status": section.id,
      "aria-label": `${mon.name}の図鑑を見る`,
      onClick: e => {
        const list = e.currentTarget.closest('[data-dex-list]');
        dexListScrollMemo.filter = dexLineageFilter;
        dexListScrollMemo.top = list ? list.scrollTop : 0;
        onOpenDetail(mon.id);
      },
      className: `${MB_CARD_CLASS} is-tap min-h-[124px] ${section.id === 'owned' ? '' : 'opacity-80'}`
    }, React.createElement(DexListIcon, null, () => React.createElement(DexMonsterIcon, {
      src: iconSrc,
      idsByPath: idsByPath
    })), React.createElement("div", {
      className: "text-[11px] font-black truncate w-full text-center leading-tight text-amber-100"
    }, mon.name), unlocked ? React.createElement("div", {
      className: "text-[10px] font-black text-amber-400/80 leading-tight"
    }, monsterCategoryName(category)) : React.createElement(DexStatusTag, {
      status: section.id,
      announced: dexDraftAnnounced(mon)
    }), unlocked && React.createElement(MonsterTypeBadge, {
      monId: mon.id,
      compact: true
    }));
  })))), shown.length === 0 && React.createElement(ScreenEmpty, {
    emoji: "📖",
    lines: ['この血統のモンスターはまだいません。']
  })));
}
function MonsterDexDetailScreen({
  dexMonsterId,
  dexTab,
  unlockedMonsterIds,
  masuMons,
  dexColorKey,
  onSelectColor,
  tryDyeDraft,
  onOpenTryDye,
  onTryDyeChange,
  onTryDyeCustom,
  onTryDyeReset,
  onCloseTryDye,
  getAtkSkillLevels,
  getUniqueSkillLevels,
  swipeRef,
  onMissing,
  onBackToList,
  onOpenAttackPreview,
  onSelectMonster,
  onSelectTab,
  onStopPreview
}) {
  const [idleMotion, toggleIdleMotion] = useDexIdleMotion();
  const monsters = dexScreenEntries(unlockedMonsterIds);
  const [colorSheetOpen, setColorSheetOpen] = useState(false);
  const [dexForm, setDexForm] = useState('before');
  const index = monsters.findIndex(m => m.id === dexMonsterId);
  const mon = index >= 0 ? monsters[index] : null;
  if (!mon) {
    onMissing();
    return null;
  }
  const status = dexEntryStatusOf(mon, unlockedMonsterIds);
  const unlocked = status === 'owned';
  const hasForms = typeof monsterHasBeforeForm === 'function' && monsterHasBeforeForm(mon.id) && !!mon.imgUrl;
  const formNow = hasForms ? dexForm : 'after';
  const formSrc = hasForms && formNow === 'before' ? monsterBeforeArtUrl(mon.id) || null : null;
  const {
    main,
    sub
  } = dexEntryLineageOf(mon);
  const category = dexEntryCategoryOf(mon);
  const categoryClass = category === 'rare' ? 'bg-amber-600 text-white' : category === 'pure' ? 'bg-emerald-700 text-white' : 'bg-indigo-700 text-white';
  const stopDexAttackPreview = onStopPreview;
  const go = delta => {
    stopDexAttackPreview();
    const next = monsters[(index + delta + monsters.length) % monsters.length];
    if (!next) return;
    onSelectMonster(next.id);
    Audio_.se.tap();
  };
  const lineageChip = lineage => React.createElement(DexLineageChip, {
    lineage: lineage,
    iconUrl: lineageIconUrl(lineage),
    faceMon: lineage && lineage.monId && typeof ALL_PLAYER_MONSTERS !== 'undefined' && ALL_PLAYER_MONSTERS[lineage.monId] || null
  });
  const tabs = [['basic', '基本'], ['stats', '能力'], ['skills', '技']];
  const tab = tabs.some(([id]) => id === dexTab) ? dexTab : 'basic';
  const row = (label, value, {
    block = false
  } = {}) => block ? React.createElement("div", {
    className: "border-b border-amber-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "block text-[10px] font-black text-amber-300/90"
  }, label), React.createElement("span", {
    className: "mt-1 block text-[11px] font-bold leading-relaxed text-white break-words"
  }, value)) : React.createElement("div", {
    className: "flex items-start justify-between gap-3 border-b border-amber-500/15 py-1.5 last:border-b-0"
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-300/90 shrink-0"
  }, label), React.createElement("span", {
    className: "text-[11px] font-bold text-white min-w-0 break-words"
  }, value));
  const skillPills = (list, accent) => React.createElement("div", {
    className: "grid grid-cols-2 gap-1.5"
  }, list.map(skill => React.createElement("div", {
    key: skill.lvl,
    className: `min-w-0 rounded-xl border px-2 py-1.5 ${accent}`
  }, React.createElement("div", {
    className: "flex items-center justify-between gap-1.5 min-w-0"
  }, React.createElement("span", {
    className: "text-[11px] font-black text-white truncate min-w-0"
  }, skill.name), React.createElement("span", {
    className: "text-[10px] font-mono font-black text-amber-300 shrink-0"
  }, "Lv.", skill.lvl)), React.createElement("div", {
    className: "flex items-center gap-2 mt-0.5 text-[10px] font-mono font-black text-slate-400"
  }, React.createElement("span", {
    className: "text-red-300"
  }, "威力", skill.power), React.createElement("span", {
    className: "text-amber-300"
  }, "消費ガッツ", skill.guts), React.createElement("span", {
    className: "text-yellow-300"
  }, "会心", skill.crit, "%")))));
  return React.createElement("div", {
    "data-mh-screen": true,
    className: SCREEN_SHELL_CLASS
  }, React.createElement(ScreenHead, {
    title: "モンスター図鑑",
    accent: "text-amber-300",
    onBack: () => {
      stopDexAttackPreview();
      onBackToList();
    },
    backLabel: "図鑑一覧へ戻る",
    right: React.createElement("span", {
      className: "text-[11px] font-mono font-black text-amber-200/80 tabular-nums"
    }, index + 1, " / ", monsters.length)
  }), React.createElement("div", {
    "data-dex-body": true,
    className: "flex-1 min-h-0 flex flex-col [@media(orientation:landscape)_and_(max-height:500px)]:flex-row [@media(orientation:landscape)_and_(max-height:500px)]:items-center [@media(orientation:landscape)_and_(max-height:500px)]:gap-2"
  }, React.createElement("div", {
    "data-dex-stage": true,
    className: "shrink-0 w-full max-w-md mx-auto flex items-center gap-1 px-1.5 py-1.5 h-[clamp(176px,26dvh,226px)] [@media(orientation:landscape)_and_(max-height:500px)]:w-[46%] [@media(orientation:landscape)_and_(max-height:500px)]:h-[clamp(176px,70dvh,240px)]",
    onTouchStart: e => {
      swipeRef.current = e.touches && e.touches[0] ? e.touches[0].clientX : null;
    },
    onTouchEnd: e => {
      const from = swipeRef.current;
      swipeRef.current = null;
      if (from == null) return;
      const to = e.changedTouches && e.changedTouches[0] ? e.changedTouches[0].clientX : from;
      const dx = to - from;
      if (Math.abs(dx) >= 48) go(dx < 0 ? 1 : -1);
    }
  }, React.createElement("div", {
    "data-dex-side": "left",
    className: "flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1"
  }, mon.imgUrl && monsterIdleRigOf(mon.id) ? React.createElement("button", {
    type: "button",
    "data-dex-idle-toggle": true,
    "aria-pressed": idleMotion,
    onClick: () => {
      Audio_.se.tap();
      toggleIdleMotion();
    },
    className: `w-full max-w-[124px] min-h-[44px] px-1 rounded-xl border flex flex-col items-center justify-center gap-0.5 font-black shadow-lg active:scale-95 ${idleMotion ? 'border-amber-300/60 bg-slate-950/85 text-amber-100' : 'border-white/20 bg-slate-800 text-slate-300'}`
  }, React.createElement(DexSideLabel, {
    text: idleMotion ? '⏸ 動きを止める' : '▶ 動かす'
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }), React.createElement("button", {
    type: "button",
    "data-dex-prev": true,
    "aria-label": "前のモンスター",
    onClick: () => go(-1),
    className: "w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"
  }, React.createElement(ChevronLeft, {
    size: 22
  })), unlocked ? React.createElement(DexColorPickButton, {
    masuMons: masuMons,
    mon: mon,
    value: dexColorKey,
    onOpen: () => setColorSheetOpen(true)
  }) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  })), React.createElement("div", {
    "data-dex-art": true,
    "data-dex-form": hasForms ? formNow : undefined,
    className: "relative shrink-0 aspect-square flex items-center justify-center",
    style: {
      height: 'clamp(152px, 22dvh, 190px)'
    }
  }, unlocked ? React.createElement(DexMonsterIdleArt, {
    mon: mon,
    alt: mon.name,
    motion: idleMotion,
    colors: dexSelectedColors(masuMons, mon.id, dexColorKey),
    src: formSrc
  }) : mon.imgUrl ? React.createElement(DexMonsterIdleArt, {
    mon: mon,
    alt: mon.name,
    motion: idleMotion,
    src: formSrc
  }) : React.createElement(DexMonsterArt, {
    mon: mon,
    alt: "立ち絵のないモンスター",
    hidden: true
  }), hasForms && typeof SegSwitch === 'function' && React.createElement("span", {
    "data-dex-form-switch": true,
    className: "absolute bottom-0 left-1/2 -translate-x-1/2 z-20 w-[148px]"
  }, React.createElement(SegSwitch, {
    items: DYE_FORM_ITEMS.slice().reverse(),
    value: formNow,
    onChange: v => {
      Audio_.se.tap();
      setDexForm(v);
    },
    "aria-label": "姿の切り替え"
  }))), React.createElement("div", {
    "data-dex-side": "right",
    className: "flex-1 min-w-0 self-stretch flex flex-col items-center justify-between py-1"
  }, unlocked ? React.createElement("button", {
    type: "button",
    "data-dex-attack-preview": true,
    onClick: () => {
      stopDexAttackPreview();
      Audio_.se.tap();
      onOpenAttackPreview();
    },
    className: "w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-cyan-300/60 bg-slate-950/85 font-black text-cyan-100 shadow-lg active:scale-95 flex flex-col items-center justify-center gap-0.5"
  }, React.createElement(DexSideLabel, {
    text: "▶ 攻撃アクション"
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }), React.createElement("button", {
    type: "button",
    "data-dex-next": true,
    "aria-label": "次のモンスター",
    onClick: () => go(1),
    className: "w-11 min-h-[44px] shrink-0 rounded-full bg-black/50 border border-amber-400/40 text-amber-200 flex items-center justify-center active:scale-90"
  }, React.createElement(ChevronRight, {
    size: 22
  })), unlocked ? React.createElement("button", {
    type: "button",
    "data-dex-color-try": true,
    onClick: () => {
      Audio_.se.tap();
      const cur = dexSelectedColors(masuMons, mon.id, dexColorKey);
      onOpenTryDye(formNow === 'before' ? cur && cur.colorsBefore || [] : cur || []);
    },
    className: "w-full max-w-[124px] min-h-[44px] px-1.5 rounded-xl border border-fuchsia-400/60 bg-slate-950/85 font-black text-fuchsia-100 active:scale-95 flex flex-col items-center justify-center gap-0.5"
  }, React.createElement(DexSideLabel, {
    text: "🎨 染めてみる"
  })) : React.createElement("span", {
    className: "min-h-[44px]",
    "aria-hidden": "true"
  }))), unlocked && colorSheetOpen && React.createElement(DexMasuColorSheet, {
    masuMons: masuMons,
    mon: mon,
    value: dexColorKey,
    onSelect: onSelectColor,
    onClose: () => setColorSheetOpen(false)
  }), unlocked && Array.isArray(tryDyeDraft) && React.createElement(DexTryDyeSheet, {
    mon: mon,
    draft: tryDyeDraft,
    onChange: onTryDyeChange,
    onCustom: onTryDyeCustom,
    src: formSrc,
    before: formNow === 'before',
    onReset: () => {
      Audio_.se.tap();
      onTryDyeReset();
    },
    onClose: onCloseTryDye,
    onApply: () => {
      Audio_.se.tap();
      const cur = dexSelectedColors(masuMons, mon.id, dexColorKey);
      const after = hasForms && formNow === 'before' ? cur ? Array.from(cur) : [] : tryDyeDraft.slice();
      const before = hasForms ? formNow === 'before' ? tryDyeDraft.slice() : cur && cur.colorsBefore || [] : [];
      onSelectColor(dexHasColors(after) || dexHasColors(before) ? hasForms ? {
        colors: after,
        colorsBefore: before
      } : {
        colors: after
      } : null);
      onCloseTryDye();
    }
  }), React.createElement("div", {
    className: "flex-1 min-h-0 pt-3 [@media(orientation:landscape)_and_(max-height:500px)]:pt-0 [@media(orientation:landscape)_and_(max-height:500px)]:self-stretch [@media(orientation:landscape)_and_(max-height:500px)]:py-1 [@media(orientation:landscape)_and_(max-height:500px)]:min-w-0"
  }, React.createElement("div", {
    className: "w-full max-w-md mx-auto h-full flex flex-col min-h-0 rounded-2xl border border-amber-500/60 bg-gradient-to-b from-amber-950/50 to-slate-950 p-3"
  }, React.createElement("div", {
    className: "shrink-0 text-center text-[17px] font-black text-amber-100 truncate"
  }, mon.name), unlocked && monsterTypeProtoOn() && React.createElement("div", {
    "data-dex-type-row": true,
    className: "shrink-0 mt-1 flex justify-center"
  }, React.createElement(MonsterTypeBadge, {
    monId: mon.id,
    size: "md"
  })), !unlocked && React.createElement("div", {
    "data-dex-status-row": true,
    className: "shrink-0 mt-1 flex justify-center"
  }, React.createElement(DexStatusTag, {
    status: status,
    size: "md",
    announced: dexDraftAnnounced(mon)
  })), React.createElement("div", {
    "data-dex-lineage-row": true,
    className: "shrink-0 mt-2 grid items-center gap-1.5",
    style: {
      gridTemplateColumns: 'auto minmax(0,1fr) auto minmax(0,1fr) auto'
    }
  }, React.createElement("span", {
    className: "text-[10px] font-black text-amber-300 shrink-0"
  }, "血統"), lineageChip(main), React.createElement("span", {
    className: "text-[12px] font-black text-amber-300 shrink-0 text-center"
  }, "×"), lineageChip(sub), React.createElement("span", {
    "data-dex-category": true,
    className: `shrink-0 min-w-[42px] text-center text-[10px] font-black px-1.5 py-1 rounded-full ${categoryClass}`
  }, monsterCategoryName(category))), React.createElement("div", {
    "data-dex-desc": true,
    className: "shrink-0 mt-2 overflow-y-auto mh-scroll text-[11px]",
    style: {
      height: 'calc(1.625em * 3)'
    }
  }, React.createElement("p", {
    className: "font-bold leading-relaxed text-slate-200 break-words whitespace-pre-line"
  }, helpWrap(dexEntryDescription(mon)))), unlocked ? React.createElement(React.Fragment, null, React.createElement(ScreenTabs, {
    className: "mt-2",
    value: tab,
    onChange: onSelectTab,
    items: tabs.map(([id, label]) => ({
      id,
      label,
      color: '#d97706'
    }))
  }), React.createElement("div", {
    className: "flex-1 min-h-0 overflow-y-auto mh-scroll pr-0.5"
  }, tab === 'basic' && React.createElement("div", {
    "data-dex-tab-basic": true
  }, row('主血統', main.name), row('副血統', sub.name), row('区分', monsterCategoryName(category)), row('勇者特性', mon.trait || 'なし'), row('特性の効果', mon.traitDesc || '特性なし', {
    block: true
  })), tab === 'stats' && React.createElement("div", {
    "data-dex-tab-stats": true
  }, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1"
  }, "その種の基礎能力（育てたマスモンの値ではありません）"), row('ライフ', mon.baseHp), row('ちから', mon.baseAtk), row('丈夫さ', mon.baseDef), row('ガッツ', mon.baseGuts), React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mt-2 mb-1"
  }, "間合い適性"), React.createElement("div", {
    className: "grid grid-cols-4 gap-1.5"
  }, RANGE_LABELS.map((label, i) => {
    const grade = mon.distAptitude && mon.distAptitude[i] || 'C';
    return React.createElement("div", {
      key: label,
      className: "flex flex-col items-center gap-1 rounded-xl border border-white/10 bg-black/30 py-1.5 text-center"
    }, React.createElement("span", {
      className: `rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none ${RANGE_STYLES[i].labelBg}`
    }, label), React.createElement("span", {
      className: `w-[86%] rounded-xl border py-0.5 text-[13px] font-mono font-black leading-none ${DIST_APTITUDE_COLOR[grade] || DIST_APTITUDE_COLOR.C}`
    }, grade));
  }))), tab === 'skills' && React.createElement("div", {
    "data-dex-tab-skills": true,
    className: "space-y-2"
  }, React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest"
  }, "通常技"), skillPills(getAtkSkillLevels(mon), 'border-white/10 bg-red-950/25')), React.createElement("div", null, React.createElement("div", {
    className: "text-[10px] font-black text-amber-300/90 mb-1 text-center tracking-widest"
  }, "固有技（進化段階）"), skillPills(getUniqueSkillLevels(mon), 'border-white/10 bg-amber-950/30'), React.createElement("div", {
    className: "text-[11px] text-slate-300 font-bold leading-relaxed mt-1.5 italic break-words"
  }, "\"", mon.unique?.effectDesc || '', "\"")), (() => {
    const heroExDef = typeof tacticsExDefOf === 'function' ? tacticsExDefOf(mon.id) : null;
    if (!heroExDef) return null;
    const supportExDef = heroExDef.supportKey ? tacticsExDefOf(heroExDef.supportKey) : null;
    const exRows = supportExDef ? [[heroExDef, '勇者のとき'], [supportExDef, '供モンのとき']] : [[heroExDef, '']];
    return React.createElement("div", {
      className: "flex flex-col gap-2"
    }, exRows.map(([exDef, roleLabel]) => {
      const durationLabel = exDef.duration === 'turns' ? `${exDef.turns}ターン` : {
        turn: 'そのターン',
        wave: 'そのWAVE',
        style: '再使用まで'
      }[exDef.duration] || String(exDef.duration || '—');
      return React.createElement("div", {
        key: exDef.id || exDef.name,
        "data-dex-ex-skill": true,
        "data-dex-ex-role": roleLabel || undefined,
        className: "rounded-xl border border-violet-400/40 bg-violet-950/25 p-2"
      }, React.createElement("div", {
        className: "flex items-center justify-between gap-2"
      }, React.createElement("div", {
        className: "text-[10px] font-black text-violet-300 tracking-widest"
      }, "EXスキル", roleLabel && React.createElement("span", {
        className: "ml-1.5 rounded-full bg-violet-800/60 px-1.5 py-0.5 text-[9px] text-violet-100 tracking-normal"
      }, roleLabel)), React.createElement("div", {
        className: "text-[9px] font-black text-violet-200/80"
      }, "タクティクス専用")), React.createElement("div", {
        className: "mt-0.5 text-[12px] font-black text-white"
      }, "EX《", exDef.name, "》"), React.createElement("div", {
        className: "mt-1 text-[10px] font-bold text-slate-200"
      }, React.createElement(ExDescText, {
        text: exDef.desc
      })), React.createElement("div", {
        className: "mt-1.5 flex flex-wrap gap-1 text-[9px] font-black text-slate-300"
      }, React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "回数 ", React.createElement("b", {
        className: "text-white"
      }, exDef.unlimited ? '無制限' : `${exDef.usesPerWave ? '各WAVE ' : 'ラン'}${exDef.maxUses}回`)), React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "効果時間 ", React.createElement("b", {
        className: "text-white"
      }, durationLabel)), React.createElement("span", {
        className: "rounded-lg bg-black/30 px-1.5 py-1"
      }, "通常カード ", React.createElement("b", {
        className: "text-white"
      }, exDef.withCards ? '併用可' : '併用不可'))));
    }));
  })()))) : React.createElement("div", {
    className: "flex-1 min-h-0 flex items-center justify-center"
  }, React.createElement(ScreenEmpty, {
    emoji: status === 'draft' ? '🛠️' : '🔒',
    lines: status === 'draft' ? ['まだ仲間にできないモンスターです', '能力・技・特性は、まだ記録されていません。'] : ['まだ入手していないモンスターです', 'マーケットで円盤石を手に入れて解放すると、能力・技・特性が図鑑に記録されます。']
  }))))));
}
