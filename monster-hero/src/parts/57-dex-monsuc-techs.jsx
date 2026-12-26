// ===== モンスター図鑑の技の画面: モンヒロサクセスの技 =====
// 2026-12-24 社長「図鑑はモンバトモンサクビークエ全部の技見れるようにしたいね」(r1223-546〜548): まだ覚えていない技も、名前も動きも最初から全部見せる。
//   技の数・並び・間合い・段・覚え方は、サクセスと同じ技表(ASSISTANT_MASMON_TECHS)から自動で作る。技が増えてもここは直さない。
//   フロリエルだけは、サクセスの芯が専用の名前の技に替える(data/monhero-success.js の florielTechs)ので、芯の techsOf を読む。
//   舞台はサクセスの試合と同じ演出(MsxBoutStage)。技の振り付け(data/bout-moves/<なかま>.js)は、この切り替えを開いた時に、その子の分だけ読む。
//   表示のみ。保存・ランキングには触れない。
const dexMonsucRaw = (sp) => { const S = typeof ASSISTANT_MASMON_TECHS !== 'undefined' && ASSISTANT_MASMON_TECHS && ASSISTANT_MASMON_TECHS.species; const L = S && Object.prototype.hasOwnProperty.call(S, sp) ? S[sp] : null; return Array.isArray(L) ? L : []; };
const dexMonsucHas = (sp) => typeof msxReleased === 'function' && msxReleased() && dexMonsucRaw(sp).length > 0;
const dexMonsucDistOf = (t) => (Array.isArray(t && t.dist) && Number.isInteger(t.dist[0]) ? Math.max(0, Math.min(3, t.dist[0])) : 0);
// 覚え方: 初めから / 能力の下限と、もとになる技の熟練
const dexMonsucLearn = (t, all) => {
  const L = (t && t.learn) || {}; if (L.start) return ['初めから覚えている'];
  const out = Object.entries(L.st || {}).map(([k, n]) => `${MSX_STAT_NAME[k] || k}${n}`);
  Object.entries(L.need || {}).forEach(([id, n]) => { const b = all.find((x) => x.id === id); if (b) out.push(`${b.name}の熟練${n}`); });
  return out.length ? out : ['—'];
};
const dexMonsucFoe = (sp) => (sp === 'Golem' ? 'Mocchi' : 'Golem');
// 相手選び(2026-12-25 社長「好きな子を選べる」r1223-799)。図鑑で出会った子だけ + 何も選んでいない時の相手。選んだ相手は新しいキーに種の id だけを残す
//   無い・壊れている・もう選べない子の時は、何も選んでいない時の相手(dexMonsucFoe)に戻す。保存した値は書き直さない
const DEX_TECH_FOE_KEY = 'mh_dex_tech_foe_v1';
const dexMonsucFoeList = (sp, seen) => dexMonsterList().filter((m) => (Array.isArray(seen) && seen.includes(m.id)) || m.id === dexMonsucFoe(sp));
const dexMonsucFoeOf = (sp, saved, list) => (typeof saved === 'string' && list.some((m) => m.id === saved) ? saved : dexMonsucFoe(sp));
// 会場選び(2026-12-25 社長「バトル会場もかえれるようにしたい」r1223-803)。サクセスの試合の8つから。選んだ会場は新しいキーに名前だけを残す
//   無い・壊れている・知らない名前の時は、今までのスタジアム。保存した値は書き直さない。会場の絵は、選んだ物だけを舞台が読む(窓に並べるのは小さな絵 images/success/bout/thumb)
const DEX_TECH_VENUE_KEY = 'mh_dex_tech_venue_v1';
const DEX_TECH_VENUES = [['闘技場', ['debut', 'cup', 'hero', 'summit']], ['スタジアム', ['stadium', 'stadium-cup', 'stadium-hero', 'stadium-summit']]];
const DEX_TECH_VENUE_STEP = ['デビュー戦', 'ふつうの大会', 'ヒーロー記念', 'ヒーローズファイナル'];
const dexMonsucVenueOf = (v) => (typeof v === 'string' && Object.prototype.hasOwnProperty.call(MSX_BOUT_VENUES, v) ? v : 'stadium');
// 大きさは本物の試合と同じ(2026-12-25 社長「実際のバトルとサイズ感あってる？」r1223-803): 試合の画面の舞台(下の段・右の段を除いた残り)と同じ寸法で描き、図鑑の舞台の幅に合わせて丸ごと縮める。
//   縦に余る分は、上と下の空きを枠の外へ出す(大きい子の頭がボタンに重ならない割合)。測る道具: tools/monster/dex-tech-size-compare.js
const dexMonsucView = ([w, h]) => {
  const W = window.innerWidth, H = window.innerHeight, land = W > H, mw = Math.max(200, land ? W - (W < 700 ? 290 : 342) : W), k = Math.max(0.01, w / mw);
  const mh = Math.max(200, Math.ceil(h / k), land ? H : H - (W < 360 ? 296 : 316));
  const top = -Math.round((mh * k - h) * 0.55); return { w: mw, h: mh, k, top, see: [-top / k, (h - top) / k] };
};
// 技の名前を言葉の切れ目だけで折る(2026-12-25 社長「文字列がずれてる」: 「ブラック・チェ/イン」)。かたまりは nowrap なので、途中では絶対に折れない。
//   切れ目は字の種類の境(msaTechNameParts)+ 長いカタカナの中の言葉の境(下の表)。技が増えて表に無い長い言葉が出たら tools/monster/dex-tech-name-check.js が止める
const DEX_MONSUC_WORDS = Object.fromEntries('ローリン|モッチ サイコ|キネシス クロノ|キネシス ラブ|インパクト フライング|プレス コンビ|ネーション ライジング|ブースト バック|ナックル ドラゴン|パンチ ドラゴン|キック ギガ|ライトニング ファイト|クラウド コズミック|バン アストラル|レイ オーロラ|ゲート ドリル|アタック クリムゾン|ブレイク トリオ|ビーム∞ フラワー|ビーム シングル|ショット ミラージュ|シフト ソニック|ナイフ スタナー|ブリッツ フォルター|ブリッツ メテオ|ドライブ ライジング|レイヴ アサルト|レイド ダーク|ホウスト アクシズ|バレット アイス|ブレード アクア|ウェイブ アクア|ウィップ ダブル|バレッド プレゼント|キッス ドルフィン|ブロー アイス|コフィン ブラッド|ミスト クリスタル|レイン アクア|ブラスト ホワイト|ストーム クリスタル|アロー アクア|ウォール メリー|クリスマス ホワイト|エレジー グリーン|ライト ワンダー|ブレイズ メニー|ウィング メテオ|ストーム キャンディ|ボム パピヨン|バースト エターナル|アーク オーロラ|ハック コスモ|フルーツ シャドウ|レギオン ライス|シャワー ピコピコ|ハンマー 大きな|おとしもの グリン|ネーション ヴェノム|エッジ シールド|バッシュ エーテル|アイス モーニング|スター アサシン|クロウ アルカナ|フレア アサルト|アロー ブレード|ダンス バスター|ソード クリムゾン|ノヴァ ミラージュ|クロウ レクイエム|エンド デュアル|スラップ ナイト|サンダー ホーリー|ライトニング カオス|メガ|レイ エクリプス|キッス デュアル|キッス セイクリッド|レイ アビス|サンダー ツイン|ビッグ|バン ダーク|ライトニング カオス|コズミック アストラル|クロス|レイ エクリプス|ノヴァ ダイスキ|ライライ アビス|ヒール|レイド カオス|ファイト|クラウド セラフ|ハイ|キック カオス|ビッグ|バン ノヴァ|コズミック|バン ガッチョ|スラント ホリ|ゾンタル スター|バースト ピアノ|パラソル メロディ|タクト|ライト ぞうさん|ぴろぴろ ムーン|サルト|メロディー メロディ|キャンディ|ボム ドリーム|パワー メロメロ|ハート リボン|ウィング パウンド|メテオ ピンク|バースト キャンディ|レイン マリー|ランド|アーチ メロディ|タクト スウィート|パレード ブラック|ノート|ライト ベリー|スプラッシュ ナイトメア|アーク ダーク|オーロラ'.split(' ').map((x) => [x.replace(/\|/g, ''), x.split('|')]));
const dexMonsucNameParts = (name) => msaTechNameParts(name).flatMap((p) => { const m = p.match(/^(.*?)(・?)$/), w = Object.prototype.hasOwnProperty.call(DEX_MONSUC_WORDS, m[1]) ? DEX_MONSUC_WORDS[m[1]] : null; return w ? w.map((x, i) => (i === w.length - 1 ? x + m[2] : x)) : [p]; });
const dexMonsucNm = (name) => dexMonsucNameParts(name).map((p, i) => <React.Fragment key={i}>{i ? <wbr/> : null}<span className="dxm-w">{p}</span></React.Fragment>);

