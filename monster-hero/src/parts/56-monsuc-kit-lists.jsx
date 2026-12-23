// モンサクの木の画面の仕上げ(総点検 2026-12-22 の8・11・12・15位): 残っていた紺の札を木に・修行の技は絵だけ・一覧の下の空きに予定と助手のひとこと
// 見た目だけ。何も保存しない・木の画面(msxKit)のときだけ。素材は 56-monsuc-kit.jsx
const MSX_KIT_LISTS_CSS = `
/* 確認の窓のボタン。取り返しのつかない「お別れする」「外す」(quiet)は濃い木で小さく、「やめる」を明るい板で */
K .msx-sheet>.msx-btn{background:none!important;border:12px solid!important;border-image:var(--k-board) 40 fill/13px stretch!important;border-radius:0;box-shadow:none!important;color:var(--kc-board)!important;font-size:15px;font-weight:900;text-shadow:none;padding:2px 6px;min-height:50px}K .msx-sheet>.msx-btn::before,K .msx-sheet>.msx-btn::after{content:none}
K .msx-sheet>.msx-btn.go{border-image:var(--k-go) 48 fill/16px stretch!important;color:#fff!important;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}
K .msx-sheet>.msx-btn.go.quiet{border-image:var(--k-foot) 40 fill/12px stretch!important;color:var(--kc-foot)!important;-webkit-text-stroke:0;text-shadow:0 1px 0 #2b1405;font-size:13px;min-height:44px;width:64%;margin-left:auto;margin-right:auto;order:2}K .msx-sheet>.msx-btn.sub{order:1}K .msx-sheet:has(>.msx-btn.quiet){display:flex;flex-direction:column;gap:8px}K .msx-sheet:has(>.msx-btn.quiet)>*{flex:none}K .mm-byelist span{background:#5a3a1c;color:#ffe6ac}
/* アシスト効果の説明・大会の札・技の空きます・小さい札 */
K .ap-big{background:var(--kc-panel);border-color:#c9963f}K .ap-big .ic{background:#0d0704}K .ap-pt .slot.on{background:#5a3410;border-color:#c9963f}
K .ap-big button.mhg-plate.ap-pm{height:44px;border-width:11px!important}K .ap-big button.mhg-plate.ap-pm.sym::before{content:'';display:block;inset:auto;left:50%;top:50%;opacity:1;border-radius:0;box-shadow:none}
K .v-cup2>.v-tapmk{background:linear-gradient(135deg,#0000 0 50%,#c9963f 50% 100%)}K .v-cup2 .lg{background:#0d0704;box-shadow:inset 0 0 0 1px #c9963f55}K .v-cup2 .pzc .pc{background:#2a180c;border-color:#8a6330}K .v-cup2:not([class*="g-"]) .tx .hd .gr2,K .v-cupmon b small:not(.now){background:#5a3a1c;color:#ffe6ac}
K .msx-md-tg .no{background:#0d0704;border-color:#5e3417;color:#8a6330}
K .mm-why button.mhg-chip{background:none!important;border:10px solid!important;border-image:var(--k-foot) 40 fill/11px stretch!important;border-radius:0!important;box-shadow:none!important;color:var(--kc-foot)!important;padding:0 8px 0 2px!important}
/* 修行: 技の札は絵だけ。名前は右に大きく */
K .r3 .msx-md-tg.q .tc .tg-nm{display:none}K .msx-md-tg.q .tc.got:not(.ok):not(.sel) .qb{background:#5a3a1c;color:#ffe6ac}
K .r3 .q-td.side .q-td-nm b{font-size:19px;line-height:1.2;color:#ffe6ac;word-break:auto-phrase;overflow-wrap:anywhere}K .r3 .q-td.side .q-td-nm em{font-size:12.5px}
K .r3 .q-td-act button{background:none;border:10px solid;border-image:var(--k-board) 40 fill/11px stretch;border-radius:0;color:var(--kc-board);font-size:12px;padding:0;min-height:44px}K .r3 .q-td-act button.off{background:none;border-image:var(--k-foot) 40 fill/11px stretch;color:var(--kc-foot)}K .r3 .q-td-act{flex-wrap:wrap}K .r3 .q-td-act button{flex:1 1 84px}
K .r3 .q-td .q-lock>div:not(.ok){background:#2a180c;border-color:#8a6330}
/* 大会の受付: この先の大会 */
K .msx-ahead{margin:4px 7px 8px;padding:8px 10px;background:var(--kc-panel);border-radius:10px;box-shadow:0 0 0 1px #c9963f88}K .msx-ahead h4{margin:0 0 4px;font-size:13px;font-weight:900;color:#ffe6ac}
K .msx-ahead button{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:2px 0;text-align:left;color:#fff3d8;border-top:1px solid #c9963f44}K .msx-ahead .m{flex:none;width:3.2em;font-size:15px;font-weight:900;color:#ffd976}K .msx-ahead .n{flex:1 1 0;min-width:0;font-size:14px;font-weight:900;line-height:1.25}K .msx-ahead .n small{display:block;font-size:11px;font-weight:700;color:#e8cf9f}K .msx-ahead .p{flex:none;font-size:14px;font-weight:900;color:#ffd976}K .msx-ahead .a{flex:none;font-size:12px;color:#ffd976}
/* メモリアルモンスター: 少ないうちは、助手のひとこと */
K .mm-gridw:has(>.msx-aidnote){display:flex;flex-direction:column}K .msx-aidnote{flex:1 1 0;min-height:190px;margin-top:12px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;overflow:hidden}K .msx-aidnote img{flex:0 1 330px;min-height:0;max-width:100%;object-fit:contain;object-position:50% 100%}K .msx-aidnote p{flex:none;box-sizing:border-box;max-width:100%;margin:0 0 4px;border:12px solid;border-image:var(--k-talk) 34 fill/13px stretch;color:#3a2010;font-size:13.5px;font-weight:800;line-height:1.5;padding:0 4px;text-align:center}
/* 横: 一覧の丸を8つ並べ(M/Bの一覧と同じ)、助手のひとことは出さない。負けた画面の題字は額に収める */
K [data-msx-r3-over-ttl]{font-size:31px!important}.msx.kit.s320[data-msx-wood] [data-msx-r3-over-ttl]{font-size:24px!important}.msx.kit.s320[data-msx-wood] .v-ft>button:has(+[data-msx-r3-again]){font-size:12.5px!important;letter-spacing:-.05em;white-space:nowrap}
L .msx-aidnote{display:none}L .mm-gridw :has(>[data-msx-assist-mon]){grid-template-columns:repeat(8,minmax(0,1fr))!important}L [data-msx-r3-over-ttl]{font-size:28px!important}
/* トレーニングの結果: 縦の小さい端末では、能力の見出しと下の細い行をしまって場面を高くし、判子の字とモンスターを大きく。横は親密度の札を吹き出しの上へ */
S .v-body:has(>.v-scene:is(.msx-trres,:has([data-msx-act]))) :is(.v-sthd,.v-b3){display:none}S .v-body:has(>.v-scene.msx-trres) .v-log{padding-top:3px;padding-bottom:3px}
S .v-scene.msx-trres .v-stamp:is(.ok,.ng,.zz){font-size:27px!important;-webkit-text-stroke-width:1.5px;text-shadow:0 2px 0 #9d174d;top:3px;left:16%}S .v-scene.msx-trres .v-stamp.ng{text-shadow:0 2px 0 #0f172a}S .v-scene.msx-trres .mon{height:66%!important;bottom:4%!important;left:22%!important}S .v-scene.msx-trres .gr{left:22%!important;bottom:0!important}
S .v-body:has(>.v-scene.msx-trres) .v-st small[data-ki]::before{display:none}S .v-body:has(>.v-scene.msx-trres) .v-st>div.up{transform:none!important;margin-left:0!important;margin-right:0!important}
L .v-scene.msx-trres .v-bchips{bottom:76px}
`.replace(/(^|[},])K(?= )/gm, (m, a) => a + MSX_KIT_H).replace(/(^|[},])L(?= )/gm, (m, a) => a + '.msx.kit.land[data-msx-wood]').replace(/(^|[},])S(?= )/gm, (m, a) => a + '.msx.kit.s320:not(.land)[data-msx-wood]');

