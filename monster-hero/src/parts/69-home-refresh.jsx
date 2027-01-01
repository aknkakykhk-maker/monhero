// 新しいホーム(2026-12-22 ホーム刷新)。公開の印 homeRefresh(21-home-refresh-nav.jsx の homeRefreshOn)が入のときだけ、
// 69-screen-home.jsx の HomeScreen がこちらを出す。切のときは今までの HomeScreenV2 のまま。
const HOME_REFRESH_CSS = `
/* ホームにだけ適用。2026-12-22 社長: 上半分は1枚の帯、下半分は額縁の付いた入口(前回の刷新版の形) */
.mh-home-refresh{--hr-ink:#fff3d6;--hr-sub:#cfe0d2;--hr-gold:#e3c27a;--hr-bar:#10251fee;--hr-side:10px;--hr-gap:8px;--sg-large:118px;--sg-success:132px;--sg-small:62px;display:flex;flex-direction:column}
.mh-home-refresh .mh-hr-page{display:flex;flex-direction:column;position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:none}
.mh-home-refresh .mh-hr-page::-webkit-scrollbar{display:none}
/* ---- 上の帯(1枚)。名前と Lv・ダイヤが主役。ブリーダーPは小さく1行、設定とお知らせは枠なしの絵 ---- */
.mh-home-refresh .mh-hr-header{position:relative;z-index:5;flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto 44px minmax(48px,max-content);align-items:center;column-gap:4px;min-height:62px;padding:3px 6px 3px 8px;background:var(--hr-bar);border-bottom:2px solid var(--hr-gold);color:var(--hr-ink);box-shadow:0 3px 0 #0007}
.mh-home-refresh .mh-hr-header .mh-home-player{display:flex;align-items:center;gap:8px;min-width:0;width:100%;height:auto;min-height:56px;padding:2px 0;background:none;border:0;border-radius:10px;box-shadow:none;backdrop-filter:none;text-align:left}
.mh-home-refresh .mh-hr-header .mh-home-avatar{flex:0 0 42px;width:42px;height:42px;margin:0}
.mh-home-refresh .mh-hr-header .mh-home-player-copy{flex:1 1 0;min-width:0;overflow:visible}
/* 名前は1行。入らない時は端末の拡大を外し、次に1段小さくする(watchHomeRefreshText)。それでも長い名前は「…」 */
.mh-home-refresh .mh-hr-header .mh-home-player-copy strong{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;line-height:1.25;font-weight:800;color:var(--hr-ink)}
.mh-home-refresh .mh-hr-header .mh-home-player-copy strong[data-long],.mh-home-refresh .mh-hr-header .mh-home-player-copy strong[data-fit="2"]{font-size:11px;letter-spacing:-.04em}
.mh-home-refresh .mh-hr-header .mh-home-player-copy strong[data-fit]{-webkit-text-size-adjust:100%;text-size-adjust:100%}
.mh-home-refresh .mh-hr-level{display:flex;width:max-content;transform-origin:left center;align-items:baseline;gap:3px;line-height:1;margin-top:2px;color:#ffd96a;font-variant-numeric:tabular-nums;white-space:nowrap}
.mh-home-refresh .mh-hr-level span{font-size:11px;font-weight:900}
.mh-home-refresh .mh-hr-level strong,.mh-home-refresh .mh-hr-header .mh-home-player-copy .mh-hr-level strong{display:inline;font-size:24px;font-weight:950;line-height:1;letter-spacing:-.02em;color:inherit;white-space:nowrap;text-shadow:0 2px 0 #4a2f05}
.mh-home-refresh .mh-hr-level[data-long] strong{font-size:18px!important}
.mh-home-refresh .mh-hr-money{display:flex;flex-direction:column;justify-content:center;align-items:flex-end;gap:3px;box-sizing:border-box;width:clamp(86px,27cqw,124px);min-height:52px;padding:0 clamp(5px,10cqw - 30px,7px) 0 clamp(4px,10cqw - 30px,9px);background:none;border:0;border-left:1px solid #e3c27a55;border-right:1px solid #e3c27a55;color:var(--hr-ink);font-variant-numeric:tabular-nums;white-space:nowrap;container-type:inline-size}
.mh-home-refresh .mh-hr-money-row{display:flex;align-items:center;justify-content:flex-end;gap:3px;width:max-content;transform-origin:right center;line-height:1.1}
.mh-home-refresh .mh-hr-money-row svg{flex:none}
.mh-home-refresh .mh-hr-money-row [data-hr-value]{font-size:min(17px,calc((100cqi - 18px)/(var(--hr-number-len) * .62)));font-weight:950}
.mh-home-refresh .mh-hr-money-row--bp{color:var(--hr-sub);font-size:11px;font-weight:800}
.mh-home-refresh .mh-hr-money-row--bp [data-hr-value]{font-size:min(12px,calc((100cqi - 18px)/(var(--hr-number-len) * .62)));font-weight:800}
.mh-home-refresh .mh-hr-tool{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;width:100%;min-width:44px;min-height:52px;padding:0;background:none;border:0;color:var(--hr-ink);font-size:10px;font-weight:800;line-height:1;white-space:nowrap}
.mh-home-refresh .mh-hr-tool:active,.mh-home-refresh .mh-hr-header .mh-home-player:active,.mh-home-refresh button.mh-hr-money:active{transform:translateY(2px);filter:brightness(.85)}
.mh-home-refresh .mh-hr-tool em{position:absolute;top:0;left:27px;min-width:18px;border:1.5px solid #fff5d4;border-radius:10px;background:#c8372a;color:#fff;padding:0 3px;font:900 11px/15px sans-serif;text-align:center}
.mh-home-refresh .mh-hr-tool em[data-over]{left:auto!important;right:-3px}
.mh-home-refresh .mh-hr-header button:focus-visible{outline:2px solid #ffe8ac;outline-offset:-2px}
/* ---- 帯の下: 左にイベント、右に時計(帯からぶら下がる板)と周回の置き場 ---- */
.mh-home-refresh .mh-hr-upper{position:relative;z-index:5;flex:none;display:grid;grid-template-columns:minmax(0,1fr) 98px;column-gap:8px;align-items:start;padding:0 var(--hr-side) 0;pointer-events:none}
.mh-home-refresh .mh-hr-upper button{pointer-events:auto}
.mh-home-refresh .mh-hr-ribbon{grid-column:2;grid-row:1;display:flex;flex-direction:column;align-items:center;gap:2px;margin-right:-4px}
.mh-home-refresh .mh-hr-ribbon [data-home-top-clock]{display:block;height:44px}
.mh-home-refresh .mh-hr-ribbon .mh-tod-clock{position:relative;inset:auto;display:flex;align-items:flex-start;justify-content:center;min-width:84px;min-height:44px;margin:0;padding:0;background:none;border:0;box-shadow:none;color:var(--hr-ink);font-size:12px;font-weight:900;line-height:26px;font-variant-numeric:tabular-nums;white-space:nowrap;isolation:isolate}
.mh-home-refresh .mh-hr-ribbon .mh-tod-clock::before{content:'';position:absolute;z-index:-1;inset:-2px 4px 16px;background:#10251f;border:2px solid var(--hr-gold);border-top:0;border-radius:0 0 10px 10px}
.mh-home-refresh .mh-hr-ribbon [data-quick-anywhere-slot]{display:block;width:98px;height:44px;pointer-events:none}
/* 周回の札は2段(◯周目 / W◯/10)。1段だと「10周目 W10/10」で置き場(幅98)を越え、画面の隅へ逃げて札にかかる */
button[data-quick-anywhere][data-home-refresh][data-screen="HOME"]{display:flex;flex-direction:column;align-items:center;gap:1px;box-sizing:border-box;width:92px;max-width:92px;height:44px;min-height:44px!important;padding:0 4px!important;overflow:hidden;justify-content:center;border-radius:10px;white-space:nowrap;line-height:1}
button[data-quick-anywhere][data-home-refresh][data-screen="HOME"] > span{line-height:16px;overflow:visible}
.mh-home-refresh .mh-hr-news{grid-column:1;grid-row:1;display:grid;gap:4px;min-width:0;padding-top:8px}
.mh-home-refresh .mh-hr-news>.mh-home-band{position:relative;inset:auto;margin:0;width:100%;min-width:0}
/* 帯の中の札は高さ100%で描くので、枠の高さは必ず決めておく(auto だと札が4pxに潰れて、開催中のイベントへ入れなくなる) */
.mh-home-refresh .mh-hr-news .mh-home-band-view{width:100%;height:66px;pointer-events:auto}
.mh-home-refresh .mh-hr-news>.mh-home-assistant,.mh-home-refresh .mh-hr-news>.mh-home-assistant-fold{position:relative;inset:auto;margin:0;min-width:0;max-width:100%;z-index:auto;justify-self:start}
.mh-home-refresh .mh-hr-news>.mh-home-assistant{width:100%!important}
/* ---- 下半分: 額縁の付いた入口3枚(モンサクが大きい)・左に事件簿とカード・右にミッションとギフト ---- */
.mh-home-refresh .mh-hr-board.mh-home-dock{position:relative;inset:auto;z-index:3;min-width:0;display:grid;flex:none;align-items:end;grid-template-columns:minmax(0,1.13fr) minmax(0,1.13fr) minmax(0,1.58fr);grid-template-rows:auto auto;gap:12px var(--hr-gap);margin:auto 8px 6px;padding:8px 0 0;background:none;box-shadow:none;pointer-events:none}
.mh-home-refresh .mh-hr-board.mh-home-dock::before{display:none}
.mh-home-refresh .mh-hr-board>div{pointer-events:none}
.mh-home-refresh .mh-hr-board button{pointer-events:auto}
.mh-home-refresh .mh-hr-board .mh-home-nextstep{grid-column:1/-1;grid-row:1;align-self:end;position:relative;z-index:4;min-height:48px;margin:0;width:100%;max-width:none}
.mh-home-refresh .mh-hr-stories{grid-column:1/3;grid-row:1;display:grid;justify-items:start;gap:12px;min-width:0}
.mh-home-refresh .mh-hr-stories:empty{display:none}
.mh-home-refresh .mh-hr-rewards{grid-column:3;grid-row:1;display:grid;grid-template-columns:max-content;justify-content:end;justify-items:stretch;gap:9px;margin-right:-2px;min-width:0}
.mh-home-refresh .mh-hr-signs.mh-home-dock-top{grid-column:1/-1;grid-row:2;position:relative;inset:auto;display:grid;flex:none;grid-template-columns:minmax(0,1.13fr) minmax(0,1.13fr) minmax(0,1.58fr);gap:var(--hr-gap);align-items:end;max-width:none;margin:0;width:100%}
.mh-home-refresh .mh-hr-board:has(.mh-home-nextstep) :is(.mh-hr-stories,.mh-hr-rewards){grid-row:2}
.mh-home-refresh .mh-hr-board:has(.mh-home-nextstep) .mh-hr-signs{grid-row:3}
.mh-home-refresh .mh-hr-board:not(:has([data-home-monhero-success])),.mh-home-refresh .mh-hr-board:not(:has([data-home-monhero-success])) .mh-hr-signs{grid-template-columns:repeat(2,minmax(0,1fr))}
.mh-home-refresh .mh-hr-board:not(:has([data-home-monhero-success])) .mh-hr-stories{grid-column:1}
.mh-home-refresh .mh-hr-board:not(:has([data-home-monhero-success])) .mh-hr-rewards{grid-column:2}
/* 額縁の素材: 円盤石(彫った石 + 金の縁。2026-12-22 社長「A 円盤石」)。石の肌は1枚(tools/image/home-refresh-stone.js)を半透明で敷き、色は下の地で決める。
   --st-c 石の色 / --st-t 下の厚み。縁は面の外側 2px に収め、中の絵と題字の位置・大きさは変えない */
.mh-home-refresh{--st-skin:url('images/home-refresh/ui/stone.webp');--st-gold:linear-gradient(160deg,#fff3c0,#e0ad45 22%,#8a5a18 48%,#f4d27c 62%,#a36f22 82%,#ffe9a8);--st-edge:#0a0d0c;--st-thick:#3b2a12}
.mh-home-refresh .mh-hr-sign,.mh-home-refresh .mh-hr-signs>.mh-home-success{isolation:isolate;position:relative;box-sizing:border-box;display:block;min-width:0;width:100%;max-width:none;min-height:44px;margin:0;padding:0;border:2px solid transparent;border-radius:10px 10px 8px 8px;background:var(--st-skin) 0 0/240px 120px padding-box,linear-gradient(#7d8a84,#66736d) padding-box,var(--st-gold) border-box;box-shadow:0 0 0 1px var(--st-edge),0 3px 0 1px var(--st-thick),0 5px 5px 1px #0009;overflow:visible;text-align:center;color:#fff3cd}
.mh-home-refresh .mh-hr-sign:active,.mh-home-refresh .mh-hr-signs>.mh-home-success:active{transform:translateY(3px);box-shadow:0 0 0 1px var(--st-edge)}
.mh-home-refresh .mh-hr-sign--large{height:var(--sg-large);--sg-name:38px}
.mh-home-refresh .mh-hr-signs>.mh-home-success{height:var(--sg-success);--sg-name:44px}
.mh-home-refresh .mh-hr-sign--small{width:min(108px,100%);height:var(--sg-small);--sg-name:22px}
.mh-home-refresh .mh-hr-sign-land{position:absolute;inset:3px 3px calc(var(--sg-name) + 2px);overflow:hidden;border-radius:6px 6px 2px 2px;background:#343e33;pointer-events:none}
.mh-home-refresh .mh-hr-sign-land img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 40%}
.mh-home-refresh .mh-hr-sign-pair{position:absolute;z-index:2;pointer-events:none;inset:-8px 4px calc(var(--sg-name) + 3px);display:flex;align-items:end;justify-content:center}
.mh-home-refresh .mh-hr-sign--small .mh-hr-sign-pair{inset:0 4px calc(var(--sg-name) + 2px)}
.mh-home-refresh .mh-hr-sign-pair img{display:block;min-width:0;width:50%;height:100%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 1px 1px #231c2760)}
.mh-home-refresh .mh-hr-sign-pair img:only-child{width:86%}
.mh-home-refresh .mh-hr-sign-pair--success img:nth-child(1){width:46%}
.mh-home-refresh .mh-hr-sign-pair--success img:nth-child(2){width:54%;height:78%}
.mh-home-refresh .mh-hr-sign-name{position:absolute;z-index:3;inset:auto 3px 3px;height:var(--sg-name);box-sizing:border-box;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:3px;border-radius:2px 2px 5px 5px;border-top:1px solid #0a0d0c;background:linear-gradient(#ffffff1f,#0000 35%,#00000040),var(--st-skin) 50% 50%/240px 120px,var(--sg-plate,#353831);box-shadow:inset 0 0 0 1px #0000008c,inset 0 0 0 2px #ffffff2e;color:#fff3cd;line-height:1.05;white-space:nowrap}
.mh-home-refresh .mh-hr-type{display:flex;flex:none;flex-direction:inherit;align-items:center;width:max-content}
.mh-home-refresh .mh-hr-sign-name b{font-weight:950;letter-spacing:-.04em;font-size:clamp(10.5px,3.35cqw,16px)}
.mh-home-refresh .mh-hr-sign-name small{font-size:10px;font-weight:800;color:#f0dcae}
.mh-home-refresh .mh-home-success .mh-hr-sign-name b{font-size:clamp(13px,4.2cqw,20px)}
.mh-home-refresh .mh-hr-sign--small .mh-hr-sign-name{flex-direction:row;align-items:center;gap:3px}
.mh-home-refresh .mh-hr-sign--rhythm{--sg-plate:#4d4a78}.mh-home-refresh .mh-hr-sign--battle{--sg-plate:#7d4a3f}.mh-home-refresh .mh-home-success{--sg-plate:#46684f}.mh-home-refresh .mh-hr-sign--case{--sg-plate:#6b4c37}.mh-home-refresh .mh-hr-sign--card{--sg-plate:#37615a}
/* 名前は題字(小さく「モンヒロ」+大きく遊びの名前。2026-12-22 社長が案2を選んだ) */
.mh-home-refresh .mh-hr-board .mh-hr-sign--large{--sg-name:45px}.mh-home-refresh .mh-hr-board .mh-home-success{--sg-name:51px}
.mh-home-refresh .mh-hr-board .mh-hr-sign-name{gap:0}
.mh-home-refresh .mh-hr-board .mh-hr-sign-name small{font-size:10.5px;letter-spacing:.06em}
/* 幅の広い端末では、傾けた題字の下端も札の内側に置く。絵・文字・押せる範囲はそのまま。 */
@container(min-width:480px) and (min-height:620px){.mh-home-refresh .mh-hr-board .mh-hr-sign-name:has(.mh-hr-logo){padding-bottom:5px}}
.mh-home-refresh .mh-hr-logo{display:flex;justify-content:center;font-weight:950;line-height:1.06;letter-spacing:-.02em;color:var(--p-fill);text-shadow:1.5px 0 0 var(--p-line),-1.5px 0 0 var(--p-line),0 1.5px 0 var(--p-line),0 -1.5px 0 var(--p-line),1px 1px 0 var(--p-line),-1px 1px 0 var(--p-line),1px -1px 0 var(--p-line),-1px -1px 0 var(--p-line),0 3.5px 0 var(--p-drop)}
.mh-home-refresh .mh-hr-sign-name .mh-hr-logo{font-size:clamp(20px,6.1cqw,30px)}
.mh-home-refresh .mh-home-success .mh-hr-sign-name .mh-hr-logo{font-size:clamp(23px,7cqw,36px)}
.mh-home-refresh .mh-hr-logo i{display:block;font-style:normal}
.mh-home-refresh .mh-hr-sign--rhythm{--p-fill:#fff;--p-line:#7a1fd0;--p-drop:#19d3e6}.mh-home-refresh .mh-hr-sign--rhythm .mh-hr-logo{transform:skewX(-12deg)}
.mh-home-refresh .mh-hr-sign--battle{--p-fill:#ffe27a;--p-line:#a3200f;--p-drop:#2b0605}.mh-home-refresh .mh-hr-sign--battle .mh-hr-logo{transform:rotate(-4deg)}
.mh-home-refresh .mh-home-success{--p-fill:#fff;--p-line:#1f7a3e;--p-drop:#f2b632}
.mh-home-refresh .mh-home-success .mh-hr-logo i:nth-child(odd){transform:translateY(1px) rotate(-5deg)}
.mh-home-refresh .mh-home-success .mh-hr-logo i:nth-child(even){transform:translateY(-2px) rotate(4deg)}
.mh-home-refresh .mh-hr-board .mh-hr-sign--small .mh-hr-sign-name b{font-size:clamp(13px,3.9cqw,16px);letter-spacing:-.05em}
.mh-home-refresh .mh-hr-board .mh-hr-sign--card .mh-hr-sign-name b{font-size:clamp(12px,3.3cqw,14px)}
/* 印の札(β版・開催中)。モンスターの顔にかけないよう、絵の右下(名前の板のすぐ上)へ */
.mh-home-refresh .mh-hr-signs .mh-home-event-badge{position:absolute!important;transform-origin:bottom right;z-index:4;display:flex!important;align-items:center;inset:auto 4px calc(var(--sg-name) + 4px) auto!important;left:auto!important;width:max-content;transform:none!important;padding:1px 6px!important;font-size:10px!important;line-height:14px!important;animation:none!important;white-space:nowrap}
.mh-home-refresh .mh-hr-signs .mh-home-event-badge::before,.mh-home-refresh .mh-hr-signs .mh-home-event-badge::after,.mh-home-refresh .mh-hr-signs .mh-home-event-badge-shine{display:none!important}
.mh-home-refresh .mh-hr-sign em[data-home-soon-badge]{position:absolute!important;z-index:4;inset:-8px auto auto 4px!important;font-size:10px!important}
/* ミッションとギフト: 雪に埋もれないよう板に載せ、受け取れる物がある時だけ赤茶と金にする */
.mh-home-refresh .mh-hr-reward{position:relative;display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;align-content:center;gap:1px;width:max-content;min-width:64px;height:56px;padding:0 1px;background:var(--st-skin) 0 0/240px 120px padding-box,linear-gradient(#46544e,#34413c) padding-box,linear-gradient(#a5895a,#5e4a28) border-box;border:1px solid transparent;border-radius:12px;box-shadow:0 0 0 1px var(--st-edge),0 3px 0 1px #1c1710;text-shadow:0 1px 2px #000;color:var(--hr-ink);font-size:11px;font-weight:850;line-height:1.1;white-space:nowrap;letter-spacing:-.04em}
.mh-home-refresh .mh-hr-reward>span{width:max-content}
.mh-home-refresh .mh-hr-reward img{width:34px;height:34px;object-fit:contain}
.mh-home-refresh .mh-hr-reward:active{transform:translateY(2px)}
.mh-home-refresh .mh-hr-reward[data-ready]{background:var(--st-skin) 0 0/240px 120px padding-box,linear-gradient(#a14a2a,#7a2f16) padding-box,var(--st-gold) border-box;border:2px solid transparent;box-shadow:0 0 0 1px var(--st-edge),0 3px 0 1px #3b1408}
.mh-home-refresh .mh-hr-reward[data-ready] img{width:38px;height:38px;margin-top:-6px}
.mh-home-refresh .mh-hr-reward em{position:absolute;top:-7px;right:-4px;min-width:20px;border:2px solid #fff5d4;border-radius:12px;padding:0 4px;background:#c8372a;color:#fff;font:900 12px/16px sans-serif;text-align:center}
/* 歩くモンスターは、入口の札より上の広場だけを歩く */
.mh-home-refresh .mh-home-masumon-layer{bottom:42%}
/* 助手がいる印の置き場(56-assistant-life-house.jsx が測って置く)。絵にも字にもかけない */
.mh-home-refresh [data-home-face-spot]{position:absolute;pointer-events:none;width:28px;height:24px;right:6px;top:4px}
.mh-home-refresh .mh-hr-board [data-home-face-spot]{top:-13px;right:-3px}
.mh-home-refresh .mh-hr-nav{position:relative;z-index:4;flex:none;min-width:0}
/* ここから4つは、端末で字を大きくしている時(data-hr-bigtext)だけ。ふつうの大きさの見た目は変えない */
.mh-home-refresh[data-hr-bigtext] .mh-hr-level{margin-top:3px}
.mh-home-refresh[data-hr-bigtext] .mh-hr-money{gap:5px}
/* 下の5つは長い名前の分だけ幅を譲り合う。他の画面にある共通のナビは変えない。 */
.mh-home-refresh[data-hr-bigtext] .mh-hr-nav .mh-home-refresh-nav{grid-template-columns:repeat(5,minmax(max-content,1fr))}
.mh-home-refresh[data-hr-bigtext] .mh-hr-nav .mh-home-refresh-nav button{grid-template-columns:auto;justify-content:center;grid-template-rows:33px auto}
.mh-home-refresh[data-hr-bigtext] .mh-hr-nav .mh-home-refresh-nav button span{line-height:1.1}
@media(max-width:355px),(orientation:landscape) and (max-height:450px){
 .mh-home-refresh[data-hr-bigtext] .mh-hr-nav .mh-home-refresh-nav button{grid-template-rows:27px auto}
}
/* 案内(チュートリアル)が指す所は、入っている段ごと暗幕より前に出して光らせる */
.mh-home-refresh :is(.mh-hr-header,.mh-hr-news,.mh-hr-board,.mh-hr-nav):has(.is-tutorial-spot){z-index:90001;overflow:visible}
.mh-home-refresh :is(.mh-hr-sign,.mh-hr-reward,.mh-home-refresh-nav button).is-tutorial-spot{position:relative;border-color:#fce7f3;border-radius:10px;filter:brightness(1.35) saturate(1.1);box-shadow:0 0 0 4px #f472b6,0 0 0 10px #f472b655,0 0 46px 12px #f472b6cc;animation:mhTutorialSpot 1.35s ease-in-out infinite}
.mh-home-refresh :is(.mh-hr-sign,.mh-hr-reward,.mh-home-refresh-nav button).is-tutorial-spot::before{content:'▼';position:absolute;left:50%;bottom:100%;margin-bottom:5px;transform:translateX(-50%);color:#fbcfe8;font-size:22px;line-height:1;text-shadow:0 0 10px #f472b6;pointer-events:none}
@media(prefers-reduced-motion:reduce){.mh-home-refresh .is-tutorial-spot{animation:none!important}}
/* レイドの絵は押す物より後ろ */
.mh-home-refresh [data-home-raid-jack-wrap]{z-index:2!important}
/* 入れ物(container)自身には @container の決まりが効かないので、大きさごとの値は1つ中の要素に書く */
/* 入れ物(container)自身には @container の決まりが効かないので、大きさごとの値は1つ中の要素に書く */
@container(max-width:350px){.mh-home-refresh .mh-hr-tool em{left:17px}.mh-home-refresh>*{--hr-side:7px;--hr-gap:5px}.mh-home-refresh .mh-hr-header{grid-template-columns:minmax(0,1fr) auto 44px minmax(44px,max-content);column-gap:0;padding-inline:5px 3px}.mh-home-refresh .mh-hr-header .mh-home-avatar{flex-basis:38px;width:38px;height:38px}.mh-home-refresh .mh-hr-header .mh-home-player{gap:6px}.mh-home-refresh .mh-hr-upper{grid-template-columns:minmax(0,1fr) 90px;column-gap:4px}.mh-home-refresh .mh-hr-reward{width:58px;height:49px;font-size:10.5px;letter-spacing:-.07em}.mh-home-refresh .mh-hr-reward img{width:28px;height:28px}.mh-home-refresh .mh-hr-reward[data-ready] img{width:32px;height:32px}}
@container(max-aspect-ratio:1) and (max-height:720px){.mh-home-refresh>*{--sg-large:102px;--sg-success:114px;--sg-small:56px}.mh-home-refresh .mh-hr-news .mh-home-band-view{height:58px}.mh-home-refresh .mh-home-masumon-layer{bottom:47%}.mh-home-refresh [data-home-raid-jack-wrap]{top:43%!important;transform:translate(-50%,-50%) scale(.82)!important}}
@container(max-aspect-ratio:1) and (max-height:620px){.mh-home-refresh>*{--sg-large:92px;--sg-success:104px;--sg-small:50px}.mh-home-refresh .mh-hr-board.mh-home-dock{gap:9px var(--hr-gap)}.mh-home-refresh .mh-hr-stories,.mh-home-refresh .mh-hr-rewards{gap:9px}.mh-home-refresh .mh-hr-header{min-height:54px}.mh-home-refresh .mh-hr-header .mh-home-player,.mh-home-refresh .mh-hr-tool,.mh-home-refresh .mh-hr-money{min-height:48px}.mh-home-refresh .mh-home-masumon-layer{bottom:50%}.mh-home-refresh [data-home-raid-jack-wrap]{top:41%!important;transform:translate(-50%,-50%) scale(.68)!important}}
/* 助手の吹き出しを出している時は、レイドの絵を吹き出しの下(左右の入口のあいだ)へ下げる */
.mh-home-refresh:has(.mh-hr-news>.mh-home-assistant) [data-home-raid-jack-wrap]{top:51%!important;transform:translate(-50%,-50%) scale(.92)!important}
@container(max-aspect-ratio:1) and (max-height:720px){.mh-home-refresh:has(.mh-hr-news>.mh-home-assistant) [data-home-raid-jack-wrap]{top:55%!important;transform:translate(-50%,-50%) scale(.72)!important}}
@container(max-aspect-ratio:1) and (max-height:620px){.mh-home-refresh:has(.mh-hr-news>.mh-home-assistant) [data-home-raid-jack-wrap]{top:60%!important;transform:translate(-50%,-50%) scale(.68)!important}}
/* 低い縦(320×568)で台詞が長いと、吹き出しの下の「隠す」と会話のボタンが事件簿の札に乗る。顔を上に寄せ、ボタンは顔の下へ縦に並べる(低い横と同じ) */
@container(max-aspect-ratio:1) and (max-height:620px){.mh-home-refresh .mh-hr-news>.mh-home-assistant [data-assistant-bubble]{align-items:flex-start}.mh-home-refresh .mh-hr-news>.mh-home-assistant [data-bubble-text]~span.absolute,.mh-home-refresh .mh-hr-news>.mh-home-assistant [data-assistant-bubble]>:nth-child(2)>span.absolute{bottom:auto!important;top:14px!important}.mh-home-refresh .mh-hr-news>.mh-home-assistant .mh-home-assistant-hide{top:48px!important;bottom:auto!important;left:0!important}.mh-home-refresh .mh-hr-news>.mh-home-assistant .mh-home-peer-mark{top:94px;left:7px;width:34px;height:34px;font-size:15px}}
@container(min-width:600px) and (max-aspect-ratio:1.2){.mh-home-refresh>*{--sg-large:138px;--sg-success:154px;--sg-small:70px}.mh-home-refresh .mh-hr-header{grid-template-columns:minmax(0,1fr) auto 64px 72px}.mh-home-refresh .mh-hr-news{max-width:440px}.mh-home-refresh .mh-hr-sign--small{--hr-story-width:140px;width:140px}}
/* 横の低い画面: 下の1列に「事件簿とカード | 入口3枚 | ミッションとギフト」を並べ、上の広場をまるごと空ける。台詞はイベントの帯の右隣 */
@container(min-aspect-ratio:1.2) and (max-height:600px){
 .mh-home-refresh>*{--sg-large:104px;--sg-success:114px;--sg-small:54px;--hr-row:114px;--hr-band:min(284px,35cqw)}
 .mh-home-refresh .mh-hr-page{padding-left:var(--mh-sa-left,0px);padding-right:var(--mh-sa-right,0px)}
 .mh-home-refresh .mh-hr-header{min-height:52px}.mh-home-refresh .mh-hr-header .mh-home-player,.mh-home-refresh .mh-hr-tool,.mh-home-refresh .mh-hr-money{min-height:48px}.mh-home-refresh .mh-hr-header .mh-home-avatar{width:40px;height:40px;flex-basis:40px}
 .mh-home-refresh .mh-hr-upper{grid-template-columns:minmax(0,1fr) 98px}
 .mh-home-refresh .mh-hr-news{grid-template-columns:var(--hr-band) minmax(0,360px);gap:4px 10px;align-items:start}
 .mh-home-refresh .mh-hr-news>.mh-home-band{grid-column:1;grid-row:1}
 .mh-home-refresh .mh-hr-news .mh-home-band-view{height:58px}
 .mh-home-refresh .mh-hr-news>.mh-home-assistant{grid-column:2;grid-row:1/3}
 .mh-home-refresh .mh-hr-news:not(:has(>.mh-home-band))>.mh-home-assistant{grid-column:1/3;max-width:360px}
 .mh-home-refresh .mh-hr-news>.mh-home-assistant-fold{grid-column:1;grid-row:2}
 .mh-home-refresh .mh-hr-board.mh-home-dock{grid-template-columns:128px minmax(0,1fr) 64px!important;grid-template-rows:auto auto;align-items:end;margin:auto 8px 6px;padding:0;gap:6px 9px}
 .mh-home-refresh .mh-hr-board .mh-home-nextstep{grid-column:1/-1;grid-row:1;width:min(420px,60%);justify-self:end}
 .mh-home-refresh .mh-hr-board .mh-hr-stories.mh-hr-stories{grid-column:1;grid-row:2;gap:6px}
 .mh-home-refresh .mh-hr-board .mh-hr-signs.mh-home-dock-top{grid-column:2;grid-row:2}
 .mh-home-refresh .mh-hr-board .mh-hr-rewards.mh-hr-rewards{grid-column:3;grid-row:2;gap:6px;margin:0}
 .mh-home-refresh .mh-hr-board:not(:has(.mh-hr-stories>*)) .mh-hr-signs.mh-home-dock-top{grid-column:1/3}
 .mh-home-refresh .mh-hr-sign--small{width:100%}
 .mh-home-refresh .mh-hr-reward{width:64px;height:54px}.mh-home-refresh .mh-hr-reward img{width:30px;height:30px}.mh-home-refresh .mh-hr-reward[data-ready] img{width:32px;height:32px;margin-top:-4px}
 .mh-home-refresh .mh-hr-board .mh-hr-sign--small .mh-hr-sign-name b{font-size:13px}
 .mh-home-refresh .mh-hr-sign-name .mh-hr-logo{font-size:23px!important}.mh-home-refresh .mh-home-success .mh-hr-sign-name .mh-hr-logo{font-size:27px!important}
 .mh-home-refresh .mh-home-masumon-layer{left:4%;right:14%;bottom:44%}
 .mh-home-refresh [data-home-raid-jack-wrap]{left:58%!important;top:calc((100% - 50px - var(--hr-row) + 48px)/2)!important;width:190px!important;transform:translate(-50%,-50%) scale(.86)!important}
}
@container(min-aspect-ratio:1.2) and (min-height:351px) and (max-height:600px){
 /* 助手の吹き出しとレイドの敵が両方出ている時は、吹き出しの幅を詰めて、敵をその右(時計の左下)へ出す。大きさは吹き出しなしと同じ */
 .mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant{max-width:calc(100cqw - var(--mh-sa-left,0px) - var(--mh-sa-right,0px) - var(--hr-band) - 252px)}
 /* 幅を詰めたぶん長い台詞の行が増えるので、行を詰めて顔を上へ寄せる(字の大きさは同じ・全文を出す。下の入口を押し下げない) */
 .mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant [data-bubble-text]{line-height:1.2!important}
 .mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant [data-assistant-bubble]{align-items:flex-start}
 .mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant [data-bubble-text]~span.absolute,.mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant [data-assistant-bubble]>:nth-child(2)>span.absolute{bottom:auto!important;top:14px!important}
 .mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant .mh-home-assistant-hide{top:44px!important;bottom:auto!important;left:0!important}
 .mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant .mh-home-peer-mark{top:82px;left:7px;width:34px;height:34px;font-size:15px}
 .mh-home-refresh:has(.mh-hr-news>.mh-home-assistant) [data-home-raid-jack-wrap]{left:calc(100% - var(--mh-sa-right,0px) - 140px)!important;top:calc((100% - 50px - var(--hr-row) + 48px)/2)!important;transform:translate(-50%,-50%) scale(.86)!important}
}
/* 幅の狭い横(667×375・切り欠きのある 812×375 など): 1番長い台詞でも入口を押し下げないよう、「?」を小さくして字を右端まで使う */
@container(min-aspect-ratio:1.2) and (min-height:351px) and (max-height:600px) and (max-width:820px){.mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant [data-bubble-text]{margin-right:-20px;text-wrap:wrap!important}.mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant [data-bubble-help-q]{width:24px;height:24px;font-size:12px}}
/* もっと狭い横(667×375): 敵を少し縮めて右へ寄せ、その分だけ吹き出しを広げる */
@container(min-aspect-ratio:1.2) and (min-height:351px) and (max-height:600px) and (max-width:700px){.mh-home-refresh:has(>[data-home-raid-jack-wrap]) .mh-hr-news:has(>.mh-home-band)>.mh-home-assistant{max-width:calc(100cqw - var(--mh-sa-left,0px) - var(--mh-sa-right,0px) - var(--hr-band) - 218px)}.mh-home-refresh:has(.mh-hr-news>.mh-home-assistant) [data-home-raid-jack-wrap]{left:calc(100% - var(--mh-sa-right,0px) - 126px)!important;transform:translate(-50%,-50%) scale(.72)!important}}
/* 高さ351〜370の横(740×360 など): 共有HPの字がサクセスの札に隠れないよう、敵を少し縮める */
@container(min-aspect-ratio:1.2) and (min-height:351px) and (max-height:370px){.mh-home-refresh [data-home-raid-jack-wrap],.mh-home-refresh:has(.mh-hr-news>.mh-home-assistant) [data-home-raid-jack-wrap]{transform:translate(-50%,-50%) scale(.76)!important}}
@container(min-aspect-ratio:1.2) and (max-height:350px){
 .mh-home-refresh>*{--sg-large:86px;--sg-success:94px;--sg-small:44px;--hr-row:94px;--hr-band:204px}
 .mh-home-refresh .mh-hr-news>.mh-home-assistant-fold{grid-column:2;grid-row:1}
 .mh-home-refresh .mh-home-band .mh-xmas-entry-title{font-size:12px!important}.mh-home-refresh .mh-home-band .mh-xmas-entry-sub{font-size:10px!important;letter-spacing:-.03em;padding-inline:5px!important}
 .mh-home-refresh .mh-hr-board.mh-home-dock{grid-template-columns:104px minmax(0,1fr) 58px!important;gap:6px;position:absolute;left:0;right:0;bottom:0}
 .mh-home-refresh .mh-hr-reward{width:58px;height:44px;font-size:10.5px;letter-spacing:-.07em}.mh-home-refresh .mh-hr-reward img,.mh-home-refresh .mh-hr-reward[data-ready] img{width:24px;height:24px;margin:0}
 .mh-home-refresh .mh-hr-board .mh-hr-sign--small .mh-hr-sign-name b{font-size:11px}
 .mh-home-refresh .mh-hr-sign-name .mh-hr-logo{font-size:19px!important}.mh-home-refresh .mh-home-success .mh-hr-sign-name .mh-hr-logo{font-size:22px!important}
 .mh-home-refresh .mh-hr-sign--large{--sg-name:38px}.mh-home-refresh .mh-hr-signs>.mh-home-success{--sg-name:42px}
 .mh-home-refresh [data-home-raid-jack-wrap]{left:56%!important;transform:translate(-50%,-50%) scale(.62)!important}
 .mh-home-refresh:has(.mh-hr-news>.mh-home-assistant) [data-home-raid-jack-wrap]{display:none}
 /* 一番低い横でも、長い台詞が入口まで伸びないように行を詰める(字は10pxのまま・全文を出す) */
 .mh-home-refresh .mh-home-assistant [data-bubble-text]{line-height:1.2!important;margin-right:-18px;text-wrap:wrap!important}
 .mh-home-refresh .mh-home-assistant [data-assistant-bubble]{gap:9px;align-items:flex-start}
 .mh-home-refresh .mh-home-assistant [data-bubble-text]~span.absolute,.mh-home-refresh .mh-home-assistant [data-assistant-bubble]>:nth-child(2)>span.absolute{bottom:auto!important;top:14px!important}
 .mh-home-refresh .mh-home-assistant [data-assistant-bubble]>:first-child{zoom:.84}.mh-home-refresh .mh-home-assistant [data-assistant-bubble]>:nth-child(2){padding-block:3px!important}
 .mh-home-refresh .mh-home-assistant .mh-home-assistant-hide{top:42px!important;bottom:auto!important;left:0!important}
 .mh-home-refresh .mh-home-assistant .mh-home-peer-mark{top:78px;left:7px;width:30px;height:30px;font-size:13px}
 .mh-home-refresh .mh-home-assistant [data-bubble-help-q]{width:26px;height:26px;font-size:12px}
}
@container(min-aspect-ratio:1.2) and (min-height:601px){.mh-home-refresh>*{--sg-large:138px;--sg-success:154px;--sg-small:66px}.mh-home-refresh .mh-hr-board.mh-home-dock{margin-inline:14px}.mh-home-refresh .mh-hr-upper{grid-template-columns:minmax(0,440px) 1fr}.mh-home-refresh .mh-hr-ribbon{justify-self:end}.mh-home-refresh .mh-hr-header{grid-template-columns:minmax(0,1fr) auto 72px 80px}.mh-home-refresh .mh-hr-sign--small{width:140px}}
/* 縦では、空きのある中央側へ札を広げる。横一列になる時は各列の幅を守る。 */
.mh-home-refresh .mh-hr-board .mh-hr-sign--small .mh-hr-sign-name{position:relative;min-width:0;inset:auto;bottom:3px;margin-inline:3px;padding-inline:2px}
.mh-home-refresh .mh-hr-board .mh-hr-sign--small{display:grid;align-content:end}
@container(aspect-ratio < 1.2){
 .mh-home-refresh .mh-hr-board .mh-hr-sign--small{width:max-content;min-width:min(var(--hr-story-width,108px),100%);max-width:100%}
 .mh-home-refresh .mh-hr-board .mh-hr-reward{width:max-content}
}
`;

