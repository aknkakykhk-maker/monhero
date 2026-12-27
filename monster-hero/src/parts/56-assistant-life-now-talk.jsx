// ===== 助手ライフの家の作り直し 段2: 会話の場面と、終わった後の写真(r1226-167「2人を今くらい大きく」・r1226-036) =====
// 公開の印 assistantLifeNowTalk が入の時だけ、助手ライフの会話の場面(AssistantLifeScene)をこれに替える。切の間は前の場面のまま。
// 流れ: 会話(大きい助手たち+台詞)→ 今見た助手たちの写真 → 上がった友情と、次の写真までの残り
// 台詞を進める・点を付ける・記録するのは、これまでどおり AssistantPeerTalk(56-assistant-peer.jsx)。ここは絵と置き場所だけで、何も保存しない。
const assistantLifeNowTalkOn = () => assistantLifeNowOn() && RELEASE_FLAGS.assistantLifeNowTalk === true;

// ---- 表情ごとの絵の置き場所 ----
// 全身の絵は表情ごとに姿勢も大きさも違う。顎の位置と顔の大きさをそろえて置く(表は RFL_FULL_FACE_EX・無い表情は笑顔の絵のまま)
//   [高さが顔の長さの何倍か, 顎(高さに対する割合), 顔の真ん中(幅に対する割合), 絵の横÷縦]。笑顔は絵の横÷縦だけ(ほかは RFL_FULL_FACE)
//   出し方: python3 tools/assistant/life-fullbody-face.py --all(全身画か立ち絵を作り直したら回し直す)
const RFL_FULL_FACE_EX = Object.freeze({
  atsu: { happy: 0.3312, normal: [22.66, 0.1655, 0.4184, 0.3894], excited: [21.65, 0.1719, 0.4152, 0.416], wink: [22.29, 0.1681, 0.4164, 0.4181], angry: [22.17, 0.1713, 0.4139, 0.3688], crying: [21.09, 0.173, 0.4362, 0.4148], surprise: [22.6, 0.1682, 0.4869, 0.4153], troubled: [22.29, 0.1704, 0.3923, 0.3758] },
  atsu_santa: { happy: 0.392, normal: [18.51, 0.1551, 0.4423, 0.2458], excited: [18.36, 0.1553, 0.4399, 0.3285], wink: [18.21, 0.1566, 0.4718, 0.3375], angry: [18.31, 0.1568, 0.4333, 0.3013], crying: [18.21, 0.1577, 0.4279, 0.2812], surprise: [17.81, 0.1601, 0.4254, 0.3987], troubled: [18.21, 0.1566, 0.496, 0.339] },
  erubin: { happy: 0.4091, normal: [12.97, 0.1698, 0.4912, 0.5], excited: [14.61, 0.1945, 0.5207, 0.3753], wink: [14.15, 0.1651, 0.4992, 0.3551], angry: [13.55, 0.1727, 0.4898, 0.3256], crying: [12.91, 0.1641, 0.4644, 0.5], surprise: [13.79, 0.1614, 0.4758, 0.4887], troubled: [14.0, 0.1616, 0.5066, 0.3913] },
  erubin_santa: { happy: 0.5128, normal: [17.85, 0.1499, 0.5408, 0.4581], excited: [16.27, 0.1706, 0.4446, 0.6544], wink: [16.57, 0.1597, 0.5034, 0.4934], angry: [16.35, 0.1575, 0.5267, 0.5434], crying: [16.4, 0.1671, 0.5105, 0.457], surprise: [15.16, 0.1676, 0.4114, 0.6592], troubled: [16.79, 0.1653, 0.5001, 0.4921] },
  erubin_sekiyuou: { happy: 0.5739, normal: [17.86, 0.1362, 0.4788, 0.5765], excited: [17.23, 0.1516, 0.5156, 0.6284], wink: [17.75, 0.1382, 0.4769, 0.5862], angry: [16.41, 0.1549, 0.4926, 0.57], crying: [15.35, 0.164, 0.4522, 0.6034], surprise: [19.98, 0.1237, 0.4815, 0.5275], troubled: [16.28, 0.1485, 0.4655, 0.6003] },
  kiki: { happy: 0.2552, normal: [12.05, 0.2485, 0.5379, 0.2664], excited: [9.81, 0.279, 0.4683, 0.617], wink: [12.07, 0.2502, 0.4984, 0.3669], angry: [10.88, 0.2775, 0.5041, 0.4002], crying: [10.43, 0.2916, 0.5065, 0.2776], surprise: [11.48, 0.2641, 0.5137, 0.2537], troubled: [12.22, 0.2438, 0.4891, 0.2999] },
  kiki_halloween: { happy: 0.3911, normal: [15.77, 0.2553, 0.5293, 0.3588], excited: [14.53, 0.2613, 0.4922, 0.6171], wink: [17.33, 0.2468, 0.5053, 0.3588], angry: [15.1, 0.2821, 0.5313, 0.3588], crying: [16.87, 0.2497, 0.5052, 0.3588], surprise: [14.77, 0.2657, 0.5281, 0.4], troubled: [17.33, 0.2468, 0.5053, 0.3588] },
  kiki_santa: { happy: 0.3212, normal: [15.57, 0.2342, 0.5753, 0.3041], excited: [14.69, 0.241, 0.5459, 0.3216], wink: [14.32, 0.2487, 0.5852, 0.3045], angry: [14.74, 0.2423, 0.545, 0.3271], crying: [14.64, 0.2441, 0.5477, 0.3278], surprise: [14.62, 0.2401, 0.5344, 0.3283], troubled: [15.81, 0.2362, 0.5305, 0.3104] },
  kiki_twintail: { happy: 0.4288, normal: [15.55, 0.278, 0.5122, 0.4288], excited: [16.44, 0.2734, 0.5005, 0.4288], wink: [15.34, 0.2838, 0.5104, 0.4288], angry: [15.14, 0.2829, 0.5216, 0.4288], crying: [13.69, 0.3077, 0.4802, 0.4288], surprise: [15.37, 0.2867, 0.4604, 0.4288], troubled: [13.83, 0.3201, 0.4724, 0.4288] },
  kyuko: { happy: 0.2909, normal: [16.13, 0.174, 0.5273, 0.2566], excited: [14.87, 0.2274, 0.5642, 0.2792], wink: [16.55, 0.1698, 0.4821, 0.2732], angry: [16.39, 0.1773, 0.4424, 0.3182], crying: [16.39, 0.1729, 0.4335, 0.2812], surprise: [16.43, 0.1713, 0.5151, 0.2576], troubled: [16.43, 0.1691, 0.4643, 0.2331] },
  kyuko_santa: { happy: 0.5562, normal: [13.25, 0.2189, 0.4658, 0.5009], excited: [15.65, 0.2095, 0.5926, 0.5637], wink: [13.03, 0.2264, 0.4218, 0.5129], angry: [12.03, 0.2363, 0.4509, 0.5754], crying: [13.35, 0.2181, 0.4749, 0.5135], surprise: [11.81, 0.2325, 0.5582, 0.5345], troubled: [13.6, 0.2101, 0.5196, 0.5069] },
  kyuko_winter: { happy: 0.2965, normal: [18.48, 0.1946, 0.5495, 0.2705], excited: [21.03, 0.2178, 0.4983, 0.2883], wink: [19.01, 0.1899, 0.5095, 0.2896], angry: [20.12, 0.1866, 0.4415, 0.3323], crying: [19.65, 0.1831, 0.4444, 0.273], surprise: [18.71, 0.1916, 0.5425, 0.2705], troubled: [19.05, 0.1916, 0.5492, 0.2519] },
  momosuke: { happy: 0.5268, normal: [14.0, 0.2502, 0.5047, 0.4736], excited: [13.51, 0.2572, 0.4457, 0.5284], wink: [14.18, 0.2482, 0.4305, 0.5123], angry: [11.86, 0.2913, 0.4438, 0.4722], crying: [13.11, 0.2752, 0.4229, 0.5167], surprise: [14.1, 0.2484, 0.4946, 0.4889], troubled: [11.71, 0.2919, 0.441, 0.476] },
  momosuke_halloween: { happy: 0.5188, normal: [12.67, 0.2435, 0.5251, 0.5138], excited: [11.49, 0.2682, 0.4923, 0.5656], wink: [12.92, 0.2397, 0.4578, 0.4856], angry: [11.45, 0.2736, 0.4981, 0.4963], crying: [10.99, 0.2907, 0.5281, 0.4894], surprise: [12.45, 0.2457, 0.5366, 0.4619], troubled: [11.49, 0.2749, 0.5278, 0.4644] },
  momosuke_santa: { happy: 0.4837, normal: [16.23, 0.2386, 0.5619, 0.4219], excited: [14.96, 0.2456, 0.5384, 0.4895], wink: [16.03, 0.2361, 0.5631, 0.408], angry: [14.88, 0.2547, 0.5359, 0.4202], crying: [14.57, 0.2637, 0.5411, 0.3757], surprise: [16.05, 0.2267, 0.551, 0.5027], troubled: [15.77, 0.2411, 0.5528, 0.3762] },
  mua: { happy: 0.4776, normal: [19.16, 0.2397, 0.51, 0.4778], excited: [19.26, 0.2384, 0.5096, 0.4778], wink: [18.77, 0.2419, 0.5112, 0.4913], angry: [19.16, 0.242, 0.5103, 0.4775], crying: [19.29, 0.2379, 0.5093, 0.4772], surprise: [19.43, 0.2394, 0.511, 0.4766], troubled: [19.46, 0.2389, 0.5117, 0.4772] },
  "mua_card-master": { happy: 0.6308, normal: [12.76, 0.2057, 0.4856, 0.7044], excited: [12.73, 0.2061, 0.4883, 0.7088], wink: [12.73, 0.2061, 0.4866, 0.7044], angry: [12.52, 0.2096, 0.4899, 0.7063], crying: [12.5, 0.21, 0.4988, 0.7107], surprise: [12.52, 0.2096, 0.4973, 0.7473], troubled: [12.52, 0.2096, 0.4901, 0.6948] },
  mua_halloween: { happy: 0.5066, normal: [19.94, 0.2463, 0.4989, 0.4943], excited: [19.76, 0.2518, 0.4966, 0.4921], wink: [19.94, 0.2452, 0.4963, 0.4924], angry: [18.76, 0.2553, 0.4947, 0.4921], crying: [19.33, 0.2519, 0.4974, 0.4938], surprise: [20.25, 0.2457, 0.4993, 0.4928], troubled: [19.9, 0.2456, 0.4982, 0.4937] },
  mua_santa: { happy: 0.4759, normal: [15.16, 0.268, 0.4592, 0.4752], excited: [15.14, 0.2639, 0.4555, 0.4799], wink: [15.16, 0.2657, 0.4571, 0.475], angry: [15.11, 0.2677, 0.4525, 0.4815], crying: [14.97, 0.267, 0.4552, 0.4787], surprise: [15.36, 0.2623, 0.4532, 0.475], troubled: [15.09, 0.267, 0.455, 0.4796] },
  sorashido: { happy: 0.375, normal: [13.45, 0.1742, 0.4369, 0.375], excited: [13.38, 0.1773, 0.4361, 0.375], wink: [13.48, 0.1771, 0.4359, 0.375], angry: [13.52, 0.1755, 0.4348, 0.375], crying: [13.35, 0.1766, 0.4342, 0.375], surprise: [13.41, 0.1757, 0.438, 0.375], troubled: [13.38, 0.1784, 0.4361, 0.375] },
  sorashido_hosei: { happy: 0.4747, normal: [16.69, 0.1516, 0.4633, 0.5274], excited: [17.06, 0.1634, 0.391, 0.5059], wink: [16.87, 0.1497, 0.47, 0.4113], angry: [16.55, 0.153, 0.4617, 0.4629], crying: [16.37, 0.1526, 0.4298, 0.4427], surprise: [17.45, 0.1442, 0.4127, 0.4986], troubled: [16.87, 0.1486, 0.4407, 0.474] },
  sorashido_santa: { happy: 0.3565, normal: [15.05, 0.1685, 0.5793, 0.3342], excited: [13.41, 0.1874, 0.4767, 0.3608], wink: [14.68, 0.1718, 0.4378, 0.3673], angry: [15.01, 0.1689, 0.4932, 0.317], crying: [14.64, 0.1722, 0.3835, 0.2555], surprise: [14.82, 0.1722, 0.5471, 0.3492], troubled: [15.05, 0.1629, 0.4737, 0.329] },
});
const lfnTalkItem = (pid, sleep) => {
  const it = rflSceneItem(pid, sleep); if (!it) return null;
  if (sleep) return { ...it, of: () => null };
  if (!it.full) return { ...it, of: (e) => ({ src: assistantFullImage(it.who, e) }) }; // 顔だけの絵の助手は、どの表情も同じ大きさの紙に描いてある
  const out = assistantWornOutfitName(it.who), ex = RFL_FULL_FACE_EX[ASSISTANT_FULLBODY_ART[out ? `${pid}:${out}` : pid]] || {};
  return { ...it, ar: ex.happy, of: (e) => (e !== 'happy' && ex[e] ? { src: assistantFullBodyImage(it.who, e), h: ex[e][0], chin: ex[e][1], x: ex[e][2], ar: ex[e][3] } : null) };
};
// 1人ぶんの、その表情の絵の四角。p … 笑顔の時の置き場所(rflSceneLay)
const lfnTalkRect = (it, p, v) => {
  if (!v || !it.full || v.h == null) return { left: p.left, top: p.top, width: p.width, height: p.height };
  const height = v.h * p.F, width = height * v.ar, chinY = p.top + it.full.chin * p.height, faceX = p.left + it.full.x * p.width;
  return { left: faceX - v.x * width, top: chinY - v.chin * height, width, height };
};
// その会話で、だれがどの表情になるか。話すまでは自分の最初の台詞の表情、話した後は最後の台詞の表情のまま
const lfnTalkFaces = (lines, step, pid) => {
  const mine = lines.map((l, i) => ({ i, e: l.e || 'normal', who: l.who })).filter(x => x.who === pid);
  if (!mine.length) return null;
  return (mine.filter(x => x.i <= step).pop() || mine[0]).e;
};
// 1人: 使う表情の絵を重ねて用意し、写し終わった物だけを見せる(替わる時に消えない)
function LfnTalkPerson({ it, p, G, all, e, quiet }) {
  const [ready, setReady] = React.useState({}), [last, setLast] = React.useState('');
  const own = all.filter(k => k === 'happy' || it.of(k)), list = own.length === all.length && own.length ? own : [...new Set([...own, 'happy'])], now = own.includes(e) ? e : 'happy';
  React.useEffect(() => { if (ready[now]) setLast(now); }, [now, ready[now]]);
  const show = ready[now] ? now : last || now;
  return (<span className={`lft-who${quiet ? ' quiet' : ''}`} style={{ zIndex: (p.row || 0) * 2 + (quiet ? 1 : 2) }} data-lft-who={it.pid} data-lft-e={show} data-lft-face={Math.round(p.F)} data-assistant-peer-face={it.pid}>
    {list.map((k) => {
      const v = k === 'happy' ? null : it.of(k), r = lfnTalkRect(it, p, v), c = Math.max(0.1, Math.min(1, Math.ceil((G + 20 - r.top) / r.height * 50) / 50)); // 札に隠れる所は持たない
      const on = show === k ? { 'data-assistant-life-scene-stand': it.pid, 'data-assistant-life-scene-sleep': it.sleep ? '1' : '0', 'data-assistant-life-scene-face': Math.round(p.F) } : null;
      return (<span key={k} {...on} style={{ left: r.left, top: r.top, width: r.width, height: r.height, visibility: show === k ? 'visible' : 'hidden' }}>
        <RfLifePic src={v ? v.src : it.src} px={Math.ceil(r.height * c * rflDpr() / 64) * 64} cut={[0, c]} style={{ width: '100%', height: `${c * 100}%` }} onLoad={() => setReady(o => (o[k] ? o : { ...o, [k]: 1 }))}/>
        {it.sleep && <AssistantLifeSleepEyes pid={it.pid} src={it.src} w={r.width} h={r.height} style={{ left: 0, top: 0 }}/>}
      </span>); })}
  </span>);
}

