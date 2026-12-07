// ==================== モンヒロバトルの技の演出の一新(ステップ1・台帳 r1205-056) ====================
// 社長 2026-12-05「モンバトとかモンサクのバトルとかも一新したいね」→ 素材後に案 → 動画。
// よく見る技5つ(ハムのワンツー・ミタラシの炎・ザンの斬撃・ピクシーのなげキッス・ライガーの必殺技「雷撃」)に、
// 集めた素材(CC0)のコマ送りの絵と録音の効果音で「溜め → 放つ → 当たる」を付ける。作り方: node tools/battle/battle-fx-renew-assets.js
//   ★見せるだけ。数字・効き目・待ち時間(battleWait・THEMED_ATTACK_MS)は変えない。時刻はいまの動きの「当たる瞬間」に合わせた ms(戦闘の速さで縮める)
//   ★黒いサンタで気になった点を避ける: 画面全体の白い光は出さない(必殺技の白い閃光も敵のまわりだけの色の光に弱める)/
//     技ごとに違う絵を使う(使い回しの光の輪・放射線・斬撃の線はこの技のあいだ隠す)/ 技の性質に合う絵だけ(打撃=星・炎=炎・魔法=光の粒・斬撃=刃・雷=雷)
//   ★重くしない: 絵は1コマ 104〜120px の帯で、動きは transform(steps)と opacity だけ。同時に出すのは1技あたり最大3枚
//   ★画面の軽さ「軽め」「最軽量」・prefers-reduced-motion では絵を出さない(今までの演出のまま)。音は効果音の音量設定に従う(Audio_.playSeFile)
const BATTLE_FX_RENEW_SHEETS = Object.freeze({
  'toon-star':    { src: 'images/fx/battle/toon-star.webp', n: 11, w: 120, h: 120 },
  'flame-swirl':  { src: 'images/fx/battle/flame-swirl.webp', n: 14, w: 120, h: 120 },
  'sparkle-pink': { src: 'images/fx/battle/sparkle-pink.webp', n: 16, w: 112, h: 112 },
  'slash-cyan':   { src: 'images/fx/battle/slash-cyan.webp', n: 6, w: 120, h: 144 },
  'spark-rise':   { src: 'images/fx/battle/spark-rise.webp', n: 12, w: 112, h: 112 },
  'thunder-ball': { src: 'images/fx/battle/thunder-ball.webp', n: 20, w: 104, h: 120 },
  'water-splash': { src: 'images/fx/battle/water-splash.webp', n: 16, w: 112, h: 112 },
  'smoke-dark':   { src: 'images/fx/battle/smoke-dark.webp', n: 19, w: 112, h: 112 },
});
const BATTLE_FX_RENEW_SE = Object.freeze({
  jab: 'audio/se-bt-jab.mp3', punch: 'audio/se-bt-punch.mp3', swing: 'audio/se-bt-swing.mp3',
  fireCast: 'audio/se-bt-fire-cast.mp3', fireHit: 'audio/se-bt-fire-hit.mp3',
  magicCast: 'audio/se-bt-magic-cast.mp3', magicHit: 'audio/se-bt-magic-hit.mp3',
  blade1: 'audio/se-bt-blade-1.mp3', blade2: 'audio/se-bt-blade-2.mp3', blade3: 'audio/se-bt-blade-3.mp3',
  elecCharge: 'audio/se-bt-elec-charge.mp3', thunder: 'audio/se-bt-thunder.mp3',
  // 勝ち負け・操作音(battleFxRenewUiSe)
  ko: 'audio/se-bt-ko.mp3', lose: 'audio/se-bt-lose.mp3',
  cardPick: 'audio/se-bt-card-pick.mp3', cardPlay: 'audio/se-bt-card-play.mp3', guard: 'audio/se-bt-guard.mp3',
});
// 技ごとの組み立て。fx: s = 絵・on = 'enemy'(敵の丸枠の中心)/ 'slot'(使う子の枠)・at = 出す時刻・dur = 見せる長さ(ms)・
//   size = 敵の丸枠(slot なら枠)の幅に対する倍率・x/y = ずれ(倍率と同じ単位)・rot = 回す角度・loop = コマを回し続ける(溜め)
//   at の書き方: 数字(攻撃の始まりからの ms)/ ['hit', ずらす ms] / ['hit2', ずらす ms](技ごとの動き SkillFxMotion の当たる時刻。skillFxSpecOf が決める)
//   se: [音, 時刻]。hide: この技のあいだ隠す、今までの使い回しの飾り(CSS の選び方)
const BATTLE_FX_RENEW = Object.freeze({
  // ハムのワンツー(種族の動き punch・580ms・1発目 186ms / 2発目 314ms): 軽い星 → 大きな星。音は風切り → 軽い拳 → 重い拳
  punch: { fx: [{ s: 'toon-star', on: 'enemy', at: 180, dur: 220, size: 0.6, x: -0.12, y: -0.08, rot: -20 }, { s: 'toon-star', on: 'enemy', at: 306, dur: 320, size: 1.15, rot: 12 }],
    se: [['swing', 110], ['jab', 186], ['punch', 314]], hide: '.thm-atk--punch .thm-atk__core,.thm-atk--punch .thm-atk__ring' },
  // ミタラシの炎(種族の動き fire・560ms・200ms から炎のビームが当たる): 敵の上で炎が渦を巻く。音は吹く → 燃え上がる
  fire: { fx: [{ s: 'flame-swirl', on: 'enemy', at: 190, dur: 360, size: 1.2 }],
    se: [['fireCast', 30], ['fireHit', 200]], hide: '.thm-atk--fire .thm-atk__core,.thm-atk--fire .thm-atk__ring' },
  // ザンの連撃(320ms・80 / 124 / 168ms に斬り抜ける): 斜めの刃の跡を3本。音は刃3種(今までの合成音1回の代わり)
  zan: { fx: [{ s: 'slash-cyan', on: 'enemy', at: 76, dur: 150, size: 1.25, rot: 13 }, { s: 'slash-cyan', on: 'enemy', at: 120, dur: 150, size: 1.15, rot: 69 },
    { s: 'slash-cyan', on: 'enemy', at: 164, dur: 160, size: 1.3, rot: 39 }],
    se: [['blade1', 80], ['blade2', 124], ['blade3', 168]], hide: '.atk-target-fx--zan .atk-target-fx__slash,.atk-target-fx--zan .atk-target-fx__bloom' },
  // ピクシーの「なげキッス」(技ごとの動き Pixie-n7・ハートを3つ投げる): 着いた所で桃色の光の粒がはじける。音は魔法陣が光る → はじける
  pixieKiss: { fx: [{ s: 'sparkle-pink', on: 'enemy', at: ['hit', -10], dur: 300, size: 1.1 }],
    se: [['magicCast', 0], ['magicHit', ['hit', 0]]], hide: '.skfx--Pixie-n7 .thm-atk__core,.skfx--Pixie-n7 .thm-atk__ring' },
  // ライガーの必殺技「雷撃」の溜め(650ms): 使う子の足元から金の電気が立ちのぼる
  tigerCharge: { fx: [{ s: 'spark-rise', on: 'slot', at: 0, dur: 650, size: 1.5, y: -0.1, loop: true }], se: [['elecCharge', 20]] },
  // ライガーの必殺技「雷撃」「超雷撃」「落雷共鳴」(技ごとの動き Tiger-u0 / u2 / u5・その場で溜めて雷を落とす): 金の雷が2度はじける
  //   今までの使い回しの雷の絵(skfx-over--thunder)・締めの線(SpecialFinish)・必殺技の衝撃の輪は隠す
  tigerThunder: { fx: [{ s: 'thunder-ball', on: 'enemy', at: ['hit', -20], dur: 320, size: 1.5 }, { s: 'thunder-ball', on: 'enemy', at: ['hit2', -10], dur: 300, size: 1.1, x: 0.18, y: -0.12, rot: 20 }],
    se: [['thunder', ['hit', -20]]],
    hide: '[data-skill-fx^="Tiger-u"] .skfx-over--thunder,[data-skill-fx^="Tiger-u"] .uex-impact,[data-skill-fx^="Tiger-u"] .thm-atk__core,[data-skill-fx^="Tiger-u"] .thm-atk__ring,.spm__finish,.spm__shock' },
});
// ライガーの固有技のうち、雷を落とす技(段階 0・2・5)だけをステップ1で替える
const BATTLE_FX_RENEW_TIGER_THUNDER = Object.freeze(['Tiger-u0', 'Tiger-u2', 'Tiger-u5']);
// いまの攻撃(attackAnim)が一新した技かを返す。どれでもなければ null(今までの演出・音のまま)
//   返す値: { kind, hit, hit2 }(hit/hit2 は技ごとの動きの当たる時刻 ms。種族の動き・ザンは null)
//   attackerId: 攻撃する子の種族 / skillName: 技の名前(固有技の溜めは attackAnim に名前が無いので、呼ぶ側が渡す)
// 公開の印(17 の BATTLE_FX_RENEW_PUBLIC_RELEASE)が切のあいだは出さない。動画を撮る道具だけ window.__mhBattleFxRenewPreview で見られる
const battleFxRenewOn = () => (typeof BATTLE_FX_RENEW_PUBLIC_RELEASE !== 'undefined' && BATTLE_FX_RENEW_PUBLIC_RELEASE === true)
  || (typeof window !== 'undefined' && window.__mhBattleFxRenewPreview === true);
