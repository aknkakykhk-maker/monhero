// ===== モンヒロ事件簿(常設・2026-12-22 社長「事件簿がコンテンツとしてのこって今後新しい事件を追加していく予定」) =====
// 一覧(CASEBOOK_CASES の並び)→ 事件1件のページ(あらすじ・読んだ記録・開く)→ 読む画面(openXmasNovel)。
// ここは表示だけで何も保存しない。読んだ記録は、読む画面の保存(事件ごと・xmasNovelKeyOf)を読む。
//
// 【事件を足すとき】CASEBOOK_CASES に1件足す。
//   id      … 半角英数と _(保存キー mh_case_<id>_* になる。出したあとは変えない)
//   openAt  … 開く時刻。それまでは一覧に出さない
//   script  … 台本(XMAS_NOVEL_SCRIPT と同じ形)を返す関数。1件目は事件簿の既定の台本
//   record  … 保存から「読んだ章・最後に読んだ所」を出す関数(無ければ記録の欄を出さない)
//   prologueId … 先に読めるお話(EVENT_REPLAYS の id)。無ければ出さない
const CASEBOOK_CASES = Object.freeze([
  Object.freeze({
    id: XMAS_NOVEL_CASE_FIRST, no: 1, openAt: XMAS_NOVEL_OPEN_AT, title: XMAS_NOVEL_GAME.sub, sub: XMAS_NOVEL_GAME.title,
    art: 'images/story-bg/xmas_snowfield_cliff.jpg', cast: 'images/events/xmas-novel-cast-shadows.webp',
    note: () => XMAS_STORY_SYNOPSIS, script: () => null, record: (save) => xmasStoryNovelRecord(save), Record: (props) => <XmasStoryRecord {...props} />,
    prologueId: 'xmas_story_00',
  }),
]);
const casebookCasesAt = (nowMs = Date.now()) => CASEBOOK_CASES.filter((c) => nowMs >= Date.parse(c.openAt));
const casebookCaseNo = (c) => `事件 ${String(c.no).padStart(2, '0')}`;

const CASEBOOK_CSS = `
.mh-cb{background:#0d0f12 linear-gradient(180deg,#1b1713 0,#0d0f12 46%);color:#e9dfc8}
.mh-cb-view{width:100%;max-width:620px;margin:0 auto;display:grid;gap:12px;padding:2px 0 18px}
.mh-cb-lead{margin:0;font-size:12px;font-weight:700;line-height:1.6;color:#b9af9b}
.mh-cb-case{position:relative;display:block;width:100%;min-height:188px;padding:0;overflow:hidden;border:1px solid #8d7440;border-radius:10px;background:#14161a;text-align:left;color:inherit;box-shadow:0 4px 0 #050607;touch-action:manipulation}
/* 事件が1件のあいだは札を大きく見せる(一覧の下を空けない) */
.mh-cb-list[data-one] .mh-cb-case{height:clamp(230px,56dvh,520px)}.mh-cb-list[data-one] .mh-cb-foot b{font-size:24px}.mh-cb-list[data-one] .mh-cb-foot small{font-size:13px}
.mh-cb-case:active{transform:translateY(3px);box-shadow:0 1px 0 #050607}
.mh-cb-case>img.bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;opacity:.72}
.mh-cb-case>img.cast{position:absolute;left:0;right:0;bottom:62px;width:100%;height:auto;max-height:62%;object-fit:contain;object-position:50% 100%}
.mh-cb-no{position:absolute;left:12px;top:12px;padding:4px 10px;border:1px solid #c9b27a;background:#14110dd9;color:#e8d5a0;font-size:12px;font-weight:900;letter-spacing:.12em}
.mh-cb-foot{position:absolute;inset:auto 0 0;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;min-height:62px;padding:9px 12px;border-top:1px solid #8d7440;background:#14110df2}
.mh-cb-foot b{display:block;font-size:18px;line-height:1.3}.mh-cb-foot small{display:block;font-size:11px;line-height:1.45;color:#b9af9b}
.mh-cb-state{flex:none;font-size:12px;font-weight:900;color:#e8d5a0}
.mh-cb-next{padding:14px 12px;border:1px solid #4a4336;border-radius:10px;text-align:center;font-size:12px;font-weight:700;color:#a59c87}
.mh-cb-hero{position:relative;height:clamp(120px,25dvh,220px);overflow:hidden;border:1px solid #8d7440;border-radius:10px;background:#14161a}
.mh-cb-hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%}.mh-cb-hero img+img{object-fit:contain;object-position:50% 100%}
.mh-cb-note{margin:0;font-size:13px;font-weight:700;line-height:1.75;color:#e2d9c4}
.mh-cb-go{display:grid;gap:8px}
@media(orientation:landscape) and (max-height:520px){
  .mh-cb-view{max-width:none}.mh-cb-file{grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start;column-gap:16px}
  .mh-cb-list{grid-template-columns:repeat(2,minmax(0,1fr))}.mh-cb-list>.mh-cb-lead{grid-column:1/-1}.mh-cb-next{align-self:stretch;display:grid;place-items:center}
  .mh-cb-hero{height:120px}.mh-cb-list[data-one] .mh-cb-case{height:clamp(170px,56dvh,240px)}
}
`;
const useCasebookCss = () => {
  useXmasEventCss();
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-casebook-css')) return;
    const el = document.createElement('style'); el.id = 'mh-casebook-css'; el.textContent = CASEBOOK_CSS; document.head.appendChild(el);
  }, []);
};
const casebookStateText = (rec) => (!rec ? '' : !rec.started ? 'まだ読んでいません' : rec.trueEnd ? '読み終えました' : '読みかけ');

