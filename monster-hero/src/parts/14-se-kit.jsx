// ==================================================
// 効果音のファイル(audio/se-<名前>.mp3)を鳴らす共通の口(2026-12-22 社長「効果音も全体的に見直そう」)
//   名前と場面の対応表: docs/progress/se-renewal-2026-12-22/README.md
//   Audio_.fgPlaySeFile の上に、画面ごとに書き直しがちな3つの決まりを1か所に置いたもの(音量の設定と消音は、今までどおり Audio_ が受け持つ)
//   ・重ねすぎない … 同じ音は gap ミリ秒以内にもう1度鳴らさない。同じ組(scope)で同時に鳴るのは max 本まで(超えたら古い方を小さくして止める)
//   ・止められる   … 場面をとばした・画面を閉じた時に、その組の鳴っている音と、これから鳴る予約をまとめて止める
//   ・遅れない     … 場面に入った時に load で先に読んでおく
//
//   SeKit.load(['cb-play', 'cb-hit1'])                 先に読む
//   const h = SeKit.play('cb-hit1', { scope:'card' })  鳴らす。h.stop(秒) でその1本だけ止まる
//   SeKit.play('cb-hit3', { scope:'card', at:240 })    240ミリ秒あとに鳴らす(止めれば鳴らない)
//   SeKit.play('cb-hit1', { scope:'card', now:true }) 絵に合わせる音はこれ。付けないと 0.1秒遅れて鳴る(Tone の先読み)
//   SeKit.play('lf-door', { ok: () => true か false }) 鳴らす直前に聞き、false なら鳴らさない(絵に間に合わなかった音を、後から鳴らさない)
//   SeKit.stop('card')                                 その組を全部止める(0.12秒で小さくする)
// ==================================================
const SeKit = (() => {
  const GAP_MS = 120, MAX = 4, FADE_SEC = 0.12;
  const COUNT_MS = 1200, KEEP_MS = 8000;   // 本数に数えるあいだ(余韻は数えない)/ 止められるように控えておくあいだ(いちばん長い音6秒より長く)
  const live = [];         // { name, scope, dead, on, timer, player } on = 鳴らし始めた時刻(まだなら 0)
  const lastAt = new Map();
  const srcOf = (name) => `audio/se-${name}.mp3`;
  const drop = (x) => { const i = live.indexOf(x); if (i >= 0) live.splice(i, 1); };
  const kill = (x, sec) => {
    if (x.dead) return;
    x.dead = true; drop(x);
    if (x.timer) clearTimeout(x.timer);
    if (x.player) { try { x.player.stop(sec); } catch (_) {} }
  };
  const start = (x, opts) => {
    x.timer = null;
    if (x.dead) return;
    const now = Date.now(), gap = Number.isFinite(opts.gap) ? opts.gap : GAP_MS, key = `${x.scope}/${x.name}`;
    if (now - (lastAt.get(key) || 0) < gap) { x.dead = true; drop(x); return; }
    lastAt.set(key, now);
    x.on = now;
    const max = Number.isFinite(opts.max) ? Math.max(1, opts.max) : MAX;
    const same = live.filter((y) => y.scope === x.scope && y.on && now - y.on < COUNT_MS);
    for (let i = 0; i < same.length - max; i++) kill(same[i], FADE_SEC);
    Promise.resolve(Audio_.fgPlaySeFile(srcOf(x.name), { db: opts.db, now: !!opts.now, back: !!opts.back, wanted: () => !x.dead && (!opts.ok || opts.ok()) })).then((p) => {
      if (!p) { x.dead = true; drop(x); return; }
      if (x.dead) { p.stop(0); return; }
      x.player = p;
      setTimeout(() => drop(x), KEEP_MS);   // 鳴り終わりの知らせは来ない。終わった音を止めても何も起きない
    }).catch(() => { x.dead = true; drop(x); });
  };
  const play = (name, opts = {}) => {
    const x = { name: String(name), scope: opts.scope || 'main', dead: false, on: 0, timer: null, player: null };
    const h = { stop: (sec = FADE_SEC) => kill(x, sec) };
    if (typeof Audio_ === 'undefined' || !Audio_ || typeof Audio_.fgPlaySeFile !== 'function') return h;
    live.push(x);
    if (opts.at > 0) x.timer = setTimeout(() => start(x, opts), opts.at); else start(x, opts);
    return h;
  };
  // 裏でクイックの周回をしているあいだは鳴らさない(今までの Audio_.se と同じ決まり)
  const home = (name) => {
    if (typeof Audio_ !== 'undefined' && Audio_ && Audio_.isBackgroundSeQuiet && Audio_.isBackgroundSeQuiet()) return null;
    return play(name, { scope: 'home', back: true, now: true });   // back = 裏の周回でも呼ばれるので、裏のバトルと同じ口のまま(消す画面では消える)
  };
  const stop = (scope = 'main', sec = FADE_SEC) => { live.filter((x) => x.scope === scope).forEach((x) => kill(x, sec)); };
  const load = (names) => { if (typeof Audio_ !== 'undefined' && Audio_ && Audio_.preloadSE) names.forEach((n) => Audio_.preloadSE(srcOf(n))); };
  return { play, home, stop, load, srcOf, live: () => live.map((x) => ({ name: x.name, scope: x.scope, on: x.on > 0 })) };
})();
// HOME まわり・育成・すごろくの修行の音(2026-12-22 社長「この音で入れる」)
const homeSe = SeKit.home;
