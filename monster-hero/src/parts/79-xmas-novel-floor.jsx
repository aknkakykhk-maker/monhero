// ===== 事件簿の「館の間取り」(ペンション・シュプールの全体像・台帳 r1202-018) =====
//  プレイヤーの提案「屋敷の全体像とか見られるとイメージつきやすくなっていい」。起動画面の目次と、読む画面の≡から開く。
//  形は正史 docs/progress/event-xmas-2026/if-routes-r1126-115/CANON.md と台本の地の文(1-2-4・1-2-4b・1-1-10b・5-1-2b・6-1-4・6-1-4b ほか)に合わせる。
//  台本に無い向き・広さ・部屋割りは目安(画面の下にもそう書く)。台本で場所が決まったら、ここも直す。
//  ネタバレの線: その場所が出てくる場面を1行でも読むまでは「？」で伏せる(読んだ印は save.read の「場面ID:行ID」から数える)。
//   壁の中の通り道は第6章「音の軽い板」(C6-1)を読むまで描かない。屋根裏は第8章の屋根裏の場面を読むまで「？」。
//   通り道が2階のどの部屋に抜けるかは描かない(客室の並びの壁の裏、とだけ)。1回目の推理(C7-2)の前に答えが分かる図にしない。
//  2階の部屋割り(r1205 社長「全員の部屋ないよ」): 台本 1-2-8h「あつとソラシド、みゅあとももすけ、きゅうことえるびんが2人部屋。
//   ききは、階段のそばの小さな部屋」・1-2-8i ドラは1人部屋 が正本。第1章の到着(C1-2)で語られるので、そこを読めば全部出す(早い段階の事実)。
//   並びは台本の描写から: ドラの部屋は「廊下のいちばん奥」(10-Q1-20)・えるびんの部屋も「2階の廊下の奥」(10-1-1c3)・
//   開かずの部屋は「奥の開かずの部屋」(6-1-4)→ 大きな階段で上がった反対側を奥にし、つきあたりに開かずの部屋・その手前にドラ。
//   ききは大きな階段のそば。あつの部屋はみゅあの部屋の隣(10-Q1-3a)。主役は裏の階段の上から黒羽の扉を見張れる(C2 の分かれ道)ので、黒羽は裏の階段の向かい寄り。
//   きゅうこ・えるびんの部屋と白瀬の部屋は、通り道を描く北の並びに置かない(通り道がどの部屋に抜けるかを図で教えない線を守る)。
//   黒羽・白瀬の名前は、これまでどおりその部屋が出てくる場面まで「客室」。イチーカ・もちまるは館の人で、本編に寝る部屋の描写は無いので描かない。
//  保存は読むだけ(mh_xmas_novel_v1)。新しい保存キーは足さない。
const XMAS_NOVEL_FLOOR_SPOTS = Object.freeze({
  // 場所 → それが分かる場面(どれか1つの行を読めば開く)
  hall: ['C1-2', 'C1-3', 'C1-4', 'C1-6'],
  road: ['C1-1'],
  dining: ['C1-5', 'C3-5', 'C6-3'],
  kitchen: ['C1-2', 'C2-2', 'C4-3'],
  pantry: ['C2-2', 'C2-3', 'C4-3', 'C5-M'],
  backdoor: ['C2-3', 'C2-5', 'C3-4'],
  hall2: ['C1-M', 'C2-1', 'C3-M'],
  rooms: ['C1-2', 'C1-3', 'C1-4', 'C1-5', 'C1-6', 'C1-M'],
  kuroha: ['C1-M', 'C2-M', 'C2-4'],
  shirase: ['C4-M', 'C5-5'],
  locked: ['C1-4', 'C3-M', 'C4-1'],
  lockedIn: ['C4-1', 'C4-2'],
  field: ['C3-1', 'C3-2'],
  shed: ['C3-3', 'C5-1', 'C6-1', 'C6-8'],
  study: ['C5-1', 'C5-X'],
  mirror: ['C5-2', 'C5-4'],
  mirrorDoor: ['C5-4', 'C5-5'],
  passage: ['C6-1', 'C6-5', 'C6-6'],
  dora: ['C6-Z', 'C6-2'],
  kyuko: ['C6-9'],
  cliff: ['C6-8'],
  attic: ['C8-Z', 'C8-2', 'C8-R', 'C8-3'],
});
// 読んだ場面の集まり(読んだ印「C6-1:6-1-4」の前半)
const xmasNovelFloorScenes = (save) => {
  const out = new Set();
  const read = save && Array.isArray(save.read) ? save.read : [];
  read.forEach((k) => { const s = String(k || ''); const i = s.indexOf(':'); if (i > 0) out.add(s.slice(0, i)); });
  return out;
};
const xmasNovelFloorKnown = (save) => {
  const sc = xmasNovelFloorScenes(save);
  const k = {};
  Object.keys(XMAS_NOVEL_FLOOR_SPOTS).forEach((id) => { k[id] = XMAS_NOVEL_FLOOR_SPOTS[id].some((s) => sc.has(s)); });
  return k;
};
// 目次で押せるか(ホールのある第1章のはじめを読んでいれば)
const xmasNovelFloorOpen = (save) => { const k = xmasNovelFloorKnown(save); return !!(k.hall || k.road); };

