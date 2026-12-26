// ===== モンヒロサクセス: マスモン一覧(モンサク)の画面(2026-11-14 社長「マスモンの画面は画像参照」・台帳 #6112) =====
// 参考の組み立て: docs/reference/line-mf/master-monster-2026-11-14/(REF-MAP の「保存枠(マスモンの画面)」mm-02〜04)。絵・名前・固有の見た目は写さない
//   入口(mm-02 型の1段): 助手+吹き出し+大きな札2枚「マスモン一覧」「合体」+もどる
//   一覧(mm-03): 顔の丸い升目5列・右上に評価の印・下の欄は切り替え(総合力/評価/名前/Lv/種族/世代/育てた助手)・お気に入りのハート・タブ「一覧/お別れ」・並べ替え・所持数
//   詳細(mm-04): 左に立ち絵・名前・Lv・評価の印・総合力/右上のタブ 基礎・特徴・適性/下のタブ 技・アシスト・育成情報/貸し出し・お別れ・とじる
// 呼び名: 画面の題・札は「マスモン一覧」を基本に、本編のマスモンと混ざる所では「(モンサク)」を添える。「保存枠」の字は画面に出さない(社長)
// 保存(CLAUDE.md ⑦・足すだけ):
//   既存の mh_monsuc_box_v1(子の並び)・mh_monsuc_meta_v1(貸し出し・編成)は、名前と染色・お別れ・貸し出しのいまの関数だけで書く(形は変えない)
//   新しいキー mh_monsuc_fav_v1 … ハートを付けた子の id の並び(ハートの子はお別れで選べない)
//   新しいキー mh_monsuc_box_view_v1 … 一覧の { label: 下の欄に出す物, sort: 並べ替え }(端末に覚える)
const MSX_MM_FAV_KEY = 'mh_monsuc_fav_v1';
const MSX_MM_VIEW_KEY = 'mh_monsuc_box_view_v1';
const MSX_MM_LABELS = Object.freeze([['power', '総合力'], ['namepw', '名前+総合力'], ['grade', '評価'], ['name', '名前'], ['lv', 'Lv'], ['species', '種族'], ['gen', '世代'], ['coach', '育てた助手']]);
const MSX_MM_SORTS = Object.freeze([['new', '入手'], ['power', '総合力'], ['grade', '評価'], ['lv', 'Lv'], ['species', '種族'], ['name', '名前']]);
const MSX_MM_DIST = Object.freeze(['零', '近', '中', '遠']);
// 読めない値は既定へ(保存値が無い・壊れているときも画面は出る)
const msxMmNormView = (v) => {
  const o = v && typeof v === 'object' ? v : {};
  return { label: MSX_MM_LABELS.some(([k]) => k === o.label) ? o.label : 'namepw', sort: MSX_MM_SORTS.some(([k]) => k === o.sort) ? o.sort : 'new' };
};
const msxMmNormFav = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 200) : []);
const msxMmName = (m) => (m && m.nick) || msxMonName(m && m.species);
const msxMmPow = (m) => (Number.isFinite(m && m.score) ? m.score : 0);
const msxMmLabelOf = (m, label) => {
  if (label === 'grade') return m.grade || m.rank || '—';
  if (label === 'namepw') return msxMmName(m);
  if (label === 'name') return msxMmName(m);
  if (label === 'lv') return `Lv.${Math.round(Number(m.lv) || 1)}`;
  if (label === 'species') return msxMonName(m.species);
  if (label === 'gen') return `第${Math.max(1, Math.round(Number(m.gen) || 1))}世代`;
  if (label === 'coach') return m.coach ? msxAidName(m.coach) : '—';
  return m.raised === false ? '未育成' : msxFmt(msxMmPow(m));
};
const msxMmSorted = (mons, sort) => {
  const list = mons.map((m, i) => ({ m, i }));
  const by = {
    new: (a, b) => b.i - a.i,
    power: (a, b) => msxMmPow(b.m) - msxMmPow(a.m) || b.i - a.i,
    grade: (a, b) => msxMmPow(b.m) - msxMmPow(a.m) || b.i - a.i, // 評価は総合力から決まるので、総合力の順と同じ
    lv: (a, b) => (Number(b.m.lv) || 0) - (Number(a.m.lv) || 0) || b.i - a.i,
    species: (a, b) => String(msxMonName(a.m.species)).localeCompare(String(msxMonName(b.m.species)), 'ja') || b.i - a.i,
    name: (a, b) => String(msxMmName(a.m)).localeCompare(String(msxMmName(b.m)), 'ja') || b.i - a.i,
  }[sort] || ((a, b) => b.i - a.i);
  return list.sort(by).map((x) => x.m);
};
// 子の絵(染色・覚醒のキラも出す)
// 小さい枠(thumb)も全身絵で出す(2026-11-18 社長): 顔絵は染色の部位マスクが無く染められないので、顔で出すと染色した子だけ全身の染め焼きになり、並んだときの構図がそろわない。thumb は「小さい枠」の印として残し、キラの印(small)にだけ使う
function MsxMmArt({ m, size, thumb = false, lite = false }) {
  const src = msxMonImg(m.species);
  const dyed = Array.isArray(m.colors) && m.colors.some(Boolean) && typeof DyedMonsterImage === 'function';
  const img = dyed
    ? <DyedMonsterImage baseId={m.species} src={msxMonImg(m.species)} masuColors={m.colors} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }}/>
    : <img src={((thumb || lite) && msxBodyS(m.species)) || src} alt="" draggable={false} style={monsterArtStyle(src, { width: '100%', height: '100%', objectFit: 'contain' })}/>; // 小さい写しも絵の置き方は元と同じなので、真ん中合わせは元の絵の値で
  const kira = m.awake && typeof MsxKira === 'function' && typeof msxKiraOf === 'function';
  return <span className="mm-art" style={{ width: size, height: size }}>{kira ? <MsxKira kind={msxKiraOf(m.awake)} small={thumb}>{img}</MsxKira> : img}</span>;
}