const DEX_MONSUC_CSS = `
[data-dex-skill-stage] .dxm-seg{flex:none;min-width:0}[data-dex-skill-stage] .dxm-seg .mhg-seg{display:flex;width:100%}
[data-dex-skill-stage] .dxm-seg .mhg-seg>button{padding:0 4px}
[data-dex-skill-stage] .dxm-stage .mbx-num,[data-dex-skill-stage] .dxm-stage .mbx-band{display:none}
[data-dex-skill-stage] .dxm-view{position:absolute;left:0;transform-origin:0 0}
[data-dex-skill-stage] .dxm-still{position:absolute;left:50%;bottom:8%;width:min(62%,260px);aspect-ratio:1;transform:translateX(-50%)}
[data-dex-skill-stage] .dxm-still>*{width:100%;height:100%}
.dxm-line{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;padding:2px 2px 4px}
.dxm-line button{min-height:44px;min-width:0;display:flex;align-items:center;justify-content:center;gap:6px;border:2px solid transparent;border-radius:10px;color:#fff6dc;font-weight:900;background:linear-gradient(#17251f,#1f302a) padding-box,linear-gradient(#0a0d0c,#5d6d65) border-box;-webkit-tap-highlight-color:transparent}
.dxm-line b{font-size:20px;line-height:1;color:var(--dc);text-shadow:0 1px 1px #000,0 0 4px #000}.dxm-line small{font-size:11px;font-weight:700;color:#e8efe9}
.dxm-line button[aria-pressed=true]{background:${rfStone('#4a6b5e', 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}.dxm-line button:active{transform:translateY(2px)}
.dxm-card{flex:none;min-width:0;padding:0 2px}
.dxm-pic{position:relative;width:64px;height:64px;border-radius:12px;overflow:hidden;border:2px solid var(--kc);background:#0f1f1a}.dxm-pic{--tgg:26%}.dxm-pic .tg-img{width:100%;height:100%;display:block;object-fit:cover}
/* 説明の札は、行の高さを全部 px で決める: 書体や中身(長い名前・長い覚え方)で高さが変わると、技を替えるたびに位置が動く */
.dxm-name{font-size:20px;line-height:23px;font-weight:900;color:#fff6dc;word-break:keep-all}.dxm-w{display:inline-block;vertical-align:top;white-space:nowrap}/* top: 書体がちがっても行の高さを変えない */.dxm-name.long{font-size:16px;line-height:23px}
.dxm-meta{margin-top:4px;font-size:11px;line-height:15px;font-weight:700;color:#d9e4dc}.dxm-head{display:flex;align-items:baseline;justify-content:space-between;gap:8px;min-height:24px}.dxm-head>b{flex:none;line-height:1;font-size:13px;font-weight:900;color:var(--kc)}
.dxm-gr{display:grid;grid-template-columns:4.4fr 3.4fr 6fr 6fr 5.2fr;margin-top:8px;padding:6px 0;border-block:1px solid #a98a4e88}
.dxm-gr>span{display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0;font-size:10px;font-weight:700;line-height:1;color:#c9d6cd;white-space:nowrap}.dxm-gr>span+span{border-left:1px solid #a98a4e55}
.dxm-gr b{position:relative;font-size:20px;line-height:1;font-weight:900;color:#fff6dc}.dxm-gr b.gSS,.dxm-gr b.gS{color:#fde047}.dxm-gr b.gA{color:#fb923c}.dxm-gr b.gB{color:#86efac}.dxm-gr b.gx,.dxm-gr b.gF,.dxm-gr b.gG{color:#9fb0a6}.dxm-gr sup{position:absolute;left:100%;top:-1px;font-size:12px;line-height:1}
.dxm-learn{margin-top:6px;font-size:13px;line-height:18px;font-weight:700;color:#fff6dc;min-height:18px}.dxm-learn.long{font-size:11px;letter-spacing:-.04em}.dxm-learn i{font-style:normal;line-height:0;font-size:11px;color:#ffe9a0;margin-right:8px}.dxm-learn span{white-space:nowrap}
.dxm-tiles{flex:none;display:flex;gap:4px;overflow-x:auto;overflow-y:hidden;touch-action:pan-x;overscroll-behavior:contain;margin-left:-2px;padding:4px 2px 2px 4px;min-width:0}
/* 名前は絵の真ん中。列は上の間合いのボタンと同じ4つの幅なので、絵と名前の真ん中がボタンの真ん中とそろう。5技からも同じ幅のまま横に送る */
.dxm-tiles button{flex:0 0 calc((100% - 12px)/4);min-width:0;display:flex;flex-direction:column;align-items:center;gap:5px;padding:0;border:0;background:none;color:#fff6dc;-webkit-tap-highlight-color:transparent}
.dxm-tiles .dxm-pic{box-shadow:0 3px 0 #0a0d0c}.dxm-tiles button:active .dxm-pic{transform:translateY(2px);box-shadow:0 1px 0 #0a0d0c}
.dxm-tiles button[aria-pressed=true] .dxm-pic{outline:3px solid #fde047}.dxm-tiles button[aria-pressed=true]{color:#fde047}
.dxm-tiles small{width:calc(100% + 4px);margin:0 -2px;min-height:28px;font-size:10px;line-height:14px;font-weight:700;letter-spacing:-.04em;text-align:center}.dxm-tiles small.tight{letter-spacing:-.08em}
[data-dex-skill-stage] .dxm-foe{position:absolute;right:6px;top:6px;z-index:3;margin:0;transition:opacity .15s}[data-dex-skill-stage] .dxm-foe.tiny{right:2px;top:2px;height:26px;padding:0 7px}[data-dex-skill-stage] .dxm-foe.tiny::before{inset:-9px -2px}[data-dex-skill-stage] .dxm-foe.hush{opacity:0;pointer-events:none}[data-dex-skill-stage] .dxm-foe .dxm-face{width:24px;height:24px;margin-left:-3px}
.dxm-face{flex:none;display:block;border-radius:999px;overflow:hidden;background:#8fa99c}/* 黒い子(モノリス・ザン・イルミネ)が沈まない明るさ */
/* 続きの印(2026-12-25 r1223-815): 列の右に続きがある間だけ出す。押すと次へ送る。絵の高さの真ん中・絵の外の余白に置き、技の絵と名前に重ねない。横画面は右に置き場所を取る */
.dxm-rail{position:relative;flex:none;min-width:0}
.dxm-next{position:absolute;right:-8px;top:4px;width:16px;height:64px;padding:0;border:0;background:none;-webkit-tap-highlight-color:transparent}
.dxm-next svg{display:block;width:12px;height:20px;margin:auto 0 auto 3px}.dxm-next:active svg{transform:translateX(2px)}.dxm-face>*{width:100%;height:100%;object-fit:cover;display:block}
.dxm-foes{display:grid;grid-template-columns:repeat(auto-fill,minmax(76px,1fr));gap:8px}
.dxm-foes button{min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px 0 6px;border:2px solid #a98a4e55;border-radius:12px;background:#0f1f1a;color:#fff6dc;-webkit-tap-highlight-color:transparent}
.dxm-foes .dxm-face{width:52px;height:52px}.dxm-foes small{font-size:11px;line-height:14px;white-space:nowrap;font-weight:700;text-align:center;letter-spacing:-.04em}.dxm-foes small.long{font-size:10px}
.dxm-foes button[aria-pressed=true]{border-color:#fde047;color:#fde047}.dxm-foes button:active,.dxm-venues button:active{transform:translateY(2px)}
.dxm-tab{margin-bottom:12px}.dxm-tab .mhg-seg{display:flex;width:100%}.dxm-vh{margin:0 0 6px;font-size:13px;font-weight:900;color:#ffe9a0}
.dxm-venues{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-bottom:12px}
.dxm-venues button{min-width:0;padding:0 0 6px;border:2px solid #a98a4e55;border-radius:12px;overflow:hidden;background:#0f1f1a;color:#fff6dc;-webkit-tap-highlight-color:transparent}
.dxm-venues img{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;margin-bottom:6px}.dxm-venues small{display:block;font-size:11px;line-height:14px;font-weight:700;white-space:nowrap;letter-spacing:-.04em}
.dxm-venues button[aria-pressed=true]{border-color:#fde047;color:#fde047}
@media(max-width:359px){.dxm-next{height:52px}.dxm-meta{letter-spacing:-.05em}.dxm-learn{letter-spacing:-.08em}.dxm-line b{font-size:16px}.dxm-name{font-size:16px}.dxm-gr{margin-top:4px;padding:6px 0 4px}.dxm-gr b{font-size:16px}.dxm-learn{margin-top:4px;font-size:11px;line-height:15px;min-height:15px}.dxm-learn.long{letter-spacing:-.08em}.dxm-name.long{font-size:13px}.dxm-tiles .dxm-pic{width:52px;height:52px}}
@media(orientation:landscape) and (min-width:540px){
  [data-dex-skill-stage][data-dex-skill-seg]{grid-template-rows:auto auto minmax(0,1fr)}
  [data-dex-skill-stage][data-dex-skill-seg] .dxm-seg{grid-column:2;grid-row:2}
  [data-dex-skill-stage][data-dex-skill-seg] [data-attack-preview-stage]{grid-row:1/4}
  [data-dex-skill-stage][data-dex-skill-seg] .dex-skill-shelf{grid-row:3}
  [data-dex-skill-stage][data-dex-skill-seg=success]{grid-template-columns:minmax(0,1fr) minmax(280px,40%);grid-template-rows:auto auto minmax(0,1fr) auto}
  [data-dex-skill-stage][data-dex-skill-seg=success] [data-attack-preview-stage]{grid-row:1/4}
  [data-dex-skill-stage][data-dex-skill-seg=success]>.mh-screen-head.mh-screen-head{flex-wrap:nowrap}[data-dex-skill-stage][data-dex-skill-seg=success]>.mh-screen-head.mh-screen-head>div{flex-basis:auto}
  [data-dex-skill-stage] .dxm-line{grid-column:1;grid-row:4}
  .dxm-rail.wide{padding-right:12px}.dxm-next{right:0;width:12px}.dxm-next svg{width:10px;margin:auto 0 auto 2px}
  .dxm-tiles button{flex-basis:max(76px,calc((100% - 12px)/4))}.dxm-venues{grid-template-columns:repeat(4,minmax(0,1fr))}
  .dxm-learn{font-size:11px;line-height:15px;min-height:15px}
  [data-dex-skill-stage] .dxm-side{grid-column:2;grid-row:3/5;min-height:0;margin-left:-2px;padding-left:2px;overflow-y:auto;overscroll-behavior:contain}
}
@media(orientation:landscape) and (min-width:540px) and (max-width:700px){.dxm-tiles button{flex-basis:80px}}
@media(orientation:landscape) and (min-width:701px){.dxm-tiles small{min-height:42px}}/* 端末の字が大きい時に名前が3行になっても、下の説明を動かさない */
[data-dex-monsuc-door][data-dex-monsuc-door]{display:block;width:100%;border:2px solid transparent;border-radius:12px;background:${rfStone('#3f5d52', 30, 0, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #1d2a25}
.dxm-door{display:flex;align-items:center;gap:6px;width:100%;min-height:60px;padding:6px 8px;color:#fff6dc;text-align:left}
.dxm-door>span:first-child{flex:1;min-width:0;font-size:13px;font-weight:900;line-height:1.35}.dxm-door small{display:block;font-size:11px;font-weight:700;color:#ffe9a0}
.dxm-door .dxm-pic{--tgg:29%;flex:none;width:44px;height:44px;border-radius:8px}
.dxm-side{flex:none;display:flex;flex-direction:column;gap:6px;min-width:0}
`;
const DEX_MONSUC_DIST = [['零', '#ff8a7a'], ['近', '#ffd75a'], ['中', '#8fe39a'], ['遠', '#8cc8ff']];
const dexMonsucKind = (t) => (t.kind === 'wise' ? ['かしこさ技', '#6fd08a'] : ['ちから技', '#f5c04a']);

