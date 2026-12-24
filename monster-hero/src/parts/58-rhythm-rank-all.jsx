// モンヒロビートの全国ランキング「みんな」タブ(2026-12-24・台帳 r1223-194 / 195 / 198)。
//   全曲の一覧・最近の記録・人の一覧・人から見る。曲を1つずつ開かなくても、誰がどれを遊んでいるかが分かり、行を押すとその曲のその難易度の曲選びへ飛ぶ。
//   集計はデータベースの関数 rhythm_rank_all_*(docs/sql/rankings/RHYTHM_RANK_ALL_APPLY.sql)が「この曲」と同じ決まりで行い、1画面1回で受け取る。
//   読むだけ。点・記録の送信・保存(mh_*)には触らない。見本と決めた形: docs/progress/beat-rank-all-2026-12-24/README.md
const RHYTHM_RANK_ALL_TIMEOUT_MS = 8000;
const RHYTHM_RANK_ALL_FRESH_MS = 60000;
const RHYTHM_RANK_ALL_SORTS = Object.freeze({
  songs: Object.freeze([['players', '人数の多い順'], ['last', '最近遊ばれた順'], ['new', '曲の新しい順'], ['mine', 'まだの曲を先に']]),
  people: Object.freeze([['songs', '曲数の多い順'], ['firsts', '1位の多い順'], ['last', '最近遊んだ順']]),
});
// 見ていた所(タブの中・難易度・並べ替え・送った位置)と、受け取った一覧。画面を行き来しても残す。アプリを閉じると消える(保存はしない)。
//   back … この一覧から曲選びへ飛んだ印。曲選びの「戻る」で一覧へ帰るために使う(1回だけ) / jumped … 開いた曲選びで、選んだ曲を一覧のまん中へ寄せる印 / stale … 遊んだあとは読み直す印
//   listeners … 開いている画面の描き直し。答えは、読み始めた画面が閉じて別の画面が開いていても、いま開いている方へ届ける
const RHYTHM_RANK_ALL = { view: { sub: 'songs', diff: 'ALL', sortSongs: 'players', sortPeople: 'songs', person: null, filter: 'all' }, tops: {}, cache: new Map(), back: false, jumped: false, stale: false, listeners: new Set() };

