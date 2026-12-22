// 全画面の一新 C組: M/B管理の残り(入口・ベースモン・図鑑・編成・放牧・AUTO・アシスト・ビートの一覧・詳細の窓・素質)。2026-12-22。素材の部品は 42-refresh-stone.jsx。
// ・主役はモンスター。入口は「自分の編成の子が工房に集まっている」/ 図鑑は「まだ会っていない子は、石のまま」
// ・部品は、印(homeRefreshOn)が入の時だけ呼ぶ。切の時は、どの画面も今までの形のまま
const RefreshMbMon = ({ m, className = '' }) => {
  const colors = m.masu ? getMasuColors(m.masu) : null, small = monsterSmallIconUrl(m.base);
  return <span className={`mhrc-mon ${className}`} aria-hidden="true">{m.masu && Array.isArray(colors) && colors.some(Boolean)
    ? <DyedMonsterImage baseId={m.base.id} src={m.base.iconUrl || m.base.imgUrl} alt="" draggable={false} masuColors={colors} className="w-full h-full object-contain"/>
    : <img src={small} alt="" draggable={false} style={monsterArtFitStyle(m.base.id)} className="w-full h-full object-contain"/>}</span>;
};
// 編成の並び(ids)を、絵を出すための { base, masu } に直す。居なくなった個体は飛ばす
const refreshRosterMons = (ids, masuMons, max) => {
  const out = [];
  for (const id of ids || []) {
    const masu = String(id).startsWith('masu:') ? (masuMons || []).find(x => String(x.id) === String(id).slice(5)) : null;
    const base = ALL_PLAYER_MONSTERS[masu ? masu.baseId : id];
    if (base) out.push({ key: id, base, masu });
    if (out.length >= max) break;
  }
  return out;
};
// 入口の絵: 工房の床に、編成の子が5体まで立つ
const RefreshMbParty = ({ mons }) => <span className="mhrc-party" aria-hidden="true">{mons.map((m) => <RefreshMbMon key={m.key} m={m}/>)}</span>;
// 板の絵: 円盤石の前に立つ3体(マスモン) / 磨いた溝に並ぶ仲間(編成)
const RefreshMbTrio = ({ mons }) => <span className="mhrc-trio">{mons.map((m) => <i key={m.key}><RefreshMbMon m={m}/></i>)}</span>;
const RefreshMbRow = ({ mons }) => <span className="mhrc-rowmons">{mons.map((m) => <RefreshMbMon key={m.key} m={m}/>)}</span>;
const RefreshMbSeal = ({ id, size = 22 }) => <span className="mhrc-seal"><GameMark id={id} size={size}/></span>;
const REFRESH_TYPE_MARK = Object.freeze({ attacker: 'attack', tank: 'guard', supporter: 'shine', healer: 'bond', shadow: 'rest' });

const REFRESH_AUTO_MARK = Object.freeze({ random: 'turn', offense: 'attack', defense: 'guard', guts: 'fire' });
// 決めた1体が立つ、小さい円盤石(まだのときは石だけ)
const RefreshMbStand = ({ mon = null }) => <span className="mhrc-stand" data-empty={mon ? undefined : ''}>{mon ? <RefreshMbMon m={mon}/> : <GameMark id="paw" size={26}/>}</span>;
// 詳細の窓の印。新しい見た目の時だけ '' を返す(切の時と、モンサクから開いた時は undefined = 属性も付かない)
const refreshCWindow = () => (homeRefreshOn() && refreshWindowClass() ? '' : undefined);

