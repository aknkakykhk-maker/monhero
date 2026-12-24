// ==================== もらう・達成した・買った瞬間の演出(2026-12-22 社長「この形で広げる」) ====================
// 素材は全画面の一新の石(42-refresh-stone.jsx)と、ゲームの円盤石の絵(images/disc-icons/disc-stone-base.PNG の写し・社長 2026-12-22)。印 homeRefreshOn() が入の端末だけで動く。型と場面の一覧: docs/progress/reward-fx-2026-12-22/README.md
//   ふつう   rewardFxCard({ title, rows, se }) … 石の札が下りて、もらった物が並ぶ。ひとりでに消える・下の画面は押せるまま・札を押せばすぐ消える
//   うれしい RewardFxHappy … 円盤石が回り、刻みが灯って数字が替わる。押せば閉じる
//   特別     RewardFxSpecial … 円盤石が降りて割れ、光の中から主役が立つ。押せば最後の形へ・「つぎへ」で閉じる
// ★見た目だけ。保存・もらう処理・画面の切り替えには触らない。呼ぶのは必ず保存が終わったあと。
// ★動かすのは位置と濃さだけ。モンスターは1枚の絵のまま動かし、形は変えない。点滅・画面全体の白い光は使わない
const rewardFxOn = () => typeof homeRefreshOn === 'function' && homeRefreshOn();
const REWARD_FX_MARKS = [[/ダイヤ/, 'gem'], [/プシュケー/, 'shine'], [/セッション/, 'mic'], [/チケット|券/, 'ticket'], [/ビート/, 'note'], [/染色/, 'water'], [/たね/, 'grow'], [/絆/, 'bond'], [/ブリーダー/, 'crown'], [/フレーム/, 'star']];
const rewardFxMarkOf = (name) => (REWARD_FX_MARKS.find(([re]) => re.test(name)) || [0, 'gift'])[1];
// 昔からある報酬は品物の id でなく種類で入っているので、画面に出す名前から品物の刻印を引く
const REWARD_FX_ITEM_NAMES = Object.freeze({ 'ダイヤ': 'diamond_300', '虹のプシュケー': 'rainbow_psyche', '染色もどき': 'dye_mock', '勇者の証': 'hero_proof', '勇者の証片': 'hero_proof_shard', '虹の超越の実': 'transcend_fruit_rainbow', 'ビートP': 'beatPoint', 'ブリーダーP': 'breederPoint', 'カードパック券': 'cardPackTicket' });
const rewardFxItemIdOf = (name) => REWARD_FX_ITEM_NAMES[name] || (BREEDER_MARKET_ITEMS.find((x) => x && x.name === name) || {}).id || '';
// ギフトの報酬1つ → 札の1行(名前と数は、窓に出していた文 giftRewardText と同じ物から取る)
const rewardFxGiftRow = (reward) => {
  const text = giftRewardText(reward), cut = text.lastIndexOf(' ×');
  const name = (cut > 0 ? text.slice(0, cut) : text).replace(/^[^\p{L}\p{N}「]+/u, '');
  return { name, amount: cut > 0 ? text.slice(cut + 1) : '', mark: rewardFxMarkOf(name), type: reward.type, itemId: reward.itemId || rewardFxItemIdOf(name) };
};

// ---------- 出す札の置き場所(1枚だけ。続けて来たら新しいほうに替える) ----------
const REWARD_FX_STORE = { card: null, seq: 0, load: undefined, listeners: new Set() };
const rewardFxEmit = () => REWARD_FX_STORE.listeners.forEach((fn) => { try { fn(); } catch {} });
const rewardFxCard = (card) => {
  if (!rewardFxOn() || !card || !Array.isArray(card.rows) || !card.rows.length) return false;
  REWARD_FX_STORE.card = { ...card, id: ++REWARD_FX_STORE.seq };
  rewardFxEmit();
  rewardFxSe(card.se || 'small');
  return true;
};
// 読む時間: 1種 2.2秒・4種 3.1秒・9種 4.6秒(押せばすぐ消える)
const rewardFxCardMs = (n) => 1900 + Math.min(10, n) * 300;
const REWARD_FX_CARD_MAX = 10;
// 音は場面ごとに1本で、場面の始まりに鳴らす(山の時刻は音の中に入っている。動きの時刻を変えたら音も作り直す・オンガクくん)
//   gift ギフト・ミッション / buy 買った・交換した / regist 登録・フレンド・自己ベスト / small そのほかの報酬(札の既定) / happy Lvアップ / special 初クリア / lifeBond 助手ライフの中で仲良し度Lv・友情Lvが上がった時(happy の代わり・窓口 2026-12-22)
const REWARD_FX_SE = Object.freeze({ gift: 'audio/se-rw-gift.mp3', buy: 'audio/se-rw-buy.mp3', regist: 'audio/se-rw-regist.mp3', small: 'audio/se-rw-small.mp3', happy: 'audio/se-rw-happy.mp3', special: 'audio/se-rw-special.mp3', lifeBond: 'audio/se-lf-bond.mp3',
  train: 'audio/se-su-levelup-s.mp3', train2: 'audio/se-su-levelup-s-2.mp3', train3: 'audio/se-su-levelup-s-3.mp3', train4: 'audio/se-su-levelup-s-4.mp3',
  skill: 'audio/se-rt-enh-line.mp3', skill2: 'audio/se-rt-enh-line-2.mp3', skill3: 'audio/se-rt-enh-line-3.mp3', skill4: 'audio/se-rt-enh-line-4.mp3' });
const rewardFxWarm = (kind) => { if (rewardFxOn() && typeof Audio_ !== 'undefined' && Audio_.preloadSE) Audio_.preloadSE(REWARD_FX_SE[kind]); };
// fromMs … 音の何ミリ秒目から鳴らすか。scene … 動きに合わせる音(読み込みが遅れたら、遅れた分だけ先から鳴らす)。返り値 stop(秒) で小さくして止める
const rewardFxSe = (kind, fromMs = 0, scene = false, { db = 0, lateMs = 1500 } = {}) => {
  const t0 = performance.now(), late = () => performance.now() - t0;
  let off = false, live = null;
  try {
    if (typeof Audio_ !== 'undefined' && Audio_.fgPlaySeFile) Promise.resolve(Audio_.fgPlaySeFile(REWARD_FX_SE[kind], {
      now: true, // 付けないと 0.1秒遅れて、絵の山とずれる
      db,
      wanted: () => !off && (scene || late() < lateMs), // 札の音は、遅れすぎたら鳴らさない
      at: () => (fromMs + (scene && late() > 60 ? late() : 0)) / 1000,
    })).then((h) => { if (h && off) h.stop(0); else live = h; }).catch(() => {});
  } catch { /* 音が出なくても演出は続ける */ }
  return (sec = 0.2) => { off = true; if (live) live.stop(sec); live = null; };
};
// 自分の窓を持つ場面(ログインボーナス)が、開いた時に1回だけ鳴らすための部品
const RewardFxSound = ({ kind = 'small' }) => { useEffect(() => { rewardFxSe(kind); }, []); return null; };

