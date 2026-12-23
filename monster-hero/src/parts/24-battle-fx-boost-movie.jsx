// ==================== 技の演出の強化: 必殺技の映像を流す部品(台帳 r1222-007) ====================
//   映像そのものは 24-battle-fx-boost-apoc.jsx(見本から自動で取り込む)。ここは、戦いの画面へ重ねる・音・とばす・手放すだけを持つ
//   ・流せない時(公開の印が切・WebGL が使えない・画面の軽さが軽め)は null を返し、今までの動画(71 の playBossMovie)に任せる
//   ・★約束は必ず終わらせる(途中で WebGL が失われた・戦いを出た・時間切れ)。計算・進み・保存には触れない
const BATTLE_FX_BOOST_MOVIES = Object.freeze({
  'movies/awakened-moo-apocalypse.mp4': Object.freeze({ film: () => BattleFxBoostApoc, base: '', sound: 'audio/se-awakened-moo-apocalypse-2.mp3' }),
});
const battleFxBoostMovieOf = (src) => { const M = BATTLE_FX_BOOST_MOVIES[String(src || '').split('?')[0]]; return M && BATTLE_FX_BOOST.renderer && BATTLE_FX_BOOST.shown && BATTLE_FX_BOOST.usable() && BATTLE_FX_BOOST_TRIAL.mode !== 'old' ? M : null; };
const battleFxBoostMovieReady = new Map(); // src → 絵の読み込み(戦いに入った時に始める)
const battleFxBoostMoviePreload = (src) => {
  const M = battleFxBoostMovieOf(src); if (!M) return false;
  if (!battleFxBoostMovieReady.has(src)) { const w = { ok: false }; battleFxBoostMovieReady.set(src, w); w.wait = M.film().load(M.base).then(() => { w.ok = true; return true; }, () => { battleFxBoostMovieReady.delete(src); return false; }); if (Audio_.preloadSE) Audio_.preloadSE(M.sound); }
  return true;
};
const battleFxBoostMovieDrop = () => { battleFxBoostMovieReady.forEach((w, src) => { const M = BATTLE_FX_BOOST_MOVIES[String(src).split('?')[0]]; if (M) M.film().drop(); }); battleFxBoostMovieReady.clear(); battleFxBoostBossBlobs.clear(); };
const BATTLE_FX_BOOST_MOVIE_GAP = 38; // コマの間(ミリ秒)
// 映像を戦いの画面へ重ねて流す(アポカリプスとボスの必殺技で共通)。流し終えたら true・流せなかったら false で終わる約束
//   make(canvas, 幅, 高さ) → { draw(ms), free() } / T = { eye とばせる始まり, skip とばす先, open 映像の終わり, end 上に残る終わり } / rate 映像の速さ / sound(ms) = そこから鳴らす → 止める関数
//   start = 映像の途中(この時刻)から始める
//   cover = 後ろの戦いの画面を隠してよい時間 [始め, 終わり](映像の時刻)/ pull(札, 口, ms) = 札を引く動き(無ければ null)
const battleFxBoostFilmRun = ({ make, T, gap, rate = 1, sound, cover, pull = null, tipAt = T.eye, start = 0 }) => new Promise((resolve) => {
  const root = document.getElementById('root'), box = document.createElement('div'), cv = document.createElement('canvas'), tip = document.createElement('div');
  box.setAttribute('data-boost-movie', ''); box.style.cssText = 'position:fixed;inset:0;z-index:66000;overflow:hidden;-webkit-tap-highlight-color:transparent;user-select:none';
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; tip.setAttribute('data-boss-movie-skip', ''); tip.style.opacity = '0'; tip.textContent = 'タップでスキップ'; box.append(cv, tip);
  document.body.appendChild(box);
  let film = null, raf = 0, last = -1e9, from = 0, told = false, gone = false, hid = false, hush = null, cap = 0; const cards = [], at = [box.offsetWidth / 2, box.offsetHeight * 0.15];
  const hide = (on) => { if (on !== hid && root) { root.style.visibility = on ? 'hidden' : ''; hid = on; } }; // 映像がおおっている間、後ろの戦いの画面を描かない
  const still = () => cards.forEach(([el, t]) => { el.style.transform = t; delete el.__r; });
  const tell = (v) => { if (!told) { told = true; hide(false); still(); box.style.pointerEvents = 'none'; tip.remove(); resolve(v); } };
  const end = (v) => { if (gone) return; gone = true; clearTimeout(cap); cancelAnimationFrame(raf); tell(v); if (film) { try { film.free(); } catch (e) {} } cv.width = cv.height = 1; box.remove(); };
  try { film = make(cv, box.offsetWidth, box.offsetHeight); } catch (e) { end(false); return; }
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!gone) end(true); });
  cap = setTimeout(() => end(true), T.end / rate + 4000);
  if (pull) {
    const mouth = document.querySelector('[data-boost-foe]'), m = mouth && mouth.getBoundingClientRect(); if (m && m.width) { at[0] = m.left + m.width / 2; at[1] = m.top + m.height * 0.3; }
    document.querySelectorAll('[data-slot-index]').forEach((el) => { if (!el.parentElement.closest('[data-slot-index]') && el.offsetWidth > 40) cards.push([el, el.style.transform]); });
  }
  const now = () => (performance.now() - from) * rate;
  box.addEventListener('click', () => { const t = now(); if (told || t < T.eye || t >= T.skip) return; from -= (T.skip - t) / rate; tip.style.opacity = '0'; if (hush) hush(); hush = sound(T.skip); });
  const step = () => {
    const t = now(); raf = requestAnimationFrame(step);
    if (!BATTLE_FX_BOOST.renderer) { if (hush) hush(); end(true); return; } // 戦いを出た・途中で WebGL が失われた
    if (performance.now() - last < gap - 6) return; last = performance.now();
    if (!told && cards.length && t <= T.eye + 80) pull(cards.map((c) => c[0]), at, t);
    tip.style.opacity = !told && t > tipAt && t < T.skip ? '1' : '0';
    hide(!!cover && t > cover[0] && t < cover[1]);
    let more = false; try { more = film.draw(t); } catch (e) { end(true); return; }
    if (t >= T.open) tell(true);
    if (!more) end(true);
  };
  from = performance.now() - start / rate; hush = sound(start); step();
});
const battleFxBoostMoviePlay = (src, { shake = true } = {}) => {
  const M = battleFxBoostMovieOf(src); if (!M || !battleFxBoostMoviePreload(src)) return null;
  const Film = M.film(), T = Film.T; BATTLE_FX_BOOST.slim(battleFxBoostFoeSets('AwakenedMoo'));
  return Promise.race([battleFxBoostMovieReady.get(src).wait, new Promise((q) => setTimeout(() => q(false), 2500))]).then((ok) => (!ok || !battleFxBoostMovieOf(src) ? false : battleFxBoostFilmRun({
    make: (cv, w, h) => new Film(cv, w, h, { calm: !shake }), T, gap: BATTLE_FX_BOOST_MOVIE_GAP, cover: [T.eye + 100, T.open - 60], pull: shake ? Film.pull : null,
    sound: (ms) => { const p = Audio_.playSeFileAt(M.sound, { from: ms / 1000, now: true }); return () => p.then((h) => { if (h) h.stop(0.05); }).catch(() => {}); },
  })));
};
// ほかのボスの必殺技の映像(1.5秒)。絵は、いま画面に出ている敵の絵。戦いの速さに合わせて早める(×4 は 2.5倍まで)
//   ★動きの合間に流すだけなので、流せない時(絵が 0.4秒で読めない・追いつきの間など)は false を返し、今までの演出のまま進む
const battleFxBoostBossOn = (foeId) => !!(BATTLE_FX_BOOST_EX.BOSS[foeId] && BATTLE_FX_BOOST.renderer && BATTLE_FX_BOOST.shown && BATTLE_FX_BOOST.usable() && BATTLE_FX_BOOST_TRIAL.mode !== 'old');
const battleFxBoostBossReady = (foeId) => { if (battleFxBoostBossOn(foeId)) battleFxBoostExReady(BATTLE_FX_BOOST_EX.BOSS[foeId][1]); };
const battleFxBoostBossBlobs = new Map(); // 敵の大きい絵(圧縮したまま 0.1〜0.2MB)。広げるのは流す時だけ
const battleFxBoostBossPreload = (foeId) => {
  if (!battleFxBoostBossOn(foeId)) return;
  const B = BATTLE_FX_BOOST_EX.BOSS[foeId], src = BATTLE_FX_BOOST_BOSS_ART[B[0]]; if (src && !battleFxBoostBossBlobs.has(foeId)) { battleFxBoostBossBlobs.clear(); battleFxBoostBossBlobs.set(foeId, fetch(src).then((q) => (q.ok ? q.blob() : null)).catch(() => null)); }
  if (Audio_.preloadSE) new Set(BATTLE_FX_BOOST_SOUNDS.list('BOSS', foeId).map((x) => x[1])).forEach((v) => Audio_.preloadSE(v));
};
// 音: 映像の時刻 at から。1本にまとめた音(se-boss-◯)は途中から鳴らし、×2以上では山場だけの短い音を山場の時刻に鳴らす。大きさは音の側でそろえてある
const battleFxBoostBossSound = (foeId, at, rate) => {
  const S = BATTLE_FX_BOOST_SOUNDS, L = S.list('BOSS', foeId), one = L.length === 1 && L[0][0] === 0, stops = [], timers = [];
  const ring = (src, g, from) => { try { const p = Audio_.playSeFileAt(src, { db: 20 * Math.log10(g), from, now: true }); stops.push(() => p.then((h) => { if (h) h.stop(0.05); }).catch(() => {})); } catch (e) {} };
  if (one && rate > 1 && S.PEAK) timers.push(setTimeout(() => ring(S.boss(foeId, rate)[0][1], L[0][2], 0), Math.max(0, (S.PEAK[foeId] - at) / rate)));
  else if (one) ring(L[0][1], L[0][2], at / 1000);
  else L.filter(([t]) => t >= at).forEach(([t, src, g]) => timers.push(setTimeout(() => ring(src, g, 0), (t - at) / rate)));
  return () => { timers.forEach(clearTimeout); if (one) stops.forEach((f) => f()); };
};
const BATTLE_FX_BOOST_BOSS_QUICK = Object.freeze({ speed: 3.5, start: 1000, rate: 4, after: 800 }); // ×4 は寄りを省き、山場だけを0.13秒ほど。after = 映像のあとの長さ(ほかの速さは1000)。(社長 12/22「周回だけ短く」。1回の長さを今までの約0.8秒に近づける)
//   mate = 狙われた味方。持ち上げる技(カワズモー)では、用意できていれば一緒に映す
const battleFxBoostBossPlay = async ({ foeId, imgUrl, name, enemyName, speed = 1, shake = true, mate = null }) => {
  if (!battleFxBoostBossOn(foeId) || !imgUrl) return false;
  const [, show, c1, c2, face, scale, , mouth, near, hold, cap] = BATTLE_FX_BOOST_EX.BOSS[foeId], B = BattleFxBoostExFilm.BOSS, Q = BATTLE_FX_BOOST_BOSS_QUICK, quick = speed >= Q.speed, rate = quick ? Q.rate : BattleFxBoostExFilm.rate(speed);
  const small = async () => { const im = new Image(); im.src = imgUrl; await im.decode(); return im; }, big = battleFxBoostBossBlobs.get(foeId), late = (ms) => new Promise((q) => setTimeout(() => q(null), ms));
  let img = !quick && big ? await Promise.race([big.then((b) => (b ? window.createImageBitmap(b) : null)).catch(() => null), late(250)]) : null; // 大きい絵が間に合わなければ、いま出ている絵で
  if (!img) img = await Promise.race([small().catch(() => null), late(400)]);
  const mb = hold && mate ? battleFxBoostExArt(mate.id, mate.imgUrl, mate.colors).blob : null, mi = mb ? await window.createImageBitmap(mb).catch(() => null) : null;
  if (!img || !battleFxBoostBossOn(foeId)) return false; BATTLE_FX_BOOST.slim(battleFxBoostFoeSets(foeId));
  return battleFxBoostFilmRun({
    make: (cv, w, h) => new BattleFxBoostExFilm(cv, w, h, { boss: true, img, name, tag: enemyName, c1, c2, show, face, scale, mouth: mouth || undefined, near: near || undefined, cap: cap || undefined, mid: cap ? 0.4 : undefined, mate: mi || undefined, eco: quick || undefined, calm: !shake }), // 渡した絵は部品が引き取り、free() で手放す
    T: { eye: 0, skip: B.skip, open: B.open, end: B.end }, gap: 40, rate, start: quick ? Q.start : 0, tipAt: 250, cover: [260, B.open - 60], sound: (at) => battleFxBoostBossSound(foeId, at, rate),
  }).then((ok) => { battleFxBoostExRest(); return ok && quick ? Q.after : ok; }); // 数なら、映像のあとの長さ
};
