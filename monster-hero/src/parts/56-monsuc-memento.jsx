// ==================== モンサク: 季節の行事の記念の品(2026-12-31 社長「飾りとして残す」) ====================
// 効き目(大成功の確率など)は、もらった育成の中だけ(芯の s.ev.mem と表 MEMENTO)。品は育成が終わっても残り、モンサクの最初の画面に飾る。
// 保存: 新しいキー mh_monsuc_memento_v1 = { v:1, got:{ 品の id: もらった回数 }, by:{ 品の id: 最後に数えた育成の id } }(足すだけ。ほかのキーは触らない)
//   ・読めない値・無い値は、空として扱う。知らない id(新しい版で足した品)も消さずに書き戻す
//   ・同じ育成では1回しか数えない(開き直し・おまかせ育成の結果を何度見ても増えない)。mh_ で始まるので、引き継ぎ(data/mhsave-backup.js)で一緒に移る
//   ・書く直前に端末の中身を読み直して足す(2つの窓で育てても、前の品は消えない)。読めなかった時は書かない
//   msxMemoKeep(育成の id, 品の id の並び) … もらった品を足す(書けなくても遊びは止めない)/ useMsxMemoKeep(育成) … 育成の中の品を残す(おまかせ育成のぶんも)
//   MsxSeaMem … 育成のホームの小さな棚(この育成で効いている品) / MsxMemHome … モンサクの最初の画面の小さな棚。押すと MsxMemShelf
//   MsxMemShelf … 記念の品の棚(7つの行事 × 3年。社長 r1226-720)。まだの所は空の台座。棚と品の絵は images/success/season/kinen(番号19・PR #11362)
const MSX_MEMO_KEY = 'mh_monsuc_memento_v1';
const MSX_MEMO_MAX = 200;
const MSX_MEMO_LOOK = Object.freeze({ xmas1: Object.freeze({ art: 'images/success/season/kinen/kinen-xmas1.webp', from: '1年目の12月「雪の夜のプレゼント」' }), xmas2: Object.freeze({ art: 'images/success/season/kinen/kinen-xmas2.webp', from: '2年目の12月「プレゼントつかみどり」' }), xmas3: Object.freeze({ art: 'images/success/season/kinen/kinen-xmas3.webp', from: '3年目の12月「そりすべりの丘」' }), hana1: Object.freeze({ art: 'images/success/season/kinen/kinen-hanami1.webp', from: '1年目の4月「花びらあつめ」' }), hana2: Object.freeze({ art: 'images/success/season/kinen/kinen-hanami2.webp', from: '2年目の4月「ごちそう重箱」' }), hana3: Object.freeze({ art: 'images/success/season/kinen/kinen-hanami3.webp', from: '3年目の4月「夜桜ちょうちん」' }), natsu1: Object.freeze({ art: 'images/success/season/kinen/kinen-natsu1.webp', from: '1年目の8月「金魚すくい」' }), natsu2: Object.freeze({ art: 'images/success/season/kinen/kinen-natsu2.webp', from: '2年目の8月「たるの力くらべ」' }), natsu3: Object.freeze({ art: 'images/success/season/kinen/kinen-natsu3.webp', from: '3年目の8月「花火の夜」' }), hw1: Object.freeze({ art: 'images/success/season/kinen/kinen-halloween1.webp', from: '1年目の10月「かぼちゃのランタン」' }), hw2: Object.freeze({ art: 'images/success/season/kinen/kinen-halloween2.webp', from: '2年目の10月「おばけとかくれんぼ」' }), hw3: Object.freeze({ art: 'images/success/season/kinen/kinen-halloween3.webp', from: '3年目の10月「お菓子の宝さがし」' }) });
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
// 棚の並び(上から)。まだ作っていない行事の品は、芯の表 MEMENTO に足すまで「これから」と出る
const MSX_SHELF = Object.freeze([['クリスマス', 'xmas'], ['バレンタイン', 'val'], ['花見', 'hana'], ['七夕', 'tana'], ['夏祭り', 'natsu'], ['ハロウィン', 'hw'], ['お正月', 'sho']].map(([name, k]) => Object.freeze({ name, ids: Object.freeze([1, 2, 3].map((y) => `${k}${y}`)) })));
const MSX_SHELF_ART = Object.freeze({ tate: 'images/success/season/kinen/kinen-shelf-tate.webp', mini: 'images/success/season/kinen/kinen-shelf-mini.webp', base: 'images/success/season/kinen/kinen-base.webp', title: 'images/success/season/kinen/title-kinen.webp', plate: 'images/success/season/kinen/nameplate.webp' });
// 縦の棚の絵(1170×2532)の中の、3列と7段の真ん中・板の字の高さ。品の絵は 270×270
const MSX_SHELF_X = [235, 585, 935]; const MSX_SHELF_Y = (i) => 400 + 324 * i; const msxPc = (v, n) => `${Math.round((v / n) * 1e4) / 100}%`;
function MsxMemPic({ id, small = false }) { const L = MSX_MEMO_LOOK[id]; return <img src={L ? L.art : MSX_SHELF_ART.base} alt="" draggable={false} className={small ? 's' : undefined}/>; }
// 1つの品の窓: 大きな絵・名前・どの行事でもらうか・効き目・もらった回数。まだの品は空の台座と、もらえる行事だけ
function MsxMemOne({ id, n, note, onClose }) {
  const M = msxMemoTable()[id]; const L = MSX_MEMO_LOOK[id]; const got = n > 0;
  return <MsxMemoSheet title={got ? M.name : 'まだ持っていない品'} onClose={onClose}><div className="msx-memo-one" data-msx-memo={id}><MsxMemPic id={got ? id : ''}/>{got ? <b>{msxMemoFx(M)}</b> : null}<small>{got ? L.from : `${L.from}でもらえる`}</small>{got ? <small>{note || `効き目は、もらった育成の間だけ${n > 1 ? `・もらった回数 ${n}回` : ''}`}</small> : null}</div></MsxMemoSheet>;
}
// 育成のホーム: この育成で効いている品を、小さな棚に4つまで置く。押すと全部の効き目
function MsxSeaMem({ s }) {
  const [open, setOpen] = React.useState(false); const M = msxMemoTable(); const list = s && s.ev && Array.isArray(s.ev.mem) ? s.ev.mem.filter((k) => M[k] && MSX_MEMO_LOOK[k]) : [];
  if (!list.length) return null;
  return <><style>{MSX_MEM_CSS}</style><button type="button" className="msx-mem" aria-label={`記念の品 ${list.map((k) => M[k].name).join('・')}`} onClick={() => setOpen(true)} data-msx-mem={list.join(' ')}>{list.slice(-4).map((k) => <MsxMemPic key={k} id={k}/>)}<i/></button>
    {open ? <MsxMemoSheet title="この育成で効いている品" onClose={() => setOpen(false)}><div className="msx-memo-list">{list.map((k) => <div key={k} className="msx-memo-one" data-msx-memo={k}><MsxMemPic id={k}/><b>{M[k].name}</b><small>{msxMemoFx(M[k])}</small></div>)}</div></MsxMemoSheet> : null}</>;
}
// 記念の品の棚。場面いっぱいの縦の棚で、背の低い画面では上下に送る
function MsxMemShelf({ memo, onClose }) {
  const [one, setOne] = React.useState(''); const M = msxMemoTable(); const at = typeof document !== 'undefined' ? document.querySelector('.msx') : null; const can = (k) => !!(M[k] && MSX_MEMO_LOOK[k]); const all = MSX_SHELF.flatMap((r) => r.ids).filter(can); const n = all.filter((k) => memo.got[k]).length;
  React.useEffect(() => { if (n && typeof SuccessSound !== 'undefined' && SuccessSound.seFile) { const t = setTimeout(() => SuccessSound.seFile('audio/se-x-festival-shelf.mp3', { now: true }), 260); return () => clearTimeout(t); } return undefined; }, []);
  let i = 0; const node = <div className="msx-shelf" role="dialog" aria-label="記念の品の棚" data-msx-shelf={n}><style>{MSX_MEM_CSS}</style>
    <MsxHd back="棚を閉じる" onBack={onClose} title={`あつめた品 ${n}/${all.length}`}/>
    <div className="sc"><div className="bd"><img className="fr" src={MSX_SHELF_ART.tate} alt="" draggable={false}/><img className="tt" src={MSX_SHELF_ART.title} alt="記念の品" draggable={false}/>
      {MSX_SHELF.map((r, y) => { const any = r.ids.some(can); return <React.Fragment key={r.name}>
        {r.ids.map((k, x) => { const ok = can(k); const got = ok && memo.got[k] > 0; const st = { left: msxPc(MSX_SHELF_X[x] - 135, 1170), top: msxPc(MSX_SHELF_Y(y) - 135, 2532) }; if (!ok) return <span key={k} className="it no" style={st} data-msx-shelf-no={k}><MsxMemPic id=""/>{any ? <small>これから</small> : null}</span>; if (got) i += 1;
          return <button type="button" key={k} className={`it${got ? ' got' : ''}`} style={{ ...st, '--i': i }} onClick={() => setOne(k)} aria-label={got ? M[k].name : `${r.name} ${x + 1}年目 まだ持っていない`} data-msx-shelf-it={k}><MsxMemPic id={got ? k : ''}/></button>; })}
        <span className={`nm${any ? '' : ' no'}`} style={{ top: msxPc(MSX_SHELF_Y(y) + (y === 6 ? 141 : 152), 2532) }}>{r.name}{any ? null : <small>これから</small>}</span></React.Fragment>; })}
    </div></div>{one ? <MsxMemOne id={one} n={memo.got[one] || 0} onClose={() => setOne('')}/> : null}</div>;
  return at && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, at) : node;
}
// モンサクの最初の画面: 場面の額のすぐ下の、小さな棚。持っている品を5つまで置き、残りは空の台座。押すと棚が開く
function MsxMemHome() {
  const memo = useMsxMemo(); const [open, setOpen] = React.useState(false); const M = msxMemoTable(); const list = MSX_SHELF.flatMap((r) => r.ids).filter((k) => memo.got[k] && M[k] && MSX_MEMO_LOOK[k]);
  if (!list.length && !(typeof msxSeasonOn === 'function' && msxSeasonOn())) return null; const five = list.slice(-5); while (five.length < 5) five.push('');
  return <><style>{MSX_MEM_CSS}</style><button type="button" className="msx-memo-mini" onClick={() => setOpen(true)} aria-label="記念の品の棚を開く" data-msx-memo-home={list.length}><img className="fr" src={MSX_SHELF_ART.mini} alt="" draggable={false}/>{five.map((k, i) => <span key={i} style={{ left: msxPc(252 + 338 * i - 125, 1856) }}><MsxMemPic id={k}/></span>)}<b>記念の品の棚 ▶</b></button>
    {open ? <MsxMemShelf memo={memo} onClose={() => setOpen(false)}/> : null}</>;
}
const MSX_MEM_CSS = `
.msx .msx-mem{position:relative;flex:none;pointer-events:auto;display:flex;margin:0 0 0 4px;padding:0 5px 9px;border:0;background:none;box-shadow:none;min-width:48px;min-height:52px}.msx .msx-mem img{position:relative;z-index:1;width:44px;height:44px;margin:0 -3px -3px;object-fit:contain}
.msx .msx-mem>i{position:absolute;left:0;right:0;bottom:2px;height:11px;border-radius:3px;background:linear-gradient(#ffd98a 0 2px,#d98f2e 2px 6px,#a8621a 6px);box-shadow:0 0 0 1px #5a2c0a,0 3px 4px #0007}
.msx .msx-memo-mini{position:relative;flex:none;display:block;width:100%;aspect-ratio:1856/335;margin:0;padding:0;border:0;background:none;box-shadow:0 4px 5px #0008;min-height:0;overflow:visible}.msx .msx-memo-mini .fr{position:absolute;inset:0;width:100%;height:100%}
.msx .msx-memo-mini span{position:absolute;top:1.5%;width:13.47%;aspect-ratio:1}.msx .msx-memo-mini span img{display:block;width:100%;height:100%;object-fit:contain}
.msx .msx-memo-mini b{position:absolute;left:50%;bottom:-3px;transform:translateX(-50%);height:21px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;padding:0 16px;background:url(${MSX_SHELF_ART.plate}) center/100% 100%;font-size:12px;line-height:1;font-weight:900;color:#fff3cf;text-shadow:0 1px 2px #1a0800;white-space:nowrap}.msx .msx-memo-mini:active{transform:translateY(2px)}
.msx.v3.kit .v-hm-refresh.v-body:has(.msx-memo-mini) .v-scene.hm{height:clamp(158px,calc(var(--mh-vh) - 605px),340px)}
.msx .msx-shelf{position:absolute;inset:0;z-index:39;display:flex;flex-direction:column;background:#1d0f06}.msx .msx-shelf .v-hd{flex:none}
.msx .msx-shelf .sc{flex:1;min-height:0;overflow:auto;overflow-x:hidden;overscroll-behavior:contain;container-type:size;display:flex;justify-content:center;align-items:flex-start}
.msx .msx-shelf .bd{--w:min(100cqw,460px);position:relative;flex:none;width:clamp(calc(var(--w)*.86),46.2cqh,var(--w));aspect-ratio:1170/2532;margin:0 auto;container-type:inline-size}
.msx .msx-shelf .fr{position:absolute;inset:0;width:100%;height:100%;border-radius:12px}.msx .msx-shelf .tt{position:absolute;left:50%;top:5.6%;height:5.1%;width:auto;transform:translate(-50%,-50%)}
.msx .msx-shelf .it{position:absolute;width:23.08%;aspect-ratio:1;display:block;margin:0;padding:0;border:0;background:none;box-shadow:none;min-height:0}.msx .msx-shelf .it img{display:block;width:100%;height:100%;object-fit:contain}
.msx .msx-shelf .it.got img{animation:msxShelf .42s calc(var(--i)*70ms) cubic-bezier(.3,1.4,.5,1) both}@keyframes msxShelf{from{transform:translateY(-34%) scale(.8);opacity:0}}.msx .msx-shelf .it:active img{transform:scale(1.08)}
.msx .msx-shelf .it.no{pointer-events:none}.msx .msx-shelf .it.no img{opacity:.6}.msx .msx-shelf .it small{position:absolute;left:-10%;right:-10%;top:46%;text-align:center;font-size:12px;font-weight:900;color:#ffe6a8;text-shadow:0 1px 3px #001010}
.msx .msx-shelf .nm{position:absolute;left:50%;transform:translate(-50%,-50%);height:clamp(19px,5.6cqw,26px);min-width:31%;box-sizing:border-box;padding:0 16px;background:url(${MSX_SHELF_ART.plate}) center/100% 100%;display:flex;align-items:center;justify-content:center;gap:7px;font-size:clamp(12px,3.6cqw,16px);line-height:1;font-weight:900;color:#fff3cf;text-shadow:0 1px 2px #1a0800;pointer-events:none;white-space:nowrap}.msx .msx-shelf .nm small{font-size:11px;font-weight:900;color:#ffc861}
.msx-memo-ttl{font-size:16px;font-weight:900;text-align:center}.msx-memo-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;max-height:56vh;overflow:auto}.msx-memo-one{display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center}.msx-memo-one img{height:min(170px,38vh);max-width:100%;object-fit:contain}.msx-memo-one b{font-size:16px;font-weight:900}.msx-memo-one small{font-size:11px;font-weight:700}
@media (prefers-reduced-motion:reduce){.msx .msx-shelf .it.got img{animation:none}}
`;