const RF_X = 'html[data-mh-refresh]';
const RF_P = `${RF_X} :is([data-training-result-fx],[data-ally-join-fx],[data-teaching-result-fx],[data-skill-result-fx])`;
// 毎日何度も見る結果なので、新しい見た目では動いている時間を縮める。「そろってから読める時間」は前と同じ(rate は 60-app.jsx の呼ぶ所で決める。1 = そのまま)
const rewardFxPhaseMs = (ms, rate = 0.8) => (ms > 0 && rewardFxOn() ? Math.round(ms * rate) : ms);
// 主役の後ろの光の筋。★マスクは使わない(メモリが足りない端末で外れて、模様が丸ごと見える・70-bootstrap.jsx の .mh-ph-rune と同じ理由)。先が消えるぼかしは SVG の中で塗る
const rewardFxRays = (count, deg, color, alpha) => {
  const at = (d) => `${(Math.cos(d * Math.PI / 180) * 50).toFixed(2)} ${(Math.sin(d * Math.PI / 180) * 50).toFixed(2)}`;
  const rays = Array.from({ length: count }, (_, i) => `M0 0L${at(i * 360 / count)}L${at(i * 360 / count + deg)}Z`).join('');
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100"><radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="50"><stop offset=".26" stop-color="${color}" stop-opacity="${alpha}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><path d="${rays}" fill="url(#g)"/></svg>`)}")`;
};
const rewardFxCss = () => `
@keyframes rwfDrop{0%{opacity:0;transform:translateY(-34px)}70%{opacity:1;transform:translateY(3px)}100%{opacity:1;transform:none}}
@keyframes rwfSet{0%{opacity:0;transform:scale(1.2)}100%{opacity:1;transform:none}}
@keyframes rwfOn{from{opacity:0}to{opacity:1}}
@keyframes rwfOff{from{opacity:1}to{opacity:0}}
@keyframes rwfLift{to{opacity:0;transform:translateY(-14px)}}
@keyframes rwfGleam{0%{opacity:0;transform:translateX(-130%) skewX(-18deg)}25%{opacity:.6}100%{opacity:0;transform:translateX(330%) skewX(-18deg)}}
@keyframes rwfTurn{0%{transform:rotate(-15deg)}70%{transform:rotate(2deg)}100%{transform:none}}
@keyframes rwfOldNum{to{opacity:0;transform:translateY(-26px)}}
@keyframes rwfNewNum{0%{opacity:0;transform:scale(1.5)}100%{opacity:1;transform:none}}
@keyframes rwfFall{0%{opacity:0;transform:translateY(-150px) scale(1.4)}35%{opacity:1}100%{opacity:1;transform:none}}
@keyframes rwfJolt{0%,100%{transform:none}30%{transform:translateY(7px)}65%{transform:translateY(-3px)}}
@keyframes rwfRing{0%{opacity:0;transform:scale(.55)}12%{opacity:.9}100%{opacity:0;transform:scale(var(--to,1.7))}}
@keyframes rwfStand{0%{opacity:0;transform:translateY(26px)}45%{opacity:1}100%{opacity:1;transform:none}}
@keyframes rwfBit{0%{opacity:0;transform:rotate(var(--a)) translateY(var(--f)) rotate(0)}8%{opacity:1}70%{opacity:1}100%{opacity:0;transform:rotate(var(--a)) translateY(var(--r)) rotate(var(--w))}}
@keyframes rwfRock{0%{opacity:0;transform:rotate(var(--a)) translateY(var(--f)) rotate(0)}8%{opacity:1}55%{opacity:1;transform:rotate(var(--a)) translateY(var(--r)) rotate(var(--w))}100%{opacity:0;transform:translateY(150px) rotate(var(--a)) translateY(var(--r)) rotate(var(--w))}}
@keyframes rwfWedge{0%{opacity:0;transform:none}2%{opacity:1}100%{opacity:0;transform:translate(var(--x),var(--y)) rotate(var(--w))}}
@keyframes rwfSlide{0%{opacity:0;transform:translateY(20px)}100%{opacity:1;transform:none}}
@keyframes rwfSpin{to{transform:rotate(360deg)}}
@keyframes rwfMote{0%{opacity:0;transform:translateY(30px)}25%{opacity:.9}100%{opacity:0;transform:translateY(-190px)}}
.rwf,.rwf *{box-sizing:border-box}
.rwf{position:fixed;inset:0;z-index:89000;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:max(12px,var(--mh-sa-top,0px)) 12px max(12px,var(--mh-sa-bottom,0px));color:#fff6dc;font-weight:900;text-align:center;font-variant-numeric:tabular-nums;overflow:hidden;user-select:none}
/* ふつう: 石の札 */
.rwf.small{pointer-events:none}
.rwf.small.bye .rwf-slab{animation:rwfLift .22s ease-in both}
.rwf-slab{position:relative;overflow:hidden;width:100%;max-width:366px;max-height:100%;padding:12px;border:3px solid transparent;border-radius:16px;background:${rfStone('#3a5a4e', 40, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 16px 26px #000b;animation:rwfDrop .26s cubic-bezier(.3,.7,.3,1) both;pointer-events:auto}
.rwf-slab h3{margin:0 0 10px;font-size:20px;line-height:1.3;${RF_CARVE}}
.rwf-slab::after{content:"";position:absolute;inset:0 auto 0 0;width:34%;background:linear-gradient(90deg,#fff0,#fff3c0aa,#fff0);animation:rwfGleam .5s .3s ease-out both;pointer-events:none}
.rwf-rows{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.rwf-row{display:flex;min-width:0;min-height:58px;align-items:center;gap:8px;padding:6px 8px;border-radius:10px;background:${RF_POLISH};box-shadow:inset 0 2px 4px #000,0 0 0 1px #6f8a7e;text-align:left;animation:rwfSet .16s calc(.12s + var(--i)*.03s) ease-out both}
.rwf-row .pic{display:flex;flex:none;width:42px;align-items:center;justify-content:center}
.rwf-row .txt{min-width:0;flex:1}
.rwf-row small{display:block;color:#fff6dc;font-size:13px;line-height:1.25;font-weight:900}
.rwf-row b{display:block;color:#ffd96a;font-size:18px;line-height:1.25;letter-spacing:-.02em}
.rwf-row b.long{font-size:16px}
.rwf-row small span{white-space:nowrap}
.rwf-rows.few{grid-template-columns:minmax(0,1fr)}
.rwf-rows.few .rwf-row{min-height:66px;gap:14px;padding:8px 14px}
.rwf-rows.few .pic{width:60px}
.rwf-rows.few .txt{display:flex;align-items:center;justify-content:space-between;gap:10px}
.rwf-rows.few small{font-size:16px}
.rwf-rows.few b{flex:none;font-size:22px}
.rwf-row .pic>*{max-width:100%}
.rwf-row .pic.item>*{max-width:none;transform:scale(1.45)}
.rwf-row .pic.item>.rwf-monpic{display:block;width:64px;height:64px;transform:none}.rwf-rows.few .pic.item:has(>.rwf-monpic){width:64px}
/* 円盤石 */
.rwf-veil{position:absolute;inset:0;background:radial-gradient(90% 60% at 50% 42%,#10251fd9,#050b09f2);animation:rwfOn .18s both}
.rwf-disc{position:relative;flex:none;width:var(--s);height:var(--s)}
.rwf-disc>*{position:absolute;inset:0}
.rwf-disc .face{border-radius:50%;background:url("images/home-refresh/ui/disc-large.webp") 50% 50%/102% no-repeat;filter:drop-shadow(0 10px 10px #000c)}
.rwf-disc .glow{inset:-24%;border-radius:50%;background:radial-gradient(closest-side,#0000 56%,var(--g,#ffc64a) 68%,#0000 100%);opacity:0}
.rwf-disc svg{width:100%;height:100%;overflow:visible}
.rwf-disc .dim path{stroke:#1a1c1b;stroke-width:3.4;stroke-linecap:round;opacity:.75}
.rwf-disc .lit path{stroke:var(--l,#ffd257);stroke-width:2.8;stroke-linecap:round;animation:rwfOn .12s var(--d) both}
.rwf-well{border-radius:50%;inset:21%!important;background:radial-gradient(circle at 50% 38%,#24423a,#0b1512 78%);box-shadow:inset 0 4px 9px #000,0 0 0 3px #a87a2b,0 0 0 4.5px #0a0d0c}
.rwf-num{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.rwf-num small{font-size:16px;color:#e9dfc4;margin-bottom:2px}
.rwf-num b{font-size:calc(var(--s)*.25);letter-spacing:-.04em;background:linear-gradient(#fff6d2 18%,#ffd257 52%,#d58d1e 86%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 2px 0 #3b2205)}
.rwf-num.w3 b{font-size:calc(var(--s)*.2)}
.rwf-num.old b{background:none;color:#8fa399;filter:none}
.rwf-plate{position:relative;padding:8px 18px;border:3px solid transparent;border-radius:12px;background:${rfStone('#3a5a4e', 90, 60)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;${RF_CARVE}}
.rwf-plate.gold{overflow:hidden;background:${rfStone('#e2b048', 20, 70)};color:#2f1b02;text-shadow:0 1px 0 #fff6;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f}
/* うれしい */
.rwf.happy{--s:min(290px,calc(var(--mh-vh)*.42));--g:color-mix(in srgb,var(--c,#ffc64a) 62%,#0000);z-index:90000}
.rwf.happy>*:not(.rwf-veil){position:relative}
.rwf.happy .rwf-disc{animation:rwfDrop .26s both}
.rwf.happy .face{animation:rwfTurn .42s .32s cubic-bezier(.3,.7,.3,1) both}
.rwf.happy .old{animation:rwfOldNum .2s .34s ease-in both}
.rwf.happy .new{animation:rwfNewNum .22s .52s ease-out both}
.rwf.happy .glow{animation:rwfOn .3s .62s both}
.rwf.happy .ring{border-radius:50%;border:4px solid var(--c,#ffd257);--to:1.5;animation:rwfRing .6s .6s ease-out both}
.rwf.happy .ttl{margin:0 0 20px;font-size:20px;line-height:1.35;animation:rwfSet .2s .06s both}
.rwf.happy .ttl small{display:block;margin-top:2px;font-size:13px;color:#e9dfc4}
.rwf.happy .who{inset:auto;right:-13%;bottom:-9%;width:52%;height:78%;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 6px 5px #000b);animation:rwfStand .3s .66s ease-out both}
.rwf.happy.has-who .rwf-num{right:14%}
.rwf.happy .gots{display:flex;width:100%;max-width:340px;flex-direction:column;align-items:center;gap:8px;margin-top:24px}
.rwf.happy.many{--s:min(230px,calc(var(--mh-vh)*.27))}.rwf.happy.many .ttl{margin-bottom:12px}.rwf.happy.many .gots{flex:0 1 auto;min-height:0;gap:6px;margin-top:18px;padding:3px 3px 6px;overflow-y:auto}.rwf.happy.many .got{flex:none;padding:4px 12px}
.rwf.happy .got{font-size:16px;line-height:1.35;animation:rwfSlide .2s calc(.8s + var(--i)*.12s) both}
.rwf.happy .got small{display:block;font-size:13px;color:#e9dfc4}
.rwf.bye:not(.small){animation:rwfOff .2s both}
/* 特別 */
.rwf.special{--s:min(290px,calc(var(--mh-vh)*.34));--g:#ffc64aa8;z-index:90500}
.rwf.special .rwf-veil{background:radial-gradient(80% 46% at 50% 38%,#2c5145,#08110e 90%),#08110e}
.rwf.special .rwf-veil::after{content:"";position:absolute;inset:0;background:var(--rf-st,none) 0 0/300px;opacity:.7}
.rwf.special>*:not(.rwf-veil){position:relative;flex:none}
.rwf.special .stage{display:flex;width:100%;height:calc(var(--s)*1.36);align-items:flex-end;justify-content:center;animation:rwfJolt .2s .5s both}
.rwf.special .rwf-disc{margin-bottom:calc(var(--s)*.1)}
.rwf.special .drop{animation:rwfFall .3s .22s cubic-bezier(.6,0,.9,.6) both}
.rwf.special .drop>*{position:absolute;inset:0}
.rwf.special .r1,.rwf.special .r2,.rwf.special .r3{border-radius:50%}
.rwf.special .r1{border:5px solid #cdbf9b;--to:1.45;animation:rwfRing .45s .52s ease-out both}
.rwf.special .r2{border:7px solid #ffe49a;--to:2.1;animation:rwfRing .75s 1.36s ease-out both}
.rwf.special .r3{border:3px solid #fff0b4;--to:2.7;animation:rwfRing .95s 1.5s ease-out both}
.rwf.special .fl{inset:auto;left:-15%;bottom:-24%;width:130%;height:34%;border-radius:50%;border:4px solid #fff0b4;--to:1.7;animation:rwfRing .8s 1.46s ease-out both}.rwf.special .fl+.fl{border-width:2px;--to:2.3;animation-delay:1.62s}
.rwf.special .crack path{fill:none;stroke:#ffe49a;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round;animation:rwfOn .1s var(--d) both}
.rwf.special .whole{animation:rwfOff .01s 1.36s both}
.rwf.special .wedge{background:url("images/home-refresh/ui/disc-large.webp") 50% 50%/102% no-repeat;clip-path:var(--p);opacity:0;animation:rwfWedge var(--t) 1.36s cubic-bezier(.15,.7,.5,1) both}
.rwf.special .core{border-radius:50%;background:radial-gradient(circle at 50% 44%,#fff6d2,#ffd257 34%,#c9831c 68%,#6b430f);box-shadow:inset 0 0 0 5px #fff3c0a8,inset 0 0 0 9px #8a5a18;animation:rwfOn .1s 1.34s both}
.rwf.special .core::after{content:"";position:absolute;inset:0;border-radius:50%;background:var(--rf-st,none) 0 0/300px;opacity:.55}
.rwf.special .glow{animation:rwfOn .4s 1.36s both}
.rwf.special .beam{inset:auto;left:50%;top:50%;width:calc(var(--s)*2.9);height:calc(var(--s)*2.9);margin:calc(var(--s)*-1.45);border-radius:50%;animation:rwfOn .4s 1.36s both}
.rwf.special .beam i{position:absolute;inset:0;border-radius:50%;background:${rewardFxRays(16, 8, '#ffe2a3', 0.42)} 50% 50%/100% no-repeat;animation:rwfSpin 26s linear infinite}
.rwf.special .beam i+i{background-image:${rewardFxRays(12, 4, '#fff3c0', 0.24)};animation-duration:38s;animation-direction:reverse}
.rwf.special .mon{--mh-art-py:100%;inset:auto;left:50%;bottom:-3%;width:calc(var(--s)*1.5);height:calc(var(--s)*1.38);margin-left:calc(var(--s)*-.75);animation:rwfStand .36s 1.46s cubic-bezier(.2,.8,.3,1) both}
.rwf.special .mon>*{width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%}
.rwf.special .base{inset:auto;left:-14%;bottom:-17%;width:128%;height:34%;animation:rwfStand .3s 1.4s ease-out both}
.rwf.special .base>i{position:absolute;inset:0;border-radius:50%;background:linear-gradient(#0000 44%,#000a),url("images/home-refresh/ui/disc-large.webp") 50% 50%/102% 102% no-repeat;box-shadow:0 calc(var(--s)*.055) 0 #4a3329,0 calc(var(--s)*.062) 0 2px #0a0d0c,0 calc(var(--s)*.1) 16px 4px #000b,inset 0 3px 0 #ffe49a8c}
.rwf.special .base>b{position:absolute;width:var(--z);height:calc(var(--z)*.8);clip-path:var(--p);background:linear-gradient(#fff3,#0006),url("images/home-refresh/ui/disc-large.webp") var(--bx) var(--by)/220px}
.rwf.special .bit{inset:auto;left:calc(50% - var(--z)/2);top:calc(50% - var(--z)/2);width:var(--z);height:calc(var(--z)*1.3);clip-path:polygon(30% 0,100% 22%,78% 100%,0 70%);background:linear-gradient(#fff3c0,#c98a22);animation:rwfBit var(--t) var(--d) cubic-bezier(.1,.7,.4,1) both}
.rwf.special .bit.st{clip-path:var(--p);background:url("images/home-refresh/ui/disc-large.webp") var(--bx) var(--by)/220px;height:calc(var(--z)*.86);animation-name:rwfRock}
.rwf.special .mote{inset:auto;left:var(--x);bottom:var(--y);width:5px;height:5px;border-radius:50%;background:#ffe49a;animation:rwfMote var(--t) var(--d) ease-out infinite both}
.rwf.special .head{z-index:2;min-width:270px;max-width:100%;margin-top:26px;animation:rwfSet .18s 1.86s ease-out both}
.rwf.special .head::after{content:"";position:absolute;inset:0 auto 0 0;width:34%;background:linear-gradient(90deg,#fff0,#ffffffc0,#fff0);animation:rwfGleam .6s 2.08s ease-out both}
.rwf.special .head small{display:block;font-size:16px;line-height:1.3}
.rwf.special .head b{display:block;font-size:28px;line-height:1.25}
.rwf.special .open{display:flex;align-items:center;gap:12px;width:100%;max-width:340px;margin-top:14px;padding:8px 14px;text-align:left;animation:rwfSlide .24s calc(2.16s + var(--i)*.14s) both}
.rwf.special .open small{display:block;font-size:13px;color:#e9dfc4;line-height:1.35}
.rwf.special .open b{display:block;font-size:20px;line-height:1.3;color:var(--dc,#ffd96a)}
.rwf.special .mhg-plate.mhg-plate{width:100%;max-width:340px;min-height:52px;margin-top:20px;animation:rwfOn .2s 2.4s both}
/* 押してとばす・動きを減らす設定: 最後の形だけ */
.rwf.done *,.rwf.done *::after{animation-duration:.01s!important;animation-delay:0s!important}
.rwf.done :is(.bit,.wedge,.ring,.r1,.r2,.r3,.fl,.crack),.rwf.calm :is(.mote,.beam i+i),.rwf.done .rwf-slab::after,.rwf.done .head::after{display:none}
.rwf.done:not(.calm) .beam i{animation-duration:26s!important}
.rwf.done:not(.calm) .mote{animation-duration:var(--t)!important;animation-delay:var(--d)!important}
.rwf.calm .beam i{animation:none!important}
${rfLand(`R .rwf-slab{max-width:660px}R .rwf-rows{grid-template-columns:repeat(4,minmax(0,1fr))}R .rwf-rows.few{grid-template-columns:repeat(2,minmax(0,1fr))}R .rwf-rows.few[data-n="1"]{grid-template-columns:minmax(0,1fr)}R .rwf-row{min-height:54px}
R .rwf.happy{--s:min(290px,calc(var(--mh-vh)*.62));display:grid;grid-template-columns:auto minmax(0,340px);column-gap:44px;justify-content:center;align-content:center}R .rwf.happy .rwf-disc{grid-row:1/3}R .rwf.happy .ttl{margin:0 0 14px;align-self:end}R .rwf.happy .gots{margin:0;align-self:start}
R .rwf.special{--s:min(290px,calc(var(--mh-vh)*.56));display:grid;grid-template-columns:auto minmax(0,340px);column-gap:max(24px,calc(var(--s)*.3));grid-template-rows:1fr repeat(5,auto) 1fr;justify-content:center;align-content:center}R .rwf.special .stage{grid-row:1/8;width:var(--s);align-self:center}R .rwf.special .head{grid-row:2;grid-column:2;margin-top:0;min-width:0}R .rwf.special .head b{font-size:24px}R .rwf.special .open{grid-row:calc(3 + var(--i));grid-column:2}R .rwf.special .mhg-plate.mhg-plate{grid-row:6;grid-column:2}`, 520)}
@media(orientation:portrait) and (max-height:640px){.rwf.special.two{--s:calc(var(--mh-vh)*.26)}.rwf.special.two .head{margin-top:16px;padding-block:4px}.rwf.special.two .open{margin-top:9px;padding-block:4px}.rwf.special.two .mhg-plate.mhg-plate{margin-top:12px}}
/* 初クリアの演出が全部を覆っている間は、下の結果画面(紙ふぶき・王冠・数字)を描かない。閉じれば出る */
${RF_X}:has([data-reward-first-clear]) [data-champion-screen]{visibility:hidden}
@media(max-width:359px){.rwf-row{gap:6px;padding:6px}.rwf-rows.few .rwf-row{gap:10px;padding:8px 10px}.rwf-row .pic{width:26px}.rwf-row b.long{font-size:14px}.rwf.special .head b{font-size:21px}.rwf.special .head{margin-top:20px}.rwf.special .open{margin-top:12px}}
/* バトルの合間の結果(41-screen-ui.jsx の トレーニング・供モンの加入・アシストカード・固有技)。選ぶ画面の枠には当てない */
${RF_P}.mh-ph-bg.mh-ph-bg{background:radial-gradient(90% 50% at 50% 34%,#2c5145b8,#0a1512cc 88%),var(--rf-st,none) 0 0/300px,#14271f!important}
/* 円盤石は、置き場所も円盤と同じ大きさで取る(小さく取ると、上の題と下の名前に円盤がかぶる) */
${RF_P} .relative:has(>.mh-ph-rune){width:214px;height:214px}
${RF_P}.mh-ph-bg.mh-ph-bg::before,${RF_P}.mh-ph-bg.mh-ph-bg::after{display:none}
${RF_P} .mh-ph-panel.mh-ph-panel{border:3px solid transparent!important;background:${rfStone('#35554a', 60, 30)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 10px 14px #0009!important}
${RF_P} .mh-ph-cell.mh-ph-cell{border:0;background:${RF_POLISH}!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #6f8a7e!important}
${RF_P} .mh-ph-plate.mh-ph-plate{border:2px solid transparent;border-radius:9px;color:#fff3cf;font-size:13px;letter-spacing:.04em;background:${rfStone('#587568', 150, 40)};box-shadow:0 0 0 1.5px #0a0d0c}
${RF_P} .mh-ph-rune.mh-ph-rune{width:100%;height:100%;margin:0;transform:translate(-50%,-50%);border:0;background:url("images/home-refresh/ui/disc-large.webp") 50% 50%/102% no-repeat;opacity:1;filter:drop-shadow(0 8px 8px #000b);animation:rwfOn .16s both!important}
${RF_P} .mh-ph-rune.mh-ph-rune::before,${RF_P} .mh-ph-rune.mh-ph-rune::after{display:none}
${RF_P} .mh-ph-floor.mh-ph-floor{display:none}
${RF_P} .mh-ph-cell :is(.text-\\[8px\\],.text-\\[9px\\]){font-size:11px;line-height:1.35;color:#cfe0d6}
${RF_P} .mh-ph-cell .text-\\[9px\\]>.text-slate-600{color:inherit}
${RF_P} .mh-ph-cell .mh-train-gain{font-size:13px}
${RF_P} .mh-ph-panel :is(.text-\\[9px\\],.text-\\[10px\\]){font-size:12px}
${RF_P} .mh-ph-panel .h-14.w-14{width:84px;height:84px;border:0;border-radius:12px;background:${RF_POLISH};box-shadow:inset 0 2px 4px #000}
${RF_P} .mh-train-sub.text-\\[10px\\]{font-size:13px}
${RF_X} [data-ally-join-fx] .mh-phase-pop.h-32{width:200px;height:200px;margin-bottom:18px}
${RF_X} [data-teaching-result-fx] .mh-ph-medal>*{width:128px!important;height:128px!important}
${RF_P} .mh-ph-title{white-space:nowrap}
@media(max-width:359px){${RF_X} [data-training-result-fx] .mh-ph-heading::before,${RF_X} [data-training-result-fx] .mh-ph-heading::after{display:none}}
/* 横の形は、左に円盤石・右に題と中身(縦に積むと、能力や説明の札が画面に入りきらない) */
${rfLand(`R :is([data-ally-join-fx],[data-teaching-result-fx]).mh-ph-bg{display:grid;grid-template-columns:214px minmax(0,340px);gap:10px 40px;place-content:center;place-items:center}R :is([data-ally-join-fx],[data-teaching-result-fx])>*{grid-column:2}R [data-ally-join-fx]>.relative:has(>.mh-ph-rune){grid-area:1/1/4/2}R [data-teaching-result-fx]>.relative:has(>.mh-ph-rune){grid-area:1/1/7/2}`, 520)}
/* 上がった結果の主役と山(RewardFxPeak) */
@keyframes rwfHop{0%{transform:none}30%{transform:translateY(-14px)}60%{transform:translateY(0)}78%{transform:translateY(-5px)}100%{transform:none}}
@keyframes rwfFlash{0%{opacity:0;transform:scale(.6)}25%{opacity:1;transform:none}100%{opacity:0;transform:scale(1.25)}}
.rwf-peak{position:relative;display:block;flex:none;width:200px;height:200px;margin:12px auto 0}
.rwf-peak>*{position:absolute;inset:0;display:block}
.rwf-peak .face{border-radius:50%;background:url("images/home-refresh/ui/disc-large.webp") 50% 50%/102% no-repeat;filter:drop-shadow(0 8px 8px #000b)}
.rwf-peak .flash{inset:-30%;border-radius:50%;background:radial-gradient(closest-side,#fff3c0cc,#ffc64a88 45%,#0000);opacity:0;animation:rwfFlash .7s var(--pk) ease-out both}
.rwf-peak .r{border-radius:50%;border:7px solid #ffe49a;--to:1.75;opacity:0;animation:rwfRing .7s var(--pk) ease-out both}.rwf-peak .r.b{border-width:3px;--to:2.3;animation-delay:calc(var(--pk) + .12s)}
.rwf-peak .mon{--mh-art-py:100%;inset:-8px -10px 4px;animation:rwfStand .3s .12s ease-out both}
.rwf-peak .mon>*{width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 6px 5px #000a)}
.rwf-peak.up .mon>*{animation:rwfHop .55s var(--pk) cubic-bezier(.3,.6,.4,1) both}
.rwf-peak .bit{inset:auto;left:calc(50% - var(--z)/2);top:calc(50% - var(--z)/2);width:var(--z);height:calc(var(--z)*1.3);clip-path:polygon(30% 0,100% 22%,78% 100%,0 70%);background:linear-gradient(#fff3c0,#c98a22);--f:-60px;--r:-168px;animation:rwfBit var(--t) var(--pk) cubic-bezier(.1,.7,.4,1) both}
.rwf-peak.small{position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px 0 0 -35px}.rwf-peak.small .bit{--f:-26px;--r:-84px}.rwf-peak.small .r{border-width:4px}
/* 2体以上: 札の左に大きく立つ */
${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel{padding-left:94px;min-height:104px}
${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel>.flex:first-of-type{position:static}
${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel>.flex:first-of-type>.shrink-0.overflow-hidden{--mh-art-py:100%;position:absolute;left:6px;top:6px;bottom:6px;width:84px;height:auto;overflow:visible;border:0;border-radius:0;box-shadow:none;background:url("images/home-refresh/ui/disc-large.webp") 50% 100%/84px 84px no-repeat}
${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel>.flex:first-of-type>.shrink-0.overflow-hidden>:not(.rwf-peak){position:relative;width:100%;height:100%;object-position:50% 100%;filter:drop-shadow(0 4px 3px #000a);animation:rwfHop .55s var(--pk) cubic-bezier(.3,.6,.4,1) both}
${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel .mh-ph-cell{padding-inline:2px}
@media(max-width:359px){${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel .mh-ph-cell svg{display:none}${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel .mh-ph-cell .rounded-full{padding-inline:4px;font-size:12px}${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel{padding-left:84px}${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel>.flex:first-of-type>.shrink-0.overflow-hidden{width:74px;background-size:74px 74px}}
${RF_X} :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"]) .mh-ph-panel .mh-ph-cell .text-\\[22px\\]{font-size:19px}
${RF_X} [data-training-result-fx][data-n="1"] .mh-ph-panel>.mb-1\\.5>.h-14,${RF_X} [data-skill-result-fx][data-n="1"] .mh-ph-panel .h-12.w-12{display:none}
${RF_X} [data-training-result-fx][data-n="1"] .mh-ph-panel>.mb-1\\.5{justify-content:center}
${RF_X} :is([data-training-result-fx],[data-skill-result-fx])[data-n="1"] .mh-ph-panel{z-index:1}
${RF_X} [data-skill-result-fx] .mh-ph-panel .text-\\[20px\\]{font-size:32px;transform-origin:100% 60%}${RF_X} [data-skill-result-fx] .mh-ph-panel .text-\\[14px\\]{font-size:18px}
${rfLand(`R :is([data-training-result-fx],[data-skill-result-fx])[data-n="1"]>.max-w-sm{display:grid;grid-template-columns:200px minmax(0,360px);max-width:none;gap:0 40px;place-content:center;align-items:center}R :is([data-training-result-fx],[data-skill-result-fx]):not([data-n="1"])>.max-w-sm{display:grid;grid-template-columns:repeat(2,minmax(0,366px));max-width:none;justify-content:center;gap:10px 14px}`, 520)}
/* 横幅320の2体以上は升が細い。4桁・5桁になっても切れない大きさにする */
@media(max-width:359px){${RF_X} [data-training-result-fx]:not([data-n="1"]) .mh-ph-panel .mh-ph-cell>span:not(:first-child){padding-inline:0;letter-spacing:-.06em;font-size:12px}${RF_X} [data-training-result-fx]:not([data-n="1"]) .mh-ph-panel .mh-ph-cell>span:nth-child(3){font-size:15px}}
/* 固有技: 横幅320で4つ上がった時も、1画面に入れる */
@media(max-width:359px){${RF_X} [data-skill-result-fx]:not([data-n="1"]):not([data-n="2"]) .mh-ph-panel{padding-block:3px;min-height:0}${RF_X} [data-skill-result-fx]:not([data-n="1"]):not([data-n="2"]) .mh-ph-panel .text-\\[20px\\]{font-size:24px}${RF_X} [data-skill-result-fx]:not([data-n="1"]):not([data-n="2"]) .mh-ph-panel .mt-1\\.5{margin-top:3px}}
/* 動きを減らす設定(端末・軽い演出の「最小」)では、はじめから最後の形 */
${RF_P}[data-rf-still] .mh-ph-panel *,${RF_P}[data-rf-still] .rwf-peak *,.rwf-win.still *{animation:none!important}
/* 最後に勝った画面(RewardFxWinners) */
${RF_X} [data-champion-screen]{padding-inline:16px;padding-top:max(8px,env(safe-area-inset-top))!important;padding-bottom:max(14px,env(safe-area-inset-bottom))!important}
.rwf-win{--s:clamp(118px,calc(var(--mh-vh)*.27),250px);position:relative;width:var(--s);height:calc(var(--s)*1.08);margin-top:14px}
.rwf-win>*{position:absolute}
.rwf-win .beam{inset:-46%;border-radius:50%;background:${rewardFxRays(16, 8, '#ffe2a3', 0.42)} 50% 50%/100% no-repeat}
.rwf-win .face{left:4%;top:0;width:92%;aspect-ratio:1;border-radius:50%;background:url("images/home-refresh/ui/disc-large.webp") 50% 50%/102% no-repeat;box-shadow:0 0 26px 6px #ffb52e88}
.rwf-win .base{left:-8%;bottom:-3%;width:116%;height:30%;border-radius:50%;background:linear-gradient(#0000 44%,#000a),url("images/home-refresh/ui/disc-large.webp") 50% 50%/102% 102% no-repeat;box-shadow:0 calc(var(--s)*.05) 0 #4a3329,0 calc(var(--s)*.057) 0 2px #0a0d0c,inset 0 3px 0 #ffe49a8c}
.rwf-win .hero{left:0;bottom:9%;width:100%;height:94%;animation:rwfStand .36s .1s cubic-bezier(.2,.8,.3,1) both}
.rwf-win .ally{bottom:12%;width:50%;height:56%;animation:rwfStand .3s .3s ease-out both}.rwf-win .a0{left:-27%}.rwf-win .a1{right:-27%}.rwf-win .a2{left:-25%;bottom:56%;width:42%;height:42%}
.rwf-win :is(.hero,.ally){--mh-art-py:100%}.rwf-win :is(.hero,.ally)>*{width:100%!important;height:100%!important;object-fit:contain;object-position:50% 100%;filter:drop-shadow(0 6px 5px #000a)}
${RF_X} [data-champion-screen]:has(.rwf-win) .mh-end-crown{display:none}
${RF_X} [data-champion-screen] .mh-end-title{position:relative;z-index:2;margin-top:4px;padding:3px 26px 5px;border:3px solid transparent;border-radius:12px;color:#2f1b02;font-size:26px;background:${rfStone('#e2b048', 20, 70)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #6b430f;text-shadow:0 1px 0 #fff6}
${RF_X} [data-champion-screen] .mh-end-score.mh-end-score{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:14px 0 6px;padding:6px 16px}
${RF_X} [data-champion-screen] .mh-end-score::before{content:"スコア";flex:none;color:#f6e3c3;font-size:16px;font-weight:900}
${RF_X} [data-champion-screen] .mh-end-score>div{flex:1;min-width:0;font-size:34px;line-height:1.25;text-align:right}
/* マスモンの登録の案内: 桃色はハートと印だけ。箱は石の板 */
${RF_X} [data-champion-screen] [data-masu-register-call]{border:3px solid transparent!important;border-radius:14px;background:${rfStone('#3a5a4e', 60, 30)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12;margin-bottom:8px;animation:none!important}
${RF_X} [data-masu-register-call] .text-pink-200{font-size:15px;color:#fff6dc}${RF_X} [data-masu-register-call] .text-white.rounded-full{font-size:11px;animation:none!important}
${RF_X} [data-masu-register-call]>button{min-height:44px;border:2px solid transparent;border-radius:10px;color:#fff6dc;font-size:15px;background:${rfStone('#587568', 150, 40)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 3px 0 1.5px #3b2a12}${RF_X} [data-masu-register-call]>button svg{color:#ff8fc0;fill:#ff8fc0}
@media(max-height:700px) and (orientation:portrait){${RF_X} [data-champion-screen] .mh-end-title{font-size:20px;margin-top:0}${RF_X} [data-champion-screen] .mh-end-score>div{font-size:26px}.rwf-win{--s:calc(var(--mh-vh)*.22)}}
${rfLand(`R .rwf-win{--s:min(210px,calc(var(--mh-vh)*.33));margin-top:4px}R [data-champion-screen] .mh-end-title{font-size:20px;margin-top:0}R [data-champion-screen] .mh-end-score.mh-end-score{margin:10px 0 0;padding:2px 16px}R [data-champion-screen] .mh-end-score>div{font-size:28px}`, 520)}
/* 助手ライフの結果の1枚(56-assistant-life-ui.jsx の AluResult)。色は桃のまま、上がった物が順に出るだけ */
${RF_X} [data-alu-result-gains]>div{animation:rwfSet .16s .16s ease-out both}${RF_X} [data-alu-result-gains]>div+div{animation-delay:.24s}${RF_X} [data-alu-result-gains]>div+div+div{animation-delay:.32s}
@media(prefers-reduced-motion:reduce){${RF_X} [data-alu-result-gains]>div{animation:none!important}}
/* 助手が加わる(59-assistant-partner-fx.jsx)。流れ・台詞は今のまま、地とボタンと札だけ石に */
${RF_X} [data-assistant-partner-fx]{background:var(--rf-st,none) 0 0/300px,#0a1512!important}
${RF_X} [data-assistant-partner-fx] :is([data-assistant-partner-choose],[data-assistant-partner-later]){min-height:52px;border:3px solid transparent!important;border-radius:12px;color:#fff6dc;background:${rfStone('#587568', 150, 40)}!important;box-shadow:0 0 0 1.5px #0a0d0c,0 4px 0 1.5px #3b2a12!important}
${RF_X} [data-assistant-partner-fx] [data-assistant-partner-choose]{color:#2f1b02!important;background:${rfStone('#e2b048', 20, 70)}!important;text-shadow:0 1px 0 #fff6}
${RF_X} [data-assistant-partner-fx] :is(.border-slate-700,[data-assistant-partner-line]){border:0!important;background:${RF_POLISH}!important;box-shadow:inset 0 2px 4px #000,0 0 0 1px #6f8a7e}
${RF_X} [data-assistant-partner-fx] .border-slate-700{min-height:44px;font-size:13px}
/* 起動時のログインボーナスの窓(外側と今日もらった物だけ。7日の一覧の中身は 42-refresh-b の決まり) */
${RF_X} [data-login-bonus-popup].bg-slate-950{border:3px solid transparent;background:${rfStone('#3a5a4e', 40, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 16px 26px #000b;animation:rwfDrop .26s cubic-bezier(.3,.7,.3,1) both}
${RF_X} [data-login-bonus-popup]>div:first-child{border-color:#e0ad45;background:${rfStone('#2f5247', 60, 0, '#0000')}}
${RF_X} [data-login-bonus-popup]>div:nth-child(2)>div{border:0;background:${RF_POLISH};box-shadow:inset 0 2px 4px #000,0 0 0 1px #6f8a7e;animation:rwfSet .16s .2s ease-out both}
${RF_X} [data-login-bonus-popup]>div:nth-child(2)>div+div{animation-delay:.26s}${RF_X} [data-login-bonus-popup]>div:nth-child(2)>div+div+div{animation-delay:.32s}
@media(prefers-reduced-motion:reduce){${RF_X} [data-login-bonus-popup],${RF_X} [data-login-bonus-popup]>div:nth-child(2)>div{animation:none!important}}
/* 上がる値の札・カード(44-growth-fx.jsx)も石に */
${RF_X} .mh-gfx-chip.mh-gfx-chip{border:2px solid transparent;background:${rfStone('#2f4d43', 30, 0)};box-shadow:0 0 0 1.5px #0a0d0c,0 4px 6px #0009}
${RF_X} .mh-gfx-card.mh-gfx-card{border:3px solid transparent;background:${rfStone('#3a5a4e', 40, 20)};box-shadow:0 0 0 1.5px #0a0d0c,0 5px 0 1.5px #3b2a12,0 16px 26px #000b}
${RF_X} .mh-gfx-card .mh-gfx-row{background:${RF_POLISH};box-shadow:inset 0 2px 4px #000}
`;
(() => {
  if (typeof document === 'undefined' || !document.head || !rewardFxOn()) return;
  try { const el = document.createElement('style'); el.id = 'mh-reward-fx-css'; el.textContent = rewardFxCss(); document.head.appendChild(el); } catch { /* 入れられなくても、もらった物は入っている */ }
})();