// 部屋の箱。分からない間は点線と「？」
const XmasNovelFloorRoom = ({ x, y, w, h, on, label, sub, id, hideIfOff, vertical, vx = 0, small }) => {
  if (!on && hideIfOff) return null;
  const cx = x + w / 2 + (vertical ? vx : 0); const cy = y + h / 2;
  return (
    <g data-xmas-novel-floor-room={id} data-on={on ? '' : undefined}>
      <rect x={x} y={y} width={w} height={h} className={on ? 'rm' : 'rm off'} />
      {on
        ? (vertical
          ? <text x={cx} y={cy - ((label.length - 1) * 6.5)} className="lb" textAnchor="middle">{label.split('').map((ch, i) => <tspan key={i} x={cx} dy={i ? 13 : 0}>{ch}</tspan>)}</text>
          : <>
            {String(label).split('\n').map((ln, i, a) => <text key={i} x={cx} y={(sub ? cy - 2 : cy + 4) + (i - (a.length - 1) / 2) * (small ? 13 : 14)} className={small ? 'lb nm' : 'lb'} textAnchor="middle">{ln}</text>)}
            {sub && <text x={cx} y={cy + 11 + (String(label).split('\n').length - 1) * 7} className="sb" textAnchor="middle">{sub}</text>}
          </>)
        : <text x={cx} y={cy + 6} className="q" textAnchor="middle">？</text>}
    </g>
  );
};
// 階段の印(段の線)
const XmasNovelFloorStairs = ({ x, y, w, h, n = 5, horiz }) => (
  <g className="st">
    <rect x={x} y={y} width={w} height={h} />
    {Array.from({ length: n - 1 }, (_, i) => (horiz
      ? <line key={i} x1={x + ((i + 1) * w) / n} y1={y} x2={x + ((i + 1) * w) / n} y2={y + h} />
      : <line key={i} x1={x} y1={y + ((i + 1) * h) / n} x2={x + w} y2={y + ((i + 1) * h) / n} />))}
  </g>
);
// 通り道の分かれ口(赤い点と小さな字)
const XmasNovelFloorNode = ({ x, y, label, anchor = 'start', dx = 5, dy = 3 }) => (
  <g className="nd">
    <circle cx={x} cy={y} r="3.2" />
    {label && <text x={x + (anchor === 'end' ? -dx : dx)} y={y + dy} textAnchor={anchor}>{label}</text>}
  </g>
);