const sbFetchRhythmRankAll = async (name, body) => {
  const controller = new AbortController(); const timer = setTimeout(() => controller.abort(), RHYTHM_RANK_ALL_TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/rhythm_rank_all_${name}`, { method: 'POST', headers: SB_HEADERS, cache: 'no-store', body: JSON.stringify(body || {}), signal: controller.signal });
    const text = await res.text();
    if (!res.ok) { const error = new Error(`rhythm_rank_all_${name} ${res.status}`); error.notReady = res.status === 404 || /PGRST202/.test(text); throw error; }
    return JSON.parse(text || 'null');
  } finally { clearTimeout(timer); }
};
// 時刻の言い方。1時間まで「◯分前」、1日まで「◯時間前」、その先は月/日
const rhythmRankAllWhen = (at, now = Date.now()) => {
  const t = Date.parse(at || ''); if (!Number.isFinite(t)) return '—';
  const min = Math.max(0, Math.floor((now - t) / 60000));
  if (min < 1) return 'たった今'; if (min < 60) return `${min}分前`; if (min < 1440) return `${Math.floor(min / 60)}時間前`;
  const d = new Date(t + 9 * 3600000); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`;
};
// 全曲の一覧に並べる行。公開している曲は、まだ誰も遊んでいなくても出す。difficultyId が 'ALL' なら曲ごと
const rhythmRankAllSongRows = (rows, songs, difficultyId, sort) => {
  const byKey = new Map((Array.isArray(rows) ? rows : []).map((r) => [`${r.song}|${r.diff}`, r]));
  const list = songs.map((song, order) => ({ song, order, row: byKey.get(`${song.songId}|${difficultyId}`) || null }))
    .filter(({ song }) => difficultyId === 'ALL' || rhythmDemoDifficulties(song, RHYTHM_PLAY_DIFFICULTIES).some((d) => d.id === difficultyId));
  const players = (x) => Number(x.row && x.row.players) || 0, last = (x) => Date.parse((x.row && x.row.last) || '') || 0;
  const by = { players: (a, b) => players(b) - players(a) || last(b) - last(a), last: (a, b) => last(b) - last(a), new: (a, b) => b.order - a.order,
    mine: (a, b) => (a.row && a.row.myPlace ? 1 : 0) - (b.row && b.row.myPlace ? 1 : 0) || players(b) - players(a) }[sort] || (() => 0);
  return list.sort((a, b) => by(a, b) || a.order - b.order);
};
const rhythmRankAllCompare = (r) => (r.myScore === null || r.myScore === undefined ? 'none' : Number(r.myScore) < Number(r.score) ? 'lose' : 'win');
// 曲選びへ飛ぶときの難易度。SINGULARITY の初めての一言(視点が激しく動く)をまだ見ていない人は、曲だけ選んで、難易度はその画面で押してもらう
const rhythmRankAllJumpDifficulty = (difficultyId) => (difficultyId === 'SINGULARITY' && typeof rhythmSingularityNoticeNeeded === 'function' && rhythmSingularityNoticeNeeded() ? 'MASTER' : difficultyId);

const RHYTHM_RANK_ALL_CSS = (() => { const M = 'main[data-rhythm-ranking] ', V = '[data-mh-view-rotation="false"] '; return `
${M}[data-rhythm-ranking-scroll].rx{padding:0 10px calc(12px + var(--mh-sa-bottom))!important}
[data-rhythm-mode-ranking-layer] ${M}[data-rhythm-ranking-scroll].rx{padding-bottom:12px!important}
.rx-tools{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:6px;padding:8px 0;background:#171031}
.rx-seg{display:flex;flex:1 1 0;gap:4px;min-width:0}.rx-seg button{flex:1 1 0;min-width:0;min-height:44px;padding:0 2px;font-size:11px;font-weight:900;line-height:1.15;white-space:nowrap}
.rx-seg small{display:block;font-size:11px;font-variant-numeric:tabular-nums;opacity:.85}
.rx-sortbox{position:relative;flex:0 0 auto}.rx-sortbox>button{min-height:44px;padding:0 10px!important;font-size:11px}.rx-sortbox>button span{white-space:nowrap}
.rx-menu{position:absolute;z-index:8;right:0;top:calc(100% + 4px);display:grid;min-width:150px;background:#1e1838;box-shadow:0 0 0 2px #8d80c4,0 8px 18px #000b}
.rx-menu button{min-height:44px;padding:0 14px;text-align:left;font-size:13px;font-weight:900;color:#e6defc;border-bottom:1px solid #4b3f7c;white-space:nowrap}.rx-menu button[aria-pressed=true]{color:#fff;box-shadow:inset 0 0 0 2px #fde047}
.rx-diffs{flex:1 0 100%;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;min-width:0}${M}.rx-diffs button{min-height:44px;min-width:0;padding:0 2px;font-size:11px;font-weight:900;white-space:nowrap}.rx-diffs button>span{letter-spacing:-.03em}
.rx-row{position:relative;display:grid;width:100%;align-items:center;gap:0 10px;min-height:62px;padding:6px 12px 6px 4px;text-align:left;box-shadow:inset 0 -1px 0 #4b3f7c;grid-template-columns:46px minmax(0,1fr) auto;color:#f6f0ff}
.rx-list>li{content-visibility:auto;contain-intrinsic-size:auto 62px}
.rx-tap::after{content:"";position:absolute;right:0;bottom:3px;border:5.5px solid transparent;border-right-color:#e0ad45;border-bottom-color:#e0ad45;pointer-events:none}button.rx-row:active,.rx-who:active,.rx-go:active{transform:translateY(1px);background-color:#ffffff14}
.rx-art{display:grid;place-items:center;width:46px;height:46px;border-radius:4px;overflow:hidden;background:#0d0a1f;border:1px solid #0a0618;box-shadow:0 0 0 1px #8d80c4;color:#8d80c4;font-size:20px}.rx-art img{width:100%;height:100%;object-fit:cover}
.rx-mid{display:block;min-width:0}.rx-mid>*{display:block}.rx-song{font-size:14px;font-weight:900;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff;text-shadow:0 1px 2px #0009}
.rx-mid>.rx-line{display:flex;align-items:center;gap:6px;min-width:0;margin-top:2px;font-size:11px;font-weight:900;line-height:1.3}
.rx-crown{flex:none;font-size:10px;font-weight:900;color:#3a2605;background:#f0c55e;padding:1px 4px;border-radius:2px}
.rx-name{min-width:0;font-size:11px;font-weight:700;color:#d9cff6;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rx-name.l{font-size:14px;line-height:1.35;font-weight:900;color:#fff}.rx-name.l small{margin-left:6px;font-size:11px;color:#ffe09a}
.rx-pt{font-size:15px;font-weight:900;color:#ffe09a;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000b}.rx-pt.r{margin-left:auto}.rx-place{white-space:nowrap;font-size:11px;font-weight:900;color:#e6defc}.rx-place.top{color:#ffd65c}
.rx-side{display:block;width:44px;text-align:right}.rx-me{display:block;font-size:11px;font-weight:900;color:#fff;line-height:1.1;white-space:nowrap}.rx-me b{font-size:20px;font-variant-numeric:tabular-nums}.rx-me.top{color:#ffd65c}.rx-me.none{font-size:13px;color:#a99cd6;line-height:22px}.rx-cnt{display:block;margin-top:2px;font-size:11px;font-weight:700;color:#b9aede}
.rx-rec{padding:0 16px 0 0;grid-template-columns:minmax(0,1fr);min-height:72px}.rx-go{display:grid;grid-template-columns:minmax(0,1fr) 46px;gap:0 10px;align-items:center;min-height:71px;padding:5px 0 5px 58px;text-align:left}.rx-go .rx-song{font-size:13px;color:#d9cff6}.rx-go .rx-line>b:first-child{min-width:50px}
.rx-who{position:absolute;z-index:1;left:0;top:0;display:flex;align-items:flex-start;gap:12px;height:44px;max-width:calc(100% - 140px);padding:6px 0 0 4px;text-align:left}.rx-who>:first-child{margin-top:6px}.rx-who .rx-name{text-decoration:underline;text-decoration-color:#8d80c4;text-underline-offset:3px}
.rx-go .rx-top{height:19px;text-align:right;font-size:11px;font-weight:700;line-height:19px;color:#b9aede}
.rx-person{grid-template-columns:44px minmax(0,1fr) 38px 34px}.rx-num{display:block;text-align:right;white-space:nowrap}.rx-num small{display:block;font-size:11px;line-height:1.1;font-weight:700;color:#b9aede}.rx-num b{display:block;font-size:20px;line-height:1.1;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}.rx-num b.gold{color:#ffd65c}.rx-sub{font-size:11px;font-weight:700;color:#b9aede;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rx-row.mine{background:linear-gradient(90deg,#7363c4,#4a3d8c);box-shadow:inset 4px 0 0 #ffd65c,inset 0 -1px 0 #4b3f7c;padding-left:8px}.rx-row.mine .rx-sub,.rx-row.mine .rx-num small{color:#ece5ff}
.rx-phead{display:grid;grid-template-columns:44px minmax(0,1fr) auto auto;gap:0 12px;align-items:center;margin-top:8px;padding:5px 10px;box-shadow:inset 0 0 0 1px #6d5fb0;background:#0003}.rx-phead .rx-name{font-size:16px}
.rx-vs{display:block;width:74px;text-align:right;line-height:1.2}.rx-vs small{display:block;font-size:10px;font-weight:700;color:#b9aede}.rx-vs b{font-size:15px;font-weight:900;font-variant-numeric:tabular-nums}.rx-vs.lose b{color:#ff9d9d}.rx-vs.win b{color:#8feac6}.rx-vs.none b{color:#a99cd6;font-size:13px}
.rx-note{padding:18px 8px;text-align:center;font-size:13px;font-weight:700;color:#d9cff6}
.rx-ptools .rx-seg{flex:1 0 100%}
@media(max-width:359px){${V}.rx-seg button{font-size:10px}${V}.rx-sortbox>button{padding:0 6px!important;font-size:10px}html[data-mh-refresh] ${V}main[data-rhythm-ranking] .rx-diffs button{font-size:10px;padding:0}${V}.rx-row{column-gap:6px;padding-inline:2px 8px}${V}.rx-rec{padding-inline:0 16px}${V}.rx-row:has(>.rx-vs){grid-template-columns:40px minmax(0,1fr) auto}${V}.rx-row:has(>.rx-vs)>.rx-art{width:40px;height:40px}${V}.rx-line{gap:3px!important}${V}.rx-vs{width:58px}${V}.rx-vs b{font-size:13px}${V}.rx-line .rx-pt{font-size:13px}${V}.rx-line>b:first-child{letter-spacing:-.05em}}
/* 縦は、どの大きさでも8つ全部が見える2段(横に送る形にすると SINGULARITY が画面の外に隠れる) */
${refreshBeatLand(`R [data-rhythm-ranking-scroll].rx.rx{padding:0 12px 6px!important}R .rx-tools{flex-wrap:nowrap;padding:5px 0}R .rx-seg{flex:0 0 212px}R .rx-diffs{flex:1 1 0;display:flex;overflow-x:auto;scrollbar-width:none}R main[data-rhythm-ranking] .rx-diffs button{flex:1 0 52px;padding:0;font-size:10px}R main[data-rhythm-ranking] .rx-diffs button[data-rhythm-ranking-diff=SINGULARITY]{flex-basis:80px}
R .rx-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 14px}R .rx-row{min-height:58px;padding-block:4px}R .rx-rec{padding-block:0;min-height:66px}R .rx-go{min-height:65px;padding-block:2px}R .rx-who{padding-top:3px}R .rx-phead{margin-top:5px;padding:2px 10px}R .rx-ptools .rx-seg{flex:0 0 300px}R .rx-ptools .rx-seg button{white-space:normal}`)}
@media(orientation:landscape){${M}.rx-diffs button:is([data-rhythm-ranking-diff=EASY],[data-rhythm-ranking-diff=HARD],[data-rhythm-ranking-diff=HELL]){flex-basis:42px}}
${[['@media(orientation:landscape) and (max-width:700px)', 'html[data-mh-refresh] ' + V], ['@media(orientation:portrait) and (max-height:700px)', 'html[data-mh-refresh] [data-mh-view-rotation="true"] ']].map(([q, h]) => `${q}{${h}.rx-list{grid-template-columns:minmax(0,1fr)}${h}.rx-seg{flex-basis:176px}${h}.rx-ptools .rx-seg{flex-basis:236px}${h}.rx-seg button{font-size:10px}}`).join('\n')}`; })();
const ensureRhythmRankAllCss = () => { try { if (document.getElementById('mh-rhythm-rank-all-css')) return; const el = document.createElement('style'); el.id = 'mh-rhythm-rank-all-css'; el.textContent = RHYTHM_RANK_ALL_CSS; document.head.appendChild(el); } catch (_) { /* 入れられなくても一覧は読める */ } };