// 円盤石の刻み24本。was 本めまでは最初から灯っていて、そのあと n 本めまで順に灯る
const RewardFxTicks = ({ n = 24, was = 0, start = 0, step = 0.03 }) => {
  const line = (i) => <path key={i} d={`M50 ${i % 3 ? 11 : 9.5}V${i % 3 ? 15 : 17}`} transform={`rotate(${i * 15} 50 50)`} style={{ '--d': `${(i < was ? 0.1 : start + (i - was) * step).toFixed(3)}s` }}/>;
  return <svg viewBox="0 0 100 100" aria-hidden="true"><g className="dim">{Array.from({ length: 24 }, (_, i) => line(i))}</g><g className="lit">{Array.from({ length: n }, (_, i) => line(i))}</g></svg>;
};
const rewardFxCalm = () => growthFxLevelOf(REWARD_FX_STORE.load) !== 'full';
const rewardFxStill = () => growthFxLevelOf(REWARD_FX_STORE.load) === 'minimal';
// 長い名前は、言葉の切れ目(「スキップ」と「チケット」)でだけ折る
const rewardFxName = (name) => { const m = /^(スキップ)(チケット.*)$/.exec(name); return m ? <><span>{m[1]}</span><wbr/><span>{m[2]}</span></> : jaWrap(name); };

