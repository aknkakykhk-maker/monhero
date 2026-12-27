// 全画面の一新: 対戦の合間の選ぶ画面の並べ方(2026-12-23 総点検の4位・6位)。AUTO設定の距離のボタン(21位)と、入・切の見分け(23位)もここ。色と石は 42-refresh-e.jsx、ここは場所と大きさだけ。
// ・選んだ数の印(×1)は、札の右上の角の金の札。数字の列に割り込ませない
// ・小さい縦(320×568 など)は、札を横1列の細長い4枚でなく 2×2 に
// ・横向き(端末を横・縦横ボタンで回した横)は、画面いっぱいに使う。左 = 題・立っているモンスター・決めるボタン / 右 = 選ぶ札
const RefreshRunParty = ({ slots }) => {
  const mons = (Array.isArray(slots) ? slots : []).filter(Boolean);
  if (!mons.length) return null;
  return <div className="mhrun-party" data-n={mons.length} aria-hidden="true">{mons.map((mon, i) => <span key={`${mon.id}-${i}`}>{!mon.imgUrl ? <b>{mon.emoji}</b>
    : Array.isArray(mon.colors) && mon.colors.some(Boolean) ? <DyedMonsterImage baseId={mon.id} src={mon.imgUrl} alt="" draggable={false} masuColors={mon.colors}/> : <RfbArt src={mon.imgUrl} maxHeight={120}/>}</span>)}</div>;
};
const refreshRunCss = () => {
  const LAMP = `${RF_H} .mhg-tag.lamp.lamp:not(:is(.msx,.mhdg,.mhgx,.alu) *)`;
  const wide = 'data-mh-portrait-layout="true"]:has(.mh-phase)', P = '.mh-phase.mh-ph-bg', T = `${P}[data-screen="training"]`, C = `${P}[data-screen="teaching"]`, W = `${P}[data-wave-result]`, TT = `${T}:has([data-tactics-training-target])`, A = `${P}[data-pick-screen="ally"]`, L = `${P}[data-screen="pick-slot"]`, U = `${P}[data-screen="upgrade-skill"]`;
  return `
.mhrun-party{display:none}
/* 選んだ数: 右上の角 */
${RF_H} ${T} .mh-phase-count.mh-phase-count{position:absolute!important;left:auto!important;bottom:auto!important;top:-1px!important;right:-1px!important;display:flex;width:44px!important;height:30px!important;align-items:center;justify-content:center;padding:0!important;border-radius:0 11px 0 13px;clip-path:none;color:#2f1b02;font-size:16px!important;text-shadow:0 1px 0 #fff6;background:linear-gradient(#ffe48a 0 42%,#e2b048 42%);box-shadow:-1px 1px 0 1.5px #0a0d0c}
${RF_H} ${T} .mh-phase-count::after{display:none}
${RF_H} ${T} button[data-ph-on] .mh-phase-card-name{padding-right:30px}
/* アシストカードの強化の札: 前の名前は打ち消し線でなく「前の名前 →」 */
${RF_H} ${C} .mh-ph-frame .line-through{margin-bottom:1px;color:#f1dcff;font-size:10px;font-weight:700;line-height:1.25;text-decoration:none;white-space:nowrap}
${RF_H} ${C} .mh-ph-frame .line-through::after{content:" →"}
/* 選んだ1回だけを取り消す小さい札: 指で押せる高さ */
${RF_H} ${T} button[aria-label$="を取り消す"]{min-height:42px}
/* 小さい縦: 2×2 */
@container (max-height:560px) and (max-width:480px){
${RF_H} ${T} .mh-phase-cards{grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(2,minmax(0,1fr))!important}
${RF_H} ${T} .mh-phase-cards .mh-phase-card{padding:8px!important}
${RF_H} ${T} .mh-phase-cards .mh-phase-card-icon{display:flex!important;width:28px;height:28px}
${RF_H} ${T} .mh-phase-cards .mh-phase-card>span:has(>.mh-phase-card-icon){gap:5px}
${RF_H} ${T} .mh-phase-count.mh-phase-count{width:32px!important;height:24px!important;font-size:13px!important}
${RF_H} ${T} button[data-ph-on] .mh-phase-card-name{padding-right:0}
${RF_H} ${T} .mh-phase-cards :is(.mh-phase-stat-label){display:inline!important;font-size:10px}
${RF_H} ${T} .mh-phase-cards .mh-phase-bar{display:flex!important}
${RF_H} ${T} .mh-phase-cards .mh-phase-card-name{font-size:13px!important}
${RF_H} ${T} .mh-phase-cards .mh-phase-card-nums{font-size:11px!important;letter-spacing:-.04em}
${RF_H} ${T} .mh-phase-cards .mh-phase-gain{font-size:28px}}
/* 小さい縦のタクティクス(1体ずつ選ぶ): 上に誰の番かが入るぶん、札の印と棒を外して数字を残す */
@container (max-height:560px) and (max-width:480px){
${RF_H} ${TT} .mh-phase-cards :is(.mh-phase-card-icon,.mh-phase-bar){display:none!important}
${RF_H} ${TT} .mh-phase-cards .mh-phase-card{gap:1px!important;padding:6px 8px!important}
${RF_H} ${TT} .mh-phase-cards .mh-phase-gain{font-size:22px}
${RF_H} ${TT} .mh-phase-cards .mh-ph-cell{padding-block:1px}}
${RF_H} ${T} .mh-phase-stat-label{white-space:nowrap}
/* 横向き: 縦長の枠をやめて、画面いっぱい */
@media(orientation:landscape) and (max-height:520px){${RF_H} #root>div[${wide}{max-width:none!important}}
${RF_H} #root>div[data-mh-view-rotation="true"][${wide}{max-width:none!important}
/* ---- AUTO設定の配置距離: 色の石。選んだ1つだけ明るい石 + 太い金の縁 ---- */
${[['', '#4a5f57', '#33433d'], ['0', '#c0463a', '#54231d'], ['1', '#c9952a', '#523c12'], ['2', '#2f9a6c', '#17402f'], ['3', '#3f7fd0', '#1c3557']].map(([k, on, off], i) => [':nth-child(' + (i + 1) + '):nth-last-child(' + (5 - i) + ')', i ? ':nth-child(' + i + '):nth-last-child(' + (5 - i) + ')' : ''].filter(Boolean).map((n) => `${RF_H} [data-mb-auto-ally] .grid>button[aria-pressed]${n}{border:2px solid transparent!important;opacity:1;color:#f3ead2;font-size:14px;background:${rfStone(off, i * 60, i * 30, RF_IRON)}!important;box-shadow:0 0 0 1px #0a0d0c,0 2px 0 1px #14201b;text-shadow:0 1px 2px #000,0 0 2px #000}
${RF_H} [data-mb-auto-ally] .grid>button[aria-pressed="true"]${n}{border:3px solid transparent!important;color:#fff;background:${rfStone(on, i * 60, i * 30)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12}`).join('\n')).join('\n')}
/* ---- 入・切(LampToggle): 入 = 明るい石に金の縁と、彫った ✓ が光る / 切 = 沈んだ暗い石に、からの受け皿。玉の色だけで分けない ---- */
${LAMP}{border:2px solid transparent;padding-left:9px;color:#a9b5ad;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${LAMP}[aria-pressed="true"]{border:3px solid transparent;padding-left:8px;color:#fff6dc;transform:none;background:${rfStone('#5e8274', 90, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;${RF_CARVE}}
${LAMP}:enabled:active{transform:translateY(2px)}
${LAMP} .mhg-lamp-dot{position:relative;width:26px;height:26px;background:#0b1512;box-shadow:inset 0 2px 4px #000,0 0 0 1.5px #5d7168}
${LAMP}[aria-pressed="true"] .mhg-lamp-dot{background:radial-gradient(circle at 38% 30%,#fff6c8,#ffd257 45%,#c98a1c);box-shadow:0 0 0 1.5px #3a2208,0 0 8px 1px #ffb52e}
${LAMP}[aria-pressed="true"] .mhg-lamp-dot::after{content:"";position:absolute;left:8.5px;top:4px;width:6px;height:12px;border:solid #3a2208;border-width:0 3.5px 3.5px 0;transform:rotate(42deg)}
${rgRoot()} .mhg-tag.lamp.lamp.lamp{color:#a9b8c8;background:linear-gradient(#0006,#0000 45%),#152234}${rgRoot()} .mhg-tag.lamp.lamp.lamp[aria-pressed="true"]{color:#fff;background:${rfStone('#48719c', 90, 30)}}
/* カードのオプションの「立ち絵・コメント」も同じ見分け */
${RF_H} [data-card-options] [data-rhythm-mode-assistant-toggles]>button{min-height:44px;padding:0 6px;word-break:keep-all;overflow-wrap:normal;border:2px solid transparent;border-radius:11px;color:#a9b8c8;font-size:12px;background:linear-gradient(#0006,#0000 45%),#152234;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #4d6784}
${RF_H} [data-card-options] [data-rhythm-mode-assistant-toggles]>button[aria-pressed="true"]{border:3px solid transparent;color:#fff;background:${rfStone('#48719c', 40, 30)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;${RF_CARVE}}
${LAMP}:disabled{color:#99a39e;background:#2b302e;box-shadow:inset 0 0 0 1.5px #4a524e;text-shadow:none}
${rfLand(`R ${P}{padding-left:max(12px,var(--mh-sa-left,0px));padding-right:max(12px,var(--mh-sa-right,0px))}
R :is(${T},${C}){display:grid!important;grid-template-columns:minmax(0,38fr) minmax(0,62fr);column-gap:16px;justify-items:center}
/* 右は選ぶ札なので、メニュー(RunMenuCorner)は左の列の左上へ。題はそのぶん右へ寄せて、重ねない */
R ${P}>[data-run-menu-button]{right:auto;left:max(8px,var(--mh-sa-left,0px))}
R ${C}:has(>[data-run-menu-button])>:first-child,R ${T}:has(>[data-run-menu-button])>:first-child>:is(.mh-ph-heading,:has(>.mh-ph-plate)){padding-left:50px}
R ${T}:has(>[data-run-menu-button]) .mh-ph-title{white-space:nowrap}
R ${T}:has(>[data-run-menu-button])>:first-child>[data-phase-steps]{margin-top:18px}
R ${T}{grid-template-rows:auto auto minmax(0,1fr) auto}
R ${T}>:first-child{grid-area:1/1;padding-top:0!important}
R ${T}>[data-training-status]{display:block!important;grid-area:2/1;margin-top:6px}
R ${T}>.mhrun-party{grid-area:3/1}
R ${T}>[data-tactics-training-revive]{grid-area:3/1;align-self:end;z-index:1}
R ${T}>.mh-phase-cards{grid-area:1/2/-1/3;width:100%;max-width:none;height:100%;margin-top:0;gap:9px;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(2,minmax(0,1fr))!important}
R ${T}>:last-child{grid-area:4/1;margin-top:4px}
R ${T} .mh-phase-cards .mh-phase-card{padding:9px 11px!important}
R ${T} .mh-phase-cards .mh-phase-card-icon{display:flex!important}
R ${T} .mh-phase-cards .mh-phase-stat-label{display:inline!important;font-size:10px}
R ${T} .mh-phase-cards .mh-phase-bar{display:flex!important}
R ${T} .mh-phase-cards .mh-phase-card-name{font-size:15px!important}
R ${T} .mh-phase-cards .mh-phase-card-nums{font-size:13px!important}
R ${T} .mh-phase-cards .mh-phase-gain{font-size:32px}
R ${C}{grid-template-rows:auto auto minmax(0,1fr)}
R ${C}>:first-child{grid-area:1/1;margin-bottom:6px}
R ${C}>[data-teaching-owned]{grid-area:2/1;margin:0}
R ${C}>.mhrun-party{grid-area:3/1}
R ${C}>.mhrun-party>span{flex-basis:52%;max-height:210px;margin:0 -4%}
R ${C}>.mhrun-party[data-n="1"]>span{flex-basis:80%}
R ${C}>.mh-scroll{grid-area:1/2/-1/3;width:100%;max-width:none!important;height:100%}
R ${C}>.mh-scroll>.grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:14px 9px;padding-top:12px}
R ${C}>.mh-scroll .mh-ph-frame{display:grid;min-height:158px!important;grid-template-columns:46px minmax(0,1fr);grid-template-rows:auto auto minmax(0,1fr);align-items:center;gap:1px 6px!important;padding:12px 7px 7px!important}
R ${C}>.mh-scroll .mh-ph-medal{grid-area:1/1/3/2;padding:0!important}
R ${C}>.mh-scroll .mh-ph-medal>*{width:44px!important;height:44px!important}
R ${C}>.mh-scroll .mh-ph-medal+div{grid-area:1/2;font-size:12px}
R ${C}>.mh-scroll .mh-ph-medal+div+span{grid-area:2/2}
R ${C}>.mh-scroll .mh-ph-cell{display:block!important;grid-area:3/1/4/3;align-self:stretch;overflow:visible!important;margin-top:5px;font-size:10px;line-height:1.4;text-align:left}
R ${W}{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;column-gap:16px;align-items:center;justify-items:center;padding-block:8px}
R ${W}>:first-child{display:contents}
R ${W}>:first-child>:first-child{grid-area:1/1;align-self:end;margin-bottom:12px}
R ${W}>button{grid-area:2/1;margin-bottom:6px}
R ${W}:has(>.mhrun-party){grid-template-rows:auto minmax(0,1fr) auto}
R ${W}:has(>.mhrun-party)>:first-child>:first-child{align-self:start;margin:4px 0 0}
R ${W}:has(>.mhrun-party)>:first-child>:first-child>svg{display:none}
R ${W}>.mhrun-party{grid-area:2/1}
R ${W}>.mhrun-party>span{flex-basis:50%;max-height:200px;margin:0 -4%}
R ${W}>.mhrun-party[data-n="1"]>span{flex-basis:80%}
R ${W}:has(>.mhrun-party)>button{grid-area:3/1}
R ${W} [data-wave-result-rows]{grid-area:1/2/-1/3;max-width:none;max-height:100%;margin:0;padding:6px 10px;overflow-y:auto}
R ${W} [data-wave-result-rows]>*{margin-top:3px!important;padding-top:0!important;padding-bottom:1px!important}
R ${W} [data-wave-result-rows] :is(.text-base,.text-lg,.text-xl){font-size:14px;line-height:1.35}
R ${W} [data-wave-result-rows] .grid-cols-4>div{padding:2px!important;gap:1px!important}
R ${TT}>:is([data-training-status],.mhrun-party){display:none!important}
R ${TT} [data-tactics-training-target]{margin-top:5px}R ${TT} [data-tactics-training-progress]{margin-top:4px}
/* 供モン選び・配置・固有技の強化: 左の列は上から順に、選ぶ札は右へ */
R :is(${A},${L},${U}){--rr:58%;padding-right:calc(var(--rr) + 8px)!important;padding-top:12px!important;padding-bottom:12px!important}
R ${A}>.mh-scroll,R ${L}>.mh-scroll,R ${U}>.mh-scroll{position:absolute;top:0;bottom:0;right:max(6px,var(--mh-sa-right,0px));width:calc(var(--rr) - 12px);max-width:none!important;margin:0!important}
R ${A}{--rr:62%}
R ${A}>.mh-scroll{padding:10px 6px}
R ${A}>.mh-scroll .grid.grid-cols-2:not(.w-full){grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
R ${A}>[data-pick-head]{justify-content:flex-start!important;gap:10px;padding:0!important}
R ${A}>[data-pick-head]>div:last-child:empty{display:none}
R ${A}>[data-join-status]{display:block!important;max-width:none;margin:4px 0 0}
R ${A}>[data-pick-head]+div{margin:4px 0 0}
R ${A}>[data-pick-head]+div>div{display:block!important}
R ${A} [data-phase-steps]{gap:3px 1px}
R ${A} [data-phase-steps] :is(.mh-ph-step-now,.mh-ph-step-todo){padding:2px 5px!important;font-size:9px!important}
R ${A}>.mh-scroll .mh-ph-cell.w-full{padding-inline:1px;gap:0;letter-spacing:-.06em}
R ${A}>.mh-scroll .mh-ph-cell.w-full b{font-size:11px!important}
R ${A}>.mh-scroll .mh-ph-cell.w-full b+span{margin-top:1px;font-size:9px;line-height:1.1;word-spacing:60px}
R ${A} [data-ph-kind="ally"]>div:has(>.w-12){width:62px;height:62px}R ${A} [data-ph-kind="ally"]>div>.w-12{width:58px;height:58px}
R ${L}>.mh-scroll{align-content:stretch;grid-auto-rows:minmax(0,1fr);gap:12px;padding:14px 6px}
R ${L}>.mh-scroll .mh-phase-card{gap:9px}
R ${L}>.mh-scroll .mh-phase-card>svg{width:38px;height:38px}
R ${L}>.mh-scroll .mh-phase-card>span[class*="text-[10px]"]{font-size:13px;padding:3px 16px}
R ${L}>.mh-scroll .mh-phase-card :is(img,canvas).w-10{width:84px;height:84px}
R ${L}>.mh-scroll .mh-phase-card>span[class*="text-[9px]"]{font-size:12px}
R ${L} .mh-phase-hero{width:104px!important;height:104px!important;font-size:74px}
R ${L}:has(>[data-hero-initial-style],>[data-orihime-partner]) .mh-phase-hero{width:64px!important;height:64px!important;font-size:44px}
R ${L} .mh-phase-bounce-room{margin:12px 0 14px;padding-top:0}
R ${L} [data-pick-hero] .mh-ph-rune{width:116%;height:auto;margin:0}
R ${L}:not(:has(>[data-hero-initial-style],>[data-orihime-partner]))>.mh-phase-mid{display:block!important;margin-top:6px;font-size:11px;text-wrap:balance}
R ${L}>.mh-phase-mid br{display:none}
R ${L}>button:last-child{margin-top:auto}
R ${U}>.mh-scroll{justify-content:safe center;gap:10px;padding:12px 6px}
R ${U}>.mhrun-party{flex:1 1 0}
R ${U}>.mh-scroll .mh-ph-frame{padding:12px 14px}
R ${U}>.mh-scroll .mh-ph-frame .w-11{width:64px;height:64px}
R ${U}>.mh-scroll .mh-ph-frame .text-left>:is(.text-white,.truncate){font-size:16px!important}
R ${U}>.mh-scroll .mh-ph-frame .text-left>.truncate:first-child{font-size:12px!important}
R ${U}>.mh-scroll .mh-ph-frame .font-mono{font-size:12px!important}
R ${U}>:first-child{margin-bottom:6px}
R .mhrun-party{display:flex;width:100%;min-height:0;height:100%;align-items:flex-end;justify-content:center;padding:4px 0 2px;overflow:hidden}
R .mhrun-party>span{display:flex;flex:0 1 38%;height:100%;min-width:0;max-height:130px;align-items:flex-end;justify-content:center;margin:0 -3%}
R .mhrun-party[data-n="1"]>span{flex-basis:60%}
R .mhrun-party>span>:is(img,canvas){width:100%;height:100%;object-fit:contain;object-position:50% 100%;--mh-art-py:100%;filter:drop-shadow(0 4px 3px #000a)}R .mhrun-party b{font-size:44px}`, 520)}
/* 小さい横(568×320): 左の列を詰め、題は1行に */
@container (max-width:640px) and (max-height:380px) and (min-aspect-ratio:1/1){
${RF_H} :is(${T},${C}){column-gap:10px}
${RF_H} ${T} .mh-ph-plate{display:none}
${RF_H} :is(${T},${C}) .mh-ph-title{font-size:16px;letter-spacing:0;white-space:nowrap}
${RF_H} :is(${T},${C}) .mh-ph-heading::before,${RF_H} :is(${T},${C}) .mh-ph-heading::after{display:none}
${RF_H} ${T} .mh-phase-cards .mh-phase-card{gap:2px!important;padding:6px 8px!important}
${RF_H} ${T} .mh-phase-cards .mh-phase-card-name{font-size:12px!important;white-space:nowrap}
${RF_H} ${T} .mh-phase-cards .mh-phase-card-icon{width:26px;height:26px}
${RF_H} ${T} .mh-phase-cards .mh-phase-gain{font-size:24px}
${RF_H} ${T} .mh-phase-cards .mh-phase-card-nums{font-size:11px!important;letter-spacing:-.04em}
${RF_H} ${T} .mh-phase-count.mh-phase-count{width:32px!important;height:24px!important;font-size:13px!important}
${RF_H} ${T} .mh-ph-frame.rounded-full svg{display:none}
${RF_H} ${T}>:last-child>button{min-height:44px;padding-inline:8px;font-size:12px}
${RF_H} ${T}>.mhrun-party{display:none!important}
${RF_H} ${T} button[aria-label$="を取り消す"]>.shrink-0:first-of-type{display:none}
${RF_H} ${TT} [data-tactics-training-target] .h-14{width:36px;height:36px}
${RF_H} ${TT} button[aria-label$="を取り消す"]{min-height:36px}
${RF_H} ${TT}{row-gap:0}${RF_H} ${TT} [data-tactics-training-progress] button{min-height:0;padding-block:2px}
${RF_H} ${TT}>:last-child>button{min-height:40px}
${RF_H} ${W} [data-wave-result-rows]{padding:3px 8px}
${RF_H} ${W} [data-wave-result-rows]>*{margin-top:1px!important;padding-bottom:0!important}
${RF_H} ${W} [data-wave-result-rows] :is(.text-base,.text-lg,.text-xl){font-size:12px;line-height:1.25}
${RF_H} ${TT} [data-tactics-training-target] .rounded-full.bg-amber-400{display:none}
${RF_H} ${TT} [data-tactics-training-target] .mh-ph-panel{padding:4px 6px;gap:6px}${RF_H} ${TT} [data-tactics-training-target] .line-clamp-2{font-size:13px}
${RF_H} ${TT} [data-tactics-training-progress] .h-9{width:26px;height:26px}
${RF_H} ${C}>.mh-scroll>.grid{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
/* 小さい横の供モン選び・配置・固有技(左の列の幅で見分ける。右の札のぶんは余白に取ってある) */
@container (max-width:262px) and (max-height:380px){
${RF_H} :is(${L},${U}) .mh-ph-title{font-size:15px;letter-spacing:0;white-space:nowrap}
${RF_H} ${A} .mh-ph-title{font-size:15px;letter-spacing:0;white-space:nowrap}
${RF_H} :is(${L},${U}) .mh-ph-heading::before,${RF_H} :is(${L},${U}) .mh-ph-heading::after{display:none}
${RF_H} :is(${A},${L},${U}) [data-phase-steps]{display:none}
${RF_H} ${A}>[data-pick-head]{gap:6px;margin-bottom:0!important}
${RF_H} ${A} .mh-ph-plate{font-size:9px;padding-inline:6px;letter-spacing:0;white-space:nowrap}
${RF_H} ${A}>[data-join-status] .mh-ph-panel-label{white-space:nowrap}
${RF_H} ${A}>[data-join-status] .mh-ph-panel-label .text-slate-600{display:none}
${RF_H} ${A}>.mhrun-party{display:none!important}
${RF_H} ${A} [data-tactics-board-slot]{padding-inline:0;letter-spacing:-.07em}${RF_H} ${A} [data-tactics-board-slot]>span{white-space:nowrap}
${RF_H} ${A}>.mh-scroll .grid.grid-cols-2:not(.w-full){grid-template-columns:repeat(2,minmax(0,1fr))!important}
${RF_H} ${L} .mh-phase-hero{width:72px!important;height:72px!important;font-size:50px}
${RF_H} ${L}>.mh-phase-mid{font-size:10px!important;line-height:1.35;padding:0}
${RF_H} ${L}>.mh-scroll .mh-phase-card>span[class*="text-[9px]"]{font-size:10px}
${RF_H} ${U}>.mh-scroll .mh-ph-frame{padding:8px 9px}
${RF_H} ${U}>.mh-scroll .mh-ph-frame .w-11{width:44px;height:44px}
${RF_H} ${U}>.mh-scroll .mh-ph-frame .text-left>:is(.text-white,.truncate){font-size:13px!important}
${RF_H} ${U}>.mh-scroll .mh-ph-frame .font-mono{font-size:10px!important}}
/* ==== 総点検の残り(2026-12-23): モード・難易度の札 / 終わりの画面の横 / ランキングの横 ==== */
/* 難易度の札の上の余り(タクティクス)をなくす */
${RF_B} [data-difficulty-card].mhbt-tile.mhbt-tile{padding-top:0!important;padding-bottom:10px!important;row-gap:0}
/* 小さい縦: 縦390 と同じく、絵の窓の下に名前の帯。紋章も敵も隠れない */
@media(orientation:portrait) and (max-height:700px){
${RF_B} .mhbt-tile>.mhr-pick-art.mhr-diff{position:relative;flex:none;width:auto;height:76px;margin:0 -12px;opacity:1;-webkit-mask:none;mask:none}
${RF_B} .mhr-diff>.pips{top:auto;bottom:4px}
${RF_B} .mhr-diff>.foe{bottom:calc(13px - var(--k)*16px);width:auto;height:calc(52px + var(--k)*44px)}
${RF_B} .mhr-diff.mode>.seal{left:50%;top:50%;transform:scale(.7)}
${RF_B} .mhbt-tile .mhbt-name.mhbt-name{margin-top:0;border-radius:0}
${RF_B} [data-difficulty-card]:not(:has([data-species-reward-claimed]))>.mhbt-note{display:none}
${RF_B} .mhbt-feats{margin-top:4px}
${RF_H} [data-quick-reward-policy] p{display:none}}
@media(orientation:portrait) and (min-height:601px) and (max-height:700px){${RF_B} .mhbt-tile>.mhr-pick-art.mhr-diff{height:56px}
${RF_B} .mhr-diff.mode>.seal{transform:scale(.52)}
${RF_B} .mhr-diff>.foe{bottom:calc(11px - var(--k)*14px);height:calc(42px + var(--k)*36px)}}
@media(orientation:portrait) and (max-height:600px){${RF_B} [data-difficulty-assistant],${RF_B} div:has(>div>div>[data-battle-mode])~div:has(>[data-assistant-bubble]){display:none}}
${rfLand(`/* 横の難易度の札: 左 = 名前 → 敵 → 記録 → 強さ。数字を下へ寄せて、敵の立つ所を空ける */
R .mhbs-screen:not([data-extreme-difficulties]) [data-difficulty-card].mhbt-tile.mhbt-tile{padding-top:6px!important;padding-bottom:4px!important}
R .mhbs-screen [data-difficulty-card]:not(:has([data-species-reward-claimed]))>.mhbt-note{display:none}
R .mhbs-screen [data-difficulty-card].mhbt-tile.mhbt-tile>.mhbt-cells{position:absolute;left:auto;right:calc(50% + 8px);bottom:8px;width:calc(50% - 20px);margin:0}
R .mhbs-screen [data-difficulty-card].mhbt-tile.mhbt-tile>.mhbt-cells>div{padding:3px 0}
R .mhbs-screen [data-difficulty-card].mhbt-tile.mhbt-tile>.mhbt-score{position:absolute;left:6px;bottom:44px;width:calc(50% - 10px);margin:0;padding:1px 4px 2px}
R .mhbs-screen [data-difficulty-card].mhbt-tile.mhbt-tile>.mhbt-score b{font-size:20px;line-height:1.15}
R .mhbs-screen [data-difficulty-card].mhbt-tile>.mhr-pick-art.mhr-diff{opacity:1}
R .mhbs-screen [data-difficulty-card] .mhr-diff>.foe{left:43%;bottom:calc(82px - var(--k)*8px);width:auto;height:calc(56px + var(--k)*38px)}
/* 種族チャレンジの補足2行(初回クリアの説明)は消さず、右の報酬の下へ */
R .mhbs-screen [data-difficulty-card].mhbt-tile>.mhbt-note:has(~[data-species-reward-claimed]){grid-column:2;grid-row:2;margin:4px 0 0;font-size:10px;line-height:1.35}
R .mhbs-screen [data-difficulty-card].mhbt-tile:has(>[data-species-reward-claimed])>div:last-child{grid-row:3/span 2!important}
R .mhbs-screen [data-difficulty-card].mhbt-tile>.mhbt-reward[data-species-reward-claimed]{min-height:44px;padding-block:3px}
/* 敗北・リタイアの横: 左 = 結果とボタン / 右 = もらった物 */
R .mh-game-over-screen{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;column-gap:18px;justify-items:center}
R .mh-game-over-head{grid-area:1/1;align-self:center}
R .mh-game-over-head>svg{width:62px;height:62px;padding:14px}
R .mh-game-over-actions{grid-area:2/1;align-self:end}
R .mh-game-over-screen>.mh-scroll{grid-area:1/2/-1/3;height:100%}
/* だれも載っていないランキングの横: 絵を小さくして、案内の字まで入れる */
R [data-level-rank-empty]{gap:4px;padding:0}
R [data-level-rank-empty]>img{max-height:104px!important}`, 520)}
@media(orientation:landscape) and (max-height:340px){${RF_H} [data-level-rank-empty]>img{max-height:58px!important}}
/* 縦667(iPhone SE): 仕組み選びが14pxはみ出して、わずかに動いていた */
@media(orientation:portrait) and (min-height:641px) and (max-height:700px){${RF_H} [data-home-refresh-battle-entry] .mhbr-battle-guide-art{height:128px}}
/* 種族選びの右の列だけ、下へ8pxずれないように(縦積みのすき間が2列でも効いていた) */
${RF_H} [data-species-list]>*{margin-top:0!important}
${rgTiny(`/* 1番小さい横のモード・難易度の札: 名前を全部見せて、決めるボタンまで画面に入れる。モードの特徴3行は「?説明」で読める */
R .mhbs-screen .mhbt-tile .mhbt-name.mhbt-name{font-size:16px;padding:4px 6px 5px}
R .mhbs-screen .mhbt-tile.mhbt-tile>.mhbt-score.mhbt-score{padding-inline:3px}
R .mhbs-screen .mhbt-tile.mhbt-tile>.mhbt-score.mhbt-score b{font-size:18px}
R .mhbs-screen .mhbt-tile.mhbt-tile>.mhbt-score small{display:block;font-size:10px;line-height:1.25;white-space:normal;text-wrap:balance;word-break:keep-all}
R .mhbs-screen [data-battle-mode].mhbt-tile>.mhbt-feats{display:none}
R .mhbs-screen [data-battle-mode].mhbt-tile>div:last-child{grid-row:1/span 4;padding-top:6px}
R .mhbs-screen .mhbt-tile .mhbt-go.mhbt-go{font-size:14px;padding-inline:4px}
R .mhbs-screen .mhbt-tile .mhbt-pb.mhbt-pb{font-size:10px;padding-inline:3px}
R .mhbs-screen [data-difficulty-card].mhbt-tile>.mhbt-note.mhbt-note{display:none}
R .mhbs-screen [data-difficulty-card].mhbt-tile>.mhbt-reward{padding-block:3px;min-height:0}`)}
`;
};
