// 遊びごとのプレイ時間の見た目(2027-01-02 社長 r1226-883・884)。自分の「記録」とフレンドのプロフィールで同じ部品を使う
//   数と並びは 17-playtime-content.jsx の playtimeContentView。1番遊んだ遊びを大きく、残りは2列の小さい札
const PLAYTIME_UI_CSS = `
.pt{margin:0 8px 16px}.pt-sum{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 14px;margin:2px 1px 10px;color:#cdd8cb;font-size:11px;font-weight:700;line-height:1.6}.pt-sum b{margin-left:5px;color:#fff6dc;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
.pt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px 8px}
.pt-c{position:relative;isolation:isolate;display:flex;min-width:0;min-height:62px;flex-direction:column;justify-content:flex-end;overflow:hidden;padding:6px 9px 9px;border-radius:9px;background:#1b2c26;box-shadow:0 0 0 1.5px #0a0d0c,0 0 0 3px #6f857a,0 0 0 4.5px #0a0d0c}
.pt-c>.bg{position:absolute;z-index:-2;inset:0;width:100%;height:100%;max-width:none;object-fit:cover}.pt-c>.cut{position:absolute;z-index:-2;right:-6px;top:50%;width:auto;height:112%;max-width:none;transform:translateY(-50%)}
.pt-c::before{content:"";position:absolute;z-index:-1;inset:0;background:linear-gradient(90deg,#0a1512f0 0 34%,#0a1512a6 62%,#0a151230)}
.pt-c b{overflow:hidden;color:#fff6dc;font-size:13px;font-weight:900;line-height:1.35;text-shadow:0 1px 2px #000;white-space:nowrap}
.pt-c strong{color:#ffd96a;font-size:16px;font-weight:900;line-height:1.25;font-variant-numeric:tabular-nums;text-shadow:0 1px 2px #000;white-space:nowrap}
.pt-c>i{position:absolute;left:0;right:0;bottom:0;height:4px;background:#050a08cc}.pt-c>i::before{content:"";display:block;width:calc(var(--v)*100%);height:100%;background:#ffd96a}
.pt-c.none{background:#121c18}.pt-c.none>:is(.bg,.cut){filter:grayscale(1) brightness(.45)}.pt-c.none b{color:#a9b6ae}.pt-c.none strong{color:#93a299}
.pt-c.top{grid-column:1/-1;min-height:118px;margin-bottom:3px;padding:10px 13px 15px;box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c}.pt-c.top b{font-size:16px}.pt-c.top strong{font-size:27px;line-height:1.2}.pt-c.top>small{color:#ffe9a0;font-size:11px;font-weight:900;text-shadow:0 1px 2px #000}.pt-c.top>i{height:6px}.pt-c.top>.cut{right:6%}
.pt-c.wide{grid-column:1/-1}
.pt-before{display:flex;min-height:36px;align-items:center;justify-content:space-between;gap:8px;margin-top:11px;padding:4px 10px;border-radius:7px;background:linear-gradient(#0b1512,#16241f);box-shadow:inset 0 1px 3px #000,0 0 0 1px #47574f;color:#cdd8cb;font-size:11px;font-weight:700}.pt-before b{color:#fff6dc;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}
.pt-show{margin-top:12px}.pt-show p{margin-top:5px;color:#cdd8cb;font-size:11px;font-weight:700;line-height:1.5}
@media(max-width:359px){.pt-c{padding-inline:7px}.pt-c:not(.top) b{font-size:11px}.pt-c:not(.top) strong{font-size:13px}}
@media(orientation:landscape) and (max-height:600px){.pt-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.pt-c.top{min-height:96px}.pt-c.wide{grid-column:auto}}
`;
// 1枚の札。まだ遊んでいない遊びも、同じ場所に「―」で出す
const PlaytimeContentCard = ({ row, share, top = false, wide = false }) => {
  const [src, pos] = (PLAYTIME_CONTENTS.find((x) => x.id === row.id) || {}).art || [], none = !(row.ms > 0);
  return <div data-playtime-content={row.id} className={`pt-c${top ? ' top' : ''}${wide ? ' wide' : ''}${none ? ' none' : ''}`}>
    {src && (pos ? <PlaytimeContentArt src={src} pos={pos} size={top || wide ? 420 : 240}/> : <img className="cut" src={src} alt="" draggable={false} loading="lazy"/>)}
    {top && <small>1番遊んだ遊び</small>}
    <b>{row.label}</b><strong>{none ? '―' : formatPlaytime(row.ms)}</strong><i aria-hidden="true" style={{ '--v': share }}/>
  </div>;
};
const PlaytimeContentArt = ({ src, pos, size }) => { const url = useRfbSmall(src, size); return url ? <img className="bg" src={url} alt="" draggable={false} style={{ objectPosition: pos }}/> : null; };
// view … playtimeContentView の返り値 / children … 上の1行(今日・遊んだ日など)と、下の切り替え
function PlaytimeContents({ view, head = null, foot = null }) {
  const played = view.list.filter((row) => row.ms > 0), top = played.length && view.list[0].ms > 0 ? view.list[0] : null, rest = view.list.filter((row) => row !== top);
  const most = Math.max(1, ...view.list.map((row) => row.ms)), day = playtimeContentDayText(view.since);
  return <section data-playtime-contents className="pt"><style>{PLAYTIME_UI_CSS}</style>
    {head}
    <div className="pt-grid">
      {top && <PlaytimeContentCard row={top} share={top.ms / most} top/>}
      {rest.map((row, i) => <PlaytimeContentCard key={row.id} row={row} share={row.ms / most} wide={rest.length % 2 === 1 && i === rest.length - 1}/>)}
    </div>
    {view.before >= 60000 && <p data-playtime-before className="pt-before"><span>{day ? `${day}より前` : 'これまでの分'}</span><b>{formatPlaytime(view.before)}</b></p>}
    {foot}
  </section>;
}
// 「遊びごとのプレイ時間をフレンドに見せる」。サーバーに控えるので、2台のどちらで切っても切れる
//   on … true / false / 'unknown'(切り替えの途中で返事が無くなり、どちらか分からない。入とも切とも言い切らない) / null(まだ読めていない。出さない)
//   onChange(true / false) … 切り替えて、本当の状態を返す / onChange(null) … 今の状態を読み直す
function PlaytimeShowSetting({ on, onChange }) {
  const [busy, setBusy] = React.useState(false), [fail, setFail] = React.useState(false);
  const unknown = on === 'unknown';
  if (typeof on !== 'boolean' && !unknown) return null;
  const flip = async (next) => { if (busy) return; setBusy(true); setFail(false); const now = await onChange(next); setBusy(false); setFail(next !== null && typeof now === 'boolean' && now !== next); };
  return <div data-playtime-show={unknown ? 'unknown' : on ? 'on' : 'off'} className="pt-show">
    {unknown ? <><PlateButton thin disabled={busy} onClick={() => flip(null)} style={{ width: '100%' }}>もう1度確かめる</PlateButton><p role="alert" style={JA_WRAP_STYLE}>{jaWrap('フレンドに見せているか、いまは分かりません。通信を確かめてください。')}</p></>
      : <LampToggle on={on} onChange={flip} disabled={busy} label="フレンドに見せる" style={{ width: '100%' }}/>}
    {fail && <p role="alert">切り替えられませんでした。通信を確かめてください。</p>}</div>;
}