// 品物の絵は、立体の作り込んだ絵(41-item-marks.jsx の ItemSeal)。品物でない物(記録・フレンドなど)は印(GAME_MARKS)
const RewardFxSeal = ({ row, big = false }) => {
  const id = [row.itemId, row.type, rewardFxItemIdOf(row.name)].find((x) => x && itemMarkOf(x));
  return id ? <ItemSeal id={id} className={big ? 'is-head' : 'is-row'}/> : <GameMark id={row.mark || rewardFxMarkOf(row.name)} size={big ? 44 : 34}/>;
};
const RewardFxCardView = ({ card }) => {
  const [bye, setBye] = useState(false);
  const rows = card.rows.length > REWARD_FX_CARD_MAX ? [...card.rows.slice(0, REWARD_FX_CARD_MAX - 1), { name: `ほか${card.rows.length - REWARD_FX_CARD_MAX + 1}種`, amount: '', mark: 'gift' }] : card.rows;
  useEffect(() => { const t = setTimeout(() => setBye(true), rewardFxCardMs(rows.length)); return () => clearTimeout(t); }, []);
  useEffect(() => {
    if (!bye) return undefined;
    const t = setTimeout(() => { if (REWARD_FX_STORE.card && REWARD_FX_STORE.card.id === card.id) { REWARD_FX_STORE.card = null; rewardFxEmit(); } }, 230);
    return () => clearTimeout(t);
  }, [bye]);
  return (
    <div className={`rwf small${bye ? ' bye' : ''}${rewardFxStill() ? ' done' : ''}`} data-reward-fx="small">
      <div className="rwf-slab" role="status" onClick={() => setBye(true)}>
        <h3 style={JA_LABEL_STYLE}>{jaWrap(card.title)}</h3>
        <div className={`rwf-rows${rows.length <= 4 ? ' few' : ''}`} data-n={rows.length}>{rows.map((r, i) => (
          <div key={i} className="rwf-row" data-reward-fx-row style={{ '--i': i }}>
            <span className={`pic${r.pic ? ' item' : ''}`} aria-hidden="true">{r.pic || <RewardFxSeal row={r} big={rows.length <= 4}/>}</span>
            <span className="txt"><small style={{ ...JA_WRAP_STYLE, overflowWrap: 'break-word' }}>{rewardFxName(r.name)}</small>{r.amount && <b className={String(r.amount).length > 9 ? 'long' : ''}>{r.amount}</b>}</span>
          </div>))}</div>
      </div>
    </div>
  );
};
const RewardFxLayer = ({ load }) => {
  const [, setTick] = useState(0);
  REWARD_FX_STORE.load = load;
  useEffect(() => { const fn = () => setTick((t) => t + 1); REWARD_FX_STORE.listeners.add(fn); return () => { REWARD_FX_STORE.listeners.delete(fn); }; }, []);
  const card = REWARD_FX_STORE.card;
  return card ? <RewardFxCardView key={card.id} card={card}/> : null;
};

