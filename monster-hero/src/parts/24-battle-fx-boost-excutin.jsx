// ==================== 技の演出の強化: EXスキルのカットインを出す部品(台帳 r1222-007) ====================
//   絵は 24-battle-fx-boost-excut.jsx(見本から自動で取り込む)。ここは、染めた立ち絵の用意・時計・音・手放すだけを持つ
//   長さ(1.6秒)・出る条件・渡す値は今までの TacticsExCutin と同じ。出せない時(公開の印が切・WebGL が使えない・画面の軽さが軽め)は、今までのカットインのまま
const battleFxBoostExShow = (monId, effect) => BATTLE_FX_BOOST_EX.X[BATTLE_FX_BOOST_EX.MAP[effect === 'kogare' ? `${monId}Support` : monId]] ? BATTLE_FX_BOOST_EX.MAP[effect === 'kogare' ? `${monId}Support` : monId] : null;
const battleFxBoostExOn = (monId, effect) => !!(BATTLE_FX_BOOST.renderer && BATTLE_FX_BOOST.shown && BATTLE_FX_BOOST.usable() && BATTLE_FX_BOOST_TRIAL.mode !== 'old' && battleFxBoostExShow(monId, effect));
// 染めた立ち絵。染めるのに 0.3〜1秒かかる子が居るので、戦いに入った時に1体ずつ作り、圧縮した形(1体 0.1MB ほど)で持つ。戦いを出たら捨てる
const battleFxBoostExArts = new Map(); let battleFxBoostExQueue = Promise.resolve();
const battleFxBoostExArtKey = (id, src, colors) => [id, src, JSON.stringify(colors || null), JSON.stringify((colors && colors.colorsBefore) || null)].join('|');
const battleFxBoostExArt = (id, src, colors) => {
  const key = battleFxBoostExArtKey(id, src, colors), had = battleFxBoostExArts.get(key); if (had) return had;
  const w = { blob: null, wait: null }; battleFxBoostExArts.set(key, w);
  const bake = () => (battleFxBoostExArts.get(key) !== w ? null : bakeDyedMonsterCanvas({ baseId: id, src, masuColors: colors }, 560).then((c) => (c ? new Promise((q) => c.toBlob((b) => { c.width = c.height = 1; w.blob = b; q(b); }, 'image/webp', 0.92)) : null)));
  w.wait = battleFxBoostExQueue = battleFxBoostExQueue.then(bake).catch(() => null).then((b) => { if (!b) battleFxBoostExArts.delete(key); return b; }); return w;
};
const battleFxBoostExDrop = () => { battleFxBoostExArts.clear(); clearTimeout(battleFxBoostExTimer); BattleFxBoostExFilm.close(); };
// 描く面(WebGL)と組み立ては、使う少し前に作り、使い終わって 4秒たったら手放す(戦いの間ずっと持つとメモリを食う)
//   作る時 … 敵が力をためた時(次のターンが必殺技)・EXスキルの窓を開いた時
let battleFxBoostExTimer = 0;
const battleFxBoostExRest = (ms = 4000) => { clearTimeout(battleFxBoostExTimer); battleFxBoostExTimer = setTimeout(() => BattleFxBoostExFilm.close(), ms); };
const battleFxBoostExReady = (show, hold = 90000) => { if (show && battleFxBoostExOnAny()) { BattleFxBoostExFilm.warm([show]); battleFxBoostExRest(hold); } };
const battleFxBoostExOnAny = () => !!(BATTLE_FX_BOOST.renderer && BATTLE_FX_BOOST.shown && BATTLE_FX_BOOST.usable() && BATTLE_FX_BOOST_TRIAL.mode !== 'old');
// 戦いに出ている子の分だけ、カットインの立ち絵と音を先に用意する(使った瞬間に遅れないように)
const battleFxBoostExPreload = (mons) => { (mons || []).forEach((m) => { if (m && m.imgUrl && battleFxBoostExShow(m.id, '')) battleFxBoostExArt(m.id, m.imgUrl, m.colors); }); if (typeof Audio_ === 'undefined' || !Audio_.preloadSE) return; const L = new Set(); (mons || []).forEach((m) => { if (m && battleFxBoostExShow(m.id, '')) BATTLE_FX_BOOST_SOUNDS.list('EX', m.id).forEach(([, src]) => L.add(src)); }); L.forEach((src) => Audio_.preloadSE(src)); };
const BattleFxBoostExCutin = ({ cutin, theme, onFail }) => {
  const boxRef = React.useRef(null), noteRef = React.useRef(null);
  React.useEffect(() => {
    const cv = document.createElement('canvas'), show = battleFxBoostExShow(cutin.monId, cutin.effect); let film = null, raf = 0, dead = false, last = -1e9; const timers = [], born = cutin.key; // key = 使った時刻
    const fail = () => { if (!dead) { dead = true; timers.forEach(clearTimeout); try { Audio_.se.special(); } catch (e) {} onFail(); } };
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%'; boxRef.current.appendChild(cv);
    const card = document.querySelector(`[data-boost-ally="${cutin.slotIndex}"]`), c = card && card.getBoundingClientRect();
    BATTLE_FX_BOOST_SOUNDS.list('EX', cutin.effect === 'kogare' ? `${cutin.monId}Support` : cutin.monId).forEach(([t, src, g]) => timers.push(setTimeout(() => { try { Audio_.playSeFileAt(src, { db: 20 * Math.log10(g), now: true }); } catch (e) {} }, Math.max(0, born + t - Date.now()))));
    // 立ち絵の用意が間に合わない時は、待たずに今までのカットインを出す
    Promise.race([battleFxBoostExArt(cutin.monId, cutin.imgUrl, cutin.colors).wait, new Promise((q) => timers.push(setTimeout(() => q(null), 150)))]).then((b) => (b ? window.createImageBitmap(b) : null)).then((img) => {
      if (dead) { if (img) img.close(); return; } if (!img) { fail(); return; }
      try { film = new BattleFxBoostExFilm(cv, window.innerWidth, window.innerHeight, { img, name: cutin.exName, cap: BATTLE_FX_BOOST_EX.CAP[cutin.monId], c1: theme.c1, c2: theme.c2, show, to: c && c.width ? [c.left + c.width / 2, c.top + c.height / 2] : null }); } catch (e) { fail(); return; } // 渡した絵は部品が引き取り、free() で手放す
      const step = () => {
        if (dead) return; const t = Date.now() - born, now = performance.now(); raf = requestAnimationFrame(step);
        if (now - last < 36) return; last = now; // 毎秒24コマほど
        const n = noteRef.current; if (n) n.style.opacity = String(Math.max(0, Math.min(1, (t - 420) / 120, (1380 - t) / 100)));
        let more = false; try { more = film.draw(t); } catch (e) {} if (!more) cancelAnimationFrame(raf);
      };
      step();
    }, fail);
    return () => { dead = true; cancelAnimationFrame(raf); timers.forEach(clearTimeout); if (film) { try { film.free(); } catch (e) {} } battleFxBoostExRest(); cv.width = cv.height = 1; cv.remove(); };
  }, []);
  const wide = typeof window !== 'undefined' && window.innerWidth > window.innerHeight, who = `${cutin.monName}${cutin.styleLabel ? ` ／ ${cutin.styleLabel}` : ''}`;
  return ReactDOM.createPortal(
    <div data-tactics-ex-cutin={cutin.effect || 'default'} data-battle-cutin="ex" data-boost-excut="" aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 9600, pointerEvents: 'none', overflow: 'hidden' }}>
      <div ref={boxRef} style={{ position: 'absolute', inset: 0, isolation: 'isolate' }}/>
      <div ref={noteRef} style={{ position: 'absolute', left: wide ? '69%' : '50%', top: wide ? '72%' : '71.5%', transform: 'translateX(-50%)', width: 'min(88vw,430px)', textAlign: 'center', textWrap: 'balance', color: '#fff', fontWeight: 800, fontSize: 13, lineHeight: 1.4, textShadow: '0 1px 3px #000,0 0 6px #000', padding: '3px 0 4px', background: 'linear-gradient(90deg,transparent,rgba(6,6,18,.78) 12%,rgba(6,6,18,.78) 88%,transparent)', opacity: 0 }}>
        <div style={{ fontSize: 12, color: theme.c1 }}>{typeof jaWrap === 'function' ? jaWrap(who) : who}</div>{cutin.note ? <div data-ex-cutin-note>{(String(cutin.note).match(/[(（]?[^・ (（]+[・ ]*|[・ (（]+/g) || []).map((w, i) => <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre-wrap' }}>{w}</span>)}</div> : null}
      </div>
    </div>, document.body);
};
