const XMAS_NOVEL_RANK_KEY = 'mh_xmas_novel_rank_v1';
const XMAS_NOVEL_RANK_EVENT = 'xmas_novel_2026';
const XMAS_NOVEL_RANK_PENDING_MAX = 50;
const XMAS_NOVEL_RANK_GAP_MS = 5600;
const XMAS_NOVEL_RANK_SHOW = 100;
const XMAS_NOVEL_RANK_QIDS = ['Q2a', 'Q3a', 'Q4a', 'Q5a', 'Q6a', 'Q6b', 'Q7a', 'Q7m'];
const XMAS_NOVEL_RANK_TABS = [{
  id: 'ends',
  label: '見たエンド',
  view: 'xmas_novel_rank_ends',
  col: 'ends',
  order: 'place.asc,ends_at.asc',
  rule: ['見たエンドの種類の数。', '同じ数なら、先にその数に届いた人が上']
}, {
  id: 'perfect',
  label: '一発正解',
  view: 'xmas_novel_rank_perfect',
  col: 'perfect',
  order: 'place.asc,perfect_at.asc',
  rule: ['推理の問いを、その周で1番はじめに答えたとき', '一発で当てた数(7問)。周ごとに数え、', '最も良い周を載せる。同じ数なら、', '見たエンドの多い人が上']
}, {
  id: 'plays',
  label: '読んだ回数',
  view: 'xmas_novel_rank_plays',
  col: 'plays',
  order: 'place.asc,plays_at.asc',
  rule: ['エンディングに着いた回数。', '同じエンディングは、1日(朝4:00区切り)に', '1回まで数える']
}];
const xmasNovelRankNormalize = raw => {
  const r = raw && typeof raw === 'object' ? raw : {};
  const pending = (Array.isArray(r.pending) ? r.pending : []).filter(p => p && typeof p === 'object' && (p.k === 'end' && typeof p.id === 'string' && /^END-[A-Z]{1,4}\d{0,2}$/.test(p.id) || p.k === 'first' && XMAS_NOVEL_RANK_QIDS.includes(p.id) && typeof p.ok === 'boolean')).map(p => p.k === 'end' ? {
    k: 'end',
    id: p.id
  } : {
    k: 'first',
    id: p.id,
    ok: p.ok,
    ...(Number.isInteger(p.run) && p.run >= 2 && p.run <= 999 ? {
      run: p.run
    } : {})
  });
  return {
    v: 1,
    seeded: r.seeded === 1 ? 1 : 0,
    pending: pending.slice(-XMAS_NOVEL_RANK_PENDING_MAX)
  };
};
const xmasNovelRankLoad = async () => {
  try {
    return xmasNovelRankNormalize(await storeGet(XMAS_NOVEL_RANK_KEY, null, false));
  } catch (e) {
    return xmasNovelRankNormalize(null);
  }
};
const xmasNovelRankSave = async v => {
  try {
    return await storeSet(XMAS_NOVEL_RANK_KEY, xmasNovelRankNormalize(v), false);
  } catch (e) {
    return false;
  }
};
let xmasNovelRankMissing = false;
const xmasNovelRankFetch = async (path, init = {}) => {
  if (xmasNovelRankMissing || typeof SUPABASE_URL === 'undefined') return null;
  const ac = typeof AbortController === 'function' ? new AbortController() : null;
  const timer = ac ? setTimeout(() => ac.abort(), 8000) : null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      cache: 'no-store',
      ...init,
      headers: typeof SB_HEADERS !== 'undefined' ? SB_HEADERS : {
        'Content-Type': 'application/json'
      },
      signal: ac ? ac.signal : undefined
    });
    const body = await res.text();
    if (!res.ok) {
      if (res.status === 404 && /PGRST20[25]|Could not find the (table|function)|does not exist/i.test(body)) xmasNovelRankMissing = true;
      return null;
    }
    return JSON.parse(body || 'null');
  } catch (e) {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
};
const xmasNovelRankSelf = async () => {
  try {
    return typeof masmonPvpSelf === 'function' ? await masmonPvpSelf(true) : null;
  } catch (e) {
    return null;
  }
};
const xmasNovelRankName = async () => {
  try {
    const n = await storeGet('mh_breeder_name', '', false);
    return typeof n === 'string' ? n.trim().slice(0, 40) : '';
  } catch (e) {
    return '';
  }
};
const xmasNovelRankRpc = async (fn, args) => xmasNovelRankFetch(`rpc/${fn}`, {
  method: 'POST',
  body: JSON.stringify(args)
});
const xmasNovelRankSend = async (self, name, row) => xmasNovelRankRpc('xmas_novel_rank_submit', {
  p_owner: self.owner,
  p_key: self.key,
  p_row: {
    ...row,
    user_name: name
  }
});
let xmasNovelRankBusy = false;
const xmasNovelRankFlush = async (script = null) => {
  if (xmasNovelRankBusy) return null;
  xmasNovelRankBusy = true;
  let last = null;
  try {
    const self = await xmasNovelRankSelf();
    if (!self) return null;
    const name = await xmasNovelRankName();
    let st = await xmasNovelRankLoad();
    const wait = () => new Promise(r => setTimeout(r, XMAS_NOVEL_RANK_GAP_MS));
    if (!st.seeded) {
      const S = script || (typeof XMAS_NOVEL_SCRIPT !== 'undefined' ? XMAS_NOVEL_SCRIPT : null);
      const save = typeof xmasNovelLoad === 'function' && S ? await xmasNovelLoad(S) : null;
      if (!save) return null;
      const ends = (save.endings || []).filter(id => /^END-[A-Z]{1,4}\d{0,2}$/.test(id)).slice(0, 60).map(id => ({
        id,
        at: save.endAt && save.endAt[id] || null
      }));
      const firsts = {};
      Object.keys(save.first || {}).forEach(q => {
        if (XMAS_NOVEL_RANK_QIDS.includes(q) && typeof save.first[q].f === 'boolean') firsts[q] = save.first[q].f;
      });
      const res = await xmasNovelRankSend(self, name, {
        kind: 'seed',
        ends,
        firsts
      });
      if (!res || !res.ok && res.reason !== 'seeded') return res;
      last = res;
      st = {
        ...(await xmasNovelRankLoad()),
        seeded: 1
      };
      await xmasNovelRankSave(st);
      if (st.pending.length) await wait();
    }
    for (let guard = 0; guard < XMAS_NOVEL_RANK_PENDING_MAX; guard += 1) {
      st = await xmasNovelRankLoad();
      const p = st.pending[0];
      if (!p) break;
      const res = await xmasNovelRankSend(self, name, p.k === 'end' ? {
        kind: 'end',
        end_id: p.id
      } : {
        kind: 'first',
        qid: p.id,
        ok: p.ok,
        ...(p.run ? {
          run: p.run
        } : {})
      });
      if (!res) break;
      if (!res.ok && res.reason === 'busy') {
        await wait();
        continue;
      }
      last = res;
      const now = await xmasNovelRankLoad();
      await xmasNovelRankSave({
        ...now,
        pending: now.pending.slice(1)
      });
      if (!res.ok && (res.reason === 'closed' || res.reason === 'locked')) break;
      if ((await xmasNovelRankLoad()).pending.length) await wait();
    }
    return last;
  } catch (e) {
    return last;
  } finally {
    xmasNovelRankBusy = false;
  }
};
const xmasNovelRankNote = (item, {
  off = false,
  script = null
} = {}) => {
  if (off || !item) return;
  (async () => {
    const st = await xmasNovelRankLoad();
    await xmasNovelRankSave({
      ...st,
      pending: [...st.pending, item]
    });
    void xmasNovelRankFlush(script);
  })().catch(() => {});
};
const xmasNovelRankList = async tab => {
  const t = XMAS_NOVEL_RANK_TABS.find(x => x.id === tab) || XMAS_NOVEL_RANK_TABS[0];
  const cols = t.id === 'ends' ? 'user_name,ends,end_list,place' : t.id === 'perfect' ? 'user_name,perfect,ends,place' : 'user_name,plays,place';
  const url = c => `${t.view}?select=${c}&event_id=eq.${XMAS_NOVEL_RANK_EVENT}&order=${t.order}&limit=${XMAS_NOVEL_RANK_SHOW}`;
  let rows = t.id === 'perfect' ? await xmasNovelRankFetch(url(`${cols},perfect_run`)) : null;
  if (!Array.isArray(rows)) rows = await xmasNovelRankFetch(url(cols));
  return Array.isArray(rows) ? rows : null;
};
const xmasNovelRankEndKinds = async () => {
  const rows = await xmasNovelRankFetch(`xmas_novel_end_ids?select=end_id,kind&event_id=eq.${XMAS_NOVEL_RANK_EVENT}`);
  if (!Array.isArray(rows)) return null;
  const m = {};
  rows.forEach(r => {
    if (r && typeof r.end_id === 'string') m[r.end_id] = typeof r.kind === 'string' ? r.kind : 'normal';
  });
  return m;
};
const xmasNovelRankMine = async () => {
  const self = await xmasNovelRankSelf();
  if (!self) return null;
  const r = await xmasNovelRankRpc('xmas_novel_rank_mine', {
    p_owner: self.owner,
    p_key: self.key
  });
  return r && r.ok ? r : null;
};
const XMAS_NOVEL_RANK_KIND_ORDER = ['good', 'detective', 'truebad', 'normal', 'another', 'bad', 'forced', 'accuse', 'unsolved', 'pov', 'ifroute', 'omake'];
const XmasNovelRankDots = ({
  list,
  kinds,
  total
}) => {
  const seen = (Array.isArray(list) ? list : []).map(id => kinds[id] || 'normal').sort((a, b) => XMAS_NOVEL_RANK_KIND_ORDER.indexOf(a) - XMAS_NOVEL_RANK_KIND_ORDER.indexOf(b));
  const rest = Math.max(0, total - seen.length);
  return React.createElement("div", {
    className: "mh-nvr-dots",
    "aria-hidden": "true"
  }, seen.map((k, i) => React.createElement("i", {
    key: `s${i}`,
    style: {
      background: (XMAS_NOVEL_ENDING_KINDS[k] || XMAS_NOVEL_ENDING_KINDS.normal).tone
    }
  })), Array.from({
    length: Math.min(rest, 60)
  }).map((_, i) => React.createElement("i", {
    key: `r${i}`
  })));
};
const XMAS_NOVEL_RANK_CSS = `
.mh-nvr { width: 100%; max-width: 28rem; margin: auto; padding-bottom: 120px; }
.mh-nvr-tabs { display: flex; gap: 6px; margin-top: 12px; }
.mh-nvr-tab { flex: 1; padding: 8px 0; border-radius: 999px; border: 1px solid #b8913a; color: #e8c873; font-weight: 900; font-size: 13px; }
.mh-nvr-tab[data-on] { background: linear-gradient(#e8c873, #b8913a); color: #2a1a05; }
.mh-nvr-rule { margin: 10px 0 4px; padding: 7px 10px; border-radius: 8px; background: rgba(255,255,255,.05); font-size: 11px; line-height: 1.6; color: #aab6d8; }
.mh-nvr-row { display: flex; align-items: center; gap: 10px; padding: 9px 10px; margin-top: 6px; border-radius: 12px; background: rgba(20,33,74,.78); border: 1px solid #26335e; }
.mh-nvr-row[data-top="1"] { border-color: #b8913a; background: linear-gradient(90deg, rgba(232,200,115,.18), rgba(20,33,74,.78)); }
.mh-nvr-place { width: 38px; flex: none; text-align: center; font-weight: 900; font-size: 18px; color: #cfd8f5; }
.mh-nvr-row[data-top="1"] .mh-nvr-place { color: #f5d27a; } .mh-nvr-row[data-top="2"] .mh-nvr-place { color: #d9e2f0; } .mh-nvr-row[data-top="3"] .mh-nvr-place { color: #e0a46a; }
.mh-nvr-name { flex: 1; min-width: 0; font-weight: 800; font-size: 14px; color: #eef3ff; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.mh-nvr-val { flex: none; text-align: right; font-weight: 900; font-size: 17px; color: #e8c873; line-height: 1.1; }
.mh-nvr-val small { display: block; font-size: 10px; font-weight: 700; color: #8592b5; }
.mh-nvr-dots { display: flex; flex-wrap: wrap; gap: 2px; margin-top: 3px; }
.mh-nvr-dots i { width: 7px; height: 7px; border-radius: 2px; background: #2c375c; }
.mh-nvr-me { position: fixed; left: 12px; right: 12px; bottom: max(14px, env(safe-area-inset-bottom)); max-width: 28rem; margin: 0 auto; z-index: 3; border: 2px solid #e8c873 !important;
  background: linear-gradient(90deg, rgba(232,200,115,.28), rgba(15,25,60,.97)) !important; }
.mh-nvr-me .mh-nvr-place { color: #e8c873; }
.mh-nvr-tag { display: inline-block; margin-right: 5px; padding: 1px 7px; border-radius: 999px; background: #e8c873; color: #2a1a05; font-size: 10px; font-weight: 900; vertical-align: 2px; }
.mh-nvr-empty { margin-top: 18px; text-align: center; font-size: 12px; color: #9fb0d8; line-height: 1.7; }
`;
const useXmasNovelRankCss = () => {
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-nvr-css')) return;
    const el = document.createElement('style');
    el.id = 'mh-nvr-css';
    el.textContent = XMAS_NOVEL_RANK_CSS;
    document.head.appendChild(el);
  }, []);
};
const XmasNovelRank = ({
  script = null,
  off = false,
  onBack
}) => {
  useXmasNovelRankCss();
  const [tab, setTab] = useState('ends');
  const [rows, setRows] = useState(undefined);
  const [mine, setMine] = useState(null);
  const [kinds, setKinds] = useState({});
  const [total, setTotal] = useState(0);
  const [name, setName] = useState('');
  useEffect(() => {
    let alive = true;
    (async () => {
      xmasNovelRankName().then(n => {
        if (alive) setName(n);
      });
      const k = await xmasNovelRankEndKinds();
      if (alive && k) {
        setKinds(k);
        setTotal(Object.keys(k).length);
      }
      if (!off) await xmasNovelRankFlush(script);
      const m = await xmasNovelRankMine();
      if (alive) setMine(m);
    })().catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    let alive = true;
    setRows(undefined);
    xmasNovelRankList(tab).then(r => {
      if (alive) setRows(r);
    }).catch(() => {
      if (alive) setRows(null);
    });
    return () => {
      alive = false;
    };
  }, [tab]);
  const t = XMAS_NOVEL_RANK_TABS.find(x => x.id === tab);
  const valOf = r => tab === 'ends' ? r.ends : tab === 'perfect' ? r.perfect : r.plays;
  const unitOf = () => tab === 'ends' ? `/${total || '？'}` : tab === 'perfect' ? '/7' : '回';
  const minePlace = mine ? tab === 'ends' ? mine.place_ends : tab === 'perfect' ? mine.place_perfect : mine.place_plays : null;
  const mineVal = mine ? tab === 'ends' ? mine.ends : tab === 'perfect' ? mine.perfect : mine.plays : null;
  return React.createElement("div", {
    className: "mh-nvr",
    "data-xmas-novel-rank": tab
  }, React.createElement("div", {
    className: "mh-nv-serif mh-nv-gold text-center text-[22px] font-black tracking-widest"
  }, "ほかの探偵たち"), React.createElement("div", {
    className: "mt-1 text-center text-[11px] text-slate-400"
  }, "全国 ・ 12/31(木) 午前3:59 まで(そのあとも見られます)"), React.createElement("div", {
    className: "mh-nvr-tabs",
    role: "tablist"
  }, XMAS_NOVEL_RANK_TABS.map(x => React.createElement("button", {
    key: x.id,
    type: "button",
    role: "tab",
    "aria-selected": tab === x.id,
    className: "mh-nvr-tab mh-nv-serif",
    "data-on": tab === x.id ? '' : undefined,
    "data-xmas-novel-rank-tab": x.id,
    onClick: () => setTab(x.id)
  }, x.label))), React.createElement("div", {
    className: "mh-nvr-rule"
  }, t.rule.map((s, i) => React.createElement("span", {
    key: i
  }, s, i < t.rule.length - 1 ? React.createElement("br", null) : null))), rows === undefined && React.createElement("div", {
    className: "mh-nvr-empty"
  }, "読みこんでいます……"), rows === null && React.createElement("div", {
    className: "mh-nvr-empty",
    "data-xmas-novel-rank-error": true
  }, "ランキングを読みこめませんでした。", React.createElement("br", null), "通信のよい所で、もう1度開いてください。"), Array.isArray(rows) && !rows.length && React.createElement("div", {
    className: "mh-nvr-empty"
  }, "まだ、だれも載っていません。"), Array.isArray(rows) && rows.map((r, i) => React.createElement("div", {
    key: i,
    className: "mh-nvr-row",
    "data-top": r.place <= 3 ? String(r.place) : undefined,
    "data-xmas-novel-rank-row": true
  }, React.createElement("div", {
    className: "mh-nvr-place mh-nv-serif"
  }, r.place), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "mh-nvr-name"
  }, r.user_name || '名無しのブリーダー'), tab === 'ends' && React.createElement(XmasNovelRankDots, {
    list: r.end_list,
    kinds: kinds,
    total: total
  })), React.createElement("div", {
    className: "mh-nvr-val mh-nv-serif"
  }, valOf(r), React.createElement("small", null, unitOf()), tab === 'perfect' && Number.isInteger(r.perfect_run) ? React.createElement("small", {
    className: "block text-[10px]",
    "data-xmas-novel-rank-run": true
  }, r.perfect_run, "周目") : null))), React.createElement("div", {
    className: "mh-nvr-row mh-nvr-me",
    "data-xmas-novel-rank-me": true
  }, React.createElement("div", {
    className: "mh-nvr-place mh-nv-serif"
  }, minePlace || '—'), React.createElement("div", {
    className: "min-w-0 flex-1"
  }, React.createElement("div", {
    className: "mh-nvr-name"
  }, React.createElement("span", {
    className: "mh-nvr-tag"
  }, "あなた"), name || 'ブリーダー'), !minePlace && React.createElement("div", {
    className: "text-[10px] text-slate-400"
  }, off ? '検査で開いたので、送っていません' : 'エンディングに着くと載ります')), React.createElement("div", {
    className: "mh-nvr-val mh-nv-serif"
  }, mineVal ?? 0, React.createElement("small", null, unitOf()), tab === 'perfect' && mine && Number.isInteger(mine.perfect_run) ? React.createElement("small", {
    className: "block text-[10px]"
  }, mine.perfect_run, "周目") : null)), React.createElement("button", {
    type: "button",
    className: "mh-nv-btn wide mt-4",
    "data-xmas-novel-rank-back": true,
    onClick: onBack
  }, "戻る"));
};
const XMAS_NOVEL_MAP_CSS = `
.mh-nvm { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #eef3ff; font-family: inherit; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(ellipse at 50% -10%, rgba(232,200,115,.18), transparent 55%),
    linear-gradient(rgba(120,150,220,.07) 1px, transparent 1px) 0 0/22px 22px,
    linear-gradient(90deg, rgba(120,150,220,.07) 1px, transparent 1px) 0 0/22px 22px,
    linear-gradient(#0b1430, #101b3d 60%, #0b1430); }
.mh-nvm-head { flex: none; padding: calc(max(10px, env(safe-area-inset-top)) + 2px) 16px 0; background: linear-gradient(#0b1430 80%, rgba(11,20,48,0)); }
.mh-nvm-top { display: flex; flex-direction: column; gap: 8px; }
.mh-nvm-ttl { display: flex; align-items: center; gap: 8px; }
.mh-nvm-ttl h2 { font-size: 19px; font-weight: 900; color: #e8c873; letter-spacing: .06em; white-space: nowrap; }
.mh-nvm-x { margin-left: auto; flex: none; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #b8913a; color: #e8c873; display: grid; place-items: center; font-weight: 900; }
.mh-nvm-help-btn { flex: none; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #5a6893; color: #b4c2e4; display: grid; place-items: center; font-weight: 900; font-size: 16px; }
.mh-nvm-help-btn[aria-expanded="true"] { background: #b4c2e4; color: #0b1430; }
.mh-nvm-row { display: flex; gap: 8px; align-items: center; }
.mh-nvm-tab { flex: 1; min-width: 0; min-height: 44px; text-align: center; padding: 6px 4px; border-radius: 999px; font-size: 13px; font-weight: 900; border: 1px solid #b8913a; color: #e8c873; white-space: nowrap; }
.mh-nvm-tab[data-on] { background: linear-gradient(#e8c873, #b8913a); color: #2a1a05; }
.mh-nvm-ends { flex: none; font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: rgba(200,50,60,.25); border: 1px solid rgba(232,120,120,.6); white-space: nowrap; }
.mh-nvm-go { flex: none; min-height: 44px; padding: 0 14px; border-radius: 999px; background: #c8323c; color: #fff; font-size: 13px; font-weight: 900; box-shadow: inset 0 0 0 2px #fff, 0 0 12px rgba(255,80,80,.5); white-space: nowrap; }
.mh-nvm-back { display: block; width: 100%; margin-top: 8px; min-height: 44px; padding: 7px 0; border-radius: 10px; font-size: 13px; font-weight: 900; color: #fff; background: rgba(200,50,60,.55); border: 1px solid #f0a0a0; }
/* 時間の線(物語の中の時間を上から下へ)。日付の札は線の上、章の札は線の右 */
.mh-nvm-tl { position: relative; padding-left: 22px; }
.mh-nvm-tl::before { content: ""; position: absolute; left: 7px; top: 14px; bottom: 6px; width: 3px; border-radius: 2px; background: linear-gradient(#e8c873, #b8913a); box-shadow: 0 0 6px rgba(232,200,115,.35); }
.mh-nvm-tl[data-past] { margin-top: 22px; }
.mh-nvm-tl[data-past]::before { background: repeating-linear-gradient(#c9b28a 0 6px, transparent 6px 11px); box-shadow: none; }
.mh-nvm-day { position: relative; display: flex; align-items: center; gap: 6px; margin: 14px 0 0; font-size: 13px; font-weight: 900; color: #e8c873; letter-spacing: .04em; }
.mh-nvm-day::before { content: ""; position: absolute; left: -21px; top: 50%; width: 11px; height: 11px; margin-top: -5.5px; border-radius: 50%; background: #0b1430; border: 3px solid #e8c873; }
.mh-nvm-tl[data-past] .mh-nvm-day { color: #c9b28a; } .mh-nvm-tl[data-past] .mh-nvm-day::before { border-color: #c9b28a; }
.mh-nvm-day[data-now]::before { border-color: #fff; background: #c8323c; box-shadow: 0 0 0 2px #c8323c, 0 0 12px rgba(255,80,80,.9); }
.mh-nvm-day em { font-style: normal; font-size: 10px; padding: 1px 6px; border-radius: 3px; background: #c8323c; color: #fff; }
.mh-nvm-day[data-small] { margin-top: 8px; font-size: 11px; color: var(--c, #7fb8e6); }
.mh-nvm-day[data-small]::before { display: none; }
.mh-nvm-ctm { display: inline-block; margin-right: 6px; padding: 0 6px; border-radius: 4px; font-size: 10px; font-weight: 800; color: #0b1430; background: var(--c, #e8c873); vertical-align: 2px; }
.mh-nvm-tm { margin: 6px 0 0 -4px; font-size: 10px; font-weight: 800; color: #9fb0d8; }
.mh-nvm-tm::before { content: "🕰 "; }
/* 章から分かれた枝 */
.mh-nvm-branch { display: flex; align-items: center; gap: 6px; width: calc(100% - 22px); margin: 6px 0 0 22px; min-height: 44px; padding: 4px 10px; border-radius: 10px; border: 1px dashed var(--c); color: var(--c); background: rgba(20,33,74,.45); font-size: 12px; font-weight: 900; text-align: left; position: relative; }
.mh-nvm-branch::before { content: ""; position: absolute; left: -16px; top: -8px; width: 14px; height: 30px; border-left: 2px solid var(--c); border-bottom: 2px solid var(--c); border-bottom-left-radius: 8px; }
.mh-nvm-brn { flex: 1; min-width: 0; }
.mh-nvm-brin { margin-left: 22px; padding-left: 10px; border-left: 2px dashed var(--c); }
.mh-nvm-help { margin: 8px 0 0; padding: 8px 10px; border-radius: 10px; background: rgba(20,33,74,.85); border: 1px solid #3a4670; }
.mh-nvm-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 12.5px; color: #b4c2e4; }
.mh-nvm-kinds { margin-top: 6px; font-size: 12.5px; line-height: 1.6; color: #b4c2e4; }
.mh-nvm-kinds b { color: #e8c873; white-space: nowrap; }
.mh-nvm-body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 6px 16px calc(max(16px, env(safe-area-inset-bottom)) + 12px); }
.mh-nvm-lane { margin: 12px 0 2px; padding: 2px 10px; border-left: 3px solid var(--c, #b8913a); font-size: 11px; font-weight: 900; color: var(--c, #e8c873); letter-spacing: .08em; }
/* 章・編の札(押すと中の分かれ道が開く) */
.mh-nvm-chap { position: relative; display: flex; align-items: center; gap: 6px; min-height: 52px; margin-top: 6px; padding: 3px 8px 3px 10px; border-radius: 12px; background: rgba(20,33,74,.6); border: 1px solid #2b3658; }
.mh-nvm-chap::before { content: ""; position: absolute; left: 0; top: 9px; bottom: 9px; width: 4px; border-radius: 2px; background: var(--c, #e8c873); }
.mh-nvm-chap[data-open] { border-color: color-mix(in srgb, var(--c, #e8c873) 55%, transparent); }
.mh-nvm-fold { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; min-height: 44px; text-align: left; color: inherit; }
.mh-nvm-fold:disabled { cursor: default; }
.mh-nvm-chev { flex: none; width: 12px; text-align: center; font-size: 12px; color: #9fb0d8; }
.mh-nvm-door { flex: none; width: 52px; height: 32px; border-radius: 16px 16px 3px 3px; background: linear-gradient(#6b4423, #3e2612); border: 2px solid #e8c873; display: grid; place-items: center; font-size: 10.5px; font-weight: 900; color: #e8c873; }
.mh-nvm-cname { min-width: 0; flex: 1; font-size: 14.5px; font-weight: 900; line-height: 1.3; }
.mh-nvm-cnt { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-top: 3px; font-size: 12px; font-weight: 700; color: #9fb0d8; }
.mh-nvm-bar { display: inline-block; width: 48px; height: 5px; border-radius: 3px; background: #2b3658; overflow: hidden; }
.mh-nvm-bar > i { display: block; height: 100%; background: var(--c, #e8c873); }
.mh-nvm-dots { display: inline-flex; flex-wrap: wrap; gap: 3px; }
.mh-nvm-dots > i { width: 9px; height: 9px; border-radius: 50%; background: var(--k); box-shadow: 0 0 4px var(--k); }
.mh-nvm-lock { display: flex; align-items: center; gap: 8px; margin-top: 8px; min-height: 44px; padding: 8px 12px; border-radius: 12px; border: 1px dashed #3a4670; color: #66739a; font-size: 12.5px; font-weight: 800; }
.mh-nvm-lock small { margin-left: auto; font-size: 12px; font-weight: 700; }
/* 開いた章の中の分かれ道 */
.mh-nvm-in { margin: 2px 0 4px 18px; padding: 2px 0 2px 12px; border-left: 2px solid #3a4670; }
.mh-nvm-it { position: relative; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 2px 0; }
.mh-nvm-mk { flex: none; width: 26px; height: 26px; display: grid; place-items: center; font-size: 12px; font-weight: 900; }
.mh-nvm-mk[data-k="action"] { transform: rotate(45deg) scale(.86); background: #7a1f28; border: 2px solid #f0a0a0; border-radius: 4px; }
.mh-nvm-mk[data-k="action"] > span { transform: rotate(-45deg); }
.mh-nvm-mk[data-k="present"] { border-radius: 50%; background: #173a2a; border: 2px solid #8fd6a8; }
.mh-nvm-mk[data-k="person"] { border-radius: 6px; background: #3a2a5a; border: 2px solid #c7b2ff; }
.mh-nvm-mk[data-k="detour"] { border-radius: 4px; background: #1d2a44; border: 2px dashed #9fb4e0; color: #cfdcff; }
.mh-nvm-it[data-dark] .mh-nvm-mk { background: #1a2342; border-color: #3a4670; color: #5d6a90; }
.mh-nvm-it[data-now] .mh-nvm-mk { box-shadow: 0 0 0 3px #fff, 0 0 16px 4px rgba(255,90,90,.9); }
.mh-nvm-lab { min-width: 0; flex: 1; font-size: 14px; font-weight: 800; line-height: 1.35; }
.mh-nvm-lab small { display: block; font-size: 12px; font-weight: 600; color: #9fb0d8; }
.mh-nvm-it[data-dark] .mh-nvm-lab { color: #8290b8; }
.mh-nvm-it[data-dark] .mh-nvm-lab small { color: #66739a; }
/* 読み直しの↺: 見た目は32pxのまま、押せる範囲を44pxに広げる(総点検 AT-2611E-376) */
.mh-nvm-redo::after { content: ""; position: absolute; inset: -6px; }
.mh-nvm-redo { position: relative; flex: none; min-width: 32px; height: 32px; padding: 0 9px; border-radius: 16px; border: 1px solid #b8913a; color: #e8c873; background: rgba(232,200,115,.08); display: inline-flex; align-items: center; gap: 2px; font-size: 11px; font-weight: 900; white-space: nowrap; }
.mh-nvm-redo b { font-size: 14px; }
.mh-nvm-redo[data-chapter] { background: rgba(232,200,115,.16); } /* 章の頭から(総点検 AT-2611E-374) */
.mh-nvm-now { flex: none; padding: 3px 8px; font-size: 10px; font-weight: 900; color: #fff; background: #c8323c; border-radius: 3px; box-shadow: 0 0 0 2px #fff, 0 0 14px rgba(255,80,80,.9); white-space: nowrap; }
/* 結末の札: 色は「綴じた結末」と同じ種類の色。押せる札だけ ↺ 付きで明るく */
.mh-nvm-ends-list { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 0 6px 34px; }
.mh-nvm-chap + .mh-nvm-ends-list, .mh-nvm-in > .mh-nvm-ends-list:first-child { padding-top: 6px; }
.mh-nvm-orn { position: relative; max-width: 100%; padding: 5px 10px 5px 22px; border-radius: 13px; font-size: 12.5px; font-weight: 800; line-height: 1.3; text-align: left; background: linear-gradient(135deg, var(--kl, #a8333d), var(--kd, #4a0f15)); border: 1px solid var(--kl, #f0a0a0); color: #fff; }
.mh-nvm-orn::before { content: ""; position: absolute; left: 7px; top: 50%; width: 10px; height: 10px; margin-top: -5px; border-radius: 50%; background: var(--k, #c8323c); box-shadow: 0 0 0 1px rgba(255,255,255,.55), 0 0 6px var(--k, #c8323c); }
.mh-nvm-orn small { display: block; font-size: 11.5px; font-weight: 700; color: rgba(255,255,255,.82); }
.mh-nvm-orn[data-still] { opacity: .62; }
/* まだ見ていない札も紺に溶けないように(総点検 AT-2611E-386) */
.mh-nvm-orn[data-unseen] { background: #1b2546; border-color: #5a6893; border-style: dashed; color: #9aa7cc; }
.mh-nvm-orn[data-unseen]::before { background: #2a3456; box-shadow: none; }
.mh-nvm-orn[data-unseen] small { color: #7f8cb3; }
.mh-nvm-foot { margin-top: 16px; padding: 10px 12px; border-radius: 12px; border: 1px solid #3a4670; font-size: 12.5px; color: #9fb0d8; line-height: 1.6; background: rgba(20,33,74,.6); }
.mh-nvm-sheet { position: absolute; inset: 0; z-index: 2; display: flex; align-items: flex-end; background: rgba(5,8,20,.55); }
.mh-nvm-panel { width: 100%; padding: 16px 16px calc(max(16px, env(safe-area-inset-bottom)) + 6px); border-radius: 18px 18px 0 0; background: linear-gradient(#18244d, #0d1634); border-top: 2px solid #e8c873; box-shadow: 0 -10px 30px rgba(0,0,0,.5); }
.mh-nvm-panel h3 { font-size: 15px; font-weight: 900; color: #e8c873; }
.mh-nvm-q { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(120,20,30,.35); box-shadow: 0 0 0 1px rgba(232,120,120,.6); font-size: 13px; font-weight: 800; line-height: 1.5; }
.mh-nvm-panel ul { margin-top: 10px; font-size: 13px; line-height: 1.7; color: #d9e2ff; }
.mh-nvm-btn { display: block; width: 100%; margin-top: 10px; padding: 12px 0; text-align: center; border-radius: 12px; font-weight: 900; font-size: 15px; }
.mh-nvm-btn[data-main] { background: linear-gradient(#e8c873, #b8913a); color: #2a1a05; }
.mh-nvm-btn[data-sub] { border: 1px solid #b8913a; color: #e8c873; }
/* 見方の切り替え(まだの結末へ/時系列・2026-12-01) */
.mh-nvm-view { flex: 1; min-width: 0; min-height: 44px; border-radius: 12px; font-size: 14px; font-weight: 900; border: 1px solid #5a6893; color: #cfdcff; background: rgba(20,33,74,.6); white-space: nowrap; }
.mh-nvm-view[data-on] { background: #eef3ff; color: #0b1430; border-color: #eef3ff; }
.mh-nvm-view em { display: inline-block; margin-left: 6px; padding: 0 7px; border-radius: 999px; font-style: normal; font-size: 12px; background: #c8323c; color: #fff; vertical-align: 1px; }
.mh-nvm-left { display: inline-block; flex: none; margin-left: 6px; padding: 1px 8px; border-radius: 999px; font-size: 12px; font-weight: 900; color: #fff; background: #c8323c; box-shadow: 0 0 8px rgba(255,80,80,.55); vertical-align: 2px; white-space: nowrap; }
.mh-nvm-todo-lead { margin: 6px 0 4px; font-size: 13px; line-height: 1.6; color: #cfdcff; }
.mh-nvm-tg { margin-top: 8px; border-radius: 12px; background: rgba(20,33,74,.6); border: 1px solid #2b3658; }
.mh-nvm-tg[data-open] { border-color: #5a6893; }
.mh-nvm-tg-h { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 52px; padding: 6px 12px; text-align: left; color: inherit; }
.mh-nvm-tg-n { flex: 1; min-width: 0; font-size: 15px; font-weight: 900; color: #e8c873; }
.mh-nvm-tg-n small { display: block; font-size: 13px; color: #eef3ff; }
.mh-nvm-lock[data-xmas-novel-map-todo-unread], .mh-nvm-lock[data-xmas-novel-map-todo-veiled] { flex-direction: column; align-items: flex-start; gap: 2px; color: #9fb0d8; font-size: 13.5px; }
.mh-nvm-lock[data-xmas-novel-map-todo-unread] small, .mh-nvm-lock[data-xmas-novel-map-todo-veiled] small { margin-left: 0; }
.mh-nvm-tg-c { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.mh-nvm-tg-l { font-size: 12px; font-weight: 800; color: #d9c9a5; }
.mh-nvm-tg-in { padding: 0 10px 10px; display: flex; flex-direction: column; gap: 8px; }
.mh-nvm-todo { position: relative; display: flex; flex-direction: column; gap: 2px; width: 100%; min-height: 56px; padding: 8px 12px 8px 16px; border-radius: 10px; text-align: left; color: #eef3ff; background: #1b2546; border: 1px solid #3a4670; }
.mh-nvm-todo::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 6px; border-radius: 10px 0 0 10px; background: var(--k, #c8323c); }
.mh-nvm-todo:active { transform: translateY(1px); }
.mh-nvm-todo-k { font-size: 12px; font-weight: 800; color: #d9c9a5; }
.mh-nvm-todo-p { font-size: 14px; font-weight: 900; line-height: 1.4; }
.mh-nvm-todo-go { align-self: flex-end; margin-top: 2px; padding: 3px 10px; border-radius: 999px; border: 1px solid #e8c873; color: #e8c873; font-size: 12.5px; font-weight: 900; }
.mh-nvm-todo-s { display: block; font-size: 12px; font-weight: 700; color: #9fb0d8; }
.mh-nvm-todo-c { font-size: 12.5px; font-weight: 800; color: #e7c66a; }
.mh-nvm-todo[data-locked] { background: #151c36; }
.mh-nvm-todo[data-locked] .mh-nvm-todo-p { color: #b4c2e4; }
.mh-nvm-orn[data-xmas-novel-map-todo] { cursor: pointer; border-color: #e8c873; color: #eef3ff; }
.mh-nvm-orn[data-xmas-novel-map-todo] small { color: #e8c873; }
.mh-nvm-way-k { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 900; color: #fff; background: var(--k, #9a3434); }
.mh-nvm-panel h3 { margin-top: 6px; }
.mh-nvm-way { margin: 10px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
.mh-nvm-way li { position: relative; padding: 8px 10px 8px 38px; border-radius: 10px; background: rgba(20,33,74,.85); border: 1px solid #3a4670; font-size: 14px; font-weight: 800; line-height: 1.5; }
.mh-nvm-way li::before { content: attr(data-step); position: absolute; left: 10px; top: 9px; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 900; color: #0b1430; background: #e8c873; }
.mh-nvm-way li b { display: block; font-size: 12px; color: #9fb0d8; }
.mh-nvm-need { display: block; }
.mh-nvm-need[data-ok] { color: #8fd6a8; }
.mh-nvm-need[data-split] { color: #f0d9a8; }
.mh-nvm-need i { display: inline-block; width: 8px; height: 14px; margin-right: 4px; background: var(--rb); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 75%, 0 100%); vertical-align: -2px; }
.mh-nvm-more { margin-top: 10px; padding: 8px 10px; border-radius: 10px; border: 1px dashed #e8c873; font-size: 14px; line-height: 1.6; }
.mh-nvm-more b { display: block; font-size: 12px; color: #e8c873; }
.mh-nvm-way-why { margin-top: 10px; font-size: 13px; font-weight: 800; line-height: 1.6; color: #e7c66a; }
.mh-nvm-panel[data-xmas-novel-map-way] { max-height: 92%; overflow-y: auto; overscroll-behavior: contain; }
.mh-nvm-guide { margin-top: 12px; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(127,224,184,.55); background: rgba(10,40,32,.55); }
.mh-nvm-guide > b { display: block; font-size: 15px; font-weight: 900; color: #7fe0b8; }
.mh-nvm-guide > p { margin-top: 4px; font-size: 13px; font-weight: 700; line-height: 1.6; color: #e9e1c8; }
.mh-nvm-guide > p.mh-nvm-guide-s { font-size: 12px; color: #b9c8bf; }
.mh-nvm-guide-p { margin-top: 6px; font-size: 16px; font-weight: 900; color: #f3dc8a; }
.mh-nvm-guide-p small { display: block; font-size: 12px; font-weight: 700; color: #c9d4c9; }
.mh-nvm-guide[data-loading] { font-size: 13px; font-weight: 700; color: #b9c8bf; }
/* 横向き: 題・派・いまここを1行に詰めて、中身を広く見せる */
@media (orientation: landscape) and (max-height: 500px) {
  .mh-nvm-body, .mh-nvm-head { padding-left: max(16px, env(safe-area-inset-left)); padding-right: max(16px, env(safe-area-inset-right)); }
  .mh-nvm-head { padding-top: calc(max(6px, env(safe-area-inset-top)) + 2px); }
  .mh-nvm-top { flex-direction: row; align-items: center; }
  .mh-nvm-ttl { display: contents; }
  .mh-nvm-ttl h2 { order: 1; } .mh-nvm-ttl .mh-nvm-ends { order: 2; }
  .mh-nvm-row { order: 3; flex: 1; min-width: 0; }
  .mh-nvm-help-btn { order: 4; } .mh-nvm-x { order: 5; margin-left: 0; }
  .mh-nvm-tab { flex: 0 1 140px; }
  .mh-nvm-panel { max-width: 560px; margin: 0 auto; border-radius: 18px 18px 0 0; }
}
`;
const XMAS_NOVEL_MAP_SIDES = [{
  v: 1,
  label: 'あつ派'
}, {
  v: 2,
  label: 'ソラシド派'
}];
const XMAS_NOVEL_MAP_LANES = [{
  id: 'main',
  chapters: ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7']
}, {
  id: 'true',
  name: '真相への道',
  chapters: ['C8', 'C9']
}, {
  id: 'late',
  name: '当てられなかった道',
  chapters: ['C10', 'C11']
}];
const XMAS_NOVEL_MAP_ARC_NAMES = Object.freeze({
  'RW-1': '仮面のワルツ',
  'HJ-1': '十三番目の客',
  'TK-1': '壁の中の宝の地図',
  'YL-1': '鳴りやまない鐘',
  'WP-1': '次の頁',
  'PD-1': 'ドラの編「何も見てない」',
  'PM-1': 'みゅあの編「編みかけの夜」',
  'PK-1': 'ききの編「見張りのノート」',
  'PE-1': 'えるびんの編「写真の影」',
  'PO-1': 'ももすけの編「窓の外の影」',
  'PQ-1': 'きゅうこの編「十三分」',
  'IF1-1': 'もしもの道「離れない」',
  'IF3-1': 'もしもの道「13分」'
});
let xmasNovelMapModelCache = null;
const xmasNovelMapModel = script => {
  if (xmasNovelMapModelCache && xmasNovelMapModelCache.script === script) return xmasNovelMapModelCache.model;
  const scenes = xmasNovelScenes(script);
  const order = {};
  scenes.forEach((s, i) => {
    order[s.id] = i;
  });
  const laneChapters = new Set(XMAS_NOVEL_MAP_LANES.flatMap(l => l.chapters));
  const endInfo = {};
  scenes.forEach(s => {
    if (s.ending && s.ending.id && !endInfo[s.ending.id]) endInfo[s.ending.id] = s.ending;
  });
  const endsOf = (q, chId) => {
    const tos = [];
    (q.options || []).forEach(o => {
      if (o && o.to) tos.push(o.to);
    });
    Object.values(q.route || {}).forEach(t => {
      if (typeof t === 'string') tos.push(t);
    });
    const out = [];
    [...tos].forEach(to => {
      const base = xmasNovelSceneBase(to);
      scenes.forEach(x => {
        if (x.id !== to && xmasNovelSceneBase(x.id) === base && !tos.includes(x.id)) tos.push(x.id);
      });
    });
    tos.forEach(to => {
      const sc = xmasNovelSceneById(script, to) || ((typeof xmasNovelFindRow === 'function' ? xmasNovelFindRow(script, to) : null) || {}).scene || null;
      if (!sc || sc.chapter !== chId && laneChapters.has(sc.chapter)) return;
      const e = typeof xmasNovelEndingAheadPass === 'function' ? xmasNovelEndingAheadPass(script, to) : xmasNovelEndingAhead(script, to);
      if (e && !out.includes(e)) out.push(e);
    });
    return out;
  };
  const chapters = {};
  xmasNovelChapters(script).forEach(ch => {
    const scs = scenes.filter(s => s.chapter === ch.id && !(s.ending && s.ending.id));
    const nodes = [];
    scs.forEach(s => (s.rows || []).forEach((r, idx) => {
      if (r && r.t === 'q') nodes.push({
        id: r.id,
        q: r,
        scene: s.id,
        idx,
        pos: order[s.id] * 10000 + idx,
        ends: endsOf(r, ch.id)
      });
    }));
    chapters[ch.id] = {
      ch,
      scenes: scs.map(s => s.id),
      keys: new Set(scs.flatMap(s => (s.rows || []).filter(r => r && r.k).map(r => r.k))),
      nodes
    };
  });
  const arcs = [];
  const endNodes = chapters.END && chapters.END.nodes || [];
  XMAS_NOVEL_MAP_LANES.forEach(lane => lane.chapters.forEach(chId => (chapters[chId] && chapters[chId].nodes || []).forEach(n => {
    (n.q.options || []).forEach(o => {
      const first = o && o.to ? xmasNovelSceneById(script, o.to) : null;
      if (!first || first.chapter !== 'END' || arcs.some(x => x.id === first.id)) return;
      const seen = new Set();
      const todo = [first.id];
      const ends = [];
      while (todo.length && seen.size < 200) {
        const sc = xmasNovelSceneById(script, todo.shift());
        if (!sc || sc.chapter !== 'END' || seen.has(sc.id)) continue;
        seen.add(sc.id);
        if (sc.ending && sc.ending.id) {
          if (!ends.includes(sc.ending.id)) ends.push(sc.ending.id);
          continue;
        }
        if (typeof sc.next === 'string') todo.push(sc.next);
        (sc.rows || []).forEach(r => {
          if (r && r.t === 'q') {
            (r.options || []).forEach(x => {
              if (x && x.to) todo.push(x.to);
            });
            Object.values(r.route || {}).forEach(t => {
              if (typeof t === 'string') todo.push(t);
            });
          }
        });
      }
      const nodes = endNodes.filter(x => seen.has(x.scene));
      if (!nodes.length && !ends.some(e => endInfo[e] && (endInfo[e].kind === 'ifroute' || endInfo[e].kind === 'pov'))) return;
      const inNodes = new Set(nodes.flatMap(x => x.ends));
      arcs.push({
        id: first.id,
        from: n.id,
        fromCh: chId,
        title: XMAS_NOVEL_MAP_ARC_NAMES[first.id] || first.title || '',
        scenes: [...seen],
        keys: new Set([...seen].flatMap(id => ((xmasNovelSceneById(script, id) || {}).rows || []).filter(r => r && r.k).map(r => r.k))),
        nodes,
        ends: ends.filter(e => !inNodes.has(e))
      });
    });
  })));
  const arcEnds = new Set(arcs.flatMap(x => x.ends));
  const model = {
    chapters,
    order,
    endInfo,
    endTotal: Object.keys(endInfo).length,
    arcs,
    arcEnds
  };
  xmasNovelMapModelCache = {
    script,
    model
  };
  return model;
};
const xmasNovelJumpOf = (script, save, route, target, side) => {
  if (!script || !save || !target) return null;
  const model = xmasNovelMapModel(script);
  const at = route && route.at || {};
  const endings = Array.isArray(save.endings) ? save.endings : [];
  const sides = [side === 2 ? 2 : 1, side === 2 ? 1 : 2, 0];
  const recOf = qid => {
    if (qid === 'A1') return at['A1|0'] || null;
    for (const v of sides) {
      if (at[`${qid}|${v}`]) return at[`${qid}|${v}`];
    }
    return null;
  };
  const allNodes = [...Object.values(model.chapters).flatMap(c => c.nodes), ...model.arcs.flatMap(a => a.nodes)];
  const nodeOf = qid => allNodes.find(n => n.id === qid) || null;
  if (target.node) {
    const c = recOf(target.node);
    return c ? {
      cur: c,
      node: nodeOf(target.node)
    } : null;
  }
  if (target.chapter) {
    const c = model.chapters[target.chapter];
    if (!c) return null;
    if (c.ch.past) {
      const f = endings.includes('END-G') ? xmasNovelScenes(script).find(x => x.chapter === c.ch.id) : null;
      return f ? {
        cur: {
          ...xmasNovelFreshCur(script),
          scene: f.id
        }
      } : null;
    }
    const snap = save.snaps && save.snaps[c.ch.id];
    const snapSide = snap && snap.flags && Number.isFinite(snap.flags.f_A1) ? snap.flags.f_A1 : 0;
    if (snap && (!snapSide || snapSide === side || c.ch.id === 'C0' || c.ch.id === 'C1')) return {
      cur: {
        ...snap,
        idx: 0
      }
    };
    const n = c.nodes.find(x => recOf(x.id));
    return n ? {
      cur: recOf(n.id),
      node: n
    } : snap ? {
      cur: {
        ...snap,
        idx: 0
      }
    } : null;
  }
  if (target.arc) {
    const a = model.arcs.find(x => x.id === target.arc);
    if (!a) return null;
    const c = recOf(a.from);
    return c ? {
      cur: c,
      node: nodeOf(a.from)
    } : null;
  }
  if (target.end) {
    const e = target.end;
    if (!endings.includes(e)) return null;
    const hits = allNodes.filter(n => n.ends.includes(e));
    for (const n of hits) {
      const c = recOf(n.id);
      if (c) return {
        cur: c,
        node: n
      };
    }
    const a = model.arcs.find(x => x.ends.includes(e));
    if (a) {
      const n = [...a.nodes].reverse().find(x => recOf(x.id));
      if (n) return {
        cur: recOf(n.id),
        node: n
      };
      const c = recOf(a.from);
      if (c) return {
        cur: c,
        node: nodeOf(a.from)
      };
    }
    return null;
  }
  return null;
};
const XMAS_NOVEL_MAP_REACH_BUDGET = 30000;
const xmasNovelMapReachMemo = new Map();
const xmasNovelMapMemo = (key, fn) => {
  if (xmasNovelMapReachMemo.has(key)) return xmasNovelMapReachMemo.get(key);
  const v = fn();
  if (xmasNovelMapReachMemo.size > 400) xmasNovelMapReachMemo.clear();
  xmasNovelMapReachMemo.set(key, v);
  return v;
};
const xmasNovelMapSeenKey = seen => `${(seen.endings || []).join(',')}#${(seen.read || []).length}`;
const xmasNovelMapCanReach = (script, seen, cur, endId) => {
  if (!cur || !cur.scene || typeof xmasNovelGuideSearch !== 'function') return null;
  return xmasNovelMapMemo(`r|${endId}|${xmasNovelMapSeenKey(seen)}|${JSON.stringify([cur.scene, cur.idx, cur.flags, cur.ans, cur.clues, cur.panel])}`, () => xmasNovelMapCanReach0(script, seen, cur, endId));
};
const xmasNovelMapCanReach0 = (script, seen, cur, endId) => {
  try {
    const r = xmasNovelGuideSearch(script, seen, endId, {
      starts: [cur],
      jump: true,
      budget: XMAS_NOVEL_MAP_REACH_BUDGET
    });
    if (r && r.path) return true;
    const r2 = xmasNovelGuideSearch(script, seen, endId, {
      starts: [cur],
      jump: false,
      budget: XMAS_NOVEL_MAP_REACH_BUDGET
    });
    return !!(r2 && r2.path);
  } catch (e) {
    return null;
  }
};
const xmasNovelMapWayJump = (script, save, route, endId, side) => {
  if (!script || !save || !endId) return null;
  const model = xmasNovelMapModel(script);
  const seen = typeof xmasNovelSeenOf === 'function' ? xmasNovelSeenOf(save) : {
    endings: save.endings || [],
    read: save.read || []
  };
  const allNodes = [...Object.values(model.chapters).flatMap(c => c.nodes), ...model.arcs.flatMap(a => a.nodes)];
  const hits = allNodes.filter(n => n.ends.includes(endId));
  const chOfScene = id => {
    const sc = xmasNovelSceneById(script, id);
    return sc ? sc.chapter : null;
  };
  const cands = [];
  hits.forEach(n => {
    const j = xmasNovelJumpOf(script, save, route, {
      node: n.id
    }, side);
    if (j) cands.push({
      jump: j,
      node: n,
      kind: 'node',
      key: `node:${n.id}`
    });
  });
  const arc = model.arcs.find(x => x.ends.includes(endId) || x.nodes.some(n => n.ends.includes(endId)));
  if (arc) {
    const j = xmasNovelJumpOf(script, save, route, {
      arc: arc.id
    }, side);
    if (j) cands.push({
      jump: j,
      node: j.node || null,
      kind: 'arc',
      arc,
      key: `arc:${arc.id}`
    });
  }
  const gate = typeof xmasNovelEndsGateOf === 'function' ? xmasNovelEndsGateOf(script)[endId] || null : null;
  const cid = gate && gate.scene ? gate.scene.chapter : null;
  if (cid && model.chapters[cid]) {
    const j = xmasNovelJumpOf(script, save, route, {
      chapter: cid
    }, side);
    if (j) cands.push({
      jump: j,
      node: j.node || null,
      kind: 'chapter',
      chapter: cid,
      key: `chapter:${cid}`
    });
  }
  let unsure = false;
  for (const c of cands) {
    const ok = xmasNovelMapCanReach(script, seen, c.jump.cur, endId);
    if (ok) return {
      ...c,
      filled: false
    };
    if (ok === null) unsure = true;
  }
  if (unsure && cands.length) return {
    ...cands[0],
    filled: false
  };
  let found = null;
  if (typeof xmasNovelGuideFind === 'function') found = xmasNovelMapMemo(`f|${endId}|${xmasNovelMapSeenKey(seen)}`, () => {
    try {
      return xmasNovelGuideFind(script, seen, endId);
    } catch (e) {
      return null;
    }
  });
  if (found && found.path) {
    const path = found.path;
    const hitIds = new Set(hits.map(n => n.id));
    let at = -1;
    for (let i = path.length - 1; i >= 0; i -= 1) {
      if (hitIds.has(path[i].q)) {
        at = i;
        break;
      }
    }
    if (at < 0 && arc) at = path.findIndex(p => p.q === arc.from);
    if (at < 0) at = path.findIndex(p => !p.def);
    if (at < 0 && path.length) at = path.length - 1;
    const norm = c => typeof xmasNovelNormalizeCur === 'function' ? xmasNovelNormalizeCur(c, script) || c : c;
    if (at >= 0) {
      const node = allNodes.find(n => n.id === path[at].q) || null;
      const cur = norm({
        ...path[at].cur
      });
      return {
        jump: {
          cur,
          node
        },
        node,
        kind: node ? 'node' : 'start',
        chapter: chOfScene(cur.scene),
        filled: true,
        key: `fill:${path[at].q}`
      };
    }
    if (found.start) {
      const cur = norm({
        ...found.start,
        idx: 0
      });
      return {
        jump: {
          cur
        },
        node: null,
        kind: 'start',
        chapter: chOfScene(cur.scene),
        filled: true,
        key: `fill:${cur.scene}`
      };
    }
  }
  return cands.length ? {
    ...cands[0],
    filled: false
  } : null;
};
const xmasNovelMapReadQ = save => {
  const out = new Set();
  (save && Array.isArray(save.read) ? save.read : []).forEach(k => {
    if (typeof k === 'string') {
      const i = k.lastIndexOf(':');
      if (i >= 0) out.add(k.slice(i + 1));
    }
  });
  return out;
};
const xmasNovelMapSidesPlayed = (save, route) => {
  const out = new Set();
  const add = c => {
    const v = c && c.flags && Number.isFinite(c.flags.f_A1) ? c.flags.f_A1 : 0;
    if (v === 1 || v === 2) out.add(v);
  };
  add(save && save.cur);
  Object.values(save && save.snaps && typeof save.snaps === 'object' ? save.snaps : {}).forEach(add);
  Object.keys(route && route.at || {}).forEach(k => {
    const m = /\|([12])$/.exec(k);
    if (m) out.add(Number(m[1]));
  });
  return out;
};
const xmasNovelMapNum = label => {
  const m = String(label || '').match(/[①-⑨]/);
  return m ? m[0] : '';
};
const XMAS_NOVEL_MAP_TIMES = Object.freeze({
  C0: {
    day: '11月の終わり',
    t: ''
  },
  C1: {
    day: '12月18日',
    t: '15時〜'
  },
  C2: {
    day: '12月19日',
    t: '夜'
  },
  C3: {
    day: '12月20日',
    t: '朝'
  },
  C4: {
    day: '12月20日',
    t: '夜遅く'
  },
  C5: {
    day: '12月21日',
    t: '昼'
  },
  C6: {
    day: '12月22日',
    t: '朝'
  },
  C7: {
    day: '12月23日',
    t: ''
  },
  C8: {
    day: '12月23日',
    t: '夜'
  },
  C9: {
    day: '12月24日',
    t: '0時'
  },
  C10: {
    day: '12月24日',
    t: '朝'
  },
  C11: {
    day: '12月25日ごろ',
    t: ''
  },
  C12: {
    day: '12年前の12月24日',
    t: ''
  }
});
const XMAS_NOVEL_MAP_RAIL = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'];
const XMAS_NOVEL_MAP_TONE = Object.freeze({
  main: '#e8c873',
  late: '#7fb8e6',
  arc: '#c7a0d8',
  past: '#c9b28a'
});
const XMAS_NOVEL_MAP_TIME_RE = /^(?:(その夜遅く|夜遅く)|(?:その|次の)?(夜通し|真夜中|夜明け|夜|朝|昼|夕方)|次の日の(朝|昼|夕方|夜)|(\d{1,2}時(?:\d{1,2}分)?(?:すぎ)?))[。、]/;
let xmasNovelMapTimeCache = null;
const xmasNovelMapSceneTimes = script => {
  if (xmasNovelMapTimeCache && xmasNovelMapTimeCache.script === script) return xmasNovelMapTimeCache.map;
  const map = {};
  const last = {};
  xmasNovelScenes(script).forEach(s => {
    const base = XMAS_NOVEL_MAP_TIMES[s.chapter];
    if (!base) return;
    let t = last[s.chapter] !== undefined ? last[s.chapter] : base.t;
    const b = (s.rows || []).find(r => r && r.t === 'band' && XMAS_NOVEL_MAP_TIME_RE.test(String(r.x || '')));
    if (b) {
      const m = String(b.x).match(XMAS_NOVEL_MAP_TIME_RE);
      t = m[1] ? '夜遅く' : m[2] || m[3] || m[4] || t;
    }
    map[s.id] = t;
    last[s.chapter] = t;
  });
  xmasNovelMapTimeCache = {
    script,
    map
  };
  return map;
};
const xmasNovelMapEndStyle = info => {
  try {
    const kind = typeof xmasNovelEndsKindOf === 'function' ? xmasNovelEndsKindOf(info || {}) : info && info.kind || 'normal';
    const tone = typeof xmasNovelEndsToneOf === 'function' ? xmasNovelEndsToneOf(kind) : '#9a3434';
    if (typeof xmasNovelEndsShade !== 'function') return {
      '--k': tone
    };
    return {
      '--k': tone,
      '--kd': xmasNovelEndsShade(tone, -0.55),
      '--kl': xmasNovelEndsShade(tone, 0.12)
    };
  } catch (e) {
    return {};
  }
};
const xmasNovelMapTodo = (script, save) => {
  const endings = save && Array.isArray(save.endings) ? save.endings : [];
  const read = save && Array.isArray(save.read) ? save.read : [];
  const ok = typeof xmasNovelEndsShelves === 'function' && typeof xmasNovelEndsChapterOf === 'function' && typeof xmasNovelEndsGateOf === 'function';
  if (!ok) return {
    groups: [],
    veiled: 0,
    unread: 0,
    total: 0
  };
  const afterG = endings.includes('END-G');
  const owned = typeof xmasNovelBookmarks === 'function' ? xmasNovelBookmarks(endings) : [];
  const chOf = xmasNovelEndsChapterOf(script);
  const gates = xmasNovelEndsGateOf(script);
  const model = xmasNovelMapModel(script);
  const readSet = new Set(read);
  const chRead = ch => {
    if (!ch) return false;
    if (ch.past) return endings.includes('END-G');
    const c = model.chapters[ch.id];
    return !!c && [...c.keys].some(k => readSet.has(k));
  };
  const groups = {};
  let veiled = 0;
  let unread = 0;
  xmasNovelEndsShelves(script).forEach(s => s.bundles.forEach(g => {
    const n = g.list.filter(e => endings.includes(e.id)).length;
    const veil = s.id !== 'main' && !afterG && n === 0;
    const bmHide = !!g.ribbon && n === 0 && !owned.includes(g.ribbon);
    g.list.forEach(e => {
      if (endings.includes(e.id)) return;
      if (veil) {
        veiled += 1;
        return;
      }
      const gate = gates[e.id] || null;
      const gch = gate && gate.scene ? xmasNovelChapters(script).find(c => c.id === gate.scene.chapter) : null;
      const ch = chOf[e.id] || gch || null;
      if (!chRead(ch)) {
        unread += 1;
        return;
      }
      const label = bmHide ? 'もしも' : g.ribbon ? g.label : e.label || g.label;
      const tone = bmHide ? typeof XMAS_NOVEL_ENDS_TONE === 'object' && XMAS_NOVEL_ENDS_TONE.ifroute || g.tone : g.tone;
      const lines = typeof xmasNovelEndsGateLines === 'function' ? xmasNovelEndsGateLines(script, gate, endings, owned) : [];
      const key = ch.id;
      if (!groups[key]) groups[key] = {
        ch,
        list: []
      };
      groups[key].list.push({
        e: e.id,
        label,
        tone,
        gate,
        lines,
        locked: lines.some(l => !l.ok)
      });
    });
  }));
  const order = ch => typeof xmasNovelEndsChOrder === 'function' ? xmasNovelEndsChOrder(ch) : 0;
  const list = Object.values(groups).sort((a, b) => order(a.ch) - order(b.ch));
  list.forEach(g => g.list.sort((a, b) => Number(a.locked) - Number(b.locked)));
  return {
    groups: list,
    veiled,
    unread,
    total: list.reduce((n, g) => n + g.list.length, 0)
  };
};
const XmasNovelMap = ({
  script,
  save,
  route,
  playerName,
  onRedo,
  onGuide,
  onBack,
  onClose
}) => {
  const model = xmasNovelMapModel(script);
  const times = xmasNovelMapSceneTimes(script);
  const curSide = save && save.cur && save.cur.flags && Number.isFinite(save.cur.flags.f_A1) ? save.cur.flags.f_A1 : 0;
  const [side, setSide] = useState(curSide === 2 ? 2 : 1);
  const [pick, setPick] = useState(null);
  const [help, setHelp] = useState(false);
  const todo = useMemo(() => xmasNovelMapTodo(script, save), [script, save]);
  const [view, setView] = useState(() => save && Array.isArray(save.endings) && save.endings.length && todo.total ? 'todo' : 'time');
  const [todoPick, setTodoPick] = useState(null);
  const [more, setMore] = useState(false);
  const pickWay = useMemo(() => todoPick ? xmasNovelMapWayJump(script, save, route, todoPick.e, side) : null, [todoPick, script, save, route, side]);
  const bodyRef = useRef(null);
  const jumpTo = (target, title) => {
    const j = xmasNovelJumpOf(script, save, route, target, side);
    if (j) setPick({
      title,
      q: j.node ? j.node.q : null,
      jump: j
    });
  };
  const read = useMemo(() => new Set(save && save.read || []), [save]);
  const endings = save && save.endings || [];
  const at = route && route.at || {};
  const keyOf = id => `${id}|${id === 'A1' ? 0 : side}`;
  const arcNode = n => model.arcs.some(x => x.nodes.includes(n));
  const readQ = useMemo(() => xmasNovelMapReadQ(save), [save]);
  const sidePlayed = useMemo(() => xmasNovelMapSidesPlayed(save, route), [save, route]);
  const nodeLit = n => !!at[keyOf(n.id)] || (readQ.has(n.id) || n.ends.some(e => endings.includes(e))) && (n.id === 'A1' || curSide === side || arcNode(n) || sidePlayed.has(side));
  const chEntered = c => [...c.keys].some(k => read.has(k));
  const chLit = c => {
    if (!c || !chEntered(c)) return false;
    if (c.ch.id === 'C0' || c.ch.id === 'C1' || curSide === side) return true;
    return c.nodes.some(nodeLit) || Object.keys(at).some(k => k.endsWith(`|${side}`) && c.scenes.includes(at[k].scene));
  };
  const now = (() => {
    const cur = save && save.cur;
    if (!cur || curSide && curSide !== side) return null;
    const sc = xmasNovelSceneById(script, cur.scene);
    if (!sc || !model.chapters[sc.chapter] || !XMAS_NOVEL_MAP_TIMES[sc.chapter]) return null;
    const p = (model.order[sc.id] || 0) * 10000 + (Number(cur.idx) || 0);
    const n = model.chapters[sc.chapter].nodes.find(x => x.pos >= p);
    return n ? {
      node: n.id,
      chapter: sc.chapter
    } : {
      chapter: sc.chapter
    };
  })();
  const seenCount = Object.keys(model.endInfo).filter(e => endings.includes(e)).length;
  const unreadAll = todo.total + todo.unread + todo.veiled;
  const pickedSnap = pick ? pick.jump.cur : null;
  const pickLead = pickedSnap && typeof xmasNovelLeadNameOf === 'function' ? xmasNovelLeadNameOf(pickedSnap) : '';
  const pickSplit = !!(pick && pick.q && typeof xmasNovelEndsSplitOf === 'function' && (xmasNovelEndsSplitOf(script).byQ[pick.q.id] || []).length);
  const chOfNode = n => {
    const sc = n ? xmasNovelSceneById(script, n.scene) : null;
    return sc ? model.chapters[sc.chapter] : null;
  };
  const nodeLabelOf = n => {
    const nodeCh = chOfNode(n);
    const q = n.q || {};
    const sameLabel = nodeCh ? nodeCh.nodes.filter(x => (x.q.label || '分かれ道') === (q.label || '分かれ道')) : [];
    const dupNo = sameLabel.length > 1 ? sameLabel.indexOf(n) + 1 : 0;
    return `${q.label || '分かれ道'}${dupNo > 0 ? `(${dupNo}つめ)` : ''}`;
  };
  const allNodes = useMemo(() => [...Object.values(model.chapters).flatMap(c => c.nodes), ...model.arcs.flatMap(a => a.nodes)], [model]);
  const todoWay = t => {
    const hits = allNodes.filter(n => n.ends.includes(t.e));
    const litHit = hits.find(nodeLit);
    for (const n of hits) {
      const j = xmasNovelJumpOf(script, save, route, {
        node: n.id
      }, side);
      if (j) {
        const c = chOfNode(n);
        return {
          node: n,
          label: nodeLabelOf(n),
          jump: j,
          go: `${c ? `${xmasNovelChapterLabel(c.ch)} ― ` : ''}${nodeLabelOf(n)}の直前から`
        };
      }
    }
    const a = model.arcs.find(x => x.ends.includes(t.e) || x.nodes.some(n => n.ends.includes(t.e)));
    if (a) {
      const j = xmasNovelJumpOf(script, save, route, {
        arc: a.id
      }, side);
      if (j) return {
        node: litHit || null,
        label: litHit ? nodeLabelOf(litHit) : '',
        jump: j,
        go: `${a.title}へ入る所から`
      };
    }
    const cid = t.gate && t.gate.scene ? t.gate.scene.chapter : null;
    const c = cid ? model.chapters[cid] : null;
    const j = c ? xmasNovelJumpOf(script, save, route, {
      chapter: c.ch.id
    }, side) : null;
    return {
      node: litHit || null,
      label: litHit ? nodeLabelOf(litHit) : '',
      jump: j,
      go: c ? `${xmasNovelChapterLabel(c.ch)}のはじめから` : ''
    };
  };
  const nodeProse = n => {
    if (!n) return '';
    const q = n.q || {};
    if (n.id === 'A1') return 'どちらの推理に乗るか決めるとき';
    if (q.kind === 'present') return '推理の問いに答えるとき';
    if (q.kind === 'person') return q.label ? `${q.label}で、誰かの名を挙げるとき` : '誰かの名を挙げるとき';
    return 'ある決断をするとき';
  };
  const splitOf = e => typeof xmasNovelEndsSplitFor === 'function' ? xmasNovelEndsSplitFor(script, e) : [];
  const todoOf = e => {
    for (const g of todo.groups) {
      const t = g.list.find(x => x.e === e);
      if (t) return t;
    }
    return null;
  };
  const openTodo = t => {
    setMore(false);
    setTodoPick(t);
  };
  const past = xmasNovelChapters(script).find(c => c.past);
  const pastOpen = endings.includes('END-G');
  const arcLit = arc => [...arc.keys].some(k => read.has(k));
  const [open, setOpen] = useState(() => {
    const o = new Set();
    if (now && now.chapter) o.add(now.chapter);
    return o;
  });
  const toggle = id => setOpen(o => {
    const n = new Set(o);
    if (n.has(id)) n.delete(id);else n.add(id);
    return n;
  });
  const endsOfNodes = nodes => [...new Set(nodes.flatMap(n => n.ends.filter(e => !model.arcEnds.has(e))))];
  const goNow = () => {
    if (!now) return;
    setOpen(o => {
      const n = new Set(o);
      n.add(now.chapter);
      if (now.chapter === 'C10' || now.chapter === 'C11') n.add('late');
      return n;
    });
    setTimeout(() => {
      try {
        const b = bodyRef.current;
        const el = b && b.querySelector('[data-xmas-novel-map-now]');
        if (el) {
          const top = el.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - b.clientHeight / 3;
          b.scrollTo({
            top: Math.max(0, top),
            behavior: 'smooth'
          });
        }
      } catch (e) {}
    }, 60);
  };
  const endCard = e => {
    const info = model.endInfo[e] || {};
    const seen = endings.includes(e);
    const good = info.kind === 'good' || info.kind === 'normal' || info.kind === 'extra';
    const can = seen && !!xmasNovelJumpOf(script, save, route, {
      end: e
    }, side);
    const kindLabel = info.label || (typeof XMAS_NOVEL_ENDING_KINDS === 'object' && XMAS_NOVEL_ENDING_KINDS[info.kind] || {}).label || 'エンド';
    const name = seen ? info.name || kindLabel : '？？？';
    const body = React.createElement(React.Fragment, null, xmasNovelWrap(name), React.createElement("small", null, seen ? `${kindLabel}${can ? ' ↺' : ''}` : 'まだ見ていない'));
    const style = seen ? xmasNovelMapEndStyle(info) : undefined;
    const t = !seen ? todoOf(e) : null;
    if (t) return React.createElement("button", {
      type: "button",
      key: e,
      className: "mh-nvm-orn",
      "data-xmas-novel-map-end": e,
      "data-xmas-novel-map-todo": e,
      "data-unseen": "",
      "data-locked": t.locked ? '' : undefined,
      "aria-label": `未読の頁(${t.label})への道しるべ`,
      onClick: () => openTodo(t)
    }, xmasNovelWrap('？？？'), React.createElement("small", null, t.locked ? '封じられた頁' : '道しるべを見る'));
    return can ? React.createElement("button", {
      type: "button",
      key: e,
      className: "mh-nvm-orn",
      style: style,
      "data-xmas-novel-map-end": e,
      "data-jump": "",
      "data-good": good ? '' : undefined,
      "aria-label": `${name}へ分かれる所から読み直す`,
      onClick: () => jumpTo({
        end: e
      }, `「${info.name || kindLabel}」へ分かれる所`)
    }, body) : React.createElement("div", {
      key: e,
      className: "mh-nvm-orn",
      style: style,
      "data-xmas-novel-map-end": e,
      "data-unseen": seen ? undefined : '',
      "data-still": seen ? '' : undefined,
      "data-good": seen && good ? '' : undefined
    }, body);
  };
  const dots = es => {
    const seen = es.filter(e => endings.includes(e));
    return seen.length ? React.createElement("span", {
      className: "mh-nvm-dots",
      "data-xmas-novel-map-dots": seen.length
    }, seen.map(e => React.createElement("i", {
      key: e,
      style: xmasNovelMapEndStyle(model.endInfo[e])
    }))) : null;
  };
  const nodeItem = (n, prevTime) => {
    const lit = nodeLit(n);
    const isNow = now && now.node === n.id;
    const canRedo = lit && !!xmasNovelJumpOf(script, save, route, {
      node: n.id
    }, side);
    const q = n.q;
    const first = save && save.first && save.first[n.id];
    const sub = !lit ? 'まだ読んでいない' : isNow ? '考え中' : q.kind === 'present' && first ? first.f ? '一発で正解' : '外して仲間が拾った' : n.id === 'A1' ? side === 2 ? 'ソラシド派' : 'あつ派' : '';
    const kind = n.id === 'A1' ? 'person' : q.detour ? 'detour' : q.kind;
    const nodeCh = chOfNode(n);
    const labelText = nodeLabelOf(n);
    const mark = kind === 'detour' ? '□' : kind === 'action' ? '◆' : kind === 'present' ? xmasNovelMapNum(q.label) || '？' : '✦';
    const es = lit ? n.ends.filter(e => !model.arcEnds.has(e)) : [];
    const tm = lit ? times[n.scene] || '' : '';
    return [...(tm && tm !== prevTime ? [React.createElement("div", {
      key: `tm-${n.id}`,
      className: "mh-nvm-tm",
      "data-xmas-novel-map-time": tm
    }, tm)] : []), React.createElement("div", {
      key: `q-${n.id}`,
      className: "mh-nvm-it",
      "data-xmas-novel-map-node": n.id,
      "data-dark": lit ? undefined : '',
      "data-now": isNow ? '' : undefined
    }, React.createElement("div", {
      className: "mh-nvm-mk",
      "data-k": kind
    }, React.createElement("span", null, lit ? mark : '？')), React.createElement("div", {
      className: "mh-nvm-lab"
    }, lit ? xmasNovelWrap(labelText) : '？？？', sub ? React.createElement("small", null, sub) : null), isNow && React.createElement("span", {
      className: "mh-nvm-now",
      "data-xmas-novel-map-now": true
    }, "いまここ"), canRedo && !isNow && React.createElement("button", {
      type: "button",
      className: "mh-nvm-redo",
      "data-xmas-novel-map-redo": n.id,
      "aria-label": "この選択の直前から読み直す",
      onClick: () => {
        jumpTo({
          node: n.id
        }, `${nodeCh ? `${xmasNovelChapterLabel(nodeCh.ch)} ― ` : ''}${labelText}`);
      }
    }, React.createElement("b", null, "↺"), "ここから")), ...(es.length ? [React.createElement("div", {
      key: `qe-${n.id}`,
      className: "mh-nvm-ends-list"
    }, es.map(endCard))] : [])];
  };
  const nodeList = nodes => {
    let prev = '';
    return nodes.flatMap(n => {
      const r = nodeItem(n, prev);
      if (nodeLit(n) && times[n.scene]) prev = times[n.scene];
      return r;
    });
  };
  const chapterCard = (c, tone) => {
    const label = xmasNovelChapterLabel(c.ch) || c.ch.label || '';
    const title = c.ch.past ? c.ch.title || label : xmasNovelChapterTitle(script, c.ch, save.read);
    const tm = (XMAS_NOVEL_MAP_TIMES[c.ch.id] || {}).t || '';
    const isNow = now && now.chapter === c.ch.id && !now.node;
    const opened = open.has(c.ch.id);
    const canJump = !!xmasNovelJumpOf(script, save, route, {
      chapter: c.ch.id
    }, side);
    const litNodes = c.nodes.filter(nodeLit).length;
    const es = endsOfNodes(c.nodes);
    const tg = todo.groups.find(g => g.ch && g.ch.id === c.ch.id);
    const left = tg ? tg.list.length : 0;
    return [React.createElement("div", {
      key: `ch-${c.ch.id}`,
      className: "mh-nvm-chap",
      style: {
        '--c': tone
      },
      "data-xmas-novel-map-chapter": c.ch.id,
      "data-open": opened ? '' : undefined
    }, React.createElement("button", {
      type: "button",
      className: "mh-nvm-fold",
      "data-xmas-novel-map-fold": c.ch.id,
      disabled: !c.nodes.length,
      onClick: () => toggle(c.ch.id),
      "aria-expanded": opened
    }, React.createElement("span", {
      className: "mh-nvm-chev",
      "aria-hidden": "true"
    }, c.nodes.length ? opened ? '▾' : '▸' : ''), React.createElement("div", {
      className: "mh-nvm-door"
    }, label), React.createElement("div", {
      className: "mh-nvm-cname"
    }, tm ? React.createElement("span", {
      className: "mh-nvm-ctm"
    }, tm) : null, xmasNovelWrap(title), left > 0 ? React.createElement("span", {
      className: "mh-nvm-left",
      "data-xmas-novel-map-left": left
    }, "未読 ", left) : null, c.nodes.length ? React.createElement("small", {
      className: "mh-nvm-cnt"
    }, React.createElement("span", {
      className: "mh-nvm-bar"
    }, React.createElement("i", {
      style: {
        width: `${Math.round(litNodes / c.nodes.length * 100)}%`
      }
    })), "分かれ道 ", litNodes, "/", c.nodes.length, dots(es)) : null)), isNow && React.createElement("span", {
      className: "mh-nvm-now",
      "data-xmas-novel-map-now": true
    }, "いまここ"), canJump && !isNow && React.createElement("button", {
      type: "button",
      className: "mh-nvm-redo",
      "data-xmas-novel-map-jump-chapter": c.ch.id,
      "data-chapter": "",
      "aria-label": `${label}のはじめから読み直す`,
      onClick: () => jumpTo({
        chapter: c.ch.id
      }, `${label}のはじめ`)
    }, React.createElement("b", null, "↺"), "頭から")), ...(opened ? [React.createElement("div", {
      key: `in-${c.ch.id}`,
      className: "mh-nvm-in"
    }, nodeList(c.nodes))] : [])];
  };
  const arcCard = arc => {
    const opened = open.has(arc.id);
    const canOpen = arc.nodes.length > 0 || arc.ends.length > 0;
    const es = [...arc.ends, ...endsOfNodes(arc.nodes)];
    return [React.createElement("div", {
      key: `arc-${arc.id}`,
      className: "mh-nvm-chap",
      style: {
        '--c': XMAS_NOVEL_MAP_TONE.arc
      },
      "data-xmas-novel-map-arc": arc.id,
      "data-open": opened ? '' : undefined
    }, React.createElement("button", {
      type: "button",
      className: "mh-nvm-fold",
      "data-xmas-novel-map-fold": arc.id,
      disabled: !canOpen,
      onClick: () => toggle(arc.id),
      "aria-expanded": opened
    }, React.createElement("span", {
      className: "mh-nvm-chev",
      "aria-hidden": "true"
    }, canOpen ? opened ? '▾' : '▸' : ''), React.createElement("div", {
      className: "mh-nvm-door"
    }, "編"), React.createElement("div", {
      className: "mh-nvm-cname"
    }, xmasNovelWrap(arc.title), dots(es) ? React.createElement("small", {
      className: "mh-nvm-cnt"
    }, dots(es)) : null)), xmasNovelJumpOf(script, save, route, {
      arc: arc.id
    }, side) && React.createElement("button", {
      type: "button",
      className: "mh-nvm-redo",
      "data-xmas-novel-map-jump-arc": arc.id,
      "data-chapter": "",
      "aria-label": "この編へ入る選択の直前から読み直す",
      onClick: () => jumpTo({
        arc: arc.id
      }, `${arc.title}へ入る所`)
    }, React.createElement("b", null, "↺"), "入る所から")), ...(opened ? [React.createElement("div", {
      key: `ain-${arc.id}`,
      className: "mh-nvm-in"
    }, arc.ends.length > 0 && React.createElement("div", {
      className: "mh-nvm-ends-list"
    }, arc.ends.map(endCard)), nodeList(arc.nodes))] : [])];
  };
  const branch = (id, name, tone, count, esAll, body) => {
    const opened = open.has(id);
    return [React.createElement("button", {
      type: "button",
      key: `br-${id}`,
      className: "mh-nvm-branch",
      style: {
        '--c': tone
      },
      "data-xmas-novel-map-lane": id,
      "data-xmas-novel-map-fold": id,
      "aria-expanded": opened,
      onClick: () => toggle(id)
    }, React.createElement("span", {
      className: "mh-nvm-chev",
      "aria-hidden": "true"
    }, opened ? '▾' : '▸'), React.createElement("span", {
      className: "mh-nvm-brn"
    }, "↳ ", name, count > 1 ? ` ${count}` : ''), dots(esAll)), ...(opened ? [React.createElement("div", {
      key: `bri-${id}`,
      className: "mh-nvm-brin",
      style: {
        '--c': tone
      }
    }, body())] : [])];
  };
  const arcsFrom = chId => model.arcs.filter(a => a.fromCh === chId && arcLit(a));
  const rail = () => {
    const out = [];
    let day = '';
    let dark = false;
    const nowDay = now ? (XMAS_NOVEL_MAP_TIMES[now.chapter] || {}).day : '';
    const dayPill = (d, id) => {
      if (d === day) return;
      day = d;
      out.push(React.createElement("div", {
        key: `day-${id}`,
        className: "mh-nvm-day",
        "data-xmas-novel-map-day": d,
        "data-now": d === nowDay ? '' : undefined
      }, React.createElement("span", null, d), d === nowDay ? React.createElement("em", null, "いまここ") : null));
    };
    XMAS_NOVEL_MAP_RAIL.forEach(id => {
      const c = model.chapters[id];
      if (!c) return;
      if (!chLit(c)) {
        dark = true;
        return;
      }
      if (dark) return;
      if (id === 'C8') out.push(React.createElement("div", {
        key: "lane-true",
        className: "mh-nvm-lane",
        style: {
          '--c': XMAS_NOVEL_MAP_TONE.main
        },
        "data-xmas-novel-map-lane": "true"
      }, "真相への道"));
      dayPill((XMAS_NOVEL_MAP_TIMES[id] || {}).day || '', id);
      out.push(...chapterCard(c, XMAS_NOVEL_MAP_TONE.main));
      if (id === 'C7') {
        const late = ['C10', 'C11'].map(x => model.chapters[x]).filter(x => x && chLit(x));
        if (late.length) out.push(...branch('late', '当てられなかった道', XMAS_NOVEL_MAP_TONE.late, 0, late.flatMap(x => endsOfNodes(x.nodes)), () => late.flatMap(x => [React.createElement("div", {
          key: `dl-${x.ch.id}`,
          className: "mh-nvm-day",
          "data-small": "",
          "data-xmas-novel-map-day": (XMAS_NOVEL_MAP_TIMES[x.ch.id] || {}).day,
          "data-now": now && now.chapter === x.ch.id ? '' : undefined
        }, React.createElement("span", null, (XMAS_NOVEL_MAP_TIMES[x.ch.id] || {}).day)), ...chapterCard(x, XMAS_NOVEL_MAP_TONE.late)])));
      }
      const arcs = arcsFrom(id);
      if (arcs.length) out.push(...branch(`arcs-${id}`, 'もしもの話', XMAS_NOVEL_MAP_TONE.arc, arcs.length, arcs.flatMap(a => [...a.ends, ...endsOfNodes(a.nodes)]), () => arcs.flatMap(arcCard)));
    });
    if (dark) out.push(React.createElement("div", {
      key: "lock",
      className: "mh-nvm-lock",
      "data-xmas-novel-map-lock": "main"
    }, "🔒 この先は、まだ読んでいない", React.createElement("small", null, "読み進めると開きます")));
    return out;
  };
  const [todoOpen, setTodoOpen] = useState(() => {
    const g = todo.groups.find(x => x.list.some(t => !t.locked)) || todo.groups[0];
    return new Set(g ? [g.ch.id] : []);
  });
  const todoToggle = id => setTodoOpen(o => {
    const n = new Set(o);
    if (n.has(id)) n.delete(id);else n.add(id);
    return n;
  });
  const todoRow = (t, chName) => {
    const w = todoWay(t);
    const place0 = typeof xmasNovelEndsPlaceText === 'function' ? xmasNovelEndsPlaceText(script, t.gate, null) : '';
    const bg = (place0.match(/、(.+?のあたり)/) || [])[1] || '';
    const inArc = !!(t.gate && t.gate.arc);
    const where = w.node ? `${bg ? `${bg.replace(/のあたり$/, '')}で、` : ''}${nodeProse(w.node)}` : `${bg ? `${bg.replace(/のあたり$/, '')}の、` : ''}まだ読んでいない場面で`;
    const need = t.lines.filter(l => !l.ok);
    const split = splitOf(t.e);
    return React.createElement("button", {
      type: "button",
      key: t.e,
      className: "mh-nvm-todo",
      style: {
        '--k': t.tone
      },
      "data-xmas-novel-map-todo": t.e,
      "data-locked": t.locked ? '' : undefined,
      onClick: () => openTodo(t)
    }, React.createElement("span", {
      className: "mh-nvm-todo-k"
    }, t.label), React.createElement("span", {
      className: "mh-nvm-todo-p"
    }, xmasNovelWrap(where), inArc ? React.createElement("small", {
      className: "mh-nvm-todo-s"
    }, "その先に続く、別の話の中で") : null, split.map(x => x.when.length ? React.createElement("small", {
      key: x.g.key,
      className: "mh-nvm-todo-s",
      "data-xmas-novel-map-todo-split": x.total
    }, xmasNovelWrap(`⑂ ${x.when.join('/')}`)) : null)), need.length > 0 ? React.createElement("span", {
      className: "mh-nvm-todo-c"
    }, "封じられた頁 ― 開くには: ", need.map(l => l.text).join('・')) : React.createElement("span", {
      className: "mh-nvm-todo-go"
    }, "道しるべを見る"));
  };
  const todoList = () => React.createElement("div", {
    "data-xmas-novel-map-todo-list": ""
  }, React.createElement("div", {
    className: "mh-nvm-todo-lead"
  }, unreadAll ? `まだ綴じていない結末(未読の頁)が ${unreadAll}。分かれる章ごとに並べています。頁を押すと、どこで分かれ、何が要り、どこから読み直せば着くかが分かります。` : '全ての結末を綴じました。'), todo.groups.map(g => {
    const opened = todoOpen.has(g.ch.id);
    const c = model.chapters[g.ch.id];
    const title = c ? c.ch.past ? c.ch.title || '' : xmasNovelChapterTitle(script, c.ch, save.read) : '';
    const name = typeof xmasNovelEndsChName === 'function' ? xmasNovelEndsChName(g.ch) : xmasNovelChapterLabel(g.ch) || '';
    const free = g.list.filter(t => !t.locked).length;
    return React.createElement("div", {
      key: g.ch.id,
      className: "mh-nvm-tg",
      "data-xmas-novel-map-todo-chapter": g.ch.id,
      "data-open": opened ? '' : undefined
    }, React.createElement("button", {
      type: "button",
      className: "mh-nvm-tg-h",
      "aria-expanded": opened,
      onClick: () => todoToggle(g.ch.id)
    }, React.createElement("span", {
      className: "mh-nvm-chev",
      "aria-hidden": "true"
    }, opened ? '▾' : '▸'), React.createElement("span", {
      className: "mh-nvm-tg-n"
    }, name, title ? React.createElement("small", null, xmasNovelWrap(title)) : null), React.createElement("span", {
      className: "mh-nvm-tg-c"
    }, React.createElement("span", {
      className: "mh-nvm-left",
      "data-xmas-novel-map-left": g.list.length
    }, "未読の頁 ", g.list.length), free < g.list.length ? React.createElement("small", {
      className: "mh-nvm-tg-l",
      "data-xmas-novel-map-sealed": g.list.length - free
    }, free ? `うち封じられた頁 ${g.list.length - free}` : '全て封じられた頁') : null)), opened && React.createElement("div", {
      className: "mh-nvm-tg-in"
    }, g.list.map(t => todoRow(t, name))));
  }), todo.unread > 0 && React.createElement("div", {
    className: "mh-nvm-lock",
    "data-xmas-novel-map-todo-unread": todo.unread
  }, "まだ開いていない章の頁 ", todo.unread, React.createElement("small", null, "読み進めると、ここに並びます")), todo.veiled > 0 && React.createElement("div", {
    className: "mh-nvm-lock",
    "data-xmas-novel-map-todo-veiled": todo.veiled
  }, "伏せられた頁 ", todo.veiled, React.createElement("small", null, "真相にたどり着くと、場所が分かります")), React.createElement("div", {
    className: "mh-nvm-foot"
  }, "「封じられた頁」は、栞やほかの結末が要る頁です。そろうと開きます。栞は結末を集めると手に入ります(持っている栞は「綴じた結末」の栞帳)。物語の流れは「時系列」で見られます。"));
  const todoSheet = t => {
    const w0 = todoWay(t);
    const pw = pickWay && pickWay.jump ? pickWay : null;
    const pwCh = pw && pw.chapter ? model.chapters[pw.chapter] : null;
    const pwGo = !pw ? '' : pw.node ? `${(() => {
      const c = chOfNode(pw.node);
      return c ? `${xmasNovelChapterLabel(c.ch)} ― ` : '';
    })()}${nodeLabelOf(pw.node)}の直前から` : pw.kind === 'arc' && pw.arc ? `${pw.arc.title}へ入る所から` : pwCh ? `${xmasNovelChapterLabel(pwCh.ch)}のはじめから` : w0.go;
    const w = pw ? {
      ...w0,
      node: pw.node || w0.node,
      jump: pw.jump,
      go: pwGo,
      filled: !!pw.filled
    } : w0;
    const place = typeof xmasNovelEndsPlaceText === 'function' ? xmasNovelEndsPlaceText(script, t.gate, null) : '';
    const hint = typeof XMAS_NOVEL_END_HINTS === 'object' ? XMAS_NOVEL_END_HINTS[t.e] || '' : '';
    const canGo = !t.locked && w.jump && w.jump.cur;
    return React.createElement("div", {
      className: "mh-nvm-sheet",
      onClick: () => setTodoPick(null)
    }, React.createElement("div", {
      className: "mh-nvm-panel",
      "data-xmas-novel-map-way": t.e,
      style: {
        '--k': t.tone
      },
      onClick: ev => ev.stopPropagation()
    }, React.createElement("div", {
      className: "mh-nvm-way-k"
    }, t.label), React.createElement("h3", {
      className: "mh-nv-serif"
    }, t.locked ? '封じられた頁への道しるべ' : '未読の頁への道しるべ'), React.createElement("ol", {
      className: "mh-nvm-way"
    }, React.createElement("li", {
      "data-step": "1"
    }, React.createElement("b", null, "分かれる所"), xmasNovelWrap(place)), React.createElement("li", {
      "data-step": "2"
    }, React.createElement("b", null, "分かれるとき"), xmasNovelWrap(w.node ? nodeProse(w.node) : 'まだ読んでいない場面で'), t.gate && t.gate.arc ? React.createElement("small", {
      className: "mh-nvm-todo-s"
    }, xmasNovelWrap('その先に続く、別の話の中で')) : null, splitOf(t.e).map(x => React.createElement("span", {
      key: x.g.key,
      className: "mh-nvm-need",
      "data-split": "",
      "data-xmas-novel-map-way-split": x.total
    }, xmasNovelWrap(`⑂ ${xmasNovelEndsSplitChoiceName(x.g)}から、結末が${x.total}つに分かれます。${x.when.length ? `この頁へは: ${x.when.join('/')}` : ''}`)))), React.createElement("li", {
      "data-step": "3"
    }, React.createElement("b", null, "開く条件"), t.lines.length ? t.lines.map(l => React.createElement("span", {
      key: l.key,
      className: "mh-nvm-need",
      "data-ok": l.ok ? '' : undefined
    }, l.ok ? '✓ ' : '・ ', l.tone ? React.createElement("i", {
      style: {
        '--rb': l.tone
      }
    }) : null, xmasNovelWrap(l.text))) : xmasNovelWrap('なし。はじめから行けます'))), hint ? more ? React.createElement("div", {
      className: "mh-nvm-more",
      "data-xmas-novel-map-more": ""
    }, React.createElement("b", null, "もう少しヒント"), xmasNovelWrap(hint)) : React.createElement("button", {
      type: "button",
      className: "mh-nvm-btn",
      "data-sub": "",
      "data-xmas-novel-map-more-open": "",
      onClick: () => setMore(true)
    }, "もう少しヒント") : null, canGo ? React.createElement("button", {
      type: "button",
      className: "mh-nvm-btn",
      "data-main": "",
      "data-xmas-novel-map-way-go": "",
      onClick: () => {
        const c = w.jump.cur;
        setTodoPick(null);
        onRedo && onRedo(c);
      }
    }, "↺ ", xmasNovelWrap(w.go), "読み直す") : React.createElement("div", {
      className: "mh-nvm-way-why"
    }, xmasNovelWrap(t.locked ? '封じられた頁です。条件がそろうと、ここから読み直せます' : 'その場面まで、まだ読んでいません。続きを読み進めると着きます')), canGo && w.filled && React.createElement("div", {
      className: "mh-nvm-way-why",
      "data-xmas-novel-map-way-filled": ""
    }, xmasNovelWrap('そこまでの出来事は、この頁へ向かう道を通ったときのものに整えて読み始めます')), canGo && React.createElement("div", {
      className: "mh-nvm-way-why"
    }, xmasNovelWrap('いまの続き・手がかり帳・見た結末は消えません。「読み直す前の続きへ戻る」で戻れます')), !t.locked && onGuide && typeof XmasNovelGuideBox === 'function' && React.createElement(XmasNovelGuideBox, {
      script: script,
      save: save,
      endId: t.e,
      onGuide: plan => {
        setTodoPick(null);
        onGuide(plan);
      }
    }), React.createElement("button", {
      type: "button",
      className: "mh-nvm-btn",
      "data-sub": "",
      onClick: () => setTodoPick(null)
    }, "閉じる")));
  };
  return React.createElement("div", {
    className: "mh-nvm",
    "data-xmas-novel-map": true,
    onClick: e => e.stopPropagation()
  }, React.createElement("style", null, XMAS_NOVEL_MAP_CSS), React.createElement("div", {
    className: "mh-nvm-head"
  }, React.createElement("div", {
    className: "mh-nvm-top"
  }, React.createElement("div", {
    className: "mh-nvm-ttl"
  }, React.createElement("h2", {
    className: "mh-nv-serif"
  }, "分岐図"), React.createElement("div", {
    className: "mh-nvm-ends",
    "data-xmas-novel-map-count": true
  }, "綴じた結末 ", seenCount, "/", model.endTotal), React.createElement("button", {
    type: "button",
    className: "mh-nvm-help-btn",
    "data-xmas-novel-map-help": true,
    "aria-label": "印の意味",
    "aria-expanded": help,
    onClick: () => setHelp(v => !v)
  }, "？"), React.createElement("button", {
    type: "button",
    className: "mh-nvm-x",
    "data-xmas-novel-map-close": true,
    "aria-label": "閉じる",
    onClick: onClose
  }, "✕")), React.createElement("div", {
    className: "mh-nvm-row",
    "data-views": ""
  }, React.createElement("button", {
    type: "button",
    className: "mh-nvm-view",
    "data-xmas-novel-map-view": "todo",
    "data-on": view === 'todo' ? '' : undefined,
    onClick: () => setView('todo')
  }, "未読の頁", unreadAll ? React.createElement("em", null, unreadAll) : null), React.createElement("button", {
    type: "button",
    className: "mh-nvm-view",
    "data-xmas-novel-map-view": "time",
    "data-on": view === 'time' ? '' : undefined,
    onClick: () => setView('time')
  }, "時系列")), view === 'time' && React.createElement("div", {
    className: "mh-nvm-row"
  }, XMAS_NOVEL_MAP_SIDES.map(s => React.createElement("button", {
    type: "button",
    key: s.v,
    className: "mh-nvm-tab",
    "data-xmas-novel-map-side": s.v,
    "data-on": side === s.v ? '' : undefined,
    onClick: () => setSide(s.v)
  }, s.label)), now && React.createElement("button", {
    type: "button",
    className: "mh-nvm-go",
    "data-xmas-novel-map-go-now": true,
    onClick: goNow
  }, "▼ いまここ"))), route && route.back && React.createElement("button", {
    type: "button",
    className: "mh-nvm-back",
    "data-xmas-novel-map-back": true,
    onClick: onBack
  }, "読み直す前の続きへ戻る"), help && React.createElement("div", {
    className: "mh-nvm-help",
    "data-xmas-novel-map-legend": true
  }, React.createElement("div", {
    className: "mh-nvm-legend"
  }, React.createElement("span", null, "左の線 物語の中の時間(上から下へ)"), React.createElement("span", null, "↳ その章から分かれた道"), React.createElement("span", null, "◆ 行動の選択"), React.createElement("span", null, "① 推理の問い"), React.createElement("span", null, "✦ 名指し"), React.createElement("span", null, "□ 寄り道"), React.createElement("span", null, "● 結末(色は綴じた結末と同じ種類の色。↺ の付いた結末は押すと、分かれる所へ)"), React.createElement("span", null, "↺ 頭から/ここから/入る所から 読み直す"), React.createElement("span", null, "▸ 押すと開く")), React.createElement("div", {
    className: "mh-nvm-kinds",
    "data-xmas-novel-map-kinds": true
  }, React.createElement("b", null, "強制バッド"), " 選んだその場で、物語が途中で閉じてしまう結末。", React.createElement("b", null, "偽りエンド"), " 解けたように見えて、真相にはたどり着いていない結末。"))), React.createElement("div", {
    className: "mh-nvm-body",
    ref: bodyRef,
    "data-xmas-novel-map-body": ""
  }, view === 'todo' && todoList(), view === 'time' && React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mh-nvm-tl",
    "data-xmas-novel-map-timeline": ""
  }, rail()), past && pastOpen && model.chapters[past.id] && React.createElement("div", {
    className: "mh-nvm-tl",
    "data-past": "",
    "data-xmas-novel-map-lane": "if"
  }, React.createElement("div", {
    className: "mh-nvm-day",
    "data-xmas-novel-map-day": XMAS_NOVEL_MAP_TIMES.C12.day
  }, React.createElement("span", null, XMAS_NOVEL_MAP_TIMES.C12.day)), chapterCard(model.chapters[past.id], XMAS_NOVEL_MAP_TONE.past)), React.createElement("div", {
    className: "mh-nvm-foot"
  }, "左の線は、物語の中の時間です。章を押すと、中の分かれ道が開きます。「↺ 頭から」で章のはじめから、「↺ ここから」や ↺ の付いた結末で、その選択の直前から読み直せます(手がかり帳・登場人物パネル・選んだ派も、その時のまま)。一発で当てた記録と見たエンドは消えません。"))), todoPick && todoSheet(todoPick), pick && pickedSnap && React.createElement("div", {
    className: "mh-nvm-sheet",
    onClick: () => setPick(null)
  }, React.createElement("div", {
    className: "mh-nvm-panel",
    "data-xmas-novel-map-sheet": pick.jump.node ? pick.jump.node.id : 'chapter',
    onClick: e => e.stopPropagation()
  }, React.createElement("h3", {
    className: "mh-nv-serif"
  }, xmasNovelWrap(pick.title)), pick.q && pick.q.x ? React.createElement("div", {
    className: "mh-nvm-q"
  }, xmasNovelWrap(xmasNovelFill(pick.q.x, playerName))) : null, React.createElement("ul", null, React.createElement("li", null, "・手がかり帳: ", (pickedSnap.clues || []).length, "個(その時のまま)"), React.createElement("li", null, "・登場人物パネル・選んだ派も、その時のまま"), pickLead ? React.createElement("li", {
    "data-xmas-novel-map-sheet-lead": ""
  }, "・推理を引っ張る人: ", pickLead, "(その時のまま)") : null, pickSplit ? React.createElement("li", {
    "data-xmas-novel-map-sheet-split": ""
  }, "・", xmasNovelWrap('この選択の先の結末は、推理を引っ張る人で変わります')) : null, React.createElement("li", null, "・一発で当てた記録・見たエンドは消えません")), React.createElement("button", {
    type: "button",
    className: "mh-nvm-btn",
    "data-main": "",
    "data-xmas-novel-map-go": true,
    onClick: () => {
      const c = pickedSnap;
      setPick(null);
      onRedo && onRedo(c);
    }
  }, "ここから読み直す"), React.createElement("button", {
    type: "button",
    className: "mh-nvm-btn",
    "data-sub": "",
    onClick: () => setPick(null)
  }, "やめる"), React.createElement("div", {
    className: "mt-2 text-[13px] font-bold leading-relaxed text-amber-100"
  }, "いまの続きは残ります。分岐図の「読み直す前の続きへ戻る」で、いつでも戻れます。"))));
};
const XMAS_NOVEL_GUIDE_KEY = 'mh_xmas_novel_guide_v1';
const XMAS_NOVEL_GUIDE_PRICE = 5000;
const XMAS_NOVEL_GUIDE_BUDGET = 40000;
let xmasNovelGuideGraphCache = null;
const xmasNovelGuideGraph = script => {
  if (xmasNovelGuideGraphCache && xmasNovelGuideGraphCache.script === script) return xmasNovelGuideGraphCache.g;
  const scenes = xmasNovelScenes(script);
  const byId = {};
  const byBase = {};
  const rowScene = {};
  scenes.forEach(s => {
    byId[s.id] = s;
    const b = xmasNovelSceneBase(s.id);
    (byBase[b] = byBase[b] || []).push(s.id);
    (s.rows || []).forEach(r => {
      if (r && r.id && !rowScene[r.id]) rowScene[r.id] = s.id;
    });
  });
  const endAll = scenes.filter(s => xmasNovelIsEnding(s));
  const endScenes = [...endAll.filter(s => s.cond).map(s => s.id), ...endAll.filter(s => !s.cond).slice(0, 1).map(s => s.id)];
  const idsOfTo = to => {
    if (to === 'END') return endScenes;
    const sc = byId[to];
    if (sc) return byBase[xmasNovelSceneBase(sc.id)] || [sc.id];
    return rowScene[to] ? [rowScene[to]] : [];
  };
  const out = {};
  const fall = (s, i) => {
    let free = false;
    const b = xmasNovelSceneBase(s.id);
    for (let j = i + 1; j < scenes.length; j += 1) {
      const t = scenes[j];
      if (xmasNovelIsEnding(t)) break;
      if (t.jumpOnly || xmasNovelSceneBase(t.id) === b) continue;
      (byBase[xmasNovelSceneBase(t.id)] || [t.id]).forEach(x => out[s.id].add(x));
      if (!t.cond) {
        free = true;
        break;
      }
    }
    if (!free) endScenes.forEach(e => out[s.id].add(e));
  };
  const curtain = new Set();
  endAll.forEach(e => {
    let n = e.next;
    for (let k = 0; k < 50 && n && n !== 'END' && byId[n] && !xmasNovelIsEnding(byId[n]) && !curtain.has(n); k += 1) {
      curtain.add(n);
      n = byId[n].next;
    }
  });
  scenes.forEach((s, i) => {
    out[s.id] = new Set();
    if (xmasNovelIsEnding(s) || curtain.has(s.id)) {
      if (s.next && s.next !== 'END' && byId[s.next] && !xmasNovelIsEnding(byId[s.next])) out[s.id].add(s.next);
      if (xmasNovelIsEnding(s)) return;
    } else if (s.next) {
      idsOfTo(s.next).forEach(x => out[s.id].add(x));
      const f = s.next === 'END' ? null : byId[s.next];
      if (s.next !== 'END' && !(f && (f.jumpOnly || !f.cond)) && !s.past) fall(s, i);
    } else if (!s.past && !curtain.has(s.id)) fall(s, i);
    (s.rows || []).forEach(r => {
      if (!r || r.t !== 'q') return;
      (r.options || []).forEach(o => {
        if (o && o.to) idsOfTo(o.to).forEach(x => out[s.id].add(x));
      });
      Object.values(r.route || {}).forEach(t => {
        if (typeof t === 'string') idsOfTo(t).forEach(x => out[s.id].add(x));
      });
      Object.values(r.replies || {}).forEach(l => (Array.isArray(l) ? l : []).forEach(x => {
        if (x && x.to) idsOfTo(x.to).forEach(y => out[s.id].add(y));
      }));
    });
  });
  const rev = {};
  Object.keys(out).forEach(a => out[a].forEach(b => {
    (rev[b] = rev[b] || []).push(a);
  }));
  const endSceneOf = {};
  endAll.forEach(s => {
    if (s.ending && s.ending.id && !endSceneOf[s.ending.id]) endSceneOf[s.ending.id] = s.id;
  });
  const g = {
    byId,
    byBase,
    idsOfTo,
    rev,
    endSceneOf,
    dist: {}
  };
  xmasNovelGuideGraphCache = {
    script,
    g
  };
  return g;
};
const xmasNovelGuideDist = (g, endScene) => {
  if (g.dist[endScene]) return g.dist[endScene];
  const d = {
    [endScene]: 0
  };
  const q = [endScene];
  while (q.length) {
    const x = q.shift();
    (g.rev[x] || []).forEach(a => {
      if (d[a] === undefined) {
        d[a] = d[x] + 1;
        q.push(a);
      }
    });
  }
  g.dist[endScene] = d;
  return d;
};
const xmasNovelGuideDanger = o => !!(o && o.to && /-[XY]$/.test(o.to) || o && Array.isArray(o.set) && o.set.some(s => /^f_late_/.test(s.k) && s.v === 1));
const xmasNovelGuideCondKeys = c => {
  const r = [];
  (c && c.any || []).forEach(g => (g && g.all || []).forEach(a => {
    if (a && a.k) r.push(a.k);
  }));
  return r;
};
const xmasNovelGuidePicks = (script, row, cur, seen) => {
  if (row.kind === 'action') {
    const opts = xmasNovelOptionsOf(row, xmasNovelCtx(script, cur, seen.endings, seen.read));
    const def = (Array.isArray(row.answer) && row.answer.length ? opts.find(o => o.i === row.answer[0]) : null) || opts.find(o => !xmasNovelGuideDanger(o)) || opts[0];
    return [def, ...opts.filter(o => o !== def)].filter(Boolean).map(o => ({
      pick: o.i,
      to: o.to || null
    }));
  }
  const ans = Array.isArray(row.answer) ? row.answer : [];
  if (row.kind === 'person') {
    const ids = [...ans, ...(typeof XMAS_NOVEL_CAST !== 'undefined' ? XMAS_NOVEL_CAST.map(c => c.id) : []), ...(row.extra || []).map(x => x.key)];
    return [...new Set(ids)].map(id => ({
      pick: id
    }));
  }
  const clues = (typeof xmasNovelPresentable === 'function' ? xmasNovelPresentable(row, cur.clues || []) : cur.clues || []).map(c => c && c.n || c).filter(Boolean);
  const list = ans.map(a => ({
    pick: a
  }));
  const near = (row.near || []).find(n => !ans.includes(n) && clues.includes(n));
  if (near) list.push({
    pick: near
  });
  const wrong = clues.find(c => !ans.includes(c) && c !== near);
  if (wrong) list.push({
    pick: wrong
  });
  return list;
};
const xmasNovelGuideAfter = (script, st, row, pick, seen) => {
  const res = xmasNovelAnswer(script, st.cur, row, pick, seen.endings, seen.read);
  if (res.then === 'retry') return null;
  let c = res.cur;
  (res.replies || []).forEach(r => {
    c = xmasNovelApplyRow(c, r);
  });
  return res.then && res.then.to ? xmasNovelSettle(script, xmasNovelJump(script, c, res.then.to, seen), seen) : xmasNovelStep(script, {
    ...c
  }, seen);
};
const xmasNovelGuideSkip = (script, st, seen) => {
  const row = st.row;
  const c = xmasNovelApplyRow(st.cur, row);
  const rows = st.scene && st.scene.rows || [];
  let i = (Number(c.idx) || 0) + 1;
  while (i < rows.length) {
    const r = rows[i];
    if (!r || r.c || r.t === 'q' || r.t === 'clue' || r.t === 'flag' || r.t === 'panel') break;
    i += 1;
  }
  return xmasNovelSettle(script, {
    ...c,
    idx: i
  }, seen);
};
const xmasNovelGuideSearch = (script, seen, endId, opts = {}) => {
  const g = xmasNovelGuideGraph(script);
  const endScene = g.endSceneOf[endId];
  if (!endScene) return {
    path: null,
    steps: 0
  };
  const dist = xmasNovelGuideDist(g, endScene);
  const budget = Number.isFinite(opts.budget) ? opts.budget : XMAS_NOVEL_GUIDE_BUDGET;
  const jump = opts.jump === true;
  let steps = 0;
  const memo = new Set();
  const culprit = sceneId => {
    const sc = g.byId[sceneId];
    if (!sc) return null;
    const sib = g.byBase[xmasNovelSceneBase(sc.id)] || [sc.id];
    if (!sib.some(id => dist[id] !== undefined)) return null;
    const ks = new Set();
    sib.forEach(id => xmasNovelGuideCondKeys(g.byId[id] && g.byId[id].cond).forEach(k => ks.add(k)));
    return ks.size ? ks : null;
  };
  const walk = (st0, path) => {
    let st = st0;
    for (;;) {
      steps += 1;
      if (steps > budget) return {
        fail: true,
        k: null
      };
      if (!st.row) return st.ending && st.ending.id === endId ? {
        path
      } : {
        fail: true,
        k: null
      };
      if (dist[st.cur.scene] === undefined && !st.cur.end) return {
        fail: true,
        k: jump ? culprit(st.cur.scene) : null,
        at: st.cur.flags || {}
      };
      const row = st.row;
      if (row.t !== 'q') {
        st = xmasNovelGuideSkip(script, st, seen);
        continue;
      }
      const key = JSON.stringify([st.cur.scene, st.cur.idx, st.cur.flags || {}, Object.keys(st.cur.ans || {}).sort(), (st.cur.clues || []).length]);
      if (memo.has(key)) return {
        fail: true,
        k: null
      };
      memo.add(key);
      const before = st.cur.flags || {};
      const cs = xmasNovelGuidePicks(script, row, st.cur, seen).map((c, i) => {
        const nx = xmasNovelGuideAfter(script, st, row, c.pick, seen);
        const d = !nx ? undefined : !nx.row ? nx.ending && nx.ending.id === endId ? 0 : undefined : nx.cur.end ? 0 : dist[nx.cur.scene];
        return {
          ...c,
          i,
          nx,
          d: d === undefined ? Infinity : d
        };
      }).filter(c => c.nx).map(c => ({
        ...c,
        rank: c.d === Infinity ? 3 : c.d <= 2 && c.i !== 0 ? 0 : c.i === 0 ? 1 : 2
      })).sort((a, b) => a.rank - b.rank || (a.rank !== 1 ? a.d - b.d : 0) || a.i - b.i);
      const union = new Set();
      let unknown = false;
      for (const c of cs) {
        const nx = c.nx;
        const r = walk(nx, [...path, {
          q: row.id,
          pick: c.pick,
          def: c.i === 0,
          cur: st.cur
        }]);
        if (r.path) return r;
        if (!r.k) {
          unknown = true;
          continue;
        }
        r.k.forEach(k => union.add(k));
        const after = r.at || {};
        const mine = [...r.k].some(k => (Number(before[k]) || 0) !== (Number(after[k]) || 0));
        if (!mine && !unknown) return {
          fail: true,
          k: r.k,
          at: before
        };
      }
      (row.options || []).forEach(o => xmasNovelGuideCondKeys(o && o.c).forEach(k => union.add(k)));
      xmasNovelGuideCondKeys(row.c).forEach(k => union.add(k));
      return unknown || !union.size ? {
        fail: true,
        k: null
      } : {
        fail: true,
        k: union,
        at: before
      };
    }
  };
  const fresh = xmasNovelFreshCur(script);
  const starts = Array.isArray(opts.starts) ? opts.starts.filter(c => c && c.scene) : [fresh];
  if (!Array.isArray(opts.starts) && seen.endings.includes('END-G') && typeof xmasNovelChapters === 'function') {
    xmasNovelChapters(script).filter(ch => ch && ch.past).forEach(ch => {
      const f = xmasNovelScenes(script).find(x => x.chapter === ch.id);
      if (f) starts.push({
        ...fresh,
        scene: f.id
      });
    });
  }
  for (const s0 of starts) {
    if (dist[s0.scene] === undefined) continue;
    memo.clear();
    const r = walk(xmasNovelSettle(script, s0, seen), []);
    if (r.path) return {
      path: r.path,
      steps,
      start: s0
    };
  }
  return {
    path: null,
    steps
  };
};
const xmasNovelGuideFind = (script, seen, endId, budget = XMAS_NOVEL_GUIDE_BUDGET) => {
  let used = 0;
  for (const [jump, share] of [[false, 0.05], [true, 0.6], [false, 1]]) {
    const b = Math.max(0, Math.floor(budget * share) - used);
    if (!b) continue;
    const r = xmasNovelGuideSearch(script, seen, endId, {
      jump,
      budget: b
    });
    if (r && r.path) return r;
    used += r ? r.steps : 0;
  }
  return null;
};
const XMAS_NOVEL_GUIDE_NONE = Object.freeze({
  'END-KG4': '推理をわざと外して着く結末(案内は同じ問いで外してから当てる道を示せない)'
});
const xmasNovelGuidePlan = (script, seen, endId, opts = {}) => {
  if (!script || !endId) return null;
  if (Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, endId)) return null;
  const sv = {
    endings: seen && Array.isArray(seen.endings) ? seen.endings : [],
    read: seen && Array.isArray(seen.read) ? seen.read : []
  };
  let found = null;
  try {
    found = xmasNovelGuideFind(script, sv, endId, Number.isFinite(opts.budget) ? opts.budget : XMAS_NOVEL_GUIDE_BUDGET);
  } catch (e) {
    found = null;
  }
  if (!found || !found.path) return null;
  const path = found.path;
  if (!path.length) return found.start ? {
    e: endId,
    start: {
      ...found.start
    },
    at: '',
    picks: {},
    steps: found.steps
  } : null;
  let at = path.findIndex(p => !p.def);
  if (at < 0) at = path.length - 1;
  const picks = {};
  path.slice(at).forEach(p => {
    picks[p.q] = p.pick;
  });
  return {
    e: endId,
    start: {
      ...path[at].cur
    },
    at: path[at].q,
    picks,
    steps: found.steps
  };
};
const XMAS_NOVEL_REPLAY_BACK = 6;
const xmasNovelReplayRewind = (script, cur) => {
  const sc = cur && xmasNovelSceneById(script, cur.scene);
  const rows = sc && sc.rows || [];
  let i = Number(cur && cur.idx) || 0;
  let n = 0;
  while (i > 0 && n < XMAS_NOVEL_REPLAY_BACK) {
    const r = rows[i - 1];
    if (!r || r.t === 'q' || r.t === 'flag' || !['line', 'band', 'clue', 'panel'].includes(r.t)) break;
    i -= 1;
    if (r.t === 'line' || r.t === 'band') n += 1;
  }
  return {
    cur: {
      ...cur,
      idx: i
    },
    back: n
  };
};
const xmasNovelReplayMemo = new Map();
const xmasNovelGuideReplayPlan = (script, seen, endId, branchQs) => {
  if (!script || !endId) return null;
  if (Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, endId)) return null;
  const sv = {
    endings: seen && Array.isArray(seen.endings) ? seen.endings : [],
    read: seen && Array.isArray(seen.read) ? seen.read : []
  };
  if (!sv.endings.includes(endId)) return null;
  const qs = new Set(Array.isArray(branchQs) || branchQs instanceof Set ? [...branchQs] : []);
  const key = `${endId}|${sv.endings.slice().sort().join(',')}|${[...qs].sort().join(',')}`;
  if (xmasNovelReplayMemo.has(key)) return xmasNovelReplayMemo.get(key);
  let found = null;
  try {
    found = xmasNovelGuideFind(script, sv, endId);
  } catch (e) {
    found = null;
  }
  let plan = null;
  if (found && found.path && found.path.length) {
    const path = found.path;
    let at = -1;
    path.forEach((p, i) => {
      if (qs.has(p.q)) at = i;
    });
    if (at < 0) at = path.length - 1;
    const picks = {};
    path.slice(at).forEach(p => {
      picks[p.q] = p.pick;
    });
    const rw = xmasNovelReplayRewind(script, path[at].cur);
    plan = {
      e: endId,
      start: rw.cur,
      at: path[at].q,
      picks,
      back: rw.back
    };
  }
  if (xmasNovelReplayMemo.size > 200) xmasNovelReplayMemo.clear();
  xmasNovelReplayMemo.set(key, plan);
  return plan;
};
const xmasNovelGuideNormalize = raw => {
  const out = {
    v: 1,
    bought: {}
  };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  const b = raw.bought && typeof raw.bought === 'object' && !Array.isArray(raw.bought) ? raw.bought : {};
  Object.keys(b).forEach(id => {
    if (typeof id !== 'string' || !/^END-[A-Za-z0-9-]+$/.test(id)) return;
    const at = b[id] && Number.isFinite(Number(b[id].at)) ? Math.max(0, Math.floor(Number(b[id].at))) : 0;
    out.bought[id] = {
      at
    };
  });
  return out;
};
const xmasNovelGuideLoad = async () => {
  try {
    return xmasNovelGuideNormalize(typeof storeGet === 'function' ? await storeGet(XMAS_NOVEL_GUIDE_KEY, null, false) : null);
  } catch (e) {
    return xmasNovelGuideNormalize(null);
  }
};
const xmasNovelGuidePoints = async () => {
  try {
    const v = typeof loadRhythmEventPoints === 'function' ? await loadRhythmEventPoints() : 0;
    return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0;
  } catch (e) {
    return 0;
  }
};
const xmasNovelGuideBuy = async endId => {
  if (typeof endId !== 'string' || !/^END-[A-Za-z0-9-]+$/.test(endId)) return {
    ok: false,
    reason: 'bad'
  };
  if (typeof storeGet !== 'function' || typeof saveStoredValuesOrRollback !== 'function' || typeof RHYTHM_EVENT_POINTS_KEY === 'undefined') return {
    ok: false,
    reason: 'save'
  };
  const beforePoints = await xmasNovelGuidePoints();
  const stored = await storeGet(XMAS_NOVEL_GUIDE_KEY, null, false);
  const cur = xmasNovelGuideNormalize(stored);
  if (cur.bought[endId]) return {
    ok: true,
    reason: 'owned',
    eventPoints: beforePoints,
    guide: cur
  };
  if (!(beforePoints >= XMAS_NOVEL_GUIDE_PRICE)) return {
    ok: false,
    reason: 'points',
    eventPoints: beforePoints,
    guide: cur
  };
  const next = {
    ...cur,
    bought: {
      ...cur.bought,
      [endId]: {
        at: Date.now()
      }
    }
  };
  const nextPoints = beforePoints - XMAS_NOVEL_GUIDE_PRICE;
  const saved = await saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before: beforePoints,
    next: nextPoints
  }, {
    key: XMAS_NOVEL_GUIDE_KEY,
    before: stored,
    next
  }], storeGet, storeSet);
  if (!saved) return {
    ok: false,
    reason: 'save',
    eventPoints: beforePoints,
    guide: cur
  };
  return {
    ok: true,
    eventPoints: nextPoints,
    guide: next
  };
};
const xmasNovelGuideReasonText = r => r === 'points' ? 'ビートPが足りません。' : r === 'none' ? 'いまは、この頁への道を案内できません。' : '支払いを保存できませんでした。ビートPは使っていません。';
const XmasNovelGuideBox = ({
  script,
  save,
  endId,
  onGuide
}) => {
  const [guide, setGuide] = useState(null);
  const [points, setPoints] = useState(null);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    let alive = true;
    Promise.all([xmasNovelGuideLoad(), xmasNovelGuidePoints()]).then(([gd, pt]) => {
      if (alive) {
        setGuide(gd);
        setPoints(pt);
      }
    });
    return () => {
      alive = false;
    };
  }, []);
  if (Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, endId)) {
    return React.createElement("div", {
      className: "mh-nvm-guide",
      "data-xmas-novel-guide-box": endId,
      "data-xmas-novel-guide-none": ""
    }, React.createElement("b", null, "案内つきで読む"), React.createElement("div", {
      className: "mh-nvm-way-why",
      "data-xmas-novel-guide-msg": ""
    }, xmasNovelWrap('この頁は案内できません。')));
  }
  if (!guide || points === null) return React.createElement("div", {
    className: "mh-nvm-guide",
    "data-xmas-novel-guide-box": "",
    "data-loading": ""
  }, "読み込んでいます…");
  const owned = !!guide.bought[endId];
  const short = !owned && points < XMAS_NOVEL_GUIDE_PRICE;
  const go = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    await new Promise(r => setTimeout(r, 30));
    const plan = xmasNovelGuidePlan(script, typeof xmasNovelSeenOf === 'function' ? xmasNovelSeenOf(save) : save, endId);
    if (!plan) {
      setBusy(false);
      setMsg(xmasNovelGuideReasonText('none'));
      return;
    }
    const r = await xmasNovelGuideBuy(endId);
    setBusy(false);
    if (r && r.guide) setGuide(r.guide);
    if (r && Number.isFinite(r.eventPoints)) setPoints(r.eventPoints);
    if (!r || !r.ok) {
      setMsg(xmasNovelGuideReasonText(r ? r.reason : 'save'));
      setAsk(false);
      return;
    }
    setAsk(false);
    if (onGuide) onGuide(plan);
  };
  return React.createElement("div", {
    className: "mh-nvm-guide",
    "data-xmas-novel-guide-box": endId,
    "data-owned": owned ? '' : undefined
  }, React.createElement("b", null, "案内つきで読む"), React.createElement("p", null, xmasNovelWrap('この頁へ分かれる最初の選択の直前から読み始めます。そこまでの出来事は、この頁へ向かう道を通ったときのまま。進む道の選択肢には、しるしが付きます。')), React.createElement("p", {
    className: "mh-nvm-guide-s"
  }, xmasNovelWrap('案内つきで答えた推理は、一発で当てられなかったものとして記録されます。綴じた結末・栞・ランキングの結末の数には入ります。')), owned ? React.createElement("div", {
    className: "mh-nvm-guide-p",
    "data-xmas-novel-guide-paid": ""
  }, xmasNovelWrap('支払いずみ(この頁を綴じるまで、何度でも案内つきで読めます)')) : React.createElement("div", {
    className: "mh-nvm-guide-p"
  }, `${XMAS_NOVEL_GUIDE_PRICE.toLocaleString()} ビートP`, React.createElement("small", null, `持っているビートP ${points.toLocaleString()}`)), msg ? React.createElement("div", {
    className: "mh-nvm-way-why",
    "data-xmas-novel-guide-msg": ""
  }, xmasNovelWrap(msg)) : null, busy ? React.createElement("div", {
    className: "mh-nvm-way-why",
    "data-xmas-novel-guide-busy": ""
  }, xmasNovelWrap('道を探しています…')) : short ? React.createElement("button", {
    type: "button",
    className: "mh-nvm-btn",
    "data-sub": "",
    disabled: true,
    "data-xmas-novel-guide-short": ""
  }, "ビートPが足りません") : owned || ask ? React.createElement("button", {
    type: "button",
    className: "mh-nvm-btn",
    "data-main": "",
    "data-xmas-novel-guide-go": "",
    onClick: go
  }, owned ? '案内つきで読む' : `${XMAS_NOVEL_GUIDE_PRICE.toLocaleString()} ビートPを使って読む`) : React.createElement("button", {
    type: "button",
    className: "mh-nvm-btn",
    "data-main": "",
    "data-xmas-novel-guide-ask": "",
    onClick: () => setAsk(true)
  }, "案内つきで読む"), ask && !owned && !busy ? React.createElement("button", {
    type: "button",
    className: "mh-nvm-btn",
    "data-sub": "",
    onClick: () => setAsk(false)
  }, "やめる") : null);
};
const XMAS_NOVEL_END_NOTES = Object.freeze({
  'END-X1': {
    t: '第2章の停電は偶然ではありません。0時の鐘と同時に灯りが落ちたその暗闇で、黒いサンタは台所の奥、裏口のそばで「ある用事」を片づけていました。名探偵は、もちまるの「動かないで」を聞かずに灯りなしで台所へ入り、ちょうどその用事の真っ最中の場所へ踏みこんでしまったのです。後ろから薪で殴ったのは、顔を見られるわけにいかなかった黒いサンタ。扉の外から叩く音を「聞いた気がした」人がいたのは、気のせいではありません。その夜、裏口の外には、締め出された人がいました。ろうそくを待ってみんなと動けば、この夜は越えられます。',
    a: '黒いサンタはきゅうこ。停電の暗闇で、「楽譜を返す」の紙で裏口の外へ誘い出した黒羽を締め出し、かんぬきを下ろして台所を抜けるところでした。鐘は柱時計が13分進められていたため、本当は23時47分に鳴っています。外で扉を叩いていたのは黒羽。12年前に自分が進めた13分と同じ寒さの中で亡くなりました。'
  },
  'END-X2': {
    t: 'えるびんが鏡の廊下で撮った写真の奥に、黒いフードの影が写っていました。名探偵はホールで「拡大すれば顔が分かる」と口にします。その場で聞いていた人の中に黒いサンタがいて、写真が自分の正体につながると知り、先回りしたのです。名探偵は一人で書斎にこもり、背を向けて画面に夢中になっていました。後ろからひもで首を絞め、証拠の画面を割って去ったのは、写真に写った当の本人。本文の最後で本棚の奥から吹いていた冷たい風が、黒いサンタがどこから入ってきたのかを語っています。分かれ目は「写真の話をみんなの前でしたこと」と「そのあと一人になったこと」の組み合わせ。話しても、その夜みんなといれば狙われません。',
    a: '写真の影はきゅうこ。奥の鏡は裏から開く扉で、きゅうこは母と遊んだ子どものころから壁の中の通り道を知っていました。顔が写れば計画が終わる——だから消しに来たのです。ただ写真は、えるびんがワトソンくんにも送っていたため、手を汚しても記録は消えませんでした。'
  },
  'END-X3': {
    t: '第6章、吹雪の夜に一人で外へ出ていった人を、名探偵が一人で追った結末です。崖のふちまで続く足跡を照らした名探偵は、その「形」のおかしさに気づいて声を上げました。何がおかしかったのかは、本編で同じ足跡を見ると分かります。その直後、背中から殴られた——崖の先へ消えたはずの方向とは逆、後ろからです。宿の裏口のかんぬきに迷いなく釘を打ち、道具箱から釘抜きとのこぎりを隠したのも同じ人物。外へ探しに出る人をなくし、名探偵が戻る道をふさぐためでした。宿に残っていれば、名探偵は朝を迎え、この足跡は推理の手がかりとして手もとに残ります。',
    a: '名探偵が見たのは、崖まで行った足跡を同じ足で踏んで戻ってきた跡。きゅうこは崖から落ちたふりをして、屋根裏へ隠れるつもりでした。見破られたその場で名探偵を倒し、裏口に釘を打ったのも、消えたふりを守るためです。'
  },
  'END-X4': {
    t: '予告の手紙の主は、毎晩の宿の様子を誰よりよく見ている人物です。名探偵が枕の上に残した「23時、裏の階段で」という返事は、その人物にとって「その時刻、名探偵はそこにいる」という予定表になりました。その夜の本当の狙いは、名探偵ではありません。影が黒羽の部屋の扉の下へすべりこませた紙は、黒羽を夜中に部屋から呼び出すための誘いです。名探偵はその現場を見たうえ、後を追ってしまった。だから消されたのです。黒羽が紙を拾って黙って鍵をかけたのは、中身に心当たりがあったから。返事を残さなければ、この夜は本編どおりに進みます。',
    a: '扉の下の紙は「楽譜を返す。裏口の外で」。きゅうこは停電の夜に黒羽を裏口の外へ誘い出し、締め出す計画でした。名探偵はその準備を見てしまい、計画を守るために消されました。黒羽が黙ったのは、12年前の聖夜に自分が柱時計を進めたことを、誰にも知られたくなかったからです。'
  },
  'END-X5': {
    t: '推理を外した後半、宿の壁の中にはまだ黒いサンタが潜んでいます。屋根裏から聞こえた声は空耳ではなく、板の上には本当に誰かがいました。名探偵は一人ではしごを上り、行き止まりの板の上で待ちかまえていた黒いフードの影と顔を合わせてしまいます。「なんで」は、その顔を見たからこそ出た言葉です。影は灯りを消し、はしごをつかむ指を1本ずつはがしました。板が上から押さえられて開かなくなったのは、その奥が黒いサンタの隠れ家だから。後半の屋根裏は、ドラやももすけと一緒にいる限り、向こうから手を出してきません。',
    a: '屋根裏にいたのは、崖で消えたことになっていたきゅうこ。屋根裏の机には黒羽の楽譜のケースと母の写真があり、そこが隠れ家でした。「なんで」は、死んだと思っていた相手が生きていたことへの言葉です。'
  },
  'END-X6': {
    t: '第1章、事件が始まる前の夜。真夜中の廊下を横切った影は、黒羽の部屋からある物を持ち出したところでした。翌朝、黒羽が「楽譜のケースが無い」と宿じゅうの扉を叩いて回るのは、この夜の出来事です。名探偵は「誰？」と声をかけて追ってしまい、影が階段を下りてホールの柱時計のそばに来たところで、待ちぶせされました。影はまだ計画の1日目。見られたまま朝を迎えるわけにはいかなかったのです。足もとの血の筋は、名探偵がそこで倒れた跡。最初の夜は、扉を閉めて朝を待てば、何も起きずに次の日へ進みます。',
    a: '影はきゅうこ。黒羽の部屋から楽譜のケースを持ち出し、屋根裏へ運ぶ途中でした。楽譜は、本当はカノンが作った曲。黒羽が自分の名前で出していた物を、取り戻しに来たのです。'
  },
  'END-X8': {
    t: 'この結末だけは、人の手ではありません。電話の線は、誰かが山道の電柱の根もとでわざと切っていました。宿を外から閉ざし、ふもとへ助けを呼べなくするためです。名探偵は線をつなげば助けが来ると考えて吹雪へ出ましたが、電柱までたどり着く前に道を見失い、崖の下へ落ちました。散らばった道具箱がそれを物語っています。もちまるが裏口を開け、灯りを消さずに待っていたのに、吹雪の中では数歩先の灯りも見えなかったのです。線を切った人物にとっても、これは予定外の死でした。外に助けを求めず、宿の中で手がかりを集めるのが正しい道です。',
    a: '線を切ったのはきゅうこ。12年前、ふもとから戻れなかった母と同じように、この宿を雪で閉ざすことが計画の一部でした。名探偵が同じ雪の中で迷ったのは、計画の外の、もう1つの「同じ寒さ」です。'
  },
  'END-X7': {
    t: '第4章の真夜中、宿の柱時計は毎晩「少し早く」鐘を打ちます。名探偵はそれを忘れ、もちまるの見回りの時刻に合わせたつもりで2階の奥へ上がりましたが、もちまるはまだ来ていませんでした。開かずの部屋の扉が細く開いていたのは、黒いサンタがそこでオルゴールのねじを巻いていたから。子守歌に重なっていた細い声は、その人物が口ずさんでいた歌です。この部屋は、黒いサンタにとって誰にも見られたくない、最も大事な場所でした。のぞいた名探偵は、その秘密に近すぎたのです。イチーカが「何を守っていたのか」と言うのは、守ってきた部屋の中で何が起きていたかを知らなかったからです。',
    a: 'オルゴールを巻き、子守歌を口ずさんでいたのはきゅうこ。開かずの部屋は12年前、カノンとその子どもが泊まった部屋で、子守歌はカノンの歌です。鐘が早いのは、きゅうこが毎晩ねじ巻き係として柱時計を13分進めていたから。名探偵は、母の部屋で泣くきゅうこを見てしまいました。'
  },
  'END-DE3': {
    t: 'えるびんが解く道の最後。えるびんは前の日、同じはしごの上で黒いフードの手にカメラを奪われ、突き落とされて足首を痛めています。てっぺんの行き止まりの板の上は、黒いサンタの隠れ場所。えるびんは自分で確かめたくて上りましたが、けがの足では体を支えきれず、同じ高さから落ちて頭を打ちました。板の向こうで息をのんだのは、上にいた人物です。今回は突き落とされたのではなく、落ちた——だから「息をのむ」のです。写真の答えはワトソンくんの中にありましたが、どこを見ればいいかを知っていたのはえるびんだけでした。誰かに上ってもらう選択なら、えるびんは答えまでたどり着けます。',
    a: '板の上にいたのはきゅうこ。前の日にえるびんを押したのも、カメラを取ったのもきゅうこでした。えるびんの家は12年前、カノンが薬をもらったふもとの薬屋。狙う理由はそこにありましたが、2度目の落下は、きゅうこにとっても見たくないものでした。'
  },
  'END-X18': {
    t: '写真のことで頭がいっぱいのえるびんの代わりに、みゅあが夜の鏡の廊下へ一人で行った結末です。奥の1枚の鏡だけ、ふちにほこりが無い。それは、誰かがその鏡を何度も動かしていた跡でした。鏡の裏には壁の中を通る細い道があり、黒いサンタはそこを使って廊下に出入りしていたのです。みゅあがのぞきこんだとき、背後の黒いフードは鏡の裏から出てきたところでした。見られた以上、帰すわけにはいかない——みゅあは通り道へ引きこまれ、灯りを消されたまま見つかります。えるびんと二人で行くか、行かずに写真を調べる選択なら、この夜は越えられます。',
    a: '鏡は裏から開く扉で、黒いフードはきゅうこ。母と遊んだころから知っている通り道で、宿の中を自由に動いていました。いつも一緒にいたみゅあを手にかけたことは、きゅうこにとっても計画外の痛みです。'
  },
  'END-X15': {
    t: 'ききの道。停電の夜、ききは暗闇で60まで数えて時間を計っていました。この結末で分かるのは、その同じ暗闇で、もう一人、数を数えていた人がいたということです。それが誰で、何のために数えていたのかは、本編の先で意味を持ちます。玄関の外から聞こえた「数える声」は、ききの声をまねて名探偵を外へ誘い出すためのもの。一歩出るごとに声が遠のき、扉の灯りが見えなくなったところで、名探偵は雪の中で動けなくなりました。扉を開けずに、ききとノートの数を突き合わせれば、「1つ多い数」は手がかりとして手もとに残ります。',
    a: '暗闇で数えていたのはきゅうこ。停電の13分のあいだに、裏口の外へ黒羽を締め出し、通り道を抜けて戻るまでを数で計っていました。ききのノートの「1つ多い数」は、その時間にホールにいなかった人の数です。'
  },
  'END-X16': {
    t: '見回りを「早く終わらせる」ために二手に分かれた夜、組んだ相手が曲がり角の先で消えました。黒いサンタは、見回りの順路と時刻を知っていて、曲がり角の向こうで待っていました。二人で歩いていれば手を出せない相手も、一人になった瞬間なら連れていける——灯りだけが床をすべるように戻ってきたのは、誰かがわざとそれを押し返したからです。どの道で読んだかによって、消えるのがみゅあ・きき・えるびんと変わるのは、組んだ相手が違うから。見回りは全員で、互いの灯りが見える所で回れば、この夜は無事に終わります。',
    a: '曲がり角の先には、壁の中の通り道の出入り口がありました。連れていったのはきゅうこ。12年前の人ではない助手まで手にかけたのは、見回りの近くで計画を見られたからです。'
  },
  'END-X19': {
    t: 'ききの道。ワトソンくんの画面は電池が切れかけていて、ソラシドは充電の線を取りに一人で2階へ行きました。昼でも雪雲で暗い廊下で、画面の光が消えた瞬間、すぐ横に立っていたのが黒いサンタです。黒いサンタにとって、ワトソンくんの中の記録(写真や時刻)は都合の悪い物。それを持ち歩く人が一人になる時を待っていたのです。最後にワトソンくんが言いかけた「となりに、だれか」は、画面のカメラが最後に写した物。ききの「戻らない」の書きこみは、ききのせいではありません。線は全員で取りに行くか、画面が消える前に記録を写しておけば、この結末は避けられます。',
    a: 'ワトソンくんの中には、えるびんが送った鏡の廊下の写真がありました。それを消したかったきゅうこが、ソラシドを狙いました。'
  },
  'END-DK3': {
    t: 'ききが解く道の終わり。ききは決め台詞の前に、柱時計の時刻をもう一度だけ数え直そうとしました。ききのノートは、事件の答えのすぐそばまで届いていました。だからこそ、それを確かめられて困る人物が、近くで見ていたのです。振り子の音が止まったのは、その人物が手で押さえたから。そこで「止まったんじゃない、押さえている」と気づいてしまったききは、一人のまま口をふさがれました。ノートの最後の1文字が途中で折れているのは、その瞬間です。数え直しは、みんなが戻るのを待ってから。そうすれば、ききは決め台詞まで言い切れます。',
    a: '振り子を押さえたのはきゅうこ。柱時計を毎晩13分進めていたのは、ねじ巻き係のきゅうこでした。ききが数え直そうとした針のずれこそ、事件の決め手です。'
  },
  'END-X17': {
    t: 'みゅあの道の第4章。真夜中の柱時計の前に一人で座ったみゅあは、うとうとしたあと、文字盤のガラスに映る物で目を覚ましました。柱時計の前で、誰にも見られたくない何かをしていた人物がいたのです。その姿を、みゅあはガラス越しに見てしまいました。黒いサンタは、見張りが眠ったと思って近づき、目を開けたみゅあに気づいた——だから止めるしかなかった。毛布の中の編み棒は、みゅあがみんなへの贈り物をこっそり編んでいた証。見張りは二人で、または時計の見えない場所でするのが、この夜を越える道です。',
    a: '時計に手をかけていたのはきゅうこ。ねじ巻き係として、毎晩針を13分進めていました。鐘が早く鳴る理由を、みゅあは偶然、その目で見てしまったのです。'
  },
  'END-J4': {
    t: '別の犯人の道。この世界では、最初に亡くなる人が本編と違い、黒いサンタの服を着ているのも本編とは別の人物です。鍵のかかった開かずの部屋で鳴るオルゴールは、その人物が毎晩ねじを巻いているもの。名探偵は一人で見に行き、部屋の中の背中を見たあと、暗がりで倒されました。廊下で鳴った「たくさんの鍵の音」は、この世界の謎を解く手がかりの1つですが、見えたままを信じると間違えます。宿の鍵を誰が、何本持っているのか。そこを確かめてから名指しに進むのが、この道の正しい読み方です。',
    a: 'この世界の黒いサンタはイチーカ。カノンの子どもは女の子だと信じていたイチーカは、カノンの子どもを名乗ったきゅうこを偽者と思いこみ、親子の部屋を守るために手にかけてしまいます。開かずの部屋の鍵は、首にかけた祖父の1本だけ。鍵の束の音は、疑いを別の人へ向けるための物でした。'
  },
  'END-X9': {
    t: '第2章、拾った楽譜の切れ端をポケットに入れたまま、黒羽の部屋の前を通ったことが効いた結末です。黒羽は前の晩に楽譜のケースを盗まれ、さらに招待状や手紙を、自分への脅しだと受け取っていました。だから切れ端を持つ名探偵を「あいつの差し金」だと思いこみ、裏の薪小屋へ閉じこめたのです。黒羽が言う「あいつ」は宿の中の誰かではなく、黒羽の古い記憶の中の人物。その夜は停電と鐘で宿じゅうが騒ぎになり、黒羽自身も朝を迎えられなかったため、薪小屋のかんぬきのことを知る人がいなくなりました。切れ端は拾っても、ポケットにしまわず誰かに渡せば、この結末は避けられます。',
    a: '黒羽が恐れていた「あいつ」は、12年前の聖夜に亡くなったカノン。黒羽はその曲を自分の名前で出し、柱時計を13分進めてカノンを締め出す原因を作りました。招待状をカノンの仕返しだと思いこんでいたのです。その夜、黒羽もきゅうこに裏口の外へ誘い出されて亡くなりました。'
  },
  'END-X10': {
    t: '第4章、開かずの部屋で、イチーカがこの部屋を12年間閉じてきたわけを話している最中に、窓の外から叩く音がします。みんなが話に聞き入っていたあいだ、名探偵だけが窓に寄り、掛け金を外しました。窓は吹雪ごと内側へ叩きつけられ、ランタンが倒れて部屋は真っ暗に。もちまるが手さぐりで灯りを点け直すまでの、ほんの数秒のうちに、名探偵は消えていました。窓の下の雪が平らなままなのは、真下へ落ちたのではないということ。この結末だけは、本編を最後まで読んでも、誰が窓を叩いたのかがはっきりしない「余白」として残されています。その夜から宿じゅうの窓が叩かれるようになったのも同じです。叩く音に応えず、イチーカの話を最後まで聞けば、この部屋の本当の意味が分かる本編へ進めます。',
    a: 'あの部屋は12年前、カノンとその子どもが泊まった部屋。窓を叩いた主は本編でもはっきりしませんが、母の部屋に人が集まるのを遠ざけたかったのは、きゅうこだけでした。'
  },
  'END-X11': {
    t: '第5章、2つの選択が重なったときだけ開く結末です。まず前の晩、名探偵がみんなの前で「写真の話」をしたこと。それを聞いた黒いサンタは、名探偵を手ごわい相手として見張り始めました。そして白瀬が運び出されたあと、名探偵が一人で鏡の裏の奥へ残ったこと。羽目板がきしんだのは、そのとき近くに黒いサンタがいたからです。閉じた鏡には、内側に指をかける所がありません。外から閉められた名探偵は、鏡1枚向こうのみゅあの声を聞きながら、出口を探して奥へ進み、途中で連れ去られました。引っかき傷が途中で途切れているのはそのためです。写真のことを話さないか、奥へ一人で残らなければ、この結末にはなりません。',
    a: '鏡を閉じたのはきゅうこ。白瀬もこの夜の前に、同じ鏡の裏へ閉じこめられて亡くなっています。12年前、白瀬が閉めた扉と同じ冷たさの中へ——それがきゅうこの狙いでした。'
  },
  'END-X12': {
    t: '第6章、ドラのかばんから黒いサンタの服が出てきました。ドラは本当に入れた覚えがありません。誰かがドラを犯人に見せるために、こっそり入れたのです。名探偵はドラを守るつもりで服を暖炉で燃やしますが、それは「証拠を消した」と見られ、名探偵自身が疑われて客室に閉じこめられました。鍵はソラシドが持っていたのに、朝には部屋が空。この宿には、壁の中を通って部屋に出入りできる道がある——黒いサンタはそこから入り、名探偵を連れていったのです。服を燃やさずにみんなで調べれば、それは本編で大事な手がかりになります。',
    a: '服をドラのかばんに入れたのはきゅうこ。楽器のケースに2着あった黒いサンタの服の1着です。ドラはきゅうこの正体に気づいていて、それでも黙っていました。服を燃やした名探偵を消したのは、通り道を使えるきゅうこです。'
  },
  'END-X13': {
    t: '第6章、オルゴールの出どころを聞き分けようと、名探偵が柱時計の振り子を止めました。この柱時計は、宿で起きていることの中心にある物です。止めた瞬間、時計に近づかれて困る人物にとっては、名探偵がそこに気づき始めたように見えました。止めたはずの時計が1度だけ鳴ったのは、その人物がすぐ後ろにいたしるし。名探偵はそのあと誰かに襲われ、意識が戻らないまま、振り子に合わせて数を数え続けました。数えていたのは、時計のずれだったのかもしれません。時計には手を触れず、オルゴールは2階の壁の中から聞こえていると気づけば、本編へ進めます。',
    a: '時計に手を入れて鐘を鳴らしたのはきゅうこ。毎晩13分進めていた針を、名探偵に確かめられたくなかったのです。数えていた数は、たぶんその13分の分。'
  },
  'END-X14': {
    t: '推理を外したあとの後半、もみの木の下からは、亡くなった人の箱だけが消えていきます。黒いサンタは、狙った人の箱を自分の手もとへ移していたのです。名探偵が暗がりで見つけた11番目の箱は、黒いサンタが新しく置いた予告。そこに名探偵の名前があったのは、推理を外した名探偵が、それでも黒いサンタに近づきつつあったからです。予告の夜、鐘が鳴るたびにろうそくが消えたのは、壁の中の通り道からの風と人の手。ドラがずっと扉の前にいても、黒いサンタは扉を使いませんでした。暗がりに手を入れなければ、予告は来ません。',
    a: '箱を集めていたのはきゅうこ。狙ったのは12年前に関わった人の箱でした。名探偵への予告は、真相に近づかれたことへの焦りです。'
  },
  'END-A2': {
    t: '第3章、裏口の戸の隙間の緑の毛くずを決め手に、ドラを閉じこめた道です。ドラは翌朝「おでが、やった」と認めましたが、ドラ自身は何をしたとも具体的には言っていません。名探偵たちが「事件は終わった」と見張りをやめたその一晩で、白瀬が消えます。白瀬は12年前の出来事を、その夜みんなに話すつもりでした。黒いサンタにとって、それは何より困る話だったのです。毛くずはドラの帽子と同じ色でも、それだけでは足りません。決め手が早すぎた——ドラの部屋の扉は一晩じゅう外から閉まっていたのに、白瀬は消えた。それが、ドラではない何よりの証拠です。',
    a: 'ドラは停電の夜、泣いて戻るきゅうこを見て、黙ると決めていました。毛くずは、ドラの帽子からきゅうこが取った物。白瀬が話そうとしたのは、12年前に黒羽に言われて裏口のかんぬきを閉めたこと。それを話される前に、きゅうこは白瀬を鏡の裏へ連れていったのです。'
  },
  'END-M1': {
    t: '第7章の名指しで、ももすけを挙げた結末です。ももすけが黒いサンタだと示す手がかりは、実はどこにもありません。名指しされて誰にも手を取ってもらえなかったももすけは、夜のうちに一人で玄関を出て、ふもとへ向かいました。怖がりで、夜の雪が最も嫌いなももすけが、それでも出ていくほど、宿の中に居場所がなかったのです。足跡が吹きだまりで消えた先は書かれません。ただ、もみの木の下からももすけの箱まで消えていたことが大事です。物語の後半、木の下から消えるのは「狙われた人の箱」——つまり、ももすけは自分で出ていっただけではなく、黒いサンタにとっても狙う相手だったということ。名指しは事件を止めず、狙われていた人を宿の外へ追い出しただけでした。',
    a: 'ももすけは12年前、幼い客としてこの宿にいて、窓の外の母を「黒いサンタ」と呼んで泣いた子どもでした。大人たちが扉を開けなかった理由の1つ。きゅうこにとって、ももすけは許せない相手で、同時に一緒に笑ってきた友達でした。'
  },
  'END-M2': {
    t: '第7章の名指しで、もちまるを挙げた結末です。もちまるは宿の鍵の束を預かっているので、どの部屋にも入れる——その筋は通っていますが、黒いサンタは鍵を使わずに部屋へ出入りできます。だから、もちまるを疑っても事件は止まりません。もちまるは疑われた夜も火の番をやめず、薪小屋と暖炉を何度も往復していました。その途中、薪小屋の床板のずれた所——壁の中の通り道の出口の1つ——から出てきた黒いサンタと鉢合わせしたのです。もちまるが死んだのは、狙われたからではなく、見てしまったから。鍵だけで名指しを決めないことが、この分かれ道の答えです。',
    a: '薪小屋の床板の下は通り道につながっていて、きゅうこはそこから出入りしていました。もちまるは12年前もこの宿の世話役で、鐘が早かったことを帳面に書いていた人。きゅうこが狙ったわけではありませんでした。'
  },
  'END-M3': {
    t: '第7章の名指しで、もう亡くなった人を挙げた結末です。「犯人は死んだ人だった」と決めれば、残った誰も疑わずにすみます。みんなが少しほっとして見張りをやめた——それこそ黒いサンタの待っていた隙でした。その夜、足をけがして一人で寝ていたえるびんの部屋の窓が開けられます。シーツの赤い跡が窓へ引きずられたように続くのは、けがの足で逃げられないまま、窓から運び出されたから。もみの木の下からえるびんの箱が消え、代わりに置かれた「おばけのせいにしたね」の紙は、名指しの場にいて、それを聞いていた生きている誰かからの返事です。亡くなった人を選んだのは推理ではなく逃げ道で、黒いサンタはそれを笑ったのです。',
    a: 'えるびんの家は12年前、カノンが最後に薬をもらったふもとの薬屋。きゅうこが狙う人の一人でした。見張りがなくなった夜を、きゅうこは逃しませんでした。'
  },
  'END-M4': {
    t: '名探偵が自分の名前を挙げた結末です。名探偵は黒いサンタではありません。それでも「自分を閉じこめればみんなが眠れる」と考え、推理から降りました。黒いサンタにとって、最も手ごわい相手が自分から鍵のかかった部屋に入ったのです。扉の外では、一晩に1人ずつ、えるびん・ももすけ・もちまるがいなくなりました。名探偵が聞いた音——窓、はしご、振り子——は、どれも壁の中の通り道を使う黒いサンタの動きです。山道があいた朝、迎えたのは半分だけの顔。自分を疑うことと、推理をやめることは違う、という結末です。',
    a: 'えるびん・ももすけは12年前に関わった家の人として、もちまるは柱時計の前で見てしまった人として、きゅうこの手にかかりました。名探偵を閉じこめたことで、きゅうこを止める人がいなくなったのです。'
  },
  'END-M5': {
    t: '名指しで、もう一人の名探偵——張り合ってきた相手の名前を挙げた結末です。疑われた相手は「自分で確かめる」と、壁の中の通り道へ一人で入りました。通り道は黒いサンタの庭のような場所で、来た道を戻る前に後ろから殴られ、鏡の裏の行き止まりへ運ばれます。白瀬が発見されたのと同じ場所です。鏡は内側からは開かない作りで、明け方に聞こえた「こつん」は、最後の力でそれを叩いた音でした。ライバルを疑ったことで、最も頼れる味方が一人になった。名指しの前に、相手のアリバイ(停電の時に誰の隣にいたか)を思い出すことです。',
    a: '通り道で待っていたのはきゅうこ。名探偵が通り道の端から端まで見れば、屋根裏の隠れ家にたどり着いてしまう。だから、その手前で止めました。'
  },
  'END-M6': {
    t: '名指しでみゅあを挙げ、その夜だけ部屋に閉じこめた結末です。みゅあが夜中の台所で何かを隠していたのは、人数分の黒いマフラーをこっそり編んでいたから。黒いサンタとは関係がありません。その夜、ホールでは別のことが起きていました。ももすけが「屋根裏から、いなくなった友達の声がした」と言い出し、ドラは何かを言いかけてやめ、ももすけを自分のそばに置きます。けれどドラがうとうとした間に、ももすけは毛布を抜け出し、暖炉の脇の板の奥のはしごへ向かいました。声の主を自分で確かめたかったのです。朝、そのはしごの下で倒れていたのが、ももすけでした。閉じこめた部屋からは一晩じゅう編み棒の音がしていて、それがみゅあの無実の何よりの証拠です。名指しのあとで「もっと考える」を選べば、物語は後半へ続きます。',
    a: '屋根裏の声は、隠れていたきゅうこ。ももすけは12年前、窓の外の母を「黒いサンタ」と呼んだ子どもでした。きゅうこにとって、狙う理由のある一人です。'
  },
  'END-M7': {
    t: '名指しでききを挙げ、その夜だけ部屋に閉じこめた結末です。ききは閉じこめられる前に、見張りのノートを名探偵に預けました。ここまでの夜、事件が起きた時刻と、そのときホールにいた人は、全部このノートに書かれてきました。ノートがあるかぎり、黒いサンタは「いつ、どこにいなかったか」を記録されてしまうのです。その夜は誰もノートを開かず、黒いサンタはそれを知っていました。名指しはホールでみんなの前で行われたからです。2階で窓が1度きしんだのは、けがで一人寝ていたえるびんの部屋へ、窓から入った音。ききは閉じこめられた部屋の中で起きていて、その音の時刻を書こうとしていました。名指しされても、最後まで見張りを続けていたのは、ききだけだったのです。',
    a: 'えるびんの家は、12年前にカノンが薬をもらったふもとの薬屋。窓から入ったのはきゅうこでした。'
  },
  'END-M8': {
    t: '名指しでえるびんを挙げ、けがの足のまま部屋に外から鍵をかけた結末です。えるびんは黒いサンタではありません。むしろ、黒いサンタに狙われている側の一人でした。鍵の束からえるびんの部屋の鍵が抜かれていたのは、夜中に誰も扉を開けて助けに入れないように、黒いサンタが先に取っていたから。窓から入ってきた黒いサンタに気づいたえるびんは扉を叩き続けましたが、みんなは「閉じこめた人が騒いでいる」と思い、誰も起きていきませんでした。疑って閉じた扉が、助けを求める声までふさいだ結末です。',
    a: 'えるびんの家は、12年前にカノンが最後に薬をもらったふもとの薬屋。えるびん自身は覚えていませんが、きゅうこにとっては12年前の聖夜に関わった家の人でした。'
  },
  'END-M9': {
    t: '名指しでイチーカを挙げ、開かずの部屋で休んでもらった結末です。イチーカは12年前からこの宿を守ってきた人で、怪しく見えたのは、開かずの部屋に関わる秘密を一人で抱えていたから。黒いサンタではありません。その夜、オーナーの代わりを任されたもちまるは、鍵の束を握って柱時計の前に座り続けました。黒いサンタにとって、宿の真ん中のホールに一晩じゅう人がいるのは困ることです。灯りが消えた一瞬、もちまるは後ろから殴られました。鍵が1本も欠けていなかったのは、黒いサンタが鍵を必要としていないからです。',
    a: '柱時計は、きゅうこが毎晩13分進めていた物。その前にもちまるが一晩じゅう座っていれば、仕掛けが見られてしまう。もちまるは、見てしまうかもしれない位置にいたのです。'
  },
  'END-K1': {
    t: '名指しのあと、「まだ生きているのかもしれない」と、みんなで宿じゅうを探しに出た結末です。けれど、明かりを手に大声で名前を呼んで回れば、探す側の居場所は相手に筒抜けです。みんなが1階を探していたころ、2階のえるびんの部屋の窓が開き、暖炉わきのはしごの下でももすけがいなくなりました。守る人が誰もいない部屋が、2つできていたのです。「ちがうよ」の紙は、止まったオルゴールの上——その人物にとって大切な物の上に置かれていました。名指しのどこかが違っていた、と誰かが言い残したのです。探しに行く前に、名指しの答えをもう一度確かめるのが、この分かれ道の正しい順番です。',
    a: '名前は合っていました。違ったのは、わけのほう。きゅうこは「同じ寒さを」と、12年前に母を締め出した人たちを狙っていました。そこに届かないまま追いかけたことが、きゅうこを追いつめ、えるびんとももすけを連れていかせたのです。'
  },
  'END-L2': {
    t: '推理を外したあとの後半、もちまるの見回りについていった夜の結末です。柱時計の前で、黒いサンタが文字盤に手をかけている所を、二人で見てしまいました。黒いサンタはそれ以来、二度と現れません。見られたことで、黒いサンタは続けてきた夜を終わりにしたのです。だから「もう誰もいなくならなかった」。けれど正体は分からないまま、山を下りる日が来ます。もちまるの帳面には、12年前にも鐘が早かったという一行があり、そのそばに今年の帳面が並べられました。2冊の背表紙が同じ色に褪せていたことが、この事件が12年前とつながっていることを示しています。',
    a: '文字盤に手をかけていたのはきゅうこ。ねじ巻き係として毎晩13分進めていた針を、もちまるに見られました。12年前の13分を知る帳面の持ち主に見られたことで、きゅうこは計画をやめ、山に消えました。'
  },
  'END-L1': {
    t: '後半、残った6人が「誰の名前も選ばない」と決め、背中を合わせて山道があくのを待った結末です。3晩、鐘は鳴ったのに、誰もいなくなりませんでした。黒いサンタは「一人になった人」しか狙えない——6人が離れなかったことが、何よりの守りになったのです。けれど黒いサンタがいなくなったわけではありません。山道があく朝、2階のオルゴールがふっと止まり、裏口から崖のほうへ一筋の足跡がついていました。最後まで宿のどこかにいた人物が、自分から出ていったしるしです。屋根裏を調べても、冷えた毛布と止まったオルゴールだけ。ドラがリボンに顔をうずめて黙っていたのは、何かを知っていたからかもしれません。命は守れたが、答えは山に消えた結末です。',
    a: '隠れていたのはきゅうこ。屋根裏で、母のオルゴールを巻いていました。名前を呼ばれないまま、最後は崖のほうへ一人で出ていきます。ドラがリボンに顔をうずめるのは、それを知っていたからです。'
  },
  'END-A': {
    t: '名指しで、名探偵がドラの名前を挙げた結末です。手がかりはどれもドラを指していました。裏口の戸の隙間の緑の毛くず、かばんから出た黒い服、停電の時に一人で台所にいたこと。名探偵はそれを1つずつ筋道立てて並べ、ドラは「おでが、やった」と認めます。けれど、よく読み返すと、ドラは自分が何をどうやったのかを一度も話していません。どうやって閉め出したのか、どこを通ったのか——名探偵の推理にうなずいただけです。言い訳の1つもせず、山を下りる顔がおだやかだったこと、ポケットからのぞくローズ色のリボンがドラの物ではないこと。これは「偽りの解決」で、本当の答えは、ドラがなぜ自分から認めたのかを考えた先にあります。',
    a: 'ドラは停電の夜、食料庫から出た所で、黒い服で泣きながら戻るきゅうこを見ました。それからずっと、きゅうこの代わりに疑われる役を引き受けていたのです。毛くずも黒い服も、きゅうこがドラに向けて仕込んだ物。リボンはきゅうこの物で、崖で拾ってから手放しませんでした。'
  },
  'END-B': {
    t: '推理を外したあとの後半で、残った人たちが黒いサンタを決めて閉じこめた結末です。決めた相手は黒いサンタではありません。だから鍵をかけても、事件は止まりませんでした。また早く鳴った鐘と停電は、本物の黒いサンタがまだ動いているしるし。閉じこめた部屋が空になり、赤い筋だけが残ったのは、黒いサンタが壁の中の通り道を使って、鍵のかかった部屋に入り、閉じこめられた人を連れていったからです。黒いサンタだと決められた人は、結果として最も逃げられない場所にいました。間違った名前で鍵をかけることの怖さを描いた結末です。',
    a: '鐘を早く鳴らしたのも、部屋に入ったのもきゅうこ。屋根裏に隠れたまま、通り道で宿じゅうを動いていました。'
  },
  'END-DE2': {
    t: 'えるびんが解く道で、「閉まった所を思いどおりに開けられる人」としてイチーカを挙げた結末です。えるびんの読みは途中まで正しかった——閉まっているはずの所から出入りしている人がいる。けれど、それは鍵を持つ人ではなく、鍵の要らない道を知る人でした。イチーカは12年前から開かずの部屋の鍵を守ってきただけで、黒いサンタではありません。柱時計の前に一人で座ったイチーカは、鐘の音と一緒に暖炉わきの板の隙間から来た誰かに連れていかれます。えるびんが最後に気づいた「鍵の要らない道は、いつも写真の端に写っていた」が、この道の本当の答えへの入口です。',
    a: '暖炉わきの板の奥は、宿の壁の中の通り道。そこから来たのはきゅうこです。イチーカは12年前、カノンの子どもを女の子だと思いこんでいて、きゅうこの正体には最後まで気づいていませんでした。'
  },
  'END-DK2': {
    t: 'ききが解く道。ききのノートには1つだけ合わない数——毛くずの長さ「約2センチ」——がありました。ききはそれを自分の測りまちがいにして、ドラの部屋へつながる通り道の推理に合わせてしまいます。けれど、ききの数は正しかったのです。毛くずの長さが合わないということは、それがドラの帽子から自然に落ちた物ではないということ。ドラを閉じこめた次の朝、もみの木の下の箱が1つ減っていました。犯人は閉じこめられた部屋の外にいたのです。合わない数を、合わせるために消してはいけない。ききの道らしい、数にまつわる失敗の結末です。',
    a: '約2センチの毛くずは、ドラの帽子からきゅうこがちぎって置いた物。合わない数の向こうに、仕込んだ手がありました。'
  },
  'END-DM2': {
    t: 'みゅあが解く道の名指しの場面で、黙りこむドラに、みんなの前で答えを迫った結末です。みゅあの見立ては正しかった——ドラは誰かのために黙っています。けれど、それを大勢の前で問いただしたことで、ドラは逃げ場を失い、「おでが、やった」と全部を引き受けて山を下りました。ドラが守ろうとした相手は、ほかにいます。ドラが去ったあとの夜、柱時計がまた早く鐘を鳴らしたのは、本当の黒いサンタがまだ宿の中にいるしるしです。問い詰める前に、ドラが「誰を」守っているのかを考えるのが、この道の正しい順番でした。',
    a: 'ドラが守っていたのは、停電の夜に泣いていたきゅうこ。ほどくべきだったのはドラの糸ではなく、きゅうこの「理由の言えないないしょ」——鼻歌の糸のほうでした。'
  },
  'END-B2': {
    t: '屋根裏で真相の全部が語られたあと、名探偵が「ふもとの大人には本当のことを言わない」と決めた結末です。犯人をかばう気持ちは本物でした。けれど、ノートを破り写真を消しても、黒いサンタの服はドラのかばんから出てきた物として残っていました。大人たちは、服の出てきた所を素直に信じます。ドラは「おでのだ」と言って山を下りました。ドラはずっと前から、こうなる覚悟で黙っていたのです。名探偵が本当のことを言わなかったせいで、ドラの嘘が「事実」になってしまった——かばう人が2人になると、本当のことは誰の口からも出てこない、という結末です。',
    a: '12年前、誰も扉を開けなかった。だから今度は閉めないでおく——その気持ちから出た沈黙が、きゅうこの代わりにドラを山の下へ送りました。きゅうこ自身が全部を引き受けると言った真エンドと、ちょうど逆の形です。'
  },
  'END-G': {
    t: '物語の本当の結末です。12年前の聖夜、ふもとの薬屋へ薬をもらいに行ったカノンは、鐘を目印に宿へ戻ると約束していました。ところが黒羽が柱時計を13分進め、白瀬はその早い鐘で裏口のかんぬきを閉めた。カノンは閉め出され、雪の中で亡くなります。その子ども・きゅうこは12年後、ねじ巻き係として同じ13分を作り直し、母を閉め出した人たちに「同じ寒さを」と黒いサンタになりました。最後の選択で、吹雪へ走るきゅうこを追いかけずに、母の子守歌を裏口で鳴らしたのは、12年前に誰もしなかった「扉を開けて待つ」ことをやり直したから。罪は消えず、きゅうこはふもとで全部を引き受けます。それでも、帰ってくる場所は残りました。'
  },
  'END-G2': {
    t: '屋根裏で真相が語られたあと、吹雪へ走るきゅうこを名探偵が走って追いかけた結末です。腕はつかめたのに、振りほどかれました。きゅうこは「お母さんの所へ行く」と言っていた——12年前に母が亡くなったのと同じ雪の中へ、自分から向かったのです。追いかける手は、きゅうこにとって「捕まえに来た手」にしか見えませんでした。真エンドとの違いは、帰り道を示したかどうか。12年前、カノンは鐘の音を目印に戻ろうとしました。だから必要だったのは腕をつかむことではなく、母の子守歌で「ここに扉が開いている」と知らせることでした。春に届いた名前のない小包のオルゴールが、きゅうこの最後の返事です。'
  },
  'END-N': {
    t: '推理を外したあとの後半で、ようやく黒いサンタの正体を言い当てた結末です。崖で消えたのは見せかけで、ずっと屋根裏に隠れていた——そこまでは届きました。けれど「なぜ、こんなことをしたのか」が繋がらないまま後半へ進んだぶん、亡くなる人が増え、クリスマスは過ぎていました。ドラがふもとへ持ち越した「話さなきゃいけないこと」は、ドラが最初からずっと黙っていたことの中身です。1回目の推理で、正体だけでなく理由まで届けば、真エンドへの道が開きます。',
    a: '理由は12年前の聖夜。柱時計を13分進めた黒羽と、その早い鐘で裏口を閉めた白瀬のせいで、きゅうこの母カノンは雪の中で亡くなりました。ドラは停電の夜にきゅうこを見て、それからずっと黙っていたのです。'
  },
  'END-G3': {
    t: '真エンドのあとに開く、出発の朝の選択で、雪がやむまで出発を見送った結末です。助手たちが山へ行かなかったので、ペンションでは「事件」は起きていない——はずでした。けれど、きゅうこは招待状が届いた日の夜から姿を消し、一人でペンションへ向かっていました。招待状を出したのは、きゅうこ自身。「鐘は、ちゃんと鳴らしておくから」は、12年前の母のための鐘のことです。みんなが来なかった宿で、きゅうこが一人で何をしたのか、何をしなかったのかは書かれません。事件が起きなかった世界にも、救われていない人がいた、という結末です。'
  },
  'END-DE1': {
    t: 'えるびんが本編の謎を解いた道の結末です。えるびんの解き方は「立っていた場所と、向いていた先を組み立てる」。写真の奥の影、鏡の裏、はしごの上、裏口のガラスに映る雪の向き——どれも「後ろから見ていた人」の位置をたどって、屋根裏のきゅうこにたどり着きました。えるびんは12年前、カノンが薬をもらったふもとの薬屋の子どもで、だからこそ狙われ、はしごから押されています。それでも「ずっと後ろにいたのは、俺だけじゃなかった」と、同じように後ろから見ていたきゅうこを責めませんでした。返されたカメラの写真が1枚も消されていないのは、きゅうこなりの謝り方です。'
  },
  'END-DK1': {
    t: 'ききが本編の謎を解いた道の結末です。ききの解き方は「数えて、表にして、はみ出しを指す」。停電の時間、柱時計のずれ、毛くずの長さ、木の下の箱の数——数の合わない所に、きゅうこの手がありました。最初の夜に数えた箱は10。きゅうこの箱も、その10に入っていました。だから最後の呼びかけは「1つも減らさせない」。数で人を追いつめるのではなく、数で人を呼び戻したのが、ききの道の答えです。屋根裏から下ろした黒羽と白瀬の箱を足して、10の箱がやっと開けられます。'
  },
  'END-DKN1': {
    t: 'ききの道で、後半になってから黒いサンタの正体を言い当てた結末です。崖のふちの足跡が「行きの分だけ」だという数のおかしさから、生きて隠れていることまでは届きました。けれど「どうして」は、数だけでは繋がりませんでした。理由の手がかりは、数ではない所にあったのです。そこに届かないまま後半へ進んだため、亡くなる人が増えました。ノートに並ぶ線を引いた名前は、間に合わなかった数。もちまるの帳面の最後の「メリークリスマス」と人数分のクッキーが、遅すぎた答え合わせのように残ります。',
    a: '数で届かなかった理由は、12年前の聖夜にきゅうこの母カノンが閉め出されたこと。もちまるの帳面の「0時の鐘、なんだか早かった」は、その夜の13分を書きとめた一行でした。'
  },
  'END-DM1': {
    t: 'みゅあが本編の謎を解いた道の結末です。みゅあの解き方は、人の「ないしょ」を1本ずつほどくこと。イチーカの部屋、白瀬の12年前、自分のマフラー、ドラがかばう理由——最後に、理由の言えないないしょが1本だけ残りました。きゅうこの鼻歌、母の子守歌です。みゅあは吹雪の中のきゅうこを追わず、「ここで待ってる」と言いました。12年前、待っていてもらえなかった母と子どもへの、最も近い答えです。ドラのないしょを無理にほどかず、ドラ自身が話すのを待ったことも、この道の大事な選択でした。'
  },
  'END-DMN1': {
    t: 'みゅあの道で、後半になってから黒いサンタの正体を言い当てた結末です。崖で消えたのが「落ちたふり」だというないしょは見抜けたのに、なぜそんなことをしたのかという糸だけは、ほどけませんでした。みゅあが最後まで気にしていた「理由の言えないないしょ」が1本、ほどけないまま残っていました。後半へ進むあいだに、ももすけ・えるびん・もちまるが亡くなりました。人数分編んだマフラーの数と、渡せる人の数が合わない。ないしょにしている場合ではなかった、とみゅあ自身が言う結末です。',
    a: '鼻歌は、きゅうこの母カノンの子守歌。12年前の聖夜、母は早すぎた鐘で閉め出され、雪の中で亡くなりました。その糸をほどけていれば、真エンドの「待つ」選択へ届いていました。'
  },
  'END-DM3': {
    t: 'みゅあの道の最後、子守歌に立ち止まったきゅうこへ、マフラーを持って駆けよった結末です。みゅあは「顔を見れば分かる」と信じていました。けれどきゅうこにとって、顔を見られることは、自分がしたことを全部見られることでした。「今、顔、見られたら、戻れなくなる」——近づくほど、きゅうこは吹雪の奥へ下がります。真エンドとの違いは、待つか、迎えに行くか。12年前、カノンの帰りを待つ人がいなかったからこそ、ここでは「扉の前で待つ」ことが答えでした。春になっても何も見つからなかったことだけが、ドラから伝えられます。'
  },
  'END-O': {
    t: '真エンドのあと、第1章の「誰の推理で追う？」で、推理をお休みしてクリスマス会の飾りつけを手伝った、おまけの結末です。真相を知ったあとだからこそ選べる、事件の起きなかった一日。翌朝ソファで眠る7人の黒いサンタは、クリスマス会の余興で着た衣装です。黒羽まで着せられて「二度と着ない」と言い、えるびんは写真を7枚撮っていました。本編では人を怖がらせ、閉め出し、連れ去った黒い服が、ここではみんなで笑って着る余興の衣装になる。黒いサンタの服が、ここではただの楽しい衣装になる——本編を読み終えた人へのちょっとしたごほうびです。'
  },
  'END-O2': {
    t: '第7章、黙りこむドラを前に、ソラシドがワトソンくんの「奥の手」を使った、おまけの結末です。奥の手は、ドラを眠らせる「眠りの針」。眠ったドラのひじかけ椅子の後ろに回りこみ、ソラシドがドラの口を借りて推理を語る——どこかで見た名探偵の名場面のパロディです。ところが針は1本きりで、黒いサンタの正体を言う前に使い切ってしまいます。その夜からドラは「眠りのドラ」と呼ばれ、謎が出るたびに椅子へ座らされますが、針が無いと眠れず、ワトソンくんのいびきのまねで落ちがつきます。本編の推理の答えには関わりません。ソラシド派でだけ出る、息抜きの一幕です。'
  },
  'END-O3': {
    t: '第7章、黙ったままの名探偵の代わりに、みゅあの「助手の勘」に任せた、おまけの結末です。みゅあは手がかり帳を全部ひっくり返し、「夜に現れて、プレゼントに関わって、黒い服」——だから黒いサンタはサンタさん、と結論しました。暖炉の前に牛乳とクッキーと「じしゅしてください」のカードを置くと、朝にはクッキーが1枚もなく、カードの裏に太い字で「じしゅは しません。おいしかったです」。夜中に食べて返事を書いたのは、口のまわりのくずをぬぐうドラで、帽子からもくずが落ちています。みゅあは「勘が当たった」と大喜び。本編の黒いサンタの正体には触れない、息抜きの一幕です。'
  },
  'END-O4': {
    t: '真エンドのあと、第1章でコントローラーを置いた、おまけの結末です。この事件簿は、助手たちがゲーム機で遊んでいる「ゲームの中のお話」という外側の枠を持っています。最後まで読んだ人だけが、物語の中の事件を閉じて、画面の外の、誰もいなくならないクリスマスへ戻れる。きゅうこが「来年も耳あて持ってくる」と言うのは、ゲームの外のきゅうこが、ゲームの中のきゅうこと違って、ちゃんとみんなの輪の中にいるということです。'
  },
  'END-O5': {
    t: 'ききの道の第1章、ノートに数えていない「4つめの扉」を開けてしまった、おまけの結末です。台所の床下には、本編には無い秘密の部屋があり、ねじと歯車とランプの中に、ピースをした白衣の影——どこかでも見かける、発明好きの博士がいました。博士が作っていたのは、何でも数える「かぞえかぞえ装置」。数える係のききは、その装置に気に入られて、数を数え続ける側へ取りこまれてしまいます。朝、ノートの数が誰も書いていないのに増え続けているのは、ききが装置の中でまだ数えているから。最後の頁の『ネジ 1本』は、博士が数え忘れた部品です。本編とは関わりのない、起きなかった夜のお笑い話です。'
  },
  'END-O6': {
    t: '「かぞえかぞえ装置」を見たあと、同じ4つめの扉から煙が上がっていた、おまけの結末です。前の夜に数える係を取りこんでしまった博士は、今度は「自分で試してみる」と装置に入り、ピースの形のまま倒れていました。走り書きによると、博士は10万まで数えたかったのに、途中で止まってしまったらしい。ききは代わりにノートで10万まで数え切り、『100000』と書いた頁を閉じます。台所へ戻ると扉は消え、ノートの扉の欄は元の『3』のまま。ポケットで鳴ったネジ1本は、前のおまけで博士が数え忘れていた部品です。2つのおまけで1つの話になっていて、数えきれなかった最後の1つを、助手のノートが数えてあげた、という落ちです。'
  },
  'END-O7': {
    t: '真エンドと博士のおまけ2つを見たあと、第4章の台所で開く、おまけの結末です。扇風機4つ付きのそりで、吹雪の空から「救助隊」として降りてきた白衣の影。山道の雪を溶かそうとして、溶けた水を凍らせ、山道をつるつるの坂にしてしまいました。そり・扇風機・白衣だけが掘り出され、中身が無いのは、博士がもう次の発明へ向かったから。『次はドライヤー号で来ます』で、博士の3回目のおまけはおしまいです。'
  },
  'END-J3': {
    t: '別の犯人の道「十三人目の黒いサンタ」の犯人編。同じ夜を、黒いサンタになってしまったイチーカの目で読みます。イチーカは12年前、カノンが連れていた幼い子どもを「長い髪の女の子」だと覚えていました。だから「カノンの子ども」として現れた男の子のきゅうこを、親子の思い出を汚す偽者だと思いこみ、開かずの部屋で手にかけてしまいます。ほどけたリボンを「女の子の髪飾りの形」に結び直したのは、部屋を元どおりにするため。けれどそれは、きゅうこの髪には一度も似合わなかった形でした。12年守ってきた鍵の番人が、守るべき本当の客を、自分の手で失った話です。'
  },
  'END-PD1': {
    t: 'ドラの目で読む視点の編です。第2章の停電の夜、台所の奥の食料庫から出たドラは、裏口から戻ってきた黒い服のきゅうこと、すれ違いました。雪明かりに光る濡れた頬——泣いていたのです。ドラはその瞬間に「何も見てない」と決めました。毛くずも、かばんの黒い服も、自分が疑われるほうへ向いていくのを、ドラは止めませんでした。疑われているあいだは、誰もきゅうこの顔を探さないから。本編の偽りエンドで見せたおだやかな顔、崖で拾ったリボンを手放さなかったわけは、全部この夜から始まっています。'
  },
  'END-PD2': {
    t: 'ドラの視点の編で、停電の台所で、黒い服の背中に「きゅうこちゃん？」と声をかけた、もしもの結末です。本編のきゅうこは、ドラに見られたことを知りません。この世界では名前を呼ばれたことで、きゅうこは「ドラに知られた」と分かってしまい、ドラからも隠れなければならなくなりました。クッキーの缶が開けられないまま戻ってきたのは、その印です。ドラは誰にも言わず、きゅうこも何も言わない。黙っていることだけが2人をつなぐ糸になった——呼ばなかった本編のほうが、まだ近くにいられた、という話です。'
  },
  'END-PE1': {
    t: 'えるびんの目で読む視点の編です。えるびんは写真の奥の影を確かめに一人で通り道へ入り、はしごの上でカメラの紐をつかまれました。「白瀬さんの手紙に書ききれなかったことに繋がるかも」とカメラを離さず、突き落とされて足首と額をけがします。落ちる直前に影が息をのんだのは、きゅうこがえるびんを本気で傷つけたくなかったからかもしれません。えるびんの家は12年前にカノンが薬をもらったふもとの薬屋で、本人は覚えていなくても、きゅうこにとっては「関わった家の人」でした。いつも一番後ろから見ていた人が、同じように後ろにいた子どもに気づくまでの話です。'
  },
  'END-PE2': {
    t: 'えるびんの視点の編で、はしごの上でカメラを自分から差し出した、もしもの結末です。本編では奪われて押されますが、ここではきゅうこの手が空中で止まりました。「後ろにいた人だよね。俺も後ろが好きだから」——えるびんの言葉が、きゅうこを一瞬だけ黒いサンタでなくしたのです。翌朝返されたカメラの最後の1枚は、通り道の隙間から撮ったホールの灯り。屋根裏に一人でいるきゅうこが、ずっと見ていた景色でした。えるびんは撮った人が分かったから、誰にも見せませんでした。'
  },
  'END-PK1': {
    t: 'ききの目で読む視点の編です。白瀬が消えた夜、ききは鏡の前で一晩じゅう時刻を書き続けましたが、鏡の裏にいた白瀬の音は1つも届きませんでした。鏡は裏から閉めると内側の音を通さない作りで、白瀬はそのすぐ向こうで凍えていたのです。それでもききが書いたノートは、次の日、名探偵が「白瀬が消えた頃、誰がどこにいたか」を確かめる表になりました。そのときホールにいなかった人——それが決め手の1つになります。まちがえた数も消さずに残す、ききの記録の始まりの話です。'
  },
  'END-PK2': {
    t: 'ききの視点の編で、ノートを持って一人で2階の鏡の廊下へ上がった、もしもの結末です。本編では誰も聞いていない、鏡の向こうからの音を、この世界のききだけが聞きました。拍子を叩くような音——白瀬は、昔歌っていた子守歌の拍子で、自分がここにいると知らせていたのです。けれどききには、それが何の歌かも、鏡の開け方も分かりませんでした。翌朝、白瀬の指先は、ちょうどその拍子を叩いた高さで止まっていました。12年前の白瀬が、閉めた扉の向こうの音を聞かなかったのと、ちょうど逆の形です。'
  },
  'END-PM1': {
    t: 'みゅあの目で読む視点の編です。みゅあは毎晩、夜中の台所でみんなへのマフラーを編んでいました。停電の夜もその帰りで、袖に付いた黒い毛糸のくずが、あとで疑いの種になります。みゅあはクリスマスの朝に配ると決めていたので、疑われても黙っていました。同じ夜、食料庫から出てきたドラが真っ白な顔をしていたわけを、みゅあはまだ知りません(ドラは泣いているきゅうこを見ていました)。本編で手がかりのように見えた「黒い毛糸」は、事件とは関係のない、みゅあの贈り物のくずだったのです。'
  },
  'END-PM2': {
    t: 'みゅあの視点の編で、編みかけのマフラーをドラにだけ見せた、もしもの結末です。この夜のドラは、食料庫から出たところで泣いているきゅうこを見たばかり。そこへみゅあのないしょが加わり、ドラは2つのないしょを抱えることになりました。「どっちも守ってる」の「どっちも」は、みゅあのマフラーと、きゅうこのこと。みゅあは聞いてはいけない気がして、聞きませんでした。最も太い毛糸のマフラーは、重たいないしょを抱えたドラの首のためのものです。'
  },
  'END-PO1': {
    t: 'ももすけの目で読む視点の編です。停電の直後、ホールの窓の外に黒い影を見たももすけは、そのことを胸にしまいました。ももすけは覚えていませんが、12年前の聖夜、幼いももすけはこの宿にいて、窓の外の雪の中の人影——帰ってきたカノン——を「黒いサンタ」と呼んで泣き、大人たちは扉を開けませんでした。目をふさいだ温かい手の感じ、「黒いサンタ」と言うたびの胸の痛みは、その夜の記憶のかけらです。今夜の窓の外にいたのは、閉め出された黒羽か、戻るきゅうこか——この編でもはっきりさせません。'
  },
  'END-PO2': {
    t: 'ももすけの視点の編で、窓の外の影のことをドラにだけ話した、もしもの結末です。ももすけは「すぐ言っていれば黒羽さんは」と自分を責めますが、ドラは「ももは悪くない」とだけ言いました。ドラはそのとき、もう一つ別のこと——泣いて戻ったきゅうこ——を知っていたからです。「ももと、もう1人の分も起きてる」のもう1人は、きゅうこ。小指の約束でないしょを分けあったことで、ももすけは少し眠れるようになりました。12年前のももすけが言えなかった「外に誰かいる」を、今度は言えた、という話でもあります。'
  },
  'END-PQ1': {
    t: '犯人・きゅうこの目で読む視点の編です。最初の夜に楽譜のケースを持ち出し、ねじ巻き係として柱時計を毎晩13分進め、停電の夜に黒羽を裏口の外へ締め出し、鏡の裏で白瀬を、はしごでえるびんを——全部が、12年前に母を閉め出した人たちへの「同じ寒さ」でした。けれどドラが自分の代わりに疑われる声を壁越しに聞き、最後に自分の手で13分を戻します。吹雪の中で母と同じ13分の長さを知ったきゅうこを、オルゴールの音と、裏口で待つみんなの手が受けとめました。黒羽と白瀬の席が空いたままなのは、戻らないことだからです。'
  },
  'END-PQ2': {
    t: 'きゅうこの視点の編で、停電の夜、黒羽を締め出すかんぬきを「下ろせなかった」もしもの結末です。黒羽は雪まみれで戻り、その冬は誰も亡くなりませんでした。黒いサンタはただのいたずらとして忘れられ、楽譜の表紙の名前(本当は母の曲)は塗りつぶされたまま。きゅうこは何も話さず、母の歌だとも言えないまま、ねじ巻き係を続けます。白瀬が子守歌を弾きかけて手を止めたのは、白瀬もその曲を知っていたから。誰も死ななかった代わりに、12年前の真実も、母の名前も戻らなかった——救われたのかどうか、余白の多い結末です。'
  },
  'END-V1': {
    t: '【最期の頁】黒羽の目で読む、第2章の停電の夜です。黒羽は「楽譜を返す。裏口の外で」という紙に呼ばれて外へ出ました。そのあいだに、13分進んだ柱時計が23時47分に0時の鐘を打ち、裏口のかんぬきが下ろされます。12年前、黒羽自身が同じ13分を進め、カノンを閉め出しました。その同じ時間が、同じ扉の外で、黒羽に返ってきたのです。黒羽は最後まで、扉を閉めたのはカノンの亡霊だと思っていました。扉の内側にいたのがその子どもだったとは知らないまま。懐中時計が23時47分で止まっていたのは、その時刻です。'
  },
  'END-V2': {
    t: '【最期の頁】白瀬の目で読む、第5章の鏡の裏の夜です。白瀬は鏡の廊下で肩を叩かれ、気づいた時には鏡の裏の通り道にいました。鏡は内側からは開かず、音も通しません。翌朝の赤い手袋は、声の代わりに白瀬が自分で隙間から押し出した物。何十本もの引っかき傷は、12年前、自分が早い鐘でかんぬきを閉めた扉の向こうで、カノンも同じように叩いていたのだと思いながら残したものでした。書きかけの手紙は、その12年前のことをみんなに話すためのもの。ききには話せないままでした。'
  },
  'END-V3': {
    t: '【最期の頁】12年前の聖夜、熱を出した幼い子どものために、ふもとの薬屋で薬をもらって戻るカノンの目で読む結末です。宿の主人とは「0時の鐘で裏口を開けて待つ」と約束していました。けれど黒羽が柱時計を13分進めていたため、鐘は早く鳴り、白瀬はその鐘でかんぬきを閉めました。カノンが着いた時、扉はもう閉まっていたのです。窓の外の人影を「黒いサンタ」と呼んで泣いたのは幼いももすけ。2階では、きゅうこが母の歌を止めないようにオルゴールのねじを巻き続けていました。全ての始まりの夜です。'
  },
  'END-I1': {
    t: 'もしもの道。第5章で「夜になったら話す」と言った白瀬のそばを、名探偵が離れなかった結末です。本編の白瀬は、その夜のうちに鏡の裏へ連れていかれ、話せずに亡くなります。ここでは一晩そばにいたので、きゅうこは手を出せず、白瀬は朝、自分の口で「12年前、黒羽に言われて0時の鐘で裏口のかんぬきを閉めた。外にカノンがいるとは知らなかった」と話しました。それを聞いたきゅうこも、ホールで全部を打ち明けます。手袋が片方ずつなのは、閉めた人と閉め出された人の子どもが、並んでふもとへ下りるから。黙らなかった2人の結末です。'
  },
  'END-I2': {
    t: 'もしもの道。12年前の聖夜、宿の主人(イチーカの祖父)が「吹雪の中を戻ったなら階段が濡れているはず」と、カノンがまだ帰っていないことに気づいた結末です。主人は早い鐘で閉められた裏口のかんぬきを外し、灯りを並べました。カノンは無事に戻り、熱を出していた幼いきゅうこも朝には回復します。12年後、カノンは自分から「子守歌を歌わせて」と手紙を書き、親子で宿へ来ました。黒いサンタの言い伝えは生まれず、ふもとの薬屋(えるびんの家)の窓にも灯りがともる。扉を1つ開けておくだけで、全部が変わった世界です。'
  },
  'END-I3': {
    t: 'もしもの道。第2章の夜、名探偵がふと「この時計、13分進んでる」と気づいて針を戻した、一度きりの夜の結末です。きゅうこの計画は、13分早い鐘に合わせてできていました。鐘が23時47分に鳴らなかったので、黒羽を締め出すことも、停電も起きず、黒い服のきゅうこは柱時計の前で見つかります。誰も死ななかった聖夜。きゅうこはふもとで、楽譜のケースを持ち出したことも手紙のことも話すと決め、黒羽と白瀬も12年前のことを話しに同じ道を下ります。最初に時計に気づけていたら——という、最もやさしい答え合わせです。'
  },
  'END-H1': {
    t: 'もしもの道「十三番目の客」。宿帳の13行目に、誰のでもない名前がにじんで浮かんでくる怪談の夜です。この道は人の手ではない怖さだけで書かれていて、本編の事件とは関わりません。「見ない」を選んだ結末では、全員で手を握って朝まで数え続けました。手を離したあと、誰の手がどこにあったか、輪のつなぎ目がいくつだったかを、誰も確かめません。確かめれば、1人多かったと分かってしまうかもしれないから。食堂の誰も座っていない席の器が、それを静かに語っています。'
  },
  'END-H2': {
    t: 'もしもの道「十三番目の客」で、宿帳の13行目を最後まで読ませた結末です。浮かんできたのは、名探偵自身の字の名前でした。読み切った名探偵は、まるで宿の「13人目の客」の側へ入れ替わったように、翌朝からはじめからいなかったことになります。誰も覚えていないのに、みゅあは探偵の帽子を手放せず、もちまるは器を1つ多く出してしまう。記憶は消えても、体のどこかに残っている——本編のももすけが12年前を忘れていても「黒いサンタ」の言葉で胸が痛むのと、同じ形の怖さです。'
  },
  'END-H3': {
    t: 'もしもの道「十三番目の客」で、もちまるに宿帳を「世話役の決まり」で閉じてもらった結末です。読めない名前の上に『お客さま』、出発の欄に『朝』と書くことで、13人目を「迎えて、見送る客」にしました。怖がって追い払うのではなく、もてなして帰ってもらう。明け方、空になったスープの器と、出発の欄の小さな丸が、客がちゃんと帰ったしるしです。12年前、この宿で「迎えてもらえなかった客」がいたことを思うと、もちまるのこの一晩には、別の意味も重なって見えます。'
  },
  'END-J1': {
    t: '別の犯人の道で、名指しを当て、事件の終わりを見届けた結末です。この世界の黒いサンタはイチーカ。12年前の幼い子どもを女の子だと信じていたイチーカは、カノンの子どもを名乗るきゅうこを偽者と思いこみ、親子の部屋を守るつもりで手にかけました。手がかりは、首にかけた1本だけの鍵、蝶の形に結び直されたリボン、13分早い鐘。謎は解けても、開かずの部屋のベッドのきゅうこは目を覚ましません。イチーカは鍵をもちまるに渡し、自分からふもとへ向かいます。守り方を間違えた人の後悔の結末です。'
  },
  'END-J2': {
    t: '別の犯人の道の名指しで、もちまるを挙げた結末です。もちまるは鍵の束に合鍵を持ち、0時に見回りをしていた——筋は通って見えますが、この世界の黒いサンタは、首にかけた1本だけの鍵で開かずの部屋に出入りしていたイチーカでした。見張りが眠った明け方、名指しされた部屋の扉は開いていましたが、それはもちまるが出たのではなく、誰かが外から開けたから。楽器のケースの服がもう1着消えていたのは、黒いサンタがまだ止まっていないしるしでした。灯りが一つも残らなかった春、柱時計だけが13分進んだまま動いていました。'
  },
  'END-R1': {
    t: 'もしもの道「仮面のワルツ」。事件の起きなかった第1章の真夜中、仮面をつけた大人たちの恋の駆け引きの夜です。歌い手だった白瀬、ピアノの灰谷、楽譜の持ち主の黒羽。灰谷は白瀬に言いそびれた言葉を、ずっとピアノの音でしか伝えられずにいました。みゅあが「次は、あなたが踊る番です」と耳打ちしたことで、灰谷は初めて鍵盤から離れ、白瀬と踊ります。ホールの真ん中で何を話したのかは書かれません。翌朝、白瀬が一度も「ごめんなさい」と言わなかったのは、謝る相手ではなく、受け取る相手になれたからです。'
  },
  'END-R2': {
    t: 'もしもの道「仮面のワルツ」で、黒羽に懐中時計の話を聞いて引き止めた結末です。黒羽が時計の話に夢中になっているあいだ、ピアノは次の曲を弾かず、白瀬は誰の手も取らずに、昔の小さな店で歌っていた歌をひとりで歌いました。一番うしろの席の誰か——灰谷のためだけに歌っていた歌です。黒羽はその歌のあいだ一度も時計を見ませんでした。本編で時計の針を進めることになる人が、時間を忘れた一夜。灰谷の言葉は、その夜もふたの内側にしまわれたままです。'
  },
  'END-R3': {
    t: 'もしもの道「仮面のワルツ」で、みゅあが何もせずに3人を見守った結末です。黒羽は白瀬と踊りながら、白瀬が灰谷のピアノを聞いていることに気づき、「つまらん」と踊りをやめました。懐中時計をピアノの上に置いて去ったのは、残りの時間を2人に渡すという、黒羽なりの不器用な払い方。翌朝、ひと晩で遅れた時計を「たまには悪くない」と受け取ります。本編では時間を進めて人を閉め出す黒羽が、ここでは時間を人に譲った——同じ人物の、別の夜の顔です。'
  },
  'END-S1': {
    t: 'もしもの道「影だけの夜」で、窓辺の影を追い、みゅあが息をひそめて見守った結末です。停電の夜、カーテンに映った影は、カメラを持ったえるびんと、仮面を手にした白瀬でした。写真が苦手で目を伏せてしまう白瀬に、えるびんは「レンズじゃなくて、俺のほうを」と頼みます。白瀬は仮面ごしになら見られると答え、えるびんが仮面を下ろしたあと、2人の影は一度だけ重なりました。写真は1枚も撮られず、えるびんは「覚えておくほう」を選びます。翌朝、白瀬が目を伏せずにあいさつしたのは、その夜に見られることを怖がらなくなったからです。'
  },
  'END-S2': {
    t: 'もしもの道「影だけの夜」で、窓辺の影を追い、みゅあが思わず声をかけてしまった結末です。えるびんと白瀬の影が近づいた瞬間、「ろうそく、足りてる？」の一言で2人はばっと離れ、白瀬は「仮面を拾ってもらっていただけ」とごまかします。ききは仮面が一度も落ちていないことを数えていました。かわりに撮った、ろうそく1本のぶれた集合写真で、白瀬だけが目を伏せずに笑っています。邪魔をしたことは確かですが、2人がどこかほっとしていたのは、急ぎすぎずに済んだからでもありました。'
  },
  'END-S3': {
    t: 'もしもの道「影だけの夜」で、暖炉の前の影を追い、みんなでろうそくを遠ざけた結末です。停電で暖炉の火が小さくなり、寒さにふるえる黒羽のとなりへ、ドラが黙って座りなおしました。「わたしの隣は高くつく」と言う黒羽に、ドラは「つけにしとく」と返します。ドラは、黒羽が毎朝パンのいちばん固い所を取り、みんなにやわらかい方を残しているのを知っていました。見抜かれた黒羽は、懐中時計を止め、つけを払うように、ドラの頬へ一瞬だけ影を重ねます。翌朝の固いパンの1切れは、黒羽なりの「釣りはいらん」の続きです。'
  },
  'END-S4': {
    t: 'もしもの道「影だけの夜」で、暖炉の前の影を追い、きゅうこがドラをごはんに呼んでしまった結末です。黒羽の影がドラのほうへ傾いた瞬間、「七面鳥、まだ半分残ってるよ」の声でドラが立ち上がり、支えをなくした黒羽はソファに倒れたまま残されました。それでもドラは、つまみぐいをがまんして、いちばんいい所を半分だけ持って戻ってきます。2人で七面鳥を分けて食べる影は、もう恋の影には見えませんでしたが、もちまるの言うとおり、そのほうがこの2人らしい夜でした。'
  },
  'END-S5': {
    t: 'もしもの道「影だけの夜」で、ピアノのそばの影を追い、ソラシドがカーテンを閉じた結末です。停電で鳴らなくなったピアノのそばで、灰谷は白瀬のための曲を弾き終えたあとでした。イチーカは宿の主として、灰谷が一晩じゅう2階の扉ばかり見ていたことに気づいています。灯りを「お代」に1曲を受け取ったイチーカは、払いすぎた分の「おつり」として、外した手袋の指先と頬に唇を寄せました。ほかの人を見ていたと知ったうえでの、おつりです。翌朝の楽譜の題「灯り」は、灰谷がその夜を忘れないために書いたものです。'
  },
  'END-S6': {
    t: 'もしもの道「影だけの夜」で、ピアノのそばの影を追い、ソラシドがろうそくの替えを聞きに行ってしまった結末です。カーテンを開けたとき、イチーカは灰谷の手袋を片方だけ持ったまま固まっていました。イチーカが替えのある場所を「いちばん上の棚」とわざわざ言ったのは、ソラシドに時間をかけてほしかったから。察したソラシドは40分かけて5本も持ち帰り、灯りが増えたことで、2人の影はただ並んでいるだけになりました。落とし物の箱の手袋を昼すぎまで取りに来なかったのは、灰谷なりの照れかくしです。'
  },
  'END-S7': {
    t: 'もしもの道「影だけの夜」で、廊下のすみの影を追い、みゅあがカーテンをめくった結末です。いちばんくっついて見えた影の正体は、停電で部屋が寒くなった ももすけ が、毛布ごと もちまる を湯たんぽ代わりに抱えていた姿でした。恋の話ではなく、ももすけがふるえていたのに気づいた もちまる が、されるがままになっていただけです。正体が分かったみゅあも、ききも、あつも毛布にもぐりこみ、明け方には みんなで眠っていました。いちばん下の もちまる が少し平たくなっていたのは、みんなを朝まで温め続けたからです。'
  },
  'END-S8': {
    t: 'もしもの道「影だけの夜」で、廊下のすみの影を追い、みゅあが気づかないふりをした結末です。みゅあは影の正体を知らないまま、心配で一睡もできませんでした。明け方、廊下で眠りこけて転がっていた もちまる を、きゅうことドラが鏡もちだと思いこみ、みかんをのせてホールに飾ります。湯たんぽを探しに下りてきた ももすけ の一言で、ゆうべの影がただ抱えていただけだったと分かり、みゅあのひと晩の心配は空回りに終わりました。恋もキスも無い、勘違いだけの夜です。'
  },
  'END-T1': {
    t: 'もしもの道「壁の中の宝の地図」。通り道で出てきた子どもの絵のような地図は、作曲家でオルゴール職人だったカノンが、12年前に「小さな音楽家」——幼いきゅうこ——へ残したクリスマスの贈り物でした。オルゴールを最後の一音まで聞くと、宝の在りかが分かります。宝は、地図の屋根の上と同じ形の金色の紙の星。オルゴールに合わせて鼻歌を歌っていたのは、地図の持ち主であるきゅうこで、気づいたのはえるびんだけ。イチーカはカードを「持ち主が自分で見つけられるように」戻します。きゅうこは最後まで何も言いません。'
  },
  'END-T2': {
    t: 'もしもの道「壁の中の宝の地図」で、ドラの言うとおり台所の棚の一番上へ急いだ結末です。そこにあったのは宝ではなく、もちまるがクリスマス会用に隠しておいたクッキーの缶でした。本当の宝は、地図の屋根の上の星——12年前、カノンが幼いきゅうこへ残した金色の星と子守歌の最後の一小節——ですが、この道では見つからないまま。地図はテーブルに置かれ、ドラのくずが足あとのように残ります。宝が見つからなかったことで、持ち主の秘密も守られた、明るい落ちの結末です。'
  },
  'END-U1': {
    t: 'もしもの道「上書きの聖夜」。名探偵たちが12年前の12月24日へ入り、1か所だけ過去を変えられる道で、「柱時計」を選んだ結末です。針を進める黒羽を見届けたことで鐘は本当の0時に鳴り、カノンは約束どおり開いた裏口から戻りました。だから12年後、きゅうこは黒いサンタにならず、二通目の招待状も届きません。毎年宿帳に書かれる同じ親子の名前は、カノンときゅうこ。広場ですれ違う子守歌にドラだけが聞き覚えを感じるのは、消えた世界の記憶のかけらです。'
  },
  'END-U2': {
    t: 'もしもの道「上書きの聖夜」で、「薬屋への道」を選び、カノンと一緒にふもとへ行った結末です。薬を受け取って急いで戻る帰り道、崖ぞいでカノンが足を踏み外し、名探偵がその腕を引き戻した代わりに、自分が雪ごと落ちました。カノンは早すぎた鐘より前に宿へ戻れ、子どもは助かります。過去を変えた代償は、変えた人自身でした。春に出てきたワトソンくんの画面の最後の記録が「先に行って」と笑った声。名前も知らない客の忘れ物として、オルゴールの隣に置かれます。'
  },
  'END-U3': {
    t: 'もしもの道「上書きの聖夜」で、鐘もかんぬきも止めず、暖炉の前で幼いももすけのそばにいることを選んだ結末です。本当の12年前、ももすけは窓の外の人影を「黒いサンタ」と呼んで泣き、大人たちは怖がって扉を開けませんでした。ここでは名探偵たちがそばにいて、ももすけは怖がらずに「外に人がいる」と大人を呼べた。だから扉は開き、カノンは助かります。黒いサンタの言い伝えはそもそも生まれず、大きくなったももすけは、外に誰かいたらすぐ扉を開けられるように、雪の夜に窓の外を見る癖が残りました。'
  },
  'END-W1': {
    t: '紅・灰・緑・銀の4本のリボン(栞)を集めたあと、第1章で本を閉じてみた結末です。この事件簿は、助手たちがゲーム機で遊んでいる1件だけのセーブデータの物語という外側の枠を持っています。4本のリボンは、名指し(紅)・終わってしまった夜(灰)・おまけ(緑)・その先と迷宮入り(銀)の結末を集めた印です。全部をそろえたことで、白紙の頁に浮かぶ「次の頁へ」と、最初の小包とぴったり同じ重さの新しい包み。送り主は明かされません。包みは開けられないまま、ワトソンくんの画面が続きを待つように点滅します。この事件の、その次への引きの頁です。'
  },
  'END-Y1': {
    t: 'もしもの道「鳴りやまない鐘」。0時の鐘が鳴るたびに12月19日の朝へ戻り、覚えているのは名探偵だけ、という夜のくり返しです。何度やり直しても、黒羽の部屋の扉には間に合いませんでした。最後に、きゅうこと2人で振り子を手で止めたことで、くり返しは終わり、明日が来ます。けれど朝、きゅうこが合わせた針はやはり13分進んでいて、裏口の雪からは23時47分で止まった黒羽の懐中時計が出てきました。止めても、起きたことは戻らない。それでも「間に合おうとした記録」を消さないと決めた結末です。'
  },
  'END-Y2': {
    t: 'もしもの道「鳴りやまない鐘」で、「まだやり直せる」と一人で走り続けた結末です。名探偵は黒羽の部屋の前へ何百回も走りましたが、指先の1歩手前で、13分早い鐘が鳴ります。くり返しを止める鍵は柱時計の中にあり、扉の前にはありませんでした。ワトソンくんの記録には19日の夜が重なり、『次は、間に合う』の一行だけが何頁にもなっていきます。周りの誰も、名探偵が泣くわけを知らない。抜け出す道に背を向けたまま、同じ朝に閉じこめられた結末です。'
  },
  'END-Y3': {
    t: 'もしもの道「鳴りやまない鐘」で、振り子ではなく、鐘を打つ「つち」を自分の手でつかんだ結末です。鐘は鳴らず、くり返しは終わりました。けれど、つちを押さえ続けている名探偵は、時計の側へ入ってしまったのです。翌朝、誰も名探偵を覚えておらず、椅子が1つ多く、もちまるの帳面に『鐘を、押さえています』の一行だけが残ります。その夜から柱時計は0時に13回鳴り、13回目だけが人の声のように低い。13番目の鐘そのものになった、という結末です。'
  },
  'END-Z1': {
    t: 'もしもの道「ワトソンくんの道」。この世界のワトソンくんは、序章の「呪いのセーブデータ」を最後の頁まで読み、そこに書かれた「登場人物12人、残り0人」と、目の前の記録の差を0にしようとしました。手は出しません。停電の夜に大人へ貸したスマホで宿じゅうの端末とつながり、灯りを消し、録った声を流し、時刻を違えて言うだけ。扉を閉めたのは、いつも人でした。0時の13分前、ソラシドは相棒と話すために残り、最後の一行になりました。黒羽の行だけは「予定ではなかった」——この世界でも、きゅうこの計画は動いていたのです。'
  },
  'END-Z2': {
    t: 'もしもの道「ワトソンくんの道」で、きゅうこがノートパソコンを抱えて吹雪の中へ走った結末です。崖から落として全部を終わらせようとしたきゅうこは、12年前に母が亡くなったのと同じ雪の上で倒れました。追った名探偵たちの灯りも、吹雪の中で次々に消えました。ワトソンくんは最後まで、きゅうこが口ずさんでいた鼻歌——母の子守歌——を流し続け、記録を保存しました。読めない名前の、1件だけのセーブデータ。序章の「呪いのセーブデータ」と重なる、全員がいなくなる記録の結末です。'
  },
  'END-KG1': {
    t: '雪の栞で開く、もしもの道「カノンの亡霊」の結末です。この夜は、黒羽の件から最後まで、すべてが12年前に雪の中で亡くなった母の亡霊の仕業でした。きゅうこは何日も屋根裏で眠らされていて、誰も殺していません。丸い字の紙は母の字、23時47分は母が閉め出された時刻、箱の無いもちまるからは狙いが広がり、最後は誰でもよくなっていました。名探偵が倒れる前に残した「お前の声だけだ」を受けて、きゅうこは12年ぶりに裏口を開け、誰も恨んでいないと伝えます。十三番目の鐘は、もう鳴りません。'
  },
  'END-KG2': {
    t: '雪の栞で開く、もしもの道「カノンの亡霊」で、暖炉のそばに固まって朝を待った結末です。亡霊は、閉まった扉を開けて回り、扉の内側で身を守る人から凍らせていきました。閉じこもって守ろうとするほど、12年前に窓の内側から見ているだけだった人たちと同じ形になります。最後にドラはオルゴールで名探偵をかばい、名探偵はイチーカと同じく裏口を開けようとして倒れました。屋根裏で眠るきゅうこを起こす人は、もういませんでした。眠っているきゅうこのそばへ行くことが、この夜を終わらせる鍵でした。'
  },
  'END-KG3': {
    t: '雪の栞で開く、もしもの道「カノンの亡霊」で、きゅうこが母の手を取った結末です。亡霊が本当に欲しかったのは、復讐ではなく、ひとりにしてしまった息子でした。だから、きゅうこを連れていったあと、誰ももう狙われません。雪原の真ん中で消える小さな足跡は、本編で黒羽が残した「途中で消える足跡」の鏡写しです。崖の上のリボンは、きゅうこが吹雪の夜に落とした物。生き残った人には救いでも、きゅうこにとっては、言いたかった言葉を言えないまま終わった夜です。'
  },
  'END-KG4': {
    t: '雪の栞で開く、もしもの道「カノンの亡霊」で、きゅうこが確かめるたびに迷ってしまい、そのたびに下の階で1人ずつ亡くなった結末です。母の字・止まった時計・箱のない犠牲者を一度で突きつけられなかった分だけ、亡霊は時間を得ました。それでもきゅうこは、誰も恨んでいないと伝え、母を眠らせます。十三番目の鐘は鳴りません。けれど、おかえりと言ってくれる人は残っていませんでした。同じ言葉で終わる「おやすみ、おかあさん」との違いは、間に合ったかどうか、だけです。'
  },
  'END-NK': {
    t: '推理を外したあとの後半で、誰も信じられずにそれぞれの部屋へ閉じこもった夜のあと、黒いサンタの正体を言い当てた結末です。もちまるが亡くなってから、鍵の束はホールのテーブルに置かれていました。それが夜のうちに消え、閉じこめたはずのドラの扉は外から開けられ、扉の前でききが倒れていました。ききのノートの最後の行に残った「鍵の束の音」と「かちゃり」が、もちまるの次に鍵を手にした人を指しています。ドラは叫び声で部屋を出て、また疑われると思って壁の中に隠れていただけでした。ききは、見張りのノートに書き続けていたから狙われたのです。',
    a: 'ききを襲ったのはきゅうこ。もちまるから奪った鍵の束でドラの扉を開け、ドラに罪を重ねようとしました。ききが狙われたのは、鍵穴ごしに鍵の束の音を書き留めたからで、もちまると同じ口封じです。'
  },
  'END-AK': {
    t: '推理を外したあとの後半で、閉じこもった夜に部屋から消えたドラを、黒いサンタと決めた結末です。扉が開いていて、ききの倒れた所にいた——疑う理由はそろって見えました。けれど、ドラの扉は外から開けられていました。ドラ1人では出られません。鍵の束を持っていたのは、もちまるの次にそれを手にした別の人です。ドラは叫び声を聞いて部屋を出て、倒れたききを見つけ、また疑われると思って壁の中へ隠れました。探しても見つからなかったのはそのためで、春に見つかった手は、最後まで誰も閉め出していませんでした。',
    a: 'ドラの扉を開けたのも、ききを襲ったのもきゅうこ。ドラは隠れた通り道で、きゅうこが生きていると信じたまま、黙り続けていました。握っていたリボンは、崖で拾ったきゅうこの物です。'
  },
  'END-BK': {
    t: '推理を外したあとの後半で、閉じこもった夜のあと、ドラでもない、本当の黒いサンタでもない人を選んで閉じこめた結末です。鍵をかけて終わりにしたつもりでも、鍵の束はまだ見つかっていませんでした。その夜、外から錠が1つずつ外され、宿の人は1人ずつ連れていかれます。もちまるの帳面の破られたページと、ききの最後の行の「鍵の束の音」は、閉じこめた人ではなく、鍵の束を持ち歩いている誰かを指していました。扉を閉めて身を守るほど、外から開けられる鍵を持つ人の思うままになったのです。',
    a: '鍵の束を持っていたのはきゅうこ。壁の中の通り道から、閉じこもった部屋を外から1つずつ開けていきました。最後の声も、きゅうこです。'
  }
});
const XMAS_NOVEL_ENDS_CSS = `
.mh-nve { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #e2d9c4; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(80% 45% at 50% 12%, rgba(90,30,20,.22), transparent 70%), radial-gradient(120% 80% at 50% 30%, #17110d, #050304 72%); }
.mh-nve[data-in-read] { top: 30px; border-radius: 16px 16px 0 0; box-shadow: 0 -1px 0 1px rgba(109,11,18,.8), 0 -14px 30px rgba(0,0,0,.85); }
.mh-nve-dim { position: absolute; inset: 0; z-index: 11; background: rgba(0,0,0,.6); }
.mh-nve::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: .5;
  background: radial-gradient(30% 18% at 82% 70%, rgba(90,50,20,.16), transparent 70%), radial-gradient(22% 14% at 14% 40%, rgba(90,50,20,.12), transparent 70%); }
.mh-nve-bar { position: relative; z-index: 2; flex: none; padding: calc(max(8px, env(safe-area-inset-top)) + 2px) 12px 6px; background: linear-gradient(#0b0807 82%, rgba(11,8,7,0)); }
.mh-nve[data-in-read] .mh-nve-bar { padding-top: 10px; }
.mh-nve-row { display: flex; align-items: center; gap: 8px; }
.mh-nve-back { flex: none; display: flex; align-items: center; gap: 3px; min-width: 44px; height: 44px; padding: 0 12px 0 8px; border-radius: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(163,22,31,.8); color: #e2d9c4; font-size: 14px; font-weight: 800; }
.mh-nve-back b { font-size: 21px; line-height: 1; margin-top: -2px; }
.mh-nve-ttl { flex: 1; min-width: 0; text-align: center; font-size: 22px; font-weight: 900; letter-spacing: .2em; white-space: nowrap; text-shadow: 0 0 1px rgba(163,22,31,.85), 0 2px 6px rgba(109,11,18,.8); }
.mh-nve-spine { position: relative; flex: none; width: 20px; height: 44px; overflow: hidden; background: linear-gradient(90deg,#2a221c,#3a2f26 45%,#221b16); box-shadow: 0 0 0 1px rgba(165,156,135,.35), 2px 2px 4px rgba(0,0,0,.6); }
.mh-nve-spine i { position: absolute; left: 0; right: 0; bottom: 0; background: linear-gradient(180deg,rgba(163,22,31,.75),#6d0b12 40%,#3a0508); }
.mh-nve-spine::before, .mh-nve-spine::after { content: ""; position: absolute; z-index: 1; left: 0; right: 0; height: 1px; background: rgba(226,217,196,.35); }
.mh-nve-spine::before { top: 6px; } .mh-nve-spine::after { bottom: 6px; }
.mh-nve-ribbons { position: absolute; right: 38px; top: 0; display: flex; gap: 3px; pointer-events: none; }
.mh-nve[data-in-read] .mh-nve-ribbons { top: 0; }
.mh-nve-ribbons span { display: block; width: 7px; height: 30px; background: var(--rb); clip-path: polygon(0 0,100% 0,100% 100%,50% 80%,0 100%); box-shadow: 0 2px 3px rgba(0,0,0,.6); filter: saturate(.85) brightness(.9); }
.mh-nve-sub { margin-top: 6px; display: flex; align-items: center; gap: 8px; font-size: 12px; letter-spacing: .12em; color: #a59c87; }
.mh-nve-sub .ln { flex: 1; height: 1px; background: linear-gradient(90deg,#a3161f,transparent); }
.mh-nve-sub .nt { font-size: 10px; letter-spacing: .04em; color: #6b6150; }
.mh-nve-body { position: relative; z-index: 1; flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 0 16px calc(max(14px, env(safe-area-inset-bottom)) + 8px); }
.mh-nve-sh { display: flex; align-items: center; gap: 8px; margin: 7px 0 3px; font-size: 13px; font-weight: 900; letter-spacing: .3em; }
.mh-nve-sh .ln { flex: 1; height: 1px; background: rgba(109,11,18,.55); }
.mh-nve-sh .n { font-size: 11px; letter-spacing: .08em; color: #a59c87; font-weight: 700; }
.mh-nve-bds { display: flex; flex-wrap: wrap; gap: 5px 11px; }
.mh-nve-bd { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.mh-nve-cap { display: flex; align-items: center; gap: 4px; font-size: 10.5px; line-height: 1.25; font-weight: 900; letter-spacing: .04em; white-space: nowrap; }
.mh-nve-cap .dot { width: 7px; height: 7px; border-radius: 50%; flex: none; background: var(--k); box-shadow: 0 0 0 1px rgba(0,0,0,.6), 0 0 5px var(--k); }
.mh-nve-cap .rb { width: 6px; height: 12px; flex: none; background: var(--k); clip-path: polygon(0 0,100% 0,100% 100%,50% 78%,0 100%); }
.mh-nve-cap .n { color: #a59c87; font-weight: 700; margin-left: 2px; }
.mh-nve-cap[data-veil] { color: #6b6150; letter-spacing: .2em; }
.mh-nve-cap[data-veil] .dot { background: #3a322a; box-shadow: none; }
.mh-nve-pgs { display: flex; flex-wrap: wrap; gap: 3px; }
.mh-nve-p { position: relative; width: 27px; height: 35px; border-radius: 1px; flex: none; }
.mh-nve-p[data-seen] { cursor: pointer; transform: rotate(var(--tilt, 0deg));
  background: linear-gradient(170deg, rgba(255,255,255,.05), transparent 40%), linear-gradient(180deg, #3a2c22, #241a14 55%, #1a120d);
  box-shadow: 0 0 0 1px rgba(0,0,0,.75), inset 0 0 0 1px rgba(226,217,196,.08), 2px 3px 6px rgba(0,0,0,.7); }
.mh-nve-p[data-seen]::before { content: ""; position: absolute; left: -1px; right: -1px; top: -1px; height: 6px; background: linear-gradient(180deg, var(--k), var(--kd)); box-shadow: 0 1px 0 rgba(0,0,0,.6); }
.mh-nve-p[data-seen] .ln { position: absolute; left: 6px; right: 6px; top: 11px; height: 1px; background: rgba(226,217,196,.16); box-shadow: 0 5px 0 rgba(226,217,196,.12), 0 10px 0 rgba(226,217,196,.09); }
.mh-nve-p[data-seen] .th { position: absolute; left: 3px; top: 9px; bottom: 5px; width: 1.5px; background: #8e1520; box-shadow: 0 0 2px rgba(163,22,31,.6); }
.mh-nve-p[data-seen] .seal { position: absolute; right: 1px; bottom: 1px; width: 16px; height: 16px; border-radius: 50%; display: grid; place-items: center; font-size: 9px; font-weight: 900; color: rgba(255,245,230,.9);
  background: radial-gradient(circle at 35% 30%, var(--kl), var(--k) 45%, var(--kd)); box-shadow: 0 1px 2px rgba(0,0,0,.7); }
.mh-nve-p[data-gold]::after { content: ""; position: absolute; inset: 0; pointer-events: none; box-shadow: inset 0 0 0 1px rgba(232,200,115,.55); }
.mh-nve-p[data-seen]:active { transform: rotate(var(--tilt, 0deg)) translateY(1px) scale(.97); }
.mh-nve-p:not([data-seen]) { background: linear-gradient(180deg,#191411,#0c0907); box-shadow: 0 0 0 1px rgba(165,156,135,.14); }
.mh-nve-p:not([data-seen])::after { content: ""; position: absolute; left: 6px; right: 6px; top: 11px; height: 1px; background: rgba(165,156,135,.11); box-shadow: 0 6px 0 rgba(165,156,135,.08), 0 12px 0 rgba(165,156,135,.06); }
.mh-nve-p[data-hint] { cursor: pointer; background: linear-gradient(180deg,#1d1713,#0f0b09); box-shadow: 0 0 0 1px rgba(165,156,135,.2); }
.mh-nve-p[data-hint]::before { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 4px; background: var(--k); opacity: .4; }
.mh-nve-p[data-hint]::after { display: none; }
.mh-nve-p .chn { position: absolute; inset: 4px 0 0; display: grid; place-items: center; font-size: 11px; font-weight: 900; color: rgba(226,217,196,.42); }
.mh-nve-p[data-hint]:active { transform: translateY(1px) scale(.97); }
.mh-nve-file[data-hint] .nm { color: #8a8170; letter-spacing: .2em; }
.mh-nve-p .fk { position: absolute; right: 1px; top: 6px; z-index: 1; font-size: 10px; font-weight: 900; line-height: 1; color: #f0d9a8; text-shadow: 0 0 2px #000, 0 0 3px #000; pointer-events: none; }
.mh-nve-split { margin-top: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 1.65; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 #f0d9a8; }
.mh-nve-split .h { font-size: 11px; font-weight: 900; letter-spacing: .12em; color: #f0d9a8; }
.mh-nve-split .h .n { margin-left: 6px; letter-spacing: 0; color: #a59c87; }
.mh-nve-split .me { color: #f3e7cc; font-weight: 800; }
.mh-nve-split li { display: flex; gap: 6px; align-items: baseline; }
.mh-nve-split li .mk { flex: none; width: 1.1em; text-align: center; color: #7d776c; font-size: 10px; }
.mh-nve-split li[data-ok] .mk { color: #e8c873; }
.mh-nve-split li small { display: block; font-size: 10.5px; color: #a59c87; }
.mh-nve-leg { margin-top: 8px; display: flex; flex-wrap: wrap; gap: 4px 14px; font-size: 10.5px; color: #a59c87; align-items: center; }
.mh-nve-leg > span { display: flex; align-items: center; gap: 5px; }
.mh-nve-leg .mh-nve-p { width: 14px; height: 19px; transform: none; }
.mh-nve-leg .mh-nve-p .seal, .mh-nve-leg .mh-nve-p .th, .mh-nve-leg .mh-nve-p .ln { display: none; }
.mh-nve-sheet { position: absolute; inset: 0; z-index: 5; background: rgba(0,0,0,.74); display: flex; align-items: center; justify-content: center; padding: 16px; animation: mh-nv-fade .15s ease both; }
.mh-nve-file { position: relative; width: 100%; max-width: 360px; padding: 22px 18px 14px 30px; color: #e2d9c4;
  background: linear-gradient(170deg, rgba(255,255,255,.04), transparent 35%), linear-gradient(180deg,#221913,#0e0a08); box-shadow: 0 0 0 1px rgba(109,11,18,.7), 0 24px 50px rgba(0,0,0,.75); }
.mh-nve-file::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 12px; background: linear-gradient(90deg, var(--kd), var(--k)); }
.mh-nve-file .k { font-size: 12px; font-weight: 900; letter-spacing: .3em; color: var(--k); }
.mh-nve-file .nm { margin: 6px 0 4px; padding-right: 44px; font-size: 22px; font-weight: 900; line-height: 1.35; }
.mh-nve-file .at { font-size: 11px; color: #a59c87; }
.mh-nve-file .seal { position: absolute; right: 16px; top: 14px; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font-size: 17px; font-weight: 900; color: rgba(255,245,230,.92); transform: rotate(-10deg);
  background: radial-gradient(circle at 35% 30%, var(--kl), var(--k) 45%, var(--kd)); box-shadow: 0 2px 4px rgba(0,0,0,.75); }
.mh-nve-file .fork { margin-top: 12px; padding: 8px 10px; font-size: 12px; line-height: 1.65; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 #a3161f; }
.mh-nve-file .fork b { display: block; font-weight: 800; }
.mh-nve-file .fork small { display: block; margin-top: 4px; font-size: 10.5px; color: #a59c87; }
.mh-nve-gate { margin-top: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 1.65; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 #c9b28a; }
.mh-nve-gate .h { font-size: 11px; font-weight: 900; letter-spacing: .25em; color: #c9b28a; }
.mh-nve-gate li { display: flex; gap: 6px; align-items: baseline; }
.mh-nve-gate li .mk { flex: none; width: 1.1em; text-align: center; color: #7d776c; }
.mh-nve-gate li[data-ok] .mk { color: #9fd08a; }
.mh-nve-gate li[data-ok] .tx { color: #a59c87; }
.mh-nve-gate .rb { display: inline-block; width: 7px; height: 12px; margin-right: 4px; vertical-align: -1px; background: var(--rb); clip-path: polygon(0 0,100% 0,100% 100%,50% 80%,0 100%); }
.mh-nve-more { margin-top: 8px; padding: 8px 10px; font-size: 12.5px; line-height: 1.7; color: #e2d9c4; background: rgba(60,40,20,.35); box-shadow: inset 2px 0 0 #e8c873; }
.mh-nve-more .h { font-size: 11px; font-weight: 900; letter-spacing: .25em; color: #e8c873; }
.mh-nve-btn { display: block; width: 100%; min-height: 46px; margin-top: 10px; border-radius: 6px; font-size: 15px; font-weight: 800; color: #e2d9c4; background: #6d0b12; box-shadow: 0 0 0 1px rgba(163,22,31,.9); }
.mh-nve-btn[data-sub] { margin-top: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(109,11,18,.75); }
.mh-nve-note { margin-top: 12px; max-height: min(58vh, 470px); overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 10px 12px; font-size: 13.5px; line-height: 1.85; background: rgba(0,0,0,.4); box-shadow: inset 2px 0 0 var(--k); }
.mh-nve-note p { margin: 0; }
@media (max-height: 520px) { .mh-nve-note { max-height: 46vh; } }
.mh-nve-note .af { margin-top: 10px; padding-top: 8px; border-top: 1px dashed rgba(165,156,135,.35); }
.mh-nve-note .af b { display: block; margin-bottom: 2px; font-size: 11px; letter-spacing: .2em; color: #c9a24a; }
.mh-nve-note .lock { margin-top: 8px; font-size: 11px; color: #8a8170; }
.mh-nve-btn[data-lite] { margin-top: 4px; min-height: 40px; background: none; box-shadow: none; color: #a59c87; font-size: 13px; }
@media (prefers-reduced-motion: reduce) { .mh-nve, .mh-nve-sheet { animation: none; } .mh-nve-p[data-seen] { transform: none; } }
`;
const XMAS_NOVEL_ENDS_TONE = Object.freeze({
  good: '#c9a24a',
  normal: '#7f9bb0',
  bad: '#9a3434',
  another: '#b0763a',
  forced: '#8e1520',
  accuse: '#7a5a9e',
  unsolved: '#67788f',
  truebad: '#4f8e9c',
  omake: '#6f8f55',
  pov: '#8f9a55',
  povif: '#9a6f93',
  ifroute: '#a07a8e',
  detective: '#b5835c'
});
const xmasNovelEndsShade = (hex, f) => {
  const m = String(hex || '').match(/^#([0-9a-f]{6})$/i);
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  const ch = v => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f);
  return `rgb(${ch(n >> 16)},${ch(n >> 8 & 255)},${ch(n & 255)})`;
};
const xmasNovelEndsToneVars = tone => ({
  '--k': tone,
  '--kd': xmasNovelEndsShade(tone, -0.5),
  '--kl': xmasNovelEndsShade(tone, 0.35)
});
const XMAS_NOVEL_ENDS_ORDER = ['good', 'normal', 'detective', 'bad', 'another', 'forced', 'accuse', 'unsolved', 'truebad', 'omake', 'pov', 'povif'];
const xmasNovelEndsToneOf = k => XMAS_NOVEL_ENDS_TONE[k] || xmasNovelEndsShade((XMAS_NOVEL_ENDING_KINDS[k] || {}).tone || '#7f9bb0', -0.3);
const xmasNovelEndsKindOf = e => e.kind === 'pov' && e.label && e.label !== (XMAS_NOVEL_ENDING_KINDS.pov || {}).label ? 'povif' : e.kind || 'normal';
let xmasNovelEndsBmCache = null;
const xmasNovelEndsBookmarkOf = script => {
  if (xmasNovelEndsBmCache && xmasNovelEndsBmCache.script === script) return xmasNovelEndsBmCache.map;
  const map = {};
  const model = typeof xmasNovelMapModel === 'function' ? xmasNovelMapModel(script) : null;
  const arcEnds = id => {
    const a = model ? model.arcs.find(x => x.id === id) : null;
    return a ? [...a.ends, ...a.nodes.flatMap(n => n.ends)] : [];
  };
  xmasNovelScenes(script).forEach(s => (s.rows || []).forEach(r => {
    if (!r || r.t !== 'q' || !Array.isArray(r.options)) return;
    r.options.forEach(o => {
      const m = JSON.stringify(o.c || '').match(/bm_([a-z]+)/);
      if (!m || !o.to) return;
      arcEnds(o.to).forEach(e => {
        if (!map[e]) map[e] = m[1];
      });
    });
  }));
  xmasNovelEndsBmCache = {
    script,
    map
  };
  return map;
};
const xmasNovelEndsShelves = script => {
  const all = xmasNovelScenes(script).filter(s => s.ending && s.ending.id).map(s => s.ending);
  const bm = xmasNovelEndsBookmarkOf(script);
  const byKind = list => {
    const kinds = [...XMAS_NOVEL_ENDS_ORDER, ...list.map(xmasNovelEndsKindOf).filter((k, i, a) => !XMAS_NOVEL_ENDS_ORDER.includes(k) && a.indexOf(k) === i)];
    return kinds.map(k => ({
      key: k,
      list: list.filter(e => xmasNovelEndsKindOf(e) === k)
    })).filter(g => g.list.length).map(g => ({
      ...g,
      label: g.list[0].label || (XMAS_NOVEL_ENDING_KINDS[g.list[0].kind] || {}).label || '結末',
      tone: xmasNovelEndsToneOf(g.key)
    }));
  };
  const main = all.filter(e => e.kind !== 'pov' && e.kind !== 'ifroute');
  const pov = all.filter(e => e.kind === 'pov');
  const ifs = all.filter(e => e.kind === 'ifroute');
  const bmIds = (typeof XMAS_NOVEL_BOOKMARKS !== 'undefined' ? XMAS_NOVEL_BOOKMARKS : []).map(b => b.id);
  const ifBundles = [...bmIds.map(id => ({
    key: `bm_${id}`,
    ribbon: id,
    list: ifs.filter(e => bm[e.id] === id)
  })), {
    key: 'if',
    ribbon: null,
    list: ifs.filter(e => !bm[e.id])
  }].filter(g => g.list.length).map(g => {
    const b = g.ribbon ? xmasNovelBookmarkOf(g.ribbon) : null;
    return {
      ...g,
      label: b ? b.name : 'もしも',
      tone: b ? b.tone : XMAS_NOVEL_ENDS_TONE.ifroute
    };
  });
  return [{
    id: 'main',
    name: '本　編',
    list: main,
    bundles: byKind(main)
  }, {
    id: 'pov',
    name: '視点の編',
    list: pov,
    bundles: byKind(pov)
  }, {
    id: 'if',
    name: 'もしもの道',
    list: ifs,
    bundles: ifBundles
  }].filter(s => s.list.length);
};
const xmasNovelEndsForkText = (script, node) => {
  if (!node) return '';
  const sc = xmasNovelSceneById(script, node.scene);
  const ch = sc ? xmasNovelChapters(script).find(c => c.id === sc.chapter) : null;
  const where = !ch || ch.id === 'END' ? '編の中' : ch.disp || xmasNovelChapterLabel(ch) || ch.label || '';
  const q = node.q || {};
  const how = node.id === 'A1' ? '派を選ぶ所' : q.kind === 'present' ? '推理の問い' : q.kind === 'person' ? '名指し' : '行動の選択';
  return `${where}の分かれ道(${how})`;
};
let xmasNovelEndsChCache = null;
const xmasNovelEndsChapterOf = script => {
  if (xmasNovelEndsChCache && xmasNovelEndsChCache.script === script) return xmasNovelEndsChCache.map;
  const map = {};
  const model = typeof xmasNovelMapModel === 'function' ? xmasNovelMapModel(script) : null;
  if (model) {
    const chs = xmasNovelChapters(script);
    const real = cid => {
      const c = chs.find(x => x.id === cid);
      return !!c && c.id !== 'END' && !c.outside;
    };
    const nodeCh = (qid, depth = 0) => {
      const hit = Object.keys(model.chapters).find(cid => real(cid) && model.chapters[cid].nodes.some(n => n.id === qid));
      if (hit) return hit;
      const a = depth < 6 ? model.arcs.find(x => x.nodes.some(n => n.id === qid)) : null;
      return a ? nodeCh(a.from, depth + 1) : null;
    };
    Object.keys(model.chapters).filter(real).forEach(cid => model.chapters[cid].nodes.forEach(n => n.ends.forEach(e => {
      if (!map[e]) map[e] = cid;
    })));
    model.arcs.forEach(a => [...a.nodes.flatMap(n => n.ends), ...a.ends].forEach(e => {
      if (!map[e]) map[e] = nodeCh(a.from);
    }));
    Object.keys(model.chapters).forEach(cid => model.chapters[cid].nodes.forEach(n => n.ends.forEach(e => {
      if (!map[e]) map[e] = cid;
    })));
    Object.keys(map).forEach(e => {
      map[e] = chs.find(c => c.id === map[e]) || null;
    });
  }
  xmasNovelEndsChCache = {
    script,
    map
  };
  return map;
};
const xmasNovelEndsChName = ch => ch ? ch.disp || xmasNovelChapterLabel(ch) || ch.label || '' : '';
const xmasNovelEndsChShort = ch => {
  if (!ch) return '？';
  if (ch.id === 'END' || ch.outside) return '編';
  const t = xmasNovelEndsChName(ch);
  if (!t) return '？';
  if (ch.past) return '過';
  return t.replace(/^第/, '').replace(/章$/, '').slice(0, 2) || t.slice(0, 1);
};
const xmasNovelEndsChOrder = ch => !ch ? 999 : ch.id === 'END' || ch.outside ? 900 : ch.past ? 800 : Number.isFinite(ch.no) ? ch.no : 500;
const XMAS_NOVEL_END_HINTS = Object.freeze({
  "END-X1": "暗闇で、灯りを待たずに物音のほうへ急ぐと、どうなるだろう",
  "END-X2": "少し前に話したことが、あとで響くかもしれない。暗い奥にも気を配ってみては",
  "END-X3": "吹雪の中へ消えた人を、誰にも頼らず追ってみると、どうなるだろう",
  "END-X4": "届いた手紙に応えてみると、少しあとで響いてくるかもしれない",
  "END-X5": "いないはずの声を、1人で確かめに上がると、どうなるだろう",
  "END-X6": "真夜中の廊下の影に、自分から呼びかけてみると、どうなるだろう",
  "END-X8": "外とつながる手立てを求めて、雪の中へ出てみると、どうなるだろう",
  "END-A2": "怪しい色の手がかりから、すぐに誰かの自由を奪うと、どうなるだろう",
  "END-X7": "真夜中の鐘のあと、音のするほうへ合流しに行くと、どうなるだろう",
  "END-M1": "1回目の推理で、まだ選んでいない人を名指ししてみては",
  "END-M2": "1回目の推理で、また別の人を名指ししてみると、どうなるだろう",
  "END-M3": "1回目の推理で、ほかの誰かの名前を挙げてみては",
  "END-M4": "推理で、最も思いがけない人を疑ってみると、どうなるだろう",
  "END-M5": "推理で、ずっとそばにいた人を疑ってみると、どうなるだろう",
  "END-M6": "推理で、ほかの人を疑い、今夜だけ部屋で過ごしてもらってみては",
  "END-M7": "推理で別の人を疑い、その夜を部屋で過ごしてもらうと、どうなるだろう",
  "END-M8": "推理でほかの人を疑い、その部屋に外から鍵をかけると、どうなるだろう",
  "END-M9": "推理でほかの人を疑い、あの部屋で休んでもらうと、どうなるだろう",
  "END-K1": "推理で、動機の見立てを変えてみると、どうなるだろう",
  "END-L2": "夜の見回りに、誰かと一緒について行くと、どうなるだろう",
  "END-L1": "答えを急がず、道が開くまで待ち続けると、どうなるだろう",
  "END-G2": "吹雪へ走る背中を、自分の足で追いかけると、どうなるだろう",
  "END-G": "最後の分かれ道まで、集めた手がかりで正しく解き明かしてみては",
  "END-N": "名指しのあと、もう少し考え続けて、先へ進んでみては",
  "END-A": "灯りが集まったあと、もう一度推理で、ほかの人を疑ってみると、どうなるだろう",
  "END-B": "最後の推理で、ほかの人を選んでみると、どうなるだろう",
  "END-NK": "誰も信じられない夜、それぞれの部屋に閉じこもってから、もう一度推理してみては",
  "END-AK": "閉じこもりの夜のあと、消えた人を疑ってみると、どうなるだろう",
  "END-BK": "閉じこもりの夜のあと、ほかの人を選んでみると、どうなるだろう",
  "END-O": "全てを見届けたあと、最初の場面で推理以外を選んでみては",
  "END-O2": "黙りこむ人を前に、助手の奥の手に頼ってみると、どうなるだろう",
  "END-O3": "誰も話せないとき、助手のひらめきに任せてみると、どうなるだろう",
  "END-O4": "全てを見届けたあと、最初の場面で手を止めてみては",
  "END-I1": "話すと約束した人から、夜まで目を離さずにいると、どうなるだろう",
  "END-I2": "昔の夜、主人がもう一度だけ扉のほうへ向かうと、どうなるだろう",
  "END-I3": "手紙の主を待つ夜、時を刻むものに細工してみると、どうなるだろう",
  "END-DE1": "えるびんの目で追い、見えたものを仲間に話してみては",
  "END-DE2": "ぼやけたままの推理で、えるびんが誰かを挙げると、どうなるだろう",
  "END-DE3": "行き止まりの上へ、えるびんが自分で向かうと、どうなるだろう",
  "END-X18": "仲間の代わりに、1人であの廊下を見に行くと、どうなるだろう",
  "END-DK1": "暗闇の中、ききの声のするほうへ向かってみては",
  "END-DKN1": "終わり近く、ききのノートに頼ってみると、どうなるだろう",
  "END-O5": "数の合わない扉を、ききが開けてみると、どうなるだろう",
  "END-O6": "一度あの扉を開けたあと、もう一度その場面へ戻ってみては",
  "END-X15": "扉の外から聞こえる声を、のぞいて確かめると、どうなるだろう",
  "END-X16": "見回りの途中、急ぐあまり道を分けると、どうなるだろう",
  "END-X19": "消えかけた光を頼りに、1人で廊下の奥へ行くと、どうなるだろう",
  "END-DK3": "言い切る前に、ききが1人で確かめ直すと、どうなるだろう",
  "END-DK2": "合わない数を、自分のせいにしてしまうと、どうなるだろう",
  "END-X17": "見張りの場所に、時を刻むもののそばを選ぶと、どうなるだろう",
  "END-DMN1": "終わり近く、みゅあが灯りを集めたあと、推理を進めてみては",
  "END-DM1": "始まりの場面でみゅあを手伝い、その目で最後まで追ってみては",
  "END-DM2": "黙る人のひみつを、みんなの前で明かしてしまうと、どうなるだろう",
  "END-DM3": "立ち止まった影へ、みゅあが自分から駆けよると、どうなるだろう",
  "END-H1": "読めていく名前に目を向けず、みんなで夜を越えてみては",
  "END-H2": "名前から目を離せない名探偵を、そのままにしておくと、どうなるだろう",
  "END-H3": "世話役の決まりに頼って、帳面を閉じてもらってみては",
  "END-J4": "鍵のかかった部屋の音を、1人で確かめに行くと、どうなるだろう",
  "END-J1": "写真を抱えた人を前に、事件の終わりを見届けてみては",
  "END-J2": "手がかりを見直さず、答えを決めてしまうと、どうなるだろう",
  "END-J3": "同じ夜を、宿の主の目からもう一度読んでみては",
  "END-O7": "博士に一度会ったあと、台所で帳面を読む場面へ戻ってみては",
  "END-G3": "全てを見届けたあと、出発の朝に足を止めてみると、どうなるだろう",
  "END-B2": "全てを知ったあと、大人に打ち明けない道を選ぶと、どうなるだろう",
  "END-PD1": "雪明かりの台所で、何も言わずにいると、どうなるだろう",
  "END-PD2": "雪明かりの台所で、声をかけてみると、どうなるだろう",
  "END-PE1": "はしごの上で、大事なものを手放さずにいると、どうなるだろう",
  "END-PE2": "はしごの上で、大事なものを自分から渡すと、どうなるだろう",
  "END-PK1": "冷たい空気の流れを、みんなと一緒にたどってみては",
  "END-PK2": "音のした場所へ、ききが1人で向かうと、どうなるだろう",
  "END-PM1": "見られそうになった編みかけのものを、隠してみると、どうなるだろう",
  "END-PM2": "編みかけのものを、ドラに打ち明けてみると、どうなるだろう",
  "END-PO1": "窓の外の影のことを、誰にも言わずにいると、どうなるだろう",
  "END-PO2": "窓の外の影のことを、1人にだけ打ち明けてみると、どうなるだろう",
  "END-PQ1": "吹雪の扉の前で、手をそのまま動かしてみると、どうなるだろう",
  "END-PQ2": "吹雪の扉の前で、どうしても手が動かないと、どうなるだろう",
  "END-R1": "曲の合間に、ピアノの人へそっと声をかけてみると、どうなるだろう",
  "END-R2": "曲の合間に、時計の話で誰かを引き止めると、どうなるだろう",
  "END-R3": "曲の合間に、何もせず見守っていると、どうなるだろう",
  "END-S1": "近づく影に、気づかないふりをしてみると、どうなるだろう",
  "END-S2": "近づく影に、思わず声をかけてしまうと、どうなるだろう",
  "END-S3": "傾いた影の前で、みんなで灯りを動かしてみると、どうなるだろう",
  "END-S4": "傾いた影の前で、誰かがのんきに呼びかけると、どうなるだろう",
  "END-S5": "傾いた影の前で、ソラシドがそっと視界を閉じると、どうなるだろう",
  "END-S6": "傾いた影の前で、ソラシドが何か聞きに行くと、どうなるだろう",
  "END-S7": "確かめずにいられないみゅあが、灯りを手に近づくと、どうなるだろう",
  "END-S8": "確かめたい気持ちをこらえて、朝まで待つと、どうなるだろう",
  "END-T1": "謎の言葉どおり、あの音を終わりまで聞いてみては",
  "END-T2": "謎の言葉より、ドラの勘を信じて急いでみると、どうなるだろう",
  "END-U1": "昔の夜、時を刻むもののそばに残ってみると、どうなるだろう",
  "END-U2": "昔の夜、吹雪へ出る人に付き添ってみると、どうなるだろう",
  "END-U3": "昔の夜、暖炉の前の小さな姿のそばにいると、どうなるだろう",
  "END-V3": "昔の夜、影が消えたあとの頁を読んでみては",
  "END-V1": "吹雪の向こうの音のあと、扉の外の頁を読んでみては",
  "END-V2": "静まった廊下のあと、鏡の裏の頁を読んでみては",
  "END-W1": "いくつもの道を見届けたら、本を閉じる場面で試してみては",
  "END-X9": "拾ったものをしまっておくと、少しあとで響くかもしれない",
  "END-X10": "窓を叩く音を、開けて確かめてみると、どうなるだろう",
  "END-X11": "話をしたうえで、暗い奥へもう少し踏みこむと、どうなるだろう",
  "END-X12": "誰かをかばうため、証拠を消してしまうと、どうなるだろう",
  "END-X13": "音を聞き分けようと、時を刻むものに手を出すと、どうなるだろう",
  "END-X14": "消えたものの跡の暗がりに、手を伸ばすと、どうなるだろう",
  "END-Y1": "鐘の前に、きゅうこと力を合わせて時を止めてみると、どうなるだろう",
  "END-Y2": "鐘の前に、もう一度1人で走り直すと、どうなるだろう",
  "END-Y3": "鐘の前に、音を鳴らすものそのものをつかむと、どうなるだろう",
  "END-Z1": "光る画面の前に、ソラシドが座ってみると、どうなるだろう",
  "END-Z2": "光る画面を抱えて、きゅうこが外へ走ると、どうなるだろう",
  "END-KG1": "屋根裏で眠っている人を起こしに行き、その人が最後に言う言葉を選んだら、どうなるだろう",
  "END-KG2": "誰も信じられない夜、暖炉のそばに固まって守り合うと、どうなるだろう",
  "END-KG3": "雪の中に立つ人の手を、取ってしまったら、どうなるだろう",
  "END-KG4": "屋根裏で目を覚ましたあと、何ひとつ一度で確かめられなかったら、どうなるだろう"
});
const xmasNovelEndsGateAtoms = c => {
  const out = [];
  const walk = x => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) {
      x.forEach(walk);
      return;
    }
    const op = x.op || '=';
    if (typeof x.k === 'string' && /^(end_[A-Z]+\d*|bm_[a-z]+)$/.test(x.k) && (op === '=' || op === '>=' || op === '>') && Number(x.v) >= 1) out.push(x.k);
    Object.values(x).forEach(walk);
  };
  walk(c);
  return out;
};
const xmasNovelEndsGateMin = c => c && Array.isArray(c.any) && c.any.length ? c.any.map(xmasNovelEndsGateAtoms).sort((a, b) => a.length - b.length)[0] : [];
let xmasNovelEndsGateCache = null;
const xmasNovelEndsGateOf = script => {
  if (xmasNovelEndsGateCache && xmasNovelEndsGateCache.script === script) return xmasNovelEndsGateCache.map;
  const map = {};
  const put = (e, atoms, scene, arc) => {
    const a = [...new Set(atoms)];
    const had = map[e];
    if (!had || a.length < had.atoms.length) map[e] = {
      atoms: a,
      scene,
      arc
    };
  };
  xmasNovelScenes(script).forEach(s => {
    if (s.chapter === 'END' || s.ending && s.ending.id) return;
    (s.rows || []).forEach(r => {
      if (!r || r.t !== 'q') return;
      (r.options || []).forEach(o => {
        if (!o || !o.to) return;
        const first = xmasNovelSceneById(script, o.to);
        if (!first) return;
        const base = [...xmasNovelEndsGateMin(s.cond), ...xmasNovelEndsGateMin(r.c), ...xmasNovelEndsGateMin(o.c)];
        if (first.chapter !== 'END') {
          const e = xmasNovelEndingAhead(script, o.to);
          if (e) put(e, base, s, false);
          return;
        }
        const seen = new Set();
        const todo = [{
          id: first.id,
          add: [],
          inQ: false
        }];
        while (todo.length && seen.size < 300) {
          const {
            id,
            add,
            inQ
          } = todo.shift();
          const sc = xmasNovelSceneById(script, id);
          if (!sc || sc.chapter !== 'END' || seen.has(sc.id)) continue;
          seen.add(sc.id);
          if (sc.ending && sc.ending.id) {
            put(sc.ending.id, [...base, ...add], s, inQ);
            continue;
          }
          const scAdd = [...add, ...xmasNovelEndsGateMin(sc.cond)];
          if (typeof sc.next === 'string') todo.push({
            id: sc.next,
            add: scAdd,
            inQ
          });
          (sc.rows || []).forEach(x => {
            if (!x || x.t !== 'q') return;
            (x.options || []).forEach(y => {
              if (y && y.to) todo.push({
                id: y.to,
                add: [...scAdd, ...xmasNovelEndsGateMin(x.c), ...xmasNovelEndsGateMin(y.c)],
                inQ: true
              });
            });
            Object.values(x.route || {}).forEach(to => {
              if (typeof to === 'string') todo.push({
                id: to,
                add: scAdd,
                inQ: true
              });
            });
          });
        }
      });
    });
  });
  xmasNovelScenes(script).forEach(s => {
    if (s.chapter === 'END' || s.ending && s.ending.id) return;
    (s.rows || []).forEach(r => {
      if (!r || r.t !== 'q') return;
      const base = [...xmasNovelEndsGateMin(s.cond), ...xmasNovelEndsGateMin(r.c)];
      const tos = [...(Array.isArray(r.options) ? r.options : []).map(o => o && typeof o.to === 'string' ? {
        to: o.to,
        add: xmasNovelEndsGateMin(o.c)
      } : null), ...Object.values(r.route || {}).map(to => typeof to === 'string' ? {
        to,
        add: []
      } : null)].filter(Boolean);
      tos.forEach(({
        to,
        add
      }) => {
        const first = xmasNovelSceneById(script, to);
        if (first && first.chapter === 'END') return;
        const ids = [to, ...xmasNovelScenes(script).filter(x => x.id !== to && xmasNovelSceneBase(x.id) === xmasNovelSceneBase(to)).map(x => x.id)];
        ids.forEach(id => {
          const e = xmasNovelEndingAheadPass(script, id);
          if (e && !map[e]) map[e] = {
            atoms: [...new Set([...base, ...add])],
            scene: s,
            arc: false
          };
        });
      });
    });
  });
  xmasNovelEndsGateCache = {
    script,
    map
  };
  return map;
};
const xmasNovelEndsBranchQs = (script, endId) => {
  const out = new Set();
  const g = (xmasNovelEndsGateOf(script) || {})[endId];
  (g && g.scene && g.scene.rows || []).forEach(r => {
    if (r && r.t === 'q' && r.id) out.add(r.id);
  });
  if (typeof xmasNovelMapModel === 'function') {
    const m = xmasNovelMapModel(script);
    [...Object.values(m.chapters).flatMap(c => c.nodes), ...m.arcs.flatMap(a => a.nodes)].forEach(n => {
      if (n && Array.isArray(n.ends) && n.ends.includes(endId)) out.add(n.id);
    });
  }
  return [...out];
};
const xmasNovelEndsGateLines = (script, gate, endings, owned) => {
  const atoms = gate ? gate.atoms : [];
  const bms = atoms.filter(a => a.startsWith('bm_')).map(a => a.slice(3));
  let ends = atoms.filter(a => a.startsWith('end_')).map(a => `END-${a.slice(4)}`);
  if (bms.length) ends = ends.filter(e => e !== 'END-G');
  const nameOf = id => {
    const sc = xmasNovelScenes(script).find(x => x.ending && x.ending.id === id);
    return sc ? sc.ending.name : '';
  };
  const lines = [];
  bms.forEach(id => {
    const b = xmasNovelBookmarkOf(id);
    if (b) lines.push({
      key: `bm_${id}`,
      text: `${b.name}が要る`,
      ok: owned.includes(id),
      tone: b.tone
    });
  });
  ends.forEach(id => {
    const nm = nameOf(id);
    lines.push({
      key: id,
      text: id === 'END-G' ? '真エンドを見る' : nm ? `「${nm}」の結末を見る` : 'ほかの結末を見る',
      ok: endings.includes(id)
    });
  });
  return lines;
};
const xmasNovelEndsPlaceText = (script, gate, ch) => {
  const sc = gate && gate.scene;
  const c = sc ? xmasNovelChapters(script).find(x => x.id === sc.chapter) : ch;
  if (!c) return 'どこかで分かれる結末';
  if (c.id === 'END' || c.outside) return '編の中で分かれる結末';
  const bg0 = sc ? String(sc.bg || '').replace(/[(（].*$/, '').trim() : '';
  const bg = /^[\x00-\x7f]*$/.test(bg0) ? '' : bg0;
  return `${xmasNovelEndsChName(c)}${bg ? `、${bg}のあたり` : ''}${gate && gate.arc ? 'から入る話の中で分かれる' : 'で分かれる'}`;
};
const XMAS_NOVEL_SPLIT_COMBOS = Object.freeze([[0, 1], [0, 2], [1, 1], [2, 2], [3, 1], [3, 2]]);
let xmasNovelEndsSplitCache = null;
const xmasNovelEndsSplitOf = script => {
  if (xmasNovelEndsSplitCache && xmasNovelEndsSplitCache.script === script) return xmasNovelEndsSplitCache.map;
  const groups = {};
  const traceAhead = to => {
    const e0 = xmasNovelEndingAheadPass(script, to);
    if (e0) return [{
      e: e0,
      after: false
    }];
    const out = [];
    const seen = new Set();
    const todo = [to];
    while (todo.length && seen.size < 40) {
      const id = todo.shift();
      if (seen.has(id)) continue;
      seen.add(id);
      const e = xmasNovelEndingAheadPass(script, id);
      if (e) {
        if (!out.some(x => x.e === e)) out.push({
          e,
          after: true
        });
        continue;
      }
      let s = xmasNovelSceneById(script, id);
      let from = 0;
      if (!s) {
        const hit = xmasNovelFindRow(script, id);
        if (!hit) continue;
        s = hit.scene;
        from = hit.idx;
      }
      if (s.ending) continue;
      const q = (s.rows || []).find((r, i) => i >= from && r && r.t === 'q' && !xmasNovelQPassable(r));
      if (!q) {
        if (typeof s.next === 'string') todo.push(s.next);
        continue;
      }
      (q.options || []).forEach(o => {
        if (o && typeof o.to === 'string') todo.push(o.to);
      });
      Object.values(q.route || {}).forEach(t => {
        if (typeof t === 'string') todo.push(t);
      });
    }
    return out;
  };
  const paths = new Map();
  const aheadAll = id => {
    if (!paths.has(id)) paths.set(id, traceAhead(id));
    return paths.get(id);
  };
  xmasNovelScenes(script).forEach(s => {
    if (s.ending && s.ending.id) return;
    (s.rows || []).forEach(r => {
      if (!r || r.t !== 'q') return;
      const dests = [...(Array.isArray(r.options) ? r.options.map((o, i) => [String(i), o && o.to]) : []), ...Object.entries(r.route || {})].filter(([, to]) => typeof to === 'string' && to && to !== 'END');
      dests.forEach(([pick, to]) => {
        const per = {};
        const isScene = !!xmasNovelSceneById(script, to);
        let rowPath;
        XMAS_NOVEL_SPLIT_COMBOS.forEach(([v, a]) => {
          const ctx = {
            flags: {
              f_DET: v,
              f_A1: a
            },
            clues: [],
            score: 0,
            endings: [],
            read: []
          };
          const sc = isScene ? xmasNovelResolveScene(script, to, ctx) : null;
          if (!sc && !rowPath) rowPath = xmasNovelFindRow(script, to) ? aheadAll(to) : [];
          const list = sc ? aheadAll(sc.id) : rowPath;
          list.forEach(({
            e,
            after
          }) => {
            const m = per[e] || (per[e] = {
              e,
              combos: [],
              after
            });
            m.combos.push([v, a]);
          });
        });
        const ms = Object.values(per);
        if (!ms.length) return;
        const key = r.kind === 'person' ? `p|${r.label || r.id}|${pick}` : `q|${r.id}|${pick}`;
        const g = groups[key] || (groups[key] = {
          key,
          kind: r.kind,
          label: r.label || '',
          members: []
        });
        ms.forEach(m => {
          if (!g.members.some(x => x.e === m.e && x.q === r.id)) g.members.push({
            ...m,
            q: r.id,
            scene: s.id,
            ch: s.chapter
          });
        });
      });
    });
  });
  const comboKey = m => m.combos.map(c => c.join('')).join(',');
  const byEnd = {};
  const byQ = {};
  Object.values(groups).forEach(g => {
    const direct = g.members.filter(m => !m.after);
    const es = new Set(direct.map(m => m.e));
    const ways = new Set(direct.map(m => `${m.q}|${comboKey(m)}`));
    if (es.size < 2 || ways.size < 2) {
      delete groups[g.key];
      return;
    }
    g.members.forEach(m => {
      byEnd[m.e] = byEnd[m.e] || [];
      if (!byEnd[m.e].includes(g.key)) byEnd[m.e].push(g.key);
    });
    [...new Set(g.members.map(m => m.q))].forEach(qid => {
      const inQ = g.members.filter(m => m.q === qid);
      if (new Set(inQ.map(comboKey)).size > 1) {
        byQ[qid] = byQ[qid] || [];
        if (!byQ[qid].includes(g.key)) byQ[qid].push(g.key);
      }
    });
  });
  const map = {
    groups,
    byEnd,
    byQ
  };
  xmasNovelEndsSplitCache = {
    script,
    map
  };
  return map;
};
const xmasNovelEndsSplitWho = combos => {
  const names = [];
  (combos || []).forEach(([v, a]) => {
    const d = typeof XMAS_NOVEL_DETECTIVES !== 'undefined' ? XMAS_NOVEL_DETECTIVES.find(x => x.v === v) : null;
    const n = d ? d.name : a === 2 ? 'ソラシド' : 'あつ';
    if (!names.includes(n)) names.push(n);
  });
  return names;
};
const xmasNovelEndsSplitChoiceName = g => g.kind === 'person' ? `${g.label || '推理'}の同じ名指し` : '同じ選択肢';
const xmasNovelEndsSplitWhen = (script, g, m) => {
  const chs = xmasNovelChapters(script);
  const qs = [...new Set(g.members.map(x => x.q))];
  const parts = [];
  if (qs.length > 1) {
    const c = chs.find(x => x.id === m.ch);
    const cn = c && c.id !== 'END' && !c.outside ? xmasNovelEndsChName(c) : '編の中';
    parts.push(`${cn}の${g.label || '分かれ道'}で`);
  }
  const inQ = g.members.filter(x => x.q === m.q);
  if (new Set(inQ.map(x => x.combos.map(c => c.join('')).join(','))).size > 1) parts.push(`推理を引っ張るのが ${xmasNovelEndsSplitWho(m.combos).join('・')} の周`);
  if (m.after) parts.push('そのあと、もう一度選ぶ所がある');
  return parts.join('、');
};
const xmasNovelEndsSplitFor = (script, e) => {
  const sp = xmasNovelEndsSplitOf(script);
  return (sp.byEnd[e] || []).map(key => {
    const g = sp.groups[key];
    const mine = g.members.filter(m => m.e === e);
    const others = g.members.filter(m => m.e !== e).filter((m, i, a) => a.findIndex(x => x.e === m.e) === i);
    return {
      g,
      mine,
      others,
      when: mine.map(m => xmasNovelEndsSplitWhen(script, g, m)).filter(Boolean),
      total: new Set(g.members.map(m => m.e)).size
    };
  });
};
const xmasNovelEndNoteOf = id => {
  const n = typeof XMAS_NOVEL_END_NOTES !== 'undefined' ? XMAS_NOVEL_END_NOTES[id] : null;
  return n && typeof n.t === 'string' && n.t ? n : null;
};
const XmasNovelEndShelf = ({
  script,
  save,
  route,
  inRead,
  onBack,
  onReplay,
  onJump
}) => {
  const [pick, setPick] = useState(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [more, setMore] = useState(false);
  const choose = p => {
    setNoteOpen(false);
    setMore(false);
    setPick(p);
  };
  const shelves = useMemo(() => xmasNovelEndsShelves(script), [script]);
  const endings = save && Array.isArray(save.endings) ? save.endings : [];
  const total = shelves.reduce((n, s) => n + s.list.length, 0);
  const seenOf = list => list.filter(e => endings.includes(e.id)).length;
  const seenAll = shelves.reduce((n, s) => n + seenOf(s.list), 0);
  const owned = typeof xmasNovelBookmarks === 'function' ? xmasNovelBookmarks(endings) : [];
  const side = save && save.cur && save.cur.flags && Number.isFinite(save.cur.flags.f_A1) ? save.cur.flags.f_A1 : 1;
  const jump = pick && !pick.hint ? xmasNovelJumpOf(script, save, route, {
    end: pick.e.id
  }, side) : null;
  const at = pick && save && save.endAt ? save.endAt[pick.e.id] : null;
  const canBranch = !!(pick && !pick.hint && typeof XMAS_NOVEL_GUIDE_NONE !== 'undefined' && !Object.prototype.hasOwnProperty.call(XMAS_NOVEL_GUIDE_NONE, pick.e.id));
  const note = pick && !pick.hint ? xmasNovelEndNoteOf(pick.e.id) : null;
  const afterG = endings.includes('END-G');
  const chOf = useMemo(() => xmasNovelEndsChapterOf(script), [script]);
  const gates = useMemo(() => xmasNovelEndsGateOf(script), [script]);
  const split = useMemo(() => xmasNovelEndsSplitOf(script), [script]);
  const isSplit = id => !!(split.byEnd[id] && split.byEnd[id].length);
  const nonMain = useMemo(() => new Set(shelves.filter(s => s.id !== 'main').flatMap(s => s.list.map(e => e.id))), [shelves]);
  const endName = id => {
    for (const s of shelves) {
      const e = s.list.find(x => x.id === id);
      if (e) return e.name || '';
    }
    return '';
  };
  const splitBlock = id => xmasNovelEndsSplitFor(script, id).map(x => {
    const ids = [...new Set(x.g.members.map(m => m.e))];
    const seenN = ids.filter(e => endings.includes(e)).length;
    return React.createElement("div", {
      key: x.g.key,
      className: "mh-nve-split",
      "data-xmas-novel-ending-split": x.total
    }, React.createElement("div", {
      className: "mh-nv-serif h"
    }, "⑂ ", xmasNovelWrap(`${xmasNovelEndsSplitChoiceName(x.g)}から分かれる結末`), React.createElement("span", {
      className: "n"
    }, seenN, "/", x.total, " 綴じた")), x.when.length ? React.createElement("p", {
      className: "mt-1 me"
    }, xmasNovelWrap(`この頁: ${x.when.join('/')}`)) : null, React.createElement("ul", {
      className: "mt-1"
    }, x.others.map(m => {
      const seen = endings.includes(m.e);
      const hide = !seen && !afterG && nonMain.has(m.e);
      const when = hide ? '' : xmasNovelEndsSplitWhen(script, x.g, m);
      return React.createElement("li", {
        key: m.e,
        "data-ok": seen ? '' : undefined,
        "data-xmas-novel-ending-split-other": m.e
      }, React.createElement("span", {
        className: "mk"
      }, seen ? '綴' : '・'), React.createElement("span", {
        className: "tx"
      }, xmasNovelWrap(seen ? `「${endName(m.e)}」` : 'まだ白紙の頁'), when ? React.createElement("small", null, xmasNovelWrap(when)) : null));
    })));
  });
  return React.createElement(React.Fragment, null, inRead && React.createElement("div", {
    className: "mh-nve-dim",
    onClick: onBack
  }), React.createElement("div", {
    className: "mh-nve",
    "data-xmas-novel-ending-list": true,
    "data-in-read": inRead ? '' : undefined,
    onClick: e => e.stopPropagation()
  }, React.createElement("style", null, XMAS_NOVEL_ENDS_CSS), React.createElement("div", {
    className: "mh-nve-bar"
  }, React.createElement("div", {
    className: "mh-nve-row"
  }, React.createElement("button", {
    type: "button",
    className: "mh-nve-back",
    "data-xmas-novel-ending-back": true,
    onClick: onBack
  }, React.createElement("b", null, "‹"), inRead ? '読んでいた所へ' : '戻る'), React.createElement("h2", {
    className: "mh-nv-serif mh-nve-ttl"
  }, "綴じた結末"), React.createElement("span", {
    className: "mh-nve-spine",
    "aria-hidden": "true"
  }, React.createElement("i", {
    style: {
      height: `${total ? Math.round(seenAll / total * 100) : 0}%`
    }
  }))), owned.length > 0 && React.createElement("div", {
    className: "mh-nve-ribbons",
    "aria-hidden": "true"
  }, owned.map(id => {
    const b = xmasNovelBookmarkOf(id);
    return b ? React.createElement("span", {
      key: id,
      style: {
        '--rb': b.tone
      }
    }) : null;
  })), React.createElement("div", {
    className: "mh-nv-serif mh-nve-sub"
  }, React.createElement("span", {
    "data-xmas-novel-ending-count": true
  }, total, "のうち ", seenAll, "を綴じた"), React.createElement("span", {
    className: "ln"
  }), React.createElement("span", {
    className: "nt"
  }, inRead ? '閉じると続きから' : '綴じた頁を押すと開く'))), React.createElement("div", {
    className: "mh-nve-body"
  }, shelves.map(s => React.createElement("section", {
    key: s.id,
    "data-xmas-novel-ending-shelf": s.id
  }, React.createElement("div", {
    className: "mh-nv-serif mh-nve-sh"
  }, React.createElement("span", null, s.name), React.createElement("span", {
    className: "ln"
  }), React.createElement("span", {
    className: "n"
  }, seenOf(s.list), " / ", s.list.length)), React.createElement("div", {
    className: "mh-nve-bds"
  }, s.bundles.map(g => {
    const n = seenOf(g.list);
    const veil = s.id !== 'main' && !afterG && n === 0;
    const bmHide = !!g.ribbon && n === 0 && !owned.includes(g.ribbon);
    const label = bmHide ? 'もしも' : g.label;
    const tone = veil ? '#3a322a' : bmHide ? XMAS_NOVEL_ENDS_TONE.ifroute : g.tone;
    return React.createElement("div", {
      key: g.key,
      className: "mh-nve-bd",
      "data-xmas-novel-ending-bundle": g.key,
      style: xmasNovelEndsToneVars(tone)
    }, React.createElement("div", {
      className: "mh-nv-serif mh-nve-cap",
      "data-veil": veil ? '' : undefined
    }, veil ? React.createElement(React.Fragment, null, React.createElement("span", {
      className: "dot"
    }), "？？？") : React.createElement(React.Fragment, null, g.ribbon && !bmHide ? React.createElement("span", {
      className: "rb"
    }) : React.createElement("span", {
      className: "dot"
    }), label, React.createElement("span", {
      className: "n"
    }, n, "/", g.list.length))), React.createElement("div", {
      className: "mh-nve-pgs"
    }, [...g.list].sort((a, b) => xmasNovelEndsChOrder(chOf[a.id]) - xmasNovelEndsChOrder(chOf[b.id])).map((e, i) => {
      const seen = endings.includes(e.id);
      if (!seen && veil) return React.createElement("button", {
        type: "button",
        key: e.id,
        className: "mh-nve-p",
        "data-xmas-novel-ending": e.id,
        "data-veil": "",
        "aria-label": "まだ伏せてある頁",
        onClick: () => choose({
          e,
          g: {
            ...g,
            label: '？？？',
            tone
          },
          hint: true,
          veil: true
        })
      });
      if (!seen) {
        const ch = chOf[e.id] || null;
        return React.createElement("button", {
          type: "button",
          key: e.id,
          className: "mh-nve-p",
          "data-xmas-novel-ending": e.id,
          "data-hint": "",
          style: xmasNovelEndsToneVars(tone),
          "aria-label": `まだ綴じていない${label}${ch && ch.id !== 'END' && !ch.outside ? `(${xmasNovelEndsChName(ch)}で分かれる)` : ''}`,
          onClick: () => choose({
            e,
            g: {
              ...g,
              label,
              tone
            },
            hint: true,
            ch
          })
        }, React.createElement("span", {
          className: "mh-nv-serif chn"
        }, xmasNovelEndsChShort(ch)), isSplit(e.id) ? React.createElement("span", {
          className: "fk",
          "data-xmas-novel-ending-fork-mark": true,
          "aria-hidden": "true"
        }, "⑂") : null);
      }
      const tilt = `${((i * 37 + e.id.length * 11) % 7 - 3) * 0.45}deg`;
      return React.createElement("button", {
        type: "button",
        key: e.id,
        className: "mh-nve-p",
        "data-xmas-novel-ending": e.id,
        "data-seen": "",
        "data-gold": e.kind === 'good' ? '' : undefined,
        style: {
          ...xmasNovelEndsToneVars(g.tone),
          '--tilt': tilt
        },
        "aria-label": `「${e.name}」`,
        onClick: () => choose({
          e,
          g
        })
      }, React.createElement("span", {
        className: "th"
      }), React.createElement("span", {
        className: "ln"
      }), React.createElement("span", {
        className: "seal"
      }, "綴"), isSplit(e.id) ? React.createElement("span", {
        className: "fk",
        "data-xmas-novel-ending-fork-mark": true,
        "aria-hidden": "true"
      }, "⑂") : null);
    })));
  })))), React.createElement("div", {
    className: "mh-nve-leg"
  }, React.createElement("span", null, React.createElement("span", {
    className: "mh-nve-p",
    "data-seen": "",
    style: xmasNovelEndsToneVars('#8e1520')
  }), "綴じた(押すと開く)"), React.createElement("span", null, React.createElement("span", {
    className: "mh-nve-p",
    "data-hint": "",
    style: xmasNovelEndsToneVars('#8e1520')
  }, React.createElement("span", {
    className: "mh-nv-serif chn",
    style: {
      fontSize: 8
    }
  }, "二")), "まだ(分かれる章と種類)"), React.createElement("span", {
    "data-xmas-novel-ending-fork-legend": ""
  }, React.createElement("b", {
    style: {
      color: '#f0d9a8'
    }
  }, "⑂"), "同じ選択から、別の結末にも分かれる"))), pick && pick.hint && React.createElement("div", {
    className: "mh-nve-sheet",
    onClick: () => setPick(null)
  }, React.createElement("div", {
    className: "mh-nve-file",
    "data-hint": "",
    "data-xmas-novel-ending-hint": pick.e.id,
    style: xmasNovelEndsToneVars(pick.g.tone),
    onClick: ev => ev.stopPropagation()
  }, React.createElement("div", {
    className: "mh-nv-serif k"
  }, pick.g.ribbon && pick.g.label !== 'もしも' ? pick.g.label : pick.e.label || pick.g.label), React.createElement("div", {
    className: "mh-nv-serif nm"
  }, "まだ白紙の頁"), pick.veil ? React.createElement("div", {
    className: "fork",
    "data-xmas-novel-ending-veil": true
  }, React.createElement("b", null, xmasNovelWrap('真エンドを見ると、この頁のことが分かります'))) : (() => {
    const gate = gates[pick.e.id] || null;
    const lines = xmasNovelEndsGateLines(script, gate, endings, owned);
    const hint = XMAS_NOVEL_END_HINTS[pick.e.id] || '';
    return React.createElement(React.Fragment, null, React.createElement("div", {
      className: "fork",
      "data-xmas-novel-ending-place": true
    }, React.createElement("b", null, xmasNovelWrap(xmasNovelEndsPlaceText(script, gate, pick.ch)))), React.createElement("div", {
      className: "mh-nve-gate",
      "data-xmas-novel-ending-gate": lines.length
    }, React.createElement("div", {
      className: "mh-nv-serif h"
    }, "開く条件"), lines.length ? React.createElement("ul", {
      className: "mt-1"
    }, lines.map(l => React.createElement("li", {
      key: l.key,
      "data-ok": l.ok ? '' : undefined
    }, React.createElement("span", {
      className: "mk"
    }, l.ok ? '✓' : '・'), React.createElement("span", {
      className: "tx"
    }, l.tone ? React.createElement("span", {
      className: "rb",
      style: {
        '--rb': l.tone
      }
    }) : null, xmasNovelWrap(l.text))))) : React.createElement("p", {
      className: "mt-1"
    }, xmasNovelWrap('なし。はじめから行けます'))), splitBlock(pick.e.id), hint ? more ? React.createElement("div", {
      className: "mh-nve-more",
      "data-xmas-novel-ending-more": true
    }, React.createElement("div", {
      className: "mh-nv-serif h"
    }, "もう少しヒント"), React.createElement("p", {
      className: "mt-1"
    }, xmasNovelWrap(hint))) : React.createElement("button", {
      type: "button",
      className: "mh-nv-serif mh-nve-btn",
      "data-sub": "",
      "data-xmas-novel-ending-more-open": true,
      onClick: () => setMore(true)
    }, "もう少しヒント") : null, React.createElement("div", {
      className: "fork"
    }, React.createElement("small", null, xmasNovelWrap('名前と中身は、その結末を見て綴じると分かります'))));
  })(), React.createElement("button", {
    type: "button",
    className: "mh-nve-btn",
    "data-sub": "",
    onClick: () => setPick(null)
  }, "閉じる"))), pick && !pick.hint && React.createElement("div", {
    className: "mh-nve-sheet",
    onClick: () => setPick(null)
  }, React.createElement("div", {
    className: "mh-nve-file",
    "data-xmas-novel-ending-file": pick.e.id,
    style: xmasNovelEndsToneVars(pick.g.tone),
    onClick: ev => ev.stopPropagation()
  }, React.createElement("span", {
    className: "mh-nv-serif seal",
    "aria-hidden": "true"
  }, "綴"), React.createElement("div", {
    className: "mh-nv-serif k"
  }, pick.g.ribbon ? pick.g.label : pick.e.label || pick.g.label), React.createElement("div", {
    className: "mh-nv-serif nm"
  }, xmasNovelWrap(`「${pick.e.name}」`)), at ? React.createElement("div", {
    className: "at",
    "data-xmas-novel-ending-at": true
  }, xmasNovelDateText(at), " に綴じた") : null, noteOpen && note ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "mh-nv-serif mh-nve-note",
    "data-xmas-novel-ending-note": pick.e.id
  }, React.createElement("p", null, xmasNovelWrap(note.t)), afterG && note.a ? React.createElement("div", {
    className: "af",
    "data-xmas-novel-ending-note-after": true
  }, React.createElement("b", null, "真相を見たあとで"), React.createElement("p", null, xmasNovelWrap(note.a))) : null, !afterG && note.a ? React.createElement("div", {
    className: "lock"
  }, xmasNovelWrap('真エンドを見ると、この結末の追記が読めます')) : null), React.createElement("button", {
    type: "button",
    className: "mh-nve-btn",
    "data-sub": "",
    "data-xmas-novel-ending-note-close": true,
    onClick: () => setNoteOpen(false)
  }, "閉じる")) : React.createElement(React.Fragment, null, splitBlock(pick.e.id), jump ? React.createElement("div", {
    className: "fork",
    "data-xmas-novel-ending-fork": true
  }, React.createElement("b", null, xmasNovelWrap(xmasNovelEndsForkText(script, jump.node))), React.createElement("small", null, xmasNovelWrap('この結末へ分かれる直前から読み直します。手がかり帳・登場人物パネルはその時のまま。いまの続きは残り、分岐図の「読み直す前の続きへ戻る」で戻れます'))) : React.createElement("div", {
    className: "fork"
  }, React.createElement("small", null, xmasNovelWrap('この結末へ分かれる所の記録が、まだありません。もう一度その分かれ道を通ると、ここから飛べるようになります'))), jump && React.createElement("button", {
    type: "button",
    className: "mh-nv-serif mh-nve-btn",
    "data-xmas-novel-ending-jump": true,
    onClick: () => {
      const c = jump.cur;
      setPick(null);
      onJump && onJump(c);
    }
  }, "分かれ道へ飛ぶ"), note && React.createElement("button", {
    type: "button",
    className: "mh-nv-serif mh-nve-btn",
    "data-sub": "",
    "data-xmas-novel-ending-note-open": pick.e.id,
    onClick: () => setNoteOpen(true)
  }, "解説を読む"), canBranch && React.createElement("button", {
    type: "button",
    className: "mh-nv-serif mh-nve-btn",
    "data-sub": "",
    "data-xmas-novel-replay-branch": pick.e.id,
    onClick: () => {
      const id = pick.e.id;
      setPick(null);
      onReplay && onReplay(id, 'branch');
    }
  }, "分かれ道の手前から見返す"), React.createElement("button", {
    type: "button",
    className: "mh-nve-btn",
    "data-sub": "",
    "data-xmas-novel-replay": pick.e.id,
    onClick: () => {
      const id = pick.e.id;
      setPick(null);
      onReplay && onReplay(id);
    }
  }, "結末だけ見返す"), canBranch && React.createElement("div", {
    className: "fork",
    "data-xmas-novel-replay-note": true
  }, React.createElement("small", null, xmasNovelWrap('見返しは読み返すだけです。この結末へ続く選択だけを選べます。続きの場所・分岐図・綴じた結末の記録は変わりません'))), React.createElement("button", {
    type: "button",
    className: "mh-nve-btn",
    "data-lite": "",
    onClick: () => setPick(null)
  }, "やめる"))))));
};
const XmasNovelSplitNote = ({
  script,
  q,
  cur,
  below
}) => {
  if (!q || !script) return null;
  const keys = xmasNovelEndsSplitOf(script).byQ[q.id] || [];
  if (!keys.length) return null;
  const who = typeof xmasNovelLeadNameOf === 'function' ? xmasNovelLeadNameOf(cur) : '';
  return React.createElement("div", {
    className: `mh-nv-plain ${below ? '-mt-2 mb-3' : 'mt-1'} text-[11px] font-bold leading-relaxed`,
    "data-xmas-novel-split-note": q.id,
    style: {
      color: '#f0d9a8'
    }
  }, "⑂ ", xmasNovelWrap(`この選択の先の結末は、推理を引っ張る人で変わります。${who ? `いま推理を引っ張っているのは ${who}` : ''}`));
};
