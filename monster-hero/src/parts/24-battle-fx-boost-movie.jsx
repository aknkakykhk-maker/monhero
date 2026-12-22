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
const battleFxBoostMovieDrop = () => { battleFxBoostMovieReady.forEach((w, src) => { const M = BATTLE_FX_BOOST_MOVIES[String(src).split('?')[0]]; if (M) M.film().drop(); }); battleFxBoostMovieReady.clear(); };
const BATTLE_FX_BOOST_MOVIE_GAP = 38; // コマの間(ミリ秒)
// 映像を戦いの画面へ重ねて流す(アポカリプスとボスの必殺技で共通)。流し終えたら true・流せなかったら false で終わる約束
//   make(canvas, 幅, 高さ) → { draw(ms), free() } / T = { eye とばせる始まり, skip とばす先, open 映像の終わり, end 上に残る終わり } / rate 映像の速さ / sound(ms) = そこから鳴らす → 止める関数
//   cover = 後ろの戦いの画面を隠してよい時間 [始め, 終わり](映像の時刻)/ pull(札, 口, ms) = 札を引く動き(無ければ null)
const battleFxBoostFilmRun = ({ make, T, gap, rate = 1, sound, cover, pull = null, tipAt = T.eye }) => new Promise((resolve) => {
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
  from = performance.now(); hush = sound(0); step();
});
const battleFxBoostMoviePlay = (src, { shake = true } = {}) => {
  const M = battleFxBoostMovieOf(src); if (!M || !battleFxBoostMoviePreload(src)) return null;
  const Film = M.film(), T = Film.T; BATTLE_FX_BOOST.slim(battleFxBoostFoeSets('AwakenedMoo'));
  return Promise.race([battleFxBoostMovieReady.get(src).wait, new Promise((q) => setTimeout(() => q(false), 2500))]).then((ok) => (!ok || !battleFxBoostMovieOf(src) ? false : battleFxBoostFilmRun({
    make: (cv, w, h) => new Film(cv, w, h, { calm: !shake }), T, gap: BATTLE_FX_BOOST_MOVIE_GAP, cover: [T.eye + 100, T.open - 60], pull: shake ? Film.pull : null,
    sound: (ms) => { const p = Audio_.playSeFileAt(M.sound, { from: ms / 1000 }); return () => p.then((h) => { if (h) h.stop(0.05); }).catch(() => {}); },
  })));
};
// ほかのボスの必殺技の映像(1.5秒)。絵は、いま画面に出ている敵の絵。戦いの速さに合わせて早める(×4 は 2.5倍まで)
//   ★動きの合間に流すだけなので、流せない時(絵が 0.4秒で読めない・追いつきの間など)は false を返し、今までの演出のまま進む
const battleFxBoostBossOn = (foeId) => !!(BATTLE_FX_BOOST_EX.BOSS[foeId] && BATTLE_FX_BOOST.renderer && BATTLE_FX_BOOST.shown && BATTLE_FX_BOOST.usable() && BATTLE_FX_BOOST_TRIAL.mode !== 'old');
const battleFxBoostBossPreload = (foeId) => { if (battleFxBoostBossOn(foeId) && Audio_.preloadSE) new Set(BATTLE_FX_BOOST_SOUNDS.list('BOSS', foeId).map((x) => x[1])).forEach((src) => Audio_.preloadSE(src)); };
const battleFxBoostBossPlay = async ({ foeId, imgUrl, name, enemyName, speed = 1, shake = true }) => {
  if (!battleFxBoostBossOn(foeId) || !imgUrl) return false;
  const [, show, c1, c2, face, scale] = BATTLE_FX_BOOST_EX.BOSS[foeId], B = BattleFxBoostExFilm.BOSS, rate = BattleFxBoostExFilm.rate(speed), img = new Image(); img.src = imgUrl;
  const ok = await Promise.race([img.decode().then(() => true, () => false), new Promise((q) => setTimeout(() => q(false), 400))]);
  if (!ok || !battleFxBoostBossOn(foeId)) return false; BATTLE_FX_BOOST.slim(battleFxBoostFoeSets(foeId));
  return battleFxBoostFilmRun({
    make: (cv, w, h) => new BattleFxBoostExFilm(cv, w, h, { boss: true, img, name, tag: enemyName, c1, c2, show, face, scale, calm: !shake }), T: { eye: 0, skip: B.skip, open: B.open, end: B.end }, gap: 40, rate, tipAt: 250, cover: [260, B.open - 60],
    sound: (ms) => { const L = BATTLE_FX_BOOST_SOUNDS.list('BOSS', foeId).filter(([t]) => t >= ms).map(([t, src, g]) => setTimeout(() => { try { Audio_.playSeFileAt(src, { db: 20 * Math.log10(g) }); } catch (e) {} }, (t - ms) / rate)); return () => L.forEach(clearTimeout); },
  });
};
