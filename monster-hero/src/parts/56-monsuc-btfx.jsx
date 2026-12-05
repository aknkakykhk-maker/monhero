// ===== モンサク(モンヒロサクセス)のバトルの演出と音の一新(ステップ1・台帳 r1205-056・r1205-057 とその追記) =====
// 社長 2026-12-05「モンバトとかモンサクのバトルとかも一新したいね」→ モンヒロバトルの一新(24-battle-fx-renew.jsx)のあと、モンサクの試合へ。
// 試合の場(56-monhero-success-arena.jsx の MsaStage)と、助手の声援・一撃入魂のカットイン(56-monsuc-aidx.jsx の MsxAxCutin)から呼ぶ。
//   ★見せるだけ。数字・効き目・試合の結果・1行の長さ(msaStepMs・msaFxOf の pre/stop)は変えない。時刻は今の「当たる瞬間」(hitMs)に合わせる
//   ★物の絵・絵文字を飛ばさず、エフェクトで見せる(r1205-057 追記1): コマ送りの光(はじけ・炎・刃の跡・雷・粒)・衝撃波の輪・速度線・粒・
//     小さな揺れ(useMsbShake。triggerShake と同じく一度切ってから次のコマで入れる・設定「揺れ」が切なら揺らさない)
//   ★当たりを技ごとに作り分ける(r1205-057 追記2): 技の動きの表(重ね over・体の動き body・色 c2)から当たりの種類を決め、
//     技 id で角度・位置・数を変える。今までの共通の当たり(MsaHitFx の光の玉・輪・放射線・小片)は使わない
//   ★画面の白い閃光は弱く: 場全体の光(MsaRankFlash)と白い閃光(msa-flash・カットインの白)は出さず、受け手のまわりの技の色の光だけ
//   ★重くしない: 動きは transform と opacity だけ。コマ送りの絵は1つの当たりで最大3枚。画面の軽さ「軽め」「最軽量」・
//     端末の「動きを減らす」では出さない(今までの演出のまま)。音は効果音の音量設定に従う(表の画面の音 SuccessSound.seFile)
//   ★公開の印 MONSUC_FX_RENEW_PUBLIC_RELEASE(17)が切のあいだは出さない。動画を撮る道具だけ window.__mhMonsucFxRenewPreview で見られる
//   絵と音の作り方: node tools/battle/battle-fx-renew-assets.js(モンヒロバトルと同じ8枚と音)・node tools/battle/monsuc-fx-renew-assets.js(足りない分)
//   何も保存しない

const msbOn = () => (typeof MONSUC_FX_RENEW_PUBLIC_RELEASE !== 'undefined' && MONSUC_FX_RENEW_PUBLIC_RELEASE === true)
  || (typeof window !== 'undefined' && window.__mhMonsucFxRenewPreview === true);
// 設定の軽さ(読むだけ)。msxTfxOpt が無いとき(読み込み順)は豪華・揺れあり
const msbOpt = () => (typeof msxTfxOpt === 'function' ? msxTfxOpt() : { lite: false, shake: true, calm: false });
// いまの画面で一新した演出を出すか。lite … 呼ぶ側の軽さ(MsaStage の lite・動きを減らす)
const msbActive = (lite = false) => { if (lite || !msbOn()) return false; const o = msbOpt(); return !o.lite && !o.calm; };