const battleFxRenewKindOf = (anim, attackerId, skillName = null) => {
  if (!anim || !battleFxRenewOn()) return null;
  const name = String(skillName || anim.skillName || '');
  const out = (kind, theme = null) => {
    const sp = theme && typeof skillFxSpecOf === 'function' ? skillFxSpecOf(theme) : null;
    return { kind, hit: sp && Number.isFinite(sp.hit) ? sp.hit : null, hit2: sp && Number.isFinite(sp.hit2) ? sp.hit2 : null };
  };
  if (anim.charge === true) {
    if (attackerId !== 'Tiger' || typeof skillAttackThemeOf !== 'function') return null;
    return BATTLE_FX_RENEW_TIGER_THUNDER.includes(skillAttackThemeOf(attackerId, name, true)) ? out('tigerCharge') : null;
  }
  if (anim.zanCombo) return !anim.sakura && anim.charge !== false ? out('zan') : null;
  const theme = typeof themedAttackKindOf === 'function' ? themedAttackKindOf(anim, attackerId) : null;
  if (!theme) return null;
  if (anim.charge === false) return BATTLE_FX_RENEW_TIGER_THUNDER.includes(theme) ? out('tigerThunder', theme) : null;
  if (theme === 'Pixie-n7') return out('pixieKiss', theme);
  return theme === 'punch' || theme === 'fire' ? out(theme) : null;
};
// at の書き方(数字 / ['hit', ずらす] / ['hit2', ずらす])を ms へ直す。当たる時刻が分からなければ null(出さない)
const battleFxRenewAt = (at, info) => {
  if (Number.isFinite(at)) return at;
  if (!Array.isArray(at)) return null;
  const base = at[0] === 'hit2' ? (info && info.hit2) : (info && info.hit);
  return Number.isFinite(base) ? Math.max(0, base + (Number(at[1]) || 0)) : null;
};
// 一新した技の音を鳴らす(info は battleFxRenewKindOf の返す値)。鳴らしたら true(呼ぶ側は今までの合成音を鳴らさない)。msOf は戦闘の速さで縮める関数(60-app の battleMs)
const battleFxRenewPlaySe = (info, msOf) => {
  const spec = info && info.kind ? BATTLE_FX_RENEW[info.kind] : null;
  if (!spec || !spec.se || typeof Audio_ === 'undefined' || !Audio_.playSeFile) return false;
  const ms = typeof msOf === 'function' ? msOf : (v) => v;
  spec.se.forEach(([k, at]) => {
    const src = BATTLE_FX_RENEW_SE[k];
    if (!src) return;
    const play = () => { try { Audio_.playSeFile(src); } catch (e) {} };
    const t = battleFxRenewAt(at, info);
    if (t == null) return;
    const wait = Math.max(0, Math.round(ms(t)));
    if (wait <= 0) play(); else setTimeout(play, wait);
  });
  return true;
};
// バトル画面を開いたら、絵と音を先に読んでおく(最初の1回だけ絵が遅れて出るのを防ぐ)。起動時の読み込みには入れない
let battleFxRenewPreloaded = false;
const battleFxRenewPreload = () => {
  if (battleFxRenewPreloaded) return;
  battleFxRenewPreloaded = true;
  Object.values(BATTLE_FX_RENEW_SHEETS).forEach((sh) => { if (typeof Image === 'function') { const im = new Image(); im.decoding = 'async'; im.src = sh.src; } });
  Object.values(BATTLE_FX_RENEW_SE).forEach((src) => { if (typeof Audio_ !== 'undefined' && Audio_.preloadSE) Audio_.preloadSE(src); });
};
// 1つの絵(コマ送り)。外の枠が見える時間と位置、中の帯が横へコマを送る
//   ★帯は「枠の大きさの背景」にして背景の位置でコマを送る(r1207-028 レイドで落ちる)。前は帯の絵を枠の n 倍の幅に広げて transform で送っていたので、
//     1枚出すたびに帯全体(雷で 幅5000px×高300px・端末の点で 3倍)の描画の層ができ、iPhone の Safari は動く層を丸ごと描いて持つため1枚で数十MBになっていた。
//     見た目(コマの絵・速さ・大きさ)は同じ。層は枠の大きさだけになる
const btfxStripEnd = (n) => `${Math.round((n / Math.max(1, n - 1)) * 10000) / 100}%`;
const BattleFxRenewSprite = ({ k, x, y, size, delay, dur, loop, rot }) => {
  const sh = BATTLE_FX_RENEW_SHEETS[k];
  if (!sh) return null;
  const w = Math.round(size), h = Math.round(size * sh.h / sh.w);
  const frameMs = loop ? Math.max(320, sh.n * 55) : dur;
  return (
    <i data-btfx={k} data-btfx-loop={loop ? 'true' : undefined} style={{ left: Math.round(x), top: Math.round(y), width: w, height: h, marginLeft: -Math.round(w / 2), marginTop: -Math.round(h / 2),
      '--btfx-n': sh.n, '--btfx-rot': `${rot || 0}deg`, animationDelay: `${Math.round(delay)}ms`, animationDuration: `${Math.round(dur)}ms` }}>
      <b style={{ backgroundImage: `url("${sh.src}")`, '--btfx-end': btfxStripEnd(sh.n), animationDelay: `${Math.round(delay)}ms`, animationDuration: `${Math.round(frameMs)}ms` }}/>
    </i>
  );
};
// 見た目(この部品だけが使う)。必殺技の閃光は全部の必殺技で弱めた(70-bootstrap の .spm__flash)
const BATTLE_FX_RENEW_CSS = `
[data-btfx]{position:absolute;display:block;overflow:hidden;opacity:0;pointer-events:none;contain:layout paint;transform:rotate(var(--btfx-rot,0deg));animation-name:btfxShow;animation-timing-function:linear;animation-fill-mode:forwards}
[data-btfx-loop]{animation-name:btfxShowLoop}
[data-btfx]>b{display:block;width:100%;height:100%;background-repeat:no-repeat;background-size:calc(100% * var(--btfx-n)) 100%;background-position:0 0;animation-name:btfxStep;animation-timing-function:steps(var(--btfx-n));animation-fill-mode:both}
[data-btfx-loop]>b{animation-iteration-count:infinite}
@keyframes btfxStep{from{background-position:0 0}to{background-position:var(--btfx-end) 0}}
@keyframes btfxShow{0%,88%{opacity:1}100%{opacity:0}}
@keyframes btfxShowLoop{0%{opacity:0}12%,85%{opacity:1}100%{opacity:0}}
@media (prefers-reduced-motion: reduce){[data-btfx]{display:none}}`;
// 技の絵をまとめて置く。敵の丸枠(data-attack-target)と使う子の枠(data-slot-index)の位置を測って、画面に重ねる
//   off: 画面の軽さが「軽め」「最軽量」など(絵を出さない)/ speed: 戦闘の速さ(時刻を縮める)
const BattleFxRenewLayer = ({ anim, attackerId, skillName = null, speed = 1, off = false }) => {
  const info = off ? null : battleFxRenewKindOf(anim, attackerId, skillName);
  const kind = info ? info.kind : null;
  const [geo, setGeo] = React.useState(null);
  React.useEffect(() => { battleFxRenewPreload(); }, []);
  React.useLayoutEffect(() => {
    if (!kind || typeof document === 'undefined') { setGeo(null); return; }
    const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
    const enemy = box(document.querySelector('[data-attack-target]'));
    const slotEl = anim && anim.slotIndex != null ? document.querySelector(`[data-slot-index="${anim.slotIndex}"]`) : null;
    setGeo({ enemy, slot: box(slotEl) });
  }, [kind, anim]);
  if (!kind || !geo) return null;
  const spec = BATTLE_FX_RENEW[kind];
  const sp = Number(speed);
  const scale = 1 / (Number.isFinite(sp) && sp > 0 ? sp : 1);
  const out = [];
  spec.fx.forEach((p, i) => {
    const base = p.on === 'slot' ? geo.slot : geo.enemy;
    const at = battleFxRenewAt(p.at, info);
    if (!base || at == null) return;
    const unit = p.on === 'slot' ? Math.max(48, Math.min(base.w, 120)) : Math.max(90, Math.min(base.w, 170));
    out.push(<BattleFxRenewSprite key={`${kind}-${i}`} k={p.s} x={base.x + (p.x || 0) * unit} y={base.y + (p.y || 0) * unit} size={unit * (p.size || 1)}
      delay={at * scale} dur={Math.max(120, p.dur * scale)} loop={!!p.loop} rot={p.rot}/>);
  });
  return ReactDOM.createPortal(
    <div data-battle-fx-renew={kind} aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 9600 }}>
      <style>{BATTLE_FX_RENEW_CSS + (spec.hide ? `${spec.hide}{display:none !important}` : '')}</style>
      {out}
    </div>,
    document.body
  );
};