// 1階と外(上が裏手、下が玄関)
const XmasNovelFloorGround = ({ k }) => (
  <svg viewBox="0 0 340 352" className="mh-nvf-svg" data-xmas-novel-floor-svg="1f" role="img" aria-label="1階と外の間取り">
    {/* 外: 裏手の雪原・崖・薪小屋 */}
    <rect x="0" y="0" width="340" height="74" className="snow" />
    {k.field ? <text x="170" y="20" className="out" textAnchor="middle">雪原(裏手)</text> : <text x="170" y="20" className="q" textAnchor="middle">？</text>}
    {k.cliff
      ? <g data-xmas-novel-floor-room="cliff" data-on=""><path d="M6 30 L40 30 L46 38 L56 34 L64 44 L60 58 L6 58 Z" className="cliff" /><text x="30" y="70" className="out" textAnchor="middle">崖</text></g>
      : <g data-xmas-novel-floor-room="cliff"><text x="30" y="48" className="q" textAnchor="middle">？</text></g>}
    <XmasNovelFloorRoom id="shed" x={262} y={20} w={58} h={34} on={k.shed} label="薪小屋" />
    {k.backdoor && k.field && k.cliff && <path d="M80 80 L80 56 L48 46" className="foot" />}
    {/* 家の外まわり */}
    <rect x="18" y="80" width="304" height="216" className="wall" />
    <XmasNovelFloorRoom id="pantry" x={18} y={80} w={52} h={58} on={k.pantry} label="食料庫" />
    <XmasNovelFloorRoom id="kitchen" x={70} y={80} w={80} h={58} on={k.kitchen} label="台所" />
    {k.kitchen && <><XmasNovelFloorStairs x={128} y={84} w={18} h={30} n={5} /><text x="137" y="126" className="sb" textAnchor="middle">裏の階段</text></>}
    {k.backdoor ? <g data-xmas-novel-floor-room="backdoor" data-on=""><rect x="72" y="76" width="16" height="8" className="door" /><text x="92" y="74" className="out">裏口</text></g> : null}
    <XmasNovelFloorRoom id="dining" x={18} y={138} w={132} h={158} on={k.dining} label="食堂" sub="窓が大きい" />
    {/* ホール: もみの木・暖炉・柱時計・大きな階段 */}
    <XmasNovelFloorRoom id="hall" x={150} y={80} w={100} h={176} on={k.hall} label="" />
    {k.hall && (
      <g>
        <text x="186" y="212" className="lb" textAnchor="middle">ホール</text>
        <path d="M180 150 L166 184 L194 184 Z M180 140 L170 164 L190 164 Z" className="tree" />
        <text x="180" y="196" className="sb" textAnchor="middle">もみの木</text>
        <XmasNovelFloorStairs x={220} y={86} w={26} h={52} n={6} />
        <text x="233" y="148" className="sb" textAnchor="middle">大きな階段</text>
        <rect x="172" y="83" width="12" height="16" className="clock" />
        <text x="178" y="110" className="sb" textAnchor="middle">柱時計</text>
        <rect x="242" y="176" width="8" height="26" className="fire" />
        <text x="238" y="214" className="sb" textAnchor="end">暖炉</text>
      </g>
    )}
    <XmasNovelFloorRoom id="hall-front" x={150} y={256} w={100} h={40} on={k.hall} label="玄関" />
    {k.hall && <rect x="186" y="292" width="28" height="8" className="door" />}
    <XmasNovelFloorRoom id="study" x={250} y={80} w={72} h={58} on={k.study} label="書斎" sub={k.passage ? '' : '本棚・窓'} />
    <XmasNovelFloorRoom id="mirror" x={250} y={138} w={72} h={158} on={k.mirror} label="鏡の廊下" vertical vx={14} />
    {k.mirror && <g className="mir">{[150, 176, 202, 228, 254, 280].map((y) => <line key={y} x1="318" y1={y} x2="318" y2={y + 16} />)}</g>}
    {/* 外: 玄関の脇の薪・ふもとへの山道 */}
    {k.hall && <g><rect x="222" y="300" width="22" height="10" className="wood" /><text x="248" y="309" className="out">薪の山</text></g>}
    {k.road ? <g data-xmas-novel-floor-room="road" data-on=""><path d="M200 300 C200 318 186 330 168 350" className="road" /><text x="160" y="336" className="out" textAnchor="end">ふもとへの山道</text></g> : null}
    {/* 壁の中の通り道(第6章を読んでから)。鏡の扉だけは第5章で分かる */}
    {k.mirrorDoor && !k.passage && <g data-xmas-novel-floor-passage="part"><path d="M256 232 L256 210" className="pass" /><XmasNovelFloorNode x={256} y={232} label="鏡の扉" /><text x="262" y="208" className="qs">？</text></g>}
    {k.passage && (
      <g data-xmas-novel-floor-passage="">
        <path d="M250 190 L256 190 L256 232 M256 190 L256 128 L280 128 M256 128 L256 76 L290 54" className="pass" />
        <XmasNovelFloorNode x={250} y={190} label="暖炉わきの板" anchor="end" dx={2} dy={-18} />
        <XmasNovelFloorNode x={256} y={232} label="鏡の扉" />
        <XmasNovelFloorNode x={280} y={128} label="本棚の裏" />
        <XmasNovelFloorNode x={290} y={54} label="床下" anchor="end" dx={5} dy={12} />
        <path d="M256 160 l-4 6 h8 z" className="up" /><text x="262" y="166" className="ps">はしご(上へ)</text>
      </g>
    )}
  </svg>
);