// コマ送りの絵(1コマを横に並べた帯)。モンヒロバトルの一新と同じ絵 + かしこさ技の水色の粒
const MSB_SHEETS = Object.freeze({
  'toon-star':    { src: 'images/fx/battle/toon-star.webp', n: 11, w: 120, h: 120 },
  'flame-swirl':  { src: 'images/fx/battle/flame-swirl.webp', n: 14, w: 120, h: 120 },
  'sparkle-pink': { src: 'images/fx/battle/sparkle-pink.webp', n: 16, w: 112, h: 112 },
  'sparkle-cyan': { src: 'images/fx/battle/sparkle-cyan.webp', n: 16, w: 112, h: 112 },
  'slash-cyan':   { src: 'images/fx/battle/slash-cyan.webp', n: 6, w: 120, h: 144 },
  'spark-rise':   { src: 'images/fx/battle/spark-rise.webp', n: 12, w: 112, h: 112 },
  'thunder-ball': { src: 'images/fx/battle/thunder-ball.webp', n: 20, w: 104, h: 120 },
  'water-splash': { src: 'images/fx/battle/water-splash.webp', n: 16, w: 112, h: 112 },
  'smoke-dark':   { src: 'images/fx/battle/smoke-dark.webp', n: 19, w: 112, h: 112 },
});
// 効果音(v2・社長「音がしょぼい」→ 1音でなく重ねた音 se-ms-*。作り方 tools/battle/monsuc-fx-renew-assets.js)。
//   音量は -18 LUFS を軸に、弱い技 -19・強い技 -17 で厚みと長さに差をつけた。lead … 当たる瞬間より前から鳴り始める長さ(ms。雷の放電の溜め)
const MSB_SE = Object.freeze({
  strikeS: { src: 'audio/se-ms-strike-s.mp3' }, strikeL: { src: 'audio/se-ms-strike-l.mp3' },
  slashS: { src: 'audio/se-ms-slash-s.mp3' }, slashL: { src: 'audio/se-ms-slash-l.mp3' },
  fire: { src: 'audio/se-ms-fire.mp3' }, thunder: { src: 'audio/se-ms-thunder.mp3', lead: 220 },
  magicS: { src: 'audio/se-ms-magic-s.mp3' }, magicL: { src: 'audio/se-ms-magic-l.mp3' },
  dark: { src: 'audio/se-ms-dark.mp3' }, water: { src: 'audio/se-ms-water.mp3' },
  bigRise: { src: 'audio/se-ms-big-rise.mp3' }, bigBoom: { src: 'audio/se-ms-big-boom.mp3' }, cutRise: { src: 'audio/se-ms-cut-rise.mp3' },
  cheer: { src: 'audio/se-ms-cheer.mp3' }, kikiCharge: { src: 'audio/se-ms-kiki-charge.mp3' }, kikiHit: { src: 'audio/se-ms-kiki-hit.mp3' },
  ko: { src: 'audio/se-ms-ko.mp3' }, guard: { src: 'audio/se-bt-guard.mp3' },
  fanfare: { src: 'audio/se-ms-fanfare.mp3' }, miss: { src: 'audio/se-ms-miss.mp3' },
});
// 当たりの種類。s: コマ送りの絵・col: 光と輪の色・hit: 当たりの音 [弱い技(ランク1・2), 強い技(ランク3から)]・p: 粒の飛び方(burst 外へ / rise 上へ / fall 下へ)
const MSB_KIND = Object.freeze({
  strike:  { s: 'toon-star', col: '#fb923c', c2: '#fde047', hit: ['strikeS', 'strikeL'], p: 'burst' },
  slash:   { s: 'slash-cyan', col: '#67e8f9', c2: '#e0f2fe', hit: ['slashS', 'slashL'], p: 'burst' },
  fire:    { s: 'flame-swirl', col: '#f97316', c2: '#fde047', hit: ['fire', 'fire'], p: 'rise' },
  thunder: { s: 'thunder-ball', col: '#fde047', c2: '#fff7cc', hit: ['thunder', 'thunder'], p: 'burst' },
  magic:   { s: 'sparkle-cyan', col: '#67e8f9', c2: '#c4b5fd', hit: ['magicS', 'magicL'], p: 'burst' },
  pink:    { s: 'sparkle-pink', col: '#f472b6', c2: '#fbcfe8', hit: ['magicS', 'magicL'], p: 'rise' },
  dark:    { s: 'smoke-dark', col: '#a855f7', c2: '#e9d5ff', hit: ['dark', 'dark'], p: 'burst' },
  water:   { s: 'water-splash', col: '#38bdf8', c2: '#e0f2fe', hit: ['water', 'water'], p: 'fall' },
  holy:    { s: 'spark-rise', col: '#fde68a', c2: '#fffbeb', hit: ['magicL', 'magicL'], p: 'rise' },
});
const msbHash = (s) => { let h = 2166136261; const t = String(s || ''); for (let i = 0; i < t.length; i += 1) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
// 色(#rrggbb)の色相 0〜360。読めなければ -1
const msbHue = (hex) => {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || '')); if (!m) return -1;
  const [r, g, b] = [m[1], m[2], m[3]].map((x) => parseInt(x, 16) / 255); const mx = Math.max(r, g, b); const mn = Math.min(r, g, b); const d = mx - mn;
  if (d < 0.12) return -1; // 灰色・白っぽい
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
};
// 技の名前の字から決まる当たり(名前が一番その技らしい。動きの表より先に見る)
const MSB_NAME_KIND = Object.freeze([
  ['fire', /火|炎|焔|煉獄|バーン|ファイア|フレイム/], ['thunder', /雷|サンダー|ライトニング|ボルト|スタナー/], ['magic', /氷|冷|吹雪|ブリザード|フリーズ/],
  ['water', /水|泡|しぶき|アクア|スプラッシュ/], ['dark', /闇|影|ダーク|シャドウ|宵|呪|アビス|ドクロ/], ['slash', /斬|刃|ひっかき|クロウ|ナイフ|突き刺し|爪|牙|閃/],
  // ステップ2で全部の技を並べて見直した分(上のどれにも当たらない名前だけ): 爆弾・ボムは爆ぜる炎、プラズマは雷、地震は打撃
  ['fire', /爆弾|グレネード|ボム/], ['thunder', /プラズマ/], ['strike', /地震/],
]);
// 技の当たりの種類。motionKind … 試合の場が引いた技の動き(monsucMotionKind)・kind … 'pow' ちから / 'wise' かしこさ・name … 技の名前
const msbKindOf = (motionKind, kind, name = '') => {
  const nm = String(name || ''); const byName = nm ? MSB_NAME_KIND.find(([, re]) => re.test(nm)) : null;
  if (byName) return byName[0];
  const sp = motionKind && typeof skillFxSpecOf === 'function' ? skillFxSpecOf(motionKind) : null;
  const over = sp ? String(sp.over || '') : ''; const body = sp ? String(sp.body || '') : '';
  const bits = sp && Array.isArray(sp.fx) ? sp.fx.map((f) => String((f && f.p) || (f && f.kind) || '')).join(',') : '';
  if (/xslash|claw|slash/.test(over) || /slash/.test(body)) return 'slash';
  if (/thunder|bolt/.test(over) || /bolt/.test(bits)) return 'thunder';
  if (/fire|flame/.test(over) || /fire/.test(bits)) return 'fire';
  if (/shadow|ghost/.test(over)) return 'dark';
  if (/pillar|aurora/.test(over)) return 'holy';
  if (/bloom|heart/.test(over) || /heart|petal|sakura/.test(bits)) return 'pink';
  const hue = sp ? msbHue(sp.c2) : -1;
  if (kind === 'wise') {
    if (hue >= 270 && hue < 300) return 'dark';
    if (hue >= 300 || (hue >= 0 && hue < 15)) return 'pink';
    if (hue >= 15 && hue < 45) return 'fire';
    if (hue >= 45 && hue < 70) return 'thunder';
    return 'magic';
  }
  if (/fist|boom|dust|wave/.test(over) || /jab|kick|punch|hop|roll|dive|dash|jump|flip/.test(body)) return 'strike';
  return hue >= 15 && hue < 40 && /cast|gather/.test(body) ? 'fire' : 'strike';
};

