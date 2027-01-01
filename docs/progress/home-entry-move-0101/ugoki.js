// HOME の入口の動きの見本(ページに差し込んで使う。本体には入れていない)。動かすのは transform と opacity だけ
//   window.__entryMove = { LEN, play(札, 種類, 待ち時間の倍率) } / 札を押すと「動き(LEN ミリ秒) → 画面が替わる」になる
(() => {
  const LEN = 280, SIGNS = [['rhythm', '.mh-hr-sign--rhythm'], ['battle', '.mh-hr-sign--battle'], ['success', '.mh-home-success'], ['case', '.mh-hr-sign--case'], ['card', '.mh-hr-sign--card']];
  const WAVE = window.__entryWave; const warm = new Image(); warm.src = WAVE; if (warm.decode) warm.decode().catch(() => {});
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const add = (box, css, html = '') => { const e = document.createElement('span'); e.setAttribute('aria-hidden', 'true'); e.dataset.entryFx = ''; e.style.cssText = `position:absolute;pointer-events:none;${css}`; e.innerHTML = html; box.appendChild(e); return e; };
  const T = (x = 0, y = 0, r = 0, sx = 1, sy = 1) => `translate(${x}%,${y}%) rotate(${r}deg) scale(${sx},${sy})`;
  const FOOT = '50% 100%';
  const MOVES = {
    // ビート: 2人が逆向きに体を揺らし、舞台の光が2本、横へ走る
    rhythm(land, [a, b], go) {
      go(a, [[0, T()], [.24, T(-5, 0, -12, 1.03, .96)], [.62, T(7, -10, 12, 1, 1.05)], [1, T(0, 0, -5)]], FOOT);
      go(b, [[0, T()], [.24, T(5, -9, 11, 1, 1.05)], [.62, T(-6, 0, -12, 1.06, .94)], [1, T(2, -6, 5, 1.04, 1.04)]], FOOT);
      ['#ff7be9', '#6ff0ff'].forEach((c, i) => go(add(land, `left:${i ? 52 : 6}%;top:-12%;width:42%;height:130%;transform-origin:50% 0;clip-path:polygon(42% 0,58% 0,100% 100%,0 100%);background:linear-gradient(${c}e6,${c}00 92%);mix-blend-mode:screen;opacity:0`), [[0, `rotate(${i ? -30 : 30}deg)`, 0], [.25, `rotate(${i ? -14 : 14}deg)`, 1], [.75, `rotate(${i ? 20 : -20}deg)`, 1], [1, `rotate(${i ? 30 : -30}deg)`, .5]], '50% 0'));
    },
    // バトル: 引いて構える → 踏みこんで1発 → 相手がのけぞる
    battle(land, [a, b], go, box) {
      go(a, [[0, T()], [.3, T(-13, 0, -7, .97, .97)], [.5, T(24, -2, 7, 1.08, 1.04)], [1, T(18, 0, 4, 1.04, 1.02)]], FOOT);
      go(b, [[0, T()], [.46, T()], [.62, T(14, -7, 15, .97, 1)], [1, T(9, 0, 9)]], FOOT);
      go(add(box, 'z-index:3;left:42%;top:20%;height:60%;aspect-ratio:1;opacity:0', '<svg viewBox="0 0 100 100" width="100%" height="100%"><path fill="#ff7a1a" d="M50 0 59 31 88 12 69 41 100 50 69 59 88 88 59 69 50 100 41 69 12 88 31 59 0 50 31 41 12 12 41 31Z"/><path fill="#fff6c8" d="M50 20 56 41 74 28 61 46 80 50 61 54 74 72 56 59 50 80 44 59 26 72 39 54 20 50 39 46 26 28 44 41Z"/></svg>'), [[0, 'scale(.2) rotate(-20deg)', 0], [.45, 'scale(.2) rotate(-20deg)', 0], [.5, 'scale(1.05) rotate(0deg)', 1], [.78, 'scale(1.25) rotate(8deg)', 1], [1, 'scale(1.4) rotate(12deg)', 0]], '50% 50%');
    },
    // サクセス: みゅあが手を振る(前からある「うれしい」の絵に替わる)・モンスターは沈んでから跳ねる
    success(land, [a, b], go) {
      const wave = a.cloneNode(); wave.src = WAVE; wave.dataset.entryFx = ''; a.parentElement.appendChild(wave); // 絵の幅は並び順で決まるので、必ず最後に足す
     
      const r = a.getBoundingClientRect(), p = a.parentElement.getBoundingClientRect(); wave.style.cssText = `position:absolute;left:${r.left - p.left}px;top:${r.top - p.top}px;width:${r.width}px;height:${r.height}px;opacity:0`;
      go(a, [[0, T(), 1], [.12, T(0, 2, 0, 1.03, .96), 1], [.121, T(0, 2, 0, 1.03, .96), 0], [1, T(), 0]], FOOT);
      go(wave, [[0, T(0, 2, 0, 1.03, .96), 0], [.12, T(0, 2, 0, 1.03, .96), 0], [.121, T(0, 0, -5, 1.03, 1), 1], [.42, T(0, -6, 6, 1.05, 1.05), 1], [.72, T(0, -2, -5, 1.05, 1.04), 1], [1, T(0, 0, 4, 1.04, 1.04), 1]], FOOT);
      go(b, [[0, T()], [.2, T(0, 0, 0, 1.14, .82)], [.56, T(0, -34, -6, .95, 1.1)], [.88, T(0, 0, 0, 1.12, .86)], [1, T()]], FOOT);
    },
    // 事件簿: 机の明かりが灯り、ひらめいて身を乗り出す
    case(land, [a], go) {
      go(a, [[0, T()], [.3, T(-3, 3, -3, .99, .97)], [.65, T(4, -7, 4, 1.07, 1.07)], [1, T(3, -4, 2, 1.05, 1.05)]], FOOT);
      go(add(land, 'inset:-20%;background:radial-gradient(circle at 70% 35%,#fff3b0 0,#ffc24acc 18%,#ffb02000 58%);mix-blend-mode:screen;opacity:0'), [[0, 'scale(.8)', 0], [.3, 'scale(.9)', .25], [.5, 'scale(1)', 1], [1, 'scale(1.06)', .8]], '70% 35%');
    },
    // カード: カードがくるっと1回まわって前へ出る・ソラシドは1歩引いて見せる
    card(land, [a, b], go) {
      go(a, [[0, 'perspective(300px) rotateY(0deg) scale(1)'], [.5, 'perspective(300px) translateY(-9%) rotateY(180deg) scale(1.1)'], [1, 'perspective(300px) translateY(-3%) rotateY(360deg) scale(1.12)']], '50% 60%');
      go(b, [[0, T()], [.35, T(6, 0, 5)], [1, T(2, -3, -3, 1.03, 1.03)]], FOOT);
    },
  };
  const play = (sign, kind, rate = 1) => {
    const anims = [], land = sign.querySelector('.mh-hr-sign-land'), pair = sign.querySelector('.mh-hr-sign-pair');
    const go = (el, keys, origin) => { el.style.transformOrigin = origin; el.style.willChange = 'transform,opacity'; anims.push(el.animate(keys.map(([offset, transform, opacity]) => ({ offset, transform, easing: 'ease-in-out', ...(opacity === undefined ? {} : { opacity }) })), { duration: LEN * rate, fill: 'forwards' })); };
    MOVES[kind](land, [...pair.querySelectorAll('img:not([data-entry-fx])')], go, pair);
    return anims;
  };
  const kindOf = (t) => { for (const [k, sel] of SIGNS) { const e = t.closest && t.closest(`.mh-home-refresh ${sel}`); if (e) return [k, e]; } return null; };
  const log = []; let busy = null, pass = false;
  document.addEventListener('click', (e) => {
    const hit = kindOf(e.target); if (!hit || pass) return;
    if (busy) { e.stopImmediatePropagation(); e.preventDefault(); return; }         // 動いている間は、どの入口も2回目を受けない
    if (calm()) { log.push({ kind: hit[0], calm: true }); return; }                   // 「動きを減らす」の人は今までどおり、すぐ開く
    e.stopImmediatePropagation(); e.preventDefault();
    busy = hit[1]; const at = performance.now(); play(hit[1], hit[0]);
    // 待つ時間は、押した時からの 280ms だけ(アニメの終わりは待たない。止まった端末でも必ず開く)
    setTimeout(() => { pass = true; const open = performance.now(); try { hit[1].click(); } finally { pass = false; } log.push({ kind: hit[0], wait: open - at }); setTimeout(() => { busy = null; document.querySelectorAll('[data-entry-fx]').forEach((x) => x.remove()); }, 400); }, LEN);
  }, true);
  window.__entryMove = { LEN, play, log, SIGNS };
})();
