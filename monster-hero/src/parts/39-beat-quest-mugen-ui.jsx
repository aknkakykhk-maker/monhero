// ── ビートクエスト: 無限回廊の画面と、保存の窓口へ渡す所(社長 r1226-692「見取り図の形で作る」)。計算は 39-beat-quest-mugen.jsx ──
//   画面は4つ: 入口 / 3つの扉(と番人の前) / 番人をたおした後 / 持ち帰った物。どれを出すかは、覚えている記録と今の戦いだけで決まる
const BEAT_QUEST_MUGEN_AT = { v: false }; // 無限回廊を開いている間の印(演奏から戻ると画面が作り直されるため)。保存しない
const beatQuestMugenStartGo = (from) => beatQuestCut({ quick: true }, () => BEAT_QUEST_STORE.update((s) => beatQuestMugenStart(s, from, (Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0)));
const beatQuestMugenEnterGo = (at, foe) => beatQuestCut(foe && foe.kind === 'boss' ? { foe } : { quick: true }, () => BEAT_QUEST_STORE.update((s) => beatQuestMugenEnter(s, at)));
const beatQuestMugenBackGo = () => beatQuestCut({ quick: true }, () => BEAT_QUEST_STORE.update(beatQuestMugenBack));
const beatQuestMugenDownGo = () => beatQuestCut({ quick: true }, () => BEAT_QUEST_STORE.update(beatQuestMugenDown));
const beatQuestMugenLeaveGo = (won) => BEAT_QUEST_STORE.update((s) => beatQuestMugenLeave(s, won));
const beatQuestMugenPause = () => BEAT_QUEST_STORE.update((s) => (s.battle && s.battle.over && s.battle.run && s.battle.run.mugen ? { battle: null } : null));
const beatQuestMugenOutClose = () => BEAT_QUEST_STORE.update(() => ({ battle: null, mugenOut: null }));

// 絵(社長 r1226-717)。背景は縦横で別の絵。door-<種類>-open は開いた扉で、開いた所は透けている
const BEAT_QUEST_MUGEN_ARTS = Object.freeze({
  'bag-1': 'images/beat-quest-mugen/bag-1.webp', 'bag-2': 'images/beat-quest-mugen/bag-2.webp', 'bag-3': 'images/beat-quest-mugen/bag-3.webp', 'door-elite-open': 'images/beat-quest-mugen/door-elite-open.webp',
  'door-item-open': 'images/beat-quest-mugen/door-item-open.webp', 'door-material-open': 'images/beat-quest-mugen/door-material-open.webp', 'door-rest-open': 'images/beat-quest-mugen/door-rest-open.webp', 'door-weapon-open': 'images/beat-quest-mugen/door-weapon-open.webp',
  'guard-seal-1': 'images/beat-quest-mugen/guard-seal-1.webp', 'guard-seal-2': 'images/beat-quest-mugen/guard-seal-2.webp', 'guard-seal-3': 'images/beat-quest-mugen/guard-seal-3.webp', 'mugen-1-h': 'images/beat-quest-mugen/mugen-1-h.webp',
  'mugen-1-v': 'images/beat-quest-mugen/mugen-1-v.webp', 'mugen-2-h': 'images/beat-quest-mugen/mugen-2-h.webp', 'mugen-2-v': 'images/beat-quest-mugen/mugen-2-v.webp', 'mugen-3-h': 'images/beat-quest-mugen/mugen-3-h.webp',
  'mugen-3-v': 'images/beat-quest-mugen/mugen-3-v.webp', 'mugen-4-h': 'images/beat-quest-mugen/mugen-4-h.webp', 'mugen-4-v': 'images/beat-quest-mugen/mugen-4-v.webp', 'mugen-5-h': 'images/beat-quest-mugen/mugen-5-h.webp',
  'mugen-5-v': 'images/beat-quest-mugen/mugen-5-v.webp', 'mugen-door-h': 'images/beat-quest-mugen/mugen-door-h.webp', 'mugen-door-v': 'images/beat-quest-mugen/mugen-door-v.webp', 'mugen-guard-a-h': 'images/beat-quest-mugen/mugen-guard-a-h.webp',
  'mugen-guard-a-v': 'images/beat-quest-mugen/mugen-guard-a-v.webp', 'mugen-guard-b-h': 'images/beat-quest-mugen/mugen-guard-b-h.webp', 'mugen-guard-b-v': 'images/beat-quest-mugen/mugen-guard-b-v.webp', 'mugen-stairs-h': 'images/beat-quest-mugen/mugen-stairs-h.webp',
  'mugen-stairs-v': 'images/beat-quest-mugen/mugen-stairs-v.webp', 'next-stairs': 'images/beat-quest-mugen/next-stairs.webp',
});
const beatQuestMugenPart = (name) => BEAT_QUEST_MUGEN_ARTS[name] || '', beatQuestMugenArt = (name, wide = beatQuestWideNow()) => beatQuestMugenPart(`${name}-${wide ? 'h' : 'v'}`);
const BEAT_QUEST_MUGEN_DOOR_ART = Object.freeze({ arm: ['weapon', 886], mats: ['material', 891], item: ['item', 891], strong: ['elite', 845], rest: ['rest', 848] }); // [絵の名前, 足もとの高さ(絵の高さ 900 のうち)]。足もとは、いちばん低い 891 にそろえて並べる
// 音(社長 r1226-729「この音で組み込む」)。大きさは効果音の設定に従う
const BEAT_QUEST_MUGEN_DOOR_SE = Object.freeze({ arm: 'iron', mats: 'crystal', item: 'shop', strong: 'black', rest: 'leaves', guard: 'gate' });
const beatQuestMugenSe = (name, db = 0) => { if (!name || typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.fgPlaySeFile !== 'function') return; const t = Date.now(); void Promise.resolve(Audio_.fgPlaySeFile(`audio/se-x-maze-${name}.mp3`, { db, wanted: () => Date.now() - t < 600 })).catch(() => {}); };
const beatQuestMugenSeal = (floor) => beatQuestMugenPart(`guard-seal-${floor <= 10 ? 1 : floor <= 25 ? 2 : 3}`);
// 持ち帰る袋の3段。拾った物の多さで替える(かけらは数えない)
const beatQuestMugenSack = (bag) => { const sum = (o) => Object.values(o).reduce((n, v) => n + v, 0), n = (bag.arms.length + bag.gears.length) * 3 + sum(bag.items) * 2 + sum(bag.mats); return beatQuestMugenPart(`bag-${n < 30 ? 1 : n < 80 ? 2 : 3}`); };
// 扉の中の影の大きさと位置。絵ごとに余白・縦横の比・足もとの高さが違うので、絵の中で体のある所を測った表から決める(社長「シルエットのバランスが悪い」)
//   [左, 上, 右, 下, 体の重さの真ん中の横, 絵の横÷縦]。どれも絵の幅・高さを1とした数。測り直し・ずれの検査: tools/mode/beat-quest-mugen-check.js
const BEAT_QUEST_MUGEN_BODY = Object.freeze({
  Mocchi: [0.183, 0.051, 0.827, 0.932, 0.502, 1], Tiger: [0.248, 0.147, 0.97, 0.875, 0.543, 1], Pixie: [0.271, 0.136, 0.753, 0.947, 0.5, 1], Golem: [0.129, 0.053, 0.872, 0.901, 0.5, 1],
  Suezo: [0.244, 0.225, 0.757, 0.893, 0.5, 1], Ham: [0.242, 0.054, 0.758, 0.945, 0.509, 1], Pandora: [0.025, 0.007, 0.947, 0.961, 0.512, 0.667], Jack: [0, 0, 0.999, 1, 0.5, 1.164],
  Kyubi: [0.003, 0.001, 0.999, 1, 0.501, 0.861], Eiki: [0, 0, 1, 1, 0.494, 0.841], Ark: [0.054, 0.207, 0.946, 0.793, 0.524, 1], Dreamy: [0, 0.001, 0.998, 0.999, 0.451, 0.699],
  Mitarashi: [0.095, 0.069, 0.905, 0.935, 0.5, 1], MelWhip: [0.002, 0.001, 1, 0.999, 0.496, 0.692], Undine: [0.214, 0.01, 0.915, 0.979, 0.514, 0.667], Orihime: [0.001, 0.001, 0.999, 1, 0.548, 0.868],
  Illumine: [0, 0.001, 0.999, 1, 0.498, 0.865], Snegurochka: [0.283, 0.054, 0.717, 0.945, 0.51, 1], Oboro: [0.046, 0.083, 0.954, 0.917, 0.507, 1], Mia: [0.006, 0.01, 0.996, 0.952, 0.503, 0.667],
  Zan: [0.075, 0.049, 0.924, 0.951, 0.499, 1], Ghost: [0, 0.001, 0.998, 0.999, 0.514, 0.671], Iblis: [0.056, 0.054, 0.902, 0.786, 0.5, 1], Monol: [0.205, 0.046, 0.794, 0.954, 0.499, 1],
  Yggdrasil: [0.001, 0.001, 0.999, 1, 0.498, 0.828], KenshiMocchi: [0.122, 0.051, 0.879, 0.955, 0.499, 1], Plant: [0.051, 0.14, 0.949, 0.86, 0.499, 1], Yaobikuni: [0.239, 0.003, 0.893, 0.979, 0.515, 0.667],
  Spooky: [0.001, 0.001, 0.999, 0.999, 0.473, 0.841], Melody: [0.001, 0, 1, 1, 0.479, 0.806], Kuromy: [0, 0, 1, 1, 0.518, 0.62], Floriel: [0.032, 0.048, 0.967, 0.941, 0.498, 1] });
// 幅は、開いた所(.o)の約8割(横長の体は92%まで・細い体も72%より細くしない)。足は3枚とも同じ線。返すのは <img> の style。番人の部屋では .o を大きくして同じ式を使う
const beatQuestMugenShade = (sp) => {
  const [x0, y0, x1, y1, mid, pic] = BEAT_QUEST_MUGEN_BODY[sp] || [0, 0, 1, 1, 0.5, 1], fx = x1 - x0, asp = fx * pic / (y1 - y0), w = Math.min(0.8 + 0.12 * Math.max(0, Math.min(1, (asp - 1) / 0.2)), Math.max(0.72, Math.sqrt(0.87 * asp)));
  const lean = Math.max(-1, Math.min(1, ((x0 + x1) / 2 - mid) / fx * w / ((0.98 - w) / 2))) * (0.98 - w) / 2; // 尾や傘で片寄る体は、体の重い所を真ん中へ寄せる(開いた所の端 1% は空ける)
  const n = (v) => Math.round(v * 10000) / 10000, b = `min(${n(w * 100)}cqw, ${n(94 * asp)}cqh)`; // b … 体の幅
  return { width: `calc(${b} * ${n(1 / fx)})`, left: `calc(50% - ${b} * ${n(0.5 + x0 / fx - lean / w)})`, bottom: `calc(var(--foot) - ${b} * ${n((1 - y1) / fx / pic)})` };
};

// ── 今週の順位(深さ) ── 送るのは、ランキングの印(beatQuestRankOn)が入っている時だけ。クリアした最深の階と、その時の隊を送る。同じ階なら先に着いた人が上
//   今の順位は、送った返事に入っている。同じ階をもう一度送っても記録は変わらないので、開いた時は今の順位を聞くためにも送る
const BEAT_QUEST_MUGEN_RANK = { week: '', at: 0, place: 0, busy: false };
const beatQuestMugenRankSend = () => { // 送った印は、送り始めたデータにだけ付ける。印を書き終えるまで、データの切り替えは待つ(beatQuestRankFlush と同じ)
  const owner = typeof beatQuestSlotToken === 'function' ? beatQuestSlotToken() : null; if (owner && !beatQuestSlotCanAct(owner)) return Promise.resolve(null);
  const send = (async () => {
  const store = BEAT_QUEST_STORE, m = beatQuestMugenNow(store.get()), R = BEAT_QUEST_MUGEN_RANK; if (!beatQuestMugenOn() || !beatQuestRankOn() || !m.best || R.busy || (R.week === m.week && R.place && m.best <= m.sent && Date.now() - R.at < 60000)) return null;
  R.busy = true; const res = await beatQuestRankPut({ kind: 'depth', score: m.best, party: m.by, period: m.week }).catch(() => null); R.busy = false;
  if (!res || (res.ok !== true && !BEAT_QUEST_RANK_GIVE_UP.includes(res.reason))) return res; // 通信・回数の時は、次に開いた時にもう一度
  if (store !== BEAT_QUEST_STORE) return res;
  if (res.ok === true) Object.assign(R, { week: m.week, place: Number(res.place) || 0, at: Date.now() });
  if (m.sent < m.best) await BEAT_QUEST_STORE.update((s) => { const n = beatQuestMugenNow(s); return s.mugenOk && n.week === m.week && n.sent < m.best ? { mugen: { ...n, sent: m.best } } : null; }, { settlingOwner: owner });
  return res;
  })();
  return owner ? beatQuestSlotTrack(send) : send;
};

const BEAT_QUEST_MUGEN_CSS = `
.bqmg{--旅紙:url("images/ui/beat-quest-battle/battle-foe-note.png");--旅木:url("images/ui/beat-quest-battle/battle-btn.png");--旅墨:#35291b;height:100%;display:flex;flex-direction:column;overflow:hidden;background:#272b22;color:#fff3d5;font-weight:700}
.bqmg *{box-sizing:border-box}.bqmg p{margin:0}.bqmg .mh-screen-head{flex:none;min-height:50px;margin:0;padding:3px 8px;border:0;background:#283a31 url("images/ui/beat-quest-battle/battle-header.png") center/cover}
.bqmg .mh-screen-head button{min-width:44px;min-height:44px;color:#fff3d5}.bqmg .mh-screen-head :is(.mh-button,[data-rhythm-orientation-toggle]){border:0;border-radius:0;background:none;box-shadow:none}.bqmg .mh-screen-head [data-rhythm-orientation-toggle]{border:0 solid transparent;border-image:var(--旅木) 24 fill/10px}.bqmg .rt{font-size:13px;font-weight:900;white-space:nowrap}
.bqmg .st{position:relative;flex:1 1 0;min-height:0;overflow:hidden}.bqmg .st>.pic{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.bqmg .side{flex:none;display:grid;gap:8px;padding:8px 12px calc(10px + var(--mh-sa-bottom,0px));background:#272b22}
.bqmg .big{position:relative;z-index:1;font-size:clamp(40px,16cqi,64px);line-height:1.05;font-weight:900;font-variant-numeric:tabular-nums;color:#ffe08a;text-shadow:0 3px 0 #3b2614,0 0 2px #3b2614;white-space:nowrap}
.bqmg .big.s{font-size:clamp(28px,9.6cqi,40px)}.bqmg .st{container-type:size}.bqmg .top{position:absolute;z-index:1;left:0;right:0;top:3cqh;display:grid;justify-items:center;gap:6px;text-align:center}
.bqmg .tag{padding:4px 10px;background:#16120fdd;color:#fff3d5;font-size:13px}
.bqmg .team{position:absolute;left:0;right:0;bottom:0;height:44cqh;display:grid;grid-template:minmax(0,1fr)/repeat(3,minmax(0,1fr));align-items:end;padding:0 2cqi 1cqh}.bqmg .team .art{width:100%;height:100%;min-height:0;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 6px 3px #0008)}.bqmg .team>span{display:block;height:86%;min-width:0}.bqmg .team>span:nth-child(2){height:100%;margin:0 -8%}
.bqmg .paper{border:0 solid transparent;border-image:var(--旅紙) 24 fill/12px;color:var(--旅墨);padding:10px 14px}
.bqmg .facts{display:grid;grid-template-columns:repeat(3,auto);justify-content:space-between;gap:8px}.bqmg .facts small{display:block;font-size:11px;line-height:16px}.bqmg .facts b{font-size:20px;line-height:28px;font-weight:900;white-space:nowrap}.bqmg .facts .its{display:flex;align-items:center;min-width:44px;min-height:44px;margin:-8px 0 -8px;padding:0;background:none;border:0;color:inherit;font-size:11px;font-weight:700;text-align:left}.bqmg .facts .its .ic{display:flex;min-height:28px}.bqmg .facts .its img{width:28px;height:28px;object-fit:contain}
.bqmg .two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px}.bqmg .side .mhg-plate{width:100%;min-width:0;padding-inline:4px}.bqmg .nt{font-size:11px;line-height:16px;text-align:center;word-break:auto-phrase}
.bqmg .steps{display:flex;align-items:center;justify-content:center;gap:4px;font-size:13px}.bqmg .steps i{width:28px;height:28px;display:grid;place-items:center;background:#0b0907b0;color:#e8dcc0;font-style:normal;font-weight:900}.bqmg .steps .ok{background:#8c6b2d;color:#fff}.bqmg .steps .now{background:#ffe08a;color:#3b2614}.bqmg .steps .g{width:36px;height:36px;overflow:hidden;border:2px solid #b8443a}.bqmg .steps .g.now{border-color:#fde047}.bqmg .steps .g img{width:100%;height:100%;object-fit:cover}
.bqmg .ask{font-size:20px;line-height:28px;font-weight:900;text-shadow:0 2px 3px #000,0 0 2px #000}
.bqmg .lay{position:absolute;inset:0;--top:clamp(80px,15.5cqh,118px);--k:.62;--dh:min(96cqw,calc(100cqh - var(--top) - 80px - 19cqh));--dw:calc(var(--dh) / 1.5);--up:calc(var(--dh) * .06);--base:calc(var(--top) + var(--dh) * .99)}
.bqmg .lay.go{animation:bqmgGo .62s cubic-bezier(.5,0,.8,.6) both}@keyframes bqmgGo{70%{opacity:1}to{transform:scale(3);opacity:.25}}.bqmg .lay.guard.go{animation-name:bqmgNear}@keyframes bqmgNear{70%{opacity:1}to{transform:scale(1.7);opacity:.25}}
.bqmg .wall{--h:max(calc(100cqw * var(--r)),calc((100cqh - var(--base)) / .36),calc(var(--base) / .6));position:absolute;left:50%;top:calc(var(--base) - var(--h) * var(--line) - var(--up,0px) - 8px);height:var(--h);width:auto;max-width:none;transform:translateX(-50%)}
.bqmg .doors{position:absolute;inset:0;pointer-events:none}
.bqmg .door{position:absolute;top:var(--top);width:calc(100cqw / 3);display:grid;grid-template:var(--dh) auto/100%;justify-items:center;padding:0;border:0;background:none;color:#fff3d5;font:inherit;pointer-events:auto;transition:left .36s cubic-bezier(.3,.7,.3,1),z-index 0s .12s}.bqmg .door.s0{left:0;--dx:-3.6cqw}.bqmg .door.s1{left:calc(100cqw / 3);z-index:2}.bqmg .door.s2{left:calc(200cqw / 3);--dx:3.6cqw}
.bqmg .dr{position:relative;display:block;width:var(--dw);height:var(--dh);transform-origin:50% 100%;transition:transform .36s cubic-bezier(.3,.7,.3,1),filter .36s}.bqmg .door:not(.s1) .dr{transform:translate(var(--dx,0px),calc(var(--up) * -1)) scale(var(--k));filter:brightness(.72)}.bqmg .door.s1:active .dr{transform:translateY(3px)}.bqmg .door:not(.s1):active .dr{filter:brightness(.95)}
.bqmg .dr::before{content:'';position:absolute;left:4%;right:4%;bottom:-1.5%;height:6%;border-radius:50%;background:#000a;filter:blur(4px)}
.bqmg .dr .in{position:absolute;left:20%;width:60%;top:28.4%;height:70.2%;overflow:hidden;background:#0d0f16}.bqmg .dr .in img{position:absolute;left:0;bottom:0;width:100%;height:112%;object-fit:cover;object-position:50% 100%;filter:brightness(1.35)}
.bqmg .dr .fr{position:absolute;inset:0;width:100%;height:100%}
.bqmg .o{position:absolute;left:34.1%;width:31.6%;top:30%;bottom:7.6%;container-type:size;--foot:0px}.bqmg .o .gd{position:absolute;left:6%;width:88%;height:12cqw;bottom:-6cqw;border-radius:50%;background:#000b;filter:blur(2px)}.bqmg .dr .o::before{content:'';position:absolute;left:-12%;right:-12%;bottom:-8cqw;height:170cqw;background:radial-gradient(closest-side,#ffe9b8b0,#ffe9b800)}.bqmg .o .foe{position:absolute;max-width:none;height:auto;filter:brightness(0) drop-shadow(0 0 2px #fff9)}.bqmg .o .bud{position:absolute;left:10%;bottom:0;width:80%}
.bqmg .door .pl{position:relative;z-index:1;width:calc(100% - 6px);display:grid;align-content:center;justify-items:center;gap:1px;min-height:58px;margin:7px 0 0;padding:5px 2px;border:0 solid transparent;border-image:var(--旅木) 24 fill/12px;font-size:13px;line-height:18px}.bqmg .door .pl b{display:flex;align-items:center;justify-content:center;gap:3px;font-weight:900;white-space:nowrap}.bqmg .door.s1 .pl{border-image-source:url("images/ui/beat-quest-battle/battle-btn-selected.png")}.bqmg .door .pl b i{font-size:11px;font-style:normal;color:#fde047}.bqmg .door .pl span{display:flex;align-items:center;gap:3px;min-height:24px;font-size:11px;white-space:nowrap}.bqmg .door .pl span :is(img,svg){width:24px;height:24px;object-fit:contain}
.bqmg .lay .team{top:calc(var(--base) + 76px);height:auto;padding-bottom:1.4cqh}@container (max-height:430px){.bqmg .lay .team{display:none}.bqmg:not(.w) .lay:not(.guard){--dh:min(96cqw,calc(100cqh - var(--top) - 76px))}}
.bqmg .lay.guard{--top:clamp(86px,17cqh,128px);--base:77cqh;--up:0px}.bqmg .big1{position:absolute;inset:0;width:100%;padding:0;border:0;background:none;color:#fff3d5;font:inherit}.bqmg .big1 .o{--ow:min(62cqw,46cqh);left:calc(50% - var(--ow) / 2);width:var(--ow);top:auto;bottom:calc(100cqh - var(--base) - 5cqh);height:calc(var(--base) - var(--top) + 3cqh)}.bqmg .big1 .o .foe{filter:brightness(0) drop-shadow(0 0 3px #ffe9b0)}
.bqmg .big1 .pl{position:absolute;left:50%;bottom:max(6px,1.6cqh);transform:translateX(-50%);display:grid;grid-template-columns:52px auto;align-items:center;gap:0 10px;min-width:210px;padding:8px 18px 8px 12px;border:0 solid transparent;border-image:var(--旅木) 24 fill/12px;text-align:left}.bqmg .big1 .pl img{width:52px;height:52px;grid-row:1/3}.bqmg .big1 .pl b{font-size:20px;line-height:26px;font-weight:900;white-space:nowrap}.bqmg .big1 .pl span{display:flex;align-items:center;gap:4px;font-size:13px;line-height:20px}
.bqmg .stairs{position:absolute;inset:0;z-index:6;overflow:hidden;container-type:size;padding:0;border:0;background:#0b0d14;color:inherit;font:inherit;animation:bqmgFade .3s linear 1.25s both}.bqmg .stairs>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;animation:bqmgDown 1.6s cubic-bezier(.4,0,.7,.7) both}@keyframes bqmgDown{to{transform:scale(1.9) rotate(7deg)}}@keyframes bqmgFade{to{opacity:0}}
.bqmg .stairs span{position:absolute;left:50%;top:50%;transform:translate(-50%,-52%);width:min(92cqw,120cqh,460px);aspect-ratio:3;display:grid;place-items:center;background:url("images/beat-quest-mugen/title.webp") center/contain no-repeat}.bqmg .stairs b{font-size:clamp(30px,10cqw,44px);line-height:1;font-weight:900;color:#ffe08a;text-shadow:0 3px 0 #3b2614,0 0 6px #000}
.bqmg .rec{display:grid;justify-items:center;align-content:center;gap:0;width:min(92cqw,380px,120cqh);aspect-ratio:2.5;padding-top:1%;background:url("images/beat-quest-mugen/record-frame.webp") center/100% 100% no-repeat,linear-gradient(#120d08d9,#120d08d9) center/90% 62% no-repeat}.bqmg .rec small{font-size:13px;line-height:18px}.bqmg .rec .big{font-size:clamp(28px,10.5cqi,42px)}
.bqmg .nx{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}.bqmg .nx img{width:34px;height:34px;margin:-6px 0;object-fit:contain}.bqmg .won{display:flex;align-items:center;gap:8px}.bqmg .won img{width:clamp(52px,20cqi,84px);height:auto}
.bqmg .sack{display:grid;grid-template-columns:84px minmax(0,1fr);gap:8px;align-items:center}.bqmg .sack>img{width:84px;height:84px;object-fit:contain}
.bqmg .hp{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.bqmg .hp>span{display:grid;grid-template-columns:36px minmax(0,1fr);gap:4px;align-items:center;font-size:13px;font-weight:900;font-variant-numeric:tabular-nums}.bqmg .hp img{width:36px;height:36px;object-fit:contain}.bqmg .hp i{display:block;height:8px;background:#0009}.bqmg .hp i i{height:100%;background:#6fbf5a}.bqmg .hp .low i i{background:#e0a23a}.bqmg .hp .dead{opacity:.6}
.bqmg .bagrow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:8px;align-items:center;min-height:44px;font-size:11px}.bqmg .bagrow .loot{flex-wrap:nowrap;justify-content:flex-start;overflow-x:auto;scrollbar-width:none}.bqmg .bagrow .loot>span{flex:none;width:40px;height:40px}.bqmg .side .bagrow .mhg-plate{width:auto;padding-inline:12px}
.bqmg .loot{display:flex;flex-wrap:wrap;justify-content:center;gap:6px}.bqmg .loot>span{position:relative;width:52px;height:52px;display:grid;place-items:center;background:#17120cc9;border-bottom:3px solid var(--r,#9ca3af)}.bqmg .loot>span>:is(img,svg){width:82%;height:82%;object-fit:contain}.bqmg .loot em{position:absolute;right:2px;bottom:0;color:#fff;font:900 13px/16px sans-serif;text-shadow:0 0 2px #000,0 1px 2px #000}.bqmg .loot .new{outline:2px solid #fde047;outline-offset:-2px}.bqmg .loot .u{--r:#60a5fa}.bqmg .loot .r{--r:#c084fc}.bqmg .loot .l{--r:#facc15}
.bqmg .paper .hd{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px;font-size:16px;font-weight:900}.bqmg .paper .hd small{font-size:11px;font-weight:700;white-space:nowrap}.bqmg .paper .loot{max-height:144px;overflow-y:auto;scrollbar-width:none}.bqmg .paper .loot>span{width:44px;height:44px}
.bqmg.low .st{flex-basis:0}.bqmg.w .cols{flex:1 1 0;min-height:0;display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr)}.bqmg.w .cols>.st{height:100%}.bqmg.w .cols>.side{align-content:center;overflow-y:auto}.bqmg:not(.w) .cols{flex:1 1 0;min-height:0;display:flex;flex-direction:column}
.bqmg.w .mh-screen-head{min-height:46px}.bqmg.w .lay{--top:6px;--k:.74;--dh:min(36.6cqw,calc(100cqh - 18px));--up:calc(var(--dh) * .05)}.bqmg.w .door{width:var(--dw);grid-template:var(--dh)/var(--dw)}.bqmg.w .door.s0{left:3cqw;--dx:0px}.bqmg.w .door.s1{left:34cqw}.bqmg.w .door.s2{left:70cqw;--dx:0px}.bqmg.w .dr{transform-origin:0 100%}
.bqmg.w .door .pl{position:absolute;left:calc(var(--dw) * var(--k) - 6px);bottom:calc(var(--up) + 6px);width:auto;min-width:86px;margin:0;padding-inline:4px}.bqmg.w .door.s1 .pl{left:calc(var(--dw) - 8px);bottom:6px;min-width:98px}
.bqmg.w .lay .top{grid-auto-flow:column;align-items:center;justify-content:center;gap:16px}.bqmg.w .lay:not(.guard) .top{left:3cqw;right:3cqw;justify-content:space-between}.bqmg.w .lay .team{display:none}.bqmg.w .lay.guard{--top:46px;--base:84cqh;--up:0px}.bqmg.w .big1 .o{--ow:min(40cqw,62cqh)}.bqmg.w .big1 .pl{left:auto;right:4cqw;bottom:8cqh;transform:none}
.bqmg.w .top{top:6px;gap:0}.bqmg.w .ask{font-size:16px;line-height:22px}.bqmg.w .steps i{width:24px;height:24px}.bqmg.w .steps .g{width:32px;height:32px}.bqmg.w .foot{padding-block:5px 6px;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);align-items:center;gap:14px}.bqmg.w .foot .bagrow{min-height:40px}.bqmg.w .big{font-size:52px}.bqmg.w .rec .big{font-size:40px}.bqmg.w .big.s{font-size:30px}.bqmg.w .team{height:52cqh}
@media(max-width:345px){.bqmg .side{padding-inline:8px}.bqmg .sack{grid-template-columns:64px minmax(0,1fr)}.bqmg .sack>img{width:64px;height:64px}.bqmg .paper{padding:8px 10px}.bqmg .facts b{font-size:16px;line-height:24px}.bqmg .hp{gap:6px}.bqmg .hp>span{font-size:11px}}`;

// 拾った物の並び。hot … 今拾ったばかりの物(黄のふち)
const BeatQuestMugenLoot = ({ bag, hot = null }) => {
  const cell = (key, art, n = 0, r = '', on = false) => <span key={key} className={`${r}${on ? ' new' : ''}`}>{art}{n > 1 ? <em className="num">{n}</em> : null}</span>, item = (id) => <img src={BEAT_QUEST_ITEM_PAINT[id]} alt={(BEAT_QUEST_ITEM_BY_ID[id] || {}).name || ''} draggable={false} />;
  const arms = bag.arms.length, gears = bag.gears.length;
  return <div className="loot" data-beat-quest-mugen-loot>
    {bag.arms.map((w, i) => cell(`a${i}`, <img src={bqgWeaponArt(w)} alt="" draggable={false} />, 0, String(w.rarity).toLowerCase(), hot && i >= arms - hot.arms.length))}
    {bag.gears.map((g, i) => cell(`g${i}`, <img src={bqgArmorArt(g.base, bqgRank(g))} alt="" draggable={false} />, 0, String(g.rarity).toLowerCase(), hot && i >= gears - hot.gears.length))}
    {Object.entries(bag.items).filter(([id]) => BEAT_QUEST_ITEM_PAINT[id]).map(([id, n]) => cell(`i${id}`, item(id), n, '', hot && !!hot.items[id]))}
    {Object.entries(bag.mats).filter(([id]) => BEAT_QUEST_MAT_ART[id]).map(([id, n]) => cell(`m${id}`, bqqMatImg(id), n, '', hot && !!hot.mats[id]))}
    {bag.shard ? cell('s', BQG_SHARD, bag.shard, '', hot && !!hot.shard) : null}</div>;
};
const BeatQuestMugenTeam = ({ members }) => <div className="team" data-bq-room="row" aria-hidden="true">{[members[0], members[1], members[2]].map((m, i) => <span key={i}>{m ? <BeatQuestBody m={m} className="art" /> : null}</span>)}</div>;
// 今の区切り(5階)の進み。番人の顔は、その区切りに入った時から見える
const BeatQuestMugenSteps = ({ floor, week }) => {
  const from = Math.floor((floor - 1) / BEAT_QUEST_MUGEN.band) * BEAT_QUEST_MUGEN.band, sp = beatQuestMugenGuardOf(floor, week);
  return <div className="steps" role="img" aria-label={`番人の${beatQuestMonName(sp)}まで あと${from + BEAT_QUEST_MUGEN.band - floor}階`}>{Array.from({ length: BEAT_QUEST_MUGEN.band }, (_, i) => from + i + 1).map((n) => <i key={n} className={`${beatQuestMugenIsGuard(n) ? 'g' : ''}${n < floor ? ' ok' : n === floor ? ' now' : ''}`}>{beatQuestMugenIsGuard(n) ? <img src={beatQuestFaceSrc(sp)} alt="" draggable={false} /> : n}</i>)}</div>;
};
const BEAT_QUEST_MUGEN_GAIN = Object.freeze({ arm: '1本', item: '1つ', strong: 'ごほうび2倍', rest: `ライフ +${Math.round(BEAT_QUEST_MUGEN.rest * 100)}%` });
// 階を下りる場面。同じ階では1回だけ。押すと飛ばせる
const BEAT_QUEST_MUGEN_DOWN = { key: '', guard: '' };
const BeatQuestMugenStairs = ({ id, floor, wide, guard = false }) => {
  const [on, setOn] = React.useState(() => BEAT_QUEST_MUGEN_DOWN.key !== id && beatQuestFxLen() !== 'none' && !(typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches));
  React.useEffect(() => { BEAT_QUEST_MUGEN_DOWN.key = id; if (!on) return undefined; beatQuestMugenSe('stairs'); const t = setTimeout(() => setOn(false), 1560); return () => clearTimeout(t); }, []);
  React.useEffect(() => { if (!on && guard && BEAT_QUEST_MUGEN_DOWN.guard !== id) { BEAT_QUEST_MUGEN_DOWN.guard = id; beatQuestMugenSe('keeper'); } }, [on]); // 番人の姿が見えた時
  return on ? <button type="button" className="stairs" data-beat-quest-mugen-stairs aria-label={`地下${floor}階へ`} onClick={() => setOn(false)}><img src={beatQuestMugenArt('mugen-stairs', wide)} alt="" draggable={false} /><span><b>地下{floor}階</b></span></button> : null;
};
const BeatQuestMugenScreen = ({ st, onBack }) => {
  const wide = useBeatQuestWide(), [busy, setBusy] = React.useState(false), [bad, setBad] = React.useState(false), [sure, setSure] = React.useState(false), [near, setNear] = React.useState(null), [rank, setRank] = React.useState(false), [, setPlaced] = React.useState(0), [front, setFront] = React.useState({ key: '', at: [0, 1, 2] }); // front … 扉ごとの置き場所(1が手前の真ん中)。階が替わったら元の並びに戻す。near … 選んだ扉へ近づいている間の、寄る先
  const m = beatQuestMugenNow(st), r = m.run, b = st.battle && st.battle.run && st.battle.run.mugen ? st.battle : null, out = st.mugenOut || null, ready = beatQuestMugenReady(st), field = beatQuestFieldParty(st.party, st.starter), set = beatQuestItemSetOf(st);
  const go = async (fn) => { if (busy) return; setBusy(true); setBad(false); const ok = await Promise.resolve(fn()).catch(() => false); setBusy(false); setSure(false); setNear(null); if (!ok) setBad(true); };
  const warn = !ready ? <p className="mhqg-warn" role="alert">記録を読み込めません。入口に戻って、開き直してください。</p> : bad ? <p className="mhqg-warn" role="alert">保存できませんでした。もう一度お試しください。</p> : null;
  const frame = (name, head, stage, side, foot = false) => <div data-mh-screen data-beat-quest-mugen={name} className={`bqmg${wide ? ' w' : ''}`}><ViewCss>{BEAT_QUEST_MUGEN_CSS}</ViewCss>
    <ScreenHead title={head[0]} onBack={head[1]} backLabel={head[2]} compact disabled={busy} right={beatQuestHeadRight(head[3] ? <span className="rt">{head[3]}</span> : null)} />
    {foot ? <><div className="st">{stage}</div><div className="side foot">{side}</div></> : <div className="cols"><div className="st">{stage}</div><div className="side">{side}</div></div>}</div>;
  const pic = (f) => <img className="pic" src={beatQuestMugenArt(f, wide)} alt="" draggable={false} />;
  // 入口・番人の後・持ち帰った所で、まだ送っていない深さを送る(扉の間は送らない)
  const sendAt = out ? 'out' : !r || !b ? 'gate' : r.at === 'camp' ? 'camp' : '';
  React.useEffect(() => { let on = true; if (sendAt) void beatQuestMugenRankSend().then((v) => { if (on && v) setPlaced((n) => n + 1); }); return () => { on = false; }; }, [sendAt, m.best]);
  const place = BEAT_QUEST_MUGEN_RANK.week === m.week ? BEAT_QUEST_MUGEN_RANK.place : 0;
  // 持ち帰った物(帰った・倒れた)
  if (out) return frame('out', ['無限回廊', () => void go(beatQuestMugenOutClose), '入口へ'], <>{pic(beatQuestMugenScene(out.at))}<div className="top"><span className="tag">{out.home ? '番人をたおして帰った' : 'ここで引き返した'}</span><p className="big">地下{out.at}階</p></div><BeatQuestMugenTeam members={field.members} /></>,
    <><div className="paper"><p className="hd"><span>持ち帰った物</span><small>経験値 +{out.exp.toLocaleString()}</small></p><div className="sack"><img src={beatQuestMugenSack(out.got)} alt="" draggable={false} /><BeatQuestMugenLoot bag={out.got} /></div>{out.got.arms.length || out.got.gears.length || out.got.shard || Object.keys(out.got.items).length ? null : <p className="nt">なし</p>}</div>
      {out.lost ? <p className="nt">番人をたおした後に拾った物は、半分になりました</p> : null}{warn}<PlateButton data-beat-quest-mugen-close disabled={busy} onClick={() => void go(beatQuestMugenOutClose)}>入口へ</PlateButton></>);
  // 入口
  if (!r || !b) {
    const starts = beatQuestMugenStarts(m), last = starts[starts.length - 1], resume = !!r, days = beatQuestWeekDaysLeft();
    return frame('gate', ['無限回廊', onBack, 'クエストへ', `あと${days}日`], <>{pic(beatQuestMugenScene(resume ? r.floor : last))}<div className="top"><div className="rec"><small>今週の最深</small><p className={`big${m.best ? '' : ' s'}`} data-beat-quest-mugen-best={m.best}>{m.best ? `地下${m.best}階` : '—'}</p></div></div><BeatQuestMugenTeam members={field.members} /></>,
      <><div className="paper facts"><button type="button" className="its" data-beat-quest-mugen-rank={place} aria-haspopup="dialog" onClick={() => setRank(true)}><span><small>今週の順位</small><b>{place ? `${place.toLocaleString()}位` : '—'}</b></span></button><p><small>これまでの最深</small><b>{m.all ? `地下${m.all}階` : '—'}</b></p><button type="button" className="its" data-beat-quest-mugen-items disabled={resume} onClick={() => { void beatQuestItemsAsk('bag'); }}><span><small>隊の道具</small><span className="ic">{(resume ? [r.charm, ...r.bag] : [set.charm, ...set.bag]).filter(Boolean).map((id, i) => <img key={i} src={BEAT_QUEST_ITEM_PAINT[id]} alt="" draggable={false} />)}{(resume ? r.charm || r.bag.length : set.charm || set.bag.some(Boolean)) ? null : <b>なし</b>}</span></span></button></div>
        {warn}{resume ? <div className="two"><PlateButton thin data-beat-quest-mugen-quit disabled={busy || !ready} onClick={() => setSure(true)}>やめて帰る</PlateButton><PlateButton data-beat-quest-mugen-resume disabled={busy || !ready} onClick={() => void go(beatQuestMugenBackGo)}>地下{r.floor}階の続き</PlateButton></div>
          : <div className={starts.length > 1 ? 'two' : ''}>{starts.length > 1 ? <PlateButton thin data-beat-quest-mugen-start="1" disabled={busy || !ready} onClick={() => void go(() => beatQuestMugenStartGo(1))}>地下1階から</PlateButton> : null}<PlateButton data-beat-quest-mugen-start={last} disabled={busy || !ready} onClick={() => void go(() => beatQuestMugenStartGo(last))}>地下{last}階から</PlateButton></div>}
        <p className="nt">{resume ? (r.at === 'fight' ? (r.tries >= BEAT_QUEST_MUGEN.tries ? 'この階は2回閉じたので、続きは倒れた時と同じになります' : 'この階の戦いを、始めからもう一度できます(1回だけ)') : '続きから潜れます') : '今週たおした番人の、次の階から始められます'}</p>
        {rank ? <BeatQuestRankSheet st={st} kind="depth" onClose={() => setRank(false)} /> : null}
        {sure ? <ModalSheet size="fit" title="やめて帰る？" onClose={() => setSure(false)} dataProps={{ 'data-beat-quest-mugen-sure': '' }} footer={<><ModalSheetButton back disabled={busy} onClick={() => setSure(false)}>キャンセル</ModalSheetButton><ModalSheetButton kind="go" data-beat-quest-mugen-sure-go disabled={busy} onClick={() => void go(() => beatQuestMugenLeaveGo(r.at === 'camp'))}>帰る</ModalSheetButton></>}>
          <p style={{ margin: 0, fontSize: 13, lineHeight: 1.7 }}>{r.at === 'camp' ? '拾った物を全部持って帰ります。' : '最後の番人をたおしてから拾った物は、半分になります。経験値は全部残ります。'}</p></ModalSheet> : null}</>);
  }
  // 番人をたおした後
  if (r.at === 'camp') return frame('camp', [`地下${r.floor}階`, () => void go(beatQuestMugenPause), '中断'], <>{pic(beatQuestMugenScene(r.floor, true))}<div className="top"><div className="won"><img src={beatQuestMugenSeal(r.floor)} alt="" draggable={false} /><p className="big s">番人をたおした!</p></div></div><BeatQuestMugenTeam members={field.members} /></>,
    <><div className="paper"><p className="hd"><span>持ち帰る物</span><small>経験値 +{r.exp.toLocaleString()}</small></p><div className="sack"><img src={beatQuestMugenSack(r.safe)} alt="" draggable={false} /><BeatQuestMugenLoot bag={r.safe} hot={r.last} /></div>{b.run.keeper ? <p className="nt" data-beat-quest-mugen-keeper>番人の石を1つ手に入れた</p> : null}</div>
      {warn}<div className="two"><PlateButton thin data-beat-quest-mugen-home disabled={busy} onClick={() => { beatQuestMugenSe('bag'); void go(() => beatQuestMugenLeaveGo(true)); }}>持ち帰る</PlateButton><PlateButton data-beat-quest-mugen-next disabled={busy} onClick={() => void go(beatQuestMugenDownGo)}><span className="nx"><img src={beatQuestMugenPart('next-stairs')} alt="" draggable={false} />地下{r.floor + 1}階へ</span></PlateButton></div>
      <p className="nt">次の番人の前で倒れると、ここから後に拾った物は半分になります</p></>);
  // 扉を選ぶ・番人の前
  const F = beatQuestMugenFloor(r.seed, r.floor, r.week), all = beatQuestMugenBagAdd(r.safe, r.loose);
  const shade = (sp) => <span className="o"><i className="gd" />{sp ? <img className="foe" data-beat-quest-mugen-shade={sp} style={beatQuestMugenShade(sp)} src={beatQuestMonImg(sp)} alt="" draggable={false} /> : <img className="bud" src={BEAT_QUEST_ITEM_PAINT.fuyumi} alt="" draggable={false} />}</span>;
  // 押したら、選んだ扉へ近づいてから入る
  const enter = (e, d, at) => { if (busy) return; beatQuestMugenSe(BEAT_QUEST_MUGEN_DOOR_SE[d.id]); const lay = e.currentTarget.closest('.lay'), o = e.currentTarget.querySelector('.o'); let x = o.offsetWidth / 2, y = o.offsetHeight * 0.7, n = o; while (n && n !== lay) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    const still = beatQuestFxLen() === 'none' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches); if (!still) setNear(`${Math.round(x)}px ${Math.round(y)}px`);
    const store = BEAT_QUEST_STORE; void go(async () => { if (!still) await new Promise((ok) => setTimeout(ok, 560)); return store === BEAT_QUEST_STORE && beatQuestMugenEnterGo(at, d.sp ? beatQuestMugenFoe(r.floor, d) : null); }); };
  const icon = (d) => (d.sp ? <BeatQuestElementIcon el={beatQuestElOf(d.sp)} size={20} /> : null);
  // 奥の扉を押すと、手前の扉と入れ替わる。手前の扉を押すと入る(社長 r1226-736)
  const key = `${r.seed}|${r.floor}`, slots = front.key === key ? front.at : [0, 1, 2], swap = (at) => setFront({ key, at: slots.map((s) => (s === 1 ? slots[at] : s === slots[at] ? 1 : s)) });
  const door = (d, at) => { const [art, foot] = BEAT_QUEST_MUGEN_DOOR_ART[d.id], on = slots[at] === 1; return <button key={at} type="button" className={`door s${slots[at]}`} data-beat-quest-mugen-door={d.id} data-beat-quest-mugen-front={on ? '' : undefined} aria-label={`${BEAT_QUEST_MUGEN_DOORS[d.id]}の扉${on ? 'に入る' : 'を手前にする'}`} disabled={busy || !ready} onClick={(e) => (on ? enter(e, d, at) : swap(at))}>
    <span className="dr"><span className="in"><img src={beatQuestMugenArt(d.pic, false)} alt="" draggable={false} /></span>{shade(d.sp)}<img className="fr" style={{ transform: `translateY(${((891 - foot) / 9).toFixed(2)}%)` }} src={beatQuestMugenPart(`door-${art}-open`)} alt="" draggable={false} /></span>
    <span className="pl"><b>{icon(d)}{BEAT_QUEST_MUGEN_DOORS[d.id]}{on ? <i>▶</i> : null}</b><span>{d.id === 'mats' ? <>{bqqMatImg(BEAT_QUEST_MAT_SETS[d.set][0])}{bqqMatImg(BEAT_QUEST_MAT_SETS[d.set][1])}</> : BEAT_QUEST_MUGEN_GAIN[d.id]}</span></span></button>; };
  const g = F.guard, top = <div className="top"><BeatQuestMugenSteps floor={r.floor} week={r.week} /><p className="ask">{g ? '番人が待っている' : 'どの扉に入る?'}</p></div>;
  return frame('doors', [`地下${r.floor}階`, () => void go(beatQuestMugenPause), '中断', m.best ? `今週の最深 ${m.best}` : ''], <><div className={`lay${g ? ' guard' : ''}${near ? ' go' : ''}`} style={near ? { transformOrigin: near } : undefined}>
    <img className="wall" style={{ '--r': wide ? 0.4621 : 2.1641, '--line': g ? (wide ? 0.65 : 0.63) : wide ? 0.63 : 0.62 }} src={beatQuestMugenArt(g ? g.pic : 'mugen-door', wide)} alt="" draggable={false} />{top}
    {g ? <button type="button" className="big1" data-beat-quest-mugen-door="guard" data-beat-quest-mugen-front="" disabled={busy || !ready} onClick={(e) => enter(e, g, 0)}>{shade(g.sp)}<span className="pl"><img src={beatQuestMugenSeal(r.floor)} alt="" draggable={false} /><span>{icon(g)}番人</span><b>{beatQuestMonName(g.sp)}</b></span></button>
      : <><div className="doors">{F.doors.map(door)}</div><BeatQuestMugenTeam members={field.members} /></>}</div>
    <BeatQuestMugenStairs key={`${r.seed}|${r.floor}`} id={`${r.seed}|${r.floor}`} floor={r.floor} wide={wide} guard={!!g} /></>,
    <>{warn}<div className="hp">{b.members.map((x, i) => { const k = x.hpMax ? x.hp / x.hpMax : 0; return <span key={i} className={x.hp <= 0 ? 'dead' : k < 0.35 ? 'low' : ''}><BeatQuestFace m={x} size={36} /><span>{x.hp > 0 ? x.hp.toLocaleString() : '戦闘不能'}<i><i style={{ width: `${Math.round(k * 100)}%` }} /></i></span></span>; })}</div>
      <div className="bagrow"><span>拾った物</span>{beatQuestMugenBagN(all) ? <BeatQuestMugenLoot bag={all} hot={r.last} /> : <span>なし</span>}<BeatQuestItemRestButton b={b} /></div></>, true);
};
// 戦いが終わった後: 経験値と Lv の場面を1回出してから、次の画面へ
const BeatQuestMugenAfter = ({ st, onBack }) => { const b = st.battle, run = b.run; return <BeatQuestGrowGate id={`mugen|${run.seed}`} bg={beatQuestStoryBattleBgStyle(b)} jk={run.hold ? null : run.jkGot} growOf={() => (run.exp > 0 && !run.hold ? beatQuestGrowGained(st, beatQuestFieldParty(st.party, st.starter).members, Math.round(run.exp), run.farmExp || 0) : null)}>{() => <BeatQuestMugenScreen st={st} onBack={onBack} />}</BeatQuestGrowGate>; };