const RhythmRankAllArt = ({ song }) => { const src = song ? rhythmSongArtThumbSrc(song) : ''; return <span className="rx-art" aria-hidden="true">{src ? <img src={src} alt="" loading="lazy" decoding="async" draggable={false}/> : '♪'}</span>; };
const RhythmRankAllDiffs = ({ value, spot, onPick }) => {
  const ref = React.useRef(null);
  React.useEffect(() => { const box = ref.current, on = box && box.querySelector('[aria-pressed="true"]'); if (on && box.scrollWidth > box.clientWidth) box.scrollLeft = on.offsetLeft - box.offsetLeft - (box.clientWidth - on.offsetWidth) / 2; }, [value, spot]); // spot … 帯の幅が変わるとき(画面・人の頭が出た時)に、選んだ札をまた真ん中へ
  return <div ref={ref} data-rhythm-rank-all-diffs className="rx-diffs">{['ALL', ...rhythmScoredDifficultyIds()].map((id) => <button key={id} type="button" data-rhythm-ranking-diff={id} aria-pressed={value === id} onClick={() => onPick(id)}>
    <span className={id === 'ALL' ? '' : rhythmDifficultyTextColor(id)}>{id === 'ALL' ? '全難易度' : (RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id)}</span></button>)}</div>;
};
const RhythmRankAllSort = ({ options, value, onPick }) => {
  const [open, setOpen] = React.useState(false); const label = (options.find(([id]) => id === value) || options[0])[1];
  return <div className="rx-sortbox"><button type="button" data-rhythm-rank-all-sort aria-expanded={open} aria-label={`並べ替え: ${label}`} className="mhg-plate thin" onClick={() => setOpen(!open)}><span>{label} ▼</span></button>
    {open && <div className="rx-menu" data-rhythm-rank-all-sort-menu>{options.map(([id, text]) => <button key={id} type="button" aria-pressed={id === value} onClick={() => { setOpen(false); onPick(id); }}>{text}</button>)}</div>}</div>;
};

