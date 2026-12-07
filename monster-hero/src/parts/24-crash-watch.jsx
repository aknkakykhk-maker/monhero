// ==================== 落ちたときの記録(台帳 r1207-028 レイドで落ちる・社長の選択「直しを公開＋記録も作る」) ====================
// スマホでメモリが足りなくなってページごと落とされた瞬間には、ゲームのコードは動かない。そこで
//   ・遊んでいる間(画面が前に出ている間)は「開いている」と、いまの画面・時刻を端末に書き続ける
//   ・裏へ回った・閉じた・読み込み直した(visibilitychange hidden / pagehide)ときは「ふつうに離れた」と書き換える
//   ・次に起動したとき「開いている」のまま残っていたら、前回は前に出たまま終わった(落ちた)と見て、記録に足し、HOME で一度だけ知らせる
// ★保存は新しいキーだけ(CLAUDE.md ⑦)。既存のキーは読まない・書かない。読み込みは壊れた値でも既定値へ落とす
//   mh_crash_watch_v1 … いまの様子 { v:1, open, screen, mode, since, beat }(1つだけ・上書き)
//   mh_crash_log_v1   … 落ちた記録の一覧(新しい順・最大 CRASH_LOG_MAX 件){ at, screen, mode, playedSec, mem, device, seen }
// ★ゲームの数字・セーブデータ・ランキングには触れない。通信もしない(見るのは端末の中だけ)
const CRASH_WATCH_KEY = 'mh_crash_watch_v1';
const CRASH_LOG_KEY = 'mh_crash_log_v1';
const CRASH_LOG_MAX = 5;
const CRASH_WATCH_BEAT_MS = 15000;          // 前に出ている間、この間隔で時刻を書き直す
const CRASH_WATCH_STALE_MS = 6 * 3600000;   // これより古い「開いている」は数えない(端末の時計のずれ・何日も前の物)
const crashWatchRead = (key, fallback) => {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const v = JSON.parse(raw);
    return v == null ? fallback : v;
  } catch (e) { return fallback; }
};
const crashWatchWrite = (key, value) => { try { if (typeof localStorage !== 'undefined') localStorage.setItem(key, JSON.stringify(value)); } catch (e) {} };
const crashLogNormalize = (v) => (Array.isArray(v) ? v : []).filter((e) => e && typeof e === 'object' && Number.isFinite(Number(e.at)))
  .map((e) => ({ at: Number(e.at), screen: typeof e.screen === 'string' ? e.screen.slice(0, 40) : '', mode: typeof e.mode === 'string' ? e.mode.slice(0, 40) : '',
    playedSec: Number.isFinite(Number(e.playedSec)) ? Math.max(0, Math.round(Number(e.playedSec))) : 0,
    mem: Number.isFinite(Number(e.mem)) ? Math.round(Number(e.mem)) : null, device: typeof e.device === 'string' ? e.device.slice(0, 60) : '', seen: e.seen === true }))
  .slice(0, CRASH_LOG_MAX);
