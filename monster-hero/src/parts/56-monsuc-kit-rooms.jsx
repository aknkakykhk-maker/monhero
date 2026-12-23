// モンサクの、育成中のほかの画面を木の見た目にする(12/22 社長「モンサクに入ってから出るまで全部を木に」)
// 育成の始め・物語選び・ベースモン・マスモンの画面・合体・引退とアシスト効果・イベント図鑑・総合力ランキング・入口の部屋・大会と試合。土台と素材は 56-monsuc-kit.jsx。
// H は木にする画面の根(msxKitWood が data-msx-wood を付ける。M/B管理から開いたマスモンの画面には付かない)、D はイベント図鑑とランキングの決まりの共通の窓、Q はランキングの画面、P はその血統えらび、N は入口の部屋(モンサクルーム)、X は大会と試合の全画面
const MSX_KIT_ROOMS_CSS = MSX_KIT_VARS.replace('.msx.kit{', ':is(.mh-msheet:has(.mdx-ttl),[data-msx-rk],body:has([data-msx-rk]) .mh-msheet){') + `
/* 見出しの帯と道のり */
H:not([data-msx-view="play"]) .v-hd{background:#1a0f08e6;border-bottom:1.5px solid #c9963f}H .v-steps>span{background:#1a0f08;border-color:#7d5a2c;color:#d9b877}H .v-steps>span.on{background:linear-gradient(#ffb347,#e8701a);border-color:#ffd976;color:#fff;text-shadow:0 1px 2px #5b1a03}H .v-steps>span.ok{background:#e0a336;border-color:#ffd976;color:#3a2010}
H .v-h{color:#ffe6ac}
/* タブ・小さなボタンは明るい板、選んだ物は赤いふちの板 */
H :is(.v-tabs>button,.msx-tp-tabs>button,.msx-ef-tabs>button,.ap-tab,.msx-dt-more,.v-cmp-go,.msx-pt-r,.msx-md-legb,button.chip.msx-ptact){background:none!important;border:1px solid!important;border-image:var(--k-board) 40 fill/9px stretch!important;border-radius:0;color:var(--kc-board)!important;box-shadow:none!important;text-shadow:none;filter:drop-shadow(0 2px 1px #0007)}
H :is(.v-tabs>button,.msx-tp-tabs>button,.msx-ef-tabs>button,.ap-tab).on{border-image-source:var(--k-boardtag)!important;color:#6b1504!important}H :is(.v-tabs>button,.msx-tp-tabs>button,.ap-tab) *{color:inherit!important}
H :is(.v-tabs>button,.msx-tp-tabs>button,.ap-tab):disabled{border-image-source:var(--k-boardoff)!important;color:#e4e2da!important}
/* 中身の枠 */
H :is(.v-gridw,.v-kv.v-kvst.v-aidsum,.v-eps>div,.v-rec>div,.v-pa>div,.msx-gt-row,.ap-pt,.msx-tp-team,.v-soon1,.v-pt,.r3-gcard,.r3-msum){background:var(--kc-panel)!important;border:1.5px solid #c9963f66!important;box-shadow:none}
H .msx-gt-row .ic,H .ap-tile .ic,H span.ic:not(.v-aidfeat .ic):not(.msx-tp-bn){background:none}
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
H .ap-tile{background:var(--kc-panel)!important;border-color:#c9963f66!important}H .ap-tile.on,H .ap-tile[aria-pressed="true"]{background:#5a3410!important;border-color:#ffd976!important}H :is(.gauge,.stack,span.slot,.r3-gbar>u){background:#0d0704!important;border-color:#c9963f66!important}H .ap-tab{border-top-width:1px!important}
H .r3-mtag{background:#1a0f08d9}
/* マスモンの画面と合体(中の板は Tailwind の紺) */
H :is([class*="bg-slate-900"]){background:linear-gradient(#0000,#0005),#2a1a0e var(--k-desk) 50% 0/cover!important;border-color:#c9963f!important}H :is([class*="bg-slate-800"]){background:var(--kc-panel)!important}H :is(button[class*="bg-slate-700"]){background:none!important;border:11px solid!important;border-image:var(--k-foot) 40 fill/12px stretch!important;color:var(--kc-foot)!important;border-radius:0!important}
H .mfz-slot{border-color:#c9963f!important}H .mfz-slot.now{background:#6b3410!important;border-color:#ffd976!important}
H .msx-tp .bk{background:none!important;border:10px solid!important;border-image:var(--k-foot) 40 fill/11px stretch!important;border-radius:0;color:var(--kc-foot);padding:0 3px;box-shadow:none}
/* 庭の絵は木の額に入れる */
H :is(.v-p1art,.mm-desk,.bmf){border:11px solid!important;border-image:var(--k-frame) 62/18px stretch!important;border-radius:0;box-shadow:none;background-color:transparent!important}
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
.msx.kit.land[data-msx-wood] .mm-gate .mm-desk{height:150px;flex:none}
.msx.kit.land[data-msx-wood] .msx-tp-team .mcd-f{aspect-ratio:auto!important;height:74px!important}.msx.kit.land[data-msx-wood] .msx-tp .v-ft{flex:none}
.msx.kit.land[data-msx-wood] .msx-team6 .mcd-f{aspect-ratio:auto!important;height:92px!important}
.msx.kit.land[data-msx-wood] .v-body>:has(>.msx-bm),.msx.kit.land[data-msx-wood] :has(>.msx-bm){grid-template-columns:repeat(6,minmax(0,1fr))!important}
.msx.kit.land[data-msx-wood] :has(>.mm-desk){display:grid!important;grid-template-columns:1fr 1fr;gap:8px;width:100%;align-items:stretch}.msx.kit.land[data-msx-wood] :has(>.mm-desk)>.mm-desk{height:auto!important;min-height:250px!important}
.msx.kit.land[data-msx-wood] .mm-gridw :has(>[data-msx-r3-boxmon]){grid-template-columns:repeat(8,minmax(0,1fr))!important}
.msx.kit.land[data-msx-wood] .v-ft .mhg-plate{min-height:46px!important}
H .v-ft>.mhg-plate:not(.thin):not(.msx-go-plate):enabled{border:13px solid!important;border-image:var(--k-go) 48 fill/16px stretch!important;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03}
.msx.kit.land[data-msx-wood] .v-body .v-ft{position:sticky;bottom:0}
H .msx-ft3>.go{font-size:16.5px!important;letter-spacing:-.05em;padding:0 2px;white-space:nowrap}H .mcd .mcd-nmt{transform-origin:0 50%}
H .ap-tile .ic[data-ki]::before{width:32px;height:32px;margin:-2px 0}H .ap-big .ic[data-ki]::before{width:46px;height:46px;margin:0}H .v-aidfeat .ic[data-ki]::before{width:38px;height:38px;margin:0}
H .mm-card.mm-card{--pt-pic:#e3cb9a}H .mm-card.mm-card :has(>.mm-pics){background:#e3cb9a!important}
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
X{background:linear-gradient(#0000 40%,#0006),#1c120b var(--k-desk) 50% 100%/cover no-repeat}
X .msc-btn{background:none;border:12px solid;border-image:var(--k-go) 48 fill/15px stretch;border-radius:0;box-shadow:none;color:#fff;-webkit-text-stroke:4px #7a2506;paint-order:stroke fill;text-shadow:0 2px 0 #5b1a03;filter:drop-shadow(0 4px 3px #0008);padding:0 4px}X .msc-btn::before,X .msc-btn::after{content:none}
X .msc-btn.y,X .msc-btn.g{border-width:10px;border-image:var(--k-foot) 40 fill/12px stretch;color:var(--kc-foot);-webkit-text-stroke:0;text-shadow:0 2px 0 #2b1405}X .msc-btn small{-webkit-text-stroke:0;color:inherit}X .msc-btn:disabled{border-image-source:var(--k-boardoff);color:#e4e2da;-webkit-text-stroke:0;text-shadow:none}
X .msc-foot{background:linear-gradient(#0000,#1a0f08e6 30%)}X .msc-ttl{background:none;border:9px solid;border-image:var(--k-foot) 40 fill/11px stretch;border-radius:0;box-shadow:none;color:#ffe6ac;padding:0 8px;text-shadow:0 2px 0 #2b1405}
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
`.replace(/(^|[},(])H(?=[ :{])/gm, (m, a) => a + MSX_KIT_H).replace(/(^|[},])D(?=[ {])/gm, (m, a) => a + ':is(.mh-msheet:has(.mdx-ttl),body:has([data-msx-rk]) .mh-msheet)').replace(/(^|[},])Q(?=[ >{])/gm, (m, a) => a + '[data-msx-rk]').replace(/(^|[},])P(?=[ >{])/gm, (m, a) => a + '[data-msx-rk] [data-picker-sheet]').replace(/(^|[},])N(?=[ {])/gm, (m, a) => a + '.msx.kit[data-msx-wood][data-msx-view="home"]').replace(/(^|[},])X(?=[ {])/gm, (m, a) => a + '.msx.kit[data-msx-wood] .msc-root');