// ==== 勝ち負け・操作音(ステップ2・社長「勝ち負けの演出・操作音も新しく」) ====
// 鳴らしたら true(呼ぶ側は今までの合成音を鳴らさない)。公開の印が切なら何もせず false
//   ko 敵を倒した / lose 負け・リタイアの画面 / cardPick カードを選ぶ / cardPlay カードを出す / guard ガード
const battleFxRenewUiSe = (name) => {
  if (!battleFxRenewOn() || typeof Audio_ === 'undefined' || !Audio_.playSeFile) return false;
  const src = BATTLE_FX_RENEW_SE[name];
  if (!src) return false;
  try { Audio_.playSeFile(src); } catch (e) {}
  return true;
};
// 敵を倒した瞬間: 画面全体の白い光のかわりに、敵の上で大きな星形のはじけと衝撃の輪(公開の印が入っているときだけ。41 の EnemyDefeatFx が呼ぶ)
const BattleFxRenewKoBurst = () => {
  const [pos, setPos] = React.useState(null);
  React.useLayoutEffect(() => {
    const el = typeof document !== 'undefined' ? document.querySelector('[data-attack-target]') : null;
    if (!el) { setPos(null); return; }
    const r = el.getBoundingClientRect();
    setPos({ x: r.left + r.width / 2, y: r.top + r.height / 2, w: Math.max(90, Math.min(r.width, 170)) });
  }, []);
  if (!pos) return null;
  return (
    <div data-battle-fx-renew="ko" aria-hidden="true" className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 68000 }}>
      <style>{BATTLE_FX_RENEW_CSS + `[data-btfx-ko-ring]{position:absolute;border-radius:50%;border:4px solid rgba(254,240,138,.95);box-shadow:0 0 14px rgba(251,191,36,.9);opacity:0;animation:btfxKoRing 520ms ease-out 40ms forwards}
@keyframes btfxKoRing{0%{opacity:0;transform:scale(.3)}20%{opacity:1}100%{opacity:0;transform:scale(2.4)}}
@media (prefers-reduced-motion: reduce){[data-btfx-ko-ring]{display:none}}`}</style>
      <i data-btfx-ko-ring style={{ left: pos.x - pos.w / 2, top: pos.y - pos.w / 2, width: pos.w, height: pos.w }}/>
      <BattleFxRenewSprite k="toon-star" x={pos.x} y={pos.y} size={pos.w * 1.9} delay={0} dur={560} rot={8}/>
    </div>
  );
};