// 詳細の「技」タブから、サクセスの技の画面へ入る札。次に開く技の画面で、どの遊びから見せるかだけを渡す(保存しない)
let dexSkillGameNext = 'battle';
const dexTakeSkillGame = () => { const g = dexSkillGameNext; dexSkillGameNext = 'battle'; return g; };
function DexMonsucDoor({ mon, onOpen }) {
  if (!dexMonsucHas(mon.id)) return null;
  const L = dexMonsucRaw(mon.id), n = mon.id === 'Floriel' ? 0 : L.length, big = L.slice().sort((a, b) => (Number(b.rank) || 1) - (Number(a.rank) || 1)).slice(0, 3);
  return <TapCard data-dex-monsuc-door onClick={() => { dexSkillGameNext = 'success'; onOpen(); }}><style>{DEX_MONSUC_CSS}</style>
    <span className="dxm-door"><span>モンヒロサクセスの技<small>{n ? `${n}技・` : ''}動きも見られる</small></span>{big.map((t) => <span key={t.id} className="dxm-pic" style={{ '--kc': dexMonsucKind(t)[1] }}><MsxSkillArt t={t} uid="dexd"/></span>)}</span></TapCard>;
}

function DexMonsucTechs({ mon, colors, seen }) {
  const sp = mon.id;
  const [techs, setTechs] = useState(() => (sp === 'Floriel' ? [] : dexMonsucRaw(sp)));
  useEffect(() => {
    if (sp !== 'Floriel') return undefined; let on = true;
    msxLoad().then((x) => { if (on) setTechs((x && x.SUC && x.SUC.techsOf(sp)) || dexMonsucRaw(sp)); }).catch(() => { if (on) setTechs(dexMonsucRaw(sp)); });
    return () => { on = false; };
  }, [sp]);
  return techs.length ? <DexMonsucTechsBody key={sp} mon={mon} colors={colors} techs={techs} seen={seen}/> : <div data-attack-preview-stage className="dxm-stage" aria-busy="true"/>;
}