// ---- 音 ----
// 鳴らす(表の画面の音。効果音の音量・消音の設定がそのまま効く)。timers に積むと、呼ぶ側が片付けで止められる
const msbSe = (name, ms = 0, timers = null) => {
  const se = MSB_SE[name]; if (!se) return; const src = se.src;
  const play = () => { try { if (typeof SuccessSound !== 'undefined' && SuccessSound && typeof SuccessSound.seFile === 'function') SuccessSound.seFile(src); } catch (_) { /* 鳴らせなくても演出は続ける */ } };
  const w = Math.max(0, Math.round((Number(ms) || 0) - (Number(se.lead) || 0)));
  if (w <= 0) { play(); return; }
  const id = setTimeout(play, w); if (Array.isArray(timers)) timers.push(id);
};
let msbPreloaded = false;
// 試合の場・カットインを開いたら、絵と音を先に読む(最初の1回だけ絵が遅れて出るのを防ぐ)。起動時の読み込みには入れない
const msbPreload = () => {
  if (msbPreloaded || typeof window === 'undefined') return; msbPreloaded = true;
  Object.values(MSB_SHEETS).forEach((sh) => { try { const im = new Image(); im.decoding = 'async'; im.src = sh.src; } catch (_) { /* 次に出すときに読む */ } });
  // 音は最初に鳴らすときに読む(モンサクの画面は Audio_ を直接触らない決まり・success-sound-check.js)
};
// 試合の1行の音(useMsaSfx から。一新が出ているときだけ)。鳴らしたら true(呼ぶ側は今までの合成音を鳴らさない)
//   info: { e, fx, hitMs, motionKind }。技は「カットインの帯 → 構え → 当たり」、KO は砕ける音、ガードは盾で受ける音
const msbRowSe = (info, timers) => {
  const e = info && info.e; if (!e) return false;
  if (e.ev === 'ko') { msbSe('ko', 160, timers); return true; } // 一瞬の無音 → 重い一撃
  if (e.ev === 'guard') { msbSe('guard', 0, timers); return true; }
  if (e.ev !== 'tech') return false;
  const fx = info.fx || {}; const k = MSB_KIND[msbKindOf(info.motionKind, e.kind, e.name)] || MSB_KIND.strike; const rank = Math.max(1, Number(fx.rank) || 1);
  const at = Math.max(0, Number(info.hitMs) || 0);
  if (fx.cut > 0) msbSe('cutRise', 0, timers); // カットイン: シュイーン
  if (rank >= 4 && at - (fx.cut || 0) > 300) msbSe('bigRise', fx.cut || 0, timers); // 大技の構え: 溜めの上昇音
  if (!e.hit) { msbSe('miss', at, timers); return true; } // はずれ・よけた: 風切り
  if (e.guarded) { msbSe('guard', at, timers); return true; }
  msbSe(k.hit[rank >= 3 ? 1 : 0], at, timers);
  if (rank >= 5 || (fx.fin && rank >= 3)) msbSe('bigBoom', at + 10, timers); // 大技・強いとどめ: 爆発と地鳴り
  return true;
};