// 場面の地の絵(場所の絵・部屋なら、その部屋)
function LfnTalkGround({ scene, look, W, H }) {
  const host = scene.place === 'home' || !scene.place ? assistantLifeHostOf(scene.ids) : null, room = host && rflRoomArt(host);
  if (!W) return null;
  return room ? <RfLifeRoomArt id={host} W={W} H={H} floorY={Math.round(H * 0.72)} look={look} asleep={scene.ids.length > 0 && scene.ids.every(x => (scene.sleep || []).includes(x))}/>
    : <><img className="bg" src={rflSceneArt(scene.place || 'home', look)} alt="" draggable={false}/><LfnDayWindow place={scene.place} look={look}/><i className={`t-${look}`}/></>;
}
const lfnTalkBox = (ref, set) => { const el = ref.current; if (!el) return undefined; const f = () => set(p => (p.w === el.clientWidth && p.h === el.clientHeight ? p : { w: el.clientWidth, h: el.clientHeight })); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); };

// ---- 会話(AssistantPeerTalk が、場面の中のこの箱へ描く)----
//   縦 … 絵の下に台詞の札。札の高さは、その会話でいちばん長い台詞に合わせて動かさない
//   横 … 話している人の横の吹き出し(1〜2人)/ 3人から・狭い横は、絵の下の端の吹き出し(しっぽが話している人を指す)
function AssistantLifeTalkView({ at, cur, talk, line, speaker, head, headProps, pos, total, onNext, onChoose }) {
  const { scene, look, last, frameH } = at, ref = React.useRef(null), barRef = React.useRef(null);
  const [{ w: W, h: H }, setSize] = React.useState({ w: 0, h: 0 }), [barH, setBarH] = React.useState(0), [boxes, setBoxes] = React.useState({});
  React.useLayoutEffect(() => lfnTalkBox(ref, setSize), []);
  const wide = W > H * 1.15, choice = cur.phase === 'choice';
  const said = cur.phase === 'reply' ? [...talk.lines, ...talk.choice[cur.pick].reply] : talk.lines, step = pos - 1;
  const every = [...talk.lines, ...(talk.choice || []).flatMap(o => o.reply || [])];
  const ids = scene.ids.slice(0, 4), sleeps = scene.sleep || [];
  const items = ids.map(pid => lfnTalkItem(pid, sleeps.includes(pid))).filter(x => x && x.src);
  const facesOf = (pid) => [...new Set(every.filter(l => l.who === pid).map(l => l.e || 'normal'))];
  // 全身の絵の形は表(RFL_FULL_FACE_EX)にある。表に無い物(顔だけの絵・寝ている絵)だけ、読んで測る
  const key = items.filter(x => !x.full || !x.ar).map(x => x.src).join('|');
  React.useEffect(() => { let live = true; items.filter(x => !x.full || !x.ar).forEach(x => (x.full ? new Promise(r => { const i = new Image(); i.onload = () => r(i.naturalWidth / i.naturalHeight); i.onerror = () => r(0.4); i.src = x.src; }) : assistantLifeStandBox(x.src)).then(v => { if (live) setBoxes(o => ({ ...o, [x.src]: v })); })); return () => { live = false; }; }, [key]);
  // 台詞の札の高さは、返事を選ぶ間は変えない(選ぶ札は絵の上へ伸びる)
  React.useLayoutEffect(() => { const el = barRef.current; if (!el || choice) return undefined; const f = () => setBarH(el.offsetHeight); f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect(); });
  const base = items.map(x => (x.full ? { ...x, ar: x.ar || boxes[x.src] } : { ...x, box: boxes[x.src] })), vh = wide ? H : Math.max(frameH, W + 1);
  const rects = (it, p) => ['happy', ...facesOf(it.pid)].map(e => { const v = e === 'happy' ? null : it.of(e); return lfnTalkRect(it, p, v); });
  const layOf = (G, top) => {
    // 手を上げた絵などが、上で切れない所まで下げる。横は、はみ出す側から反対側の空きへ寄せる
    const fit = (list, src, t, h = vh) => {
      let l = rflSceneLay(src, W, h, G, t); const over = Math.max(0, ...list.map((it, i) => t + 4 - Math.min(...rects(it, l[i]).map(q => q.top)))); if (over > 1) l = rflSceneLay(src, W, h, G, t + over);
      const all = list.flatMap((it, i) => rects(it, l[i])), a = Math.min(...all.map(q => q.left)), b = W - Math.max(...all.map(q => q.left + q.width)), dx = a < 0 && b > 0 ? Math.min(-a, b) : b < 0 && a > 0 ? Math.max(b, -a) : 0;
      return l.map(p => ({ ...p, left: p.left + dx }));
    };
    const one = fit(items, base, top);
    if (wide || items.length < 3 || one[0].F >= vh * 0.03) return one;
    // 前後2列: 耳や手が上へ出る人を後ろに。前の列の頭は、後ろの列の顎のすぐ下
    const up = (i) => (base[i].full ? base[i].full.top * base[i].full.h : 0.5), order = items.map((_, i) => i).sort((p, q) => up(q) - up(p)), n = Math.ceil(items.length / 2), rows = [order.slice(0, n), order.slice(n)].map(o => o.sort((p, q) => p - q));
    const ups = Math.max(...rows[0].map(up)), h = Math.min(vh, (G - top - 12) / (ups + 8.4) / 0.05), out = [];
    const back = fit(rows[0].map(i => items[i]), rows[0].map(i => base[i]), top, Math.max(h, W + 1)); rows[0].forEach((i, k) => { out[i] = { ...back[k], row: 0 }; });
    const chin = Math.max(...rows[0].map((i, k) => back[k].top + (items[i].full ? items[i].full.chin : 0.8) * back[k].height)), F = back[0].F;
    const front = rflSceneLay(rows[1].map(i => base[i]), W, Math.max(h, W + 1), G, chin); const k0 = Math.min(1, F / front[0].F); // 後ろより大きくしない
    const gap = W / rows[1].length; rows[1].forEach((i, k) => { const p = front[k], it = items[i], w = p.width * k0, hh = p.height * k0, fx = it.full ? it.full.x : 0.5, ft = it.full ? it.full.top : 0; out[i] = { ...p, F: p.F * k0, width: w, height: hh, left: gap * (k + 0.5) - fx * w, top: chin + F * 0.45 - ft * hh, row: 1 }; });
    return out;
  };
  const ready = W > 0 && (wide || barH > 0) && items.length > 0 && items.every(x => (x.full && x.ar) || boxes[x.src]);
  let lay = ready && wide ? layOf(H, 6) : null, side = false;
  const faceX = (i) => lay[i].left + (items[i].full ? items[i].full.x : 0.5) * lay[i].width, me = items.findIndex(x => x.pid === line.who);
  let free = [0, 0];
  if (lay && items.length <= 2) { const l = Math.min(...lay.map(p => p.left)), r = Math.max(...lay.map(p => p.left + p.width)); free = [l, W - r]; side = Math.min(...(items.length === 1 ? [free[1]] : free)) >= 250; }
  const G = wide ? (side ? H : H - barH - 8 - ((talk.choice || []).length ? 52 : 0)) : H - barH; // 横の返事の段の分は、はじめから空けておく(選ぶ時に顔が隠れない)
  if (ready && !side && barH) lay = layOf(G, wide ? 6 : 64);
  const texts = every.map(l => assistantPeerLineText(l, talk)), endNow = !choice && pos >= total && !(cur.phase === 'lines' && (talk.choice || []).length);
  const next = <PlateButton tone="pink" wide className="lft-next" onClick={(ev) => { ev.stopPropagation(); onNext(); }} data-lft-next>{endNow ? last : 'つづき'}</PlateButton>;
  const picks = choice ? <div className="lft-picks" data-assistant-peer-choices>{talk.choice.map((o, i) => <PlateButton key={i} thin wide data-assistant-peer-choice={i} onClick={(ev) => { ev.stopPropagation(); onChoose(i); }}>{o.label}</PlateButton>)}</div> : null;
  const words = <div className="lft-words">
    {head ? <small {...headProps}>{head}</small> : null}
    <span className="hd"><b>{speaker.name}</b><em>{choice ? '返事を選ぶ' : `${pos} / ${total}`}</em></span>
    <div className="tx">{side ? null : texts.map((t, i) => <p key={i} aria-hidden="true">{helpWrap(t)}</p>)}<p data-assistant-peer-line>{helpWrap(assistantPeerLineText(line, talk))}</p></div>
  </div>;
  const left = side && (items.length === 1 ? false : faceX(me < 0 ? 0 : me) < W / 2);
  const bub = side ? (() => { const w = Math.min(300, (left ? free[0] : free[1]) - 26), p = lay[me < 0 ? 0 : me], it = items[me < 0 ? 0 : me];
    const y = Math.max(10, Math.min(H * 0.34, it.full ? p.top + it.full.eye * p.height - 34 : p.top)); return { width: w, top: y, [left ? 'right' : 'left']: left ? W - free[0] + 14 : W - free[1] + 14 }; })() : null;
  return (<div ref={ref} className={`lft-view${wide ? ' wide' : ''}`} data-assistant-peer-talk={talk.id} data-assistant-peer-step={cur.step} data-assistant-peer-phase={cur.phase} data-lft-side={side ? '1' : undefined} onClick={onNext}>
    <div className="lfn-stage" data-look={look} data-lfn-place={scene.place || 'home'} style={{ bottom: wide ? 0 : barH }}>
      <LfnTalkGround scene={{ ...scene, ids }} look={look} W={W} H={wide ? H : Math.max(0, H - barH)}/>
      {lay ? items.map((it, i) => <LfnTalkPerson key={it.pid} it={it} p={lay[i]} G={wide && !side ? H - barH - 8 : G} all={it.sleep ? [] : facesOf(it.pid)} e={lfnTalkFaces(said, step, it.pid) || 'happy'} quiet={!choice && items.length > 1 && it.pid !== line.who}/>) : null}
      {wide ? null : <LfnTitle name={assistantLifeTypedGroupName({ ids }, assistantLifeName)} place={scene.title ? <span data-assistant-life-scene-rel-title>{scene.title}</span> : lfnTalkPlace(scene)} at={scene.gift ? 'left' : ''}/>}
    </div>
    {side ? <><div className={`lft-bub ${left ? 'l' : 'r'}`} style={bub}>{words}</div><div className="lft-corner">{picks || next}</div></>
      : <div ref={barRef} className={wide ? `lft-bar${choice ? ' pick' : ''}` : 'lfn-panel lft-panel'} style={wide && lay && me >= 0 ? { '--tail': `${Math.round(faceX(me))}px` } : null}>{words}{picks || next}</div>}
  </div>);
}
const lfnTalkPlace = (scene) => scene.title || (scene.place && scene.place !== 'home' ? assistantLifePlaceShow(scene.place) : `${assistantLifeName(assistantLifeHostOf(scene.ids))}の部屋`);