// 端末の種類(知らせの中に出して、テスターさんが送ってくれたときに分かるように)。名前と OS の版だけ
const crashWatchDevice = () => {
  try {
    const ua = String((typeof navigator !== 'undefined' && navigator.userAgent) || '');
    const ios = ua.match(/(iPhone|iPad|iPod).*?OS (\d+)[_.](\d+)/);
    if (ios) return `${ios[1]} iOS ${ios[2]}.${ios[3]}`;
    if (/Macintosh/.test(ua) && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 1) return 'iPad';
    const and = ua.match(/Android (\d+(?:\.\d+)?)/);
    if (and) return `Android ${and[1]}${/Chrome\/(\d+)/.test(ua) ? ` Chrome ${ua.match(/Chrome\/(\d+)/)[1]}` : ''}`;
    if (/Windows/.test(ua)) return 'Windows';
    if (/Mac OS X/.test(ua)) return 'Mac';
    return 'その他';
  } catch (e) { return 'その他'; }
};
// JS の使用メモリ(MB)。Chrome だけが教えてくれる。分からなければ null
const crashWatchMem = () => {
  try { const m = typeof performance !== 'undefined' && performance.memory; return m && Number.isFinite(m.usedJSHeapSize) ? Math.round(m.usedJSHeapSize / 1048576) : null; } catch (e) { return null; }
};
// 起動したときに1回だけ: 前回の「開いている」が残っていれば記録に足す。そのあと今回の分を書き始める
const CRASH_WATCH = (() => {
  const state = { screen: '', mode: '', since: Date.now(), open: true, mem: null };
  try {
    const prev = crashWatchRead(CRASH_WATCH_KEY, null);
    const beat = prev && Number(prev.beat);
    if (prev && typeof prev === 'object' && prev.open === true && Number.isFinite(beat) && Date.now() - beat >= 0 && Date.now() - beat < CRASH_WATCH_STALE_MS) {
      const since = Number(prev.since);
      const log = crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, []));
      log.unshift({ at: beat, screen: typeof prev.screen === 'string' ? prev.screen : '', mode: typeof prev.mode === 'string' ? prev.mode : '',
        playedSec: Number.isFinite(since) ? Math.max(0, Math.round((beat - since) / 1000)) : 0,
        mem: Number.isFinite(Number(prev.mem)) ? Number(prev.mem) : null, device: crashWatchDevice(), seen: false });
      crashWatchWrite(CRASH_LOG_KEY, crashLogNormalize(log));
    }
  } catch (e) {}
  const save = () => crashWatchWrite(CRASH_WATCH_KEY, { v: 1, open: state.open, screen: state.screen, mode: state.mode, since: state.since, beat: Date.now(), mem: state.mem });
  const visible = () => typeof document === 'undefined' || document.visibilityState !== 'hidden';
  state.open = visible();
  save();
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => { state.open = visible(); save(); });
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => { state.open = false; save(); });
    window.addEventListener('pageshow', () => { state.open = visible(); save(); });
    const beat = setInterval(() => { if (!state.open) return; state.mem = crashWatchMem(); save(); }, CRASH_WATCH_BEAT_MS);
    // 検査の中(node)では、この繰り返しがプロセスを抜けさせないので unref する(10-core.jsx と同じ扱い)
    if (beat && typeof beat.unref === 'function') beat.unref();
  }
  return {
    // いまの画面を書く(App が画面の変わるたびに呼ぶ)
    note: (screen, mode) => {
      const s = String(screen || ''), m = String(mode || '');
      if (s === state.screen && m === state.mode) return;
      state.screen = s; state.mode = m; state.mem = crashWatchMem();
      if (state.open) save();
    },
    // まだ知らせていない記録(新しい順)
    unseen: () => crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, [])).filter((e) => !e.seen),
    // 知らせた印を付ける(記録は残す)
    markSeen: () => crashWatchWrite(CRASH_LOG_KEY, crashLogNormalize(crashWatchRead(CRASH_LOG_KEY, [])).map((e) => ({ ...e, seen: true }))),
  };
})();
// 画面の名前(知らせに出す言葉)
const crashWatchScreenLabel = (screen, mode) => {
  if (screen === 'BATTLE') {
    if (mode === BATTLE_MODE_RAID_JACK_A) return 'レイドバトルの戦い';
    if (mode === BATTLE_MODE_RAID_JACK_B) return 'グランドスラムの戦い';
    return 'モンヒロバトルの戦い';
  }
  if (/^RHYTHM/.test(screen)) return 'モンヒロビート';
  if (/^CARD_/.test(screen)) return 'MFバトルカード';
  if (/^RAID/.test(screen) || /XMAS/.test(screen)) return 'イベントの画面';
  if (/SUCCESS|MONSUC/.test(screen)) return 'モンヒロサクセス';
  if (screen === 'HOME') return 'HOME';
  return 'ゲームの画面';
};
const crashWatchTimeText = (ms) => {
  try { const d = new Date(ms); const p = (n) => String(n).padStart(2, '0'); return `${d.getMonth() + 1}/${d.getDate()} ${p(d.getHours())}:${p(d.getMinutes())}`; } catch (e) { return ''; }
};
// App の一番上に置く部品。画面が変わるたびに記録へ書き、HOME に来たら前回落ちた記録を一度だけ知らせる
const CrashWatchNotice = ({ screen, mode }) => {
  React.useEffect(() => { CRASH_WATCH.note(screen, mode); }, [screen, mode]);
  const [list, setList] = React.useState(null);
  React.useEffect(() => {
    if (screen !== 'HOME' || list) return;
    const t = setTimeout(() => { const u = CRASH_WATCH.unseen(); if (u.length) setList(u); }, 1200);
    return () => clearTimeout(t);
  }, [screen, list]);
  if (!list || !list.length || screen !== 'HOME') return null;
  const last = list[0];
  const close = () => { CRASH_WATCH.markSeen(); setList([]); };
  return (
    <ModalFrame label="前回のプレイが途中で終わりました" onClose={close} border="border-sky-400/70" zIndex={MODAL_Z.dialog}>
      <div data-crash-notice className="space-y-3 text-white">
        <p className="text-[16px] font-black leading-snug" style={JA_WRAP_STYLE}>{jaWrap(`前回、${crashWatchScreenLabel(last.screen, last.mode)}の途中でゲームが終わってしまったようです`)}</p>
        <p className="text-[13px] leading-relaxed text-slate-300" style={JA_WRAP_STYLE}>{jaWrap('スマホのメモリが足りなくなると、ゲームが閉じられることがあります。ほかのアプリを閉じてから遊ぶと起きにくくなります。')}</p>
        <div className="rounded-2xl bg-slate-900 p-3 text-[12px] leading-relaxed text-slate-200">
          {list.slice(0, 3).map((e, i) => (
            <div key={i} data-crash-entry className={i ? 'mt-2 border-t border-white/10 pt-2' : ''}>
              <div className="font-black">{crashWatchTimeText(e.at)}ごろ・{crashWatchScreenLabel(e.screen, e.mode)}</div>
              <div className="text-slate-400">遊んでいた時間 約{Math.max(1, Math.round(e.playedSec / 60))}分{e.mem != null ? `・メモリ ${e.mem}MB` : ''}・{e.device}</div>
            </div>
          ))}
        </div>
        <p className="text-[12px] leading-relaxed text-slate-400" style={JA_WRAP_STYLE}>{jaWrap('何度も起きるときは、この画面を撮って知らせてもらえると直す手がかりになります。')}</p>
        <button type="button" data-crash-notice-close className="min-h-[44px] w-full rounded-xl bg-slate-700 text-[14px] font-black text-white" onClick={close}>閉じる</button>
      </div>
    </ModalFrame>
  );
};
