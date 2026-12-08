// ===== モンヒロサクセス 回3(大会・修行・引退・保存枠)の見た目 =====
// 見本 docs/progress/player-raise/mock/v3.css の「回3以降の止め絵」の部品を、回3の画面(.msx .r3)の中だけに効くよう切り出したもの。
// 回2の MSX_CSS(56-monhero-success-css.jsx)はそのまま使い、ここは足りない部品と回3で要った分だけを足す。
const MSX_R3_CSS = `
.msx .r3 .q-say{display:flex;gap:8px;align-items:center;margin-top:5px}
.msx .r3 .q-say img{width:44px;height:44px;border-radius:50%;border:2px solid #fff;background:#fff;object-fit:cover;flex:0 0 auto}
.msx .r3 .q-say p{flex:1;background:#fffdf5;color:#1e1b4b;border-radius:12px;padding:6px 10px;font-size:12px;font-weight:800;line-height:1.45}
.msx .r3 .q-sec{margin-top:6px;padding:6px 8px 7px;border-radius:14px;background:#ffffff0d;border:1px solid #ffffff1f}
.msx .r3 .q-sec h3{font-size:12px;font-weight:900;color:#f9a8d4;margin:0 0 5px;display:flex;align-items:center;gap:6px}
.msx .r3 .q-sec h3 i{font-style:normal;display:inline-flex;width:18px;height:18px;border-radius:50%;background:#f472b6;color:#fff;font-size:11px;align-items:center;justify-content:center}
.msx .r3 .q-sec h3 .tk{margin-left:auto;font-size:10.5px;color:#fed7aa;font-weight:800}
.msx .r3 .q-dest{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
.msx .r3 .q-dest .r3-chip{justify-content:center;text-align:center;min-height:29px;padding:2px 10px}
.msx .r3 .q-sec .v-stg{margin-top:5px}
.msx .r3 .q-note{font-size:11px;color:#cbd5e1;font-weight:700;line-height:1.45;margin-top:4px}
.msx .r3 .q-res{flex:none;display:grid;gap:4px;margin:4px 0}
/* 「修行終わり!」の題字は木の背景に埋もれない(育-188): 暗い下地と濃いふちを敷く。傾きは小さく */
.msx .r3 .v-stamp.ok.msx-qend{color:#fff;-webkit-text-stroke:2px #831843;paint-order:stroke fill;text-shadow:0 3px 0 #831843,0 0 10px rgba(0,0,0,.85);width:max-content;max-width:92%;margin:0 auto;padding:4px 16px 8px;border-radius:14px;background:rgba(2,6,23,.74);transform:rotate(-2deg)}
.msx .r3 .v-stamp.ok.msx-qend small{transform:rotate(2deg)}
.msx .r3 .q-ri{display:grid;grid-template-columns:38px minmax(0,1fr) auto;align-items:center;gap:8px;padding:5px 9px;border-radius:12px;border:2px solid #475569;background:#1e293b}
.msx .r3 .q-ri .ti{width:38px;height:38px;border-radius:8px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#0f172a}.msx .r3 .q-ri .ti svg,.msx .r3 .q-ri .ti img{width:100%;height:100%}
.msx .r3 .q-ri .nm{display:grid;min-width:0}.msx .r3 .q-ri .nm b{font-size:14px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.msx .r3 .q-ri .nm small{font-size:10.5px;font-weight:800;color:#cbd5e1}
.msx .r3 .q-ri .rs{display:grid;justify-items:end;text-align:right}.msx .r3 .q-ri .rs b{font-size:15px;font-weight:900;white-space:nowrap}.msx .r3 .q-ri .rs small{font-size:11px;font-weight:900;color:#fde047;white-space:nowrap}
.msx .r3 .q-ri.hit{border-color:#facc15;background:linear-gradient(90deg,#422006,#713f12);box-shadow:0 0 12px #facc1566}.msx .r3 .q-ri.hit .rs b{color:#fde047;font-size:18px;text-shadow:0 0 8px #f59e0b}
.msx .r3 .q-ri.miss .rs b{color:#cbd5e1}.msx .r3 .q-ri.miss .ti{filter:grayscale(.7) brightness(.8)}
.msx .q-hpng{flex:none;background:#3f1d2b;border-top:1px solid #9f1239;color:#fecdd3;font-size:11px;font-weight:800;line-height:1.4;padding:4px 10px;text-align:center}.msx .q-hpng b{color:#fda4af;font-size:13px}
.msx .v-ft button.go.off,.msx .v-ft button.go:disabled{background:#334155;color:#94a3b8;box-shadow:0 3px 0 #1e293b}
/* 押せない決めるボタンは透けさせず、字を読めるようにする(2026-11-20 r1119-013 ⑥ API 点検。「お別れする(0体)」の字が地とほぼ同じ色だった) */
.msx .v-ft button.go:disabled{opacity:1;color:#cbd5e1}
.msx .r3 .q-note.y{color:#fde047}
.msx .r3 .q-slots{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.msx .r3 .q-slot{min-height:56px;border-radius:12px;padding:5px 8px;border:1px solid #3b3566;background:#0f0c22;font-size:11px;font-weight:800;color:#cbd5e1;display:flex;flex-direction:column;justify-content:center;gap:0;cursor:pointer}
.msx .r3 .q-want.need .q-slot{border-color:#fde04799;color:#fef9c3;background:#0f0c22}
.msx .r3 .q-slot.on{border:2px solid #fde047;background:#fde04718;color:#fff}
.msx .r3 .q-slot small{font-size:10px;color:#cbd5e1}
.msx .r3 .q-slot .n{font-size:13px;font-weight:900;line-height:1.2}
.msx .r3 .q-slot .r{font-size:16px;font-weight:900;color:#fde047;line-height:1.1}
.msx .r3 .q-slot ul{list-style:none;margin:0;padding:0;font-size:9px;line-height:1.25;color:#e2e8f0}
.msx .r3 .q-slot li{display:flex;gap:4px;align-items:center}
.msx .r3 .q-slot li i{font-style:normal;color:#94a3b8;flex:0 0 auto}
.msx .r3 .q-slot li em.no{background:#475569;color:#cbd5e1}
.msx .r3 .q-slot li span{min-width:0;flex:1 1 auto}
.msx .r3 .q-slot li em{white-space:nowrap;flex:0 0 auto;font-style:normal;margin-left:auto;background:#16a34a;color:#fff;border-radius:4px;padding:0 4px;font-size:9px}
.msx .r3 .q-list{flex:1 1 auto;min-height:0;overflow-y:auto}
/* ③は左に技の表・右に詳しさと入れ替えの欄(2026-11-18 あっくん: 一覧は左、タップした技の性能と入れ替えは右)。表のマスはアイコンが見えるよう大きめにし、技名は下の小さい帯に出す */
.msx .r3 .q-twrap{display:flex;flex-direction:row;gap:8px;align-items:flex-start}
.msx .r3 .msx-md-tg.q{grid-template-columns:repeat(4,minmax(0,46px));gap:2px;flex:none;width:auto}
.msx .r3 .msx-md-tg.q .tc.foc{outline:2px solid #fff;outline-offset:-2px}
.msx .r3 .msx-md-tg.q .tgh{padding-top:0;padding-bottom:1px}
.msx .r3 .msx-md-tg.q .tgh.apt{line-height:1.05}
.msx .v-body.r3:has(> .q-say) .v-band{padding:2px 8px 3px;margin-top:3px}
.msx .v-body.r3:has(> .q-say) .v-turn .n b{font-size:22px}
.msx .v-body.r3:has(> .q-say) .v-turn .ph{padding:2px 7px}
.msx .v-body.r3:has(> .q-say) .v-b2{margin-top:3px;gap:3px}
.msx .v-body.r3:has(> .q-say) .v-b3{margin-top:1px;font-size:10px}
.msx .r3 .msx-md-tg.q .tc .tg-nm{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:0 1px 1px;background:rgba(18,12,6,.82);color:#fff;font-size:8.5px;font-weight:800;line-height:1.2;text-align:center;border-radius:0 0 6px 6px;pointer-events:none}
/* 修行の技の升目は全幅にして升を大きく、技の詳しい欄は升目の下へ(2026-11-20 r1119-033 育-63・育-65: 升が約45px・技名 8px で「ローリン/モッチ」と折れていた) */
.msx .r3 .q-twrap{flex-direction:column;align-items:stretch}
.msx .r3 .msx-md-tg.q{grid-template-columns:repeat(4,minmax(0,1fr));width:100%;gap:5px}
.msx .r3 .msx-md-tg.q .tc{width:100%;max-width:76px;justify-self:center}
.msx .r3 .msx-md-tg.q .tc .tg-nm{font-size:10px;line-height:1.2;white-space:nowrap;letter-spacing:-.06em;padding:1px 0 2px} /* 1行で全部出す(「超ローリンモッ/チ」と折れていた) */
.msx .r3 .q-td.side{flex:none;width:auto}
.msx .r3 .msx-md-tg.q .tc .tg-ms{bottom:24px}
.msx .r3 .msx-md-tg.q .tc .g{bottom:24px}
.msx .r3 .q-td{padding:5px 8px;border-radius:10px;background:rgba(15,23,42,.96);border:1px solid #ffffff2b}
.msx .r3 .q-td.in-pop{margin:0 10px 8px}
.msx .r3 .q-td.side{flex:1 1 0;min-width:0}
.msx .r3 .q-td .q-td-nm{margin-bottom:4px}
.msx .r3 .q-td .q-td-nm b{display:block;font-size:13.5px;font-weight:900;color:#fff;line-height:1.25}
.msx .r3 .q-td .q-td-nm em{font-style:normal;font-size:10.5px;font-weight:800;color:#fde047}
.msx .r3 .q-td .q-td-rows{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline}
.msx .r3 .q-td-conds{list-style:none;margin:5px 0 0;padding:4px 0 0;border-top:1px dashed #4a4380;font-size:11px;line-height:1.35;color:#e2e8f0}
.msx .r3 .q-td-conds li{display:flex;gap:5px;align-items:center;padding:1px 0}
.msx .r3 .q-td-conds li i{font-style:normal;color:#94a3b8;flex:0 0 auto;font-size:10.5px}
.msx .r3 .q-td-conds li span{flex:1 1 auto;min-width:0}
.msx .r3 .q-td-conds li em{flex:0 0 auto;font-style:normal;font-size:10.5px;font-weight:900;border-radius:5px;padding:0 5px;background:#475569;color:#cbd5e1}
.msx .r3 .q-td-conds li.ok em{background:#16a34a;color:#fff}
.msx .r3 .q-td .q-td-rows .kv{display:inline-flex;gap:4px;font-size:10px;color:#e2e8f0;font-weight:700}
.msx .r3 .q-td.side .q-td-rows{flex-direction:column;flex-wrap:nowrap;gap:3px;align-items:stretch}
.msx .r3 .q-td.side .q-td-rows .kv{display:flex;flex-wrap:wrap;justify-content:space-between;width:100%;border-bottom:1px dashed #ffffff1f;padding-bottom:2px}
.msx .r3 .q-td.side .q-td-rows .kv .vv{margin-left:auto;text-align:right}
.msx .r3 .q-td-act{display:flex;gap:5px;margin-top:6px}
.msx .r3 .q-td-act button{flex:1 1 0;min-width:0;min-height:30px;border-radius:9px;border:1.5px solid #fde047;background:#3b2f0b;color:#fde047;font-size:11px;font-weight:900;padding:3px 4px;cursor:pointer;text-align:center}
.msx .r3 .q-td-act button.off{border-color:#64748b;background:#1e293b;color:#cbd5e1}
.msx .r3 .q-td-cond{margin-top:6px;font-size:10.5px}
.msx .r3 .q-td .q-lock>div{background:#1e293b;color:#e2e8f0;border:1px solid #475569;padding:4px 6px;flex-wrap:wrap;gap:2px 6px}
.msx .r3 .q-td .q-lock>div span{order:3;flex:1 1 100%}
.msx .r3 .q-td .q-lock>div b{order:2;margin-left:auto}
.msx .r3 .q-slot-nr{display:flex;align-items:baseline;gap:6px;min-width:0}
.msx .r3 .q-slot-nr .n{flex:1;min-width:0}
.msx .r3 .q-slot-nr .r{margin-left:auto}
.msx .r3 .q-note[data-msx-r3-super],.msx .r3 .q-note[data-msx-r3-superwhy]{font-size:9.5px;line-height:1.25;margin-top:3px}
.msx .r3 .q-list>.q-note{font-size:9.5px;line-height:1.25}
.msx .r3 .q-td .q-lock>div.ok{background:#14532d;border-color:#16a34a}
.msx .r3 .q-td .q-lock>div b{color:#fca5a5}.msx .r3 .q-td .q-lock>div.ok b{color:#86efac}
.msx .r3 .q-td .q-lock p{color:#cbd5e1;font-size:10.5px}
.msx .r3 .q-nw{white-space:nowrap}
.msx .r3 .q-pv{margin-top:3px;padding:3px 7px 4px;border-radius:10px;background:rgba(15,23,42,.55);border:1px solid #ffffff1f}
.msx .r3 .q-pv-h{font-size:10px;font-weight:900;color:#fed7aa;margin-bottom:3px}
.msx .r3 .q-pv-sum{font-size:10px;font-weight:900;color:#fde047;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.msx .r3 .q-tgl{display:flex;align-items:center;gap:6px;width:100%;background:none;border:0;padding:0;cursor:pointer;text-align:left;color:inherit}
.msx .r3 .q-tgl{min-height:44px}
.msx .r3 .q-tgl-t{margin-left:auto;font-size:11px;font-weight:800;color:#fbbf24;white-space:nowrap;padding:3px 8px;border-radius:99px;border:1px solid #fbbf2466}
.msx .r3 .q-pv-grid{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px}
.msx .r3 .q-pv-c{font-size:10.5px;font-weight:800;color:#e2e8f0;line-height:1.35;min-width:0}
.msx .r3 .q-pv-r1{display:flex;align-items:center;gap:4px}
.msx .r3 .q-pv-r2{display:flex;align-items:center;gap:1px 4px;flex-wrap:wrap;margin-top:1px}
.msx .r3 .q-pv-k{white-space:nowrap}
.msx .r3 .q-pv-p{display:inline-flex;align-items:center;gap:2px;font-size:9.5px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.msx .r3 .q-pv-p img{width:14px;height:14px;border-radius:50%;background:#fff;object-fit:contain}
.msx .r3 .q-pv-p b{font-size:10px;font-weight:900;color:#fff}
.msx .r3 .q-pv-p.course{color:#fbbf24}.msx .r3 .q-pv-p.course b{color:#fbbf24}
.msx .r3 .q-pv-p small{font-size:8.5px;color:#94a3b8;font-weight:800}
.msx .r3 .q-pv-t{margin-left:auto;font-size:12.5px;font-weight:900;color:#fde047;white-space:nowrap}
.msx .r3 .q-pv-mul{margin-top:4px;font-size:9.5px;font-weight:700;color:#cbd5e1;line-height:1.4}
.msx .r3 .q-pv-mul b{color:#fde047}
.msx .r3 .q-bd{flex:none;margin:4px 0;padding:6px 8px 7px;border-radius:12px;background:rgba(15,23,42,.72);border:1px solid #ffffff2b;display:grid;gap:4px}
.msx .r3 .q-bd-h{font-size:11px;font-weight:900;color:#fed7aa}
.msx .r3 .q-bd-row{display:grid;grid-template-columns:76px minmax(0,1fr) auto;grid-template-areas:"k bar v" "p p p";align-items:center;column-gap:6px;row-gap:3px;background:#0f172ad9;border:1px solid #475569;border-radius:12px;padding:5px 8px}
.msx .r3 .q-bd-k{grid-area:k;font-size:12px;font-weight:900;color:#fff;white-space:nowrap}
.msx .r3 .q-bd-bar{grid-area:bar;position:relative;height:12px;border-radius:99px;background:#1e293b;border:1px solid #64748b;overflow:hidden;display:flex}
.msx .r3 .q-bd-bar i{display:block;height:100%;box-shadow:inset -1px 0 0 #0006}
.msx .r3 .q-bd-v{grid-area:v;text-align:right;white-space:nowrap;font-weight:900;color:#fff;font-size:12px}
.msx .r3 .q-bd-v small{font-size:10.5px;color:#cbd5e1}
.msx .r3 .q-bd-v b{font-size:15px;color:#fde047}
.msx .r3 .q-bd-v em{font-style:normal;font-size:11px;color:#86efac;margin-left:4px}
.msx .r3 .q-bd-parts{grid-area:p;display:flex;flex-wrap:wrap;gap:4px}
.msx .r3 .q-bd-p{display:inline-flex;align-items:center;gap:3px;padding:1px 6px 1px 2px;border-radius:99px;background:#1e293b;border:1.5px solid #475569;font-size:10px;font-weight:800;color:#cbd5e1;white-space:nowrap}
.msx .r3 .q-bd-p img{width:20px;height:20px;border-radius:50%;background:#fff;object-fit:contain}
.msx .r3 .q-bd-p em{font-style:normal;font-size:14px;width:20px;text-align:center}
.msx .r3 .q-bd-p b{font-size:12px;font-weight:900;color:#fff}
.msx .r3 .q-bd-p.course{border-color:#f59e0b}.msx .r3 .q-bd-p.course b{color:#fbbf24}
.msx .r3 .q-bd-p small{font-size:9px;color:#94a3b8;font-weight:800}
.msx .r3 .q-bd-p.none{border-style:dashed;color:#94a3b8}
.msx .r3 .q-bd-mul{font-size:10px;font-weight:700;color:#cbd5e1;line-height:1.45}
.msx .r3 .q-bd-mul b{color:#fde047}
.msx .r3 .q-say{margin-top:3px}
.msx .r3 .q-say img{width:30px;height:30px}
.msx .r3 .q-say p{padding:2px 8px;font-size:11px;line-height:1.25}
.msx .r3 .q-sec{margin-top:3px;padding:4px 8px 4px}
.msx .r3 .q-sec h3{margin-bottom:2px}
.msx .r3 .q-sec .v-stg{margin-top:4px}
.msx .r3 .q-sec .v-stg div{padding:0 3px;font-size:10px}
.msx .r3 .q-sec .v-stg div small{font-size:9px}
.msx .r3 .q-slot{min-height:36px;padding:3px 6px}
.msx .r3 .q-td .q-td-rows .kv b{color:#94a3b8;font-weight:800}
.msx .r3 .q-td .q-td-rows .kv .gd{color:#fde68a;font-weight:900}
.msx .r3 .q-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
.msx .r3 .q-col{display:flex;flex-direction:column;gap:5px;min-width:0}
.msx .r3 .q-col h4{text-align:center;font-size:12px;font-weight:900;padding:2px 0;margin:0;border-radius:8px;background:#ffffff1a}
.msx .r3 .q-card{border-radius:10px;padding:5px 3px;text-align:center;font-size:10.5px;font-weight:800;line-height:1.25;background:#ffffff10;border:1px solid #ffffff22;color:#fff;min-height:52px;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;min-width:0}
/* 修行の「覚えられる技」は詳細の技の升目と同じ部品(MsxTechGrid)。状態は升の枠で出す: 覚えられる=緑・選んだ=金・覚えた=済・🔒=暗い */
.msx .msx-md-tg.q{grid-template-columns:repeat(4,minmax(0,64px));gap:5px;margin:2px auto 0}
.msx .msx-md-tg.q .tc.ok{box-shadow:0 0 0 2px #22c55e,0 0 8px #22c55e88}
.msx .msx-md-tg.q .tc.sel{box-shadow:0 0 0 3px #fde047,0 0 12px #fde047aa;transform:translateY(-1px)}
.msx .msx-md-tg.q .tc.lock .ti{filter:brightness(.5) saturate(.55)}
.msx .msx-md-tg.q .tc .qb{position:absolute;right:2px;bottom:2px;min-width:22px;padding:0 3px;border-radius:5px;background:rgba(18,12,6,.86);color:#fff;font-size:10px;font-weight:900;line-height:13px;height:13px;text-align:center;z-index:2}
.msx .msx-md-tg.q .tc.ok .qb{background:#16a34a}.msx .msx-md-tg.q .tc.sel .qb{background:#ca8a04;color:#fff}.msx .msx-md-tg.q .tc.got:not(.ok):not(.sel) .qb{background:#334155;color:#cbd5e1}
.msx .r3 .q-card .nm{font-size:10px;letter-spacing:-.02em;text-wrap:balance}
.msx .r3 .q-card .rk{font-size:9px;color:#cbd5e1}
.msx .r3 .q-card .p{font-size:15px;font-weight:900;color:#86efac}
.msx .r3 .q-card .p.g{font-size:10.5px;color:#cbd5e1}
.msx .r3 .q-card.ok{background:#16a34a2e;border-color:#4ade80}
.msx .r3 .q-card.sel{background:#fde04722;border:2px solid #fde047}.msx .r3 .q-card.sel .p{color:#fde047}
.msx .r3 .q-card.got{opacity:.55}
.msx .r3 .q-card.lock{background:#0f0b2299;border-color:#ffffff1a;color:#94a3b8}
.msx .r3 .q-card .lk{font-size:9px;color:#fca5a5;line-height:1.2;overflow-wrap:anywhere}
.msx .q-lock{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:800}
.msx .q-lock>div{display:flex;gap:6px;align-items:center;background:#fee2e2;border-radius:8px;padding:5px 7px}
.msx .q-lock>div.ok{background:#dcfce7}
.msx .q-lock>div i{font-style:normal;color:#64748b;font-size:10.5px;flex:0 0 auto}
.msx .q-lock>div span{flex:1}
.msx .q-lock>div b{font-size:10.5px;color:#b91c1c}.msx .q-lock>div.ok b{color:#15803d}
.msx .q-lock p{font-size:11px;color:#475569;margin:2px 0}
.msx .r3 .v-cups.one{flex:0 0 auto!important;overflow:visible}
.msx.land .r3 .q-list{grid-column:1;grid-row:1/-1;margin-top:5px}
.msx.land .v-body>.msx-cupin{grid-column:1/-1;grid-row:1/-1}
.msx .r3 .v-brh{display:grid;grid-template-columns:1.5fr 1fr 1fr .8fr;gap:5px;margin-top:6px;font-size:9.5px;font-weight:900;color:#cbd5e1;text-align:center}
.msx .r3 .v-brk{display:grid;grid-template-columns:1.5fr 1fr 1fr .8fr;grid-template-rows:repeat(8,minmax(0,1fr));gap:4px 5px;flex:1 1 0;min-height:0;margin-top:3px}
.msx .r3 .v-bc{position:relative;display:flex;align-items:center;gap:5px;background:#1e1a36;border:1.5px solid #475569;border-radius:11px;padding:2px 6px;min-width:0}
.msx .r3 .v-bc>img{height:24px;width:24px;object-fit:contain;flex:none}
.msx .r3 .v-bc div{min-width:0;line-height:1.15}
.msx .r3 .v-bc b{display:block;font-size:11px;white-space:nowrap}
.msx .r3 .v-bc small{font-size:8.5px;color:#cbd5e1;font-weight:800}
.msx .r3 .v-bc.me{border-color:#fde047;background:#3b2f0b;box-shadow:0 0 9px #fde04777}
.msx .r3 .v-bc.rv{border-color:#f87171;background:linear-gradient(90deg,#3b1220,#1e1a36)}
.msx .r3 .v-bc.ch{border-color:#fbbf24;background:linear-gradient(90deg,#3b2f0b,#1e1a36)}
.msx .r3 .v-bc .mk{position:absolute;right:3px;top:-7px;border-radius:99px;font-size:8.5px;font-weight:900;line-height:1.5;padding:0 6px 0 1px;white-space:nowrap;display:flex;align-items:center;gap:2px}
.msx .r3 .v-bc .mk.rv{background:linear-gradient(90deg,#ef4444,#fb923c)}
.msx .r3 .v-bc .mk.rv img{width:15px;height:15px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:1px solid #fff}
.msx .r3 .v-bc .mk.ch{background:#92400e;border:1px solid #fde047;padding:0 6px;color:#fde047}
.msx .r3 .v-bs{display:flex;flex-direction:column;align-items:center;justify-content:center;border:1.5px dashed #64748b;border-radius:11px;font-size:11px;font-weight:900;color:#94a3b8;background:#13102b}
.msx .r3 .v-bs.me{border:1.5px solid #fde047;color:#fde047;background:#3b2f0b}
.msx .r3 .v-bs.win{font-size:24px;border-color:#fde047;color:#fde047;line-height:1.1}
.msx .r3 .v-bs small{font-size:9px;color:#cbd5e1;font-weight:800;text-align:center}
.msx .r3 .v-bleg{display:flex;flex-direction:column;gap:2px;font-size:9px;font-weight:800;color:#cbd5e1;margin-top:5px}
.msx .r3 .v-bleg b{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:4px}
.msx .r3 .v-bleg .rvd{background:#ef4444}
.msx .r3 .v-bleg .chd{background:#fbbf24}
.msx .r3 .v-rvw{position:absolute;left:8px;right:8px;bottom:8px;background:#3b1220ee;border:1.5px solid #f87171;border-radius:99px;padding:3px 10px 3px 4px;font-size:11px;font-weight:900;display:flex;align-items:center;gap:6px;white-space:nowrap}
.msx .r3 .v-rvw img{width:22px;height:22px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:1.5px solid #fff}
.msx .r3 .v-rvw b{margin-left:auto;background:#3b2f0b;border:1px solid #fde047;color:#fde047;border-radius:99px;padding:0 7px;font-size:9px}
.msx .r3 .v-trophy{position:absolute;right:8%;bottom:30%;font-size:44px;filter:drop-shadow(0 4px 6px #000a)}
.msx .r3 .v-prz{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.msx .r3 .v-prz>div{position:relative;display:flex;align-items:center;gap:8px;background:#1e1a36;border:1.5px solid #475569;border-radius:12px;padding:5px 9px;font-size:12px;font-weight:900}
.msx .r3 .v-prz .e{font-size:20px;width:26px;text-align:center;flex:none}
.msx .r3 .v-prz b{flex:none;width:76px}
.msx .r3 .v-prz .t{flex:1;color:#e2e8f0;font-weight:800;font-size:11px;white-space:nowrap;overflow:hidden}
.msx .r3 .v-prz .new{border-color:#fde047;background:#3b2f0b;box-shadow:0 0 10px #fde04766}
.msx .r3 .v-prz i{font-style:normal;background:#ef4444;border-radius:99px;font-size:9px;padding:0 6px}
.msx .r3 .v-gl{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:6px;text-align:center}
.msx .r3 .v-gl div{background:#13102b;border:1.5px solid #475569;border-radius:12px;padding:5px 2px;opacity:.7}
.msx .r3 .v-gl b{display:block;font-size:24px;line-height:1.1;color:#cbd5e1}
.msx .r3 .v-gl small{font-size:9px;color:#94a3b8;font-weight:800}
.msx .r3 .v-gl .ok{opacity:1;border-color:#64748b}
.msx .r3 .v-gl .now{opacity:1;border-color:#fde047;background:#3b2f0b;box-shadow:0 0 12px #fde04788}
.msx .r3 .v-gl .now b{color:#f472b6;-webkit-text-stroke:1px #fff}
.msx .r3 .v-pq{display:flex;gap:5px;align-items:center;margin-top:7px;font-size:10px;font-weight:900;color:#cbd5e1}
.msx .r3 .v-pq i{font-style:normal;background:#1e1a36;border:1.5px solid #64748b;border-radius:99px;padding:3px 9px;color:#fff}
.msx .r3 .v-pq i.on{border-color:#fde047;background:#3b2f0b;color:#fde047}
.msx .r3 .v-pa{display:flex;flex-direction:column;gap:5px;margin-top:7px}
.msx .r3 .v-pa>div{display:grid;grid-template-columns:96px 38px 38px 1fr;gap:5px;align-items:center;background:#1e1a36;border:1.5px solid #475569;border-radius:12px;padding:4px 8px;font-size:11.5px;font-weight:900}
.msx .r3 .v-pa .v0{color:#cbd5e1;text-align:right}
.msx .r3 .v-pa .ad{color:#86efac}
.msx .r3 .v-pa .st{display:flex;align-items:center;justify-content:flex-end;gap:5px}
.msx .r3 .v-pa .st i{font-style:normal;width:22px;height:22px;border-radius:50%;background:#334155;text-align:center;line-height:22px}
.msx .r3 .v-pa .st b{min-width:16px;text-align:center;color:#fde047}
.msx .r3 .v-pa .cs{display:none}
.msx .r3 .v-tabs{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:6px}
.msx .r3 .v-tabs span{text-align:center;background:#1e1a36;border:1.5px solid #475569;border-radius:99px;padding:5px;font-size:12.5px;font-weight:900;color:#cbd5e1}
.msx .r3 .v-tabs .on{border-color:#fde047;background:#3b2f0b;color:#fde047}
.msx .r3 .v-rsel{margin-top:5px;font-size:11px;font-weight:800;color:#cbd5e1}
.msx .r3 .v-lines{display:flex;gap:4px;margin-top:5px;overflow:hidden}
.msx .r3 .v-lines i{font-style:normal;flex:none;background:#1e1a36;border:1.5px solid #475569;border-radius:99px;padding:2px 8px;font-size:10px;font-weight:900;color:#cbd5e1;white-space:nowrap}
.msx .r3 .v-lines i.on{border-color:#fde047;color:#fde047;background:#3b2f0b}
.msx .r3 .v-rl{display:flex;flex-direction:column;gap:3px;margin-top:5px;flex:1 1 0;min-height:0;overflow:hidden}
.msx .r3 .v-rr,.msx .r3 .v-rme{background:#1e1a36;border:1.5px solid #475569;border-radius:12px;padding:3px 8px}
.msx .r3 .v-rr .r1,.msx .r3 .v-rme{display:flex;align-items:center;gap:6px;min-width:0}
.msx .r3 .v-rr .no,.msx .r3 .v-rme .no{flex:none;width:22px;text-align:center;font-size:14px;font-weight:900;color:#cbd5e1}
.msx .r3 .v-rr.top .no{color:#fde047}
.msx .r3 .v-rr .im,.msx .r3 .v-rme .im{flex:none;width:30px;height:30px}
.msx .r3 .v-rr .im img,.msx .r3 .v-rme .im img{width:30px;height:30px;object-fit:contain}
.msx .r3 .v-rr .nm,.msx .r3 .v-rme .nm{flex:1;min-width:0;line-height:1.2}
.msx .r3 .v-rr .nm b,.msx .r3 .v-rme .nm b{display:block;font-size:12px;white-space:nowrap}
.msx .r3 .v-rr .nm small,.msx .r3 .v-rme .nm small{font-size:9px;color:#cbd5e1;font-weight:800;white-space:nowrap}
.msx .r3 .v-rr .gd,.msx .r3 .v-rme .gd{flex:none}
.msx .r3 .v-rr .pw,.msx .r3 .v-rme .pw{flex:none;width:56px;text-align:right;font-size:12.5px;font-weight:900;color:#fde047}
.msx .r3 .v-rr.open{border-color:#fde047;background:#3b2f0b}
.msx .r3 .v-rr .r2{display:grid;grid-template-columns:repeat(6,1fr);gap:3px;margin-top:3px;text-align:center}
.msx .r3 .v-rr .r2 span{background:#0f172a;border-radius:8px;padding:2px 0}
.msx .r3 .v-rr .r2 small{display:block;font-size:7.5px;color:#cbd5e1;font-weight:800;white-space:nowrap}
.msx .r3 .v-rr .r2 b{font-size:11px}
.msx .r3 .v-rme{margin-top:5px;border-color:#f472b6;background:#3b1236}
.msx .r3 .v-lives{position:absolute;left:0;right:0;bottom:8px;display:flex;justify-content:center;align-items:center;gap:6px;font-size:11px;font-weight:900;color:#cbd5e1}
.msx .r3 .v-lives i{width:14px;height:14px;border-radius:50%;border:2px solid #64748b;background:#1e293b}
.msx .r3 .v-itemfx{position:absolute;right:8px;bottom:8px;display:flex;align-items:center;gap:6px;background:#0f0d24ee;border:1.5px solid #fde047;border-radius:12px;padding:4px 8px;font-size:10px;font-weight:900;line-height:1.3;box-shadow:0 0 14px #fde04788}
.msx .r3 .v-itemfx svg{width:30px;height:30px;flex:none}
.msx .r3 .v-itemfx.lp{bottom:auto;top:8px;left:8px;right:auto}
.msx .r3 .v-ix.lp{border-color:#fde047}
.msx .r3 .v-ix.lp .pr i.on{background:#fde047;box-shadow:0 0 5px #fde047}
.msx .r3 .v-bk1{position:relative;height:54px;flex:none;margin-top:6px;border-radius:12px 12px 0 0;overflow:hidden}
.msx .r3 .v-bk1 .bg{width:100%;height:100%;object-fit:cover;filter:brightness(.55)}
.msx .r3 .v-bk1 .tt{position:absolute;left:0;right:0;bottom:0;background:#6b4f2aee;text-align:center;font-size:12px;font-weight:900;padding:2px;letter-spacing:.1em}
.msx .r3 .v-bkc{display:flex;gap:0;background:linear-gradient(180deg,#efe3c4,#e0d0a4);border-radius:0 0 12px 12px;padding:6px 6px 6px 8px;color:#3b2a14;flex:none}
.msx .r3 .v-bkc .rows{flex:1;min-width:0}
.msx .r3 .v-bkc .rt{position:relative;width:104px;flex:none;display:flex}
.msx .r3 .v-br{display:flex;align-items:center;gap:5px;height:34px;box-sizing:border-box;padding:2px 0;min-width:0}
.msx .r3 .v-br .no{flex:none;width:20px;height:20px;border-radius:5px;background:#fef3c7;border:1.5px solid #b45309;text-align:center;line-height:17px;font-size:12px;font-weight:900;color:#92400e}
.msx .r3 .v-br .nm{flex:1;min-width:0;height:24px;border-radius:99px 0 0 99px;background:#fffdf5;border:1px solid #d6c79a;padding:0 8px;display:flex;align-items:center;gap:5px;font-size:12.5px;font-weight:900;white-space:nowrap;overflow:hidden}
.msx .r3 .v-br .mk{font-style:normal;font-size:8.5px;border-radius:99px;padding:0 6px;line-height:1.6;color:#fff}
.msx .r3 .v-br .mk.ch{background:#92400e;color:#fde047}
.msx .r3 .v-br .mk.rv{background:#ef4444}
.msx .r3 .v-br .mk.me{background:#ca8a04}
.msx .r3 .v-br .cn{flex:none;width:12px;height:3px;background:#ef4444;margin-right:-5px}
.msx .r3 .v-br .fc2{flex:none;width:30px;height:30px;border-radius:50%;background:#fffdf5;border:2px solid #b8a674;display:flex;align-items:center;justify-content:center;overflow:hidden}
.msx .r3 .v-br .fc2 img{width:26px;height:26px;object-fit:contain}
.msx .r3 .v-br.me .nm,.msx .r3 .v-br.rv .nm{border-color:#f59e0b}
.msx .r3 .v-br.me .nm{background:#ffe9a8}
.msx .r3 .v-br.rv .nm{background:#ffd9d4}
.msx .r3 .v-br.ch .nm{background:#fff0c2}
.msx .r3 .v-br.mine .fc2{border-color:#ef4444;box-shadow:0 0 0 2px #fde04799}
.msx .r3 .v-brl{position:absolute;left:0;top:0;width:64px;height:100%}
.msx .r3 .v-bkc .win{position:absolute;right:0;top:50%;transform:translateY(-50%);width:46px;height:60px;border-radius:7px;background:linear-gradient(180deg,#7f1d1d,#450a0a);border:2px solid #fbbf24;color:#fde047;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:20px;line-height:1.1}
.msx .r3 .v-bkc .win b{font-size:10px;letter-spacing:.05em}
.msx .r3 .v-bnt{margin-top:5px;font-size:10.5px;font-weight:800;color:#e2e8f0;line-height:1.4}
.msx .r3 .v-bnt b{color:#fde047}
.msx .r3 .v-bnt span{display:block;font-size:9.5px;color:#94a3b8}
.msx .r3 .v-ann{display:flex;gap:8px;align-items:stretch;margin-top:6px;background:linear-gradient(180deg,#f7ecc8,#e8d9a8);border:2px solid #b8a674;border-radius:12px;padding:6px 8px;color:#3b2a14;flex:none;align-items:center}
.msx .r3 .v-ann .pic{position:relative;flex:none;width:64px}
.msx .r3 .v-ann .pic img{width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #b8a674;background:#fff}
.msx .r3 .v-ann .pic span{position:absolute;left:0;right:0;bottom:-2px;text-align:center;background:#a67c3c;color:#fff;font-size:10px;font-weight:900;border-radius:5px}
.msx .r3 .v-ann .tx{flex:1;font-size:12.5px;font-weight:800;line-height:1.55;align-self:center}
.msx .r3 .v-ann .tx b{color:#b45309}
.msx .r3 .v-br{transition:opacity .5s}.msx .r3 .v-br.out{opacity:.38}
.msx .r3 .v-brl .bs{fill:none;stroke:#a89a78;stroke-width:2;stroke-linecap:round}
.msx .r3 .v-brl .wl{fill:none;stroke:#ef4444;stroke-width:3.2;stroke-linecap:round;stroke-dasharray:1;stroke-dashoffset:1;animation:msxBkD .7s ease-out forwards}
@keyframes msxBkD{to{stroke-dashoffset:0}}
.msx .r3 .v-ann{position:relative}.msx .r3 .v-ann .sk{position:absolute;right:8px;bottom:4px;border:0;border-radius:99px;background:#a67c3c;color:#fff;font-size:10px;font-weight:900;padding:2px 9px}
.msx .r3 .v-bcs{position:relative;height:150px;flex:none;margin-top:6px;border-radius:14px;overflow:hidden;border:1.5px solid #64748b}
.msx .r3 .v-bcs .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.msx .r3 .v-bcs .sh{position:absolute;inset:0;background:linear-gradient(180deg,#0f0d2488,#0f0d2400 40%,#0f0d24aa)}
.msx .r3 .v-bcs .ttl{position:absolute;left:30%;right:30%;top:0;background:#6b4f2aee;border-radius:0 0 10px 10px;text-align:center;font-size:10.5px;font-weight:900;padding:1px 0}
.msx .r3 .v-bcs .ml,.msx .r3 .v-bcs .mr{position:absolute;bottom:26px;height:96px;object-fit:contain;filter:drop-shadow(0 6px 4px #0009)}
.msx .r3 .v-bcs .ml{left:10%}
.msx .r3 .v-bcs .mr{right:10%;transform:scaleX(-1)}
.msx .r3 .v-bcs .vsw{position:absolute;left:50%;bottom:34px;transform:translateX(-50%);font-size:34px;font-weight:900;font-style:italic;color:#e2e8f0;-webkit-text-stroke:2px #334155;text-shadow:0 3px 0 #1e293b}
.msx .r3 .v-bcs .nb{position:absolute;bottom:0;height:24px;display:flex;align-items:center;gap:6px;background:#1e1a36e6;padding:0 8px;font-size:11.5px;font-weight:900;white-space:nowrap}
.msx .r3 .v-bcs .nb small{font-size:10px;color:#fde047;display:flex;align-items:center;gap:3px}
.msx .r3 .v-bcs .nb.l{left:0;border-radius:0 12px 0 0;width:47%}
.msx .r3 .v-bcs .nb.r{right:0;border-radius:12px 0 0 0;width:47%;justify-content:flex-end}
.msx .r3 .v-tabs.t3{grid-template-columns:repeat(3,1fr)}
.msx .r3 .v-tabs.t3 span{padding:4px 2px;font-size:12px;border-radius:99px}
.msx .r3 .v-szr{display:grid;grid-template-columns:1fr auto 1fr;gap:6px;text-align:center;font-size:11.5px;font-weight:900}
.msx .r3 .v-szr span{color:#cbd5e1;font-size:10px}
.msx .r3 .v-hint{display:flex;align-items:center;gap:7px;margin-top:5px;font-size:11px;font-weight:800;line-height:1.35}
.msx .r3 .v-hint img{width:30px;height:30px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:1.5px solid #f9a8d4;flex:none}
.msx .r3 .v-hint em{font-style:normal;color:#f9a8d4}
.msx .r3{gap:0}
.msx .v-body.r3{overflow-y:auto;-webkit-overflow-scrolling:touch}
.msx .r3 .v-rm3>button.re{background:linear-gradient(160deg,#f59e0b,#b45309);border-color:#fde68a}
.msx .r3 .v-rm3>button.nj{background:linear-gradient(120deg,#be185d,#7c3aed 55%,#2563eb);border-color:#fbcfe8}
.msx .r3 .r3-bar{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}
.msx .r3 .r3-chip{flex:1 1 auto;min-height:36px;border-radius:99px;background:#1e1a36;border:1.5px solid #475569;color:#cbd5e1;font-size:11.5px;font-weight:900;padding:4px 10px;white-space:nowrap}
.msx .r3 .r3-chip.on{border-color:#fde047;background:#3b2f0b;color:#fde047}
.msx .r3 .r3-chip:disabled{opacity:.4}
.msx .r3-chip{text-align:center} /* .msx button の text-align:inherit に負けて左へ寄るのを止める(札・タブは中央) */
.msx .r3 .v-cup{cursor:pointer;text-align:left;width:100%;font:inherit;color:inherit}
.msx .r3 .v-cup.ng{cursor:default}
.msx .r3 .v-pa button:not(.chip){width:26px;height:26px;border-radius:50%;background:#334155;color:#fff;font-weight:900;border:0}
.msx .r3 .v-pa button:disabled{opacity:.35}
.msx .r3 .v-a{cursor:pointer}.msx .r3 .v-a .lv span{cursor:pointer}
.msx .r3 .r3-watch{position:relative;margin-top:6px}
/* 縦画面: 並びは 相手の札→対戦の場→自分の札→操作(従来どおり)。包み(r3-watch-side)は見た目に出ない */
.msx .r3 .r3-watch{display:flex;flex-direction:column}
.msx .r3 .r3-watch .r3-watch-side{display:contents}
.msx .r3 .r3-watch .ambw-card[data-ambw-panel="B"]{order:1}
.msx .r3 .r3-watch .ambw-ring{order:2;height:200px}
.msx .r3 .r3-watch .ambw-card[data-ambw-panel="A"]{order:3}
.msx .r3 .r3-watch .ambw-ctl{order:4}
/* 横画面: 左に対戦の場を固定し、右の HP・技・操作だけをスクロールさせる(2026-11-16 UI改修) */
.msx.land .r3 .r3-watch{display:grid;grid-template-columns:minmax(0,44%) 1fr;grid-template-areas:"ring side";column-gap:8px;flex:1;min-height:0}
.msx.land .r3 .r3-watch .ambw-ring{grid-area:ring;height:100%}
.msx.land .r3 .r3-watch .r3-watch-side{grid-area:side;display:flex;flex-direction:column;gap:6px;overflow-y:auto;min-height:0}
.msx .r3 .r3-res{text-align:center;font-size:12px;font-weight:900;color:#cbd5e1;margin-top:6px}
.msx .r3 .r3-box{display:flex;flex-direction:column;gap:5px;margin-top:6px}
.msx .r3 .r3-bm{display:flex;align-items:center;gap:8px;background:#1e1a36;border:1.5px solid #475569;border-radius:12px;padding:5px 9px;text-align:left;color:#fff;font:inherit}
.msx .r3 .r3-bm img{width:38px;height:38px;object-fit:contain;flex:none}
.msx .r3 .r3-bm .nm{flex:1;min-width:0;line-height:1.25}.msx .r3 .r3-bm .nm b{display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.msx .r3 .r3-bm .nm small{font-size:10px;color:#cbd5e1}
.msx .r3 .r3-bm .pw{flex:none;font-size:12px;color:#fde047;font-weight:900}
.msx .r3 .r3-bm.on{border-color:#fde047;background:#3b2f0b}
.msx .r3 .r3-ttl{font-size:10px;color:#94a3b8;margin-top:6px}
.msx .r3 .v-rm3>button{display:flex;align-items:center;gap:8px;border:1.5px solid #64748b;border-bottom-width:3px;border-radius:13px;padding:6px 9px;font-size:12.5px;font-weight:900;line-height:1.3;min-width:0;text-align:left;color:#fff;font-family:inherit;width:100%}
.msx .r3 .v-rm3>button.gv{background:#1e293b;display:block;text-align:center;padding:5px;font-size:11.5px;color:#cbd5e1}
.msx .r3 .v-ml{color:#fff;font-family:inherit}
/* ごはん9種(2026-11-13 社長)。3列×3段に収める */
.msx .r3 .v-meal .ms{gap:4px}.msx .r3 .v-ml{padding:4px 2px}.msx .r3 .v-ml .e{font-size:20px}.msx .r3 .v-ml b{font-size:10.5px;overflow:hidden;text-overflow:clip}.msx .r3 .v-ml .g{font-size:10.5px}.msx .r3 .v-ml small{font-size:10px;line-height:1.25}
.msx .r3 .v-ml.sel{border-color:#fde047;background:#3b2f0b;box-shadow:0 0 10px #fde04788}
/* 最終の評価(育成グレード)。参考 v4 180〜186秒: モンスターを場面いっぱい・大きな印・総合力を真ん中・次のグレードまでの棒 */
.msx .r3-grade{min-height:300px}
.msx .r3-gaura{position:absolute;left:50%;top:14%;width:90%;height:62%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse at 50% 50%,rgba(253,224,71,.45),rgba(244,114,182,.22) 45%,transparent 70%);animation:msxR3GAura 1.4s ease-in-out infinite alternate;pointer-events:none}
.msx .r3-grade .r3-gttl{position:absolute;left:0;right:0;top:3%;z-index:4;text-align:center;font-size:30px;font-weight:900;letter-spacing:.08em;color:#fde047;-webkit-text-stroke:2px #7c2d12;paint-order:stroke fill;text-shadow:0 3px 0 #7c2d12,0 0 16px #fb923c88}
.msx .r3-medal{position:absolute;left:50%;top:40%;z-index:4;width:150px;height:150px;margin-left:-75px;margin-top:-75px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f0abfc,#a21caf 62%,#701a75);border:5px solid #fde68a;box-shadow:0 0 0 3px #7c2d12,0 0 30px #f472b6,0 8px 0 #3b0764;display:flex;align-items:center;justify-content:center}
.msx .r3-medal b{font-size:84px;font-weight:900;line-height:1;color:#fff;-webkit-text-stroke:2px #581c87;paint-order:stroke fill;text-shadow:0 4px 0 #3b0764;margin-top:-14px}
.msx .r3-medal b sup{font-size:38%;vertical-align:top;position:relative;top:-4px;margin-left:1px}
.msx .r3-medal span{position:absolute;left:-26px;right:-26px;bottom:6px;text-align:center;font-size:20px;font-weight:900;letter-spacing:.08em;color:#fff;background:linear-gradient(180deg,#e11d48,#9f1239);border:2px solid #fde68a;border-radius:6px;padding:1px 0;box-shadow:0 3px 0 #4c0519}
.msx .r3-gcard{position:absolute;left:10px;right:10px;bottom:10px;z-index:4;background:#0f0d24e6;border:1.5px solid #fde047;border-radius:14px;padding:6px 12px 8px}
.msx .r3-gcard .v-num>b{font-size:32px}
.msx .r3-gbar{display:flex;align-items:center;gap:8px;margin-top:4px}
.msx .r3-gbar .g{flex:none;width:52px;text-align:center;line-height:1.1}
.msx .r3-gbar .g b{display:block;font-size:15px;font-weight:900;color:#f0abfc}.msx .r3-gbar .g.nx b{color:#fda4af}
.msx .r3-gbar .g small{display:block;font-size:10px;color:#cbd5e1;font-variant-numeric:tabular-nums}
.msx .r3-gbar u{flex:1;height:10px;border-radius:6px;background:#334155;overflow:hidden;text-decoration:none}
.msx .r3-gbar u i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#fde047);box-shadow:0 0 8px #fde047}
.msx .r3-gnx{text-align:center;font-size:11px;font-weight:800;color:#e2e8f0;margin-top:3px}.msx .r3-gnx b{color:#fde047}
@keyframes msxR3GAura{from{opacity:.6;transform:translateX(-50%) scale(.96)}to{opacity:1;transform:translateX(-50%) scale(1.04)}}
.msx .r3-mscene{min-height:170px}
.msx .v-rec .nw{white-space:nowrap}
.msx .r3-mtag{position:absolute;left:10px;top:10px;z-index:3;font-size:11px;font-weight:900;color:#fde047;background:#0f0d24d0;border:1px solid #fde04766;border-radius:99px;padding:2px 10px}
.msx .r3-msum{position:absolute;right:10px;top:50%;transform:translateY(-50%);z-index:3;width:44%;background:#0f0d24e0;border:1.5px solid #fde047;border-radius:14px;padding:8px 6px;text-align:center}
.msx .r3-msum .gd{display:inline-block;font-size:30px;font-weight:900;line-height:1;color:#f0abfc;-webkit-text-stroke:1.5px #fff;paint-order:stroke fill;text-shadow:0 3px 0 #701a75;margin-bottom:4px}
.msx.land .r3-medal{width:92px;height:92px;margin-left:-46px;margin-top:-46px;top:36%;border-width:3px}.msx.land .r3-medal b{font-size:50px;margin-top:-10px}.msx.land .r3-medal span{font-size:12px;left:-16px;right:-16px;bottom:2px}
.msx.land .r3-grade .r3-gttl{font-size:20px;top:2%}
.msx.land .r3-gcard{padding:3px 10px 4px;bottom:6px}.msx.land .r3-gcard .v-num>b{font-size:22px}.msx.land .r3-gcard .v-num>small{display:none}
.msx.land .r3-gbar{margin-top:1px}.msx.land .r3-gbar .g small,.msx.land .r3-gnx{display:none}
.msx .v-ft button:disabled{opacity:.45}
/* 育成完了(r1205-006): 場面の上は濃い帯に「育成完了!」だけ。名前・評価・総合力・順位は下の金ふちの札(見せ場の札)に大きく */
.msx .r3-done-band{position:absolute;left:10px;right:10px;top:10px;display:flex;justify-content:center;padding:6px 0 8px;border-radius:14px;background:linear-gradient(180deg,rgba(15,13,36,.82),rgba(15,13,36,.62));border:1px solid #fde04755;box-shadow:0 6px 18px #0008}
.msx .r3-done-band b{font-size:34px;font-weight:900;line-height:1.05;letter-spacing:.06em;color:#fde047;-webkit-text-stroke:1.5px #9a3412;paint-order:stroke fill;text-shadow:0 3px 0 #9a3412,0 0 18px #fb923c;white-space:nowrap}
.msx .r3-done{border-color:#fde047;box-shadow:0 0 0 1px #fde04733,0 6px 16px #0006;padding:8px 10px 9px}
.msx .r3-done .nm{display:flex;align-items:baseline;justify-content:center;gap:6px;min-width:0}
.msx .r3-done .nm b{font-size:15px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.msx .r3-done .nm small{flex:none;font-size:11px;font-weight:700;color:#cbd5e1}
.msx .r3-done-t{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px}
.msx .r3-done-t.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.msx .r3-done-t .t{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0;height:66px;padding:4px 2px;border-radius:12px;background:#15122b;border:1px solid #3b3566;text-align:center;line-height:1.1}
.msx .r3-done-t .t small{font-size:10.5px;font-weight:900;color:#cbd5e1;white-space:nowrap}
.msx .r3-done-t .t b{margin-top:3px;font-size:24px;font-weight:900;color:#fde68a;white-space:nowrap;font-variant-numeric:tabular-nums}
.msx .r3-done-t .t.gd b{font-size:30px;color:#fde047;-webkit-text-stroke:1px #9a3412;paint-order:stroke fill;text-shadow:0 2px 0 #9a3412}
.msx .r3-done-t .t.gd .st{font-size:18px;margin-left:1px}
.msx .r3-done-t .t.rk b{color:#fff}
.msx .r3-done-t .t.rk.w b{font-size:15px;color:#e2e8f0}
.msx .r3-done-t .t i{font-style:normal;font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.msx .r3-done .bx{margin-top:7px;padding-top:6px;border-top:1px dashed #3b3566;text-align:center;font-size:12px;font-weight:700;color:#e2e8f0;white-space:nowrap}
.msx .r3-done .bx b{font-size:15px;color:#f9a8d4}
.msx .v-ft.r3-done-ft{height:52px}
.msx .v-ft.r3-done-ft button,.msx .v-ft.r3-done-ft button.go{flex:1 1 0;height:40px;padding:0 4px;font-size:13px;display:flex;align-items:center;justify-content:center;overflow:hidden}
.msx .v-ft.r3-done-ft button:not(.go){background:#2b3348;border:1px solid #475569;color:#e2e8f0}
.msx.s320 .r3-done-band b{font-size:28px}
.msx.s320 .r3-done-t .t{height:58px}.msx.s320 .r3-done-t .t b{font-size:19px}.msx.s320 .r3-done-t .t.gd b{font-size:24px}.msx.s320 .r3-done-t .t.gd .st{font-size:14px}.msx.s320 .r3-done-t .t.rk.w b{font-size:13px}
.msx.s320 .v-ft.r3-done-ft button,.msx.s320 .v-ft.r3-done-ft button.go{font-size:12px}
.msx.land .r3-done-band b{font-size:26px}.msx.land .r3-done-t .t{height:56px}.msx.land .r3-done-t .t b{font-size:19px}.msx.land .r3-done-t .t.gd b{font-size:24px}.msx.land .v-ft.r3-done-ft{height:44px}.msx.land .v-ft.r3-done-ft button,.msx.land .v-ft.r3-done-ft button.go{height:34px}
/* アシスト能力を取る画面(2026-12-06 r1206-014 案A): 上にポイントの帯と取った物の枠 → 押した1つの大きな札 → 色つきの4つのタブ → 3列の升。
   縦は1列に積み、升だけが送れる。横持ちは左にポイントと大きな札・右にタブと升 */
.msx .r3 .ap{flex:1 1 0;min-height:0;display:flex;flex-direction:column;gap:6px;margin-top:6px}
.msx .r3 .ap-l,.msx .r3 .ap-r{display:contents}
.msx .ap-pt{flex:none;background:#1e1a36;border:1px solid #3b3566;border-radius:14px;padding:6px 10px 8px;display:flex;flex-direction:column;gap:5px}
.msx .ap-pt .row{display:flex;align-items:center;gap:8px;min-width:0}
.msx .ap-pt .lb{flex:none;font-size:11px;font-weight:900;color:#fde047}
.msx .ap-pt .n{flex:none;font-size:24px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap}
.msx .ap-pt .n small{font-size:11px;color:#cbd5e1}
.msx .ap-pt .r{margin-left:auto;min-width:0;text-align:right;font-size:10px;font-weight:700;color:#cbd5e1;line-height:1.35;white-space:nowrap}
.msx .ap-pt .stack{display:flex;height:8px;border-radius:4px;overflow:hidden;background:#3a3054}
.msx .ap-pt .stack i{display:block;height:100%;flex:none;box-shadow:inset -2px 0 0 #1e1a36}
.msx .ap-pt .slots{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:4px}
.msx .ap-pt .slot{position:relative;height:32px;border-radius:8px;border:1px solid #3b3566;background:#151229;display:flex;align-items:center;justify-content:center;font-size:16px;line-height:1}
.msx .ap-pt .slot.on{border-color:var(--c);background:var(--cd)}
.msx .ap-pt .slot.sel{border:2px solid #fde047}
.msx .ap-pt .slot i{position:absolute;right:2px;bottom:1px;font-style:normal;font-size:10px;font-weight:900;color:#fff;text-shadow:0 1px 0 #000,0 0 2px #000;line-height:1}
.msx .ap-big{flex:none;position:relative;display:grid;grid-template-columns:48px minmax(0,1fr);gap:2px 10px;align-items:center;padding:8px 10px;border-radius:14px;border:2px solid var(--c);background:var(--cd)}
.msx .ap-big.dim{opacity:.7}
.msx .ap-big .ic{grid-row:span 2;width:48px;height:48px;border-radius:12px;background:#0e0b20;display:flex;align-items:center;justify-content:center;font-size:28px}
.msx .ap-big .hd{display:flex;align-items:baseline;gap:8px;min-width:0}
.msx .ap-big .nm{flex:0 1 auto;min-width:0;font-size:16px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msx .ap-big .hd small{flex:none;font-size:11px;font-weight:700;color:var(--c);white-space:nowrap}
.msx .ap-big .ex{font-size:11px;font-weight:700;color:#e2e8f0;line-height:1.45;word-break:auto-phrase}
.msx .ap-big .ctl{grid-column:1/-1;display:flex;align-items:center;gap:8px;margin-top:4px}
.msx .ap-big .now{flex:none;min-width:72px;text-align:center;line-height:1}
.msx .ap-big .now small{display:block;font-size:10px;font-weight:700;color:#cbd5e1;margin-bottom:2px}
.msx .ap-big .now b{font-size:20px;font-weight:900;color:#fde047;font-variant-numeric:tabular-nums;white-space:nowrap}
.msx .ap-big .gauge{flex:1 1 auto;min-width:0;height:14px;border-radius:7px;background:#0e0b20;position:relative;overflow:hidden;cursor:pointer}
.msx .ap-big .gauge i{position:absolute;left:0;top:0;bottom:0;background:var(--c)}
.msx .ap-big .gauge s{position:absolute;top:0;bottom:0;width:1px;background:rgba(15,10,30,.6)}
.msx.msx .ap-big button.mhg-plate.ap-pm{flex:none;width:44px;min-height:44px;padding:0;font-size:22px;line-height:1}
.msx.msx .ap-big button.mhg-plate.ap-pm:disabled{opacity:.5}
.msx .ap-big .cost{grid-column:1/-1;display:flex;justify-content:space-between;gap:8px;font-size:11px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.msx .ap-big .cost b{color:#fde68a}
.msx .ap-sure{flex:none;margin:0;text-align:center;color:#fca5a5}
.msx .ap-tabs{flex:none;display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));gap:6px}
.msx .r3 .ap-tabs button.ap-tab{position:relative;min-height:44px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.25;overflow:hidden;text-align:center;padding:4px 2px 2px}
.msx .r3 .ap-tabs button.ap-tab::before{content:'';position:absolute;left:0;right:0;top:0;height:4px;background:var(--c)}
.msx .r3 .ap-tabs button.ap-tab b{font-size:13px;font-weight:900;white-space:nowrap}
.msx .r3 .ap-tabs button.ap-tab small{font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap}
.msx .r3 .ap-tabs button.ap-tab.on{border:2px solid #fde047;background:var(--cd)}
.msx .ap-tiles{flex:1 1 0;min-height:0;overflow-y:auto;overflow-x:hidden;touch-action:pan-y;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-auto-rows:min-content;gap:6px;align-content:start;padding-bottom:4px}
.msx .ap-sc{grid-column:1/-1;display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;color:#cbd5e1;margin-top:2px}
.msx .ap-sc::after{content:'';flex:1;height:1px;background:#3b3566}
.msx .r3 .ap-tiles button.ap-tile{position:relative;height:80px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;padding:7px 4px 4px;display:flex;flex-direction:column;align-items:center;gap:1px;text-align:center;overflow:hidden}
.msx .r3 .ap-tiles button.ap-tile::before{content:'';position:absolute;left:0;right:0;top:0;height:3px;background:var(--c)}
.msx .ap-tile .ic{height:24px;line-height:24px;font-size:20px;display:flex;align-items:center;justify-content:center}
.msx .ap-tile .ic,.msx .ap-tile .nm,.msx .ap-tile .p{flex:none;max-width:100%}
.msx .ap-tile .nm{display:block;font-size:11px;font-weight:900;line-height:1.25;height:2.5em;overflow:hidden;word-break:keep-all;overflow-wrap:normal}
.msx .ap-tile .p{font-size:10px;font-weight:700;color:#cbd5e1;white-space:nowrap;line-height:1.3}
.msx .ap-tile.got .p{color:#fde047;font-weight:900}
.msx .r3 .ap-tiles button.ap-tile.got{border-color:var(--c)}
.msx .r3 .ap-tiles button.ap-tile.on{border:2px solid #fde047;background:var(--cd);padding:6px 3px 3px}
.msx .r3 .ap-tiles button.ap-tile.dim{opacity:.5}
.msx .ap-tile .pip{position:absolute;right:4px;top:6px;min-width:20px;height:18px;border-radius:9px;background:var(--c);color:#1a0d02;font-style:normal;font-size:11px;font-weight:900;line-height:18px;padding:0 5px}
.msx .ap-when{grid-column:1/-1;font-size:11px;font-weight:700;color:#cbd5e1;text-align:center;margin-top:2px}
.msx .ap-when b{color:#fde68a}
.msx .v-ft.ap-ft{height:auto;padding:8px 10px 6px;gap:6px;flex-wrap:nowrap}
.msx.msx .v-ft.ap-ft>button.mhg-plate.thin{flex:.8 1 0;font-size:13px;min-height:44px;box-shadow:0 2px 0 var(--pl-under)}
.msx.msx .v-ft.ap-ft>button.mhg-plate:not(.thin){flex:1.6 1 0}
.msx.s320 .ap-pt{padding:5px 8px 6px;gap:4px}.msx.s320 .ap-pt .n{font-size:20px}.msx.s320 .ap-pt .slot{height:26px;font-size:14px}.msx.s320 .r3 .ap-tabs button.ap-tab b{letter-spacing:-.04em}.msx.s320 .r3 .ap-tabs button.ap-tab{min-height:44px;padding:4px 1px 2px}
.msx.s320 .ap-big{grid-template-columns:40px minmax(0,1fr);padding:6px 8px;gap:2px 8px}.msx.s320 .ap-big .ic{width:40px;height:40px;font-size:24px}
.msx.s320 .ap-big .ex{-webkit-line-clamp:6}.msx.s320 .ap-big .now small{display:none}.msx.s320 .ap-big .cost{display:none}.msx.s320 .ap-big .now{min-width:60px}
.msx.s320 .r3 .ap-tabs{gap:4px}.msx.s320 .r3 .ap-tabs button.ap-tab b{font-size:11px}
.msx.s320 .r3 .ap-tiles button.ap-tile{height:74px}.msx.s320 .ap-tile .ic{height:22px;line-height:22px;font-size:18px}
.msx.land .v-body>.ap{grid-column:1/-1;grid-row:1/-1}
.msx.land .r3 .ap{display:grid;grid-template-columns:minmax(0,44%) minmax(0,1fr);column-gap:8px;margin-top:4px}
.msx.land .r3 .ap-l,.msx.land .r3 .ap-r{display:flex;flex-direction:column;gap:6px;min-height:0}
.msx.land .r3 .ap-l{overflow-y:auto}

.msx.land .r3 .ap-tiles{grid-template-columns:repeat(4,minmax(0,1fr))}
.msx.land .r3 .ap-tiles button.ap-tile{height:76px}
.msx.land .v-ft.ap-ft{padding:4px 10px 4px}.msx.msx.land .v-ft.ap-ft>button.mhg-plate{min-height:40px}
/* 修行に出る画面(Q1)は、技の表(5段×4列)を巻かずに全部見せる(2026-12-08 社長「修行みづらい」「1ページで全技見れるようにしてなかった？」)。
   11/18 に1画面にしたあと、11/20 に表を全幅・詳しさを表の下へ、11/29 に覚えたい技の枠を上へ移して、表が下で切れていた。
   上の枠を2行・行き先の段は札の中の記号・見込みは見出しの行にして、技の表は残りの高さいっぱい(縦だけ)。押した技の詳しさは窓 */
.msx .r3 .q-tki{display:inline-block;width:16px;height:16px;object-fit:contain;vertical-align:-3px;margin-right:2px}
.msx .r3 .q-sec h3 .tk{font-size:11px;white-space:nowrap}
.msx .r3 .q-slot{min-height:44px;padding:3px 8px}
.msx .r3 .q-slot small{font-size:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.msx .r3 .q-dh{display:flex;align-items:center;gap:6px;margin-bottom:2px}
.msx .r3 .q-dh h3{margin:0;flex:none}
.msx .r3 .q-dh .q-pv-h{flex:1 1 auto;min-width:0;margin:0;justify-content:flex-end;min-height:40px}
.msx .r3 .q-dh .q-pv-sum{font-size:11px;color:#fde047}
.msx .r3 .q-dh .q-tgl-t{flex:none}
.msx .r3 .q-dest .r3-chip{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;min-height:44px;padding:2px 3px;border-radius:12px;line-height:1.2;min-width:0}
.msx .r3 .q-dest .r3-chip b{font-size:13px;font-weight:900}
.msx .r3 .q-dest .r3-chip small{font-size:10px;letter-spacing:-.06em;white-space:nowrap}
.msx .r3 .q-dsec .q-pv{margin-top:4px}
.msx .r3 .q-dsec .q-pv .v-stg{margin:0 0 4px}
.msx .r3 .q-sec.q-list>h3{margin-bottom:3px}
.msx .msx-qpop .q-td{background:none;border:0;padding:0}
.msx .msx-qpop .q-td .q-td-nm b{font-size:16px}
.msx .msx-qpop .q-td .q-td-rows{flex-direction:column;flex-wrap:nowrap;gap:3px;align-items:stretch}
.msx .msx-qpop .q-td .q-td-rows .kv{display:flex;flex-wrap:wrap;justify-content:space-between;width:100%;border-bottom:1px solid #ffffff1f;padding-bottom:2px;font-size:11px}
.msx .msx-qpop .q-td .q-td-rows .kv .vv{margin-left:auto;text-align:right}
.msx .msx-qpop .q-td-act button{min-height:44px;font-size:13px}
.msx .msx-qpop .q-td-note{font-size:10px;margin-top:8px}
.msx:not(.land) .r3 .q-sec.q-list{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow-y:auto}
.msx:not(.land) .r3 .q-list>h3{flex:none}
.msx:not(.land) .r3 .msx-md-tg.q .tgh{position:sticky;top:0;z-index:4}
.msx:not(.land) .r3 .q-twrap{flex:1 1 auto;min-height:0;display:flex;flex-direction:column}
.msx:not(.land) .r3 .msx-md-tg.q{flex:1 1 auto;min-height:0;margin:0;gap:4px;grid-template-rows:auto repeat(5,minmax(50px,1fr))}
.msx:not(.land) .r3 .msx-md-tg.q .tc,.msx:not(.land) .r3 .msx-md-tg.q .no{aspect-ratio:auto;width:100%;max-width:none;height:100%;min-height:0;justify-self:stretch}
.msx:not(.land) .r3 .msx-md-tg.q .tc .ti{inset:auto;top:1px;left:50%;transform:translateX(-50%);height:calc(100% - 17px);width:auto;aspect-ratio:1/1;max-width:calc(100% - 2px)}
.msx:not(.land) .r3 .msx-md-tg.q .tc .tg-nm{height:15px;line-height:15px;padding:0;overflow:hidden;border-radius:0 0 6px 6px}
.msx:not(.land) .r3 .msx-md-tg.q .tc .g,.msx:not(.land) .r3 .msx-md-tg.q .tc .qb{bottom:17px}
.msx:not(.land) .r3 .msx-md-tg.q .tc .tg-ms{bottom:18px}
`;