// ---- 揺れ(triggerShake と同じ作り: 一度切ってから次のコマで入れる。設定「揺れ」が切・動きを減らすなら揺らさない) ----
//   key が変わるたびに、delay ms 後に lv(1〜4)の小さな揺れを1回。返す値は揺れの箱に付けるクラス
function useMsbShake(key, lv, delay) {
  const [on, setOn] = React.useState(0);
  React.useEffect(() => {
    setOn(0);
    if (key == null || !lv || !msbOpt().shake) return undefined;
    let t2 = null; let raf = 0;
    const t1 = setTimeout(() => {
      setOn(0);
      raf = requestAnimationFrame(() => { setOn(lv); t2 = setTimeout(() => setOn(0), lv >= 4 ? 520 : lv >= 3 ? 400 : 280); });
    }, Math.max(0, Number(delay) || 0));
    return () => { clearTimeout(t1); if (t2) clearTimeout(t2); if (raf) cancelAnimationFrame(raf); };
  }, [key]);
  return on ? `msb-shk m${on}` : '';
}

// ---- 見た目(この部品だけが使う。1回だけ head へ入れる) ----
const MSB_CSS = `
.msb{position:absolute;width:0;height:0;pointer-events:none;z-index:8}
.msb>i{position:absolute;left:0;top:0;display:block;pointer-events:none;opacity:0}
.msb>[data-msbfx]{overflow:hidden;contain:layout paint;transform:rotate(var(--r,0deg));animation:msbShow var(--d,300ms) linear var(--at,0ms) forwards}
.msb>[data-msbfx]>img{display:block;height:100%;width:calc(100% * var(--n));max-width:none;will-change:transform;animation:msbStep var(--fd,300ms) steps(var(--n)) var(--at,0ms) both}
.msb>[data-msbfx].loop>img{animation-iteration-count:infinite}
.msb>[data-msbfx].loop{animation-name:msbShowLoop}
@keyframes msbStep{from{transform:translateX(0)}to{transform:translateX(-100%)}}
@keyframes msbShow{0%,85%{opacity:1}100%{opacity:0}}
@keyframes msbShowLoop{0%{opacity:0}12%,85%{opacity:1}100%{opacity:0}}
.msb>.ring{border-radius:50%;border:var(--bw,4px) solid var(--c,#fde047);box-shadow:0 0 10px var(--c,#fde047);animation:msbRing var(--d,460ms) cubic-bezier(.2,.7,.3,1) var(--at,0ms) forwards}
@keyframes msbRing{0%{opacity:0;transform:scale(.25)}15%{opacity:1}100%{opacity:0;transform:scale(var(--s,2))}}
.msb>.wave{border-radius:50%;border:3px solid var(--c,#fde047);box-shadow:0 0 12px var(--c,#fde047);animation:msbWave var(--d,620ms) ease-out var(--at,0ms) forwards}
@keyframes msbWave{0%{opacity:0;transform:scale(.2,.12)}20%{opacity:.9}100%{opacity:0;transform:scale(1,.6)}}
.msb>.glow{border-radius:50%;background:radial-gradient(circle,var(--c,#fde047) 0,transparent 68%);mix-blend-mode:screen;animation:msbGlow var(--d,420ms) ease-out var(--at,0ms) forwards}
@keyframes msbGlow{0%{opacity:0;transform:scale(.6)}20%{opacity:var(--a,.35);transform:scale(1)}100%{opacity:0;transform:scale(1.25)}}
.msb>.lines{border-radius:50%;background:repeating-conic-gradient(transparent 0 9deg,var(--c,#fff) 9deg 11deg,transparent 11deg 24deg);-webkit-mask:radial-gradient(circle,transparent 34%,#000 44%,transparent 70%);mask:radial-gradient(circle,transparent 34%,#000 44%,transparent 70%);animation:msbLines var(--d,300ms) ease-out var(--at,0ms) forwards}
@keyframes msbLines{0%{opacity:0;transform:scale(.6) rotate(var(--r,0deg))}25%{opacity:.95}100%{opacity:0;transform:scale(1.3) rotate(var(--r,0deg))}}
.msb>.slit{height:4px;border-radius:4px;background:linear-gradient(90deg,transparent,#fff 45%,var(--c,#67e8f9) 60%,transparent);box-shadow:0 0 8px var(--c,#67e8f9);transform-origin:50% 50%;animation:msbSlit var(--d,200ms) ease-out var(--at,0ms) forwards}
@keyframes msbSlit{0%{opacity:0;transform:rotate(var(--r,0deg)) scaleX(.1)}30%{opacity:1;transform:rotate(var(--r,0deg)) scaleX(1)}100%{opacity:0;transform:rotate(var(--r,0deg)) scaleX(1.15)}}
.msb>.pt{width:var(--z,7px);height:var(--z,7px);margin:calc(var(--z,7px) / -2) 0 0 calc(var(--z,7px) / -2);border-radius:50%;background:var(--c2,#fff);box-shadow:0 0 6px var(--c,#fde047);animation:msbPt var(--d,520ms) cubic-bezier(.15,.8,.3,1) var(--at,0ms) forwards}
@keyframes msbPt{0%{opacity:0;transform:translate(0,0) scale(1)}12%{opacity:1}100%{opacity:0;transform:translate(var(--dx,0px),var(--dy,0px)) scale(.4)}}
.msb>.in{width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--c2,#fff);box-shadow:0 0 8px var(--c,#fde047);animation:msbIn var(--d,500ms) ease-in var(--at,0ms) forwards}
@keyframes msbIn{0%{opacity:0;transform:translate(var(--dx,0px),var(--dy,0px)) scale(1.4)}20%{opacity:1}90%{opacity:1}100%{opacity:0;transform:translate(0,0) scale(.3)}}
.msb-shk.m1{animation:msbShk1 .28s linear both}.msb-shk.m2{animation:msbShk2 .32s linear both}.msb-shk.m3{animation:msbShk3 .4s linear both}.msb-shk.m4{animation:msbShk4 .52s linear both}
@keyframes msbShk1{0%,100%{transform:translate(0,0)}25%{transform:translate(-2px,1px)}50%{transform:translate(2px,-1px)}75%{transform:translate(-1px,0)}}
@keyframes msbShk2{0%,100%{transform:translate(0,0)}20%{transform:translate(-3px,1px)}40%{transform:translate(3px,-2px)}60%{transform:translate(-2px,1px)}80%{transform:translate(1px,0)}}
@keyframes msbShk3{0%,100%{transform:translate(0,0)}15%{transform:translate(-4px,2px)}30%{transform:translate(4px,-2px)}45%{transform:translate(-3px,1px)}60%{transform:translate(3px,-1px)}80%{transform:translate(-1px,0)}}
@keyframes msbShk4{0%,100%{transform:translate(0,0)}12%{transform:translate(-5px,3px)}24%{transform:translate(5px,-2px)}36%{transform:translate(-4px,2px)}50%{transform:translate(4px,-1px)}66%{transform:translate(-2px,1px)}82%{transform:translate(1px,0)}}
.msa-stage.msb-on .msa-cut .cf{display:none}
.msx .msx-ax.msb-on .flash{background:radial-gradient(circle at 34% 62%,#fde68acc,#f9731666 38%,transparent 66%)}
.msx .msx-ax.msb-on.noshk .shk{animation:none}
.msx .msx-ax.msb-on .msb{z-index:4}
.msx .msx-ax.msb-on .dot{position:absolute;width:7px;height:7px;margin:-3px 0 0 -3px;border-radius:50%;background:#fff;box-shadow:0 0 6px var(--c,#f472b6),0 0 12px var(--c,#f472b6);opacity:0;animation:msbDot var(--d,900ms) cubic-bezier(.15,.8,.3,1) var(--at,0s) both;will-change:transform,opacity}
@keyframes msbDot{0%{opacity:0;transform:translate(0,0) scale(.4)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx,0px),var(--dy,0px)) scale(1)}}
.msx .msx-ax.msb-on .orb{position:absolute;right:36%;top:33%;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,#fff,#fde047 40%,transparent 70%);z-index:3;animation:msbOrb .6s .1s ease-in-out infinite alternate}
@keyframes msbOrb{from{opacity:.6;transform:scale(.85)}to{opacity:1;transform:scale(1.15)}}
.msx .msx-ax.msb-on .sweep{position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,#ffffffaa 48%,transparent 62%);transform:translateX(-120%);animation:msbSweep .5s .25s ease-out both}
@keyframes msbSweep{to{transform:translateX(120%)}}
@media (prefers-reduced-motion: reduce){.msb,.msb-shk{display:none;animation:none}}`;
const msbEnsureCss = () => {
  if (typeof document === 'undefined' || document.getElementById('msb-css')) return;
  const el = document.createElement('style'); el.id = 'msb-css'; el.textContent = MSB_CSS; document.head.appendChild(el);
};

