// ==================== ビートクエスト: ゆっくりした動きの時計(置いておくだけの熱を減らす) ====================
// 社長 r1226-895「全体的に熱持ちやすいかも」。Safari は、小さい動きが1つあるだけで画面全体を毎秒60回重ね直す。重さは、ほぼ重ね直す回数で決まる(測り: docs/progress/beat-quest-calm-0102/README.md)。
// 動きは CSS のまま。始まった動きをここで預かり、毎秒30回だけ進める。別々に進めると回数が足し算になるので、時計は1つ。
//   1回で動く幅が画面の1画素に満たない、ゆっくりした動きだけを入れる。速い動きを入れると、かくついて見える
//   bqxFlow … EX の満タンのゲージを流れる光 / bqxZap … 同じゲージの稲妻(8コマを順に切り替えるだけで、すべらない)/ bqxRing・bqxSpin・bqxPulse … EX を撃つ板の、光の輪・火花・字の明滅
//   ほか(検査や撮影の道具・画面の切り替え)が動きに触ったら、預かるのをやめて、そのままにする
//   この仕組みが無い端末では、CSS の動きが今までどおり走る
const BEAT_QUEST_CALM_MS = 1000 / 30;
const BEAT_QUEST_CALM_MOVES = new Set(['bqpSky', 'bqpNear', 'bqBreath', 'bqgoWait', 'bqxFlow', 'bqxZap', 'bqxRing', 'bqxSpin', 'bqxPulse']);
const beatQuestCalmStart = (doc) => {
  const held = new Map(), draws = new Set(); // 動き → こちらが最後に置いた時刻 / 一緒に描く絵(山場の敵の人形)
  let timer = 0, last = 0;
  const story = () => doc.documentElement.hasAttribute('data-mh-story');
  const mine = (a, t) => a.playState === 'paused' && Number.isFinite(a.currentTime) && Math.abs(a.currentTime - t) < 1 && !!a.effect && !!a.effect.target && a.effect.target.isConnected;
  const tick = () => {
    const now = performance.now(), d = Math.min(100, now - last); last = now;
    if (doc.hidden || story() || doc.querySelector('.mhqs[data-bq-full]')) return; // 見えない間・お話の間(70-bootstrap.jsx の html[data-mh-story] と同じ)・技の演出が画面を覆っている間は止める
    for (const [a, t] of held) { if (!mine(a, t)) held.delete(a); else { a.currentTime = t + d; held.set(a, t + d); } }
    for (const f of draws) f(now);
    if (!held.size && !draws.size) { clearInterval(timer); timer = 0; }
  };
  const wake = () => { if (!timer) { last = performance.now(); timer = setInterval(tick, BEAT_QUEST_CALM_MS); } };
  doc.addEventListener('animationstart', (e) => {
    if (!BEAT_QUEST_CALM_MOVES.has(e.animationName) || !e.target || typeof e.target.getAnimations !== 'function') return;
    for (const a of e.target.getAnimations({ subtree: !!e.pseudoElement })) {
      if (a.animationName !== e.animationName || !(a.playState === 'running' || (a.playState === 'paused' && story())) || held.has(a) || !a.effect || a.effect.target !== e.target || (a.effect.pseudoElement || '') !== (e.pseudoElement || '')) continue;
      const t = a.currentTime; if (!Number.isFinite(t)) continue;
      a.pause(); a.currentTime = t; held.set(a, t);
    }
    if (held.size) wake();
  });
  return (f) => { draws.add(f); wake(); return () => { draws.delete(f); }; }; // 同じ時計で描く。戻り値 … やめる
};
const beatQuestCalmDraw = typeof document !== 'undefined' && typeof document.getAnimations === 'function' && typeof performance !== 'undefined' ? beatQuestCalmStart(document) : null; // 無い端末では null(呼ぶ側が自分の時計で描く)
