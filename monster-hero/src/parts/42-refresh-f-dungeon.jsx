// 全画面の一新 F組: ビートダンジョンの3つの場面(門・階の地図・ボスの階)。2026-12-23 総点検「門や札の中が空・ボスの階に番人の絵が無い」→ 社長「この形で進める」・番人は5体で決まり・奥の部屋の背景は先に見せてよい
//   考え: 石の地下迷宮。門の奥に、潜る部屋が見える。階の地図は、下へ続く階段で部屋をつなぐ断面図。ボスの階は、番人が主役の大きな部屋。
//   絵は全部ゲームにある物(部屋 = お話の背景・番人 = 仲間モンスターの立ち絵)。門と階段は線で描く(絵は足していない)。
//   遊び方・保存・点・押す所は変えない。80-screen-rhythm-dungeon.jsx が、公開の印の内側でだけ呼ぶ
const RFD_ROOMS = Object.freeze({
  beginner: { bg: 'images/story-bg/bq_castle_cellar.webp', pos: '50% 62%', glow: '#ffb45c', tint: '#5a3d8a', guard: 'golem.png', name: 'ゴーレム', gs: 1 },
  middle: { bg: 'images/story-bg/bq_whisper_cave.webp', pos: '50% 60%', glow: '#5fd8ff', tint: '#4a4aa8', guard: 'durahan.png', name: 'デュラハン', gs: 1 },
  upper: { bg: 'images/story-bg/bq2_bg_undersea_passage.jpg', pos: '50% 58%', glow: '#7af0e0', tint: '#3d5aa0', guard: 'centaur.png', name: 'ケンタウロス', gs: 1.02 },
  hell: { bg: 'images/story-bg/desert_hall.jpg', pos: '50% 50%', glow: '#ff5c5c', tint: '#7a1230', guard: 'dragon.png', name: 'ドラゴン', gs: 0.99 },
  endless: { bg: 'images/story-bg/dark_void.jpg', pos: '50% 50%', glow: '#9a7bff', tint: '#6a5ad0', guard: 'iblis.png', name: 'イブリース', gs: 0.98 },
});
const rfdRoom = (course) => RFD_ROOMS[course] || RFD_ROOMS.middle;
const rfdBg = (course) => rfdRoom(course).bg;
const rfdGuard = (course) => `images/monsters/${rfdRoom(course).guard}`;
// 門の石(半円の石組み9つ + 左右の柱)。[形, 明るさの番号]
const RFD_ARCH = (() => { const cx = 120, cy = 98, r = 72, R = 98, n = 9, out = []; const p = (a, q) => `${(cx + Math.cos(a) * q).toFixed(1)} ${(cy + Math.sin(a) * q).toFixed(1)}`;
  for (let i = 0; i < n; i++) { const a = Math.PI * (1 + i / n), b = Math.PI * (1 + (i + 1) / n); out.push([`M${p(a, R)}A${R} ${R} 0 0 1 ${p(b, R)}L${p(b, r)}A${r} ${r} 0 0 0 ${p(a, r)}Z`, i % 3]); }
  for (let i = 0; i < 5; i++) { const y = cy + i * 28; out.push([`M${cx - R} ${y}H${cx - r}V${y + 28}H${cx - R}Z`, (i + 1) % 3], [`M${cx + r} ${y}H${cx + R}V${y + 28}H${cx + r}Z`, (i + 2) % 3]); }
  return out; })();