// 1枚のコマ送りの絵。size … 幅(px)・at … 出す時刻・d … 見せる長さ・r … 回す角度・x/y … ずれ(px)
const MsbSprite = ({ k, size, at, d, r = 0, x = 0, y = 0, loop = false }) => {
  const sh = MSB_SHEETS[k]; if (!sh) return null;
  const w = Math.round(size); const h = Math.round(size * sh.h / sh.w);
  const fd = loop ? Math.max(320, sh.n * 55) : d;
  return <i data-msbfx={k} className={loop ? 'loop' : undefined} style={{ left: Math.round(x - w / 2), top: Math.round(y - h / 2), width: w, height: h, '--n': sh.n, '--r': `${r}deg`, '--at': `${Math.round(at)}ms`, '--d': `${Math.round(d)}ms`, '--fd': `${Math.round(fd)}ms` }}>
    <img src={sh.src} alt="" draggable={false}/></i>;
};

// 当たり(試合の場の「当たりの光」の位置に置く。親の .msa-hx の位置決め(高さ)を借りる)
//   e … 試合の記録の行(tech)・motionKind … 技の動き・rank … 技のランク(1〜5)・at … 当たる瞬間(ms)・fin … とどめ
function MsbHit({ e, x, motionKind, rank, at, fin }) {
  if (!e || !e.hit) return null;
  msbEnsureCss();
  const kd = msbKindOf(motionKind, e.kind, e.name); const K = MSB_KIND[kd] || MSB_KIND.strike;
  const rk = Math.max(1, Math.min(5, Number(rank) || 1));
  const h = msbHash(`${e.move || e.name}|${kd}`); const vary = (n, m) => ((h >>> n) % m);
  const U = [92, 104, 118, 136, 160][rk - 1]; // 当たりの大きさ(px)
  const dir = e.side === 'B' ? -1 : 1; // 攻め手から見た向き(粒が後ろへ抜ける)
  const out = [];
  const g = e.guarded ? 0.6 : 1; // ガードされた当たりは小さく
  const rot = vary(0, 40) - 20;
  // 1) 受け手のまわりの技の色の光(場全体は光らせない)
  out.push(<i key="g" className="glow" style={{ width: U * 2.3, height: U * 2.3, marginLeft: -U * 1.15, marginTop: -U * 1.15, '--c': K.col, '--a': (0.16 + rk * 0.05 + (e.crit ? 0.08 : 0)).toFixed(2), '--at': `${at}ms`, '--d': `${380 + rk * 40}ms` }}/>);
  // 2) コマ送りの絵(最大3枚)。種類ごとに重ね方を変える
  const S = (key, p) => out.push(<MsbSprite key={key} k={K.s} {...p}/>);
  if (kd === 'slash') {
    const base = 10 + vary(3, 50);
    const n = rk >= 4 ? 3 : rk >= 2 ? 2 : 1;
    [0, 62, -34].slice(0, n).forEach((a, j) => S(`s${j}`, { size: U * 1.2 * g * (j ? 0.92 : 1), at: at - 20 + j * 55, d: 170, r: base + a }));
    [0, 62].slice(0, n >= 2 ? 2 : 1).forEach((a, j) => out.push(<i key={`sl${j}`} className="slit" style={{ width: U * 1.6, marginLeft: -U * 0.8, marginTop: -2, '--c': K.col, '--r': `${base + a - 90}deg`, '--at': `${at - 30 + j * 55}ms`, '--d': '200ms' }}/>));
  } else if (kd === 'fire' || kd === 'thunder' || kd === 'dark' || kd === 'water') {
    S('a', { size: U * 1.25 * g, at: at - 15, d: kd === 'thunder' ? 320 : 420, r: rot });
    if (rk >= 3) S('b', { size: U * 0.85 * g, at: at + 110, d: 340, r: -rot * 1.5, x: dir * U * (0.18 + vary(6, 10) / 50), y: -U * 0.22 });
    if (rk >= 5) S('c', { size: U * 0.9, at: at + 230, d: 360, r: rot + 40, x: -dir * U * 0.25, y: U * 0.05 });
  } else if (kd === 'holy') {
    S('a', { size: U * 1.2, at: at - 30, d: 520, y: -U * 0.25 });
    if (rk >= 3) S('b', { size: U * 0.8, at: at + 80, d: 420, x: dir * U * 0.3, y: -U * 0.1, r: 8 });
  } else { // strike・magic・pink: 小さいはじけ → 大きいはじけ(ランク1は1つ)
    if (rk >= 2) S('a', { size: U * 0.6 * g, at: at - 40, d: 220, r: rot - 15, x: -dir * U * 0.14, y: -U * 0.12 });
    S('b', { size: U * 1.15 * g, at: at + (rk >= 2 ? 40 : 0), d: 330, r: rot });
    if (rk >= 4) S('c', { size: U * 0.8, at: at + 170, d: 320, r: rot + 30, x: dir * U * 0.22, y: -U * 0.2 });
  }
  // 3) 衝撃波の輪(ランク2から。ランク4で2重・5で3重と地をはう波)
  const rings = rk >= 5 ? 3 : rk >= 4 ? 2 : rk >= 2 ? 1 : 0;
  for (let j = 0; j < rings; j += 1) out.push(<i key={`r${j}`} className="ring" style={{ width: U * 0.8, height: U * 0.8, marginLeft: -U * 0.4, marginTop: -U * 0.4, '--c': j === 1 ? K.c2 : K.col, '--bw': `${Math.max(2, 5 - j)}px`, '--s': (1.8 + j * 0.7 + rk * 0.1).toFixed(2), '--at': `${at + j * 90}ms`, '--d': `${420 + j * 110}ms` }}/>);
  if (rk >= 5 || fin) out.push(<i key="w" className="wave" style={{ width: U * 3.4, height: U * 0.9, marginLeft: -U * 1.7, marginTop: U * 0.35, '--c': K.col, '--at': `${at + 40}ms`, '--d': '640ms' }}/>);
  // 4) 打撃・斬撃の速度線(ランク3から)
  if (rk >= 3 && (kd === 'strike' || kd === 'slash')) out.push(<i key="l" className="lines" style={{ width: U * 2.2, height: U * 2.2, marginLeft: -U * 1.1, marginTop: -U * 1.1, '--c': K.c2, '--r': `${rot}deg`, '--at': `${at}ms`, '--d': '300ms' }}/>);
  // 5) 粒(数はランクで増やす。飛び方は種類ごと)
  const np = 3 + rk * 2;
  for (let j = 0; j < np; j += 1) {
    const a = ((j / np) * 360 + vary(9, 30)) * Math.PI / 180; const r = U * (0.55 + ((j * 7 + vary(12, 5)) % 5) * 0.14);
    let dx = Math.cos(a) * r; let dy = Math.sin(a) * r;
    if (K.p === 'rise') { dx *= 0.55; dy = -Math.abs(dy) - U * 0.35; } else if (K.p === 'fall') { dx *= 0.8; dy = Math.abs(dy) * 0.6 + U * 0.1; } else dx += dir * U * 0.15;
    out.push(<i key={`p${j}`} className="pt" style={{ '--c': K.col, '--c2': j % 3 ? K.c2 : '#fff', '--z': `${4 + (j % 3) * 2}px`, '--dx': `${Math.round(dx)}px`, '--dy': `${Math.round(dy)}px`, '--at': `${at + 20 + (j % 4) * 18}ms`, '--d': `${460 + (j % 3) * 90}ms` }}/>);
  }
  return <div className="msa-hx msb" style={{ left: `${x * 100}%` }} aria-hidden="true" data-msb-hit={kd} data-msb-rank={rk}>{out}</div>;
}