/* HOMEだけ、正確な数は同じ欄へ。短縮式・端数処理は既存の compactCount。押すとダイヤとブリーダーポイントの両方が正確な数になる */
function HomeRefreshWallet({ gold, breederPoints }) {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(() => setOpen(false), 2500);
    return () => clearTimeout(timer);
  }, [open]);
  const read = (value) => {
    const short = compactCount(value), number = Math.floor(Number(value));
    const exact = (Number.isFinite(number) ? number : 0).toLocaleString();
    return { short, exact, more: exact !== short };
  };
  const g = read(gold), b = read(breederPoints);
  const canShow = g.more || b.more, expanded = open && canShow;
  const row = (x, isBP) => { const visible = expanded ? x.exact : x.short; return <span className={`mh-hr-money-row${isBP ? ' mh-hr-money-row--bp' : ''}`}>{isBP ? <Coins size={12}/> : <Gem size={15}/>}<b data-hr-value data-compact-count-exact={expanded ? '' : undefined} style={{ '--hr-number-len': visible.length }}>{visible}</b></span>; };
  const children = <>{row(g, false)}{row(b, true)}</>;
  const label = `ダイヤ ${expanded ? g.exact : g.short}・ブリーダーポイント ${expanded ? b.exact : b.short}`;
  if (!canShow) return <div className="mh-hr-money" aria-label={label}>{children}</div>;
  return <button type="button" className="mh-hr-money" data-compact-count={g.exact} aria-expanded={expanded}
    aria-label={`${label}。${expanded ? '短縮表示へ戻す' : '正確な値を見る'}`} onClick={() => setOpen(o => !o)}
    onKeyDown={e => { if (e.key === 'Escape' && expanded) { e.stopPropagation(); setOpen(false); } }}>{children}</button>;
}

