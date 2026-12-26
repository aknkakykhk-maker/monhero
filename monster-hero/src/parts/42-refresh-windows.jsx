// 窓の見た目をそろえる(2026-12-26 社長「ここもしょぼいまま」)。素材の部品は 42-refresh-stone.jsx。
// ・窓は、石の箱 + 金の縁 + 題の石の帯。ボタンは石の板(主 = 金 / 控え = 緑の石 / 危ない事 = 赤い石)
// ・横に並ぶボタンは PlateRow(41-game-buttons.jsx)に入れる。高さ・上の端・下の端・字の中心がそろう
// ・助手の案内(お知らせ・紹介・ひとこと)は AssistantGuideSheet 1つにまとめる。窓ごとに手で書かない
// ・モンサクの中と、モンサクから開いた窓には当てない(refreshWindowClass で分ける)。カードの画面の藍色は 42-refresh-g.jsx が上に重ねる
// ・見張り: tools/ui/old-window-check.js(古い作りの窓が増えたら落ちる)・tools/ui/window-look-check.js(並んだボタンのずれを画面で測る)
const rfwBox = () => `linear-gradient(#14231eE0,#101c18E0) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,${RF_GOLD}`;
const refreshWindowsCss = () => `
/* 共通の窓の箱。42-refresh-skin.jsx の平らな決まり(同じ強さ)より後ろに置いて、石と金の縁を勝たせる */
${RF_H} :is(.mh-msheet.rf .mh-msheet-box,.mh-mframe.rf>div){border:3px solid transparent;border-radius:16px;background:${rfwBox()};box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H}[data-mh-card] :is(.mh-msheet.rf .mh-msheet-box,.mh-mframe.rf>div){background:linear-gradient(#142235e6,#0f1a2ae6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#2c4663,#2c4663) padding-box,${RF_GOLD}}
${RF_H} .mh-mframe.rf{background:#050d0ad9!important}
/* 題の帯: 窓の上の端まで届く石の1枚。下に金の線 */
${RF_H} .mh-mframe.rf .mh-win-hd{margin:-16px -16px 14px;padding:12px 16px 11px;border-radius:12px 12px 0 0;border-bottom:2px solid #e0ad45;color:#fff3cf;font-size:16px;background:${rfStone('#2f5247', 60, 0, '#0000')};${RF_CARVE}}
${RF_H} .mh-mframe.rf .mh-win-hd.danger{background:${rfStone('#6e2f26', 60, 0, '#0000')};color:#ffe2d6}
${RF_H}[data-mh-card] .mh-mframe.rf .mh-win-hd:not(.danger){background:${rfStone('#28425f', 60, 0, '#0000')}}
${RF_H} .mh-mframe.rf .mh-win-hd small{display:block;margin-top:2px;color:#e9dfc4;font-size:11px;font-weight:700;text-shadow:0 1px 2px #000}
/* 横に並ぶ板: 幅・高さ・字・角・余白・厚みを全部同じにして、色だけで主と控えを見分ける */
${RF_H} .mhg-row>.mhg-plate${RF_NM}{height:auto;min-height:52px!important;margin:2px 2px 8px!important;padding:0 4px;border-radius:12px!important;font-size:16px!important}
${RF_H} .mhg-row>.mhg-plate.thin${RF_NM}:enabled{border-width:3px;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12}
${RF_H} .mhg-row>.mhg-plate.thin${RF_NM}:enabled:active{transform:translateY(4px);box-shadow:inset 0 2px 5px #0008,0 0 0 1.5px #0a0d0c,0 1px 0 1.5px #3b2a12}
/* ボタンが1つだけの窓: どの窓でも同じ幅(6割・220pxまで)で真ん中に置く(2026-12-26 r1226-088) */
.mh-msheet .mh-msheet-ft>.mh-msheet-btn:only-child,.mh-msheet-box.guide .mh-msheet-ft>.mh-msheet-btn:only-child{flex:0 0 auto;width:60%;min-width:140px;max-width:220px;min-height:50px;font-size:16px!important}
/* 石の色ちがい(ModalSheet の stone="violet"): モンヒロビートの窓は紫の石 */
${RF_H} .mh-msheet.rf[data-stone=violet]{background:#07040fd9!important}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-box{background:linear-gradient(#1c1330e6,#120c22e6) padding-box,var(--rf-st,none) 0 0/240px padding-box,linear-gradient(#46346b,#46346b) padding-box,${RF_GOLD}}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-hd{background:${rfStone('#4a3378', 60, 0, '#0000')}}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-ft{background:#150e26;border-top-color:#58457f}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-msheet-btn:not(.go,.danger)${RF_NM}:enabled{background:${rfStone('#66539a', 150, 40)}!important}
/* もらった物の行: 磨いた面に、円い石の台の絵 → 名前 → 数 */
${RF_H} .mh-win-item{display:flex;min-height:52px;align-items:center;gap:10px;padding:4px 12px 4px 6px;border:1px solid #47574f;border-radius:10px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000}
${RF_H}[data-mh-card] .mh-win-item{border-color:#3a516b;background:linear-gradient(#0b1420,#142235)}
.mh-win-item>.pic{display:grid;flex:none;width:44px;height:44px;place-items:center}.mh-win-item>.nm{flex:1;min-width:0;text-align:left;font-size:13px;font-weight:900;line-height:1.3;color:#fff6dc}.mh-win-item>b{flex:none;color:#ffd96a;font-size:17px;font-weight:900;white-space:nowrap;font-variant-numeric:tabular-nums}
@media(max-height:460px){.mh-win-item.mh-win-item{min-height:42px;gap:6px;padding:2px 8px 2px 4px}.mh-win-item>.pic{width:34px;height:34px}.mh-win-item>.pic>*{transform:scale(.8)}.mh-win-item>.nm{font-size:12px}.mh-win-item>b{font-size:14px}}
/* ---- 助手の案内の窓: 画面の下に置く石の窓。助手の顔と吹き出しが主役 ---- */
.mh-msheet.at-bottom{align-items:flex-end;padding:max(10px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left))}
.mh-msheet-box.guide{max-width:460px}
.mh-gd-pic{display:block;width:100%;max-height:min(40vh,300px);margin:0 0 10px;border-radius:10px;object-fit:contain}
.mh-gd-talk{display:flex;align-items:flex-end;gap:12px}
.mh-gd-says{display:flex;flex:1;min-width:0;flex-direction:column;gap:8px}
.mh-gd-say{position:relative;padding:11px 13px;border:2px solid var(--who,#f472b6);border-radius:12px;background:#10201b;color:#fff;font-size:14px;font-weight:700;line-height:1.6;text-align:left}
.mh-gd-say:last-child::before{content:"";position:absolute;left:-10px;bottom:16px;border:8px solid transparent;border-left-width:0;border-right-color:var(--who,#f472b6)}
.mh-gd-note{margin:8px 0 0;text-align:center;font-size:11px;font-weight:700;color:#cdbf9b}
.mh-gd-count{display:block;margin-top:1px;font-size:11px;font-weight:700;opacity:.85;font-variant-numeric:tabular-nums}
.mh-msheet-box.guide .mh-msheet-ft{gap:8px}
.mh-msheet-box.guide .mh-msheet-btn{flex:1 1 0;min-height:50px;font-size:16px!important;white-space:nowrap}
/* 選ぶ行(助手・時刻の形など): 磨いた面。選択中は黄のふち */
.mh-win-pick{display:flex;width:100%;min-height:72px;align-items:center;gap:10px;padding:8px 12px;border:2px solid #47574f;border-radius:12px;background:#10201b;box-shadow:inset 0 1px 3px #000,0 3px 0 #0a0d0c;color:#fff6dc;text-align:left}
.mh-win-pick.center{min-height:62px;justify-content:center;text-align:center}
.mh-win-pick.off{opacity:.72;box-shadow:inset 0 1px 3px #000}
button.mh-win-pick:active{transform:translateY(2px);box-shadow:inset 0 1px 3px #000,0 1px 0 #0a0d0c}
.mh-win-pick[aria-pressed=true]{border-color:#fde047;background:#2a3b1f}
${RF_H} .mh-win-pick{background:${RF_POLISH}}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-pick{border-color:#5a4d92;background:linear-gradient(#0008,#0000 50%),#1b1338}
${RF_H} .mh-msheet.rf[data-stone=violet] .mh-win-pick[aria-pressed=true]{border-color:#fde047;background:${rfStone('#7a6cb8', 60, 0, '#0000')}}
@media(max-height:460px){.mh-msheet.at-bottom .mh-msheet-box.guide{max-width:min(680px,100%)}.mh-gd-say{padding:8px 11px;font-size:13px;line-height:1.5}.mh-msheet-box.guide .mh-msheet-btn{min-height:44px}.mh-msheet-box.guide.pic .mh-msheet-bd{display:grid;grid-template-columns:minmax(0,38%) minmax(0,1fr);column-gap:14px;align-items:center}.mh-gd-pic{margin:0;max-height:54vh}}
@media(max-width:359px){.mh-gd-talk{gap:9px}.mh-gd-say{padding:9px 10px;font-size:13px}.mh-msheet-box.guide .mh-msheet-btn{padding:0 6px}}
`;
// 案内の文。名前・日時・曲名・数と単位で割らない部品で折る(2026-11-28 総点検)
//   「♪」「☆」「♡」だけが行の頭に来ないよう、前の言葉へくっつける
//   keep … 途中で割らない言葉(フレンドの名前「テスト2さん」など、決まった言葉でない物)
const assistantGuideText = (text, keep = []) => {
  if (typeof text !== 'string' || typeof xmasNovelWrapPlan !== 'function') return bubbleWrap(text);
  const plan = xmasNovelWrapPlan(text).map((p) => ({ ...p }));
  for (let i = 1; i < plan.length; i += 1) {
    const m = plan[i - 1].space ? null : /^[♪☆★♡♥]+/.exec(plan[i].t);
    if (m) { plan[i - 1].t += m[0]; plan[i].t = plan[i].t.slice(m[0].length); }
  }
  const spans = keep.filter((x) => x && x.length <= 12).flatMap((x) => { const out = []; for (let at = text.indexOf(x); at >= 0; at = text.indexOf(x, at + x.length)) out.push([at, at + x.length]); return out; });
  const list = []; let pos = 0;
  for (const p of plan) { // 言葉の中の切れ目は、前の切れ端とつなぐ
    const last = list[list.length - 1];
    if (last && spans.some(([from, to]) => pos > from && pos < to)) list[list.length - 1] = { t: last.t + p.t, keep: true, space: false }; else list.push(p);
    pos += p.t.length;
  }
  return <>{list.filter((p) => p.t).map((p, i, all) => <React.Fragment key={i}>{i > 0 && !p.space && !all[i - 1].space && <wbr/>}{p.keep ? <span style={{ whiteSpace: 'nowrap' }}>{p.t}</span> : p.t}</React.Fragment>)}</>;
};
// 助手の案内の窓。
//   who / expression … 話す助手と表情 / title・count … 題と「1 / 3」/ say … 吹き出し1つの中身 / says … 吹き出しを何個も出す時の並び(文の切れ端の並びを渡さない)
//   image … 案内の絵 / note … 下の1行の注 / head・children … 吹き出しの上・下に足す物(一覧など)
//   actions … 足のボタン [{ label, kind: '' | 'go' | 'danger', onClick, back, props }]。控えが左・主が右の順で渡す
const AssistantGuideSheet = ({ who, expression = 'happy', title = null, label = '', count = '', say = null, says = null, image = null, imageAlt = '', note = '', head = null, children = null, actions = [], zIndex = 75000, dataProps = null }) => {
  const low = typeof window !== 'undefined' && (window.innerWidth < 360 || window.innerHeight < 460);
  const [picOk, setPicOk] = React.useState(true);
  React.useEffect(() => { setPicOk(true); }, [image]);
  const lines = (says || [say]).filter((x) => x != null && x !== '');
  const showPic = !!image && picOk;
  return (
    <ModalSheet place="bottom" size={`guide${showPic ? ' pic' : ''}`} label={label} zIndex={zIndex} dataProps={dataProps}
      title={title == null ? null : <>{title}{count ? <small className="mh-gd-count">{count}</small> : null}</>}
      footer={<>{actions.filter(Boolean).map((a, i) => <ModalSheetButton key={i} kind={a.kind || ''} back={!!a.back} disabled={!!a.disabled} onClick={a.onClick} {...(a.props || {})}>{a.label}</ModalSheetButton>)}</>}>
      {/* 絵が読めなかったら黙って消す(壊れた画像のアイコンを残さない) */}
      {showPic && <img data-update-notice-image src={image} alt={imageAlt} onError={() => setPicOk(false)} decoding="async" className="mh-gd-pic"/>}
      <div>
        {head}
        {lines.length > 0 && <div className="mh-gd-talk" style={{ '--who': who ? who.accent : undefined }}>
          {who && <AssistantFace who={who} size={low ? 64 : 88} accent={who.accent} expression={expression}/>}
          <div className="mh-gd-says">{lines.map((line, i) => <div key={i} className="mh-gd-say" style={bubbleWrapStyle()}>{line}</div>)}</div>
        </div>}
        {children}
        {note ? <p className="mh-gd-note">{note}</p> : null}
      </div>
    </ModalSheet>
  );
};
