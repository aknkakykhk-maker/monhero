// モンサクの、育成中のほかの画面を木の見た目にする(12/22 社長「モンサクに入ってから出るまで全部を木に」)
// 育成の始め・物語選び・ベースモン・マスモンの画面・合体・引退とアシスト効果・イベント図鑑・総合力ランキング・入口の部屋・大会と試合。土台と素材は 56-monsuc-kit.jsx。
// H は木にする画面の根(msxKitWood が data-msx-wood を付ける。M/B管理から開いたマスモンの画面には付かない)、D はイベント図鑑とランキングの決まりの共通の窓、Q はランキングの画面、P はその血統えらび、N は入口の部屋(モンサクルーム)、X は大会と試合の全画面
const MSX_KIT_ROOMS_CSS = MSX_KIT_VARS.replace('.msx.kit{', ':is(.mh-msheet:has(.mdx-ttl),[data-msx-rk],body[data-msx-rk-on] .mh-msheet){') + `
/* 大会のトロフィーの絵(r1226-628) */
.msx.msx .ap-row button.mhg-plate.ap-buy{padding-bottom:3px}.msx.msx:is(.s320,.land) .ap-row button.mhg-plate.ap-buy{padding-bottom:8px}
.msx .msx-cupart{display:block;object-fit:contain;filter:drop-shadow(0 3px 3px #0009)}
.msx .v-cup2 .lg{position:relative;overflow:hidden;width:88px;min-height:88px;padding:0;justify-content:flex-end;isolation:isolate}.msx .v-cup2 .lg .vbg,.msx .v-cupwin .sign .vbg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 40%;z-index:-1;filter:brightness(.62) saturate(1.1)}
.msx .v-cup2 .lg .msx-cupart{width:74px;height:74px;margin:2px 0 -6px}.msx .v-cup2 .lg .fcst{position:relative;margin-bottom:3px}
.msx .v-cupwin .sign{position:relative;overflow:hidden;isolation:isolate}.msx .v-cupwin .sign .msx-cupart{width:132px;height:132px;margin:-2px 0 -4px}.msx .v-cupwin .sign b,.msx .v-cupwin .sign small{text-shadow:0 1px 0 #2b1405,0 0 5px #2b1405,0 0 5px #2b1405}
.msx .vry,.msx-cupin .vry{position:absolute;left:50%;top:42%;width:340px;height:340px;margin:-170px 0 0 -170px;border-radius:50%;background:repeating-conic-gradient(#ffe39a66 0 8deg,#0000 8deg 20deg);-webkit-mask:radial-gradient(#000 20%,#0000 68%);mask:radial-gradient(#000 20%,#0000 68%);animation:msxCupRay 24s linear infinite}.msx-cupin .vry{width:170%;height:170%;left:-35%;top:-35%;margin:0}
@keyframes msxCupRay{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.msx .vry,.msx-cupin .vry{animation:none}}
.msx .r3 .v-trophy{right:4%;bottom:7%;z-index:3;filter:none}.msx .r3 .v-trophy .msx-cupart{width:min(31vw,132px);height:min(31vw,132px)}.msx .r3 .v-trophy.s .msx-cupart{width:min(24vw,96px);height:min(24vw,96px);filter:grayscale(.8) brightness(1.1) drop-shadow(0 3px 3px #0009)}
.msx.s320 .v-cup2 .lg{width:74px;min-height:78px}.msx.s320 .v-cup2 .lg .msx-cupart{width:62px;height:62px}.msx.s320:not(.land) .v-cupwin .sign .msx-cupart{width:78px;height:78px}.msx.s320:not(.land) .v-cupwin .sign{padding:4px 6px}
.msx.land .v-cupwin .sign{display:grid;grid-template-columns:auto auto;justify-content:center;column-gap:12px;padding:2px 6px}.msx.land .v-cupwin .sign .msx-cupart{grid-row:1/3;width:64px;height:64px;margin:0}.msx.land .v-cupwin .sign b{align-self:end}.msx.land .v-cupwin .sign small{align-self:start}
.msx.kit.land:has([data-msx-kw]) .v-trs{padding-top:26px;margin-top:0}.msx.kit.land:has([data-msx-kw]) .v-tr .nm{margin-top:1px}.msx.kit.land:has([data-msx-kw]) .v-tr.sel .o{width:46px;height:46px;min-width:46px;margin-top:-4px}.msx.kit.land:has([data-msx-kw]) .v-tr .o{width:38px;height:38px;min-width:38px}
.msx.kit.s320:not(.land):has([data-msx-kw="train"]) .v-hd .ti{font-size:14px;letter-spacing:-.07em}
.msx.kit.land:has([data-msx-kw]) .v-tr .fb{translate:0 11px}
.msx-pzi{width:26px;height:26px;object-fit:contain;display:inline-block;vertical-align:middle;filter:drop-shadow(0 1px 1px #0008)}
.msc-hero .tro{position:absolute;left:2%;bottom:46px;z-index:4}.msc-hero.hi .who{translate:5% 0}.msc-hero .tro .msx-cupart{width:min(27vw,124px);height:min(27vw,124px);object-fit:contain;filter:drop-shadow(0 4px 4px #000a);animation:msxTro .5s cubic-bezier(.2,1.5,.4,1) .35s both}@media (max-width:374px){.msc-hero .tro{bottom:62px}.msc-hero.hi .who{translate:9% 0}.msc-hero .tro .msx-cupart{width:78px;height:78px}.msc-rw.band .v{letter-spacing:-.06em;white-space:nowrap}}.msx-cupin .pzl>span{display:inline-flex;align-items:center;gap:4px}.msx-cupin .pzl .msx-pzi{width:22px;height:22px;margin:-4px 0 -4px -4px}
@keyframes msxTro{from{transform:translateY(30px) scale(.4);opacity:0}}
.msx .msx-supper .meal-ic{width:48px;height:48px;object-fit:contain;flex:none;filter:drop-shadow(0 2px 2px #0006)}.msx .msx-supper .supper-dish{position:absolute;right:7%;bottom:7%;width:min(27vw,112px);height:min(27vw,112px);object-fit:contain;z-index:3;filter:drop-shadow(0 5px 4px #0008);animation:msxTro .35s cubic-bezier(.2,1.5,.4,1) both}.msx .msx-supper .supper-dish.ate{animation:msxAte 1.5s ease-in both}@keyframes msxAte{0%,25%{transform:none;opacity:1}55%{transform:translate(-24vw,-9vh) scale(.72);opacity:1}72%{transform:translate(-26vw,-9vh) scale(.42);opacity:1}100%{transform:translate(-28vw,-9vh) scale(0);opacity:0}}
@media (prefers-reduced-motion:reduce){.msc-hero .tro .msx-cupart,.msx .msx-supper .supper-dish{animation:none!important}}
.msx .v-bagw .v-bgrid .e{height:48px;line-height:48px}.msx .v-bagw .v-bgrid .e img{width:46px!important;height:46px!important}.msx.kit.land .v-bagw .v-bgrid{grid-template-columns:repeat(3,minmax(0,1fr))}.msx.land .v-cm .tx .r1 b{white-space:nowrap;letter-spacing:-.07em;font-size:12px}
.msx .v-bagw>.v-big{position:sticky;bottom:0;z-index:4;flex:none;order:9}.msx.kit.land .v-bagw>.v-big{bottom:-8px}.msx.kit.land .v-bagw .v-bgrid :is(div,button){min-height:84px;padding:5px 1px 4px}.msx.kit.land .v-bagw .v-bgrid{gap:6px}
/* 修行の「上がる見込み」: 押せる範囲は下へだけ広げ、上の行き先の板に重ねない */
.msx .r3 button.q-pv-h.q-tgl::after{top:0!important;transform:none!important;translate:none!important;bottom:-20px!important;height:auto!important}
/* 修行: 技の表を1画面に(r1226-634)。選んだ技は黄のふちと番号 */
.msx .r3 .q-cell .q-no{position:absolute;left:1px;bottom:1px;z-index:5;width:24px;height:24px;border-radius:50%;background:linear-gradient(#ffe477,#f59e0b);color:#3a1c02;font-size:15px;font-weight:900;line-height:24px;text-align:center;box-shadow:0 0 0 2px #3a1c02,0 2px 4px #000a}.msx .r3 .q-cell.sel{outline:3px solid #ffe03d;outline-offset:-1px}
.msx .v-ft button.go:has(.q-gonm){flex-wrap:wrap;align-content:center;row-gap:0}.msx.s320 .v-ft button.go .q-gonm{display:none}.msx.s320:not(.land) .q-say:has([data-msx-r3-qsay]){display:none}.msx .v-ft button.go .q-gonm{display:block;flex:1 1 100%;text-align:center;font-size:11px;font-weight:800;line-height:1.1;letter-spacing:-.03em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
/* 見出しの帯と道のり */
H:not([data-msx-view="play"]) .v-hd{background:#1a0f08e6;border-bottom:1.5px solid #c9963f}H .v-steps>span{background:#1a0f08;border-color:#7d5a2c;color:#d9b877}H .v-steps>span.on{background:linear-gradient(#ffb347,#e8701a);border-color:#ffd976;color:#fff;text-shadow:0 1px 2px #5b1a03}H .v-steps>span.ok{background:#e0a336;border-color:#ffd976;color:#3a2010}
H .v-h{color:#ffe6ac}
/* タブ・小さなボタンは明るい板、選んだ物は赤いふちの板 */
H :is(.v-tabs>button,.msx-tp-tabs>button,.msx-ef-tabs>button,.ap-tab,.msx-dt-more,.v-cmp-go,.msx-pt-r,.msx-md-legb,button.chip.msx-ptact){background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/9px stretch!important;border-radius:0;color:var(--kc-board)!important;box-shadow:none!important;text-shadow:none;filter:drop-shadow(0 2px 1px #0007)}
H :is(.v-tabs>button,.msx-tp-tabs>button,.msx-ef-tabs>button,.ap-tab).on{border-image-source:var(--k-boardtag)!important;color:#6b1504!important}H :is(.v-tabs>button,.msx-tp-tabs>button,.ap-tab) *{color:inherit!important}
H :is(.v-tabs>button,.msx-tp-tabs>button,.ap-tab):disabled{border-image-source:var(--k-boardoff)!important;color:#e4e2da!important}
/* 中身の枠 */
H :is(.v-gridw,.v-kv.v-kvst.v-aidsum,.v-eps>div,.v-rec>div,.v-pa>div,.msx-gt-row,.ap-pt,.msx-tp-team,.v-soon1,.v-pt,.r3-gcard,.r3-msum){background:var(--kc-panel)!important;border:1.5px solid #c9963f66!important;box-shadow:none}
H .msx-gt-row .ic,H .ap-row .ic,H span.ic:not(.v-aidfeat .ic):not(.msx-tp-bn){background:none}
H .v-card.sel,H .v-card{border-color:#c9963f}H .v-p1art{border-color:#c9963f}
/* モンスターの札 */
H .mcd-f{background:radial-gradient(circle at 50% 38%,#8a5c33,#4a2c16)!important;border-color:#c9963f!important}H .mcd.on .mcd-f{border-color:#ffe27a!important;box-shadow:0 0 0 2px #e8701a,0 0 12px #ffcf5c99}H .mcd-strip{background:#1a0f08d9!important}H .mcd-tag.base{background:#5a3a1c!important;color:#ffe6ac}H .mcd-tag.box{background:#a8421a!important;color:#fff3d0}H .mcd-fav>i{background:#2a180c;border-color:#c9963f}H .mcd-ck{background:#e8701a!important}
H .msx-bm{background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/10px stretch!important;color:var(--kc-board)!important;box-shadow:none!important;filter:drop-shadow(0 3px 2px #0007)}H .msx-bm *{color:inherit!important;text-shadow:none}H .msx-bm>img{background:radial-gradient(circle at 50% 38%,#a87444,#5d3a1d)!important;border-color:#8a5a2a!important}
/* 編成 */
H .msx-tp-ov{background:#0d0704}H .msx-tp{background:linear-gradient(#0000 40%,#0006),#1c120b var(--k-desk) 50% 100%/cover no-repeat!important}H :is(input.msx-pt-q,.msx-pt-s>select,.msx-tp-sel>select){background:#1a0f08!important;border:1.5px solid #c9963f!important;color:#ffe6ac!important}H .v-heat>div{background:#1a0f08}H .v-heat>div.x2{background:#7a3a12}H .v-heat>div.x3{background:#c1440e}
H .v-heat>div{border:1px solid #c9963f55}
H .msx-dt-sm span[style]{box-shadow:none}
/* 助手 */
H .v-aidfeat{background:linear-gradient(#6b2412,#3d140a)!important;border-color:#ffcf5c!important}H .v-aidfeat .go{color:#ffd976}H .v-ctag{background:#1a0f08!important;border-color:#c9963f88}H .v-scby,H .v-aiddt h5,H .v-sctagh{color:#ffcf9a}H .chip.on:not(button){background:#ffcf5c;color:#3a2010}
/* 物語を選ぶ */
H .scn{background:#1c120b}H .scn :is(.scn-hd,.scn-ft){background:#1a0f08e6}H .scn .scn-goal,H .scn .scn-note{background:#1a0f08d9;border:1px solid #c9963f88}H .scn .bk{background:none!important;border:10px solid!important;border-image:var(--k-foot) 40 fill/11px stretch!important;border-radius:0;color:var(--kc-foot);padding:0 3px;box-shadow:none}
/* 共通の大きいボタン(PlateButton)を、木の板と赤い板に */
H .mhg-plate:not(.msx-go-plate){background:none!important;border:12px solid!important;border-image:var(--k-go) 48 fill/15px stretch!important;border-radius:0;box-shadow:none!important;filter:drop-shadow(0 4px 3px #0008);padding:0 4px;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}
H .mhg-plate:not(.msx-go-plate)::before,H .mhg-plate:not(.msx-go-plate)::after,H .mhg-plate:not(.msx-go-plate) .mhg-shine{content:none;display:none}
H .mhg-plate.thin:not(.msx-go-plate){border-width:10px!important;border-image:var(--k-foot) 40 fill/12px stretch!important;color:var(--kc-foot);-webkit-text-stroke:0;text-shadow:0 2px 0 #2b1405}
H .mhg-plate:not(.msx-go-plate):disabled{border-image-source:var(--k-boardoff)!important;color:#fff;-webkit-text-stroke:0;text-shadow:none;filter:none}
/* 引退とアシスト効果 */
H :is(.gauge,.stack,span.slot,.r3-gbar>u){background:#0d0704!important;border-color:#c9963f66!important}H .ap-tab{border-top-width:1px!important}
H .r3-mtag{background:#1a0f08d9}
/* マスモンの画面と合体(中の板は Tailwind の紺) */
H :is([class*="bg-slate-900"]){background:linear-gradient(#0000,#0005),#2a1a0e var(--k-desk) 50% 0/cover!important;border-color:#c9963f!important}H :is([class*="bg-slate-800"]){background:var(--kc-panel)!important}H :is(button[class*="bg-slate-700"]){background:none!important;border:11px solid!important;border-image:var(--k-foot) 40 fill/12px stretch!important;color:var(--kc-foot)!important;border-radius:0!important}
H .mfz-slot{border-color:#c9963f!important}H .mfz-slot.now{background:#6b3410!important;border-color:#ffd976!important}
/* 体力が少ない時のトレーニング: 押せるが勧めない = 暗い木の板。注意の字は縁取りなしで読めるように */
H .v-p.main.worn{background:none;border:14px solid;border-image:var(--k-foot) 40 fill/14px stretch;border-radius:0;box-shadow:none;overflow:visible;color:var(--kc-foot);-webkit-text-stroke:0;text-shadow:0 2px 0 #2b1405;font-size:18px;padding:0}H .v-p.main.worn small{-webkit-text-stroke:0;color:#ffb39a;font-size:11px}
/* 大会の受付: 出られない大会も、理由まで読める明るさに(板の色で分ける) */
H .v-cup.ng.ng,H .v-cup.ng.ng *{opacity:1!important;filter:none}H .v-cup.ng.ng{background:#3a332cf2;border-style:solid}H .v-cup.ng.ng .tx b{color:#e6dcc8}H .v-cup.ng.ng .tx small{color:#ffb39a}
/* 大会の詳細・参加の確かめ・賞品の説明の窓も、木の額と紙に */
.msx.kit .v-cupwin .in{background:#fff3d3;border:9px solid;border-image:var(--k-frame) 62/15px stretch;border-radius:0;box-shadow:0 8px 18px #000a}.msx.kit .v-cupwin .h{background:linear-gradient(180deg,#7a4314,#4a2408);color:#ffe6ac;border-radius:6px}.msx.kit .v-cupwin .in>.bt{background:#fff3d3;box-shadow:0 -8px 8px -4px #fff3d3}
.msx.kit .v-cupwin .bt button:not(.mhg-plate),.msx.kit .v-cupwin .dbox button{background:none;border:10px solid;border-image:var(--k-foot) 40 fill/12px stretch;border-radius:0;color:var(--kc-foot);min-height:46px;text-shadow:0 2px 0 #2b1405}.msx.kit .v-cupwin .bt button.go:not(.mhg-plate){border-width:13px;border-image:var(--k-go) 48 fill/16px stretch;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill}
.msx.kit .v-cupwin .pzg,.msx.kit .v-cupwin .pz button:not(.rare){background:#fffaf0;border:1.5px solid #d9a959;border-radius:8px}.msx.kit .v-cupwin .dbox{background:#fff8e6;border:9px solid;border-image:var(--k-frame) 62/15px stretch;border-radius:0}
/* 修行の結果と、伸びる場面の札 */
H .r3 :is(.q-bd,.q-bd-row,.q-ri.miss,.msx-qst .qg-row,.msx-qst .qg-none),H .msx-qst :is(.qg-row,.qg-none){background:linear-gradient(180deg,#4a2c16f0,#24140af0);border:1.5px solid #c9963f80;border-radius:10px}H :is(.q-bd-bar,.qg-bar){background:#0d0704!important;border-color:#c9963f!important}H :is(.q-bd-p,.qg-p){background:#1a0f08d9!important}H .msx-qst .qg{bottom:38px}H .msx-qst .qg-cap{background:none}H .r3 .q-bd{padding:0 8px}
H .q-quick button span{white-space:nowrap;letter-spacing:-.05em}H .q-pv-h{white-space:nowrap}
H .v-p.main.worn .mt{padding-left:30px}
.msx.kit .v-cupwin .bt button.go{box-shadow:none!important}.msx.kit .v-cupwin .bt button::before,.msx.kit .v-cupwin .bt button::after{content:none!important;display:none!important}
/* 金の札・白い札の濃い字は縁取らない(字がつぶれて読めなかった) */
.msx.kit .v-band.v-band .v-turn .ph.hf,.msx.kit .v-band.v-band .v-turn .ph.hf small{color:#3b1d02;-webkit-text-stroke:0;text-shadow:none}H .v-p .hbt{-webkit-text-stroke:0;text-shadow:none}
/* ファイナルの相手・賞金ランクの表: 紺をやめて木の板 */
H .r3 .arc-foe{background:linear-gradient(180deg,#5e3417f2,#24140af2);border:2px solid #c9963f;box-shadow:0 4px 5px #0008}H .r3 .arc-foe small{color:#ffe6ac}
H .msx-r3-upcards>b{background:linear-gradient(180deg,#4a2c16f2,#24140af2);border:1.5px solid #c9963f}.msx.kit .msx-rk{background:linear-gradient(180deg,#4a2c16f2,#1a0f08f2);box-shadow:0 0 0 1.5px #c9963f}
H .q-quick button[aria-pressed=true] span{letter-spacing:-.1em;font-size:12px}
/* お祝いの場面・記念写真・初めての案内・ボックスの詳細 */
H .r3 .arc-party{top:9%}H .r3 .arc-party b{background:none;border:13px solid;border-image:var(--k-foot) 40 fill/15px stretch;border-radius:0;box-shadow:none;color:#ffe27a;-webkit-text-stroke:4px #4a1a04;paint-order:stroke fill;font-size:24px;padding:0 14px;filter:drop-shadow(0 4px 3px #0008)}H .r3 .arc-party small{display:table;margin:-4px auto 0;padding:3px 16px;border-radius:6px;background:#1a0f08d9;box-shadow:0 0 0 1.5px #c9963f;color:#ffe27a;font-size:15px;text-shadow:none}
H .r3 .arc-photo{width:86%;top:9%}H .r3 .arc-photo .pic{height:min(300px,36vh)}H .r3 .arc-photo .cap{color:#8a3210;font-size:14px}
.msx.kit.s320 .r3 .arc-aid{height:26vh;width:52%}.msx.kit .r3 .arc-foe{z-index:3}
.msx.kit .msx-beta-card{background:linear-gradient(180deg,#5e3417f7,#24140af7);border:12px solid;border-image:var(--k-frame) 62/19px stretch;border-radius:0;box-shadow:0 8px 18px #000a;padding:6px 8px 4px}.msx.kit .msx-beta-tag{background:#b8330f;color:#fff;box-shadow:0 0 0 1.5px #ffd96a}
.msx.kit .mm-teach{background:linear-gradient(180deg,#4a2c16e6,#24140ae6)!important;border:1.5px solid #c9963f80!important}
.msx.kit .msx-md-foot .mm-acts>button:not(.mhg-plate){background:none!important;border:12px solid!important;border-image:var(--k-go) 48 fill/16px stretch!important;border-radius:0;box-shadow:none!important;color:#fff!important;font-size:15px;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}.msx.kit .msx-md-foot .mm-acts>button:disabled{border-image-source:var(--k-boardoff)!important;-webkit-text-stroke:0;text-shadow:none;opacity:1}
@media (max-width:359px) and (orientation:portrait),(orientation:landscape) and (max-height:430px){.msx.kit .msx-sheet.msx-md.msx-md:has(.mm-teach){overflow-y:auto!important;display:block}.msx.kit .msx-sheet.msx-md:has(.mm-teach)>*{max-height:none!important}.msx.kit .msx-sheet.msx-md:has(.mm-teach) :is(.msx-md-low,.msx-md-panel,.msx-md-bot){max-height:none!important;overflow:visible!important;height:auto!important}.msx.kit .msx-sheet.msx-md:has(.mm-teach)>.msx-dt-close{position:sticky;bottom:-5px;z-index:8;width:100%}}
/* 組み合わせ表: 下のボタンの下から中身がのぞかない・横は8体を1画面に */
X{padding-bottom:0}X .msc-foot{padding-bottom:calc(8px + env(safe-area-inset-bottom))}
@media (max-width:340px){
X .msc-fc>span small{font-size:9.5px;letter-spacing:-.1em}X .msc-bk.a .msc-name{padding:0 14px 0 6px;letter-spacing:-.06em}X .msc-bk.a .msc-name .msc-tag{letter-spacing:-.1em;margin-left:2px}}
@media (orientation:landscape) and (max-height:430px){
X .msc-wrap[data-msc-bracket]{position:relative}X .msc-wrap[data-msc-bracket]>.msc-top{position:absolute;left:12px;top:5px;z-index:4}X .msc-wrap[data-msc-bracket] .msc-venue{height:46px}X .msc-wrap[data-msc-bracket] .msc-note{display:none}X .msc-bk.a{padding:2px 6px 2px 8px}X .msc-bk.a .msc-face{width:30px;height:30px}X .msc-foot{padding-top:2px}X .msc-foot .msc-btn{min-height:44px}}
/* 期の区切り: はしごは木の板、モンスターははしごの下にはっきり立つ */
H .msx-ki-sum{background:linear-gradient(180deg,#4a2c16f2,#24140af2);border:1.5px solid #c9963f;border-radius:10px}H .msx-ki-sum .h{color:#ffe6ac}H .msx-ki-sum .h::before,H .msx-ki-sum .h::after{border-top-color:#c9963f}
H .msx-ki.st1 .msx-ki-dim{background:linear-gradient(180deg,#1a0f0899,#1a0f0833 60%,#1a0f0800)}H .msx-ki.st1 .msx-ki-mon{opacity:1;filter:none;height:42%!important;bottom:3%!important}H .msx-ki-lad{top:14%;gap:0}
H .msx-ki-lad .rg{background:none;border:1px solid;border-image:var(--k-foot) 40 fill/11px stretch;border-radius:0;box-shadow:none;color:#ffe9b8;min-height:32px}H .msx-ki-lad .rg.done{border-image-source:var(--k-boardoff);color:#f1efe8}H .msx-ki-lad .rg.next{border-image:var(--k-boardtag) 40 fill/11px stretch;color:#6b1504}H .msx-ki-lad .rg.gold{border-image:var(--k-go) 48 fill/14px stretch;color:#fff;text-shadow:0 2px 0 #7a2506}H .msx-ki-lad .up{color:#ffd976;font-size:10px;line-height:9px}
/* 編成のモンスターのイベントの文の窓も、ほかのお話と同じ紙の板 */
.msx.kit[data-msx-wood] .msx-tev .tev-talk.narr{background:none;border:1px solid;border-image:var(--k-talk) 34 fill/12px stretch;color:#3a2010}.msx.kit[data-msx-wood] .msx-tev .tev-talk.narr .tev-tap{color:#b8330f}
H .v-phs span{background:#1a0f08;box-shadow:0 0 0 1px #c9963f66}H .v-phs span i{background:linear-gradient(90deg,#e8701a,#ffb347)}H .v-phs span b{letter-spacing:-.05em}
H .msx-ptbtns .chip{font-size:15px}
/* 紺・紫のまま残っていた窓と札(編成の効果・アシスト詳細・覚える技を選ぶ・編成の7体・持ちこみ・始める前の確認・おまかせ育成)を、同じ木と真鍮にそろえる */
H :is(.msx-ef-row,.msx-ef-mrow,.msx-md-ac,.msx-tpk,.msx-pty-r,.v-sum,.v-item,.oma-card,.oma-ord .r,.msx-asd-st span,.msx-asd-top .kv button){background:linear-gradient(180deg,#4a2c16e6,#24140ae6);border:1.5px solid #c9963f80;border-radius:10px;box-shadow:inset 0 1px 0 #ffe6ac2e,0 2px 0 #0d0704;color:#fff3d8}
H :is(.msx-ef-row.on,.msx-tpk.on,.msx-pty-r.tag,.v-item.sel,.msx-asd-top .kv button.on){border-color:#ffd976;background:linear-gradient(180deg,#7a4314,#3d1f0a)}H .msx-ef-row.grp{border-left:4px solid #f08a2c}H .msx-md-ac.gold{border-color:#ffd976;background:linear-gradient(180deg,#7a4314,#3d1f0a)}
H .msx-ef-ex{border-top-color:#c9963f66}H .msx-ef-ex p,H .msx-ef-hd .ds,H .msx-md-ac .tx{color:#fff3d8}H :is(.msx-ef-ex p.capn,.msx-md-ac .sc,.msx-asd-top .asd-up i,.v-sum .k){color:#ffcf8a}H :is(.msx-ef-hd .cap,.msx-ef-mrow .hd small,.msx-pty-r small,.msx-asd-top .sub,.msx-asd-cnt,.msx-asd-top .kv i,.msx-asd-st i,.v-item small,.v-sumsub,.msx-asd-top .asd-kvn){color:#e6d3ae}
H .msx-md-ac .tx{border-top-color:#c9963f66}H :is(.msx-md-ac .pips,.msx-ef-mrow .chips span){background:#1a0f08d9;border-color:#c9963f66}
H .msx-md-ac .ic{background:linear-gradient(180deg,#c9963f,#7d5a2c)}H .msx-md-ac[data-msx-assist-type="with"] .ic{background:linear-gradient(180deg,#e2703a,#9c3a14)}H .msx-md-ac[data-msx-assist-type="stay"] .ic{background:linear-gradient(180deg,#5b9a48,#2f5e2a)}
H .msx-ef-fc{background:#5a3a1c;border-color:#ffd976}H .msx-pty-r .fc{background:radial-gradient(circle at 50% 38%,#8a5c33,#4a2c16);box-shadow:0 0 0 1.5px #c9963f}H .msx-pty-r .pbar{background:#0d0704;box-shadow:0 0 0 1px #c9963f88}H .msx-pty-r .bd{color:#ffcf8a}H .msx-pty-r .msx-pty-tg{background:#ffcf5c;color:#3a2010}
H :is(.msx-asd-tabs button,.msx-md-alt,.v-shopgo,.v-allgo,.oma-tabs button,.oma-pol button,.oma-chips button,.oma-ord .r button){background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/10px stretch!important;border-radius:0;box-shadow:none!important;color:var(--kc-board)!important;filter:drop-shadow(0 2px 1px #0007)}H :is(.msx-asd-tabs button,.oma-tabs button,.oma-pol button,.oma-chips button) :is(small,b,i){color:inherit}
H :is(.msx-asd-tabs button.on,.oma-tabs button.sel,.oma-pol button.sel,.oma-chips button.sel){border-image-source:var(--k-boardtag)!important;color:#6b1504!important}
H .v-allgo{border-image:var(--k-foot) 40 fill/11px stretch!important;color:var(--kc-foot)!important}H .oma-btn{background:none;border:12px solid;border-image:var(--k-foot) 40 fill/12px stretch;border-radius:0;color:var(--kc-foot);padding:0;filter:drop-shadow(0 3px 2px #0008)}H .oma-btn small{color:#ffe6ac}H .oma-left,H .oma-desc{color:#fff3d8}
H .v-sum .ed{border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;color:var(--kc-board);padding:7px 14px}H .v-s6det>summary{color:#ffd976}H .v-s6det .v-s6row{border-top-color:#c9963f55}
H .v-bag>div{background:#1a0f0899;border:2px dashed #c9963f99;color:#e6d3ae;border-radius:10px}H .v-bag>div.in{border:2px solid #ffd976;background:linear-gradient(180deg,#7a4314,#3d1f0a);color:#fff3d8}
H .v-igrid button{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;color:var(--kc-board);padding:7px 3px 5px;box-shadow:none;min-height:78px}H .v-igrid button small{color:inherit}H .v-igrid button>i{color:#7a2400;font-size:12px;right:6px;top:5px}H .v-igrid button .ico{display:flex;height:38px;align-items:center;justify-content:center}H .v-igrid button.in{border-image-source:var(--k-boardtag);background:none;box-shadow:none}H .v-igrid button u{left:6px;top:5px;color:#a3210a;font-size:14px}H .v-igrid button.look{outline:0;filter:drop-shadow(0 0 5px #ffd976)}H .v-igrid button.none{opacity:1;border-image-source:var(--k-boardoff);color:#e4e2da}H .v-igrid button.none .ico{opacity:.55}H .v-igrid button.none>i{color:#e4e2da}
H .msx-tp .msx-tp-tabs>button{flex:1 1 auto;padding:0 1px;letter-spacing:-.04em}H .msx-md-foot>button.go:not(.mhg-plate),H .msx-md-foot .msx-btn.go,H .mm-acts>button.go:not(.mhg-plate),H .mm-acts>[data-msx-assist-detail-rm]{width:100%;box-sizing:border-box;background:none!important;border:12px solid!important;border-image:var(--k-go) 48 fill/16px stretch!important;border-radius:0;box-shadow:none!important;color:#fff!important;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}
H .v-item .ico{flex:none;width:38px;text-align:center}H .v-ileg{white-space:normal;flex-wrap:wrap;gap:2px 10px;font-size:11px;color:#e6d3ae}H .v-ileg .sw1{background:#c9963f}H .v-igrid button.bo::after{content:'';position:absolute;right:7px;bottom:7px;width:8px;height:8px;border-radius:2px;background:#38bdf8;box-shadow:0 0 0 1px #0d3a52}H .v-item{font-size:13px}H .v-item small{font-size:11px;line-height:1.4}
H .msx-tp .bk{background:none!important;border:10px solid!important;border-image:var(--k-foot) 40 fill/11px stretch!important;border-radius:0;color:var(--kc-foot);padding:0 3px;box-shadow:none}
/* 庭の絵は木の額に入れる */
H :is(.v-p1art,.bmf){border:11px solid!important;border-image:var(--k-frame) 62/18px stretch!important;border-radius:0;box-shadow:none;background-color:transparent!important}
/* マスモンの画面の入口の札 */
H .mm-card.mm-card{background:none!important;border:13px solid!important;border-image:var(--k-board) 40 fill/14px stretch!important;border-radius:0;box-shadow:none!important;filter:drop-shadow(0 4px 3px #0008);color:var(--kc-board)!important;padding:2px 4px}H .mm-card.mm-card *{color:inherit!important;text-shadow:none!important}H .mm-card.mm-card::before,H .mm-card.mm-card::after{content:none}H .mm-card.mm-card:disabled{border-image-source:var(--k-boardoff)!important;color:#e4e2da!important}
/* 印の大きさ */
H .v-ci[data-ki]::before,H .msx-tp-bn[data-ki]::before{width:17px;height:17px;margin:-4px 1px -4px 0}H .hi[data-ki]::before{width:26px;height:26px;margin:-2px 0}H .msx-gt-row .ic[data-ki]::before{width:32px;height:32px;margin:-4px 0}H .mcd-fav>i[data-ki]::before{width:15px;height:15px;margin:0}H .msx-md-kv b[data-ki]::before{width:17px;height:17px;margin:-4px 2px -4px 0}H .v-pa .nm[data-ki]::before{width:24px;height:24px;margin:-6px 4px -6px 0}H .v-rec small[data-ki]::before,H .v-rec .msx-ke::before{width:26px;height:26px;margin:-7px 5px -5px -3px}H .v-rec small{font-size:11.5px}H .v-hd .ti[data-ki]::before{width:24px;height:24px;margin:-6px 3px -5px 0}H .v-h[data-ki]::before{width:24px;height:24px;margin:-5px 4px -5px 0}H .sub[data-ki]::before{width:18px;height:18px;margin:-4px 3px -4px 0}
/* マスモンの一覧と詳細 */
H :is(.mhg-seg>button,button.mm-fav,button.mm-ed){background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/9px stretch!important;border-radius:0;box-shadow:none!important;color:var(--kc-board)!important;filter:drop-shadow(0 2px 1px #0007)}H .mhg-seg>button.on,H .mhg-seg>button[aria-pressed="true"]{border-image-source:var(--k-boardtag)!important;color:#6b1504!important}H .mhg-seg{background:none;border:0;gap:4px}
H .mm-gridw{background:var(--kc-panel)!important;border:1.5px solid #c9963f66!important}H .mmg-fc{background:radial-gradient(circle at 50% 38%,#a87444,#5d3a1d)!important;border-color:#c9963f!important}H .msx-md-tabs,H .msx-md-cap{background:#3a2010!important}
H :is(button.mm-fav,button.mm-ed) *{color:inherit!important}
/* 横: 下の帯は地を付けて一覧の上に。左半分が空いていた画面は、横いっぱいに使う */
.msx.kit.land[data-msx-wood] .v-ft{background:#2b1708;box-shadow:0 -2px 0 #d9a94c;position:relative;z-index:4}.msx.kit.land[data-msx-wood] .v-ft>button{min-height:44px}
.msx.kit.land[data-msx-wood]:not([data-msx-view="play"],[data-msx-view="home"]) .v-body:not(.p1):not(.one){display:flex;flex-direction:column;overflow-x:hidden;overflow-y:auto}.msx.kit.land[data-msx-wood]:not([data-msx-view="play"],[data-msx-view="home"]) .v-body:not(.p1):not(.one)>*{flex-shrink:0}
.msx.kit.land[data-msx-wood] .v-body.p1{overflow-x:hidden;overflow-y:auto}.msx.kit.land[data-msx-wood] .msx-bmg,.msx.kit.land[data-msx-wood] .v-body>:has(>.msx-bm){grid-template-columns:repeat(6,minmax(0,1fr))!important}
.msx.kit.land[data-msx-wood] .v-body:has(.r3-mscene,.r3-medal,.r3-gcard) .v-sayrow{grid-column:2;grid-row:auto;align-self:start;margin:0}.msx.kit.land[data-msx-wood] .v-body:has(.r3-mscene,.r3-medal,.r3-gcard) .v-st .br{display:flex}

.msx.kit.land[data-msx-wood] .msx-tp-team .mcd-f{aspect-ratio:auto!important;height:74px!important}.msx.kit.land[data-msx-wood] .msx-tp .v-ft{flex:none}
.msx.kit.land[data-msx-wood] .msx-team6 .mcd-f{aspect-ratio:auto!important;height:92px!important}
.msx.kit.land[data-msx-wood] .v-body>:has(>.msx-bm),.msx.kit.land[data-msx-wood] :has(>.msx-bm){grid-template-columns:repeat(6,minmax(0,1fr))!important}

.msx.kit.land[data-msx-wood] .mm-gridw :has(>[data-msx-r3-boxmon]){grid-template-columns:repeat(8,minmax(0,1fr))!important}
.msx.kit.land[data-msx-wood] .v-ft .mhg-plate{min-height:46px!important}
H .v-ft>.mhg-plate:not(.thin):not(.msx-go-plate):enabled{border:13px solid!important;border-image:var(--k-go) 48 fill/16px stretch!important;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}
.msx.kit.land[data-msx-wood] .v-body .v-ft{position:sticky;bottom:0}
H .msx-ft3>.go{font-size:16.5px!important;letter-spacing:-.05em;padding:0 2px;white-space:nowrap}H .mcd .mcd-nmt{transform-origin:0 50%}
H .ap-row .ic[data-ki]::before{width:36px;height:36px;margin:0}
H .ap-pt .slot .ic[data-ki]::before{width:24px;height:24px;margin:0}
.msx.kit.s320 .ap-row .ic[data-ki]::before{width:26px!important;height:26px!important}
H .v-aidfeat .ic[data-ki]::before{width:38px;height:38px;margin:0}
H .mm-card.mm-card{--pt-pic:#e3cb9a}
/* 入口の部屋(モンサクルーム)。N = 部屋の根。下の共通メニュー・場面の絵・題字には触らない */
N .v-hd{background:#1a0f08e6;border-bottom:1.5px solid #c9963f;color:#fff3d0}N .v-hd .ti{color:#fff3d0}
N .v-hm-refresh.v-body,N .v-hm{background:none;color:#ffe6ac}N .v-hm-refresh .v-hm-refresh-logo{border-bottom-color:#c9963f66}
N .v-hm-refresh .v-scene.hm,N .v-scene.hm{border:12px solid;border-image:var(--k-frame) 62/20px stretch;border-radius:0;box-shadow:0 4px 5px #0008;background-color:transparent}
N .v-hm-refresh button.v-hm-refresh-action{border:13px solid;border-image:var(--k-go) 48 fill/16px stretch;border-radius:0;background:none;box-shadow:none;filter:drop-shadow(0 4px 3px #0009);padding:2px 4px;color:#fff}N .v-hm-refresh button.v-hm-refresh-action .v-hm-refresh-copy .t{-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}N .v-hm-refresh button.v-hm-refresh-action .v-hm-refresh-copy :is(.d,.d2){color:#fff3d0;font-weight:900;text-shadow:0 1px 2px #5b1a03,0 0 2px #5b1a03}N .v-hm-refresh .v-hm-refresh-mark{background:#ffe6ac;border-color:#ffd976;color:#7a2506}N .v-hm-refresh .v-hm-refresh-action-arrow{color:#fff;text-shadow:0 1px 2px #5b1a03}
N .v-hm-refresh button.v-hm-new:not(.v-hm-refresh-action){border:11px solid;border-image:var(--k-foot) 40 fill/13px stretch;border-radius:0;background:none;box-shadow:none;color:var(--kc-foot);text-shadow:0 2px 0 #2b1405;filter:drop-shadow(0 3px 2px #0008)}
N .v-hm-refresh .v-hm-tile,N .v-hm-tile{border:11px solid;border-image:var(--k-board) 40 fill/12px stretch;border-radius:0;background:none;box-shadow:none;color:var(--kc-board);padding:0 2px;filter:drop-shadow(0 3px 2px #0008)}N .v-hm-tile :is(b,small),N .v-hm-refresh .v-hm-tile :is(b,small){color:inherit}
N .v-hm-refresh h2{color:#ffe6ac}N .v-hm-refresh .v-hm-lead,N .v-hm-refresh .v-hm-lead small{color:#ffe6ac}
N .v-hm-refresh .v-scene.hm{flex:none;box-sizing:border-box;min-height:150px}N .v-hm-refresh .v-scene.hm .v-nm small,N .v-scene.hm .v-nm small{color:#7a3f12}N .v-hm-refresh .v-scene.hm .v-nm{color:var(--kc-board)}
.msx.kit.land[data-msx-wood][data-msx-view="home"] .v-hm-refresh .v-scene.hm{height:270px;max-height:none;aspect-ratio:auto}
N .v-hm-cont:not(.v-hm-refresh-action){border:13px solid;border-image:var(--k-go) 48 fill/16px stretch;border-radius:0;background:none;box-shadow:none;filter:drop-shadow(0 4px 3px #0009);padding:2px 4px;color:#fff;text-shadow:0 1px 2px #5b1a03,0 0 3px #5b1a03}N .v-hm-cont+.v-hm-new:not(.v-hm-refresh-action){border:11px solid;border-image:var(--k-foot) 40 fill/13px stretch;border-radius:0;background:none;box-shadow:none;color:var(--kc-foot);-webkit-text-stroke:0;text-shadow:0 2px 0 #2b1405}
/* 始める6段: 横では中身を送れるように(持ちこみの下の品が見えなかった)・幅320の大きい字では、はみ出した「戻る」を中身より上に */
.msx.kit.land .v-body.st.one{overflow-x:hidden;overflow-y:auto}.msx.kit.s320:has(>.v-body.st) .v-hd{position:relative;z-index:5}
.msx.kit.land[data-msx-wood][data-msx-view="home"] .v-body.v-hm-refresh{overflow-x:hidden;overflow-y:auto}
/* イベント図鑑(共通の窓の中) */
D .mh-msheet-box{background:linear-gradient(#0000,#0005),#2a1a0e var(--k-desk) 50% 0/cover;border:13px solid;border-image:var(--k-frame) 62 fill/21px stretch;border-radius:0;box-shadow:none;color:#fff3d0}D .mh-msheet-hd,D .mh-msheet-ft{background:#1a0f08d9;border-color:#c9963f}
D .mh-msheet-btn,D .mdx-hbk{background:none;border:11px solid;border-image:var(--k-foot) 40 fill/12px stretch;border-radius:0;box-shadow:none;color:var(--kc-foot);padding:0 6px}
D .mdx-tabs>button{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;box-shadow:none;color:var(--kc-board)}D .mdx-tabs button.on.on{border:1px solid;border-image:var(--k-boardtag) 40 fill/9px stretch;background:none;box-shadow:none;transform:none;color:#6b1504}D .mdx-tabs button.on small,D .mdx-tabs button *{color:inherit!important}
D .mdx-row,D .mdx-read .ch{background:var(--kc-panel);border-color:#c9963f66}D .mdx-aids button{border-color:#c9963f}D .mdx-aids button.on{background:#6b3410}
/* 総合力ランキング(Tailwind 組み。根の囲い data-msx-rk は 56-monhero-success-main.jsx) */
Q>div{background:linear-gradient(#0000 40%,#0006),#1c120b var(--k-desk) 50% 100%/cover no-repeat!important}
Q [data-mh-back],Q button.mhg-chip,Q button.rounded-full{background:none!important;border:10px solid!important;border-image:var(--k-foot) 40 fill/11px stretch!important;border-radius:0!important;box-shadow:none!important;color:var(--kc-foot)!important;padding:0 4px!important}
Q [data-monsuc-rank-hero]{border:12px solid!important;border-image:var(--k-frame) 62/19px stretch!important;border-radius:0!important;box-shadow:none!important;background:none!important}
Q .mhg-seg{background:none!important;border:0!important;gap:5px}Q .mhg-seg>button,Q [data-monsuc-rank-lineage-open]{background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/10px stretch!important;border-radius:0!important;box-shadow:none!important;color:var(--kc-board)!important;filter:drop-shadow(0 2px 1px #0007)}Q .mhg-seg>button[aria-pressed="true"],Q .mhg-seg>button[aria-selected="true"]{border-image-source:var(--k-boardtag)!important;color:#6b1504!important}Q [data-monsuc-rank-lineage-open] *{color:inherit!important}
Q .mhg-tap{background:var(--kc-panel)!important;border:1.5px solid #c9963f66!important;box-shadow:0 3px 0 #0d0704!important}Q .mhg-tap[class*="pink"]{background:#5a3410!important;border-color:#ffd976!important}
P>[class*="bg-slate-9"]{background:linear-gradient(#0000,#0005),#2a1a0e var(--k-desk) 50% 0/cover!important;border-color:#c9963f!important}
P button[aria-pressed]{background:var(--kc-panel)!important;border-color:#c9963f66!important}P button[aria-pressed="true"]{background:#5a3410!important;border-color:#ffd976!important}P input{background:#1a0f08!important;border-color:#c9963f!important}P>div>div:last-child>button{background:none!important;border:11px solid!important;border-image:var(--k-foot) 40 fill/12px stretch!important;border-radius:0!important;color:var(--kc-foot)!important}
/* 大会と試合(X = 大会の全画面 .msc-root)。会場の絵・モンスター・攻撃の演出には触らない */
X{background:linear-gradient(#0000 40%,#0006),#1c120b var(--k-desk) 50% 100%/cover no-repeat;padding-top:max(10px,calc(6px + env(safe-area-inset-top)))}
X .msc-btn{background:none;border:12px solid;border-image:var(--k-go) 48 fill/15px stretch;border-radius:0;box-shadow:none;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03;filter:drop-shadow(0 4px 3px #0008);padding:0 4px}X .msc-btn::before,X .msc-btn::after{content:none}
X .msc-btn.y,X .msc-btn.g{border-width:10px;border-image:var(--k-foot) 40 fill/12px stretch;color:var(--kc-foot);-webkit-text-stroke:0;text-shadow:0 2px 0 #2b1405}X .msc-btn small{-webkit-text-stroke:0;color:inherit}X .msc-btn:disabled{border-image-source:var(--k-boardoff);color:#e4e2da;-webkit-text-stroke:0;text-shadow:none}
X .msc-foot{background:linear-gradient(#1a0f0800,#1a0f08 16%)}X .msc-ttl{background:none;border:9px solid;border-image:var(--k-foot) 40 fill/11px stretch;border-radius:0;box-shadow:none;color:#ffe6ac;padding:0 8px;text-shadow:0 2px 0 #2b1405}
X :is(.msc-vs,.msc-hero,.msa-stage){border:12px solid;border-image:var(--k-frame) 62/19px stretch;border-radius:0;box-shadow:0 5px 6px #0008}
X :is(.msc-sheet,.msc-again,.msc-p,.msc-kp){background:var(--kc-panel);border-color:#c9963f66;box-shadow:none}X .msc-seg{background:none;border:0}
X .msc-seg>button,X .msc-tabs>button{background:none;border:1px solid;border-image:var(--k-board) 40 fill/9px stretch;border-radius:0;box-shadow:none;color:var(--kc-board)}X .msc-seg>button.on,X .msc-tabs>button.on{border-image-source:var(--k-boardtag);color:#6b1504}
X .msc-pick{background:none;border:11px solid;border-image:var(--k-board) 40 fill/12px stretch;border-radius:0;box-shadow:none;color:var(--kc-board);text-shadow:none}X .msc-pick *{color:inherit}X .msc-pick b.n{color:#fff}
X .msc-panel{background:#fff6dd;border:9px solid;border-image:var(--k-frame) 62/15px stretch;border-radius:0;box-shadow:0 5px 6px #0008}
X .msc-talk{background:none;border:11px solid;border-image:var(--k-talk) 34 fill/12px stretch;border-radius:0;box-shadow:none}X .msc-sk{background:none;border:9px solid;border-image:var(--k-foot) 40 fill/11px stretch;border-radius:0;box-shadow:none;color:var(--kc-foot)}
/* 試合中 */
X .msxm.c{background:var(--kc-panel);border-color:#c9963f66}X .msa-say{background:none;border:10px solid;border-image:var(--k-talk) 34 fill/11px stretch;border-radius:0;color:#3a2010}
X .msa-dc-c{background:#1a0f08d9;border-color:#c9963f66}X .msa-dc-c.now{background:#5a3410;border-color:#ffd976;box-shadow:0 0 10px #ffcf5c66}X [data-msa-main] .msa-dc-c.now{background:#6b1c10;border-color:#ff8a5a;box-shadow:0 0 10px #ff6a3a66}
X :is(.msxm-btn,.msxm-all,.msa-tools>button){background:none;border:1px solid;border-image:var(--k-board) 40 fill/10px stretch;border-radius:0;box-shadow:none;color:var(--kc-board);text-shadow:none}X :is(.msxm-btn,.msxm-all,.msa-tools>button) :is(small,b,span){color:inherit}X :is(.msxm-btn,.msxm-all,.msa-tools>button):disabled{border-image-source:var(--k-boardoff);color:#e4e2da}X :is(.msxm-btn.hint,.msa-tools>button.on){border-image-source:var(--k-boardtag);color:#6b1504}
X .msa-hud .nm,X .msa-rnd :is(small,b){background:#2b1708e6;color:#ffe6ac}X .msa-gbar{background:#0d0704;box-shadow:0 0 0 1.5px #c9963f}
X .msa-main{background:none}X .msc-why{background:#4a1a10;border-color:#ff8a5a88}X .msc-fc>span{background:var(--kc-panel);border-color:#c9963f66}
X .msa-ctlsw{padding:0 1px;font-size:11.5px;letter-spacing:-.04em}
X .msc-fc>span.p{border-color:#ffd976;background:#5a3410}X .msa-say{padding:0 6px;line-height:1.3}X .msc-vs .nm{background:#2b1708e6;color:#ffe6ac}X .msa-dist>span:not(.cur){background:#2b1708cc}
X .msc-hero .sub{background:#2b1708e6;border-color:#c9963f}X .msc-hero.lose .big{background:#2b1708e6}
.msx.kit.land[data-msx-wood] .msc-root .msa-dc-c{padding:3px 5px}
X .msa-stage{border-width:5px;border-image-width:13px}X .msc-panel{border-width:6px;border-image-width:13px}X .msc-sk{border-width:7px;border-image-width:9px;padding:0;font-size:12px;min-width:0}X .msc-talk{border-width:8px;border-image-width:11px}
X .msa-ctlsw{font-size:11px}X .msa-ctlsw .msa-sw{transform:scale(.86);margin:0 -3px}X .msc-fc>span small{letter-spacing:-.05em}
X .msa-rnd{transform:translateX(-50%) scale(.84);transform-origin:50% 0}X .msc-venue{height:50px;min-height:0;padding:0;display:flex;align-items:center;justify-content:center}X .msc-talk{padding-top:0;padding-bottom:0;line-height:1.35}
X .msxm-all{white-space:nowrap;letter-spacing:-.05em}
`.replace(/(^|[},(])H(?=[ :{])/gm, (m, a) => a + MSX_KIT_H).replace(/(^|[},])D(?=[ {])/gm, (m, a) => a + ':is(.mh-msheet:has(.mdx-ttl),body[data-msx-rk-on] .mh-msheet)').replace(/(^|[},])Q(?=[ >{])/gm, (m, a) => a + '[data-msx-rk]').replace(/(^|[},])P(?=[ >{])/gm, (m, a) => a + '[data-msx-rk] [data-picker-sheet]').replace(/(^|[},])N(?=[ {])/gm, (m, a) => a + '.msx.kit[data-msx-wood][data-msx-view="home"]').replace(/(^|[},])X(?=[ {])/gm, (m, a) => a + '.msx.kit[data-msx-wood] .msc-root');
