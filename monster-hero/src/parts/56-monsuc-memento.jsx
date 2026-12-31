// ==================== モンサク: 季節の行事の記念の品(2026-12-31 社長「飾りとして残す」) ====================
// 効き目(大成功の確率など)は、もらった育成の中だけ(芯の s.ev.mem と表 MEMENTO)。品は育成が終わっても残り、モンサクの最初の画面に飾る。
// 保存: 新しいキー mh_monsuc_memento_v1 = { v:1, got:{ 品の id: もらった回数 }, by:{ 品の id: 最後に数えた育成の id } }(足すだけ。ほかのキーは触らない)
//   ・読めない値・無い値は、空として扱う。知らない id(新しい版で足した品)も消さずに書き戻す
//   ・同じ育成では1回しか数えない(開き直し・おまかせ育成の結果を何度見ても増えない)。mh_ で始まるので、引き継ぎ(data/mhsave-backup.js)で一緒に移る
//   ・書く直前に端末の中身を読み直して足す(2つの窓で育てても、前の品は消えない)。読めなかった時は書かない
//   msxMemoKeep(育成の id, 品の id の並び) … もらった品を足す(書けなくても遊びは止めない)/ useMsxMemoKeep(育成) … 育成の中の品を残す(おまかせ育成のぶんも)
//   MsxSeaMem … 育成のホームの飾り(この育成で効いている品) / MsxMemHome … モンサクの最初の画面の飾りと「記念の品」の窓
const MSX_MEMO_KEY = 'mh_monsuc_memento_v1';
const MSX_MEMO_MAX = 200;
const MSX_MEMO_LOOK = Object.freeze({ xmas1: Object.freeze({ art: 'images/success/season/xmas/ornament.webp', from: '1年目の12月「雪の夜のプレゼント」' }), xmas2: Object.freeze({ art: 'images/success/season/xmas/kinen-xmas2.webp', from: '2年目の12月「プレゼントつかみどり」' }), hw1: Object.freeze({ art: 'images/success/season/hw/charm1.webp', from: '1年目の10月「かぼちゃのランタン」' }), hw2: Object.freeze({ art: 'images/success/season/hw/charm2.webp', from: '2年目の10月「おばけとかくれんぼ」' }), hw3: Object.freeze({ art: 'images/success/season/hw/charm3.webp', from: '3年目の10月「お菓子の宝さがし」' }) });
const msxMemoId = (k) => typeof k === 'string' && k.length <= 32 && /^[a-z][a-z0-9_]*$/.test(k);
const msxMemoNorm = (raw) => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}; const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {}); const got = {}; const by = {};
  Object.entries(obj(o.got)).slice(0, MSX_MEMO_MAX).forEach(([k, n]) => { const c = typeof n === 'number' && Number.isFinite(n) ? Math.min(9999, Math.floor(n)) : 0; if (msxMemoId(k) && c >= 1) got[k] = c; });
  Object.entries(obj(o.by)).slice(0, MSX_MEMO_MAX).forEach(([k, id]) => { if (got[k] && typeof id === 'string' && id.length <= 64) by[k] = id; });
  return { ...o, v: Number.isInteger(o.v) && o.v > 1 ? o.v : 1, got, by }; // 新しい版が足した項目は、そのまま書き戻す
};
// 足した後の形。変わらなければ同じ物を返す
const msxMemoAdd = (memo, runId, ids) => {
  const add = (Array.isArray(ids) ? ids : []).filter((k) => msxMemoId(k) && memo.by[k] !== runId); if (typeof runId !== 'string' || !runId || !add.length) return memo;
  const got = { ...memo.got }; const by = { ...memo.by }; [...new Set(add)].forEach((k) => { got[k] = Math.min(9999, (got[k] || 0) + 1); by[k] = runId; }); return { ...memo, got, by };
};
let msxMemoCache = null; let msxMemoChain = Promise.resolve(); const msxMemoDone = new Set(); const msxMemoSubs = new Set();
const msxMemoTell = () => msxMemoSubs.forEach((f) => { try { f((n) => n + 1); } catch (e) { /* 消えた画面 */ } });
// 端末の中身を読む。{ ok, raw }。ok:false は「無い」のではなく「読めなかった」(壊れている・保存の場所が開かない)で、このときは書かない
const MSX_MEMO_NONE = {};
const msxMemoRead = async () => {
  try {
    const raw = await storeGet(MSX_MEMO_KEY, MSX_MEMO_NONE); if (raw === null) return { ok: true, raw: null };
    if (raw !== MSX_MEMO_NONE) return typeof raw === 'object' && !Array.isArray(raw) ? { ok: true, raw } : { ok: false };
    return { ok: typeof saveReadState === 'function' && (await saveReadState(MSX_MEMO_KEY)) === 'none', raw: null };
  } catch (e) { return { ok: false }; }
};
// 読む・書くは、この画面の中では1つずつ。ほかの窓とは Web Locks で順番にする(使えない端末でも、書く直前に読み直すので前の品は残る)
const msxMemoTurn = (fn) => { const work = () => (typeof navigator !== 'undefined' && navigator.locks && typeof navigator.locks.request === 'function' ? navigator.locks.request(MSX_MEMO_KEY, fn) : fn()); const p = msxMemoChain.then(work).catch(() => false); msxMemoChain = p; return p; };
const msxMemoLoad = () => msxMemoTurn(async () => { const r = await msxMemoRead(); if (r.ok || !msxMemoCache) { msxMemoCache = msxMemoNorm(r.ok ? r.raw : null); msxMemoTell(); } return msxMemoCache; });
const msxMemoKeep = (runId, ids) => {
  const want = (Array.isArray(ids) ? ids : []).filter((k) => !msxMemoDone.has(`${runId}|${k}`)); if (!want.length) return Promise.resolve(false); // もう書けた分は、読み直しもしない
  return msxMemoTurn(async () => {
    const r = await msxMemoRead(); if (!r.ok) return false; // 読めなかった: 空で書くと前の品が消えるので、書かずに次の機会を待つ
    const now = msxMemoNorm(r.raw); const next = msxMemoAdd(now, runId, want); const ok = next === now || (typeof storeSet === 'function' && (await storeSet(MSX_MEMO_KEY, next)) !== false);
    if (ok) want.forEach((k) => msxMemoDone.add(`${runId}|${k}`)); msxMemoCache = next; msxMemoTell(); return ok && next !== now;
  });
};
// 育成の中の品(s.ev.mem)を、どの画面からでも残す。おまかせ育成(育成のホームを通らずに終わる)・行事の途中で閉じた時・書けなかった時の拾い直し。MonheroSuccessScreen が呼ぶ
const useMsxMemoKeep = (s) => { const id = s && typeof s.id === 'string' ? s.id : ''; const sig = s && s.ev && Array.isArray(s.ev.mem) ? s.ev.mem.join('|') : ''; const turn = s ? s.turn : 0; React.useEffect(() => { if (id && sig) msxMemoKeep(id, sig.split('|')); }, [id, sig, turn]); };
const useMsxMemo = () => { const [, tick] = React.useState(0); React.useEffect(() => { msxMemoSubs.add(tick); msxMemoLoad(); return () => { msxMemoSubs.delete(tick); }; }, []); return msxMemoCache || msxMemoNorm(null); };
const msxMemoTable = () => (msxSuc && msxSuc.SUC && msxSuc.SUC.events && msxSuc.SUC.events.MEMENTO) || {};