// 2階(大きな階段と裏の階段が上がってくる。つきあたりに開かずの部屋)
const XmasNovelFloorUpper = ({ k }) => (
  <svg viewBox="0 0 340 196" className="mh-nvf-svg" data-xmas-novel-floor-svg="2f" role="img" aria-label="2階の間取り">
    <rect x="18" y="14" width="304" height="168" className="wall" />
    {/* 廊下(右の大きな階段から上がって、左が奥) */}
    <rect x="74" y="78" width="248" height="30" className={k.hall2 || k.rooms ? 'cor' : 'rm off'} data-xmas-novel-floor-room="hall2" />
    {k.hall2 || k.rooms ? <text x="200" y="97" className="lb" textAnchor="middle">2階の廊下</text> : <text x="200" y="99" className="q" textAnchor="middle">？</text>}
    {/* 北の並び(壁の裏を通り道が走る)。名前の部屋割りは第1章の到着で語られる */}
    <XmasNovelFloorRoom id="dora" x={74} y={14} w={56} h={64} on={k.hall2 || k.rooms} small label={k.rooms || k.dora ? 'ドラ' : '客室'} sub={k.dora && k.passage ? '暖炉' : ''} />
    <XmasNovelFloorRoom id="kuroha" x={130} y={14} w={56} h={64} on={k.hall2 || k.rooms} small label={k.kuroha ? '黒羽' : '客室'} />
    <XmasNovelFloorRoom id="atsu" x={186} y={14} w={68} h={64} on={k.hall2 || k.rooms} small label={k.rooms ? 'あつ\nソラシド' : '客室'} />
    <XmasNovelFloorRoom id="myua" x={254} y={14} w={68} h={64} on={k.hall2 || k.rooms} small label={k.rooms ? 'みゅあ\nももすけ' : '客室'} />
    {/* 南の並び */}
    {(k.hall2 || k.rooms) && <><XmasNovelFloorStairs x={78} y={112} w={26} h={20} n={4} horiz /><text x="91" y="146" className="sb" textAnchor="middle">裏の</text><text x="91" y="157" className="sb" textAnchor="middle">階段</text></>}
    <XmasNovelFloorRoom id="kyuko" x={108} y={108} w={70} h={74} on={k.hall2 || k.rooms} small label={k.rooms ? 'きゅうこ\nえるびん' : '客室'} />
    <XmasNovelFloorRoom id="shirase" x={178} y={108} w={58} h={74} on={k.hall2 || k.rooms} small label={k.shirase ? '白瀬' : '客室'} />
    <XmasNovelFloorRoom id="kiki" x={236} y={108} w={52} h={74} on={k.hall2 || k.rooms} small label={k.rooms ? 'きき' : '客室'} sub={k.rooms ? '小さな部屋' : ''} />
    {(k.hall2 || k.rooms) && <><XmasNovelFloorStairs x={292} y={112} w={26} h={66} n={7} /><text x="322" y="194" className="sb" textAnchor="end">大きな階段(ホールへ)</text></>}
    {/* つきあたり(奥) */}
    <XmasNovelFloorRoom id="locked" x={18} y={14} w={56} h={168} on={k.locked} label="開かずの部屋" vertical />
    {k.locked && <rect x="70" y="84" width="8" height="18" className={k.lockedIn ? 'door' : 'door shut'} />}
    {/* 通り道: 北の並びの壁の裏(どの部屋に抜けるかは描かない) */}
    {k.passage && (
      <g data-xmas-novel-floor-passage="">
        <path d="M24 18 L258 18" className="pass" />
        {k.dora && <XmasNovelFloorNode x={102} y={18} />}
        <path d="M252 18 L252 8" className="pass" /><path d="M252 4 l-4 6 h8 z" className="up" />
        <text x="22" y="10" className="ps">客室の並びの壁の裏</text>
        <text x="244" y="10" className="ps" textAnchor="end">はしご(上へ)</text>
      </g>
    )}
  </svg>
);