// 描く部品の数を減らすため、同じ色の石は1本の線にまとめる(見え方は同じ)
const RFD_STONES = [0, 1, 2].map((k) => RFD_ARCH.filter(([, n]) => n === k).map(([d]) => d).join('')), RFD_STONE_ALL = RFD_ARCH.map(([d]) => d).join('');
const RFD_BARS = [[60, 80, 100, 120, 140, 160, 180].map((x) => `M${x - 3} 10H${x + 3}V230L${x} 240L${x - 3} 230Z`).join(''), [44, 84, 124, 164, 204].map((y) => `M40 ${y}H200V${y + 6}H40Z`).join('')];
const RFD_HOLE = 'M48 238V98A72 72 0 0 1 192 98V238Z';
// 門。say があれば入口(助手が話す)、door なら「次の階の扉」(格子が下りたまま・ボスの階は番人の影)
const RefreshDungeonGate = ({ course, open = true, door = false, boss = false, mark, recTitle, rec, rec2 = null, say, face }) => { const r = rfdRoom(course), mk = mark || RHYTHM_DUNGEON_TIER_MARK[course] || {}, id = `rfd-${course}-${door ? 'd' : 'g'}`; return (
  <div className={`mhdg-gate rfd-gate${door ? ' door' : ''}${boss ? ' boss' : ''}`} data-c={course} data-open={open && !door ? '1' : '0'} style={{ '--glow': boss ? '#ff4a5e' : r.glow, '--tint': boss ? '#7a1230' : r.tint }}>
    <i className="rfd-torch l" aria-hidden="true"/><i className="rfd-torch r" aria-hidden="true"/>
    <svg className="rfd-arch" viewBox="0 -14 240 276" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs><clipPath id={`${id}-h`}><path d={RFD_HOLE}/></clipPath><clipPath id={`${id}-s`}><path d={RFD_STONE_ALL}/></clipPath>
        <radialGradient id={`${id}-i`} cx=".5" cy=".62" r=".75"><stop offset=".25" stopColor="#0000"/><stop offset="1" stopColor="#05020ff0"/></radialGradient>
        <linearGradient id={`${id}-p`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={boss ? '#ff4a5e' : r.glow} stopOpacity=".75"/><stop offset="1" stopColor={boss ? '#ff4a5e' : r.glow} stopOpacity="0"/></linearGradient></defs>
      <path className="ground" d="M-300 238H540V262H-300Z"/><path className="path" d="M48 238H192L236 262H4Z" fill={`url(#${id}-p)`}/>
      <g clipPath={`url(#${id}-h)`}><image href={rfdBg(course)} x="22" y="22" width="196" height="222" preserveAspectRatio="xMidYMid slice"/><rect className="tint" x="20" y="20" width="200" height="222"/>{boss && <image className="who" href={rfdGuard(course)} x="50" y="62" width="140" height="172" preserveAspectRatio="xMidYMax meet"/>}<rect x="20" y="20" width="200" height="222" fill={`url(#${id}-i)`}/>
        <g className="bars">{RFD_BARS.map((d, n) => <path key={n} d={d}/>)}</g></g>
      {RFD_STONES.map((d, k) => <path key={k} className={`st s${k}`} d={d}/>)}
      <g clipPath={`url(#${id}-s)`} className="skin">{[0, 1].map((n) => <image key={n} href="images/home-refresh/ui/stone.webp" x="0" y={n * 240 - 4} width="240" height="240"/>)}</g>
      <path className="rim" d="M48 238V98A72 72 0 0 1 192 98V238"/>
      <circle cx="120" cy="12" r="25.500" fill="#e0ad45"/><image href="images/home-refresh/ui/disc-face.webp" x="96" y="-12" width="48" height="48"/><circle cx="120" cy="12" r="14.500" fill="#140b2eb0"/><text x="120" y="19.500" style={{ fill: mk.c }}>{mk.t}</text>
    </svg>
    {rec && <div className="rfd-plaque"><small>{recTitle}</small><b>{rec}</b></div>}
    {rec2 && <div className="rfd-plaque r"><small>{rec2[0]}</small><b>{rec2[1]}</b></div>}
    {say && <div className="mhdg-say">{jaWrap(say)}</div>}{say && face ? <img className="mhdg-face" src={face} alt=""/> : null}
  </div>); };
// 階の地図(断面図)。rows = [{ f, state: 'done'|'now'|'next', boss, jacket, text, sub }]
const RefreshDungeonMap = ({ course, rows, face }) => { const box = React.useRef(null), now = (rows.find((r) => r.state === 'now') || {}).f;
  React.useLayoutEffect(() => { const b = box.current; if (!b) return undefined; const go = () => { const e = b.querySelector('.rfd-fl.now'); if (e) b.scrollTop = Math.max(0, e.offsetTop - (b.clientHeight - e.offsetHeight) / 2); }; go();
    if (typeof ResizeObserver !== 'function') return undefined; const ro = new ResizeObserver(go); ro.observe(b); return () => ro.disconnect(); }, [now, rows.length]);
  return <ol ref={box} className="rfd-map" style={{ '--glow': rfdRoom(course).glow, '--tint': rfdRoom(course).tint, '--room': `url('${rfdBg(course)}')` }} data-n={rows.length}>
  {rows.map((r, i) => <li key={r.f} className={`rfd-fl ${r.state}${r.boss ? ' boss' : ''}`} data-side={i % 2 ? 'r' : 'l'} style={{ '--py': `${(i * 37) % 100}%` }}>
    <i className="stair" aria-hidden="true"/>
    <div className="room"><span className="no"><small>B</small>{r.f}</span>
      {r.jacket ? <img className="jk" src={r.jacket} alt=""/> : null}
      <span className="tx"><b>{r.text}</b>{r.sub && <small>{r.sub}</small>}</span>
      {r.boss ? <img className="gd" src={rfdGuard(course)} alt=""/> : r.state === 'done' ? null : <i className="door" aria-hidden="true"/>}
      {r.state === 'now' && face ? <img className="me" src={face} alt=""/> : null}</div>
  </li>)}</ol>; };
// ボスの階。番人が主役。体力は「この点数で撃破」の数。rules = [['番人', '', '番人が呪いを1つかけてくる'], ['呪い', '重い一打', 'ライフの減りが 1.5 倍']]
const RefreshDungeonBoss = ({ course, jacket, title, diff, name = '', hp = 0, rules = [], children }) => <div className="rfd-boss" style={{ '--glow': rfdRoom(course).glow, '--gs': rfdRoom(course).gs }}>
  <div className="rfd-foe" aria-hidden="true"><i className="aura"/><img src={rfdGuard(course)} alt=""/><i className="foot"/></div>
  <div className="rfd-info">
    <div className="rfd-hp"><span><em>番人</em><b>{name || rfdRoom(course).name}</b></span><i><i/></i>{hp > 0 && <small><b>{hp.toLocaleString()}</b>点で撃破</small>}</div>
    <div className="rfd-song"><img src={jacket} alt=""/><div><b>{title}</b><span>{diff}</span></div></div>
    {rules.length > 0 && <div className="rfd-rules">{rules.map(([k, n, d]) => <p key={k} data-k={k}><em>{k}</em><span>{n && <b>{n}</b>}{jaWrap(d)}</span></p>)}</div>}{children}
  </div>
</div>;
const refreshDungeonCss = () => { const D = `${RFB_H}[data-mh-refresh] .mhdg`, F = `${D} .rfd-fl`, B = `${D} .rfd-boss`, DISC = "url('images/home-refresh/ui/disc-face.webp')";
  const BRICK = refreshBeatSvg("<svg xmlns='http://www.w3.org/2000/svg' width='84' height='72'><path d='M0 1H84M0 37H84M1 0V36M43 36V72' stroke='#06030f' stroke-width='2.4' fill='none'/><path d='M3 3.500H84M45 39.500H84M0 39.500H41' stroke='#ffffff1c' stroke-width='1.200' fill='none'/></svg>");
  const RUNG = refreshBeatSvg("<svg xmlns='http://www.w3.org/2000/svg' width='30' height='16'><path d='M5 0V16M25 0V16' stroke='#0a0618' stroke-width='7'/><path d='M5 0V16M25 0V16' stroke='#b87c26' stroke-width='4'/><path d='M4 0V16M24 0V16' stroke='#f0c56a' stroke-width='1.200'/><path d='M5 8H25' stroke='#0a0618' stroke-width='7'/><path d='M5 8H25' stroke='#dda541' stroke-width='3.600'/></svg>");
  const tag = (t) => Object.entries(RHYTHM_DUNGEON_TIER_MARK).map(([id, m]) => `${D} .mhdg-tier[data-rhythm-dungeon-course=${id}]${t(m)}`).join('');
  const L = (css, root) => css.replace(/\bL /g, `${root} `).replace(/\bL\[/g, `${root}[`), ROT = `${RFB_H}[data-mh-refresh] [data-mh-view-rotation="true"] .mhdg`;
  const land = (css) => `@media(orientation:landscape){${L(css, D)}}${L(css, ROT)}`;
  // いちばん低い横(高さ340px以下)。端末は縦のまま🔄横に回した時は、端末の幅が画面の高さになる(前は本当の横だけに効いていて、🔄横の320幅でボスの札が帯に隠れ、吹き出しが言葉の途中で折れていた・2026-12-24)
  const landLow = (css) => `@media(orientation:landscape) and (max-height:340px){${L(css, D)}}@media(orientation:portrait) and (max-width:340px){${L(css, ROT)}}`;
  return `
${D}{background:${RFB_ST} 0 0/240px,#241b4c!important;color:#f6f0ff}${D}::before{content:"";position:absolute;inset:0;background:linear-gradient(#17103a99,#0a0720f2 70%);pointer-events:none}${D}>*{position:relative}
/* 右上に浮かせる「縦画面」のボタンは、上の決まりから外す(落とし物・結果の画面で、左上へはみ出していた) */
${D}>.mhdg-turnfloat{position:absolute}
${D} .mhdg-hd{z-index:3;padding:5px 10px 6px!important;background:${rfbStone('#352a63', 40, 10, '#ffffff14,#0000 40%,#0006')};border-bottom:3px solid #e0ad45;box-shadow:0 1px 0 #6b430f,0 4px 8px #0008}${D} .mhdg-body{padding-top:9px}
${D} .mhdg-h1{color:#ffe9b0!important;${RFB_CARVE}}
/* 入口の題は、ほかのビートの画面と同じく上の帯に置く */
${D}[data-rhythm-dungeon^=entry] .mhdg-body .mhdg-h1{display:none}${D}[data-rhythm-dungeon^=entry] .mhdg-hd>.mhdg-h1{margin:0 auto 0 14px;font-size:22px;line-height:26px}
/* 門 */
${D} .rfd-gate{border:0!important;border-radius:0!important;clip-path:${rfbCut(11)};background:radial-gradient(70% 62% at 50% 58%,#0000 45%,#05020fcc),linear-gradient(#0a051c00 55%,#0a051cb0),${BRICK} 50% 100%/84px 72px,${RFB_ST} 0 0/240px,linear-gradient(#473a7c,#1e1744)!important;box-shadow:inset 0 0 0 2px #e0ad45}
${D} .rfd-arch{position:absolute;left:0;bottom:0;width:100%;height:calc(100% - 4px);overflow:visible}${D} .rfd-arch .st{stroke:#0b0619;stroke-width:2.6;stroke-linejoin:round}${D} .rfd-arch .s0{fill:#9486cf}${D} .rfd-arch .s1{fill:#7a6cb8}${D} .rfd-arch .s2{fill:#63569f}
${D} .rfd-arch .skin{opacity:.62;mix-blend-mode:multiply;pointer-events:none}${D} .rfd-arch .rim{fill:none;stroke:var(--glow);stroke-width:2.4;opacity:.75}${D} .rfd-arch .path{opacity:.9}
${D} .rfd-arch .tint{fill:var(--tint);opacity:.5;mix-blend-mode:multiply}${D} .rfd-arch .ground{fill:#0d0822}${D} .rfd-arch .bars path{fill:#5a4f8e;stroke:#07040f;stroke-width:1.6}${D} .rfd-arch .bars{transform:translateY(-206px)}${D} .rfd-gate[data-open="0"] .bars{transform:none}
${D} .rfd-arch .who{filter:brightness(0) drop-shadow(0 0 3px #ff5c78) drop-shadow(0 0 14px #ff2f4f)}
${D} .rfd-arch text{font-size:21px;font-weight:900;text-anchor:middle;fill:#fff;stroke:#140a24;stroke-width:5px;paint-order:stroke}${D} .rfd-gate.door .rfd-arch text{font-size:17px;font-style:italic}
${D} .rfd-torch{position:absolute;z-index:1;top:38%;width:16px;height:62px}${D} .rfd-torch.l{left:7%}${D} .rfd-torch.r{right:7%}
${D} .rfd-torch::before{content:"";position:absolute;left:-7px;top:-6px;width:30px;height:42px;border-radius:50% 50% 48% 48%/68% 68% 34% 34%;background:radial-gradient(60% 52% at 50% 70%,#fffbe0 0 26%,#ffd65c 50%,#ff8f2e 78%,#ff5a1a 100%);box-shadow:0 0 44px 22px #ff9a3c66,0 -4px 10px #ffb347}
${D} .rfd-torch::after{content:"";position:absolute;left:-3px;top:32px;width:22px;height:30px;background:linear-gradient(90deg,#8a5a18,#f4d27c 45%,#6b430f);clip-path:polygon(0 0,100% 0,82% 26%,62% 30%,60% 100%,40% 100%,38% 30%,18% 26%)}
${D} .rfd-plaque{position:absolute;z-index:2;left:12px;top:12px;padding:4px 12px 5px;background:#120b2ae8;box-shadow:inset 0 0 0 1.5px #a98235;clip-path:${rfbCut(7)}}${D} .rfd-plaque.r{left:auto;right:12px;text-align:right}${D} .rfd-plaque small{display:block;font-size:10px;font-weight:700;color:#d9d0f6}${D} .rfd-plaque b{display:block;font-size:21px;font-weight:900;font-style:italic;line-height:1.15;color:#ffe9b0}
${D} .rfd-gate .mhdg-say{z-index:2;border:0;border-radius:0;padding:7px 12px 8px;background:#140c2ef2;box-shadow:inset 0 0 0 1.5px #f472b6;clip-path:${rfbCut(7)};font-size:12px;word-break:keep-all;overflow-wrap:anywhere;text-wrap:balance}${D} .rfd-gate .mhdg-face{z-index:2;width:60px;height:60px;box-shadow:0 3px 8px #000a}
/* 段の札 */
${D} .mhdg-tiers{gap:7px!important}${D} .mhdg-tiers .mhdg-tier{position:relative;min-height:50px;padding:2px 12px 5px 56px!important;${rfbPlate('#3d3272', 60, 20, 'iron')}}
${D} .mhdg-tiers .mhdg-tier::before{position:absolute;left:10px;top:50%;width:36px;height:36px;margin-top:-20px;border-radius:50%;font-size:17px;font-weight:900;line-height:36px;text-align:center;color:var(--mc);-webkit-text-stroke:3px #140a24;paint-order:stroke fill;background:radial-gradient(circle,#140b2eb8 0 58%,#140b2e00 62%),${DISC} 50%/104%;box-shadow:0 0 0 1.5px #e0ad45,0 2px 3px #000a}${tag((m) => `::before{content:"${m.t}"}`)}
${D} .mhdg-tiers .mhdg-tier.on{${rfbPlate('#6d5cba', 150, 40, 'gold')}}${D} .mhdg-tiers .mhdg-tier:disabled{background:${rfbStone('#262140', 60, 20)}!important}${D} .mhdg-tiers .mhdg-tier:disabled::before{filter:grayscale(.8) brightness(.62)}
${D} .mhdg-tiers .mhdg-tier .nm b{font-size:15px!important;color:#fff!important;${RFB_CARVE}}${D} .mhdg-tiers .mhdg-tier:disabled .nm b{color:#b9b0d8!important}${D} .mhdg-tiers .mhdg-tier .nm small{color:#d9d0f6!important}${D} .mhdg-tiers .mhdg-tier:disabled .nm small{color:#ffd98a!important}${D} .mhdg-tier .fl2{color:#ffe9b0!important;${RFB_CARVE}}${D} .mhdg-tiers .mhdg-tier:disabled .fl2{color:#a79bd0!important}
${D} .mhdg-tiers .mhdg-tier .left i{width:12px!important;height:12px!important;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#ffd257 45%,#c97d12)!important;box-shadow:0 0 0 1.5px #05030c,0 0 7px #ffb52e!important}${D} .mhdg-tiers .mhdg-tier .left i.off,${D} .mhdg-tiers .mhdg-tier:disabled .left i{background:#160f2e!important;box-shadow:inset 0 1px 3px #000,0 0 0 1.5px #05030c,0 1px 0 1.5px #ffffff26!important}
/* 上の札(ライフ・次の階) */
${D} .mhdg-hero{border:0!important;border-radius:0!important;padding:7px 13px 10px!important;${rfbPlate('#5c2348', 150, 40, 'gold')}}${D} .mhdg-hero small{color:#ffd9ea!important}${D} .mhdg-bar{height:13px;border:0;border-radius:0;background:#140a1f;box-shadow:inset 0 0 0 1.5px #0008}${D} .mhdg-hero .mhdg-bar i{background:linear-gradient(#ffb1d3,#f0528f 45%,#c02a68)}
${D} .rfd-next{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;flex:none;width:96px;color:#efe8ff}${D} .rfd-next>i{display:grid;place-items:center;width:62px;height:62px;border-radius:50%;font-style:italic;font-weight:900;font-size:24px;color:#fff;-webkit-text-stroke:4px #140a24;paint-order:stroke fill;background:radial-gradient(circle,#140b2e99 0 56%,#140b2e00 60%),${DISC} 50%/104%;box-shadow:0 0 0 1.5px #e0ad45,0 3px 6px #000a}${D} .rfd-next>small{font-size:10px;font-weight:900}${D} .rfd-gate.door{display:none}
${D}[data-rhythm-dungeon=map] .mhdg-boons{flex:none;min-height:36px;padding:3px 10px 4px;color:#d9d0f6;background:#0d081fb8;box-shadow:inset 0 0 0 1px #4f4386;clip-path:${rfbCut(6)}}
/* 階の地図(断面図)。残りの高さいっぱいに部屋を積む */
${D}[data-rhythm-dungeon=map] .mhdg-body>.mhdg-col:last-child{flex:1 1 0;min-height:0}@media(orientation:portrait){${RFB_H}[data-mh-refresh] [data-mh-view-rotation="false"] .mhdg[data-rhythm-dungeon=map] .mhdg-body>.mhdg-col:first-child{flex:none}}
${D} .mhdg-sty{flex:none;border:0!important;border-radius:0!important;padding:6px 12px 8px!important;background:#140c2ef2!important;box-shadow:inset 0 0 0 1.5px #f472b6;clip-path:${rfbCut(8)}}
${D} .rfd-map{position:relative;flex:1 1 0;min-height:112px;display:flex;flex-direction:column;margin:0;padding:2px 0 4px;list-style:none;overflow:auto;scrollbar-width:none}
${F}{position:relative;flex:1 1 0;min-height:58px;max-height:190px;display:flex;padding-bottom:16px;container-type:size}${F}.boss{flex-grow:1.25;max-height:230px}${F}:last-child{padding-bottom:8px}${F}[data-side=l]{padding-right:13%}${F}[data-side=r]{padding-left:13%}
${F} .stair{position:absolute;bottom:-34%;top:36%;width:30px;z-index:0;background:${RUNG} 0 0/30px 16px repeat-y}${F}[data-side=l] .stair{right:2.5%}${F}[data-side=r] .stair{left:2.5%}${F}.next .stair{filter:grayscale(.6) brightness(.5)}${F}:last-child .stair{display:none}
${F} .room{position:relative;z-index:1;flex:1;min-width:0;display:flex;align-items:flex-end;gap:12px;padding:8px 14px 14px 12px;overflow:hidden;clip-path:${rfbCut(10)};background:linear-gradient(#0b062000 40%,#0b0620d9),linear-gradient(90deg,#0b0620d9 0,#0b062066 40%,#0b062000 66%),var(--room) 50% var(--py)/cover;box-shadow:inset 0 0 0 2.5px #7d70b4,inset 0 -7px 0 #150e35,inset 0 0 26px #000c}
${F}.done .room{filter:saturate(.7) brightness(.86)}${F}.next .room{background:linear-gradient(#0b0620c4,#0b0620ec),var(--room) 50% var(--py)/cover;box-shadow:inset 0 0 0 2.5px #4a3f78,inset 0 -7px 0 #100a2a,inset 0 0 26px #000c}
${F}.now .room{box-shadow:inset 0 0 0 3px #ffd65c,inset 0 -8px 0 #a86f1c,inset 0 0 30px 2px color-mix(in srgb,var(--glow) 55%,#0000)}
${F}.boss .room{background:linear-gradient(#2a061400 34%,#2a0614e6),linear-gradient(90deg,#1a0514e6 0,#5a0c24b0 46%,#8a142e80),var(--room) 50% var(--py)/cover;box-shadow:inset 0 0 0 3px #d8415c,inset 0 -8px 0 #5a0f22,inset 0 0 40px 6px #ff2f4f55}${F}.boss.now .room{box-shadow:inset 0 0 0 3px #ffd65c,inset 0 -8px 0 #a86f1c,inset 0 0 44px 8px #ff2f4f88}
${F} .no{flex:none;display:flex;align-items:baseline;justify-content:center;width:46px;height:46px;border-radius:50%;font-size:22px;font-weight:900;font-style:italic;line-height:45px;color:#fff;-webkit-text-stroke:4px #140a24;paint-order:stroke fill;background:radial-gradient(circle,#140b2e99 0 56%,#140b2e00 60%),${DISC} 50%/104%;box-shadow:0 0 0 1.5px #e0ad45,0 2px 4px #000b}${F} .no small{font-size:.62em}${F}.next .no{filter:grayscale(.7) brightness(.72)}
${F} .jk{flex:none;height:min(66cqh,92px);max-height:100%;aspect-ratio:1;object-fit:cover;box-shadow:0 0 0 2px #05030c,0 0 0 3.5px #8d80c4}
${F} .door{position:absolute;right:9%;bottom:8px;height:min(78cqh,118px);max-height:calc(100% - 10px);aspect-ratio:.76;border-radius:50% 50% 0 0/38% 38% 0 0;background:linear-gradient(90deg,#0000 48.5%,#07040f 48.5% 51.5%,#0000 51.5%),repeating-linear-gradient(90deg,#0003 0 2px,#0000 2px 12px),linear-gradient(#7a6cc0,#3a3068);box-shadow:inset 0 0 0 4px #241a4c,0 0 0 4px #8a7dc4,0 0 0 6px #0a0618,0 0 22px 6px color-mix(in srgb,var(--glow) 45%,#0000)}${F} .door::after{content:"?";position:absolute;inset:16% 0 auto;font-size:30px;font-weight:900;font-style:normal;text-align:center;color:#ffe9b0;-webkit-text-stroke:6px #1a1238;paint-order:stroke fill}${F}.next .door{filter:saturate(.7) brightness(.5)}
${F} .gd{position:absolute;right:5%;bottom:6px;height:114%;max-width:48%;object-fit:contain;object-position:50% 100%;filter:brightness(0) drop-shadow(0 0 2px #ff5c78) drop-shadow(0 0 12px #ff2f4f)}
${F} .tx{position:relative;min-width:0;flex:1;line-height:1.25;padding-bottom:3px}${F} .tx b{display:block;font-size:17px;font-weight:900;color:#fff;text-shadow:0 0 6px #000,0 1px 2px #000}${F} .tx small{display:block;margin-top:1px;font-size:11px;font-weight:700;color:#e4dcff;text-shadow:0 0 5px #000}${F}.next .tx b{color:#b9aede;font-size:14px}${F}.now .tx b{font-size:20px;color:#fff3c4}${F}.boss .tx b{font-size:20px;color:#ffd0d8}
${F} .me{position:absolute;right:calc(9% + min(66cqh,98px));bottom:16px;width:min(56cqh,56px);aspect-ratio:1;border-radius:50%;object-fit:cover;border:2.5px solid #f472b6;background:#1e1b4b;box-shadow:0 0 0 2px #05030c,0 3px 8px #000}${F}.boss .me{right:auto;left:12px;top:10px;bottom:auto}
@container(max-height:74px){${F} .tx{display:flex;align-items:baseline;gap:9px;white-space:nowrap}${F} .tx small{margin:0;overflow:hidden;text-overflow:ellipsis}${F}.boss .tx small{display:none}}
@container(max-height:62px){${F} .door{height:44px;bottom:6px}${F} .door::after{font-size:22px;inset:10% 0 auto}${F} .gd{height:104%}}
@container(max-height:124px){${F}.boss .me{left:auto;right:calc(9% + min(72cqh,104px));top:calc(50% - 26px);width:36px}}
@container(max-height:92px){${F} .room{align-items:center;padding-block:4px 9px}${F} .tx{padding:0}${F}.now .tx b,${F}.boss .tx b{font-size:17px}${F} .no{width:36px;height:36px;font-size:17px;line-height:35px}${F} .me{width:34px;bottom:auto;top:calc(50% - 20px)}${F}.boss .me{left:auto;right:25%;top:calc(50% - 20px)}}
/* ボスの階 */
${D}[data-rfd-boss]::before{background:linear-gradient(#1a0514a0 0,#1a051430 26%,#0d0418c9 62%,#0a0314 84%),var(--room) 50% 40%/cover!important}
${B}{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;padding:0 14px 4px}
${B} .rfd-foe{position:relative;flex:1 1 0;min-height:120px;display:flex;align-items:flex-end;justify-content:center}${B} .rfd-foe img{position:absolute;bottom:-6px;left:50%;height:calc(100%*var(--gs,1));max-width:none;transform:translateX(-50%);object-fit:contain;filter:drop-shadow(0 0 3px #ffb9c4) drop-shadow(0 0 20px #ff2f4fb0) contrast(1.05)}
${B} .aura{position:absolute;left:50%;top:50%;width:560px;height:560px;margin:-280px 0 0 -280px;border-radius:50%;background:repeating-conic-gradient(from 4deg,#ff3a5a70 0 6deg,#0000 6deg 18deg,#ff8f5c4d 18deg 22deg,#0000 22deg 36deg);-webkit-mask:radial-gradient(closest-side,#000 22%,#000a 48%,#0000);mask:radial-gradient(closest-side,#000 22%,#000a 48%,#0000)}
${B} .foot{position:absolute;left:50%;bottom:-16px;width:76%;height:44px;margin-left:-38%;border-radius:50%;background:radial-gradient(closest-side,#000d,#0000)}
${B} .rfd-info{position:relative;z-index:1;flex:none;display:flex;flex-direction:column;gap:9px}
${B} .rfd-hp{position:relative;flex:none;padding:6px 14px 11px;${rfbPlate('#6b1a33', 150, 40, 'gold')}}${B} .rfd-hp>span{display:flex;align-items:center;gap:8px}${B} .rfd-hp em{flex:none;padding:1px 9px 2px;font-size:11px;font-style:normal;font-weight:900;color:#3a0a16;background:#ffd65c;clip-path:${rfbCut(4)}}${B} .rfd-hp>span>b{font-size:18px;font-weight:900;color:#fff;${RFB_CARVE}}
${B} .rfd-hp>i{display:block;height:15px;margin-top:5px;padding:2px;background:#14050d;box-shadow:inset 0 0 0 1.5px #000a,0 1px 0 #ffffff26}${B} .rfd-hp>i>i{display:block;height:100%;background:linear-gradient(#ff9aa8,#ee2f4f 45%,#a5122c)}${B} .rfd-hp>small{position:absolute;right:16px;top:9px;font-size:11px;font-weight:900;color:#ffd9ea}${B} .rfd-hp>small>b{font-size:17px;color:#ffe9b0;margin-right:1px}
${B} .rfd-song{flex:none;display:flex;align-items:center;gap:13px;padding:8px 10px 12px;text-align:left;${rfbPlate('#3d3272', 60, 20, 'iron')}}${B} .rfd-song img{flex:none;width:84px!important;height:84px!important;border:0!important;border-radius:0!important;object-fit:cover;box-shadow:0 0 0 2px #05030c,0 0 0 4px #e0ad45}${B} .rfd-song b{display:block;font-size:17px;font-weight:900;line-height:1.3;color:#fff;${RFB_CARVE}}${B} .rfd-song span{display:inline-block;margin-top:5px;padding:2px 10px 3px;font-size:13px;font-weight:900;color:#ffe9b0;background:#120b2a;clip-path:${rfbCut(4)}}
${B} .rfd-rules{display:flex;flex-direction:column;gap:5px;padding:7px 10px 8px;background:#140810e0;box-shadow:inset 0 0 0 1px #7a2a3e;clip-path:${rfbCut(7)}}${B} .rfd-rules p{display:flex;align-items:center;gap:8px;margin:0;font-size:12px;font-weight:700;line-height:1.35;text-align:left;color:#ffd9ea}${B} .rfd-rules em{flex:none;min-width:38px;padding:1px 8px 2px;white-space:nowrap;font-size:11px;font-style:normal;font-weight:900;text-align:center;color:#3a0a16;background:#ffd65c;clip-path:${rfbCut(4)}}${B} .rfd-rules [data-k="呪い"] em{color:#fff;background:#b51c3e}${B} .rfd-rules b{margin-right:8px;font-size:13px;color:#fff}${B} .rfd-rules span{word-break:keep-all;overflow-wrap:anywhere}${D} .mhdg-sty .t{word-break:auto-phrase}
/* 横 */
${land(`L .mhdg-hd{padding:2px 10px 4px!important}L .mhdg-body{padding-top:7px}L .mhdg-tiers{gap:4px!important}L .mhdg-tiers .mhdg-tier.mhdg-tier{flex:1 1 0;min-height:40px;max-height:54px;padding-block:0 3px!important}L .mhdg-tiers .mhdg-tier::before{width:32px;height:32px;margin-top:-17px;font-size:15px;line-height:32px}L .mhdg-tiers .mhdg-tier .nm b{font-size:14px!important}L .rfd-torch{transform:scale(.8);top:34%}L .rfd-gate .mhdg-say{font-size:11px;padding:5px 8px 6px;letter-spacing:-.05em}
L[data-rhythm-dungeon=map] .mhdg-col:first-child{display:flex;flex-direction:column}L .rfd-next{display:none}L .rfd-gate.door{display:block;flex:1 1 0;min-height:96px;margin-bottom:8px}L .rfd-gate.door .rfd-torch{top:46%}
L .rfd-boss{display:contents}L .rfd-foe{grid-column:1;grid-row:2/4;min-height:0;margin:0 0 10px 12px}L .rfd-info{grid-column:2;grid-row:2;align-self:center;min-height:0;padding:6px 14px 0 0;gap:7px}L .rfd-song img{width:62px!important;height:62px!important}L .rfd-song{padding:6px 10px 10px}L .aura{width:460px;height:460px;margin:-230px 0 0 -230px}`)}
/* 小さい縦(320×568): 札を詰めて、門の奥まで見せる */
@media(orientation:portrait) and (max-width:359px){${D} .mhdg-hd{gap:4px!important}${D}[data-rhythm-dungeon^=entry] .mhdg-hd>.mhdg-h1{margin:0 auto;font-size:17px;letter-spacing:-.08em}${D} .mhdg-hd .mhdg-back{padding-inline:9px!important;letter-spacing:-.06em}}
@media(orientation:portrait) and (max-height:620px){${D} .rfd-map{min-height:62px}${D}[data-rhythm-dungeon=map] .mhdg-boons{gap:3px;min-height:32px;padding-block:2px 3px}${D}[data-rhythm-dungeon=map] .mhdg-boon{height:22px;min-width:0;padding:0 5px;border-radius:6px}${D} .mhdg-tiers{gap:4px!important}${D} .mhdg-tiers .mhdg-tier.mhdg-tier{min-height:43px;max-height:43px;padding:0 9px 3px 48px!important}${D} .mhdg-tiers .mhdg-tier::before{left:8px;width:32px;height:32px;margin-top:-17px;font-size:15px;line-height:32px}${D} .mhdg-tiers .mhdg-tier .nm b{font-size:14px!important;line-height:1.2}${D} .mhdg-tiers .mhdg-tier .nm small{font-size:10px!important;line-height:1.2;letter-spacing:-.05em}
${D}[data-rhythm-dungeon^=entry] .mhdg-note{font-size:10px!important;letter-spacing:-.04em;white-space:nowrap;margin:0!important}${D} .rfd-gate{min-height:146px!important}${D} .rfd-gate .rfd-torch{top:40%;transform:scale(.72);transform-origin:50% 0}${D} .rfd-gate .mhdg-face{width:48px;height:48px}${D} .rfd-gate .mhdg-say{font-size:11px;padding:5px 9px 6px}${D} .rfd-plaque{left:8px;top:8px;padding:3px 9px 4px}${D} .rfd-plaque b{font-size:17px}${D} .mhdg-body{gap:7px;padding-top:7px}}
${landLow(`L .mhdg-tiers .mhdg-tier.mhdg-tier{min-height:0;max-height:none;flex:1 1 0;padding:0 8px 2px 44px!important}L .mhdg-tiers .mhdg-tier::before{left:8px;width:27px;height:27px;margin-top:-14px;font-size:13px;line-height:27px}L .mhdg-tiers .mhdg-tier .nm{display:flex!important;align-items:baseline;gap:7px}L .mhdg-tiers .mhdg-tier .nm b{font-size:13px!important}L .mhdg-tiers .mhdg-tier .nm small{font-size:10px!important;letter-spacing:-.06em}L .mhdg-tiers .mhdg-tier .deep small{display:none!important}
L[data-rhythm-dungeon^=entry] .mhdg-note{display:none}L .rfd-plaque{left:7px;top:7px;padding:2px 8px 3px}L .rfd-plaque.r{left:auto}L .rfd-plaque b{font-size:15px}L .rfd-gate .mhdg-face{width:44px;height:44px}L .rfd-gate .mhdg-say{right:62px;max-width:calc(100% - 72px)}L[data-rhythm-dungeon=map] .mhdg-boons{min-height:30px;padding-block:1px}L .rfd-gate.door{min-height:0!important}L .rfd-info{gap:4px;padding-top:2px}L .rfd-boss .rfd-hp{padding:2px 12px 6px}L .rfd-boss .rfd-hp>span>b{font-size:15px}L .rfd-boss .rfd-hp>i{height:10px;margin-top:3px}L .rfd-boss .rfd-hp>small{top:5px}L .rfd-boss .rfd-song{padding:4px 10px 8px}L .rfd-boss .rfd-song img{width:40px!important;height:40px!important}L .rfd-boss .rfd-song b{font-size:15px;line-height:1.25}L .rfd-boss .rfd-song span{margin-top:2px;padding-block:1px 2px;font-size:12px}L .rfd-boss .rfd-rules{gap:3px;padding:5px 9px 6px}L .rfd-boss .rfd-rules p{font-size:11px;line-height:1.3}L .mhdg-inv .mhdg-it .nm{letter-spacing:-.08em}`)}
`; };