// 大技(ランク4・5)の構え: 攻め手へ技の色の粒が集まり、足元から光が立ちのぼる(カットインのあと・構えのあいだ)
function MsbCharge({ e, x, motionKind, rank, at, dur }) {
  if (!e || !(rank >= 4) || !(dur > 120)) return null;
  msbEnsureCss();
  const K = MSB_KIND[msbKindOf(motionKind, e.kind, e.name)] || MSB_KIND.strike;
  const U = rank >= 5 ? 130 : 110; const out = [];
  out.push(<MsbSprite key="sr" k="spark-rise" size={U * 1.3} at={at} d={dur + 120} y={-U * 0.2} loop/>);
  const n = rank >= 5 ? 12 : 8;
  for (let j = 0; j < n; j += 1) {
    const a = (j / n) * Math.PI * 2; const r = U * (0.9 + (j % 3) * 0.25);
    out.push(<i key={`i${j}`} className="in" style={{ '--c': K.col, '--c2': K.c2, '--dx': `${Math.round(Math.cos(a) * r)}px`, '--dy': `${Math.round(Math.sin(a) * r)}px`, '--at': `${Math.round(at + (j % 4) * (dur / 8))}ms`, '--d': `${Math.round(Math.max(260, dur * 0.55))}ms` }}/>);
  }
  return <div className="msa-hx msb" style={{ left: `${x * 100}%` }} aria-hidden="true" data-msb-charge={rank}>{out}</div>;
}

