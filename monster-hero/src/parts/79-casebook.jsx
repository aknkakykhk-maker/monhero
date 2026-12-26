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
//   special … いま特別編の入口を出すか(無ければ出さない)
//   人物調書・綴じた結末などの入口は、読む画面の目次(xmasNovelPages)をそのまま並べる。事件ごとに書かなくてよい
const CASEBOOK_CASES = Object.freeze([
  Object.freeze({
    id: XMAS_NOVEL_CASE_FIRST, no: 1, openAt: XMAS_NOVEL_OPEN_AT, title: XMAS_NOVEL_GAME.sub, sub: XMAS_NOVEL_GAME.title,
    art: 'images/story-bg/xmas_snowfield_cliff.jpg', cast: 'images/events/xmas-novel-cast-shadows.webp',
    note: () => XMAS_STORY_SYNOPSIS, script: () => null, record: (save) => xmasStoryNovelRecord(save), Record: (props) => <XmasStoryRecord {...props} />,
    prologueId: 'xmas_story_00',
    // 特別編は、イベントの期間が終わったら「イベント回想」から読む(r1222-041)
    special: () => XMAS_SPECIAL_OPEN && xmasEventPageOpenAt(Date.now()),
  }),
]);
const casebookCasesAt = (nowMs = Date.now()) => CASEBOOK_CASES.filter((c) => nowMs >= Date.parse(c.openAt));
const casebookCaseNo = (c) => `事件 ${String(c.no).padStart(2, '0')}`;

