// ---- 分岐の地図「聖夜の見取り図」(台帳 r1126-102・追記1) ----
//  事件簿の上の段の「地図」から開く。物語の中の時間の順に上から下へ並べ、分かれた道は分かれた章から枝で出す。章は1行の札・押すと中が開く(資料 map-easier)。
//  章・分かれ道(行動の選択・推理の問い・名指し)・エンドを、台本から機械で並べる。
//  読んだ所は明るく、まだの所は「？？？」で形だけ見せる(題は読むまで伏せる・r1126-094 追記3)。エンドは見た物だけ名前を出す。
//  通った分かれ道は「↺」から、その問いの直前の状態(手がかり帳・登場人物パネル・フラグ・派)で読み直せる。
//  状態は mh_xmas_novel_route_v1(79-xmas-novel-engine.jsx の xmasNovelRoute*)。この部品は読むだけで、保存は呼ぶ側がする
const XMAS_NOVEL_MAP_CSS = `
.mh-nvm { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #eef3ff; font-family: inherit; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(ellipse at 50% -10%, rgba(232,200,115,.18), transparent 55%),
    linear-gradient(rgba(120,150,220,.07) 1px, transparent 1px) 0 0/22px 22px,
    linear-gradient(90deg, rgba(120,150,220,.07) 1px, transparent 1px) 0 0/22px 22px,
    linear-gradient(#0b1430, #101b3d 60%, #0b1430); }
.mh-nvm-head { flex: none; padding: calc(max(10px, env(safe-area-inset-top)) + 2px) 16px 0; background: linear-gradient(#0b1430 80%, rgba(11,20,48,0)); }
.mh-nvm-top { display: flex; flex-direction: column; gap: 8px; }
.mh-nvm-ttl { display: flex; align-items: center; gap: 8px; }
.mh-nvm-ttl h2 { font-size: 19px; font-weight: 900; color: #e8c873; letter-spacing: .06em; white-space: nowrap; }
.mh-nvm-x { margin-left: auto; flex: none; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #b8913a; color: #e8c873; display: grid; place-items: center; font-weight: 900; }
.mh-nvm-help-btn { flex: none; width: 44px; height: 44px; border-radius: 50%; border: 1px solid #5a6893; color: #b4c2e4; display: grid; place-items: center; font-weight: 900; font-size: 16px; }
.mh-nvm-help-btn[aria-expanded="true"] { background: #b4c2e4; color: #0b1430; }
.mh-nvm-row { display: flex; gap: 8px; align-items: center; }
.mh-nvm-tab { flex: 1; min-width: 0; min-height: 44px; text-align: center; padding: 6px 4px; border-radius: 999px; font-size: 13px; font-weight: 900; border: 1px solid #b8913a; color: #e8c873; white-space: nowrap; }
.mh-nvm-tab[data-on] { background: linear-gradient(#e8c873, #b8913a); color: #2a1a05; }
.mh-nvm-ends { flex: none; font-size: 12px; font-weight: 800; padding: 4px 10px; border-radius: 999px; background: rgba(200,50,60,.25); border: 1px solid rgba(232,120,120,.6); white-space: nowrap; }
.mh-nvm-go { flex: none; min-height: 44px; padding: 0 14px; border-radius: 999px; background: #c8323c; color: #fff; font-size: 13px; font-weight: 900; box-shadow: inset 0 0 0 2px #fff, 0 0 12px rgba(255,80,80,.5); white-space: nowrap; }
.mh-nvm-back { display: block; width: 100%; margin-top: 8px; min-height: 44px; padding: 7px 0; border-radius: 10px; font-size: 13px; font-weight: 900; color: #fff; background: rgba(200,50,60,.55); border: 1px solid #f0a0a0; }
/* 時間の線(物語の中の時間を上から下へ)。日付の札は線の上、章の札は線の右 */
.mh-nvm-tl { position: relative; padding-left: 22px; }
.mh-nvm-tl::before { content: ""; position: absolute; left: 7px; top: 14px; bottom: 6px; width: 3px; border-radius: 2px; background: linear-gradient(#e8c873, #b8913a); box-shadow: 0 0 6px rgba(232,200,115,.35); }
.mh-nvm-tl[data-past] { margin-top: 22px; }
.mh-nvm-tl[data-past]::before { background: repeating-linear-gradient(#c9b28a 0 6px, transparent 6px 11px); box-shadow: none; }
.mh-nvm-day { position: relative; display: flex; align-items: center; gap: 6px; margin: 14px 0 0; font-size: 13px; font-weight: 900; color: #e8c873; letter-spacing: .04em; }
.mh-nvm-day::before { content: ""; position: absolute; left: -21px; top: 50%; width: 11px; height: 11px; margin-top: -5.5px; border-radius: 50%; background: #0b1430; border: 3px solid #e8c873; }
.mh-nvm-tl[data-past] .mh-nvm-day { color: #c9b28a; } .mh-nvm-tl[data-past] .mh-nvm-day::before { border-color: #c9b28a; }
.mh-nvm-day[data-now]::before { border-color: #fff; background: #c8323c; box-shadow: 0 0 0 2px #c8323c, 0 0 12px rgba(255,80,80,.9); }
.mh-nvm-day em { font-style: normal; font-size: 10px; padding: 1px 6px; border-radius: 3px; background: #c8323c; color: #fff; }
.mh-nvm-day[data-small] { margin-top: 8px; font-size: 11px; color: var(--c, #7fb8e6); }
.mh-nvm-day[data-small]::before { display: none; }
.mh-nvm-ctm { display: inline-block; margin-right: 6px; padding: 0 6px; border-radius: 4px; font-size: 10px; font-weight: 800; color: #0b1430; background: var(--c, #e8c873); vertical-align: 2px; }
.mh-nvm-tm { margin: 6px 0 0 -4px; font-size: 10px; font-weight: 800; color: #9fb0d8; }
.mh-nvm-tm::before { content: "🕰 "; }
/* 章から分かれた枝 */
.mh-nvm-branch { display: flex; align-items: center; gap: 6px; width: calc(100% - 22px); margin: 6px 0 0 22px; min-height: 44px; padding: 4px 10px; border-radius: 10px; border: 1px dashed var(--c); color: var(--c); background: rgba(20,33,74,.45); font-size: 12px; font-weight: 900; text-align: left; position: relative; }
.mh-nvm-branch::before { content: ""; position: absolute; left: -16px; top: -8px; width: 14px; height: 30px; border-left: 2px solid var(--c); border-bottom: 2px solid var(--c); border-bottom-left-radius: 8px; }
.mh-nvm-brn { flex: 1; min-width: 0; }
.mh-nvm-brin { margin-left: 22px; padding-left: 10px; border-left: 2px dashed var(--c); }
.mh-nvm-help { margin: 8px 0 0; padding: 8px 10px; border-radius: 10px; background: rgba(20,33,74,.85); border: 1px solid #3a4670; }
.mh-nvm-legend { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: 12.5px; color: #b4c2e4; }
.mh-nvm-kinds { margin-top: 6px; font-size: 12.5px; line-height: 1.6; color: #b4c2e4; }
.mh-nvm-kinds b { color: #e8c873; white-space: nowrap; }
.mh-nvm-body { flex: 1; min-height: 0; overflow-y: auto; -webkit-overflow-scrolling: touch; padding: 6px 16px calc(max(16px, env(safe-area-inset-bottom)) + 12px); }
.mh-nvm-lane { margin: 12px 0 2px; padding: 2px 10px; border-left: 3px solid var(--c, #b8913a); font-size: 11px; font-weight: 900; color: var(--c, #e8c873); letter-spacing: .08em; }
/* 章・編の札(押すと中の分かれ道が開く) */
.mh-nvm-chap { position: relative; display: flex; align-items: center; gap: 6px; min-height: 52px; margin-top: 6px; padding: 3px 8px 3px 10px; border-radius: 12px; background: rgba(20,33,74,.6); border: 1px solid #2b3658; }
.mh-nvm-chap::before { content: ""; position: absolute; left: 0; top: 9px; bottom: 9px; width: 4px; border-radius: 2px; background: var(--c, #e8c873); }
.mh-nvm-chap[data-open] { border-color: color-mix(in srgb, var(--c, #e8c873) 55%, transparent); }
.mh-nvm-fold { display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0; min-height: 44px; text-align: left; color: inherit; }
.mh-nvm-fold:disabled { cursor: default; }
.mh-nvm-chev { flex: none; width: 12px; text-align: center; font-size: 12px; color: #9fb0d8; }
.mh-nvm-door { flex: none; width: 52px; height: 32px; border-radius: 16px 16px 3px 3px; background: linear-gradient(#6b4423, #3e2612); border: 2px solid #e8c873; display: grid; place-items: center; font-size: 10.5px; font-weight: 900; color: #e8c873; }
.mh-nvm-cname { min-width: 0; flex: 1; font-size: 14.5px; font-weight: 900; line-height: 1.3; }
.mh-nvm-cnt { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 6px; margin-top: 3px; font-size: 12px; font-weight: 700; color: #9fb0d8; }
.mh-nvm-bar { display: inline-block; width: 48px; height: 5px; border-radius: 3px; background: #2b3658; overflow: hidden; }
.mh-nvm-bar > i { display: block; height: 100%; background: var(--c, #e8c873); }
.mh-nvm-dots { display: inline-flex; flex-wrap: wrap; gap: 3px; }
.mh-nvm-dots > i { width: 9px; height: 9px; border-radius: 50%; background: var(--k); box-shadow: 0 0 4px var(--k); }
.mh-nvm-lock { display: flex; align-items: center; gap: 8px; margin-top: 8px; min-height: 44px; padding: 8px 12px; border-radius: 12px; border: 1px dashed #3a4670; color: #66739a; font-size: 12.5px; font-weight: 800; }
.mh-nvm-lock small { margin-left: auto; font-size: 12px; font-weight: 700; }
/* 開いた章の中の分かれ道 */
.mh-nvm-in { margin: 2px 0 4px 18px; padding: 2px 0 2px 12px; border-left: 2px solid #3a4670; }
.mh-nvm-it { position: relative; display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 2px 0; }
.mh-nvm-mk { flex: none; width: 26px; height: 26px; display: grid; place-items: center; font-size: 12px; font-weight: 900; }
.mh-nvm-mk[data-k="action"] { transform: rotate(45deg) scale(.86); background: #7a1f28; border: 2px solid #f0a0a0; border-radius: 4px; }
.mh-nvm-mk[data-k="action"] > span { transform: rotate(-45deg); }
.mh-nvm-mk[data-k="present"] { border-radius: 50%; background: #173a2a; border: 2px solid #8fd6a8; }
.mh-nvm-mk[data-k="person"] { border-radius: 6px; background: #3a2a5a; border: 2px solid #c7b2ff; }
.mh-nvm-mk[data-k="detour"] { border-radius: 4px; background: #1d2a44; border: 2px dashed #9fb4e0; color: #cfdcff; }
.mh-nvm-it[data-dark] .mh-nvm-mk { background: #1a2342; border-color: #3a4670; color: #5d6a90; }
.mh-nvm-it[data-now] .mh-nvm-mk { box-shadow: 0 0 0 3px #fff, 0 0 16px 4px rgba(255,90,90,.9); }
.mh-nvm-lab { min-width: 0; flex: 1; font-size: 14px; font-weight: 800; line-height: 1.35; }
.mh-nvm-lab small { display: block; font-size: 12px; font-weight: 600; color: #9fb0d8; }
.mh-nvm-it[data-dark] .mh-nvm-lab { color: #8290b8; }
.mh-nvm-it[data-dark] .mh-nvm-lab small { color: #66739a; }
/* 読み直しの↺: 見た目は32pxのまま、押せる範囲を44pxに広げる(総点検 AT-2611E-376) */
.mh-nvm-redo::after { content: ""; position: absolute; inset: -6px; }
.mh-nvm-redo { position: relative; flex: none; min-width: 32px; height: 32px; padding: 0 9px; border-radius: 16px; border: 1px solid #b8913a; color: #e8c873; background: rgba(232,200,115,.08); display: inline-flex; align-items: center; gap: 2px; font-size: 11px; font-weight: 900; white-space: nowrap; }
.mh-nvm-redo b { font-size: 14px; }
.mh-nvm-redo[data-chapter] { background: rgba(232,200,115,.16); } /* 章の頭から(総点検 AT-2611E-374) */
.mh-nvm-now { flex: none; padding: 3px 8px; font-size: 10px; font-weight: 900; color: #fff; background: #c8323c; border-radius: 3px; box-shadow: 0 0 0 2px #fff, 0 0 14px rgba(255,80,80,.9); white-space: nowrap; }
/* 結末の札: 色は「綴じた結末」と同じ種類の色。押せる札だけ ↺ 付きで明るく */
.mh-nvm-ends-list { display: flex; flex-wrap: wrap; gap: 6px; padding: 0 0 6px 34px; }
.mh-nvm-chap + .mh-nvm-ends-list, .mh-nvm-in > .mh-nvm-ends-list:first-child { padding-top: 6px; }
.mh-nvm-orn { position: relative; max-width: 100%; padding: 5px 10px 5px 22px; border-radius: 13px; font-size: 12.5px; font-weight: 800; line-height: 1.3; text-align: left; background: linear-gradient(135deg, var(--kl, #a8333d), var(--kd, #4a0f15)); border: 1px solid var(--kl, #f0a0a0); color: #fff; }
.mh-nvm-orn::before { content: ""; position: absolute; left: 7px; top: 50%; width: 10px; height: 10px; margin-top: -5px; border-radius: 50%; background: var(--k, #c8323c); box-shadow: 0 0 0 1px rgba(255,255,255,.55), 0 0 6px var(--k, #c8323c); }
.mh-nvm-orn small { display: block; font-size: 11.5px; font-weight: 700; color: rgba(255,255,255,.82); }
.mh-nvm-orn[data-still] { opacity: .62; }
/* まだ見ていない札も紺に溶けないように(総点検 AT-2611E-386) */
.mh-nvm-orn[data-unseen] { background: #1b2546; border-color: #5a6893; border-style: dashed; color: #9aa7cc; }
.mh-nvm-orn[data-unseen]::before { background: #2a3456; box-shadow: none; }
.mh-nvm-orn[data-unseen] small { color: #7f8cb3; }
.mh-nvm-foot { margin-top: 16px; padding: 10px 12px; border-radius: 12px; border: 1px solid #3a4670; font-size: 12.5px; color: #9fb0d8; line-height: 1.6; background: rgba(20,33,74,.6); }
.mh-nvm-sheet { position: absolute; inset: 0; z-index: 2; display: flex; align-items: flex-end; background: rgba(5,8,20,.55); }
.mh-nvm-panel { width: 100%; padding: 16px 16px calc(max(16px, env(safe-area-inset-bottom)) + 6px); border-radius: 18px 18px 0 0; background: linear-gradient(#18244d, #0d1634); border-top: 2px solid #e8c873; box-shadow: 0 -10px 30px rgba(0,0,0,.5); }
.mh-nvm-panel h3 { font-size: 15px; font-weight: 900; color: #e8c873; }
.mh-nvm-q { margin-top: 8px; padding: 8px 10px; border-radius: 10px; background: rgba(120,20,30,.35); box-shadow: 0 0 0 1px rgba(232,120,120,.6); font-size: 13px; font-weight: 800; line-height: 1.5; }
.mh-nvm-panel ul { margin-top: 10px; font-size: 13px; line-height: 1.7; color: #d9e2ff; }
.mh-nvm-btn { display: block; width: 100%; margin-top: 10px; padding: 12px 0; text-align: center; border-radius: 12px; font-weight: 900; font-size: 15px; }
.mh-nvm-btn[data-main] { background: linear-gradient(#e8c873, #b8913a); color: #2a1a05; }
.mh-nvm-btn[data-sub] { border: 1px solid #b8913a; color: #e8c873; }
/* 見方の切り替え(まだの結末へ/時系列・2026-12-01) */
.mh-nvm-view { flex: 1; min-width: 0; min-height: 44px; border-radius: 12px; font-size: 14px; font-weight: 900; border: 1px solid #5a6893; color: #cfdcff; background: rgba(20,33,74,.6); white-space: nowrap; }
.mh-nvm-view[data-on] { background: #eef3ff; color: #0b1430; border-color: #eef3ff; }
.mh-nvm-view em { display: inline-block; margin-left: 6px; padding: 0 7px; border-radius: 999px; font-style: normal; font-size: 12px; background: #c8323c; color: #fff; vertical-align: 1px; }
.mh-nvm-left { display: inline-block; flex: none; margin-left: 6px; padding: 1px 8px; border-radius: 999px; font-size: 12px; font-weight: 900; color: #fff; background: #c8323c; box-shadow: 0 0 8px rgba(255,80,80,.55); vertical-align: 2px; white-space: nowrap; }
.mh-nvm-todo-lead { margin: 6px 0 4px; font-size: 13px; line-height: 1.6; color: #cfdcff; }
.mh-nvm-tg { margin-top: 8px; border-radius: 12px; background: rgba(20,33,74,.6); border: 1px solid #2b3658; }
.mh-nvm-tg[data-open] { border-color: #5a6893; }
.mh-nvm-tg-h { display: flex; align-items: center; gap: 8px; width: 100%; min-height: 52px; padding: 6px 12px; text-align: left; color: inherit; }
.mh-nvm-tg-n { flex: 1; min-width: 0; font-size: 15px; font-weight: 900; color: #e8c873; }
.mh-nvm-tg-n small { display: block; font-size: 13px; color: #eef3ff; }
.mh-nvm-lock[data-xmas-novel-map-todo-unread], .mh-nvm-lock[data-xmas-novel-map-todo-veiled] { flex-direction: column; align-items: flex-start; gap: 2px; color: #9fb0d8; font-size: 13.5px; }
.mh-nvm-lock[data-xmas-novel-map-todo-unread] small, .mh-nvm-lock[data-xmas-novel-map-todo-veiled] small { margin-left: 0; }
.mh-nvm-tg-c { flex: none; display: flex; flex-direction: column; align-items: flex-end; gap: 2px; }
.mh-nvm-tg-l { font-size: 12px; font-weight: 800; color: #d9c9a5; }
.mh-nvm-tg-in { padding: 0 10px 10px; display: flex; flex-direction: column; gap: 8px; }
.mh-nvm-todo { position: relative; display: flex; flex-direction: column; gap: 2px; width: 100%; min-height: 56px; padding: 8px 12px 8px 16px; border-radius: 10px; text-align: left; color: #eef3ff; background: #1b2546; border: 1px solid #3a4670; }
.mh-nvm-todo::before { content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 6px; border-radius: 10px 0 0 10px; background: var(--k, #c8323c); }
.mh-nvm-todo:active { transform: translateY(1px); }
.mh-nvm-todo-k { font-size: 12px; font-weight: 800; color: #d9c9a5; }
.mh-nvm-todo-p { font-size: 14px; font-weight: 900; line-height: 1.4; }
.mh-nvm-todo-go { align-self: flex-end; margin-top: 2px; padding: 3px 10px; border-radius: 999px; border: 1px solid #e8c873; color: #e8c873; font-size: 12.5px; font-weight: 900; }
.mh-nvm-todo-s { display: block; font-size: 12px; font-weight: 700; color: #9fb0d8; }
.mh-nvm-todo-c { font-size: 12.5px; font-weight: 800; color: #e7c66a; }
.mh-nvm-todo[data-locked] { background: #151c36; }
.mh-nvm-todo[data-locked] .mh-nvm-todo-p { color: #b4c2e4; }
.mh-nvm-orn[data-xmas-novel-map-todo] { cursor: pointer; border-color: #e8c873; color: #eef3ff; }
.mh-nvm-orn[data-xmas-novel-map-todo] small { color: #e8c873; }
.mh-nvm-way-k { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 900; color: #fff; background: var(--k, #9a3434); }
.mh-nvm-panel h3 { margin-top: 6px; }
.mh-nvm-way { margin: 10px 0 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; }
.mh-nvm-way li { position: relative; padding: 8px 10px 8px 38px; border-radius: 10px; background: rgba(20,33,74,.85); border: 1px solid #3a4670; font-size: 14px; font-weight: 800; line-height: 1.5; }
.mh-nvm-way li::before { content: attr(data-step); position: absolute; left: 10px; top: 9px; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; font-size: 12px; font-weight: 900; color: #0b1430; background: #e8c873; }
.mh-nvm-way li b { display: block; font-size: 12px; color: #9fb0d8; }
.mh-nvm-need { display: block; }
.mh-nvm-need[data-ok] { color: #8fd6a8; }
.mh-nvm-need[data-split] { color: #f0d9a8; }
.mh-nvm-need i { display: inline-block; width: 8px; height: 14px; margin-right: 4px; background: var(--rb); clip-path: polygon(0 0, 100% 0, 100% 100%, 50% 75%, 0 100%); vertical-align: -2px; }
.mh-nvm-more { margin-top: 10px; padding: 8px 10px; border-radius: 10px; border: 1px dashed #e8c873; font-size: 14px; line-height: 1.6; }
.mh-nvm-more b { display: block; font-size: 12px; color: #e8c873; }
.mh-nvm-way-why { margin-top: 10px; font-size: 13px; font-weight: 800; line-height: 1.6; color: #e7c66a; }
.mh-nvm-panel[data-xmas-novel-map-way] { max-height: 92%; overflow-y: auto; overscroll-behavior: contain; }
.mh-nvm-guide { margin-top: 12px; padding: 10px 12px; border-radius: 12px; border: 1px solid rgba(127,224,184,.55); background: rgba(10,40,32,.55); }
.mh-nvm-guide > b { display: block; font-size: 15px; font-weight: 900; color: #7fe0b8; }
.mh-nvm-guide > p { margin-top: 4px; font-size: 13px; font-weight: 700; line-height: 1.6; color: #e9e1c8; }
.mh-nvm-guide > p.mh-nvm-guide-s { font-size: 12px; color: #b9c8bf; }
.mh-nvm-guide-p { margin-top: 6px; font-size: 16px; font-weight: 900; color: #f3dc8a; }
.mh-nvm-guide-p small { display: block; font-size: 12px; font-weight: 700; color: #c9d4c9; }
.mh-nvm-guide[data-loading] { font-size: 13px; font-weight: 700; color: #b9c8bf; }
/* 横向き: 題・派・いまここを1行に詰めて、中身を広く見せる */
@media (orientation: landscape) and (max-height: 500px) {
  .mh-nvm-body, .mh-nvm-head { padding-left: max(16px, env(safe-area-inset-left)); padding-right: max(16px, env(safe-area-inset-right)); }
  .mh-nvm-head { padding-top: calc(max(6px, env(safe-area-inset-top)) + 2px); }
  .mh-nvm-top { flex-direction: row; align-items: center; }
  .mh-nvm-ttl { display: contents; }
  .mh-nvm-ttl h2 { order: 1; } .mh-nvm-ttl .mh-nvm-ends { order: 2; }
  .mh-nvm-row { order: 3; flex: 1; min-width: 0; }
  .mh-nvm-help-btn { order: 4; } .mh-nvm-x { order: 5; margin-left: 0; }
  .mh-nvm-tab { flex: 0 1 140px; }
  .mh-nvm-panel { max-width: 560px; margin: 0 auto; border-radius: 18px 18px 0 0; }
}
`;
const XMAS_NOVEL_MAP_SIDES = [{ v: 1, label: 'あつ派' }, { v: 2, label: 'ソラシド派' }];
// 地図の並び: 本筋(序章〜第7章)→ 1回目の推理のあとの2つの道(章の番号の順) → 過去編
const XMAS_NOVEL_MAP_LANES = [
  { id: 'main', chapters: ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7'] },
  { id: 'true', name: '真相への道', chapters: ['C8', 'C9'] },
  { id: 'late', name: '当てられなかった道', chapters: ['C10', 'C11'] },
];
// 編の名前(台本の arcs/*.md の見出し)。入口の場面ID → 名前。無い編は入口の場面の題で出す
const XMAS_NOVEL_MAP_ARC_NAMES = Object.freeze({
  'RW-1': '仮面のワルツ', 'HJ-1': '十三番目の客', 'TK-1': '壁の中の宝の地図', 'YL-1': '鳴りやまない鐘', 'WP-1': '次の頁',
  'PD-1': 'ドラの編「何も見てない」', 'PM-1': 'みゅあの編「編みかけの夜」', 'PK-1': 'ききの編「見張りのノート」',
  'PE-1': 'えるびんの編「写真の影」', 'PO-1': 'ももすけの編「窓の外の影」', 'PQ-1': 'きゅうこの編「十三分」',
  'IF1-1': 'もしもの道「離れない」', 'IF3-1': 'もしもの道「13分」', // 第4弾(r1126-108)。過去編から入る IF2 は過去編の道に出る
});
let xmasNovelMapModelCache = null;
// 台本から、章ごとの分かれ道とその先のエンドを並べる(台本が同じなら作り直さない)
const xmasNovelMapModel = (script) => {
  if (xmasNovelMapModelCache && xmasNovelMapModelCache.script === script) return xmasNovelMapModelCache.model;
  const scenes = xmasNovelScenes(script);
  const order = {}; scenes.forEach((s, i) => { order[s.id] = i; });
  const laneChapters = new Set(XMAS_NOVEL_MAP_LANES.flatMap((l) => l.chapters));
  const endInfo = {};
  scenes.forEach((s) => { if (s.ending && s.ending.id && !endInfo[s.ending.id]) endInfo[s.ending.id] = s.ending; });
  const endsOf = (q, chId) => {
    const tos = [];
    (q.options || []).forEach((o) => { if (o && o.to) tos.push(o.to); });
    Object.values(q.route || {}).forEach((t) => { if (typeof t === 'string') tos.push(t); });
    const out = [];
    // 派で入れ替わる場面(C7-4a / C7-4b のように条件ちがいで同じ名前の物)の先も見る(ソラシド派の END-M5 が出ていなかった・r1126-115 追記7④)
    [...tos].forEach((to) => { const base = xmasNovelSceneBase(to); scenes.forEach((x) => { if (x.id !== to && xmasNovelSceneBase(x.id) === base && !tos.includes(x.id)) tos.push(x.id); }); });
    tos.forEach((to) => {
      // 行き先が行ID(同じ場面の続き・DM-9-2-5 など)でも、その行のある場面で見る(r1204-034)
      const sc = xmasNovelSceneById(script, to) || ((typeof xmasNovelFindRow === 'function' ? xmasNovelFindRow(script, to) : null) || {}).scene || null;
      if (!sc || (sc.chapter !== chId && laneChapters.has(sc.chapter))) return; // ほかの章へ続く道(真相・後半)は、地図の道で見せる。強制バッド・おまけ(章 END)は札で
      // 外しても進む突きつけ(2回目の推理のあとの Q11b など)は通り抜けて、その先の結末を見る(r1204-034: 名指しの先の結末が札に出ていなかった)
      const e = typeof xmasNovelEndingAheadPass === 'function' ? xmasNovelEndingAheadPass(script, to) : xmasNovelEndingAhead(script, to);
      if (e && !out.includes(e)) out.push(e);
    });
    return out;
  };
  const chapters = {};
  xmasNovelChapters(script).forEach((ch) => {
    const scs = scenes.filter((s) => s.chapter === ch.id && !(s.ending && s.ending.id));
    const nodes = [];
    scs.forEach((s) => (s.rows || []).forEach((r, idx) => {
      if (r && r.t === 'q') nodes.push({ id: r.id, q: r, scene: s.id, idx, pos: order[s.id] * 10000 + idx, ends: endsOf(r, ch.id) });
    }));
    chapters[ch.id] = { ch, scenes: scs.map((s) => s.id), keys: new Set(scs.flatMap((s) => (s.rows || []).filter((r) => r && r.k).map((r) => r.k))), nodes };
  });
  // もしもの話・助手の視点の編(r1126-115)。台本では章「エンディング」の中にあり、上の道には出ないので、本筋の問いから入る所ごとに1つの編として並べる(r1126-115 追記7④)。
  //   入口 = 本筋(地図の道)の問いの選択肢が飛ぶ「エンディング」の章の場面。その先に問いがあるか、もしもの話・視点の編のエンドがある物だけ(強制バッド・おまけは今までどおり札で)
  const arcs = [];
  const endNodes = (chapters.END && chapters.END.nodes) || [];
  XMAS_NOVEL_MAP_LANES.forEach((lane) => lane.chapters.forEach((chId) => ((chapters[chId] && chapters[chId].nodes) || []).forEach((n) => {
    (n.q.options || []).forEach((o) => {
      const first = o && o.to ? xmasNovelSceneById(script, o.to) : null;
      if (!first || first.chapter !== 'END' || arcs.some((x) => x.id === first.id)) return;
      const seen = new Set(); const todo = [first.id]; const ends = [];
      while (todo.length && seen.size < 200) {
        const sc = xmasNovelSceneById(script, todo.shift());
        if (!sc || sc.chapter !== 'END' || seen.has(sc.id)) continue;
        seen.add(sc.id);
        if (sc.ending && sc.ending.id) { if (!ends.includes(sc.ending.id)) ends.push(sc.ending.id); continue; }
        if (typeof sc.next === 'string') todo.push(sc.next);
        (sc.rows || []).forEach((r) => { if (r && r.t === 'q') { (r.options || []).forEach((x) => { if (x && x.to) todo.push(x.to); }); Object.values(r.route || {}).forEach((t) => { if (typeof t === 'string') todo.push(t); }); } });
      }
      const nodes = endNodes.filter((x) => seen.has(x.scene));
      if (!nodes.length && !ends.some((e) => endInfo[e] && (endInfo[e].kind === 'ifroute' || endInfo[e].kind === 'pov'))) return;
      const inNodes = new Set(nodes.flatMap((x) => x.ends));
      arcs.push({ id: first.id, from: n.id, fromCh: chId, title: XMAS_NOVEL_MAP_ARC_NAMES[first.id] || first.title || '', scenes: [...seen],
        keys: new Set([...seen].flatMap((id) => ((xmasNovelSceneById(script, id) || {}).rows || []).filter((r) => r && r.k).map((r) => r.k))),
        nodes, ends: ends.filter((e) => !inNodes.has(e)) });
    });
  })));
  // 編の段に札を出すエンドは、入口の問いの札からは外す(同じ札を2回出さない)
  const arcEnds = new Set(arcs.flatMap((x) => x.ends));
  const model = { chapters, order, endInfo, endTotal: Object.keys(endInfo).length, arcs, arcEnds };
  xmasNovelMapModelCache = { script, model };
  return model;
};
// ---- 見た所へ飛ぶ(台帳 r1126-112 追記6)。地図・綴じた結末のどちらからも、これ1つで飛ぶ先を決める ----
//  target: { node: 問いID } / { chapter: 章ID } / { arc: 編の入口の場面ID } / { end: エンドID }。side … 見ている派(1 あつ派・2 ソラシド派)
//  返す物: { cur: その直前の状態, node?: 飛ぶ先の問い } か null(まだ見ていない所・その時の状態の記録が無い所は飛べない)
//  状態は地図の記録(mh_xmas_novel_route_v1 の at: 選択肢の直前ごと)と、章に入ったときの記録(mh_xmas_novel_v1 の snaps)を読むだけ。保存は増やさない
const xmasNovelJumpOf = (script, save, route, target, side) => {
  if (!script || !save || !target) return null;
  const model = xmasNovelMapModel(script);
  const at = (route && route.at) || {};
  const endings = Array.isArray(save.endings) ? save.endings : [];
  const sides = [side === 2 ? 2 : 1, side === 2 ? 1 : 2, 0];
  const recOf = (qid) => { if (qid === 'A1') return at['A1|0'] || null; for (const v of sides) { if (at[`${qid}|${v}`]) return at[`${qid}|${v}`]; } return null; };
  const allNodes = [...Object.values(model.chapters).flatMap((c) => c.nodes), ...model.arcs.flatMap((a) => a.nodes)];
  const nodeOf = (qid) => allNodes.find((n) => n.id === qid) || null;
  if (target.node) { const c = recOf(target.node); return c ? { cur: c, node: nodeOf(target.node) } : null; }
  if (target.chapter) {
    const c = model.chapters[target.chapter];
    if (!c) return null;
    if (c.ch.past) { const f = endings.includes('END-G') ? xmasNovelScenes(script).find((x) => x.chapter === c.ch.id) : null; return f ? { cur: { ...xmasNovelFreshCur(script), scene: f.id } } : null; }
    const snap = save.snaps && save.snaps[c.ch.id];
    const snapSide = snap && snap.flags && Number.isFinite(snap.flags.f_A1) ? snap.flags.f_A1 : 0;
    if (snap && (!snapSide || snapSide === side || c.ch.id === 'C0' || c.ch.id === 'C1')) return { cur: { ...snap, idx: 0 } };
    const n = c.nodes.find((x) => recOf(x.id));
    return n ? { cur: recOf(n.id), node: n } : (snap ? { cur: { ...snap, idx: 0 } } : null);
  }
  if (target.arc) {
    const a = model.arcs.find((x) => x.id === target.arc);
    if (!a) return null;
    const c = recOf(a.from);
    return c ? { cur: c, node: nodeOf(a.from) } : null;
  }
  if (target.end) {
    const e = target.end;
    if (!endings.includes(e)) return null; // まだ見ていないエンドへは飛べない(中身も出さない)
    // そのエンドへ分かれる選択肢の直前。今の派・ほかの派・編の中の順に探す
    const hits = allNodes.filter((n) => n.ends.includes(e));
    for (const n of hits) { const c = recOf(n.id); if (c) return { cur: c, node: n }; }
    const a = model.arcs.find((x) => x.ends.includes(e));
    if (a) { const n = [...a.nodes].reverse().find((x) => recOf(x.id)); if (n) return { cur: recOf(n.id), node: n }; const c = recOf(a.from); if (c) return { cur: c, node: nodeOf(a.from) }; }
    return null;
  }
  return null;
};
// ---- 道しるべの飛び先(r1202-017 プレイヤーの報告「見取り図から未読のストーリーに進んだとき、全ての選択肢を試しても読破できないところがあるという罠があった」) ----
//  分かれ道の記録(route.at)・章の頭の記録(snaps)は「最後にそこを通った時」の状態なので、別の道で来た時の物だと、
//  その結末に要る印(遅れて効く旗・名指し・派・ほかの章で拾う手がかりなど)が立っておらず、どう選んでも着かなかった。
//  ① 今までどおりの飛び先(分かれ道の直前 → 編の入口 → 章の頭)を、その状態から結末へ着けるか確かめて使う(案内の道探しに読み始めを渡す)
//  ② どれも着けなければ、はじめからその結末へ着く道(案内と同じ探し方)を求め、その道で分かれ道に着いた時の状態に差し替える(入口で印を補う)。
//     分かれ道がその道に無ければ、今までの道と違う選択をする最初の問いの直前から
//  ③ それでも見つからなければ、今までどおりの飛び先(記録のまま)
//  返す物: { jump:{ cur, node? }, node, kind:'node'|'arc'|'chapter'|'start', arc?, chapter?, filled, key } か null。保存は読むだけ
const XMAS_NOVEL_MAP_REACH_BUDGET = 30000;
// 同じ結末・同じ状態・同じ見た結末なら答えは同じなので、覚えておく(窓を開き直すたびに探さない。上限つき)
const xmasNovelMapReachMemo = new Map();
const xmasNovelMapMemo = (key, fn) => {
  if (xmasNovelMapReachMemo.has(key)) return xmasNovelMapReachMemo.get(key);
  const v = fn();
  if (xmasNovelMapReachMemo.size > 400) xmasNovelMapReachMemo.clear();
  xmasNovelMapReachMemo.set(key, v);
  return v;
};
const xmasNovelMapSeenKey = (seen) => `${(seen.endings || []).join(',')}#${(seen.read || []).length}`;
const xmasNovelMapCanReach = (script, seen, cur, endId) => {
  if (!cur || !cur.scene || typeof xmasNovelGuideSearch !== 'function') return null; // null … 確かめられない
  return xmasNovelMapMemo(`r|${endId}|${xmasNovelMapSeenKey(seen)}|${JSON.stringify([cur.scene, cur.idx, cur.flags, cur.ans, cur.clues, cur.panel])}`, () => xmasNovelMapCanReach0(script, seen, cur, endId));
};
const xmasNovelMapCanReach0 = (script, seen, cur, endId) => {
  try {
    const r = xmasNovelGuideSearch(script, seen, endId, { starts: [cur], jump: true, budget: XMAS_NOVEL_MAP_REACH_BUDGET });
    if (r && r.path) return true;
    const r2 = xmasNovelGuideSearch(script, seen, endId, { starts: [cur], jump: false, budget: XMAS_NOVEL_MAP_REACH_BUDGET });
    return !!(r2 && r2.path);
  } catch (e) { return null; }
};
const xmasNovelMapWayJump = (script, save, route, endId, side) => {
  if (!script || !save || !endId) return null;
  const model = xmasNovelMapModel(script);
  const seen = typeof xmasNovelSeenOf === 'function' ? xmasNovelSeenOf(save) : { endings: save.endings || [], read: save.read || [] };
  const allNodes = [...Object.values(model.chapters).flatMap((c) => c.nodes), ...model.arcs.flatMap((a) => a.nodes)];
  const hits = allNodes.filter((n) => n.ends.includes(endId));
  const chOfScene = (id) => { const sc = xmasNovelSceneById(script, id); return sc ? sc.chapter : null; };
  // ① 今までどおりの飛び先の候補(着けるか確かめる)
  const cands = [];
  hits.forEach((n) => { const j = xmasNovelJumpOf(script, save, route, { node: n.id }, side); if (j) cands.push({ jump: j, node: n, kind: 'node', key: `node:${n.id}` }); });
  const arc = model.arcs.find((x) => x.ends.includes(endId) || x.nodes.some((n) => n.ends.includes(endId)));
  if (arc) { const j = xmasNovelJumpOf(script, save, route, { arc: arc.id }, side); if (j) cands.push({ jump: j, node: j.node || null, kind: 'arc', arc, key: `arc:${arc.id}` }); }
  const gate = typeof xmasNovelEndsGateOf === 'function' ? (xmasNovelEndsGateOf(script)[endId] || null) : null;
  const cid = gate && gate.scene ? gate.scene.chapter : null;
  if (cid && model.chapters[cid]) { const j = xmasNovelJumpOf(script, save, route, { chapter: cid }, side); if (j) cands.push({ jump: j, node: j.node || null, kind: 'chapter', chapter: cid, key: `chapter:${cid}` }); }
  let unsure = false;
  for (const c of cands) {
    const ok = xmasNovelMapCanReach(script, seen, c.jump.cur, endId);
    if (ok) return { ...c, filled: false };
    if (ok === null) unsure = true;
  }
  if (unsure && cands.length) return { ...cands[0], filled: false }; // 確かめられない時は今までどおり
  // ② はじめからの道で、分かれ道に着いた時の状態に差し替える
  let found = null;
  if (typeof xmasNovelGuideFind === 'function') found = xmasNovelMapMemo(`f|${endId}|${xmasNovelMapSeenKey(seen)}`, () => { try { return xmasNovelGuideFind(script, seen, endId); } catch (e) { return null; } });
  if (found && found.path) {
    const path = found.path;
    const hitIds = new Set(hits.map((n) => n.id));
    let at = -1;
    for (let i = path.length - 1; i >= 0; i -= 1) { if (hitIds.has(path[i].q)) { at = i; break; } }
    if (at < 0 && arc) at = path.findIndex((p) => p.q === arc.from);
    if (at < 0) at = path.findIndex((p) => !p.def);
    if (at < 0 && path.length) at = path.length - 1;
    const norm = (c) => (typeof xmasNovelNormalizeCur === 'function' ? (xmasNovelNormalizeCur(c, script) || c) : c);
    if (at >= 0) {
      const node = allNodes.find((n) => n.id === path[at].q) || null;
      const cur = norm({ ...path[at].cur });
      return { jump: { cur, node }, node, kind: node ? 'node' : 'start', chapter: chOfScene(cur.scene), filled: true, key: `fill:${path[at].q}` };
    }
    if (found.start) { const cur = norm({ ...found.start, idx: 0 }); return { jump: { cur }, node: null, kind: 'start', chapter: chOfScene(cur.scene), filled: true, key: `fill:${cur.scene}` }; }
  }
  // ③ 見つからない時は今までどおり
  return cands.length ? { ...cands[0], filled: false } : null;
};
// 読んだ印(「場面ID:行ID」)から、読んだ問いの ID の組を作る(場面ID に頼らない。問いの id は台本の中で1つずつ・錠 tools/novel/xmas-novel-mark-lock.json)
const xmasNovelMapReadQ = (save) => {
  const out = new Set();
  (save && Array.isArray(save.read) ? save.read : []).forEach((k) => { if (typeof k === 'string') { const i = k.lastIndexOf(':'); if (i >= 0) out.add(k.slice(i + 1)); } });
  return out;
};
// 読んだことのある派(1 あつ派・2 ソラシド派)。続きの場所・章の頭の記録・分かれ道の記録から。保存は読むだけ
const xmasNovelMapSidesPlayed = (save, route) => {
  const out = new Set();
  const add = (c) => { const v = c && c.flags && Number.isFinite(c.flags.f_A1) ? c.flags.f_A1 : 0; if (v === 1 || v === 2) out.add(v); };
  add(save && save.cur);
  Object.values((save && save.snaps && typeof save.snaps === 'object') ? save.snaps : {}).forEach(add);
  Object.keys((route && route.at) || {}).forEach((k) => { const m = /\|([12])$/.exec(k); if (m) out.add(Number(m[1])); });
  return out;
};
const xmasNovelMapNum = (label) => { const m = String(label || '').match(/[①-⑨]/); return m ? m[0] : ''; };

// ---- 時系列の見取り図(社長「全体的に時系列で管理しないと見づらい」・資料 docs/progress/event-xmas-2026/map-easier) ----
//  物語の中の時間の流れで上から下へ並べ、分かれた道(当てられなかった道・もしもの話と視点の編)は、分かれた章の所から枝として出す。
//  見ていない枝は出さない。本筋のまだの章は「この先は、まだ読んでいない」1行にまとめる(何章あるかは出さない)
//  章ごとの日付と時間帯は台本の帯から読んだ物(第一章 C1-1「12月18日」・第二章「次の夜」・第三章「朝」・第五章「次の日の昼」…)
const XMAS_NOVEL_MAP_TIMES = Object.freeze({
  C0: { day: '11月の終わり', t: '' }, C1: { day: '12月18日', t: '15時〜' }, C2: { day: '12月19日', t: '夜' },
  C3: { day: '12月20日', t: '朝' }, C4: { day: '12月20日', t: '夜遅く' }, C5: { day: '12月21日', t: '昼' },
  C6: { day: '12月22日', t: '朝' }, C7: { day: '12月23日', t: '' }, C8: { day: '12月23日', t: '夜' },
  C9: { day: '12月24日', t: '0時' }, C10: { day: '12月24日', t: '朝' }, C11: { day: '12月25日ごろ', t: '' },
  C12: { day: '12年前の12月24日', t: '' },
});
// 本筋の線の順(当てられなかった道は第七章から出る枝・過去編は12年前の別の帯)
const XMAS_NOVEL_MAP_RAIL = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9'];
const XMAS_NOVEL_MAP_TONE = Object.freeze({ main: '#e8c873', late: '#7fb8e6', arc: '#c7a0d8', past: '#c9b28a' });
// 場面の帯の書き出しから時間帯を読む(「21時。」「その夜。」「朝。」「次の日の昼。」)。無い場面は前の場面のまま
const XMAS_NOVEL_MAP_TIME_RE = /^(?:(その夜遅く|夜遅く)|(?:その|次の)?(夜通し|真夜中|夜明け|夜|朝|昼|夕方)|次の日の(朝|昼|夕方|夜)|(\d{1,2}時(?:\d{1,2}分)?(?:すぎ)?))[。、]/;
let xmasNovelMapTimeCache = null;
const xmasNovelMapSceneTimes = (script) => {
  if (xmasNovelMapTimeCache && xmasNovelMapTimeCache.script === script) return xmasNovelMapTimeCache.map;
  const map = {}; const last = {};
  xmasNovelScenes(script).forEach((s) => {
    const base = XMAS_NOVEL_MAP_TIMES[s.chapter];
    if (!base) return;
    let t = last[s.chapter] !== undefined ? last[s.chapter] : base.t;
    const b = (s.rows || []).find((r) => r && r.t === 'band' && XMAS_NOVEL_MAP_TIME_RE.test(String(r.x || '')));
    if (b) { const m = String(b.x).match(XMAS_NOVEL_MAP_TIME_RE); t = (m[1] ? '夜遅く' : m[2] || m[3] || m[4] || t); }
    map[s.id] = t; last[s.chapter] = t;
  });
  xmasNovelMapTimeCache = { script, map };
  return map;
};
// 結末の札の色は「綴じた結末」(79-xmas-novel-ends.jsx)と同じ種類の色にそろえる
const xmasNovelMapEndStyle = (info) => {
  try {
    const kind = typeof xmasNovelEndsKindOf === 'function' ? xmasNovelEndsKindOf(info || {}) : ((info && info.kind) || 'normal');
    const tone = typeof xmasNovelEndsToneOf === 'function' ? xmasNovelEndsToneOf(kind) : '#9a3434';
    if (typeof xmasNovelEndsShade !== 'function') return { '--k': tone };
    return { '--k': tone, '--kd': xmasNovelEndsShade(tone, -0.55), '--kl': xmasNovelEndsShade(tone, 0.12) };
  } catch (e) { return {}; }
};

// ---- まだの結末への行き方(2026-12-01 社長「見取り図がまだまだ見にくい。色んなエンドをみるのにこれを駆使しないとだめだから」) ----
//  まだ見ていない結末を、分かれる章ごとに並べ、どこで分かれるか・開く条件・どこから読み直せば着くかを出す。
//  言い方は「綴じた結末」のヒント(xmasNovelEndsPlaceText / xmasNovelEndsGateLines / XMAS_NOVEL_END_HINTS)をそのまま使う。
//  伏せ方も綴じた結末と同じ: 真エンド前は、まだ1つも見ていない視点の編・もしもの道の結末は出さない。まだ持っていない栞の道は「もしも」。
//  まだ読んでいない章の結末は、章の名前も出さず1行にまとめる。保存は読むだけ(見た結末・読んだ印・分かれ道の記録から毎回計算)
const xmasNovelMapTodo = (script, save) => {
  const endings = save && Array.isArray(save.endings) ? save.endings : [];
  const read = save && Array.isArray(save.read) ? save.read : [];
  const ok = typeof xmasNovelEndsShelves === 'function' && typeof xmasNovelEndsChapterOf === 'function' && typeof xmasNovelEndsGateOf === 'function';
  if (!ok) return { groups: [], veiled: 0, unread: 0, total: 0 };
  const afterG = endings.includes('END-G');
  const owned = typeof xmasNovelBookmarks === 'function' ? xmasNovelBookmarks(endings) : [];
  const chOf = xmasNovelEndsChapterOf(script);
  const gates = xmasNovelEndsGateOf(script);
  const model = xmasNovelMapModel(script);
  const readSet = new Set(read);
  const chRead = (ch) => {
    if (!ch) return false;
    if (ch.past) return endings.includes('END-G');
    const c = model.chapters[ch.id];
    return !!c && [...c.keys].some((k) => readSet.has(k));
  };
  const groups = {}; let veiled = 0; let unread = 0;
  xmasNovelEndsShelves(script).forEach((s) => s.bundles.forEach((g) => {
    const n = g.list.filter((e) => endings.includes(e.id)).length;
    const veil = s.id !== 'main' && !afterG && n === 0;
    const bmHide = !!g.ribbon && n === 0 && !owned.includes(g.ribbon);
    g.list.forEach((e) => {
      if (endings.includes(e.id)) return;
      if (veil) { veiled += 1; return; }
      const gate = gates[e.id] || null;
      const gch = gate && gate.scene ? xmasNovelChapters(script).find((c) => c.id === gate.scene.chapter) : null;
      const ch = chOf[e.id] || gch || null;
      if (!chRead(ch)) { unread += 1; return; }
      const label = bmHide ? 'もしも' : (g.ribbon ? g.label : (e.label || g.label));
      const tone = bmHide ? ((typeof XMAS_NOVEL_ENDS_TONE === 'object' && XMAS_NOVEL_ENDS_TONE.ifroute) || g.tone) : g.tone;
      const lines = typeof xmasNovelEndsGateLines === 'function' ? xmasNovelEndsGateLines(script, gate, endings, owned) : [];
      const key = ch.id;
      if (!groups[key]) groups[key] = { ch, list: [] };
      groups[key].list.push({ e: e.id, label, tone, gate, lines, locked: lines.some((l) => !l.ok) });
    });
  }));
  const order = (ch) => (typeof xmasNovelEndsChOrder === 'function' ? xmasNovelEndsChOrder(ch) : 0);
  const list = Object.values(groups).sort((a, b) => order(a.ch) - order(b.ch));
  list.forEach((g) => g.list.sort((a, b) => Number(a.locked) - Number(b.locked)));
  return { groups: list, veiled, unread, total: list.reduce((n, g) => n + g.list.length, 0) };
};

const XmasNovelMap = ({ script, save, route, playerName, onRedo, onGuide, onBack, onClose }) => {
  const model = xmasNovelMapModel(script);
  const times = xmasNovelMapSceneTimes(script);
  const curSide = save && save.cur && save.cur.flags && Number.isFinite(save.cur.flags.f_A1) ? save.cur.flags.f_A1 : 0;
  const [side, setSide] = useState(curSide === 2 ? 2 : 1);
  const [pick, setPick] = useState(null); // 飛ぶ先の確かめ { title, q, jump }
  const [help, setHelp] = useState(false); // 印の意味(凡例)は「？」の中
  const todo = useMemo(() => xmasNovelMapTodo(script, save), [script, save]);
  // 見方: まだの結末へ(行き方の一覧)/時系列。結末を1つでも見たら、まだの結末へから開く(保存はしない)
  const [view, setView] = useState(() => (save && Array.isArray(save.endings) && save.endings.length && todo.total ? 'todo' : 'time'));
  const [todoPick, setTodoPick] = useState(null); // 押したまだの結末 { e, ... }
  useMhBackLayer(() => { if (pick) setPick(null); else setTodoPick(null); }, !!(pick || todoPick), '[data-xmas-novel-host]');
  const [more, setMore] = useState(false); // 行き方の窓で「もう少しヒント」を開いているか
  // 押したまだの結末の飛び先(着けるか確かめた物・足りない印は補う・r1202-017)。窓を開いた時に1回だけ求める
  const pickWay = useMemo(() => (todoPick ? xmasNovelMapWayJump(script, save, route, todoPick.e, side) : null), [todoPick, script, save, route, side]);
  const bodyRef = useRef(null);
  const jumpTo = (target, title) => { const j = xmasNovelJumpOf(script, save, route, target, side); if (j) setPick({ title, q: j.node ? j.node.q : null, jump: j }); };
  const read = useMemo(() => new Set((save && save.read) || []), [save]);
  const endings = (save && save.endings) || [];
  const at = (route && route.at) || {};
  const keyOf = (id) => `${id}|${id === 'A1' ? 0 : side}`;
  const arcNode = (n) => model.arcs.some((x) => x.nodes.includes(n)); // 編の中の問いは、どちらの派で読んでも明るく
  // 「見た」分かれ道(2026-12-02 不具合「エンディング全部見れたけど見取り図で分かれ道見たことになってない」):
  //   ① その派で問いに着いた記録(route.at) ② 問いの行を読んだ印 ③ その分かれ道から直に着く結末を見た、のどれか。
  //   ②③ は派を持たないので、その派を読んだことがある(続きの場所・章の頭の記録・分かれ道の記録のどれかがその派)ときだけ数える。
  //   読んだ印は「場面ID:問いID」だが、台本の書き直しで問いが別の場面へ移っても数えられるよう、問いID で引く(xmasNovelMapReadQ)
  const readQ = useMemo(() => xmasNovelMapReadQ(save), [save]);
  const sidePlayed = useMemo(() => xmasNovelMapSidesPlayed(save, route), [save, route]);
  const nodeLit = (n) => !!at[keyOf(n.id)] || ((readQ.has(n.id) || n.ends.some((e) => endings.includes(e))) && (n.id === 'A1' || curSide === side || arcNode(n) || sidePlayed.has(side)));
  const chEntered = (c) => [...c.keys].some((k) => read.has(k));
  const chLit = (c) => {
    if (!c || !chEntered(c)) return false;
    if (c.ch.id === 'C0' || c.ch.id === 'C1' || curSide === side) return true;
    return c.nodes.some(nodeLit) || Object.keys(at).some((k) => k.endsWith(`|${side}`) && c.scenes.includes(at[k].scene));
  };
  // 今いる所: 続きの場所のある章の、続きの位置より後で一番近い分かれ道(無ければ章の札)
  const now = (() => {
    const cur = save && save.cur;
    if (!cur || (curSide && curSide !== side)) return null;
    const sc = xmasNovelSceneById(script, cur.scene);
    if (!sc || !model.chapters[sc.chapter] || !XMAS_NOVEL_MAP_TIMES[sc.chapter]) return null;
    const p = (model.order[sc.id] || 0) * 10000 + (Number(cur.idx) || 0);
    const n = model.chapters[sc.chapter].nodes.find((x) => x.pos >= p);
    return n ? { node: n.id, chapter: sc.chapter } : { chapter: sc.chapter };
  })();
  const seenCount = Object.keys(model.endInfo).filter((e) => endings.includes(e)).length;
  // 未読の頁の数 = 並べた頁 + まだ開いていない章の頁 + 伏せられた頁(= 全部の結末 − 綴じた結末)
  const unreadAll = todo.total + todo.unread + todo.veiled;
  const pickedSnap = pick ? pick.jump.cur : null;
  // 飛ぶ先の記録の、推理を引っ張る人(r1204-034: 読み直したら視点が分からないまま別の結末へ着いた)
  const pickLead = pickedSnap && typeof xmasNovelLeadNameOf === 'function' ? xmasNovelLeadNameOf(pickedSnap) : '';
  const pickSplit = !!(pick && pick.q && typeof xmasNovelEndsSplitOf === 'function' && (xmasNovelEndsSplitOf(script).byQ[pick.q.id] || []).length);
  const chOfNode = (n) => { const sc = n ? xmasNovelSceneById(script, n.scene) : null; return sc ? model.chapters[sc.chapter] : null; };
  // 分かれ道の呼び名(同じ名前が章に2つ以上あれば「(2つめ)」)
  const nodeLabelOf = (n) => {
    const nodeCh = chOfNode(n);
    const q = n.q || {};
    const sameLabel = nodeCh ? nodeCh.nodes.filter((x) => (x.q.label || '分かれ道') === (q.label || '分かれ道')) : [];
    const dupNo = sameLabel.length > 1 ? sameLabel.indexOf(n) + 1 : 0;
    return `${q.label || '分かれ道'}${dupNo > 0 ? `(${dupNo}つめ)` : ''}`;
  };
  // まだの結末への行き方: 読んだ分かれ道の直前 → 入る編の入口 → 分かれる章の頭 の順に、飛べる所を探す
  const allNodes = useMemo(() => [...Object.values(model.chapters).flatMap((c) => c.nodes), ...model.arcs.flatMap((a) => a.nodes)], [model]);
  const todoWay = (t) => {
    const hits = allNodes.filter((n) => n.ends.includes(t.e));
    const litHit = hits.find(nodeLit);
    for (const n of hits) {
      const j = xmasNovelJumpOf(script, save, route, { node: n.id }, side);
      if (j) { const c = chOfNode(n); return { node: n, label: nodeLabelOf(n), jump: j, go: `${c ? `${xmasNovelChapterLabel(c.ch)} ― ` : ''}${nodeLabelOf(n)}の直前から` }; }
    }
    const a = model.arcs.find((x) => x.ends.includes(t.e) || x.nodes.some((n) => n.ends.includes(t.e)));
    if (a) { const j = xmasNovelJumpOf(script, save, route, { arc: a.id }, side); if (j) return { node: litHit || null, label: litHit ? nodeLabelOf(litHit) : '', jump: j, go: `${a.title}へ入る所から` }; }
    const cid = t.gate && t.gate.scene ? t.gate.scene.chapter : null;
    const c = cid ? model.chapters[cid] : null;
    const j = c ? xmasNovelJumpOf(script, save, route, { chapter: c.ch.id }, side) : null;
    return { node: litHit || null, label: litHit ? nodeLabelOf(litHit) : '', jump: j, go: c ? `${xmasNovelChapterLabel(c.ch)}のはじめから` : '' };
  };
  // 分かれ道を本の地の文で(「行動の選択(4つめ)」→「ある決断をするとき」)。選択肢の文は出さない
  const nodeProse = (n) => {
    if (!n) return '';
    const q = n.q || {};
    if (n.id === 'A1') return 'どちらの推理に乗るか決めるとき';
    if (q.kind === 'present') return '推理の問いに答えるとき';
    if (q.kind === 'person') return q.label ? `${q.label}で、誰かの名を挙げるとき` : '誰かの名を挙げるとき'; // どの推理の名指しか(r1204-034)
    return 'ある決断をするとき';
  };
  // 同じ選択から分かれる結末(r1204-034)。まだの頁は、分かれる条件(章・推理を引っ張る人)だけ出す。名前・名指しの相手・選択肢の文は出さない
  const splitOf = (e) => (typeof xmasNovelEndsSplitFor === 'function' ? xmasNovelEndsSplitFor(script, e) : []);
  const todoOf = (e) => { for (const g of todo.groups) { const t = g.list.find((x) => x.e === e); if (t) return t; } return null; };
  const openTodo = (t) => { setMore(false); setTodoPick(t); };
  const past = xmasNovelChapters(script).find((c) => c.past);
  const pastOpen = endings.includes('END-G');
  const arcLit = (arc) => [...arc.keys].some((k) => read.has(k));
  // 章・編・枝はたたんでおき、押すと開く。はじめは「いまここ」の章だけ開く
  const [open, setOpen] = useState(() => { const o = new Set(); if (now && now.chapter) o.add(now.chapter); return o; });
  const toggle = (id) => setOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const endsOfNodes = (nodes) => [...new Set(nodes.flatMap((n) => n.ends.filter((e) => !model.arcEnds.has(e))))];
  // 「いまここ」へ: 章を開いて、そこまで動かす(画面全体は動かさず、中身の欄だけ)
  const goNow = () => {
    if (!now) return;
    setOpen((o) => { const n = new Set(o); n.add(now.chapter); if (now.chapter === 'C10' || now.chapter === 'C11') n.add('late'); return n; });
    setTimeout(() => { try { const b = bodyRef.current; const el = b && b.querySelector('[data-xmas-novel-map-now]'); if (el) { const top = el.getBoundingClientRect().top - b.getBoundingClientRect().top + b.scrollTop - b.clientHeight / 3; b.scrollTo({ top: Math.max(0, top), behavior: 'smooth' }); } } catch (e) { /* 動かせなくても困らない */ } }, 60);
  };

  const endCard = (e) => {
    const info = model.endInfo[e] || {};
    const seen = endings.includes(e);
    const good = info.kind === 'good' || info.kind === 'normal' || info.kind === 'extra';
    const can = seen && !!xmasNovelJumpOf(script, save, route, { end: e }, side);
    const kindLabel = info.label || ((typeof XMAS_NOVEL_ENDING_KINDS === 'object' && XMAS_NOVEL_ENDING_KINDS[info.kind]) || {}).label || 'エンド';
    const name = seen ? (info.name || kindLabel) : '？？？';
    const body = <>{xmasNovelWrap(name)}<small>{seen ? `${kindLabel}${can ? ' ↺' : ''}` : 'まだ見ていない'}</small></>;
    const style = seen ? xmasNovelMapEndStyle(info) : undefined;
    const t = !seen ? todoOf(e) : null;
    if (t) return <button type="button" key={e} className="mh-nvm-orn" data-xmas-novel-map-end={e} data-xmas-novel-map-todo={e} data-unseen="" data-locked={t.locked ? '' : undefined} aria-label={`未読の頁(${t.label})への道しるべ`} onClick={() => openTodo(t)}>{xmasNovelWrap('？？？')}<small>{t.locked ? '封じられた頁' : '道しるべを見る'}</small></button>;
    return can
      ? <button type="button" key={e} className="mh-nvm-orn" style={style} data-xmas-novel-map-end={e} data-jump="" data-good={good ? '' : undefined} aria-label={`${name}へ分かれる所から読み直す`} onClick={() => jumpTo({ end: e }, `「${info.name || kindLabel}」へ分かれる所`)}>{body}</button>
      : <div key={e} className="mh-nvm-orn" style={style} data-xmas-novel-map-end={e} data-unseen={seen ? undefined : ''} data-still={seen ? '' : undefined} data-good={seen && good ? '' : undefined}>{body}</div>;
  };
  // 見た結末を種類の色の点で(まだの結末は数も出さない)
  const dots = (es) => { const seen = es.filter((e) => endings.includes(e)); return seen.length ? <span className="mh-nvm-dots" data-xmas-novel-map-dots={seen.length}>{seen.map((e) => <i key={e} style={xmasNovelMapEndStyle(model.endInfo[e])} />)}</span> : null; };
  const nodeItem = (n, prevTime) => {
    const lit = nodeLit(n);
    const isNow = now && now.node === n.id;
    const canRedo = lit && !!xmasNovelJumpOf(script, save, route, { node: n.id }, side);
    const q = n.q;
    const first = save && save.first && save.first[n.id];
    const sub = !lit ? 'まだ読んでいない' : isNow ? '考え中' : q.kind === 'present' && first ? (first.f ? '一発で正解' : '外して仲間が拾った') : n.id === 'A1' ? (side === 2 ? 'ソラシド派' : 'あつ派') : '';
    const kind = n.id === 'A1' ? 'person' : q.detour ? 'detour' : q.kind; // 派を選ぶ所は名指しの印・寄り道は点線の□(r1126-108 第3弾)
    const nodeCh = chOfNode(n);
    const labelText = nodeLabelOf(n);
    const mark = kind === 'detour' ? '□' : kind === 'action' ? '◆' : kind === 'present' ? (xmasNovelMapNum(q.label) || '？') : '✦';
    const es = lit ? n.ends.filter((e) => !model.arcEnds.has(e)) : []; // まだ読んでいない分かれ道は、先の結末の札も出さない(形だけ)
    const tm = lit ? (times[n.scene] || '') : '';
    return [
      ...(tm && tm !== prevTime ? [<div key={`tm-${n.id}`} className="mh-nvm-tm" data-xmas-novel-map-time={tm}>{tm}</div>] : []),
      <div key={`q-${n.id}`} className="mh-nvm-it" data-xmas-novel-map-node={n.id} data-dark={lit ? undefined : ''} data-now={isNow ? '' : undefined}>
        <div className="mh-nvm-mk" data-k={kind}><span>{lit ? mark : '？'}</span></div>
        <div className="mh-nvm-lab">{lit ? xmasNovelWrap(labelText) : '？？？'}{sub ? <small>{sub}</small> : null}</div>
        {isNow && <span className="mh-nvm-now" data-xmas-novel-map-now>いまここ</span>}
        {canRedo && !isNow && <button type="button" className="mh-nvm-redo" data-xmas-novel-map-redo={n.id} aria-label="この選択の直前から読み直す" onClick={() => { jumpTo({ node: n.id }, `${nodeCh ? `${xmasNovelChapterLabel(nodeCh.ch)} ― ` : ''}${labelText}`); }}><b>↺</b>ここから</button>}
      </div>,
      ...(es.length ? [<div key={`qe-${n.id}`} className="mh-nvm-ends-list">{es.map(endCard)}</div>] : []),
    ];
  };
  // 分かれ道を時刻の順に並べる(時刻が変わる所に小さな時刻)
  const nodeList = (nodes) => { let prev = ''; return nodes.flatMap((n) => { const r = nodeItem(n, prev); if (nodeLit(n) && times[n.scene]) prev = times[n.scene]; return r; }); };
  const chapterCard = (c, tone) => {
    const label = xmasNovelChapterLabel(c.ch) || c.ch.label || '';
    const title = c.ch.past ? (c.ch.title || label) : xmasNovelChapterTitle(script, c.ch, save.read);
    const tm = (XMAS_NOVEL_MAP_TIMES[c.ch.id] || {}).t || '';
    const isNow = now && now.chapter === c.ch.id && !now.node;
    const opened = open.has(c.ch.id);
    const canJump = !!xmasNovelJumpOf(script, save, route, { chapter: c.ch.id }, side);
    const litNodes = c.nodes.filter(nodeLit).length;
    const es = endsOfNodes(c.nodes);
    const tg = todo.groups.find((g) => g.ch && g.ch.id === c.ch.id);
    const left = tg ? tg.list.length : 0;
    return [
      <div key={`ch-${c.ch.id}`} className="mh-nvm-chap" style={{ '--c': tone }} data-xmas-novel-map-chapter={c.ch.id} data-open={opened ? '' : undefined}>
        <button type="button" className="mh-nvm-fold" data-xmas-novel-map-fold={c.ch.id} disabled={!c.nodes.length} onClick={() => toggle(c.ch.id)} aria-expanded={opened}>
          <span className="mh-nvm-chev" aria-hidden="true">{c.nodes.length ? (opened ? '▾' : '▸') : ''}</span>
          <div className="mh-nvm-door">{label}</div>
          <div className="mh-nvm-cname">{tm ? <span className="mh-nvm-ctm">{tm}</span> : null}{xmasNovelWrap(title)}{left > 0 ? <span className="mh-nvm-left" data-xmas-novel-map-left={left}>未読 {left}</span> : null}{c.nodes.length ? <small className="mh-nvm-cnt"><span className="mh-nvm-bar"><i style={{ width: `${Math.round((litNodes / c.nodes.length) * 100)}%` }} /></span>分かれ道 {litNodes}/{c.nodes.length}{dots(es)}</small> : null}</div>
        </button>
        {isNow && <span className="mh-nvm-now" data-xmas-novel-map-now>いまここ</span>}
        {canJump && !isNow && <button type="button" className="mh-nvm-redo" data-xmas-novel-map-jump-chapter={c.ch.id} data-chapter="" aria-label={`${label}のはじめから読み直す`} onClick={() => jumpTo({ chapter: c.ch.id }, `${label}のはじめ`)}><b>↺</b>頭から</button>}
      </div>,
      ...(opened ? [<div key={`in-${c.ch.id}`} className="mh-nvm-in">{nodeList(c.nodes)}</div>] : []),
    ];
  };
  const arcCard = (arc) => {
    const opened = open.has(arc.id);
    const canOpen = arc.nodes.length > 0 || arc.ends.length > 0;
    const es = [...arc.ends, ...endsOfNodes(arc.nodes)];
    return [
      <div key={`arc-${arc.id}`} className="mh-nvm-chap" style={{ '--c': XMAS_NOVEL_MAP_TONE.arc }} data-xmas-novel-map-arc={arc.id} data-open={opened ? '' : undefined}>
        <button type="button" className="mh-nvm-fold" data-xmas-novel-map-fold={arc.id} disabled={!canOpen} onClick={() => toggle(arc.id)} aria-expanded={opened}>
          <span className="mh-nvm-chev" aria-hidden="true">{canOpen ? (opened ? '▾' : '▸') : ''}</span>
          <div className="mh-nvm-door">編</div>
          <div className="mh-nvm-cname">{xmasNovelWrap(arc.title)}{dots(es) ? <small className="mh-nvm-cnt">{dots(es)}</small> : null}</div>
        </button>
        {xmasNovelJumpOf(script, save, route, { arc: arc.id }, side) && <button type="button" className="mh-nvm-redo" data-xmas-novel-map-jump-arc={arc.id} data-chapter="" aria-label="この編へ入る選択の直前から読み直す" onClick={() => jumpTo({ arc: arc.id }, `${arc.title}へ入る所`)}><b>↺</b>入る所から</button>}
      </div>,
      ...(opened ? [<div key={`ain-${arc.id}`} className="mh-nvm-in">{arc.ends.length > 0 && <div className="mh-nvm-ends-list">{arc.ends.map(endCard)}</div>}{nodeList(arc.nodes)}</div>] : []),
    ];
  };
  // 章から分かれた枝(読んだ物だけ)。押すと開く
  const branch = (id, name, tone, count, esAll, body) => {
    const opened = open.has(id);
    return [
      <button type="button" key={`br-${id}`} className="mh-nvm-branch" style={{ '--c': tone }} data-xmas-novel-map-lane={id} data-xmas-novel-map-fold={id} aria-expanded={opened} onClick={() => toggle(id)}>
        <span className="mh-nvm-chev" aria-hidden="true">{opened ? '▾' : '▸'}</span><span className="mh-nvm-brn">↳ {name}{count > 1 ? ` ${count}` : ''}</span>{dots(esAll)}
      </button>,
      ...(opened ? [<div key={`bri-${id}`} className="mh-nvm-brin" style={{ '--c': tone }}>{body()}</div>] : []),
    ];
  };
  const arcsFrom = (chId) => model.arcs.filter((a) => a.fromCh === chId && arcLit(a));
  // 時間の線: 日付が変わる所に日付の札。今いる日には印
  const rail = () => {
    const out = []; let day = ''; let dark = false;
    const nowDay = now ? (XMAS_NOVEL_MAP_TIMES[now.chapter] || {}).day : '';
    const dayPill = (d, id) => { if (d === day) return; day = d; out.push(<div key={`day-${id}`} className="mh-nvm-day" data-xmas-novel-map-day={d} data-now={d === nowDay ? '' : undefined}><span>{d}</span>{d === nowDay ? <em>いまここ</em> : null}</div>); };
    XMAS_NOVEL_MAP_RAIL.forEach((id) => {
      const c = model.chapters[id];
      if (!c) return;
      if (!chLit(c)) { dark = true; return; }
      if (dark) return; // 本筋は、まだの章から先を出さない
      if (id === 'C8') out.push(<div key="lane-true" className="mh-nvm-lane" style={{ '--c': XMAS_NOVEL_MAP_TONE.main }} data-xmas-novel-map-lane="true">真相への道</div>);
      dayPill((XMAS_NOVEL_MAP_TIMES[id] || {}).day || '', id);
      out.push(...chapterCard(c, XMAS_NOVEL_MAP_TONE.main));
      // 第七章から: 当てられなかった道
      if (id === 'C7') {
        const late = ['C10', 'C11'].map((x) => model.chapters[x]).filter((x) => x && chLit(x));
        if (late.length) out.push(...branch('late', '当てられなかった道', XMAS_NOVEL_MAP_TONE.late, 0, late.flatMap((x) => endsOfNodes(x.nodes)), () => late.flatMap((x) => [<div key={`dl-${x.ch.id}`} className="mh-nvm-day" data-small="" data-xmas-novel-map-day={(XMAS_NOVEL_MAP_TIMES[x.ch.id] || {}).day} data-now={now && now.chapter === x.ch.id ? '' : undefined}><span>{(XMAS_NOVEL_MAP_TIMES[x.ch.id] || {}).day}</span></div>, ...chapterCard(x, XMAS_NOVEL_MAP_TONE.late)])));
      }
      const arcs = arcsFrom(id);
      if (arcs.length) out.push(...branch(`arcs-${id}`, 'もしもの話', XMAS_NOVEL_MAP_TONE.arc, arcs.length, arcs.flatMap((a) => [...a.ends, ...endsOfNodes(a.nodes)]), () => arcs.flatMap(arcCard)));
    });
    if (dark) out.push(<div key="lock" className="mh-nvm-lock" data-xmas-novel-map-lock="main">🔒 この先は、まだ読んでいない<small>読み進めると開きます</small></div>);
    return out;
  };

  // まだの結末へ: 分かれる章ごとに、まだの結末の行(どこで分かれるか・開く条件・押すと行き方)
  const [todoOpen, setTodoOpen] = useState(() => { const g = todo.groups.find((x) => x.list.some((t) => !t.locked)) || todo.groups[0]; return new Set(g ? [g.ch.id] : []); });
  const todoToggle = (id) => setTodoOpen((o) => { const n = new Set(o); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const todoRow = (t, chName) => {
    const w = todoWay(t);
    const place0 = typeof xmasNovelEndsPlaceText === 'function' ? xmasNovelEndsPlaceText(script, t.gate, null) : '';
    // 章の名前は見出しにあるので、行では外す(「第一章、食堂のあたりで分かれる」→「食堂のあたり ― 行動の選択」)
    const bg = (place0.match(/、(.+?のあたり)/) || [])[1] || '';
    const inArc = !!(t.gate && t.gate.arc);
    const where = w.node ? `${bg ? `${bg.replace(/のあたり$/, '')}で、` : ''}${nodeProse(w.node)}` : `${bg ? `${bg.replace(/のあたり$/, '')}の、` : ''}まだ読んでいない場面で`;
    const need = t.lines.filter((l) => !l.ok);
    const split = splitOf(t.e);
    return (
      <button type="button" key={t.e} className="mh-nvm-todo" style={{ '--k': t.tone }} data-xmas-novel-map-todo={t.e} data-locked={t.locked ? '' : undefined} onClick={() => openTodo(t)}>
        <span className="mh-nvm-todo-k">{t.label}</span>
        <span className="mh-nvm-todo-p">{xmasNovelWrap(where)}{inArc ? <small className="mh-nvm-todo-s">その先に続く、別の話の中で</small> : null}{split.map((x) => (x.when.length ? <small key={x.g.key} className="mh-nvm-todo-s" data-xmas-novel-map-todo-split={x.total}>{xmasNovelWrap(`⑂ ${x.when.join('/')}`)}</small> : null))}</span>
        {need.length > 0
          ? <span className="mh-nvm-todo-c">封じられた頁 ― 開くには: {need.map((l) => l.text).join('・')}</span>
          : <span className="mh-nvm-todo-go">道しるべを見る</span>}
      </button>
    );
  };
  const todoList = () => (
    <div data-xmas-novel-map-todo-list="">
      <div className="mh-nvm-todo-lead">{unreadAll
        ? `まだ綴じていない結末(未読の頁)が ${unreadAll}。分かれる章ごとに並べています。頁を押すと、どこで分かれ、何が要り、どこから読み直せば着くかが分かります。`
        : '全ての結末を綴じました。'}</div>
      {todo.groups.map((g) => {
        const opened = todoOpen.has(g.ch.id);
        const c = model.chapters[g.ch.id];
        const title = c ? (c.ch.past ? (c.ch.title || '') : xmasNovelChapterTitle(script, c.ch, save.read)) : '';
        const name = typeof xmasNovelEndsChName === 'function' ? xmasNovelEndsChName(g.ch) : (xmasNovelChapterLabel(g.ch) || '');
        const free = g.list.filter((t) => !t.locked).length;
        return (
          <div key={g.ch.id} className="mh-nvm-tg" data-xmas-novel-map-todo-chapter={g.ch.id} data-open={opened ? '' : undefined}>
            <button type="button" className="mh-nvm-tg-h" aria-expanded={opened} onClick={() => todoToggle(g.ch.id)}>
              <span className="mh-nvm-chev" aria-hidden="true">{opened ? '▾' : '▸'}</span>
              <span className="mh-nvm-tg-n">{name}{title ? <small>{xmasNovelWrap(title)}</small> : null}</span>
              <span className="mh-nvm-tg-c"><span className="mh-nvm-left" data-xmas-novel-map-left={g.list.length}>未読の頁 {g.list.length}</span>
                {free < g.list.length ? <small className="mh-nvm-tg-l" data-xmas-novel-map-sealed={g.list.length - free}>{free ? `うち封じられた頁 ${g.list.length - free}` : '全て封じられた頁'}</small> : null}</span>
            </button>
            {opened && <div className="mh-nvm-tg-in">{g.list.map((t) => todoRow(t, name))}</div>}
          </div>
        );
      })}
      {todo.unread > 0 && <div className="mh-nvm-lock" data-xmas-novel-map-todo-unread={todo.unread}>まだ開いていない章の頁 {todo.unread}<small>読み進めると、ここに並びます</small></div>}
      {todo.veiled > 0 && <div className="mh-nvm-lock" data-xmas-novel-map-todo-veiled={todo.veiled}>伏せられた頁 {todo.veiled}<small>真相にたどり着くと、場所が分かります</small></div>}
      <div className="mh-nvm-foot">「封じられた頁」は、栞やほかの結末が要る頁です。そろうと開きます。栞は結末を集めると手に入ります(持っている栞は「綴じた結末」の栞帳)。物語の流れは「時系列」で見られます。</div>
    </div>
  );
  // 行き方の窓: 分かれる所・分かれ道・開く条件・もう少しヒント・読み直す
  const todoSheet = (t) => {
    const w0 = todoWay(t);
    const pw = pickWay && pickWay.jump ? pickWay : null;
    const pwCh = pw && pw.chapter ? model.chapters[pw.chapter] : null;
    const pwGo = !pw ? '' : pw.node ? `${(() => { const c = chOfNode(pw.node); return c ? `${xmasNovelChapterLabel(c.ch)} ― ` : ''; })()}${nodeLabelOf(pw.node)}の直前から`
      : pw.kind === 'arc' && pw.arc ? `${pw.arc.title}へ入る所から` : pwCh ? `${xmasNovelChapterLabel(pwCh.ch)}のはじめから` : w0.go;
    const w = pw ? { ...w0, node: pw.node || w0.node, jump: pw.jump, go: pwGo, filled: !!pw.filled } : w0;
    const place = typeof xmasNovelEndsPlaceText === 'function' ? xmasNovelEndsPlaceText(script, t.gate, null) : '';
    const hint = typeof XMAS_NOVEL_END_HINTS === 'object' ? (XMAS_NOVEL_END_HINTS[t.e] || '') : '';
    const canGo = !t.locked && w.jump && w.jump.cur;
    return (
      <div className="mh-nvm-sheet" onClick={() => setTodoPick(null)}>
        <div className="mh-nvm-panel" data-xmas-novel-map-way={t.e} style={{ '--k': t.tone }} onClick={(ev) => ev.stopPropagation()}>
          <div className="mh-nvm-way-k">{t.label}</div>
          <h3 className="mh-nv-serif">{t.locked ? '封じられた頁への道しるべ' : '未読の頁への道しるべ'}</h3>
          <ol className="mh-nvm-way">
            <li data-step="1"><b>分かれる所</b>{xmasNovelWrap(place)}</li>
            <li data-step="2"><b>分かれるとき</b>{xmasNovelWrap(w.node ? nodeProse(w.node) : 'まだ読んでいない場面で')}{t.gate && t.gate.arc ? <small className="mh-nvm-todo-s">{xmasNovelWrap('その先に続く、別の話の中で')}</small> : null}
              {/* 同じ選択から分かれる結末なら、分かれ方の条件(r1204-034) */}
              {splitOf(t.e).map((x) => (
                <span key={x.g.key} className="mh-nvm-need" data-split="" data-xmas-novel-map-way-split={x.total}>{xmasNovelWrap(`⑂ ${xmasNovelEndsSplitChoiceName(x.g)}から、結末が${x.total}つに分かれます。${x.when.length ? `この頁へは: ${x.when.join('/')}` : ''}`)}</span>
              ))}</li>
            <li data-step="3"><b>開く条件</b>{t.lines.length ? t.lines.map((l) => <span key={l.key} className="mh-nvm-need" data-ok={l.ok ? '' : undefined}>{l.ok ? '✓ ' : '・ '}{l.tone ? <i style={{ '--rb': l.tone }} /> : null}{xmasNovelWrap(l.text)}</span>) : xmasNovelWrap('なし。はじめから行けます')}</li>
          </ol>
          {hint ? (more
            ? <div className="mh-nvm-more" data-xmas-novel-map-more=""><b>もう少しヒント</b>{xmasNovelWrap(hint)}</div>
            : <button type="button" className="mh-nvm-btn" data-sub="" data-xmas-novel-map-more-open="" onClick={() => setMore(true)}>もう少しヒント</button>) : null}
          {canGo
            ? <button type="button" className="mh-nvm-btn" data-main="" data-xmas-novel-map-way-go="" onClick={() => { const c = w.jump.cur; setTodoPick(null); onRedo && onRedo(c); }}>↺ {xmasNovelWrap(w.go)}読み直す</button>
            : <div className="mh-nvm-way-why">{xmasNovelWrap(t.locked ? '封じられた頁です。条件がそろうと、ここから読み直せます' : 'その場面まで、まだ読んでいません。続きを読み進めると着きます')}</div>}
          {canGo && w.filled && <div className="mh-nvm-way-why" data-xmas-novel-map-way-filled="">{xmasNovelWrap('そこまでの出来事は、この頁へ向かう道を通ったときのものに整えて読み始めます')}</div>}
          {canGo && <div className="mh-nvm-way-why">{xmasNovelWrap('いまの続き・手がかり帳・見た結末は消えません。「読み直す前の続きへ戻る」で戻れます')}</div>}
          {/* 案内つきで読む(79-xmas-novel-guide.jsx・2026-12-01): 開く条件がそろっている未読の頁だけ */}
          {!t.locked && onGuide && typeof XmasNovelGuideBox === 'function' && <XmasNovelGuideBox script={script} save={save} endId={t.e} onGuide={(plan) => { setTodoPick(null); onGuide(plan); }} />}
          <button type="button" className="mh-nvm-btn" data-sub="" onClick={() => setTodoPick(null)}>閉じる</button>
        </div>
      </div>
    );
  };

  return (
    <div className="mh-nvm" data-xmas-novel-map onClick={(e) => e.stopPropagation()}>
      <style>{XMAS_NOVEL_MAP_CSS}</style>
      <div className="mh-nvm-head">
        <div className="mh-nvm-top">
          <div className="mh-nvm-ttl"><h2 className="mh-nv-serif">分岐図</h2>
            <div className="mh-nvm-ends" data-xmas-novel-map-count>綴じた結末 {seenCount}/{model.endTotal}</div>
            <button type="button" className="mh-nvm-help-btn" data-xmas-novel-map-help aria-label="印の意味" aria-expanded={help} onClick={() => setHelp((v) => !v)}>？</button>
            <button type="button" className="mh-nvm-x" data-xmas-novel-map-close aria-label="閉じる" onClick={onClose}>✕</button></div>
          <div className="mh-nvm-row" data-views="">
            <button type="button" className="mh-nvm-view" data-xmas-novel-map-view="todo" data-on={view === 'todo' ? '' : undefined} onClick={() => setView('todo')}>未読の頁{unreadAll ? <em>{unreadAll}</em> : null}</button>
            <button type="button" className="mh-nvm-view" data-xmas-novel-map-view="time" data-on={view === 'time' ? '' : undefined} onClick={() => setView('time')}>時系列</button>
          </div>
          {view === 'time' && <div className="mh-nvm-row">
            {XMAS_NOVEL_MAP_SIDES.map((s) => <button type="button" key={s.v} className="mh-nvm-tab" data-xmas-novel-map-side={s.v} data-on={side === s.v ? '' : undefined} onClick={() => setSide(s.v)}>{s.label}</button>)}
            {now && <button type="button" className="mh-nvm-go" data-xmas-novel-map-go-now onClick={goNow}>▼ いまここ</button>}
          </div>}
        </div>
        {route && route.back && <button type="button" className="mh-nvm-back" data-xmas-novel-map-back onClick={onBack}>読み直す前の続きへ戻る</button>}
        {help && (
          <div className="mh-nvm-help" data-xmas-novel-map-legend>
            <div className="mh-nvm-legend"><span>左の線 物語の中の時間(上から下へ)</span><span>↳ その章から分かれた道</span><span>◆ 行動の選択</span><span>① 推理の問い</span><span>✦ 名指し</span><span>□ 寄り道</span><span>● 結末(色は綴じた結末と同じ種類の色。↺ の付いた結末は押すと、分かれる所へ)</span><span>↺ 頭から/ここから/入る所から 読み直す</span><span>▸ 押すと開く</span></div>
            {/* エンドの札の種類の意味(総点検 AT-2611E-377)。中身には触れない */}
            <div className="mh-nvm-kinds" data-xmas-novel-map-kinds><b>強制バッド</b> 選んだその場で、物語が途中で閉じてしまう結末。<b>偽りエンド</b> 解けたように見えて、真相にはたどり着いていない結末。</div>
          </div>
        )}
      </div>
      <div className="mh-nvm-body" ref={bodyRef} data-xmas-novel-map-body="">
        {view === 'todo' && todoList()}
        {view === 'time' && <>
        <div className="mh-nvm-tl" data-xmas-novel-map-timeline="">{rail()}</div>
        {past && pastOpen && model.chapters[past.id] && (
          <div className="mh-nvm-tl" data-past="" data-xmas-novel-map-lane="if">
            <div className="mh-nvm-day" data-xmas-novel-map-day={XMAS_NOVEL_MAP_TIMES.C12.day}><span>{XMAS_NOVEL_MAP_TIMES.C12.day}</span></div>
            {chapterCard(model.chapters[past.id], XMAS_NOVEL_MAP_TONE.past)}
          </div>
        )}
        <div className="mh-nvm-foot">左の線は、物語の中の時間です。章を押すと、中の分かれ道が開きます。「↺ 頭から」で章のはじめから、「↺ ここから」や ↺ の付いた結末で、その選択の直前から読み直せます(手がかり帳・登場人物パネル・選んだ派も、その時のまま)。一発で当てた記録と見たエンドは消えません。</div>
        </>}
      </div>
      {todoPick && todoSheet(todoPick)}
      {pick && pickedSnap && (
        <div className="mh-nvm-sheet" onClick={() => setPick(null)}>
          <div className="mh-nvm-panel" data-xmas-novel-map-sheet={pick.jump.node ? pick.jump.node.id : 'chapter'} onClick={(e) => e.stopPropagation()}>
            <h3 className="mh-nv-serif">{xmasNovelWrap(pick.title)}</h3>
            {pick.q && pick.q.x ? <div className="mh-nvm-q">{xmasNovelWrap(xmasNovelFill(pick.q.x, playerName))}</div> : null}
            <ul>
              <li>・手がかり帳: {(pickedSnap.clues || []).length}個(その時のまま)</li>
              <li>・登場人物パネル・選んだ派も、その時のまま</li>
              {pickLead ? <li data-xmas-novel-map-sheet-lead="">・推理を引っ張る人: {pickLead}(その時のまま)</li> : null}
              {pickSplit ? <li data-xmas-novel-map-sheet-split="">・{xmasNovelWrap('この選択の先の結末は、推理を引っ張る人で変わります')}</li> : null}
              <li>・一発で当てた記録・見たエンドは消えません</li>
            </ul>
            <button type="button" className="mh-nvm-btn" data-main="" data-xmas-novel-map-go onClick={() => { const c = pickedSnap; setPick(null); onRedo && onRedo(c); }}>ここから読み直す</button>
            <button type="button" className="mh-nvm-btn" data-sub="" onClick={() => setPick(null)}>やめる</button>
            <div className="mt-2 text-[13px] font-bold leading-relaxed text-amber-100">いまの続きは残ります。分岐図の「読み直す前の続きへ戻る」で、いつでも戻れます。</div>
          </div>
        </div>
      )}
    </div>
  );
};