// ---- 終わった後の写真 ----
function LfnTalkPhoto({ scene, look, name, cap }) {
  const ref = React.useRef(null), [{ w: W, h: H }, setSize] = React.useState({ w: 0, h: 0 });
  React.useLayoutEffect(() => lfnTalkBox(ref, setSize), []);
  const w = Math.round(Math.min(W * 0.86, 520, Math.max(150, (H - 38 - 48) * 1.12))), h = Math.round(Math.min(w / 1.12, H - 38 - 40));
  const ids = scene.ids.slice(0, 4), sleep = ids.length === 1 && (scene.sleep || []).includes(ids[0]);
  return (<div ref={ref} className="lft-album lfn-stage" data-look={look}>
    <LfnTalkGround scene={{ ...scene, ids }} look={look} W={W} H={H}/><b className="dim"/>
    {H > 0 ? <div className="lft-photo" data-lft-photo style={{ width: w + 18 }}>
      <div className="in" style={{ height: h }}>{sleep ? <AssistantLifeRoomScene id={ids[0]} look={look} people={ids} sleepIds={ids} team={[]} title="" sub="" dock={null} hero/>
        : <AssistantLifeNowStage cast={{ ids, place: scene.place || 'home' }} look={look} photo/>}</div>
      <span className="cap"><b>{name}</b><small>{cap}</small></span></div> : null}
  </div>);
}
// 組の2人ずつが、友情の写真を何枚持っているか(場面の前と後で比べる)
const assistantLifeNowHave = (peerSt, ids) => Object.fromEntries(assistantLifeNowPairs(ids).map(p => [assistantPeerPairKey(...p), (assistantLifeNowPhoto(peerSt, [p]) || { have: 0 }).have]));