const dexMonsucFace = (m) => <span className="dxm-face">{m.faceIconUrl || m.iconUrl ? <img src={m.faceIconUrl || m.iconUrl} alt="" draggable={false} decoding="async"/> : <DexMonsterArt mon={m} alt=""/>}</span>;
// 相手と会場を選ぶ窓。1つの窓で切り替える(小さい舞台にボタンを2つ置くと、大きい子の頭に重なるため)。押したらその子・その会場に替えて閉じる
function DexMonsucSetSheet({ list, foe, venue, onFoe, onVenue, onClose }) {
  const [tab, setTab] = useState('foe');
  return <ModalSheet title={tab === 'foe' ? '相手を選ぶ' : '会場を選ぶ'} onClose={onClose} dataProps={{ 'data-dex-foe-sheet': '' }}>
    <div className="dxm-tab"><SegSwitch value={tab} onChange={(id) => { Audio_.se.tap(); setTab(id); }} items={[{ id: 'foe', label: '相手', attrs: { 'data-dex-set-tab': 'foe' } }, { id: 'venue', label: '会場', attrs: { 'data-dex-set-tab': 'venue' } }]}/></div>
    {tab === 'foe' ? <div className="dxm-foes" role="group" aria-label="相手">{list.map((m) => <button type="button" key={m.id} data-dex-foe={m.id} aria-pressed={m.id === foe} onClick={() => onFoe(m.id)}>{dexMonsucFace(m)}<small className={[...m.name].length > 6 ? 'long' : ''}>{m.name}</small></button>)}</div>
      : DEX_TECH_VENUES.map(([kind, ids]) => <React.Fragment key={kind}><h3 className="dxm-vh">{kind}</h3><div className="dxm-venues" role="group" aria-label={kind}>{ids.map((id, i) => <button type="button" key={id} data-dex-venue={id} aria-pressed={id === venue} onClick={() => onVenue(id)}><img src={`${MSX_BOUT_ART.imageDir}/thumb/${id}.webp`} alt="" draggable={false} decoding="async"/><small>{DEX_TECH_VENUE_STEP[i]}</small></button>)}</div></React.Fragment>)}
  </ModalSheet>;
}