// ---------- うれしい: 44-growth-fx.jsx の Lvアップの1枚(sheet)を、円盤石で出す ----------
const RewardFxHappy = ({ sheet, onClose }) => {
  const k = growthFxKind(sheet.kind);
  const from = growthFxNum(sheet.levelFrom), to = growthFxNum(sheet.levelTo);
  const gains = Array.isArray(sheet.gains) ? sheet.gains : [];
  const [bye, setBye] = useState(false);
  const opened = useRef(Date.now());
  const ref = useRef(null);
  useEffect(() => {
    if (ref.current) ref.current.focus({ preventScroll: true });
    // 動きを減らす設定では、happy は音の山の所から(happy 0.6秒・lifeBond 0.36秒)
    const quiet = sheet.inLife && (sheet.kind === 'bond' || sheet.kind === 'friend') ? rewardFxSe('lifeBond', rewardFxStill() ? 360 : 0, true) : rewardFxSe('happy', rewardFxStill() ? 600 : 0, true);
    // 新しく開いた物があるときは、読み終わって押すまで待つ。無いときは3秒でひとりでに閉じる
    const b = gains.length ? 0 : setTimeout(() => setBye(true), 3000);
    return () => { quiet(); clearTimeout(b); };
  }, []);
  useEffect(() => { if (!bye) return undefined; const t = setTimeout(onClose, 200); return () => clearTimeout(t); }, [bye]);
  const close = () => { if (Date.now() - opened.current >= 250) setBye(true); }; // 開いた直後の押し間違いでは閉じない
  const lit = (to % 24) || 24, was = Math.max(0, lit - (to - from));
  const num = (v, cls) => <div className={`rwf-num ${cls}${String(v).length >= 3 ? ' w3' : ''}`}><small>Lv.</small><b>{v}</b></div>;
  return (
    <div ref={ref} className={`rwf happy${gains.length > 1 ? ' many' : ''}${sheet.face ? ' has-who' : ''}${bye ? ' bye' : ''}${rewardFxStill() ? ' done' : ''}${rewardFxCalm() ? ' calm' : ''}`} data-reward-fx="happy" data-growth-fx-sheet="level" data-growth-fx-kind={sheet.kind}
      role="dialog" aria-modal="true" aria-label={`${k.label}が Lv.${from} から Lv.${to} に上がりました`} tabIndex={-1} style={{ '--c': k.color, outline: 'none' }} onClick={close}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); close(); } }}>
      <div className="rwf-veil"/>
      <div className="ttl">{k.label}が上がった！{sheet.face && sheet.sub && <small style={JA_WRAP_STYLE}>{jaWrap(sheet.sub)}</small>}</div>
      <div className="rwf-disc"><div className="glow"/><div className="ring"/><div className="face"/><RewardFxTicks n={lit} was={was} start={0.6} step={Math.min(0.05, 0.4 / Math.max(1, lit - was))}/><div className="rwf-well"/>{num(from, 'old')}{num(to, 'new')}
        {sheet.face && <img className="who" src={sheet.face} alt=""/>}</div>
      <div className="gots">{gains.map((g, i) => <div key={i} className="rwf-plate got" style={{ '--i': i }}>{String(g.text || '')}{g.note && <small style={JA_WRAP_STYLE}>{jaWrap(String(g.note))}</small>}</div>)}</div>
    </div>
  );
};