// お知らせの絵(掲示板の紙)。前の「まわる矢印」は、読み直しのボタンに見えた
const HomeNewsMark = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 10v4h3l8 5V5L6 10zM18 9a4 4 0 0 1 0 6"/></svg>;
// 入口の絵。人物・モンスターは、画面に出る大きさの約3倍の写し(images/home-refresh/home/)を使う。作り直し: tools/image/home-refresh-small-art.js
const HOME_REFRESH_SIGNS = Object.freeze({
  rhythm: { scene: 'images/home-refresh/home/beat-scene.webp', cast: ['images/home-refresh/home/kyuko.webp', 'images/home-refresh/home/illumine.webp'], head: 'モンヒロ', logo: 'ビート' },
  battle: { scene: 'images/home-refresh/home/battle-scene.webp', cast: ['images/home-refresh/home/kiki.webp', 'images/home-refresh/home/foe.webp'], head: 'モンヒロ', logo: 'バトル' },
  success: { scene: 'images/home-refresh/home/success-scene.webp', cast: ['images/home-refresh/home/mua.webp', 'images/home-refresh/home/iblis.webp'], head: 'モンヒロ', logo: 'サクセス' },
  case: { scene: 'images/home-refresh/home/case-scene.webp', cast: ['images/home-refresh/home/sorashido-case.webp'], head: 'モンヒロ', logo: '事件簿' },
  card: { scene: 'images/home-refresh/home/card-scene.webp', cast: ['images/home-refresh/home/card-back.webp', 'images/home-refresh/home/sorashido.webp'], head: 'MF', logo: 'バトルカード' },
});
// 文字を大きくしたとき、札を広げても入らない行だけを枠に収める。
// 大きさを測るのは変形前の文字と枠。画像・押せる範囲・隣の列は動かさない。
const watchHomeRefreshText = (root) => {
  if (!root) return;
  const labels = root.querySelectorAll('.mh-hr-type,.mh-hr-signs .mh-home-event-badge,.mh-hr-reward>span,.mh-hr-level,.mh-hr-money-row');
  const name = root.querySelector('.mh-hr-header .mh-home-player-copy>strong');
  // 端末の設定で字が大きく出ているか。10px の字を置いて高さで見る
  const bigText = () => {
    const probe = document.createElement('span');
    probe.textContent = 'あ'; probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:absolute;visibility:hidden;font-size:10px;line-height:1;display:block';
    root.appendChild(probe); const h = probe.offsetHeight; probe.remove();
    return h > 11;
  };
  const fit = () => {
    root.toggleAttribute('data-hr-bigtext', bigText());
    if (name) {
      name.removeAttribute('data-fit');
      for (let step = 1; step <= 2 && name.scrollWidth > name.clientWidth; step++) name.setAttribute('data-fit', String(step));
    }
    for (const text of labels) {
      const box = text.parentElement;
      if (!box || !box.clientWidth || !text.offsetWidth) continue;
      let width = box.clientWidth, height = Infinity;
      if (text.classList.contains('mh-hr-type')) {
        width -= 4;
        height = box.clientHeight - (text.querySelector('.mh-hr-logo') ? 4 : 0);
      } else if (text.classList.contains('mh-hr-money-row')) {
        const css = getComputedStyle(box);
        width -= parseFloat(css.paddingLeft) + parseFloat(css.paddingRight);
      } else if (text.classList.contains('mh-home-event-badge')) width -= 8;
      else if (box.classList.contains('mh-hr-reward')) width -= 5;
      if (width <= 0 || height <= 0) continue;
      const ratio = Math.min(1, width / text.offsetWidth, height / text.offsetHeight);
      text.style.scale = ratio < 1 ? String(ratio) : '';
    }
  };
  fit();
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }
  const watcher = new ResizeObserver(fit);
  for (const text of labels) { watcher.observe(text); watcher.observe(text.parentElement); }
  if (name) watcher.observe(name);
  return () => watcher.disconnect();
};
// ---- 入口を押した時の動き(2027-01-01 r1226-826・828)。札の中のキャラが動いてから画面が替わる。見本と測った数: docs/progress/home-entry-move-0101/ ----
//   ・動くのは押した時だけ(常に回る処理は足さない)。transform と opacity だけなので、次の画面を組み立てていても止まらない
//   ・次の画面は動きの途中で開き始める。組み立てにかかる時間(cost)の分だけ先に始めて、待ちをのばさない
//   ・動いている間は、どの入口も2回目を受けない。「動きを減らす」の人・動かせない端末は、今までどおりすぐ開く
const HOME_SIGN_MOVE_MS = 280, HOME_SIGN_WAVE = 'images/home-refresh/home/mua-wave.webp';
let homeSignWave = false, homeSignBusy = false, homeSignHomeMs = 0;
const homeSignCost = {}; // 前に開いた時、組み立てにかかったミリ秒(入口ごと。覚えるのはこの起動の間だけ)
// 初めて開く時の目安 = HOME の組み立て時間 × 測った比の約8割(長く見積もって動きが途中で切れないように、控えめに・上限あり)
const HOME_SIGN_COST_RATE = Object.freeze({ rhythm: 3.5, battle: 1.8, success: 1.2, case: 1, card: 1.3 });
const homeSignCostOf = (kind) => homeSignCost[kind] || Math.min(180, homeSignHomeMs * HOME_SIGN_COST_RATE[kind]);
// 絵を読みほぐしておく(動き出しの1コマ目で、キャラが欠けないように)。homeSignWave … 手を振る絵が、もう使えるか
const warmHomeSigns = (root) => {
  if (root) root.querySelectorAll('.mh-hr-sign-pair img').forEach((img) => { if (img.decode) img.decode().catch(() => {}); });
  if (homeSignWave || typeof Image === 'undefined') return;
  readyHomeDive();
  const wave = new Image(); wave.src = HOME_SIGN_WAVE; if (wave.decode) wave.decode().then(() => { homeSignWave = wave; }, () => {});
};
// 指が触れた時(押し終わる前)に、動かす絵だけ描く層を用意する。押さずに離れた時は、少し後に戻す(指の時は「離れた」が「押した」より先に届くので、そこでは戻さない)
const readyHomeSign = (sign) => {
  if (!sign || prefersReducedMotion()) return;
  readyHomeDive(sign);
  const art = [...sign.querySelectorAll('.mh-hr-sign-pair img')]; art.forEach((img) => { img.style.willChange = 'transform'; });
  setTimeout(() => { if (!homeSignBusy) art.forEach((img) => { img.style.willChange = ''; }); }, 1500);
};
const homeSignPose = (x = 0, y = 0, r = 0, sx = 1, sy = 1) => `translate(${x}%,${y}%) rotate(${r}deg) scale(${sx},${sy})`;
const HOME_SIGN_MOVES = (() => {
  const T = homeSignPose, FOOT = '50% 100%';
  return {
    // ビート: 2人が逆向きに体を揺らし、舞台の光が2本、横へ走る
    rhythm({ land, cast: [a, b], go, add }) {
      go(a, [[0, T()], [.24, T(-5, 0, -12, 1.03, .96)], [.62, T(7, -10, 12, 1, 1.05)], [1, T(0, 0, -5)]], FOOT);
      go(b, [[0, T()], [.24, T(5, -9, 11, 1, 1.05)], [.62, T(-6, 0, -12, 1.06, .94)], [1, T(2, -6, 5, 1.04, 1.04)]], FOOT);
      ['#ff7be9', '#6ff0ff'].forEach((c, i) => go(add(land, `left:${i ? 52 : 6}%;top:-12%;width:42%;height:130%;clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);background:linear-gradient(${c}d0,${c}00 92%)`), [[0, `rotate(${i ? -30 : 30}deg)`, 0], [.25, `rotate(${i ? -14 : 14}deg)`, 1], [.75, `rotate(${i ? 20 : -20}deg)`, 1], [1, `rotate(${i ? 30 : -30}deg)`, .5]], '50% 0'));
    },
    // バトル: 引いて構える → 踏みこんで1発 → 相手がのけぞる
    battle({ pair, cast: [a, b], go, add }) {
      go(a, [[0, T()], [.3, T(-13, 0, -7, .97, .97)], [.5, T(24, -2, 7, 1.08, 1.04)], [1, T(18, 0, 4, 1.04, 1.02)]], FOOT);
      go(b, [[0, T()], [.46, T()], [.62, T(8, -2, 11, .98, 1)], [1, T(5, 0, 6)]], FOOT);
      const hit = add(pair, 'z-index:3;left:42%;top:20%;height:60%;aspect-ratio:1');
      hit.innerHTML = '<svg viewBox="0 0 100 100" width="100%" height="100%"><path fill="#ff7a1a" d="M50 0 59 31 88 12 69 41 100 50 69 59 88 88 59 69 50 100 41 69 12 88 31 59 0 50 31 41 12 12 41 31Z"/><path fill="#fff6c8" d="M50 20 56 41 74 28 61 46 80 50 61 54 74 72 56 59 50 80 44 59 26 72 39 54 20 50 39 46 26 28 44 41Z"/></svg>';
      go(hit, [[0, 'scale(.2) rotate(-20deg)', 0], [.45, 'scale(.2) rotate(-20deg)', 0], [.5, 'scale(1.05)', 1], [.78, 'scale(1.25) rotate(8deg)', 1], [1, 'scale(1.4) rotate(12deg)', 0]], '50% 50%');
    },
    // サクセス: みゅあが手を振り(絵がまだ読めていない時は、今の絵のまま跳ねる)、モンスターは沈んでから跳ねる
    success({ pair, cast: [a, b], go }) {
      const wave = homeSignWave ? a.cloneNode() : null, hop = [[.42, T(0, -6, 6, 1.05, 1.05)], [.72, T(0, -2, -5, 1.05, 1.04)], [1, T(0, 0, 4, 1.04, 1.04)]];
      if (wave) {
        wave.src = HOME_SIGN_WAVE; wave.dataset.homeSignFx = ''; wave.style.cssText = `position:absolute;left:${a.offsetLeft}px;top:${a.offsetTop}px;width:${a.offsetWidth}px;height:${a.offsetHeight}px;object-fit:contain;object-position:50% 100%;opacity:.01`;
        pair.appendChild(wave); // 絵の幅は並び順で決まるので、必ず最後に足す
        // 手を振る絵が出てから1コマおいて、元の絵を消す(どちらも居ないコマを作らない)
        go(a, [[0, T(), 1], [.12, T(0, 2, 0, 1.03, .96), 1], [.19, T(0, 0, -5, 1.03, 1), 1], [.191, T(0, 0, -5, 1.03, 1), 0], [1, T(), 0]], FOOT);
        go(wave, [[0, T(0, 2, 0, 1.03, .96), .01], [.12, T(0, 2, 0, 1.03, .96), .01], [.121, T(0, 0, -5, 1.03, 1), 1], ...hop.map((k) => [...k, 1])], FOOT);
      } else go(a, [[0, T()], [.12, T(0, 2, 0, 1.03, .96)], ...hop], FOOT);
      go(b, [[0, T()], [.2, T(0, 0, 0, 1.14, .82)], [.56, T(0, -30, -6, .95, 1.1)], [.88, T(0, 0, 0, 1.12, .86)], [1, T()]], FOOT);
    },
    // 事件簿: 机の明かりが灯り、ひらめいて身を乗り出す
    case({ land, cast: [a], go, add }) {
      go(a, [[0, T()], [.3, T(-3, 3, -3, .99, .97)], [.65, T(4, -7, 4, 1.07, 1.07)], [1, T(3, -4, 2, 1.05, 1.05)]], FOOT);
      go(add(land, 'inset:-20%;background:radial-gradient(circle at 70% 35%,#fff3b0 0,#ffc24aa0 18%,#ffb02000 58%)'), [[0, 'scale(.8)', 0], [.3, 'scale(.9)', .25], [.5, 'scale(1)', 1], [1, 'scale(1.06)', .8]], '70% 35%');
    },
    // カード: カードがくるっと1回まわって前へ出る・ソラシドが体を引く
    card({ cast: [a, b], go, k }) {
      const P = `perspective(${300 * k}px)`;
      go(a, [[0, `${P} rotateY(0deg) scale(1)`], [.5, `${P} translateY(-9%) rotateY(180deg) scale(1.1)`], [1, `${P} translateY(-3%) rotateY(360deg) scale(1.12)`]], '50% 60%');
      go(b, [[0, T()], [.35, T(6, 0, 5)], [1, T(2, -3, -3, 1.03, 1.03)]], FOOT);
    },
  };
})();
// 札を動かす。返り値 … 元に戻す関数(動かせない時は null)
const playHomeSign = (sign, kind, k = 1) => {
  const land = sign && sign.querySelector('.mh-hr-sign-land'), pair = sign && sign.querySelector('.mh-hr-sign-pair'), moves = [];
  if (!land || !pair || typeof pair.animate !== 'function') return null;
  const undo = () => { moves.forEach((m) => m.cancel()); pair.querySelectorAll('img').forEach((img) => { img.style.transformOrigin = ''; img.style.willChange = ''; }); sign.querySelectorAll('[data-home-sign-fx]').forEach((e) => e.remove()); };
  // 軸(transform-origin)はコマに入れない。入れると描画係に任せられず、次の画面を組み立てている間、動きが止まる
  const go = (el, keys, origin) => { el.style.transformOrigin = origin; moves.push(el.animate(keys.map(([offset, transform, opacity]) => ({ offset, transform, easing: 'ease-in-out', ...(opacity === undefined ? {} : { opacity }) })), { duration: HOME_SIGN_MOVE_MS, fill: 'forwards' })); };
  const add = (box, css) => { const e = document.createElement('span'); e.dataset.homeSignFx = ''; e.style.cssText = `position:absolute;pointer-events:none;opacity:0;${css}`; box.appendChild(e); return e; };
  try { HOME_SIGN_MOVES[kind]({ land, pair, cast: [...pair.querySelectorAll('img')], go, add, k }); return undo; } catch (error) { undo(); return null; }
};
// 入口を押した時に呼ぶ。open … 画面を開く処理。キャラの動きの後半から、絵の中へ入り込む(homeSignDive・69-home-sign-dive.jsx)
const openHomeSign = (sign, kind, open) => {
  if (typeof open !== 'function' || homeSignBusy) return;
  const undo = prefersReducedMotion() ? null : playHomeSign(sign, kind);
  if (!undo) { open(); return; }
  homeSignBusy = true; if (homeDiveWait.kind !== kind) readyHomeDive(sign); // キーボードで押した時は、ここで読み始める
  // 入り込む動きの用意は、キャラが動き出してから(一緒に用意すると、動き出しが遅れる)。作れない時は dive = null(入り込まずに、今までの長さで開く)
  const lead = sign.getAnimations({ subtree: true }).find((m) => m.effect.target.closest('.mh-hr-sign-pair'));
  let dive, opened = false;
  const ready = () => { if (dive === undefined) dive = opened || !lead || document.timeline.currentTime - lead.startTime > HOME_DIVE_START_MS + 60 ? null : homeSignDive(sign, kind, lead.startTime); };
  if (lead) Promise.all([lead.ready, homeDiveWait.kind === kind ? homeDiveWait.done : null]).then(() => setTimeout(ready, 0), () => {});
  const diving = homeDiveWait.kind === kind, guess = homeSignCostOf(kind) * (!diving ? 1 : homeSignCost[kind] ? .85 : .75); // 入り込む時は控えめに見積もる(早く開きすぎると、寄っている途中が飛ぶ)
  const wait = Math.max(34, (diving ? HOME_DIVE_COVER_MS : HOME_SIGN_MOVE_MS) - guess); // 動き出すまでの2コマは必ず空ける
  const isGone = () => !sign.isConnected || !!document.querySelector('.msx');
  // 待っている間に、下のメニューなどで HOME を離れたら、入口は開かない(あとから押した方に居る)。重ねた写しもすぐ片づける
  const quit = () => { if (opened) return; opened = true; clearTimeout(timer); if (watch) watch.disconnect(); if (dive) dive.drop(); undo(); homeSignBusy = false; };
  // 開いた後に画面が替わったら、描かれる前に、絵で画面を覆い終えた形へそろえる(覆い切る前の絵のまわりに、次の画面が見えないように)
  const watch = typeof MutationObserver === 'function' ? new MutationObserver(() => { if (!isGone()) return; if (!opened) { quit(); return; } watch.disconnect(); if (dive) dive.land(); }) : null;
  const timer = setTimeout(() => {
    if (isGone()) { quit(); return; }
    ready(); opened = true;
    const from = performance.now();
    try { open(); } finally {
      // 画面が替わった(札が消えた・隠れた)所までを、次に開く時の目安にする。替わらなければ札を元へ戻す
      const end = (left) => requestAnimationFrame(() => {
        const gone = isGone();
        if (!gone && left > 0 && performance.now() - from < 2000) { end(left - 1); return; }
        if (gone) homeSignCost[kind] = Math.min(HOME_SIGN_MOVE_MS, performance.now() - from);
        if (watch) watch.disconnect();
        if (dive) { dive.land(); dive.leave(); }
        undo(); homeSignBusy = false;
      });
      end(dive ? 45 : 120);
    }
  }, wait);
  if (watch) watch.observe(document.body, { childList: true, subtree: true });
};
const HomeRefreshSignFace = ({ kind }) => {
  const art = HOME_REFRESH_SIGNS[kind], small = kind === 'case' || kind === 'card';
  return <>
    <span className="mh-hr-sign-land" aria-hidden="true"><img src={art.scene} alt="" draggable={false}/></span>
    <span className={`mh-hr-sign-pair mh-hr-sign-pair--${kind}`} aria-hidden="true">{art.cast.map(src => <img key={src} src={src} alt="" decoding="sync" draggable={false}/>)}</span>
    <span className="mh-hr-sign-name" aria-hidden="true"><span className="mh-hr-type"><small>{art.head}</small>{small ? <b>{art.logo}</b> : <b className="mh-hr-logo">{[...art.logo].map((c, i) => <i key={i}>{c}</i>)}</b>}</span></span>
    <span data-home-face-spot aria-hidden="true"/>
  </>;
};
const HomeRefreshSign = ({ kind, name, spot = '', children, onClick, ...button }) => (
  <button type="button" className={`mh-hr-sign mh-hr-sign--${kind === 'case' || kind === 'card' ? 'small' : 'large'} mh-hr-sign--${kind}${spot}`} aria-label={name} {...button} onClick={(event) => openHomeSign(event.currentTarget, kind, onClick)}
    onPointerDown={(event) => readyHomeSign(event.currentTarget)}>
    <HomeRefreshSignFace kind={kind}/>{children}
  </button>
);

