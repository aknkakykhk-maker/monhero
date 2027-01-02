// 起動の画面「円盤石の扉」(2026-12-23 社長「A 円盤石の扉」。押すのは2回 = 1回目で音が解けてタイトルの曲が流れ、2回目で始まる。2026-12-24 社長「タップ2回に戻す」)。形は index.html の .mhb.is-door / .bd-*(静的な画面と同じ物)。
// 出すかどうかは index.html が決めた window.__mhBootDoor(新しいホームの印 HOME_REFRESH_PUBLIC_RELEASE と同じ値。公開前は「新しいホームを見る」を選んだ端末だけ)。
// 印が切の間は、60-app.jsx の今までの起動の画面・タイトル・入場がそのまま動く
// 起動の段が済んだことを、輪へ知らせる(扉の形でない時は何もしない)
const bootDoorStep = (name) => { try { if (window.__mhDoorGauge) window.__mhDoorGauge.step(name); } catch (_) {} };
bootDoorStep('half'); // 本体がここまで動いた
const bootDoorOn = () => { try { return window.__mhBootDoor === true; } catch (_) { return false; } };

// 1回目を押してから「TAP TO START」が出るまで。このあいだの押しは受けない(1回目の指の続きで、始まってしまわないように)
const BOOT_DOOR_TAP_GAP_MS = 600;
// 読み込み中(ready=false)と、押せるようになったあと(ready=true)の画面
function BootDoorScreen({ ready, label, art, artId, shape, artOn, artInstant, onArt, onArtFail, calm, pressed, step, onTap, onStart, unread, onNews, onSettings, playerId, modal }) {
  useEffect(() => {
    if (ready || typeof window.__mhBootTip !== 'function') return undefined;
    window.__mhBootTip(); const timer = setInterval(window.__mhBootTip, 500);
    return () => clearInterval(timer);
  }, [ready]);
  // 輪と数字は index.html の __mhDoorGauge が動かす。この画面に替わった時に、いまの所から続ける
  React.useLayoutEffect(() => { try { window.__mhDoorGauge.draw(); } catch (_) {} }, []);
  useEffect(() => { bootDoorStep('react'); }, []);
  const stop = (e) => e.stopPropagation();
  return (
    <main className={`mh-boot-screen mhb is-door ${ready ? 'is-ready' : 'is-loading-door'} ${calm ? 'is-calm' : ''}`} data-door-art={artId} data-door-shape={shape} aria-label="モンスターヒーロー" onPointerDownCapture={ready ? onTap : undefined}>
      <div className="bd-art"><img className={`mhb-art ${artOn ? 'is-on' : ''} ${artInstant ? 'is-now' : ''}`} data-boot-bg src={art} alt="" aria-hidden="true" onLoad={onArt} onError={onArtFail}/><i className="bd-veil" aria-hidden="true"></i></div>
      <div className="bd-slab">
        <i className="bd-seat" aria-hidden="true"></i><i className="bd-ring" data-boot-gauge aria-hidden="true"><span className="r"><i><b></b></i></span><span className="l"><i><b></b></i></span></i><span className="bd-disc" data-boot-art aria-hidden="true"><i></i></span>
        {ready ? <>
          <button type="button" className="bd-btn is-news" disabled={pressed} onPointerDown={stop} onClick={onNews}><HomeNewsMark/><span>お知らせ</span>{unread > 0 && <em data-changelog-entry-count={unread} aria-label={`未読${unread}件`}>{changelogBadgeText(unread)}</em>}</button>
          <button type="button" className="bd-btn is-set" disabled={pressed} onPointerDown={stop} onClick={onSettings}><Settings size={20} aria-hidden="true"/><span>設定</span></button>
          {/* step: 'tap'=1回目を待つ(画面のどこを押してもよい。上の onPointerDownCapture が受ける)/ 'sound'=押した直後(押しを受けない)/ 'start'=2回目を待つ */}
          {/* 押した直後も、薄くするだけで残す。触っている物を消すと、iPhone では指を離した合図が画面へ届かず、音が解けないことがある */}
          {step !== 'start' && <button type="button" className={`bd-tap ${step === 'sound' ? 'is-off' : ''}`} data-ui-se="none" onClick={onTap}>画面をタップ</button>}
          {/* data-ui-se="none": 押した瞬間に aria-disabled が付くので、共通のボタンの音が「押せない」音を鳴らしてしまうのを防ぐ */}
          {step === 'start' && <button type="button" className={`mhg-plate mhb-start bd-start ${pressed ? 'is-down' : ''}`} data-ui-se="none" aria-disabled={pressed || !!modal} onPointerDown={onStart}>TAP TO START</button>}
          <small className="bd-ver">VERSION {BUILD_DATE}{playerId && <> <span>ID {playerId}</span></>}</small>
        </> : <>
          <p className="bd-label" data-boot-label>{String(label).replace('を', 'を\u200b')}</p><strong className="bd-pct" data-boot-pct></strong>
          <p className="bd-tip"><b>豆知識</b><span data-boot-tip></span></p>
          <small className="bd-ver">VERSION {BUILD_DATE}</small>
        </>}
      </div>
      {modal}
    </main>
  );
}