function DexMonsucTechsBody({ mon, colors, techs, seen }) {
  const sp = mon.id, rows = useMemo(() => [0, 1, 2, 3].map((d) => techs.filter((t) => dexMonsucDistOf(t) === d).sort((a, b) => (Number(a.rank) || 1) - (Number(b.rank) || 1))), [techs]);
  const [pick, setPick] = useState(() => (rows.find((r) => r.length) || [])[0]);
  const dist = dexMonsucDistOf(pick);
  // 舞台へ渡す記録。技を選ぶたびに、(間合いが変わる時は)歩く行 → 技の行 → 立つ行 を足していく
  const base = (d) => ({ r: 1, d, ga: 50, gb: 50 });
  const standLog = (d) => [{ ...base(d), ev: 'stand', aHp: [1000], bHp: [1000], aMoves: [techs], bMoves: [[]] }];
  const [run, setRun] = useState(() => ({ pos: 0, log: standLog(dist) }));
  const [live, setLive] = useState(null);
  // 相手。保存を読み終わるまで(saved が undefined の間)は舞台を作らない(作ってすぐ作り直さない)
  const foes = useMemo(() => dexMonsucFoeList(sp, seen), [sp, seen]), [saved, setSaved] = useState(undefined), [foeOpen, setFoeOpen] = useState(false), [venueRaw, setVenueRaw] = useState(undefined);
  // 選んだ相手か会場の絵が読めない時(通信が切れているなど)は、この回だけ今までの相手とスタジアムで出す(plain)。保存した値には触れない。次に選んだ時・開き直した時に、選んだ物でもう1回ためす
  const [plain, setPlain] = useState(false), foe = plain ? dexMonsucFoe(sp) : dexMonsucFoeOf(sp, saved, foes), venue = plain ? 'stadium' : dexMonsucVenueOf(venueRaw);
  useEffect(() => { let on = true; storeGet(DEX_TECH_FOE_KEY, null).then((v) => { if (on) setSaved((o) => (o === undefined ? v : o)); }).catch(() => { if (on) setSaved((o) => (o === undefined ? null : o)); }); storeGet(DEX_TECH_VENUE_KEY, null).then((v) => { if (on) setVenueRaw((o) => (o === undefined ? v : o)); }).catch(() => { if (on) setVenueRaw((o) => (o === undefined ? null : o)); }); return () => { on = false; }; }, []);
  const pickFoe = (id) => { Audio_.se.tap(); setFoeOpen(false); setSaved(id); storeSet(DEX_TECH_FOE_KEY, id); swapTo(id, dexMonsucVenueOf(venueRaw)); };
  const pickVenue = (id) => { Audio_.se.tap(); setFoeOpen(false); setVenueRaw(id); storeSet(DEX_TECH_VENUE_KEY, id); swapTo(dexMonsucFoeOf(sp, saved, foes), id); };
  const swapTo = (f, v) => { setPlain(false); if (f !== foe || v !== venue) remake(); }; // いま出ている組と同じなら、舞台は作り直さない
  const onLive = (v) => { if (v === false && !plain && (foe !== dexMonsucFoe(sp) || venue !== 'stadium')) { setPlain(true); remake(); } else setLive(v); };
  const remake = () => {
    clearTimeout(timer.current); setLive('swap'); setRun({ pos: 0, log: standLog(dist) }); // 技の途中で替えても、立っている所から。舞台は key で丸ごと作り直す(一度閉じた描画面は使い回せない)
  };
  const box = useRef(null), timer = useRef(0), tilesRef = useRef(null); const [size, setSize] = useState([0, 0]);
  React.useLayoutEffect(() => {
    const el = box.current; if (!el) return undefined; const fit = () => setSize((o) => (o[0] === el.clientWidth && o[1] === el.clientHeight ? o : [el.clientWidth, el.clientHeight])); fit();
    if (typeof ResizeObserver === 'undefined') { window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }
    const ro = new ResizeObserver(fit); ro.observe(el); return () => ro.disconnect();
  }, []);
  const frames = useMemo(() => ambwFramesOf(run.log), [run.log]);
  const teams = useMemo(() => ({ A: { members: [{ species: sp, name: mon.name, colors: Array.isArray(colors) ? colors.slice() : [] }] }, B: { members: [{ species: foe, name: '' }] } }), [sp, foe, (Array.isArray(colors) ? colors : []).join(',')]);
  const infoOf = (log, e) => {
    if (e.ev !== 'tech') return { e, fx: {}, hitMs: 0, total: e.ev === 'move' ? 820 : 900, tier: 1 };
    const mk = monsucMotionKind(sp, msaTechInfo(log, e)), fx = msaFxOf(log, e, false, 1);
    return { e: { ...e, motionKind: mk }, fx, hitMs: fx.pre + msaMotionMs(mk).hit, total: Math.round(msaStepMs(e, teams.A, false, log, 1, monsucMotionKind)), tier: msaDmgTier(e.dmg, 1000, e, fx) || 1 };
  };
  const view = dexMonsucView(size);
  const tiny = size[0] < 300 && size[1] < 220; // 縦320の低い舞台: 相手のボタンは字だけにして、大きい子の頭に重ねない
  const now = infoOf(run.log, run.log[run.pos] || run.log[0]);
  // 1行の長さが過ぎたら次の行へ。最後の行(立つ)で止まる
  useEffect(() => {
    if (run.pos >= run.log.length - 1) return undefined;
    timer.current = setTimeout(() => setRun((r) => (r.pos < r.log.length - 1 ? { ...r, pos: r.pos + 1 } : r)), now.total);
    return () => clearTimeout(timer.current);
  }, [run]);
  const play = (t) => {
    const d = dexMonsucDistOf(t);
    setPick(t); if (live !== true) return;
    setRun((r) => {
      const log = r.log.slice(0, r.pos + 1), last = frames[r.pos] ? frames[r.pos].d : d;
      if (last !== d) log.push({ ...base(d), ev: 'move', side: 'A', to: d });
      log.push({ ...base(d), ev: 'tech', side: 'A', i: 0, ti: 0, move: t.id, name: t.name, kind: t.kind, p: 70, hit: true, guarded: false, crit: false, dmg: 60 + (Number(t.rank) || 1) * 45, foeHp: 800 }, { ...base(d), ev: 'rest' });
      return { log, pos: r.pos + 1 };
    });
  };
  // 選んだ技の絵が、端で切れずに全部見える所まで横へ送る(縦320・横画面で、右端の技が切れたままだった)
  React.useLayoutEffect(() => {
    const el = tilesRef.current, on = el && el.querySelector('[aria-pressed="true"]'); if (!on) return;
    const a = el.getBoundingClientRect(), b = on.getBoundingClientRect(), pad = 8;
    const by = b.left < a.left + pad ? b.left - a.left - pad : b.right > a.right - pad ? b.right - a.right + pad : 0;
    if (by) el.scrollLeft += by;
  }, [pick.id, size]);
  // 列の右に続きがあるか(wide = 列が画面より長い / next = まだ右がある)
  const [rail, setRail] = useState({ wide: false, next: false });
  const seeRail = () => { const el = tilesRef.current; if (!el) return; const over = el.scrollWidth - el.clientWidth, wide = over > 4, next = wide && over - el.scrollLeft > 4; setRail((o) => (o.wide === wide && o.next === next ? o : { wide, next })); };
  React.useLayoutEffect(seeRail, [pick.id, size, rail.wide]);
  const goNext = () => { Audio_.se.tap(); const el = tilesRef.current; if (el) el.scrollTo({ left: el.scrollLeft + el.clientWidth * 0.75, behavior: 'smooth' }); };
  const goDist = (d) => { if (d === dist || !rows[d].length) return; Audio_.se.tap(); play(rows[d][0]); if (tilesRef.current) tilesRef.current.scrollLeft = 0; };
  const opt = msxFxStageOpt(), stageOn = !!opt && msxBoutOn() && live !== false && saved !== undefined && venueRaw !== undefined, foeMon = foes.find((m) => m.id === foe);
  const learn = dexMonsucLearn(pick, techs), [kindName, kc] = dexMonsucKind(pick), moved = msxTechMoveTxt(pick).replace(/\u200b/g, '');
  const g = (k) => { const v = msaTechGrade(k, pick[k]); return <b className={`g${v === '−' ? 'x' : v}`}><MsaGradeTxt k={k} v={pick[k]}/></b>; };
  return <>
    <div ref={box} data-attack-preview-stage className="dxm-stage" data-dex-monsuc-stage={live === true ? 'live' : stageOn ? 'wait' : 'still'}>
      {stageOn && <div className="dxm-view" style={{ top: view.top, width: view.w, height: view.h, transform: `scale(${view.k})` }}><MsxBoutStage key={`${foe}|${venue}`} venue={venue} log={run.log} frames={frames} pos={run.pos} teams={teams} e={now.e} fx={now.fx} hitMs={now.hitMs} total={now.total} tier={now.tier} w={view.w} h={view.h} light={opt.light} shake={opt.shake} sound crowd={false} view={view.see} onLive={onLive}/></div>}
      {/* 舞台が出ている時だけ。技が出ている間は消して、飛び上がる子や大きい技に重ねない */}
      {live === true && foeMon && <ChipButton className={`dxm-foe${tiny ? ' tiny' : ''}${now.e.ev === 'tech' ? ' hush' : ''}`} data-dex-foe-open aria-haspopup="dialog" aria-label={`相手と会場を選ぶ(いまは${foeMon.name})`} icon={tiny ? null : dexMonsucFace(foeMon)} onClick={() => { Audio_.se.tap(); setFoeOpen(true); }}>相手・会場</ChipButton>}
      {foeOpen && <DexMonsucSetSheet list={foes} foe={foe} venue={venue} onFoe={pickFoe} onVenue={pickVenue} onClose={() => { Audio_.se.tap(); setFoeOpen(false); }}/>}
      {/* 動きを減らす設定や読み込み中の止め絵は、上下8%ずつ空けて低い舞台にも全身を収める */}
      {live !== true && live !== 'swap' && <div className="dxm-still" style={{maxWidth:size[1] ? size[1] * 0.84 : undefined}}>{mon.imgUrl ? dexMonsterArtImage(mon, mon.name, false, colors, null, false) : <DexMonsterArt mon={mon} alt={mon.name}/>}</div>}
    </div>
    <div className="dxm-line" role="group" aria-label="間合い">
      {DEX_MONSUC_DIST.map(([n, c], d) => <button type="button" key={n} data-dex-monsuc-dist={d} aria-pressed={d === dist} disabled={!rows[d].length} style={{ '--dc': c }} onClick={() => goDist(d)}><b>{n}</b><small>{rows[d].length}技</small></button>)}
    </div>
    <div className="dxm-side">
      <div className={`dxm-rail${rail.wide ? ' wide' : ''}`}><div ref={tilesRef} onScroll={seeRail} className="dxm-tiles mh-scroll" role="group" aria-label={`${MSA_DC_DIST[dist]}の技`}>
        {rows[dist].map((t) => <button type="button" key={t.id} data-dex-monsuc-tech={t.id} aria-pressed={t.id === pick.id} style={{ '--kc': dexMonsucKind(t)[1] }} onClick={() => { Audio_.se.tap(); play(t); }}>
          <span className="dxm-pic"><MsxSkillArt t={t} uid="dexl"/></span><small className={dexMonsucNameParts(t.name).some((x) => [...x].length > 7) || [...t.name].length > 11 ? 'tight' : ''}>{dexMonsucNm(t.name)}</small></button>)}
      </div>{rail.next && <button type="button" className="dxm-next" data-dex-monsuc-next aria-label="続きの技を見る" onClick={goNext}><svg viewBox="0 0 12 20" aria-hidden="true"><path d="M2 2 10 10 2 18Z" fill="#fde047" stroke="#0a0d0c" strokeWidth="2" strokeLinejoin="round"/></svg></button>}</div>
      <div className="dxm-card" data-dex-monsuc-card={pick.id} style={{ '--kc': kc }}>
        <div className="dxm-head"><span className={`dxm-name${[...pick.name].length > 11 ? ' long' : ''}`}>{dexMonsucNm(pick.name)}</span><b>{kindName}</b></div>
        <div className="dxm-meta">{[MSA_TECH_HABIT[pick.habit] ? MSA_TECH_HABIT[pick.habit][1] : '', moved].filter(Boolean).join('・') || '—'}</div>
        <div className="dxm-gr">
          <span>{g('power')}ダメージ</span><span>{g('hit')}命中</span><span>{g('gd')}ガッツダウン</span><span>{g('crit')}クリティカル</span><span><b>{pick.guts}</b>消費ガッツ</span>
        </div>
        <div className={`dxm-learn${learn.join('').length > 22 ? ' long' : ''}`}><i>覚え方</i>{learn.map((x, i) => <React.Fragment key={x}>{i ? '・' : ''}<wbr/><span>{x}</span></React.Fragment>)}</div>
      </div>
    </div>
  </>;
}
