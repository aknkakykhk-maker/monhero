// ==== 更新履歴・ヘルプの本文を、開いた時に読む(2026-12-24 r1223-389) ====
// 起動で読むのは小さい一覧(data/changelog-list.js・help-list.js)だけ。本文(…-body.js)は、窓を開いた時に1回だけ読む。
//   分けるのは tools/split-late-text.js(人が書くのは今までどおり data/changelog.js と help.js)。
//   一覧には既読の印・日付・題・助手の告知がそろっているので、未読の数や告知は本文を読まなくても決まる。
//   検査などで元の changelog.js・help.js を読んだ時は、ファイルの名前(…_BODY_FILE)が無いので、初めから全部ある物として動く。
const LATE_TEXT = (() => {
  const FILES = {
    changelog: typeof CHANGELOG_BODY_FILE === 'string' ? CHANGELOG_BODY_FILE : '',
    help: typeof HELP_BODY_FILE === 'string' ? HELP_BODY_FILE : '',
  };
  const TIMEOUT_MS = 20000;
  const st = {}, watchers = new Set(), ready = {};
  for (const kind of Object.keys(FILES)) st[kind] = { state: FILES[kind] ? 'idle' : 'ready', data: null, tries: 0 };
  const tell = () => { for (const f of [...watchers]) { try { f(); } catch (e) { /* 描けなくても読めた事は変わらない */ } } };
  // 読めたら true。何度呼んでも、読んでいる途中・読めた後は読み直さない。失敗した後に呼ぶと、もう1度取りに行く
  const load = (kind) => {
    const s = st[kind];
    if (!s || s.state === 'loading' || s.state === 'ready') return;
    s.state = 'loading'; s.tries += 1;
    const el = document.createElement('script');
    let timer = 0;
    const end = () => {
      clearTimeout(timer);
      if (s.state === 'ready') return;
      const got = window.__mhLateText && window.__mhLateText[kind];
      if (got && typeof got === 'object') { s.data = got; delete window.__mhLateText[kind]; s.state = 'ready'; try { if (ready[kind]) ready[kind](got); } catch (e) { /* 下の画面は本文なしで出る */ } }
      else s.state = 'failed';
      tell();
    };
    timer = setTimeout(end, TIMEOUT_MS);
    el.onload = end; el.onerror = end;
    // 2回目からは &retry= を付け、端末にためた物を通さずに取り直す(sw.js の決まり)
    el.src = FILES[kind] + (s.tries > 1 ? `&retry=${Date.now()}` : '');
    document.head.appendChild(el);
    tell();
  };
  // 圏外でも開けるよう、HOME で落ち着いた後に1回だけ取っておく(端末のキャッシュに入れるだけで、メモリには広げない)
  let warmed = false;
  const warm = () => {
    if (warmed || typeof fetch !== 'function') return;
    warmed = true;
    for (const kind of Object.keys(FILES)) if (st[kind].state === 'idle') fetch(FILES[kind], { credentials: 'same-origin', priority: 'low' }).then(res => res.blob()).catch(() => {});
  };
  return Object.freeze({ load, warm, state: kind => (st[kind] ? st[kind].state : 'ready'), data: kind => (st[kind] ? st[kind].data : null),
    whenReady: (kind, f) => { ready[kind] = f; }, watch: f => { watchers.add(f); return () => watchers.delete(f); } });
})();
// 読み込みの様子が変わったら描き直す
const useLateText = (kind) => {
  const redraw = useState(0)[1];
  useEffect(() => LATE_TEXT.watch(() => redraw(n => n + 1)), []);
  return LATE_TEXT.state(kind);
};
// 本文の場所に出す印。読んでいる間は「読み込み中…」(すぐ読めた時にちらつかないよう、少し待ってから)、読めなければやり直しのボタン
const LateTextNote = ({ kind }) => {
  const state = useLateText(kind);
  const [slow, setSlow] = useState(false);
  useEffect(() => { if (state === 'idle') LATE_TEXT.load(kind); }, [kind, state]);
  useEffect(() => { const id = setTimeout(() => setSlow(true), 200); return () => clearTimeout(id); }, []);
  if (state === 'failed' || state === 'ready') return (
    <div data-late-text={kind} data-late-text-state="failed" role="alert" style={{ padding: '12px 4px', textAlign: 'center', fontSize: 12, fontWeight: 700, lineHeight: 1.6 }}>
      <p style={{ margin: '0 0 8px' }}>{state === 'ready' ? 'この項目の本文が見つかりませんでした。' : '本文を読み込めませんでした。'}</p>
      {state === 'failed' && <button type="button" data-late-text-retry onClick={() => LATE_TEXT.load(kind)} className="mhg-plate thin"><span>もう一度読み込む</span></button>}
    </div>);
  return <p data-late-text={kind} data-late-text-state="loading" role="status" style={{ margin: 0, padding: '12px 4px', textAlign: 'center', fontSize: 12, fontWeight: 700, visibility: slow ? 'visible' : 'hidden' }}>読み込み中…</p>;
};
// 更新履歴の項目の本文。まだ読めていなければ null(その間は LateTextNote を出す)
const changelogItemsOf = (entry) => {
  if (Array.isArray(entry?.items)) return entry.items;
  const got = LATE_TEXT.data('changelog');
  return got && entry && Array.isArray(got[entry.id]) ? got[entry.id] : null;
};