// 置き方と大きさ。色と材料(革・箔・紙の束)は 79-casebook-skin.jsx。ホームの看板(.mh-cb-sign)だけは、ホームの看板と同じ木の額縁
const CASEBOOK_CSS = `
.mh-cb{background:#1c2b25 linear-gradient(180deg,#22362e 0,#17241f 70%);color:#fff3d6}
.mh-cb.mh-screen-shell{padding-bottom:0}
.mh-cb>.mh-screen-head{margin:-16px -16px 12px;padding:7px 12px;background:#10251f;border-bottom:2px solid #e3c27a;box-shadow:0 3px 0 #0007}
.mh-cb>.mh-screen-head h2{font-style:normal;color:#fff3d6}
.mh-cb>.mh-screen-head button{min-height:44px;margin:0 4px 0 0;padding:0 12px 0 8px;color:#fff3d6;background:#254539;border:1.5px solid #e3c27a;border-radius:10px;box-shadow:0 3px 0 #07130f}
.mh-cb .mhg-plate.thin{--pl-face:#2c5145;--pl-face2:#254539;--pl-edge:#e3c27a;--pl-under:#0a1612;--pl-ink:#fff6dc}
.mh-cb-view{width:100%;max-width:620px;margin:0 auto;display:grid;gap:12px;padding:2px 2px 18px}
.mh-cb-lead{margin:0;font-size:13px;font-weight:700;line-height:1.5;color:#cfe0d2}
/* 木の額縁(ホームの看板と同じ木の色) */
.mh-cb-wood{box-sizing:border-box;border:1px solid #d3af78;border-radius:12px 12px 9px 9px;background:#6d553c;box-shadow:inset 0 2px #ead0a255,0 4px #463926,0 5px 6px #14231fb7}
.mh-cb-case{position:relative;display:block;width:100%;height:200px;padding:0;text-align:left;color:#fff3cd;touch-action:manipulation}
.mh-cb-case:active{transform:translateY(3px);box-shadow:inset 0 1px #ead0a255,0 1px #463926}
.mh-cb-pic{position:absolute;inset:6px 6px 74px;overflow:hidden;border-radius:7px 7px 2px 2px;background:#343e33}
.mh-cb-pic img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%}
.mh-cb-pic img+img{object-fit:contain;object-position:50% 100%}
.mh-cb-no{position:absolute;left:0;top:0;padding:5px 12px;border-radius:0 0 8px;background:#10251fee;color:#ffd96a;font-size:12px;font-weight:900;letter-spacing:.06em}
.mh-cb-foot{position:absolute;inset:auto 6px 6px;height:66px;box-sizing:border-box;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px;padding:0 14px;border-top:1px solid #ead4a2aa;border-radius:0 0 5px 5px;background:#4a352a}
.mh-cb-foot b{display:block;font-size:18px;line-height:1.3}.mh-cb-foot small{display:block;font-size:12px;line-height:1.45;color:#f0dcae}
.mh-cb-state{flex:none;font-size:13px;font-weight:900;color:#ffd96a}
/* 事件が1件のあいだは札を大きく見せる(一覧の下を空けない) */
.mh-cb-list[data-one] .mh-cb-case{height:clamp(240px,60dvh,560px)}.mh-cb-list[data-one] .mh-cb-foot b{font-size:23px}
.mh-cb-next{padding:14px 12px;border:1px solid #3f5c4d;border-radius:10px;background:#1b352d;text-align:center;font-size:12px;font-weight:700;color:#cfe0d2}
.mh-cb-hero{position:relative;height:clamp(130px,26dvh,230px)}.mh-cb-hero .mh-cb-pic{inset:6px}
.mh-cb-note{margin:0;font-size:14px;font-weight:700;line-height:1.7;color:#fff3d6}
.mh-cb-go{display:grid;gap:8px}
.mh-cb-pages{--hr-red:#6d0b12;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px 8px}
.mh-cb-page{position:relative;display:flex;align-items:center;gap:8px;min-width:0;min-height:52px;padding:6px 10px;text-align:left;color:#fff6dc;border:1px solid #e3c27a;border-radius:12px;background:#254539;box-shadow:0 3px 0 #0a1612;touch-action:manipulation}
.mh-cb-page:active:not(:disabled){transform:translateY(2px);box-shadow:0 1px 0 #0a1612}
.mh-cb-page:disabled{color:#a9bbae;border-color:#3f5c4d;background:#1b352d;box-shadow:none}
.mh-cb-page>.t{flex:1;min-width:0}.mh-cb-page b{display:block;font-size:13px;line-height:1.35;white-space:nowrap}
.mh-cb-page small{display:block;font-size:11px;font-weight:700;line-height:1.35;color:#cfe0d2}.mh-cb-page:disabled small{color:#a9bbae}
.mh-cb-page i{flex:none;font-style:normal;font-size:13px;font-weight:900;color:#ffd96a;white-space:nowrap}
.mh-cb-page.big{min-height:64px}.mh-cb-page.big b{font-size:16px}
.mh-cb-page.wide{grid-column:1/-1}.mh-cb-more{display:grid;gap:12px;align-content:start}
@media(max-width:355px){.mh-cb-list[data-one] .mh-cb-foot b{font-size:18px;white-space:nowrap}.mh-cb-page{padding-inline:8px;gap:4px}.mh-cb-page.big b{font-size:13px}}
.mh-cb .mh-xmas-paper{border:1.5px solid #3f5c4d;background:#1b352d;color:#fff3d6}
/* 横の低い画面: 見出しを上の1段にして、下を2列で使い切る(左の列を空けない) */
@media(orientation:landscape) and (max-height:520px){
  .mh-cb.mh-screen-shell[data-mh-screen]{display:flex!important;flex-direction:column!important}
  .mh-cb.mh-screen-shell>.mh-screen-head{margin-bottom:8px;padding-block:4px}
  .mh-cb.mh-screen-shell>.mh-scroll{width:100%}
  .mh-cb-view{max-width:none;gap:10px 14px;padding-bottom:12px}
  .mh-cb-file{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto 1fr;align-items:start}
  .mh-cb-file>:nth-child(2){grid-column:2;grid-row:1/3}.mh-cb-more{grid-column:1;grid-row:2}
  .mh-cb-list{grid-template-columns:repeat(2,minmax(0,1fr))}.mh-cb-list>.mh-cb-lead{display:none}
  .mh-cb-list[data-one]{grid-template-columns:minmax(0,2.4fr) minmax(0,1fr)}
  .mh-cb-list .mh-cb-case,.mh-cb-list[data-one] .mh-cb-case{height:clamp(190px,calc(var(--mh-vh, 100svh) - 92px),330px)}
  .mh-cb[data-nav] .mh-cb-list.mh-cb-view .mh-cb-case{height:clamp(160px,calc(var(--mh-vh, 100svh) - 140px),330px)}
  .mh-cb-next{display:grid;place-items:center}
  .mh-cb-hero{height:clamp(110px,38dvh,170px)}
}
/* ---- ホームの看板(新しいホームの「モンヒロ事件簿」の看板と同じ絵・同じ形) ---- */
.mh-cb-sign{position:relative;isolation:isolate;display:block;box-sizing:border-box;width:124px;height:calc(100% - 5px);padding:0;border:1px solid #d3af78;border-radius:10px 10px 7px 7px;background:#6d553c;box-shadow:inset 0 2px #ead0a255,0 3px #463926;color:#fff3cd;touch-action:manipulation}
.mh-home-v2 .mh-home-band-slide>button.mh-cb-sign{width:128px;height:calc(100% - 5px)!important}
.mh-cb-sign:active{transform:translateY(3px);box-shadow:inset 0 1px #ead0a255}
.mh-cb-sign>span{position:absolute;pointer-events:none}
.mh-cb-sign>.land{inset:4px 4px 29px;overflow:hidden;border-radius:7px 7px 2px 2px;background:#343e33}
.mh-cb-sign>.land img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 40%}
.mh-cb-sign>.cast{z-index:2;inset:1px 5px 29px;display:flex;justify-content:center}.mh-cb-sign>.cast img{width:86%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 1px 1px #231c2760)}
.mh-cb-sign>.name{z-index:3;inset:auto 4px 4px;height:25px;display:flex;align-items:center;justify-content:center;border-radius:0 0 4px 4px;border-top:1px solid #ead4a2aa;background:#4a352a;white-space:nowrap}
.mh-cb-sign small{font-size:11px;font-weight:800;color:#f0dcae;letter-spacing:.06em}.mh-cb-sign b{font-size:16px;font-weight:950;letter-spacing:-.05em}
`;
const useCasebookCss = () => {
  useXmasEventCss(); useCasebookSkin();
  useEffect(() => {
    if (typeof document === 'undefined' || document.getElementById('mh-casebook-css')) return;
    const el = document.createElement('style'); el.id = 'mh-casebook-css'; el.textContent = CASEBOOK_CSS; document.head.appendChild(el);
  }, []);
};
const casebookStateText = (rec) => (!rec ? '' : !rec.started ? 'まだ読んでいません' : rec.trueEnd ? '読み終えました' : '読みかけ');