function HomeScreenRefresh({
  assistantBondUp, friendRequestCount = 0, breederIcon, breederLevel, breederName, breederPoints, gifts, gold,
  hasUnreadChangelog, changelogUnreadCount, homeBackgroundReady, homeArt, homePastureMasumons, masuMons, missions,
  onOpenBattle, onOpenManagement, onOpenMarket, onOpenProfile, onOpenRhythm, onOpenSettings,
  onOpenTemple, openChangelog, openGiftBox, openMissions, profileFrameId, resolveIconUrl, spotClass,
  raidJackVisible = false, raidJackEventId, onOpenRaidJack,
  // クリスマスのイベントページを開く(台帳 r1126-006)。開始時刻までは null(札は今までどおり更新履歴を開く)
  onOpenXmasEvent = null, onOpenNewyear = null,
  // クリスマスのレイドのボス(ジャックと同じ置き方・押すとイベントページの「レイド」タブ)。出すかどうかは 60-app.jsx が決める
  raidXmasVisible = false, raidXmasEventId = '', onOpenRaidXmas = null,
  // クリスマスのイベントページの入口(台帳 r1126-014)。{ onOpen, preOpen }。null なら出さない(11/28 10:00〜12/31 4:00 に 60-app.jsx が渡す)
  xmasEntry = null,
  // 助手とおしゃべり(2026-10-14)。公開の印 assistantChat が立つまでは null(ボタンを出さない)
  onOpenAssistantChat = null,
  // MFバトルカードの入口(案A・左の列のいちばん下)。公開の印 cardBattle が立ち、公開のお話を見た人だけ(60-app.jsx が決める)
  cardBattleVisible = false, onOpenCardBattle = null, cardBattleTeaser = false, onOpenCardTeaser = null,
  cardTourVisible = false, onOpenCardTour = null,
  // はじめての人の「つぎにやること」(2026-11-11 案4)。{ n:1〜3, title, sub, onTap }。null なら出さない
  nextStep = null,
  // モンヒロサクセス β の札(2026-11-13 社長「HOMEにβの札」)。中身は 56-monhero-success-store.jsx の MonheroSuccessHomeEntry(公開の印が偽なら何も出さない)
  successEntry = null, onHomeRefreshNavigate = null, onOpenCasebook = null,
}) {
  // 背景の絵は「HOMEの枠の縦横比」で選ぶ。画面の向きでは決めない。
  // パソコンは画面が横長でも、HOMEは幅600の縦長の列に収まるので、横長の絵を出すと村の真ん中だけが大きく写り、
  // 施設ボタンが建物と合わなくなる。枠の大きさは自前で回しているとき(横持ちの描き方)も回す前の値なので、そのまま使える
  // 形の境目(2026-11-17・正方形の絵を追加して3方向に): 比が 3/4 未満は縦長、3/4〜1.2 はほぼ正方形、1.2 を超えたら横長。
  // 下の境目 3/4 は、タイトル絵の「ほぼ正方形」の帯(3:4〜。70-bootstrap.jsx)の下端と、ホームの3枚の比
  // (縦 941/1672・正方形 1600/1600・横 2048/1152)の相乗平均 0.75 に一致する。タブレット縦(768x1024=0.75)は正方形になる。
  // 上の境目は、横長の判定として使ってきた 1.2 をそのまま使う(タブレット横 1024x768=1.33 は横長になる)
  // 助手ライフの「いま行くと得なこと」から施設へ行く口(HOME の札と同じ動き。助手ライフ側が呼ぶ)
  React.useEffect(()=>{ if(typeof ASSISTANT_LIFE_LINKS!=='undefined'&&ASSISTANT_LIFE_LINKS) ASSISTANT_LIFE_LINKS.goPlace={ranch:onOpenManagement,temple:onOpenTemple,market:onOpenMarket,battle:onOpenBattle}; });
  const homeSceneRef=React.useRef(null);
  const [homeSceneShape,setHomeSceneShape]=React.useState('portrait');
  React.useEffect(()=>{
    const el=homeSceneRef.current;
    if(!el)return undefined;
    const measure=()=>{const w=el.clientWidth,h=el.clientHeight;if(w>0&&h>0){const r=w/h;setHomeSceneShape(r>1.2?'wide':r>=0.75?'square':'portrait');}};
    measure();
    if(typeof ResizeObserver==='undefined'){window.addEventListener('resize',measure);return()=>window.removeEventListener('resize',measure);}
    const ro=new ResizeObserver(measure);ro.observe(el);return()=>ro.disconnect();
  },[]);
  // 【2026-11-17 ホーム一新で撤去】吹き出しが伸びたら施設の札を押し下げる測定機構(--mh-home-* の CSS変数6つ)。
  //   施設は下のドックに集約され、吹き出しは上の帯・細バナーの下に流れで置くようになったので、押し下げ合いは起きない。
  //   ジャックの吹き出しの測り直しは HomeRaidJack 自身の ResizeObserver(吹き出しを見る)+1.5秒間隔が受け持つ
  const homeBackgroundSrc=homeArtSrc(homeArt,homeSceneShape);
  const homeBackgroundWide=homeArtIsWide(homeArt,homeSceneShape);
  const homeBackgroundSquare=homeArtIsSquare(homeArt,homeSceneShape);
  // ★バッジのCSSは <head> へ1回だけ入れる。HOMEのDOMへ <style> を混ぜると、
  //   配置の検査(home-layout-check.js)が施設の位置を測るときに数がずれる。
  //   head なら画面の中身に影響しない。
  React.useEffect(()=>{
    if(typeof document==='undefined')return;
    if(document.getElementById('mh-home-event-badge-css'))return;
    const tag=document.createElement('style');
    tag.id='mh-home-event-badge-css';
    tag.textContent=HOME_EVENT_BADGE_CSS;
    document.head.appendChild(tag);
  },[]);
  // 作り直した HOME の見た目(HOME_V2_CSS)も同じく <head> へ1回だけ
  React.useEffect(()=>{
    if(typeof document==='undefined'||document.getElementById('mh-home-v2-css'))return;
    const tag=document.createElement('style');
    tag.id='mh-home-v2-css';
    tag.textContent=HOME_V2_CSS;
    document.head.appendChild(tag);
  },[]);
  // 開催中のキャンペーンのうち、HOMEの札・バナー(banner)を持つもの(ハロウィン・ナイト)。描くたびに数え直す
  const homeEventCampaign=(()=>{
    if(typeof RELEASE_FLAGS==='undefined'||!RELEASE_FLAGS||RELEASE_FLAGS.rhythmEventPoints!==true||typeof rhythmEventPointCampaignAt!=='function')return null;
    const campaign=rhythmEventPointCampaignAt(Date.now());
    return campaign&&campaign.banner?campaign:null;
  })();
  // 公式杯の札(2026-10-31 社長・案A。中身は 99-card-tournament の cardTourHomeBanner)。
  //   一覧は HOME を開いたときと10分ごとに読む。残り時間は1分ごとに数え直す。読めない・大会が無いときは出さない
  const [cardTourList,setCardTourList]=React.useState(null);
  const [cardTourNow,setCardTourNow]=React.useState(()=>Date.now());
  React.useEffect(()=>{
    if(!cardTourVisible||typeof cardTourFetchList!=='function')return undefined;
    let alive=true;
    const load=()=>{cardTourFetchList().then(l=>{if(alive)setCardTourList(Array.isArray(l)?l:null);}).catch(()=>{});};
    load();
    let ticks=0;
    const id=setInterval(()=>{ticks+=1;setCardTourNow(Date.now());if(ticks%10===0)load();},60000);
    return ()=>{alive=false;clearInterval(id);};
  },[cardTourVisible]);
  const homeCardTour=cardTourVisible&&typeof cardTourHomeBanner==='function'?cardTourHomeBanner(cardTourList,cardTourNow):null;
  // モンヒロビートのイベントを開催しているか。描くたびに数え直す(上の★のとおり)
  const homeRhythmEventOpen=(()=>{
    const released=(typeof RELEASE_FLAGS!=='undefined'&&RELEASE_FLAGS&&RELEASE_FLAGS.rhythmWeeklyRanking===true);
    if(!released||typeof rhythmLimitedEventAt!=='function')return false;
    return !!rhythmLimitedEventAt(Date.now());
  })();
  // 期間ものの細バナー(2026-11-17 ホーム一新): イベントと公式杯を上の帯の下の1本に集約する。
  // 両方あるときはカルーセル(5秒ごとに切替・手で切り替える操作は付けない。バナー自体が行き先ボタンのため)
  // 【2026-11-27 HOME の作り直し(台帳 r1126-073・案A＋Bの入口)】上はイベントの帯1枚だけ。2つ目からは帯を横に送る(指で送る・点を押す・
  //   帯の下の「次:」を押す)。手で触らなければ7秒ごとに次へ進み、触ったら20秒は止める。
  //   並び: クリスマスの入口(r1126-014 の大きな帯)→ ほかの開催中のイベント → 公式杯。クリスマスの入口があるときは、同じ中身の「クリスマスイベント」の帯は出さない
  //   ただしクリスマスがまだ予告(序章だけ)のあいだは、いま遊べるイベントを1枚目にする(API の点検 7・予告より開催中を先に)
  // 【2026-11-28 台帳 r1126-088・社長「ホームのイベント表示の画像まえのほうがよくない？」→「前の形に戻す」】
  //   帯1枚を左右に送る形(点・「次:〜」の札)はやめ、前の HOME(HomeScreenV1)と同じ並びにした:
  //   上にクリスマスの絵の札(前と同じ大きさ・切り方)、その下にほかのイベントの細い帯(公式杯とは5秒ごとに切り替わる。手で送る操作は付けない)。
  //   クリスマスの入口があるときは、同じ中身の「クリスマスイベント」の細い帯は出さない(前と同じ)。行き先は新しい HOME のまま(細い帯はモンヒロビートへ)
  const homeBandXmas=!!xmasEntry;
  const homeBandEvent=homeEventCampaign&&!(xmasEntry&&homeEventCampaign.id==='xmas_2026')?homeEventCampaign:null;
  const homeBandTour=homeCardTour&&typeof onOpenCardTour==='function'?homeCardTour:null;
  // 追記2(社長「咲かせてはなうたのーとのバナー作ってある画像出せない？」): ほかのイベントも、絵があれば絵の札で出す。
  //   絵はいま開いているモンヒロビートのイベント(rhythmLimitedEventAt の banner・告知の絵)。題が同じときだけ使い、無ければ今までどおり字の帯
  const homeBandEventArt=(()=>{
    if(!homeBandEvent||typeof rhythmLimitedEventAt!=='function')return '';
    try{const ev=rhythmLimitedEventAt(Date.now());return ev&&typeof ev.banner==='string'&&typeof ev.name==='string'&&ev.name.startsWith(homeBandEvent.banner.title)?ev.banner:'';}catch(_){return '';}
  })();
  // 追記3(社長「別のイベントの表示を同じバナー位置でフリックとかで動かせるようにして」): 縦に2枚並べる形はやめ、札1枚分の場所を左右に送る。
  //   指で左右に払う(40px 以上)・札の右下の小さな点を押すと替わる。触らなければ7秒ごとに次へ、触ったら20秒は止める。押すとそのイベントのページ(今までどおり)。
  //   並び: クリスマス → ほかの開催中のイベント → 公式杯。クリスマスがまだ予告のあいだは、開催中のイベントを先にする(API の点検 7)
  const homeBandSlides=[];
  if(homeBandEvent&&homeBandXmas&&xmasEntry.preOpen)homeBandSlides.push('event');
  if(homeBandXmas)homeBandSlides.push('xmas');
  if(homeBandEvent&&!homeBandSlides.includes('event'))homeBandSlides.push('event');
  if(typeof onOpenNewyear==='function')homeBandSlides.unshift('newyear'); // お正月のおみくじ・バフ(82-newyear-omikuji.jsx)
  if(homeBandTour)homeBandSlides.push('tour');
  const homeBandCount=homeBandSlides.length;
  const [homeBandIdx,setHomeBandIdx]=React.useState(0);
  const homeBandTouchRef=React.useRef({x:null,at:0,swiped:false});
  React.useEffect(()=>{
    if(homeBandCount<2)return undefined;
    const id=setInterval(()=>{if(Date.now()-homeBandTouchRef.current.at>=20000)setHomeBandIdx(i=>i+1);},7000);
    return ()=>clearInterval(id);
  },[homeBandCount]);
  const homeBandShow=homeBandCount?((homeBandIdx%homeBandCount)+homeBandCount)%homeBandCount:0;
  const homeBandGo=(step)=>{homeBandTouchRef.current.at=Date.now();setHomeBandIdx(i=>i+step);};
  const homeMissionCount=missionClaimableCount(normalizeMissions(missions));
  const homeGiftCount=giftClaimableCount(gifts);
  const homeChangelogCount=Number(changelogUnreadCount)||0;
  const caseOpen=typeof onOpenCasebook==='function'?onOpenCasebook:(xmasEntry&&!xmasEntry.preOpen&&typeof onOpenXmasEvent==='function'?onOpenXmasEvent:null);
  const lifeEnabled=typeof assistantLifeEnabled==='function'&&assistantLifeEnabled();
  const refreshNav=typeof HomeRefreshNav==='function'&&typeof onHomeRefreshNavigate==='function';
  const handleHomeRefreshNav=(id)=>{if(id==='life'&&!lifeEnabled)return;if(typeof onHomeRefreshNavigate==='function')return onHomeRefreshNavigate(id);};
  // HOMEの助手コメントを出すか(2026-11-17 あっくん「助手のコメントのオンオフ」)。設定は 21-assistant.jsx の
  // HOME_ASSISTANT_COMMENT_STORE(既定は入)。「切」のときは吹き出しの枠ごと描かず、そのぶん広場が広くなる
  const homeComment=useHomeAssistantComment();
  // 入口の動き(openHomeSign): この HOME の組み立てにかかった時間を端末の速さの目安にし、手を振る絵を先に読む
  const homeBuiltFrom = React.useRef(0); if (!homeBuiltFrom.current) homeBuiltFrom.current = performance.now();
  React.useLayoutEffect(() => { homeSignHomeMs = performance.now() - homeBuiltFrom.current; }, []);
  React.useEffect(() => { const id = setTimeout(() => warmHomeSigns(homeSceneRef.current), 800); return () => clearTimeout(id); }, []);
  React.useLayoutEffect(() => watchHomeRefreshText(homeSceneRef.current),
    [!!caseOpen, !!successEntry, !!cardBattleVisible, !!cardBattleTeaser, !!homeRhythmEventOpen, gold, breederPoints, breederName]);
  return (

      <main ref={homeSceneRef} className="mh-home-scene mh-home-v2 mh-home-refresh" aria-label="村の広場">
        {/* 背景は設定の「ホーム画面アレンジ」で選んだ絵。HOMEの枠の形に合った絵を画面いっぱいに出す(横長は is-wide、正方形は is-square) */}
        <picture className={`mh-home-background ${homeBackgroundReady?'is-ready':''} ${homeBackgroundWide?'is-wide':''} ${homeBackgroundSquare?'is-square':''} ${homeSceneShape==='portrait'?'is-tall':''}`} aria-hidden="true"><img className="mh-home-backdrop" src={homeBackgroundSrc} alt=""/><img className="mh-home-main" src={homeBackgroundSrc} alt=""/></picture>
        <div className="mh-home-masumon-layer" aria-hidden="true">{homePastureMasumons.map((masu,index)=><HomeWalkingMasumon key={masu.id} masu={masu} base={ALL_PLAYER_MONSTERS[masu.baseId]} masuColors={getMasuColors(masu)} index={index} count={homePastureMasumons.length}/>)}</div>
        {/* 設定を光らせるときは、上の帯ごと暗幕より前に出す(帯が z-index を持っていて中だけ前に出せないため) */}
        {raidXmasVisible&&typeof onOpenRaidXmas==='function'?<HomeRaidJack key="raid-xmas" ev={RAID_EVENT_XMAS} eventId={raidXmasEventId} onOpen={onOpenRaidXmas}/>
          :raidJackVisible&&<HomeRaidJack eventId={raidJackEventId} onOpen={onOpenRaidJack}/>}
        <div className="mh-hr-page">
          <header className="mh-hr-header">
            <button type="button" className="mh-home-player relative" onClick={onOpenProfile} aria-label="プロフィールを開く">
              <HomeProfileIcon src={resolveIconUrl(breederIcon)} id={breederIcon} frameId={profileFrameId}/>
              <div className="mh-home-player-copy"><strong data-long={[...String(breederName||'')].length>7?'':undefined}>{breederName}</strong>
                <span className="mh-hr-level" data-long={String(breederLevel.level).length>=5?'':undefined}><span>Lv</span><strong>{breederLevel.level}</strong></span></div>
              {Number(friendRequestCount)>0&&<span data-home-friend-badge aria-label={`フレンドからの知らせが${Number(friendRequestCount)}件あります`} className="absolute left-7 top-0 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-500 px-1 text-[11px] font-black text-white">{Math.min(99,Number(friendRequestCount))}</span>}
            </button>
            <HomeRefreshWallet gold={gold} breederPoints={breederPoints}/>
            <button type="button" onClick={onOpenSettings} className={`mh-hr-tool mh-home-settings${spotClass('settings')}`} aria-label="設定"><Settings size={22}/>設定</button>
            <button type="button" onClick={openChangelog} className="mh-hr-tool mh-home-update" aria-label="お知らせ"><HomeNewsMark/>お知らせ
              {hasUnreadChangelog&&(homeChangelogCount>0?<em data-changelog-entry-count={homeChangelogCount} data-over={changelogBadgeText(homeChangelogCount).length>2?"":undefined} aria-label={`未読${homeChangelogCount}件`}>{changelogBadgeText(homeChangelogCount)}</em>:<em aria-label="未読あり">!</em>)}
            </button>
          </header>
        <div className="mh-hr-upper">
        <div className="mh-hr-ribbon">
          {typeof TimeOfDayClock==='function'&&<span data-home-top-clock data-quick-avoid><TimeOfDayClock home/></span>}
          {/* 裏クイックは App の既存の浮き札をこの空きへ寄せる。停止中はここには何も描画しない。 */}
          <span data-quick-anywhere-slot aria-hidden="true"/>
        </div>
        <section className="mh-hr-news" aria-label="助手と開催中のお知らせ">
        {/* イベントの札(r1126-088・追記3): 札1枚分の場所を左右に送る。並びと送り方は上の homeBandSlides */}
        {homeBandCount>0&&<div className="mh-home-band" data-home-band={homeBandSlides[homeBandShow]}>
          <div className="mh-home-band-view"
            onPointerDown={e=>{homeBandTouchRef.current={...homeBandTouchRef.current,x:e.clientX,swiped:false};}}
            onPointerUp={e=>{const t=homeBandTouchRef.current;if(t.x===null||homeBandCount<2)return;const dx=e.clientX-t.x;t.x=null;if(Math.abs(dx)>=40){t.swiped=true;homeBandGo(dx<0?1:-1);}}}
            onPointerCancel={()=>{homeBandTouchRef.current.x=null;}}
            onClickCapture={e=>{if(homeBandTouchRef.current.swiped){homeBandTouchRef.current.swiped=false;e.stopPropagation();e.preventDefault();}}}>
            <div className="mh-home-band-track" style={{transform:`translateX(${-homeBandShow*100}%)`}}>
              {homeBandSlides.map((k,i)=>(
                <div key={k} className="mh-home-band-slide" aria-hidden={i!==homeBandShow} {...(k==='xmas'?{'data-home-xmas-entry-strip':''}:{'data-home-event-strip':''})}>
                  {k==='newyear'&&<NewyearHomeBand onOpen={onOpenNewyear} tabIndex={i===homeBandShow?0:-1}/>}
                  {k==='xmas'&&<HomeXmasEventEntry onOpen={xmasEntry.onOpen} preOpen={!!xmasEntry.preOpen}/>}
                  {/* 絵のあるイベントは絵の札(追記2)。押すとモンヒロビートへ直に入る(r1126-073 追記2) */}
                  {k==='event'&&homeBandEventArt&&<button type="button" data-home-event-banner="art" className="mh-home-event-art" tabIndex={i===homeBandShow?0:-1} onClick={homeBandEvent.id==='xmas_2026'&&typeof onOpenXmasEvent==='function'?onOpenXmasEvent:onOpenRhythm} aria-label={`${homeBandEvent.banner.title}${homeBandEvent.banner.title2||''} ${homeBandEvent.banner.sub}`}>
                    <img src={homeBandEventArt} alt="" draggable={false}/>
                    <span className="mh-home-event-art-sub">{homeBandEvent.banner.sub}</span>
                  </button>}
                  {k==='event'&&!homeBandEventArt&&<button type="button" data-home-event-banner className="mh-home-event-banner" tabIndex={i===homeBandShow?0:-1} onClick={homeBandEvent.id==='xmas_2026'&&typeof onOpenXmasEvent==='function'?onOpenXmasEvent:onOpenRhythm} aria-label={`${homeBandEvent.banner.title}${homeBandEvent.banner.title2||''} ${homeBandEvent.banner.sub}`}>
                    <b className="r1"><span>{homeBandEvent.banner.emoji} {homeBandEvent.banner.title}</span><small>{homeBandEvent.banner.sub}</small></b>{homeBandEvent.banner.title2?<span className="t2">{homeBandEvent.banner.title2}</span>:null}
                  </button>}
                  {k==='tour'&&<button type="button" data-home-card-tour={homeBandTour.id} className="mh-home-tour-banner" tabIndex={i===homeBandShow?0:-1} onClick={()=>onOpenCardTour(homeBandTour.id)} aria-label={`${homeBandTour.name} ${homeBandTour.sub}`}>
                    <Trophy size={18} aria-hidden="true"/><span><b>{homeBandTour.name}</b><small>{homeBandTour.sub}{homeBandTour.prize&&<em>{homeBandTour.prize}</em>}</small></span>
                  </button>}
                </div>))}
            </div>
            {/* 何枚目か(札の右下の中に小さく。札の外に段を足さない=マップを狭くしない)。押すとその札へ */}
            {homeBandCount>1&&<span className="mh-home-band-dots" data-home-band-dots>{homeBandSlides.map((k,i)=><button key={k} type="button" className={i===homeBandShow?'on':''} aria-label={`${i+1}枚目を見る`} onClick={e=>{e.stopPropagation();homeBandGo(i-homeBandShow);}}><i/></button>)}</span>}
          </div>
        </div>}
        {/* 仲良し度が上がった直後だけ、みゅあがそのことに触れる(HOMEを離れると元に戻る)。
            設定「ホームの助手コメント」が「切」のときは、この枠ごと出さない(2026-11-17 あっくん) */}
        {homeComment.on&&<div className={`mh-home-assistant${spotClass('assistant')}`}><AssistantBubble scene="home" condition={assistantBondUp?'bondUp':(masuMons.length===0?'firstRun':null)} compact menu={typeof onOpenAssistantChat==='function'?[{ key:'chat', label:'おしゃべりする', onClick:onOpenAssistantChat, attr:{ 'data-home-assistant-chat':'' } }]:null} panel={homeTalkBubble}/>
          {/* 「💬 おしゃべり」は吹き出しの中に重ねず、吹き出しを押したときのメニューに入れた(押し所が2つで違いが分からなかった。r1119-050 窓-36) */}
        </div>}
        {/* 「切」のときも、HOME から1押しで吹き出しを戻せる小さな顔のボタンを残す(r1119-081 社長「ホームの助手のオンオフはホーム上で出し入れできるようにして」) */}
        {!homeComment.on&&<div className={`mh-home-assistant-fold${spotClass('assistant')}`}><HomeAssistantCommentToggle on={false} news={!!assistantBondUp||masuMons.length===0} sign/><HomePeerTalkSign beside/></div>}
        </section>
        </div>
        <div className="mh-home-dock mh-hr-board">
          {nextStep&&<button type="button" className="mh-home-nextstep" data-home-next-step={nextStep.n} onClick={nextStep.onTap} aria-label={`次にやること ${nextStep.n}/3 ${nextStep.title}`}>
            <span className="mh-home-nextstep-lab">次に<br/>やること<b>{nextStep.n}/3</b></span>
            <span className="mh-home-nextstep-body"><b>{['①','②','③'][nextStep.n-1]} {nextStep.title}</b><small>{nextStep.sub}</small></span>
            <i aria-hidden="true">›</i>
          </button>}
          <div className="mh-hr-rewards" data-home-side-pair aria-label="ミッションとギフト">
            <button type="button" onClick={openMissions} data-ready={homeMissionCount>0?'':undefined} className={`mh-hr-reward${spotClass('reward')}`} data-home-side-mission aria-label={homeMissionCount>0?`ミッション(受け取れる物${homeMissionCount}件)`:'ミッション'}>
              <img src="images/home-refresh/home/mission.webp" alt="" draggable={false}/><span>ミッション</span>{homeMissionCount>0&&<em>{Math.min(99,homeMissionCount)}</em>}
            </button>
            <button type="button" onClick={openGiftBox} data-ready={homeGiftCount>0?'':undefined} className={`mh-hr-reward${spotClass('reward')}`} data-home-side-gift aria-label={homeGiftCount>0?`ギフト(受け取れる物${homeGiftCount}件)`:'ギフト'}>
              <img src="images/home-refresh/home/gift.webp" alt="" draggable={false}/><span>ギフト</span>{homeGiftCount>0&&<em>{Math.min(99,homeGiftCount)}</em>}
            </button>
          </div>
          <div className="mh-hr-signs mh-home-dock-row mh-home-dock-top" aria-label="遊ぶ">
            <HomeRefreshSign kind="rhythm" name={RHYTHM_MODE_PUBLIC_RELEASE?'モンヒロビート':'モンヒロビート（準備中）'} data-home-fac="rhythm" onClick={onOpenRhythm}>
              {homeRhythmEventOpen&&<em data-home-event-badge className="mh-home-event-badge" style={HOME_EVENT_BADGE_STYLE}>開催中</em>}
              {/* ビートクエストが開いている時だけの印(社長 12/27 r1226-228)。イベントの「開催中」がある間は、そちらを先に出す */}
              {!homeRhythmEventOpen&&typeof beatQuestOpen==='function'&&beatQuestOpen()&&<em data-home-quest-badge className="mh-home-event-badge" style={HOME_EVENT_BADGE_STYLE}>ビートクエスト</em>}
            </HomeRefreshSign>
            <HomeRefreshSign kind="battle" name="モンヒロバトル" spot={spotClass('battle')} data-home-fac="battle" onClick={onOpenBattle}/>
            {successEntry&&React.isValidElement(successEntry)?React.cloneElement(successEntry,{face:<HomeRefreshSignFace kind="success"/>}):successEntry}
          </div>
          <div className="mh-hr-stories" aria-label="事件簿とMFバトルカード">
            {caseOpen&&<HomeRefreshSign kind="case" name="モンヒロ事件簿" data-hr-case onClick={caseOpen}/>}
            {cardBattleVisible&&typeof onOpenCardBattle==='function'&&<HomeRefreshSign kind="card" name="MFバトルカード" data-home-fac="card" data-home-card-battle onClick={onOpenCardBattle}/>}
            {!cardBattleVisible&&cardBattleTeaser&&typeof onOpenCardTeaser==='function'&&<HomeRefreshSign kind="card" name="MFバトルカード 近日公開" data-home-fac="card" data-home-card-battle-teaser onClick={onOpenCardTeaser}>
              <em data-home-soon-badge style={HOME_EVENT_BADGE_STYLE}>近日公開</em>
            </HomeRefreshSign>}
          </div>
        </div>
        </div>
        <div className="mh-hr-nav">
          {refreshNav?<HomeRefreshNav active="home" onNavigate={handleHomeRefreshNav} homeSpotClass={spotClass} disabledIds={lifeEnabled?[]:['life']}/>:          <nav className="mh-home-dock-row mh-home-dock-bottom" aria-label="拠点施設">
            <button type="button" data-home-fac="management" className={`mh-home-dock-card management${spotClass('management')}`} onClick={onOpenManagement} aria-label="M/B管理">
              <span className="mh-home-dock-pic"><img src="images/home/facility-management.webp" alt="" draggable={false}/></span><span className="mh-home-dock-txt"><span className="mh-home-dock-name">M/B管理</span></span>
            </button>
            <button type="button" data-home-fac="temple" className={`mh-home-dock-card temple${spotClass('temple')}`} onClick={onOpenTemple} aria-label="神殿">
              <span className="mh-home-dock-pic"><img src="images/home/facility-temple.webp" alt="" draggable={false}/></span><span className="mh-home-dock-txt"><span className="mh-home-dock-name">神殿</span></span>
            </button>
            <button type="button" data-home-fac="market" className={`mh-home-dock-card market${spotClass('market')}`} onClick={onOpenMarket} aria-label="マーケット">
              <span className="mh-home-dock-pic"><img src="images/home/facility-market.webp" alt="" draggable={false}/></span><span className="mh-home-dock-txt"><span className="mh-home-dock-name">マーケット</span></span>
            </button>
            {/* 助手ライフ(2026-11-07 社長)。家と町にいる助手の顔は、このボタンの右上のバッジに集まる(56-assistant-life-house.jsx の AssistantLifeHomeFaces) */}
            {typeof assistantLifeEnabled==='function'&&assistantLifeEnabled()&&<button type="button" data-home-fac="life" data-home-assistant-life className="mh-home-dock-card life" onClick={()=>assistantLifeOpenScreen()} aria-label="助手ライフ">
              <span className="mh-home-dock-pic"><img src="images/home/facility-life.webp" alt="" draggable={false}/></span><span className="mh-home-dock-txt"><span className="mh-home-dock-name">助手ライフ</span></span>
            </button>}
          </nav>}
        </div>
      </main>
    
  );
}