const refreshCCss = () => `
/* 何度も使う石の面(字を短くするため変数にする) */
${RF_H}{--rc0:${rfStone('#587568', 150, 40)};--rc1:${rfStone('#5e8274', 90, 30)}}
.mhrc-mon{position:relative;display:block}.mhrc-mon>*{pointer-events:none}
/* ==== 入口: 工房に集まった、自分の編成のモンスター ==== */
${RF_H} [data-mb-hero].mh-refresh-facility-art .mh-refresh-facility-front::before{background:linear-gradient(#0b1512a8,#0000 34%,#0000 70%,#0b151280)}
${RF_H} [data-mb-hero] .mh-refresh-facility-front>p{left:0;top:0;padding:6px 16px 7px 12px;border-radius:0 0 14px 0;background:#0d1a15e0;box-shadow:0 0 0 1.5px #e0ad45;transform:none}
${RF_H} [data-mb-hero] .mh-refresh-facility-front>.mh-refresh-workroom-pair{right:1%;bottom:16%;width:46%;height:74%}
.mhrc-party{position:absolute;inset:0;container-type:size}
.mhrc-party>.mhrc-mon{position:absolute;width:min(27cqw,46cqh);aspect-ratio:1;transform:translateX(-50%);filter:drop-shadow(0 4px 2px #0009)}
.mhrc-party>.mhrc-mon::before{content:"";position:absolute;z-index:-1;left:14%;right:14%;bottom:-3%;height:13%;border-radius:50%;background:#0008}
.mhrc-party>:nth-child(1){left:36%;bottom:3%;width:min(32cqw,54cqh);z-index:3}.mhrc-party>:nth-child(2){left:13%;bottom:8%;z-index:2}.mhrc-party>:nth-child(3){left:61%;bottom:2%;z-index:3;width:min(25cqw,42cqh)}.mhrc-party>:nth-child(4){left:27%;bottom:33%;width:min(21cqw,36cqh)}.mhrc-party>:nth-child(5){left:87%;bottom:4%;width:min(23cqw,39cqh);z-index:3}
/* 板は3つの形: 絵の大きい板2枚 → 印を彫った板 → 決めておく物の棚 */
${RF_H} [data-mb-entry] .mhp-tile.big{flex-direction:column;justify-content:flex-end;gap:2px;min-height:112px;padding:5px 6px 6px;text-align:center}
${RF_H} [data-mb-entry] .mhp-tile.big .mhp-tile-text{align-items:center;flex:none}
${RF_H} [data-mb-entry] .mhp-tile.big b{font-size:17px}
${RF_H} [data-mb-entry] .mhp-tile.big .mhp-tile-pic{flex:1 1 auto;width:100%;height:auto;padding:0;background:none;box-shadow:none;overflow:visible}
.mhrc-trio{display:flex;align-items:flex-end;justify-content:center;width:100%}
.mhrc-trio>i{position:relative;isolation:isolate;display:block;width:50px;height:50px;margin:0 -3px}.mhrc-trio>i:nth-child(2){order:-1}.mhrc-trio>i:first-child{z-index:2;width:64px;height:64px}
.mhrc-trio>i::before{content:"";position:absolute;z-index:-1;inset:0;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 1.5px #e0ad45,0 3px 4px #000a}
.mhrc-trio .mhrc-mon{width:100%;height:100%;filter:drop-shadow(0 2px 1px #000a)}
.mhrc-rowmons{display:grid;grid-template-columns:repeat(4,1fr);width:100%;padding:3px 4px;border-radius:9px;background:${RF_POLISH};box-shadow:inset 0 2px 4px #000,0 0 0 1px #6f857a}
.mhrc-rowmons>.mhrc-mon{width:100%;max-width:36px;aspect-ratio:1;margin:0 auto}
.mhrc-seal{display:flex;flex:none;width:38px;height:38px;align-items:center;justify-content:center;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:inset 0 0 0 19px #0b15126b,0 0 0 1.5px #e0ad45,0 2px 3px #000a}
${RF_H} [data-mb-entry] .mhp-tile.small.wood{justify-content:flex-start;gap:8px;min-height:54px;padding:4px 6px 4px 7px;text-align:left;background-image:${'linear-gradient(180deg,#ffffff2e,#fff0 24%,#0000 58%,#00000061),var(--rf-st,none),linear-gradient(#3f5d52,#3f5d52)'},var(--st-gold)}
${RF_H} [data-mb-entry] .mhp-tile.small.wood .mhp-tile-text{align-items:flex-start}
${RF_H} [data-mb-entry] .mhp-tile.small .mhp-tile-pic{width:auto;height:auto;background:none;box-shadow:none;overflow:visible}
${RF_H} [data-mb-entry] .mhrc-shelf{gap:0;margin:2px 1px 0;padding:0;border:2px solid transparent;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 6px #0008}
${RF_H} [data-mb-entry] .mhrc-shelf>.mhp-tile.navy{flex-direction:column;gap:1px;min-height:62px;padding:4px 2px 5px;border:0;border-radius:0;background:none;box-shadow:none}
${RF_H} [data-mb-entry] .mhrc-shelf>.mhp-tile.navy+.mhp-tile.navy{box-shadow:-1px 0 0 #6f857a99}
${RF_H} [data-mb-entry] .mhrc-shelf>.mhp-tile.navy:enabled:active{background:#2b453c}
${RF_H} [data-mb-entry] .mhrc-shelf b{font-size:12px}
/* 助手マスモンの知らせ: 1段の石の札(前は緑の大きい札で、小さい画面では主役の絵を押し下げていた) */
${RF_H} [data-amgr-band]{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1px 8px;padding:6px 8px 7px 10px;border:2px solid transparent;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c,0 4px 6px #0007}
${RF_H} [data-amgr-band]>p{grid-column:1;margin:0;color:#e9dfc4;font-size:11px;line-height:1.35}
${RF_H} [data-amgr-band]>p:first-child{color:#ffe9a0;font-size:12px}
${RF_H} [data-amgr-band]>p[data-amgr-band-life]{grid-column:1/-1}
${RF_H} [data-amgr-band]>button{grid-column:2;grid-row:1/span 2;width:auto;margin:0;padding:0 12px;border:2px solid transparent;border-radius:10px;color:#fff6dc;font-size:12px;background:var(--rc0);${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-amgr-band]>button:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}

/* ==== ベースモン一覧: 編成中は円盤の肩の札。数の行を減らして、1画面に並ぶ数を増やす ==== */
${RF_H} [data-mb-list="base"]>.mh-mb-card{--g:#d9b45c;gap:2px}
${RF_H} [data-mb-list="base"]>.mh-mb-card>div:has(>.invisible){display:none}
${RF_H} [data-mb-list="base"]>.mh-mb-card>div:has(>.text-indigo-200){position:absolute;left:-3px;top:7px;width:auto!important;height:18px!important;padding:0 8px 0 7px;border-radius:0 9px 9px 0;background:linear-gradient(#f0c65e,#c08a2a);box-shadow:0 0 0 1px #4a2f0a,0 2px 3px #0009}
${RF_H} [data-mb-list="base"]>.mh-mb-card .text-indigo-200{color:#2f1b02;font-size:10px}

/* ==== 図鑑: 会ったモンスターは円盤石の前に立つ。まだのモンスターは、石の色のまま ==== */
${RF_H} [data-dex-lineage-chips]{gap:5px!important;padding:3px 2px 5px!important}
${RF_H} [data-dex-lineage-chips]>button{display:flex;align-items:center;gap:4px;padding:0 10px 0 5px;border:0;border-radius:9px;color:#b9c8bf;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} [data-dex-lineage-chips]>button:first-child{padding:0 14px}
${RF_H} [data-dex-lineage-chips]>button>img{width:30px;height:30px;border-radius:50%;object-fit:cover}
${RF_H} [data-dex-lineage-chips]>button[aria-pressed="true"]{border:3px solid transparent;color:#ffe9a0;background:var(--rc1);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
${RF_H} [data-dex-section]>div:first-child{margin:2px 0 8px;padding:4px 10px;border-radius:8px;background:${RF_POLISH};box-shadow:inset 0 0 0 1px #6f857a}
${RF_H} [data-dex-section]>div:first-child>[data-dex-status-tag]{border:0;padding:0;background:none;color:#ffe9a0;font-size:13px}
${RF_H} [data-dex-section]:not([data-dex-section="owned"])>div:first-child>[data-dex-status-tag]{color:#cbd8d0}
${RF_H} [data-dex-section]>div:first-child>span:last-child{background:#e0ad4559}
${RF_H} [data-dex-entry].mh-mb-card{--g:#d9b45c;isolation:isolate;min-height:0;gap:3px;opacity:1;overflow:visible}
${RF_H} [data-dex-entry].mh-mb-card::before{content:"";position:absolute;z-index:-1;left:50%;top:7px;width:88px;height:88px;margin-left:-44px;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px var(--g),0 4px 5px 1px #000a}
${RF_H} [data-dex-entry]>span:first-child{width:94px;height:94px;border:0;border-radius:0;background:none!important;overflow:visible;filter:drop-shadow(0 3px 2px #000a)}
${RF_H} [data-dex-entry]>span:first-child>img{padding:2%!important}
${RF_H} [data-dex-entry]>div{color:#fff6dc;font-size:12px;text-shadow:0 1px 2px #000,0 0 3px #000}
${RF_H} [data-dex-entry]>div.text-\\[10px\\]{color:#ffd96a;font-size:10px}
${RF_H} [data-dex-entry]>[data-monster-type-badge]{width:100%;min-height:22px;border-radius:7px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000}
${RF_H} [data-dex-entry] [data-monster-type]{border:0;padding:0 1px;background:none;color:#fff0ca}
${RF_H} [data-dex-entry]:not([data-dex-entry-status="owned"]).mh-mb-card{--g:#6f857a;background:linear-gradient(#0003,#0000 40%),#1c2b26;box-shadow:inset 0 2px 5px #0009,0 0 0 1.5px #0a0d0c}
${RF_H} [data-dex-entry]:not([data-dex-entry-status="owned"])>span:first-child{filter:grayscale(.88) sepia(.18) brightness(.82)}
${RF_H} [data-dex-entry]:not([data-dex-entry-status="owned"])>div{color:#c3cfc7}
${RF_H} [data-dex-entry]>[data-dex-status-tag="locked"],${RF_H} [data-dex-entry]>[data-dex-status-tag="draft"]{border:0;color:#9fb0a6;background:none}
/* ==== 編成: 上は、選んだモンスターが1つずつ円盤石に立つ台。選んだ札は明るい石 + 金の判 ==== */
${RF_H} .mh-mb-box{border:3px solid transparent!important;background:${RF_POLISH} padding-box,var(--st-gold) border-box!important;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 7px #0008}
${RF_H} .mh-mb-box [role="tab"]{border:0;border-radius:9px;color:#b9c8bf;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} .mh-mb-box [role="tab"][aria-selected="true"]{border:3px solid transparent;color:#ffe9a0;background:var(--rc1);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
${RF_H} .mh-mb-box [data-party-set-edit-toggle]{border:2px solid transparent;color:#fff6dc;background:var(--rc0);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} .mh-mb-box .border-t{border-color:#e0ad4540;padding-top:8px;margin-top:8px}
${RF_H} [data-mb-team]{gap:6px 4px}
${RF_H} [data-mb-team]>button{isolation:isolate;width:48px;height:48px;border:0;border-radius:50%;overflow:visible}
${RF_H} [data-mb-team]>button::before{content:"";position:absolute;z-index:-1;inset:3px 1px -1px 3px;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 1.5px #e0ad45,0 2px 3px #000}
${RF_H} [data-mb-team]:not([data-mb-team="assist"])>button :is(img,canvas){object-fit:contain!important;scale:1.18;filter:drop-shadow(0 2px 1px #000a)}
${RF_H} [data-mb-team="assist"]{min-width:0;justify-content:space-between;gap:4px;overflow:visible}
${RF_H} [data-mb-team="assist"]>button{position:relative;flex:0 1 44px;width:auto;min-width:0;height:auto;aspect-ratio:1;background:none!important}
${RF_H} [data-mb-team="assist"]>button::before{inset:-2px}
${RF_H} [data-mb-team="assist"]>button>*{width:88%!important;height:88%!important}
${RF_H} .mh-mb-check{left:1px;top:1px;width:27px;height:27px;border:2px solid transparent;color:#2f1b02;background:${rfStone('#f0c65e', 0, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 2px 3px #000a}
${RF_H} .mh-mb-info{border:1.5px solid #8ea59a;color:#e9dfc4;background:#13211c;box-shadow:0 0 0 1px #0a0d0c,0 2px 0 #0a0d0c}
/* ==== 放牧: 選んだモンスターは、柵の中の草地に立つ ==== */
${RF_H} [data-mb-pasture]{position:relative;gap:2px;margin:2px 3px 12px;padding:16px 8px 8px;border-radius:14px;overflow:hidden;background:
linear-gradient(#0000 64%,#1d3a1766),
repeating-linear-gradient(90deg,#0000 0 27px,#8a6238 27px 33px,#4a2f17 33px 34px,#0000 34px 58px) 0 22px/100% 24px no-repeat,
linear-gradient(#8a6238 0 4px,#4a2f17 4px 5px,#0000 5px 10px,#8a6238 10px 14px,#4a2f17 14px 15px,#0000 15px) 0 27px/100% 16px no-repeat,
radial-gradient(60% 34px at 22% 34px,#6f9a52,#6f9a5200 72%),radial-gradient(50% 30px at 80% 36px,#5f8c4a,#5f8c4a00 72%),
linear-gradient(#8fc3cf,#d9e9c6 34px,#78a552 40px,#4c7a38);box-shadow:0 0 0 2px #e0ad45,0 0 0 5px #6f857a,0 0 0 6.5px #0a0d0c,0 7px 8px 3px #0007}
${RF_H} [data-mb-pasture]>button{z-index:1;border:0;border-radius:0;overflow:visible;background:radial-gradient(38% 9% at 50% 93%,#14290fb0 60%,#0000)}
${RF_H} [data-mb-pasture]>button :is(img,canvas){object-fit:contain!important;filter:drop-shadow(0 2px 1px #0008)}
${RF_H} [data-mb-pasture]>.mh-mb-slot{align-items:flex-end;padding-bottom:4%;border:0;border-radius:0;color:#f7f3d0;font-size:16px;text-shadow:0 1px 2px #14290f;background:radial-gradient(40% 17% at 50% 84%,#14290f85 92%,#0000);box-shadow:none}
${RF_H} [data-mb-list="pasture"] .mh-mb-card>div:has(>.invisible){display:none}
${RF_H} [data-mb-list="pasture"] .mh-mb-card>div:has(>.text-emerald-200){position:absolute;left:50%;top:80px;z-index:11;width:auto!important;height:18px!important;padding:0 9px;transform:translateX(-50%);border-radius:9px;background:linear-gradient(#8fce62,#4f8a34);box-shadow:0 0 0 1px #14290f,0 2px 3px #0009}
${RF_H} [data-mb-list="pasture"] .text-emerald-200{color:#0f2408;font-size:10px;white-space:nowrap}
/* ==== アシスト: 1人ずつ、石の額に入った肖像 ==== */
${RF_H} [data-mb-list="assist"] .mh-mb-card{gap:0;padding:5px 5px 6px}
${RF_H} [data-mb-list="assist"] .mh-mb-art-l{width:100%!important;height:121px!important;border:0;border-radius:9px;background:radial-gradient(80% 90% at 50% 30%,#54776a,#13211c)!important;box-shadow:inset 0 0 0 1.5px #0a0d0c,inset 0 3px 6px #000a}
${RF_H} [data-mb-list="assist"] .mh-mb-art-l>*{width:auto!important;height:100%!important;aspect-ratio:1;-webkit-mask:linear-gradient(90deg,#0000,#000 13%,#000 87%,#0000);mask:linear-gradient(90deg,#0000,#000 13%,#000 87%,#0000);border-radius:0!important}
${RF_H} [data-mb-list="assist"] .mh-monster-card-name{min-height:27px;height:25px;margin-top:-4px;z-index:1;display:flex;align-items:center;justify-content:center;border-radius:7px;background:${RF_POLISH};box-shadow:0 0 0 1px #8ea59a;font-size:13px}
${RF_H} [data-mb-list="assist"] .mh-mb-card[aria-pressed="true"] .mh-monster-card-name{color:#ffe9a0;box-shadow:0 0 0 1.5px #e0ad45}
/* ==== AUTO: 方針は、印を彫った4つの石。供モンは、決めたモンスターが円盤石に立つ ==== */
${RF_H} [data-auto-settings-section="policy"] .grid{gap:10px 8px}
${RF_H} [data-auto-settings-section="policy"] .grid>button{display:grid;grid-template-columns:auto minmax(0,1fr);align-content:center;column-gap:7px;min-height:72px;padding:4px 6px;border:0;border-radius:10px;color:#c3cfc7;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} [data-auto-settings-section="policy"] .grid>button>.mhrc-seal{grid-row:1/3;align-self:center}
${RF_H} [data-auto-settings-section="policy"] .grid>button>span:nth-child(2){align-self:end}
${RF_H} [data-auto-settings-section="policy"] .grid>button>span:nth-child(3){margin-top:1px;font-size:10px;line-height:1.25;color:inherit;opacity:.85}
${RF_H} [data-auto-settings-section="policy"] .grid>button[aria-pressed="true"]{border:3px solid transparent;color:#fff6dc;background:var(--rc1);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 1px 2px #000}
${RF_H} [data-auto-settings-section="policy"] .grid>button[aria-pressed="true"]>span:nth-child(2){color:#ffe9a0;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
.mhrc-stand{position:relative;isolation:isolate;display:flex;width:76px;height:76px;align-items:center;justify-content:center}
.mhrc-stand::before{content:"";position:absolute;z-index:-1;inset:3px;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #e0ad45,0 3px 4px #000a}
.mhrc-stand>.mhrc-mon{width:100%;height:100%;filter:drop-shadow(0 3px 2px #000a)}
.mhrc-stand[data-empty]::before{filter:brightness(.55);box-shadow:0 0 0 2px #6f857a}.mhrc-stand[data-empty]>.mh-mark{color:#9fb0a6!important;opacity:.7}
${RF_H} [data-mb-auto-ally]{display:grid;grid-template-columns:76px minmax(0,1fr);gap:4px 10px}
${RF_H} [data-mb-auto-ally]>*{margin:0!important;grid-column:1/-1}
${RF_H} [data-mb-auto-ally]>.mhrc-stand{grid-column:1;grid-row:1/3}${RF_H} [data-mb-auto-ally]>label{grid-column:2;align-self:end;color:#ffe9a0;font-size:14px}${RF_H} [data-mb-auto-ally]>select{grid-column:2;grid-row:2;align-self:start;min-height:44px;padding-inline:8px;font-size:13px}
${RF_H} [data-auto-settings-section] h3{color:#ffe9a0}
${RF_H} [data-auto-settings-section] :is(select,input){border-color:#5d7168;background:#0b1512;color:#fff6dc}
${RF_H} [data-auto-settings-section] .bg-slate-800{border:2px solid transparent;color:#fff6dc;background:var(--rc0);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
/* ==== ビートの一覧: 円盤石に立つモンスターと、大きいビートLv ==== */
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) .mh-mb-plate-ink :is(p,span){color:#e9dfc4!important}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) .mh-mb-plate-ink b{color:#ffd96a!important}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-row]{padding:3px 12px 5px 6px}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-row]>button>:first-child{position:relative;isolation:isolate;width:62px!important;height:62px!important;border:0!important;border-radius:0!important;background:none!important;overflow:visible!important;box-shadow:none!important}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-row]>button>:first-child::before{content:"";position:absolute;z-index:-1;inset:2px;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2px #8fce62,0 3px 4px #000a}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-row]>button>:first-child :is(img,canvas){object-fit:contain!important;filter:drop-shadow(0 2px 1px #000a)}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-row] b{color:#fff6dc;${RF_CARVE}}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-row] small{color:#d5ded4;text-shadow:0 1px 2px #000}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look]) [data-rhythm-buddy-row]>button>:last-child{width:42px}
${RF_H} [data-masu-beat]:not([data-monbeat-buddy-look])>.mb-2 button{border:2px solid transparent;color:#fff6dc;background:${rfStone('#3d584e', 200, 60, RF_IRON)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #1d2a25}
.mhrc-beatlv{display:flex;flex:none;flex-direction:column;width:56px;align-items:center;padding:4px 0 3px;border-radius:8px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a;line-height:1}
html[data-mh-refresh] .mhrc-beatlv>small{font-size:10px;font-weight:700;color:#c8e6a4!important}html[data-mh-refresh] .mhrc-beatlv>b{margin-top:2px;font-size:20px;font-weight:900;color:#ffd96a!important}
/* ==== 図鑑の詳細: 大きい円盤石の前に立たせ、下は磨いた石の記録 ==== */
${RF_H} [data-dex-art]{isolation:isolate}
${RF_H} [data-dex-art]::before{content:"";position:absolute;z-index:-1;left:50%;top:50%;height:104%;aspect-ratio:1;transform:translate(-50%,-50%);border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 3px #e0ad45,0 0 0 5px #0a0d0c,0 0 26px 6px #ffcf7a38,0 8px 12px 2px #000a}
@media(orientation:portrait) and (min-height:700px){${RF_H} [data-dex-stage]{height:clamp(212px,28dvh,232px)}${RF_H} [data-dex-art]{height:clamp(180px,24dvh,196px)!important}}
${RF_H} [data-dex-side]{position:relative;z-index:1}
${RF_H} [data-dex-side]>button{border:2px solid transparent;color:#fff6dc;background:var(--rc0);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12;${RF_CARVE}}
${RF_H} [data-dex-side]>button:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-dex-side]>button span{color:#fff6dc;letter-spacing:-.05em}
${RF_H} [data-dex-side]>:is([data-dex-prev],[data-dex-next]){color:#ffe9a0;border-radius:50%}
${RF_H} .mhrc-dexcard{border:4px solid transparent;border-radius:14px;background:linear-gradient(#14241eF2,#101c18F2) padding-box,linear-gradient(180deg,#ffffff4d,#0000 40%,#0005) border-box,var(--rf-st) 0 0/240px border-box,linear-gradient(#6f877b,#6f877b) border-box;box-shadow:inset 0 0 0 1.5px #0a0d0c,0 0 0 1px #0a0d0c,0 5px 8px #0007}
${RF_H} .mhrc-dexcard>div:first-child{align-self:center;min-width:62%;max-width:100%;margin-top:-8px;padding:3px 16px 4px;border:2px solid transparent;border-top:0;border-radius:0 0 11px 11px;color:#fff3cf;font-size:18px;background:${rfStone('#4a665b', 30, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 4px #0008;${RF_CARVE}}
${RF_H} .mhrc-dexcard [data-dex-lineage]{border:0;border-radius:9px;background:#0b1512;box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}
${RF_H} .mhrc-dexcard [data-dex-category]{border-radius:7px}
${RF_H} :is(.mhrc-dexcard,[data-rfc-window]) [data-monster-type]{border-radius:7px;border-color:#e0ad4580;background:#0b1512;color:#fff0ca}
${RF_H} .mhrc-dexcard [data-dex-tab-skills] .grid>div{border:0;background:#0b1512;box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}
${RF_H} .mhrc-seal:has(>[width="34"]){width:64px;height:64px;margin:0 auto}
@media(max-width:359px){${RF_H} [data-mh-screen]:has(>[data-dex-body])>.mh-screen-head h2{font-size:15px;letter-spacing:-.05em}${RF_H} [data-dex-side]>button>span:last-child{white-space:normal;word-break:keep-all;text-align:center;line-height:1.1}${RF_H} [data-dex-side]>button>.mh-mark{width:15px;height:15px}${RF_H} .mhrc-dexcard [data-dex-tab-skills] .grid{grid-template-columns:minmax(0,1fr)}}
${RF_H} .mhrc-dexcard [data-dex-tab-skills] .gap-2.font-mono{gap:5px;font-family:inherit;letter-spacing:-.05em;white-space:nowrap}
${RF_H} .mhrc-dexcard .py-12{padding-block:4px}
/* 色の見本・染めてみる・アシストの詳細・魂格特性の窓: 石の額 */
${RF_H} :is([data-dex-color-sheet]>div,[data-dex-try-dye]>div,[data-rfc-teach],[data-rfc-window],[data-soul-trait-screen] [role="dialog"]>div){border:3px solid transparent!important;background:linear-gradient(#14231ef2,#101c18f2) padding-box,var(--rf-st) 0 0/240px padding-box,linear-gradient(#2d4a40,#2d4a40) padding-box,var(--st-gold) border-box!important;color:#fff6dc;box-shadow:0 0 0 2px #0a0d0c,0 16px 40px #000c}
${RF_H} :is([data-dex-color-sheet] .bg-slate-800,[data-dex-try-dye]>div>button,[data-dex-try-dye] .bg-slate-800,[data-rfc-teach]>button,[data-rfc-window]>button){border:2px solid transparent;color:#fff6dc;background:var(--rc0);${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-dex-try-dye] [data-dex-try-apply]{border:2px solid transparent;color:#2f1b02;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #6b430f}
${RF_H} [data-dex-color-choice]{border:2px solid transparent;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON}}
${RF_H} [data-dex-color-choice][aria-pressed="true"]{border-width:3px;background:var(--rc1)}
${RF_H} [data-rfc-teach]{gap:8px;padding:14px 16px}
${RF_H} [data-rfc-teach]>div:first-child{isolation:isolate;position:relative;display:flex;width:132px;height:132px;margin:4px 0 0;align-items:center;justify-content:center;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 3px #e0ad45,0 0 0 4.5px #0a0d0c,0 6px 8px #000a}
${RF_H} [data-rfc-teach]>div:first-child>*{width:118px!important;height:118px!important}
${RF_H} [data-rfc-teach]>h3{margin:2px 0 4px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-rfc-teach]>div:nth-of-type(n+2){margin:0}
${RF_H} [data-rfc-teach]>.space-y-2>div{border:2px solid transparent;background:${RF_POLISH} padding-box,${RF_IRON}}
${RF_H} [data-rfc-teach]>.space-y-2>div:is(.border-purple-400,[class*="border-amber-500"]){background:linear-gradient(#263c33,#182a23) padding-box,var(--st-gold) border-box}
${RF_H} [data-rfc-teach]>.space-y-2 .text-slate-300{color:#fff6dc;font-size:13px}
/* ==== モンスターの詳細の窓: 上に、そのモンスターが大きい円盤石の前に立つ ==== */
${RF_H} [data-rfc-window]{border-radius:16px!important;padding:12px!important}
${RF_H} [data-rfc-window]>div:first-child{display:grid;grid-template-columns:128px minmax(0,1fr);align-items:center;gap:6px 12px;margin:-12px -12px 0;padding:12px 12px 9px;border-bottom:2px solid #e0ad45;border-radius:13px 13px 0 0;background:radial-gradient(150px 120px at 74px 74px,#7ba48f8c,#0000),${rfStone('#2f5247', 60, 0, '#0000')}}
${RF_H} [data-rfc-window]>div:first-child>div:first-child{grid-row:1/3;width:124px;height:124px}
${RF_H} [data-rfc-window]>div:first-child>div:first-child::before{content:"";position:absolute;z-index:-1;inset:3px;border-radius:50%;background:url("images/home-refresh/ui/disc.webp") 50% 50%/102% no-repeat;box-shadow:0 0 0 2.5px #e0ad45,0 0 0 4px #0a0d0c,0 6px 8px #000b}
${RF_H} [data-rfc-window]>div:first-child>div:first-child>.rounded-full:first-child{width:124px;height:124px;border:0;border-radius:0;overflow:visible;box-shadow:none;filter:drop-shadow(0 4px 2px #000a)}
${RF_H} [data-rfc-window]>div:first-child>div:first-child>.rounded-full:first-child :is(img,canvas){object-fit:contain!important}
${RF_H} [data-rfc-window]>div:first-child{position:relative}
${RF_H} [data-rfc-window]>div:first-child .mh-hit-expand{position:absolute;right:10px;top:10px;margin:0}
${RF_H} [data-rfc-window]>div:first-child h3{max-width:100%;padding-right:2px}${RF_H} [data-rfc-window]>div:first-child>div:last-child>:first-child>div>:first-child{max-width:calc(100% - 58px);margin-bottom:5px}
${RF_H} [data-rfc-window]>div:first-child :is(.text-pink-400,.text-indigo-400,.text-pink-300,.font-mono.text-\\[10px\\]){color:#ffd3e4;text-shadow:0 1px 2px #000}${RF_H} [data-rfc-window]>div:first-child .text-slate-500{color:#d5ded4}
/* 魂格オーラ: 絵の箱が大きくなったぶん縮め、円盤石の縁に沿わせる(絆の字にかけない) */
${RF_H} [data-rfc-window]>div:first-child :is(.mh-reincarnate-aura,.mh-soul-aura){scale:.74;transform-origin:50% 56%}
${RF_H} [data-rfc-window]>div:first-child>div:last-child{display:contents}
${RF_H} [data-rfc-window]>div:first-child>div:last-child>*{position:relative;z-index:1;grid-column:1/-1;margin:0}
${RF_H} [data-rfc-window]>div:first-child>div:last-child>:first-child{position:static}${RF_H} [data-rfc-window]>div:first-child>div:last-child>:first-child>div{position:relative;z-index:1}${RF_H} [data-rfc-window]>div:first-child .mh-hit-expand{z-index:2}
${RF_H} [data-rfc-window]>div:first-child>div:last-child>:nth-child(-n+2){grid-column:2}
${RF_H} [data-rfc-window]>div:first-child>div:last-child>:first-child{align-self:end}${RF_H} [data-rfc-window]>div:first-child>div:last-child>:nth-child(2){align-self:start}
${RF_H} [data-rfc-window] h3{font-size:19px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-rfc-window]>div:first-child .bg-gradient-to-r.from-amber-950\\/70{border:0;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}
${RF_H} [data-rfc-window]>div:first-child .bg-gradient-to-r.from-amber-950\\/70 .font-mono{font-family:inherit;font-size:24px;color:#ffd96a}
${RF_H} [data-rfc-window]>div:first-child .text-amber-300.uppercase{font-size:11px;letter-spacing:0}
${RF_H} [data-rfc-window]>div:first-child .h-1\\.5{height:10px;border:0;background:#0b1512;box-shadow:inset 0 1px 2px #000,0 0 0 1px #5d7168}
${RF_H} [data-rfc-window]>div:first-child .h-1\\.5>div{background:linear-gradient(#ff9fc6 0 42%,#e0568f 42%)}
${RF_H} [data-rfc-window] :is(button.mh-hit-expand){border-radius:9px;color:#fff6dc;background:#0b1512a6;box-shadow:0 0 0 1px #8ea59a}
.mhrc-lamp{display:inline-block;flex:none;width:12px;height:12px;border-radius:50%;background:#0a0f0d;box-shadow:inset 0 1px 2px #000,0 0 0 1.5px #6f857a}
[data-state="on"] .mhrc-lamp{background:radial-gradient(circle at 40% 35%,#fffbe0,#ffc93c 60%,#c5821a);box-shadow:0 0 0 1.5px #3a2208,0 0 8px 2px #ffb52e}
${RF_H} [data-rfc-window] :is([data-masu-lock-quick],[data-masu-lock-toggle]){border:0;border-radius:9px;color:#b9c8bf;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} [data-rfc-window] [data-masu-lock-quick]{display:flex;align-items:center;justify-content:center;gap:5px}
${RF_H} [data-rfc-window] :is([data-masu-lock-quick],[data-masu-lock-toggle])[data-state="on"]{color:#ffe9a0;background:linear-gradient(#0003,#0000 45%),#3f5d52;box-shadow:inset 0 2px 5px #000a,0 0 0 1.5px #e0ad45}
/* 中の札: 磨いた面。能力は2列で大きく */
${RF_H} [data-monster-detail-body]>:is(div,section,button).rounded-xl,${RF_H} [data-monster-detail-body]>button,${RF_H} [data-rfc-window] [data-monster-detail-body] .grid>.rounded-xl.p-2,${RF_H} [data-rfc-window] [data-monster-detail-ex]{border:2px solid transparent;border-radius:12px;background:${RF_POLISH} padding-box,${RF_IRON};box-shadow:0 0 0 1px #0a0d0c}
${RF_H} [data-monster-detail-body]>.items-baseline>span:first-child{color:#ffe9a0;font-size:13px;letter-spacing:0}
${RF_H} [data-monster-detail-body]>.items-baseline>span:last-child{font-size:10px}
${RF_H} [data-rfc-window] [data-growth-stat-list]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
${RF_H} [data-rfc-window] [data-growth-stat-list]>*{margin:0}${RF_H} [data-rfc-window] [data-growth-stat-list]>:has([data-growth-stat-detail]){grid-column:1/-1}
${RF_H} [data-rfc-window] [data-growth-stat-row]{min-height:46px;padding:4px 8px;border:0;border-radius:9px;background:#20332c;box-shadow:inset 0 1px 0 #ffffff24,0 0 0 1px #0a0d0c}
${RF_H} [data-rfc-window] [data-growth-stat-row]>span{gap:4px;flex-wrap:wrap}${RF_H} [data-rfc-window] [data-growth-stat-row] b{flex:1;min-width:0!important;font-family:inherit;font-size:19px}
${RF_H} [data-rfc-window] [data-growth-stat-row]>span>span:nth-child(3){order:9;flex:0 1 auto}
${RF_H} [data-rfc-window] [data-growth-stat-row]>span>span:first-child{width:40px;color:#e9dfc4}
${RF_H} [data-monster-detail-body] .grid.gap-x-3>div{align-items:baseline;font-family:inherit;font-size:11px}${RF_H} [data-monster-detail-body] .grid.gap-x-3>div>span:last-child{font-size:17px;font-weight:900}
${RF_H} [data-rfc-window] [data-monster-detail-body] .text-slate-500{color:#9fb0a6}
${RF_H} [data-rfc-window] select{border-color:#5d7168;background:#0b1512;color:#fff6dc}
/* 育成・カスタム: 石の板3枚 + 横長1枚 */
${RF_H} [data-rfc-window] [data-rfc-grow]{margin:0 -12px -12px;width:auto;padding:7px 10px 12px;border:0;border-top:2px solid #e0ad45;border-radius:0 0 13px 13px;background:#0d1915}
${RF_H} [data-rfc-window] [data-rfc-grow]>div:first-child{display:none}
${RF_H} [data-rfc-window] [data-rfc-grow] button{border:3px solid transparent;border-radius:12px;color:#fff3cf;font-size:13px;background:var(--rc0);${RF_CARVE};box-shadow:${RF_GROOVE},0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12}
${RF_H} [data-rfc-window] [data-rfc-grow] .grid{gap:9px}
${RF_H} [data-rfc-window] [data-rfc-grow] .grid>button{min-height:62px}${RF_H} [data-rfc-window] [data-rfc-grow] .grid>button:first-child{color:#2f1b02;text-shadow:0 1px 0 #fff6;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #6b430f}
${RF_H} [data-rfc-window] [data-rfc-grow] .grid>button:first-child .mh-mark{color:#7a3d06!important}
${RF_H} [data-rfc-window] [data-rfc-grow] .grid>button:nth-child(2){background-position:0 0,40px 170px,0 0,0 0}
${RF_H} [data-rfc-window] [data-rfc-grow] [data-soul-trait-entry]{min-height:46px;margin-top:10px}
${RF_H} [data-rfc-window] [data-rfc-grow] button:active{transform:translateY(4px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-rfc-window] [data-rfc-grow] small{color:#ffe9a0;background:#0b1512d9;text-shadow:none}
@media(max-width:359px){${RF_H} [data-rfc-window]>div:first-child{grid-template-columns:98px minmax(0,1fr);gap:4px 11px}${RF_H} [data-rfc-window]>div:first-child>div:first-child,${RF_H} [data-rfc-window]>div:first-child>div:first-child>.rounded-full:first-child{width:94px;height:94px}${RF_H} [data-rfc-window] [data-monster-type]{padding-inline:3px;letter-spacing:-.06em}${RF_H} [data-rfc-window] [data-rfc-grow] .grid>button{min-height:52px}${RF_H} [data-rfc-window] [data-rfc-grow] [data-soul-trait-entry]{min-height:44px;margin-top:8px}}
/* ==== 魂格特性: そのモンスターと魂格Pを頭に。特性は、印を彫った石板が2列に並ぶ ==== */
${RF_H} [data-soul-points]{grid-template-columns:80px 1.35fr 1fr 1fr;align-items:center;gap:6px}
${RF_H} [data-soul-points]>div>div:first-child{white-space:nowrap;letter-spacing:-.05em}
${RF_H} [data-soul-points]>div{border:0;border-radius:9px;background:${RF_POLISH};box-shadow:inset 0 1px 3px #000,0 0 0 1px #6f857a}
${RF_H} [data-soul-points]>div>div:last-child{font-size:22px;line-height:1.25;color:#ffd96a}
${RF_H} [data-soul-points]>div:nth-child(2){padding-block:12px;box-shadow:inset 0 1px 3px #000,0 0 0 2px #e0ad45}${RF_H} [data-soul-points]>div:nth-child(2)>div:last-child{font-size:28px}
${RF_H} [data-soul-trait-screen]>[role="tablist"]>button{border:0;border-radius:9px;color:#9fb0a6;font-size:13px;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f!important}
${RF_H} [data-soul-trait-screen]>[role="tablist"]>button[aria-selected="true"]{border:3px solid transparent;color:#ffe9a0;background:var(--rc1);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12!important;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
${RF_H} [data-soul-trait-list]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));align-content:start;gap:10px 8px;padding:3px 3px 12px}
${RF_H} [data-soul-trait-list]>*{margin:0!important}${RF_H} [data-soul-trait-list]>div{grid-column:1/-1}
${RF_H} [data-soul-trait-card].mh-panel{display:flex;flex-direction:column;justify-content:space-between;min-height:112px;padding:8px 9px 7px;border:2px solid transparent;border-radius:12px;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #1a2621}
${[['attack', 'attack', '#ff9a6a'], ['defense', 'guard', '#86c9f2'], ['support', 'shine', '#ffd96a']].map(([k, m, c]) => `${RF_H} [data-soul-trait-list="${k}"]{--seal:${rfSeal(m, c)}}`).join('\n')}
${RF_H} [data-soul-trait-list]>[data-soul-trait-card].mh-panel{background:linear-gradient(#0b151260,#0b151299) padding-box,var(--seal) calc(100% + 14px) calc(100% + 14px)/74px 74px no-repeat padding-box,${RF_DISC} calc(100% + 14px) calc(100% + 14px)/74px 74px no-repeat padding-box,var(--rf-st) 40px 90px/240px padding-box,linear-gradient(#30483f,#30483f) padding-box,${RF_IRON}}
${RF_H} [data-soul-trait-list]>[data-soul-trait-card][data-lv].mh-panel{background:linear-gradient(#0b151230,#0b151270) padding-box,var(--seal) calc(100% + 14px) calc(100% + 14px)/74px 74px no-repeat padding-box,${RF_DISC} calc(100% + 14px) calc(100% + 14px)/74px 74px no-repeat padding-box,var(--rf-st) 40px 90px/240px padding-box,linear-gradient(#4a665b,#4a665b) padding-box,var(--st-gold) border-box}
${RF_H} [data-soul-trait-card].mh-panel:active{transform:translateY(3px);box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-soul-trait-card]>div:first-child{flex-direction:column;align-items:stretch;gap:2px}
${RF_H} [data-soul-trait-card]>div:first-child>div:first-child>div:first-child{font-size:14px;color:#fff3cf;${RF_CARVE}}
${RF_H} [data-soul-trait-card]>div:first-child>div:last-child{display:flex;gap:6px;text-align:left}
${RF_H} [data-soul-trait-card] .text-slate-400{color:#d5ded4}
${RF_H} [data-soul-trait-card]>div:last-child{justify-content:flex-start;margin-top:5px}${RF_H} [data-soul-trait-card]>div:last-child>span:first-child{padding:2px 7px;border-radius:6px;white-space:nowrap;background:#0b1512;color:#ffd96a;box-shadow:0 0 0 1px #6f857a}
${RF_H} [data-soul-trait-screen] :is([data-soul-crystal-open],[data-soul-trait-respec-open]){border:2px solid transparent;color:#fff6dc;opacity:1;background:var(--rc0);${RF_CARVE};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-soul-trait-screen] :is([data-soul-crystal-open],[data-soul-trait-respec-open]):disabled{border-color:transparent;color:#99a39e;background:#2b302e;box-shadow:inset 0 2px 3px #0008,inset 0 0 0 1.5px #4a524e;text-shadow:none}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div{gap:6px;margin:0}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div>div{padding:2px 0;border:0;background:none!important}
${RF_H} [data-soul-trait-screen] [role="dialog"]>div{border-radius:16px}${RF_H} [data-soul-trait-screen] [role="dialog"] button.rounded-full{border-radius:9px;color:#fff6dc;background:#0b1512;box-shadow:0 0 0 1px #8ea59a}${RF_H} [data-soul-trait-screen] [role="dialog"] .rounded-xl.border{border-color:#6f857a;background:#0b1512}
${RF_H} [data-soul-trait-screen]>.mh-screen-footer button{min-height:44px;padding:0 9px}
@media(max-width:359px){${RF_H} [data-soul-trait-screen]>.mh-screen-footer>div>div>div:first-child{letter-spacing:-.08em}${RF_H} [data-soul-trait-screen]>.mh-screen-footer button{padding:0 5px;letter-spacing:-.06em}${RF_H} [data-soul-points]{grid-template-columns:64px 1.35fr 1fr 1fr}${RF_H} [data-soul-points]>.mhrc-stand{width:64px;height:64px}${RF_H} [data-soul-trait-card].mh-panel{min-height:128px}}
/* ==== 並べ替え・表示設定: 石の間に、押し込まれた石の並び ==== */
${RF_H} [data-mb-sortwin]{background:radial-gradient(120% 40% at 50% 0,#3c6a5a8c,#0000 70%),linear-gradient(#0f1f1a99,#0a1512c7),var(--rf-st) 0 0/240px,#14271f!important}
${RF_H} [data-mb-sortwin] h3{color:#fff3cf;${RF_CARVE}}
${RF_H} [data-mb-sortwin] button:not(.mh-button,.mh-msheet-btn,.mhg-plate){border:0;border-radius:10px;color:#b9c8bf;background:linear-gradient(#0006,#0000 45%),#1a2723;box-shadow:inset 0 2px 4px #000a,0 0 0 1px #47574f}
${RF_H} [data-mb-sortwin] button:is(.bg-indigo-500,.bg-indigo-600,.bg-teal-600){border:3px solid transparent;color:#ffe9a0;background:var(--rc1);box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #5a3d12;text-shadow:0 0 7px #ffb52e,0 -1px 1px #000}
/* ==== 攻撃アクション: 石の闘技場の床に立つ ==== */
${RF_H} [data-dex-skill-stage] [data-attack-preview-stage]{border:3px solid transparent;border-radius:14px;background:radial-gradient(46% 9% at var(--dex-body-x,50%) calc(var(--dex-body-y,var(--dex-base-y,66%)) + 24%),#0a100ea8,#0000) padding-box,radial-gradient(70% 46% at 50% 34%,#7fae9a52,#0000) padding-box,linear-gradient(#0f1f1a 0 58%,#31443b 58% 58.6%,#22332c 58.6%,#101a16) padding-box,var(--st-gold) border-box;box-shadow:0 0 0 1.5px #0a0d0c}
${RF_H} [data-dex-skill-stage] .dex-skill-strip .dex-skill-button{border:2px solid transparent;border-radius:10px;color:#fff6dc;background:${rfStone('#3f5d52', 30, 0, RF_IRON)};box-shadow:0 0 0 1px #0a0d0c,0 3px 0 1px #1d2a25}
${RF_H} [data-dex-skill-stage] .dex-skill-row[data-kind="unique"] .dex-skill-basic{border-color:transparent;background:${rfStone('#8f6b3a', 60, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}
${RF_H} [data-dex-skill-stage]>.mh-screen-head.mh-screen-head{margin:-8px -16px 4px;padding-block:3px}
${RF_H} [data-dex-skill-stage] .dex-skill-button small{color:#ffe9a0}
${RF_H} [data-dex-skill-stage] .dex-skill-shelf{gap:9px;padding-bottom:4px}${RF_H} [data-dex-skill-stage] .dex-skill-strip{padding:2px 2px 5px}
@media(orientation:portrait) and (max-height:640px){${RF_H} [data-mb-entry] .mhp-tile.big{min-height:92px}${RF_H} [data-mb-entry] .mhp-tile.big b{font-size:15px}.mhrc-trio>i{width:38px;height:38px}.mhrc-trio>i:first-child{width:50px;height:50px}.mhrc-rowmons>.mhrc-mon{max-width:26px}${RF_H} [data-mb-team]:not([data-mb-team="assist"])>button{width:33px;height:33px}${RF_H} .mh-mb-box [role="tab"][aria-selected="true"]{padding:0 1px;letter-spacing:-.04em}.mhrc-party>:nth-child(4){display:none}${RF_H} [data-mb-list="assist"] .mh-mb-art-l{height:96px!important}}
@media(max-width:359px){${RF_H} [data-dex-entry]>span:first-child{width:72px;height:72px}${RF_H} [data-dex-entry].mh-mb-card::before{width:68px;height:68px;margin-left:-34px}${RF_H} [data-mb-entry] .mhp-tile.small.wood{gap:5px;padding-inline:4px}.mhrc-seal{width:30px;height:30px}.mhrc-seal>.mh-mark{width:18px;height:18px}${RF_H} [data-dex-entry] [data-monster-type]{gap:1px;padding:0;letter-spacing:-.06em}${RF_H} [data-dex-entry]>[data-monster-type-badge]{flex-wrap:nowrap}${RF_H} [data-mb-entry] .mhp-tile.small.wood b{font-size:12px;letter-spacing:-.04em}}
${rfLand(`R [data-mb-hero].mh-refresh-facility-art{position:absolute!important;z-index:-1;left:0;bottom:0;width:36.5%!important;max-width:none;height:50%!important;margin:0;border-radius:0 14px 0 0;box-shadow:0 0 0 2px #e0ad45}R [data-mb-hero] .mh-refresh-facility-front>p{display:none}R [data-mb-entry] .mhp-row{margin-bottom:6px}R [data-mb-entry] .mhp-tile.big{min-height:78px;padding:3px 6px}R [data-mb-entry] .mhp-tile.big b{font-size:15px}R [data-mb-entry] .mhp-tile.big small{display:none}R .mhrc-trio>i{width:38px;height:38px}R .mhrc-trio>i:first-child{width:46px;height:46px}R .mhrc-rowmons{grid-template-columns:repeat(8,1fr)}R [data-mb-entry] .mhp-tile.small.wood{min-height:44px}R .mhrc-seal{width:32px;height:32px}R [data-mb-entry] .mhrc-shelf>.mhp-tile.navy{min-height:46px}R [data-mb-entry] .mhrc-shelf small{display:none}
R [data-dex-entry]>span:first-child{width:78px;height:78px}R [data-dex-entry].mh-mb-card::before{width:74px;height:74px;margin-left:-37px;top:4px}
R [data-mb-team]:not([data-mb-team="assist"])>button{width:42px;height:42px}R [data-mb-pasture]{height:60px;margin-bottom:9px;padding:6px 8px 4px;grid-template-rows:minmax(0,1fr)}R [data-mb-pasture]>*{aspect-ratio:auto;min-height:0}R [data-mb-pasture]>.mh-mb-slot{height:100%}R [data-mb-hero].mh-refresh-facility-art:not([data-amgr-band]~*){height:60%!important}R [data-mb-list="pasture"] .mh-mb-card>div:has(>.text-emerald-200){top:60px}R [data-mb-list="assist"]{grid-template-columns:repeat(3,minmax(0,1fr))}R [data-mb-list="assist"] .mh-mb-art-l{height:92px!important}
R [data-dex-skill-stage]>.mh-screen-head.mh-screen-head{margin:-8px -16px 0 0;padding-inline:8px}R [data-dex-art]{height:210px!important}R [data-dex-stage]{height:236px}R [data-soul-points]>.mhrc-stand{width:60px;height:60px}R [data-soul-points]{grid-template-columns:62px 1.35fr 1fr 1fr;margin-bottom:5px}R [data-soul-points]>div,R [data-soul-points]>div:nth-child(2){padding-block:3px}R [data-soul-trait-party-preview-empty],R [data-soul-trait-locked]{margin-bottom:5px;padding-block:3px}R [data-soul-trait-screen]>.mh-screen-footer>div{flex-direction:column;align-items:stretch;gap:2px}R [data-soul-trait-screen]>.mh-screen-footer>div>div{display:flex;justify-content:space-between;padding:0 2px}R [data-rfc-teach]{display:grid;max-width:560px;grid-template-columns:140px minmax(0,1fr);align-items:center}R [data-rfc-teach]>div:first-child{grid-row:1/4}R [data-rfc-window]{max-width:680px}R [data-rfc-window]>div:first-child{grid-template-columns:128px minmax(0,1fr) minmax(0,1fr)}R [data-rfc-window]>div:first-child>div:first-child{grid-row:1/6}R [data-rfc-window]>div:first-child>div:last-child>*{grid-column:2}R [data-rfc-window]>div:first-child>div:last-child>:nth-child(2){grid-column:3;grid-row:1;margin-top:38px}R [data-rfc-window]>div:first-child>[class]>[data-power-breakdown]{grid-column:2/-1;grid-row:7}R [data-rfc-window]>div:first-child>div:last-child>[data-masu-lock-row]{grid-column:3;grid-row:2/6;align-self:center}R [data-rfc-window] [data-growth-stat-list]{grid-template-columns:repeat(4,minmax(0,1fr))}`)}
/* 縦横ボタンで回した横: 場所の札が列の終わりへ落ちていたので、端末を横にした時と同じ場所(見出しの下)へ */
${RF_H} [data-mh-view-rotation="true"] ${RF_SHELL}>.mhp-hero.band:has(.mhp-hero-plate){grid-row-end:auto!important;align-self:auto!important}
/* 縦横ボタンで回した横だけ(端末を横にした時の media が効かない所): 図鑑の詳細は、絵と記録を左右に */
${RF_H} [data-mh-view-rotation="true"] [data-dex-body]{flex-direction:row;align-items:center;gap:8px}
${RF_H} [data-mh-view-rotation="true"] [data-dex-body]>[data-dex-stage]{width:46%;height:236px}
${RF_H} [data-mh-view-rotation="true"] [data-dex-body]>:has(>.mhrc-dexcard){align-self:stretch;min-width:0;padding:4px 0}
${RF_H} [data-mh-view-rotation="true"] [data-dex-skill-stage]>.mh-screen-head.mh-screen-head{margin:-8px -16px 4px}
`;