// ---- 場面(上の帯・会話・写真)----
function AssistantLifeNowTalk({ scene, look, onClose, onGive, canGive, endLabel = '家へ戻る', onReplay, onGivePair, peerItems, onUseItem }) {
  const peer = useAssistantPeerState(), ref = React.useRef(null), clock = aluClock();
  const [{ w: W, h: H }, setSize] = React.useState({ w: 0, h: 0 }), [slot, setSlot] = React.useState(null), [started, setStarted] = React.useState(false), [album, setAlbum] = React.useState(null);
  React.useLayoutEffect(() => lfnTalkBox(ref, setSize), []);
  // 写真にするのは、友情か仲良し度が上がる会話だけ。見返し・言い合いは、終わったらそのまま戻る
  const keep = !!scene.before && scene.kind !== 'quarrel', last = keep ? '写真を見る' : endLabel;
  React.useLayoutEffect(() => { if (!slot || !H) return undefined; ASSISTANT_PEER_STORE.set({ lifeTalk: { el: slot, scene, look, last, frameH: H } }); return () => ASSISTANT_PEER_STORE.set({ lifeTalk: null }); }, [slot, look, last, H]);
  React.useEffect(() => { if (peer.talking) setStarted(true); }, [peer.talking]);
  const done = started && !peer.talking;
  React.useEffect(() => { if (done && !keep) onClose(); }, [done]);
  const ids = scene.ids.slice(0, 4), name = assistantLifeTypedGroupName({ ids }, assistantLifeName), wide = W > H * 1.15, solo = ids.length === 1;
  const back = () => { if (peer.talking) ASSISTANT_PEER_STORE.set({ stopTalkAt: Date.now() }); if (done || !keep) onClose(); }; // 途中でやめても、上がった分は写真で見せる
  const after = done && keep ? (() => {
    const now = assistantLifeSceneSnap(ids), dPeer = Math.max(0, Math.round(now.peer - scene.before.peer)), dMe = now.me != null && scene.before.me != null ? Math.max(0, Math.round(now.me - scene.before.me)) : 0;
    const pairs = assistantLifeNowPairs(ids), was = scene.before.have || {}, got = pairs.find(p => { const k = assistantPeerPairKey(...p); return was[k] != null && assistantLifeNowPhoto(peer, [p]).have > was[k]; });
    const photo = pairs.length ? assistantLifeNowPhoto(peer, got ? [got] : pairs) : null, near = solo ? assistantLifeNearestReward(ids) : null;
    const gains = [dPeer ? `友情 +${dPeer}` : '', dMe ? `仲良し度 +${dMe}` : ''].filter(Boolean);
    const gotName = got ? assistantPeerPhotoTitle(ASSISTANT_PEER_PHOTOS[photo.have - 1]) : '', who = photo && ids.length > 2 ? `${photo.pair.map(assistantLifeName).join('と')} ` : '';
    const sub = got ? `${who}「${gotName}」が増えました` : photo ? (photo.title ? `${who}「${photo.title}」まで あと ${photo.left}` : '2人の写真は全部そろっています') : near ? `仲良し度 Lv${near.nextLv} まで あと ${near.remain}` : '';
    const open = photo ? () => setAlbum(photo.pair) : null;
    const home = (p) => <PlateButton {...p} wide onClick={onClose} data-lft-home>{endLabel}</PlateButton>;
    return (<>
      <LfnTalkPhoto scene={scene} look={look} name={name} cap={`${lfnTalkPlace(scene)} ${clock.clock}`}/>
      <div className="lfn-panel lft-after" data-lft-after>
        <div className="lfn-photo"><span className="hd"><b>{name}</b></span>
          <span className="lft-gain" data-assistant-life-scene-gain>{gains.length ? gains.map(g => <big key={g}>{g}</big>) : solo ? null : <em>今日はもう上がりきっています</em>}</span>
          {sub ? <small data-lft-next-photo>{sub}</small> : null}
          {photo ? <i><s style={{ width: `${(got ? 1 : photo.rate) * 100}%` }}/></i> : null}</div>
        {got ? <PlateButton tone="pink" wide className="lfn-go" onClick={open} data-lft-open>写真を開く</PlateButton> : home({ tone: 'pink', className: 'lfn-go' })}
        <div className={`lfn-row${ids.length > 2 ? ' long' : ''}`}>
          {ids.length >= 2 ? <PlateButton thin wide disabled={!canGive} icon={<img src="images/home-refresh/items/peer_gift.webp" alt="" draggable={false}/>} onClick={() => onGive(ids)} data-lft-give>贈る</PlateButton> : null}
          {got ? home({ thin: true }) : open ? <PlateButton thin wide onClick={open} data-lft-album>{ids.length > 2 ? `${photo.pair.map(assistantLifeName).join('と')}の写真` : '2人の写真'}</PlateButton> : null}</div>
      </div></>);
  })() : null;
  return (<div className="mhl-scene lft" data-assistant-life-scene={scene.place || 'home'} data-lft={done ? 'after' : 'talk'} data-lft-gift={scene.gift ? '1' : undefined}>
    <div ref={ref} className="alu" data-lft-size={`${H < 640 ? 'low' : ''}${W < 356 ? ' thin' : ''}${wide && W < 620 ? ' mini' : ''}`} data-lft-wide={wide ? '1' : undefined}><style>{ALU_CSS}{LFN_CSS}{LFT_CSS}</style>
      <AluTopBar title={done ? '思い出' : wide ? (scene.title ? <>{name} ・ <span data-assistant-life-scene-rel-title>{scene.title}</span></> : `${name} ・ ${lfnTalkPlace(scene)}`) : solo ? '会話' : ids.length === 2 ? '今のふたり' : '今のみんな'} onBack={back} backProps={{ 'data-assistant-life-close': undefined, 'data-assistant-life-scene-back': '' }}/>
      {after ? <div className="lft-body after" key="after">{after}</div> : <div className="lft-body" key="talk" ref={setSlot}/>}
    </div>
    {album ? <AssistantPeerAlbum pair={album} onClose={() => setAlbum(null)} onReplay={(t) => { setAlbum(null); onReplay(t, null); }} peerItems={peerItems} onUseItem={onUseItem} onGivePair={onGivePair ? (p) => { setAlbum(null); onGivePair(p); } : null}/> : null}
  </div>);
}