// 押したあとの扉。いまの画面の写しを上に重ね、下で HOME を組み立てるあいだ円盤石を回して大きくし、支度ができたら真ん中を開く。
//   戻り値の open() を、HOME が描けたときに呼ぶ(呼ばれるまでは回ったまま待つ)。どこで失敗しても写しは必ず外す
const BOOT_DOOR_GROW_MS = 560, BOOT_DOOR_OPEN_MS = 520;
const bootDoorPlay = (calm) => {
  const none = { open() {}, wait() {} };
  let layer = null; let rim = null; let done = false; let spin = null; let disc = null;
  // 待っている間に回す円盤石は、写しを外しただけでは止まらない(外れた要素の動きが、ゲームを閉じるまで毎コマ画面の計算を走らせる)。外す前に必ず取り消す(tools/boot/boot-leftover-check.js)
  // 片づけたら、写しの部品を手放す。本体は戻り値(bootDoorRef)をずっと持つので、ここで手放さないと、扉の部品36個と動きが遊んでいる間ずっと残る(2027-01-03)
  const remove = () => { if (done) return; done = true; try { if (spin) spin.cancel(); } catch (_) {} try { if (layer) layer.remove(); if (rim) rim.remove(); } catch (_) {} layer = rim = spin = disc = null; };
  try {
    const src = document.querySelector('.mh-boot-screen.is-door'); const disc0 = src && src.querySelector('.bd-disc'); if (!src || !disc0) return none;
    layer = src.cloneNode(true); layer.classList.remove('mh-boot-screen'); layer.setAttribute('aria-hidden', 'true'); layer.setAttribute('data-boot-door-opening', '');
    document.body.appendChild(layer);
    const still = calm || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const W = layer.clientWidth, H = layer.clientHeight, r = disc0.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    disc = layer.querySelector('.bd-disc');
    requestAnimationFrame(() => { if (!done) layer.classList.add('bd-opening'); });
    const started = performance.now(); let opening = false;
    // 円盤石は石の板の子。画面の真ん中へ寄りながら、画面の対角の 0.68 倍まで大きくなる
    const big = Math.hypot(W, H) * 0.68 / r.width, dy = H / 2 - cy;
    if (!still && disc.animate) {
      disc.animate([{ transform: 'none' }, { transform: 'scale(.94)', offset: 0.14 }, { transform: `translateY(${dy}px) scale(${big}) rotate(300deg)` }], { duration: BOOT_DOOR_GROW_MS, easing: 'cubic-bezier(.5,0,.35,1)', fill: 'forwards' });
      // 支度が遅いときは、そのままゆっくり回り続ける
      setTimeout(() => { if (!done) spin = disc.animate([{ transform: `translateY(${dy}px) scale(${big}) rotate(300deg)` }, { transform: `translateY(${dy}px) scale(${big}) rotate(660deg)` }], { duration: 2600, iterations: Infinity }); }, BOOT_DOOR_GROW_MS);
    }
    const fade = () => { try { const a = layer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 320, fill: 'forwards' }); a.onfinish = remove; } catch (_) { remove(); } setTimeout(remove, 700); };
    const hole = () => {
      const can = !!(window.CSS && window.CSS.supports) && window.CSS.supports('clip-path', 'path(evenodd, "M0 0H1V1H0Z")');
      if (still || !can) { fade(); return; }
      const full = Math.hypot(W, H) / 2 * 1.04, hx = W / 2, hy = H / 2, t0 = performance.now();
      rim = document.createElement('i'); rim.className = 'bd-rim'; document.body.appendChild(rim);
      const step = () => {
        if (done) return;
        const t = Math.min(1, (performance.now() - t0) / BOOT_DOOR_OPEN_MS), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, R = Math.max(1, full * e);
        layer.style.clipPath = `path(evenodd, "M0 0H${W}V${H}H0Z M${hx - R} ${hy}a${R} ${R} 0 1 0 ${R * 2} 0a${R} ${R} 0 1 0 ${-R * 2} 0Z")`;
        rim.style.width = rim.style.height = `${R * 2 + 8}px`; rim.style.transform = `translate(${hx - R - 4}px,${hy - R - 4}px)`;
        if (t >= 1) { remove(); return; }
        requestAnimationFrame(step);
      };
      step(); setTimeout(remove, BOOT_DOOR_OPEN_MS + 1500);
    };
    return {
      open() { if (opening || done) return; opening = true; setTimeout(hole, Math.max(0, (still ? 0 : BOOT_DOOR_GROW_MS) - (performance.now() - started))); },
      wait(text) { if (done || opening) return; const p = document.createElement('p'); p.className = 'bd-wait'; p.textContent = text; layer.appendChild(p); },
    };
  } catch (_) { remove(); return none; }
};