// 屋根裏(第8章で分かるまで「？」)
const XmasNovelFloorAttic = ({ k }) => (
  <svg viewBox="0 0 340 92" className="mh-nvf-svg" data-xmas-novel-floor-svg="attic" role="img" aria-label="屋根裏">
    <path d="M14 86 L170 14 L326 86 Z" className={k.attic ? 'wall' : 'rm off'} data-xmas-novel-floor-room="attic" data-on={k.attic ? '' : undefined} />
    {k.road && <g className="vane"><line x1="170" y1="14" x2="170" y2="2" /><path d="M164 4 L176 4 L172 1" /></g>}
    {k.road && <text x="182" y="10" className="out">風見鶏</text>}
    {k.attic
      ? <><text x="150" y="62" className="lb" textAnchor="middle">屋根裏</text><text x="150" y="76" className="sb" textAnchor="middle">ふだんは釘づけ</text></>
      : <text x="170" y="68" className="q" textAnchor="middle">？</text>}
    {k.passage && <g data-xmas-novel-floor-passage=""><path d="M270 92 L270 80" className="pass" /><rect x="258" y="76" width="24" height="5" className="board" /><text x="252" y="82" className="ps" textAnchor="end">{k.attic ? 'はしごの上の板' : '行き止まりの板'}</text></g>}
  </svg>
);

// 場所の短い説明(読んで分かったことだけ。答えに近いことは書かない)
const XMAS_NOVEL_FLOOR_NOTES = Object.freeze([
  { on: 'hall', floor: '1階', name: 'ホール', text: 'もみの木・暖炉・柱時計。奥に2階への大きな階段' },
  { on: 'hall', floor: '1階', name: '玄関', text: '脇に薪が背の高さまで積まれている' },
  { on: 'dining', floor: '1階', name: '食堂', text: 'みんなで夕ごはんを食べた所。夜は窓が鏡のよう' },
  { on: 'kitchen', floor: '1階', name: '台所', text: '脇に、世話役の使う細い裏の階段' },
  { on: 'pantry', floor: '1階', name: '食料庫', text: '台所の奥。冬の分の蓄え' },
  { on: 'backdoor', floor: '1階', name: '裏口', text: '台所の奥から、裏手の雪原へ出る扉' },
  { on: 'study', floor: '1階', name: '書斎', text: '本と古い楽譜の匂い。窓から薪小屋が見える' },
  { on: 'mirror', floor: '1階', name: '鏡の廊下', text: '人の背丈ほどの鏡が、壁いっぱいに並ぶ細い廊下' },
  { on: 'hall2', floor: '2階', name: '2階の廊下', text: '客室の扉が並ぶ。上がり口は大きな階段と裏の階段' },
  { on: 'rooms', floor: '2階', name: '部屋割り', text: 'あつとソラシド、みゅあとももすけ、きゅうことえるびんは2人部屋。ききは階段のそばの小さな部屋、ドラは1人部屋' },
  { on: 'rooms', floor: '館', name: '館の人', text: 'イチーカともちまるは館で働く人。客室の部屋割りには入っていない' },
  { on: 'locked', floor: '2階', name: '開かずの部屋', text: '2階の廊下のつきあたり。イチーカが鍵を持つ' },
  { on: 'lockedIn', floor: '2階', name: '開かずの部屋の中', text: '小さなベッドと木の作業机。机の上にオルゴール' },
  { on: 'field', floor: '外', name: '雪原', text: '裏口の外に広がる。足あとがよく残る' },
  { on: 'shed', floor: '外', name: '薪小屋', text: '裏手。もちまるが毎朝、薪を運んでくる' },
  { on: 'cliff', floor: '外', name: '崖', text: '雪原の先。切り立っていて、下は深い' },
  { on: 'passage', floor: '壁の中', name: '壁の中の通り道', text: 'ホールの暖炉わき・書斎の本棚の裏・鏡の廊下・2階の客室の壁の裏・薪小屋の床下へ枝分かれ。はしごは上へ' },
  { on: 'attic', floor: '屋根裏', name: '屋根裏', text: 'ふだんは釘づけ。通り道のはしごの上から' },
]);