const LFT_CSS = `
/* 見守る・話すの上がった量は、終わった後の写真で見せる。贈った時だけは、2人それぞれの札もその場で出す(2026-11-08 社長「物をあげたときの親密度の変動アクションがなかった」)ので、名前の札を左へ寄せて重ねない */
html:has(.lft:not([data-lft-gift])) [data-growth-fx-chips]{visibility:hidden}.lft>.alu{z-index:1}.lft-body{position:relative;flex:1;min-height:0;background:#4b2438}
.lft-view{position:absolute;inset:0;overflow:hidden;cursor:pointer;user-select:none;-webkit-user-select:none}
.lft-who{position:absolute;inset:0;z-index:2;pointer-events:none;transition:filter .2s}.lft-who.quiet{filter:brightness(.74)}
.lft-who>span{position:absolute}.lft-who>span>img{display:block;max-width:none;filter:drop-shadow(0 0 1px #2a1414cc)}
.lfn-stage[data-look="night"] .lft-who:not(.quiet){filter:brightness(.94)}
.lfn-panel.lft-panel{position:absolute;z-index:5;inset:auto 0 0;padding-bottom:calc(12px + var(--mh-sa-bottom,0px));background:var(--rf-st) 0 0/240px,#4b2438}
.lft-words{color:#fff6e6}.lft-panel .lft-words{padding:10px 14px 12px;border:1px solid #946059;border-radius:12px;background:#241320f2}
.lft-words>small{display:block;font-size:11px;font-weight:700;color:#f3d4b9;line-height:1.4}
.lft-words .hd{display:flex;justify-content:space-between;align-items:baseline;gap:8px;white-space:nowrap}.lft-words b{font-size:16px;font-weight:900;color:#ffd977}.lft-words em{font-style:normal;font-size:11px;font-weight:700;color:#f3d4b9}
.lft-words .tx{display:grid;margin-top:2px}.lft-words p{grid-area:1/1;margin:0;font-size:16px;font-weight:700;line-height:1.5;word-break:auto-phrase;text-wrap:pretty}.lft-words p[aria-hidden]{visibility:hidden}
.lft-picks{display:grid;gap:8px}${RF_H} .alu .lft-picks .mhg-plate{min-height:44px;white-space:normal;line-height:1.3}
${RF_H} .alu .lft-view .lft-next{min-height:52px;white-space:nowrap}
.lft-bub,.lft-bar{position:absolute;z-index:6;border:2px solid #f0c87e;border-radius:14px;background:#2a1524f5;box-shadow:0 4px 8px #180c1899}
.lft-bub{padding:9px 14px 12px}.lft-bub::after{content:"";position:absolute;top:30px;width:12px;height:12px;border:solid #f0c87e;border-width:2px 2px 0 0;background:#2a1524}.lft-bub.l::after{right:-8px;transform:rotate(45deg)}.lft-bub.r::after{left:-8px;transform:rotate(225deg)}
.lft-corner{position:absolute;z-index:6;right:calc(14px + var(--mh-sa-right,0px));bottom:calc(12px + var(--mh-sa-bottom,0px));width:210px}
.lft-bar{left:calc(10px + var(--mh-sa-left,0px));right:calc(10px + var(--mh-sa-right,0px));bottom:calc(8px + var(--mh-sa-bottom,0px));display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:12px;align-items:end;padding:7px 12px 10px 14px}
.lft-bar.pick{grid-template-columns:minmax(0,1fr);gap:8px}.lft-bar.pick .lft-picks{grid-auto-flow:column;grid-auto-columns:minmax(0,1fr)}
.lft-bar::after{content:"";position:absolute;top:-8px;left:clamp(20px,calc(var(--tail,50%) - 16px - var(--mh-sa-left,0px)),calc(100% - 32px));width:12px;height:12px;border:solid #f0c87e;border-width:2px 0 0 2px;background:#2a1524;transform:rotate(45deg)}
.lft-body.after{display:flex;flex-direction:column}.lft-body.after>.lft-album{position:relative;inset:auto;flex:1;min-height:0}
.lfn-panel.lft-after{padding-bottom:calc(12px + var(--mh-sa-bottom,0px));background:var(--rf-st) 0 0/240px,#4b2438;grid-template-columns:minmax(0,1fr)}
[data-lft-wide] .lft-body.after{flex-direction:row}[data-lft-wide] .lft-body.after>.lft-album{flex:0 0 55%}[data-lft-wide] .lfn-panel.lft-after{flex:1;align-content:center;border-top:0;border-left:3px solid #e0ad45;padding-right:calc(12px + var(--mh-sa-right,0px))}
.lft-gain{display:flex;flex-wrap:wrap;gap:0 14px;line-height:1.25}.alu .lft-gain big{font-size:20px;font-weight:900;color:#ffd977}.lft-gain em{font-size:13px!important}
.alu .lft-after .lfn-photo small{font-size:13px;white-space:normal;word-break:auto-phrase}
.alu .lft-after .lfn-row.long>:first-child:not(:last-child){flex:0 0 32%}
${RF_H} .alu[data-lft-size~="mini"] .lft-after .lfn-row.long .mhg-plate{padding-inline:4px;font-size:11px}[data-lft-size~="mini"] .lft-after .lfn-row.long .mhg-plate img{display:none}
.lft-album>.dim{position:absolute;inset:0;z-index:3;background:#2a122066}
.lft-photo{position:absolute;z-index:4;left:50%;top:50%;padding:9px 9px 0;border-radius:3px;background:#fff6e2;box-shadow:0 10px 22px #1a0b14aa;transform:translate(-50%,-48%) rotate(-3deg);animation:lftSnap .35s ease-out}
@keyframes lftSnap{0%{opacity:0;transform:translate(-50%,-40%) rotate(3deg) scale(1.06)}}
.lft-photo::before{content:"";position:absolute;z-index:5;left:50%;top:-11px;width:84px;height:22px;background:#f1d99acc;transform:translateX(-50%) rotate(1deg)}
.lft-photo .in{position:relative;overflow:hidden}.lft-photo .who{animation:none!important}
.lft-photo .cap{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;align-content:center;gap:0 10px;height:38px;line-height:1.3;white-space:nowrap;color:#4b2438;font-size:13px}.lft-photo .cap b{font-weight:900}.lft-photo .cap small{font-size:11px;font-weight:700;color:#8a5a55}
[data-lft-size~="low"] .lfn-panel{gap:8px;padding:8px 10px}[data-lft-size~="low"] .lfn-panel.lft-panel,[data-lft-size~="low"] .lfn-panel.lft-after{padding-bottom:calc(8px + var(--mh-sa-bottom,0px))}${RF_H} .alu[data-lft-size~="low"] .lft-view .lft-next{min-height:46px}[data-lft-size~="low"] .lft-panel .lft-words{padding:7px 12px 9px}
@media(prefers-reduced-motion:reduce){.lft-photo{animation:none}.lft-who{transition:none}}
`;
