// ===== 「保存できていません」の知らせ(どの画面にも出る。60-app.jsx の storageTroubleNotice が並べる) =====
// ★「戻る」と主のボタンを隠さない(2026-12-27)。前は説明を全部出していて、縦で199px・横で150pxの高さがあり、見出しごと隠していた
//   ・知らせは低い帯だけ。くわしい説明は、文を押すと出る窓に置く
//   ・置く高さは、画面の「戻る」の下から順に、押す物へ重ならない所を測って決める(画面ごとに見出しの高さが違うため)
const STORAGE_TROUBLE_BACK = '[data-mh-back],[data-msx-back]';
const STORAGE_TROUBLE_MAIN = '.mhg-plate:not(.thin),.mh-button-primary,.go,[data-alu-go]';
const storageTroubleIsBack = (el) => {
  const name = String(el.getAttribute('aria-label') || el.textContent || '').trim();
  return el.matches(STORAGE_TROUBLE_BACK) || /^[←‹]|^戻る|へ戻る$|^閉じる$/.test(name);
};
// 画面の押す物 rects([{ top, bottom, left, right, back, main }])と帯の大きさから、置く所 { left, top } を決める(計算だけ。検査からも呼ぶ)
const storageTroublePlace = (rects, box, view, now = null) => {
  const big = (left, top) => rects.some((r) => (r.back || r.main) && Math.min(r.right, left + box.width) > Math.max(r.left, left) && Math.min(r.bottom, top + box.height) > Math.max(r.top, top));
  const cost = (left, top) => rects.reduce((sum, r) => {
    const w = Math.min(r.right, left + box.width) - Math.max(r.left, left), h = Math.min(r.bottom, top + box.height) - Math.max(r.top, top);
    return w > 0 && h > 0 ? sum + (r.back || r.main ? 1e6 : 0) + w * h : sum;
  }, 0);
  const last = Math.max(view.top, view.bottom - box.height), lastLeft = Math.max(view.left, view.right - box.width);
  // 上のほうにある「戻る」の行(見出し)より下から始める。右の時刻なども一緒に避けられる
  const head = rects.filter((r) => r.back && r.top < view.top + 90 && r.bottom < last).reduce((max, r) => Math.max(max, r.bottom + 6), view.top);
  // いまの所で大事な物を隠していなければ動かさない(一覧を送るたびに動くと読めない)
  if (now && now.top >= head && now.top <= last && now.left <= lastLeft && !big(now.left, now.top)) return now;
  const lefts = [(view.left + lastLeft) / 2, lastLeft, view.left].map(Math.round).filter((x, i, all) => all.indexOf(x) === i);
  let best = null, bestCost = Infinity;
  for (let top = head; top <= last; top += 4) for (const left of lefts) {
    const c = cost(left, top) + (top - head) * 8; // 同じくらいなら上・真ん中へ
    if (c < bestCost) { best = { left, top }; bestCost = c; }
  }
  return best || { left: lefts[0], top: view.top };
};
const storageTroubleRects = (self) => {
  const out = [];
  for (const el of document.querySelectorAll('button,a[href],[role="button"]')) {
    if (self.contains(el)) continue;
    const r = quickGuideRectOf(el);
    if (!(r.width > 8 && r.height > 8)) continue;
    const back = storageTroubleIsBack(el);
    out.push({ top: r.top, bottom: r.top + r.height, left: r.left, right: r.left + r.width, back, main: !back && !el.disabled && el.matches(STORAGE_TROUBLE_MAIN) });
  }
  return out;
};
function StorageTroubleNotice({ trouble, screen, onCompact, onClose }) {
  const ref = useRef(null);
  const [at, setAt] = useState(null); // 置く所。測るまでは見せない
  const [more, setMore] = useState(false);
  React.useLayoutEffect(() => {
    let now = null;
    const place = () => {
      const self = ref.current;
      if (!self) return;
      const r = quickGuideRectOf(self), v = quickGuideView(), css = getComputedStyle(self);
      const pad = (name) => (parseFloat(css[name]) || 0) + 4;
      const next = storageTroublePlace(storageTroubleRects(self), { width: r.width, height: r.height }, {
        top: Math.max(8, pad('scrollMarginTop')), bottom: v.h - Math.max(8, pad('scrollMarginBottom')), left: Math.max(12, pad('scrollMarginLeft')), right: v.w - Math.max(12, pad('scrollMarginRight')) }, now);
      if (next !== now) { now = next; setAt(next); }
    };
    place();
    // 画面の中身はあとから並ぶ物もあるので、出ているあいだだけ見直す
    const timer = setInterval(place, 600);
    window.addEventListener('resize', place);
    return () => { clearInterval(timer); window.removeEventListener('resize', place); };
  }, [screen, trouble]);
  // scrollMargin は、切り欠きの大きさを数で読むための物(見た目には出ない)
  return (<>
    <div ref={ref} aria-live="assertive" role="alert" data-storage-trouble className="fixed"
      style={{ left: at ? at.left : 0, top: at ? at.top : 0, visibility: at ? 'visible' : 'hidden', width: 'min(440px, calc(100% - 24px))', scrollMargin: 'var(--mh-sa-top) var(--mh-sa-right) var(--mh-sa-bottom) var(--mh-sa-left)', zIndex: 2147483647 }}>
      <div className="flex items-center gap-2 rounded-2xl border border-red-300 bg-red-950 py-1.5 pl-3 pr-1.5 shadow-[0_4px_0_rgba(0,0,0,0.5)]">
        <button type="button" data-storage-trouble-more aria-label={`${trouble.text}。くわしく見る`} onClick={() => setMore(true)} className="min-h-[44px] min-w-0 flex-1 text-left active:translate-y-px">
          <span style={JA_WRAP_STYLE} className="block text-[13px] font-black leading-snug text-red-50">{jaWrap(trouble.text)}</span>
          <span className="block text-[11px] font-bold leading-snug text-red-200 underline">くわしく</span>
        </button>
        <button type="button" data-storage-trouble-compact onClick={onCompact} className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border border-red-200 bg-red-700 px-3 text-[13px] font-black text-red-50 shadow-[0_2px_0_rgba(0,0,0,0.5)] active:translate-y-px">空きを作る</button>
        <button type="button" aria-label="この知らせを閉じる" onClick={onClose} className="flex min-h-[44px] w-11 shrink-0 items-center justify-center rounded-xl text-[16px] font-black text-red-100 active:translate-y-px">✕</button>
      </div>
    </div>
    {more && <ModalSheet title="保存できていません" label="保存できていない時の説明" onClose={() => setMore(false)} zIndex={2147483647} dataProps={{ 'data-storage-trouble-sheet': 'true' }}
      footer={(
        <PlateRow className="w-full">
          <PlateButton thin wide onClick={() => setMore(false)}>閉じる</PlateButton>
          <PlateButton wide data-storage-trouble-sheet-compact onClick={() => { setMore(false); onCompact(); }}>空きを作る</PlateButton>
        </PlateRow>
      )}>
      <p style={JA_WRAP_STYLE} className="text-[13px] font-bold leading-relaxed">{jaWrap(trouble.text)}</p>
      <p style={JA_WRAP_STYLE} className="mt-2 text-[13px] font-bold leading-relaxed">{jaWrap('このまま遊んでも、経験値やダイヤが端末に残りません。「空きを作る」で古い記録を整理するか、ゲームを開き直してください。')}</p>
      <p style={JA_WRAP_STYLE} className="mt-2 text-[13px] font-bold leading-relaxed">{jaWrap('心配なときは、設定の「データ引き継ぎ」で書き出しておくと安心です。')}</p>
      {trouble.detail ? <p className="mt-2 text-[11px] leading-relaxed text-[var(--mh-muted)] [overflow-wrap:anywhere]">{trouble.detail}</p> : null}
    </ModalSheet>}
  </>);
}
