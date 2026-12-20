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
/* 修行の技の升目は11/19の形(左に46pxの升・右に詳しさ)に戻した(2026-12-08 社長「11/19 の形に戻す」。11/20 r1119-033 で全幅・詳しさを下へ移していた) */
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
/* 修行に出る画面(Q1)を11/19の見た目のまま1画面に(2026-12-08): 「上がる見込み」の行は見た目を11/19の高さに戻し、押せる範囲(44px)は上下へ広げる */
.msx .r3 .q-pv .q-pv-h.q-tgl{min-height:24px;position:relative;margin-bottom:0}
.msx .r3 .q-pv .q-pv-h.q-tgl::after{content:"";position:absolute;left:0;right:0;top:-10px;bottom:-10px}
.msx .r3 .q-slot li{gap:3px;white-space:nowrap;letter-spacing:-.04em}
.msx .r3 .q-sec .v-stg{margin-top:3px}
.msx .r3 .q-pv{margin-top:2px}
.msx .r3 .q-note[data-msx-r3-qapt]{margin-top:2px}
.msx .r3 .q-list>h3{margin-bottom:1px}
.msx .r3 .msx-md-tg.q{margin-top:0}
`;
const MSX_R3_GEAR = Object.freeze({
  debut: 5,
  junior: 10,
  middle: 20,
  pro: 30,
  final: 40
});
const MSX_R3_RANKS = Object.freeze([['G', 0], ['F', 2000], ['E', 3000], ['D', 4500], ['C', 6000], ['B', 8000], ['A', 11000], ['S', 14000], ['SS', 16000], ['SSS', 18000], ['M', 20000]]);
const msxR3Ranks = () => typeof MASMON_CALC !== 'undefined' && MASMON_CALC && Array.isArray(MASMON_CALC.RANKS) ? MASMON_CALC.RANKS : MSX_R3_RANKS;
const MSX_R3_CUP_ICON = Object.freeze({
  str: '🏋️',
  int: '📖',
  aim: '🎯',
  dodge: '👣',
  hard: '🛡️',
  life: '❤️',
  dist0: '🤜',
  dist1: '👊',
  dist2: '🏹',
  dist3: '🔭',
  attacker: '⚔',
  tank: '🧱',
  supporter: '🎺',
  healer: '🌿',
  shadow: '🌑',
  spring: '🌸',
  summer: '🌻',
  autumn: '🍁',
  winter: '⛄',
  normal: '🏟',
  herosummer: '👑',
  herowinter: '👑',
  debut: '🎀',
  peak: '🗻',
  derby: '🔥',
  four1: '🌅',
  four2: '🌊',
  four3: '🦁',
  four4: '🏔',
  distT0: '🤜',
  distT1: '👊',
  distT2: '🏹',
  distT3: '🔭',
  distC0: '🤜',
  distC1: '👊',
  distC2: '🏹',
  distC3: '🔭',
  sel_life: '❤️',
  sel_pow: '🏋️',
  sel_wise: '📖',
  sel_hit: '🎯',
  sel_eva: '👣',
  sel_tough: '🛡️',
  mem_life: '🏮',
  mem_pow: '🥊',
  mem_wise: '📖',
  mem_hit: '🎯',
  mem_eva: '👟',
  mem_tough: '🛡️',
  gem_attacker: '♦️',
  gem_tank: '🔷',
  gem_supporter: '💚',
  gem_healer: '🔶',
  gem_shadow: '🟣'
});
const MSX_R3_CUP_GRADE = Object.freeze({
  bronze: '銅',
  silver: '銀',
  gold: '金',
  green: '緑',
  four: '四大',
  rainbow: '特別'
});
const msxR3Stars = n => n >= 4 ? '👑' : '★'.repeat(Math.max(1, n || 1));
const msxR3CupName = (sys, own) => {
  if (own && own !== sys) return own;
  const S0 = msxSuc && msxSuc.SUC;
  if (S0 && S0.EX_BY_SYS && S0.EX_BY_SYS[sys]) return S0.EX_BY_SYS[sys].name;
  const names = typeof window !== 'undefined' && window.MONSUC_REGULAR_CUPS ? window.MONSUC_REGULAR_CUPS : {};
  if (names[sys]) return String(names[sys]).replace(/(自慢|大会)$/, m => m === '自慢' ? '自慢の大会' : m);
  const S = msxSuc && msxSuc.SUC;
  const aid = typeof sys === 'string' && sys.startsWith('sc') ? sys.slice(2) : '';
  if (aid && S && S.SC_NAME && S.SC_NAME[aid]) return S.SC_NAME[aid];
  return 'ふつうの大会';
};
const msxR3BattleName = (SUC, b) => {
  if (!b) return '';
  if (b.kind === 'summit') return (SUC.SUMMIT[b.round] || {}).name || 'ヒーローズファイナル';
  if (b.kind === 'cup') return `${msxR3CupName(b.sys, b.name)} ${msxR3Stars(b.star)}`;
  return (SUC.FORCED[b.kind] || {}).name || '大会';
};
const msxR3BattleIcon = b => !b ? '🏆' : b.kind === 'cup' ? MSX_R3_CUP_ICON[b.sys] || '🏆' : b.kind === 'summit' ? '🗻' : b.kind === 'debut' ? '🎀' : b.kind === 'pro' ? '👑' : '🏆';
const msxR3Grade = power => {
  const S = msxSuc && msxSuc.SUC;
  if (S && typeof S.gradeOf === 'function') return S.gradeOf(power);
  const R = msxR3Ranks();
  const p = Math.max(0, Number(power) || 0);
  let i = 0;
  R.forEach(([, min], j) => {
    if (p >= min) i = j;
  });
  const min = R[i][1];
  const step = Math.floor((p - min) / 500) + 1;
  return {
    rank: R[i][0],
    step,
    label: `${R[i][0]}${step}`,
    min,
    next: R[i + 1] ? R[i + 1][1] : null,
    toNext: 500 - (p - min) % 500
  };
};
const msxR3Band = rank => ['G', 'F', 'E', 'D'].includes(rank) ? 1 : ['C', 'B'].includes(rank) ? 2 : ['A', 'S'].includes(rank) ? 3 : 4;
let msxR3CatCache = null;
const msxR3Catalog = (engine, suc) => {
  if (!engine || typeof ambwTechTable !== 'function') return null;
  if (!msxR3CatCache || msxR3CatCache.engine !== engine || msxR3CatCache.suc !== suc) {
    try {
      msxR3CatCache = {
        engine,
        suc,
        catalog: monsucBattleCatalog(engine, suc)
      };
    } catch (e) {
      msxR3CatCache = null;
    }
  }
  return msxR3CatCache && msxR3CatCache.catalog;
};
const msxR3LoadEngine = () => typeof ambwLoadEngine === 'function' ? ambwLoadEngine() : Promise.resolve(null);
const msxR3BoostOn = engine => Boolean(engine && (engine.TECH_BOOST || engine.FEATURES && engine.FEATURES.techBoost));
const msxR3TechGear = (engine, SUC, s, ts) => msxR3BoostOn(engine) && typeof SUC.techBoostOf === 'function' ? {
  mastery: {},
  techBoost: SUC.techBoostOf({
    techs: ts,
    mastery: s.mastery
  })
} : {
  mastery: Object.fromEntries(ts.map(t => [t, s.mastery && s.mastery[t] || 0]))
};
const msxR3Fight = (engine, SUC, run) => {
  const s = run.s;
  const b = s.battle;
  if (!engine || !b) return null;
  const cat = msxR3Catalog(engine, SUC);
  if (!cat || !cat.species) return null;
  const opp = (SUC.opponents(s) || [])[0];
  if (!opp) return null;
  const spOf = sp => cat.species[sp] ? sp : 'Mocchi';
  const sp = spOf(s.species);
  const own = (cat.species[sp].techs || []).map(t => t.id);
  const ts = (Array.isArray(s.techs) ? s.techs : []).filter(t => own.includes(t) || s.techFrom && typeof s.techFrom[t] === 'string');
  const loy = typeof SUC.loyalOf === 'function' ? SUC.loyalOf(s) : 100;
  const a = {
    species: sp,
    name: run.nick || msxMonName(sp),
    lv: 1,
    stats: s.stats,
    loy,
    pop: s.pop,
    ...(s.techFrom && typeof s.techFrom === 'object' ? {
      techFrom: s.techFrom
    } : {}),
    ...(s.awake ? {
      awake: s.awake
    } : {}),
    ...(typeof SUC.aptSendOf === 'function' ? {
      aptUp: SUC.aptSendOf(s)
    } : {}),
    ...(ts.length ? {
      techs: ts,
      ...msxR3TechGear(engine, SUC, s, ts)
    } : {})
  };
  const osp = spOf(opp.species);
  const ots0 = Array.isArray(opp.techIds) && opp.techIds.length ? opp.techIds.filter(id => (cat.species[osp].techs || []).some(t => t.id === id)) : [];
  const ots = ots0.length ? ots0 : (cat.species[osp].techs || []).slice(0, Math.max(1, opp.techs || 2)).map(t => t.id);
  const o = {
    species: osp,
    name: opp.name || msxMonName(osp),
    lv: 1,
    stats: opp.stats,
    techs: ots,
    ...(Number.isFinite(opp.loy) ? {
      loy: opp.loy
    } : {}),
    ...(Number.isFinite(opp.pop) ? {
      pop: opp.pop
    } : {}),
    mastery: Object.fromEntries(ots.map(t => [t, opp.mastery || 0]))
  };
  const teamA = {
    assistantId: s.aid,
    tactics: MSX_R3_GEAR[SUC.periodOf(s.turn).key] || 10,
    members: [a]
  };
  const teamB = {
    assistantId: 'kiki',
    tactics: opp.tactics || 10,
    members: [o]
  };
  const bb = typeof SUC.battleBuffs === 'function' ? SUC.battleBuffs(s) : null;
  const mods = bb && typeof bb === 'object' ? bb.A && typeof bb.A === 'object' ? bb.A : bb : typeof SUC.battleMods === 'function' ? SUC.battleMods(s) || {} : {};
  const seed = `${s.id}:${s.turn}:${b.kind}:${b.retry || 0}:${b.round || 0}:0:${b.again || 0}`;
  const input = {
    ...MONSUC_MATCH_RULE,
    ...(typeof monsucMoveAtkRule === 'function' ? monsucMoveAtkRule() : {}),
    seed,
    catalog: cat,
    teamA,
    teamB,
    ...(mods && Object.keys(mods).length ? {
      buffs: {
        A: mods
      }
    } : {})
  };
  let r = null;
  try {
    r = engine.simulate({
      ...input,
      trace: true
    });
  } catch (e) {
    return null;
  }
  const st = r.log && r.log[0] || {};
  const use = typeof SUC.techUseOf === 'function' ? SUC.techUseOf(r.log, 'A') : null;
  return {
    r,
    input,
    opp,
    teamA,
    teamB,
    use,
    won: r.winner === 'A',
    frames: typeof ambwFramesOf === 'function' ? ambwFramesOf(r.log) : [],
    maxHp: {
      A: st.aHp || [],
      B: st.bHp || []
    },
    moves: {
      A: st.aMoves || [],
      B: st.bMoves || []
    }
  };
};
const msxR3Obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const msxR3ReadBox = async () => {
  const raw = await storeGet(MSX_KEYS.box, null);
  if (raw == null) return {
    v: 1,
    cap: MSX_BOX_CAP0,
    mons: [],
    memory: []
  };
  if (!msxR3Obj(raw) || !Array.isArray(raw.mons)) {
    try {
      await storeSet('mh_monsuc_box_v1_broken', raw);
    } catch (e) {}
    return {
      v: 1,
      cap: MSX_BOX_CAP0,
      mons: [],
      memory: []
    };
  }
  return {
    ...raw,
    v: 1,
    cap: Math.max(MSX_BOX_CAP0, Math.min(MSX_BOX_CAP_MAX, Number.isFinite(raw.cap) ? raw.cap : MSX_BOX_CAP0)),
    mons: raw.mons.filter(msxR3Obj),
    memory: Array.isArray(raw.memory) ? raw.memory.filter(msxR3Obj) : []
  };
};
const msxR3ReadMeta = async () => {
  const raw = await storeGet(MSX_KEYS.meta, null);
  if (raw != null && !msxR3Obj(raw)) {
    try {
      await storeSet('mh_monsuc_meta_v1_broken', raw);
    } catch (e) {}
  }
  const o = msxR3Obj(raw) ? raw : {
    v: 1
  };
  return {
    ...o,
    v: 1,
    wonCups: Array.isArray(o.wonCups) ? o.wonCups.filter(k => typeof k === 'string').slice(0, 200) : [],
    retired: Number.isFinite(o.retired) ? Math.max(0, Math.floor(o.retired)) : 0,
    best: msxR3Obj(o.best) ? o.best : {},
    titles: Array.isArray(o.titles) ? o.titles.filter(x => typeof x === 'string').slice(0, 200) : []
  };
};
const msxR3AddWon = (meta, s) => {
  const won = Array.isArray(s.wonNow) ? s.wonNow.filter(k => typeof k === 'string') : [];
  return {
    ...meta,
    wonCups: Array.from(new Set([...(meta.wonCups || []), ...won])).slice(0, 200)
  };
};
const msxR3BoxCap = retired => Math.min(MSX_BOX_CAP_MAX, MSX_BOX_CAP0 + 5 * Math.floor(Math.max(0, retired) / 10));
const msxR3FinalTitles = (s, ev) => {
  const T = msxR3T().titles;
  try {
    if (T) return T.finalize(s.titles, ev, s);
  } catch (e) {}
  return Array.isArray(s.titles) ? s.titles.filter(t => typeof t === 'string').slice(0, 64) : [];
};
const msxR3AssistsToSave = assists => {
  const AT = typeof window !== 'undefined' ? window.MONHERO_SUCCESS_ASSIST : null;
  const list = Array.isArray(assists) ? assists : [];
  if (!AT || AT.VERSION !== 3) return list.slice(0, 4);
  return list.map(a => a && AT.BY_ID[a.id] ? AT.toSaved(a.id, AT.fromSaved(a)) : null).filter(Boolean).slice(0, AT.MAX_KINDS);
};
const msxR3BoxMonOf = (run, s, ev, assists, parent) => ({
  id: run.id,
  species: s.species,
  nick: run.nick || '',
  colors: Array.isArray(run.colors) ? run.colors.slice(0, 6) : [],
  gen: parent && Number.isFinite(parent.gen) ? parent.gen : 1,
  parents: parent && Array.isArray(parent.parents) ? parent.parents.slice(0, 2) : [],
  st: {
    ...s.stats
  },
  techs: Array.isArray(s.techs) ? s.techs.slice(0, 99) : [],
  mast: (Array.isArray(s.techs) ? s.techs : []).slice(0, 99).map(t => Math.round(s.mastery && s.mastery[t] || 0)),
  loy: ev.loyal,
  pop: s.pop,
  lv: s.lv,
  gt: s.type,
  rank: ev.rank,
  grade: msxR3Grade(ev.power).label,
  score: ev.power,
  fav: Array.isArray(ev.top) ? ev.top.slice(0, 3) : [],
  raised: true,
  coach: s.aid,
  endAt: Date.now(),
  paid: true,
  over: s.over || 'done',
  assists: msxR3AssistsToSave(assists),
  ...(typeof run.scn === 'string' && /^[a-z]{1,16}$/.test(run.scn) ? {
    scn: run.scn
  } : {}),
  ...(s.masterySpent && (Array.isArray(s.techs) ? s.techs : []).some(t => s.masterySpent[t] > 0) ? {
    mastSpent: s.techs.slice(0, 99).map(t => Math.round(s.masterySpent[t] || 0))
  } : {}),
  ...(s.techFrom && typeof s.techFrom === 'object' && Object.keys(s.techFrom).length ? {
    techFrom: {
      ...s.techFrom
    }
  } : {}),
  ...(s.ending && ['bad', 'good', 'super'].includes(s.ending.kind) ? {
    ending: s.ending.kind
  } : {}),
  ...(Array.isArray(s.aptUp) && s.aptUp.some(n => n > 0) ? {
    aptUp: s.aptUp.slice(0, 4)
  } : {}),
  ...(Array.isArray(s.aptBase) && s.aptBase.some(n => n > 0) ? {
    aptBase: s.aptBase.slice(0, 4)
  } : {}),
  ...(s.awake ? {
    awake: Math.max(0, Math.min(2, Math.round(s.awake)))
  } : {}),
  ...(Array.isArray(s.aptAwake) && s.aptAwake.some(n => n > 0) ? {
    aptAwake: s.aptAwake.slice(0, 4)
  } : {}),
  titles: msxR3FinalTitles(s, ev),
  from: run.from || null
});
const msxBest3Norm = raw => (Array.isArray(raw) ? raw : []).filter(e => msxR3Obj(e) && typeof e.id === 'string' && Number.isFinite(e.power) && typeof e.species === 'string').map(e => ({
  id: e.id.slice(0, 64),
  power: Math.max(0, Math.round(e.power)),
  rank: typeof e.rank === 'string' ? e.rank.slice(0, 4) : '',
  species: e.species.slice(0, 40),
  nick: typeof e.nick === 'string' ? e.nick.slice(0, 16) : '',
  at: Number.isFinite(e.at) ? e.at : 0
})).filter((e, i, a) => a.findIndex(x => x.id === e.id) === i).sort((a, b) => b.power - a.power || a.at - b.at).slice(0, 3);
const msxBest3Add = (list, e) => msxBest3Norm([...msxBest3Norm(list).filter(x => x.id !== e.id), e]);
const msxR3Retire = async (run, s, ev, assists, debug) => {
  const box = await msxR3ReadBox();
  let meta = await msxR3ReadMeta();
  const inBox = box.mons.some(m => m.id === run.id);
  const ids0 = Array.isArray(meta.retiredIds) ? meta.retiredIds.filter(x => typeof x === 'string') : null;
  const metaDone = ids0 ? ids0.includes(run.id) : inBox;
  const fromId = run.from && typeof run.from.box === 'string' ? run.from.box : null;
  const parent = !inBox && fromId ? box.mons.find(m => m.id === fromId && m.raised === false) : null;
  const rest = parent ? box.mons.filter(m => m !== parent) : box.mons;
  if (!inBox && rest.length >= box.cap) return {
    ok: false,
    full: true,
    box,
    meta
  };
  let best3 = null;
  if (!metaDone) {
    meta = msxR3AddWon(meta, s);
    meta.retired += 1;
    const best = msxR3Obj(meta.best[s.species]) ? meta.best[s.species] : null;
    if (!best || !(best.power >= ev.power)) meta.best = {
      ...meta.best,
      [s.species]: {
        power: ev.power,
        rank: ev.rank,
        id: run.id
      }
    };
    const best3Prev = msxBest3Norm(meta.best3);
    meta.best3 = msxBest3Add(best3Prev, {
      id: run.id,
      power: ev.power,
      rank: ev.rank,
      species: s.species,
      nick: run.nick || '',
      at: Date.now()
    });
    best3 = {
      prev: best3Prev,
      next: meta.best3,
      place: meta.best3.findIndex(e => e.id === run.id),
      power: ev.power
    };
    meta.titles = Array.from(new Set([...(meta.titles || []), ...(Array.isArray(s.titles) ? s.titles : [])])).slice(0, 200);
    const seed = ids0 || box.mons.filter(m => m.raised !== false && typeof m.id === 'string').map(m => m.id);
    meta.retiredIds = Array.from(new Set([...seed, run.id])).slice(-300);
    if ((await storeSet(MSX_KEYS.meta, meta)) === false) return {
      ok: false,
      why: 'save',
      box,
      meta
    };
  }
  let next = box;
  let mon = inBox ? box.mons.find(m => m.id === run.id) : null;
  if (!inBox) {
    mon = msxR3BoxMonOf(run, s, ev, assists, parent);
    next = {
      ...box,
      cap: Math.max(box.cap, msxR3BoxCap(meta.retired)),
      mons: [...rest, mon]
    };
    if ((await storeSet(MSX_KEYS.box, next)) === false) return {
      ok: false,
      why: 'save',
      box,
      meta
    };
  }
  const rec = await msxR3AddRecord(run, s, ev, mon.titles, mon.gen);
  if (rec === 'fail') return {
    ok: false,
    why: 'save',
    box: next,
    meta
  };
  const rank = !inBox || !metaDone || rec === true ? await msxR3RankSend(run, s, ev, debug) : null;
  return {
    ok: true,
    ...(inBox && metaDone ? {
      already: true
    } : {}),
    box: next,
    meta,
    mon,
    best3,
    rank
  };
};
const msxR3GameOver = async s => {
  const meta = msxR3AddWon(await msxR3ReadMeta(), s);
  await storeSet(MSX_KEYS.meta, meta);
  return meta;
};
const msxR3ClearRun = id => typeof msxClearRun === 'function' ? msxClearRun(id) : storeSet(MSX_KEYS.run, null);
const msxR3Farewell = async id => {
  const box = await msxR3ReadBox();
  const m = box.mons.find(x => x.id === id);
  if (!m) return box;
  const next = {
    ...box,
    mons: box.mons.filter(x => x.id !== id),
    memory: [...box.memory, {
      nick: m.nick || '',
      species: m.species,
      rank: m.grade || m.rank || '',
      gen: m.gen || 1,
      at: Date.now()
    }].slice(-100)
  };
  await storeSet(MSX_KEYS.box, next);
  return next;
};
const msxR3EditMon = async (id, nick, colors) => {
  const name = typeof msxNameGuard === 'function' ? msxNameGuard(nick) : typeof nick === 'string' && nick.trim() ? nick.trim().slice(0, 8) : null;
  if (!name) return {
    ok: false,
    why: 'name'
  };
  const cols = (Array.isArray(colors) ? colors : []).slice(0, 6).map(c => typeof c === 'string' && c.length <= 40 ? c : null);
  const box = await msxR3ReadBox();
  const i = box.mons.findIndex(m => m.id === id);
  if (i < 0) return {
    ok: false,
    why: 'gone'
  };
  const mon = {
    ...box.mons[i],
    nick: name,
    colors: cols
  };
  const next = {
    ...box,
    mons: box.mons.map((m, j) => j === i ? mon : m)
  };
  await storeSet(MSX_KEYS.box, next);
  return {
    ok: true,
    box: next,
    mon
  };
};
const msxR3RankRow = (run, s, ev, debug) => {
  const lin = typeof MONSTER_LINEAGE_MAP !== 'undefined' && MONSTER_LINEAGE_MAP && MONSTER_LINEAGE_MAP[s.species] ? MONSTER_LINEAGE_MAP[s.species] : null;
  return {
    run_id: run.id,
    child_name: run.nick || '',
    species: s.species,
    lineage: lin && lin.main ? lin.main : null,
    dye: Array.isArray(run.colors) ? run.colors.slice(0, 6) : [],
    stats: {
      ...s.stats
    },
    techs: (Array.isArray(s.techs) ? s.techs : []).slice(0, 8).map(t => Math.round(s.mastery && s.mastery[t] || 0)),
    lv: s.lv,
    loyal: ev.loyal,
    pop: s.pop,
    power: ev.power,
    grade: ev.rank,
    gradeLabel: msxR3Grade(ev.power).label,
    engine_version: msxSuc && msxSuc.core ? msxSuc.core.VERSION : null,
    over: s.over || 'done',
    debug: !!debug
  };
};
const msxR3RankSend = async (run, s, ev, debug) => {
  try {
    if (s.over === 'gameover') return null;
    if (typeof monsucRankSubmit === 'function') return await monsucRankSubmit({
      run: s,
      ev,
      name: run.nick || '',
      colors: Array.isArray(run.colors) ? run.colors : [],
      debug: !!debug,
      runId: run.id
    });
    if (typeof window !== 'undefined' && typeof window.MONSUC_RANK_SEND === 'function') {
      window.MONSUC_RANK_SEND(msxR3RankRow(run, s, ev, debug));
      return null;
    }
    return null;
  } catch (e) {
    return null;
  }
};
let msxR3Tables = null;
const msxR3LoadTables = () => {
  if (!msxR3Tables) {
    const one = (src, g) => typeof window !== 'undefined' && window[g] ? Promise.resolve(window[g]) : typeof msxLoadScript === 'function' ? msxLoadScript(src, g) : Promise.resolve(null);
    msxR3Tables = Promise.all([one('data/monhero-success-titles.js', 'MONHERO_SUCCESS_TITLES'), one('data/monhero-success-assist.js', 'MONHERO_SUCCESS_ASSIST'), one('data/monhero-success-record.js', 'MONHERO_SUCCESS_RECORD')]).then(([titles, assist, record]) => ({
      titles,
      assist,
      record
    }));
  }
  return msxR3Tables;
};
const msxR3T = () => ({
  titles: typeof window !== 'undefined' ? window.MONHERO_SUCCESS_TITLES || null : null,
  assist: typeof window !== 'undefined' ? window.MONHERO_SUCCESS_ASSIST || null : null,
  record: typeof window !== 'undefined' ? window.MONHERO_SUCCESS_RECORD || null : null
});
const msxR3TitleName = t => {
  const T = msxR3T().titles;
  try {
    return T ? T.nameOf(t) : t;
  } catch (e) {
    return t;
  }
};
const msxR3AddRecord = async (run, s, ev, titles, gen) => {
  const R = msxR3T().record;
  if (!R) return false;
  let raw = null;
  try {
    raw = await storeGet(R.KEY, null);
  } catch (e) {
    return 'fail';
  }
  let r = null;
  try {
    r = R.add(R.parse(raw), {
      id: run.id,
      species: s.species,
      nick: run.nick || '',
      rank: ev.rank,
      power: ev.power,
      sum: ev.sum,
      titles,
      aid: s.aid,
      endAt: Date.now(),
      gen
    });
  } catch (e) {
    return false;
  }
  if (!r || !r.added) return false;
  let w = false;
  try {
    w = await storeSet(R.KEY, r.book);
  } catch (e) {
    w = false;
  }
  return w === false ? 'fail' : true;
};
const msxR3SE = () => typeof window !== 'undefined' && window.MONHERO_SUCCESS_SCRIPT_ENGINE || null;
const msxR3SeLoading = {};
const msxR3LoadSE = aid => {
  if (!msxR3SeLoading[aid]) {
    const get = msxR3SE() ? Promise.resolve(msxR3SE()) : typeof msxLoadScript === 'function' ? msxLoadScript('data/monhero-success-script-engine.js', 'MONHERO_SUCCESS_SCRIPT_ENGINE') : Promise.resolve(null);
    msxR3SeLoading[aid] = get.then(SE => SE && typeof SE.load === 'function' ? SE.load(aid).then(() => SE) : null).catch(() => null);
  }
  return msxR3SeLoading[aid];
};
const useMsxR3Lines = aid => {
  const [, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    msxR3LoadSE(aid).then(() => {
      if (alive) setN(n => n + 1);
    });
    return () => {
      alive = false;
    };
  }, [aid]);
};
const msxR3Q = t => {
  const x = String(t || '');
  return /^[「『(]/.test(x) ? x : `「${x}」`;
};
let msxCurBondLv = null;
const msxR3Line = (scene, run, extra, fallback, opt) => {
  const SE = msxR3SE();
  const s = run.s;
  try {
    if (SE) {
      const l = SE.say(scene, {
        id: s.id,
        turn: s.turn,
        aid: s.aid,
        mon: run.nick || '',
        species: s.species,
        ...(msxCurBondLv ? {
          bond: msxCurBondLv
        } : {}),
        ...(extra || {})
      }, opt || {});
      if (l && l.t) return {
        t: msxR3Q(l.t),
        e: l.e || null
      };
    }
  } catch (e) {}
  return {
    t: fallback,
    e: null
  };
};
function MsxR3Frame({
  back = '戻る',
  onBack,
  run,
  right,
  body,
  foot,
  rankName = ''
}) {
  const s = run.s;
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_R3_CSS), React.createElement(MsxHd, {
    back: back,
    onBack: onBack,
    sub: `${msxAidName(s.aid)}編`,
    right: right != null ? right : `💰 所持 ${msxFmt(run.showPend && run.showPend.s ? run.showPend.s.fame : s.fame)}G${rankName ? `・${rankName}` : ''}`
  }), React.createElement("div", {
    className: "v-body r3"
  }, body), foot);
}
const msxR3WhyText = (e, s) => {
  if (!e || e.ok) return '';
  if (e.why === 'stat') {
    const nm = e.stat2 ? `${MSX_STAT_NAME[e.stat]}か${MSX_STAT_NAME[e.stat2]}` : MSX_STAT_NAME[e.stat] || '能力';
    return `${nm}が ${msxFmt(e.need)} 以上 要る`;
  }
  if (e.why === 'chain') return '1つ下の星で優勝すると出られる';
  if (e.why === 'dist') return 'その間合いの適性が C 以上 要る';
  if (e.why === 'type') return 'タイプが合わない';
  if (e.why === 'techs') return `技を ${e.need}つ以上 覚えていると出られる`;
  if (e.why === 'cond') return '体調が悪いと出られない';
  if (e.why === 'loyal') return `忠誠が ${e.need} 以上 要る`;
  if (e.why === 'fame') return `これまでの賞金の合計が ${msxFmt(e.need)}G 以上で出られる(いま ${msxFmt(s.fameTotal)}G)`;
  if (e.why === 'rank') return `賞金の段が ${e.needName} 以上で出られる(${msxFmt(e.needG)}G・いま ${msxFmt(s.fameTotal)}G)`;
  if (e.why === 'won') return `${e.wonName} 優勝で出られる`;
  return '出られない';
};
const msxR3CupItems = (SUC, c, s) => {
  try {
    const o = s && typeof SUC.cupItemsOf === 'function' ? SUC.cupItemsOf(s, c.sys, c.star) : {};
    return Object.entries(o || {}).map(([k, n]) => `${(SUC.ITEMS[k] || {}).name || k} ×${n}`);
  } catch (e) {
    return [];
  }
};
const msxR3CupReward = (SUC, c, s, skipPts) => {
  const ex = SUC.EX_BY_SYS ? SUC.EX_BY_SYS[c.sys] : null;
  if (ex) {
    const rw = ex.rw || {};
    const o = [];
    if (rw.all) o.push(`全能力 +${rw.all}`);
    if (rw.stat) Object.entries(rw.stat).forEach(([k, v]) => o.push(`${MSX_STAT_NAME[k]} +${v}`));
    if (rw.hpMax) o.push(`体力の最大値 +${rw.hpMax}`);
    if (rw.loy) o.push(`忠誠度 +${rw.loy}`);
    if (rw.pts && !skipPts) o.push(`能力ポイント +${rw.pts}${c.rival ? `(ライバルに勝つと +${Math.round(rw.pts * 1.5)})` : ''}`);
    if (rw.pop) o.push(`人気 +${rw.pop}`);
    o.push(...msxR3CupItems(SUC, c, s));
    if (Number.isInteger(rw.apt)) o.push('その間合いの適性が1段上がる');
    if (ex.four) o.push('四大大会');
    return o.length ? o.join('・') : '賞金と修行チケット';
  }
  const R = SUC.CUP_SYS ? SUC.CUP_SYS[c.sys] || {} : {};
  const out = [];
  const pts = (SUC.CUP_REWARD && SUC.CUP_REWARD.pts ? SUC.CUP_REWARD.pts : {
    1: 30,
    2: 60,
    3: 90,
    4: 120
  })[c.star];
  const pop = {
    2: 2,
    3: 4,
    4: 8
  }[c.star];
  const up = ((SUC.CUP_REWARD || {}).statUp || {
    1: 4,
    2: 8,
    3: 12
  })[c.star];
  if (pts && !skipPts) out.push(`能力ポイント +${pts}${c.rival ? `(ライバルに勝つと +${Math.round(pts * 1.5)})` : ''}`);
  if (pop) out.push(`人気 +${pop}`);
  if (R.stat && up) out.push(`${MSX_STAT_NAME[R.stat]} +${up}`);
  if (c.star >= 4) out.push('全能力 +4');
  out.push(...msxR3CupItems(SUC, c, s));
  if (c.scenario) out.push(c.sys === 'scerubin' ? `忠誠度 +5・次のごはんの効き目 ×${SUC.MEAL_WATCH_MULT || 1.5}` : 'シナリオのごほうび');
  return out.length ? out.join('・') : '賞金と修行チケット';
};
const msxR3Prizes = (SUC, c) => {
  const smile = Number(c.prizeMax) > Number(c.prize);
  const out = [{
    id: 'g',
    e: '💰',
    name: smile ? `賞金 ${msxFmt(c.prize)}〜${msxFmt(c.prizeMax)}G` : `賞金 ${msxFmt(c.prize)}G`,
    desc: smile ? `勝つともらえる賞金。機嫌がよいほど多くなる(最大 ${msxFmt(c.prizeMax)}G)。ごはんや買い物に使える` : '勝つともらえる賞金。ごはんや買い物に使える(負けても ★★ 以上は一部もらえる)'
  }];
  const ex = SUC.EX_BY_SYS ? SUC.EX_BY_SYS[c.sys] : null;
  if (ex && ex.rw && ex.rw.bag) Object.entries(ex.rw.bag).forEach(([k, n]) => {
    const it = typeof msxItemView === 'function' ? msxItemView(k) : {
      name: k,
      e: '🎁',
      desc: ''
    };
    out.push({
      id: k,
      e: it.e,
      img: it.img || null,
      name: `${it.name} ×${n}`,
      desc: it.desc,
      rare: true
    });
  });
  out.push({
    id: 'tk',
    e: '🎫',
    name: '修行チケット',
    desc: '賞金ランクが上がると1段ごとに +1(負けても獲得賞金の合計で上がる)'
  });
  const bpz = msxR3BeatPrize(SUC, c.prize);
  if (bpz) out.push(bpz);
  const ptsN = ex ? Number((ex.rw || {}).pts) : Number((SUC.CUP_REWARD && SUC.CUP_REWARD.pts || {
    1: 30,
    2: 60,
    3: 90,
    4: 120
  })[c.star]);
  const rvPts = SUC.RIVAL && Number(SUC.RIVAL.pts) > 0 ? Number(SUC.RIVAL.pts) : 1.5;
  if (Number.isFinite(ptsN) && ptsN > 0) out.push({
    id: 'pts',
    e: '🔷',
    name: `能力ポイント +${ptsN}`,
    desc: `勝つと能力ポイントがもらえる。「能力」の画面で、好きな能力に振り分けられる${c.rival ? `(ライバルに勝つと +${Math.round(ptsN * 1.5)})` : ''}`,
    pt: true
  });
  if (c.rival) {
    const rvAll = SUC.RIVAL && Number(SUC.RIVAL.all) > 0 ? Number(SUC.RIVAL.all) : 12;
    const rvDesc = `ライバルに勝つと、この大会の能力ポイントが ×${rvPts}・全能力 +${rvAll}・称号「${SUC.RIVAL && SUC.RIVAL.title || 'ライバルに勝った'}」`;
    if (Number.isFinite(ptsN) && ptsN > 0) out.push({
      id: 'rvpts',
      e: '⚔️',
      name: `ライバルに｜勝つと｜能力ポイント +${Math.round(ptsN * rvPts)}`,
      desc: rvDesc,
      rare: true,
      pt: true
    });
    out.push({
      id: 'rv',
      e: '⚔️',
      name: `ライバルに｜勝つと｜全能力 +${rvAll}`,
      desc: rvDesc,
      rare: true,
      pt: true
    });
  }
  const rw = msxR3CupReward(SUC, c, undefined, true);
  if (rw && rw !== '賞金と修行チケット') out.push({
    id: 'rw',
    e: ex && ex.four ? '🏆' : '✨',
    name: 'ごほうび',
    desc: rw,
    rare: !!(ex && (ex.four || ex.hard)),
    pt: true
  });
  return out;
};
const msxR3BeatPrize = (SUC, g) => {
  const n = typeof SUC.beatOfPrize === 'function' ? SUC.beatOfPrize(g) : 0;
  return n ? {
    id: 'bp',
    e: '🎵',
    name: `ビートP +${msxFmt(n)}`,
    desc: `優勝すると、｜本編のビートP｜(モンヒロビートのポイント)に｜${msxFmt(n)}P 足されます。｜ビートP交換所で｜使えます`,
    pt: true
  } : null;
};
const msxPh = str => String(str == null ? '' : str).replace(/｜/g, '\u200b');
const MsxR3PrizeName = ({
  name
}) => {
  const m = /^(.*?)[\s\u00a0]*([+＋][0-9,]+)$/.exec(String(name || ''));
  if (!m || !m[1]) return React.createElement("small", {
    className: "msx-kp"
  }, msxPh(name));
  return React.createElement("small", {
    className: "msx-kp"
  }, msxPh(m[1]), React.createElement("b", {
    style: {
      display: 'block',
      whiteSpace: 'nowrap',
      font: 'inherit'
    }
  }, m[2]));
};
const MsxR3PrizeBox = ({
  prizes,
  onPick
}) => {
  const gold = prizes.find(x => x.id === 'g');
  const rest = prizes.filter(x => x.id !== 'g').sort((a, b) => (a.pt ? 1 : 0) - (b.pt ? 1 : 0));
  return React.createElement(React.Fragment, null, gold ? React.createElement("button", {
    type: "button",
    className: "pzg",
    onClick: () => onPick(gold),
    "data-msx-r3-prize": "g"
  }, React.createElement("i", null, "賞金"), React.createElement("b", null, gold.name.replace(/^賞金 /, ''))) : null, rest.length ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "sub"
  }, "賞品"), React.createElement("div", {
    className: "pz"
  }, rest.map(x => React.createElement("button", {
    type: "button",
    key: x.id,
    className: `${x.rare ? 'rare' : ''}${x.pt ? ' pt' : ''}`,
    onClick: () => onPick(x),
    "data-msx-r3-prize": x.id
  }, React.createElement("span", null, typeof msxItemIco === 'function' ? msxItemIco(x) : x.e), React.createElement(MsxR3PrizeName, {
    name: x.name
  }))))) : null);
};
const msxR3PrizeChips = (SUC, c) => {
  let all = [];
  try {
    all = msxR3Prizes(SUC, c);
  } catch (e) {
    all = [];
  }
  return all.filter(x => !['g', 'tk', 'rv', 'rvpts'].includes(x.id)).map(x => {
    const m = /([+＋×][0-9,]+)$/.exec(String(x.name || '').replace(/｜/g, ''));
    return {
      ...x,
      n: m ? m[1] : ''
    };
  });
};
const MsxR3PrizeChips = ({
  SUC,
  c
}) => {
  const ch = msxR3PrizeChips(SUC, c);
  if (!ch.length) return React.createElement("span", {
    className: "pzc"
  });
  const show = ch.slice(0, 4);
  const more = ch.length - show.length;
  return React.createElement("span", {
    className: "pzc",
    "data-msx-r3-cup-prizes": c.id,
    "aria-label": `賞品 ${ch.map(x => String(x.name || '').replace(/｜/g, '')).join('・')}`
  }, show.map(x => React.createElement("span", {
    key: x.id,
    className: `pc${x.rare ? ' rare' : ''}`
  }, React.createElement("span", {
    className: "i"
  }, typeof msxItemIco === 'function' ? msxItemIco(x, '15px') : x.e), x.n ? React.createElement("small", null, x.n) : null)), more > 0 ? React.createElement("span", {
    className: "pc more"
  }, React.createElement("small", null, "+", more)) : null);
};
const MSX_R3_FC_CLASS = Object.freeze({
  easy: 'fc-e',
  good: 'fc-g',
  even: 'fc-v',
  hard: 'fc-h',
  none: 'fc-n'
});
function MsxR3Cup({
  run,
  setRun,
  v,
  ev,
  onBack,
  onActed
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const P = SUC.periodOf(s.turn);
  const lastTurn = Math.min(SUC.TOTAL_TURNS || 46, s.turn + (P.key === 'final' ? 0 : Math.max(0, P.left - 1)));
  const [vt, setVt] = useState(s.turn);
  const now = vt === s.turn;
  const cupsNow = Array.isArray(v.cups) ? v.cups : [];
  const cups = now ? cupsNow : typeof SUC.cupsOf === 'function' ? SUC.cupsOf({
    ...s,
    turn: vt
  }) : [];
  const [pick, setPick] = useState(() => {
    const c = cupsNow.find(x => x.entry && x.entry.ok);
    return c ? c.id : null;
  });
  const [win, setWin] = useState(null);
  const [prz, setPrz] = useState(null);
  const cur = cupsNow.find(c => c.id === pick) || null;
  const [engine, setEngine] = useState(typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE || null : null);
  const [tablesOk, setTablesOk] = useState(false);
  useEffect(() => {
    let alive = true;
    Promise.all([engine ? Promise.resolve(engine) : msxR3LoadEngine(), msxR3LoadTables()]).then(([e]) => {
      if (!alive) return;
      setTablesOk(true);
      if (e) setEngine(e);
    }).catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  const oddsBy = useMemo(() => {
    const out = {};
    if (!engine || !tablesOk || typeof monsucOdds !== 'function') return out;
    cupsNow.forEach(c => {
      if (!c.entry || !c.entry.ok) return;
      try {
        const f = msxR3Fight(engine, SUC, {
          ...run,
          s: {
            ...s,
            battle: {
              kind: 'cup',
              id: c.id,
              sys: c.sys,
              star: c.star,
              rival: c.rival || null,
              round: 0
            }
          }
        });
        const o = f && f.input ? monsucOdds(engine, f.input) : null;
        if (o) out[c.id] = o;
      } catch (_) {}
    });
    return out;
  }, [engine, tablesOk, s.turn, s.stats, s.techs, cupsNow.length]);
  const go = skip => {
    if (!cur || !cur.entry || !cur.entry.ok) return;
    const r = SUC.act(s, {
      kind: 'cup',
      id: cur.id
    });
    if (!r.out.ok) return;
    const next = {
      ...run,
      s: r.state,
      out: null,
      r3skip: skip ? true : undefined,
      log: [...(run.log || []), {
        turn: s.turn,
        t: `${msxR3CupName(cur.sys, cur.name)}に出た`
      }].slice(-20)
    };
    onActed(next);
  };
  const cal = msxCalendar(s.turn);
  const calV = msxCalendar(vt);
  useMsxR3Lines(s.aid);
  const nOk = cupsNow.filter(c => c.entry && c.entry.ok).length;
  const openTexts = nOk ? [`「今月は ${nOk}つ 出られるよ! 出ると1ターン使うから、トレーニングとどっちにするか考えてね」`, `「出られる大会が ${nOk}つ あるよ。賞品もチェックしてみて!」`, `「${cur ? msxR3CupName(cur.sys, cur.name) : '大会'}、気になるね。体力は大丈夫?」`, `「大会は1ターン使うよ。調子がいいなら行ってみよ!」`] : P.key === 'final' ? ['「最後の期は、ヒーローズファイナルだけだよ。それまではトレーニングや修行で仕上げよう!」'] : ['「今月は出られる大会がないみたい。トレーニングでじっくり力をつけよ!」', '「出られる大会が今月は無いよ。次の月の予定も見てみてね」'];
  const openLine = {
    t: msxR3Q(openTexts[Math.abs(Number(s.turn) || 0) % openTexts.length]),
    e: null
  };
  const rankStep = typeof SUC.rankStepOf === 'function' ? SUC.rankStepOf(s) : 0;
  const rank = rankStep ? {
    name: SUC.rankNameOf(rankStep)
  } : null;
  const kindOf = c => c.scenario ? 'シナリオ' : c.ex || c.grade ? MSX_R3_CUP_GRADE[c.grade] || '' : (SUC.CUP_SYS[c.sys] || {}).stat ? '自慢' : (SUC.CUP_SYS[c.sys] || {}).dist !== undefined ? '間合い' : (SUC.CUP_SYS[c.sys] || {}).type ? 'タイプ' : ['spring', 'summer', 'autumn', 'winter'].includes(c.sys) ? '四季' : 'ふつう';
  const wc = win ? cups.find(c => c.id === win) : null;
  const wcOk = !!(wc && now && wc.entry && wc.entry.ok);
  const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: "v-scene low",
    style: {
      flex: '0 0 auto',
      minHeight: 128
    }
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monhero_town.jpg",
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("img", {
    className: "rcv-myua",
    src: msxBody(s.aid, 'happy'),
    alt: "",
    style: {
      position: 'absolute',
      left: '-2%',
      bottom: '-98%',
      height: '190%',
      width: 'auto',
      maxWidth: 'none'
    }
  }), React.createElement("div", {
    className: "v-ev-h cup"
  }, "大会の受付"), React.createElement("div", {
    className: "v-ibub",
    style: {
      left: '38%',
      top: 'auto',
      bottom: 8
    }
  }, openLine.t)), React.createElement("div", {
    className: "v-cupmon"
  }, React.createElement("button", {
    type: "button",
    className: "ar",
    disabled: vt <= s.turn,
    onClick: () => setVt(t => Math.max(s.turn, t - 1)),
    "aria-label": "前の月"
  }, "◀"), React.createElement("b", null, calV.year, "年目 ", calV.month, "月", now ? React.createElement("small", {
    className: "now"
  }, "今月") : React.createElement("small", null, "予定")), React.createElement("button", {
    type: "button",
    className: "ar",
    disabled: vt >= lastTurn,
    onClick: () => setVt(t => Math.min(lastTurn, t + 1)),
    "aria-label": "次の月",
    "data-msx-r3-next-month": true
  }, "▶")), React.createElement("div", {
    className: "v-cups"
  }, cups.length ? cups.map(c => {
    const ok = now && c.entry && c.entry.ok;
    const fc = now && oddsBy[c.id] || (typeof SUC.forecastOf === 'function' ? SUC.forecastOf(s, c) : null);
    const cls = `${!(c.entry && c.entry.ok) ? 'ng' : now && c.id === pick ? 'sel' : c.rival ? 'rv' : c.done ? 'won' : ''}${c.ex ? ` ex g-${c.grade || 'gold'}` : c.grade ? ` g-${c.grade}` : ''}${c.hard ? ' hard' : ''}${now ? '' : ' later'}`;
    return React.createElement("button", {
      type: "button",
      key: c.id,
      className: `v-cup v-cup2 ${cls}`,
      onClick: () => {
        if (ok) setPick(c.id);
        setWin(c.id);
      },
      "data-msx-r3-cup": c.id
    }, React.createElement("div", {
      className: "lg"
    }, React.createElement("span", {
      className: "e"
    }, c.scenario ? '📖' : MSX_R3_CUP_ICON[c.sys] || '🏆'), fc ? React.createElement("span", {
      className: `fcst ${MSX_R3_FC_CLASS[fc.key] || ''}`
    }, fc.key === 'none' ? 'ほぼ無理' : fc.label) : null), React.createElement("div", {
      className: "tx"
    }, React.createElement("b", null, c.scenario ? c.name : msxR3CupName(c.sys, c.name)), React.createElement("div", {
      className: "hd"
    }, React.createElement("span", {
      className: "gr2"
    }, kindOf(c)), React.createElement("span", {
      className: "cs"
    }, msxR3Stars(c.star)), c.done ? React.createElement("span", {
      className: "dn"
    }, "優勝済") : null), !(c.entry && c.entry.ok) ? React.createElement("span", {
      className: "why"
    }, "✖ ", msxR3WhyText(c.entry, s)) : React.createElement("span", {
      className: "ok"
    }, "出場できます"), c.rival ? React.createElement("span", {
      className: "rvl"
    }, React.createElement(MsxRivalOwnerIcon, {
      rival: c.rival,
      size: 20
    }), React.createElement(MsxRivalThumb, {
      rival: c.rival
    }), React.createElement("b", null, "ライバル ", c.rival.name), c.rival.breeder ? React.createElement("small", null, msxBreederLabel(c.rival.breeder, c.rival.kind)) : null) : null, React.createElement("div", {
      className: "gr"
    }, React.createElement(MsxR3PrizeChips, {
      SUC: SUC,
      c: c
    }), React.createElement("span", {
      className: "g"
    }, Number(c.prizeMax) > Number(c.prize) ? React.createElement(React.Fragment, null, React.createElement("small", null, "最大"), msxFmt(c.prizeMax)) : msxFmt(c.prize), React.createElement("small", null, "G")))), c.rival ? React.createElement("span", {
      className: "rvb"
    }, "能力ポイント1.5倍") : null, React.createElement("i", {
      className: "v-tapmk",
      "aria-hidden": "true"
    }));
  }) : React.createElement("div", {
    className: "msx-note"
  }, P.key === 'final' ? '最後の期は、ヒーローズファイナルだけです' : now ? '今月の大会はありません' : 'この月の大会はありません')), React.createElement("div", {
    className: "v-cupnote msx-kp",
    "data-msx-r3-cupnote": true
  }, msxPh('出ると 1戦だけ・｜1ターン使う・｜体力は減りません・｜勝つと賞金と賞品。')), wc ? React.createElement("div", {
    className: "v-cupwin",
    onClick: () => {
      setWin(null);
      setPrz(null);
    },
    "data-msx-r3-cupwin": true
  }, React.createElement("div", {
    className: "in",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "h"
  }, wcOk ? '大会参加確認' : '大会の詳細'), wcOk ? null : React.createElement("div", {
    className: "q ng",
    style: {
      marginTop: 0
    }
  }, now ? `この大会には出られません(${msxR3WhyText(wc.entry, s)})` : 'この大会は、その月になると出られます'), React.createElement("div", {
    className: `sign g-${wc.grade || 'n'}`
  }, React.createElement("span", {
    className: "e"
  }, wc.scenario ? '📖' : MSX_R3_CUP_ICON[wc.sys] || '🏆'), React.createElement("b", null, wc.scenario ? wc.name : msxR3CupName(wc.sys, wc.name)), React.createElement("small", null, kindOf(wc), " ", msxR3Stars(wc.star))), wc.rival ? React.createElement("div", {
    className: "rvl",
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 5,
      marginTop: 8,
      fontSize: 12,
      fontWeight: 900,
      color: '#be123c'
    }
  }, React.createElement(MsxRivalOwnerIcon, {
    rival: wc.rival,
    size: 22
  }), React.createElement(MsxRivalThumb, {
    rival: wc.rival,
    size: 22,
    imgStyle: {
      width: 22,
      height: 22,
      borderRadius: '50%',
      objectFit: 'cover',
      objectPosition: '50% 20%'
    }
  }), React.createElement("span", null, "ライバル: ", wc.rival.name, wc.rival.breeder ? `(${msxBreederLabel(wc.rival.breeder, wc.rival.kind)})` : '')) : null, React.createElement("div", {
    className: "sub"
  }, "獲得物"), React.createElement(MsxR3PrizeBox, {
    prizes: msxR3Prizes(SUC, wc),
    onPick: setPrz
  }), wcOk ? React.createElement("div", {
    className: "q"
  }, "この大会に参加しますか?") : null, React.createElement("div", {
    className: "bt"
  }, wcOk ? React.createElement(React.Fragment, null, React.createElement("button", {
    type: "button",
    onClick: () => setWin(null)
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => {
      setPick(wc.id);
      setWin(null);
      if (cur && cur.id === wc.id) go(false);else {
        const r = SUC.act(s, {
          kind: 'cup',
          id: wc.id
        });
        if (r.out.ok) onActed({
          ...run,
          s: r.state,
          out: null,
          log: [...(run.log || []), {
            turn: s.turn,
            t: `${msxR3CupName(wc.sys, wc.name)}に出た`
          }].slice(-20)
        });
      }
    },
    "data-msx-r3-yes": true
  }, "はい")) : React.createElement("button", {
    type: "button",
    onClick: () => setWin(null),
    "data-msx-r3-close": true
  }, "閉じる")), prz ? React.createElement("div", {
    className: "det",
    onClick: () => setPrz(null)
  }, React.createElement("div", {
    className: "dbox"
  }, React.createElement("div", {
    className: "e"
  }, typeof msxItemIco === 'function' ? msxItemIco(prz) : prz.e), React.createElement("b", null, msxPh(prz.name)), React.createElement("p", {
    className: "msx-kp"
  }, msxPh(prz.desc)), SUC.ITEMS && SUC.ITEMS[prz.id] ? React.createElement("div", {
    className: "own",
    "data-msx-r3-prize-own": prz.id
  }, React.createElement("i", null, "所持数"), React.createElement("span", null, s.bag && s.bag[prz.id] || 0)) : null)) : null)) : null);
  const foot = React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    className: cur && cur.done && cur.entry.ok ? 'on' : 'off',
    disabled: !(cur && cur.done && cur.entry.ok),
    onClick: () => go(true),
    "data-msx-r3-skip": true
  }, "⏩ スキップ"), React.createElement("button", {
    type: "button",
    className: "go",
    disabled: !(cur && cur.entry && cur.entry.ok),
    onClick: () => {
      setVt(s.turn);
      setWin(cur.id);
    },
    "data-msx-r3-enter": true
  }, cur ? '出場 ▶' : '大会を選ぶ'));
  return React.createElement(MsxR3Frame, {
    run: run,
    onBack: onBack,
    body: body,
    foot: foot,
    rankName: rank ? rank.name : ''
  });
}
function MsxR3Bracket({
  run,
  s,
  v,
  ev,
  b,
  name,
  opp,
  foeName,
  skip,
  debug,
  settle,
  result,
  toCard,
  onPause
}) {
  const br = msxSuc.SUC.bracketOf(s) || {
    entrants: [],
    rounds: [[], []],
    final: [0, 4],
    pop: []
  };
  const E = br.entrants;
  const r1 = br.rounds[0] || [];
  const r2 = br.rounds[1] || [];
  const fi = br.final && br.final[1] || 4;
  const [stage, setStage] = useState(0);
  useEffect(() => {
    const ts = [setTimeout(() => setStage(1), 1200), setTimeout(() => setStage(2), 3000), setTimeout(() => setStage(3), 4800)];
    return () => ts.forEach(clearTimeout);
  }, []);
  const [vh, setVh] = useState(() => typeof window !== 'undefined' ? window.innerHeight : 844);
  useEffect(() => {
    const f = () => setVh(window.innerHeight);
    window.addEventListener('resize', f);
    return () => window.removeEventListener('resize', f);
  }, []);
  const RH = Math.max(34, Math.min(50, Math.floor((vh - 500) / 8)));
  const no = br.pop && br.pop.length === E.length ? br.pop : E.map((_, i) => i + 1);
  const nm = e => e.you ? run.nick : e.name || msxMonName(e.species);
  const out = i => stage >= 1 && !r1.includes(i) || stage >= 2 && r1.includes(i) && !r2.includes(i);
  const X = [0, 16, 32, 48, 64];
  const yOf = i => i * RH + RH / 2;
  const m1 = [0, 1, 2, 3].map(k => (yOf(2 * k) + yOf(2 * k + 1)) / 2);
  const m2 = [0, 1].map(j => (m1[2 * j] + m1[2 * j + 1]) / 2);
  const m3 = (m2[0] + m2[1]) / 2;
  const pair = (a, c, lv) => `M${X[lv]} ${a}H${X[lv + 1]}M${X[lv]} ${c}H${X[lv + 1]}M${X[lv + 1]} ${a}V${c}`;
  const base = [0, 1, 2, 3].map(k => pair(yOf(2 * k), yOf(2 * k + 1), 0)).join('') + pair(m1[0], m1[1], 1) + pair(m1[2], m1[3], 1) + pair(m2[0], m2[1], 2) + `M${X[3]} ${m3}H${X[4]}`;
  const wins = [];
  if (stage >= 1) r1.forEach((w, k) => wins.push({
    d: `M${X[0]} ${yOf(w)}H${X[1]}V${m1[k]}`,
    key: `a${k}`
  }));
  if (stage >= 2) r2.forEach((w, j) => wins.push({
    d: `M${X[1]} ${m1[2 * j + (w === r1[2 * j] ? 0 : 1)]}H${X[2]}V${m2[j]}`,
    key: `b${j}`
  }));
  if (stage >= 3) [0, 1].forEach(j => wins.push({
    d: `M${X[2]} ${m2[j]}H${X[3]}`,
    key: `c${j}`
  }));
  const top = E[no.indexOf(1)] || E[0];
  const upsets = r1.filter(w => w !== 0 && w !== fi && no[w] >= 5);
  const foeNo = no[fi];
  const lines = [top && top.you ? React.createElement(React.Fragment, null, "「", React.createElement("b", null, "1番人気は ", run.nick, "!"), " まずは 1回戦から 見ていこう」") : React.createElement(React.Fragment, null, "「", React.createElement("b", null, "1番人気は ", top && top.champ ? '王者の ' : '', top ? nm(top) : '', "!"), " ", run.nick, "の1回戦は これからだよ」"), upsets.length ? React.createElement(React.Fragment, null, "「", React.createElement("b", null, "大穴! ", nm(E[upsets[0]])), " が 勝ち上がったぞ! ", run.nick, "も 1回戦を 勝ち上がり!」") : React.createElement(React.Fragment, null, "「1回戦が おわったよ。", React.createElement("b", null, run.nick), "は 順当に 勝ち上がり!」"), foeNo >= 4 ? React.createElement(React.Fragment, null, "「", React.createElement("b", null, "大穴! ", foeName), " 決勝まで きたぞ! ", run.nick, "は 準決勝も 勝って 決勝へ!」") : React.createElement(React.Fragment, null, "「準決勝も おわったよ。", React.createElement("b", null, run.nick), "は 決勝へ! 反対の山からは ", React.createElement("b", null, foeName), "」")];
  const finalLine = (() => {
    const l = msxR3Line('turn.cup.before', run, {
      cup: name,
      rival: opp.rival ? foeName : ''
    }, '');
    return l.t ? l.t : null;
  })() || (opp.rival ? React.createElement(React.Fragment, null, "「決勝の相手は ", React.createElement("b", null, "ライバルの ", foeName), "! 勝てば 能力ポイントが1.5倍!」") : opp.champ ? React.createElement(React.Fragment, null, "「決勝の相手は ", React.createElement("b", null, "王者の ", foeName), "! ", opp.note || '強敵だよ', "。胸を借りるつもりでいこう!」") : React.createElement(React.Fragment, null, "「決勝の相手は ", React.createElement("b", null, foeName), "。", opp.note || 'しっかり見ていこう', "!」"));
  const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: "v-bk1"
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monhero_plaza_evening.jpg",
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "tt"
  }, name, b.retry ? `(再挑戦 ${b.retry}回目)` : '')), React.createElement("div", {
    className: "v-bkc",
    "data-msx-r3-bracket": stage
  }, React.createElement("div", {
    className: "rows"
  }, E.map((x, i) => {
    const k = x.you ? 'me' : x.rival ? 'rv' : x.champ ? 'ch' : '';
    return React.createElement("div", {
      key: i,
      className: `v-br ${k}${i === 0 || i === fi ? ' mine' : ''}${out(i) ? ' out' : ''}`,
      style: {
        height: RH
      },
      "data-msx-r3-brrow": i
    }, React.createElement("b", {
      className: "no"
    }, no[i]), React.createElement("span", {
      className: "nm"
    }, nm(x), x.champ ? React.createElement("em", {
      className: "mk ch"
    }, "👑王者") : null, x.rival ? React.createElement("em", {
      className: "mk rv"
    }, "ライバル") : null, x.you ? React.createElement("em", {
      className: "mk me"
    }, "あなた") : null), React.createElement("i", {
      className: "cn"
    }), React.createElement("span", {
      className: "fc2"
    }, React.createElement(MsxRivalThumb, {
      rival: x,
      size: 26
    })));
  })), React.createElement("div", {
    className: "rt",
    style: {
      height: RH * 8
    }
  }, React.createElement("svg", {
    className: "v-brl",
    width: "64",
    height: RH * 8,
    viewBox: `0 0 64 ${RH * 8}`
  }, React.createElement("path", {
    className: "bs",
    d: base
  }), wins.map(w => React.createElement("path", {
    key: w.key,
    className: "wl",
    d: w.d,
    pathLength: "1"
  }))), React.createElement("div", {
    className: "win"
  }, React.createElement("span", null, "🏆"), React.createElement("b", null, "優勝")))), stage >= 3 ? React.createElement("div", {
    className: "v-bnt"
  }, React.createElement("b", null, "決勝は ", run.nick, " VS ", foeName)) : null, React.createElement("div", {
    className: "v-ann"
  }, React.createElement("div", {
    className: "pic"
  }, React.createElement("img", {
    src: msxFace(s.aid, 'excited'),
    alt: ""
  }), React.createElement("span", null, "解説")), React.createElement("div", {
    className: "tx"
  }, stage >= 3 ? finalLine : lines[stage]), stage < 3 ? React.createElement("button", {
    type: "button",
    className: "sk",
    onClick: () => setStage(3),
    "data-msx-r3-bsk": true
  }, "スキップ ⏭") : null));
  const foot = debug ? React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    onClick: () => settle(false)
  }, "負けたことにする"), React.createElement("button", {
    type: "button",
    className: "on",
    onClick: () => settle(true),
    "data-msx-r3-dbgwin": true
  }, "勝ったことにする(デバッグ)"), React.createElement("button", {
    type: "button",
    className: "go",
    onClick: toCard,
    "data-msx-r3-tocard": true
  }, "⚔ 試合へ ▶")) : React.createElement("div", {
    className: "v-ft"
  }, skip ? React.createElement("button", {
    type: "button",
    className: "on",
    style: {
      flex: 1.6
    },
    onClick: result,
    "data-msx-r3-bskip": true
  }, "⏩ スキップ(結果だけ)") : React.createElement("button", {
    type: "button",
    className: "on",
    style: {
      flex: 1.6
    },
    onClick: result,
    "data-msx-r3-bresult": true
  }, "⏩ 結果だけ見る"), React.createElement("button", {
    type: "button",
    className: "go",
    onClick: toCard,
    "data-msx-r3-tocard": true
  }, "⚔ 試合へ ▶"));
  return React.createElement(MsxR3Frame, {
    run: run,
    back: "中断",
    onBack: onPause,
    body: body,
    foot: foot
  });
}
const msxR3WinWord = (kind, round) => {
  const n = msxSuc && msxSuc.SUC && Array.isArray(msxSuc.SUC.SUMMIT) ? msxSuc.SUC.SUMMIT.length : 3;
  return kind === 'summit' && Number.isInteger(round) && round < n - 1 ? '勝ち抜け!' : '優勝!';
};
const msxR3Diff = (a, b) => {
  const d = {
    apt: [0, 1, 2, 3].filter(i => ((b.aptUp || [])[i] || 0) > ((a.aptUp || [])[i] || 0)),
    fame: b.fame - a.fame,
    pts: b.pts - a.pts,
    tickets: b.tickets - a.tickets,
    pop: b.pop - a.pop,
    stats: {},
    titles: (b.titles || []).filter(t => !(a.titles || []).includes(t)),
    sand: ((b.items || {}).sand || 0) - ((a.items || {}).sand || 0)
  };
  MSX_STATS.forEach(k => {
    const g = b.stats[k] - a.stats[k];
    if (g) d.stats[k] = g;
  });
  d.beat = Math.max(0, (Number(b.beatEarned) || 0) - (Number(a.beatEarned) || 0));
  const loyOf = x => Math.max(0, Math.min(100, (Number(x.ama) || 0) + (Number(x.fear) || 0)));
  d.loy = loyOf(b) - loyOf(a);
  d.rankFrom = Number(a.fameRank) || 0;
  d.rankTo = Number(b.fameRank) || 0;
  d.fameGain = Math.max(0, (Number(b.fameTotal) || 0) - (Number(a.fameTotal) || 0));
  d.items = {};
  Object.keys(b.bag || {}).forEach(k => {
    const g = (Number((b.bag || {})[k]) || 0) - (Number((a.bag || {})[k]) || 0);
    if (g > 0) d.items[k] = g;
  });
  return d;
};
const msxR3RankName = step => {
  const S = msxSuc && msxSuc.SUC ? msxSuc.SUC : null;
  return S && typeof S.rankNameOf === 'function' ? S.rankNameOf(step) : String(step);
};
const MSX_R3_RANK_COL = [['#c9f1fb', '#6fb8c9'], ['#86e3a0', '#2f9e5a'], ['#ff8a4c', '#c2410c'], ['#9cc8f2', '#4b7aa8'], ['#ffe066', '#c99a06'], ['#d9a6ff', '#7c4dbd'], ['#ff6b7f', '#b4233c'], ['#3fc1c9', '#1d6f75'], ['#a77be0', '#4a2577']];
const MSX_R3_RANK_CSS = `
.msx-rk{margin:4px 10px 0;padding:7px 8px 8px;border-radius:12px;background:#0f172acc;container-type:inline-size}
.msx-rk .rk-tot{display:flex;align-items:baseline;justify-content:center;gap:6px;flex-wrap:wrap;line-height:1.1}
.msx-rk .rk-tot b{font-size:clamp(20px,7.5cqw,30px);font-weight:900;color:#fff7d6;letter-spacing:.02em;font-variant-numeric:tabular-nums}
.msx-rk .rk-tot i{font-style:normal;font-size:clamp(11px,3.6cqw,14px);font-weight:900;color:#fb923c;white-space:nowrap}
.msx-rk .rk-hd{display:flex;align-items:center;gap:8px;margin:2px 0 4px;font-size:11px;font-weight:800;color:#fde68a}
.msx-rk .rk-hd:before,.msx-rk .rk-hd:after{content:'';flex:1 1 0;height:1px;background:#fde68a66}
.msx-rk .rk-row{position:relative;height:20px;margin-top:1px}
.msx-rk .rk-bar{position:absolute;top:0;bottom:0;right:0}
.msx-rk .rk-tri{position:absolute;top:0;bottom:0}
.msx-rk .rk-nm{position:absolute;top:0;bottom:0;display:flex;align-items:center;justify-content:center;transform:translateX(-50%);white-space:nowrap;font-size:10.5px;font-weight:900;color:#fff;text-shadow:0 0 2px #000,0 0 2px #000,0 1px 2px #000}
.msx-rk .rk-amt{position:absolute;top:0;bottom:0;right:6px;display:flex;align-items:center;font-size:10.5px;font-weight:900;color:#fff;text-shadow:0 1px 2px #0009;white-space:nowrap;font-variant-numeric:tabular-nums}
.msx-rk .rk-row.off .rk-bar,.msx-rk .rk-row.off .rk-tri{filter:saturate(.45) brightness(.72)}
.msx-rk .rk-row.off .rk-amt{color:#cbd5e1}
.msx-rk .rk-row.me .rk-bar{box-shadow:inset 0 0 0 2px #fff}
.msx-rk .rk-tag{position:absolute;top:2px;bottom:2px;left:0;display:flex;align-items:center;justify-content:center;padding:0 9px 0 6px;border-radius:5px 0 0 5px;clip-path:polygon(0 0,calc(100% - 7px) 0,100% 50%,calc(100% - 7px) 100%,0 100%);font-size:9.5px;font-weight:900;letter-spacing:.04em;color:#fff;background:#4caf50}
.msx-rk .rk-tag.up{background:#ef4444;color:#fff7d6}
.msx-rk .rk-nm.dk,.msx-rk .rk-amt.dk{color:#1e1b4b;text-shadow:0 0 2px #fff,0 0 2px #fff}
.msx-rk .rk-tot em.gn{font-style:normal;font-size:clamp(16px,5.6cqw,22px);font-weight:900;color:#4ade80;white-space:nowrap;animation:msx-rk-tag .5s cubic-bezier(.3,1.6,.6,1) 1.2s both}
.msx-rk .rk-tot small{flex-basis:100%;text-align:center;font-size:11px;font-weight:800;color:#fde68a}
.msx-rk .rk-row.me .rk-bar{animation:msx-rk-glow 1.2s ease-in-out .6s 2 alternate}
.msx-rk .rk-tag{animation:msx-rk-tag .5s cubic-bezier(.3,1.6,.6,1) .9s both}
@keyframes msx-rk-glow{to{box-shadow:inset 0 0 0 2px #fff,0 0 14px 3px #fde047}}
@keyframes msx-rk-tag{from{opacity:0;transform:scale(2.2)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.msx-rk .rk-row.me .rk-bar,.msx-rk .rk-tag{animation:none}}
`;
const msxR3Bright = (hex, lim = 170) => {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = n >> 16,
    g = n >> 8 & 255,
    b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > lim;
};
function MsxR3CountUp({
  from,
  to,
  ms = 900
}) {
  const reduce = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [v, setV] = useState(reduce || !(from < to) ? to : from);
  useEffect(() => {
    if (reduce || !(from < to)) {
      setV(to);
      return undefined;
    }
    const t0 = Date.now();
    let raf = 0;
    const tick = () => {
      const k = Math.min(1, (Date.now() - t0) / ms);
      setV(Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    const st = setTimeout(() => {
      raf = requestAnimationFrame(tick);
    }, 350);
    return () => {
      clearTimeout(st);
      cancelAnimationFrame(raf);
    };
  }, [from, to]);
  return React.createElement(React.Fragment, null, msxFmt(v));
}
function MsxR3RankPyramid({
  step,
  up,
  total,
  gain
}) {
  const S = msxSuc && msxSuc.SUC ? msxSuc.SUC : null;
  const R = S && S.FAME_RANK ? S.FAME_RANK : [];
  if (!R.length) return null;
  const N = R.length;
  const cond = x => x.cond === 'debut' ? 'デビュー戦出場' : x.cond === 'win' ? '1勝' : `${msxFmt(x.min)}G`;
  const CX = 39;
  const HALF = 33;
  const t = Number(total);
  const g = Number(gain);
  return React.createElement("div", {
    className: "msx-rk",
    "data-msx-r3-rank": true,
    "data-msx-r3-rank-step": step
  }, React.createElement("style", null, MSX_R3_RANK_CSS), Number.isFinite(t) ? React.createElement("div", {
    className: "rk-tot",
    "data-msx-r3-rank-total": true
  }, React.createElement("small", null, "累計の賞金"), Number.isFinite(g) && g > 0 ? React.createElement(React.Fragment, null, React.createElement("i", null, msxFmt(Math.max(0, t - g)), "G →"), React.createElement("b", null, React.createElement(MsxR3CountUp, {
    from: Math.max(0, t - g),
    to: Math.max(0, t)
  }), "G"), React.createElement("em", {
    className: "gn",
    "data-msx-r3-rank-gain": true
  }, "+", msxFmt(g), "G")) : React.createElement("b", null, msxFmt(Math.max(0, t)), "G")) : null, React.createElement("div", {
    className: "rk-hd"
  }, "賞金ランク"), R.map((x, i) => i).reverse().map(i => {
    const x = R[i];
    const me = i + 1 === step;
    const k = N - i;
    const hwB = HALF * k / N;
    const hwT = HALF * (k - 1) / N;
    const col = MSX_R3_RANK_COL[i] || MSX_R3_RANK_COL[MSX_R3_RANK_COL.length - 1];
    const triL = CX - hwB;
    const triW = hwB * 2;
    const cut = triW > 0 ? (hwB - hwT) / triW * 100 : 50;
    return React.createElement("div", {
      key: i,
      className: `rk-row${i + 1 <= step ? '' : ' off'}${me ? ' me' : ''}`,
      "data-msx-r3-rank-row": i + 1
    }, React.createElement("span", {
      className: "rk-bar",
      style: {
        left: `${CX + hwT}%`,
        background: `linear-gradient(90deg, ${col[1]}, ${col[1]}dd)`
      }
    }), React.createElement("span", {
      className: "rk-tri",
      style: {
        left: `${triL}%`,
        width: `${triW}%`,
        background: `linear-gradient(180deg, #ffffff66, ${col[0]} 45%, ${col[0]})`,
        clipPath: `polygon(${cut}% 0, ${100 - cut}% 0, 100% 100%, 0 100%)`
      }
    }), React.createElement("span", {
      className: `rk-nm${msxR3Bright(col[0]) ? ' dk' : ''}`,
      style: {
        left: `${CX}%`
      }
    }, x.name), React.createElement("span", {
      className: `rk-amt${msxR3Bright(col[1], 150) ? ' dk' : ''}`
    }, cond(x)), me ? React.createElement("span", {
      className: `rk-tag${up ? ' up' : ''}`,
      style: {
        left: `${Math.max(0, triL - 15)}%`
      },
      "data-msx-r3-rank-tag": up ? 'up' : 'keep'
    }, up ? 'UP!' : 'KEEP') : null);
  }));
}
const msxR3GainItems = (d, s) => {
  const o = [];
  if (d.pop) o.push({
    k: 'pop',
    e: '⭐',
    name: '人気',
    from: s.pop - d.pop,
    to: s.pop,
    max: 100
  });
  Object.entries(d.stats || {}).forEach(([k, g]) => {
    if (g) o.push({
      k,
      e: MSX_STAT_ICON[k],
      name: MSX_STAT_NAME[k],
      from: s.stats[k] - g,
      to: s.stats[k],
      max: 999
    });
  });
  return o;
};
const msxR3PrizeRows = (d, s, rival) => {
  const rows = [];
  if (d.rankTo > d.rankFrom) rows.push(['🏆', '賞金ランク', `${msxR3RankName(d.rankFrom || 0)} → ${msxR3RankName(d.rankTo)}`, 'new', 'UP']);else if (d.rankTo > 0) rows.push(['🏆', '賞金ランク', `${msxR3RankName(d.rankTo)}(KEEP)`, '', '']);
  (d.titles || []).forEach(t => rows.push(['🏅', '称号', `「${typeof msxR3TitleName === 'function' ? msxR3TitleName(t) : t}」を手に入れた!`, 'new', 'NEW']));
  (d.apt || []).forEach(i => rows.push(['📏', '間合い適性', `「${['零', '近', '中', '遠'][i]}」の間合い適性が1段上がった!`, 'new', 'UP']));
  const stUp = MSX_STATS.filter(k => (d.stats || {})[k] > 0).map(k => `${MSX_STAT_NAME[k]} +${d.stats[k]}`);
  if (stUp.length) rows.push(['💪', '能力', stUp.join('・'), '', '']);
  if (d.loy > 0) rows.push(['🤝', '忠誠度', `+${d.loy}`, '', '']);
  if (d.pop > 0) rows.push(['⭐', '人気', `+${d.pop}`, '', '']);
  if (d.pts) rows.push(['🔷', '能力ポイント', `+${d.pts}(いま ${s.pts})${rival ? '・ライバルに勝って ×1.5' : ''}`, '', '']);
  if (d.tickets) rows.push(['🎫', '修行チケット', `+${d.tickets}(${s.tickets - d.tickets}枚 → ${s.tickets}枚)`, '', '']);
  if (d.fame) rows.push(['💰', '賞金', `+${msxFmt(d.fame)}G(所持 ${msxFmt(s.fame - d.fame)}G → ${msxFmt(s.fame)}G)`, '', '']);
  if (d.beat) rows.push(['🎵', 'ビートP', `+${msxFmt(d.beat)}(本編のビートPに足されます)`, 'new', 'GET']);
  if (d.sand) rows.push(['⏳', '時渡りの砂時計', `+${d.sand}`, '', '']);
  Object.entries(d.items || {}).forEach(([k, n]) => {
    const S = msxSuc && msxSuc.SUC ? msxSuc.SUC : null;
    const it = S && S.ITEMS ? S.ITEMS[k] : null;
    rows.push([typeof msxItemView === 'function' && typeof msxItemIco === 'function' ? msxItemIco(msxItemView(k)) : typeof MSX_EXTRA_ITEM !== 'undefined' && MSX_EXTRA_ITEM[k] && MSX_EXTRA_ITEM[k].e || '🎁', it ? it.name : k, `×${n}(この育成の中で使える)`, 'new', 'GET']);
  });
  return rows;
};
const MSX_R3_INTRO_MS = 2400;
const MSX_R3_INTRO_CSS = `
.msx-cupin{position:relative;flex:1 1 0;min-height:max(260px,calc(var(--mh-vh) - 100px));border-radius:16px;overflow:hidden;cursor:pointer;background:#1e1b4b;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}
.msx-cupin .bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:msxCupinBg 2.6s ease-out both}
.msx-cupin .sh{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 42%,rgba(15,13,36,.05),rgba(15,13,36,.6))}
.msx-cupin .crest{position:relative;width:min(46vw,190px);aspect-ratio:1/1.08;display:grid;place-items:center;animation:msxCupinCrest .6s cubic-bezier(.2,1.4,.4,1) .1s both;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55))}
.msx-cupin .crest::before,.msx-cupin .crest::after{content:"";position:absolute;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
.msx-cupin .crest::before{inset:0;background:var(--c1,#e2e8f0)}
.msx-cupin .crest::after{inset:9%;background:var(--c2,#64748b)}
.msx-cupin .crest .e{position:relative;z-index:1;font-size:min(20vw,84px);line-height:1;filter:drop-shadow(0 3px 0 rgba(0,0,0,.35))}
.msx-cupin .crest.t-debut{--c1:#bbf7d0;--c2:linear-gradient(160deg,#22c55e,#15803d)}
.msx-cupin .crest.t-s1{--c1:#e2e8f0;--c2:linear-gradient(160deg,#94a3b8,#475569)}
.msx-cupin .crest.t-s2{--c1:#e0f2fe;--c2:linear-gradient(160deg,#7dd3fc,#2563eb)}
.msx-cupin .crest.t-s3{--c1:#fed7aa;--c2:linear-gradient(160deg,#fb923c,#b45309)}
.msx-cupin .crest.t-s4,.msx-cupin .crest.t-final{--c1:#fef08a;--c2:linear-gradient(160deg,#facc15,#a16207)}
.msx-cupin .logo{position:relative;text-align:center;padding:0 12px;animation:msxCupinLogo .5s ease-out .45s both}
.msx-cupin .logo small{display:inline-block;font-size:12px;font-weight:900;color:#1e1b4b;background:#fde68a;border-radius:99px;padding:2px 12px;margin-bottom:4px;letter-spacing:.06em}
.msx-cupin .logo b{display:block;font-size:min(9vw,34px);font-weight:900;color:#fff;line-height:1.15;-webkit-text-stroke:2px #1e293b;paint-order:stroke fill;text-shadow:0 3px 0 #1e293b,0 0 18px rgba(255,255,255,.55);word-break:keep-all;overflow-wrap:anywhere}
.msx-cupin .pzl{position:relative;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:94%;animation:msxCupinLogo .5s ease-out .7s both}
.msx-cupin .pzl span{font-size:13px;font-weight:900;color:#fff;background:#0f0b22cc;border:1px solid #fde68a88;border-radius:99px;padding:3px 10px;white-space:nowrap}
.msx-cupin .pzl span.g{font-size:15px;color:#fde047;border-color:#fde047}
@keyframes msxCupinBg{from{transform:scale(1.12)}to{transform:none}}
@keyframes msxCupinCrest{from{opacity:0;transform:scale(.4) rotate(-12deg)}to{opacity:1;transform:none}}
@keyframes msxCupinLogo{from{opacity:0;transform:translateY(12px) scale(.92)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion: reduce){.msx-cupin .bg,.msx-cupin .crest,.msx-cupin .logo{animation:none}}
`;
const msxR3CrestTier = b => !b ? 's1' : b.kind === 'debut' ? 'debut' : b.kind === 'summit' ? 'final' : b.kind === 'cup' ? `s${Math.max(1, Math.min(4, b.star || 1))}` : `s${Math.max(1, Math.min(4, ((msxSuc.SUC.FORCED || {})[b.kind] || {}).star || 2))}`;
function MsxR3CupIntro({
  b,
  title,
  onGo
}) {
  const done = useRef(false);
  const go = () => {
    if (done.current) return;
    done.current = true;
    onGo();
  };
  useEffect(() => {
    const id = setTimeout(go, MSX_R3_INTRO_MS);
    return () => clearTimeout(id);
  }, []);
  const venue = typeof MSC_VENUE_IMG !== 'undefined' ? MSC_VENUE_IMG[b.kind] || MSC_VENUE_IMG.cup : '';
  const pz = (() => {
    try {
      const S = msxSuc.SUC;
      if (b.kind === 'cup') return [];
      return msxR3ForcedPrizes(S, b).filter(x => x.id !== 'tk').slice(0, 4);
    } catch (_) {
      return [];
    }
  })();
  const label = b.kind === 'cup' ? '今月の大会' : b.kind === 'summit' ? 'ヒーローズファイナル' : b.kind === 'debut' ? 'デビュー戦' : '期末の大会';
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_R3_INTRO_CSS), React.createElement("div", {
    className: "msx-cupin",
    onClick: go,
    "data-msx-r3-cupintro": b.kind
  }, venue ? React.createElement("img", {
    className: "bg",
    src: venue,
    alt: ""
  }) : null, React.createElement("span", {
    className: "sh"
  }), React.createElement("div", {
    className: `crest t-${msxR3CrestTier(b)}`
  }, React.createElement("span", {
    className: "e"
  }, msxR3BattleIcon(b))), React.createElement("div", {
    className: "logo"
  }, React.createElement("small", null, label), React.createElement("b", null, title)), pz.length ? React.createElement("div", {
    className: "pzl",
    "data-msx-r3-cupintro-prize": true
  }, pz.map(x => React.createElement("span", {
    key: x.id,
    className: x.id === 'g' ? 'g' : ''
  }, x.e, " ", String(x.name).replace(/｜/g, '').replace(/\u00a0/g, ' ')))) : null));
}
const msxR3ForcedPrizes = (SUC, b) => {
  const F = b.kind === 'summit' ? null : (SUC.FORCED || {})[b.kind] || {};
  const P = SUC.PRIZE || {};
  const g = b.kind === 'summit' ? Array.isArray(P.summit) ? P.summit[b.round] : 0 : P[b.kind];
  const out = [];
  if (Number.isFinite(g) && g > 0) out.push({
    id: 'g',
    e: '💰',
    name: `賞金 ${msxFmt(g)}G`,
    desc: '勝つともらえる賞金'
  });
  if (b.kind === 'summit' && Number.isFinite(SUC.SUMMIT_PTS) && SUC.SUMMIT_PTS > 0) out.push({
    id: 'pts',
    e: '🔷',
    name: `能力｜ポイント\u00a0+${SUC.SUMMIT_PTS}`,
    desc: '勝つと能力ポイントがもらえる(1回戦・準決勝・決勝のそれぞれ)。「能力」の画面で、好きな能力に振り分けられる',
    pt: true
  });
  if (F) {
    if (F.all) out.push({
      id: 'all',
      e: '✨',
      name: `全能力 +${F.all}`,
      desc: '勝つと6つの能力(ライフ・ちから・かしこさ・命中・回避・丈夫さ)が全て上がる',
      pt: true
    });
    if (F.pts) out.push({
      id: 'pts',
      e: '🔷',
      name: `能力｜ポイント\u00a0+${F.pts}`,
      desc: '勝つと能力ポイントがもらえる。「能力」の画面で、好きな能力に振り分けられる',
      pt: true
    });
    if (F.pop) out.push({
      id: 'pop',
      e: '⭐',
      name: `人気 +${F.pop}`,
      desc: '勝つと人気が上がる',
      pt: true
    });
    if (F.title) out.push({
      id: 'ttl',
      e: '🏅',
      name: '称号',
      desc: `勝つと称号「${typeof msxR3TitleName === 'function' ? msxR3TitleName(F.title) : F.title}」`,
      rare: true
    });
  }
  out.push({
    id: 'tk',
    e: '🎫',
    name: '修行チケット',
    desc: '賞金ランクが上がると1段ごとに +1(負けても獲得賞金の合計で上がる)'
  });
  const bpz = msxR3BeatPrize(SUC, g);
  if (bpz) out.push(bpz);
  return out;
};
function MsxR3PreDesk({
  run,
  v,
  ev,
  onBack,
  onGo,
  onPause
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const b = s.battle;
  const [win, setWin] = useState(false);
  const [prz, setPrz] = useState(null);
  useMsxR3Lines(s.aid);
  if (!b) return null;
  const name = msxR3BattleName(SUC, b);
  const star = b.kind === 'summit' ? 4 : ((SUC.FORCED || {})[b.kind] || {}).star || 1;
  const grade = b.kind === 'summit' ? 'ヒーローズファイナル' : b.kind === 'debut' ? 'デビュー戦' : '期末の大会';
  const prizes = msxR3ForcedPrizes(SUC, b);
  const gold = prizes[0] && prizes[0].id === 'g' ? prizes[0].name.replace('賞金 ', '') : '';
  const cal = msxCalendar(s.turn);
  const openLine = {
    t: msxPh(`「いらっしゃいませ!｜今日は｜${name}｜の日です。｜準備ができたら、｜出場して｜くださいね」`)
  };
  const rankStep = typeof SUC.rankStepOf === 'function' ? SUC.rankStepOf(s) : 0;
  const rank = rankStep ? {
    name: SUC.rankNameOf(rankStep)
  } : null;
  const icon = msxR3BattleIcon(b);
  const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
    s: s,
    v: v,
    ev: ev
  }), React.createElement("div", {
    className: "v-scene",
    style: {
      flex: '1 1 0',
      minHeight: 200
    },
    "data-msx-r3-pre-scene": true
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monhero_town.jpg",
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("img", {
    src: msxBody(s.aid, 'happy'),
    alt: "",
    style: {
      position: 'absolute',
      left: '-4%',
      bottom: 0,
      height: '96%',
      maxWidth: '62%',
      objectFit: 'contain',
      objectPosition: 'bottom'
    }
  }), React.createElement("div", {
    className: "v-ev-h cup"
  }, "大会の受付"), React.createElement("div", {
    className: "v-ibub msx-kp",
    style: {
      left: '44%',
      right: 10,
      top: 'auto',
      bottom: 12,
      fontSize: 13
    }
  }, openLine.t)), React.createElement("div", {
    className: "v-cupmon"
  }, React.createElement("span", {
    className: "ar",
    "aria-hidden": "true",
    style: {
      visibility: 'hidden'
    }
  }), React.createElement("b", null, cal.year, "年目 ", cal.month, "月", React.createElement("small", {
    className: "now"
  }, "当日")), React.createElement("span", {
    className: "ar",
    "aria-hidden": "true",
    style: {
      visibility: 'hidden'
    }
  })), React.createElement("div", {
    className: "v-cups one"
  }, React.createElement("button", {
    type: "button",
    className: `v-cup v-cup2 sel ex g-${star >= 4 ? 'gold' : 'n'}`,
    style: {
      minHeight: 84
    },
    onClick: () => setWin(true),
    "data-msx-r3-pre-card": b.kind
  }, React.createElement("div", {
    className: "lg"
  }, React.createElement("span", {
    className: "e"
  }, icon), React.createElement("span", {
    className: "fcst fc-h"
  }, "本番")), React.createElement("div", {
    className: "tx"
  }, React.createElement("div", {
    className: "hd"
  }, React.createElement("span", {
    className: "gr2"
  }, grade), React.createElement("span", {
    className: "cs"
  }, msxR3Stars(star))), React.createElement("b", null, name), gold ? React.createElement("span", {
    className: "g"
  }, gold.replace('G', ''), React.createElement("small", null, "G")) : null), React.createElement("i", {
    className: "v-tapmk",
    "aria-hidden": "true"
  }))), React.createElement("div", {
    className: "v-cupnote msx-kp",
    "data-msx-r3-cupnote": true
  }, msxPh(`今日は ${grade}の日。｜トレーニングは｜できない。｜出場すると｜組み合わせ表へ｜進む`)), win ? React.createElement("div", {
    className: "v-cupwin",
    onClick: () => {
      setWin(false);
      setPrz(null);
    },
    "data-msx-r3-cupwin": true
  }, React.createElement("div", {
    className: "in",
    onClick: e => e.stopPropagation()
  }, React.createElement("div", {
    className: "h"
  }, "大会参加確認"), React.createElement("div", {
    className: `sign g-${star >= 4 ? 'gold' : 'n'}`
  }, React.createElement("span", {
    className: "e"
  }, icon), React.createElement("b", null, name), React.createElement("small", null, grade, " ", msxR3Stars(star))), React.createElement("div", {
    className: "sub"
  }, "獲得物"), React.createElement(MsxR3PrizeBox, {
    prizes: prizes,
    onPick: setPrz
  }), React.createElement("div", {
    className: "q"
  }, "この大会に参加しますか?"), React.createElement("div", {
    className: "bt"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setWin(false),
    "data-msx-r3-pre-cancel": true
  }, "キャンセル"), React.createElement("button", {
    type: "button",
    className: "go",
    onClick: onGo,
    "data-msx-r3-yes": true
  }, "はい")), prz ? React.createElement("div", {
    className: "det",
    onClick: () => setPrz(null)
  }, React.createElement("div", {
    className: "dbox"
  }, React.createElement("div", {
    className: "e"
  }, typeof msxItemIco === 'function' ? msxItemIco(prz) : prz.e), React.createElement("b", null, msxPh(prz.name)), React.createElement("p", {
    className: "msx-kp"
  }, msxPh(prz.desc)), SUC.ITEMS && SUC.ITEMS[prz.id] ? React.createElement("div", {
    className: "own",
    "data-msx-r3-prize-own": prz.id
  }, React.createElement("i", null, "所持数"), React.createElement("span", null, s.bag && s.bag[prz.id] || 0)) : null)) : null)) : null);
  const foot = React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => setWin(true),
    "data-msx-r3-enter": true
  }, "出場 ▶"));
  return React.createElement(MsxR3Frame, {
    run: run,
    onBack: onBack,
    body: body,
    foot: foot,
    rankName: rank ? rank.name : ""
  });
}
function MsxR3Battle({
  run,
  setRun,
  v,
  ev,
  ctx,
  bondLv,
  onPause,
  debug
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const b = s.battle;
  const st3 = run.out && run.out.r3 ? run.out.r3 : null;
  const [engine, setEngine] = useState(typeof window !== 'undefined' ? window.ASSISTANT_MASMON_BATTLE || null : null);
  const [failed, setFailed] = useState(false);
  const [tables, setTables] = useState(false);
  const showOn = typeof MonsucCupShow === 'function' && !debug;
  const [step, setStep] = useState(() => run.r3skip && !showOn ? 'auto' : 'bracket');
  const pendRef = useRef(null);
  const [tab, setTab] = useState('st');
  useMsxR3Lines(s.aid);
  const [showPh, setShowPh] = useState('bracket');
  const [introSeen, setIntroSeen] = useState(null);
  const showView = showOn || !!debug && typeof MonsucCupShow === 'function' && (step === 'card' || step === 'watch');
  const cupSound = showView ? showPh === 'win' ? 'cupWin' : showPh === 'lose' ? 'cupLose' : showPh === 'cutin' || showPh === 'match' ? 'cupMatch' : 'cupPre' : step === 'lost' ? 'cupLose' : step === 'bracket' || step === 'card' ? 'cupPre' : 'cupMatch';
  useSuccessScene(st3 ? null : cupSound, {
    season: msxCalendar(s.turn).season
  });
  const settledKey = st3 ? `${st3.won ? 'cupWin' : 'cupLose'}:${st3.from}` : null;
  const settledRef = useRef(settledKey);
  useEffect(() => {
    if (!st3 || typeof SuccessSound === 'undefined') return undefined;
    if (settledRef.current !== settledKey) {
      settledRef.current = settledKey;
      SuccessSound.scene(st3.won ? 'cupWin' : 'cupLose');
    }
    return SuccessSound.sceneAfterOnce('cupAfter', {
      season: msxCalendar(s.turn).season
    });
  }, [settledKey]);
  useEffect(() => {
    if (cupSound !== 'cupMatch' || typeof SuccessSound === 'undefined' || typeof SuccessSound.keep !== 'function') return undefined;
    const season = msxCalendar(s.turn).season;
    const t = setInterval(() => SuccessSound.keep('cupMatch', season), 1500);
    return () => clearInterval(t);
  }, [cupSound]);
  useEffect(() => {
    let alive = true;
    Promise.all([engine ? Promise.resolve(engine) : msxR3LoadEngine(), msxR3LoadTables()]).then(([e]) => {
      if (!alive) return;
      setTables(true);
      if (e) setEngine(e);else setFailed(true);
    });
    return () => {
      alive = false;
    };
  }, []);
  const fight = useMemo(() => engine && tables && b ? msxR3Fight(engine, SUC, run) : null, [engine, tables, b && b.kind, b && b.again, b && b.reroll, b && b.round, b && b.retry, s.turn]);
  const name = b ? msxR3BattleName(SUC, b) : st3 ? st3.name : '';
  const msxR3HasPrize = d => !!d && ((d.fame || 0) > 0 || (d.tickets || 0) > 0 || (d.beat || 0) > 0 || (d.pts || 0) > 0 || (d.sand || 0) > 0 || Object.keys(d.items || {}).length > 0 || (d.titles || []).length > 0);
  const runNoPend = () => {
    const o = {
      ...run
    };
    delete o.showPend;
    return o;
  };
  const settle = won => {
    const before = s;
    const r = SUC.settle(s, won, fight && fight.use);
    const d = msxR3Diff(before, r.state);
    const out = {
      r3: {
        stage: won || msxR3HasPrize(d) ? 'prize' : d.rankTo > d.rankFrom ? 'rank' : 'result',
        won,
        name,
        icon: msxR3BattleIcon(b),
        kind: b ? b.kind : null,
        round: b ? b.round : null,
        d,
        foe: fight ? fight.opp : null,
        rival: !!(b && b.rival),
        rivalName: b && b.rival ? b.rival.name : null,
        from: before.turn,
        gameover: !!r.out.gameover
      }
    };
    setRun({
      ...runNoPend(),
      s: r.state,
      phase: 'battle',
      out,
      r3skip: undefined,
      arcAfter: msxArcAfterOf(SUC, s, b, won, fight && fight.opp) || undefined,
      log: [...(run.log || []), {
        turn: before.turn,
        t: `${name}: ${won ? '優勝' : '負け'}`
      }].slice(-20)
    });
    setStep('bracket');
  };
  const commitSettle = ({
    r,
    d,
    won,
    before,
    opp
  }) => {
    const foe = opp !== undefined ? opp : fight ? fight.opp : null;
    const s2 = r.state;
    const log = [...(run.log || []), {
      turn: before.turn,
      t: `${name}: ${won ? '優勝' : '負け'}`
    }].slice(-20);
    const arcAfter = msxArcAfterOf(SUC, before, b, won, foe) || undefined;
    const rankUp = d && d.rankTo > d.rankFrom;
    const prizeLost = !won && msxR3HasPrize(d);
    const r3 = {
      won,
      name,
      icon: msxR3BattleIcon(b),
      kind: b ? b.kind : null,
      round: b ? b.round : null,
      d,
      foe,
      rival: !!(b && b.rival),
      rivalName: b && b.rival ? b.rival.name : null,
      from: before.turn,
      gameover: !!(r.out && r.out.gameover)
    };
    if (prizeLost) {
      setRun({
        ...runNoPend(),
        s: s2,
        phase: 'battle',
        r3skip: undefined,
        arcAfter,
        log,
        out: {
          r3: {
            ...r3,
            stage: 'prize'
          }
        }
      });
      return;
    }
    if (rankUp) {
      setRun({
        ...runNoPend(),
        s: s2,
        phase: 'battle',
        r3skip: undefined,
        arcAfter,
        log,
        out: {
          r3: {
            ...r3,
            stage: 'rank'
          }
        }
      });
      return;
    }
    const base = {
      ...runNoPend(),
      s: s2,
      r3skip: undefined,
      arcAfter,
      log,
      out: null
    };
    if (s2.battle) setRun({
      ...base,
      phase: 'battle'
    });else if (s2.over) setRun({
      ...base,
      phase: 'over'
    });else setRun({
      ...base,
      phase: 'turn',
      out: {
        from: before.turn
      }
    });
  };
  const settleShow = (won, use) => {
    const before = s;
    const r = SUC.settle(s, won, use || fight && fight.use);
    const d = msxR3Diff(before, r.state);
    const opp = fight ? fight.opp : null;
    pendRef.current = {
      r,
      d,
      won,
      before,
      opp
    };
    setRun({
      ...run,
      showPend: {
        s: r.state,
        won: !!won,
        turn: before.turn,
        opp,
        gameover: !!(r.out && r.out.gameover)
      }
    });
    return {
      rows: msxR3PrizeRows(d, r.state).map(([i, k, vv, c]) => ({
        i,
        k,
        v: vv,
        big: c === 'new'
      })),
      prize: d.fame,
      tickets: d.tickets
    };
  };
  const pendOfRun = () => {
    const p = run.showPend;
    return p && p.s ? {
      r: {
        state: p.s,
        out: {
          gameover: !!p.gameover
        }
      },
      d: msxR3Diff(s, p.s),
      won: !!p.won,
      before: s,
      opp: p.opp || null
    } : null;
  };
  const nextShow = () => {
    const p = pendRef.current || pendOfRun();
    if (!p) return;
    pendRef.current = null;
    commitSettle(p);
  };
  useEffect(() => {
    if (pendRef.current || !run.showPend) return;
    const p = pendOfRun();
    if (!p) return;
    const won = p.won;
    const hasPrize = msxR3HasPrize(p.d);
    if (won || hasPrize) {
      const r3 = {
        stage: 'prize',
        won,
        name,
        icon: msxR3BattleIcon(b),
        kind: b ? b.kind : null,
        round: b ? b.round : null,
        d: p.d,
        foe: p.opp,
        rival: !!(b && b.rival),
        rivalName: b && b.rival ? b.rival.name : null,
        from: s.turn,
        gameover: !!p.r.out.gameover
      };
      setRun({
        ...runNoPend(),
        s: p.r.state,
        phase: 'battle',
        r3skip: undefined,
        arcAfter: msxArcAfterOf(SUC, s, b, won, p.opp) || undefined,
        log: [...(run.log || []), {
          turn: s.turn,
          t: `${name}: ${won ? '優勝' : '負け'}`
        }].slice(-20),
        out: {
          r3
        }
      });
    } else commitSettle(p);
  }, []);
  const rematchWith = item => {
    const r = SUC.rematch(s, item);
    if (!r.out.ok) return;
    setRun({
      ...run,
      s: r.state,
      log: [...(run.log || []), {
        turn: s.turn,
        t: `${item === 'rainbow' ? '虹の時渡りの砂時計' : '時渡りの砂時計'}でやり直した`
      }].slice(-20)
    });
    setStep('card');
  };
  const finish = s2 => {
    const fromTurn = st3 ? st3.from : s.turn;
    if (s2.battle) setRun({
      ...run,
      s: s2,
      phase: 'battle',
      out: null
    });else if (s2.over) setRun({
      ...run,
      s: s2,
      phase: 'over',
      out: null
    });else setRun({
      ...run,
      s: s2,
      phase: 'turn',
      out: {
        from: fromTurn
      }
    });
  };
  const result = () => {
    if (!fight) return;
    if (fight.won) settle(true);else setStep('lost');
  };
  useEffect(() => {
    if (step === 'auto' && fight && !showOn) result();
  }, [step, fight]);
  const actx = ctx || {
    id: s.id,
    turn: s.turn,
    aid: s.aid,
    mon: run.nick,
    species: s.species
  };
  if (run.arcAfter) return React.createElement(MsxArcAfter, {
    run: run,
    v: v,
    ev: ev,
    onPause: onPause,
    ctx: actx,
    bondLv: bondLv || 1,
    after: run.arcAfter,
    onDone: () => setRun({
      ...run,
      arcAfter: undefined
    })
  });
  if (st3) {
    const d = st3.d || {};
    if (st3.stage === 'rank') {
      const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
        s: s,
        v: v,
        ev: ev
      }), React.createElement("div", {
        className: "v-scene",
        style: {
          flex: '1 1 0',
          minHeight: 200
        }
      }, React.createElement("img", {
        className: "bg",
        src: "images/story-bg/monhero_plaza_evening.jpg",
        alt: ""
      }), React.createElement("div", {
        className: "sh"
      }), React.createElement("div", {
        className: "v-burst"
      }), React.createElement("div", {
        className: "gr",
        style: {
          bottom: 'calc(6% - 5px)'
        }
      }), React.createElement(MsxMonArt, {
        run: run,
        noPeak: true,
        className: "mon msx-r3-hop",
        style: {
          bottom: '6%',
          height: '54%'
        }
      }), React.createElement("div", {
        className: "v-stamp msx-pop",
        style: {
          top: '5%',
          fontSize: 34
        }
      }, "ランク UP!"), React.createElement("div", {
        className: "msx-r3-upcards",
        "data-msx-r3-upcards": true
      }, React.createElement("b", {
        style: {
          animationDelay: '.5s'
        }
      }, msxR3RankName(d.rankFrom || 0), " → ", React.createElement("em", null, msxR3RankName(d.rankTo))), React.createElement("b", {
        style: {
          animationDelay: '.9s'
        },
        "data-msx-r3-upticket": true
      }, "🎫 修行チケット +", SUC && typeof SUC.rankTicketsOf === 'function' ? SUC.rankTicketsOf(d.rankFrom || 0, d.rankTo || 0) : (d.rankTo || 0) - (d.rankFrom || 0), React.createElement("small", null, "修行に出るときに使う")))), React.createElement("style", null, `.msx .msx-r3-upcards{position:absolute;z-index:4;left:0;right:0;top:calc(5% + 46px);display:flex;flex-direction:column;align-items:center;gap:5px;pointer-events:none}
.msx .msx-r3-upcards b{background:#0f172aee;border:1.5px solid #fde04799;border-radius:10px;padding:4px 12px;font-size:14px;font-weight:900;color:#fff;animation:msx-r3-card .45s cubic-bezier(.3,1.5,.6,1) both}
.msx .msx-r3-upcards em{font-style:normal;color:#fde047}
.msx .msx-r3-upcards b small{display:block;text-align:center;font-size:12px;font-weight:700;color:#cbd5e1}
@keyframes msx-r3-card{from{opacity:0;transform:translateY(-10px) scale(.7)}to{opacity:1;transform:none}}
.msx .v-scene .mon.msx-r3-hop{animation:msx-r3-hop 1.1s ease-in-out infinite}
@keyframes msx-r3-hop{0%,100%{transform:translateX(-50%) translateY(0)}45%{transform:translateX(-50%) translateY(-12px)}}
@media (prefers-reduced-motion:reduce){.msx .msx-r3-upcards b,.msx .v-scene .mon.msx-r3-hop{animation:none}}`), React.createElement(MsxR3RankPyramid, {
        step: d.rankTo || 0,
        up: true,
        total: s.fameTotal,
        gain: d.fameGain
      }));
      return React.createElement(MsxR3Frame, {
        run: run,
        back: "中断",
        onBack: onPause,
        body: body,
        foot: React.createElement("div", {
          className: "v-ft"
        }, React.createElement("button", {
          type: "button",
          className: "go",
          onClick: () => finish(s),
          "data-msx-r3-next": true
        }, "次へ ▶"))
      });
    }
    if (st3.stage === 'prize') {
      const rows = msxR3PrizeRows(d, s, st3.rival).filter(r => r[1] !== '賞金ランク' && r[1] !== '賞金');
      const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
        s: s,
        v: v,
        ev: ev
      }), React.createElement("div", {
        className: "v-scene",
        style: {
          flex: '1 1 0',
          minHeight: 210
        }
      }, React.createElement("img", {
        className: "bg",
        src: "images/story-bg/monhero_plaza_evening.jpg",
        alt: ""
      }), React.createElement("div", {
        className: "sh"
      }), React.createElement("div", {
        className: "v-burst"
      }), React.createElement("div", {
        className: "gr",
        style: {
          bottom: 'calc(8% - 5px)'
        }
      }), React.createElement(MsxMonArt, {
        run: run,
        noPeak: true,
        className: "mon",
        style: {
          bottom: '8%',
          height: '62%'
        }
      }), React.createElement("div", {
        className: `v-stamp msx-pop${st3.won ? '' : ' ng'}`,
        style: {
          top: '4%',
          fontSize: st3.won ? 42 : 34
        },
        "data-msx-r3-prize-stamp": st3.won ? 'win' : 'second'
      }, st3.won ? msxR3WinWord(st3.kind, st3.round) : '準優勝', React.createElement("small", null, cardIconNode(st3.icon, 16), " ", st3.name, st3.won && st3.foe && st3.foe.name ? `・1戦: ${st3.foe.name} に勝った` : '')), st3.rival && st3.won ? React.createElement("div", {
        className: "v-rvw"
      }, st3.foe ? React.createElement(MsxRivalThumb, {
        rival: st3.foe,
        size: 22
      }) : null, "ライバルの ", st3.rivalName, " に 勝った!", React.createElement("b", null, "能力ポイント1.5倍")) : null, React.createElement("div", {
        className: "v-trophy"
      }, st3.won ? '🏆' : '🥈')), React.createElement(MsxR3RankPyramid, {
        step: d.rankTo || 0,
        up: d.rankTo > d.rankFrom,
        total: s.fameTotal,
        gain: d.fameGain
      }), React.createElement("div", {
        className: "v-prz"
      }, rows.length ? rows.map(([e, n, t, c, nw], i) => React.createElement("div", {
        key: i,
        className: c
      }, React.createElement("span", {
        className: "e"
      }, e), React.createElement("b", null, n), React.createElement("span", {
        className: "t"
      }, t), nw ? React.createElement("i", null, nw) : null)) : React.createElement("div", null, React.createElement("span", {
        className: "e"
      }, "🏆"), React.createElement("b", null, st3.won ? msxR3WinWord(st3.kind, st3.round).replace('!', '') : '準優勝'), React.createElement("span", {
        className: "t"
      }, "よくがんばった!"))), typeof MsxGaugeFx === 'function' ? React.createElement(MsxGaugeFx, {
        key: `cupgfx-${s.turn}`,
        items: msxR3GainItems(d, s)
      }) : null, !st3.won ? React.createElement(MsxSay, {
        aid: s.aid,
        ex: "normal",
        text: "「くやしいけど、準優勝のごほうびはもらえたよ。つぎは いちばん上をめざそ!」"
      }) : (() => {
        const l = msxR3Line('turn.cup.win', run, {
          cup: st3.name,
          rival: st3.rivalName || ''
        }, st3.rival ? '「ライバルに勝ったから、能力ポイントが いつもの1.5倍! ごほうびのごはんは、ファームに帰ってから あげよう!」' : '「やったね! ごほうびのごはんは、ファームに帰ってから あげよう!」');
        return React.createElement(MsxSay, {
          aid: s.aid,
          ex: l.e || 'excited',
          text: l.t
        });
      })(), st3.won && s.mealReady && !s.over ? React.createElement("div", {
        className: "msx-note",
        "data-msx-r3-mealwait": true,
        style: {
          textAlign: 'center'
        }
      }, "🍽 ごほうびのごはんは、ファームで待っているよ") : null);
      return React.createElement(MsxR3Frame, {
        run: run,
        back: "中断",
        onBack: onPause,
        body: body,
        foot: React.createElement("div", {
          className: "v-ft"
        }, React.createElement("button", {
          type: "button",
          className: "go",
          onClick: () => finish(s),
          "data-msx-r3-next": true
        }, "次へ ▶"))
      });
    }
    const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement("div", {
      className: `v-scene ${st3.won ? '' : 'dk'}`,
      style: {
        flex: '1 1 0',
        minHeight: 260
      }
    }, React.createElement("img", {
      className: "bg",
      src: "images/story-bg/monhero_plaza_evening.jpg",
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), st3.won ? React.createElement("div", {
      className: "v-burst"
    }) : null, React.createElement("div", {
      className: "gr",
      style: {
        bottom: 'calc(40% - 5px)'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        bottom: '40%',
        height: '34%',
        ...(st3.won ? {} : {
          filter: 'grayscale(.5) drop-shadow(0 8px 5px #0009)'
        })
      }
    }), React.createElement("div", {
      className: `v-stamp ${st3.won ? '' : 'ng'}`,
      style: {
        top: '4%',
        fontSize: st3.won ? 42 : 34
      }
    }, st3.won ? '優勝!' : '負けた…', React.createElement("small", null, cardIconNode(st3.icon, 16), " ", st3.name, d.fame ? `・賞金 💰${msxFmt(d.fame)}` : '')), !st3.won && !s.over ? React.createElement("div", {
      className: "v-meal",
      "data-msx-r3-lostnote": true
    }, React.createElement("div", {
      className: "row"
    }, React.createElement("img", {
      className: "fc",
      src: msxFace(s.aid, 'troubled'),
      alt: ""
    }), React.createElement("div", {
      className: "bub f1"
    }, msxR3Line('turn.cup.lose', run, {
      cup: st3.name
    }, '「おつかれさま。負けちゃったけど、ここまでよくがんばったよ。次、いこ!」').t))) : null));
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "中断",
      onBack: onPause,
      body: body,
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => finish(s),
        "data-msx-r3-next": true
      }, "次へ ▶"))
    });
  }
  if (!b) return React.createElement(MsxR3Frame, {
    run: run,
    back: "中断",
    onBack: onPause,
    body: React.createElement("div", {
      className: "msx-note"
    }, "大会の中身を読めませんでした"),
    foot: React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => finish(s)
    }, "次へ ▶"))
  });
  if (failed) return React.createElement(MsxR3Frame, {
    run: run,
    back: "中断",
    onBack: onPause,
    body: React.createElement("div", {
      className: "msx-note"
    }, "試合を読み込めませんでした。電波のよい所で、もう1度開いてください"),
    foot: React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      onClick: onPause
    }, "← 中断"))
  });
  if (!fight) return React.createElement(MsxR3Frame, {
    run: run,
    back: "中断",
    onBack: onPause,
    body: React.createElement("div", {
      className: "msx-note",
      "data-msx-r3-loading": true
    }, "大会の準備をしています…"),
    foot: null
  });
  const opp = fight.opp;
  const pickKey = b.kind === 'summit' ? `${s.turn}:${b.round}` : null;
  if (pickKey && msxArcHas(SUC, s.aid) && run.arcPick !== pickKey) return React.createElement(MsxArcPick, {
    run: run,
    v: v,
    ev: ev,
    onPause: onPause,
    ctx: actx,
    bondLv: bondLv || 1,
    opp: opp,
    round: b.round,
    onDone: () => setRun({
      ...run,
      arcPick: pickKey
    })
  });
  const skip = typeof SUC.canSkip === 'function' && SUC.canSkip(s);
  const foeName = opp.name || msxMonName(opp.species);
  const introKey = `${s.turn}|${b.kind}|${b.round || 0}`;
  if (!st3 && step === 'bracket' && introSeen !== introKey && !run.r3skip) {
    const title = b.kind === 'cup' ? msxR3CupName(b.sys, b.name) : name;
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "中断",
      onBack: onPause,
      body: React.createElement(MsxR3CupIntro, {
        key: introKey,
        b: b,
        title: title,
        onGo: () => setIntroSeen(introKey)
      }),
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => setIntroSeen(introKey),
        "data-msx-r3-cupintro-go": true
      }, "スキップ ⏭"))
    });
  }
  const showDbg = debug && typeof MonsucCupShow === 'function' && (step === 'card' || step === 'watch');
  if (showOn || showDbg) {
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "中断",
      onBack: onPause,
      body: React.createElement(MonsucCupShow, {
        startAt: showDbg ? 'card' : undefined,
        suc: SUC,
        s: s,
        me: {
          name: run.nick || msxMonName(s.species),
          colors: Array.isArray(run.colors) ? run.colors : null
        },
        title: b.kind === 'cup' ? msxR3CupName(b.sys, b.name) : name,
        opp: {
          loy: opp.loy,
          pop: opp.pop
        },
        fight: () => fight,
        settle: settleShow,
        onRematch: rematchWith,
        onNext: nextShow,
        onClose: onPause,
        onPhase: setShowPh
      }),
      foot: null
    });
  }
  if (step === 'lost') {
    const left = (SUC.REMATCH ? SUC.REMATCH.max : 3) - (s.rematchUsed || 0);
    const has = k => s.items && s.items[k] || 0;
    const re = rematchWith;
    const debutLeft = b.kind === 'debut' ? Math.max(0, 3 - (s.debutLoss || 0) - 1) : null;
    const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement("div", {
      className: "v-scene dk",
      style: {
        flex: '1 1 0',
        minHeight: 300
      }
    }, React.createElement("img", {
      className: "bg",
      src: "images/story-bg/monhero_plaza_evening.jpg",
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "gr",
      style: {
        bottom: 'calc(44% - 5px)'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        bottom: '44%',
        height: '30%',
        filter: 'grayscale(.5) drop-shadow(0 8px 5px #0009)',
        transform: 'translateX(-50%) rotate(-8deg)'
      }
    }), React.createElement("div", {
      className: "v-stamp ng",
      style: {
        top: '5%'
      }
    }, "負けた…", React.createElement("small", null, msxR3BattleIcon(b), " ", name, " ", foeName, " に負けた")), React.createElement("div", {
      className: "v-meal",
      style: {
        borderColor: '#7dd3fc',
        boxShadow: '0 0 18px #38bdf866'
      }
    }, React.createElement("div", {
      className: "t"
    }, "時をもどして、やり直す?", React.createElement("small", null, "やり直せるのは 1回の育成で3回まで・", React.createElement("b", {
      style: {
        color: '#fde047'
      }
    }, "残り ", left, " / 3"))), React.createElement("div", {
      className: "v-rm3"
    }, React.createElement("button", {
      type: "button",
      className: "re",
      disabled: !SUC.canRematch(s, 'sand'),
      style: {
        opacity: SUC.canRematch(s, 'sand') ? 1 : 0.45
      },
      onClick: () => re('sand'),
      "data-msx-r3-sand": true
    }, React.createElement("img", {
      src: "images/success/items/hourglass.png",
      alt: "",
      style: {
        width: 30,
        height: 30
      }
    }), React.createElement("div", null, "時渡りの砂時計で やり直す", React.createElement("small", null, "同じ相手ともう1度(持っている ×", has('sand'), ")"))), React.createElement("button", {
      type: "button",
      className: "nj",
      disabled: !SUC.canRematch(s, 'rainbow'),
      style: {
        opacity: SUC.canRematch(s, 'rainbow') ? 1 : 0.45
      },
      onClick: () => re('rainbow'),
      "data-msx-r3-rainbow": true
    }, React.createElement("img", {
      src: "images/success/items/hourglass-rainbow.png",
      alt: "",
      style: {
        width: 30,
        height: 30
      }
    }), React.createElement("div", null, "虹の砂時計で 相手を変えて やり直す", React.createElement("small", null, "ちがう相手と戦える(持っている ×", has('rainbow'), ")"))), React.createElement("button", {
      type: "button",
      className: "gv",
      onClick: () => settle(false),
      "data-msx-r3-giveup": true
    }, "あきらめる", React.createElement("small", null, b.kind === 'debut' ? `デビュー戦の負け ${(s.debutLoss || 0) + 1} / 3${debutLeft === 0 ? '(育成はここまで)' : ''}` : b.kind === 'summit' ? 'ヒーローズファイナルはここまで(引退へ)' : '準優勝のごほうびをもらう'))), React.createElement("div", {
      className: "row",
      style: {
        marginTop: 6
      }
    }, React.createElement("img", {
      className: "fc",
      src: msxFace(s.aid, 'troubled'),
      alt: ""
    }), React.createElement("div", {
      className: "bub f1"
    }, msxR3Line('turn.cup.lose', run, {
      cup: name,
      rival: b.rival ? b.rival.name : ''
    }, '「おしかった! もう1回いく?」').t)))), typeof MsxBetaTalk === 'function' ? React.createElement(MsxBetaTalk, {
      keys: ['rematch'],
      ctx: {
        ...actx,
        bond: bondLv || 1
      }
    }) : null);
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "中断",
      onBack: onPause,
      body: body,
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("span", {
        className: "v-wait"
      }, "えらんでね"))
    });
  }
  if (step === 'card') {
    const loyA = SUC.loyalOf(s);
    const rowsSt = MSX_STATS.map(k => [k, `${MSX_STAT_ICON[k]} ${MSX_STAT_NAME[k]}`, s.stats[k], opp.stats[k]]);
    const better = MSX_STATS.filter(k => s.stats[k] >= opp.stats[k]).map(k => MSX_STAT_NAME[k]);
    const distA = typeof SUC.aptGradesOf === 'function' ? SUC.aptGradesOf(s) : (msxMon(s.species) || {}).distAptitude || [];
    const distB = (msxMon(opp.species) || {}).distAptitude || [];
    const lvA = g => ({
      M: 3,
      'SS+': 3,
      SS: 3,
      'S+': 3,
      S: 3,
      A: 3,
      B: 2,
      C: 1
    })[g] || 0;
    const techA = typeof SUC.techsOfRun === 'function' ? SUC.techsOfRun(s).map(t => t.name) : (Array.isArray(s.techs) ? s.techs : []).map(id => {
      const t = (SUC.techsOf(s.species) || []).find(x => x.id === id);
      return t ? t.name : null;
    }).filter(Boolean);
    const oppTechTable = typeof SUC.techsOf === 'function' ? SUC.techsOf(opp.species) || [] : [];
    const oppTechIds0 = Array.isArray(opp.techIds) && opp.techIds.length ? opp.techIds.filter(id => oppTechTable.some(t => t.id === id)) : [];
    const oppTechIds = oppTechIds0.length ? oppTechIds0 : oppTechTable.slice(0, Math.max(1, opp.techs || 2)).map(t => t.id);
    const oppTechs = oppTechIds.map(id => oppTechTable.find(t => t.id === id)).filter(Boolean);
    const techDistText = t => Array.isArray(t.dist) ? t.dist.map(d => (typeof MSX_DIST_NAMES !== 'undefined' ? MSX_DIST_NAMES : ['零', '近', '中', '遠'])[d] || '').filter(Boolean).join('・') : '';
    const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: v,
      ev: ev
    }), React.createElement("div", {
      className: "v-bcs"
    }, React.createElement("img", {
      className: "bg",
      src: "images/story-bg/monhero_plaza_evening.jpg",
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "ttl"
    }, name, " ・ 1戦"), s.awake && typeof MsxKira === 'function' && typeof msxKiraOf === 'function' ? React.createElement(MsxKira, {
      kind: msxKiraOf(s.awake),
      src: msxMonImg(s.species),
      className: "ml"
    }, React.createElement("img", {
      src: msxMonImg(s.species),
      alt: "",
      style: {
        height: '100%',
        objectFit: 'contain'
      }
    })) : React.createElement("img", {
      className: "ml",
      src: msxMonImg(s.species),
      alt: ""
    }), React.createElement("img", {
      className: "mr",
      src: msxMonImg(opp.species),
      alt: ""
    }), React.createElement("div", {
      className: "vsw"
    }, "VS"), React.createElement("div", {
      className: "nb l"
    }, React.createElement("b", null, run.nick), React.createElement("small", null, React.createElement("i", {
      className: msxRankCls(ev.rank)
    }, ev.rank), " ", msxFmt(ev.power))), React.createElement("div", {
      className: "nb r"
    }, React.createElement("b", null, foeName), React.createElement("small", null, opp.champ ? '👑王者' : opp.rival ? 'ライバル' : msxMonName(opp.species)))), React.createElement("div", {
      className: "v-tabs t3"
    }, [['st', 'ステータス'], ['tech', '技'], ['etc', '能力']].map(([k, n]) => React.createElement("button", {
      type: "button",
      key: k,
      className: tab === k ? 'on' : '',
      onClick: () => setTab(k),
      style: {
        textAlign: 'center',
        background: tab === k ? '#3b2f0b' : '#1e1a36',
        border: `1.5px solid ${tab === k ? '#fde047' : '#475569'}`,
        borderRadius: 99,
        padding: 4,
        fontSize: 12,
        fontWeight: 900,
        color: tab === k ? '#fde047' : '#cbd5e1'
      }
    }, n))), React.createElement("div", {
      className: "v-card",
      style: {
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-evenly'
      }
    }, tab === 'st' ? React.createElement(React.Fragment, null, rowsSt.map(([k, n, a, c]) => React.createElement("div", {
      key: n,
      className: "v-vs1"
    }, React.createElement("b", {
      className: a >= c ? 'w' : ''
    }, a, typeof msxStatRankOf === 'function' ? React.createElement("i", {
      className: msxStatRankCls(a)
    }, msxStatRankOf(a)) : null), React.createElement("i", {
      className: "l",
      style: {
        '--bc': typeof MSX_STAT_COLOR !== 'undefined' ? MSX_STAT_COLOR[k] : undefined
      }
    }, React.createElement("u", {
      style: {
        width: `${a / 10}%`
      }
    })), React.createElement("span", null, n), React.createElement("i", {
      className: "r",
      style: {
        '--bc': typeof MSX_STAT_COLOR !== 'undefined' ? MSX_STAT_COLOR[k] : undefined
      }
    }, React.createElement("u", {
      style: {
        width: `${c / 10}%`
      }
    })), React.createElement("b", {
      className: c > a ? 'w' : ''
    }, typeof msxStatRankOf === 'function' ? React.createElement("i", {
      className: msxStatRankCls(c)
    }, msxStatRankOf(c)) : null, c))), React.createElement("div", {
      className: "v-vs1"
    }, React.createElement("b", {
      className: s.pop >= (opp.pop || 0) ? 'w' : ''
    }, s.pop), React.createElement("i", {
      className: "l p"
    }, React.createElement("u", {
      style: {
        width: `${s.pop}%`
      }
    })), React.createElement("span", null, "⭐ 人気"), React.createElement("i", {
      className: "r p"
    }, React.createElement("u", {
      style: {
        width: `${opp.pop || 0}%`
      }
    })), React.createElement("b", {
      className: (opp.pop || 0) > s.pop ? 'w' : ''
    }, Number.isFinite(opp.pop) ? opp.pop : '—')), React.createElement("div", {
      className: "v-vs1"
    }, React.createElement("b", {
      className: loyA >= (opp.loy || 0) ? 'w' : ''
    }, loyA), React.createElement("i", {
      className: "l p"
    }, React.createElement("u", {
      style: {
        width: `${loyA}%`
      }
    })), React.createElement("span", null, "🤝 忠誠"), React.createElement("i", {
      className: "r p"
    }, React.createElement("u", {
      style: {
        width: `${opp.loy || 0}%`
      }
    })), React.createElement("b", {
      className: (opp.loy || 0) > loyA ? 'w' : ''
    }, Number.isFinite(opp.loy) ? opp.loy : '—')), React.createElement("div", {
      className: "v-dist"
    }, React.createElement("div", null, ['零', '近', '中', '遠'].map((dn, i) => React.createElement("i", {
      key: dn,
      className: `a${lvA(distA[i])}`
    }, dn))), React.createElement("span", null, "間合いの適性"), React.createElement("div", null, [3, 2, 1, 0].map(i => React.createElement("i", {
      key: i,
      className: `a${lvA(distB[i])}`
    }, ['零', '近', '中', '遠'][i]))))) : tab === 'tech' ? React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-kv"
    }, React.createElement("b", null, run.nick), React.createElement("span", null, techA.length ? techA.join('・') : '初めから使える技')), React.createElement("div", {
      className: "v-kv",
      "data-msx-r3-opp-techs": oppTechIds.join(',')
    }, React.createElement("b", null, foeName), React.createElement("span", null, oppTechs.length ? oppTechs.map(t => `${t.name}(${techDistText(t)}・${t.kind === 'wise' ? 'かしこさ' : 'ちから'}・ガッツ${t.guts})`).join('、') : `技 ${opp.techs}つ`, "・熟練 ", opp.mastery))) : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-kv"
    }, React.createElement("b", null, "総合力"), React.createElement("span", null, msxFmt(ev.power), "(ランク ", ev.rank, ")")), React.createElement("div", {
      className: "v-kv"
    }, React.createElement("b", null, "相手の能力の合計"), React.createElement("span", null, msxFmt(opp.sum), "・あなた ", msxFmt(MSX_STATS.reduce((a, k) => a + s.stats[k], 0)))), opp.note ? React.createElement("div", {
      className: "v-kv"
    }, React.createElement("b", null, "うわさ"), React.createElement("span", null, opp.note)) : null)), React.createElement("div", {
      className: "v-hint"
    }, React.createElement("img", {
      src: msxFace(s.aid, 'excited'),
      alt: ""
    }), better.length ? React.createElement("span", null, better.length >= MSX_STATS.length ? '能力は全部' : better.slice(0, 2).join('と'), "は勝ってる! ", React.createElement("em", null, "落ち着いて"), "いこう!") : React.createElement("span", null, "相手は強いよ… ", React.createElement("em", null, "ねばって"), "いこう!")));
    const foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      className: "on",
      style: {
        flex: 1.2
      },
      onClick: result,
      "data-msx-r3-result": true
    }, "結果だけ見る"), React.createElement("button", {
      type: "button",
      className: "go",
      style: {
        flex: 1.2
      },
      onClick: () => setStep('watch'),
      "data-msx-r3-ready": true
    }, "準備完了 ▶"));
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "中断",
      onBack: onPause,
      body: body,
      foot: foot
    });
  }
  return React.createElement(MsxR3Bracket, {
    run: run,
    s: s,
    v: v,
    ev: ev,
    b: b,
    name: name,
    opp: opp,
    foeName: foeName,
    skip: skip,
    debug: debug,
    settle: settle,
    result: result,
    toCard: () => setStep('card'),
    onPause: onPause
  });
}
const MSX_R3_DIST = Object.freeze(['零', '近', '中', '遠']);
const MSX_R3_COURSE_BG = Object.freeze({
  fire: 'forest_evening',
  ice: 'forest_morning',
  wind: 'forest_deep',
  star: 'monhero_night'
});
const MSX_STAT_KEYS_R3 = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const MSX_R3_QCOL = Object.freeze(['#38bdf8', '#a78bfa', '#f472b6', '#34d399', '#fb7185', '#facc15']);
function MsxR3Shugyo({
  run,
  setRun,
  v,
  ev,
  onBack,
  onPause
}) {
  const {
    SUC
  } = msxSuc;
  const s0 = run.s;
  const SH = SUC.SHUGYO || {
    courses: {},
    pick: 2,
    hp: 30
  };
  const courses = Object.keys(SH.courses || {});
  const [course, setCourse] = useState(courses[0] || 'fire');
  const [want, setWant] = useState([]);
  const [res, setRes] = useState(null);
  const [fxDone, setFxDone] = useState(false);
  const [stOn, setStOn] = useState(false);
  const [focusT, setFocusT] = useState(null);
  const [pvOpen, setPvOpen] = useState(false);
  const [bdOpen, setBdOpen] = useState(false);
  useSuccessScene(res ? 'ascetic' : null, {
    season: msxCalendar(s0.turn).season
  });
  const qRes = res && !stOn ? res.out.learnedAll && res.out.learnedAll.length || res.out.learned ? 'qLearn' : 'qMiss' : null;
  useEffect(() => {
    if (qRes && typeof SuccessSound !== 'undefined') SuccessSound.se(qRes, 150);
  }, [qRes]);
  const all = typeof SUC.techsOf === 'function' ? SUC.techsOf(s0.species) : [];
  const superLeft = typeof SUC.superLeft === 'function' ? SUC.superLeft(s0) : 0;
  const isSuper = want.length >= 2;
  const list = typeof SUC.learnable === 'function' ? SUC.learnable(s0, course) : v.shugyo && v.shugyo.techs || [];
  const rateOf = {};
  const rankOf = {};
  list.forEach(t => {
    rateOf[t.id] = isSuper && t.superRate != null ? t.superRate : t.rate;
    rankOf[t.id] = t.rank;
  });
  const tickets = v.shugyo && v.shugyo.tickets || s0.tickets || 0;
  const superTk = SH.superTickets || 2;
  const tk0 = v.shugyo && v.shugyo.tickets || s0.tickets || 0;
  const hpOf = sup => typeof SUC.shugyoHpOf === 'function' ? SUC.shugyoHpOf(s0, sup) : (SH.hp || 30) * (sup ? 2 : 1);
  const shortOf = sup => Math.max(0, hpOf(sup) - Math.round(Number(s0.hp) || 0));
  const superWhy = superLeft <= 0 ? 'この育成の超修行は使いきった' : tk0 < superTk ? `超修行はチケットが${superTk}枚いる` : shortOf(true) ? `超修行は体力が${hpOf(true)}いる。体力があと${shortOf(true)}足りない` : '';
  const shFmt = n => {
    const x = Math.round(Number(n) * 10) / 10;
    return Number.isInteger(x) ? String(x) : x.toFixed(1);
  };
  const shThumb = m => m ? React.createElement(MsxMonFace, {
    species: m.species,
    colors: m.colors
  }) : null;
  const HACHI_PCT = Math.round((((SUC.GOOD || {}).shugyoGood || {}).shugyo || 0.2) * 100);
  const mulLine = (mi, sup) => {
    if (!mi) return null;
    const src = [];
    if (mi.hachi) src.push(`修行のハチマキ +${HACHI_PCT}%`);
    if (mi.assist) src.push(`修行効果アップ +${shFmt(mi.assist)}%`);
    if (mi.waza) src.push(`技習得効果アップ +${shFmt(mi.waza)}%`);
    if (mi.kiai) src.push('修行の気合い ×1.2');
    const tail = [];
    if (mi.toku) tail.push(`特別効果アップ +${shFmt(mi.toku)} を足してから`);
    if (sup) tail.push('超修行で2回分');
    if (!src.length && !tail.length) return React.createElement("span", null, "倍率は かかっていません");
    return React.createElement("span", null, "倍率 ", src.map((t, i) => React.createElement(React.Fragment, {
      key: i
    }, i ? '・' : '', React.createElement("span", {
      className: "q-nw"
    }, t))), src.length ? React.createElement(React.Fragment, null, " → ", React.createElement("span", {
      className: "q-nw"
    }, "合わせて ", React.createElement("b", null, "×", (Math.round(mi.mul * 100) / 100).toFixed(2)))) : React.createElement("span", {
      className: "q-nw"
    }, "×1.00"), tail.length ? React.createElement(React.Fragment, null, "（", tail.map((t, i) => React.createElement(React.Fragment, {
      key: i
    }, i ? '・' : '', React.createElement("span", {
      className: "q-nw"
    }, t))), "）") : null);
  };
  const toggle = id => setWant(w => w.includes(id) ? w.filter(x => x !== id) : w.length === 0 ? [id] : w.length === 1 && !superWhy ? [...w, id] : [id]);
  const pickInto = (id, i) => setWant(w => {
    const rest = w.filter(x => x !== id);
    if (superWhy) return [id];
    if (i === 0) return [id, ...rest].slice(0, 2);
    return rest.length ? [rest[0], id] : [id];
  });
  const go = () => {
    if (!want.length) return;
    const r = SUC.act(s0, {
      kind: 'shugyo',
      course,
      techs: want
    });
    if (!r.out.ok) return;
    const names = (r.out.learnedAll || (r.out.learned ? [r.out.learned] : [])).map(id => (all.find(t => t.id === id) || {}).name).filter(Boolean);
    const next = {
      ...run,
      s: r.state,
      phase: 'react',
      out: {
        ...r.out,
        parts: undefined,
        partsRaw: undefined,
        mulInfo: undefined,
        kind: 'shugyo'
      },
      log: [...(run.log || []), {
        turn: s0.turn,
        t: `${r.out.super ? '超修行' : '修行'}(${(SH.courses[course] || {}).name || ''}): ${names.length ? names.map(n => `「${n}」`).join('と') + 'を覚えた' : '能力が上がった'}`
      }].slice(-20)
    };
    setRun(next);
    setStOn(typeof MsxShugyoStages === 'function');
    setRes({
      out: r.out,
      before: s0.stats,
      hp0: s0.hp,
      s: r.state
    });
  };
  if (res && stOn) {
    const s = res.s;
    const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: SUC.peek(s),
      ev: SUC.evaluate(s)
    }), React.createElement("div", {
      className: "v-scene",
      style: {
        flex: '1 1 0',
        minHeight: 200
      }
    }, React.createElement(MsxShugyoStages, {
      key: `qs-${s0.turn}`,
      run: {
        ...run,
        s
      },
      o: res.out,
      onDone: () => setStOn(false)
    })));
    return React.createElement(MsxR3Frame, {
      run: {
        ...run,
        s
      },
      back: "中断",
      onBack: onPause,
      body: body,
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => setStOn(false),
        "data-msx-r3-qskip": true
      }, "⏩ 結果へ ▶"))
    });
  }
  if (res) {
    const o = res.out;
    const s = res.s;
    const gains = o.gain || {};
    const learned = o.learned ? all.find(t => t.id === o.learned) : null;
    const learnedAll = (o.learnedAll || (o.learned ? [o.learned] : [])).map(id => all.find(t => t.id === id)).filter(Boolean);
    const missed = (o.tries || []).filter(t => !t.hit).map(t => (all.find(x => x.id === t.id) || {}).name).filter(Boolean);
    const tries = (o.tries || []).map(x => ({
      ...x,
      t: all.find(y => y.id === x.id)
    })).filter(x => x.t);
    const stg = (SH.courses[o.course] || {}).stages || [];
    const helpers = Array.from(new Set((o.stages || []).flat()));
    void stg;
    const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
      s: s,
      v: SUC.peek(s),
      ev: SUC.evaluate(s),
      hpFrom: Number.isFinite(res.hp0) ? res.hp0 : null,
      gainTag: false
    }), React.createElement("div", {
      className: "v-scene",
      style: {
        flex: '1 1 0',
        minHeight: 200
      }
    }, React.createElement("img", {
      className: "bg",
      src: `images/story-bg/${MSX_R3_COURSE_BG[o.course] || 'forest_evening'}.jpg`,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), learned ? React.createElement("div", {
      className: "v-burst"
    }) : null, React.createElement("div", {
      className: "gr",
      style: {
        bottom: 'calc(16% - 5px)'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      noPeak: true,
      style: {
        bottom: '16%',
        height: '44%',
        ...(learned ? {} : {
          filter: 'grayscale(.25)'
        })
      }
    }), React.createElement("div", {
      className: `v-stamp msx-pop ${learned ? '' : tries.length ? 'ng' : 'ok msx-qend'}`,
      style: {
        top: '5%',
        fontSize: learned ? 38 : tries.length ? 'min(30px, 8.4vw)' : 32
      },
      "data-msx-r3-qstamp": learned ? 'hit' : tries.length ? 'miss' : 'none'
    }, learned ? missed.length ? '1つ覚えた!' : '技を覚えた!' : tries.length ? '覚えられなかった…' : '修行終わり!', React.createElement("small", null, learnedAll.length > 1 ? `✨ ${learnedAll.map(x => x.name).join('・')}` : learned ? `✨ ${learned.name}(${MSX_R3_DIST[Math.min(...(learned.dist || [1]))]}の間合い)` : tries.length ? `次は覚える率が +${SH.miss || 15}%` : '能力が上がった')), helpers.length ? React.createElement("div", {
      className: "v-chips",
      style: {
        top: 'auto',
        bottom: 8
      }
    }, React.createElement("span", {
      className: "v-chip ylw",
      "data-msx-r3-qhelp": true
    }, "👥 編成の", helpers.length, "体が いっしょに修行した")) : null), tries.length ? React.createElement("div", {
      className: "q-res",
      "data-msx-r3-qres": true
    }, tries.map(x => React.createElement("div", {
      key: x.id,
      className: `q-ri ${x.hit ? 'hit' : 'miss'}`,
      "data-msx-r3-qri": x.hit ? 'hit' : 'miss'
    }, React.createElement("span", {
      className: "ti",
      "aria-hidden": "true"
    }, React.createElement(MsxSkillArt, {
      t: x.t,
      uid: `qr${x.id}`
    })), React.createElement("span", {
      className: "nm"
    }, React.createElement("b", null, x.t.name), React.createElement("small", null, "覚える率 ", Math.round((x.rate || 0) * 100), "%")), React.createElement("span", {
      className: "rs"
    }, x.hit ? React.createElement("b", null, "覚えた!") : React.createElement(React.Fragment, null, React.createElement("b", null, "覚えられなかった"), React.createElement("small", null, "次は +", SH.miss || 15, "%")))))) : null, o.partsRaw || o.mulInfo ? (() => {
      const rawP = o.partsRaw || {};
      const fitP = o.parts || {};
      const bdRows = MSX_STAT_KEYS_R3.map(k => {
        const rp = rawP[k] || {
          base: 0,
          team: []
        };
        const raw = rp.base + (rp.team || []).reduce((a, x) => a + x.v, 0);
        const g = gains[k] || 0;
        if (!(raw > 0) && !g) return null;
        return {
          k,
          rp,
          g
        };
      }).filter(Boolean);
      const maxG = Math.max(1, ...bdRows.map(x => x.g));
      return React.createElement("div", {
        className: "q-bd",
        "data-msx-r3-qbd": true
      }, React.createElement("button", {
        type: "button",
        className: "q-bd-h q-tgl",
        onClick: () => setBdOpen(!bdOpen),
        "aria-expanded": bdOpen
      }, "上がった量の詳しい内訳", React.createElement("span", {
        className: "q-tgl-t"
      }, bdOpen ? '閉じる ▴' : '開く ▾')), bdOpen ? React.createElement(React.Fragment, null, bdRows.map(({
        k,
        rp,
        g
      }) => {
        const before = Math.round(Number((res.before || {})[k]) || 0);
        const after = Math.round(Number((s.stats || {})[k]) || 0);
        const segs = fitP[k] || [];
        return React.createElement("div", {
          className: "q-bd-row",
          key: k
        }, React.createElement("span", {
          className: "q-bd-k"
        }, MSX_STAT_ICON[k], " ", MSX_STAT_NAME[k]), React.createElement("span", {
          className: "q-bd-bar"
        }, segs.map((x, n) => React.createElement("i", {
          key: n,
          style: {
            width: `${x.v / maxG * 100}%`,
            background: x.src === 'course' ? '#f59e0b' : MSX_R3_QCOL[x.i % MSX_R3_QCOL.length]
          }
        }))), React.createElement("span", {
          className: "q-bd-v"
        }, React.createElement("small", null, msxFmt(before), "→"), React.createElement("b", null, msxFmt(after)), React.createElement("em", null, "+", g)), React.createElement("span", {
          className: "q-bd-parts"
        }, rp.base > 0 ? React.createElement("span", {
          className: "q-bd-p course"
        }, React.createElement("em", null, "⛰️"), React.createElement("b", null, "+", shFmt(rp.base)), React.createElement("small", null, "行き先")) : null, (rp.team || []).map((x, n) => React.createElement("span", {
          key: n,
          className: "q-bd-p team"
        }, shThumb((s.team || [])[x.i]), React.createElement("b", null, "+", shFmt(x.v)), React.createElement("small", null, ['得意1', '得意2', '得意3'][x.top] || '得意'))), g <= 0 ? React.createElement("span", {
          className: "q-bd-p none"
        }, "もう上がりきっている") : null));
      }), React.createElement("div", {
        className: "q-bd-mul msx-kp"
      }, mulLine(o.mulInfo, o.super))) : null);
    })() : null, React.createElement(MsxStRow, {
      who: s,
      stats: s.stats,
      ups: gains
    }), React.createElement("div", {
      className: "v-log msx-kp"
    }, React.createElement("span", {
      className: "hd2"
    }, "⚔ 修行のけっか"), React.createElement("br", null), Object.keys(gains).length ? null : React.createElement(React.Fragment, null, "能力は上がらなかった/"), "体力が ", React.createElement("b", {
      className: "gd"
    }, Math.max(0, res.hp0 - s.hp)), " 下がった", learnedAll.length ? React.createElement(React.Fragment, null, "/技", learnedAll.map((x, i) => React.createElement(React.Fragment, {
      key: x.id
    }, i ? 'と' : '', "「", React.createElement("b", {
      className: "ga"
    }, x.name), "」")), "を覚えた!") : null, missed.length ? React.createElement(React.Fragment, null, "/", missed.join('・'), "は覚えられなかった") : null, o.aptUp ? React.createElement(React.Fragment, null, React.createElement("br", null), "📏 「", MSX_R3_DIST[o.aptUp.dist], "」の間合い適性が ", React.createElement("b", {
      className: "ga"
    }, o.aptUp.grade), " に上がった!") : null));
    const fx = learned && !fxDone && typeof MsxFxMoment === 'function' ? React.createElement(MsxFxMoment, {
      kind: "tech",
      title: learned.name,
      sub: "技をおぼえた!",
      species: s.species,
      colors: run.colors,
      skill: {
        kind: 'normal',
        name: learned.name
      },
      onDone: () => setFxDone(true)
    }) : null;
    return React.createElement(MsxR3Frame, {
      run: {
        ...run,
        s
      },
      back: "中断",
      onBack: onPause,
      body: React.createElement(React.Fragment, null, body, fx),
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: onBack,
        "data-msx-r3-qnext": true
      }, "次へ ▶"))
    });
  }
  const cur = SH.courses[course] || {
    stages: []
  };
  const aptG = typeof SUC.aptGradesOf === 'function' ? SUC.aptGradesOf(s0) : null;
  const GR = SUC.DIST_UP && SUC.DIST_UP.grades || [];
  const aptHead = aptG ? d => {
    const g = aptG[d] || SH.aptBase || 'C';
    const i = GR.indexOf(g);
    const b = GR.indexOf(SH.aptBase || 'C');
    return {
      g,
      add: i >= 0 && b >= 0 ? (i - b) * (SH.aptStep || 5) : 0
    };
  } : null;
  const tkMax = SUC.TECH_MAX || 99;
  const full = (s0.techs || []).length >= tkMax;
  const techName = id => (all.find(x => x.id === id) || {}).name || id;
  const condsOf = t => {
    const L = t && t.learn || {};
    const out = [];
    if (L.start) return out;
    Object.entries(L.st || {}).forEach(([k, n]) => out.push({
      k: `st-${k}`,
      short: `${MSX_STAT_NAME[k] || k} ${msxFmt(n)}で`,
      long: msxPh(`${MSX_STAT_ICON[k] || ''} ${MSX_STAT_NAME[k] || k}が｜${msxFmt(n)} 以上｜(いま ${msxFmt(Math.round((s0.stats || {})[k] || 0))})`),
      ok: ((s0.stats || {})[k] || 0) >= n
    }));
    Object.entries(L.need || {}).forEach(([id, n]) => out.push({
      k: `nd-${id}`,
      short: `${techName(id)} 熟練${n}で`,
      long: msxPh(`「${techName(id)}」の熟練が｜${n} 以上｜${(s0.techs || []).includes(id) ? `(いま ${(s0.mastery || {})[id] || 0})` : '(まだ覚えていない)'}`),
      ok: ((s0.mastery || {})[id] || 0) >= n
    }));
    return out;
  };
  const grade = (k, v) => (typeof msaTechGradeTxt === 'function' ? msaTechGradeTxt(k, v) : typeof msaTechGrade === 'function' ? msaTechGrade(k, v) : '') || '−';
  const tdRows = t => React.createElement(React.Fragment, null, React.createElement("span", {
    className: "kv"
  }, React.createElement("b", null, "技種"), React.createElement("span", {
    className: "vv"
  }, t.kind === 'wise' ? 'かしこさ' : 'ちから')), typeof MsaHabit === 'function' && t.habit ? React.createElement("span", {
    className: "kv",
    "data-msx-tech-habit": true
  }, React.createElement("b", null, "技の型"), React.createElement("span", {
    className: "vv"
  }, React.createElement(MsaHabit, {
    habit: t.habit,
    long: true
  }))) : null, React.createElement("span", {
    className: "kv"
  }, React.createElement("b", null, "消費ガッツ"), React.createElement("span", {
    className: "vv"
  }, t.guts)), React.createElement("span", {
    className: "kv"
  }, React.createElement("b", null, "ダメージ"), React.createElement("span", {
    className: "gd"
  }, grade('power', t.power), Number.isFinite(t.power) ? React.createElement("small", {
    className: "msx-md-pw"
  }, "威力 ", t.power) : null)), React.createElement("span", {
    className: "kv"
  }, React.createElement("b", null, "命中率"), React.createElement("span", {
    className: "gd"
  }, grade('hit', t.hit))), React.createElement("span", {
    className: "kv"
  }, React.createElement("b", null, "ガッツダウン"), React.createElement("span", {
    className: "gd"
  }, grade('gd', t.gd))), React.createElement("span", {
    className: "kv"
  }, React.createElement("b", null, "クリティカル率"), React.createElement("span", {
    className: "gd"
  }, grade('crit', t.crit))), React.createElement("span", {
    className: "kv msx-gd-note",
    "data-msx-grade-note": true
  }, "評価は G〜SS の9段(SS がいちばん高い)。ダメージは段の中も −・+ で3つ"), typeof msxTechMoveTxt === 'function' && msxTechMoveTxt(t) ? React.createElement("span", {
    className: "kv"
  }, React.createElement("b", null, "使ったあと"), React.createElement("span", {
    className: "vv"
  }, msxTechMoveTxt(t))) : null, (s0.techs || []).includes(t.id) && typeof msxMasteryOf === 'function' ? (() => {
    const m = msxMasteryOf(s0.mastery, t.id);
    const b = typeof msxMasteryBoost === 'function' ? msxMasteryBoost(SUC, t.id, m) : null;
    return React.createElement(React.Fragment, null, React.createElement("span", {
      className: "kv"
    }, React.createElement("b", null, "熟練"), React.createElement("span", {
      className: "vv"
    }, m, "/100")), React.createElement("span", {
      className: "kv"
    }, React.createElement("b", null, "熟練の効き目"), React.createElement("span", {
      className: "vv"
    }, b ? `威力+${b.pow}%・命中+${b.hit}%` : 'まだ無し')));
  })() : null);
  const noTech = !list.length;
  const noTechWhy = full || all.every(x => (s0.techs || []).includes(x.id)) ? '覚えられる技がもうありません' : 'いま覚えられる技がありません(能力や熟練を上げると増える)';
  const say = msxPh(want.length >= 2 ? '「2つで｜超修行!｜2つとも｜覚えることも｜あるよ。｜能力の上がりも｜疲れも｜2回分だからね」' : want.length === 1 ? superWhy ? `「この技で｜いこう!｜(${superWhy}から、｜技は｜1つだけ)」` : '「いいね!｜もう1つ選ぶと｜超修行に｜なるよ」' : noTech ? '「いまは｜覚えられる技が｜ないみたい」' : '「まず｜覚えたい技を｜枠に入れてね。｜2つ入れると｜超修行!」');
  const slot = id => {
    if (!id) return React.createElement("div", {
      className: "q-slot msx-kp",
      "data-msx-r3-qslot": "0"
    }, want.length ? superWhy ? '超修行は できない' : '+ もう1つ選ぶと 🔥超修行' : noTech ? 'いま覚えられる技がない' : '＋ 下の緑の技を押して入れる');
    const t = all.find(x => x.id === id) || {};
    const bc = typeof SUC.techBoostConds === 'function' ? SUC.techBoostConds(s0, t, want) : [];
    const rate = typeof SUC.techRate === 'function' ? SUC.techRate(s0, t, {
      course,
      super: isSuper,
      picks: want
    }) : rateOf[id] || 0;
    const BC = {
      n: c => `覚えた技 ${c.need}つ以上`,
      pop: c => `人気 ${c.need}以上`,
      sum: c => `選んだ技の段の合計 ${c.need}以上`
    };
    return React.createElement("div", {
      className: "q-slot on msx-kp",
      onClick: () => toggle(id),
      "data-msx-r3-qslot": id
    }, React.createElement("small", null, MSX_R3_DIST[Math.min(...(t.dist || [1]))], "・R", rankOf[id] || '-', typeof SUC.techAptAdd === 'function' ? ` ・適性 ${(() => {
      const a = SUC.techAptAdd(s0, t);
      return a ? `${a > 0 ? '+' : ''}${a}%` : '±0';
    })()}` : ''), React.createElement("div", {
      className: "q-slot-nr"
    }, React.createElement("b", {
      className: "n"
    }, t.name), React.createElement("b", {
      className: "r",
      "data-msx-r3-qrate": true
    }, Math.round(rate * 100), "%")), bc.length ? React.createElement("ul", {
      "data-msx-r3-qconds": true
    }, bc.slice(0, 4).map((c, i) => React.createElement("li", {
      key: `${c.type}${i}`,
      className: c.ok ? 'ok' : ''
    }, React.createElement("i", null, "上乗せ"), React.createElement("span", null, (BC[c.type] || (() => ''))(c)), React.createElement("em", {
      className: c.ok ? '' : 'no'
    }, c.ok ? '済 +5%' : 'まだ')))) : React.createElement("ul", null, React.createElement("li", null, React.createElement("i", null, "条件"), "なし")));
  };
  const pvParts = typeof SUC.shugyoPartsOf === 'function' ? SUC.shugyoPartsOf(s0, course) : null;
  const pvMul = typeof SUC.shugyoMulOf === 'function' ? SUC.shugyoMulOf(s0) : null;
  const pvRows = pvParts ? MSX_STAT_KEYS_R3.map(k => {
    const p = pvParts[k] || {
      base: 0,
      team: []
    };
    const raw = p.base + (p.team || []).reduce((a, x) => a + x.v, 0);
    if (!(raw > 0)) return null;
    const exp = Math.round((raw * (pvMul ? pvMul.mulB : 1) + (pvMul ? pvMul.toku : 0)) * (pvMul ? pvMul.mulA : 1) * (isSuper ? 2 : 1));
    return {
      k,
      p,
      exp
    };
  }).filter(Boolean) : [];
  const pvTop = [...pvRows].sort((a, b) => b.exp - a.exp).slice(0, 2);
  const focusTech = focusT || all.find(x => x.id === want[0]) || all[0] || null;
  const body = React.createElement(React.Fragment, null, React.createElement(MsxBand, {
    s: s0,
    v: v,
    ev: ev,
    use: hpOf(isSuper)
  }), React.createElement("div", {
    className: "q-say"
  }, React.createElement("img", {
    src: typeof msxFace === 'function' ? msxFace(s0.aid, 'happy') : msxBody(s0.aid, 'happy'),
    alt: ""
  }), React.createElement("p", {
    className: "msx-kp",
    "data-msx-r3-qsay": true
  }, say)), React.createElement("div", {
    className: "q-sec"
  }, React.createElement("h3", null, React.createElement("i", null, "1"), "行き先", React.createElement("span", {
    className: "tk"
  }, "🎫 チケット ", tickets, "枚")), React.createElement("div", {
    className: "r3-bar q-dest"
  }, courses.map(k => React.createElement("button", {
    type: "button",
    key: k,
    className: `r3-chip ${k === course ? 'on' : ''}`,
    onClick: () => setCourse(k),
    "data-msx-r3-course": k
  }, SH.courses[k].name))), React.createElement("div", {
    className: "v-stg"
  }, cur.stages.map((pair, i) => React.createElement(React.Fragment, {
    key: i
  }, React.createElement("div", null, React.createElement("small", null, "第", i + 1, "段"), pair.map(k => `${MSX_STAT_ICON[k]} ${MSX_STAT_NAME[k]}`).join(' & ')), React.createElement("i", null, "▶"))), React.createElement("div", {
    className: "last"
  }, React.createElement("small", null, "さいごに"), "✨ 技を覚える")), pvRows.length ? React.createElement("div", {
    className: "q-pv",
    "data-msx-r3-qpv": true
  }, React.createElement("button", {
    type: "button",
    className: "q-pv-h q-tgl",
    onClick: () => setPvOpen(!pvOpen),
    "aria-expanded": pvOpen
  }, "上がる見込み", isSuper ? '（🔥超修行・2回分）' : '', pvOpen ? null : React.createElement("span", {
    className: "q-pv-sum"
  }, pvTop.map(({
    k,
    exp
  }) => `${MSX_STAT_NAME[k]} +${exp}`).join('・'), pvRows.length > 2 ? ` ほか${pvRows.length - 2}つ` : ''), React.createElement("span", {
    className: "q-tgl-t"
  }, pvOpen ? '閉じる ▴' : '開く ▾')), pvOpen ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "q-pv-grid"
  }, pvRows.map(({
    k,
    p,
    exp
  }) => React.createElement("div", {
    className: "q-pv-c",
    key: k
  }, React.createElement("div", {
    className: "q-pv-r1"
  }, React.createElement("span", {
    className: "q-pv-k"
  }, MSX_STAT_ICON[k], " ", MSX_STAT_NAME[k]), React.createElement("b", {
    className: "q-pv-t"
  }, "+", exp)), React.createElement("div", {
    className: "q-pv-r2"
  }, p.base > 0 ? React.createElement("span", {
    className: "q-pv-p course"
  }, "⛰️", React.createElement("b", null, "+", shFmt(p.base))) : null, (p.team || []).map((x, n) => React.createElement("span", {
    key: n,
    className: "q-pv-p team"
  }, shThumb((s0.team || [])[x.i]), React.createElement("b", null, "+", shFmt(x.v)), React.createElement("small", null, ['得意1', '得意2', '得意3'][x.top] || '得意'))))))), pvMul ? React.createElement("div", {
    className: "q-pv-mul msx-kp"
  }, mulLine(pvMul, isSuper)) : null) : null) : null, SUC.DIST_UP && SUC.DIST_UP.course && Number.isInteger(SUC.DIST_UP.course[course]) ? React.createElement("div", {
    className: "q-note msx-kp",
    "data-msx-r3-qapt": true
  }, "ときどき「", MSX_R3_DIST[SUC.DIST_UP.course[course]], "」の間合い適性が1段上がる", typeof SUC.aptUpRoom === 'function' && !SUC.aptUpRoom(s0, SUC.DIST_UP.course[course], 'quest') ? '(この育成では、もう上がらない)' : '') : null), React.createElement("div", {
    className: `q-sec q-want${want.length ? '' : ' need'}`,
    "data-msx-r3-qwant": true
  }, React.createElement("h3", null, React.createElement("i", null, "2"), "覚えたい技", React.createElement("span", {
    className: "tk"
  }, "2つで🔥超修行・残り", superLeft, "回")), React.createElement("div", {
    className: "q-slots"
  }, slot(want[0]), slot(want[1]))), React.createElement("div", {
    className: "q-sec q-list",
    "data-msx-r3-techlist": true
  }, React.createElement("h3", null, React.createElement("i", null, "3"), "覚えられる技", React.createElement("span", {
    className: "tk"
  }, "タップで右に詳しさ・入れ替え")), all.length ? React.createElement("div", {
    className: "q-twrap"
  }, React.createElement(MsxTechGrid, {
    className: "q",
    all: all,
    head: aptHead,
    cell: (alts, r, d, cellK) => {
      const gotOf = x => (s0.techs || []).includes(x.id);
      const pk = s0.techPick && typeof s0.techPick === 'object' ? s0.techPick[cellK] : null;
      const t = alts.find(x => x.id === pk && !gotOf(x)) || alts.find(gotOf) || alts.find(x => x.id === pk) || alts[0];
      const got = gotOf(t);
      const ok = rateOf[t.id] != null;
      const sel = want.includes(t.id);
      const cs = got || ok ? [] : condsOf(t);
      const ng = cs.find(x => !x.ok);
      const state = sel ? 'sel' : got ? 'got' : ok ? 'ok' : 'lock';
      const rk = Math.max(1, Math.min(5, Number(t.rank) || 1));
      return React.createElement("button", {
        type: "button",
        className: `tc ${t.kind === 'wise' ? 'wise' : 'pow'} q-cell ${state}${got || ok || sel ? ' got' : ' tg-not'}${focusTech && focusTech.id === t.id ? ' foc' : ''}`,
        "data-msx-r3-tech": t.id,
        "data-msx-cell": cellK,
        "aria-label": `${t.name}${got ? '(覚えた)' : sel ? '(選んだ)' : ok ? `(覚えられる ${Math.round(rateOf[t.id] * 100)}%)` : full ? '(技がいっぱい)' : ng ? `(${ng.short})` : '(条件あり)'}`,
        onClick: () => setFocusT(t)
      }, React.createElement("span", {
        className: "ti",
        "aria-hidden": "true"
      }, React.createElement(MsxSkillArt, {
        t: t,
        uid: `q${r}${d}`
      })), React.createElement("span", {
        className: `tg-rk rk${rk}`,
        "aria-hidden": "true"
      }, rk), got && typeof msxMasteryOf === 'function' ? React.createElement("span", {
        className: "tg-ms",
        "aria-hidden": "true",
        "data-msx-tech-ms": msxMasteryOf(s0.mastery, t.id)
      }, React.createElement("i", {
        style: {
          width: `${msxMasteryOf(s0.mastery, t.id)}%`
        }
      })) : null, got ? React.createElement("span", {
        className: "g qb",
        "aria-hidden": "true"
      }, "済") : ok ? React.createElement("span", {
        className: "g qb",
        "aria-hidden": "true"
      }, Math.round(rateOf[t.id] * 100), "%") : React.createElement("span", {
        className: "g qb",
        "aria-hidden": "true"
      }, "🔒"), alts.length > 1 ? React.createElement("span", {
        className: "tg-alt",
        "aria-hidden": "true",
        "data-msx-alt": cellK,
        "data-msx-alt-n": alts.length
      }, "⇄", alts.length) : null, React.createElement("span", {
        className: "tg-nm",
        "aria-hidden": "true"
      }, msxTechNm(t.name)));
    }
  }), (() => {
    const ft = focusTech;
    if (!ft) return null;
    const fGot = (s0.techs || []).includes(ft.id);
    const fSel = want.includes(ft.id);
    const fOk = rateOf[ft.id] != null;
    const fConds = fOk || fGot ? [] : condsOf(ft);
    return React.createElement("div", {
      className: "q-td side msx-kp",
      "data-msx-r3-qtd": ft.id
    }, React.createElement("div", {
      className: "q-td-nm"
    }, React.createElement("b", null, ft.name), React.createElement("em", null, fGot ? '覚えた' : fSel ? '選んだ' : fOk ? `覚えられる ${Math.round(rateOf[ft.id] * 100)}%` : '条件あり')), React.createElement("div", {
      className: "q-td-rows"
    }, tdRows(ft)), !fGot && fOk && typeof SUC.techBoostConds === 'function' ? (() => {
      const bc = SUC.techBoostConds(s0, ft, fSel ? want : [...want.slice(0, superWhy ? 0 : 1), ft.id]).slice(0, 4);
      const BC = {
        n: c => `覚えた技 ${c.need}つ以上`,
        pop: c => `人気 ${c.need}以上`,
        sum: c => `選んだ技の段の合計 ${c.need}以上`
      };
      return bc.length ? React.createElement("ul", {
        className: "q-td-conds",
        "data-msx-r3-qtd-conds": true
      }, bc.map((c, i) => React.createElement("li", {
        key: `${c.type}${i}`,
        className: c.ok ? 'ok' : ''
      }, React.createElement("i", null, "条件", i + 1), React.createElement("span", null, (BC[c.type] || (() => ''))(c)), React.createElement("em", null, c.ok ? '済 +5%' : 'まだ')))) : null;
    })() : null, fGot ? null : fOk ? React.createElement("div", {
      className: "q-td-act"
    }, want[0] === ft.id ? React.createElement("button", {
      type: "button",
      className: "off",
      onClick: () => toggle(ft.id)
    }, "1つ目から外す") : React.createElement("button", {
      type: "button",
      onClick: () => pickInto(ft.id, 0)
    }, superWhy && want.length ? 'この技に入れ替える' : '1つ目に入れる'), !superWhy && want.length ? want[1] === ft.id ? React.createElement("button", {
      type: "button",
      className: "off",
      onClick: () => toggle(ft.id)
    }, "2つ目から外す") : React.createElement("button", {
      type: "button",
      onClick: () => pickInto(ft.id, 1)
    }, "2つ目に入れる") : null) : React.createElement("div", {
      className: "q-lock q-td-cond"
    }, full ? React.createElement("p", null, "覚えられる技は ", tkMax, "つまで。いまは いっぱいです") : null, fConds.map((c, i) => React.createElement("div", {
      key: c.k,
      className: c.ok ? 'ok' : ''
    }, React.createElement("i", null, "条件", i + 1), React.createElement("span", {
      className: "msx-kp"
    }, c.long), React.createElement("b", null, c.ok ? '済' : 'まだ'))), !full && fConds.length ? React.createElement("p", null, "条件を全て満たすと、緑の「覚えられる」になります") : null));
  })()) : React.createElement("div", {
    className: "q-note msx-kp"
  }, "このモンスターの技の表がまだありません(能力だけ上がる)"), React.createElement("div", {
    className: "q-note msx-kp"
  }, "ランクが高い技ほど覚えにくい。能力・忠誠度・人気がよく仕上がっているほど、行き先の旬の季節ほど覚えやすい。外した技は、その技だけ次から覚えやすくなる。", typeof msxBetaAidOk !== 'function' || msxBetaAidOk('dra') ? '助手がドラだと、さらに覚えやすい' : '')));
  const hpShort = shortOf(isSuper);
  const pickWhy = noTech ? noTechWhy : want.length ? '' : '覚えたい技を枠に入れてください';
  const foot = React.createElement(React.Fragment, null, pickWhy && noTech ? React.createElement("div", {
    className: "q-hpng msx-kp",
    "data-msx-r3-qpick": true
  }, pickWhy) : null, hpShort ? React.createElement("div", {
    className: "q-hpng msx-kp",
    "data-msx-r3-qhp": true
  }, isSuper ? '超修行' : '修行', "は体力を ", hpOf(isSuper), " 使う。体力があと ", React.createElement("b", null, hpShort), " 足りない(休む・遊ぶで回復)") : null, React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    className: `go${hpShort || pickWhy ? ' off' : ''}`,
    disabled: tickets <= 0 || hpShort > 0 || !!pickWhy,
    onClick: go,
    "data-msx-r3-shugyo": true
  }, pickWhy ? noTech ? '修行できない' : '技を枠に入れると修行できる' : hpShort ? `体力があと${hpShort}足りない` : React.createElement(React.Fragment, null, isSuper ? '超修行する' : '修行する', React.createElement("img", {
    src: "images/success/items/training-ticket.png",
    alt: "チケット",
    style: {
      width: 20,
      height: 20,
      objectFit: 'contain',
      margin: '0 2px 0 6px'
    }
  }), tickets, " → ", Math.max(0, tickets - (isSuper ? superTk : 1))))));
  return React.createElement(MsxR3Frame, {
    run: run,
    onBack: onBack,
    body: body,
    foot: foot
  });
}
const MSX_R3_ASSIST_TEXT = Object.freeze({
  sokoji: v => `いっしょのトレーニングの伸び +${v.join('/')}%`,
  kizuna: v => `忠誠が高いほど伸びる +${v.join('/')}%`,
  kaketsuke: v => `得意なトレーニングに来る率 +${v.join('/')}点`,
  hirameki: v => `大成功の率 +${v.join('/')}点`,
  hitonatsu: v => `親密度の上がり ×${v.join('/')}`,
  atooshi: v => `1位の能力の伸び +${v.join('/')}%`,
  ochitsuki: v => `失敗の率 −${v.join('/')}%`,
  itawari: v => `減る体力 −${v.join('/')}%`,
  shugyo: v => `修行の伸び +${v.join('/')}%`
});
const MSX_R3_ASSIST_ICON = Object.freeze({
  sokoji: '🔥',
  kizuna: '💞',
  kaketsuke: '📯',
  hirameki: '✨',
  hitonatsu: '🤝',
  atooshi: '🎯',
  ochitsuki: '🧘',
  itawari: '🩹',
  shugyo: '⚔'
});
const MSX_R3_AUTO_ORDER = Object.freeze(['sokoji', 'hirameki', 'hitonatsu', 'atooshi', 'kaketsuke', 'kizuna', 'ochitsuki', 'itawari', 'shugyo']);
function MsxR3Over({
  run,
  setRun,
  ctx,
  bondLv,
  onPause,
  debug
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  if (s.over !== 'gameover' && (run.arcAfter || s.ending && !s.ending.seen)) {
    const v = SUC.peek(s);
    const ev = SUC.evaluate(s);
    const c = ctx || {
      id: s.id,
      turn: s.turn,
      aid: s.aid,
      mon: run.nick,
      species: s.species
    };
    if (run.arcAfter) return React.createElement(MsxArcAfter, {
      run: run,
      v: v,
      ev: ev,
      onPause: onPause,
      ctx: c,
      bondLv: bondLv || 1,
      after: run.arcAfter,
      onDone: () => setRun({
        ...run,
        arcAfter: undefined
      })
    });
    return React.createElement(MsxArcEnding, {
      run: run,
      setRun: setRun,
      v: v,
      ev: ev,
      onPause: onPause,
      ctx: c,
      bondLv: bondLv || 1
    });
  }
  if (s.over === 'gameover') return React.createElement(MsxR3GameOver, {
    run: run,
    setRun: setRun,
    onPause: onPause
  });
  return React.createElement(MsxR3Retire, {
    run: run,
    setRun: setRun,
    onPause: onPause,
    debug: debug,
    SUC: SUC
  });
}
function MsxR3GameOver({
  run,
  setRun,
  onPause
}) {
  const {
    SUC
  } = msxSuc;
  const s = run.s;
  const v = SUC.peek(s);
  const ev = SUC.evaluate(s);
  const [log, setLog] = useState(false);
  const [busy, setBusy] = useState(false);
  const [fxDone, setFxDone] = useState(false);
  useSuccessScene('gameOver');
  const again = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await msxR3GameOver(s);
      await msxR3ClearRun(run.id);
    } catch (e) {}
    setRun(null);
    onPause();
  };
  void v;
  void ev;
  const body = React.createElement(React.Fragment, null, React.createElement("div", {
    className: "v-scene dk",
    style: {
      flex: '1 1 0',
      minHeight: 220
    }
  }, React.createElement("img", {
    className: "bg",
    src: "images/story-bg/monhero_plaza_evening.jpg",
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "gr",
    style: {
      bottom: 'calc(36% - 5px)'
    }
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    style: {
      bottom: '36%',
      height: '30%',
      filter: 'grayscale(.6) drop-shadow(0 8px 5px #0009)',
      transform: 'translateX(-50%) rotate(-8deg)'
    }
  }), React.createElement("div", {
    className: "v-stamp ng msx-pop",
    "data-msx-r3-over-ttl": true,
    style: {
      top: '5%',
      fontSize: 36,
      letterSpacing: 0,
      color: '#fee2e2',
      WebkitTextStroke: '3px #450a0a',
      paintOrder: 'stroke fill',
      textShadow: '0 3px 0 #450a0a, 0 0 12px #000'
    }
  }, "育成は ここまで…", React.createElement("small", null, "デビュー戦に 3回 負けた"))), React.createElement("div", {
    className: "v-card"
  }, React.createElement("div", {
    className: "v-kv"
  }, React.createElement("b", null, "記録"), React.createElement("span", null, s.turn, "ターン・トレーニング ", s.log && s.log.train || 0, "回")), React.createElement("div", {
    className: "v-kv msx-kp"
  }, React.createElement("b", null, "もちかえり"), React.createElement("span", null, "持ちこみ・使ったアイテム・修行チケットは戻らない。マスモンボックスには入らない"))), React.createElement(MsxSay, {
    aid: s.aid,
    ex: "troubled",
    text: `「…つぎは もっとトレーニングしてから挑もう。わたしも 手伝うから! ${run.nick || 'このモンスター'}も、がんばったよ」`
  }), !fxDone && typeof MsxFxMoment === 'function' ? React.createElement(MsxFxMoment, {
    kind: "over",
    title: "育成は ここまで…",
    sub: "デビュー戦に 3回 負けた",
    species: s.species,
    colors: run.colors,
    onDone: () => setFxDone(true)
  }) : null, log ? React.createElement("div", {
    className: "v-card"
  }, (run.log || []).length ? run.log.slice().reverse().map((l, i) => React.createElement("div", {
    key: i,
    className: "msx-note"
  }, l.turn, "ターン目: ", l.t)) : React.createElement("div", {
    className: "msx-note"
  }, "まだありません")) : null);
  const foot = React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    onClick: () => setLog(!log)
  }, "📖 記録を見る"), React.createElement("button", {
    type: "button",
    className: "go",
    disabled: busy,
    onClick: again,
    "data-msx-r3-again": true
  }, "育成を終えて モンサクルームへ ▶"));
  return React.createElement(MsxR3Frame, {
    run: run,
    back: "中断",
    onBack: onPause,
    body: body,
    foot: foot
  });
}
function MsxR3Retire({
  run,
  setRun,
  onPause,
  debug,
  SUC
}) {
  const s = run.s;
  const [step, setStep] = useState(() => run.s.pts > 0 ? 'e3' : 'e0');
  const capOfPt = (w, k) => String(k).startsWith('m:') ? Infinity : typeof SUC.statCapOf === 'function' ? SUC.statCapOf(w, k) : 999;
  const replayPts = list => {
    let w = s;
    for (const k of list) {
      if (w.stats[k] >= capOfPt(w, k)) continue;
      const r = SUC.spendPts(w, k, 1);
      if (r.out.ok) w = r.state;
    }
    return w;
  };
  const [ptList, setPtList] = useState([]);
  const ptListRef = useRef(ptList);
  ptListRef.current = ptList;
  const setPtListNow = list => {
    ptListRef.current = list;
    setPtList(list);
  };
  const ws = useMemo(() => replayPts(ptList), [s, ptList]);
  const [ptTab, setPtTab] = useState('stat');
  const [ptUnitM, setPtUnitM] = useMsxPtUnit(true);
  const [ptUnit, setPtUnit] = useMsxPtUnit();
  const [ptWarn, setPtWarn] = useState('');
  const [pick, setPick] = useState({});
  const [atab, setAtab] = useState(null);
  const [asel, setAsel] = useState(null);
  const [fxDone, setFxDone] = useState(false);
  useSuccessScene('retire');
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [box, setBox] = useState(null);
  const [res, setRes] = useState(null);
  const [rankFix, setRankFix] = useState(null);
  const [showBox, setShowBox] = useState(false);
  const [, setTablesReady] = useState(0);
  useMsxR3Lines(s.aid);
  useEffect(() => {
    let alive = true;
    msxR3ReadBox().then(b => {
      if (alive) setBox(b);
    });
    return () => {
      alive = false;
    };
  }, [res]);
  useEffect(() => {
    let alive = true;
    msxR3LoadTables().then(() => {
      if (alive) setTablesReady(n => n + 1);
    });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (step !== 'done' && step !== 'best3') return undefined;
    const base = res && res.rank;
    if (!base || base.ok || !base.pending || rankFix) return undefined;
    let alive = true;
    (async () => {
      try {
        if (typeof monsucRankFlush === 'function') await monsucRankFlush();
        if (!alive) return;
        const st = typeof monsucRankStatusOf === 'function' ? await monsucRankStatusOf(run.id) : null;
        if (!alive || st !== 'sent') return;
        let place = null;
        if (typeof monsucRankRead === 'function') {
          const d = await monsucRankRead({
            beta: s.rankBeta === 3 ? 3 : s.rankBeta === 2 ? 2 : 1
          });
          if (d && d.mine) place = d.mine.place;
        }
        if (alive) setRankFix({
          ok: true,
          placeAll: place
        });
      } catch (_) {}
    })();
    return () => {
      alive = false;
    };
  }, [step, res, rankFix]);
  const ev = SUC.evaluate(ws);
  const ev0 = SUC.evaluate(s);
  const right = `${Math.min(s.turn, msxSuc.core.TOTAL_TURNS)} / ${msxSuc.core.TOTAL_TURNS}ターン`;
  const grade = msxR3Grade(ev.power);
  const RK = msxR3Ranks();
  const ri = Math.max(0, RK.findIndex(([k]) => k === grade.rank));
  const near = RK.slice(Math.max(0, Math.min(ri - 1, RK.length - 4)), Math.max(0, Math.min(ri - 1, RK.length - 4)) + 4);
  const nextR = RK[ri + 1] || null;
  if (showBox) return React.createElement(MsxR3Box, {
    onClose: () => {
      setShowBox(false);
      setRes(null);
    }
  });
  if (step === 'e0') {
    const plain = grade.label === `${grade.rank}${grade.step}`;
    const toNext = Number.isFinite(grade.toNext) ? grade.toNext : 0;
    const nextMin = ev.power + toNext;
    const curMin = nextMin - (SUC.GRADE_STEP || 500);
    const nextLabel = !plain ? null : nextR && nextMin >= nextR[1] ? `${nextR[0]}1` : `${grade.rank}${grade.step + 1}`;
    const pct = Math.max(0, Math.min(100, Math.round((ev.power - curMin) / Math.max(1, nextMin - curMin) * 100)));
    const body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-scene r3-grade",
      style: {
        flex: '1 1 0'
      },
      "data-msx-r3-grade": true
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(Math.min(s.turn, msxSuc.core.TOTAL_TURNS)).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("span", {
      className: "r3-gaura",
      "aria-hidden": "true"
    }), React.createElement("div", {
      className: "gr",
      style: {
        bottom: 'calc(24% - 5px)',
        width: '46%'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        bottom: '24%',
        height: '64%'
      },
      live: true
    }), React.createElement("div", {
      className: "r3-gttl"
    }, "育成グレード"), React.createElement("div", {
      className: "r3-medal msx-pop"
    }, React.createElement("b", null, plain ? grade.rank : grade.label, plain ? React.createElement("sup", null, grade.step) : null), React.createElement("span", null, "GRADE")), React.createElement("div", {
      className: "r3-gcard"
    }, React.createElement("div", {
      className: "v-num"
    }, React.createElement("small", null, "総合力"), React.createElement("b", null, msxFmt(ev.power))), nextLabel ? React.createElement("div", {
      className: "r3-gbar"
    }, React.createElement("span", {
      className: "g"
    }, React.createElement("b", null, grade.label), React.createElement("small", null, msxFmt(curMin))), React.createElement("u", null, React.createElement("i", {
      style: {
        width: `${pct}%`
      }
    })), React.createElement("span", {
      className: "g nx"
    }, React.createElement("b", null, nextLabel), React.createElement("small", null, msxFmt(nextMin)))) : null, nextLabel ? React.createElement("div", {
      className: "r3-gnx"
    }, nextLabel, " まで あと ", React.createElement("b", null, msxFmt(toNext))) : null)), React.createElement(MsxStRow, {
      who: ws,
      stats: ws.stats
    }), React.createElement(MsxSay, {
      aid: s.aid,
      ex: "excited",
      text: `「${grade.label} だよ! ${run.nick || 'このモンスター'}、よくがんばったね!」`
    }));
    return React.createElement(MsxR3Frame, {
      run: run,
      back: s.pts > 0 ? '戻る' : 'モンサクルームへ',
      onBack: s.pts > 0 ? () => setStep('e3') : onPause,
      right: right,
      body: body,
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => setStep('e1'),
        "data-msx-r3-e0": true
      }, "次へ ▶"))
    });
  }
  if (step === 'e3') {
    const capOf = capOfPt;
    const spend = k => {
      const list = ptListRef.current.slice();
      let w = replayPts(list);
      if (String(k).startsWith('m:')) {
        const lim = msxPtLimitM(ptUnitM, SUC.PTS && SUC.PTS.mastery || 10);
        let n = 0;
        while (n < lim) {
          const r = SUC.spendPts(w, k, 1);
          if (!r.out.ok) break;
          w = r.state;
          list.push(k);
          n += 1;
        }
        if (n) {
          setPtWarn('');
          setPtListNow(list);
        }
        return;
      }
      const budget = msxPtLimit(ptUnit);
      let n = 0;
      let spent = 0;
      while (true) {
        if (w.stats[k] >= capOf(w, k)) break;
        const c = SUC.ptsCost(w, k);
        if (spent + c > budget) break;
        const r = SUC.spendPts(w, k, 1);
        if (!r.out.ok) break;
        w = r.state;
        list.push(k);
        spent += c;
        n += 1;
      }
      if (n) {
        setPtWarn('');
        setPtListNow(list);
      } else if (budget !== Infinity && w.pts >= SUC.ptsCost(w, k) && w.stats[k] < capOf(w, k)) setPtWarn(`「${ptUnit}P」では足りないよ(この能力はいま ${SUC.ptsCost(w, k)}点で +1)`);
    };
    const undoK = k => {
      const list = ptListRef.current.slice();
      if (String(k).startsWith('m:')) {
        const lim = msxPtLimitM(ptUnitM, SUC.PTS && SUC.PTS.mastery || 10);
        let n = 0;
        while (n < lim) {
          const i = list.lastIndexOf(k);
          if (i < 0) break;
          list.splice(i, 1);
          n += 1;
        }
        if (n) {
          setPtWarn('');
          setPtListNow(list);
        }
        return;
      }
      const budget = msxPtLimit(ptUnit);
      const costs = [];
      let val = s.stats[k];
      for (const x of list) {
        if (x !== k) continue;
        costs.push(SUC.ptsCost({
          ...s,
          stats: {
            ...s.stats,
            [k]: val
          }
        }, k));
        val += 1;
      }
      let n = 0;
      let back = 0;
      while (costs.length) {
        const c = costs[costs.length - 1];
        if (back + c > budget) break;
        const i = list.lastIndexOf(k);
        if (i < 0) break;
        list.splice(i, 1);
        costs.pop();
        back += c;
        n += 1;
      }
      if (n) {
        setPtWarn('');
        setPtListNow(list);
      } else if (budget !== Infinity && costs.length) setPtWarn(`「${ptUnit}P」では戻せないよ(最後の +1 は ${costs[costs.length - 1]}点ぶん)`);
    };
    const preset = kind => {
      let w = s;
      const list = [];
      const one = k => {
        if (w.stats[k] >= capOf(w, k)) return false;
        const r = SUC.spendPts(w, k, 1);
        if (!r.out.ok) return false;
        w = r.state;
        list.push(k);
        return true;
      };
      if (kind === 'top') {
        const k = ev0.top && ev0.top[0] ? ev0.top[0] : 'pow';
        while (w.pts > 0 && one(k)) {}
      } else if (kind === 'low') {
        while (w.pts > 0) {
          const k = MSX_STATS.slice().sort((x, y) => w.stats[x] - w.stats[y])[0];
          if (!one(k)) break;
        }
      } else if (kind === 'bal') {
        let moved = true;
        while (moved && w.pts > 0) {
          moved = false;
          for (const k of MSX_STATS) {
            if (one(k)) moved = true;
          }
        }
      }
      setPtListNow(list);
    };
    const ownT = typeof SUC.techsOf === 'function' ? SUC.techsOf(s.species) : [];
    const mTechs = typeof SUC.techsOfRun === 'function' ? SUC.techsOfRun(s) : (Array.isArray(s.techs) ? s.techs : []).map(id => ownT.find(t => t && t.id === id)).filter(Boolean);
    const body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-pt"
    }, React.createElement("div", {
      className: "n"
    }, "能力ポイント", React.createElement("b", null, ws.pts, React.createElement("small", {
      style: {
        fontSize: 11,
        color: '#cbd5e1'
      }
    }, " / ", s.pts))), React.createElement("div", {
      className: "r"
    }, "総合力 ", msxFmt(ev0.power), " → ", React.createElement("span", {
      className: "yel"
    }, msxFmt(ev.power)), " ", React.createElement("i", {
      className: msxRankCls(ev.rank)
    }, ev.rank), React.createElement("span", {
      "data-msx-pt-cap": true,
      style: {
        display: 'block',
        fontSize: 10.5,
        color: '#fbbf24'
      }
    }, "上限はふつう999・その期の目安を超えた能力は2ポイントで+1"))), React.createElement("div", {
      className: "v-scene r3-mscene",
      style: {
        flex: '1 1 0'
      }
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(Math.min(s.turn, msxSuc.core.TOTAL_TURNS)).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "gr",
      style: {
        bottom: 'calc(6% - 5px)',
        width: '40%'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        bottom: '6%',
        height: '74%'
      },
      live: true
    }), React.createElement("div", {
      className: "r3-mtag"
    }, "育成完了の前に")), React.createElement(MsxPtTabs, {
      tab: ptTab,
      setTab: setPtTab
    }), React.createElement(MsxPtUnits, {
      unit: ptTab === 'mastery' ? ptUnitM : ptUnit,
      setUnit: x => {
        if (ptTab === 'mastery') setPtUnitM(x);else setPtUnit(x);
        setPtWarn('');
      },
      mastery: ptTab === 'mastery'
    }), ptWarn ? React.createElement("div", {
      className: "msx-note",
      style: {
        color: '#fbbf24'
      },
      "data-msx-pt-warn": true
    }, ptWarn) : null, ptTab === 'mastery' ? React.createElement(MsxMasteryRows, {
      SUC: SUC,
      s: s,
      ws: ws,
      techs: mTechs,
      addOf: k => ptList.filter(x => x === k).length,
      plus: spend,
      minus: undoK
    }) : React.createElement(React.Fragment, null, React.createElement("div", {
      className: "r3-bar"
    }, React.createElement("span", {
      style: {
        fontSize: 10,
        color: '#cbd5e1',
        alignSelf: 'center'
      }
    }, "まとめて"), React.createElement("button", {
      type: "button",
      className: "chip msx-ptact",
      onClick: () => preset('top')
    }, "全部 ", MSX_STAT_NAME[(ev0.top || [])[0]] || 'ちから'), React.createElement("button", {
      type: "button",
      className: "chip msx-ptact",
      onClick: () => preset('low')
    }, "おまかせで振る"), React.createElement("button", {
      type: "button",
      className: "chip msx-ptact",
      onClick: () => preset('bal'),
      "data-msx-r3-bal": true
    }, "バランス")), React.createElement("div", {
      className: "v-pa"
    }, MSX_STATS.map(k => {
      const add = ws.stats[k] - s.stats[k];
      return React.createElement("div", {
        key: k
      }, React.createElement("span", {
        className: "nm"
      }, MSX_STAT_ICON[k], " ", MSX_STAT_NAME[k]), React.createElement("span", {
        className: "v0"
      }, s.stats[k]), React.createElement("span", {
        className: "ad"
      }, add ? `+${add}` : ''), React.createElement("span", {
        className: "st"
      }, React.createElement(MsxPtBtn, {
        className: "chip sym minus pt44",
        "aria-label": `${MSX_STAT_NAME[k]}を戻す`,
        disabled: !add,
        onPress: () => undoK(k),
        "data-msx-r3-ptminus": k
      }), React.createElement("b", {
        "aria-hidden": "true"
      }), React.createElement(MsxPtBtn, {
        disabled: ws.pts < SUC.ptsCost(ws, k) || ws.stats[k] >= capOf(ws, k),
        onPress: () => spend(k),
        "data-msx-r3-plus": k,
        className: "chip on sym plus pt44",
        "aria-label": `${MSX_STAT_NAME[k]}を上げる`
      })));
    }))), React.createElement("div", {
      "aria-hidden": "true",
      style: {
        height: 56,
        flex: 'none'
      }
    }), React.createElement(MsxSay, {
      aid: s.aid,
      ex: "excited",
      text: ws.pts > 0 ? '「能力ポイントが残ってるよ! 使い切ってから、最後の評価を見よう!」' : '「使い切ったね! それじゃあ、最後の評価を見よう!」'
    }));
    const foot = React.createElement("div", {
      className: "v-ft"
    }, React.createElement("button", {
      type: "button",
      onClick: () => setPtListNow([])
    }, "振り直す"), React.createElement("button", {
      type: "button",
      className: "go",
      onClick: () => {
        setRun({
          ...run,
          s: ws
        });
        setPtListNow([]);
        setStep('e0');
      },
      "data-msx-r3-e3": true
    }, "決定 ▶"));
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "モンサクルームへ",
      onBack: onPause,
      right: right,
      body: body,
      foot: foot
    });
  }
  const mem = typeof SUC.memberOf === 'function' ? SUC.memberOf({
    kind: 'raised',
    species: ws.species,
    stats: ws.stats,
    loy: ev.loyal,
    pop: ws.pop,
    lv: ws.lv,
    masteries: (ws.techs || []).map(t => ws.mastery && ws.mastery[t] || 0),
    techs: ws.techs,
    aptUp: ws.aptUp,
    aptBase: ws.aptBase,
    aptAwake: ws.aptAwake
  }) : null;
  if (step === 'e1') {
    const cupWins = ws.log && ws.log.wins || 0;
    const cupLoss = ws.log && ws.log.losses || 0;
    const body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-h"
    }, "🎓 引退 ── ", run.nick || msxMonName(ws.species), "の育成が終わった", React.createElement("small", null, msxAidName(ws.aid), "編・", ws.over === 'lost' ? 'ヒーローズファイナルで負けた' : '最後まで走り切った')), React.createElement("div", {
      className: "v-scene r3-mscene",
      style: {
        flex: '1 1 0'
      }
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg(Math.min(s.turn, msxSuc.core.TOTAL_TURNS)).bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "gr",
      style: {
        left: '32%',
        bottom: 'calc(6% - 5px)',
        width: '40%'
      }
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon",
      style: {
        left: '32%',
        bottom: '6%',
        height: '88%'
      },
      live: true
    }), React.createElement("div", {
      className: "r3-msum"
    }, React.createElement("span", {
      className: "gd"
    }, grade.label), React.createElement("div", {
      className: "v-num"
    }, React.createElement("small", null, "総合力"), React.createElement("b", null, msxFmt(ev.power))))), React.createElement(MsxStRow, {
      who: ws,
      stats: ws.stats
    }), React.createElement("div", {
      className: "v-rec"
    }, React.createElement("div", null, React.createElement("small", null, "🏆 大会"), cupWins + cupLoss, "戦 ", cupWins, "勝", ws.crowns || 0 ? `・👑 ${ws.crowns}回` : ''), React.createElement("div", null, React.createElement("small", null, "🤝 忠誠 / ⭐ 人気"), ev.loyal, " / ", ws.pop), React.createElement("div", null, React.createElement("small", null, "📯 集まりやすいトレーニング(上位3つ)"), (ev.top || []).map(k => `${MSX_STAT_ICON[k]}${MSX_STAT_NAME[k]}`).join('・')), mem ? React.createElement("div", null, React.createElement("small", null, "💥 編成での補正"), (mem.top || []).map((k, i) => React.createElement(React.Fragment, {
      key: k
    }, i ? '・' : '', React.createElement("span", {
      className: "nw"
    }, `${MSX_STAT_NAME[k]} ${Math.round(mem.bonus[k] || 0)}%`)))) : null, mem ? React.createElement("div", null, React.createElement("small", null, "🧩 アシストの基本値"), React.createElement("span", {
      className: "nw"
    }, "親密度 ", mem.bond0), "・", React.createElement("span", {
      className: "nw"
    }, "タッグ +", mem.tag, "%"), "・", React.createElement("span", {
      className: "nw"
    }, "得意率 +", Math.round((mem.fav || 0) * 100), "%")) : null, mem && mem.startAdd ? React.createElement("div", null, React.createElement("small", null, "📈 初めの能力"), MSX_STAT_NAME[mem.startAdd.stat], " +", mem.startAdd.v) : null), (() => {
      const band = msxR3Band(grade.rank);
      const l = msxR3Line(`turn.retire.r${band}`, run, {}, `「${run.nick || 'このモンスター'}、まぢでがんばったね! 次の育成の編成に入ったら、${MSX_STAT_NAME[(ev.top || [])[0]] || 'ちから'}のトレーニングがすっごい伸びるよ!」`);
      return React.createElement(MsxSay, {
        aid: ws.aid,
        ex: l.e || 'excited',
        text: l.t
      });
    })(), React.createElement("div", {
      className: "v-card"
    }, React.createElement("div", {
      className: "sub",
      style: {
        color: '#f9a8d4',
        fontWeight: 900
      }
    }, "🏅 この育成で手に入れたもの"), React.createElement("div", {
      className: "v-kv"
    }, React.createElement("b", null, "賞金"), React.createElement("span", null, "合計 ", msxFmt(ws.fameTotal || 0), "G")), React.createElement("div", {
      className: "v-kv"
    }, React.createElement("b", null, "称号"), React.createElement("span", null, (ws.titles || []).length ? ws.titles.slice(0, 6).map(t => `「${msxR3TitleName(t)}」`).join('') : 'なし')), React.createElement("div", {
      className: "v-kv"
    }, React.createElement("b", {
      style: {
        width: 'auto',
        whiteSpace: 'nowrap'
      }
    }, "マスモンボックス"), React.createElement("span", null, box ? `${box.mons.length + 1} / ${box.cap}体 に入る。次の育成の編成・対戦・合体に使える` : '…'))));
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "戻る",
      onBack: () => setStep('e0'),
      right: right,
      body: body,
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => setStep('e2'),
        "data-msx-r3-e1": true
      }, "✨ アシスト効果を取る(", msxR3T().assist ? msxR3T().assist.pointsOf(ev.power) : ev.points, "ポイント) ▶"))
    });
  }
  const AT = msxR3T().assist;
  const A = {};
  const LVN = AT && AT.LV_MAX ? AT.LV_MAX : 3;
  const V3 = !!(AT && AT.VERSION === 3);
  if (V3) AT.candidates(ws.hints).forEach(a => {
    A[a.id] = {
      name: a.name,
      icon: a.icon,
      cost: a.cost.slice(),
      scene: a.scene || null,
      type: a.type,
      ref: a.ref,
      max: a.max,
      pt: a.pt,
      ex: Array.from({
        length: a.max
      }, (_, i) => AT.describe(a.id, i + 1))
    };
  });else if (AT) AT.candidates(ws.hints).forEach(a => {
    A[a.id] = {
      name: a.name,
      icon: a.icon,
      cost: a.cost.slice(0, LVN),
      scene: a.scene || null,
      type: a.type,
      ex: Array.from({
        length: LVN
      }, (_, i) => AT.describe(a.id, i + 1))
    };
  });else Object.entries(SUC.ASSISTS || {}).forEach(([id, a]) => {
    A[id] = {
      name: a.name,
      icon: MSX_R3_ASSIST_ICON[id] || '✨',
      cost: a.cost,
      ex: [(MSX_R3_ASSIST_TEXT[id] || (() => ''))(a.v)]
    };
  });
  const maxKinds = AT ? AT.MAX_KINDS : 4;
  const points = AT ? AT.pointsOf(ev.power) : ev.points;
  const cost = Object.entries(pick).reduce((a, [id, lv]) => a + (A[id] && A[id].cost[lv - 1] || 0), 0);
  const left = points - cost;
  const kinds = Object.keys(pick).length;
  const tap = (id, lv) => {
    const now = {
      ...pick
    };
    if (V3) {
      if (lv <= 0) delete now[id];else {
        if (!now[id] && kinds >= maxKinds) return;
        now[id] = Math.min(A[id].max, lv);
      }
    } else if (now[id] === lv) delete now[id];else {
      if (!now[id] && kinds >= maxKinds) return;
      now[id] = lv;
    }
    const c = Object.entries(now).reduce((a, [k, l]) => a + A[k].cost[l - 1], 0);
    if (c > points) return;
    setPick(now);
    setSure(false);
  };
  const auto = () => {
    if (AT) {
      const r = AT.autoPick(points, ws.hints);
      const now = {};
      r.picks.forEach(x => {
        now[x.id] = V3 ? x.n : x.lv;
      });
      setPick(now);
      setSure(false);
      return;
    }
    const now = {};
    let rest = points;
    for (const id of MSX_R3_AUTO_ORDER) {
      if (!A[id] || Object.keys(now).length >= maxKinds) continue;
      if (A[id].cost[0] <= rest) {
        now[id] = 1;
        rest -= A[id].cost[0];
      }
    }
    let up = true;
    while (up) {
      up = false;
      for (const id of Object.keys(now)) {
        const lv = now[id];
        if (lv < 3) {
          const add = A[id].cost[lv] - A[id].cost[lv - 1];
          if (add <= rest) {
            now[id] = lv + 1;
            rest -= add;
            up = true;
          }
        }
      }
    }
    setPick(now);
    setSure(false);
  };
  const decide = async () => {
    if (!sure) {
      setSure(true);
      return;
    }
    if (busy) return;
    setBusy(true);
    let assists = Object.entries(pick).map(([id, lv]) => V3 ? {
      id,
      n: lv
    } : {
      id,
      lv
    });
    if (AT) assists = AT.normPicks(assists, points).picks;
    let r = null;
    try {
      r = await msxR3Retire({
        ...run,
        s: ws
      }, ws, ev, assists, debug);
    } catch (e) {
      r = {
        ok: false
      };
    }
    if (!r || !r.ok) {
      setRes(r || {
        ok: false
      });
      setBusy(false);
      setSure(false);
      return;
    }
    const end = !run.beatEnd && SUC && typeof SUC.beatOfEnd === 'function' ? {
      ...run,
      s: {
        ...run.s,
        beatEarned: (Number(run.s.beatEarned) || 0) + SUC.beatOfEnd((SUC.evaluate(ws) || {}).rank)
      },
      beatEnd: true
    } : run;
    let paid = false;
    try {
      paid = await setRun(end);
    } catch (e) {
      paid = false;
    }
    if (paid === 'stale') {
      setBusy(false);
      setSure(false);
      return;
    }
    if (paid !== true) {
      setRes({
        ok: false,
        why: 'beat'
      });
      setBusy(false);
      setSure(false);
      return;
    }
    let cl = false;
    try {
      cl = await msxR3ClearRun(run.id);
    } catch (e) {
      cl = false;
    }
    if (cl === false) {
      setRes({
        ok: false,
        why: 'clear'
      });
      setBusy(false);
      setSure(false);
      return;
    }
    setRes({
      ok: true,
      mon: r.mon,
      best3: r.best3 || null,
      rank: r.rank || null
    });
    setStep(r.best3 && typeof MsxBest3 === 'function' ? 'best3' : 'done');
    setBusy(false);
    setSure(false);
  };
  if (step === 'best3' && res && res.best3 && typeof MsxBest3 === 'function') {
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "",
      onBack: () => setStep('done'),
      right: right,
      body: React.createElement(MsxBest3, {
        b: res.best3,
        run: run
      }),
      foot: React.createElement("div", {
        className: "v-ft"
      }, React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => setStep('done'),
        "data-msx-best3-next": true
      }, "次へ ▶"))
    });
  }
  if (step === 'done') {
    const rankRes = typeof window !== 'undefined' && window.__MSX_SHOT_RANK || rankFix || res && res.rank || null;
    const nm = run.nick || msxMonName(ws.species);
    const sp = msxMonName(ws.species);
    const plain = grade.label === `${grade.rank}${grade.step}`;
    const rk = rankRes && rankRes.ok ? {
      v: rankRes.placeAll ? `${msxFmt(rankRes.placeAll)}位` : '登録済み',
      s: rankRes.placeAll ? '全体' : ''
    } : rankRes && rankRes.pending ? {
      v: '登録待ち',
      s: 'つながったら送る',
      w: true
    } : rankRes && !['off', 'skip'].includes(rankRes.reason) ? {
      v: '載せられず',
      s: '',
      w: true
    } : null;
    const body = React.createElement(React.Fragment, null, React.createElement("div", {
      className: "v-scene r3-done-scn",
      style: {
        flex: '1 1 0',
        minHeight: 200
      }
    }, React.createElement("img", {
      className: "bg",
      src: msxSceneBg().bg,
      alt: ""
    }), React.createElement("div", {
      className: "sh"
    }), React.createElement("div", {
      className: "v-burst"
    }), React.createElement("div", {
      className: "gr"
    }), React.createElement(MsxMonArt, {
      run: run,
      className: "mon"
    }), React.createElement("div", {
      className: "r3-done-band msx-pop",
      "data-msx-r3-done-band": true
    }, React.createElement("b", null, "育成完了!"))), !fxDone && typeof MsxFxMoment === 'function' ? React.createElement(MsxFxMoment, {
      kind: "retire",
      title: "育成完了!",
      sub: `${nm}・評価 ${grade.label}`,
      species: ws.species,
      colors: run.colors,
      onDone: () => setFxDone(true)
    }) : null, React.createElement("div", {
      className: "v-card r3-done",
      "data-msx-r3-done": true
    }, React.createElement("div", {
      className: "nm"
    }, React.createElement("b", null, nm), sp ? React.createElement("small", null, sp) : null), React.createElement("div", {
      className: `r3-done-t${rk ? '' : ' two'}`
    }, React.createElement("div", {
      className: "t gd"
    }, React.createElement("small", null, "評価"), React.createElement("b", null, plain ? grade.rank : grade.label, plain ? React.createElement("span", {
      className: "st"
    }, grade.step) : null)), React.createElement("div", {
      className: "t v-num"
    }, React.createElement("small", null, "総合力"), React.createElement("b", null, msxFmt(ev.power))), rk ? React.createElement("div", {
      className: `t rk${rk.w ? ' w' : ''}`,
      "data-msx-r3-done-rank": true
    }, React.createElement("small", null, "🏆 ランキング"), React.createElement("b", null, rk.v), rk.s ? React.createElement("i", null, rk.s) : null) : null), React.createElement("div", {
      className: "bx"
    }, "🐾 マスモンボックス ", React.createElement("b", null, box ? box.mons.length : '…'), " / ", box ? box.cap : '…', "体")), React.createElement(MsxSay, {
      aid: ws.aid,
      ex: "happy",
      text: "「おつかれさま! 次の育成で、編成に入れてあげてね」"
    }));
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "",
      onBack: () => {
        setRun(null);
        onPause();
      },
      right: right,
      body: body,
      foot: React.createElement("div", {
        className: "v-ft r3-done-ft"
      }, React.createElement("button", {
        type: "button",
        onClick: () => setShowBox(true),
        "data-msx-r3-done-box": true
      }, "マスモンボックス"), React.createElement("button", {
        type: "button",
        className: "go",
        onClick: () => {
          setRun(null);
          onPause();
        },
        "data-msx-r3-home": true
      }, "モンサクルームへ ▶"))
    });
  }
  if (V3) {
    const G = MSX_R3_AP_GROUPS;
    const gOf = a => G.find(g => g.scenes.includes(a && a.scene)) || G[0];
    const scIdx = k => {
      const i = (AT.SCENES || []).findIndex(sc => sc.key === k);
      return i < 0 ? 99 : i;
    };
    const scName = k => ((AT.SCENES || []).find(sc => sc.key === k) || {}).name || '';
    const ids = Object.keys(A);
    const groups = G.filter(g => ids.some(id => gOf(A[id]).key === g.key));
    const gk = groups.some(g => g.key === atab) ? atab : groups[0] ? groups[0].key : G[0].key;
    const gIds = ids.filter(id => gOf(A[id]).key === gk).map((id, i) => [id, i]).sort((x, y) => scIdx(A[x[0]].scene) - scIdx(A[y[0]].scene) || x[1] - y[1]).map(x => x[0]);
    const gScenes = new Set(gIds.map(id => A[id].scene)).size;
    const selId = asel && A[asel] ? asel : gIds.find(id => pick[id]) || gIds[0];
    const sa = selId ? A[selId] : null;
    const sg = sa ? gOf(sa) : G[0];
    const sn = sa ? pick[selId] || 0 : 0;
    const sdim = !!sa && !sn && kinds >= maxKinds;
    const canUp = !!sa && sn < sa.max && left >= sa.pt && !sdim;
    const picked = Object.entries(pick).filter(([id]) => A[id]);
    const gStyle = g => ({
      '--c': g.c,
      '--cd': g.cd
    });
    const apBody = React.createElement("div", {
      className: "ap",
      "data-msx-r3-ap": true
    }, React.createElement("div", {
      className: "ap-l"
    }, React.createElement("div", {
      className: "ap-pt"
    }, React.createElement("div", {
      className: "row"
    }, React.createElement("span", {
      className: "lb"
    }, "アシストポイント"), React.createElement("b", {
      className: "n"
    }, left, React.createElement("small", null, " / ", points)), React.createElement("span", {
      className: "r"
    }, "総合力 ", msxFmt(ev.power), " から", React.createElement("br", null), "あまりは なくなる")), React.createElement("div", {
      className: "stack"
    }, picked.map(([id, n]) => React.createElement("i", {
      key: id,
      style: {
        width: `${Math.min(100, (A[id].cost[n - 1] || 0) / Math.max(1, points) * 100)}%`,
        background: gOf(A[id]).c
      }
    }))), React.createElement("div", {
      className: "slots",
      "data-msx-r3-slots": true
    }, Array.from({
      length: maxKinds
    }, (_, i) => {
      const e = picked[i];
      if (!e) return React.createElement("span", {
        key: i,
        className: "slot"
      });
      return React.createElement("span", {
        key: i,
        className: `slot on${e[0] === selId ? ' sel' : ''}`,
        style: gStyle(gOf(A[e[0]])),
        title: A[e[0]].name
      }, cardIconNode(A[e[0]].icon, 18), React.createElement("i", null, e[1]));
    }))), sa ? React.createElement("div", {
      className: `ap-big${sn ? ' got' : ''}${sdim ? ' dim' : ''}`,
      style: gStyle(sg),
      "data-msx-r3-big": selId
    }, React.createElement("span", {
      className: "ic"
    }, cardIconNode(sa.icon, 28)), React.createElement("div", {
      className: "hd"
    }, React.createElement("b", {
      className: "nm"
    }, sa.name), React.createElement("small", null, scName(sa.scene))), React.createElement("div", {
      className: "ex"
    }, sa.ex[Math.max(0, (sn || 1) - 1)]), React.createElement("div", {
      className: "ctl"
    }, React.createElement(PlateButton, {
      thin: true,
      className: "ap-pm",
      disabled: !sn,
      onClick: () => tap(selId, sn - 1),
      "data-msx-r3-minus": selId,
      "aria-label": "へらす"
    }, "−"), React.createElement("div", {
      className: "now"
    }, React.createElement("small", null, "いま"), React.createElement("b", null, sn ? AT.valueText(selId, sn) : '—')), React.createElement("div", {
      className: "gauge",
      onClick: ev2 => {
        const r = ev2.currentTarget.getBoundingClientRect();
        const n = Math.max(1, Math.round((ev2.clientX - r.left) / Math.max(1, r.width) * sa.max));
        tap(selId, n);
      }
    }, React.createElement("i", {
      style: {
        width: `${sn / sa.max * 100}%`
      }
    }), sa.max <= 25 ? Array.from({
      length: sa.max - 1
    }, (_, j) => React.createElement("s", {
      key: j,
      style: {
        left: `${(j + 1) / sa.max * 100}%`
      }
    })) : null), React.createElement(PlateButton, {
      tone: "orange",
      className: "ap-pm",
      disabled: !canUp,
      onClick: () => tap(selId, sn + 1),
      "data-msx-r3-plus": selId,
      "aria-label": "ふやす"
    }, "＋")), React.createElement("div", {
      className: "cost"
    }, React.createElement("span", null, "1目盛り ", React.createElement("b", null, sa.pt, "pt"), sa.max > 1 ? `・最大 ${AT.valueText(selId, sa.max)}` : ''), React.createElement("span", null, sdim ? `${maxKinds}種類まで` : React.createElement(React.Fragment, null, "使った ", React.createElement("b", null, sn ? sa.cost[sn - 1] : 0, "pt"))))) : null, res && res.full ? React.createElement("div", {
      className: "v-card",
      style: {
        borderColor: '#f87171'
      }
    }, React.createElement("div", {
      className: "sub"
    }, React.createElement("b", {
      style: {
        color: '#fca5a5'
      }
    }, "マスモンボックスがいっぱい"), "(", res.box ? `${res.box.mons.length} / ${res.box.cap}体` : '', ")。お別れで1体あけてから、もう1度「これで決める」を押してください。育成はこのまま残しておきます"), React.createElement("button", {
      type: "button",
      className: "msx-btn sub",
      onClick: () => setShowBox(true)
    }, "マスモンボックスを見る")) : null, res && !res.ok && !res.full ? React.createElement("div", {
      className: "msx-note"
    }, "保存できませんでした。もう1度押してください", res.why === 'beat' || res.why === 'clear' ? '(マスモンボックスへの保存は済んでいます。二重には入りません)' : '') : null, sure ? React.createElement("div", {
      className: "msx-note ap-sure",
      "data-msx-r3-sure": true
    }, "決めたあとは変えられない。もう1度押すと決まる") : null), React.createElement("div", {
      className: "ap-r"
    }, React.createElement("div", {
      className: "ap-tabs",
      "data-msx-r3-scenes": true
    }, groups.map(g => {
      const n = ids.filter(id => gOf(A[id]).key === g.key).length;
      const k = picked.filter(([id]) => gOf(A[id]).key === g.key).length;
      return React.createElement("button", {
        type: "button",
        key: g.key,
        className: `ap-tab${g.key === gk ? ' on' : ''}`,
        style: gStyle(g),
        onClick: () => {
          setAtab(g.key);
          setAsel(null);
        },
        "data-msx-r3-scene": g.key
      }, React.createElement("b", null, g.name), React.createElement("small", null, k ? `取った ${k}` : `${n}こ`));
    })), React.createElement("div", {
      className: "ap-tiles",
      style: gStyle(G.find(g => g.key === gk) || G[0]),
      "data-msx-r3-tiles": true
    }, gIds.map((id, i) => {
      const a = A[id];
      const n = pick[id] || 0;
      const head = gScenes > 1 && (i === 0 || A[gIds[i - 1]].scene !== a.scene);
      return React.createElement(React.Fragment, {
        key: id
      }, head ? React.createElement("div", {
        className: "ap-sc"
      }, scName(a.scene)) : null, React.createElement("button", {
        type: "button",
        className: `ap-tile${id === selId ? ' on' : ''}${n ? ' got' : ''}${!n && kinds >= maxKinds ? ' dim' : ''}`,
        onClick: () => setAsel(id),
        "data-msx-r3-assist": id
      }, React.createElement("span", {
        className: "ic"
      }, cardIconNode(a.icon, 22)), React.createElement("span", {
        className: "nm"
      }, msxR3ApName(a.name)), React.createElement("span", {
        className: "p"
      }, n ? AT.valueText(id, n) : `${a.pt}pt`), n ? React.createElement("i", {
        className: "pip"
      }, n) : null));
    }), React.createElement("div", {
      className: "ap-when",
      "data-msx-r3-assist-when": true
    }, "取ったアシストは、このモンスターを", React.createElement("b", null, "編成に入れた育成のあいだずっと"), "効く"))));
    const apFoot = React.createElement("div", {
      className: "v-ft ap-ft"
    }, React.createElement(PlateButton, {
      thin: true,
      onClick: auto,
      "data-msx-r3-auto": true
    }, "おまかせ"), React.createElement(PlateButton, {
      thin: true,
      onClick: () => {
        setPick({});
        setSure(false);
      }
    }, "やり直す"), React.createElement(PlateButton, {
      tone: "orange",
      disabled: busy,
      onClick: decide,
      "data-msx-r3-decide": true
    }, sure ? '本当に決める ▶' : 'これで決める ▶'));
    return React.createElement(MsxR3Frame, {
      run: run,
      back: "戻る",
      onBack: () => setStep('e1'),
      right: "",
      body: apBody,
      foot: apFoot
    });
  }
  const body = React.createElement(React.Fragment, null, React.createElement("div", {
    className: "v-pt"
  }, React.createElement("div", {
    className: "n"
  }, "アシストポイント", React.createElement("b", null, left, React.createElement("small", {
    style: {
      fontSize: 11,
      color: '#cbd5e1'
    }
  }, " / ", points))), React.createElement("div", {
    className: "r"
  }, "総合力 ", msxFmt(ev.power), " から ", points, "ポイント", React.createElement("br", null), "あまりは なくなる", React.createElement("div", {
    className: "bar p"
  }, React.createElement("i", {
    style: {
      width: `${Math.min(100, cost / Math.max(1, points) * 100)}%`
    }
  })))), AT && Array.isArray(AT.SCENES) ? React.createElement("div", {
    className: `r3-bar${V3 ? ' sc' : ''}`,
    "data-msx-r3-scenes": true
  }, AT.SCENES.filter(sc => Object.values(A).some(a => a.scene === sc.key)).map(sc => {
    const n = Object.keys(pick).filter(id => A[id] && A[id].scene === sc.key).length;
    return React.createElement("button", {
      type: "button",
      key: sc.key,
      "data-msx-r3-scene": sc.key,
      ref: el => {
        const bar = el && el.parentElement;
        if (bar && V3 && atab === sc.key && bar.getAttribute('data-msx-r3-centered') !== sc.key && typeof centerCarouselChild === 'function') {
          bar.setAttribute('data-msx-r3-centered', sc.key);
          try {
            centerCarouselChild(bar, [...bar.children].indexOf(el));
          } catch (e) {}
        }
      },
      className: `r3-chip ${(atab || AT.SCENES[0].key) === sc.key ? 'on' : ''}`,
      onClick: () => setAtab(sc.key),
      "data-msx-r3-scene": sc.key
    }, sc.name, n ? ` ✓${n}つ` : '');
  })) : null, React.createElement("div", {
    className: "msx-note",
    "data-msx-r3-assist-when": true
  }, "取ったアシストは、このモンスターを", React.createElement("b", null, "編成に入れた育成のあいだずっと"), "効く"), React.createElement("div", {
    className: V3 ? 'v-as3' : 'v-as'
  }, Object.keys(A).filter(id => !AT || !A[id].scene || A[id].scene === (atab || (AT.SCENES && AT.SCENES[0] ? AT.SCENES[0].key : A[id].scene))).map((id, i, arr) => {
    const a = A[id];
    const got = pick[id] || 0;
    const dim = !got && kinds >= maxKinds;
    if (V3) {
      const nextCost = got < a.max ? a.pt : 0;
      const canUp = got < a.max && left >= nextCost && !dim;
      return React.createElement("div", {
        key: id,
        className: `v-a3${got ? ' got' : ''}${dim ? ' dim' : ''}`,
        "data-msx-r3-assist": id
      }, React.createElement("div", {
        className: "h"
      }, cardIconNode(a.icon, 16), React.createElement("span", {
        className: "nm"
      }, a.name)), React.createElement("div", {
        className: "ex"
      }, React.createElement("b", null, a.ex[Math.max(0, (got || 1) - 1)]), React.createElement("span", {
        className: "exd"
      }, a.max > 1 ? `1目盛り ${AT.valueText(id, 1)}・最大 ${AT.valueText(id, a.max)}` : '')), React.createElement("div", {
        className: "ctl"
      }, React.createElement("button", {
        type: "button",
        disabled: !got,
        onClick: () => tap(id, got - 1),
        "data-msx-r3-minus": id,
        className: "chip sym minus",
        "aria-label": "へらす"
      }), React.createElement("div", {
        className: "gauge",
        onClick: e => {
          const r = e.currentTarget.getBoundingClientRect();
          const n = Math.max(1, Math.round((e.clientX - r.left) / Math.max(1, r.width) * a.max));
          tap(id, n);
        }
      }, React.createElement("i", {
        style: {
          width: `${got / a.max * 100}%`
        }
      }), a.max <= 25 ? Array.from({
        length: a.max - 1
      }, (_, j) => React.createElement("s", {
        key: j,
        style: {
          left: `${(j + 1) / a.max * 100}%`
        }
      })) : null), React.createElement("button", {
        type: "button",
        disabled: !canUp,
        onClick: () => tap(id, got + 1),
        "data-msx-r3-plus": id,
        className: "chip on sym plus",
        "aria-label": "ふやす"
      }), React.createElement("span", {
        className: "c"
      }, got ? `使った ${a.cost[got - 1]}pt` : `1目盛り ${a.pt}pt`)));
    }
    return React.createElement("div", {
      key: id,
      className: `v-a${got ? ' got' : ''}${dim ? ' dim' : ''}${i === arr.length - 1 && arr.length % 2 ? ' wide' : ''}`,
      "data-msx-r3-assist": id
    }, React.createElement("div", {
      className: "nm"
    }, cardIconNode(a.icon, 16), " ", a.name, AT && AT.TYPE_NAME && AT.TYPE_NAME[a.type] ? React.createElement("small", {
      style: {
        fontSize: 9,
        color: '#94a3b8',
        marginLeft: 4
      }
    }, AT.TYPE_NAME[a.type]) : null), React.createElement("div", {
      className: "ex"
    }, a.ex[Math.max(0, Math.min(a.ex.length - 1, (got || 1) - 1))]), React.createElement("div", {
      className: "lv",
      style: {
        display: 'grid',
        gridTemplateColumns: `repeat(${a.cost.length},1fr)`,
        gap: 3
      }
    }, a.cost.map((p, j) => React.createElement("span", {
      key: j,
      className: got === j + 1 ? 'on' : '',
      onClick: () => tap(id, j + 1)
    }, "段", j + 1, React.createElement("b", null, p)))));
  })), React.createElement("div", {
    className: "v-pick"
  }, "取るもの(", kinds, " / ", maxKinds, "種類): ", kinds ? Object.entries(pick).map(([id, lv], i) => React.createElement(React.Fragment, {
    key: id
  }, i ? '・' : '', React.createElement("b", null, A[id] ? `${A[id].icon} ${A[id].name}` : id, V3 ? '' : ` 段${lv}`))) : 'まだ選んでいない', React.createElement("br", null), "⚠ 決めたあとは変えられない"), res && res.full ? React.createElement("div", {
    className: "v-card",
    style: {
      borderColor: '#f87171'
    }
  }, React.createElement("div", {
    className: "sub"
  }, React.createElement("b", {
    style: {
      color: '#fca5a5'
    }
  }, "マスモンボックスがいっぱい"), "(", res.box ? `${res.box.mons.length} / ${res.box.cap}体` : '', ")。お別れで1体あけてから、もう1度「これで決める」を押してください。育成はこのまま残しておきます"), React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => setShowBox(true)
  }, "🐾 マスモンボックスを見る")) : null, res && !res.ok && !res.full ? React.createElement("div", {
    className: "msx-note"
  }, "保存できませんでした。もう1度押してください", res.why === 'beat' || res.why === 'clear' ? '(マスモンボックスへの保存は済んでいます。二重には入りません)' : '') : null);
  const foot = React.createElement("div", {
    className: "v-ft"
  }, React.createElement("button", {
    type: "button",
    onClick: auto,
    "data-msx-r3-auto": true
  }, "🎲 おまかせ"), React.createElement("button", {
    type: "button",
    onClick: () => {
      setPick({});
      setSure(false);
    }
  }, "やり直す"), React.createElement("button", {
    type: "button",
    className: "go",
    disabled: busy,
    onClick: decide,
    "data-msx-r3-decide": true
  }, sure ? '本当に決める(変えられない)▶' : 'これで決める ▶'));
  return React.createElement(MsxR3Frame, {
    run: run,
    back: "戻る",
    onBack: () => setStep('e1'),
    right: "",
    body: body,
    foot: foot
  });
}
function MsxR3({
  kind,
  run,
  setRun,
  v,
  ev,
  ctx,
  bondLv,
  debug,
  onBack,
  onPause,
  onActed
}) {
  if (!msxSuc || !run || !run.s) return null;
  if (kind === 'battle') return React.createElement(MsxR3Battle, {
    run: run,
    setRun: setRun,
    v: v,
    ev: ev,
    ctx: ctx,
    bondLv: bondLv,
    onPause: onPause,
    debug: debug
  });
  if (kind === 'over') return React.createElement(MsxR3Over, {
    run: run,
    setRun: setRun,
    ctx: ctx,
    bondLv: bondLv,
    onPause: onPause,
    debug: debug
  });
  if (kind === 'cup') return React.createElement(MsxR3Cup, {
    run: run,
    setRun: setRun,
    v: v,
    ev: ev,
    onBack: onBack,
    onActed: onActed
  });
  if (kind === 'shugyo') return React.createElement(MsxR3Shugyo, {
    run: run,
    setRun: setRun,
    v: v,
    ev: ev,
    onBack: onBack,
    onPause: onPause
  });
  return null;
}
const MSX_R3_AP_GROUPS = Object.freeze([{
  key: 'train',
  name: 'トレーニング',
  scenes: ['train', 'stat', 'aid'],
  c: '#fb923c',
  cd: '#3d2410'
}, {
  key: 'team',
  name: '編成',
  scenes: ['team', 'start'],
  c: '#f472b6',
  cd: '#3d1530'
}, {
  key: 'care',
  name: '体調・修行',
  scenes: ['care', 'shugyo', 'event'],
  c: '#34d399',
  cd: '#0d3326'
}, {
  key: 'cup',
  name: '大会',
  scenes: ['cup', 'battle'],
  c: '#60a5fa',
  cd: '#122a4d'
}]);
const msxR3ApName = name => String(name || '').replace(/(アップ|ダウン|ボーナス)/g, '\u0001$1').replace(/(トレーニング)(?=.)/g, '$1\u0001').split('\u0001').filter(Boolean).reduce((acc, part, i) => i ? [...acc, React.createElement("wbr", {
  key: i
}), part] : [part], []);
const MSX_OMA_KEYS6 = Object.freeze(['life', 'pow', 'wise', 'hit', 'eva', 'tough']);
const MSX_OMA_CUP_KINDS = Object.freeze([Object.freeze({
  id: 'big',
  name: '特別な大会',
  desc: '四大大会・記念の大会など'
}), Object.freeze({
  id: 'normal',
  name: 'ふだんの大会',
  desc: '毎月の1つ目の大会'
}), Object.freeze({
  id: 'small',
  name: '小さな大会',
  desc: '毎月の2つ目からの大会'
}), Object.freeze({
  id: 'story',
  name: 'お話の大会',
  desc: '助手のストーリーの大会'
})]);
const MSX_OMA_RESTS = Object.freeze([30, 40, 50, 70]);
const MSX_OMA_TECH_MAX = 3;
const MSX_OMA_POLICIES = Object.freeze([Object.freeze({
  id: 'atk',
  name: '攻め',
  icon: '⚔️',
  desc: 'ちから・かしこさ・命中を先に伸ばし、休みは少なめです',
  plan: Object.freeze({
    order: ['pow', 'wise', 'hit', 'life', 'eva', 'tough'],
    even: false,
    cups: {
      big: true,
      normal: true,
      small: true,
      story: true
    },
    rest: 30,
    techs: []
  })
}), Object.freeze({
  id: 'def',
  name: '守り',
  icon: '🛡️',
  desc: 'ライフ・丈夫さ・回避を先に伸ばし、早めに休みます',
  plan: Object.freeze({
    order: ['life', 'tough', 'eva', 'pow', 'wise', 'hit'],
    even: false,
    cups: {
      big: true,
      normal: true,
      small: false,
      story: true
    },
    rest: 50,
    techs: []
  })
}), Object.freeze({
  id: 'bal',
  name: 'バランス',
  icon: '⚖️',
  desc: '6つの能力をまんべんなく伸ばします',
  plan: Object.freeze({
    order: ['life', 'pow', 'wise', 'hit', 'eva', 'tough'],
    even: true,
    cups: {
      big: true,
      normal: true,
      small: true,
      story: true
    },
    rest: 40,
    techs: []
  })
})]);
const msxOmaPolicy = id => MSX_OMA_POLICIES.find(p => p.id === id) || MSX_OMA_POLICIES[2];
const msxOmaPlanNorm = raw => {
  const d = msxOmaPolicy('bal').plan;
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const ord = Array.isArray(o.order) && o.order.length === 6 && MSX_OMA_KEYS6.every(k => o.order.includes(k)) ? o.order.slice() : d.order.slice();
  const cups = {};
  MSX_OMA_CUP_KINDS.forEach(c => {
    cups[c.id] = o.cups && typeof o.cups === 'object' && typeof o.cups[c.id] === 'boolean' ? o.cups[c.id] : true;
  });
  const rest = MSX_OMA_RESTS.includes(Number(o.rest)) ? Number(o.rest) : d.rest;
  const techs = (Array.isArray(o.techs) ? o.techs : []).filter(x => typeof x === 'string' && x).map(x => x.slice(0, 40)).filter((x, i, a) => a.indexOf(x) === i).slice(0, MSX_OMA_TECH_MAX);
  return {
    order: ord,
    even: o.even === true,
    cups,
    rest,
    techs
  };
};
const msxOmaCupKind = c => c.scenario ? 'story' : c.ex || c.grade === 'gold' || c.sys === 'herosummer' ? 'big' : c.index === 0 ? 'normal' : 'small';
const msxOmaTrW = plan => {
  const w = {};
  const W = [4, 3, 2, 1.5, 1, 0.5];
  plan.order.forEach((k, i) => {
    w[k] = plan.even ? 1 : W[i];
  });
  return w;
};
const MSX_OMA_GAIN = 0.58;
const msxOmaRng = text => {
  let h = 2166136261;
  const t = String(text);
  for (let i = 0; i < t.length; i++) {
    h ^= t.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let a = h >>> 0;
  return () => {
    a = a + 0x6D2B79F5 >>> 0;
    let x = Math.imul(a ^ a >>> 15, 1 | a);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x;
    return ((x ^ x >>> 14) >>> 0) / 4294967296;
  };
};
const msxOmaPick = (rnd, w) => {
  const ks = Object.keys(w).filter(k => w[k] > 0);
  if (!ks.length) return null;
  let t = ks.reduce((a, k) => a + w[k], 0) * rnd();
  for (const k of ks) {
    t -= w[k];
    if (t <= 0) return k;
  }
  return ks[ks.length - 1];
};
const msxOmaPlay = (SUC, s0, o) => {
  const opt = o || {};
  const plan = msxOmaPlanNorm(opt.plan || msxOmaPolicy(opt.policy).plan);
  const trW = msxOmaTrW(plan);
  const ACT = {
    tr: 6,
    rest: 2,
    shu: 2,
    cup: 2.5
  };
  const rnd = msxOmaRng(`oma:${s0.id}:${JSON.stringify(plan)}`);
  const start = JSON.parse(JSON.stringify(s0));
  const scenes = [];
  const techName = typeof opt.techName === 'function' ? opt.techName : id => id;
  const cupName = typeof opt.cupName === 'function' ? opt.cupName : () => '大会';
  const ok = x => !!(x && x.out && x.out.ok !== false && x.state);
  let s = s0;
  const techSeen = new Set(Array.isArray(s0.techs) ? s0.techs : []);
  const noteTechs = () => {
    (Array.isArray(s.techs) ? s.techs : []).forEach(t => {
      if (!techSeen.has(t)) {
        techSeen.add(t);
        scenes.push({
          k: 'tech',
          turn: s.turn,
          id: t,
          name: techName(t)
        });
      }
    });
  };
  const ev = slot => {
    if (!SUC.events || typeof SUC.events.open !== 'function') return;
    const x = SUC.events.open(s, slot, {});
    if (x && x.state) s = x.state;
    const e = x && x.out ? x.out.ev : null;
    if (!e || e.watch || !Array.isArray(e.choices)) return;
    const can = e.choices.filter(c => c.ok);
    if (!can.length) return;
    const c = can[Math.floor(rnd() * can.length)];
    const y = SUC.events.pick(s, c.c);
    if (y && y.out && y.out.ok) s = y.state;
  };
  const awake = when => {
    if (typeof SUC.awakeOpen !== 'function' || s.over) return;
    const a = SUC.awakeOpen(s, when);
    if (a && a.state) s = a.state;
    if (a && a.out && a.out.fire) scenes.push({
      k: 'awake',
      turn: s.turn,
      kind: a.out.fire.kind || 1
    });
  };
  let guard = 0;
  while (!s.over && guard++ < 300) {
    if (s.battle) {
      const b = s.battle;
      const name = cupName(b, s);
      const bt = s.turn;
      let f = null;
      try {
        f = typeof opt.fight === 'function' ? opt.fight(s) : null;
      } catch (e) {
        f = null;
      }
      const won = !!(f && f.won);
      const x = SUC.settle(s, won, f ? f.use : null);
      if (!x || !x.state) break;
      s = x.state;
      scenes.push({
        k: 'cup',
        turn: bt,
        name,
        won,
        kind: b.kind || null,
        round: b.round || 0,
        foe: f && f.opp ? f.opp.name || null : null
      });
      if (s.mealReady && !s.over && typeof SUC.mealOpts === 'function') {
        const m = SUC.mealOpts(s);
        if (m && m[0]) {
          const y = SUC.meal(s, m[0]);
          if (ok(y)) s = y.state;
        }
      }
      continue;
    }
    awake('start');
    if (typeof SUC.storyDue === 'function' && SUC.storyDue(s) !== null) {
      const y = SUC.storyStep(s, 'a');
      if (ok(y)) s = y.state;
    }
    ev('start');
    const v = SUC.peek(s);
    const can = Array.isArray(v.can) ? v.can : [];
    let a = null;
    if (can.includes('cond')) a = {
      kind: 'cond'
    };else if (can.includes('retry')) a = {
      kind: 'retry'
    };else if (can.includes('clinic')) a = {
      kind: 'clinic'
    };else {
      const frac = s.hpMax > 0 ? s.hp / s.hpMax : 1;
      const w = {
        ...ACT
      };
      if (frac < plan.rest / 100) {
        w.rest += 8;
        w.tr = 0;
        w.shu = 0;
      } else if (frac < plan.rest / 100 + 0.15) w.rest += 2;
      if ((Number(s.stress) || 0) > 70) w.play = 5;
      const techs = v.shugyo && Array.isArray(v.shugyo.techs) ? v.shugyo.techs : [];
      if (!can.includes('shugyo') || !techs.length) w.shu = 0;
      const want = techs.filter(x => plan.techs.includes(x.id));
      if (want.length && w.shu > 0) w.shu += 3;
      const cups = Array.isArray(v.cups) ? v.cups.filter(c => c.entry && c.entry.ok && plan.cups[msxOmaCupKind(c)] !== false) : [];
      if (!cups.length) w.cup = 0;
      const k = msxOmaPick(rnd, w);
      if (k === 'tr') a = {
        kind: 'train',
        stat: msxOmaPick(rnd, trW) || 'life'
      };else if (k === 'shu') {
        const pool = want.length ? want : techs;
        const t = pool[Math.floor(rnd() * pool.length)];
        a = {
          kind: 'shugyo',
          course: 'fire',
          techs: [t.id]
        };
      } else if (k === 'cup') a = {
        kind: 'cup',
        id: cups[0].id
      };else a = {
        kind: k === 'play' ? 'play' : 'rest'
      };
    }
    let x = SUC.act(s, a);
    if (!ok(x)) x = SUC.act(s, {
      kind: 'rest'
    });
    if (!ok(x)) break;
    s = x.state;
    if (a.kind === 'train' && x.out && x.out.result === 'great') scenes.push({
      k: 'great',
      turn: s.turn,
      stat: a.stat
    });
    if (a.kind === 'retry') {
      const y = SUC.endTurn(s);
      if (!y || !y.state) break;
      s = y.state;
      continue;
    }
    noteTechs();
    if (s.last && s.last.kind === 'play') ev('after');
    if (s.last && (s.last.kind === 'train' || s.last.kind === 'shugyo')) {
      const need = typeof SUC.reactOf === 'function' ? SUC.reactOf(s) : true;
      const y = SUC.react(s, need ? 'praise' : null);
      if (ok(y)) s = y.state;
      if (s.last.kind === 'train') ev('after');
    }
    if (typeof SUC.issaComes === 'function' && SUC.issaComes(s)) {
      const y = SUC.issa(s, 'none');
      if (ok(y)) s = y.state;
    }
    awake('end');
    const y = SUC.endTurn(s);
    if (!y || !y.state || y.out && y.out.ok === false) break;
    s = y.state;
    noteTechs();
  }
  if (typeof SUC.autoPts === 'function') {
    const y = SUC.autoPts(s);
    if (ok(y)) s = y.state;
  }
  noteTechs();
  const raw = {
    ...s.stats
  };
  const st = {};
  MSX_OMA_KEYS6.forEach(k => {
    const a0 = Number(start.stats && start.stats[k]) || 0;
    const a1 = Number(raw[k]) || 0;
    st[k] = a1 > a0 ? Math.max(1, Math.round(a0 + (a1 - a0) * MSX_OMA_GAIN)) : a1;
  });
  s = {
    ...s,
    stats: st
  };
  return {
    s,
    start,
    scenes,
    raw,
    plan
  };
};
const msxOmaDigest = (scenes, max = 8) => {
  const list = Array.isArray(scenes) ? scenes : [];
  const wins = list.filter(x => x.k === 'cup' && x.won);
  const pri = [...wins.slice(-4), ...list.filter(x => x.k === 'tech').slice(-3), ...list.filter(x => x.k === 'awake').slice(0, 1), ...wins.slice(0, -4).slice(-2), ...list.filter(x => x.k === 'great').slice(0, 1)];
  const keep = new Set(pri.slice(0, max));
  return list.filter(x => keep.has(x));
};
const MSX_OMA_KEY = 'mh_monsuc_omakase_v1';
const MSX_OMA_FREE = 1;
const MSX_OMA_TICKET_MAX = 99;
const MSX_OMA_TICKET_OFFER = Object.freeze({
  id: 'monsuc_omakaseTicket',
  itemId: 'omakaseTicket',
  cost: 5000,
  kind: 'monsuc'
});
const msxOmaToday = () => typeof jstDayKey4 === 'function' ? jstDayKey4() : new Date(Date.now() + 5 * 3600000).toISOString().slice(0, 10);
const msxOmaNorm = raw => {
  const o = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
  const n = v => Number.isFinite(Number(v)) ? Math.max(0, Math.floor(Number(v))) : 0;
  const lp = o.last && typeof o.last === 'object' && !Array.isArray(o.last) ? o.last : null;
  const last = lp && ['atk', 'def', 'bal', 'custom'].includes(lp.policy) ? {
    policy: lp.policy,
    plan: msxOmaPlanNorm(lp.plan)
  } : null;
  const pd = o.pending && typeof o.pending === 'object' && !Array.isArray(o.pending) && ['free', 'ticket'].includes(o.pending.via) && typeof o.pending.runId === 'string' ? {
    via: o.pending.via,
    runId: o.pending.runId.slice(0, 64),
    day: typeof o.pending.day === 'string' ? o.pending.day.slice(0, 12) : '',
    at: n(o.pending.at)
  } : null;
  return {
    ...o,
    v: 1,
    day: typeof o.day === 'string' ? o.day.slice(0, 12) : '',
    used: n(o.used),
    tickets: Math.min(MSX_OMA_TICKET_MAX, n(o.tickets)),
    last,
    pending: pd
  };
};
const msxOmaLeft = o => {
  const x = msxOmaNorm(o);
  const free = x.day === msxOmaToday() ? Math.max(0, MSX_OMA_FREE - x.used) : MSX_OMA_FREE;
  return {
    free,
    tickets: x.tickets,
    total: free + x.tickets
  };
};
const msxOmaRead = async () => {
  try {
    return msxOmaNorm(await storeGet(MSX_OMA_KEY, null));
  } catch (e) {
    return msxOmaNorm(null);
  }
};
const msxOmaRefunded = (o, via, day) => via === 'free' ? {
  ...o,
  used: o.day === day ? Math.max(0, o.used - 1) : o.used
} : {
  ...o,
  tickets: Math.min(MSX_OMA_TICKET_MAX, o.tickets + 1)
};
const msxOmaRunning = new Set();
const msxOmaSettle = async () => {
  const cur = await msxOmaRead();
  const p = cur.pending;
  if (!p) return cur;
  if (msxOmaRunning.has(p.runId)) return cur;
  let done = false;
  try {
    const run = await storeGet(MSX_KEYS.run, null);
    if (run && run.id === p.runId) done = true;
  } catch (e) {
    return cur;
  }
  if (!done) {
    try {
      const g = typeof msxRunGoneList === 'function' ? await msxRunGoneList() : [];
      if (g.includes(p.runId)) done = true;
    } catch (e) {
      return cur;
    }
  }
  const next = done ? {
    ...cur,
    pending: null
  } : {
    ...msxOmaRefunded(cur, p.via, p.day),
    pending: null
  };
  try {
    if ((await storeSet(MSX_OMA_KEY, next)) === false) return cur;
  } catch (e) {
    return cur;
  }
  return msxOmaNorm(next);
};
const msxOmaDone = async runId => {
  msxOmaRunning.delete(runId);
  const cur = await msxOmaRead();
  if (!cur.pending || cur.pending.runId !== runId) return;
  try {
    await storeSet(MSX_OMA_KEY, {
      ...cur,
      pending: null
    });
  } catch (e) {}
};
const msxOmaUse = async (oma, runId) => {
  const before = await msxOmaSettle();
  const left = msxOmaLeft(before);
  const today = msxOmaToday();
  let next = null;
  let via = null;
  if (left.free > 0) {
    via = 'free';
    next = {
      ...before,
      day: today,
      used: (before.day === today ? before.used : 0) + 1
    };
  } else if (left.tickets > 0) {
    via = 'ticket';
    next = {
      ...before,
      tickets: before.tickets - 1
    };
  }
  if (!next) return {
    ok: false,
    reason: 'none'
  };
  next.pending = {
    via,
    runId: String(runId || ''),
    day: today,
    at: Date.now()
  };
  msxOmaRunning.add(next.pending.runId);
  if (oma && typeof oma === 'object') next.last = {
    policy: ['atk', 'def', 'bal', 'custom'].includes(oma.policy) ? oma.policy : 'custom',
    plan: msxOmaPlanNorm(oma.plan)
  };
  try {
    const r = await storeSet(MSX_OMA_KEY, next);
    if (r === false) return {
      ok: false,
      reason: 'save'
    };
  } catch (e) {
    return {
      ok: false,
      reason: 'save'
    };
  }
  return {
    ok: true,
    via,
    before,
    runId: String(runId || ''),
    day: today
  };
};
const msxOmaUndo = async use => {
  if (!use || !use.ok) return;
  msxOmaRunning.delete(use.runId);
  const cur = await msxOmaRead();
  if (!cur.pending || cur.pending.runId !== use.runId) return;
  const next = {
    ...msxOmaRefunded(cur, use.via, use.day),
    pending: null
  };
  try {
    await storeSet(MSX_OMA_KEY, next);
  } catch (e) {}
};
const msxOmaTicketBuy = async (quantity = 1) => {
  if (typeof monsucShopOpen === 'function' && !monsucShopOpen()) return {
    ok: false,
    reason: 'soon'
  };
  const q = Math.max(1, Math.min(99, Math.floor(Number(quantity) || 1)));
  const cost = MSX_OMA_TICKET_OFFER.cost * q;
  const beforePoints = await loadRhythmEventPoints();
  const stored = await storeGet(MSX_OMA_KEY, null, false);
  const cur = msxOmaNorm(stored);
  if (cur.tickets + q > MSX_OMA_TICKET_MAX) return {
    ok: false,
    reason: 'omaMax',
    eventPoints: beforePoints
  };
  if (!(beforePoints >= cost)) return {
    ok: false,
    reason: 'points',
    eventPoints: beforePoints,
    cost
  };
  const next = {
    ...cur,
    tickets: cur.tickets + q
  };
  const nextPoints = beforePoints - cost;
  const saved = await saveStoredValuesOrRollback([{
    key: RHYTHM_EVENT_POINTS_KEY,
    before: beforePoints,
    next: nextPoints
  }, {
    key: MSX_OMA_KEY,
    before: stored,
    next
  }], storeGet, storeSet);
  if (!saved) return {
    ok: false,
    reason: 'save',
    eventPoints: beforePoints
  };
  return {
    ok: true,
    eventPoints: nextPoints,
    cost,
    have: next.tickets
  };
};
const msxOmaNormRun = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const policy = ['atk', 'def', 'bal', 'custom'].includes(raw.policy) ? raw.policy : 'bal';
  const scenes = (Array.isArray(raw.scenes) ? raw.scenes : []).filter(x => x && typeof x === 'object' && typeof x.k === 'string').slice(0, 12).map(x => ({
    k: String(x.k).slice(0, 8),
    turn: Number.isFinite(Number(x.turn)) ? Math.max(1, Math.min(99, Math.floor(Number(x.turn)))) : 1,
    ...(typeof x.name === 'string' ? {
      name: x.name.slice(0, 40)
    } : {}),
    ...(typeof x.stat === 'string' ? {
      stat: x.stat.slice(0, 8)
    } : {}),
    ...(x.won === true ? {
      won: true
    } : {}),
    ...(typeof x.kind === 'string' ? {
      kind: x.kind.slice(0, 12)
    } : {}),
    ...(Number.isFinite(Number(x.round)) ? {
      round: Number(x.round)
    } : {}),
    ...(typeof x.foe === 'string' ? {
      foe: x.foe.slice(0, 24)
    } : {})
  }));
  return {
    policy,
    scenes,
    seen: raw.seen === true
  };
};
const msxOmaRunAll = async (SUC, s0, oma, nick) => {
  let engine = null;
  try {
    const a = await Promise.all([msxR3LoadEngine(), typeof msxR3LoadTables === 'function' ? msxR3LoadTables() : null]);
    engine = a[0];
  } catch (e) {
    engine = null;
  }
  if (!engine) return null;
  const own = typeof SUC.techsOf === 'function' ? SUC.techsOf(s0.species) || [] : [];
  const r = msxOmaPlay(SUC, s0, {
    policy: oma && oma.policy,
    plan: oma && oma.plan,
    fight: s => msxR3Fight(engine, SUC, {
      s,
      nick: nick || ''
    }),
    cupName: b => typeof msxR3BattleName === 'function' ? msxR3BattleName(SUC, b) : '大会',
    techName: id => {
      const t = own.find(x => x && x.id === id);
      return t && t.name ? t.name : String(id);
    }
  });
  return {
    s: r.s,
    scenes: msxOmaDigest(r.scenes)
  };
};
const MSX_OMA_CSS = `
.msx .oma-btn{margin-top:6px;width:100%;min-height:48px;border-radius:14px;border:1px solid #7dd3fc;background:#0c4a6e;color:#e0f2fe;font-size:14px;font-weight:900;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px;text-align:center}
.msx .oma-btn small{font-size:10.5px;font-weight:700;color:#bae6fd}
.msx .oma-btn:disabled{opacity:.55}
.msx .oma-pol{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}
.msx .oma-pol button{min-height:64px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#fff;font-weight:900;font-size:13px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;text-align:center}
.msx .oma-pol button.sel{border-color:#fde047;box-shadow:0 0 0 1px #fde047 inset}
.msx .oma-pol button i{font-style:normal;font-size:20px}
.msx .oma-desc{font-size:11.5px;line-height:1.6;color:#e2e8f0;min-height:36px}
.msx .oma-left{font-size:11px;color:#bae6fd;line-height:1.6}
.msx .oma-card{background:#1e1a36;border:1px solid #fde047;border-radius:14px;padding:8px;text-align:center}
.msx .oma-card .w{font-size:10.5px;color:#cbd5e1}
.msx .oma-card b{display:block;font-size:15px;font-weight:900;margin-top:2px;word-break:auto-phrase}
.msx .oma-stamp{paint-order:stroke fill}
.msx .oma-tabs{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0}
.msx .oma-tabs button{min-height:44px;border-radius:12px;border:1px solid #3b3566;background:#1e1a36;color:#cbd5e1;font-weight:900;font-size:12.5px;display:flex;align-items:center;justify-content:center;text-align:center}
.msx .oma-tabs button.sel{background:#4c1d95;color:#fff;border-color:#c4b5fd}
.msx .oma-sec{margin-top:8px;font-size:12px;font-weight:900;color:#fde68a}
.msx .oma-sec small{display:block;font-size:10.5px;font-weight:700;color:#cbd5e1}
.msx .oma-ord{display:flex;flex-direction:column;gap:4px;margin-top:4px}
.msx .oma-ord .r{display:flex;align-items:center;gap:6px;background:#1e1a36;border:1px solid #3b3566;border-radius:10px;padding:2px 4px 2px 8px;font-size:12px;font-weight:900;color:#fff}
.msx .oma-ord .r .n{width:18px;color:#fde047;text-align:center}
.msx .oma-ord .r .nm{flex:1}
.msx .oma-ord.even .r{opacity:.5}
.msx .oma-ord .r button{width:44px;height:36px;border-radius:8px;border:1px solid #3b3566;background:#2e2752;color:#fff;font-size:14px;display:flex;align-items:center;justify-content:center}
.msx .oma-ord .r button:disabled{opacity:.3}
.msx .oma-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}
.msx .oma-chips button{min-height:40px;padding:2px 10px;border-radius:999px;border:1px solid #3b3566;background:#1e1a36;color:#e2e8f0;font-size:11.5px;font-weight:800;display:flex;align-items:center;justify-content:center;text-align:center;flex-direction:column;line-height:1.25}
.msx .oma-chips button small{font-size:10px;font-weight:700;color:#94a3b8}
.msx .oma-chips button.sel{border-color:#fde047;background:#3f3a12;color:#fff}
.msx .oma-chips button:disabled{opacity:.4}
.msx .oma-dots{display:flex;justify-content:center;gap:5px;margin:6px 0 0}
.msx .oma-dots i{width:7px;height:7px;border-radius:50%;background:#3b3566}
.msx .oma-dots i.on{background:#fde047}
`;
function MsxOmaStartBtn({
  onGo,
  species,
  SUC
}) {
  const [left, setLeft] = useState(null);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState('easy');
  const [pol, setPol] = useState('bal');
  const [plan, setPlan] = useState(() => msxOmaPlanNorm(msxOmaPolicy('bal').plan));
  const inited = useRef(false);
  useEffect(() => {
    let alive = true;
    msxOmaSettle().then(o => {
      if (!alive) return;
      setLeft(msxOmaLeft(o));
      if (!inited.current && o.last) {
        inited.current = true;
        setPol(o.last.policy);
        setPlan(o.last.policy === 'custom' ? o.last.plan : msxOmaPlanNorm(msxOmaPolicy(o.last.policy).plan));
        if (o.last.policy === 'custom') setMode('detail');
      }
    });
    return () => {
      alive = false;
    };
  }, [open]);
  const none = !!left && left.total <= 0;
  const techs = useMemo(() => {
    try {
      return (SUC && typeof SUC.techsOf === 'function' ? SUC.techsOf(species) || [] : []).filter(x => x && x.id && !(x.learn || {}).start);
    } catch (e) {
      return [];
    }
  }, [SUC, species]);
  const pickEasy = id => {
    setPol(id);
    setPlan(msxOmaPlanNorm(msxOmaPolicy(id).plan));
  };
  const edit = f => {
    setPol('custom');
    setPlan(p => msxOmaPlanNorm(f(JSON.parse(JSON.stringify(p)))));
  };
  const move = (i, d) => edit(p => {
    const j = i + d;
    const o = p.order;
    [o[i], o[j]] = [o[j], o[i]];
    p.even = false;
    return p;
  });
  const p = pol === 'custom' ? null : msxOmaPolicy(pol);
  const planTechs = plan.techs.filter(id => techs.some(x => x.id === id));
  const goPlan = {
    ...plan,
    techs: planTechs
  };
  return React.createElement(React.Fragment, null, React.createElement("style", null, MSX_OMA_CSS), React.createElement("button", {
    type: "button",
    className: "oma-btn",
    disabled: !left || none,
    onClick: () => setOpen(true),
    "data-msx-oma-open": true
  }, React.createElement("span", null, "🤖 おまかせ育成"), React.createElement("small", null, !left ? '読み込んでいます…' : none ? '今日の分は使いました(朝4時に戻ります)' : `今日の無料 あと${left.free}回・おまかせ育成券 ${left.tickets}枚`)), open ? React.createElement("div", {
    className: "msx-ov msx-fade",
    "data-msx-oma-sheet": true
  }, React.createElement("div", {
    className: "msx-sheet",
    style: {
      maxHeight: '92%',
      overflowY: 'auto'
    }
  }, React.createElement("div", {
    style: {
      fontSize: 14,
      fontWeight: 900
    }
  }, "🤖 おまかせ育成"), React.createElement("div", {
    className: "oma-desc",
    style: JA_WRAP_STYLE
  }, jaWrap('この編成で、助手が最後まで育てます。大会・トレーニング・修行もします。強さは自分で育てたときの6割くらいです。終わったら名場面を見て、いつもどおり引退へ進みます')), React.createElement("div", {
    className: "oma-tabs",
    role: "tablist"
  }, React.createElement("button", {
    type: "button",
    role: "tab",
    "aria-selected": mode === 'easy',
    className: mode === 'easy' ? 'sel' : '',
    onClick: () => setMode('easy'),
    "data-msx-oma-mode": "easy"
  }, "簡易方針"), React.createElement("button", {
    type: "button",
    role: "tab",
    "aria-selected": mode === 'detail',
    className: mode === 'detail' ? 'sel' : '',
    onClick: () => setMode('detail'),
    "data-msx-oma-mode": "detail"
  }, "詳細方針")), mode === 'easy' ? React.createElement(React.Fragment, null, React.createElement("div", {
    className: "oma-pol",
    role: "radiogroup",
    "aria-label": "簡易方針"
  }, MSX_OMA_POLICIES.map(x => React.createElement("button", {
    key: x.id,
    type: "button",
    role: "radio",
    "aria-checked": pol === x.id,
    className: pol === x.id ? 'sel' : '',
    onClick: () => pickEasy(x.id),
    "data-msx-oma-pol": x.id
  }, React.createElement("i", {
    "aria-hidden": "true"
  }, cardIconNode(x.icon, 16)), x.name))), React.createElement("div", {
    className: "oma-desc",
    style: JA_WRAP_STYLE
  }, jaWrap(p ? `${p.desc}。詳細方針で中身を細かく変えられます` : '詳細方針で決めた中身で育てます。簡易方針を選ぶと、その中身に置きかわります'))) : React.createElement("div", {
    "data-msx-oma-detail": true
  }, React.createElement("div", {
    className: "oma-sec"
  }, "① 伸ばす能力の順番", React.createElement("small", null, "上ほど多くトレーニングします")), React.createElement("div", {
    className: "oma-chips"
  }, React.createElement("button", {
    type: "button",
    className: plan.even ? 'sel' : '',
    "aria-pressed": plan.even,
    onClick: () => edit(q => {
      q.even = !q.even;
      return q;
    }),
    "data-msx-oma-even": true
  }, "まんべんなく伸ばす")), React.createElement("div", {
    className: `oma-ord${plan.even ? ' even' : ''}`
  }, plan.order.map((k, i) => React.createElement("div", {
    key: k,
    className: "r",
    "data-msx-oma-ord": k
  }, React.createElement("span", {
    className: "n"
  }, i + 1), React.createElement("span", {
    className: "nm"
  }, `${MSX_STAT_ICON[k]} ${MSX_STAT_NAME[k]}`), React.createElement("button", {
    type: "button",
    "aria-label": `${MSX_STAT_NAME[k]}を上へ`,
    disabled: i === 0,
    onClick: () => move(i, -1)
  }, "▲"), React.createElement("button", {
    type: "button",
    "aria-label": `${MSX_STAT_NAME[k]}を下へ`,
    disabled: i === 5,
    onClick: () => move(i, 1)
  }, "▼")))), React.createElement("div", {
    className: "oma-sec"
  }, "② 出る大会", React.createElement("small", null, "期末の大会とヒーローズファイナルには、いつも出ます")), React.createElement("div", {
    className: "oma-chips"
  }, MSX_OMA_CUP_KINDS.map(c => React.createElement("button", {
    key: c.id,
    type: "button",
    "aria-pressed": plan.cups[c.id],
    className: plan.cups[c.id] ? 'sel' : '',
    onClick: () => edit(q => {
      q.cups[c.id] = !q.cups[c.id];
      return q;
    }),
    "data-msx-oma-cup": c.id
  }, `${plan.cups[c.id] ? '出る' : '出ない'}・${c.name}`, React.createElement("small", null, c.desc)))), React.createElement("div", {
    className: "oma-sec"
  }, "③ 休む目安", React.createElement("small", null, "体力がこれより減ったら休みます")), React.createElement("div", {
    className: "oma-chips",
    role: "radiogroup"
  }, MSX_OMA_RESTS.map(r => React.createElement("button", {
    key: r,
    type: "button",
    role: "radio",
    "aria-checked": plan.rest === r,
    className: plan.rest === r ? 'sel' : '',
    onClick: () => edit(q => {
      q.rest = r;
      return q;
    }),
    "data-msx-oma-rest": r
  }, `体力 ${r / 10}割`))), React.createElement("div", {
    className: "oma-sec"
  }, "④ 覚えたい技", React.createElement("small", null, `${MSX_OMA_TECH_MAX}つまで。修行で優先して覚えさせます(覚えられないこともあります)`)), React.createElement("div", {
    className: "oma-chips"
  }, techs.length ? techs.map(x => {
    const on = planTechs.includes(x.id);
    return React.createElement("button", {
      key: x.id,
      type: "button",
      "aria-pressed": on,
      className: on ? 'sel' : '',
      disabled: !on && planTechs.length >= MSX_OMA_TECH_MAX,
      onClick: () => edit(q => {
        q.techs = on ? planTechs.filter(y => y !== x.id) : [...planTechs, x.id];
        return q;
      }),
      "data-msx-oma-tech": x.id
    }, on ? `${planTechs.indexOf(x.id) + 1}. ${x.name}` : x.name);
  }) : React.createElement("span", {
    className: "oma-desc"
  }, "選べる技はありません"))), React.createElement("div", {
    className: "oma-left",
    style: {
      marginTop: 8
    }
  }, left ? left.free > 0 ? `今日の無料の1回を使います(券 ${left.tickets}枚はそのまま)` : `おまかせ育成券を1枚使います(残り ${left.tickets}枚)` : ''), React.createElement("button", {
    type: "button",
    className: "msx-btn go",
    disabled: !left || none,
    onClick: () => {
      setOpen(false);
      onGo({
        policy: pol,
        plan: goPlan
      });
    },
    "data-msx-oma-go": true
  }, p ? `${p.name}でおまかせ育成 ▶` : '詳細方針でおまかせ育成 ▶'), React.createElement("button", {
    type: "button",
    className: "msx-btn sub",
    onClick: () => setOpen(false)
  }, "閉じる"))) : null);
}
const msxOmaSceneText = x => {
  if (x.k === 'cup') return {
    stamp: x.won ? '優勝!' : '敗退',
    text: `${x.name || '大会'}${x.won ? 'で優勝した!' : 'で負けてしまった'}`,
    ng: !x.won
  };
  if (x.k === 'tech') return {
    stamp: '技を覚えた',
    text: `「${x.name || '新しい技'}」を覚えた!`
  };
  if (x.k === 'awake') return {
    stamp: x.kind === 2 ? '超覚醒!' : '覚醒!',
    text: x.kind === 2 ? '超覚醒して、ひと回り強くなった!' : '覚醒して、ひと回り強くなった!'
  };
  if (x.k === 'great') return {
    stamp: '大成功',
    text: `${typeof MSX_STAT_NAME !== 'undefined' && MSX_STAT_NAME[x.stat] || ''}のトレーニングで大成功!`
  };
  return {
    stamp: '',
    text: ''
  };
};
function MsxOmaDigest({
  run,
  onDone
}) {
  const s = run.s;
  const oma = run.omakase || {
    scenes: [],
    policy: 'bal'
  };
  const scenes = Array.isArray(oma.scenes) ? oma.scenes : [];
  const [i, setI] = useState(0);
  const last = i >= scenes.length;
  const SUC = msxSuc && msxSuc.SUC;
  const ev = SUC ? SUC.evaluate(s) : null;
  const x = last ? null : scenes[i];
  const t = x ? msxOmaSceneText(x) : null;
  const cal = msxCalendar(x ? x.turn : Math.min(s.turn, msxSuc.core.TOTAL_TURNS));
  const pol = oma.policy === 'custom' ? {
    icon: '📝',
    name: '詳細'
  } : msxOmaPolicy(oma.policy);
  const body = React.createElement(React.Fragment, null, React.createElement("style", null, MSX_OMA_CSS), React.createElement("div", {
    className: "v-h"
  }, "🤖 おまかせ育成の名場面", React.createElement("small", null, `${pol.icon} ${pol.name}の方針で育てた ${run.nick || msxMonName(s.species)}`)), React.createElement("div", {
    className: "v-scene r3-mscene",
    style: {
      flex: '1 1 0',
      minHeight: 220
    },
    "data-msx-oma-digest": true
  }, React.createElement("img", {
    className: "bg",
    src: msxSceneBg(x ? x.turn : Math.min(s.turn, msxSuc.core.TOTAL_TURNS)).bg,
    alt: ""
  }), React.createElement("div", {
    className: "sh"
  }), React.createElement("div", {
    className: "gr",
    style: {
      bottom: 'calc(6% - 5px)',
      width: '40%'
    }
  }), React.createElement(MsxMonArt, {
    run: run,
    className: "mon",
    style: {
      bottom: '6%',
      height: '70%'
    },
    live: true,
    noPeak: true
  }), React.createElement("div", {
    key: i,
    className: `v-stamp msx-pop oma-stamp${t && t.ng ? ' ng' : ''}`,
    style: {
      top: '5%',
      fontSize: 36
    }
  }, t ? t.stamp : '育成完了!')), x ? React.createElement("div", {
    className: "oma-card",
    key: `c${i}`
  }, React.createElement("span", {
    className: "w"
  }, `${cal.year}年目 ${cal.month}月`), React.createElement("b", {
    style: JA_WRAP_STYLE
  }, jaWrap(t.text))) : React.createElement("div", {
    className: "oma-card"
  }, React.createElement("span", {
    className: "w"
  }, "育成の評価"), ev ? React.createElement("div", {
    className: "v-num",
    style: {
      marginTop: 2
    }
  }, React.createElement("small", null, "総合力"), React.createElement("b", null, msxFmt(ev.power)), React.createElement("small", {
    "data-msx-oma-grade": true
  }, `評価 ${ev.grade ? ev.grade.label : ev.rank}`)) : null), React.createElement("div", {
    className: "oma-dots",
    "aria-hidden": "true"
  }, scenes.map((_, k) => React.createElement("i", {
    key: k,
    className: k <= i ? 'on' : ''
  })), React.createElement("i", {
    className: last ? 'on' : ''
  })), scenes.length === 0 && !x ? React.createElement("div", {
    className: "msx-note",
    style: {
      textAlign: 'center'
    }
  }, "大きな出来事はありませんでした") : null);
  const foot = React.createElement("div", {
    className: "v-ft"
  }, !last ? React.createElement("button", {
    type: "button",
    onClick: () => setI(scenes.length),
    "data-msx-oma-skip": true
  }, "とばす ⏭") : null, React.createElement("button", {
    type: "button",
    className: "go",
    onClick: () => last ? onDone() : setI(i + 1),
    "data-msx-oma-next": true
  }, last ? '育成の結果へ ▶' : '次へ ▶'));
  return React.createElement(MsxR3Frame, {
    run: run,
    back: null,
    body: body,
    foot: foot,
    right: `${Math.min(i + 1, scenes.length + 1)} / ${scenes.length + 1}`
  });
}