// ---------- 特別 ----------
// 画面の根が重なりの順を区切っていても(マーケットなど)、下のタブより上に出す。「横にして見る」の回転の中では、その中へ出す
const rewardFxPortal = (node) => {
  const host = typeof document === 'undefined' ? null : rotationAwarePortalTarget();
  return host && typeof ReactDOM !== 'undefined' && ReactDOM.createPortal ? ReactDOM.createPortal(node, host) : node;
};
// 石の割れ目(円盤の真ん中から外へ)と、割れて飛ぶ8つのかけら。形は決め打ち(描くたびに変わらない)
const REWARD_FX_CRACKS = ['M50 50L58 37L55 24L63 5', 'M50 50L66 52L77 45L95 50', 'M50 50L56 63L68 71L73 91', 'M50 50L41 64L43 78L33 94', 'M50 50L36 53L24 48L5 55', 'M50 50L42 38L29 32L22 12'];
const REWARD_FX_ROCKS = ['polygon(18% 8%,70% 0,100% 38%,82% 92%,30% 100%,0 58%)', 'polygon(0 30%,42% 0,92% 18%,100% 70%,58% 100%,12% 84%)', 'polygon(28% 0,100% 24%,88% 80%,40% 100%,0 66%)', 'polygon(8% 12%,64% 6%,96% 52%,60% 96%,14% 78%)'];
// 主役の足元に残る、割れた円盤石の台とかけら [横%, 下%, 大きさ(円盤に対して), 形]
const REWARD_FX_RUBBLE = [[2, 34, 0.12, 0], [12, 52, 0.09, 2], [86, 50, 0.1, 1], [94, 30, 0.13, 3]];
const REWARD_FX_RUBBLE_FRONT = [[-4, 6, 0.1, 1], [10, -8, 0.15, 3], [27, -14, 0.08, 0], [70, -13, 0.1, 2], [84, -5, 0.14, 1], [100, 10, 0.08, 0]];
const REWARD_FX_WEDGES = Array.from({ length: 8 }, (_, i) => {
  const at = (deg, r) => `${(50 + Math.cos(deg * Math.PI / 180) * r).toFixed(1)}% ${(50 + Math.sin(deg * Math.PI / 180) * r).toFixed(1)}%`;
  const a = i * 45 + (i % 2) * 7, b = (i + 1) * 45 + ((i + 1) % 2) * 7, m = (a + b) / 2, far = 150 + (i * 47) % 70;
  return { p: `polygon(50% 50%,${at(a, 64)},${at(m, 72)},${at(b, 64)})`, x: `${Math.round(Math.cos(m * Math.PI / 180) * far)}px`, y: `${Math.round(Math.sin(m * Math.PI / 180) * far)}px`, w: `${(i % 2 ? 1 : -1) * (40 + i * 9)}deg`, t: `${(0.62 + (i % 3) * 0.1).toFixed(2)}s` };
});
const REWARD_FX_BURST_MS = 1360; // 円盤石が割れる時刻(音 se-rw-special の山も同じ)
//   small 上の1行 / big 大きな題 / art 主役の絵(要素) / face 割れる円盤の絵(無ければ石) / opens [{ label, name, color, mark }] / note 下の1行 / button 閉じるボタンの字
const RewardFxSpecial = ({ small, big, art, face = '', opens = [], note = '', button = '次へ ▶', onClose, label, ...rest }) => {
  const still = rewardFxStill(), calm = rewardFxCalm();
  const [done, setDone] = useState(still);
  const [bye, setBye] = useState(false);
  const stage = useRef(null);
  const sound = useRef({ at: 0, skipped: false, stop: () => {} });
  useEffect(() => {
    const now = sound.current = { at: performance.now(), skipped: false, stop: () => {} };
    let gone = false;
    // 絵は、描く用意ができてから動き出す。音も同じ瞬間に鳴らす(先に鳴らすと、割れる音だけ約0.05秒早い)
    const moving = !still && stage.current && stage.current.getAnimations ? stage.current.getAnimations()[0] : null;
    const begin = () => { if (gone || now.skipped) return; now.at = performance.now(); now.stop = rewardFxSe('special', still ? REWARD_FX_BURST_MS : 0, true); };
    if (moving) moving.ready.then(begin, () => {}); else begin();
    return () => { gone = true; now.stop(); };
  }, []);
  // とばしたら、音も割れた所へ飛ばす(もう過ぎていれば、そのまま続ける)
  const skip = () => {
    if (done || bye || sound.current.skipped) return; // 続けて押しても、飛ばすのは1回だけ
    sound.current.skipped = true;
    setDone(true);
    if (performance.now() - sound.current.at >= REWARD_FX_BURST_MS) return;
    sound.current.stop(0.05);
    sound.current.stop = rewardFxSe('special', REWARD_FX_BURST_MS, true);
  };
  useEffect(() => { if (!bye) return undefined; sound.current.skipped = true; sound.current.stop(); const t = setTimeout(() => { if (onClose) onClose(); }, 200); return () => clearTimeout(t); }, [bye]);
  const faceStyle = face ? { backgroundImage: `url("${face}")`, backgroundSize: '100%' } : undefined;
  const bit = (i, st) => {
    const land = st && i < 5; // はじめの5つは降りて当たった時、残りは割れた時に飛ぶ。大きさは不ぞろい
    return <i key={`${st ? 's' : 'g'}${i}`} className={`bit${st ? ' st' : ''}`} aria-hidden="true" style={{ '--z': `${st ? [9, 22, 13, 31, 8, 17, 26][i % 7] * (land ? 0.6 : 1) : 8 + (i % 4) * 3}px`, '--p': REWARD_FX_ROCKS[i % REWARD_FX_ROCKS.length], '--bx': `${-(i * 53) % 220}px`, '--by': `${-(i * 91) % 220}px`,
      '--a': `${i * (st ? 27 : 26) + (i % 3) * 7}deg`, '--f': `calc(var(--s)*-${land ? 0.46 : 0.3})`, '--r': `calc(var(--s)*-${(land ? 0.6 + (i % 4) * 0.06 : 0.72 + ((i * 37) % 60) / 100).toFixed(2)})`, '--w': `${(i % 2 ? 1 : -1) * (160 + i * 11)}deg`,
      '--t': `${(land ? 0.5 : st ? 0.9 + (i % 4) * 0.1 : 0.8 + (i % 5) * 0.16).toFixed(2)}s`, '--d': land ? '.52s' : `${(1.36 + (i % 2) * 0.06).toFixed(2)}s` }}/>;
  };
  return rewardFxPortal(
    <div {...rest} className={`rwf special${opens.length > 1 ? ' two' : ''}${done ? ' done' : ''}${calm ? ' calm' : ''}${bye ? ' bye' : ''}`} data-reward-fx="special" role="dialog" aria-modal="true" aria-label={label || `${small} ${big}`} onClick={skip}>
      <div className="rwf-veil"/>
      <div ref={stage} className="stage"><div className="rwf-disc">
        <div className="beam" aria-hidden="true"><i/><i/></div><div className="glow"/><div className="r1"/><div className="core"/>
        <div className="drop"><div className="whole"><div className="rwf-disc" style={{ margin: 0 }}><div className="face" style={faceStyle}/><RewardFxTicks start={0.56} step={0.024}/><svg className="crack" viewBox="0 0 100 100" aria-hidden="true">{REWARD_FX_CRACKS.map((d, i) => <path key={i} d={d} style={{ '--d': `${(1.06 + i * 0.045).toFixed(3)}s` }}/>)}</svg></div></div></div>
        {!done && REWARD_FX_WEDGES.map((w, i) => <div key={i} className="wedge" aria-hidden="true" style={{ '--p': w.p, '--x': w.x, '--y': w.y, '--w': w.w, '--t': w.t }}/>)}
        <div className="r2"/><div className="r3"/><div className="fl"/><div className="fl"/>
        {!done && !calm && Array.from({ length: 18 }, (_, i) => bit(i, true))}
        <div className="base" aria-hidden="true"><i/>{REWARD_FX_RUBBLE.map(([x, y, z, k], i) => <b key={i} style={{ left: `${x}%`, bottom: `${y}%`, '--z': `calc(var(--s)*${z})`, '--p': REWARD_FX_ROCKS[k], '--bx': `${-(i * 61) % 200}px`, '--by': `${-(i * 83) % 200}px` }}/>)}</div>
        <div className="mon">{art}</div>
        <div className="base front" aria-hidden="true">{REWARD_FX_RUBBLE_FRONT.map(([x, y, z, k], i) => <b key={i} style={{ left: `${x}%`, bottom: `${y}%`, '--z': `calc(var(--s)*${z})`, '--p': REWARD_FX_ROCKS[k], '--bx': `${-(i * 47) % 200}px`, '--by': `${-(i * 29) % 200}px` }}/>)}</div>
        {!done && Array.from({ length: calm ? 6 : 14 }, (_, i) => bit(i, false))}
        {!calm && Array.from({ length: 5 }, (_, i) => <i key={`m${i}`} className="mote" aria-hidden="true" style={{ '--x': `${(i * 37) % 120 - 10}%`, '--y': `${(i * 23) % 40}%`, '--t': `${2.6 + (i % 4) * 0.5}s`, '--d': `${(1.7 + i * 0.31).toFixed(2)}s` }}/>)}
      </div></div>
      <div className="rwf-plate gold head"><small>{small}</small><b>{big}</b></div>
      {opens.map((o, i) => <div key={i} className="rwf-plate open" style={{ '--i': i, '--dc': o.color || '#ffd96a' }}><GameMark id={o.mark || 'crown'} size={34}/><span className="min-w-0"><small>{o.label}</small><b>{o.name}</b></span></div>)}
      {note && <div className="rwf-plate open" style={{ '--i': opens.length }}><span className="text-[13px] leading-relaxed" style={JA_WRAP_STYLE}>{jaWrap(note)}</span></div>}
      <PlateButton onClick={(e) => { e.stopPropagation(); setBye(true); }} data-reward-fx-close>{button}</PlateButton>
    </div>
  );
};
// はじめてのクリア。info: { title(難易度の名前), mode(遊び方の名前), opens }。hero: 連れていた勇者モン
const RewardFxFirstClear = ({ info, hero }) => {
  const [closed, setClosed] = useState(false);
  if (closed || !info || !rewardFxOn()) return null;
  return <RewardFxSpecial data-reward-first-clear small={info.mode} big={`${info.title} 初クリア`} opens={info.opens} onClose={() => setClosed(true)}
    art={hero && hero.imgUrl ? <DyedMonsterImage baseId={hero.id} src={hero.imgUrl} alt={hero.masuName || hero.name || ''} masuColors={hero.colors} className="object-contain"/> : <span className="flex items-center justify-center text-7xl">{hero && hero.emoji}</span>}/>;
};
// ---------- バトルの合間の結果4つ(41-screen-ui.jsx)に共通の、速さと音 ----------
// 倍速・「短く」の設定では、結果の画面が等速の動きより先に終わる。画面の長さは延ばさず、動きのほうを全体に縮めて、上がり切る所(山)を必ず見せる(窓口 2026-12-23)
//   effect.full … 等速の時の長さ / effect.ms … 今の長さ。返り値 pace … 何倍の速さで動かすか(1 = そのまま)。CSS の動きはここで速め、数字の駆け上がりは部品の側が pace で割る
const rewardFxPaceOf = (effect) => { const full = Number(effect?.full), ms = Number(effect?.ms); return rewardFxOn() && full > ms && ms > 0 ? full / ms : 1; };
// peaks … 等速での山の時刻(ミリ秒)。上がらなかった子は入れない。音の頭は絵の山の40ミリ秒後(ヒビキくんが測って決めた)
//   等速 … 1体ずつ、少し高く・小さく / 速めている時 … 続けて鳴らすと団子になるので、はじめの山で1回だけ
const REWARD_FX_RISE_DB = [0, -3, -6, -9];
const useRewardFxPhase = (effect, kind = '', peaks = []) => {
  const ref = useRef(null), pace = rewardFxPaceOf(effect);
  React.useLayoutEffect(() => {
    if (pace === 1 || !ref.current || !ref.current.getAnimations) return;
    try { ref.current.getAnimations({ subtree: true }).forEach((a) => { a.playbackRate = pace; }); } catch { /* 速められない端末では、今までの速さのまま */ }
  }, []);
  useEffect(() => {
    if (!kind || !rewardFxOn()) return undefined;
    const list = (pace > 1 ? peaks.slice(0, 1) : peaks).slice(0, 4), stops = [];
    list.forEach((_, i) => rewardFxWarm(i ? `${kind}${i + 1}` : kind));
    const atOnce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); // 数字が、はじめから最後の値で出る端末
    const timers = list.map((at, i) => setTimeout(() => {
      if (Audio_.isBackgroundSeQuiet && Audio_.isBackgroundSeQuiet()) return; // 裏の周回の音を表へ出さない
      stops.push(rewardFxSe(i ? `${kind}${i + 1}` : kind, 0, false, { db: REWARD_FX_RISE_DB[i], lateMs: 200 }));
    }, (atOnce ? i * 140 : at / pace) + 40));
    return () => { timers.forEach(clearTimeout); stops.forEach((stop) => stop(0.12)); }; // 押して次へ進んだら、小さくして止める
  }, []);
  return { ref, pace };
};
// 上がった結果の主役。円盤石の前に立ち、at(ミリ秒)= 数字が上がり切る時に、跳ねて光の輪とかけらが散る。small … 2体以上の時の、札の中の小さい形
const RewardFxPeak = ({ mon, at, up: rose = true, small = false }) => { const up = rose && !rewardFxStill(); return (
  <span className={`rwf-peak${small ? ' small' : ''}${up ? ' up' : ''}`} data-reward-fx-peak={at} aria-hidden="true" style={{ '--pk': `${at}ms` }}>
    {!small && <i className="face"/>}{up && <><i className="flash"/><i className="r"/><i className="r b"/></>}
    {!small && <span className="mon">{mon.imgUrl ? <DyedMonsterImage baseId={mon.baseId} src={mon.imgUrl} alt="" masuColors={mon.colors} className="object-contain"/> : null}</span>}
    {up && !rewardFxCalm() && Array.from({ length: small ? 8 : 14 }, (_, i) => <i key={i} className="bit" style={{ '--a': `${i * (small ? 45 : 26) + (i % 3) * 7}deg`, '--z': `${(small ? 5 : 8) + (i % 4) * 3}px`, '--t': `${(0.6 + (i % 4) * 0.1).toFixed(2)}s`, '--w': `${(i % 2 ? 1 : -1) * (160 + i * 11)}deg` }}/>)}
  </span>
); };
// 最後に勝った画面の主役。割れた円盤石の台に、勇者モンが大きく立つ(後ろの左右に供モン)。はじめてのクリアの最後の形と同じ作り
const RewardFxWinners = ({ team }) => {
  const list = (Array.isArray(team) ? team : []).filter((m) => m && m.imgUrl).slice(0, 4);
  if (!list.length) return null;
  const img = (m) => <DyedMonsterImage baseId={m.id} src={m.imgUrl} alt={m.masuName || m.name || ''} masuColors={m.colors} className="object-contain"/>;
  return (
    <div className={`rwf-win${rewardFxStill() ? ' still' : ''}`} data-run-winners={list.length}>
      <div className="beam" aria-hidden="true"/><div className="face" aria-hidden="true"/>
      {list.slice(1).map((m, i) => <div key={i} className={`ally a${i}`}>{img(m)}</div>)}
      <div className="base" aria-hidden="true"/><div className="hero">{img(list[0])}</div>
    </div>
  );
};
// 自己ベスト。スコアの数字が駆け上がり終わるころ(約2秒後)に、石の札を1枚
const RewardFxRecord = ({ score }) => {
  useEffect(() => {
    const t = setTimeout(() => { rewardFxCard({ title: '自己ベスト更新', se: 'regist', rows: [{ name: 'スコア', amount: Number(score).toLocaleString(), mark: 'cup' }] }); }, 2000);
    return () => clearTimeout(t);
  }, []);
  return null;
};
// チャレンジの難易度をはじめてクリアしたときに、新しく開いた遊び方(いまの解放条件をそのまま、クリアの前と後で比べる)
const rewardFxChallengeOpens = (clearCounts, difficulty) => {
  const before = { ...(clearCounts || {}), [difficulty]: 0 }, after = { ...before, [difficulty]: 1 };
  return [[isSpeciesChallengeUnlocked, '新しい遊び方が開いた', SPECIES_CHALLENGE_MODE.label, '#67e8f9', 'paw'], [isExtremeUnlocked, '新しい難易度が開いた', EXTREME_SETTING.label || 'EXTREME', '#ff9f90', 'fire']]
    .filter(([on]) => on(after) && !on(before)).map(([, label, name, color, mark]) => ({ label, name, color, mark }));
};
// 極限・冥界の難易度をはじめてクリアしたときに開く、次の難易度(19-difficulties-and-rules.jsx の解放の順)。
//   cocytusOpen … COCYTUS がもう開いている人(前の決まりで開いたまま)には「開いた」と出さない
const rewardFxExtremeOpens = (difficultyId, cocytusOpen = false) => {
  const order = [EXTREME_SETTING, NIGHTMARE_SETTING, CHAOS_SETTING, ULTIMATE_SETTING, INFINITY_SETTING, GOD_SETTING, RAGNAROK_SETTING, HELHEIM_SETTING, ETERNAL_SETTING, INFERNO_SETTING, EREBUS_SETTING, ACHERON_SETTING, COCYTUS_SETTING];
  const at = order.findIndex((x) => x.id === difficultyId), next = at < 0 ? null : order[at + 1];
  if (!next || next.available === false || (next.id === COCYTUS_SETTING.id && cocytusOpen)) return [];
  return [{ label: '新しい難易度が開いた', name: next.label || next.id, color: '#ff9f90', mark: 'fire' }];
};
// マーケットで買えた/交換できた物と数を、石の札で出す(保存が済んだあとに呼ぶ。印が切なら何もしない)
const rewardFxBought = (sheet, count) => {
  if (!sheet.item) return;
  const n = (sheet.grantAmount || 1) * Math.max(1, Math.floor(Number(count) || 1));
  rewardFxCard({
    se: 'buy', title: `${MARKET_CURRENCY_META[marketCurrencyOf(sheet.item)].verb}しました`,
    rows: [{ name: sheet.item.name, amount: sheet.stackable ? `×${n.toLocaleString()}` : '', pic: <MarketProductIcon item={sheet.item}/> }],
  });
};