// onReadPrologue(id) … お話(EVENT_REPLAYS)を開く。閉じるとここへ戻る
// onHomeRefreshNavigate … 新しいホームの時だけ、下に共通メニューを出す(画面の骨組みの外。読んでいるあいだは出さない)
// 事件のページに並べる頁。主役の3つ(人物調書・綴じた結末・ほかの探偵たち)を大きく、残りを小さく
const CASEBOOK_PAGE_ORDER = Object.freeze(['profile', 'endings', 'ranking', 'map', 'floor', 'deaths', 'bookmarks']);
const CasebookPages = ({ script, save, disabled, onOpen }) => {
  useXmasNovelCss(); // 背表紙の印(XmasNovelSpine)の見た目
  const pages = xmasNovelPages({ script, save });
  return (
    <section className="mh-cb-pages" data-casebook-pages aria-label="事件の資料">
      {CASEBOOK_PAGE_ORDER.map((key) => pages.find((p) => p.key === key)).filter(Boolean).map((p, i) => (
        <button key={p.key} type="button" data-casebook-page={p.key} disabled={disabled || !!p.off} onClick={() => onOpen(p.key)}
          className={`mh-cb-page${i < 3 ? ' big' : ''}${i === 0 ? ' wide' : ''}`}>
          <span className="t"><b>{p.label}</b><small style={JA_LABEL_STYLE}>{jaWrap(p.off ? p.offHint : p.sub)}</small></span>
          {!p.off && p.cnt ? <i>{p.cnt}</i> : null}{p.spine ? <XmasNovelSpine {...p.spine} /> : null}
        </button>
      ))}
    </section>
  );
};
const CasebookScreen = ({ onClose, onReadPrologue = null, onHomeRefreshNavigate = null, onSpecialBgm = null }) => {
  useCasebookCss();
  const [special, setSpecial] = useState(false);
  const [bookmark, setBookmark] = useState(null); // 特別編のしおり(読むだけ)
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
  const specialOn = !!(one && typeof one.special === 'function' && one.special());
  useEffect(() => {
    if (!specialOn || special) return undefined;
    let alive = true;
    xmasReadBookmark().then((b) => { if (alive) setBookmark(b); }).catch(() => { if (alive) setBookmark(null); });
    return () => { alive = false; };
  }, [specialOn, special]);
  // page: 直接開く頁(xmasNovelPages の key)。'continue' は続きから。無ければ事件簿の表紙(起動画面)
  const read = (c, page = '') => {
    if (reading) return;
    const ok = openXmasNovel({ caseId: c.id, script: c.script(), page, onClose: () => { setReading(false); setVersion((v) => v + 1); } });
    setReading(ok); setFailed(!ok);
  };
  const recOf = (c) => (saves[c.id] && typeof c.record === 'function' ? c.record(saves[c.id]) : null);
  return (<>
    <div data-mh-screen data-casebook={one ? 'file' : 'list'} data-nav={typeof onHomeRefreshNavigate === 'function' ? '' : undefined} className={`${SCREEN_SHELL_CLASS} mh-cb`}>
      <ScreenHead title={one ? one.title : 'モンヒロ事件簿'} onBack={one ? () => { setSel(''); setFailed(false); } : onClose} backLabel={one ? '事件の一覧へ戻る' : 'ホームへ戻る'} />
      <div className={SCREEN_LIST_CLASS} key={one ? one.id : 'list'}>
        {!one ? (
          <div className="mh-cb-view mh-cb-list" data-one={cases.length === 1 ? '' : undefined}>
            <p className="mh-cb-lead" style={JA_LABEL_STYLE}>{jaWrap('推理のノベルゲーム。事件を選んで読みます')}</p>
            {cases.map((c) => (
              <button key={c.id} type="button" className="mh-cb-wood mh-cb-case" data-casebook-case={c.id} onClick={() => setSel(c.id)} aria-label={`${casebookCaseNo(c)} ${c.title} ${casebookStateText(recOf(c))}`}>
                <span className="mh-cb-pic"><img src={c.art} alt="" draggable={false} />{c.cast && <img src={c.cast} alt="" draggable={false} />}<span className="mh-cb-no">{casebookCaseNo(c)}</span></span>
                <span className="mh-cb-foot"><span className="min-w-0"><b>{c.title}</b><small>{c.sub}</small></span><span className="mh-cb-state">{casebookStateText(recOf(c))}</span></span>
              </button>
            ))}
            <div className="mh-cb-next" style={JA_LABEL_STYLE}>{jaWrap('新しい事件は、ここに増えていきます')}</div>
          </div>
        ) : (
          <div className="mh-cb-view mh-cb-file">
            <div className="grid gap-3">
              <div className="mh-cb-wood mh-cb-hero"><span className="mh-cb-pic"><img src={one.art} alt="" draggable={false} />{one.cast && <img src={one.cast} alt="登場人物の影" draggable={false} />}<span className="mh-cb-no">{casebookCaseNo(one)}</span></span></div>
              <p className="mh-cb-note" style={JA_LABEL_STYLE}>{jaWrap(one.note())}</p>
            </div>
            <div className="grid gap-3">
              <div className="mh-cb-go">
                {recOf(one) && recOf(one).last ? <>
                  <PlateButton wide data-casebook-open={one.id} disabled={reading} onClick={() => read(one, 'continue')}>続きを読む ▶</PlateButton>
                  <PlateButton thin wide data-casebook-cover disabled={reading} onClick={() => read(one)}>表紙を開く(はじめから)</PlateButton>
                </> : <PlateButton wide data-casebook-open={one.id} disabled={reading} onClick={() => read(one)}>事件簿を開く</PlateButton>}
              </div>
              {failed && <p role="alert" className="text-[12px] font-bold text-red-300">開けませんでした。もう1度お試しください。</p>}
              {saves[one.id] && <CasebookPages script={one.script()} save={saves[one.id]} disabled={reading} onOpen={(key) => read(one, key)} />}
            </div>
            <div className="mh-cb-more">
              {specialOn && <XmasSpecialEntryCard bookmark={bookmark} newPart={null} onOpen={() => setSpecial(true)} />}
              {saves[one.id] && one.Record && <one.Record save={saves[one.id]} />}
              {one.prologueId && typeof onReadPrologue === 'function' && <PlateButton thin wide data-casebook-prologue onClick={() => onReadPrologue(one.prologueId)}>序章を読む</PlateButton>}
            </div>
          </div>
        )}
      </div>
    </div>
    {special && <XmasSpecial backTo="事件簿" onSpecialBgm={onSpecialBgm} onClose={() => setSpecial(false)} />}
    {!reading && !special && typeof HomeRefreshNav === 'function' && typeof onHomeRefreshNavigate === 'function' && <HomeRefreshNav onNavigate={onHomeRefreshNavigate}/>}
  </>);
};

// ---- いまの HOME の入口: イベントの帯の場所に置く看板。クリスマスのイベントの札が終わったあとに出る ----
//  絵・題字・形は新しいホームの看板(HomeRefreshSign kind="case")と同じ。新しいホームへ替わっても同じ物に見えるように
const HomeCasebookEntry = ({ onOpen }) => {
  useCasebookCss();
  return (
    <button type="button" data-home-casebook className="mh-cb-sign" onClick={onOpen} aria-label="モンヒロ事件簿を開く">
      <span className="land" aria-hidden="true"><img src="images/home-refresh/home/case-scene.webp" alt="" draggable={false} /></span>
      <span className="cast" aria-hidden="true"><img src="images/home-refresh/home/sorashido-case.webp" alt="" draggable={false} /></span>
      <span className="name" aria-hidden="true"><small>モンヒロ</small><b>事件簿</b></span>
    </button>
  );
};