const XmasNovelFloor = ({ save, inRead, onBack }) => {
  const sv = save && typeof save === 'object' ? save : {};
  const k = xmasNovelFloorKnown(sv);
  const shown = XMAS_NOVEL_FLOOR_NOTES.filter((n) => k[n.on]);
  const hidden = Object.keys(XMAS_NOVEL_FLOOR_SPOTS).filter((id) => !k[id]).length;
  return (
    <>
      {inRead && <div className="mh-nvd-dim mh-nvf-dim" onClick={onBack} />}
      <div className="mh-nvf" data-xmas-novel-floor data-in-read={inRead ? '' : undefined} onClick={(ev) => ev.stopPropagation()}>
        <style>{XMAS_NOVEL_FLOOR_CSS}</style>
        <div className="mh-nvf-bar">
          <div className="mh-nvf-row">
            <button type="button" className="mh-nvf-back" data-xmas-novel-floor-back onClick={onBack}><b>‹</b>{inRead ? '読んでいた所へ' : '戻る'}</button>
            <h2 className="mh-nv-serif mh-nvf-ttl">館の間取り</h2>
          </div>
          <div className="mh-nv-serif mh-nvf-sub">ペンション・シュプール</div>
        </div>
        <div className="mh-nvf-body">
          <p className="mh-nvf-lead">{typeof xmasNovelWrap === 'function' ? xmasNovelWrap('物語を読み進めるほど、間取りが書き足されていきます。まだ出てきていない所は「？」') : '物語を読み進めるほど、間取りが書き足されていきます。まだ出てきていない所は「？」'}</p>
          <section className="mh-nvf-card" data-xmas-novel-floor-sec="attic"><div className="mh-nv-serif mh-nvf-h">屋根裏</div><XmasNovelFloorAttic k={k} /></section>
          <section className="mh-nvf-card" data-xmas-novel-floor-sec="2f"><div className="mh-nv-serif mh-nvf-h">2階</div><XmasNovelFloorUpper k={k} /></section>
          <section className="mh-nvf-card" data-xmas-novel-floor-sec="1f"><div className="mh-nv-serif mh-nvf-h">1階と外<span>上が裏手・下が玄関</span></div><XmasNovelFloorGround k={k} /></section>
          {k.passage && <div className="mh-nvf-key"><i className="pass" />赤い点線は壁の中の通り道</div>}
          <ul className="mh-nvf-notes" data-xmas-novel-floor-notes>
            {shown.map((n) => (
              <li key={n.on + n.name}><span className="fl">{n.floor}</span><b className="mh-nv-serif">{n.name}</b><span className="tx">{typeof xmasNovelWrap === 'function' ? xmasNovelWrap(n.text) : n.text}</span></li>
            ))}
          </ul>
          {hidden > 0 && <p className="mh-nvf-foot" data-xmas-novel-floor-hidden={hidden}>まだ伏せてある所が、あと{hidden}つ</p>}
          <p className="mh-nvf-foot">{typeof xmasNovelWrap === 'function' ? xmasNovelWrap('部屋の広さ・向き・部屋の並びは目安です') : '部屋の広さ・向き・部屋の並びは目安です'}</p>
        </div>
      </div>
    </>
  );
};
const XMAS_NOVEL_FLOOR_CSS = `
.mh-nvf { position: absolute; inset: 0; z-index: 12; display: flex; flex-direction: column; color: #e2d9c4; animation: mh-nv-fade .2s ease both;
  background: radial-gradient(90% 50% at 50% 10%, rgba(120,96,60,.16), transparent 70%), radial-gradient(120% 80% at 50% 30%, #17120d, #050304 72%); }
.mh-nvf[data-in-read] { top: 30px; border-radius: 16px 16px 0 0; box-shadow: 0 -1px 0 1px rgba(109,11,18,.8), 0 -14px 30px rgba(0,0,0,.85); }
.mh-nvf-dim { position: absolute; inset: 0; z-index: 11; background: rgba(0,0,0,.6); }
.mh-nvf-bar { flex: none; padding: calc(max(8px, env(safe-area-inset-top)) + 2px) 12px 6px; background: linear-gradient(#0b0807 82%, rgba(11,8,7,0)); }
.mh-nvf[data-in-read] .mh-nvf-bar { padding-top: 10px; }
.mh-nvf-row { display: flex; align-items: center; gap: 8px; }
.mh-nvf-back { flex: none; display: flex; align-items: center; gap: 3px; min-width: 44px; height: 44px; padding: 0 12px 0 8px; border-radius: 8px; background: rgba(6,4,4,.85); box-shadow: 0 0 0 1px rgba(163,22,31,.8); color: #e2d9c4; font-size: 14px; font-weight: 800; }
.mh-nvf-back b { font-size: 21px; line-height: 1; margin-top: -2px; }
.mh-nvf-ttl { flex: 1; min-width: 0; text-align: center; margin-right: 52px; font-size: 20px; font-weight: 900; letter-spacing: .18em; color: #e8cf8f; }
.mh-nvf-sub { text-align: center; font-size: 11px; letter-spacing: .3em; color: #a89a7e; margin-top: 2px; }
.mh-nvf-body { flex: 1; min-height: 0; overflow-y: auto; padding: 4px 14px 40px; }
.mh-nvf-body > * { max-width: 440px; margin-left: auto; margin-right: auto; }
.mh-nvf-lead { font-size: 12px; color: #cfc4ab; text-align: center; margin: 4px auto 10px; line-height: 1.6; }
.mh-nvf-card { margin-bottom: 10px; padding: 8px 8px 6px; background: linear-gradient(180deg, #221a13, #16110c); box-shadow: 0 0 0 1px rgba(201,180,138,.22), 0 6px 14px rgba(0,0,0,.55), inset 0 0 22px rgba(0,0,0,.45); border-radius: 2px; }
.mh-nvf-h { font-size: 14px; font-weight: 900; letter-spacing: .2em; color: #e8cf8f; margin: 0 2px 4px; display: flex; align-items: baseline; gap: 8px; }
.mh-nvf-h span { font-size: 10px; letter-spacing: .06em; color: #a89a7e; font-weight: 700; }
.mh-nvf-svg { display: block; width: 100%; height: auto; font-family: "BIZ UDMincho", "Noto Serif JP", "Hiragino Mincho ProN", serif; }
.mh-nvf-svg .wall { fill: rgba(232,214,170,.04); stroke: #c9b48a; stroke-width: 2; }
.mh-nvf-svg .rm { fill: rgba(232,214,170,.05); stroke: #9c8a66; stroke-width: 1.1; }
.mh-nvf-svg .rm.off { fill: rgba(0,0,0,.28); stroke: #5d5140; stroke-dasharray: 3 3; }
.mh-nvf-svg .cor { fill: rgba(232,214,170,.1); stroke: #9c8a66; stroke-width: 1.1; }
.mh-nvf-svg .lb { fill: #eee3c8; font-size: 12px; font-weight: 800; }
.mh-nvf-svg .lb.nm { font-size: 10.5px; }
.mh-nvf-svg .sb { fill: #b9ab8c; font-size: 9px; }
.mh-nvf-svg .out { fill: #d7e2ea; font-size: 10.5px; font-weight: 700; }
.mh-nvf-svg .q { fill: #6d604c; font-size: 16px; font-weight: 900; }
.mh-nvf-svg .qs { fill: #8a6a5a; font-size: 12px; font-weight: 900; }
.mh-nvf-svg .snow { fill: rgba(200,220,235,.07); }
.mh-nvf-svg .cliff { fill: rgba(30,36,44,.9); stroke: #8fa3b3; stroke-width: 1; }
.mh-nvf-svg .foot { fill: none; stroke: rgba(215,226,234,.55); stroke-width: 1.4; stroke-dasharray: 1 4; stroke-linecap: round; }
.mh-nvf-svg .road { fill: none; stroke: rgba(215,226,234,.4); stroke-width: 6; stroke-linecap: round; }
.mh-nvf-svg .door { fill: #c9b48a; } .mh-nvf-svg .door.shut { fill: #7a2a24; }
.mh-nvf-svg .tree { fill: #3f6b45; stroke: #77a27a; stroke-width: .6; }
.mh-nvf-svg .clock { fill: #5a3d24; stroke: #c9a36a; stroke-width: .8; }
.mh-nvf-svg .fire { fill: #7a3b1c; stroke: #e0904a; stroke-width: .8; }
.mh-nvf-svg .wood { fill: #6a4a2c; stroke: #a98257; stroke-width: .6; }
.mh-nvf-svg .board { fill: #6a4a2c; stroke: #c9a36a; stroke-width: .6; }
.mh-nvf-svg .st rect { fill: rgba(232,214,170,.06); stroke: #9c8a66; stroke-width: .8; } .mh-nvf-svg .st line { stroke: #9c8a66; stroke-width: .6; }
.mh-nvf-svg .mir line { stroke: #c7d6e0; stroke-width: 2.4; opacity: .7; }
.mh-nvf-svg .vane line, .mh-nvf-svg .vane path { stroke: #c9b48a; stroke-width: 1.2; fill: none; }
.mh-nvf-svg .pass { fill: none; stroke: #d0343c; stroke-width: 1.8; stroke-dasharray: 4 3; }
.mh-nvf-svg .up { fill: #d0343c; }
.mh-nvf-svg .nd circle { fill: #d0343c; stroke: #2a0b0b; stroke-width: .8; }
.mh-nvf-svg .nd text, .mh-nvf-svg .ps { fill: #f0a8a8; font-size: 9px; font-weight: 700; }
.mh-nvf-key { font-size: 11px; color: #f0a8a8; display: flex; align-items: center; gap: 6px; margin: 0 auto 8px; }
.mh-nvf-key i { display: inline-block; width: 26px; border-top: 2px dashed #d0343c; }
.mh-nvf-notes { list-style: none; margin: 6px auto 8px; padding: 0; }
.mh-nvf-notes li { display: grid; grid-template-columns: 3.6em 6.4em 1fr; gap: 6px; align-items: baseline; padding: 6px 2px; border-bottom: 1px solid rgba(201,180,138,.14); font-size: 12px; }
.mh-nvf-notes .fl { font-size: 10px; color: #a89a7e; }
.mh-nvf-notes b { color: #eee3c8; font-size: 12.5px; }
.mh-nvf-notes .tx { color: #cfc4ab; line-height: 1.5; }
.mh-nvf-foot { font-size: 11px; color: #a89a7e; text-align: center; margin: 6px auto 0; }
`;
