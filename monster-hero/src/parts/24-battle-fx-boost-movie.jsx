// ==================== 技の演出の強化: 必殺技の映像を流す部品(台帳 r1222-007) ====================
//   映像そのものは 24-battle-fx-boost-apoc.jsx(見本から自動で取り込む)。ここは、戦いの画面へ重ねる・音・とばす・手放すだけを持つ
//   ・流せない時(公開の印が切・WebGL が使えない・画面の軽さが軽め)は null を返し、今までの動画(71 の playBossMovie)に任せる
//   ・★約束は必ず終わらせる(途中で WebGL が失われた・戦いを出た・時間切れ)。計算・進み・保存には触れない
const BATTLE_FX_BOOST_MOVIES = Object.freeze({
  'movies/awakened-moo-apocalypse.mp4': Object.freeze({ film: () => BattleFxBoostApoc, base: 'images/fx/battle/apoc/', sound: 'audio/se-awakened-moo-apocalypse-2.mp3' }),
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
// 流し終えたら true・流せなかったら false で終わる約束。流す物が無ければ null
const battleFxBoostMoviePlay = (src, { shake = true } = {}) => {
  const M = battleFxBoostMovieOf(src); if (!M || !battleFxBoostMoviePreload(src)) return null;
  const Film = M.film(), T = Film.T;
  return Promise.race([battleFxBoostMovieReady.get(src).wait, new Promise((q) => setTimeout(() => q(false), 2500))]).then((ok) => new Promise((resolve) => {
    if (!ok || !battleFxBoostMovieOf(src)) { resolve(false); return; }
    const root = document.getElementById('root'), box = document.createElement('div'), cv = document.createElement('canvas'), tip = document.createElement('div');
    box.setAttribute('data-boost-movie', ''); box.style.cssText = 'position:fixed;inset:0;z-index:66000;overflow:hidden;-webkit-tap-highlight-color:transparent;user-select:none';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'; tip.setAttribute('data-boss-movie-skip', ''); tip.style.opacity = '0'; tip.textContent = 'タップでスキップ'; box.append(cv, tip);
    document.body.appendChild(box);
    let film = null, raf = 0, last = -1e9, from = 0, told = false, gone = false, hid = false, sound = null, cap = 0; const cards = [], at = [box.offsetWidth / 2, box.offsetHeight * 0.15];
    const hide = (on) => { if (on !== hid && root) { root.style.visibility = on ? 'hidden' : ''; hid = on; } }; // 映像がおおっている間、後ろの戦いの画面を描かない
    const still = () => cards.forEach(([el, t]) => { el.style.transform = t; delete el.__r; });
    const tell = (v) => { if (!told) { told = true; hide(false); still(); box.style.pointerEvents = 'none'; tip.remove(); resolve(v); } };
    const end = (v) => { if (gone) return; gone = true; clearTimeout(cap); cancelAnimationFrame(raf); tell(v); if (film) { try { film.free(); } catch (e) {} } cv.width = cv.height = 1; box.remove(); };
    const ring = (sec) => { sound = Audio_.playSeFile(M.sound, { from: sec }); };
    try { film = new Film(cv, box.offsetWidth, box.offsetHeight, { calm: !shake }); } catch (e) { end(false); return; }
    cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!gone) end(true); });
    cap = setTimeout(() => end(true), T.end + 4000);
    const mouth = document.querySelector('[data-boost-foe]'), m = mouth && mouth.getBoundingClientRect(); if (m && m.width) { at[0] = m.left + m.width / 2; at[1] = m.top + m.height * 0.3; }
    if (shake) document.querySelectorAll('[data-slot-index]').forEach((el) => { if (!el.parentElement.closest('[data-slot-index]') && el.offsetWidth > 40) cards.push([el, el.style.transform]); });
    const now = () => performance.now() - from;
    box.addEventListener('click', () => { const t = now(); if (told || t < T.eye || t >= T.skip) return; from -= T.skip - t; tip.style.opacity = '0'; if (sound) sound.then((h) => { if (h) h.stop(0.05); }).catch(() => {}); ring(T.skip / 1000); });
    const step = () => {
      const t = now(); raf = requestAnimationFrame(step);
      if (!BATTLE_FX_BOOST.renderer) { end(true); return; } // 戦いを出た・途中で WebGL が失われた
      if (performance.now() - last < BATTLE_FX_BOOST_MOVIE_GAP - 6) return; last = performance.now();
      if (!told && cards.length && t <= T.eye + 80) Film.pull(cards.map((c) => c[0]), at, t);
      tip.style.opacity = !told && t > T.eye && t < T.skip ? '1' : '0';
      hide(t > T.eye + 100 && t < T.open - 60);
      let more = false; try { more = film.draw(t); } catch (e) { end(true); return; }
      if (t >= T.open) tell(true);
      if (!more) end(true);
    };
    from = performance.now(); ring(0); step();
  }));
};