// この先の月(同じ期のうち)の大会。出られる物を先に探し、1つも無ければ近い順に出す。押すとその月を開く
function MsxCupAhead({ SUC, s, vt, lastTurn, onGo }) {
  if (!msxKit() || typeof SUC.cupsOf !== 'function') return null;
  const all = [];
  for (let t = vt + 1; t <= lastTurn; t++) (SUC.cupsOf({ ...s, turn: t }) || []).forEach((c) => all.push({ t, c, ok: !!(c.entry && c.entry.ok) }));
  const okL = all.filter((x) => x.ok);
  const list = (okL.length ? okL : all).slice(0, 3);
  if (!list.length) return null;
  return (<div className="msx-ahead" data-msx-cup-ahead={okL.length ? 'ok' : 'all'}><h4>{okL.length ? 'この先 出られる大会' : 'この先の大会'}</h4>
    {list.map(({ t, c }) => <button type="button" key={`${t}${c.id}`} onClick={() => onGo(t)}><span className="m">{msxCalendar(t).month}月</span>
      <span className="n">{c.scenario ? c.name : msxR3CupName(c.sys, c.name)}<small>{msxR3Stars(c.star)}</small></span><span className="p">{msxFmt(Number(c.prizeMax) > Number(c.prize) ? c.prizeMax : c.prize)}G</span><span className="a" aria-hidden="true">▶</span></button>)}
  </div>);
}

// 一覧がすいているうちだけ、助手の絵とひとこと
const MSX_KIT_MEMO_LINES = Object.freeze({
  mua: '合体やお別れをしたモンスターは、｜ここで待ってるよ。｜編成に入れてあげてね!',
  atsu: '合体やお別れをしたモンスターは、｜ここに残るよ。｜編成に入れると｜力になってくれるぞ',
  kiki: '合体やお別れをしたモンスターは、｜ここで待ってるでつ。｜編成に入れてあげてほしいでつ',
});
function MsxKitMemoNote({ aid, count }) {
  if (!msxKit() || count > 8) return null;
  const a = MSX_KIT_MEMO_LINES[aid] ? aid : 'mua';
  return <div className="msx-aidnote" data-msx-memo-note={a}><img src={msxBody(a, 'happy')} alt=""/><p className="msx-kp">「{msxPh(MSX_KIT_MEMO_LINES[a])}」</p></div>;
}