// ==== 敵の技の絵文字 → エフェクトの絵(ステップ2・社長「敵の技の絵文字をエフェクトに」・窓口「絵文字を演出の絵に使わない」) ====
// 公開の印が入っているときだけ、71 の敵の技(TACTICS_ENEMY_MOTION_SETS の絵文字・飛ばす物・当たりの印・覚醒ムーとカワズモーの飾り)を
// 絵文字のかわりにこの表の絵で出す。表に無い絵文字は星形のはじけ(打撃)にする
const BATTLE_FX_RENEW_EMOJI_SHEET = Object.freeze({
  '💥':'toon-star', '🐾':'toon-star', '🎲':'toon-star', '✋':'toon-star', '👊':'toon-star',
  '🔥':'flame-swirl', '🎃':'flame-swirl', '☄️':'flame-swirl',
  '⚡':'thunder-ball',
  '🌊':'water-splash', '💧':'water-splash', '💦':'water-splash',
  '💨':'slash-cyan', '🌪️':'slash-cyan',
  '💀':'smoke-dark', '👻':'smoke-dark', '🌀':'smoke-dark', '🩸':'smoke-dark', '💜':'smoke-dark', '👁️':'smoke-dark', '☯️':'smoke-dark',
  '🌺':'sparkle-pink', '🎤':'sparkle-pink', '💗':'sparkle-pink', '💤':'sparkle-pink', '💋':'sparkle-pink', '🍬':'sparkle-pink',
  '🌙':'sparkle-pink', '✨':'sparkle-pink', '🪶':'sparkle-pink', '🔧':'sparkle-pink',
});
const battleFxRenewEmojiSheet = (emoji) => {
  if (!emoji) return null;
  const e = String(emoji).trim();
  return BATTLE_FX_RENEW_EMOJI_SHEET[e] || BATTLE_FX_RENEW_EMOJI_SHEET[e.replace(/\uFE0F/g, '')] || BATTLE_FX_RENEW_EMOJI_SHEET[`${e.replace(/\uFE0F/g, '')}\uFE0F`] || 'toon-star';
};
// 動く飾り(<i> の中の絵文字)の代わりに、同じ大きさでコマを回し続ける絵。外の <i> の動き(落ちる・回る)はそのまま
const BattleFxRenewGlyph = ({ emoji, scale = 1.8 }) => {
  const sh = BATTLE_FX_RENEW_SHEETS[battleFxRenewEmojiSheet(emoji)];
  if (!sh) return null;
  return (
    <span data-btfx-glyph="" aria-hidden="true" style={{ display: 'inline-block', position: 'relative', overflow: 'hidden', verticalAlign: 'middle', width: `${scale}em`, height: `${scale * sh.h / sh.w}em`, '--btfx-n': sh.n,
      backgroundImage: `url("${sh.src}")`, '--btfx-end': btfxStripEnd(sh.n) }}>
      <style>{'[data-btfx-glyph]{background-repeat:no-repeat;background-size:calc(100% * var(--btfx-n)) 100%;background-position:0 0;animation:btfxGlyph 640ms steps(var(--btfx-n)) infinite}@keyframes btfxGlyph{from{background-position:0 0}to{background-position:var(--btfx-end) 0}}@media (prefers-reduced-motion: reduce){[data-btfx-glyph]{animation:none}}'}</style>
    </span>
  );
};
// 敵の丸枠の上に重ねていた絵文字(--em-e)の代わり。技が出るたびに1回はじける(親の data-em-fx-el の中に置く)
const BattleFxRenewEmojiBurst = ({ emoji }) => {
  const sh = BATTLE_FX_RENEW_SHEETS[battleFxRenewEmojiSheet(emoji)];
  if (!sh) return null;
  return (
    <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
      <style>{BATTLE_FX_RENEW_CSS}</style>
      <BattleFxRenewSprite k={battleFxRenewEmojiSheet(emoji)} x={0} y={0} size={130} delay={160} dur={620}/>
    </span>
  );
};
// 味方の枠に当たったときの絵(飛ばしていた絵文字・当たりの印の代わり)。geo は TacticsEnemyStageFx が測った枠の位置
const BattleFxRenewEnemyHit = ({ emoji, slots, ms, hit }) => {
  const k = battleFxRenewEmojiSheet(emoji);
  if (!k || !Array.isArray(slots) || !slots.length) return null;
  return (
    <>
      <style>{BATTLE_FX_RENEW_CSS}</style>
      {slots.map((t, i) => (
        <BattleFxRenewSprite key={`eh-${i}`} k={k} x={t.x} y={t.y} size={Math.min(t.w, t.h * 1.6) * 1.35} delay={Math.round(ms * hit)} dur={Math.max(300, Math.round(ms * 0.4))}/>
      ))}
    </>
  );
};