// refreshKey … 「更新」を押すたびに変わる数。onJump が無い所(マルチの部屋の中)では、行は押せない
const RhythmRankAllPanel = ({ refreshKey, onRetry, breederName, breederIcon, settle, onJump, view, setView }) => {
  ensureRhythmRankAllCss();
  // 送れる所(親の data-rhythm-ranking-scroll)。初めて描いた時は親の ref がまだ付いていないので、自分から探す
  const rootRef = React.useRef(null); const boxOf = () => (rootRef.current ? rootRef.current.closest('[data-rhythm-ranking-scroll]') : null);
  const [, redraw] = React.useState(0);
  React.useLayoutEffect(() => { const wake = () => redraw((n) => n + 1); RHYTHM_RANK_ALL.listeners.add(wake); return () => { RHYTHM_RANK_ALL.listeners.delete(wake); }; }, []);
  const { sub, diff, person, filter } = view;
  const kind = person ? 'person' : sub;
  const key = person ? `person:${person}` : sub === 'recent' ? `recent:${diff}` : sub;
  const saved = RHYTHM_RANK_ALL.cache.get(key) || null;
  const lastRefresh = React.useRef(refreshKey);
  React.useEffect(() => {
    const forced = lastRefresh.current !== refreshKey; lastRefresh.current = refreshKey;
    const now = RHYTHM_RANK_ALL.cache.get(key);
    if (!forced && now && (now.loading || (now.data && Date.now() - now.at < RHYTHM_RANK_ALL_FRESH_MS && !RHYTHM_RANK_ALL.stale))) return;
    if (forced || RHYTHM_RANK_ALL.stale) { RHYTHM_RANK_ALL.stale = false; RHYTHM_RANK_ALL.cache.forEach((v, k) => { if (k !== key) v.at = 0; }); }
    const ticket = {}; RHYTHM_RANK_ALL.cache.set(key, { ...(now || {}), at: 0, loading: ticket, error: null });
    redraw((n) => n + 1);
    (async () => {
      let next;
      try {
        if (typeof settle === 'function') await settle(); // 遊んだ直後の記録を先に届ける(ほかのタブと同じ)
        const me = { me_id: await ensureBreederId(), me_name: breederName || null };
        const data = kind === 'person' ? await sbFetchRhythmRankAll('person', { person, ...me }) : sub === 'recent' ? await sbFetchRhythmRankAll('recent', { only_difficulty: diff === 'ALL' ? null : diff }) : await sbFetchRhythmRankAll(sub, me);
        next = { data, at: Date.now(), loading: null, error: null };
      } catch (e) {
        console.error('[rhythm-rank-all] fetch failed:', e && e.message ? e.message : e);
        next = { data: now ? now.data : undefined, at: 0, loading: null, error: e && e.notReady ? 'notReady' : 'error' };
      }
      const cur = RHYTHM_RANK_ALL.cache.get(key); if (!cur || cur.loading !== ticket) return;
      RHYTHM_RANK_ALL.cache.set(key, next); RHYTHM_RANK_ALL.listeners.forEach((wake) => wake());
    })();
  }, [key, refreshKey]);
  // 送った位置は一覧ごとに覚える。難易度・並べ替え・絞り込みを替えたら頭から
  const ready = !!(saved && saved.data !== undefined);
  const topKey = person ? key : sub;
  React.useLayoutEffect(() => { const box = boxOf(); if (box && ready) box.scrollTop = RHYTHM_RANK_ALL.tops[topKey] || 0; }, [topKey, ready]);
  React.useEffect(() => { const box = boxOf(); if (!box || !ready) return undefined; const save = () => { RHYTHM_RANK_ALL.tops[topKey] = box.scrollTop; }; box.addEventListener('scroll', save, { passive: true }); return () => box.removeEventListener('scroll', save); }, [topKey, ready]);
  const toTop = () => { RHYTHM_RANK_ALL.tops[topKey] = 0; const box = boxOf(); if (box) box.scrollTop = 0; };
  const change = (patch) => { toTop(); setView({ ...view, ...patch }); };
  const openSub = (id) => setView({ ...view, sub: id, person: null });
  const openPerson = (mark) => { if (!mark) return; RHYTHM_RANK_ALL.tops[`person:${mark}`] = 0; setView({ ...view, person: mark, filter: 'all' }); };

  const songs = React.useMemo(() => rhythmDemoSongs(RHYTHM_SONGS), []);
  const songOf = React.useMemo(() => new Map(songs.map((s) => [s.songId, s])), [songs]);
  const nameOf = (song) => rhythmSongFullName(song) || song.displayName;
  const diffLabel = (id) => <b className={rhythmDifficultyTextColor(id)}>{RHYTHM_DEMO_DIFFICULTY_LABELS[id]?.name || id}</b>;
  // 名前とIDは渡さない(顔を押すとフレンド申請が開く仕組みを、ここでは働かせない。顔も行と同じ動きにする)
  const face = (p, size) => breederIcon({ icon: p && p.icon, profileFrame: normalizeProfileFrameId(p && p.frame) }, size);
  const place = (n) => <span className={`rx-place${n === 1 ? ' top' : ''}`}>{n}位</span>;
  const go = (songId, difficultyId) => (onJump ? () => onJump(songId, difficultyId) : null);
  const row = (props, onClick, children) => (onClick ? <button type="button" {...props} className={`rx-row rx-tap ${props.className || ''}`} onClick={onClick}>{children}</button> : <div {...props} className={`rx-row ${props.className || ''}`}>{children}</div>);
  const empty = (title, note) => <RefreshBeatEmpty data-rhythm-rank-all-empty title={title} note={note}/>;
  const known = (r) => songOf.has(r.song) && rhythmScoredDifficulty(r.made || r.diff);

  let body = null, tools = null;
  if (person) {
    const p = saved && saved.data; const all = p ? p.rows.filter((r) => r.diff === diff && known(r)) : [];
    const count = { all: all.length, lose: 0, none: 0, win: 0 }; all.forEach((r) => { count[rhythmRankAllCompare(r)]++; });
    const rows = p && !p.me && filter !== 'all' ? all.filter((r) => rhythmRankAllCompare(r) === filter) : all;
    tools = <>
      {p && <div className="rx-phead" data-rhythm-rank-all-person>{face(p, 'w-11 h-11')}<div className="rx-mid"><b className="rx-name l">{p.name}{p.me && <small>あなた</small>}</b><span className="rx-sub">Lv.{Number(p.level) || 1}　最後の記録 {all.length ? rhythmRankAllWhen(all[0].at) : '—'}</span></div>
        <span className="rx-num"><small>曲</small><b>{all.length}</b></span><span className="rx-num"><small>1位</small><b className="gold">{all.filter((r) => r.place === 1).length}</b></span></div>}
      <div className="rx-tools rx-ptools">{p && !p.me && <div className="rx-seg">{[['all', '全部'], ['lose', '負けている'], ['none', 'まだの曲'], ['win', '勝っている']].map(([id, label]) => <button key={id} type="button" data-rhythm-rank-all-filter={id} data-rhythm-event-phase={id} data-rhythm-event-phase-active={filter === id ? '1' : undefined} aria-pressed={filter === id} onClick={() => change({ filter: id })}>{label}<small>{count[id]}</small></button>)}</div>}
        <RhythmRankAllDiffs value={diff} spot={`${kind}${ready}`} onPick={(id) => change({ diff: id })}/></div></>;
    body = p === null ? empty('この人の記録が見つかりません', '「戻る」で一覧へ') : p && (rows.length ? <ol className="rx-list" data-rhythm-rank-all-list="person">{rows.map((r) => { const vs = rhythmRankAllCompare(r), made = r.made || r.diff; return <li key={`${r.song}-${r.diff}`}>{row({ 'data-rhythm-rank-all-row': r.song }, go(r.song, made), <>
      <RhythmRankAllArt song={songOf.get(r.song)}/><span className="rx-mid"><b className="rx-song">{nameOf(songOf.get(r.song))}</b><span className="rx-line">{diffLabel(made)}<b className="rx-pt">{Number(r.score).toLocaleString()}</b>{place(r.place)}</span></span>
      {p.me ? <span className="rx-side"><span className="rx-cnt">{r.players}人</span></span> : <span className={`rx-vs ${vs}`}><small>{{ none: 'あなたは', lose: '負けている', win: '勝っている' }[vs]}</small><b>{vs === 'none' ? 'まだ' : `${vs === 'win' ? '+' : '−'}${Math.abs(Number(r.myScore) - Number(r.score)).toLocaleString()}`}</b></span>}</>)}</li>; })}</ol>
      : empty(filter === 'all' ? 'この難易度の記録はありません' : 'あてはまる曲はありません', '難易度か絞り込みを替えてみましょう'));
  } else {
    const isSongs = sub === 'songs', sortKey = isSongs ? 'sortSongs' : 'sortPeople';
    tools = <div className="rx-tools"><div className="rx-seg">{[['songs', '全曲'], ['recent', '最近の記録'], ['people', '人']].map(([id, label]) => <button key={id} type="button" data-rhythm-rank-all-sub={id} data-rhythm-event-phase={id} data-rhythm-event-phase-active={sub === id ? '1' : undefined} aria-pressed={sub === id} onClick={() => openSub(id)}>{label}</button>)}</div>
      {sub !== 'recent' && <RhythmRankAllSort key={sub} options={RHYTHM_RANK_ALL_SORTS[sub]} value={view[sortKey]} onPick={(id) => change({ [sortKey]: id })}/>}
      <RhythmRankAllDiffs value={diff} spot={`${kind}${ready}`} onPick={(id) => change({ diff: id })}/></div>;
    if (saved && Array.isArray(saved.data)) {
      if (isSongs) body = <ol className="rx-list" data-rhythm-rank-all-list="songs">{rhythmRankAllSongRows(saved.data, songs, diff, view.sortSongs).map(({ song, row: r }) => <li key={song.songId}>{row({ 'data-rhythm-rank-all-row': song.songId }, go(song.songId, diff === 'ALL' ? (r ? r.top.diff : '') : diff), <>
        <RhythmRankAllArt song={song}/><span className="rx-mid"><b className="rx-song">{nameOf(song)}</b><span className="rx-line">{r ? <><span className="rx-crown">1位</span>{face(r.top, 'w-6 h-6')}<span className="rx-name">{r.top.name}</span><b className="rx-pt r">{Number(r.top.score).toLocaleString()}</b></> : <span className="rx-name">まだ誰も遊んでいません</span>}</span></span>
        <span className="rx-side"><span className={`rx-me${r && r.myPlace ? (r.myPlace === 1 ? ' top' : '') : ' none'}`}>{r && r.myPlace ? <><b>{r.myPlace}</b>位</> : 'まだ'}</span><span className="rx-cnt">{r ? r.players : 0}人</span></span></>)}</li>)}</ol>;
      else if (sub === 'recent') { const rows = saved.data.filter(known); body = rows.length ? <ol className="rx-list" data-rhythm-rank-all-list="recent">{rows.map((r) => { const Go = onJump ? 'button' : 'div'; return <li key={`${r.person}-${r.song}-${r.diff}`}><div className={`rx-row rx-rec${onJump ? ' rx-tap' : ''}`} data-rhythm-rank-all-row={r.song}>
        <button type="button" className="rx-who" data-rhythm-rank-all-who aria-label={`${r.name}さんの記録を見る`} onClick={() => openPerson(r.person)}>{face(r, 'w-11 h-11')}<b className="rx-name l">{r.name}</b></button>
        <Go {...(onJump ? { type: 'button', onClick: go(r.song, r.diff) } : {})} className="rx-go"><span className="rx-mid"><span className="rx-top">{rhythmRankAllWhen(r.at)}</span><b className="rx-song">{nameOf(songOf.get(r.song))}</b><span className="rx-line">{diffLabel(r.diff)}<b className="rx-pt">{Number(r.score).toLocaleString()}</b>{place(r.place)}</span></span><RhythmRankAllArt song={songOf.get(r.song)}/></Go></div></li>; })}</ol> : empty('まだ記録がありません', '最初の1件になってみましょう'); }
      else { const n = (p) => (p.by && p.by[diff]) || null; const pick = { songs: (x) => x[0], firsts: (x) => x[1], last: (x) => Date.parse(x[2]) || 0 }[view.sortPeople]; const rows = saved.data.filter(n).sort((a, b) => pick(n(b)) - pick(n(a)) || n(b)[0] - n(a)[0] || (Date.parse(n(b)[2]) || 0) - (Date.parse(n(a)[2]) || 0));
        body = rows.length ? <ol className="rx-list" data-rhythm-rank-all-list="people">{rows.map((p) => <li key={p.person}>{row({ className: `rx-person${p.me ? ' mine' : ''}`, 'data-rhythm-rank-all-person-row': '' }, () => openPerson(p.person), <>{face(p, 'w-11 h-11')}<span className="rx-mid"><b className="rx-name l">{p.name}{p.me && <small>あなた</small>}</b><span className="rx-sub">最後の記録 {rhythmRankAllWhen(n(p)[2])}</span></span><span className="rx-num"><small>曲</small><b>{n(p)[0]}</b></span><span className="rx-num"><small>1位</small><b className={n(p)[1] ? 'gold' : ''}>{n(p)[1]}</b></span></>)}</li>)}</ol> : empty('この難易度の記録はまだありません', '難易度を替えてみましょう'); }
    }
  }
  const failed = saved && saved.error;
  return <div ref={rootRef} data-rhythm-rank-all={kind}>{tools}
    {failed && (failed === 'notReady' ? <RefreshBeatEmpty data-rhythm-rank-all-not-ready mon="golem" dim title="ただいま準備中です" note="もうしばらくお待ちください"/> : !ready ? <RefreshBeatEmpty data-rhythm-rank-all-error mon="suezo" dim title="読み込めませんでした" note="電波の良い場所でお試しください" act="もう1度読み込む" onAct={onRetry}/> : <p className="rx-note" data-rhythm-rank-all-error>新しい記録を読み込めませんでした</p>)}
    {!ready && !failed && <p className="rx-note" data-rhythm-rank-all-loading>読み込み中…</p>}
    {body}</div>;
};