// 窓はモンサクのほかの窓と同じ木の板(.msx の中へ出す。場面の中に閉じ込めない)
function MsxMemoSheet({ title, onClose, children }) {
  const at = typeof document !== 'undefined' ? document.querySelector('.msx') : null;
  const node = <div className="msx-ov msx-fade" onClick={onClose} role="dialog" aria-label={title} data-msx-memo-sheet><div className="msx-sheet" onClick={(e) => e.stopPropagation()}><div className="msx-memo-ttl">{title}</div>{children}<button type="button" className="msx-btn sub" onClick={onClose}>閉じる</button></div></div>;
  return at && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, at) : node;
}
// 育成のホーム: この育成で効いている品。押すと効き目
function MsxSeaMem({ s }) {
  const [open, setOpen] = React.useState(null); const M = msxMemoTable(); const list = s && s.ev && Array.isArray(s.ev.mem) ? s.ev.mem.filter((k) => M[k] && MSX_MEMO_LOOK[k]) : [];
  if (!list.length) return null;
  return <><style>{MSX_MEM_CSS}</style>{list.map((k) => <button type="button" key={k} className="msx-mem" aria-label={M[k].name} onClick={() => setOpen(k)} data-msx-mem={k}><img src={MSX_MEMO_LOOK[k].art} alt="" draggable={false}/></button>)}
    {open ? <MsxMemoSheet title={M[open].name} onClose={() => setOpen(null)}><div className="msx-memo-one"><img src={MSX_MEMO_LOOK[open].art} alt=""/><b>{msxMemoFx(M[open])}</b><small>この育成が終わるまで効く</small></div></MsxMemoSheet> : null}</>;
}
// モンサクの最初の画面: これまでにもらった品を、場面の上の端から下げる。押すと「記念の品」の窓
function MsxMemHome() {
  const memo = useMsxMemo(); const [open, setOpen] = React.useState(false); const M = msxMemoTable(); const list = Object.keys(MSX_MEMO_LOOK).filter((k) => memo.got[k] && M[k]);
  if (!list.length) return null;
  return <><style>{MSX_MEM_CSS}</style><button type="button" className="msx-memo-hang" onClick={() => setOpen(true)} aria-label="記念の品" data-msx-memo-home={list.length}>{list.slice(-4).map((k, i) => <span key={k} style={{ '--i': i }}><img src={MSX_MEMO_LOOK[k].art} alt="" draggable={false}/></span>)}</button>
    {open ? <MsxMemoSheet title="記念の品" onClose={() => setOpen(false)}><div className="msx-memo-list">{list.map((k) => <div key={k} className="msx-memo-one" data-msx-memo={k}><img src={MSX_MEMO_LOOK[k].art} alt=""/><b>{M[k].name}</b><small>{MSX_MEMO_LOOK[k].from}</small>{memo.got[k] > 1 ? <small>もらった回数 {memo.got[k]}回</small> : null}</div>)}</div></MsxMemoSheet> : null}</>;
}
const MSX_MEM_CSS = `
.msx .msx-mem{flex:none;pointer-events:auto;margin:-2px 0 0 4px;padding:0;border:0;background:none;box-shadow:none;width:44px;height:54px;min-height:0;transform-origin:50% 0;animation:msxMem 2.4s ease-in-out infinite alternate}.msx .msx-mem img{width:100%;height:100%;object-fit:contain}
@keyframes msxMem{from{rotate:-7deg}to{rotate:7deg}}
.msx .v-scene.hm .msx-memo-hang{position:absolute;right:10px;top:0;z-index:4;display:flex;gap:2px;margin:0;padding:0;border:0;background:none;box-shadow:none;min-width:48px;min-height:48px}
.msx-memo-hang>span{position:relative;display:block;width:46px;padding-top:calc(16px + var(--i)*9px);transform-origin:50% 0;animation:msxMem 2.6s calc(var(--i)*-.7s) ease-in-out infinite alternate}.msx-memo-hang>span::before{content:'';position:absolute;left:50%;top:0;width:2px;height:calc(20px + var(--i)*9px);margin-left:-1px;background:#e9c46a}.msx-memo-hang img{position:relative;display:block;width:46px;height:56px;object-fit:contain}
.msx-memo-ttl{font-size:16px;font-weight:900;text-align:center}.msx-memo-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;max-height:56vh;overflow:auto}.msx-memo-one{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}.msx-memo-one img{height:min(170px,38vh);max-width:100%;object-fit:contain}.msx-memo-one b{font-size:16px;font-weight:900}.msx-memo-one small{font-size:11px;font-weight:700}
@media (prefers-reduced-motion:reduce){.msx .msx-mem,.msx-memo-hang>span{animation:none}}
`;
