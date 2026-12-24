// ===== クイック∞周回の「1周にかかった時間」の記録(2026-12-24 社長 r1223-209〜213「強さで決めたい」) =====
// 「遠征」(時間でごほうびがたまる仕組み・これから)の速さを、その人が実際に1周した時間で決めるための記録。
// いまは記録するだけ。遊び・報酬・画面は変えない(見えるのは DEBUG MENU の「保存データ・端末」だけ)。
//   1周 … 周回を始めた所から、次の周を始める所まで(報酬・画面の切り替わりのぶんも入る)。負けたときは、負けた所まで
//   ms   … 周回が進んでいた時間(演奏中・休む画面・裏に回っている間は入らない)
//   seen … 画面が見えていた時間(進んでいない間も入る)
//   fast … 演奏のあとの追いつき・事件簿の3倍がかかった周。ふだんの速さではないので、最速には使わない
// 端末の時計でなく、開いてからの経過(performance.now)で数える。時計を進めても短くも長くもならない
const QUICK_LOOP_TIME_KEY = 'mh_quick_loop_time_v1';
const QUICK_LOOP_TIME_KEEP = 20;              // 難易度ごとに残す数(勝ち・負けそれぞれ。新しい順)
const QUICK_LOOP_TIME_MIN_MS = 1000;
const QUICK_LOOP_TIME_MAX_MS = 60 * 60 * 1000; // これより長い周は、置いたまま眠っていたなどと見て残さない
const quickLoopTimeMs = (value) => { const n = Number(value); return Number.isFinite(n) && n >= QUICK_LOOP_TIME_MIN_MS && n <= QUICK_LOOP_TIME_MAX_MS ? Math.round(n) : 0; };
const quickLoopTimeCount = (value) => { const n = Number(value); return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0; };
const quickLoopTimeRow = (row) => {
  const ms = quickLoopTimeMs(row?.ms);
  if (!ms) return null;
  const seen = Number(row.seen), at = Number(row.at), wave = Number(row.wave);
  return { ms, seen: Number.isFinite(seen) && seen >= ms ? Math.round(seen) : ms, at: Number.isFinite(at) && at > 0 ? Math.floor(at) : 0,
    ...(row.fast === true ? { fast: true } : {}), ...(Number.isInteger(wave) && wave >= 1 && wave <= 10 ? { wave } : {}) };
};
const quickLoopTimeRows = (rows) => (Array.isArray(rows) ? rows : []).map(quickLoopTimeRow).filter(Boolean).slice(0, QUICK_LOOP_TIME_KEEP);
// 無い・壊れている値は空にする。{ v, by: { <難易度>: { clear:[], lose:[], best, clears, loses } } }
const normalizeQuickLoopTime = (value) => {
  const by = {}, source = value && typeof value === 'object' && value.by && typeof value.by === 'object' && !Array.isArray(value.by) ? value.by : {};
  Object.keys(source).forEach((id) => {
    const row = source[id];
    if (!/^[A-Za-z]{1,20}$/.test(id) || !row || typeof row !== 'object') return;
    by[id] = { clear: quickLoopTimeRows(row.clear), lose: quickLoopTimeRows(row.lose), best: quickLoopTimeMs(row.best), clears: quickLoopTimeCount(row.clears), loses: quickLoopTimeCount(row.loses) };
  });
  return { v: 1, by };
};
const addQuickLoopTime = (value, difficultyId, result, row) => {
  const base = normalizeQuickLoopTime(value), next = quickLoopTimeRow(row), id = String(difficultyId || '');
  if (!next || !/^[A-Za-z]{1,20}$/.test(id) || (result !== 'clear' && result !== 'lose')) return base;
  const cur = base.by[id] || { clear: [], lose: [], best: 0, clears: 0, loses: 0 };
  const entry = { ...cur, [result]: [next, ...cur[result]].slice(0, QUICK_LOOP_TIME_KEEP) };
  if (result === 'clear') { entry.clears = cur.clears + 1; if (!next.fast && (!cur.best || next.ms < cur.best)) entry.best = next.ms; }
  else entry.loses = cur.loses + 1;
  return { v: 1, by: { ...base.by, [id]: entry } };
};
// 1周ぶんの時計。runId が違うラン(手で始めたバトルなど)の時間を混ぜない
const quickLoopClockStart = (runId, now, running, visible) => ({ runId, last: now, running: !!running, visible: !!visible, ms: 0, seen: 0, fast: false });
// ここまでの時間を足して、いまの様子(進んでいるか・見えているか)に切り替える
const quickLoopClockMark = (clock, now, running = clock?.running, visible = clock?.visible) => {
  if (!clock) return clock;
  const delta = Math.max(0, now - clock.last);
  if (clock.visible) { clock.seen += delta; if (clock.running) clock.ms += delta; }
  clock.last = now; clock.running = !!running; clock.visible = !!visible;
  return clock;
};
const quickLoopNow = () => (typeof performance !== 'undefined' && performance.now ? performance.now() : Date.now());
const quickLoopVisible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';
const quickLoopTimeMedian = (rows) => { const list = rows.map((row) => row.ms).sort((a, b) => a - b); if (!list.length) return 0; const mid = list.length >> 1; return list.length % 2 ? list[mid] : Math.round((list[mid - 1] + list[mid]) / 2); };

// DEBUG MENU だけの一覧
const QuickLoopTimeDebug = () => {
  const [data, setData] = useState(null);
  const read = async () => { try { setData(normalizeQuickLoopTime(await storeGet(QUICK_LOOP_TIME_KEY, null, false))); } catch (error) { setData(normalizeQuickLoopTime(null)); } };
  useEffect(() => { void read(); }, []);
  const sec = (ms) => (ms ? `${(ms / 1000).toFixed(1)}秒` : '—'), ids = data ? Object.keys(data.by) : [];
  return (
    <section data-quick-loop-time-debug className={SCREEN_PANEL_CLASS}>
      <div className="flex items-center justify-between gap-2"><h3 className="text-[13px] font-black">クイック1周の時間</h3><PlateButton thin onClick={() => { void read(); }}>読み直す</PlateButton></div>
      {ids.length === 0 && <p className="text-[11px] font-bold text-slate-300">まだ記録がありません(∞周回を1周すると残ります)</p>}
      {ids.map((id) => { const row = data.by[id], plain = row.clear.filter((x) => !x.fast); return (
        <div key={id} className="mt-2 border-t border-white/10 pt-2 text-[11px] font-bold leading-relaxed text-slate-200">
          <div className="text-[13px] font-black">{id}・勝ち {row.clears} / 負け {row.loses}</div>
          <div>真ん中 {sec(quickLoopTimeMedian(plain))}・最速 {sec(row.best)}(速回しでない {plain.length}周)</div>
          <div>勝ち: {row.clear.slice(0, 8).map((x) => `${sec(x.ms)}${x.seen > x.ms + 1000 ? `(見えていた ${sec(x.seen)})` : ''}${x.fast ? '速回し' : ''}`).join(' / ') || '—'}</div>
          <div>負け: {row.lose.slice(0, 8).map((x) => `${sec(x.ms)} W${x.wave || '?'}`).join(' / ') || '—'}</div>
        </div>); })}
    </section>
  );
};