// KO: 倒れた子の上で大きなはじけと衝撃の輪(画面全体は光らせない)
function MsbKo({ x }) {
  msbEnsureCss();
  const U = 150;
  return (
    <div className="msa-hx msb" style={{ left: `${x * 100}%` }} aria-hidden="true" data-msb-ko="1">
      <i className="glow" style={{ width: U * 2.2, height: U * 2.2, marginLeft: -U * 1.1, marginTop: -U * 1.1, '--c': '#fbbf24', '--a': '.4', '--at': '60ms', '--d': '600ms' }}/>
      <MsbSprite k="toon-star" size={U * 1.4} at={40} d={560} r={8}/>
      <i className="ring" style={{ width: U * 0.7, height: U * 0.7, marginLeft: -U * 0.35, marginTop: -U * 0.35, '--c': '#fef08a', '--bw': '5px', '--s': '2.6', '--at': '60ms', '--d': '560ms' }}/>
      <i className="ring" style={{ width: U * 0.7, height: U * 0.7, marginLeft: -U * 0.35, marginTop: -U * 0.35, '--c': '#fb923c', '--bw': '3px', '--s': '3.4', '--at': '180ms', '--d': '640ms' }}/>
      <i className="wave" style={{ width: U * 3.2, height: U * 0.8, marginLeft: -U * 1.6, marginTop: U * 0.35, '--c': '#fbbf24', '--at': '80ms', '--d': '700ms' }}/>
    </div>
  );
}