// onReadPrologue(id) … お話(EVENT_REPLAYS)を開く。閉じるとここへ戻る
const CasebookScreen = ({ onClose, onReadPrologue = null }) => {
  useCasebookCss();
  const [sel, setSel] = useState('');
  const [saves, setSaves] = useState({});
  const [reading, setReading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const cases = casebookCasesAt();
  const one = cases.find((c) => c.id === sel) || null;
  useEffect(() => {
    let alive = true;
    const load = () => Promise.all(cases.map((c) => xmasNovelLoad(c.script() || undefined, c.id).then((sv) => [c.id, sv]).catch(() => [c.id, null])))
      .then((rows) => { if (alive) setSaves(Object.fromEntries(rows)); });
    void load();
    // 閉じる時の書き込みを待って、もう1度読む(イベントページの記録と同じ)
    const timer = version ? setTimeout(load, 600) : null;
    return () => { alive = false; if (timer) clearTimeout(timer); };
  }, [version]);
  const read = (c) => {
    if (reading) return;
    const ok = openXmasNovel({ caseId: c.id, script: c.script(), onClose: () => { setReading(false); setVersion((v) => v + 1); } });
    setReading(ok); setFailed(!ok);
  };
  const recOf = (c) => (saves[c.id] && typeof c.record === 'function' ? c.record(saves[c.id]) : null);
  return (
    <div data-mh-screen data-casebook={one ? 'file' : 'list'} className={`${SCREEN_SHELL_CLASS} mh-cb`}>
      <ScreenHead title={one ? one.title : 'モンヒロ事件簿'} onBack={one ? () => { setSel(''); setFailed(false); } : onClose} backLabel={one ? '事件の一覧へ戻る' : 'ホームへ戻る'} />
      <div className={SCREEN_LIST_CLASS} key={one ? one.id : 'list'}>
        {!one ? (
          <div className="mh-cb-view mh-cb-list" data-one={cases.length === 1 ? '' : undefined}>
            <p className="mh-cb-lead" style={JA_LABEL_STYLE}>{jaWrap('推理のノベルゲーム。事件を選んで読みます')}</p>
            {cases.map((c) => (
              <button key={c.id} type="button" className="mh-cb-case" data-casebook-case={c.id} onClick={() => setSel(c.id)} aria-label={`${casebookCaseNo(c)} ${c.title} ${casebookStateText(recOf(c))}`}>
                <img className="bg" src={c.art} alt="" draggable={false} />{c.cast && <img className="cast" src={c.cast} alt="" draggable={false} />}
                <span className="mh-cb-no mh-xmas-mincho">{casebookCaseNo(c)}</span>
                <span className="mh-cb-foot"><span className="min-w-0"><b className="mh-xmas-mincho">{c.title}</b><small>{c.sub}</small></span><span className="mh-cb-state">{casebookStateText(recOf(c))}</span></span>
              </button>
            ))}
            <div className="mh-cb-next mh-xmas-mincho" style={JA_LABEL_STYLE}>{jaWrap('新しい事件は、ここに増えていきます')}</div>
          </div>
        ) : (
          <div className="mh-cb-view mh-cb-file">
            <div className="grid gap-3">
              <div className="mh-cb-hero"><img src={one.art} alt="" draggable={false} />{one.cast && <img src={one.cast} alt="登場人物の影" draggable={false} />}<span className="mh-cb-no mh-xmas-mincho">{casebookCaseNo(one)}</span></div>
              <p className="mh-cb-note mh-xmas-mincho" style={JA_LABEL_STYLE}>{jaWrap(one.note())}</p>
            </div>
            <div className="grid gap-3">
              <div className="mh-cb-go">
                <PlateButton wide data-casebook-open={one.id} disabled={reading} onClick={() => read(one)}>{recOf(one) && recOf(one).last ? '続きを読む' : '事件簿を開く'}</PlateButton>
                {one.prologueId && typeof onReadPrologue === 'function' && <PlateButton thin wide data-casebook-prologue onClick={() => onReadPrologue(one.prologueId)}>序章を読む</PlateButton>}
              </div>
              {failed && <p role="alert" className="text-[12px] font-bold text-red-300">開けませんでした。もう1度お試しください。</p>}
              {saves[one.id] && one.Record && <one.Record save={saves[one.id]} />}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// ---- HOME の入口: イベントの帯の場所に置く札。クリスマスのイベントの札が終わったあとに出る ----
const HomeCasebookEntry = ({ onOpen }) => {
  const newest = casebookCasesAt().slice(-1)[0];
  if (!newest) return null;
  return (
    <button type="button" data-home-casebook className="relative block h-full w-full overflow-hidden rounded-xl border-2 border-[#8d7440] bg-[#14161a] p-0 text-left text-[#f3e9ca] active:translate-y-0.5" onClick={onOpen} aria-label="モンヒロ事件簿を開く">
      <img src={newest.art} alt="" draggable={false} className="absolute inset-0 h-full w-full object-cover" style={{ objectPosition: '50% 38%', opacity: .7 }} />
      {newest.cast && <img src={newest.cast} alt="" draggable={false} className="absolute bottom-0 right-0 h-full w-[62%] object-contain" style={{ objectPosition: '100% 100%' }} />}
      <span aria-hidden="true" className="absolute inset-0" style={{ background: 'linear-gradient(90deg,#14110df2 0 34%,#14110d88 56%,transparent 80%)' }} />
      <span className="absolute inset-y-0 left-3 flex flex-col justify-center" style={{ fontFamily: "'Hiragino Mincho ProN','Yu Mincho',serif" }}>
        <b className="whitespace-nowrap text-[17px] font-black leading-tight">モンヒロ事件簿</b>
        <small className="whitespace-nowrap text-[11px] font-bold text-[#cdbf9b]">推理のノベルゲーム</small>
      </span>
    </button>
  );
};