// ---- マスモンを並べて見せる所は全部この升目(ボックス式)にそろえる(2026-11-14 社長)。一覧・はじめる画面の編成えらび・合体の親えらびで使う ----
// mons … 並べる子 / onPick(m) … 押したとき / isOn(m) … 選んでいる印 / lockOf(m) … 選べない理由(文字)か null / label … 顔の下に出す物(無ければ端末に覚えた表示)
// attrs(m) … 検査用の data 属性など。見た目は .msx の外(合体の画面)でも同じになるよう、.mmg の中で閉じる
function MsxMmGrid({ mons, onPick, isOn, lockOf, label, attrs, fav, mark }) {
  const [saved, setSaved] = useState(null);
  const [favs, setFavs] = useState(Array.isArray(fav) ? fav : []);
  useEffect(() => {
    let alive = true;
    if (!label) storeGet(MSX_MM_VIEW_KEY, null).then((v) => { if (alive) setSaved(msxMmNormView(v).label); }).catch(() => {});
    if (!Array.isArray(fav)) storeGet(MSX_MM_FAV_KEY, []).then((v) => { if (alive) setFavs(msxMmNormFav(v)); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  const lb = label || saved || 'namepw'; const fv = Array.isArray(fav) ? fav : favs;
  return (<div className="mmg" data-msx-mm-grid>
    <style>{MSX_MM_GRID_CSS}</style>
    {/* 右上の札と下の数が何かを一覧の上に書く(育-158・168) */}
    {lb === 'namepw' && mons.length ? <p className="mmg-lg" data-msx-mm-legend><b>右上</b> ランク　<b>左下</b> Lv　<b>下</b> 名前・種族・総合力</p> : null}
    {mons.map((m) => { const lock = lockOf ? lockOf(m) : null; const on = isOn ? isOn(m) : false;
      return (
        <button type="button" key={m.id} className={`mmg-c${on ? ' on' : ''}${lock ? ' lk' : ''}`} disabled={!!lock} onClick={() => onPick && onPick(m)} {...(attrs ? attrs(m) : {})}>
          <span className="mmg-fc"><MsxMmArt m={m} size="100%" thumb/></span>
          {lb === 'namepw' ? <i className={`mmg-gd${m.raised === false || !(m.grade || m.rank) ? ' no' : ''}`} data-msx-mm-gd>{m.raised === false ? '未育成' : (m.grade || m.rank || '—')}</i> : m.grade || m.rank ? <i className="mmg-gd">{m.grade || m.rank}</i> : null}
          {lb === 'namepw' ? <i className="mmg-lv" data-msx-mm-lv>Lv.{Math.round(Number(m.lv) || 1)}</i> : null}
          {fv.includes(m.id) ? <i className="mmg-hr" aria-label="お気に入り">❤</i> : null}
          {on ? <i className="mmg-ck" aria-hidden="true">✓</i> : null}
          {lock ? <i className="mmg-lk">{lock}</i> : null}
          {mark && mark(m) ? <i className="mmg-as">{mark(m)}</i> : null}
          {lb === 'namepw' ? <span className="mmg-tx" data-msx-mm-tx data-ellipsis-ok><span className="mmg-nm2" style={{ fontSize: `max(9.5px, min(11.5px, 96cqw / ${Math.max(1, [...msxMmName(m)].length)}))` }}>{msxMmName(m)}</span><span className="mmg-sp" style={{ fontSize: `max(9px, min(10px, 96cqw / ${Math.max(1, [...msxMonName(m.species)].length)}))` }}>{msxMonName(m.species)}</span><span className="mmg-pw">{m.raised === false ? '—' : msxFmt(msxMmPow(m))}</span></span>
            : lb === 'name' ? <><span className="mmg-nm2" style={{ fontSize: `max(9px, min(12px, 94cqw / ${Math.max(1, [...String(msxMmLabelOf(m, lb))].length)}))` }}>{msxMmLabelOf(m, lb)}</span>{m.nick && m.nick !== msxMonName(m.species) ? <span className="mmg-sp">{msxMonName(m.species)}</span> : null}</> : <span className="mmg-lb">{msxMmLabelOf(m, lb)}</span>}
        </button>);
    })}
  </div>);
}
const MSX_MM_GRID_CSS = `
.mmg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px 6px;align-content:start;padding:8px 2px 6px}
.mmg .mmg-c{container-type:inline-size;position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;min-height:44px;text-align:center;background:none;border:0;padding:0;margin:0;color:#fff;font:inherit;cursor:pointer}
.mmg .mmg-c:disabled{cursor:default}
.mmg .mmg-fc{display:block;position:relative;width:100%;border-radius:50%;overflow:hidden;background:radial-gradient(circle at 50% 35%,#e0e7ff 0,#a5b4fc 75%);border:2.5px solid #fde047;box-shadow:0 2px 0 #0006}
/* 顔の正方形はスペーサー(padding-top:100%)で決める(選ぶ画面の統一方式。aspect-ratio だと対応の弱い端末で高さが付かず行が重なる) */
.mmg .mmg-fc::before{content:'';display:block;padding-top:100%}
.mmg .mmg-fc>.mm-art{position:absolute;inset:0;width:100%;height:100%}
.mmg .mmg-c.on .mmg-fc{border-color:#f472b6;box-shadow:0 0 0 3px #f472b6}
.mmg .mmg-c.lk{opacity:.5}
.mmg .mmg-gd{position:absolute;right:-2px;top:-2px;font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#7c3aed;border:1.5px solid #fde047;border-radius:8px;padding:0 4px;line-height:15px}
.mmg .mmg-hr{position:absolute;left:-1px;top:-2px;font-style:normal;font-size:14px;color:#f43f5e;text-shadow:0 1px 0 #fff}
.mmg .mmg-ck{position:absolute;left:50%;top:22%;transform:translateX(-50%);font-style:normal;font-size:22px;font-weight:900;color:#fff;text-shadow:0 2px 4px #000}
.mmg .mmg-lk{position:absolute;left:50%;top:30%;transform:translateX(-50%);font-style:normal;font-size:10px;font-weight:900;background:#0f0d24e0;border-radius:6px;padding:0 4px;white-space:nowrap}
.mmg .mmg-as{position:absolute;left:50%;bottom:20px;transform:translateX(-50%);font-style:normal;font-size:8.5px;font-weight:900;color:#fff;background:#4f46e5;border:1.5px solid #c7d2fe;border-radius:8px;padding:0 4px;line-height:13px;white-space:nowrap}
.mmg .mmg-lb{max-width:100%;font-size:10.5px;font-weight:900;background:#0f0d24;border-radius:8px;padding:1px 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmg .mmg-pw{font-size:10px;font-weight:900;color:#fde68a;line-height:1.1}
.mmg .mmg-nm2{max-width:100%;font-size:12px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.03em;line-height:1.25}
.mmg .mmg-sp{max-width:100%;font-size:10px;font-weight:800;color:#94a3b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.1;margin-top:-2px}
.mmg .mmg-lg{grid-column:1/-1;margin:0 2px;font-size:11px;font-weight:800;color:#cbd5e1}
.mmg .mm-art{display:block;position:relative;width:100%;height:100%}
.mmg .mmg-fc img{width:100%!important;height:100%!important;object-fit:contain}

/* 名前+総合力の札(r1205-006 追記1 社長「統一感ない」): どのモンスターも 名前・種族・総合力 の3行を1行ずつ・同じ高さ。長い名前は省略。Lv は絵の左下、ランクは右上(未育成にも札を出す) */
.mmg .mmg-tx{display:flex;flex-direction:column;align-items:center;width:100%;min-width:0;height:42px;gap:1px}
.mmg .mmg-tx>span{display:block;width:100%;height:13px;line-height:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin:0;letter-spacing:0}
.mmg .mmg-tx .mmg-nm2{height:15px;line-height:15px;font-size:11.5px}
.mmg .mmg-tx .mmg-sp{font-size:10px}
.mmg .mmg-tx .mmg-pw{font-size:11px;color:#fde68a;font-variant-numeric:tabular-nums}
.mmg .mmg-gd.no{background:#475569;border-color:#94a3b8;color:#e2e8f0}
.mmg .mmg-lv{position:absolute;left:-2px;top:calc(100cqw - 17px);font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#0f0d24e6;border:1.5px solid #fde047;border-radius:8px;padding:0 4px;line-height:14px;white-space:nowrap}
.mmg .mmg-lg b{color:#fde68a}
`;

// 「受け継ぐもの」で教える技を持ち主が選ぶ(r1119-005 (3)・β3 の試し)。デバッグ設定で β3 の形を入にした端末だけに出す(今の公開版には出ない)。
//   保存は新しいキー mh_monsuc_teach_v1(msxTeachWrite)。選べるのはその子が覚えている技だけ。ベースモンは技を教えない
// 「受け継がせる技」を選ぶ欄を出すか。β3 の公開(r1204-044)のあとは誰でも。偽のあいだは今までどおりデバッグの試しの切替が入のときだけ
const msxTeachPickOn = () => (typeof msxBeta3Rel === 'function' && msxBeta3Rel()) || (typeof msxDbgUk3Read === 'function' && msxDbgUk3Read());
function MsxTeachPick({ m }) {
  const SUC = msxSuc && msxSuc.SUC;
  const [sel, setSel] = useState(() => (typeof msxTeachRead === 'function' ? msxTeachRead()[m.id] || null : null));
  if (!m || !Array.isArray(m.techs) || !m.techs.length || !SUC || typeof SUC.techOfRun !== 'function') return null;
  const run = { species: m.species, techs: m.techs, techFrom: m.techFrom };
  const list = m.techs.map((id) => SUC.techOfRun(run, id)).filter(Boolean);
  if (!list.length) return null;
  const top = list.slice().map((t, i) => ({ t, i, r: SUC.techRank(t) })).sort((a, b) => b.r - a.r || b.i - a.i)[0].t;
  const pick = (id) => { if (msxTeachWrite(m.id, id)) setSel(id); };
  const cur = sel && list.some((t) => t.id === sel) ? sel : null;
  return (<div className="mm-teach" data-msx-teach-pick={m.id} style={{ margin: '6px 0', padding: '6px 8px', borderRadius: 10, background: 'rgba(15,23,42,.55)', border: '1px solid rgba(250,204,21,.4)' }}>
    <div style={{ fontSize: 12, fontWeight: 900, color: '#fde68a' }}>受け継がせる技{typeof msxBeta3Rel === 'function' && msxBeta3Rel() ? '' : '(β3の試し)'}</div>
    <div style={{ fontSize: 11, color: '#cbd5e1', margin: '2px 0 4px' }}>編成に入れて「受け継ぐもの」が起きたとき、育てるモンスターに教える技</div>
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      <button type="button" className={`mm-sel${cur ? '' : ' on'}`} onClick={() => pick(null)} data-msx-teach-auto>おまかせ({top.name})</button>
      {list.map((t) => <button type="button" key={t.id} className={`mm-sel${cur === t.id ? ' on' : ''}`} onClick={() => pick(t.id)} data-msx-teach-tech={t.id}>{t.name}</button>)}
    </div>
  </div>);
}

// ---- 見本(公開しない): 入口の作り直しの2案。window.__MM_GATE = 'a' / 'b' のときだけ出る。無いときは今までの入口のまま ----
const msxMmGateLook = () => (typeof window !== 'undefined' && (window.__MM_GATE === 'a' || window.__MM_GATE === 'b') ? window.__MM_GATE : '');
const MSX_MG_BG = 'images/story-bg/monsuc_farm.webp';
// 牧場に立つ1体(押すと詳細)。絵は小さい写し・動かさない(100体いても重くしない)
const MsxMgMon = ({ m, onOpen }) => (
  <button type="button" className="mg-mon" onClick={() => onOpen(m)} aria-label={`${m.nick || msxMonName(m.species)}の詳細`} data-msx-mg-mon={m.id}>
    <i className="sd" aria-hidden="true"/><MsxMmArt m={m} size={96} thumb/>
    <span className="nm"><em className={msxRankCls(m.rank)}>{m.rank || '—'}</em><b>{m.nick || msxMonName(m.species)}</b></span>
  </button>
);
// 思い出(お別れ・合体の親)を絵で見せる段。1体もいなければ出さない
const MsxMgMemo = ({ list }) => (list.length ? (
  <div className="mg-memo" data-msx-mg-memo><b>思い出</b><div>{list.slice(-5).reverse().map((m, i) => (
    <span key={i}><MsxMmArt m={m} size={40} thumb/><small>{m.nick || msxMonName(m.species)}</small></span>))}</div></div>) : null);
function MsxMmGateNew({ look, box, assistN, aid, canFuse, onMon, onList, onFuse, onAssist }) {
  const n = box.mons.length;
  const mons = box.mons.slice(look === 'a' ? -5 : -8).reverse(); // 新しい順
  const say = <div className="mg-bub" style={JA_WRAP_STYLE}>{jaWrap(n ? '育てたマスモンの様子を見にきたの?' : 'まだマスモンは、いないみたい。育成を最後まで終えると、ここに来るよ!')}</div>;
  const aidImg = <img className="mg-aid" src={msxBody(aid, 'happy')} alt="" draggable={false}/>;
  return (<div className={`mm-gate mg mg-${look}${n ? '' : ' mg-0'}`} style={{ '--ac': (msxWho(aid) || {}).accent || '#f472b6' }}>
    <div className="mg-scene"><img className="mg-bg" src={mhSmallArt(MSX_MG_BG)} alt="" draggable={false}/>
      {look === 'a' && n ? <div className="mg-field" data-n={mons.length}>
        {mons.length > 3 ? <div className="mg-row back">{mons.slice(3).map((m) => <MsxMgMon key={m.id} m={m} onOpen={onMon}/>)}</div> : null}
        <div className="mg-row front">{mons.slice(0, 3).map((m) => <MsxMgMon key={m.id} m={m} onOpen={onMon}/>)}</div></div> : null}
      <div className="mg-talk">{say}{aidImg}</div>
    </div>
    <div className="mg-side">
      {look === 'b' && n ? <div className="mg-shelf">{mons.map((m) => <MsxMgMon key={m.id} m={m} onOpen={onMon}/>)}</div> : null}
      <div className="mm-cards">
        <PlaceTile tone="stone" shape="big" className="mm-card" label="マスモンボックス" sub={`${n} / ${box.cap}体`} onClick={onList} data-msx-mm-open-list data-msx-r3-mmlist/>
        <PlaceRow cols={canFuse ? 2 : 1} className="mm-cards2">
          {canFuse ? <PlaceTile tone="stone" shape="small" className="mm-card" label="合体" sub={n < 2 ? '2体からできる' : '2体から1体へ'} onClick={onFuse} disabled={n < 2} data-msx-r3-fuse/> : null}
          <PlaceTile tone="stone" shape="small" className="mm-card mm-asb" label="メモリアルモンスター" sub={`${assistN} / ${MSX_ASSIST_CAP}体`} onClick={onAssist} data-msx-mm-open-assist/>
        </PlaceRow>
      </div>
      <MsxMgMemo list={box.memory}/>
    </div>
  </div>);
}
const MSX_MG_CSS = `
html[data-mh-refresh] .msx:has(.mg):not([data-msx-wood]) .v-hd{height:44px;padding:0 10px;background:linear-gradient(180deg,#ffffff38,#fff0 24%,#0000 58%,#00000061),url('images/home-refresh/ui/stone.webp') 30px 10px/240px,#3d5a4c;border-bottom:3px solid #e0ad45;box-shadow:0 1px 0 #6b430f,0 5px 9px #0008;position:relative;z-index:2}
.msx .mg{gap:8px}
.msx .mg-scene{position:relative;flex:1 1 0;min-height:0;border-radius:14px;overflow:hidden;box-shadow:0 0 0 2px #e0ad45,0 4px 0 #3b2a12;margin:2px}
.msx .mg-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 82%}
.msx .mg-side{flex:none;display:flex;flex-direction:column;gap:6px;min-width:0}
.msx .mg .mhp-tile.big{min-height:60px;justify-content:center;text-align:center}.msx .mg .mhp-tile.big .mhp-tile-text{align-items:center;flex:0 1 auto}
.msx .mg-field{position:absolute;left:4px;right:4px;bottom:var(--talk);display:flex;flex-direction:column;align-items:center}
.msx .mg{--talk:158px;--ms:124px;--mb:104px}
.msx .mg-row{display:flex;justify-content:center;width:100%}.msx .mg-row.back{gap:10px;margin-bottom:-4px}
.msx .mg-mon{position:relative;display:flex;flex-direction:column;align-items:center;flex:0 1 33.3%;min-width:0;padding:0;background:none;border:0;color:#fff}
.msx .mg-mon:active{transform:translateY(3px)}
.msx .mg-mon .mm-art{width:var(--ms)!important;height:var(--ms)!important;max-width:100%;position:relative}
.msx .mg-row.back .mg-mon .mm-art{width:var(--mb)!important;height:var(--mb)!important}
.msx .mg-mon .sd{position:absolute;left:50%;bottom:26px;width:72%;height:18px;transform:translateX(-50%);border-radius:50%;background:radial-gradient(closest-side,#10240a99,#10240a00)}
.msx .mg-mon .nm{display:flex;align-items:center;gap:3px;max-width:100%;height:22px;margin-top:-4px;padding:0 6px 0 3px;box-sizing:border-box;border-radius:8px;background:#17231de6;position:relative}
.msx .mg-mon .nm b{font-size:11px;font-weight:900;line-height:22px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msx .mg-mon .nm em{font-style:normal;flex:none;font-size:11px;line-height:16px;min-width:16px;height:16px;padding:0;text-align:center;border-radius:5px}
.msx .mg-field[data-n="1"]{--ms:210px}.msx .mg-field[data-n="1"] .mg-mon{flex-basis:70%}
.msx .mg-field[data-n="2"]{--ms:165px}.msx .mg-field[data-n="2"] .mg-mon{flex-basis:48%}
.msx .mg-talk{position:absolute;left:10px;right:4px;bottom:0;height:calc(var(--talk) - 8px);display:flex;align-items:flex-end;justify-content:flex-end;gap:14px;pointer-events:none}
.msx .mg-aid{flex:none;height:100%;width:auto;max-width:48%;object-fit:contain;object-position:right bottom}
.msx .mg-bub{position:relative;flex:0 1 auto;align-self:center;background:#fff;color:#1e1b4b;border:2px solid var(--ac);border-radius:14px;padding:8px 12px;font-size:13px;font-weight:900;line-height:1.5}
.msx .mg-bub::after{content:'';position:absolute;right:-8px;top:50%;width:12px;height:12px;margin-top:-7px;background:#fff;border:2px solid var(--ac);border-width:2px 2px 0 0;transform:rotate(45deg)}
.msx .mg-0{--talk:300px}.msx .mg-0 .mg-aid{max-width:62%}.msx .mg-0 .mg-bub{align-self:flex-start;margin-top:40px}
.msx .mg-memo{display:flex;align-items:center;gap:8px;min-height:64px;padding:4px 10px;border-radius:12px;background:#0f1c17;box-shadow:inset 0 0 0 1px #5d7168}
.msx .mg-memo>b{flex:none;font-size:13px;font-weight:900;color:#f3d494}
.msx .mg-memo>div{flex:1;min-width:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}
.msx .mg-memo span:not(.mm-art){display:flex;flex-direction:column;align-items:center;min-width:0}
.msx .mg-memo small{max-width:100%;font-size:10px;font-weight:700;line-height:14px;color:#dbe7e0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* 案B: 助手は今に近い大きさ・マスモンは横に送る大きな列 */
.msx .mg-b .mg-talk{top:0;height:auto;left:10px;right:0}
.msx .mg-b .mg-aid{height:86%;max-width:66%}
.msx .mg-b .mg-bub{align-self:flex-start;margin-top:22px;margin-right:-60px;z-index:1}
.msx .mg-b .mg-bub::after{right:44px;top:auto;bottom:-8px;margin:0;border-width:0 2px 2px 0}
.msx .mg-shelf{display:flex;gap:6px;overflow-x:auto;padding:4px 6px 8px;border-radius:14px;background:linear-gradient(#0000 52%,#5b8f3a 52%,#3f6f2a) ,#a9d3ea;box-shadow:inset 0 0 0 2px #e0ad45;scrollbar-width:none}
.msx .mg-shelf .mg-mon{flex:0 0 104px;--ms:104px}
.msx.s320 .mg{gap:6px;--talk:104px;--ms:84px;--mb:70px}.msx.s320 .mg-side{gap:4px}.msx.s320 .mg .mhp-tile.big{min-height:48px;padding:4px}.msx.s320 .mg .mhp-tile.small{min-height:46px;padding:2px}
.msx.s320 .mg-bub{font-size:11px;padding:6px 8px}.msx.s320 .mg-memo{min-height:50px;padding:2px 8px}.msx.s320 .mg-memo .mm-art{width:32px!important;height:32px!important}
.msx.s320 .mg-mon .nm{padding:0 3px 0 2px;height:18px}.msx.s320 .mg-mon .nm b{font-size:10px;line-height:18px}.msx.s320 .mg-mon .nm em{font-size:10px;min-width:14px;height:14px;line-height:14px}.msx.s320 .mg-mon .sd{bottom:20px;height:12px}
.msx.s320 .mg-field[data-n="1"]{--ms:140px}.msx.s320 .mg-field[data-n="2"]{--ms:115px}.msx.s320 .mg-0{--talk:210px}
.msx.s320 .mg-shelf{padding:2px 4px 4px}.msx.s320 .mg-shelf .mg-mon{flex-basis:80px;--ms:76px}
.msx.land .mg{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:10px;--talk:112px;--ms:92px;--mb:78px}.msx.land .mg-scene{min-height:0;height:auto}.msx.land .mg-side{justify-content:center}
/* 案A: 芝生の上に2列とも足が乗るよう、絵を寄せる(手前の柵の外に助手) */
.msx .mg-a .mg-bg{inset:auto;left:50%;bottom:-46px;width:300%;max-width:none;height:auto;width:152%;transform:translateX(-50%)}
.msx.s320 .mg-a .mg-bg{width:114%;bottom:-6px}
.msx .mg-a .mg-bub{max-width:190px}
.msx .mg-memo .mm-art{width:44px!important;height:44px!important}
.msx .mg-shelf{background:#6f9a3c url('images/story-bg/monsuc_farm.webp') 50% 70%/200% auto}
.msx .mg-b .mg-talk{gap:12px;left:8px}
.msx .mg-b .mg-aid{height:92%;max-width:64%}
.msx .mg-b .mg-bub{align-self:center;margin:0;max-width:126px;padding:8px 10px}
.msx .mg-b .mg-bub::after{right:-8px;top:50%;bottom:auto;margin-top:-7px;border-width:2px 2px 0 0}
.msx.s320 .mg-b .mg-bub{max-width:100px;padding:6px 8px}
/* 横(パソコンだけに出る): 左に牧場・右に札 */
.msx.land .v-body:has(>.mg){display:block;overflow:hidden}
.msx.land .mg.mg{height:100%;padding-bottom:8px;box-sizing:border-box;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);--ms:98px;--mb:98px;--talk:126px}
.msx.land .mg .mg-side{min-height:0;gap:6px}
.msx.land .mg .mg-field{flex-direction:row;justify-content:center;align-items:flex-end}.msx.land .mg .mg-row{width:auto;flex:3 1 0;min-width:0;gap:0;margin:0}.msx.land .mg .mg-row.back{flex:2 1 0}.msx.land .mg .mg-row .mg-mon{flex:1 1 0}
.msx.land .mg-a .mg-bg{width:100%;bottom:-150px}
.msx.land .mg-b .mg-aid{height:88%}.msx.land .mg-b .mg-bub{max-width:190px}
.msx.land .mg .mg-shelf .mg-mon{flex-basis:92px;--ms:84px}
.msx.land .mg-0.mg .mg-aid{height:190px}
/* 0体: 吹き出しは助手の頭の上に広く */
.msx .mg-0.mg .mg-talk{top:auto;height:auto;left:8px;right:8px;flex-direction:column;align-items:center;justify-content:flex-end;gap:14px}
.msx .mg-0.mg .mg-aid{height:300px;max-width:100%;object-position:50% 100%}.msx.s320 .mg-0.mg .mg-aid{height:190px}
.msx .mg-0.mg .mg-bub{align-self:center;margin:0;max-width:280px;padding:8px 12px}
.msx .mg-0.mg .mg-bub::after{right:50%;top:auto;bottom:-8px;margin:0 -6px 0 0;border-width:0 2px 2px 0}
`;

function MsxR3Box({ onClose, fromMb = false }) {
  // 見出しの「(モンサク)」は本編の M/B管理 から入った時だけ。モンサクの中では「マスモンボックス」だけ(r1119-069 育-160・206)
  const boxTitle = fromMb ? 'マスモンボックス(モンサク)' : 'マスモンボックス';
  const [box, setBox] = useState(null);
  const [meta, setMeta] = useState(null);
  const [fav, setFav] = useState([]);
  const [view, setViewState] = useState(msxMmNormView(null));
  const [page, setPage] = useState('gate'); // 'gate' 入口 / 'list' 一覧 / 'detail' 詳細 / 'edit' 名前と染色 / 'fuse' 合体
  const [bubOff, setBubOff] = useState(false); // 入口の吹き出しをタップで消した
  const [fromGate, setFromGate] = useState(false); // 見本: 入口の絵から詳細を開いた(戻ると入口へ)
  const gateLook = msxMmGateLook();
  const [tab, setTab] = useState('list'); // 一覧のタブ 'list' / 'bye'(お別れをまとめて選ぶ)
  const [pick, setPick] = useState([]); // お別れで選んだ子の id
  const [byeAsk, setByeAsk] = useState(null); // お別れの確かめ { ids }
  const [tpAll, setTpAll] = useState(null); // 合体で生まれた子(未育成)の技の升の選び(mh_monsuc_techpick_v1)
  useEffect(() => { let on = true; msxReadTechPick().then((t) => { if (on) setTpAll(t); }).catch(() => {}); return () => { on = false; }; }, []);
  const [assist, setAssist] = useState(null); // メモリアルモンスターの置き場(mh_monsuc_assist_v1)
  const fuseKept = React.useRef(null); // 合体でメモリアルモンスターとして残った親の数(生まれたあとの文に使う)
  const [apick, setApick] = useState([]); // 置き場で、外すために選んだ子の id
  const [aAsk, setAAsk] = useState(false); // 外す確かめ
  const [atab, setAtab] = useState('list'); // メモモンの一覧のタブ 'list'(押すと詳細)/ 'rm'(外す子をまとめて選ぶ)。マスモンボックスの 一覧/お別れ と同じ形(r1119-006)
  const [asel, setAsel] = useState(null); // 詳細を開いているメモモンの id
  const [menu, setMenu] = useState(null); // 'sort' / 'label' の小窓
  const [bq, setBq] = useState(''); // 一覧の検索・逆順(表示だけの絞り込み。並び替えは今までの view.sort を使う)
  const [brev, setBrev] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false); // メモリアルモンスターの使い道の窓(見た目だけ)
  const [aq, setAq] = useState(''); // メモリアルモンスターの検索・並び替え・逆順(ボックス一覧とは混ざらないよう別に持つ。表示だけの絞り込み)
  const [arev, setArev] = useState(false);
  const [asort, setAsort] = useState('new');
  const [sel, setSel] = useState(null);
  const [runFrom, setRunFrom] = useState(null);
  const [runOn, setRunOn] = useState(null); // 進行中の育成があるか(B-6)。null = まだ読めていない(読めるまでは固定しておく)
  const [msg, setMsg] = useState('');
  const [edit, setEdit] = useState(null); // { nick, colors, err }
  const [top, setTop] = useState('base'); // 詳細の右上のタブ base / feat / apt
  const [low, setLow] = useState('tech'); // 詳細の下のタブ tech / assist / info
  const [techSel, setTechSel] = useState(null);
  const [rankSt, setRankSt] = useState(null); // 詳細を開いている子のランキング登録の状態 { id, st: 'sent' | 'pending' | null }
  useEffect(() => {
    if (page !== 'detail' || !sel || typeof monsucRankStatusOf !== 'function') return undefined;
    let alive = true;
    monsucRankStatusOf(sel).then((st) => { if (alive) setRankSt({ id: sel, st }); }).catch(() => {});
    return () => { alive = false; };
  }, [page, sel]);
  useEffect(() => {
    let alive = true;
    msxR3ReadBox().then((b) => { if (alive) setBox(b); });
    msxR3ReadMeta().then((m) => { if (alive) setMeta(m); });
    msxReadAssist().then((a) => { if (alive) setAssist(a); }).catch(() => {});
    storeGet(MSX_MM_FAV_KEY, []).then((v) => { if (alive) setFav(msxMmNormFav(v)); }).catch(() => {});
    storeGet(MSX_MM_VIEW_KEY, null).then((v) => { if (alive) setViewState(msxMmNormView(v)); }).catch(() => {});
    storeGet(MSX_KEYS.run, null).then((r) => {
      if (!alive) return;
      const on = !!r && typeof r === 'object';
      setRunOn(on);
      if (on && r.from && typeof r.from.box === 'string') setRunFrom(r.from.box);
    }).catch(() => { if (alive) setRunOn(true); }); // 読めなかったときは安全のため固定のまま
    return () => { alive = false; };
  }, []);
  const setView = (v) => { const n = msxMmNormView(v); setViewState(n); storeSet(MSX_MM_VIEW_KEY, n).catch(() => {}); };
  const toggleFav = (id) => { const n = fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id]; setFav(n); storeSet(MSX_MM_FAV_KEY, n).catch(() => {}); };
  const cur = box && sel ? box.mons.find((m) => m.id === sel) : null;
  const lendOn = typeof monsucLendSet === 'function';
  const lendId = meta && typeof meta.lend === 'string' ? meta.lend : null;
  // 合体に使えないのは「いま進行中の育成の編成」の子だけ(B-6)。meta.team は次の育成の初期値なので、育成していないときは固定しない。
  // meta.team は育成を始めたときだけ書かれるので、育成中はその育成の編成と同じ(run の編成は box の id を持たない)。保存の形は変えない
  const teamIds = runOn !== false && meta && Array.isArray(meta.team) ? meta.team.filter((t) => t && typeof t.box === 'string').map((t) => t.box) : [];
  // お別れで選べない子: ハートの子・貸し出し中・育成中の元の子
  const byeLock = (m) => fav.includes(m.id) ? 'ハート' : lendId === m.id ? '貸し出し中' : runFrom === m.id ? '育成中' : null;
  const saveLend = async (id) => { const m = { ...(await msxR3ReadMeta()), lend: id }; await storeSet(MSX_KEYS.meta, m); setMeta(m); };
  const lend = async () => {
    if (!cur || !lendOn) return;
    let r = null; try { r = await monsucLendSet(cur, {}); } catch (e) { r = { ok: false, reason: 'error' }; }
    if (r && r.ok) { await saveLend(cur.id); setMsg('フレンドに貸し出しました'); }
    else setMsg(typeof monsucLendReasonText === 'function' ? monsucLendReasonText(r && r.reason) : '貸し出せませんでした');
  };
  const unlend = async () => { try { if (typeof monsucLendClear === 'function') await monsucLendClear(); } catch (e) {} await saveLend(null); setMsg('貸し出しをやめました'); };
  // お別れ(1体ずつ、いまの msxR3Farewell を通す。思い出に名前とランクだけ残る)
  const farewell = async (ids) => {
    let b = box;
    const gone = []; // アシスト用に残す(お別れの前の写し)
    for (const id of ids) { const m0 = b.mons.find((x) => x.id === id); if (lendId === id) await unlend(); b = await msxR3Farewell(id); if (m0) gone.push(m0); }
    let kept = null; try { kept = await msxAssistKeep(gone, 'farewell'); if (kept && kept.assist) setAssist(kept.assist); } catch (e) { kept = null; }
    setBox(b); setPick([]); setByeAsk(null); setSel(null); setPage('list'); setTab('list');
    setMsg(`${ids.length}体とお別れしました` + (kept ? (kept.kept ? `。${kept.kept}体はメモリアルモンスターとして残りました(${kept.assist.mons.length}/${MSX_ASSIST_CAP})` : kept.full ? '。アシスト用がいっぱいなので、残りませんでした' : '') : ''));
  };
  const saveEdit = async () => {
    if (!cur || !edit) return;
    const r = await msxR3EditMon(cur.id, edit.nick, edit.colors);
    if (!r.ok) { setEdit({ ...edit, err: r.why === 'name' ? 'その名前は使えません。ほかの名前にしてね' : '保存できませんでした' }); return; }
    setBox(r.box); setEdit(null); setPage('detail');
    if (meta && meta.lend === cur.id && typeof monsucLendSet === 'function') { try { await monsucLendSet(r.mon, {}); } catch (e) {} }
  };
  const SUC = msxSuc && msxSuc.SUC;
  // ---- 詳細の中身(マスモンボックスとメモモンで同じ部品・同じ並び。r1119-006: メモモンでもアシスト効果・得意な能力を見られるように) ----
  const detailInfo = (m, extra = []) => {
    const endAt = Number.isFinite(m.endAt) && m.endAt > 0 ? new Date(m.endAt) : null; // 日付の無い子に 1970/1/1 を出さない(育-172)
    return [
      ['忠誠 / 人気', `${Math.round(m.loy || 0)} / ${Math.round(m.pop || 0)}`],
      Array.isArray(m.fav) && m.fav.length ? ['得意な能力', m.fav.map((k) => MSX_STAT_NAME[k] || k).join('・')] : null,
      m.awake ? ['覚醒', m.awake >= 2 ? '🌈 超覚醒' : '✨ 覚醒'] : null,
      Array.isArray(m.titles) && m.titles.length ? ['称号', m.titles.slice(0, 4).map((t) => `「${msxR3TitleName(t)}」`).join('')] : null,
      ...msxCoachRows(m.coach), // シナリオ・育てた助手(分からない子は「—」・2026-12-04)
      ['世代', `第${Math.max(1, Math.round(Number(m.gen) || 1))}世代`],
      endAt ? ['育成完了日', `${endAt.getFullYear()}/${endAt.getMonth() + 1}/${endAt.getDate()}`] : null,
      m.ending ? ['エンディング', { super: 'スーパー', good: 'グッド', bad: 'ふつう' }[m.ending] || m.ending] : null,
      ...extra,
    ];
  };
  const detailBase = (m) => {
    const assists = Array.isArray(m.assists) ? m.assists : [];
    return {
      species: m.species, name: msxMmName(m), art: <MsxMmArt m={m} size="100%"/>,
      st: MSX_STATS.reduce((o, k) => ({ ...o, [k]: Math.round((m.st && m.st[k]) || 0) }), {}),
      apt: typeof msxAptOf === 'function' ? msxAptOf(m.species) : ['C', 'C', 'C', 'C', 'C', 'C'], type: m.gt,
      grades: SUC && typeof SUC.aptGradesOf === 'function' ? (() => { try { return SUC.aptGradesOf(m); } catch (e) { return null; } })() : null,
      known: Array.isArray(m.techs) ? m.techs : [],
      mastery: m.raised !== false && Array.isArray(m.techs) ? Object.fromEntries(m.techs.map((t, i) => [t, Array.isArray(m.mast) ? Number(m.mast[i]) || 0 : 0])) : null,
      power: m.raised === false ? null : msxMmPow(m), rank: m.grade ? null : m.rank, grade: m.grade, SUC,
      assists, initialTab: assists.length ? 'assist' : null,
      peak: (() => { try { return msxStartPreview(SUC, m.species, Number.isInteger(m.gt) ? m.gt : null, m.aptBase, m.st).peak; } catch (e) { return ''; } })(),
    };
  };
  // 入口の助手: いちばん新しく育てたマスモンの助手(いなければみゅあ)
  const aid = (box && box.mons.length && typeof box.mons[box.mons.length - 1].coach === 'string' && box.mons[box.mons.length - 1].coach) || 'mua';

  // ---- 合体(別の会話の部品 MonsucFuseSheet)。編成に入れている子・貸し出し中の子・育成中の子は選べない ----
  // 合体の窓は、入口の画面を後ろに残して重ねる(後ろが真っ黒にならない。r1115-202 M10)
  let fuseEl = null;
  if (page === 'fuse' && box && typeof MonsucFuseSheet === 'function') {
    const locked = [...teamIds, ...(lendId ? [lendId] : []), ...(runFrom ? [runFrom] : [])];
    const lockWhy = {}; // 使えない理由(合体の窓に出す)
    teamIds.forEach((id) => { lockWhy[id] = '育成中の編成に入っています'; });
    if (lendId) lockWhy[lendId] = 'フレンドに貸し出し中です';
    if (runFrom) lockWhy[runFrom] = 'いま育成中です';
    fuseEl = (<>
      <MonsucFuseSheet box={box} locked={locked} lockWhy={lockWhy} readBox={msxR3ReadBox} onName={async (id, nick, cols) => { const r = await msxR3EditMon(id, nick, cols); if (r && r.ok && r.box) setBox(r.box); return r; }} keepNote={(() => { const have = assist ? assist.mons.length : 0; const room = Math.max(0, MSX_ASSIST_CAP - have); if (room >= 2) return `メモリアルモンスターとして残ります(${have + 2}/${MSX_ASSIST_CAP})。\u200b育成には使えず、\u200b編成にだけ入れられます`; if (room <= 0) return `メモリアルモンスターがいっぱいなので、\u200bメモリアルモンスターには残りません(思い出に名前・ランク・代だけ残ります)`; return `片方だけ、\u200bメモリアルモンスターとして残ります。\u200bもう一方はメモリアルモンスターがいっぱいなので残りません`; })()}
        keptOf={() => (fuseKept.current)}
        onSave={async (n) => { let old = null; try { old = await msxR3ReadBox(); } catch (e) { old = null; } const r = await storeSet(MSX_KEYS.box, n); if (r === true && old && n && Array.isArray(n.mons)) { try { const left = old.mons.filter((m) => !n.mons.some((x) => x.id === m.id)); const k = await msxAssistKeep(left, 'fuse'); fuseKept.current = k ? k.kept : 0; if (k && k.assist) setAssist(k.assist); } catch (e) {} } return r; }} onDone={() => { msxR3ReadBox().then(setBox); }} onClose={() => { setPage('gate'); msxR3ReadBox().then(setBox); }}/>
    </>);
  }

  let body = null; let foot = null; let title = boxTitle;
  if (!box) body = <div className="msx-note" style={{ margin: 'auto' }}>読み込んでいます…</div>;
  // ---- 入口(mm-02 型) ----
  else if (page === 'gate' || (page === 'fuse' && fuseEl)) {
    title = boxTitle;
    if (gateLook) body = <MsxMmGateNew look={gateLook} box={box} assistN={assist ? assist.mons.length : 0} aid={aid} canFuse={typeof MonsucFuseSheet === 'function'}
      onMon={(m) => { setFromGate(true); setSel(m.id); setPage('detail'); setTechSel(null); setMsg(''); }} onList={() => { setPage('list'); setTab('list'); setMsg(''); }}
      onFuse={() => setPage('fuse')} onAssist={() => { setPage('assist'); setApick([]); setMsg(''); }}/>;
    else body = (<div className="mm-gate">
      <div className="mm-desk"><img className="mm-bg" src={msxKit() && !fromMb ? 'images/story-bg/bq_inn_room.webp' : 'images/story-bg/monhero_town.jpg'} alt=""/><img className="mm-aid" src={msxBody(aid, 'happy')} alt=""/>
        {!bubOff && !fuseEl ? <div className="mm-bub" onClick={() => setBubOff(true)} role="button" style={JA_WRAP_STYLE} data-msx-mm-bub>{jaWrap(box.mons.length ? '育てたマスモンの様子を見にきたの?' : 'まだマスモンは、いないみたい。育成を最後まで終えると、ここに来るよ!')}</div> : null}</div>
      {/* 入口は町の石畳の色の板(ui-rules §0b-1・r1205-045 神殿の手本と同じ部品)。いちばん使うボックスを大きく・絵つき、合体とメモリアルモンスターは小さい板。
          黄の光るふち・絵文字のアイコンはやめた(黄は選択中の色)。押した先・data-* の目印は前のまま */}
      <div className="mm-cards">
        <PlaceTile tone="stone" shape="big" className="mm-card" label="マスモンボックス" sub={`${box.mons.length} / ${box.cap}体`}
          pic={box.mons.length ? <span className="mm-pics">{box.mons.slice(-3).reverse().map((m) => <MsxMmArt key={m.id} m={m} size={44} thumb/>)}</span> : null}
          onClick={() => { setPage('list'); setTab('list'); setMsg(''); }} data-msx-mm-open-list data-msx-r3-mmlist/>
        <PlaceRow cols={typeof MonsucFuseSheet === 'function' ? 2 : 1} className="mm-cards2">
          {typeof MonsucFuseSheet === 'function' ? <PlaceTile tone="stone" shape="small" className="mm-card" label="合体" sub={box.mons.length < 2 ? '2体からできる' : '2体から1体へ'}
            onClick={() => setPage('fuse')} disabled={box.mons.length < 2} data-msx-r3-fuse/> : null}
          <PlaceTile tone="stone" shape="small" className="mm-card mm-asb" label="メモリアルモンスター" sub={`${assist ? assist.mons.length : 0} / ${MSX_ASSIST_CAP}体`}
            onClick={() => { setPage('assist'); setApick([]); setMsg(''); }} data-msx-mm-open-assist/>
        </PlaceRow>
      </div>
      {box.memory.length ? <div className="mm-memo">思い出: {box.memory.slice(-5).map((m) => `${m.nick || msxMonName(m.species)}(${m.rank || '—'})`).join('・')}</div> : null}
    </div>);
    foot = null; // 戻るは左上の1つ(2026-11-19 r1119-013 ⑥ B-3。下の帯にも同じ「← 戻る」があった)
  }
  // ---- メモリアルモンスター(合体の親・お別れしたモンスター。育成には使えない・編成にだけ入れる。外すと消える) ----
  else if (page === 'assist') {
    title = 'メモリアルモンスター';
    const stock = assist ? assist.mons : [];
    const stockSorted = msxMmSorted(stock, asort); // 並び替えはボックス一覧と同じ処理。写しだけを並べ替え、元の並び・保存データは変えない
    const stockF = aq.trim() && typeof msxMatchQ === 'function' ? stockSorted.filter((m) => msxMatchQ(aq, msxMmName(m), msxMonName(m.species))) : stockSorted;
    const stockList = arev ? stockF.slice().reverse() : stockF;
    const acur = asel ? stock.find((m) => m.id === asel) : null;
    const aName = (ids) => ids.length === 1 && stock.find((x) => x.id === ids[0]) ? msxMmName(stock.find((x) => x.id === ids[0])) : `${ids.length}体`;
    body = (<>
      {/* 升の見せ方はマスモンボックスの一覧と同じ(名前に札を重ねない。メモモンであることは見出しと下の数で分かる・r1119-006) */}
      <div className="mhg-seg mm-seg" role="group"><button type="button" aria-pressed={atab === 'list'} className={atab === 'list' ? 'on' : ''} onClick={() => { setAtab('list'); setApick([]); }} data-msx-assist-tab-list>一覧</button>
        <button type="button" aria-pressed={atab === 'rm'} className={atab === 'rm' ? 'on' : ''} onClick={() => { setAtab('rm'); setApick([]); setMsg(''); }} data-msx-assist-tab-rm>外すモンスターを選ぶ</button></div>{/* タブは「選ぶ」所。決めるのは下の「外す(◯体)」だけ(育-171) */}
      {/* 説明は1行(ui-rules §0b-6・8)。使い道のくわしい文は「? 使い道」の窓へ移した(文は消していない)。「押すと詳細」は札の形で分かるので書かない */}
      <div className="mm-why" data-msx-assist-why={atab === 'rm' ? undefined : ''}><span className="mm-hint msx-kp">{atab === 'rm' ? '外したモンスターは元に戻せません' : '育成には使えず編成にだけ入ります'}</span>
        {atab === 'rm' ? null : <ChipButton icon={<GameIcon mark="?" size={20}/>} onClick={() => setWhyOpen(true)} data-msx-assist-why-open>使い道</ChipButton>}</div>
      {msg ? <div className="mm-hint ok">{msg}</div> : null}
      <div className="mm-ops">
        {typeof MsxPickTools === 'function' ? <MsxPickTools q={aq} onQ={setAq} sorts={MSX_MM_SORTS} sort={asort} onSort={setAsort} rev={arev} onRev={setArev} count={stockList.length} total={stock.length} hideFull/> : null}
      </div>
      <div className="mm-gridw">{stockList.length ? <MsxMmGrid mons={stockList} label={view.label} isOn={(m) => atab === 'rm' && apick.includes(m.id)}
        attrs={(m) => ({ 'data-msx-assist-mon': m.id })}
        onPick={(m) => { if (atab === 'rm') setApick(apick.includes(m.id) ? apick.filter((x) => x !== m.id) : [...apick, m.id]); else { setAsel(m.id); setMsg(''); } }}/>
        : <div className="msx-note" style={{ padding: 8 }}>{stock.length ? '検索に当てはまるモンスターがいません' : 'まだいません。合体の親にしたモンスター・お別れしたモンスターが、ここに残ります'}</div>}{atab === 'list' && !aq.trim() ? <MsxKitMemoNote aid={aid} count={stock.length}/> : null}</div>
      <div className="mm-bar"><span className="cnt">メモリアルモンスター <b>{stock.length}</b>/{MSX_ASSIST_CAP}体</span></div>
      {acur && atab === 'list' && typeof MsxMonDetail === 'function' ? (() => {
        const kp = acur.keep && typeof acur.keep === 'object' ? acur.keep : null;
        const kAt = kp && Number.isFinite(kp.at) && kp.at > 0 ? new Date(kp.at) : null;
        return (<MsxMonDetail {...detailBase(acur)} sub={`Lv.${Math.round(Number(acur.lv) || 1)}・${msxMonName(acur.species)}・メモリアルモンスター`}
          info={detailInfo(acur, [kp ? ['残ったわけ', kp.from === 'fuse' ? '合体の親' : 'お別れ'] : null, kAt ? ['残った日', `${kAt.getFullYear()}/${kAt.getMonth() + 1}/${kAt.getDate()}`] : null])}
          foot={<>{msxTeachPickOn() ? <MsxTeachPick key={acur.id} m={acur}/> : null}{/* 使い道の注意文は一覧の上の1か所だけ(詳細の窓と二重だった・2026-11-20 r1119-033 育-53) */}
            <div className="mm-acts"><button type="button" onClick={() => { setApick([acur.id]); setAAsk(true); }} data-msx-assist-detail-rm>外す</button></div></>}
          onClose={() => { setAsel(null); setMsg(''); }}/>);
      })() : null}
      {aAsk ? <div className="msx-ov msx-fade"><div className="msx-sheet">
        <div className="msx-kp" style={{ fontSize: 13, fontWeight: 900, lineHeight: 1.6 }}>{aName(apick)}を{'\u200b'}メモリアルモンスターから{'\u200b'}外しますか?{'\u200b'}外したモンスターは{'\u200b'}元に戻せません</div>
        {/* 何体かまとめて外すときも、どの子かを名前で出す(お別れの確認と同じ形・育-170) */}
        {apick.length > 1 ? <div className="mm-byelist">{apick.map((id) => { const m = stock.find((x) => x.id === id); return m ? <span key={id}>{msxMmName(m)}</span> : null; })}</div> : null}
        <button type="button" className="msx-btn go quiet" data-msx-assist-remove-yes onClick={async () => { const nm = aName(apick); try { const a = await msxAssistRemove(apick); setAssist(a); setMsg(`${nm}を外しました`); } catch (e) { setMsg('外せませんでした'); } setApick([]); setAAsk(false); setAsel(null); setAtab('list'); }}>外す</button>
        <button type="button" className="msx-btn sub" onClick={() => { setAAsk(false); if (atab !== 'rm') setApick([]); }}>やめる</button></div></div> : null}
      {whyOpen ? <div className="msx-ov msx-fade" onClick={() => setWhyOpen(false)}><div className="msx-sheet" onClick={(e) => e.stopPropagation()} data-msx-assist-why-sheet>
        <div className="msx-kp" style={{ fontSize: 16, fontWeight: 900 }}>メモリアルモンスターの使い道</div>
        <ul className="mm-whyl msx-kp"><li>合体の親・お別れしたモンスターが残ります</li><li>育成・合体・貸し出しには使えません</li><li>育成を始めるときの編成に入れると、{'\u200b'}アシスト効果と得意な能力が効きます</li><li>外したモンスターは元に戻せません</li></ul>
        <button type="button" className="msx-btn sub" onClick={() => setWhyOpen(false)}>閉じる</button></div></div> : null}
    </>);
    // 戻るは左上の1つ(B-3)。外すのタブで選んでいるときだけ、下の帯にその画面の主な操作「外す(n体)」を出す(お別れのタブと同じ形・B-9・B-10)
    foot = atab === 'rm' ? <div className="v-ft"><button type="button" className="go" disabled={!apick.length} onClick={() => setAAsk(true)} data-msx-assist-remove>{`外す(${apick.length}体)`}</button></div> : null;
  }
  // ---- 一覧(mm-03) ----
  else if (page === 'list' || (page === 'detail' && cur)) {
    const listAll = msxMmSorted(box.mons, view.sort); // 並び替えは今までの処理(msxMmSorted)のまま
    const listF = bq.trim() && typeof msxMatchQ === 'function' ? listAll.filter((m) => msxMatchQ(bq, msxMmName(m), msxMonName(m.species))) : listAll;
    const list = brev ? listF.slice().reverse() : listF; // 写しだけを逆にする(元の並び・保存データは変えない)
    const sortName = (MSX_MM_SORTS.find(([k]) => k === view.sort) || [])[1];
    const labelName = (MSX_MM_LABELS.find(([k]) => k === view.label) || [])[1];
    body = (<>
      <div className="mhg-seg mm-seg" role="group"><button type="button" aria-pressed={tab === 'list'} className={tab === 'list' ? 'on' : ''} onClick={() => { setTab('list'); setPick([]); }}>一覧</button>
        <button type="button" aria-pressed={tab === 'bye'} className={tab === 'bye' ? 'on' : ''} onClick={() => { setTab('bye'); setPick([]); setMsg(''); }} data-msx-mm-tab-bye data-msx-r3-mmbye>まとめてお別れ</button></div>
      {tab === 'bye' ? <div className="mm-hint">お別れするマスモンを選んでね<br/>ハート・貸し出し中・育成中のマスモンは選べません</div> : null}
      {msg ? <div className="mm-hint ok">{msg}</div> : null}
      <div className="mm-ops">
        {typeof MsxPickTools === 'function' ? <MsxPickTools q={bq} onQ={setBq} rev={brev} onRev={setBrev} count={list.length} total={box.mons.length} hideFull/> : null}
        <PlateButton thin className="mm-sel" onClick={() => setMenu('sort')} data-msx-mm-sort>並べ替え {sortName} ▾</PlateButton>
        <PlateButton thin className="mm-sel" onClick={() => setMenu('label')} data-msx-mm-label data-msx-r3-mmlabel>表示 {labelName} ▾</PlateButton>
      </div>
      <div className="mm-gridw">{list.length ? <MsxMmGrid mons={list} label={view.label} fav={fav}
        isOn={(m) => tab === 'bye' && pick.includes(m.id)} lockOf={tab === 'bye' ? byeLock : null}
        attrs={(m) => ({ 'data-msx-r3-boxmon': m.id })}
        onPick={(m) => { if (tab === 'bye') setPick(pick.includes(m.id) ? pick.filter((x) => x !== m.id) : [...pick, m.id]); else { setFromGate(false); setSel(m.id); setPage('detail'); setTechSel(null); setMsg(''); } }}/>
        : <div className="msx-note" style={{ padding: 8 }}>{box.mons.length ? '検索に当てはまるモンスターがいません' : 'まだマスモンはいません。育成を最後まで終えると、ここに入ります'}</div>}</div>
      <div className="mm-bar">
        <span className="cnt">所持数 <b>{box.mons.length}</b>/{box.cap}体</span>
      </div>
      {menu ? <div className="msx-ov msx-fade" onClick={() => setMenu(null)}><div className="msx-sheet" onClick={(e) => e.stopPropagation()}>
        <h3>{menu === 'sort' ? '並べ替え' : '顔の下に出す物'}</h3>
        <div className="mm-opts">{(menu === 'sort' ? MSX_MM_SORTS : MSX_MM_LABELS).map(([k, n]) => (
          <button type="button" key={k} className={(menu === 'sort' ? view.sort : view.label) === k ? 'on' : ''} onClick={() => { setView(menu === 'sort' ? { ...view, sort: k } : { ...view, label: k }); setMenu(null); }}>{n}</button>))}</div>
        <button type="button" className="msx-btn" onClick={() => setMenu(null)}>閉じる</button></div></div> : null}
      {byeAsk ? <div className="msx-ov msx-fade"><div className="msx-sheet">
        <div style={{ fontSize: 13, fontWeight: 900, lineHeight: 1.6 }}>{byeAsk.ids.length === 1 && box.mons.find((x) => x.id === byeAsk.ids[0]) ? msxMmName(box.mons.find((x) => x.id === byeAsk.ids[0])) : `${byeAsk.ids.length}体`}とお別れしますか?</div>
        <div className="mm-keep msx-kp" data-msx-mm-keepnote>{(() => { const have = assist ? assist.mons.length : 0; const room = Math.max(0, MSX_ASSIST_CAP - have); const n = byeAsk.ids.length;
          if (room >= n) return `マスモンボックスからはいなくなり、\u200bメモリアルモンスターとして残ります(${have + n}/${MSX_ASSIST_CAP})。\u200b育成には使えず、\u200b編成にだけ入れられます。\u200b思い出にも名前とランクが残ります`;
          if (room <= 0) return `マスモンボックスからはいなくなります。\u200bメモリアルモンスターがいっぱいなので、\u200bメモリアルモンスターには残りません(思い出に名前とランクだけ残ります)。\u200b元に戻せません`;
          return `マスモンボックスからはいなくなります。\u200b${n}体のうち${room}体は、\u200bメモリアルモンスターとして残ります。\u200bメモリアルモンスターがいっぱいなので、\u200b残りは残りません(思い出に名前とランクだけ残ります)`; })()}</div>
        {/* 1体のときは上の問いに名前が出ているので、下の名前の札は出さない(育-10) */}
        {byeAsk.ids.length > 1 ? <div className="mm-byelist">{byeAsk.ids.map((id) => { const m = box.mons.find((x) => x.id === id); return m ? <span key={id}>{msxMmName(m)}</span> : null; })}</div> : null}
        <button type="button" className="msx-btn go quiet" onClick={() => farewell(byeAsk.ids)} data-msx-mm-bye-yes>お別れする</button>
        <button type="button" className="msx-btn sub" onClick={() => setByeAsk(null)}>やめる</button></div></div> : null}
      {page === 'detail' && cur && typeof MsxMonDetail === 'function' ? (() => {
        // 詳細は、はじめる画面・育成中の「くわしく」と同じ部品 MsxMonDetail(社長の手本 monster-detail-basic・r1114-039/046)。マスモンボックスの分だけ差し込む
        const lock = byeLock(cur);
        const more = detailInfo(cur, [
          lendId === cur.id ? ['フレンド', '🤝 貸し出し中'] : null,
          cur.raised !== false && rankSt && rankSt.id === cur.id && rankSt.st ? ['ランキング', rankSt.st === 'sent' ? '登録済み' : '登録待ち'] : null,
        ]);
        return (<MsxMonDetail {...detailBase(cur)} sub={`Lv.${Math.round(Number(cur.lv) || 1)}・${msxMonName(cur.species)}`}
          pick={cur.raised === false && SUC && typeof SUC.techPickNorm === 'function' ? (() => { const sel = SUC.techPickNorm(tpAll && tpAll.mon ? tpAll.mon[cur.id] : null, cur.species); return { sel, locked: () => false, onPick: async (c, id) => { const next = { ...sel, [c]: id }; setTpAll((t0) => { const t = t0 || msxNormTechPick(null); return { ...t, mon: { ...t.mon, [cur.id]: next } }; }); try { setTpAll(await msxWriteTechPick('mon', cur.id, next)); } catch (e) {} } }; })() : null}
          head={<><button type="button" className={`mm-fav${fav.includes(cur.id) ? ' on' : ''}`} onClick={() => toggleFav(cur.id)} aria-label="お気に入り" data-msx-mm-fav>{fav.includes(cur.id) ? '❤' : '♡'}<small>お気に入り</small></button>
            <button type="button" className="mm-ed" aria-label="名前と染色を変える" onClick={() => { setEdit({ nick: cur.nick || msxMonName(cur.species), colors: Array.isArray(cur.colors) ? cur.colors.slice(0, 6) : [], err: '' }); setPage('edit'); }} data-msx-r3-edit>✏<small>名前・色</small></button></>}
          info={more}
          foot={<>{cur.raised !== false && msxTeachPickOn() ? <MsxTeachPick key={cur.id} m={cur}/> : null}{msg ? <div className="mm-hint ok">{msg}</div> : null}<div className="mm-acts">
            {lendOn && cur.raised !== false ? (lendId === cur.id ? <button type="button" onClick={unlend}>貸し出しをやめる</button> : <button type="button" onClick={lend}>貸し出す</button>) : null}</div>
            {/* お別れは取り返しがつかないので、大きいボタンにせず下の隅の小さな文字にする(押すと確かめの窓が出る。r1119-033 窓-24・27) */}
            <div className="mm-bye-row"><button type="button" className="mm-bye-sm" disabled={!!lock} onClick={() => setByeAsk({ ids: [cur.id] })} data-msx-r3-bye>{lock ? `お別れできません(${lock})` : 'このモンスターとお別れする'}</button></div></>}
          onClose={() => { setSel(null); setPage(fromGate ? 'gate' : 'list'); setMsg(''); }}/>);
      })() : null}
    </>);
    foot = tab === 'bye'
      ? <div className="v-ft">{/* お別れを選んでいる間は、やめるのは左上の「← 戻る」(B-9・窓-17) */}<button type="button" className="go" disabled={!pick.length} onClick={() => setByeAsk({ ids: pick.slice() })} data-msx-mm-bye>{`お別れする(${pick.length}体)`}</button></div>
      : null; // 戻るは左上の1つ(B-3)
  }
  // ---- 名前と染色を変える ----
  else if (page === 'edit' && cur && edit) {
    title = '名前と染色';
    body = (<div className="v-card" data-msx-r3-editbox>
      <div style={{ display: 'flex', justifyContent: 'center', height: 120 }}><MsxMmArt m={{ ...cur, colors: edit.colors, awake: 0 }} size={120}/></div>
      <label className="v-inp" style={{ display: 'flex' }}>
        <input type="text" value={edit.nick} maxLength={typeof MSX_NAME_MAX !== 'undefined' ? MSX_NAME_MAX : 8} onChange={(e) => setEdit({ ...edit, nick: e.target.value.slice(0, typeof MSX_NAME_MAX !== 'undefined' ? MSX_NAME_MAX : 8), err: '' })} data-msx-r3-nick
          style={{ flex: 1, minWidth: 0, background: 'transparent', border: 0, outline: 'none', color: '#1e1b4b', font: 'inherit', fontSize: 16 }}/>
        <small>{(edit.nick || '').length} / {typeof MSX_NAME_MAX !== 'undefined' ? MSX_NAME_MAX : 8}文字</small>
      </label>
      {edit.err ? <div className="msx-note" style={{ color: '#fca5a5' }}>{edit.err}</div> : null}
      {typeof DyeRegionColorControls === 'function'
        ? <DyeRegionColorControls baseId={cur.species} count={typeof monsucDyeRegionCount === 'function' ? monsucDyeRegionCount(cur.species) : null} colors={edit.colors} tone="yellow"
          onChange={(idx, colorId) => { const n = edit.colors.slice(); while (n.length <= idx) n.push(null); n[idx] = colorId; setEdit({ ...edit, colors: n }); }}
          onCustom={(idx) => { const p = typeof _parseCustomColorId === 'function' ? _parseCustomColorId(edit.colors[idx]) : null; const h = p ? (p.h + 40) % 360 : 200; if (typeof _encodeCustomColorId === 'function') { const n = edit.colors.slice(); while (n.length <= idx) n.push(null); n[idx] = _encodeCustomColorId(h, 70, 55); setEdit({ ...edit, colors: n }); } }}
          big names={typeof ASSISTANT_MASMON_DYE_PARTS !== 'undefined' && ASSISTANT_MASMON_DYE_PARTS[cur.species] ? ASSISTANT_MASMON_DYE_PARTS[cur.species].map((x) => x[0]) : null}/>
        : <div className="msx-note">染色はこの端末では使えません</div>}
    </div>);
    foot = <div className="v-ft"><button type="button" onClick={() => { setEdit(null); setPage('detail'); }}>キャンセル</button><button type="button" className="go" onClick={saveEdit} data-msx-r3-editsave>これで決める</button></div>;
  }
  else { body = <div className="msx-note">見つかりませんでした</div>; foot = null; }
  return (<>
    <style>{MSX_R3_CSS}</style><style>{MSX_MM_CSS}</style>{gateLook ? <style>{MSX_MG_CSS}</style> : null}
    {/* 左上の戻るは、その画面の1つだけの出口(B-3・B-9)。メモモンは入口へ戻る(前は下の帯と行き先が違い、一覧へ戻っていた) */}
    <MsxHd back="戻る" onBack={page === 'gate' ? onClose
      : page === 'list' && tab === 'bye' ? () => { setTab('list'); setPick([]); }
      : page === 'list' ? () => { setPage('gate'); setMsg(''); }
      : page === 'assist' && atab === 'rm' ? () => { setAtab('list'); setApick([]); }
      : page === 'assist' ? () => { setPage('gate'); setApick([]); setAsel(null); setAtab('list'); }
      : page === 'edit' ? () => { setEdit(null); setPage('detail'); } : () => setPage(page === 'detail' && fromGate ? 'gate' : 'list')} title={title}/>
    <div className="v-body r3 mm" data-msx-mm={page}>{body}</div>
    {foot}
    {fuseEl}
  </>);
}

const MSX_MM_CSS = `
.msx .mm{gap:0}
.msx .mm-gate{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:12px;padding-top:8px}
.msx .mm-desk{position:relative;flex:1 1 0;min-height:200px;border-radius:16px;overflow:hidden;background:#2b3a2c;border:2px solid #e9dfc3;box-shadow:0 4px 0 #4f4630}
/* 参考 mm-02 の組み立て: 右に助手の上半身、左に吹き出し。場面の高さに上限を付けて、助手が下に寄って上が大きく空かないようにする */
.msx .mm-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 60%}
.msx .mm-aid{position:absolute;right:-4%;bottom:0;height:92%;width:60%;object-fit:contain;object-position:right bottom;filter:drop-shadow(0 4px 8px #0008)}
.msx .mm-bub{cursor:pointer;position:absolute;z-index:1;left:10px;top:30%;max-width:62%;background:#fff;color:#1e1b4b;border-radius:14px;padding:10px 12px;font-size:13px;font-weight:900;line-height:1.5;box-shadow:0 4px 0 #0005}
.msx .mm-cards{display:flex;flex-direction:column;gap:4px;flex:none}
.msx .mm-keep{margin-top:4px;font-size:11px;font-weight:800;color:#c7d2fe;line-height:1.5}
/* 入口の板(41-place-ui.jsx の PlaceTile)を .msx の中でも同じ形に。.msx button{padding:0} と :active{scale} に負けないように(.msx button.mhg-plate と同じ手) */
.msx .mm-gate .mm-desk{flex:1 1 0;min-height:150px}
.msx .mm-gate button.mhp-tile{padding:6px 10px}
.msx .mm-gate button.mhp-tile.big{padding:8px 12px}
.msx .mm-gate button.mhp-tile.small{padding:6px 4px;min-height:56px}
.msx .mm-gate button.mhp-tile:enabled:active{transform:translateY(3px)}
.msx .mm-gate button.mhp-tile:disabled{filter:grayscale(1);opacity:.55;cursor:default}
.msx .mm-gate .mhp-row{margin-bottom:4px}
.msx .mm-gate .mhp-tile.big .mhp-tile-pic{width:auto;min-width:56px;padding:0 6px}
.msx .mm-pics{display:flex;align-items:flex-end;gap:2px}
@media (max-width:359px){.msx .mm-gate .mhp-tile.small .mhp-tile-text>b{font-size:11px}.msx .mm-pics .mm-art{width:34px!important;height:34px!important}.msx .mm-gate .mhp-tile.big .mhp-tile-pic{min-width:44px;padding:0 4px}}
.msx .mm-memo{font-size:10.5px;color:#cbd5e1;font-weight:700;line-height:1.5}
.msx .mm-tabs{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin-top:6px}
.msx .mm-tabs button{min-height:44px;border-radius:12px;background:#1e1a36;border:1.5px solid #4a4380;font-size:13px;font-weight:900;text-align:center}
.msx .mm-tabs button.on{background:linear-gradient(90deg,#f472b6,#fb923c);border-color:#fde047}
.msx .mm-seg{display:flex;width:100%;margin-top:6px}.msx .mm-seg>button{font-size:13px;font-weight:900;text-align:center}.msx .mm-seg>button[aria-pressed="true"]:active{transform:translateY(3px)}
.msx .mm-tabs.sm{margin-top:0}.msx .mm-tabs.sm button{font-size:12px;border-radius:10px}
.msx .mm-why{display:flex;align-items:center;gap:8px;margin-top:6px}.msx .mm-why>.mm-hint{flex:1 1 auto;min-width:0;margin-top:0;font-size:13px;color:#e2e8f0}.msx .mm-why>.mhg-chip{flex:none}@media (max-width:359px){.msx .mm-why>.mm-hint{font-size:11px}}
.msx .mm-whyl{margin:8px 0;padding-left:18px;list-style:disc;font-size:13px;font-weight:700;line-height:1.6;color:#e2e8f0}
.msx .mm-hint{font-size:11px;font-weight:800;color:#f9a8d4;margin-top:6px;line-height:1.4}.msx .mm-hint.ok{color:#86efac}
.msx .mm-art{display:block;position:relative}
.msx .mm-gridw{flex:1 1 0;min-height:0;overflow-y:auto;background:#0f0c24;border:1px solid #3b3566;border-radius:14px;padding:8px 6px;margin-top:6px}
.msx .mm-gridw>.msx-note{text-align:center;margin:auto}
.msx .mm-ops{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:6px}
.msx .mm-ops>.msx-pt{flex:1 1 220px}
.msx .mm-ops .mm-sel{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis}
/* 1段目は探す欄と逆順、2段目に並べ替えと表示を同じ幅・同じ高さで並べる(表示だけ2段目に落ちて、ちぐはぐだった。2026-11-21 r1119-033 育-129・157) */
.msx .mm-ops>.msx-pt{flex-basis:100%}.msx .mm-ops .msx-pt-r{font-size:11.5px;border-radius:12px}
.msx .mm-bar{display:flex;align-items:center;gap:6px;margin-top:4px;flex-wrap:wrap}
.msx .mm-bar .cnt{flex:1;font-size:11px;font-weight:900;color:#e2e8f0;white-space:nowrap}.msx .mm-bar .cnt b{font-size:14px;color:#fde047}
/* 並べ替え・表示は薄い板(黄のふちは選択中の色なのでやめた・ui-rules §8) */
.msx button.mm-sel.mhg-plate{min-height:44px;font-size:13px}
@media (max-width:359px){.msx button.mm-sel.mhg-plate{font-size:11px}}
.msx .mm-opts{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.msx .mm-opts button{min-height:44px;border-radius:12px;background:#1e1a36;border:1.5px solid #4a4380;font-size:13px;font-weight:900;text-align:center}
.msx .mm-opts button.on{border-color:#fde047;background:#3b2f0b}
.msx .mm-byelist{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.msx .mm-byelist span{font-size:11px;font-weight:800;background:#0f172a;border-radius:8px;padding:2px 7px}
.msx .mm-top{display:grid;grid-template-columns:44% 1fr;gap:8px;margin-top:6px}
.msx .mm-l{position:relative;display:flex;flex-direction:column;align-items:center;background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px}
.msx .mm-nm{display:flex;align-items:center;gap:4px;max-width:100%}.msx .mm-nm b{font-size:13.5px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msx .mm-ed{flex:none;min-width:30px;min-height:30px;border-radius:9px;background:#2b3348;font-size:13px;text-align:center}
.msx .mm-sub{font-size:10.5px;font-weight:800;color:#cbd5e1}
.msx .mm-big{width:100%;aspect-ratio:1;max-height:150px;display:flex;justify-content:center}
.msx .mm-pw{display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:2px 5px;max-width:100%;background:#0f0d24;border-radius:10px;padding:2px 8px}
.msx .mm-pw .gd{font-style:normal;font-size:11px;font-weight:900;color:#fff;background:#7c3aed;border:1.5px solid #fde047;border-radius:8px;padding:0 5px}
.msx .mm-pw small{font-size:10px;color:#cbd5e1;font-weight:800;white-space:nowrap}.msx .mm-pw b{font-size:17px;font-weight:900;color:#fde047}
.msx .mm-fav{flex:none;min-width:30px;min-height:30px;border-radius:9px;background:#0f0d24;font-size:16px;color:#f43f5e;text-align:center}
.msx .mm-r{display:flex;flex-direction:column;gap:6px;min-width:0}
.msx .mm-st{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px 8px;display:flex;flex-direction:column;gap:5px}
.msx .mm-st .row{display:grid;grid-template-columns:auto 1fr;grid-template-areas:'k v' 'b b';column-gap:6px;font-size:11px;font-weight:900}
.msx .mm-st .k{grid-area:k;white-space:nowrap}.msx .mm-st .v{grid-area:v;text-align:right;color:#fde047}
.msx .mm-st .bar{grid-area:b;height:5px;border-radius:3px;background:#0b0920;overflow:hidden}.msx .mm-st .bar i{display:block;height:100%;background:linear-gradient(90deg,#f472b6,#fb923c)}
.msx .mm-kv{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px 9px;display:flex;flex-direction:column;gap:4px}
.msx .mm-kv div{display:flex;gap:8px;font-size:11px;font-weight:800;line-height:1.4}.msx .mm-kv b{flex:none;color:#f9a8d4;font-weight:900;min-width:5.5em}.msx .mm-kv span{min-width:0}
.msx .mm-apt{background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;text-align:center}
.msx .mm-apt small{display:block;font-size:10.5px;font-weight:900;color:#cbd5e1}.msx .mm-apt b{font-size:20px;font-weight:900;color:#fde047}
.msx .mm-apt .note{grid-column:1/-1;font-size:10px;color:#cbd5e1;font-weight:700;text-align:left}
/* 下のタブの中身は残りの高さを全部使う札にする(下に空きを残さない・決まりは48pxまで) */
.msx .mm-low{flex:1 1 0;min-height:120px;overflow-y:auto;margin-top:6px;background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px}
.msx .mm-low>.mm-kv{background:none;border:0;padding:0}
.msx .mm-tech{display:grid;grid-template-columns:52% 1fr;gap:6px}
.msx .mm-tg{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;align-content:start}
.msx .mm-tg .hd{font-size:10.5px;font-weight:900;text-align:center;border-radius:8px;background:#334155;padding:1px 0}
.msx .mm-tg .tc,.msx .mm-tg .no{aspect-ratio:1;min-height:0;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:16px}
.msx .mm-tg .tc{background:#3b2a6b;border:1.5px solid #a78bfa}.msx .mm-tg .tc.lk{background:#1e293b;border-color:#475569;opacity:.7}
.msx .mm-tg .tc.on{border-color:#fde047;box-shadow:0 0 0 2px #fde047}.msx .mm-tg .no{background:#0f0d24;border:1px dashed #334155}
.msx .mm-td{background:#1e1a36;border:1px solid #3b3566;border-radius:12px;padding:6px 8px;display:flex;flex-direction:column;gap:3px;min-width:0}
.msx .mm-td b{font-size:12.5px;font-weight:900;color:#fde047;line-height:1.3}
.msx .mm-td div{display:flex;justify-content:space-between;gap:4px;font-size:10.5px;font-weight:800}.msx .mm-td em{font-style:normal;color:#fff}
.msx .mm-td .nt{color:#94a3b8;font-size:10.5px}
.msx .msx-md-head{display:flex;gap:4px;margin-bottom:4px}
/* 押す所を 44px にし、何のボタンかを字で添える(2026-11-20 r1119-033 育-151・育-156) */
.msx .msx-md-head button{flex:1 1 0;min-width:44px;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:10px;background:#0f0d24;border:1px solid #4a4380;font-size:17px;line-height:1}
.msx .msx-md-head button small{font-size:9.5px;font-weight:900;color:#cbd5e1;white-space:nowrap}
.msx .msx-md-head .mm-ed{color:#e2e8f0}
.msx .msx-md-grade{font-style:normal;font-size:10px;font-weight:900;color:#fff;background:#7c3aed;border:1.5px solid #fde047;border-radius:8px;padding:0 5px;margin-left:3px}
.msx .mm-acts{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:6px;margin-top:6px}
.msx .mm-acts button{min-height:44px;border-radius:12px;background:#2b3348;font-size:12.5px;font-weight:900;text-align:center}
.msx .mm-acts button:disabled{opacity:.5}
/* お別れは取り返しがつかないので、貸し出すと同じ見た目にしない(2026-11-20 r1119-013 ⑥ API 点検) */
.msx .mm-acts:empty{display:none}
.msx .mm-acts{grid-auto-columns:minmax(0,1fr)}
.msx .mm-bye-row{display:flex;justify-content:flex-end;margin-top:4px}
.msx .mm-bye-sm{min-height:44px;padding:0 6px;font-size:11.5px;font-weight:800;color:#fca5a5;text-decoration:underline;text-underline-offset:3px;background:none}
.msx .mm-bye-sm:disabled{color:#94a3b8;text-decoration:none;opacity:.8}
/* 詳細の下は「貸し出す」「お別れ」「閉じる」の3段で約170pxを使い、アシストの札や技の段が切れていた(API 総点検① 2026-11-23 X4・X9・X10・X12)。
   貸し出すとお別れを1行に並べて2段にし、空いた高さを中身に回す。貸し出すは押せないボタンに見えない色の主ボタンにする */
.msx .msx-md-foot:has(>.mm-acts){display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:8px;align-items:center}
.msx .msx-md-foot:has(>.mm-acts)>.mm-hint{grid-column:1/-1}
.msx .msx-md-foot:has(>.mm-acts)>.mm-teach{grid-column:1/-1}
.msx .msx-md-foot:has(>.mm-acts)>.mm-acts{margin-top:4px}
.msx .msx-md-foot:has(>.mm-acts)>.mm-bye-row{margin-top:4px}
.msx .mm-acts button{background:linear-gradient(90deg,#fb923c,#f97316);color:#fff;box-shadow:0 2px 0 #9a3412}
`;

// ---- 本編の M/B管理 から開く口(2026-11-14 社長「M/B管理からもマスモンボックス(モンサク)を開けるように」) ----
// 公開の印 monheroSuccess が偽のあいだは札を出さない(msxReleased)。開くのはモンサクと同じマスモンボックス(見る・詳細・ハート・お別れ)
// 本体(60-app.jsx)は M/B管理 の札で msxOpenBox() を呼び、MonheroSuccessBoxHost を1つ置くだけ(助手ライフの AssistantLifeSuccessHost と同じ形)
const MSX_BOX_HOST = { open: null, subs: new Set(), set(v) { this.open = v; this.subs.forEach((f) => { try { f(v); } catch (e) {} }); } };
const msxOpenBox = () => { if (typeof msxReleased === 'function' && msxReleased()) MSX_BOX_HOST.set({ at: Date.now() }); };
function MonheroSuccessBoxHost({ callNameOf, bondLvOf, onOpenChange }) {
  const [open, setOpen] = useState(MSX_BOX_HOST.open);
  useEffect(() => { const f = (v) => setOpen(v); MSX_BOX_HOST.subs.add(f); return () => { MSX_BOX_HOST.subs.delete(f); }; }, []);
  useEffect(() => { try { if (onOpenChange) onOpenChange(!!open); } catch (e) {} }, [!!open]);
  if (!open || typeof msxReleased !== 'function' || !msxReleased()) return null;
  return <MonheroSuccessScreen key={open.at} startView="box" onClose={() => MSX_BOX_HOST.set(null)} callNameOf={callNameOf} bondLvOf={bondLvOf}/>;
}