// ---- 助手のカットイン(MsxAxCutin)の一新 ----
// みゅあ「キラキラ声援」: 絵文字(✨★✦♥・📣)のかわりに、胸のあたりから光の粒が弾け、桃色の光が3回はじける。メガホンの絵文字は出さず、声の波(輪)だけ
// きき「一撃入魂」: 字の前の 🔥 をやめ、打つ瞬間に炎が渦を巻く。白い閃光は炎の色の光に弱める
//   返す値: { cls, layer, sounds }。cls … カットインの箱に足すクラス・layer … 重ねる絵・sounds … 音([名前, ms] の並び。kd はききの打つ瞬間)
const msbAxFx = (aid, { short, sm, kdMs, first } = {}) => {
  if (!msbActive() || short) return null;
  msbEnsureCss(); msbPreload();
  const noshk = msbOpt().shake ? '' : ' noshk';
  if (aid === 'kiki') {
    const kd = Number(kdMs) || 450;
    const layer = (
      <div className="msb" style={{ left: '34%', top: '62%' }} aria-hidden="true" data-msb-ax="kiki">
        <MsbSprite k="flame-swirl" size={sm ? 200 : 250} at={kd - 40} d={620}/>
        <MsbSprite k="toon-star" size={sm ? 150 : 190} at={kd} d={360} r={14}/>
        <i className="ring" style={{ width: 90, height: 90, marginLeft: -45, marginTop: -45, '--c': '#fb923c', '--bw': '5px', '--s': '3', '--at': `${kd + 30}ms`, '--d': '560ms' }}/>
      </div>
    );
    return { cls: ` msb-on${noshk}`, layer, sounds: [['kikiCharge', 0], ['kikiHit', kd]] };
  }
  const n = sm ? 12 : 18; const cols = ['#f472b6', '#fde047', '#67e8f9', '#a78bfa'];
  const dots = Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + (i % 2) * 0.2; const r = (sm ? 80 : 110) + (i % 3) * 36; return <i key={`d${i}`} className="dot" style={{ left: '68%', top: '52%', '--c': cols[i % cols.length], '--dx': `${Math.round(Math.cos(a) * r)}px`, '--dy': `${Math.round(Math.sin(a) * r * 0.8)}px`, '--at': `${0.3 + (i % 5) * 0.07}s`, '--d': `${0.8 + (i % 4) * 0.12}s` }}/>; });
  const layer = (<React.Fragment>
    <div className="msb" style={{ left: '68%', top: '50%' }} aria-hidden="true" data-msb-ax="mua">
      <MsbSprite k="sparkle-pink" size={sm ? 150 : 190} at={300} d={520}/>
      <MsbSprite k="sparkle-pink" size={sm ? 100 : 130} at={560} d={460} x={-70} y={-60} r={30}/>
      <MsbSprite k="sparkle-cyan" size={sm ? 100 : 130} at={first ? 1400 : 760} d={460} x={60} y={40} r={-20}/>
    </div>
    {dots}
  </React.Fragment>);
  return { cls: ` msb-on${noshk}`, layer, sounds: first ? [['cheer', 0], ['magicS', 1400]] : [['cheer', 0]] };
};
// カットインの音(msbAxFx の sounds)。消えたら、まだ鳴っていない音を捨てる
function useMsbAxSound(list) {
  React.useEffect(() => {
    if (!Array.isArray(list) || !list.length) return undefined;
    if (typeof SuccessSound !== 'undefined' && SuccessSound && typeof SuccessSound.isActive === 'function' && !SuccessSound.isActive() && !(typeof window !== 'undefined' && window.__mhMonsucFxRenewPreview)) return undefined;
    const timers = []; list.forEach(([k, ms]) => msbSe(k, ms, timers));
    return () => timers.forEach(clearTimeout);
  }, []);
}