// ==== 敵の共通の演出に残っていた絵文字 → エフェクト(r1205-056 追記5・社長「絵文字も替えてから」) ====
// 71 の敵の丸枠の共通の演出(必殺技の溜めの ⚡ の輪・移動の 💨・通常攻撃と予告の ❗・必殺技の予告の回る ⚡・ためるの ✨・ムーの共通の ⚡)を、
// 公開の印が入っているときだけ絵文字のかわりにこれで出す。外側の要素(置き場所・明滅・回転の動き)はそのままで、中身だけ替える。
//   大きさは外側の字の大きさ(text-2xl など)に合わせて em で決める。絵を使わない CSS の光なので軽い(同時にいくつ出しても描き直しは少ない)
const BATTLE_FX_RENEW_MARK_CSS = `[data-btfx-spark]{display:inline-block;width:.2em;height:.95em;border-radius:.1em;vertical-align:middle;transform:rotate(var(--btfx-tilt,16deg));
background:linear-gradient(180deg,#fff 0%,var(--btfx-c,#fde68a) 45%,rgba(255,255,255,0) 100%);box-shadow:0 0 .25em var(--btfx-c,#fde68a),0 0 .6em var(--btfx-c,#fde68a)}
[data-btfx-spark="dot"]{width:.42em;height:.42em;border-radius:50%;background:radial-gradient(circle,#fff 0%,var(--btfx-c,#fde68a) 55%,rgba(255,255,255,0) 100%)}
[data-btfx-mark]{display:inline-block;font-family:system-ui,sans-serif;font-weight:900;font-style:italic;line-height:1;color:#fde047;-webkit-text-stroke:.06em #7c2d12;
text-shadow:0 0 .18em rgba(251,191,36,.95),0 .06em 0 #7c2d12;vertical-align:middle}`;
// 光の筋(雷・火花のかわり)。kind="dot" で丸い光の粒(✨のかわり)。color は光の色
const BattleFxRenewSpark = ({ color = '#fde68a', kind = null, tilt = 16 }) => (
  <>
    <style>{BATTLE_FX_RENEW_MARK_CSS}</style>
    <span data-btfx-spark={kind || ''} aria-hidden="true" style={{ '--btfx-c': color, '--btfx-tilt': `${tilt}deg` }}/>
  </>
);
// 「!」の印(❗のかわり)。絵文字ではなく、太い斜めの字に縁と光を付ける
const BattleFxRenewMark = () => (
  <>
    <style>{BATTLE_FX_RENEW_MARK_CSS}</style>
    <span data-btfx-mark="" aria-hidden="true">!</span>
  </>
);
